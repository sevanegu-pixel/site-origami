/* Origami Atelier : des réglages au CSS et au HTML posés sur le site.
   Tout ce qui est écrit ici finit dans mise-en-page.json (« out ») : rester compatible avec ce qui est déjà enregistré. */
"use strict";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const copie = o => JSON.parse(JSON.stringify(o || {}));
const COTES = ["haut", "droite", "bas", "gauche"];
const estAjout = s => /^mep-a/.test(s);
const cleAjout = a => `mep-a[data-id="${a.id}"]`;
const estSection = s => /^mep-s\[/.test(s || "");      // une section ajoutée dans l'éditeur
const cleSection = x => `mep-s[data-id="${x.id}"]`;
// une valeur compte-t-elle comme un réglage ? (vide, faux, objet sans rien dedans : non)
const plein = v => v != null && v !== "" && v !== false && (typeof v !== "object" || (Array.isArray(v) ? v.some(x => plein(x)) : Object.keys(v).some(k => plein(v[k]))));

/* ---------- géométrie des bords tordus ---------- */
function alea(g) { let a = (g >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function decalages(b) {               // [[t de 0 à 1, retrait en px], …] le long d'un côté
  if (!b || !b.type || b.type === "droit") return null;
  const inc = b.inc || 0, amp = b.amp == null ? 30 : b.amp, n = Math.max(1, b.n || 6), base = t => inc > 0 ? inc * t : -inc * (1 - t), r = [];
  if (b.type === "penche") return [[0, base(0)], [1, base(1)]];
  if (b.type === "vague") for (let i = 0; i <= 40; i++) { const t = i / 40; r.push([t, base(t) + amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * n * t))]); }
  if (b.type === "zigzag") for (let i = 0; i <= 2 * n; i++) { const t = i / (2 * n); r.push([t, base(t) + (i % 2 ? amp : 0)]); }
  if (b.type === "main") { const h = alea(b.graine || 7); for (let i = 0; i <= n; i++) { const t = i === 0 ? 0 : i === n ? 1 : (i + (h() - 0.5) * 0.7) / n; r.push([t, base(t) + amp * h()]); } }
  if (b.type === "libre") {           // les points se placent à la main : pas de pente en plus
    const pts = (b.pts || []).slice().sort((p, q) => p[0] - q[0]);
    if (!pts.length || pts[0][0] > 0) pts.unshift([0, pts.length ? pts[0][1] : 0]);
    if (pts[pts.length - 1][0] < 1) pts.push([1, pts[pts.length - 1][1]]);
    pts.forEach(p => r.push([p[0], p[1]]));
  }
  return r.map(p => [p[0], Math.max(0, p[1])]);
}
function decoupe(bords) {             // le clip-path d'un élément d'après ses quatre bords
  if (!bords) return "";
  const o = {}; let rien = true;
  COTES.forEach(c => { o[c] = decalages(bords[c]); if (!o[c]) o[c] = [[0, 0], [1, 0]]; else if (o[c].some(p => p[1] >= 0.05)) rien = false; });
  if (rien) return "";      // des bords ramenés à 0 ne découpent rien : un rectangle plein couperait l'ombre au ras du cadre
  const f = v => +v.toFixed(1), pc = t => f(t * 100) + "%", fin = v => v ? `calc(100% - ${f(v)}px)` : "100%", deb = v => f(v) + "px";
  const bout = (a, i) => a[i ? a.length - 1 : 0][1], dedans = a => a.filter(p => p[0] > 0 && p[0] < 1), pts = [];
  pts.push(`${deb(bout(o.gauche, 0))} ${deb(bout(o.haut, 0))}`);
  dedans(o.haut).forEach(p => pts.push(`${pc(p[0])} ${deb(p[1])}`));
  pts.push(`${fin(bout(o.droite, 0))} ${deb(bout(o.haut, 1))}`);
  dedans(o.droite).forEach(p => pts.push(`${fin(p[1])} ${pc(p[0])}`));
  pts.push(`${fin(bout(o.droite, 1))} ${fin(bout(o.bas, 1))}`);
  dedans(o.bas).reverse().forEach(p => pts.push(`${pc(p[0])} ${fin(p[1])}`));
  pts.push(`${deb(bout(o.gauche, 1))} ${fin(bout(o.bas, 0))}`);
  dedans(o.gauche).reverse().forEach(p => pts.push(`${deb(p[1])} ${pc(p[0])}`));
  return `polygon(${pts.join(",")})`;
}
/* Une ligne : ses points (de 0 à 100 dans son cadre), reliés tout droit ou par une courbe (d.courbe ; d.arr : de combien elle s'arrondit,
   100 % d'office). d.tremble : une main qui hésite, en pixels sur ordinateur ; ses écarts sont pris le long de la courbe, entre les points :
   elle garde donc ses arrondis (d.trn : combien d'hésitations d'un point au suivant, 5 d'office ; d.graine : lesquelles). */
function segmentsLigne(d) {           // d'un point au suivant : [départ, deux points de contrôle, arrivée]
  const p = d.pts || [], k = d.courbe ? Math.max(0, d.arr == null || d.arr === "" ? 100 : +d.arr) / 600 : 0;
  return p.slice(1).map((b, i) => { const a = p[i], z = p[i - 1] || a, s = p[i + 2] || b; return [a, [a[0] + (b[0] - z[0]) * k, a[1] + (b[1] - z[1]) * k], [b[0] - (s[0] - a[0]) * k, b[1] - (s[1] - a[1]) * k], b]; });
}
const surLigne = (s, t, courbe) => [0, 1].map(i => { const u = 1 - t; return courbe ? u * u * u * s[0][i] + 3 * u * u * t * s[1][i] + 3 * u * t * t * s[2][i] + t * t * t * s[3][i] : s[0][i] + (s[3][i] - s[0][i]) * t; });
function traceLigne(d, it) {          // le dessin d'une ligne (repère 0 à 100) ; it : ses réglages de place, pour compter son tremblé en pixels
  let segs = segmentsLigne(d); if (!segs.length) return "";
  if (d.tremble > 0) {
    const g = (it && it.d) || {}, W = g.w > 0 ? g.w : 640, H = g.h > 0 ? g.h : 90, h = alea(d.graine || 3), n = Math.max(1, Math.min(40, Math.round(d.trn || 5))), r = [segs[0][0]];
    const ecart = L => (h() - 0.5) * d.tremble * 1.8 / L * 100;
    segs.forEach(s => { for (let j = 1; j < n; j++) { const q = surLigne(s, j / n, d.courbe); r.push([q[0] + ecart(W), q[1] + ecart(H)]); } r.push(s[3]); });
    segs = segmentsLigne({ pts: r, courbe: d.courbe });
  }
  const f = q => `${+q[0].toFixed(2)} ${+q[1].toFixed(2)}`;
  return "M" + f(segs[0][0]) + segs.map(s => d.courbe ? `C${f(s[1])} ${f(s[2])} ${f(s[3])}` : `L${f(s[3])}`).join("");
}
function boiteLigne(d) {              // la place que prend le dessin d'une ligne dans son cadre, sans son tremblé : [gauche, haut, droite, bas], de 0 à 100 (moins, plus : il en sort)
  const qs = (d.pts || []).slice();
  if (d.courbe) segmentsLigne(d).forEach(s => { for (let j = 1; j < 24; j++) qs.push(surLigne(s, j / 24, true)); });
  return [Math.min(...qs.map(q => q[0])), Math.min(...qs.map(q => q[1])), Math.max(...qs.map(q => q[0])), Math.max(...qs.map(q => q[1]))];
}
/* Les sortes de trait (d.trait) : rien : plein ; points et carres (aussi larges que le trait) ; tirets ; longs ; mixte (tiret, point) ; mixte2
   (tiret, deux points) ; perso (d.suite : « 12 6 2 6 », en pixels). d.tl : la longueur d'un tiret, d.te : l'écart entre deux signes, en pixels
   (d'après l'épaisseur, d'office). Les deux sont comptés tels qu'on les voit : des bouts ronds ou carrés, qui dépassent du tiret, sont pris dedans. */
const TRAITS = { points: "Points ronds", carres: "Points carrés", tirets: "Tirets", longs: "Longs tirets", mixte: "Tiret, point", mixte2: "Tiret, point, point", perso: "À ma façon" };
function tiretsLigne(d) {             // { suite : pour stroke-dasharray, bout : la forme des bouts que ce trait impose, tl et te : ses mesures d'office }
  const e = Math.max(0.5, +d.ep || 4), s = d.trait, rond = !d.bouts || d.bouts === "rond", r = {};
  if (!s) return d.tirets > 0 ? { suite: `${d.tirets * 1} ${d.tirets * (d.vides == null ? 1.4 : d.vides)}` } : r;      // les lignes d'avant ces sortes de trait
  r.tl = s === "longs" ? Math.max(24, Math.round(e * 7)) : Math.max(8, Math.round(e * 3));
  r.te = s === "points" ? Math.max(3, Math.round(e * 1.2)) : s === "carres" ? Math.max(2, Math.round(e)) : s === "longs" ? Math.max(8, Math.round(e * 2.5)) : Math.max(5, Math.round(e * 1.8));
  const v = (x, o) => Math.max(0, x == null || x === "" || isNaN(+x) ? o : +x), tl = v(d.tl, r.tl), te = v(d.te, r.te), dep = d.bouts === "butt" ? 0 : e, n = x => +Math.max(0.01, x).toFixed(2);
  if (s === "points") { r.suite = `0.01 ${n(e + te)}`; r.bout = "round"; }
  else if (s === "carres") { r.suite = `${n(e)} ${n(te)}`; r.bout = "butt"; }
  else if (s === "perso") { const q = (String(d.suite || "").match(/\d+(?:[.,]\d+)?/g) || []).slice(0, 12).map(x => +x.replace(",", ".")); if (q.some(x => x > 0)) r.suite = q.join(" "); }
  else {
    const point = dep ? [0.01, n(te + dep)] : [n(e), n(te)];      // le point d'un trait mixte : rond, carré ou coupé net, comme les bouts des tirets
    r.suite = [n(tl - dep), n(te + dep)].concat(s === "mixte" ? point : s === "mixte2" ? point.concat(point) : []).join(" ");
  }
  return r;
}
/* Les dessins du site (un <svg> du gabarit : œil, étoiles, logo, flèches…), réglés par dessins.js. Leurs réglages (c.des) :
     q     leurs pièces, telles que la page les dessine : [[chemin depuis le svg, remplissage, trait, épaisseur du trait, couleur (un arrêt de dégradé), échelle, opacité, opacité du remplissage]…],
           notées avec le premier réglage : la feuille de style s'écrit sans voir la page ; u : unités du dessin dans un pixel d'écran
     coul  { x041354 : neuve } une couleur du dessin, remplacée partout où elle sert
     p     { rang : { f, s, e, o, hide } } une pièce à part : remplissage, trait, épaisseur (en pixels), opacité, masquée (« oui », « non »)
     tr    épaisseur des traits, en % de l'origine ; te, tc, tou : un contour donné aux pièces qui n'en ont pas (pixels, couleur, « d » : dehors)
     st, tl, tv, bt, jt : la sorte de trait, la longueur et l'écart de ses tirets, ses bouts, ses angles ; fo : l'opacité des surfaces ;
     cr    « creux » : seulement les contours (« plein » : les surfaces aussi, au survol d'un dessin creux)
     pc    { rang : la pièce redessinée à la main } ; plus : [les pièces ajoutées] ; t : { rang : ses points, quand le tracé ne dit pas tout }
     html, vb, nom, credit : un autre dessin à la place de celui de la page. fixe : c'est le même, arrêté (le site le faisait bouger, on l'a redessiné) ;
           base : ses pièces, sans celles qu'on y a ajoutées
   c.sv.des, au survol (c.svx.des, et les états) : seulement ce qui change. */
const posesDessin = D => D.html != null ? Object.assign({ h: D.html }, D.vb ? { vb: D.vb } : {}) : Object.assign({}, D.pc ? { p: Object.keys(D.pc).filter(i => (D.q || [])[i]).map(i => [D.q[i][0], D.pc[i]]) } : {}, D.plus ? { a: D.plus } : {});      // ce que la page a à poser (mepDessin, applique.js)
const cleTeinte = v => "x" + String(v || "").replace(/^#/, "").toLowerCase();
const fusionDessin = (a, b) => { const m = Object.assign({}, a, b, { p: {} }); m.coul = Object.assign({}, (a || {}).coul, (b || {}).coul); [a, b].forEach(x => { const p = (x || {}).p || {}; for (const i in p) m.p[i] = Object.assign({}, m.p[i], p[i]); }); return m; };
function alluresDessin(D, M) {         // pour chaque pièce de D.q, ce que les réglages M y changent : { propriété : valeur } (cache : elle ne se voit pas)
  const U = D.u > 0 ? D.u : 1, C = M.coul || {}, net = v => +(+v).toFixed(3);
  return D.q.map(([, f, s, w, a, z], i) => {
    const r = {}, p = (M.p || {})[i] || {}, u = U / (z > 0 ? z : 1);
    if (a) { const n = C[cleTeinte(a)]; if (n) r["stop-color"] = n === "none" ? "transparent" : n; return r; }
    if (p.hide === "oui") r.cache = true;
    const F = p.f || (f && C[cleTeinte(f)]) || "", creux = M.cr === "creux" && !!(f || p.f);
    let S = "", l = null, ajoute = false;
    if (creux) r.fill = "none"; else if (F) r.fill = F;
    if (s) { S = p.s || C[cleTeinte(s)] || ""; l = p.e != null ? p.e * u : M.tr != null && M.tr !== 100 ? w * M.tr / 100 : null; }
    else if (p.s || p.e != null || M.te > 0 || creux) {      // un contour que le dessin n'avait pas
      l = (p.e != null ? +p.e : M.te > 0 ? +M.te : 1.5) * u; ajoute = l > 0; S = p.s || M.tc || (creux ? F || (/^#/.test(f) ? f : "") : "") || "currentColor";
      if (ajoute && M.tou === "d" && !creux) { l *= 2; r["paint-order"] = "stroke"; }      // dehors : la surface recouvre la moitié du dedans
      if (!ajoute) l = null;
    }
    if (S && (s || ajoute)) r.stroke = S;
    if (l != null) r["stroke-width"] = net(l);
    if (s || ajoute) {
      const e = l != null ? l : w, t = M.st && e > 0 ? tiretsLigne({ ep: e / u, trait: M.st, tl: M.tl, te: M.tv, bouts: M.bt === "butt" ? "butt" : M.bt === "square" ? "square" : "rond" }) : null;
      if (t && t.suite) r["stroke-dasharray"] = t.suite.split(" ").map(v => net(v * u)).join(" ");
      if (t && t.bout) r["stroke-linecap"] = t.bout; else if (M.bt || t) r["stroke-linecap"] = M.bt || "round";
      if (M.jt || ajoute) r["stroke-linejoin"] = M.jt || "round";
    }
    if (M.fo != null && !creux && (f || p.f)) r["fill-opacity"] = net(M.fo);
    if (p.o != null) r.opacity = net(p.o);
    return r;
  });
}
const CONTOUR_DESSIN = ["stroke", "stroke-linejoin", "stroke-linecap", "stroke-dasharray", "paint-order"];
const nuDessin = (q, k) => k === "fill" ? q[1] || "none" : k === "stroke" ? q[2] || "none" : k === "stroke-width" ? (q[2] ? q[3] : 0) : k === "stop-color" ? q[4] : k === "opacity" ? q[6] || 1 : k === "fill-opacity" ? q[7] || 1 : { "stroke-dasharray": "none", "stroke-linecap": "butt", "stroke-linejoin": "miter", "paint-order": "normal" }[k];      // ce que la page dessinait
/* La feuille d'un dessin. ou : le sélecteur de son svg ; etats : ses autres allures [{ ou, v : ce qui y change, u : la durée et l'allure du
   passage, r : son retard, a : le passage s'écrit dans l'état (au survol d'un autre objet) }]. Une pièce qui paraît ou s'en va se fond
   (opacité) ; un contour qui vient au survol pousse depuis rien. */
function cssDessin(ou, D, etats) {
  if (!D || !Array.isArray(D.q)) return "";
  const N = alluresDessin(D, D), E = (etats || []).filter(e => e.v && plein(e.v)).map(e => ({ e, L: alluresDessin(D, fusionDessin(D, e.v)) })), tous = [N].concat(E.map(x => x.L)), passe = {};
  D.q.forEach((q, i) => {
    const caches = tous.filter(L => L[i].cache).length;
    tous.forEach(L => { if (!L[i].cache) return; if (caches === tous.length) L[i] = { display: "none" }; else { L[i].opacity = 0; delete L[i].cache; } });
    if (!q[2] && !N[i].stroke && !N[i].display) { const x = E.find(x => x.L[i].stroke); if (x) { CONTOUR_DESSIN.forEach(k => { if (x.L[i][k] != null) N[i][k] = x.L[i][k]; }); N[i]["stroke-width"] = 0; } }
  });
  const passages = (u, r) => "transition:" + ["fill", "stroke", "stroke-width", "stroke-dasharray", "fill-opacity", "opacity", "stop-color"].map(k => `${k} ${u}${r ? ` ${r}ms` : ""}`).join(",") + I;
  const regles = (ou, L, plus) => { const G = new Map(); L.forEach((r, i) => { let d = ""; for (const k in r) d += `${k}:${r[k]}` + I; if (plus) d += plus(i, d); if (d) G.set(d, (G.get(d) || []).concat(ou + D.q[i][0])); }); return [...G].map(([d, l]) => `${l.join(",")}{${d}}`).join(""); };
  const suite = E.map(({ e, L }) => regles(e.ou, L.map((r, i) => {
    const x = {}, n = N[i]; for (const k in r) if (r[k] !== n[k]) x[k] = r[k];
    for (const k in n) if (!(k in r) && (D.q[i][2] || !CONTOUR_DESSIN.includes(k))) x[k] = nuDessin(D.q[i], k);
    return x;
  }), (i, d) => { if (!d || !e.u) return ""; passe[i] = passe[i] || e.u; return e.a ? passages(e.u, e.r) : e.r ? `transition-delay:${e.r}ms` + I : ""; }));
  return regles(ou, N, i => passe[i] ? passages(passe[i]) : "") + suite.join("");
}
/* Les formes de découpe toutes faites (en plus des bords tordus). */
const etoile = (n, creux) => { const p = []; for (let i = 0; i < 2 * n; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? creux : 50; p.push(`${+(50 + r * Math.cos(a)).toFixed(1)}% ${+(50 + r * Math.sin(a)).toFixed(1)}%`); } return `polygon(${p.join(",")})`; };
const FORMES = {
  ellipse: ["Ovale", "ellipse(50% 50% at 50% 50%)"],
  triangle: ["Triangle", "polygon(50% 0,100% 100%,0 100%)"],
  triangleBas: ["Triangle vers le bas", "polygon(0 0,100% 0,50% 100%)"],
  triangleDroit: ["Triangle rectangle", "polygon(0 0,100% 100%,0 100%)"],
  losange: ["Losange", "polygon(50% 0,100% 50%,50% 100%,0 50%)"],
  pentagone: ["Pentagone", "polygon(50% 0,100% 38%,81% 100%,19% 100%,0 38%)"],
  hexagone: ["Hexagone", "polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)"],
  octogone: ["Octogone", "polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)"],
  etoile: ["Étoile", etoile(5, 20)],
  etoile4: ["Étoile à 4 branches", etoile(4, 17)],
  soleil: ["Soleil", etoile(12, 36)],
  eclat: ["Éclat", etoile(16, 41)],
  croix: ["Croix", "polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)"],
  fleche: ["Flèche à droite", "polygon(0 25%,60% 25%,60% 0,100% 50%,60% 100%,60% 75%,0 75%)"],
  flecheGauche: ["Flèche à gauche", "polygon(100% 25%,40% 25%,40% 0,0 50%,40% 100%,40% 75%,100% 75%)"],
  chevron: ["Chevron", "polygon(0 0,75% 0,100% 50%,75% 100%,0 100%,25% 50%)"],
  parallelogramme: ["Parallélogramme", "polygon(18% 0,100% 0,82% 100%,0 100%)"],
  trapeze: ["Trapèze", "polygon(18% 0,82% 0,100% 100%,0 100%)"],
  bulle: ["Bulle", "polygon(0 0,100% 0,100% 76%,42% 76%,22% 100%,26% 76%,0 76%)"],
  drapeau: ["Fanion", "polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)"],
  dechire: ["Papier déchiré", "polygon(0 4%,9% 0,21% 5%,33% 1%,47% 6%,58% 2%,71% 6%,84% 1%,100% 5%,98% 30%,100% 55%,97% 78%,100% 96%,87% 100%,74% 95%,61% 100%,49% 94%,36% 99%,22% 95%,10% 100%,0 95%,3% 70%,0 48%,2% 24%)"],
};
/* Une forme dessinée à la main (g.forme = "perso", g.tr ; decouper.js) : ses points, dans l'ordre, de 0 à 100 dans le cadre de l'objet.
     un point : [x, y] un angle, arrondi comme les autres (tr.r, de 0 à 100) ; [x, y, r] un angle à son arrondi à lui ;
                [x, y, "c", x1, y1, x2, y2] une courbe : la tige d'avant, la tige d'après.
     L'arrondi est une part du plus long arc possible (100 : il va jusqu'au milieu du plus petit des deux côtés).
     tr.l, tr.h : la taille du cadre, en pixels, quand la forme a été dessinée : les arrondis y sont de vrais arcs de cercle. Un objet dont on
     connaît la largeur et la hauteur garde ses arcs quand on l'étire (tailleTrace).
     tr.trm, tr.trn, tr.gr : une main qui hésite (de combien de pixels, combien de fois d'un point au suivant, laquelle).
     tr.fon, tr.ron, tr.ond, tr.ondt : les effets du bord (voir masqueBord) ; tr.au : la flèche qui les fait s'éteindre (voir forceAu).
     tr.m : ses autres morceaux, chacun une liste de points comme tr.p : là où deux morceaux se recouvrent, c'est un trou (un trou dans un trou
     redevient plein) ; à côté, c'est un îlot. Les points se comptent à la suite, d'un morceau au suivant (ouPoint).
   Elle sort en polygone, en % : elle suit donc la taille de l'objet sur tous les écrans. */
const estCourbe = p => p[2] === "c";
const surCourbe = (a, b, c, d, t) => { const u = 1 - t; return [0, 1].map(i => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i]); };
const morceauxForme = tr => [tr.p || []].concat(Array.isArray(tr.m) ? tr.m : []);      // ses contours : le premier, puis les autres
function ouPoint(tr, i) {             // le point de rang i, tous morceaux à la suite : { P : son morceau, j : son rang dedans, n : combien ils y sont, m : le rang du morceau, d : le rang de son premier point }
  let d = 0; const l = morceauxForme(tr);
  for (let m = 0; m < l.length; m++) { if (i >= 0 && i < d + l[m].length) return { P: l[m], j: i - d, n: l[m].length, m, d }; d += l[m].length; }
  return null;
}
const lePoint = (tr, i) => { const o = ouPoint(tr, i); return o ? o.P[o.j] : undefined; };
const tousPoints = tr => [].concat(...morceauxForme(tr));
function coupeCourbe(k, t) {          // une courbe coupée en deux à l'endroit t : [celle d'avant, celle d'après]
  const m = (a, b) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ab = m(k[0], k[1]), bc = m(k[1], k[2]), cd = m(k[2], k[3]), u = m(ab, bc), v = m(bc, cd), z = m(u, v);
  return [[k[0], ab, u, z], [z, v, cd, k[3]]];
}
function cotesForme(tr, P) {          // les côtés d'un morceau (le premier, d'office), d'un point au suivant, une fois les angles arrondis : { i : après quel point, k : [départ, tige, tige, arrivée], coin : l'arrondi du point i }
  P = P || tr.p || []; const n = P.length, L = tr.l > 0 ? tr.l : 100, H = tr.h > 0 ? tr.h : 100, r = [], pres = (a, b) => Math.abs(a[0] - b[0]) < 0.004 && Math.abs(a[1] - b[1]) < 0.004;
  const long = (a, b) => Math.hypot((b[0] - a[0]) / 100 * L, (b[1] - a[1]) / 100 * H), vers = (a, b, d) => { const l = long(a, b) || 1; return [a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l]; };
  const cotes = P.map((p, i) => { const q = P[(i + 1) % n], k = [p, estCourbe(p) ? [p[5], p[6]] : p, estCourbe(q) ? [q[3], q[4]] : q, q].map(v => [v[0], v[1]]); return { k, droit: pres(k[0], k[1]) && pres(k[2], k[3]) }; });
  const pas = 24, longs = cotes.map(c => { if (c.droit) return long(c.k[0], c.k[3]); let s = 0, a = c.k[0]; for (let j = 1; j <= pas; j++) { const b = surCourbe(...c.k, j / pas); s += long(a, b); a = b; } return s; });
  const place = (c, l, d) => {        // l'endroit d'un côté, à la distance d de son départ (d < 0 : de son arrivée)
    if (c.droit) return d < 0 ? 1 + d / l : d / l;
    const fin = d < 0, but = Math.abs(d); let s = 0, a = c.k[fin ? 3 : 0]; for (let j = 1; j <= pas; j++) { const b = surCourbe(...c.k, fin ? 1 - j / pas : j / pas), e = long(a, b); if (s + e >= but) { const t = (j - 1 + (but - s) / (e || 1)) / pas; return fin ? 1 - t : t; } s += e; a = b; } return fin ? 0 : 1;
  };
  const coins = P.map((p, i) => {     // l'arrondi de chaque angle, aussi au bout d'une courbe : là où il commence, là où il finit
    const h_ = (i - 1 + n) % n, a = cotes[h_], b = cotes[i], v = typeof p[2] === "number" ? p[2] : +tr.r || 0;
    if (estCourbe(p) || !(v > 0) || n < 3) return null;
    const la = longs[h_], lb = longs[i], d = Math.min(la, lb) / 2 * Math.min(100, v) / 100; if (d < 0.1) return null;
    const A = a.droit ? vers(p, a.k[0], d) : surCourbe(...a.k, place(a, la, -d)), B = b.droit ? vers(p, b.k[3], d) : surCourbe(...b.k, place(b, lb, d));
    const ta = a.droit ? A : vers(p, A, d), tb = b.droit ? B : vers(p, B, d), cs = ((ta[0] - p[0]) * (tb[0] - p[0]) * L * L + (ta[1] - p[1]) * (tb[1] - p[1]) * H * H) / 1e4 / (d * d), phi = Math.PI - Math.acos(Math.max(-1, Math.min(1, cs))); if (phi < 0.02) return null;
    const h = d * (4 / 3) * Math.tan(phi / 4) / Math.tan(phi / 2);
    if (a.droit && b.droit) return [A, vers(p, a.k[0], d - h), vers(p, b.k[3], d - h), B];
    const tige = (c, l, o, s) => { if (c.droit) return vers(p, s > 0 ? c.k[3] : c.k[0], d - h); const t = place(c, l, s * d), e = 1e-3, x = surCourbe(...c.k, Math.max(0, Math.min(1, t - s * e))), g = long(o, x) || 1; return [o[0] + (x[0] - o[0]) * h / g, o[1] + (x[1] - o[1]) * h / g]; };      // au bout d'une courbe, l'arrondi part dans la direction qu'elle a là
    return [A, tige(a, la, A, -1), tige(b, lb, B, 1), B];
  });
  P.forEach((p, i) => {
    const s = coins[(i + 1) % n], o = coins[i], c = cotes[i];
    if (o) r.push({ i, k: o, coin: true });
    if (c.droit) { const a = o ? o[3] : c.k[0], d = s ? s[0] : c.k[3]; r.push({ i, k: [a, a, d, d], droit: true }); return; }
    let k = c.k; const l = longs[i], t0 = o ? place(c, l, Math.min(longs[(i - 1 + n) % n], l) / 2 * Math.min(100, typeof p[2] === "number" ? p[2] : +tr.r || 0) / 100) : 0, q = P[(i + 1) % n], t1 = s ? place(c, l, -Math.min(l, longs[(i + 1) % n]) / 2 * Math.min(100, typeof q[2] === "number" ? q[2] : +tr.r || 0) / 100) : 1;
    if (t1 < 1) k = coupeCourbe(k, t1)[0]; if (t0 > 0) k = coupeCourbe(k, Math.min(1, t0 / (t1 || 1)))[1];
    r.push({ i, k, droit: false });
  });
  return r;
}
const tousCotes = tr => { let d = 0; return [].concat(...morceauxForme(tr).map((P, m) => { const l = cotesForme(tr, P).map(c => Object.assign(c, { i: c.i + d, m })); d += P.length; return l; })); };      // ceux de tous ses morceaux, au même compte que ouPoint
/* La flèche d'effet (tr.au, decouper.js) : { a, b : son départ et son arrivée, [x, y] en % du cadre ; c : la courbe, [x1, y1, x2, y2] comme une
     transition CSS ; trm, fon, ron, ond : vrai pour chaque effet du bord qu'elle commande }. Au départ et avant, l'effet est entier ; à l'arrivée
     et après, il est éteint ; entre les deux, la courbe dit à quelle vitesse il s'éteint. Les effets qu'elle ne commande pas restent entiers. */
const COURBES_AU = { lin: [0, 0, 1, 1], doux: [0.42, 0, 0.58, 1], vite: [0, 0.7, 0.3, 1], tient: [0.7, 0, 1, 0.3] };
const auDe = (tr, k) => { const u = tr && tr.au; return u && Array.isArray(u.a) && Array.isArray(u.b) && (!k || u[k]) ? u : null; };
function courbeAu(c) {                 // t (0 au départ, 1 à l'arrivée) → la part de l'effet qui s'est éteinte (0 à 1)
  const [x1, y1, x2, y2] = Array.isArray(c) && c.length === 4 && c.every(v => isFinite(v)) ? c.map(Number) : COURBES_AU.lin, b = (p, q, s) => 3 * p * s * (1 - s) * (1 - s) + 3 * q * s * s * (1 - s) + s * s * s;
  return t => { if (t <= 0) return 0; if (t >= 1) return 1; let a = 0, z = 1, s = t; for (let i = 0; i < 30; i++) { s = (a + z) / 2; if (b(Math.min(1, Math.max(0, x1)), Math.min(1, Math.max(0, x2)), s) < t) a = s; else z = s; } return Math.min(1, Math.max(0, b(y1, y2, s))); };
}
function forceAu(u, L, H) {            // la place d'un point (en %) le long de la flèche, de 0 à 1, et la force de l'effet qui y reste
  const ax = u.a[0] / 100 * L, ay = u.a[1] / 100 * H, dx = u.b[0] / 100 * L - ax, dy = u.b[1] / 100 * H - ay, l2 = dx * dx + dy * dy || 1, e = courbeAu(u.c);
  const t = q => Math.min(1, Math.max(0, ((q[0] / 100 * L - ax) * dx + (q[1] / 100 * H - ay) * dy) / l2));
  return { t, k: v => 1 - e(v), en: q => 1 - e(t(q)), px: [ax, ay, ax + dx, ay + dy] };
}
function contourForme(tr, m) {        // un morceau (le premier, d'office) en une suite de points serrés ; m : son rang
  const L = tr.l > 0 ? tr.l : 300, H = tr.h > 0 ? tr.h : 300, h = alea((tr.gr || 5) + 7919 * (m || 0)), amp = +tr.trm || 0, n = Math.max(1, Math.min(40, Math.round(tr.trn || 5))), r = [];
  const au = amp && auDe(tr, "trm") ? forceAu(tr.au, L, H) : null;      // le tremblé suit la flèche d'effet : chaque point tremble selon sa place
  const ecart = (v, q) => (h() - 0.5) * amp * (au ? au.en(q) : 1) * 1.8 / v * 100;
  cotesForme(tr, morceauxForme(tr)[m || 0]).forEach(({ k, droit, coin }) => {
    if (droit && !amp) { r.push(k[0]); return; }
    const l = [0, 1, 2].reduce((s, j) => s + Math.hypot((k[j + 1][0] - k[j][0]) / 100 * L, (k[j + 1][1] - k[j][1]) / 100 * H), 0), pas = amp && !coin ? n : Math.max(3, Math.min(28, Math.ceil(l / 7)));
    for (let j = 0; j < pas; j++) { const q = surCourbe(...k, j / pas); r.push(amp ? [q[0] + ecart(L, q), q[1] + ecart(H, q)] : q); }
  });
  return r;
}
const tailleTrace = (tr, g) => g && g.w > 0 && g.h > 0 && !g.hp ? Object.assign({}, tr, { l: g.w, h: g.h }) : tr;
const contoursForme = tr => morceauxForme(tr).map((P, m) => P.length > 2 ? contourForme(tr, m) : []).filter(c => c.length > 2);
/* Plusieurs morceaux dans un seul polygone : d'un morceau au suivant, un pont sans largeur (aller et retour par le même chemin, entre leurs deux
   points les plus proches). La règle « evenodd » ne voit pas les ponts et vide ce que deux morceaux couvrent ensemble. */
function relieContours(l) {
  let r = l[0].slice();
  l.slice(1).forEach(c => {
    let b = [Infinity, 0, 0]; const pa = Math.max(1, Math.floor(r.length / 240)), pc = Math.max(1, Math.floor(c.length / 60));
    for (let i = 0; i < r.length; i += pa) for (let j = 0; j < c.length; j += pc) { const d = (r[i][0] - c[j][0]) ** 2 + (r[i][1] - c[j][1]) ** 2; if (d < b[0]) b = [d, i, j]; }
    r = r.slice(0, b[1] + 1).concat(c.slice(b[2]), c.slice(0, b[2] + 1), r.slice(b[1]));
  });
  return r;
}
const enPourcents = q => `${+q[0].toFixed(2)}% ${+q[1].toFixed(2)}%`;
const traceForme = (tr, g) => { const l = tr && (tr.p || []).length > 2 ? contoursForme(tailleTrace(tr, g)) : []; return !l.length ? "" : l.length < 2 ? `polygon(${l[0].map(enPourcents).join(",")})` : `polygon(evenodd,${relieContours(l.map(c => c.map(q => q.map(v => +v.toFixed(2))))).map(enPourcents).join(",")})`; };
/* Les effets du bord d'une forme dessinée, en pixels : tr.fon (fondre), tr.ron (ronger), tr.ond et tr.ondt (onduler, et la taille des ondes),
     avec la même main que le tremblé (tr.gr). Ils passent par un masque posé sous la découpe : il rentre d'autant dans la forme, la découpe ne le
     coupe donc jamais net. Une bande pleine tout autour du cadre garde les côtés de l'objet tels quels : seul le contour dessiné se fond ou s'effrite. */
const aBordFx = tr => !!tr && ["fon", "ron", "ond"].some(k => +tr[k] > 0);
function masqueBord(cp, tr, g, z) {    // cp : la découpe telle qu'elle s'écrit (polygone en %) ; z : le zoom de l'image qui la porte
  const m = /^polygon\((?:evenodd,)?(.*)\)$/.exec(cp || ""); if (!aBordFx(tr) || !m) return "";
  const P = m[1].split(",").map(q => q.trim().split(/\s+/).map(parseFloat)); if (P.length < 3 || P.some(q => q.length !== 2 || q.some(v => !isFinite(v)))) return "";
  const T = tailleTrace(tr, g), W = Math.round(T.l > 0 ? T.l : 300), H = Math.round(T.h > 0 ? T.h : 300), k = 1 / (z || 1), lim = (v, a) => Math.max(0, Math.min(a, +v || 0)) * k;
  const fon = lim(tr.fon, 200), ron = lim(tr.ron, 80), ond = lim(tr.ond, 120), ondt = Math.max(10, Math.min(600, +tr.ondt || 120)) * k, graine = ((tr.gr || 5) >>> 0) % 9973;
  const B = Math.ceil(fon * 2.6 + (ron + ond) * 1.75 + 10);
  let f = "";
  if (ond) f += `<feTurbulence type='fractalNoise' baseFrequency='${n3(1 / ondt)}' numOctaves='2' seed='${graine}' result='o'/>`;
  if (ron) f += `<feTurbulence type='fractalNoise' baseFrequency='${n3(Math.min(0.9, 2.2 / Math.max(2, ron)))}' numOctaves='3' seed='${graine + 1}' result='r'/>`;
  const chaine = (fo, ro, on, x, net) => {      // les effets d'une force donnée, de SourceAlpha jusqu'à « x »
    const rentre = fo * 0.6 + (ro + on) * 0.75; let h = "", cur = "SourceAlpha";
    if (net && !fo && !ro && !on) return `<feOffset in='SourceAlpha' result='${x}'/>`;      // sans effet : le contour net de la découpe
    if (rentre > 0.05) { h += `<feMorphology in='${cur}' operator='erode' radius='${n3(rentre)}' result='${x}a'/>`; cur = x + "a"; }
    if (on) { h += `<feDisplacementMap in='${cur}' in2='o' scale='${n3(on * 2.4)}' xChannelSelector='R' yChannelSelector='G' result='${x}b'/>`; cur = x + "b"; }
    if (ro) { h += `<feDisplacementMap in='${cur}' in2='r' scale='${n3(ro * 2.4)}' xChannelSelector='G' yChannelSelector='B' result='${x}c'/>`; cur = x + "c"; }
    return h + `<feGaussianBlur in='${cur}' stdDeviation='${n3(fo ? fo / 3 : 0.6)}' result='${x}'/>`;      // sans fondu, un soupçon de flou lisse le bord que le bruit a crénelé
  };
  const u = auDe(tr), suit = u ? ["fon", "ron", "ond"].filter(x => u[x] && +tr[x] > 0) : [];
  let fond = "#fff", defs = "";
  if (!suit.length) f += chaine(fon, ron, ond, "fin");
  else {
    /* La flèche : l'effet se calcule à NIV forces (de rien à entier) ; chacune ne se voit que là où la flèche lui donne sa force, en fondu
       avec ses voisines. La place le long de la flèche voyage dans le rouge de la forme (un dégradé), la courbe dans une table : tout tient
       dans un seul filtre, sans image ni script, qui se calcule pareil dans Chromium et dans le moteur de Safari. */
    const NIV = 6, A = forceAu(u, W, H), [x1, y1, x2, y2] = A.px.map(n3), part = (x, j) => (suit.includes(x) ? j / (NIV - 1) : 1);
    defs = `<linearGradient id='t' gradientUnits='userSpaceOnUse' x1='${x1}' y1='${y1}' x2='${x2 === x1 && y2 === y1 ? x1 + 1 : x2}' y2='${y2}'><stop offset='0' stop-color='#000'/><stop offset='1' stop-color='#f00'/></linearGradient>`; fond = "url(#t)";
    f += `<feColorMatrix in='SourceGraphic' type='matrix' values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0' result='tt'/>`;
    for (let j = 0; j < NIV; j++) {
      const poids = Array.from({ length: 65 }, (x, i) => n3(Math.max(0, 1 - Math.abs(A.k(i / 64) * (NIV - 1) - j)))).join(" ");
      f += chaine(fon * part("fon", j), ron * part("ron", j), ond * part("ond", j), "n" + j, true)
        + `<feComponentTransfer in='tt' result='w${j}'><feFuncA type='table' tableValues='${poids}'/></feComponentTransfer>`
        + `<feComposite in='n${j}' in2='w${j}' operator='arithmetic' k1='1' result='p${j}'/>` + (j ? `<feComposite in='p${j}' in2='s${j - 1}' operator='arithmetic' k2='1' k3='1' result='s${j}'/>` : `<feOffset in='p0' result='s0'/>`);
    }
  }
  const pres = (+tr.trm || 0) * 0.9 * k + 1, colle = (v, L) => v < pres ? 0 : v > L - pres ? L : v;      // un côté du cadre que le tremblé a fait hésiter reste collé à la bande : il ne se fond pas
  const pts = P.map(q => `${n3(colle(q[0] / 100 * W, W))},${n3(colle(q[1] / 100 * H, H))}`).join(" ");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'>${defs}<filter id='b' filterUnits='userSpaceOnUse' x='${-B}' y='${-B}' width='${W + 2 * B}' height='${H + 2 * B}' color-interpolation-filters='sRGB'>${f}</filter>`
    + `<g filter='url(#b)' fill='${fond}'><path fill-rule='evenodd' d='M${-B} ${-B}H${W + B}V${H + B}H${-B}ZM0 0V${H}H${W}V0Z'/><polygon${/^polygon\(evenodd/.test(cp) ? " fill-rule='evenodd'" : ""} points='${pts}'/></g></svg>`;
  const url = `url("data:image/svg+xml,${svg.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
  return [["mask-image", url], ["mask-size", "100% 100%"], ["mask-repeat", "no-repeat"], ["mask-position", "0 0"], ["mask-origin", "border-box"]].map(([a, v]) => `-webkit-${a}:${v}!important;${a}:${v}` + I).join("") + "mask-mode:alpha" + I;
}
const coupeDe = g => g.forme === "sans" ? "none" : g.forme === "coins" ? coupeCoins(g.cn) : g.forme === "perso" ? traceForme(g.tr, g) || decoupe(g.bords) : g.forme && FORMES[g.forme] ? FORMES[g.forme][1] : decoupe(g.bords);      // la découpe d'un objet ; « sans » : celle que le gabarit lui donnait s'en va
/* Une bordure sur un objet découpé (c.bd) suit sa découpe. La bordure de CSS reste là pour la place qu'elle prend, mais ne se peint plus (border-image
   transparente, écrite assez fort pour tenir au survol, dont le raccourci « border: » la remettrait). Le contour de la découpe se peint de deux façons :
   - un calque posé par-dessus l'objet (::after, ou ::before quand ::after sert déjà) : un aplat de la couleur de la bordure (--mep-bc, qui change
     aussi au survol), masqué par un dessin SVG du contour. C'est le cas des objets ajoutés et des éléments du site qui peuvent le porter ;
   - un filtre SVG (feImage) qui pose le dessin du contour sur l'objet : pour une image ou une vidéo du site, qui n'ont pas de calque à elles, et pour
     un élément du site dont les calques sont pris ou qui couperait le sien (it.pa, noté par calquesLibres, editeur.js). Un filtre passe avant la découpe :
     elle le coupe donc comme le reste. Sa couleur est écrite dans le dessin : au survol, un second filtre prend la couleur du survol.
   Dans les deux cas le trait est deux fois plus épais que la bordure et centré sur le bord : la découpe en garde la moitié intérieure, comme une bordure
   de CSS reste dans le cadre. Il garde son épaisseur quand l'objet change de taille (non-scaling-stroke, dessin sans taille à lui). */
const SANS_CALQUE = /^(IMG|VIDEO|AUDIO|IFRAME|CANVAS|INPUT|TEXTAREA|SELECT|OBJECT|EMBED|PICTURE|BR|HR|svg)$/i;
function cheminDecoupe(g, W, H, Z) {   // la découpe d'un objet (placé selon g, W × H pixels) en chemin SVG, de 0 à 100 dans les deux sens ; rien si elle ne se lit pas. Z : [zoom, [x, y]] d'une image du site grossie (formeZoom)
  if (!g || g.forme === "sans") return "";
  const f = v => +v.toFixed(2), z = Z ? Z[0] : 1, va = (v, i) => Z ? Z[1][i] + (v - Z[1][i]) / z : v, suite = l => "M" + l.map(q => `${f(va(q[0], 0))} ${f(va(q[1], 1))}`).join("L") + "Z";
  if (g.forme === "perso" && g.tr && (g.tr.p || []).length > 2) { const l = contoursForme(tailleTrace(g.tr, g)); if (l.length) return l.map(suite).join(""); }
  if (g.forme === "coins") return suite(traceCoins(g.cn, W, H));      // des coins travaillés (plus-bords.js)
  const cp = coupeDe(g); if (!cp || cp === "none") return "";
  const val = (t, L) => { let m; t = t.trim();
    if ((m = /^(-?[\d.]+)%$/.exec(t))) return +m[1];
    if ((m = /^(-?[\d.]+)(px)?$/.exec(t))) return +m[1] / L * 100;
    if ((m = /^calc\(100% - (-?[\d.]+)px\)$/.exec(t))) return 100 - +m[1] / L * 100;
    return null; };
  let m = /^ellipse\(\s*(\S+)\s+(\S+)\s+at\s+(\S+)\s+(\S+)\s*\)$/.exec(cp);
  if (m) { let [rx, ry, cx, cy] = [val(m[1], W), val(m[2], H), val(m[3], W), val(m[4], H)]; if ([rx, ry, cx, cy].some(v => v == null)) return ""; cx = va(cx, 0); cy = va(cy, 1); rx /= z; ry /= z; return `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`; }
  m = /^polygon\((.*)\)$/.exec(cp); if (!m || /^\s*evenodd/.test(m[1])) return "";      // plusieurs morceaux reliés par des ponts : seules les formes dessinées (plus haut) les donnent à part
  const P = coupeHaut(m[1], /,/).map(q => { const x = coupeHaut(q, /\s/); return x.length === 2 ? [val(x[0], W), val(x[1], H)] : [null]; });
  return P.length > 2 && P.every(q => q[0] != null && q[1] != null) ? suite(P) : "";
}
const enDonnee = svg => `data:image/svg+xml,${svg.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/'/g, "%27").replace(/"/g, "%22")}`;
function traitDecoupe(b, d, e, couleur) {      // le dessin du contour d : un trait d'épaisseur 2e (la moitié se voit), plein, en tirets ou en points
  const tirets = b.s === "dashed" ? ` stroke-dasharray='${n3(e * 3)} ${n3(e * 2)}'` : b.s === "dotted" ? ` stroke-dasharray='0 ${n3(e * 3)}' stroke-linecap='round'` : "";
  return `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='${couleur}' stroke-width='${n3(e * 2)}' stroke-linejoin='round'${tirets} vector-effect='non-scaling-stroke'/></svg>`;
}
function filtreTrait(svg) {            // → { id, svg } : le filtre qui pose ce dessin sur l'objet, à sa taille
  const u = enDonnee(svg), corps = `<filter id='ID' x='0' y='0' width='1' height='1' primitiveUnits='objectBoundingBox' color-interpolation-filters='sRGB'><feImage href='${u}' xlink:href='${u}' x='0' y='0' width='1' height='1' preserveAspectRatio='none' result='k'/><feMerge><feMergeNode in='SourceGraphic'/><feMergeNode in='k'/></feMerge></filter>`, id = "mep-bd-" + hashTexte(corps);
  return { id, svg: corps.replace("id='ID'", `id='${id}'`) };
}
/* Pour une place x de l'objet s : ce que sa bordure devient. libres : 1 si ::after est libre, 2 si ::before l'est ; dedans : la découpe et la bordure ont passé
   à son contenu (ombreDecoupee) ; o : { loupe : une image du site grossie dans son cadre, sv : son survol, filtres : où poser les filtres SVG }. */
function bordSuitDecoupe(s, x, it, c, libres, dedans, o) {
  const b = c.bd, g = x.g || {}; if (!b || !(b.e > 0) || b.s === "none" || b.s === "hidden") return "";
  const coupe = !estAjout(s) && c.dep && c.dep !== "visible", calque = libres & 3 && !coupe && !o.loupe, filtre = !estAjout(s) && (it.pa & 8) && !calque;      // un élément du site qui coupe ce qui dépasse couperait son calque
  if (!calque && !filtre) return "";
  const T = it.tb || [], W = g.w > 0 ? g.w : (it.d || {}).w > 0 ? it.d.w : T[0] > 0 ? T[0] : 300, H = g.h > 0 ? g.h : (it.d || {}).h > 0 ? it.d.h : T[1] > 0 ? T[1] : 300;
  const z = o.loupe ? zoomImage(c) : 0, d = cheminDecoupe(g, W, H, z ? [z, pointCadre(c)] : null); if (!d) return "";
  const e = +b.e / (z || 1), sel = `${s}${x.sel}`, rien = `html:not(#_):not(#_) ${sel}${dedans ? ">*" : ""}{border-image:linear-gradient(#0000,#0000) 1${I}}`;
  if (filtre) {
    const pose = col => { const F = filtreTrait(traitDecoupe(b, d, e, col)); o.filtres[F.id] = F.svg; return `url(#${F.id})`; };
    const ses = listeFiltres(c), gab = !ses.length && !(c.fil && Object.keys(c.fil).some(k => c.fil[k] != null)) ? it.gf || "" : "", reste = ses.length ? ses.join(" ") : gab;      // ses filtres à lui, sinon ceux du gabarit (it.gf), que le nôtre ne doit pas chasser
    const col = (bdDeg(b) && teinteNue(arretsDeg(b.deg)[0][0]).c) || b.c || c.color || "#000", vf = (l, u) => `-webkit-filter:${u}${l ? " " + l : ""}${I}filter:${u}${l ? " " + l : ""}${I}`;
    let r = rien + `${sel}{${vf(reste, pose(col))}}`;
    const sv = o.sv; if (sv) {      // au survol : la couleur du survol, et les filtres du survol s'il en a
      const cs = (sv.bd && bdDeg(sv.bd) && teinteNue(arretsDeg(sv.bd.deg)[0][0]).c) || sv.bdc || (sv.bd && sv.bd.c) || col, ds = /(?:^|;)filter:([^;!]*)/.exec(declSurvol(sv, c));
      if (cs !== col || ds) r += `html:not(.mep-edit) ${sel}:hover{${vf(ds ? ds[1].trim().replace(/^none$/, "") : reste, pose(cs))}}`;
    }
    return r;
  }
  const q = libres & 1 ? "::after" : "::before", cote = k => { const v = dedans ? 0 : coteBd(b, k).e / (z || 1); return v ? `-${v}px` : "0"; };
  const url = `url("${enDonnee(traitDecoupe(b, d, e, "#000"))}")`, cp = coupeDe(g);
  const ici = (it.pa & 4 ? "position:relative" + I : "") + (estAjout(s) && !dedans ? "overflow:visible" + I : "");      // « coupé au bord » couperait le calque au ras de la bordure : la découpe, elle, coupe déjà tout ce qui dépasse
  const plein = g.forme === "coins" && !/^(dashed|dotted)$/.test(b.s || ""), masque = plein ? "none" : `${url} 0 0/100% 100% no-repeat`, tour = plein ? anneauCoins(g.cn, e) : cp;      // des coins travaillés : la bordure pleine se découpe elle-même, à l'épaisseur juste à toutes les tailles
  return rien + (ici ? `html:not(#_):not(#_) ${sel}{${ici}}` : "")
    + `:is(${sel})${q}{content:""${I}display:block${I}position:absolute${I}inset:${cote("h")} ${cote("d")} ${cote("b")} ${cote("g")}${I}width:auto${I}height:auto${I}margin:0${I}padding:0${I}border:0${I}`
    + `z-index:2147483000${I}pointer-events:none${I}transform:none${I}opacity:1${I}filter:none${I}background:${bdDegUnJour(c) ? "var(--mep-bdg,var(--mep-bc,currentColor))" : "var(--mep-bc,currentColor)"}${I}`
    + `-webkit-mask:${masque}${I}mask:${masque}${I}${tour && tour !== "none" ? `-webkit-clip-path:${tour}${I}clip-path:${tour}${I}` : ""}}`;
}

/* ---------- les séparateurs de section ---------- */
/* Un séparateur (ajout « separateur ») borde le haut ou le bas de sa section, d'un bord à l'autre : une forme pleine collée à ce bord,
   dont le profil dit, de gauche à droite, quelle part de la hauteur de la boîte elle prend (de 0 à 1).
   data : bord (b : le bas de la section ; rien : le haut), forme (voir SEPARATEURS), miroir (gauche-droite), inverse (pleins et creux
   échangés), n (répétitions du motif ; pour les formes tirées au hasard : le nombre de bosses), dx (décalage ↔, en % d'un motif),
   pos (place du sommet, en %), large (largeur de la flèche, en %), amp et graine (tremblé, tirage), couleur, couches, ecart (part de la
   hauteur entre deux couches, en %), decal (décalage ↔ d'une couche à la suivante, en %), para (couches parallèles au lieu d'un éventail),
   leger (toutes les couches de la même force : la forme n'est jamais pleine). */
const lisseSep = (f, k) => { const r = []; k = Math.max(4, Math.round(k || 24)); for (let i = 0; i <= k; i++) r.push([i / k, f(i / k)]); return r; };
const pasSep = (n, k) => Math.max(6, Math.min(k || 24, Math.round(240 / (n || 1))));      // au plus 240 points sur la largeur, quel que soit le nombre de répétitions
const posSep = d => Math.max(0, Math.min(1, (d.pos == null ? 50 : +d.pos || 0) / 100));
function passeSep(p, k) {             // une courbe douce qui passe par les points (Catmull-Rom), k pas entre deux points
  const r = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    for (let j = 0; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; r.push([b[0] + (c[0] - b[0]) * t, 0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - e[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + e[1]) * t3)]); }
  }
  r.push(p[p.length - 1].slice());
  return r;
}
/* Chaque forme : [nom, profil d'un motif (t et hauteur de 0 à 1), répétitions d'origine, « seul » : le profil couvre déjà toute la largeur
   (n règle alors le nombre de bosses, pas des répétitions)]. */
const SEPARATEURS = {
  angle: ["Angle", () => [[0, 1], [1, 0]], 1],
  pointe: ["Pointe", d => { const p = posSep(d); return [[0, 0], [p, 1], [1, 0]]; }, 1],
  courbe: ["Courbe", (d, n) => { const p = posSep(d); return lisseSep(t => Math.sin(Math.PI * (t < p ? t / (2 * p || 1) : 0.5 + (t - p) / (2 * (1 - p) || 1))), pasSep(n)); }, 1],
  vague: ["Vagues", (d, n) => lisseSep(t => 0.5 - 0.5 * Math.cos(2 * Math.PI * t), pasSep(n, 32)), 3],
  pente: ["Pente douce", (d, n) => lisseSep(t => 0.5 + 0.5 * Math.cos(Math.PI * t), pasSep(n)), 1],
  arrondi: ["Arrondi", (d, n) => lisseSep(t => Math.sqrt(Math.max(0, 1 - t * t)), pasSep(n, 32)), 1],
  dents: ["Dents de scie", () => [[0, 0], [0.5, 1], [1, 0]], 12],
  creneaux: ["Créneaux", () => [[0, 1], [0.5, 1], [0.5, 0], [1, 0]], 8],
  escalier: ["Escalier", d => { const k = Math.max(2, Math.min(24, Math.round(d.n || 5))), r = []; for (let i = 0; i < k; i++) r.push([i / k, 1 - i / k], [(i + 1) / k, 1 - i / k]); return r; }, 5, 1],
  fleche: ["Flèche", d => { const p = posSep(d), w = Math.max(0.005, Math.min(1, (d.large == null ? 12 : +d.large || 0) / 100) / 2); return [[0, 0], [Math.max(0, p - w), 0], [p, 1], [Math.min(1, p + w), 0], [1, 0]]; }, 1, 1],
  nuages: ["Nuages", d => {
    const k = Math.max(2, Math.min(24, Math.round(d.n || 5))), h = alea(d.graine || 9), b = [];
    for (let i = 0; i < k; i++) b.push([(i + 0.5 + (h() - 0.5) * 0.5) / k, (0.62 + 0.5 * h()) / k, 0.55 + 0.45 * h()]);
    return lisseSep(t => Math.min(1, 0.22 + 0.78 * Math.max(0, ...b.map(x => Math.sqrt(Math.max(0, 1 - ((t - x[0]) / x[1]) ** 2)) * x[2]))), Math.min(240, k * 16));
  }, 5, 1],
  montagnes: ["Montagnes", d => {
    const k = Math.max(1, Math.min(24, Math.round(d.n || 4))), h = alea(d.graine || 5), r = [[0, 0.12 + 0.2 * h()]];
    for (let i = 0; i < k; i++) { r.push([(i + 0.5 + (h() - 0.5) * 0.5) / k, 0.55 + 0.45 * h()]); if (i < k - 1) r.push([(i + 1 + (h() - 0.5) * 0.3) / k, 0.1 + 0.3 * h()]); }
    r.push([1, 0.12 + 0.2 * h()]);
    return r;
  }, 4, 1],
  main: ["À main levée", d => {
    const k = Math.max(2, Math.min(24, Math.round(d.n || 6))), h = alea(d.graine || 7), p = [];
    for (let i = 0; i <= k; i++) p.push([i === 0 ? 0 : i === k ? 1 : (i + (h() - 0.5) * 0.6) / k, 0.3 + 0.7 * h()]);
    return passeSep(p, 8).map(x => [x[0], Math.max(0, Math.min(1, x[1]))]);
  }, 6, 1],
  dechire: ["Déchiré", d => {
    const k = Math.max(4, Math.min(120, Math.round((d.n || 9) * 4))), h = alea(d.graine || 3), r = [];
    for (let i = 0; i <= k; i++) r.push([i === 0 ? 0 : i === k ? 1 : (i + (h() - 0.5) * 0.7) / k, Math.max(0.1, Math.min(1, (i % 2 ? 0.86 : 0.58) + (h() - 0.5) * 0.5))]);
    return r;
  }, 9, 1],
};
function profilSep(d, glisse) {       // le profil d'un séparateur sur toute sa largeur : [[t, hauteur], …], t de 0 à 1 ; glisse : décalage ↔ de la couche, en part de la largeur
  const F = SEPARATEURS[d.forme] || SEPARATEURS.angle, seul = !!F[3], n = seul ? 1 : Math.max(1, Math.min(60, Math.round(d.n || F[2] || 1)));
  let motif = F[1](d, n).map(p => [Math.max(0, Math.min(1, p[0])), Math.max(0, Math.min(1, p[1]))]);
  if (d.amp > 0) {                     // tremblé : chaque trait est refendu en petits bouts, qui bougent chacun un peu
    const h = alea((d.graine || 1) * 7 + 13), pas = Math.max(0.025, n * (motif.length - 1) / 240), a = Math.min(100, +d.amp) / 100, r = [motif[0]];      // des bouts d'un quarantième de motif, moins fins quand le motif se répète beaucoup
    for (let i = 1; i < motif.length; i++) {
      const p = motif[i - 1], q = motif[i], k = Math.max(1, Math.ceil(Math.abs(q[0] - p[0]) / pas));
      for (let j = 1; j <= k; j++) r.push([p[0] + (q[0] - p[0]) * j / k, p[1] + (q[1] - p[1]) * j / k]);
    }
    motif = r.map(p => [p[0], Math.max(0, Math.min(1, p[1] + (h() - 0.5) * a))]);
  }
  if (d.inverse) motif = motif.map(p => [p[0], 1 - p[1]]);
  let dec = ((seul ? 0 : (+d.dx || 0) / 100 / n) + (glisse || 0)) % (1 / n); if (dec < 0) dec += 1 / n;      // le motif glisse vers la droite ; ce qui sort revient de l'autre côté
  const tout = [];
  for (let i = dec > 1e-9 ? -1 : 0; i < n; i++) {      // un motif seul qui glisse se répète retourné, pour que les deux bouts se rejoignent
    const m = seul && i < 0 ? motif.map(p => [1 - p[0], p[1]]).reverse() : motif;
    m.forEach(p => tout.push([(i + p[0]) / n + dec, p[1]]));
  }
  const r = [];                        // ne garder que ce qui tient entre 0 et 1
  for (let i = 0; i < tout.length; i++) {
    const p = tout[i], q = tout[i + 1];
    if (p[0] >= 0 && p[0] <= 1) r.push(p);
    if (q && ((p[0] < 0 && q[0] > 0) || (p[0] < 1 && q[0] > 1))) { const x = p[0] < 0 ? 0 : 1; r.push([x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])]); }
  }
  if (!r.length) return [[0, 0], [1, 0]];
  if (r[0][0] > 0) r.unshift([0, r[0][1]]);
  if (r[r.length - 1][0] < 1) r.push([1, r[r.length - 1][1]]);
  return d.miroir ? r.map(p => [1 - p[0], p[1]]).reverse() : r;      // miroir : tout le séparateur est retourné de gauche à droite, décalage compris
}
function couchesSep(d) {              // les couches d'un séparateur, de la plus étendue (la plus légère) à la forme elle-même : [{ pts, op }, …]
  const L = Math.max(1, Math.min(8, Math.round(d.couches || 1))), e = L > 1 ? Math.max(0, Math.min(0.9 / (L - 1), (d.ecart == null ? 12 : +d.ecart || 0) / 100)) : 0, s = (+d.decal || 0) / 100, r = [];
  for (let j = 0; j < L; j++) {
    const loin = L - 1 - j, base = 1 - (L - 1) * e;      // loin : de combien de crans la couche dépasse de la forme
    const pts = profilSep(d, loin * s).map(p => [p[0], Math.max(0, Math.min(1, d.para ? p[1] * base + loin * e : p[1] * (base + loin * e)))]);
    r.push({ pts, op: d.leger ? 1 / L : 1 / (loin + 1) });      // l'une sur l'autre, les couches s'additionnent : du plus léger, au large, à la couleur pleine
  }
  return r;
}
function traceSeparateur(d) {         // le dessin d'un séparateur : un tracé plein par couche (repère 1000 × 100, étiré à la boîte)
  const bas = d.bord === "b", f = v => +v.toFixed(2), c = esc(d.couleur || "#9781ff"), coul = /^#[0-9a-f]{3,8}$/i.test(c) ? `fill="${c}"` : `style="fill:${c}"`;
  return couchesSep(d).map(k => `<path d="M0 ${bas ? 100 : 0}${k.pts.map(p => `L${f(p[0] * 1000)} ${f(bas ? 100 - p[1] * 100 : p[1] * 100)}`).join("")}L1000 ${bas ? 100 : 0}Z" ${coul}${k.op < 1 ? ` fill-opacity="${f(k.op)}"` : ""}/>`).join("");
}
/* Un séparateur rempli d'un dégradé, d'une image ou de textures : une pièce <mep-i> par couche, découpée à sa forme ; compile y écrit le fond
   (separeFond), qui garde ainsi tout ce que sait faire declFond. Le tracé reste par-dessus, transparent : c'est lui qu'on clique dans l'éditeur. */
function htmlSeparateur(d, c) {
  const svg = x => `<svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">${traceSeparateur(x)}</svg>`; if (!aFondSep(c)) return svg(d);
  const bas = d.bord === "b", f = v => +v.toFixed(2), fond = c.deg && c.deg.c1 && c.deg.c2 ? "" : `;background-color:${esc(propreCss(d.couleur || "#9781ff"))}`;
  return couchesSep(d).map(k => `<mep-i style="display:block;position:absolute;inset:0;pointer-events:none;clip-path:polygon(0 ${bas ? 100 : 0}%,${k.pts.map(p => `${f(p[0] * 100)}% ${f(bas ? 100 - p[1] * 100 : p[1] * 100)}%`).join(",")},100% ${bas ? 100 : 0}%)${k.op < 1 ? `;opacity:${f(k.op)}` : ""}${fond}"></mep-i>`).join("") + svg(Object.assign({}, d, { couleur: "transparent" }));
}
const FOND_SEP = /^(deg|tex|bgi|bgs|bgsv|bgx|bgy|bgz|bgn|bgr|bga|voile)$/, aFondSep = c => !!c && !!((c.deg && c.deg.c1 && c.deg.c2) || c.bgi || listeTextures(c).length);
const separeFond = c => { const f = {}, r = {}; for (const k in c || {}) (FOND_SEP.test(k) ? f : r)[k] = c[k]; return [f, r]; };      // le fond d'un séparateur va à ses couches, le reste à sa boîte

/* ---------- des réglages au CSS ---------- */
const I = "!important;";
function echelles(g) { const s = g.sc == null ? 1 : g.sc; return [s * (g.mh ? -1 : 1), s * (g.mv ? -1 : 1)]; }
const etire = g => g.acc === "e" && g.w != null && g.wl != null && !FIXES[g.fixe];      // un ajout étiré d'un bord à l'autre de sa section : g.w vaut pour une section large de g.wl
function declGeo(g, it, loupe, q) {          // ce qui dépend de l'appareil (q) : place, taille, marges, découpe
  if (!g) return "";
  if (g.hide) return "display:none!important;";
  let r = "";
  const [sx, sy] = echelles(g);
  const bouge = g.x || g.y || g.rot || sx !== 1 || sy !== 1 || g.w != null || g.h != null || g.incx || g.incy || A3D(g);
  if (bouge && it.ib) r += "display:inline-block" + I;
  const place = placeAnim(g);          // animations.js : tient compte d'un objet épinglé au milieu de l'écran
  if (place) r += `translate:${place}` + I;
  if (g.rot) r += `rotate:${g.rot}deg` + I;
  if (sx !== 1 || sy !== 1) r += (sx === sy ? `scale:${sx}` : `scale:${sx} ${sy}`) + I;
  const pied = g.pied && !FIXES[g.fixe];      // un séparateur du bas : c'est son bord du bas qui tient à la frontière, quelle que soit sa hauteur
  const tr = transfoGeo(g, it, loupe); if (tr) r += `transform:${tr}` + I;      // plus-espace.js : au bord, en 3D, incliné
  if (etire(g)) r += `width:calc(var(--mw-l,100vw) ${g.wl > g.w ? "-" : "+"} ${Math.abs(g.wl - g.w)}px)!important;max-width:none` + I;      // étiré : il garde ses marges quand sa section change de largeur (applique.js donne cette largeur, --mw-l)
  else if (g.w != null) r += `width:${g.w}px!important;max-width:none` + I + (it.mi && g.w < it.mi[0] ? "min-width:0" + I : "");
  const hl = g.hp && g.h > 0 ? g.hl || g.w || 0 : 0;      // g.hp : la hauteur suit la largeur (« t » : toujours, l'objet garde sa pente ; « r » : il rétrécit sur un écran plus étroit, sans dépasser g.h) ; g.hl : la largeur pour laquelle g.h est notée
  if (hl > 0) r += `height:auto!important;aspect-ratio:${hl} / ${g.h}!important;max-height:${g.hp === "t" ? "none" : g.h + "px"}` + I;
  else if (g.h != null) r += `height:${g.h}px!important;max-height:none` + I;
  if (g.w != null || g.h != null) {
    if (it.cb) r += "box-sizing:border-box" + I;
    const rg = it.rg && (it.rg[q] || (q === "t" && it.rg.d));      // dans une rangée ou une colonne du gabarit : sa taille ne se partage plus avec les autres (noteRangee, editeur.js)
    if (rg && (rg === "c" ? g.h : g.w) != null) r += "flex:0 0 auto" + I;
  }
  if (g.hv != null) r += `height:auto!important;min-height:calc(${g.hv}vh / var(--mep-z,1))!important;min-height:calc(${g.hv}svh / var(--mep-z,1))` + I;      // une section haute comme l'écran (ou une part de l'écran) ; --mep-z : sa réduction sur tablette (voir mep.py)
  if (g.minh != null) r += `min-height:${g.minh}px` + I; else if (it.mi && g.h != null && g.h < it.mi[1]) r += "min-height:0" + I;
  if (g.z != null) r += `z-index:${g.z}` + I + (it.zp && !FIXES[g.fixe] ? "position:relative" + I : "");
  r += declLimites(g);                // plus-espace.js
  r += declFixe(g);
  if (g.fs != null) r += `font-size:${g.fs}px` + I;
  if (g.lh != null) r += `line-height:${g.lh}` + I;
  if (g.al) r += `text-align:${g.al}` + I;
  [["mt", "margin-top"], ["mb", "margin-bottom"], ["ml", "margin-left"], ["mr", "margin-right"]].forEach(([k, p]) => { if (g[k] != null) r += `${p}:${g[k]}px` + I; });
  if (g.pad != null) r += `padding:${g.pad}px` + I;
  [["pt", "padding-top"], ["pr", "padding-right"], ["pb", "padding-bottom"], ["pl", "padding-left"]].forEach(([k, p]) => { if (g[k] != null) r += `${p}:${g[k]}px` + I; });
  if (g.vars) Object.keys(g.vars).forEach(k => { const v = g.vars[k]; if (/^--[a-zA-Z][\w-]*$/.test(k) && v != null && v !== "") r += `${k}:${propreCss(v)}` + I; });      // une variable que le gabarit donne à cet élément (la hauteur d'un séparateur du site, par exemple) : elle garde l'échelle du gabarit
  const cp = coupeDe(g);
  if (cp) { const v = loupe ? formeZoom(cp, it.c) : cp; r += `-webkit-clip-path:${v}!important;clip-path:${v}` + I; if (g.forme === "perso") r += masqueBord(v, g.tr, g, loupe ? zoomImage(it.c) : 0); }
  return r;
}
function arretsDeg(d) {                // ses couleurs et leurs places : [[couleur, %]]
  return Array.isArray(d.s) && d.s.length > 1 ? d.s : d.c3 ? [[d.c1, d.p1 == null ? 0 : d.p1], [d.c2, d.p2 == null ? 50 : d.p2], [d.c3, d.p3 == null ? 100 : d.p3]] : [[d.c1, d.p1 == null ? 0 : d.p1], [d.c2, d.p2 == null ? 100 : d.p2]];
}
function degrade(d, couleurs) {        // couleurs : à la place des siennes (voir passageFond)
  if (degPousse(d)) return degradeImages(d).join(",");      // points libres, déformations, répétitions… : degrades-css.js ; plusieurs images parfois, à poser à la taille « 100% 100% »
  const arrets = arretsDeg(d).map((x, i) => `${couleurs ? couleurs[i] : x[0]} ${x[1]}%`).join(",");
  if (d.t === "rad") return `radial-gradient(circle at ${d.x == null ? 50 : d.x}% ${d.y == null ? 50 : d.y}%,${arrets})`;
  if (d.t === "con") return `conic-gradient(from ${d.a || 0}deg at ${d.x == null ? 50 : d.x}% ${d.y == null ? 50 : d.y}%,${arrets})`;
  return `linear-gradient(${d.a == null ? 180 : d.a}deg,${arrets})`;
}
const ombre = (o, px) => `${o.x || 0}px ${o.y || 0}px ${o.f || 0}px${px ? "" : ` ${o.e || 0}px`} ${o.c || "#00000080"}`;
const aOmbre = o => o && (o.x || o.y || o.f || o.e);
const sansRien = (o, ks) => !!o && [...ks].some(k => o[k] === 0) && ![...ks].some(k => o[k]);      // des zéros écrits exprès : ce que le gabarit dessinait là doit partir
function declDecor(d) {               // un décor du gabarit (::before, ::after) : masqué, recoloré, plus ou moins opaque
  if (!d) return "";
  if (d.hide) return "display:none" + I;
  let r = "";
  if (d.bg) r += `background:${d.bg}` + I;
  if (d.bdc) r += `border-color:${d.bdc}` + I;
  if (d.color) r += `color:${d.color}` + I;
  if (d.op != null) r += `opacity:${d.op}` + I;
  if (d.sansanim) r += "animation:none" + I; else if (d.ga) r += animGabarit(d.ga, "").decl;
  return r;
}
/* Au survol, un dégradé ou une image ne se fond pas dans une couleur : le navigateur l'enlève d'un coup, et la couleur posée dessous paraît le
   temps du passage (un flash). Le dégradé change donc de couleurs, une à une ; sur une image, la couleur du survol arrive en voile. Ces couleurs
   passent par des variables déclarées (@property, voir compile) : seules celles-là savent passer peu à peu d'une valeur à l'autre. */
function passageFond(c) {              // → "deg" (les couleurs du dégradé changent), "voile" (une couleur vient par-dessus l'image) ou ""
  const v = c && c.sv && c.sv.bg; if (!v || c.sv.deg || c.sv.bgi) return "";      // un dégradé ou une image au survol remplacent le fond : rien à fondre
  const pousse = c.deg && c.deg.c1 && c.deg.c2 && degPousse(c.deg);      // un dégradé poussé peut être fait de plusieurs images : ses couleurs ne changent pas une à une
  if (c.bgi || pousse) return /^#[0-9a-f]{6}(ff)?$/i.test(v) || /^var\(/.test(v) ? "voile" : "";      // une couleur en partie transparente laisserait voir l'image
  return c.deg && c.deg.c1 && c.deg.c2 ? "deg" : "";
}
const varFond = i => `--mep-f${i}`;
const varsFond = c => ({ deg: () => arretsDeg(c.deg).map((x, i) => varFond(i)), voile: () => [varFond("v")] }[passageFond(c)] || (() => []))();
/* ---------- les textures, posées par-dessus le fond (c.tex) ----------
   c.tex = [{ t, f, tl, m, cache, … }] : la première de la liste est la plus haute. Chacune devient une couche de background-image, au-dessus
   de l'image, du dégradé et de la couleur de fond, avec son propre mélange (background-blend-mode) : rien de plus dans la page, pas de script,
   et tout marche sans connexion. Les grains, le papier, les fibres et la poussière sont des SVG (feTurbulence) écrits dans l'adresse même
   (data:) : un carreau qui se raccorde de tous les côtés (stitchTiles) ; « tl » règle la taille du carreau, donc du grain.
   Le flou n'est pas une couche : c'est le flou de ce qui est derrière (backdrop-filter, voir declCommun), sauf si « Flou de ce qui est
   derrière » est déjà réglé dans Effets. La fenêtre et le volet : textures.js. */
const TEXTURES = {      // nom, mélange par défaut, réglages propres (clé : [libellé, min, max, pas, défaut, unité])
  grain: ["Grain (ISO)", "normal", { f: ["Force", 0, 100, 1, 35, "%"], tl: ["Taille du grain", 30, 400, 5, 100, "%"], k: ["Contraste", 0, 100, 1, 50, "%"] }],
  argentique: ["Grain argentique", "normal", { f: ["Force", 0, 100, 1, 45, "%"], tl: ["Taille du grain", 30, 400, 5, 100, "%"], amas: ["Amas", 0, 100, 1, 40, "%"], k: ["Contraste", 0, 100, 1, 55, "%"] }],
  papier: ["Papier", "normal", { f: ["Force", 0, 100, 1, 50, "%"], tl: ["Échelle", 30, 400, 5, 100, "%"], rel: ["Relief", 0, 100, 1, 40, "%"], fin: ["Finesse", 0, 100, 1, 50, "%"] }],
  fibres: ["Fibres", "normal", { f: ["Force", 0, 100, 1, 35, "%"], tl: ["Échelle", 30, 400, 5, 100, "%"], k: ["Contraste", 0, 100, 1, 50, "%"] }],
  poussiere: ["Poussière et rayures", "normal", { f: ["Force", 0, 100, 1, 70, "%"], tl: ["Taille", 30, 400, 5, 100, "%"], q: ["Poussière", 0, 100, 1, 25, "%"], ray: ["Rayures", 0, 100, 1, 30, "%"] }],
  trame: ["Trame de points", "normal", { f: ["Force", 0, 100, 1, 25, "%"], tl: ["Écart", 2, 60, 1, 6, "px"], gr: ["Grosseur", 5, 70, 1, 30, "%"] }],
  lignes: ["Lignes", "normal", { f: ["Force", 0, 100, 1, 20, "%"], tl: ["Écart", 2, 80, 1, 4, "px"], ep: ["Épaisseur", 0.5, 40, 0.5, 1, "px"], a: ["Inclinaison", -90, 90, 1, 0, "°"] }],
  vignette: ["Vignettage", "normal", { f: ["Force", 0, 100, 1, 60, "%"], tl: ["Partie claire", 0, 95, 1, 45, "%"], x: ["Centre ↔", 0, 100, 1, 50, "%"], y: ["Centre ↕", 0, 100, 1, 50, "%"] }],
  flou: ["Flou de ce qui est derrière", "", { f: ["Force", 0, 60, 0.5, 8, "px"] }],
};
const MELANGES_TEX = [["normal", "Normal"], ["overlay", "Incrustation"], ["soft-light", "Lumière douce"], ["hard-light", "Lumière crue"], ["multiply", "Produit (fonce)"], ["screen", "Écran (éclaircit)"], ["color-burn", "Densité +"], ["color-dodge", "Densité −"], ["luminosity", "Luminosité"]];
const listeTextures = c => !c || !c.tex ? [] : (Array.isArray(c.tex) ? c.tex : Object.values(c.tex)).filter(x => x && TEXTURES[x.t]);
function valTex(x, k) {                // un réglage d'une texture : sa valeur, ramenée dans ses bornes, ou celle par défaut
  const d = TEXTURES[x.t][2][k], v = x[k] == null || x[k] === "" || isNaN(+x[k]) ? d[4] : +x[k];
  return Math.max(d[1], Math.min(d[2], v));
}
const n3 = v => +(+v).toFixed(3);
const svgTex = (w, h, filtre) => `url("data:image/svg+xml,${(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><filter id='t' x='0' y='0' width='1' height='1' color-interpolation-filters='sRGB'>${filtre}</filter><rect width='${w}' height='${h}' filter='url(#t)'/></svg>`)
  .replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
