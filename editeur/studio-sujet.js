/* Origami Atelier : détourer. Trouver ce qu'on montre sur une photo (une personne, un objet), ôter ou changer le fond, lui faire un contour ou une ombre, glisser un texte derrière lui, le régler à part. Tout se calcule dans cet ordinateur : rien ne part, rien n'est inventé.
   Ce qui le trouve : un petit réseau de neurones de Google (« MagicTouch », Apache 2.0), rangé dans sujet/sujet.bin par outils/sujet.py, et joué ici par la carte graphique. On lui donne l'image et un point, il rend la forme de ce qui s'y trouve.
   Dans la recette, r.suj = {
     p: [[x, y] ou [x, y, 1]], les endroits montrés, en parts de l'image d'origine ; 1 : ce qui est là s'en va ; t: [des traits de pinceau, voir studio-masque.js] ;
     fin: finesse du bord (les cheveux), dec: rentré ou élargi, doux: adouci, net: la couleur de l'ancien fond ôtée du bord, trou: jusqu'où boucher trous et fentes ;
     fond: { g: "" (tel quel), "vide", "uni" (co), "deg" (c1, c2, a), "flou" (f), "nb" (f), "nuit" (f), "image" (s: sa source, n, z, x, y, fl) } ;
     cont: { e: épaisseur, co, g: "rond" ou "taille", tir }, omb: { f, fl, d, a, co, g: "" ou "sol" }, pl: { x, y, z, a, m } où il se pose }
   StudioSujet.pose(m, img, t, r, geo, derriere) → l'image recomposée, ou rien ; masque(m, img, s) → la forme du sujet, ou rien tant qu'elle se cherche ; prepare(m, img, s) attend qu'elle soit prête ; auto(m, img) trouve où montrer. L'outil « Détourer » est dans studio-detourer.js. */
