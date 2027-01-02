/* Origami Atelier : l'agenda du site, c'est-à-dire ses événements, leurs dates, le carnet de lieux et un ou plusieurs agendas. Ce fichier ne dessine
   rien : la fenêtre est dans agenda-fenetre.js, les modèles qui montrent l'agenda sur une page dans elements-agenda.js, la réservation dans
   reservation….js. Il sait lire une ligne écrite à la main (« 12 mars 20h Des pâtes au seum, Théâtricul »), un tableau, un fichier .ics.
   L'agenda vit à part des pages, dans store.pages["*\/agenda"].page : { nom: "Agenda", agenda: {
     tz,                                                      le fuseau des heures écrites
     ags: [{ id, nom, c }],                                   les agendas et leur couleur ; le premier est celui d'office
     lieux: [{ id, nom, adr, ville, pays, plan, note, cap (la jauge) }],      le carnet : une adresse corrigée l'est pour toutes ses dates
     evs: [{ id, ag, t, st, cat, cie, txt, long, distrib, duree (en minutes), age, prix, img, alt, href, slug, l (lieu d'office), cache, resa,
             dates: [{ id, d, h, h2, d2, l, cadre, note, prix, etat, cache, lab, plc, resa }] }],
     gab: { slug: [[jour, libellé, lieu]] },               les dates des pages que le gabarit écrit, quand l'agenda les tient (mep.py)
     resa: { … } } }                                          ce que les dates qu'on réserve sur le site ont en commun (resa-site.js)
   d, d2 : « 2027-03-12 » ; h, h2 : « 20:00 » ; etat : "" complet, attente, dernieres, gratuit, bientot, annule, reporte ; cache : brouillon, pas sur le
   site ; lab, plc : un libellé ou un lieu repris tel quel du gabarit, tant qu'on n'y touche pas ; resa : { m: "lien" | "mail" | "tel" | "site" | "non", u, et pour les réservations : cap, g, tf, op… (resa-liens.js) }.
   Ce que les autres fichiers appellent : agendaDates(), agendaListe(), agendaBouton(x), ouvreAgenda(id) ; et Agd pour le reste. */
