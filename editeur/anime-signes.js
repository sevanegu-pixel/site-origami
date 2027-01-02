/* Origami Atelier : les dessins animés, quatrième partie : les signes qui se tracent tout seuls, d'un trait de pinceau.
   L'outil qui dessine (O.Crayon, O.dessin) est au début d'anime-persos.js. */
(function (S, O) {
  "use strict";
  var TAU = O.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor, rond = Math.round, pow = Math.pow, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  var borne = O.borne, mele = O.mele, doux = O.doux, bruit = O.bruit, tour = function (v, l) { return (v % l + l) % l; };

/*[signe crayon]*/
  /* Un signe est une suite de gestes. Un geste : { p: [x, y, x, y…] les points par où passe le pinceau, e: sa largeur, c: sa couleur, v: 1 à angles vifs, b: 1 refermé }
     ou { f: [x, y…] une forme pleine, qui éclôt }. Ils se tracent l'un après l'autre en o.d secondes, restent, puis s'effacent par où ils ont commencé ; un cycle dure o.T.
     o.l : 1, le signe prend les proportions de sa boîte (un soulignement, un cadre) ; o.vit(t, x) : ce qui le fait vivre une fois tracé. */
  var ref = function (D) { return Math.sqrt(D.w * D.h) / 100; };
  var echantillon = function (g) {     // une courbe qui passe par tous ses points, en petits pas égaux
    var P = [], n = g.p.length / 2, i, j, L = 0, at = function (i) { i = g.b ? tour(i, n) : borne(i, 0, n - 1); return [g.p[i * 2], g.p[i * 2 + 1]]; }, m = g.b ? n : n - 1;
    for (i = 0; i < m; i++) {
      var a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), l = hyp(c[0] - b[0], c[1] - b[1]), k = g.v ? max(1, rond(l / 7)) : max(3, min(14, rond(l / 3.2)));
      for (j = i ? 1 : 0; j <= k; j++) { var q = j / k, x, y; if (g.v) { x = mele(b[0], c[0], q); y = mele(b[1], c[1], q); } else { var q2 = q * q, q3 = q2 * q; x = 0.5 * (2 * b[0] + (c[0] - a[0]) * q + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * q2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * q3); y = 0.5 * (2 * b[1] + (c[1] - a[1]) * q + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * q2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * q3); } var z = P[P.length - 1]; if (z) L += hyp(x - z[0], y - z[1]); P.push([x, y, L, i + q]); }
    }
    g.P = P; g.L = L; return g;
  };
  var trace = function (C, g, a, b, k) {      // le geste, de la part a à la part b de sa longueur
    if (b <= a) return; var P = g.P, n = P.length, L = g.L, A = a * L, B = b * L, Q = [], i, j, e = (g.e || 6) * C.D.e, x = C.x, p = new Path2D(), J = function (w, d) { var s = sol(w), q = w - s, m = g.b ? g.p.length / 2 : 1e9; return mele(C.J(k * 53 + (s % m) * 7 + d), C.J(k * 53 + ((s + 1) % m) * 7 + d), q) * 1.5; };
    for (i = 0; i < n; i++) { var z = P[i]; if (z[2] < A - 1e-6) { var y = P[i + 1]; if (y && y[2] > A) { j = (A - z[2]) / (y[2] - z[2]); Q.push([mele(z[0], y[0], j), mele(z[1], y[1], j), A, mele(z[3], y[3], j)]); } continue; } if (z[2] > B + 1e-6) { var w = P[i - 1]; if (w && w[2] < B) { j = (B - w[2]) / (z[2] - w[2]); Q.push([mele(w[0], z[0], j), mele(w[1], z[1], j), B, mele(w[3], z[3], j)]); } break; } Q.push(z); }
    Q = Q.map(function (z) { var q = z[2] / (L || 1), t = g.b || g.u ? 1 : min(1, 0.5 + 0.5 * min(q, 1 - q) * 9); return [z[0] + J(z[3], 0), z[1] + J(z[3], 3), e * (g.u ? 1 : t * (0.86 + 0.2 * bruit(z[2] * 0.045, k * 3.1))) / 2]; });
    if (!Q.length) return; for (i = 0; i < Q.length; i++) { z = Q[i]; p.moveTo(z[0] + z[2], z[1]); p.arc(z[0], z[1], z[2], 0, TAU, true); if (!i) continue; w = Q[i - 1]; var ux = z[0] - w[0], uy = z[1] - w[1], l = hyp(ux, uy) || 1, m = w[2] / l, r = z[2] / l; p.moveTo(w[0] - uy * m, w[1] + ux * m); p.lineTo(z[0] - uy * r, z[1] + ux * r); p.lineTo(z[0] + uy * r, z[1] - ux * r); p.lineTo(w[0] + uy * m, w[1] - ux * m); p.closePath(); }
    C.rend(p, g.c || 0, { g: 0, s: g.s }); return Q[Q.length - 1];
  };
  var signe = function (nom, l, h, o, f) {
    O.dessin(nom, o.l ? function (D) { return D.w / ref(D); } : l, o.l ? function (D) { return D.h / ref(D); } : h, o.t0 || o.d + 0.8, function (D, C, L, H) {
      var G = f(+D.d.a || 0, L, H, D, C), somme = 0, i = 0; G.forEach(function (g) { if (g.f) { g.L = g.L || 26; } else echantillon(g); g.L0 = somme; somme += pow(max(g.L, 4), 0.7) + 3; g.L1 = somme - 3; g.n = i++; }); var d = o.d, T = o.T || d + 3.4, x = C.x, ev = o.vit && o.vit(D, C, L, H);
      return function (t, dt) {
        var q = o.T === 0 ? 1e3 : tour(t, T), av = q < d ? q / d * somme : 1e9, a = o.T === 0 ? 0 : borne((q - T + 0.6) / 0.5, 0, 1); a = a * a; x.save(); if (ev) ev(t, q, a);
        G.forEach(function (g) {
          var b = borne((av - g.L0) / (g.L1 - g.L0), 0, 1); b = g.f ? b : mele(b, doux(b), 0.6); if (b <= 0 || a >= 1) return;
          if (g.f) { var k = (b < 1 ? 1 - pow(1 - b, 3) : 1) * (1 - a), cx = 0, cy = 0, n = g.f.length, i, P; for (i = 0; i < n; i += 2) { cx += g.f[i] * 2 / n; cy += g.f[i + 1] * 2 / n; } P = g.f.map(function (v, i) { return i % 2 ? cy + (v - cy) * k : cx + (v - cx) * k; }); C.forme(P, g.c || 0, { a: g.v, i: 60 + g.n, g: 0, s: g.s }); } else trace(C, g, a, b, g.n + 1);
        }); x.restore();
      };
    }, "c"); S[nom].prop = function () { return [l, h]; }; S[nom].du = S[nom].t0;
  };
  var boucle = function (cx, cy, a, b, q0, q1, n, k) { for (var i = 0, P = []; i <= n; i++) { var q = mele(q0, q1, i / n), r = 1 + (k || 0) * i / n; P.push(cx + cos(q) * a * r, cy + sin(q) * b * r); } return P; };
/*[/signe]*/

/*[si-fleche signe]*/
  signe("si-fleche", 150, 100, { d: 1, vit: function (D, C) { return function (t, q) { if (q > 1) C.x.translate(4 * sin((q - 1) * 5.2), 0); }; } }, function (a) {
    var pt = function (x, y, g, e) { var c = cos(g), s = sin(g), l = 21, P = [x - l * cos(g - 0.6), y - l * sin(g - 0.6), x, y, x - l * cos(g + 0.6), y - l * sin(g + 0.6)]; return { p: P, v: 1, e: e || 7 }; };
    return [
      function () { return [{ p: [-66, 30, -44, -12, -6, -29, 34, -19, 58, 8], e: 7 }, pt(60, 11, 0.85)]; },
      function () { return [{ p: [-68, 22, -38, 24, -2, 10, 12, -18, -4, -34, -20, -18, -8, 12, 24, 22, 60, 8], e: 7 }, pt(63, 6, -0.38)]; },
      function () { return [{ p: [-68, 20, -40, -24, -22, 22, 6, -24, 22, 20, 60, -14], e: 7, v: 1 }, pt(62, -16, -0.73)]; },
      function () { return [{ p: [-68, 3, -20, -2, 30, 2, 62, -1], e: 7 }, pt(65, -1, -0.03)]; },
      function () { return [{ p: [-50, -26, -6, -34, 42, -28, 58, -4, 40, 22, 0, 30, -44, 25], e: 7 }, pt(-50, 24, PI + 0.08)]; },
      function () { var P = [-68, 6], i; for (i = 0; i <= 40; i++) P.push(-50 + i * 2.3 + cos(i * 0.62 + PI) * 9, 2 - sin(i * 0.62) * 17); P.push(60, 0); return [{ p: P, e: 5.5 }, pt(64, -1, -0.1, 6)]; },
      function () { return [{ p: [-58, 2, 0, -3, 58, 1], e: 7 }, pt(63, 1, 0.04), pt(-63, 2, PI + 0.06)]; },
      function () { return [{ f: [-64, -12, 12, -14, 10, -34, 66, 1, 12, 36, 13, 14, -64, 13], v: 1, c: 0 }]; },
    ][a % 8]();
  });
/*[/si-fleche]*/

/*[si-entoure signe]*/
  signe("si-entoure", 200, 92, { d: 1.1, l: 1, T: 5.4 }, function (a, L, H) {
    var A = L / 2 - 6, B = H / 2 - 6; return [
      function () { return [{ p: boucle(0, 0, A * 0.95, B * 0.93, -2.3, -2.3 + TAU * 1.08, 22, 0.05), e: 4.6 }]; },
      function () { return [{ p: boucle(0, 0, A * 0.9, B * 0.84, -2, -2 + TAU * 2.1, 38, 0.11), e: 3.8 }]; },
      function () { var P = boucle(0, 0, A * 0.94, B * 0.9, -2.4, -2.4 + TAU * 4.1, 66), i; for (i = 0; i < P.length; i += 2) { P[i] *= 1 + 0.07 * sin(i * 0.33); P[i + 1] *= 1 + 0.12 * sin(i * 0.21 + 1); } return [{ p: P, e: 2.4 }]; },
      function () { return [{ p: [-A + 3, -B + 9, -A * 0.5, -B + 3, A * 0.5, -B + 1, A - 4, -B + 6, A, 0, A - 3, B - 5, A * 0.4, B - 1, -A * 0.5, B, -A + 3, B - 6, -A, 0, -A + 1, -B + 12, -A + 16, -B - 2], e: 4.6 }]; },
      function () { var G = [], n = max(10, rond((A + B) / 7)), i; for (i = 0; i < n; i++) G.push({ p: boucle(0, 0, A * 0.95, B * 0.93, -2.2 + i * TAU / n, -2.2 + (i + 0.55) * TAU / n, 4), e: 4.2 }); return G; },
      function () { var P = [], n = 2 * max(9, rond((A + B) / 11)), i; for (i = 0; i < n; i++) { var g = i * TAU / n - 2, k = i % 2 ? 0.84 : 1; P.push(cos(g) * A * k, sin(g) * B * k); } return [{ p: P, e: 4, v: 1, b: 1 }]; },
    ][a % 6]();
  });
/*[/si-entoure]*/

/*[si-souligne signe]*/
  signe("si-souligne", 240, 30, { d: 0.9, l: 1, T: 5 }, function (a, L, H) {
    var A = L / 2 - 5, B = H / 2 - 3, n, i, P = []; return [
      function () { return [{ p: [-A, B * 0.2, -A * 0.4, -B * 0.25, A * 0.3, -B * 0.1, A, -B * 0.5], e: 6 }]; },
      function () { return [{ p: [-A, -B * 0.3, 0, -B * 0.75, A, -B * 0.5], e: 4.4 }, { p: [A * 0.92, B * 0.35, 0, B * 0.45, -A * 0.84, B * 0.8], e: 4.4 }]; },
      function () { n = max(3, rond(L / 20)); for (i = 0; i <= n * 4; i++) P.push(-A + 2 * A * i / n / 4, sin(i * PI / 2) * B * 0.66); return [{ p: P, e: 4.6 }]; },
      function () { n = 2 * max(3, rond(L / 22)); for (i = 0; i <= n; i++) P.push(-A + 2 * A * i / n, (i % 2 ? -1 : 1) * B * 0.66); return [{ p: P, e: 4.2, v: 1 }]; },
      function () { n = max(3, rond(L / 20)); P.push(-A, B * 0.6); for (i = 0; i <= n * 10; i++) P.push(-A + 9 + (2 * A - 18) * i / n / 10 + sin(i * TAU / 10) * 7, cos(i * TAU / 10) * B * 0.74); P.push(A, B * 0.6); return [{ p: P, e: 3.2 }]; },
      function () { return [{ p: [-A, 0, -A * 0.3, -B * 0.5, A, -B * 0.62, A * 0.2, -B * 0.1, -A * 0.66, B * 0.3, 0, B * 0.22, A * 0.72, B * 0.2, A * 0.3, B * 0.55, -A * 0.1, B * 0.86], e: 3.8 }]; },
      function () { var G = []; n = max(6, rond(L / 13)); for (i = 0; i < n; i++) G.push({ p: [-A + 2 * A * i / n, 0, -A + 2 * A * (i + 0.5) / n, -0.6], e: 5 }); return G; },
    ][a % 7]();
  });
/*[/si-souligne]*/

/*[si-rature signe]*/
  signe("si-rature", 200, 74, { d: 1.1, l: 1, T: 5 }, function (a, L, H) {
    var A = L / 2 - 6, B = H / 2 - 5, P = [], i, n; return [
      function () { n = 2 * max(5, rond(L / 15)); for (i = 0; i <= n; i++) P.push(-A + 2 * A * i / n + (i % 2 ? 7 : -3), (i % 2 ? -1 : 1) * B * (0.7 + 0.25 * sin(i * 2.3))); return [{ p: P, e: 4.6 }]; },
      function () { return [{ p: [-A, B * 0.8, 0, 0, A, -B * 0.85], e: 7 }, { p: [-A * 0.96, -B * 0.8, 0, -B * 0.05, A * 0.97, B * 0.82], e: 7 }]; },
      function () { return [{ p: [-A, -B * 0.2, 0, -B * 0.42, A, -B * 0.28], e: 5.4 }, { p: [A * 0.96, B * 0.28, 0, B * 0.16, -A * 0.96, B * 0.4], e: 5.4 }]; },
      function () { n = max(6, rond(L / 10)); for (i = 0; i <= n * 8; i++) P.push(-A + 14 + (2 * A - 28) * i / n / 8 + cos(i * TAU / 8) * 13, sin(i * TAU / 8) * B * 0.86); return [{ p: P, e: 2.8 }]; },
      function () { var G = []; n = max(4, rond(L / 22)); for (i = 0; i <= n; i++) { var x = mele(-A + 8, A - 8, i / n); G.push({ p: [x - 8, B, x, 0, x + 9, -B], e: 4.6 }); } return G; },
    ][a % 5]();
  });
/*[/si-rature]*/

/*[si-cadre signe]*/
  signe("si-cadre", 220, 140, { d: 1.4, l: 1, T: 6.4 }, function (a, L, H) {
    var A = L / 2 - 8, B = H / 2 - 8, k = min(A, B) * 0.46; return [
      function () { return [{ p: [-A - 5, -B + 2, 0, -B - 1, A + 6, -B + 1], e: 4 }, { p: [A, -B - 6, A - 2, 0, A + 1, B + 5], e: 4 }, { p: [A + 5, B, 0, B + 2, -A - 6, B - 2], e: 4 }, { p: [-A + 1, B + 6, -A - 1, 0, -A + 2, -B - 5], e: 4 }]; },
      function () { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return { p: [s[0] * A, s[1] * (B - k), s[0] * (A + 1), s[1] * (B + 1), s[0] * (A - k), s[1] * B], v: 1, e: 5 }; }); },
      function () { return [{ p: [-A, -B + 5, A - 3, -B, A, B - 7, -A + 6, B, -A, -B + 5], v: 1, e: 3.2 }, { p: [-A + 7, -B - 2, A, -B + 6, A - 8, B, -A - 1, B - 6, -A + 7, -B - 2], v: 1, e: 3.2, c: 1 }]; },
      function () { return [-1, 1].map(function (s) { return { p: [s * (A - k * 0.7), -B, s * A, -B + 1, s * (A + 1), B - 1, s * (A - k * 0.7), B], v: 1, e: 5 }; }); },
      function () { var P = [], n, i, m, c = [[-A, -B, A, -B], [A, -B, A, B], [A, B, -A, B], [-A, B, -A, -B]]; c.forEach(function (q) { m = hyp(q[2] - q[0], q[3] - q[1]); n = 4 * max(2, rond(m / 22)); var ux = (q[2] - q[0]) / m, uy = (q[3] - q[1]) / m; for (i = 0; i < n; i++) { var s = sin(i * PI / 2) * 4; P.push(mele(q[0], q[2], i / n) - uy * s, mele(q[1], q[3], i / n) + ux * s); } }); return [{ p: P, b: 1, e: 3.4 }]; },
      function () { return [{ p: [-A, -B * 0.84, -A * 0.3, -B, A * 0.94, -B * 0.9, A, B * 0.7, A * 0.5, B, -A * 0.92, B * 0.88], v: 1, b: 1, e: 4 }]; },
    ][a % 6]();
  });
