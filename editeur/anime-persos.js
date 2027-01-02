/* Origami Atelier : les dessins animés, première partie : l'outil qui dessine, et les personnages.
   Un dessin animé est un décor comme les autres (anime-decor.js le joue, D est ce qu'il lui donne), mais il se pose comme un objet : une scène d'une taille
   fixe, en unités (un corps debout en fait 100), agrandie pour tenir dans sa boîte. Ses réglages à lui : st le style du dessin, co ce qu'il porte sur la tête,
   mi retourné comme dans un miroir, sol 0 sans la ligne du sol ; a son choix (ce qu'il jongle, comment il se tient…).
   Rien n'est une image : des os, des articulations et des traits, calculés à chaque instant. */
(function (S, O) {
  "use strict";
  var TAU = O.TAU, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor, rond = Math.round, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  var borne = O.borne, mele = O.mele, doux = O.doux, bruit = O.bruit, tour = function (v, l) { return (v % l + l) % l; };

/*[crayon]*/
  /* Le crayon : chaque pièce d'un dessin (une forme, un membre, un trait) se rend selon le style choisi.
     plein : des aplats, séparés par un fil de vide · contour : le trait seul · crayon : le trait et des hachures · serie : l'encre et la couleur mal calées, comme
     en sérigraphie · bd : l'encre autour de la couleur · papier : des papiers découpés, avec leur ombre */
  var Crayon = O.Crayon = function (D) {
    var x = D.x, st = D.d.st || "plein", C = { x: x, D: D, u: 1, e: D.e, tr: 0.42 * D.tr, st: st }, ENCRE = 3;
    var teinte = C.teinte = function (c, s) { return typeof c === "string" ? c : s ? D.ombre(c, s) : D.teinte(c); };
    C.J = function (i) { return D.main(i) * C.tr; };
    var op = function (o) { x.globalCompositeOperation = o; };
    C.gomme = function (p) { op("destination-out"); x.fillStyle = "#000"; x.fill(p); op("source-over"); };
    C.chemin = function (P, o) {       // P : [x, y, x, y…] ; o.a : à angles vifs, o.o : ouvert, o.i : le numéro de son tremblement
      var p = new Path2D(), Q = [], i, k; o = o || {}; k = (o.i || 0) * 37;
      for (i = 0; i < P.length; i++) Q.push(P[i] + C.J(k + i));
      if (o.a) { for (i = 0; i < Q.length; i += 2) p.lineTo(Q[i], Q[i + 1]); if (!o.o) p.closePath(); } else D.courbe(p, Q, !o.o);
      return p;
    };
    C.rend = function (p, c, o) {      // une pièce pleine ; o.s : plus claire ou plus sombre, o.g : 0, sans le fil de vide autour
      o = o || {}; var e = C.e; x.lineJoin = x.lineCap = "round";
      if (st === "contour" || st === "crayon") {
        x.strokeStyle = teinte(c === ENCRE ? 0 : c); x.lineWidth = e * (st === "crayon" ? 1.5 : 2.2); x.stroke(p); C.gomme(p); if (st === "contour" || c === ENCRE) return;      // l'encre a la couleur du fond : ici, rien que le tour
        x.save(); x.clip(p); x.strokeStyle = teinte(c); x.globalAlpha *= o.s < 0 ? 1 : 0.8; x.lineWidth = 0.55 * e; x.rotate((typeof c === "number" ? [0.7, -0.5, 1.2, 0.2][c % 4] : 0.4) + D.coup % 3 * 0.02); x.beginPath();
        for (var i = -130, d = o.s < 0 ? 1.5 : 2.2; i < 130; i++) { x.moveTo(-320, i * d + C.J(i + 200)); x.lineTo(320, i * d + C.J(i + 400)); } x.stroke(); x.restore(); return;
      }
      if (st === "serie") {
        x.strokeStyle = teinte(ENCRE); x.lineWidth = e * 1.7; x.stroke(p); C.gomme(p); op("destination-over"); x.save(); x.translate(1.5, 1.2); x.fillStyle = teinte(c, o.s); x.fill(p); x.restore(); op("source-over"); return;
      }
      if (st === "bd") { x.strokeStyle = teinte(ENCRE); x.lineWidth = e * 2.4; x.stroke(p); x.fillStyle = teinte(c, o.s); x.fill(p); return; }
      if (st === "papier") { var k = C.u * D.q; x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 2.6 * k; x.shadowOffsetX = 0.9 * k; x.shadowOffsetY = 1.4 * k; x.fillStyle = teinte(c, o.s); x.fill(p); x.shadowColor = "transparent"; return; }
      if (o.g !== 0) { op("destination-out"); x.strokeStyle = "#000"; x.lineWidth = 1.3; x.stroke(p); op("source-over"); }
      x.fillStyle = teinte(c, o.s); x.fill(p); if (o.j != null) { x.strokeStyle = teinte(c, borne((o.s || 0) + o.j, -1, 1)); x.lineWidth = 0.5 * e; x.stroke(p); }      // o.j : une arête, plus claire ou plus sombre
    };
    C.forme = function (P, c, o) { var p = C.chemin(P, o); C.rend(p, c, o); return p; };
    C.ovale = function (X, Y, a, b, r, c, o) {
      for (var i = 0, P = [], n = 12, q, u = cos(r || 0), v = sin(r || 0); i < n; i++) { q = i * TAU / n; var U = cos(q) * a * 1.035, V = sin(q) * b * 1.035; P.push(X + U * u - V * v, Y + U * v + V * u); } return C.forme(P, c, o);
    };
    C.rond = function (X, Y, r, c, o) { return C.ovale(X, Y, r, r, 0, c, o); };
    C.trait = function (P, c, e, o) {  // un trait ; e : son épaisseur (1 : celle du dessin)
      o = o || {}; var p = C.chemin(P, { o: !o.f, a: o.a, i: o.i }); x.lineJoin = x.lineCap = "round"; x.strokeStyle = teinte(c === ENCRE && (st === "contour" || st === "crayon") ? 0 : c, o.s); x.lineWidth = (e || 1) * C.e;
      if (st === "papier" && !o.p) { var k = C.u * D.q; x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 1.6 * k; x.shadowOffsetY = 1 * k; } x.stroke(p); x.shadowColor = "transparent"; return p;
    };
    C.anneau = function (X, Y, a, b, r, c, e, o, q0, q1) {      // un ovale en trait, ou l'arc de q0 à q1
      var P = [], n = 24, i, q, u = cos(r || 0), v = sin(r || 0), f = q0 == null; for (i = 0; i <= n - (f ? 1 : 0); i++) { q = f ? i * TAU / n : mele(q0, q1, i / n); var U = cos(q) * a, V = sin(q) * b; P.push(X + U * u - V * v, Y + U * v + V * u); } return C.trait(P, c, e, Object.assign({ f: f }, o));
    };
    C.membre = function (P, E, c, o) { // un bras, une jambe : un trait qui passe par des points et change d'épaisseur en route
      var p = new Path2D(), i, k = ((o || {}).i || 0) * 37 + 900, Q = P.map(function (a, j) { return [a[0] + C.J(k + j), a[1] + C.J(k + j + 9)]; }), a, b, l, ux, uy, n, m;
      for (i = 0; i < Q.length; i++) {
        n = Q[i]; p.moveTo(n[0] + E[i] / 2, n[1]); p.arc(n[0], n[1], E[i] / 2, 0, TAU, true); if (!i) continue;
        m = Q[i - 1]; ux = n[0] - m[0]; uy = n[1] - m[1]; l = 2 * (hyp(ux, uy) || 1); a = E[i - 1] / l; b = E[i] / l;
        p.moveTo(m[0] - uy * a, m[1] + ux * a); p.lineTo(n[0] - uy * b, n[1] + ux * b); p.lineTo(n[0] + uy * b, n[1] - ux * b); p.lineTo(m[0] + uy * a, m[1] - ux * a); p.closePath();
      }
      C.rend(p, c, o); return p;
    };
    C.sol = function (a, b, y, c) {    // la ligne du sol, de a à b
      if (D.d.sol === 0) return; for (var i = 0, P = [], n = 14; i <= n; i++) P.push(mele(a, b, i / n), (y || 0) + C.J(i + 700) * 1.3); C.trait(P, c == null ? 2 : c, 1.1, { p: 1, i: 21 });
    };
    return C;
  };
  /* Inscrit un dessin : l, h la taille de sa scène ; t0 le moment où il se montre immobile ; f(D, C) rend la fonction qui dessine, le sol en y = 0 (marge en dessous : b ; "c" : l'origine au milieu). */
  var dessin = O.dessin = function (nom, l, h, t0, f, b) {
    S[nom] = function (D) {
      var C = Crayon(D), L = typeof l === "function" ? l(D) : l, H = typeof h === "function" ? h(D) : h, g = f(D, C, L, H), B = b == null ? 7 : b === "c" ? H / 2 : b;
      return function (t, dt) {
        var x = D.x, u = C.u = min(D.w / L, D.h / H) * D.k, m = D.m, s = D.d.mi ? -1 : 1, X = D.w / 2, Y = D.h / 2 + (H / 2 - B) * u;
        C.mx = (m.x - X) / u * s; C.my = (m.y - Y) / u; C.mp = m.p * m.k; x.save(); x.translate(X, Y);
        for (var i = 0; i < m.clics.length; i++) { var c = m.clics[i], q = c.t / 0.55; if (q < 1 && c.x > -9 && c.y > -9 && c.x < D.w + 9 && c.y < D.h + 9) { q = sin(q * PI) * m.k; x.translate(0, -7 * q * u); x.scale(1 - 0.05 * q, 1 + 0.06 * q); } }      // un clic dessus : il saute
        x.scale(s * u, u); g(t, dt); x.restore();
      };
    };
    S[nom].t0 = t0; S[nom].prop = function (d) { var D = { n: d && d.n > 0 ? d.n / 100 : 1, d: d || {} }; return [l, h].map(function (v) { return typeof v === "function" ? v(D) : v; }); };      // ses proportions, pour la boîte où il se pose
  };
/*[/crayon]*/

/*[corps crayon]*/
  /* Un corps : P dit comment il se tient. h : [x, y] ses hanches ; s : 1 tourné vers la droite, -1 vers la gauche ; f : de profil (0) ou de face (1) ; t : son buste penché en avant,
     c : cambré ; n : sa tête penchée ; r : le corps entier tourné autour des hanches ; k : sa taille. Ses membres : bg, bd les bras (le lointain, le proche), jg, jd les jambes :
     [a, b] deux angles (a : 0 pend, PI/2 devant, PI en l'air ; b : le coude ou le genou plié ; pour un pied, un troisième : 0 pointé), ou { x, y, c, f } : où va la main, ou la cheville. */
  var BRAS = 15.5, AVANT = 15, CUISSE = 23.5, JAMBE = 23.5;
  var plie = O.plie = function (ax, ay, bx, by, l, m, s) {      // où se place le coude entre a et b ; trop loin, le bras reste tendu vers b
    var dx = bx - ax, dy = by - ay, d = borne(hyp(dx, dy), abs(l - m) + 0.01, l + m - 0.01), g = Math.atan2(dy, dx), q = Math.acos(borne((l * l + d * d - m * m) / (2 * l * d), -1, 1)), a = g - q * s;
    return [[ax + cos(a) * l, ay + sin(a) * l], [ax + cos(g) * d, ay + sin(g) * d]];
  };
  var squelette = O.squelette = function (P) {
    var s = P.s || 1, r = P.r || 0, cr = cos(r), sr = sin(r), t = P.t || 0, f = P.f || 0, k = P.k || 1, c = P.c || 0, n = P.n || 0, A = { k: k, s: s, f: f };
    var va = function (p, a, l) { var X = s * sin(a) * l * k, Y = cos(a) * l * k; return [p[0] + X * cr - Y * sr, p[1] + X * sr + Y * cr]; };
    A.h = [P.h[0], P.h[1]]; A.w = va(A.h, PI - t + c, 13); A.e = va(A.w, PI - t - c, 16); A.va = va;
    var cote = function (p, d) { return va(p, PI / 2 - t, d); };      // de travers, à angle droit du buste
    A.eg = cote(A.e, 1 + 5.6 * f); A.ed = cote(A.e, -1 - 5.6 * f); A.hg = cote(A.h, 0.8 + 2.6 * f); A.hd = cote(A.h, -0.8 - 2.6 * f);
    A.tete = va(A.e, PI - t - c - n, 12.6); A.ta = r + s * (t + c + n); A.cou = va(A.e, PI - t - c - n * 0.6, 6);
    var bras = function (b, o) { var j, m; if (Array.isArray(b)) { j = va(o, b[0], BRAS); m = va(j, b[0] + b[1], AVANT); return [o, j, m]; } j = plie(o[0], o[1], b.x, b.y, BRAS * k, AVANT * k, b.c || 1); return [o, j[0], j[1]]; };
    var jambe = function (b, o) {
      var j, m, p; if (Array.isArray(b)) { j = va(o, b[0], CUISSE); m = va(j, b[0] - b[1], JAMBE); p = va(m, b[0] - b[1] + (b[2] == null ? 1.25 : b[2]), 7.5); return [o, j, m, p]; }
      j = plie(o[0], o[1], b.x, b.y, CUISSE * k, JAMBE * k, b.c || s); p = b.f || 0; return [o, j[0], j[1], [j[1][0] + s * cos(p) * 7.5 * k, j[1][1] + sin(p) * 7.5 * k]];
    };
    A.bg = bras(P.bg, A.eg); A.bd = bras(P.bd, A.ed); A.jg = jambe(P.jg, A.hg); A.jd = jambe(P.jd, A.hd); A.mg = A.bg[2]; A.md = A.bd[2]; return A;
  };
  var coiffe = function (C, X, Y, a, k, s, co, c) {      // ce qu'il a sur la tête, dans le repère de la tête
    var x = C.x, D = C.D; if (!co) return; x.save(); x.translate(X, Y); x.rotate(a); x.scale(s * k, k);
    if (co === "chignon") { C.rond(-3.2, -8.6, 3.6, 0, { i: 51 }); }
    else if (co === "melon") { C.forme([-6.4, -3.6, -6.4, -10.5, 0, -12.6, 6.4, -10.5, 6.4, -3.6], c, { i: 52 }); C.membre([[-9.4, -3.6], [9.4, -3.6]], [2.2, 2.2], c, { i: 53 }); }
    else if (co === "haut") { C.forme([-5.4, -4, -6.2, -18, 6.2, -18, 5.4, -4], c, { a: 1, i: 54 }); C.membre([[-9.6, -4], [9.6, -4]], [2.3, 2.3], c, { i: 55 }); C.membre([[-5, -6.4], [5, -6.4]], [2.1, 2.1], 1, { g: 0, i: 56 }); }
    else if (co === "pointu") { C.forme([-6.6, -3.4, 0.5, -20, 6.6, -3.4], c, { a: 1, i: 57 }); C.rond(0.5, -20.5, 2.6, 1, { i: 58 }); }
    else if (co === "queue") { var q = sin(D.t * 3.1) * 2 + C.J(5); C.forme([-3, -7, -9, -8, -14 - q, -1, -14.5 + q, 9, -10, 3, -5.5, -1], 0, { i: 59 }); }
    else if (co === "bonnet") { C.forme([-6.9, -1.6, -7, -9.4, 0, -11.4, 7, -9.4, 6.9, -1.6], c, { i: 60 }); C.rond(0, -11.6, 2.7, 1, { i: 61 }); }
    else if (co === "cheveux") { C.forme([-7.6, 6, -8.6, -5, -4, -10, 3, -10, 6.8, -5.6, 3, -5, -1.6, -3.4, -2.6, 5], c, { i: 62 }); }
    else if (co === "nez") { C.rond(6.9, 0.6, 2.5, c, { i: 63 }); }
    x.restore();
  };
  var tete = O.tete = function (C, X, Y, a, k, s, f, co, c) {      // de profil, elle a un nez ; de face, non
    var x = C.x, n = 2.1 * (1 - f); x.save(); x.translate(X, Y); x.rotate(a); x.scale(s * k, k);
    C.forme([-6.3, -2, -4.6, -7.4, 1, -8, 5.2, -5.4, 6, -1.6, 6.1 + n, 1.2, 5.6, 2.6, 4.6, 6, 1, 8.4, -3.6, 6.4], c || 0, { i: 50 }); x.restore(); coiffe(C, X, Y, a, k, s, co, 2);
  };
  /* Dessine un corps. o.co : sa coiffe quand on n'a rien choisi ; o.raye : un maillot rayé ; o.tutu ; o.court : 0, sans culotte ; o.av(A), entre le lointain et le buste ; o.pr(A), avant le bras proche ;
     o.sansTete, o.bas (les jambes seules), o.buste (le haut seul) ; o.cs : ses deux couleurs, le corps et le costume. */
  var corps = O.corps = function (C, P, o) {
    o = o || {}; var A = squelette(P), k = A.k, f = A.f, D = C.D, cs = o.cs || [0, 1], c0 = cs[0], c1 = cs[1], i0 = o.i || 0, loin = f > 0.6 ? 0 : -0.24, E = function () { return [].map.call(arguments, function (v) { return v * k; }); }, co = D.d.co == null || D.d.co === "" ? o.co : D.d.co;
    var bras = function (B, s, i) { C.membre(B, E(5.8, 4.7, 3.7), c0, { s: s, i: i0 + i }); }, jambe = function (B, s, i) {
      C.membre(B, E(9.6, 6.9, 4.4, 2.9), c0, { s: s, i: i0 + i }); if (o.court !== 0) { var h = B[0], g = B[1]; C.membre([h, [mele(h[0], g[0], 0.5), mele(h[1], g[1], 0.5)]], E(10.6, 9.6), c1, { s: s, i: i0 + i + 1, g: 0 }); }
    };
    if (o.bas !== 1) bras(A.bg, loin, 1); if (!o.buste) jambe(A.jg, loin, 3); if (o.av) o.av(A);
    if (o.buste !== 1 && f > 0.6) jambe(A.jd, 0, 5);
    if (!o.bas || o.bas === 2) {
      var n = function (p, q, l) { var dx = q[0] - p[0], dy = q[1] - p[1], d = hyp(dx, dy) || 1; return [-dy / d * l * k, dx / d * l * k]; }, a = n(A.h, A.e, 5.6 + 2.4 * f), b = n(A.h, A.e, 4.4 + 1.1 * f), g = n(A.w, A.e, 5.6 + 3.8 * f), h = A.h, w = A.w, e = A.e, u = [(e[0] - w[0]) * 0.16, (e[1] - w[1]) * 0.16], v = [(w[0] - h[0]) * 0.34, (w[1] - h[1]) * 0.34];
      var p = C.forme([e[0] + g[0] + u[0], e[1] + g[1] + u[1], w[0] + b[0], w[1] + b[1], h[0] + a[0], h[1] + a[1], h[0] + a[0] * 0.7 - v[0], h[1] + a[1] * 0.7 - v[1], h[0] - a[0] * 0.7 - v[0], h[1] - a[1] * 0.7 - v[1], h[0] - a[0], h[1] - a[1], w[0] - b[0], w[1] - b[1], e[0] - g[0] + u[0], e[1] - g[1] + u[1]], c1, { i: i0 + 7 });
      if (o.raye && C.st !== "contour" && C.st !== "crayon") { var x = C.x, j; x.save(); x.clip(p); x.strokeStyle = C.teinte(2); x.lineWidth = 2.1 * k; x.beginPath(); for (j = 0; j < 7; j++) { var q = j / 6 * 1.1 - 0.05, X = mele(h[0], e[0], q), Y = mele(h[1], e[1], q); x.moveTo(X + a[0] * 2, Y + a[1] * 2); x.lineTo(X - a[0] * 2, Y - a[1] * 2); } x.stroke(); x.restore(); }
      if (o.tutu) { var T = [], R = 17 * k, m = Math.atan2(a[1], a[0]), z; for (z = 0; z < 22; z++) { var an = z * TAU / 22, l = (z % 2 ? 1 : 0.8) * R; var U = cos(an) * l, V = sin(an) * l * 0.34 + sin(D.t * 4 + z) * 0.5; T.push(h[0] + U * cos(m) - V * sin(m), h[1] + U * sin(m) + V * cos(m)); } C.forme(T, o.tutu === true ? 1 : o.tutu, { a: 1, i: i0 + 8 }); }
      if (!o.sansTete) { C.membre([A.e, A.cou], E(5, 4.6), c0, { i: i0 + 9, g: 0 }); tete(C, A.tete[0], A.tete[1], A.ta, k, A.s, f, co, c0); }
    } else if (o.bas) C.membre([A.hg, A.hd], E(10.6, 10.6), c1, { i: i0 + 7, g: 0 });
    if (!o.buste && f <= 0.6) jambe(A.jd, 0, 5); if (o.pr) o.pr(A); if (o.bas !== 1) bras(A.bd, 0, 11);
    if (o.rivets) [A.eg, A.bg[1], A.ed, A.bd[1], A.hg, A.jg[1], A.hd, A.jd[1], A.jg[2], A.jd[2], A.mg, A.md].forEach(function (p, i) { C.rond(p[0], p[1], 1.5 * k, 2, { g: 0, i: 70 + i }); });
    return A;
  };
  /* Entre deux poses, ou le long d'une suite de poses [durée, pose] qui recommence. */
  var entre = O.entre = function (a, b, q) {
    if (typeof a === "number") return mele(a, typeof b === "number" ? b : a, q); if (Array.isArray(a)) return a.map(function (v, i) { return entre(v, b && b[i], q); });
    if (a && typeof a === "object") { var o = {}, k; for (k in a) o[k] = entre(a[k], b ? b[k] : null, q); return o; } return a;
  };
  var poses = O.poses = function (t, L, pas) {      // pas : la part de chaque durée passée à bouger, le reste à tenir la pose
    var T = 0, i; for (i = 0; i < L.length; i++) T += L[i][0]; t = tour(t, T); for (i = 0; t >= L[i][0]; i++) t -= L[i][0]; return entre(L[i][1], L[(i + 1) % L.length][1], doux((t / L[i][0] - 1 + (pas || 1)) / (pas || 1)));
  };
/*[/corps]*/

/* ========== les personnages ========== */
/* Debout, les hanches sont à 49 au-dessus du sol, les épaules à 78, le haut du crâne à 99, les mains levées à 109. */

/*[pe-jongleur corps]*/
  dessin("pe-jongleur", 116, 196, 13.3, function (D, C) {
    var genre = +D.d.a || 0, n = borne(rond(5 * D.n), 1, 11), F = D.feuille;
    var objet = function (X, Y, a, i) {
      var x = C.x, c = [2, 1, 0][i % 3]; x.save(); x.translate(X, Y); x.rotate(a);
      if (genre === 1 || genre === 3) { C.membre([[0, 11], [0, 2], [0, -7], [0, -11]], [2.4, 2.2, 6.4, 3.6], c, { i: 80 + i }); if (genre === 3) { var z = D.t * 9 + i * 2; x.rotate(-a); C.forme([-3.4, 0, -3 + sin(z), -7, sin(z * 1.3) * 2, -15 - 2 * sin(z * 1.7), 3 + sin(z + 1), -7, 3.4, 0, 0, 2.6], i % 2 ? "#ffb52e" : "#ff7a1a", { i: 100 + i }); } }
      else if (genre === 2) C.anneau(0, 0, 7.4, 7.4 * max(0.16, abs(cos(a * 0.7 + i))), 0, c, 2.3, { i: 80 + i });
      else if (genre === 4) { C.forme([-4.4, 2, -5, -7, 5, -7, 4.4, 2], c, { a: 1, i: 80 + i }); C.membre([[-8, 2.4], [8, 2.4]], [2, 2], c, { i: 90 + i }); }
      else C.rond(0, 0, 4.5, c, { i: 80 + i });
      x.restore();
    };
    return function (t) {
      var d = n > 4 ? 1.5 : 1.25, bt = (0.34 + 0.016 * n) * (genre ? 1.12 : 1), T = t / bt + 60, H = min(38 + n * 15, 112), A = 21, y0 = -62 + 2 * sin(t * 2.2), cx = bruit(t * 0.3, 4) * 5, i, L = [];
      var ou = function (b) {          // lancé de l'intérieur d'une main, rattrapé à l'extérieur, porté de l'un à l'autre
        var k = sol((T - b) / n), T0 = b + k * n, q = (T - T0) / (n - d), m0 = tour(T0, 2) < 1 ? -1 : 1, m1 = n % 2 ? -m0 : m0, a = m0 * A * 0.42, z = m1 * A, r = (q < 1 ? q : 1) * TAU * (genre === 1 || genre === 3 ? 1 : genre === 4 ? 1 : 0);
        if (n === 1) { a = m0 * A * 0.6; z = -m0 * A; } if (q < 1) return [cx + mele(a, z, q), y0 - 4 * H * q * (1 - q), r * (m0 || 1), 0]; q = (T - T0 - n + d) / d; return [cx + mele(z, m1 * A * 0.42, doux(q)), y0 + sin(q * PI) * 8, r, 1];
      };
      var main_ = function (s) {       // une main porte pendant d temps, puis revient chercher la suivante
        var q = tour(T - (s < 0 ? 0 : 1), 2); return q > 2 - d ? [cx + s * mele(A, A * 0.42, doux((q - 2 + d) / d)), y0 + sin((q - 2 + d) / d * PI) * 8 + 4] : [cx + s * mele(A * 0.42, A, doux(q / (2 - d))), y0 + 4 - sin(q / (2 - d) * PI) * 3];
      };
      for (i = 0; i < n; i++) L.push(ou(i)); var g = main_(-1), e = main_(1), pl = 3 + 1.6 * sin(t * 4.4) * (n > 2 ? 1 : 0.4), y = -48 + pl, haut = L.reduce(function (a, b) { return b[1] < a[1] ? b : a; }, L[0]);
      C.sol(-34, 34);
      corps(C, { h: [cx * 0.6, y], f: 0.9, t: 0.02 + cx * 0.01, n: borne((haut[0] - cx) * 0.014, -0.3, 0.3), bg: { x: e[0], y: e[1], c: 1 }, bd: { x: g[0], y: g[1], c: -1 }, jg: { x: 11, y: -2, c: 1, f: 0.1 }, jd: { x: -11, y: -2, c: -1, f: PI - 0.1 } }, { raye: 1, co: "melon" });
      L.forEach(function (p, i) { objet(p[0], p[1], p[2], i); });
    };
  });
/*[/pe-jongleur]*/

/*[marcher]*/
  var pas = function (q, l, h, appui) {      // où est la cheville dans un pas, q de 0 à 1 : elle recule avec le sol, puis revient en l'air
    appui = appui || 0.58; q = tour(q, 1); if (q < appui) return { x: l * (0.5 - q / appui), y: -2.4, f: q > appui * 0.72 ? (q / appui - 0.72) * 2.6 : q < 0.07 ? -0.35 + q * 5 : 0 }; q = (q - appui) / (1 - appui); return { x: l * (doux(q) - 0.5), y: -2.4 - sin(q * PI) * h, f: mele(0.75, -0.35, q) };
  };
  var defile = function (C, a, b, x0) { if (C.D.d.sol === 0) return; var i, n = 7, l = (b - a) / n, X; for (i = 0; i < n; i++) { X = a + tour(i * l - x0, b - a); var L = l * (0.35 + 0.4 * abs(C.D.j(i * 5))), q = min(1, (X - a) / 12, (b - X) / 12); C.trait([X, C.J(i) * 0.6, min(b, X + L), C.J(i + 3) * 0.6], 2, 1.1 * max(0.1, q), { p: 1, i: i + 30 }); } };      // le sol qui passe sous ses pieds
/*[/marcher]*/

/*[parapluie crayon]*/
  /* Un parapluie ouvert, tenu en X, Y, penché de a. */
  var parapluie = function (C, X, Y, a, k) {
    var x = C.x, i, P, R = 31; x.save(); x.translate(X, Y); x.rotate(a); x.scale(k, k); C.trait([0, 5, 0, -48], 2, 1.7, { i: 41 }); C.trait([0, 5, 0, 9, 3, 11, 6, 9, 6, 7], 2, 1.7, { i: 42 });
    for (i = 0; i < 4; i++) { var u = -R + i * R / 2, v = u + R / 2, h = function (X) { return X * 0.5; }; P = [u, -26, mele(u, v, 0.5), -30, v, -26]; C.forme(P.concat([h(v) * 1.3, -41.5 + abs(v) * 0.13, 0, -48.6, h(u) * 1.3, -41.5 + abs(u) * 0.13]), i % 2 ? 1 : 2, { i: 43 + i }); } C.trait([0, -47, 0, -52], 2, 1.6, { i: 49 }); x.restore();
  };
/*[/parapluie]*/

/*[pe-marche corps marcher parapluie]*/
  dessin("pe-marche", 104, 118, 13.05, function (D, C) {
    var g = +D.d.a || 0;
    return function (t) {
      var q = t * 0.92, l = 30, a = pas(q, l, 8), b = pas(q + 0.5, l, 8), y = -47.6 - 1.5 * cos(q * 2 * TAU), s = sin(q * TAU), bal = 0.55;
      defile(C, -48, 48, q * l * 2 / 1.16);
      var mal = function (A) { if (g !== 1) return; var m = A.md, x = C.x; x.save(); x.translate(m[0], m[1]); x.rotate(s * 0.13); C.anneau(0, 1.2, 4, 3, 0, 2, 1.5, { i: 71 }); C.forme([-13, 4, 13, 4, 13, 21, -13, 21], 2, { a: 1, i: 72 }); C.trait([-7.5, 4, -7.5, 21], 3, 1.2, { i: 73, p: 1 }); C.trait([7.5, 4, 7.5, 21], 3, 1.2, { i: 74, p: 1 }); x.restore(); };
      corps(C, { h: [0, y], t: 0.1 + 0.02 * s, n: -0.06, bg: g === 2 ? [1.5, 1.15] : [s * bal, 0.35 + 0.25 * max(0, s)], bd: g === 1 ? [-s * 0.12, 0.05] : [-s * bal, 0.35 + 0.25 * max(0, -s)], jg: { x: a.x, y: a.y, f: a.f }, jd: { x: b.x, y: b.y, f: b.f } },
        { co: "melon", av: function (A) { if (g === 2) parapluie(C, A.mg[0], A.mg[1], 0.16 + s * 0.03, 0.8); }, pr: mal });
    };
  });
/*[/pe-marche]*/

/*[pe-course corps marcher]*/
  dessin("pe-course", 128, 118, 13.1, function (D, C) {
    return function (t) {
      var q = t * 1.5, l = 52, a = pas(q, l, 24, 0.34), b = pas(q + 0.5, l, 24, 0.34), y = -46 - 4.5 * abs(sin(q * TAU + 0.5)), s = sin(q * TAU), i;
      defile(C, -60, 60, q * l / 0.34);
      for (i = 0; i < 4; i++) { var v = tour(t * 1.7 + i * 0.37, 1), Y = -28 - i * 17; C.trait([-24 - v * 30, Y, -34 - v * 30 - 10 * sin(v * PI), Y], 2, 1.1 * sin(v * PI), { i: 30 + i }); }
      corps(C, { h: [-3, y], t: 0.34, n: -0.22, bg: [s * 1.1 + 0.2, 1.5], bd: [-s * 1.1 + 0.2, 1.5], jg: { x: a.x + 3, y: a.y, f: a.f * 1.5 }, jd: { x: b.x + 3, y: b.y, f: b.f * 1.5 } }, { co: "queue" });
    };
  });
/*[/pe-course]*/

/*[pe-fil corps parapluie]*/
  dessin("pe-fil", 300, 150, 16.4, function (D, C) {
    var S0 = 19, o = +D.d.a || 0;
    return function (t) {              // elle traverse, se retourne, et revient
      var DUR = 13, q = tour(t / DUR, 2), s = q < 1 ? 1 : -1, av = mele(-1, 1, borne((q % 1) * 1.1 - 0.05, 0, 1)) * 116 * s, p = (av * s + 400) / S0, n = sol(p), f = p - n, a = doux(f * 1.12), y0 = -24, creux = function (X) { return y0 + 13 * (1 - (X * X) / 22500) * (1 - abs(X - av) / 420) + 5 * (1 - min(1, abs(X - av) / 90)) + bruit(X * 0.02, t * 0.4) * 1.4; };
      var ici = function (k) { return ((k + 0.3) * S0 - 400) * s; }, A = { x: ici(n) }, B = { x: mele(ici(n - 1), ici(n + 1), a) }; A.y = creux(A.x) - 2.2; B.y = creux(B.x) - 2.2 - sin(borne(f * 1.12, 0, 1) * PI) * 6; if (n % 2) { var z = A; A = B; B = z; }
      var ba = bruit(t * 0.6, 20) * 0.32 + 0.06 * sin(t * 2.3), hx = mele((A.x + B.x) / 2, av, 0.35), hy = creux(hx) - 47.5, i, L = []; for (i = 0; i <= 30; i++) L.push(-150 + i * 10, creux(-150 + i * 10));
      C.trait([-147, 7, -147, creux(-150) - 6], 2, 2.6, { a: 1, i: 31 }); C.trait([147, 7, 147, creux(150) - 6], 2, 2.6, { a: 1, i: 32 }); C.trait(L, 2, 1.3, { i: 33 });
      var P = { h: [hx, hy], s: s, t: ba * 0.7, n: -ba * 0.5, f: 0.25, jg: { x: A.x, y: A.y }, jd: { x: B.x, y: B.y } };
      if (o === 1) { P.bg = [1.9 - ba, 0.5]; P.bd = [-1.25 - ba, 0.1]; corps(C, P, { co: "chignon", tutu: 1, av: function (A) { parapluie(C, A.mg[0], A.mg[1], -ba * 1.4, 0.62); } }); return; }
      if (o === 2) { P.bg = [1.5 + ba, 0.1]; P.bd = [-1.5 + ba, -0.1]; P.t *= 1.5; corps(C, P, { co: "chignon", tutu: 1 }); return; }
      var mx = hx + s * 8, my = hy - 14, pe = -ba * 0.9, bout = function (l) { return [mx + cos(pe) * l, my + sin(pe) * l + abs(l * l * l) * 0.00004]; }, g = bout(s * 9), e = bout(-s * 9); P.bg = { x: g[0], y: g[1], c: s }; P.bd = { x: e[0], y: e[1], c: s };
      corps(C, P, { co: "chignon", tutu: 1, pr: function () { for (var i = -6, L = []; i <= 6; i++) { var b = bout(i * 10); L.push(b[0], b[1]); } C.trait(L, 2, 2, { i: 34 }); } });
    };
  }, 10);
/*[/pe-fil]*/

/*[pe-monocycle corps]*/
  dessin("pe-monocycle", 120, 132, 13.4, function (D, C) {
    return function (t) {
      var X = sin(t * 1.25) * 15 + bruit(t * 0.5, 3) * 6, R = 17.5, ph = X / R * 1.5 + 0.6, v = cos(t * 1.25), pe = v * 0.07 + bruit(t, 9) * 0.06, sx = X - pe * 42, sy = -60, i, L;
      C.sol(-50, 50); var pi = function (k) { return { x: X + cos(ph + k * PI) * 8.5, y: -R + sin(ph + k * PI) * 8.5 - 2, c: 1, f: 0.15 }; }, a = pi(0), b = pi(1);
      var roue = function () {
        C.anneau(X, -R - 1, R, R, 0, 2, 2.7, { i: 31 }); for (i = 0; i < 6; i++) { var g = ph + i * PI / 6; C.trait([X + cos(g) * R, -R - 1 + sin(g) * R, X - cos(g) * R, -R - 1 - sin(g) * R], 2, 0.55, { a: 1, i: 32 + i, p: 1 }); } C.trait([a.x, a.y + 2, b.x, b.y + 2], 2, 1.7, { a: 1, i: 39 }); C.trait([X, -R - 1, sx, sy + 7], 2, 2.3, { a: 1, i: 40 }); C.membre([[sx - 7, sy + 5.4], [sx + 7, sy + 6]], [4, 3], 2, { i: 41 });
      };
      corps(C, { h: [sx, sy], t: pe * 1.6 + 0.05, n: -pe, f: 0.35, bg: [1.45 + bruit(t * 0.9, 1) * 0.5, 0.15], bd: [-1.35 + bruit(t * 0.9, 5) * 0.5, -0.15], jg: a, jd: b }, { co: "pointu", raye: 1, av: roue });
    };
  });
/*[/pe-monocycle]*/

/*[pe-cyr corps]*/
  dessin("pe-cyr", 176, 122, 14.6, function (D, C) {
    return function (t) {              // la roue tourne sur elle-même et se couche un peu, comme une pièce de monnaie
      var R = 52, X = sin(t * 0.7) * 26, rot = t * 1.35, pl = 0.42 + 0.58 * abs(cos(t * 0.62)), pen = sin(t * 0.62) * 0.16, x = C.x; C.sol(-84, 84);
      var P = function (a) { a = a * PI / 180 + rot; return [sin(a) * (R - 2), -cos(a) * (R - 2)]; }, mg = P(38), md = P(-38), pg = P(152), pd = P(208);
      x.save(); x.translate(X, -R * (1 - 0.03 * abs(pen)) - 1.5); x.rotate(pen); x.scale(pl, 1); C.anneau(0, 0, R, R, 0, 2, 3.4, { i: 31 }); var g = C.e; C.e = g * 0.8; C.anneau(0, 0, R - 3.2, R - 3.2, 0, 1, 0.8, { i: 32, p: 1 }); C.e = g;
      var hy = 4; corps(C, { h: [-sin(rot) * hy * 1, cos(rot) * hy], r: rot, f: 1, n: 0.1 * sin(t * 2), bg: { x: mg[0], y: mg[1], c: -1 }, bd: { x: md[0], y: md[1], c: 1 }, jg: { x: pg[0], y: pg[1], c: 1, f: rot }, jd: { x: pd[0], y: pd[1], c: -1, f: PI + rot } }, { co: "chignon" }); x.restore();
    };
  });
/*[/pe-cyr]*/

/*[pe-trapeze corps]*/
  dessin("pe-trapeze", 210, 222, 12.75, function (D, C) {
    var o = +D.d.a || 0;
    return function (t) {
      var Lg = o ? 112 : 158, om = o ? 2.2 : 1.9, A = o ? 0.5 : 0.42, th = A * sin(t * om), vi = A * cos(t * om), x = C.x, W = 12; x.save(); x.translate(0, -216); x.rotate(-th);
      var cordes = function () { C.trait([-W, 0, -W + vi * 5, Lg * 0.5, -W, Lg], 2, 1.1, { i: 31 }); C.trait([W, 0, W + vi * 5, Lg * 0.5, W, Lg], 2, 1.1, { i: 32 }); C.membre([[-W - 3.5, Lg], [W + 3.5, Lg]], [3, 3], 2, { i: 33 }); };
      if (o === 1) { cordes(); corps(C, { h: [vi * -9, Lg + 57], t: -vi * 0.16, f: 0.8, n: 0.05, bg: { x: 7, y: Lg + 1.5, c: 1 }, bd: { x: -7, y: Lg + 1.5, c: -1 }, jg: [-vi * 0.75 + 0.06, 0.15 + 0.3 * max(0, vi), 0.1], jd: [-vi * 0.6 - 0.1, 0.15 + 0.3 * max(0, vi), 0.1] }, { co: "queue" }); }
      else if (o === 2) { corps(C, { h: [0, Lg + 24.5], r: PI, t: vi * 0.2, c: 0.1, f: 0.2, bg: [PI - 0.25 + vi * 0.7, 0.2], bd: [PI + 0.15 + vi * 0.7, 0.2], jg: [0.05, 2.35, 0.2], jd: [-0.05, 2.45, 0.2] }, { co: "queue", av: cordes }); }
      else { var q = sin(t * om + 0.9), a = 1.2 + 0.15 * q; C.trait([-W, 0, -W - vi * 4, Lg * 0.5, -W, Lg], 2, 1.1, { i: 31 }); corps(C, { h: [-2, Lg - 7], t: -0.32 * q - 0.05, c: 0.06 * q, n: 0.1, f: 0.35, bg: { x: W, y: Lg - 35, c: -1 }, bd: { x: -W, y: Lg - 35, c: 1 }, jg: [a + 0.1, 0.75 - 0.7 * q, 0.5], jd: [a, 0.9 - 0.7 * q, 0.5] }, { co: "queue", av: function () { C.trait([W, 0, W - vi * 4, Lg * 0.5, W, Lg], 2, 1.1, { i: 32 }); C.membre([[-W - 3.5, Lg], [W + 3.5, Lg]], [3.4, 3.4], 2, { i: 33 }); } }); }
      x.restore();
    };
  });
/*[/pe-trapeze]*/

/*[pe-corde corps]*/
  dessin("pe-corde", 86, 214, 13.9, function (D, C) {
    return function (t) {              // un temps pour les bras, un temps pour les jambes
      var q = tour(t * 0.62, 1), m = t * 0.62 * 30, hau = 207, x0 = function (y) { return sin(y * 0.02 + t * 1.3) * 3 * borne((y + 70) / 60, 0, 1) + sin(t * 0.8) * 2; }, i, L = [], P = []; for (i = 0; i <= 20; i++) { var y = -hau + i * (hau - 3) / 20; L.push(x0(y), y); } C.trait(L, 2, 2.6, { i: 31 });
      for (i = 0; i < 24; i++) { y = -hau + tour(i * 9 + m, hau - 6); C.trait([x0(y) - 1.4, y + 1.6, x0(y) + 1.4, y - 1.6], 3, 0.7, { i: 32 + i, p: 1 }); }
      var tr = function (d, a, l) { var k = tour(q + d, 1); return k < 0.72 ? a + l * (k / 0.72) : a + l * (1 - doux((k - 0.72) / 0.28)); }, yh = -84 + 4 * sin(q * TAU * 2 + 0.6), g = tr(0, yh - 62, 26), e = tr(0.5, yh - 62, 26), p = tr(0.25, yh + 20, 15), b = tr(0.32, yh + 22, 15);
      corps(C, { h: [-9, yh], t: 0.12 + 0.06 * sin(q * TAU), n: -0.3, f: 0.3, bg: { x: x0(g), y: g, c: 1 }, bd: { x: x0(e), y: e, c: 1 }, jg: { x: x0(p) - 1, y: p, c: 1, f: 0.9 }, jd: { x: x0(b) - 2, y: b, c: 1, f: 0.9 } }, { co: "chignon" });
    };
  }, 4);
/*[/pe-corde]*/

/*[pe-equilibre corps]*/
  dessin("pe-equilibre", 138, function (D) { return +D.d.a ? 166 : 132; }, 13.2, function (D, C) {
    var o = +D.d.a || 0, h = o ? 34 : 0, J = [[2.4, { jg: [0.02, 0, 0.1], jd: [-0.02, 0, 0.1], c: 0 }], [2.6, { jg: [1.28, 0, 0.1], jd: [-1.25, 0, 0.1], c: 0.05 }], [2.4, { jg: [1.15, 1.9, 0.1], jd: [-0.85, 0.1, 0.1], c: 0.1 }], [2.4, { jg: [0.35, 1.5, 0.1], jd: [0.25, 1.7, 0.1], c: -0.1 }], [2.6, { jg: [-0.95, 1.2, 0.1], jd: [-0.6, 1.5, 0.1], c: 0.34 }]];
    return function (t) {
      var P = poses(t, J, 0.45), w = bruit(t * 1.1, 2) * 0.12 + 0.02 * sin(t * 7), y = -h - 2, une = o === 2; C.sol(-52, 52); P.r = PI; P.f = 0.3; P.t = w; P.n = -0.3; P.h = [w * -40, y - 58.5];
      if (o) { C.membre([[une ? 0 : -6, 0], [une ? 0 : -6, y + 1]], [2.6, 2.6], 2, { i: 31 }); C.membre([[une ? -4 : -10, y + 1], [une ? 4 : -2, y + 1]], [3, 3], 2, { i: 32 }); if (!une) { C.membre([[6, 0], [6, y + 1]], [2.6, 2.6], 2, { i: 33 }); C.membre([[2, y + 1], [10, y + 1]], [3, 3], 2, { i: 34 }); } C.membre([[-16, 0], [16, 0]], [3.4, 3.4], 2, { i: 35 }); }
      P.bg = une ? [-1.5 + w * 3, -0.2] : { x: 5.5, y: y - 1.5, c: 1 }; P.bd = { x: une ? 0 : -5.5, y: y - 1.5, c: une ? 1 : -1 }; corps(C, P, { co: "chignon" });
    };
  });
/*[/pe-equilibre]*/

/*[pe-porte corps]*/
  dessin("pe-porte", 126, function (D) { return +D.d.a === 1 ? 192 : +D.d.a === 2 ? 268 : 236; }, 13.6, function (D, C) {
    var o = +D.d.a || 0, J = [[2.6, { jg: [0.02, 0, 0.1], jd: [-0.02, 0, 0.1] }], [3, { jg: [1.2, 0, 0.1], jd: [-1.15, 0, 0.1] }], [2.6, { jg: [0.9, 1.8, 0.1], jd: [-0.7, 0.1, 0.1] }]];
    return function (t) {
      var pl = 1.2 + 0.9 * sin(t * 1.3), w = bruit(t * 0.9, 2) * 0.1, y = -49.4 + pl, N = o === 2 ? 3 : 2, i; C.sol(-46, 46);
      var bas = function (X, Y, P, co, cs, n) { return corps(C, Object.assign({ h: [X, Y], f: 0.9, n: 0, jg: { x: X + 10, y: Y + 47 - pl * (n ? 0 : 1), c: 1, f: 0.1 }, jd: { x: X - 10, y: Y + 47 - pl * (n ? 0 : 1), c: -1, f: PI - 0.1 } }, P), { co: co, cs: cs, i: n * 40, raye: n ? 0 : 1 }); };
      if (!o) {
        var mx = w * 26, my = y - 57 + 2 * sin(t * 1.3 + 1), P = poses(t, J, 0.45); bas(0, y, { bg: { x: mx + 6, y: my, c: 1 }, bd: { x: mx - 6, y: my, c: -1 }, n: 0 }, "");
        P.r = PI; P.f = 0.35; P.t = -w; P.n = -0.25; P.h = [mx + w * 30, my - 60]; P.bg = { x: mx + 6, y: my - 2, c: 1 }; P.bd = { x: mx - 6, y: my - 2, c: -1 }; corps(C, P, { co: "chignon", cs: [0, 2], i: 40 }); return;
      }
      var X = 0, Y = y, A; for (i = 0; i < N; i++) {      // debout sur les épaules
        var der = i === N - 1, k = bruit(t * 0.9, i * 5 + 2) * 3 * i, v = der ? 1 : 0; A = bas(X + k, Y, der ? { bg: [1.75 + bruit(t, 7) * 0.5, 0.1], bd: [-1.75 + bruit(t, 9) * 0.5, -0.1], t: w } : { bg: [1.0, 1.75], bd: [-1.0, -1.75] }, der ? "chignon" : "", [0, i === 1 ? 2 : 1], i); X = A.e[0]; Y = A.e[1] - 47;
      }
    };
  });
/*[/pe-porte]*/

/*[pe-salto corps]*/
  dessin("pe-salto", 150, 216, 13.9, function (D, C) {
    return function (t) {
      var T = 2.5, n = sol(t / T), q = tour(t / T, 1), ar = n % 2, s = 1, P = { h: [0, -49], s: s, f: 0.15, n: 0 }, air = borne((q - 0.24) / 0.5, 0, 1), i; C.sol(-46, 46);
      if (q < 0.24 || q >= 0.74) {
        var c = q < 0.24 ? sin(borne(q / 0.24, 0, 1) * PI) : q < 0.9 ? sin(borne((q - 0.74) / 0.16, 0, 1) * PI) * 0.85 : 0, l = q < 0.24 ? q / 0.24 : 1, lv = q < 0.24 ? doux((l - 0.5) * 2) : 1 - doux((q - 0.74) / 0.2);
        P.h = [-c * 5, -49 + c * 21]; P.t = c * 0.75; P.n = -c * 0.4; P.bg = [mele(-0.9 * c, PI, lv), 0.15]; P.bd = [mele(-1.1 * c, PI, lv), 0.15]; P.jg = { x: 1, y: -2.4 }; P.jd = { x: -1, y: -2.4 };
      } else {
        var g = Math.pow(sin(air * PI), 0.55), ro = doux(air); P.h = [0, -49 - 4 * 78 * air * (1 - air)]; P.r = (ar ? 1 : -1) * ro * TAU; P.t = 0.75 * g; P.n = 0.4 * g; P.jg = [1.95 * g, 2.2 * g, 0.2 + 0.9 * (1 - g)]; P.jd = [1.8 * g, 2.1 * g, 0.2 + 0.9 * (1 - g)]; P.bg = [mele(PI, 1.05, g), 0.15 + 0.55 * g]; P.bd = [mele(PI, 0.95, g), 0.15 + 0.55 * g];
        var r0 = ar ? -1 : 1; for (i = 0; i < 3; i++) C.anneau(P.h[0], P.h[1] - 8, 47 + i * 6, 47 + i * 6, 0, 2, 1.1 * g, { i: 31 + i }, ro * TAU * -r0 + i * 0.7 + 2.2, ro * TAU * -r0 + i * 0.7 + 2.2 + 0.8 * r0);
      }
      corps(C, P, { co: "bonnet" });
    };
  });
/*[/pe-salto]*/

/*[pe-trampoline corps]*/
  dessin("pe-trampoline", 190, 236, 13.75, function (D, C) {
    var F = [[[1.35, 0, 0.1], [-1.35, 0, 0.1], [2.2, 0], [-2.2, 0], 0, 0], [[1.95, 2.2, 0.3], [1.8, 2.1, 0.3], [1.05, 0.7], [0.95, 0.7], 0.75, 1], [[1.9, 0.05, 0.1], [1.85, 0.05, 0.1], [1.6, 0.05], [1.5, 0.05], 0.7, 0], [[1.3, 1.9, 0.2], [-0.6, 0.3, 0.1], [2.6, 0.2], [-1.4, -0.2], -0.1, 0], [[1.95, 2.2, 0.3], [1.8, 2.1, 0.3], [1.05, 0.7], [0.95, 0.7], 0.75, -1]];
    return function (t) {
      var T = 1.55, n = sol(t / T), q = tour(t / T, 1), c = 0.16, toile = -24, cr = 0, P = { s: 1, f: 0.5 }, a;
      if (q < c) { a = sin(q / c * PI); cr = a * 15; P.h = [0, toile - 49 + cr + 2 * a]; P.jg = { x: 3, y: toile - 2.4 + cr, c: 1 }; P.jd = { x: -3, y: toile - 2.4 + cr, c: 1 }; P.bg = [PI * (q / c) * 0.95, 0.1]; P.bd = [-PI * (q / c) * 0.95, -0.1]; P.t = 0.02; }
      else { a = (q - c) / (1 - c); var f = F[tour(n, 5)], g = Math.pow(sin(a * PI), 0.8), v = a < 0.5 ? PI * 0.95 : 0.25 * PI * (1 - a) * 2; P.h = [0, toile - 49 - 4 * 78 * a * (1 - a)]; P.r = f[5] * doux(a) * TAU; P.t = f[4] * g; P.jg = entre([0.04, 0, 0.4], f[0], g); P.jd = entre([-0.04, 0, 0.4], f[1], g); P.bg = entre([v, 0.1], f[2], g); P.bd = entre([-v, -0.1], f[3], g); P.f = f[5] ? 0.2 : 0.7; }
      var L = [], i; for (i = 0; i <= 12; i++) { var X = -62 + i * 124 / 12; L.push(X, toile + cr * Math.exp(-X * X / 900) + (q > c ? sin((q - c) * 30) * 2.5 * Math.exp(-(q - c) * 7) * Math.exp(-X * X / 900) : 0)); }
      C.trait([-70, toile, -62, 0], 2, 2.4, { a: 1, i: 31 }); C.trait([70, toile, 62, 0], 2, 2.4, { a: 1, i: 32 }); C.trait([-44, toile + 2, -48, 2], 2, 2, { a: 1, i: 36 }); C.trait([44, toile + 2, 48, 2], 2, 2, { a: 1, i: 37 }); C.sol(-82, 82);
      corps(C, P, { co: "queue" }); C.trait(L, 1, 2, { i: 33 }); for (i = 0; i < 2; i++) { var s = i ? 1 : -1; C.trait([s * 62, toile, s * 64, toile - 1.5, s * 66, toile + 1.5, s * 68, toile - 1.5, s * 72, toile], 2, 1, { a: 1, i: 34 + i }); }
    };
  });
/*[/pe-trampoline]*/

/*[pe-danse corps]*/
  dessin("pe-danse", 130, 126, 13.1, function (D, C) {
    var B = [[[2.6, 0.5], [-0.9, -1.2], 0.1], [[0.9, 1.7], [-2.5, -0.5], -0.14], [[1.5, 0.1], [-1.5, 1.4], 0.05], [[2.9, -0.6], [-2.9, 0.6], 0], [[0.5, 2.1], [-0.5, -2.1], 0.16], [[1.7, 1.5], [-1.1, 0.3], -0.1], [[-0.3, 0.2], [-2.7, -0.3], 0.2], [[2.2, 0.9], [-2.2, -0.9], -0.05]];
    return function (t) {
      var b = t * 1.9, n = sol(b), q = Math.pow(b - n, 0.5), A = B[tour(n * 5 + 1, 8)], Z = B[tour(n * 5 + 6, 8)], P = entre(A, Z, doux(q * 1.3)), re = abs(sin(b * PI)), cote = mele(n % 2 ? -1 : 1, n % 2 ? 1 : -1, doux(q * 1.2)), leve = sin(borne(q * 1.15, 0, 1) * PI) * 9, g = n % 2; C.sol(-44, 44);
      corps(C, { h: [cote * 7, -46.5 + re * 3.5], f: 0.75, s: 1, t: P[2] + cote * 0.1, c: -cote * 0.1, n: 0.16 * sin(b * PI), bg: P[0], bd: P[1], jg: { x: 13 + cote * 1.5, y: -2.4 - (g ? leve : 0), c: 1, f: 0.1 }, jd: { x: -13 + cote * 1.5, y: -2.4 - (g ? 0 : leve), c: -1, f: PI - 0.1 } }, { co: "cheveux" });
    };
  });
/*[/pe-danse]*/

/*[pe-pantin corps]*/
  dessin("pe-pantin", 138, 226, 13.4, function (D, C) {
    return function (t) {              // des fils le tiennent par les mains, les genoux et la tête
      var mx = sin(t * 0.9) * 13, my = -210 + 4 * sin(t * 1.7), ro = 0.2 * sin(t * 1.35), k = function (i) { return max(0, sin(t * 2.1 + i * 2.1)) * 24 * (0.6 + 0.4 * sin(t * 0.37 + i)); }, hx = mx * 0.72 + bruit(t * 0.9, 3) * 5, hy = -49 + 2 * sin(t * 1.7), g = [hx + 27 + bruit(t, 1) * 5, -66 - k(0) * 1.5], e = [hx - 27 + bruit(t, 2) * 5, -66 - k(1.5) * 1.5], p = k(3), r = k(4.4), bout = function (d) { return [mx + cos(ro) * d, my + sin(ro) * d]; }; C.sol(-46, 46);
      var fil = function (a, b, i) { C.trait([a[0], a[1], (a[0] + b[0]) / 2 + bruit(t * 2, i) * 2, (a[1] + b[1]) / 2, b[0], b[1]], 0, 0.5, { i: 60 + i, p: 1 }); };
      corps(C, { h: [hx, hy], f: 1, t: 0.05 * sin(t * 1.3), n: 0.28 * sin(t * 1.05), bg: { x: g[0], y: g[1], c: 1 }, bd: { x: e[0], y: e[1], c: -1 }, jg: { x: hx + 8 + p * 0.3, y: -2.4 - p * 0.72, c: 1, f: 0.5 }, jd: { x: hx - 8 - r * 0.3, y: -2.4 - r * 0.72, c: -1, f: PI - 0.5 } }, { co: "nez", raye: 1, rivets: 1, pr: function (A) { fil(bout(25), A.jg[1], 3); fil(bout(-25), A.jd[1], 4); fil(bout(0), [A.tete[0], A.tete[1] - 8], 5); fil(bout(36), A.mg, 1); fil(bout(-36), A.md, 2); } });
      C.membre([bout(-38), bout(38)], [4, 4], 2, { i: 31 }); C.membre([[mx - 8, my + 5], [mx + 8, my - 6]], [3.6, 3.6], 2, { i: 32 });
    };
  });
/*[/pe-pantin]*/

/*[pe-chute corps]*/
  dessin("pe-chute", 168, 190, 13.2, function (D, C) {
    return function (t) {              // une chute sans fin, et quelques affaires qui tombent avec
      var i, x = C.x, r = t * 0.55, b = function (i, v) { return bruit(t * (v || 1.1), i * 7.3); }, ob = function (i, X, v) { return [X + bruit(t * 0.3, i) * 12, 92 - tour(t * v + i * 71, 230)]; };
      for (i = 0; i < 9; i++) { var X = -80 + i * 20 + D.j(i) * 8, y = 100 - tour(t * (130 + 60 * D.j(i + 20)) + i * 53, 260), l = 15 + 11 * abs(D.j(i + 3)); C.trait([X, y - 92, X, y - 92 + l], 2, 0.9, { i: 31 + i }); }
      x.save(); x.translate(0, -92); var o = ob(1, -58, 26); x.save(); x.translate(o[0], o[1]); x.rotate(t * 0.9); C.forme([-12, -8, 12, -8, 12, 8, -12, 8], 2, { a: 1, i: 41 }); C.anneau(0, -8.5, 4, 3, 0, 2, 1.4, { i: 42 }); x.restore();
      o = ob(2, 60, 37); x.save(); x.translate(o[0], o[1]); x.rotate(-t * 1.3); C.forme([-5, 2, -5.6, -9, 5.6, -9, 5, 2], 1, { a: 1, i: 43 }); C.membre([[-9, 2], [9, 2]], [2.2, 2.2], 1, { i: 44 }); x.restore();
      o = ob(3, 50, 19); x.save(); x.translate(o[0], o[1]); x.rotate(t * 0.7); C.forme([-8, 3, -7, -3, -2, -3, 1, 0, 8, 1, 9, 4], 2, { i: 45 }); x.restore();
      corps(C, { h: [b(20, 0.3) * 8, b(21, 0.3) * 8 + 6], r: r, f: 0.55, t: b(1) * 0.5, c: b(2) * 0.4, n: b(3) * 0.6 - 0.2, bg: [2 + b(4) * 1.3, 0.3 + b(5)], bd: [-1.9 + b(6) * 1.3, 0.2 + b(7)], jg: [0.9 + b(8) * 0.9, 0.9 + b(9) * 0.8, 0.5], jd: [-0.5 + b(10) * 0.9, 0.9 + b(11) * 0.8, 0.5] }, { co: "cheveux" }); x.restore();
    };
  }, 3);
/*[/pe-chute]*/

/*[pe-parapluie corps pe-marche parapluie]*/
  dessin("pe-parapluie", 128, 196, 13.5, function (D, C) {
    return function (t) {              // il se laisse porter par le vent
      var x = C.x, th = 0.2 * sin(t * 1.15), v = cos(t * 1.15), i, y = 5 * sin(t * 0.8); for (i = 0; i < 5; i++) { var q = tour(t * 0.33 + i * 0.21, 1), Y = -30 - i * 34 + D.j(i) * 10, X = -74 + q * 140; C.trait([X, Y, X + 10, Y - 3, X + 21, Y + 1, X + 27, Y - 5, X + 22, Y - 8], 2, 0.9 * sin(q * PI), { i: 31 + i, p: 1 }); }
      x.save(); x.translate(sin(t * 0.55) * 8, -176 + y); x.rotate(th); x.translate(0, 62);
      corps(C, { h: [-5, 57], f: 0.45, t: -0.06 + v * 0.05, n: -0.24, bg: { x: 0.5, y: 2, c: 1 }, bd: [-1.0 - v * 0.35, 0.2], jg: [0.32 - v * 0.3, 0.5 + v * 0.25, 0.35], jd: [-0.18 - v * 0.34, 0.45 + v * 0.3, 0.35] }, { co: "chignon", av: function () { parapluie(C, 0, 0, 0, 1.15); } }); x.restore();
    };
  }, 4);
/*[/pe-parapluie]*/

/*[pe-assiettes corps]*/
  dessin("pe-assiettes", 196, 172, 13.5, function (D, C) {
    var ass = function (X, Y, lx, ly, i) {      // une assiette au bout de sa baguette : elle tourne, et sa tache le montre
      var t = D.t, p = 0.16 * sin(t * 3.1 + i * 1.7), X1 = X + lx + sin(t * 3.1 + i) * 1.4, Y1 = Y + ly, x = C.x, a = t * 8 + i; C.membre([[X, Y], [X1, Y1]], [1.9, 1.2], 2, { i: 31 + i });
      x.save(); x.translate(X1, Y1 - 1); x.rotate(p); C.ovale(0, 0, 16, 3.6, 0, 1 + i % 2, { i: 41 + i }); C.ovale(0, -0.7, 9, 1.7, 0, 1 + i % 2, { g: 0, s: -0.25, i: 46 + i }); if (sin(a) > -0.2) C.trait([cos(a) * 13 - 2.2, sin(a) * 2.3, cos(a) * 13 + 2.2, sin(a) * 2.3], 0, 1.4, { i: 51 + i, p: 1 }); x.restore();
    };
    return function (t) {
      var w = bruit(t * 0.9, 4), h = [w * 5, -47.6], y = function (i) { return bruit(t * 1.3, i * 3) * 4; }; C.sol(-60, 60);
      corps(C, { h: h, f: 0.8, t: w * 0.12, n: -w * 0.1, bg: { x: h[0] + 30, y: -84 + y(1), c: 1 }, bd: { x: h[0] - 30, y: -88 + y(2), c: -1 }, jg: { x: h[0] + 37, y: -52 + y(3), c: 1, f: -0.5 }, jd: { x: 0, y: -2.4, c: -1, f: PI - 0.2 } }, { raye: 1, av: function (A) { ass(A.mg[0], A.mg[1] + 6, 6, -42, 1); ass(A.jg[3][0], A.jg[3][1], 9, -30, 3); }, pr: function (A) { ass(A.md[0], A.md[1] + 6, -6, -44, 2); ass(A.tete[0] + 1, A.tete[1] - 7, -w * 6, -34, 4); } });
    };
  });
/*[/pe-assiettes]*/

/*[pe-hula corps]*/
  dessin("pe-hula", 120, 134, 13.2, function (D, C) {
    return function (t) {
      var n = borne(rond(3 * D.n), 1, 9), w = t * 5.2, cx = cos(w) * 3.6, i, L = []; C.sol(-48, 48); for (i = 0; i < n; i++) L.push({ y: -50 - i * 27 / max(2, n - 1) * (n > 1 ? 1 : 0), r: 30 - 4 * abs(sin(i * 1.3)), a: w - 0.35 - i * 0.55 });
      var moitie = function (av) { L.forEach(function (e, i) { var X = -cos(e.a) * 9 * -1, p = 0.17 * cos(e.a), a = av ? 0 : PI; C.anneau(X + cx, e.y + sin(e.a) * 1.5, e.r, 7.4, p, i % 2 ? 1 : 2, 2.1, { i: 31 + i * 2 + (av ? 1 : 0) }, a, a + PI); }); };
      moitie(0); corps(C, { h: [cx, -48.4], f: 0.95, t: -cos(w) * 0.07, c: cos(w) * 0.1, n: 0.05 * cos(w), bg: [2.35 + 0.1 * sin(w), 0.55], bd: [-2.35 + 0.1 * sin(w), -0.55], jg: { x: 9, y: -2.4, c: 1, f: 0.1 }, jd: { x: -9, y: -2.4, c: -1, f: PI - 0.1 } }, { co: "queue" }); moitie(1);
    };
  });
/*[/pe-hula]*/

/*[pe-diabolo corps]*/
  dessin("pe-diabolo", 130, 212, 15.3, function (D, C) {
    return function (t) {              // il roule sur sa ficelle, puis part en l'air
      var T = 3.6, q = tour(t / T, 1), vol = borne((q - 0.55) / 0.4, 0, 1), air = vol > 0 && vol < 1, w = sin(t * 9) * (air ? 0 : 1), ec = air ? 1 - 0.35 * sin(vol * PI) : 0, x = C.x, ly = air ? -76 : -60, g = [24 + 6 * ec, ly + w * 5], e = [-24 - 6 * ec, ly - w * 5], bg = [g[0] + 9 + ec * 3, g[1] + (air ? -14 : 17)], be = [e[0] - 9 - ec * 3, e[1] + (air ? -14 : 17)], dx = air ? 0 : sin(t * 2.1) * 7, dy = air ? -22 - 4 * 118 * vol * (1 - vol) - 46 * doux(vol * 2) * (1 - doux(vol * 2 - 1)) : -19, pe = bruit(t, 3) * 0.14; C.sol(-46, 46);
      corps(C, { h: [0, -46.5], f: 0.9, n: 0, t: 0.02 * w, bg: { x: g[0], y: g[1], c: 1 }, bd: { x: e[0], y: e[1], c: -1 }, jg: { x: 11, y: -2.4, c: 1, f: 0.1 }, jd: { x: -11, y: -2.4, c: -1, f: PI - 0.1 } }, { co: "bonnet" });
      C.trait([be[0], be[1], (be[0] + dx) / 2 - 1, air ? be[1] + 9 : mele(be[1], dy, 0.52), air ? 0 : dx, air ? be[1] + 12 : dy + 2, (bg[0] + dx) / 2 + 1, air ? bg[1] + 9 : mele(bg[1], dy, 0.52), bg[0], bg[1]], 0, 0.7, { a: !air, i: 31, p: 1 });
      C.membre([g, bg], [2.3, 1.7], 2, { i: 32 }); C.membre([e, be], [2.3, 1.7], 2, { i: 33 }); x.save(); x.translate(dx, dy); x.rotate(pe); var k = function (s) { C.forme([s * 1.2, -2, s * 11, -8.6, s * 12.4, 0, s * 11, 8.6, s * 1.2, 2], s > 0 ? 1 : 2, { i: 35 + s }); var a = t * 16; C.trait([s * 4, sin(a) * 2.2, s * 10.4, sin(a) * 6.6], 0, 1, { i: 38 + s, p: 1 }); }; k(-1); k(1); x.restore();
    };
  });
/*[/pe-diabolo]*/

/*[pe-chaises corps]*/
  dessin("pe-chaises", 158, function (D) { return 120 + 34 * borne(rond(4 * D.n), 1, 9); }, 13.3, function (D, C) {
    var n = borne(rond(4 * D.n), 1, 9), debout = +D.d.a === 1;
    return function (t) {
      var x = C.x, i, w = bruit(t * 0.8, 5), p; C.sol(-54, 54); x.save();
      var chaise = function (i, s) {   // ses pieds en 0, son siège à 20, son dossier à 42
        x.save(); x.scale(s, 1); var c = 1 + i % 2; C.membre([[-9.5, 0], [-8.5, -20]], [2.1, 2.1], c, { s: -0.2, i: 31 + i * 5 }); C.membre([[7.5, 0], [6.5, -20]], [2.1, 2.1], c, { s: -0.2, i: 32 + i * 5 }); C.membre([[-12, 0], [-10.5, -20], [-13, -43]], [2.5, 2.5, 2.3], c, { i: 33 + i * 5 }); C.membre([[11, 0], [10, -20]], [2.5, 2.5], c, { i: 34 + i * 5 });
        C.membre([[-11, -20.5], [11, -20.5]], [3.6, 3.6], c, { i: 35 + i * 5 }); C.membre([[-12.6, -40], [-8, -40.6]], [3, 3], c, { i: 36 + i * 5 }); x.restore();
      };
      for (i = 0; i < n; i++) { p = (w * 0.05 + 0.012 * sin(t * 1.9 - i * 0.7)) * (1 + i * 0.35); x.translate(0, i ? -34 + 12 : 0); x.rotate(p + (i ? (i % 2 ? 0.05 : -0.05) : 0)); if (i) x.translate(0, 0); chaise(i, i % 2 ? -1 : 1); if (i < n - 1) x.translate(i % 2 ? -1 : 1, 0); }
      x.translate(0, -21); if (debout) { var P = { h: [w * 6, -60], r: PI, f: 0.3, t: w * 0.2, n: -0.3, bg: { x: 6, y: -1, c: 1 }, bd: { x: -6, y: -1, c: -1 }, jg: [0.25 + 0.9 * abs(sin(t * 0.5)), 0, 0.1], jd: [-0.25 - 0.9 * abs(sin(t * 0.5)), 0, 0.1] }; corps(C, P, { co: "chignon" }); }
      else corps(C, { h: [0, -5], s: n % 2 ? 1 : -1, f: 0.35, t: -0.05 - w * 0.3, n: 0.05, bg: [1.5 + w * 0.9, 0.1], bd: [-1.35 + w * 0.9, -0.1], jg: [1.5, 1.35 + 0.1 * sin(t * 2), 1.2], jd: [1.42, 1.5 + 0.1 * sin(t * 2 + 1), 1.2] }, { co: "chignon" });
      x.restore();
    };
  });
/*[/pe-chaises]*/

/*[pe-salut corps]*/
  dessin("pe-salut", 156, 130, 13.6, function (D, C) {
    var J = [[1.1, { t: 0, n: 0, g: [0.15, 0.25], d: [-0.2, 0.2], m: 0 }], [0.7, { t: 0, n: 0, g: [0.25, 0.3], d: [2.55, 1.35], m: 0 }], [1.5, { t: 1.25, n: 0.25, g: [-0.75, -0.3], d: [1.55, 0.15], m: 1 }], [0.9, { t: 1.25, n: 0.25, g: [-0.75, -0.3], d: [0.95, 0.1], m: 1 }], [0.9, { t: 0, n: -0.1, g: [0.2, 0.3], d: [2.75, 0.1], m: 1 }], [0.8, { t: 0, n: 0, g: [0.15, 0.25], d: [2.55, 1.35], m: 0 }]];
    return function (t) {              // il ôte son chapeau et salue jusqu'à terre
      var P = poses(t, J, 0.6), co = D.d.co, x = C.x, ch = co == null || co === "" ? "haut" : co, mobile = /^(haut|melon|pointu|bonnet)$/.test(ch); C.sol(-50, 50);
      var A = corps(C, { h: [-P.t * 9, -48.5 + P.t * 1.5], t: P.t, c: P.t * 0.16, n: P.n, f: 0.3, bg: P.g, bd: P.d, jg: { x: 5 + P.t * 7, y: -2.4 }, jd: { x: -4, y: -2.4 } }, { sansTete: 0, co: mobile && P.m > 0.5 ? "nu" : ch });
      if (mobile && P.m > 0.5) { var e = A.bd[1], m = A.md, a = Math.atan2(m[1] - e[1], m[0] - e[0]); coiffe(C, m[0] + cos(a) * 2, m[1] + sin(a) * 2, a + PI / 2, 1, 1, ch, 2); }
    };
  });
/*[/pe-salut]*/

/*[pe-annonce corps]*/
  dessin("pe-annonce", 204, 130, 13.25, function (D, C) {
    return function (t) {              // elle appelle dans un porte-voix
      var cri = borne(sin(t * 1.7) * 2.2 + 0.7, 0, 1), i, x = C.x; C.sol(-92, -12);
      corps(C, { h: [-52, -48.5 + cri], t: -0.06 + 0.12 * cri, n: -0.14, f: 0.3, bg: { x: -28, y: -91, c: 1 }, bd: [-0.75, 1.75], jg: { x: -45, y: -2.4 }, jd: { x: -59, y: -2.4 } }, { co: "melon", pr: function (A) { x.save(); x.translate(A.tete[0] + 8, A.tete[1] + 3); x.rotate(-0.22 + 0.04 * cri + 0.015 * sin(t * 40) * cri); C.forme([0, -3, 14, -5, 31, -14.5, 33, 0, 31, 14.5, 14, 5, 0, 3], 2, { a: 1, i: 31 }); C.ovale(31.5, 0, 3.4, 14, 0, 2, { s: -0.35, i: 32, g: 0 }); C.membre([[12, 5], [11, 12]], [2.6, 2.6], 2, { i: 33 }); x.restore(); } });
      for (i = 0; i < 4; i++) { var q = tour(t * 0.9 - i * 0.25, 1), r = 34 + q * 66, f = sin(q * PI) * cri; if (f > 0.02) C.anneau(-34, -87, r, r, 0, 1, 2.3 * f, { i: 41 + i }, -0.56, 0.14); }
    };
  });
/*[/pe-annonce]*/

/*[pe-tete corps]*/
  dessin("pe-tete", 106, 178, 14.25, function (D, C) {
    return function (t) {              // il jongle avec sa propre tête
      var T = 2.8, q = tour(t / T, 1), v = borne((q - 0.3) / 0.52, 0, 1), en = v > 0 && v < 1, pr = q < 0.3 ? doux(q / 0.12) * (q > 0.2 ? 1 : 1) : q < 0.82 ? 1 : 1 - doux((q - 0.9) / 0.1), ty = -90.6 - 4 * 62 * v * (1 - v), ba = q < 0.3 ? sin(q / 0.3 * PI) * 4 : q > 0.82 ? sin((q - 0.82) / 0.18 * PI) * 3 : 0, y = -48 + ba, c = D.d.co == null || D.d.co === "" ? "melon" : D.d.co; C.sol(-44, 44);
      var m = function (s) { return { x: s * mele(15, en ? 11 + 7 * sin(v * PI) : 8.5, pr), y: mele(-52, en ? mele(-100, -88, v) - 8 * sin(v * PI) : -89 + ba, pr), c: pr > 0.45 ? -s : s }; };
      var A = corps(C, { h: [0, y], f: 0.9, bg: m(1), bd: m(-1), jg: { x: 9, y: -2.4, c: 1, f: 0.1 }, jd: { x: -9, y: -2.4, c: -1, f: PI - 0.1 } }, { sansTete: 1, raye: 1, av: function (A) { C.membre([A.e, [A.e[0], A.e[1] - 4.5]], [5, 4.6], 0, { i: 30 }); }, pr: function () { if (!en) tete(C, 0, ty + ba, 0, 1, 1, 0.9, c, 0); } });
      if (en) tete(C, 0, ty, v * TAU, 1, 1, 0.9, c, 0);
    };
  });
/*[/pe-tete]*/

/*[pe-valise corps marcher]*/
  dessin("pe-valise", 128, 132, 13.1, function (D, C) {
    return function (t) {              // une valise s'en va toute seule
      var q = t * 1.05, l = 26, a = pas(q, l, 9), b = pas(q + 0.5, l, 9), s = sin(q * TAU), y = -40 - 2 * cos(q * 2 * TAU), x = C.x, sa = doux(sin(t * 0.7) * 2 - 0.6); defile(C, -58, 58, q * l * 2 / 1.16);
      corps(C, { h: [0, y], f: 0.15, jg: { x: a.x + 5, y: a.y, f: a.f, c: 1 }, jd: { x: b.x - 5, y: b.y, f: b.f, c: 1 }, bg: [0, 0], bd: [0, 0] }, { bas: 1, court: 0 });
      x.save(); x.translate(0, y + 4); x.rotate(0.05 * s + 0.04);
      if (sa > 0.02) { var h = -52 - 4 * sa; x.save(); x.beginPath(); x.rect(-60, -140, 120, 88); x.clip(); C.membre([[12, h + 30 * (1 - sa)], [17, h - 14 * sa], [13 + 9 * sin(t * 8) * sa, h - 32 * sa]], [5.8, 4.8, 3.8], 0, { i: 38 }); x.restore(); }
      C.anneau(-6, -54, 9, 7, 0, 2, 2.4, { i: 31 }, PI, TAU); C.forme([-33, -50, -31, -53, 31, -53, 33, -50, 33, -3, 31, 0, -31, 0, -33, -3], 1, { a: 1, i: 32 }); [-17, 17].forEach(function (X, i) { C.forme([X - 2.6, -52.4, X + 2.6, -52.4, X + 2.6, -0.6, X - 2.6, -0.6], 2, { a: 1, g: 0, i: 33 + i }); C.rond(X, -41, 2.2, 0, { g: 0, i: 35 + i }); }); C.trait([-33, -44, 33, -44], 3, 0.8, { i: 37, p: 1 }); x.restore();
    };
  });
/*[/pe-valise]*/

/*[pe-ballons corps]*/
  dessin("pe-ballons", 128, 236, 13.3, function (D, C) {
    return function (t) {
      var n = borne(rond(5 * D.n), 1, 14), x = C.x, i, X = sin(t * 0.6) * 9, Y = -2 + 7 * sin(t * 0.95), v = cos(t * 0.6), L = [], m = [X + 5, Y - 112]; for (i = 0; i < n; i++) { var a = (i + 0.5) / n - 0.5, k = i % 2; L.push([m[0] + a * (30 + n * 7) + sin(t * 1.2 + i * 2) * 3 - v * 5, m[1] - 52 - (k ? 17 : 0) - 15 * (1 - 4 * a * a) + sin(t * 1.5 + i) * 2.4, 0.9 + 0.16 * D.j(i), i]); }
      L.forEach(function (e, i) { C.trait([m[0], m[1] + 2, mele(m[0], e[0], 0.4) + v * 2, mele(m[1], e[1], 0.5), e[0], e[1] + 16 * e[2]], 0, 0.5, { i: 31 + i, p: 1 }); });
      corps(C, { h: [X - 3, Y - 54], f: 0.4, t: -0.04 - v * 0.06, n: -0.3, bg: { x: m[0], y: m[1], c: 1 }, bd: [-0.7 - v * 0.5, 0.15], jg: [0.45 - v * 0.3, 0.75, 0.4], jd: [-0.1 - v * 0.35, 0.5, 0.4] }, { co: "nez", raye: 1 });
      L.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (e) { var c = [1, 2, 1, 2][e[3] % 4], k = e[2]; x.save(); x.translate(e[0], e[1]); x.rotate((e[0] - m[0]) * 0.008 - v * 0.08); C.forme([-2.6 * k, 19 * k, 0, 15 * k, 2.6 * k, 19 * k], c, { a: 1, i: 51 + e[3] }); C.forme([0, -16.5 * k, 11 * k, -14 * k, 13.6 * k, -2 * k, 7.5 * k, 11 * k, 0, 17 * k, -7.5 * k, 11 * k, -13.6 * k, -2 * k, -11 * k, -14 * k], c, { i: 66 + e[3], s: e[3] % 3 === 2 ? 0.18 : 0 }); C.trait([5.5 * k, -10 * k, 8.4 * k, -7 * k, 9.2 * k, -2.4 * k], "rgba(255,255,255,.6)", 1.3, { i: 81 + e[3], p: 1 }); x.restore(); });
    };
  }, 12);
/*[/pe-ballons]*/

/*[pe-hamac corps]*/
  dessin("pe-hamac", 236, 122, 13, function (D, C) {
    return function (t) {
      var b = sin(t * 1.3), x = C.x, i, r = 0.5 + 0.5 * sin(t * 1.5); C.sol(-112, 112); C.membre([[-106, 0], [-101, -108]], [4.6, 3.4], 2, { i: 31 }); C.membre([[106, 0], [101, -108]], [4.6, 3.4], 2, { i: 32 });
      x.save(); x.translate(0, -92); x.transform(1, 0, b * 0.17, 1, 0, 0); C.trait([-101, -4, -72, 24], 2, 1.2, { i: 33 }); C.trait([101, -4, 72, 24], 2, 1.2, { i: 34 });
      C.membre([[46, 46], [60, 27], [70, 16], [75, 9]], [9, 6.8, 4.4, 3], 0, { i: 35 }); O.tete(C, -50, 24, -0.95 - 0.04 * r, 1, 1, 0.35, D.d.co == null || D.d.co === "" ? "bonnet" : D.d.co, 0);
      C.forme([-76, 21, -58, 41, -28, 53, 8, 56, 40, 50, 62, 37, 76, 21, 58, 33, 34, 40, 2, 40 - r * 3.4, -26, 37 - r * 2.2, -52, 33], 1, { i: 36 }); for (i = 0; i < 5; i++) { var u = -48 + i * 24; C.trait([u, 40 + 8 * (1 - u * u / 3600), u + 3, 47 + 9 * (1 - u * u / 3600)], 2, 1, { i: 37 + i, p: 1 }); }
      C.membre([[-30, 41], [-26, 57], [-25 + b * 3, 72]], [5.8, 4.7, 3.7], 0, { i: 43 }); x.restore();
      for (i = 0; i < 3; i++) { var q = tour(t * 0.28 + i / 3, 1), k = 3 + q * 6.5, X = -46 + b * 6 + q * 30 + sin(q * 9) * 4, Y = -92 - q * 26 + 10; C.trait([X - k, Y - k, X + k, Y - k, X - k, Y + k, X + k, Y + k], 1, 1.7 * sin(q * PI), { a: 1, i: 46 + i, p: 1 }); }
    };
  });
/*[/pe-hamac]*/

/*[pe-coupe corps marcher]*/
  dessin("pe-coupe", 176, 124, 13.3, function (D, C) {
    return function (t) {              // le numéro du magicien a mal tourné : les jambes s'en vont, le buste court après sur les mains
      var q = t * 0.95, l = 28, a = pas(q, l, 9), b = pas(q + 0.5, l, 9), y = -47.5 - 1.5 * cos(q * 2 * TAU), s = sin(q * TAU), X = 40 + 7 * sin(t * 0.5), x = C.x; defile(C, -84, 84, q * l * 2 / 1.16); x.save(); x.translate(X, 0);
      corps(C, { h: [0, y], f: 0.2, bg: [0, 0], bd: [0, 0], jg: { x: a.x, y: a.y, f: a.f }, jd: { x: b.x, y: b.y, f: b.f } }, { bas: 1 }); C.ovale(0, y - 2.5, 6.4, 2.5, 0.05 * s, 2, { i: 31, g: 0 }); x.restore();
      var h = q * 1.1, u = pas(h, 20, 5, 0.6), v = pas(h + 0.5, 20, 5, 0.6), yb = -7 - 3 * abs(sin(h * TAU)); x.save(); x.translate(-42 - 6 * sin(t * 0.5), 0);
      corps(C, { h: [-5, yb], f: 0.3, t: 0.22 + 0.06 * sin(h * TAU), n: -0.3, bg: { x: u.x + 7, y: u.y + 0.5, c: -1 }, bd: { x: v.x + 3, y: v.y + 0.5, c: -1 }, jg: [0, 0], jd: [0, 0] }, { bas: 2, buste: 1, co: "haut", av: function (A) { C.ovale(A.h[0], A.h[1] + 3.2, 6.2, 2.4, 0.2, 2, { i: 32, g: 0 }); } }); x.restore();
    };
  });
/*[/pe-coupe]*/

/*[pe-roue corps]*/
  dessin("pe-roue", 250, 132, 14.62, function (D, C) {
    return function (t) {              // la roue, d'un bord à l'autre, puis retour
      var T = 3.1, n = sol(t / T), q = tour(t / T, 1), s = n % 2 ? -1 : 1, v = borne((q - 0.14) / 0.66, 0, 1), g = v * v * (3 - 2 * v) * 0.6 + v * 0.4, ro = g * TAU, X = s * mele(-78, 78, g), P = { f: 1, s: 1 }, R = 54, el = doux(min(q / 0.14, (1 - q) / 0.2, 1)), haut; C.sol(-118, 118);
      var pi = sin(ro / 2), y = -49 - 8 * pi * pi + 3 * sin(ro * 2) * 0; if (v > 0 && v < 1) { var E = 0.62 * el; P.h = [X - s * sin(ro) * 6, -50 - 9 * abs(sin(ro)) * 0 - 9 * pi * pi]; P.r = s * ro; P.jg = [E, 0, 0.15]; P.jd = [-E, 0, 0.15]; P.bg = [PI - 0.5, 0]; P.bd = [-PI + 0.5, 0]; haut = 1; }
      else { var ph = v ? (q - 0.8) / 0.2 : 1 - q / 0.14; P.h = [X, -48]; P.jg = { x: X + 27 * (1 - ph * 0.6), y: -2.4, c: -1, f: 0.1 }; P.jd = { x: X - 27 * (1 - ph * 0.6), y: -2.4, c: 1, f: PI - 0.1 }; P.h[1] = -48 + 7 * (1 - ph); P.bg = [PI - 0.5 - 0.3 * ph, 0]; P.bd = [-PI + 0.5 + 0.3 * ph, 0]; }
      corps(C, P, { co: "chignon" });
    };
  });
/*[/pe-roue]*/
})(MepDecors.scenes, MepDecors.outils);
