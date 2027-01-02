/* Origami Atelier : les décors qui bougent, un par un (le moteur est anime-decor.js, qui dit ce que D donne à chacun). Un décor reçoit D, prépare ce qui ne
   change pas, et rend la fonction qui dessine une image au temps t (en secondes). Tout ce qui peut se calculer depuis t l'est : la même image revient
   au même moment, l'appli peut en montrer une, immobile. S.nom.t0 : le moment où il commence, quand tous ne se valent pas.
   Chaque décor est entre deux marques, avec les outils dont il a besoin : mep.py ne met dans une page que ceux qu'elle montre. */
(function (S, O) {
  "use strict";
  var TAU = O.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor, rond = Math.round, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  var borne = O.borne, mele = O.mele, doux = O.doux, bruit = O.bruit;
  var tour = function (v, a, b) { var l = b - a; return a + ((v - a) % l + l) % l; };      // v qui sort d'un côté revient de l'autre
  var cloche = function (d, r) { return d < r && d > -r ? (d = d / r, (1 - d * d) * (1 - d * d)) : 0; };      // 1 au centre, 0 à la distance r

/* ========== ciel et lumière ========== */

/*[etoiles]*/
  S.etoiles = function (D) {
    var x = D.x, N = D.combien(0.00034, 40, 900), L = [], i, q;
    for (i = 0; i < N; i++) { q = Math.pow(D.r(), 2.3); L.push({ u: D.r(), v: D.r(), p: 0.12 + 0.88 * q, f: D.r() * TAU, s: 0.5 + D.r() * 2.2, c: D.r() < 0.2 ? 1 : 0 }); }
    var eclat = function (c) { return D.feuille("eclat" + c, 96, 96, function (x) { x.translate(48, 48); x.fillStyle = D.teinte(c); x.beginPath(); for (var j = 0; j < 8; j++) { var r = j % 2 ? 2.2 : j % 4 ? 30 : 47; x.lineTo(cos(j * PI / 4) * r, sin(j * PI / 4) * r); } x.fill(); x.globalAlpha = 0.5; x.drawImage(D.lueur(c), -24, -24, 48, 48); }); };
    return function (t) {
      var w = D.w, h = D.h, m = D.m, gx = -m.p * m.k * (m.x / w - 0.5) * 60, gy = -m.p * m.k * (m.y / h - 0.5) * 40, vx = cos(D.a) * 7, vy = sin(D.a) * 7, i, e, X, Y, r, a, f;
      for (i = 0; i < N; i++) {
        e = L[i]; X = tour(e.u * w + (vx * t + gx) * e.p, -12, w + 12); Y = tour(e.v * h + (vy * t + gy) * e.p, -12, h + 12);
        a = 0.5 + 0.5 * sin(t * e.s + e.f); a = (0.25 + 0.75 * a * a) * (0.3 + 0.7 * e.p); r = (0.45 + 1.7 * e.p * e.p) * D.k;
        if (m.p > 0.01) a = min(1, a + cloche(hyp(X - m.x, Y - m.y), 150) * m.p * 0.7);
        x.globalAlpha = a; x.fillStyle = D.c[e.c];
        if (r < 1) x.fillRect(X - r, Y - r, r * 2, r * 2); else { x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }
        if (e.p > 0.72) { f = r * (5 + 9 * a); x.globalAlpha = a * 0.9; x.drawImage(eclat(e.c), X - f, Y - f, f * 2, f * 2); }
      }
      for (i = 0; i < 2; i++) {       // une étoile filante de temps en temps
        var P = 6.5 + i * 2.3, n = sol(t / P), q = (t / P - n) * P / 0.9; if (q > 1 || D.j(n * 5 + i) < -0.35) continue;
        var ang = 0.35 + 0.5 * abs(D.j(n * 5 + 1 + i)), sens = D.j(n * 5 + 2 + i) > 0 ? 1 : -1, l = 230 * D.k, X0 = w * (0.5 + 0.42 * D.j(n * 5 + 3 + i)) - sens * l, Y0 = h * (0.25 + 0.22 * D.j(n * 5 + 4 + i)), d = q * l * 2.4, ux = cos(ang) * sens, uy = sin(ang), g;
        X = X0 + ux * d; Y = Y0 + uy * d; a = sin(q * PI); g = x.createLinearGradient(X, Y, X - ux * l * a, Y - uy * l * a); g.addColorStop(0, D.teinte(0, a)); g.addColorStop(1, D.teinte(0, 0));
        x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 1.8 * D.k; x.beginPath(); x.moveTo(X, Y); x.lineTo(X - ux * l * a, Y - uy * l * a); x.stroke();
      }
    };
  };
/*[/etoiles]*/

/*[constellation]*/
  S.constellation = function (D) {
    var x = D.x, N = D.combien(0.00009, 16, 130), L = [], i;
    for (i = 0; i < N; i++) L.push({ u: (i + 0.5) / N, v: D.r(), a: D.r() * 90, b: D.r() * 90, r: 0.7 + D.r() * 1.5, c: D.r() < 0.25 ? 1 : 0, X: 0, Y: 0 });
    L.sort(function (a, b) { return a.v - b.v; }); L.forEach(function (e, j) { e.u = tour(e.u + j * 0.618, 0, 1); });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, R = 165 * D.k * Math.sqrt(1.4), i, j, e, f, d, a, X, Y, dx, dy;
      for (i = 0; i < N; i++) {
        e = L[i]; X = e.u * w + bruit(e.a, t * 0.07) * 190; Y = e.v * h + bruit(e.b, 7, t * 0.07) * 150;
        if (m.p > 0.01) { dx = m.x - X; dy = m.y - Y; a = cloche(hyp(dx, dy), 230) * 0.28 * m.p * m.k; X += dx * a; Y += dy * a; } e.X = X; e.Y = Y;
      }
      x.lineWidth = 1 * D.e; x.strokeStyle = D.c[2];
      for (i = 0; i < N; i++) for (j = i + 1; j < N; j++) { e = L[i]; f = L[j]; dx = e.X - f.X; if (dx > R || dx < -R) continue; dy = e.Y - f.Y; d = dx * dx + dy * dy; if (d > R * R) continue; a = 1 - Math.sqrt(d) / R; x.globalAlpha = a * a * 0.9; x.beginPath(); x.moveTo(e.X, e.Y); x.lineTo(f.X, f.Y); x.stroke(); }
      if (m.p > 0.01 && m.k) for (x.strokeStyle = D.c[1], i = 0; i < N; i++) { e = L[i]; d = hyp(e.X - m.x, e.Y - m.y); if (d > R * 1.5) continue; x.globalAlpha = (1 - d / R / 1.5) * m.p; x.beginPath(); x.moveTo(e.X, e.Y); x.lineTo(m.x, m.y); x.stroke(); }
      for (i = 0; i < N; i++) { e = L[i]; x.globalAlpha = 0.55 + 0.45 * sin(t * 1.3 + e.a); x.fillStyle = D.c[e.c]; x.beginPath(); x.arc(e.X, e.Y, e.r * 1.5 * D.k * D.e, 0, TAU); x.fill(); }
    };
  };
/*[/constellation]*/

/*[poussiere]*/
  S.poussiere = function (D) {
    var x = D.x, N = D.combien(0.00026, 40, 420), L = [], i;
    for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), p: Math.pow(D.r(), 3), a: D.r() * 99, b: D.r() * 99, s: 0.4 + D.r(), f: D.r() * TAU });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, R = hyp(w, h) * 1.15, sx = w * 0.5 - cos(D.a) * w * 0.66, sy = -h * 0.16, but = Math.atan2(h * 0.75 - sy, w * 0.5 + cos(D.a) * w * 0.12 - sx), vers = Math.atan2(m.y - sy, m.x - sx), A = but + bruit(t * 0.1, 3) * 0.08 + borne(vers - but, -0.6, 0.6) * m.p * m.k * 0.8, L0 = 0.2 * D.k * (1 + 0.08 * bruit(t * 0.3, 9)), g, j, e, X, Y, d, q, r, a;
      g = x.createRadialGradient(sx, sy, 0, sx, sy, R); g.addColorStop(0, D.teinte(0, 0.3)); g.addColorStop(0.35, D.teinte(0, 0.16)); g.addColorStop(1, D.teinte(0, 0)); x.fillStyle = g;
      for (j = 0; j < 9; j++) { q = L0 * (1.15 - j * 0.11); x.globalAlpha = 0.28; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + cos(A - q) * R, sy + sin(A - q) * R); x.lineTo(sx + cos(A + q) * R, sy + sin(A + q) * R); x.fill(); }
      for (j = 0; j < N; j++) {
        e = L[j]; X = tour(e.u * w + bruit(e.a, t * 0.06) * 120 + t * 5 * e.s, -20, w + 20); Y = tour(e.v * h + bruit(e.b, 5, t * 0.06) * 90 + t * 7 * (e.s - 0.7), -20, h + 20);
        d = abs(tour(Math.atan2(Y - sy, X - sx) - A, -PI, PI)) / L0; q = 1 - doux((d - 0.55) / 0.75); r = (0.7 + e.p * 7) * D.e; a = (0.06 + 0.94 * q) * (0.45 + 0.55 * sin(t * e.s + e.f)) * (1 - e.p * 0.55); if (a < 0.02) continue;
        x.globalAlpha = a; if (r < 1.6) { x.fillStyle = D.c[1]; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); } else x.drawImage(D.lueur(1), X - r * 2, Y - r * 2, r * 4, r * 4);
      }
    };
  };
/*[/poussiere]*/

/*[lucioles]*/
  S.lucioles = function (D) {
    var x = D.x, N = D.combien(0.00004, 8, 70), L = [], i;
    for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), a: D.r() * 99, b: D.r() * 99, s: 0.5 + D.r() * 0.9, f: D.r() * TAU, p: 0.45 + D.r() * 0.9, c: D.r() < 0.35 ? 1 : 0 });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, i, j, e, X, Y, q, r, dx, dy; x.globalCompositeOperation = "lighter";
      var ou = function (e, t) { X = tour(e.u * w + bruit(e.a, t * 0.11) * w * 0.34, -40, w + 40); Y = tour(e.v * h + bruit(e.b, 4, t * 0.11) * h * 0.5, -40, h + 40); if (m.p > 0.01) { dx = m.x - X; dy = m.y - Y; q = cloche(hyp(dx, dy), 320) * 0.55 * m.p * m.k; X += dx * q; Y += dy * q; } };
      for (i = 0; i < N; i++) {
        e = L[i]; var b = max(0, sin(t * e.s + e.f)); b = 0.06 + 0.94 * b * b * b;
        for (j = 5; j > 0; j--) { ou(e, t - j * 0.14); r = 7 * e.p * D.k * (1 - j / 7); x.globalAlpha = b * 0.2; x.drawImage(D.lueur(e.c), X - r, Y - r, r * 2, r * 2); }
        ou(e, t); r = 46 * e.p * D.k * (0.5 + 0.5 * b); x.globalAlpha = b * 0.85; x.drawImage(D.lueur(e.c), X - r, Y - r, r * 2, r * 2); r = 6 * e.p * D.k; x.globalAlpha = b; x.drawImage(D.lueur(2), X - r, Y - r, r * 2, r * 2);
      }
    };
  };
/*[/lucioles]*/

/*[rayons]*/
  S.rayons = function (D) {
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(3, rond(13 * D.n)), R = hyp(w, h) * 1.1, cx = mele(w / 2, m.x, m.p * m.k * 0.5), cy = mele(h / 2, m.y, m.p * m.k * 0.5), i, j, a, r, q, g;
      x.fillStyle = D.teinte(1); x.fillRect(-2, -2, w + 4, h + 4); x.fillStyle = D.teinte(0);
      var bord = function (i, j) { a = D.a + t * 0.12 + i * PI / M; r = R * j / 7; q = (D.j(i * 9 + j) * 0.055 + bruit(i * 1.7, j * 0.45, t * 0.22) * 0.075) * D.tr * min(1, j / 2); return [cx + cos(a + q) * r, cy + sin(a + q) * r]; };
      x.beginPath(); for (i = 0; i < M * 2; i += 2) { x.moveTo(cx, cy); for (j = 1; j < 8; j++) x.lineTo.apply(x, bord(i, j)); for (j = 7; j > 0; j--) x.lineTo.apply(x, bord(i + 1, j)); x.closePath(); } x.fill();
      if (D.op[2]) { q = 44 * D.k * (1 + 0.05 * sin(t * 1.4)); x.fillStyle = D.teinte(2); x.beginPath(); g = []; for (i = 0; i < 22; i++) { r = q * (1 + (i % 2 ? 0.09 : -0.02) * D.tr + 0.03 * D.main(i) * D.tr); g.push(cx + cos(i * TAU / 22 - t * 0.1) * r, cy + sin(i * TAU / 22 - t * 0.1) * r); } D.courbe(x, g, true); x.fill(); }
    };
  };
/*[/rayons]*/

/*[halos]*/
  S.halos = function (D) {
    var x = D.x, N = max(2, rond(7 * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: 0.15 + 0.7 * D.r(), v: 0.15 + 0.7 * D.r(), a: D.r() * 99, b: D.r() * 99, r: 0.55 + 0.6 * D.r(), c: i % 4 });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, G = max(w, h), i, e, X, Y, r, q;
      for (i = 0; i < N; i++) { e = L[i]; q = i % 3 === 0 ? m.p * m.k * 0.7 : 0; X = mele((e.u + bruit(e.a, t * 0.09) * 0.75) * w, m.x, q); Y = mele((e.v + bruit(e.b, 2, t * 0.09) * 0.75) * h, m.y, q); r = G * 0.42 * e.r * D.k * (1 + 0.12 * sin(t * 0.4 + e.a)); x.globalAlpha = 0.72; x.drawImage(D.lueur(e.c), X - r, Y - r, r * 2, r * 2); }
    };
  };
/*[/halos]*/

/*[projecteurs]*/
  S.projecteurs = function (D) {
    var x = D.x, M = max(1, rond(4 * D.n)), L = [], i; for (i = 0; i < M; i++) L.push({ f: D.r() * TAU, s: 0.55 + D.r() * 0.6, c: i % 3, p: D.r() });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, i, j, e, sx, sy = -h * 0.07, bas = h * 0.9, bx, l, q, g, n, k; x.globalCompositeOperation = "lighter";
      for (i = 0; i < M; i++) {
        e = L[i]; sx = w * (i + 0.5) / M + (e.p - 0.5) * w / M * 0.5; bx = w * (0.5 + 0.5 * sin(t * 0.42 * e.s + e.f) * 0.92); k = m.p * m.k * (i % 2 ? 0.55 : 1); bx = mele(bx, m.x + (i - (M - 1) / 2) * 26, min(1, k)); l = max(50, min(w, h * 1.6) * 0.1) * D.k * (0.8 + 0.5 * e.p);
        g = x.createLinearGradient(sx, sy, bx, bas); g.addColorStop(0, D.teinte(e.c, 0.62)); g.addColorStop(0.55, D.teinte(e.c, 0.24)); g.addColorStop(1, D.teinte(e.c, 0.07)); x.fillStyle = g; x.globalAlpha = 0.2;
        for (j = 0; j < 7; j++) { q = 1.12 - j * 0.14; x.beginPath(); x.moveTo(sx - 5 * q, sy); x.lineTo(bx - l * q, bas); x.quadraticCurveTo(bx, bas + l * 0.42 * q, bx + l * q, bas); x.lineTo(sx + 5 * q, sy); x.fill(); }
        x.save(); x.translate(bx, bas); x.scale(1, 0.24); x.globalAlpha = 0.95; n = l * 1.45; x.drawImage(D.lueur(e.c), -n, -n, n * 2, n * 2); x.globalAlpha = 0.35; x.fillStyle = D.c[e.c]; x.beginPath(); x.arc(0, 0, l, 0, TAU); x.fill(); x.restore();
        n = 34 * D.k; x.globalAlpha = 0.9; x.drawImage(D.lueur(e.c), sx - n, sy - n * 0.4, n * 2, n * 2);
      }
    };
  };
/*[/projecteurs]*/

/* ========== cirque ========== */

/*[chapiteau]*/
  S.chapiteau = function (D) {
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(4, rond(12 * D.n)) * 2, R = hyp(w, h) * 0.95, cx = w / 2 + bruit(t * 0.12, 1) * 18 + (m.x - w / 2) * m.p * m.k * 0.12, cy = h * 0.4 + bruit(t * 0.12, 5) * 10 + (m.y - h * 0.4) * m.p * m.k * 0.12, r0 = 24 * D.k, i, j, a, r, q, g, E = 0.8, J = 9;
      var P = function (i, j) { i = i % M; q = j / J; r = r0 + (R - r0) * q * (0.55 + 0.45 * q); a = D.a + (i + 0.5) * TAU / M + (bruit(i * 1.9, q * 2.4, t * 0.3) * 0.085 + D.j(i * 11 + j) * 0.012) * D.tr * min(1, q * 3); return [cx + cos(a) * r, cy + sin(a) * r * E]; };
      var pan = function (i, k0, k1) { var j, A, B; x.beginPath(); for (j = 0; j <= J; j++) { A = P(i, j); B = P(i + 1, j); x.lineTo(mele(A[0], B[0], k0), mele(A[1], B[1], k0)); } for (j = J; j >= 0; j--) { A = P(i, j); B = P(i + 1, j); x.lineTo(mele(A[0], B[0], k1), mele(A[1], B[1], k1)); } x.fill(); };
      for (i = 0; i < M; i++) { x.fillStyle = D.teinte(i % 2); pan(i, -0.01, 1.01); x.fillStyle = "rgba(0,0,0,.13)"; pan(i, 0, 0.34); pan(i, 0, 0.16); x.fillStyle = "rgba(255,255,255,.1)"; pan(i, 0.56, 0.86); }
      for (j = 1; j < 4; j++) {        // la toile pend entre ses coutures : trois étages d'ombre
        x.fillStyle = "rgba(0,0,0,.11)"; x.beginPath();
        for (i = 0; i <= M; i++) { a = P(i, j * 2 + 1); q = P(i - 1 + M, j * 2 + 1); if (!i) x.moveTo(a[0], a[1]); else { g = [(a[0] + q[0]) / 2, (a[1] + q[1]) / 2]; x.quadraticCurveTo(mele(g[0], cx, -0.1), mele(g[1], cy, -0.1), a[0], a[1]); } }
        x.lineTo(w * 3, -h * 2); x.lineTo(w * 3, h * 3); x.lineTo(-w * 2, h * 3); x.lineTo(-w * 2, -h * 2); x.lineTo(w * 3, -h * 2); x.fill("evenodd");
      }
      g = x.createRadialGradient(cx, cy, 0, cx, cy, R * 0.75); g.addColorStop(0, "rgba(255,255,255,.34)"); g.addColorStop(0.18, "rgba(255,255,255,.1)"); g.addColorStop(0.45, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.5)"); x.fillStyle = g; x.fillRect(-2, -2, w + 4, h + 4);
      x.save(); x.translate(cx, cy); x.scale(1, E); x.fillStyle = D.teinte(2); x.beginPath(); x.arc(0, 0, r0 * 1.5, 0, TAU); x.arc(0, 0, r0 * 0.9, 0, TAU, true); x.fill(); x.fillStyle = "rgba(0,0,0,.55)"; x.beginPath(); x.arc(0, 0, r0 * 0.9, 0, TAU); x.fill();
      x.strokeStyle = D.teinte(2); x.lineWidth = 2; for (i = 0; i < 6; i++) { a = i * TAU / 6 + D.a; x.beginPath(); x.moveTo(0, 0); x.lineTo(cos(a) * r0, sin(a) * r0); x.stroke(); } x.restore();
    };
  };
/*[/chapiteau]*/

/*[lambrequin]*/
  S.lambrequin = function (D) {
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(4, rond(w / (74 * D.k))), W = w / M, H = min(h * 0.5, 96 * D.k), bas = cos(D.a) < -0.1, i, j, a, b, A, B, C, g;
      x.save(); if (bas) { x.translate(0, h); x.scale(1, -1); }
      var souffle = function (i) { return (sin(t * 1.5 + i * 0.55) * 5 + bruit(i * 0.35, t * 0.5) * 16) * D.tr + cloche((i * W - m.x) / 1, 190) * 34 * m.p * m.k * (bas ? cloche(h - m.y, h) : cloche(m.y, h)); };
      var vague = function (i) { return (bruit(i * 0.5, 8, t * 0.45) * 7 + D.j(i) * 2) * D.tr; };
      for (i = 0; i < M; i++) {
        A = souffle(i); B = souffle(i + 1); a = i * W + vague(i); b = (i + 1) * W + vague(i + 1); C = (A + B) / 2;
        x.fillStyle = "rgba(0,0,0,.28)"; forme(i, a + 3, b + 3, A + 9, B + 9); x.fill();
        x.fillStyle = D.teinte(i % 2); forme(i, a - 0.5, b + 0.5, A, B); x.fill();
        g = x.createLinearGradient(i * W, 0, (i + 1) * W, 0); g.addColorStop(0, "rgba(0,0,0,.3)"); g.addColorStop(0.3, "rgba(0,0,0,0)"); g.addColorStop(0.62, "rgba(255,255,255,.16)"); g.addColorStop(1, "rgba(0,0,0,.12)"); x.fillStyle = g; x.fill();
        x.strokeStyle = D.teinte(2); x.lineWidth = 4 * D.e; x.beginPath(); x.moveTo(a, H + A); x.bezierCurveTo(a, H + A + W * 0.62, b, H + B + W * 0.62, b, H + B); x.stroke();
      }
      g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(0,0,0,.42)"); g.addColorStop(0.3, "rgba(0,0,0,.06)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, w, H); x.restore();
      function forme(i, a, b, A, B) { x.beginPath(); x.moveTo(i * W - 1, -4); x.lineTo(i * W + W + 1, -4); x.lineTo(b, H + B); x.bezierCurveTo(b, H + B + W * 0.62, a, H + A + W * 0.62, a, H + A); x.closePath(); }
    };
  };