const grisTex = "<feColorMatrix type='saturate' values='0'/>";
/* Un bruit gris (autour de « centre ») devient des grains clairs et des grains sombres, chacun plus ou moins opaque selon son écart : ils se voient
   sur n'importe quel fond, noir et blanc compris, même en mélange normal. « coul » : les grains clairs gardent les couleurs du bruit. */
function deuxTons(centre, k, f, coul) {
  const m = (r, a, res) => `<feColorMatrix in='n' type='matrix' values='${r}  ${n3(a * k)} 0 0 0 ${n3(-a * k * centre)}'${res ? ` result='${res}'` : ""}/>`;
  return `<feColorMatrix type='saturate' values='${coul ? 1 : 0}' result='n'/>`
    + m(coul ? `${n3(2.2)} 0 0 0 -0.6  0 ${n3(2.2)} 0 0 -0.6  0 0 ${n3(2.2)} 0 -0.6 ` : "0 0 0 0 1  0 0 0 0 1  0 0 0 0 1 ", 1, "c")
    + m("0 0 0 0 0  0 0 0 0 0  0 0 0 0 0 ", -1) + `<feMerge><feMergeNode in='c'/><feMergeNode/></feMerge><feComponentTransfer><feFuncA type='linear' slope='${n3(f)}'/></feComponentTransfer>`;
}
function coucheTexture(x, n) {         // une texture : sa couche { i : l'image, s : sa taille, p : sa place, r : la répétition }, ou rien
  if (MOTIFS[x.t]) return coucheMotif(x, n);      // un motif (plus-motifs.js)
  const v = k => valTex(x, k), f = v("f") / 100, tl = (x.t === "trame" || x.t === "lignes") ? v("tl") : v("tl") / 100, graine = 1 + ((x.g || 0) + n * 37) % 997;
  const cou = x.c ? propreCss(x.c) : "#000000", teinte = a => `color-mix(in srgb,${cou} ${Math.round(a * 100)}%,transparent)`;
  const carreau = (w, h, filtre) => ({ i: svgTex(w, h, filtre), s: `${Math.round(w * tl)}px ${Math.round(h * tl)}px`, p: "0 0", r: "repeat", prim: filtre, tl });      // prim : les mêmes primitives, pour la chaîne des retouches (filtreChaine)
  const turb = (bf, oct, g, res) => `<feTurbulence type='fractalNoise' baseFrequency='${bf}' numOctaves='${oct}' seed='${g}' stitchTiles='stitch'${res ? ` result='${res}'` : ""}/>`;
  if (x.t === "grain") return carreau(200, 200, turb("0.8", 2, graine) + deuxTons(0.5, 1.2 + v("k") / 25, f, x.coul));
  if (x.t === "argentique") {
    const bf = n3(0.6 - v("amas") * 0.0033), ton = x.ton === "chaud" ? "1 0 0 0 0.06  0 1 0 0 0.01  0 0 1 0 -0.06  0 0 0 1 0" : x.ton === "froid" ? "1 0 0 0 -0.05  0 1 0 0 0  0 0 1 0 0.06  0 0 0 1 0" : "";
    return carreau(240, 240, turb(bf, 4, graine, "a") + turb("1.2", 1, graine + 5, "b") + "<feComposite in='a' in2='b' operator='arithmetic' k2='0.65' k3='0.35'/>"
      + deuxTons(0.5, 1.4 + v("k") / 22, f) + (ton ? `<feColorMatrix type='matrix' values='${ton}'/>` : ""));
  }
  if (x.t === "papier") return carreau(400, 400, turb(n3(0.015 + v("fin") * 0.0012), 5, graine)
    + `<feDiffuseLighting surfaceScale='${n3(0.5 + v("rel") / 15)}' diffuseConstant='1' lighting-color='#fff'><feDistantLight azimuth='225' elevation='55'/></feDiffuseLighting>` + deuxTons(0.82, 2.2, f));
  if (x.t === "fibres") {
    const s = x.sens || "h", bf = d => d === "v" ? "0.45 0.01" : "0.01 0.45";
    return carreau(300, 300, (s === "x" ? turb(bf("h"), 3, graine, "h") + turb(bf("v"), 3, graine + 9, "v") + "<feComposite in='h' in2='v' operator='arithmetic' k2='0.5' k3='0.5'/>" : turb(bf(s), 3, graine)) + deuxTons(0.5, 1.4 + v("k") / 15, f));
  }
  if (x.t === "poussiere") {
    const q = n3(0.74 - v("q") * 0.0014), r = n3(0.8 - v("ray") * 0.0013), clair = x.ton !== "sombre";
    const seuil = (s, raide, res) => `<feColorMatrix type='matrix' values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0'/><feComponentTransfer${res ? ` result='${res}'` : ""}><feFuncA type='linear' slope='${raide}' intercept='${n3(-raide * s)}'/></feComponentTransfer>`;
    return carreau(500, 500, turb("0.3", 1, graine) + seuil(q, 25, "p")
      + turb("0.045", 2, graine + 2) + seuil(n3(q + 0.06), 30) + "<feMerge result='p'><feMergeNode in='p'/><feMergeNode/></feMerge>"
      + (v("ray") ? turb("0.7 0.003", 1, graine + 3) + seuil(r, 40) + "<feMerge result='p'><feMergeNode in='p'/><feMergeNode/></feMerge>" : "")
      + `<feFlood flood-color='${clair ? "#f4f0e6" : "#120f0c"}' flood-opacity='${n3(f)}'/><feComposite in2='p' operator='in'/>`);
  }
  if (x.t === "trame") {
    const r = Math.max(0.3, tl * v("gr") / 100), c = teinte(f), base = { i: `radial-gradient(circle,${c} ${n3(r)}px,transparent ${n3(r + 0.6)}px)`, s: `${tl}px ${tl}px`, r: "repeat" };
    return x.dec ? [Object.assign({ p: "0 0" }, base), Object.assign({ p: `${n3(tl / 2)}px ${n3(tl / 2)}px` }, base)] : Object.assign({ p: "0 0" }, base);
  }
  if (x.t === "lignes") { const e = Math.min(v("ep"), tl), c = teinte(f); return { i: `repeating-linear-gradient(${v("a")}deg,${c} 0 ${e}px,transparent ${e}px ${tl}px)`, s: "auto", p: "0 0", r: "repeat" }; }
  if (x.t === "vignette") return { i: `radial-gradient(${x.rond ? "circle" : "ellipse"} at ${v("x")}% ${v("y")}%,transparent ${v("tl")}%,${teinte(f)} 100%)`, s: "100% 100%", p: "0 0", r: "no-repeat" };
  return null;
}
function couchesTextures(c, dessus) {      // toutes les couches des textures de c, de la plus haute à la plus basse : [{ i, s, p, r, a, m }] ; dessus : celles d'un calque posé par-dessus le contenu (calqueTextures, plus-motifs.js)
  const l = []; if (texturesDessus(c) !== !!dessus) return l;
  listeTextures(c).forEach((x, n) => {
    if (x.cache || x.t === "flou") return;
    const k = coucheTexture(x, n); if (!k) return;
    (Array.isArray(k) ? k : [k]).forEach(y => l.push(Object.assign({ a: x.fixe ? "fixed" : "scroll", m: x.m || TEXTURES[x.t][1] }, y)));
  });
  return l;
}
function nbCouches(v) {               // combien d'images une valeur de background-image contient (les virgules hors parenthèses)
  let n = 1, p = 0; for (const ch of String(v)) { if (ch === "(") p++; else if (ch === ")") p--; else if (ch === "," && !p) n++; } return n;
}
const flouTexture = c => { const x = listeTextures(c).find(y => y.t === "flou" && !y.cache); return x ? valTex(x, "f") : 0; };
/* Le zoom d'une image de fond (c.bgz, en %). CSS ne sait pas agrandir « cover » : on écrit la largeur que l'image aurait, fois le zoom. Il y faut ses dimensions
   (c.bgn = { s: l'image mesurée, w, h }, notées par mesureFonds, panneau.js) et la hauteur du cadre : l'écran pour une image qui reste en place, sinon --mw-h, posée par vivant.js. */
