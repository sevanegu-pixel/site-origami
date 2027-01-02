/* Origami Atelier : l'ouverture du site, ce qu'on voit un instant en arrivant, avant la page. Ce fichier sert deux fois : dans l'appli, pour montrer chaque
   ouverture (fenêtre « Ouverture », ouvertures.js), et sur le site, où mep.py l'écrit dans l'en-tête des pages qui en ont une, avec la seule scène choisie
   (les marques « [nom] » autour de chacune). L'écran s'en va par un passage (passage.js) : toutes les façons de changer de page servent aussi à l'ouvrir.
   Une scène est une fonction de G (ce qu'on a réglé, et la taille de l'écran) qui rend :
     d(x, t) : le dessin à t secondes, sur une toile aux dimensions de l'écran ; fin : sa durée, en secondes ; fond : la couleur dessous
   Réglages o : t (la scène), x (le texte ; rien : le nom du site), f (sa police), cs (couleurs), v (vitesse, 100 : comme d'origine), a (ampleur), n (combien),
   g (le tirage au sort), i (une image, ou plusieurs), q (quand : rien, une fois par visite ; jour, une fois par jour ; une, une seule fois ; tous, à chaque
   fois), at (elle attend un clic), p (le passage par lequel elle s'en va, comme dans passage.js). */