/*[/lambrequin]*/

/*[guirlande]*/
  // des fils tendus d'un bord à l'autre, qui pendent et se balancent : les ampoules et les fanions y sont accrochés
  var Guirlandes = function (D, pas) {
    var M = max(1, rond(borne(D.h / 190, 1, 5) * D.n)), L = [], i;
    for (i = 0; i < M; i++) { var y = (i + 0.3) / M * 0.72, d = (i % 2 ? 1 : -1) * (0.05 + 0.1 * D.r()); L.push({ y0: y + d * 0.5, y1: y - d * 0.5, c: 0.1 + 0.11 * D.r(), f: D.r() * TAU, n: max(3, rond(D.w / (pas * D.k))), h: 0, v: 0 }); }
    return { l: L, va: function (t, dt) { var m = D.m; L.forEach(function (g, i) { var y = D.h * mele(g.y0, g.y1, m.x / D.w) + D.h * g.c * 4 * (m.x / D.w) * (1 - m.x / D.w), pr = cloche(m.y - y, 130) * m.p * m.k; g.v += (-g.h * 9 - g.v * 1.1 + pr * borne(m.vx, -900, 900) * 0.05) * (dt || 0); g.h += g.v * (dt || 0); }); },
      point: function (g, q, t) { var c = D.h * g.c * (1 + 0.05 * sin(t * 0.8 + g.f)), b = (bruit(q * 2.2, g.f, t * 0.32) * 12 + sin(t * 1.1 + g.f + q * 5) * 3) * D.tr + g.h * 4 * sin(q * PI); return [q * (D.w + 40) - 20 + b, D.h * mele(g.y0, g.y1, q) + c * 4 * q * (1 - q) + b * 0.25]; },
      fil: function (x, g, t) { var p = [], j; for (j = 0; j <= 26; j++) p.push.apply(p, this.point(g, j / 26, t)); x.beginPath(); D.courbe(x, p); x.stroke(); } };
  };
/*[/guirlande]*/

/*[ampoules guirlande]*/
  S.ampoules = function (D) {
    var x = D.x, G = Guirlandes(D, 64);
    return function (t, dt) {
      var i, j; G.va(t, dt);
      G.l.forEach(function (g, k) {
        x.globalAlpha = 1; x.strokeStyle = D.teinte(3); x.lineWidth = 1.6 * D.e; G.fil(x, g, t);
        for (j = 1; j < g.n; j++) {
          var q = j / g.n, p = G.point(g, q, t), c = (j + k) % 3, a = 0.5 + 0.5 * sin(t * 2.4 - j * 0.85 + k * 2), pan = D.j(j * 7 + k * 31) > 0.86 && sin(t * 23 + j) * sin(t * 7.1) > 0.1 ? 0.15 : 1, l = 7.5 * D.k, pend = (sin(t * 1.6 + j * 0.9) * 0.1 + g.h * 0.012) * D.tr, r; a = (0.35 + 0.65 * a * a) * pan;
          x.save(); x.translate(p[0], p[1]); x.rotate(pend); x.globalAlpha = 1; x.fillStyle = D.teinte(3); x.fillRect(-l * 0.42, -1, l * 0.84, l * 1.05);
          x.globalCompositeOperation = "lighter"; r = l * 6.5; x.globalAlpha = a * 0.75; x.drawImage(D.lueur(c), -r, l * 1.9 - r, r * 2, r * 2); x.globalCompositeOperation = "source-over";
          x.globalAlpha = 1; x.fillStyle = D.ombre(c, -0.35 + a * 0.35); x.beginPath(); x.moveTo(-l * 0.4, l * 0.9); x.bezierCurveTo(-l * 1.5, l * 2, -l * 0.9, l * 3.3, 0, l * 3.3); x.bezierCurveTo(l * 0.9, l * 3.3, l * 1.5, l * 2, l * 0.4, l * 0.9); x.fill();
          x.globalAlpha = a; r = l * 1.25; x.drawImage(D.feuille("blanc", 64, 64, function (x) { var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.35, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), -r, l * 2.1 - r, r * 2, r * 2); x.restore();
        }
      });
    };
  };
/*[/ampoules]*/

/*[fanions guirlande]*/
  S.fanions = function (D) {
    var x = D.x, G = Guirlandes(D, 50);
    return function (t, dt) {
      G.va(t, dt);
      G.l.forEach(function (g, k) {
        for (var j = 0; j < g.n; j++) {
          var a = G.point(g, (j + 0.08) / g.n, t), b = G.point(g, (j + 0.92) / g.n, t), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l = 52 * D.k, s = (sin(t * 2.3 + j * 0.75 + k * 2) * 0.3 + bruit(j * 0.4, k * 3, t * 0.6) * 0.9) * D.tr + g.h * 0.05, T = [c[0] + sin(s) * l, c[1] + cos(s * 0.9) * l], M = [mele(a[0], b[0], 0.5) + sin(s) * l * 0.1, c[1]], q = [(c[0] + T[0]) / 2 + sin(s * 1.9) * 9 * D.k, (c[1] + T[1]) / 2], n = (j + k * 2) % 4;
          x.fillStyle = D.teinte(n); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.quadraticCurveTo(mele(b[0], q[0], 0.5), mele(b[1], q[1], 0.5), T[0], T[1]); x.quadraticCurveTo(mele(a[0], q[0], 0.5), mele(a[1], q[1], 0.5), a[0], a[1]); x.fill();
          x.fillStyle = s > 0 ? "rgba(0,0,0,.2)" : "rgba(255,255,255,.16)"; x.beginPath(); x.moveTo(M[0], M[1]); x.lineTo(b[0], b[1]); x.quadraticCurveTo(mele(b[0], q[0], 0.5), mele(b[1], q[1], 0.5), T[0], T[1]); x.fill();
        }
        x.strokeStyle = D.teinte(3); x.lineWidth = 2 * D.e; G.fil(x, g, t);
      });
    };
  };
/*[/fanions]*/

/*[jonglage]*/
  S.jonglage = function (D) {
    var x = D.x, BALLES = [3, 5, 4, 7, 3, 6];
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(1, rond(w / max(230, h * 0.78))), i, j, s;
      for (i = 0; i < M; i++) {
        var n = borne(rond(BALLES[i % 6] * D.n), 2, 9), cx = w * (i + 0.5) / M, pr = cloche(m.x - cx, w / M) * m.p * m.k, H = h * (0.56 + 0.1 * D.j(i + 3)) * (1 + 0.18 * pr), A = min(w / M * 0.26, H * 0.24), r = max(4, min(h * 0.03, 15)) * D.k, d = n > 4 ? 1.55 : 1.3, bt = 0.4 + 0.035 * (n - 3), y0 = h * 0.5 + H * 0.5 - r; cx += (m.x - cx) * pr * 0.35 + bruit(i * 7, t * 0.3) * 14;
        var ou = function (b, t) {     // la place de la balle b : lancée de l'intérieur d'une main, rattrapée par l'extérieur, portée d'un côté à l'autre
          var T = t / bt + i * 3.7 + 50, k = sol((T - b) / n), T0 = b + k * n, q = (T - T0) / (n - d), m0 = abs(T0) % 2 < 1 ? -1 : 1, m1 = n % 2 ? -m0 : m0, a = m0 * A * 0.42, z = m1 * A;
          if (q < 1) return [cx + mele(a, z, q), y0 - 4 * H * q * (1 - q)];
          q = (T - T0 - n + d) / d; return [cx + mele(z, m1 * A * 0.42, doux(q)), y0 + sin(q * PI) * A * 0.34];
        };
        for (j = 0; j < n; j++) {
          var p = ou(j, t), Q = [], bd = [], g, ux, uy, l; for (s = 0; s < 12; s++) Q.push(ou(j, t - s * 0.016));      // la traînée : un ruban qui s'affine
          for (s = 0; s < 12; s++) { var a = Q[max(0, s - 1)], b = Q[min(11, s + 1)]; ux = b[0] - a[0]; uy = b[1] - a[1]; l = hyp(ux, uy) || 1; l = r * 0.94 * (1 - s / 11) / l; bd.push([Q[s][0] - uy * l, Q[s][1] + ux * l]); Q[s] = [Q[s][0] + uy * l, Q[s][1] - ux * l]; }
          g = x.createLinearGradient(p[0], p[1], bd[11][0], bd[11][1] + 0.1); g.addColorStop(0, D.teinte(j % 3, 0.62)); g.addColorStop(1, D.teinte(j % 3, 0)); x.globalAlpha = 1; x.fillStyle = g; x.beginPath(); for (s = 0; s < 12; s++) x.lineTo(bd[s][0], bd[s][1]); for (s = 11; s >= 0; s--) x.lineTo(Q[s][0], Q[s][1]); x.fill(); x.fillStyle = D.c[j % 3];
          x.beginPath(); x.arc(p[0], p[1], r, 0, TAU); x.fill(); x.fillStyle = "rgba(255,255,255,.35)"; x.beginPath(); x.arc(p[0] - r * 0.3, p[1] - r * 0.35, r * 0.33, 0, TAU); x.fill();
        }
      }
    };
  };
/*[/jonglage]*/

/*[confettis]*/
  S.confettis = function (D) {
    var x = D.x, N = D.combien(0.00017, 26, 420), L = [], i;
    for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), s: 42 + D.r() * 80, a: 0.6 + D.r() * 2.2, b: 1.4 + D.r() * 3.4, f: D.r() * TAU, g: D.r() * TAU, k: 0.6 + D.r() * 0.9, c: i % 4, t: D.r() });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, i, e, X, Y, d, f, q, l, vx = sin(-D.a) * 30;
      for (i = 0; i < N; i++) {
        e = L[i]; X = tour(e.u * w + sin(t * e.a + e.f) * 24 + vx * t, -24, w + 24); Y = tour(e.v * (h + 60) + t * e.s, -30, h + 30);
        if (m.p > 0.01) { d = hyp(X - m.x, Y - m.y) + 0.1; f = cloche(d, 170) * 95 * m.p * m.k; X += (X - m.x) / d * f; Y += (Y - m.y) / d * f; }
        q = cos(t * e.b + e.g); l = e.k * D.k; x.save(); x.translate(X, Y); x.rotate(t * e.a * 0.8 + e.f); x.scale(1, abs(q) < 0.06 ? 0.06 : q); x.fillStyle = q < 0 ? D.ombre(e.c, -0.3) : D.teinte(e.c);
        if (e.t < 0.62) x.fillRect(-4 * l, -6.5 * l, 8 * l, 13 * l); else if (e.t < 0.84) { x.beginPath(); x.arc(0, 0, 5 * l, 0, TAU); x.fill(); } else { x.strokeStyle = x.fillStyle; x.lineWidth = 3 * l; x.beginPath(); for (d = 0; d < 9; d++) x.lineTo((d - 4) * 3.4 * l, sin(d * 1.5 + t * 3) * 4 * l); x.stroke(); }
        x.restore();
      }
    };
  };
/*[/confettis]*/

/*[membre]*/
  // un bras, une jambe, une branche : un trait qui passe par des points et change d'épaisseur en route
  var membre = function (x, P, E) {
    for (var i = 0, a, b, l, ux, uy, p, q; i < P.length; i++) {
      p = P[i]; x.moveTo(p[0] + E[i] / 2, p[1]); x.arc(p[0], p[1], E[i] / 2, 0, TAU, true); if (!i) continue;
      q = P[i - 1]; ux = p[0] - q[0]; uy = p[1] - q[1]; l = 2 * (hyp(ux, uy) || 1); a = E[i - 1] / l; b = E[i] / l;
      x.moveTo(q[0] - uy * a, q[1] + ux * a); x.lineTo(p[0] - uy * b, p[1] + ux * b); x.lineTo(p[0] + uy * b, p[1] - ux * b); x.lineTo(q[0] + uy * a, q[1] - ux * a); x.closePath();
    }
  };
/*[/membre]*/

/*[trapezes membre]*/
  S.trapezes = function (D) {
    var x = D.x, M = max(1, rond(borne(D.w / 300, 1, 5) * D.n)), L = [], i;
    for (i = 0; i < M; i++) L.push({ u: (i + 0.5) / M + 0.05 * D.z(), l: 0.44 + 0.2 * D.r(), f: D.r() * TAU, a: 0.28 + 0.34 * D.r(), p: 0.62 + 0.38 * D.r(), q: i % 2 ? 0 : 1 + sol(D.r() * 2), d: 0, v: 0 });
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m, i, e, g, W, lon, th, om, k, vit, bx, by, cx, cy;
      for (i = 0; i < M; i++) {
        e = L[i]; k = D.k * e.p * max(0.6, min(1.25, h / 560)); lon = h * e.l; om = 1.05 * Math.sqrt(520 / lon) * 0.9; g = m.p * m.k * cloche(hyp(w * e.u + sin(e.d) * lon - m.x, lon - m.y), 260); e.v += (-e.d * om * om - e.v * 0.5 + g * borne(m.vx, -1200, 1200) * 0.0045) * (dt || 0); e.d += e.v * (dt || 0);
        th = e.a * sin(t * om + e.f) + e.d; vit = e.a * cos(t * om + e.f) + e.v * 0.6; W = 27 * k; cx = w * e.u; cy = -12; x.save(); x.globalAlpha = 0.45 + 0.55 * e.p * e.p; x.translate(cx, cy); x.rotate(-th);
        x.strokeStyle = D.c[0]; x.lineWidth = 1.5 * D.e * e.p; x.beginPath(); x.moveTo(-W, 0); x.quadraticCurveTo(-W + vit * 16, lon * 0.5, -W, lon); x.moveTo(W, 0); x.quadraticCurveTo(W + vit * 16, lon * 0.5, W, lon); x.stroke();
        x.lineWidth = 5 * k * D.e; x.beginPath(); x.moveTo(-W - 7 * k, lon); x.lineTo(W + 7 * k, lon); x.stroke();
        if (e.q) {                     // quelqu'un s'y suspend, par les mains ou par les genoux ; ses jambes ou ses bras suivent avec retard
          x.globalAlpha = 1; x.translate(0, lon); var l = vit * 0.8, P = function (y, o) { var a = l * y / 150; return [(sin(a) * y * 0.8 + (o || 0) * cos(a)) * k, (y * cos(a * 0.7) - (o || 0) * sin(a)) * k]; }, corps = function (c, L) { x.fillStyle = D.c[c]; x.beginPath(); L.forEach(function (m) { membre(x, m[0], m[1].map(function (v) { return v * k; })); }); x.fill(); };
          if (e.q === 1) {
            corps(1, [[[P(0, -16), P(34, -15), P(66, -10)], [5, 6, 8]], [[P(0, 16), P(34, 15), P(66, 10)], [5, 6, 8]], [[P(122, -5), P(166, -6 - l * 7), P(208, -3 - l * 16)], [14, 9, 4]], [[P(122, 5), P(163, 6 + l * 2), P(203, 5 - l * 3)], [14, 9, 4]], [[P(50, 0), P(51, 0)], [19, 17]], [[P(62, 0), P(70, 0)], [7, 9]]]);
            corps(2, [[[P(70, -7), P(70, 7)], [11, 11]], [[P(72, 0), P(96, 0), P(118, 0)], [22, 15, 20]], [[P(118, -5), P(128, -5)], [13, 13]], [[P(118, 5), P(128, 5)], [13, 13]]]);
          } else {
            corps(1, [[[P(-3, -11), P(22, -17), P(44, -21 - l * 5)], [10, 8, 4]], [[P(-3, 11), P(22, 17), P(44, 21 - l * 5)], [10, 8, 4]], [[P(-3, -11), P(44, -5)], [10, 15]], [[P(-3, 11), P(44, 5)], [10, 15]], [[P(98, -9), P(134, -15), P(168, -13)], [8, 6, 4]], [[P(98, 9), P(134, 15), P(168, 13)], [8, 6, 4]], [[P(117, 0), P(118, 0)], [17, 19]], [[P(96, 0), P(108, 0)], [9, 7]]]);
            corps(2, [[[P(44, -5), P(38, -6)], [15, 13]], [[P(44, 5), P(38, 6)], [15, 13]], [[P(48, 0), P(70, 0), P(94, 0)], [20, 15, 22]], [[P(97, -7), P(97, 7)], [11, 11]]]);
          }
        }
        x.restore();
      }
    };
  };
  S.trapezes.t0 = 15.5;
/*[/trapezes]*/

/*[funambule]*/
  S.funambule = function (D) {
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, H = max(70, min(h * 0.34, w * 0.3)) * D.k, S0 = H * 0.3, DUR = max(14, w / 46), q = tour((t - D.t0) / DUR + 0.36, 0, 2), sens = q < 1 ? 1 : -1, av = (q < 1 ? q : 2 - q) * (w + H * 1.6) - H * 0.8, pas = av / S0, y0 = h * 0.72, T = function (i) { return D.main(i) * 1.15 * D.tr; }, i, j;
      var fo = m.p * m.k * cloche(m.y - y0, 120), va = function (X) { return bruit(X * 0.004, t * 0.25) * 9 + sin(X * 0.05 - t * 9) * fo * 5 * cloche(X - m.x, 260); }, poids = H * 0.13, fil = function (X) { var c = borne(av, 0, w), d = X < c ? X / max(1, c) : (w - X) / max(1, w - c); d = borne(d, 0, 1); return y0 + poids * (av > 0 && av < w ? 1 : 0.3) * (1 - (1 - d) * (1 - d)) * 4 * (c / w) * (1 - c / w) + h * 0.03 * 4 * (X / w) * (1 - X / w) + va(X); };
      x.lineCap = x.lineJoin = "round"; x.strokeStyle = D.teinte(2); x.lineWidth = 2.4 * D.e; var p = []; for (i = 0; i <= 46; i++) p.push(w * i / 46 * 1.04 - w * 0.02 + T(i + 400), fil(w * i / 46) + T(i + 300)); x.beginPath(); D.courbe(x, p); x.stroke();
      // les pieds : l'un tient, l'autre passe devant
      var n = sol(pas), f = pas - n, pose = function (k) { return (k + 0.25) * S0; }, avance = doux(f * 1.15), A = { x: pose(n) }, B = { x: mele(pose(n - 1), pose(n + 1), avance) }; A.y = fil(A.x); B.y = fil(B.x) - sin(borne(f * 1.15, 0, 1) * PI) * H * 0.1; if (n % 2) { var z = A; A = B; B = z; }
      var chute = bruit(t * 0.55, 20) * 0.5 + 0.12 * sin(t * 2.3) + fo * 0.3 * sin(t * 7), hx = mele((A.x + B.x) / 2, av, 0.3), hy = min(fil(hx), (A.y + B.y) / 2) - H * 0.47 + abs(sin(f * PI)) * H * 0.012, px = hx + sin(chute * 0.5) * H * 0.3, py = hy - H * 0.3, tx = px + sin(chute * 0.3) * H * 0.1, ty = py - H * 0.13;
      var ligne = function (P, e, c, g) { x.strokeStyle = D.teinte(c); x.lineWidth = e; x.beginPath(); for (var i = 0, L = []; i < P.length; i++) L.push(P[i][0] + T(g + i), P[i][1] + T(g + i + 50)); if (L.length < 8) { x.moveTo(L[0], L[1]); for (i = 2; i < L.length; i += 2) x.lineTo(L[i], L[i + 1]); } else D.courbe(x, L); x.stroke(); };
      var jambe = function (P, g, c) { var dx = P.x - hx, dy = P.y - hy, d = min(H * 0.499, hyp(dx, dy)), b = Math.sqrt(max(0, H * 0.25 * H * 0.25 - d * d / 4)), a = Math.atan2(dy, dx), kx = hx + dx / 2 + cos(a - PI / 2 * sens) * b, ky = hy + dy / 2 + sin(a - PI / 2 * sens) * b; ligne([[hx, hy], [kx, ky], [P.x, P.y], [P.x + sens * H * 0.055, P.y + 1]], ep, c, g); }, ep = max(2, H * 0.026) * D.e;
      jambe(n % 2 ? A : B, 10, 0); jambe(n % 2 ? B : A, 20, 0);
      var perche = H * 0.86, pen = -chute * 0.55 + bruit(t * 0.8, 31) * 0.1, mx = mele(hx, px, 0.62) + sens * H * 0.1, my = mele(hy, py, 0.62), bout = function (k) { var l = k * perche; return [mx + cos(pen) * l, my + sin(pen) * l + abs(k * k * k) * H * 0.11]; };
      ligne([[px, py], [px + sens * H * 0.02 - H * 0.1, mele(py, my, 0.75)], bout(-0.19)], ep * 0.9, 0, 30); ligne([bout(-1), bout(-0.66), bout(-0.33), bout(0), bout(0.33), bout(0.66), bout(1)], ep * 0.8, 1, 60); ligne([[px, py], [px + sens * H * 0.02 + H * 0.1, mele(py, my, 0.75)], bout(0.19)], ep * 0.9, 0, 40);
      // le corps, le costume, la tête, l'écharpe au vent
      x.fillStyle = D.teinte(1); x.beginPath(); x.moveTo(px - H * 0.045 + T(1), py); x.lineTo(px + H * 0.045 + T(2), py); x.quadraticCurveTo(hx + H * 0.02, mele(py, hy, 0.6), hx + H * 0.12 + T(3), hy + H * 0.09 + T(4)); for (i = 1; i < 6; i++) x.lineTo(hx + H * (0.12 - i * 0.04), hy + H * (i % 2 ? 0.055 : 0.1) + T(5 + i)); x.quadraticCurveTo(hx - H * 0.02, mele(py, hy, 0.6), px - H * 0.045 + T(1), py); x.fill();
      ligne([[px, py], [tx, ty]], ep, 0, 70); x.fillStyle = D.teinte(0); x.beginPath(); p = []; for (i = 0; i < 9; i++) p.push(tx + cos(i * TAU / 9) * H * 0.056 + T(80 + i), ty + sin(i * TAU / 9) * H * 0.066 + T(90 + i)); D.courbe(x, p, true); x.fill(); x.beginPath(); x.arc(tx - sens * H * 0.03, ty - H * 0.075, H * 0.03, 0, TAU); x.fill();
      p = []; for (j = 0; j < 7; j++) p.push([px - sens * j * H * 0.052, py + H * 0.005 + sin(t * 5 - j * 0.95) * j * H * 0.011 + j * H * 0.01]); ligne(p, ep * 1.5, 1, 100);
    };
  };
