/* Origami Atelier : le fil de la page. Un fil se tend du haut en bas de la page à mesure qu'on la fait défiler ; au bout, un funambule, un avion en papier, une aiguille…
   Sert au site (collé par mep.py dans les pages qui en ont un, avec le seul trait et le seul compagnon choisis) et à l'éditeur.

     MepFil.pose(doc, d)          d : les réglages (voir anime-fils.js, filCompile) ; rien : plus de fil
     MepFil.vignette(toile, d)    rend f(t) : le fil et son compagnon dans une petite toile, pour le catalogue

   Le fil est un tracé en points de la page (T, ci-dessous). Une seule toile, un peu plus haute que l'écran, le dessine ; posée dans la page et non sur l'écran, elle
   défile avec elle sans trembler, et se replace à l'image suivante. Chaque point du tracé porte une clé, entre sa hauteur dans la page et la longueur déjà parcourue :
   c'est elle que le défilement fait avancer, pour que le compagnon traverse l'écran d'un bord à l'autre sans jamais le quitter des yeux.

   Trois sortes de morceaux, entre deux marques, dont le site n'emporte que les siens :
     T.nom(G)        le tracé : rend des points [x, y] à relier ; G : { W, H, vh, y: les hauteurs où deux sections se touchent, m: la marge, f, n, h(i) le hasard }
     L.nom(x, S, G)  le trait : S, la liste des morceaux visibles, chacun une suite de points { x, y, a (l'angle), l (la longueur depuis le départ) }
     B.nom(x, o)     le compagnon, dessiné autour de 0,0, l'avant vers la droite et le fil à ses pieds ; o : { a, l, t, v (il avance : 0 à 1), fin, c: les couleurs, pente } */
