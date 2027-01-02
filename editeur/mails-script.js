/* Origami Atelier : le script Google d'une boîte mail. Une page ne peut pas lire Gmail elle-même : un petit programme gratuit, un « script Google »,
   posé dans le compte Google de la personne, le fait à sa place et ne répond qu'à elle. Ici : son code (code), qu'on copie dans Google Apps Script. Le
   guide qui mène de l'un à l'autre est dans mails-relie.js ; ce qui lui parle, dans mails-porte.js.
   La clé est tirée au hasard sur l'ordinateur de la personne. Le script n'en garde que l'empreinte (SHA-256) : lire son code ne donne pas la clé, et
   sans elle il ne répond à personne. Il ne sait pas effacer un mail pour de bon : au pire, la corbeille, où Gmail le garde 30 jours.
   Les mails arrivent ici tout faits (mails-mime.js) : le script les confie à Gmail tels quels.
   VERSION : à augmenter quand le code du script change ; l'appli propose alors de le mettre à jour. */
"use strict";
const MailsScript = (() => {
  const VERSION = 1, SERVICE = "atelier-boite";
  const FORME = /^https:\/\/script\.google\.com\/(a\/macros\/[A-Za-z0-9.-]+\/|macros\/)s\/[\w-]{20,}\/exec$/;

  /* Une clé neuve : 256 bits au hasard, et son empreinte pour le script. */
  function cleNeuve() { const o = crypto.getRandomValues(new Uint8Array(32)); return btoa(String.fromCharCode(...o)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  async function empreinte(cle) { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(cle)); return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, "0")).join(""); }

  function code(empreinteCle) {
    if (!/^[0-9a-f]{64}$/.test(empreinteCle)) throw new Error("empreinte");
    return String.raw`/* Boîte mail : laisse Origami Atelier lire, ranger et envoyer les mails de ce compte Gmail. Fait par Origami Atelier, qui guide sa mise en place.
   Il ne répond qu'à qui connaît la clé, tirée au hasard sur votre ordinateur : ici, il n'y en a que l'empreinte, qui ne permet pas de la retrouver.
   Il n'efface jamais un mail pour de bon : il le met à la corbeille, où Gmail le garde 30 jours. Il ne garde rien, sauf l'heure des envois programmés.
   Pour couper l'accès : « Déployer », « Gérer les déploiements », « Archiver ». */

var VERSION = ${VERSION};
var EMPREINTE = '${empreinteCle}';
var API = 'https://gmail.googleapis.com/gmail/v1/users/me/';
var PAGE = 30;

/* ---------- la porte ---------- */
function doGet() { return sortie_({ ok: true, service: '${SERVICE}', version: VERSION }); }

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (x) { return sortie_({ ok: false, erreur: 'illisible' }); }
  if (!connue_(d && d.jeton)) return sortie_({ ok: false, erreur: 'cle', version: VERSION });
  return sortie_(fait_(d.f, d.args));
}
function fait_(f, args) {
  if (!Object.prototype.hasOwnProperty.call(PORTES, String(f))) return { ok: false, erreur: 'inconnue', version: VERSION };
  try { return { ok: true, r: PORTES[f].apply(null, args || []) }; }
  catch (err) { if (!err.code) console.error(err); return { ok: false, erreur: err.code || 'script', dit: String(err.message || err).slice(0, 400) }; }
}
function connue_(jeton) {
  if (typeof jeton !== 'string' || jeton.length < 20 || jeton.length > 200) return false;
  var h = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, jeton, Utilities.Charset.UTF_8).map(function (o) { return ((o + 256) % 256 + 256).toString(16).slice(1); }).join('');
  var ecart = h.length === EMPREINTE.length ? 0 : 1;
  for (var i = 0; i < h.length; i++) ecart |= h.charCodeAt(i) ^ EMPREINTE.charCodeAt(i);
  return ecart === 0;
}
function sortie_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
/* Jamais appelée : elle fait seulement demander à Google l'accès à Gmail au moment de l'accord. */
function acces_() { GmailApp.getInboxUnreadCount(); }

var PORTES = {
  bonjour: bonjour_, lot: lot_, dossiers: dossiers_, liste: liste_, ouvre: ouvre_, ouvreTous: ouvreTous_, piece: piece_, source: source_, neuf: neuf_, adresses: adresses_,
  agit: agit_, agitMail: agitMail_, libelle: libelle_, brouillon: brouillon_, brouillonRetire: brouillonRetire_, envoie: envoie_, envoieTous: envoieTous_,
  programme: programme_, programmes: programmes_, programmeRetire: programmeRetire_, programmeMaintenant: programmeMaintenant_,
  programmeTous: programmeTous_, programmeRetireTous: programmeRetireTous_, reponses: reponses_, traduit: traduit_
};
/* Plusieurs demandes en un seul aller-retour : [['dossiers', []], ['liste', [{}]]] */
function lot_(l) { return (l || []).slice(0, 12).map(function (x) { return x[0] === 'lot' ? { ok: false, erreur: 'inconnue' } : fait_(x[0], x[1]); }); }

/* ---------- parler à Gmail ---------- */
function souci_(code, message) { var e = new Error(message || code); e.code = code; return e; }
function requete_(x) {
  if (typeof x === 'string') x = { c: x };
  var r = { url: API + x.c, method: x.m || 'get', headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true };
  if (x.d !== undefined) { r.contentType = 'application/json'; r.payload = JSON.stringify(x.d); }
  return r;
}
/* Beaucoup de demandes à la fois ; celles que Gmail refuse pour l'instant (429, 5xx) sont redemandées. Une qui rate rend null. */
function tous_(l) {
  if (!l.length) return [];
  var rep = UrlFetchApp.fetchAll(l.map(requete_));
  for (var tour = 1; tour <= 3; tour++) {
    var encore = [];
    rep.forEach(function (r, i) { var c = r.getResponseCode(); if (c === 429 || c >= 500 || (c === 403 && /rate/i.test(r.getContentText()))) encore.push(i); });
    if (!encore.length) break;
    Utilities.sleep(600 * tour);
    UrlFetchApp.fetchAll(encore.map(function (i) { return requete_(l[i]); })).forEach(function (r, k) { rep[encore[k]] = r; });
  }
  return rep.map(function (r) { var c = r.getResponseCode(); if (c < 200 || c > 299) return null; try { return JSON.parse(r.getContentText() || '{}'); } catch (e) { return null; } });
}
/* Une seule demande ; une erreur est dite avec un mot que l'appli comprend. */
function un_(c, m, d) {
  var r, k, q = requete_({ c: c, m: m, d: d });
  for (var tour = 0; tour < 3; tour++) {
    r = UrlFetchApp.fetch(q.url, q); k = r.getResponseCode();
    if (k < 500 && k !== 429) break;
    if (m === 'post' && k >= 500) break;                     // un envoi peut être parti malgré l'erreur : on ne le refait pas
    Utilities.sleep(800 * (tour + 1));
  }
  var t = r.getContentText();
  if (k >= 200 && k < 300) { try { return JSON.parse(t || '{}'); } catch (e) { return {}; } }
  var dit = ''; try { dit = JSON.parse(t).error.message || ''; } catch (e) { dit = t.slice(0, 200); }
  if (/has not been used|is disabled|accessNotConfigured|SERVICE_DISABLED/i.test(t)) throw souci_('service', dit);
  if (k === 401 || /insufficient|ACCESS_TOKEN_SCOPE/i.test(t)) throw souci_('droits', dit);
  if (k === 404) throw souci_('absent', dit);
  if (k === 429 || /limit|quota/i.test(dit)) throw souci_('trop', dit);
  if (k === 400 && /recipient|address|\bto\b header/i.test(dit)) throw souci_('adresse', dit);
  throw souci_(k >= 500 ? 'panne' : 'gmail', 'Gmail ' + k + (dit ? ' : ' + dit : ''));
}
function garde_(cle, secondes, f) {
  var c = CacheService.getScriptCache(), v = c.get(cle);
  if (v) { try { return JSON.parse(v); } catch (e) {} }
  var x = f(); try { c.put(cle, JSON.stringify(x), secondes); } catch (e) {} return x;
}
function oublie_(l) { CacheService.getScriptCache().removeAll(l); }
var enc_ = encodeURIComponent;

/* ---------- lire les en-têtes ---------- */
function tete_(p, nom) {
  var h = (p && p.headers) || [], n = nom.toLowerCase();
  for (var i = 0; i < h.length; i++) if (String(h[i].name).toLowerCase() === n) return String(h[i].value || '');
  return '';
}
function adressesDe_(t) { return (String(t || '').match(/[^\s<>,;"'()]+@[^\s<>,;"'()]+\.[^\s<>,;"'().]{2,}/g) || []).map(function (x) { return x.toLowerCase(); }); }
function adresse_(de) { var m = String(de || '').match(/<\s*([^<>\s]+@[^<>\s]+)\s*>/); return m ? m[1].toLowerCase() : adressesDe_(de)[0] || ''; }
function nom_(de) { var m = String(de || '').match(/^\s*"?((?:[^"<\\]|\\.)*?)"?\s*</), n = m ? m[1].replace(/\\(.)/g, '$1').trim() : ''; return n || adresse_(de); }
function texte_(s) { return String(s || '').replace(/&#(\d+);/g, function (x, n) { return String.fromCharCode(+n); }).replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/[\u200b-\u200f\u034f\ufeff\u00ad]+/g, '').replace(/\s+/g, ' ').trim(); }
function echappe_(t) { return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
/* Qui écrit. Un message d'un formulaire du site part du compte lui-même, avec la personne dans « Répondre à » et son nom au bout de l'objet : c'est elle qui écrit, pas « Moi ». */
function auteur_(p, moi) {
  var de = tete_(p, 'From'), a = adresse_(de), n = nom_(de), rep = adresse_(tete_(p, 'Reply-To'));
  if (!/(^F| · f)ormulaire du site$/.test(n)) return { nom: n, email: a, repondre: rep, moi: moi.indexOf(a) >= 0 ? 1 : 0, site: 0 };
  var x = / : ([^:@\d]{2,80})$/.exec(tete_(p, 'Subject')), qui = x && x[1].trim().split(/\s+/).length < 6 ? x[1].trim() : '';
  return { nom: qui || rep || n, email: rep || a, repondre: rep, moi: 0, site: 1 };
}
function auto_(p) { var a = tete_(p, 'Auto-Submitted').toLowerCase(); return !!(a && a !== 'no') || !!tete_(p, 'X-Autoreply') || /^\s*(r[ée]ponse automatique|auto(matic)?[ -]?reply|out of (the )?office|absence\b)/i.test(tete_(p, 'Subject')); }

/* ---------- le compte ---------- */
function moi_() {                       // l'adresse du compte et celles depuis lesquelles il écrit
  return garde_('moi', 21600, function () {
    var p = un_('profile'), s = tous_(['settings/sendAs'])[0] || {};
    return { email: String(p.emailAddress || '').toLowerCase(), envoi: (s.sendAs || []).filter(function (x) { return x.isPrimary || !x.verificationStatus || x.verificationStatus === 'accepted'; }).map(function (x) {
      return { email: String(x.sendAsEmail || '').toLowerCase(), nom: x.displayName || '', signature: x.signature || '', defaut: !!x.isDefault, repondre: x.replyToAddress || '' }; }) };
  });
}
function miennes_() { var m = moi_(); return [m.email].concat(m.envoi.map(function (x) { return x.email; })); }
function bonjour_() {
  oublie_(['moi']); var m = moi_(), p = un_('profile');
  return { version: VERSION, email: m.email, envoi: m.envoi, h: String(p.historyId || ''), mails: p.messagesTotal || 0, fuseau: Session.getScriptTimeZone() };
}

/* ---------- les dossiers ---------- */
var DOSSIERS = {
  reception: { l: ['INBOX'], q: 'in:inbox' }, suivis: { l: ['STARRED'], q: 'is:starred' }, importants: { l: ['IMPORTANT'], q: 'is:important' }, envoyes: { l: ['SENT'], q: 'in:sent' }, brouillons: { l: ['DRAFT'], q: 'in:drafts' },
  tous: { q: '-in:spam -in:trash' }, spam: { l: ['SPAM'], q: 'in:spam', tout: 1 }, corbeille: { l: ['TRASH'], q: 'in:trash', tout: 1 }
};
function libelles_() {
  return garde_('libelles', 600, function () { return (un_('labels').labels || []).filter(function (l) { return l.type === 'user'; }).map(function (l) { return { id: l.id, nom: l.name, c: (l.color || {}).backgroundColor || '' }; }); });
}
function dossiers_() {
  return garde_('dossiers', 45, function () {
    var L = libelles_(), D = ['INBOX', 'DRAFT', 'SPAM'], r = tous_(D.concat(L.slice(0, 80).map(function (l) { return l.id; })).map(function (i) { return 'labels/' + enc_(i) + '?fields=threadsUnread,threadsTotal'; }));
    var n = function (i, k) { return Number((r[i] || {})[k] || 0); };
    return { reception: n(0, 'threadsUnread'), brouillons: Math.max(0, n(1, 'threadsTotal') - Object.keys(envois_(true)).length), spam: n(2, 'threadsUnread'), programmes: envois_().filter(function (x) { return !fini_(x); }).length,
      libelles: L.map(function (l, i) { return { id: l.id, nom: l.nom, c: l.c, n: n(D.length + i, 'threadsUnread') }; }).sort(function (a, b) { return a.nom.localeCompare(b.nom, 'fr'); }) };
  });
}

/* ---------- la liste ---------- */
/* o : { dossier, libelle (numéro), q (ce qu'on cherche, à la façon de Gmail), suite, n } → { fils, suite } */
function liste_(o) {
  o = o || {};
  var D = DOSSIERS[o.dossier] || DOSSIERS.reception, n = Math.min(Math.max(+o.n || PAGE, 1), 60), q = String(o.q || '').trim(), c = 'threads?maxResults=' + n, L = o.libelle ? [String(o.libelle)] : D.l;
  if (L) c += L.map(function (l) { return '&labelIds=' + enc_(l); }).join(''); else q = (q ? D.q + ' ' : '') + q;
  if (q) c += '&q=' + enc_(q);
  if ((D.tout && !o.libelle) || /\bin:(spam|trash|anywhere)\b/.test(q)) c += '&includeSpamTrash=true';
  if (o.suite) c += '&pageToken=' + enc_(String(o.suite));
  var p = un_(c + '&fields=' + enc_('threads(id,historyId),nextPageToken')), fils = resumes_(p.threads || []);
  if (o.dossier === 'brouillons' && !o.libelle) { var prog = envois_(true), b = Object.keys(prog).length ? brouillonsDe_() : {}; fils = fils.filter(function (f) { return !prog[b[f.fb]]; }); }      // un envoi programmé n'est plus un brouillon
  return { fils: fils, suite: p.nextPageToken || '' };
}
/* Ce que la liste montre d'une conversation, gardé tant qu'elle ne bouge pas (historyId) : relire la liste ne coûte alors qu'une demande. */
function resumes_(l) {
  if (!l.length) return [];
  var c = CacheService.getScriptCache(), cle = function (t) { return 'f' + VERSION + ':' + t.id + ':' + (t.historyId || ''); }, la = {}; try { la = c.getAll(l.map(cle)) || {}; } catch (e) {}
  var manque = l.filter(function (t) { return !la[cle(t)]; }), champs = '&fields=' + enc_('id,historyId,messages(id,labelIds,snippet,internalDate,payload(mimeType,headers))');
  var lus = tous_(manque.map(function (t) { return 'threads/' + t.id + '?format=metadata' + ['From', 'To', 'Cc', 'Subject', 'Reply-To', 'Auto-Submitted'].map(function (h) { return '&metadataHeaders=' + h; }).join('') + champs; }));
  var moi = miennes_(), neufs = {}, par = {};
  manque.forEach(function (t, i) { var r = lus[i] && resume_(lus[i], moi); if (r) { r.h = String(t.historyId || lus[i].historyId || ''); par[t.id] = r; neufs[cle(t)] = JSON.stringify(r); } });
  try { if (Object.keys(neufs).length) c.putAll(neufs, 21600); } catch (e) {}
  return l.map(function (t) { if (par[t.id]) return par[t.id]; try { return JSON.parse(la[cle(t)]); } catch (e) { return null; } }).filter(Boolean);
}
function resume_(t, moi) {
  var ms = t.messages || []; if (!ms.length) return null;
  var vrais = ms.filter(function (m) { return (m.labelIds || []).indexOf('DRAFT') < 0; }), fin = vrais.length ? vrais[vrais.length - 1] : ms[ms.length - 1], lab = {}, qui = [], email = '', pieces = 0, fb = '', site = 0;
  ms.forEach(function (m) {
    (m.labelIds || []).forEach(function (l) { lab[l] = 1; }); if ((m.labelIds || []).indexOf('DRAFT') >= 0) fb = m.id; if (/^multipart\/mixed/i.test((m.payload || {}).mimeType || '')) pieces = 1;
  });
  vrais.forEach(function (m) { var x = auteur_(m.payload, moi), n = x.moi ? 'Moi' : x.nom; if (!x.moi) email = x.repondre || x.email; if (x.site) site = 1; if (qui.indexOf(n) < 0) qui.push(n); });
  var vers = tete_(fin.payload, 'To'), aQui = adressesDe_(vers).filter(function (a) { return moi.indexOf(a) < 0; });
  if (!email) email = aQui[0] || '';
  return { id: t.id, objet: tete_(ms[0].payload, 'Subject'), date: Number(fin.internalDate) || 0, nb: vrais.length || 1, qui: qui.slice(-4), vers: qui.length === 1 && qui[0] === 'Moi' || !vrais.length ? (vers ? nom_(vers.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)[0]) : '') : '', autres: Math.max(0, aQui.length - 1), email: email,
    extrait: texte_(fin.snippet).slice(0, 180), nonLu: lab.UNREAD ? 1 : 0, suivi: lab.STARRED ? 1 : 0, recu: lab.INBOX ? 1 : 0, spam: lab.SPAM ? 1 : 0, corbeille: lab.TRASH ? 1 : 0, brouillon: lab.DRAFT ? 1 : 0, fb: fb, pieces: pieces,
    auto: auto_(fin.payload) ? 1 : 0, site: site, lib: Object.keys(lab).filter(function (l) { return /^Label_/.test(l); }) };
}

/* ---------- une conversation ---------- */
function ouvre_(id, o) {
  o = o || {}; var t = un_('threads/' + enc_(id) + '?format=full');
  if (o.lu && (t.messages || []).some(function (m) { return (m.labelIds || []).indexOf('UNREAD') >= 0; })) {
    var l = un_('threads/' + enc_(id) + '/modify', 'post', { removeLabelIds: ['UNREAD'] }); oublie_(['dossiers']);
    t.messages.forEach(function (m) { m.labelIds = (m.labelIds || []).filter(function (x) { return x !== 'UNREAD'; }); });
    var h = tous_(['threads/' + enc_(id) + '?format=minimal&fields=historyId'])[0]; if (h) t.historyId = h.historyId;
  }
  return fil_(t, 9e6);
}
/* De quoi lire sans connexion : les conversations demandées, tant qu'il reste du temps et de la place. */
function ouvreTous_(ids) {
  var t0 = Date.now(), r = [], poids = 0; ids = (ids || []).slice(0, 40);
  for (var i = 0; i < ids.length && Date.now() - t0 < 25000 && poids < 12e6; i += 5)
    tous_(ids.slice(i, i + 5).map(function (x) { return 'threads/' + enc_(x) + '?format=full'; })).forEach(function (t) { if (!t) return; var f = fil_(t, 2e6); poids += JSON.stringify(f).length; r.push(f); });
  return r;
}
function fil_(t, place) {
  var moi = miennes_(), ms = t.messages || [], lab = {}, images = {}, reste = { n: place }; if (!ms.length) throw souci_('absent');
  ms.forEach(function (m) { parties_(m.payload, function (p) { if (/^image\//i.test(p.mimeType || '') && p.body) [tete_(p, 'Content-ID').replace(/^\s*<|>\s*$/g, ''), tete_(p, 'X-Attachment-Id').trim()].forEach(function (k) { if (k && !images[k]) images[k] = { m: m.id, p: p }; }); }); });
  var brouillons = ms.some(function (m) { return (m.labelIds || []).indexOf('DRAFT') >= 0; }) ? brouillonsDe_() : {}, prog = envois_(true);
  var L = ms.map(function (m) { (m.labelIds || []).forEach(function (l) { lab[l] = 1; }); return mail_(m, images, moi, reste); });
  L.forEach(function (m) { if (m.brouillon) { m.bid = brouillons[m.id] || ''; if (prog[m.bid]) { m.programme = prog[m.bid].quand; m.envoi = prog[m.bid].id; } } });
  var autres = L.filter(function (m) { return !m.moi && !m.brouillon; }), der = autres[autres.length - 1];
  return { id: t.id, h: String(t.historyId || ''), objet: L[0].objet, mails: L, email: der ? der.repondre || der.email : adressesDe_(L[L.length - 1].a).filter(function (a) { return moi.indexOf(a) < 0; })[0] || '',
    nonLu: lab.UNREAD ? 1 : 0, suivi: lab.STARRED ? 1 : 0, recu: lab.INBOX ? 1 : 0, spam: lab.SPAM ? 1 : 0, corbeille: lab.TRASH ? 1 : 0, lib: Object.keys(lab).filter(function (l) { return /^Label_/.test(l); }) };
}
function parties_(p, f) { if (!p) return; f(p); (p.parts || []).forEach(function (x) { parties_(x, f); }); }
function decode_(p) {
  var o = Utilities.base64DecodeWebSafe(p.body.data), cs = (tete_(p, 'Content-Type').match(/charset\s*=\s*"?([^";\s]+)/i) || [])[1] || 'UTF-8', t = Utilities.newBlob(o).getDataAsString('UTF-8');
  if (/^utf-?8$/i.test(cs) || t.indexOf('\ufffd') < 0) return t;
  try { return Utilities.newBlob(o).getDataAsString(cs); } catch (e) { return t; }
}
function base64_(s) { s = String(s || '').replace(/-/g, '+').replace(/_/g, '/').replace(/\s+/g, ''); while (s.length % 4) s += '='; return s; }
function mail_(m, images, moi, reste) {
  var P = m.payload || {}, html = '', txt = '', pieces = [], lab = m.labelIds || [], de = tete_(P, 'From'), vues = {};
  parties_(P, function (p) {
    var b = p.body || {}, dispo = tete_(p, 'Content-Disposition');
    if (p.filename && (b.attachmentId || b.data)) pieces.push({ nom: p.filename, type: p.mimeType || '', taille: Number(b.size || 0), id: b.attachmentId || '', part: p.partId || '', cid: tete_(p, 'Content-ID').replace(/^\s*<|>\s*$/g, ''), dedans: /^inline/i.test(dispo) ? 1 : 0 });
    else if (b.data && /^text\/html/i.test(p.mimeType) && !/^attachment/i.test(dispo)) html += (html ? '<hr>' : '') + decode_(p);
    else if (b.data && /^text\/plain/i.test(p.mimeType) && !/^attachment/i.test(dispo)) txt += (txt ? '\n' : '') + decode_(p);
    else if (/^text\/calendar/i.test(p.mimeType) && (b.attachmentId || b.data)) pieces.push({ nom: 'invitation.ics', type: 'text/calendar', taille: Number(b.size || 0), id: b.attachmentId || '', part: p.partId || '', cid: '', dedans: 0 });
  });
  if (html) {                           // les images posées dans le texte arrivent avec lui, tant qu'il y a la place
    var cids = []; html.replace(/cid:([^"'\s)>]+)/gi, function (x, c) { try { c = decodeURIComponent(c); } catch (e) {} if (cids.indexOf(c) < 0) cids.push(c); return ''; });
    cids = cids.filter(function (c) { var i = images[c], n = i && Number(i.p.body.size || 0); if (!i || n > 4e6 || n > reste.n) return false; reste.n -= n; return true; });
    var aLire = cids.filter(function (c) { return !images[c].p.body.data && images[c].p.body.attachmentId; }), lues = tous_(aLire.map(function (c) { return 'messages/' + images[c].m + '/attachments/' + enc_(images[c].p.body.attachmentId); }));
    aLire.forEach(function (c, k) { if (lues[k] && lues[k].data) images[c].p.body.data = lues[k].data; });
    cids.forEach(function (c) { var p = images[c].p; if (!p.body.data) return; vues[c] = 1; var u = 'data:' + String(p.mimeType).replace(/[^\w\/.+-]/g, '') + ';base64,' + base64_(p.body.data); html = html.split('cid:' + c).join(u).split('cid:' + enc_(c)).join(u); });
  }
  var mid = tete_(P, 'Message-ID'), qui = auteur_(P, moi);
  return { id: m.id, de: de, nom: qui.nom, email: qui.email, a: tete_(P, 'To'), cc: tete_(P, 'Cc'), cci: tete_(P, 'Bcc'), repondre: qui.repondre, objet: tete_(P, 'Subject'), date: Number(m.internalDate) || 0, html: html, texte: html ? '' : txt, extrait: texte_(m.snippet).slice(0, 180),
    pieces: pieces.filter(function (x) { return !(x.cid && vues[x.cid]); }), moi: qui.moi, site: qui.site, nonLu: lab.indexOf('UNREAD') >= 0 ? 1 : 0, brouillon: lab.indexOf('DRAFT') >= 0 ? 1 : 0, auto: auto_(P) ? 1 : 0, mid: mid, refs: (tete_(P, 'References') + ' ' + mid).trim().slice(-3000), stop: tete_(P, 'List-Unsubscribe') };
}
function piece_(mail, id, part) {       // une pièce jointe, en base64 ; son numéro change à chaque lecture chez Gmail : la place dans le mail, elle, ne bouge pas
  var r = id && tous_(['messages/' + enc_(mail) + '/attachments/' + enc_(id)])[0];
  if (!r || !r.data) { var m = un_('messages/' + enc_(mail) + '?format=full'), p = null; parties_(m.payload, function (x) { if (x.partId === part && x.body) p = x.body; }); r = p && p.data ? p : p && p.attachmentId ? un_('messages/' + enc_(mail) + '/attachments/' + enc_(p.attachmentId)) : null; }
  if (!r || !r.data) throw souci_('absent');
  return { base64: base64_(r.data) };
}
function source_(mail) { return { base64: base64_(un_('messages/' + enc_(mail) + '?format=raw').raw) }; }

/* ---------- ce qui a changé depuis la dernière fois ---------- */
/* h : le repère rendu la fois d'avant → { h, fils (celles qui ont bougé), arrives: [{ fil, de, objet, extrait }] } ; { h, perime } quand le repère est trop vieux */
function neuf_(h) {
  if (!h) return { h: String(un_('profile').historyId || ''), perime: 1 };
  var fils = {}, recus = [], page = '', fin = h, tours = 0;
  do {
    var r;
    try { r = un_('history?maxResults=500&startHistoryId=' + enc_(h) + (page ? '&pageToken=' + enc_(page) : '')); } catch (e) { if (e.code === 'absent') return { h: String(un_('profile').historyId || ''), perime: 1 }; throw e; }
    fin = String(r.historyId || fin); page = r.nextPageToken || '';
    (r.history || []).forEach(function (x) {
      ['messagesAdded', 'messagesDeleted', 'labelsAdded', 'labelsRemoved'].forEach(function (k) { (x[k] || []).forEach(function (y) { if (y.message) fils[y.message.threadId] = 1; }); });
      (x.messagesAdded || []).forEach(function (y) { var l = y.message.labelIds || []; if (l.indexOf('INBOX') >= 0 && l.indexOf('UNREAD') >= 0) recus.push(y.message.id); });
    });
  } while (page && ++tours < 4);
  if (page) return { h: String(un_('profile').historyId || ''), perime: 1 };
  if (Object.keys(fils).length) oublie_(['dossiers', 'brouillons']);
  var moi = recus.length ? miennes_() : [], lus = tous_(recus.slice(-6).map(function (i) { return 'messages/' + i + '?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Reply-To'; }));
  return { h: fin, fils: Object.keys(fils), nb: recus.length, arrives: lus.filter(Boolean).map(function (m) { var x = auteur_(m.payload, moi); return { fil: m.threadId, de: x.nom, email: x.email, moi: x.moi, objet: tete_(m.payload, 'Subject'), extrait: texte_(m.snippet).slice(0, 140), lab: m.labelIds || [] }; }).filter(function (m) { return !m.moi && m.lab.indexOf('UNREAD') >= 0; }) };
}
/* Qui a répondu, dans chacune de ces conversations : [{ fil, mid et objet (notre dernier mail), l: [{ de, email, date, extrait, auto, refus }] }]. auto : une réponse automatique, une absence ; refus : le
   mail n'est pas arrivé (celui que Gmail renvoie lui-même). Une conversation effacée rend { fil, absent: 1 } ; une que Gmail n'a pas voulu lire n'est pas dans la réponse. */
function reponses_(ids) {
  ids = (ids || []).map(String).filter(Boolean).slice(0, 60); var moi = miennes_(), r = [];
  for (var i = 0; i < ids.length; i += 20) {
    var lot = ids.slice(i, i + 20), T = tous_(lot.map(function (x) { return 'threads/' + enc_(x) + '?format=metadata' + ['From', 'Reply-To', 'Subject', 'Auto-Submitted', 'X-Autoreply', 'X-Failed-Recipients', 'Message-ID'].map(function (h) { return '&metadataHeaders=' + h; }).join('') + '&fields=' + enc_('id,messages(labelIds,snippet,internalDate,payload(headers))'); }));
    T.forEach(function (t, k) {
      if (!t) { try { un_('threads/' + enc_(lot[k]) + '?format=minimal&fields=id'); } catch (e) { if (e.code === 'absent') r.push({ fil: lot[k], absent: 1, l: [] }); } return; }
      var l = [], o = { fil: t.id, mid: '', objet: '', l: l }; (t.messages || []).forEach(function (m) {
        if ((m.labelIds || []).indexOf('DRAFT') >= 0) return; var x = auteur_(m.payload, moi), refus = !!tete_(m.payload, 'X-Failed-Recipients') || /^(mailer-daemon|postmaster)@/.test(x.email);
        if (x.moi || (!x.site && (m.labelIds || []).indexOf('SENT') >= 0)) { o.mid = tete_(m.payload, 'Message-ID'); o.objet = tete_(m.payload, 'Subject'); return; }
        l.push({ de: x.nom, email: x.email, date: Number(m.internalDate) || 0, extrait: texte_(m.snippet).slice(0, 180), auto: !refus && auto_(m.payload) ? 1 : 0, refus: refus ? 1 : 0 });
      });
      r.push(o);
    });
  }
  return r;
}
/* Traduit des bouts de texte ; la langue de départ se devine. */
function traduit_(l, vers) {
  try { return (l || []).slice(0, 60).map(function (t) { t = String(t || ''); return t.trim() ? LanguageApp.translate(t.slice(0, 20000), '', String(vers || 'fr').slice(0, 5)) : t; }); }
  catch (e) { throw /too many|trop de fois|limit/i.test(String(e.message)) ? souci_('trop', e.message) : e; }
}
/* Les gens à qui ce compte écrit, le plus souvent d'abord : de quoi compléter une adresse qu'on tape. */
function adresses_() {
  return garde_('adresses', 21600, function () {
    var moi = miennes_(), t = {}, l = (un_('messages?maxResults=300&labelIds=SENT&fields=messages(id)').messages || []);
    for (var i = 0; i < l.length; i += 100) tous_(l.slice(i, i + 100).map(function (m) { return 'messages/' + m.id + '?format=metadata&metadataHeaders=To&metadataHeaders=Cc&fields=payload(headers)'; })).forEach(function (m) {
      if (m) (tete_(m.payload, 'To') + ',' + tete_(m.payload, 'Cc')).split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).forEach(function (x) { var a = adresse_(x); if (!a || moi.indexOf(a) >= 0) return; var n = nom_(x); t[a] = t[a] || [a, '', 0]; t[a][2]++; if (n !== a && !t[a][1]) t[a][1] = n; });
    });
    return Object.keys(t).map(function (k) { return t[k]; }).sort(function (a, b) { return b[2] - a[2]; }).slice(0, 800);
  });
}

/* ---------- ranger ---------- */
function agit_(ids, quoi, x) {          // sur des conversations entières
  ids = (ids || []).map(String).filter(Boolean).slice(0, 100); if (!ids.length) return { n: 0 };
  var G = { archive: [[], ['INBOX']], reception: [['INBOX'], ['SPAM']], lu: [[], ['UNREAD']], nonLu: [['UNREAD'], []], suit: [['STARRED'], []], neSuitPlus: [[], ['STARRED']], spam: [['SPAM'], ['INBOX']], pasSpam: [['INBOX'], ['SPAM']], libelle: [[x], []], delibelle: [[], [x]], range: [[x], ['INBOX']] }, c = '/modify', d;
  if (quoi === 'corbeille') c = '/trash'; else if (quoi === 'restaure') c = '/untrash'; else if (!Object.prototype.hasOwnProperty.call(G, quoi) || (/libelle|range/.test(quoi) && !x)) throw souci_('inconnue'); else d = { addLabelIds: G[quoi][0], removeLabelIds: G[quoi][1] };
  var r = tous_(ids.map(function (i) { return { c: 'threads/' + enc_(i) + c, m: 'post', d: d || {} }; })), rates = ids.filter(function (i, k) { return !r[k]; });
  if (rates.length === ids.length) un_('threads/' + enc_(ids[0]) + c, 'post', d || {});      // rien n'a marché : dire pourquoi
  if (quoi === 'restaure') tous_(ids.map(function (i) { return { c: 'threads/' + enc_(i) + '/modify', m: 'post', d: { addLabelIds: ['INBOX'] } }; }));
  oublie_(['dossiers']); return { n: ids.length - rates.length, rates: rates };
}
function agitMail_(id, quoi) {          // sur un seul mail d'une conversation
  var c = { corbeille: '/trash', restaure: '/untrash' }[quoi]; oublie_(['dossiers']);
  if (c) un_('messages/' + enc_(id) + c, 'post', {}); else if (quoi === 'nonLu') un_('messages/' + enc_(id) + '/modify', 'post', { addLabelIds: ['UNREAD'] }); else throw souci_('inconnue');
  return true;
}
function libelle_(nom, id) {            // en créer un, ou renommer celui-là
  nom = String(nom || '').trim(); if (!nom) throw souci_('vide'); oublie_(['libelles', 'dossiers']);
  var deja = !id && (un_('labels').labels || []).filter(function (l) { return l.name.toLowerCase() === nom.toLowerCase(); })[0];
  var l = deja || un_('labels' + (id ? '/' + enc_(id) : ''), id ? 'patch' : 'post', id ? { name: nom } : { name: nom, labelListVisibility: 'labelShow', messageListVisibility: 'show' });
  return { id: l.id, nom: l.name };
}

/* ---------- écrire ---------- */
/* m : { raw (le mail entier, en base64url), fil (la conversation où il prend place), brouillon (son numéro), cle (un mot au hasard : le même mail ne part pas deux fois) } */
function brouillonsDe_() {              // le numéro d'un mail → celui de son brouillon
  return garde_('brouillons', 60, function () {
    var t = {}, page = '', n = 0;
    do { var r = un_('drafts?maxResults=500&fields=' + enc_('nextPageToken,drafts(id,message(id))') + (page ? '&pageToken=' + enc_(page) : '')); (r.drafts || []).forEach(function (d) { if (d.message) t[d.message.id] = d.id; }); page = r.nextPageToken || ''; } while (page && ++n < 4);
    return t;
  });
}
function corps_(m) { var c = { raw: String(m.raw || '') }; if (!c.raw) throw souci_('vide'); if (m.fil) c.threadId = String(m.fil); return c; }
function parti_(cle) { return cle ? CacheService.getScriptCache().get('p:' + String(cle).slice(0, 60)) : null; }
function noteParti_(cle, v) { if (cle) CacheService.getScriptCache().put('p:' + String(cle).slice(0, 60), v || '1', 21600); }
function brouillon_(m) {
  if (parti_(m.cle)) return { parti: 1 };
  var d, c = { message: corps_(m) };
  if (m.brouillon) { try { d = un_('drafts/' + enc_(m.brouillon), 'put', c); } catch (e) { if (e.code !== 'absent') throw e; } }      // effacé ailleurs entre-temps : il renaît
  if (!d) d = un_('drafts', 'post', c);
  oublie_(['brouillons', 'dossiers']); return { brouillon: d.id, mail: (d.message || {}).id || '', fil: (d.message || {}).threadId || '' };
}
function brouillonRetire_(id) {
  if (envois_().some(function (x) { return x.brouillon === id && !fini_(x); })) throw souci_('programme');
  try { un_('drafts/' + enc_(id), 'delete'); } catch (e) { if (e.code !== 'absent') throw e; }
  oublie_(['brouillons', 'dossiers']); return true;
}
function envoie_(m) {
  var deja = parti_(m.cle); if (deja) return { deja: 1, mail: deja === '1' ? '' : deja };
  var r = un_('messages/send', 'post', corps_(m)); noteParti_(m.cle, r.id);
  if (m.brouillon) { try { un_('drafts/' + enc_(m.brouillon), 'delete'); } catch (e) {} }
  oublie_(['brouillons', 'dossiers']); return { mail: r.id || '', fil: r.threadId || '' };
}
function envoieTous_(l) {               // un mail par personne ; un refus n'arrête pas les autres
  var arret = '';
  return (l || []).slice(0, 20).map(function (m, i) {
    if (arret) return { ok: false, erreur: arret };
    if (i) Utilities.sleep(350);
    try { var r = envoie_(m); return { ok: true, fil: r.fil || '', mail: r.mail || '' }; } catch (e) { if (e.code === 'trop' || e.code === 'droits' || e.code === 'service') arret = e.code; return { ok: e.code === 'panne' ? null : false, erreur: e.code || 'script', dit: String(e.message).slice(0, 200) }; }
  });
}

/* ---------- les envois programmés : un brouillon chez Gmail, son heure ici, et un réveil posé sur le plus proche ---------- */
/* parBrouillon : { numéro du brouillon : envoi }, ceux qui ne sont pas partis */
function envois_(parBrouillon) {
  var t = PropertiesService.getScriptProperties().getProperties(), l = [], r = {};
  Object.keys(t).forEach(function (k) { if (k.indexOf('E:') === 0) { try { l.push(JSON.parse(t[k])); } catch (e) {} } });
  if (!parBrouillon) return l.sort(function (a, b) { return a.quand - b.quand; });
  l.forEach(function (x) { if (!fini_(x) && x.brouillon) r[x.brouillon] = x; }); return r;
}
function fini_(x) { return x.etat === 'parti' || x.etat === 'inutile'; }      // parti, ou devenu inutile
function note_(x) { PropertiesService.getScriptProperties().setProperty('E:' + x.id, JSON.stringify(x)); }
function envoi_(id) { var x = envois_().filter(function (y) { return y.id === id; })[0]; if (!x) throw souci_('absent'); return x; }
function verrou_(f) { var v = LockService.getScriptLock(); v.waitLock(25000); try { return f(); } finally { v.releaseLock(); } }
function programmes_() {                // ceux à venir, ceux qui ont raté, et ceux partis ces trois derniers jours
  var p = PropertiesService.getScriptProperties(), vieux = Date.now() - 3 * 864e5;
  return envois_().filter(function (x) { if (!fini_(x) || x.parti > vieux) return true; p.deleteProperty('E:' + x.id); return false; });
}
function programme_(m) {                // m, avec { quand (en millisecondes), id (pour en changer un), a, objet, lot (le numéro d'un envoi à plusieurs), sauf (une heure, en millisecondes : il ne part pas si on a répondu depuis dans la conversation) }
  heure_(m); return verrou_(function () { var x = poseEnvoi_(m); reveil_(); oublie_(['dossiers']); return { envoi: x, liste: programmes_() }; });
}
function heure_(m) { var q = Math.round(+m.quand); if (!(q > Date.now() + 30000)) throw souci_('passe'); if (q > Date.now() + 366 * 864e5) throw souci_('loin'); return q; }
function poseEnvoi_(m) {
  var x = m.id ? envoi_(m.id) : { id: Utilities.getUuid().slice(0, 8), cree: Date.now() }; if (fini_(x)) throw souci_('parti');
  if (m.raw) { var b = brouillon_({ raw: m.raw, fil: m.fil, brouillon: m.brouillon || x.brouillon }); x.brouillon = b.brouillon; x.fil = b.fil || m.fil || ''; noteParti_(m.cle); }
  if (!x.brouillon) throw souci_('vide');
  x.quand = heure_(m); x.etat = 'attend'; x.essais = 0; x.raison = ''; if (m.a) x.a = String(m.a).slice(0, 500); if (m.objet != null) x.objet = String(m.objet).slice(0, 300); if (m.lot) x.lot = String(m.lot).slice(0, 40); if (m.sauf != null) x.sauf = +m.sauf || 0;
  note_(x); return x;
}
function programmeTous_(l) {            // un mail par personne, tous à leur heure ; un refus n'arrête pas les autres
  (l || []).forEach(heure_); return verrou_(function () {
    var arret = '', r = (l || []).slice(0, 20).map(function (m) {
      if (arret) return { ok: false, erreur: arret }; var deja = m.cle && envois_().filter(function (x) { return x.cle === m.cle; })[0]; if (deja) return { ok: true, envoi: deja };
      try { var x = poseEnvoi_(m); if (m.cle) { x.cle = String(m.cle).slice(0, 60); note_(x); } return { ok: true, envoi: x }; } catch (e) { if (e.code === 'trop' || e.code === 'droits' || e.code === 'service') arret = e.code; return { ok: false, erreur: e.code || 'script', dit: String(e.message).slice(0, 200) }; }
    });
    reveil_(); oublie_(['dossiers', 'brouillons']); return r;
  });
}
function programmeRetireTous_(ids) {    // ceux qui ne sont pas partis ; rend le nombre
  return verrou_(function () {
    var p = PropertiesService.getScriptProperties(), l = envois_().filter(function (x) { return (ids || []).indexOf(x.id) >= 0 && !fini_(x); });
    l.forEach(function (x) { p.deleteProperty('E:' + x.id); }); for (var i = 0; i < l.length; i += 20) tous_(l.slice(i, i + 20).map(function (x) { return { c: 'drafts/' + enc_(x.brouillon), m: 'delete' }; }));
    reveil_(); oublie_(['brouillons', 'dossiers']); return { n: l.length };
  });
}
function programmeRetire_(id, garde) {  // garde : le brouillon reste dans les brouillons
  return verrou_(function () {
    var x = envoi_(id); if (fini_(x) && garde !== 'oublie') throw souci_('parti');
    PropertiesService.getScriptProperties().deleteProperty('E:' + id); if (!garde && x.brouillon) { try { un_('drafts/' + enc_(x.brouillon), 'delete'); } catch (e) {} }
    reveil_(); oublie_(['brouillons', 'dossiers']); return programmes_();
  });
}
function programmeMaintenant_(id) { return verrou_(function () { var x = envoi_(id); if (!fini_(x)) pars_(x); reveil_(); if (!fini_(x)) throw souci_(x.raison || 'gmail'); return programmes_(); }); }
function pars_(x) {
  try {
    if (x.sauf) {                        // une relance : si la personne a répondu entre-temps, elle n'a plus lieu d'être
      var rep = (reponses_([x.fil])[0] || { l: [] }).l.filter(function (y) { return !y.auto && y.date >= x.sauf; })[0];
      if (rep) { x.etat = 'inutile'; x.parti = Date.now(); x.raison = rep.refus ? 'refus' : 'repondu'; note_(x); tous_([{ c: 'drafts/' + enc_(x.brouillon), m: 'delete' }]); oublie_(['brouillons', 'dossiers']); return; }
    }
    var r = un_('drafts/send', 'post', { id: x.brouillon }); x.etat = 'parti'; x.parti = Date.now(); x.raison = ''; x.fil = r.threadId || x.fil; }
  catch (e) {
    if (e.code === 'absent') { x.etat = 'rate'; x.raison = 'efface'; }                                            // son brouillon n'est plus là : effacé, ou déjà envoyé à la main
    else if (e.code === 'trop' && x.essais < 30) { x.essais++; x.quand = Date.now() + 36e5; x.raison = 'trop'; }   // la limite de Gmail est atteinte : une heure plus tard
    else if (x.essais < 2) { x.essais++; x.quand = Date.now() + 6e5; x.raison = e.code || 'gmail'; }
    else { x.etat = 'rate'; x.raison = e.code || 'gmail'; }
  }
  note_(x); oublie_(['brouillons', 'dossiers']);
}
function partir() {                     // le réveil : tout ce dont l'heure est venue
  var t0 = Date.now(); verrou_(function () { envois_().forEach(function (x) { if (x.etat === 'attend' && x.quand <= Date.now() + 45000 && Date.now() - t0 < 2e5) pars_(x); }); reveil_(); });      // un long envoi se fait en plusieurs fois : Google arrête un script au bout de six minutes
}
function reveil_() {                    // un seul, à l'heure du prochain envoi
  var l = envois_().filter(function (x) { return x.etat === 'attend'; }), t = l.length ? Math.max(l[0].quand, Date.now() + 20000) : 0;
  ScriptApp.getProjectTriggers().forEach(function (x) { if (x.getHandlerFunction() === 'partir') ScriptApp.deleteTrigger(x); });
  if (t) ScriptApp.newTrigger('partir').timeBased().at(new Date(t)).create();
}
`;
  }
  return { VERSION, SERVICE, FORME, code, cleNeuve, empreinte };
})();
if (typeof module !== "undefined") module.exports = { MailsScript };
