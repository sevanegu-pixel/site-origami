/* Origami Atelier : le passage d'une page à l'autre, ce qu'on voit quand on clique sur un lien du site. Ce fichier sert deux fois : dans l'appli, pour
   montrer chaque passage (fenêtre « Passages », passages.js), et sur le site, où mep.py l'écrit dans l'en-tête des pages avec les seuls passages dont
   elles ont besoin (les marques « [nom] » autour de chacun).
   Un passage est une fonction de G (ce qu'on a réglé, et la taille de l'écran) qui rend :
     a(k)  : la page qui part, quand le passage en est à k (de 0 à 1) ; n(k) : celle qui arrive. Chacune est un objet { o : opacité, t : transformation,
             c : découpe, f : filtre, m : masque } ; rien de noté, rien de changé
     d(x, k) : ce qui se dessine par-dessus les deux (un rideau, de l'encre…), sur une toile aux dimensions de l'écran
     dos   : la page qui part reste devant l'autre ; fond : la couleur derrière les deux
   Réglages p : t (le passage), s (d'où arrive la nouvelle page : rien, de droite ; g, b, h : de gauche, d'en bas, d'en haut), d (durée, en ms), r (rythme),
   cs (couleurs), n (combien de morceaux), a (ampleur, 100 : comme d'origine), g (le tirage au sort), x (le texte), l (les passages de « Surprise »).
   Pour toutes les pages du site : q (« menu » : seulement depuis un menu), h (l'en-tête reste en place), ph (la photo cliquée grandit), rv (0 : « page
   précédente » ne joue pas le passage à l'envers).
   Sur le site, tout repose sur les « transitions de vue » entre deux documents (Chrome 126, Safari 18.2) ; ailleurs, la page change simplement. */