var MepOuverture = (function () {
  "use strict";
  var O = {}, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor;
  var borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mele = function (a, b, k) { return a + (b - a) * k; }, part = function (k, a, b) { return borne((k - a) / (b - a), 0, 1); };
  var doux = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; }, sorti = function (k) { return 1 - Math.pow(1 - k, 3); }, entre = function (k) { return k * k * k; }, depasse = function (k) { var q = k - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
  var rebond = function (k) { var a = 7.5625, b = 2.75; return k < 1 / b ? a * k * k : k < 2 / b ? a * (k -= 1.5 / b) * k + 0.75 : k < 2.5 / b ? a * (k -= 2.25 / b) * k + 0.9375 : a * (k -= 2.625 / b) * k + 0.984375; };
  function hasard(g) { var s = (g * 7919 + 104729) >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function trace(x, l, ouvert) { x.beginPath(); l.forEach(function (p, i) { if (i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); if (!ouvert) x.closePath(); }
  function clair(c) { var n = parseInt(String(c).slice(1, 7), 16); return ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) / 255 > 0.55; }      // une couleur « #rrggbb » : plutôt claire ?
  function voile(c, a) { var n = parseInt(String(c).slice(1, 7), 16); return "rgba(" + (n >> 16) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"; }
  function contexte(o, w, h, q) {     // q : { nom : le nom du site ; police : ses lettres ; gras ; images : [des images chargées] }
    q = q || {}; var c = o.cs || [], G = { o: o, w: w, h: h, u: min(w, h) / 100, tel: w < h, r: hasard(+o.g || 0), am: o.a == null || o.a === "" ? 1 : borne(+o.a, 0, 300) / 100, nom: String(o.x || q.nom || "").replace(/\s+/g, " ").trim() || "…", police: (o.f ? '"' + o.f + '",' : "") + (q.police || "sans-serif"), gras: o.f ? 400 : q.gras || 400, im: (q.images || []).filter(function (i) { return i && (i.naturalWidth || i.width); }) };
    G.c = function (i, d) { return c[i] || d; }; G.nb = function (d, a, b) { return borne(Math.round(+o.n || d), a, b); };
    return G;
  }
  /* Le texte, au plus grand dans W × H, sur une à quatre lignes : { z : la taille, L : [{ c, x, y, w, i, m }] : chaque lettre, son milieu, sa largeur, son rang, celui de son mot }, autour de (0, 0). */
  function mots(x, G, W, H, plus) {
    var M = G.nom.split(" "), mieux = null, n, lg = plus || (G.tel ? 4 : 3); x.font = G.gras + " 100px " + G.police; x.textAlign = "left"; x.textBaseline = "alphabetic";
    for (n = 1; n <= min(lg, M.length); n++) {
      var T = G.nom.length / n, L = [""], i; for (i = 0; i < M.length; i++) { var l = L[L.length - 1], r = M.length - i; if (l && L.length < n && (l.length + M[i].length / 2 > T || r <= n - L.length)) L.push(M[i]); else L[L.length - 1] = l ? l + " " + M[i] : M[i]; }
      var la = max.apply(null, L.map(function (l) { return x.measureText(l).width; })) || 1, z = min(W / la * 100, H / (L.length * 1.02)); if (!mieux || z > mieux.z * 1.02) mieux = { z: z, l: L };
    }
    var z = mieux.z, R = [], rang = 0, mot = 0; x.font = G.gras + " " + z + "px " + G.police;
    mieux.l.forEach(function (l, k) { var W = x.measureText(l).width, y = (k - (mieux.l.length - 1) / 2) * z * 1.02, C = Array.from(l), av = ""; C.forEach(function (c) { var a = x.measureText(av).width; av += c; var b = x.measureText(av).width; if (c === " ") { mot++; return; } R.push({ c: c, x: -W / 2 + (a + b) / 2, y: y, w: b - a, i: rang++, m: mot, l: k }); }); mot++; });
    return { z: z, L: R, n: rang, lignes: mieux.l, font: x.font };
  }
  function pose(x, T) { x.font = T.font; x.textAlign = "center"; x.textBaseline = "middle"; }
  function ecrit(x, T, X, Y, f) { pose(x, T); T.L.forEach(function (l) { x.save(); x.translate(X + l.x, Y + l.y + T.z * 0.04); if (!f || f(l, x) !== false) x.fillText(l.c, 0, 0); x.restore(); }); }      // chaque lettre à sa place ; f(l) la bouge avant

/*[lettres]*/
  O.lettres = function (G) {          // les lettres tombent une à une, rebondissent, et se posent un peu de travers
    var f = G.c(0, "#0b0a10"), e = G.c(1, "#9781ff"), b = G.c(2, "#ed11ff"), T = null, J = [], i, p; for (i = 0; i < 200; i++) J.push([G.r() - 0.5, G.r() - 0.5, G.r()]);
    return { fond: f, fin: 1.5 + min(G.nom.length, 30) * 0.055, d: function (x, t) {
      if (!T) { T = mots(x, G, G.w * 0.84, G.h * 0.62); p = 0.055 * min(1, 30 / T.n); } x.fillStyle = e;
      ecrit(x, T, G.w / 2, G.h / 2, function (l, x) { var q = part(t, l.i * p, l.i * p + 0.85), j = J[l.i % 200]; if (q <= 0) return false; var y = (1 - rebond(q)) * -(G.h * 0.62 + l.y + T.z), s = sin(part(q, 0.3, 1) * PI) * 0.3; x.translate(0, y); x.rotate((j[0] * 0.5 * (1 - q) * 2 + j[1] * 0.16) * G.am + s * j[0]); if (j[2] > 0.86) x.fillStyle = b; else x.fillStyle = e; });
    } };
  };
/*[/lettres]*/
/*[trace]*/
  O.trace = function (G) {            // le contour des lettres se dessine, puis l'encre les remplit
    var f = G.c(0, "#fffdf7"), e = G.c(1, "#281467"), T = null, p;
    return { fond: f, fin: 2.5, d: function (x, t) {
      if (!T) { T = mots(x, G, G.w * 0.84, G.h * 0.6); p = 0.8 / T.n; } x.strokeStyle = x.fillStyle = e; x.lineWidth = max(1.2, T.z * 0.012); x.lineJoin = x.lineCap = "round"; var N = T.z * 5;
      ecrit(x, T, G.w / 2, G.h / 2, function (l, x) { var q = doux(part(t, l.i * p, l.i * p + 1.1)), r = part(t, 1.25 + l.i * p * 0.5, 1.75 + l.i * p * 0.5); if (q > 0 && r < 1) { x.setLineDash([N * q, N]); x.strokeText(l.c, 0, 0); } if (r > 0) { x.globalAlpha = r; x.fillText(l.c, 0, 0); } return false; }); x.setLineDash([]);
    } };
  };
/*[/trace]*/
/*[machine]*/
  O.machine = function (G) {          // tapé à la machine : chaque touche secoue la feuille
    var f = G.c(0, "#e9e2cf"), e = G.c(1, "#1c1a17"), T = null, J = [], i; for (i = 0; i < 200; i++) J.push([G.r() - 0.5, G.r() - 0.5, G.r()]); var S = [0.2], t0 = 0.2; for (i = 1; i < 120; i++) S.push(t0 += (0.05 + J[i % 200][2] * 0.09) * min(1, 22 / max(1, G.nom.length)) * 1.5); var n = G.nom.replace(/ /g, "").length;
    return { fond: f, fin: S[min(n, 119)] + 0.9, d: function (x, t) {
      if (!T) T = mots(x, G, G.w * 0.78, G.h * 0.5); var k = 0; while (k < T.n && S[min(k, 119)] <= t) k++; var d = k ? max(0, 1 - (t - S[min(k - 1, 119)]) / 0.07) : 0, j = J[k % 200]; x.translate(j[0] * d * G.u * 1.2 * G.am, d * G.u * 0.9 * G.am); x.fillStyle = e; var bout = null;
      ecrit(x, T, G.w / 2, G.h / 2, function (l, x) { if (l.i >= k) { if (l.i === k) bout = [l.x - l.w / 2, l.y]; return false; } var j = J[l.i * 3 % 200]; x.globalAlpha = 0.8 + 0.2 * j[2]; x.translate(j[0] * T.z * 0.03 * G.am, j[1] * T.z * 0.05 * G.am); x.rotate(j[1] * 0.05 * G.am); });
      var D = T.L[T.L.length - 1]; if (!bout) bout = [D.x + D.w * 0.7, D.y]; if (k < T.n || sin(t * 9) > 0) x.fillRect(G.w / 2 + bout[0], G.h / 2 + bout[1] - T.z * 0.38, max(2, T.z * 0.055), T.z * 0.76);
    } };
  };
/*[/machine]*/
/*[mots]*/
  O.mots = function (G) {             // un mot après l'autre, plein écran, chacun sur sa couleur
    var C = [G.c(0, "#ed11ff"), G.c(1, "#0b0a10"), G.c(2, "#9781ff"), G.c(3, "#fffdf7")], M = G.nom.split(" ").slice(0, 12), d = borne(2.2 / M.length, 0.26, 0.5), J = M.map(function () { return [G.r() - 0.5, G.r(), G.r() - 0.5]; }), Z = null;
    return { fond: C[0], fin: M.length * d + 0.35, d: function (x, t) {
      if (!Z) Z = M.map(function (m) { x.font = G.gras + " 100px " + G.police; return min(G.w * 0.9 / (x.measureText(m).width || 1) * 100, G.h * 0.8); });
      var i = min(M.length - 1, sol(t / d)), q = part(t - i * d, 0, d), c = C[i % 4], e = clair(c) ? (clair(C[1]) ? "#0b0a10" : C[1]) : clair(C[3]) ? C[3] : "#ffffff", p = sorti(part(q, 0, 0.4)); x.fillStyle = c; x.fillRect(0, 0, G.w, G.h);
      x.translate(G.w / 2 + (1 - p) * G.w * 0.18 * (i % 2 ? 1 : -1), G.h / 2 + J[i][0] * G.h * 0.08); x.rotate(J[i][2] * 0.28 * G.am * p); var s = mele(1.25, 1, p) * (1 + q * 0.03); x.scale(s, s); x.fillStyle = e; x.font = G.gras + " " + Z[i] + "px " + G.police; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(M[i], 0, Z[i] * 0.04);
    } };
  };
/*[/mots]*/
/*[glitch]*/
  O.glitch = function (G) {           // le nom cherche son signal, tranche par tranche, puis tient
    var f = G.c(0, "#0b0a10"), e = G.c(1, "#ffffff"), a = G.c(2, "#00e5ff"), b = G.c(3, "#ff2e88"), T = null, R = [], i; for (i = 0; i < 600; i++) R.push(G.r());
    return { fond: f, fin: 2.1, d: function (x, t) {
      if (!T) T = mots(x, G, G.w * 0.86, G.h * 0.6); var j = sol(t * 16), u = function (i) { return R[(j * 31 + i) % 600]; }, k = (t < 1.45 ? 1 - 0.55 * part(t, 0, 1.45) : t < 1.6 ? 0.9 : 0) * G.am, H = T.lignes.length * T.z * 1.1, n = 9, y0 = G.h / 2 - H / 2, l = H / n, s;
      for (s = 0; s < n; s++) { var d = u(s) > 0.55 ? (u(s + 20) - 0.5) * G.w * 0.16 * k : 0, v = (u(s + 40) - 0.5) * G.w * 0.02 * k; x.save(); x.beginPath(); x.rect(0, y0 + s * l, G.w, l + 0.6); x.clip(); x.globalCompositeOperation = "lighter"; if (k > 0.02) { x.fillStyle = a; ecrit(x, T, G.w / 2 + d + v - G.w * 0.008 * k, G.h / 2); x.fillStyle = b; ecrit(x, T, G.w / 2 + d - v + G.w * 0.008 * k, G.h / 2); } x.globalCompositeOperation = "source-over"; x.globalAlpha = u(s + 60) < 0.16 * k ? 0 : 1; x.fillStyle = e; ecrit(x, T, G.w / 2 + d, G.h / 2); x.restore(); }
      for (s = 0; s < 7 * k; s++) { x.globalAlpha = 0.3 + 0.5 * u(s + 80); x.fillStyle = [a, b, e][s % 3]; x.fillRect((u(s + 90) - 0.2) * G.w, u(s + 100) * G.h, u(s + 110) * G.w * 0.5, (0.003 + u(s + 120) * 0.02) * G.h); }
    } };
  };
/*[/glitch]*/
/*[compteur]*/
  O.compteur = function (G) {         // de 0 à 100, en énorme, pendant qu'une ligne tordue traverse l'écran
    var f = G.c(0, "#9781ff"), e = G.c(1, "#0b0a10"), l = G.c(2, "#fffdf7"), P = [], i, n = 14; for (i = 0; i <= n; i++) P.push((G.r() - 0.5) * G.u * 9 * G.am); var g = { nom: "100", gras: G.gras, police: G.police, tel: false }, z = 0;
    return { fond: f, fin: 2.3, d: function (x, t) {
      var q = part(t, 0.1, 1.9), k = min(1, q < 0.55 ? q * 0.9 : q < 0.72 ? 0.495 + (q - 0.55) * 0.3 : 0.546 + (q - 0.72) * 1.63), v = Math.round(k * 100), y = G.h * 0.78; if (!z) z = mots(x, g, G.w * 0.8, G.h * 0.66).z;
      x.fillStyle = e; x.font = G.gras + " " + z + "px " + G.police; x.textAlign = "center"; x.textBaseline = "middle"; x.save(); x.translate(G.w / 2, G.h * 0.44); x.rotate((sol(v / 7) % 2 ? 1 : -1) * 0.02 * G.am * (v < 100 ? 1 : 0)); x.fillText(v, 0, 0); x.restore();
      x.strokeStyle = l; x.lineWidth = G.u * 1.3; x.lineJoin = "round"; x.lineCap = "round"; x.beginPath(); x.moveTo(-9, y + P[0]); for (i = 1; i <= n; i++) { var a = (i - 1) / n, b = i / n, r = part(k, a, b); if (r <= 0) break; x.lineTo(mele(a, b, r) * (G.w + 18) - 9, y + mele(P[i - 1], P[i], r)); } x.stroke();
      var s = G.u * 3.4; x.font = G.gras + " " + s + "px " + G.police; x.fillText(G.nom, G.w / 2, G.h * 0.9, G.w * 0.86);
    } };
  };
/*[/compteur]*/
/*[coups]*/
  O.coups = function (G) {            // le rideau est fermé ; trois coups, et la salle se tait
    var f = G.c(0, "#a3122a"), or = G.c(1, "#ffd98a"), N = G.nb(G.tel ? 9 : 17, 4, 40), J = [], i, T = null, B = [0.45, 1.05, 1.65]; for (i = 0; i < N; i++) J.push(G.r());
    return { fond: f, fin: 2.5, d: function (x, t) {
      var c = 0, l = G.w / N; B.forEach(function (b) { if (t > b) c += Math.exp(-(t - b) * 9); }); x.translate(0, sin(t * 90) * c * G.u * 1.1 * G.am); x.fillStyle = f; x.fillRect(-9, -G.h * 0.1, G.w + 18, G.h * 1.2);
      for (i = -1; i <= N; i++) { var a = i * l + sin(t * 1.3 + i * 0.9) * l * 0.1 + sin(i * 1.7) * c * l * 0.25, g = x.createLinearGradient(a, 0, a + l, 0), s = 0.25 + 0.2 * J[(i + N) % N]; g.addColorStop(0, "rgba(0,0,0,.5)"); g.addColorStop(s, "rgba(255,255,255,.16)"); g.addColorStop(min(0.95, s + 0.3), "rgba(0,0,0,.1)"); g.addColorStop(1, "rgba(0,0,0,.5)"); x.fillStyle = g; x.fillRect(a, -G.h * 0.1, l + 1, G.h * 1.2); }
      var b = x.createLinearGradient(0, 0, 0, G.h); b.addColorStop(0, "rgba(0,0,0,.55)"); b.addColorStop(0.3, "rgba(0,0,0,0)"); b.addColorStop(1, "rgba(0,0,0,.35)"); x.fillStyle = b; x.fillRect(-9, -G.h * 0.1, G.w + 18, G.h * 1.2);
      x.fillStyle = or; x.beginPath(); x.moveTo(-9, G.h * 1.1); x.lineTo(-9, G.h * 0.94); for (i = 0; i <= N * 2; i++) x.quadraticCurveTo((i - 0.5) * l / 2, G.h * (0.962 + 0.012 * sin(t * 2 + i)), i * l / 2, G.h * 0.94); x.lineTo(G.w + 9, G.h * 1.1); x.fill();
      if (!T) T = mots(x, G, G.w * 0.66, G.h * 0.36); var q = doux(part(t, 0.1, 1)); x.fillStyle = or; x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = T.z * 0.08; x.shadowOffsetY = T.z * 0.04; x.globalAlpha = q; ecrit(x, T, G.w / 2, G.h * 0.45, function (l, x) { x.translate(0, sin(t * 1.3 + l.x / l.w * 0.5) * T.z * 0.03); x.rotate(sin(l.x * 0.01 + t) * 0.03); });
    } };
  };
/*[/coups]*/
/*[poursuite]*/
  O.poursuite = function (G) {        // dans le noir, un projecteur cherche, et trouve le nom
    var f = G.c(0, "#08070c"), e = G.c(1, "#fff3d6"), T = null, a = G.r() * 0.3, C = null;
    return { fond: f, fin: 2.7, d: function (x, t) {
      if (!T) T = mots(x, G, G.w * 0.8, G.h * 0.5); var q = doux(part(t, 0.15, 1.9)), r = G.u * mele(17, 19, q) * (0.5 + G.am / 2) * (1 + 3.4 * doux(part(t, 1.75, 2.5))), X = mele(G.w * 0.08, G.w * 0.5, q) + sin(q * TAU * 1.05) * G.w * 0.3 * (1 - q * q), Y = mele(G.h * 0.9, G.h * 0.5, q) - sin(q * PI * (1.6 + a)) * G.h * 0.34 * (1 - q * q * q), o = part(t, 0, 0.25);
      var g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, voile(e, 0.95 * o)); g.addColorStop(0.82, voile(e, 0.8 * o)); g.addColorStop(1, voile(e, 0)); x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill();
      x.fillStyle = voile(e, 0.05 * o); trace(x, [[G.w * 0.5 - G.u * 2, -9], [G.w * 0.5 + G.u * 2, -9], [X + r * 0.96, Y], [X - r * 0.96, Y]]); x.fill();
      x.fillStyle = f; ecrit(x, T, G.w / 2, G.h / 2);
    } };
  };
/*[/poursuite]*/
/*[jongle]*/
  O.jongle = function (G) {           // des balles jonglées ; l'une après l'autre, elles retombent et deviennent les lettres
    var f = G.c(0, "#281467"), C = [G.c(1, "#ffd23f"), G.c(2, "#ed11ff"), G.c(3, "#9781ff"), "#fffdf7"], n = G.nb(5, 3, 9), T = null, R = G.u * 4.6, P = 1.15;
    return { fond: f, fin: 3.1, d: function (x, t) {
      if (!T) T = mots(x, G, G.w * 0.82, G.h * 0.3, 2); var cx = G.w / 2, by = G.h * 0.62, e = min(G.w * 0.2, G.h * 0.26), ou = function (i, s) { var q = s / P + i / n, k = sol(q), v = q - k, sens = (k + i) % 2 ? 1 : -1; if (v < 0.8) { v /= 0.8; return [cx + sens * mele(-e, e * 0.7, v), by - 4 * v * (1 - v) * G.h * 0.48 * (0.7 + 0.3 * G.am)]; } v = (v - 0.8) / 0.2; return [cx + sens * mele(e * 0.7, e, v), by + sin(v * PI) * G.h * 0.05]; };
      var D = 1.7, i; for (i = 0; i < n; i++) { var q = part(t, D + i * 0.1, D + 0.5 + i * 0.1), p = ou(i, t), l = T.L[sol((i + 0.5) * T.n / n)], c = C[i % 4]; if (q >= 1) continue; x.fillStyle = c; if (!q) for (var j = 4; j > 0; j--) { var v = ou(i, t - j * 0.022); x.globalAlpha = 0.1 * (5 - j); x.beginPath(); x.arc(v[0], v[1], R * (1 - j * 0.08), 0, TAU); x.fill(); } x.globalAlpha = 1; x.beginPath(); x.arc(mele(p[0], G.w / 2 + l.x, entre(q)), mele(p[1], G.h / 2 + l.y, entre(q)), R * (1 - q * 0.4), 0, TAU); x.fill(); }
      ecrit(x, T, G.w / 2, G.h / 2, function (l, x) { var k = l.i * n / T.n, q = part(t, D + 0.42 + abs(k - sol(k) - 0.5) * 0.3 + sol(k) * 0.1, D + 0.82 + abs(k - sol(k) - 0.5) * 0.3 + sol(k) * 0.1); if (q <= 0) return false; var s = depasse(q); x.scale(s, s); x.rotate((1 - q) * (l.i % 2 ? 0.7 : -0.7)); x.fillStyle = C[sol(k) % 4]; });
    } };
  };
/*[/jongle]*/
/*[fil]*/
  O.fil = function (G) {              // quelqu'un traverse l'écran sur un fil, le nom s'écrit derrière
    var f = G.c(0, "#9781ff"), e = G.c(1, "#0b0a10"), b = G.c(2, "#ed11ff"), T = null;
    return { fond: f, fin: 3.2, d: function (x, t) {
      if (!T) T = mots(x, G, G.w * 0.8, G.h * 0.24, 2); var q = part(t, 0.1, 2.75), X = mele(-0.06, 1.08, q * 0.5 + doux(q) * 0.5) * G.w, y0 = G.h * 0.46, creux = G.h * 0.07, y = function (X0) { var a = X0 < X ? X0 / max(1, X) : (G.w - X0) / max(1, G.w - X), p = sin(borne(X / G.w, 0, 1) * PI); return y0 + creux * p * borne(a, 0, 1) + sin(X0 * 0.02 + t * 7) * G.u * 0.25; }, i;
      x.strokeStyle = e; x.lineWidth = max(1.5, G.u * 0.5); x.lineCap = x.lineJoin = "round"; x.beginPath(); for (i = 0; i <= 60; i++) { var a = i / 60 * G.w; if (i) x.lineTo(a, y(a)); else x.moveTo(a, y(a)); } x.stroke();
      var s = G.u * (G.tel ? 3.2 : 2.6), pas = t * 7.5, d = (sin(t * 2.6) * 0.09 + sin(t * 5.3) * 0.05) * G.am; x.save(); x.translate(X, y(X)); x.rotate(d); x.lineWidth = s * 0.62; x.strokeStyle = x.fillStyle = e;
      [0, PI].forEach(function (o) { var c = sin(pas + o), l = max(0, cos(pas + o)); x.beginPath(); x.moveTo(0, -s * 4.1); x.quadraticCurveTo(c * s * 1.1 + s * 0.5, -s * 2.3 - l * s * 0.5, c * s * 1.5, -l * s * 0.9); x.stroke(); }); x.lineWidth = s * 0.9; x.beginPath(); x.moveTo(0, -s * 4); x.lineTo(s * 0.12, -s * 6.6); x.stroke(); x.beginPath(); x.arc(s * 0.2, -s * 8.2, s * 0.85, 0, TAU); x.fill();
      x.strokeStyle = b; x.lineWidth = s * 0.4; x.save(); x.translate(s * 0.1, -s * 5.7); x.rotate(-d * 2.6); x.beginPath(); x.moveTo(-s * 7, s * 0.9); x.quadraticCurveTo(0, -s * 0.5, s * 7, s * 0.9); x.stroke(); x.strokeStyle = e; x.lineWidth = s * 0.5; x.beginPath(); x.moveTo(-s * 2.4, s * 0.12); x.lineTo(0, -s * 0.5); x.lineTo(s * 2.4, s * 0.12); x.stroke(); x.restore(); x.restore();
      x.fillStyle = e; ecrit(x, T, G.w / 2, G.h * 0.74, function (l, x) { var q = part(X - (G.w / 2 + l.x), 0, G.w * 0.12); if (q <= 0) return false; x.globalAlpha = q; x.translate(0, (1 - sorti(q)) * -T.z * 0.6); x.rotate(sin(t * 3 + l.i) * 0.04 * G.am); });
    } };
  };
/*[/fil]*/
/*[chapiteau]*/
  O.chapiteau = function (G) {        // le chapiteau se monte, trait par trait, puis sa toile se tend
    var f = G.c(0, "#fffdf7"), e = G.c(1, "#16131f"), a = G.c(2, "#9781ff"), b = G.c(3, "#ed11ff"), T = null, s = min(G.w / 100, G.h / 72), P = function (x, y) { return [G.w / 2 + x * s, G.h * 0.64 + y * s]; }, n = 8;
    var trait = function (x, l, q) { if (q <= 0) return; var L = [0], i, t; for (i = 1; i < l.length; i++) L.push(L[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); t = L[L.length - 1] * q; x.beginPath(); x.moveTo(l[0][0], l[0][1]); for (i = 1; i < l.length; i++) { var k = part(t, L[i - 1], L[i]); if (k <= 0) break; x.lineTo(mele(l[i - 1][0], l[i][0], k), mele(l[i - 1][1], l[i][1], k)); } x.stroke(); };
    return { fond: f, fin: 3, d: function (x, t) {
      var bord = function (i) { var k = i / n * 2 - 1; return [k * 30, -13 + 2.2 * (1 - k * k)]; }, k, c; x.lineJoin = x.lineCap = "round"; x.lineWidth = s * 0.5; x.strokeStyle = e; var v = doux(part(t, 1.15, 1.75)), z = 1 + sin(t * 5) * 0.012 * G.am;
      for (k = 0; k < n; k++) { var h = P(0, -38), g = bord(k), d = bord(k + 1), q = part(v, k / n * 0.5, 0.5 + k / n * 0.5); if (q <= 0) continue; c = k % 2 ? a : b; x.fillStyle = c; var G1 = P(g[0], g[1]), D1 = P(d[0], d[1]); x.globalAlpha = 1; x.beginPath(); x.moveTo(h[0], h[1]); var m = function (p) { return [mele(h[0], p[0], 0.5) - (p[0] - h[0]) * 0.16 * z, mele(h[1], p[1], 0.5) + s * 2.6 * z]; }, M = m(G1), N = m(D1), E1 = function (p) { return [mele(h[0], p[0], q), mele(h[1], p[1], q)]; }, g1 = E1(G1), d1 = E1(D1); x.quadraticCurveTo(mele(h[0], M[0], q), mele(h[1], M[1], q), g1[0], g1[1]); x.lineTo(d1[0], d1[1]); x.quadraticCurveTo(mele(h[0], N[0], q), mele(h[1], N[1], q), h[0], h[1]); x.fill();
        var q2 = doux(part(t, 1.55 + k * 0.03, 1.95 + k * 0.03)); if (q2 > 0) { x.fillStyle = c; trace(x, [G1, D1, [D1[0], mele(D1[1], P(0, 6)[1], q2)], [G1[0], mele(G1[1], P(0, 6)[1], q2)]]); x.globalAlpha = k % 2 ? 0.82 : 0.9; x.fill(); x.globalAlpha = 1; } }
      var q3 = doux(part(t, 1.9, 2.25)); if (q3 > 0) { x.fillStyle = e; trace(x, [P(-4.4 * q3, 6), P(0, -12), P(4.4 * q3, 6)]); x.fill(); }
      trait(x, [P(0, 6), P(0, -44)], doux(part(t, 0, 0.5))); [-1, 1].forEach(function (c, i) { trait(x, [P(0, -38), P(c * 15, -23.5), P(c * 30, -13)], doux(part(t, 0.35 + i * 0.08, 0.85 + i * 0.08))); trait(x, [P(c * 30, -13), P(c * 30, 6)], doux(part(t, 0.7, 1))); trait(x, [P(c * 30, -13), P(c * 42, 6)], doux(part(t, 0.8, 1.15))); }); trait(x, [P(-46, 6.4), P(-20, 5.8), P(12, 6.5), P(46, 6)], doux(part(t, 0.55, 1.2)));
      var q4 = depasse(part(t, 0.5, 0.85)); if (q4 > 0.01) { x.fillStyle = b; var o = P(0, -44), w = s * 9 * q4; x.beginPath(); x.moveTo(o[0], o[1]); x.quadraticCurveTo(o[0] + w * 0.5, o[1] - s * 1.6 + sin(t * 9) * s, o[0] + w, o[1] + s * 1.6 + sin(t * 9 + 1) * s); x.quadraticCurveTo(o[0] + w * 0.5, o[1] + s * 2.4 + sin(t * 9) * s, o[0], o[1] + s * 4); x.fill(); }
      if (!T) T = mots(x, G, G.w * 0.8, G.h * 0.17, 1); x.fillStyle = e; ecrit(x, T, G.w / 2, G.h * 0.86, function (l, x) { var q = depasse(part(t, 1.9 + l.i * 0.5 / T.n, 2.25 + l.i * 0.5 / T.n)); if (q <= 0.01) return false; x.scale(q, q); });
    } };
  };
/*[/chapiteau]*/
/*[avion]*/
  O.avion = function (G) {            // une feuille se plie en avion, et s'envole en emportant l'écran
    var f = G.c(0, "#9781ff"), e = G.c(1, "#fffdf7"), T = null, s = min(G.w * 0.5, G.h * 0.62) / 100, om = function (c, k) { return k < 0 ? "rgba(0,0,0," + -k + ")" : "rgba(255,255,255," + k + ")"; };
    return { fond: f, fin: 3, d: function (x, t) {
      var L = 35, H = 50, a = doux(part(t, 0.35, 0.75)), b = doux(part(t, 0.85, 1.25)), c = doux(part(t, 1.35, 1.75)), v = part(t, 1.85, 2.85), E1 = entre(v), face = function (l, o) { trace(x, l); x.fillStyle = e; x.fill(); if (o) { x.fillStyle = om(e, o); x.fill(); } x.strokeStyle = "rgba(0,0,0,.16)"; x.lineWidth = 0.5; x.stroke(); };
      if (!T) T = mots(x, G, G.w * 0.8, G.h * 0.13, 1); x.fillStyle = e; x.globalAlpha = 1 - part(t, 1.9, 2.3); ecrit(x, T, G.w / 2, G.h * 0.91, function (l, x) { var q = part(t, 0.2 + l.i * 0.6 / T.n, 0.6 + l.i * 0.6 / T.n); x.globalAlpha *= q; x.translate(0, (1 - sorti(q)) * T.z * 0.4); }); x.globalAlpha = 1;
      x.translate(G.w * 0.5 + E1 * G.w * 0.75 - sin(v * PI) * G.w * 0.09, G.h * 0.44 - E1 * G.h * 0.95 + sin(v * PI) * G.h * 0.1); x.rotate(doux(part(t, 1.55, 2.1)) * 0.95); var z = s * mele(1, 0.72, c) * (1 - E1 * 0.3); x.scale(z, z); x.shadowColor = "rgba(0,0,0,.28)"; x.shadowBlur = 16 * z; x.shadowOffsetY = 8 * z;
      if (c < 0.02) {                 // à plat : les deux coins, puis les deux bords, reviennent vers le milieu
        var k = L * (1 - a), y1 = -H + L; trace(x, a < 1 ? [[-L, H], [-L, y1], [0, -H], [L, y1], [L, H]] : [[mele(-L, -L, b), H], [-L, y1], [0, -H], [L, y1], [L, H]]); x.fillStyle = e; if (b <= 0) x.fill(); x.shadowColor = "transparent";
        if (b <= 0) { x.strokeStyle = "rgba(0,0,0,.12)"; x.lineWidth = 0.5; x.beginPath(); x.moveTo(0, -H); x.lineTo(0, H); x.stroke(); [-1, 1].forEach(function (g) { face([[0, -H], [g * L, y1], [g * mele(L, 0, a), mele(-H, y1, a)]], a < 0.5 ? 0 : -0.07 - 0.1 * sin(a * PI)); }); }
        else { var m = 11, bas = H; face([[-L * (1 - b) - m * b, bas], [-L * (1 - b) - m * b * 0.9, mele(y1, -H + 22, b)], [0, -H], [L * (1 - b) + m * b * 0.9, mele(y1, -H + 22, b)], [L * (1 - b) + m * b, bas]], 0); [-1, 1].forEach(function (g) { var q = sin(b * PI); face([[0, -H], [g * mele(L, m * 1.5, b), mele(y1, bas, b)], [g * mele(L * 0.2, 1, b), mele(y1, bas, b)]], -0.06 - 0.14 * q); }); }
      } else { var o = mele(0.2, 1, c), A = 30 * o; x.shadowColor = "transparent"; face([[0, -H], [-A, H * 0.72], [-3.4, H * 0.8]], 0); face([[0, -H], [A, H * 0.72], [3.4, H * 0.8]], -0.05); face([[0, -H], [-3.4, H * 0.8], [0, H]], -0.22); face([[0, -H], [3.4, H * 0.8], [0, H]], -0.14); }
    } };
  };
/*[/avion]*/
/*[feuilles]*/
  O.feuilles = function (G) {         // des feuilles de couleur claquent l'une sur l'autre ; la dernière porte le nom
    var C = [G.c(0, "#9781ff"), G.c(1, "#ed11ff"), G.c(2, "#ffd23f"), G.c(3, "#fffdf7")], n = G.nb(7, 2, 16), d = 1.35 / n, J = [], i, T = null, D = Math.hypot(G.w, G.h); for (i = 0; i < n; i++) J.push([(G.r() - 0.5) * 0.5, G.r() * TAU, [0, 0, 0, 0, 0, 0, 0, 0].map(function () { return (G.r() - 0.5) * 0.08; })]);
    var b0 = function (i) { return n - 1 - i > 2 ? 1 : 0.42; }, c = function (i) { return C[(i + 4 - (n - 1) % 4 + 3) % 4]; };      // la dernière est de la quatrième couleur
    return { fond: C[1], fin: 2.5, d: function (x, t) {
      for (i = 0; i < n; i++) { var q = part(t, 0.05 + i * d, 0.05 + i * d + 0.34), e = sorti(q), j = J[i], fin = i === n - 1; if (q <= 0) break; x.save(); x.translate(G.w / 2 + cos(j[1]) * D * (1 - e), G.h / 2 + sin(j[1]) * D * (1 - e)); x.rotate(j[0] * (fin ? 0.22 : b0(i)) * G.am + (1 - e) * 0.9); var b = n - 1 - i, W = b > 2 ? D * 0.6 : G.w * (0.43 + b * 0.05), H = b > 2 ? D * 0.5 : G.h * (0.39 + b * 0.055), P = [[-W, -H], [W, -H], [W, H], [-W, H]].map(function (p, k) { return [p[0] * (1 + j[2][k * 2] * G.am), p[1] * (1 + j[2][k * 2 + 1] * G.am)]; }); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = G.u * 5; trace(x, P); x.fillStyle = c(i); x.fill(); x.restore(); }
      if (!T) T = mots(x, G, G.w * 0.74, G.h * 0.52); x.fillStyle = clair(C[3]) ? "#16131f" : "#ffffff"; var t0 = 0.05 + (n - 1) * d + 0.18; ecrit(x, T, G.w / 2, G.h / 2, function (l, x) { var q = part(t, t0 + l.m * 0.07, t0 + l.m * 0.07 + 0.3); if (q <= 0) return false; x.globalAlpha = q; var s = mele(1.5, 1, sorti(q)); x.scale(s, s); x.rotate(J[l.i % n][0] * 0.3 * G.am); });
    } };
  };
/*[/feuilles]*/
/*[facettes]*/
  O.facettes = function (G) {         // des triangles de papier se déplient du milieu vers les bords
    var C = [G.c(0, "#9781ff"), G.c(1, "#7a5cf0"), G.c(2, "#281467"), G.c(3, "#fffdf7")], n = G.nb(7, 3, 14), c = max(G.w, G.h * 1.2) / n, H = c * 0.866, T = [], i, j, M = null; for (j = -1; j * H < G.h + H; j++) for (i = -2; i * c / 2 < G.w + c; i++) { var X = i * c / 2, Y = j * H, h = (i + j) % 2 !== 0, P = h ? [[X, Y + H], [X + c, Y + H], [X + c / 2, Y]] : [[X, Y], [X + c, Y], [X + c / 2, Y + H]], m = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3]; T.push({ p: P, m: m, d: Math.hypot(m[0] - G.w / 2, m[1] - G.h / 2) / Math.hypot(G.w, G.h) * 2, c: G.r(), r: G.r() }); }
    return { fond: C[2], fin: 2.4, d: function (x, t) {
      T.forEach(function (o) { var q = part(t, o.d * 0.75 * (0.6 + 0.4 * G.am) + o.r * 0.12, o.d * 0.75 * (0.6 + 0.4 * G.am) + o.r * 0.12 + 0.42); if (q <= 0) return; var e = sorti(q), A = o.p[0], B = o.p[1], S = o.p[2], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; trace(x, [A, B, [mele(m[0], S[0], e), mele(m[1], S[1], e)]]); x.fillStyle = o.c < 0.44 ? C[0] : o.c < 0.9 ? C[1] : C[2]; x.fill(); x.fillStyle = q < 1 ? "rgba(0,0,0," + 0.35 * (1 - e) + ")" : "rgba(255,255,255," + 0.07 * o.r + ")"; x.fill(); });
      if (!M) M = mots(x, G, G.w * 0.84, G.h * 0.56); x.fillStyle = C[3]; x.shadowColor = voile(C[2], 0.9); x.shadowBlur = M.z * 0.1; ecrit(x, M, G.w / 2, G.h / 2, function (l, x) { var q = part(t, 0.85 + l.i * 0.5 / M.n, 1.3 + l.i * 0.5 / M.n); if (q <= 0) return false; x.scale(1, sorti(q)); x.rotate((1 - q) * 0.4); });
    } };
  };
/*[/facettes]*/
/*[amorce]*/
  O.amorce = function (G) {           // l'amorce d'un vieux film : 3, 2, 1
    var f = G.c(0, "#d9d2c3"), e = G.c(1, "#16131f"), n = G.nb(3, 2, 5), d = 0.72, R = [], i; for (i = 0; i < 300; i++) R.push(G.r());
    return { fond: f, fin: n * d + 0.05, d: function (x, t) {
      var j = sol(t * 24), u = function (i) { return R[(j * 17 + i) % 300]; }, k = min(n - 1, sol(t / d)), q = part(t - k * d, 0, d), X = G.w / 2, Y = G.h / 2, D = Math.hypot(G.w, G.h); x.translate((u(0) - 0.5) * G.u * 0.9 * G.am, (u(1) - 0.5) * G.u * 1.3 * G.am); x.fillStyle = "rgba(0,0,0," + (0.05 + 0.07 * u(2)) + ")"; x.fillRect(-99, -99, G.w + 198, G.h + 198);
      x.fillStyle = voile(e, 0.34); x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, D, -PI / 2, -PI / 2 + q * TAU); x.closePath(); x.fill(); x.strokeStyle = e; x.lineWidth = G.u * 0.5; x.beginPath(); x.moveTo(X, -99); x.lineTo(X, G.h + 99); x.moveTo(-99, Y); x.lineTo(G.w + 99, Y); x.stroke(); x.lineWidth = G.u * 0.9; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + cos(-PI / 2 + q * TAU) * D, Y + sin(-PI / 2 + q * TAU) * D); x.stroke();
      [31, 36].forEach(function (r) { x.beginPath(); x.arc(X, Y, G.u * r, 0, TAU); x.lineWidth = G.u * 0.9; x.stroke(); }); x.fillStyle = e; x.font = G.gras + " " + G.u * 48 + "px " + G.police; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(n - k, X, Y + G.u * 2);
      x.font = G.gras + " " + G.u * 3.4 + "px " + G.police; x.fillText(G.nom, X, G.h - G.u * 7, G.w * 0.8); x.fillStyle = e; for (i = 0; i < 9; i++) { x.globalAlpha = 0.75; x.beginPath(); x.ellipse(u(i + 9) * G.w, u(i + 30) * G.h, G.u * (0.1 + u(i + 4) * 0.5), G.u * (0.1 + u(i + 5) * 0.3), u(i) * 6, 0, TAU); x.fill(); } x.globalAlpha = 0.5; x.strokeStyle = "#ffffff"; x.lineWidth = max(1, G.u * 0.12); for (i = 0; i < 3; i++) { x.beginPath(); x.moveTo(u(i + 50) * G.w, -99); x.lineTo((u(i + 50) + 0.006) * G.w, G.h + 99); x.stroke(); }
    } };
  };
/*[/amorce]*/
/*[rafale]*/
  O.rafale = function (G) {           // les photos du site claquent l'une sur l'autre, comme un paquet de tirages ; puis le nom
    var f = G.c(0, "#0b0a10"), e = G.c(1, "#ffffff"), b = G.c(2, "#ed11ff"), n = G.nb(8, 3, 20), d = 1.5 / n, J = [], i, T = null; for (i = 0; i < n; i++) J.push([(G.r() - 0.5), (G.r() - 0.5), (G.r() - 0.5), G.r()]);
    return { fond: f, fin: 2.5, d: function (x, t) {
      var S = min(G.w * 0.62, G.h * 0.66); for (i = 0; i < n; i++) { var q = part(t, i * d, i * d + 0.16), j = J[i]; if (q <= 0) break; var I = G.im.length ? G.im[i % G.im.length] : null, r = I ? borne((I.naturalWidth || I.width) / (I.naturalHeight || I.height), 0.6, 1.7) : 0.75 + j[3] * 0.7, W = r > 1 ? S : S * r, H = W / r, s = mele(1.35, 1, sorti(q)); x.save(); x.translate(G.w / 2 + j[0] * G.w * 0.34 * G.am, G.h / 2 + j[1] * G.h * 0.26 * G.am); x.rotate(j[2] * 0.5 * G.am); x.scale(s, s); x.globalAlpha = q; x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = G.u * 4; var m = S * 0.03; x.fillStyle = "#ffffff"; x.fillRect(-W / 2 - m, -H / 2 - m, W + 2 * m, H + 2 * m); x.shadowColor = "transparent";
        if (I) { var iw = I.naturalWidth || I.width, ih = I.naturalHeight || I.height, z = max(W / iw, H / ih); x.filter = "grayscale(1) contrast(1.1)"; x.drawImage(I, (iw - W / z) / 2, (ih - H / z) / 2, W / z, H / z, -W / 2, -H / 2, W, H); x.filter = "none"; } else { x.fillStyle = ["#9781ff", "#281467", "#ed11ff", "#ffd23f"][i % 4]; x.fillRect(-W / 2, -H / 2, W, H); x.fillStyle = "rgba(255,255,255,.8)"; x.beginPath(); x.arc(j[0] * W * 0.5, j[1] * H * 0.5, W * (0.14 + j[3] * 0.14), 0, TAU); x.fill(); } x.restore(); }
      var q2 = part(t, 1.5, 1.85); if (q2 > 0) { if (!T) T = mots(x, G, G.w * 0.8, G.h * 0.5); var h = T.lignes.length * T.z * 1.02 + T.z * 0.3, s2 = sorti(q2); x.save(); x.translate(G.w / 2, G.h / 2); x.rotate(-0.045 * G.am); x.fillStyle = b; trace(x, [[-G.w * 0.6, -h / 2 - T.z * 0.06], [-G.w * 0.6 + G.w * 1.2 * s2, -h / 2 + T.z * 0.05], [-G.w * 0.6 + G.w * 1.2 * s2, h / 2 - T.z * 0.07], [-G.w * 0.6, h / 2 + T.z * 0.04]]); x.fill(); x.fillStyle = e; ecrit(x, T, 0, 0, function (l, x) { var q = part(s2 * G.w * 1.2 - G.w * 0.6, l.x, l.x + G.w * 0.1); if (q <= 0) return false; x.globalAlpha = q; }); x.restore(); }
    } };
  };
/*[/rafale]*/
/*[respire]*/
  O.respire = function (G) {          // calme : un halo grandit, le nom paraît, c'est tout
    var f = G.c(0, "#281467"), e = G.c(1, "#ffffff"), a = G.c(2, "#ed11ff"), b = G.c(3, "#9781ff"), T = null;
    return { fond: f, fin: 3, d: function (x, t) {
      var q = doux(part(t, 0, 2.2)), r = G.u * mele(8, 58, q) * (0.4 + 0.6 * G.am), g = x.createRadialGradient(G.w / 2, G.h / 2, 0, G.w / 2, G.h / 2, max(1, r)); g.addColorStop(0, a); g.addColorStop(0.68, b); g.addColorStop(1, voile(b, 0)); x.globalAlpha = 0.95 * part(t, 0, 0.5); x.fillStyle = g; x.beginPath(); x.arc(G.w / 2, G.h / 2, r, 0, TAU); x.fill(); x.globalAlpha = 1;
      if (!T) T = mots(x, G, G.w * 0.76, G.h * 0.34); x.fillStyle = e; ecrit(x, T, G.w / 2, G.h / 2, function (l, x) { var q = part(t, 0.7 + l.i * 0.9 / T.n, 1.5 + l.i * 0.9 / T.n); if (q <= 0) return false; x.globalAlpha = q * q; });
    } };
  };
/*[/respire]*/
/*[vertige]*/
  O.vertige = function (G) {          // une spirale tourne, le nom tient au milieu
    var f = G.c(0, "#fffdf7"), e = G.c(1, "#0b0a10"), b = G.c(2, "#ed11ff"), n = G.nb(4, 2, 9), T = null;
    return { fond: f, fin: 2.6, d: function (x, t) {
      var D = Math.hypot(G.w, G.h) * 0.56, a, k, i, X = G.w / 2, Y = G.h / 2, tour = -t * 2.6; x.fillStyle = e; for (k = 0; k < 2; k++) { x.beginPath(); for (i = 0; i <= 160; i++) { a = i / 160; var r = D * a * a, v = tour + k * PI + a * n * TAU; x.lineTo(X + cos(v) * r, Y + sin(v) * r); } for (i = 160; i >= 0; i--) { a = i / 160; var r2 = D * a * a, v2 = tour + k * PI + a * n * TAU + PI / 2; x.lineTo(X + cos(v2) * r2, Y + sin(v2) * r2); } x.fill(); }
      var R = min(G.w * 0.4, G.h * 0.34) * depasse(part(t, 0.35, 0.85)); if (R > 1) { if (!T) T = mots(x, G, min(G.w * 0.4, G.h * 0.34) * 1.55, min(G.w * 0.4, G.h * 0.34) * 1.05); x.fillStyle = b; x.beginPath(); for (i = 0; i < 40; i++) { a = i / 40 * TAU; var z = R * (1 + sin(a * 5 + t * 3) * 0.025 * G.am); x.lineTo(X + cos(a) * z, Y + sin(a) * z); } x.fill(); x.fillStyle = clair(b) ? e : "#ffffff"; ecrit(x, T, X, Y, function (l, x) { var q = depasse(part(t, 0.65 + l.i * 0.35 / T.n, 1 + l.i * 0.35 / T.n)); if (q <= 0.01) return false; x.scale(q, q); x.rotate(sin(t * 2 + l.i) * 0.05 * G.am); }); }
    } };
  };
/*[/vertige]*/
/*[rayons]*/
  O.rayons = function (G) {           // des rayons de piste tournent, le nom claque comme une affiche
    var f = G.c(0, "#ffd23f"), a = G.c(1, "#e3352b"), p = G.c(2, "#fffdf7"), e = G.c(3, "#16131f"), n = G.nb(13, 5, 30), T = null, J = [], i; for (i = 0; i < n * 2; i++) J.push((G.r() - 0.5) * 0.35); var K = [0, 0, 0, 0, 0, 0, 0, 0].map(function () { return G.r() - 0.5; });
    return { fond: f, fin: 2.4, d: function (x, t) {
      var D = Math.hypot(G.w, G.h), X = G.w / 2, Y = G.h / 2, o = sorti(part(t, 0, 0.5)); x.fillStyle = a; for (i = 0; i < n; i++) { var s = TAU / n, b = i * s + t * 0.35, c = (0.5 + J[i] * G.am) * s * o; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + cos(b - c / 2) * D, Y + sin(b - c / 2) * D); x.lineTo(X + cos(b + c / 2 + J[i + n] * 0.1) * D, Y + sin(b + c / 2 + J[i + n] * 0.1) * D); x.fill(); }
      if (!T) T = mots(x, G, G.w * 0.7, G.h * 0.4); var q = part(t, 0.4, 0.8); if (q <= 0) return; var W = max.apply(null, T.L.map(function (l) { return abs(l.x) + l.w / 2; })) + T.z * 0.34, H = T.lignes.length * T.z * 0.54 + T.z * 0.16, s2 = depasse(q); x.translate(X, Y); x.rotate(-0.05 * G.am + (1 - s2) * 0.5); x.scale(s2, s2); x.shadowColor = "rgba(0,0,0,.35)"; x.shadowOffsetX = x.shadowOffsetY = G.u * 1.4; x.fillStyle = p; trace(x, [[-W, -H], [W, -H], [W, H], [-W, H]].map(function (c, i) { return [c[0] + K[i * 2] * T.z * 0.3 * G.am, c[1] + K[i * 2 + 1] * T.z * 0.3 * G.am]; })); x.fill(); x.shadowColor = "transparent"; x.fillStyle = e; ecrit(x, T, 0, 0, function (l, x) { var q = part(t, 0.7 + l.i * 0.4 / T.n, 0.85 + l.i * 0.4 / T.n); if (q <= 0) return false; var s = mele(1.9, 1, sorti(q)); x.globalAlpha = q; x.scale(s, s); });
    } };
  };
/*[/rayons]*/
/*[encre]*/
  O.encre = function (G) {            // une goutte tombe, la tache grandit, le nom reste en blanc dedans
    var f = G.c(0, "#fffdf7"), e = G.c(1, "#0c0714"), T = null, B = [], i, S = [], n = G.nb(26, 8, 60); for (i = 0; i < 64; i++) B.push(G.r()); for (i = 0; i < n; i++) S.push([G.r() * TAU, 0.5 + G.r() * 0.65, 0.01 + G.r() * G.r() * 0.05, G.r()]);
    return { fond: f, fin: 2.6, d: function (x, t) {
      var X = G.w / 2, Y = G.h / 2, D = Math.hypot(G.w, G.h) * 0.44, c = part(t, 0, 0.35), q = sorti(part(t, 0.35, 1.7)), tache = function (k) { var l = []; for (i = 0; i < 64; i++) { var a = i / 64 * TAU, v = B[i % 64] * 0.5 + B[(i + 1) % 64] * 0.25 + B[(i + 63) % 64] * 0.25, r = k * (0.8 + 0.2 * sin(a * 3 + B[0] * 6) * 0.6 + (v - 0.5) * 0.42 * G.am); l.push([X + cos(a) * r * (G.w > G.h ? 1.16 : 0.8), Y + sin(a) * r * (G.w > G.h ? 0.72 : 1.12)]); } x.beginPath(); x.moveTo((l[0][0] + l[63][0]) / 2, (l[0][1] + l[63][1]) / 2); l.forEach(function (p, i) { var q = l[(i + 1) % 64]; x.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); }); x.closePath(); }; x.fillStyle = e; x.lineJoin = "round";
      if (c < 1) { var y = mele(-G.h * 0.1, Y, entre(c)), r0 = G.u * 2.6; x.beginPath(); x.arc(X, y, r0, 0, PI); x.quadraticCurveTo(X - r0 * 0.9, y - r0 * 1.2, X, y - r0 * 3); x.quadraticCurveTo(X + r0 * 0.9, y - r0 * 1.2, X + r0, y); x.fill(); return; }
      tache(D * mele(0.06, 1, q)); x.fill(); S.forEach(function (s) { var k = sorti(part(t, 0.36, 0.8 + s[3] * 0.3)), r = D * s[1] * k; x.beginPath(); x.arc(X + cos(s[0]) * r * (G.w > G.h ? 1.3 : 0.86), Y + sin(s[0]) * r * (G.w > G.h ? 0.86 : 1.2), D * s[2] * k, 0, TAU); x.fill(); });
      if (!T) T = mots(x, G, G.w * 0.64, G.h * 0.4); x.save(); tache(D * mele(0.06, 1, q)); x.clip(); x.fillStyle = f; ecrit(x, T, X, Y, function (l, x) { var q = part(t, 0.75, 1.5); x.globalAlpha = q; x.translate(l.x * (1 - sorti(q)) * 0.25, 0); }); x.restore();
    } };
  };
