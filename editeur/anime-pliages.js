/* Origami Atelier : les dessins animés, deuxième partie : le papier. Des feuilles qui se plient pour de vrai, pli après pli, et des pliages qui bougent.
   L'outil qui dessine (O.Crayon, O.dessin) est au début d'anime-persos.js. */
(function (S, O) {
  "use strict";
  var TAU = O.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor, rond = Math.round, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  var borne = O.borne, mele = O.mele, doux = O.doux, bruit = O.bruit, tour = function (v, l) { return (v % l + l) % l; }, dessin = function () { O.dessin.apply(null, arguments); };

/*[facettes crayon faces]*/
  /* Des faces de papier dans l'espace, éclairées, rangées de la plus loin à la plus proche, et rendues par le crayon. pose(P, ci, cj, o) : P des points [x, y, z] (z vers nous),
     ci la couleur de l'endroit, cj celle de l'envers ; o.z : son rang, quand la profondeur ne suffit pas ; o.f la force des ombres ; o.p une pièce peinte sur la face. */
  var vire = function (P, ay, ax, az, k, X, Y) { return O.tourne(O.tourne(P, 0, ay, 0, 1, 0, 0, 0), ax, 0, az, k, X, Y, 0); };      // autour de son axe d'abord, penché ensuite
  var Facettes = function (C) {
    var L = [], lx = -0.42, ly = -0.62, lz = 0.66, st = C.st, x = C.x;
    return {
      pose: function (P, ci, cj, o) {
        o = o || {}; var a = P[0], b = P[1], c = P[2], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, dos = nz < 0, z = 0, i, s;
        if (dos) { nx = -nx; ny = -ny; nz = -nz; } s = (nx * lx + ny * ly + nz * lz) / l; for (i = 0; i < P.length; i++) z += P[i][2] / P.length; L.push({ P: P, z: o.z == null ? z : o.z, c: dos ? cj : ci, s: borne((s - 0.62) * 0.8 * (o.f || 1), -0.6, 0.3), d: dos, o: o });
      },
      peint: function () {
        L.sort(function (a, b) { return a.z - b.z; }); var i, j, p, e, g = st === "papier" ? 2 : 1;
        while (g--) for (i = 0; i < L.length; i++) {
          e = L[i]; p = new Path2D(); for (j = 0; j < e.P.length; j++) p.lineTo(e.P[j][0], e.P[j][1]); p.closePath();
          if (st === "papier" && !g) { x.fillStyle = x.strokeStyle = C.teinte(e.c, e.s); x.lineWidth = 0.4; x.fill(p); x.stroke(p); } else C.rend(p, e.c, { s: e.s, g: 0, j: e.o.j == null ? 0 : e.o.j }); if (!g && e.o.p) e.o.p(e);
        }
        L = [];
      }
    };
  };
/*[/facettes]*/

/*[pl-pliage facettes]*/
  /* Une feuille posée à plat, pliée pas à pas : chaque pli coupe les épaisseurs qu'il traverse, et rabat ce qui est à droite de sa flèche (l : [x0, y0, x1, y1]) par-dessus
     (s : 1) ou par-dessous (s : -1). g : il ne prend que les épaisseurs qui portent ce nom ; m : le nom qu'il leur donne ; marque : plié, puis rouvert ; tourne : on retourne le tout. */
  var coupe = function (P, l) {
    var dx = l[2] - l[0], dy = l[3] - l[1], n = hyp(dx, dy), A = [], B = [], i, p, q, d, e, r, k = P.length, cote = function (p) { return (dx * (p[1] - l[1]) - dy * (p[0] - l[0])) / n; };
    for (i = 0; i < k; i++) { p = P[i]; q = P[(i + 1) % k]; d = cote(p); e = cote(q); if (d >= -1e-6) A.push(p); if (d <= 1e-6) B.push(p); if (d * e < -1e-9) { r = d / (d - e); r = [mele(p[0], q[0], r), mele(p[1], q[1], r)]; A.push(r); B.push(r); } }
    var aire = function (P) { for (var i = 0, s = 0; i < P.length; i++) { var a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - a[1] * b[0]; } return abs(s); }; return [aire(A) > 0.5 ? A : null, aire(B) > 0.5 ? B : null];
  };
  var rabat = function (p, l, q) {     // le point p, tourné de q demi-tours autour du pli : [x, y, hauteur]
    var dx = l[2] - l[0], dy = l[3] - l[1], n = hyp(dx, dy), nx = -dy / n, ny = dx / n, d = (p[0] - l[0]) * nx + (p[1] - l[1]) * ny, c = cos(q * PI) - 1; return [p[0] + nx * d * c, p[1] + ny * d * c, d * sin(q * PI)];
  };
  var separe = function (F, e) { var M = [], R = []; F.forEach(function (f) { if (e.g != null && f.g !== e.g) { R.push(f); return; } var c = coupe(f.P, e.l); if (c[0]) M.push({ P: c[0], z: f.z, g: f.g }); if (c[1]) R.push({ P: c[1], z: f.z, g: f.g }); }); return [M, R]; };
  var applique = function (F, e) {
    if (e.marque) { if (e.marque < 2) return F; var d = separe(F, e); return d[0].concat(d[1]); } if (e.tourne) return F.map(function (f) { return { P: f.P.map(function (p) { return [-p[0], p[1]]; }), z: -f.z, g: f.g }; });
    var s = separe(F, e), Z = F.map(function (f) { return f.z; }), m = s[0].map(function (f) { return f.z; }), haut = max.apply(null, Z), bas = min.apply(null, Z), mh = max.apply(null, m), mb = min.apply(null, m);
    return s[1].concat(s[0].map(function (f) { return { P: f.P.map(function (p) { p = rabat(p, e.l, 1); return [p[0], p[1]]; }), z: e.s < 0 ? bas - 1 - (f.z - mb) : haut + 1 + (mh - f.z), g: e.m || f.g }; }));
  };
  var R = 66, CARRE = [[0, -R], [R, 0], [0, R], [-R, 0]], bord = function (C, X, Y, a, b) { return C.ovale(X, Y, a, b, 0, 2, { g: 0, i: 61 + rond(X + Y) }); };
  var MODELES = [
    { n: "avion", P: [[-42, -60], [42, -60], [42, 60], [-42, 60]], vue: [0, 0, 1.1], vole: 1, e: [{ l: [0, -60, 0, 60], marque: 1 }, { l: [0, -60, -42, -18], s: 1 }, { l: [42, -18, 0, -60], s: 1 }, { l: [0, -60, -42, 41.4], s: 1 }, { l: [42, 41.4, 0, -60], s: 1 }, { l: [0, -60, 0, 60], marque: 2 }] },
    { n: "chien", P: CARRE, vue: [0, 24, 1.42], e: [{ l: [R, 0, -R, 0], s: 1 }, { l: [-20, 0, -56, 19], s: 1 }, { l: [56, 19, 20, 0], s: 1 }, { l: [-R, 46, R, 46], s: 1 }],
      fin: function (C, q, t) { var cl = sin(t * 0.9) > 0.96 ? 0.15 : 1; C.ovale(-12, 15, 3.1 * q, 3.6 * q * cl, 0, 3, { g: 0, i: 61 }); C.ovale(12, 15, 3.1 * q, 3.6 * q * cl, 0, 3, { g: 0, i: 62 }); C.ovale(0, 30, 5.4 * q, 3.8 * q, 0, 3, { g: 0, i: 63 }); } },
    { n: "chat", P: CARRE, vue: [0, -24, 1.75], e: [{ l: [-R, 0, R, 0], s: 1 }, { l: [R, -36, -R, -36], s: 1 }, { l: [-46.6, -25.7, -16, 0], s: 1 }, { l: [16, 0, 46.6, -25.7], s: 1 }, { tourne: 1 }],
      fin: function (C, q, t) { var cl = sin(t * 0.8) > 0.95 ? 0.15 : 1, i; C.ovale(-11, -19, 2.3 * q, 3.3 * q * cl, 0, 3, { g: 0, i: 61 }); C.ovale(11, -19, 2.3 * q, 3.3 * q * cl, 0, 3, { g: 0, i: 62 }); C.forme([-2.4 * q, -11.5, 2.4 * q, -11.5, 0, -8.8], 2, { a: 1, g: 0, i: 63 }); for (i = -1; i < 2; i += 2) { C.trait([i * 8, -9.5, i * (8 + 14 * q), -12], 3, 0.6, { i: 64 + i, p: 1 }); C.trait([i * 8, -7.5, i * (8 + 14 * q), -6.5], 3, 0.6, { i: 67 + i, p: 1 }); } } },
    { n: "chapeau", P: [[-48, -62], [48, -62], [48, 62], [-48, 62]], vue: [0, 24, 1.3], e: [{ l: [48, 0, -48, 0], s: 1, m: "av" }, { l: [0, 0, -48, 48], s: 1 }, { l: [48, 48, 0, 0], s: 1 }, { l: [-48, 48, 48, 48], s: 1, g: "av" }, { l: [-48, 48, 48, 48], s: -1, g: "" }] },
    { n: "gobelet", P: CARRE, vue: [0, -16, 1.6], e: [{ l: [-R, 0, R, 0], s: 1, m: "av" }, { l: [-18, -18, 18, 78], s: 1 }, { l: [-18, 78, 18, -18], s: 1 }, { l: [R, -36, -R, -36], s: 1, g: "av" }, { l: [R, -36, -R, -36], s: -1, g: "" }],
      fin: function (C, q, t) { for (var i = -1; i < 2; i++) { var L = [], j; for (j = 0; j < 7; j++) L.push(i * 11 + sin(t * 2.4 + j * 0.9 + i) * 2.6, -42 - j * 3.6 * q); C.trait(L, 2, 1.5 * q, { i: 61 + i, p: 1 }); } } },
    { n: "coeur", P: CARRE, vue: [0, -14, 1.55], e: [{ l: [R, -33, -R, -33], s: 1 }, { l: [-R, 16.5, R, 16.5], s: 1 }, { l: [0, 16.5, 66, -49.5], s: 1 }, { l: [-66, -49.5, 0, 16.5], s: 1 }, { l: [R, -42, -R, -42], s: -1 }, { l: [37, 60, 37, -60], s: -1 }, { l: [-37, -60, -37, 60], s: -1 }], bat: 1 },
    { n: "baleine", P: CARRE, vue: [-14, -14, 1.6], e: [{ l: [66, -54.7, -66, 0], s: 1 }, { l: [-66, 0, 66, 54.7], s: 1 }, { l: [27.3, 66, 27.3, -66], s: 1 }, { l: [-66, 0, 66, 0], s: -1 }, { l: [-55, -17, -28.7, 0], s: 1 }],
      fin: function (C, q, t) { C.rond(15, -12, 2 * q, 3, { g: 0, i: 61 }); C.trait([24, -5.6, 19, -3.8, 13, -4.8], 3, 0.8 * q, { i: 62, p: 1 }); for (var i = -1; i < 2; i += 2) { var h = (11 + 3 * sin(t * 5)) * q; C.trait([8, -33, 8 + i * 1, -33 - h, 8 + i * 6, -36 - h, 8 + i * 10, -33 - h * 0.8], 2, 1.5 * q, { i: 63 + i, p: 1 }); } } },
  ];
  var ORDRE = [1, 0, 2, 5, 6, 3, 4], TEMPS = function (m) { return 0.5 + m.e.length * 1.02 + 3 + (m.vole ? 1.5 : 0.3 + m.e.length * 0.34); };      // l'ordre quand il les fait tous, et ce que chacun dure
  var FINI = function (d) { var a = +d.a || 0, t = 1.9, m = MODELES[a ? (a - 1) % MODELES.length : 3]; if (!a) ORDRE.slice(0, 5).forEach(function (i) { t += TEMPS(MODELES[i]); }); return t + m.e.length * 1.02; };      // sa pose : plié
  dessin("pl-pliage", 168, 158, FINI, function (D, C) {
    var F = Facettes(C), choix = +D.d.a || 0, L = (choix ? [MODELES[(choix - 1) % MODELES.length]] : ORDRE.map(function (i) { return MODELES[i]; })).map(function (m) { var E = [[{ P: m.P, z: 0, g: "" }]]; m.e.forEach(function (e) { E.push(applique(E[E.length - 1], e)); }); return { m: m, E: E, d: TEMPS(m) }; }), total = L.reduce(function (a, b) { return a + b.d; }, 0);
    return function (t) {
      var T = tour(t, total), i = 0, e, k, n, q, x = C.x, fin = 0, part = 0; while (T >= L[i].d) T -= L[i++].d; e = L[i]; n = e.m.e.length; T -= 0.5;
      if (T < 0) { k = 0; q = 0; part = e.m.vole || choix && L[0].m.vole ? T / 0.5 : 0; } else if (T < n * 1.02) { k = sol(T / 1.02); q = borne((T / 1.02 - k) / 0.84, 0, 1); } else if (T < n * 1.02 + 3) { k = n; q = 0; fin = doux((T - n * 1.02) / 0.35) * (e.m.vole ? 1 : doux((n * 1.02 + 3 - T) / 0.25)); }
      else if (e.m.vole) { k = n; q = 0; part = (T - n * 1.02 - 3) / 1.5; } else { T = n - (T - n * 1.02 - 3) / 0.34; T = borne(T, 0, n); k = min(n, sol(T)); q = T - k; if (k === n) { k = n; q = 0; } }
      var av = borne((k + doux(q)) / n, 0, 1), v = e.m.vue, zo = mele(1, v[2], doux(av)), pas = e.m.e[k], F0 = e.E[k], z3 = [], bal = bruit(t * 0.7, 3), mx = C.mp * borne(C.mx / 90, -1, 1), my = C.mp * borne(C.my / 90, -1, 1), vy = 0, ordre = 1, ps = function (z, P, c) { z3.push([z, P]); };
      if (pas && !pas.tourne) {
        var qq = doux(q); if (pas.marque) qq = sin(qq * PI) * 0.98; var s = separe(F0, pas), sg = pas.s < 0 ? -1 : 1, re = qq > 0.5 ? -1 : 1; s[1].forEach(function (f) { ps(f.z, f.P.map(function (p) { return [p[0], p[1], 0]; })); }); s[0].forEach(function (f) { ps(sg * 500 + re * f.z, f.P.map(function (p) { p = rabat(p, pas.l, qq); return [p[0], p[1], p[2] * sg]; })); });
      } else { F0.forEach(function (f) { ps(f.z, f.P.map(function (p) { return [p[0], p[1], 0]; })); }); if (pas) { vy = doux(q) * PI; if (vy > PI / 2) ordre = -1; } }
      var bat = e.m.bat ? 1 + 0.06 * fin * Math.pow(abs(sin(t * 3)), 3) : 1; x.save(); x.translate(0, -2); if (part) { var g = part > 0 ? part * part : 0; if (part < 0) x.translate(0, 150 * part * part); else { x.translate(sin(part * 3) * 14, -190 * g); x.rotate(0.12 * sin(part * 5)); } }
      x.rotate(0.05 * bal); x.scale(zo * bat, zo * bat); x.translate(-v[0] * doux(av), -v[1] * doux(av));
      var vol = e.m.vole && k === n ? max(fin, part > 0 ? 1 : 0) : 0; if (vol) for (i = -1; i < 2; i += 2) ps(-900, [[0, -58, 0], [0, 60, 0], [0, 60, -26 * vol]]);
      z3.forEach(function (f) { F.pose(f[1].map(function (p) { if (vol) p = [p[0], p[1], p[2] + abs(p[0]) * 0.5 * vol]; var r = O.tourne(p, 0.22 * bal + 0.3 * my + 0.75 * vol, vy + 0.18 * bruit(t * 0.6, 8) - 0.35 * mx, 0, 1, 0, 0, 0), h = 1 / (1 - r[2] / 420); return [r[0] * h, r[1] * h, r[2]]; }), 0, 1, { z: f[0] * ordre, j: -0.3 }); }); F.peint();
      if (fin > 0.02 && e.m.fin) e.m.fin(C, fin, t); x.restore();
    };
  }, 79); S["pl-pliage"].du = function (d) { return MODELES[+d.a ? (+d.a - 1) % MODELES.length : 3].e.length * 1.02 + 1.6; };
/*[/pl-pliage]*/

/*[pl-grue facettes]*/
  dessin("pl-grue", 176, 142, 13.35, function (D, C) {
    var F = Facettes(C);
    return function (t) {              // une grue qui bat des ailes
      var b = t * 3.3, ay = 0.5 + 0.45 * sin(t * 0.4) + C.mp * borne(C.mx / 120, -1, 1) * 0.8, ax = -0.38 + 0.1 * sin(t * 0.5) - C.mp * borne(C.my / 120, -1, 1) * 0.3, Y = -4 - sin(b - 0.5) * 7, j, T = O.tourne, P = function (a, b, c) { return T([a, -b, c], ax, ay, 0.05 * sin(t * 0.7), 54, 0, Y, 0); };
      var a1 = 0.3 + 0.62 * sin(b), a2 = a1 + 0.5 * sin(b - 1.1), q = function (z, s) { return P(z, 0.06 + sin(a1) * 0.62, s * (0.06 + cos(a1) * 0.62)); }, o = function (s) { return P(-0.12, 0.06 + sin(a1) * 0.62 + sin(a2) * 0.66, s * (0.06 + cos(a1) * 0.62 + cos(a2) * 0.66)); }, n = P(0.12, 0.04, 0.05), n2 = P(0.12, 0.04, -0.05), bas = P(0.02, -0.34, 0), co = P(0.86, 0.62, 0), te = P(1.12, 0.4, 0), qu = P(-1.02, 0.66, 0), r = P(-0.12, 0.04, 0.05), r2 = P(-0.12, 0.04, -0.05), A = { j: -0.18 };
      for (j = -1; j < 2; j += 2) { var z = P(0.34, 0.02, j * 0.05), y = P(-0.34, 0.02, j * 0.05), z1 = q(0.24, j), y1 = q(-0.3, j); if (j > 0) { F.pose([z, y, y1, z1], 0, 1, A); F.pose([z1, y1, o(j)], 0, 1, A); F.pose([z, bas, y], 1, 0, A); } else { F.pose([y, z, z1, y1], 0, 1, A); F.pose([y1, z1, o(j)], 0, 1, A); F.pose([bas, z, y], 1, 0, A); } }
      F.pose([P(0.34, 0.02, 0.05), P(-0.34, 0.02, 0.05), P(0, 0.26, 0)], 0, 0, A); F.pose([P(-0.34, 0.02, -0.05), P(0.34, 0.02, -0.05), P(0, 0.26, 0)], 0, 0, A); F.pose([n, bas, co], 0, 0, A); F.pose([bas, n2, co], 0, 0, A); F.pose([co, P(0.79, 0.53, 0.03), te], 2, 2, A); F.pose([P(0.79, 0.53, -0.03), co, te], 2, 2, A); F.pose([bas, r, qu], 0, 0, A); F.pose([r2, bas, qu], 0, 0, A); F.peint();
    };
  }, 71);
/*[/pl-grue]*/

/*[pl-cocotte facettes]*/
  dessin("pl-cocotte", 138, 128, 13.15, function (D, C) {
    var F = Facettes(C);
    return function (t) {              // la cocotte qui dit l'avenir : elle s'ouvre dans un sens, puis dans l'autre, et ses faces gardent leur taille
      var b = sin(t * 3.1), px = 0.47 + 0.34 * b, pz = 0.47 - 0.34 * b, py = Math.sqrt(2 - px * px - pz * pz), A = Math.atan2(px, py) + Math.acos(1 / hyp(px, py)), B = Math.atan2(pz, py) + Math.acos(1 / hyp(pz, py)), ay = 0.3 + 0.3 * sin(t * 0.5) + C.mp * borne(C.mx / 90, -1, 1) * 0.8, ax = -0.6 - C.mp * borne(C.my / 90, -1, 1) * 0.35, az = 0.05 * sin(t * 1.3), i;
      var T = function (X, Y, Z) { return vire([X, 0.74 - Y, Z], ay, ax, az, 50, 0, 0); }, c = T(0, 0, 0), J = { j: -0.2 };
      for (i = 0; i < 4; i++) { var sx = i === 0 || i === 3 ? 1 : -1, sz = i < 2 ? 1 : -1, P = [sx * px, py, sz * pz], m = [sx * sin(A), cos(A), 0], n = [0, cos(B), sz * sin(B)], u = [P[0] - m[0], P[1] - m[1], P[2]], w = [P[0], P[1] - n[1], P[2] - n[2]], N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = N[0] * N[0] + N[1] * N[1] + N[2] * N[2] || 1, d = 1.3 * (N[0] * P[0] + N[1] * P[1] + N[2] * P[2]) / l, q = T(N[0] * d, N[1] * d - 0.42, N[2] * d), p = T(P[0], P[1], P[2]), h = i % 2 ? 1 : 2; m = T(m[0], m[1], m[2]); n = T(n[0], n[1], n[2]);
        F.pose([c, m, p], h, h, J); F.pose([c, p, n], h, h, J); F.pose([m, q, p], 0, 0, J); F.pose([p, q, n], 0, 0, J); }
      F.peint();
    };
  }, 64);
/*[/pl-cocotte]*/

/*[pl-avion facettes]*/
  dessin("pl-avion", 226, 142, 16.15, function (D, C) {
    var F = Facettes(C), ou = function (t) { var a = t * 0.95; return [sin(a) * 84 + C.mp * C.mx * 0.12, sin(a * 2 + 0.4) * 34 - 20 * cos(a * 0.5) * 0.6 + C.mp * C.my * 0.12]; };
    return function (t) {              // il fait des huit, et laisse des pointillés derrière lui
      var A = ou(t), B = ou(t + 0.03), E = ou(t + 0.13), ang = Math.atan2(B[1] - A[1], B[0] - A[0]), vire = tour(Math.atan2(E[1] - B[1], E[0] - B[0]) - ang + PI, TAU) - PI, g = cos(ang) < 0 ? -1 : 1, n = sol(t / 0.13), j; for (j = 1; j < 30; j++) { var u = ou((n - j) * 0.13), v = ou((n - j) * 0.13 + 0.07); C.trait([u[0], u[1], v[0], v[1]], 2, 1.5 * (1 - j / 30), { a: 1, p: 1, i: 31 + j }); }
      var P = function (a, b, c) { return O.tourne([a, -b * g, c], (0.66 + borne(vire * 1.5, -0.8, 0.8) * g) * g, 0, ang, 25, A[0], A[1], 0); }, nez = P(1.35, 0, 0), ql = P(-0.85, 0.12, 0.72), qr = P(-0.85, 0.12, -0.72), cl = P(-0.85, 0.06, 0.09), cr = P(-0.85, 0.06, -0.09), qb = P(-0.85, -0.42, 0), J = { j: -0.2 };
      F.pose([nez, cl, ql], 0, 0, J); F.pose([nez, qr, cr], 0, 0, J); F.pose([nez, qb, cl], 1, 1, J); F.pose([nez, cr, qb], 1, 1, J); F.peint();
    };
  }, 71);
/*[/pl-avion]*/

/*[pl-bateau crayon]*/
  dessin("pl-bateau", 168, 128, 13.4, function (D, C) {
    return function (t) {              // un bateau en papier sur une mer de traits
      var x = C.x, on = function (X, k) { return sin(X * 0.045 - t * 1.5 + k) * 6 + sin(X * 0.021 + t * 0.8 + k * 2) * 4 - C.mp * 12 * Math.exp(-Math.pow((X - C.mx) / 28, 2)); }, y = on(0, 0), p = Math.atan((on(18, 0) - on(-18, 0)) / 36), i, k, L;
      var vague = function (k, Y, c, e) { L = []; for (i = 0; i <= 22; i++) L.push(-84 + i * 168 / 22, Y + on(-84 + i * 168 / 22, k)); C.trait(L, c, e, { i: 31 + k }); };
      vague(2, -16, 2, 1); x.save(); x.translate(0, y - 15); x.rotate(p * 0.9 + 0.05 * sin(t * 1.3)); var f = function (c, s, P, i) { C.forme(P.map(function (v) { return v * 46; }), c, { a: 1, i: i, s: s, g: 0, j: -0.1 }); };
      f(1, -0.1, [-1.12, -0.42, 0, -0.1, 1.12, -0.42, 0.5, 0.1, -0.5, 0.1], 41); f(0, 0, [0, -1.12, 0, 0.16, -0.56, 0.16], 42); f(0, -0.2, [0, -1.12, 0.56, 0.16, 0, 0.16], 43); f(0, -0.06, [-1.12, -0.42, 0, 0.14, 0, 0.42, -0.66, 0.42], 44); f(0, -0.28, [1.12, -0.42, 0, 0.14, 0, 0.42, 0.66, 0.42], 45); x.restore();
      x.save(); x.globalCompositeOperation = "destination-out"; x.beginPath(); x.moveTo(-90, 30); for (i = 0; i <= 22; i++) x.lineTo(-84 + i * 168 / 22, on(-84 + i * 168 / 22, 0) - 3); x.lineTo(90, 30); x.fill(); x.restore(); vague(0, -3, 2, 2.2); vague(1, 7, 2, 1.4); vague(3, 16, 2, 0.9);
    };
  }, 30);
/*[/pl-bateau]*/

/*[pl-papillon facettes]*/
  dessin("pl-papillon", 150, 142, 13.87, function (D, C) {
    var F = Facettes(C);
    return function (t) {              // un papillon plié, qui volette
      var b = t * 6.5, o = 0.35 + 0.75 * (0.5 + 0.5 * sin(b)), X = bruit(t * 0.6, 1) * 30, Y = bruit(t * 0.7, 5) * 24 - 5 * sin(b - 0.6), az = 0.35 + bruit(t * 0.5, 9) * 0.6, T = O.tourne, P = function (a, b, c) { return T([a, b, c], -0.55 + 0.2 * sin(t * 0.8), 0.25 * sin(t * 0.6), az, 46, X, Y, 0); }, s, J = { j: -0.2, f: 0.6 };
      for (s = -1; s < 2; s += 2) { var W = function (a, b) { return P(s * (0.04 + sin(o) * a), b, cos(o) * a); }, f = function (L, c, d) { if (s < 0) L.reverse(); F.pose(L, c, d, J); }; f([W(0, -0.3), W(0.95, -1.02), W(1.12, -0.2)], 0, 1); f([W(0, -0.3), W(1.12, -0.2), W(0.3, 0.16), W(0, 0.1)], 0, 1); f([W(0, 0.1), W(0.3, 0.16), W(0.86, 0.34), W(0.52, 0.92)], 1, 0); f([W(0, 0.1), W(0.52, 0.92), W(0, 0.56)], 1, 0); f([W(0.58, -0.56), W(0.8, -0.62), W(0.84, -0.4)], 2, 2); }
      F.peint(); var h = P(0, -0.42, 0.02), q = P(0, 0.62, 0.02), a1 = P(-0.28, -0.92, 0.12), a2 = P(0.28, -0.92, 0.12); C.membre([h, [(h[0] + q[0]) / 2, (h[1] + q[1]) / 2], q], [3.4, 4.4, 2], 2, { i: 31 }); C.trait([h[0], h[1], a1[0], a1[1]], 2, 0.9, { a: 1, i: 32 }); C.trait([h[0], h[1], a2[0], a2[1]], 2, 0.9, { a: 1, i: 33 });
    };
  }, 71);
/*[/pl-papillon]*/

/*[pl-moulin crayon]*/
  dessin("pl-moulin", 104, 178, 13.3, function (D, C) {
    var o = 0, v = 0;
    return function (t, dt) {          // un moulin à vent ; la souris souffle dessus
      var n = borne(rond(4 * D.n), 3, 12), P = TAU / n, x = C.x, b, R = 45, pl = bruit(t * 0.5, 2) * 4, X = pl, Y = -116; v += (C.mp * (abs(C.mx) < 60 ? 9 : 0) - v * 0.8) * (dt || 0); o += v * (dt || 0); var a = t * 1.25 + 0.7 * sin(t * 0.8) + o; C.membre([[0, 0], [pl * 0.3, -60], [X, Y]], [3.6, 3.2, 2.8], 2, { i: 31 }); C.sol(-22, 22, 0);
      x.save(); x.translate(X, Y); var f = function (r, g, q) { return [cos(q + g) * R * r, sin(q + g) * R * r]; }, pi = function (L, c, s, i) { C.forme([].concat.apply([0, 0], L), c, { a: 1, s: s, g: 0, j: s - 0.1, i: i }); };
      for (b = 0; b < n; b++) { var q = a + b * P, c = b % 2, l = 0.14 * cos(q + 2.2); pi([f(1, 0, q), f(0.64, P * 0.55, q)], c, l - 0.3, 41 + b * 3); } for (b = 0; b < n; b++) { q = a + b * P; c = b % 2; l = 0.14 * cos(q + 2.2); pi([f(1, 0, q), f(0.97, P * 0.3, q), f(0.72, P * 0.72, q), f(0.34, P, q)], c, l, 42 + b * 3); pi([f(1, 0, q), f(0.44, P * 0.5, q)], c, l - 0.16, 43 + b * 3); }
      C.rond(0, 0, 4.4, 2, { i: 90 }); x.restore();
    };
  });
/*[/pl-moulin]*/

/*[pl-boulette facettes]*/
  dessin("pl-boulette", 144, 138, 15.6, function (D, C) {
    var F = Facettes(C), N = 9, B = [], A = [], i, j; for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) {      // chaque point de la feuille a sa place dans la boulette
      var u = i / N - 0.5, v = j / N - 0.5, a = Math.atan2(v, u) + D.j(i * 13 + j * 57) * 0.35, b = max(abs(u), abs(v)) * 2 * PI * 0.97, r = 31 * (0.74 + 0.26 * D.j(i * 7 + j * 91)); A.push([u * 106, v * 106, D.j(i * 3 + j * 5)]); B.push([sin(b) * cos(a) * r, sin(b) * sin(a) * r, cos(b) * r]);
    }
    return function (t) {              // une feuille se froisse, hésite, et se défroisse
      var T = 5.4, q = tour(t / T, 1), f = q < 0.16 ? doux(q / 0.16) : q < 0.58 ? 1 : 1 - doux((q - 0.58) / 0.26), sa = q > 0.2 && q < 0.56 ? abs(sin((q - 0.2) / 0.12 * PI)) * 17 : 0, P = A.map(function (a, n) { var d = D.j(n * 11) * 0.34, k = borne(f * 1.34 - abs(d), 0, 1); k = doux(k); var b = B[n], fr = q > 0.58 ? mele(7, 2.2, doux((q - 0.84) / 0.16)) : 1.6 + 6 * f; return O.tourne([mele(a[0], b[0], k), mele(a[1], b[1], k), mele(a[2] * fr, b[2], k)], 0.25 + f * 0.5 * sin(t), 0.25 * sin(t * 0.6) + f * sin(t * 0.7) * 1.2, 0.07 * sin(t) + f * 0.6, 1, 0, -sa, 0); });
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var n = j * (N + 1) + i, a = P[n], b = P[n + 1], c = P[n + N + 1], d = P[n + N + 2], J = { j: 0, f: 1.2 }; if ((i + j) % 2) { F.pose([a, b, c], 0, 1, J); F.pose([b, d, c], 0, 1, J); } else { F.pose([a, b, d], 0, 1, J); F.pose([a, d, c], 0, 1, J); } } F.peint();
    };
  }, 69);
