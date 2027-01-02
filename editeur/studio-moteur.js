/* Origami Atelier : le moteur d'image du Studio photo et du Studio vidéo. Il dessine avec la carte graphique (WebGL 2), rien ne vient du web.
   Une image n'est jamais changée : ce qu'on lui fait tient dans une « recette » (r), rejouée à chaque fois depuis l'original, à n'importe quelle taille.

   StudioGeo     la géométrie du recadrage, en calcul pur : où tombe chaque point de la sortie dans l'image d'origine
     r.cadre = { q: quarts de tour (0 à 3), mx, my: miroirs, a: degrés, pv, ph: perspective (-100 à 100), lent: objectif (-100 à 100),
                 x, y: le milieu du cadre, l, h: sa taille (en parts de l'image tournée), auto: 1 tant qu'on ne l'a pas réglé à la main, vide: 1 s'il peut dépasser }
   StudioMoteur.ouvre() → m
     m.image(source, l, h) → une image chez la carte graphique ; m.change(img, source) la remplace (une vidéo) ; m.oublie(img)
     m.rendre(img, r, { l, h, … }) → m.toile, l'image finie à cette taille (à recopier tout de suite par drawImage) ; avec dim: [L, H], elle tient dans un film de cette taille, et avec vers: une surface (m.cible), elle y reste
     m.compte(img, r) → l'histogramme, { r, v, b, l } de 256 cases
   StudioMoteur.REGLAGES  les réglages à curseur : { nom, min, max, pas } ; absent de la recette = 0, sauf « def »
   Les effets de la pile (r.fx) sont dans studio-effets.js, les filtres tout faits dans studio-filtres.js, l'interface dans studio-photo.js. */
"use strict";
const StudioGeo = (() => {
  const RAD = Math.PI / 180, K_PERSP = .5, K_LENT = .35;
  const fois = (a, b) => { const r = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[i * 3 + j] = a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]; return r; };      // matrices 3 × 3, rangée après rangée
  const QUARTS = [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]];      // défaire 0, 1, 2 ou 3 quarts de tour (dans le sens des aiguilles)
  const neuf = () => ({ x: 0, y: 0, l: 1, h: 1, auto: 1 });
  const complet = c => Object.assign({ q: 0, mx: 0, my: 0, a: 0, pv: 0, ph: 0, lent: 0 }, neuf(), c);
  const tourne = (L, H, c) => c.q & 1 ? [H, L] : [L, H];      // la taille de l'image, quarts de tour faits
  function carte(L, H, c) {           // de la sortie (0 à 1) à l'image d'origine (-1 à 1) : { M, lent, asp }
    const [W, K] = tourne(L, H, c), t = -c.a * RAD, co = Math.cos(t), si = Math.sin(t), kx = (c.ph || 0) / 100 * K_PERSP, ky = (c.pv || 0) / 100 * K_PERSP, serre = 1 - Math.abs(kx) - Math.abs(ky);
    const place = [c.l * W, 0, (c.x - c.l / 2) * W, 0, c.h * K, (c.y - c.h / 2) * K, 0, 0, 1];      // en points, depuis le milieu de l'image
    const droit = [co, -si, 0, si, co, 0, 0, 0, 1], norme = [2 / W, 0, 0, 0, 2 / K, 0, 0, 0, 1], fuite = [serre, 0, 0, 0, serre, 0, kx, ky, 1], [a, b, d, e] = QUARTS[c.q & 3];
    const quart = [a, b, 0, d, e, 0, 0, 0, 1], miroir = [c.mx ? -1 : 1, 0, 0, 0, c.my ? -1 : 1, 0, 0, 0, 1], D = Math.hypot(L, H);
    return { M: [miroir, quart, fuite, norme, droit, place].reduce(fois), lent: (c.lent || 0) / 100 * K_LENT, asp: [L / D, H / D] };
  }
  function vers(k, u, v) {            // un point de la sortie → sa place dans l'image (-1 à 1)
    const M = k.M, z = M[6] * u + M[7] * v + M[8]; let x = (M[0] * u + M[1] * v + M[2]) / z, y = (M[3] * u + M[4] * v + M[5]) / z;
    if (k.lent) { const d = (x * k.asp[0]) ** 2 + (y * k.asp[1]) ** 2, f = (1 + k.lent * d) / (1 + Math.max(0, k.lent)); x *= f; y *= f; }
    return z > 0 ? [x, y] : [9, 9];
  }
  const TOUR = []; for (let i = 0; i <= 4; i++) TOUR.push([i / 4, 0], [i / 4, 1], [0, i / 4], [1, i / 4]);
  const dedans = (L, H, c, jeu) => { if (!(c.l > 0 && c.h > 0)) return false; const k = carte(L, H, c), t = 1 + (jeu == null ? 5e-4 : jeu); return TOUR.every(([u, v]) => vers(k, u, v).every(n => Math.abs(n) <= t)); };      // le cadre tient-il dans l'image, sans coin vide ?
  function rentre(L, H, c) {          // réduit le cadre autour de son milieu, juste assez pour qu'il ne montre pas de vide
    if (c.vide || dedans(L, H, c)) return c;
    let a = 0, b = 1; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (dedans(L, H, Object.assign({}, c, { l: c.l * m, h: c.h * m }), 1e-9)) a = m; else b = m; }
    return a > .01 ? Object.assign({}, c, { l: c.l * a, h: c.h * a }) : Object.assign({}, c, { x: 0, y: 0 }, a < .01 && (c.x || c.y) ? rentre(L, H, Object.assign({}, c, { x: 0, y: 0 })) : {});
  }
  function plusGrand(L, H, c, rapport) {      // le plus grand cadre de cette forme (largeur / hauteur ; rien : celle de l'image), au milieu
    const [W, K] = tourne(L, H, c), r = rapport || W / K, l = Math.min(1, K * r / W), t = Object.assign({}, c, { x: 0, y: 0, l, h: l * W / r / K });
    if (c.vide) return t;
    let a = 0, b = 4; for (let i = 0; i < 32; i++) { const m = (a + b) / 2; if (dedans(L, H, Object.assign({}, t, { l: t.l * m, h: t.h * m }), 1e-9)) a = m; else b = m; }
    if (Math.abs(a - 1) < 1e-6) a = 1; return Object.assign(t, { l: t.l * a, h: t.h * a });
  }
  function inverse(M) { const [a, b, c, d, e, f, g, h, i] = M, A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [A / D, (c * h - b * i) / D, (b * f - c * e) / D, B / D, (a * i - c * g) / D, (c * d - a * f) / D, C / D, (b * g - a * h) / D, (a * e - b * d) / D]; }
  function ou(L, H, c, x, y) {        // l'inverse de « vers » : un point de l'image (-1 à 1) → sa place dans le cadre c (0 à 1)
    const k = carte(L, H, c), M = inverse(k.M);
    if (k.lent) { const g = 1 + Math.max(0, k.lent), d = (x * k.asp[0]) ** 2 + (y * k.asp[1]) ** 2; let s = 1; for (let i = 0; i < 12; i++) { const f = s * (1 + k.lent * d * s * s) / g - 1, p = (1 + 3 * k.lent * d * s * s) / g; s -= f / (Math.abs(p) < .05 ? .05 : p); } x *= s; y *= s; }
    const z = M[6] * x + M[7] * y + M[8]; return [(M[0] * x + M[1] * y + M[2]) / z, (M[3] * x + M[4] * y + M[5]) / z];
  }
  function etendue(L, H, c) {         // le cadre qui montre toute l'image, une fois penchée et déformée
    const e = Object.assign({}, c, { x: 0, y: 0, l: 1, h: 1, vide: 1 }), P = []; for (let i = -2; i <= 2; i++) P.push([i / 2, -1], [i / 2, 1], [-1, i / 2], [1, i / 2]);
    const q = P.map(([x, y]) => ou(L, H, e, x, y)), u = q.map(p => p[0]), v = q.map(p => p[1]), a = Math.min(...u), b = Math.max(...u), d = Math.min(...v), f = Math.max(...v);
    return Object.assign(e, { x: (a + b) / 2 - .5, y: (d + f) / 2 - .5, l: b - a, h: f - d });
  }
  function zone(L, H, c, z) {         // une zone ou un point se notent sur l'image d'origine (ils restent sur ce qu'ils visent quand on recadre) ; ici, leur place dans la sortie
    const R = Math.max(L, H), [W, K] = tourne(L, H, c), lo = c.l * W, ho = c.h * K, e = R * .01, x = z.x * 2 - 1, y = z.y * 2 - 1, p = ou(L, H, c, x, y), q = ou(L, H, c, x + 2 * e / L, y), s = ou(L, H, c, x, y + 2 * e / H);
    const a = [(q[0] - p[0]) * lo, (q[1] - p[1]) * ho], b = [(s[0] - p[0]) * lo, (s[1] - p[1]) * ho], k = Math.hypot(...a) / e * R / Math.max(lo, ho), t = Math.atan2(a[1], a[0]) / RAD;
    return Object.assign({}, z, { x: p[0], y: p[1], l: (z.l || 0) * k, h: (z.h || 0) * k, a: a[0] * b[1] - a[1] * b[0] < 0 ? t - (z.a || 0) + 180 : t + (z.a || 0) });
  }
  const taille = (L, H, c) => { const [W, K] = tourne(L, H, c); return [Math.max(1, Math.round(c.l * W)), Math.max(1, Math.round(c.h * K))]; };      // en points de l'image d'origine
  const neutre = c => !c || (!c.q && !c.mx && !c.my && !c.a && !c.pv && !c.ph && !c.lent && !c.x && !c.y && Math.abs((c.l == null ? 1 : c.l) - 1) < 1e-6 && Math.abs((c.h == null ? 1 : c.h) - 1) < 1e-6);
  return { complet, tourne, carte, vers, ou, etendue, zone, dedans, rentre, plusGrand, taille, neutre };
})();