/*[/encre]*/
/*[image]*/
  O.image = function (G) {            // une image, un logo : il se pose, comme déplié, sur un fond uni
    var f = G.c(0, "#0b0a10"), e = G.c(1, "#ffffff"), T = null;
    return { fond: f, fin: 2.1, d: function (x, t) {
      var I = G.im[0], q = depasse(part(t, 0.15, 0.85)), X = G.w / 2, Y = G.h / 2, n = 6, i; if (!I) { if (!T) T = mots(x, G, G.w * 0.7, G.h * 0.4); x.fillStyle = e; ecrit(x, T, X, Y, function (l, x) { x.scale(1, max(0.01, q)); }); return; }
      var iw = I.naturalWidth || I.width, ih = I.naturalHeight || I.height, z = min(G.w * 0.56 / iw, G.h * 0.5 / ih) * (0.3 + 0.7 * G.am), W = iw * z, H = ih * z, b = W / n; for (i = 0; i < n; i++) { var k = depasse(part(t, 0.15 + i * 0.08, 0.75 + i * 0.08)), s = max(0, k), a = (i % 2 ? 1 : -1) * (1 - k) * 0.5; if (k <= 0) continue; x.save(); x.translate(X + ((i + 0.5) - n / 2) * b * mele(0.3, 1, k), Y); x.transform(s, a, 0, 1, 0, 0); x.drawImage(I, i * iw / n, 0, iw / n, ih, -b / 2 - 0.3, -H / 2, b + 0.6, H); if (k < 0.98) { x.globalCompositeOperation = "source-atop"; } x.restore(); }
    } };
  };
