/* Origami Atelier : réparer une photo. Effacer ce qui gêne, réparer la peau ou un mur, copier un morceau ailleurs, ôter les yeux rouges. Tout se calcule ici même, à partir de l'image : rien n'est inventé, rien ne part sur le web.
   Dans la recette, r.rep = [{ g: la sorte, t: un trait de pinceau (voir studio-masque.js), de: [dx, dy] (où prendre, en parts de l'image, pour « repare » et « copie »), f: force, n: le tirage d'« efface », off }], rejoué dans l'ordre depuis l'original.
     « efface »  remplit le trou avec des morceaux du reste de l'image, choisis pour se raccorder (PatchMatch, Barnes 2009, et le complètement de Wexler 2007). Long à trouver : calculé à part, l'image se redessine quand il est prêt.
     « repare »  prend un morceau voisin et l'accorde à la lumière de l'endroit : seuls les écarts du bord se fondent vers l'intérieur.
     « copie »   le même morceau, tel quel.
     « rouge »   les yeux rouges.
   StudioRepare.pose(m, img, t, reps, geo) dessine les pièces sur t ; prepare(m, img, reps) attend qu'elles soient toutes prêtes ; cherche(m, img, avant, trait) trouve où prendre ; outil(E, P) est le volet « Réparer ». */
