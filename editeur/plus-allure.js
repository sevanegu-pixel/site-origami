/* Origami Atelier : l'allure d'un objet, en plus de ce que moteur.js en dit déjà. Ici, ce que ces réglages deviennent sur la page ; leurs cases, dans
   le volet de droite : plus-volet.js.
     c.ombs   d'autres ombres sous la première (c.omb), de la plus haute à la plus basse : [{ x, y, f, e, c, int, cache }]. « Suivre la découpe »
              (c.omb.forme) vaut pour toutes. Au survol, c.sv.ombs dit ce qui change, rang par rang.
     c.bd     la bordure côté par côté : eh, ed, eb, eg (épaisseurs), sh… (traits), ch… (couleurs) ; deg : un dégradé à la place de sa couleur ;
              tour : le temps, en secondes, que met ce dégradé à faire le tour ; tg : dans l'autre sens
     c.filet  un second contour autour de l'objet : { e, s, c, d (distance, négative : à l'intérieur) }
     c.orne   un cadre décoré : { t (voir CADRES), e (taille du motif), d (distance, négative : à l'intérieur), c, deg }
     c.refl   un reflet sous l'objet, ou à côté : { f (force), h (hauteur), d (distance), v (le côté) } */
"use strict";

/* ---------- les ombres ---------- */
function rangsOmbres(l) {             // une liste, ou les seuls rangs qui changent au survol ({ 1: { f: 30 } })
  if (Array.isArray(l)) return l;
  const r = []; if (l && typeof l === "object") Object.keys(l).forEach(k => { r[+k] = l[k]; });
  return r;
}
function fusionOmbres(a, b) {
  const x = rangsOmbres(a), y = rangsOmbres(b), r = [];
  for (let i = 0; i < Math.max(x.length, y.length); i++) r.push(Object.assign({}, x[i], y[i]));
  return r;
}
const listeOmbres = c => c ? [c.omb || {}].concat(fusionOmbres(c.ombs, [])) : [];      // toutes, la plus haute d'abord
const ombreVue = x => !!x && !x.cache && !!aOmbre(x);
const aOmbres = c => listeOmbres(c).some(ombreVue);
const ombresForme = c => c && c.omb && c.omb.forme ? listeOmbres(c).filter((x, i) => ombreVue(x) && (!i || !x.int)) : [];      // celles qui suivent la découpe : des filtres
function declOmbres(c) {
  const su = ["sv", "svx", "ici", "dfl"].map(k => c[k]).filter(v => v && (v.omb || v.ombs)).map(v => [Object.assign({}, c.omb, v.omb)].concat(fusionOmbres(c.ombs, v.ombs)));
  const l = listeOmbres(c).map((x, i) => Object.assign({ rang: !!x.cache || su.some(y => ombreVue(y[i])) }, x)), o = c.omb || {}, b = o.forme ? l.filter((x, i) => i && x.int) : l;
  if (b.some(ombreVue)) return `box-shadow:${b.filter(x => ombreVue(x) || x.rang).map(x => (x.int ? "inset " : "") + (ombreVue(x) ? ombre(x) : "0 0 0 0 #0000")).join(",")}` + I;      // une ombre cachée, ou qui ne vient qu'au survol, garde son rang : chacune passe à la bonne
  return l.some(x => aOmbre(x)) || sansRien(o, "xyfe") ? "box-shadow:none" + I : "";      // une ombre mise à zéro, cachée, ou qui suit la découpe (elle passe alors par les filtres) : celle du gabarit s'en va
}
function ombresSurvol(m, n, c) {      // m : l'allure au survol (declSurvol) ; les ombres vont ensemble, celles qui ne changent pas restent
  if (!n.omb && !n.ombs) return;
  if (!m.omb && c.omb) m.omb = Object.assign({}, c.omb);
  m.ombs = fusionOmbres(c.ombs, n.ombs); if (!m.ombs.length) delete m.ombs;
  [m.omb].concat(m.ombs || []).forEach((x, i) => { if (x && !ombreVue(x) && ombreVue(i ? rangsOmbres(c.ombs)[i - 1] : c.omb)) x.cache = 1; });      // une ombre qui s'en va garde son rang
  if (n.omb && n.omb.forme == null && m.omb) delete m.omb.forme;      // l'ombre au survol reste une ombre de boîte, sauf choix contraire
}