/*[/si-cadre]*/

/*[si-coche signe]*/
  signe("si-coche", 100, 100, { d: 0.7, T: 4.2 }, function (a) {
    return [
      function () { return [{ p: [-36, 2, -14, 27, -11, 28, 8, -6, 40, -36], e: 11 }]; },
      function () { return [{ p: [-33, -33, 0, 1, 34, 35], e: 10 }, { p: [33, -35, 2, 0, -34, 33], e: 10 }]; },
      function () { return [{ p: [0, -36, -1, 0, 1, 37], e: 10 }, { p: [-36, 1, 0, 0, 37, -2], e: 10 }]; },
      function () { return [{ p: [-38, -38, 38, -38, 38, 38, -38, 38, -38, -40], v: 1, e: 6, c: 1 }, { p: [-22, -2, -6, 17, -3, 18, 12, -10, 44, -46], e: 9 }]; },
      function () { return [{ p: boucle(0, 0, 39, 38, -2, -2 + TAU * 1.06, 18), e: 6, c: 1 }, { p: [-19, -18, 0, 1, 20, 20], e: 9 }, { p: [19, -20, 1, 0, -20, 19], e: 9 }]; },
    ][a % 5]();
  });
/*[/si-coche]*/

/*[si-etoile signe]*/
  signe("si-etoile", 104, 104, { d: 1, T: 4.8, vit: function (D, C) { return function (t, q) { C.x.rotate(0.07 * sin(t * 2.1)); var k = 1 + 0.04 * sin(t * 3.3); C.x.scale(k, k); }; } }, function (a) {
    var br = function (n, R, r, g) { for (var i = 0, P = []; i < n * 2; i++) { var q = -PI / 2 + i * PI / n + (g || 0), k = i % 2 ? r : R; P.push(cos(q) * k, sin(q) * k + 2); } return P; }; return [
      function () { for (var i = 0, P = []; i < 6; i++) { var q = -PI / 2 + PI + i * 4 * PI / 5 + PI / 5; P.push(cos(q) * 42, sin(q) * 42 + 3); } return [{ p: P, v: 1, e: 5.4 }]; },
      function () { return [{ p: br(5, 44, 18), v: 1, b: 1, e: 5.4 }]; },
      function () { return [{ f: br(5, 46, 19), v: 1 }]; },
      function () { var G = [], i; for (i = 0; i < 4; i++) { var q = i * PI / 4 + 0.1; G.push({ p: [-cos(q) * 40, -sin(q) * 40, cos(q) * 40, sin(q) * 40], e: 6, c: i % 2 }); } return G; },
      function () { return [{ f: br(4, 48, 12), v: 1 }, { f: [34, -38, 37, -31, 44, -28, 37, -25, 34, -18, 31, -25, 24, -28, 31, -31], v: 1, c: 2 }]; },
      function () { return [{ f: br(12, 47, 33), v: 1 }]; },
    ][a % 6]();
  });