var MepFil = (function () {
  "use strict";
  var T = {}, L = {}, B = {}, TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, doux = function (v) { v = borne(v, 0, 1); return v * v * (3 - 2 * v); };
  var hasard = function (g) { return function (i) { var s = sin(i * 127.1 + g * 311.7 + 7.3) * 43758.5453; return s - Math.floor(s); }; };
  var pc = function (v) { return v == null || v === "" ? 1 : v / 100; };

  /* ---------- le tracé ---------- */
/*[marge]*/
  /* Il descend le long d'un bord, puis traverse entre deux sections, comme une corde tendue, et reprend de l'autre côté. */
  T.marge = function (G) {
    var P = [], c = G.h(1) < 0.5 ? 1 : -1, m = G.m, X = function (s, y) { return (s > 0 ? G.W - m : m) + sin(y * 0.011 + G.h(3) * 9) * m * 0.34 * G.f; }, y = -30, i, k, Y = G.y.length ? G.y : [G.H * 0.5];
    P.push([X(c, y), y]);
    Y.forEach(function (b, j) {
      var pente = (G.h(j + 20) - 0.5) * 46 * G.f, de = b - pente, a = b + pente, r = min(46, G.W * 0.09); for (y += 70; y < de - r - 40; y += 70) P.push([X(c, y), y]);
      var X0 = X(c, de - r), X1 = X(-c, a + r), x0 = X0 - c * r, x1 = X1 + c * r, creux = min(60, abs(x1 - x0) * 0.045) * G.f, fin = j === Y.length - 1 ? 0.6 : 1;
      for (i = 0; i < 4; i++) { k = i / 4 * PI / 2; P.push([X0 - c * r * (1 - cos(k)), de - r + r * sin(k)]); } for (i = 0; i <= 14; i++) { k = i / 14 * fin; P.push([x0 + (x1 - x0) * k, de + (a - de) * k + creux * 4 * k * (1 - k)]); }
      if (fin === 1) for (i = 1; i <= 4; i++) { k = i / 4 * PI / 2; P.push([x1 - c * r * sin(k), a + r * (1 - cos(k))]); } y = a + r - 20; c = -c;
    });
    return P;
  };
/*[/marge]*/
/*[vague]*/
  T.vague = function (G) { var P = [], A = (G.W / 2 - G.m * 0.6) * min(1, 0.82 * G.f), N = max(2, Math.round(G.H / G.vh * 1.25 * G.n)), i, k, s = G.h(1) < 0.5 ? 1 : -1; for (i = 0; i <= N * 16; i++) { k = i / (N * 16); P.push([G.W / 2 + s * sin(k * N * PI + 0.5) * A * (0.82 + 0.18 * sin(k * N * 1.9 + G.h(2) * 9)), -20 + k * (G.H - 40)]); } return P; };
/*[/vague]*/
/*[boucles]*/
  T.boucles = function (G) {
    var P = [], A = (G.W / 2 - G.m) * min(1, 0.8 * G.f), N = max(1, Math.round(G.H / G.vh * 0.9 * G.n)), s = G.h(1) < 0.5 ? 1 : -1, R = min(120, G.W * 0.1) * (0.7 + 0.3 * G.f), i, j, k, x, y;
    for (i = 0; i < N; i++) for (j = 0; j <= 24; j++) { k = (i + j / 24) / N; x = G.W / 2 + s * cos(k * N * PI) * A; y = -20 + k * (G.H - 60); P.push([x, y]); if (j === 12) { var d = s * (i % 2 ? 1 : -1), a0 = d > 0 ? 0 : PI, r = R * (0.75 + 0.5 * G.h(i + 9)); for (var q = 1; q < 20; q++) { var b = q / 20 * TAU; P.push([x + d * r * sin(b), y - r * (1 - cos(b))]); } } }
    return P;
  };
/*[/boucles]*/
/*[zigzag]*/
  T.zigzag = function (G) { var P = [], y = -20, i = 0, s = G.h(1) < 0.5 ? 1 : -1, pas = G.vh * 0.42 / G.n; P.vif = true; while (y < G.H - 30) { P.push([borne(G.W / 2 + s * (G.W / 2 - G.m) * (0.45 + 0.55 * G.h(i + 5)) * min(1.1, G.f), G.m * 0.5, G.W - G.m * 0.5), y]); s = -s; i++; y += pas * (0.45 + 1.1 * G.h(i + 40)); } P.push([G.W / 2, G.H - 30]); return P; };
/*[/zigzag]*/
/*[cables]*/
  /* Des câbles tendus d'un bord à l'autre, par-dessus la page ; il tourne hors de l'écran. */
  T.cables = function (G) {
    var P = [], s = G.h(1) < 0.5 ? 1 : -1, y = G.vh * 0.2, i = 0, pas = G.vh * 0.62 / G.n, k, j; while (y < G.H - 60) { var d = (0.05 + 0.13 * G.h(i + 5)) * G.W * G.f * 0.5, a = -s * (G.W / 2 + 90), fin = y + d + pas > G.H - 60 ? 0.8 : 1; for (j = 0; j <= 16; j++) { k = j / 16 * fin; P.push([G.W / 2 + a * (1 - 2 * k), y + d * k + 4 * k * (1 - k) * G.W * 0.028 * G.f, 1]); } y += d + pas * (0.6 + 0.8 * G.h(i + 60)); s = -s; i++; }
    return P;
  };
/*[/cables]*/
/*[bord]*/
  T.bord = function (G) { var P = [], c = G.h(1) < 0.5 ? 1 : -1, y; for (y = -30; y < G.H - 40; y += 46) P.push([(c > 0 ? G.W - G.m : G.m) + (sin(y * 0.013 * G.n + G.h(2) * 9) + 0.5 * sin(y * 0.031 * G.n)) * G.m * 0.42 * G.f, y]); return P; };
/*[/bord]*/

  /* Les points reliés en une courbe, mesurée : des points tous les 5 px, avec l'angle, la longueur et la clé. */
  function mesure(P, G) {
    var S = [], i, j, k, l = 0, n = P.length, pt = function (x, y) { var d = S[S.length - 1]; if (d) { var e = Math.sqrt((x - d.x) * (x - d.x) + (y - d.y) * (y - d.y)); if (e < 0.5) return; l += e; if (S.length === 1 || S.length > 1) d.a = Math.atan2(y - d.y, x - d.x); } S.push({ x: x, y: y, a: d ? d.a : 0, l: l }); };
    for (i = 0; i < n - 1; i++) {
      var a = P[i], b = P[i + 1], q = max(1, Math.ceil(Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) / 5)), z = P[i - 1] || a, w = P[i + 2] || b;
      for (j = 0; j < q; j++) { k = j / q; if (P.vif) pt(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); else { var k2 = k * k, k3 = k2 * k; pt(0.5 * (2 * a[0] + (b[0] - z[0]) * k + (2 * z[0] - 5 * a[0] + 4 * b[0] - w[0]) * k2 + (3 * a[0] - z[0] - 3 * b[0] + w[0]) * k3), 0.5 * (2 * a[1] + (b[1] - z[1]) * k + (2 * z[1] - 5 * a[1] + 4 * b[1] - w[1]) * k2 + (3 * a[1] - z[1] - 3 * b[1] + w[1]) * k3)); } }
    }
    if (n) pt(P[n - 1][0], P[n - 1][1]); if (S.length > 1) S[S.length - 1].a = S[S.length - 2].a;
    var y = -1e9, tot = l || 1, h0 = S.length ? S[0].y : 0, h = G.H - h0, d = 0; S.forEach(function (s) { y = max(y, s.y); d = max(d, y * 0.42 + (h0 + s.l / tot * h) * 0.58); s.k = d; }); S.long = l; return S;
  }

  /* ---------- le trait ---------- */
  function chemin(x, S) { x.beginPath(); S.forEach(function (M) { M.forEach(function (p, i) { if (i) x.lineTo(p.x, p.y); else x.moveTo(p.x, p.y); }); }); }
  /* Un point tous les « pas » pixels du fil, toujours les mêmes quand il s'allonge. */
  function tous(S, pas, f, bout) { S.forEach(function (M) { var n = Math.ceil(M[0].l / pas), i; for (i = 1; i < M.length; i++) { while (n * pas <= M[i].l && n * pas >= M[i - 1].l) { var a = M[i - 1], b = M[i], k = (n * pas - a.l) / (b.l - a.l || 1); f({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: b.a, l: n * pas }, n); n++; } } }); }
/*[fil]*/
  L.fil = function (x, S, G) { x.strokeStyle = G.c[0]; x.lineWidth = G.e; chemin(x, S); x.stroke(); };
/*[/fil]*/
/*[corde]*/
  L.corde = function (x, S, G) { var w = G.e * 2.1; x.strokeStyle = G.c[0]; x.lineWidth = w; chemin(x, S); x.stroke(); x.strokeStyle = G.c[1]; x.lineWidth = max(0.8, G.e * 0.55); x.beginPath(); tous(S, w * 1.25, function (p) { var c = cos(p.a), s = sin(p.a), u = w * 0.62, v = w * 0.4; x.moveTo(p.x - c * u + s * v, p.y - s * u - c * v); x.quadraticCurveTo(p.x, p.y, p.x + c * u - s * v, p.y + s * u + c * v); }); x.stroke(); };
/*[/corde]*/
/*[couture]*/
  L.couture = function (x, S, G) { var p = 9 + G.e * 2.6; x.strokeStyle = G.c[0]; x.lineWidth = G.e * 1.15; x.beginPath(); tous(S, p * 1.75, function (q) { var c = cos(q.a) * p / 2, s = sin(q.a) * p / 2; x.moveTo(q.x - c, q.y - s); x.lineTo(q.x + c, q.y + s); }); x.stroke(); x.fillStyle = G.c[1]; tous(S, p * 1.75, function (q) { var c = cos(q.a) * p * 0.66, s = sin(q.a) * p * 0.66, r = max(1, G.e * 0.55); [-1, 1].forEach(function (z) { x.beginPath(); x.arc(q.x + c * z, q.y + s * z, r, 0, TAU); x.fill(); }); }); };
/*[/couture]*/
/*[crayon]*/
  L.crayon = function (x, S, G) { var q = Math.floor(G.t * 5 * G.v) % 97, al = x.globalAlpha; x.strokeStyle = G.c[0]; for (var z = 0; z < 3; z++) { x.globalAlpha = al * (z ? 0.5 : 0.95); x.lineWidth = G.e * (z ? 0.55 : 0.9); x.beginPath(); S.forEach(function (M) { M.forEach(function (p, i) { if (i % 3 && i < M.length - 1) return; var r = G.e * (0.35 + z * 0.55), n = Math.round(p.l / 15), a = (G.h(n * 1.7 + z * 31 + q) - 0.5) * 2 * r, b = (G.h(n * 2.3 + z * 57 + q) - 0.5) * 2 * r; if (i) x.lineTo(p.x + a, p.y + b); else x.moveTo(p.x + a, p.y + b); }); }); x.stroke(); } x.globalAlpha = al; };
/*[/crayon]*/
/*[pinceau]*/
  /* Une plume large tenue de biais : le trait grossit et s'affine selon où il va. */
  L.pinceau = function (x, S, G) { x.fillStyle = G.c[0]; S.forEach(function (M) { var A = [], Z = []; M.forEach(function (p, i) { var w = G.e * (0.35 + 1.9 * abs(sin(p.a - 0.7)) + 0.35 * sin(p.l * 0.021)) * min(1, (M.fin - p.l) / 30 + 0.15) * 0.75, c = -sin(p.a) * w, s = cos(p.a) * w; A.push([p.x + c, p.y + s]); Z.push([p.x - c, p.y - s]); }); x.beginPath(); A.concat(Z.reverse()).forEach(function (q, i) { x[i ? "lineTo" : "moveTo"](q[0], q[1]); }); x.closePath(); x.fill(); }); };
/*[/pinceau]*/
/*[neon]*/
  L.neon = function (x, S, G) { var al = x.globalAlpha, v = G.v && G.h(Math.floor(G.t * 9)) < 0.06 ? 0.55 : 1, i; x.strokeStyle = G.c[0]; for (i = 5; i > 0; i--) { x.globalAlpha = al * 0.1 * v; x.lineWidth = G.e * (1 + i * 1.9); chemin(x, S); x.stroke(); } x.globalAlpha = al * v; x.lineWidth = G.e * 1.15; x.stroke(); x.strokeStyle = G.c[1]; x.lineWidth = G.e * 0.45; x.stroke(); x.globalAlpha = al; };
/*[/neon]*/
/*[ruban]*/
  /* Un ruban de papier qui vrille : l'endroit, l'envers, et le pli entre les deux. */
  L.ruban = function (x, S, G) {
    var w = G.e * 3.4, f = function (l) { return cos(l * 0.019 + G.t * 0.5 * G.v) + 0.28 * sin(l * 0.007); };
    S.forEach(function (M) { var A = [], Z = [], s0 = 0; var ferme = function () { if (A.length > 1) { x.fillStyle = G.c[s0 > 0 ? 0 : 1]; x.beginPath(); A.concat(Z.reverse()).forEach(function (q, i) { x[i ? "lineTo" : "moveTo"](q[0], q[1]); }); x.closePath(); x.fill(); } A = []; Z = []; };
      M.forEach(function (p) { var k = f(p.l), s = k < 0 ? -1 : 1, h = max(0.09, abs(k)) * w * 0.8, c = -sin(p.a - 0.55) * h, d = cos(p.a - 0.55) * h; if (s !== s0 && A.length) { A.push([p.x + c, p.y + d]); Z.push([p.x - c, p.y - d]); ferme(); } s0 = s; A.push([p.x + c, p.y + d]); Z.push([p.x - c, p.y - d]); }); ferme(); });
  };
/*[/ruban]*/
/*[fanions]*/
  L.fanions = function (x, S, G) {
    x.strokeStyle = G.c[0]; x.lineWidth = max(1, G.e * 0.6); chemin(x, S); x.stroke(); var l = 15 + G.e * 3.4, N = G.c.length;
    tous(S, l * 1.35, function (p, n) { var r = G.h(n + 3), b = sin(G.t * 2.1 * G.v + n * 0.9 + r * 3) * 0.16 + (r - 0.5) * 0.16, c = cos(p.a), s = sin(p.a), raide = abs(s) > 0.8, u = l * 0.5, h = l * 1.18, ux = -sin(b), uy = cos(b); if (raide) { ux = (c >= 0 ? 1 : -1) * (s > 0 ? -1 : 1) * 0.55; uy = 0.84; } x.fillStyle = G.c[1 + n % max(1, N - 1)] || G.c[0]; x.beginPath(); x.moveTo(p.x - c * u, p.y - s * u); x.lineTo(p.x + c * u, p.y + s * u); x.quadraticCurveTo(p.x + c * u * 0.5 + ux * h * 0.5 + b * 9, p.y + s * u * 0.5 + uy * h * 0.5, p.x + ux * h, p.y + uy * h); x.quadraticCurveTo(p.x - c * u * 0.5 + ux * h * 0.5 + b * 9, p.y - s * u * 0.5 + uy * h * 0.5, p.x - c * u, p.y - s * u); x.fill(); });
  };
/*[/fanions]*/
/*[ampoules]*/
  L.ampoules = function (x, S, G) {
    var al = x.globalAlpha, r = 3.2 + G.e * 1.15; x.strokeStyle = G.c[0]; x.lineWidth = max(1, G.e * 0.6); chemin(x, S); x.stroke();
    tous(S, r * 7.5, function (p, n) { var v = G.v ? 0.62 + 0.38 * sin(G.t * (1.2 + G.h(n) * 1.8) * G.v + n * 2.1) : 0.9, X = p.x, Y = p.y + r * 1.9, g = x.createRadialGradient(X, Y, 0, X, Y, r * 4.4), q = G.c[1 + n % max(1, G.c.length - 1)] || G.c[0]; x.fillStyle = G.c[0]; x.fillRect(p.x - r * 0.36, p.y, r * 0.72, r * 0.95); x.globalAlpha = al * 0.5 * v; x.fillStyle = g; g.addColorStop(0, q); g.addColorStop(1, G.vide(q)); x.beginPath(); x.arc(X, Y, r * 4.4, 0, TAU); x.fill(); x.globalAlpha = al * (0.55 + 0.45 * v); x.fillStyle = q; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); x.globalAlpha = al; });
  };