/*[/funambule]*/

/*[cerceaux membre]*/
  S.cerceaux = function (D) {          // des cerceaux qui roulent et rebondissent sur la piste
    var x = D.x, N = max(1, rond(borne(D.w / 260, 2, 9) * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: tour(i * 0.618 + 0.1 * D.z(), 0, 1), r: 0.6 + 0.8 * D.r(), v: (34 + 60 * D.r()) * (i % 3 === 2 ? -1 : 1), a: D.r() * 99, c: i % 4, d: 0, b: D.r() });
    L.sort(function (a, b) { return a.r - b.r; });
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m, sol_ = h * 0.93, j;
      x.strokeStyle = D.teinte(3, 0.8); x.lineWidth = 2 * D.e; x.beginPath(); for (j = 0; j <= 30; j++) x.lineTo(w * j / 30, sol_ + D.main(j) * 1.1 * D.tr + 3); x.stroke();
      L.forEach(function (e, n) {
        var R = min(h * 0.24, 92) * D.k * e.r, W = w + R * 4; e.d += m.p * m.k * cloche(m.y - sol_ + R, 260) * borne(m.vx, -900, 900) * 0.3 * (dt || 0); var X = tour(e.u * W + e.v * t + e.d, 0, W) - R * 2, sa = abs(sin(t * 1.4 * (0.7 + e.b * 0.5) + e.a)), H = e.b > 0.5 ? sa * R * 0.9 : 0, ec = e.b > 0.5 ? 1 - 0.13 * cloche(sa, 0.25) : 1, Y = sol_ - R * ec - H, ro = (e.v * t + e.d) / R, pe = 0.86 + 0.14 * sin(t * 0.5 + e.a);
        x.fillStyle = "rgba(0,0,0,.25)"; x.beginPath(); x.ellipse(X, sol_ + 5, R * (0.7 - H / R * 0.3), 5, 0, 0, TAU); x.fill();
        x.save(); x.translate(X, Y); x.scale(pe / ec, ec); x.lineWidth = 7.5 * D.e * D.k * (0.6 + 0.4 * e.r); x.lineCap = "butt"; for (j = 0; j < 12; j++) { x.strokeStyle = D.teinte(j % 2 ? 2 : e.c === 2 ? 0 : e.c); x.beginPath(); x.arc(0, 0, R, ro + j * TAU / 12, ro + (j + 1.04) * TAU / 12); x.stroke(); }
        if (n === N - 1 || (N > 4 && n === N - 3)) {      // dans les plus grands, quelqu'un fait la roue, bras et jambes tendus
          x.rotate(ro); x.fillStyle = D.teinte(3); x.beginPath(); var q = R * 0.97, p = [[-0.72, -0.69], [0.72, -0.69], [0.6, 0.8], [-0.6, 0.8]]; membre(x, [[p[0][0] * q, p[0][1] * q], [-0.3 * R, -0.42 * R], [-0.1 * R, -0.26 * R]], [R * 0.05, R * 0.09, R * 0.12]); membre(x, [[p[1][0] * q, p[1][1] * q], [0.3 * R, -0.42 * R], [0.1 * R, -0.26 * R]], [R * 0.05, R * 0.09, R * 0.12]); membre(x, [[p[2][0] * q, p[2][1] * q], [0.3 * R, 0.46 * R], [0.07 * R, 0.16 * R]], [R * 0.07, R * 0.13, R * 0.17]); membre(x, [[p[3][0] * q, p[3][1] * q], [-0.3 * R, 0.46 * R], [-0.07 * R, 0.16 * R]], [R * 0.07, R * 0.13, R * 0.17]); x.fill(); x.fillStyle = D.teinte(1); x.beginPath(); membre(x, [[0, -0.25 * R], [0, 0], [0, 0.18 * R]], [R * 0.3, R * 0.2, R * 0.28]); x.fill(); x.fillStyle = D.teinte(3); x.beginPath(); x.arc(0, -0.5 * R, R * 0.12, 0, TAU); x.fill();
        }
        x.restore();
      });
    };
  };
  S.cerceaux.t0 = 16;
/*[/cerceaux]*/

/*[tissus]*/
  S.tissus = function (D) {            // de longs tissus suspendus, qui tournent sur eux-mêmes
    var x = D.x, N = max(1, rond(borne(D.w / 190, 2, 12) * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: (i + 0.5 + 0.3 * D.z()) / N, l: 0.62 + 0.42 * D.r(), e: 0.7 + 0.6 * D.r(), a: D.r() * 99, c: i % 4, d: 0, v: 0 });
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m, J = 88, j;
      L.forEach(function (e) {
        var X0 = e.u * w, H = h * e.l, E = 30 * D.k * e.e, g = cloche(X0 - m.x, 150) * m.p * m.k * (m.y < H + 60 ? 1 : 0); e.v += (-e.d * 5 - e.v * 0.9 + g * borne(m.vx, -1000, 1000) * 0.012) * (dt || 0); e.d += e.v * (dt || 0); var G = [], R = [], T = [], S_ = [];
        for (j = 0; j <= J; j++) { var q = j / J, Y = -6 + H * q, c = X0 + (bruit(e.a, q * 1.3 - t * 0.24) * 52 * D.tr + e.d * 46) * q * q, b = q * 5.2 + bruit(e.a + 4, q * 2 - t * 0.3) * 2.6 * D.tr + t * 0.28 + e.a, l = E * (0.34 + 0.66 * q) * cos(b); G.push([c - l, Y]); R.push([c + l, Y]); S_.push(l); T.push(0.5 + 0.5 * sin(b)); }
        for (j = 0; j < J; j++) { var s = S_[j] + S_[j + 1]; x.fillStyle = D.ombre(e.c, s > 0 ? -0.5 * T[j] : -0.18 - 0.5 * (1 - T[j])); x.beginPath(); x.moveTo(G[j][0], G[j][1]); x.lineTo(R[j][0], R[j][1]); x.lineTo(R[j + 1][0], R[j + 1][1] + 2.4); x.lineTo(G[j + 1][0], G[j + 1][1] + 2.4); x.fill(); }
      });
    };
  };
/*[/tissus]*/

/*[public membre]*/
  S.public = function (D) {            // le public, de dos, qui bouge un peu, applaudit et regarde la souris
    var x = D.x, K = 62 * D.k, R = 3, L = [], i, j; for (j = 0; j < R; j++) { var n = max(3, Math.ceil(D.w / K / (1.16 - j * 0.1) * D.n) + 1); for (i = 0; i < n; i++) L.push({ r: j, u: (i + (j % 2) * 0.5 + 0.22 * D.z()) / n, k: 0.84 + 0.3 * D.r(), a: D.r() * 99, g: sol(D.r() * 6), y: D.r(), b: D.r() < 0.3 ? 1 : 0 }); }
    return function (t) {
      var w = D.w, h = D.h, m = D.m, H = min(h * 0.5, 210 * D.k), bravo = doux((sin(t * 0.37) - 0.45) * 4);
      L.forEach(function (e, n) {
        var k = K * 0.5 * e.k * (0.8 + e.r * 0.16), X = e.u * (w + K) - K / 2 + bruit(e.a, t * 0.2) * 7, Y = h - H * (0.62 - e.r * 0.235) - e.y * k * 0.35 - abs(sin(t * 2.1 + e.a)) * 2.5 * bravo + bruit(e.a, 5, t * 0.25) * 4, vers = borne((m.x - X) / 500, -1, 1) * m.p * m.k + bruit(e.a, 9, t * 0.13) * 0.6, T = function (i) { return D.main(n * 17 + i) * 0.7 * D.tr; };
        x.fillStyle = D.ombre(e.r === 2 ? 1 : 0, -0.3 * (2 - e.r)); if (e.r === 1) x.fillStyle = D.entre(0, 1, 0.5); var c = x.fillStyle;
        if (e.b && bravo > 0.02) { var q = bravo * (0.6 + 0.4 * sin(t * 11 + e.a)); for (i = -1; i < 2; i += 2) { x.beginPath(); membre(x, [[X + i * k * 0.95, Y + k * 1.9], [X + i * k * (1.15 - 0.2 * bravo), Y + k * mele(1.9, 0.1, bravo)], [X + i * k * mele(0.9, 0.16 + 0.2 * q, bravo), Y - k * mele(-1.2, 1.15, bravo)]], [k * 0.5, k * 0.36, k * 0.34]); x.fill(); } }
        x.beginPath(); x.moveTo(X - k * 1.5, h + 20); x.bezierCurveTo(X - k * 1.45, Y + k * 1.3, X - k * 0.7, Y + k * 1.15, X - k * 0.34, Y + k * 0.8); x.lineTo(X + k * 0.34, Y + k * 0.8); x.bezierCurveTo(X + k * 0.7, Y + k * 1.15, X + k * 1.45, Y + k * 1.3, X + k * 1.5, h + 20); x.fill();
        x.save(); x.translate(X + vers * k * 0.14, Y); x.rotate(vers * 0.13 + bruit(e.a, 2, t * 0.3) * 0.16); x.beginPath(); x.ellipse(0, T(1), k * 0.68, k * 0.85, 0, 0, TAU); x.fill(); x.beginPath();
        if (e.g === 1) { x.arc(0, -k * 0.95, k * 0.34, 0, TAU); } else if (e.g === 2) { x.ellipse(0, -k * 0.16, k * 0.84, k * 0.88, 0, PI, TAU); x.lineTo(k * 0.9, k * 0.85); x.lineTo(-k * 0.9, k * 0.85); } else if (e.g === 3) { for (i = 0; i < 9; i++) { var a = PI + i * PI / 8; x.moveTo(0, 0); x.arc(cos(a) * k * 0.72, sin(a) * k * 0.78 - k * 0.05, k * 0.3, 0, TAU); } } else if (e.g === 4) { x.ellipse(0, -k * 0.5, k * 1.02, k * 0.17, 0, 0, TAU); x.fill(); x.beginPath(); x.moveTo(-k * 0.6, -k * 0.5); x.lineTo(-k * 0.5, -k * 1.12); x.lineTo(k * 0.5, -k * 1.12); x.lineTo(k * 0.6, -k * 0.5); } else if (e.g === 5) { for (i = -2; i < 3; i++) { x.moveTo(i * k * 0.24 - k * 0.12, -k * 0.7); x.lineTo(i * k * 0.34, -k * (1.24 - abs(i) * 0.1)); x.lineTo(i * k * 0.24 + k * 0.12, -k * 0.7); } }
        x.fill(); x.restore();
      });
    };
  };
/*[/public]*/

/* ========== papier plié ========== */

/*[faces]*/
  // des faces de papier dans l'espace : [[x, y, z]…] tournées, éclairées, rangées de la plus loin à la plus proche ; l'envers du papier a sa couleur
  var Faces = function (D) {
    var L = [], lx = -0.45, ly = -0.75, lz = 0.62;
    return {
      lumiere: function (a, b, c) { var l = Math.sqrt(a * a + b * b + c * c); lx = a / l; ly = b / l; lz = c / l; },
      pose: function (P, ci, cj, f) {      // ci : la couleur de l'endroit, cj celle de l'envers, f : la force des ombres
        var a = P[0], b = P[1], c = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, dos = nz < 0, s, z = 0, i;
        if (dos) { nx = -nx; ny = -ny; nz = -nz; } s = (nx * lx + ny * ly + nz * lz) / l; for (i = 0; i < P.length; i++) z += P[i][2];
        L.push({ p: P, z: z / P.length, c: D.ombre(dos ? cj : ci, borne((s - 0.55) * 0.85 * (f || 1), -0.62, 0.34)) });
      },
      peint: function (x) { L.sort(function (a, b) { return a.z - b.z; }); x.lineWidth = 0.8; for (var i = 0, j, e; i < L.length; i++) { e = L[i]; x.fillStyle = x.strokeStyle = e.c; x.beginPath(); for (j = 0; j < e.p.length; j++) x.lineTo(e.p[j][0], e.p[j][1]); x.closePath(); x.fill(); x.stroke(); } L = []; }
    };
  };
  var tourne = function (P, ax, ay, az, k, X, Y, Z) {      // un point tourné autour de x, puis y, puis z, agrandi, posé
    var a = P[0], b = P[1], c = P[2], q, s, r; s = sin(ax); r = cos(ax); q = b * r - c * s; c = b * s + c * r; b = q; s = sin(ay); r = cos(ay); q = a * r + c * s; c = c * r - a * s; a = q; s = sin(az); r = cos(az); q = a * r - b * s; b = a * s + b * r; return [q * k + X, b * k + Y, c * k + (Z || 0)];
  };
  O.tourne = tourne;      // pour anime-pliages.js
/*[/faces]*/

/*[papier]*/
  S.papier = function (D) {
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, C = 96 * D.k / Math.sqrt(D.n), K = C * 0.86, nx = Math.ceil(w / C) + 2, ny = Math.ceil(h / K) + 2, P = [], i, j, g, X, Y, u = mele(cos(D.a + t * 0.07) * 0.8, (m.x / w - 0.5) * 2.4, m.p * m.k), v = mele(sin(D.a + t * 0.07) * 0.8 - 0.3, (m.y / h - 0.5) * 2.4, m.p * m.k), l = Math.sqrt(u * u + v * v + 0.75);
      for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { g = j * 61 + i; X = (i - 1 + (j % 2) * 0.5) * C + D.j(g) * C * 0.3 * D.tr; Y = (j - 1) * K + D.j(g + 500) * K * 0.3 * D.tr; P.push([X, Y, (bruit(i * 0.43, j * 0.43, t * 0.17) * 1.55 + D.j(g + 250) * 0.2) * C * D.e + cloche(hyp(X - m.x, Y - m.y), 250) * C * 0.9 * m.p * m.k]); }
      x.lineWidth = 0.9;
      var tri = function (a, b, c, g) {
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], A = uy * vz - uz * vy, B = uz * vx - ux * vz, E = ux * vy - uy * vx, s = (A * u + B * v + E * 0.866) / l / Math.sqrt(A * A + B * B + E * E), q = borne((s - 0.12) / 0.86, 0, 1);
        x.fillStyle = x.strokeStyle = D.j(g * 7 + 3) > 0.92 ? D.ombre(2, (q - 0.7) * 0.7) : D.entre(1, 0, q * q); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.closePath(); x.fill(); x.stroke();
      };
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { g = j * (nx + 1) + i; var a = P[g], b = P[g + 1], c = P[g + nx + 1], d = P[g + nx + 2], n = j * 61 + i; if (j % 2) { tri(a, b, d, n * 2); tri(a, d, c, n * 2 + 1); } else { tri(a, b, c, n * 2); tri(b, d, c, n * 2 + 1); } }
    };
  };
/*[/papier]*/

/*[miura]*/
  S.miura = function (D) {             // le pli de Koryo Miura : la feuille se ferme et s'ouvre d'un seul geste
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, c = 74 * D.k / Math.sqrt(D.n), G = 1.02, th = 0.2 + 0.52 * (1 + sin(t * 0.42)) * D.e, tg = Math.tan(G), ct = cos(th), rc = Math.sqrt(1 + ct * ct * tg * tg), s1 = sin(th) * sin(G), H = c * s1, Sx = c * 1.15 * ct * tg / rc, L = c * Math.sqrt(1 - s1 * s1), V = c * 1.15 / rc, R = hyp(w, h) / 2 + c * 2, M = min(90, Math.ceil(R / Sx)), N = Math.ceil(R / L) + 1, i, j, u = mele(-0.5, (m.x / w - 0.5) * 2.2, m.p * m.k), v = mele(-0.72, (m.y / h - 0.5) * 2.2, m.p * m.k), lg = Math.sqrt(u * u + v * v + 0.5), ca = cos(D.a), sa = sin(D.a), lu = (u * ca + v * sa) / lg, lv = (v * ca - u * sa) / lg, lw = 0.707 / lg;
      x.save(); x.translate(w / 2, h / 2); x.rotate(D.a); x.lineWidth = 0.9;
      var T = []; for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {      // quatre pentes, quatre teintes
        var ux = Sx, uy = i ? -V : V, vz = j ? -H : H, A = uy * vz, B = -ux * vz, E = ux * L, s = (A * lu + B * lv + E * lw) / Math.sqrt(A * A + B * B + E * E); T.push(borne((s - 0.15) / 0.85, 0, 1));
      }
      for (i = -M; i < M; i++) for (j = -N; j < N; j++) {
        var X = i * Sx, Y = j * L, a = abs(i % 2) * V, b = V - a, q = T[abs(i % 2) * 2 + abs(j % 2)], g = (j + 200) * 97 + i + 300; if (D.tr > 1) q = borne(q + D.j(g) * 0.12 * (D.tr - 1), 0, 1);
        x.fillStyle = x.strokeStyle = D.j(g) > 0.94 ? D.ombre(2, (q - 0.6) * 0.8) : D.entre(1, 0, q); x.beginPath(); x.moveTo(X, Y + a); x.lineTo(X + Sx, Y + b); x.lineTo(X + Sx, Y + L + b); x.lineTo(X, Y + L + a); x.closePath(); x.fill(); x.stroke();
      }
      x.restore();
    };
  };
/*[/miura]*/