/*[/si-etoile]*/

/*[si-coeur signe]*/
  signe("si-coeur", 104, 100, { d: 1, T: 5.2, vit: function (D, C) { return function (t, q) { var b = tour(t * 1.15, 1), k = q > 1 ? 1 + 0.09 * (Math.exp(-pow((b - 0.12) * 14, 2)) + 0.6 * Math.exp(-pow((b - 0.34) * 14, 2))) : 1; C.x.scale(k, k); }; } }, function (a) {
    var c = function (k, y) { for (var i = 0, P = []; i < 28; i++) { var q = PI + i * TAU / 28; P.push(16 * pow(sin(q), 3) * k, -(13 * cos(q) - 5 * cos(2 * q) - 2 * cos(3 * q) - cos(4 * q)) * k + y); } return P; }; return [
      function () { return [{ p: [0, 40, -24, 18, -41, -6, -36, -32, -14, -35, 0, -14, 12, -35, 35, -33, 41, -8, 24, 17, -4, 43], e: 7 }]; },
      function () { return [{ f: c(2.7, -2) }]; },
      function () { return [{ p: c(2.55, -2), b: 1, e: 4.4 }, { p: [-26, -12, 24, -27, -26, 0, 32, -14, -20, 12, 26, 2, -8, 24, 14, 16], e: 4.4, c: 1 }]; },
      function () { return [{ p: [-46, 26, -22, 24, 0, 40, -22, 19, -38, -4, -32, -27, -12, -30, 1, -11, 13, -31, 33, -29, 39, -6, 22, 18, 0, 40, 24, 26, 48, 20], e: 5 }]; },
      function () { return [{ f: c(1.9, -5) }, { f: c(0.9, 0).map(function (v, i) { return i % 2 ? v - 30 : v + 36; }), c: 2 }, { f: c(0.7, 0).map(function (v, i) { return i % 2 ? v + 26 : v - 34; }), c: 1 }]; },
    ][a % 5]();
  });