/*[/ampoules]*/
/*[pas]*/
  /* Pas de trait : des traces de pieds nus, l'un après l'autre. */
  L.pas = function (x, S, G) { var k = 0.72 + G.e * 0.16; x.fillStyle = G.c[0]; tous(S, 27 * k, function (p, n) { var z = n % 2 ? 1 : -1; x.save(); x.translate(p.x - sin(p.a) * 7.5 * k * z, p.y + cos(p.a) * 7.5 * k * z); x.rotate(p.a + z * 0.13); x.scale(k, k * z); x.beginPath(); x.ellipse(-4.6, 0, 3.3, 2.9, 0, 0, TAU); x.ellipse(1.6, -0.3, 5.2, 3.5, 0.1, 0, TAU); x.fill(); [[8.3, -3.2, 1.75], [9.1, -0.6, 1.3], [8.7, 1.4, 1.15], [7.8, 3, 1], [6.5, 4.2, 0.9]].forEach(function (o) { x.beginPath(); x.arc(o[0], o[1], o[2], 0, TAU); x.fill(); }); x.restore(); }); };
/*[/pas]*/
/*[glitch]*/
  /* Un fil qui bugue : par moments, des tranches se décalent, avec leurs fantômes de couleur. */
  L.glitch = function (x, S, G) {
    var q = Math.floor(G.t * 9 * G.v), h = hasard(q + 3), fort = G.v ? (h(1) < 0.34 ? 1 : 0.12) : 0.5, dec = function (p, z) { var b = Math.floor(p.l / (26 + 34 * G.h(7))), k = h(b + 11); return k < 0.24 * (0.3 + fort) ? (h(b + 77) - 0.5) * (20 + 34 * fort) * z : 0; };
    [[1, 1.45], [2, -1.1], [0, 1]].forEach(function (c, j) { x.strokeStyle = G.c[c[0]]; x.lineWidth = G.e * (j < 2 ? 0.9 : 1.1); x.beginPath(); S.forEach(function (M) { var av = null; M.forEach(function (p, i) { var d = dec(p, c[1]) + (j < 2 ? c[1] * (0.8 + 2.4 * fort) : 0), X = p.x + d, Y = p.y; if (!i || av !== d) x.moveTo(X, Y); else x.lineTo(X, Y); av = d; }); }); x.stroke(); });
  };