/*[grues faces]*/
  S.grues = function (D) {
    var x = D.x, F = Faces(D), N = D.combien(0.0000105, 3, 26), L = [], i;
    for (i = 0; i < N; i++) { var p = Math.pow((i + D.r()) / N, 1.25); L.push({ u: tour(i * 0.618 + D.r() * 0.1, 0, 1), v: D.r(), p: p, f: D.r() * TAU, s: 0.8 + D.r() * 0.5, c: i % 5 === 3 ? 2 : i % 5 === 1 ? 3 : 0, a: D.r() * 99 }); }
    return function (t) {
      var w = D.w, h = D.h, m = D.m, vx = cos(D.a), vy = sin(D.a), i, j, e;
      for (i = 0; i < N; i++) {
        e = L[i]; var k = (32 + 62 * e.p) * D.k, v = (22 + 62 * e.p) * e.s, b = t * (2.6 + 2.2 * (1 - e.p)) * e.s + e.f, g = k * 1.6, X = tour(e.u * (w + 2 * g) + vx * v * t, 0, w + 2 * g) - g, Y = tour((0.08 + 0.84 * e.v) * h + vy * v * t + bruit(e.a, t * 0.12) * 60, -g, h + g) - sin(b - 0.5) * k * 0.16, d = hyp(X - m.x, Y - m.y) + 1, f = cloche(d, 240) * 120 * m.p * m.k, ay = (vx < 0 ? PI : 0) + 0.55 + 0.3 * sin(e.a), ax = -0.42 + 0.12 * sin(t * 0.5 + e.a) + f * 0.003, az = borne(vy, -0.6, 0.6) * (vx < 0 ? -0.6 : 0.6) + bruit(e.a, t * 0.3) * 0.25;
        X += (X - m.x) / d * f; Y += (Y - m.y) / d * f;
        var P = function (a, b, c) { return tourne([a, -b, c], ax, ay, az, k, X, Y, e.p * 1e4); }, a1 = 0.3 + 0.62 * sin(b), a2 = a1 + 0.5 * sin(b - 1.1), q = function (z, s) { return P(z, 0.06 + sin(a1) * 0.62, s * (0.06 + cos(a1) * 0.62)); }, o = function (s) { return P(-0.12, 0.06 + sin(a1) * 0.62 + sin(a2) * 0.66, s * (0.06 + cos(a1) * 0.62 + cos(a2) * 0.66)); }, n = P(0.12, 0.04, 0.05), n2 = P(0.12, 0.04, -0.05), bas = P(0.02, -0.34, 0), co = P(0.86, 0.62, 0), te = P(1.12, 0.4, 0), qu = P(-1.02, 0.66, 0), r = P(-0.12, 0.04, 0.05), r2 = P(-0.12, 0.04, -0.05);
        for (j = -1; j < 2; j += 2) { var z = P(0.34, 0.02, j * 0.05), y = P(-0.34, 0.02, j * 0.05), z1 = q(0.24, j), y1 = q(-0.3, j); if (j > 0) { F.pose([z, y, y1, z1], e.c, 1); F.pose([z1, y1, o(j)], e.c, 1); F.pose([z, bas, y], 1, e.c); } else { F.pose([y, z, z1, y1], e.c, 1); F.pose([y1, z1, o(j)], e.c, 1); F.pose([bas, z, y], 1, e.c); } }
        F.pose([P(0.34, 0.02, 0.05), P(-0.34, 0.02, 0.05), P(0, 0.26, 0)], e.c, e.c); F.pose([P(-0.34, 0.02, -0.05), P(0.34, 0.02, -0.05), P(0, 0.26, 0)], e.c, e.c);
        F.pose([n, bas, co], e.c, e.c); F.pose([bas, n2, co], e.c, e.c); F.pose([co, P(0.79, 0.53, 0.03), te], e.c, 1); F.pose([P(0.79, 0.53, -0.03), co, te], e.c, 1); F.pose([bas, r, qu], e.c, e.c); F.pose([r2, bas, qu], e.c, e.c);
      }
      F.peint(x);
    };
  };
/*[/grues]*/

/*[avions faces]*/
  S.avions = function (D) {
    var x = D.x, F = Faces(D), N = max(1, rond(borne(D.w * D.h / 190000, 2, 9) * D.n)), L = [], i;
    for (i = 0; i < N; i++) L.push({ u: tour(i * 0.618 + D.r() * 0.2, 0, 1), v: (i + 0.2 + 0.6 * D.r()) / N, a: D.r() * 99, s: 0.8 + D.r() * 0.5, k: 0.75 + D.r() * 0.5, c: i % 3 === 1 ? 1 : 0, q: D.r() * TAU });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, vx = cos(D.a), vy = sin(D.a), i, j;
      L.forEach(function (e) {
        var W = w + 900, v = 96 * e.s, tb = tour(e.u * W + v * t, 0, W) - 620 - v * t, ou = function (t) {      // tout droit, avec de longues vagues et des loopings de temps en temps
          var g = max(0, bruit(e.a, t * 0.11) + 0.12) * 210, o = t * 1.25 * e.s + e.q, av = tb + v * t + sin(o) * g, cote = bruit(e.a + 9, t * 0.16) * h * 0.3 - cos(o) * g;
          var X = w / 2 + vx * (av - w / 2) - vy * cote, Y = h * e.v + vy * (av - w / 2) + vx * cote, d = hyp(X - m.x, Y - m.y) + 1, f = cloche(d, 210) * 80 * m.p * m.k; return [X + (X - m.x) / d * f, Y + (Y - m.y) / d * f];
        }, n = sol(t / 0.1), A, B;
        x.strokeStyle = D.c[2]; x.lineWidth = 1.7 * D.e;
        for (j = 0; j < 34; j++) { var q = (n - j) * 0.1; A = ou(q); B = ou(min(t, q + 0.052)); x.globalAlpha = 0.85 * (1 - j / 34); x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); }
        x.globalAlpha = 1; A = ou(t); B = ou(t + 0.03); var C = ou(t + 0.12), ang = Math.atan2(B[1] - A[1], B[0] - A[0]), vire = tour(Math.atan2(C[1] - B[1], C[0] - B[0]) - ang, -PI, PI), g = cos(ang) < 0 ? -1 : 1, k = 27 * D.k * e.k;
        var P = function (a, b, c) { var r = tourne([a, -b * g, c], (0.62 + borne(vire * 1.6, -0.9, 0.9) * g) * g, 0, ang, k, A[0], A[1], e.v * 1e4); return r; }, nez = P(1.35, 0, 0), ql = P(-0.85, 0.12, 0.72), qr = P(-0.85, 0.12, -0.72), cl = P(-0.85, 0.06, 0.09), cr = P(-0.85, 0.06, -0.09), qb = P(-0.85, -0.42, 0);
        F.pose([nez, cl, ql], e.c, e.c, 1.1); F.pose([nez, qr, cr], e.c, e.c, 1.1); F.pose([nez, qb, cl], 3, 3); F.pose([nez, cr, qb], 3, 3); F.peint(x);
      });
    };
  };
  S.avions.t0 = 17;
/*[/avions]*/

/*[bateaux]*/
  S.bateaux = function (D) {
    var x = D.x, M = 4, N = max(1, rond(borne(D.w / 430, 1, 5) * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: tour(i * 0.618 + 0.25 * D.r(), 0, 1), n: i % 3, s: 0.7 + D.r() * 0.6, k: 0.85 + 0.3 * D.r(), c: i % 4 === 2 ? 3 : 2 });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, sens = cos(D.a) < 0 ? -1 : 1, i, X, pr = m.p * m.k * doux((m.y / h - 0.15) * 3);
      var onde = function (i, X) { return h * (0.62 + i * 0.105) + (sin(X * 0.0105 - sens * t * (0.55 + 0.12 * i) + i * 2.1) * 13 + bruit(X * 0.0042 + i * 9, t * 0.22) * 24 + sin(X * 0.031 + t * 1.1 + i) * 3) * D.e * (0.65 + 0.2 * i) - cloche(X - m.x, 210) * 34 * pr * (0.5 + 0.2 * i); };
      for (i = 0; i < M; i++) {
        L.forEach(function (b, j) {
          if (b.n !== i - 1 && !(i === 1 && b.n === 0)) return; var W = w + 320, X = tour(b.u * W + sens * t * 17 * b.s, 0, W) - 160, k = 44 * D.k * b.k * (0.75 + 0.2 * i), y = onde(i, X) - k * 0.2, p = Math.atan((onde(i, X + 24) - onde(i, X - 24)) / 48);
          var f = function (c, l, P) { x.fillStyle = D.ombre(c, l); x.beginPath(); for (var q = 0; q < P.length; q += 2) x.lineTo(P[q], P[q + 1]); x.closePath(); x.fill(); };
          x.save(); x.translate(X, y); x.rotate(p * 0.9 + sin(t * 1.3 + j * 2) * 0.05); x.scale(k * sens, k);
          f(b.c, -0.42, [-1.12, -0.42, 0, -0.1, 1.12, -0.42, 0.5, 0.1, -0.5, 0.1]); f(b.c, 0.06, [0, -1.02, 0, 0.16, -0.52, 0.16]); f(b.c, -0.16, [0, -1.02, 0.52, 0.16, 0, 0.16]); f(b.c, -0.06, [-1.12, -0.42, 0, 0.14, 0, 0.42, -0.66, 0.42]); f(b.c, -0.24, [1.12, -0.42, 0, 0.14, 0, 0.42, 0.66, 0.42]); x.restore();
        });
        x.fillStyle = D.entre(0, 1, i / (M - 1)); x.beginPath(); x.moveTo(-12, h + 12); for (X = -12; X <= w + 24; X += 13) x.lineTo(X, onde(i, X)); x.lineTo(w + 24, h + 12); x.fill();
        x.strokeStyle = D.teinte(2, 0.55); x.lineWidth = 1.6 * D.e; x.beginPath(); for (X = -12; X <= w + 24; X += 13) x.lineTo(X, onde(i, X) + 7 + 2 * sin(X * 0.02 + i)); x.stroke();
      }
    };
  };
/*[/bateaux]*/

/*[moulinets]*/
  S.moulinets = function (D) {
    var x = D.x, N = max(2, rond(borne(D.w / 165, 2, 16) * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: (i + 0.5 + 0.3 * D.z()) / N, y: 0.2 + 0.5 * D.r(), r: 0.75 + 0.6 * D.r(), n: [4, 6, 4, 8, 5][i % 5], s: (0.7 + 0.7 * D.r()) * (D.r() < 0.5 ? -1 : 1), a: D.r() * 99, o: 0, v: 0, c: i });
    L.sort(function (a, b) { return a.r - b.r; });
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m, b, q;
      L.forEach(function (e, n) {
        var R = 44 * D.k * e.r, pli = (bruit(e.a, t * 0.3) * 18 + 4 * sin(t * 1.3 + e.a)) * D.tr, X = e.u * w + pli, Y = e.y * h + R * 0.4, sou = cloche(hyp(X - m.x, Y - m.y), 260) * m.p * m.k, P = TAU / e.n, a; e.v += (sou * (2 + min(14, hyp(m.vx, m.vy) * 0.02)) * (e.s > 0 ? 1 : -1) - e.v * 0.8) * (dt || 0); e.o += e.v * (dt || 0);
        a = t * e.s * (0.9 + 0.35 * sin(t * 0.23 + e.a)) + e.o + D.a; X += sou * (X - m.x) * 0.06;
        x.strokeStyle = D.c[3]; x.lineWidth = 4 * D.e * D.k * e.r; x.beginPath(); x.moveTo(e.u * w, h + 12); x.quadraticCurveTo(e.u * w, mele(Y, h, 0.45), X, Y); x.stroke();
        for (b = 0; b < e.n; b++) {
          q = a + b * P; var c = (b + e.c) % (e.n % 2 ? 3 : 2), l = 0.16 * cos(q + 2.2), pt = function (r, g) { x.lineTo(X + cos(q + g) * R * r, Y + sin(q + g) * R * r); };
          x.fillStyle = D.ombre(c, l - 0.28); x.beginPath(); x.moveTo(X, Y); pt(1, 0); pt(0.64, P * 0.55); x.closePath(); x.fill();
          x.fillStyle = D.ombre(c, l + 0.05); x.beginPath(); x.moveTo(X, Y); pt(1, 0); x.quadraticCurveTo(X + cos(q + P * 0.62) * R * 0.95, Y + sin(q + P * 0.62) * R * 0.95, X + cos(q + P) * R * 0.34, Y + sin(q + P) * R * 0.34); x.closePath(); x.fill();
          x.fillStyle = D.ombre(2, l - 0.1); x.beginPath(); x.moveTo(X, Y); pt(1, 0); pt(0.44, P * 0.5); x.closePath(); x.fill();
        }
        x.fillStyle = D.c[3]; x.beginPath(); x.arc(X, Y, R * 0.11, 0, TAU); x.fill();
      });
    };
  };
/*[/moulinets]*/

/*[grain]*/
  var grain = function (D, x, q) {      // le grain du papier : des points clairs et sombres, à peine visibles
    var f = D.feuille("grain", 220, 220, function (c, w, h) { var I = c.createImageData(w, h), a = I.data, r = O.hasard(3), i, v; for (i = 0; i < a.length; i += 4) { v = r() < 0.5 ? 0 : 255; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = r() * 46; } c.putImageData(I, 0, 0); });
    x.save(); x.globalCompositeOperation = "source-atop"; x.globalAlpha = q; x.fillStyle = x.createPattern(f, "repeat"); x.fillRect(-20, -20, D.w + 40, D.h + 40); x.restore();
  };
/*[/grain]*/

/*[mobile faces]*/
  S.mobile = function (D) {            // des pliages suspendus à des fils, qui tournent doucement
    var x = D.x, F = Faces(D), N = max(2, rond(borne(D.w / 130, 3, 18) * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: (i + 0.5 + 0.34 * D.z()) / N, y: 0.16 + 0.62 * D.r(), k: 0.7 + 0.7 * D.r(), g: i % 3, c: [0, 2, 1, 3][i % 4], a: D.r() * 99, s: D.r() < 0.5 ? -1 : 1, d: 0, v: 0, o: 0, w: 0 });
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m;
      L.forEach(function (e, n) {
        var k = 34 * D.k * e.k, lo = e.y * h, X = e.u * w + sin(e.d) * lo + bruit(e.a, t * 0.2) * 12 * D.tr, Y = cos(e.d) * lo, sou = cloche(hyp(X - m.x, Y + k - m.y), 170) * m.p * m.k; e.v += (-e.d * 7 - e.v * 0.7 + sou * borne(m.vx, -900, 900) * 0.002) * (dt || 0); e.d += e.v * (dt || 0); e.w += (sou * 5 * e.s - e.w * 0.6) * (dt || 0); e.o += e.w * (dt || 0);
        x.strokeStyle = D.teinte(2, 0.5); x.lineWidth = 1.1 * D.e; x.beginPath(); x.moveTo(e.u * w, -4); x.quadraticCurveTo(mele(e.u * w, X, 0.4), lo * 0.5, X, Y); x.stroke();
        var ay = t * 0.55 * e.s + e.a + e.o, az = e.d * -0.6 + 0.07 * sin(t + e.a), P = function (a, b, c) { return tourne([a, b, c], -0.22, ay, az, k, X, Y + k * 1.12, 0); }, q, z, J;
        if (e.g === 0) { J = 6; for (q = 0; q < J; q++) { var a = q * TAU / J, b = a + TAU / J, mi = (a + b) / 2, r = 0.5; F.pose([P(0, -1.12, 0), P(cos(a), 0, sin(a)), P(cos(mi) * r, 0, sin(mi) * r)], e.c, e.c); F.pose([P(0, -1.12, 0), P(cos(mi) * r, 0, sin(mi) * r), P(cos(b), 0, sin(b))], e.c, e.c); F.pose([P(0, 1.12, 0), P(cos(mi) * r, 0, sin(mi) * r), P(cos(a), 0, sin(a))], e.c, e.c); F.pose([P(0, 1.12, 0), P(cos(b), 0, sin(b)), P(cos(mi) * r, 0, sin(mi) * r)], e.c, e.c); } }
        else if (e.g === 1) { J = 8; for (q = 0; q < J; q++) { a = q * TAU / J; b = a + TAU / J; for (z = -1; z < 2; z += 2) { F.pose(z < 0 ? [P(0, -1.12, 0), P(cos(a) * 0.72, -0.12, sin(a) * 0.72), P(cos(b) * 0.72, -0.12, sin(b) * 0.72)] : [P(0, 1.5, 0), P(cos(b) * 0.72, -0.12, sin(b) * 0.72), P(cos(a) * 0.72, -0.12, sin(a) * 0.72)], q % 2 ? e.c : (e.c + 1) % 4, e.c); } } }
        else { var fl = 0.34 + 0.3 * sin(t * 1.6 + e.a), W = function (s) { var o = P(-0.1, -0.1 - sin(fl) * 1.1, s * cos(fl) * 1.1), A = P(0.34, 0.1, s * 0.05), B = P(-0.36, 0.1, s * 0.05); F.pose(s > 0 ? [A, B, o] : [B, A, o], e.c, (e.c + 2) % 4); F.pose(s > 0 ? [A, P(0, 0.5, 0), B] : [B, P(0, 0.5, 0), A], e.c, e.c); }; W(1); W(-1); F.pose([P(0.14, 0.06, 0.05), P(0.02, 0.5, 0), P(0.9, -0.5, 0)], e.c, e.c); F.pose([P(0.02, 0.5, 0), P(0.14, 0.06, -0.05), P(0.9, -0.5, 0)], e.c, e.c); F.pose([P(0.9, -0.5, 0), P(0.83, -0.4, 0.03), P(1.14, -0.3, 0)], 1, 1); F.pose([P(0.02, 0.5, 0), P(-0.14, 0.06, 0.05), P(-1, -0.56, 0)], e.c, e.c); F.pose([P(-0.14, 0.06, -0.05), P(0.02, 0.5, 0), P(-1, -0.56, 0)], e.c, e.c); }
        F.peint(x);
      });
    };
  };
/*[/mobile]*/

/*[lampions]*/
  S.lampions = function (D) {          // des lampions de papier qui montent dans la nuit
    var x = D.x, N = D.combien(0.000026, 4, 48), L = [], i; for (i = 0; i < N; i++) { var p = Math.pow(D.r(), 1.5); L.push({ u: tour(i * 0.618 + 0.1 * D.z(), 0, 1), v: D.r(), p: p, a: D.r() * 99, c: i % 3 === 1 ? 1 : i % 7 === 4 ? 3 : 0 }); } L.sort(function (a, b) { return a.p - b.p; });
    return function (t) {
      var w = D.w, h = D.h, m = D.m;
      L.forEach(function (e) {
        var k = (9 + 30 * e.p) * D.k, H = h + k * 8, X = e.u * w + bruit(e.a, t * 0.1) * 120, Y = h + k * 4 - tour(e.v * H + t * (9 + 20 * e.p), 0, H), d = hyp(X - m.x, Y - m.y) + 1, f = cloche(d, 190) * 60 * m.p * m.k, b = 0.72 + 0.16 * sin(t * 7 + e.a) * sin(t * 3.1 + e.a) + 0.12 * bruit(e.a, t * 2), pe = bruit(e.a, 6, t * 0.3) * 0.34; X += (X - m.x) / d * f; Y += (Y - m.y) / d * f;
        x.save(); x.translate(X, Y); x.rotate(pe); var l = k * 4.2; x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.5 * b * (0.5 + 0.5 * e.p); x.drawImage(D.lueur(e.c), -l, -l, l * 2, l * 2); x.globalCompositeOperation = "source-over"; x.globalAlpha = 0.55 + 0.45 * e.p;
        var g = x.createLinearGradient(0, k * 1.3, 0, -k * 1.4); g.addColorStop(0, D.ombre(e.c, 0.72 * b)); g.addColorStop(0.45, D.ombre(e.c, 0.2 * b)); g.addColorStop(1, D.ombre(e.c, -0.42)); x.fillStyle = g; x.beginPath(); x.moveTo(-k * 0.62, k * 1.25); x.bezierCurveTo(-k * 1.05, k * 0.2, -k * 1.15, -k * 0.7, -k * 0.78, -k * 1.15); x.quadraticCurveTo(0, -k * 1.5, k * 0.78, -k * 1.15); x.bezierCurveTo(k * 1.15, -k * 0.7, k * 1.05, k * 0.2, k * 0.62, k * 1.25); x.closePath(); x.fill();
        x.strokeStyle = D.ombre(e.c, -0.5, 0.5); x.lineWidth = max(0.6, k * 0.045) * D.e; x.beginPath(); x.moveTo(-k * 0.2, k * 1.25); x.quadraticCurveTo(-k * 0.42, 0, -k * 0.28, -k * 1.3); x.moveTo(k * 0.24, k * 1.25); x.quadraticCurveTo(k * 0.46, 0, k * 0.3, -k * 1.3); x.stroke(); x.fillStyle = D.ombre(e.c, -0.55); x.beginPath(); x.ellipse(0, k * 1.25, k * 0.62, k * 0.13, 0, 0, TAU); x.fill(); x.fillStyle = "rgba(255,244,214," + b + ")"; x.beginPath(); x.ellipse(0, k * 1.24, k * 0.26, k * 0.1, 0, 0, TAU); x.fill(); x.restore();
      });
    };
  };
/*[/lampions]*/