/*[/si-coeur]*/

/*[si-eclats signe]*/
  signe("si-eclats", 120, 120, { d: 0.5, T: 2.4 }, function (a, L, H, D) {
    var n = borne(rond([12, 5, 5, 9, 14][a % 5] * D.n), 3, 40), G = [], i; for (i = 0; i < n; i++) { var q, r0 = 34, r1 = i % 2 ? 48 : 56; if (a === 1) q = -PI / 2 + (i - (n - 1) / 2) * 0.42; else if (a === 2) q = (i - (n - 1) / 2) * 0.36; else if (a === 3) q = -PI / 2 + (i - (n - 1) / 2) * PI / n; else q = i * TAU / n + 0.1; var c = cos(q), s = sin(q); if (a === 1) { r0 = 20; r1 = i % 2 ? 46 : 56; } if (a === 2) { r0 = 10; r1 = i % 2 ? 40 : 52; c = cos(q); } if (a === 4) { G.push({ f: [c * 28 - s * 5, s * 28 + c * 5, c * (i % 2 ? 46 : 57), s * (i % 2 ? 46 : 57), c * 28 + s * 5, s * 28 - c * 5], v: 1, c: i % 3, L: 8 }); continue; } var ox = a === 2 ? -28 : 0, oy = a === 1 ? 34 : a === 3 ? 20 : 0; G.push({ p: [c * r0 + ox, s * r0 + oy, c * r1 + ox, s * r1 + oy], e: 6, L: 10 }); }
    return G;
  });
