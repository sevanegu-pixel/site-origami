/* Origami Atelier : les textes animés, lettre par lettre, mot par mot ou ligne par ligne.
   Sert au site (collé par mep.py dans les pages qui en ont, avant vivant.js qui l'appelle) et à l'éditeur (« Voir », les petits aperçus du catalogue).
   Leurs noms, leurs valeurs de départ et leur volet sont dans anime-textes.js.

   Les réglages d'un texte viennent de la mise en page (doc.__mepAnim : [{ s : son repère, l : { e, b, s, d } }]) :
     e : l'arrivée, quand le texte entre à l'écran ; b : le mouvement sans fin ; s : ce que fait la souris ; d : ce que fait le défilement.
   Chacun porte t (le modèle), par ("" la lettre, "m" le mot, "g" la ligne), k (la force, 100 : celle du modèle) et g (le tirage au hasard).

   Le texte n'est découpé que le temps où il bouge : chaque morceau de texte de la page laisse sa place à un <mep-tx> fait de mots <mep-m> et de
   lettres <mep-l>, et il y revient tel quel, la même balise, dès que plus rien ne bouge. Les lettres gardent leur place exacte : ce que la police
   rapproche ou écarte d'elle-même (« AV », « To ») est mesuré et rendu. Les lecteurs d'écran lisent une copie du texte entier, jamais les lettres.
   Rien ne se passe pendant qu'on édite (sauf « Voir »), ni pour un visiteur qui demande moins de mouvement : le texte est là, immobile. */