const zoomDeFond = c => c && c.bgi && c.bgs !== "taille" && c.bgz > 0 && +c.bgz !== 100 && c.bgn && c.bgn.s === c.bgi && c.bgn.w > 0 && c.bgn.h > 0 ? +(c.bgz / 100).toFixed(4) : 0;
const suitCadre = c => !!zoomDeFond(c) && c.bgs !== "auto" && !c.bga;      // la hauteur du cadre compte dans la taille de l'image
function tailleZoomee(c) {
  const z = zoomDeFond(c); if (!z) return "";
  if (c.bgs === "auto") return `${+(c.bgn.w * z).toFixed(1)}px auto`;
  return `calc(${c.bgs === "contain" ? "min" : "max"}(100%,${c.bga === "calque" ? "100vh/var(--mep-z,1)" : c.bga ? "100vh" : "var(--mw-h,0px)"}*${+(c.bgn.w / c.bgn.h).toFixed(5)})*${z}) auto`;
}
/* Une image de fond qui reste en place (c.bga = "fixed"). « background-attachment:fixed » ne suffit pas : l'appli Mac et l'iPhone la font défiler comme les autres,
   et un objet déplacé, tourné ou filtré la perd partout. Elle va donc dans un calque <mep-b>, posé derrière le contenu par mepFixes (applique.js), qui fait
   fenêtre sur une image tenue à l'écran ; l'objet porte alors « data-mepb » et ne garde que sa couleur et son dégradé. Sans ce calque (sans
   JavaScript, un fond de page, un texte), la propriété CSS reste. Les textures, par-dessus l'image, y vont aussi, chacune avec son mélange. */
