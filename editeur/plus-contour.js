/* Origami Atelier : un texte qui contourne une image posée dedans (c.imt), et un texte écrit dans une forme (c.tf). Tout est en CSS : un calque flotte au bord du
   texte, et les lignes suivent son contour (shape-outside). Le volet : plus-contour-volet.js ; la hauteur de la forme, chez le visiteur : plus-objets.js.
     imt { s : l'image, co : "d" à droite, l : sa largeur (%), lm : au téléphone, k : hauteur pour 100 de large, e : l'écart (px), y : descendue de (px), f : son bord
           (CONTOURS_IMAGE), a : sa force (%), n : combien de fois, pts, ptd : le contour d'une image détourée, vu du texte à droite, à gauche [[largeur %, hauteur %], …], r : arrondi, t : description }
     tf  { f : la forme (FORMES_TEXTE), a : sa force (% de la largeur), n : combien de fois, co : "g" ou "d", un seul côté, e : l'écart (px), m : aussi au téléphone } */
"use strict";
const pasContour = (n, f) => Array.from({ length: n + 1 }, (x, i) => [i / n, f(i / n)]), rondContour = t => Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2));
const marchesContour = (n, f) => { const r = []; for (let i = 0; i < n; i++) { const v = f(i); r.push([i / n, v], [(i + 1) / n, v]); } return r; };
const hasardContour = (n, g) => { const h = alea(g); return Array.from({ length: n + 1 }, (x, i) => [i === 0 ? 0 : i === n ? 1 : (i + (h() - 0.5) * 0.6) / n, h()]); };
/* Chaque forme : son nom, sa force de départ (%), combien de fois (rien : elle ne se répète pas), le retrait du bord gauche et du bord droit : [[hauteur, retrait], …], de 0 à 1 ;
   le texte y est centré, ou non. */
const FORMES_TEXTE = {
  rond: ["Rond", 50, 0, () => pasContour(24, t => 1 - rondContour(t)), null, 1], losange: ["Losange", 50, 0, () => [[0, 1], [0.5, 0], [1, 1]], null, 1], sablier: ["Sablier", 34, 0, () => [[0, 0], [0.5, 1], [1, 0]], null, 1],
  creux: ["Creusé", 28, 0, () => pasContour(24, rondContour), null, 1], triangle: ["Triangle", 50, 0, () => [[0, 1], [1, 0]], null, 1], pointe: ["Pointe en bas", 50, 0, () => [[0, 0], [1, 1]], null, 1],
  penche: ["Penché", 28, 0, () => [[0, 1], [1, 0]], () => [[0, 0], [1, 1]]], pencheb: ["Penché, de l'autre côté", 28, 0, () => [[0, 0], [1, 1]], () => [[0, 1], [1, 0]]],
  vague: ["Vague", 14, 2, n => pasContour(12 * n, t => 0.5 - 0.5 * Math.cos(2 * Math.PI * n * t)), n => pasContour(12 * n, t => 0.5 + 0.5 * Math.cos(2 * Math.PI * n * t))], bosses: ["Bosses", 16, 3, n => pasContour(12 * n, t => Math.abs(Math.cos(Math.PI * n * t))), null, 1],
  zigzag: ["Zigzag", 12, 3, n => Array.from({ length: 2 * n + 1 }, (x, i) => [i / (2 * n), i % 2]), n => Array.from({ length: 2 * n + 1 }, (x, i) => [i / (2 * n), 1 - i % 2])], marches: ["Escalier", 50, 5, n => marchesContour(n, i => i / Math.max(1, n - 1)), () => null],
  main: ["Bords tordus", 12, 6, n => hasardContour(n, 5), n => hasardContour(n, 11)], coupe: ["Sa découpe", 0, 0],
};
const CONTOURS_IMAGE = { "": "Droit", penche: "Penché", pencheb: "Penché, de l'autre côté", vague: "Vague", zigzag: "Zigzag", main: "Coupé à la main", rond: "Rond", losange: "Losange", image: "Le contour de l'image (fond transparent)" };
const forceContour = (x, d) => Math.max(0, Math.min(100, x == null || x === "" ? d : +x)), foisContour = (x, d) => Math.max(1, Math.min(20, Math.round(x == null || x === "" ? d : +x))), pcC = v => +v.toFixed(2);
const aContourImage = c => !!(c && c.imt && c.imt.s), aFormeTexte = c => !!(c && !aContourImage(c) && c.tf && FORMES_TEXTE[c.tf.f] && !(+c.lmax > 0));

