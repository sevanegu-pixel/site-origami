/* Origami Atelier : les motifs, par-dessus le fond (groupe « Fond », bloc « Textures et motifs » du volet de droite). Damier, losanges, vagues, écailles,
   pied-de-poule, pliage, confettis, semis d'une forme ou d'un symbole, soleil… Tout est dessiné ici, par code.
   Un motif est une texture comme les autres, rangée dans c.tex (voir textures.js et coucheTexture, moteur.js) :
     { t: "m-…", c, c2, c3 (ses couleurs), cf (la couleur derrière lui), f (force), tl (taille), a (inclinaison), h (étirement), dx, dy (décalage), g (tirage du
       hasard), et ce qui lui est propre : ep (épaisseur), gr (grosseur), n (nombre)… voir MOTIFS }
   Il devient un dessin SVG en adresse data: : à la taille du fond, où un carreau se répète. Un dessin ne connaît pas les variables du
   thème : une couleur liée y est écrite telle qu'elle est aujourd'hui, et toutes les pages qui en ont une se redessinent quand le thème change
   (Degrades.themeChange). Les cases et la galerie : plus-fonds.js. */
"use strict";
const MOTIFS = {};                    // type → { n: nom, r: ses réglages à lui, d(k) : son dessin, b : ses autres couleurs (c2, c3), g : 1 s'il se tire au hasard, … }
const q2 = v => +(+v).toFixed(2);
function hasardDe(graine) {           // un tirage qui se refait à l'identique : → une fonction qui donne des nombres entre 0 et 1
  let a = (graine * 2654435761) >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function encreDe(v, attr) {           // une couleur, pour un dessin : « fill='#9781ff' », avec son opacité si elle en a une
  const q = teinteNue(v);
  return `${attr}='${q.c}'${q.a < 1 && attr !== "color" ? ` ${attr}-opacity='${q.a}'` : ""}`;
}
const polyg = l => "M" + l.map(p => `${q2(p[0])} ${q2(p[1])}`).join("L") + "z";
const rectg = (x, y, w, h, r) => `<rect x='${q2(x)}' y='${q2(y)}' width='${q2(w)}' height='${q2(h)}'${r > 0 ? ` rx='${q2(Math.min(r, w / 2, h / 2))}'` : ""}/>`;
const traceg = d => d ? `<path d='${d}'/>` : "";

/* ---------- les formes d'un semis, dans un rond de rayon 1 ---------- */
const etoileDe = (n, creux, tour) => polyg(Array.from({ length: n * 2 }, (z, i) => { const a = (i / n - 0.5) * Math.PI + (tour || 0), r = i % 2 ? creux : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }));
const regulierDe = (n, tour) => polyg(Array.from({ length: n }, (z, i) => { const a = (2 * i / n - 0.5) * Math.PI + (tour || 0); return [Math.cos(a), Math.sin(a)]; }));
const FORMES_SEMIS = {                // nom affiché, dessin
  rond: ["Rond", "M-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0z"],
  anneau: ["Anneau", "M-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0zM-.62 0a.62.62 0 1 1 1.24 0a.62.62 0 1 1-1.24 0z"],
  demi: ["Demi-rond", "M-1-.45A1 1 0 0 0 1-.45z"],
  carre: ["Carré", "M-.8-.8H.8V.8H-.8z"],
  triangle: ["Triangle", regulierDe(3)],
  losange: ["Losange", "M0-1L.68 0L0 1L-.68 0z"],
  hexagone: ["Hexagone", regulierDe(6)],
  etoile: ["Étoile", etoileDe(5, 0.42)],
  eclat4: ["Étincelle", "M0-1Q.13-.13 1 0Q.13.13 0 1Q-.13.13-1 0Q-.13-.13 0-1z"],
  soleil: ["Soleil", etoileDe(12, 0.68)],
  croix: ["Croix", "M-.17-1H.17V-.17H1V.17H.17V1H-.17V.17H-1V-.17H-.17z"],
  coeur: ["Cœur", "M0 .9C-1.35 0-.95-.85-.48-.85C-.18-.85 0-.62 0-.45C0-.62.18-.85.48-.85C.95-.85 1.35 0 0 .9z"],
  goutte: ["Goutte", "M0-1C.5-.3.7 0 .7.3A.7.7 0 0 1-.7.3C-.7 0-.5-.3 0-1z"],
  feuille: ["Feuille", "M0-1C.75-.45.75.45 0 1C-.75.45-.75-.45 0-1z"],
  fleur: ["Fleur", [0, 1, 2, 3, 4].map(i => { const a = (i * 0.4 - 0.5) * Math.PI, x = q2(Math.cos(a) * 0.56 - 0.4), y = q2(Math.sin(a) * 0.56); return `M${x} ${y}a.4.4 0 1 0 .8 0a.4.4 0 1 0-.8 0z`; }).join("") + "M-.4 0a.4.4 0 1 0 .8 0a.4.4 0 1 0-.8 0z"],
  lune: ["Lune", "M.35-.94A1 1 0 1 0 .35.94A1.05 1.05 0 0 1 .35-.94z"],
  eclair: ["Éclair", "M.2-1L-.58.15H-.06L-.2 1L.58-.2H.06z"],
  baton: ["Bâtonnet", "M-.84-.16H.84a.16.16 0 0 1 0 .32H-.84a.16.16 0 0 1 0-.32z"],
  arc: ["Arc", "M-1-.35A1 1 0 0 0 1-.35H.66A.66.66 0 0 1-.66-.35z"],
  eclat: ["Éclat de pierre", r => { const n = 4 + Math.floor(r() * 3); return polyg(Array.from({ length: n }, (z, i) => { const a = (i + r() * 0.7) / n * 2 * Math.PI, l = 0.6 + r() * 0.4; return [Math.cos(a) * l, Math.sin(a) * l]; })); }],
};
const formeSemis = (x, r) => { const d = (FORMES_SEMIS[x.fo] || FORMES_SEMIS.rond)[1]; return typeof d === "function" ? d(r) : d; };
function symboleSemis(y, x, col) {    // un petit symbole (pictos.js), un dessin de « Symboles », ou un signe tapé, dans un rond de rayon 1
  if (y && typeof y === "object" && y.corps) {
    const b = String(y.vb || "0 0 24 24").split(/[\s,]+/).map(Number), e = 2 / Math.max(b[2] || 24, b[3] || 24);
    return `<g ${encreDe(col, "color")}><g ${encreDe(col, "fill")} transform='scale(${n5(e)}) translate(${q2(-(b[0] || 0) - (b[2] || 24) / 2)} ${q2(-(b[1] || 0) - (b[3] || 24) / 2)})'>${String(y.corps).replace(/"/g, "'")}</g></g>`;
  }
  if (typeof PICTOS === "object" && Object.prototype.hasOwnProperty.call(PICTOS, y)) return `<g fill='none' ${encreDe(col, "stroke")} stroke-width='${q2(x.trait ? 1.2 : 2)}' stroke-linecap='round' stroke-linejoin='round' transform='scale(.083) translate(-12 -12)'>${PICTOS[y][2]}</g>`;
  const s = [...String(y || "★")].slice(0, 12).map(z => /[\w .!?-]/.test(z) ? z : `&#${z.codePointAt(0)};`).join(""), n = Math.max(1, [...String(y || "★")].length * 0.62);
  return `<text ${encreDe(col, "fill")} font-size='${q2(1.9 / n)}' text-anchor='middle' dy='.36em' font-family='sans-serif'>${s}</text>`;
}

/* ---------- les motifs ----------
   d(k) → { w, h, s } : un carreau de w × h px et son dessin, ou { plein: s } : un dessin posé une fois, compté en px depuis son centre (x.x, x.y, en %).
   k : T la taille, v(réglage) sa valeur, x le motif, A(dessin, opacité) et B(…), C(…) pour peindre de ses couleurs, tA(dessin, épaisseur) pour tracer,
   r le hasard. B et C ne peignent rien tant que leur couleur n'est pas choisie. */
const M_EP = (d, max) => ["Épaisseur", 0.5, max || 40, 0.5, d, "px"], M_GR = (d, nom, max) => [nom || "Grosseur", 5, max || 100, 1, d, "%"], M_N = (nom, a, b, d) => [nom, a, b, 1, d, ""];
function metMotif(t, n, tl, r, d, plus) { MOTIFS[t] = Object.assign({ n, d, r: Object.assign({ tl }, r), b: 1 }, plus); }
const M_TL = (d, nom, min) => [nom || "Taille", min || 6, 400, 1, d, "px"];

metMotif("m-damier", "Damier", M_TL(40, "Case"), { gr: M_GR(100), r: ["Arrondi", 0, 50, 1, 0, "%"] }, k => {
  const { T } = k, c = T * k.v("gr") / 100, m = (T - c) / 2, r = c * k.v("r") / 100, z = (i, j) => rectg(i * T + m, j * T + m, c, c, r);
  return { w: 2 * T, h: 2 * T, s: k.B(z(1, 0) + z(0, 1)) + k.A(z(0, 0) + z(1, 1)) };
});
metMotif("m-vichy", "Vichy", M_TL(36, "Carreau"), { gr: M_GR(50, "Bandes", 90) }, k => {
  const { T } = k, l = T * k.v("gr") / 100;
  return { w: T, h: T, s: k.A(rectg(0, 0, l, T), 0.5) + (k.x.c2 ? k.B(rectg(0, 0, T, l), 0.5) : k.A(rectg(0, 0, T, l), 0.5)) };
});
metMotif("m-tartan", "Écossais", M_TL(90, "Carreau"), { gr: M_GR(40, "Bandes", 80), ep: M_EP(2) }, k => {
  const { T } = k, l = T * k.v("gr") / 100, e = k.v("ep"), deux = (o, f) => f(rectg(o[0], 0, o[1], T)) + f(rectg(0, o[0], T, o[1])), Z = k.x.c2 ? (s => k.B(s, 0.85)) : (s => k.A(s, 0.8));
  return { w: T, h: T, s: deux([0, l], s => k.A(s, 0.4)) + deux([l * 0.18, l * 0.16], s => k.A(s, 0.35)) + deux([l * 0.66, l * 0.16], s => k.A(s, 0.35)) + deux([l + (T - l) / 2 - e / 2, e], Z) };
});
metMotif("m-rayures", "Rayures", M_TL(40, "Écart"), { gr: M_GR(50, "Bande", 98), ep: ["Filet entre deux bandes", 0, 40, 0.5, 0, "px"] }, k => {
  const { T } = k, l = T * k.v("gr") / 100, e = Math.min(k.v("ep"), T - l), s = rectg(l + (T - l - e) / 2, 0, e, 16);
  return { w: T, h: 16, s: k.A(rectg(0, 0, l, 16)) + (e > 0 ? k.x.c2 ? k.B(s) : k.A(s) : "") };
});
metMotif("m-quadri", "Quadrillage", M_TL(40, "Carreau"), { ep: M_EP(1, 20), n: M_N("Divisions", 1, 10, 1) }, k => {
  const { T } = k, e = k.v("ep"), n = Math.round(k.v("n")), z = (p, w) => rectg(p - w / 2, 0, w, T) + rectg(0, p - w / 2, T, w); let fin = "";
  for (let i = 1; i < n; i++) fin += z((T / 2 + i * T / n) % T, e / 2);
  return { w: T, h: T, s: (fin ? k.x.c2 ? k.B(fin, 0.8) : k.A(fin, 0.45) : "") + k.A(z(T / 2, e)) };
});
metMotif("m-cahier", "Cahier d'écolier", M_TL(32, "Carreau", 12), { ep: M_EP(1, 8), mg: ["Marge", 0, 400, 1, 128, "px"] }, k => {
  const { T } = k, e = k.v("ep");
  return { w: T, h: T, s: k.A([1, 2, 3].map(i => rectg(0, i * T / 4 - e / 4, T, e / 2)).join(""), 0.5) + k.A(rectg(0, 0, T, e) + rectg(0, e, e, T - e)), marge: k.v("mg") };
}, { b2: "Ligne de la marge" });
metMotif("m-portees", "Portées", M_TL(12, "Interligne", 4), { n: M_N("Lignes", 1, 12, 5), ec: ["Entre deux portées", 0, 400, 1, 60, "px"], ep: M_EP(1, 20) }, k => {
  const { T } = k, n = Math.round(k.v("n")), h = (n - 1) * T + Math.max(k.v("ec"), T), e = k.v("ep");
  return { w: 24, h, s: k.A(Array.from({ length: n }, (z, i) => rectg(0, i * T + 1, 24, e)).join("")) };
}, { b: 0 });
metMotif("m-losanges", "Losanges", M_TL(60, "Largeur"), { gr: M_GR(100), ht: ["Hauteur", 30, 300, 5, 160, "%"] }, k => {
  const { T } = k, H = T * k.v("ht") / 100, g = k.v("gr") / 200, z = (x, y) => polyg([[x, y - H * g], [x + T * g, y], [x, y + H * g], [x - T * g, y]]);
  return { w: T, h: H, s: k.B(traceg(z(0, 0) + z(T, 0) + z(0, H) + z(T, H))) + k.A(traceg(z(T / 2, H / 2))) };
});
metMotif("m-jacquard", "Jacquard", M_TL(70, "Largeur"), { ht: ["Hauteur", 30, 300, 5, 150, "%"], ep: M_EP(1.5, 12), pt: ["Pointillé", 0, 40, 1, 5, "px"] }, k => {
  const { T } = k, H = T * k.v("ht") / 100, z = (x, y) => polyg([[x, y - H / 2], [x + T / 2, y], [x, y + H / 2], [x - T / 2, y]]), p = k.v("pt"), L = Math.hypot(T, H) / 2, t = p ? L / Math.max(1, Math.round(L / (2 * p))) / 2 : 0;
  const l = `<g${t ? ` stroke-dasharray='${n3(t)}'` : ""}>${traceg(`M${q2(T / 2)} 0L${q2(T)} ${q2(H / 2)}M${q2(T / 2)} 0L0 ${q2(H / 2)}M${q2(T / 2)} ${q2(H)}L${q2(T)} ${q2(H / 2)}M${q2(T / 2)} ${q2(H)}L0 ${q2(H / 2)}`)}</g>`;
  return { w: T, h: H, s: k.A(traceg(z(T / 2, 0) + z(T / 2, H))) + (k.x.c2 ? k.tB(l, k.v("ep")) : k.tA(l, k.v("ep"), 0.7)) };
});
metMotif("m-triangles", "Triangles", M_TL(48), { gr: M_GR(100) }, k => {
  const { T } = k, H = T * 0.866, g = k.v("gr") / 100, t = (x, y, s) => { const cy = y + s * H / 6, p = [[x, y - s * H / 2], [x + T / 2, y + s * H / 2], [x - T / 2, y + s * H / 2]]; return polyg(p.map(a => [x + (a[0] - x) * g, cy + (a[1] - cy) * g])); };
  return { w: T, h: 2 * H, s: k.B(traceg(t(0, H / 2, -1) + t(T, H / 2, -1) + t(T / 2, H * 1.5, -1))) + k.A(traceg(t(T / 2, H / 2, 1) + t(0, H * 1.5, 1) + t(T, H * 1.5, 1))) };
});
metMotif("m-cubes", "Cubes", M_TL(60), {}, k => {
  const s = k.T / 2, W = s * 1.7321, a = W / 2, cube = (x, y) => [polyg([[x, y - s], [x + a, y - s / 2], [x, y], [x - a, y - s / 2]]), polyg([[x - a, y - s / 2], [x, y], [x, y + s], [x - a, y + s / 2]]), polyg([[x + a, y - s / 2], [x, y], [x, y + s], [x + a, y + s / 2]])];
  const l = [cube(a, s), cube(0, s * 2.5), cube(W, s * 2.5), cube(0, -s * 0.5), cube(W, -s * 0.5)], f = i => traceg(l.map(c => c[i]).join(""));
  return { w: W, h: 3 * s, s: (k.x.c2 ? k.B(f(0)) : k.A(f(0), 0.22)) + k.A(f(1), 0.55) + k.A(f(2)) };
});
metMotif("m-hexa", "Nid d'abeille", M_TL(56), { gr: M_GR(90), ep: M_EP(2) }, k => {
  const s = k.T / 2, W = s * 1.7321, H = 3 * s, e = k.v("ep"), g = k.v("gr") / 100, hex = (x, y) => polyg(Array.from({ length: 6 }, (z, i) => { const a = (i / 3 + 0.5) * Math.PI; return [x + s * g * Math.cos(a), y + s * g * Math.sin(a)]; }));
  const a = traceg(hex(0, 0) + hex(W, 0) + hex(0, H) + hex(W, H)), b = traceg(hex(W / 2, H / 2));
  return { w: W, h: H, s: k.x.trait ? k.tA(a, e) + (k.x.c2 ? k.tB(b, e) : k.tA(b, e)) : k.A(a) + (k.x.c2 ? k.B(b) : k.A(b)) };
}, { trait: 1 });
metMotif("m-ecailles", "Écailles", M_TL(56), { ep: M_EP(2, 30), n: M_N("Arcs", 1, 6, 1) }, k => {
  const r = k.T / 2, T = k.T, e = k.v("ep"), n = Math.round(k.v("n"));
  const ec = (x, y) => `M${q2(x - r)} ${q2(y)}A${q2(r)} ${q2(r)} 0 0 0 ${q2(x + r)} ${q2(y)}A${q2(r)} ${q2(r)} 0 0 1 ${q2(x)} ${q2(y - r)}A${q2(r)} ${q2(r)} 0 0 1 ${q2(x - r)} ${q2(y)}z`;
  const arcs = (x, y) => Array.from({ length: n }, (z, i) => { const q = r * (1 - i / n); return `M${q2(x - q)} ${q2(y)}A${q2(q)} ${q2(q)} 0 0 0 ${q2(x + q)} ${q2(y)}`; }).join("");
  return { w: T, h: T, s: k.B(traceg(ec(0, r) + ec(T, r))) + k.tA(traceg(arcs(r, 0) + arcs(r, T) + arcs(0, r) + arcs(T, r) + arcs(r, -T) + arcs(0, -r) + arcs(T, -r)), e) };
});
metMotif("m-eventails", "Éventails japonais", M_TL(70), { n: M_N("Arcs", 1, 8, 4), ep: M_EP(2, 20) }, k => {
  const T = k.T, r = T / 2, e = k.v("ep"), n = Math.round(k.v("n")), rond = (x, y, q) => `<circle cx='${q2(x)}' cy='${q2(y)}' r='${q2(q)}'/>`;
  const un = id => `<mask id='${id}' maskUnits='userSpaceOnUse' x='${-T}' y='${-T}' width='${3 * T}' height='${3 * T}'><rect x='${-T}' y='${-T}' width='${3 * T}' height='${3 * T}' fill='#fff'/>${rond(-r, r / 2, r)}${rond(r, r / 2, r)}${rond(0, r, r)}</mask>`;
  const gr = (x, y) => `<g transform='translate(${q2(x)} ${q2(y)})'><g mask='url(#e)'>${k.B(rond(0, 0, r))}${k.tA(Array.from({ length: n }, (z, i) => rond(0, 0, r * (1 - i / n) - e / 2)).filter(z => !/r='-|r='0'/.test(z)).join(""), e)}</g></g>`;
  let s = `<defs>${un("e")}</defs>`; for (let j = -1; j < 5; j++) for (const x of j % 2 ? [r] : [0, T]) s += gr(x, j * r / 2);
  return { w: T, h: r, s };
});
const ondes = (k, dessin) => {        // des lignes qui courent : vagues, zigzags, festons, créneaux. Une couleur sur deux si la seconde est choisie
  const { T } = k, ec = Math.max(k.v("ec"), 1), am = T * k.v("am") / 200, e = k.v("ep"), deux = !!k.x.c2, h = deux ? 2 * ec : ec, N = Math.ceil((am + e) / ec) + 1; let a = "", b = "";
  for (let j = -N; j <= (deux ? 2 : 1) + N; j++) { const d = dessin(T, am, (j + 0.5) * ec); if (deux && (j & 1)) b += d; else a += d; }
  return { w: T, h, s: k.tA(traceg(a), e, 1, k.x.ra ? " stroke-linejoin='round'" : "") + (b ? k.tB(traceg(b), e, 1, k.x.ra ? " stroke-linejoin='round'" : "") : "") };
};
const M_ONDE = (ep, ec, am) => ({ ec: ["Écart", 2, 300, 1, ec, "px"], am: ["Creux", 0, 200, 1, am, "%"], ep: M_EP(ep, 60) });
metMotif("m-vagues", "Vagues", M_TL(60, "Longueur"), M_ONDE(3, 24, 30), k => ondes(k, (T, a, y) => { const c = 0.3642 * T / 2, m = T / 2; return `M${q2(-m)} ${q2(y + a)}C${q2(-m + c)} ${q2(y + a)} ${q2(-c)} ${q2(y - a)} 0 ${q2(y - a)}C${q2(c)} ${q2(y - a)} ${q2(m - c)} ${q2(y + a)} ${q2(m)} ${q2(y + a)}C${q2(m + c)} ${q2(y + a)} ${q2(T - c)} ${q2(y - a)} ${q2(T)} ${q2(y - a)}C${q2(T + c)} ${q2(y - a)} ${q2(T + m - c)} ${q2(y + a)} ${q2(T + m)} ${q2(y + a)}`; }));
metMotif("m-zigzag", "Zigzags", M_TL(48, "Longueur"), M_ONDE(4, 24, 50), k => ondes(k, (T, a, y) => `M${q2(-T / 2)} ${q2(y + a)}L0 ${q2(y - a)}L${q2(T / 2)} ${q2(y + a)}L${q2(T)} ${q2(y - a)}L${q2(T * 1.5)} ${q2(y + a)}`), { ra: 1 });
metMotif("m-festons", "Festons", M_TL(48, "Longueur"), M_ONDE(3, 28, 80), k => ondes(k, (T, a, y) => { const d = `A${q2(T / 2)} ${q2(Math.max(a, 0.1))} 0 0 0 `; return `M${q2(-T)} ${q2(y - a / 2)}${d}0 ${q2(y - a / 2)}${d}${q2(T)} ${q2(y - a / 2)}${d}${q2(2 * T)} ${q2(y - a / 2)}`; }));
metMotif("m-creneaux", "Créneaux", M_TL(48, "Longueur"), M_ONDE(3, 30, 40), k => ondes(k, (T, a, y) => `M${q2(-T / 4)} ${q2(y + a)}V${q2(y - a)}H${q2(T / 4)}V${q2(y + a)}H${q2(T * 0.75)}V${q2(y - a)}H${q2(T * 1.25)}V${q2(y + a)}`));
metMotif("m-chevrons", "Chevrons", M_TL(60, "Largeur"), { gr: M_GR(50, "Bande", 95), ht: ["Pointe", 0, 200, 5, 50, "%"], ec: ["Écart", 4, 300, 1, 40, "px"] }, k => {
  const { T } = k, E = k.v("ec"), l = E * k.v("gr") / 100, p = T * k.v("ht") / 200, N = Math.ceil(p / E) + 1, z = (y, h) => polyg([[0, y + p], [T / 2, y], [T, y + p], [T, y + p + h], [T / 2, y + h], [0, y + p + h]]); let a = "", b = "";
  for (let j = -N; j <= N; j++) { a += z(j * E, l); b += z(j * E + l, E - l); }
  return { w: T, h: E, s: k.B(traceg(b)) + k.A(traceg(a)) };
});
metMotif("m-briques", "Briques", M_TL(64, "Longueur"), { ht: ["Hauteur", 10, 200, 1, 40, "%"], ep: ["Joint", 0, 30, 0.5, 3, "px"], r: ["Arrondi", 0, 50, 1, 0, "%"] }, k => {
  const { T } = k, H = T * k.v("ht") / 100, e = Math.min(k.v("ep"), H - 1), r = (H - e) * k.v("r") / 100, b = (x, y) => rectg(x + e / 2, y + e / 2, T - e, H - e, r), s2 = b(-T / 2, H) + b(T / 2, H);
  return { w: T, h: 2 * H, s: k.x.trait ? k.tA(b(0, 0) + s2, k.v("tr")) : k.A(b(0, 0)) + (k.x.c2 ? k.B(s2) : k.A(s2)) };
}, { trait: 1 });
metMotif("m-parquet", "Bâtons rompus", M_TL(18, "Largeur", 4), { n: M_N("Longueur", 2, 8, 4), ep: ["Joint", 0, 20, 0.5, 2, "px"] }, k => {
  const { T } = k, n = Math.round(k.v("n")), e = Math.min(k.v("ep"), T - 1), P = 2 * n * T; let a = "", b = "";
  const met = (x, y, w, h) => { let s = ""; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) { const X = x + i * P, Y = y + j * P; if (X < P && Y < P && X + w > 0 && Y + h > 0) s += rectg(X + e / 2, Y + e / 2, w - e, h - e); } return s; };
  for (let i = 0; i < 2 * n; i++) { a += met(i * T, i * T, n * T, T); b += met(((n + i) % (2 * n)) * T, (i + 1 - n) * T, T, n * T); }
  return { w: P, h: P, s: k.A(a) + (k.x.c2 ? k.B(b) : k.A(b, 0.6)) };
});
metMotif("m-vannerie", "Vannerie", M_TL(40, "Carreau"), { n: M_N("Brins", 1, 6, 3), ep: ["Jour", 0, 20, 0.5, 2, "px"], r: ["Arrondi", 0, 50, 1, 0, "%"] }, k => {
  const { T } = k, n = Math.round(k.v("n")), b = T / n, e = Math.min(k.v("ep"), b - 0.5), r = (b - e) * k.v("r") / 100; let a = "", z = "";
  for (const [i, j] of [[0, 0], [1, 1]]) for (let m = 0; m < n; m++) a += rectg(i * T + e / 2, j * T + m * b + e / 2, T - e, b - e, r);
  for (const [i, j] of [[1, 0], [0, 1]]) for (let m = 0; m < n; m++) z += rectg(i * T + m * b + e / 2, j * T + e / 2, b - e, T - e, r);
  return { w: 2 * T, h: 2 * T, s: k.A(a) + (k.x.c2 ? k.B(z) : k.A(z, 0.6)) };
});
metMotif("m-poule", "Pied-de-poule", M_TL(48), {}, k => {
  const u = k.T / 2, P = l => polyg(l.map(p => [p[0] * u, p[1] * u]));
  return { w: k.T, h: k.T, s: k.A(traceg(P([[0, 0], [1, 0], [1, 1], [0, 1]]) + P([[0, 1], [0.5, 1], [0, 1.5]]) + P([[1, 1], [1, 1.5], [0.5, 2], [0, 2]]) + P([[1.5, 0], [2, 0], [1, 1], [1, 0.5]]) + P([[2, 0.5], [2, 1], [1.5, 1]]))) };
}, { b: 0 });
metMotif("m-moulins", "Moulins à vent", M_TL(60), {}, k => {
  const u = k.T / 2, P = l => polyg(l.map(p => [p[0] * u, p[1] * u]));
  return { w: k.T, h: k.T, s: k.B(traceg(P([[0, 0], [0, 1], [1, 1]]) + P([[2, 0], [1, 0], [1, 1]]) + P([[2, 2], [2, 1], [1, 1]]) + P([[0, 2], [1, 2], [1, 1]]))) + k.A(traceg(P([[0, 0], [1, 0], [1, 1]]) + P([[2, 0], [2, 1], [1, 1]]) + P([[2, 2], [1, 2], [1, 1]]) + P([[0, 2], [0, 1], [1, 1]]))) };
});
metMotif("m-petales", "Cercles croisés", M_TL(60), { ep: M_EP(2, 20) }, k => {
  const { T } = k, r = T * 0.7071, l = (a, b) => `M${q2(a[0])} ${q2(a[1])}A${q2(r)} ${q2(r)} 0 0 1 ${q2(b[0])} ${q2(b[1])}A${q2(r)} ${q2(r)} 0 0 1 ${q2(a[0])} ${q2(a[1])}z`;
  const p = traceg(l([0, 0], [T, 0]) + l([0, T], [T, T]) + l([0, 0], [0, T]) + l([T, 0], [T, T]));
  return { w: T, h: T, s: k.B(rectg(0, 0, T, T)) + (k.x.trait ? k.tA(p, k.v("ep")) : k.A(p)) };
}, { trait: 1, b2: "Entre les pétales" });
metMotif("m-ronds", "Ronds dans les ronds", M_TL(70), { n: M_N("Ronds", 1, 10, 4), ep: M_EP(3, 30) }, k => {
  const { T } = k, n = Math.round(k.v("n")), e = k.v("ep"); let a = "", b = "";
  for (let i = 0; i < n; i++) { const r = (T / 2 - e / 2) * (1 - i / n), s = `<circle cx='${q2(T / 2)}' cy='${q2(T / 2)}' r='${q2(Math.max(r, 0.2))}'/>`; if (k.x.c2 && i % 2) b += s; else a += s; }
  return { w: T, h: T, s: k.tA(a, e) + (b ? k.tB(b, e) : "") };
});
metMotif("m-grec", "Frise grecque", M_TL(64), { ep: M_EP(4, 30) }, k => {
  const u = k.T / 8;
  return { w: k.T, h: k.T, s: k.tA(`<path transform='translate(${q2(u / 2)} ${q2(u)})' d='M${q2(-u)} ${q2(6 * u)}H${q2(9 * u)}M0 ${q2(6 * u)}V0H${q2(6 * u)}V${q2(4 * u)}H${q2(2 * u)}V${q2(2 * u)}H${q2(4 * u)}'/>`, k.v("ep")) };
}, { b: 0 });
metMotif("m-tirets", "Tirets", M_TL(40, "Longueur"), { gr: M_GR(55, "Trait", 95), ec: ["Écart", 2, 200, 1, 16, "px"], ep: M_EP(2, 40) }, k => {
  const { T } = k, E = Math.max(k.v("ec"), k.v("ep")), e = k.v("ep"), l = T * k.v("gr") / 100, z = (x, y) => rectg(x, y, l, e, k.x.ra ? e / 2 : 0), b = z(T / 2, E + (E - e) / 2) + z(-T / 2, E + (E - e) / 2);
  return { w: T, h: 2 * E, s: k.A(z(0, (E - e) / 2)) + (k.x.c2 ? k.B(b) : k.A(b)) };
}, { ra: 1 });
metMotif("m-iso", "Grille en triangles", M_TL(50), { ep: M_EP(1, 20) }, k => {
  const { T } = k, H = T * 1.7321;
  return { w: T, h: H, s: k.tA(traceg(`M${q2(-T)} ${q2(H / 4)}H${q2(2 * T)}M${q2(-T)} ${q2(H * 0.75)}H${q2(2 * T)}M${q2(-T * 0.5)} ${q2(-H * 0.75)}L${q2(T)} ${q2(H * 0.75)}L${q2(T * 1.5)} ${q2(H * 1.25)}M${q2(-T * 0.5)} ${q2(H * 0.25)}L${q2(T * 0.5)} ${q2(H * 1.25)}M${q2(T * 1.5)} ${q2(-H * 0.75)}L0 ${q2(H * 0.75)}L${q2(-T / 2)} ${q2(H * 1.25)}M${q2(T * 1.5)} ${q2(H * 0.25)}L${q2(T * 0.5)} ${q2(H * 1.25)}`), k.v("ep")) };
}, { b: 0 });
metMotif("m-filet", "Filet", M_TL(36, "Maille"), { ep: M_EP(1.5, 20), nd: ["Nœuds", 0, 40, 0.5, 5, "px"] }, k => {
  const { T } = k, m = T / 2, n = k.v("nd") / 2, c = `<circle cx='${q2(m)}' cy='${q2(m)}' r='${q2(n)}'/>` + [[0, 0], [T, 0], [0, T], [T, T]].map(p => `<circle cx='${q2(p[0])}' cy='${q2(p[1])}' r='${q2(n)}'/>`).join("");
  return { w: T, h: T, s: k.tA(traceg(`M${q2(-m)} ${q2(-m)}L${q2(T + m)} ${q2(T + m)}M${q2(T + m)} ${q2(-m)}L${q2(-m)} ${q2(T + m)}`), k.v("ep")) + (n ? k.x.c2 ? k.B(c) : k.A(c) : "") };
}, { b2: "Nœuds" });
metMotif("m-fanions", "Fanions", M_TL(44, "Largeur"), { ht: ["Hauteur", 40, 250, 5, 120, "%"], ec: ["Écart", 0, 300, 1, 24, "px"], ep: M_EP(1.5, 10) }, k => {
  const { T } = k, H = T * k.v("ht") / 100, P = 4 * T, cr = T * 0.45, y = x => 2 + cr * (1 - Math.pow(x / (P / 2) - 1, 2)), e = k.v("ep"); let a = "", b = "";
  for (let i = 0; i < 4; i++) { const x0 = i * T + T * 0.06, x1 = (i + 1) * T - T * 0.06, d = polyg([[x0, y(x0)], [x1, y(x1)], [(x0 + x1) / 2, (y(x0) + y(x1)) / 2 + H]]); if (i % 2) b += d; else a += d; }
  return { w: P, h: H + cr + 2 + k.v("ec"), s: k.A(traceg(a)) + (k.x.c2 ? k.B(traceg(b)) : k.A(traceg(b), 0.6)) + k.tA(traceg(`M0 2Q${q2(P / 2)} ${q2(2 + 2 * cr)} ${q2(P)} 2`), e) };
});
metMotif("m-semis", "Semis", M_TL(44, "Écart"), { gr: M_GR(35, "Grosseur", 200), ar: ["Tourner chacune", -180, 180, 1, 0, "°"], al: ["Désordre", 0, 100, 1, 0, "%"], ta: ["Tailles variées", 0, 100, 1, 0, "%"], ep: M_EP(2, 20) }, k => {
  const { T, x, r } = k, hasard = k.v("al") > 0 || k.v("ta") > 0 || !!x.rt || x.fo === "eclat", N = hasard ? 6 : 2, P = N * T, R = T * k.v("gr") / 200, cols = [x.c || M_DEF, x.c2, x.c3].filter(Boolean), sac = []; let s = "", i = 0;
  const S = cols.map(() => "");
  for (let j = 0; j < N; j++) for (let m = 0; m < N; m++, i++) {
    const al = k.v("al") / 100 * T * 0.6, X = ((m + 0.5 + (x.dec && j % 2 ? 0.5 : 0)) * T + (r() - 0.5) * 2 * al + P) % P, Y = ((j + 0.5) * T + (r() - 0.5) * 2 * al + P) % P, q = R * (1 - k.v("ta") / 100 * 0.8 * r()), a = k.v("ar") + (x.rt ? r() * 360 : 0);
    if (!sac.length) { cols.forEach((z, n) => sac.push(n)); if (hasard) sac.sort(() => r() - 0.5); }
    const n = hasard ? sac.shift() : (m + j) % cols.length, d = x.fo === "symbole" ? symboleSemis(x.sy, x, cols[n]) : traceg(formeSemis(x, r)), b = q * (x.fo === "carre" ? 1.15 : 1.05) + (x.trait ? k.v("ep") : 0);
    for (const u of [-P, 0, P]) for (const w of [-P, 0, P]) if (X + u > -b && X + u < P + b && Y + w > -b && Y + w < P + b)
      S[n] += `<g transform='translate(${q2(X + u)} ${q2(Y + w)})${a ? ` rotate(${q2(a)})` : ""} scale(${n3(Math.max(q, 0.01))})'>${x.trait && x.fo !== "symbole" ? d.replace("/>", ` stroke-width='${n3(k.v("ep") / Math.max(q, 0.01))}'/>`) : d}</g>`;
  }
  cols.forEach((c, n) => { s += x.fo === "symbole" ? S[n] : x.trait ? `<g fill='none' stroke-linejoin='round' ${encreDe(c, "stroke")}>${S[n]}</g>` : `<g ${encreDe(c, "fill")}>${S[n]}</g>`; });
  return { w: P, h: P, s };
}, { trait: 1, g: 1, c3: 1, dec: 1 });
metMotif("m-truchet", "Labyrinthe", M_TL(36, "Case"), { ep: M_EP(4, 60), n2: ["Mélange", 0, 100, 1, 50, "%"] }, k => {
  const { T, x, r } = k, N = 8, P = N * T, m = T / 2; let a = "", b = "";
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) {
    const z = k.grille(i, j, N) < k.v("n2") / 100, X = i * T, Y = j * T, p = (u, w) => `${q2(X + u)} ${q2(Y + w)}`, A = `A${q2(m)} ${q2(m)} 0 0 `;
    if (x.des === "tri") { const c = [[0, 0], [T, 0], [T, T], [0, T]], g = Math.floor(k.grille(i, j, N) * 4), L = [c[g], c[(g + 1) % 4], c[(g + 2) % 4]], M = [c[g], c[(g + 2) % 4], c[(g + 3) % 4]]; a += polyg(L.map(q => [X + q[0], Y + q[1]])); b += polyg(M.map(q => [X + q[0], Y + q[1]])); }
    else if (x.des === "diag") a += z ? `M${p(0, 0)}L${p(T, T)}` : `M${p(T, 0)}L${p(0, T)}`;
    else a += z ? `M${p(m, 0)}${A}1 ${p(0, m)}M${p(T, m)}${A}0 ${p(m, T)}` : `M${p(m, 0)}${A}0 ${p(T, m)}M${p(0, m)}${A}1 ${p(m, T)}`;
  }
  return { w: P, h: P, s: x.des === "tri" ? k.B(traceg(b)) + k.A(traceg(a)) : k.tA(traceg(a), k.v("ep"), 1, x.des === "diag" ? " stroke-linecap='round'" : "") };
}, { g: 1, b: 0, des: [["", "Courbes"], ["diag", "Traits droits"], ["tri", "Triangles"]] });
metMotif("m-pli", "Papier plié", M_TL(90, "Pli"), { al: ["Désordre", 0, 100, 1, 45, "%"], rel: ["Relief", 5, 100, 1, 45, "%"] }, k => {
  const { T, r } = k, N = 4, P = N * T, al = k.v("al") / 100 * 0.42, S = []; for (let i = 0; i < N * N; i++) S.push([(r() - 0.5) * 2 * al, (r() - 0.5) * 2 * al, r() * 2 - 1]);
  const p = (i, j) => { const s = S[((j + N) % N) * N + (i + N) % N]; return [(i + s[0]) * T, (j + s[1]) * T, s[2]]; }, cl = [], so = [];
  const face = (a, b, c) => { const u = [b[0] - a[0], b[1] - a[1], (b[2] - a[2]) * T * 0.6], w = [c[0] - a[0], c[1] - a[1], (c[2] - a[2]) * T * 0.6], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) || 1, q = (n[0] * -0.55 + n[1] * -0.65 + n[2] * 0.52) / l * (n[2] < 0 ? -1 : 1) - 0.45, f = q2(Math.min(0.95, Math.abs(q) * k.v("rel") / 55)); if (f > 0.01) (q > 0 ? cl : so).push(`<path d='${polyg([a, b, c])}' opacity='${f}'/>`); };
  for (let j = -1; j <= N; j++) for (let i = -1; i <= N; i++) { const a = p(i, j), b = p(i + 1, j), c = p(i + 1, j + 1), d = p(i, j + 1); if ((i + j) & 1) { face(a, b, c); face(a, c, d); } else { face(a, b, d); face(b, c, d); } }
  return { w: P, h: P, s: `<g ${encreDe(k.x.c || "#000000", "fill")}>${so.join("")}</g><g ${encreDe(k.x.c2 || "#ffffff", "fill")}>${cl.join("")}</g>` };
}, { g: 1, b1: "Ombres", b2: "Lumières", noir: 1 });
metMotif("m-miura", "Pliage régulier", M_TL(60, "Largeur"), { ht: ["Hauteur", 20, 250, 5, 90, "%"], pc: ["Pente", -60, 60, 1, 25, "%"], rel: ["Relief", 5, 100, 1, 50, "%"] }, k => {
  const { T } = k, H = T * k.v("ht") / 100, p = T * k.v("pc") / 100, rel = k.v("rel") / 100, F = [[0.75, 0.15], [0.35, 0.5]], z = (i, j) => { const y = m => (j + m) * H + (i % 2 ? p : 0), y2 = m => (j + m) * H + (i % 2 ? 0 : p); return polyg([[i * T, y(0)], [(i + 1) * T, y2(0)], [(i + 1) * T, y2(1)], [i * T, y(1)]]); }; let so = "", cl = "";
  for (let j = -2; j < 4; j++) for (let i = 0; i < 2; i++) { const f = F[((j % 2) + 2) % 2][i], d = z(i, j); if (f > 0.4) so += `<path d='${d}' opacity='${q2(f * rel)}'/>`; else cl += `<path d='${d}' opacity='${q2((0.5 - f) * rel)}'/>`; }
  return { w: 2 * T, h: 2 * H, s: `<g ${encreDe(k.x.c || "#000000", "fill")}>${so}</g><g ${encreDe(k.x.c2 || "#ffffff", "fill")}>${cl}</g>` };
}, { b1: "Ombres", b2: "Lumières", noir: 1 });
metMotif("m-soleil", "Soleil", null, { n: M_N("Rayons", 2, 60, 12), gr: M_GR(50, "Rayon", 95), tw: ["Torsion", -100, 100, 1, 0, "%"], x: ["Centre ↔", -50, 150, 1, 50, "%"], y: ["Centre ↕", -50, 150, 1, 50, "%"] }, k => {
  const n = Math.round(k.v("n")), p = 2 * Math.PI / n, g = k.v("gr") / 100, tw = k.v("tw") / 100 * 2.4, L = 5000, pas = tw ? Array.from({ length: 37 }, (z, i) => 250 * (Math.pow(1 + L / 250, i / 36) - 1)) : [0, L];      // tordus, les rayons tournent à mesure qu'ils s'éloignent
  const pt = (q, z) => { const o = z - Math.PI / 2 + tw * Math.log(1 + q / 250); return [Math.cos(o) * q, Math.sin(o) * q]; }, rayon = (id, l, o) => `<path id='${id}' d='${polyg(pas.map(q => pt(q, o)).concat(pas.slice(1).reverse().map(q => pt(q, o + l))))}'/>`;
  const tous = (id, l, o) => rayon(id, l, o) + Array.from({ length: n - 1 }, (z, i) => `<use href='#${id}' transform='rotate(${n3((i + 1) * 360 / n)})'/>`).join("");
  return { plein: (k.x.c2 ? k.B(tous("v", p * (1 - g), p * g / 2)) : "") + k.A(tous("u", p * g, -p * g / 2)) };
});
metMotif("m-cible", "Cible", M_TL(50, "Écart"), { gr: M_GR(50, "Anneau", 95), x: ["Centre ↔", -50, 150, 1, 50, "%"], y: ["Centre ↕", -50, 150, 1, 50, "%"] }, k => {
  const { T } = k, l = T * k.v("gr") / 100, N = Math.ceil(3200 / T), c = (r, e) => `<circle r='${q2(r)}' stroke-width='${q2(e)}'/>`; let a = `<circle r='${q2(l / 4)}' stroke-width='${q2(l / 2)}'/>`, b = "";
  for (let i = 1; i < Math.min(N, 160); i++) { a += c(i * T, l); if (k.x.c2) b += c((i - 0.5) * T, T - l); }
  return { plein: (b ? `<g fill='none' ${encreDe(k.x.c2, "stroke")}>${b}</g>` : "") + `<g fill='none' ${encreDe(k.x.c || M_DEF, "stroke")}>${a}</g>` };
});
metMotif("m-spirale", "Spirale", M_TL(50, "Écart"), { gr: M_GR(50, "Trait", 95), x: ["Centre ↔", -50, 150, 1, 50, "%"], y: ["Centre ↕", -50, 150, 1, 50, "%"] }, k => {
  const { T } = k, N = Math.min(Math.ceil(6400 / T), 320); let d = "M0 0", x = 0;
  for (let i = 1; i <= N; i++) { const r = i * T / 2; x += (i % 2 ? 1 : -1) * 2 * r; d += `A${q2(r)} ${q2(r)} 0 0 1 ${q2(x)} 0`; }
  return { plein: k.tA(traceg(d), T * k.v("gr") / 100) };
}, { b: 0 });

