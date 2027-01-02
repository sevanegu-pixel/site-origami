/* Origami Atelier : ce qui relie les réservations (resa-coeur.js) à l'appli. Les dates et leurs réglages viennent de l'agenda (agenda.js) : la jauge, les
   tarifs, les options sont dans resa, sur l'événement pour toutes ses dates, sur une date pour elle seule. Les réservations, elles, ne vont jamais dans le
   dépôt, qui est public : elles sont gardées dans l'ordinateur, à part du site (.atelier/etat/reservations.json dans l'appli Mac, la mémoire du navigateur ailleurs).
   Ici aussi : la liste à imprimer, les mots à écrire à quelqu'un, et ce que les autres fichiers demandent : resaDe(mail), resaOuvre(numéro). */
"use strict";
const ResaLiens = (() => {
  const A = Agd, FICHIER = "etat/reservations.json", AVANT = "etat/reservations-avant.json", BASE = "mep-resa", e_ = ResaCadre.e;

  /* ---------- les dates, comme les lisent resa-coeur.js et le script ---------- */
  const fixe = o => { for (const k in o) if (o[k] === undefined || o[k] === "" || o[k] === null) delete o[k]; return o; };
  const monnaie = t => /€|\beur\b|euros?/i.test(t || "") ? "EUR" : /£|\bgbp\b/i.test(t || "") ? "GBP" : "CHF";
  function tarifsDe(prix) {           // « Plein 25, réduit 15 » ou « 25 / 15 CHF » écrits dans la fiche : de quoi en faire des tarifs d'un clic
    const t = String(prix || "").replace(/(\d)[’'](\d)/g, "$1$2"), l = []; let m;
    t.split(/\n|[;•·]|,(?=\s*[^\d\s])/).forEach(x => { m = /^\s*([^\d\n]*[a-zà-ÿ)][^\d\n]*?)\s*:?\s*(\d+(?:[.,]\d{1,2})?)\s*(?:\.-|chf|fr\.?|€|eur|euros?|francs?)?\s*$/i.exec(x); if (m && !/^(d[èe]s|[àa] partir de|entre)\b/i.test(m[1].trim())) l.push([m[1].replace(/[:\-–—\s]+$/, "").trim().replace(/^./, c => c.toUpperCase()), +m[2].replace(",", ".")]); });
    if (l.length) return l;
    m = /^\D{0,12}?(\d+(?:[.,]\d{1,2})?)\s*(?:chf|fr\.?|€|eur)?\s*[/|–-]\s*(\d+(?:[.,]\d{1,2})?)(?:\s*(?:chf|fr\.?|€|eur)?\s*[/|–-]\s*(\d+(?:[.,]\d{1,2})?))?\D*$/i.exec(t.trim());
    if (m) return [["Plein tarif", m[1]], ["Tarif réduit", m[2]]].concat(m[3] ? [["Enfant", m[3]]] : []).map(x => [x[0], +x[1].replace(",", ".")]);
    m = /^\D{0,12}?(\d+(?:[.,]\d{1,2})?)\s*(?:\.-|chf|fr\.?|€|eur|euros?|francs?)\s*$/i.exec(t.trim()); return m ? [["Entrée", +m[1].replace(",", ".")]] : [];
  }
  /* ce qui vaut pour toutes les dates du site (agenda.resa), sauf celles qui ont leur propre réglage ; la même règle est dans mep.dates_resa */
  const plein_ = v => v != null && v !== "" && !(Array.isArray(v) && !v.length), nb = (v, sinon) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isFinite(n) ? n : sinon || 0; };
  const commun = (a, r) => k => plein_(r[k]) ? r[k] : (a.resa || {})[k];
  function adresse(h) {               // l'adresse entière d'une page du site, comme mep.adresse_page
    if (/^https?:\/\//.test(h || "")) return h; const r = A.racine(); return r && /^[a-z0-9][a-z0-9-]*\.html$/.test(h || "") ? r + "/" + (h === "index.html" ? "" : typeof fabriqueSite === "function" && fabriqueSite().court ? h.slice(0, -5) : h) : "";
  }
  const duSite = (c, r, x) => {       // ce qu'une date a de plus quand elle se réserve sur le site
    const tel = { non: "", oui: 2 }[c("tel")], qs = (c("qs") || []).filter(q => q && String(q.l || "").trim()).map(q => fixe({ l: String(q.l).trim(), t: q.t || "", o: (q.o || []).map(z => String(z).trim()).filter(Boolean), ob: q.ob ? 1 : "" })).map(q => { if (q.o && !q.o.length) delete q.o; return q; });
    return { site: 1, alt: x.alt, du: A.duree(+x.duree || 0), ag: x.age, att: c("att") === "non" ? "" : 1, tel: tel === undefined ? 1 : tel, msg: c("msg") === "oui" ? 1 : "", max: nb(c("max")) || 10, f: plein_(c("f")) ? nb(c("f"), 60) : 60, o: r.o || "", inf: c("inf") || "", pay: /^https?:\/\/\S+$/.test(c("pay") || "") ? c("pay") : "", u: adresse(x.href), qs: qs.length ? qs : "" };
  };
  let luDe = null, luQuoi = [], memo = {};
  function deAgenda() {
    const a = A.lis(); if (a === luDe) return luQuoi; luDe = a;
    return luQuoi = A.tout().map(x => {
      const { e, x: y } = A.trouveDate(x.id), r = A.resaDe(e, y), l = A.lieuDe(y.l || e.l) || {}, c = commun(a, r), o = { i: x.id, ev: e.id, t: x.t || "Sans titre", d: x.d, d2: x.d2, h: x.h, h2: x.h2, l: x.lieu, a: x.adr, v: x.ville, e: x.etat, cap: r.cap != null && r.cap !== "" ? +r.cap : l.cap ? +l.cap : "", g: +r.g || "", tf: (r.tf || []).length ? r.tf : "", op: (r.op || []).length ? r.op : "", ch: r.ch || (monnaie(x.prix) === "CHF" ? "" : monnaie(x.prix)), p: x.prix, img: x.img, tz: a.tz, br: x.cache ? 1 : "" };
      return fixe(r.m === "site" ? Object.assign(o, duSite(c, r, x)) : o);
    });
  }
  function essai(id) {                // une date comme si elle se réservait déjà sur le site, pour l'aperçu des réglages
    const a = A.lis(), x = deAgenda().find(y => y.i === id), y = x && A.trouveDate(id), p = y && A.tout().find(z => z.id === id), r = y && A.resaDe(y.e, y.x), c = y && commun(a, r.m && r.m !== "site" ? {} : r);
    return fixe(x ? Object.assign({}, x, duSite(c, r, p), { br: "" }) : Object.assign({ i: "essai", ev: "essai", t: "Titre du spectacle", d: A.plus(A.auj(), 12), h: "20:00", l: "Le théâtre", v: "Genève", tf: [["Plein tarif", 25], ["Tarif réduit", 15]] }, duSite(k => (a.resa || {})[k], {}, {})));
  }
  const donnees = () => {             // les dates telles que les reçoivent le site et le script : celles qu'on réserve sur le site, finies d'écrire
    const hier = A.plus(A.auj(), -2); return deAgenda().filter(x => x.site && !x.br && finDe(x) >= hier).map(x => { const o = Object.assign({}, x), tf = (x.tf || []).filter(t => t[0] || t[1]).map(t => [String(t[0] || "Entrée"), nb(t[1])]), op = (x.op || []).filter(t => String(t).trim()); delete o.br; if (tf.length) o.tf = tf; else delete o.tf; if (op.length) o.op = op; else delete o.op; o.tz = o.tz || "Europe/Zurich"; return o; });
  };
  /* ce qu'on savait d'une date quand les gens ont réservé : si le jour, l'heure ou le lieu changent ensuite, memo[id].av garde ce qu'ils ont en tête, jusqu'à ce qu'on les ait prévenus */
  const place = y => [y.d || "", y.h || "", y.l || ""].join("|");
  function retient(m, x) {
    const n = { t: x.t, d: x.d, h: x.h, l: x.l, v: x.v }; if (!m) return n;
    const av = m.av || (place(m) !== place(n) ? { d: m.d, h: m.h, l: m.l, v: m.v, le: Resa.maintenant() } : null); if (av && place(av) !== place(n)) n.av = av;      // revenu à ce qu'il était : plus rien à dire
    if (place(m) !== place(n)) setTimeout(() => Resa.garde(), 0); return n;
  }
  function changee(id) {              // { dit, l } : ce qui a changé, et ceux qui avaient réservé avant ; ou rien
    const x = Resa.date(id), a = x && !x.perdue && !passee(x) && !/^(annule|reporte)$/.test(x.e || "") && (memo[id] || {}).av; if (!a) return null;
    const l = Resa.deDate(id).filter(r => r.s !== "annule" && (r.t || "") <= a.le && Resa.connue(r)); if (!l.length) return null;
    const q = [[(a.d || "") !== (x.d || ""), "Le jour", quand({ d: a.d })], [(a.h || "") !== (x.h || ""), "L'heure", a.h ? A.heure(a.h) : "pas encore dite"], [(a.l || "") !== (x.l || ""), "Le lieu", a.l || "pas encore dit"]].filter(y => y[0]);
    return { l, dit: `${q.length === 1 ? `${q[0][1]} a changé` : "Cette date a changé"} (c'était ${q.map(y => y[2]).join(", ")})` };
  }
  function changeDite(id) { if (memo[id]) delete memo[id].av; Resa.garde(); }
  let tri = { a: null, r: null, l: [] };
  function dates() {                  // celles de l'agenda, et celles qu'on y a supprimées mais où des gens avaient réservé
    const l = deAgenda(), j = Resa.jalon(); if (tri.a === l && tri.r === j) return tri.l;
    const la = new Map(l.map(x => [x.i, x])), vus = new Set(), or = [];
    Resa.toutes().forEach(r => { if (!r.d || vus.has(r.d)) return; vus.add(r.d); const x = la.get(r.d); if (x) memo[r.d] = retient(memo[r.d], x); else or.push(Object.assign({ t: "Date retirée de l'agenda", d: "" }, memo[r.d], { i: r.d, perdue: 1 })); });
    tri = { a: l, r: j, l: l.concat(or).sort((x, y) => A.trie({ d: x.d || "0", h: x.h }, { d: y.d || "0", h: y.h })) }; return tri.l;
  }
  const finDe = x => x.d2 || x.d, passee = x => !x.d || finDe(x) < A.auj();
  const quand = x => x.d ? A.jourCourt(x.d) + (x.h ? ", " + A.heure(x.h) : "") : "", quandLong = x => x.d ? A.jourLong(x.d) + (x.h ? ", " + A.heure(x.h) : "") : "", ou = x => [x.l, x.v].filter(Boolean).join(", ");
  const nomDate = x => [quand(x), x.t].filter(Boolean).join(" · ");

  /* ---------- changer un réglage, dans l'agenda ; c'est un geste de l'agenda, nommé, dans le fil des actions ---------- */
  const court = t => { t = String(t || "").trim(); return t.length > 42 ? t.slice(0, 42) + "…" : t; };
  function regle(t, id, portee, fn, cle) {      // portee « ev » : toutes les dates de l'événement ; « date » : elle seule. fn(ce qui change, la date, l'événement)
    const la = A.trouveDate(id); if (!la) return false;
    return A.change(a => { const y = A.trouveDate(id, a), o = portee === "ev" ? y.e : y.x; o.resa = Object.assign({}, o.resa); return fn(o.resa, y.x, y.e); }, cle, { nom: `${t}, « ${court(la.e.t)} »`, ou: "Réservations" });
  }
  const metEtat = (id, e) => regle("État de la date", id, "date", (r, x) => { x.etat = e; });

  /* ---------- garder ---------- */
  const idb = fn => new Promise((ok, non) => { const q = indexedDB.open(BASE, 1); q.onupgradeneeded = () => q.result.createObjectStore("etat"); q.onerror = () => non(q.error); q.onsuccess = () => { const t = q.result.transaction("etat", "readwrite"), r = fn(t.objectStore("etat")); t.oncomplete = () => { q.result.close(); ok(r.result); }; t.onerror = () => non(t.error); }; });
  const disque = () => window.ATELIER_DISQUE, ICI = Math.random().toString(36).slice(2);
  const canal = typeof BroadcastChannel === "function" ? new BroadcastChannel(BASE) : null;
  let pret = null, aGarder = null, sauve = "", echec = false;
  const lis_ = async f => { if (disque()) return disque().texte(f); return idb(s => s.get(f)).catch(() => null); };
  const met_ = (f, t) => disque() ? disque().ecrit(f, t) : idb(s => s.put(t, f));
  async function charge() {
    let t = null, o = null; try { t = await lis_(FICHIER); o = t ? JSON.parse(t) : null; } catch (e) { o = null; }
    if (t && !o) { try { o = JSON.parse(await lis_(AVANT) || "null"); } catch (e) { o = null; } }      // le fichier est abîmé : celui d'avant
    else if (t && o) { sauve = t; const j = A.auj(); if (o.jour !== j) { o.jour = j; met_(AVANT, t).catch(() => {}); } }      // une fois par jour, une copie de côté
    memo = (o && o.dates) || {}; jour = (o && o.jour) || ""; Resa.charge(o); return true;
  }
  let jour = "";
  function garde(o) {                 // la dernière version attend un court instant : une frappe ne fait pas vingt écritures
    aGarder = o; clearTimeout(garde.t); garde.t = setTimeout(ecrit, 350);
  }
  async function ecrit() {
    clearTimeout(garde.t); const o = aGarder; if (!o) return; aGarder = null; if (!jour) jour = A.auj();
    dates(); const d = {}; Resa.toutes().forEach(r => { if (r.d && memo[r.d]) d[r.d] = memo[r.d]; });
    const t = JSON.stringify(Object.assign({}, o, { dates: d, jour })); if (t === sauve) return; sauve = t;
    try { await met_(FICHIER, t); echec = false; if (canal) canal.postMessage(ICI); } catch (e) { echec = true; sauve = ""; if (typeof dit === "function") dit("Les réservations ne s'enregistrent pas dans l'ordinateur : " + (e && e.message || e), 9000); }
  }
  if (canal) canal.onmessage = ev => { if (ev.data !== ICI && !aGarder) charge(); };      // un autre onglet vient d'en changer
  addEventListener("pagehide", () => { ecrit(); }); document.addEventListener("visibilitychange", () => { if (document.hidden) ecrit(); });
  /* ---------- « Annuler » : un seul fil pour tout le site (fil.js) ; chaque geste sur les réservations y prend son rang, et ne se défait qu'à son tour ---------- */
  const rangs = new WeakMap(); let repris = null;      // repris : le dernier geste défait ou refait, pour montrer la bonne date
  const fil = {
    note(g, suite) {
      const y = rangs.get(g); if (suite) { if (y) { y.nom = g.t; y.dit = null; y.quand = Date.now(); } return; }
      const dit_ = r => r.mail ? (g.l.length ? `${g.retour || "Annulé : " + g.t.replace(/^./, c => c.toLowerCase())}. Le mail, lui, est déjà parti` : "Le mail est déjà parti : il ne se reprend pas") : g.retour || "";
      const o = { ou: "Réservations", retour: g.retour || "", defait: () => { const r = Resa.reprend(g, "av"), x = rangs.get(g); if (!r) return false; repris = g; if (x) x.retour = dit_(r); }, refait: () => { if (!Resa.reprend(g, "ap")) return false; repris = g; } };
      Fil.ajoute(g.t, o); const x = Fil.prochaine(true); if (x && x.hors && x.hors.includes(o)) rangs.set(g, x);
    },
    dernier: g => { const x = Fil.prochaine(true); return !!x && rangs.get(g) === x; }, peut: arriere => !jadis && !!Fil.prochaine(arriere), annule: () => Fil.annule(), refait: () => Fil.retablit(),
  };
  function reprise() {                // la date dont parle ce qui vient d'être défait ou refait, une fois
    const g = repris, l = g ? g.l.map(x => Resa.une(x.r) || x.av || x.ap) : []; repris = null; return l.length && l[0] && l.every(r => r && r.d === l[0].d) ? l[0].d : "";
  }
  Resa.branche({ dates, garde, fil });
  const prete = () => pret || (pret = charge());      // à la première ouverture de la fenêtre, ou un instant après celle de l'appli, pour la pastille

  /* ---------- en sortir : la liste à imprimer, des mots pour quelqu'un ---------- */
  function feuille(ids, o) {          // une page par date ; les noms d'abord, une case à cocher, de la place pour écrire
    o = o || {}; const nomSite = typeof reglagesSite === "function" ? reglagesSite().nom || "" : "";
    return `<!doctype html><html lang="fr"><meta charset="utf-8"><title>Réservations</title><style>
body{font:13px/1.4 -apple-system,"Helvetica Neue",Arial,sans-serif;color:#000;margin:0;padding:14mm}section+section{break-before:page}h1{font-size:22px;margin:0}h2{font-size:14px;font-weight:400;margin:2px 0 10px}h3{font-size:14px;margin:18px 0 4px}
p{margin:0 0 10px}table{width:100%;border-collapse:collapse}th{text-align:left;font-size:11px;font-weight:400;border-bottom:1.5px solid #000;padding:3px 6px}td{border-bottom:.5px solid #999;padding:5px 6px;vertical-align:top}tr{break-inside:avoid}td.n{font-size:15px;font-weight:700}td.q{font-size:16px;font-weight:700;text-align:right;white-space:nowrap}th.q{text-align:right}td.c i{display:inline-block;width:13px;height:13px;border:1.3px solid #000;border-radius:3px;margin-right:3px}small{color:#333}@page{margin:10mm}@media print{body{padding:0}}</style>
${ids.map(id => {
      const x = Resa.date(id) || {}, c = Resa.compte(id), l = Resa.deDate(id).filter(Resa.tient).sort(Resa.alpha), w = Resa.attente(id), tar = {}; l.forEach(r => r.pl.forEach(t => { tar[t[0]] = (tar[t[0]] || 0) + t[1]; }));
      const ligne = (r, i) => `<tr><td class="c">${i ? i + "." : Array(Math.min(r.q, 8)).fill("<i></i>").join("")}</td><td class="n">${e_(Resa.nomListe(r))}</td><td class="q">${r.q}</td><td>${e_(r.pl.map(t => t[1] + " " + t[0]).join(", "))}${r.o.length ? `<br>${e_(r.o.join(", "))}` : ""}</td><td>${Resa.du(r) > r.paye ? Resa.argent(Resa.du(r) - r.paye, x) : r.paye ? "payé" : ""}</td><td><small>${e_([r.note, r.tel].filter(Boolean).join(" · "))}</small></td></tr>`;
      const table = (l, f) => `<table><tr><th></th><th>Nom</th><th class="q">Places</th><th>Tarifs, options</th><th>À régler</th><th>Note</th></tr>${l.map(f).join("")}</table>`;
      return `<section><h1>${e_(x.t || "")}</h1><h2>${e_([quandLong(x), ou(x)].filter(Boolean).join(" · "))}${nomSite ? " · " + e_(nomSite) : ""}</h2><p><b>${c.q}</b> place${c.q > 1 ? "s" : ""} réservée${c.q > 1 ? "s" : ""}, ${c.n} réservation${c.n > 1 ? "s" : ""}${c.cap !== null ? `, jauge ${c.cap}${c.garde ? ` dont ${c.garde} gardées` : ""}, ${Math.max(0, c.libres)} libre${c.libres > 1 ? "s" : ""}` : ""}${Object.keys(tar).length ? `<br>${Object.keys(tar).map(t => `${e_(t)} : ${tar[t]}`).join(" · ")}` : ""}${c.du > c.paye ? `<br>À encaisser : ${Resa.argent(c.du - c.paye, x)}` : ""}</p>${l.length ? table(l, r => ligne(r)) : "<p>Personne pour l'instant.</p>"}${w.length ? `<h3>Liste d'attente</h3>${table(w, (r, i) => ligne(r, i + 1))}` : ""}</section>`;
    }).join("")}${o.imprime ? "<script>addEventListener('load',()=>setTimeout(()=>print(),150))</script>" : ""}</html>`;
  }
  async function imprime(ids) {       // dans l'appli Mac, la page s'ouvre dans le navigateur, qui sait imprimer
    const h = feuille(ids, { imprime: 1 });
    if (window.ATELIER_MAC) { const d = (f, ...a) => window.webkit.messageHandlers.atelier.postMessage({ f, a }), s = await d("sortie.passage"); await d("sortie.ecrit", s.id, "reservations.html", h); await d("sortie.ouvre", s.id, "reservations.html"); return true; }
    const f = window.open("", "_blank"); if (!f) return false; f.document.write(h); f.document.close(); return true;
  }
  /* les mots d'un mail, quand c'est la messagerie de la personne qui l'envoie */
  function mots(quoi, r) {
    const x = Resa.date(r.d) || {}, le = [x.t ? `« ${x.t} »` : "", quandLong(x) ? "le " + quandLong(x) : "", ou(x)].filter(Boolean).join(", "), nb = Resa.places(r.q), bonjour = r.p || r.n ? `Bonjour ${r.p || r.n},` : "Bonjour,";
    const sign = typeof reglagesSite === "function" && reglagesSite().nom ? "\n\n" + reglagesSite().nom : "", lieu = x.a ? `\n${[x.l, x.a, x.v && !A.mots(x.a).includes(A.mots(x.v)) ? x.v : ""].filter(Boolean).join(", ")}` : "";
    const t = { confirmation: ["Votre réservation", `Votre réservation est confirmée : ${nb} pour ${le}.${lieu}${Resa.du(r) > r.paye ? `\nÀ régler sur place : ${Resa.argent(Resa.du(r) - r.paye, x)}.` : ""}\n\nÀ bientôt !`], attente: ["Votre demande de places", `Il n'y a plus de place libre pour ${le}. Vous êtes sur la liste d'attente pour ${nb} : nous vous écrivons dès que des places se libèrent.`],
      liberee: ["Des places se sont libérées", `Bonne nouvelle, ${r.q > 1 ? "des places se sont libérées" : "une place s'est libérée"} : votre réservation de ${nb} pour ${le} est confirmée.${lieu}\n\nÀ bientôt !`], annulation: ["Votre réservation est annulée", `Votre réservation de ${nb} pour ${le} est annulée.\n\nAu plaisir de vous voir une autre fois.`],
      change: ["Votre réservation a changé", `Voici votre réservation à jour : ${nb} pour ${le}.${lieu}\n\nÀ bientôt !`], annule: [`${x.t || "La date"} : ${x.e === "reporte" ? "reporté" : "annulé"}`, `Nous sommes désolés : ${le} ${x.e === "reporte" ? "est reporté" : "n'aura pas lieu"}. Votre réservation de ${nb} est donc annulée.`] }[quoi] || [x.t || "", ""];
    return { objet: t[0] + (x.t && quoi !== "annule" && quoi ? ` : ${x.t}` : ""), texte: t[1] ? `${bonjour}\n\n${t[1]}${sign}` : `${bonjour}\n\n` };
  }
  function motsTous(quoi, x) {        // le même mail pour toutes les personnes d'une date
    const le = [x.t ? `« ${x.t} »` : "", quandLong(x) ? "le " + quandLong(x) : ""].filter(Boolean).join(", "), sign = typeof reglagesSite === "function" && reglagesSite().nom ? "\n\n" + reglagesSite().nom : "", la = [x.l, x.a, x.v && !A.mots(x.a || "").includes(A.mots(x.v)) ? x.v : ""].filter(Boolean).join(", ");
    const t = { annule: `Nous sommes désolés : ${le} ${x.e === "reporte" ? "est reporté" : "n'aura pas lieu. Votre réservation est donc annulée"}.`, change: `Un changement pour votre réservation. Voici les bonnes informations :\n\n${[x.t, quandLong(x), la].filter(Boolean).join("\n")}\n\nVotre réservation reste valable. Si vous ne pouvez plus venir, répondez simplement à ce message.\n\nÀ bientôt !` }[quoi];
    return { objet: (quoi === "annule" ? `${x.e === "reporte" ? "Reporté" : "Annulé"} : ` : quoi === "change" ? "Changement : " : "") + [x.t, quand(x)].filter(Boolean).join(", "), texte: t ? `Bonjour,\n\n${t}${sign}` : "" };
  }
  function valeurs(r) {               // ce qu'un modèle du module « Mails » remplit pour cette personne
    const x = Resa.date(r.d) || {}, d = x.d ? A.deIso(x.d) : null, rang = Resa.rang(r);
    return { places: r.q, titre: x.t || "", date: d ? A.jourLong(x.d) : "", jour_semaine: d ? A.JOURS[d.getDay()] : "", jour: d ? d.getDate() : "", mois: d ? A.MOIS[d.getMonth()] : "", annee: d ? d.getFullYear() : "", heure: A.heure(x.h), lieu: x.l || "", adresse: [x.a, x.v && !A.mots(x.a || "").includes(A.mots(x.v)) ? x.v : ""].filter(Boolean).join(", "),
      tarif: r.pl.map(t => t[1] + " " + t[0]).join(", "), total: Resa.argent(Resa.du(r) - r.paye, x), options: r.o.join(", "), rang: rang || "", numero: r.id, mot: "" };
  }
  const messagerie = u => { const a = document.createElement("a"); a.href = u; document.body.appendChild(a); a.click(); a.remove(); };
  function ecrisA(l, quoi) {          // ouvre la messagerie : une personne, avec ses mots ; plusieurs, en copie cachée
    const m = [...new Set(l.map(r => r.m).filter(Boolean))]; if (!m.length) return 0;
    const x = Resa.date(l[0].d) || {}, t = l.length === 1 ? mots(quoi, l[0]) : motsTous(quoi, x);
    messagerie(`mailto:${l.length === 1 ? m[0] : ""}?${l.length > 1 ? "bcc=" + m.map(encodeURIComponent).join(",") + "&" : ""}subject=${encodeURIComponent(t.objet)}${t.texte ? "&body=" + encodeURIComponent(t.texte.replace(/\n/g, "\r\n")) : ""}`); return m.length;
  }
  return { dates, donnees, essai, lis_, met_, prete, regle, reprise, changee, changeDite, metEtat, tarifsDe, monnaie, feuille, imprime, ecrisA, mots, valeurs, quand, quandLong, ou, nomDate, passee, finDe, ecrit, oublie: () => { luDe = null; }, charge, garde, FICHIER };
})();

/* pour les autres fichiers : les réservations de quelqu'un (le module « Mails » les montre à côté de son adresse), et la fenêtre sur l'une d'elles */
function resaDe(mail) {
  const m = String(mail || "").trim().toLowerCase(); if (!m) return [];
  return Resa.toutes().filter(r => r.m && r.m.toLowerCase() === m).map(r => { const x = Resa.date(r.d) || {}; return { id: r.id, t: x.t || "", d: x.d || "", h: x.h || "", lieu: x.l || "", places: r.q, etat: r.s }; }).sort((x, y) => x.d < y.d ? 1 : -1);
}
