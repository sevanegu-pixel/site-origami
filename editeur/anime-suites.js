/* Origami Atelier : d'une section à l'autre, côté appli : les noms, les réglages, les tout faits (rubrique « Animation » d'une section, famille « Scènes au défilement »
   du catalogue). Ce qui bouge est dans anime-suite.js ; les dessins sont ceux des passages d'une page à l'autre (passages.js : PASSAGES), plus ceux-ci.

     c.arr = { t le passage · ti la page s'arrête · q quand (rien : avec le défilement, "une", "chaque") · z sur quelle longueur (%) · d durée (ms, si q) · r rythme
               s côté, n nombre, a ampleur, cs couleurs, x texte, g tirage : comme pour un passage · cache } */
"use strict";
const PASSAGES_SECTION = {             // comme PASSAGES : [nom, famille, ce qui se règle]
  deplie: ["Se déplie", "papiers", { a: "Ouverture", v: 0.55 }], enroule: ["Se déroule", "papiers", { a: "Grosseur du rouleau", c: [["Dos de l'affiche", "#f6f1e6"]], v: 0.55 }], feuille: ["Tombe comme une feuille", "papiers", { a: "Balancement", g: 1, v: 0.5 }],
  grandit: ["Une carte qui grandit", "papiers", { a: "Marge de départ", v: 0.45 }], penche: ["Arrive de travers", "papiers", { s: 1, a: "Penchée", v: 0.35 }], plonge: ["On plonge dedans", "papiers", { a: "Élan", c: [["Derrière", "#000000"]], v: 0.55 }],
};
const SUITES_SANS = ["nom"], FAMILLES_SUITES = Object.assign({ papiers: "Pour les sections" }, FAMILLES_PASSAGES), SUITES = Object.assign({}, PASSAGES_SECTION, Object.fromEntries(Object.entries(PASSAGES).filter(([k]) => !SUITES_SANS.includes(k))));
/* Des arrivées toutes faites. [id, nom, c.arr, mots] */
const RECETTES_SUITES = [
  ["deplie", "Se déplie", { t: "deplie" }, "origami papier rabat"], ["carte", "Une carte qui grandit", { t: "grandit" }, "coins ronds"], ["feuille", "Tombe comme une feuille", { t: "feuille" }, "vole légère"], ["affiche", "Se déroule comme une affiche", { t: "enroule" }, "rouleau papier"],
  ["coin", "On tourne le coin de la page", { t: "pli" }, "livre feuille papier"], ["livre", "Comme un livre", { t: "tournee", s: "b" }, "page tourne"], ["cube", "Sur un cube", { t: "cube", s: "b", ti: 1 }, "3d tourne"], ["decroche", "Celle d'avant se décroche", { t: "chute" }, "tombe clou"],
  ["plonge", "On plonge dedans", { t: "plonge" }, "zoom avant"], ["cartes", "L'une sur l'autre", { t: "cartes", s: "b", ti: 1 }, "pile empile recouvre"], ["rideau", "Derrière un rideau", { t: "rideau" }, "théâtre scène velours"], ["rideau-plein", "Le rideau se ferme, puis se rouvre", { t: "rideau", ti: 1 }, "théâtre scène velours plein écran"],
  ["dechire", "Papier déchiré", { t: "dechire", s: "b", ti: 1 }, "arraché fibre"], ["etoile", "S'ouvre en étoile", { t: "etoile" }, "forme"], ["iris", "Iris du cinéma", { t: "iris", ti: 1 }, "rond noir film muet"], ["feutre", "Se colorie au feutre", { t: "feutre" }, "gribouille dessin"],
  ["tordu", "Un bord tordu qui monte", { t: "tordu", s: "b", ti: 1 }, "lignes tordues biais"], ["eclats", "En éclats de papier", { t: "eclats" }, "triangles morceaux"], ["pliage", "Derrière des pliages", { t: "pliage" }, "origami triangles"], ["encre", "L'encre se retire", { t: "encre" }, "tache noir coulure"],
  ["projecteur", "Le projecteur la cherche", { t: "projecteur", ti: 1 }, "lumière scène noir poursuite"], ["bug", "Elle bugue en arrivant", { t: "glitch", q: "une" }, "glitch erreur tranches"], ["pellicule", "La pellicule saute", { t: "pellicule", ti: 1 }, "film cinéma"], ["stores", "Entre des stores", { t: "stores", s: "b" }, "lames volets"],
];