/*[dechire grain]*/
  S.dechire = function (D) {           // des bandes de papier déchiré, posées l'une sur l'autre
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, ca = abs(cos(D.a)), sa = abs(sin(D.a)), U = (w * ca + h * sa) / 2 + 50, V = (w * sa + h * ca) / 2 + 50, M = max(2, rond(6 * D.n)), i, j, n = Math.ceil(U * 2 / 9), mx = (m.x - w / 2) * cos(D.a) + (m.y - h / 2) * sin(D.a), my = (m.y - h / 2) * cos(D.a) - (m.x - w / 2) * sin(D.a);
      x.save(); x.translate(w / 2, h / 2); x.rotate(D.a); x.fillStyle = D.teinte(0); x.fillRect(-U, -V, U * 2, V * 2);
      for (i = 1; i < M; i++) {
        var y0 = -V + 2 * V * i / M + bruit(i * 3.1, t * 0.16) * V * 0.5 / M * 2.2, pe = D.j(i + 40) * 0.045 + bruit(i * 5, t * 0.11) * 0.05, B = [], F = [];
        for (j = 0; j <= n; j++) { var X = -U + j * 9, y = y0 + X * pe + (bruit(X * 0.007, i * 7.3) * 34 + bruit(X * 0.045, i * 2.7) * 9 + D.j(j * 3 + i * 131) * 2.6) * D.e + D.main(j + i * 97) * 0.9 * D.tr + cloche(X - mx, 200) * borne(y0 - my, -60, 60) * 0.5 * m.p * m.k * cloche(y0 - my, 170); B.push(X, y); F.push(y - (5 + 7 * abs(bruit(X * 0.03, i * 11)) + 2.2 * abs(D.j(j * 5 + i * 77))) * D.e); }
        var bande = function (c, o, g) { x.fillStyle = c; x.beginPath(); for (j = 0; j <= n; j++) x.lineTo(B[j * 2], (g ? F[j] : B[j * 2 + 1]) + o); x.lineTo(U, V + 9); x.lineTo(-U, V + 9); x.fill(); };
        bande("rgba(0,0,0,.12)", -9, 1); bande("rgba(0,0,0,.16)", -4, 1); bande(D.ombre(i % 4, 0.82), 0, 1); bande(D.teinte(i % 4), 0, 0);
      }
      x.restore(); grain(D, x, 0.5);
    };
  };
/*[/dechire]*/

/*[decoupes membre grain]*/
  S.decoupes = function (D) {          // des formes taillées aux ciseaux dans du papier de couleur : algues, galets, éclats, oiseaux, acrobates
    var x = D.x, N = D.combien(0.0000165, 5, 50), L = [], i;
    var algue = function (r) { var n = 3 + sol(r() * 3), P = [], k, c = (r() - 0.5) * 0.8, pt = function (q, d, e) { var y = 1 - 2 * q; P.push(sin(q * 2.2) * c + d, y + (e || 0)); }; pt(0, 0.1); for (k = 0; k < n; k++) { var q = (k + 0.35) / n, l = (0.5 + 0.3 * r()) * (1 - 0.35 * q); pt(q, 0.14); pt(q + 0.02, l, -0.16); pt(q + 0.1, l + 0.05, -0.12); pt(q + 0.2 / n * 3 * 0.33 + 0.07, 0.13); } pt(0.94, 0.12, -0.1); pt(1, 0, -0.2); pt(0.94, -0.12, -0.1); for (k = n - 1; k >= 0; k--) { q = (k + 0.55) / n; l = (0.5 + 0.3 * r()) * (1 - 0.35 * q); pt(q + 0.14, -0.13); pt(q + 0.1, -l - 0.05, -0.12); pt(q + 0.02, -l, -0.16); pt(q, -0.14); } pt(0, -0.1); return P; };
    var galet = function (r) { var P = [], k, a = r() * 9, b = r() * 9; for (k = 0; k < 10; k++) { var g = k * TAU / 10, q = 0.72 + 0.2 * sin(2 * g + a) + 0.13 * sin(3 * g + b); P.push(cos(g) * q, sin(g) * q * 0.86); } return P; };
    var eclat = function (r) { var P = [], k, n = 5 + sol(r() * 4); for (k = 0; k < n * 2; k++) { var g = k * PI / n + (r() - 0.5) * 0.25, q = k % 2 ? 0.34 + 0.12 * r() : 0.8 + 0.35 * r(); P.push(cos(g) * q, sin(g) * q); } P.droit = 1; return P; };
    var oiseau = function () { return [-1.05, -0.1, -0.62, -0.02, -0.34, -0.18, -0.28, -0.72, 0, -1.02, 0.12, -0.5, 0.34, -0.26, 0.66, -0.36, 0.84, -0.26, 1.06, -0.18, 0.82, -0.1, 0.58, 0.16, 0.2, 0.36, -0.2, 0.32, -0.58, 0.2, -0.98, 0.24]; };
    for (i = 0; i < N; i++) { var g = [0, 1, 2, 4, 0, 3][i % 6]; L.push({ u: tour(0.5 + i * 0.7548776662, 0, 1), v: tour(0.37 + i * 0.569840291, 0, 1), a: D.r() * 99, k: 0.65 + 0.75 * D.r(), o: D.z() * 0.6 + (g === 4 ? 0 : D.r() * TAU * (g === 3 ? 0.05 : 1)), c: i % 4, g: g, P: [algue, galet, eclat, oiseau][g] ? [algue, galet, eclat, oiseau][g](D.r) : null, s: D.r() < 0.5 ? -1 : 1, z: [D.z(), D.z(), D.z(), D.z()] }); }
    return function (t) {
      var w = D.w, h = D.h, m = D.m, mx = cos(D.a) * 9, my = sin(D.a) * 9, j;
      L.forEach(function (e, n) {
        var k = 76 * D.k * e.k, X = tour(e.u * (w + 2 * k) + mx * t * e.k, 0, w + 2 * k) - k + bruit(e.a, t * 0.1) * 46, Y = tour(e.v * (h + 2 * k) + my * t * e.k, 0, h + 2 * k) - k + bruit(e.a, 7, t * 0.1) * 46, d = hyp(X - m.x, Y - m.y) + 1, f = cloche(d, 230) * m.p * m.k, a = e.o + bruit(e.a, 3, t * 0.13) * 0.9 + f * e.s * 0.9, tr = 1.5 * D.tr / k, Q = [];
        X += (X - m.x) / d * f * 46; Y += (Y - m.y) / d * f * 46; x.save(); x.translate(X, Y); x.rotate(a); x.scale(k * (e.g === 3 ? e.s : 1), k); x.fillStyle = D.teinte(e.c); x.beginPath();
        if (e.g === 4) {               // l'acrobate : bras et jambes ouverts, une pastille au cœur
          var z = function (i, q) { return e.z[i] * 0.22 + sin(t * 0.7 + e.a + i * 2) * 0.1 * q; }, T = function (i) { return D.main(n * 31 + i) * tr; };
          membre(x, [[-0.1, -0.42], [-0.5 + T(1), -0.62 + z(0, 1)], [-0.86 + T(2), -0.98 + z(0, 2)]], [0.26, 0.2, 0.1]); membre(x, [[0.1, -0.42], [0.52 + T(3), -0.5 + z(1, 1)], [0.92 + T(4), -0.72 + z(1, 2)]], [0.26, 0.2, 0.1]); membre(x, [[0, -0.4], [0, -0.05], [0, 0.2]], [0.46, 0.34, 0.42]);
          membre(x, [[-0.08, 0.22], [-0.4 + T(5), 0.6 + z(2, 1)], [-0.52 + z(2, 1), 1.08 + T(6)]], [0.34, 0.25, 0.12]); membre(x, [[0.08, 0.22], [0.42 + T(7), 0.52 + z(3, 1)], [0.86 + z(3, 1), 0.86 + T(8)]], [0.34, 0.25, 0.12]); membre(x, [[0, -0.5], [0.03, -0.84 + T(9)]], [0.18, 0.34]); x.fill(); x.fillStyle = D.teinte(e.c + 2); x.beginPath(); x.arc(-0.07, -0.3, 0.065, 0, TAU); x.fill();
        } else { for (j = 0; j < e.P.length; j++) Q.push(e.P[j] + D.main(n * 31 + j) * tr); if (e.P.droit) { for (j = 0; j < Q.length; j += 2) x.lineTo(Q[j], Q[j + 1]); } else D.courbe(x, Q, true); x.fill(); if (e.g === 3) { x.fillStyle = D.teinte(e.c + 2); x.beginPath(); x.arc(0.72, -0.22, 0.045, 0, TAU); x.fill(); } }
        x.restore();
      });
      grain(D, x, 0.4);
    };
  };
/*[/decoupes]*/

/* ========== traits ========== */

/*[lignes]*/
  S.lignes = function (D) {            // des rubans de lignes qui se tordent, se pincent et s'ouvrent
    var x = D.x, M = max(1, rond(2.4 * D.n)), L = [], i; for (i = 0; i < M; i++) L.push({ y: (i + 0.5) / M + 0.1 * D.z(), a: D.r() * 99, l: 0.7 + 0.5 * D.r(), v: 0.7 + 0.5 * D.r() });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, G = hyp(w, h), ca = cos(D.a), sa = sin(D.a), U = (w * abs(ca) + h * abs(sa)) / 2 + 30, V = (w * abs(sa) + h * abs(ca)) / 2, P = 44, N = 26, mx = (m.x - w / 2) * ca + (m.y - h / 2) * sa, j, k;
      x.save(); x.translate(w / 2, h / 2); x.rotate(D.a); x.lineWidth = 1.15 * D.e;
      L.forEach(function (e, n) {
        var yc = [], la = []; for (j = 0; j <= P; j++) { var X = -U + 2 * U * j / P, q = X / 620; yc.push((e.y - 0.5) * 2 * V + bruit(q * 0.8 + e.a, t * 0.1 * e.v) * V * 0.9); la.push((min(V, 330) * 0.5 * e.l * sin(q * 2.1 + bruit(q + e.a, 9, t * 0.12) * 3.2 + t * 0.16 * e.v) + cloche(X - mx, 230) * 60 * m.p * m.k) * D.k); }
        for (k = 0; k < N; k++) { var u = k / (N - 1) * 2 - 1, p = []; for (j = 0; j <= P; j++) p.push(-U + 2 * U * j / P, yc[j] + la[j] * u + (D.tr - 1) * D.main(j + k * 50 + n * 9) * 1.4); x.strokeStyle = D.entre(n % 2 ? 2 : 0, 1, k / (N - 1), 0.35 + 0.6 * abs(u)); x.beginPath(); D.courbe(x, p); x.stroke(); }
      });
      x.restore();
    };
  };
/*[/lignes]*/

/*[hachures]*/
  S.hachures = function (D) {          // des traits au crayon, tournés par un courant ; la souris les attire comme un aimant
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, C = 27 * D.k / Math.sqrt(D.n), nx = Math.ceil(w / C) + 1, ny = Math.ceil(h / C) + 1, B = [[], [], [], []], i, j, n, g, X, Y, a, q, l, dx, dy; x.lineWidth = 2.1 * D.e;
      for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) {
        n = j * 131 + i; X = (i + (j % 2) * 0.5 - 0.5) * C + D.j(n) * C * 0.22; Y = (j - 0.5) * C + D.j(n + 300) * C * 0.22; g = bruit(X * 0.0027, Y * 0.0027, t * 0.09); a = D.a + g * 4.4 + bruit(X * 0.009, Y * 0.009, 5 + t * 0.05) * 0.7; dx = X - m.x; dy = Y - m.y;
        q = cloche(hyp(dx, dy), 270) * m.p * m.k; if (q > 0.01) { var b = Math.atan2(dy, dx); a += tour(b - a, -PI / 2, PI / 2) * min(1, q * 1.5); } a += D.main(n) * 0.07 * D.tr; l = C * (0.3 + 0.42 * (0.5 + 0.5 * sin(g * 9 + t * 0.5)) + q * 0.35);
        B[g > 0.24 ? 1 : D.j(n + 77) > 0.93 ? 2 : 0].push(X - cos(a) * l, Y - sin(a) * l, X + cos(a) * l, Y + sin(a) * l);
      }
      B.forEach(function (P, c) { if (!P.length) return; x.strokeStyle = D.teinte(c); x.beginPath(); for (i = 0; i < P.length; i += 4) { x.moveTo(P[i], P[i + 1]); x.lineTo(P[i + 2], P[i + 3]); } x.stroke(); });
    };
  };
/*[/hachures]*/

/*[gribouillis]*/
  S.gribouillis = function (D) {       // un crayon invisible gribouille, sa ligne s'efface derrière lui
    var x = D.x, M = max(1, rond(2.2 * D.n)), L = [], i; for (i = 0; i < M; i++) L.push({ a: D.r() * 99, b: D.r() * 99, c: i % 4, v: 0.8 + 0.5 * D.r() });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, j;
      L.forEach(function (e, n) {
        var ou = function (s) { var R = (34 + 40 * bruit(s * 0.21, e.a)) * D.k, X = w * (0.5 + bruit(s * 0.11 + e.a, 1) * 0.95) + cos(s * 2.7) * R + sin(s * 1.13) * R * 0.8, Y = h * (0.5 + bruit(s * 0.11 + e.b, 4) * 0.95) + sin(s * 2.7) * R * 0.8 + cos(s * 1.9) * R * 0.5, q = cloche(hyp(X - m.x, Y - m.y), 260) * 0.5 * m.p * m.k; return [mele(X, m.x, q), mele(Y, m.y, q)]; };
        var s1 = t * 1.9 * e.v, N = 210, p = [], P = 0.085, k0 = Math.ceil((s1 - N * P) / P), q; for (j = k0; j * P < s1; j++) { q = ou(j * P); p.push(q[0] + D.main(j & 511) * 1.5 * D.tr, q[1] + D.main((j & 511) + 600) * 1.5 * D.tr); } q = ou(s1); p.push(q[0], q[1]);
        x.strokeStyle = D.c[e.c]; var T = 7; for (j = 0; j < T; j++) { var a = sol(p.length / 2 * j / T) * 2, b = min(p.length, sol(p.length / 2 * (j + 1) / T) * 2 + 4); x.globalAlpha = doux((j + 1) / 3.2); x.lineWidth = (1 + 2.1 * doux((j + 1) / 5)) * D.e; x.beginPath(); D.courbe(x, p.slice(a, b)); x.stroke(); }
      });
    };
  };
/*[/gribouillis]*/

/*[courbes]*/
  S.courbes = function (D) {           // les courbes de niveau d'un relief qui change ; la souris y fait pousser une colline
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, C = max(11, Math.sqrt(w * h / 6200)), nx = Math.ceil(w / C) + 2, ny = Math.ceil(h / C) + 2, Z = new Float32Array(nx * ny), i, j, n, f = 0.0034 / D.k, N = max(3, rond(11 * D.n)), vx = cos(D.a) * t * 0.03, vy = sin(D.a) * t * 0.03, a, b, c, d, v, k;
      for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { var X = i * C - C / 2, Y = j * C - C / 2; Z[j * nx + i] = bruit(X * f + vx, Y * f + vy, t * 0.05) + 0.34 * bruit(X * f * 2.6, Y * f * 2.6, t * 0.07 + 8) + cloche(hyp(X - m.x, Y - m.y), 230) * 0.75 * m.p * m.k; }
      for (k = 0; k < N; k++) {
        v = -0.66 + 1.45 * k / (N - 1 || 1); x.strokeStyle = D.entre(0, 1, k / N); x.globalAlpha = k % 4 ? 0.72 : 1; x.lineWidth = (k % 4 ? 1.1 : 2.3) * D.e; x.beginPath();
        for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
          n = j * nx + i; a = Z[n] - v; b = Z[n + 1] - v; c = Z[n + nx + 1] - v; d = Z[n + nx] - v; var s = (a > 0 ? 1 : 0) | (b > 0 ? 2 : 0) | (c > 0 ? 4 : 0) | (d > 0 ? 8 : 0); if (!s || s === 15) continue;
          var x0 = i * C - C / 2, y0 = j * C - C / 2, H = [x0 + C * a / (a - b), y0], R = [x0 + C, y0 + C * b / (b - c)], B = [x0 + C * d / (d - c), y0 + C], G = [x0, y0 + C * a / (a - d)], tr = function (p, q) { x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); };
          if (s === 1 || s === 14) tr(G, H); else if (s === 2 || s === 13) tr(H, R); else if (s === 4 || s === 11) tr(R, B); else if (s === 8 || s === 7) tr(B, G); else if (s === 3 || s === 12) tr(G, R); else if (s === 6 || s === 9) tr(H, B); else { tr(G, H); tr(R, B); }
        }
        x.stroke();
      }
    };
  };
/*[/courbes]*/

/*[fils]*/
  S.fils = function (D) {              // des cordes tendues, qu'une main pince de temps en temps ; la souris en joue
    var x = D.x, N = max(3, rond(borne(D.w / 74, 5, 30) * D.n)), L = [], i; for (i = 0; i < N; i++) L.push({ u: (i + 0.5 + 0.24 * D.z()) / N, d: 0.14 * D.z(), a: D.r() * 99, f: 7.5 + 5 * (i / N) + D.r(), q: 0.3 + 0.4 * D.r(), A: 0, t0: -99, c: i % 5 === 2 ? 1 : i % 7 === 4 ? 2 : 0, mx: null });
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m, ca = cos(D.a), sa = sin(D.a), U = (w * abs(ca) + h * abs(sa)) / 2, V = (w * abs(sa) + h * abs(ca)) / 2 + 6, mx = (m.x - w / 2) * ca + (m.y - h / 2) * sa, my = (m.y - h / 2) * ca - (m.x - w / 2) * sa;
      x.save(); x.translate(w / 2, h / 2); x.rotate(D.a);
      L.forEach(function (e, n) {
        var X0 = (e.u * 2 - 1) * U, lo = e.d * U * 0.5, ici = X0 + lo * (my / V), cote = mx > ici; if (m.p > 0.3 && m.k && e.cote !== undefined && cote !== e.cote) { e.A = borne(abs(m.vx) * 0.05, 7, 46) * m.k; e.t0 = t; e.q = borne((my / V + 1) / 2, 0.08, 0.92); } e.cote = m.p > 0.3 ? cote : undefined;
        var P = 5.5 + 5 * (0.5 + 0.5 * sin(e.a)), k = sol((t + e.a) / P), ta = (t + e.a) - k * P, A = (D.j(k * 7 + n) > 0.1 ? 15 * exp(-ta * 1.5) : 0) * D.tr + e.A * exp(-max(0, t - e.t0) * 1.35), o = A * sin((t) * e.f * TAU * 0.5), q = e.q, j, Y, pt = function (A) { x.beginPath(); for (j = 0; j <= 22; j++) { Y = j / 22; var g = Y < q ? Y / q : (1 - Y) / (1 - q); g = sin(g * PI / 2); x.lineTo(X0 + lo * (Y * 2 - 1) + A * g + bruit(e.a, t * 0.2 + Y) * 4 * sin(Y * PI) * D.tr, -V + 2 * V * Y); } };
        if (A > 0.6) { x.globalAlpha = 0.28; x.strokeStyle = D.c[e.c]; x.lineWidth = 1 * D.e; pt(A); x.stroke(); pt(-A); x.stroke(); pt(A * 0.5); x.stroke(); pt(-A * 0.5); x.stroke(); }
        x.globalAlpha = 1; x.strokeStyle = D.c[e.c]; x.lineWidth = (1.3 + (n % 4) * 0.5) * D.e; pt(o); x.stroke();
      });
      x.restore();
      function exp(v) { return Math.exp(v); }
    };
  };
/*[/fils]*/

/*[spirale]*/
  S.spirale = function (D) {
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(1, rond(3 * D.n)), cx = mele(w / 2, m.x, m.p * m.k * 0.45), cy = mele(h / 2, m.y, m.p * m.k * 0.45), R = hyp(max(cx, w - cx), max(cy, h - cy)) + 20, J = 120, i, j, e = borne(0.5 * D.e, 0.08, 0.92) * PI;
      x.fillStyle = D.teinte(1); x.fillRect(-2, -2, w + 4, h + 4); x.fillStyle = D.teinte(0); x.beginPath();
      var P = function (i, j, s) { var q = j / J, r = R * Math.pow(q, 1.6), a = -t * 0.55 + i * TAU / M + 5.2 * Math.log(1 + r / (70 * D.k)) + s * e / M + (bruit(i * 5 + s * 2, r * 0.008, t * 0.25) * 0.5 + D.j(i * 40 + j + s * 300) * 0.03) * D.tr * min(1, r / 60) / M; return [cx + cos(a) * r, cy + sin(a) * r]; };
      for (i = 0; i < M; i++) { x.moveTo(cx, cy); for (j = 1; j <= J; j++) { var p = P(i, j, 1); x.lineTo(p[0], p[1]); } for (j = J; j > 0; j--) { p = P(i, j, -1); x.lineTo(p[0], p[1]); } x.closePath(); } x.fill();
    };
  };
/*[/spirale]*/