/*[/glitch]*/
/*[points]*/
  L.points = function (x, S, G) { tous(S, 6 + G.e * 3, function (p, n) { var r = G.e * (0.45 + 0.75 * G.h(n)); x.fillStyle = G.c[n % 5 === 0 ? 1 : 0]; x.beginPath(); x.arc(p.x + (G.h(n + 50) - 0.5) * G.e * 1.5, p.y + (G.h(n + 90) - 0.5) * G.e * 1.5, r, 0, TAU); x.fill(); }); };
/*[/points]*/

  /* ---------- le compagnon ---------- */
  var membre = function (x, P, w) { x.lineWidth = w; x.beginPath(); x.moveTo(P[0], P[1]); for (var i = 2; i < P.length; i += 2) x.lineTo(P[i], P[i + 1]); x.stroke(); };
  /* Une jambe ou un bras, du haut (x0, y0) au bout (x1, y1), plié au milieu du côté s. */
  var plie = function (x, x0, y0, x1, y1, l, s, w) { var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1, h = Math.sqrt(max(0, l * l - d * d / 4)); membre(x, [x0, y0, (x0 + x1) / 2 - dy / d * h * s, (y0 + y1) / 2 + dx / d * h * s, x1, y1], w); };
/*[funambule]*/
  /* Il marche sur le fil avec son balancier ; quand le fil descend trop raide, il s'y suspend et glisse ; au bout, il salue. */
  B.funambule = function (x, o) {
    var ph = o.l / 9, c = o.c, t = o.t, bal = sin(t * 1.7) * 0.07 + sin(t * 2.9) * 0.04; x.lineCap = x.lineJoin = "round"; x.strokeStyle = x.fillStyle = c[0];
    if (o.raide) {
      var b = sin(t * 3.2) * 0.16 * (0.4 + o.v); x.save(); x.rotate(b + 0.05); membre(x, [-3, 0, -2, 13, 0, 17], 3); membre(x, [3, 0, 3, 13, 0, 17], 3); x.beginPath(); x.arc(0.6, 9.5, 4.1, 0, TAU); x.fill(); membre(x, [0, 17, 0, 30], 6.2); plie(x, 0, 30, -2 + b * 20, 46, 8.6, 1, 3.4); plie(x, 0, 30, 3.5 + b * 26, 45, 8.6, 1, 3.4); x.restore(); return;
    }
    var s = o.fin ? doux((sin(t * 1.5) - 0.1) * 1.7) : 0, pas = o.v > 0.03 ? 1 : 0.35, g = function (q) { var z = (ph / TAU + q) % 1, k = z < 0.55 ? 1 - z / 0.55 * 2 : -1 + (z - 0.55) / 0.45 * 2; return [k * 7.5 * pas, z < 0.55 ? 0 : -sin((z - 0.55) / 0.45 * PI) * 4.5 * pas]; }, A = g(0), D = g(0.5), h = -21.5 + abs(cos(ph)) * 0.9, lean = bal + o.pente * 0.25;
    plie(x, 0, h, D[0], D[1], 11, 1, 3.4); plie(x, 0, h, A[0], A[1], 11, 1, 3.4); x.save(); x.translate(0, h); x.rotate(lean + s * 1.15); membre(x, [0, 0, 0, -14], 6.4); x.beginPath(); x.arc(0.8, -22.4, 4.4, 0, TAU); x.fill();
    if (o.fin) { plie(x, 0, -13, 11 - 6 * s, -20 + 22 * s, 7.4, -1, 2.9); plie(x, 0, -13, -12, -19 + 8 * s, 7.4, 1, 2.9); x.restore(); return; }
    x.rotate(-lean * 1.2 - bal * 1.5); x.strokeStyle = c[1]; x.lineWidth = 1.7; x.beginPath(); x.moveTo(-40, 4.5); x.quadraticCurveTo(0, -13, 40, 4.5); x.stroke(); x.strokeStyle = c[0]; plie(x, 0, -13, 8.5, -4.2, 6.6, -1, 2.9); plie(x, 0, -13, -8, -4.2, 6.6, 1, 2.9); x.restore();
  };