/*[/si-eclats]*/

/*[si-exclame signe]*/
  signe("si-exclame", 110, 110, { d: 0.9, T: 4.4, vit: function (D, C) { return function (t, q) { C.x.rotate(0.06 * sin(t * 4.2)); C.x.translate(0, -3 * abs(sin(t * 4.2))); }; } }, function (a) {
    var ex = function (x, c) { return [{ f: [x - 7, -44, x + 8, -45, x + 4, 16, x - 3, 16], v: 1, c: c }, { f: [x - 6, 30, x, 24, x + 7, 30, x + 1, 38], c: c }]; }, qu = function (x, c) { return [{ p: [x - 21, -24, x - 12, -42, x + 8, -45, x + 20, -30, x + 12, -12, x - 1, 0, x - 1, 15], e: 10, c: c }, { f: [x - 7, 30, x - 1, 24, x + 6, 30, x, 38], c: c }]; };
    return [function () { return ex(0); }, function () { return qu(0); }, function () { return ex(-14).concat(ex(14, 1)); }, function () { return qu(-16).concat(ex(25, 1)); }, function () { return ex(-26, 1).concat(ex(0), ex(26, 2)); }][a % 5]();
  });
/*[/si-exclame]*/

/*[si-spirale signe]*/
  signe("si-spirale", 110, 110, { d: 1.7, T: 6, vit: function (D, C) { return function (t, q) { if (+D.d.a === 3) return; C.x.rotate(t * 0.5); }; } }, function (a, L, H, D) {
    var P = [], i, n, tr = borne(3.3 * D.n, 1, 12); return [
      function () { n = rond(tr * 12); for (i = 0; i <= n; i++) { var q = i / 12 * TAU, r = 47 * i / n + 1; P.push(cos(q) * r, sin(q) * r); } return [{ p: P, e: min(6, 70 / tr / 3) }]; },
      function () { n = rond(tr * 4); for (i = 0; i <= n; i++) { var q = i * PI / 2 + PI / 4, r = 52 * i / n + 2; P.push(cos(q) * r, sin(q) * r); } return [{ p: P, e: min(5.4, 70 / tr / 3), v: 1 }]; },
      function () { return [0, 1, 2].map(function (k) { var P = []; for (i = 0; i <= 14; i++) { var q = k * TAU / 3 + i / 14 * 4.4, r = 48 * i / 14 + 2; P.push(cos(q) * r, sin(q) * r); } return { p: P, e: 7, c: k }; }); },
      function () { for (i = 0; i <= 40; i++) { var q = i / 40 * TAU * 1.02 + PI / 2, k = 1 / (1 + sin(q) * sin(q)); P.push(cos(q) * 62 * k * 0.84, sin(q) * cos(q) * 62 * k); } return [{ p: P, e: 6.6 }]; },
    ][a % 4]();
  });