/*[grille]*/
  S.grille = function (D) {            // un filet élastique que la souris enfonce
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, C = 46 * D.k / Math.sqrt(D.n), R = hyp(w, h) / 2 + C, K = Math.ceil(R / C), i, j, ca = cos(D.a), sa = sin(D.a), Q = {}, bx = w * (0.5 + 0.36 * sin(t * 0.31)), by = h * (0.5 + 0.34 * sin(t * 0.43 + 1)), fx = mele(bx, m.x, m.p * m.k), fy = mele(by, m.y, m.p * m.k), F = (52 + 46 * m.p * m.k) * D.tr;
      var P = function (i, j) { var n = i * 400 + j, p = Q[n]; if (p) return p; var X = i * C, Y = j * C, a = w / 2 + X * ca - Y * sa, b = h / 2 + X * sa + Y * ca, dx, dy, d, f; a += bruit(a * 0.004, b * 0.004, t * 0.16) * 34 * D.tr; b += bruit(a * 0.004 + 50, b * 0.004, t * 0.16) * 34 * D.tr; dx = a - fx; dy = b - fy; d = hyp(dx, dy) + 0.01; f = cloche(d, 300) * F * min(1, d / 60); return Q[n] = [a + dx / d * f, b + dy / d * f]; };
      x.lineWidth = 1.2 * D.e;
      for (i = -K; i <= K; i++) { var A = [], B = []; for (j = -K; j <= K; j++) { var p = P(i, j); A.push(p[0], p[1]); p = P(j, i); B.push(p[0], p[1]); } x.strokeStyle = D.teinte(i % 5 ? 0 : 1, i % 5 ? 0.75 : 1); x.beginPath(); D.courbe(x, A); D.courbe(x, B); x.stroke(); }
    };
  };
/*[/grille]*/

/*[cercles]*/
  S.cercles = function (D) {           // des ronds dans l'eau, tracés à la main ; un clic en fait naître
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(1, rond(3 * D.n)), i, j, k;
      var onde = function (X, Y, a, c, g) {
        for (k = 0; k < 4; k++) { var r = (a - k * 0.42) * 74 * D.k, q = a / 7; if (r < 4 || q > 1) continue; var p = []; for (j = 0; j < 26; j++) { var b = j * TAU / 26, l = r * (1 + bruit(cos(b) * 1.3 + g, sin(b) * 1.3, t * 0.3) * 0.13 * D.tr) + D.main(j + k * 30 + g) * 0.9 * D.tr; p.push(X + cos(b) * l, Y + sin(b) * l); } x.globalAlpha = sin(min(1, q * 1.02) * PI * 0.5 + PI / 2) * (1 - k * 0.17); x.strokeStyle = D.c[(c + k) % 3]; x.lineWidth = (2.6 - k * 0.4) * D.e; x.beginPath(); D.courbe(x, p, true); x.stroke(); }
      };
      for (i = 0; i < M; i++) { var P = 7, o = i * P / M, n = sol((t + o) / P); onde(w * (0.5 + 0.44 * D.j(n * 3 + i * 50)), h * (0.5 + 0.42 * D.j(n * 3 + 1 + i * 50)), (t + o) - n * P, n + i, n + i * 9); }
      if (m.k) m.clics.forEach(function (c, n) { onde(c.x, c.y, c.t * 1.7, n, n * 5 + 3); });
    };
  };
/*[/cercles]*/

/*[yeux]*/
  S.yeux = function (D) {              // des yeux partout, qui suivent la souris et clignent
    var x = D.x, N = D.combien(0.000017, 2, 60), L = [], i; for (i = 0; i < N; i++) L.push({ u: tour(0.5 + i * 0.7548776662, 0, 1), v: tour(0.4 + i * 0.569840291, 0, 1), k: 0.6 + 0.8 * D.r(), o: 0.35 * D.z(), a: D.r() * 99, c: i % 4 === 2 ? 1 : i % 4 === 3 ? 3 : 0, P: 2.6 + 4 * D.r() });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, j;
      L.forEach(function (e, n) {
        var k = 42 * D.k * e.k, X = (0.03 + 0.94 * e.u) * w + bruit(e.a, t * 0.1) * 16, Y = (0.05 + 0.9 * e.v) * h + bruit(e.a, 3, t * 0.1) * 16, q = tour(t + e.a, 0, e.P), cl = q < 0.2 ? abs(q / 0.1 - 1) : 1, T = function (i) { return D.main(n * 23 + i) * 0.9 * D.tr; }, dx = m.x - X, dy = m.y - Y, d = hyp(dx, dy) + 1, ra = t * 0.5 + bruit(e.a, t * 0.35) * 7, rx = mele(cos(ra) * 0.55, dx / d * min(1, d / 120), m.p * min(1, m.k)), ry = mele(sin(ra) * 0.4, dy / d * min(1, d / 120), m.p * min(1, m.k)), H = 0.56 * (0.06 + 0.94 * doux(cl));
        x.save(); x.translate(X, Y); x.rotate(e.o); x.beginPath(); x.moveTo(-k + T(1), T(2)); x.bezierCurveTo(-k * 0.5, -k * H * 1.45 + T(3), k * 0.5, -k * H * 1.45 + T(4), k + T(5), T(6)); x.bezierCurveTo(k * 0.5, k * H * 1.25 + T(7), -k * 0.5, k * H * 1.25 + T(8), -k + T(1), T(2)); x.closePath(); x.fillStyle = D.teinte(2); x.fill(); x.save(); x.clip();
        var co = cos(-e.o), si = sin(-e.o), ix = (rx * co - ry * si) * k * 0.46, iy = (rx * si + ry * co) * k * 0.27; x.fillStyle = D.teinte(e.c); x.beginPath(); x.arc(ix, iy, k * 0.42, 0, TAU); x.fill(); x.fillStyle = "#0a0a0f"; x.beginPath(); x.arc(ix * 1.12, iy * 1.12, k * 0.2, 0, TAU); x.fill(); x.fillStyle = "#fff"; x.beginPath(); x.arc(ix - k * 0.13, iy - k * 0.15, k * 0.075, 0, TAU); x.fill(); x.restore();
        x.strokeStyle = D.teinte(e.c); x.lineWidth = 2.6 * D.e; x.beginPath(); x.moveTo(-k + T(1), T(2)); x.bezierCurveTo(-k * 0.5, -k * H * 1.45 + T(3), k * 0.5, -k * H * 1.45 + T(4), k + T(5), T(6)); for (j = -2; j < 3; j++) { var a = j * 0.34, b = -k * H * 1.07 * (1 - 0.12 * j * j); x.moveTo(j * k * 0.3, b); x.lineTo(j * k * 0.3 + sin(a) * k * 0.3 + T(9 + j), b - cos(a) * k * 0.24 * (0.3 + 0.7 * cl)); } x.stroke(); x.restore();
      });
    };
  };
/*[/yeux]*/

/*[lettres]*/
  S.lettres = function (D) {           // un mot répété en lignes qui glissent, ses lettres dansent ; la souris les grossit
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, C = 96 * D.k, M = Math.ceil((abs(h * cos(D.a)) + abs(w * sin(D.a))) / (C * 0.96) / 2), U = (abs(w * cos(D.a)) + abs(h * sin(D.a))) / 2 + C, mot = (D.mot || "ORIGAMI") + " ", j, i, mx = (m.x - w / 2) * cos(D.a) + (m.y - h / 2) * sin(D.a), my = (m.y - h / 2) * cos(D.a) - (m.x - w / 2) * sin(D.a), la = [], T = 0;
      x.save(); x.translate(w / 2, h / 2); x.rotate(D.a); x.font = "700 " + C + "px " + D.police; x.textBaseline = "middle"; x.textAlign = "center"; for (i = 0; i < mot.length; i++) { la.push(x.measureText(mot[i]).width * 1.04 + 1); T += la[i]; }
      for (j = -M; j <= M; j++) {
        var s = j % 2 ? 1 : -1, v = tour(s * t * (16 + 7 * abs(D.j(j + 50))) + D.j(j + 90) * T, 0, T), X = -U - v, Y = j * C * 0.96, c = tour(j, 0, 4); i = 0; x.fillStyle = x.strokeStyle = D.teinte(c); x.lineWidth = 1.5 * D.e;
        while (X < U) { var l = la[i % la.length], gx = X + l / 2, q = cloche(hyp(gx - mx, Y - my), 210) * m.p * m.k, a = (bruit(gx * 0.006, j * 2, t * 0.5) * 0.34 + D.main(i * 3 + j * 40) * 0.016) * D.tr, e = 1 + bruit(gx * 0.005, j * 3, t * 0.4) * 0.2 * D.tr + q * 0.45; if (gx > -U - 60 && mot[i % la.length] !== " ") { x.save(); x.translate(gx, Y + bruit(gx * 0.004, j, t * 0.5) * C * 0.16 * D.tr); x.rotate(a); x.scale(e, e); if (abs(j) % 2) x.strokeText(mot[i % la.length], 0, 0); else x.fillText(mot[i % la.length], 0, 0); x.restore(); } X += l; i++; }
      }
      x.restore();
    };
  };
/*[/lettres]*/

/* ========== matières, calculées point par point ========== */

/*[gl]*/
  /* Une seule toile WebGL sert à tous ces décors, chacun recopie son image dans la sienne. Le code d'un décor rend la couleur du point p (en pixels de la
     page, depuis le coin en haut à gauche) ; taille, t, n, k, e, h, a comme dans D ; m : la souris (x, y, force) ; c0 à c3 les couleurs ; g le tirage.
     Sans WebGL (très vieux navigateur), ou tant que la carte graphique l'a repris (trop de pages ouvertes, ordinateur sans carte), un simple dégradé des
     mêmes couleurs prend la place. Peintre.va() : il peint. */
  var Peintre = (function () {
    var c = null, gl = null, mort = false, pret = {}, repris = 0, encore = 0, ne = 0, TETE = "#extension GL_OES_standard_derivatives:enable\nprecision highp float;uniform vec2 taille,place;uniform float px,haut,t,n,k,e,h,a,g;uniform vec3 m;uniform vec4 c0,c1,c2,c3;" +
      "float hz(vec3 p){p=fract(p*vec3(.1137,.0979,.1213));p+=dot(p,p.yzx+21.37);return fract((p.x+p.y)*p.z);}" +
      "float br(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);vec2 u=vec2(1.,0.);return mix(mix(mix(hz(i),hz(i+u.xyy),f.x),mix(hz(i+u.yxy),hz(i+u.xxy),f.x),f.y),mix(mix(hz(i+u.yyx),hz(i+u.xyx),f.x),mix(hz(i+u.yxx),hz(i+u.xxx),f.x),f.y),f.z)*2.-1.;}" +
      "float nu(vec3 p){float v=0.,q=.5;for(int i=0;i<5;i++){v+=q*br(p);p=p*2.03+vec3(11.3,7.1,3.7);p.xy=mat2(.8,.6,-.6,.8)*p.xy;q*=.5;}return v*1.25;}" +
      "float cl(float d,float r){d=clamp(d/r,-1.,1.);d=1.-d*d;return d*d;}vec2 tn(vec2 p,float b){float s=sin(b),c=cos(b);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}float net(float v){float w=fwidth(v)*.75+1e-5;return smoothstep(-w,w,v);}\n";
    function prend() {
      if (gl && !gl.isContextLost()) { if (repris && Date.now() - ne > 9000) repris = 0; return gl; }
      if (gl) { gl = null; pret = {}; } if (mort || Date.now() < encore) return null;      // repris : une nouvelle toile, mais pas à chaque image
      ne = Date.now(); if (repris++) encore = ne + Math.min(30000, 250 << repris);
      c = document.createElement("canvas"); c.width = c.height = 16; var o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
      try { gl = c.getContext("webgl", o) || c.getContext("experimental-webgl", o); } catch (e) {} if (!gl) { mort = true; return null; } if (gl.isContextLost()) { gl = null; return null; }
      gl.getExtension("OES_standard_derivatives"); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      c.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); if (ev.target === c) { gl = null; pret = {}; } }); return gl;
    }
    function machine(cle, code) {
      if (pret[cle]) return pret[cle]; var P = gl.createProgram(), f = function (s, q) { var S = P && gl.createShader(s); if (!S) { P = null; return; } gl.shaderSource(S, q); gl.compileShader(S); if (!gl.getShaderParameter(S, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("décor " + cle + " : " + gl.getShaderInfoLog(S)); gl.attachShader(P, S); };
      f(gl.VERTEX_SHADER, "attribute vec2 s;void main(){gl_Position=vec4(s,0.,1.);}"); f(gl.FRAGMENT_SHADER, TETE + code + "\nvoid main(){vec4 o=peins(vec2(gl_FragCoord.x,haut-gl_FragCoord.y)/px-place);o=clamp(o,0.,1.);gl_FragColor=vec4(o.rgb*o.a,o.a);}"); if (!P) return null; gl.bindAttribLocation(P, 0, "s"); gl.linkProgram(P);
      var M = { p: P, ok: gl.getProgramParameter(P, gl.LINK_STATUS), u: {} }; ["taille", "place", "px", "haut", "t", "n", "k", "e", "h", "a", "g", "m", "c0", "c1", "c2", "c3"].forEach(function (u) { M.u[u] = gl.getUniformLocation(P, u); }); if (gl.isContextLost()) return null; return pret[cle] = M;
    }
    var peintre = function (D, cle, fin, code) {
      var x = D.x, toile = x.canvas; code = code.join("\n");
      var simple = function () { var d = x.createLinearGradient(0, 0, D.w, D.h); for (var j = 0; j < 4; j++) d.addColorStop(j / 3, D.teinte(j, 0.7)); x.fillStyle = d; x.fillRect(0, 0, D.w, D.h); };
      return function (t) {
        var M = prend() && machine(cle, code);
        if (!M || !M.ok) return simple();
        var W = max(1, Math.ceil(toile.width * fin)), H = max(1, Math.ceil(toile.height * fin)), q = W / toile.width, u = M.u; if (c.width < W) c.width = W; if (c.height < H) c.height = H;
        gl.viewport(0, 0, W, H); gl.useProgram(M.p); gl.disable(gl.BLEND); gl.uniform2f(u.taille, D.w, D.h); gl.uniform2f(u.place, 0, D.dy); gl.uniform1f(u.px, D.q * q); gl.uniform1f(u.haut, H); gl.uniform1f(u.t, t); gl.uniform1f(u.n, D.n); gl.uniform1f(u.k, D.k); gl.uniform1f(u.e, D.e); gl.uniform1f(u.h, D.tr); gl.uniform1f(u.a, D.a); gl.uniform1f(u.g, ((D.d.g || 1) * 3.71) % 97); gl.uniform3f(u.m, D.m.x, D.m.y, D.m.p * D.m.k);
        for (var i = 0; i < 4; i++) { var C = D.ct[i % D.ct.length]; gl.uniform4f(u["c" + i], C.r / 255, C.g / 255, C.b / 255, C.a); }
        gl.drawArrays(gl.TRIANGLES, 0, 3); if (gl.isContextLost()) return simple(); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(c, 0, c.height - H, W, H, 0, 0, toile.width, toile.height); x.restore();
      };
    };
    peintre.va = function () { var g = prend(), S = g && g.createShader(g.VERTEX_SHADER); if (S) g.deleteShader(S); return !!S; }; O.peint = peintre.va; return peintre;
  })();
/*[/gl]*/

/*[encre gl]*/
  S.encre = function (D) { return Peintre(D, "encre", 0.6, [
    "vec4 peins(vec2 p){float T=t*.055;vec2 d=p-m.xy;float s=exp(-dot(d,d)/24000.)*m.z;vec2 q=(p-d*s*.55)/(430.*k)+g;",
    "vec2 r=vec2(nu(vec3(q*1.2,T)),nu(vec3(q*1.2+5.2,T*1.1)));vec2 u=vec2(nu(vec3(q+1.6*r+vec2(1.7,9.2),T*1.3)),nu(vec3(q+1.6*r+vec2(8.3,2.8),T*1.2)));",
    "float v=nu(vec3(q*1.1+2.*u,T))+(n-1.)*.3+s*.35,f=smoothstep(-.1,.1+.26*e,v);",
    "vec4 c=mix(c0,c1,smoothstep(.12,.62,length(u)));c=mix(c,c2,smoothstep(.2,.62,r.y)*.6);return vec4(c.rgb,f*c.a);}"
  ]); };
/*[/encre]*/

/*[fumee gl]*/
  S.fumee = function (D) { return Peintre(D, "fumee", 0.4, [
    "vec4 peins(vec2 p){vec2 q=p/(520.*k)+g,v=vec2(cos(a),sin(a))*t*.055,d=p-m.xy;float T=t*.045,s=exp(-dot(d,d)/20000.)*m.z;",
    "float w=nu(vec3(q*1.1-v,T)),f=nu(vec3(q*vec2(1.,1.6)+vec2(w*1.1,-w*.7)-v*1.7,T*1.4));",
    "float o=smoothstep(-.3,.75,f+(n-1.)*.35)*(1.-s*.9)*e;vec4 c=mix(c1,c0,smoothstep(-.35,.5,w+f*.4));return vec4(c.rgb,o*c.a);}"
  ]); };
/*[/fumee]*/

/*[marbre gl]*/
  S.marbre = function (D) { return Peintre(D, "marbre", 1, [
    "vec4 peins(vec2 p){float T=t*.035;vec2 d=p-m.xy;float s=exp(-dot(d,d)/20000.)*m.z;vec2 q=(p-d*s*.7)/(330.*k)+g;",
    "q+=vec2(nu(vec3(q*.55,T)),nu(vec3(q*.55+7.3,T*1.1)))*2.4*h;q+=vec2(br(vec3(q*1.7,T)),br(vec3(q*1.7+3.1,T)))*.22*h;",
    "float l=(length(q-g-vec2(1.9,1.2))+br(vec3(q*.9,T+4.))*.45)*5.2*n,i=floor(l),f=l-i,w=fwidth(l)*.8+1e-4;",
    "float A=mod(i,4.),B=mod(i+1.,4.);vec4 x=A<.5?c0:A<1.5?c1:A<2.5?c2:c3,y=B<.5?c0:B<1.5?c1:B<2.5?c2:c3;",
    "float b=.5+.32*br(vec3(q*1.3,9.));return mix(x,y,smoothstep(b-w,b+w,f));}"
  ]); };
/*[/marbre]*/

/*[degrade gl]*/
  S.degrade = function (D) { return Peintre(D, "degrade", 1, [
    "vec4 peins(vec2 p){float T=t*.06;vec2 d=p-m.xy;float s=exp(-dot(d,d)/60000.)*m.z;vec2 q=p/(760.*k)+g;q+=vec2(br(vec3(q*1.3,T)),br(vec3(q*1.3+4.,T)))*.55-d*s*.0006;",
    "vec4 c=mix(c0,c1,smoothstep(-.42,.42,br(vec3(q*1.1,T*1.2))));c=mix(c,c2,smoothstep(.02,.72,br(vec3(q*1.2+vec2(7.,2.),T*1.1))+s*.3));c=mix(c,c3,smoothstep(.06,.75,br(vec3(q*1.25+vec2(3.,11.),T))));",
    "c.rgb+=(hz(vec3(floor(gl_FragCoord.xy),floor(t*9.)))-.5)*.13*e;return c;}"
  ]); };
/*[/degrade]*/

/*[caustiques gl]*/
  S.caustiques = function (D) { return Peintre(D, "caustiques", 0.7, [
    "float ca(vec2 q,float T){vec2 i=floor(q),f=q-i;float d=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));float r=hz(vec3(i+o,1.)),s=hz(vec3(i+o,2.));vec2 v=o+.5+.42*vec2(sin(T+r*6.28),cos(T*1.1+s*6.28))-f;d=min(d,dot(v,v));}return sqrt(d);}",
    "vec4 peins(vec2 p){vec2 d=p-m.xy;float l=length(d)+1.,s=cl(l,260.)*m.z;vec2 q=(p+d/l*sin(l*.06-t*5.)*16.*s)/(105.*k/sqrt(n))+g;q+=vec2(br(vec3(q*.35,t*.13)),br(vec3(q*.35+6.,t*.13)))*1.5;",
    "float v=ca(q,t*.75),u=ca(q*1.45+3.,t*.62),f=pow(clamp(v*1.02,0.,1.),3.4)+pow(clamp(u*1.02,0.,1.),4.2)*.6;f*=e;",
    "vec4 c=mix(c1,c0,clamp(f*1.3+.12*br(vec3(q*.3,t*.1)),0.,1.));return vec4(mix(c.rgb,c2.rgb,smoothstep(.55,1.25,f)),c.a);}"
  ]); };
/*[/caustiques]*/

/*[lave gl]*/
  S.lave = function (D) { return Peintre(D, "lave", 0.8, [
    "vec4 peins(vec2 p){float v=0.;vec3 b=vec3(0.);p+=vec2(br(vec3(p*.006,t*.2)),br(vec3(p*.006+9.,t*.2)))*9.*h;for(int i=0;i<16;i++){float f=float(i);if(f>=8.*n+1.)break;vec3 s=vec3(hz(vec3(f,g,1.)),hz(vec3(f,g,2.)),hz(vec3(f,g,3.)));",
    "vec2 o=vec2(taille.x*(.5+.47*sin(t*(.07+.09*s.x)+s.y*6.28+f)),taille.y*(.5+.66*sin(t*(.14+.13*s.z)+s.x*6.28+f*2.)));if(f<.5)o=mix(o,m.xy,min(1.,m.z));float r=(34.+84.*s.y)*k;vec2 d=p-o;float w=r*r/(dot(d,d)+1.);v+=w;b+=w*(s.z<.4?c1.rgb:s.z<.8?c0.rgb:c2.rgb);}",
    "b/=v;float f=net(log(v));b=mix(b*.72,b,smoothstep(1.,1.5,v));b=mix(b,vec3(1.),smoothstep(3.,9.,v)*.35);return vec4(b,f*c0.a);}"
  ]); };