/*[/pl-boulette]*/

/*[pl-fleur facettes]*/
  dessin("pl-fleur", 150, 124, 14.1, function (D, C) {
    var F = Facettes(C);
    return function (t) {              // un lotus en papier s'ouvre et se referme
      var n = borne(rond(8 * D.n), 4, 16), o = borne(0.5 - 0.62 * cos(t * 0.75) + C.mp * 0.35, 0.03, 1), a, k, i, P = function (r, h, a) { return vire([cos(a) * r, -h, sin(a) * r], t * 0.16, -0.62, 0, 50, 0, 20); }, J = { j: -0.16 };
      for (k = 0; k < 3; k++) for (i = 0; i < n; i++) { a = (i + k * 0.5) * TAU / n; var d = TAU / n * 0.56, e = mele(0.16 + 0.05 * k, 1.42 - 0.36 * k, doux(o * 1.25 - k * 0.14)), l = 1.16 - 0.17 * k, r1 = 0.08 + sin(e) * l * 0.55, h1 = cos(e) * l * 0.55 + 0.05 * k, r2 = 0.08 + sin(e - 0.34) * l * 1.02, h2 = cos(e - 0.34) * l * 1.02 + 0.05 * k, c = k === 2 ? 2 : k; var b = P(0.05, 0.05 * k, a), g = P(r1 * 0.94, h1 + 0.05, a - d), h = P(r1 * 0.94, h1 + 0.05, a + d), m = P(r1 * 1.05, h1 - 0.02, a), p = P(r2, h2, a); F.pose([b, g, m], c, c, J); F.pose([b, m, h], c, c, J); F.pose([g, p, m], c, c, J); F.pose([m, p, h], c, c, J); } F.peint();
    };
  }, 60);