/*[/image]*/

  /* ----- jouer une ouverture ----- */
  function prepare(o, w, h, q) { var F = O[o.t]; if (!F) return null; var S = F(contexte(o, w, h, q)), v = borne(+o.v || 100, 25, 300) / 100; return { fond: S.fond, fin: S.fin / v, d: function (x, t) { x.save(); S.d(x, min(t * v, S.fin)); x.restore(); if (o.at) invite(x, o, w, h, t - S.fin / v, S.fond); } }; }
  function invite(x, o, w, h, t, fond) {      // elle attend un clic : ce qui le dit, en bas de l'écran
    var q = part(t, 0, 0.4), u = min(w, h) / 100, s = max(15, u * 2.6), m = o.e || "Entrer", W, H = s * 2.5; if (q <= 0) return; x.font = "600 " + s + "px system-ui,-apple-system,sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; W = x.measureText(m).width + s * 2.6; x.globalAlpha = q; x.translate(w / 2, h - H * 1.3 + (1 - sorti(q)) * H); var z = 1 + sin(t * 3.4) * 0.025; x.scale(z, z);
    x.fillStyle = clair(fond) ? "#0b0a10" : "#ffffff"; x.beginPath(); if (x.roundRect) x.roundRect(-W / 2, -H / 2, W, H, H / 2); else x.rect(-W / 2, -H / 2, W, H); x.fill(); x.fillStyle = clair(fond) ? "#ffffff" : "#0b0a10"; x.fillText(m, 0, s * 0.06);
  }
  function toile(c, w, h, plus) { var z = min(plus || 2, window.devicePixelRatio || 1); if (w * h * z * z > 4e6) z = Math.sqrt(4e6 / (w * h)); c.width = Math.round(w * z); c.height = Math.round(h * z); var x = c.getContext("2d"); return function (S, t) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.fillStyle = S.fond; x.fillRect(0, 0, c.width, c.height); x.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); x.save(); S.d(x, t); x.restore(); }; }