/* ---------- ce qui vaut pour tous : la force, l'inclinaison, l'étirement, le décalage ---------- */
const M_DEF = "var(--mep-c3,#9781ff)";      // la couleur d'un motif qui n'en a pas encore
const M_FORCE = ["Force", 0, 100, 1, 100, "%"], M_INCL = ["Inclinaison", -180, 180, 1, 0, "°"], M_ETIRE = ["Étirement", 20, 400, 5, 100, "%"], M_DX = ["Décalage ↔", -300, 300, 1, 0, "px"], M_DY = ["Décalage ↕", -300, 300, 1, 0, "px"];
Object.keys(MOTIFS).forEach(t => {
  const m = MOTIFS[t], o = { f: M_FORCE }; if (m.r.tl) o.tl = m.r.tl; else delete m.r.tl;
  m.plein = !!m.r.x; Object.assign(o, m.r, { a: M_INCL }, m.plein ? {} : { h: M_ETIRE, dx: M_DX, dy: M_DY }); if (t === "m-briques") o.tr = ["Trait", 0.5, 20, 0.5, 1.5, "px"];
  TEXTURES[t] = [m.n, "normal", o];
});
const estMotif = x => !!x && !!MOTIFS[x.t];
const svgMotif = s => `url("data:image/svg+xml,${s.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E").replace(/"/g, "'")}")`;
function dessinMotif(x, n) {          // → ce que rend d(k), avec ses couleurs
  const m = MOTIFS[x.t], graine = 1 + ((+x.g || 0) + (n || 0) * 37) % 997, c1 = x.c || (m.noir ? "#000000" : M_DEF), r = hasardDe(graine);
  const peint = (c, s, o) => c && s ? `<g ${encreDe(c, "fill")}${o != null && o < 1 ? ` opacity='${q2(o)}'` : ""}>${s}</g>` : "", trace = (c, s, e, o, plus) => c && s ? `<g fill='none' ${encreDe(c, "stroke")} stroke-width='${q2(e)}'${o != null && o < 1 ? ` opacity='${q2(o)}'` : ""}${plus || ""}>${s}</g>` : "";
  const k = { x, T: m.r.tl ? valTex(x, "tl") : 0, v: z => TEXTURES[x.t][2][z] ? valTex(x, z) : 0, r, A: (s, o) => peint(c1, s, o), B: (s, o) => peint(x.c2, s, o), C: (s, o) => peint(x.c3, s, o), tA: (s, e, o, p) => trace(c1, s, e, o, p), tB: (s, e, o, p) => trace(x.c2, s, e, o, p),
    grille: (i, j, N) => hasardDe(graine * 131 + ((i + N) % N) * 17 + ((j + N) % N) * 1009 + 7)() };
  return m.d(k);
}
/* ech : une réduction, pour une vignette. Le carreau se répète dans un dessin à la taille du fond, tourné s'il est incliné. */
function coucheMotif(x, n, ech) {
  const v = k => valTex(x, k), D = dessinMotif(x, n), e = ech || 1, f = q2(v("f") / 100), a = v("a"), plein = s => `<svg xmlns='http://www.w3.org/2000/svg' width='100%' height='100%'>${x.cf ? `<rect width='100%' height='100%' ${encreDe(x.cf, "fill")}/>` : ""}${s}</svg>`, op = f < 1 ? ` opacity='${f}'` : "";
  if (D.plein != null) return { i: svgMotif(plein(`<svg x='${v("x")}%' y='${v("y")}%' overflow='visible'><g${op}${a || e !== 1 ? ` transform='${a ? `rotate(${a})` : ""}${e !== 1 ? ` scale(${n3(e)})` : ""}'` : ""}>${D.plein}</g></svg>`)), s: "100% 100%", p: "0 0", r: "no-repeat" };
  const h = v("h") / 100, dx = v("dx") * e, dy = v("dy") * e;
  // (une image répétée en carreaux laisserait, dans Safari, un trait d'un pixel entre deux carreaux dès que la page est réduite, comme dans l'appli : c'est le
  //  dessin qui se répète, dans une image à la taille de l'objet. Droit, son carreau garde un nombre entier de pixels, et reste net.)
  const W = Math.max(1, Math.round(D.w * e)), H = Math.max(1, Math.round(D.h * e * h)), t = a ? `translate(${q2(dx)} ${q2(dy)}) rotate(${a}) scale(${n5(e)} ${n5(e * h)})` : (dx || dy ? `translate(${q2(dx)} ${q2(dy)})` : "") + (W !== q2(D.w) || H !== q2(D.h) ? `scale(${n5(W / D.w)} ${n5(H / D.h)})` : "");
  const c = { i: svgMotif(plein(`<pattern id='m' patternUnits='userSpaceOnUse' width='${q2(D.w)}' height='${q2(D.h)}'${t ? ` patternTransform='${t}'` : ""}>${D.s}</pattern><rect width='100%' height='100%' fill='url(#m)'${op}/>`)), s: "100% 100%", p: "0 0", r: "no-repeat" };
  if (a) return c;
  if (D.marge && x.c2) { const t = `color-mix(in srgb,${propreCss(x.c2)} ${Math.round(f * 100)}%,transparent)`; return [{ i: `linear-gradient(${t},${t})`, s: `${q2(Math.max(1, 1.5 * e))}px 100%`, p: `${q2(D.marge * e)}px 0`, r: "no-repeat" }, c]; }      // la ligne rouge d'un cahier, une seule fois
  return c;
}

