/* Origami Atelier : l'envoi direct des formulaires du site. Un site posé chez un hébergeur sans serveur (GitHub Pages, un simple dossier chez un
   hébergeur…) ne peut pas envoyer de mail lui-même : un petit programme gratuit, un « script Google », le fait à sa place, depuis le compte Google
   de la personne. Ici : son code (code), qu'on copie dans Google Apps Script, et ce qui vérifie l'adresse qu'il donne une fois mis en ligne
   (verifie, essai). Le guide qui mène de l'un à l'autre est dans « Réglages du site », Contact (reglages-site.js) ; les formulaires du site s'en
   servent par mep.formulaires et vivant.js.
   Le script n'écrit qu'aux adresses que montre le site publié (sa liste formulaires.json, faite par mep.adresses_formulaires) : personne ne peut
   s'en servir pour écrire à une adresse de son choix. Il ne garde rien : les messages ne sont que dans les mails.
   Il peut aussi répondre au visiteur (créateur de formulaires, « Un mail au visiteur »). Cette réponse part à l'adresse que le visiteur vient
   d'écrire : elle ne dit donc que ce qui est écrit sur le site publié (formulaires.json, mails/<id>.json) ; du visiteur, elle ne reprend que son
   prénom et son nom, et les réponses que le formulaire propose lui-même (une liste, une date, un nombre), jamais un texte libre.
   Autres modules : une requête qui porte « resa » va aux réservations (resaGet_, resaPost_, ajoutées à la fin par resaScript()) ; MAILS_REMPLIR
   (le remplissage des modèles de mails) est collé à la fin s'il existe.
   VERSION : à augmenter quand le code du script change ; l'appli propose alors de le mettre à jour (« Mettre le script à jour… »). */
