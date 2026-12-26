/* Origami Atelier : le dessin des dégradés poussés (le réglage se fait dans degrades.js ; degrade, dans moteur.js, dessine les simples et passe ici pour les autres).
   degradeImages(d) rend la liste des images de fond, de la plus en avant à la plus en arrière. Un dégradé simple (en ligne, en rond, en éventail, sans
   aucun des réglages plus bas) reste à degrade. Les autres réglages d'un dégradé d :
   - n : répétitions ; mi : aller-retour ; tr : "net" (des bandes) ou "doux" (passages adoucis) ; g : le grain, en % ;
   - e : la taille d'un cercle, en % ; o : [largeur, hauteur, angle], un ovale, en % de l'objet ;
   - t "lib" : pts = [{ x, y, c, w, h, r, f }] (la place, la couleur, la demi-largeur, la demi-hauteur, l'angle, la netteté du bord), le dernier devant, sur la couleur b ;
   - def : les déformations. p : [[x, y, vers x, vers y, rayon], …] tirés à la souris ; o : { f, n, a, d } des ondes ; t : { f, r, x, y } un tourbillon ; l : { f, n, g } liquide ;
   - r : les proportions de l'objet (largeur / hauteur) au moment du réglage, pour que les angles et les ronds restent justes.
   Tant que le CSS sait le dire, c'est du CSS : les couleurs liées au thème restent vivantes. Ce qu'il ne sait pas dire (une déformation, un ovale penché) est
   peint ici, point par point, dans une petite image que le navigateur étire : un dégradé n'a pas de détail fin, il n'y perd rien. */
"use strict";
const degPenche = (w, h, r) => !!(r % 180) && Math.abs(w - h) > 0.01;
const degDeforme = d => { const f = d.def; return !!f && !!((f.p && f.p.length) || (f.o && f.o.f) || (f.t && f.t.f) || (f.l && f.l.f)); };
const degPeint = d => degDeforme(d) || (d.t === "rad" && d.o && degPenche(d.o[0], d.o[1], d.o[2])) || (d.t === "lib" && (d.pts || []).some(p => degPenche(p.w, p.h, p.r)));      // le CSS ne suffit plus
const degPousse = d => !!(d.t === "lib" || d.n > 1 || d.mi || d.tr || d.g || (d.t === "rad" && (d.o || (d.e && d.e !== 100))) || degDeforme(d));
const degLisse = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k);
/* les couleurs et leurs places, une fois les bandes, l'adoucissement, la taille et les répétitions comptés : { l : [[couleur, place]…], tour : la longueur d'une répétition, ou 0 }.
   mele(a, b, k) rend la couleur entre deux autres : un texte pour le CSS, des nombres pour l'image. */