var MepPassage = (function () {
  "use strict";
  var E = {}, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor;
  var borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, n2 = function (v) { return +v.toFixed(2); }, mele = function (a, b, k) { return a + (b - a) * k; };
  var part = function (k, a, b) { return borne((k - a) / (b - a), 0, 1); };      // où en est k entre a et b
  var doux = function (k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2; }, adouci = function (k) { return k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); }, sorti = function (k) { return 1 - Math.pow(1 - k, 3); }, entre = function (k) { return k * k * k; };
  var RYTHMES = {
    doux: adouci, regulier: function (k) { return k; }, vif: function (k) { return 1 - Math.pow(1 - k, 4); }, lance: function (k) { return Math.pow(k, 2.6); },
    ressort: function (k) { return k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.pow(2, -9 * k) * cos(k * 9.4); },
    rebond: function (k) { var a = 7.5625, b = 2.75; return k < 1 / b ? a * k * k : k < 2 / b ? a * (k -= 1.5 / b) * k + 0.75 : k < 2.5 / b ? a * (k -= 2.25 / b) * k + 0.9375 : a * (k -= 2.625 / b) * k + 0.984375; },
    saccade: function (k) { return k >= 1 ? 1 : doux(sol(k * 8) / 8); }
  };
  function hasard(g) { var s = (g * 7919 + 104729) >>> 0; return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function contexte(p, w, h, q) {     // ce qu'un passage reçoit. q : { x, y : où l'on a cliqué, en % de l'écran ; nom : le nom de la page qui arrive ; police : ses lettres }
    q = q || {};
    var G = { p: p, w: w, h: h, x: q.x == null ? 50 : borne(+q.x, 0, 100), y: q.y == null ? 50 : borne(+q.y, 0, 100), nom: p.x || q.nom || "", police: q.police || "sans-serif", r: hasard(+p.g || 0), s: p.s || "", am: p.a == null || p.a === "" ? 1 : borne(+p.a, 0, 300) / 100 };
    var c = (p.cs || []).concat(p.c && !(p.cs || [])[0] ? [p.c] : []);
    G.c = function (i, defaut) { return c[i] || defaut; };
    G.nb = function (defaut, a, b) { return borne(Math.round(+p.n || defaut), a, b); };
    G.couche = G.s === "b" || G.s === "h"; G.sens = G.s === "g" || G.s === "h" ? -1 : 1;
    /* Tout se dessine comme si la nouvelle page arrivait de droite, en % de l'écran ; ces trois-là le tournent vers le bon côté. */
    G.v = function (x, y) { return G.s === "g" ? [100 - x, y] : G.s === "b" ? [y, x] : G.s === "h" ? [y, 100 - x] : [x, y]; };
    G.px = function (x, y) { var q = G.v(x, y); return [q[0] * w / 100, q[1] * h / 100]; };
    G.va = function (v) { v = n2(v * G.sens); return G.couche ? "translate(0," + v + "%)" : "translate(" + v + "%,0)"; };
    G.L = G.couche ? h : w; G.H = G.couche ? w : h;      // la taille dans le sens de l'arrivée, et en travers
    return G;
  }
  var poly = function (l) { return "polygon(" + l.map(function (q) { return n2(q[0]) + "% " + n2(q[1]) + "%"; }).join(",") + ")"; };
  function polys(L) {                 // plusieurs formes en une seule découpe : on passe de l'une à l'autre par un fil sans épaisseur
    var r = [], O = [0, 0]; L.forEach(function (l) { r.push(O); l.forEach(function (q) { r.push(q); }); r.push(l[0]); }); r.push(O);
    return poly(r);
  }
  var tourne = function (G, l) { return l.map(function (q) { return G.v(q[0], q[1]); }); };
  var loin = function (G) { var X = max(G.x, 100 - G.x) * G.w / 100, Y = max(G.y, 100 - G.y) * G.h / 100; return Math.sqrt(X * X + Y * Y); };      // du clic au coin le plus loin, en px
  function forme(G, pts, R, a) {      // une forme (points autour de 0, rayon 1) posée sur le clic, de rayon R px, tournée de a
    var c = cos(a || 0), s = sin(a || 0);
    return pts.map(function (q) { var x = (q[0] * c - q[1] * s) * R, y = (q[0] * s + q[1] * c) * R; return [G.x + x / G.w * 100, G.y + y / G.h * 100]; });
  }
  function rebord(G, f, n) {          // la nouvelle page paraît derrière un bord qui avance : f(y, k), de 0 à 1, dit où il est, en %
    return function (k) { var l = [], i; for (i = 0; i <= n; i++) l.push(G.v(f(i / n, k), i * 100 / n)); return l.concat([G.v(180, 100), G.v(180, 0)]); };
  }
  function trace(x, l) { x.beginPath(); l.forEach(function (q, i) { i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.closePath(); }
  function grain(r, n) { var T = [], i; for (i = 0; i <= n; i++) T.push(r() * 2 - 1); return function (v) { v = borne(v, 0, 1) * n; var i = min(n - 1, sol(v)), f = v - i; f = f * f * (3 - 2 * f); return mele(T[i], T[i + 1], f); }; }      // un relief au hasard, lisse, entre -1 et 1
  var deux = function (f) { return { a: function (k) { return k < 0.5 ? f(1 - Math.pow(k * 2, 1.7), 0) : { o: 0 }; }, n: function (k) { return k < 0.5 ? { o: 0 } : f(1 - Math.pow(2 - k * 2, 1.7), 1); } }; };      // l'ancienne se referme, puis la nouvelle s'ouvre
  function couvre(d, a, b) { return { a: function () { return {}; }, n: function (k) { return { o: k < 0.5 ? 0 : 1 }; }, d: d, plein: [a || 0.44, b || 0.56] }; }      // tout se passe derrière un dessin qui cache l'écran entier en son milieu

/* ========== doux ========== */
/*[fondu]*/
  E.fondu = function () { return { n: function (k) { return { o: k }; } }; };
  E.fondu.d = 500;
/*[/fondu]*/
/*[couleur]*/
  E.couleur = function (G) { return { fond: G.c(0, "#000000"), a: function (k) { return { o: 1 - part(k, 0, 0.5) }; }, n: function (k) { return { o: part(k, 0.5, 1) }; } }; };
/*[/couleur]*/
/*[flou]*/
  E.flou = function (G) { var f = 24 * G.am * G.w / 1200; return { a: function (k) { return { f: "blur(" + n2(f * k) + "px)" }; }, n: function (k) { return { o: k, f: "blur(" + n2(f * (1 - k)) + "px)" }; } }; };
/*[/flou]*/
/*[zoom]*/
  E.zoom = function (G) { var z = 0.2 * G.am; return { a: function (k) { return { o: 1 - part(k, 0.25, 0.9), t: "scale(" + n2(1 + z * k) + ")" }; }, n: function (k) { return { o: part(k, 0, 0.7), t: "scale(" + (1 - z * 0.6 * (1 - k)).toFixed(4) + ")" }; }, dos: 1 }; };
/*[/zoom]*/
/*[recule]*/
  E.recule = function (G) { var z = 0.26 * G.am; return { fond: G.c(0, "#000000"), a: function (k) { return { o: 1 - k, t: "scale(" + (1 - z * k).toFixed(4) + ")" }; }, n: function (k) { return { o: part(k, 0.1, 0.8), t: "scale(" + (1 + z * (1 - k)).toFixed(4) + ")" }; } }; };
/*[/recule]*/
/*[balaye]*/
  E.balaye = function (G) {
    var l = 55 * G.am, a = { "": 270, g: 90, b: 0, h: 180 }[G.s];
    return { net: 1, n: function (k) { var v = k * (100 + l); return k >= 1 ? {} : { m: "linear-gradient(" + a + "deg,#000 " + n2(v - l) + "%,transparent " + n2(v) + "%)" }; } };
  };
/*[/balaye]*/
/*[flash]*/
  E.flash = function (G) { var f = 9 * G.am; return { a: function (k) { return { f: "brightness(" + n2(1 + f * Math.pow(part(k, 0, 0.5), 2)) + ") saturate(" + n2(1 - part(k, 0, 0.5) * 0.8) + ")" }; }, n: function (k) { var q = 1 - part(k, 0.42, 1); return { o: part(k, 0.36, 0.52), f: "brightness(" + n2(1 + f * q * q) + ") saturate(" + n2(1 - q * 0.8) + ")" }; } }; };
  E.flash.d = 700;
/*[/flash]*/
/*[noirblanc]*/
  E.noirblanc = function () { return { a: function (k) { return { f: "grayscale(" + n2(part(k, 0, 0.4)) + ")" }; }, n: function (k) { return { o: part(k, 0.3, 0.7), f: "grayscale(" + n2(1 - part(k, 0.6, 1)) + ")" }; } }; };
  E.noirblanc.d = 1000;
/*[/noirblanc]*/

/* ========== glissés ========== */
/*[glisse]*/
  E.glisse = function (G) { return { a: function (k) { return { t: G.va(-100 * k) }; }, n: function (k) { return { t: G.va(100 - 100 * k) }; } }; };
/*[/glisse]*/
/*[couvre]*/
  E.couvre = function (G) { return { fond: "#000000", a: function (k) { return { t: G.va(-20 * k * G.am), o: 1 - 0.5 * k }; }, n: function (k) { return { t: G.va(100 - 100 * k) }; } }; };
/*[/couvre]*/
/*[decouvre]*/
  E.decouvre = function (G) { return { dos: 1, a: function (k) { return { t: G.va(-100 * k) }; }, n: function (k) { return { t: G.va(20 * G.am * (1 - k)) }; } }; };
/*[/decouvre]*/
/*[cartes]*/
  E.cartes = function (G) {
    var z = 0.2 * G.am, f = function (q) { return { t: "", z: 1 - z * q }; };
    return { fond: G.c(0, "#1d1150"), net: 1,
      a: function (k) { var q = f(sorti(part(k, 0, 0.35))); return { t: G.va(-112 * doux(part(k, 0.25, 0.8))) + " scale(" + q.z.toFixed(4) + ")", c: "inset(0 round " + n2(28 * part(k, 0, 0.2)) + "px)" }; },
      n: function (k) { var q = f(1 - doux(part(k, 0.65, 1))); return { t: G.va(112 - 112 * doux(part(k, 0.25, 0.8))) + " scale(" + q.z.toFixed(4) + ")", c: "inset(0 round " + n2(28 * (1 - part(k, 0.8, 1))) + "px)" }; } };
  };
  E.cartes.r = "regulier";
  E.cartes.d = 1200;
/*[/cartes]*/
/*[chute]*/
  E.chute = function (G) {            // la page qui part se décroche d'un coin, se balance et tombe
    var s = G.s === "g" ? 1 : -1, w = G.w / 2;
    return { dos: 1, a: function (k) {
      var q = part(k, 0, 0.5), b = 17 * G.am * (1 - Math.pow(1 - q, 2) * cos(q * 7)), c = part(k, 0.45, 1); b += c * 16;
      return { t: "translate(" + n2(-s * w) + "px,-50%) translate(0," + n2(c * c * 190) + "%) rotate(" + n2(s * b) + "deg) translate(" + n2(s * w) + "px,50%)" };
    }, n: function (k) { return { t: "scale(" + mele(0.94, 1, doux(k)).toFixed(4) + ")" }; }, fond: "#000000" };
  };
  E.chute.r = "regulier";
  E.chute.d = 1100;
/*[/chute]*/
/*[trapeze]*/
  E.trapeze = function (G) {          // la nouvelle page arrive en se balançant, comme pendue à un trapèze
    var L = 1.15 * G.h, s = G.s === "g" ? 1 : -1;
    return { n: function (k) { var a = s * 105 * Math.exp(-3.6 * k) * (1 - k) * cos(k * 7.4 * (0.6 + 0.4 * G.am)); return { t: "translate(0," + n2(-L - G.h / 2) + "px) rotate(" + n2(a) + "deg) translate(0," + n2(L + G.h / 2) + "px)" }; }, a: function (k) { return { o: 1 - 0.6 * part(k, 0, 0.5), t: "scale(" + (1 - 0.08 * part(k, 0, 0.6)).toFixed(4) + ")" }; }, fond: "#000000" };
  };
  E.trapeze.r = "regulier";
  E.trapeze.d = 1400;
/*[/trapeze]*/

/* ========== volets ========== */
/*[volet]*/
  E.volet = function (G) { var b = rebord(G, function (y, k) { return 100 - 100 * k; }, 1); return { n: function (k) { return { c: poly(b(k)) }; } }; };
/*[/volet]*/
/*[biais]*/
  E.biais = function (G) { var b = 30 * G.am, r = rebord(G, function (y, k) { return mele(100, -b, k) + b * (1 - y); }, 1); return { n: function (k) { return { c: poly(r(k)) }; } }; };
/*[/biais]*/
/*[tordu]*/
  E.tordu = function (G) {            // un bord tordu, qui se tord autrement en avançant
    var T = [6, 19, 3, 15, 0, 22, 9, 17, 4], n = G.nb(8, 2, 40), i, B; if (G.p.g || n !== 8) for (T = [], i = 0; i <= n; i++) T.push((i % 2 ? 11 : 0) + G.r() * 11);
    T = T.map(function (v) { return v * G.am; }); B = T.slice().reverse(); var ep = 22 * G.am;
    var r = rebord(G, function (y, k) { var i = Math.round(y * n); return mele(100, -ep, k) + mele(T[i], B[i], sin(k * PI)); }, n);
    return { n: function (k) { return { c: poly(r(k)) }; } };
  };
  E.tordu.d = 900;
/*[/tordu]*/
/*[vague]*/
  E.vague = function (G) {
    var n = G.nb(3, 1, 12), A = 7 * G.am, r = rebord(G, function (y, k) { return mele(100, -2 * A, k) + A + A * sin(y * n * TAU + k * 9) * (0.6 + 0.4 * sin(y * 5 + k * 4)); }, 48);
    return { n: function (k) { return { c: poly(r(k)) }; } };
  };
/*[/vague]*/
/*[dents]*/
  E.dents = function (G) {
    var n = G.nb(9, 2, 40), A = 100 / n * G.am * 0.8 * G.H / G.L, r = rebord(G, function (y, k) { return mele(100, -A, k) + (Math.round(y * n * 2) % 2 ? A : 0); }, n * 2);
    return { n: function (k) { return { c: poly(r(k)) }; } };
  };
/*[/dents]*/
/*[dechire]*/
  E.dechire = function (G) {          // du papier déchiré : la fibre blanche dépasse du bord
    var n = 110, A = grain(G.r, 9), B = grain(G.r, 46), C = grain(G.r, 110), D = grain(G.r, 60), e = function (y) { return (A(y) * 4.5 + B(y) * 1.1 + C(y) * 0.5) * G.am; }, m = 7 * G.am + 3;
    var f = function (y, k) { return mele(100 + m, -m, k) + e(y); }, r = rebord(G, f, n);
    return { n: function (k) { return { c: poly(r(k)) }; }, d: function (x, k) {
      if (k <= 0 || k >= 1) return; var l = [], i, o = 1.5 * (0.5 + G.am / 2); for (i = 0; i <= n; i++) l.push(G.px(f(i / n, k) + 0.25, i * 100 / n));
      for (i = n; i >= 0; i--) l.push(G.px(f(i / n, k) - o * (0.75 + 0.55 * D(i / n) + 0.35 * C(1 - i / n)), i * 100 / n));
      x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = 22; x.shadowOffsetX = G.couche ? 0 : -G.sens * 8; x.shadowOffsetY = G.couche ? -G.sens * 8 : 3; x.fillStyle = G.c(0, "#ffffff"); trace(x, l); x.fill(); x.shadowColor = "transparent";
    } };
  };
  E.dechire.d = 1000;
/*[/dechire]*/
/*[milieu]*/
  E.milieu = function (G) {           // ça s'ouvre au milieu, d'un trait un peu de travers
    var b = 9 * G.am; return { n: function (k) { var v = (50 + b + 1) * k, l = function (y, s) { return 50 + (y - 50) / 50 * b * (1 - k * 0.3) * (k > 0 ? 1 : 0) + s * v; }; return { c: poly(tourne(G, [[l(0, -1), 0], [l(0, 1), 0], [l(100, 1), 100], [l(100, -1), 100]])) }; } };
  };
/*[/milieu]*/

/* ========== formes ========== */
/*[cercle]*/
  E.cercle = function (G) { var R = loin(G); return { n: function (k) { return { c: "circle(" + n2(R * k * 1.01) + "px at " + n2(G.x) + "% " + n2(G.y) + "%)" }; } }; };
/*[/cercle]*/
/*[losange]*/
  E.losange = function (G) { var R = loin(G) * 1.45, L = [[0, -1], [1, 0], [0, 1], [-1, 0]]; return { n: function (k) { return { c: poly(forme(G, L, R * k, 0.35 * G.am * (1 - k))) }; } }; };
/*[/losange]*/
/*[triangle]*/
  E.triangle = function (G) { var R = loin(G) * 2.05, L = [0, 1, 2].map(function (i) { return [sin(i * TAU / 3), -cos(i * TAU / 3)]; }); return { n: function (k) { return { c: poly(forme(G, L, R * k, 1.4 * G.am * (1 - k))) }; } }; };
/*[/triangle]*/
/*[etoile]*/
  E.etoile = function (G) {
    var n = G.nb(5, 3, 24), c = 0.46, L = [], i, R = loin(G) / (c * 0.86); for (i = 0; i < n * 2; i++) L.push([sin(i * PI / n) * (i % 2 ? c : 1), -cos(i * PI / n) * (i % 2 ? c : 1)]);
    return { n: function (k) { return { c: poly(forme(G, L, R * k, -1.1 * G.am * (1 - k))) }; } };
  };
/*[/etoile]*/
/*[tache]*/
  E.tache = function (G) {            // une tache qui s'étale, avec ses coulures
    var N = 120, A = [], i, j, R = loin(G) * 1.25, f = []; for (j = 0; j < 7; j++) f.push([2 + j * 1.5 + sol(G.r() * 3), G.r() * TAU, (0.5 + G.r()) / (1 + j * 0.8)]);
    for (i = 0; i < N; i++) { var v = 0; for (j = 0; j < 7; j++) v += sin(i / N * TAU * sol(f[j][0]) + f[j][1]) * f[j][2]; A.push(v * 0.2 * G.am); }
    return { n: function (k) { var l = []; for (var i = 0; i < N; i++) { var q = max(0, 1 + A[i] * (1 - k * 0.55) * 1.4); l.push([cos(i / N * TAU) * q, sin(i / N * TAU) * q]); } return { c: poly(forme(G, l, R * k * (1 + 0.35 * k), 0.5 * k)) }; } };
  };
/*[/tache]*/
/*[iris]*/
  E.iris = function (G) { var R = loin(G), r = deux(function (q, i) { return { c: "circle(" + n2((i ? 1.01 * Math.sqrt(G.w * G.w + G.h * G.h) / 2 : R * 1.01) * q) + "px at " + (i ? "50% 50%" : n2(G.x) + "% " + n2(G.y) + "%") + ")" }; }); r.fond = G.c(0, "#000000"); return r; };
  E.iris.r = "regulier";
  E.iris.d = 1100;
/*[/iris]*/
/*[paupiere]*/
  E.paupiere = function (G) {
    var b = 7 * G.am, r = deux(function (q) { var l = [], i, v = Math.pow(q, 1.2) * 150; for (i = 0; i <= 24; i++) l.push([i / 24 * 120 - 10, 50 + b * (1 - q) * (cos((i / 24 - 0.5) * PI) - 0.5) - v * (0.36 + 0.64 * sin(i / 24 * PI))]); for (i = 24; i >= 0; i--) l.push([i / 24 * 120 - 10, 50 + b * (1 - q) * (cos((i / 24 - 0.5) * PI) - 0.5) + v * 0.72 * (0.5 + 0.5 * sin(i / 24 * PI))]); return { c: poly(l) }; });
    r.fond = G.c(0, "#000000"); return r;
  };
  E.paupiere.r = "regulier";
  E.paupiere.d = 900;
/*[/paupiere]*/
/*[spirale]*/
  E.spirale = function (G) {
    var T = G.nb(5, 2, 14), N = T * 26, R = loin(G) * 1.08, pas = R / T;
    return { n: function (k) { var l = [], i, a, r, e = pas * 0.56 * k, t = (1 - k) * 2.6 * G.am; for (i = -16; i <= N + 26; i++) { a = i / 26 * TAU; r = max(0, pas * i / 26 + e); l.push([cos(a + t) * r / R, sin(a + t) * r / R]); } for (i = N + 26; i >= -16; i--) { a = i / 26 * TAU; r = max(0, pas * i / 26 - e); l.push([cos(a + t) * r / R, sin(a + t) * r / R]); } return { c: poly(forme(G, l, R)) }; } };
  };
  E.spirale.d = 1100;
/*[/spirale]*/
/*[helice]*/
  E.helice = function (G) {
    var n = G.nb(1, 1, 16), R = loin(G) * 1.1;
    return { n: function (k) { if (k >= 1) return {}; var L = [], i, j; for (i = 0; i < n; i++) { var l = [[0, 0]], a0 = -PI / 2 + i * TAU / n; for (j = 0; j <= 12; j++) { var a = a0 + G.sens * TAU / n * k * j / 12; l.push([cos(a) * 1.05, sin(a) * 1.05]); } L.push(forme(G, l, R)); } return { c: polys(L) }; } };
  };
/*[/helice]*/

/* ========== morceaux ========== */
/*[damier]*/
  E.damier = function (G) {
    var n = G.nb(8, 2, 20), w = 100 / n, m = max(2, Math.round(n * G.H / G.L)), h = 100 / m, et = 0.55;
    return { n: function (k) { var L = [], i, j; for (i = 0; i < n; i++) for (j = 0; j < m; j++) { var q = part(k, (1 - i / max(1, n - 1)) * et * 0.55 + (i + j) % 2 * et * 0.45, 1 - et + (1 - i / max(1, n - 1)) * et * 0.55 + (i + j) % 2 * et * 0.45), x = (i + 1) * w, y = j * h - 0.1, z = x + (q > 0 ? 0.1 : 0); q = adouci(q) * 1.03; L.push(tourne(G, [[z, y], [z, y + h + 0.2], [x - w * q, y + h + 0.2], [x - w * q, y]])); } return { c: polys(L) }; } };
  };
  E.damier.r = "regulier";
  E.damier.d = 1000;
/*[/damier]*/
/*[mosaique]*/
  E.mosaique = function (G) {
    var n = G.nb(11, 3, 22), w = 100 / n, m = max(2, Math.round(n * G.h / G.w)), h = 100 / m, T = [], i; for (i = 0; i < n * m; i++) T.push(G.r() * 0.72);
    return { n: function (k) { return { c: polys(T.map(function (t, i) { var q = sorti(part(k, t, t + 0.28)) * 0.515, x = (i % n + 0.5) * w, y = (sol(i / n) + 0.5) * h; return [[x - w * q, y - h * q], [x + w * q, y - h * q], [x + w * q, y + h * q], [x - w * q, y + h * q]]; })) }; } };
  };
  E.mosaique.r = "regulier";
  E.mosaique.d = 1000;
/*[/mosaique]*/
/*[stores]*/
  E.stores = function (G) {
    var n = G.nb(9, 2, 40), w = 100 / n;
    return { n: function (k) { var L = [], i; for (i = 0; i < n; i++) { var q = part(k, (1 - (i + 1) / n) * 0.35, 0.65 + (1 - (i + 1) / n) * 0.35), x = (i + 1) * w, z = x + (q > 0 ? 0.1 : 0); q = adouci(q) * 1.02; L.push(tourne(G, [[z, 0], [z, 100], [x - w * q, 100], [x - w * q, 0]])); } return { c: polys(L) }; } };
  };
  E.stores.r = "regulier";
  E.stores.d = 900;
/*[/stores]*/
/*[lames]*/
  E.lames = function (G) {            // des bandes tordues, qui s'élargissent l'une après l'autre
    var n = G.nb(7, 2, 24), w = 100 / n, M = 10, B = [], i, j; for (i = 0; i <= n; i++) { B.push([]); for (j = 0; j <= M; j++) B[i].push(i === 0 ? -1 : i === n ? 101 : i * w + (G.r() * 2 - 1) * w * 0.42 * G.am); }
    return { n: function (k) { var L = [], i, j; for (i = 0; i < n; i++) { var t = (1 - i / max(1, n - 1)) * 0.45, q = adouci(part(k, t, t + 0.55)) * 1.03, l = []; for (j = 0; j <= M; j++) l.push(G.v(B[i + 1][j] + (q > 0 ? 0.1 : 0), j * 100 / M)); for (j = M; j >= 0; j--) l.push(G.v(mele(B[i + 1][j], B[i][j], q), j * 100 / M)); L.push(l); } return { c: polys(L) }; } };
  };
  E.lames.r = "regulier";
  E.lames.d = 1000;
/*[/lames]*/
/*[eclats]*/
  E.eclats = function (G) {           // des éclats de papier, tous différents, qui s'emboîtent
    var n = G.nb(7, 2, 14), m = max(2, Math.round(n * G.h / G.w)), S = [], T = [], i, j, at = function (i, j) { return S[j * (n + 1) + i]; };
    for (j = 0; j <= m; j++) for (i = 0; i <= n; i++) S.push([(i + (i > 0 && i < n ? (G.r() - 0.5) * 0.75 * G.am : 0)) * 100 / n, (j + (j > 0 && j < m ? (G.r() - 0.5) * 0.75 * G.am : 0)) * 100 / m]);
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); (G.r() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]).forEach(function (l) { var x = (l[0][0] + l[1][0] + l[2][0]) / 3, y = (l[0][1] + l[1][1] + l[2][1]) / 3, z = G.s === "g" ? x : G.s === "b" ? 100 - y : G.s === "h" ? y : 100 - x; T.push({ l: l, x: x, y: y, t: z / 100 * 0.5 + G.r() * 0.18, r: (G.r() - 0.5) * 2.4 }); }); }
    return { n: function (k) { return { c: polys(T.map(function (o) { var q = doux(part(k, o.t, o.t + 0.32)) * 1.05, a = o.r * (1 - min(1, q)), c = cos(a) * q, s = sin(a) * q, f = G.w / G.h; return o.l.map(function (p) { var x = (p[0] - o.x) * f, y = p[1] - o.y; return [o.x + (x * c - y * s) / f, o.y + x * s + y * c]; }); })) }; } };
  };
  E.eclats.r = "regulier";
  E.eclats.d = 1100;
/*[/eclats]*/
/*[points]*/
  E.points = function (G) {
    var n = G.nb(12, 4, 20), w = G.L / n, m = Math.ceil(G.H / (w * 0.87)) + 1, T = [], i, j, C = []; for (i = 0; i < 10; i++) C.push([cos(i * TAU / 10), sin(i * TAU / 10)]);
    for (j = 0; j < m; j++) for (i = 0; i <= n; i++) T.push([(i + (j % 2 ? 0.5 : 0)) * w / G.L * 100, j * w * 0.87 / G.H * 100]);
    return { n: function (k) { return { c: polys(T.map(function (o) { var t = (1 - o[0] / 105) * 0.6, r = w * 0.66 * adouci(part(k, t, t + 0.4)); return C.map(function (c) { return G.v(o[0] + c[0] * r / G.L * 100, o[1] + c[1] * r / G.H * 100); }); })) }; } };
  };
  E.points.r = "regulier";
  E.points.d = 1000;
/*[/points]*/
/*[feutre]*/
  E.feutre = function (G) {           // la nouvelle page se colorie au feutre, d'un seul trait en zigzag
    var n = G.nb(7, 3, 20), S = [], i, j, M = 7, h = 100 / n, e = h * 1.1, v = 3.5; for (i = 0; i <= n; i++) { var l = [], b = i % 2; for (j = 0; j <= M; j++) l.push([b ? 110 - 120 * j / M : -10 + 120 * j / M, (i - 0.5 + j / M) * h + (G.r() - 0.5) * h * 0.5 * G.am]); S.push(l); }
    return { n: function (k) { if (k >= 1) return {}; var L = [], i, j, q = k * (n + 1); for (i = 0; i <= n; i++) { var f = borne(q - i, 0, 1) * M, s = i % 2 ? -1 : 1; for (j = 0; j < M; j++) { var u = borne(f - j, 0, 1), a = S[i][j], b = S[i][j + 1], x = mele(a[0], b[0], u), y = mele(a[1], b[1], u), p = u > 0 ? e : 0, w = u > 0 ? v : 0, l = [[a[0] + w, a[1] - p], [x + w, y - p], [x + w * 1.3 * s, y], [x - w, y + p], [a[0] - w, a[1] + p]]; L.push(s < 0 ? l.reverse() : l); } } return { c: polys(L) }; } };
  };
  E.feutre.r = "regulier";
  E.feutre.d = 1200;
/*[/feutre]*/

/* ========== dans l'espace ========== */
/*[tournee]*/
  E.tournee = function (G) {          // la page se tourne comme celle d'un livre
    var ax = G.couche ? "X" : "Y", u = G.couche ? "Y" : "X", s = G.sens, P = G.L * 1.9; return { dos: 1, fond: "#000000",
      a: function (k) { var a = 112 * k; return { t: "perspective(" + n2(P) + "px) translate" + u + "(" + (-50 * s) + "%) rotate" + ax + "(" + n2((G.couche ? 1 : -1) * s * a) + "deg) translate" + u + "(" + 50 * s + "%)", f: "brightness(" + n2(1 - 0.45 * sin(min(1, k) * PI / 2)) + ")", o: a > 90 ? 0 : 1 }; }, n: function (k) { return { f: "brightness(" + n2(0.45 + 0.55 * part(k, 0, 0.9)) + ")" }; } };
  };
  E.tournee.d = 1000;
/*[/tournee]*/
/*[porte]*/
  E.porte = function (G) {            // elle s'ouvre comme une porte, et la nouvelle s'avance
    var s = G.sens, ax = G.couche ? "X" : "Y", u = G.couche ? "Y" : "X", P = G.L * 1.2; return { dos: 1, fond: G.c(0, "#000000"),
      a: function (k) { var q = part(k, 0, 0.85), a = 96 * doux(q); return { t: "perspective(" + n2(P) + "px) translate" + u + "(" + (-50 * s) + "%) rotate" + ax + "(" + n2((G.couche ? -1 : 1) * s * a) + "deg) translate" + u + "(" + 50 * s + "%)", f: "brightness(" + n2(1 - 0.5 * q) + ")", o: a > 89 ? 0 : 1 }; }, n: function (k) { return { t: "scale(" + mele(1 - 0.35 * G.am, 1, doux(k)).toFixed(4) + ")", o: part(k, 0, 0.5) }; } };
  };
  E.porte.r = "regulier";
  E.porte.d = 1100;
/*[/porte]*/
/*[cube]*/
  E.cube = function (G) {
    var ax = G.couche ? "X" : "Y", s = G.couche ? -G.sens : G.sens, R = G.L / 2, P = G.L * 1.7, f = function (a, k) { return { t: "perspective(" + n2(P) + "px) translateZ(" + n2(-R - G.L * 0.32 * G.am * sin(k * PI)) + "px) rotate" + ax + "(" + n2(a) + "deg) translateZ(" + n2(R) + "px)", f: "brightness(" + n2(1 - 0.55 * min(1, abs(a) / 90)) + ")", o: abs(a) > 89.9 ? 0 : 1 }; };
    return { fond: G.c(0, "#000000"), a: function (k) { return f(-90 * s * k, k); }, n: function (k) { return f(90 * s * (1 - k), k); } };
  };
  E.cube.d = 1000;
/*[/cube]*/
/*[bascule]*/
  E.bascule = function (G) {          // une carte qu'on retourne
    var ax = G.couche ? "X" : "Y", s = G.couche ? -G.sens : G.sens, P = G.L * 1.6, f = function (a, k) { return { t: "perspective(" + n2(P) + "px) translateZ(" + n2(-G.L * 0.28 * G.am * sin(k * PI)) + "px) rotate" + ax + "(" + n2(a) + "deg)", f: "brightness(" + n2(1 - 0.5 * abs(a) / 90) + ")", o: abs(a) > 89.5 ? 0 : 1 }; };
    return { fond: G.c(0, "#000000"), a: function (k) { return f(-90 * s * part(k, 0, 0.5), k); }, n: function (k) { return f(90 * s * (1 - part(k, 0.5, 1)), k); } };
  };
  E.bascule.d = 1000;
/*[/bascule]*/
/*[pli]*/
  E.pli = function (G) {              // la page se plie en diagonale, comme une feuille, et découvre l'autre
    var cx = G.s === "g" ? 0 : G.w, cy = G.s === "h" ? 0 : G.h, D = [[0, 0], [G.w, 0], [G.w, G.h], [0, G.h]], t = (G.s === "b" || G.s === "h" ? 1.02 : 0.62) + (G.p.g ? (G.r() - 0.5) * 0.5 : 0), ux = cos(t) * (cx ? -1 : 1), uy = sin(t) * (cy ? -1 : 1), pr = function (q) { return (q[0] - cx) * ux + (q[1] - cy) * uy; }, M = max.apply(null, D.map(pr));
    var coupe = function (m, dessus) { var r = [], i; for (i = 0; i < 4; i++) { var a = D[i], b = D[(i + 1) % 4], A = pr(a) - m, B = pr(b) - m; if (dessus ? A >= 0 : A <= 0) r.push(a); if (A * B < 0) { var q = A / (A - B); r.push([mele(a[0], b[0], q), mele(a[1], b[1], q)]); } } return r; };
    return { dos: 1, a: function (k) { var l = coupe(M * 1.001 * k, true).map(function (q) { return [q[0] / G.w * 100, q[1] / G.h * 100]; }); if (!l.length) return { o: 0 }; while (l.length < 6) l.push(l[l.length - 1]); return { c: poly(l) }; }, d: function (x, k) {
      if (k <= 0 || k >= 1) return; var m = M * k, l = coupe(m, false).map(function (q) { var e = 2 * (m - pr(q)); return [q[0] + ux * e, q[1] + uy * e]; }); if (l.length < 3) return;
      var ox = cx + ux * m, oy = cy + uy * m, e = M * 0.32, g = x.createLinearGradient(ox, oy, ox + ux * e, oy + uy * e), c = G.c(0, "#ffffff");
      x.shadowColor = "rgba(0,0,0,.5)"; x.shadowBlur = 46; x.fillStyle = c; trace(x, l); x.fill(); x.shadowColor = "transparent";
      g.addColorStop(0, "rgba(0,0,0,.34)"); g.addColorStop(0.07, "rgba(0,0,0,.1)"); g.addColorStop(0.16, "rgba(255,255,255,.5)"); g.addColorStop(0.5, "rgba(0,0,0,.05)"); g.addColorStop(1, "rgba(0,0,0,.2)"); x.fillStyle = g; x.fill();
    } };
  };
  E.pli.d = 1100;
/*[/pli]*/

/* ========== rideaux ========== */
/*[rideau]*/
  E.rideau = function (G) {           // le rideau se ferme, puis se rouvre sur la nouvelle page
    var c = G.c(0, "#b0122b"), o = G.c(1, "#ffd23f"), n = G.nb(7, 3, 16), F = []; for (var i = 0; i < n; i++) F.push(0.75 + G.r() * 0.5);
    var T = F.reduce(function (a, b) { return a + b; }, 0), demi = function (x, L, k, s) {      // un pan : ses plis se serrent quand il s'ouvre
      var X = 0, i, b = G.h * 0.02 * G.am, W = L / T, t = sin(k * 11) * b;
      for (i = 0; i < n; i++) {
        var w = F[i] * W, a = s > 0 ? X : G.w - X - w, e = a + w, y = G.h + 2, g = x.createLinearGradient(a, 0, e, 0); g.addColorStop(0, "rgba(0,0,0,.55)"); g.addColorStop(0.3, "rgba(255,255,255,.16)"); g.addColorStop(0.52, "rgba(0,0,0,.02)"); g.addColorStop(1, "rgba(0,0,0,.6)");
        x.beginPath(); x.moveTo(a - 0.6, -2); x.lineTo(e + 0.6, -2); x.lineTo(e + 0.6 + t, y); x.lineTo(a - 0.6 + t, y); x.closePath(); x.fillStyle = c; x.fill(); x.fillStyle = g; x.fill();
        X += w;
      }
      x.fillStyle = o; var f = G.h * 0.018, z = s > 0 ? 0 : G.w - L; x.fillRect(z + min(0, t), G.h - f * 2.6, L + abs(t), f * 0.7); x.globalAlpha = 0.85; for (i = 0; i < L / (f * 0.5); i++) x.fillRect(z + t * 0.9 + i * f * 0.5, G.h - f * 1.9, f * 0.3, f * 1.9); x.globalAlpha = 1;
    };
    return couvre(function (x, k) { var q = k < 0.5 ? doux(part(k, 0, 0.44)) : 1 - doux(part(k, 0.56, 1)); if (q <= 0) return; var L = (G.w / 2 + 3) * q; demi(x, L, k, 1); demi(x, L, k, -1); });
  };
  E.rideau.r = "regulier";
  E.rideau.d = 1800;
/*[/rideau]*/
/*[bandes]*/
  E.bandes = function (G) {           // des bandes de couleur, tordues, traversent l'écran l'une après l'autre
    var n = G.nb(6, 2, 20), C = [G.c(0, "#9781ff"), G.c(1, "#1d1150"), G.c(2, "#ffd23f")], T = [], B = [], i, j, M = 6;
    for (i = 0; i < n; i++) T.push([G.r() * 0.14 + (i % 2 ? 0.07 : 0), [0, 1, 2, 3].map(function () { return (G.r() - 0.5) * 16 * G.am; }), sol(G.r() * 3)]); for (i = 0; i <= n; i++) { B.push([]); for (j = 0; j <= M; j++) B[i].push(i === 0 ? -2 : i === n ? 102 : (i + (G.r() - 0.5) * 0.5 * G.am) * 100 / n); }
    var bord = function (i, x, e) { var u = borne((x + 10) / 120, 0, 1) * M, j = min(M - 1, sol(u)); return [x, mele(B[i][j], B[i][j + 1], u - j) + e]; };      // le bord commun à deux bandes
    return couvre(function (x, k) { for (var i = 0; i < n; i++) {
      var t = T[i][0], a = mele(112, -12, doux(part(k, t, t + 0.24))), b = mele(112, -12, doux(part(k, 0.56 + t, 0.8 + t))), l = [], j, e = T[i][1]; if (k >= 1 || a >= 111.9 || b <= -11.9) continue;
      for (j = 0; j <= 20; j++) l.push(bord(i, mele(a + e[0], b + e[2], j / 20), 0)); for (j = 20; j >= 0; j--) l.push(bord(i + 1, mele(a + e[1], b + e[3], j / 20), 0.4));
      x.fillStyle = C[(i + T[i][2]) % 3 === (i ? (i - 1 + T[i - 1][2]) % 3 : -1) ? (i + T[i][2] + 1) % 3 : (i + T[i][2]) % 3]; trace(x, l.map(function (q) { return G.px(q[0], q[1]); })); x.fill();
    } });
  };
  E.bandes.r = "regulier";
  E.bandes.d = 1400;
/*[/bandes]*/
/*[encre]*/
  E.encre = function (G) {            // des taches d'encre noient la page, puis s'ouvrent sur l'autre
    var N = G.nb(12, 4, 40), T = [], i, j, R = Math.sqrt(G.w * G.w + G.h * G.h), c = G.c(0, "#0c0714");
    for (i = 0; i < N; i++) { var l = [], f = [3 + sol(G.r() * 3), 5 + sol(G.r() * 4), 9 + sol(G.r() * 5)], h = [G.r() * TAU, G.r() * TAU, G.r() * TAU]; for (j = 0; j < 72; j++) { var a = j / 72 * TAU; l.push(1 + (sin(a * f[0] + h[0]) * 0.13 + sin(a * f[1] + h[1]) * 0.09 + sin(a * f[2] + h[2]) * 0.045) * G.am); } T.push({ x: i ? G.r() * G.w : G.x * G.w / 100, y: i ? G.r() * G.h : G.y * G.h / 100, t: i ? 0.03 + G.r() * 0.22 : 0, l: l, g: [0, 1, 2, 3, 4].map(function () { return [G.r() * TAU, 1.15 + G.r() * 0.5, 0.03 + G.r() * 0.07]; }) }); }
    var taches = function (x, k) { T.forEach(function (o) { var q = part(k, o.t, 1), r = R * (0.06 * sorti(part(q, 0, 0.2)) + 0.52 * Math.pow(q, 2.1)); if (q <= 0) return; x.beginPath(); for (var j = 0; j <= 72; j++) { var a = j / 72 * TAU, e = r * o.l[j % 72]; x.lineTo(o.x + cos(a) * e, o.y + sin(a) * e); } o.g.forEach(function (g) { var d = r * g[1], X = o.x + cos(g[0]) * d, Y = o.y + sin(g[0]) * d, z = R * g[2] * 0.3 * sorti(part(q, 0, 0.3)); x.moveTo(X + z, Y); x.arc(X, Y, z, 0, TAU); }); x.fill(); }); };
    return couvre(function (x, k) { if (k <= 0 || k >= 1) return; x.fillStyle = c; if (k < 0.5) { taches(x, k / 0.46); if (k > 0.44) x.fillRect(0, 0, G.w, G.h); return; } x.fillRect(0, 0, G.w, G.h); x.globalCompositeOperation = "destination-out"; if (k > 0.54) taches(x, (k - 0.54) / 0.46); x.globalCompositeOperation = "source-over"; }, 0.45, 0.55);
  };
  E.encre.r = "regulier";
  E.encre.d = 1800;
/*[/encre]*/
/*[gribouille]*/
  E.gribouille = function (G) {       // un gribouillis recouvre la page, puis se défait
    var n = G.nb(13, 5, 30), P = [], i, j, lg = G.h / n * 2.3, c = G.c(0, "#9781ff"), N = [0], t = 0, M = 8; for (i = 0; i <= n; i++) { var y = (i + 0.2) * G.h / n, b = i % 2, a = [b ? G.w * 1.05 : -G.w * 0.05, y + (G.r() - 0.5) * lg * 0.5], z = [b ? -G.w * 0.05 : G.w * 1.05, y + G.h / n + (G.r() - 0.5) * lg * 0.5 + G.h / n * 0.4 * G.am]; for (j = 0; j < M; j++) P.push([mele(a[0], z[0], j / M), mele(a[1], z[1], j / M) + sin(j / M * PI) * (G.r() - 0.5) * lg * 0.9 * G.am]); }
    for (i = 1; i < P.length; i++) { var X = P[i][0] - P[i - 1][0], Y = P[i][1] - P[i - 1][1]; t += Math.sqrt(X * X + Y * Y); N.push(t); }
    var trait = function (x, q) { var f = q * t, i; x.beginPath(); x.moveTo(P[0][0], P[0][1]); for (i = 1; i < P.length && N[i - 1] < f; i++) { var u = min(1, (f - N[i - 1]) / (N[i] - N[i - 1])); x.lineTo(mele(P[i - 1][0], P[i][0], u), mele(P[i - 1][1], P[i][1], u)); } x.stroke(); };
    return couvre(function (x, k) { if (k <= 0 || k >= 1) return; x.lineWidth = lg; x.lineCap = x.lineJoin = "round"; x.strokeStyle = x.fillStyle = c; if (k < 0.5) { trait(x, part(k, 0, 0.46)); if (k > 0.45) x.fillRect(0, 0, G.w, G.h); return; } x.fillRect(0, 0, G.w, G.h); x.globalCompositeOperation = "destination-out"; if (k > 0.54) trait(x, part(k, 0.54, 1)); x.globalCompositeOperation = "source-over"; }, 0.45, 0.55);
  };
  E.gribouille.r = "regulier";
  E.gribouille.d = 1700;
/*[/gribouille]*/
/*[pliage]*/
  E.pliage = function (G) {           // des triangles de papier se rabattent en vague, puis se relèvent
    var n = G.nb(7, 3, 16), w = G.w / n, m = Math.ceil(G.h / w), h = G.h / m, C = [G.c(0, "#9781ff"), G.c(1, "#7a5cf0"), G.c(2, "#ffffff")], T = [], i, j;
    for (j = 0; j < m; j++) for (i = 0; i < n; i++) { var x0 = i * w, y0 = j * h, a = [x0, y0], b = [x0 + w, y0], c = [x0 + w, y0 + h], d = [x0, y0 + h]; ((i + j) % 2 ? [[a, c, b], [a, c, d]] : [[b, d, a], [b, d, c]]).forEach(function (l, q) { var X = (l[0][0] + l[1][0] + l[2][0]) / 3 / G.w, Y = (l[0][1] + l[1][1] + l[2][1]) / 3 / G.h, z = { "": 1 - X, g: X, b: 1 - Y, h: Y }[G.s]; T.push({ l: l, t: (z * 0.8 + ({ "": Y, g: Y, b: X, h: X }[G.s]) * 0.2) * 0.26 + G.r() * 0.03, c: G.r() < 0.16 ? 2 : (q + i) % 2 }); }); }
    return couvre(function (x, k) { T.forEach(function (o) {
      var q = k < 0.5 ? part(k, o.t, o.t + 0.15) : 1 - part(k, 0.56 + o.t, 0.71 + o.t); if (q <= 0) return; var a = o.l[0], b = o.l[1], p = o.l[2], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, e = -cos(q * PI), X = mx + (p[0] - mx) * e, Y = my + (p[1] - my) * e;      // le triangle tourne autour de son grand côté
      x.fillStyle = x.strokeStyle = C[o.c]; x.lineWidth = 1.2; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(X, Y); x.closePath(); x.fill(); x.stroke(); var s = abs(sin(q * PI)); x.fillStyle = e < 0 ? "rgba(0,0,0," + n2(0.25 + 0.3 * s) + ")" : "rgba(0,0,0," + n2(0.42 * s) + ")"; x.fill();
    }); if (k > 0.45 && k < 0.55) { x.globalCompositeOperation = "destination-over"; x.fillStyle = C[1]; x.fillRect(0, 0, G.w, G.h); x.globalCompositeOperation = "source-over"; } }, 0.45, 0.55);
  };
  E.pliage.r = "regulier";
  E.pliage.d = 1600;
/*[/pliage]*/
/*[confettis]*/
  E.confettis = function (G) {
    var N = G.nb(320, 60, 900), C = [G.c(0, "#9781ff"), G.c(1, "#ffd23f"), G.c(2, "#ff5a5f"), "#ffffff"], T = [], i, e = Math.sqrt(G.w * G.h) * 0.045 * (0.5 + G.am / 2); for (i = 0; i < N; i++) T.push({ x: G.r() * 1.1 - 0.05, t: G.r() * 0.42, v: 0.5 + G.r() * 0.16, a: G.r() * TAU, w: (G.r() - 0.5) * 16, r: G.r() * 7, l: e * (0.6 + G.r() * 0.9), c: sol(G.r() * 3.6), o: (G.r() - 0.5) * 0.12 });
    return { n: function (k) { return { o: part(k, 0.42, 0.6) }; }, d: function (x, k) { T.forEach(function (o) { var q = part(k, o.t, o.t + o.v); if (q <= 0 || q >= 1) return; var y = (q * 1.3 - 0.15) * G.h, X = (o.x + sin(q * 7 + o.r) * o.o) * G.w, f = cos(o.r + q * 22); x.save(); x.translate(X, y); x.rotate(o.a + o.w * q * 0.6); x.scale(1, max(0.08, abs(f))); x.fillStyle = C[o.c]; x.fillRect(-o.l / 2, -o.l * 0.34, o.l, o.l * 0.68); if (f < 0) { x.fillStyle = "rgba(0,0,0,.22)"; x.fillRect(-o.l / 2, -o.l * 0.34, o.l, o.l * 0.68); } x.restore(); }); } };
  };
  E.confettis.r = "regulier";
  E.confettis.d = 2000;
/*[/confettis]*/
/*[nom]*/
  E.nom = function (G) {              // un pan de couleur passe, avec le nom de la page qui arrive
    var c = G.c(0, "#1d1150"), t = G.c(1, "#9781ff"), n = 8, A = [], B = [], i, L = Array.from(G.nom || "…"), J = L.map(function () { return [(G.r() - 0.5), (G.r() - 0.5)]; }); for (i = 0; i <= n; i++) { A.push((i % 2 ? 9 : 0) + G.r() * 8); B.push((i % 2 ? 9 : 0) + G.r() * 8); }
    return couvre(function (x, k) {
      if (k <= 0 || k >= 1) return; var a = mele(101, -20, doux(part(k, 0, 0.34))), b = mele(101, -20, doux(part(k, 0.66, 1))), l = [], i; for (i = 0; i <= n; i++) l.push(G.px(a + A[i] * G.am, i * 100 / n)); for (i = n; i >= 0; i--) l.push(G.px(b + B[i] * G.am + (k < 0.66 ? 40 : 0), i * 100 / n));
      x.save(); trace(x, l); x.fillStyle = c; x.fill(); x.clip(); x.fillStyle = t; x.textBaseline = "middle"; var z = 100; x.font = z + "px " + G.police; var w = L.map(function (c) { return x.measureText(c).width; }), W = w.reduce(function (a, b) { return a + b; }, 0) || 1; z = min(G.h * 0.3, 100 * G.w * 0.82 / W); x.font = n2(z) + "px " + G.police; W *= z / 100;
      var X = (G.w - W) / 2; L.forEach(function (c, i) { var q = doux(part(k, 0.16 + i / L.length * 0.14, 0.34 + i / L.length * 0.14)); x.save(); x.translate(X + w[i] * z / 200, G.h / 2 + (1 - q) * G.h * 0.3 + J[i][1] * z * 0.1 * G.am); x.rotate((J[i][0] * 0.16 * G.am + (1 - q) * J[i][1])); x.globalAlpha = q; x.fillText(c, -w[i] * z / 200, 0); x.restore(); X += w[i] * z / 100; }); x.restore();
    }, 0.4, 0.6);
  };
  E.nom.r = "regulier";
  E.nom.d = 2000;
/*[/nom]*/
/*[projecteur]*/
  E.projecteur = function (G) {       // le noir se fait, sauf sous un projecteur qui cherche, puis s'ouvre
    var c = G.c(0, "#000000"), R = loin(G), r0 = min(G.w, G.h) * 0.17 * (0.4 + 0.6 * G.am), a = [G.x / 100 * G.w, G.y / 100 * G.h], b = [G.w * 0.5, G.h * 0.45], e = (G.r() - 0.5) * 0.6;
    return { a: function () { return {}; }, n: function (k) { return { o: part(k, 0.46, 0.54) }; }, d: function (x, k) {
      if (k <= 0 || k >= 1) return; var q = doux(part(k, 0.3, 0.72)), X = mele(a[0], b[0], q) + sin(q * PI) * G.w * 0.24, Y = mele(a[1], b[1], q) - sin(q * TAU) * G.h * (0.2 + e), f = k < 0.5 ? 1 - sorti(part(k, 0, 0.32)) : entre(part(k, 0.68, 1)), r = r0 + (R * 1.3 - r0) * f, g = x.createRadialGradient(X, Y, r * 0.86, X, Y, r);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.globalAlpha = part(k, 0, 0.14) * (1 - part(k, 0.9, 1)); x.fillStyle = c; x.fillRect(0, 0, G.w, G.h); x.globalAlpha = 1; x.globalCompositeOperation = "destination-out"; x.fillStyle = g; x.fillRect(0, 0, G.w, G.h); x.globalCompositeOperation = "source-over";
    } };
  };
  E.projecteur.r = "regulier";
  E.projecteur.d = 1900;
/*[/projecteur]*/

/* ========== accidents ========== */
/*[glitch]*/
  E.glitch = function (G) {           // l'image se déchire par tranches, comme un signal perdu
    var n = G.nb(16, 4, 40), S = [], i, J = 13, C = [G.c(0, "#00e5ff"), G.c(1, "#ff2e88"), "#ffffff"], R = []; for (i = 0; i < n; i++) S.push(0.14 + G.r() * 0.72); for (i = 0; i < J * 24; i++) R.push(G.r());
    var z = [0], t = 0; for (i = 0; i < n; i++) { t += 0.35 + G.r(); z.push(t); } z = z.map(function (v) { return v / t * 100; });
    var f = function (k, j, q) { var a = sin(k * PI) * G.am, u = function (i) { return R[(j * 24 + i + q * 11) % R.length]; }; return a < 0.02 ? {} : { t: "translate(" + n2((u(0) - 0.5) * 9 * a) + "%," + (u(1) > 0.8 ? n2((u(2) - 0.5) * 8 * a) : 0) + "%)" + (u(3) > 0.75 ? " skewX(" + n2((u(4) - 0.5) * 14 * a) + "deg)" : ""), f: u(5) > 0.55 ? "hue-rotate(" + Math.round(u(6) * 300 * a) + "deg) saturate(" + n2(1 + 2.5 * a) + ")" : u(7) > 0.88 ? "invert(1)" : "" }; };
    return { pas: J, net: 1, a: function (k) { return f(k, sol(k * J), 0); }, n: function (k) { if (k >= 1) return {}; var r = f(k, sol(k * J), 1); r.c = polys(S.map(function (s, i) { var v = s < k ? 1 : 0; return [[-20, z[i]], [v * 140 - 20, z[i]], [v * 140 - 20, z[i + 1] + 0.1], [-20, z[i + 1] + 0.1]]; })); return r; },
      d: function (x, k) { if (k <= 0 || k >= 1) return; var j = sol(k * J), i, a = sin(k * PI) * G.am; x.globalCompositeOperation = "lighter"; for (i = 0; i < 9; i++) { var u = function (q) { return R[(j * 24 + i * 5 + q * 3) % R.length]; }; if (u(0) > a) continue; x.globalAlpha = 0.35 + 0.5 * u(1); x.fillStyle = C[i % 3]; x.fillRect((u(2) - 0.2) * G.w, u(3) * G.h, u(4) * G.w * 0.6, (0.004 + u(5) * u(5) * 0.05) * G.h); } } };
  };
  E.glitch.r = "regulier";
  E.glitch.d = 700;
/*[/glitch]*/
/*[tele]*/
  E.tele = function (G) {             // l'écran s'éteint comme une vieille télé, puis se rallume
    var f = function (q) { var y = doux(part(q, 0, 0.62)), x = sorti(part(q, 0.55, 1)); return { t: "scale(" + n2(mele(1, 0.0, x)) + "," + mele(1, 0.006, y).toFixed(4) + ")", f: "brightness(" + n2(1 + 5 * y) + ")" }; };
    return { fond: G.c(0, "#000000"), a: function (k) { return k < 0.5 ? f(part(k, 0, 0.5)) : { o: 0 }; }, n: function (k) { return k < 0.5 ? { o: 0 } : f(1 - part(k, 0.52, 1)); } };
  };
  E.tele.r = "regulier";
  E.tele.d = 1000;
/*[/tele]*/
/*[pellicule]*/
  E.pellicule = function (G) {        // la pellicule saute dans le projecteur
    var Y = [[0, 0], [0.1, 0], [0.14, 0.13], [0.2, -0.04], [0.3, 0.02], [0.36, 0.55], [0.46, 0.36], [0.54, 1.18], [0.62, 0.9], [0.7, 1.07], [0.78, 0.97], [0.86, 1.02], [1, 1]], T = [], i; for (i = 0; i < 60; i++) T.push(G.r());
    var y = function (k) { for (var i = 1; i < Y.length; i++) if (k <= Y[i][0]) { var q = part(k, Y[i - 1][0], Y[i][0]); return mele(Y[i - 1][1], Y[i][1], q * q * (3 - 2 * q)); } return 1; }, v = function (k) { return " translate(" + n2(k >= 1 ? 0 : (T[sol(k * 24) % 60] - 0.5) * 1.2 * G.am) + "%,0)"; }, f = function (k) { return "sepia(" + n2(0.55 * sin(k * PI)) + ") contrast(" + n2(1 + 0.25 * sin(k * PI)) + ")"; };
    return { fond: G.c(0, "#000000"), a: function (k) { return { t: "translate(0," + n2(-106 * y(k)) + "%)" + v(k), f: f(k) }; }, n: function (k) { return { t: "translate(0," + n2(106 - 106 * y(k)) + "%)" + v(k), f: f(k) }; },
      d: function (x, k) { if (k <= 0 || k >= 1) return; var j = sol(k * 24), i, a = sin(k * PI), u = function (i) { return T[(j * 7 + i) % 60]; }; x.globalAlpha = 0.7 * a; x.strokeStyle = x.fillStyle = "#ffffff"; x.lineWidth = max(1, G.w / 900); for (i = 0; i < 3; i++) { x.beginPath(); x.moveTo(u(i) * G.w, 0); x.lineTo((u(i) + 0.004) * G.w, G.h); x.stroke(); } x.fillStyle = "#000000"; for (i = 0; i < 6; i++) { x.beginPath(); x.ellipse(u(i + 9) * G.w, u(i + 19) * G.h, 2 + u(i + 3) * G.w * 0.008, 1 + u(i + 5) * G.w * 0.004, u(i) * 6, 0, TAU); x.fill(); } } };
  };
  E.pellicule.r = "regulier";
  E.pellicule.d = 1000;
/*[/pellicule]*/
/*[neige]*/
  E.neige = function (G) {            // plus de signal : de la neige, puis l'autre page
    var t = null, N = 150, J = []; for (var i = 0; i < 40; i++) J.push(G.r());
    return { a: function (k) { var j = sol(k * 20); return k <= 0 ? {} : { t: "translate(" + n2((J[j % 40] - 0.5) * 3 * G.am * k) + "%,0)" }; }, n: function (k) { return { o: k < 0.5 ? 0 : 1, t: "translate(" + n2(k >= 1 ? 0 : (J[sol(k * 20) % 40] - 0.5) * 3 * G.am * (1 - k)) + "%,0)" }; }, d: function (x, k) {
      if (k <= 0 || k >= 1) return; if (!t) { t = document.createElement("canvas"); t.width = t.height = N; var c = t.getContext("2d"), I = c.createImageData(N, N), q = G.r; for (var i = 0; i < I.data.length; i += 4) { var v = q() * 255; I.data[i] = I.data[i + 1] = I.data[i + 2] = v; I.data[i + 3] = 255; } c.putImageData(I, 0, 0); }
      var e = max(2, G.w / 420), j = sol(k * 30), X, Y, d = N * e; x.globalAlpha = part(k, 0, 0.3) * (1 - part(k, 0.7, 1)); x.imageSmoothingEnabled = false; for (X = -J[j % 40] * d; X < G.w; X += d) for (Y = -J[(j * 7 + 3) % 40] * d; Y < G.h; Y += d) x.drawImage(t, X, Y, d, d); x.globalAlpha *= 0.5; x.fillStyle = "#ffffff"; x.fillRect(0, ((k * 2.3) % 1) * G.h, G.w, G.h * 0.07);
    } };
  };
  E.neige.r = "regulier";
  E.neige.d = 1000;
/*[/neige]*/

  /* ----- jouer un passage ----- */
  var STYLES = { o: "opacity", t: "transform", c: "clip-path", f: "filter", m: "mask-image" }, REPOS = { o: "1", t: "none", c: "none", f: "none", m: "none" };
  function prepare(p, w, h, q, retour) {      // rend { A(k), N(k), D(x, k), devant, fond, net } : ce qui part et ce qui arrive, au temps k. Revenir en arrière joue le film à l'envers : ce qui arrivait repart
    if (p.t === "hasard") { var l = (p.l || []).filter(function (t) { return E[t]; }); p = Object.assign({}, p, { t: l[sol(Math.random() * l.length)], g: 1 + sol(Math.random() * 9999) }); }
    var F = p.e || E[p.t]; if (!F) return null;      // p.e : un dessin qui n'est pas d'ici (anime-suite.js)
    var G = contexte(p, w, h, q), e = F(G), r = RYTHMES[p.r] || RYTHMES[F.r] || doux, a = e.a || function () { return {}; }, n = e.n || function () { return {}; }, sens = function (f) { return retour ? function (k) { return f(1 - k); } : f; };
    return { p: p, A: sens(retour ? n : a), N: sens(retour ? a : n), D: e.d ? sens(function (k) { return k; }) && function (x, k) { e.d(x, retour ? 1 - k : k); } : null, devant: !!e.dos !== !!retour ? "a" : "n", fond: e.fond || "", net: e.net, pas: e.pas, rythme: r };
  }
  var duree = function (p) { return borne(Math.round(+p.d || (E[p.t] || "").d || 800), 50, 6000); };
  function cles(f, r, n, nom) {       // une animation CSS : n images du passage, l'une après l'autre
    var s = "@keyframes " + nom + "{", i, c; for (i = 0; i <= n; i++) { s += (i === n ? 100 : n2(i * 100 / n)) + "%{"; var o = f(r(i / n)); for (c in STYLES) if (o[c] != null && o[c] !== "") s += (c === "m" ? "-webkit-mask-image:" + o[c] + ";" : "") + STYLES[c] + ":" + o[c] + ";"; else s += (c === "m" ? "-webkit-mask-image:none;" : "") + STYLES[c] + ":" + REPOS[c] + ";"; s += "}"; }
    return s + "}";
  }
  function css(J) {                   // pour une vraie transition entre deux pages : ce qu'en fait le navigateur
    var d = duree(J.p), n = borne(Math.round(d / (J.net ? 16 : 24)), 20, 110), v = function (q) { return "::view-transition-" + q + "(root)"; };
    if (J.pas) n = J.pas * 4;
    return "::view-transition{background:" + (J.fond || "transparent") + "}::view-transition-group(root){animation:none;z-index:0}" + v("image-pair") + "{isolation:auto}" + v("old") + "," + v("new") + "{mix-blend-mode:normal;animation:" + d + "ms linear both mep-pas-a;width:100%;height:100%;object-fit:none;object-position:0 0;overflow:clip;overflow-clip-margin:content-box}" + v("new") + "{animation-name:mep-pas-n}" + v(J.devant === "a" ? "old" : "new") + "{z-index:1}"
      + "::view-transition-group(mep-rideau){z-index:3;animation:none}::view-transition-new(mep-rideau){animation:none}"
      + "::view-transition-group(mep-haut){z-index:5;animation-duration:" + d + "ms}::view-transition-group(mep-photo){z-index:6;animation-duration:" + d + "ms;animation-timing-function:cubic-bezier(.65,0,.25,1)}::view-transition-old(mep-haut),::view-transition-new(mep-haut),::view-transition-old(mep-photo),::view-transition-new(mep-photo){animation-duration:" + d + "ms}"
      + "::view-transition-old(mep-photo),::view-transition-new(mep-photo){width:100%;height:100%;object-fit:cover;overflow:clip}" + cles(J.A, J.rythme, n, "mep-pas-a") + cles(J.N, J.rythme, n, "mep-pas-n");
  }
  function toile(c, w, h, plus) { var z = min(plus || 2, window.devicePixelRatio || 1); if (w * h * z * z > 4e6) z = Math.sqrt(4e6 / (w * h)); c.width = Math.round(w * z); c.height = Math.round(h * z); var x = c.getContext("2d"); return function (D, k) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, c.width, c.height); x.setTransform(c.width / w, 0, 0, c.height / h, 0, 0); x.save(); D(x, k); x.restore(); }; }