var MepTextes = (function () {
  "use strict";
  var DOUX = "cubic-bezier(.22,1,.36,1)", SINUS = "cubic-bezier(.37,0,.63,1)", CHUTE = "cubic-bezier(.5,0,.9,.55)", ELAN = "cubic-bezier(.12,.65,.35,1)", RESSORT = "cubic-bezier(.34,1.56,.64,1)";
  var BLANCS = " \\t\\n\\r\\f\\u2000-\\u2006\\u2008-\\u200a\\u200b\\u205f\\u3000";      // là où une ligne peut se couper ; les espaces insécables restent dans leur mot
  var BOUTS = new RegExp("[" + BLANCS + "]+|[^" + BLANCS + "]+", "g"), VIDE = new RegExp("^[" + BLANCS + "\\u00a0\\u202f\\u2007]*$"), BLANC = new RegExp("^[" + BLANCS + "]");
  var TIRETS = /[^-\u2010\u2013\u2014]+[-\u2010\u2013\u2014]*|[-\u2010\u2013\u2014]+/g;      // « peut-être » se coupe après son trait d'union, comme d'habitude
  var TENUES = /[\u0590-\u08ff\u0900-\u109f\u1780-\u18af\ufb1d-\ufdff\ufe70-\ufefc]/;      // les écritures dont les lettres se tiennent ne se découpent pas
  var ASIE = /[\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff\uff66-\uff9f]/;
  var MAX_LETTRES = 900, MAX_MOTS = 700;

  var em = function (x) { return +x.toFixed(3) + "em"; }, px = function (x) { return +x.toFixed(2) + "px"; }, dg = function (x) { return +x.toFixed(2) + "deg"; };
  function hasard(n) {                 // un tirage qui se refait pareil à chaque visite : rend un nombre de 0 à 1
    n = n >>> 0;
    return function () { n = n + 0x6D2B79F5 | 0; var t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* ---------- les arrivées ----------
     f(k, p, z, r, o) → les images de départ d'une lettre (ou d'un mot) ; la dernière, vide, veut dire « à sa place ».
     k : la force ; p : la lettre { i son rang, x, y, w, h sa place dans le texte, L sa ligne, u sa place dans la ligne (0 à 1) } ;
     z() : au hasard entre -1 et 1 ; r() : entre 0 et 1 ; o.dx(p, x) : un départ de côté qui ne sort pas de la page ; o.cache : de quoi passer derrière la ligne.
     q : le mot sert de fenêtre (ce qui en sort ne se voit pas) ; o : le point autour duquel la lettre tourne. */
  var ARRIVEES = {
    fondu: { f: function () { return [{ opacity: 0 }, {}]; } },
    ecrit: { f: function () { return [{ opacity: 0 }, {}]; } },
    plume: { f: function () { return [{ clipPath: "inset(-.4em 100% -.4em -.3em)" }, { clipPath: "inset(-.4em -.3em -.4em -.3em)" }]; } },
    monte: { q: 1, o: "0% 100%", f: function (k, p, z, r, o) { return [{ translate: "0 " + o.cache, rotate: dg(8 * k) }, {}]; } },
    descend: { q: 1, o: "100% 0%", f: function (k, p, z, r, o) { return [{ translate: "0 calc(-1*" + o.cache + ")", rotate: dg(8 * k) }, {}]; } },
    tombe: { f: function (k, p, z, r, o) { return [{ translate: o.dx(p, z() * 0.6 * k) + " " + em(-3 * k), rotate: dg(z() * 45 * k), opacity: 0 }, { opacity: 1, offset: 0.16 }, {}]; } },
    deplie: { o: "50% 4%", f: function (k) { return [{ transform: "perspective(3.2em) rotateX(" + dg(-96 * k) + ")", opacity: 0 }, { opacity: 1, offset: 0.25 }, {}]; } },
    accordeon: { o: function (p) { return p.i % 2 ? "100% 50%" : "0% 50%"; }, f: function (k, p) { return [{ transform: "perspective(3em) rotateY(" + dg((p.i % 2 ? 92 : -92) * k) + ")", opacity: 0 }, { opacity: 1, offset: 0.12 }, {}]; } },
    eventail: { o: "0% 110%", f: function (k, p, z, r, o) { return [{ translate: px((p.L.x - p.x) * 0.9) + " 0", rotate: dg(-95 * k * (0.15 + 0.85 * p.u)), opacity: 0 }, { opacity: 1, offset: 0.2 }, {}]; } },
    ressort: { f: function (k, p) { return [{ translate: px((p.L.x - p.x) * Math.min(1, 0.92 * k)) + " 0", opacity: 0 }, { opacity: 1, offset: 0.08 }, {}]; } },
    flou: { f: function (k) { return [{ filter: "blur(" + em(0.42 * k) + ")", opacity: 0, scale: String(+(1 + 0.3 * k).toFixed(3)) }, {}]; } },
    tourne: { f: function (k) { return [{ rotate: dg(-220 * k), scale: "0", opacity: 0 }, { opacity: 1, offset: 0.35 }, {}]; } },
    volte: { f: function (k) { return [{ transform: "perspective(4em) rotateY(" + dg(-180 * k) + ")", opacity: 0 }, { opacity: 1, offset: 0.45 }, {}]; } },
    rassemble: { f: function (k, p, z, r, o) { return [{ translate: o.dx(p, z() * 7 * k) + " " + em(z() * 4 * k), rotate: dg(z() * 260 * k), scale: (0.3 + r() * 1.5).toFixed(2), opacity: 0 }, { opacity: 1, offset: 0.35 }, {}]; } },
    tourbillon: { f: function (k, p, z, r, o) {
      var R = (2.2 + 2 * r()) * k, a = r() * 6.283, L = [], j, t, d;
      for (j = 0; j < 8; j++) { t = j / 8; d = R * Math.pow(1 - t, 1.4); L.push({ translate: o.dx(p, Math.cos(a + t * 5) * d) + " " + em(Math.sin(a + t * 5) * d), rotate: dg(-420 * (1 - t)), opacity: Math.min(1, t * 3), easing: "linear", offset: t }); }
      L.push({}); return L;
    } },
    pousse: { o: "50% 90%", f: function (k) { return [{ scale: "1 0", translate: "0 " + em(0.1 * k) }, {}]; } },
    gelee: { o: "50% 80%", f: function (k) { var s = function (x, y) { return (1 + (x - 1) * k).toFixed(3) + " " + (1 + (y - 1) * k).toFixed(3); }; return [{ scale: "0 0", easing: "ease-out" }, { scale: s(1.3, 0.68), offset: 0.34 }, { scale: s(0.8, 1.22), offset: 0.52 }, { scale: s(1.1, 0.91), offset: 0.7 }, { scale: s(0.97, 1.03), offset: 0.86 }, {}]; } },
    grossit: { f: function () { return [{ scale: "0" }, {}]; } },
    vague: { f: function (k) { return [{ translate: "0 " + em(1.2 * k), rotate: dg(14 * k), opacity: 0 }, { opacity: 1, offset: 0.4 }, {}]; } },
    tampon: { f: function (k, p, z) { return [{ scale: String(+(1 + 2.2 * k).toFixed(2)), rotate: dg(z() * 22 * k), opacity: 0, easing: CHUTE }, { scale: ".88", rotate: dg(z() * 4 * k), opacity: 1, offset: 0.6 }, {}]; } },
    zigzag: { f: function (k, p) { return [{ translate: "0 " + em((p.i % 2 ? 1.35 : -1.35) * k), opacity: 0 }, {}]; } },
    resserre: { f: function (k, p, z, r, o) { return [{ translate: o.dx(p, (p.x + p.w / 2 - p.L.cx) * 0.85 * k / o.fs) + " 0", opacity: 0, filter: "blur(.1em)" }, {}]; } },
    glisse: { f: function (k, p, z, r, o) { return [{ translate: o.dx(p, -1.9 * k) + " 0", transform: "skewX(" + dg(-28 * k) + ")", opacity: 0 }, { opacity: 1, offset: 0.4 }, {}]; } },
    pirouette: { f: function (k) { return [{ translate: "0 " + em(0.8 * k), rotate: "-360deg", scale: ".3", opacity: 0, easing: ELAN }, { opacity: 1, offset: 0.2 }, { translate: "0 " + em(-1.15 * k), rotate: "-120deg", scale: "1", offset: 0.5, easing: CHUTE }, { translate: "0 " + em(0.06 * k), rotate: "0deg", offset: 0.86 }, {}]; } },
    lancees: { f: function (k, p, z, r, o) { var x = z() * 1.6 * k, a = z() * 240 * k; return [{ translate: o.dx(p, x) + " " + em(4 * k), rotate: dg(a), opacity: 0, easing: ELAN }, { opacity: 1, offset: 0.15 }, { translate: o.dx(p, x * 0.35) + " " + em(-1.4 * k), rotate: dg(a * 0.25), offset: 0.55, easing: CHUTE }, {}]; } },
    rouleaux: { q: 1, r: 5, f: function () { return [{ translate: "0 6.25em" }, {}]; } },      // cinq lettres empilées au-dessus, une tous les 1,25 em (voir CSS)
    neon: { f: function (k, p, z, r) {
      var L = [{ opacity: 0, offset: 0 }], t = 0.02 + r() * 0.3;
      for (var j = 0; j < 3; j++) { L.push({ opacity: 0.04, offset: t }, { opacity: 0.75 + r() * 0.25, offset: t + 0.012 }, { opacity: 0.75, offset: t + 0.03 + r() * 0.05 }); t = Math.min(0.84, t + 0.1 + r() * 0.14); L.push({ opacity: 0.06, offset: t - 0.01 }); }
      L.sort(function (a, b) { return a.offset - b.offset; }); L.push({ opacity: 1, offset: 0.9 }, {}); return L;
    } },
    domino: { o: "96% 92%", f: function (k) { return [{ rotate: dg(88 * Math.min(1.2, k)), opacity: 0 }, { opacity: 1, offset: 0.12 }, {}]; } },
    pendule: { o: "50% -25%", f: function (k) { var L = [-88, 52, -30, 16, -8, 3].map(function (a, j) { return { rotate: dg(a * k), easing: SINUS, offset: [0, 0.24, 0.46, 0.65, 0.81, 0.92][j] }; }); L[0].opacity = 0; L.splice(1, 0, { opacity: 1, offset: 0.1 }); L.push({}); return L; } },
    loin: { f: function (k) { return [{ transform: "perspective(3em) translateZ(" + em(-26 * k) + ")", opacity: 0 }, { opacity: 1, offset: 0.5 }, {}]; } },
    pres: { f: function (k) { return [{ scale: String(+(1 + 5 * k).toFixed(2)), opacity: 0, filter: "blur(" + em(0.12 * k) + ")" }, {}]; } },
    bloc: { ligne: 1, f: function () { return [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1, offset: 0.501 }, {}]; } },
    dechiffre: { js: 1, f: function () { return [{ opacity: 0 }, { opacity: 1, offset: 0.06 }, {}]; } },
  };

  /* ---------- les mouvements sans fin ----------
     f(k, p, z, r, o) → les images d'un tour. La transformation s'ajoute à celle de l'objet ; le reste remplace.
     ph : le décalage d'une lettre à la suivante, en part de tour (o.pas le remplace) ; h : chaque lettre part où elle veut ; v : chacune à son allure. */
  var deux = function (f) { return [Object.assign(f(-1), { easing: SINUS }), Object.assign(f(1), { easing: SINUS }), f(-1)]; };
  var SANSFIN = {
    tremble: { h: 1, f: function (k, p, z) { var L = [], j; for (j = 0; j < 9; j++) L.push({ transform: "translate(" + em(z() * 0.04 * k) + "," + em(z() * 0.045 * k) + ") rotate(" + dg(z() * 4.5 * k) + ")", easing: "steps(1,end)" }); return L; } },
    frisson: { h: 1, v: 0.3, f: function (k, p, z) { var L = [], j; for (j = 0; j < 8; j++) L.push({ transform: "translate(" + em(z() * 0.03 * k) + "," + em(z() * 0.035 * k) + ") rotate(" + dg(z() * 3 * k) + ")", easing: SINUS }); L.push(Object.assign({}, L[0])); return L; } },
    vague: { ph: 0.07, f: function (k) { return deux(function (s) { return { transform: "translateY(" + em(-0.15 * s * k) + ")" }; }); } },
    tangue: { ph: 0.045, o: "50% 95%", f: function (k) { return deux(function (s) { return { transform: "translateY(" + em(0.03 * s * k) + ") rotate(" + dg(8 * s * k) + ")" }; }); } },
    bourre: { h: 1, v: 0.5, o: "50% 100%", f: function (k, p, z) { var a = z() * 9 * k, b = z() * 9 * k, x = z() * 0.1 * k; return [[a, x], [b, -x], [a * 0.3, x * 0.5], [-b * 0.8, 0], [a, x]].map(function (c) { return { transform: "translateX(" + em(c[1]) + ") rotate(" + dg(c[0]) + ") skewX(" + dg(c[0] * 0.5) + ")", easing: SINUS }; }); } },
    sautille: { seq: 0.07, o: "50% 100%", f: function (k) { return [[0, 0, 1, 1, "ease-out"], [0.05, 0, 1.1, 0.84, ELAN], [0.14, -0.5, 0.95, 1.08, CHUTE], [0.23, 0, 1, 1, "ease-out"], [0.27, 0, 1.08, 0.88, "ease-out"], [0.33, 0, 1, 1, "linear"], [1, 0, 1, 1, "linear"]].map(function (c) { return { transform: "translateY(" + em(c[1] * k) + ") scale(" + c[2] + "," + c[3] + ")", offset: c[0], easing: c[4] }; }); } },
    balle: { ph: 0.11, o: "50% 100%", f: function (k) { return [{ transform: "translateY(0) scale(1.08,.88)", offset: 0, easing: ELAN }, { transform: "translateY(" + em(-0.42 * k) + ") scale(.97,1.04)", offset: 0.5, easing: CHUTE }, { transform: "translateY(0) scale(1.08,.88)", offset: 1 }]; } },
    jongle: { seq: 0.16, f: function (k) { return [{ transform: "translateY(0) rotate(0deg)", offset: 0, easing: ELAN }, { transform: "translateY(" + em(-1.15 * k) + ") rotate(190deg)", offset: 0.13, easing: CHUTE }, { transform: "translateY(0) rotate(360deg)", offset: 0.26, easing: "ease-out" }, { transform: "translateY(" + em(0.05 * k) + ") rotate(360deg)", offset: 0.29, easing: "ease-out" }, { transform: "translateY(0) rotate(360deg)", offset: 0.34 }, { transform: "translateY(0) rotate(360deg)", offset: 1 }]; } },
    respire: { ph: 0.015, f: function (k) { return deux(function (s) { return { transform: "scale(" + (1 + 0.05 * (s + 1) * k).toFixed(3) + ")" }; }); } },
    etire: { ph: 0.07, o: "50% 88%", f: function (k) { return deux(function (s) { return { transform: "scaleY(" + (1 + 0.28 * (s + 1) * k).toFixed(3) + ")" }; }); } },
    flotte: { h: 1, v: 0.6, f: function (k, p, z) { var L = [], j; for (j = 0; j < 5; j++) L.push({ transform: "translate(" + em(z() * 0.07 * k) + "," + em(z() * 0.14 * k) + ") rotate(" + dg(z() * 5 * k) + ")", easing: SINUS }); L.push(Object.assign({}, L[0])); return L; } },
    manege: { ph: 0.06, f: function (k) { var L = [], j; for (j = 0; j <= 12; j++) L.push({ transform: "translate(" + em(Math.cos(j / 12 * 6.283) * 0.11 * k) + "," + em(Math.sin(j / 12 * 6.283) * 0.14 * k) + ")" }); return L; } },
    bancal: { h: 1, v: 0.4, o: "50% 90%", f: function (k, p, z) { var L = [], a = [z(), z(), z()], j; for (j = 0; j < 3; j++) { var t = "rotate(" + dg(a[j] * 9 * k) + ") translateY(" + em(a[(j + 1) % 3] * 0.05 * k) + ")"; L.push({ transform: t, offset: j / 3 }, { transform: t, offset: j / 3 + 0.24, easing: RESSORT }); } L.push({ transform: L[0].transform, offset: 1 }); return L; } },
    fil: { f: function (k, p, z, r, o) { var A = 0.34 * k, pente = Math.atan(4 * A * o.fs * (1 - 2 * p.u) / Math.max(o.fs, p.L.w)) * 57.3; return deux(function (s) { var t = s < 0 ? 1 : -0.45; return { transform: "translateY(" + em(4 * A * p.u * (1 - p.u) * t) + ") rotate(" + dg(pente * t) + ")" }; }); } },
    accordeon: { f: function (k, p, z, r, o) { var d = (p.x + p.w / 2 - p.L.cx); return deux(function (s) { return { transform: "translateX(" + px(d * 0.07 * (s + 1) * k) + ")" }; }); } },
    pendule: { h: 1, v: 0.25, o: "50% -30%", f: function (k) { return deux(function (s) { return { transform: "rotate(" + dg(10 * s * k) + ")" }; }); } },
    domino: { seq: 0.07, o: "96% 92%", f: function (k) { var a = dg(74 * Math.min(1.2, k)); return [{ transform: "rotate(0deg)", offset: 0, easing: CHUTE }, { transform: "rotate(" + a + ")", offset: 0.06, easing: "linear" }, { transform: "rotate(" + a + ")", offset: 0.42, easing: RESSORT }, { transform: "rotate(0deg)", offset: 0.53 }, { transform: "rotate(0deg)", offset: 1 }]; } },
    volte: { seq: 0.09, f: function () { return [{ transform: "perspective(4em) rotateY(0deg)", offset: 0, easing: SINUS }, { transform: "perspective(4em) rotateY(360deg)", offset: 0.28 }, { transform: "perspective(4em) rotateY(360deg)", offset: 1 }]; } },
    couleurs: { ph: 0.06, f: function (k, p, z, r, o) { var c = o.cs.length > 1 ? o.cs : [o.coul].concat(o.cs); return c.concat(c[0]).map(function (x) { return { color: x }; }); } },
    reflet: { seq: 0.045, f: function (k, p, z, r, o) { return [{ color: o.coul, offset: 0 }, { color: o.cs[0], offset: 0.05 }, { color: o.cs[0], offset: 0.08 }, { color: o.coul, offset: 0.2 }, { color: o.coul, offset: 1 }]; } },
    neon: { h: 1, v: 0.7, f: function (k, p, z, r) {
      var L = [{ opacity: 1, offset: 0 }], n = r() < 0.45 ? 4 : 1, t = r() * 0.5, j, b;
      for (j = 0; j < n && t < 0.95; j++) { b = Math.max(0.05, 1 - (0.35 + 0.6 * r()) * k); L.push({ opacity: 1, offset: t }, { opacity: b, offset: t + 0.004 }, { opacity: b, offset: t + 0.012 + r() * 0.02 }, { opacity: 1, offset: t + 0.04 }); t += 0.05 + r() * 0.09; }
      L.push({ opacity: 1, offset: 1 }); return L;
    } },
    efface: { h: 1, v: 0.6, f: function (k) { var b = Math.max(0, 1 - k); return [{ opacity: 1, offset: 0 }, { opacity: 1, offset: 0.55 }, { opacity: b, offset: 0.68 }, { opacity: b, offset: 0.82 }, { opacity: 1, offset: 1 }]; } },
    encre: { ph: 0.06, f: function (k, p, z, r, o) { return deux(function (s) { var d = 0.016 * (s + 1) * k, L = [], j; for (j = 0; j < 8; j++) L.push(em(Math.cos(j * 0.7854) * d) + " " + em(Math.sin(j * 0.7854) * d) + " 0 currentColor"); return { textShadow: o.ombre(L.join(",")) }; }); } },
    glitch: { f: function (k, p, z, r, o) {
      var rien = o.ombre(""), L = [{ transform: "none", textShadow: rien, offset: 0, easing: "steps(1,end)" }], t = 0.02, j;
      for (j = 0; j < 7; j++) { L.push(r() < 0.3 ? { transform: "none", textShadow: rien, offset: t, easing: "steps(1,end)" } : { transform: "translate(" + em(z() * 0.13 * k) + "," + em(z() * 0.06 * k) + ") skewX(" + dg(z() * 18 * k) + ")", textShadow: o.ombre(em(0.055 * k) + " 0 0 " + o.cs[0] + "," + em(-0.055 * k) + " 0 0 " + (o.cs[1] || "#00e5ff")), offset: t, easing: "steps(1,end)" }); t += j === 3 ? 0.16 : 0.018; }
      L.push({ transform: "none", textShadow: rien, offset: t }, { transform: "none", textShadow: rien, offset: 1 }); return L;
    } },
  };

  /* ---------- la souris (ou le doigt) ----------
     f(k, a, dx, dy, p, o) → où va la lettre : { x, y (en em), r (degrés), s (taille), c (part de la couleur) } ;
     a : la présence de la souris, de 0 (loin) à 1 (dessus) ; dx, dy : de la souris à la lettre, en em. */
  var SOURIS = {
    fuit: { f: function (k, a, dx, dy, p) { var d = Math.max(0.25, Math.sqrt(dx * dx + dy * dy)); a *= a; return { x: dx / d * a * 1.1 * k, y: dy / d * a * 1.1 * k, r: p.z * 40 * a * k }; } },
    attire: { f: function (k, a, dx, dy) { a *= a; return { x: -dx * a * 0.55 * k, y: -dy * a * 0.55 * k, s: 1 + 0.25 * a * k }; } },
    loupe: { o: "50% 78%", f: function (k, a) { a *= a; return { s: 1 + 0.9 * a * k }; } },
    etire: { o: "50% 85%", f: function (k, a) { a *= a; return { sy: 1 + 1.3 * a * k }; } },
    penche: { f: function (k, a, dx) { return { r: Math.max(-1, Math.min(1, dx / 1.6)) * 32 * a * k }; } },
    souleve: { f: function (k, a, dx, dy, p) { a *= a; return { y: -0.5 * a * k, r: p.z * 10 * a * k }; } },
    allume: { f: function (k, a) { return { c: Math.min(1, a * 1.4 * k) }; } },
    tremble: { f: function (k, a, dx, dy, p, o) { a *= a; return { x: (o.r() * 2 - 1) * 0.16 * a * k, y: (o.r() * 2 - 1) * 0.16 * a * k, r: (o.r() * 2 - 1) * 18 * a * k }; }, vif: 1 },
    brouille: { js: 1, f: function () { return {}; } },
    saute: { coup: function (k) { return [[{ translate: "0 0", easing: ELAN }, { translate: "0 " + em(-0.75 * k), offset: 0.42, easing: CHUTE }, { translate: "0 0", offset: 0.8, easing: "ease-out" }, { translate: "0 " + em(-0.1 * k), offset: 0.9, easing: "ease-in" }, { translate: "0 0" }], 620]; } },
    pirouette: { coup: function (k) { return [[{ translate: "0 0", rotate: "0deg", easing: ELAN }, { translate: "0 " + em(-0.9 * k), rotate: "190deg", offset: 0.48, easing: CHUTE }, { translate: "0 0", rotate: "360deg" }], 760]; } },
    volte: { coup: function () { return [[{ transform: "perspective(4em) rotateY(0deg)", easing: SINUS }, { transform: "perspective(4em) rotateY(360deg)" }], 800]; } },
    disperse: { tout: 1, f: function (k, a, dx, dy, p, o) { return { x: o.bord(p, p.z * 1.9 * k), y: p.z2 * 1.3 * k, r: p.z3 * 120 * k, s: 1 + 0.3 * p.z2 }; } },
    ondule: { tout: 1, vif: 1, f: function (k, a, dx, dy, p, o) { return { y: Math.sin(o.t / 170 - p.i * 0.55) * 0.18 * k, r: Math.cos(o.t / 170 - p.i * 0.55) * 6 * k }; } },
  };

  /* ---------- le défilement ----------
     f(k, q, v, p, o) → où va la lettre : comme pour la souris, avec o (opacité). q : le passage du texte à l'écran (0 : il arrive en bas, 1 : il sort en haut) ;
     v : la vitesse du défilement (1 : un écran par seconde, signée). r : la lettre suit avec l'élan d'un ressort. */
  var DEFILE = {
    bourre: { r: 1, o: "50% 100%", f: function (k, q, v, p) { var s = Math.max(-1, Math.min(1, v * 0.55)); return { r: s * (13 + 9 * p.z) * k * (p.i % 2 ? 1 : 0.55), x: s * p.z2 * 0.18 * k, y: -Math.abs(s) * (0.08 + 0.1 * Math.abs(p.z3)) * k }; } },
    penche: { r: 1, f: function (k, q, v) { return { sk: Math.max(-1, Math.min(1, v * 0.5)) * -28 * k }; } },
    etire: { r: 1, o: "50% 90%", f: function (k, q, v) { return { sy: 1 + Math.min(1.4, Math.abs(v) * 0.6) * k }; } },
    allume: { f: function (k, q, v, p, o) { var m = (q - 0.14) / 0.34, x = Math.max(0, Math.min(1, (m - p.part) * 7 + 1)); return { o: 1 - (1 - x) * Math.min(1, 0.85 * k) }; } },
    assemble: { f: function (k, q, v, p, o) { var a = Math.max(0, 1 - q / 0.4); a = a * a; return { x: o.bord(p, p.z * 6 * a * k), y: p.z2 * 3.4 * a * k, r: p.z3 * 200 * a * k, o: Math.max(0, 1 - a * 1.6) }; } },
    disperse: { f: function (k, q, v, p, o) { var a = Math.max(0, (q - 0.62) / 0.38); a = a * a; return { x: o.bord(p, p.z * 6 * a * k), y: (p.z2 - 0.8) * 2.6 * a * k, r: p.z3 * 200 * a * k, o: Math.max(0, 1 - a * 1.4) }; } },
    ondule: { f: function (k, q, v, p) { var t = q * 15 + p.i * 0.5; return { y: Math.sin(t) * 0.2 * k, r: Math.cos(t) * 7 * k }; } },
    ecarte: { f: function (k, q, v, p, o) { return { x: o.bord(p, (p.x + p.w / 2 - p.L.cx) / o.fs * 0.9 * (q - 0.5) * k) }; } },
    roule: { f: function (k, q, v, p) { return { r: (q - 0.5) * 420 * k * (p.i % 2 ? -1 : 1) }; } },
    leve: { f: function (k, q, v, p) { var m = (q - 0.05) / 0.3, a = 1 - Math.max(0, Math.min(1, (m - p.part * 0.6) * 2.5)); a = a * a * a; return { y: 1.6 * a * k, r: 18 * a * k, o: 1 - a }; } },
  };

  /* ---------- le sens d'un texte ----------
     0 : de gauche à droite ; 1 : de côté, de haut en bas ; 2 : de côté, de bas en haut ; 3 : de droite à gauche. Les effets se pensent dans la ligne
     (x le long d'elle, y en travers) : pour un texte de côté, ces fonctions les remettent dans la page, tournés d'un quart de tour. */
  function sensDe(c) { var w = c.writingMode || ""; return w === "sideways-lr" ? 2 : /^(vertical|tb|sideways)/.test(w) ? 1 : c.direction === "rtl" ? 3 : 0; }
  function deCote(s) { return s === 1 || s === 2; }
  function cadre(q, s) {               // un rectangle vu depuis sa ligne : a, z : son début et sa fin ; h, b : ses deux bords en travers
    return s === 1 ? { a: q.top, z: q.bottom, h: q.left, b: q.right, s: s } : s === 2 ? { a: -q.bottom, z: -q.top, h: q.left, b: q.right, s: s } : s === 3 ? { a: -q.right, z: -q.left, h: q.top, b: q.bottom, s: s } : { a: q.left, z: q.right, h: q.top, b: q.bottom, s: 0 };
  }
  function dessous(a, q) { return deCote(a.s) !== deCote(q.s) || Math.min(a.b, q.b) - Math.max(a.h, q.h) < Math.min(a.b - a.h, q.b - q.h) / 2; }
  function autreLigne(a, q) { return !a || dessous(a, q) || a.s === q.s && q.s !== 3 && q.a < a.a - 1; }      // il passe dessous (un exposant, lui, reste sur sa ligne), ou il revient en arrière
  function moins(v) { return /^-?0[a-z%]*$/.test(v) ? "0" : /^-/.test(v) ? v.slice(1) : /^[\d.]/.test(v) ? "-" + v : "calc(-1*" + v + ")"; }
  function auRepos(t) { return t.replace(/(rotate[XYZ]?|skew[XY]?)\([^)]*\)/g, "$1(0deg)").replace(/(translate[XYZ]?)\([^)]*\)/g, "$1(0)").replace(/(scale[XYZ]?)\([^)]*\)/g, "$1(1)"); }
  function tourneIm(im, s, garde) {    // les images d'une animation ; garde(x) : ce qui part sur le côté ne sort pas de la page
    if (!deCote(s)) return im;
    var tr = null, t, quart = function (x) { return s === 1 ? "rotate(90deg) " + x + " rotate(-90deg)" : "rotate(-90deg) " + x + " rotate(90deg)"; };
    im.forEach(function (x) { if (!tr && x.transform && x.transform !== "none") tr = x.transform; });
    return im.map(function (x, i) {
      var y = Object.assign({}, x);
      if (x.translate) { t = decoupeA(x.translate, " "); y.translate = s === 1 ? garde(moins(t[1] || "0")) + " " + t[0] : garde(t[1] || "0") + " " + moins(t[0]); }
      if (x.scale && / /.test(x.scale)) y.scale = x.scale.split(" ").reverse().join(" ");
      if (x.transform && x.transform !== "none") y.transform = quart(x.transform); else if (tr && !x.transform && i === im.length - 1) y.transform = quart(auRepos(tr));      // « à sa place », écrit de la même façon : le pli ne tourne pas en route
      if (/^inset\(/.test(x.clipPath || "")) { t = x.clipPath.slice(6, -1).trim().split(/\s+/); if (t.length === 4) y.clipPath = "inset(" + (s === 1 ? [t[3], t[0], t[1], t[2]] : [t[1], t[2], t[3], t[0]]).join(" ") + ")"; }
      return y;
    });
  }
  function origine(p, o) {             // le point autour duquel un morceau tourne
    if (o && deCote(p.s)) { var t = o.split(" ").map(parseFloat); o = p.s === 1 ? 100 - t[1] + "% " + t[0] + "%" : t[1] + "% " + (100 - t[0]) + "%"; }
    p.el.style.transformOrigin = o || "";
  }

  /* ---------- le découpage ---------- */
  var decoupeur = null;
  function lettresDe(t) {              // les lettres d'un mot, accents et émojis entiers
    if (TENUES.test(t)) return [t];
    if (decoupeur === null) { try { decoupeur = new Intl.Segmenter("fr", { granularity: "grapheme" }); } catch (e) { decoupeur = false; } }
    if (decoupeur) return Array.from(decoupeur.segment(t), function (x) { return x.segment; });
    return t.match(/(?:[\ud800-\udbff][\udc00-\udfff]|[\s\S])[\u0300-\u036f\ufe0f\u200d]*/g) || [];
  }
  function motsDe(t) {                 // [[texte, blanc ?]…]
    var r = [];
    (t.match(BOUTS) || []).forEach(function (b) {
      if (BLANC.test(b)) { r.push([b, 1]); return; }
      (ASIE.test(b) ? lettresDe(b) : TENUES.test(b) ? [b] : b.match(TIRETS)).forEach(function (m) { r.push([m, 0]); });
    });
    return r;
  }
  var CSS = "mep-tx.mepl{all:unset}mep-m.mepl{all:unset;display:inline-block!important;position:relative;white-space:nowrap;text-indent:0}mep-m.mepl.mepl-i,mep-l.mepl.mepl-i{display:inline!important;position:static}[data-mepl]:not(#_):not(#_):not(#_){text-wrap:nowrap!important}[data-mepl-t]:not(#_):not(#_):not(#_){text-decoration-color:transparent!important}mep-tx>mep-m.mepl.mepl-e{display:inline!important;white-space:inherit;text-wrap:wrap}mep-tx>mep-m.mepl.mepl-r{white-space:pre}mep-l.mepl.mepl-z{width:0;height:0}@supports not (text-wrap:nowrap){[data-mepl]:not(#_):not(#_):not(#_){white-space:nowrap!important}mep-tx>mep-m.mepl.mepl-e{white-space:normal}}"
    + "mep-l.mepl{all:unset;display:inline-block!important;position:relative;white-space:pre;text-indent:0}mep-m.mepl-q{clip-path:inset(calc(-1*var(--mepl-h,.1em)) var(--mepl-c,-1.2em) calc(-1*var(--mepl-b,.1em)))}mep-m.mepl-q1{clip-path:inset(var(--mepl-c,-1.2em) calc(-1*var(--mepl-h,.1em)) var(--mepl-c,-1.2em) calc(-1*var(--mepl-b,.1em)))}mep-m.mepl-q2{clip-path:inset(var(--mepl-c,-1.2em) calc(-1*var(--mepl-b,.1em)) var(--mepl-c,-1.2em) calc(-1*var(--mepl-h,.1em)))}"
    + "mep-l[data-r]::before{content:attr(data-r);position:absolute;inset-block-end:calc(50% + .625em);inset-inline:-1em;text-align:center;white-space:pre;line-height:1.25em}mep-n.mepl{all:unset;position:absolute;display:block;pointer-events:none;z-index:2}"
    + "mep-k.mepl{all:unset;position:absolute!important;left:0;top:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}html.mep-edit mep-tx *{pointer-events:none!important}html.mep-let .mepl-voile:not(.mepl-pret){opacity:0!important}";
  function feuille(doc) { if (doc.getElementById("mepl-css")) return; var s = doc.createElement("style"); s.id = "mepl-css"; s.textContent = CSS; (doc.head || doc.documentElement).appendChild(s); }
  function ou(e) {                     // la place d'un élément dans la page, sans ses déplacements
    var x = 0, y = 0, d = e;
    for (; e; e = e.offsetParent) { x += e.offsetLeft + (e === d ? 0 : e.clientLeft || 0); y += e.offsetTop + (e === d ? 0 : e.clientTop || 0); }
    return [x, y];
  }
  /* Un texte tourné d'un quart de tour, mis à l'envers ou vu dans un miroir : ses lignes ne se lisent plus dans les rectangles de la page. Ce qui le tourne
     s'enlève le temps de le mesurer (rien ne se peint entre-temps). → ce qui remet tout en place, ou null quand il est à peu près droit. */
  function redresse(win, el) {
    var L = [], m = null, M = win.DOMMatrix, p, c, r, t, x; if (!M) return null;
    for (p = el; p && p !== win.document.documentElement; p = p.parentElement) {
      c = win.getComputedStyle(p); r = c.rotate && c.rotate !== "none" ? c.rotate.split(/\s+/) : []; t = c.transform && c.transform !== "none" ? c.transform : ""; x = /-/.test(c.scale || "") ? "scale(" + c.scale.split(/\s+/).slice(0, 2).join(",") + ")" : "";
      if (!r.length && !t && !x) continue;
      try { x = new M((r.length === 1 ? "rotate(" + r[0] + ")" : r.length === 2 ? "rotate" + r[0].toUpperCase() + "(" + r[1] + ")" : r.length ? "rotate3d(" + r.join(",") + ")" : "") + x + t); } catch (e) { continue; }
      m = m ? x.multiply(m) : x; L.push({ e: p, s: p.getAttribute("style") });
    }
    if (!m || (m.a > 0 && m.d > 0 && Math.abs(m.b) < 0.25 * m.a && Math.abs(m.c) < 0.25 * m.d)) return null;
    L.forEach(function (o) { [["transition", "none"], ["rotate", "none"], ["scale", "none"], ["transform", "translate(0px,0px)"]].forEach(function (v) { o.e.style.setProperty(v[0], v[1], "important"); }); });      // translate(0) : ce qui est placé d'après lui le reste
    return function () {
      L.forEach(function (o) { o.e.setAttribute("style", (o.s || "") + ";transition:none!important"); }); void win.getComputedStyle(L[0].e).transform;      // il revient d'un coup, sans transition
      L.forEach(function (o) { if (o.s === null) o.e.removeAttribute("style"); else o.e.setAttribute("style", o.s); });
    };
  }
  var POLICE = ["fontFamily", "fontSize", "fontWeight", "fontStyle", "fontStretch", "fontVariantCaps", "fontVariantLigatures", "fontVariantNumeric", "fontVariantAlternates", "fontFeatureSettings", "fontVariationSettings", "fontKerning", "fontOpticalSizing", "letterSpacing", "textTransform", "textRendering"];
  /* Découpe le texte de « el ». lettres : jusqu'aux lettres (sinon, un seul morceau par mot). Rend null s'il n'y a rien à découper. */
  function decoupe(el, lettres) {
    var doc = el.ownerDocument, win = doc.defaultView, D = { el: el, mots: [], lettres: [], tx: [], lignes: [], blocs: [], vides: [], traits: [] }, w, n, notes = [], total = 0, rg = doc.createRange();
    w = doc.createTreeWalker(el, 5, { acceptNode: function (x) {
      if (x.nodeType === 3) return x.data && !VIDE.test(x.data) ? 1 : 2;
      return /^(svg|style|script|noscript|textarea|select|button|option|iframe|video|audio|canvas|object|mep-a|mep-b|mep-d|mep-lum|mep-ph|mep-fil|mep-suite|mep-s|mep-o|mep-k|mep-tx|math)$/i.test(x.tagName) && !(x.tagName === "BUTTON" && x === el) || x.isContentEditable || copieCachee(win, x, el) ? 2 : 3;
    } });
    while ((n = w.nextNode())) notes.push({ n: n, p: n.parentNode });
    notes = notes.filter(function (o) { rg.selectNodeContents(o.n); return rg.getClientRects().length; });
    notes.forEach(function (o) { o.b = motsDe(o.n.data); o.b.forEach(function (b) { if (!b[1]) { D.nMots = (D.nMots || 0) + 1; total += b[0].length; } }); });
    if (!total || D.nMots > MAX_MOTS) return null;
    if (total > MAX_LETTRES) lettres = false;
    feuille(doc);
    // ce qu'il faut savoir avant de toucher à la page : la police de chaque morceau, où les lignes commencent, les mots que la page coupe en deux, ceux qui se collent au morceau d'avant
    var styles = [], blocs = [], avant = null, blanc = true, remet = redresse(win, el);
    notes.forEach(function (o) {
      var k = null, c, pos = 0;
      styles.forEach(function (s) { if (s.p === o.p && !s.pose) k = s; });
      if (!k) { c = win.getComputedStyle(o.p); k = { p: o.p, c: c, fs: parseFloat(c.fontSize) || 16, maj: c.textTransform === "capitalize", seules: {} }; POLICE.forEach(function (x) { k[x] = c[x]; }); k.s = sensDe(c); k.trait = trait(win, o.p, el); if (k.trait && k.trait.seul && D.traits.indexOf(k.trait.e) < 0) D.traits.push(k.trait.e); k.fond = fondLettres(win, o.p, el); k.b = boite(win, o.p, D, k.s); styles.push(k); }
      o.k = k;
      var suite = [], q0, n0;
      o.b.forEach(function (b) {
        rg.setStart(o.n, pos); rg.setEnd(o.n, pos + b[0].length);
        var q = b[1] ? null : rg.getClientRects(), M = [b];
        if (q && q.length > 1 && dessous(cadre(q[0], k.s), cadre(q[q.length - 1], k.s)) && !lettrine(win, o.p, blocs, true)) M = tronque(o.n, pos, b[0], k, rg);
        else if (q && lettrine(win, o.p, blocs)) M = [[b[0].slice(0, n0 = (b[0].match(/^[^\p{L}\p{N}]*(?:\p{L}\p{M}*|\p{N})[^\p{L}\p{N}\p{M}]*/u) || [b[0]])[0].length), 0], [b[0].slice(n0), 0]].filter(function (x, j) { x.de = pos + (j ? n0 : 0); x.a = x.de + x[0].length; x.fige = !j; return x[0]; });      // la grande initiale d'un paragraphe (::first-letter) reste à sa place : elle paraît, mais ne bouge pas
        M.forEach(function (x) {
          suite.push(x); if (x[1]) return;
          if (M.length > 1) { rg.setStart(o.n, x.de); rg.setEnd(o.n, x.a); q = rg.getClientRects(); }
          q0 = null; [].forEach.call(q, function (z) { z = cadre(z, k.s); if (!q0 || z.z - z.a > q0.z - q0.a) q0 = z; }); x.k = k; if (!q0) return;
          x.debut = autreLigne(avant, q0); if (x.debut) k.b.n++; if (k.b.n < 2) x.k = ligneUne(k, styles);      // la première ligne peut avoir son allure à elle
          x.suite = !blanc && !ASIE.test(x[0]) && (x !== M[0] || suite.length > 1 || !x.debut && q0.a - avant.z < 0.12 * k.fs); avant = q0; blanc = false;      // la suite d'un même mot, dans une autre balise (« Ori<b>gami</b> ») ou après un trait d'union : il compte pour un seul
          x.L = lettres && !x.fige ? lettresDe(x[0]) : [x[0]];
          if (lettres) x.L.forEach(function (c, j) { x.k.seules[(x.k.maj && j ? "-" : "+") + c] = 0; });
        });
        pos += b[0].length;
        if (b[1]) blanc = true;
      });
      o.b = suite;
    });
    if (remet) remet();
    mesure(doc, notes, styles);
    var tous = []; notes.forEach(function (o) { o.b.forEach(function (b) { if (!b[1]) { b.r = tous.length; tous.push(b); } else b.r = tous.length - 1; }); });      // r : son rang parmi les mots (pour un blanc, celui du mot d'avant)
    var mot = -1;
    // le découpage lui-même. Une marge de moins d'un centième de pixel ne s'écrit pas : elle se reporte sur la lettre suivante (une ligne entière ne s'allonge jamais, ses mots ne passent pas à la ligne)
    var reste = 0, ecart = function (e, cote, x, k, bout) { reste += x || 0; if (Math.abs(reste) < 0.012 || (bout && reste > 0 && reste < 0.05)) return; e.style[cote] = (reste / k.fs).toFixed(4) + "em"; reste = 0; };
    notes.forEach(function (o) {
      // pendant que le texte est découpé, ses lignes sont tenues : elles ne se coupent que là où la page les coupait (les lettres, mises en boîtes, lui feraient faire d'autres choix).
      var t = doc.createElement("mep-tx"), k = o.k, coupe = function (x) {
        var e = doc.createElement("mep-m"); e.className = "mepl mepl-e"; if (x) e.textContent = x; else e.innerHTML = '<mep-l class="mepl mepl-z"></mep-l><mep-l class="mepl mepl-z"></mep-l>';      // pas d'espace (« peut-|être », une césure) : deux boîtes vides, et la coupure entre elles
        t.appendChild(e); k.b.c.push(e);
      }; t.className = "mepl"; reste = 0;
      o.b.forEach(function (b, i) {
        if (b[1]) {
          if (!tous[b.r + 1] || tous[b.r + 1].debut) { coupe(b[0]); return; }
          if (!k.trait || !k.trait.seul || !D.mots.length || /justify/.test(o.k.c.textAlign)) { t.appendChild(doc.createTextNode(b[0])); return; }
          var vide = doc.createElement("mep-m"); vide.className = "mepl"; vide.innerHTML = '<mep-l class="mepl"></mep-l>'; vide.firstChild.textContent = /^pre/.test(o.k.c.whiteSpace) ? b[0] : " "; souligne(vide.firstChild, k); if (k.pose) Object.assign(vide.style, k.pose);
          t.appendChild(vide); D.vides.push({ el: vide, m: D.mots[D.mots.length - 1] }); return;      // l'espace d'un texte souligné ou surligné : son bout de trait arrive avec les lettres
        }
        if (b.debut && i && !o.b[i - 1][1]) coupe("");
        var m = doc.createElement("mep-m"), M = { el: m, i: b.suite && mot >= 0 ? mot : ++mot, fs: b.k.fs, k: b.k, L: null, l: [] }, L = b.L || [b[0]];
        k = b.k; if (k.pose) Object.assign(m.style, k.pose);
        if (k.s === 3 && !TENUES.test(b[0])) m.style.direction = "ltr";      // un mot d'ici dans une ligne qui se lit de droite à gauche
        m.className = "mepl" + (b.fige ? " mepl-i" : ""); M.fige = b.fige; M.debut = b.debut;
        if (b.debut) reste = 0; else ecart(m, "marginInlineStart", b.av, k);
        L.forEach(function (x, j) {
          var l = doc.createElement("mep-l"), P = { el: l, i: D.lettres.length, m: M, t: x, fs: k.fs, blanc: VIDE.test(x), l0: k.seules[(k.maj && j ? "-" : "+") + x] || 0, fige: b.fige };
          l.className = m.className; l.textContent = x; P.n = l.firstChild;
          if (b.mg) { if (j) ecart(l, "marginInlineStart", b.mg[j], k); if (j === L.length - 1) ecart(l, "marginInlineEnd", b.mg[j + 1], k); }
          if (k.maj && j) l.style.textTransform = "none";
          souligne(l, k);
          m.appendChild(l); M.l.push(P); D.lettres.push(P);
        });
        t.appendChild(m); D.mots.push(M);
      });
      o.p.replaceChild(t, o.n); D.tx.push([t, o.n]);
    });
    D.blocs.forEach(function (x) { x.e.setAttribute("data-mepl", ""); }); D.traits.forEach(function (e) { e.setAttribute("data-mepl-t", ""); });
    places(D);
    // ce que le navigateur a quand même coupé ailleurs (Safari, quand la suite d'un titre « équilibré » ne dépasse que de peu) : on l'y force
    var faux = []; D.mots.forEach(function (m, i) { var a = D.mots[i - 1], x = m.k.b; if (!a || a.k.b !== x || a.fige || m.fige || faux.indexOf(x) >= 0) return; if (autreLigne({ a: a.x, h: a.y, b: a.y + a.h, s: a.s }, { a: m.x, h: m.y, b: m.y + m.h, s: m.s }) !== !!m.debut) faux.push(x); });
    if (faux.length) {
      faux.forEach(function (x) { x.c.forEach(function (e) { e.className = "mepl mepl-e mepl-r"; e.textContent = "\n"; }); });
      faux.forEach(function (x) { if (Math.abs(x.e[x.cote ? "offsetHeight" : "offsetWidth"] - x.l) > 1) { tient(x, { "min-inline-size": x.w }); } });      // une boîte à la taille de son texte garde sa largeur
      places(D);
    }
    encre(D); fonds(D);
    return D;
  }
  function boite(win, p, D, s) {       // la boîte dont les lignes portent ce texte : son bloc, ou l'élément découpé lui-même s'il est dans la ligne de quelqu'un d'autre
    var b = blocDe(win, p), x = null; if (!D.el.contains(b)) b = D.el;
    D.blocs.forEach(function (y) { if (y.e === b) x = y; });
    if (!x) { var c = win.getComputedStyle(b), v = deCote(s); D.blocs.push(x = { e: b, cote: v, l: v ? b.offsetHeight : b.offsetWidth, w: v ? c.height : c.width, h: c.height, coupee: /\d/.test(c.webkitLineClamp || ""), c: [], n: 0, un: premiere(win, b, c) }); }
    return x;
  }
  var ALLURE1 = POLICE.concat("color", "webkitTextFillColor");
  function premiere(win, b, c) {       // ce que sa première ligne a d'autre que les suivantes (::first-line), ou rien
    var f = win.getComputedStyle(b, "::first-line"), r = null; if (!f || !f.fontSize) return null;
    ALLURE1.forEach(function (x) { if (f[x] && c[x] && f[x] !== c[x]) (r = r || {})[x] = [c[x], f[x]]; }); return r;
  }
  function ligneUne(k, styles) {       // l'allure d'un mot de la première ligne : une boîte ne la reçoit pas d'elle-même
    if (!k.b.un) return k; if (k.k1) return k.k1;
    var n = Object.assign({}, k, { seules: {}, pose: {}, c: {} }); POLICE.concat("hyphens", "webkitHyphens", "hyphenateCharacter", "whiteSpace", "textOrientation").forEach(function (x) { n.c[x] = k.c[x]; });
    Object.keys(k.b.un).forEach(function (x) {
      var d = k.b.un[x], v = k.c[x] === d[0] ? d[1] : x === "fontSize" ? k.fs * parseFloat(d[1]) / parseFloat(d[0]) + "px" : null; if (v) n[x] = n.pose[x] = n.c[x] = v;
    });
    n.fs = parseFloat(n.fontSize) || k.fs; n.maj = n.textTransform === "capitalize"; styles.push(n); return k.k1 = n;
  }
  function tient(x, q) {               // pose des règles sur une boîte, le temps que son texte est découpé ; son attribut « style » lui reviendra tel quel
    if (x.st2 == null) x.st = x.e.getAttribute("style");
    for (var c in q) { x.e.style.setProperty(c, q[c], "important"); (x.tenu = x.tenu || {})[c] = q[c]; } x.st2 = x.e.getAttribute("style");
  }
  function rendBoite(x, garde) {       // garde : seulement ses règles posées, ses lignes restent tenues
    if (garde !== true) x.e.removeAttribute("data-mepl"); if (x.st2 == null) return;
    if (x.e.getAttribute("style") !== x.st2) Object.keys(x.tenu).forEach(function (c) { x.e.style.removeProperty(c); }); else if (x.st === null) x.e.removeAttribute("style"); else x.e.setAttribute("style", x.st);
    x.st2 = x.tenu = null;
  }
  function copieCachee(win, x, el) {   // un texte mis là pour les seuls lecteurs d'écran (les titres que le gabarit découpe déjà lui-même en ont un)
    if (x === el || x.offsetWidth > 1 && x.offsetHeight > 1 || !x.offsetParent) return false;
    var c = win.getComputedStyle(x); return /absolute|fixed/.test(c.position) && /hidden|clip/.test(c.overflowX + c.clipPath + c.clip) && !!x.textContent.trim();
  }
  /* Ce texte commence-t-il son paragraphe, et par une grande initiale ? Une seule réponse « oui » par paragraphe (voir : on ne fait que demander). */
  function blocDe(win, p) { while (p && p.parentElement && /^(inline|contents)$/.test(win.getComputedStyle(p).display)) p = p.parentElement; return p; }
  function lettrine(win, p, blocs, voir) {
    p = blocDe(win, p); if (!p || blocs.indexOf(p) >= 0) return false; if (!voir) blocs.push(p);
    var c = win.getComputedStyle(p), f = win.getComputedStyle(p, "::first-letter"); return !!f && !!f.fontSize && (/\d/.test(f.initialLetter || f.webkitInitialLetter || "") || f.cssFloat !== c.cssFloat && f.cssFloat !== "none" || Math.abs(parseFloat(f.fontSize) - parseFloat(c.fontSize)) > 1);
  }
  /* Un mot que la page coupe en deux (césure, adresse trop longue pour sa ligne) : ses morceaux, et le trait d'union que le navigateur y met. */
  function tronque(n, de, mot, k, rg) {
    var c = k.c, M = [], t = "", a = de, d = de, av = null, deux = false, L = lettresDe(mot), doc = n.ownerDocument, cv = null, seul = function (x) { try { cv = cv || doc.createElement("canvas").getContext("2d"); cv.font = [c.fontStyle, c.fontWeight, c.fontSize, c.fontFamily].join(" "); return cv.measureText(c.textTransform === "uppercase" ? x.toLocaleUpperCase() : x).width + (parseFloat(c.letterSpacing) || 0); } catch (e) { return 1e9; } };
    var clos = function (fini) {
      var trait = !fini && (/\u00ad$/.test(t) || (/auto/.test(c.hyphens || c.webkitHyphens || "") && (deux || av.z - av.a > seul(L[i - 1]) + 0.12 * (parseFloat(c.fontSize) || 16)))), h = (c.hyphenateCharacter || "").replace(/^["']|["']$/g, "");
      var m = [t + (trait ? h && h !== "auto" ? h : "-" : ""), 0]; m.de = d; m.a = a; M.push(m); t = ""; d = a;
    };
    for (var i = 0; i < L.length; i++) {
      rg.setStart(n, a); rg.setEnd(n, a + L[i].length); var q = rg.getClientRects(), r = q.length ? cadre(q[q.length - 1], k.s) : null;
      if (av && r && r.z > r.a && (k.s === 3 ? dessous(av, r) : r.a < av.a)) clos();
      if (r && r.z > r.a) { av = r; deux = q.length > 1; } t += L[i]; a += L[i].length;      // deux rectangles : la lettre, puis le trait d'union
    }
    clos(true); return M;
  }
  /* Ce que la police rapproche ou écarte d'elle-même entre deux lettres, ou entre une lettre et l'espace d'à côté : leur place dans le texte écrit d'un
     seul tenant, moins la largeur qu'elles ont chacune toute seule. Mesuré à part, dans un coin invisible où rien n'est tourné ni agrandi.
     → b.mg : ce qui manque devant chaque lettre d'un mot (et, en dernier, derrière lui) ; b.av : ce qui manque devant le mot. */
  function mesure(doc, notes, styles) {
    var safari = /Apple/.test(doc.defaultView.navigator.vendor || ""), large = function (e) { return e ? e.getBoundingClientRect().width : 0; };      // Safari arrondit au pixel la place d'une lettre dans son texte : on y mesure plutôt la largeur des débuts de ce texte
    var bo = doc.createElement("mep-k"), rg = doc.createRange(), fais = function (k, t, sans) {
      var e = doc.createElement("mep-l"); e.style.cssText = "all:initial;position:absolute;left:0;top:0;white-space:pre"; POLICE.forEach(function (x) { if (k[x]) e.style[x] = k[x]; });
      if (sans) e.style.textTransform = "none"; e.textContent = t; bo.appendChild(e); return e;
    };
    bo.style.cssText = "all:initial;position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;contain:strict;width:1px;height:1px"; bo.setAttribute("aria-hidden", "true");
    styles.forEach(function (k) { k.es = {}; Object.keys(k.seules).forEach(function (c) { var x = c.slice(1); k.es[c] = fais(k, k.maj && c[0] === "+" ? x.toLocaleUpperCase() : x, k.maj); }); k.sp = fais(k, " "); });      // « Initiales en majuscules » : la première lettre d'un mot est une capitale, les autres non
    var N = [], g = null; notes.forEach(function (o) { g = null; o.b.forEach(function (b) { if (!b[1] && (!g || g.k !== b.k)) N.push(g = { k: b.k, b: [] }); if (g) g.b.push(b); }); });
    N = N.filter(function (o) { return o.k.s !== 3 && !(deCote(o.k.s) && /upright/.test(o.k.c.textOrientation || "")); });      // lettre sous lettre, la police ne rapproche rien
    N.forEach(function (o) {
      var t = "", garde = /^(pre|pre-wrap|break-spaces)$/.test(o.k.c.whiteSpace);
      o.b.forEach(function (b) { if (b[1]) { var n = garde ? b[0].length : t ? 1 : 0; b.n = n; t += new Array(n + 1).join(" "); } else { b.de = t.length; t += b[0]; } });
      if (!safari) o.m = fais(o.k, t);
      else o.b.forEach(function (b) { if (b[1]) return; var d = ""; b.m1 = fais(o.k, t.slice(0, b.de + b[0].length)); b.ml = (b.L || [b[0]]).map(function (x) { d += x; return fais(o.k, d); }); });
    });
    doc.body.appendChild(bo);
    styles.forEach(function (k) { Object.keys(k.es).forEach(function (c) { k.seules[c] = large(k.es[c]); }); k.esp = large(k.sp); });
    N.forEach(function (o) {
      var n = o.m && o.m.firstChild, k = o.k, fin = null, blanc = 0;
      o.b.forEach(function (b) {
        if (b[1]) { blanc = b.n * k.esp; return; }
        var pos = b.de, g = [], r = null, L = b.L || [b[0]];
        if (safari) { var fw = large(b.m1), d = fw - large(b.ml[b.ml.length - 1]); g = b.ml.map(function (e, j) { return j ? d + large(e) - k.seules[(k.maj ? "-" : "+") + L[j]] : d; }); r = { right: fw }; b.m1 = b.ml = null; }      // une lettre commence là où finit le texte qui va jusqu'à elle, moins elle : ce que la police rapproche se voit alors devant la bonne lettre
        else L.forEach(function (x) { rg.setStart(n, pos); pos += x.length; rg.setEnd(n, pos); r = rg.getBoundingClientRect(); g.push(r.left); });
        b.av = fin == null ? 0 : g[0] - fin - blanc; fin = r.right; blanc = 0;
        if (L.length > 1) { b.mg = [0]; L.forEach(function (x, j) { b.mg.push((j === L.length - 1 ? r.right : g[j + 1]) - g[j] - k.seules[(k.maj && j ? "-" : "+") + x]); }); }
      });
    });
    styles.forEach(function (k) { k.es = k.sp = null; });
    bo.remove();
  }
  /* Ce que les lettres dépassent de leur ligne, en haut et en bas (em) : l'encre vraie de la police, pas la hauteur qu'elle réserve. */
  function depasse(D) {
    var c = null, h = 0, b = 0; try { c = D.el.ownerDocument.createElement("canvas").getContext("2d"); } catch (e) {}
    D.mots.forEach(function (m) {
      if (m.fige) return;
      var k = m.k.c, t = m.l.map(function (p) { return p.t; }).join(""), x, base; if (!c) return;
      if (k.textTransform === "uppercase") t = t.toLocaleUpperCase();
      c.font = [k.fontStyle, k.fontWeight, k.fontSize, k.fontFamily].join(" "); x = c.measureText(t); if (x.fontBoundingBoxAscent == null) { h = b = 0.2; return; }
      base = (m.h - x.fontBoundingBoxAscent - x.fontBoundingBoxDescent) / 2 + x.fontBoundingBoxAscent;      // la hauteur de la ligne d'écriture dans la boîte du mot
      h = Math.max(h, (x.actualBoundingBoxAscent - base) / m.fs); b = Math.max(b, (x.actualBoundingBoxDescent - (m.h - base)) / m.fs);
      if (m.k.trait && /underline/.test(m.k.trait.s.textDecorationLine)) b = Math.max(b, (base + (parseFloat(k.textUnderlineOffset) || 0.12 * m.fs) + 2.5 * (parseFloat(m.k.trait.s.textDecorationThickness) || 0.06 * m.fs) - m.h) / m.fs);      // et son trait
    });
    return [h + 0.03, b + 0.03];
  }
  function souligne(l, k) { if (k.trait) Object.assign(l.style, k.trait.s); }
  function trait(win, p, el) {         // un texte souligné : chaque lettre porte son bout de trait (un trait ne descend pas dans une boîte). seul : celui de la page peut se cacher pendant ce temps
    for (; p && p.nodeType === 1; p = p.parentElement) {
      var c = win.getComputedStyle(p), l = c.textDecorationLine;
      if (l && l !== "none") return { e: p, seul: el.contains(p), s: { textDecorationLine: l, textDecorationStyle: c.textDecorationStyle, textDecorationColor: c.textDecorationColor, textDecorationThickness: c.textDecorationThickness } };
      if (!/^(inline|block|list-item)$/.test(c.display) || c.cssFloat !== "none" || /absolute|fixed/.test(c.position)) return null;
    }
    return null;
  }
  function fondLettres(win, p, el) {   // un dégradé ou une image à travers les lettres (« Fond visible seulement à travers les lettres »)
    for (; p && p.nodeType === 1; p = p.parentElement) {
      var c = win.getComputedStyle(p);
      if (/text/.test(c.webkitBackgroundClip || c.backgroundClip || "")) return { e: p, c: c };
      if (p === el || p.contains(el)) return null;
    }
    return null;
  }
  function places(D) {                 // la place de chaque mot et de chaque lettre, et sa ligne : x, y, w, h vus depuis la ligne (deCote), X, Y, W, H dans la page
    var o = ou(D.el), L = null, k = 0; D.lignes = [];
    var met = function (p, X, Y, e, s) {
      var W = e.offsetWidth, H = e.offsetHeight, v = deCote(s); p.X = X; p.Y = Y; p.W = W; p.H = H; p.s = s;
      p.x = s === 1 ? Y : s === 2 ? -Y - H : X; p.y = s === 1 ? -X - W : s === 2 ? X : Y; p.w = v ? H : W; p.h = v ? W : H;
    };
    D.mots.forEach(function (m) {
      var a = ou(m.el); met(m, a[0] - o[0], a[1] - o[1], m.el, m.k.s);
      if (!L || m.debut) { L = { i: D.lignes.length, x: 1e9, y: 1e9, d: -1e9, b: -1e9, X: 1e9, Y: 1e9, D: -1e9, B: -1e9, mots: [] }; D.lignes.push(L); }
      L.mots.push(m); m.L = L; L.x = Math.min(L.x, m.x); L.y = Math.min(L.y, m.y); L.d = Math.max(L.d, m.x + m.w); L.b = Math.max(L.b, m.y + m.h); L.X = Math.min(L.X, m.X); L.Y = Math.min(L.Y, m.Y); L.D = Math.max(L.D, m.X + m.W); L.B = Math.max(L.B, m.Y + m.H);
      m.l.forEach(function (p) { p.L = L; met(p, m.X + p.el.offsetLeft, m.Y + p.el.offsetTop, p.el, m.s); });
    });
    D.lignes.forEach(function (l) { l.w = l.d - l.x; l.h = l.b - l.y; l.cx = l.x + l.w / 2; });
    D.lettres.forEach(function (p) { p.u = p.L.w ? (p.x + p.w / 2 - p.L.x) / p.L.w : 0.5; if (!p.blanc) p.i = k++; });
    D.mots.forEach(function (m) { m.u = m.L.w ? (m.x + m.w / 2 - m.L.x) / m.L.w : 0.5; });
    D.lettres.forEach(function (p) { p.part = k > 1 ? p.i / (k - 1) : 0; }); D.mots.forEach(function (m) { var n = D.mots[D.mots.length - 1].i; m.part = n ? m.i / n : 0; });
  }
  /* Ce que l'encre d'une lettre dépasse de sa boîte (em) : la barre d'un grand T, la boucle d'un f, dans une police manuscrite. Safari donne à une lettre qui bouge
     une image de la taille de sa boîte et perd ce qui en sort ; un contour invisible agrandit cette image, sans rien déplacer ni allonger la page. */
  function encre(D) {
    var safari = /Apple/.test(D.el.ownerDocument.defaultView.navigator.vendor || ""), c = null, vus = {}; try { c = D.el.ownerDocument.createElement("canvas").getContext("2d"); } catch (e) {} if (!c) return;
    D.lettres.forEach(function (p) {
      if (p.fige || p.blanc) return; var k = p.m.k.c, j = p.m.l.indexOf(p), t = k.textTransform === "uppercase" || k.textTransform === "capitalize" && !j ? p.t.toLocaleUpperCase() : p.t, f = [k.fontStyle, k.fontWeight, k.fontSize, k.fontFamily].join(" "), cle = f + "|" + t, e = vus[cle];
      if (e == null) {
        c.font = f; var x = c.measureText(t), fa = x.fontBoundingBoxAscent, fd = x.fontBoundingBoxDescent, H = deCote(p.s) ? p.w : p.h, ls = parseFloat(k.letterSpacing) || 0, base = fa == null ? 0 : (H - fa - fd) / 2 + fa;
        e = Math.max(x.actualBoundingBoxLeft, x.actualBoundingBoxRight - x.width - Math.min(0, ls), fa == null ? 0 : x.actualBoundingBoxAscent - base, fa == null ? 0 : x.actualBoundingBoxDescent - (H - base)) / p.fs || 0;
        if (k.fontStyle !== "normal") e = Math.max(e, 0) + 0.15; e = vus[cle] = e > 0.01 ? Math.min(4, e + 0.06 + (parseFloat(k.webkitTextStrokeWidth) || 0) / p.fs) : 0;
      }
      if (e) { p.enc = e; if (safari) p.el.style.outline = e.toFixed(3) + "em solid transparent"; }
    });
  }
  function fonds(D) {                  // un dégradé à travers les lettres : chacune en porte sa part
    D.lettres.forEach(function (p) {
      var f = p.m.k.fond; if (!f) return;
      var a = ou(p.el), b = ou(f.e), W = f.e.clientWidth || f.e.offsetWidth, H = f.e.clientHeight || f.e.offsetHeight, x = a[0] - b[0] - (f.e.clientLeft || 0), y = a[1] - b[1] - (f.e.clientTop || 0), s = p.el.style, q = Math.max(0.16, p.enc || 0) * p.fs;
      var T = [], Q = [], im = decoupeA(f.c.backgroundImage, ","), ts = decoupeA(f.c.backgroundSize, ","), ps = decoupeA(f.c.backgroundPosition, ",");
      im.forEach(function (z, i) {
        var t = (ts[i % ts.length] || "auto").trim().split(/\s+/), v = (ps[i % ps.length] || "0% 0%").trim().split(/\s+/), cote = function (c, plein) { return /%$/.test(c || "") ? plein * parseFloat(c) / 100 : /px$/.test(c || "") ? parseFloat(c) : plein; };
        var l = t[0] === "cover" || t[0] === "contain" ? W : cote(t[0], W), h = t[0] === "cover" || t[0] === "contain" ? H : cote(t[1], H), place = function (c, plein, im_) { return /%$/.test(c || "") ? (plein - im_) * parseFloat(c) / 100 : parseFloat(c) || 0; };
        T.push(t[0] === "cover" || t[0] === "contain" ? t[0] === "cover" && W > H ? px(l) + " auto" : "auto " + px(h) : px(l) + " " + px(h)); Q.push(px(place(v[0], W, l) - x + q) + " " + px(place(v[1], H, h) - y + q));
      });
      s.backgroundImage = f.c.backgroundImage; s.backgroundColor = f.c.backgroundColor; s.backgroundSize = T.join(","); s.backgroundPosition = Q.join(","); s.backgroundRepeat = f.c.backgroundRepeat; s.webkitBackgroundClip = "text"; s.backgroundClip = "text";
      s.padding = px(q); s.marginBlockStart = s.marginBlockEnd = px(-q); ["marginInlineStart", "marginInlineEnd"].forEach(function (c) { s[c] = "calc(" + (s[c] || "0px") + " - " + px(q) + ")"; });      // de la place autour : une lettre penchée dépasse de sa boîte
    });
  }
  function decoupeA(t, c) { var r = [], n = 0, d = 0, i; t = String(t || ""); for (i = 0; i < t.length; i++) { if (t[i] === "(") n++; else if (t[i] === ")") n--; else if (t[i] === c && !n) { r.push(t.slice(d, i)); d = i + 1; } } r.push(t.slice(d)); return r; }
  function recolle(D) {                // le texte de la page revient tel quel
    if (!D) return;
    D.tx.forEach(function (x) { if (x[0].parentNode) x[0].parentNode.replaceChild(x[1], x[0]); }); D.blocs.forEach(rendBoite); D.traits.forEach(function (e) { e.removeAttribute("data-mepl-t"); });
    if (D.lu) D.lu.remove();
  }
  function aLire(D) {                  // le texte entier pour les lecteurs d'écran, tant qu'il reste découpé
    var h = D.el, doc = h.ownerDocument, k;
    while (h.children.length === 1 && !/^mep-/i.test(h.firstElementChild.tagName) && !h.querySelector(":scope>mep-tx")) h = h.firstElementChild;
    if (h.querySelector("a[href],button,input,[tabindex]") || D.tx.every(function (x) { return x[0].closest('[aria-hidden="true"]'); })) return;      // des liens dedans : ils doivent rester atteignables ; déjà caché aux lecteurs d'écran : il y en a une
    k = doc.createElement("mep-k"); k.className = "mepl"; k.textContent = D.tx.map(function (x) { return x[1].data; }).join(" ").replace(/\s+/g, " ").trim();
    D.mots.forEach(function (m) { m.el.setAttribute("aria-hidden", "true"); });
    h.appendChild(k); D.lu = k;
  }

  /* ---------- l'ordre dans lequel les morceaux partent ---------- */
  function ordre(P, v) {               // pose p.q : le rang de départ de chaque morceau ; rend le dernier rang
    var cles = [], n, rang = {}, j;
    P.forEach(function (p) { var c = v.par === "g" ? p.L.i : v.par === "m" ? (p.m || p).i : p.i; p.c = c; if (rang[c] === undefined) { rang[c] = cles.length; cles.push(c); } });
    n = cles.length;
    var alea = null; if (v.ord === "hasard") { var r = hasard((v.g || 1) * 99991), t; alea = cles.map(function (c, i) { return i; }); for (j = n - 1; j > 0; j--) { var h = Math.floor(r() * (j + 1)); t = alea[j]; alea[j] = alea[h]; alea[h] = t; } }
    P.forEach(function (p) { var i = rang[p.c], m = (n - 1) / 2; p.q = v.ord === "fin" ? n - 1 - i : v.ord === "centre" ? Math.abs(i - m) : v.ord === "bords" ? m - Math.abs(i - m) : alea ? alea[i] : i; });
    return Math.max.apply(null, P.map(function (p) { return p.q; }).concat(0));
  }
  function anime(el, im, o) { try { return el.animate(im, o); } catch (e) { try { return el.animate(im, Object.assign({}, o, { easing: RESSORT })); } catch (e2) { return null; } } }      // « rebondit » (linear()) : les anciens navigateurs prennent la courbe d'avant
  var SIGNES = { maj: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", min: "abcdefghijklmnopqrstuvwxyz", num: "0123456789", aut: "#%&@§*+=?!/<>" };
  function autreSigne(c, r) { var s = /[0-9]/.test(c) ? SIGNES.num : c !== c.toLowerCase() ? SIGNES.maj : c !== c.toUpperCase() ? SIGNES.min : SIGNES.aut; return s[Math.floor(r() * s.length)]; }

  /* ---------- un texte qui bouge ----------
     v : ses réglages ; fini : appelé quand plus rien ne bouge et que le texte est revenu tel quel. */
  function Texte(el, v, fini) {
    var doc = el.ownerDocument, win = doc.defaultView, T = { el: el, v: v, D: null, vu: true, anims: [], boucles: [], mort: false }, D = null, raf = 0, image = win.requestAnimationFrame.bind(win), heure = function () { return win.performance.now(); };
    var S = v.s && SOURIS[v.s.t] ? v.s : null, F = v.d && DEFILE[v.d.t] ? v.d : null, B = v.b && SANSFIN[v.b.t] ? v.b : null, E = v.e && ARRIVEES[v.e.t] ? v.e : null;
    T.dure = !!(S || F || B); T.arrivee = !!E;
    var parMots = function (x) { return !x || x.par === "m" || x.par === "g"; };
    var entiers = function (x, M) { return parMots(x) && !(M && (M.js || M.r)); };      // assez de découper en mots ? Pas pour ce qui change les lettres elles-mêmes
    var morceaux = function (x, lettres) { return (parMots(x) && !lettres ? D.mots : D.lettres).filter(function (p) { return !p.blanc; }); };
    var outils = function (x) {
      var b = el.getBoundingClientRect(), large = doc.documentElement.clientWidth, cs = (x.cs && x.cs.length ? x.cs : x.c ? [x.c] : ["var(--mep-c3,#9781ff)", "var(--mep-c5,#ed11ff)"]), o = { fs: 16, cs: cs, coul: "currentColor", r: hasard((x.g || 1) * 31), t: 0 };
      o.fs = D.mots.length ? D.mots[0].fs : 16;
      o.coul = D.mots.length ? win.getComputedStyle(D.mots[0].el).color : "currentColor";
      o.om = D.mots.length ? win.getComputedStyle(D.mots[0].el).textShadow : "none";
      o.ombre = function (t) { return o.om && o.om !== "none" ? t ? t + "," + o.om : o.om : t || "none"; };      // l'ombre que le texte a déjà reste là
      o.cote = function (p, d) { var g = b.left + p.X, dr = large - (g + p.W), m = d * p.fs; return (m < 0 ? Math.max(m, Math.min(0, -g)) : Math.min(m, Math.max(0, dr))) / p.fs; };      // en em ; la lettre ne sort pas de la page (elle y ferait paraître une barre de défilement)
      o.bord = function (p, d) { return deCote(p.s) ? d : o.cote(p, d); };
      o.joue = function (p, im, q) { return anime(p.el, tourneIm(im, p.s, function (x) { var m = /^(-?[\d.]+)(em|px)$/.exec(x); return m ? em(o.cote(p, m[1] / (m[2] === "px" ? p.fs : 1))) : x; }), q); };
      o.dx = function (p, d) { return em(o.bord(p, d)); };
      return o;
    };
    var alea = function (x, p) { var r = hasard(((x.g || 1) * 7919 + (p.i + 1) * 104729) >>> 0); r(); return r; };

    /* ----- découper, puis tout mettre en route ----- */
    T.part = function (sansArrivee, deja) {      // deja : ce qui a déjà été joué (ms), quand le texte est redécoupé en cours de route
      if (T.mort || D) return;
      T.t0 = heure() - (deja || 0);
      D = T.D = decoupe(el, !(entiers(E, E && ARRIVEES[E.t]) && entiers(S, S && SOURIS[S.t]) && parMots(B) && parMots(F)));
      if (!D) { if (fini) fini(T); return; }
      T.large = T.taille();
      if (T.dure) aLire(D);
      D.lettres.concat(D.mots).forEach(function (p) { var r = alea(S || F || B || E, p); p.z = r() * 2 - 1; p.z2 = r() * 2 - 1; p.z3 = r() * 2 - 1; });
      if (B && !B.survol) boucle(deja);
      if (E && !sansArrivee) arrive(deja); else calme();
      if (S || F) suis();
    };
    T.taille = function () { return D && D.mots.length && deCote(D.mots[0].s) ? el.offsetHeight : el.offsetWidth; };      // la place qu'ont ses lignes
    T.lache = function () { if (D) D.blocs.forEach(rendBoite); };      // ses lignes se refont d'elles-mêmes, en attendant qu'on le redécoupe
    T.repose = function () { T.encours = T.arrive; T.defait(); };      // le texte revient tel quel, le temps qu'on touche à la page…
    T.reprend = function () { if (T.encours || T.dure) T.part(!T.encours, heure() - T.t0); };      // … puis tout reprend où ça en était
    var calme = function () {            // l'arrivée est finie (ou il n'y en a pas)
      T.arrive = false; if (T.pose) T.pose();
      if (!T.dure) { T.defait(); if (fini) fini(T); return; }
      if (D) { var o = F && DEFILE[F.t].o || S && SOURIS[S.t].o || B && SANSFIN[B.t].o || ""; (parMots(F || S || B) ? D.mots : D.lettres).forEach(function (p) { origine(p, o); }); }
    };
    var arrive = function (deja) {
      var M = ARRIVEES[E.t], k = (E.k == null ? 100 : E.k) / 100, P, o = outils(E), n, pas, dur = E.dur * 1000, fin = 0, dernier = null, hb;
      if (M.ligne) E = Object.assign({}, E, { par: "g" });
      P = morceaux(E, M.q || M.ligne || M.js);
      n = ordre(P, E); pas = E.fixe ? E.ecart : Math.min(E.ecart, 2600 / Math.max(1, n));      // un long texte ne met pas une minute à arriver, sauf si on l'a demandé
      if (M.q) {                         // la fenêtre de chaque mot : sa ligne, et ce que ses lettres en dépassent (accents, jambages)
        hb = depasse(D); o.cache = "calc(100% + " + em(hb[0] + hb[1] + 0.02) + ")";
        D.mots.forEach(function (m) { if (m.fige) return; m.el.classList.add(deCote(m.s) ? "mepl-q" + m.s : "mepl-q"); m.el.style.setProperty("--mepl-h", em(hb[0])); m.el.style.setProperty("--mepl-b", em(hb[1])); var c = m.l.reduce(function (r, p) { return Math.max(r, p.enc || 0); }, 0); if (c > 1) m.el.style.setProperty("--mepl-c", em(-c - 0.2)); });
      }
      T.arrive = true;
      D.blocs.forEach(function (x) { if (x.coupee) tient(x, { height: x.h, "-webkit-line-clamp": "none", "line-clamp": "none" }); });      // « Lignes montrées » : ses « … » attendent la fin
      P.forEach(function (p) {
        var r = alea(E, p), z = function () { return r() * 2 - 1; }, im, a, d = (E.del || 0) * 1000 + p.q * pas, ori = typeof M.o === "function" ? M.o(p) : M.o;
        if (M.r && p.t) { var s = "", j; for (j = 0; j < M.r; j++) s += (j ? "\n" : "") + (VIDE.test(p.t) ? " " : autreSigne(p.t, r)); p.el.setAttribute("data-r", s); }
        im = p.fige || p.m && p.m.fige ? [{ opacity: 0 }, {}] : M.f(k, p, z, r, o);
        if (ori) origine(p, ori);
        a = o.joue(p, im, { duration: dur, delay: d, easing: E.ease || DOUX, fill: "backwards" });
        if (!a) return;
        T.anims.push(a); if (d + dur >= fin) { fin = d + dur; dernier = a; }
      });
      D.vides.forEach(function (x) { var l = x.m.l[x.m.l.length - 1], q = x.m.q != null && P[0] && !P[0].m ? x.m.q : l.q, a = anime(x.el, [{ opacity: 0 }, {}], { duration: Math.min(300, dur), delay: (E.del || 0) * 1000 + (q || 0) * pas + (M.ligne ? dur / 2 : dur * 0.35), easing: "linear", fill: "backwards" }); if (a) T.anims.push(a); });
      if (M.ligne) D.lignes.forEach(function (L) { var b = barre(L, E, o), d = (E.del || 0) * 1000 + (L.mots[0].l[0].q || 0) * pas, a = anime(b, tourneIm([{ clipPath: "inset(0 100% 0 0)", easing: "cubic-bezier(.7,0,.2,1)" }, { clipPath: "inset(0 0 0 0)", offset: 0.5, easing: "cubic-bezier(.7,0,.2,1)" }, { clipPath: "inset(0 0 0 100%)" }], L.mots[0].s), { duration: dur, delay: d, easing: "linear", fill: "both" }); if (a) T.anims.push(a); });
      if (M.js) { P.forEach(function (p) { largeur(p); p.d0 = (E.del || 0) * 1000 + p.q * pas; p.rr = alea(E, p); }); T.signes = { P: P, dur: dur, t0: heure(), n: -1 }; reveille(); }
      var finit = function () { if (T.mort || !T.arrive) return; T.signes = null; T.anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); T.anims = []; D.mots.forEach(function (m) { m.el.classList.remove("mepl-q", "mepl-q1", "mepl-q2"); }); D.lettres.forEach(function (p) { p.el.removeAttribute("data-r"); p.el.style.inlineSize = p.el.style.textAlign = ""; if (p.n.data !== p.t) p.n.data = p.t; }); (D.barres || []).forEach(function (b) { b.remove(); }); D.barres = null; D.blocs.forEach(function (x) { if (x.coupee) rendBoite(x, true); }); calme(); };
      T.fin = fin;
      if (!dernier || deja >= fin) { finit(); return; }
      if (deja) { T.anims.forEach(function (a) { a.currentTime = deja; }); if (T.signes) T.signes.t0 -= deja; }
      if (E.sac) horloge(T.anims, E.sac, fin, finit, deja); else dernier.onfinish = finit;
    };
    var barre = function (L, x, o) {     // la bande de couleur qui découvre une ligne
      var b = doc.createElement("mep-n"), m = L.mots[0], g = 0.08 * m.fs, v = deCote(m.s) ? g : 0, h = g - v; b.className = "mepl";
      b.style.cssText = "left:" + px(L.X - m.X - h) + ";top:" + px(L.Y - m.Y - v) + ";width:" + px(L.D - L.X + 2 * h) + ";height:" + px(L.B - L.Y + 2 * v) + ";background:" + (x.c || o.cs[0]);
      m.el.appendChild(b); (D.barres = D.barres || []).push(b); return b;
    };
    var largeur = function (p) { p.el.style.inlineSize = ((p.l0 || p.w) / p.fs).toFixed(3) + "em"; p.el.style.textAlign = "center"; };      // la lettre garde sa largeur pendant que les signes défilent
    var boucle = function (deja) {
      var M = SANSFIN[B.t], k = (B.k == null ? 100 : B.k) / 100, P = morceaux(B), o = outils(B), T1 = B.dur * 1000, rep = Math.max(0, Math.min(90, B.repos || 0)) / 100;
      P.forEach(function (p) {
        var r = alea(B, p), z = function () { return r() * 2 - 1; }, im = M.f(k, p, z, r, o), T0 = M.v ? T1 * (1 + (r() - 0.5) * M.v) : T1, i = B.par === "g" ? p.L.i : p.i, ph, ps = B.pas, gros = parMots(B) ? M.seq ? 2.5 : 2 : 1;      // ps : le retard de chacune sur celle d'avant (ms), s'il est réglé
        ph = M.seq ? -i * (ps != null ? ps : M.seq * 1000 * gros) / T0 : M.h && ps == null ? r() : i * (ps != null ? ps / T0 : (M.ph || 0) * gros);
        im.forEach(function (x, j) { if (x.offset == null) x.offset = im.length > 1 ? j / (im.length - 1) : 0; });
        if (rep) { im.forEach(function (x, j) { im[j] = Object.assign({}, x, { offset: x.offset * (1 - rep) }); }); im.push(Object.assign({}, im[im.length - 1], { offset: 1 })); }
        if (M.o) origine(p, M.o);
        ["transform", ""].forEach(function (q) {      // la transformation s'ajoute à celle de l'objet ; le reste remplace
          var I = im.map(function (x) { var y = {}, c, a = false; for (c in x) if (c === "offset" || c === "easing") y[c] = x[c]; else if ((c === "transform") === (q === "transform")) { y[c] = x[c]; a = true; } return a ? y : null; }).filter(Boolean);
          if (I.length < 2) return;
          var a = o.joue(p, I, { duration: T0, iterations: Infinity, delay: 0, easing: "linear", composite: q ? "add" : "replace" });
          if (!a) return;
          try { if (M.seq) a.effect.updateTiming({ delay: (T.arrivee ? 0 : 400) - ph * T0 }); else a.currentTime = (((ph % 1) + 1) % 1) * T0; } catch (e) {}      // l'un après l'autre : chacun attend son tour ; sinon, ils sont déjà en route
          if (deja) a.currentTime = (a.currentTime || 0) + deja;
          if (!T.vu) a.pause();
          T.boucles.push(a);
        });
      });
      if (B.sac) horloge(T.boucles, B.sac, Infinity, null);
    };
    var sansBoucle = function () { T.boucles.forEach(function (a) { try { a.cancel(); } catch (e) {} }); T.boucles = []; T.h = (T.h || []).filter(function (h) { return h.fin !== Infinity; }); };

    /* ----- « image par image » : les animations avancent par à-coups, à notre montre ----- */
    var horloge = function (A, n, fin, apres, deja) { deja = deja || 0; A.forEach(function (a) { a.pause(); }); (T.h = T.h || []).push({ A: A, n: n, t: deja, fin: fin, apres: apres, d: A.map(function (a) { return (a.currentTime || 0) - deja; }), vu: -1 }); reveille(); };
    var tic = function (t) {
      raf = 0; if (T.mort || !D) return;
      var dt = Math.min(64, t - (T.t || t)), encore = false; T.t = t;
      (T.h || []).slice().forEach(function (h) {
        if (!T.vu && h.fin === Infinity) return;
        h.t += dt; var i = Math.floor(h.t / 1000 * h.n);
        if (i !== h.vu) { h.vu = i; h.A.forEach(function (a, j) { try { a.currentTime = h.d[j] + i * 1000 / h.n; } catch (e) {} }); }
        if (h.t >= h.fin) { T.h.splice(T.h.indexOf(h), 1); if (h.apres) h.apres(); } else encore = true;
      });
      if (T.mort || !D) return;
      if (T.signes) { signes(t); encore = true; }
      if ((S || F) && T.suit && T.suit(t, dt)) encore = true;
      if (encore) reveille(); else T.t = 0;
    };
    var reveille = function () { if (!raf && !T.mort) raf = image(tic); };
    var signes = function (t) {          // les lettres passent par d'autres avant de trouver la leur
      var x = T.signes, i = Math.floor((t - x.t0) / 55); if (i === x.n) return; x.n = i;
      x.P.forEach(function (p) { var q = t - x.t0 - p.d0, c = q >= x.dur || p.blanc ? p.t : q < 0 ? p.t : p.rr() < 0.25 && q > x.dur * 0.6 ? p.t : autreSigne(p.t, p.rr); if (p.n.data !== c) p.n.data = c; });
    };

    /* ----- la souris et le défilement : chaque lettre a une place visée, qu'elle rejoint comme un ressort ----- */
    var suis = function () {
      var Ms = S && SOURIS[S.t], Mf = F && DEFILE[F.t], ks = S ? (S.k == null ? 100 : S.k) / 100 : 0, kf = F ? (F.k == null ? 100 : F.k) / 100 : 0;
      var Ps = S ? morceaux(S, Ms.js) : [], Pf = F ? morceaux(F) : [], os = S && outils(S), of = F && outils(F), fs = D.mots.length ? D.mots[0].fs : 16, rayon = S ? (S.ray || 100) / 100 * Math.max(70, 1.9 * fs) : 0;
      var Q = [], centres = null, yc = 0, xc = 0, base = null, vise = null, dedans = false, vit = 0, y0 = null, prog = 0.5, C0 = ["x", "y", "r", "s", "sy", "sk", "o", "c"], repos = { x: 0, y: 0, r: 0, s: 1, sy: 1, sk: 0, o: 1, c: 0 };
      Ps.concat(Pf).forEach(function (p) { if (Q.indexOf(p) >= 0) return; Q.push(p); p.va = {}; p.et = {}; p.vi = {}; C0.forEach(function (c) { p.et[c] = p.va[c] = repos[c]; p.vi[c] = 0; }); });
      if (S && S.t === "allume") { base = rgb(win.getComputedStyle(Ps[0] ? Ps[0].el : el).color); vise = rgb(vraieCouleur(doc, S.c || "var(--mep-c3,#9781ff)", el)); }
      var ecris = function (p) {
        var e = p.et, s = p.el.style, v = deCote(p.s), g = [e.x, e.y], k = [Math.max(0, e.s).toFixed(3), Math.max(0, e.s * e.sy).toFixed(3)], q = p.s === 1 ? 1 : -1;
        if (v) { g = [-q * e.y, q * e.x]; k.reverse(); }
        s.translate = e.x || e.y ? em(g[0]) + " " + em(g[1]) : ""; s.rotate = e.r ? dg(e.r) : ""; s.scale = e.s !== 1 || e.sy !== 1 ? k.join(" ") : "";
        s.transform = !e.sk ? "" : v ? "rotate(" + 90 * q + "deg) skewX(" + dg(e.sk) + ") rotate(" + -90 * q + "deg)" : "skewX(" + dg(e.sk) + ")";
        s.opacity = e.o < 0.999 ? Math.max(0, e.o).toFixed(3) : "";
        if (base && vise) s.color = e.c > 0.01 ? "rgb(" + base.map(function (b, j) { return Math.round(b + (vise[j] - b) * Math.min(1, e.c)); }).join(",") + ")" : "";
      };
      var mesureC = function () { centres = Ps.map(function (p) { var r = p.el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); yc = win.pageYOffset; xc = win.pageXOffset; };
      T.souris = null;                   // { x, y } dans la fenêtre, ou rien
      T.passe = function (x, y, sur) {   // la souris est là (ou s'en va : rien)
        T.souris = x == null ? null : { x: x, y: y }; dedans = !!sur; if (!centres) mesureC(); reveille();
      };
      T.oublie = function () { centres = null; };
      T.defile = function (q, v) { prog = q; vit = v || 0; reveille(); };
      var allure = 0, montre = {}, parti = false;
      T.suit = function (t, dt) {
        var bouge = false, n = Math.max(1, Math.min(4, Math.round(dt / 16.7))), j, m = T.souris;
        os && (os.t = t); of && (of.t = t);
        allure += (vit - allure) * 0.25; vit *= Math.pow(0.86, n); if (Math.abs(allure) < 0.004) allure = 0;
        Q.forEach(function (p) { C0.forEach(function (c) { p.va[c] = repos[c]; }); });
        if (S) Ps.forEach(function (p, i) {
          var a = 0, dx = 0, dy = 0, r;
          if (m && centres) { dx = centres[i][0] - (win.pageXOffset - xc) - m.x; dy = centres[i][1] - (win.pageYOffset - yc) - m.y; var d = Math.sqrt(dx * dx + dy * dy); a = Ms.tout ? (dedans ? 1 : 0) : Math.max(0, 1 - d / rayon); if (Ms.coup || Ms.js) { var pr = d < Math.max(0.55 * p.fs, p.w / 2 + 4); if (pr && !p.pres) touche(p); p.pres = pr; } }
          else p.pres = false;
          if (!a || !Ms.f) return;
          if (Ms.vif) bouge = true;
          if (deCote(p.s)) { r = dx; dx = p.s === 1 ? dy : -dy; dy = p.s === 1 ? -r : r; }
          r = Ms.f(ks, a, dx / p.fs, dy / p.fs, p, os); for (var c in r) p.va[c] = r[c];
        });
        if (F) Pf.forEach(function (p) { var r = Mf.f(kf, prog, allure, p, of), c; for (c in r) { if (c === "s" || c === "sy" || c === "o") p.va[c] *= r[c]; else p.va[c] += r[c]; } });
        Q.forEach(function (p) {
          var change = false, sec = F && !Mf.r && !S;
          C0.forEach(function (c) {
            var v0 = p.va[c], x = p.et[c];
            if (sec) { if (Math.abs(v0 - x) > 0.0005) { p.et[c] = v0; change = true; } return; }
            if (x === v0 && !p.vi[c]) return;
            for (j = 0; j < n; j++) { p.vi[c] = (p.vi[c] + (v0 - x) * (c === "c" || c === "o" ? 0.2 : 0.14)) * (c === "c" || c === "o" ? 0.55 : 0.74); x += p.vi[c]; }
            if (Math.abs(x - v0) < (c === "r" || c === "sk" ? 0.05 : 0.0015) && Math.abs(p.vi[c]) < (c === "r" || c === "sk" ? 0.05 : 0.0015)) { x = v0; p.vi[c] = 0; }
            p.et[c] = x; change = true;
          });
          if (change) { ecris(p); bouge = true; }
        });
        return bouge || allure !== 0 || Math.abs(vit) > 0.01 || parti;
      };
      var touche = function (p) {          // la souris vient de passer sur cette lettre : un coup, et elle revient
        if (Ms.js) { if (p.br) return; p.br = 1; largeur(p); var n0 = 0, r = Math.random, h = win.setInterval(function () { if (T.mort || !p.el.isConnected || ++n0 > 7 * Math.max(0.4, ks)) { win.clearInterval(h); p.n && (p.n.data = p.t); p.el.style.inlineSize = p.el.style.textAlign = ""; p.br = 0; return; } if (p.n) p.n.data = autreSigne(p.t, r); }, 55); return; }
        if (p.coup && p.coup.playState === "running") return;
        var c = Ms.coup(ks); p.coup = os.joue(p, c[0], { duration: c[1], easing: "linear" });
      };
      reveille();
    };

    T.visible = function (oui) {         // hors de l'écran, rien ne tourne pour rien
      if (oui === T.vu) return; T.vu = oui;
      if (!(B && B.sac)) T.boucles.forEach(function (a) { try { if (oui) a.play(); else a.pause(); } catch (e) {} }); else if (oui) reveille();
    };
    T.survole = function (oui) { if (!B || !B.survol || !D) return; if (oui && !T.boucles.length) boucle(); else if (!oui) sansBoucle(); };
    T.defait = function () {
      if (raf) win.cancelAnimationFrame(raf); raf = 0; T.h = []; T.signes = null; T.suit = null; T.passe = T.defile = T.oublie = null; T.t = 0; T.arrive = false;
      T.anims.concat(T.boucles).forEach(function (a) { a.onfinish = null; try { a.cancel(); } catch (e) {} }); T.anims = []; T.boucles = [];
      recolle(D); D = T.D = null;
    };
    T.arrete = function () { T.defait(); T.mort = true; };
    return T;
  }
  function rgb(c) { var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(c || ""); return m ? [+m[1], +m[2], +m[3]] : null; }
  function vraieCouleur(doc, c, dans) { var s = doc.createElement("i"); s.style.cssText = "display:none;color:" + c; dans.appendChild(s); var v = doc.defaultView.getComputedStyle(s).color; s.remove(); return v; }

  /* ---------- toute la page ----------
     À l'ouverture, les textes qui ont une arrivée sont cachés par la feuille de style (html.mep-let, posée dans l'en-tête par mep.py) tant qu'ils
     n'ont pas la classe mepl-pret : ils ne se découpent qu'au moment de jouer. Les autres se découpent quand ils approchent de l'écran. */
  function vit(doc) {
    var X = doc.__mepTx || (doc.__mepTx = { cle: "", L: [], fins: [], rends: function () { X.L.forEach(function (o) { if (o.T && o.T.D) { o.T.repose(); o.rendu = 1; } }); } });
    var win = doc.defaultView, racine = doc.documentElement, edition = racine.classList.contains("mep-edit"), liste = (doc.__mepAnim || []).filter(function (a) { return a.l; });
    var calme = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches) || !win.Element.prototype.animate, cle = (edition ? "e" : "n") + JSON.stringify(liste);
    if (cle === X.cle) {                 // la page vient d'être reposée telle quelle : ce qui bougeait reprend où il en était
      X.L.forEach(function (o) { if (o.rendu) { o.rendu = 0; if (o.T && !o.T.mort) o.T.reprend(); } }); return;
    }
    X.fins.forEach(function (f) { try { f(); } catch (e) {} }); X.fins = []; X.L = []; X.cle = cle;
    if (edition || !liste.length || calme) { racine.classList.remove("mep-let"); return; }
    win.__mepLet = 1;
    // un texte réglé à part passe devant « tous les pareils » (pareils.js) ; parmi ceux-là, les plus précis sont les derniers
    liste = liste.filter(function (a) { return !a.tous; }).concat(liste.filter(function (a) { return a.tous; }).reverse());
    liste.forEach(function (a) {
      var els = []; try { els = a.tous ? [].slice.call(doc.querySelectorAll(a.s)) : [doc.querySelector(a.s)]; } catch (e) {}
      els.forEach(function (el) { if (el && !X.L.some(function (o) { return o.el === el; })) X.L.push({ el: el, l: a.l, e: a.l.e || null, T: null, etat: a.l.e ? "attend" : "dort" }); });
    });
    if (!X.L.length) return;
    X.L.forEach(function (o) { o.sur = X.L.filter(function (x) { return x !== o && x.el.contains(o.el); }); });      // un lien dans un titre, qui ont chacun leur effet : le lien attend que le titre soit arrivé
    X.L.forEach(function (o) { if (o.e && /text/.test(win.getComputedStyle(o.el).webkitBackgroundClip || "")) { o.el.classList.add("mepl-voile"); X.fins.push(function () { o.el.classList.remove("mepl-voile"); }); } });      // un dégradé à travers les lettres se verrait avant elles
    feuille(doc); racine.classList.add("mep-let");
    var pret = false, vus = 0, image = win.requestAnimationFrame.bind(win), L = X.L;
    var part = function (o, sans) {
      if (!sans) L.forEach(function (x) { if (x.T && x.sur.indexOf(o) >= 0) { x.T.arrete(); x.T = null; x.etat = "dort"; } });      // le lien rend ses lettres au titre, le temps qu'il arrive
      if (!o.T) { o.T = Texte(o.el, o.l, function () { o.etat = "fini"; }); o.T.pose = function () { demande(); }; } o.etat = "joue"; o.T.part(sans); o.el.classList.add("mepl-pret"); };
    var visible = function (el, marge) {   // sa part à l'écran (1 : tout ce qui peut s'en voir)
      var r = el.getBoundingClientRect(), H = win.innerHeight, W = racine.clientWidth, w, h; if (!r.width && !r.height) return -1;
      w = Math.min(r.right, W) - Math.max(r.left, 0); h = Math.min(r.bottom, H + marge) - Math.max(r.top, -marge);
      return w <= 0 || h <= 0 ? 0 : w * h / (Math.max(1, Math.min(r.width, W)) * Math.max(1, Math.min(r.height, H)));
    };
    var regarde = function () {
      vus = 0; if (!pret) return;
      var couverte = L.some(function (o) { return o.etat === "attend"; }) && typeof mepCouverte === "function" && mepCouverte(doc); if (couverte) win.setTimeout(demande, 120);
      L.forEach(function (o) {
        if (o.sur.length && (o.etat === "attend" || o.etat === "dort") && o.sur.some(function (x) { return x.etat === "attend" || x.T && x.T.arrive; })) return;
        var v = visible(o.el, 0);
        if (o.etat === "attend") { if (!couverte && v > 0 && v >= Math.min(0.95, (o.e.seuil == null ? 20 : o.e.seuil) / 100)) part(o); }
        else if (o.etat === "dort") { if (visible(o.el, 160) > 0) part(o, true); }
        else if (v <= 0 && o.e && o.e.fois === "toujours" && !(o.T && o.T.arrive)) { if (o.T) { o.T.arrete(); o.T = null; } o.el.classList.remove("mepl-pret"); o.etat = "attend"; }      // sorti de l'écran, il reprend son départ
        if (o.T && o.T.D) { o.T.visible(v > 0); if (o.T.defile) avance(o); }
      });
    };
    var avance = function (o) {            // le passage du texte à l'écran, et la vitesse du défilement
      var r = o.el.getBoundingClientRect(), H = win.innerHeight, q = Math.max(0, Math.min(1, (H - r.top) / (H + r.height)));
      o.T.defile(q, X.vite || 0);
    };
    var demande = function () { if (!vus) vus = image(regarde); };
    var y0 = win.pageYOffset, t0 = 0, defile = function () { var t = win.performance.now(), y = win.pageYOffset, d = t - t0; X.vite = d > 0 && d < 200 ? Math.max(-6, Math.min(6, (y - y0) / win.innerHeight / (d / 1000))) : 0; y0 = y; t0 = t; demande(); };
    var souris = function (ev) {
      L.forEach(function (o) {
        if (!o.T || !o.T.passe) { return; }
        var r = o.el.getBoundingClientRect(), m = 260, sur = ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom, pres = ev.clientX > r.left - m && ev.clientX < r.right + m && ev.clientY > r.top - m && ev.clientY < r.bottom + m;
        if (pres) { if (!o.pres) o.T.oublie(); o.pres = 1; o.T.passe(ev.clientX, ev.clientY, sur); } else if (o.pres) { o.pres = 0; o.T.passe(null); }
      });
    };
    var sort = function () { L.forEach(function (o) { if (o.T && o.T.passe && o.pres) { o.pres = 0; o.T.passe(null); } }); };
    var large = racine.clientWidth, attente = 0, refaire = function (o) { if (o.T && o.T.D) { o.refaire = 1; o.T.lache(); win.clearTimeout(attente); attente = win.setTimeout(refait, 160); } };
    var refait = function () { L.forEach(function (o) { if (o.refaire) { o.refaire = 0; if (o.T && o.T.D) { o.T.repose(); o.T.reprend(); } } }); demande(); };
    var taille = function () { demande(); if (Math.abs(racine.clientWidth - large) < 1) return; large = racine.clientWidth; L.forEach(refaire); };      // la page change de largeur : les lignes ne sont plus les mêmes
    var ecoute = function (q, n, f, o) { q.addEventListener(n, f, o); X.fins.push(function () { q.removeEventListener(n, f, o); }); };
    L.forEach(function (o) {
      if (o.l.b && o.l.b.survol) { ecoute(o.el, "mouseenter", function () { if (o.T) o.T.survole(true); }); ecoute(o.el, "mouseleave", function () { if (o.T) o.T.survole(false); }); }
      if (o.e && o.e.fois === "survol") ecoute(o.el, "mouseenter", function () { if (o.etat !== "fini" && !(o.T && o.T.dure && !o.T.arrive)) return; if (o.T) o.T.arrete(); o.T = null; part(o); });
    });
    ecoute(win, "scroll", defile, { passive: true }); ecoute(win, "resize", taille); ecoute(win, "load", demande);
    if (L.some(function (o) { return o.l.s; })) { ecoute(win, "pointermove", souris, { passive: true }); ecoute(racine, "pointerleave", sort); ecoute(win, "pointerup", function (ev) { if (ev.pointerType === "touch") sort(); }); ecoute(win, "pointercancel", sort); }
    if (win.IntersectionObserver) { var io = new win.IntersectionObserver(demande, { threshold: [0, 0.2, 0.5, 0.8, 1], rootMargin: "160px 0px" }); L.forEach(function (o) { io.observe(o.el); }); X.fins.push(function () { io.disconnect(); }); }
    if (win.ResizeObserver && doc.body) {
      var ro = new win.ResizeObserver(demande), rt = new win.ResizeObserver(function () { L.forEach(function (o) { if (o.T && o.T.D && Math.abs(o.T.taille() - o.T.large) > 1) refaire(o); }); });      // une boîte qui s'ouvre ou se resserre : pareil pour son texte
      ro.observe(doc.body); L.forEach(function (o) { rt.observe(o.el); }); X.fins.push(function () { ro.disconnect(); rt.disconnect(); });
    }
    var lance = function () { if (!pret) { pret = true; demande(); } }, minuteur = win.setTimeout(lance, 1200);      // les polices d'abord (1,2 s au plus) : un texte ne se découpe qu'avec ses vraies lettres
    if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) { void racine.offsetHeight; doc.fonts.ready.then(lance, lance); } else lance();
    X.fins.push(function () {
      pret = false; win.clearTimeout(minuteur); win.clearTimeout(attente); if (vus) win.cancelAnimationFrame(vus); vus = 0;
      L.forEach(function (o) { if (o.T) o.T.arrete(); o.el.classList.remove("mepl-pret"); }); racine.classList.remove("mep-let");
    });
  }

  /* « Voir » : joue les réglages v sur l'élément el, tout de suite, puis rend le texte. Une souris et un défilement imaginaires passent sur les
     effets qui les attendent. o : { duree : au plus (ms), fini }. Rend { arrete }. */
  var essais = [];                     // ceux qui jouent en ce moment
  function essai(el, v, o) {
    o = o || {};
    var doc = el.ownerDocument, win = doc.defaultView, avant = el.__mepEssai, mort = false, h = 0, image = win.requestAnimationFrame.bind(win);
    if (avant) avant.arrete();
    var fin = function () { if (mort) return; mort = true; win.clearTimeout(h); T.arrete(); if (el.__mepEssai === R) el.__mepEssai = null; essais = essais.filter(function (x) { return x !== R; }); if (o.fini) o.fini(); };
    var T = Texte(el, v, function () { fin(); }), R = { arrete: fin, doc: doc };
    el.__mepEssai = R; essais.push(R);
    T.part(); if (!T.D || mort) { fin(); return R; }
    if (!T.dure) return R;
    var d1 = T.fin || 0, B = v.b, t0 = win.performance.now() + Math.max(0, d1 - 200), dur = Math.max(v.s || v.d ? 3200 : 0, B ? Math.max(4200, Math.min(9000, B.dur * 1600)) : 0);
    if (o.duree) dur = Math.min(dur, o.duree);
    if (B && B.survol) T.survole(true);
    var pas = function (t) {
      if (mort) return; var q = (t - t0) / 3000;
      if (v.s && T.passe && q >= 0) { var r = el.getBoundingClientRect(); if (q < 1) T.passe(r.left - 30 + (r.width + 60) * q, r.top + r.height * (0.5 + 0.22 * Math.sin(q * 9)), q > 0.05 && q < 0.92); else T.passe(null); }
      if (v.d && T.defile && q >= 0) T.defile(Math.min(1, q), q < 0.9 ? Math.sin(q * 9) * 2.4 : 0);
      if (t - t0 < dur) image(pas); else if (!o.duree && v.d && T.defile) fin();
    };
    image(pas); h = win.setTimeout(fin, Math.max(0, d1 - 200) + dur + 700);
    return R;
  }
  function rends(doc) {                // tous les textes de la page redeviennent eux-mêmes ; « Voir » s'arrête, le reste reprend au prochain passage de vit()
    essais.slice().forEach(function (x) { if (x.doc === doc) x.arrete(); });
    if (doc && doc.__mepTx) doc.__mepTx.rends();
  }
  return { vit: vit, essai: essai, rends: rends, arrivees: ARRIVEES, sansfin: SANSFIN, souris: SOURIS, defile: DEFILE, decoupe: decoupe, recolle: recolle };
})();