/* ---------- des textures par-dessus le contenu ----------
   c.texd : les textures et les motifs de l'objet passent devant ce qu'il contient (une photo, une vidéo de fond…), sur un calque à eux qui laisse passer la souris.
   Un ajout, une section ajoutée : le calque libre. Un élément du site : celui que le gabarit ne dessine pas (c.texq = "b" : son ::before), et sa place devient
   « relative » s'il n'en a pas (c.texpos). Le mélange de la plus haute vaut pour tout le calque. Le choix, dans le volet : plus-fonds.js. */
const texturesDessus = c => !!(c && c.texd && !c.bgtexte);
function calqueTextures(s, c) {       // → { css, pris (1 : ::after, 2 : ::before) }, ou rien
  if (!texturesDessus(c)) return null; const l = couchesTextures(c, true); if (!l.length) return null;
  const aNous = estAjout(s) || estSection(s), q = aNous ? (c.fxo === "fond" && c.fxq !== "a" ? "::after" : "::before") : c.texq === "b" ? "::before" : "::after", m = l[0].m || "normal";
  return { pris: q === "::after" ? 1 : 2, css: (!aNous && (c.texpos || m !== "normal") ? `${s}{${c.texpos ? "position:relative" + I : ""}${m !== "normal" ? "isolation:isolate" + I : ""}}` : "")
    + `:is(${s})${q}{content:""!important;display:block!important;position:absolute!important;inset:0!important;width:auto!important;height:auto!important;margin:0!important;transform:none!important;opacity:1!important;z-index:${estAjout(s) ? 2147482980 : 3}!important;pointer-events:none!important;border:0!important;border-radius:inherit!important;background:${l.map(k => `${k.i} ${k.p}/${k.s} ${k.r} ${k.a}`).join(",")}!important;background-blend-mode:${l.map((k, i) => i ? k.m || "normal" : "normal").join(",")}!important;mix-blend-mode:${m}!important}` };
}