/* ---------- de la mise en page au site ---------- */
const aArrivee = c => !!(c && c.arr && SUITES[c.arr.t] && !c.arr.cache);
const suiteMuette = t => (suiteMuette[t] == null ? suiteMuette[t] = MepSuite.muet(t) : suiteMuette[t]);      // c'est la section d'avant qui bouge : la page doit s'arrêter
function suiteCompile(x) {             // c.arr → ce que lit le script du site
  const D = SUITES[x.t][2], d = { t: x.t }, N = (k, v, m) => { if (plein(x[k]) && isFinite(x[k]) && +x[k] !== v) d[m || k] = +x[k]; }; if (D.s && x.s) d.s = x.s; if (D.n) N("n", D.n[3]); if (D.a) N("a", 100); if (D.g && +x.g > 0) d.g = +x.g; if (D.c) { const cs = D.c.map((c, i) => (x.cs || [])[i] || ""); if (cs.some(Boolean)) d.cs = cs; } if (D.x && x.x) d.x = x.x;
  if (RYTHMES_PASSAGES[x.r]) d.r = x.r; if (x.ti || suiteMuette(x.t)) d.ti = 1; else { N("z", 62); if (/^(une|chaque)$/.test(x.q || "")) { d.q = x.q; N("d", 1100); } } return d;
}
const CSS_SUITE = "mep-suite{display:block!important;z-index:30!important;pointer-events:none!important;margin:0!important;padding:0!important;border:0!important;overflow:hidden!important;contain:strict;transform:none!important;animation:none!important;transition:none!important}mep-suite[data-f]{position:fixed!important;inset:0!important;width:auto!important;height:auto!important;z-index:-9996!important}"
  + "mep-suite>canvas{position:absolute!important;left:0!important;top:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;margin:0!important;padding:0!important;border:0!important;background:none!important;display:block!important}body[data-mepsuite=\"f\"]{isolation:isolate}html:has(>body[data-mepsuitel]),body[data-mepsuitel]{overflow-x:clip}body[data-mepsuitel=\"b\"]{overflow-y:clip}";