/* D'un contour fermé (chemin SVG de cheminDecoupe, de 0 à 100), ce qui reste vide à gauche et à droite, hauteur par hauteur. */
function bordsDuChemin(d) {
  const P = []; let l = null, x = 0, y = 0; const suit = (a, b) => { l.push([a, b]); x = a; y = b; };
  (String(d).match(/[MLaZ][^MLaZ]*/g) || []).forEach(m => { const n = (m.slice(1).match(/-?[\d.]+/g) || []).map(Number);
    if (m[0] === "M") { l = []; P.push(l); for (let i = 0; i + 1 < n.length; i += 2) suit(n[i], n[i + 1]); } else if (m[0] === "L" && l) for (let i = 0; i + 1 < n.length; i += 2) suit(n[i], n[i + 1]);
    else if (m[0] === "a" && l) { const [rx, ry] = n, k = n[5] > 0 ? 1 : -1, cx = x + k * rx, cy = y, x0 = x; for (let i = 1; i <= 24; i++) { const t = Math.PI * i / 24; l.push([cx - k * Math.cos(t) * rx, cy + k * Math.sin(t) * ry]); } x = x0 + 2 * k * rx; } });
  const S = P.flatMap(q => q.map((a, i) => [a, q[(i + 1) % q.length]])), g = [], dr = [], N = 40;
  for (let i = 0; i <= N; i++) {
    const h = Math.min(99.99, Math.max(0.01, i / N * 100)), xs = []; S.forEach(([a, b]) => { if ((a[1] <= h) !== (b[1] <= h)) xs.push(a[0] + (b[0] - a[0]) * (h - a[1]) / (b[1] - a[1])); });
    g.push([i / N, xs.length ? Math.max(0, Math.min(...xs)) / 100 : 0.5]); dr.push([i / N, xs.length ? Math.max(0, 100 - Math.max(...xs)) / 100 : 0.5]);
  }
  return S.length ? [g, dr] : null;
}
function bordsForme(t, g, it) {        // → [retrait à gauche, retrait à droite], en parts de la largeur ; null : ce bord reste droit
  const F = FORMES_TEXTE[t.f]; if (!F) return null; let r;
  if (t.f === "coupe") { const T = (it && it.tb) || [], W = g && g.w > 0 ? g.w : T[0] || 300, H = g && g.h > 0 ? g.h : T[1] || 300, d = cheminDecoupe(g, W, H); r = d && bordsDuChemin(d); if (!r) return null; }
  else { const a = Math.min(t.co ? 0.9 : 0.5, forceContour(t.a, F[1]) / 100), n = foisContour(t.n, F[2] || 1), k = l => l && l.map(q => [q[0], q[1] * a]); r = [k(F[3](n)), k(F[4] ? F[4](n) : F[3](n))]; }
  return [t.co === "d" ? null : r[0], t.co === "g" ? null : r[1]];
}
const pliContour = () => `content:""!important;display:block${I}position:static${I}transform:none${I}border:0${I}padding:0${I}min-width:0${I}max-width:none${I}pointer-events:none${I}box-shadow:none${I}opacity:1${I}animation:none${I}--mep-q:1;`;
function calqueBord(l, droite, e) {     // le calque invisible d'un bord : aussi large que son plus grand retrait, aussi haut que la forme
  const max = Math.max(...l.map(q => q[1]), 0.0001), f = v => { const p = v / max * 100, x = droite ? 100 - p : p; return e ? `calc(${pcC(x)}% ${droite ? "-" : "+"} ${pcC(e)}px)` : pcC(x) + "%"; }, b = droite ? "100%" : "0";
  return `${pliContour()}background:none${I}float:${droite ? "right" : "left"}${I}width:${pcC(Math.min(0.9, max) * 100)}%${I}height:var(--mep-cfh,100%)${I}margin:0${I}shape-margin:0${I}shape-outside:polygon(${b} 0,${l.map(q => `${f(q[1])} ${pcC(q[0] * 100)}%`).join(",")},${b} 100%)${I}`;
}
function bordImage(m) {                // le bord de l'image, côté texte : les points de sa découpe ; null : droit
  const a = forceContour(m.a, /^penche/.test(m.f || "") ? 35 : 14) / 100, n = foisContour(m.n, 3), F = FORMES_TEXTE[m.f]; const pts = m.co === "d" ? m.ptd : m.pts; if (m.f === "image") return (pts || []).length > 2 ? [[0, 0], ...pts, [0, 100]] : null; if (!F || !m.f) return null;
  if (m.f === "rond") return Array.from({ length: 49 }, (x, i) => { const t = 2 * Math.PI * i / 48; return [50 + 50 * Math.cos(t), 50 + 50 * Math.sin(t)]; }); if (m.f === "losange") return [[50, 0], [100, 50], [50, 100], [0, 50]];
  const l = F[3](n).map(q => [100 - q[1] * a * 100, q[0] * 100]); return [[0, 0], ...l, [0, 100]];
}
/* corps : ce qui porte les lignes ; s : l'objet lui-même (un texte ajouté a sa boîte autour, qui porte l'autre bord) ; L : ses places, appareil par appareil */
function cssContour(s, corps, c, sur, L, it) {
  if (aContourImage(c)) {
    const m = c.imt, dr = m.co === "d", P = bordImage(m), e = m.e == null ? 18 : Math.max(0, +m.e), y = Math.max(0, +m.y || 0), larg = Math.max(5, Math.min(90, +m.l || 40)), x = v => pcC(dr ? 100 - v : v) + "%", u = `url("${String(m.s).replace(/["\\\n]/g, "")}")`;
    const poly = P && `polygon(${P.map(q => `${x(q[0])} ${pcC(q[1])}%`).join(",")})`, coupe = poly && m.f !== "image";
    let r = `${corps}::before{${pliContour()}${m.t ? `content:""/"${String(m.t).replace(/["\\\n]/g, " ")}"!important;` : ""}float:${dr ? "right" : "left"}${I}width:${pcC(larg)}%${I}height:auto${I}aspect-ratio:100/${pcC(Math.max(5, Math.min(600, +m.k || 100)))}${I}margin:${y}px ${dr ? 0 : e}px ${e}px ${dr ? e : 0}px${I}background:${u} center/${m.f === "image" ? "100% 100%" : "cover"} no-repeat${I}`
      + `border-radius:${coupe ? 0 : Math.max(0, +m.r || 0)}px${I}${coupe ? `-webkit-clip-path:${poly}${I}clip-path:${poly}${I}` : ""}shape-margin:${e}px${I}shape-outside:${poly ? poly + " border-box" : `inset(0${+m.r ? ` round ${Math.max(0, +m.r)}px` : ""}) border-box`}${I}}`;
    if (m.lm != null && m.lm !== "") sur.petit += +m.lm >= 95 ? `${corps}::before{float:none${I}width:100%${I}margin:0 0 ${e}px${I}}` : `${corps}::before{width:${pcC(Math.max(5, +m.lm))}%${I}}`;
    return r;
  }
  if (!aFormeTexte(c)) return "";
  const t = c.tf, e = t.e == null || t.e === "" ? (t.f === "coupe" ? 8 : 0) : Math.max(0, +t.e), sien = corps !== s, rien = q => `${q}{content:none${I}}`; let r = "";
  const pose = (b, q) => { if (!b) return ""; const [g, d] = b; if (sien) return (g ? `${q(corps)}::before{${calqueBord(g, false, e)}}` : "") + (d ? `${q(s)}::before{${calqueBord(d, true, e)}}` : ""); const l = t.co === "d" ? d : g; return l ? `${q(corps)}::before{${calqueBord(l, t.co === "d", e)}}` : ""; };
  if (t.f === "coupe") L.forEach(x => { const b = bordsForme(t, x.g, it), R = pose(b, k => k.replace(s, s + x.sel)); sur[x.ou] += rien(`${corps.replace(s, s + x.sel)}::before`) + (sien ? rien(`${s}${x.sel}::before`) : "") + R; });
  else { r += pose(bordsForme(t), k => k); if (!t.m) sur.petit += rien(`${corps}::before`) + (sien ? rien(`${s}::before`) : ""); }
  return r;
}
