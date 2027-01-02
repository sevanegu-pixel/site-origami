/* Origami Atelier : la part « réservations » du script Google du site. Elle s'ajoute au script des formulaires (envoi-formulaires.js, code()) dès que le
   site tient ses réservations : la personne n'a qu'un seul script à installer, une seule fois, et le guide est le même (Réglages du site, Contact).
   resaScript() rend le texte à coller chez Google (rien si le site ne tient pas de réservations). Ce que ce script sait faire se demande par doPost, en JSON : { resa: { f: "…", … } } (RESA_PORTES).
   - Les visiteurs : reserve, voir, change (leur réservation, par le lien secret de leur mail), et les places qui restent par doGet (?resa=places).
   - L'appli et la billetterie du téléphone : synchro, envoie, appareil, avec une clé. Le script n'a que l'empreinte des clés, jamais une clé.
   RESA_VERSION : à augmenter quand ce texte change ; l'appli propose alors de mettre le script à jour. */
"use strict";
const RESA_V = 1;
function resaScript(empreinte) {
  if (empreinte === undefined) { if (typeof ResaRelie !== "object" || !ResaRelie.sert()) return ""; empreinte = ResaRelie.empreinte(); }
  return String.raw`

/* ---------- Réservations ----------
   Tient les réservations prises sur le site et dans Origami Atelier. Elles sont dans une feuille de calcul Google que ce script crée lui-même dans
   votre Drive, à la première réservation : « Réservations », puis le nom du site. On peut y lire, y trier et y corriger à la main, l'appli suit.
   La liste ne s'ouvre qu'aux ordinateurs et aux téléphones que vous avez reliés. Les visiteurs ne voient que les places qui restent, et leur propre
   réservation, par le lien reçu dans leur mail. */

var RESA_VERSION = ${RESA_V};
var RESA_CLE = ${JSON.stringify(String(empreinte || ""))};      // l'empreinte de la clé de votre ordinateur, pas la clé elle-même
var RESA_MAX_PAR_HEURE = 200;      // réservations acceptées en une heure : au-delà, c'est un robot
var RESA_ONGLET = 'Réservations';
var RESA_COLONNES = [['id', 'N°', 78], ['t', 'Reçue le', 125], ['e', 'Événement', 170], ['j', 'Date', 90], ['h', 'Heure', 55], ['s', 'État', 90], ['n', 'Nom', 130], ['p', 'Prénom', 110], ['q', 'Places', 55],
  ['pl', 'Tarifs', 190], ['du', 'À régler', 70], ['paye', 'Payé', 60], ['vu', 'Venues', 60], ['m', 'E-mail', 190], ['tel', 'Téléphone', 120], ['o', 'Options', 150], ['msg', 'Message', 220], ['note', 'Note', 180],
  ['src', 'Par', 70], ['ml', 'Mails envoyés', 200], ['d', 'Code de la date', 90], ['c', 'Code du lien', 90], ['u', 'Modifiée le', 125]];
var RESA_TEXTES = ['id', 't', 'e', 'j', 'h', 's', 'n', 'p', 'pl', 'm', 'tel', 'o', 'msg', 'note', 'src', 'ml', 'd', 'c', 'u'];
var RESA_ETATS = { ok: 'Confirmée', attente: 'En attente', propose: 'Proposée', annule: 'Annulée' };
var RESA_PORTES = { reserve: resaReserve_, voir: resaVoir_, change: resaChange_, code: resaCode_, relie: resaRelie_, synchro: resaSynchro_, envoie: resaEnvoie_, appareil: resaAppareil_ };

function resaGet_(p) {
  return p.resa === 'places' ? resaPlaces_() : { ok: false, erreur: 'inconnu' };
}

function resaPost_(d) {
  var r = d.resa && typeof d.resa === 'object' ? d.resa : {}, f = String(r.f || '');
  return Object.prototype.hasOwnProperty.call(RESA_PORTES, f) ? RESA_PORTES[f](r) : { ok: false, erreur: 'inconnu' };
}

/* À exécuter une fois dans l'éditeur de Google (« autoriser », puis « Exécuter ») quand on ajoute les réservations à un script déjà en ligne : Google y
   demande l'accord qui manque, pour la feuille de calcul et pour le rappel envoyé à l'heure dite. Elle ne change rien d'autre. */
function autoriser() {
  if (ScriptApp.requireAllScopes) ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  ScriptApp.getProjectTriggers(); MailApp.getRemainingDailyQuota();
  if (resaProps_().getProperty('RESA_FEUILLE')) SpreadsheetApp.openById(resaProps_().getProperty('RESA_FEUILLE'));
  console.log('C\'est bon : le script a tous ses accords. Il reste à le mettre en ligne (Déployer, Gérer les déploiements, Nouvelle version).');
}

/* ----- la feuille ----- */
function resaProps_() { return PropertiesService.getScriptProperties(); }

function resaClasseur_(neuve) {
  var P = resaProps_(), id = neuve ? '' : P.getProperty('RESA_FEUILLE'), c, i;
  if (id) {                                                     // une panne d'un instant ne doit pas faire croire que la feuille a disparu
    for (i = 0; i < 3; i++) { try { return SpreadsheetApp.openById(id); } catch (x) { Utilities.sleep(700); } }
    throw new Error('resa:feuille');
  }
  c = SpreadsheetApp.create('Réservations' + (NOM ? ' · ' + NOM : ''));
  P.setProperty('RESA_FEUILLE', c.getId());
  return c;
}

function resaTable_() {                                          // l'onglet des réservations ; les colonnes se reconnaissent à leur titre : on peut les déplacer, en ajouter
  var c = resaClasseur_(), f = c.getSheetByName(RESA_ONGLET), l, col = {}, manque = [];
  if (!f) {
    f = c.getSheets()[0];
    if (f.getLastRow() || f.getName() === 'Réglages') f = c.insertSheet(RESA_ONGLET, 0); else f.setName(RESA_ONGLET);
  }
  l = f.getLastColumn() ? f.getRange(1, 1, 1, f.getLastColumn()).getDisplayValues()[0].map(function (x) { return String(x).trim().toLowerCase(); }) : [];
  RESA_COLONNES.forEach(function (x) { var i = l.indexOf(x[1].toLowerCase()); if (i < 0) { manque.push(x); i = l.length; l.push(x[1].toLowerCase()); } col[x[0]] = i + 1; });
  if (manque.length) {
    if (f.getMaxColumns() < l.length) f.insertColumnsAfter(f.getMaxColumns(), l.length - f.getMaxColumns());
    manque.forEach(function (x) {
      f.getRange(1, col[x[0]]).setValue(x[1]).setFontWeight('bold').setBackground('#ece8ff');
      f.setColumnWidth(col[x[0]], x[2]);
      if (RESA_TEXTES.indexOf(x[0]) >= 0) f.getRange(2, col[x[0]], Math.max(1, f.getMaxRows() - 1), 1).setNumberFormat('@');
    });
    if (manque.length === RESA_COLONNES.length) { f.setFrozenRows(1); f.hideColumns(col.d, 3); }
  }
  return { f: f, col: col, large: l.length };
}

function resaLignes_(T) {
  var n = T.f.getLastRow(), v = n > 1 ? T.f.getRange(2, 1, n - 1, T.large).getDisplayValues() : [], l = [];
  v.forEach(function (x, i) {
    var r = { ligne: i + 2 };
    RESA_COLONNES.forEach(function (c) { r[c[0]] = String(x[T.col[c[0]] - 1]).trim(); });
    if (!r.id && !r.n && !r.d) return;
    l.push(resaLue_(r));
  });
  return l;
}

function resaLue_(r) {                                           // du texte de la feuille, peut-être corrigé à la main, à une réservation
  var s = resaPlat_(r.s), tarifs = [], n = 0;
  r.s = /^annul/.test(s) ? 'annule' : /attente/.test(s) ? 'attente' : /^propos/.test(s) ? 'propose' : 'ok';
  r.pl.split(/\s*,\s*(?=\d+\s*[×x])/).forEach(function (t) { var m = /^(\d+)\s*[×x]\s*(.*?)(?:\s*\((\d+(?:[.,]\d+)?)\))?$/.exec(t); if (m) { tarifs.push([m[2], +m[1], m[3] ? resaNombre_(m[3]) : 0]); n += +m[1]; } });
  r.q = Math.max(0, Math.round(resaNombre_(r.q)));
  r.pl = n === r.q ? tarifs : [];                                // le nombre de places corrigé à la main l'emporte sur le détail
  r.paye = resaNombre_(r.paye); r.vu = Math.round(resaNombre_(r.vu));
  r.o = r.o ? r.o.split(/\s*,\s*/) : [];
  return r;
}

function resaCase_(k, v) {                                       // ce qui s'écrit dans une case ; une apostrophe empêche un texte d'être pris pour une formule
  if (k === 's') return RESA_ETATS[v] || RESA_ETATS.ok;
  if (k === 'pl') return (v || []).map(function (t) { return t[1] + ' × ' + String(t[0]).replace(/,/g, ' ') + (+t[2] ? ' (' + t[2] + ')' : ''); }).join(', ');
  if (k === 'o') return (v || []).map(function (t) { return String(t).replace(/,/g, ' '); }).join(', ');
  if (k === 'q' || k === 'paye' || k === 'vu' || k === 'du') return +v || (k === 'q' ? 0 : '');
  v = String(v == null ? '' : v).slice(0, k === 'msg' || k === 'note' ? 4000 : 400);
  return /^[=+@-]/.test(v) ? "'" + v : v;
}

function resaDu_(r) { return (r.pl || []).reduce(function (s, t) { return s + t[1] * (+t[2] || 0); }, 0); }

function resaEcrit_(T, l, r, k) {                                // r : la réservation entière ; k : ce qui change (rien : tout, sur une ligne neuve)
  var x = resaDate_(r.d) || {}, ligne;
  r.u = resaMaintenant_(); r.du = resaDu_(r); r.e = x.t || r.e || ''; r.j = x.d ? x.d.split('-').reverse().join('.') : r.j || ''; r.h = x.h || r.h || '';
  if (!k) {
    ligne = []; for (var i = 0; i < T.large; i++) ligne.push('');
    RESA_COLONNES.forEach(function (c) { ligne[T.col[c[0]] - 1] = resaCase_(c[0], r[c[0]]); });
    r.ligne = Math.max(2, T.f.getLastRow() + 1);
    if (r.ligne > T.f.getMaxRows()) T.f.insertRowsAfter(T.f.getMaxRows(), 200);
    RESA_COLONNES.forEach(function (c) { if (RESA_TEXTES.indexOf(c[0]) >= 0) T.f.getRange(r.ligne, T.col[c[0]]).setNumberFormat('@'); });
    T.f.getRange(r.ligne, 1, 1, T.large).setValues([ligne]);
    l.push(r); return;
  }
  Object.keys(k).concat(['u', 'du', 'e', 'j', 'h']).forEach(function (c) { if (T.col[c]) T.f.getRange(r.ligne, T.col[c]).setValue(resaCase_(c, r[c])); });
}

/* ce que l'appli confie au script (les dates ouvertes, les textes des mails, les réglages), dans un onglet caché ; une case ne tient que 50 000 caractères */
function resaReglages_() {
  var c = resaClasseur_(), f = c.getSheetByName('Réglages');
  if (!f) { f = c.insertSheet('Réglages'); f.getRange(1, 1, 1, 3).setValues([['Clé', 'Morceau', 'Valeur (écrite par Origami Atelier, ne pas toucher)']]); f.hideSheet(); }
  return f;
}
function resaGarde_(cle, o) {
  var f = resaReglages_(), t = JSON.stringify(o), v = f.getLastRow() > 1 ? f.getRange(2, 1, f.getLastRow() - 1, 1).getDisplayValues() : [], i, l = [];
  for (i = v.length - 1; i >= 0; i--) if (v[i][0] === cle) f.deleteRow(i + 2);
  for (i = 0; i * 45000 < t.length; i++) l.push([cle, i, '|' + t.slice(i * 45000, (i + 1) * 45000)]);
  f.getRange(f.getLastRow() + 1, 1, l.length, 3).setValues(l);
  resaMet_('g:' + cle, t);
}
function resaPrend_(cle) {
  var vu = CacheService.getScriptCache().get('g:' + cle), f, t;
  if (vu) return JSON.parse(vu);
  if (!resaProps_().getProperty('RESA_FEUILLE')) return null;
  f = resaReglages_(); if (f.getLastRow() < 2) return null;
  t = f.getRange(2, 1, f.getLastRow() - 1, 3).getDisplayValues().filter(function (x) { return x[0] === cle; }).sort(function (a, b) { return a[1] - b[1]; }).map(function (x) { return x[2].slice(1); }).join('');
  if (!t) return null;
  resaMet_('g:' + cle, t); return JSON.parse(t);
}
function resaMet_(k, t) { try { if (t.length < 95000) CacheService.getScriptCache().put(k, t, 21600); else CacheService.getScriptCache().remove(k); } catch (x) {} }

/* ----- les dates ----- */
/* Les dates viennent de l'appli, à chaque changement. Une date qu'elle n'a pas encore donnée se lit dans resa.json, que le site publié montre. */
function resaDates_() {
  if (resaDates_.vu) return resaDates_.vu;
  var a = resaPrend_('dates') || { l: [] }, m = {};
  a.l.forEach(function (x) { m[x.i] = x; });
  return (resaDates_.vu = m);
}
function resaDate_(id) {
  id = String(id || ''); if (!id) return null;
  var m = resaDates_(), C = CacheService.getScriptCache(), du = null;
  if (m[id]) return m[id];
  du = C.get('site'); du = du ? JSON.parse(du) : null;
  if (!du) {
    du = {};
    SITES.forEach(function (s) {
      ['/resa.json', '/apercu/resa.json'].forEach(function (f) {
        try {
          var r = UrlFetchApp.fetch(String(s).replace(/\/+$/, '') + f, { muteHttpExceptions: true, followRedirects: true });
          if (r.getResponseCode() === 200) (JSON.parse(r.getContentText()).l || []).forEach(function (x) { if (!du[x.i]) du[x.i] = x; });
        } catch (x) {}
      });
    });
    var t = JSON.stringify(du); if (t.length < 95000) C.put('site', t, 600);
  }
  return du[id] || null;
}
function resaTz_(x) { return (x && x.tz) || (resaPrend_('reglages') || {}).tz || Session.getScriptTimeZone(); }
function resaDebut_(x) { return Utilities.parseDate(x.d + ' ' + (x.h || '23:59'), resaTz_(x), 'yyyy-MM-dd HH:mm'); }
function resaMaintenant_() { return Utilities.formatDate(new Date(), resaTz_(), 'yyyy-MM-dd HH:mm:ss'); }

function resaFermee_(x) {                                        // pourquoi on ne peut pas réserver : rien si c'est ouvert
  var t = Date.now(), debut = resaDebut_(x).getTime();
  if (x.off || x.br || !x.site) return 'ferme';                  // pas encore sur le site, ou une date qui se réserve autrement
  if (x.e === 'annule' || x.e === 'reporte' || x.e === 'bientot') return x.e;
  if (x.o && t < Utilities.parseDate(x.o, resaTz_(x), 'yyyy-MM-dd HH:mm').getTime()) return 'bientot';
  if (t > debut - (+x.f || 0) * 60000) return t > debut ? 'passee' : 'ferme';
  return '';
}
function resaPrises_(id, l, sauf) { return l.reduce(function (s, r) { return s + (r.d === id && r.id !== sauf && (r.s === 'ok' || r.s === 'propose') ? r.q : 0); }, 0); }
function resaReste_(x, l, sauf) {                                // les places encore libres ; null : pas de limite
  if (x.e === 'complet' || x.e === 'attente') return 0;
  return x.cap === '' || x.cap == null ? null : Math.max(0, +x.cap - (+x.g || 0) - resaPrises_(x.i, l, sauf));
}
function resaAttente_(x) { return !!(x.att || x.e === 'attente'); }
function resaRang_(r, l) { var n = 0; l.some(function (y) { if (y.d === r.d && y.s === 'attente') n++; return y.id === r.id; }); return n; }

function resaPlaces_() {                                         // pour le site : ce qui reste à chaque date, sans un seul nom
  var C = CacheService.getScriptCache(), vu = C.get('places'), m, l, d = {}, t;
  if (vu) return JSON.parse(vu);
  m = Object.assign({}, resaDates_()); t = C.get('site'); t = t ? JSON.parse(t) : {};
  Object.keys(t).forEach(function (id) { if (!m[id]) m[id] = t[id]; });      // celles que seul le site connaît, s'il vient d'être lu
  l = resaProps_().getProperty('RESA_FEUILLE') ? resaLignes_(resaTable_()) : [];
  Object.keys(m).forEach(function (id) {
    var x = m[id], f = resaFermee_(x), n;
    if (f === 'passee' || x.br || !x.site) return;
    n = resaReste_(x, l);
    d[id] = f ? [0, f] : n === 0 ? [0, resaAttente_(x) ? 'attente' : 'complet'] : [x.sec ? null : n, ''];
    if (x.sec && n !== null && n > 0 && n <= 5 && !f) d[id] = [null, 'dernieres'];
  });
  t = { ok: true, v: RESA_VERSION, d: d };
  C.put('places', JSON.stringify(t), 60);
  return t;
}
function resaOublie_() { CacheService.getScriptCache().remove('places'); }

/* ----- les visiteurs ----- */
function resaPlat_(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(); }
function resaNombre_(s) { var n = parseFloat(String(s == null ? '' : s).replace(/[^\d.,-]/g, '').replace(',', '.')); return isFinite(n) ? n : 0; }
function resaNet_(s, n) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').replace(/[ \t]+/g, ' ').trim().slice(0, n); }
function resaSansLien_(s) { return s.replace(/(https?:\/\/|www\.)\S+/gi, '…'); }      // ce texte repart par mail à l'adresse donnée : pas de quoi faire de la réclame à des inconnus
function resaCompte_(cle, max, duree) {                          // vrai tant qu'on n'a pas dépassé « max » pendant « duree » secondes
  var C = CacheService.getScriptCache(), k = 'n:' + cle, n = +(C.get(k) || 0);
  if (n >= max) return false;
  C.put(k, String(n + 1), duree); return true;
}
function resaVerrou_(fn) {
  var v = LockService.getScriptLock();
  if (!v.tryLock(25000)) return { ok: false, erreur: 'occupe' };
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { v.releaseLock(); }
}
function resaPlacesDe_(r, x) {                                   // les places demandées, au détail des tarifs s'il y en a ; le prix est celui de la date, jamais celui que dit la demande
  var tf = x.tf || [], pl = [], q = 0;
  if (tf.length) (Array.isArray(r.pl) ? r.pl : []).forEach(function (t) { var n = Math.floor(+t[1]), y = tf.filter(function (z) { return z[0] === t[0]; })[0]; if (y && n > 0 && !pl.some(function (z) { return z[0] === y[0]; })) { pl.push([y[0], n, +y[1] || 0]); q += n; } });
  return pl.length ? { q: q, pl: pl } : { q: Math.floor(+r.q) || 0, pl: [] };
}
function resaMontre_(r, x, l) {                                  // ce qu'on rend à la personne elle-même
  return { id: r.id, n: r.n, p: r.p, q: r.q, pl: r.pl, du: resaDu_(r), o: r.o, tel: r.tel, s: r.s, rang: r.s === 'attente' ? resaRang_(r, l) : 0, reste: resaReste_(x, l, r.id) };
}

function resaReserve_(r) {
  if (r.miel) return { ok: false, erreur: 'robot' };              // une case que seuls les robots remplissent
  var x = resaDate_(r.d), b, f, p, rend, mail = '';
  if (!x) return { ok: false, erreur: 'date' };
  if ((f = resaFermee_(x))) return { ok: false, erreur: f };
  p = resaPlacesDe_(r, x);
  b = { id: resaNet_(r.id, 20).replace(/[^\w-]/g, ''), c: resaNet_(r.c, 24).replace(/\W/g, ''), d: x.i, t: resaMaintenant_(), n: resaSansLien_(resaNet_(r.n, 80)), p: resaSansLien_(resaNet_(r.p, 60)), m: resaNet_(r.m, 120).toLowerCase(), tel: resaNet_(r.tel, 40).replace(/[^\d+().\/ -]/g, ''),
    q: p.q, pl: p.pl, o: (Array.isArray(r.o) ? r.o : []).map(function (o) { return resaNet_(o, 300); }).filter(function (o) { return (x.op || []).indexOf(o) >= 0 || (x.qs || []).some(function (y) { return o.indexOf(y.l + ' : ') === 0; }); }).slice(0, 20), msg: resaNet_(r.msg, 2000), s: 'ok', src: /\/apercu\//.test(String(r.b)) ? 'apercu' : 'site', vu: 0, paye: 0, note: '', ml: '', b: resaBase_(r.b) };
  if (b.id.length < 5 || b.c.length < 8) return { ok: false, erreur: 'demande' };
  if (!b.n && !b.p) return { ok: false, erreur: 'nom' };
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(b.m)) return { ok: false, erreur: 'mail' };
  if (x.tel === 2 && b.tel.replace(/\D/g, '').length < 7) return { ok: false, erreur: 'tel' };
  if (b.q < 1) return { ok: false, erreur: 'places' };
  if (b.q > (+x.max || 50)) return { ok: false, erreur: 'max', max: +x.max || 50 };
  if (!resaCompte_('heure', RESA_MAX_PAR_HEURE, 3600) || !resaCompte_('a:' + b.m, 15, 21600)) return { ok: false, erreur: 'trop' };
  rend = resaVerrou_(function () {
    var T = resaTable_(), l = resaLignes_(T), deja = l.filter(function (y) { return y.id === b.id; })[0], n;
    if (deja) return deja.c === b.c ? { ok: true, r: resaMontre_(deja, x, l), encore: true } : { ok: false, erreur: 'demande' };      // la même demande, arrivée deux fois
    n = resaReste_(x, l);
    if (n !== null && b.q > n) {
      if (!resaAttente_(x)) return { ok: false, erreur: 'complet', reste: n };
      if (!r.att) return { ok: false, erreur: 'attente', reste: n };
      b.s = 'attente';
    }
    resaEcrit_(T, l, b); mail = b.s === 'ok' ? 'confirmation' : 'attente';
    n = l.reduce(function (s, y) { return s + (y.id !== b.id && y.d === b.d && y.m === b.m && y.s !== 'annule' ? y.q : 0); }, 0);
    return { ok: true, r: resaMontre_(b, x, l), deja: n };
  });
  if (mail) { resaOublie_(); rend.mail = resaPart_([[mail, b]])[0].ok; resaPrevient_(b, x, mail === 'attente' ? 'attente' : 'neuve'); }
  return rend;
}

function resaBase_(u) {                                          // d'où la demande est partie (le site, ou son aperçu), pour que le lien du mail y revienne ; jamais ailleurs que sur ce site
  u = String(u || '').slice(0, 300);
  return SITES.some(function (s) { s = String(s).replace(/\/+$/, ''); return s && u.indexOf(s + '/') === 0; }) && !/[?#\s"'<>]/.test(u) ? u : '';
}
function resaVoir_(r) { return resaMienne_(r, function (b, x, l) { return { ok: true, r: resaMontre_(b, x, l), x: resaPublique_(x) }; }); }
function resaPublique_(x) { var o = {}; Object.keys(x).forEach(function (k) { if (['g', 'cap', 'note', 'site', 'u'].indexOf(k) < 0) o[k] = x[k]; }); return o; }
function resaMienne_(r, fn) {
  var id = resaNet_(r.id, 20), c = resaNet_(r.c, 24);
  if (!id || c.length < 8 || !resaCompte_('v:' + id, 60, 3600)) return { ok: false, erreur: 'introuvable' };
  if (!resaProps_().getProperty('RESA_FEUILLE')) return { ok: false, erreur: 'introuvable' };
  var T = resaTable_(), l = resaLignes_(T), b = l.filter(function (y) { return y.id === id && y.c === c; })[0], x = b && resaDate_(b.d);
  return b ? fn(b, x || { i: b.d, t: b.e, d: b.j.split('.').reverse().join('-'), h: b.h, off: 1 }, l, T) : { ok: false, erreur: 'introuvable' };
}
function resaChange_(r) {                                        // la personne change le nombre de ses places, annule, ou confirme une place proposée
  var mail = '', fait, date, rend = resaVerrou_(function () {
    return resaMienne_(r, function (b, x, l, T) {
      var n, p, k = {}, avant = b.q;
      if (resaFermee_(x) === 'passee') return { ok: false, erreur: 'passee' };
      if (r.s === 'annule') { if (b.s !== 'annule') { k.s = 'annule'; mail = 'annulation'; } }
      else if (b.s === 'annule') return { ok: false, erreur: 'annulee' };
      else if (r.s === 'ok' && b.s === 'propose') { k.s = 'ok'; mail = 'confirmation'; }
      else {
        p = resaPlacesDe_(r, x); n = resaReste_(x, l, b.id);
        if (p.q < 1) return { ok: false, erreur: 'places' };
        if (p.q > avant && b.s === 'ok' && ((n !== null && p.q > n) || resaFermee_(x))) return { ok: false, erreur: 'complet', reste: n };
        if (p.q > (+x.max || 50)) return { ok: false, erreur: 'max', max: +x.max || 50 };
        k.q = p.q; k.pl = p.pl; if (p.q !== avant && b.s === 'ok') mail = 'confirmation';
      }
      Object.keys(k).forEach(function (c) { b[c] = k[c]; });
      if (Object.keys(k).length) resaEcrit_(T, l, b, k);
      fait = b; date = x;
      return { ok: true, r: resaMontre_(b, x, l), x: resaPublique_(x) };
    });
  });
  if (fait) { resaOublie_(); if (mail) { resaPart_([[mail, fait]]); resaPrevient_(fait, date, mail === 'annulation' ? 'annulee' : 'changee'); } }
  return rend;
}

/* ----- les mails ----- */
function resaJour_(d, court) {
  var J = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'], M = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'], a = String(d).split('-').map(Number), q = new Date(Date.UTC(a[0], a[1] - 1, a[2]));
  return J[q.getUTCDay()] + ' ' + (a[2] === 1 ? '1er' : a[2]) + ' ' + M[a[1] - 1] + (court ? '' : ' ' + a[0]);
}
function resaHeure_(h) { var m = /^(\d+):(\d+)/.exec(h || ''); return m ? +m[1] + 'h' + (m[2] === '00' ? '' : m[2]) : ''; }
function resaValeurs_(r, x, plus) {
  var base = String(SITES[0] || '').replace(/\/+$/, ''), mien = base && r.c ? (r.b || base).replace(/\/+$/, '') + '/#resa=' + r.id + '.' + r.c : '', G = resaPrend_('reglages') || {}, ch = x.ch || 'CHF', du = resaDu_(r), o = {
    prenom: r.p, nom: r.n, places: r.q, titre: x.t, date: resaJour_(x.d), jour: +String(x.d).slice(8), jour_semaine: resaJour_(x.d).split(' ')[0], mois: resaJour_(x.d).split(' ')[2], annee: String(x.d).slice(0, 4), heure: resaHeure_(x.h), lieu: [x.l, x.v].filter(Boolean).join(', '), adresse: [x.a, x.v].filter(Boolean).join(', '),
    tarif: r.pl.length ? r.pl.map(function (t) { return t[1] + ' × ' + t[0] + (+t[2] ? ', ' + t[2] + ' ' + ch : ''); }).join(' ; ') : x.p || '', total: du ? du + ' ' + ch : '', numero: r.id, options: (r.o || []).join(', '), message: r.src === 'site' ? resaSansLien_(r.msg || '') : r.msg,
    duree: x.du, age: x.ag, infos: x.inf, image: x.img, site: NOM, lien_site: x.u || base, lien_annuler: mien, lien_confirmer: mien, lien_agenda: resaGoogle_(x), rang: r.rang || '', delai: G.delai || '', payer: x.pay || '' };
  Object.keys(plus || {}).forEach(function (k) { o[k] = plus[k]; });
  return o;
}
function resaUtc_(d, tz, h) { return Utilities.formatDate(Utilities.parseDate(d + ' ' + h, tz, 'yyyy-MM-dd HH:mm'), 'UTC', "yyyyMMdd'T'HHmmss'Z'"); }
function resaFin_(x) { var m; if (x.h2) return { d: x.h2 < x.h ? resaPlus_(x.d, 1) : x.d, h: x.h2 }; m = x.h.split(':'); m = +m[0] * 60 + +m[1] + 90; return { d: m >= 1440 ? resaPlus_(x.d, 1) : x.d, h: ('0' + Math.floor(m / 60) % 24).slice(-2) + ':' + ('0' + m % 60).slice(-2) }; }
function resaPlus_(d, n) { var a = d.split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)).toISOString().slice(0, 10); }
function resaQuand_(x) { var tz = resaTz_(x), f; if (!x.h) return [x.d.replace(/-/g, ''), resaPlus_(x.d, 1).replace(/-/g, '')]; f = resaFin_(x); return [resaUtc_(x.d, tz, x.h), resaUtc_(f.d, tz, f.h)]; }
function resaGoogle_(x) { var q = resaQuand_(x); return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(x.t) + '&dates=' + q.join('/') + '&location=' + encodeURIComponent([x.l, x.a, x.v].filter(Boolean).join(', ')) + (x.u ? '&details=' + encodeURIComponent(x.u) : ''); }
function resaIcs_(r, x) {
  var q = resaQuand_(x), e = function (s) { return String(s || '').replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n'); }, j = x.h ? '' : ';VALUE=DATE', t;
  t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Origami Atelier//Reservations//FR', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + r.id + '@origami-atelier', 'DTSTAMP:' + Utilities.formatDate(new Date(), 'UTC', "yyyyMMdd'T'HHmmss'Z'"), 'DTSTART' + j + ':' + q[0], 'DTEND' + j + ':' + q[1],
    'SUMMARY:' + e(x.t), 'LOCATION:' + e([x.l, x.a, x.v].filter(Boolean).join(', ')), 'DESCRIPTION:' + e(r.q + (r.q > 1 ? ' places réservées' : ' place réservée') + (x.inf ? '\n' + x.inf : '')), 'END:VEVENT', 'END:VCALENDAR'];
  t = t.map(function (l) { var s = ''; while (l.length > 72) { s += l.slice(0, 72) + '\r\n '; l = l.slice(72); } return s + l; }).join('\r\n') + '\r\n';
  return Utilities.newBlob(t, 'text/calendar; charset=utf-8; method=PUBLISH', 'agenda.ics');
}
/* Les mots d'office, tant que l'appli n'en a pas donné d'autres : [objet, titre, le premier paragraphe]. */
function resaMots_(quoi, r, x) {
  var n = r.q + (r.q > 1 ? ' places' : ' place'), G = (resaPrend_('reglages') || {}).mots || {};
  return { confirmation: ['Votre réservation : ' + x.t + ', ' + resaJour_(x.d, 1), 'C\'est réservé', 'Nous vous attendons avec plaisir. Gardez ce mail : il rappelle tout ce qu\'il faut savoir.'],
    attente: ['Liste d\'attente : ' + x.t + ', ' + resaJour_(x.d, 1), 'Vous êtes sur la liste d\'attente', G.attente || 'C\'est complet pour l\'instant, votre demande est bien notée (' + n + '). Si une place se libère, nous vous écrivons. Vous pouvez aussi venir à la billetterie : peu avant le début, une fois les personnes inscrites entrées, les places restantes sont données dans l\'ordre de la liste.'],
    liberee: ['Une place s\'est libérée : ' + x.t + ', ' + resaJour_(x.d, 1), 'Bonne nouvelle, il y a de la place', r.s === 'propose' ? 'Votre place est gardée : il ne reste qu\'à confirmer votre venue, avec le lien plus bas.' : 'Vous étiez sur la liste d\'attente, votre réservation est maintenant confirmée.'],
    annulation: ['Réservation annulée : ' + x.t + ', ' + resaJour_(x.d, 1), 'Votre réservation est annulée', 'C\'est noté. Merci d\'avoir prévenu : ces places serviront à d\'autres.'],
    rappel: ['Rappel : ' + x.t + ', ' + resaJour_(x.d, 1) + (x.h ? ' à ' + resaHeure_(x.h) : ''), 'À très bientôt', 'Un petit rappel de votre réservation. Un empêchement ? Dites-le avec le lien plus bas, vos places serviront à d\'autres.'],
    change: ['Changement : ' + x.t + ', ' + resaJour_(x.d, 1), 'Quelque chose a changé', 'Voici les bonnes informations pour votre réservation, qui reste valable.'],
    annule: ['Annulé : ' + x.t + ', ' + resaJour_(x.d, 1), 'Cette date est annulée', 'Nous sommes désolés : cette représentation n\'aura pas lieu. Votre réservation est annulée, vous n\'avez rien à faire.'],
    merci: ['Merci d\'être venu·e : ' + x.t, 'Merci !', 'Merci d\'avoir été là. Un mot, une photo, une critique ? Répondez simplement à ce mail.'] }[quoi] || ['Votre réservation : ' + x.t, x.t, ''];
}
function resaSimple_(quoi, r, x, v) {                            // un mail sobre, lisible partout
  var m = resaMots_(quoi, r, x), fini = quoi === 'annulation' || quoi === 'annule' || quoi === 'merci', l = fini ? [] : [['Quand', v.date + (v.heure ? ' à ' + v.heure : '')], ['Où', [x.l, x.a, x.v].filter(Boolean).join(', ')], [r.s === 'attente' ? 'Demandé' : 'Places', String(r.q) + (r.pl.length ? ' : ' + v.tarif : '')], ['À régler', v.total ? v.total + (r.paye ? ' (déjà payé : ' + r.paye + ')' : '') : x.p || ''], ['Options', v.options], ['Durée', x.du], ['À savoir', x.inf]].filter(function (y) { return y[1]; });
  var lien = fini || !v.lien_annuler ? '' : v.lien_annuler, dit = r.s === 'propose' ? 'Confirmer ma venue' : r.s === 'attente' ? 'Voir ma demande, ou la retirer' : 'Changer ou annuler ma réservation', payer = quoi === 'confirmation' && x.pay && v.total ? x.pay : '', bonjour = 'Bonjour' + (r.p || r.n ? ' ' + (r.p || r.n) : '') + ',';
  var texte = [bonjour, '', m[2], '', x.t].concat(l.map(function (y) { return y[0] + ' : ' + y[1]; }), payer ? ['', 'Régler d\'avance : ' + payer] : [], lien ? ['', dit + ' : ' + lien] : [], ['', NOM]).join('\n');
  var html = '<div style="max-width:560px;margin:0 auto;padding:8px 4px;font:16px/1.55 Arial,Helvetica,sans-serif;color:#1d1a27"><h1 style="font-size:24px;line-height:1.25;margin:18px 0 14px">' + esc_(m[1]) + '</h1><p style="margin:0 0 8px">' + esc_(bonjour) + '</p><p style="margin:0 0 20px">' + esc_(m[2]) + '</p>'
    + '<div style="border:1px solid #d9d4ec;border-radius:12px;padding:16px 20px;margin:0 0 20px"><p style="font-size:19px;font-weight:bold;margin:0 0 8px">' + esc_(x.t) + '</p>' + l.map(function (y) { return '<p style="margin:5px 0"><span style="color:#6b6680">' + esc_(y[0]) + '</span><br>' + esc_(y[1]).replace(/\n/g, '<br>') + '</p>'; }).join('') + '</div>'
    + (payer ? '<p style="margin:0 0 14px"><a href="' + esc_(payer) + '" style="display:inline-block;background:#1d1a27;color:#fff;text-decoration:none;padding:11px 22px;border-radius:8px">Régler d\'avance</a></p>' : '') + (lien ? '<p style="margin:0 0 14px"><a href="' + esc_(lien) + '" style="color:#4b3bb5">' + dit + '</a></p>' : '') + '<p style="color:#6b6680;margin:22px 0 0">' + esc_(NOM) + '</p></div>';
  return { objet: m[0], html: html, texte: texte };
}
function resaPart_(l) {                                          // [[quoi, réservation, valeurs en plus], …] ; note dans la feuille ce qui est parti ; rend [{ id, ok, erreur }]
  var M = resaPrend_('modeles') || {}, rends = [], notes = [];
  l.forEach(function (y) {
    var quoi = y[0], r = y[1], x = resaDate_(r.d) || { i: r.d, t: r.e, d: String(r.j).split('.').reverse().join('-'), h: r.h }, f, v, o, ok = false, erreur = '';
    if (!r.m) return rends.push({ id: r.id, ok: false, erreur: 'sans' });
    try {
      if (MailApp.getRemainingDailyQuota() < 1) erreur = 'quota';
      else {
        v = resaValeurs_(r, x, y[2]);
        f = M[quoi] && typeof mailsRemplir_ === 'function' ? mailsRemplir_(M[quoi], v) : resaSimple_(quoi, r, x, v);
        o = { name: (resaPrend_('reglages') || {}).exp || NOM || undefined, htmlBody: f.html, replyTo: (resaPrend_('reglages') || {}).rep || destinataire_() };
        if (['confirmation', 'liberee', 'rappel', 'change'].indexOf(quoi) >= 0 && r.s !== 'attente') o.attachments = [resaIcs_(r, x)];
        MailApp.sendEmail(r.m, f.objet, f.texte, o); ok = true;
      }
    } catch (e) { console.error(e); erreur = 'refus'; }
    rends.push({ id: r.id, ok: ok, erreur: erreur }); notes.push([r.id, quoi + (ok ? ' ' : ' pas parti ') + resaMaintenant_().slice(0, 16)]);
  });
  if (notes.length) resaVerrou_(function () {
    var T = resaTable_(), L = resaLignes_(T);
    notes.forEach(function (n) { var b = L.filter(function (y) { return y.id === n[0]; })[0]; if (b) { b.ml = (b.ml ? b.ml + ', ' : '') + n[1]; T.f.getRange(b.ligne, T.col.ml).setValue(b.ml); } });
  });
  return rends;
}
function resaPrevient_(r, x, quoi) {                             // un mot à l'équipe, si elle l'a demandé
  var G = resaPrend_('reglages') || {}, a = G.avis || {}, t;
  if (!a.a || !a[quoi === 'annulee' ? 'annule' : 'neuve']) return;
  t = { neuve: 'Réservation', attente: 'Liste d\'attente', annulee: 'Annulation', changee: 'Réservation changée' }[quoi] + ' : ' + [r.p, r.n].filter(Boolean).join(' ') + ', ' + r.q + (r.q > 1 ? ' places' : ' place');
  try { MailApp.sendEmail(a.a, t + ' · ' + x.t + ', ' + resaJour_(x.d, 1), [t, x.t + ', ' + resaJour_(x.d) + ' ' + resaHeure_(x.h), r.m, r.tel, (r.o || []).join(', '), r.msg].filter(Boolean).join('\n'), { name: NOM || undefined, replyTo: r.m || undefined }); } catch (e) { console.error(e); }
}

/* ----- les appareils reliés ----- */
function resaEmpreinte_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8).map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join(''); }
function resaAppareils_(l) { if (l) resaProps_().setProperty('RESA_APPAREILS', JSON.stringify(l)); return l || JSON.parse(resaProps_().getProperty('RESA_APPAREILS') || '[]'); }
function resaQui_(r) {                                           // l'appareil qui demande ; une clé de billetterie ne vaut que pour ses dates, et un temps
  var h, a, l;
  if (!r.cle || String(r.cle).length < 20) return null;
  h = resaEmpreinte_(r.cle); l = resaAppareils_(); a = l.filter(function (y) { return y.h === h; })[0];
  if (!a && RESA_CLE && h === RESA_CLE && (resaProps_().getProperty('RESA_OTES') || '').indexOf(h) < 0) {      // l'ordinateur qui a préparé ce script : noté avec les autres, il le reste quand le script est refait depuis ailleurs
    a = { h: h, nom: resaNet_(r.nom, 60) || 'Le premier ordinateur', t: resaMaintenant_() }; l.push(a); resaAppareils_(l);
  }
  return a && (!a.fin || a.fin > Date.now()) ? a : null;
}
function resaNeuf_(nom, plus) {
  var cle = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''), a = { h: resaEmpreinte_(cle), nom: resaNet_(nom, 60) || 'Un appareil', t: resaMaintenant_() }, l = resaAppareils_().filter(function (y) { return !y.fin || y.fin > Date.now() - 86400000; });
  Object.keys(plus || {}).forEach(function (k) { a[k] = plus[k]; });
  l.push(a); resaAppareils_(l.slice(-40)); return cle;
}
function resaCode_() {                                           // un code à six chiffres, envoyé à la boîte du compte Google qui a mis ce script en ligne
  if (!resaCompte_('code', 1, 30) || !resaCompte_('codes', 12, 21600)) return { ok: false, erreur: 'trop' };
  var c = String(100000 + parseInt(resaEmpreinte_(Utilities.getUuid()).slice(0, 8), 16) % 900000), a = destinataire_();
  CacheService.getScriptCache().put('code', JSON.stringify({ c: c, n: 0 }), 900);
  MailApp.sendEmail(a, c + ' : le code pour relier Origami Atelier', 'Code : ' + c + '\n\nIl relie un ordinateur aux réservations de votre site, et vaut 15 minutes. Vous n\'avez rien demandé ? Ne faites rien : sans ce code, personne ne peut lire vos réservations.', { name: 'Origami Atelier' });
  return { ok: true, a: a.replace(/^(.{2})[^@]*/, '$1…') };
}
function resaRelie_(r) {
  var C = CacheService.getScriptCache(), v = JSON.parse(C.get('code') || 'null');
  if (!v) return { ok: false, erreur: 'perime' };
  if (String(r.code || '').replace(/\D/g, '') !== v.c) { v.n++; if (v.n >= 6) C.remove('code'); else C.put('code', JSON.stringify(v), 900); return { ok: false, erreur: 'code' }; }
  C.remove('code');
  return { ok: true, cle: resaNeuf_(r.nom) };
}
function resaAppareil_(r) {
  var q = resaQui_(r), l;
  if (!q || q.porte) return { ok: false, erreur: 'cle' };
  if (r.a === 'porte') { r.fin = Math.min(+r.fin || 0, Date.now() + 370 * 86400000); return { ok: true, fin: r.fin, cle: resaNeuf_(r.nom || 'Billetterie', { porte: 1, d: (r.d || []).map(String).slice(0, 40), fin: r.fin }) }; }
  l = resaAppareils_();
  if (r.a === 'ote') {
    l.forEach(function (y) { if (y.h === RESA_CLE && y.h.slice(0, 12) === r.h) resaProps_().setProperty('RESA_OTES', (resaProps_().getProperty('RESA_OTES') || '') + ' ' + y.h); });
    l = l.filter(function (y) { return y.h.slice(0, 12) !== r.h; }); resaAppareils_(l);
  }
  return { ok: true, l: l.filter(function (y) { return !y.fin || y.fin > Date.now(); }).map(function (y) { return { h: y.h.slice(0, 12), nom: y.nom, t: y.t, fin: y.fin || 0, porte: y.porte || 0, ici: y.h === q.h }; }) };
}

/* ----- l'appli ----- */
/* Une seule demande fait tout : elle apporte ce qui a changé dans l'appli (ops, dates, modeles, reglages) et rend la liste si elle n'est plus celle que l'appli connaît (v). */
function resaSynchro_(r) {
  var q = resaQui_(r), rend = { ok: true, rates: [] }, mails = [], C = CacheService.getScriptCache(), l, T, v;
  if (!q) return { ok: false, erreur: 'cle' };
  if (r.neuve && !q.porte) resaClasseur_(true);
  if (!q.porte) {
    if (r.reglages) { resaGarde_('reglages', r.reglages); rend.horloge = resaHorloge_(r.reglages.auto); }
    if (r.modeles) resaGarde_('modeles', r.modeles);
    if (r.dates) rend.dates = resaRange_(r.dates) !== false;
  }
  if (Array.isArray(r.ops) && r.ops.length) {
    v = resaVerrou_(function () {
      var ote = []; T = resaTable_(); l = resaLignes_(T);
      r.ops.forEach(function (o) {
        var b = l.filter(function (y) { return y.id === o.r; })[0], k = o.k || {}, date = b ? b.d : k.d, vu = o.ml && C.get('op:' + o.i);
        if (q.porte && (q.d.indexOf(date) < 0 || (o.k === null && b && b.src !== 'porte') || (k.d && q.d.indexOf(k.d) < 0))) return rend.rates.push({ i: o.i, erreur: 'droit' });
        if (q.porte) { if (b) ['src', 'c', 'm', 'ml', 't'].forEach(function (c) { delete k[c]; }); else k.src = 'porte'; }      // l'entrée ne change ni d'où vient une réservation, ni l'adresse de la personne
        if (o.k === null) { if (b) { ote.push(b); l.splice(l.indexOf(b), 1); } return; }
        if (!b) {
          if (!o.neuf) return rend.rates.push({ i: o.i, erreur: 'absente' });
          b = { id: resaNet_(o.r, 20), t: resaMaintenant_(), n: '', p: '', q: 1, pl: [], o: [], s: 'ok', m: '', tel: '', msg: '', note: '', src: 'appli', ml: '', vu: 0, paye: 0, c: '', d: '' };
          RESA_COLONNES.forEach(function (c) { if (k[c[0]] !== undefined) b[c[0]] = k[c[0]]; });
          resaEcrit_(T, l, b);
        } else if (Object.keys(k).length) {
          Object.keys(k).forEach(function (c) { if (c !== 'id' && c !== 'ligne') b[c] = k[c]; });
          resaEcrit_(T, l, b, k);
        }
        if (o.ml && !vu && !q.porte) { mails.push([o.ml, b, o.v]); C.put('op:' + o.i, '1', 21600); }      // une demande renvoyée après une coupure n'écrit pas deux fois à la personne
      });
      ote.sort(function (a, b) { return b.ligne - a.ligne; }).forEach(function (b) { T.f.deleteRow(b.ligne); });
      return { ok: true };
    });
    if (!v.ok) return v;
    resaOublie_();
    if (mails.length) rend.mails = resaPart_(mails);
  }
  l = resaLignes_(resaTable_());
  if (q.porte) { l = l.filter(function (y) { return q.d.indexOf(y.d) >= 0; }); rend.x = q.d.map(resaDate_).filter(Boolean); rend.fin = q.fin; rend.nom = q.nom; }      // l'entrée n'a besoin ni des adresses ni des liens secrets
  l = l.map(function (b) { var o = {}; Object.keys(b).forEach(function (k) { if (['ligne', 'e', 'j', 'h', 'du'].concat(q.porte ? ['c', 'm', 'ml'] : []).indexOf(k) < 0 && b[k] && !(Array.isArray(b[k]) && !b[k].length)) o[k] = b[k]; }); return o; });
  v = resaEmpreinte_(JSON.stringify(l)).slice(0, 16); rend.v = v;
  if (v !== r.v) rend.r = l;
  if (!q.porte) { rend.quota = MailApp.getRemainingDailyQuota(); rend.feuille = resaClasseur_().getUrl(); rend.script = RESA_VERSION; rend.nom = q.nom; rend.g = resaPrend_('reglages'); }
  return rend;
}

function resaRange_(a) {                                         // les dates données par l'appli ; une date qu'elle ne donne plus se ferme ; l'onglet « Dates » les résume, pour qui n'ouvre que la feuille
  var avant = resaDates_(), m = {}, l = (a.l || []).slice(0, 400), c, f, T, L;
  if ((+a.t || 0) < (+(resaPrend_('dates') || {}).t || 0)) return false;      // un autre ordinateur en a donné de plus fraîches
  l.forEach(function (x) { m[x.i] = 1; });
  Object.keys(avant).forEach(function (id) { var x = avant[id]; if (!m[id] && x.d >= resaPlus_(resaMaintenant_().slice(0, 10), -2)) { x.off = 1; l.push(x); } });
  resaGarde_('dates', { l: l, t: +a.t || 0 }); resaDates_.vu = null; resaOublie_();
  c = resaClasseur_(); T = resaTable_(); f = c.getSheetByName('Dates') || c.insertSheet('Dates', 1); L = function (k) { return "'" + RESA_ONGLET + "'!" + T.f.getRange(1, T.col[k]).getA1Notation().replace(/\d+/g, '') + ':' + T.f.getRange(1, T.col[k]).getA1Notation().replace(/\d+/g, ''); };
  f.clear(); f.getRange(1, 1, 1, 10).setValues([['Événement', 'Date', 'Heure', 'Lieu', 'Jauge', 'Gardées', 'Réservées', 'Libres', 'En attente', 'Venues']]).setFontWeight('bold').setBackground('#ece8ff'); f.setFrozenRows(1);
  l = l.filter(function (x) { return !x.off; }).sort(function (x, y) { return x.d + (x.h || '') < y.d + (y.h || '') ? -1 : 1; });
  if (!l.length) return;
  f.getRange(2, 1, l.length, 4).setNumberFormat('@');
  f.getRange(2, 1, l.length, 6).setValues(l.map(function (x) { return [resaCase_('e', x.t), x.d.split('-').reverse().join('.'), x.h || '', resaCase_('e', [x.l, x.v].filter(Boolean).join(', ')), x.cap === '' || x.cap == null ? '' : +x.cap, +x.g || '']; }));
  f.getRange(2, 7, l.length, 4).setFormulas(l.map(function (x, i) {
    var s = function (e, k) { return 'SUMIFS(' + L(k || 'q') + ',' + L('d') + ',"' + x.i + '",' + L('s') + ',"' + e + '")'; };
    return ['=' + s('Confirmée') + '+' + s('Proposée'), '=IF(E' + (i + 2) + '="","",E' + (i + 2) + '-F' + (i + 2) + '-G' + (i + 2) + ')', '=' + s('En attente'), '=SUMIFS(' + L('vu') + ',' + L('d') + ',"' + x.i + '")'];
  }));
}

function resaEnvoie_(r) {                                        // des mails déjà écrits par l'appli : un par personne
  var q = resaQui_(r), n;
  if (!q || q.porte) return { ok: false, erreur: 'cle' };
  return { ok: true, l: (r.l || []).slice(0, 100).map(function (y) {
    var C = CacheService.getScriptCache(), o = { name: (resaPrend_('reglages') || {}).exp || NOM || undefined, replyTo: (resaPrend_('reglages') || {}).rep || destinataire_() };
    if (y.i && C.get('op:' + y.i)) return { a: y.a, ok: true };
    n = MailApp.getRemainingDailyQuota(); if (n < 1) return { a: y.a, ok: false, erreur: 'quota' };
    if (y.html) o.htmlBody = y.html;
    try { MailApp.sendEmail(y.a, String(y.objet || '').slice(0, 240), String(y.texte || ''), o); if (y.i) C.put('op:' + y.i, '1', 21600); return { a: y.a, ok: true }; } catch (e) { return { a: y.a, ok: false, erreur: 'refus' }; }
  }), quota: MailApp.getRemainingDailyQuota() };
}

/* ----- ce qui part tout seul : le rappel d'avant, le merci d'après ----- */
function resaHorloge_(auto) {
  try {
    var l = ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'resaChaqueHeure'; }), veut = !!(auto && (auto.rappel || auto.merci));
    if (veut && !l.length) ScriptApp.newTrigger('resaChaqueHeure').timeBased().everyHours(1).create();
    if (!veut) l.forEach(function (t) { ScriptApp.deleteTrigger(t); });
    return veut;
  } catch (e) { console.error(e); return false; }
}
function resaChaqueHeure() {
  var A = (resaPrend_('reglages') || {}).auto || {}, m = resaDates_(), t = resaMaintenant_(), l = resaLignes_(resaTable_()), part = [];
  [['rappel', A.rappel, -1], ['merci', A.merci, 1]].forEach(function (y) {
    if (!y[1]) return;
    Object.keys(m).forEach(function (id) {
      var x = m[id], jour = resaPlus_(x.d, y[2] * (+y[1].j || 1));
      if (x.off || x.e === 'annule' || x.e === 'reporte' || t.slice(0, 10) !== jour || +t.slice(11, 13) < (+y[1].h || 10)) return;
      l.forEach(function (r) { if (r.d === id && r.s === 'ok' && r.m && r.ml.indexOf(y[0]) < 0 && (y[0] !== 'merci' || r.vu)) part.push([y[0], r, { avant: y[1].j > 1 ? 'dans ' + y[1].j + ' jours' : 'demain' }]); });
    });
  });
  part = part.slice(0, Math.max(0, MailApp.getRemainingDailyQuota() - 15));      // il en reste toujours pour les réservations du jour
  if (part.length) resaPart_(part);
}`;
}