"use strict";
const CLE_AGD = "*/agenda";
const Agd = (() => {
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const ETATS = [["", "Ouvert"], ["dernieres", "Dernières places"], ["attente", "Liste d'attente"], ["complet", "Complet"], ["gratuit", "Entrée libre"], ["bientot", "Bientôt"], ["reporte", "Reporté"], ["annule", "Annulé"]];
  const COULEURS = ["#9781ff", "#ff4fd8", "#4fc3ff", "#5fe08a", "#ffc44d", "#ff7a59", "#c9a2ff", "#39d0c6"];
  const GARDE = 120, FRAPPE = 4000;   // pas gardés dans « Annuler » ; une frappe continue dans la même case n'en fait qu'un

  /* ---------- lire et changer ---------- */
  const fuseau = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } };
  const VIDE = Object.freeze({ tz: "", ags: [], lieux: [], evs: [] });
  const forme = a => { a = a && typeof a === "object" ? a : {}; ["ags", "lieux", "evs"].forEach(k => { if (!Array.isArray(a[k])) a[k] = []; }); a.evs.forEach(e => { if (!Array.isArray(e.dates)) e.dates = []; }); return a; };
  const garde = () => ((store.pages[CLE_AGD] || {}).page || {}).agenda || null;
  let luDe = null, luQuoi = VIDE, plats = null, mien = "null";
  function lis() {                    // l'agenda d'aujourd'hui ; ne jamais y écrire : change() s'en charge
    const g = typeof store === "undefined" || !store ? null : garde();
    if (g !== luDe) {
      luDe = g; luQuoi = g ? forme(g) : VIDE; plats = null;
      if (!jadis && (pile.length || avenir.length) && JSON.stringify(g) !== mien) oublie();      // il vient d'ailleurs (un autre ordinateur, l'historique) : « Annuler » ne revient pas à travers lui
    }
    return luQuoi;
  }
  const pile = [], avenir = [], ecoutes = new Set();
  let fond = "", quandFond = 0, minuteur = 0;
  const avise = quoi => ecoutes.forEach(f => f(quoi));
  function pose(a) {                  // écrit l'agenda entier (rien : il disparaît)
    if (a && (a.evs.length || a.lieux.length || a.ags.length > 1 || a.gab || (a.resa && Object.keys(a.resa).length))) store.pages[CLE_AGD] = { page: { nom: "Agenda", agenda: a } }; else delete store.pages[CLE_AGD];
    mien = JSON.stringify(garde()); marque(CLE_AGD); prevois(); avise();
  }
  function change(fn, cle_) {         // fn(a) change une copie de l'agenda ; rendre false n'écrit rien. cle_ : la case où l'on tape
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour toucher à l'agenda."); return false; }
    const avant = JSON.stringify(garde()), a = forme(copie(garde() || { tz: fuseau() }));
    if (fn(a) === false) return false;
    propre(a);
    if (JSON.stringify(a) === avant) return true;
    if (!(cle_ && cle_ === fond && Date.now() - quandFond < FRAPPE)) { pile.push(avant); if (pile.length > GARDE) pile.shift(); }
    fond = cle_ || ""; quandFond = Date.now(); avenir.length = 0;
    pose(a);
    return true;
  }
  function recule(de, vers) {
    if (jadis || !de.length) return false;
    vers.push(JSON.stringify(garde())); fond = "";
    const a = JSON.parse(de.pop()); pose(a && forme(a));
    return true;
  }
  const annule = () => recule(pile, avenir), refait = () => recule(avenir, pile);
  function oublie() { pile.length = avenir.length = 0; fond = ""; }
  function relit() { oublie(); luDe = undefined; prevois(); avise("relit"); }      // il a changé sans passer par change() : ce qui en était gardé se refait, les pages qui le montrent aussi

  const CHAMPS_DATE = ["id", "d", "h", "h2", "d2", "l", "cadre", "note", "prix", "etat", "cache", "lab", "plc", "resa"];
  const trie = (x, y) => x.d < y.d ? -1 : x.d > y.d ? 1 : (x.h || "") < (y.h || "") ? -1 : (x.h || "") > (y.h || "") ? 1 : 0;
  function propre(a) {                // ce qui est vide s'en va, les dates se rangent, le gabarit suit
    const sans = o => { for (const k in o) if (o[k] === "" || o[k] == null || o[k] === false || (typeof o[k] === "object" && !Array.isArray(o[k]) && !Object.keys(o[k]).length)) delete o[k]; return o; };
    a.evs.forEach(e => {
      e.dates = e.dates.filter(x => x && JOUR.test(x.d || ""));
      e.dates.forEach(x => { if (x.d2 && x.d2 <= x.d) delete x.d2; if (x.resa) sans(x.resa); sans(x); }); e.dates.sort(trie);
      if (e.resa) sans(e.resa); const d = e.dates; delete e.dates; sans(e); e.dates = d;
    });
    a.lieux.forEach(sans); a.ags.forEach(sans);
    if (a.resa) { ["al", "m"].forEach(k => { if (a.resa[k]) sans(a.resa[k]); }); sans(a.resa); if (!Object.keys(a.resa).length) delete a.resa; }
    if (a.gab) a.gab = gabarit(a);
  }
  const neufId = (p, a) => { const t = JSON.stringify(a || lis()); let i; do i = p + Math.random().toString(36).slice(2, 8); while (i.length < 5 || t.includes(`"${i}"`)); return i; };
  const evDe = (id, a) => (a || lis()).evs.find(e => e.id === id) || null;
  const lieuDe = (id, a) => (id && (a || lis()).lieux.find(l => l.id === id)) || null;
  const agDe = (id, a) => (a || lis()).ags.find(g => g.id === id) || null;
  function trouveDate(id, a) { for (const e of (a || lis()).evs) { const x = e.dates.find(y => y.id === id); if (x) return { e, x }; } return null; }
  function agendaOffice(a) {          // il y a toujours au moins un agenda pour ranger un événement
    if (!a.ags.length) a.ags.push({ id: neufId("a", a), nom: "Agenda", c: COULEURS[0] });
    return a.ags[0].id;
  }

  /* ---------- jours et heures ---------- */
  const JOUR = /^\d{4}-\d{2}-\d{2}$/, HEURE = /^([01]\d|2[0-3]):[0-5]\d$/, deux = n => String(n).padStart(2, "0");
  const deIso = s => { const [a, m, j] = s.split("-").map(Number); return new Date(a, m - 1, j, 12); };
  const iso = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;
  const vrai = (a, m, j) => { const d = new Date(a, m - 1, j, 12); return d.getFullYear() === a && d.getMonth() === m - 1 && d.getDate() === j ? iso(d) : ""; };
  const auj = () => iso(new Date());
  const plus = (s, n) => { const d = deIso(s); d.setDate(d.getDate() + n); return iso(d); };
  const ecart = (s, t) => Math.round((deIso(t) - deIso(s)) / 864e5);
  const finDe = x => x.d2 || x.d;
  const minutes = h => HEURE.test(h || "") ? +h.slice(0, 2) * 60 + +h.slice(3) : null;
  const deMinutes = m => { m = ((m % 1440) + 1440) % 1440; return deux(Math.floor(m / 60)) + ":" + deux(m % 60); };
  const heure = h => HEURE.test(h || "") ? +h.slice(0, 2) + "h" + (h.slice(3) === "00" ? "" : h.slice(3)) : "";      // « 20h », « 20h30 »
  function litHeure(t) {              // « 20h », « 20:30 », « 2030 », « 8 » (20h n'est pas deviné) → « 20:00 » ; rien si ce n'est pas une heure
    t = nu(t).trim(); if (/^midi$/.test(t)) return "12:00"; if (/^minuit$/.test(t)) return "00:00";
    const m = /^(?:a\s+)?(\d{1,2})\s*(?:h(?:eures?)?|:|\.|,)?\s*(\d{2})?$/.exec(t); if (!m) return "";
    const h = deux(m[1]) + ":" + (m[2] || "00"); return HEURE.test(h) ? h : "";
  }
  const duree = n => !(n > 0) ? "" : n < 60 ? n + " min" : Math.floor(n / 60) + "h" + (n % 60 ? deux(n % 60) : "");
  function litDuree(t) {              // « 50 min », « 1h10 », « 70 » → des minutes
    t = nu(t).replace(/\s+/g, ""); let m = /^(\d{1,2})(?:h|:)(\d{1,2})?(?:min|mn|m)?$/.exec(t); if (m) return +m[1] * 60 + +(m[2] || 0);
    m = /^(\d{1,3})(?:min(?:utes?)?|mn|m|')?$/.exec(t); return m ? +m[1] : 0;
  }
  const rang1 = j => j === 1 ? "1er" : String(j);
  const jourCourt = (s, sansAn) => { const d = deIso(s), an = !sansAn && d.getFullYear() !== new Date().getFullYear(); return `${JOURS[d.getDay()].slice(0, 3)}. ${rang1(d.getDate())} ${MOIS_COURTS[d.getMonth()]}${an ? " " + d.getFullYear() : ""}`; };
  const jourLong = s => { const d = deIso(s); return `${JOURS[d.getDay()]} ${rang1(d.getDate())} ${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
  function libelle(x) {               // comme l'écrivent les pages du site : « 12 mars 2027 à 20h », « 18–19 juillet 2026 », « 28 juin – 21 juillet 2024 »
    const a = deIso(x.d), b = x.d2 ? deIso(x.d2) : a, j = d => rang1(d.getDate()), m = d => MOIS[d.getMonth()], n = d => d.getFullYear();
    return (finDe(x) === x.d ? `${j(a)} ${m(a)} ${n(a)}` : n(a) !== n(b) ? `${j(a)} ${m(a)} ${n(a)} – ${j(b)} ${m(b)} ${n(b)}` : m(a) !== m(b) ? `${j(a)} ${m(a)} – ${j(b)} ${m(b)} ${n(b)}` : `${j(a)}–${j(b)} ${m(b)} ${n(b)}`) + (x.h ? " à " + heure(x.h) : "");
  }
  const jours = x => finDe(x) === x.d ? jourCourt(x.d) : `${jourCourt(x.d, true)} – ${jourCourt(finDe(x))}`;

  /* ---------- une date, avec tout ce que son événement et son lieu en disent ---------- */
  function plat(e, x, a) {
    const l = lieuDe(x.l || e.l, a) || {}, r = resaDe(e, x), h2 = x.h2 || (x.h && e.duree && !x.d2 ? deMinutes(minutes(x.h) + +e.duree) : "");
    const o = { id: x.id, t: e.t || "", d: x.d, h: x.h, d2: x.d2, h2, lieu: l.nom, ville: l.ville, pays: l.pays, adr: l.adr, plan: l.plan, img: e.img, alt: e.alt, txt: e.txt, cat: e.cat, href: e.href, prix: x.prix || e.prix, resa: lienResa(r, e, x), etat: x.etat || "",
      cache: x.cache || e.cache ? 1 : 0, ev: e.id, ag: e.ag, st: e.st, cie: e.cie, duree: e.duree, age: e.age, long: e.long, distrib: e.distrib, cadre: x.cadre, note: x.note };
    for (const k in o) if (o[k] === undefined || o[k] === "" || o[k] === 0) delete o[k];
    o.t = e.t || ""; o.etat = x.etat || "";
    return o;
  }
  function tout() {                   // toutes les dates, brouillons compris, dans l'ordre du temps
    const a = lis(); if (plats) return plats;
    const l = []; a.evs.forEach(e => e.dates.forEach(x => l.push(plat(e, x, a)))); l.sort(trie);
    return plats = l;
  }
  const resaDe = (e, x) => x.resa && x.resa.m && x.resa.m !== (e.resa || {}).m ? x.resa : Object.assign({}, e.resa, x.resa);      // une date qui se réserve autrement que les autres ne garde rien de leur façon
  const lieuLong = x => x.plc || [x.lieu, x.ville, x.cadre].filter(Boolean).join(" – ");
  function phrase(x) {                // une date en une ligne, pour un mail ou un message
    return `${jours(x)}${x.h ? ", " + heure(x.h) : ""} : ${x.t}${x.lieu || x.ville ? ", " + [x.lieu, x.ville].filter(Boolean).join(" (") + (x.lieu && x.ville ? ")" : "") : ""}${x.cadre ? " · " + x.cadre : ""}${x.etat && x.etat !== "gratuit" ? " · " + etatDit(x.etat).toLowerCase() : ""}`;
  }
  const etatDit = e => (ETATS.find(x => x[0] === (e || "")) || ETATS[0])[1];

  /* ---------- réserver ---------- */
  const racine = () => { const f = (typeof fabriqueSite === "function" && fabriqueSite()) || {}; return String(f.adresse || f.provisoire || "").replace(/\/+$/, ""); };      // l'adresse du vrai site, sans barre à la fin
  const mailDe = () => (typeof mailSite === "function" && mailSite()) || "";
  function lienResa(r, e, x) {        // ce qu'on donne au bouton : une adresse, « site » pour une réservation tenue ici, rien s'il n'y a rien à faire
    const m = r && r.m;
    if (m === "site") return "site";
    if (m === "lien") return /^https?:\/\/\S+$/i.test(r.u || "") ? r.u : "";
    if (m === "tel") return r.u ? "tel:" + r.u.replace(/[^\d+]/g, "") : "";
    if (m === "mail") { const a = r.u || mailDe(); return a ? `mailto:${a}?subject=${encodeURIComponent(`Réservation : ${e.t || ""}, ${jourCourt(x.d)}${x.h ? " à " + heure(x.h) : ""}`)}` : ""; }
    return "";
  }
  function bouton(x) {                // le bouton d'une date : { href, attrs (déjà échappés), t (le mot conseillé), off (ne mène nulle part) }, ou rien
    if (!x || (!x.resa && x.etat !== "complet" && x.etat !== "bientot")) return null;
    const ferme = { complet: "Complet", annule: "Annulé", reporte: "Reporté", bientot: "Bientôt" }[x.etat];
    if (ferme) return { href: "", attrs: "", t: ferme, off: true };
    const t = x.etat === "attente" ? "Liste d'attente" : "Réserver";
    if (x.resa === "site") return { href: "#resa-" + x.id, attrs: ` href="#resa-${esc(x.id)}" data-resa="${esc(x.id)}"`, t, off: false };
    return { href: x.resa, attrs: ` href="${esc(x.resa)}"` + (/^https?:/i.test(x.resa) ? ' target="_blank" rel="noopener"' : ""), t, off: false };
  }

  /* ---------- lire ce qu'on tape : « ven 12 mars 20h Des pâtes au seum, Théâtricul, complet » ---------- */
  const ouvre1 = { "œ": "o", "æ": "a", "’": "'", "‘": "'", "–": "-", "—": "-", "‑": "-", "\u00a0": " ", "\u202f": " ", "\u2009": " " };
  const nu = s => String(s == null ? "" : s).replace(/[^\x00-\x7f]/g, c => ouvre1[c] || ouvre1[c.toLowerCase()] || c.normalize("NFD")[0]).toLowerCase();      // sans accents ni majuscules, lettre pour lettre : les places ne bougent pas
  const mots = s => nu(s).replace(/[^a-z0-9]+/g, " ").trim();
  const MO = "(janvier|janv|jan|fevrier|fevr|fev|mars|avril|avr|mai|juin|juillet|juil|aout|septembre|sept|sep|octobre|oct|novembre|nov|decembre|dec)(?![a-z])\\.?";
  const JA = "(?:(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|lun|mar|mer|jeu|ven|sam|dim)\\.?\\s+)?", JP = "(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)";
  const SEP = "\u0001";
  const moisDe = m => ["jan", "fev", "mar", "avr", "mai", "juin", "juil", "aou", "sep", "oct", "nov", "dec"].findIndex(x => m.startsWith(x)) + 1;
  const semaineDe = j => j ? ["dim", "lun", "mar", "mer", "jeu", "ven", "sam"].indexOf(j.slice(0, 3)) : -1;
  function an(a, m, j, sem, ctx) {    // l'année qui manque : celle qui tombe le bon jour de la semaine, sinon la prochaine fois que ce jour arrive
    if (a) { a = +a; return a < 100 ? 2000 + a : a; }
    if (ctx.a) return ctx.a + (ctx.m && m < ctx.m - 6 ? 1 : 0);
    const t = ctx.auj, n = +t.slice(0, 4);
    if (sem >= 0) for (const k of [n, n + 1, n - 1, n + 2, n - 2]) { const d = vrai(k, m, j); if (d && deIso(d).getDay() === sem && (d >= t || k < n)) return k; }
    const d = vrai(n, m, j); return d && d < t ? n + 1 : n;
  }
  function litLigne(texte, ctx) {     // ctx : { auj, a, m, ev, t } ; ce que disaient les lignes d'avant (« Mars 2027 », « Des pâtes au seum »)
    ctx = Object.assign({ auj: auj() }, ctx);
    let s = String(texte == null ? "" : texte).replace(/\s*\r?\n\s*/g, ", ").trim(), n = nu(s);
    const r = { jours: [], heures: [], ev: null, t: "", l: null, lieu: "", ville: "", cadre: "", etat: "", prix: "", recur: "" };
    const ote = (i, l) => { const v = SEP.repeat(l); s = s.slice(0, i) + v + s.slice(i + l); n = n.slice(0, i) + v + n.slice(i + l); };
    const prend = (re, fn) => { for (let m, g = 0; g < 40 && (m = re.exec(n)); g++) { const ok = fn(m); if (ok === false) { re.lastIndex = m.index + 1; if (!re.global) break; continue; } ote(m.index, m[0].length); if (!re.global) break; re.lastIndex = 0; } };
    const jour = (j, m, a, sem) => { const mm = typeof m === "number" ? m : m ? moisDe(m) : ctx.m; return mm ? vrai(an(a, mm, +j, semaineDe(sem), ctx), mm, +j) : ""; };
    /* « tous les vendredis de mars », « tous les mardis du 5 mars au 30 avril », « tous les mardis jusqu'au 30 avril » */
    prend(new RegExp(`(?:tous les|chaque) ${JP}s?\\s*(?:(?:de|en|d')\\s*${MO}(?:\\s*(\\d{4}))?|(?:(?:du|des le|a partir du)\\s+${JA}(\\d{1,2})(?:er)?\\s*(?:${MO})?\\s*(\\d{4})?\\s*)?(?:jusqu'au|au)\\s+${JA}(\\d{1,2})(?:er)?\\s*${MO}\\s*(\\d{4})?)`), m => {
      const sem = semaineDe(m[1]); let de, a;
      if (m[2]) { de = jour(1, m[2], m[3]); if (!de) return false; if (!m[3] && !ctx.a && plus(de, 31) < ctx.auj) de = jour(1, m[2], +de.slice(0, 4) + 1); a = iso(new Date(+de.slice(0, 4), +de.slice(5, 7), 0, 12)); }
      else { a = jour(m[9], m[10], m[11], m[8]); if (!a) return false; de = m[5] ? vrai(+(m[7] || a.slice(0, 4)), m[6] ? moisDe(m[6]) : +a.slice(5, 7), +m[5]) : ctx.auj; }
      if (!de || de > a) return false;
      for (let d = de; d <= a && r.jours.length < 200; d = plus(d, 1)) if (deIso(d).getDay() === sem) r.jours.push({ d });
      r.recur = m[1]; return r.jours.length > 0;
    });
    if (!r.recur) {
      prend(/\b(\d{4})-(\d{2})-(\d{2})\b(?:\s*(?:-|a|au|\/)\s*(\d{4})-(\d{2})-(\d{2})\b)?/g, m => { const d = vrai(+m[1], +m[2], +m[3]), d2 = m[4] && vrai(+m[4], +m[5], +m[6]); if (!d) return false; r.jours.push(d2 && d2 > d ? { d, d2 } : { d }); });
      prend(new RegExp(`(?:\\b(?:du|des le|le)\\s+)?${JA}\\b(\\d{1,2})(?:er)?\\s*(?:${MO}\\s*(\\d{4})?)?\\s*(?:-|\\bau\\b|\\ba\\b)\\s*${JA}(\\d{1,2})(?:er)?\\s*${MO}\\s*(\\d{4})?`, "g"), m => {
        const fin = jour(m[6], m[7], m[8] || m[4] && (m[3] && moisDe(m[3]) > moisDe(m[7]) ? +m[4] + 1 : m[4]), m[5]); if (!fin) return false;
        const mm = m[3] ? moisDe(m[3]) : +fin.slice(5, 7), a = m[4] ? +m[4] : +fin.slice(0, 4) - (mm > +fin.slice(5, 7) ? 1 : 0), d = vrai(a, mm, +m[2]);
        if (!d || d > fin) return false; r.jours.push(d === fin ? { d } : { d, d2: fin });
      });
      prend(new RegExp(`(?:\\b(?:les?|du)\\s+)?${JA}\\b(\\d{1,2})(?:er)?((?:\\s*(?:,|et|&|\\+)\\s*(?:les?\\s+)?${JA}\\d{1,2}(?:er)?)*)\\s*${MO}(?:\\s*(\\d{4})(?!\\s*h))?`, "g"), m => {
        const l = [[m[2], m[1]]]; (m[3] || "").replace(new RegExp(JA + "(\\d{1,2})(?:er)?", "g"), (t, sem, j) => { l.push([j, sem]); return t; });
        const d = l.map(x => jour(x[0], m[5], m[6], x[1])); if (d.some(x => !x)) return false; d.forEach(x => r.jours.push({ d: x }));
      });
      prend(new RegExp(`(?:\\b(?:le|du)\\s+)?${JA}\\b(\\d{1,2})([./])(\\d{1,2})(?:\\3(\\d{4}|\\d{2}))?(?:\\s*(?:-|\\bau\\b|\\ba\\b)\\s*(\\d{1,2})\\3(\\d{1,2})(?:\\3(\\d{4}|\\d{2}))?)?(?![\\d%])(?!\\s*(?:chf|fr\\b|frs|€|eur))`, "g"), m => {
        if (+m[4] < 1 || +m[4] > 12) return false; const d = jour(m[2], +m[4], m[5], m[1]); if (!d) return false;
        const f = m[6] && +m[7] >= 1 && +m[7] <= 12 ? vrai(m[8] ? +m[8] < 100 ? 2000 + +m[8] : +m[8] : +d.slice(0, 4) + (+m[7] < +m[4] ? 1 : 0), +m[7], +m[6]) : ""; r.jours.push(f > d ? { d, d2: f } : { d });
      });
      if (!r.jours.length) prend(/(?:^|[\s,;])(aujourd'hui|ce soir|apres-demain|demain)(?![a-z])/, m => { r.jours.push({ d: m[1] === "demain" ? plus(ctx.auj, 1) : m[1] === "apres-demain" ? plus(ctx.auj, 2) : ctx.auj }); });
      if (!r.jours.length && ctx.m) prend(new RegExp(`^[\\s\u0001]*(?:le\\s+)?${JA}(\\d{1,2})(?:er)?(?:\\s*(?:-|au)\\s*(\\d{1,2})(?:er)?)?(?!\\s*h(?![a-z]))(?!:\\d)(?=[\\s,;.|\\t:\u0001-]|$)`), m => { const d = jour(m[2], ctx.m, ctx.a, m[1]), f = m[3] && jour(m[3], ctx.m, ctx.a); if (!d) return false; r.jours.push(f > d ? { d, d2: f } : { d }); });
      if (!r.jours.length) prend(new RegExp(`(?:^|[\\s,;])(?:ce\\s+|le\\s+)?${JP}(\\s+prochain)?(?![a-z])`), m => { const s0 = deIso(ctx.auj).getDay(), k = semaineDe(m[1]); r.jours.push({ d: plus(ctx.auj, ((k - s0 + 7) % 7 || 7) + (m[2] && (k - s0 + 7) % 7 && (k - s0 + 7) % 7 < 3 ? 7 : 0)) }); });
    }
    /* les heures : « 20h », « de 14h à 16h », « 14h et 20h » */
    prend(/(?:\bde\s+)?\b(\d{1,2})(?:\s*h(?:eures?)?\s*(\d{2})?|:(\d{2}))?\s*(?:-|\ba\b|\bjusqu'a\b)\s*(\d{1,2})(?:\s*h(?:eures?)?(?![a-z])\s*(\d{2})?|:(\d{2}))(?!\d)/g, m => { const h = litHeure(m[1] + "h" + (m[2] || m[3] || "")), f = litHeure(m[4] + "h" + (m[5] || m[6] || "")); if (!h || !f) return false; r.heures.push({ h, h2: f }); });
    prend(/(?:\b(?:a|des)\s+)?\b(\d{1,2})(?:\s*h(?:eures?)?(?![a-z])\s*(\d{2}(?!\d))?|:(\d{2})(?!\d))(?:\s*(?:et|&|\+|\/)(?=\s*\d{1,2}\s*(?:h|:)))?/g, m => { const h = litHeure(m[1] + "h" + (m[2] || m[3] || "")); if (!h) return false; r.heures.push({ h }); });
    if (!r.heures.length) prend(/\b(?:a\s+)?midi\b/, () => { r.heures.push({ h: "12:00" }); });
    /* le prix, l'état */
    prend(/(?:\b\d+(?:[.,]\d{1,2})?\s*[\/-]\s*)*\b\d+(?:[.,]\d{1,2})?\s*(?:chf\b|frs?\b\.?|francs?\b|€|euros?\b|eur\b|\.-)|\bchf\s*\d+(?:[.,]\d{1,2})?(?:\s*\/\s*\d+(?:[.,]\d{1,2})?)*|\b(?:prix|tarif) libre\b|\b(?:au )?chapeau\b|\blibre participation\b/, m => { r.prix = s.slice(m.index, m.index + m[0].length).trim(); });
    [["attente", /\bliste d'attente\b/], ["dernieres", /\bdernieres places\b/], ["complet", /\bcomplet(?:e|s|es)?\b/], ["annule", /\bannule(?:e|s|es)?\b/], ["reporte", /\breporte(?:e|s|es)?\b/], ["gratuit", /\b(?:entree libre|gratuit(?:e|s|es)?)\b/]].forEach(([k, re]) => prend(re, () => { if (!r.etat) r.etat = k; }));
    /* ce qui reste : un événement et un lieu déjà connus d'abord, le reste dans l'ordre où on l'écrit */
    const a = lis(), entier = (nom) => { const q = mots(nom); if (q.length < 3) return -1; const t = " " + n.replace(/[^a-z0-9]/g, " ") + " "; const re = new RegExp("(^| )" + q.split(" ").join(" +") + "(?= |$)"); const m = re.exec(t); return m ? [m.index + m[1].length - 1, m[0].length - m[1].length] : -1; };
    const connu = (liste, nomDe) => { let b = null; liste.forEach(x => { const p = entier(nomDe(x)); if (p !== -1 && (!b || p[1] > b.p[1])) b = { x, p }; }); if (b) ote(Math.max(0, b.p[0]), b.p[1]); return b && b.x; };
    r.ev = connu(a.evs, e => e.t || ""); r.l = connu(a.lieux, l => l.nom || "");
    const bouts = () => { const l = [], re = /[\u0001,;|\t•·]+|\s-\s|\s@\s?/; let t = s, k = nu(s); for (;;) { const m = re.exec(k); const x = m ? t.slice(0, m.index) : t; l.push(x); if (!m) break; t = t.slice(m.index + m[0].length); k = k.slice(m.index + m[0].length); } return l; };
    let b = bouts().map((x, i) => { x = x.replace(/^[\s:.\-–—]+|[\s:\-–—(]+$/g, "").replace(/\s+(?:à|au|aux|le|la|les|de|du|en|et|dès)$/i, ""); return i || r.ev ? x.replace(/^(?:à|au|aux|chez|dans|en|et)\s+/i, "") : x; }).filter(x => /[\p{L}\d]/u.test(x) && !/^(?:à|au|aux|le|la|les|de|du|en|et|dès|l'|d')$/i.test(x));
    const vers = (liste, nomDe, t) => { const q = mots(t); if (q.length < 3) return null; let m = null, v = 0; liste.forEach(x => { const y = mots(nomDe(x)); if (!y) return; const p = y.startsWith(q) ? 3 : (" " + y).includes(" " + q) ? 2 : q.split(" ").every(w => (" " + y).includes(" " + w)) ? 1 : 0; if (p > v) { v = p; m = x; } }); return m; };
    if (!r.ev && !ctx.ev && !ctx.t && b.length) {
      r.ev = vers(a.evs, e => e.t, b[0]);
      if (r.ev) b.shift();
      else if (r.l || b.length > 1) r.t = b.shift();
      else {                          // « Atelier cirque à Chêne-Bourg » : le lieu se reconnaît à sa majuscule
        const m = /^(.*\S)\s+(?:à|au|aux|chez)\s+(\p{Lu}.*)$/u.exec(b[0]);
        if (m) { r.t = m[1]; b = [m[2]]; } else r.t = b.shift();
      }
    }
    if (!r.l && b.length) { r.l = vers(a.lieux, l => l.nom, b[0]); if (r.l) b.shift(); else r.lieu = b.shift(); }
    if (r.l) { const su = " " + mots([r.l.nom, r.l.adr, r.l.ville, r.l.pays].filter(Boolean).join(" ")) + " "; b = b.filter(x => !mots(x).split(" ").every(w => su.includes(" " + w + " "))); }      // ce que le carnet dit déjà de ce lieu
    if (!r.l && b.length) { const m = b.findIndex(x => /\((?:[A-Z]{2}|France|Suisse|Belgique|Italie|Allemagne|Espagne)\)\s*$/.test(x)); r.ville = b.splice(m >= 0 ? m : 0, 1)[0]; }
    r.cadre = b.join(", ");
    return r;
  }
  function litTexte(texte) {          // plusieurs lignes : chacune une date (ou plusieurs) ; « Mars 2027 » et un titre seul valent pour les lignes qui suivent
    const ctx = { auj: auj() }, rend = [], lignes = String(texte || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const tab = litTableau(lignes); if (tab) return tab;
    lignes.forEach(l => {
      const n = nu(l).replace(/^[#*\-\s]+|[\s:.*]+$/g, "");
      let m = new RegExp(`^${MO}(?:\\s*(\\d{4}))?$`).exec(n); if (m) { ctx.m = moisDe(m[1]); if (m[2]) ctx.a = +m[2]; else if (!ctx.a) { ctx.a = an("", ctx.m, 28, -1, { auj: ctx.auj }); } return; }
      m = /^(?:saison\s+)?((?:19|20)\d{2})$/.exec(n); if (m) { ctx.a = +m[1]; ctx.m = 0; return; }
      const r = litLigne(l, ctx);
      if (!r.jours.length) { if (r.ev) { ctx.ev = r.ev.id; ctx.t = ""; } else { ctx.ev = null; ctx.t = l.replace(/^[#*\-\s]+|[\s:*]+$/g, ""); } rend.push({ texte: l, titre: true }); return; }
      if (!r.ev && !r.t) { if (ctx.ev) r.ev = evDe(ctx.ev); else r.t = ctx.t || ""; }
      rend.push(...etale(r).map(x => Object.assign(x, { texte: l })));
    });
    const aussi = rend.map((x, i) => x.titre && (i + 1 >= rend.length || rend[i + 1].titre) ? Object.assign(x, { rate: true }) : x);      // un titre que rien ne suit : une ligne qu'on n'a pas comprise
    return aussi.filter(x => !x.titre || x.rate);
  }
  function etale(r) {                 // ce qu'une ligne a dit, une proposition par date : { d, d2, h, h2, ev, t, l, lieu, ville, cadre, etat, prix }
    const hs = r.heures.length ? r.heures : [{}], rend = [];
    r.jours.forEach(j => hs.forEach(h => rend.push(Object.assign({}, j, h, { ev: r.ev ? r.ev.id : "", t: r.ev ? r.ev.t : r.t, l: r.l ? r.l.id : "", lieu: r.l ? r.l.nom : r.lieu, ville: r.l ? r.l.ville : r.ville, cadre: r.cadre, etat: r.etat, prix: r.prix }))));
    return rend;
  }

  /* ---------- un tableau collé ou un fichier .csv ---------- */
  const COLONNES = [["d", /^(date|jour|debut|start( date)?|date de debut|when)$/], ["d2", /^(fin|date de fin|jusqu'?au|end( date)?)$/], ["h", /^(heure|horaires?|heure de debut|start time|time)$/], ["h2", /^(heure de fin|end time)$/], ["t", /^(titre|spectacle|evenement|nom|intitule|subject|summary|title|quoi)$/],
    ["lieu", /^(lieu|salle|theatre|location|ou|venue)$/], ["ville", /^(ville|commune|city)$/], ["adr", /^(adresse|address|rue)$/], ["pays", /^(pays|country)$/], ["cadre", /^(cadre|festival|dans le cadre de|contexte)$/], ["prix", /^(prix|tarifs?|price)$/], ["u", /^(lien|billetterie|reservations?|url|link|site)$/], ["note", /^(notes?|remarques?|infos?|commentaires?)$/], ["txt", /^(texte|description|resume)$/], ["etat", /^(etat|statut|status)$/]];
  function decoupe(l, sep) {          // une ligne de tableau, guillemets compris
    const r = []; let v = "", q = false;
    for (let i = 0; i < l.length; i++) { const c = l[i]; if (q) { if (c === '"') { if (l[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; } else if (c === '"' && !v) q = true; else if (c === sep) { r.push(v); v = ""; } else v += c; }
    return r.concat(v).map(x => x.trim());
  }
  function litTableau(lignes) {       // rend les propositions si la première ligne nomme ses colonnes, rien sinon
    if (lignes.length < 2) return null;
    const sep = ["\t", ";", ","].map(x => [x, decoupe(lignes[0], x).length]).sort((x, y) => y[1] - x[1])[0]; if (sep[1] < 2) return null;
    const cols = decoupe(lignes[0], sep[0]).map(c => { const q = mots(c).replace(/ s$/, ""); const k = COLONNES.find(x => x[1].test(q)); return k ? k[0] : ""; });
    if (!cols.includes("d") || cols.filter(Boolean).length < 2) return null;
    const rend = [];
    lignes.slice(1).forEach(l => {
      const c = decoupe(l, sep[0]), o = {}; cols.forEach((k, i) => { if (k && c[i]) o[k] = o[k] ? o[k] + " " + c[i] : c[i]; });
      if (!o.d && !o.t) return;
      const q = litLigne([o.d, o.h].filter(Boolean).join(" ")), f = o.d2 && litLigne(o.d2).jours[0], h2 = o.h2 && litHeure(o.h2), ev = lis().evs.find(e => mots(e.t) === mots(o.t)), lx = o.lieu && lis().lieux.find(x => mots(x.nom) === mots(o.lieu));
      if (!q.jours.length) { rend.push({ texte: l, titre: true, rate: true }); return; }
      const e = o.etat && litLigne(o.etat).etat;
      etale(Object.assign(q, { ev: null, t: "", l: null, lieu: "", ville: "", cadre: "" })).forEach(x => rend.push(Object.assign(x, { texte: l, ev: ev ? ev.id : "", t: ev ? ev.t : o.t || "", l: lx ? lx.id : "", lieu: o.lieu || "", ville: o.ville || "", adr: o.adr, pays: o.pays, cadre: o.cadre || "", prix: o.prix || "", u: /^https?:/i.test(o.u || "") ? o.u : "", note: o.note, txt: o.txt, etat: e || "" }, f && f.d > x.d ? { d2: f.d } : {}, h2 ? { h2 } : {})));
    });
    return rend;
  }

  /* ---------- les fichiers .ics (Google Agenda, Calendrier d'Apple, Outlook…) ---------- */
  function dansFuseau(d, tz) {        // un instant, dit à l'heure du fuseau
    try { const p = {}; new Intl.DateTimeFormat("en-GB", { timeZone: tz || undefined, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).forEach(x => { p[x.type] = x.value; }); return [`${p.year}-${p.month}-${p.day}`, `${p.hour}:${p.minute}`]; }
    catch (e) { return [iso(d), deux(d.getHours()) + ":" + deux(d.getMinutes())]; }
  }
  function litIcs(t) {
    const tz = lis().tz || fuseau(), rend = [], l = String(t || "").replace(/\r\n?/g, "\n").replace(/\n[ \t]/g, "").split("\n");
    const texte = v => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1").trim();
    const quand = (v, p) => { const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})\d{0,2}(Z)?)?$/.exec(v.trim()); if (!m) return null; if (!m[4]) return [vrai(+m[1], +m[2], +m[3]), ""]; return m[6] ? dansFuseau(new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +m[4], +m[5])), tz) : [vrai(+m[1], +m[2], +m[3]), m[4] + ":" + m[5]]; };
    let e = null, dedans = "";
    l.forEach(x => {
      let m = /^BEGIN:(\w+)/i.exec(x); if (m) { const k = m[1].toUpperCase(); if (k === "VEVENT") { e = { sauf: [] }; dedans = ""; } else if (e) dedans = k; return; }
      m = /^END:(\w+)/i.exec(x); if (m) { if (m[1].toUpperCase() === "VEVENT" && e) { if (e.de && e.de[0]) rend.push(e); e = null; } dedans = ""; return; }
      if (!e || dedans) return;
      const i = (() => { let q = false; for (let j = 0; j < x.length; j++) { if (x[j] === '"') q = !q; else if (x[j] === ":" && !q) return j; } return -1; })(); if (i < 0) return;
      const k = x.slice(0, i).split(";")[0].toUpperCase(), v = x.slice(i + 1);
      if (k === "SUMMARY") e.t = texte(v); else if (k === "LOCATION") e.lieu = texte(v); else if (k === "DESCRIPTION") e.txt = texte(v.replace(/<br\s*\/?>/gi, "\\n").replace(/<[^>]+>/g, "")); else if (k === "URL") e.u = v.trim(); else if (k === "CATEGORIES") e.cat = texte(v).split(",")[0];
      else if (k === "DTSTART") e.de = quand(v); else if (k === "DTEND") e.a = quand(v); else if (k === "DURATION") e.du = v; else if (k === "RRULE") e.regle = v; else if (k === "EXDATE") v.split(",").forEach(y => { const q = quand(y); if (q) e.sauf.push(q[0]); }); else if (k === "STATUS") e.annule = /CANCELLED/i.test(v); else if (k === "RECURRENCE-ID") e.deja = quand(v);
    });
    const faits = [], autres = rend.filter(x => x.deja);
    rend.forEach(x => {
      const [d, h] = x.de, jourEntier = !h; let d2 = "", h2 = "";
      if (x.a) { if (jourEntier) { const f = plus(x.a[0], -1); if (f > d) d2 = f; } else { h2 = x.a[1]; if (x.a[0] > d && !(x.a[0] === plus(d, 1) && h2 <= "06:00")) d2 = x.a[0]; } }
      else if (x.du && h) { const m = /P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/.exec(x.du); if (m) h2 = deMinutes(minutes(h) + (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0)); }
      if (h2 === h) h2 = "";
      const [lieu, ...suite] = (x.lieu || "").split(/\s*[,\n]\s*/).filter(Boolean), seul = suite.length && suite.length < 3 && !/\d/.test(suite.join("")) && (suite.length < 2 || /^(suisse|france|belgique|italie|allemagne|espagne|luxembourg|switzerland|schweiz)$/i.test(suite[1])), adr = seul ? "" : suite.join(", "),      // « Théâtricul, Chêne-Bourg » : une salle et sa ville, sans adresse
        base = { h, h2, t: x.t || "Sans titre", lieu: lieu || "", adr, ville: seul ? suite[0] : villeDe(adr), txt: x.txt || "", u: /^https?:/i.test(x.u || "") ? x.u : "", cat: x.cat || "", etat: x.annule ? "annule" : "" };
      const ev = lis().evs.find(y => mots(y.t) === mots(base.t)), lx = base.lieu && lis().lieux.find(y => mots(y.nom) === mots(base.lieu)); base.ev = ev ? ev.id : ""; base.l = lx ? lx.id : "";
      const jourz = x.regle && !x.deja ? suitRegle(d, x.regle).filter(y => !x.sauf.includes(y) && !autres.some(z => z !== x && z.t === x.t && z.deja[0] === y)) : [d];
      jourz.forEach(y => faits.push(Object.assign({ d: y }, d2 ? { d2: plus(y, ecart(d, d2)) } : {}, base)));
    });
    return faits.sort(trie);
  }
  const villeDe = adr => { const m = /(?:^|,\s*)(?:[A-Z]{1,2}-)?\d{4,5}\s+([^,]+)/.exec(adr || ""); return m ? m[1].trim() : ""; };
  function suitRegle(d, regle) {      // une répétition (RRULE) : les jours où elle tombe, trois ans au plus
    const o = {}; regle.split(";").forEach(x => { const [k, v] = x.split("="); o[(k || "").toUpperCase()] = v || ""; });
    const pas = Math.max(1, +o.INTERVAL || 1), n = Math.min(400, +o.COUNT || 400), u = /^(\d{4})(\d{2})(\d{2})/.exec(o.UNTIL || ""), fin = u ? `${u[1]}-${u[2]}-${u[3]}` : plus(d, 1096), SEM = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
    const jz = (o.BYDAY || "").split(",").filter(Boolean).map(x => ({ n: parseInt(x) || 0, j: SEM.indexOf(x.slice(-2)) })).filter(x => x.j >= 0);
    return repete({ de: d, a: fin, n, pas, chaque: { DAILY: "jour", WEEKLY: "semaine", MONTHLY: "mois", YEARLY: "an" }[(o.FREQ || "").toUpperCase()] || "jour", jours: jz.map(x => x.j), rang: jz.length && jz[0].n || 0, quantieme: +o.BYMONTHDAY || 0 });
  }
  function repete(o) {                // { de, a, n, pas, chaque: jour | semaine | mois | an, jours: [0..6], rang (le 2e mardi : 2 ; le dernier : -1) } → des jours
    const r = [], max = Math.min(400, o.n || 400), fin = o.a || plus(o.de, 1096), pas = o.pas || 1, met = d => { if (d >= o.de && d <= fin && r.length < max && !r.includes(d)) r.push(d); };
    if (o.chaque === "jour") for (let d = o.de; d <= fin && r.length < max; d = plus(d, pas)) { if (!(o.jours || []).length || o.jours.includes(deIso(d).getDay())) met(d); }
    else if (o.chaque === "semaine") {
      const js = (o.jours || []).length ? o.jours : [deIso(o.de).getDay()], lundi = plus(o.de, -((deIso(o.de).getDay() + 6) % 7));
      for (let s = lundi; s <= fin && r.length < max; s = plus(s, 7 * pas)) js.map(j => plus(s, (j + 6) % 7)).sort().forEach(met);
    } else {
      const d0 = deIso(o.de), par = o.chaque === "an" ? 12 * pas : pas, q = o.quantieme || d0.getDate();
      for (let i = 0; i < 400 && r.length < max; i++) {
        const p = new Date(d0.getFullYear(), d0.getMonth() + i * par, 1, 12), a = p.getFullYear(), m = p.getMonth() + 1; if (iso(p) > fin) break;
        if (o.rang) { const j = (o.jours || [])[0] != null ? o.jours[0] : d0.getDay(), der = new Date(a, m, 0, 12).getDate(), l = []; for (let k = 1; k <= der; k++) if (new Date(a, m - 1, k, 12).getDay() === j) l.push(k); const k = o.rang > 0 ? l[o.rang - 1] : l[l.length + o.rang]; if (k) met(vrai(a, m, k)); }
        else met(vrai(a, m, q) || "");
      }
    }
    return r.filter(Boolean);
  }
  const CET = /^(Europe\/(Zurich|Paris|Brussels|Berlin|Rome|Madrid|Amsterdam|Vienna|Luxembourg|Monaco|Prague|Copenhagen|Stockholm|Oslo|Warsaw|Budapest|Ljubljana|Zagreb|Belgrade|Malta|Andorra|Vaduz|San_Marino|Vatican))$/;
  function ics(liste, nom) {          // un fichier d'agenda, pour Google, Apple, Outlook
    const tz = lis().tz || fuseau() || "Europe/Zurich", z = s => String(s).replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1"), sur = new Date().toISOString().replace(/[-:]|\.\d+/g, "");
    const pli = l => { const o = []; let b = 0, c = ""; for (const x of l) { const n = new TextEncoder().encode(x).length; if (b + n > 73) { o.push(c); c = " "; b = 1; } c += x; b += n; } return o.concat(c).join("\r\n"); };
    const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Origami Atelier//Agenda//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:" + z(nom || "Agenda"), "X-WR-TIMEZONE:" + tz];
    if (CET.test(tz)) L.push("BEGIN:VTIMEZONE", "TZID:" + tz, "BEGIN:DAYLIGHT", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0200", "TZNAME:CEST", "DTSTART:19700329T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU", "END:DAYLIGHT", "BEGIN:STANDARD", "TZOFFSETFROM:+0200", "TZOFFSETTO:+0100", "TZNAME:CET", "DTSTART:19701025T030000", "RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU", "END:STANDARD", "END:VTIMEZONE");
    liste.forEach(x => {
      const j = s => s.replace(/-/g, ""), f = x.h2 && x.h ? [x.d2 || (x.h2 <= x.h ? plus(x.d, 1) : x.d), x.h2] : null, site_ = racine();
      L.push("BEGIN:VEVENT", "UID:" + x.id + "@origami-atelier", "DTSTAMP:" + sur, x.h ? `DTSTART;TZID=${tz}:${j(x.d)}T${x.h.replace(":", "")}00` : "DTSTART;VALUE=DATE:" + j(x.d));
      if (f) L.push(`DTEND;TZID=${tz}:${j(f[0])}T${f[1].replace(":", "")}00`); else if (!x.h) L.push("DTEND;VALUE=DATE:" + j(plus(finDe(x), 1))); else if (x.d2) L.push(`DTEND;TZID=${tz}:${j(x.d2)}T235900`);
      L.push("SUMMARY:" + z((x.etat === "annule" ? "Annulé : " : x.etat === "reporte" ? "Reporté : " : "") + x.t));
      const ou = [x.lieu, x.adr, x.adr && x.ville && mots(x.adr).includes(mots(x.ville)) ? "" : x.ville, x.pays].filter(Boolean).join(", "), d = [x.st, x.cadre, x.txt, x.note, x.prix].filter(Boolean).join("\n"); if (ou) L.push("LOCATION:" + z(ou)); if (d) L.push("DESCRIPTION:" + z(d));
      if (/^https?:/.test(x.href || "")) L.push("URL:" + x.href); else if (site_ && /^[a-z0-9][a-z0-9-]*\.html$/.test(x.href || "")) L.push("URL:" + site_ + "/" + (x.href === "index.html" ? "" : fabriqueSite().court ? x.href.slice(0, -5) : x.href));
      if (x.cat) L.push("CATEGORIES:" + z(x.cat)); if (x.etat === "annule") L.push("STATUS:CANCELLED");
      L.push("END:VEVENT");
    });
    return L.concat("END:VCALENDAR").map(pli).join("\r\n") + "\r\n";
  }
  function csv(liste) {               // pour un tableur : les accents tiennent (BOM), le point-virgule sépare
    const q = v => { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[";\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return "\ufeff" + [["Date", "Jusqu'au", "Heure", "Fin", "Titre", "Lieu", "Adresse", "Ville", "Pays", "Cadre", "État", "Prix", "Lien", "Note", "Brouillon"]].concat(liste.map(x => [x.d.split("-").reverse().join("."), x.d2 ? x.d2.split("-").reverse().join(".") : "", x.h || "", x.h2 || "", x.t, x.lieu, x.adr, x.ville, x.pays, x.cadre, x.etat ? etatDit(x.etat) : "", x.prix, x.resa === "site" ? "" : x.resa, x.note, x.cache ? "oui" : ""])).map(l => l.map(q).join(";")).join("\r\n") + "\r\n";
  }

  /* ---------- ajouter des propositions à l'agenda ---------- */
  function lieuNeuf(a, o) {           // le lieu de ce nom, ou un nouveau dans le carnet
    const nom = String(o.lieu || "").trim(), ville = String(o.ville || "").trim(); if (!nom && !ville) return "";
    const x = a.lieux.find(l => mots(l.nom) === mots(nom) && (!ville || !l.ville || mots(l.ville) === mots(ville)));
    if (x) { ["ville", "adr", "pays"].forEach(k => { if (!x[k] && o[k]) x[k] = o[k]; }); return x.id; }
    const n = { id: neufId("l", a), nom, ville, adr: o.adr || "", pays: o.pays || "" }; a.lieux.push(n); return n.id;
  }
  function ajoute(props, ag) {        // pose des propositions (litLigne, litTexte, litIcs…) ; rend les numéros des dates faites
    const faites = [];
    const ok = change(a => {
      const office = ag && agDe(ag, a) ? ag : agendaOffice(a);
      props.forEach(p => {
        let e = (p.ev && evDe(p.ev, a)) || (p.t && a.evs.find(x => mots(x.t) === mots(p.t)));
        if (!e) { e = { id: neufId("e", a), ag: office, t: (p.t || "").trim() || "Sans titre", dates: [] }; ["txt", "cat", "prix", "img", "alt", "st", "cie", "duree", "age", "href", "slug", "cache"].forEach(k => { if (p[k]) e[k] = p[k]; }); a.evs.push(e); }
        const l = p.l && lieuDe(p.l, a) ? p.l : lieuNeuf(a, p), x = { id: neufId("d", a), d: p.d, d2: p.d2, h: p.h, h2: p.h2, l: l && l !== e.l ? l : "", cadre: p.cadre, note: p.note, etat: p.etat, lab: p.lab, plc: p.plc };
        if (x.h2 && e.duree && x.h && !x.d2 && minutes(x.h2) === (minutes(x.h) + +e.duree) % 1440) x.h2 = "";
        if (p.prix && p.prix !== e.prix) x.prix = p.prix; if (p.u) x.resa = { m: "lien", u: p.u };
        if (p.brut && (lieuLong(plat(e, x, a)) || PARTOUT) !== p.brut) x.plc = p.brut;      // le lieu tel que le gabarit l'écrit, quand on ne le retrouverait pas mot pour mot
        e.dates.push(x); faites.push(x.id);
      });
      return props.length > 0;
    });
    return ok ? faites : [];
  }
  const deja = p => tout().some(x => x.d === p.d && (x.h || "") === (p.h || "") && (p.ev ? x.ev === p.ev : mots(x.t) === mots(p.t)));      // cette date y est déjà

  /* ---------- les dates que le gabarit du site écrit dans ses pages ---------- */
  const PARTOUT = "Lieu à confirmer";
  const spectacles = () => (typeof fabriqueSite === "function" && fabriqueSite().spectacles) || [];
  const PAYS = /\s*\((?:[A-Z]{2}|France|Suisse|Belgique|Italie|Allemagne|Espagne|Argentine|[A-ZÀ-Ý][\p{L} ]+)\)\s*$/u, CADRE = /^(sortie de résidence|première|avant-première|dernière|festival|fête|carnaval|vogue|gala|jeudi|bâtie|août|pollen|étape)/i;
  function litLieu(t) {               // « Place de la Côte-d'Or – Anières (GE) – Première » → lieu, ville, cadre
    if (/^lieu à confirmer$/i.test(t.trim())) return {};
    const p = t.split(/\s+[–—-]\s+/).map(x => x.trim()).filter(Boolean), r = { lieu: "", ville: "", cadre: "" };
    if (p.length === 1) { const m = PAYS.exec(p[0]); if (m && !/\d/.test(p[0]) && p[0].split(" ").length < 3) r.ville = p[0]; else r.lieu = p[0]; }
    else if (p.length === 2) { if (CADRE.test(p[0]) && !/^festival/i.test(p[0])) { r.cadre = p[0]; r.lieu = p[1]; } else if (PAYS.test(p[0])) { r.ville = p[0]; r.cadre = p[1]; } else if (CADRE.test(p[1]) || !PAYS.test(p[1])) { r.lieu = p[0]; r.cadre = p[1]; } else { r.lieu = p[0]; r.ville = p[1]; } }
    else { r.lieu = p[0]; r.ville = p[1]; r.cadre = p.slice(2).join(" – "); }
    return r;
  }
  function duSite() {                 // les dates écrites par le gabarit, comme des propositions ; celles qu'il dit autrement gardent leur libellé
    const l = [];
    spectacles().forEach(s => (s.dates || []).forEach(([d, lab, plc]) => {
      const x = litLigne(lab, { auj: d }), j = x.jours[0] || {}, p = Object.assign({ d, d2: j.d === d && j.d2 ? j.d2 : "", h: (x.heures[0] || {}).h || "", t: s.t, slug: s.slug, href: s.slug + ".html", txt: s.txt, cat: s.cat, duree: litDuree(s.duree || ""), age: s.age, img: s.img, alt: s.t, st: s.st, brut: plc }, litLieu(plc));
      if (libelle(p) !== lab) p.lab = lab;
      l.push(p);
    }));
    return l;
  }
  function reprendSite() {            // l'agenda prend ces dates, et les pages du gabarit suivront désormais l'agenda
    const l = duSite(), deja_ = new Set(lis().evs.map(e => e.slug).filter(Boolean)), rend = ajoute(l.filter(p => !deja_.has(p.slug)).map(p => Object.assign(p, { ev: (lis().evs.find(e => e.slug === p.slug) || {}).id })));
    change(a => {                     // un spectacle sans date y entre aussi : il attend la première
      spectacles().forEach(s => { if (!a.evs.some(e => e.slug === s.slug)) a.evs.push({ id: neufId("e", a), ag: agendaOffice(a), t: s.t, slug: s.slug, href: s.slug + ".html", txt: s.txt, cat: s.cat, duree: litDuree(s.duree || ""), age: s.age, img: s.img, alt: s.t, dates: [] }); });
      a.gab = a.gab || {};
    }, fond);
    if (rend.length && pile.length > 1) pile.pop();      // tout cela ne fait qu'un pas dans « Annuler »
    return rend;
  }
  function gabarit(a) {               // ce que mep.py écrira dans les pages du gabarit : { spectacle: [[jour, libellé, lieu], …] }, les plus récentes d'abord
    const r = {};
    a.evs.forEach(e => { if (!e.slug) return; r[e.slug] = e.cache ? [] : e.dates.filter(x => !x.cache).map(x => { const p = plat(e, x, a), m = { annule: " (annulé)", reporte: " (reporté)", complet: " (complet)" }[x.etat] || ""; return [x.d, (x.lab || libelle(x)) + m, x.plc || lieuLong(p) || PARTOUT]; }).reverse(); });
    return r;
  }

  /* ---------- les pages où l'agenda se montre ---------- */
  const branche = x => x && (x.data || {}).source === "site";      // un objet ajouté qui montre l'agenda du site
  function prevois() { clearTimeout(minuteur); minuteur = setTimeout(refaitPages, 250); }
  function refaitPages() {            // les pages qui le montrent sont retraduites, même fermées ; appelé aussi juste avant d'enregistrer (avantSortie)
    if (!minuteur) return; clearTimeout(minuteur); minuteur = 0;
    if (jadis || !site) return;
    Object.keys(store.pages).forEach(k => {
      const e = store.pages[k]; if (k === CLE_AGD || k === cle() || k === clePartout() || !e || !(e.aj || []).some(branche)) return;
      e.out = sortie(k, e); marque(k);
    });
    if (doc && P && (P.aj || []).some(branche)) { rendu(); range(); if (sel && estAjout(sel) && branche(ajoutDe(sel))) peint(); }
  }
  const montre = () => Object.keys(store.pages).filter(k => k !== CLE_AGD && ((store.pages[k] || {}).aj || []).some(branche)).concat(doc && P && (P.aj || []).some(branche) ? [cle()] : []).filter((k, i, l) => l.indexOf(k) === i);

  return { MOIS, MOIS_COURTS, JOURS, ETATS, COULEURS, lis, change, annule, refait, relit, peutAnnuler: () => pile.length > 0 && !jadis, peutRefaire: () => avenir.length > 0 && !jadis, ecoute: f => { ecoutes.add(f); return () => ecoutes.delete(f); },
    neufId, evDe, lieuDe, agDe, trouveDate, agendaOffice, lieuNeuf, auj, plus, ecart, iso, deIso, vrai, finDe, minutes, deMinutes, heure, litHeure, duree, litDuree, jourCourt, jourLong, jours, libelle, lieuLong, phrase, etatDit, plat, tout, bouton, lienResa, resaDe,
    nu, mots, litLigne, litTexte, etale, litTableau, litIcs, ics, csv, repete, ajoute, deja, spectacles, duSite, reprendSite, litLieu, gabarit, refaitPages, montre, racine, trie, CHAMPS_DATE };
})();
/* Ce que voient les modèles d'agenda (elements-agenda.js) et les autres fichiers. */
const agendaDates = () => Agd.tout();
const agendaListe = () => Agd.lis().ags.map(g => ({ id: g.id, nom: g.nom || "Agenda", c: g.c || Agd.COULEURS[0] }));
const agendaBouton = x => Agd.bouton(x);