/*[site]*/
  /* Sur le site, dès l'en-tête de la page : rien ne se voit avant l'écran d'ouverture, et il s'en va toujours, même si quelque chose manque.
     o : les réglages, sûrs (mep.py) ; S : { nom : le nom du site, k : la clé de sa mémoire, s : celle de l'ouverture de tout le site, quand la page a la sienne }. */
  function site(o, S) {
    var w = window, d = document, R = d.documentElement, CLE = "mep-ouverture" + (S.k || ""), SITE = "mep-ouverture" + (S.s || S.k || ""), jour = new Date().toISOString().slice(0, 10), vu = function (m) { try { return w[m].getItem(CLE); } catch (e) { return null; } };
    var nav = w.performance && w.performance.getEntriesByType ? w.performance.getEntriesByType("navigation")[0] : null; if (!O[o.t] || /[?&](edition|ouverture=non)/.test(w.location.search) || w.location.hash.length > 1 || (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches) || (nav && nav.type === "back_forward") || d.prerendering) return;
    if (o.q === "une" ? vu("localStorage") : o.q === "jour" ? vu("localStorage") === jour : o.q === "tous" ? false : vu("sessionStorage")) return; try { [CLE, SITE].forEach(function (k) { w.localStorage.setItem(k, jour); w.sessionStorage.setItem(k, "1"); }); } catch (e) {}      // celle du site ne revient pas derrière celle d'une page
    var c = d.createElement("canvas"), W = w.innerWidth, H = w.innerHeight, fini = false, parti = false, T, P, im = [], attend = 1, t0 = null, geste = ["pointerdown", "keydown", "wheel", "touchmove"]; c.id = "mep-ouverture"; c.setAttribute("aria-hidden", "true");
    c.style.cssText = "position:fixed!important;left:0!important;top:0!important;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;z-index:2147483646!important;cursor:pointer;touch-action:none;opacity:1;background:" + prepare(o, W, H, {}).fond; R.appendChild(c);
    function ote() { fini = true; c.remove(); geste.forEach(function (g) { w.removeEventListener(g, passe, true); }); }
    function sort() { if (parti) return; parti = true; var M = w.MepPassage, e = M && M.echange && o.p && o.p.t ? M.echange(o.p, { nom: S.nom }, ote) : null; if (e) return; if (!o.p || !o.p.t) return ote(); c.style.transition = "opacity .5s"; c.style.pointerEvents = "none"; w.requestAnimationFrame(function () { c.style.opacity = 0; }); w.setTimeout(ote, 560); }
    function passe(ev) { if (parti) return; if (ev.type === "keydown" && /^(Shift|Control|Alt|Meta|Tab)$/.test(ev.key)) return; if (ev.cancelable && ev.type !== "keydown") ev.preventDefault(); sort(); }
    geste.forEach(function (g) { w.addEventListener(g, passe, { capture: true, passive: false }); });
    function pret() { if (--attend || fini || parti) return; var h = d.querySelector("h1,h2") || d.body, s = w.getComputedStyle(h); W = c.clientWidth || W; H = c.clientHeight || H; P = prepare(o, W, H, { nom: S.nom, police: s.fontFamily, gras: s.fontWeight, images: im }); T = toile(c, W, H);
      w.requestAnimationFrame(function tic(t) { if (fini || parti) return; if (t0 == null) t0 = t; var k = (t - t0) / 1000; try { T(P, k); } catch (e) { ote(); return; } if (k < P.fin || (o.at && k < 900)) w.requestAnimationFrame(tic); else if (d.readyState === "complete" || k > P.fin + 1.5) sort(); else w.requestAnimationFrame(tic); }); }
    function plus(p, ms) { attend++; var f = false, g = function () { if (!f) { f = true; pret(); } }; p.then(g, g); w.setTimeout(g, ms); }
    (o.i || []).forEach(function (u) { var i = new Image(), p = o.t === "rafale" || W < 700 ? u.replace(/-1800(\.\w+)$/, "-900$1") : u; im.push(i); plus(new Promise(function (ok) { i.onload = ok; i.onerror = function () { if (p === u) return ok(); p = u; i.src = u; }; i.src = p; }), 1500); });      // en petit, la photo moyenne suffit (mediatheque.js la range à côté de la grande)
    function lettres() { var h = d.querySelector("h1,h2") || d.body, s = w.getComputedStyle(h), f = o.f ? '400 40px "' + o.f + '"' : s.fontWeight + " 40px " + s.fontFamily; if (d.fonts && d.fonts.load) plus(d.fonts.load(f, o.x || S.nom || "Aa").catch(function () {}), 1200); pret(); }
    function la() { var l = [].filter.call(d.querySelectorAll('link[rel="stylesheet"]'), function (x) { return !x.sheet && x.media !== "print"; }), n = l.length, f = false, g = function () { if (!f && --n <= 0) { f = true; lettres(); } }; if (!n) return g(); l.forEach(function (x) { x.addEventListener("load", g); x.addEventListener("error", g); }); w.setTimeout(function () { n = 0; g(); }, 1200); }      // la police des titres est dite par les feuilles de style
    if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", la); else la(); w.setTimeout(function () { if (!P && !fini) ote(); }, 6000);
  }
/*[/site]*/
  return { scenes: O, prepare: prepare, toile: toile, site: typeof site === "function" ? site : null };
})();