/* ---------- la bordure ---------- */
const COTES_BD = [["h", "top"], ["d", "right"], ["b", "bottom"], ["g", "left"]];
const coteBd = (b, q) => ({ e: b[q] === false ? 0 : +(b["e" + q] == null ? b.e : b["e" + q]) || 0, s: b["s" + q] || b.s || "solid", c: b["c" + q] || b.c || "currentColor" });
const cotesBd = b => COTES_BD.map(([q, n]) => [n, coteBd(b || {}, q)]);
const aBordure = b => !!b && cotesBd(b).some(x => x[1].e > 0);
const bdDeg = b => !!(b && b.deg && b.deg.c1 && b.deg.c2);
const bdDegUnJour = c => !!c && (bdDeg(c.bd) || ["sv", "svx", "ici", "dfl"].some(k => c[k] && bdDeg(c[k].bd)));      // en dégradé, ou qui le devient (survol, page en cours, après défilement)
const degUneImage = d => degPousse(d) && (d.t === "lib" || degPeint(d)) ? degrade({ t: d.t === "lib" ? "" : d.t, a: d.a == null ? 135 : d.a, x: d.x, y: d.y, s: arretsDeg(d) }) : degrade(d);      // border-image ne prend qu'une image, sans taille à elle
function declBordure(b, deg) {        // deg : ses couleurs passent par des variables, parce qu'un dégradé s'en mêle (anneauBord)
  if (!b) return "";
  const l = cotesBd(b), t = l.map(x => x[1].e > 0 ? `${x[1].e}px ${x[1].s} ${x[1].c}` : "0 none"), vars = deg || bdDeg(b) ? varsAnneau(b, l) : "";
  if (!l.some(x => x[1].e > 0)) return (b.e != null || COTES_BD.some(([q]) => b["e" + q] != null) ? "border-width:0" + I : "") + vars;      // une bordure mise à 0 : celle que le gabarit dessinait s'en va
  return (t.every(v => v === t[0]) ? `border:${t[0]}` + I : l.map((x, i) => `border-${x[0]}:${t[i]}` + I).join(""))
    + `--mep-bc:${b.c || "currentColor"}` + I + vars;      // sa couleur, pour le contour qui suit une découpe (bordSuitDecoupe)
}
/* Une bordure en dégradé se peint de trois façons, selon ce que l'objet permet :
   - un calque (::after ou ::before) grand comme lui, dont un masque ne garde que le tour. Une boîte coupe ce qui dépasse d'elle, donc ce calque aussi :
     c'est alors une découpe à ses coins qui coupe à sa place, tant que rien d'autre ne doit dépasser (une ombre, un contour) ;
   - sans calque libre, et sans coins arrondis : « border-image », qui prend un dégradé de CSS ;
   - avec des coins : un dessin SVG du tour, en « border-image », aux couleurs du jour, puisqu'un dessin ne connaît pas celles du thème.
   --mep-bdg : le dégradé ; --mep-bdi : le même, en une seule image ; --mep-bp, --mep-bi : les épaisseurs, et de combien le calque déborde. Ces variables
   se récrivent au survol : le tour suit. */