/* ---------- le volet de droite ---------- */
const suiteVa = (e, G) => !!e && G === "section" && !/^(HEADER|FOOTER|NAV)$/.test(e.tagName) && !communAuSite(e);
const suiteFam = {};                   // la famille que montre le choix
const suiteImage = k => { const v = VIGNETTES["suite-" + k]; return v ? `<img src="${esc(new URL(`vignettes/suite-${k}.webp${v[2] ? "?v=" + v[2] : ""}`, location.href).href)}" alt="" loading="lazy" decoding="async" draggable="false">` : ""; };
function choixSuite(pris) {
  const f = suiteFam.pour === sel && suiteFam.f || (pris ? SUITES[pris][1] : "papiers");
  return `<div class="dec-fams">${Object.keys(FAMILLES_SUITES).map(k => `<button data-act="suiFamille" data-v="${k}"${k === f ? ' class="on"' : ""}>${FAMILLES_SUITES[k]}</button>`).join("")}</div>
    <div class="dec-grille">${Object.keys(SUITES).filter(k => SUITES[k][1] === f).map(k => `<button data-act="suiChoisit" data-v="${k}" data-suite="${k}"${k === pris ? ' class="on"' : ""} title="${esc(SUITES[k][0] + (suiteMuette(k) ? " (la page s'arrête)" : ""))}"><i>${suiteImage(k)}</i><span>${esc(SUITES[k][0])}</span></button>`).join("")}</div>`;
}
const couleurSuite = (x, i) => (x.cs || [])[i] || SUITES[x.t][2].c[i][1];
function groupeSuite(c) {
  const x = c.arr, D = x && SUITES[x.t]; if (!D) return `<p class="petit">Comment elle arrive pendant qu'on fait défiler la page : elle se déplie, s'ouvre en étoile, sort de derrière un rideau… Ou la page s'arrête, et elle prend la place de celle d'avant.</p>${choixSuite("")}`;
  const L = D[2], k = q => "c.arr." + q, muette = suiteMuette(x.t), ti = muette || x.ti, gene = suiteGene(sel, x);
  return `<div class="dec-tete"><i data-suite="${x.t}">${suiteImage(x.t)}</i><div><b>${esc(D[0])}</b><small>${esc(FAMILLES_SUITES[D[1]])}</small></div></div>
    <div class="outils">${bouton("suiVoir", "▶ Voir")}${L.g ? bouton("suiHasard", "Autre tirage", ' title="Le même, tiré autrement au hasard"') : ""}${bouton("suiCache", x.cache ? "Montrer" : "Cacher", ' title="La garder, avec ses réglages, sans la montrer"')}${bouton("suiRetire", "Retirer")}</div>
    <p class="petit">${x.cache ? "Cette arrivée est cachée : la section est simplement là." : "Rien ne bouge pendant qu'on règle la page. « Voir » fait défiler jusqu'à elle, et le mode « Naviguer » la montre comme sur le site."}</p>
    ${muette ? `<p class="petit">Ici, c'est la section d'avant qui s'en va : la page s'arrête le temps du passage.</p>` : coche(k("ti"), "La page s'arrête le temps du passage", false, true)}${gene ? `<p class="petit sui-gene">${gene}</p>` : ti ? `<p class="petit">Le défilement d'un écran mène alors le passage.</p>` : ""}${ti ? ""
      : choix("Quand", k("q"), [["", "Avec le défilement"], ["une", "D'elle-même, une fois"], ["chaque", "D'elle-même, à chaque fois"]], true) + (x.q ? num("Durée", k("d"), { min: 200, max: 6000, pas: 100, u: "ms", ph: 1100 }) : num("Sur quelle longueur", k("z"), { min: 15, max: 110, pas: 5, u: "%", ph: 62, aide: "La part de l'écran qu'elle a parcourue quand elle a fini d'arriver" }))}
    ${L.s ? choix("De quel côté", k("s"), [["", "De droite"], ["g", "De gauche"], ["b", "D'en bas"], ["h", "D'en haut"]]) : ""}${L.n ? num(L.n[0], k("n"), { min: L.n[1], max: L.n[2], pas: 1, ph: L.n[3] }) : ""}${L.a ? num(L.a, k("a"), { min: 0, max: 300, pas: 5, u: "%", ph: 100 }) : ""}${L.x ? champ("Texte", k("x")) : ""}
    ${L.c ? L.c.map((n, i) => couleur(n[0], k("cs." + i), couleurSuite(x, i))).join("") : ""}${choix("Rythme", k("r"), [["", "Celui de ce passage"]].concat(Object.keys(RYTHMES_PASSAGES).map(r => [r, RYTHMES_PASSAGES[r]])))}
    ${repli("arriveesec", "Changer d'arrivée", choixSuite(x.t), false)}`;
}
/* Ce qui l'empêche de jouer là où elle est, en une phrase ; rien : tout va. vh : la hauteur d'écran supposée (celle d'un ordinateur, l'éditeur en montre souvent plus). */
function suiteGene(s, x, vh) {
  const e = doc && trouve(s); if (!e || !win) return ""; const y = Math.round(e.getBoundingClientRect().top + win.scrollY), muette = suiteMuette(x.t), sinon = muette ? "elle est simplement là." : "elle arrive sans que la page s'arrête."; vh = vh || Math.min(win.innerHeight, 900);
  if (y < vh * 0.35) return "Cette section est déjà à l'écran quand la page s'ouvre : son arrivée ne se joue pas. Pour elle, voir « Ouvertures du site » dans le catalogue."; if (!muette && !x.ti) return "";
  for (let q = e.parentElement; q && q !== doc.body && q !== doc.documentElement; q = q.parentElement) { const c = win.getComputedStyle(q); if (/(auto|scroll|hidden)/.test(c.overflowX + c.overflowY) || c.transform !== "none") return "Ce qui contient cette section coupe ce qui dépasse, et la page ne peut pas s'y arrêter : " + sinon; }
  if (y < vh - 2) return "Il n'y a pas un écran entier au-dessus de cette section, et la page ne peut pas s'y arrêter : " + sinon; if (y > doc.documentElement.scrollHeight - vh + 1) return "Cette section est trop près de la fin pour arriver tout en haut de l'écran, et la page ne peut pas s'y arrêter : " + sinon; return "";
}
let suiteCourse = null;
function voirSuite(s) {                // la page défile toute seule jusqu'à la section, le temps de son arrivée, puis revient. Rend de quoi l'arrêter
  if (suiteCourse) suiteCourse(); const e = doc && !enTexte && trouve(s || sel), w = win; if (!e) return () => {}; if (filCourse) filCourse();
  if (w.matchMedia("(prefers-reduced-motion: reduce)").matches) { dit("Cet ordinateur demande « moins de mouvement » : les sections y arrivent simplement. Les autres visiteurs verront le passage", 7000); return () => {}; }
  const y0 = w.scrollY, vh = w.innerHeight, H = doc.documentElement.scrollHeight - vh, y = e.getBoundingClientRect().top + y0, de = Math.max(0, Math.min(H, y - vh * 1.03)), va = Math.min(H, y + 2), T = 3000, t0 = w.performance.now() + 250, gestes = ["wheel", "pointerdown", "keydown", "touchstart"]; let h = 0, m = 0;
  const fin = revient => { if (suiteCourse !== arrete) return; suiteCourse = null; w.cancelAnimationFrame(h); w.clearTimeout(m); gestes.forEach(n => w.removeEventListener(n, laisse, true)); MepSuite.force(doc, false); if (revient) w.scrollTo({ top: y0, behavior: "instant" }); }, laisse = () => fin(false), arrete = () => fin(true);
  const pas = n => { const k = Math.max(0, Math.min(1, (n - t0) / T)); w.scrollTo({ top: de + (va - de) * k, behavior: "instant" }); if (k < 1) h = w.requestAnimationFrame(pas); else m = w.setTimeout(arrete, 1100); };
  const x = (((itemDe(s || sel) || {}).c) || {}).arr, gene = x && (suiteGene(s || sel, x) || suiteGene(s || sel, x, vh) && "Ici, l'éditeur montre plus d'un écran à la fois et la page n'a pas la place de s'arrêter. Sur le site, elle s'arrêtera."); if (gene) dit(gene, 7000);
  MepSuite.force(doc, true); w.scrollTo({ top: de, behavior: "instant" }); gestes.forEach(n => w.addEventListener(n, laisse, true)); suiteCourse = arrete; h = w.requestAnimationFrame(pas); return arrete;
}
function poseSuite(c, d) {             // d : { t, et ce qu'il change } ; le moment et le rythme restent quand on change d'arrivée
  const a = c.arr || {}, r = {}; ["q", "z", "d", "ti", "r"].forEach(k => { if (plein(a[k])) r[k] = a[k]; }); if (a.s && SUITES[d.t][2].s) r.s = a.s; c.arr = Object.assign(r, copie(d));
}
const chaqueSuite = fn => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true); if (it) fn(it.c, s); }); rendu(); valide(); peint(); };
const FAITS_SUITES = {
  suiFamille: ev => { suiteFam.f = ev.currentTarget.dataset.v; suiteFam.pour = sel; const y = panneau.scrollTop; peint(); panneau.scrollTop = y; },
  suiChoisit: ev => { const t = ev.currentTarget.dataset.v; suiteFam.f = SUITES[t][1]; suiteFam.pour = sel; chaqueSuite(c => poseSuite(c, { t })); voirSuite(); },
  suiHasard: () => { chaqueSuite(c => { if (c.arr) c.arr.g = Math.floor(Math.random() * 9999) + 1; }); voirSuite(); },
  suiCache: () => chaqueSuite(c => { if (c.arr) { if (c.arr.cache) delete c.arr.cache; else c.arr.cache = 1; } }),
  suiRetire: () => { if (suiteCourse) suiteCourse(); chaqueSuite(c => { delete c.arr; }); },
  suiVoir: () => voirSuite(),
};
panneau.addEventListener("change", ev => { const d = ev.target && ev.target.dataset; if (d && /^c\.arr\./.test(d.k || d.alpha || "")) setTimeout(() => voirSuite(), 60); });      // un réglage changé : on voit ce que ça donne

/* ---------- les petites images s'animent sous la souris, dans le volet et dans le catalogue ---------- */
const suiteMini = k => { const R = /^r-/.test(k) && RECETTES_SUITES.find(r => "r-" + r[0] === k); return R ? R[2] : SUITES[k] ? { t: k, s: SUITES[k][2].s ? "b" : undefined, ti: PASSAGES_SECTION[k] ? undefined : 1 } : null; };
const MiniSuites = (() => {
  let J = null; const W = 300;
  const neutre = x => { const d = suiteCompile(x); if (d.cs) d.cs = d.cs.map(c => c && couleurPret(c, true)); return d; };
  function scene(i, x) {               // une scène de deux sections dans le cadre i ; rend f(k)
    const d = i.ownerDocument, b = d.createElement("div"), h = Math.round(W * i.clientHeight / (i.clientWidth || 1)) || 200, z = i.clientWidth / W, q = Math.min(2, d.defaultView.devicePixelRatio || 1) * z; b.className = "sui-scene"; b.style.cssText = `width:${W}px;height:${h}px;transform:scale(${z})`;
    b.innerHTML = '<div class="sui-f"></div><div class="sui-p"><div class="sui-a"></div></div><div class="sui-p"><div class="sui-n"></div></div><canvas></canvas>'; i.appendChild(b); const c = b.lastChild; c.width = Math.round(W * Math.max(1, q)); c.height = Math.round(h * Math.max(1, q)); const S = { a: b.querySelector(".sui-a"), n: b.querySelector(".sui-n"), fond: b.firstChild, c, w: W, h }, D = neutre(x); if (D.x == null && SUITES[x.t][2].x) D.x = "Section"; return { f: k => MepSuite.scene(S, D, k), b };
  }
  const arrete = () => { if (!J) return; const j = J; J = null; j.w.cancelAnimationFrame(j.h); clearTimeout(j.a); if (j.S) j.S.b.remove(); };
  function lance(i, x) {
    if (J && J.i === i) return; arrete(); const w = i.ownerDocument.defaultView; if (!i.clientWidth || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const j = J = { i, w, h: 0, a: 0, S: null };
    j.a = setTimeout(() => { if (J !== j) return; try { j.S = scene(i, x); } catch (e) { console.warn(e); return; } const t0 = w.performance.now(), va = n => { if (J !== j) return; if (!i.isConnected) { arrete(); return; } const t = ((n - t0) / 1000 + 0.25) % 3.1; j.S.f(Math.max(0, Math.min(1, (t - 0.25) / 2))); j.h = w.requestAnimationFrame(va); }; j.S.f(0); j.h = w.requestAnimationFrame(va); }, 130);
  }
  const de = b => suiteMini(b.dataset.suite || (b.dataset.n || "").replace(/^mod:suite-/, ""));
  const suit = d => d.addEventListener("pointerover", ev => { const b = ev.target.closest && ev.target.closest("[data-suite],[data-n^='mod:suite-']"), r = b && de(b), i = r && (b.tagName === "I" ? b : b.querySelector("i")); if (i) lance(i, r); else if (!(J && J.i.contains(ev.target))) arrete(); });
  suit(document);
  return { lance, arrete, suit, scene };
})();

/* ---------- le catalogue ---------- */
function ciblesSuite() {               // les sections choisies, celle de l'objet choisi, ou celle qu'on regarde
  const bon = e => e && e !== doc.body && suiteVa(e, genre(e, ajoutDe(selecteur(e)))), l = (sels.length ? sels : [sel]).map(s => { const e = s && trouve(s); return e ? bon(e) ? e : sectionDe(e) : null; }).filter(bon); if (l.length) return [...new Set(l)].map(selecteur);
  const e = section(); return bon(e) ? [selecteur(e)] : [];
}
function poseSuitePrete(d) {
  const l = ciblesSuite(); if (!l.length) { dit("Choisir d'abord une section de la page : c'est elle qui arrivera ainsi.", 6000); return; }
  l.forEach(s => { const it = itemDe(s, true); if (!it) return; if (d) { delete it.c.arr; poseSuite(it.c, d); } else delete it.c.arr; }); if (enApercu || !d) return; const avant = sel;
  setTimeout(() => { const e = trouve(l[0]); if (!e || sel !== avant) return; rubVoulue = "anim"; plisG.arrivee = true; if (!sels.includes(l[0])) choisit(e, false, true); else { signature = ""; peint(); } voirSuite(l[0]); }, 60);
}
(() => {
  const st = document.createElement("style"); st.id = "css-anime-suites"; st.textContent = CSS_SUITE + `.sui-scene{position:absolute!important;left:0;top:0;transform-origin:0 0;overflow:hidden;background:#0b0a10;pointer-events:none}.sui-scene>div{position:absolute;inset:0}.sui-scene>canvas{position:absolute;left:0;top:0;width:100%;height:100%;z-index:3}.sui-a,.sui-n{position:absolute;inset:0}.sui-a{background:linear-gradient(#fff,#fff) 9% 16%/46% 9% no-repeat,linear-gradient(#ffffff99,#ffffff99) 7% 34%/34% 3% no-repeat,linear-gradient(#ffffff99,#ffffff99) 7% 42%/38% 3% no-repeat,linear-gradient(#ffffff99,#ffffff99) 7% 50%/30% 3% no-repeat,linear-gradient(#ffffff99,#ffffff99) 7% 88%/24% 4% no-repeat,radial-gradient(circle at 74% 58%,#ffd23f 0 42px,transparent 43px),linear-gradient(168deg,transparent 62%,#1d1150 62.5%),#5a3bd0}.sui-n{background:linear-gradient(#281467,#281467) 10% 14%/54% 10% no-repeat,linear-gradient(#8f8a9f,#8f8a9f) 92% 40%/30% 3% no-repeat,linear-gradient(#8f8a9f,#8f8a9f) 94% 48%/34% 3% no-repeat,linear-gradient(#8f8a9f,#8f8a9f) 91% 56%/28% 3% no-repeat,conic-gradient(from 150deg at 27% 40%,#e2364a 0 60deg,transparent 60deg) 0 0/100% 84% no-repeat,#f6f1e6}.sui-gene{border-left:3px solid #ffd23f;padding-left:8px}.dec-grille i>.sui-scene,.dec-tete i>.sui-scene{display:block}`; document.head.appendChild(st);
  const mini = `<i class="pf" style="width:52px;height:34px"></i>`, sans = `<i class="pf" style="width:52px;height:34px;background:none;border:2px dashed #9781ff"></i>`;
  ajouteModeles("Scènes au défilement", RECETTES_SUITES.map(([id, nom, d, mots]) => ({ id: "suite-r-" + id, nom, mots: "section arrivée passage transition défilement scroll " + SUITES[d.t][0] + " " + mots, mini, demo: () => voirSuite(ciblesSuite()[0]), fait: () => ({ sorte: "geste", fais: () => poseSuitePrete(d) }) }))
    .concat([{ id: "suite-aucune", nom: "Elle est simplement là", mots: "section arrivée retirer enlever aucune", mini: sans, fait: () => ({ sorte: "geste", fais: () => poseSuitePrete(null) }) }]), "L'arrivée de la section choisie");
})();