"use strict";
const EnvoiFormulaires = (() => {
  const VERSION = 2;
  const SERVICE = "atelier-formulaires";
  const FORME = /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+\/|macros\/)s\/[\w-]{20,}\/exec$/;      // l'« URL de l'application Web » (mep.ENVOI)
  const net = u => String(u || "").trim().replace(/\/+$/, "").toLowerCase();

  /* Le code à coller chez Google. sites : les adresses du site publié ; nom : celui du site, dans l'expéditeur des mails. */
  function code(sites, nom) {
    return String.raw`/* Formulaires du site : reçoit ce que les visiteurs écrivent dans les formulaires du site et vous l'envoie par mail.
   Fait par Origami Atelier, qui guide sa mise en place (Réglages du site › Contact). Il ne garde rien : les messages ne sont que dans vos mails.
   Il n'écrit qu'aux adresses que montre le site publié (sa liste formulaires.json, relue toutes les 10 minutes). Pour une autre adresse,
   ou si le formulaire n'en demande pas, le message arrive dans la boîte du compte Google qui a mis ce script en ligne.
   Si un formulaire le demande, il répond aussi à la personne qui vient d'écrire, avec les mots que montre le site publié. */

var VERSION = ${VERSION};
var NOM = ${JSON.stringify(String(nom || ""))};
var SITES = ${JSON.stringify(sites || [])};
var MAX_PAR_HEURE = 40;      // au-delà, il refuse : un robot qui s'acharne ne vide pas le quota de mails du compte (environ 100 par jour)
var MAX_CHAMP = 20000;       // caractères gardés par réponse, et pour tout le message (Gmail refuse un mail trop long) : au-delà, le mail le dit
var MAX_TOUT = 60000;
var CACHES = ['_miel', 'bot-field', 'form-name'];
var MAIL_ = /^[^\s@<>",;:]+@[^\s@<>",;:]+\.[a-z]{2,}$/i;

function doGet(e) {
  if (e && e.parameter && e.parameter.resa && typeof resaGet_ === 'function') return sortie_(resaGet_(e.parameter));
  return sortie_({ ok: true, service: '${SERVICE}', version: VERSION, sites: SITES, resa: typeof RESA_VERSION === 'number' ? RESA_VERSION : 0 });
}

function doPost(e) {
  try {
    var d = lit_(e);
    if (d.resa && typeof resaPost_ === 'function') return sortie_(resaPost_(d));
    if (d.miel) return sortie_({ ok: true });                      // la case cachée est remplie : un robot, on ne dit rien
    var reste = MAX_TOUT;
    var champs = (d.champs || []).filter(function (c) {
      return c && c.length === 2 && CACHES.indexOf(String(c[0])) < 0 && String(c[1]).trim();
    }).slice(0, 150).map(function (c) {
      var v = String(c[1]), max = Math.max(0, Math.min(MAX_CHAMP, reste));
      if (v.length > max) v = v.slice(0, max) + '… (coupé ici : trop long pour un mail)';
      reste -= v.length;
      return [String(c[0]).slice(0, 120), v];
    });
    if (!champs.length) return sortie_({ ok: false, erreur: 'vide' });
    if (!garde_()) return sortie_({ ok: false, erreur: 'trop' });

    var infolettre = /newsletter|infolettre/i.test(String(d.formulaire || ''));
    var mail = '', prenom = '', nom = '', donne = String(d.repondre || '').trim();
    if (MAIL_.test(donne)) mail = donne;
    champs.forEach(function (c) {
      var v = c[1].trim();
      if (!mail && MAIL_.test(v)) mail = v;
      if (!prenom && /^(votre |ton )?pr[ée]noms?(?![a-zà-ÿ])/i.test(c[0])) prenom = v.slice(0, 80);
      if (!nom && /^(votre |ton )?(noms?|name)(?![a-zà-ÿ])/i.test(c[0])) nom = v.slice(0, 80);      // « Nom », mais pas « Nombre de places »
    });
    var complet = (prenom && nom && nom.toLowerCase().indexOf(prenom.toLowerCase()) < 0 ? prenom + ' ' + nom : nom || prenom);
    var objet = String(d.objet || '').replace(/\s+/g, ' ').slice(0, 150) || (infolettre ? "Inscription à l'infolettre" : 'Message depuis le site');
    var qui = infolettre ? mail : (complet || mail);
    if (qui && !d.entier) objet += ' : ' + qui;                    // « entier » : l'objet cite déjà des réponses, il part tel quel

    var compte = destinataire_(), demande = String(d.a || '').trim().toLowerCase(), vers = compte, arrive = 'compte', note = '';
    if (demande && demande === compte.toLowerCase()) arrive = 'demandee';
    else if (demande && permises_().indexOf(demande) >= 0) { vers = demande; arrive = 'demandee'; }
    else if (demande) note = "Le formulaire demandait l'adresse " + demande + ", que le site publié ne montre pas encore : le message arrive donc ici.";

    var page = String(d.page || '').slice(0, 300), fiche = (d.form && fiche_(d.form, page)) || {};
    var lequel = String(fiche.nom || d.nom || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    var P = pieces_(d.fichiers), perdu = function () { return P.refus.length ? 'Pas joint (trop lourd, ou une sorte de fichier que Gmail refuse) : ' + P.refus.join(', ') + '.' : ''; };
    var pied = function () {
      return [lequel ? 'Formulaire : ' + lequel : '', 'Envoyé depuis ' + (page || 'le site') + '.' + (mail ? ' « Répondre » écrit directement à ' + mail + '.' : ''), note, perdu()].filter(Boolean);
    };
    var modele = fiche.recu && modele_(fiche.recu, page), plein = null, sansRetour = false;
    if (modele) {                                                  // la mise en page choisie dans les modèles de mails
      var v = { prenom: prenom || nom, nom: nom || prenom, mail: mail, formulaire: lequel || (infolettre ? 'Infolettre' : 'Contact'), site: NOM, page: page };
      champs.forEach(function (c) { if (!v[c[0]]) v[c[0]] = c[1]; });
      v.reponses = champs.map(function (c) { return { champ: c[0], valeur: c[1] }; });
      plein = mailsRemplir_(modele, v);
    }
    var envoie = function () {
      var bas = pied(), gris = '<p style="font:13px/1.45 Arial,sans-serif;color:#888;margin-top:22px">' + bas.map(esc_).join('<br>') + '</p>';
      var texte = (plein ? plein.texte : champs.map(function (c) { return c[0] + ' : ' + (/\n/.test(c[1]) ? '\n' + c[1] + '\n' : c[1]); }).join('\n')) + '\n\n—\n' + bas.join('\n');
      var html = plein ? (/<\/body>/i.test(plein.html) ? plein.html.replace(/<\/body>/i, function (b) { return gris + b; }) : plein.html + gris) : tableau_(champs) + gris;
      var options = { name: NOM ? NOM + ' · formulaire du site' : 'Formulaire du site', htmlBody: html };
      if (mail && !sansRetour) options.replyTo = mail;
      if (P.joints.length) options.attachments = P.joints;
      MailApp.sendEmail(vers, (plein && plein.objet && /\{\{/.test(modele.objet) ? plein.objet.slice(0, 150) : objet), texte, options);
    };
    try { envoie(); } catch (x) {                                  // Gmail refuse une pièce jointe (un zip qui contient un programme…) ou l'adresse où répondre : le message part sans, et le dit
      console.error(x);
      if (P.joints.length) { P.refus = P.refus.concat(P.joints.map(function (j) { return j.getName(); })); P.joints = []; }
      try { envoie(); } catch (y) { sansRetour = true; envoie(); }
    }
    var repondu = false;
    try { repondu = repond_(d, fiche, mail, prenom || nom, nom || prenom, page, vers); } catch (x) { console.error(x); }
    return sortie_({ ok: true, vers: arrive, repondu: repondu });
  } catch (err) {
    console.error(err);
    return sortie_({ ok: false, erreur: 'serveur' });
  }
}

/* La réponse au visiteur, si le formulaire en a une. Elle part à une adresse que n'importe qui peut écrire : elle ne dit donc rien que le site
   publié ne dise lui-même. Du visiteur, elle ne reprend que son prénom et son nom (des lettres, peu de mots) et les réponses que le formulaire
   propose (un choix de sa liste, une date, un nombre). Trois par adresse en six heures, et le quota de mails garde toujours de quoi vous écrire. */
function repond_(d, fiche, mail, prenom, nom, page, vers) {
  if (!fiche.ar || !mail) return false;
  var c = CacheService.getScriptCache(), cle = 'r' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, mail.toLowerCase())).slice(0, 40), n = Number(c.get(cle) || 0);
  if (n >= 3 || MailApp.getRemainingDailyQuota() < 15) return false;
  c.put(cle, String(n + 1), 21600);
  var sures = sures_(fiche.champs, d.bruts || {}), site = SITES.length ? String(SITES[0]).replace(/^https?:\/\//, '').replace(/\/+$/, '') : '';
  var vals = { prenom: nomSur_(prenom), nom: nomSur_(nom), mail: mail, 'e-mail': mail, formulaire: fiche.nom || '', site: NOM || site };
  sures.forEach(function (r) { var k = cle_(r[0]); if (!vals[k]) vals[k] = r[1]; });
  var modele = fiche.modele && modele_(fiche.modele, page), m;
  if (modele) {
    vals.reponses = sures.map(function (r) { return { champ: r[0], valeur: r[1] }; });
    m = mailsRemplir_(modele, vals);
  } else {
    var t = pose_(fiche.texte, vals) || 'Merci, votre message est bien arrivé.', liste = fiche.choix ? sures : [];
    var note = 'Vous recevez ce mail parce que cette adresse vient d\'être écrite dans un formulaire' + (site ? ' de ' + site : ' du site') + '. Ce n\'était pas vous ? Il n\'y a rien à faire.';
    m = { objet: pose_(fiche.objet, vals), texte: t + (liste.length ? '\n\n' + liste.map(function (r) { return r[0] + ' : ' + r[1]; }).join('\n') : '') + '\n\n—\n' + note,
      html: '<div style="font:16px/1.55 Arial,sans-serif;color:#111;max-width:600px">' + t.split(/\n{2,}/).map(function (x) { return '<p style="margin:0 0 1em">' + esc_(x).replace(/\n/g, '<br>').replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)]/g, function (u) { return '<a href="' + u + '">' + u + '</a>'; }) + '</p>'; }).join('')
        + (liste.length ? tableau_(liste) : '') + '<p style="font:12px/1.45 Arial,sans-serif;color:#888;margin-top:26px">' + esc_(note) + '</p></div>' };
  }
  MailApp.sendEmail(mail, (m.objet || 'Votre message est bien arrivé').slice(0, 150), m.texte, { name: NOM || site || 'Le site', replyTo: vers, htmlBody: m.html });
  return true;
}

function sures_(champs, bruts) {      // les réponses qu'on peut reprendre : champs, ceux du formulaire publié (id : [nom, ce qu'il propose, unité])
  var l = [];
  Object.keys(champs || {}).forEach(function (id) {
    var c = champs[id], v = bruts[id], t = '';
    if (v === undefined || v === null || !c) return;
    v = [].concat(v).slice(0, 60).map(function (x) { return String(x).slice(0, 300); });
    if (Array.isArray(c[1])) t = v.filter(function (x, i) { return x && c[1].indexOf(x) >= 0 && v.indexOf(x) === i; }).join(', ');
    else if (c[1] === 'n') { if (/^-?\d{1,9}([.,]\d{1,6})?$/.test(v[0])) t = nombre_(v[0], c[3]) + (c[2] ? ' ' + c[2] : ''); }
    else if (c[1] === 'd') t = v.length > 1 ? (date_(v[0]) && date_(v[1]) ? 'du ' + date_(v[0]) + ' au ' + date_(v[1]) : date_(v[0]) ? 'dès le ' + date_(v[0]) : date_(v[1]) ? "jusqu'au " + date_(v[1]) : '') : date_(v[0]);
    else if (c[1] === 'o') t = v[0] === 'oui' ? 'oui' : '';
    if (t) l.push([c[0], t]);
  });
  return l;
}
function date_(v) {                   // 2027-03-05T20:00 → 05.03.2027 à 20:00 ; 2027-03 → 03.2027 ; une année ou une heure seule restent telles quelles
  var m = /^(\d{4})(?:-(\d\d)(?:-(\d\d)(?:T(\d\d:\d\d))?)?)?$/.exec(v || '');
  return m ? (m[3] ? m[3] + '.' : '') + (m[2] ? m[2] + '.' : '') + m[1] + (m[4] ? ' à ' + m[4] : '') : /^\d\d:\d\d$/.test(v || '') ? v : '';
}
function nombre_(v, dec) {            // 1250.5 → 1'250.50
  var n = parseFloat(String(v).replace(',', '.')), p = Math.abs(n).toFixed(dec === undefined || dec === null ? (Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2) : dec).split('.');
  return (n < 0 ? '-' : '') + p[0].replace(/\B(?=(\d{3})+$)/g, "'") + (p[1] ? '.' + p[1] : '');
}
function nomSur_(v) {                 // un prénom, un nom : des lettres, quatre mots au plus, rien qui ressemble à une adresse
  v = String(v || '').replace(/\s+/g, ' ').trim();
  return /^[\p{L}\p{M}][\p{L}\p{M} .'’-]{0,39}$/u.test(v) && !/\.\S/.test(v) && v.split(' ').length <= 4 ? v : '';
}
function cle_(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function pose_(t, v) {                // « Bonjour {prénom}, » ; ce qui manque s'en va avec l'espace d'avant
  return String(t || '').replace(/([ \u00a0]*)\{([^{}\n]{1,80})\}/g, function (tout, avant, k) { var x = v[cle_(k)]; return x ? avant + x : ''; }).trim();
}

function pieces_(l) {                 // les fichiers du visiteur, en pièces jointes : dix au plus, 20 Mo en tout ; Gmail refuserait le mail entier pour un programme
  var refus = [], poids = 0, joints = [].concat(l || []).slice(0, 10).map(function (x) {
    var nom = String((x && x.nom) || 'fichier').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').slice(-120), data = String((x && x.data) || ''), type = String((x && x.type) || '');
    poids += data.length;
    if (!data || poids > 27e6 || /\.(ade|adp|apk|appx|appxbundle|bat|cab|chm|cmd|com|cpl|diagcab|dll|dmg|ex|ex_|exe|hta|img|ins|iso|isp|jar|jnlp|js|jse|lib|lnk|mde|msc|msi|msix|msp|mst|nsh|pif|ps1|scr|sct|shb|sys|vb|vbe|vbs|vhd|vxd|wsc|wsf|wsh|xll)$/i.test(nom)) { refus.push(nom); return null; }
    try { return Utilities.newBlob(Utilities.base64Decode(data), /^[\w.+-]+\/[\w.+-]+$/.test(type) ? type : 'application/octet-stream', nom); } catch (e) { refus.push(nom); return null; }
  }).filter(Boolean);
  return { joints: joints, refus: refus };
}

function tableau_(l) {
  return '<table style="border-collapse:collapse;font:15px/1.45 Arial,sans-serif;color:#111">'
    + l.map(function (c) {
        return '<tr><td style="padding:6px 14px 6px 0;vertical-align:top;color:#666;white-space:nowrap">' + esc_(c[0])
          + '</td><td style="padding:6px 0;vertical-align:top">' + esc_(c[1]).replace(/\n/g, '<br>') + '</td></tr>';
      }).join('') + '</table>';
}

function lit_(e) {
  var brut = e && e.postData && e.postData.contents;
  if (brut) { try { return JSON.parse(brut); } catch (x) {} }
  var p = (e && e.parameter) || {}, champs = [];              // un formulaire envoyé à l'ancienne, champ par champ
  Object.keys(p).forEach(function (k) { if (['formulaire', 'objet', 'page', 'a'].indexOf(k) < 0) champs.push([k, p[k]]); });
  return { formulaire: p.formulaire, objet: p.objet, page: p.page, a: p.a, champs: champs, miel: p._miel || p['bot-field'] };
}

function garde_() {
  var verrou = LockService.getScriptLock();
  verrou.waitLock(5000);
  try {
    var c = CacheService.getScriptCache(), cle = 'n' + Math.floor(Date.now() / 3600000), n = Number(c.get(cle) || 0);
    if (n >= MAX_PAR_HEURE) return false;
    c.put(cle, String(n + 1), 3700);
    return true;
  } finally { verrou.releaseLock(); }
}

var DOSSIERS = ['', '/apercu'];      // le site publié, puis son aperçu s'il en a un
function lisSite_(chemin) {          // un fichier du site, lu en JSON, ou rien
  try {
    var r = UrlFetchApp.fetch(chemin, { muteHttpExceptions: true, followRedirects: true });
    return r.getResponseCode() === 200 ? JSON.parse(r.getContentText()) : null;
  } catch (x) { return null; }
}
function garde10_(cle, fait) {       // relu sur le site toutes les 10 minutes au plus
  var c = CacheService.getScriptCache(), vu = c.get(cle);
  if (vu) return JSON.parse(vu);
  var v = fait();
  try { c.put(cle, JSON.stringify(v), 600); } catch (x) {}      // trop long pour la mémoire de Google : il sera relu la prochaine fois
  return v;
}
function publie_() {                 // ce que montre le site publié : ses adresses, et ses formulaires qui répondent au visiteur
  return garde10_('publie', function () {
    var l = [], f = [{}, {}];
    SITES.forEach(function (s) {
      DOSSIERS.forEach(function (dos, i) {
        var r = lisSite_(String(s).replace(/\/+$/, '') + dos + '/formulaires.json') || {};
        (r.adresses || []).forEach(function (a) { a = String(a).trim().toLowerCase(); if (a && l.indexOf(a) < 0) l.push(a); });
        Object.keys(r.formulaires || {}).forEach(function (k) { if (!f[i][k]) f[i][k] = r.formulaires[k]; });
      });
    });
    return { adresses: l, formulaires: f };
  });
}
function permises_() { return publie_().adresses; }
function fiche_(id, page) {          // un formulaire, tel que le site le publie ; rempli depuis l'aperçu, celui de l'aperçu d'abord
  var f = publie_().formulaires, k = String(id || ''), a = /\/apercu\//.test(page) ? [f[1], f[0]] : [f[0], f[1]];
  return k ? a[0][k] || a[1][k] || null : null;
}
function modele_(id, page) {         // un modèle de mail, tel que le site le publie
  id = String(id || '').replace(/[^\w-]/g, '');
  if (!id || typeof mailsRemplir_ !== 'function') return null;
  var ici = /\/apercu\//.test(page), m = garde10_('m' + (ici ? 'a' : '') + id, function () {
    var r = null;
    (ici ? DOSSIERS.slice().reverse() : DOSSIERS).forEach(function (dos) { SITES.forEach(function (s) { r = r || lisSite_(String(s).replace(/\/+$/, '') + dos + '/mails/' + id + '.json'); }); });
    return r || {};
  });
  return m && (m.html || m.texte) ? m : null;
}

function destinataire_() {
  return PropertiesService.getScriptProperties().getProperty('DESTINATAIRE') || Session.getEffectiveUser().getEmail();
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function sortie_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
` + (typeof MAILS_REMPLIR === "string" ? "\n" + MAILS_REMPLIR + "\n" : "") + (typeof resaScript === "function" ? "\n" + resaScript() + "\n" : "");
  }

  async function demande(url, corps, ms) {      // la réponse du script, lue en JSON ; une panne de réseau ou un délai dépassé lève une erreur
    const arret = new AbortController(), t = setTimeout(() => arret.abort(), ms || 20000);
    try {
      const r = await fetch(url, corps ? { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corps), signal: arret.signal } : { signal: arret.signal });
      const t_ = await r.text(); try { return JSON.parse(t_); } catch (e) { return { brut: t_.slice(0, 200) }; }
    } finally { clearTimeout(t); }
  }

  /* Ce que répond l'adresse collée : { etat } avec etat « ok », « forme » (ce n'est pas une adresse de script), « hors » (pas de connexion),
     « lent », « muet » (pas de réponse lisible : souvent « Qui a accès » n'est pas sur « Tout le monde »), « autre » (un autre script),
     « ancien » (version), « sites » (manque : les adresses du site qu'il ne connaît pas). */
  async function verifie(url, sites) {
    url = String(url || "").trim();
    if (!FORME.test(url)) return { etat: "forme" };
    if (navigator.onLine === false) return { etat: "hors" };
    let r;
    try { r = await demande(url, null, 20000); } catch (e) { return { etat: e && e.name === "AbortError" ? "lent" : navigator.onLine === false ? "hors" : "muet" }; }
    if (!r || r.brut != null || !r.ok) return { etat: "muet" };
    if (r.service !== SERVICE) return /formulaires/i.test(String(r.service || "")) ? { etat: "ancien", version: 0 } : { etat: "autre" };
    const version = +r.version || 0, resa = +r.resa || 0, connus = (r.sites || []).map(net), manque = (sites || []).filter(s => !connus.includes(net(s)));
    if (version < VERSION) return { etat: "ancien", version, resa };
    if (manque.length) return { etat: "sites", version, manque, resa };
    return { etat: "ok", version, resa };
  }

  /* Un mail d'essai, par le script, comme le ferait un formulaire du site qui écrit à « a » : { etat : ok, trop, refus, muet ; vers : demandee
     (il est parti à « a ») ou compte (à la boîte du compte Google, « a » n'étant pas encore sur le site publié) }. */
  async function essai(url, a) {
    let r;
    try {
      r = await demande(url, { formulaire: "essai", objet: "Essai : formulaires du site", a: a || "", page: "Origami Atelier (mail d'essai)",
        champs: [["Message", "Ceci est un essai envoyé depuis Origami Atelier. S'il est arrivé, les messages des formulaires du site arrivent par mail."]] }, 30000);
    } catch (e) { return { etat: "muet" }; }
    if (r && r.ok) return { etat: "ok", vers: r.vers || "" };
    return { etat: r && r.erreur === "trop" ? "trop" : r && r.brut != null ? "muet" : "refus" };
  }

  return { VERSION, FORME, code, verifie, essai };
})();