const StudioMoteur = (() => {
  /* ---------- les réglages à curseur : leur nom dans la recette, leurs bornes ---------- */
  const s1 = (nom, aide) => ({ nom, min: -100, max: 100, pas: 1, aide }), s0 = (nom, aide, def) => ({ nom, min: 0, max: 100, pas: 1, aide, def });
  const REGLAGES = {
    expo: { nom: "Exposition", min: -4, max: 4, pas: .05, aide: "Plus ou moins de lumière, comme à la prise de vue" },
    contr: s1("Contraste"), hl: s1("Hautes lumières", "À gauche : retrouve des détails dans ce qui est trop clair"), omb: s1("Ombres", "À droite : débouche ce qui est trop sombre"),
    bla: s1("Blancs", "Le point le plus clair"), noi: s1("Noirs", "Le point le plus sombre"), lumi: s1("Luminosité", "Éclaircit ou assombrit les tons moyens"),
    temp: s1("Température", "À gauche plus bleu, à droite plus jaune"), tein: s1("Teinte", "À gauche plus vert, à droite plus rose"), vib: s1("Vibrance", "Ravive surtout les couleurs ternes, ménage la peau"), sat: s1("Saturation"),
    clar: s1("Clarté", "Le relief des volumes"), text: s1("Texture", "Les petits détails : peau, tissu, bois"), voile: s1("Voile", "À droite : enlève la brume ; à gauche : en ajoute"),
    nett: s0("Netteté"), nettr: { nom: "Rayon de netteté", min: .5, max: 4, pas: .1, def: 1 }, nettm: s0("Seulement les contours", "Laisse les zones lisses tranquilles"),
    flou: s0("Flou", "Dans une zone seulement ; pour toute l'image, voir « Effets »"),
    brul: s0("Bruit", "Lisse le grain des photos prises dans le noir"), bruc: s0("Bruit de couleur", "Enlève les petites taches de couleur"),
  };
  const val = (r, k) => { const v = r[k]; return v == null ? REGLAGES[k].def || 0 : v; };

  /* ---------- courbes et niveaux : un tableau de 1024 valeurs par couche ---------- */
  const N = 1024, entre = (v, a, b) => Math.max(a, Math.min(b, v));
  function spline(pts) {              // une courbe qui passe par les points sans jamais rebondir (Fritsch et Carlson)
    const p = pts.slice().sort((a, b) => a[0] - b[0]).filter((q, i, l) => !i || q[0] - l[i - 1][0] > 1e-4), n = p.length;
    if (!n) return x => x; if (n === 1) return () => p[0][1];
    const d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (!d[i]) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b; if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; } }
    return x => {
      if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
      let i = 0; while (x > p[i + 1][0]) i++;
      const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * p[i + 1][1] + (t3 - t2) * h * m[i + 1];
    };
  }
  const droite = c => !c || !c.length || (c.length === 2 && c.every(p => Math.abs(p[0] - p[1]) < 1e-4) && c[0][0] < 1e-3 && c[1][0] > .999);
  const niv = n => n && (n[0] || n[1] !== 1 || n[2] !== 1 || n[3] || n[4] !== 1);      // niveaux : [entrée noire, gamma, entrée blanche, sortie noire, sortie blanche]
  function tableau(r) {               // ce que contraste, blancs, noirs, luminosité, niveaux et courbes font d'une valeur ; rien si tout est neutre
    const c = val(r, "contr") / 100, b = val(r, "bla") / 100, n = val(r, "noi") / 100, l = val(r, "lumi") / 100, co = r.courbe || {}, nv = r.niv || {};
    if (!c && !b && !n && !l && ["t", "r", "v", "b"].every(k => droite(co[k]) && !niv(nv[k]))) return null;
    const g = 1 + c * 1.1, commun = new Float32Array(N), t = new Float32Array(N * 4), ct = droite(co.t) ? null : spline(co.t);
    const nive = (x, q) => niv(q) ? q[3] + (q[4] - q[3]) * Math.pow(entre((x - q[0]) / Math.max(.004, q[2] - q[0]), 0, 1), 1 / q[1]) : x;
    for (let i = 0; i < N; i++) {
      let x = i / (N - 1); const x0 = x;
      x += b * .3 * x0 ** 3 + n * .3 * (1 - x0) ** 3;
      x = entre(x, 0, 1);
      if (c > 0) x = x < .5 ? .5 * Math.pow(2 * x, g) : 1 - .5 * Math.pow(2 - 2 * x, g); else if (c < 0) x = .5 + (x - .5) * (1 + c * .6);
      if (l) x = Math.pow(entre(x, 0, 1), Math.pow(2, -l));
      x = nive(x, nv.t); if (ct) x = ct(entre(x, 0, 1));
      commun[i] = entre(x, 0, 1);
    }
    [["r", 0], ["v", 1], ["b", 2]].forEach(([k, j]) => { const f = droite(co[k]) ? null : spline(co[k]); for (let i = 0; i < N; i++) { let x = nive(commun[i], nv[k]); if (f) x = f(x); t[i * 4 + j] = entre(x, 0, 1); } });
    for (let i = 0; i < N; i++) t[i * 4 + 3] = commun[i];
    return t;
  }

  /* ---------- la balance des blancs : une matrice, comme si la lumière avait changé (Bradford) ---------- */
  const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; }, app = (m, v) => [0, 3, 6].map(i => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);
  const RGB_XYZ = [.4124564, .3575761, .1804375, .2126729, .7151522, .0721750, .0193339, .1191920, .9503041], XYZ_RGB = [3.2404542, -1.5371385, -.4985314, -.9692660, 1.8760108, .0415560, .0556434, -.2040259, 1.0572252];
  const BRA = [.8951, .2664, -.1614, -.7502, 1.7135, .0367, .0389, -.0685, 1.0296], BRA_1 = [.9869929, -.1470543, .1599627, .4323053, .5183603, .0492912, -.0085287, .0400428, .9684867];
  function lumiereDu(mired, dv) {     // la couleur d'une lumière (x, y) d'après sa température, écartée de la courbe vers le vert ou le rose
    const T = 1e6 / mired, x = T < 7000 ? -4.607e9 / T ** 3 + 2.9678e6 / T ** 2 + .09911e3 / T + .244063 : -2.0064e9 / T ** 3 + 1.9018e6 / T ** 2 + .24748e3 / T + .237040;
    return [x, -3 * x * x + 2.87 * x - .275 + dv];
  }
  function blancs(temp, tein) {
    if (!temp && !tein) return null;
    const M0 = 1e6 / 6504, [x0, y0] = lumiereDu(M0, 0), [x, y] = lumiereDu(entre(M0 - temp * .85, 50, 600), tein * .00042), xyz = (a, b) => [a / b, 1, (1 - a - b) / b];      // à droite, l'image se réchauffe : elle est lue comme prise sous une lumière plus bleue
    const a = app(BRA, xyz(x, y)), b = app(BRA, xyz(x0, y0)), m = mul(XYZ_RGB, mul(mul(BRA_1, mul([b[0] / a[0], 0, 0, 0, b[1] / a[1], 0, 0, 0, b[2] / a[2]], BRA)), RGB_XYZ));
    const g = app(m, [1, 1, 1]), k = 1 / (.2126 * g[0] + .7152 * g[1] + .0722 * g[2]);      // la clarté d'un gris ne bouge pas
    return m.map(v => v * k);
  }

  /* ---------- les programmes de la carte graphique ---------- */
  const SOMMET = `#version 300 es
  uniform bool haut; out vec2 uv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); uv = haut ? vec2(p.x, 1. - p.y) : p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  const TETE = `#version 300 es
  precision highp float; precision highp int; precision highp sampler2D;
  in vec2 uv; out vec4 sort; uniform sampler2D T; uniform vec2 px;      // px : la taille d'un point de T
  #define PI 3.14159265359
  float clarte(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
  vec3 versLin(vec3 c){ vec3 a = abs(c); return sign(c) * mix(a / 12.92, pow((a + .055) / 1.055, vec3(2.4)), step(.04045, a)); }
  float versLin(float c){ return c <= .04045 ? max(c, 0.) / 12.92 : pow((c + .055) / 1.055, 2.4); }
  vec3 versEcran(vec3 c){ vec3 a = abs(c); return sign(c) * mix(a * 12.92, 1.055 * pow(a, vec3(1. / 2.4)) - .055, step(.0031308, a)); }
  float versEcran(float c){ return c <= .0031308 ? max(c, 0.) * 12.92 : 1.055 * pow(c, 1. / 2.4) - .055; }
  vec3 versLab(vec3 c){ vec3 l = vec3(dot(c, vec3(.4122214708, .5363325363, .0514459929)), dot(c, vec3(.2119034982, .6806995451, .1073969566)), dot(c, vec3(.0883024619, .2817188376, .6299787005))); l = sign(l) * pow(abs(l), vec3(1. / 3.)); return vec3(dot(l, vec3(.2104542553, .7936177850, -.0040720468)), dot(l, vec3(1.9779984951, -2.4285922050, .4505937099)), dot(l, vec3(.0259040371, .7827717662, -.8086757660))); }
  vec3 deLab(vec3 c){ vec3 l = vec3(c.x + .3963377774 * c.y + .2158037573 * c.z, c.x - .1055613458 * c.y - .0638541728 * c.z, c.x - .0894841775 * c.y - 1.2914855480 * c.z); l = l * l * l; return vec3(dot(l, vec3(4.0767416621, -3.3077115913, .2309699292)), dot(l, vec3(-1.2684380046, 2.6097574011, -.3413193965)), dot(l, vec3(-.0041960863, -.7034186147, 1.7076147010))); }
  float hasard(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 hasard2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float nuage(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hasard(i), hasard(i + vec2(1, 0)), f.x), mix(hasard(i + vec2(0, 1)), hasard(i + vec2(1, 1)), f.x), f.y); }
  float nuages(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * nuage(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }
  vec3 nu(vec4 c){ return c.a > .0001 ? c.rgb / c.a : vec3(0.); }
  vec3 rentreCouleur(vec3 c){ float g = clamp(clarte(c), 0., 1.), t = 1.; for (int i = 0; i < 3; i++) { if (c[i] > 1.) t = min(t, (1. - g) / (c[i] - g)); if (c[i] < 0.) t = min(t, g / (g - c[i])); } return mix(vec3(g), c, clamp(t, 0., 1.)); }      // une couleur que l'écran ne sait pas montrer perd un peu de sa force, pas sa teinte
  `;
  const PROGS = {
    copie: `void main(){ sort = texture(T, uv); }`,
    // recadrer, tourner, redresser, perspective, objectif. n : 0, à sa taille ; 1, agrandie ou penchée (bicubique) ; 2, réduite (quatre prises)
    geo: `#define px (1. / vec2(textureSize(T, 0)))
      uniform mat3 M; uniform float lent; uniform vec2 asp; uniform int n; uniform bool vide;
      vec2 ou(vec2 u){ vec3 q = M * vec3(u, 1.); vec2 p = q.xy / q.z; if (lent != 0.) { vec2 r = p * asp; p *= (1. + lent * dot(r, r)) / (1. + max(0., lent)); } return p * .5 + .5; }
      vec4 fin(vec2 s){ vec2 t = s / px - .5, i = floor(t), f = t - i; vec2 a = f * (-.5 + f * (1. - .5 * f)), b = 1. + f * f * (-2.5 + 1.5 * f), c = f * (.5 + f * (2. - 1.5 * f)), d = f * f * (-.5 + .5 * f), m = b + c, o = (i + .5 + c / m) * px, h = (i - .5) * px, k = (i + 2.5) * px;
        return max(vec4(0.), textureLod(T, vec2(o.x, h.y), 0.) * m.x * a.y + textureLod(T, vec2(h.x, o.y), 0.) * a.x * m.y + textureLod(T, o, 0.) * m.x * m.y + textureLod(T, vec2(k.x, o.y), 0.) * d.x * m.y + textureLod(T, vec2(o.x, k.y), 0.) * m.x * d.y + textureLod(T, vec2(h.x, h.y), 0.) * a.x * a.y + textureLod(T, vec2(k.x, h.y), 0.) * d.x * a.y + textureLod(T, vec2(h.x, k.y), 0.) * a.x * d.y + textureLod(T, k, 0.) * d.x * d.y); }
      void main(){ vec2 s = ou(uv), dx = dFdx(s), dy = dFdy(s); vec4 c;
        if (n == 0) c = textureLod(T, s, 0.); else if (n == 1) c = fin(s);
        else c = .25 * (texture(T, s + .25 * dx + .125 * dy, -1.) + texture(T, s - .25 * dx - .125 * dy, -1.) + texture(T, s + .125 * dx - .25 * dy, -1.) + texture(T, s - .125 * dx + .25 * dy, -1.));
        if (vide) { vec2 e = min(s, 1. - s) / max(fwidth(s), vec2(1e-6)) + .5; c *= clamp(min(e.x, e.y), 0., 1.); }
        sort = c; }`,
    moitie: `void main(){ sort = .25 * (texture(T, uv + px * vec2(-.5, -.5)) + texture(T, uv + px * vec2(.5, -.5)) + texture(T, uv + px * vec2(-.5, .5)) + texture(T, uv + px * vec2(.5, .5))); }`,
    flou: `uniform vec2 d; uniform float s; void main(){ vec4 c = texture(T, uv); float p = 1.; int n = int(ceil(s * 3.)); for (int i = 1; i <= n; i += 2) { float a = float(i), b = a + 1., wa = exp(-a * a / (2. * s * s)), wb = exp(-b * b / (2. * s * s)), w = wa + wb, o = (a * wa + b * wb) / w; vec2 e = d * px * o; c += (texture(T, uv + e) + texture(T, uv - e)) * w; p += 2. * w; } sort = c / p; }`,
    // ce qui sert aux réglages locaux (ombres, hautes lumières, clarté, voile), en tout petit : la clarté, son carré, la couche la plus sombre
    lum: `void main(){ vec3 c = clamp(nu(texture(T, uv)), 0., 1.); float l = clarte(c); sort = vec4(l, l * l, min(c.r, min(c.g, c.b)), 1.); }`,
    guide: `void main(){ vec4 m = texture(T, uv); float v = max(0., m.y - m.x * m.x), a = v / (v + .006); sort = vec4(a, m.x * (1. - a), m.z * (1. - a), 1.); }`,
    // le bruit : trois passages de plus en plus larges, qui respectent les contours
    bruit: `uniform float pas, sl, sc; vec3 yc(vec3 c){ float y = clarte(c); return vec3(y, c.b - y, c.r - y); }
      void main(){ vec4 o = texture(T, uv); vec3 y = yc(o.rgb); float h[3] = float[3](.375, .25, .0625), wl = 0., wc = 0., l = 0.; vec2 c = vec2(0.);
        for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec3 q = yc(texture(T, uv + vec2(i, j) * px * pas).rgb), d = q - y; float k = h[abs(i)] * h[abs(j)], a = sl > 0. ? k * exp(-d.x * d.x / (2. * sl * sl)) : float(i == 0 && j == 0), b = sc > 0. ? k * exp(-dot(d.yz, d.yz) / (2. * sc * sc) - d.x * d.x / (2. * .12 * .12)) : float(i == 0 && j == 0); l += a * q.x; wl += a; c += b * q.yz; wc += b; }
        l /= wl; c /= wc; float r = c.y + l, b = c.x + l; sort = vec4(max(vec3(r, (l - .2126 * r - .0722 * b) / .7152, b), 0.), o.a); }`,
    // tout ce qui change la lumière et la couleur d'un point
    ton: `uniform sampler2D Bs, Lu, Fi, Du; uniform mat3 wb; uniform float expo, hl, omb, clar, text, voile, vib, sat, bn, duo, force; uniform bool aBase, aLut, aLab, aTsl, aGr, aBn, aDuo; uniform vec3 tsl[8]; uniform float bnm[8]; uniform vec3 gr[4]; uniform vec2 grr; uniform int nrc; uniform vec4 rca[4], rcb[4];
      const float TE[8] = float[8](25., 55., 102., 145., 195., 255., 300., 345.);
      float poids(int i, float t){ float c = TE[i], a = i == 0 ? TE[7] - 360. : TE[i - 1], b = i == 7 ? TE[0] + 360. : TE[i + 1], d = mod(t - c + 540., 360.) - 180.; return d < 0. ? smoothstep(0., 1., 1. + d / (c - a)) : smoothstep(0., 1., 1. - d / (b - c)); }
      vec4 doux(sampler2D t, vec2 u){ vec2 n = vec2(textureSize(t, 0)), p = u * n - .5, f = fract(p); f = f * f * (3. - 2. * f); return texture(t, (floor(p) + f + .5) / n); }
      void main(){ vec4 o = texture(T, uv); vec3 c0 = clamp(nu(o), 0., 1.), lin = versLin(c0);
        lin = max(wb * lin, vec3(0.)) * exp2(expo);
        if (expo > 0.) { float m = max(lin.r, max(lin.g, lin.b)), k = mix(1., .55, min(1., expo)); if (m > k) { float n = k + (1. - k) * (1. - exp(-(m - k) / (1. - k + 1e-4))); lin *= n / m; } }      // plus de lumière : le haut se tasse au lieu de brûler net
        if (aBase) { vec4 g = doux(Bs, uv); float l0 = clarte(c0), b0 = clamp(g.x * l0 + g.y, 0., 1.), y = max(clarte(lin), 1e-5), l = versEcran(min(y, 1.)), b = clamp(l0 > .002 ? versEcran(min(1., versLin(b0) * y / max(versLin(l0), 1e-5))) : b0, 0., 1.);
          if (voile != 0.) { float d = clamp(g.x * min(c0.r, min(c0.g, c0.b)) + g.z, 0., 1.); if (voile > 0.) { float t = max(.15, 1. - voile * .9 * d); vec3 e = versEcran(lin); e = (e - .92 * (1. - t)) / t; lin = versLin(max(e, 0.)); } else lin = mix(lin, vec3(versLin(.82)), -voile * .55 * (.35 + .65 * b)); y = max(clarte(lin), 1e-5); float l1 = versEcran(min(y, 1.)); b = clamp(b + l1 - l, 0., 1.); l = l1; }
          float i = 1. - b, d = l - b, b2 = b + (omb > 0. ? 2.5 : 1.5) * omb * i * i * i * i * b + (hl < 0. ? 2.1 : 1.7) * hl * b * b * b * b * i;
          d *= (1. + clar * 1.4 * (1. - pow(abs(2. * b - 1.), 3.))) * clamp(mix(1., b2 / max(b, .02), .35), .6, 1.6);
          if (text != 0.) { float x = l - clamp(versEcran(min(1., versLin(texture(Fi, uv).r) * y / max(versLin(l0), 1e-5))), 0., 1.); d += text > 0. ? x * text * 1.2 : x * text * .9 * exp(-x * x / .012); }      // à gauche : la peau se lisse, les contours restent
          float l2 = clamp(b2 + d, 0., 1.); lin *= versLin(l2) / max(versLin(l), 1e-5); }
        vec3 c = versEcran(lin);
        if (aLut) { c = clamp(rentreCouleur(c), 0., 1.) * 1023.; vec3 i = floor(c), f = c - i; c = vec3(mix(texelFetch(Lu, ivec2(i.r, 0), 0).r, texelFetch(Lu, ivec2(min(i.r + 1., 1023.), 0), 0).r, f.r), mix(texelFetch(Lu, ivec2(i.g, 0), 0).g, texelFetch(Lu, ivec2(min(i.g + 1., 1023.), 0), 0).g, f.g), mix(texelFetch(Lu, ivec2(i.b, 0), 0).b, texelFetch(Lu, ivec2(min(i.b + 1., 1023.), 0), 0).b, f.b)); }
        if (aLab) { vec3 q = versLab(versLin(max(c, 0.))); float C = length(q.yz), t = degrees(atan(q.z, q.y)), vif = smoothstep(.008, .05, C);
          for (int i = 0; i < nrc; i++) { vec3 d = (q - rca[i].xyz) * vec3(.5, 1., 1.); float k = 1. - smoothstep(rca[i].w * .5, rca[i].w, length(d)); q = mix(q, vec3(q.x + rcb[i].x, rcb[i].yz * (C / max(length(rca[i].yz), .03))), k * rcb[i].w); C = length(q.yz); t = degrees(atan(q.z, q.y)); }
          if (aTsl) { vec3 s = vec3(0.); for (int i = 0; i < 8; i++) s += tsl[i] * poids(i, t); s *= vif; float a = radians(t + s.x * 45.); C *= max(0., 1. + s.y); q.x *= 1. + s.z * .35 * (s.z > 0. ? 1. - q.x * .5 : 1.); q.yz = C * vec2(cos(a), sin(a)); }
          if (vib != 0.) { float peau = smoothstep(35., 0., abs(mod(degrees(atan(q.z, q.y)) - 55. + 540., 360.) - 180.)); float f = 1. + vib * (vib > 0. ? (1. - smoothstep(0., .26, C)) * (1. - .5 * peau) : .75 * smoothstep(0., .2, C)); q.yz *= f; }
          q.yz *= 1. + sat * (sat > 0. ? 1.2 : 1.);
          if (aBn) { float s = 0.; C = length(q.yz); t = degrees(atan(q.z, q.y)); for (int i = 0; i < 8; i++) s += bnm[i] * poids(i, t); q.x = clamp(q.x + s * .9 * C * bn, 0., 1.); q.yz *= 1. - bn; }
          if (aGr) { float l = clamp(q.x, 0., 1.), m = .5 + grr.x * .3, e = mix(.08, .45, grr.y), h = smoothstep(m - e, m + e + .1, l), s = 1. - smoothstep(m - e - .1, m + e, l), y = clamp(1. - h - s, 0., 1.) + .0; vec3 a = gr[0] * s + gr[1] * (1. - abs(2. * l - 1.)) + gr[2] * h + gr[3]; q.yz += a.xy * (.35 + .65 * smoothstep(0., .35, l)) * (1. - .5 * smoothstep(.85, 1., l)); q.x = max(0., q.x + a.z * (a.z > 0. ? 1. : q.x)); }
          c = versEcran(rentreCouleur(deLab(q))); }
        if (aDuo) c = mix(c, texture(Du, vec2(clamp(clarte(clamp(c, 0., 1.)), 0., 1.) * 255. / 256. + .5 / 256., .5)).rgb, duo);
        c = clamp(mix(c0, c, force), 0., 1.); sort = vec4(c * o.a, o.a); }`,
    nettete: `uniform sampler2D F; uniform float force, masque; void main(){ vec4 o = texture(T, uv); float l = clarte(o.rgb), d = clamp(l - clarte(texture(F, uv).rgb), -.25, .25);
        if (masque > 0.) { float gx = clarte(texture(F, uv + vec2(px.x, 0.) * 1.5).rgb) - clarte(texture(F, uv - vec2(px.x, 0.) * 1.5).rgb), gy = clarte(texture(F, uv + vec2(0., px.y) * 1.5).rgb) - clarte(texture(F, uv - vec2(0., px.y) * 1.5).rgb); d *= mix(1., smoothstep(.02, .14, length(vec2(gx, gy))), masque); }
        d = sign(d) * max(0., abs(d) - .004); sort = vec4(clamp(o.rgb + d * force, 0., o.a), o.a); }`,
    // la fin : marge, coins, et la retourner pour l'écran
    fin: `uniform vec4 boite; uniform vec2 dim; uniform float coin, omb, ombf, trame; uniform vec4 fond; uniform vec2 ombd; uniform bool floue, alerte; uniform sampler2D F;
      float bord(vec2 p, vec2 d, float r){ vec2 q = abs(p - d * .5) - d * .5 + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
      void main(){ vec2 p = uv * dim, i = p - boite.xy; vec4 c = vec4(0.); float r = coin * min(boite.z, boite.w) * .5, a = 1.;
        bool plein = boite.x == 0. && boite.y == 0. && boite.zw == dim;
        if (!plein || r > 0.) a = clamp(.5 - bord(i, boite.zw, r), 0., 1.);
        if (a > 0.) c = texture(T, i / boite.zw) * a;
        if (fond.a > 0. || floue) { vec4 f = floue ? texture(F, uv) : vec4(fond.rgb, 1.) * fond.a; if (omb > 0.) f.rgb *= 1. - omb * smoothstep(ombf, -ombf, bord(i - ombd, boite.zw, r)); c += f * (1. - c.a); }
        else if (omb > 0.) c += vec4(0., 0., 0., omb * smoothstep(ombf, -ombf, bord(i - ombd, boite.zw, r))) * (1. - c.a);
        if (trame > 0.) c.rgb = clamp(c.rgb + (hasard(gl_FragCoord.xy) + hasard(gl_FragCoord.xy + 71.7) - 1.) / 255. * trame * c.a, 0., 1.);
        if (alerte && c.a > .9) { if (max(c.r, max(c.g, c.b)) > .995) c.rgb = vec3(1., .16, .3); else if (max(c.r, max(c.g, c.b)) < .006) c.rgb = vec3(.1, .35, 1.); }      // ce qui est brûlé, ce qui est bouché
        sort = c; }`,
  };

  function ouvre() {
    const toile = document.createElement("canvas"), g = toile.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    const sans = () => new Error("cet ordinateur n'arrive pas à dessiner avec sa carte graphique. Fermer d'autres applis, puis réessayer"); if (!g || g.isContextLost()) throw sans();
    const fin = g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float"), aniso = g.getExtension("EXT_texture_filter_anisotropic"), MAX = Math.min(g.getParameter(g.MAX_TEXTURE_SIZE), 16384);
    const m = { toile, g, max: MAX, perdu: false }, progs = new Map(), libres = new Map(), rendues = new Set(); let vao = g.createVertexArray();
    const perdue = () => { if (m.perdu) return; m.perdu = true; if (m.surPerte) m.surPerte(); };      // la carte graphique ne répond plus : plus rien ne se dessine, et le studio le dit
    toile.addEventListener("webglcontextlost", ev => { ev.preventDefault(); perdue(); });
    g.bindVertexArray(vao); g.disable(g.BLEND); g.disable(g.DEPTH_TEST);

    function compile(sorte, texte) { const s = g.createShader(sorte); if (!s) throw sans(); g.shaderSource(s, texte); g.compileShader(s); return s; }
    function prog(nom, texte, sommet) {      // compilé au premier emploi ; garde la place de chaque réglage
      let p = progs.get(nom); if (p) return p;
      const o = g.createProgram(), v = compile(g.VERTEX_SHADER, sommet || SOMMET), f = compile(g.FRAGMENT_SHADER, TETE + (texte || PROGS[nom])); g.attachShader(o, v); g.attachShader(o, f); g.linkProgram(o);
      if (!g.getProgramParameter(o, g.LINK_STATUS) && !g.isContextLost()) throw new Error(`le programme « ${nom} » : ` + (g.getShaderInfoLog(f) || g.getShaderInfoLog(v) || g.getProgramInfoLog(o)));
      g.deleteShader(v); g.deleteShader(f); p = { o, u: new Map() };
      const n = g.getProgramParameter(o, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(o, i); p.u.set(a.name.replace(/\[0\]$/, ""), { l: g.getUniformLocation(o, a.name), t: a.type, n: a.size }); }
      progs.set(nom, p); return p;
    }
    m.prepare = (nom, texte) => prog(nom, texte);

    /* des textures de travail, reprises d'un passage à l'autre */
    function texture(l, h, donnees, o) {
      o = o || {}; const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      const f = o.net ? g.NEAREST : g.LINEAR; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, f); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
      if (o.flottant) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, l, h, 0, g.RGBA, g.FLOAT, donnees); else if (donnees) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, l, h, 0, g.RGBA, g.UNSIGNED_BYTE, donnees);
      else if (fin && !o.court) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, l, h, 0, g.RGBA, g.HALF_FLOAT, null); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, l, h, 0, g.RGBA, g.UNSIGNED_BYTE, null);
      return { t, l, h };
    }
    function cible(l, h) {            // de quoi dessiner dedans
      l = Math.max(1, Math.round(l)); h = Math.max(1, Math.round(h)); const cle = l + "x" + h, l_ = libres.get(cle); if (l_ && l_.length) { const t = l_.pop(); rendues.add(t); return t; }
      const t = texture(l, h); t.f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, t.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t.t, 0); t.cle = cle; rendues.add(t); return t;
    }
    function rends(t) { if (t && rendues.delete(t)) { if (!libres.has(t.cle)) libres.set(t.cle, []); libres.get(t.cle).push(t); } }
    const jette = t => { g.deleteTexture(t.t); if (t.f) g.deleteFramebuffer(t.f); };
    m.allege = garde => { for (const [k, l] of libres) if (!garde || !garde.includes(k)) { l.forEach(jette); libres.delete(k); } };      // rend la mémoire des tailles dont on ne se sert plus

    const rien = texture(1, 1, new Uint8Array(4));      // pour les images qu'un programme déclare sans en avoir besoin cette fois
    /* o : { sommet, fois } un autre programme de sommets, dessiné tant de fois (deux triangles à chaque fois) ; mele: "max" (le plus fort reste) ou "sur" (par-dessus, selon l'opacité) ; dans: [x, y, l, h], la seule partie à toucher, en points */
    function passe(nom, vers, u, texte, o) {      // un programme, sur toute la surface de « vers » (rien : l'écran)
      const p = prog(nom, texte, o && o.sommet); g.useProgram(p.o); let unite = 0;
      for (const [k, x] of p.u) {
        let v = u[k]; if (k === "px" && v == null && u.T) v = [1 / u.T.l, 1 / u.T.h]; if (k === "haut") v = !vers; if (v == null) v = x.t === g.SAMPLER_2D ? rien : x.t === g.FLOAT_MAT3 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : 0;
        switch (x.t) {
          case g.SAMPLER_2D: g.activeTexture(g.TEXTURE0 + unite); g.bindTexture(g.TEXTURE_2D, v.t); g.uniform1i(x.l, unite++); break;
          case g.FLOAT: x.n > 1 ? g.uniform1fv(x.l, v || new Float32Array(x.n)) : g.uniform1f(x.l, v); break;
          case g.FLOAT_VEC2: g.uniform2fv(x.l, v || [0, 0]); break; case g.FLOAT_VEC3: g.uniform3fv(x.l, v || new Float32Array(3 * x.n)); break; case g.FLOAT_VEC4: g.uniform4fv(x.l, v || new Float32Array(4 * x.n)); break;
          case g.FLOAT_MAT3: g.uniformMatrix3fv(x.l, true, v); break;
          default: g.uniform1i(x.l, +v);
        }
      }
      g.bindFramebuffer(g.FRAMEBUFFER, vers ? vers.f : null); g.viewport(0, 0, vers ? vers.l : toile.width, vers ? vers.h : toile.height);
      if (!o) { g.drawArrays(g.TRIANGLES, 0, 3); return vers; }
      if (o.mele) { g.enable(g.BLEND); g.blendEquation(o.mele === "max" ? g.MAX : g.FUNC_ADD); if (o.mele === "max") g.blendFunc(g.ONE, g.ONE); else g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); }
      if (o.dans) { g.enable(g.SCISSOR_TEST); g.scissor(...o.dans); }
      if (o.fois != null) g.drawArraysInstanced(g.TRIANGLES, 0, 6, o.fois); else g.drawArrays(g.TRIANGLES, 0, 3); if (o.mele) g.disable(g.BLEND); if (o.dans) g.disable(g.SCISSOR_TEST);
      return vers;
    }
    m.passe = passe; m.cible = cible; m.rends = rends; m.nombres = (l, h, d) => texture(l, h, d, { flottant: true, net: true });      // un tableau de nombres, quatre par case
    m.surface = (l, h) => { const t = texture(l, h, null, { court: true }); t.f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, t.f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t.t, 0); return t; };      // à garder (m.oublie la rend), en 8 bits
    m.lisDe = (t, octets) => { g.bindFramebuffer(g.FRAMEBUFFER, t ? t.f : null); g.readPixels(0, 0, t ? t.l : toile.width, t ? t.h : toile.height, g.RGBA, g.UNSIGNED_BYTE, octets); return octets; };
    { const u = new Uint8Array(4); passe("copie", null, { T: rien }); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, u); g.getError(); if (g.isContextLost()) throw sans(); }      // un premier dessin, relu : une carte graphique absente ou en panne se voit ici, pas au milieu d'une retouche
    function enchaine(nom, t, u, texte, l, h) { const r = cible(l || t.l, h || t.h); passe(nom, r, Object.assign({ T: t }, u), texte); return r; }
    m.enchaine = enchaine;
    function reduit(t, l, h) {        // à peu près l × h, par moitiés successives : rien ne scintille
      let c = t; while (c.l >= 2 * l && c.h >= 2 * h) { const n = enchaine("moitie", c, {}, null, Math.ceil(c.l / 2), Math.ceil(c.h / 2)); if (c !== t) rends(c); c = n; }
      if (c.l === l && c.h === h) { if (c === t) return enchaine("copie", t, {}); return c; } const n = enchaine("copie", c, {}, null, l, h); if (c !== t) rends(c); return n;
    }
    m.reduit = reduit;
    function flou(t, s, s2) {         // flou gaussien de s points (s2 : en hauteur) ; un grand flou se calcule sur une image plus petite. Rend toujours une nouvelle surface
      if (s2 == null) s2 = s; if (Math.max(s, s2) < .3) return enchaine("copie", t, {});
      let k = 1; while (Math.max(s, s2) / k > 5 && Math.min(t.l, t.h) / k > 24) k *= 2;
      const p = k > 1 ? reduit(t, Math.max(1, Math.round(t.l / k)), Math.max(1, Math.round(t.h / k))) : t, a = enchaine("flou", p, { d: [1, 0], s: Math.max(.3, s * p.l / t.l) }), b = enchaine("flou", a, { d: [0, 1], s: Math.max(.3, s2 * p.h / t.h) });
      if (p !== t) rends(p); rends(a); return b;
    }
    m.flou = flou;

    /* ---------- les images ---------- */
    const reglesImage = (img, petites) => { g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, petites ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); if (petites && aniso) g.texParameterf(g.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); img.petites = petites; };
    function charge(img, source, petites) { g.bindTexture(g.TEXTURE_2D, img.t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, source); reglesImage(img, petites); if (petites) g.generateMipmap(g.TEXTURE_2D); }
    m.image = (source, l, h, o) => { const img = { t: g.createTexture(), l: l || source.naturalWidth || source.videoWidth || source.displayWidth || source.width, h: h || source.naturalHeight || source.videoHeight || source.displayHeight || source.height }; charge(img, source, !(o && o.video)); return img; };
    m.change = (img, source) => charge(img, source, img.petites);
    m.oublie = img => { if (img && img.suite) { img.suite.forEach(f => f()); img.suite = null; } if (img && img.t) { g.deleteTexture(img.t); img.t = null; if (img.f) { g.deleteFramebuffer(img.f); img.f = null; } } };

    /* ---------- de la recette aux passages ---------- */
    const TSL = ["rouge", "orange", "jaune", "vert", "turq", "bleu", "violet", "rose"];
    const lab = hex => { const v = [1, 3, 5].map(i => parseInt(hex.substr(i, 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4), l = [[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]].map(k => Math.cbrt(k[0] * v[0] + k[1] * v[1] + k[2] * v[2])); return [.2104542553 * l[0] + .793617785 * l[1] - .0040720468 * l[2], 1.9779984951 * l[0] - 2.428592205 * l[1] + .4505937099 * l[2], .0259040371 * l[0] + .7827717662 * l[1] - .808675766 * l[2]]; };
    m.lab = lab; const luts = new Map();           // les tableaux (courbes, dégradés) déjà chez la carte graphique
    function lut(cle, fait) { let t = luts.get(cle); if (t) { luts.delete(cle); luts.set(cle, t); return t; } t = fait(); luts.set(cle, t); if (luts.size > 90) { const [k, v] = luts.entries().next().value; g.deleteTexture(v.t); luts.delete(k); } return t; }
    function tons(r) {                // ce que « ton » doit savoir ; rien si la recette ne change ni la lumière ni la couleur
      const v = k => val(r, k) / (k === "expo" ? 1 : 100), cle = JSON.stringify([r.contr, r.bla, r.noi, r.lumi, r.courbe, r.niv]), tab = tableau(r), w = blancs(val(r, "temp"), val(r, "tein"));
      const u = { wb: w || undefined, expo: v("expo"), hl: v("hl"), omb: v("omb"), clar: v("clar"), text: v("text"), voile: v("voile"), vib: v("vib"), sat: v("sat"), force: 1 };
      u.aBase = !!(u.hl || u.omb || u.clar || u.text || u.voile); u.aLut = !!tab; if (tab) u.Lu = lut("t" + cle, () => texture(N, 1, tab, { flottant: true, net: true }));
      const tsl = r.tsl && TSL.some(k => r.tsl[k] && r.tsl[k].some(Boolean)); if (tsl) { u.aTsl = true; u.tsl = new Float32Array(TSL.flatMap(k => (r.tsl[k] || [0, 0, 0]).map(x => x / 100))); }
      if (r.bn && r.bn.f !== 0) { u.aBn = true; u.bn = (r.bn.f == null ? 100 : r.bn.f) / 100; u.bnm = new Float32Array(TSL.map(k => (r.bn[k] || 0) / 100)); }
      if (r.eta) { const e = r.eta, z = ["omb", "moy", "hau", "tout"].map(k => { const q = e[k] || [0, 0, 0], a = q[0] * Math.PI / 180, c = q[1] / 100 * .13; return [Math.cos(a) * c, Math.sin(a) * c, q[2] / 100 * .3]; }); if (z.flat().some(Boolean)) { u.aGr = true; u.gr = new Float32Array(z.flat()); u.grr = [(e.bal || 0) / 100, (e.fond == null ? 50 : e.fond) / 100]; } }
      if (r.rem && r.rem.length) { const l = r.rem.filter(x => x.de && !x.off).slice(0, 4); if (l.length) { u.nrc = l.length; const a = [], b = []; l.forEach(x => { const d = lab(x.de), e = lab(x.en || x.de); a.push(...d, .03 + (x.tol == null ? 40 : x.tol) / 100 * .3); b.push(x.lum ? e[0] - d[0] : 0, e[1], e[2], (x.f == null ? 100 : x.f) / 100); }); while (a.length < 16) { a.push(0, 0, 0, 0); b.push(0, 0, 0, 0); } u.rca = new Float32Array(a); u.rcb = new Float32Array(b); } }
      u.aLab = !!(tsl || u.aBn || u.aGr || u.nrc || u.vib || u.sat);
      if (r.duo && r.duo.c && r.duo.f !== 0) { const c = r.duo.c; u.aDuo = true; u.duo = (r.duo.f == null ? 100 : r.duo.f) / 100; u.Du = lut("d" + JSON.stringify(c), () => degrade(c)); }
      return w || u.expo || u.aBase || u.aLut || u.aLab || u.aDuo ? u : null;
    }
    function degrade(c) { const k = document.createElement("canvas"); k.width = 256; k.height = 1; const x = k.getContext("2d"), d = x.createLinearGradient(.5, 0, 255.5, 0); c.forEach((v, i) => d.addColorStop(Array.isArray(v) ? v[1] : i / Math.max(1, c.length - 1), Array.isArray(v) ? v[0] : v)); x.fillStyle = d; x.fillRect(0, 0, 256, 1); return texture(256, 1, new Uint8Array(x.getImageData(0, 0, 256, 1).data.buffer)); }
    function base(t) {                // la clarté de chaque région, sans baver sur les contours (filtre guidé, sur une petite image)
      const k = Math.min(1, 320 / Math.max(t.l, t.h)), p = reduit(t, Math.max(1, Math.round(t.l * k)), Math.max(1, Math.round(t.h * k))), a = enchaine("lum", p, {}), s = Math.max(p.l, p.h) * .018, b = flou(a, s), c = enchaine("guide", b, {}), d = flou(c, s);
      [p, a, b, c].forEach(rends); return d;
    }
    function ton(t, r, force) {
      const u = tons(r); if (!u) return null; let b = null, f = null; if (force != null) u.force = force;
      if (u.aBase) { b = u.Bs = base(t); if (u.text) { const l = enchaine("lum", t, {}); f = u.Fi = flou(l, Math.max(.6, Math.max(t.l, t.h) * .0022)); rends(l); } }
      const s = enchaine("ton", t, u); rends(b); rends(f); return s;
    }
    m.ton = ton;
    const debruite = (t, p, ech, bl, bc) => enchaine("bruit", t, { pas: p * Math.max(.5, Math.min(1.5, ech)), sl: bl ? .004 + Math.pow(bl, 1.5) * .075 / Math.sqrt(p) : 0, sc: bc ? .02 + bc * .16 : 0 });
    function nettete(t, r, ech) { const k = val(r, "nett") / 100; if (!k) return null; const f = flou(t, Math.max(.35, val(r, "nettr") * ech)), s = enchaine("nettete", t, { F: f, force: k * 3, masque: val(r, "nettm") / 100 }); rends(f); return s; }
    function parEndroits(t, r, ech) { // les réglages d'une zone : lumière et couleur, puis bruit, netteté, flou ; rien s'ils ne changent rien
      let n = ton(t, r); const suit = x => { if (!x) return; rends(n); n = x; }, b = val(r, "brul") / 100, f = val(r, "flou") / 100;
      if (b) for (const p of [1, 2, 4]) suit(debruite(n || t, p, ech, b, b * .6)); suit(nettete(n || t, r, ech)); if (f) suit(flou(n || t, Math.pow(f, 1.6) * Math.max(t.l, t.h) * .03 + .3)); return n;
    }
    /* o : { l, h } la taille voulue (sinon celle du cadre, en points d'origine) ; cadre: un autre cadre que celui de la recette (l'outil « Recadrer ») ;
       nu: 1, la géométrie seule (« avant ») ; simple: 1, sans ce qui dépend des bords (effets, marge) ; t: le temps, pour ce qui bouge (vidéo) ;
       dim: [L, H], la taille d'un film : l'image y tient en entier, le fond autour (noir, sauf avis contraire) ; vers: où dessiner, au lieu de la toile ; veut: un objet vide, où l'on met de quoi faire repasser le sujet devant (S, la surface du sujet, à rendre ; bo, où elle tombe). Rend la toile, ou « vers ». */
    m.rendre = (img, r, o) => {
      if (m.perdu || g.isContextLost()) { perdue(); return o && o.vers || toile; } try { return rendre(img, r, o); } catch (e) { if (!g.isContextLost()) throw e; perdue(); return o && o.vers || toile; }
    };
    function rendre(img, r, o) {
      o = o || {}; const c = StudioGeo.complet(o.cadre || r.cadre), [l0, h0] = StudioGeo.taille(img.l, img.h, c), k0 = Math.min(1, MAX / Math.max(l0, h0)), F = o.dim ? m.dansFilm(c, img, r.bord, o.dim) : null, L = F ? F.l : Math.max(1, Math.round(o.l || l0 * k0)), H = F ? F.h : Math.max(1, Math.round(o.h || L * h0 / l0)), ech = L / l0;
      const { M, lent, asp } = StudioGeo.carte(img.l, img.h, c), droit = !(c.a % 90) && !c.pv && !c.ph && !c.lent, meme = Math.abs(ech - 1) < 1e-3 && droit, t0 = Date.now();
      let faits = 1, t = cible(L, H); passe("geo", t, { T: img, M, lent, asp, n: meme ? 0 : ech < .85 ? 2 : 1, vide: !!c.vide || !!o.cadre });
      const suj = r.suj || (img.vif ? {} : undefined), geo = { L: img.l, H: img.h, c, img, suj }, suit = n => { if (n && n !== t) { rends(t); faits++; t = n; } };      // la surface d'avant ressert tout de suite : même une très grande photo tient en mémoire
      if (!o.nu) {
        if (r.rep && r.rep.length && typeof StudioRepare !== "undefined") StudioRepare.pose(m, img, t, r.rep, geo);
        const bl = val(r, "brul") / 100, bc = val(r, "bruc") / 100;
        if (bl || bc) for (const p of [1, 2, 4]) suit(debruite(t, p, ech, bl, bc));
        suit(ton(t, r));
        if (r.filtre && r.filtre.r && r.filtre.f !== 0) suit(ton(t, r.filtre.r, (r.filtre.f == null ? 100 : r.filtre.f) / 100));
        for (const l of r.loc || []) if (!l.off && l.r) { const n = parEndroits(t, l.r, ech); if (n) { suit(StudioEffets.mele(m, t, n, { f: l.f, z: l.z }, geo)); rends(n); } }
        const ne = nettete(t, r, ech); if (ne) suit(ne);
        if (!o.simple) {
          if (suj && typeof StudioSujet !== "undefined") suit(StudioSujet.pose(m, img, t, r.suj ? r : Object.assign({}, r, { suj }), geo, !!o.veut || !F && !o.cadre && (r.sur || []).some(i => i.der && !i.off)));      // le sujet détouré : son fond, son contour, son ombre, sa place
          const pile = (r.filtre && r.filtre.r && r.filtre.r.fx || []).map(e => Object.assign({}, e, { f: (e.f == null ? 100 : e.f) * (r.filtre.f == null ? 100 : r.filtre.f) / 100 })).concat(r.fx || []);
          for (const e of pile) if (!e.off && typeof StudioEffets !== "undefined") suit(StudioEffets.pose(m, t, e, { ech, t: o.t || 0, ref: Math.max(L, H) / 1800, geo }));
        }
      }
      const b = F ? Object.assign({ fond: "#000000" }, r.bord, r.bord && r.bord.fond === "vide" ? { fond: "#000000" } : null) : !o.simple && !o.nu && r.bord || null, D = F || m.dims(l0, h0, b), kx = F ? 1 : L / l0, tl = F ? o.dim[0] : b ? Math.max(1, Math.round(D.l * kx)) : L, th = F ? o.dim[1] : b ? Math.max(1, Math.round(D.h * kx)) : H, net = o.nu || o.simple || o.vers ? 0 : 1;
      if (!o.vers && (toile.width !== tl || toile.height !== th)) { toile.width = tl; toile.height = th; }
      const u = { T: t, dim: [tl, th], boite: [Math.round(D.x * kx), Math.round(D.y * kx), L, H], coin: b && b.coin ? b.coin / 100 : 0, trame: net && faits > 1 ? 1 : 0, alerte: !!o.alerte, fond: [0, 0, 0, 0] }; let f = null;
      if (b) {
        if (b.fond === "flou") { const e = cible(Math.max(8, Math.round(tl / 4)), Math.max(8, Math.round(th / 4))); couvre(t, e, tl / th); f = flou(e, Math.max(e.l, e.h) * .035); rends(e); u.floue = true; u.F = f; }
        else if (b.fond && b.fond !== "vide") { const v = [1, 3, 5].map(i => parseInt(b.fond.substr(i, 2), 16) / 255); u.fond = [...v, 1]; }
        if (b.omb) { const q = Math.min(L, H) / 100; u.omb = b.omb / 100; u.ombf = Math.max(.5, (b.ombf == null ? 40 : b.ombf) / 100 * 14 * q); u.ombd = [0, (b.ombd == null ? 30 : b.ombd) / 100 * 8 * q]; }
      }
      const sur = !F && !o.nu && !o.simple && !o.cadre && r.sur && r.sur.length && typeof StudioDessus !== "undefined" ? r.sur : null;      // les textes, les formes, les images posés dessus
      if (sur) { const e = cible(tl, th); passe("fin", e, u); rends(f); rends(t); let n;
        if (geo.devant) { const x = StudioDessus.pose(m, e, sur.filter(i => i.der), tl, th), y = StudioSujet.devant(m, e, x, geo.devant, [u.boite[0] / tl, u.boite[1] / th, L / tl, H / th]), l = sur.filter(i => !i.der); if (x !== e) rends(x); n = l.length ? StudioDessus.pose(m, y, l, tl, th) : y; if (n !== y) rends(y); }      // ce qui passe derrière le sujet, lui, puis le reste
        else n = StudioDessus.pose(m, e, sur, tl, th); passe("copie", o.vers || null, { T: n }); if (n !== e) rends(n); rends(e); }
      else { passe("fin", o.vers || null, u); rends(f); rends(t); } if (o.veut && geo.devant) { o.veut.S = geo.devant; o.veut.bo = [u.boite[0] / tl, u.boite[1] / th, L / tl, H / th]; } else rends(geo.devant); m.duree = Date.now() - t0; return o.vers || toile;
    }
    const couvre = (t, e, r) => { const a = t.l / t.h, sx = a > r ? r / a : 1, sy = a > r ? 1 : a / r, z = 1.12; passe("couvre", e, { T: t, k: [sx / z, sy / z] }, `uniform vec2 k; void main(){ sort = vec4(nu(texture(T, (uv - .5) * k + .5)) * .82, 1.); }`); };      // l'image, agrandie pour remplir la marge, un peu plus sombre
    m.voile = (img, r, z, o) => {     // la zone z seule, en rouge, à poser sur l'image : rend la toile
      const c = StudioGeo.complet(r.cadre), [l, h] = StudioGeo.taille(img.l, img.h, c), L = Math.max(1, Math.round(o.l)), H = Math.max(1, Math.round(L * h / l)), t = cible(L, H), geo = { L: img.l, H: img.h, c, img, suj: r.suj || (img.vif ? {} : undefined) }, v = z.voile ? z.voile(m, t, geo) : StudioEffets.voile(m, t, z, geo, [1, .17, .36]);
      if (toile.width !== L || toile.height !== H) { toile.width = L; toile.height = H; } passe("copie", null, { T: v }); rends(t); rends(v); return toile;
    };
    m.dims = (l, h, b) => {           // la taille finie, marge et format compris ; x, y : où est l'image dedans
      if (!b) return { l, h, x: 0, y: 0 }; const q = Math.min(l, h) / 100, mg = (b.marge || 0) * q; let L = l + 2 * mg, H = h + 2 * mg + (b.bas || 0) * q; const r = +b.format || 0;
      if (r) { if (L / H < r) L = H * r; else H = L / r; }
      L = Math.round(L); H = Math.round(H); return { l: L, h: H, x: Math.round((L - l) / 2), y: Math.round((H - h - (b.bas || 0) * q) / 2) };
    };
    m.dansFilm = (c, img, b, [W, K]) => {      // où tombe l'image dans un film de W × K : { x, y, l, h }, marge et bas de page compris
      const [Wo, Ko] = StudioGeo.tourne(img.l, img.h, c), l = c.l * Wo, h = c.h * Ko, q = Math.min(l, h) / 100, mg = (b && b.marge || 0) * q, bas = (b && b.bas || 0) * q, s = Math.min(W / (l + 2 * mg), K / (h + 2 * mg + bas)), x = Math.max(1, Math.round(l * s)), y = Math.max(1, Math.round(h * s));
      if (!mg && !bas && Math.abs(x - W) < Math.max(2, W * .004) && Math.abs(y - K) < Math.max(2, K * .004)) return { x: 0, y: 0, l: W, h: K };      // la même forme, à un point près : pas de filet noir au bord
      return { x: Math.round((W - x) / 2), y: Math.round((K - y - bas * s) / 2), l: x, h: y };
    };
    m.compte = (img, r, o) => {       // combien de points de chaque valeur, sur une petite image
      const c = StudioGeo.complet(r.cadre), [l, h] = StudioGeo.taille(img.l, img.h, c), k = Math.min(1, 220 / Math.max(l, h)), L = Math.max(1, Math.round(l * k)), H = Math.max(1, Math.round(h * k)); m.rendre(img, r, Object.assign({ l: L, h: H, simple: 1 }, o));
      const u = new Uint8Array(L * H * 4), n = { r: new Uint32Array(256), v: new Uint32Array(256), b: new Uint32Array(256), l: new Uint32Array(256), points: 0, px: u, L, H }; g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(0, 0, L, H, g.RGBA, g.UNSIGNED_BYTE, u);
      for (let i = 0; i < u.length; i += 4) if (u[i + 3] > 250) { n.r[u[i]]++; n.v[u[i + 1]]++; n.b[u[i + 2]]++; n.l[Math.round(.2126 * u[i] + .7152 * u[i + 1] + .0722 * u[i + 2])]++; n.points++; }
      return n;
    };
    m.ferme = () => { luts.forEach(t => g.deleteTexture(t.t)); luts.clear(); m.allege(); const p = g.getExtension("WEBGL_lose_context"); if (p) p.loseContext(); };
    return m;
  }
  /* une image de n'importe où → une toile, redressée comme l'appareil photo l'a prise, à la taille que la carte graphique accepte */
  async function lisImage(f, max, points) {
    const vecteur = /svg/i.test(f.type) || /\.svg$/i.test(f.name); let i = null, u = "";
    try { if (!vecteur) i = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) { i = null; }
    if (!i) { u = URL.createObjectURL(vecteur && !f.type ? new Blob([f], { type: "image/svg+xml" }) : f); i = new Image(); i.src = u; try { await i.decode(); } catch (e) { URL.revokeObjectURL(u); throw Object.assign(new Error("ce format ne se lit pas ici"), { format: true }); } }
    let l = i.naturalWidth || i.width || 1600, h = i.naturalHeight || i.height || 1200; if (vecteur && Math.max(l, h) < 1600) { const k = 1600 / Math.max(l, h); l *= k; h *= k; }
    const k = Math.min(1, max / Math.max(l, h), Math.sqrt((points || 36e6) / (l * h))), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(l * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, c.width, c.height); if (i.close) i.close(); if (u) URL.revokeObjectURL(u); return c;
  }
  return { ouvre, lisImage, REGLAGES, val, tableau, spline, blancs, droite };
})();