/*[/pl-fleur]*/

/*[pl-cube facettes]*/
  dessin("pl-cube", 176, 138, 16, function (D, C) {
    var F = Facettes(C), c = 21;
    return function (t) {              // six carrés à plat font un cube, qui saute, tourne et se déplie
      var T = 6.4, q = tour(t / T, 1), e = q < 0.22 ? doux((q - 0.04) / 0.18) : q < 0.74 ? 1 : 1 - doux((q - 0.74) / 0.18), f = e * PI / 2, k = cos(f), z = sin(f), K = cos(2 * f), Z = sin(2 * f), d = 2 * c, g = borne((q - 0.24) / 0.48, 0, 1), ay = e * 0.62 + doux(g) * TAU + C.mp * borne(C.mx / 90, -1, 1) * 0.6, ax = mele(-0.2, -0.5, e) - C.mp * borne(C.my / 90, -1, 1) * 0.3, sa = -abs(sin(g * PI * 3)) * 15 * e, r = mele(0.86, 1.5, e);
      var carre = function (n, M) { F.pose([[0, -c], [d, -c], [d, c], [0, c]].map(function (p) { p = M(p[0], p[1]); return vire([p[0] - c * (1 - e), p[1], p[2] + c * e], ay, ax, 0.06 * sin(t), r, 0, sa); }), [0, 1, 1, 2, 2, 0][n], n ? 1 - [0, 1, 1, 0, 0, 0][n] : 1, { j: -0.3 }); };
      carre(0, function (u, v) { return [u - c, v, 0]; }); carre(1, function (u, v) { return [c + u * k, v, -u * z]; }); carre(2, function (u, v) { return [-c - u * k, -v, -u * z]; }); carre(3, function (u, v) { return [v, -c - u * k, -u * z]; }); carre(4, function (u, v) { return [-v, c + u * k, -u * z]; }); carre(5, function (u, v) { return [c + d * k + u * K, v, -d * z - u * Z]; }); F.peint();
    };
  }, 69);