"use strict";
const StudioSujet = (() => {
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), COTE = 2048, GUIDE = 1024, VU = 128, GR = 256;
  const fini = m => new Promise(ok => { const g = m.g, f = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0); g.flush(); const voit = () => { if (m.perdu || !f) { ok(); return; } if (g.clientWaitSync(f, 0, 0) === g.TIMEOUT_EXPIRED) setTimeout(voit, 3); else { g.deleteSync(f); ok(); } }; voit(); });      // la carte graphique a fini, sans figer l'écran

  /* ---------- le réseau ---------- */
  const RANG = `uniform int eL, eH, ec, sL, sH, sc, sn, n; uniform sampler2D B; uniform int bc;
    vec4 lis(int x, int y, int s){ return texelFetch(T, ivec2(x + s % ec * eL, y + s / ec * eH), 0); }
    ivec3 ou(){ ivec2 p = ivec2(gl_FragCoord.xy); return ivec3(p.x % sL, p.y % sH, p.y / sH * sc + p.x / sL); }
`;      // une couche est rangée en carreaux, quatre canaux par carreau
  const CALC = {
    c: `uniform int k, pas, mar, coupe;
      void main(){ ivec3 o = ou(); if (o.z >= sn) { sort = vec4(0.); return; } vec4 r = texelFetch(B, ivec2(k * k * n * 4, o.z), 0);
        for (int j = 0; j < k; j++) for (int i = 0; i < k; i++) { int x = o.x * pas - mar + i, y = o.y * pas - mar + j, c = (j * k + i) * n * 4; if (x < 0 || y < 0 || x >= eL || y >= eH) continue;
          for (int q = 0; q < n; q++) { vec4 a = lis(x, y, q); r += a.x * texelFetch(B, ivec2(c, o.z), 0) + a.y * texelFetch(B, ivec2(c + 1, o.z), 0) + a.z * texelFetch(B, ivec2(c + 2, o.z), 0) + a.w * texelFetch(B, ivec2(c + 3, o.z), 0); c += 4; } }
        sort = coupe == 6 ? clamp(r, 0., 6.) : coupe == 1 ? max(r, 0.) : r; }`,
    p: `uniform int k, pas, mar, coupe;
      void main(){ ivec3 o = ou(); if (o.z >= sn) { sort = vec4(0.); return; } vec4 r = texelFetch(B, ivec2(k * k, o.z), 0);
        for (int j = 0; j < k; j++) for (int i = 0; i < k; i++) { int x = o.x * pas - mar + i, y = o.y * pas - mar + j; if (x < 0 || y < 0 || x >= eL || y >= eH) continue; r += lis(x, y, o.z) * texelFetch(B, ivec2(j * k + i, o.z), 0); }
        sort = coupe == 6 ? clamp(r, 0., 6.) : coupe == 1 ? max(r, 0.) : r; }`,
    "+": `void main(){ ivec2 p = ivec2(gl_FragCoord.xy); sort = texelFetch(T, p, 0) + texelFetch(B, p, 0); }`,
    j: `void main(){ ivec3 o = ou(); if (o.z >= sn) { sort = vec4(0.); return; } if (o.z < n) sort = lis(o.x, o.y, o.z); else { int s = o.z - n; sort = texelFetch(B, ivec2(o.x + s % bc * eL, o.y + s / bc * eH), 0); } }`,
    m: `void main(){ ivec3 o = ou(); if (o.z >= sn) { sort = vec4(0.); return; } vec4 r = vec4(0.); for (int y = 0; y < eH; y++) for (int x = 0; x < eL; x++) r += lis(x, y, o.z); sort = r / float(eL * eH); }`,
    x: `void main(){ ivec3 o = ou(); if (o.z >= sn) { sort = vec4(0.); return; } sort = lis(o.x, o.y, o.z) / (1. + exp(-texelFetch(B, ivec2(o.z % bc, o.z / bc), 0))); }`,
    z: `void main(){ ivec3 o = ou(); if (o.z >= sn) { sort = vec4(0.); return; } vec2 p = (vec2(o.xy) + .5) * .5 - .5, f = fract(p); ivec2 a = ivec2(floor(p)), b = min(a + 1, ivec2(eL, eH) - 1); a = max(a, ivec2(0)); sort = mix(mix(lis(a.x, a.y, o.z), lis(b.x, a.y, o.z), f.x), mix(lis(a.x, b.y, o.z), lis(b.x, b.y, o.z), f.x), f.y); }`,
    s: `void main(){ sort = vec4(vec3(1. / (1. + exp(-texelFetch(T, ivec2(gl_FragCoord.xy), 0).r))), 1.); }`,
  };
  const ENTREE = `uniform vec4 rect; uniform vec2 dimi; uniform vec4 pts[4]; uniform int np; void main(){ vec3 c = nu(texture(T, (rect.xy + uv * rect.zw) / dimi)); float k = 0.; for (int i = 0; i < np; i++) if (distance(gl_FragCoord.xy, pts[i].xy) < 3.5) k = 1.; sort = vec4(c, k); }`;
  let fichier = null;
  const lisFichier = () => fichier || (fichier = (async () => { const r = await fetch("sujet/sujet.bin"); if (!r.ok) throw new Error("ce qui reconnaît les formes n'est pas arrivé"); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(4, true); if (String.fromCharCode(...new Uint8Array(b, 0, 4)) !== "OSJ1") throw new Error("ce qui reconnaît les formes est abîmé"); return { plan: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), nombres: new Uint16Array(b, 8 + n) }; })().catch(e => { fichier = null; throw e; }));
  const colonnes = C => Math.ceil(Math.sqrt(Math.ceil(C / 4)));
  async function reseau(m) {          // ses nombres chez la carte graphique, une fois par studio
    if (m.reseau) return m.reseau; const F = await lisFichier(); if (m.reseau) return m.reseau; const g = m.g; if (!g.getExtension("EXT_color_buffer_float") && !g.getExtension("EXT_color_buffer_half_float")) throw new Error("la carte graphique de cet ordinateur ne sait pas faire ce calcul");
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    const poids = F.plan.ops.map(o => { if (!o.t) return null; const [d, l, h] = o.t, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.NEAREST], [g.TEXTURE_MAG_FILTER, g.NEAREST], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, l, h, 0, g.RGBA, g.HALF_FLOAT, F.nombres, d); return { t, l, h }; });
    const dernier = new Map(); F.plan.ops.forEach((o, i) => { dernier.set(o.a, i); if (o.b != null) dernier.set(o.b, i); });
    return m.reseau = { cote: F.plan.cote, petit: m.surface(VU, VU), cherche(img, rect, pts) {      // la forme de ce qui est à ces points, dans ce morceau de l'image : une surface, rouge = sûr que c'en est
      const P = F.plan, K = P.cote, T = new Map(), e = m.cible(K, K); m.passe("sj-entree", e, { T: img, rect, dimi: [img.l, img.h], pts: new Float32Array(Array.from({ length: 4 }, (_, i) => pts[i] ? [(pts[i][0] * img.l - rect[0]) / rect[2] * K, (pts[i][1] * img.h - rect[1]) / rect[3] * K, 0, 0] : [-99, -99, 0, 0]).flat()), np: pts.length }, ENTREE);
      T.set(P.entree, { s: e, L: K, H: K, C: 4 }); let fin = null;
      P.ops.forEach((o, i) => {
        const a = T.get(o.a), b = o.b != null ? T.get(o.b) : null, sc = colonnes(o.C), sn = Math.ceil(o.C / 4), dernier_ = o.r === P.sortie, s = dernier_ ? m.surface(o.L, o.H) : m.cible(sc * o.L, Math.ceil(sn / sc) * o.H);
        m.passe("sj-" + o.o, s, { T: a.s, B: poids[i] || b && b.s, eL: a.L, eH: a.H, ec: colonnes(a.C), sL: o.L, sH: o.H, sc, sn, n: Math.ceil(a.C / 4), bc: b ? colonnes(b.C) : 1, k: o.k, pas: o.s, mar: o.m, coupe: o.f === "6" ? 6 : o.f === "r" ? 1 : 0 }, RANG + CALC[o.o]);
        for (const k of [o.a, o.b]) if (k != null && dernier.get(k) === i) { const x = T.get(k); if (x) { m.rends(x.s); T.delete(k); } } if (dernier_) fin = s; else T.set(o.r, { s, L: o.L, H: o.H, C: o.C });
      }); return fin;
    } };
  }
  const PETIT = `uniform sampler2D Q; uniform vec4 qr; float moy(sampler2D t, vec2 p, float e){ return (texture(t, p + vec2(-e, -e)).r + texture(t, p + vec2(e, -e)).r + texture(t, p + vec2(-e, e)).r + texture(t, p + vec2(e, e)).r) * .25; } void main(){ vec2 p = (uv - qr.xy) / max(qr.zw, vec2(1e-6)); bool d = qr.z > 0. && all(greaterThanEqual(p, vec2(0.))) && all(lessThanEqual(p, vec2(1.))); sort = vec4(moy(T, uv, .002), d ? moy(Q, p, .002) : 0., 0., 1.); }`;
  async function regarde(m, N, A, Q, qr) { m.passe("sj-petit", N.petit, { T: A, Q: Q || A, qr: qr || [0, 0, 0, 0] }, PETIT); await fini(m); return m.lisDe(N.petit, new Uint8Array(VU * VU * 4)); }      // deux formes en petit, à lire ici

  /* ---------- un endroit montré → la forme de ce qui s'y trouve ---------- */
  const la = (v, p) => v[(borne(Math.floor(p[1] * VU), 0, VU - 1) * VU + borne(Math.floor(p[0] * VU), 0, VU - 1)) * 4] / 255;
  function boite(v, c) { let a = VU, b = VU, d = -1, e = -1; for (let y = 0; y < VU; y++) for (let x = 0; x < VU; x++) if (v[(y * VU + x) * 4 + c] > 127) { if (x < a) a = x; if (x > d) d = x; if (y < b) b = y; if (y > e) e = y; } return d < 0 ? null : [a / VU, b / VU, (d + 1) / VU, (e + 1) / VU]; }
  function seul(v, c, p) {             // les miettes, loin de ce qu'on montre, s'en vont : rend où garder la forme (en petit), ou rien s'il n'y a rien à ôter
    const de = new Int32Array(VU * VU), t = [0], x0 = borne(Math.floor(p[0] * VU), 0, VU - 1), y0 = borne(Math.floor(p[1] * VU), 0, VU - 1), pile = []; let n = 0, perdu = 0;
    for (let i = 0; i < de.length; i++) { if (de[i] || v[i * 4 + c] < 96) continue; de[i] = ++n; t[n] = 0; pile.push(i); while (pile.length) { const k = pile.pop(), x = k % VU; t[n]++; for (const q of [k - VU, k + VU, x ? k - 1 : -1, x < VU - 1 ? k + 1 : -1]) if (q >= 0 && q < de.length && !de[q] && v[q * 4 + c] >= 96) { de[q] = n; pile.push(q); } } }
    if (!n) return null; let la_ = 0; for (let d = 0; d < 4 && !la_; d++) for (let y = Math.max(0, y0 - d); y <= Math.min(VU - 1, y0 + d) && !la_; y++) for (let x = Math.max(0, x0 - d); x <= Math.min(VU - 1, x0 + d) && !la_; x++) la_ = de[y * VU + x]; if (!la_) la_ = t.indexOf(Math.max(...t)); const garde = t.map((a, i) => i && (i === la_ || a > t[la_] * .12));
    const K = new Uint8ClampedArray(VU * VU * 4); for (let y = 0; y < VU; y++) for (let x = 0; x < VU; x++) { const i = y * VU + x; if (!garde[de[i]]) { if (v[i * 4 + c] > 12) perdu++; continue; } for (let b = Math.max(0, y - 3); b <= Math.min(VU - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(VU - 1, x + 3); a++) K[(b * VU + a) * 4] = 255; } for (let i = 3; i < K.length; i += 4) K[i] = 255;
    return perdu ? K : null;
  }
  function comble(v, trou) {           // les trous et les creux étroits à boucher : rend ce qu'il faut ajouter (en petit), ou rien
    const n = GR * GR, R = 1 + trou * trou * GR * .05, loin = f => { const d = new Float32Array(n), r2 = Math.SQRT2; for (let i = 0; i < n; i++) d[i] = f(i) ? 0 : 1e6; for (let y = 0; y < GR; y++) for (let x = 0; x < GR; x++) { const i = y * GR + x; if (x) d[i] = Math.min(d[i], d[i - 1] + 1); if (y) { d[i] = Math.min(d[i], d[i - GR] + 1); if (x) d[i] = Math.min(d[i], d[i - GR - 1] + r2); if (x < GR - 1) d[i] = Math.min(d[i], d[i - GR + 1] + r2); } } for (let y = GR - 1; y >= 0; y--) for (let x = GR - 1; x >= 0; x--) { const i = y * GR + x; if (x < GR - 1) d[i] = Math.min(d[i], d[i + 1] + 1); if (y < GR - 1) { d[i] = Math.min(d[i], d[i + GR] + 1); if (x < GR - 1) d[i] = Math.min(d[i], d[i + GR + 1] + r2); if (x) d[i] = Math.min(d[i], d[i + GR - 1] + r2); } } return d; };
    const plein = new Uint8Array(n); let aire = 0; for (let i = 0; i < n; i++) if (v[i * 4] > 127) { plein[i] = 1; aire++; } if (!aire) return null; const D = loin(i => plein[i]), E = loin(i => D[i] > R), clos = new Uint8Array(n); for (let i = 0; i < n; i++) clos[i] = plein[i] || E[i] > R ? 1 : 0;      // on élargit, puis on rentre d'autant : les fentes restent fermées
    const vu = new Uint8Array(n), pile = [], max = trou * trou * aire * .5; for (let i = 0; i < n; i++) { if (clos[i] || vu[i]) continue; const l = [i]; let bord = false; vu[i] = 1; pile.push(i); while (pile.length) { const k = pile.pop(), x = k % GR, y = (k - x) / GR; if (!x || !y || x === GR - 1 || y === GR - 1) bord = true; for (const q of [k - GR, k + GR, x ? k - 1 : -1, x < GR - 1 ? k + 1 : -1]) if (q >= 0 && q < n && !vu[q] && !clos[q]) { vu[q] = 1; l.push(q); pile.push(q); } } if (!bord && l.length <= max) for (const q of l) clos[q] = 2; }
    const K = new Uint8ClampedArray(n * 4); let oui = 0; for (let i = 0; i < n; i++) { K[i * 4 + 3] = 255; if (!clos[i] || plein[i]) continue; oui++; const x = i % GR, y = (i - x) / GR; for (let b = Math.max(0, y - 1); b <= Math.min(GR - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(GR - 1, x + 1); a++) { const q = b * GR + a; if (clos[q]) K[q * 4] = 255; } } return oui ? K : null;
  }
  const COMBLE = `uniform sampler2D K; void main(){ sort = vec4(vec3(max(texture(T, uv).r, smoothstep(.15, .85, texture(K, uv).r))), 1.); }`;      // un peu adouci : le bord fin s'y recale
  const SEUL = `uniform sampler2D K; void main(){ sort = vec4(vec3(texture(T, uv).r * texture(K, uv).r), 1.); }`;
  function sansMiettes(m, r, c, p) { const K = seul(r.v, c, p); if (!K) return r; const t = document.createElement("canvas"); t.width = t.height = VU; t.getContext("2d").putImageData(new ImageData(K, VU, VU), 0, 0); const k = m.image(t, VU, VU, { video: 1 }), s = m.surface(r.s.l, r.s.h); m.passe("sj-seul", s, { T: r.s, K: k }, SEUL); m.oublie(k); m.oublie(r.s); r.s = s; const w = new Uint8Array(r.v.length); for (let i = 0; i < w.length; i += 4) w[i + c] = Math.min(r.v[i + c], K[i]); r.b = boite(w, c); return r; }
  async function pres(m, r, p, img) {  // vu de près, en petit mais en entier : les miettes s'y trient mieux
    const N = await reseau(m), q = r.r, W = img.l, H = img.h; m.passe("copie", N.petit, { T: r.s }); await fini(m); if (m.perdu || !img.t) return null; r.v = m.lisDe(N.petit, new Uint8Array(VU * VU * 4)); sansMiettes(m, r, 0, [(p[0] * W - q[0]) / q[2], (p[1] * H - q[1]) / q[3]]); const b = r.b || boite(r.v, 0); r.b = b && [(q[0] + b[0] * q[2]) / W, (q[1] + b[1] * q[3]) / H, (q[0] + b[2] * q[2]) / W, (q[1] + b[3] * q[3]) / H]; return r;
  }
  async function forme(m, img, p) {   // d'abord toute l'image, puis de près
    const N = await reseau(m), W = img.l, H = img.h, tout = [0, 0, W, H], A = N.cherche(img, tout, [p]), v = await regarde(m, N, A); if (m.perdu || !img.t) return null; const b = boite(v, 0), sur = la(v, p); let r = { s: A, r: tout, b, sur, v }; if (!b) return r; const sans = (r, c, q) => sansMiettes(m, r, c, q || p);
    const gx = Math.max(.03, (b[2] - b[0]) * .18), gy = Math.max(.03, (b[3] - b[1]) * .18), x0 = Math.max(0, b[0] - gx) * W, y0 = Math.max(0, b[1] - gy) * H, x1 = Math.min(1, b[2] + gx) * W, y1 = Math.min(1, b[3] + gy) * H, c = Math.max(x1 - x0, y1 - y0), l = Math.round(Math.min(W, Math.max(x1 - x0, c * .75))), h = Math.round(Math.min(H, Math.max(y1 - y0, c * .75)));
    if (l * h > .85 * W * H || l < 24 || h < 24) return sans(r, 0); const q = [Math.round(borne((x0 + x1 - l) / 2, 0, W - l)), Math.round(borne((y0 + y1 - h) / 2, 0, H - h)), l, h]; if (p[0] * W < q[0] || p[1] * H < q[1] || p[0] * W > q[0] + l || p[1] * H > q[1] + h) return sans(r, 0);
    const Q = N.cherche(img, q, [p]), w = await regarde(m, N, A, Q, [q[0] / W, q[1] / H, l / W, h / H]); if (m.perdu || !img.t) return null; let i = 0, u = 0; for (let k = 0; k < w.length; k += 4) { const a = w[k] > 127, z = w[k + 1] > 127; if (a && z) i++; if (a || z) u++; }
    if (i / Math.max(1, u) >= .7) { m.oublie(A); return pres(m, { s: Q, r: q, sur, v: w }, p, img); } m.oublie(Q); return sans(r, 0);      // de près, il voit autre chose : on garde ce qu'il voyait d'ensemble
  }
  const cle = p => p[0] + "," + p[1];
  function chez(m, img) {             // ce qu'on sait déjà de cette image
    const V = img.sujet; if (V) { if (V.neuf) { V.neuf = false; V.P.forEach(x => m.oublie(x.s)); V.P.clear(); if (V.vu) m.oublie(V.vu.s); V.vu = null; V.rate = ""; } return V; } const X = img.sujet = { P: new Map(), etapes: {}, chantier: null, rate: "", tour: 0 }; (img.suite || (img.suite = [])).push(() => { X.P.forEach(x => m.oublie(x.s)); for (const k in X.etapes) m.oublie(X.etapes[k].s); if (X.vu) m.oublie(X.vu.s); img.sujet = null; }); return X;
  }
  const manque = (m, img, s) => s && img && img.t && !img.vif ? (s.p || []).filter(p => !chez(m, img).P.has(cle(p))) : [];
  function autre(img) { const X = img && img.sujet; if (!X) return; X.neuf = true; for (const k in X.etapes) X.etapes[k].sig = null; }      // la même surface, mais une autre image de la vidéo dedans : ce qu'on savait ne vaut plus
  async function prepare(m, img, s) { // toutes les formes de cette recette, l'une après l'autre
    if (!s || !img || !img.t) return false; const X = chez(m, img); while (X.chantier) { await X.chantier.catch(() => {}); if (!img.t) return false; } if (!manque(m, img, s).length) return false; let faits = 0;
    const travail = (async () => { for (const p of manque(m, img, s)) { const x = await forme(m, img, p); if (!x || m.perdu || !img.t) return; x.vu = ++X.tour; X.P.set(cle(p), x); faits++; if (X.P.size > 24) { const v = [...X.P].sort((a, b) => a[1].vu - b[1].vu)[0]; if (!(s.p || []).some(q => cle(q) === v[0])) { m.oublie(v[1].s); X.P.delete(v[0]); } } } X.rate = ""; })();
    X.chantier = travail; try { await travail; } catch (e) { X.rate = e.message || String(e); throw e; } finally { X.chantier = null; } if (faits && m.surPiece && img.t) m.surPiece(img); return faits > 0;
  }

  /* le sujet, sans qu'on le montre : on essaie une grille de points ; la bonne réponse revient souvent, et se tient vers le milieu */
  async function auto(m, img, dit) {  // dit(de 0 à 1) : où il en est
    const N = await reseau(m), K = 5, l = [], t0 = performance.now(), G = Array.from({ length: K * K }, (_, i) => [(i % K + .5) / K, (Math.floor(i / K) + .5) / K]).sort((a, b) => Math.hypot(a[0] - .5, a[1] - .5) - Math.hypot(b[0] - .5, b[1] - .5)); let faits = 0;
    for (const p of G) { if (faits >= 13 && performance.now() - t0 > 7000) break; if (dit) dit(faits / G.length); faits++; const A = N.cherche(img, [0, 0, img.l, img.h], [p]), v = await regarde(m, N, A); m.oublie(A); if (m.perdu || !img.t) return null; if (la(v, p) >= .4) l.push({ p, v }); }
    const bons = l.map(o => { let n = 0, c = 0, sx = 0, sy = 0, bord = 0; for (let y = 0; y < VU; y++) for (let x = 0; x < VU; x++) { const a = o.v[(y * VU + x) * 4]; if (a > 127) { n++; c += a; sx += x; sy += y; if (!y || y < VU / 2 && (!x || x === VU - 1)) bord++; } } return Object.assign(o, { n, aire: n / VU / VU, conf: c / 255 / Math.max(1, n), x: sx / Math.max(1, n) / VU, y: sy / Math.max(1, n) / VU, bord: bord / (2 * VU) }); }).filter(o => o.aire > .004);
    if (!bons.length) return null; const pareil = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k += 16) { const x = a[k] > 127, y = b[k] > 127; if (x && y) i++; if (x || y) u++; } return i / Math.max(1, u) > .6; };
    for (const o of bons) { o.voix = bons.filter(q => pareil(o.v, q.v)).length; o.note = o.conf ** 2 * Math.exp(-(((o.x - .5) / .4) ** 2 + ((o.y - .5) / .5) ** 2) / 2) * Math.min(1, o.voix / Math.max(1, o.aire * faits)) * (1 - o.bord) ** 1.5 * Math.sqrt(Math.min(1, o.aire / .03)) * (o.aire < .75 ? 1 : .3) * (.6 + .4 * Math.min(1, o.voix / 8)); }
    const o = bons.sort((a, b) => b.note - a.note)[0], c = coeur(o.v, o.p), A = N.cherche(img, [0, 0, img.l, img.h], [c]), v = await regarde(m, N, A); m.oublie(A); if (m.perdu || !img.t) return null; return [pareil(v, o.v) ? c : o.p];      // au creux de la forme, il peut voir autre chose (le pantalon, et plus la personne) : on reste alors où il l'a trouvée
  }
  function coeur(v, p) {              // l'endroit le plus au creux de la forme, près de son milieu : là, le réseau ne se trompe pas de chose
    const R = Math.round(VU * .03); let mieux = -1, r = p, sx = 0, sy = 0, n = 0; for (let y = 0; y < VU; y++) for (let x = 0; x < VU; x++) if (v[(y * VU + x) * 4] > 127) { sx += x; sy += y; n++; } sx /= n; sy /= n;
    for (let y = 2; y < VU - 2; y += 2) for (let x = 2; x < VU - 2; x += 2) { if (v[(y * VU + x) * 4] < 200) continue; let s = 0; for (const [a, b] of [[-R, 0], [R, 0], [0, -R], [0, R], [-R, -R], [R, R], [R, -R], [-R, R], [-2 * R, 0], [2 * R, 0], [0, 2 * R], [0, -2 * R]]) s += v[(borne(y + b, 0, VU - 1) * VU + borne(x + a, 0, VU - 1)) * 4]; s = s / 255 - Math.hypot(x - sx, y - sy) / VU * 6; if (s > mieux || mieux < 0 && s > -99 && mieux === -1) { mieux = s; r = [(x + .5) / VU, (y + .5) / VU]; } } return r.map(c => Math.round(c * 1e4) / 1e4);
  }

  /* ---------- du brouillon de forme au bord fin ---------- */
  const JOINT = `uniform sampler2D Q; uniform vec4 qr; uniform bool e; void main(){ vec2 p = (uv - qr.xy) / qr.zw; float a = texture(T, uv).r, k = all(greaterThanEqual(p, vec2(0.))) && all(lessThanEqual(p, vec2(1.))) ? texture(Q, p).r : 0.; sort = vec4(vec3(e ? min(a, 1. - k) : max(a, k)), 1.); }`;
  /* filtre guidé en couleur (He, 2013) : autour de chaque point du bord, la droite qui passe le mieux de la couleur à la forme. Les sommes se font d'un coup, en pleine précision */
  const COEF = `uniform sampler2D I, G; uniform float ray, eps, lod; uniform vec2 dim; void main(){ float g = texture(G, uv).r; if (g < .002 || g > .998) { sort = vec4(0., 0., 0., g); return; }
    vec3 c = nu(textureLod(I, uv, lod)), mI = vec3(0.), Ip = vec3(0.); float mp = 0., s = 0.; mat3 V = mat3(0.); float h = hasard(gl_FragCoord.xy) * 6.2831853;
    for (int i = 0; i < 48; i++) { float r = sqrt((float(i) + .5) / 48.) * 2.3, a = float(i) * 2.3999632 + h; vec2 q = uv + vec2(cos(a), sin(a)) * r * ray / dim; float w = exp(-r * r * .5), p = clamp((textureLod(T, q, 0.).r - .5) * 1.5 + .5, 0., 1.); vec3 d = nu(textureLod(I, q, lod)) - c; s += w; mI += w * d; mp += w * p; Ip += w * p * d; V += w * outerProduct(d, d); }
    mI /= s; mp /= s; Ip = Ip / s - mI * mp; V = V / s - outerProduct(mI, mI) + mat3(eps); vec3 k = inverse(V) * Ip; sort = vec4(k, mp - dot(k, mI + c)); }`;
  const FIN = `uniform sampler2D I, C, G; void main(){ float a = smoothstep(.08, .92, dot(texture(C, uv).rgb, nu(texture(I, uv))) + texture(C, uv).a), g = texture(G, uv).r; a = mix(a, 1., smoothstep(.97, .999, g)) * smoothstep(.001, .03, g); sort = vec4(vec3(a), 1.); }`;
  const SUITE = `uniform sampler2D D, O, Mk; uniform float dec, doux; uniform bool aMk; void main(){ float a = doux > 0. ? texture(O, uv).r : texture(T, uv).r; if (dec != 0.) { float d = texture(D, uv).r; a = dec < 0. ? min(a, smoothstep(.72, .94, d)) : max(a, smoothstep(.06, .28, d)); } if (aMk) { vec2 k = texture(Mk, uv).rg; a = a * k.g + k.r; } sort = vec4(vec3(a), 1.); }`;
  function etape(m, X, nom, sig, L, H, fait) { let e = X.etapes[nom]; if (e && e.sig === sig) return e.s; if (!e) e = X.etapes[nom] = { s: m.surface(L, H) }; fait(e.s); e.sig = sig; return e.s; }
  function masque(m, img, s) {
    if (!s || !img || !img.t) return null; const X = chez(m, img), F_ = img.vif, p = F_ ? F_.l || [] : s.p || [], t = (s.t || []).filter(x => x && x.p); if (F_ ? !F_.l : !p.length && !t.length) return null; if (X.rate || manque(m, img, s).length) { if (!X.rate && !X.chantier) prepare(m, img, s).catch(e => { console.warn("détourer", e); if (m.surRate) m.surRate(e); }); return null; }
    const k = Math.min(1, COTE / Math.max(img.l, img.h)), L = Math.max(1, Math.round(img.l * k)), H = Math.max(1, Math.round(img.h * k)), T = Math.max(L, H), fin = (s.fin == null ? 35 : s.fin) / 100, trou = p.length ? (s.trou || 0) / 100 : 0, a = (F_ ? F_.cle : p.map(q => q.join(",")).join(" ")) + (trou ? "|t" + trou : "");
    const B = etape(m, X, "brut", a, L, H, v => { StudioMasque.vide(m, v, [0, 0, 0, 1]); const o = [v, m.cible(L, H)]; let ici = 0; for (const q of p) { const f = F_ ? q : X.P.get(cle(q)); f.vu = ++X.tour; m.passe("sj-joint", o[1 - ici], { T: o[ici], Q: f.s, qr: [f.r[0] / img.l, f.r[1] / img.h, f.r[2] / img.l, f.r[3] / img.h], e: !!q[2] }, JOINT); ici = 1 - ici; } if (ici) m.passe("copie", v, { T: o[1] }); m.rends(o[1]); if (!trou) return;
      const P = m.surface(GR, GR); m.passe("sj-petit", P, { T: v, Q: v, qr: [0, 0, 0, 0] }, PETIT); const K = comble(m.lisDe(P, new Uint8Array(GR * GR * 4)), trou); m.oublie(P); if (!K) return; const c = document.createElement("canvas"); c.width = c.height = GR; c.getContext("2d").putImageData(new ImageData(K, GR, GR), 0, 0); const i = m.image(c, GR, GR, { video: 1 }), w = m.cible(L, H); m.passe("sj-comble", w, { T: v, K: i }, COMBLE); m.passe("copie", v, { T: w }); m.oublie(i); m.rends(w); });
    const F = !fin || !p.length ? B : etape(m, X, "fin", a + "|" + fin, L, H, v => {
      const z = Math.min(1, GUIDE / T), l = Math.max(1, Math.round(L * z)), h = Math.max(1, Math.round(H * z)), ray = Math.max(l, h) * (.0012 + .008 * fin), petit = m.reduit(B, l, h), G = m.flou(petit, ray * 1.3), C0 = m.cible(l, h), lod = Math.max(0, Math.log2(img.l / l));
      m.passe("sj-coef", C0, { T: petit, I: img, G, ray, eps: 2e-4, lod, dim: [l, h] }, COEF); const C = m.flou(C0, Math.max(1, ray * .8)), G2 = m.flou(petit, Math.max(l, h) * .006); m.passe("sj-fin", v, { T: B, I: img, C, G: G2 }, FIN); [petit, G, C0, C, G2].forEach(m.rends);
    });
    if (!s.dec && !s.doux && !t.length) return F; const Mk = t.length ? StudioMasque.donne(m, img, t) : null;
    return etape(m, X, "tout", [a, fin, s.dec || 0, s.doux || 0, t.map(x => [x.p, x.r, x.d, x.f, x.e, x.c].join()).join(" ")].join("|"), L, H, v => { const D = s.dec ? m.flou(F, Math.max(.6, Math.abs(s.dec) / 100 * T * .012)) : null, O = s.doux ? m.flou(F, Math.max(.4, s.doux / 100 * T * .012)) : null; m.passe("sj-suite", v, { T: F, D: D || undefined, O: O || undefined, Mk: Mk || undefined, aMk: !!Mk, dec: s.dec || 0, doux: s.doux || 0 }, SUITE); m.rends(D); m.rends(O); });
  }
  const boiteDe = (m, img, s) => { if (img && img.vif) return img.vif.b; const X = img && img.sujet, l = (s.p || []).filter(p => !p[2]).map(p => X && X.P.get(cle(p))).filter(x => x && x.b).map(x => x.b).concat((s.t || []).filter(t => t && t.p && !t.e).map(t => StudioMasque.etendue(t, img.l, img.h).map((v, i) => borne(v / (i % 2 ? img.h : img.l), 0, 1)))); return l.length ? [Math.min(...l.map(b => b[0])), Math.min(...l.map(b => b[1])), Math.max(...l.map(b => b[2])), Math.max(...l.map(b => b[3]))] : null; };      // où il est, en parts de l'image

  /* ---------- recomposer l'image : le fond, l'ombre, le contour, le sujet ---------- */
  const DANS = `uniform float glent; uniform vec2 gasp; uniform mat3 gM; vec2 dansImage(vec2 u){ vec3 q = gM * vec3(u, 1.); vec2 p = q.xy / q.z; if (glent != 0.) { vec2 r = p * gasp; p *= (1. + glent * dot(r, r)) / (1. + max(0., glent)); } return p * .5 + .5; }\n`;
  const COUPE = DANS + `uniform sampler2D M; uniform bool fond; void main(){ vec4 o = texture(T, uv); float a = texture(M, dansImage(uv)).r * o.a; if (fond) a = o.a - a; sort = vec4(nu(o) * a, a); }`;
  /* au bord, un point mêle le sujet et l'ancien fond : on retrouve la couleur du seul sujet d'après ses voisins (Forte, 2021) */
  const NET = `uniform sampler2D O, A, B; uniform float net; void main(){ float a = texture(T, uv).a; vec4 f = texture(A, uv), b = texture(B, uv); vec3 i = nu(texture(O, uv)), F = f.rgb / (f.a + 1e-4), K = b.rgb / (b.a + 1e-4); vec3 c = a > .999 ? i : mix(i, clamp(F + a * (i - a * F - (1. - a) * K), 0., 1.), net); sort = vec4(c * a, a); }`;
  const PLACE = `uniform vec2 dim, c, d; uniform float z, a; uniform bool mir; void main(){ vec2 p = (uv - c - d) * dim; float k = cos(a), s = sin(a); p = vec2(k * p.x + s * p.y, k * p.y - s * p.x) / z; if (mir) p.x = -p.x; p = p / dim + c; vec2 b = step(vec2(0.), p) * step(p, vec2(1.)); sort = texture(T, p) * b.x * b.y; }`;
  const FOND = `uniform sampler2D A, B, P; uniform int g; uniform vec3 c1, c2; uniform float f, a; uniform vec2 dim, c, ech, ou; uniform bool ro; void main(){ vec4 o = texture(T, uv), r = o;
      if (g == 1) r = vec4(0.); else if (g == 2) r = vec4(c1, 1.);
      else if (g == 3) { vec2 p = (uv - (ro ? c : vec2(.5))) * dim, n = vec2(cos(a), sin(a)); float t = ro ? length(p) / (max(dim.x, dim.y) * .62) : dot(p, n) / (abs(n.x) * dim.x + abs(n.y) * dim.y) + .5; r = vec4(mix(c1, c2, smoothstep(0., 1., t)) + (hasard(gl_FragCoord.xy) - .5) / 255., 1.); }
      else if (g == 4) { vec4 x = texture(A, uv) + texture(B, uv) * .004; r = vec4(x.rgb / max(x.a, 1e-5), 1.) * o.a; }
      else if (g == 5) { vec3 x = nu(o); r = vec4(mix(x, vec3(versEcran(clarte(versLin(x)))), f) * o.a, o.a); } else if (g == 6) r = vec4(o.rgb * mix(1., .05, f), o.a);
      else if (g == 7) r = texture(P, (uv - .5) * ech + .5 + ou); sort = r; }`;
  const GERME = `void main(){ float a = texture(T, uv).a; sort = a > .5 ? vec4(gl_FragCoord.xy, a, 1.) : vec4(-9999., -9999., 0., 1.); }`, SAUT = `uniform int pas; void main(){ ivec2 p = ivec2(gl_FragCoord.xy), t = textureSize(T, 0); vec4 m = vec4(-9999., -9999., 0., 1.); float d = 1e12; for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 q = p + ivec2(i, j) * pas; if (q.x < 0 || q.y < 0 || q.x >= t.x || q.y >= t.y) continue; vec4 s = texelFetch(T, q, 0); if (s.x < -9000.) continue; vec2 v = gl_FragCoord.xy - s.xy; float e = dot(v, v); if (e < d) { d = e; m = s; } } sort = m; }`, LOIN = `void main(){ vec4 s = texelFetch(T, ivec2(gl_FragCoord.xy), 0); sort = vec4(s.x < -9000. ? 9999. : length(gl_FragCoord.xy - s.xy) + .5 - s.z); }`;      // à quelle distance du sujet (Rong, 2006)
  const TOUT = `uniform sampler2D S, D, O; uniform vec3 cc, oc; uniform vec4 om; uniform vec3 sol; uniform vec2 dim, ced; uniform float q, e, kd, tir; uniform bool aC, aO, taille;
    float bosse(vec2 p){ vec2 i = floor(p), f = fract(p); float s = step(f.x + f.y, 1.), a = hasard(i + vec2(1., 0.)), b = hasard(i + vec2(0., 1.)), c = hasard(s > .5 ? i : i + 1.); return s > .5 ? c + (a - c) * f.x + (b - c) * f.y : c + (b - c) * (1. - f.x) + (a - c) * (1. - f.y); }      // des facettes : le bord se plie au lieu d'onduler
    void main(){ vec4 r = texture(T, uv), s = texture(S, uv);
      if (aO) { float k; if (sol.z > .5) { float h = (uv.y - sol.x) * dim.y / (om.y * q); vec2 p = vec2(uv.x - h * om.x * q / dim.x, sol.x - h * q / dim.y); k = h < 0. || any(lessThan(p, vec2(0.))) || any(greaterThan(p, vec2(1.))) ? 0. : texture(O, p).a * mix(1., .35, clamp(h / sol.y, 0., 1.)); } else k = texture(O, uv - om.xy * q / dim).a; k *= om.z; r = r * (1. - k) + vec4(oc * k, k); }
      if (aC) { float d = texture(D, uv).r * kd, x = e; if (taille) x *= .35 + 1.15 * bosse(uv * dim / (q * .085) + tir * 17.3); float k = smoothstep(x + .9, x - .9, d); r = r * (1. - k) + vec4(cc * k, k); }
      sort = r * (1. - s.a) + s; }`;
  const COUL = h => [1, 3, 5].map(i => parseInt((h || "#000000").substr(i, 2), 16) / 255), SORTES = { "": 0, vide: 1, uni: 2, deg: 3, flou: 4, nb: 5, nuit: 6, image: 7 };
  const place = s => { const p = s.pl; return p && (p.x || p.y || p.a || p.m || p.z != null && p.z !== 100) ? p : null; };
  const change = s => !!(s && !s.off && (s.fond && s.fond.g || s.cont && s.cont.e || s.omb && s.omb.f || place(s)));      // cette recette change-t-elle quelque chose à voir ?
  const creux = s => !!(s && !s.off && s.fond && s.fond.g === "vide");
  function lieu(m, img, c, s) {       // où est le sujet, en parts de l'image recadrée : B sa boîte avant qu'on le déplace, mi son milieu ; dx, dy, z : de combien il bouge et grandit
    const b = boiteDe(m, img, s) || [.25, .25, .75, .75], coins = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]].map(([x, y]) => StudioGeo.ou(img.l, img.h, c, x * 2 - 1, y * 2 - 1)), B = [0, 1].map(i => [borne(Math.min(...coins.map(c => c[i])), 0, 1), borne(Math.max(...coins.map(c => c[i])), 0, 1)]), [l0, h0] = StudioGeo.taille(img.l, img.h, c), R = Math.max(img.l, img.h), pl = place(s);
    return { B, mi: B.map(x => (x[0] + x[1]) / 2), pl, dx: pl ? (pl.x || 0) * R / l0 : 0, dy: pl ? (pl.y || 0) * R / h0 : 0, z: pl ? Math.max(.02, (pl.z == null ? 100 : pl.z) / 100) : 1, l0, h0, R };
  }
  function pose(m, img, t, r, geo, derriere) {     // rend l'image recomposée, ou rien ; derriere : on voudra remettre le sujet par-dessus (geo.devant)
    const s = r.suj; if (!s || s.off || !change(s) && !derriere) return null; const M = masque(m, img, s); if (!M) return null;
    const k = StudioGeo.carte(img.l, img.h, geo.c), G = { gM: k.M, glent: k.lent, gasp: k.asp }, gr = Math.max(t.l, t.h), [l0, h0] = StudioGeo.taille(img.l, img.h, geo.c), q = Math.max(img.l, img.h) * t.l / l0, dim = [t.l, t.h], f = s.fond && s.fond.g ? s.fond : null, net = (s.net == null ? 100 : s.net) / 100, C = m.enchaine("sj-coupe", t, Object.assign({ M }, G), COUPE), F0 = m.enchaine("sj-coupe", t, Object.assign({ M, fond: true }, G), COUPE), fa = m.flou(C, Math.max(1, q * .005)), fb = m.flou(F0, Math.max(1, q * .005));
    let S = m.enchaine("sj-net", C, { O: t, A: fa, B: fb, net: change(s) ? net : 0 }, NET); [C, fa, fb].forEach(m.rends);
    const { B, mi, pl, dx, dy, z } = lieu(m, img, geo.c, s); let bas = B[1][1], ici = mi;
    if (pl) { const n = m.enchaine("sj-place", S, { dim, c: mi, d: [dx, dy], z, a: (pl.a || 0) * Math.PI / 180, mir: !!pl.m }, PLACE); m.rends(S); S = n; bas = mi[1] + dy + (B[1][1] - mi[1]) * z; ici = [mi[0] + dx, mi[1] + dy]; }
    let n = null;
    if (change(s)) {
      const u = { dim, g: f ? SORTES[f.g] || 0 : 0, c: ici }, jette = [F0]; if (f) {
        if (f.g === "uni") u.c1 = COUL(f.co || "#ffffff"); if (f.g === "deg") { u.c1 = COUL(f.c1 || "#9781ff"); u.c2 = COUL(f.c2 || "#14101f"); u.a = (f.a == null ? 90 : f.a) * Math.PI / 180; u.ro = !!f.ro; } if (f.g === "nb" || f.g === "nuit") u.f = (f.f == null ? f.g === "nb" ? 100 : 60 : f.f) / 100;
        if (f.g === "flou") { const w = Math.max(1, Math.pow((f.f == null ? 45 : f.f) / 100, 1.4) * q * .045); u.A = m.flou(F0, w); u.B = m.flou(F0, Math.max(w * 4, q * .09)); jette.push(u.A, u.B); }
        if (f.g === "image") { const P = f.s && (img.fond && img.fond.t ? img.fond : m.posee && m.posee(f.s)); if (!P) { u.g = 2; u.c1 = [.5, .5, .5]; } else { const r1 = P.l / P.h, r2 = t.l / t.h, z = (f.z == null ? 100 : f.z) / 100, e = [(r1 > r2 ? r2 / r1 : 1) / z, (r1 > r2 ? 1 : r1 / r2) / z]; u.ech = e; u.ou = [-(f.x || 0) / 100 * (1 - e[0]) / 2, -(f.y || 0) / 100 * (1 - e[1]) / 2]; u.P = P; if (f.fl) { const w = m.enchaine("sj-fond", t, u, FOND); u.P = m.flou(w, Math.pow(f.fl / 100, 1.4) * q * .045 + .3); u.ech = [1, 1]; u.ou = [0, 0]; jette.push(u.P); m.rends(w); } } }
      }
      const R = m.enchaine("sj-fond", t, u, FOND), c = s.cont && s.cont.e ? s.cont : null, o = s.omb && s.omb.f ? s.omb : null, v = { S, dim, q }; jette.push(R);
      if (c) {
        const z = Math.min(1, GUIDE / gr), l = Math.max(1, Math.round(t.l * z)), h = Math.max(1, Math.round(t.h * z)), p = m.reduit(S, l, h); let a = m.enchaine("sj-germe", p, {}, GERME); m.rends(p); for (let w = 1 << Math.ceil(Math.log2(Math.max(4, c.e / 100 * .07 * q * z * 1.6))); w >= 1; w >>= 1) { const y = m.enchaine("sj-saut", a, { pas: w }, SAUT); m.rends(a); a = y; } v.D = m.enchaine("sj-loin", a, {}, LOIN); m.rends(a); jette.push(v.D);
        Object.assign(v, { aC: true, cc: COUL(c.co || "#ffffff"), e: c.e / 100 * .07 * q, kd: t.l / l, taille: c.g === "taille", tir: c.tir || 1 });
      }
      if (o) { const a = (o.a == null ? 60 : o.a) * Math.PI / 180, d = (o.d == null ? 30 : o.d) / 100, sol = o.g === "sol"; v.O = m.flou(S, Math.max(.5, Math.pow((o.fl == null ? 30 : o.fl) / 100, 1.3) * q * .05)); jette.push(v.O); Object.assign(v, { aO: true, oc: COUL(o.co || "#000000"), om: sol ? [Math.cos(a) * d * 2.2, Math.sin(a) * Math.max(.02, d * 1.1), o.f / 100, 0] : [Math.cos(a) * d * .12, Math.sin(a) * d * .12, o.f / 100, 0], sol: [bas, .9 * (B[1][1] - B[1][0]) * t.h / q, sol ? 1 : 0] }); if (sol && Math.abs(v.om[1]) < .02) v.om[1] = v.om[1] < 0 ? -.02 : .02; }
      n = m.enchaine("sj-tout", R, v, TOUT); jette.forEach(m.rends);
    } else m.rends(F0);
    const suit = pl && (r.fx || []).some(e => !e.off && e.z && e.z.g === "sujet"); if (suit) geo.forme = S; if (derriere || suit) geo.devant = S; else m.rends(S); return n;
  }
  /* pendant qu'on choisit : ce qui ne sera pas gardé s'assombrit, le bord se souligne, et ce que la souris montre se colore */
  const VOILE = DANS + `uniform sampler2D M, P; uniform vec4 pr; uniform float sens; uniform bool aM, aP; void main(){ vec2 s = dansImage(uv); float a = aM ? texture(M, s).r : 0.; vec4 r = aM ? vec4(vec3(.05, .04, .09) * .76, .76) * (1. - a) : vec4(0.);
      if (aM) { float l = 1. - smoothstep(.4, 1.5, abs(a - .5) / max(fwidth(a), 2e-3)); r = mix(r, vec4(.77, .72, 1., 1.), l * .9); }
      if (aP) { vec2 q = (s - pr.xy) / pr.zw; float k = all(greaterThanEqual(q, vec2(0.))) && all(lessThanEqual(q, vec2(1.))) ? smoothstep(.3, .7, texture(P, q).r) : 0.; k *= sens > 0. ? 1. - a : aM ? a : 0.; r = mix(r, vec4((sens > 0. ? vec3(.592, .506, 1.) : vec3(1., .17, .36)) * .6, .6), k); } sort = r; }`;
  function voile(m, t, geo, vu) {     // vu : { s, r, sens } ce que la souris montre, ou rien
    const img = geo.img, M = geo.suj ? masque(m, img, geo.suj) : null, k = StudioGeo.carte(img.l, img.h, geo.c); return m.enchaine("sj-voile", t, { M: M || undefined, aM: !!M, P: vu ? vu.s : undefined, aP: !!vu, pr: vu ? [vu.r[0] / img.l, vu.r[1] / img.h, vu.r[2] / img.l, vu.r[3] / img.h] : [0, 0, 1, 1], sens: vu ? vu.sens : 1, gM: k.M, glent: k.lent, gasp: k.asp }, VOILE);
  }
  async function vise(m, img, p) {    // un seul regard, pour suivre la souris : { s, r, sur, ms }. L'image s'en souvient jusqu'au suivant
    const N = await reseau(m), X = chez(m, img), t0 = performance.now(), r = [0, 0, img.l, img.h], s = N.cherche(img, r, [p]), v = await regarde(m, N, s); if (m.perdu || !img.t || img.sujet !== X) { m.oublie(s); return null; } const b = boite(v, 0); if (X.vu) m.oublie(X.vu.s); return X.vu = { s, r, p, sur: la(v, p), aire: b ? (b[2] - b[0]) * (b[3] - b[1]) : 0, ms: performance.now() - t0 };
  }
  const sur = (m, img, p) => { const x = chez(m, img).P.get(cle(p)); return x ? x.b ? x.sur : 0 : -1; };      // à quel point ce qu'on a montré est net (0 à 1) ; -1 : pas encore cherché

  const DEVANT = `uniform sampler2D N, S; uniform vec4 bo; void main(){ vec2 p = (uv - bo.xy) / bo.zw; float a = all(greaterThanEqual(p, vec2(0.))) && all(lessThanEqual(p, vec2(1.))) ? texture(S, p).a : 0.; sort = mix(texture(N, uv), texture(T, uv), a); }`;
  const devant = (m, avant, apres, S, bo) => m.enchaine("sj-devant", avant, { N: apres, S, bo }, DEVANT);      // avant : l'image sans rien dessus ; apres : avec les textes ; le sujet repasse par-dessus


  return { pose, devant, masque, prepare, auto, manque, autre, seul, boite, change, creux, place, lieu, voile, vise, sur, forme, reseau, fini, SORTES };
})();