/*[/lave]*/

/*[aurore gl]*/
  S.aurore = function (D) { return Peintre(D, "aurore", 0.5, [
    "vec4 peins(vec2 p){float X=p.x/(560.*k)+g,T=t*.07,o=0.;vec3 b=vec3(0.);X+=(p.x-m.x)*cl(p.x-m.x,300.)*m.z*.0009;for(int i=0;i<4;i++){float f=float(i);if(f>=3.*n)break;",
    "float y=taille.y*(.78-.14*f+.42*nu(vec3(X*.62+f*5.,T,f*3.))),d=y-p.y,r=.5+.5*br(vec3(X*21.+nu(vec3(X*1.6,T*1.4,f))*9.,T*2.6,f)),q=.35+.65*(.5+.5*br(vec3(X*2.3,T*1.7,f+7.)));",
    "float I=smoothstep(-16.,14.,d)*exp(-max(d,0.)/(taille.y*(.1+.3*r)))*(.3+.7*r)*q*e;b+=I*mix(mix(c0.rgb,c2.rgb,f*.16),c1.rgb,clamp(d/(taille.y*.48),0.,1.));o+=I;}",
    "b/=max(o,1e-4);return vec4(b,(1.-exp(-o*1.5))*c0.a);}"
  ]); };
/*[/aurore]*/

/*[flammes gl]*/
  S.flammes = function (D) { return Peintre(D, "flammes", 0.6, [
    "vec4 peins(vec2 p){float y=(taille.y-p.y)/min(taille.y,620.*k);vec2 q=p/(150.*k)+g;float v=(p.x-m.x)*cl(p.x-m.x,240.)*m.z;q.x+=v*.005*y+.25*sin(t*.9+y*3.)*y*h;",
    "float f=nu(vec3(q.x*1.15,q.y*.72+t*1.35,t*.3)),u=nu(vec3(q.x*2.3+f,q.y*1.3+t*2.1,t*.5)),l=.5+.5*br(vec3(q.x*.5,t*.5,3.));",
    "float s=.78*n+.35*(l-.5)+f*.62+u*.3-y*(1.15+.35*(1.-l))+m.z*.35*cl(p.x-m.x,150.);",
    "vec4 c=mix(c1,c0,smoothstep(.1,.42,s));c=mix(c,c3,smoothstep(.42,.78,s));c.rgb=mix(c.rgb,c2.rgb,smoothstep(.85,1.25,s));return vec4(c.rgb,smoothstep(.02,.14+.1*e,s)*c.a);}"
  ]); };
/*[/flammes]*/

/*[rideau gl]*/
  S.rideau = function (D) { return Peintre(D, "rideau", 1, [
    "vec4 peins(vec2 p){float Y=p.y/taille.y,X=p.x/(86.*k),s=cl(p.x-m.x,230.)*m.z*smoothstep(0.,.5,Y);",
    "float b=br(vec3(X*.16,Y*.8,t*.2))*1.1*h*smoothstep(0.,1.,Y)+(p.x-m.x)*s*.0035+sin(t*.7+X*.25)*.12*h*Y,u=X*n+b+br(vec3(X*.42*n,1.5,g))*1.1;",
    "float w=br(vec3(floor(u*.5),2.,g)),q=u*3.9+.55*sin(u*2.1+Y*.9+w),d=cos(q)+.34*cos(q*2.03+1.+Y*.6),z=sin(q);",
    "float bas=taille.y-16.-7.*z*h,l=.5+.36*d+.1*br(vec3(u*6.,Y*2.,1.));l*=.62+.38*smoothstep(0.,.16,Y);l*=.86+.14*(1.-Y);l=clamp(l,0.,1.);",
    "vec3 c=mix(c1.rgb,c0.rgb,l*l*(3.-2.*l));c=mix(c,c2.rgb,smoothstep(.8,1.,l)*.3*e);",
    "float fr=step(bas-30.*e,p.y),fi=.55+.45*sin(p.x*1.5/k+sin(t+p.x*.05)*2.);c=mix(c,c3.rgb*(.35+.65*l)*(.6+.4*fi),fr);",
    "float ga=smoothstep(bas-34.*e,bas-32.*e,p.y)*(1.-fr);c=mix(c,c3.rgb*.5,ga);return vec4(c,smoothstep(bas+1.+fi*3.,bas-1.+fi*3.,p.y)*c0.a);}"
  ]); };
/*[/rideau]*/

/*[damier gl]*/
  S.damier = function (D) { return Peintre(D, "damier", 1, [
    "vec4 peins(vec2 p){vec2 d=p-m.xy;float l=length(d)+.01,s=cl(l,300.)*m.z;vec2 c=taille*.5,q=tn(p-d*s*.52-c,-a)/(70.*k/sqrt(n));",
    "q+=vec2(br(vec3(q*.21+g,t*.13)),br(vec3(q*.21+g+9.,t*.13)))*2.3*h+vec2(t*.1,0.);vec2 v=sin(q*3.14159);return mix(c1,c0,net(v.x*v.y));}"
  ]); };
/*[/damier]*/

/*[rayures gl]*/
  S.rayures = function (D) { return Peintre(D, "rayures", 1, [
    "vec4 peins(vec2 p){vec2 d=p-m.xy;float s=cl(length(d),280.)*m.z;vec2 q=tn(p-taille*.5,-a)/(300.*k)+g;",
    "float v=q.y*6.*n+br(vec3(q*vec2(.9,.6),t*.13))*3.1*h+br(vec3(q*2.1,t*.17+5.))*.55*h+s*2.2,f=abs(fract(v)-.5)*2.,w=.5+.24*br(vec3(q*1.1,t*.1+9.));",
    "float i=mod(floor(v+.5),3.);vec4 c=i<.5?c0:i<1.5?c2:c0;return mix(c1,c,net(f-1.+w*e));}"
  ]); };
/*[/rayures]*/

/*[moire gl]*/
  S.moire = function (D) { return Peintre(D, "moire", 1, [
    "vec4 peins(vec2 p){p+=vec2(br(vec3(p*.004,t*.1)),br(vec3(p*.004+7.,t*.1)))*9.*h;vec2 c=taille*.5,A=c+vec2(sin(t*.19),cos(t*.23))*taille*.2,B=mix(c+vec2(sin(t*.27+2.),cos(t*.17+1.))*taille*.26,m.xy,min(1.,m.z));float r=3.14159/(8.5*k/n);",
    "float u=sin(length(p-A)*r),v=sin(length(p-B)*r*1.035),f=net(u+1.-1.05*e)*net(v+1.-1.05*e);f=max(f,0.);vec4 o=mix(c0,c1,.5+.5*sin(length(p-B)*.008-t*.5));return vec4(o.rgb,f*o.a);}"
  ]); };
/*[/moire]*/

/*[trame gl]*/
  S.trame = function (D) { return Peintre(D, "trame", 1, [
    "vec4 peins(vec2 p){float C=15.*k/sqrt(n),b=a+.27;vec2 q=tn(p,-b)/C,i=floor(q)+.5,P=tn(i*C,b);float s=cl(length(P-m.xy),240.)*m.z;",
    "float v=.46+.85*nu(vec3(P/560.+g,t*.085))+s*.55,w=.5+.9*nu(vec3(P/700.+g+5.,t*.07)),r=clamp(v,0.,1.08)*.66*e;",
    "vec2 o=vec2(hz(vec3(i,1.)),hz(vec3(i,2.)))-.5;vec4 c=mix(c0,c1,smoothstep(.35,.65,w));return vec4(c.rgb,net(r-length(q-i-o*.16*h))*c.a*step(.04,r));}"
  ]); };
/*[/trame]*/

/*[vitrail gl]*/
  S.vitrail = function (D) { return Peintre(D, "vitrail", 1, [
    "vec4 peins(vec2 p){vec2 q=p/(118.*k/sqrt(n))+g,i=floor(q),f=q-i,b,r0;float d=9.;vec2 ib;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(float(x),float(y));vec2 z=vec2(hz(vec3(i+o,1.)),hz(vec3(i+o,2.)));vec2 r=o+.5+.4*sin(t*.35*h+6.28*z)-f;float l=dot(r,r);if(l<d){d=l;b=r;ib=i+o;}}",
    "float e1=9.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 o=vec2(float(x),float(y));vec2 z=vec2(hz(vec3(i+o,1.)),hz(vec3(i+o,2.)));vec2 r=o+.5+.4*sin(t*.35*h+6.28*z)-f,u=r-b;if(dot(u,u)>1e-4)e1=min(e1,dot(.5*(b+r),normalize(u)));}",
    "float z=hz(vec3(ib,3.)),s=hz(vec3(ib,4.));vec4 c=z<.36?c0:z<.64?c1:z<.84?c2:c3;vec2 ce=(q+b-g)*118.*k/sqrt(n);float l=.62+.3*sin(t*(.4+s)+s*40.)+.5*cl(length(ce-m.xy),230.)*m.z+.12*nu(vec3(q*3.,s*9.));",
    "c.rgb=mix(c.rgb*.22,c.rgb,clamp(l,0.,1.));c.rgb+=max(0.,l-1.)*.5;return mix(vec4(.03,.03,.05,1.),c,net(e1-.035*e));}"
  ]); };
/*[/vitrail]*/

/*[kaleidoscope gl]*/
  S.kaleidoscope = function (D) { return Peintre(D, "kaleidoscope", 0.8, [
    "vec4 peins(vec2 p){vec2 c=mix(taille*.5,m.xy,min(1.,m.z)*.35);p-=c;float r=length(p)/(260.*k),N=floor(6.*n+.5),b=atan(p.y,p.x)+t*.05+a,o=3.14159/max(N,2.);b=abs(mod(b,2.*o)-o);vec2 q=vec2(cos(b),sin(b))*r*1.6;",
    "q+=vec2(t*.09,-t*.07)+g;q+=vec2(br(vec3(q*1.1,t*.1)),br(vec3(q*1.1+4.,t*.1)))*.8*h;float v=br(vec3(q*1.5,t*.12)),u=br(vec3(q*2.7+8.,t*.1)),l=v*5.5+u*2.,i=floor(l),f=l-i,w=fwidth(l)*.8;",
    "float A=mod(i,4.),B=mod(i+1.,4.);vec4 x=A<.5?c0:A<1.5?c1:A<2.5?c2:c3,y=B<.5?c0:B<1.5?c1:B<2.5?c2:c3;return mix(x,y,smoothstep(.5-w,.5+w,f));}"
  ]); };
/*[/kaleidoscope]*/

/* ========== écrans ========== */

/*[neigetele gl]*/
  S.neigetele = function (D) { return Peintre(D, "neigetele", 1, [
    "vec4 peins(vec2 p){float T=floor(t*17.),b=br(vec3(p.y*.004,t*.8,1.)),s=smoothstep(.45,.6,br(vec3(p.y*.011-t*1.9,T*.15,2.)));p.x+=s*26.*h*(hz(vec3(floor(p.y/3.),T,5.))-.3);vec2 q=floor(p/vec2(3.1,2.)/k);",
    "float v=hz(vec3(q,T)),l=.84+.16*sin(p.y*3.14159/1.5),r=exp(-pow((fract(p.y/taille.y*.7-t*.09)-.5)*7.,2.));v=pow(v,1.7-.6*b)*l+r*.16+s*.25+.35*cl(length(p-m.xy),200.)*m.z;vec4 c=mix(c1,c0,clamp(v,0.,1.));",
    "float z=hz(vec3(floor(q.x/9.),q.y,T));c.rgb=mix(c.rgb,hz(vec3(q.y,T,3.))<.5?c2.rgb:c3.rgb,step(.994,z));return vec4(c.rgb,c.a*min(1.,e));}"
  ]); };
/*[/neigetele]*/

/*[cathodique gl]*/
  S.cathodique = function (D) { return Peintre(D, "cathodique", 1, [
    "vec4 peins(vec2 p){vec2 u=p/taille*2.-1.;float l=.5+.5*sin(p.y*3.14159/(2.*k)),b=exp(-pow((fract(p.y/taille.y*.75-t*.12)-.5)*5.,2.)),v=smoothstep(.55,1.55,length(u*vec2(.95,1.05))),f=.03*sin(t*41.)*h+.03*br(vec3(t*9.,1.,1.))*h;",
    "float o=clamp(l*.3*e+v*.8+f,0.,1.),z=b*.16+.16*cl(length(p-m.xy),220.)*m.z;float s=clamp(o+z,0.,1.);return vec4(mix(c1.rgb,c0.rgb,z/max(s,1e-3)),s);}"
  ]); };
/*[/cathodique]*/

/*[glitch]*/
  S.glitch = function (D) {            // l'image se dérègle par à-coups, puis se calme : des tranches de couleur sautent d'un cran
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, T = sol(t * 13), i, n, y, e, l, X, calme = D.fige ? 0.3 : bruit(T * 0.045, 3) + 0.3 * D.n - 0.34 + m.p * m.k * 0.3, H = function (i) { return D.j(T * 31 + i); };
      if (calme < 0) { if (D.j(T) > 0.82) { y = h * abs(H(1)); x.fillStyle = D.teinte(sol(abs(H(2)) * 3)); x.fillRect(0, y, w, 1.5 * D.e); } return; }
      n = rond((5 + 16 * min(1, calme * 2.4)) * D.n); x.globalCompositeOperation = "screen";
      for (i = 0; i < n; i++) {
        y = h * (H(i * 7) * 0.5 + 0.5); e = Math.pow(abs(H(i * 7 + 1)), 4) * 70 * D.k + 2; if (m.p * m.k > 0.2 && i % 3 === 0) y = m.y + H(i * 7 + 2) * 70; l = w * (0.06 + 0.9 * Math.pow(abs(H(i * 7 + 3)), 1.6)); X = H(i * 7 + 4) * w * 0.5 + w / 2 - l / 2; var d = H(i * 7 + 5) * 16 * D.k;
        x.fillStyle = D.teinte(0, 0.85); x.fillRect(X - d, y, l, e); x.fillStyle = D.teinte(1, 0.85); x.fillRect(X + d, y + 1, l, e); if (i % 4 === 0) { x.fillStyle = D.teinte(2, 0.9); x.fillRect(X + l * 0.2, y + e * 0.3, l * 0.4, max(1, e * 0.3)); }
        if (i % 5 === 1) for (var j = 0; j < 9; j++) { x.fillStyle = D.teinte(j % 4, abs(H(i + j * 3))); x.fillRect(X + j * 12 * D.k, y + e + 3, 11 * D.k, 7 * D.k); }
      }
    };
  };
  S.glitch.t0 = 16.05;
/*[/glitch]*/

/* ========== nature ========== */

/*[vagues]*/
  S.vagues = function (D) {            // une mer découpée dans du papier
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(2, rond(6 * D.n)), sens = cos(D.a) < 0 ? -1 : 1, i, X, q, Y, L = 118 * D.k;
      for (i = 0; i < M; i++) {
        q = i / (M - 1 || 1); var A = (15 + 16 * q) * D.e, l = L * (0.72 + 0.6 * q), base = h * mele(0.3, 0.88, q), pts = [], f = t * (0.34 + 0.3 * q) * sens + i * 1.7;
        for (X = -20; X <= w + 30; X += 10) { var a = X / l * TAU * 0.5 - f * 1.6, c = abs(sin(a * 0.5 + 0.4 * sin(a * 0.5))); Y = base + bruit(X * 0.0026 + i * 5, t * 0.16) * 46 * D.e - (1 - c) * (1 - c) * A * 2.1 - A * 0.3 * sin(a * 0.31 + i) - cloche(X - m.x, 190) * 40 * m.p * m.k * (0.3 + q); pts.push(X, Y); }
        x.fillStyle = "rgba(0,0,0,.16)"; x.beginPath(); for (X = 0; X < pts.length; X += 2) x.lineTo(pts[X] + 2, pts[X + 1] - 5); x.lineTo(w + 30, h + 20); x.lineTo(-20, h + 20); x.fill();
        x.fillStyle = D.entre(0, 1, q); x.beginPath(); for (X = 0; X < pts.length; X += 2) x.lineTo(pts[X], pts[X + 1]); x.lineTo(w + 30, h + 20); x.lineTo(-20, h + 20); x.fill();
        x.strokeStyle = D.teinte(2, 0.35 + 0.5 * q); x.lineWidth = (1 + 1.5 * q) * D.e; x.beginPath(); for (X = 0; X < pts.length; X += 2) x.lineTo(pts[X], pts[X + 1] + 1); x.stroke();
      }
    };
  };
/*[/vagues]*/

/*[ecailles]*/
  S.ecailles = function (D) {          // les vagues japonaises en éventail (seigaiha), qui respirent
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, R = 58 * D.k / Math.sqrt(D.n), nx = Math.ceil(w / (R * 2)) + 2, ny = Math.ceil(h / (R * 0.5)) + 4, i, j, k;
      for (j = -1; j < ny; j++) for (i = -1; i < nx; i++) {
        var X = (i + (j & 1 ? 0.5 : 0)) * R * 2, Y = j * R * 0.5, s = bruit(X * 0.004, Y * 0.004, t * 0.22), q = cloche(hyp(X - m.x, Y - m.y), 200) * m.p * m.k, d = (s * 15 + sin(t * 0.9 + X * 0.01 + Y * 0.013) * 5) * D.tr - q * 24, n = j * 57 + i, l = n % 7 === 3 ? 2 : 0;
        for (k = 0; k < 5; k++) { x.fillStyle = k % 2 ? D.teinte(1) : l && k < 2 ? D.teinte(2) : D.ombre(0, borne(s * 0.5 + q * 0.3, -0.4, 0.4)); x.beginPath(); x.arc(X, Y + R * 0.9 + d, R * (1.02 - k * 0.21 * (1 + 0.16 * (D.e - 1)) + 0.012 * D.main(n + k) * D.tr), PI, TAU); x.lineTo(X + R, Y + R * 2.2 + d); x.lineTo(X - R, Y + R * 2.2 + d); if (k) { x.beginPath(); x.arc(X, Y + R * 0.9 + d, R * (1.02 - k * 0.21 + 0.01 * D.main(n + k) * D.tr), 0, TAU); } x.fill(); }
      }
    };
  };
/*[/ecailles]*/

/*[bulles]*/
  S.bulles = function (D) {            // des bulles de savon ; celle que la souris touche éclate
    var x = D.x, N = D.combien(0.00003, 6, 60), L = [], i; for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), r: 9 + 44 * Math.pow(D.r(), 2), a: D.r() * 99, s: 0.7 + 0.6 * D.r(), c: i % 2, e: -9 });
    var bulle = function (c, r) { var T = r * D.q > 34 ? 200 : r * D.q > 15 ? 84 : 40; return D.feuille("bulle" + c + "-" + T, T, T, function (x) { x.scale(T / 200, T / 200); var g = x.createRadialGradient(100, 100, 55, 100, 100, 97); g.addColorStop(0, D.teinte(c, 0.02)); g.addColorStop(0.7, D.teinte(c, 0.16)); g.addColorStop(0.9, D.teinte(1 - c, 0.5)); g.addColorStop(0.97, D.teinte(2, 0.9)); g.addColorStop(1, D.teinte(2, 0)); x.fillStyle = g; x.fillRect(0, 0, 200, 200); x.strokeStyle = D.teinte(2, 0.85); x.lineWidth = 8; x.lineCap = "round"; x.beginPath(); x.arc(100, 100, 72, 3.6, 4.5); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(100, 100, 74, 4.75, 4.85); x.stroke(); x.strokeStyle = D.teinte(3, 0.4); x.lineWidth = 7; x.beginPath(); x.arc(100, 100, 74, 0.5, 1.5); x.stroke(); }); };
    return function (t) {
      var w = D.w, h = D.h, m = D.m, j;
      L.forEach(function (e, n) {
        var r = e.r * D.k, H = h + r * 4, v = (16 + 360 / (e.r + 8)) * e.s, Y = h + r * 2 - tour(e.v * H + t * v, 0, H), X = e.u * w + bruit(e.a, t * 0.16) * 110 + sin(t * 0.8 + e.a) * 12, d = hyp(X - m.x, Y - m.y), q = 1 + 0.035 * sin(t * 3 + e.a), p = t - e.e;
        if (m.k && m.p > 0.4 && d < r + 3 && p > 1.2) { e.e = t; e.X = X; e.Y = Y; p = 0; }
        if (p >= 0 && p < 1.1) { if (p < 0.34) { x.strokeStyle = D.teinte(2, 1 - p * 2.9); x.lineWidth = 1.6; x.beginPath(); for (j = 0; j < 11; j++) { var a = j * TAU / 11 + e.a, l = r * (0.92 + p * 1.9); x.moveTo(e.X + cos(a) * l, e.Y + sin(a) * l); x.lineTo(e.X + cos(a) * (l + r * 0.22), e.Y + sin(a) * (l + r * 0.22)); } x.stroke(); } return; }
        x.drawImage(bulle(e.c, r), X - r * q, Y - r / q, r * 2 * q, r * 2 / q);
      });
    };
  };