/*[/si-spirale]*/

/*[si-accolade signe]*/
  signe("si-accolade", 44, 160, { d: 0.9, l: 1, T: 5.6 }, function (a, L, H) {
    var A = L / 2 - 5, B = H / 2 - 6, k = min(A, B * 0.3); return [
      function () { return [{ p: [A, -B, A * 0.2, -B + k * 0.5, 0, -B + k * 1.6, 0, -k * 1.5, -A * 0.3, -k * 0.5, -A, 0, -A * 0.3, k * 0.5, 0, k * 1.5, 0, B - k * 1.6, A * 0.2, B - k * 0.5, A, B], e: 5 }]; },
      function () { return [{ p: [A, -B, -A * 0.6, -B + 1, -A * 0.6, B - 1, A, B], v: 1, e: 5 }]; },
      function () { return [{ p: [A, -B, -A * 0.5, -B * 0.5, -A, 0, -A * 0.5, B * 0.5, A, B], e: 5 }]; },
      function () { return [{ p: [0, -B, 1, 0, -1, B], e: 5 }]; },
    ][a % 4]();
  });
/*[/si-accolade]*/

/*[si-eclair signe]*/
  signe("si-eclair", 90, 120, { d: 0.35, T: 2.9, vit: function (D, C) { return function (t, q) { if (q > 0.35 && q < 0.9 && D.coup % 2) C.x.globalAlpha *= 0.35; C.x.translate(0, q < 0.5 ? -6 * (1 - q * 2) : 0); }; } }, function (a) {
    return [
      function () { return [{ f: [8, -56, -32, 8, -5, 6, -15, 56, 33, -14, 5, -11, 27, -56], v: 1 }]; },
      function () { return [{ p: [14, -54, -22, 4, 16, -3, -16, 54], v: 1, e: 7 }]; },
      function () { return [{ f: [-10, -56, -38, 0, -19, -2, -27, 40, 6, -16, -12, -13, 4, -56], v: 1 }, { f: [25, -40, 4, 12, 19, 10, 12, 54, 40, -4, 25, -2, 38, -40], v: 1, c: 1 }]; },
    ][a % 3]();
  });
/*[/si-eclair]*/

/*[si-main signe]*/
  signe("si-main", 150, 90, { d: 0.5, T: 0, t0: 13.2, vit: function (D, C) { return function (t) { var b = pow(abs(sin(t * 2.6)), 0.7); C.x.translate(7 * b - 3, 0); }; } }, function (a) {
    return [
      function () { return [{ f: [-70, -23, -48, -25, -47, 25, -70, 23], v: 1, c: 1 }, { f: [-44, -19, -26, -23, -6, -24, 4, -18, 30, -17, 62, -16, 69, -11, 62, -5, 24, -4, 22, 2, 20, 10, 15, 18, 6, 24, -20, 24, -44, 20] }, { p: [22, -3, 6, -3], e: 1.8, c: 3 }, { p: [21, 6, 7, 6], e: 1.8, c: 3 }, { p: [17, 14, 5, 14], e: 1.8, c: 3 }, { f: [-14, -22, -4, -33, 10, -36, 15, -30, 7, -22, 2, -12, -8, -10], s: -0.12 }]; },
      function () { return [{ f: [-22, 36, -24, 16, -36, 0, -44, -11, -38, -18, -24, -8, -20, -40, -10, -41, -8, -15, -4, -43, 6, -43, 8, -15, 13, -38, 22, -36, 22, -13, 29, -29, 37, -26, 33, 0, 26, 18, 24, 36] }, { f: [-25, 32, 27, 32, 28, 43, -26, 43], v: 1, c: 1 }]; },
    ][a % 2]();
  });
/*[/si-main]*/