/*[appli]*/
  /* Dans l'appli : le même passage, joué sur deux éléments quelconques (une page réduite, une vignette, la page ouverte). S : { a, n : les éléments ;
     c : une toile par-dessus (facultative) ; w, h : leur taille ; z : la finesse du dessin, au plus }. Rend { image(k), arrete(), fin : une promesse }. */
  function joue(S, p, q) {
    q = q || {}; var J = prepare(p, S.w, S.h, q, q.retour); if (!J) return null;
    var T = S.c && J.D ? toile(S.c, S.w, S.h, S.z) : null, hote = S.a.parentNode, met = function (e, o) { for (var c in STYLES) { var v = o[c] == null || o[c] === "" ? "" : String(o[c]); e.style.setProperty(STYLES[c], v); if (c === "m") e.style.setProperty("-webkit-mask-image", v); } };
    var image = function (k) { S.a.style.visibility = k >= 1 ? "hidden" : ""; S.n.style.visibility = k <= 0 ? "hidden" : ""; var r = k <= 0 ? 0 : k >= 1 ? 1 : J.rythme(k); met(S.a, J.A(r)); met(S.n, J.N(r)); S.a.style.zIndex = J.devant === "a" ? 2 : 1; S.n.style.zIndex = J.devant === "a" ? 1 : 2; if (T) T(J.D, r); };
    var fond = hote.style.background; hote.style.background = J.fond; var stop = false, fini, fin = new Promise(function (f) { fini = f; }), net = function () { stop = true; hote.style.background = fond; [S.a, S.n].forEach(function (e) { met(e, {}); e.style.zIndex = ""; e.style.visibility = ""; }); if (T) T(function () {}, 0); fini(); };
    if (q.fixe == null) { var W = (S.a.ownerDocument || document).defaultView || window, t0 = null, d = duree(J.p); image(0); W.requestAnimationFrame(function tic(t) { if (stop) return; if (t0 == null) t0 = t; var k = min(1, (t - t0) / d); image(k); if (k < 1) W.requestAnimationFrame(tic); else { if (q.garde) { stop = true; fini(); } else net(); } }); }
    else image(q.fixe);
    return { image: image, arrete: net, fin: fin };
  }