function varsAnneau(b, l) {
  const d = bdDeg(b), e = (l || cotesBd(b)).map(x => x[1].e);
  return `--mep-bdg:${d ? degrade(b.deg) : "initial"}${I}--mep-bdi:${d ? degUneImage(b.deg) : "initial"}${I}--mep-bp:${e.map(v => v + "px").join(" ")}${I}--mep-bi:${e.map(v => (v ? "-" + v : 0) + "px").join(" ")}${I}`;
}
const FORT = "html:not(#_):not(#_) ";      // assez fort pour tenir au survol, dont le raccourci « border: » remettrait border-image à rien
const coinsDe = (c, it) => c.rond ? "50%" : c.rayons && c.rayons.some(v => v != null) ? [0, 1, 2, 3].map(i => c.rayons[i] == null ? +c.rayon || 0 : +c.rayons[i]) : c.rayon != null ? Array(4).fill(+c.rayon) : it && it.rz ? Array(4).fill(+it.rz) : it && it.rx || null;
const coinsCss = (r, moins) => !r ? "0" : r === "50%" ? r : r.map((v, i) => +Math.max(0, v - (moins ? Math.max(moins[[0, 2, 2, 0][i]], moins[[3, 1, 1, 3][i]]) : 0)).toFixed(2) + "px").join(" ");      // moins : les épaisseurs d'une bordure, pour les coins de ce qui est dedans
const coinsContenu = c => coinsCss(coinsDe(c), aBordure(c.bd) ? cotesBd(c.bd).map(x => x[1].e) : null);
const tailleConnue = (x, it) => { const g = x.g || {}, d = it.d || {}, T = it.tb || []; return [g.w > 0 ? g.w : d.w > 0 ? d.w : T[0] > 0 ? T[0] : 300, g.h > 0 ? g.h : d.h > 0 ? d.h : T[1] > 0 ? T[1] : 300]; };
const calqueVide = z => `content:""${I}display:block${I}position:absolute${I}width:auto${I}height:auto${I}min-width:0${I}min-height:0${I}max-width:none${I}max-height:none${I}margin:0${I}border:0${I}box-sizing:border-box${I}pointer-events:none${I}transform:none${I}translate:none${I}rotate:none${I}scale:none${I}opacity:1${I}filter:none${I}box-shadow:none${I}animation:none${I}z-index:${z}${I}--mep-q:1${I}`;      // un calque à nous, sans rien de ce que le gabarit donnerait au sien ; --mep-q le fait reconnaître (calquesLibres, editeur.js)
const MASQUE_TOUR = ["-webkit-mask", "mask"].map(m => `${m}:linear-gradient(#000 0 0) content-box${m === "mask" ? " exclude" : ""},linear-gradient(#000 0 0)${I}${m === "mask" ? "" : "-webkit-mask-composite:xor" + I}`).join("");
/* o : { ajout, sorte, coupe (il coupe ce qui dépasse), dehors (une ombre, un contour, un cadre hors de lui), z (le plan du calque) } ; q : le calque libre, ou "" */
function anneauBord(s, x, it, c, q, o) {
  const b = c.bd || {}, sv = o.sv && o.sv.bd, sel = s + x.sel, R = coinsDe(c, it);
  if (!bdDegUnJour(c)) return "";
  const cache = `${FORT}${sel}{border-image:linear-gradient(#0000,#0000) 1${I}}`;
  if (q && (!o.coupe || o.coupe === "boite" && !o.dehors)) {
    const pos = it.pa & 4 && !o.ajout ? `${FORT}${sel}{position:relative${I}}` : "", boite = o.coupe ? `${FORT}${sel}{overflow:visible;-webkit-clip-path:inset(0 round ${coinsCss(R)});clip-path:inset(0 round ${coinsCss(R)})}` : "";
    return cache + pos + boite + `:is(${sel})${q}{${calqueVide(o.z)}inset:var(--mep-bi)${I}padding:var(--mep-bp)${I}border-radius:inherit${I}background:var(--mep-bdg,var(--mep-bc,currentColor))${I}transition:inherit${I}${MASQUE_TOUR}}`;
  }
  if (!R) return `${FORT}${sel}{border-image:var(--mep-bdi) 1${I}}`;
  const [W, H] = tailleConnue(x, it), pose = y => { const A = anneauSvg(y, W, H, R); return A ? `border-image:${A}${I}` : ""; };
  let r = bdDeg(b) ? `${FORT}${sel}{${pose(b)}}` : "";
  if (sv) { const y = Object.assign({}, b, sv); if (sv.c && !bdDeg(sv)) delete y.deg; r += `html:not(.mep-edit):not(#_):not(#_) ${sel}:hover{${bdDeg(y) ? pose(y) : "border-image:none" + I}}`; }
  return r;
}
function tourneBord(s, c, q) {        // le dégradé fait le tour : son angle tourne, sur le calque
  const b = c.bd || {}, t = +b.tour; if (!(t > 0) || !bdDeg(b) || !q || b.deg.t === "rad" || b.deg.t === "lib") return "";
  const g = degrade(b.deg).replace(/(linear-gradient\(|conic-gradient\(from )(-?[\d.]+)deg/g, "$1calc($2deg + var(--mep-bt))"); if (!/--mep-bt/.test(g)) return "";
  return `@media (prefers-reduced-motion:no-preference){html:not(.mep-edit) :is(${s})${q}{background:${g}${I}animation:mep-bt ${+Math.max(0.5, t).toFixed(1)}s linear infinite${b.tg ? " reverse" : ""}${I}}}`;
}
const CSS_TOUR = `@property --mep-bt{syntax:"<angle>";inherits:false;initial-value:0deg}@keyframes mep-bt{to{--mep-bt:360deg}}`;
/* Le dessin SVG du tour : la bordure entière, aux coins R, peinte du dégradé ; « border-image » en garde les coins et n'étire que les côtés. */
function teinteNue(v) {               // une couleur sans variable, pour un dessin : « var(--mep-c3,#9781ff) », « color-mix(…) »
  const t = String(v || ""), m = /^color-mix\(in srgb,\s*(.*?)\s+([\d.]+)%,\s*transparent\)$/.exec(t), h = typeof hexCouleur === "function" ? hexCouleur(t) : "", nu = h || (/#[0-9a-f]{3,8}/i.exec(t) || ["#9781ff"])[0];
  const a = m ? +m[2] / 100 : /^#[0-9a-f]{8}$/i.test(t) ? parseInt(t.slice(7), 16) / 255 : 1; return { c: nu.slice(0, 7), a: +a.toFixed(3) };
}
function degEnSvg(d, W, H) {          // → { defs, peint } : le même dégradé, pour un dessin de W × H
  const n = v => +v.toFixed(2), ar = arretsDeg(d).map(x => Object.assign({ p: +x[1] || 0 }, teinteNue(x[0]))), stops = ar.map(x => `<stop offset='${n(x.p / 100)}' stop-color='${x.c}'${x.a < 1 ? ` stop-opacity='${x.a}'` : ""}/>`).join("");
  const cx = (d.x == null ? 50 : +d.x) / 100 * W, cy = (d.y == null ? 50 : +d.y) / 100 * H;
  if (d.t === "rad") return { defs: `<radialGradient id='g' gradientUnits='userSpaceOnUse' cx='${n(cx)}' cy='${n(cy)}' r='${n(Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)))}'>${stops}</radialGradient>`, peint: "<rect width='100%' height='100%' fill='url(#g)'/>" };
  if (d.t === "con") {                // un éventail : SVG n'en a pas, le voici en rayons serrés
    const N = 90, L = W + H, lit = p => { let i = ar.findIndex(x => x.p >= p); if (i < 0) return ar[ar.length - 1]; if (!i) return ar[0]; const a = ar[i - 1], b = ar[i], k = (p - a.p) / Math.max(0.01, b.p - a.p), h = (v, j) => parseInt(v.c.slice(1 + 2 * j, 3 + 2 * j), 16); return { c: "#" + [0, 1, 2].map(j => Math.round(h(a, j) + (h(b, j) - h(a, j)) * k).toString(16).padStart(2, "0")).join(""), a: +(a.a + (b.a - a.a) * k).toFixed(3) }; };
    let p = ""; for (let i = 0; i < N; i++) { const a = ((+d.a || 0) + i * 360 / N - 90) * Math.PI / 180, z = a + 361.5 / N * Math.PI / 180 * 1.15, v = lit((i + 0.5) * 100 / N); p += `<path d='M${n(cx)} ${n(cy)}L${n(cx + L * Math.cos(a))} ${n(cy + L * Math.sin(a))}L${n(cx + L * Math.cos(z))} ${n(cy + L * Math.sin(z))}Z' fill='${v.c}'${v.a < 1 ? ` fill-opacity='${v.a}'` : ""}/>`; }
    return { defs: "", peint: p };
  }
  const a = (d.a == null ? (d.t === "lib" ? 135 : 180) : +d.a) * Math.PI / 180, l = (Math.abs(W * Math.sin(a)) + Math.abs(H * Math.cos(a))) / 2, dx = l * Math.sin(a), dy = -l * Math.cos(a);
  return { defs: `<linearGradient id='g' gradientUnits='userSpaceOnUse' x1='${n(W / 2 - dx)}' y1='${n(H / 2 - dy)}' x2='${n(W / 2 + dx)}' y2='${n(H / 2 + dy)}'>${stops}</linearGradient>`, peint: "<rect width='100%' height='100%' fill='url(#g)'/>" };
}
function anneauSvg(b, W, H, R) {      // → « url(…) tranches / largeurs stretch », pour border-image
  const E = cotesBd(b).map(x => x[1].e), n = v => +v.toFixed(2); if (!E.some(Boolean)) return "";
  const r = (R === "50%" ? Array(4).fill([W / 2, H / 2]) : R.map(v => [v, v])), k = Math.min(1, W / Math.max(1, r[0][0] + r[1][0], r[3][0] + r[2][0]), H / Math.max(1, r[0][1] + r[3][1], r[1][1] + r[2][1])), q = r.map(v => [v[0] * k, v[1] * k]);      // des coins trop grands se réduisent, comme dans CSS
  const tour = (t, d, b_, g, c) => `M${n(g + c[0][0])} ${n(t)}H${n(W - d - c[1][0])}A${n(c[1][0])} ${n(c[1][1])} 0 0 1 ${n(W - d)} ${n(t + c[1][1])}V${n(H - b_ - c[2][1])}A${n(c[2][0])} ${n(c[2][1])} 0 0 1 ${n(W - d - c[2][0])} ${n(H - b_)}H${n(g + c[3][0])}A${n(c[3][0])} ${n(c[3][1])} 0 0 1 ${n(g)} ${n(H - b_ - c[3][1])}V${n(t + c[0][1])}A${n(c[0][0])} ${n(c[0][1])} 0 0 1 ${n(g + c[0][0])} ${n(t)}Z`;
  const dans = q.map((v, i) => [Math.max(0, v[0] - E[[3, 1, 1, 3][i]]), Math.max(0, v[1] - E[[0, 0, 2, 2][i]])]), G = degEnSvg(b.deg, W, H);
  const T = [Math.max(E[0], q[0][1], q[1][1]), Math.max(E[1], q[1][0], q[2][0]), Math.max(E[2], q[2][1], q[3][1]), Math.max(E[3], q[0][0], q[3][0])].map((v, i) => Math.min(Math.ceil(v), Math.floor((i % 2 ? W : H) / 2)));
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${n(W)}' height='${n(H)}'><defs>${G.defs}<clipPath id='c'><path clip-rule='evenodd' d='${tour(0, 0, 0, 0, q)}${tour(E[0], E[1], E[2], E[3], dans)}'/></clipPath></defs><g clip-path='url(#c)'>${G.peint}</g></svg>`;
  return `url("${enDonnee(svg)}") ${T.join(" ")}/${T.map(v => v + "px").join(" ")} stretch`;
}

/* ---------- un second contour, un reflet ---------- */
function declFilet(f) {
  if (!f) return ""; if (!(f.e > 0)) return f.e === 0 ? "outline:none" + I : "";
  return `outline:${+f.e}px ${f.s || "solid"} ${f.c || "currentColor"}${I}outline-offset:${f.d == null ? 4 : +f.d}px${I}`;
}
const REFLETS = { "": ["Dessous", "below", "180deg"], haut: ["Dessus", "above", "0deg"], g: ["À gauche", "left", "270deg"], d: ["À droite", "right", "90deg"] };
function declReflet(r) {
  if (!r) return ""; if (!(r.f > 0)) return r.f === 0 ? "-webkit-box-reflect:initial" + I : "";
  const [, ou, a] = REFLETS[r.v] || REFLETS[""], h = r.h == null ? 45 : Math.max(1, Math.min(100, +r.h));
  return `-webkit-box-reflect:${ou} ${r.d == null ? 2 : +r.d}px linear-gradient(${a},#0000 ${100 - h}%,rgba(0,0,0,${Math.min(1, r.f / 100)}))${I}`;
}

/* ---------- les cadres décorés ---------- */
/* Un cadre tient en deux dessins d'une seule couleur : son coin (en haut à gauche, dans un carré de 20) et un morceau de son bord du haut (L × 20, le dehors en
   haut). Les trois autres coins et côtés sont les mêmes, tournés ; le morceau se répète, un nombre entier de fois, le long de chaque côté.
   [nom, coin, morceau, L, taille de départ en px, distance de départ en px]. Le cadre est peint par un calque de sa couleur, masqué par le dessin
   (-webkit-mask-box-image : Chrome, Safari, Edge) ; dans Firefox, et là où aucun calque n'est libre, le dessin porte lui-même la couleur (border-image). */
const CADRES = (() => {
  const t = (d, e, plus) => `<path d='${d}' fill='none' stroke='#000' stroke-width='${e}'${plus || ""}/>`, p = (d, plus) => `<path d='${d}'${plus || ""}/>`, rond = " stroke-linecap='round' stroke-linejoin='round'", o = (x, y, r) => `<circle cx='${x}' cy='${y}' r='${r}'/>`;
  const etoile5 = (x, y, r) => `<polygon points='${Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.45 : r; return `${+(x + q * Math.cos(a)).toFixed(2)},${+(y + q * Math.sin(a)).toFixed(2)}`; }).join(" ")}'/>`;
  const coeur = (x, y, k) => p(`M${x} ${y + 6 * k}C${x - 9 * k} ${y - k} ${x - 5 * k} ${y - 7 * k} ${x} ${y - 2.5 * k}C${x + 5 * k} ${y - 7 * k} ${x + 9 * k} ${y - k} ${x} ${y + 6 * k}Z`);
  const brin = x => t(`M${x - 4} 15C${x} 15 ${x - 1} 5 ${x + 4} 5`, 6.5, rond);
  return {
    crochets: ["Crochets", t("M1.5 20V1.5H20", 3), "", 20, 28, 8],
    photo: ["Coins photo", p("M0 0H20L0 20Z"), "", 20, 34, 0],
    scotch: ["Rubans", p("M0 13.2L0.9 13.3L1.100 14.5L2.200 14.5L2.300 15.700L3.400 15.700L3.500 16.800L4.700 18.200L18.200 4.700L17 4.500L16.900 3.400L15.800 3.300L15.700 2.200L14.600 2.100L14.500 1L13.200 0Z"), "", 20, 46, -30],
    perles: ["Perles", o(10, 10, 6.5), o(8, 10, 6.5), 16, 14, 6],
    ampoules: ["Ampoules", o(10, 10, 8) + t("M10 10h.01", 0), o(14, 10, 8) + o(3, 10, 2) + o(25, 10, 2), 28, 18, 4],
    points: ["Petits points", o(10, 10, 3.2), o(6, 10, 3.2), 12, 16, 2],
    tirets: ["Tirets ronds", t("M10 17V13Q10 10 13 10H17", 5, rond), t("M5 10H15", 5, rond), 20, 14, 6],
    couture: ["Couture", t("M10 18V13M13 10H18", 2.4, rond), t("M3 10H11", 2.4, rond), 14, 18, -18],
    filets: ["Deux filets", t("M1.5 20V1.5H20", 3) + t("M8 20V8H20", 1.4), t("M0 1.5H20", 3) + t("M0 8H20", 1.4), 20, 18, 4],
    creux: ["Coins creux", t("M1.5 20V13A11.5 11.5 0 0 0 13 1.5H20", 2.6) + t("M7.5 20V16A12 12 0 0 0 16 7.5H20", 1.2), t("M0 1.5H20", 2.6) + t("M0 7.5H20", 1.2), 20, 36, 4],
    deco: ["Art déco", t("M1.5 20V9H9V1.5H20", 2.6) + t("M6.5 20V13.5H13.5V6.5H20", 1.2) + p("M0 0H5V5H0Z"), t("M0 1.5H20", 2.6) + t("M0 6.5H20", 1.2), 20, 36, 4],
    timbre: ["Timbre", p("M0 0H2A3 3 0 0 0 8 0H12A3 3 0 0 0 18 0H20V20H0V18A3 3 0 0 0 0 12V8A3 3 0 0 0 0 2Z"), p("M0 0H2A3 3 0 0 0 8 0H10V20H0Z"), 10, 22, -1],
    pellicule: ["Pellicule", p("M0 0H20V20H0ZM6 6V14H14V6Z", " fill-rule='evenodd'"), p("M0 0H16V20H0ZM4 6V14H12V6Z", " fill-rule='evenodd'"), 16, 22, -1],
    dents: ["Dents", p("M20 20V4L16 12L2 2L12 16L4 20Z"), p("M0 20L6 4L12 20Z"), 12, 14, -1],
    zigzag: ["Zigzag", t("M14 20L5 5L20 14", 3), t("M0 14L6 5L12 14", 3), 12, 14, 4],
    vagues: ["Vagues", t("M10 20C6 16 4 10 7 7S16 6 20 10", 3), t("M0 10C4 16 8 16 10 10S16 4 20 10", 3), 20, 16, 4],
    festons: ["Festons", p("M20 20V12A8 8 0 1 0 12 20Z"), p("M0 20V12A8 8 0 0 1 16 12V20Z"), 16, 16, -1],
    corde: ["Corde", o(10, 10, 8.5), brin(-10) + brin(0) + brin(10) + brin(20), 10, 12, 4],
    croix: ["Croix", t("M5 5L15 15M15 5L5 15", 3, rond), t("M3 5L13 15M13 5L3 15", 3, rond), 16, 14, 4],
    etoiles: ["Étoiles", etoile5(10, 10.5, 9.5), etoile5(11, 11, 7), 22, 20, 4],
    coeurs: ["Cœurs", coeur(10, 10, 1.35), coeur(10, 10.5, 1), 20, 20, 4],
    feuilles: ["Feuilles", t("M17 20C17 18 18 17 20 17", 1.6) + p("M16 16C7 16 3 10 2 2C10 3 16 7 16 16Z"), t("M0 17H20", 1.6) + p("M2 16C2 8 7 4 13 3C13 11 9 16 2 16ZM12 16C13 12 16 9.500 19 9C19 13 16 16 12 16Z"), 20, 24, 2],
    grecque: ["Grecque", t("M18.500 20V18.500H20M14 20V5H5V14H10V10", 2.6), t("M0 18.500H20M3 18.500V3.500H16V13H9V9", 2.6), 20, 22, 4],
    damier: ["Damier", p("M0 0H10V10H0ZM10 10H20V20H10Z"), p("M0 0H10V10H0ZM10 10H20V20H10Z"), 20, 18, 0],
  };
})();
function cadreSvg(t, e, marge, couleur) { // le cadre en une image à trois rangs : ses coins (de 20 + marge), ses bords. e : la taille qu'il aura, en px (Safari peint l'image à sa taille à elle, puis l'étire) ; marge : du vide autour, en parts de 20 ; couleur : à la place du noir
  const [, coin, bord, L] = CADRES[t], m = +(marge || 0).toFixed(2), C = 20 + m, T = 2 * C + L, M = T / 2, k = Math.max(2, Math.min(12, Math.ceil((e || 20) / 10))), n = v => +v.toFixed(2);
  const h = [0, 90, 180, 270].map(a => `<g transform='rotate(${a} ${n(M)} ${n(M)})'><svg x='${m}' y='${m}' width='20' height='20' overflow='hidden'>${coin}</svg>${bord ? `<svg x='${C}' y='${m}' width='${L}' height='20' overflow='hidden'>${bord}</svg>` : ""}</g>`).join("");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${n(T * k)}' height='${n(T * k)}' viewBox='0 0 ${n(T)} ${n(T)}'${couleur ? ` fill='${couleur.c}'${couleur.a < 1 ? ` opacity='${couleur.a}'` : ""}` : ""}>${couleur ? h.replace(/stroke='#000'/g, `stroke='${couleur.c}'`) : h}</svg>`;
  return { url: `url("${enDonnee(svg)}")`, tranche: n(C * k) };
}
const orneVu = c => !!(c && c.orne && CADRES[c.orne.t]);
const coulOrne = o => o.c || "var(--mep-c3,#9781ff)";
const enBande = s => estSection(s) || /(^|[\s>+~])(section|header|footer|main)(?![\w-])[^\s>+~]*$/.test(s || "");      // une section, l'en-tête, le pied de page : ils vont d'un bord à l'autre de l'écran
function mesuresOrne(s, o) {          // sa taille et sa distance : les siennes, sinon celles de son modèle (à l'intérieur pour une bande, dont le dehors ne se voit pas)
  const K = CADRES[o.t], e = o.e > 0 ? +o.e : K[4]; return { e, d: o.d != null ? +o.d : enBande(s) && K[5] + e > 0 ? -e - 10 : K[5] };
}
const orneDehors = (s, c) => { if (!orneVu(c)) return false; const m = mesuresOrne(s, c.orne); return m.d + m.e > 0; };
/* q : le calque libre, ou "" ; o.coupe : l'objet coupe ce qui dépasse de lui (un cadre du dehors y serait coupé) ; o.z : le plan du calque */
function cadreOrne(s, x, it, c, q, o) {
  if (!orneVu(c)) return "";
  const O = c.orne, { e, d } = mesuresOrne(s, O), sel = s + x.sel, bord = aBordure(c.bd) ? cotesBd(c.bd).map(y => y[1].e) : [0, 0, 0, 0], nu = teinteNue(O.deg && O.deg.c1 ? O.deg.c1 : coulOrne(O));
  const enBord = (cible, hors) => { const m = Math.max(0, -hors), K = cadreSvg(O.t, e, m * 20 / e, nu), w = e + m; return `${cible}{border-image:${K.url} ${K.tranche}/${+w.toFixed(1)}px/${Math.max(0, hors)}px round${I}}`; };      // hors : de combien il déborde du bord de sa boîte
  if (!q || (o.coupe && d + e > 0)) return enBord(FORT + sel, d + e);
  const K = cadreSvg(O.t, e), pos = it.pa & 4 && !o.ajout ? `${FORT}${sel}{position:relative${I}}` : "", M = `${K.url} ${K.tranche}/${e}px/0 round`;
  const r = `:is(${sel})${q}{${calqueVide(o.z)}inset:${bord.map(b => +(-(b + d + e)).toFixed(2) + "px").join(" ")}${I}padding:0${I}border-radius:0${I}background:${O.deg && O.deg.c1 ? degrade(O.deg) : "var(--mep-oc)"}${I}-webkit-mask:none${I}mask:none${I}-webkit-mask-box-image:${M}${I}transition:inherit${I}}`;
  return pos + r + `@supports not (-webkit-mask-box-image:none){${enBord(`:is(${sel})${q}`, 0).replace("{", "{background:none" + I)}}`;
}
const declOrne = o => o && CADRES[o.t] ? `--mep-oc:${coulOrne(o)}` + I : "";      // sa couleur, qui change aussi au survol

/* ---------- ce que le moteur en écrit ---------- */
const tourDe = c => bdDegUnJour(c) || orneVu(c);      // un calque fait le tour de l'objet
const declAllure = c => declFilet(c.filet) + declReflet(c.refl) + declOrne(c.orne);
const allureDehors = (s, c) => { const u = v => !!v && (listeOmbres(v).some(x => ombreVue(x) && !x.int) || !!(v.filet && v.filet.e > 0) || !!(v.refl && v.refl.f > 0)); return u(c) || ["sv", "svx", "ici", "dfl"].some(k => u(c[k])) || orneDehors(s, c); };      // quelque chose paraît hors de l'objet
/* Pour une place x de l'objet s : l'anneau de sa bordure en dégradé et son cadre décoré. libres : 1 si ::after est libre, 2 si ::before l'est ; suivie : une bordure
   qui suit une découpe a déjà pris un calque. Rend { css, tourne (le calque dont le dégradé fait le tour) }. */
function allureCalques(s, x, it, c, libres, suivie, o) {
  let l = libres & 3, css = "", tourne = ""; const prend = () => { const q = l & 1 ? "::after" : l & 2 ? "::before" : ""; l &= q === "::after" ? 2 : 0; return q; };
  if (suivie) { const q = prend(); if (bdDegUnJour(c)) tourne = q; }
  else if (bdDegUnJour(c)) { const q = l & 1 ? "::after" : l & 2 ? "::before" : "", r = anneauBord(s, x, it, c, q, o); if (q && r.includes(`)${q}{`)) { prend(); tourne = q; } css += r; }
  if (orneVu(c)) css += cadreOrne(s, x, it, c, prend(), o);
  return { css, tourne };
}