/*[/bulles]*/

/*[pluie]*/
  S.pluie = function (D) {             // la pluie ; la souris est un parapluie
    var x = D.x, N = D.combien(0.00042, 60, 700), L = [], i; for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), p: 0.3 + 0.7 * D.r(), c: i % 9 === 4 ? 1 : 0 });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, v = 620, ang = borne(sin(-D.a), -0.8, 0.8) * 0.55 + bruit(t * 0.15) * 0.09, tx = Math.tan(ang), R = 74 * m.p * min(1.4, m.k), P = [[], []], G = [], i, e, W = w + abs(tx) * h + 60;
      for (i = 0; i < N; i++) {
        e = L[i]; var l = (11 + 20 * e.p) * D.k, H = h + 40, T = e.v * H + t * v * e.p, k = sol(T / H), Y = T - k * H - 20, X0 = tour(e.u + k * 0.618, 0, 1) * W - (tx > 0 ? abs(tx) * h : 0) - 30, X = X0 + tx * Y;
        if (R > 4) { var X1 = X0 + tx * m.y, dx = X1 - m.x; if (abs(dx) < R) { var toit = m.y - Math.sqrt(R * R - dx * dx) * 0.8; if (Y > toit) { if (Y < toit + 60 * e.p) G.push(X0 + tx * toit, toit, (Y - toit) / 60 / e.p); if (Y > toit) continue; } } }
        P[e.c].push(X, Y, X - tx * l, Y - l); if (Y > h - 34 * e.p) G.push(X0 + tx * (h - 4), h - 3, (Y - h + 34 * e.p) / 34 / e.p);
      }
      P.forEach(function (p, c) { x.strokeStyle = D.teinte(c, 0.72); x.lineWidth = 1.35 * D.e; x.beginPath(); for (i = 0; i < p.length; i += 4) { x.moveTo(p[i], p[i + 1]); x.lineTo(p[i + 2], p[i + 3]); } x.stroke(); });
      x.strokeStyle = D.teinte(2, 0.75); x.lineWidth = 1.1 * D.e; x.beginPath(); for (i = 0; i < G.length; i += 3) { var q = G[i + 2], r = 2 + 6 * q; x.moveTo(G[i] - r, G[i + 1] - 7 * q * (1 - q) * 3); x.lineTo(G[i] - r - 2, G[i + 1] - 7 * q * (1 - q) * 3 - 2); x.moveTo(G[i] + r, G[i + 1] - 7 * q * (1 - q) * 3); x.lineTo(G[i] + r + 2, G[i + 1] - 7 * q * (1 - q) * 3 - 2); } x.stroke();
      if (R > 8) { x.save(); x.translate(m.x, m.y); x.rotate(borne(m.vx * 0.0004, -0.3, 0.3)); x.globalAlpha = m.p; x.strokeStyle = D.teinte(2); x.lineWidth = 3 * D.e; x.beginPath(); x.moveTo(0, -R * 0.7); x.lineTo(0, R * 0.5); x.arc(-R * 0.1, R * 0.5, R * 0.1, 0, PI); x.stroke(); for (i = 0; i < 6; i++) { var a = PI + i * PI / 6, b = a + PI / 6, f = function (a) { return [cos(a) * R, sin(a) * R * 0.8]; }, A = f(a), B = f(b); x.fillStyle = D.teinte(i % 2 ? 1 : 3); x.beginPath(); x.moveTo(0, -R * 0.82); x.quadraticCurveTo(A[0] * 0.75, -R * 0.78, cos(a) * R, 0); x.quadraticCurveTo((cos(a) + cos(b)) * R / 2, -R * 0.13, cos(b) * R, 0); x.quadraticCurveTo(B[0] * 0.75, -R * 0.78, 0, -R * 0.82); x.fill(); } x.restore(); }
    };
  };
/*[/pluie]*/

/*[neige]*/
  S.neige = function (D) {
    var x = D.x, N = D.combien(0.0003, 40, 620), L = [], i, cx = 0; for (i = 0; i < N; i++) { var p = Math.pow(D.r(), 1.8); L.push({ u: D.r(), v: D.r(), p: p, a: D.r() * 99, c: D.r() < 0.16 ? 1 : 0, s: D.r() < 0.5 ? -1 : 1 }); }
    var cristal = function (c) { return D.feuille("cristal" + c, 64, 64, function (x) { x.translate(32, 32); x.strokeStyle = D.teinte(c); x.lineWidth = 3; x.lineCap = "round"; x.beginPath(); for (var j = 0; j < 6; j++) { x.rotate(PI / 3); x.moveTo(0, 0); x.lineTo(0, -28); x.moveTo(0, -14); x.lineTo(7, -22); x.moveTo(0, -14); x.lineTo(-7, -22); } x.stroke(); }); };
    return function (t, dt) {
      var w = D.w, h = D.h, m = D.m, i, e, X, Y, r, d, f; cx += (m.p * m.k * borne(m.vx, -900, 900) * 0.25 + sin(-D.a) * 40) * (dt || 0);
      for (i = 0; i < N; i++) {
        e = L[i]; X = tour(e.u * w + cx * (0.3 + e.p) + bruit(e.a, t * 0.18) * 90 + sin(t * 0.9 + e.a) * 9, -14, w + 14); Y = tour(e.v * h + t * (17 + 46 * e.p), -14, h + 14); d = hyp(X - m.x, Y - m.y) + 1; f = cloche(d, 130) * 46 * m.p * m.k; X += (X - m.x) / d * f; Y += (Y - m.y) / d * f; r = (1 + 4.2 * e.p) * D.k;
        x.globalAlpha = 0.4 + 0.6 * e.p; if (e.p > 0.66) { x.save(); x.translate(X, Y); x.rotate(t * 0.4 * e.s + e.a); x.drawImage(cristal(e.c), -r * 2.4, -r * 2.4, r * 4.8, r * 4.8); x.restore(); } else { x.fillStyle = D.c[e.c]; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); }
      }
    };
  };
/*[/neige]*/

/*[petales]*/
  S.petales = function (D) {           // des pétales et des plumes qui tombent en se balançant
    var x = D.x, N = D.combien(0.00006, 8, 130), L = [], i; for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), k: 0.6 + 0.9 * D.r(), a: D.r() * 99, s: 0.7 + 0.6 * D.r(), c: i % 3, g: i % 4 === 1 ? 1 : 0, f: D.r() * TAU });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, vx = sin(-D.a) * 34;
      L.forEach(function (e) {
        var k = 15 * D.k * e.k, b = t * 1.15 * e.s + e.f, X = tour(e.u * w + vx * t + sin(b) * 46 * e.k, -40, w + 40), Y = tour(e.v * (h + 80) + t * 30 * e.s + cos(b * 2) * 9, 0, h + 80) - 40, d = hyp(X - m.x, Y - m.y) + 1, f = cloche(d, 190) * 80 * m.p * m.k, ro = sin(b + 0.5) * 0.9 + e.a, pl = cos(t * 1.3 * e.s + e.a); X += (X - m.x) / d * f; Y += (Y - m.y) / d * f;
        x.save(); x.translate(X, Y); x.rotate(ro);
        if (e.g) { x.strokeStyle = D.ombre(e.c, -0.1); x.fillStyle = D.teinte(e.c, 0.92); x.beginPath(); x.moveTo(-k * 2.2, 0); x.bezierCurveTo(-k, -k * 0.75 * (0.6 + 0.4 * pl), k * 1.2, -k * 0.6, k * 2, -k * 0.1); x.bezierCurveTo(k * 1.3, k * 0.34, -k, k * 0.5 * (0.6 + 0.4 * pl), -k * 2.2, 0); x.fill(); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-k * 2.9, k * 0.1); x.quadraticCurveTo(0, -k * 0.16, k * 1.8, -k * 0.1); for (var j = -3; j < 4; j++) { x.moveTo(j * k * 0.45, -k * 0.06); x.lineTo(j * k * 0.45 + k * 0.42, -k * 0.34); } x.stroke(); }
        else { x.scale(1, 0.25 + 0.75 * abs(pl)); x.fillStyle = D.ombre(e.c, pl > 0 ? 0 : -0.24); x.beginPath(); x.moveTo(-k, 0); x.bezierCurveTo(-k * 0.5, -k * 0.95, k * 0.8, -k * 0.85, k * 1.05, -k * 0.16); x.lineTo(k * 0.84, 0); x.lineTo(k * 1.05, k * 0.2); x.bezierCurveTo(k * 0.7, k * 0.85, -k * 0.5, k * 0.8, -k, 0); x.fill(); x.strokeStyle = D.ombre(e.c, 0.35, 0.6); x.lineWidth = 1; x.beginPath(); x.moveTo(-k * 0.8, 0); x.quadraticCurveTo(0, -k * 0.16, k * 0.6, 0); x.stroke(); }
        x.restore();
      });
    };
  };
/*[/petales]*/

/*[braises]*/
  S.braises = function (D) {
    var x = D.x, N = D.combien(0.00013, 16, 320), L = [], i; for (i = 0; i < N; i++) L.push({ u: D.r(), v: D.r(), p: Math.pow(D.r(), 2), a: D.r() * 99, s: 0.5 + D.r(), c: D.r() < 0.4 ? 1 : 0 });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, i, e, j, q, r; x.globalCompositeOperation = "lighter"; x.lineCap = "round";
      var ou = function (e, t) { var T = e.v + t * (0.05 + 0.1 * e.s) * (380 / max(300, h)), k = sol(T); q = T - k; var X = tour(e.u + k * 0.618, 0, 1) * w + bruit(e.a, t * 0.3 * e.s + k) * 130 + sin(t * 1.7 * e.s + e.a) * 10, Y = h * 1.04 - q * h * (0.75 + 0.35 * e.s), d = hyp(X - m.x, Y - m.y) + 1, f = cloche(d, 170) * 90 * m.p * m.k; return [X + (X - m.x) / d * f, Y + (Y - m.y) / d * f]; };
      for (i = 0; i < N; i++) { e = L[i]; var A = ou(e, t), B = ou(e, t - 0.1), a = sin(min(1, q * 1.25) * PI) * (0.55 + 0.45 * sin(t * 9 * e.s + e.a)); if (a <= 0.02) continue; if (abs(A[1] - B[1]) > 90) B = A; r = (1 + 3.4 * e.p) * D.k; x.globalAlpha = a; x.strokeStyle = D.c[e.c]; x.lineWidth = r; x.beginPath(); x.moveTo(B[0], B[1]); x.lineTo(A[0], A[1] + 0.01); x.stroke(); j = r * 5.5; x.globalAlpha = a * 0.5; x.drawImage(D.lueur(e.c), A[0] - j, A[1] - j, j * 2, j * 2); x.globalAlpha = a; x.fillStyle = D.c[2]; x.beginPath(); x.arc(A[0], A[1], r * 0.42, 0, TAU); x.fill(); }
    };
  };
/*[/braises]*/

/*[oiseaux]*/
  S.oiseaux = function (D) {           // une nuée, où chacun suit ses voisins ; la souris la fait éclater
    var x = D.x, N = D.combien(0.00009, 14, 150), L = [], i; for (i = 0; i < N; i++) L.push({ x: D.w * (0.3 + 0.4 * D.r()), y: D.h * (0.3 + 0.4 * D.r()), a: D.a + D.z() * 0.8, v: 88 + 34 * D.r(), f: D.r() * TAU, k: 0.7 + 0.6 * D.r(), c: i % 11 === 5 ? 1 : i % 17 === 7 ? 2 : 0 });
    var pas = function (dt, t) {
      var w = D.w, h = D.h, m = D.m, i, j;
      for (i = 0; i < N; i++) { var e = L[i], sx = 0, sy = 0, cx = 0, cy = 0, n = 0, rx = 0, ry = 0; for (j = 0; j < N; j++) { if (j === i) continue; var o = L[j], dx = o.x - e.x, dy = o.y - e.y, d = dx * dx + dy * dy; if (d > 8100) continue; n++; sx += cos(o.a); sy += sin(o.a); cx += dx; cy += dy; if (d < 520) { rx -= dx; ry -= dy; } } var vx = cos(e.a), vy = sin(e.a), gx = vx, gy = vy; if (n) { gx += sx / n * 0.9 + cx / n * 0.011 + rx * 0.06; gy += sy / n * 0.9 + cy / n * 0.011 + ry * 0.06; } gx += (w * (0.5 + 0.34 * sin(t * 0.21)) - e.x) * 0.0046; gy += (h * (0.5 + 0.3 * sin(t * 0.33 + 1)) - e.y) * 0.0078; var mx = e.x - m.x, my = e.y - m.y, md = hyp(mx, my) + 1, mq = cloche(md, 210) * 7 * m.p * m.k; gx += mx / md * mq; gy += my / md * mq; gx += max(0, 90 - e.x) * 0.045 - max(0, e.x - w + 90) * 0.045; gy += max(0, 70 - e.y) * 0.05 - max(0, e.y - h + 70) * 0.05; var da = tour(Math.atan2(gy, gx) - e.a, -PI, PI); e.a += borne(da, -3.4 * dt, 3.4 * dt); e.x += cos(e.a) * e.v * dt * (1 + mq * 0.1); e.y += sin(e.a) * e.v * dt * 0.8 * (1 + mq * 0.1); }
    };
    for (i = 0; i < 110; i++) pas(0.05, 12 + i * 0.05);
    return function (t, dt) {
      if (dt) pas(min(dt, 0.05), t); var j = 0;
      L.forEach(function (e) { var b = sin(t * (8 + 3 * e.k) + e.f), k = 10 * D.k * e.k, c = cos(e.a), g = c < 0 ? -1 : 1, in_ = borne(sin(e.a) * 0.6, -0.6, 0.6); x.save(); x.translate(e.x, e.y); x.scale(g, 1); x.rotate(in_); x.fillStyle = D.c[e.c]; x.beginPath(); x.moveTo(k * 1.1, 0); x.quadraticCurveTo(0, -k * 0.32, -k * 1.1, -k * 0.05); x.quadraticCurveTo(0, k * 0.28, k * 1.1, 0); x.moveTo(k * 0.45, -k * 0.1); x.quadraticCurveTo(k * 0.1, -b * k * 1.05, -k * 0.75, -b * k * 1.5); x.quadraticCurveTo(-k * 0.3, -b * k * 0.5, -k * 0.35, -k * 0.05); x.fill(); x.restore(); });
    };
  };
  S.oiseaux.t0 = 19;
/*[/oiseaux]*/

/*[herbes membre]*/
  S.herbes = function (D) {            // de hautes herbes dans le vent ; la souris les couche
    var x = D.x, N = max(8, min(420, rond(D.w / 7.5 * D.n))), L = [], i; for (i = 0; i < N; i++) L.push({ u: (i + D.r()) / N, l: 0.35 + 0.65 * Math.pow(D.r(), 1.4), a: D.r() * 99, c: D.r() < 0.3 ? 1 : 0, f: D.r() < 0.07 ? 1 : 0, p: D.r() }); L.sort(function (a, b) { return a.p - b.p; });
    return function (t) {
      var w = D.w, h = D.h, m = D.m, H = min(h * 0.72, 300 * D.k), i, j, e, vent = cos(D.a) < 0 ? -1 : 1;
      for (i = 0; i < N; i++) {
        e = L[i]; var X = -10 + e.u * (w + 20), l = H * e.l * (0.6 + 0.4 * e.p), b = (0.16 + bruit(X * 0.0035 - t * 0.42 * vent, 1, t * 0.1) * 0.75) * vent * D.tr + sin(t * 1.5 + e.a) * 0.05, y = h - l * 0.6, d = X + b * l * 0.5 - m.x, q = cloche(hyp(d, (y - m.y) * 0.8), 170) * m.p * m.k; b += (d > 0 ? 1 : -1) * q * 1.25; b = borne(b, -1.45, 1.45);
        var P = [], px = X, py = h + 4; for (j = 0; j < 6; j++) { P.push([px, py]); var g = b * (j + 1) / 5 * 1.1; px += sin(g) * l / 5; py -= cos(g) * l / 5; } x.fillStyle = D.ombre(e.c, -0.5 + 0.5 * e.p); x.beginPath(); membre(x, P, [6, 5.4, 4.6, 3.5, 2.2, 0.6].map(function (v) { return v * D.e * (0.6 + 0.5 * e.p); })); x.fill();
        if (e.f) { j = P[5]; x.fillStyle = D.teinte(2 + (i % 2)); x.beginPath(); for (var k = 0; k < 5; k++) { var z = k * TAU / 5 + e.a + b; x.moveTo(j[0], j[1]); x.arc(j[0] + cos(z) * 5 * D.k, j[1] + sin(z) * 5 * D.k, 4 * D.k, 0, TAU); } x.fill(); x.fillStyle = D.teinte(1); x.beginPath(); x.arc(j[0], j[1], 2.8 * D.k, 0, TAU); x.fill(); }
      }
    };
  };
/*[/herbes]*/

/*[artifices]*/
  S.artifices = function (D) {         // des feux d'artifice ; un clic en lance un
    var x = D.x;
    return function (t) {
      var w = D.w, h = D.h, m = D.m, M = max(1, rond(2.6 * D.n)), i; x.globalCompositeOperation = "lighter"; x.lineCap = "round";
      var gerbe = function (X, Y, a, c, g) {
        if (a < 0 || a > 2.9) return; var n = 46 + abs(rond(D.j(g) * 26)), R = min(h * 0.36, 190) * D.k * (0.75 + 0.35 * abs(D.j(g + 1))), s = D.j(g + 2), j, T = function (j, a) { var z = j * TAU / n * (s > 0 ? 1 : 2) + g, q = s > 0.35 ? 0.96 + 0.04 * D.j(j + g) : s > -0.3 ? 0.35 + 0.65 * abs(D.j(j + g)) : j % 2 ? 1 : 0.55, r = R * q * (1 - Math.exp(-2.9 * a)); return [X + cos(z) * r, Y + sin(z) * r + 34 * a * a * D.k]; }, f = max(0, 1 - a / 2.9);
        if (a < 0.24) { j = R * 0.9 * (1 - a / 0.24) + 20; x.globalAlpha = 1 - a / 0.24; x.drawImage(D.lueur(c), X - j, Y - j, j * 2, j * 2); }
        for (j = 0; j < n; j++) { var A = T(j, a), B = T(j, max(0, a - 0.16)), e = f * f * (a > 1.3 ? 0.35 + 0.65 * abs(D.main(j + g)) : 1); x.globalAlpha = e; x.strokeStyle = D.c[(c + (j % 5 === 0 ? 1 : 0)) % 4]; x.lineWidth = 2.1 * D.e; x.beginPath(); x.moveTo(B[0], B[1]); x.lineTo(A[0], A[1] + 0.01); x.stroke(); if (j % 2) { var l = 7 * D.k; x.globalAlpha = e * 0.5; x.drawImage(D.lueur(c), A[0] - l, A[1] - l, l * 2, l * 2); } }
      };
      for (i = 0; i < M; i++) { var P = 4.3 + i * 0.37, o = i * 1.57, n = sol((t + o) / P), a = (t + o) - n * P, g = n * 13 + i * 101, X = w * (0.5 + 0.42 * D.j(g)), Y = h * (0.34 + 0.18 * D.j(g + 1)), u = 1.05; if (a < u) { var q = a / u, e = function (q) { q = 1 - (1 - q) * (1 - q); return [X + (1 - q) * 46 * D.j(g + 2) + sin(q * 22) * 2, mele(h + 10, Y, q)]; }, A = e(q), B = e(max(0, q - 0.1)), d = x.createLinearGradient(A[0], A[1], B[0], B[1] + 0.1); d.addColorStop(0, D.teinte(2)); d.addColorStop(1, D.teinte(3, 0)); x.globalAlpha = 1; x.strokeStyle = d; x.lineWidth = 2.4 * D.e; x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); } else gerbe(X, Y, a - u, abs(g) % 4, abs(g) % 700); }
      if (m.k) m.clics.forEach(function (c, n) { gerbe(c.x, c.y, c.t, n % 4, 40 + n * 9 + sol(c.x) % 90); });
    };
  };
  S.artifices.t0 = 18.6;
/*[/artifices]*/

})(MepDecors.scenes, MepDecors.outils);
