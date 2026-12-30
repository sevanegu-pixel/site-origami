/* Origami Atelier : l'envoi direct des formulaires du site. Un site posé chez un hébergeur sans serveur (GitHub Pages, un simple dossier chez un
   hébergeur…) ne peut pas envoyer de mail lui-même : un petit programme gratuit, un « script Google », le fait à sa place, depuis le compte Google
   de la personne. Ici : son code (code), qu'on copie dans Google Apps Script, et ce qui vérifie l'adresse qu'il donne une fois mis en ligne
   (verifie, essai). Le guide qui mène de l'un à l'autre est dans « Réglages du site », Contact (reglages-site.js) ; les formulaires du site s'en
   servent par mep.formulaires et vivant.js.
   Le script n'écrit qu'aux adresses que montre le site publié (sa liste formulaires.json, faite par mep.adresses_formulaires) : personne ne peut
   s'en servir pour écrire à une adresse de son choix. Il ne garde rien : les messages ne sont que dans les mails.
   VERSION : à augmenter quand le code du script change ; l'appli propose alors de le mettre à jour (« Mettre le script à jour… »). */
"use strict";
const EnvoiFormulaires = (() => {
  const VERSION = 1;
  const SERVICE = "atelier-formulaires";
  const FORME = /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+\/|macros\/)s\/[\w-]{20,}\/exec$/;      // l'« URL de l'application Web » (mep.ENVOI)
  const net = u => String(u || "").trim().replace(/\/+$/, "").toLowerCase();

  /* Le code à coller chez Google. sites : les adresses du site publié ; nom : celui du site, dans l'expéditeur des mails. */
  function code(sites, nom) {
    return String.raw`/* Formulaires du site : reçoit ce que les visiteurs écrivent dans les formulaires du site et vous l'envoie par mail.
   Fait par Origami Atelier, qui guide sa mise en place (Réglages du site › Contact). Il ne garde rien : les messages ne sont que dans vos mails.
   Il n'écrit qu'aux adresses que montre le site publié (sa liste formulaires.json, relue toutes les 10 minutes). Pour une autre adresse,
   ou si le formulaire n'en demande pas, le message arrive dans la boîte du compte Google qui a mis ce script en ligne. */

var VERSION = ${VERSION};
var NOM = ${JSON.stringify(String(nom || ""))};
var SITES = ${JSON.stringify(sites || [])};
var MAX_PAR_HEURE = 40;      // au-delà, il refuse : un robot qui s'acharne ne vide pas le quota de mails du compte (environ 100 par jour)
var MAX_CHAMP = 5000;        // caractères gardés par champ
var CACHES = ['_miel', 'bot-field', 'form-name'];

function doGet() {
  return sortie_({ ok: true, service: '${SERVICE}', version: VERSION, sites: SITES });
}

function doPost(e) {
  try {
    var d = lit_(e);
    if (d.miel) return sortie_({ ok: true });                      // la case cachée est remplie : un robot, on ne dit rien
    var champs = (d.champs || []).filter(function (c) {
      return c && c.length === 2 && CACHES.indexOf(String(c[0])) < 0 && String(c[1]).trim();
    }).slice(0, 40).map(function (c) {
      return [String(c[0]).slice(0, 120), String(c[1]).slice(0, MAX_CHAMP)];
    });
    if (!champs.length) return sortie_({ ok: false, erreur: 'vide' });
    if (!garde_()) return sortie_({ ok: false, erreur: 'trop' });

    var infolettre = /newsletter|infolettre/i.test(String(d.formulaire || ''));
    var mail = '', nom = '';
    champs.forEach(function (c) {
      var v = c[1].trim();
      if (!mail && /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(v)) mail = v;
      if (!nom && /^(nom|name|prénom|prenom)/i.test(c[0])) nom = v.slice(0, 80);
    });
    var objet = String(d.objet || '').slice(0, 150) || (infolettre ? "Inscription à l'infolettre" : 'Message depuis le site');
    var qui = infolettre ? mail : (nom || mail);
    if (qui) objet += ' : ' + qui;

    var compte = destinataire_(), demande = String(d.a || '').trim().toLowerCase(), vers = compte, arrive = 'compte', note = '';
    if (demande && demande === compte.toLowerCase()) arrive = 'demandee';
    else if (demande && permises_().indexOf(demande) >= 0) { vers = demande; arrive = 'demandee'; }
    else if (demande) note = "Le formulaire demandait l'adresse " + demande + ", que le site publié ne montre pas encore : le message arrive donc ici.";

    var page = String(d.page || '').slice(0, 300);
    var pied = 'Envoyé depuis ' + (page || 'le site') + '.' + (mail ? ' « Répondre » écrit directement à ' + mail + '.' : '');
    var texte = champs.map(function (c) { return c[0] + ' : ' + (/\n/.test(c[1]) ? '\n' + c[1] + '\n' : c[1]); }).join('\n')
      + '\n\n—\n' + pied + (note ? '\n' + note : '');
    var html = '<table style="border-collapse:collapse;font:15px/1.45 Arial,sans-serif;color:#111">'
      + champs.map(function (c) {
          return '<tr><td style="padding:6px 14px 6px 0;vertical-align:top;color:#666;white-space:nowrap">' + esc_(c[0])
            + '</td><td style="padding:6px 0;vertical-align:top">' + esc_(c[1]).replace(/\n/g, '<br>') + '</td></tr>';
        }).join('')
      + '</table><p style="font:13px/1.45 Arial,sans-serif;color:#888;margin-top:22px">' + esc_(pied) + (note ? '<br>' + esc_(note) : '') + '</p>';
    var options = { name: NOM ? NOM + ' · formulaire du site' : 'Formulaire du site', htmlBody: html };
    if (mail) options.replyTo = mail;
    MailApp.sendEmail(vers, objet, texte, options);
    return sortie_({ ok: true, vers: arrive });
  } catch (err) {
    console.error(err);
    return sortie_({ ok: false, erreur: 'serveur' });
  }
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

function permises_() {            // les adresses que montre le site publié (et son aperçu, s'il en a un), gardées 10 minutes
  var c = CacheService.getScriptCache(), vu = c.get('permises');
  if (vu) return JSON.parse(vu);
  var l = [];
  SITES.forEach(function (s) {
    ['/formulaires.json', '/apercu/formulaires.json'].forEach(function (f) {
      try {
        var r = UrlFetchApp.fetch(String(s).replace(/\/+$/, '') + f, { muteHttpExceptions: true, followRedirects: true });
        if (r.getResponseCode() === 200) (JSON.parse(r.getContentText()).adresses || []).forEach(function (a) {
          a = String(a).trim().toLowerCase();
          if (a && l.indexOf(a) < 0) l.push(a);
        });
      } catch (x) {}
    });
  });
  c.put('permises', JSON.stringify(l), 600);
  return l;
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
`;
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
    const version = +r.version || 0, connus = (r.sites || []).map(net), manque = (sites || []).filter(s => !connus.includes(net(s)));
    if (version < VERSION) return { etat: "ancien", version };
    if (manque.length) return { etat: "sites", version, manque };
    return { etat: "ok", version };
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
