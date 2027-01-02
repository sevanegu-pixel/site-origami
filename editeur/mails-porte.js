/* Origami Atelier : les boîtes mail reliées, sans rien à l'écran. Chaque boîte est un script Google posé dans le compte de la personne (mails-script.js) :
   ici, on lui parle, on garde une copie de ce qu'il dit pour lire sans connexion, et on retient ce qu'il reste à faire quand la connexion manque.
     comptes(), compte(id), relie({ url, cle }), change(id, fn), oublie(id)
     copie(b, vue) puis relis(b, vue, suite)        une liste : celle gardée ici, puis celle de Gmail ; vue : « reception », « envoyes »…, « lib:<numéro> », « q:<recherche> »
     filCopie(b, id) puis ouvre(b, id, { lu })      une conversation
     agit(b, fils, quoi, x)                         ranger : l'écran change tout de suite, Gmail suit (ou plus tard, au retour de la connexion)
     envoie(b, m), sortie(), rattrape(id)           la boîte d'envoi : quelques secondes pour changer d'avis, puis le mail part
     appel(b, "fonction", …)                        n'importe quelle porte du script
   Une boîte déjà installée par l'appli Boîte mail (compte.sorte « bm ») a son propre programme, qui parle autrement : mails-ancien.js traduit, le reste n'en sait rien.
   « boites-change » part sur window ({ detail: { b, quoi } }) quand quelque chose a bougé.
   Les clés et les mails restent sur cet ordinateur : jamais dans le dossier du site, qui peut être public. */