/*[/pl-cube]*/

/*[pl-eventail facettes]*/
  dessin("pl-eventail", 180, 118, 13.5, function (D, C) {
    var F = Facettes(C);
    return function (t) {              // un éventail qui s'ouvre, s'agite et se ferme
      var n = 2 * borne(rond(9 * D.n), 4, 22), T = 6, q = tour(t / T, 1), o = q < 0.18 ? doux(q / 0.18) : q < 0.8 ? 1 : 1 - doux((q - 0.8) / 0.16), W = 0.06 + 2.45 * o, ag = q > 0.2 && q < 0.78 ? sin((q - 0.2) * T * 6.4) * 0.16 * sin((q - 0.2) / 0.58 * PI) : 0, i, x = C.x, pt = function (i, r) { var a = -PI / 2 - W / 2 + W * i / n + ag; return [cos(a) * r, sin(a) * r, i % 2 ? 7 : 0]; };
      for (i = 0; i < n; i += 2) { var u = pt(i + 1, 46); C.membre([[0, 0], [u[0], u[1]]], [2.2, 1.6], 2, { g: 0, i: 31 + i }); } for (i = 0; i < n; i++) F.pose([pt(i, 40), pt(i, 92), pt(i + 1, 92), pt(i + 1, 40)], i % 4 < 2 ? 0 : 1, 1, { j: -0.25, z: i, f: 1.3 }); F.peint();
      var a = pt(0, 94), b = pt(n, 94); C.membre([[0, 0], [b[0], b[1]]], [3.4, 2.8], 2, { i: 91 }); C.membre([[0, 0], [a[0], a[1]]], [3.4, 2.8], 2, { i: 90 }); C.rond(0, 0, 3.2, 1, { i: 92 });
    };
  }, 12);