function suiteDeg(d, mele, bord) {     // bord : dans une image, un passage net garde un bord fin, sans quoi il ferait des marches
  let l = arretsDeg(d).map(x => [x[0], +x[1] || 0]);
  for (let n = 1; n < l.length; n++) l[n][1] = Math.max(l[n][1], l[n - 1][1]);
  if (d.tr === "net") l = l.flatMap((x, n) => [[x[0], n ? (l[n - 1][1] + x[1]) / 2 : Math.min(0, x[1])], [x[0], n < l.length - 1 ? (x[1] + l[n + 1][1]) / 2 : Math.max(100, x[1])]]);
  else if (d.tr === "doux") l = l.flatMap((x, n) => n ? [0.15, 0.3, 0.5, 0.7, 0.85].map(k => [mele(l[n - 1][0], x[0], degLisse(k)), l[n - 1][1] + (x[1] - l[n - 1][1]) * k]).concat([x]) : [x]);
  const fois = Math.max(1, d.n || 1); let tour = 0;
  if (d.tr === "net" && bord) for (let n = 1; n < l.length - 1; n += 2) { const m = Math.min(bord * fois * (d.mi ? 2 : 1), (l[n][1] - l[n - 1][1]) / 3, (l[n + 2][1] - l[n + 1][1]) / 3); l[n][1] -= m; l[n + 1][1] += m; }
  if (fois > 1 || d.mi) {
    tour = 100 / fois; const k = tour / 100 / (d.mi ? 2 : 1);
    l = [[l[0][0], 0]].concat(l, [[l[l.length - 1][0], 100]]).map(x => [x[0], Math.max(0, Math.min(100, x[1])) * k]);
    if (d.mi) l = l.concat(l.map(x => [x[0], tour - x[1]]).reverse());
  }
  const e = d.t === "rad" && !d.o && d.e ? d.e / 100 : 1;
  return { l: l.map(x => [x[0], x[1] * e]), tour: tour * e };
}
function degradeImages(d, points) {   // points : le nombre de points de l'image, quand il en faut une
  const r = v => Math.round(v * 100) / 100, x = d.x == null ? 50 : d.x, y = d.y == null ? 50 : d.y;
  if (!degPousse(d)) return [degrade(d)];
  const im = d.g > 0 ? [grainDeg(d.g)] : [];
  if (degPeint(d)) return im.concat(`url("${peintDeg(d, points)}")`);
  if (d.t === "lib") {
    const voile = (c, k) => k >= 1 ? c : k <= 0 ? "transparent" : `color-mix(in srgb,${c} ${r(k * 100)}%,transparent)`;
    (d.pts || []).slice().reverse().forEach(p => {
      const f = Math.min(0.99, (p.f || 0) / 100);
      im.push(`radial-gradient(${r(p.w)}% ${r(p.h)}% at ${r(p.x)}% ${r(p.y)}%,${[0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map(k => `${voile(p.c, 1 - degLisse(k))} ${r((f + (1 - f) * k) * 100)}%`).join(",")})`);
    });
    if (d.b) im.push(`linear-gradient(${d.b},${d.b})`);
    return im.length ? im : ["none"];
  }
  const s = suiteDeg(d, (a, b, k) => `color-mix(in srgb,${b} ${r(k * 100)}%,${a})`), l = s.l.map(q => `${q[0]} ${r(q[1])}%`).join(","), rep = d.n > 1 ? "repeating-" : "";
  return im.concat(d.t === "rad" ? `${rep}radial-gradient(${d.o ? `${r(d.o[0])}% ${r(d.o[1])}%` : "circle"} at ${x}% ${y}%,${l})` : d.t === "con" ? `${rep}conic-gradient(from ${d.a || 0}deg at ${x}% ${y}%,${l})` : `${rep}linear-gradient(${d.a == null ? 180 : d.a}deg,${l})`);
}
/* le grain : un bruit noir et blanc, plus ou moins présent, à la taille des points de l'écran */
function grainDeg(g) {
  const k = Math.min(100, g) / 100;
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><filter id="g" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2"/><feColorMatrix values="9 0 0 0 -4 9 0 0 0 -4 9 0 0 0 -4 0 ${Math.round(k * 130) / 100} 0 0 ${-Math.round(k * 35) / 100}"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg>`).replace(/'/g, "%27")}")`;
}
/* ---------- l'image ---------- */
const degBruit = (x, y, g) => {        // un bruit lisse, entre -1 et 1, toujours le même pour un même dessin (g)
  const h = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(g, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 2147483647.5 - 1; };
  const i = Math.floor(x), j = Math.floor(y), u = degLisse(x - i), v = degLisse(y - j), a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
  return a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v;
};
/* d'où vient la couleur d'un point : la déformation, prise à l'envers. Les longueurs sont comptées dans un objet d'aire 1 (S de large, 1/S de haut) */
function degSource(f, S) {
  const pas = [], rad = Math.PI / 180, px = v => v / 100 * S, py = v => v / 100 / S;
  (f.p || []).slice().reverse().forEach(q => {
    const x1 = px(q[2]), y1 = py(q[3]), dx = x1 - px(q[0]), dy = y1 - py(q[1]), R = Math.max(0.02, (q[4] || 35) / 100, Math.hypot(dx, dy) * 1.6);      // plus large que le geste : la matière s'étire sans se replier
    pas.push(p => { const k = ((p[0] - x1) ** 2 + (p[1] - y1) ** 2) / (R * R); if (k < 1) { const w = (1 - k) * (1 - k); p[0] -= dx * w; p[1] -= dy * w; } });
  });
  if (f.t && f.t.f) { const X = px(f.t.x == null ? 50 : f.t.x), Y = py(f.t.y == null ? 50 : f.t.y), R = Math.max(0.02, (f.t.r || 60) / 100); pas.push(p => { const x = p[0] - X, y = p[1] - Y, k = Math.hypot(x, y) / R; if (k < 1) { const a = -f.t.f * rad * (1 - k) * (1 - k), c = Math.cos(a), s = Math.sin(a); p[0] = X + x * c - y * s; p[1] = Y + x * s + y * c; } }); }
  if (f.o && f.o.f) { const a = (f.o.a || 0) * rad, c = Math.cos(a), s = Math.sin(a), n = (f.o.n || 3) * 2 * Math.PI, dec = (f.o.d || 0) / 100 * 2 * Math.PI, F = f.o.f / 100; pas.push(p => { const o = Math.sin((p[0] * c + p[1] * s) * n + dec) * F; p[0] -= s * o; p[1] += c * o; }); }
  if (f.l && f.l.f) { const F = f.l.f / 100, n = f.l.n || 2, g = f.l.g || 1, b = (x, y, k) => degBruit(x * n, y * n, g + k) + degBruit(x * n * 2.1, y * n * 2.1, g + k + 7) * 0.4; pas.push(p => { const x = p[0] + 20, y = p[1] + 20, u = b(x, y, 0), v = b(x, y, 3); p[0] += F * b(x + u * 0.35, y + v * 0.35, 11); p[1] += F * b(x + v * 0.35, y - u * 0.35, 17); }); }
  return p => { for (const q of pas) q(p); };
}
const degImages = new Map();          // les dernières images peintes : la page se retraduit à chaque geste, l'image d'un autre objet n'est pas à refaire
function peintDeg(d, points) {
  const rgba = v => { const h = hexCouleur(v) || "#000000", a = alphaCouleur(v), o = (a === "" ? 100 : a) / 100; return [1, 3, 5].map(n => parseInt(h.slice(n, n + 2), 16) * o).concat(o); };      // multipliées par leur opacité, comme le navigateur mêle ses couleurs
  const lib = d.t === "lib", mele = (a, b, k) => a.map((v, n) => v + (b[n] - v) * k), s = lib ? null : suiteDeg(Object.assign({}, d, { s: arretsDeg(d).map(x => [rgba(x[0]), x[1]]) }), mele, 0.18);
  const pts = lib ? (d.pts || []).map(p => ({ p, c: rgba(p.c) })) : [], fond = lib && d.b ? rgba(d.b) : [0, 0, 0, 0], fin = d.tr === "net" || (lib && d.pts.some(p => p.f > 70)), N = points || (fin ? 100000 : d.n > 3 ? 50000 : 18000), ratio = Math.max(0.05, Math.min(20, d.r || 1.6));
  const cle = JSON.stringify([N, ratio, d.t, d.a, d.x, d.y, d.o, d.def, d.n > 1, s, pts, fond]); if (degImages.has(cle)) { const v = degImages.get(cle); degImages.delete(cle); degImages.set(cle, v); return v; }
  const W = Math.round(Math.max(24, Math.min(900, Math.sqrt(N * ratio)))), H = Math.round(Math.max(24, Math.min(900, N / W))), S = Math.sqrt(ratio), rad = Math.PI / 180;
  const X0 = (d.x == null ? 50 : d.x) / 100 * S, Y0 = (d.y == null ? 50 : d.y) / 100 / S, a = (d.a == null ? (d.t === "con" ? 0 : 180) : d.a) * rad, sa = Math.sin(a), ca = Math.cos(a);
  const ovale = (x, y, w, h, r) => { const c = Math.cos((r || 0) * rad), q = Math.sin((r || 0) * rad), A = Math.max(0.001, w / 100 * S), B = Math.max(0.001, h / 100 / S); return (X, Y) => { const dx = X - x, dy = Y - y; return Math.hypot((dx * c + dy * q) / A, (dy * c - dx * q) / B); }; };
  let place = null;
  if (d.t === "rad") { if (d.o) { const f = ovale(X0, Y0, d.o[0], d.o[1], d.o[2]); place = (x, y) => f(x, y) * 100; } else { const R = Math.hypot(Math.max(X0, S - X0), Math.max(Y0, 1 / S - Y0)); place = (x, y) => Math.hypot(x - X0, y - Y0) / R * 100; } }
  else if (d.t === "con") place = (x, y) => { const t = (Math.atan2(x - X0, Y0 - y) - a) / (2 * Math.PI); return (t - Math.floor(t)) * 100; };
  else if (!lib) { const L = Math.abs(S * sa) + Math.abs(ca / S); place = (x, y) => (((x - S / 2) * sa - (y - 0.5 / S) * ca) / L + 0.5) * 100; }
  const l = s && s.l, tour = s && d.n > 1 ? s.tour : 0, out = [0, 0, 0, 0];
  pts.forEach(q => { q.k = ovale(q.p.x / 100 * S, q.p.y / 100 / S, q.p.w, q.p.h, q.p.r); q.f = Math.min(0.99, (q.p.f || 0) / 100); });
  const source = degDeforme(d) ? degSource(d.def, S) : null, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const cx = cv.getContext("2d"), I = cx.createImageData(W, H), P = I.data, p = [0, 0];
  for (let j = 0, o = 0; j < H; j++) for (let i = 0; i < W; i++, o += 4) {
    p[0] = (i + 0.5) / W * S; p[1] = (j + 0.5) / H / S; if (source) source(p);
    if (lib) {
      out[0] = fond[0]; out[1] = fond[1]; out[2] = fond[2]; out[3] = fond[3];
      for (const q of pts) { const k = q.k(p[0], p[1]); if (k >= 1) continue; const v = 1 - degLisse((k - q.f) / (1 - q.f)), reste = 1 - q.c[3] * v; for (let n = 0; n < 4; n++) out[n] = q.c[n] * v + out[n] * reste; }
    } else {
      let t = place(p[0], p[1]); if (tour) t -= Math.floor(t / tour) * tour;
      let n = 0; while (n < l.length && l[n][1] <= t) n++;
      const A = l[Math.max(0, n - 1)], B = l[Math.min(n, l.length - 1)], k = B[1] > A[1] && n ? (t - A[1]) / (B[1] - A[1]) : 0;
      for (let m = 0; m < 4; m++) out[m] = A[0][m] + (B[0][m] - A[0][m]) * k;
    }
    if (out[3] > 0) { P[o] = out[0] / out[3]; P[o + 1] = out[1] / out[3]; P[o + 2] = out[2] / out[3]; P[o + 3] = out[3] * 255; }
  }
  cx.putImageData(I, 0, 0); const v = cv.toDataURL("image/png");
  degImages.set(cle, v); if (degImages.size > 60) degImages.delete(degImages.keys().next().value);
  return v;
}
