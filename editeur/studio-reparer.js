/* Origami Atelier : réparer une photo. Effacer ce qui gêne, réparer la peau ou un mur, copier un morceau ailleurs, ôter les yeux rouges. Tout se calcule ici même, à partir de l'image : rien n'est inventé, rien ne part sur le web.
   Dans la recette, r.rep = [{ g: la sorte, t: un trait de pinceau (voir studio-masque.js), de: [dx, dy] (où prendre, en parts de l'image, pour « repare » et « copie »), f: force, n: le tirage d'« efface », off }], rejoué dans l'ordre depuis l'original.
     « efface »  remplit le trou avec des morceaux du reste de l'image, choisis pour se raccorder (PatchMatch, Barnes 2009, et le complètement de Wexler 2007). Long à trouver : calculé à part, l'image se redessine quand il est prêt.
     « repare »  prend un morceau voisin et l'accorde à la lumière de l'endroit : seuls les écarts du bord se fondent vers l'intérieur.
     « copie »   le même morceau, tel quel.
     « rouge »   les yeux rouges.
   StudioRepare.pose(m, img, t, reps, geo) dessine les pièces sur t ; prepare(m, img, reps) attend qu'elles soient toutes prêtes ; cherche(m, img, avant, trait) trouve où prendre ; outil(E) → { outil, traces, lis, ecris, borneDe, clic, touche } est l'outil « Réparer », que le Studio photo tend au volet (ses réglages : « @rep.… »). */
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
  function cherche(m, img, avant, t, sauf) {      // sauf : un trait posé là où l'on ne veut plus prendre
    const R = Math.max(img.l, img.h), r = t.r * R, b = cadre(img, t, 2); if (!b) return [.03, 0]; const g = Math.max(b[2], b[3]), ctx = cadre(img, t, Math.max(g * 1.7, r * 5, R * .03)), ks = Math.min(1, 220 / Math.max(ctx[2], ctx[3]), 9 / r), w = Math.max(12, Math.round(ctx[2] * ks)), h = Math.max(12, Math.round(ctx[3] * ks));
    const a = bout(m, img, ctx, w, h, avant), s = m.surface(w, h), px = new Uint8Array(w * h * 4), mq = new Uint8Array(w * h * 4); m.passe("copie", s, { T: a }); m.rends(a); m.lisDe(s, px); m.oublie(s); const K = masque(m, img, t, ctx, w, h); m.lisDe(K, mq); let mx = null; if (sauf) { StudioMasque.vide(m, K, [0, 0, 0, 0]); StudioMasque.trace(m, K, sauf, ctx, { L: img.l, H: img.h }); mx = new Uint8Array(w * h * 4); m.lisDe(K, mx); } m.oublie(K);
    const plein = (x, y) => mq[(y * w + x) * 4] > 2, pris = (x, y) => mq[(y * w + x) * 4] > 2 || !!mx && mx[(y * w + x) * 4] > 2, bord = [], coeur = [], grad = (x, y) => { const i = (y * w + Math.min(x, w - 2)) * 4, j = (Math.min(y, h - 2) * w + x) * 4; return Math.abs(px[i + 1] - px[i + 5]) + Math.abs(px[j + 1] - px[j + 1 + w * 4]); };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (plein(x, y)) { coeur.push([x, y]); continue; } let v = 0; for (let j = -2; j <= 2 && !v; j++) for (let i = -2; i <= 2; i++) { const u = x + i, q = y + j; if (u >= 0 && q >= 0 && u < w && q < h && plein(u, q)) { v = 1; break; } } if (v) bord.push([x, y]); }
    if (!bord.length || !coeur.length) return [.03, 0]; const moins = (l, n) => l.filter((_, i) => !(i % Math.ceil(l.length / n))), B = moins(bord, 110), C = moins(coeur, 70), gB = B.reduce((s, p) => s + grad(...p), 0) / B.length; let best = [Infinity, .03, 0];
    for (let oy = -h; oy < h; oy++) for (let ox = -w; ox < w; ox++) {
      if (Math.abs(ox) + Math.abs(oy) < 3) continue; let ok = true; for (const [x, y] of C) { const u = x + ox, v = y + oy; if (u < 1 || v < 1 || u >= w - 1 || v >= h - 1 || pris(u, v)) { ok = false; break; } } if (!ok) continue;
      let s2 = 0, n = 0; const mo = [0, 0, 0]; for (const [x, y] of B) { const u = x + ox, v = y + oy; if (u < 0 || v < 0 || u >= w || v >= h || plein(u, v)) continue; const i = (y * w + x) * 4, j = (v * w + u) * 4; n++; for (let k = 0; k < 3; k++) { const e = px[i + k] - px[j + k]; mo[k] += e; s2 += e * e; } } if (n < B.length * .6) continue;
      const m2 = (mo[0] * mo[0] + mo[1] * mo[1] + mo[2] * mo[2]) / n / n, va = s2 / n - m2; if (va + m2 * .25 > best[0]) continue; let gC = 0; for (const [x, y] of C) gC += grad(x + ox, y + oy); gC /= C.length; const e = va + m2 * .25 + Math.max(0, gC - gB * 1.1) ** 2 * .6 + Math.hypot(ox, oy) / w * 4; if (e < best[0]) best = [e, ox / w * ctx[2] / img.l, oy / h * ctx[3] / img.h];
    } return [+best[1].toFixed(5), +best[2].toFixed(5)];
  }

  /* ---------- les pièces d'une image : faites une fois, gardées tant que rien ne les change ---------- */
  function cache(m, img) { if (!img.pieces) { img.pieces = new Map(); (img.suite = img.suite || []).push(() => { img.pieces.forEach(p => { if (p.s) m.oublie(p.s); }); img.pieces = null; }); } return img.pieces; }
  let compteur = 0; const PLEIN = 48e6;
  function voit(m, img, reps, attend) {      // les pièces prêtes, dans l'ordre ; attend : la liste de ce qu'il reste à calculer
    const P = cache(m, img), l = [];
    for (const e of reps) {
      if (e.off || !e.t || !e.t.p) continue; const R = Math.max(img.l, img.h), r = e.t.r * R, b = cadre(img, e.t, Math.max(4, r * .5)) || [0, 0, 1, 1], g = Math.max(b[2], b[3]), large = e.g === "efface" ? [b[0] - g - 90, b[1] - g - 90, b[2] + 2 * g + 180, b[3] + 2 * g + 180] : b, d = e.de || [0, 0], src = [b[0] + d[0] * img.l, b[1] + d[1] * img.h, b[2], b[3]];
      const avant = l.filter(p => croise(p.rect, large) || croise(p.rect, src)), pas = avant.some(p => !p.s && !p.vide), cle = [e.g, e.t.r, e.t.d, e.t.p, e.g === "efface" ? e.n || 1 : e.g === "rouge" ? 0 : d.join(), ...avant.map(p => p.id + ":" + p.f)].join("|"); let p = P.get(cle);
      if (!p && !pas) { if (e.g === "efface") { if (attend) attend.push({ cle, e, avant: avant.filter(x => x.s) }); } else { p = voisine(m, img, e, avant.filter(x => x.s)); p.id = ++compteur; P.set(cle, p); } } else if (!p && attend) attend.push(null);
      if (p) { p.vu = ++compteur; l.push(Object.assign(Object.create(p), { f: (e.f == null ? 100 : e.f) / 100 })); } else l.push({ rect: b, f: 1, id: 0, e });
    }
    let n = 0; for (const p of P.values()) n += p.s ? p.s.l * p.s.h : 0; if (n > PLEIN || P.size > 400) for (const [k, p] of [...P.entries()].sort((a, b) => a[1].vu - b[1].vu)) { if (n <= PLEIN && P.size <= 400 || l.some(x => x.id === p.id)) break; if (p.s) { n -= p.s.l * p.s.h; m.oublie(p.s); } P.delete(k); } return l;      // celles qui ne servent plus s'en vont, les plus vieilles d'abord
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
  const manque = (m, img, reps) => voit(m, img, reps || []).filter(p => p.e).map(p => p.e);      // ce qui se calcule encore
  const pretes = (m, img, reps) => voit(m, img, reps || []).filter(p => p.s);

  /* ---------- l'outil « Réparer » : son volet, son pinceau, et les ronds qui reprennent ce qui est fait ---------- */
  function outil(E) {
    const MODES = {
      efface: ["Effacer", "magie", "Peindre sur ce qui gêne, un peu plus large que la chose : elle s'en va, et le reste de l'image prend sa place."],
      repare: ["Réparer", "pansement", "Passer sur un bouton, une tache, une rayure : un morceau voisin les couvre, accordé à la lumière de l'endroit."],
      copie: ["Copier", "tampon", "Recopier un morceau de l'image ailleurs, tel quel. ⌥ clic montre où prendre."],
      rouge: ["Yeux rouges", "oeil", "Un clic sur chaque œil rougi par le flash."],
    }, FAITS = { efface: "Effacé", repare: "Réparé", copie: "Copié", rouge: "Œil rouge" };
    const traces = {
      reparer: "M8.500 4.500 4.500 8.500a2.800 2.800 0 0 0 0 4l7 7a2.800 2.800 0 0 0 4 0l4-4a2.800 2.800 0 0 0 0-4l-7-7a2.800 2.800 0 0 0-4 0zM8.500 12.500l4-4M11.500 15.500l4-4M12 12h.01", pansement: "M8.500 4.500 4.500 8.500a2.800 2.800 0 0 0 0 4l7 7a2.800 2.800 0 0 0 4 0l4-4a2.800 2.800 0 0 0 0-4l-7-7a2.800 2.800 0 0 0-4 0zM8.500 12.500l4-4M11.500 15.500l4-4",
      magie: "M8.500 19.500 4 15l8-8 6 6-6.500 6.500zM8.500 10.500l6 6M18 3v4M16 5h4M20.500 9v2M19.500 10h2", tampon: "M5 20h14M6 16.500h12v-2.500h-4.500c0-2.500 2-3.500 2-6a3.500 3.500 0 0 0-7 0c0 2.500 2 3.500 2 6H6z", autre: "M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5", vers: "M12 5a7 7 0 1 0 .01 0M12 2v5M12 17v5M2 12h5M17 12h5",
    };
    const PINCE = { efface: { r: 3, d: 15 }, repare: { r: 1.5, d: 45 }, copie: { r: 4, d: 60, f: 100 }, rouge: { r: 1.5, d: 40 } }, CLE = "mep-studio-reparer", me = { mode: "efface", voir: 1, fixe: 0, main: 0, p: JSON.parse(JSON.stringify(PINCE)) };
    try { const v = JSON.parse(localStorage.getItem(CLE)); if (v) { for (const k in me.p) Object.assign(me.p[k], (v.p || {})[k]); Object.assign(me, v, { p: me.p }); } } catch (e) {} if (!MODES[me.mode]) me.mode = "efface"; const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(me)); } catch (e) {} };
    let sel = -1, montre_ = false, cours = null, vise = false, src = null, dec = null, de_ = null, srcDe = 0, suite0 = "", base = null, suiteB = "";
    const Z = () => E.P, reps = () => E.r().rep || [], pin = () => me.p[me.mode], r3 = v => Math.round(v * 1e5) / 1e5, prend = () => me.mode === "copie" || me.mode === "repare", main = () => me.mode === "copie" || !!me.main;
    const memeImage = () => { if (srcDe !== E.cle()) { srcDe = E.cle(); src = dec = null; vise = false; sel = -1; montre_ = false; } };
    const change = (fn, nom, s) => E.change(r => { fn(r.rep = (r.rep || []).slice(), r); }, nom, s), choisie = () => reps()[sel];
    const centres = new Map(), centre = t => { let c = centres.get(t.p); if (!c) { const q = StudioMasque.points(t.p), n = q.length / 2, i = E.img(), lg = k => Math.hypot((q[k * 2] - q[k * 2 - 2]) * i.l, (q[k * 2 + 1] - q[k * 2 - 1]) * i.h); let s = 0; for (let k = 1; k < n; k++) s += lg(k); s /= 2; c = [q[0], q[1]]; for (let k = 1; k < n; k++) { const g = lg(k), f = g ? Math.min(1, s / g) : 1; c = [q[k * 2 - 2] + (q[k * 2] - q[k * 2 - 2]) * f, q[k * 2 - 1] + (q[k * 2 + 1] - q[k * 2 - 1]) * f]; s -= g; if (s <= 0) break; } if (centres.size > 600) centres.clear(); centres.set(t.p, c); } return c; };      // à mi-chemin du trait
    const BP = { r: { nom: "Taille", min: .2, max: 40, pas: .1, aide: "⌥ et la molette la changent aussi, ou + et −" }, d: { nom: "Douceur", min: 0, max: 100, pas: 1, aide: "Le bord : net ou fondu" }, f: { nom: "Force", min: 1, max: 100, pas: 1, aide: "Moins fort : ce qui était dessous se voit encore" } };
    function html() {
      memeImage(); const l = reps(), m = me.mode, K = Z(); if (sel >= l.length) sel = -1; const e = l[sel], n = l.length, ou = prend() ? `${m === "repare" ? `<div class="st-champ"><span>Où prendre</span><div class="st-seg"><button data-rep="seul" class="${me.main ? "" : "on"}" title="Le morceau voisin qui se raccorde le mieux">Tout seul</button><button data-rep="main" class="${me.main ? "on" : ""}" title="L'endroit que je montre">Je montre</button></div></div>` : ""}${main() ? `<button class="st-bout${vise ? " on" : ""}" data-rep="vise" title="Ou ⌥ clic sur l'image">${K.ic("vers")}${vise ? "Cliquer sur l'image…" : src ? "Prendre ailleurs" : "Montrer où prendre"}</button>${src ? K.coche("@rep.fixe", me.fixe, "Repartir chaque fois de cet endroit", "Sinon, l'endroit où l'on prend suit le pinceau") : m === "copie" ? "<p>Rien de montré : le morceau voisin le plus ressemblant sert.</p>" : ""}` : ""}` : "";
      return `<div class="st-quatre">${Object.entries(MODES).map(([k, [nom, t]]) => `<button data-repmode="${k}" class="${m === k ? "on" : ""}">${K.ic(t)}<span>${nom}</span></button>`).join("")}</div><p class="st-dit">${MODES[m][2]}</p>
        ${K.rang("@rep.r")}${K.rang("@rep.d")}${m === "copie" ? K.rang("@rep.f") : ""}${ou}
        ${n ? `<h5 class="st-suivi"><span>${n === 1 ? "Une retouche" : n + " retouches"}</span><button class="pic" data-rep="avant" title="La précédente"${n < 2 ? " disabled" : ""}>‹</button><button class="pic" data-rep="apres" title="La suivante"${n < 2 ? " disabled" : ""}>›</button></h5>${e ? cetteUne(e, K) : "<p>Un rond sur l'image la reprend : la changer, la déplacer, l'ôter.</p>"}
        ${K.coche("@rep.voir", me.voir, "Voir les ronds", "Un rond sur chaque endroit réparé")}<button class="st-bout" data-rep="tout">${K.ic("jette")}Tout retirer</button>` : ""}`;
    }
    function cetteUne(e, K) {
      const P = `rep.${sel}.`; return `<div class="st-cette"><h4>${K.ic(MODES[e.g][1])}<b>${FAITS[e.g]}</b><small>${sel + 1} sur ${reps().length}</small><button class="pic" data-rep="oeil" title="${e.off ? "Montrer" : "Cacher"}">${K.ic(e.off ? "non" : "oeil")}</button><button class="pic" data-rep="ote" title="Retirer (⌫)">${K.ic("jette")}</button></h4>
        ${e.g === "rouge" ? "" : `<div class="st-seg">${["efface", "repare", "copie"].map(g => `<button data-rep="en" data-v="${g}" class="${e.g === g ? "on" : ""}">${MODES[g][0]}</button>`).join("")}</div>`}${e.g === "efface" ? `<button class="st-bout fort" data-rep="autre" title="D'autres morceaux de l'image, tirés au sort">${K.ic("autre")}Autre essai</button>` : e.g === "rouge" ? "" : `<button class="st-bout" data-rep="trouve" title="Le morceau voisin qui se raccorde le mieux. Sur l'image, le second rond se tire à la main">${K.ic("autre")}Prendre ailleurs, tout seul</button>`}
        ${K.rangs(P + "t.r", P + "t.d", P + "f")}</div>`;
    }
    const pris = s => { const q = StudioMasque.points(s.p.slice(0, 6)); return [q[0], q[1]]; };      // d'où part un trait
    function dou(t) {                 // où prendre, pour un trait qui commence
      if (!prend() || !main() || !src) return null; if (!me.fixe && dec) return dec; const a = pris(t); return dec = [r3(src[0] - a[0]), r3(src[1] - a[1])];
    }
    const cherche_ = (t, l) => cherche(E.m, E.img(), pretes(E.m, E.img(), l), t);
    function finit() {                // le bouton de la souris est lâché : ce qui est peint devient une retouche
      const t = cours; cours = null; suite0 = ""; if (!t) return; const m = me.mode; if (m === "copie") { sel = reps().length - 1; montre_ = false; Z().montre(); return; }
      const e = { g: m, t }; if (m === "repare") e.de = de_ || cherche_(t, reps()); change(l => { l.push(e); }, { efface: "Effacer", repare: "Réparer", rouge: "Yeux rouges" }[m]); sel = reps().length - 1; montre_ = false; Z().montre();
    }
    const vue = {
      zone() { const i = E.img(); if (cours && me.mode !== "copie") return { g: "pinceau", t: [cours] }; const l = reps().length ? manque(E.m, i, reps()) : []; return l.length ? { g: "pinceau", t: l.map(e => Object.assign({}, e.t, { f: 100 })) } : null; }, voile: () => true, attend: () => !cours,
      pinceau: () => { const q = pin(); return { r: q.r / 100, d: q.d, f: 100, e: 0, c: 0,
        grossit: k => { q.r = borne(Math.round(q.r * k * 100) / 100, .2, 40); garde(); Z().valeurs(); E.V.peint(); },
        trait: (t, s) => { const u = { p: t.p, r: r3(t.r), d: t.d }; if (s !== suite0) { suite0 = s; de_ = dou(u); if (me.mode === "copie" && !de_) de_ = cherche_(u, reps()); } cours = u; if (me.mode !== "copie") { E.V.peint(); return; } const e = { g: "copie", t: u, de: de_ }; if (q.f < 100) e.f = q.f; change(l => { if (vue.sien === s) l.pop(); l.push(e); vue.sien = s; }, "Copier", s); }, fini: finit }; },
      vise: () => vise, prend: () => prend(), montre([x, y]) { src = [r3(x), r3(y)]; dec = null; vise = false; if (me.mode === "repare" && !me.main) me.main = 1; garde(); Z().montre(); },
      depuis([x, y]) { if (!prend() || !main() || !src) return null; const d = cours ? de_ : me.fixe ? null : dec; return d ? [x + d[0], y + d[1]] : src; },
      reperes: () => cours || !me.voir ? [] : reps().map((e, i) => { const c = centre(e.t); return { i, x: c[0], y: c[1], on: i === sel && montre_, g: e.g, off: !!e.off, nom: FAITS[e.g], de: i === sel && montre_ && e.de ? [c[0] + e.de[0], c[1] + e.de[1]] : null, t: e.t }; }),
      reprend(i) { if (sel === i && montre_) return; sel = i; montre_ = true; const e = choisie(); if (e && e.g !== me.mode) { me.mode = e.g; garde(); } Z().montre(); },
      tire(i, quoi, dx, dy, s) {
        if (s !== suiteB) { suiteB = s; base = JSON.parse(JSON.stringify(reps()[i])); } const e = JSON.parse(JSON.stringify(base)); if (quoi === "de") e.de = [r3(e.de[0] + dx), r3(e.de[1] + dy)]; else { const q = StudioMasque.points(e.t.p); let p = ""; for (let k = 0; k < q.length; k += 2) p += StudioMasque.code(q[k] + dx, q[k + 1] + dy); e.t.p = p; } change(l => { l[i] = e; }, quoi === "de" ? "Prendre ailleurs" : "Déplacer une retouche", s);
      },
    };
    const GESTES = {
      seul: () => { me.main = 0; vise = false; garde(); }, main: () => { me.main = 1; if (!src) vise = true; garde(); }, vise: () => { vise = !vise; }, avant: () => { sel = sel < 0 ? reps().length - 1 : (sel + reps().length - 1) % reps().length; montre_ = true; }, apres: () => { sel = (sel + 1) % reps().length; montre_ = true; },
      autre: () => change(l => { l[sel] = Object.assign({}, l[sel], { n: (l[sel].n || 1) + 1 }); }, "Autre essai"), trouve: () => { const e = choisie(), d = trouveAutre(e); change(l => { l[sel] = Object.assign({}, e, { de: d }); }, "Prendre ailleurs"); montre_ = true; },
      oeil: () => change(l => { const e = Object.assign({}, l[sel]); if (e.off) delete e.off; else e.off = 1; l[sel] = e; }, "Montrer ou cacher"), ote: () => { const i = sel; sel = -1; change(l => { l.splice(i, 1); }, "Retirer une retouche"); }, tout: () => { sel = -1; change((l, r) => { delete r.rep; }, "Retirer les réparations"); },
      en: b => { const e = Object.assign({}, choisie(), { g: b.dataset.v }); if (e.g !== "efface" && !e.de) e.de = cherche_(e.t, reps().slice(0, sel)); change(l => { l[sel] = e; }, MODES[e.g][0]); },
    };
    function trouveAutre(e) {         // un autre endroit que celui d'avant : on fait comme si celui-ci était déjà pris
      const q = StudioMasque.points(e.t.p); let p = ""; const d = e.de || [0, 0]; for (let k = 0; k < q.length; k += 2) p += StudioMasque.code(q[k] + d[0], q[k + 1] + d[1]); return cherche(E.m, E.img(), pretes(E.m, E.img(), reps().slice(0, sel)), e.t, { p, r: e.t.r, d: 0 });
    }
    return {
      traces, lis: k => { const c = k.slice(4); return c === "voir" || c === "fixe" ? me[c] : pin()[c]; }, ecris(k, v) { const c = k.slice(4); if (c === "voir" || c === "fixe") me[c] = v ? 1 : 0; else pin()[c] = v == null ? PINCE[me.mode][c] : v; garde(); E.V.peint(); }, borneDe: k => { const c = k.slice(4); return Object.assign({ def: PINCE[me.mode][c] || 0 }, BP[c]); },
      outil: { nom: "Réparer", trace: "reparer", mis: () => reps().length > 0, html, get vue() { memeImage(); return vue; } },
      clic(b) { const d = b.dataset; if (d.repmode) { me.mode = d.repmode; vise = false; sel = -1; garde(); } else if (d.rep) GESTES[d.rep](b); else return false; Z().montre(); return true; },
      touche(ev) { if (/^(Backspace|Delete)$/.test(ev.key) && choisie()) { GESTES.ote(); Z().montre(); return true; } if (ev.key === "Escape" && (vise || sel >= 0)) { vise = false; sel = -1; Z().montre(); return true; } return false; },
    };
  }
  return { pose, prepare, cherche, comble, voit, cadre, manque, outil };
})();