/*[/appli]*/

/*[echange]*/
  /* Dans une même page : ce que « change » fait à la page se joue comme un passage (l'écran d'ouverture qui s'en va, ouverture.js). Rend faux si le navigateur ne sait pas. */
  function echange(p, q, change) {
    var w = window, d = document, R = d.documentElement, J, W = w.innerWidth, H = w.innerHeight; if (!d.startViewTransition || d.visibilityState === "hidden") return false; J = prepare(p, W, H, Object.assign({ police: w.getComputedStyle(d.querySelector("h1,h2") || d.body || R).fontFamily }, q)); if (!J) return false;
    var st = d.createElement("style"), c = null, T, fin = false, net = function () { fin = true; st.remove(); if (c) c.remove(); }; st.textContent = css(J); d.head.appendChild(st);
    var v = d.startViewTransition(function () { change(); if (J.D) { c = d.createElement("canvas"); c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed!important;left:0!important;top:0!important;width:" + W + "px!important;height:" + H + "px!important;max-width:none!important;z-index:2147483647!important;pointer-events:none!important;margin:0!important;view-transition-name:mep-rideau"; R.appendChild(c); T = toile(c, W, H); T(J.D, J.rythme(0)); } });
    v.finished.then(net, net); v.ready.then(function () { if (!J.D) return; var A = R.getAnimations({ subtree: true }).filter(function (x) { return x.animationName === "mep-pas-n"; })[0], D = duree(J.p), t0 = null; w.requestAnimationFrame(function tic(t) { if (fin) return; if (t0 == null) t0 = t; var k = A && A.currentTime != null ? +A.currentTime / D : (t - t0) / D; T(J.D, J.rythme(borne(k, 0, 1))); w.requestAnimationFrame(tic); }); }, function () {}); return true;
  }
/*[/echange]*/

/*[site]*/
  /* ----- sur le site ----- */
  function site(p, S) {               // p : le passage de cette page (rien : aucun) ; S : ce qui vaut pour tout le site (q, h, ph, rv) et le nom de la page
    var w = window, d = document, NOTE = "mep-passage"; if (!("onpagereveal" in w) || /[?&]edition/.test(w.location.search)) return;
    var lis = function () { try { var n = JSON.parse(w.sessionStorage.getItem(NOTE)); return n && Date.now() - n.q < 15000 ? n : null; } catch (e) { return null; } }, nomme = function (e, n) { if (e) e.style.viewTransitionName = n; }, cliquee = null;
    var fichier = function (u) { u = String(u || "").split(/[?#]/)[0].split("/").pop(); return u.replace(/(-\d{2,4}(x\d+)?)?\.\w+$/, ""); }, photo = function (e) { return e.currentSrc || e.src || ((/url\(["']?([^"')]+)/.exec(w.getComputedStyle(e).backgroundImage) || [])[1]) || ""; };
    var haut = function () { return d.querySelector("body>header,body>mep-s[data-haut],header"); }, voit = function (e) { var r = e.getBoundingClientRect(); return r.width > 30 && r.height > 30 && r.bottom > 0 && r.top < w.innerHeight && r.right > 0 && r.left < w.innerWidth ? r : null; };
    var image = function (e) { var l = [e].concat([].slice.call(e.querySelectorAll("*"))), i; for (i = 0; i < l.length; i++) if ((l[i].tagName === "IMG" || /url\(/.test(w.getComputedStyle(l[i]).backgroundImage)) && voit(l[i])) return l[i]; return null; };
    d.addEventListener("click", function (ev) {      // ce que la page d'arrivée devra savoir du clic : où, et sur quoi
      var a = ev.target.closest && ev.target.closest("a[href]"); cliquee = null; if (!a) return; if (S.ph) cliquee = image(a);
      try { w.sessionStorage.setItem(NOTE, JSON.stringify({ q: Date.now(), x: ev.clientX ? ev.clientX / w.innerWidth * 100 : null, y: ev.clientY ? ev.clientY / w.innerHeight * 100 : null, m: a.closest("nav,header,.mepw-menu,.mepw-nav,mep-o") ? 1 : 0, i: cliquee ? fichier(photo(cliquee)) : "" })); } catch (e) {}
    }, true);
    w.addEventListener("pageswap", function (ev) {
      var v = ev.viewTransition; if (!v) return; if (v.ready) v.ready.catch(function () {}); var h = S.h ? haut() : null; if (h && voit(h)) nomme(h, "mep-haut"); else h = null; if (cliquee && voit(cliquee)) nomme(cliquee, "mep-photo"); else cliquee = null;
      var fini = function () { nomme(h, ""); nomme(cliquee, ""); cliquee = null; }; v.finished.then(fini, fini);
    });
    w.addEventListener("pagereveal", function (ev) {
      var v = ev.viewTransition; if (!v) return; v.ready.catch(function () {}); var n = lis() || {}, N = w.navigation && w.navigation.activation, e = w.performance.getEntriesByType && w.performance.getEntriesByType("navigation")[0];
      var traverse = N ? N.navigationType === "traverse" : !!e && e.type === "back_forward", retour = traverse && (!N || !N.from || N.entry.index < N.from.index); if (traverse) n = {};
      if (!p || !p.t || (w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches) || (S.q === "menu" && !n.m)) { v.skipTransition(); return; }
      var R = d.documentElement, W = w.innerWidth, H = w.innerHeight, t = d.querySelector("h1,h2") || d.body || R, cs = w.getComputedStyle(t), J = prepare(p, W, H, { x: n.x, y: n.y, nom: S.nom || d.title.split(/\s[–—|·-]\s/)[0], police: cs.fontFamily }, retour && S.rv !== 0); if (!J) { v.skipTransition(); return; }
      var st = d.createElement("style"), c = null, h = S.h ? haut() : null, im = null, T, fin = false; st.textContent = css(J); d.head.appendChild(st);
      if (h && voit(h)) nomme(h, "mep-haut"); else h = null;
      if (S.ph && n.i != null && n.i !== "") { var l = [].slice.call(d.images).filter(voit), a = function (e) { var r = e.getBoundingClientRect(); return r.width * r.height; }; im = l.filter(function (e) { return fichier(photo(e)) === n.i; })[0] || l.sort(function (x, y) { return a(y) - a(x); })[0]; if (im && (a(im) > W * H * 0.05 || fichier(photo(im)) === n.i)) nomme(im, "mep-photo"); else im = null; }
      if (J.D) { c = d.createElement("canvas"); c.setAttribute("aria-hidden", "true"); c.style.cssText = "position:fixed!important;left:0!important;top:0!important;width:" + W + "px!important;height:" + H + "px!important;max-width:none!important;z-index:2147483647!important;pointer-events:none!important;margin:0!important;view-transition-name:mep-rideau"; R.appendChild(c); T = toile(c, W, H); T(J.D, J.rythme(0)); }
      var net = function () { fin = true; st.remove(); if (c) c.remove(); nomme(h, ""); nomme(im, ""); }; v.finished.then(net, net);
      if (J.D) v.ready.then(function () {      // le dessin suit l'animation du navigateur, à l'image près
        var A = R.getAnimations({ subtree: true }).filter(function (x) { return x.animationName === "mep-pas-n"; })[0], D = duree(J.p), t0 = null;
        w.requestAnimationFrame(function tic(t) { if (fin) return; if (t0 == null) t0 = t; var k = A && A.currentTime != null ? +A.currentTime / D : (t - t0) / D; T(J.D, J.rythme(borne(k, 0, 1))); w.requestAnimationFrame(tic); });
      }, function () {});
    });
  }
/*[/site]*/
  return { effets: E, rythmes: RYTHMES, joue: typeof joue === "function" ? joue : null, prepare: prepare, css: css, duree: duree, site: typeof site === "function" ? site : null, echange: typeof echange === "function" ? echange : null };
})();