/*[si-bulle signe]*/
  signe("si-bulle", 170, 130, { d: 0.45, T: 7, t0: 3, vit: function (D, C) {
    var mot = String(D.mot || "").slice(0, 60), x = C.x; return function (t, q, a) { x.translate(0, 2.5 * sin(t * 1.8)); var i; D.apres = function () { if (q < 0.4 || a > 0.1) return; x.fillStyle = C.teinte(C.st === "contour" || C.st === "crayon" ? 0 : 3); if (!mot) { for (i = 0; i < 3; i++) { x.beginPath(); x.arc(-22 + i * 22, -14 - 7 * max(0, sin(t * 5 - i * 0.9)), 6, 0, TAU); x.fill(); } return; }
      var L = [""], n = 0, N = sol((q - 0.4) * 22), T = mot.length > 22 ? 15 : mot.length > 9 ? 19 : 27; x.font = "700 " + T + "px " + (D.police || "sans-serif"); x.textAlign = "center"; x.textBaseline = "middle"; mot.split(" ").forEach(function (m) { var k = L.length - 1, e = L[k] ? L[k] + " " + m : m; if (x.measureText(e).width > 118 && L[k]) L.push(m); else L[k] = e; }); L.forEach(function (l, i) { var v = l.slice(0, max(0, N - n)), w = x.measureText(l).width; n += l.length; x.textAlign = "left"; x.fillText(v, -w / 2, -14 + (i - (L.length - 1) / 2) * T * 1.15); }); }; };
  } }, function (a) {
    return [
      function () { return [{ f: [-76, -18, -66, -46, -30, -58, 20, -58, 64, -48, 77, -18, 66, 14, 26, 28, -4, 29, -30, 56, -27, 27, -62, 16] }]; },
      function () { return [{ f: [-72, -16, -74, -36, -52, -48, -36, -60, -10, -55, 14, -62, 38, -54, 62, -46, 76, -26, 70, -4, 62, 16, 36, 22, 12, 30, -14, 24, -42, 28, -66, 10] }, { f: [-46, 34, -36, 30, -28, 38, -36, 46, -46, 44], L: 6 }, { f: [-58, 52, -52, 49, -47, 54, -52, 59, -58, 58], L: 6 }]; },
      function () { for (var i = 0, P = []; i < 26; i++) { var g = i * TAU / 26, k = i % 2 ? 0.74 : 1; P.push(cos(g) * 80 * k, sin(g) * 48 * k - 14); } P.splice(16, 2, -44, 58); return [{ f: P, v: 1 }]; },
      function () { return [{ f: [-76, -56, 74, -58, 76, 26, -16, 27, -40, 56, -38, 28, -74, 27], v: 1 }]; },
    ][a % 4]();
  });
  (function (f) { S["si-bulle"] = Object.assign(function (D) { var g = f(D); return function (t, dt) { var x = D.x; D.apres = null; var r = x.restore; x.restore = function () { if (D.apres) { var h = D.apres; D.apres = null; h(); } r.call(x); }; try { g(t, dt); } finally { delete x.restore; } }; }, { prop: f.prop, t0: f.t0, du: f.du }); })(S["si-bulle"]);
/*[/si-bulle]*/

/*[si-meteo signe]*/
  signe("si-meteo", 130, 120, { d: 0.6, T: 0, t0: 13.2, vit: function (D, C) { var x = C.x; return function (t) {
    var a = +D.d.a || 0, i; if (a === 0) { for (i = 0; i < 12; i++) { var q = i * TAU / 12 + t * 0.3, r = i % 2 ? 46 : 53; C.trait([cos(q) * 33, sin(q) * 33, cos(q + 0.05) * r, sin(q + 0.05) * r], 2, 4.4, { i: 10 + i }); } }
    if (a === 2 || a === 3) for (i = 0; i < 9; i++) { var p = tour(t * (a === 2 ? 1.1 : 0.45) + i * 0.37, 1), X = -34 + i * 9 - p * (a === 2 ? 8 : 0) + (a === 3 ? 4 * sin(t * 2 + i) : 0), Y = 14 + p * 42; x.save(); x.globalAlpha *= min(1, (1 - p) * 3); if (a === 2) C.trait([X, Y, X - 2.4, Y + 9], 2, 2.6, { i: 10 + i }); else C.rond(X, Y, 2.8, 2, { g: 0, i: 10 + i }); x.restore(); }
    if (a === 4) for (i = 0; i < 6; i++) { x.save(); x.globalAlpha *= 0.3 + 0.7 * abs(sin(t * 1.6 + i * 1.9)); C.rond([38, 46, 22, 30, 52, 8][i], [-34, -6, -50, 14, 24, -28][i], i % 2 ? 2 : 3, 2, { g: 0, i: 10 + i }); x.restore(); } x.translate(a && a < 4 ? 4 * sin(t * 0.9) : 0, 0); if (a === 4) x.rotate(0.06 * sin(t)); }; } }, function (a) {
    var nu = { f: [-50, 8, -52, -10, -36, -20, -26, -38, -4, -42, 12, -30, 28, -32, 42, -20, 50, -4, 46, 10, 30, 14, -36, 14] }; return a === 0 ? [{ f: boucle(0, 0, 25, 25, 0, TAU * 15 / 16, 15) }] : a === 4 ? [{ f: [10, -48, -20, -44, -42, -18, -42, 16, -20, 42, 14, 46, 34, 30, 12, 30, -8, 12, -12, -12, -4, -34] }] : [nu];
  });
/*[/si-meteo]*/

/*[si-couronne signe]*/
  signe("si-couronne", 130, 96, { d: 0.9, T: 5.4, vit: function (D, C) { return function (t) { C.x.rotate(0.05 * sin(t * 1.9)); C.x.translate(0, -2 * abs(sin(t * 1.9))); }; } }, function (a) {
    return [
      function () { return [{ p: [-52, 34, -56, -20, -27, 8, -1, -36, 26, 8, 56, -22, 51, 35, -54, 33], v: 1, e: 6.4 }]; },
      function () { return [{ f: [-50, 34, -58, -22, -28, 6, 0, -36, 28, 6, 58, -22, 50, 34], v: 1 }, { f: boucle(-58, -28, 6, 6, 0, 5.5, 7), c: 2, L: 6 }, { f: boucle(0, -41, 6, 6, 0, 5.5, 7), c: 2, L: 6 }, { f: boucle(58, -28, 6, 6, 0, 5.5, 7), c: 2, L: 6 }, { p: [-44, 24, 0, 26, 45, 24], e: 4, c: 1 }]; },
    ][a % 2]();
  });