"use strict";
const MailsPorte = (() => {
  const S = MailsScript, CLE = "mep-boites", BASE = "mep-courrier", TEINTES = ["#8b7bff", "#2fa36b", "#e0782f", "#2f8fd8", "#d2477f", "#b39122", "#3aa6a0", "#a15bd6"];
  const annonce = (b, quoi, plus) => window.dispatchEvent(new CustomEvent("boites-change", { detail: Object.assign({ b, quoi }, plus) }));
  const MOTS = {                      // ce que disent les erreurs, en clair
    hors: "Pas de connexion : ce qui est gardé ici reste lisible.", muet: "La boîte ne répond pas : la connexion est peut-être coupée.", lent: "Google met trop de temps à répondre. Réessayer dans un moment.", parti_: "Le script de cette boîte ne répond plus : il a peut-être été retiré du compte Google.",
    cle: "Le script ne reconnaît pas cette clé : il faut y recoller le code donné par l'appli.", service: "Le service « Gmail API » n'est pas ajouté au script.", droits: "Le script n'a pas l'accord de Google pour lire Gmail.",
    trop: "Gmail a atteint sa limite pour l'instant. Réessayer plus tard.", absent: "Ce mail n'est plus dans Gmail.", adresse: "Gmail refuse une des adresses.", programme: "Ce mail est programmé : annuler d'abord son envoi.", passe: "Cette heure est déjà passée.", loin: "Un envoi se programme un an à l'avance au plus.", parti: "Ce mail est déjà parti.",
    panne: "Gmail ne répond pas. Réessayer dans un moment.", ancien: "Le script de cette boîte est trop ancien pour ça : le mettre à jour.", inconnue: "Le script de cette boîte ne sait pas faire ça : le mettre à jour.", vide: "Il manque quelque chose.",
    delie: "Boîte mail ne reconnaît plus cet ordinateur : il faut le relier de nouveau.", bm: "Cette boîte, installée par Boîte mail, ne sait pas faire ça." };
  const souci = (code, dit) => Object.assign(new Error(MOTS[code] || dit || "Gmail n'a pas accepté."), { code, dit: dit || "" });

  /* ---------- les comptes : { id, url, cle, email, nom, couleur, envoi: [{ email, nom, signature, defaut }], version, h } ---------- */
  let L = []; const lis = () => { try { const l = JSON.parse(localStorage.getItem(CLE) || "[]"); return Array.isArray(l) ? l.filter(c => c && c.id && S.FORME.test(c.url || "")) : []; } catch (e) { return []; } }; L = lis();
  const ecris = () => { try { localStorage.setItem(CLE, JSON.stringify(L)); } catch (e) {} };
  window.addEventListener("storage", e => { if (e.key === CLE) { L = lis(); annonce(null, "comptes"); } });
  const comptes = () => L.slice(), compte = id => L.find(c => c.id === id) || null;
  function change(id, fn) { const c = compte(id); if (!c) return; fn(c); ecris(); annonce(id, "comptes"); }
  async function relie(o) {           // une adresse de script et sa clé : il doit répondre ; rend le compte
    const url = String(o.url || "").trim(); if (!S.FORME.test(url)) throw souci("forme", "Ce n'est pas l'adresse d'un script Google : elle commence par https://script.google.com et finit par /exec.");
    const sorte = o.sorte || "", r = await parle({ url, cle: o.cle, sorte, email: o.email || "" }, "bonjour", []), deja = L.find(c => c.email === r.email), pris = new Set(L.map(c => c.couleur));
    if (deja && (deja.sorte || "") !== sorte) { for (const s of ["listes", "fils", "divers"]) await B.vide(s, deja.id + "|"); [...vues.keys()].filter(k => k.startsWith(deja.id + "|")).forEach(k => vues.delete(k)); dossiersLus.delete(deja.id); }      // elle change de programme : ce qui est gardé ici ne se lit plus pareil
    const c = Object.assign(deja || { id: nouvelId(), couleur: TEINTES.find(t => !pris.has(t)) || TEINTES[0], nom: "" }, { url, cle: o.cle, sorte, moteur: r.moteur || 0, email: r.email, envoi: r.envoi || [], version: r.version });
    if (!deja) L.push(c); ecris(); await imagesSignees(c); annonce(c.id, "comptes"); veille(); remplit(c.id); return c;
  }
  async function oublie(id) { L = L.filter(c => c.id !== id); ecris(); for (const s of ["listes", "fils", "divers", "sortie", "gestes"]) await B.vide(s, id + "|"); for (const x of await B.tout("envois", "")) if (x.b === id) await B.del("envois", x.id); [...vues.keys()].filter(k => k.startsWith(id + "|")).forEach(k => vues.delete(k)); annonce(id, "comptes"); }
  /* Les signatures d'une boîte. Celles de Boîte mail ont des images à elle : trop lourdes pour la liste des comptes, elles sont rangées avec les mails. */
  const signees = new Map(); async function imagesSignees(c) { if (c.sorte !== "bm") return; const r = {}; for (const x of c.envoi) if (/cid:/.test(x.signature)) r[x.email] = await MailsAncien.avecImages(c, (n, a) => demande(c, n, a), x.signature); signees.set(c.id, r); await B.put("divers", c.id + "|signees", r); }
  const signature = (b, de, sienne) => { const c = compte(b) || {}, x = (c.envoi || []).find(y => y.email === de) || {}; return String(c.signature != null && !sienne ? c.signature : (signees.get(b) || {})[de] || String(x.signature || "").replace(/<img\b[^>]*\bcid:[^>]*>/gi, "")).trim(); };
  async function rafraichit(b) { const r = await appel(b, "bonjour"), c = compte(b); if (!c || r.email !== c.email) return; change(b, c => Object.assign(c, { envoi: r.envoi || c.envoi, version: r.version, moteur: r.moteur || 0 })); await imagesSignees(c); }      // une adresse, un nom ou une signature changés chez Gmail
  /* pourquoi un mail ne peut pas attendre son heure dans cette boîte ; rien quand il peut */
  const sansHeure = (b, relance) => { const c = compte(b); return c && c.sorte === "bm" ? MailsAncien.sansHeure(c, relance) : ""; };
  /* le même compte sur un autre ordinateur : un code à coller ; il vaut la clé, il ne se montre qu'à soi */
  const code = id => { const c = compte(id); return "origami-boite:" + btoa(JSON.stringify(c.sorte ? { u: c.url, c: c.cle, s: c.sorte, e: c.email } : { u: c.url, c: c.cle })).replace(/=+$/, ""); };
  function decode(t) { const m = /origami-boite:([A-Za-z0-9+/]+)/.exec(String(t || "")); if (!m) return MailsAncien.decode(t); try { const o = JSON.parse(atob(m[1])); return S.FORME.test(o.u) && o.c ? Object.assign({ url: o.u, cle: o.c }, o.s === "bm" ? { sorte: "bm", email: o.e || "" } : {}) : null; } catch (e) { return null; } }

  /* ---------- parler au script ---------- */
  async function parle(c, f, args, ms) {
    if (c.sorte !== "bm") return demande(c, f, args, ms);
    try { return await MailsAncien.fait(c, f, args, (n, a) => demande(c, n, a, ms)); } catch (e) { if (!e.code) throw e; throw souci(e.code === "inconnue" ? "bm" : e.code, e.dit); }
  }
  async function demande(c, f, args, ms) {
    if (navigator.onLine === false) throw souci("hors");
    const arret = new AbortController(), t = setTimeout(() => arret.abort(), ms || 90000); let r, x;
    try {
      r = await fetch(c.url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ f, jeton: c.cle, args }), redirect: "follow", signal: arret.signal });
      if (r.status === 404 || r.status === 410) throw souci("parti_"); x = await r.text();
    } catch (e) { if (e.code && MOTS[e.code]) throw e; throw souci(e.name === "AbortError" ? "lent" : navigator.onLine === false ? "hors" : "muet"); } finally { clearTimeout(t); }
    try { x = JSON.parse(x); } catch (e) { throw souci(r.status >= 500 ? "panne" : "parti_"); }
    if (!x.ok) { const y = c.sorte === "bm" ? MailsAncien.souci(x.erreur) : { code: x.erreur || "gmail", dit: x.dit }; throw souci(y.code, y.dit); } return x.r;
  }
  const LONGS = /^(envoie|envoieTous|programme|programmeTous|programmeRetireTous|reponses|brouillon|programmeMaintenant)$/;
  /* le nom de qui écrit par un formulaire du site : voir nomSite (mails-mime.js) */
  const nu_ = h => String(h || "").replace(/<(style|script)[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"), faux = new Map();      // faux : « fil » → ce qui n'était pas un nom, pour les conversations où une réponse cache ensuite le message
  const bout = o => (/ : ([^:@\d]{2,80})$/.exec(o || "") || ["", ""])[1].trim();
  function nomme(f, r, args) {
    if (!r) return r; if (f === "lot") { r.forEach((x, i) => { if (x.ok) nomme(args[0][i][0], x.r, args[0][i][1]); }); return r; }
    if (f === "ouvreTous") { r.forEach(t => nomme("ouvre", t)); return r; }
    if (f === "liste") (r.fils || []).forEach(t => { const n = t.site && bout(t.objet), i = n ? t.qui.indexOf(n) : -1; if (i < 0) return; const vrai = t.nb > 1 ? (faux.get(t.id) === n ? t.email : n) : MailsMime.nomSite(n, t.email, t.extrait); if (vrai !== n) { t.qui[i] = vrai; faux.set(t.id, n); } });
    else if (f === "ouvre") (r.mails || []).forEach(m => { if (!m.site) return; const n = m.nom; m.nom = MailsMime.nomSite(n, m.repondre || m.email, m.texte || nu_(m.html), true); if (m.nom !== n) faux.set(r.id, n); else faux.delete(r.id); });
    else if (f === "neuf") (r.arrives || []).forEach(m => { if (m.de && m.de === bout(m.objet)) m.de = MailsMime.nomSite(m.de, m.email, m.extrait); });
    return r;
  }
  async function appel(b, f, ...args) { const c = typeof b === "string" ? compte(b) : b; if (!c) throw souci("parti_"); try { const r = nomme(f, await parle(c, f, args, LONGS.test(f) ? 300000 : 90000), args); etat(c.id, ""); return r; } catch (e) { if (/^(hors|muet|lent|parti_|cle|delie|service|droits|panne)$/.test(e.code)) etat(c.id, e.code); throw e; } }
  const lot = async (b, l) => (await appel(b, "lot", l)).map(x => x.ok ? x.r : souci(x.erreur, x.dit));
  const etats = {}, etat = (id, x) => { if ((etats[id] || "") !== x) { etats[id] = x; annonce(id, "etat"); } };

  /* ---------- la copie, sur cet ordinateur (IndexedDB) ; sans elle, tout marche, mais rien ne reste ---------- */
  const B = (() => {
    const NOMS = ["listes", "fils", "divers", "sortie", "gestes", "ecrits", "envois"], M = Object.fromEntries(NOMS.map(n => [n, new Map()])); let base = null;
    const ouvre = () => base || (base = new Promise(ok => { let q; try { q = indexedDB.open(BASE, 2); } catch (e) { return ok(null); } q.onupgradeneeded = () => NOMS.forEach(n => q.result.objectStoreNames.contains(n) || q.result.createObjectStore(n)); q.onsuccess = () => { q.result.onversionchange = () => { q.result.close(); base = null; }; ok(q.result); }; q.onerror = q.onblocked = () => ok(null); }));
    const va = async (n, mode, fn, sans) => { const d = await ouvre(); if (!d) return sans; return new Promise(ok => { let t, r; try { t = d.transaction(n, mode); r = fn(t.objectStore(n)); } catch (e) { return ok(sans); } t.oncomplete = () => ok(r && r.result !== undefined ? r.result : sans); t.onerror = t.onabort = () => ok(sans); }); };
    const borne = p => IDBKeyRange.bound(p, p + "\uffff"), sans = (n, k) => /^(listes|fils|divers)$/.test(n) && (compte(String(k).split("|")[0]) || {}).sansCopie;      // une boîte qu'on ne veut pas garder sur cet ordinateur ne vit que dans la mémoire de l'appli
    return {
      get: async (n, k) => { if (sans(n, k)) return M[n].get(k); const r = await va(n, "readonly", s => s.get(k)); return r === undefined ? M[n].get(k) : r; },
      put: async (n, k, v) => { if (sans(n, k) || !await ouvre()) { M[n].set(k, v); return; } return va(n, "readwrite", s => s.put(v, k)); },
      del: async (n, k) => { M[n].delete(k); return va(n, "readwrite", s => s.delete(k)); },
      cles: async (n, p) => await va(n, "readonly", s => s.getAllKeys(borne(p))) || [...M[n].keys()].filter(k => k.startsWith(p)),
      tout: async (n, p) => await va(n, "readonly", s => s.getAll(borne(p))) || [...M[n].entries()].filter(x => x[0].startsWith(p)).map(x => x[1]),
      vide: async (n, p) => { [...M[n].keys()].filter(k => k.startsWith(p)).forEach(k => M[n].delete(k)); return va(n, "readwrite", s => s.delete(borne(p))); },
    };
  })();

  /* ---------- ranger : les gestes ---------- */
  const GESTES = {                    // ce que le geste change à une conversation, et celui qui le défait
    archive: [f => { f.recu = 0; }, "reception"], reception: [f => { f.recu = 1; f.spam = 0; }, "archive"], lu: [f => { f.nonLu = 0; }, "nonLu"], nonLu: [f => { f.nonLu = 1; }, "lu"], suit: [f => { f.suivi = 1; }, "neSuitPlus"], neSuitPlus: [f => { f.suivi = 0; }, "suit"],
    spam: [f => { f.spam = 1; f.recu = 0; }, "pasSpam"], pasSpam: [f => { f.spam = 0; f.recu = 1; }, "spam"], corbeille: [f => { f.corbeille = 1; f.recu = 0; }, "restaure"], restaure: [f => { f.corbeille = 0; f.recu = 1; }, "corbeille"],
    libelle: [(f, x) => { if (!f.lib.includes(x)) f.lib = f.lib.concat(x); }, "delibelle"], delibelle: [(f, x) => { f.lib = f.lib.filter(y => y !== x); }, "libelle"], range: [(f, x) => { f.recu = 0; if (!f.lib.includes(x)) f.lib = f.lib.concat(x); }, "derange"], derange: [(f, x) => { f.recu = 1; f.lib = f.lib.filter(y => y !== x); }, "range"],
  };
  const DANS = { reception: f => f.recu && !f.corbeille && !f.spam, suivis: f => f.suivi && !f.corbeille, spam: f => f.spam && !f.corbeille, corbeille: f => f.corbeille, brouillons: f => f.brouillon };
  const dedans = (f, vue) => { const d = DANS[vue]; if (d) return !!d(f); if (vue.startsWith("lib:")) return f.lib.includes(vue.slice(4)) && !f.corbeille; return !(f.corbeille || f.spam) || /^q:.*in:(spam|trash|anywhere)/.test(vue); };
  let gestes = [], tirage = 0;        // ceux que Gmail n'a pas encore tous pris en compte : [{ n, b, fils, quoi, x, fini }]
  function repasse(b, fils, depuis) { const G = gestes.filter(g => g.b === b && (!g.fini || g.fini > depuis)); if (G.length) fils.forEach(f => G.forEach(g => { if (g.fils.includes(f.id)) GESTES[g.quoi][0](f, g.x); })); return fils; }      // une réponse partie avant le geste ne le défait pas à l'écran
  /* fils : des conversations ou leurs numéros ; rend { n, defait() }. Sans connexion, le geste attend son tour. */
  function agit(b, fils, quoi, x) {
    const ids = [].concat(fils).map(f => f.id || f), g = { n: ++tirage, b, fils: ids, quoi, x, fini: 0 }; gestes = gestes.filter(y => !y.fini || Date.now() - y.fini < 60000); gestes.push(g);
    vues.forEach((v, k) => { if (k.startsWith(b + "|")) v.fils.forEach(f => { if (ids.includes(f.id)) GESTES[quoi][0](f, x); }); }); ids.forEach(async i => { const t = await B.get("fils", b + "|" + i); if (t) { GESTES[quoi][0](t, x); if (/^(lu|nonLu)$/.test(quoi)) t.mails.forEach((m, k) => { m.nonLu = quoi === "lu" ? 0 : k === t.mails.length - 1 ? 1 : m.nonLu; }); B.put("fils", b + "|" + i, t); } });
    compteurs(b, ids, quoi); annonce(b, "fils", { ids }); const cle = g.cle = b + "|" + String(Date.now()).padStart(15, "0") + "|" + g.n; B.put("gestes", cle, { ids, quoi, x });
    const fait = pousse(g, cle); return { n: ids.length, fait, defait: () => GESTES[quoi][1] && agit(b, ids, GESTES[quoi][1], x) };
  }
  async function pousse(g, cle) {
    try { const quoi = g.quoi === "derange" ? null : g.quoi; if (quoi) await appel(g.b, "agit", g.fils, quoi, g.x); else await lot(g.b, [["agit", [g.fils, "reception"]], ["agit", [g.fils, "delibelle", g.x]]]); g.fini = Date.now(); B.del("gestes", cle); return true; }
    catch (e) { if (/^(hors|muet|lent|panne)$/.test(e.code)) { g.attend = 1; return null; } g.fini = Date.now(); B.del("gestes", cle); gestes = gestes.filter(y => y !== g); annonce(g.b, "rate", { mot: e.message }); vues.forEach((v, k) => { if (k.startsWith(g.b + "|")) v.perime = 1; }); return false; }
  }
  const compteurs = (b, ids, quoi) => { const d = dossiersLus.get(b); if (!d || !/^(lu|nonLu|archive|corbeille|spam)$/.test(quoi)) return; const v = vues.get(b + "|reception"); if (v && !v.suite) d.reception = v.fils.filter(f => f.nonLu && dedans(f, "reception")).length; else if (quoi === "lu") d.reception = Math.max(0, d.reception - ids.length); annonce(b, "dossiers"); };

  /* ---------- les listes ---------- */
  const vues = new Map(), dossiersLus = new Map();      // vues : « compte|vue » → { fils, suite, quand, perime }
  const voulu = vue => vue.startsWith("lib:") ? { libelle: vue.slice(4) } : vue.startsWith("q:") ? { dossier: "tous", q: vue.slice(2) } : { dossier: vue }, gardee = vue => !vue.startsWith("q:");
  const montre = (v, vue) => Object.assign({}, v, { fils: v.fils.filter(f => dedans(f, vue)) });
  async function copie(b, vue) {
    const k = b + "|" + vue; if (!vues.has(k) && gardee(vue)) { const v = await B.get("listes", k); if (v && !vues.has(k)) { v.perime = 1; repasse(b, v.fils, 0); vues.set(k, v); } }
    return vues.has(k) ? montre(vues.get(k), vue) : null;
  }
  const poseListe = (b, vue, r, t0, suite) => {
    const k = b + "|" + vue, av = vues.get(k); repasse(b, r.fils, t0); let fils = r.fils;
    if (suite && av) { const la = new Set(av.fils.map(f => f.id)); fils = av.fils.concat(r.fils.filter(f => !la.has(f.id))); } else if (av && av.fils.length > r.fils.length && r.suite) { const neufs = new Set(r.fils.map(f => f.id)), fin = r.fils.length ? r.fils[r.fils.length - 1].date : 0; fils = r.fils.concat(av.fils.filter(f => !neufs.has(f.id) && f.date < fin)); }      // relire le haut de la liste n'en perd pas la suite déjà lue
    const v = { fils, suite: suite || !av || !av.suite || fils === r.fils ? r.suite : av.suite, quand: Date.now(), perime: r.trous ? t0 : av && av.perime > t0 ? av.perime : 0 }; vues.set(k, v);
    if (gardee(vue)) B.put("listes", k, { fils: fils.slice(0, 120), suite: fils.length > 120 ? "" : v.suite, quand: v.quand }); return montre(v, vue);
  };
  async function relis(b, vue, suite) {
    const t0 = Date.now(), o = Object.assign(voulu(vue), suite ? { suite } : {});
    if (suite) return poseListe(b, vue, await appel(b, "liste", o), t0, suite);
    const [l, d] = await lot(b, [["liste", [o]], ["dossiers", []]]); if (!(d instanceof Error)) poseDossiers(b, d); if (l instanceof Error) throw l; return poseListe(b, vue, l, t0);
  }
  function poseDossiers(b, d) { dossiersLus.set(b, d); B.put("divers", b + "|dossiers", d); annonce(b, "dossiers"); }
  async function dossiers(b) { if (!dossiersLus.has(b)) { const d = await B.get("divers", b + "|dossiers"); if (d && !dossiersLus.has(b)) dossiersLus.set(b, d); } return dossiersLus.get(b) || null; }
  const dossiersIci = b => dossiersLus.get(b) || null, nonLus = () => L.reduce((n, c) => n + ((dossiersLus.get(c.id) || {}).reception || 0), 0);

  /* ---------- les conversations ---------- */
  const filCopie = (b, id) => B.get("fils", b + "|" + id), poseFil = (b, t, t0) => { repasse(b, [t], t0); t.vu = Date.now(); return B.put("fils", b + "|" + t.id, t); };
  async function ouvre(b, id, o) { const t0 = Date.now(), t = await appel(b, "ouvre", id, o || {}); await poseFil(b, t, t0); if (o && o.lu) lues(b, t); return t; }
  function lues(b, t) { vues.forEach((v, k) => { if (k.startsWith(b + "|")) v.fils.forEach(f => { if (f.id === t.id) { f.nonLu = 0; f.h = t.h; } }); }); const d = dossiersLus.get(b), v = vues.get(b + "|reception"); if (d && v && !v.suite) d.reception = v.fils.filter(f => f.nonLu && f.recu).length; annonce(b, "fils", { ids: [t.id] }); annonce(b, "dossiers"); }
  /* Une recherche dans ce qui est gardé ici : tout de suite, et sans connexion ; Gmail cherche ensuite dans tout le reste. */
  const nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), resumeDe = t => {
    const vrais = t.mails.filter(m => !m.brouillon), fin = vrais[vrais.length - 1] || t.mails[t.mails.length - 1], qui = []; vrais.forEach(m => { const n = m.moi ? "Moi" : m.nom; if (!qui.includes(n)) qui.push(n); });
    return { id: t.id, h: t.h, objet: t.objet, date: fin.date, nb: vrais.length || 1, qui: qui.slice(-4), vers: !vrais.some(m => !m.moi) ? (p => p ? [p.prenom, p.nom].filter(Boolean).join(" ") || p.email : fin.a)(MailsMime.gens(fin.a)[0]) : "", autres: 0, email: t.email, extrait: fin.extrait, nonLu: t.nonLu, suivi: t.suivi, recu: t.recu, spam: t.spam, corbeille: t.corbeille, brouillon: t.mails.some(m => m.brouillon) ? 1 : 0, fb: "", pieces: t.mails.some(m => m.pieces.length) ? 1 : 0, auto: fin.auto, lib: t.lib.slice() };
  };
  async function cherche(b, mots) {
    const L_ = nu(mots).split(/\s+/).filter(Boolean).filter(m => !/^[a-z]+:/.test(m)); if (!L_.length) return [];
    return repasse(b, (await B.tout("fils", b + "|")).filter(t => { if (t.corbeille || t.spam) return false; const x = nu(t.objet + " " + t.mails.map(m => [m.de, m.a, m.cc, m.texte || String(m.html).replace(/<style[\s\S]*?<\/style>|<[^>]*>|data:[^"']+/g, " "), m.pieces.map(p => p.nom).join(" ")].join(" ")).join(" ")); return L_.every(m => x.includes(m)); }).map(resumeDe), 0).sort((x, y) => y.date - x.date);
  }
  async function oteFil(b, id) { await B.del("fils", b + "|" + id); vues.forEach((v, k) => { if (k.startsWith(b + "|")) v.fils = v.fils.filter(f => f.id !== id); }); annonce(b, "fils", { ids: [id] }); }
  async function piece(b, mail, p) { const r = await appel(b, "piece", mail, p.id, p.part), s = atob(r.base64), o = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = s.charCodeAt(i); return new File([o], p.nom || "fichier", { type: p.type || "application/octet-stream" }); }

  /* De quoi lire sans connexion : les conversations récentes, rangées ici petit à petit, et seulement celles qui ont changé. */
  const GARDE = 150, remplissage = {};
  async function remplit(b) {
    if (remplissage[b] || !compte(b) || compte(b).sansCopie) return; remplissage[b] = true; const bm = compte(b).sorte === "bm", N = bm ? 40 : 90, n = bm ? 10 : 30;      // le programme de Boîte mail ouvre les conversations une par une : on lui en demande moins
    try {
      const voulues = []; for (const vue of ["reception", "suivis", "envoyes"]) { let v = await copie(b, vue); if (!v || v.perime) v = await relis(b, vue); if (vue === "reception") for (let i = 0; i < 3 && v.suite && v.fils.length < N; i++) v = await relis(b, vue, v.suite); voulues.push(...v.fils.slice(0, vue === "reception" ? N : n)); }
      const ids = []; for (const f of voulues) if (!ids.includes(f.id)) { const t = await filCopie(b, f.id); if (!t || t.h !== f.h) ids.push(f.id); }
      while (ids.length && compte(b)) { const t0 = Date.now(), l = await appel(b, "ouvreTous", ids.splice(0, 12)); for (const t of l) await poseFil(b, t, t0); await new Promise(r => setTimeout(r, 1500)); }
      const cles = await B.cles("fils", b + "|"); if (cles.length > GARDE * 2) { const T = (await B.tout("fils", b + "|")).map(t => [t.id, t.vu || 0]).sort((x, y) => y[1] - x[1]).slice(GARDE); const utiles = new Set(voulues.map(f => f.id)); for (const [id] of T) if (!utiles.has(id)) await B.del("fils", b + "|" + id); }
      if (!(await B.get("divers", b + "|adresses") || {}).l || Date.now() - (await B.get("divers", b + "|adresses")).quand > 3 * 864e5) { await B.put("divers", b + "|adresses", { quand: Date.now(), l: await appel(b, "adresses") }); await rafraichit(b); }
      annonce(b, "gardes");
    } catch (e) { if (!e.code) console.warn(e); } finally { remplissage[b] = false; }
  }
  async function adresses() {         // les gens à qui on écrit, de toutes les boîtes, et ceux qui ont écrit : [adresse, nom, combien]
    const t = new Map(), met = (a, n, k) => { a = String(a || "").toLowerCase(); if (!MailsMime.valide(a)) return; const x = t.get(a) || [a, "", 0]; x[2] += k; if (n && !x[1] && n !== a) x[1] = n; t.set(a, x); };
    for (const c of L) { ((await B.get("divers", c.id + "|adresses") || {}).l || []).forEach(x => met(x[0], x[1], x[2] * 3)); vues.forEach((v, k) => { if (k.startsWith(c.id + "|")) v.fils.forEach(f => { if (f.email && !f.auto) met(f.email, f.qui.filter(q => q !== "Moi").length === 1 ? f.qui.find(q => q !== "Moi") : "", 1); }); }); }
    L.forEach(c => t.delete(c.email)); return [...t.values()].sort((x, y) => y[2] - x[2]);
  }

  /* ---------- la boîte d'envoi ---------- */
  /* m : { raw, fil, brouillon, cle, quand (programmé), a, objet, ecrit (ce qu'il faut pour le rouvrir) } ; il attend « delai » secondes, le temps de changer d'avis */
  let S_ = [], sortiePrete = null; const DELAI = 8000;
  const chargeSortie = () => sortiePrete || (sortiePrete = (async () => { for (const c of L) S_.push(...await B.tout("sortie", c.id + "|")); S_.forEach(x => { if (x.etat === "part") x.etat = "attend"; }); S_.sort((x, y) => x.depuis - y.depuis); })());
  const sortie = () => S_.slice(), noteS = x => B.put("sortie", x.b + "|" + x.id, x);
  async function envoie(b, m, delai) { await chargeSortie(); const x = Object.assign({ id: nouvelId(), b, etat: "attend", depuis: Date.now(), des: Date.now() + (delai == null ? DELAI : delai), cle: m.cle || nouvelId() + nouvelId() }, m); S_.push(x); await noteS(x); annonce(b, "sortie"); setTimeout(pars, Math.max(0, x.des - Date.now()) + 30); return x.id; }
  async function rattrape(id) { const x = S_.find(y => y.id === id); if (!x || x.etat === "part") return null; S_ = S_.filter(y => y !== x); await B.del("sortie", x.b + "|" + x.id); annonce(x.b, "sortie"); return x; }
  async function pars() {
    await chargeSortie();
    for (const x of S_.slice()) {
      if (x.etat !== "attend" || x.des > Date.now() || !compte(x.b)) continue; if (navigator.onLine === false) { annonce(x.b, "sortie"); continue; }
      x.etat = "part"; annonce(x.b, "sortie");
      try {
        const m = { raw: x.raw, fil: x.fil, brouillon: x.brouillon, cle: x.cle }; if (x.quand) { if (x.quand < Date.now() + 40000) throw souci("passe"); await appel(x.b, "programme", Object.assign(m, { id: x.envoi, quand: x.quand, a: x.a, objet: x.objet })); } else { const r = await appel(x.b, "envoie", m); x.parti = r; }
        S_ = S_.filter(y => y !== x); await B.del("sortie", x.b + "|" + x.id); annonce(x.b, "sortie"); annonce(x.b, "parti", { x }); relisTout(x.b, x.parti && x.parti.fil);
      } catch (e) { if (/^(hors|muet|lent)$/.test(e.code)) { x.etat = "attend"; x.des = Date.now() + 15000; x.raison = e.code; } else { x.etat = e.code === "panne" ? "flou" : "rate"; x.raison = e.code || "gmail"; x.mot = e.code === "panne" ? "Gmail n'a pas répondu : il est peut-être parti. Regarder dans « Envoyés » avant de le renvoyer." : e.message; } await noteS(x); annonce(x.b, "sortie"); }
    }
  }
  const reessaie = async id => { const x = S_.find(y => y.id === id); if (!x) return; x.etat = "attend"; x.des = 0; x.cle = x.raison === "panne" || x.raison === "lent" ? x.cle : nouvelId() + nouvelId(); await noteS(x); annonce(x.b, "sortie"); pars(); };

  /* ---------- ce qui arrive ---------- */
  /* Toutes les 25 secondes quand l'appli est devant, toutes les 3 minutes sinon : une petite question, « quoi de neuf depuis la dernière fois ? ». */
  let tour = null, sondes = {};
  async function sonde(b) {
    const c = compte(b); if (!c || sondes[b] || navigator.onLine === false) return; sondes[b] = true;
    try {
      const h = await B.get("divers", b + "|h"), t0 = Date.now(), r = await appel(b, "neuf", h || ""); await B.put("divers", b + "|h", r.h); if (h && !r.fils.length && !r.perime) return;
      const la = [...vues.keys()].filter(k => k.startsWith(b + "|") && !/^[^|]*\|q:/.test(k)).map(k => k.slice(b.length + 1)), bouge = r.perime ? null : new Set(r.fils);
      vues.forEach((v, k) => { if (k.startsWith(b + "|")) v.perime = Date.now(); }); annonce(b, "neuf", { ids: r.fils || [], arrives: r.arrives || [], perime: r.perime ? 1 : 0, t0 });
      const vue = la.includes("reception") ? "reception" : la[0] || "reception"; await relis(b, vue); if (bouge) for (const id of [...bouge].slice(0, 10)) { const t = await filCopie(b, id); if (t) annonce(b, "fil", { id }); }
      annonce(b, "fils", { ids: r.fils || [] }); remplit(b);
    } catch (e) { if (!e.code) console.warn(e); } finally { sondes[b] = false; }
  }
  async function relisTout(b, fil) { sonde(b); if (fil) { try { await ouvre(b, fil); annonce(b, "fil", { id: fil }); } catch (e) {} } }
  async function rejoue() {           // la connexion est revenue : les gestes faits entre-temps, dans l'ordre, puis les mails qui attendaient
    for (const c of L) for (const k of (await B.cles("gestes", c.id + "|")).sort()) {
      let g = gestes.find(x => x.cle === k); if (g && !g.attend) continue;      // il est en route
      if (!g) { const x = await B.get("gestes", k); if (!x) continue; g = { n: ++tirage, b: c.id, cle: k, fils: x.ids, quoi: x.quoi, x: x.x, fini: 0 }; gestes.push(g); }
      g.attend = 0; if (await pousse(g, k) === null) return;
    }
    pars();
  }
  function veille() {
    if (!L.length) { clearTimeout(tour); tour = null; return; } if (tour) return; let n = 0;
    const va = async () => { const devant = document.visibilityState !== "hidden" && navigator.onLine !== false; if (devant || n % 7 === 0) { await rejoue().catch(() => {}); await Promise.all(L.filter(c => c.sorte !== "bm" || n % 2 === 0).map(c => sonde(c.id))); } n++; tour = L.length ? setTimeout(va, 25000) : null; };
    tour = setTimeout(va, 400);
  }
  window.addEventListener("online", () => { L.forEach(c => etat(c.id, "")); rejoue().then(() => L.forEach(c => sonde(c.id))).catch(() => {}); }); window.addEventListener("offline", () => annonce(null, "etat"));
  const demarre = async () => { for (const c of L) { await dossiers(c.id); if (c.sorte === "bm") signees.set(c.id, await B.get("divers", c.id + "|signees") || {}); } await chargeSortie(); annonce(null, "dossiers"); veille(); setTimeout(() => L.forEach(c => remplit(c.id)), 12000); };
  if (L.length) setTimeout(demarre, 2500);

  /* Un envoi à plusieurs, par cette boîte (mails-envois.js) : [{ a, qui, objet, html, texte, images, pieces, cle, fil, tetes }] → [{ a, ok, erreur, fil, envoi }]. o : { quand
     (programmé), lot (le numéro de l'envoi), sauf (une relance : ne part pas à qui a répondu depuis cette heure) } */
  const envoieur = (b, de, o) => async l => {
    o = o || {}; const c = compte(b), L_ = l.map(x => Object.assign({ cle: x.cle, fil: x.fil || "", raw: MailsMime.base64url(MailsMime.ecrit({ de: de || deQui(c), a: [x.qui || x.a], objet: x.objet, html: x.html, texte: x.texte, images: x.images, pieces: x.pieces, tetes: x.tetes })) }, o.quand ? { quand: o.quand, a: x.a, objet: x.objet, lot: o.lot || "", sauf: x.fil && o.sauf || 0 } : {}));
    const r = await appel(b, o.quand ? "programmeTous" : "envoieTous", L_); return l.map((x, i) => Object.assign({ a: x.a }, r[i], r[i] && r[i].envoi ? { envoi: r[i].envoi.id, fil: r[i].envoi.fil } : {}, r[i] && r[i].erreur ? { erreur: MOTS[r[i].erreur] || r[i].dit } : {}));
  };
  const deQui = (c, email) => { const e = (c.envoi || []).find(x => x.email === email) || (c.envoi || []).find(x => x.defaut) || { email: c.email }; return { email: e.email, nom_entier: c.nom || e.nom || "" }; };
  const taille = async b => { const l = await B.tout("fils", b + "|"); return { n: l.length, o: l.reduce((n, t) => n + JSON.stringify(t).length, 0) }; };
  return { MOTS, TEINTES, comptes, compte, change, relie, oublie, code, decode, signature, sansHeure, brut: (b, f, a) => demande(compte(b), f, a, 300000), parle, appel, lot, etat: id => navigator.onLine === false ? "hors" : etats[id] || "", copie, relis, dossiers, dossiersIci, nonLus, filCopie, ouvre, cherche, oteFil, piece, agit, GESTES, dedans, adresses, envoie, sortie, chargeSortie, rattrape, reessaie, envoieur, deQui, sonde, rejoue, remplit, taille, videCopie: async b => { await B.vide("fils", b + "|"); annonce(b, "gardes"); }, ecrits: { lis: () => B.tout("ecrits", ""), garde: async x => { await B.put("ecrits", x.id, x); annonce(x.b, "ecrits"); }, ote: async id => { await B.del("ecrits", id); annonce(null, "ecrits"); } },
    envois: { lis: () => B.tout("envois", ""), garde: async x => { await B.put("envois", x.id, x); annonce(x.b, "envois"); }, ote: async x => { await B.del("envois", x.id); annonce(x.b, "envois"); } }, demarre, vues };
})();
