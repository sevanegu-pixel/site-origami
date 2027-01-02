/* Origami Atelier : les masques des studios photo et vidéo, peints au pinceau ou trouvés d'après la couleur et la lumière.
   Un trait : { p: ses points (en texte, six signes par point : voir code et points), r: son rayon (en parts du grand côté de l'image), d: douceur du bord (0 à 100), f: force (0 à 100), e: 1 s'il efface, c: 1 s'il ne déborde pas des contours }.
   Les points sont notés sur l'image d'origine : un trait reste sur ce qu'il couvre quand on recadre, et vaut pour toutes les tailles.
   StudioMasque.donne(m, img, traits) → une surface, en parts de l'image : rouge, ce que les traits ajoutent ; vert, ce qu'ils laissent de la zone d'avant (zone finale = zone × vert + rouge).
     Le dernier trait peut s'allonger : seul ce qui est neuf se dessine.
   StudioMasque.trace(m, vers, trait, rect, o) dessine un trait dans une surface qui couvre rect ([x, y, l, h], en points de l'image). */
"use strict";
const StudioMasque = (() => {
  const ABC = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_", RANG = new Uint8Array(128), COTE = 1600, N = 131072; for (let i = 0; i < 64; i++) RANG[ABC.charCodeAt(i)] = i;
  const trois = v => { const n = Math.max(0, Math.min(2 * N - 1, Math.round((v + .5) * N))); return ABC[n >> 12] + ABC[n >> 6 & 63] + ABC[n & 63]; };
  const code = (x, y) => trois(x) + trois(y);      // de -0,5 à 1,5 : un trait peut sortir un peu de l'image
  function points(p, de) {            // les points, à partir du rang « de » : [x, y, x, y…] en parts de l'image
    const n = Math.floor(p.length / 6), l = new Float32Array(Math.max(0, n - (de || 0)) * 2); let j = 0;
    for (let i = de || 0; i < n; i++) for (let k = 0; k < 2; k++) { const o = i * 6 + k * 3; l[j++] = (RANG[p.charCodeAt(o)] * 4096 + RANG[p.charCodeAt(o + 1)] * 64 + RANG[p.charCodeAt(o + 2)]) / N - .5; } return l;
  }
  function etendue(t, L, H) {         // la boîte d'un trait, en points de l'image : [x0, y0, x1, y1]
    const q = points(t.p), r = t.r * Math.max(L, H), b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < q.length; i += 2) { const x = q[i] * L, y = q[i + 1] * H; b[0] = Math.min(b[0], x - r); b[1] = Math.min(b[1], y - r); b[2] = Math.max(b[2], x + r); b[3] = Math.max(b[3], y + r); } return b;
  }

  /* un trait : des bâtons à bouts ronds, d'un point au suivant ; là où ils se croisent, le plus fort reste */
  const SOMMET = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  uniform sampler2D Pt; uniform float r, bord; uniform vec4 rect; uniform int larg; flat out vec4 ab; out vec2 p, uv;
  void main(){ ab = texelFetch(Pt, ivec2(gl_InstanceID % larg, gl_InstanceID / larg), 0); int i = gl_VertexID; vec2 c = vec2(i == 1 || i == 2 || i == 4, i == 2 || i == 4 || i == 5), a = min(ab.xy, ab.zw) - r - bord, b = max(ab.xy, ab.zw) + r + bord; p = mix(a, b, c); uv = (p - rect.xy) / rect.zw; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
  const TRAIT = `flat in vec4 ab; in vec2 p; uniform float r, d, bord, tol; uniform vec2 dimi; uniform sampler2D I; uniform float lod;
  void main(){ vec2 a = ab.xy, v = ab.zw - a, c = a + v * clamp(dot(p - a, v) / max(dot(v, v), 1e-6), 0., 1.); float e = length(p - c), k = d < .01 ? clamp((r - e) / bord + .5, 0., 1.) : 1. - smoothstep(min(r * (1. - d), r - bord), r + bord * .5, e);
    if (tol > 0. && k > 0.) { vec3 x = versLab(versLin(textureLod(I, c / dimi, lod + 1.).rgb)), y = versLab(versLin(textureLod(I, p / dimi, lod).rgb)); k *= 1. - smoothstep(tol * .55, tol, length((x - y) * vec3(.8, 1.5, 1.5))); }
    sort = vec4(k); }`;
  function trace(m, vers, t, rect, o) {
    o = o || {}; const L = o.L, H = o.H, g = m.g, q = points(t.p, Math.max(0, (o.de || 0) - 1)), n = q.length / 2; if (!n) return; const s = Math.max(1, n - 1), larg = Math.min(s, 1024), h = Math.ceil(s / larg), d = new Float32Array(larg * h * 4);
    for (let i = 0; i < s; i++) { const j = Math.min(i + 1, n - 1); d[i * 4] = q[i * 2] * L; d[i * 4 + 1] = q[i * 2 + 1] * H; d[i * 4 + 2] = q[j * 2] * L; d[i * 4 + 3] = q[j * 2 + 1] * H; }
    const Pt = m.nombres(larg, h, d), ech = rect[2] / vers.l, r = Math.max(ech * .6, t.r * Math.max(L, H)); m.passe("trait", vers, { Pt, larg, r, d: (t.d == null ? 50 : t.d) / 100, bord: ech, rect, dimi: [L, H], tol: t.c && o.img ? .22 : 0, I: o.img || undefined, lod: Math.max(0, Math.log2(ech)) }, TRAIT, { sommet: SOMMET, fois: s, mele: "max" }); g.deleteTexture(Pt.t);
  }
  const vide = (m, s, c) => { const g = m.g; g.bindFramebuffer(g.FRAMEBUFFER, s.f); g.clearColor(...c); g.clear(g.COLOR_BUFFER_BIT); g.clearColor(0, 0, 0, 0); };
  const POSE = `uniform sampler2D S; uniform float f; uniform bool e; void main(){ vec2 a = texture(T, uv).rg; float k = texture(S, uv).r * f; sort = vec4(mix(a.r, e ? 0. : 1., k), a.g * (1. - k), 0., 1.); }`;

  const tete = t => [t.r, t.d, t.f, t.e, t.c].join("|");
  function donne(m, img, traits) {
    const l = (traits || []).filter(t => t && t.p); if (!l.length || !img || !img.t) return null; const n = l.length, sig = l.map(t => tete(t) + "|" + t.p), cle = sig.join(" "), A = img.masques || (img.masques = []);
    if (!img.suite) img.suite = []; if (!A.suivi) { A.suivi = true; img.suite.push(() => { A.forEach(x => x.S.forEach(s => m.oublie(s))); img.masques = null; }); }
    let x = A.find(y => y.cle === cle); if (x) { A.splice(A.indexOf(x), 1); A.push(x); return x.M; }
    const meme = (y, k) => { for (let i = 0; i < k; i++) if (y.sig[i] !== sig[i]) return false; return true; }, k = Math.min(1, COTE / Math.max(img.l, img.h)), L = Math.max(1, Math.round(img.l * k)), H = Math.max(1, Math.round(img.h * k)), rect = [0, 0, img.l, img.h], o = { L: img.l, H: img.h, img };
    const finis = y => { m.passe("traits", y.M, { T: y.A, S: y.C, f: (l[y.sig.length - 1].f == null ? 100 : l[y.sig.length - 1].f) / 100, e: !!l[y.sig.length - 1].e }, POSE); };
    x = A.find(y => y.sig.length === n && meme(y, n - 1));      // les mêmes, seul le dernier a changé
    if (x) { const t = l[n - 1], suit = x.tete === tete(t) && t.p.startsWith(x.p); if (!suit) vide(m, x.C, [0, 0, 0, 0]); trace(m, x.C, t, rect, Object.assign({ de: suit ? x.p.length / 6 : 0 }, o)); x.sig[n - 1] = sig[n - 1]; finis(x); }
    else {
      x = A.find(y => y.sig.length === n - 1 && meme(y, n - 1));      // un trait de plus
      if (!x) { if (A.length >= 8) x = A.shift(); else { const S = [0, 1, 2].map(() => m.surface(L, H)); x = { S, A: S[0], C: S[1], M: S[2] }; A.push(x); } x.sig = []; vide(m, x.M, [0, 1, 0, 1]); }
      for (let i = x.sig.length; i < n; i++) { [x.A, x.M] = [x.M, x.A]; vide(m, x.C, [0, 0, 0, 0]); trace(m, x.C, l[i], rect, o); x.sig.push(sig[i]); finis(x); }
    }
    const j = A.indexOf(x); if (j >= 0) A.splice(j, 1); A.push(x); x.cle = cle; x.tete = tete(l[n - 1]); x.p = l[n - 1].p; return x.M;
  }
  function allege(p, L, H, tol) {     // moins de points, à tol points de l'image près (Douglas et Peucker)
    const q = points(p), n = q.length / 2; if (n < 3) return p; const garde = new Uint8Array(n), pile = [[0, n - 1]]; garde[0] = garde[n - 1] = 1;
    while (pile.length) { const [a, b] = pile.pop(), ax = q[a * 2] * L, ay = q[a * 2 + 1] * H, vx = q[b * 2] * L - ax, vy = q[b * 2 + 1] * H - ay, v2 = vx * vx + vy * vy; let pire = 0, ou = 0; for (let i = a + 1; i < b; i++) { const x = q[i * 2] * L - ax, y = q[i * 2 + 1] * H - ay, t = v2 ? Math.max(0, Math.min(1, (x * vx + y * vy) / v2)) : 0, e = Math.hypot(x - vx * t, y - vy * t); if (e > pire) { pire = e; ou = i; } } if (pire > tol) { garde[ou] = 1; pile.push([a, ou], [ou, b]); } }
    let s = ""; for (let i = 0; i < n; i++) if (garde[i]) s += p.substr(i * 6, 6); return s;
  }
  return { donne, trace, allege, code, points, etendue, vide };
})();