/*[/si-couronne]*/

/*[si-attente crayon]*/
  O.dessin("si-attente", 120, 60, 13.1, function (D, C) {
    return function (t) {              // quelque chose se prépare
      var a = +D.d.a || 0, n = borne(rond([3, 9, 5, 4][a % 4] * D.n), 2, 24), i, x = C.x; for (i = 0; i < n; i++) {
        if (a === 0) { var u = (i - (n - 1) / 2) * min(30, 100 / n); C.rond(u, -14 * max(0, sin(t * 5 - i * 0.9)), min(8.5, 30 / n + 1), i % 3, { i: 1 + i, g: 0 }); } else if (a === 1) { var g = i * TAU / n + t * 2.4; C.rond(cos(g) * 21, sin(g) * 21, 1.4 + 4.2 * i / n, 0, { i: 1 + i, g: 0 }); }
        else if (a === 2) { var h = 9 + 15 * abs(sin(t * 3.4 - i * 0.55)), X = (i - (n - 1) / 2) * min(15, 100 / n); C.membre([[X, -h], [X, h]], [min(8, 50 / n), min(8, 50 / n)], i % 3, { i: 1 + i, g: 0 }); } else { var q = tour(t * 0.55 - i / n, 1), c = i % 3; x.save(); x.translate(mele(-48, 48, doux(q)), 0); x.rotate(q * PI * 2); x.globalAlpha *= sin(q * PI); C.forme([-7, -7, 7, -7, 7, 7, -7, 7], c, { a: 1, i: 1 + i, g: 0 }); x.restore(); }
      }
    };
  }, "c");
/*[/si-attente]*/

/*[si-etincelles crayon]*/
  O.dessin("si-etincelles", 130, 120, 13.35, function (D, C) {
    return function (t) {              // des éclats de lumière s'allument ici et là
      var n = borne(rond(7 * D.n), 1, 60), i, j; for (i = 0; i < n; i++) { var v = t * 0.55 + i * 0.618, k = sol(v), q = v - k, r = (7 + 13 * abs(D.j(i * 7 + k * 3))) * pow(sin(q * PI), 0.8), X = D.j(i * 11 + k * 29) * 48, Y = D.j(i * 17 + k * 23) * 43, P = []; if (r < 0.6) continue; for (j = 0; j < 8; j++) { var g = j * PI / 4 + 0.1 * sin(t + i), l = j % 2 ? r * 0.2 : j % 4 ? r * 0.72 : r; P.push(X + sin(g) * l, Y - cos(g) * l); } C.forme(P, i % 3, { a: 1, i: 1 + i, g: 0 }); }
    };
  }, "c");
/*[/si-etincelles]*/

/*[si-ligne signe]*/
  signe("si-ligne", 360, 30, { d: 0.01, l: 1, T: 0, t0: 13.1, vit: function (D, C, L, H) {
    return function (t) {              // une ligne qui vit : elle ondule, bat, saute
      var a = +D.d.a || 0, A = L / 2 - 3, B = H / 2 - 3, n = max(12, rond(L / (a === 1 ? 1.5 : 3))), P = [], i, k = D.n, g, sz = function (X) { return C.mp * B * 1.1 * Math.exp(-pow((X - C.mx) / 16, 2)) * (C.my > 0 ? -1 : 1); }; for (i = 0; i <= n; i++) { var u = i / n, X = mele(-A, A, u), b = min(1, min(u, 1 - u) * 12), Y = 0; if (a === 0) Y = sin(X * 0.13 * k - t * 2.4) * B * 0.62 * b; else if (a === 1) { var q = tour(X / 62 * k - t * 0.9, 1); Y = -B * b * (q < 0.06 ? sin(q / 0.06 * PI) * 0.3 : q > 0.12 && q < 0.16 ? -0.24 : q >= 0.16 && q < 0.21 ? sin((q - 0.16) / 0.05 * PI) * 1.25 : q >= 0.21 && q < 0.25 ? -0.5 : q > 0.34 && q < 0.46 ? sin((q - 0.34) / 0.12 * PI) * 0.34 : 0); } else if (a === 2) Y = sin(u * PI * max(1, rond(3 * k))) * cos(t * 9) * B * 0.8 * (0.35 + 0.65 * abs(sin(t * 0.7))); else if (a === 3) Y = bruit(X * 0.06 * k, t * 0.9) * B * 1.1 * b; else if (a === 4) { var z = sol(X / 9 * k); Y = D.main(z + 7) * B * 0.7 * b * (D.main(z * 3 + 1) > 0.2 ? 1 : 0.12); } else Y = (abs(tour(X * 0.055 * k - t * 0.7, 2) - 1) - 0.5) * B * 1.5 * b; P.push(X, Y + sz(X)); }
      g = echantillon({ p: P, e: 3.4, u: 1, v: a === 1 || a === 4 || a === 5 }); trace(C, g, 0, 1, 1);
    };
  } }, function () { return []; });
/*[/si-ligne]*/
})(MepDecors.scenes, MepDecors.outils);