"use strict";
const StudioRepare = (() => {
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), GRAND = 2400;
  const DANS = `uniform vec4 rect; uniform vec2 dimi;`;

  /* ---------- un bout de l'image, tel qu'il est après les pièces d'avant ---------- */
  const croise = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
  const PIECE = `uniform sampler2D P; uniform vec4 rect, vue; uniform vec2 dimi, gasp; uniform mat3 gM; uniform float glent, f; uniform bool droit;
    vec2 ou(vec2 u){ if (droit) return vue.xy + u * vue.zw; vec3 q = gM * vec3(u, 1.); vec2 p = q.xy / q.z; if (glent != 0.) { vec2 r = p * gasp; p *= (1. + glent * dot(r, r)) / (1. + max(0., glent)); } return (p * .5 + .5) * dimi; }
    void main(){ vec2 q = (ou(uv) - rect.xy) / rect.zw; vec4 c = texture(P, q); float k = any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 0. : c.a * f; sort = vec4(c.rgb * k, k); }`;
  function bout(m, img, rect, l, h, pieces) {
    const t = m.cible(l, h); m.passe("bout", t, { T: img, rect, dimi: [img.l, img.h] }, DANS + `void main(){ sort = vec4(nu(texture(T, (rect.xy + uv * rect.zw) / dimi)), 1.); }`);
    for (const p of pieces || []) if (croise(p.rect, rect)) m.passe("piece", t, { P: p.s, rect: p.rect, vue: rect, droit: true, dimi: [img.l, img.h], f: p.f }, PIECE, { mele: "sur" }); return t;
  }
  function masque(m, img, t, rect, l, h) { const s = m.surface(l, h); StudioMasque.vide(m, s, [0, 0, 0, 0]); StudioMasque.trace(m, s, Object.assign({}, t, { c: 0 }), rect, { L: img.l, H: img.h }); return s; }
  function cadre(img, t, marge) {     // la boîte d'un trait et un peu d'air autour, en points entiers de l'image
    const b = StudioMasque.etendue(t, img.l, img.h), g = marge, x = Math.max(0, Math.floor(b[0] - g)), y = Math.max(0, Math.floor(b[1] - g)), x1 = Math.min(img.l, Math.ceil(b[2] + g)), y1 = Math.min(img.h, Math.ceil(b[3] + g)); return x1 - x < 2 || y1 - y < 2 ? null : [x, y, x1 - x, y1 - y];
  }

  /* ---------- accorder : S prend la lumière de T, à partir des écarts sur le bord du trou ---------- */
  function accorde(m, T, S, K) {
    const e = m.enchaine("ecart", T, { S, K }, `uniform sampler2D S, K; void main(){ vec4 s = texture(S, uv); float w = texture(K, uv).r < .003 ? step(.5, s.a) : 0.; sort = vec4((texture(T, uv).rgb - s.rgb) * .5 * w + .5 * w, w); }`), N = [e];
    while (Math.max(N[N.length - 1].l, N[N.length - 1].h) > 2) { const a = N[N.length - 1]; N.push(m.enchaine("ecart2", a, {}, `void main(){ ivec2 p = ivec2(gl_FragCoord.xy) * 2, d = textureSize(T, 0) - 1; vec4 c = texelFetch(T, min(p, d), 0) + texelFetch(T, min(p + ivec2(1, 0), d), 0) + texelFetch(T, min(p + ivec2(0, 1), d), 0) + texelFetch(T, min(p + 1, d), 0); sort = c.a > 0. ? c / c.a * min(1., c.a) : vec4(0.); }`, Math.ceil(a.l / 2), Math.ceil(a.h / 2))); }
    let u = null; for (let i = N.length - 1; i >= 0; i--) {
      const a = N[i]; let n = m.enchaine("ecart3", a, { U: u || a, seul: !u }, `uniform sampler2D U; uniform bool seul; void main(){ vec4 c = texture(T, uv), g = texture(U, uv); vec3 v = seul ? (c.a > 0. ? c.rgb / c.a : vec3(.5)) : g.rgb; sort = vec4(c.rgb + (1. - c.a) * v, 1.); }`); m.rends(u);
      for (let k = 0; k < (i ? 8 : 5); k++) { const q = m.enchaine("ecart4", n, { W: a }, `uniform sampler2D W; void main(){ vec4 w = texture(W, uv); vec3 v = .25 * (texture(T, uv + vec2(px.x, 0.)).rgb + texture(T, uv - vec2(px.x, 0.)).rgb + texture(T, uv + vec2(0., px.y)).rgb + texture(T, uv - vec2(0., px.y)).rgb); sort = vec4(w.rgb + (1. - w.a) * v, 1.); }`); m.rends(n); n = q; }
      u = n; m.rends(a);
    }
    const r = m.enchaine("ecart5", S, { U: u }, `uniform sampler2D U; void main(){ sort = vec4(clamp(texture(T, uv).rgb + texture(U, uv).rgb * 2. - 1., 0., 1.), 1.); }`); m.rends(u); return r;
  }

  /* ---------- finir une pièce : ses couleurs, et le trait pour opacité ---------- */
  function range_(m, l, h, C, K, rect, rouge) {
    const s = m.surface(l, h), g = m.g; m.passe("range", s, { T: C, K, rouge: !!rouge }, `uniform sampler2D K; uniform bool rouge; void main(){ vec3 c = clamp(texture(T, uv).rgb, 0., 1.); float k = texture(K, uv).r; if (rouge) { float a = max(c.g, c.b); k *= smoothstep(.06, .22, c.r - a) * smoothstep(1.25, 1.7, c.r / max(a, .02)); c = vec3((c.g + c.b) * .42); } sort = vec4(c, k); }`);
    g.bindTexture(g.TEXTURE_2D, s.t); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); return { s, rect };
  }
  const taille = rect => { const k = Math.min(1, GRAND / Math.max(rect[2], rect[3])); return [Math.max(2, Math.round(rect[2] * k)), Math.max(2, Math.round(rect[3] * k))]; };
  function voisine(m, img, e, avant) {      // repare, copie, rouge : tout de suite
    const r = e.t.r * Math.max(img.l, img.h), rect = cadre(img, e.t, Math.max(4, r * .5)); if (!rect) return { vide: 1, rect: [0, 0, 1, 1] }; const [l, h] = taille(rect), K = masque(m, img, e.t, rect, l, h); let C;
    if (e.g === "rouge") C = bout(m, img, rect, l, h, avant);
    else { const d = e.de || [0, 0], S = bout(m, img, [rect[0] + d[0] * img.l, rect[1] + d[1] * img.h, rect[2], rect[3]], l, h, avant); if (e.g === "copie") C = S; else { const T = bout(m, img, rect, l, h, avant); C = accorde(m, T, S, K); m.rends(T); m.rends(S); } }
    const p = range_(m, l, h, C, K, rect, e.g === "rouge"); m.rends(C); m.oublie(K); return p;
  }

  /* ---------- effacer : trouver, pour chaque point du trou, d'où le prendre ---------- */
  const pause = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); });
  const hasard = n => () => { n = n + 0x6D2B79F5 | 0; let t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function loin(t, w, h) {            // pour chaque point du trou, sa distance au bord (en points, à peu près)
    const d = new Float32Array(w * h); for (let i = 0; i < d.length; i++) d[i] = t[i] ? 1e6 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x) v = Math.min(v, d[i - 1] + 1); if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + 1.41); if (x < w - 1) v = Math.min(v, d[i - w + 1] + 1.41); } d[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x < w - 1) v = Math.min(v, d[i + 1] + 1); if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + 1.41); if (x) v = Math.min(v, d[i + w - 1] + 1.41); } d[i] = v; } return d;
  }
  const Z = 5;                        // ce qu'on sait d'un point : rouge, vert, bleu, et ce que la texture bouge autour de lui, en large et en haut (Newson 2014 ; sans quoi un mur lisse « ressemble » mieux à des branches que d'autres branches)
  function texture_(px, t, w, h, c) {
    const S = new Float64Array((w + 1) * (h + 1) * 3), B = 4, lu = i => px[i * 4] * .3 + px[i * 4 + 1] * .59 + px[i * 4 + 2] * .11; for (let y = 0; y < h; y++) { let a = 0, b = 0, n = 0; for (let x = 0; x < w; x++) { const i = y * w + x; if (x < w - 1 && y < h - 1 && !t[i] && !t[i + 1] && !t[i + w]) { const v = lu(i); a += Math.abs(v - lu(i + 1)); b += Math.abs(v - lu(i + w)); n++; } const o = ((y + 1) * (w + 1) + x + 1) * 3, q = o - (w + 1) * 3; S[o] = S[q] + a; S[o + 1] = S[q + 1] + b; S[o + 2] = S[q + 2] + n; } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (t[i]) continue; const x0 = Math.max(0, x - B), y0 = Math.max(0, y - B), x1 = Math.min(w, x + B + 1), y1 = Math.min(h, y + B + 1), v = k => S[(y1 * (w + 1) + x1) * 3 + k] - S[(y0 * (w + 1) + x1) * 3 + k] - S[(y1 * (w + 1) + x0) * 3 + k] + S[(y0 * (w + 1) + x0) * 3 + k], n = v(2) || 1; c[i * Z + 3] = v(0) / n * 4; c[i * Z + 4] = v(1) / n * 4; }
  }
  function moitie(a) {
    const w = a.w + 1 >> 1, h = a.h + 1 >> 1, c = new Float32Array(w * h * Z), t = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let n = 0, f = 0; const o = y * w + x; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const k = Math.min(a.h - 1, 2 * y + j) * a.w + Math.min(a.w - 1, 2 * x + i); if (a.t[k]) { f = 1; continue; } for (let z = 0; z < Z; z++) c[o * Z + z] += a.c[k * Z + z]; n++; } t[o] = f; if (n) for (let z = 0; z < Z; z++) c[o * Z + z] /= n; } return { w, h, c, t };
  }
  async function comble(px, trou, w, h, graine, arret) {      // px : r, v, b, a sur 8 bits ; trou : 1 là où il faut remplir. Rend { x, y } : de combien se décaler, point par point (-999 : rien à faire là)
    const P = 3, alea = hasard(graine), c0 = new Float32Array(w * h * Z); for (let i = 0; i < w * h; i++) for (let k = 0; k < 3; k++) c0[i * Z + k] = px[i * 4 + k]; texture_(px, trou, w, h, c0); const N = [{ w, h, c: c0, t: trou }];
    for (;;) { const a = N[N.length - 1]; a.d = loin(a.t, a.w, a.h); let g = 0; for (const v of a.d) if (v > g && v < 1e5) g = v; if (g <= 2.5 || Math.min(a.w, a.h) < 36 || N.length > 6) break; N.push(moitie(a)); }
    let X = null, Y = null, pw = 0, ph = 0, t0 = performance.now();
    for (let z = N.length - 1; z >= 0; z--) {
      const { w, h, c, t, d } = N[z], n = w * h, sain = new Uint8Array(n), touche = new Uint8Array(n), nx = new Int16Array(n), ny = new Int16Array(n), nd = new Float32Array(n), cibles = [], sains = [];
      for (let y = P; y < h - P; y++) for (let x = P; x < w - P; x++) { let f = 0; for (let j = -P; j <= P && !f; j++) for (let i = -P; i <= P; i++) if (t[(y + j) * w + x + i]) { f = 1; break; } const o = y * w + x; if (f) { touche[o] = 1; cibles.push(o); } else { sain[o] = 1; sains.push(o); } }
      if (sains.length < 20 || !cibles.length) { if (z) continue; return null; }
      let fond = 0; for (const v of d) if (v > fond && v < 1e5) fond = v; const D2 = Math.max(10, fond * PRES) ** 2 * 2;      // à ressemblance égale, le plus proche : un mur reste un mur, des arbres restent des arbres
      const W = new Float32Array(n), plus = new Float32Array(n), pese = v => { for (let i = 0; i < n; i++) W[i] = t[i] ? v : 1; for (const o of cibles) { let q = 0; for (let j = -P; j <= P; j++) for (let i = -P; i <= P; i++) q += W[o + j * w + i]; plus[o] = 49 / q; } };      // ce qu'on voit vraiment compte plus que ce qu'on a déjà deviné : de moins en moins au fil des tours
      const dist = (a, b, max) => { const dx = b % w - a % w, dy = Math.floor(b / w) - Math.floor(a / w), f = (1 + (dx * dx + dy * dy) / D2) * plus[a]; let s = 0; max /= f; for (let j = -P; j <= P; j++) { let k = a + j * w - P, p = k * Z, q = (b + j * w - P) * Z; for (let i = 0; i < 7; i++) { const e = c[p++] - c[q++], g = c[p++] - c[q++], l = c[p++] - c[q++], u = c[p++] - c[q++], v = c[p++] - c[q++]; s += (e * e + g * g + l * l + u * u + v * v) * W[k++]; } if (s >= max) return s * f; } return s * f; };
      if (!X) {                       // le plus petit : le trou se remplit d'abord de la couleur de ses bords
        const ordre = []; for (let i = 0; i < n; i++) if (t[i]) ordre.push(i); ordre.sort((a, b) => d[a] - d[b]); const su = new Uint8Array(n); for (let i = 0; i < n; i++) su[i] = t[i] ? 0 : 1;
        for (const o of ordre) { const x = o % w, y = (o - x) / w; let k = 0; const v = [0, 0, 0, 0, 0]; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X_ = x + i, Y_ = y + j; if (X_ < 0 || Y_ < 0 || X_ >= w || Y_ >= h) continue; const q = Y_ * w + X_; if (su[q]) { k++; for (let z = 0; z < Z; z++) v[z] += c[q * Z + z]; } } if (k) { for (let z = 0; z < Z; z++) c[o * Z + z] = v[z] / k; su[o] = 1; } }
      }
      for (const o of cibles) {       // le point de départ : ce qu'on a trouvé en plus petit, ou au hasard
        const x = o % w, y = (o - x) / w; let s = -1; if (X) { const k = Math.min(ph - 1, y >> 1) * pw + Math.min(pw - 1, x >> 1); if (X[k] > -999) { const u = x + X[k] * 2, v = y + Y[k] * 2; if (u >= P && v >= P && u < w - P && v < h - P && sain[v * w + u]) s = v * w + u; } } if (s < 0) s = sains[Math.floor(alea() * sains.length)]; nx[o] = s % w - x; ny[o] = Math.floor(s / w) - y;
      }
      const vote = nette => {         // chaque point du trou : la moyenne de ce que proposent les pavés qui le couvrent, les plus ressemblants d'abord
        const e = cibles.filter((_, i) => !(i % Math.ceil(cibles.length / 400))).map(o => nd[o]).sort((a, b) => a - b), s2 = Math.max(30, e[Math.floor(e.length * .7)] || 30) * (nette ? .5 : 1), A = new Float64Array(n * 6);
        for (const o of cibles) { const q = o + ny[o] * w + nx[o], k = Math.exp(-nd[o] / (2 * s2)) * Math.pow(1.3, -d[o]) + 1e-9; for (let j = -P; j <= P; j++) for (let i = -P; i <= P; i++) { const u = o + j * w + i; if (!t[u]) continue; const v = (q + j * w + i) * Z, a = u * 6; for (let z = 0; z < Z; z++) A[a + z] += k * c[v + z]; A[a + 5] += k; } }
        for (let u = 0; u < n; u++) if (t[u] && A[u * 6 + 5]) for (let k = 0; k < Z; k++) c[u * Z + k] = A[u * 6 + k] / A[u * 6 + 5];
      };
      if (X) { for (const o of cibles) nd[o] = 30; vote(); }
      const tours = z === N.length - 1 ? 14 : z > 1 ? 7 : z ? 5 : 3, large = Math.max(w, h);
      for (let k = 0; k < tours; k++) {
        pese(z === N.length - 1 ? Math.min(1, .03 + (k / tours) ** 2 * 1.2) : .6); for (const o of cibles) nd[o] = dist(o, o + ny[o] * w + nx[o], Infinity);
        for (let p = 0; p < 2; p++) {
          const av = (k * 2 + p) % 2 === 0, L = cibles.length;
          for (let i = 0; i < L; i++) {
            const o = cibles[av ? i : L - 1 - i], x = o % w, y = (o - x) / w; let b = nd[o], bx = nx[o], by = ny[o];
            for (const v of av ? [o - 1, o - w] : [o + 1, o + w]) { if (!touche[v] || nx[v] === bx && ny[v] === by) continue; const u = x + nx[v], s = y + ny[v]; if (u < P || s < P || u >= w - P || s >= h - P || !sain[s * w + u]) continue; const e = dist(o, s * w + u, b * 1.12 + 40); if (e < b * 1.1 + 30) { b = e; bx = nx[v]; by = ny[v]; } }
            for (let r = large; r >= 1; r /= 2) { const u = Math.round(x + bx + (alea() * 2 - 1) * r), s = Math.round(y + by + (alea() * 2 - 1) * r); if (u < P || s < P || u >= w - P || s >= h - P || !sain[s * w + u]) continue; const e = dist(o, s * w + u, b * .9); if (e < b * .9) { b = e; bx = u - x; by = s - y; } }
            nd[o] = b; nx[o] = bx; ny[o] = by; if (!(i & 255) && performance.now() - t0 > 14) { await pause(); if (arret && arret()) return null; t0 = performance.now(); }
          }
        }
        if (k < tours - 1 || z) vote(k > tours - 3);
      }
      X = new Int16Array(n).fill(-999); Y = new Int16Array(n); for (const o of cibles) { X[o] = nx[o]; Y[o] = ny[o]; } pw = w; ph = h;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = y * w + x; if (!t[o] || touche[o]) continue; const q = borne(y, P, h - P - 1) * w + borne(x, P, w - P - 1); if (X[q] > -999) { X[o] = X[q]; Y[o] = Y[q]; } }      // au ras de l'image : comme le pavé d'à côté
    }
    return { x: X, y: Y, w, h };
  }
  const FIN = 26000, PRES = 6, longueur = (t, img) => { const q = StudioMasque.points(t.p); let s = 0; for (let i = 2; i < q.length; i += 2) s += Math.hypot((q[i] - q[i - 2]) * img.l, (q[i + 1] - q[i - 1]) * img.h); return s; };      // le trou se travaille sur à peu près FIN points, quelle que soit sa taille
  const REMPLIT = DANS + `uniform vec4 ctx; uniform vec2 dimf; uniform sampler2D Ch;
    void main(){ vec2 q = (rect.xy + uv * rect.zw - ctx.xy) / ctx.zw * dimf; ivec2 b = ivec2(floor(q)); vec3 c = vec3(0.); float s = 0.;
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 n = b + ivec2(i, j); if (any(lessThan(n, ivec2(0))) || any(greaterThanEqual(n, ivec2(dimf)))) continue; vec4 f = texelFetch(Ch, n, 0); if (f.z < .5) continue; vec2 e = q - vec2(n) - .5; float k = exp(-dot(e, e) * 3.5); c += k * textureLod(T, (q + f.xy) / dimf, 0.).rgb; s += k; }
      sort = s > .02 ? vec4(c / s, 1.) : vec4(0.); }`;
  async function efface(m, img, e, avant, arret) {
    const R = Math.max(img.l, img.h), r = e.t.r * R, rect = cadre(img, e.t, Math.max(4, r * .4)); if (!rect) return { vide: 1, rect: [0, 0, 1, 1] };
    const grand = Math.max(rect[2], rect[3]), ctx = cadre(img, e.t, Math.max(grand * .75, Math.min(R * .06, 60), r * 2)), aire = longueur(e.t, img) * 2 * r + Math.PI * r * r, ks = Math.min(1, Math.sqrt(FIN / aire), 1000 / Math.max(ctx[2], ctx[3])), w = Math.max(16, Math.round(ctx[2] * ks)), h = Math.max(16, Math.round(ctx[3] * ks));
    const a = bout(m, img, ctx, w, h, avant), s = m.surface(w, h), px = new Uint8Array(w * h * 4), mq = new Uint8Array(w * h * 4); m.passe("copie", s, { T: a }); m.rends(a); m.lisDe(s, px); m.oublie(s); const K0 = masque(m, img, e.t, ctx, w, h); m.lisDe(K0, mq); m.oublie(K0);
    const trou = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mq[(y * w + x) * 4] > 1) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < w && v < h) trou[v * w + u] = 1; }
    let n = (e.n || 1) * 7919; for (let i = 0; i < e.t.p.length; i += 5) n = Math.imul(n, 31) + e.t.p.charCodeAt(i) | 0;
    const f = await comble(px, trou, w, h, n, arret); if (arret && arret() || m.perdu || !img.t) return null;
    const [l, H] = taille(rect), T = bout(m, img, rect, l, H, avant), K = masque(m, img, e.t, rect, l, H); let S;
    if (f) { const d = new Float32Array(w * h * 4); for (let i = 0; i < w * h; i++) if (f.x[i] > -999) { d[i * 4] = f.x[i]; d[i * 4 + 1] = f.y[i]; d[i * 4 + 2] = 1; } const Ch = m.nombres(w, h, d), [cl, ch] = taille(ctx), C = bout(m, img, ctx, cl, ch, avant); S = m.cible(l, H); m.passe("remplit", S, { T: C, Ch, rect, ctx, dimf: [w, h] }, REMPLIT); m.rends(C); m.g.deleteTexture(Ch.t); }
    else { S = m.cible(l, H); m.passe("gris", S, {}, `void main(){ sort = vec4(.5, .5, .5, 1.); }`); }      // rien à prendre autour : les bords se fondent vers le milieu
    const C = accorde(m, T, S, K), p = range_(m, l, H, C, K, rect); [T, S, C].forEach(m.rends); m.oublie(K); return p;
  }

  /* ---------- où prendre : le voisin dont les bords ressemblent le plus ---------- */
  function cherche(m, img, avant, t) {
    const R = Math.max(img.l, img.h), r = t.r * R, b = cadre(img, t, 2); if (!b) return [.03, 0]; const g = Math.max(b[2], b[3]), ctx = cadre(img, t, Math.max(g * 1.7, r * 5, R * .03)), ks = Math.min(1, 220 / Math.max(ctx[2], ctx[3]), 9 / r), w = Math.max(12, Math.round(ctx[2] * ks)), h = Math.max(12, Math.round(ctx[3] * ks));
    const a = bout(m, img, ctx, w, h, avant), s = m.surface(w, h), px = new Uint8Array(w * h * 4), mq = new Uint8Array(w * h * 4); m.passe("copie", s, { T: a }); m.rends(a); m.lisDe(s, px); m.oublie(s); const K = masque(m, img, t, ctx, w, h); m.lisDe(K, mq); m.oublie(K);
    const plein = (x, y) => mq[(y * w + x) * 4] > 2, bord = [], coeur = [], grad = (x, y) => { const i = (y * w + Math.min(x, w - 2)) * 4, j = (Math.min(y, h - 2) * w + x) * 4; return Math.abs(px[i + 1] - px[i + 5]) + Math.abs(px[j + 1] - px[j + 1 + w * 4]); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (plein(x, y)) { coeur.push([x, y]); continue; } let v = 0; for (let j = -2; j <= 2 && !v; j++) for (let i = -2; i <= 2; i++) { const u = x + i, q = y + j; if (u >= 0 && q >= 0 && u < w && q < h && plein(u, q)) { v = 1; break; } } if (v) bord.push([x, y]); }
    if (!bord.length || !coeur.length) return [.03, 0]; const moins = (l, n) => l.filter((_, i) => !(i % Math.ceil(l.length / n))), B = moins(bord, 110), C = moins(coeur, 70), gB = B.reduce((s, p) => s + grad(...p), 0) / B.length; let best = [Infinity, .03, 0];
    for (let oy = -h; oy < h; oy++) for (let ox = -w; ox < w; ox++) {
      if (Math.abs(ox) + Math.abs(oy) < 3) continue; let ok = true; for (const [x, y] of C) { const u = x + ox, v = y + oy; if (u < 1 || v < 1 || u >= w - 1 || v >= h - 1 || plein(u, v)) { ok = false; break; } } if (!ok) continue;
      let s2 = 0, n = 0; const mo = [0, 0, 0]; for (const [x, y] of B) { const u = x + ox, v = y + oy; if (u < 0 || v < 0 || u >= w || v >= h || plein(u, v)) continue; const i = (y * w + x) * 4, j = (v * w + u) * 4; n++; for (let k = 0; k < 3; k++) { const e = px[i + k] - px[j + k]; mo[k] += e; s2 += e * e; } } if (n < B.length * .6) continue;
      const m2 = (mo[0] * mo[0] + mo[1] * mo[1] + mo[2] * mo[2]) / n / n, va = s2 / n - m2; if (va + m2 * .25 > best[0]) continue; let gC = 0; for (const [x, y] of C) gC += grad(x + ox, y + oy); gC /= C.length; const e = va + m2 * .25 + Math.max(0, gC - gB * 1.1) ** 2 * .6 + Math.hypot(ox, oy) / w * 4; if (e < best[0]) best = [e, ox / w * ctx[2] / img.l, oy / h * ctx[3] / img.h];
    } return [+best[1].toFixed(5), +best[2].toFixed(5)];
  }

  /* ---------- les pièces d'une image : faites une fois, gardées tant que rien ne les change ---------- */
  function cache(m, img) { if (!img.pieces) { img.pieces = new Map(); (img.suite = img.suite || []).push(() => { img.pieces.forEach(p => { if (p.s) m.oublie(p.s); }); img.pieces = null; }); } return img.pieces; }
  let compteur = 0;
  function voit(m, img, reps, attend) {      // les pièces prêtes, dans l'ordre ; attend : la liste de ce qu'il reste à calculer
    const P = cache(m, img), l = [];
    for (const e of reps) {
      if (e.off || !e.t || !e.t.p) continue; const R = Math.max(img.l, img.h), r = e.t.r * R, b = cadre(img, e.t, Math.max(4, r * .5)) || [0, 0, 1, 1], g = Math.max(b[2], b[3]), large = e.g === "efface" ? [b[0] - g - 90, b[1] - g - 90, b[2] + 2 * g + 180, b[3] + 2 * g + 180] : b, d = e.de || [0, 0], src = [b[0] + d[0] * img.l, b[1] + d[1] * img.h, b[2], b[3]];
      const avant = l.filter(p => croise(p.rect, large) || croise(p.rect, src)), pas = avant.some(p => !p.s && !p.vide), cle = [e.g, e.t.r, e.t.d, e.t.p, e.g === "efface" ? e.n || 1 : e.g === "rouge" ? 0 : d.join(), ...avant.map(p => p.id + ":" + p.f)].join("|"); let p = P.get(cle);
      if (!p && !pas) { if (e.g === "efface") { if (attend) attend.push({ cle, e, avant: avant.filter(x => x.s) }); } else { p = voisine(m, img, e, avant.filter(x => x.s)); p.id = ++compteur; P.set(cle, p); } } else if (!p && attend) attend.push(null);
      if (p) { p.vu = ++compteur; l.push(Object.assign(Object.create(p), { f: (e.f == null ? 100 : e.f) / 100 })); } else l.push({ rect: b, f: 1, id: 0 });
    }
    if (P.size > 80) { const v = [...P.entries()].sort((a, b) => a[1].vu - b[1].vu).slice(0, P.size - 80); v.forEach(([k, p]) => { if (p.s) m.oublie(p.s); P.delete(k); }); } return l;
  }
  function pose(m, img, t, reps, geo) {
    img.reps = reps;
    const attend = [], l = voit(m, img, reps, attend), k = StudioGeo.carte(img.l, img.h, geo.c); for (const p of l) if (p.s) m.passe("piece", t, { P: p.s, rect: p.rect, dimi: [img.l, img.h], gM: k.M, glent: k.lent, gasp: k.asp, f: p.f }, PIECE, { mele: "sur", dans: ou(img, geo.c, p.rect, t) });
    if (attend.length && !img.chantier) prepare(m, img, reps).then(oui => { if (oui && m.surPiece) m.surPiece(img); }, e => console.warn("réparer", e));
  }
  function ou(img, c, r, t) {         // la partie de la sortie que couvre une pièce : le reste n'est pas redessiné
    let a = Infinity, b = Infinity, d = -Infinity, e = -Infinity; for (let i = 0; i <= 4; i++) for (const [u, v] of [[i / 4, 0], [i / 4, 1], [0, i / 4], [1, i / 4]]) { const p = StudioGeo.ou(img.l, img.h, c, (r[0] + u * r[2]) / img.l * 2 - 1, (r[1] + v * r[3]) / img.h * 2 - 1); a = Math.min(a, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[0]); e = Math.max(e, p[1]); }
    const x = borne(Math.floor(a * t.l) - 3, 0, t.l), y = borne(Math.floor(b * t.h) - 3, 0, t.h); return [x, y, borne(Math.ceil(d * t.l) + 3, 0, t.l) - x, borne(Math.ceil(e * t.h) + 3, 0, t.h) - y];
  }
  async function prepare(m, img, reps) {     // tout ce qui manque, l'un après l'autre ; une seule équipe par image
    if (!reps || !reps.length) return false; img.reps = reps; while (img.chantier) { await img.chantier; if (!img.t) return false; } let faits = 0;
    const travail = (async () => {
      for (let i = 0; i < 400; i++) { const attend = []; voit(m, img, img.reps, attend); const a = attend.find(Boolean); if (!a) break; const p = await efface(m, img, a.e, a.avant, () => m.perdu || !img.t || !img.reps.some(x => x.t && x.t.p === a.e.t.p)); if (m.perdu || !img.t) return; if (!p) continue; p.id = ++compteur; p.vu = compteur; cache(m, img).set(a.cle, p); faits++; if (m.surPiece) m.surPiece(img); }
    })(); img.chantier = travail; try { await travail; } finally { img.chantier = null; } return faits > 0;
  }
  return { pose, prepare, cherche, comble, voit, cadre };
})();
