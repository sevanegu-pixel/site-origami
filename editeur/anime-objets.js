/* Origami Atelier : les dessins animés, troisième partie : les objets, et les signes qui se tracent tout seuls.
   L'outil qui dessine (O.Crayon, O.dessin) est au début d'anime-persos.js. */
(function (S, O) {
  "use strict";
  var TAU = O.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor, rond = Math.round, pow = Math.pow, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  var borne = O.borne, mele = O.mele, doux = O.doux, bruit = O.bruit, tour = function (v, l) { return (v % l + l) % l; }, dessin = function () { O.dessin.apply(null, arguments); };
  var ecart = function (a) { return tour(a + PI, TAU) - PI; }, rebond = function (q) { return q <= 0 ? 0 : q >= 1 ? 1 : 1 - Math.exp(-5 * q) * cos(q * 11); };      // il dépasse, puis se pose

/*[ob-ampoule crayon]*/
  dessin("ob-ampoule", 110, 150, 14.2, function (D, C) {
    return function (t) {              // elle se balance au bout de son fil, hésite, et s'allume ; la souris l'allume aussi
      var a = 0.2 * sin(t * 1.7), x = C.x, q = tour(t / 6, 1), on = q < 0.05 ? (D.j(sol(t * 24)) > 0 ? 1 : 0.1) : q < 0.74 ? 1 : q < 0.79 ? (D.j(sol(t * 20) + 40) > 0.2 ? 1 : 0) : 0, i; on = max(on, C.mp * (hyp(C.mx, C.my + 50) < 50 ? 1 : 0));
      x.save(); x.translate(0, -143); x.rotate(a); C.trait([0, -4, 1, 30, 0, 62], 2, 1.3, { i: 1 }); C.forme([-7, 60, 7, 60, 8, 76, -8, 76], 1, { a: 1, i: 2 }); C.trait([-7, 65, 7, 66], 3, 0.7, { i: 3, p: 1 }); C.trait([-7.5, 70, 7.5, 71], 3, 0.7, { i: 4, p: 1 });
      if (on) for (i = 0; i < 11; i++) { var g = PI / 2 + (i - 5) * 0.43, r = 32 + 2 * sin(t * 9 + i * 2), l = (i % 2 ? 7 : 11) * on; C.trait([cos(g) * r, 98 + sin(g) * r, cos(g) * (r + l), 98 + sin(g) * (r + l)], 2, 1.5, { i: 20 + i, p: 1 }); }
      C.forme([-8, 76, -11, 83, -21, 94, -22, 106, -13, 119, 0, 123, 13, 119, 22, 106, 21, 94, 11, 83, 8, 76], on > 0.5 ? 0 : 1, { i: 5, s: on > 0.5 ? 0 : -0.45 }); C.trait([-5, 78, -7, 97, -3, 92, 0, 99, 3, 92, 7, 97, 5, 78], on > 0.5 ? 2 : 3, 1.1, { a: 1, i: 6, p: 1 }); x.restore();
    };
  });
/*[/ob-ampoule]*/

/*[ob-bougie crayon]*/
  dessin("ob-bougie", 84, 130, 13.4, function (D, C) {
    var v = 0;
    return function (t, dt) {          // la souris, en passant, souffle sur la flamme
      var a = borne(C.mp * (abs(C.my + 90) < 60 ? (0 - C.mx) / 40 : 0), -1, 1); v += (a - v) * min(1, (dt || 0) * 5); var f = bruit(t * 1.6, 2) * 0.35 + v * 1.1, h = 1 + 0.14 * bruit(t * 3.4, 5) - 0.3 * abs(v), i, P, x = C.x, fl = function (k, c, s) { var X = function (y) { return f * pow(y, 1.6) * 15; }; C.forme([0, -73, -7.5 * k, -80, X(0.5) - 7.4 * k, -91, X(0.8) * 0.9 - 3.4 * k, -103 * h * (0.9 + 0.1 * k), X(1) * 1.5, -73 - 46 * h * k, X(0.8) + 3.6 * k, -99, X(0.5) + 7 * k, -90, 7.5 * k, -80], c, { s: s, i: 9 + k * 3, g: 0 }); };
      C.forme([-30, -3, -24, -11, 24, -11, 30, -3, 20, 2, -20, 2], 1, { i: 1 }); C.anneau(33, -8, 6.5, 5.5, 0, 1, 2.6, { i: 2 }); C.forme([-12, -11, -12, -68, -9, -71, 9, -71, 12, -67, 12, -11], 0, { a: 1, i: 3 }); P = tour(t * 0.12, 1); C.forme([-12, -68, -8, -72, 9, -72, 12, -67, 9, -60, 7, -54 + 10 * P, 4, -61, 0, -62, -4, -50, -7, -60, -12, -56], 0, { s: -0.16, g: 0, i: 4 });
      C.trait([0, -71, 1, -76, f * 3, -80], 3, 1.4, { i: 5, p: 1 }); x.save(); x.globalAlpha *= 0.07; x.fillStyle = C.teinte(2); for (i = 1; i < 5; i++) { x.beginPath(); x.arc(f * 8, -92, i * 9 + 2 * bruit(t * 4, 3 + i), 0, TAU); x.fill(); } x.restore(); fl(1, 2); fl(0.52, 0);
    };
  });
/*[/ob-bougie]*/

/*[ob-chapeau crayon]*/
  dessin("ob-chapeau", 128, 148, 14.5, function (D, C) {
    var lapin = function (x, t, q) {
      var cl = sin(t * 1.3) > 0.97 ? 0.15 : 1, o = sin(t * 2.2) * 0.12, i; for (i = -1; i < 2; i += 2) { x.save(); x.translate(i * 6, -34); x.rotate(i * 0.16 + o * (i > 0 ? 1.6 : 0.5) + (i > 0 ? 0.35 * max(0, sin(t * 0.8)) : 0)); C.forme([-4.4, 2, -6, -16, -3, -32, 1, -36, 5, -31, 6, -14, 4, 2], 0, { i: 30 + i }); C.forme([-1.8, -2, -2.8, -15, -0.6, -27, 2.4, -25, 2.8, -12, 1.6, -2], 1, { i: 33 + i, g: 0 }); x.restore(); }
      C.ovale(0, -2, 15, 20, 0, 0, { i: 36 }); C.ovale(0, -23, 15, 13.5, 0, 0, { i: 37 }); C.ovale(-5.6, -26, 1.9, 2.8 * cl, 0, 3, { g: 0, i: 38 }); C.ovale(5.6, -26, 1.9, 2.8 * cl, 0, 3, { g: 0, i: 39 }); C.forme([-2.5, -20.5, 2.5, -20.5, 0, -17.8], 2, { a: 1, g: 0, i: 40 }); C.forme([-2.2, -16, 2.2, -16, 2.2, -11.5, -2.2, -11.5], 0, { a: 1, s: 0.3, i: 41 }); for (i = -1; i < 2; i += 2) { C.trait([i * 5, -18.5, i * 15, -21], 3, 0.6, { i: 42 + i, p: 1 }); C.trait([i * 5, -16.5, i * 15, -15.5], 3, 0.6, { i: 45 + i, p: 1 }); C.ovale(i * 11, 1, 4.4, 5.6, i * 0.3, 0, { i: 48 + i }); }
    };
    var fleurs = function (x, t) { [[0, -62, 0], [-17, -50, 1], [17, -48, 2], [-30, -33, 0], [30, -31, 1]].forEach(function (f, i) { var X = f[0] + sin(t * 1.6 + i) * 2.5, Y = f[1] + 2 * sin(t * 2.1 + i * 2), j, a = t * 0.5 * (i % 2 ? 1 : -1) + i; C.trait([0, 24, f[0] * 0.5, -6, X, Y], 1, 1.8, { i: 30 + i }); for (j = 0; j < 6; j++) C.ovale(X + cos(a + j * TAU / 6) * 6.6, Y + sin(a + j * TAU / 6) * 6.6, 4.8, 3.4, a + j * TAU / 6, [2, 0, 2][f[2]], { g: 0, i: 40 + i * 7 + j }); C.rond(X, Y, 3.8, [0, 2, 1][f[2]], { i: 90 + i }); }); };
    return function (t) {              // ce qui sort du chapeau : un lapin, un bouquet, une colombe, des étoiles
      var x = C.x, q = tour(t / 5.2, 1), ch = +D.d.a || 0, s = q < 0.14 ? 0 : q < 0.3 ? rebond((q - 0.14) / 0.16) : q < 0.84 ? 1 : 1 - doux((q - 0.84) / 0.08), tr = q > 0.05 && q < 0.15 ? sin(q * 330) * 0.05 : 0, i; x.save(); x.rotate(tr + 0.02 * sin(t)); C.ovale(0, -52, 33, 7, 0, 3, { g: 0, i: 1 }); C.anneau(0, -52, 33, 7, 0, 1, 2.2, { i: 1 });
      x.save(); x.beginPath(); x.rect(-90, -190, 180, 138); x.ellipse(0, -52, 32, 6.4, 0, 0, PI); x.clip(); x.translate(0, mele(38, -46, s)); if (ch === 1) fleurs(x, t); else if (ch === 2) { for (i = 0; i < 9; i++) { var p = tour(t * 0.55 + i / 9, 1), X = sin(i * 2.4 + t * 0.7) * 48 * p, Y = mele(40, -60, p), k = 0.5 + 0.8 * p; var L = [], j; for (j = 0; j < 10; j++) { var g = t * (i % 2 ? 1 : -1) + j * PI / 5, r = (j % 2 ? 3.2 : 7.5) * k; L.push(X + cos(g) * r, Y + 6 + sin(g) * r); } C.forme(L, i % 3, { a: 1, i: 30 + i }); } }
      else if (ch === 3) { var b = sin(t * 11), Z = -14 + 4 * sin(t * 2.2); C.forme([-22, Z + 2, -12, Z - 5, 2, Z - 6, 14, Z - 12, 21, Z - 11, 24, Z - 6, 18, Z + 2, 4, Z + 8, -10, Z + 7], 0, { i: 30 }); C.forme([-20, Z + 2, -36, Z - 4, -38, Z + 4, -33, Z + 8, -18, Z + 6], 0, { i: 31, s: -0.14 }); C.forme([24, Z - 9, 30, Z - 7, 24, Z - 5], 2, { a: 1, i: 32 }); C.rond(20, Z - 9, 1.3, 3, { g: 0, i: 33 }); C.forme([-8, Z - 2, -14, Z - 10 - 24 * b, -8, Z - 16 - 30 * b, 4, Z - 10 - 18 * b, 8, Z - 3], 0, { i: 34, s: 0.1 }); } else lapin(x, t); x.restore();
      C.forme([-33, -52, -30, -6, -27, -1, 27, -1, 30, -6, 33, -52, 24, -46.5, 0, -45, -24, -46.5], 1, { a: 1, i: 2 }); C.forme([-32, -43, -31, -31, 0, -25, 31, -31, 32, -43, 0, -36], 2, { i: 3, g: 0 }); x.save(); x.beginPath(); x.rect(-80, -56, 160, 60); x.clip(); x.restore(); C.trait([-46, -56, -33, -52, -18, -46.6, 0, -45, 18, -46.6, 33, -52, 46, -56], 1, 4.4, { i: 4 }); x.restore();
    };
  });
/*[/ob-chapeau]*/

/*[ob-diable crayon]*/
  dessin("ob-diable", 120, 178, function (d) { return /^(survol|clic)$/.test(d.qd || "") ? 13.9 : 16.6; }, function (D, C) {
    return function (t) {              // un diable à ressort
      var x = C.x, q = tour(t / 4.6, 1), s = q < 0.3 ? 0 : q < 0.62 ? rebond((q - 0.3) / 0.32) : q < 0.86 ? 1 : 1 - doux((q - 0.86) / 0.1), tr = q > 0.14 && q < 0.3 ? sin(t * 60) * 1.2 : 0, pe = q > 0.3 ? sin(t * 5.2) * 0.28 * Math.exp(-(q - 0.3) * 5) + 0.06 * sin(t * 2) : 0, H = mele(8, 64, s), i, P = [], c = mele(0.05, -2.2, borne(s * 1.3, 0, 1)); x.save(); x.translate(tr, 0);
      x.save(); x.translate(-24, -44); x.rotate(c); C.forme([-1, -4, 50, -4, 50, 1, -1, 1], 1, { a: 1, i: 1, s: -0.1 }); x.restore();
      if (s > 0.02) { x.save(); x.beginPath(); x.rect(-90, -200, 180, 158); x.clip(); var X = function (h) { return sin(pe) * h * h / 64; }; for (i = 0; i <= 36; i++) { var h = i / 36 * H; P.push(X(h) + cos(i * 1.05) * 11, -36 - h + sin(i * 1.05) * 2.6); } C.trait(P, 0, 1.8, { i: 2 }); x.translate(X(H), -36 - H); x.rotate(pe * 1.6);
        for (i = -1; i < 2; i += 2) { var b = i * (0.9 + 0.5 * sin(t * 6 + i)); C.membre([[i * 9, -4], [i * 20, -10 - 6 * sin(t * 6 + i)], [i * 29, -18 - 10 * sin(t * 6 + i)]], [5, 4.4, 3.4], 2, { i: 3 + i }); C.rond(i * 30, -20 - 10 * sin(t * 6 + i), 4, 0, { i: 6 + i }); } C.forme([-14, 2, -10, -10, 10, -10, 14, 2, 7, 5, 0, 2, -7, 5], 2, { a: 1, i: 9 }); C.rond(0, -23, 14, 0, { i: 10 }); C.forme([-14, -27, -25, -40, -22, -46, -8, -39, 0, -52, 8, -39, 22, -46, 25, -40, 14, -27, 0, -32], 1, { i: 11 }); C.rond(-24, -45, 3.2, 2, { i: 12 }); C.rond(0, -53, 3.2, 2, { i: 13 }); C.rond(24, -45, 3.2, 2, { i: 14 });
        C.rond(-5, -25, 1.9, 3, { g: 0, i: 15 }); C.rond(5, -25, 1.9, 3, { g: 0, i: 16 }); C.rond(0, -21, 2.8, 2, { g: 0, i: 17 }); C.trait([-7, -17, 0, -12.5, 7, -17], 3, 1.5, { i: 18, p: 1 }); x.restore(); }
      C.forme([-25, -40, 25, -40, 25, 0, -25, 0], 1, { a: 1, i: 20 }); C.forme([0, -33, 12, -20, 0, -7, -12, -20], 2, { a: 1, i: 21, g: 0 }); C.rond(0, -20, 3.6, 0, { i: 22, g: 0 }); x.save(); x.translate(25, -18); x.rotate(q < 0.3 ? t * 7 : 2); C.trait([0, 0, 9, 0], 2, 2, { i: 23 }); C.rond(10, 0, 2.6, 2, { i: 24 }); x.restore(); x.restore(); C.sol(-46, 46, 1.5);
    };
  });
/*[/ob-diable]*/

/*[ob-montgolfiere crayon]*/
  dessin("ob-montgolfiere", 120, 168, 13, function (D, C) {
    return function (t) {
      var x = C.x, n = 2 * borne(rond(4 * D.n), 1, 9) + 1, i, j, ro = t * 0.22, bal = 0.05 * sin(t * 1.1), w = function (q) { return 46 * pow(sin(pow(q, 0.72) * PI * 0.93), 0.72) + 4.5 * q; }, fe = tour(t / 3.4, 1) < 0.3 ? 1 : 0.25; x.save(); x.translate(C.mp * borne(C.mx / 30, -6, 6) + 3 * sin(t * 0.7), 4 * sin(t * 1.3)); x.rotate(bal);
      var E = []; for (i = 0; i <= 14; i++) E.push(w(i / 14), -152 + i / 14 * 104); for (i = 14; i >= 0; i--) E.push(-w(i / 14), -152 + i / 14 * 104); var p = C.forme(E, 0, { i: 1 }); x.save(); x.clip(p);
      for (i = 0; i < 2 * n; i++) { var a0 = tour(ro + i * PI / n, TAU), a1 = a0 + PI / n; if (i % 2 || a0 > PI && a1 < TAU) continue; var P = [], k0 = -cos(borne(a0 > PI ? 0 : a0, 0, PI)), k1 = -cos(borne(a1, 0, PI)); if (a0 > PI) { k0 = -1; k1 = -cos(borne(a1 - TAU, 0, PI)); } for (j = 0; j <= 14; j++) P.push(k0 * w(j / 14), -152 + j / 14 * 104); for (j = 14; j >= 0; j--) P.push(k1 * w(j / 14), -152 + j / 14 * 104); C.forme(P, sol(i / 2) % 2 ? 2 : 1, { g: 0, i: 3 + i }); } x.restore();
      C.trait([-8.5, -46, -8, -18], 1, 1, { i: 50 }); C.trait([8.5, -46, 8, -18], 1, 1, { i: 51 }); C.trait([-3, -46, -3.5, -18], 1, 0.7, { i: 52 }); C.trait([3, -46, 3.5, -18], 1, 0.7, { i: 53 }); C.forme([0, -30 - 15 * fe - 2 * sin(t * 21), 4, -28, 2, -23, -2, -23, -4, -28], 2, { i: 54 }); C.forme([-10.5, -18, 10.5, -18, 8.5, -1, -8.5, -1], 1, { a: 1, i: 55 }); C.trait([-10, -12, 10, -12], 3, 0.8, { i: 56, p: 1 }); C.trait([-9, -6.5, 9, -6.5], 3, 0.8, { i: 57, p: 1 }); C.rond(-4, -23, 3.6, 0, { i: 58 }); C.rond(4.5, -22, 3.1, 0, { i: 59 }); x.restore();
    };
  }, 10);
/*[/ob-montgolfiere]*/

/*[ob-tambour crayon]*/
  dessin("ob-tambour", 140, 118, 13.3, function (D, C) {
    var F = [1, 0, 1, 1, 0, 1, 1, 1];
    return function (t) {              // deux baguettes, un roulement
      var x = C.x, b = t * 5.2, n = sol(b), q = b - n, coup = F[tour(n, 8)], ec = coup ? Math.exp(-q * 7) : 0, i, j, Y = -58 + ec * 2; C.sol(-54, 54, 1.5); C.forme([-42, -58, -41, -8, -26, 0, 0, 3, 26, 0, 41, -8, 42, -58], 1, { a: 1, i: 1 });
      for (i = 0; i < 6; i++) { var a = -42 + i * 14, c = a + 7, d = a + 14, y = function (X, h) { return h + 5 * Math.sqrt(max(0, 1 - X * X / 1800)); }; C.trait([a, y(a, -54), c, y(c, -9), d, y(d, -54)], 0, 1.3, { a: 1, i: 3 + i, p: 1 }); } C.anneau(0, -8, 41.5, 10, 0, 2, 3, { i: 10 }, 0, PI); C.ovale(0, Y, 43, 11, 0, 0, { i: 11 }); C.anneau(0, -56, 43.5, 11.5, 0, 2, 3, { i: 12 }, 0, PI); C.anneau(0, -58, 43.5, 11.5, 0, 2, 1.6, { i: 12 });
      for (i = -1; i < 2; i += 2) { var m = i < 0 ? 0 : 1, k = 0; for (j = 0; j < 3; j++) { var nn = n - j; if (F[tour(nn, 8)] && tour(nn, 2) === m) { k = max(0, 1 - abs(b - nn) * 2.2); } nn = n + 1 + j; if (!j && F[tour(nn, 8)] && tour(nn, 2) === m) k = max(k, pow(max(0, 1 - (nn - b) * 1.3), 2)); } var g = mele(0.95, 0.28, k); x.save(); x.translate(i * 52, -72 - 16 * (1 - k)); x.scale(-i, 1); x.rotate(-g + 0.5); C.membre([[-16, 0], [36, 3]], [3.6, 2.4], 0, { i: 20 + i }); C.ovale(38, 3, 5, 3.6, 0, 2, { i: 23 + i }); x.restore(); if (k > 0.75 && m === tour(n, 2)) for (j = 0; j < 4; j++) { var A = -PI / 2 + (j - 1.5) * 0.5, X = i * 15; C.trait([X + cos(A) * 9, Y - 2 + sin(A) * 9, X + cos(A) * 15, Y - 2 + sin(A) * 15], 2, 1.3, { i: 30 + j, p: 1 }); } }
    };
  });
/*[/ob-tambour]*/

/*[ob-gramophone crayon]*/
  dessin("ob-gramophone", 150, 152, 13.6, function (D, C) {
    return function (t) {              // le disque tourne, le pavillon respire, des notes s'en vont
      var x = C.x, p = 1 + 0.035 * pow(abs(sin(t * 3.6)), 3), i; C.sol(-62, 50, 1.5); C.forme([-50, -22, 30, -22, 35, 0, -55, 0], 1, { a: 1, i: 1 }); C.trait([-46, -7, 27, -7], 3, 0.8, { i: 2, p: 1 }); C.ovale(-12, -27, 33, 7.4, 0, 3, { i: 3 }); C.anneau(-12, -27, 33, 7.4, 0, 0, 1.3, { i: 3 }); C.anneau(-12, -27, 22, 5, 0, 0, 0.6, { i: 4, p: 1 }); C.ovale(-12, -27, 9, 2.4, 0, 2, { g: 0, i: 5 }); var a = t * 3.4; C.trait([-12 + cos(a) * 12, -27 + sin(a) * 2.8, -12 + cos(a) * 30, -27 + sin(a) * 6.6], 0, 0.9, { i: 6, p: 1 });
      C.trait([27, -22, 36, -46, 28, -68, 10, -74], 0, 4, { i: 7 }); C.trait([30, -54, 10, -50, -2, -44, -6, -29], 0, 2.4, { i: 8 }); x.save(); x.translate(10, -74); x.rotate(0.42 + 0.02 * sin(t * 3.6)); x.scale(p, p); C.forme([4, 4, -14, 8, -30, 22, -44, 34, -40, 0, -44, -36, -30, -23, -14, -8, 4, -4], 1, { i: 9 }); var P = [], n = 9; for (i = 0; i < n * 4; i++) { var g = i * TAU / n / 4, r = 1 + 0.09 * abs(sin(g * n / 2)); P.push(-42 + cos(g) * 15 * r, -1 + sin(g) * 37 * r); } C.forme(P, 0, { i: 10 }); C.ovale(-41, -1, 8.5, 24, 0, 2, { g: 0, i: 11 }); C.ovale(-39, -1, 3.6, 11, 0, 3, { g: 0, i: 12 }); x.restore();
      for (i = 0; i < 4; i++) { var q = tour(t * 0.3 + i / 4, 1), X = -42 - q * 22 + sin(q * 9 + i) * 5, Y = -104 - q * 34, k = sin(q * PI); if (k < 0.08) continue; x.save(); x.translate(X, Y); x.scale(k, k); x.rotate(0.25 * sin(t * 2 + i)); C.ovale(0, 0, 4.6, 3.4, -0.4, 2, { g: 0, i: 30 + i }); C.trait(i % 2 ? [4, -1, 4, -18, 11, -13] : [4, -1, 4, -18, 16, -21, 16, -4], 2, 1.7, { a: 1, i: 34 + i, p: 1 }); if (!(i % 2)) C.ovale(12, -3, 4.6, 3.4, -0.4, 2, { g: 0, i: 38 + i }); x.restore(); }
    };
  });
/*[/ob-gramophone]*/

/*[ob-oeil crayon]*/
  dessin("ob-oeil", 150, 108, 13.2, function (D, C) {
    var X = 0, Y = 0;
    return function (t, dt) {          // un œil qui suit la souris ; sans elle, il regarde autour de lui
      var vx = mele(bruit(sol(t * 0.8) * 1.7, 3) * 34, borne(C.mx / 5, -22, 22), C.mp), vy = mele(bruit(sol(t * 0.8) * 2.3, 9) * 14, borne((C.my + 46) / 5, -11, 11), C.mp), k = min(1, (dt || 1) * 9), x = C.x, b = tour(t, 3.7), cl = b < 0.2 ? abs(b - 0.1) / 0.1 : 1, i; X += (borne(vx, -22, 22) - X) * k; Y += (borne(vy, -11, 11) - Y) * k; cl = max(0.04, cl); var h = 31 * cl, L = [-62, -44], n = 12, p; for (i = 1; i < n; i++) { var u = i / n * 2 - 1; L.push(u * 62, -44 - h * pow(1 - u * u, 0.8) * 1.05 + 3 * cl); } L.push(62, -44); for (i = n - 1; i > 0; i--) { u = i / n * 2 - 1; L.push(u * 62, -44 + h * 0.86 * pow(1 - u * u, 0.85)); }
      p = C.forme(L, 0, { i: 1 }); x.save(); x.clip(p); C.rond(X, -44 + Y, 22, 1, { g: 0, i: 2 }); for (i = 0; i < 14; i++) { var a = i * TAU / 14; C.trait([X + cos(a) * 13, -44 + Y + sin(a) * 13, X + cos(a) * 20, -44 + Y + sin(a) * 20], 2, 0.9, { i: 10 + i, p: 1 }); } C.rond(X, -44 + Y, 11 + 1.5 * sin(t * 1.3), 3, { g: 0, i: 3 }); C.rond(X + 6, -51 + Y, 3.4, 0, { g: 0, i: 4 }); x.restore();
      for (i = 0; i < 9; i++) { u = (i / 8 * 2 - 1) * 0.86; var y0 = -44 - h * pow(1 - u * u, 0.8) * 1.05 + 3 * cl, l = 11 + 4 * (1 - u * u), A = -PI / 2 + u * 0.8; A = mele(-A, A, cl); C.trait([u * 62, y0, u * 62 + cos(A) * l * 0.5, y0 + sin(A) * l * 0.6, u * 62 + cos(A) * l * 1.2, y0 + sin(A) * l], 2, 2, { i: 30 + i }); } C.trait([-50, -84 + 5 * (1 - cl), -18, -96 + 5 * (1 - cl), 22, -96 + 5 * (1 - cl), 54, -82 + 5 * (1 - cl)], 1, 4.2, { i: 50 });
    };
  }, 6);
/*[/ob-oeil]*/

/*[ob-bouche crayon]*/
  dessin("ob-bouche", 130, 92, 13.15, function (D, C) {
    return function (t) {              // elle parle, se tait, tire la langue
      var x = C.x, q = tour(t / 6.5, 1), pa = q < 0.62 ? 0.28 + 0.72 * pow(abs(sin(t * 7.3) * sin(t * 2.9 + 1)), 0.8) : q < 0.7 ? 0.1 : q < 0.9 ? 0.72 : 0.1, la = q > 0.7 && q < 0.9 ? sin((q - 0.7) / 0.2 * PI) : 0, w = 50 - 9 * pa + (q < 0.62 ? 4 * sin(t * 4.1) : 0), h = 26 * pa, Y = -42, i; var I = [-w + 6, Y, -w * 0.5, Y - h * 0.62, 0, Y - h * 0.5, w * 0.5, Y - h * 0.62, w - 6, Y, w * 0.5, Y + h * 0.95, 0, Y + h * 1.2, -w * 0.5, Y + h * 0.95];
      C.forme([-w, Y, -w * 0.62, Y - h * 0.5 - 12, -w * 0.2, Y - h * 0.62 - 17, 0, Y - h * 0.55 - 12, w * 0.2, Y - h * 0.62 - 17, w * 0.62, Y - h * 0.5 - 12, w, Y, w * 0.62, Y + h + 11, 0, Y + h * 1.25 + 17, -w * 0.62, Y + h + 11], 2, { i: 1 }); var p = C.forme(I, 3, { i: 2, g: 0 }); x.save(); x.clip(p); C.forme([-w * 0.66, Y - h * 0.8, w * 0.66, Y - h * 0.8, w * 0.6, Y - h * 0.5 + 9 * pa + 2, 0, Y - h * 0.42 + 10 * pa + 2, -w * 0.6, Y - h * 0.5 + 9 * pa + 2], 0, { i: 3, g: 0 }); for (i = -3; i < 4; i++) C.trait([i * w * 0.17, Y - h, i * w * 0.17, Y + 8], 3, 0.5, { i: 4 + i, p: 1 }); C.ovale(0, Y + h * 1.25, w * 0.5, h * 0.7, 0, 1, { i: 9, g: 0 }); x.restore();
      if (la > 0.02) { C.forme([-14, Y + 6, -15, Y + 22 + 20 * la, 0, Y + 32 + 24 * la, 15, Y + 22 + 20 * la, 14, Y + 6], 1, { i: 10 }); C.trait([0, Y + 8, 1, Y + 20 + 16 * la], 3, 0.8, { i: 11, p: 1 }); } C.trait([-w * 0.3, Y + h * 1.1 + 12, 0, Y + h * 1.2 + 14, w * 0.16, Y + h * 1.15 + 13], 0, 1.4, { i: 12, p: 1 });
    };
  }, 2);
/*[/ob-bouche]*/

/*[ob-metronome crayon]*/
  dessin("ob-metronome", 96, 128, 13.35, function (D, C) {
    return function (t) {
      var x = C.x, b = t * 3.4, a = 0.52 * sin(b), tic = Math.exp(-tour(b - PI / 2, PI) * 4), i; C.sol(-44, 44, 1.5); C.forme([-17, -112, 17, -112, 34, 0, -34, 0], 1, { a: 1, i: 1 }); C.forme([-10, -102, 10, -102, 18, -26, -18, -26], 3, { a: 1, i: 2, g: 0 }); for (i = 0; i < 6; i++) C.trait([-5 - i, -92 + i * 11, 5 + i, -92 + i * 11], 0, 0.7, { i: 3 + i, p: 1 });
      x.save(); x.translate(0, -22); x.rotate(a); C.membre([[0, 6], [0, -96]], [2.4, 1.6], 0, { i: 10 }); C.forme([-7, -70, 7, -70, 5, -56, -5, -56], 2, { a: 1, i: 11 }); x.restore(); C.forme([-30, -22, 30, -22, 33.6, -2, -33.6, -2], 1, { a: 1, i: 12, g: 0 }); C.trait([-28, -21, 28, -21], 2, 1.4, { i: 13, p: 1 }); C.rond(0, -11, 4, 2, { i: 14, g: 0 }); var s = a > 0 ? 1 : -1; if (tic > 0.3) for (i = -1; i < 2; i++) { var A = -PI / 2 + s * (0.56 + i * 0.16); C.trait([cos(A) * 103, -22 + sin(A) * 103, cos(A) * (103 + 7 * tic), -22 + sin(A) * (103 + 7 * tic)], 2, 1.3, { i: 20 + i, p: 1 }); }
    };
  });
/*[/ob-metronome]*/

/*[ob-engrenages crayon]*/
  dessin("ob-engrenages", 160, 130, 13.1, function (D, C) {
    var G = [[-30, -52, 18, 0], [26.3, -36, 10, 1], [6, -94.6, 9, 2], [55.5, -69.6, 13, 0]], i, r = function (n) { return n * 2.1; }; G[1][0] = G[0][0] + (r(18) + r(10)) * cos(0.42); G[1][1] = G[0][1] + (r(18) + r(10)) * sin(0.42); G[2][0] = G[0][0] + (r(18) + r(9)) * cos(-0.95); G[2][1] = G[0][1] + (r(18) + r(9)) * sin(-0.95); G[3][0] = G[1][0] + (r(10) + r(13)) * cos(-1.02); G[3][1] = G[1][1] + (r(10) + r(13)) * sin(-1.02);
    var phase = [0, 0, 0, 0], suit = function (a, b) { var q = Math.atan2(G[b][1] - G[a][1], G[b][0] - G[a][0]); return [q, a, b]; }, L = [suit(0, 1), suit(0, 2), suit(1, 3)], n = borne(rond(4 * D.n), 1, 4); L.forEach(function (l) { phase[l[2]] = l[0] + PI + PI / G[l[2]][2] - (phase[l[1]] - l[0]) * -1 * 0 + ((l[0] - phase[l[1]]) * G[l[1]][2] / G[l[2]][2]); });
    return function (t) {              // ils s'entraînent pour de vrai
      var x = C.x, w = t * 0.5, v = [w, -w * 1.8, -w * 2, w * 18 / 13]; for (i = 0; i < n; i++) { var g = G[i], R = r(g[2]), P = [], k, m = g[2]; x.save(); x.translate(g[0], g[1]); x.rotate(phase[i] + v[i]); for (k = 0; k < m; k++) { var a = k * TAU / m, d = TAU / m; [[-0.3, -2.7], [-0.15, 2.5], [0.15, 2.5], [0.3, -2.7]].forEach(function (q) { P.push(cos(a + q[0] * d) * (R + q[1]), sin(a + q[0] * d) * (R + q[1])); }); } C.forme(P, g[3], { a: 1, i: 1 + i }); C.rond(0, 0, R * 0.62, g[3], { s: -0.2, i: 6 + i, g: 0 }); for (k = 0; k < 5; k++) { a = k * TAU / 5; C.ovale(cos(a) * R * 0.38, sin(a) * R * 0.38, R * 0.15, R * 0.1, a, 3, { g: 0, i: 11 + i * 5 + k }); } C.rond(0, 0, R * 0.14, g[3] === 2 ? 0 : 2, { i: 40 + i, g: 0 }); x.restore(); }
    };
  }, 2);
/*[/ob-engrenages]*/

/*[ob-projecteur crayon]*/
  dessin("ob-projecteur", 190, 142, 13.2, function (D, C) {
    return function (t) {              // un projecteur de film, et son faisceau
      var x = C.x, i, j, f = 0.2 + 0.05 * D.j(sol(t * 14)), P; x.save(); x.globalAlpha *= f; C.forme([-16, -58, -95, -100, -95, -12, -16, -50], 0, { a: 1, g: 0, i: 1 }); x.globalAlpha *= 0.7; C.forme([-16, -56, -95, -82, -95, -30, -16, -52], 0, { a: 1, g: 0, i: 2 }); x.restore(); for (i = 0; i < 9; i++) { var q = tour(t * 0.14 + abs(D.j(i * 3)), 1); C.rond(-28 - 64 * abs(D.j(i * 7)), -54 + D.j(i * 11) * 0.5 * 40 * (0.3 + abs(D.j(i * 7)) * 0.7) + sin(t + i) * 3, 0.7 + abs(D.j(i)) * 0.6, 0, { g: 0, i: 3 }); }
      C.membre([[40, -34], [18, 0]], [3.6, 2.6], 1, { i: 10 }); C.membre([[40, -34], [64, 0]], [3.6, 2.6], 1, { i: 11 }); C.membre([[40, -34], [42, 0]], [3.6, 2.6], 1, { i: 12, s: -0.2 }); C.trait([14, -102, 26, -80, 30, -70], 3, 1.4, { i: 13 }); C.sol(4, 80, 1.5);
      for (j = 0; j < 2; j++) { var X = j ? 67 : 22, Y = j ? -102 : -106, R = j ? 23 : 27, a = -t * (j ? 2.6 : 2.1); x.save(); x.translate(X, Y); x.rotate(a); C.rond(0, 0, R, j ? 2 : 0, { i: 15 + j }); for (i = 0; i < 5; i++) { var b = i * TAU / 5; C.ovale(cos(b) * R * 0.58, sin(b) * R * 0.58, R * 0.24, R * 0.2, b, 3, { g: 0, i: 20 + i + j * 5 }); } C.rond(0, 0, R * 0.14, 1, { g: 0, i: 32 + j }); x.restore(); }
      C.forme([10, -78, 74, -78, 74, -32, 10, -32], 1, { a: 1, i: 34 }); C.forme([12, -62, -6, -66, -16, -60, -16, -48, -6, -43, 12, -47], 2, { a: 1, i: 35 }); C.trait([20, -42, 46, -42], 3, 1, { i: 36, p: 1 }); C.rond(60, -58, 6.5, 2, { i: 37, g: 0 }); x.save(); x.translate(60, -58); x.rotate(-t * 4); C.trait([0, 0, 5, 0], 3, 1.2, { i: 38, p: 1 }); x.restore(); C.trait([20, -68, 42, -68], 3, 1, { i: 39, p: 1 });
    };
  });
/*[/ob-projecteur]*/

/*[ob-toupie crayon]*/
  dessin("ob-toupie", 128, 112, 13, function (D, C) {
    return function (t) {              // elle tourne, penche, se redresse
      var x = C.x, a = t * 2.3, k = 0.16 + 0.13 * sin(t * 0.55), i, r = t * 9, X = 9 * sin(t * 0.6), W = function (h) { return h < 30 ? 2 + 40 * pow(h / 30, 0.72) : 42 * pow(max(0, 1 - pow((h - 30) / 34, 2.1)), 0.55) * (1 - (h - 30) / 110) + 3; }; C.sol(-46, 46, 2); x.save(); x.translate(X, 0); x.rotate(k * sin(a)); x.transform(1, 0, k * 0.2 * cos(a), 1, 0, 0);
      var E = [], h; for (h = 0; h <= 64; h += 4) E.push(W(h), -h - 3); for (h = 64; h >= 0; h -= 4) E.push(-W(h), -h - 3); var p = C.forme(E, 0, { i: 1 }); x.save(); x.clip(p); var e = 5 + 7 * k * abs(cos(a)); C.forme([-44, -33, 0, -33 + e, 44, -33, 44, -25, 0, -25 + e, -44, -25], 1, { g: 0, i: 2 }); C.forme([-44, -44, 0, -44 + e, 44, -44, 44, -38, 0, -38 + e, -44, -38], 2, { g: 0, i: 3 }); for (i = 0; i < 6; i++) { var g = tour(r + i * TAU / 6, TAU); if (g > PI) continue; var c = -cos(g); C.ovale(c * 34, -51 + e * 0.5 * sin(g), 3.4 * abs(sin(g)) + 0.3, 3, 0, 2, { g: 0, i: 4 + i }); C.ovale(c * 32, -16 + e * 0.4 * sin(g), 3 * abs(sin(g)) + 0.3, 2.6, 0, 1, { g: 0, i: 14 + i }); } x.restore(); C.membre([[0, -64], [0, -88]], [4.4, 3.2], 1, { i: 24 }); C.ovale(0, -90, 6.4, 4.6, 0, 2, { i: 25 }); x.restore();
      for (i = 0; i < 3; i++) { var q = tour(t * 1.3 + i / 3, 1), u = i % 2 ? 1 : -1; x.save(); x.globalAlpha *= 1 - q; C.anneau(X, -34, 47 + 5 * q, 9 + 3 * q, 0, 2, 1, { i: 30 + i, p: 1 }, u > 0 ? -0.5 : PI - 0.5, u > 0 ? 0.5 : PI + 0.5); x.restore(); }
    };
  });
/*[/ob-toupie]*/

/*[ob-reveil crayon]*/
  dessin("ob-reveil", 124, 128, 13.9, function (D, C) {
    return function (t) {              // il sonne par moments ; il peut donner l'heure qu'il est
      var x = C.x, vrai = +D.d.a === 1, q = tour(t / 5.5, 1), so = q > 0.55 && q < 0.85 ? 1 : 0, tr = so * sin(t * 62), i, d = vrai && !D.vig ? new Date() : null, mi = d ? (d.getMinutes() + d.getSeconds() / 60) / 60 * TAU : t * 1.1, he = d ? (d.getHours() % 12 + d.getMinutes() / 60) / 12 * TAU : t * 1.1 / 12 + 5.2, se = d ? sol(d.getSeconds()) / 60 * TAU : sol(t * 2) * TAU / 60; x.save(); x.translate(tr * 1.4, -abs(so * sin(t * 20)) * 5); x.rotate(tr * 0.035);
      for (i = -1; i < 2; i += 2) { C.membre([[i * 24, -18], [i * 35, 0]], [6, 4.4], 1, { i: 1 + i }); x.save(); x.translate(i * 27, -88); x.rotate(i * 0.62); C.forme([-16, 4, -14, -9, 0, -15, 14, -9, 16, 4], 2, { i: 4 + i }); C.rond(0, -16, 2.6, 0, { i: 7 + i }); x.restore(); } x.save(); x.translate(0, -88); x.rotate(tr * 0.3); C.membre([[0, 6], [0, -18]], [2.6, 2.6], 0, { i: 10 }); C.ovale(0, -20, 6.5, 4, 0, 0, { i: 11 }); x.restore(); C.rond(0, -48, 42, 1, { i: 12 }); C.rond(0, -48, 33, 0, { i: 13 });
      for (i = 0; i < 12; i++) { var a = i * TAU / 12, r = i % 3 ? 27.5 : 25; C.trait([sin(a) * r, -48 - cos(a) * r, sin(a) * 30, -48 - cos(a) * 30], 3, i % 3 ? 1 : 2, { i: 14 + i, p: 1 }); } C.trait([0, -48, sin(he) * 15, -48 - cos(he) * 15], 3, 3.4, { i: 30, p: 1 }); C.trait([0, -48, sin(mi) * 23, -48 - cos(mi) * 23], 3, 2.2, { i: 31, p: 1 }); C.trait([-sin(se) * 6, -48 + cos(se) * 6, sin(se) * 25, -48 - cos(se) * 25], 2, 1, { i: 32, p: 1 }); C.rond(0, -48, 2.6, 2, { g: 0, i: 33 }); x.restore();
      if (so) for (i = 0; i < 6; i++) { var u = i < 3 ? -1 : 1, A = (u < 0 ? PI : 0) - u * (0.85 + (i % 3) * 0.24) + 0, l = 6 + 4 * abs(sin(t * 20 + i)); C.trait([cos(A) * 64, -62 + sin(A) * 56, cos(A) * (64 + l), -62 + sin(A) * (56 + l)], 2, 1.7, { i: 40 + i, p: 1 }); } C.sol(-48, 48, 1.5);
    };
  });
/*[/ob-reveil]*/

/*[ob-porte crayon]*/
  dessin("ob-porte", 120, 150, function (d) { return /^(survol|clic)$/.test(d.qd || "") ? 13.4 : 17; }, function (D, C) {
    return function (t) {              // elle s'ouvre sur le noir, où quelqu'un regarde ; la souris l'ouvre aussi
      var x = C.x, q = tour(t / 7, 1), o = max(q < 0.25 ? 0 : q < 0.42 ? doux((q - 0.25) / 0.17) : q < 0.8 ? 1 + 0.05 * sin(t * 2) : 1 - pow((q - 0.8) / 0.08, 2), C.mp * (abs(C.mx) < 50 ? 1 : 0)), i, a, w, dy; o = borne(o, 0, 1.05); C.sol(-58, 58, 1.5); C.forme([-36, -136, 36, -136, 36, 0, -36, 0], 1, { a: 1, i: 1 }); C.forme([-30, -129, 30, -129, 30, 0, -30, 0], 3, { a: 1, i: 2, g: 0 });
      if (o > 0.05) { var cl = tour(t, 2.6) < 0.14 ? 0.1 : 1, vx = C.mp ? borne(C.mx / 20, -2, 2) : 2 * sin(t * 1.1); for (i = -1; i < 2; i += 2) { C.ovale(6 + i * 9, -78 + 2 * sin(t * 1.4), 5.4, 6.6 * cl, 0, 0, { g: 0, i: 3 + i }); C.ovale(6 + i * 9 + vx, -77 + 2 * sin(t * 1.4), 2.2, 2.8 * cl, 0, 3, { g: 0, i: 6 + i }); } C.trait([0, -61 + 2 * sin(t * 1.4), 6, -58 + 2 * sin(t * 1.4), 13, -62 + 2 * sin(t * 1.4)], 0, 1.3, { i: 9, p: 1 }); }
      a = o * 1.25; w = 60 * cos(a); dy = 13 * sin(a); var X = function (u) { return -30 + w * u; }, Y = function (u, v) { return mele(-129, 0, v) + dy * u * (v * 2 - 1) * (v > 0.5 ? 0.8 : 1); }, pan = function (u0, v0, u1, v1, c, s, k) { C.forme([X(u0), Y(u0, v0), X(u1), Y(u1, v0), X(u1), Y(u1, v1), X(u0), Y(u0, v1)], c, { a: 1, s: s, g: k ? 0 : 1, i: 12 + (k || 0) }); }; pan(0, 0, 1, 1, 2, -0.25 * sin(a), 0); pan(0.16, 0.07, 0.84, 0.42, 2, -0.25 * sin(a) - 0.16, 1); pan(0.16, 0.56, 0.84, 0.92, 2, -0.25 * sin(a) - 0.16, 2); C.ovale(X(0.88), Y(0.88, 0.49), 3.4 * max(0.5, cos(a)), 3.4, 0, 0, { i: 15 });
    };
  });
/*[/ob-porte]*/

/*[ob-chaussures crayon]*/
  dessin("ob-chaussures", 150, 84, 13.25, function (D, C) {
    var F = [0, 1, 0, 0, 1, 0, 1, 1];
    return function (t) {              // des chaussures qui font des claquettes toutes seules
      var x = C.x, b = t * 4.4, i, n = sol(b); C.sol(-66, 66, 2); for (i = 0; i < 2; i++) { var mo = F[tour(n, 8)] === i ? 1 : 0, q = b - n, h = mo ? sin(q * PI) : 0, ta = sin(b * PI * 0.5 + i * PI), X = (i ? 24 : -30) + 9 * sin(t * 0.9 + i) + 5 * h, Y = -13 * h, a = mo ? -0.5 * sin(q * PI) * (n % 2 ? 1 : -1) : 0.07 * ta; x.save(); x.translate(X - 16, Y); x.rotate(a); x.translate(0, -1);
        C.forme([-6, -33, 15, -34, 18, -20, 34, -13, 44, -9, 46, -3, 43, 0, -7, 0, -9, -12], i ? 1 : 0, { i: 1 + i }); C.forme([-7.6, -4, 45, -4, 44, 1.4, 8, 1.4, 7, 5, -8, 5], 3, { a: 1, i: 3 + i, g: C.st === "plein" ? 1 : 0 }); C.forme([15, -34, 20, -36, 24, -18, 18, -19], i ? 0 : 1, { a: 1, i: 5 + i }); for (var j = 0; j < 3; j++) C.trait([15 + j * 4.4, -26 + j * 4.6, 23 + j * 3.6, -28 + j * 5], 2, 1.4, { i: 7 + i * 3 + j, p: 1 }); var la = sin(t * 9 + i) * 2; C.trait([17, -28, 9, -35 + la, 6, -28, 16, -27, 26, -36 - la, 29, -29, 18, -27], 2, 1.3, { i: 14 + i, p: 1 }); x.restore();
        if (F[tour(n - 1, 8)] === i && q < 0.45) for (j = 0; j < 3; j++) C.trait([X + 30 + j * 5, -4 - j * 4, X + 36 + j * 6, -7 - j * 6], 2, 1.3, { i: 20 + j, p: 1 }); }
    };
  }, 10);
/*[/ob-chaussures]*/

/*[ob-mains crayon]*/
  dessin("ob-mains", 130, 120, 13.24, function (D, C) {
    var main = function (x, c, i) {    // une main ouverte, de profil : la paume vers la droite
      C.forme([-9, 34, -12, 12, -13, -4, -11, -22, -6, -23, -5, -38, 0, -41, 4, -38, 4, -24, 6, -4, 9, 10, 6, 34], c, { i: i }); C.trait([-5, -23, -3.6, -8], 3, 0.7, { i: i + 1, p: 1 }); C.trait([0, -25, 0.6, -7], 3, 0.7, { i: i + 2, p: 1 }); C.forme([5, 12, 14, 2, 16, -9, 12, -12, 8, -6, 3, 1], c, { i: i + 3, s: -0.1, g: 0 }); C.forme([-14, 30, 12, 30, 14, 46, -16, 46], 2, { a: 1, i: i + 4 });
    };
    return function (t) {              // elles applaudissent
      var x = C.x, b = tour(t * 2.7, 1), sa = sin(t * 0.7) > -0.55, o = sa ? pow(abs(cos(b * PI)), 0.7) : 0.75 + 0.1 * sin(t * 2), ch = sa ? Math.exp(-abs(b - 0.5) * 16) : 0, i, h = 3 * sin(t * 5.4); for (i = -1; i < 2; i += 2) { x.save(); x.translate(i * (11 + 30 * o), -58 + h * i * 0.4); x.scale(-i, 1); x.rotate(-0.24 - 0.5 * o); main(x, i < 0 ? 0 : 1, 1 + i * 7 + 7); x.restore(); }
      if (ch > 0.2) for (i = 0; i < 7; i++) { var A = -PI / 2 + (i - 3) * 0.4; C.trait([cos(A) * 38, -72 + sin(A) * 34, cos(A) * (38 + 12 * ch), -72 + sin(A) * (34 + 12 * ch)], 2, 1.7, { i: 30 + i, p: 1 }); }
    };
  }, 6);
/*[/ob-mains]*/

/*[ob-cage crayon]*/
  dessin("ob-cage", 116, 150, 13.5, function (D, C) {
    return function (t) {              // l'oiseau saute dans sa cage, la porte bat, il sort, il revient
      var x = C.x, q = tour(t / 9, 1), a = 0.07 * sin(t * 1.5), i, pe = q < 0.45 || q > 0.9 ? 0 : sin((q - 0.45) / 0.45 * PI), po = borne((q - 0.36) / 0.06, 0, 1) * (1 - borne((q - 0.93) / 0.05, 0, 1)), X = pe * 47 * cos((q - 0.45) * 9), Y = -46 - pe * (30 + 26 * sin(q * 15)) - (pe ? 0 : 7 * abs(sin(t * 4)) * (sin(t * 0.9) > 0 ? 1 : 0)), v = pe > 0.02, b = sin(t * 19);
      var oiseau = function () { var s = v ? (cos((q - 0.45) * 9 + PI / 2) > 0 ? 1 : -1) : sin(t * 0.9) > 0 ? 1 : -1; x.save(); x.translate(X, Y); x.scale(s, 1); C.forme([-10, 2, -18, 6, -19, 1, -10, -5, 0, -9, 6, -14, 12, -13, 14, -8, 10, 0, 3, 6, -5, 6], 2, { i: 30 }); C.forme([13, -12, 19, -9, 13, -7], 0, { a: 1, i: 31 }); C.rond(9.5, -10, 1.3, 3, { g: 0, i: 32 }); if (v) C.forme([-5, -4, -9, -10 - 13 * b, -3, -13 - 14 * b, 4, -4], 1, { i: 33 }); else { C.forme([-9, -2, -2, -6, 3, -3, -3, 2, -11, 3], 1, { i: 33, g: 0 }); C.trait([-1, 6, -1, 10], 0, 1, { i: 34 }); C.trait([2, 6, 2, 10], 0, 1, { i: 35 }); } x.restore(); };
      x.save(); x.translate(0, -143); x.rotate(a); x.translate(0, 143); C.trait([0, -150, 0, -134], 0, 1.4, { i: 1 }); C.anneau(0, -131, 4, 4, 0, 0, 1.8, { i: 2 }); C.trait([-20, -36, 20, -36], 1, 2.2, { i: 3 }); C.trait([-20, -36, -12, -118], 1, 0.7, { i: 4, p: 1 }); C.trait([20, -36, 12, -118], 1, 0.7, { i: 5, p: 1 }); if (!v) oiseau();
      for (i = -3; i < 4; i++) { if (po > 0.3 && (i === 0 || i === 1)) { C.trait([i * 11, -90, i * 10.4, -104, i * 7, -118, i * 2, -127], 0, 1.5, { i: 10 + i }); C.trait([i * 11, -14, i * 11, -24], 0, 1.5, { i: 20 + i }); continue; } C.trait([i * 11.4, -13, i * 11.4, -84, i * 10, -104, i * 6, -119, 0, -127], 0, 1.5, { i: 10 + i }); } C.anneau(0, -84, 34.5, 4, 0, 0, 1.3, { i: 24 }, 0, PI); if (po) { x.save(); x.translate(-6, 0); x.transform(1 - 0.5 * po, -0.16 * po, 0, 1, 0, 0); for (i = 0; i < 3; i++) C.trait([-i * 9 * po, -24, -i * 9 * po, -86], 1, 1.3, { i: 25 + i }); C.trait([0, -24, -18 * po, -24], 1, 1.3, { i: 28 }); C.trait([0, -86, -18 * po, -86], 1, 1.3, { i: 29 }); x.restore(); } C.forme([-38, -14, 38, -14, 34, -3, -34, -3], 1, { a: 1, i: 36 }); x.restore(); if (v) oiseau();
    };
  }, 5);
/*[/ob-cage]*/

/*[ob-chapiteau crayon]*/
  dessin("ob-chapiteau", 190, 150, 13.3, function (D, C) {
    return function (t) {              // un chapiteau : ses fanions, ses ampoules, son entrée qui bat
      var x = C.x, n = 10, i, j, v = sin(t * 2.2) * 2, T = function (u) { return [u * 74, -62 + 3 * sin(t * 1.6 + u * 3) * (1 - abs(u))]; }, dr = function (X, Y, c, k, i) { var L = [X, Y], m = [], j; for (j = 1; j < 6; j++) { L.push(X + j * 4.4 * k, Y + sin(t * 5 - j * 0.9) * 1.1 * j * 0.6 + j * 0.5); m.unshift(X + j * 4.4 * k, Y + 9 - j * 1 + sin(t * 5 - j * 0.9) * 1.1 * j * 0.6); } C.forme(L.concat(m, [X, Y + 9]), c, { a: 1, i: i }); }; C.sol(-92, 92, 1.5); C.membre([[-82, -46], [-94, 0]], [1, 1], 1, { i: 1 }); C.membre([[82, -46], [94, 0]], [1, 1], 1, { i: 2 });
      for (i = 0; i < n; i++) { var a = T(i / n * 2 - 1), b = T((i + 1) / n * 2 - 1); C.forme([a[0], -58, b[0], -58, b[0] * 1.04, 0, a[0] * 1.04, 0], i % 2 ? 1 : 0, { a: 1, i: 3 + i, g: 0 }); } C.forme([-17, 0, -15, -36, 0, -45, 15, -36, 17, 0], 3, { a: 1, i: 14, g: 0 }); var o = 5 + 4 * sin(t * 1.4); C.forme([-16, -37, 0, -46, -3 - o * 0.4, -24, -11 - o * 0.5, 0, -19, 0], 2, { i: 15 }); C.forme([16, -37, 0, -46, 3 + o * 0.4, -24, 11 + o * 0.5, 0, 19, 0], 2, { i: 16 });
      for (i = 0; i < n; i++) { a = T(i / n * 2 - 1); b = T((i + 1) / n * 2 - 1); var u = i / n * 2 - 1, w = (i + 1) / n * 2 - 1, p = [u * 7, -120], r = [w * 7, -120], c = function (A, B, s) { return [mele(A[0], B[0], 0.55) * 0.9, mele(A[1], B[1], 0.55) + 9]; }, m0 = c(a, p), m1 = c(b, r); C.forme([p[0], p[1], r[0], r[1], m1[0], m1[1], b[0], b[1], (a[0] + b[0]) / 2, a[1] + 8, a[0], a[1], m0[0], m0[1]], i % 2 ? 0 : 1, { a: 1, i: 20 + i, g: C.st === "plein" ? 1 : 0 }); }
      C.membre([[0, -118], [0, -140]], [2.4, 2], 2, { i: 31 }); dr(1, -141, 2, 1, 32); dr(-74, -84, 2, -0.7, 33); C.trait([-74, -62, -74, -85], 2, 1.4, { i: 34 }); dr(74, -84, 2, 0.7, 35); C.trait([74, -62, 74, -85], 2, 1.4, { i: 36 }); for (i = 0; i <= n; i++) { a = T(i / n * 2 - 1); C.rond(a[0], a[1] - 1, 2.5, tour(i + sol(t * 4), 3) ? 0 : 2, { i: 40 + i }); }
    };
  });
/*[/ob-chapiteau]*/

/*[ob-megaphone crayon]*/
  dessin("ob-megaphone", 160, 112, 13.2, function (D, C) {
    return function (t) {
      var x = C.x, b = tour(t * 1.5, 1), k = Math.exp(-b * 4), i; x.save(); x.translate(-30, -48); x.rotate(-0.22 + 0.05 * sin(t * 1.3) - 0.07 * k); x.scale(1 + 0.05 * k, 1 - 0.03 * k); C.forme([-4, 10, 8, 10, 12, 34, 4, 38, -2, 34], 2, { i: 1 }); C.forme([-30, -11, -16, -13, -16, 13, -30, 11, -34, 0], 2, { i: 2 }); C.forme([-16, -13, 42, -33, 42, 33, -16, 13], 0, { a: 1, i: 3 }); C.forme([-8, -15.8, 2, -19.2, 2, 19.2, -8, 15.8], 1, { a: 1, i: 4, g: 0 }); C.ovale(42, 0, 8, 34, 0, 1, { i: 5 }); C.ovale(43, 0, 4.4, 24, 0, 3, { i: 6, g: 0 }); C.ovale(44, 0, 3, 7, 0, 2, { i: 7, g: 0 }); x.rotate(0.02); for (i = 0; i < 3; i++) { var q = tour(t * 1.5 + i / 3, 1); x.save(); x.globalAlpha *= sin(q * PI); var r = 26 + q * 42; C.anneau(36, 0, r, r * 0.92, 0, 2, 3 - q * 1.4, { i: 10 + i, p: 1 }, -0.62, 0.62); x.restore(); } x.restore();
    };
  }, 6);
/*[/ob-megaphone]*/

/*[ob-accordeon crayon]*/
  dessin("ob-accordeon", 170, 104, 13.5, function (D, C) {
    return function (t) {              // il respire
      var x = C.x, n = borne(rond(9 * D.n), 3, 20), o = 0.62 + 0.38 * sin(t * 1.7), a = 0.2 * sin(t * 1.7 + 0.7), L = 74 * o + 22, i, h = 26, at = function (q) { var X = (q - 0.5) * L, Y = -46 + 22 * a * (4 * (q - 0.5) * (q - 0.5) - 0.4) * 2, g = a * (q - 0.5) * 2.6; return [X, Y, g]; }, hb = function (q, k) { var p = at(q); return [p[0] - sin(-p[2]) * 0 + sin(p[2]) * -k * 1, p[1] + cos(p[2]) * k]; };
      for (i = 0; i < n * 2; i++) { var u = i / (2 * n), w = (i + 1) / (2 * n), e = i % 2 ? 24 : 29, f = i % 2 ? 29 : 24, A = hb(u, -e), B = hb(w, -f), E = hb(w, f), F = hb(u, e); C.forme(A.concat(B, E, F), i % 2 ? 2 : 1, { a: 1, s: i % 2 ? 0 : -0.1, i: 1 + i, g: 0 }); }
      for (i = 0; i < 2; i++) { var p = at(i), s = i ? 1 : -1; x.save(); x.translate(p[0], p[1]); x.rotate(p[2]); x.scale(s, 1); C.forme([-1, -34, 20, -30, 25, -22, 25, 24, 20, 31, -1, 34], 0, { i: 50 + i }); if (i) for (var j = 0; j < 7; j++) { var ap = tour(sol(t * 5) * 3, 7) === j ? 2 : 0; C.forme([20 - ap, -23 + j * 7, 30 - ap, -23 + j * 7, 30 - ap, -17.6 + j * 7, 20 - ap, -17.6 + j * 7], ap ? 2 : 1, { a: 1, i: 53 + j }); } else for (j = 0; j < 12; j++) C.rond(9 + (j % 3) * 5.4, -18 + sol(j / 3) * 9 + (j % 3) * 2, 1.9, tour(sol(t * 5) * 5, 12) === j ? 2 : 3, { g: 0, i: 53 + j }); C.trait([4, -28, 4, 28], 2, 1.2, { i: 66, p: 1 }); x.restore(); }
    };
  }, 2);
/*[/ob-accordeon]*/

/*[ob-billet crayon]*/
  dessin("ob-billet", 160, 104, 14.5, function (D, C) {
    var de = []; for (var i = 0; i <= 10; i++) de.push(i % 2 ? 3 : -1.5);
    return function (t) {              // un billet qu'on déchire, et le suivant arrive
      var x = C.x, q = tour(t / 4.4, 1), de0 = borne((q - 0.34) / 0.14, 0, 1), to = borne((q - 0.5) / 0.3, 0, 1), ar = doux(q / 0.16), j, no = (D.mot || "ADMIS").slice(0, 14), cot = function (s) { var L = [], j; for (j = 0; j <= 10; j++) L.push(de[j] + 22, -26 + j * 5.2); return L; };
      x.save(); x.translate(0, -48); x.translate(0, (1 - ar) * 110 * (q < 0.2 ? 1 : 0)); x.rotate(-0.1 + 0.05 * sin(t * 1.2)); var g = cot();
      x.save(); x.rotate(-0.06 * de0); var P = [-66, -26].concat(g, [-66, 26]); for (j = 4; j > -5; j -= 2) P.push(-66, j * 5.5 + 2.6, -61.5, j * 5.5, -66, j * 5.5 - 2.6); C.forme(P, 0, { a: 1, i: 1 }); C.trait([-56, -19, 14, -19, 14, 19, -56, 19], 1, 1.1, { a: 1, f: 1, i: 2, p: 1 }); x.fillStyle = C.teinte(1); x.textAlign = "center"; x.textBaseline = "middle"; x.font = "700 " + min(19, 108 / max(4, no.length)) + "px " + (D.police || "Georgia,serif"); x.fillText(no, -21, 0.5); x.restore();
      x.save(); x.translate(to * 26 + 1.5 * de0, to * to * 120); x.rotate(0.16 * de0 + to * 2.4); P = g.concat([66, 26]); for (j = 4; j > -5; j -= 2) P.push(66, j * 5.5 + 2.6, 61.5, j * 5.5, 66, j * 5.5 - 2.6); P.push(66, -26); if (q < 0.86) { C.forme(P, 2, { a: 1, i: 5, g: de0 ? 1 : 0 }); for (j = 0; j < 9; j++) C.trait([34 + j * 2.6, -14, 34 + j * 2.6, 14], 3, j % 3 ? 0.8 : 1.6, { a: 1, i: 6 + j, p: 1 }); } x.restore(); if (!de0) for (j = 0; j < 7; j++) C.rond(21.5, -22 + j * 7.4, 0.9, 3, { g: 0, i: 20 + j }); x.restore();
    };
  }, 2);
/*[/ob-billet]*/

/*[ob-roulotte crayon]*/
  dessin("ob-roulotte", 180, 130, 13.2, function (D, C) {
    return function (t) {              // la route : une roulotte cahote et fume
      var x = C.x, r = t * 2.6, bo = abs(sin(t * 5.2)) * 1.8, a = 0.018 * sin(t * 5.2 + 0.8), i, j, v = 26; for (i = 0; i < 7; i++) { var X = 90 - tour(t * v * 1.0 + i * 27, 189); C.trait([X, 3 + (i % 3) * 1.6, X + 9 + (i % 2) * 7, 3.4 + (i % 3) * 1.6], 2, 1.3, { i: 1 + i, p: 1 }); } C.sol(-88, 88, 0.5);
      for (i = 0; i < 5; i++) { var q = tour(t * 0.45 + i / 5, 1); x.save(); x.globalAlpha *= 0.85 * (1 - q) * min(1, q * 6); C.rond(28 - q * 62, -110 - q * 15 + 3 * sin(i * 3 + t), 3 + q * 8, 0, { g: 0, i: 10 + i }); x.restore(); }
      x.save(); x.translate(0, -bo); x.rotate(a); C.forme([24, -104, 33, -104, 32, -86, 25, -86], 2, { a: 1, i: 15 }); C.trait([62, -24, 84, -20], 1, 2.6, { i: 16 }); C.forme([-56, -76, 58, -76, 53, -22, -51, -22], 0, { a: 1, i: 17 }); C.forme([-66, -75, -50, -87, -24, -95, 4, -97, 30, -94, 54, -86, 68, -75], 1, { i: 18 }); C.trait([-54, -66, 56, -66], 2, 1.6, { i: 19, p: 1 }); for (i = 0; i < 9; i++) C.forme([-56 + i * 12.8, -75, -43.2 + i * 12.8, -75, -49.6 + i * 12.8, -67], i % 2 ? 1 : 2, { a: 1, g: 0, i: 20 + i });
      C.forme([-38, -60, -16, -60, -16, -38, -38, -38], 3, { a: 1, i: 30, g: 0 }); var ri = 3 * sin(t * 2); C.forme([-38, -60, -28, -60, -31 + ri * 0.4, -48, -38, -40], 2, { i: 31, g: 0 }); C.forme([-16, -60, -26, -60, -23 + ri * 0.4, -48, -16, -40], 2, { i: 32, g: 0 }); C.trait([-38, -60, -16, -60, -16, -38, -38, -38], 1, 1.8, { a: 1, f: 1, i: 30, p: 1 }); C.forme([10, -61, 32, -61, 32, -23, 10, -23], 1, { a: 1, i: 33, g: 0 }); C.rond(28, -42, 1.7, 0, { g: 0, i: 34 }); C.ovale(21, -51, 5, 5, 0, 3, { g: 0, i: 35 }); x.restore();
      for (j = 0; j < 2; j++) { var W = j ? 36 : -34; x.save(); x.translate(W, -15 - bo * 0.25); x.rotate(r); C.rond(0, 0, 15, 2, { i: 40 + j }); C.rond(0, 0, 11, 3, { g: 0, i: 42 + j }); for (i = 0; i < 4; i++) { var g = i * PI / 4; C.trait([-cos(g) * 12, -sin(g) * 12, cos(g) * 12, sin(g) * 12], 2, 1.7, { i: 44 + i, p: 1 }); } C.rond(0, 0, 3.4, 0, { g: 0, i: 50 + j }); x.restore(); }
    };
  }, 10);
/*[/ob-roulotte]*/

/*[ob-masque crayon]*/
  dessin("ob-masque", 124, 136, 13.6, function (D, C) {
    return function (t) {              // il rit, il pleure
      var x = C.x, m = borne(sin(t * 0.9) * 3.2, -1, 1), a = 0.1 * sin(t * 1.3), i, cl = tour(t, 3.1) < 0.14 ? 0.2 : 1, u = function (X, h, e) { return Y0 + h - m * e; }, Y0 = -62; x.save(); x.translate(0, -62); x.rotate(a * (0.4 + 0.6 * abs(m))); x.translate(0, 62 + 2 * sin(t * 2.6)); for (i = -1; i < 2; i += 2) { var L = [i * 43, -92], j; for (j = 1; j < 9; j++) L.push(i * (43 + j * 2.4 + sin(t * 2 + j * 0.8) * 1.6 * j * 0.4), -92 + j * 9); C.trait(L, 2, 3.4, { i: 1 + i }); }
      C.forme([-46, -104, -24, -110, 0, -106, 24, -110, 46, -104, 48, -72, 40, -38, 20, -14, 0, -6, -20, -14, -40, -38, -48, -72], m > 0 ? 0 : 1, { i: 4, s: 0 }); var co = m > 0 ? 1 : 0;
      for (i = -1; i < 2; i += 2) { C.forme([i * 34, -76 + 5 * m, i * 24, -82 - 4 * m * cl, i * 12, -75 - 4 * m, i * 13, -70 - 5 * m * 0.4, i * 23, -72 + 4 * (1 - cl) - 6 * max(0, m), i * 32, -71 + 4 * m], 3, { i: 6 + i, g: 0 }); C.trait([i * 36, -92 + 4 * m, i * 24, -97 - 2 * m, i * 10, -91 - 6 * m * 0.6], co, 2.6, { i: 9 + i, p: 1 }); C.rond(i * 30, -52, 6.4, 2, { i: 12 + i, g: 0 }); } C.trait([-2, -74, -6, -55, 2, -53], co, 1.8, { i: 15, p: 1 });
      var o = 5 + 2 * abs(sin(t * 6)) * abs(m); C.forme([-25, -36 - 8 * m, -12, -32 + 3 * m, 0, -31 + 5 * m, 12, -32 + 3 * m, 25, -36 - 8 * m, 14, -28 + o * 0.6 + 4 * m, 0, -27 + o + 5 * m, -14, -28 + o * 0.6 + 4 * m], 3, { i: 16, g: 0 }); if (m < -0.3) { var q = tour(t * 0.8, 1); C.forme([32, -68 + q * 40, 35.5, -60 + q * 40, 32, -56 + q * 40, 28.5, -60 + q * 40], 2, { i: 20 }); } x.restore();
    };
  }, 4);
/*[/ob-masque]*/

/*[ob-cerfvolant crayon]*/
  dessin("ob-cerfvolant", 150, 178, 13.2, function (D, C) {
    var ou = function (t) { return [22 + 26 * sin(t * 0.8) + 8 * sin(t * 1.9), -112 + 15 * sin(t * 1.1 + 1)]; };
    return function (t) {              // il tire sur sa ficelle, sa queue suit
      var x = C.x, p = ou(t), v = ou(t + 0.1), a = 0.5 + borne((v[0] - p[0]) * 0.12, -0.5, 0.5) + 0.06 * sin(t * 7), i, L = [], c = cos(a), s = sin(a), P = function (X, Y) { return [p[0] + X * c - Y * s, p[1] + X * s + Y * c]; }, h = P(0, -31), b = P(0, 40), g = P(-22, -6), d = P(22, -6), o = P(0, -6); C.trait([-66, 0, -44, -22 + 6 * sin(t), -6, -54 + 5 * sin(t * 1.3), o[0], o[1]], 2, 0.9, { i: 1, p: 1 }); L = [b[0], b[1]]; var X = b[0], Y = b[1], q = a + PI / 2, N = []; for (i = 1; i < 15; i++) { q = mele(q, 2.0, 0.16) + 0.34 * sin(t * 5 - i * 0.75) * 0.5; X += cos(q) * 5.6; Y += sin(q) * 5.6; L.push(X, Y); if (i % 4 === 0) N.push([X, Y, q]); } C.trait(L, 1, 1.4, { i: 2 });
      N.forEach(function (n, i) { var u = cos(n[2] + PI / 2) * 7, w = sin(n[2] + PI / 2) * 7; C.forme([n[0], n[1], n[0] + u + w * 0.5, n[1] + w - u * 0.5, n[0] + u - w * 0.5, n[1] + w + u * 0.5], 2, { a: 1, i: 5 + i }); C.forme([n[0], n[1], n[0] - u + w * 0.5, n[1] - w - u * 0.5, n[0] - u - w * 0.5, n[1] - w + u * 0.5], 2, { a: 1, i: 8 + i, s: -0.2 }); }); var f = function (A, B, E, c, s, i) { C.forme([A[0], A[1], B[0], B[1], E[0], E[1]], c, { a: 1, s: s, g: 0, i: i, j: -0.15 }); }; f(h, g, o, 0, 0, 12); f(h, o, d, 1, 0, 13); f(g, b, o, 1, -0.15, 14); f(o, b, d, 0, -0.15, 15); C.rond(-67, 0, 3, 1, { i: 16 });
    };
  }, 8);
/*[/ob-cerfvolant]*/
})(MepDecors.scenes, MepDecors.outils);