/*[/pl-eventail]*/

/*[pl-guirlande crayon]*/
  dessin("pl-guirlande", function (D) { return 40 * borne(rond(5 * D.n), 2, 14) + 20; }, 92, 16, function (D, C, L) {
    var n = borne(rond(5 * D.n), 2, 14);
    return function (t) {              // des bonshommes découpés dans une bande pliée en accordéon
      var q = tour(t / 7, 1), o = 0.12 + 0.88 * (q < 0.25 ? doux(q / 0.25) : q < 0.78 ? 1 : 1 - doux((q - 0.78) / 0.2)), x = C.x, i, l = 40 * o, on = function (X) { return sin(X * 0.03 + t * 2) * 3 * o; }; for (i = 0; i < n; i++) {
        var X = (i - (n - 1) / 2) * l, s = i % 2 ? -1 : 1, p = Math.acos(borne(o, 0, 1)) * s, le = sin(t * 3 + i * PI) * 2.2 * o; x.save(); x.translate(X, on(X)); x.transform(o, s * 0.16 * sin(p * s), 0, 1, 0, 0);
        C.forme([-20, -56, -12, -58, -4.5, -57, -5.5, -62, -8.4, -69, -5, -77, 0, -79, 5, -77, 8.4, -69, 5.5, -62, 4.5, -57, 12, -58, 20, -56, 20, -49.5, 12, -49, 6.5, -46, 8, -34, 11, -24, 9 + le, -2, 15 + le, -1, 14 + le, 3, 3 + le * 0.6, 3, 1.5, -22, -1.5, -22, -3 + le * 0.6, 3, -14 + le, 3, -15 + le, -1, -9 + le, -2, -11, -24, -8, -34, -6.5, -46, -12, -49, -20, -49.5], i % 2 ? 1 : 0, { a: 1, s: -0.34 * (1 - o) * (i % 2 ? 1 : 0.3), i: 31 + i }); C.rond(0, -40, 1.5, 2, { g: 0, i: 61 + i }); C.rond(0, -46, 1.5, 2, { g: 0, i: 62 + i }); x.restore();
      }
    };
  }, 8);
/*[/pl-guirlande]*/
})(MepDecors.scenes, MepDecors.outils);