const fondFixe = (s, c) => aDia(c) || !!(c && c.bgi && c.bga === "fixed" && !c.bgtexte && !passageFond(c) && !/^(body|html)$/.test(s));      // un diaporama y va toujours (plus-diapo.js)
function cssFondFixe(s, c, ouverte) {
  if (aDia(c)) return cssFondDia(s, c, ouverte);      // ouverte : une section ajoutée, qui n'enferme pas ses objets (plansBas) : le calque y est le premier au plan 0, sous eux, sans l'isoler
  const tex = couchesTextures(c).reverse(), nu = declFond(Object.assign({}, c, { bgi: null, tex: null })), t = x => x.a === "fixed" ? 1 : 0, o = Object.assign({}, c, { deg: null, bg: null, tex: null, bga: "calque" });
  return { n: [1].concat(tex.map(t)), css: `${s}[data-mepb]{${ouverte ? "" : "isolation:isolate!important;"}${nu.includes("background-image") ? "" : "background-image:none" + I}${nu}}${ouverte ? `${s}>mep-b{z-index:0!important}` : ""}${s}>mep-b>i:nth-child(1){${declFond(o)}}`
    + tex.map((x, i) => `${s}>mep-b>i:nth-child(${i + 2}){background:${x.i} ${x.p}/${x.s} ${x.r}!important;mix-blend-mode:${x.m}}`).join("") };
}
function cssFondDia(s, c, ouverte) {      // le même calque : les images qui se suivent, leur voile, puis les textures. Derrière toute la page, il reste à l'écran
  const corps = s === "body", fixe = corps || c.bga === "fixed", tex = couchesTextures(c).reverse(), nu = declFond(Object.assign({}, c, { bgi: null, tex: null, voile: null, sv: null })), v = c.voile ? 1 : 0;
  return { n: [fixe ? 1 : 0].concat(v ? [fixe ? 1 : 0] : [], tex.map(x => corps || x.a === "fixed" ? 1 : 0)), d: diaSort(c), css: `${s}[data-mepb]{${ouverte ? "" : "isolation:isolate!important;"}${nu.includes("background-image") ? "" : "background-image:none" + I}${nu}}${ouverte ? `${s}>mep-b{z-index:0!important}` : ""}${corps ? "body>mep-b{clip-path:none!important}" : ""}`
    + cssDia(s, c, fixe) + (v ? `${s}>mep-b>i:nth-child(2){background:${c.voile}!important}` : "") + tex.map((x, i) => `${s}>mep-b>i:nth-child(${i + 2 + v}){background:${x.i} ${x.p}/${x.s} ${x.r}!important;mix-blend-mode:${x.m}}`).join("") };
}
const CSS_FIXE = "mep-b{display:block!important;position:absolute!important;inset:0!important;width:auto!important;height:auto!important;margin:0!important;padding:0!important;z-index:-9999;pointer-events:none!important;clip-path:inset(0)}"
  + "mep-b>i{display:block;position:absolute;inset:0}mep-b>i.f{position:fixed;inset:0 auto auto 0;width:100%;height:calc(100vh/var(--mep-z,1))}mep-b.suit>i.f{position:absolute;transform-origin:0 0}mep-b>i.dia{overflow:hidden;isolation:isolate}mep-b>i.dia>b{display:block;position:absolute;inset:0;opacity:0}mep-b>i.dia>b:first-child{opacity:1}";
function declFond(c) {
  const im = [], ta = [], po = [], re = [], at = [];
  const couche = (i, t, p, r, a) => { im.push(i); ta.push(t); po.push(p); re.push(r); at.push(a); };
  const passe = passageFond(c); let avant = "";
  if (passe === "voile") { avant = `${varFond("v")}:transparent` + I; couche(`linear-gradient(var(${varFond("v")}),var(${varFond("v")}))`, "auto", "0 0", "repeat", "scroll"); }
  if (c.bgi) {
    if (c.voile) couche(`linear-gradient(${c.voile},${c.voile})`, "auto", "0 0", "repeat", "scroll");
    const t = tailleZoomee(c) || (c.bgs === "taille" ? `${c.bgsv == null ? 100 : c.bgsv}% auto` : c.bgs || "cover");
    couche(`url("${String(c.bgi).replace(/["\\\n]/g, "")}")`, t, `${c.bgx == null ? 50 : c.bgx}% ${c.bgy == null ? 50 : c.bgy}%`, c.bgr || "no-repeat", c.bga === "fixed" ? "fixed" : "scroll");
  }
  const deg = !!(c.deg && c.deg.c1 && c.deg.c2);
  if (deg) {
    const L = passe === "deg" ? arretsDeg(c.deg) : null;
    if (L) avant = L.map((x, i) => `${varFond(i)}:${x[0]}` + I).join("");
    if (degPousse(c.deg)) degradeImages(c.deg).forEach(i => couche(i, "100% 100%", "0 0", "no-repeat", "scroll"));
    else couche(degrade(c.deg, L && L.map((x, i) => `var(${varFond(i)})`)), "auto", "0 0", "no-repeat", "scroll");
  }
  const tex = couchesTextures(c);      // les textures passent par-dessus tout le reste du fond
  if (tex.length) { tex.reverse().forEach(t => { im.unshift(t.i); ta.unshift(t.s); po.unshift(t.p); re.unshift(t.r); at.unshift(t.a); }); tex.reverse(); }
  let r = avant;
  if (!im.length) { if (c.bg) r += `background:${c.bg}` + I; }
  else r += (deg || c.bg ? `background-color:${deg ? "transparent" : c.bg}` + I : c.bgtexte && !c.bgi && listeTextures(c).some(x => !x.cache && MOTIFS[x.t]) ? "background-color:currentcolor" + I : "") + `background-image:${im.join(",")}!important;background-size:${ta.join(",")}!important;background-position:${po.join(",")}!important;background-repeat:${re.join(",")}!important;background-attachment:${at.join(",")}` + I
    + (tex.length ? `background-blend-mode:${tex.map(t => t.m).concat(im.slice(tex.length).flatMap(x => Array(nbCouches(x)).fill("normal"))).join(",")}` + I : "");      // une couche du dégradé peut en faire plusieurs : chacune a son « normal », sinon la liste recommencerait
  // (un dégradé remplace la couleur, celle de l'objet comme celle du gabarit : là où il est transparent, on voit ce qui est derrière l'objet ;
  //  un motif seul dans des lettres laisse voir, dans ses vides, la couleur du texte, sinon on ne le lirait plus)
  if (c.bgtexte && (im.length || c.bg)) r += "-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent" + I;
  return r;
}
/* Ce qui a la couleur de la page dans les versions du site (var(--mep-fp,…) et var(--mep-fo,…) dans leurs feuilles : voir porteeZones, portee.js). Sous une
   couleur pleine, il la prend. Sous un dégradé, une image, une texture ou une couleur transparente, il s'efface pour les laisser voir ; ce qui passe
   par-dessus la page (fo) reste plein : la première couleur du dégradé, ou celle qui est derrière l'image. */