/*[/funambule]*/
/*[monocycle]*/
  B.monocycle = function (x, o) {
    var r = 10.5, a = o.l / r, c = o.c, b = sin(o.t * 1.9) * 0.08 + o.pente * 0.2; x.lineCap = x.lineJoin = "round"; x.strokeStyle = c[1]; x.lineWidth = 2.2; x.beginPath(); x.arc(0, -r, r - 1, 0, TAU); x.stroke(); x.lineWidth = 0.8; x.beginPath(); for (var i = 0; i < 6; i++) { x.moveTo(0, -r); x.lineTo(cos(a + i * PI / 3) * r, -r + sin(a + i * PI / 3) * r); } x.stroke();
    var p = [cos(a) * 5, -r + sin(a) * 5], q = [-cos(a) * 5, -r - sin(a) * 5]; x.strokeStyle = x.fillStyle = c[0]; x.save(); x.translate(0, -r); x.rotate(b); membre(x, [0, 0, 0, -19], 2); membre(x, [-4.5, -20, 4.5, -20.5], 3); membre(x, [0, -22, 0.6, -36], 6.4); x.beginPath(); x.arc(1.4, -44.4, 4.4, 0, TAU); x.fill(); var z = sin(o.t * 2.3) * 4; plie(x, 0.5, -35, 14, -38 - z, 7.6, -1, 2.9); plie(x, 0.5, -35, -13, -38 + z, 7.6, 1, 2.9); x.restore(); var h = [-sin(-b) * 21, -r - 21]; plie(x, h[0], h[1], p[0], p[1], 10.5, 1, 3.4); plie(x, h[0], h[1], q[0], q[1], 10.5, 1, 3.4);
  };
/*[/monocycle]*/
/*[balle]*/
  B.balle = function (x, o) { var r = 13, a = o.l / r; x.save(); x.translate(0, -r); x.rotate(a); x.fillStyle = o.c[0]; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.fillStyle = o.c[1]; for (var i = 0; i < 3; i++) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, i * TAU / 3, i * TAU / 3 + TAU / 6); x.fill(); } x.fillStyle = o.c[0]; x.beginPath(); x.arc(0, 0, r * 0.3, 0, TAU); x.fill(); x.restore(); };
  B.balle.sur = 1;
/*[/balle]*/
/*[avion]*/
  B.avion = function (x, o) { var b = sin(o.t * 2.6) * 0.09; x.rotate(b); x.translate(4, 0); var f = function (P, c, s) { x.fillStyle = c; x.beginPath(); P.forEach(function (p, i) { x[i ? "lineTo" : "moveTo"](p[0], p[1]); }); x.closePath(); x.fill(); if (s) { x.fillStyle = "rgba(0,0,0," + s + ")"; x.fill(); } }; f([[20, 0], [-16, -15], [-9, -3]], o.c[0], 0.16); f([[20, 0], [-9, -3], [-12, 6]], o.c[0], 0.42); f([[20, 0], [-7, -1.5], [-16, 13]], o.c[0]); };
  B.avion.suit = 1;
/*[/avion]*/
/*[grue]*/
  B.grue = function (x, o) { var k = sin(o.t * (3.2 + o.v * 4)), f = function (P, c, s) { x.fillStyle = c; x.beginPath(); P.forEach(function (p, i) { x[i ? "lineTo" : "moveTo"](p[0], p[1]); }); x.closePath(); x.fill(); if (s) { x.fillStyle = "rgba(0,0,0," + s + ")"; x.fill(); } }; x.translate(0, -6 - k * 2); f([[-2, 0], [9, -2], [0, -21 * k - 6]], o.c[0], 0.42); f([[-4, 1], [-25, -12], [2, -3]], o.c[0], 0.25); f([[5, 1], [17, -15], [3, -4]], o.c[0], 0.1); f([[17, -15], [25, -11], [15, -12]], o.c[1]); f([[-9, 0], [0, -6], [9, 0], [0, 6]], o.c[0], 0.12); f([[-9, 0], [5, 1], [6, -3], [-8, -27 * k - 7]], o.c[0]); };
/*[/grue]*/
/*[aiguille]*/
  B.aiguille = function (x, o) { x.fillStyle = o.c[0]; x.beginPath(); x.moveTo(44, 0); x.quadraticCurveTo(6, -3.3, -3, -2.6); x.quadraticCurveTo(-7, 0, -3, 2.6); x.quadraticCurveTo(6, 3.3, 44, 0); x.ellipse(1.5, 0, 3.4, 1.1, 0, 0, TAU, true); x.fill("evenodd"); x.strokeStyle = o.c[1]; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-3, -7 - sin(o.t * 2) * 2, -12, -4); x.stroke(); };
  B.aiguille.suit = 1;
/*[/aiguille]*/
/*[ciseaux]*/
  B.ciseaux = function (x, o) { var a = 0.12 + 0.3 * abs(sin(o.l / 13)) + (o.v < 0.03 ? 0.05 * sin(o.t * 2) : 0); [1, -1].forEach(function (s) { x.save(); x.scale(1, s); x.rotate(a); x.fillStyle = o.c[0]; x.beginPath(); x.moveTo(34, 0); x.quadraticCurveTo(16, -5, -3, -3); x.lineTo(-3, 2); x.quadraticCurveTo(16, 1.4, 34, 0); x.fill(); x.strokeStyle = o.c[1]; x.lineWidth = 3.4; x.beginPath(); x.ellipse(-15, 7.4, 8.4, 5.4, 0.25, 0, TAU); x.stroke(); membre(x, [-8, 4, -1, -0.5], 4); x.restore(); }); x.fillStyle = o.c[1]; x.beginPath(); x.arc(0, 0, 1.8, 0, TAU); x.fill(); };
  B.ciseaux.suit = 1;