function declZones(c) {
  const deg = !!(c.deg && c.deg.c1 && c.deg.c2), opaque = v => { v = String(v || ""); const m = /^color-mix\(in srgb,(var\([^()]*\)) /.exec(v); return m ? m[1] : /^#[0-9a-f]{8}$/i.test(v) ? v.slice(0, 7) : v; }, o = opaque(deg ? c.deg.c1 : c.bg);
  const dec = aDecor(c) && !decorDevant(c.dec), nu = dec || deg || c.bgi || listeTextures(c).length || o !== c.bg;      // dec : un décor qui bouge, derrière toute la page
  return aFond(c) || dec ? `:root{--mep-fp:${nu ? "transparent" : c.bg}${/^(#[0-9a-f]{6}|var\(--mep-c\d+,#[0-9a-f]{6}\))$/i.test(o) ? `;--mep-fo:${o}` : ""}}` : "";
}
const aFond = c => !!(c && ((c.bg && !/^#[0-9a-f]{6}00$/i.test(c.bg)) || c.bgi || (c.deg && c.deg.c1 && c.deg.c2) || listeTextures(c).length));
/* « Toute la page », rubrique « Navigation » (navigation.js) : le défilement (c.doux, c.arret), la barre de défilement (c.barr), le menu du haut en
   liens ou en ☰ (c.mnu), les liens dans les textes (c.lns), le texte sélectionné (c.selt). Le passage d'une page à l'autre n'est plus ici : passages.js. */
const MENU_JUSQUA = { m: 760, t: 1100, toujours: 1e5 };      // jusqu'à quelle largeur d'écran le bouton ☰ remplace les liens du menu du haut
function declMenu(m) {                // m : ce qu'en a lu menuBascule (navigation.js), et q, ce qu'on a choisi. Le gabarit bascule à la largeur « de » : entre elle et la nouvelle, l'autre visage du menu
  const n = m && MENU_JUSQUA[m.q]; if (!n || !m.r || n === +m.de) return "";
  const plus = n > m.de; return `@media (min-width:${(plus ? +m.de : n) + 1}px)${plus && n === 1e5 ? "" : ` and (max-width:${plus ? n : m.de}px)`}{${m.r.map(([s, petit, grand]) => `${s}{${plus ? petit : "display:" + grand}}`).join("")}}`;
}
const LIENS_TEXTE = ':where(main,footer,mep-s) :where(p,dd,td,blockquote,figcaption) :where(a:not([class])),:where(mep-a[data-type="texte"]) :where(a)';      // sans aucun poids : un lien réglé à part garde son allure
function declNavigation(c) {
  const b = c.barr || {}, l = c.lns || {}, x = c.selt || {}, site_ = "html:not(.mep-edit)", etats = q => LIENS_TEXTE.replace(/:where\((a[^,]*)\)(?=,|$)/g, `:where($1)${q}`); let r = declMenu(c.mnu);
  if (c.doux) r += `${site_}{scroll-behavior:${+c.doux ? "smooth" : "auto"}` + I + "}" + (+c.doux ? `@media (prefers-reduced-motion:reduce){${site_}{scroll-behavior:auto` + I + "}}" : "");
  if (c.snap) r += `${site_}{scroll-snap-type:y ${c.snap === "ferme" ? "mandatory" : "proximity"}` + I + `}${site_}::before{content:"";position:absolute;top:0;left:0;width:1px;height:1px;pointer-events:none;scroll-snap-align:start}${site_} :is(main section:not(section section,mep-f *),mep-s:not(mep-f *)){scroll-snap-align:start}${site_} body>footer{scroll-snap-align:end}`;      // ::before : le tout haut de la page, sinon elle s'ouvrirait déjà défilée sous l'en-tête
  if (c.prot) r += `${site_} :is(img,video,picture){-webkit-user-drag:none;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none}`;
  if (+c.arret > 0) r += `${site_}{scroll-padding-top:${Math.round(+c.arret)}px` + I + "}";
  if (b.l === "non") r += "html{scrollbar-width:none" + I + "}html::-webkit-scrollbar{display:none" + I + "}";
  else if (b.l || b.c || b.f) {
    const k = b.c || "#8a8a8a", f = b.f || "transparent", w = b.l === "fine" ? 8 : 15;
    r += "html{" + (b.l === "fine" ? "scrollbar-width:thin" + I : "") + (b.c || b.f ? `scrollbar-color:${k} ${f}` + I : "") + "}"
      + `@supports not (scrollbar-color:auto){html::-webkit-scrollbar{width:${w}px;height:${w}px;background:${f}}html::-webkit-scrollbar-thumb{background:${k};background-clip:padding-box;border:${w > 8 ? 4 : 1}px solid transparent;border-radius:${w}px}}`;      // les Safari d'avant 26.2
  }
  if (l.c) r += `${LIENS_TEXTE}{color:${l.c}` + I + "}";
  if (l.u) r += `${LIENS_TEXTE}{text-decoration:${l.u === "oui" ? "underline" : "none"}` + I + "}" + (l.u === "sv" ? `${etats(":hover")},${etats(":focus-visible")}{text-decoration:underline` + I + "}" : "");
  if (l.sv) r += `${etats(":hover")},${etats(":focus-visible")}{color:${l.sv}` + I + "}";
  if (x.bg || x.c) r += [":root ::selection", ":root::selection"].map(q => `${q}{${x.bg ? `background-color:${x.bg}` + I : ""}${x.c ? `color:${x.c}` + I : ""}}`).join("");
  return r;
}
/* ---------- la chaîne des retouches de tout l'objet (c.fx, rubrique « Effets ») ----------
   c.fx = [{ t, f, … }], dans l'ordre où elles s'appliquent : chacune retouche ce que donnent celles d'avant (un flou, puis un grain net par-dessus).
   Toute la chaîne devient UN filtre SVG écrit dans la page même (<mep-x>, à la fin de <body> : WebKit n'accepte pas un filtre en adresse data:),
   appelé par url(#mep-fx-…) après les « Filtres » de toujours, qui ne changent pas. Elle vaut pour une image, une vidéo, une vidéo de fond, une
   forme, un texte, une section… Le flou y garde ses bords (edgeMode="duplicate") : une image floutée ne pâlit pas sur ses bords. */
const FX = {      // les retouches qui ne sont pas des textures : nom, réglage { clé : [libellé, min, max, pas, défaut, unité] }
  flou: ["Flou", { f: ["Force", 0, 60, 0.5, 6, "px"] }],
  lum: ["Luminosité", { f: ["Valeur", 0, 200, 1, 110, "%"] }], con: ["Contraste", { f: ["Valeur", 0, 200, 1, 115, "%"] }], sat: ["Saturation", { f: ["Valeur", 0, 300, 1, 130, "%"] }],
  gris: ["Noir et blanc", { f: ["Force", 0, 100, 1, 100, "%"] }], sep: ["Sépia", { f: ["Force", 0, 100, 1, 70, "%"] }], teinte: ["Teinte décalée", { f: ["Angle", 0, 360, 1, 90, "°"] }], inv: ["Négatif", { f: ["Force", 0, 100, 1, 100, "%"] }],
};
const FX_TEX = ["grain", "argentique", "papier", "fibres", "poussiere"];      // les textures qui se posent aussi sur tout l'objet
const defFx = t => FX[t] ? [FX[t][0], "", FX[t][1]] : FX_TEX.includes(t) ? TEXTURES[t] : null;      // même forme que TEXTURES
const listeFx = c => !c || !c.fx ? [] : (Array.isArray(c.fx) ? c.fx : Object.values(c.fx)).filter(x => x && defFx(x.t));
function valFx(x, k) { const d = defFx(x.t)[2][k]; if (!d) return 0; const v = x[k] == null || x[k] === "" || isNaN(+x[k]) ? d[4] : +x[k]; return Math.max(d[1], Math.min(d[2], v)); }
function hashTexte(t) { let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) >>> 0; return h.toString(36); }
/* La flèche d'effet des retouches (c.fxau = { a, b, c, r }, comme tr.au de la découpe ; r : la taille de l'objet, en px, quand la flèche a été tirée).
   Chaque retouche qui la suit (x.au) se mêle à ce qu'elle retouche : entière au départ de la flèche, rien à l'arrivée. La force le long de la flèche
   se construit dans le filtre même, avec des aplats (feFlood) posés en parts de la boîte de l'objet : le moteur de Safari ne place des zones en pixels
   ou en % que par rapport à la page, pas à l'objet ; en parts de la boîte (primitiveUnits='objectBoundingBox'), il les place comme Chromium. Dans
   ces unités, la force du flou se compte aussi en parts de la boîte : elle est convertie avec r, et suit donc la taille de l'objet d'un écran à
   l'autre (le grain, lui, reste compté en px). */
const fxAu = c => { const u = c && c.fxau; return u && Array.isArray(u.a) && Array.isArray(u.b) ? u : null; };
const n5 = v => +(+v).toFixed(5);
function rampeAu(u) {                 // → les primitives qui laissent dans « aM » (son alpha) la force de la flèche en chaque point
  const N = 48, ax = u.a[0] / 100, ay = u.a[1] / 100, dx = u.b[0] / 100 - ax, dy = u.b[1] / 100 - ay, l2 = dx * dx + dy * dy || 1e-4, e = courbeAu(u.c);
  const marches = (x, r) => {        // une rampe de 0 à 1 le long d'un côté de la boîte, en N marches (chaque aplat recouvre ceux d'avant : son opacité les complète)
    let f = "", m = "";
    for (let k = 1; k <= N; k++) { const p = n5((k - 0.5) / N); f += `<feFlood flood-opacity='${n5(1 / (N - k + 1))}' ${x ? `x='${p}' y='-2'` : `x='-2' y='${p}'`} width='5' height='5' result='${r}${k}'/>`; m += `<feMergeNode in='${r}${k}'/>`; }
    return f + `<feMerge result='${r}'>${m}</feMerge>`;
  };
  return marches(true, "aX") + marches(false, "aY")
    + `<feComposite in='aX' in2='aY' operator='arithmetic' k2='${n5(dx / l2)}' k3='${n5(dy / l2)}' k4='${n5(-(dx * ax + dy * ay) / l2)}'/>`      // t : 0 au départ, 1 à l'arrivée
    + `<feComponentTransfer result='aM'><feFuncA type='table' tableValues='${Array.from({ length: 33 }, (z, i) => n3(1 - e(i / 32))).join(" ")}'/></feComponentTransfer>`;
}
function filtreChaine(c, vue) {       // → { id, svg } : le filtre SVG de toute la chaîne, ou null ; vue : la réduction d'une vignette (1 : la taille de la page)
  const l = listeFx(c).filter(x => !x.cache), force = c.fxf == null || c.fxf === "" || isNaN(+c.fxf) ? 1 : Math.max(0, Math.min(1, c.fxf / 100)); if (!l.length || !force) return null;
  const au = fxAu(c), fl = !!au && l.some(x => x.au), bb = fl || l.some(x => EFFETS[x.t] && EFFETS[x.t].bb), ech = vue || 1;      // bb : la chaîne se compte en parts de la boîte (la flèche, les effets faits de carreaux)
  const R = [fl && au.r, c.fxr].find(r => Array.isArray(r) && r[0] > 0 && r[1] > 0) || [800, 500];
  const lg = v => bb ? `${n5(v / R[0])} ${n5(v / R[1])}` : n3(v * ech);      // une longueur en px, dans les unités de la chaîne
  let cur = "SourceGraphic", h = fl ? rampeAu(au) : "", flou = false, large = false, marge = 0;
  const rgb = f => ["R", "G", "B"].map(k => `<feFunc${k} ${f}/>`).join("");
  l.forEach((x, i) => {
    const f = valFx(x, "f"), o = `in='${cur}' result='s${i}'`, avant = h.length;
    if (x.t === "flou") {               // comme blur() de CSS ; « bords nets » (le défaut) : le flou ne prend que ce qui est dans l'objet, ses bords ne fondent pas dans le noir
      if (x.doux && c.fxo !== "fond") { marge += 3 * f; h += `<feGaussianBlur ${o} stdDeviation='${lg(f)}'${bb ? " edgeMode='duplicate'" : ""}/>`; }      // (en parts de la boîte, WebKitGTK ne convertit la force d'un flou qu'avec edgeMode) ; le flou déborde de 3 fois sa force : la zone du filtre lui fait la place
      else { flou = true; h += `<feGaussianBlur in='${cur}' stdDeviation='${lg(f)}' edgeMode='duplicate'/><feComponentTransfer><feFuncA type='linear' slope='0' intercept='1'/></feComponentTransfer><feComposite in2='${cur}' operator='in' result='s${i}'/>`; }      // puis la forme d'avant : ce qui était transparent le reste      // l'alpha remis à 1 hors prémultiplication : chaque point garde la moyenne des seules couleurs de l'objet (Chromium oublie edgeMode sur une vidéo)
    }
    else if (x.t === "lum") h += `<feComponentTransfer ${o}>${rgb(`type='linear' slope='${n3(f / 100)}'`)}</feComponentTransfer>`;
    else if (x.t === "con") h += `<feComponentTransfer ${o}>${rgb(`type='linear' slope='${n3(f / 100)}' intercept='${n3(0.5 - f / 200)}'`)}</feComponentTransfer>`;
    else if (x.t === "sat") h += `<feColorMatrix ${o} type='saturate' values='${n3(f / 100)}'/>`;
    else if (x.t === "gris") h += `<feColorMatrix ${o} type='saturate' values='${n3(1 - f / 100)}'/>`;
    else if (x.t === "teinte") h += `<feColorMatrix ${o} type='hueRotate' values='${f}'/>`;
    else if (x.t === "inv") h += `<feComponentTransfer ${o}>${rgb(`type='table' tableValues='${n3(f / 100)} ${n3(1 - f / 100)}'`)}</feComponentTransfer>`;
    else if (x.t === "sep") { const a = 1 - f / 100, m = [0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a].map(n3);
      h += `<feColorMatrix ${o} type='matrix' values='${m.slice(0, 3).join(" ")} 0 0  ${m.slice(3, 6).join(" ")} 0 0  ${m.slice(6).join(" ")} 0 0  0 0 0 1 0'/>`; }
    else if (EFFETS[x.t]) { h += EFFETS[x.t].h(outilsEffet(x, i, cur, ech, bb, R, { marge: p => { marge += p; }, net: () => { flou = true; } })); if (EFFETS[x.t].large) large = true; }      // plus-effets.js
    else {                            // une texture : ses primitives (noms rendus uniques, grain mis à l'échelle), gardées dans la forme de ce qui est dessous, puis mêlées
      const k = coucheTexture(x, i); if (!k || !k.prim) return;
      const p = k.prim.replace(/(result|in2?)='([a-z])'/g, `$1='t${i}$2'`).replace(/ stitchTiles='stitch'/g, "")
        .replace(/baseFrequency='([^']+)'/g, (m, v) => `baseFrequency='${v.split(" ").map(z => +(z / k.tl / ech).toFixed(5)).join(" ")}'`);      // toujours par px, même en parts de la boîte (Chromium et Safari ne le convertissent pas)
      h += p + `<feComposite in2='${cur}' operator='in' result='k${i}'/><feBlend in='k${i}' in2='${cur}' mode='${/^[a-z-]+$/.test(x.m || "") ? x.m : TEXTURES[x.t][1]}' result='s${i}'/>`;
    }
    if (h.length === avant) return;
    if (fl && x.au) { h += `<feComposite in='s${i}' in2='aM' operator='in' result='m${i}'/><feComposite in='${cur}' in2='aM' operator='out' result='n${i}'/><feComposite in='m${i}' in2='n${i}' operator='arithmetic' k2='1' k3='1' result='u${i}'/>`; cur = `u${i}`; }      // la retouche, là où la flèche la veut ; ce qu'elle retouchait, ailleurs
    else cur = `s${i}`;
  });
  if (!h || cur === "SourceGraphic") return null;
  if (force < 1) h += `<feComposite in='${cur}' in2='SourceGraphic' operator='arithmetic' k2='${n3(force)}' k3='${n3(1 - force)}'/>`;      // la force de toute la chaîne (c.fxf) : mêlée à l'objet tel qu'il était
  /* « Bords fondus » : la zone par défaut du filtre (10 % autour de l'objet) coupait net le flou qui déborde (Sévane, 26.12, force au bout) ; elle
     s'agrandit alors de tout le débord, de chaque côté : en parts de l'objet quand sa taille est notée (c.fxr), trois fois le débord, de quoi le laisser
     rétrécir d'un écran à l'autre ; sinon en pixels, et 100 000 de large (Safari compte ces pixels depuis le coin de la page, et n'y dessine ni aplat ni bruit). */
  const part = Array.isArray(c.fxr) && c.fxr[0] > 0 && c.fxr[1] > 0 ? c.fxr.map(v => n5(3 * marge / (v * ech))) : null;
  const zone = bb ? (marge ? ` x='${n5(-marge / R[0])}' y='${n5(-marge / R[1])}' width='${n5(1 + 2 * marge / R[0])}' height='${n5(1 + 2 * marge / R[1])}'` : " x='0' y='0' width='1' height='1'") + " primitiveUnits='objectBoundingBox'"
    : marge ? part ? ` x='-${part[0]}' y='-${part[1]}' width='${n5(1 + 2 * part[0])}' height='${n5(1 + 2 * part[1])}'` : ` filterUnits='userSpaceOnUse' x='-${Math.ceil(marge)}' y='-${Math.ceil(marge)}' width='100000' height='100000'` : flou && !large ? " x='0' y='0' width='1' height='1'" : "";
  const corps = `<filter id='ID'${zone} color-interpolation-filters='sRGB'>${h}</filter>`, id = "mep-fx-" + hashTexte(corps);
  return { id, svg: corps.replace("id='ID'", `id='${id}'`) };
}
function listeFiltres(c) {
  const f = c.fil || {}, r = [];
  [["lum", "brightness", "%", 100], ["con", "contrast", "%", 100], ["sat", "saturate", "%", 100], ["gris", "grayscale", "%", 0], ["sep", "sepia", "%", 0], ["inv", "invert", "%", 0], ["teinte", "hue-rotate", "deg", 0], ["flou", "blur", "px", 0]]
    .forEach(([k, n, u, d]) => { if (f[k] != null && f[k] !== d) r.push(`${n}(${f[k]}${u})`); });
  ombresForme(c).forEach(x => r.push(`drop-shadow(${ombre(x, true)})`));
  const ch = c.fxo === "fond" || (c.sv && c.sv.fxs === "avec") ? null : filtreChaine(c); if (ch) r.push(`url(#${ch.id})`);      // la chaîne des retouches, après les filtres de toujours (sur le fond seul : voir compile ; c.sv.fxs = "avec" : elle n'arrive qu'au survol, declSurvol)
  return r;
}
function declFiltre(c) {
  const r = listeFiltres(c);
  if (!r.length) return c.fil && Object.keys(c.fil).some(k => c.fil[k] != null) ? "-webkit-filter:none!important;filter:none" + I : "";      // des filtres tous remis à zéro : ceux du gabarit s'en vont
  return `-webkit-filter:${r.join(" ")}!important;filter:${r.join(" ")}` + I;
}
const DECL_BOUTON_SITE = [["background-color", "bg", "var(--mep-c3,#9781ff)"], ["color", "co", "#0b0a10"], ["border-radius", "r", "0px"], ["border", "bd", "0 solid transparent"], ["box-shadow", "o", "none"],
  ["font-family", "f", "inherit"], ["font-weight", "g", "600"], ["text-transform", "m", "none"], ["letter-spacing", "e", "0px"]].map(x => `${x[0]}:var(--mep-b-${x[1]},${x[2]})` + I).join("");
const declStyle = id => [["font-family", "f"], ["font-size", "s"], ["font-weight", "g"], ["font-style", "i"], ["text-transform", "m"], ["letter-spacing", "e"], ["line-height", "l"], ["color", "c"]].map(x => `${x[0]}:var(--mep-${id}-${x[1]})` + I).join("");
function declCommun(c) {              // l'allure, la même sur tous les appareils
  if (!c) return "";
  let r = "";
  if (c.sb) r += DECL_BOUTON_SITE;       // le style de bouton du site (thème, modeles-ambiances.js) : des variables ; un réglage fait à la main, écrit plus loin, passe devant
  if (/^t\d+$/.test(c.st || "")) r += declStyle(c.st);      // un style de texte du thème du site (theme.js) : des variables que chaque page reçoit ; un réglage fait à la main, écrit plus loin, passe devant
  if (c.color) r += `color:${c.color}` + I;
  r += declFond(c);
  if (c.font) r += `font-family:${c.font}` + I;
  if (c.gras) r += `font-weight:${c.gras}` + I;
  if (c.ital) r += `font-style:${c.ital}` + I;
  r += declTrait(c);                     // le trait, son dessin, un surligneur (plus-lettres.js)
  if (c.maj) r += `text-transform:${c.maj}` + I;
  if (c.align) r += `text-align:${c.align}` + I;
  if (c.ls != null) r += `letter-spacing:${c.ls}px` + I;
  if (c.ws != null) r += `word-spacing:${c.ws}px` + I;
  if (c.retrait != null) r += `text-indent:${c.retrait}px` + I;
  if (c.blanc) r += `white-space:${c.blanc}` + I;
  if (c.cols) r += `column-count:${c.cols}` + I;
  if (c.colg != null && (c.cols || c.colst || c.colsm)) r += `column-gap:${c.colg}px` + I;
  r += declLettres(c) + declEcriture(c);      // l'ombre, le contour et l'effet des lettres ; petites capitales, césure, sens d'écriture… (plus-lettres.js)
  if (c.op != null && (c.op !== 1 || c.opf)) r += `opacity:${c.op}` + I;      // opf : une opacité de 1 qui doit quand même s'écrire (l'élément en a une plus faible d'origine)
  if (c.bordv === "h" || c.bordv === "b") r += (c.bordv === "h" ? "top:0!important;bottom:auto" : "top:auto!important;bottom:0") + I;      // une pièce d'un séparateur du site passée sur l'autre bord de sa section (son retournement : g.mh, g.mv)
  if (c.rond) r += "border-radius:50%" + I;
  else if (c.rayons && c.rayons.some(v => v != null)) r += `border-radius:${[0, 1, 2, 3].map(i => (c.rayons[i] == null ? c.rayon || 0 : c.rayons[i]) + "px").join(" ")}` + I;
  else if (c.rayon != null) r += `border-radius:${c.rayon}px` + I;
  r += declBordure(c.bd, bdDegUnJour(c)) + declOmbres(c) + declAllure(c);      // la bordure, les ombres, le second contour, le reflet (plus-allure.js)
  r += declFiltre(c);
  const bflou = c.bflou || (c.bflou == null ? flouTexture(c) : 0);      // le flou de ce qui est derrière : réglé dans Effets, sinon par une texture « Flou »
  if (bflou) r += `-webkit-backdrop-filter:blur(${bflou}px)!important;backdrop-filter:blur(${bflou}px)` + I;
  else if (c.bflou === 0) r += "-webkit-backdrop-filter:none!important;backdrop-filter:none" + I;
  if (c.mel) r += `mix-blend-mode:${c.mel}` + I;
  if (c.sansmasque) r += "-webkit-mask-image:none!important;mask-image:none" + I;      // le masque que le gabarit posait sur l'élément
  r += declFondu(c);                     // ses bords fondus (plus-bords.js)
  if (c.dep) r += `overflow:${c.dep}` + I;
  if (c.curseur) r += `cursor:${c.curseur}` + I;
  if (c.sv && plein(c.sv)) {
    const u = `${c.sv.duree == null ? 200 : c.sv.duree}ms ${c.sv.courbe || "ease"}`, V = varsFond(c);
    r += `transition:all ${u}${V.length ? ",background-image 0s" + V.map(x => `,${x} ${u}`).join("") : ""}${glisseFondu(c).map(x => `,${x} ${u}`).join("")}` + I;      // « all » ne prend pas les variables ; et Safari, lui, animerait aussi l'image de fond, qui ne se fond pas
  }
  if (c.css) r += String(c.css).replace(/[{}<>]/g, "").trim().replace(/;?$/, ";");
  return r;
}
/* L'allure quand la souris passe dessus (c.sv) : les mêmes réglages que l'allure ordinaire (le mode « Survol » de l'éditeur les règle tous),
   plus dx, dy, rot, sc (declSurvolGeo), duree, courbe et retard (le passage), et deux réglages d'avant ce mode : bdc (couleur de bordure), lum
   (luminosité). Un groupe en partie réglé (bordure, ombre, filtres) part de celui de l'allure ordinaire (un dégradé, lui, est un tout) : une ombre qui descend
   au survol garde sa couleur, une luminosité ajoutée garde le noir et blanc. */
const SV_HORS = /^(dx|dy|dw|dh|rot|sc|duree|courbe|retard|ap|bdc|lum|fs|lh|fxs|sv|css|st|html|href|src|alt|an|ga)$/, SV_GROUPES = /^(bd|omb|ombt|contour|fil|lt|dt|filet|refl|orne|fd)$/;
/* L'écriture de l'état dans la page : un sélecteur où « s » est celui de l'objet. Dans l'éditeur, l'état ne se voit que pendant
   qu'on le règle (la classe sur <html>). */
const ETAT_CSS = {
  ici: s => `:is(html:not(.mep-edit),html.mep-etat-ici) :is(:is(${s}):is([aria-current="page"],.mepw-ici),:is([aria-current="page"],.mepw-ici) :is(${s}))`,
  dfl: s => `:is(html:not(.mep-edit),html.mep-etat-dfl) :is(.scrolled :is(${s}),:is(${s}).scrolled)`,
};
/* Les éléments du site eux-mêmes (lot 20) : ce que leurs attributs règlent. null : l'attribut s'en va (applique.js). */
const ouiNon = v => v === "1" || v === 1 || v === true ? true : v === "0" || v === 0 || v === false ? false : null;
function attrsSite(s, c, attr) {
  const v = c.vid;
  if (v) {                              // une vidéo du site : lecture automatique, boucle, son, commandes, image d'attente
    const auto = ouiNon(v.auto), boucle = ouiNon(v.boucle), son = ouiNon(v.son), cmd = ouiNon(v.cmd);
    if (auto != null) { attr(s, "autoplay", auto ? "" : null); if (auto) attr(s, "playsinline", ""); }
    if (boucle != null) attr(s, "loop", boucle ? "" : null);
    if (son != null) attr(s, "muted", son ? null : "");
    if (cmd != null) attr(s, "controls", cmd ? "" : null);
    if (v.poster) attr(s, "poster", v.poster);
  }
  if (c.cadre && c.cadre.url) {         // une vidéo de YouTube ou de Vimeo intégrée par le gabarit : son adresse et sa lecture
    const d = Object.assign({}, c.cadre, { source: /youtu/.test(c.cadre.url) ? "youtube" : "vimeo" }), u = filmAdresse(d);
    if (u) { attr(s, "src", u); attr(s, "allow", "autoplay; fullscreen; picture-in-picture"); }
  }
  if (c.form) [["dest", "data-mep-dest"], ["objet", "data-mep-objet"], ["merci", "data-mep-merci"]].forEach(([k, a]) => { if (c.form[k]) attr(s, a, String(c.form[k])); });      // un formulaire : à qui, l'objet du mail, le mot après l'envoi (mep.formulaires)
  if (c.champ) {                        // un champ de formulaire
    const o = ouiNon(c.champ.oblig);
    if (c.champ.aide != null) attr(s, "placeholder", String(c.champ.aide));
    if (o != null) attr(s, "required", o ? "" : null);
    if (c.champ.sorte) attr(s, "type", c.champ.sorte);
    if (c.champ.nom) attr(s, "name", c.champ.nom);
  }
  if (c.lien) {                         // une image ou une zone du site qui mène quelque part d'un clic (vivant.js)
    attr(s, "data-mep-lien", String(c.lien)); attr(s, "role", "link"); attr(s, "tabindex", "0");
    if (c.lienc) attr(s, "data-mep-cible", "_blank");
  }
}
function declSurvol(v, c) {
  c = c || {}; const n = {}, m = {}; let r0 = "";
  for (const k in v) if (!SV_HORS.test(k)) n[k] = v[k];
  if (v.bdc && !(n.bd && n.bd.c)) n.bd = Object.assign({}, n.bd, { c: v.bdc });
  if (v.lum != null && !(n.fil && n.fil.lum != null)) n.fil = Object.assign({}, n.fil, { lum: v.lum });
  for (const k in n) {
    if (k === "lt" && n.lt.t && n.lt.t !== (c.lt || {}).t) m.lt = n.lt;      // un autre effet de lettres : il ne prend rien de celui de tous les jours
    else if (SV_GROUPES.test(k) && c[k] && typeof c[k] === "object" && typeof n[k] === "object") m[k] = Object.assign({}, c[k], n[k]);
    else if (k === "rayons" && Array.isArray(n[k])) m[k] = [0, 1, 2, 3].map(i => n[k][i] != null ? n[k][i] : c.rayons && c.rayons[i] != null ? c.rayons[i] : c.rayon != null ? c.rayon : null);
    else m[k] = n[k];
  }
  const passe = passageFond(c);      // une couleur au survol sur un dégradé ou une image : elle s'y fond peu à peu (passageFond)
  if (passe) { delete m.bg; r0 = passe === "deg" ? arretsDeg(c.deg).map((x, i) => `${varFond(i)}:${v.bg}` + I).join("") + "background-color:transparent" + I : `${varFond("v")}:${v.bg}` + I; }
  lettresSurvol(m, c);              // l'ombre, le contour et l'effet des lettres vont ensemble (plus-lettres.js)
  ombresSurvol(m, n, c); fonduSurvol(m, c);      // et les ombres de l'objet aussi (plus-allure.js), et ses bords fondus (plus-bords.js)
  if (m.bd && n.bd && n.bd.c && !n.bd.deg) delete m.bd.deg;      // une couleur de bordure au survol prend la place du dégradé
  if (n.op != null) m.opf = 1;      // une opacité de 1 au survol s'écrit aussi : l'objet peut être plus pâle d'ordinaire
  const fil = m.fil; delete m.fil;
  let r = r0 + declCommun(m);
  if (m.bd && bdDeg(c.bd) && !bdDeg(m.bd)) r += varsAnneau(m.bd);      // le tour cesse d'être en dégradé
  const fxs = v.fxs && listeFx(c).length && c.fxo !== "fond" ? (v.fxs === "sans" ? { fx: null } : { sv: null }) : null;      // la chaîne des retouches s'en va au survol, ou n'arrive qu'alors (sur le fond seul : voir compile)
  if (fxs || fil || (m.omb && (m.omb.forme || (c.omb && c.omb.forme)))) r += declFiltre(Object.assign({}, c, { fil: fil || c.fil, omb: m.omb || c.omb, ombs: m.omb ? m.ombs : c.ombs }, fxs)) || (fxs ? "-webkit-filter:none!important;filter:none" + I : "");      // les filtres du survol avec ceux de toujours et la chaîne des retouches (textures) : écrits après, ils l'emportent
  if (m.bd && !aBordure(m.bd) && m.bd.e !== 0 && m.bd.c) r += `border-color:${m.bd.c}` + I + `--mep-bc:${m.bd.c}` + I;      // seulement la couleur : la bordure (du gabarit ou réglée) change de couleur
  if (v.fs) r += `font-size:${v.fs}px` + I;
  if (v.lh) r += `line-height:${v.lh}` + I;
  return r;
}
function declSurvolGeo(g, v) {        // déplacement, taille, rotation au survol : s'ajoutent à la place de l'appareil (dw, dh : la largeur et la hauteur, en plus ou en moins)
  g = g || {};
  const tourne = v.dx || v.dy || v.rot || (v.sc != null && v.sc !== 1), dw = v.dw && g.w != null ? v.dw : 0, dh = v.dh && g.h != null && !g.hp ? v.dh : 0;
  let r = "";
  if (tourne) { const [sx, sy] = echelles(g), k = v.sc == null ? 1 : v.sc; r += `translate:${(g.x || 0) + (v.dx || 0)}px ${(g.y || 0) + (v.dy || 0)}px!important;rotate:${(g.rot || 0) + (v.rot || 0)}deg!important;scale:${+(sx * k).toFixed(4)} ${+(sy * k).toFixed(4)}` + I; }
  if (dw) r += (etire(g) ? `width:calc(var(--mw-l,100vw) ${g.wl > g.w ? "-" : "+"} ${Math.abs(g.wl - g.w)}px ${dw < 0 ? "-" : "+"} ${Math.abs(dw)}px)` : `width:${Math.max(1, g.w + dw)}px`) + I;
  if (dh) r += `height:${Math.max(1, g.h + dh)}px` + I;
  return r;
}
/* Un objet qui rétrécit ou s'écarte au survol quitterait la souris, qui le reprendrait aussitôt : il clignoterait. Survolé, il garde donc une zone
   invisible à la place exacte de son allure normale (sous son contenu, qui reste cliquable) : la souris y est encore sur lui. Les transformations
   de l'objet survolé sont défaites pour elle, dans l'ordre inverse (déplacement, rotation, échelle ; la taille comptée depuis le coin haut gauche).
   La zone existe aussi hors survol (sans prendre la souris) et passe au même rythme que l'objet : pendant qu'il part, elle ne bouge pas (exact pour
   un déplacement et une taille ; un peu plus grande pendant une rotation ou une réduction). Un objet qui rogne ce qui dépasse la rognerait : ses
   coins vont alors à son contenu (compile). */
function zoneSurvol(g, v) {
  g = g || {};
  if (g.incx || g.incy || g.pied || g.hp || A3D(g)) return "";      // inclinaison, séparateur du bas : rien de sûr à défaire
  const dw = v.dw && g.w != null ? v.dw : 0, dh = v.dh && g.h != null ? v.dh : 0, k = v.sc == null ? 1 : v.sc;
  if (!(v.dx || v.dy || v.rot || k < 1 || dw < 0 || dh < 0)) return "";      // plus grand, au même endroit : il couvre déjà sa place normale
  const [sx, sy] = echelles(g), r0 = g.rot || 0, r1 = r0 + (v.rot || 0), n = x => +x.toFixed(4);
  const t = `translate(${n(dw / 2)}px,${n(dh / 2)}px) scale(${n(1 / (sx * k))},${n(1 / (sy * k))}) rotate(${n(-r1)}deg) translate(${n(-dw / 2 - (v.dx || 0))}px,${n(-dh / 2 - (v.dy || 0))}px) rotate(${n(r0)}deg) scale(${n(sx)},${n(sy)})`;
  return `content:""!important;position:absolute!important;left:0!important;top:0!important;width:calc(100% - ${dw}px)!important;height:calc(100% - ${dh}px)!important;z-index:-1!important;transform:${t}!important;pointer-events:auto!important;background:none!important;`;
}
/* Un objet qui n'apparaît qu'au survol d'un autre (it.svpar, son déclencheur) : caché d'ordinaire, montré quand la souris est sur le déclencheur
   ou sur lui (une galerie qui apparaît se fait défiler), ou quand l'un d'eux a la main (clavier). Il apparaît et s'efface à sa durée et à son
   allure, sinon à celles du passage du déclencheur, et reste visible le temps de s'effacer : la souris a le temps d'aller du déclencheur à lui.
   Il n'a pas de survol à lui (l'éditeur le règle tel qu'il apparaît). Au toucher, un appui sur le déclencheur le montre (un écran tactile donne
   le survol à ce qui se touche comme un bouton : d'où le curseur de main). */
const sansSv = c => { const o = Object.assign({}, c); delete o.sv; return o; };
const APPARAIT = { bas: "translateY(40px)", haut: "translateY(-40px)", droite: "translateX(40px)", gauche: "translateX(-40px)", grandit: "scale(.8)", retrecit: "scale(1.15)" };      // l'effet d'apparition (c.sv.ap) : d'où il arrive ; rien : un fondu
function revele(s, it, el) {          // le temps de l'apparition : celui de l'objet (son c.sv : duree, courbe, retard, ap), sinon celui du passage de son déclencheur
  const T = it.svpar, st = ((el[T] || {}).c || {}).sv || {}, ap = ((it.c || {}).sv) || {}, lu = (k, d) => ap[k] != null ? ap[k] : st[k] != null ? st[k] : d;
  const ms = Math.max(0, +lu("duree", 200) || 0), u = `${ms}ms ${lu("courbe", "") || "ease"}`, ret = Math.max(0, Math.round(+lu("retard", 0) || 0));
  const penche = ["d", "m", "t"].some(q => { const g = it[q] || {}; return g.incx || g.incy || g.pied || A3D(g); }), fx = !penche && APPARAIT[ap.ap] || "";      // un objet penché (skew) porte déjà une transformation : il apparaît en fondu
  const c = it.c || {}, op = c.op != null ? c.op : 1, tc = ["opacity"].concat(fx ? ["transform"] : []);
  const vu = [`${T}:hover`, `${s}:hover`, `${T}:focus-within`, `${s}:focus-within`].map(x => `html:not(.mep-edit) body:has(${x}) ${s}`).join(",");
  return `${s}{opacity:0!important;visibility:hidden!important;transition:${tc.map(x => `${x} ${u}`).join(",")},visibility 0s linear ${Math.max(ms, 300)}ms!important}`
    + (fx ? `${s}:not([data-mep-vu]){transform:${fx}!important}` : "")      // caché, il attend à son point de départ (dans l'éditeur aussi, pour « ▶ Voir » ; sauf choisi en Normal, où il se voit en pâle à sa place)
    + `${vu}{opacity:${op}!important;visibility:visible!important;${fx ? "transform:none!important;" : ""}transition:${tc.map(x => `${x} ${u} ${ret}ms`).join(",")},visibility 0s ${ret}ms!important}`
    + `@media (hover:none){html:not(.mep-edit) ${T}{cursor:pointer}}`;
}
function declImage(c) {
  if (!c) return "";
  let r = "";
  if (c.fit) r += `object-fit:${c.fit}` + I;
  if (c.posx != null || c.posy != null) r += `object-position:${c.posx == null ? 50 : c.posx}% ${c.posy == null ? 50 : c.posy}%` + I;
  if (zoomImage(c)) r += `transform:${transfoZoom(c)}` + I;
  return r;
}
/* Le zoom grossit l'image autour de son point de cadrage : « Cadrage » la promène alors dans les deux sens. Il se dit par un décalage plus
   une échelle, sans toucher à « transform-origin » : une image tournée garde le milieu de son cadre pour pivot. */
const pointCadre = c => [c.posx == null ? 50 : +c.posx, c.posy == null ? 50 : +c.posy];
function transfoZoom(c) { const z = zoomImage(c), d = v => +((1 - z) * (v - 50)).toFixed(3) + "%", p = pointCadre(c); return (p[0] === 50 && p[1] === 50 ? "" : `translate(${d(p[0])},${d(p[1])}) `) + `scale(${z})`; }
/* Une image du site n'a pas de cadre autour d'elle : grossie, elle déborderait. On la découpe donc à la place de son cadre, coins compris
   (la découpe se dit dans les mesures de l'image avant qu'elle soit grossie, d'où les divisions par le zoom). */
function cadreZoom(it) {
  const c = it.c || {}, z = zoomImage(c); if (!z) return "";
  const [x, y] = pointCadre(c), k = 1 - 1 / z, f = v => +(v * k).toFixed(3) + "%", r = v => +(v / z).toFixed(2) + "px";
  const coins = c.rond ? "50%" : c.rayons && c.rayons.some(v => v != null) ? [0, 1, 2, 3].map(i => r(c.rayons[i] == null ? c.rayon || 0 : c.rayons[i])).join(" ") : c.rayon != null ? r(c.rayon) : it.rz ? r(it.rz) : "";
  const cp = `inset(${f(y)} ${f(100 - x)} ${f(100 - y)} ${f(x)}${coins ? " round " + coins : ""})`;
  return `-webkit-clip-path:${cp}!important;clip-path:${cp}` + I;
}
const coupeHaut = (t, sep) => { const r = []; let n = 0, d = 0; [...t].forEach((x, i) => { if (x === "(") n++; else if (x === ")") n--; else if (!n && sep.test(x)) { if (i > d) r.push(t.slice(d, i)); d = i + 1; } }); if (d < t.length) r.push(t.slice(d)); return r.map(v => v.trim()).filter(Boolean); };      // coupe un texte CSS sans entrer dans ses parenthèses
function formeZoom(cp, c) {           // une forme ou des bords tordus sur une image du site grossie : la même forme, ramenée à la place du cadre
  const z = zoomImage(c), p = pointCadre(c), m = /^(polygon|ellipse)\((.*)\)$/.exec(cp); if (!z || !m) return cp;
  const point = (t, i) => { const v = /^-?[\d.]+%?$/.test(t) && (/%$/.test(t) || +t === 0) ? parseFloat(t) : null; return v == null ? `calc(${p[i]}% + (${t} - ${p[i]}%) / ${z})` : +(p[i] + (v - p[i]) / z).toFixed(3) + "%"; };
  if (m[1] === "polygon") { const l = coupeHaut(m[2], /,/), r = /^(evenodd|nonzero)$/.test(l[0]) ? [l.shift()] : []; return `polygon(${r.concat(l.map(q => coupeHaut(q, /\s/).map(point).join(" "))).join(",")})`; }
  const e = coupeHaut(m[2], /\s/), at = e.indexOf("at"); return `ellipse(${e.slice(0, at).map(t => +(parseFloat(t) / z).toFixed(3) + "%").join(" ")} at ${e.slice(at + 1).map(point).join(" ")})`;
}
const PLEIN_CADRE = /^(image|film|plan|code|galerie)$/;      // les ajouts dont le contenu remplit le cadre : il en prend les coins
const aCoins = c => !!c && !!(c.rond || (c.rayons && c.rayons.some(v => v > 0)) || c.rayon > 0);
const zoomImage = c => c && c.zoom > 0 && +c.zoom !== 100 ? +(c.zoom / 100).toFixed(4) : 0;      // 1,5 pour 150 % ; 0 : pas de zoom
/* Un fond (image ou vidéo) et le défilement de la page : c.defil, noté sur la boîte qui porte le fond (celle que le gabarit fixe à l'écran ou
   étale derrière le contenu ; porteurFond, dans separateurs.js). t : "fixe" (il reste en place et la page défile par-dessus : sa bande est une
   fenêtre), "suit" (il défile avec sa bande), "para" (il défile plus lentement), "vite" (plus vite), "cote" (il glisse vers v : d, g, hd, hg, bd
   ou bg) ; f : la force, en % de la bande, dont le fond dépasse d'autant de chaque côté où il bouge ; de : ce que fait le gabarit ; rel, clip :
   la boîte autour devient le repère du fond, ou le découpe ; tel : faux pour laisser le téléphone comme dans le gabarit.
   ef : les effets qui s'y ajoutent, { zoom: { t (le modèle), a, m, b (ses valeurs quand la bande arrive, au milieu de l'écran, quand elle part ;
   rien : celles du modèle), z (la part de la traversée que prennent l'arrivée et le départ, en %) }, … }.
   --mw-p (le passage de la bande à l'écran, de 0 à 1) et --mw-r (les proportions du fond) viennent de vivant.js. */
const EFFETS_FOND = {                  // [nom, unité, valeur au repos, minimum, maximum, pas, étalement, modèles : { clé: [nom, arrivée, milieu, départ] }]
  zoom: ["Zoom", "%", 100, 100, 300, 5, 50, { approche: ["S'approche", 100, 115, 130], eloigne: ["S'éloigne", 130, 115, 100], respire: ["S'approche, puis s'éloigne", 100, 125, 100], creux: ["S'éloigne, puis s'approche", 130, 100, 130] }],
  tourne: ["Rotation", "°", 0, -45, 45, 1, 50, { droite: ["Penche vers la droite", -6, 0, 6], gauche: ["Penche vers la gauche", 6, 0, -6], redresse: ["Se redresse en arrivant", -10, 0, 0], bascule: ["Bascule en partant", 0, 0, 10] }],
  op: ["Fondu", "", 1, 0, 1, 0.05, 35, { arrive: ["Apparaît en arrivant", 0, 1, 1], part: ["S'efface en partant", 1, 1, 0], deux: ["Apparaît, puis s'efface", 0, 1, 0] }],
  flou: ["Flou", "px", 0, 0, 40, 1, 35, { arrive: ["Devient net en arrivant", 14, 0, 0], part: ["Se floute en partant", 0, 0, 14], deux: ["Net au milieu seulement", 14, 0, 14] }],
  sat: ["Couleurs", "%", 100, 0, 300, 5, 35, { arrive: ["Du noir et blanc à la couleur", 0, 100, 100], part: ["De la couleur au noir et blanc", 100, 100, 0], deux: ["En couleur au milieu seulement", 0, 100, 0], vives: ["Plus vives au milieu", 100, 180, 100] }],
  lum: ["Lumière", "%", 100, 0, 300, 5, 35, { arrive: ["S'allume en arrivant", 15, 100, 100], part: ["S'éteint en partant", 100, 100, 15], deux: ["Éclairé au milieu seulement", 15, 100, 15], eblouit: ["Éblouit en arrivant", 220, 100, 100] }],
  teinte: ["Teinte", "°", 0, -180, 180, 5, 50, { glisse: ["Change de teinte", -60, 0, 60], tour: ["Fait le tour des couleurs", -180, 0, 180] }],
};
const BOUGE_FOND = { para: 1, vite: 1, cote: 1 };      // les modes où le fond se déplace dans sa bande
const SENS_FOND = { d: "Vers la droite", g: "Vers la gauche", hd: "En montant vers la droite", hg: "En montant vers la gauche", bd: "En descendant vers la droite", bg: "En descendant vers la gauche" };
const effetsFond = d => Object.keys(EFFETS_FOND).filter(k => d && d.ef && d.ef[k] && EFFETS_FOND[k][7][d.ef[k].t]);
function valEffet(k, x) {             // les valeurs d'un effet, complétées par celles de son modèle
  const E = EFFETS_FOND[k], M = E[7][x.t], v = (n, de) => (x[n] == null || x[n] === "" || isNaN(x[n]) ? de : Math.max(E[3], Math.min(E[4], +x[n])));
  return { a: v("a", M[1]), m: v("m", M[2]), b: v("b", M[3]), z: Math.max(5, Math.min(50, +x.z || E[6])) };
}
function exprEffet(k, x) {            // la valeur du moment, écrite pour calc()
  const v = valEffet(k, x), z = nb(v.z / 100), p = "var(--mw-p,.5)";
  return `(${nb(v.m)} + ${nb(v.a - v.m)}*(1 - clamp(0,${p}/${z},1)) + ${nb(v.b - v.m)}*clamp(0,(${p} - ${nb(1 - v.z / 100)})/${z},1))`;
}
function declFondDefile(s, d) {
  const autour = `:has(> :is(${s}))`, r = { decl: "", autour: "", donnee: null }, place = d.t !== d.de;      // le même mode que le gabarit, noté pour ses seuls effets : la place du fond ne change pas
  if (BOUGE_FOND[d.t]) {
    const f = Math.max(2, Math.min(60, +d.f || 20)) / 100, v = d.t === "cote" ? (SENS_FOND[d.v] ? d.v : "d") : d.t === "vite" ? "h" : "b";
    const sx = /d$/.test(v) ? 1 : /g$/.test(v) ? -1 : 0, sy = v[0] === "b" ? 1 : v[0] === "h" ? -1 : 0;
    const bord = k => (k ? nb(-f * 100) + "%" : "0"), taille = k => (k ? nb(100 + 200 * f) : 100) + "%", va = k => (k ? `calc((var(--mw-p,.5) - .5)*${nb(k * 200 * f / (1 + 2 * f))}%)` : "0");
    r.decl = `position:absolute!important;inset:${bord(sy)} ${sx ? "auto" : "0"} auto ${bord(sx)}!important;width:${taille(sx)}!important;max-width:none!important;height:${taille(sy)}!important;margin:0!important;translate:${va(sx)} ${va(sy)}` + I;
  } else if (place && d.t === "fixe") r.decl = "position:fixed!important;inset:0!important;width:100%!important;height:100vh!important;margin:0" + I;
  else if (place && d.t === "suit") r.decl = "position:absolute!important;inset:0!important;width:100%!important;height:100%!important;margin:0" + I;
  if (BOUGE_FOND[d.t] || effetsFond(d).length) r.donnee = { s, d: { b: 1, py: 0, zone: 0, sortie: 0, q: 0 } };
  if (d.rel && d.t !== "fixe") r.autour += `${autour}{position:relative!important}`;
  if (d.clip) r.autour += `${autour}{clip-path:inset(0)!important}`;
  return r;
}
function declEffetsFond(g, c, d) {    // les effets du fond sur un appareil, par-dessus ce que ses autres réglages lui donnent déjà
  const ks = effetsFond(d); if (!ks.length) return "";
  g = g || {}; const x = {}, [sx, sy] = echelles(g); let r = "";
  ks.forEach(k => { x[k] = exprEffet(k, d.ef[k]); });
  // un fond qui tourne montrerait ses coins, un fond flou ses bords : il grossit juste de quoi couvrir encore sa bande
  const plus = [x.zoom && `${x.zoom}/100`, x.tourne && `(1 + max(${x.tourne},-1*${x.tourne})*.01746*var(--mw-r,2.5))`, x.flou && `(1 + ${x.flou}/100)`].filter(Boolean).join("*");
  if (plus) r += `scale:calc(${nb(sx)}*${plus}) calc(${nb(sy)}*${plus})` + I;
  if (x.tourne) r += `rotate:calc(1deg*(${nb(g.rot || 0)} + ${x.tourne}))` + I;
  if (x.op) r += `opacity:calc(${c.op == null ? 1 : c.op}*${x.op})` + I;
  const f = [x.flou && `blur(calc(1px*${x.flou}))`, x.sat && `saturate(calc(${x.sat}/100))`, x.lum && `brightness(calc(${x.lum}/100))`, x.teinte && `hue-rotate(calc(1deg*${x.teinte}))`].filter(Boolean);
  if (f.length) { const t = f.concat(listeFiltres(c)).join(" "); r += `-webkit-filter:${t}!important;filter:${t}` + I; }
  return r;
}

/* ---------- les ajouts ---------- */
const aFichier = u => /^(\.\.\/)?(photos|videos|fichiers)\//.test(u || "");      // un fichier du site, qu'un lien peut enregistrer (d.dl) au lieu de l'ouvrir
function htmlAjout(a, it) {          // it : les réglages de place de l'ajout (certains éléments s'en servent pour choisir la bonne taille de photo)
  const d = a.data || {}, lien = d.dl && aFichier(d.href) ? " download" : d.cible ? ' target="_blank" rel="noopener"' : "";
  if (ELEMENTS[a.type]) return ELEMENTS[a.type].html(d, a, it || {});      // les éléments tout faits : voir elements.js
  if (a.type === "texte") return `<div${/^[1-3]$/.test(d.niv || "") ? ` role="heading" aria-level="${d.niv}"` : ""}>${d.html || ""}</div>`;      // son rôle : mep.py en fait une vraie balise de titre
  if (a.type === "bouton") return `<a href="${esc(d.href || "#")}"${lien}>${d.html || ""}</a>`;
  if (a.type === "image") {
    if (d.clic === "agrandir") { const s = tailles(d.src); return `<img class="mepw-zoom" src="${esc(d.src || "")}" alt="${esc(d.alt || "")}"${s ? ` data-grand="${esc(d.full || `${s.base}-${s.t[s.t.length - 1]}${s.ext}`)}"` : attr("data-grand", d.full)}${d.legende ? ` data-leg="${esc(d.legende)}"` : ""}${attr("data-cag", texteCag(d.cag))}>`; }
    const i = `<img src="${esc(d.src || "")}" alt="${esc(d.alt || "")}">`; return d.href ? `<a href="${esc(d.href)}"${lien} style="display:block;width:100%;height:100%">${i}</a>` : i;
  }
  if (a.type === "ligne") {
    const c = esc(d.couleur || "#9781ff"), k = tiretsLigne(d), bout = k.bout || (d.bouts === "rond" || !d.bouts ? "round" : d.bouts);
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${traceLigne(d, it)}" fill="none" ${/^#[0-9a-f]{3,8}$/i.test(c) ? `stroke="${c}"` : `style="stroke:${c}"`} stroke-width="${d.ep || 4}"${k.suite ? ` stroke-dasharray="${k.suite}"` : ""} vector-effect="non-scaling-stroke" stroke-linecap="${bout}" stroke-linejoin="${d.courbe || bout === "round" ? "round" : "miter"}"/></svg>`;
  }
  if (a.type === "separateur") return htmlSeparateur(d, (it || {}).c);
  if (a.type === "boite") return d.href ? `<a class="mepb-lien" href="${esc(d.href)}"${lien}${attr("aria-label", d.nomLien)}></a>` : "";      // une boîte : rien à elle que son lien, étalé derrière ses objets
  return "<div></div>";
}
/* Une boîte conteneur (type « boite ») porte d'autres ajouts : leur « dans » est son repère, et leur balise vit dans la sienne. Elle les emmène
   donc quand elle bouge, tourne, grandit, se cache ou réagit au survol, et coupe ce qui dépasse d'elle (sauf « Ce qui dépasse »). Leur place se
   dit en CSS, comptée depuis le bord intérieur de la boîte (declAccroche), comme dans une section ajoutée. */
function rangeBoites(aj) {            // chaque boîte juste avant ce qu'elle contient : applique.js et mep.py posent les ajouts dans cet ordre
  const cles = new Set(aj.map(cleAjout)), par = {}, r = [];      // un module tient aussi ses zones (zones.js)
  const pose = a => { r.push(a); (par[cleAjout(a)] || []).forEach(pose); };
  aj.forEach(a => { if (cles.has(a.dans)) (par[a.dans] = par[a.dans] || []).push(a); });
  aj.forEach(a => { if (!cles.has(a.dans)) pose(a); });
  return r;
}
const fondPeint = c => !!c && (!!c.bgi || !!(c.deg && c.deg.c1) || !!(c.tex && listeTextures(c).length) || (!!c.bg && !/^#[0-9a-f]{6}00$|^transparent$/i.test(c.bg)));
/* Un ajout posé dans une section ajoutée : sa place se dit en CSS (son point d'accroche en pourcentage de la section), sans script.
   C'est ce qui permet à mep.py d'écrire une page créée de zéro toute faite dans son fichier. */
function declAccroche(g) {
  g = g || {};
  if (FIXES[g.fixe]) return "";
  const h = g.acc === "c" ? "50%" : g.acc === "d" ? "100%" : "0", v = g.accy === "m" ? "50%" : g.accy === "b" ? "100%" : "0";
  const au = (k, p) => `${k}:${p}` + I + (p === "50%" ? `${k}:round(50%,1px)` + I : "");      // sur un pixel entier quand le navigateur sait arrondir
  return au("left", h) + au("top", v) + (etire(g) ? `width:calc(100% ${g.wl > g.w ? "-" : "+"} ${Math.abs(g.wl - g.w)}px)` + I : "");
}
/* ---------- les fenêtres surgissantes ---------- */
/* Une fenêtre surgissante est une section ajoutée (sec[].fen) dont la boîte <mep-s> vit dans un voile <mep-f> posé sur l'écran
   (applique.js : mepFenetre) ; elle se garnit d'objets comme une section. Ses réglages sont ceux d'une zone (taille, fond, bords…),
   plus, par appareil : fp (le bord ou le coin de l'écran où elle se range : hg, hc… bd comme un objet épinglé ; rien : le centre),
   lp (toute la largeur), x et y (décalage) ; et, dans c.fen : ouv (ce qui l'ouvre : rien = un lien seulement, arrivee, defile, sortie,
   repos), delai, pct, freq (rien = une fois par session, toujours, jour, semaine, une, ferme), croix, xc, xf, xt, xp (la croix : faux pour
   s'en passer, sa couleur, sa pastille, sa taille, sa place), dehors et echap (faux : un clic à côté, la touche Échap ne la ferment pas),
   auto (elle se ferme seule, en secondes), fond et flou (le voile), vdeg et vang (le voile en dégradé : sa seconde couleur, son angle),
   vimg (une image derrière le voile, que sa couleur teinte), libre (pas de voile : la page reste utilisable), marge (au bord de l'écran),
   anim et dur (son apparition), part (son départ : rien = en fondu, retour = par où elle est arrivée, aucune = d'un coup), du et au (les
   jours, « 2027-01-31 », entre lesquels elle s'ouvre toute seule). Un lien vers #mep-fen-<id> l'ouvre, un lien vers #mep-ferme la ferme
   (vivant.js). */
const FEN_VOILE = "#0b0a10b8", FEN_L = { d: 560, t: 560, m: 340 }, FEN_ANIMS = { zoom: 300, haut: 300, bas: 300, gauche: 300, droite: 300, deplie: 800, retourne: 700, porte: 700, tombe: 900, ressort: 700, tourbillon: 700, enseigne: 1100, feuille: 900, tele: 550, rideau: 700, store: 600, iris: 700, glitch: 500 };      // comment une fenêtre arrive → sa durée d'office (ms)
const dureeFen = f => f.dur == null || f.dur === "" ? FEN_ANIMS[f.anim] || 300 : Math.max(0, +f.dur || 0);
const FEN_ECRAN = { d: 1280, t: 1280, m: 390 };      // l'écran pour lequel une fenêtre est dessinée dans l'éditeur : le plus étroit des ordinateurs (sur tablette, elle garde ses mesures et se réduit), le téléphone
/* Le voile est posé au bout du corps de la page : ses règles de place sont « !important », pour qu'aucune règle du site
   (« body > * », par exemple) ne le déplace ni ne le montre. */
const CSS_FENETRE = "mep-f{position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;z-index:2147483550!important;box-sizing:border-box!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;margin:0!important;border:0!important;transform:none!important;float:none!important;overflow:auto!important;overscroll-behavior:contain;opacity:1;visibility:visible}"
  + "mep-f:not([data-ouvert]){display:none!important}mep-f[data-ouvert]{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:stretch!important;justify-content:flex-start!important}"
  + "mep-f>mep-s{flex:none!important;margin:auto;overflow:visible;float:none!important}mep-f>mep-s:focus{outline:none}"
  + "mep-f[data-libre]{pointer-events:none;z-index:2147483540!important}mep-f[data-libre]>mep-s{pointer-events:auto}"      // sans voile : sous les fenêtres qui prennent la main
  + "mep-f .mepf-x{all:unset;box-sizing:border-box;position:absolute;z-index:50;top:8px;right:8px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:50%;font:400 26px/1 system-ui,-apple-system,sans-serif;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent}"
  + "mep-f .mepf-x:hover{opacity:.7}mep-f .mepf-x:focus-visible{outline:2px solid currentColor;outline-offset:2px}"
  + "@keyframes mepf-voile{from{opacity:0}}@keyframes mepf-part{to{opacity:0}}@keyframes mepf-zoom{from{transform:scale(.86)}}"
  + "@keyframes mepf-haut{from{transform:translateY(-60px)}}@keyframes mepf-bas{from{transform:translateY(60px)}}@keyframes mepf-gauche{from{transform:translateX(-80px)}}@keyframes mepf-droite{from{transform:translateX(80px)}}"
  + "@keyframes mepf-zoom-p{to{transform:scale(.86)}}@keyframes mepf-haut-p{to{transform:translateY(-60px)}}@keyframes mepf-bas-p{to{transform:translateY(60px)}}@keyframes mepf-gauche-p{to{transform:translateX(-80px)}}@keyframes mepf-droite-p{to{transform:translateX(80px)}}"
  // comme du papier, une porte, une enseigne, un vieux téléviseur… Chaque étape porte sa courbe ; ce qui dévoile (rideau, store, iris) passe par un masque, plus large que la fenêtre : sa forme à elle (un ticket, un bord tordu) et ce qui en dépasse restent
  + "@keyframes mepf-deplie{0%{transform:perspective(1400px) rotateX(-92deg);transform-origin:50% 0;animation-timing-function:ease-in}45%{transform:perspective(1400px) rotateX(16deg);transform-origin:50% 0;animation-timing-function:ease-in-out}72%{transform:perspective(1400px) rotateX(-7deg);transform-origin:50% 0;animation-timing-function:ease-in-out}100%{transform:perspective(1400px) rotateX(0deg);transform-origin:50% 0}}@keyframes mepf-deplie-p{to{transform:perspective(1400px) rotateX(-92deg);transform-origin:50% 0}}"
  + "@keyframes mepf-retourne{from{transform:perspective(1600px) rotateY(-120deg) scale(.8)}}@keyframes mepf-retourne-p{to{transform:perspective(1600px) rotateY(90deg) scale(.8)}}"
  + "@keyframes mepf-porte{from{transform:perspective(1600px) rotateY(-95deg);transform-origin:0 50%}to{transform:perspective(1600px) rotateY(0deg);transform-origin:0 50%}}@keyframes mepf-porte-p{to{transform:perspective(1600px) rotateY(-95deg);transform-origin:0 50%}}"
  + "@keyframes mepf-tombe{0%{transform:translateY(-110vh);animation-timing-function:cubic-bezier(.5,0,.9,.6)}48%{transform:translateY(0);animation-timing-function:cubic-bezier(.1,.5,.5,1)}64%{transform:translateY(-34px);animation-timing-function:cubic-bezier(.5,0,.9,.6)}78%{transform:translateY(0);animation-timing-function:cubic-bezier(.1,.5,.5,1)}88%{transform:translateY(-9px);animation-timing-function:cubic-bezier(.5,0,.9,.6)}100%{transform:translateY(0)}}@keyframes mepf-tombe-p{to{transform:translateY(110vh)}}"
  + "@keyframes mepf-ressort{0%{transform:scale(.3);animation-timing-function:ease-out}45%{transform:scale(1.07);animation-timing-function:ease-in-out}68%{transform:scale(.97);animation-timing-function:ease-in-out}86%{transform:scale(1.015);animation-timing-function:ease-in-out}100%{transform:scale(1)}}@keyframes mepf-ressort-p{to{transform:scale(.3)}}"
  + "@keyframes mepf-tourbillon{from{transform:rotate(-220deg) scale(.1)}}@keyframes mepf-tourbillon-p{to{transform:rotate(160deg) scale(.1)}}"
  + "@keyframes mepf-enseigne{0%{transform:translateY(-70vh) rotate(-16deg);transform-origin:50% -40px;animation-timing-function:ease-out}32%{transform:translateY(0) rotate(11deg);transform-origin:50% -40px;animation-timing-function:ease-in-out}52%{transform:translateY(0) rotate(-7deg);transform-origin:50% -40px;animation-timing-function:ease-in-out}70%{transform:translateY(0) rotate(4deg);transform-origin:50% -40px;animation-timing-function:ease-in-out}86%{transform:translateY(0) rotate(-1.6deg);transform-origin:50% -40px;animation-timing-function:ease-in-out}100%{transform:translateY(0) rotate(0deg);transform-origin:50% -40px}}@keyframes mepf-enseigne-p{to{transform:translateY(-70vh) rotate(8deg)}}"
  + "@keyframes mepf-feuille{0%{transform:translate(-90px,-60vh) rotate(-24deg);animation-timing-function:ease-in-out}38%{transform:translate(70px,-26vh) rotate(16deg);animation-timing-function:ease-in-out}72%{transform:translate(-26px,-6vh) rotate(-7deg);animation-timing-function:ease-in-out}100%{transform:translate(0,0) rotate(0deg)}}@keyframes mepf-feuille-p{to{transform:translate(60px,60vh) rotate(18deg)}}"
  + "@keyframes mepf-tele{0%{transform:scale(.02,.006);filter:brightness(4);animation-timing-function:ease-out}45%{transform:scale(1,.006);filter:brightness(4);animation-timing-function:cubic-bezier(.2,.8,.2,1)}100%{transform:scale(1,1);filter:brightness(1)}}@keyframes mepf-tele-p{0%{transform:scale(1,1)}60%{transform:scale(1,.006);filter:brightness(4)}100%{transform:scale(0,.006);filter:brightness(4)}}"
  + "@keyframes mepf-rideau{from{-webkit-mask:linear-gradient(#000 0 0) 50% 50%/0% calc(100% + 240px) no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% 50%/0% calc(100% + 240px) no-repeat border-box no-clip;animation-timing-function:cubic-bezier(.5,0,.2,1)}to{-webkit-mask:linear-gradient(#000 0 0) 50% 50%/calc(100% + 240px) calc(100% + 240px) no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% 50%/calc(100% + 240px) calc(100% + 240px) no-repeat border-box no-clip}}@keyframes mepf-rideau-p{from{-webkit-mask:linear-gradient(#000 0 0) 50% 50%/100% calc(100% + 240px) no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% 50%/100% calc(100% + 240px) no-repeat border-box no-clip}to{-webkit-mask:linear-gradient(#000 0 0) 50% 50%/0% calc(100% + 240px) no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% 50%/0% calc(100% + 240px) no-repeat border-box no-clip}}"
  + "@keyframes mepf-store{from{-webkit-mask:linear-gradient(#000 0 0) 50% -120px/calc(100% + 240px) 0% no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% -120px/calc(100% + 240px) 0% no-repeat border-box no-clip;animation-timing-function:cubic-bezier(.5,0,.2,1)}to{-webkit-mask:linear-gradient(#000 0 0) 50% -120px/calc(100% + 240px) calc(100% + 240px) no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% -120px/calc(100% + 240px) calc(100% + 240px) no-repeat border-box no-clip}}@keyframes mepf-store-p{from{-webkit-mask:linear-gradient(#000 0 0) 50% 0/calc(100% + 240px) 100% no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% 0/calc(100% + 240px) 100% no-repeat border-box no-clip}to{-webkit-mask:linear-gradient(#000 0 0) 50% 0/calc(100% + 240px) 0% no-repeat border-box no-clip;mask:linear-gradient(#000 0 0) 50% 0/calc(100% + 240px) 0% no-repeat border-box no-clip}}"
  + "@keyframes mepf-iris{from{-webkit-mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/0% 0% no-repeat border-box no-clip;mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/0% 0% no-repeat border-box no-clip;animation-timing-function:cubic-bezier(.5,0,.5,1)}to{-webkit-mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/230% 230% no-repeat border-box no-clip;mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/230% 230% no-repeat border-box no-clip}}@keyframes mepf-iris-p{from{-webkit-mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/200% 200% no-repeat border-box no-clip;mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/200% 200% no-repeat border-box no-clip}to{-webkit-mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/0% 0% no-repeat border-box no-clip;mask:radial-gradient(circle closest-side,#000 calc(100% - 1px),#0000) 50% 50%/0% 0% no-repeat border-box no-clip}}"
  + "@keyframes mepf-glitch{0%{transform:translate(-26px,6px) skewX(14deg);filter:hue-rotate(90deg) saturate(3);animation-timing-function:steps(1)}14%{transform:translate(20px,-8px) skewX(-9deg);animation-timing-function:steps(1)}28%{transform:translate(-12px,3px) scale(1.03,.97);filter:hue-rotate(-60deg) saturate(2);animation-timing-function:steps(1)}44%{transform:translate(0,0);filter:none;animation-timing-function:steps(1)}62%{transform:translate(9px,0) skewX(5deg);animation-timing-function:steps(1)}74%{transform:translate(-5px,2px);filter:hue-rotate(40deg);animation-timing-function:steps(1)}86%{transform:translate(0,0);filter:none}100%{transform:translate(0,0);filter:none}}@keyframes mepf-glitch-p{0%{transform:translate(14px,0) skewX(-10deg);animation-timing-function:steps(1)}50%{transform:translate(-20px,5px) skewX(12deg);animation-timing-function:steps(1)}100%{transform:translate(30px,0)}}"
  + "@media (prefers-reduced-motion:no-preference){mep-f[data-ferme]{animation:mepf-part .18s ease forwards!important;pointer-events:none}}";
const propreCss = v => String(v).replace(/[{}<>;\\]/g, "");
const margeFen = it => { const f = ((it || {}).c || {}).fen || {}; return Math.max(0, f.marge == null ? 16 : +f.marge || 0); };      // ce qu'une fenêtre laisse libre au bord de l'écran
/* Sa largeur : jamais plus que cet écran, marges comprises. Dans l'éditeur, une fenêtre n'est donc jamais réduite (voir ajusteFen) :
   ses mesures y restent celles qu'on règle, et le cadre de sélection, qui ne connaît pas « zoom », reste juste. */
const largeFen = (g, q, marge) => Math.max(40, Math.min((g || {}).w == null ? FEN_L[q] : +g.w || FEN_L[q], FEN_ECRAN[q] - 2 * marge));
function declFenGeo(g, q, marge) {    // la boîte d'une fenêtre dans l'écran, par appareil : le bord ou le coin où elle se range, et sa largeur
  g = g || {};
  const p = FIXES[g.fp] || "mc", m = libre => libre ? "auto" : "0";
  let r = `margin:${m(p[0] !== "h")} ${m(p[1] !== "d")} ${m(p[0] !== "b")} ${m(p[1] !== "g")}` + I;
  if (g.lp) r += "width:100%!important;max-width:none" + I;
  else r += `width:${largeFen(g, q, marge)}px` + I;      // écrite après la largeur réglée (declGeo) : c'est elle qui compte
  return r;
}
function ajusteFen(b, g, q, marge, de0 = 761, a0 = 1279.98) {  // sur un écran plus étroit qu'elle (une tablette, un petit téléphone), une fenêtre est réduite pour y tenir, par paliers (zoom et --mep-z, comme une section ajoutée sur tablette) ; sinon elle garde sa taille
  g = g || {};
  if (g.lp) return "";                 // toute la largeur : elle suit la réduction des sections ajoutées (mep.py, _reduit)
  const w = largeFen(g, q, marge), W = w + 2 * marge, z = v => Math.max(0.2, Math.floor((v - 2 * marge) / w * 10000) / 10000);
  const regle = (de, a, v) => `@media ${de ? `(min-width:${de}px) and ` : ""}(max-width:${+a.toFixed(2)}px){${b}{zoom:${v};--mep-z:${v}}}`;
  let r = "";
  if (q !== "m") {                     // de0, a0 : les écrans dont c'est la mise en page (tablette.js)
    r += regle(de0, a0, 1);
    for (let v = 760; v < 1280 && v < W; v += 40) { const d = Math.max(v, de0), a = Math.min(v + 40 - 0.02, W - 0.02, a0); if (a > d) r += regle(d, a, z(d)); }
  } else {
    r += regle(0, 359.98, 1);
    for (let v = 280; v <= 740 && v < W; v += 20) r += regle(v > 280 ? v : 0, Math.min(v + 20, W) - 0.02, z(v));
  }
  return r;
}
function cssFenetre(x, it) {          // le voile d'une fenêtre, sa croix, son apparition, sa réduction sur les petits écrans
  const f = (it.c || {}).fen || {}, k = `mep-f[data-id="${x.id}"]`, b = k + ">mep-s", marge = margeFen(it);
  const c1 = propreCss(f.fond || FEN_VOILE), img = f.vimg ? `url("${String(f.vimg).replace(/["\\\n]/g, "")}") center/cover no-repeat` : "";
  const teinte = f.vdeg ? `linear-gradient(${f.vang == null ? 180 : +f.vang || 0}deg,${c1},${propreCss(f.vdeg)})` : img ? `linear-gradient(${c1},${c1})` : "";      // sur une image, la couleur du voile (et son opacité) fait la teinte
  let r = `${k}{padding:${marge}px!important;` + (f.libre ? "background:none!important;" : `background:${img ? teinte + "," + img : teinte || c1}!important;` + (f.flou > 0 ? `-webkit-backdrop-filter:blur(${+f.flou}px);backdrop-filter:blur(${+f.flou}px);` : "")) + "}";
  if (f.croix !== false) {
    const t = Math.max(16, +f.xt || 36);
    let d = (f.xt ? `width:${t}px;height:${t}px;font-size:${Math.round(t * 0.72)}px;` : "") + (f.xc ? `color:${propreCss(f.xc)};` : "") + (f.xf ? `background:${propreCss(f.xf)};` : "");
    if (f.xp === "g") d += "right:auto;left:8px;";
    else if (f.xp === "coin") d += `top:${-Math.round(t / 2)}px;right:${-Math.round(t / 2)}px;`;      // à cheval sur le coin
    else if (f.xp === "dehors") d += `top:${-(t + 6)}px;right:0;`;      // au-dessus de la fenêtre
    if (d) r += `${k} .mepf-x{${d}}`;
  }
  const dur = dureeFen(f);
  const voile = FEN_ANIMS[f.anim] > 300 ? Math.min(dur, 350) : dur;      // une arrivée qui prend son temps : le voile, lui, tombe vite, et on la voit dès le début
  if (f.anim !== "aucune" && dur) r += `@media (prefers-reduced-motion:no-preference){${k}[data-ouvert]{animation:mepf-voile ${voile}ms ease both}` + (FEN_ANIMS[f.anim] ? `${k}[data-ouvert]>mep-s{animation:mepf-${f.anim} ${dur}ms cubic-bezier(.2,.8,.2,1) backwards}` : "") + "}";
  if (f.part === "retour" && FEN_ANIMS[f.anim]) r += `@media (prefers-reduced-motion:no-preference){${k}[data-ferme]>mep-s{animation:mepf-${f.anim}-p .18s ease-in forwards!important}}`;      // elle repart par où elle est arrivée, pendant que le voile s'efface
  return r + (it.t ? ajusteFen(b, it.t, "t", marge, TAB.de, TAB.a) + ajusteFen(b, it.d, "d", marge, TAB.a + 1) : ajusteFen(b, it.d, "d", marge)) + ajusteFen(b, it.m, "m", marge);
}
function donneesFen(it) {             // ce que le script de la page doit savoir d'une fenêtre (vivant.js) ; tout le reste est dans la feuille de style
  const f = (it.c || {}).fen || {}, o = { n: it.alias || "Fenêtre" }, ouv = { arrivee: "a", defile: "d", sortie: "s", repos: "r" }[f.ouv];
  if (ouv) {
    o.o = ouv;
    if (ouv === "a" && f.delai > 0) o.t = +f.delai;
    if (ouv === "r") o.t = f.delai > 0 ? +f.delai : 20;
    if (ouv === "d") o.p = f.pct == null ? 50 : Math.max(0, Math.min(100, +f.pct || 0));
    const fr = { toujours: "t", jour: "j", semaine: "s", une: "u", ferme: "f" }[f.freq];
    if (fr) o.f = fr;
  }
  if (f.croix === false) o.x = 0;
  if (f.dehors === false) o.v = 0;
  if (f.echap === false) o.e = 0;
  if (f.auto > 0) o.a = +f.auto;
  if (f.libre) o.l = 1;
  if (f.part === "aucune") o.q = 0;
  if (ouv && /^\d{4}-\d\d-\d\d$/.test(f.du || "")) o.du = f.du;
  if (ouv && /^\d{4}-\d\d-\d\d$/.test(f.au || "")) o.au = f.au;
  return o;
}
/* Une découpe rogne aussi l'ombre de l'objet qui la porte. Une image ou une vidéo ajoutée, découpée et ombrée, donne donc sa découpe (et sa
   bordure) à son contenu ; elle garde l'ombre, qui suit alors la découpe. decl : ses réglages pour un appareil, a : son allure commune. */
function ombreDecoupee(s, type, data, c, a, decl) {
  const cp = /;clip-path:([^;]*)!important;/.exec(decl), sv = c.sv || {}, zoom = zoomImage(c), bord = c.bd && c.bd.e > 0;
  if (!cp || cp[1] === "none" || !/^(image|film)$/.test(type) || !aOmbres(c) || (c.omb || {}).int || c.bg || c.bgi || c.deg || (zoom && bord) || aOmbres(sv) || (sv.lum != null && sv.lum !== 100) || plein(sv.fil)) return null;
  const v = zoom && type === "image" && !(data.href && data.clic !== "agrandir") ? formeZoom(cp[1], c) : cp[1], fil = listeFiltres({ fil: c.fil, omb: { ...c.omb, forme: true }, ombs: c.ombs }).join(" ");
  const trait = bord ? (a.match(/(?:^|;)border(?:-(?:top|right|bottom|left))?:[^;]*(?=;)/g) || []).map(x => x.replace(/^;/, "") + ";").join("") : "";
  return { decl: decl.replace(/(?:-webkit-)?clip-path:[^;]*;/g, "") + `box-shadow:none!important;-webkit-filter:${fil}!important;filter:${fil}` + I + (bord ? "border:0" + I : ""),
    dedans: `${s}>*{-webkit-clip-path:${v}!important;clip-path:${v}!important;${trait}${bord ? "border-radius:inherit" + I : ""}}` };
}
/* L'alignement d'un texte tenu au milieu par sa boîte (un bouton) : « text-align » n'y change rien, c'est la boîte qui place le texte. */
const COTE_TEXTE = { left: "flex-start", center: "center", right: "flex-end", justify: "flex-start" };
function declBouton(g, c, marge) {     // sur un appareil ; marge : le bouton a un fond ou un trait, son texte ne se colle pas au bord (sauf marge choisie à la main)
  g = g || {}; const al = g.al || c.align; if (!COTE_TEXTE[al]) return "";
  const m = marge && g.pad == null && g.pl == null && g.pr == null, a = al === "justify";
  return `justify-content:${COTE_TEXTE[al]}` + I + (m && (a || al === "left") ? "padding-left:1em" + I : "") + (m && (a || al === "right") ? "padding-right:1em" + I : "");
}
/* Les plans d'une section ajoutée. Ses objets se rangent avec ceux des sections voisines (5 au départ, voir mep.py), pour qu'un objet qui déborde puisse passer
   devant elles. Un objet glissé tout derrière (niveau 0 ou moins) passerait alors sous le fond de sa section : ses niveaux bas se renumérotent de 1 à 4, dans
   le même ordre. Rend { section: { niveau choisi: niveau écrit } } ; null pour une section qui a trop de niveaux bas : celle-là s'isole. */
function plansBas(el, aj) {
  const bas = {}, R = {};
  aj.forEach(a => {
    const it = el[cleAjout(a)] || {};
    ["d", "t", "m"].forEach(q => { const g = it[q]; if (!g || g.z == null || g.z >= 5 || FIXES[g.fixe]) return; const S = g.ancre || a.dans; if (estSection(S)) (bas[S] = bas[S] || new Set()).add(g.z); });
  });
  for (const S in bas) {
    const l = [...bas[S]].sort((a, b) => a - b); if (l[0] >= 1) continue;
    R[S] = l.length > 4 ? null : Object.fromEntries(l.map((z, i) => [z, i + 1]));
  }
  return R;
}
const estPareils = s => s.indexOf(":where(") === 0;      // la clé de « tous les pareils » d'un élément du site (pareils.js)
function poidsSelecteur(s) {          // ce que pèse un sélecteur : un identifiant 10 000, une classe 100, une balise 1
  const t = s.replace(/:where\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, ""), n = re => (t.match(re) || []).length;
  return n(/#[\w-]+/g) * 1e4 + n(/\.[\w-]+|\[[^\]]*\]|:(?!:|is\b|not\b)[a-z-]+/g) * 100 + n(/(?:^|[\s>+~(])[a-z][\w-]*/g);
}
function pareilsDabord(el) {          // leurs réglages s'écrivent les premiers, du genre le plus large (« a ») au plus précis (« nav a ») : ceux d'un élément réglé à part passent devant
  const l = Object.keys(el), p = l.filter(estPareils); if (!p.length) return el;
  const w = new Map(p.map((s, i) => [s, [poidsSelecteur(s.slice(6).split(":not(mep-a *)")[0]), i]])), r = {};
  p.sort((a, b) => w.get(a)[0] - w.get(b)[0] || w.get(a)[1] - w.get(b)[1]).concat(l.filter(s => !estPareils(s))).forEach(s => { r[s] = el[s]; }); return r;
}
function compile(el, aj, ord, sec, cop, garde) {      // garde : ne traduire que ces éléments-là (portee.js) ; les autres restent connus, pour ce qui dépend d'eux
  el = pareilsDabord(el || {});
  { const avec = Parties.etend(el, aj), g0 = garde; if (avec !== el) { el = avec; if (g0) garde = s => g0(Parties.moduleDe(s) || s); } }      // les parties réglées des modules (un onglet, la barre…), rangées dans leurs données (mod-parties.js)
  let commun = "", animC = "", gabC = "";
  const sur = { grand: "", vaste: "", tab: "", petit: "" }, animSur = { grand: "", vaste: "", tab: "", petit: "" };      // plus large que le téléphone ; au-delà de la tablette ; la tablette ; le téléphone
  const out = { textes: {}, attrs: {} }, anim = [], fort = "html:not(#_):not(#_) ";
  const attr = (s, k, v) => { (out.attrs[s] = out.attrs[s] || {})[k] = v; };
  aj = rangeBoites(aj);
  const zones = {}, zonees = {}; { const t = {}; aj.forEach(a => { t[cleAjout(a)] = a.type; }); aj.forEach(a => { if (a.type === "boite" && t[a.dans] && t[a.dans] !== "boite") { zones[cleAjout(a)] = a; zonees[a.dans] = 1; } }); }      // les zones des modules, et les modules qui en ont (zones.js)
  const pousse = aj.some(a => a.data && (a.type === "galerie" ? GaleriePlus.pousse(a.data) : a.type === "tableau" ? TableauPlus.pousse(a.data) : a.data.pousse && /^(onglets|accordeon)$/.test(a.type)));
  out.ajouts = aj.map(a => {
    const it = el[cleAjout(a)] || {}, o = { id: a.id, dans: a.dans, type: a.type, html: htmlMedias(a, it, htmlAjout(a, it)) };
    if (zones[cleAjout(a)]) o.z = 1;
    if (zones[a.dans] || (pousse && !o.z)) { o.zy = {}; ["d", "t", "m"].forEach(q => { const g = it[q]; if (!g) return; const [sx, sy] = echelles(g); o.zy[q] = FIXES[g.fixe] ? 0 : [g.y || 0, g.rot || 0, Math.max(Math.abs(sx), Math.abs(sy)), g.x || 0]; }); }      // dans une zone, ou sur une page où un module pousse les autres : sa place au repos, même pendant qu'une animation le fait bouger (vivant.js)
    if (a.libre) { o.libre = 1; o.ancre = { d: (it.d && it.d.ancre) || a.dans, m: (it.m && it.m.ancre) || a.dans }; if (it.t) o.ancre.t = it.t.ancre || a.dans; }
    const acc = q => { const g = it[q] || {}; return FIXES[g.fixe] ? "gh" : (g.acc === "e" ? (etire(g) ? "e" : "g") : g.acc || "g") + (g.accy || "h"); };      // le point d'accroche de l'objet dans sa section (voir mepCale)
    if (acc("d") !== "gh" || acc("m") !== "gh" || (it.t && acc("t") !== "gh")) { o.acc = { d: acc("d"), m: acc("m") }; if (it.t) o.acc.t = acc("t"); }
    return o;
  });
  const hotes = {}; aj.forEach(a => { if (!a.libre && (estSection(a.dans) || estAjout(a.dans)) && !zones[cleAjout(a)]) hotes[cleAjout(a)] = 1; });      // les ajouts tenus par une section ajoutée, ou par une boîte (une zone, elle, suit le fil de son module)
  const declenche = new Set(); for (const s in el) { const it = el[s]; if (it.svpar && it.svpar !== s) declenche.add(it.svpar); if (it.svx && it.svx !== s && it.c && plein(it.c.svx)) declenche.add(it.svx); }      // ceux dont le survol en fait apparaître ou changer d'autres : une forme, une boîte sans fond y prennent la souris
  const fens = {}; (sec || []).forEach(x => { if (x.fen) fens[cleSection(x)] = x; });      // les fenêtres surgissantes
  const seps = {}; aj.forEach(a => { if (a.type === "separateur") seps[cleAjout(a)] = a; });      // les séparateurs ajoutés : un décor, qui laisse passer la souris
  const plans = plansBas(el, aj), ouEst = {}; aj.forEach(a => { ouEst[cleAjout(a)] = a.dans; });
  const sortes = {}, donnees = {}, ajouts = {}; aj.forEach(a => { ajouts[cleAjout(a)] = a; sortes[cleAjout(a)] = a.type; donnees[cleAjout(a)] = a.data || {}; });
  const cliquees = {}; aj.forEach(a => { if (sortes[a.dans] === "boite" && donnees[a.dans].href) cliquees[cleAjout(a)] = 1; });
  const filtres = {}, quands = {}, tenus = [], courbes = {}, plusO = {}, vifs = aj.filter((a, i) => MepVif.aVif(out.ajouts[i].html)).map(cleAjout);      // vifs : les textes qui se mettent à jour seuls (plus-vif.js)
  for (const s in el) {
    if (garde && !garde(s)) continue;
    { const ch = filtreChaine((el[s] || {}).c); if (ch) filtres[ch.id] = ch.svg; }      // la chaîne des retouches : son filtre SVG, posé dans la page (<mep-x>)
    { const c = (el[s] || {}).c || {}, ch = c.fxo === "fond" && filtreChaine(c), q = c.fxq === "a" ? "::after" : "::before", fxs = c.sv && !el[s].svpar ? c.sv.fxs : "", fx0 = ch && fxs === "avec" ? "none" : ch ? `url(#${ch.id})` : "", fx1 = ch && fxs ? (fxs === "sans" ? "none" : `url(#${ch.id})`) : "";      // sur le fond seul : une copie du fond, glissée sous le contenu, porte la chaîne ; le contenu reste net
      const ouverte = estSection(s) && q === "::before" && plans[s] !== null;      // une section ajoutée n'enferme pas ses objets : sa copie du fond se glisse sous eux sans l'isoler
      if (ch) commun += `${s}{isolation:${ouverte ? "auto" : "isolate"}!important${c.fxpos ? ";position:relative!important" : ""}}:is(${s})${q}{content:""!important;display:block!important;position:absolute!important;inset:0!important;z-index:${ouverte ? 0 : fondFixe(s, c) || aDecor(c) ? -10000 : -1}!important;background:inherit!important;border-radius:inherit!important;pointer-events:none!important;-webkit-filter:${fx0}!important;filter:${fx0}!important}` + (fx1 ? `html:not(.mep-edit) :is(${s}):hover${q}{-webkit-filter:${fx1}!important;filter:${fx1}!important}` : ""); }
    const it = el[s], cs = seps[s] ? ">mep-i" : (it.c || {}).dv ? ">.dv" : "", [fsep, rsep] = cs ? separeFond(it.c) : [null, it.c || {}], c = it.svpar && it.svpar !== s && rsep.sv ? sansSv(rsep) : rsep;      // cs : les couches d'un séparateur, ajouté ou du site (dv : noté par marqueSeps, separateurs.js) ; elles portent son dégradé, son image, ses textures
    if (cs && aFondSep(fsep)) { const fl = flouTexture(fsep); commun += `${c.dv ? fort : ""}${s}${cs}{${declFond(fsep)}${fl ? `-webkit-backdrop-filter:blur(${fl}px)!important;backdrop-filter:blur(${fl}px)` + I : ""}}`; }
    const img = declImage(c), sv = c.sv && plein(c.sv) && !it.svpar ? c.sv : null, hors = `html:not(.mep-edit) ${s}:hover`;      // un objet qui n'apparaît qu'au survol d'un autre n'a pas de survol à lui : son c.sv dit seulement le temps de son apparition (revele)
    const loupe = !estAjout(s) && !!zoomImage(c);      // une image du site grossie dans son cadre : elle porte elle-même le zoom et la découpe
    const T = placesTablette(s, it), L = [{ q: "d", ou: T ? "vaste" : "grand", g: it.d, sel: "" }, ...(T || []).map(x => ({ q: "t", ou: "tab", g: x.g, sel: x.sel })), { q: "m", ou: "petit", g: it.m, sel: "" }];      // ses places : ordinateur, tablette (tablette.js), téléphone
    const mgs = !estAjout(s) && !fens[s] && !cs && mgsDe(c);      // une section « pleine largeur, avec marge » (plus-place.js)
    const TD = cs ? null : calqueTextures(s, c); if (TD) commun += TD.css;      // des textures par-dessus le contenu (plus-motifs.js)
    let a = declCommun(c) + (estAjout(s) ? "" : img + cadreZoom(it)) + (mgs ? cssMgs(s, c, sur, !!coinsDe(c, it)) : "");
    L.forEach(x => { if (s === "#mep-page" && x.g && x.g.hide) { x.g = Object.assign({}, x.g); delete x.g.hide; }      // la zone qui tient toutes les sections d'une page composée ici ne se masque pas : tout ce qu'on y ajoute disparaîtrait avec elle
      x.r = declGeo(x.g, it, loupe, x.q); const p = x.g && x.g.z != null && !FIXES[x.g.fixe] && plans[x.g.ancre || ouEst[s]]; if (p && p[x.g.z]) x.r += `z-index:${p[x.g.z]}` + I; });
    const zone = estAjout(s) && sv && L.some(x => zoneSurvol(x.g, sv));      // il quitte sa place au survol : une zone invisible y reste (zoneSurvol)
    const tour = !seps[s] && sortes[s] !== "ligne" && s !== "body" && tourDe(c), deborde = estAjout(s) && tour;      // un calque en fait le tour : bordure en dégradé, cadre décoré (plus-allure.js)
    if (PLEIN_CADRE.test(sortes[s]) && !c.dep && (aCoins(c) || zoomImage(c))) {
      if ((zone && !zoomImage(c)) || deborde) commun += `${s}>*{border-radius:${deborde ? coinsContenu(c) : "inherit"}!important;overflow:hidden!important;isolation:isolate!important}` + (zoomImage(c) ? `${s}>img{${cadreZoom({ c: Object.assign({}, c, { rayon: null, rayons: c.rond || !coinsDe(c) ? null : coinsContenu(c).split(" ").map(parseFloat) }) })}}` : "");      // ses coins se donnent à son contenu : rogné, lui-même, il rognerait aussi la zone ou le tour
      else a += "overflow:hidden!important;isolation:isolate" + I;      // une image ronde : c'est l'image qui est ronde, pas seulement le cadre autour d'elle (« isolate » : Safari découpe alors aussi une vidéo)
    }
    let faitTour = ""; const prisFond = c.fxo === "fond" && filtreChaine(c) ? (c.fxq === "a" ? 1 : 2) : 0, pris0 = prisFond | (TD ? TD.pris : 0) | (zone ? 1 : 0) | (!estAjout(s) && c.ap ? 1 : 0) | (!estAjout(s) && c.av ? 2 : 0) | (aContourImage(c) || aFormeTexte(c) ? 2 : 0);
    const GS = cs || fens[s] ? null : calqueGeste(s, c, it, pris0); if (GS) commun += cssGeste(s, c, it, GS, sortes[s]);      // un reflet, un contour qui se dessine, un autre texte… (plus-gestes.js)
    L.forEach(x => {
      x.r = joinsFondu(x.r, c);
      const o = ombreDecoupee(s, sortes[s], donnees[s], c, a, x.r); if (o) { x.r = o.decl; sur[x.ou] += o.dedans; }
      if (!seps[s] && sortes[s] !== "ligne") {      // une bordure qui suit la découpe
        const pris = pris0 | (GS ? GS.bit : 0);
        const suit = bordSuitDecoupe(s, x, it, c, (estAjout(s) ? 3 : (it.pa || 0) & 3) & ~pris, !!(o && aBordure(c.bd)), { loupe, sv, filtres }); sur[x.ou] += suit;
        if (tour) {
          const boite = sortes[s] === "boite", A = allureCalques(s, x, it, c, (estAjout(s) || estSection(s) ? 3 : (it.pa || 0) & 3) & ~pris, !!suit, { ajout: estAjout(s), sv, z: estAjout(s) ? 2147482990 : estSection(s) ? 4 : 1,
            coupe: c.dep === "auto" || c.dep === "hidden" ? c.dep : boite && !zones[s] && c.dep !== "visible" ? "boite" : mgs && coinsDe(c, it) && c.dep !== "visible" ? "boite" : estSection(s) && !fens[s] ? "clip" : "", dehors: zone || allureDehors(s, c) });
          sur[x.ou] += A.css; if (A.tourne) faitTour = A.tourne;
        }
      }
      if (hotes[s] && !(x.g || {}).hide) x.r += declAccroche(x.g);
      if (fens[s]) x.r += declFenGeo(x.g, x.q, margeFen(it));
    });
    if (faitTour) commun += tourneBord(s, c, faitTour);
    if (estSection(s) && c.colle) a += `position:sticky!important;top:${mgs && +mgs.h > 0 ? +mgs.h + "px" : 0}!important;z-index:40` + I;      // un en-tête qui reste en haut de l'écran (le « Niveau » choisi passe devant ce 40)
    if ((animeObjet(it) || aLettres(c.an)) && !fens[s]) {   // apparition, boucle, défilement, objet épinglé qui attend (animations.js), lettres (anime-textes.js) ; une fenêtre surgissante a sa propre apparition
      const A = animCompile(s, it, L);
      animC += A.commun; L.forEach(x => { x.r += A.par[x.q].decl; animSur[x.ou] += A.par[x.q].anim; });
      if (A.donnee) anim.push(A.donnee);
      if (aEntree(c.an) || aBoucle(c.an) || aGeste(c.an)) {      // ce qu'une animation fait bouger ne peut pas rester « !important »
        let libre;
        [a, libre] = separeAnim(a); if (libre) commun += `${fort}${s}{${libre}}`;
        L.forEach(x => { [x.r, libre] = separeAnim(x.r); if (libre) sur[x.ou] += `${fort}${s}{${libre}}`; });
      }
    }
    if (c.defil && !estAjout(s)) {     // un fond et le défilement de la page
      const F = declFondDefile(s, c.defil), deja = F.donnee && anim.find(x => x.s === s), sansTel = c.defil.tel === false;
      if (!sansTel) { a += F.decl; commun += F.autour; }
      L.forEach((x, i) => { if (sansTel && x.q === "m") return; x.r += (sansTel ? F.decl : "") + declEffetsFond(x.g, c, c.defil); if (sansTel && (i === 0 || L[i - 1].q !== x.q)) sur[x.ou] += F.autour; });
      if (deja) deja.d = Object.assign({}, F.donnee.d, deja.d); else if (F.donnee) anim.push(F.donnee);
    }
    if (seps[s]) {
      a += "pointer-events:none;";
      const garde = q => q && q.z < 0 && !plans[q.ancre || seps[s].dans] && !q.hide && !FIXES[q.fixe] && !/^(body|html)$/.test(q.ancre || seps[s].dans) ? `${q.ancre || seps[s].dans}{isolation:isolate}` : "";      // glissé derrière le contenu de sa section (niveau négatif) : la section garde pour elle ce qui s'y empile, et il reste devant son fond
      L.forEach(x => { sur[x.ou] += garde(x.g); });
    }
    if (sortes[s] === "ligne") {       // une ligne est un décor : la souris passe au travers ; quand elle a un effet au survol, elle répond sur son tracé
      a += "pointer-events:none;";
      if (sv || (aBoucle(c.an) && c.an.b.survol)) commun += `${s} path{pointer-events:stroke}`;
    }
    if (sortes[s] === "boite") a += `pointer-events:${fondPeint(c) || sv || donnees[s].href || declenche.has(s) || aBulle(c) ? "auto" : "none"};`;      // une boîte sans fond laisse passer la souris vers ce qui est dessous (ses objets, eux, la gardent)
    if (sortes[s] === "forme" && (sv || declenche.has(s) || aBulle(c))) a += "pointer-events:auto;";      // une forme est un décor qui laisse passer la souris, sauf quand son survol change quelque chose
    if (cliquees[s] && (sv || declenche.has(s) || aBulle(c))) a += "pointer-events:auto" + I;      // dans une boîte qui est un lien, un objet laisse passer la souris, sauf s'il répond au survol
    const boite = sortes[s] === "bouton" ? ">a" : c.alignf && !estAjout(s) ? " " : "";      // un bouton ajouté, ou un bouton du site fait de la même façon (alignf : voir ecrire, panneau.js)
    if (boite) { const marge = estAjout(s) ? declFond(c) || aBordure(c.bd) || c.sb : c.alignf === 2; L.forEach(x => { const b = declBouton(x.g, c, marge); if (b) sur[x.ou] += `${s}${x.sel}${boite.trim()}{${b}}`; }); }
    const remplacee = !fens[s] && (aEntree(c.an) || aBoucle(c.an));      // une apparition ou une boucle choisie ici prend la place de l'animation du gabarit
    if (!estAjout(s) && !remplacee) { if (c.sansanim) a += "animation:none" + I; else if (c.ga) { const G = animGabarit(c.ga, s); a += G.decl; gabC += G.images; if (G.nom) gabC += `${s}{${G.nom}}`; } }
    if (a) commun += `${s}{${a}}`;
    commun += cssEspace(s, it, c, L, sur); if (aMoment(c)) quands[s] = c.qd; { const o = plusDe(c); if (o) plusO[s] = o; } if (tourneAuSurvol(c)) tenus.push(s); if (aCourbe(c)) { courbes[s] = c.cb; if (c.cb.u) commun += `${s}{white-space:nowrap${I}}`; }      // en volume au survol, le curseur, quand il se montre (plus-espace.js)
    commun += cssMedias(s, sortes[s], ajouts[s], it, c, sur, L);      // un symbole, une légende, une seconde image, l'enfoncement au clic… (plus-medias.js)
    const hors_ = zonees[s] ? `:where(:not(${s} mep-a *))` : "";      // ce qu'on a posé dans ses zones garde ses propres listes, ses liens et ses images
    { const t = reglesTexte(s, sortes[s], donnees[s], c, sur); commun += hors_ ? t.split(`:is(${s}) `).map((x, i) => i ? x.replace(/^(:is\(ul,ol\)|[a-z]+)/, "$1" + hors_) : x).join(`:is(${s}) `) : t; }      // lettrine, première ligne, listes, liens, lignes montrées (plus-lettres.js)
    commun += cssContour(s, sortes[s] === "texte" ? `${s}>div` : s, c, sur, L, it);      // un texte qui contourne une image, ou écrit dans une forme (plus-contour.js)
    if (s === "body" && c.zon) commun += declZones(c);      // l'en-tête, le pied de page et les sections de la couleur de la page la suivent (portee.js)
    if (s === "body") { commun += declNavigation(c); if (c.prot) out.prot = 1; }
    if (!cs && fondFixe(s, c) && !/^(texte|bouton|ligne)$/.test(sortes[s])) {
      const F = cssFondFixe(s, c, estSection(s) && plans[s] !== null), ch = c.fxo === "fond" && filtreChaine(c); (out.fixes = out.fixes || []).push(Object.assign({ s, n: F.n }, F.d ? { d: F.d } : {}));
      const fxs = sv ? sv.fxs : "", u = ch ? `url(#${ch.id})` : "";
      commun += F.css + (ch && fxs !== "avec" ? `${s}>mep-b>i{-webkit-filter:${u};filter:${u}}` : "") + (ch && fxs ? `${hors}>mep-b>i{-webkit-filter:${fxs === "sans" ? "none" : u};filter:${fxs === "sans" ? "none" : u}}` : "");
    }
    if (!cs && aDecor(c)) { (out.decors = out.decors || []).push(Object.assign({ s, d: decorCompile(c.dec) }, estPareils(s) ? { tous: 1 } : {})); commun += cssDecor(s, c, estSection(s) && plans[s] !== null); }      // un décor qui bouge (anime-decors.js)
    if (!cs && !fens[s] && aSouris(c)) { (out.souris = out.souris || []).push(Object.assign(sourisCompile(s, c), estPareils(s) ? { tous: 1 } : {})); if (aLumiere(c)) commun += cssLum(s, c, estSection(s) && plans[s] !== null); }      // ce qui répond à la souris (anime-souris-volet.js)
    if (!cs && aPhoto(c)) (out.photos = out.photos || []).push(Object.assign({ s: s + (sortes[s] === "galerie" ? " img" : ""), d: photoCompile(c.pho) }, estPareils(s) || sortes[s] === "galerie" ? { tous: 1 } : {}));      // une photo vivante (anime-photos.js)
    if (!cs && s === "body" && aFil(c)) out.filp = filCompile(c.filp);      // le fil de la page (anime-fils.js)
    if (!cs && s !== "body" && aArrivee(c)) (out.suites = out.suites || []).push({ s, d: suiteCompile(c.arr) });      // comment cette section arrive (anime-suites.js)
    if (!estAjout(s) && (c.av || c.ap)) { const av = declDecor(c.av), ap = declDecor(c.ap); if (av) commun += `:is(${s})::before{${av}}`; if (ap) commun += `:is(${s})::after{${ap}}`;
      [["av", "::before"], ["ap", "::after"]].forEach(([k, q]) => { const d = c[k]; if (d && d.ga && !d.sansanim && !d.hide) { const G = animGabarit(d.ga, s + q); if (G.nom) gabC += G.images + `:is(${s})${q}{${G.nom}}`; } });
    }      // les décors du gabarit (origine.js)
    if (img && estAjout(s) && sortes[s] !== "boite") commun += `${s} img${hors_},${s} .mepw-film>video${hors_}{${img}}`;
    L.forEach(x => { if (x.r) sur[x.ou] += `${s}${x.sel}{${x.r}}`; });
    [["tab", c.colst], ["petit", c.colsm]].forEach(([q, n]) => { if (+n > 0) sur[q] += `${s}{column-count:${+n}${I}}`; });      // un texte en colonnes peut en avoir moins sur tablette ou sur téléphone
    if (sv) {
      const v = declSurvol(remplit(c) ? Object.assign({}, sv, { bg: undefined }) : sv, c); if (v) commun += `${hors}{${v}}`;      // la couleur du survol peut arriver d'un côté : elle est alors peinte à part (cssRemplit, plus-medias.js)
      if (+sv.retard > 0) commun += `${hors}{transition-delay:${Math.round(+sv.retard)}ms!important}`;      // le retard : la souris arrive, le passage attend ; elle repart, l'objet revient tout de suite
      const ret = Math.max(0, Math.round(+sv.retard || 0)), u = `${sv.duree == null ? 200 : sv.duree}ms ${sv.courbe || "ease"}`;
      L.forEach(x => { const vq = declSurvolGeo(x.g, sv); if (vq) sur[x.ou] += `html:not(.mep-edit) ${s}${x.sel}:hover{${vq}}`; const z = zone && zoneSurvol(x.g, sv); if (z) sur[x.ou] += `html:not(.mep-edit) ${s}${x.sel}:hover::after{${z}${ret ? `transition-delay:${ret}ms!important;` : ""}}`; });
      if (zone) commun += `${s}::after{content:""!important;position:absolute!important;left:0!important;top:0!important;width:100%;height:100%;z-index:-1!important;pointer-events:none;background:none!important;transform:none;transition:transform ${u},width ${u},height ${u}!important}`;      // la zone existe avant le survol et suit le passage de l'objet à rebours : pendant tout le trajet, elle reste à sa place
    }
    if (it.svx && it.svx !== s && c.svx && plein(c.svx)) {      // change au survol d'un autre objet (survol.js : svPin)
      const T = it.svx, vx = c.svx, ts = ((el[T] || {}).c || {}).sv || {}, lu = (k, d) => vx[k] != null ? vx[k] : ts[k] != null ? ts[k] : d;
      const u = `${lu("duree", 200)}ms ${lu("courbe", "") || "ease"}`, ret = Math.max(0, Math.round(+lu("retard", 0) || 0)), quand = `html:not(.mep-edit) body:has(${T}:hover)`, V = varsFond(c);
      const tr = d => `transition:all ${u} ${d}ms${V.length ? ",background-image 0s" + V.map(x => `,${x} ${u} ${d}ms`).join("") : ""}${glisseFondu(c).map(x => `,${x} ${u} ${d}ms`).join("")}!important;`;      // comme declCommun : les variables nommées, l'image de fond sans fondu (Safari)
      commun += `${quand} ${s}{${declSurvol(vx, c)}${tr(ret)}}`;      // l'arrivée : sa durée, son allure, son retard
      L.forEach(x => { const vq = declSurvolGeo(x.g, vx); if (vq) sur[x.ou] += `${quand} ${s}${x.sel}{${vq}}`; });
      if (!sv) commun += `${s}{${tr(0)}}`;      // le retour, sans retard ; un objet qui a son propre survol garde le sien
    }
    for (const q in ETAT_CSS) if (c[q] && plein(c[q])) {      // ses états : lien de la page en cours, objet après défilement (etats.js)
      const v = declSurvol(c[q], c); if (v) commun += `${ETAT_CSS[q](s)}{${v}}`;
      L.forEach(x => { const vq = declSurvolGeo(x.g, c[q]); if (vq) sur[x.ou] += `${ETAT_CSS[q](s + x.sel)}{${vq}}`; });
    }
    if (c.des && c.des.q) {            // un dessin du site : ses couleurs, ses contours, ses pièces (dessins.js)
      const vx = it.svx && it.svx !== s && c.svx, ts = vx ? ((el[it.svx] || {}).c || {}).sv || {} : {}, lu = (k, d) => vx[k] != null ? vx[k] : ts[k] != null ? ts[k] : d, ms = v => Math.max(0, Math.round(+v || 0));
      commun += cssDessin(s, c.des, [sv && { ou: hors, v: sv.des, u: `${sv.duree == null ? 200 : sv.duree}ms ${sv.courbe || "ease"}`, r: ms(sv.retard) },
        vx && { ou: `html:not(.mep-edit) body:has(${it.svx}:hover) ${s}`, v: vx.des, u: `${lu("duree", 200)}ms ${lu("courbe", "") || "ease"}`, r: ms(lu("retard", 0)), a: true }]
        .concat(Object.keys(ETAT_CSS).map(q => c[q] && { ou: ETAT_CSS[q](s), v: c[q].des })).filter(Boolean));
    }
    if (it.svpar && it.svpar !== s) commun += revele(s, it, el);      // n'apparaît qu'au survol d'un autre objet
    if (estAjout(s)) continue;
    if (c.des && (c.des.html != null || c.des.pc || c.des.plus)) (out.dessins = out.dessins || {})[s] = posesDessin(c.des);      // un autre dessin à la place de celui de la page, ou des pièces redessinées (mepDessin, applique.js)
    if (c.html != null) { out.textes[s] = c.html; if (MepVif.aVif(c.html)) vifs.push(s); }
    if (c.src) attr(s, "src", c.src);
    if (c.href != null) attr(s, "href", c.href);
    if (c.alt != null) attr(s, "alt", c.alt);
    if (aBulle(c)) attr(s, "title", null); else if (c.bulle != null) attr(s, "title", c.bulle);
    if (c.dl) attr(s, "download", ""); else if (c.cible) { attr(s, "target", "_blank"); attr(s, "rel", "noopener"); }
    if (c.full) attr(s, "data-mep-full", c.full);      // l'image que le site ouvre en grand quand on clique sur celle-ci, et son cadrage (vivant.js)
    if (c.cag) attr(s, "data-mep-cag", texteCag(c.cag));
    if (c.ote && it.d && it.d.hide && it.m && it.m.hide) attr(s, "data-mep-ote", "1");      // une entrée retirée d'une liste ou d'une galerie du site (listes.js) : la visionneuse la saute (vivant.js)
    attrsSite(s, c, attr);              // vidéo, cadre intégré, formulaire, champ, lien au clic d'un élément du site (lot 20)
    if (c.mid) attr(s, "data-mepp-id", String(c.mid));      // un clic le montre, le cache ou y mène (plus-clics.js)
    attrsMedias(s, c, attr);            // quand une vidéo joue, à quelle vitesse, la seconde image, la loupe (plus-medias.js) : ce choix-là l'emporte sur la lecture automatique
    if (c.fige) (out.fige = out.fige || []).push(typeof c.fige === "string" ? [s, c.fige] : s);      // ses animations faites par le script du gabarit : coupées (mep.py, figeScript)
    if (c.lien) commun += `${s}{cursor:pointer}`;
  }
  cssHauteurs(el, aj, sur, garde);    // un agenda change de hauteur : sa section et ce qui est dessous le suivent (hauteurs.js)
  if (sec && sec.length) out.sections = sec.map(x => { const o = { id: x.id, dans: x.dans }; if (x.place) o.place = x.place; if (x.fen) o.fen = donneesFen(el[cleSection(x)] || {}); return o; });      // les sections ajoutées (voir mepSections dans applique.js)
  if (cop && cop.length) out.copies = cop.map(x => { const o = {}; ["id", "v", "av", "j", "js", "t", "p", "h", "partout"].forEach(k => { if (x[k] != null) o[k] = x[k]; }); return o; });      // les copies d'éléments du site : où elles vont (copies.js dans l'éditeur, ecrit_copies de mep.py dans les pages)
  if (ord && Object.keys(ord).length) out.ordre = ord;      // l'ordre des sections changé à la main (voir mepOrdonne dans applique.js)
  const cssF = Object.keys(fens).map(s => cssFenetre(fens[s], el[s] || {})).join("");
  const OU = { grand: `(min-width:${TAB.de}px)`, vaste: TAB_AU_DELA, tab: TAB_ICI, petit: "(max-width:760px)" }, ecrans = o => Object.keys(OU).map(k => o[k] ? `@media ${OU[k]}{${o[k]}}` : "").join("");
  out.css = (out.fixes ? CSS_FIXE : "") + (out.decors ? CSS_DECOR : "") + (out.souris ? CSS_SOURIS : "") + (out.photos ? CSS_PHOTO : "") + (out.filp ? CSS_FIL : "") + (out.suites ? CSS_SUITE : "") + (cssF ? CSS_FENETRE + cssF : "") + cssElements(aj) + commun + reductions(el, aj, sec) + ecrans(sur);
  [...new Set(out.css.match(/--mep-f(\d+|v)(?=:)/g) || [])].forEach(n => { out.css += `@property ${n}{syntax:"<color>";inherits:false;initial-value:transparent}`; });      // les couleurs d'un fond qui se fondent au survol (passageFond)
  if (out.css.includes("--mep-gs") || out.css.includes("mep-gs-")) out.css += CSS_GESTES;
  if (out.css.includes("--mep-bt)")) out.css += CSS_TOUR;
  if (out.css.includes("--mep-fdr:")) out.css += CSS_FONDU;
  const pris = garde ? Object.fromEntries(Object.keys(el).filter(garde).map(s => [s, el[s]])) : el, nat = natures(pris); if (nat) out.tab = nat;      // les éléments du site déplacés, dont la place sur tablette dépend de la façon dont le gabarit s'y range (mepTablette, dans applique.js)
  const cadres = Object.keys(pris).filter(s => { const c = (el[s] || {}).c; return suitCadre(c) || suitCadre(c && c.sv); }); if (cadres.length) out.fonds = cadres;      // les images de fond zoomées, dont le script de la page mesure le cadre (vivant.js)
  if (anim.length) out.anim = anim;
  if (Object.keys(quands).length) out.quand = quands;
  if (Object.keys(plusO).length) out.plus = plusO;      // une bulle, « Lire la suite », un texte à la largeur de son cadre (plus-objets.js)
  if (tenus.length) out.tenus = tenus;
  if (vifs.length) out.vifs = vifs;
  if (Object.keys(courbes).length) out.courbes = courbes;
  if (Object.keys(filtres).length) out.filtres = Object.keys(filtres).map(k => filtres[k]).join("");
  if (gabC) out.css += `@media (prefers-reduced-motion:no-preference){${gabC}}`;      // l'animation du gabarit, plus ou moins forte
  const animE = ecrans(animSur); if (anim.length || animC || animE) out.css += CSS_ANIM + `@media (prefers-reduced-motion:no-preference){${animC}${animE}}`;
  out.css = cssCopies(cop) + out.css.replace(/\[(data-mep-[cj])="[^"]*"\]/g, "$&[$1][$1][$1]");      // une copie et une date de l'agenda se désignent d'un seul attribut : leurs réglages pèsent ici autant que les autres, sinon une règle « !important » du gabarit (« .home .rv ») passerait devant
  return out;
}