/*[/ciseaux]*/
/*[crayonb]*/
  B.crayonb = function (x, o) { var k = o.v > 0.03 ? sin(o.l / 4) * 0.1 : 0; x.rotate(-0.95 + k); var R = function (a, b, h, c) { x.fillStyle = c; x.fillRect(a, -h / 2, b - a, h); }; x.fillStyle = "#f3dfb8"; x.beginPath(); x.moveTo(0, 0); x.lineTo(11, -5); x.lineTo(11, 5); x.fill(); x.fillStyle = "#1b1730"; x.beginPath(); x.moveTo(0, 0); x.lineTo(4, -1.8); x.lineTo(4, 1.8); x.fill(); R(11, 46, 10, o.c[0]); x.fillStyle = "rgba(0,0,0,.2)"; x.fillRect(11, 1.6, 35, 3.4); x.fillStyle = "rgba(255,255,255,.28)"; x.fillRect(11, -5, 35, 2.6); R(46, 50, 10, "#c9c3d6"); R(50, 57, 9, o.c[1]); };
/*[/crayonb]*/
/*[meche]*/
  B.meche = function (x, o) { var q = Math.floor(o.t * 22), h = hasard(q), i; for (i = 0; i < 3; i++) { x.fillStyle = "rgba(160,155,180," + (0.16 - i * 0.045) + ")"; x.beginPath(); x.arc(-4 + sin(o.t * 2 + i * 2) * 5, -12 - i * 9 - (o.t * 14 % 9), 4 + i * 2.5, 0, TAU); x.fill(); } var g = x.createRadialGradient(0, 0, 0, 0, 0, 22); g.addColorStop(0, o.c[0]); g.addColorStop(1, o.vide(o.c[0])); x.globalAlpha *= 0.75; x.fillStyle = g; x.beginPath(); x.arc(0, 0, 22, 0, TAU); x.fill(); x.globalAlpha /= 0.75; x.strokeStyle = o.c[1]; x.lineCap = "round"; for (i = 0; i < 11; i++) { var a = h(i) * TAU, r = 5 + h(i + 20) * 17; x.lineWidth = 0.8 + h(i + 40) * 1.4; x.beginPath(); x.moveTo(cos(a) * r * 0.3, sin(a) * r * 0.3); x.lineTo(cos(a) * r, sin(a) * r); x.stroke(); } x.fillStyle = "#fff"; x.beginPath(); x.arc(0, 0, 2.6, 0, TAU); x.fill(); };
/*[/meche]*/
/*[lueur]*/
  B.lueur = function (x, o) { var r = 26 + sin(o.t * 2.2) * 4, g = x.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, o.c[0]); g.addColorStop(0.35, o.c[0]); g.addColorStop(1, o.vide(o.c[0])); x.globalAlpha *= 0.6; x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.globalAlpha /= 0.6; x.fillStyle = o.c[1]; x.beginPath(); x.arc(0, 0, 5, 0, TAU); x.fill(); };
/*[/lueur]*/
/*[oiseau]*/
  B.oiseau = function (x, o) { var k = sin(o.t * (5 + o.v * 6)); x.translate(0, -7 - k * 2.5); x.fillStyle = o.c[0]; x.beginPath(); x.moveTo(17, -2); x.quadraticCurveTo(9, -7, 2, -3); x.quadraticCurveTo(-6, 1, -20, -2); x.lineTo(-17, 4); x.quadraticCurveTo(-4, 8, 8, 3); x.quadraticCurveTo(14, 1, 17, -2); x.fill(); x.beginPath(); x.moveTo(5, -3); x.quadraticCurveTo(-1, -16 * k - 4, -15, -23 * k - 2); x.quadraticCurveTo(-11, -7 * k, -7, 1); x.fill(); x.fillStyle = o.c[1]; x.beginPath(); x.moveTo(15, -4); x.lineTo(24, -2); x.lineTo(15, 0); x.fill(); x.beginPath(); x.arc(11, -3, 1.1, 0, TAU); x.fill(); };
/*[/oiseau]*/

  /* ---------- ce que le fil et son compagnon se partagent ---------- */
  function outils(d, cs, W) {
    var G = { h: hasard(+d.g || 1), f: pc(d.f), n: max(0.2, pc(d.n)), v: pc(d.v), t: 0, c: cs, e: (W < 700 ? 2.1 : 2.8) * pc(d.e), m: borne(W * 0.045, 13, 74), vide: function (c) { var m = /^rgba?\(([\d.]+), ?([\d.]+), ?([\d.]+)/.exec(c); return m ? "rgba(" + m[1] + "," + m[2] + "," + m[3] + ",0)" : "transparent"; } };
    return G;
  }
  function morceaux(S, jusque, y0, y1) {      // la partie tracée du fil qui se voit entre y0 et y1, en suites de points
    var R = [], M = null, i, n = S.length, p; for (i = 0; i < n; i++) { p = S[i]; if (p.l > jusque) { if (M && i) { var a = S[i - 1], k = (jusque - a.l) / (p.l - a.l || 1); M.push({ x: a.x + (p.x - a.x) * k, y: a.y + (p.y - a.y) * k, a: p.a, l: jusque }); } break; } if (p.y > y0 && p.y < y1) { if (!M) { M = []; R.push(M); } M.push(p); } else M = null; }
    return R.filter(function (M) { M.fin = jusque; return M.length > 1; });
  }
  function lieu(S, l) { var a = 0, b = S.length - 1, m; if (b < 1) return null; while (b - a > 1) { m = a + b >> 1; if (S[m].l <= l) a = m; else b = m; } var p = S[a], q = S[b], k = borne((l - p.l) / (q.l - p.l || 1), 0, 1), u = S[max(0, a - 3)], w = S[min(S.length - 1, b + 3)]; return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k, a: Math.atan2(w.y - u.y, w.x - u.x) }; }
  function compagnon(x, d, G, S, l, o) {      // l : où il est ; o : { v, sens, fin, cs, k }
    var f = B[d.b], p = f && lieu(S, l); if (!p) return; var a = p.a, k = (G.petit ? 0.82 : 1.06) * pc(d.k), g = cos(a) < -0.02 ? -1 : 1, pente = Math.atan(Math.tan(a) * g) * (g < 0 ? 1 : 1); x.save(); x.translate(p.x, p.y); x.globalAlpha = 1;
    var q = { l: l, t: G.t * (G.v ? max(0.4, min(2, G.v)) : 0), v: o.v, fin: o.fin, c: o.cs, vide: G.vide, raide: false, pente: borne(pente * (g < 0 ? -1 : 1), -1, 1) };
    if (f.suit) { x.rotate(a + (o.sens < 0 ? PI : 0)); x.scale(k, k); } else if (f.sur) { x.rotate(a); if (g < 0) x.scale(1, -1); x.scale(k, k); } else { q.raide = abs(sin(a)) > 0.8; if (q.raide && d.b === "monocycle") { x.rotate(a); if (g < 0) x.scale(1, -1); q.pente = 0; } var z = (q.raide ? 1 : g) * (o.sens < 0 ? -1 : 1); x.scale(k * z, k); q.pente *= z; }
    f(x, q); x.restore();
  }

  /* ---------- le fil dans une page ---------- */
  function frontieres(doc, H) {        // les hauteurs où deux sections se touchent
    var win = doc.defaultView, W = doc.documentElement.clientWidth, Y = [], s = win.scrollY; [].forEach.call(doc.querySelectorAll("mep-s,section,main>*,body>div>section,footer"), function (e) { if (e.closest("mep-a,mep-f,dialog") || /^MEP-(FIL|D|LUM|O|X)$/.test(e.tagName)) return; var r = e.getBoundingClientRect(); if (r.width < W * 0.7 || r.height < (e.tagName === "FOOTER" ? 40 : 150)) return; var p = win.getComputedStyle(e).position; if (p === "fixed" || p === "absolute") return; var z = doc.__mepSuite && doc.__mepSuite.haut(e); Y.push(z != null ? z : r.top + s); });
    Y.sort(function (a, b) { return a - b; }); var R = []; Y.forEach(function (y) { if (y > 240 && y < H - 36 && (!R.length || y - R[R.length - 1] > 300)) R.push(y); }); return R;
  }
  function Page(doc) {
    var win = doc.defaultView, P = { doc: doc }, d = null, cs = [], cle = "", G = null, S = null, boite = null, toile = null, x = null, W = 0, H = 0, vh = 0, q = 1, haut = 0, l = 0, vise = 0, sens = 1, vite = 0, h = 0, avant = 0, dort = 0, tard = 0, ou = null, part = 0, calme = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches), MG = 160;
    var couleurs = function () { var st = win.getComputedStyle(doc.body), s = doc.createElement("span"); s.style.cssText = "position:absolute!important;visibility:hidden!important"; doc.body.appendChild(s); var r = (d.cs || []).concat(d.cb || []).map(function (v) { var m = /^var\((--[\w-]+)(?:,(.+))?\)$/.exec(v); s.style.color = m ? st.getPropertyValue(m[1]).trim() || m[2] || "#fff" : v; return win.getComputedStyle(s).color; }); s.remove(); return r; };
    var plein = function (v) { return v != null && v !== ""; };
    /* L'en-tête : le fil part d'en dessous, et passe derrière lui quand il reste en haut de l'écran. */
    var tete = function () {
      var r = { y: 0, z: "" }, W = doc.documentElement.clientWidth; [].some.call(doc.querySelectorAll("body>header,body>div>header,body>nav"), function (e) { var b = e.getBoundingClientRect(), c = win.getComputedStyle(e); if (c.display === "none" || b.width < W * 0.7 || b.height < 20 || b.height > 260) return false; var fixe = c.position === "fixed" || c.position === "sticky", h = fixe ? b.top : b.top + defile(); if (h > 60 || h < -5) return false; r.y = Math.round(h + b.height); if (fixe && +c.zIndex > 1) r.z = String(+c.zIndex - 1); return true; }); return r;
    };
    var defile = function () { return max(0, win.scrollY || doc.documentElement.scrollTop || 0); };
    P.mesure = function () {
      if (!d) return; boite.style.setProperty("height", "0", "important"); var e = doc.documentElement, t = tete(); W = e.clientWidth; boite.style.setProperty("z-index", d.der ? "-9997" : t.z || "8990", "important"); part = plein(d.y0) ? +d.y0 : t.y; boite.style.setProperty("display", d.sm && W < 700 ? "none" : "block", "important"); vh = win.innerHeight; H = max(e.scrollHeight, 50); boite.style.setProperty("height", H + "px", "important"); q = min(2, win.devicePixelRatio || 1, 2600 / max(W, vh + 2 * MG)); toile.width = Math.round(W * q); toile.height = Math.round(min(H, vh + 2 * MG) * q); toile.style.setProperty("height", min(H, vh + 2 * MG) + "px", "important");
      var n = (d.cs || []).length; cs = couleurs(); G = outils(d, cs.slice(0, n), W); G.b = cs.slice(n); G.petit = W < 700; G.W = W; G.H = H; G.vh = vh; G.y = d.t === "marge" ? frontieres(doc, H) : []; S = mesure((T[d.t] || function () { return []; })(G), G); S.vif = d.t === "zigzag"; va(); if (calme || d.q === "tout") l = calme ? S.long : vise; l = min(l, S.long);
    };
    var va = function () {             // où le défilement mène le fil
      if (!S || S.length < 2) { vise = 0; return; } var m = max(1, H - vh), p = borne(defile() / m, 0, 1), K = defile() + vh * (0.5 + 0.5 * p * p * p), a = 0, b = S.length - 1, z; if (m < 40) { vise = S.long; return; } while (b - a > 1) { z = a + b >> 1; if (S[z].k <= K) a = z; else b = z; } vise = p > 0.998 ? S.long : S[a].l + (S[b].l - S[a].l) * borne((K - S[a].k) / (S[b].k - S[a].k || 1), 0, 1);
    };
    var peint = function () {
      var y = defile(), h0 = toile.height / q; haut = borne(y - MG, 0, max(0, H - h0)); toile.style.setProperty("top", haut + "px", "important"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, toile.width, toile.height); if (!S || S.length < 2) return; x.setTransform(q, 0, 0, q, 0, -haut * q); x.save(); if (part > 0 && haut < part + 60) { x.beginPath(); x.rect(-50, part, W + 100, H); x.clip(); } x.lineCap = x.lineJoin = "round"; x.globalAlpha = 1;
      var M = morceaux(S, d.q === "tout" || calme ? S.long : l, haut - 40, haut + h0 + 40); if (M.length) L[d.s](x, M, G); ou = d.b && !calme ? l : null; if (ou != null && l > 1) compagnon(x, d, G, S, l, { v: min(1, abs(vite) / 260), sens: sens, fin: l > S.long - 2 && y > 40, cs: G.b }); x.restore();
    };
    var vif = function () { return G && G.v > 0 && (d.b || /^(crayon|neon|ruban|fanions|ampoules|glitch)$/.test(d.s)); };
    var image = function (nu) {
      h = 0; if (!d || doc.hidden) return; var dt = avant ? min(0.06, (nu - avant) / 1000) : 0.016; avant = nu; va(); var e = vise - l, pas = e * (1 - Math.exp(-dt * 5.5)), mx = max(900, abs(e) * 2.6) * dt; pas = borne(pas, -mx, mx); l += pas; if (abs(vise - l) < 0.4) l = vise; vite += (pas / dt - vite) * 0.25; if (abs(pas) > 0.25) sens = pas < 0 ? -1 : 1; if (abs(vite) < 2) vite = 0; G.t += dt;
      var bouge = l !== vise || vite || abs(haut - borne(defile() - MG, 0, max(0, H - toile.height / q))) > MG * 0.5; if (bouge || nu - dort > 32) { dort = nu; peint(); } if (bouge || vif()) h = win.requestAnimationFrame(image); else avant = 0;
    };
    var reveille = function () { if (!h && d && !calme) h = win.requestAnimationFrame(image); else if (calme && d) { peint(); } };
    var refait = function () { win.clearTimeout(tard); tard = win.setTimeout(function () { if (!d) return; P.mesure(); peint(); reveille(); }, 140); };
    win.addEventListener("scroll", reveille, { passive: true }); win.addEventListener("resize", refait); win.addEventListener("load", refait); doc.addEventListener("visibilitychange", reveille); var vieux = 0;
    if (win.ResizeObserver) new win.ResizeObserver(function () { var n = doc.body.offsetHeight; if (d && abs(n - vieux) > 1) { vieux = n; refait(); } }).observe(doc.body);
    P.pose = function (o) {
      var c = o ? JSON.stringify(o) : ""; if (c === cle && (!o || boite && boite.isConnected)) { if (d) { refait(); } return; } cle = c; var neuf = !d || !o || d.t !== o.t || d.g !== o.g; d = o && T[o.t] && L[o.s] ? o : null;
      if (!d) { if (boite) { boite.remove(); boite = null; } doc.body.removeAttribute("data-mepfil"); return; }
      if (!boite || !boite.isConnected) { boite = doc.createElement("mep-fil"); boite.setAttribute("aria-hidden", "true"); toile = doc.createElement("canvas"); boite.appendChild(toile); x = toile.getContext("2d"); doc.body.appendChild(boite); }
      if (d.der) doc.body.setAttribute("data-mepfil", "d"); else doc.body.removeAttribute("data-mepfil"); boite.style.setProperty("mix-blend-mode", d.mel || "normal", "important"); boite.style.setProperty("opacity", d.op == null ? "1" : d.op / 100, "important"); P.mesure(); if (doc.documentElement.classList.contains("mep-edit")) l = vise; else if (neuf) l = 0; peint(); reveille();
    };
    P.saute = function () { if (S) { va(); l = vise; peint(); } };
    return P;
  }
  function pose(doc, d) { var P = doc.__mepFil; if (!P) { if (!d) return; P = doc.__mepFil = Page(doc); } if (!doc.body.isConnected) return; P.pose(d || null); }
  function vignette(toile, d, cs, cb) {      // une page en petit : deux traversées, et le compagnon qui y va et vient
    var x = toile.getContext("2d"), W = 440, k = toile.width / W, H = toile.height / k, G = outils(d, cs, W); G.W = W; G.H = H * 1.25; G.vh = d.t === "cables" ? H * 0.6 : H; G.y = [H * 0.4, H * 0.82]; G.m = d.t === "bord" ? 84 : 40; G.e *= 1.35; G.petit = true; G.b = cb; var S = mesure(d.seul ? [0, 1, 2, 3, 4].map(function (i) { var c = i / 4; return [W * (1.2 - 1.4 * c), H * d.seul + (c - 0.5) * 30 + 40 * c * (1 - c)]; }) : (T[d.t] || T.marge)(G), G);
    var f = function (t) { G.t = t; var D = S.long, tot = D / 190 + 2.2, s = t % tot, l = min(D, s * 190); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, toile.width, toile.height); x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = x.lineJoin = "round"; x.globalAlpha = 1; var M = morceaux(S, d.q === "tout" ? D : l, -60, H + 60); if (M.length) L[d.s](x, M, G); G.petit = false; compagnon(x, Object.assign({}, d, { k: (d.k == null ? 100 : d.k) * 1.5 }), G, S, l, { v: l < D ? 0.8 : 0, sens: 1, fin: l >= D, cs: cb }); };
    f.long = S.long; f.h = H; f.quand = function (l) { return l / 190; }; f.S = S; return f;
  }
  return { pose: pose, vignette: vignette, traces: T, traits: L, compagnons: B };
})();
