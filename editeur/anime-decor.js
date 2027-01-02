/* Origami Atelier : les décors qui bougent, derrière ou devant ce qu'une section, une boîte ou toute la page contient.
   Sert au site (collé par mep.py dans les pages qui en ont, avec les seuls décors qu'elles montrent) et à l'éditeur (« Voir », les cases du catalogue).
   Les décors eux-mêmes sont dans anime-scenes.js ; leurs noms, leurs réglages et leur volet dans anime-decors.js.

   Un décor est un calque <mep-d> posé dans son objet, avec une seule toile de dessin. Les réglages viennent de la mise en page
   (out.decors : [{ s : le repère de l'objet, tous, d : { t, … } }]) :
     t le décor ; v la vitesse, n le nombre, k la taille, e l'épaisseur, h le tremblement de la main (%, 100 : celui du décor) ; a la direction (degrés) ;
     cs les couleurs ; g le tirage au hasard ; x un mot, quand le décor en écrit un ; sac les images par seconde (0 : fluide) ;
     sk la force de la souris (0 : rien) ; sd ce que fait le défilement (avance, seul, loin), df sa force ;
     lis : combien il s'efface sous les textes (%) ; fixe : tenu à l'écran pendant que l'objet défile ; dev : devant le contenu ; rang : sa place dans une section ajoutée.
   Chaque décor est une fonction du temps, tirée au même hasard à chaque visite : l'appli en montre une image immobile, un visiteur qui demande moins
   de mouvement aussi. Ce qui n'est pas à l'écran ne se dessine pas, et une machine qui peine a droit à une toile moins fine. */
var MepDecors = (function () {
  "use strict";
  var SCENES = {}, TAU = Math.PI * 2;
  var borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mele = function (a, b, q) { return a + (b - a) * q; }, doux = function (q) { q = borne(q, 0, 1); return q * q * (3 - 2 * q); };
  function hasard(n) {                 // un tirage qui se refait pareil à chaque visite : rend un nombre de 0 à 1
    n = n >>> 0;
    return function () { n = n + 0x6D2B79F5 | 0; var t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  var PERM = (function () { var p = [], r = hasard(11), i, j, x; for (i = 0; i < 256; i++) p[i] = i; for (i = 255; i; i--) { j = (r() * (i + 1)) | 0; x = p[i]; p[i] = p[j]; p[j] = x; } return p.concat(p); })();
  var PENTE = function (h, x, y, z) { h &= 15; var u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
  function bruit(x, y, z) {            // un hasard doux, de -1 à 1 : il varie sans à-coups avec x, y et z (le bruit de Perlin)
    y = y || 0; z = z || 0;
    var X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), P = PERM, u, v, w, A, B, AA, AB, BA, BB;
    x -= X; y -= Y; z -= Z; X &= 255; Y &= 255; Z &= 255;
    u = x * x * x * (x * (x * 6 - 15) + 10); v = y * y * y * (y * (y * 6 - 15) + 10); w = z * z * z * (z * (z * 6 - 15) + 10);
    A = P[X] + Y; AA = P[A] + Z; AB = P[A + 1] + Z; B = P[X + 1] + Y; BA = P[B] + Z; BB = P[B + 1] + Z;
    return mele(mele(mele(PENTE(P[AA], x, y, z), PENTE(P[BA], x - 1, y, z), u), mele(PENTE(P[AB], x, y - 1, z), PENTE(P[BB], x - 1, y - 1, z), u), v),
      mele(mele(PENTE(P[AA + 1], x, y, z - 1), PENTE(P[BA + 1], x - 1, y, z - 1), u), mele(PENTE(P[AB + 1], x, y - 1, z - 1), PENTE(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
  }
  var TIRES = (function () { var r = hasard(5), L = [], i; for (i = 0; i < 1024; i++) L.push(r() * 2 - 1); return L; })();

  /* ---------- les couleurs ---------- */
  var oeil = null;
  function couleur(css) {              // une couleur écrite en CSS → { r, g, b (0 à 255), a (0 à 1) }
    if (!oeil) { var c = document.createElement("canvas"); c.width = c.height = 1; oeil = c.getContext("2d", { willReadFrequently: true }); }
    oeil.clearRect(0, 0, 1, 1); oeil.fillStyle = "#9781ff"; try { oeil.fillStyle = css; } catch (e) {}
    oeil.fillRect(0, 0, 1, 1); var d = oeil.getImageData(0, 0, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 };
  }
  function teintes(e, cs) {            // les couleurs d'un décor, celles du thème comprises (var(--mep-c3,…)) : lues sur l'élément qui le porte
    var win = e.ownerDocument.defaultView, avant = e.style.color;
    var L = (cs && cs.length ? cs : ["#ffffff"]).map(function (c) { e.style.color = ""; e.style.color = c; return couleur(win.getComputedStyle(e).color); });
    e.style.color = avant; return L;
  }

  /* ---------- une toile et son décor ----------
     D, ce que reçoit chaque décor : x la toile (2D, en pixels de la page), w et h la place à remplir, n k e h ses réglages (1 : ordinaires), a sa direction (radians),
     c ses couleurs ("rgb(…)"), op leur transparence, ct les mêmes en nombres, r() au hasard de 0 à 1, z() de -1 à 1, t le temps, dt depuis l'image d'avant,
     m la souris { x, y, vx, vy, p (présence, 0 à 1), k (force), clics }. Il rend la fonction qui dessine une image : f(t, dt). */
  function Dessin(d, cs) {
    var D = { d: d, n: pc(d.n), k: pc(d.k), e: pc(d.e), h: pc(d.h), a: (d.a || 0) * Math.PI / 180, mot: d.x || "", m: { x: 0, y: 0, vx: 0, vy: 0, p: 0, k: 0, clics: [] }, x: null, w: 1, t: 0, dt: 0, q: 1, haut: 0, S: {} }, r;
    D.tr = D.h; D.ct = cs; D.c = []; D.op = [];
    for (var i = 0; i < 4; i++) { var c = cs[i % cs.length]; D.c.push("rgb(" + c.r + "," + c.g + "," + c.b + ")"); D.op.push(c.a); }
    D.recommence = function () { r = hasard((d.g || 1) * 7919 + 13); }; D.recommence();
    D.r = function () { return r(); }; D.z = function () { return r() * 2 - 1; };
    D.combien = function (dens, min, max) { return Math.max(1, Math.round(borne(D.w * D.h * dens, min, max) * D.n)); };      // un nombre qui suit la surface, entre deux bornes
    D.teinte = function (i, a) { var c = D.ct[i % D.ct.length]; return "rgba(" + c.r + "," + c.g + "," + c.b + "," + +((a == null ? 1 : a) * c.a).toFixed(4) + ")"; };
    D.entre = function (i, j, q, a) { var A = D.ct[i % D.ct.length], B = D.ct[j % D.ct.length]; q = borne(q, 0, 1); return "rgba(" + Math.round(mele(A.r, B.r, q)) + "," + Math.round(mele(A.g, B.g, q)) + "," + Math.round(mele(A.b, B.b, q)) + "," + +((a == null ? 1 : a) * mele(A.a, B.a, q)).toFixed(4) + ")"; };
    D.ombre = function (i, l, a) {      // la couleur i éclairée (l > 0) ou assombrie (l < 0), de -1 à 1
      var c = D.ct[i % D.ct.length], f = l > 0 ? 255 : 0, q = Math.min(1, Math.abs(l)); return "rgba(" + Math.round(mele(c.r, f, q)) + "," + Math.round(mele(c.g, f, q)) + "," + Math.round(mele(c.b, f, q)) + "," + +((a == null ? 1 : a) * c.a).toFixed(4) + ")";
    };
    D.j = function (i) { return TIRES[(i * 73 + 11) & 1023]; };      // au hasard, toujours le même pour i
    D.main = function (i) { return TIRES[(i * 73 + D.coup * 389) & 1023]; };      // au hasard, autrement sept fois par seconde : la main qui tremble
    D.coup = 0;
    D.feuille = function (cle, w, h, f) {      // un petit dessin qui sert plusieurs fois, fait une seule fois
      if (D.S[cle]) return D.S[cle];
      var c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); f(c.getContext("2d"), c.width, c.height); return D.S[cle] = c;
    };
    D.lueur = function (i) {           // une lueur ronde de la couleur i
      return D.feuille("lueur" + i, 128, 128, function (x) {
        var g = x.createRadialGradient(64, 64, 0, 64, 64, 64), j, q; for (j = 0; j <= 10; j++) { q = j / 10; g.addColorStop(q, D.teinte(i, Math.pow(1 - q, 2.4))); } x.fillStyle = g; x.fillRect(0, 0, 128, 128);
      });
    };
    D.courbe = function (x, p, ferme) {      // une courbe qui passe entre les points [x, y, x, y…]
      var n = p.length, i; if (n < 4) return;
      if (ferme) { x.moveTo((p[n - 2] + p[0]) / 2, (p[n - 1] + p[1]) / 2); for (i = 0; i < n; i += 2) { var j = (i + 2) % n; x.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[j]) / 2, (p[i + 1] + p[j + 1]) / 2); } x.closePath(); return; }
      x.moveTo(p[0], p[1]); for (i = 2; i < n - 2; i += 2) x.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); x.lineTo(p[n - 2], p[n - 1]);
    };
    return D;
  }
  var pc = function (v) { return v == null || v === "" ? 1 : v / 100; };

  /* ---------- les décors posés dans une page ---------- */
  var quand = function (d, k, v) { var s = (SCENES[d.t] || {})[k]; return (typeof s === "function" ? s(d) : s) || v; };      // S.nom.t0 (le moment de sa pose), S.nom.du : un nombre, ou ce que rend une fonction de ses réglages
  var FIN = 3.6e6;                     // pixels au plus dans une toile
  function Decor(P, hote, calque, x) {
    var doc = P.doc, win = P.win, toile = calque.firstChild, ctx = toile.getContext("2d"), d = x.d, D = Dessin(d, teintes(calque, d.cs)), f = null, I = { e: hote, m: calque, D: D, vu: false, jusqua: 0, cle: x.cle };
    var V = d.v == null || d.v === "" ? 1 : d.v / 100, T = x.temps != null ? x.temps : quand(d, "t0", 12 + ((d.g || 1) * 7.3) % 40), avant = 0, image = -1, finesse = 1, lent = 0, dernier = 0, defile = 0, pousse = 0, zoom = 1, moitie = false, paire = false, H = 0, corps = hote === doc.body, fixe = !!d.fixe || corps, suit = false, tic = 0, voile = null;
    D.x = ctx; D.t0 = T; D.police = win.getComputedStyle(calque).fontFamily || "sans-serif";
    I.temps = function () { return T; };
    /* Tenu à l'écran : la toile ne bouge pas quand l'objet défile, il fait fenêtre sur elle. Dans un objet déplacé, tourné ou filtré, « position:fixed » se compte
       sur lui et non sur l'écran : la toile y est remise en place à chaque défilement (comme mepFixes, applique.js). */
    I.tient = function () {
      if (!suit) return; var r = calque.getBoundingClientRect(), kx = r.width / calque.offsetWidth || 1, ky = r.height / calque.offsetHeight || 1;
      toile.style.setProperty("width", win.innerWidth / kx + "px", "important"); toile.style.setProperty("height", win.innerHeight / ky + "px", "important");
      toile.style.transform = "translate(" + -r.left / kx + "px," + -r.top / ky + "px)";
    };
    var regarde = function () {
      if (corps || !fixe) return; var p, c = win.getComputedStyle(hote), oui = false;
      calque.style.clipPath = [c.borderTopLeftRadius, c.borderTopRightRadius, c.borderBottomLeftRadius, c.borderBottomRightRadius].some(parseFloat) ? "inset(0 round " + c.borderRadius + ")" : "";
      for (p = hote; p && p !== doc.documentElement && !oui; p = p.parentElement) {
        c = win.getComputedStyle(p);
        oui = [c.transform, c.translate, c.rotate, c.scale, c.filter, c.perspective, c.backdropFilter || c.webkitBackdropFilter].some(function (v) { return v && v !== "none"; }) || /transform|translate|rotate|scale|filter|perspective/.test(c.willChange) || /paint|layout|strict|content/.test(c.contain);
      }
      if (!oui && calque.classList.contains("suit")) { toile.style.transform = ""; toile.style.removeProperty("width"); } suit = oui; calque.classList.toggle("suit", oui);
    };
    /* « S'efface sous les textes » (d.lis, %) : une ombre douce autour de chaque ligne écrite dans l'objet, gommée du décor à chaque image. */
    I.textes = function () {
      voile = null; if (!(d.lis > 0) || !f) return;
      var r = hote.getBoundingClientRect(), w = hote.offsetWidth || r.width, h = corps ? Math.max(hote.offsetHeight, doc.documentElement.scrollHeight) : hote.offsetHeight || r.height, z = r.width / w || 1, q = Math.min(0.3, 700 / w, 2200 / h), c = doc.createElement("canvas"), x = c.getContext("2d"), G = doc.createRange(), W = doc.createTreeWalker(hote, 4), n, L, i, k = 0;
      c.width = Math.max(1, Math.ceil(w * q)); c.height = Math.max(1, Math.ceil(h * q)); x.beginPath();
      while ((n = W.nextNode()) && k < 1500) {
        if (!n.data.trim() || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TEXTAREA|OPTION)$/.test(n.parentNode.tagName) || win.getComputedStyle(n.parentNode).visibility === "hidden") continue;
        G.selectNodeContents(n); L = G.getClientRects();
        for (i = 0; i < L.length; i++, k++) { var e = L[i], m = Math.min(26, 6 + e.height / z * 0.3); if (e.width > 1 && e.height > 1) x.rect(((e.left - r.left) / z - m) * q - 5000, ((e.top - r.top) / z - m * 0.6) * q, (e.width / z + 2 * m) * q, (e.height / z + 1.2 * m) * q); }
      }
      if (k) { x.shadowColor = "#000"; x.shadowBlur = Math.max(2, 34 * q); x.shadowOffsetX = 5000; x.fill(); voile = { c: c, w: w, h: h }; }
    };
    I.mesure = function () {
      regarde();
      var w = fixe ? win.innerWidth : calque.clientWidth, h = fixe ? win.innerHeight : calque.clientHeight, vh = win.innerHeight || 800, r = calque.getBoundingClientRect();
      if (!w || !h) return false; zoom = fixe ? 1 : r.width / w || 1;
      var marge = d.sd === "loin" ? Math.round(vh * 0.28 * pc(d.df)) : 0;
      H = h > vh * 2.4 / zoom ? Math.round(vh * 2 / zoom) : h;      // un objet très haut : la toile n'en couvre qu'une partie, qui suit le défilement
      var q = Math.min(2, win.devicePixelRatio || 1) * Math.min(1.5, zoom) * finesse; q = Math.min(q, Math.sqrt(FIN / (w * H)));
      var W = Math.max(1, Math.round(w * q)), HH = Math.max(1, Math.round(H * q)), change = !f || D.w !== w || D.h !== h + 2 * marge;
      if (toile.width !== W || toile.height !== HH) { toile.width = W; toile.height = HH; image = -1; }
      if (suit) I.tient(); else toile.style.setProperty("height", H === h ? "100%" : H + "px", "important"); D.q = q; D.marge = marge; D.H = H; D.hv = vh / zoom;
      if (change) { D.w = w; D.h = h + 2 * marge; D.S = {}; D.recommence(); f = SCENES[d.t] ? SCENES[d.t](D) : null; image = -1; }
      I.textes(); return !!f;
    };
    I.place = function () {            // où est l'objet à l'écran, et quelle part de lui la toile couvre
      var r = fixe ? { left: 0, top: 0, height: win.innerHeight, width: win.innerWidth } : calque.getBoundingClientRect(), y = -r.top / zoom;
      if (H < D.h - 2 * D.marge) { var bas = D.h - 2 * D.marge - H, v = D.hv, pas = Math.round(v / 2); if (y < D.haut + pas * 0.35 || y + v > D.haut + H - pas * 0.35) { D.haut = borne(Math.round((y - (H - v) / 2) / pas) * pas, 0, bas); toile.style.setProperty("top", D.haut + "px", "important"); } } else if (D.haut) { D.haut = 0; toile.style.removeProperty("top"); }
      return r;
    };
    I.dessine = function (dt, vrai) {      // vrai : le temps passé pour la souris, qui ne ralentit pas avec le décor
      if (!f && !I.mesure()) return; I.tient();
      var r = I.place(), m = D.m, vh = win.innerHeight || 1, dec = D.marge ? borne((r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2), -1, 1) * D.marge : 0;      // « loin » : le décor défile moins vite que son objet
      souris(r, vrai == null ? dt : vrai, dec); D.dt = dt; D.coup = Math.floor(D.t * 7);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-over"; ctx.clearRect(0, 0, toile.width, toile.height);
      D.dy = -D.haut - D.marge - dec; ctx.setTransform(D.q, 0, 0, D.q, 0, D.dy * D.q); ctx.lineCap = ctx.lineJoin = "round";
      f(D.t, dt);
      if (voile) {
        var b = hote.getBoundingClientRect(), o = fixe ? { left: 0, top: 0 } : calque.getBoundingClientRect(); ctx.setTransform(D.q, 0, 0, D.q, 0, 0); ctx.globalAlpha = Math.min(1, d.lis / 100); ctx.globalCompositeOperation = "destination-out";
        ctx.drawImage(voile.c, (b.left - o.left) / zoom, (b.top - o.top) / zoom - D.haut, voile.w, voile.h); ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
      }
    };
    function souris(r, dt, dec) {
      var m = D.m, k = d.sk == null ? 1 : d.sk / 100, X, Y, dedans, s = I.joue && win.performance.now() < I.jusqua ? 1 : 0; m.k = k;
      if (!k || P.calme) { m.p = 0; return; }
      if (s) { var q = (win.performance.now() - I.debut) / 1000; X = D.w * (0.5 + 0.36 * Math.sin(q * 1.3)); Y = D.h * (0.5 + 0.28 * Math.sin(q * 2.1 + 0.6)); dedans = q > 0.3 && I.jusqua - win.performance.now() > 500; }      // « Voir » : une souris qui passe toute seule
      else { X = (P.sx - r.left) / zoom; Y = (P.sy - r.top) / zoom + D.marge + dec; dedans = P.sla && P.sx >= r.left - 60 && P.sx <= r.left + r.width + 60 && P.sy >= r.top - 60 && P.sy <= r.top + r.height + 60; }
      var g = 1 - Math.pow(0.0008, Math.min(dt, 0.1) || 0.016);
      if (dedans) { if (m.p < 0.02) { m.x = X; m.y = Y; } var x0 = m.x, y0 = m.y; m.x += (X - m.x) * g; m.y += (Y - m.y) * g; if (dt) { m.vx = mele(m.vx, (m.x - x0) / dt, 0.3); m.vy = mele(m.vy, (m.y - y0) / dt, 0.3); } } else { m.vx *= 0.9; m.vy *= 0.9; }
      m.p += ((dedans ? 1 : 0) - m.p) * Math.min(1, dt * 4); m.la = dedans;
      if (P.clics.length) m.clics = P.clics.filter(function (c) { return P.nu - c.t < 4000; }).map(function (c) { return { x: (c.x - r.left) / zoom, y: (c.y - r.top) / zoom + D.marge + dec, t: (P.nu - c.t) / 1000 }; });
    }
    /* « Quand il bouge » (d.qd) : sous la souris, une fois quand il paraît, chaque fois qu'il paraît, ou à chaque clic ; le reste du temps, il tient la pose (t0). Un dessin qui
       se trace (S.nom.du : sa durée) repart de rien ; les autres vivent, ou jouent les six secondes qui mènent à leur pose. Rend combien il avance (0 à 1), ou -1 : rien à dessiner. */
    var POSE = quand(d, "t0", 12), DUREE = quand(d, "du", 6), court = false, parti = false, guette = false, dessus = false, elan = 0, clic = 0, essai = 0;
    I.repose = function () { if (!d.qd) return; T = D.t = POSE; court = parti = guette = false; elan = 0; };
    I.arrive = function () { if (!/^(une|chaque)$/.test(d.qd || "") || P.calme || P.edition() || parti && d.qd === "une") return; T = D.t = POSE - DUREE; parti = guette = true; court = false; };
    var allure = function (dt) {
      var q = d.qd, z = P.nu, r = calque.getBoundingClientRect(), la = P.sla && P.sx >= r.left && P.sx <= r.left + r.width && P.sy >= r.top && P.sy <= r.top + r.height, vh = win.innerHeight || 1;
      if (I.joue) { if (essai !== I.debut) { essai = I.debut; if (q !== "survol" || quand(d, "du")) { T = POSE - DUREE; court = true; } } la = true; }
      else if (q === "survol") la = la || P.doigt;      // sur un téléphone, personne ne passe dessus : il vit
      else if (q === "clic") { var c = P.clics[P.clics.length - 1]; if (c && c.t > clic && c.x >= r.left && c.x <= r.left + r.width && c.y >= r.top && c.y <= r.top + r.height) { clic = c.t; T = POSE - DUREE; court = parti = true; } }
      else { if (!parti) I.arrive(); if (guette && r.top < vh * 0.92 && r.bottom > vh * 0.08) { guette = false; court = true; } }
      if (q === "survol" && quand(d, "du")) { if (la && !dessus && !court) { T = POSE - DUREE; court = parti = true; } dessus = la; }
      if (q === "survol" && !quand(d, "du")) { elan += ((la ? 1 : 0) - elan) * Math.min(1, dt * 5); parti = parti || la; return elan < 0.004 && image >= 0 ? -1 : elan; }
      if (!court) return image >= 0 ? -1 : 0; if (T + dt * (V || 1) >= POSE) { T = POSE; court = false; image = -1; return 0; } return 1;
    };
    I.avance = function (nu) {
      if (moitie && (paire = !paire)) return;
      var vrai = avant ? (nu - avant) / 1000 : 0.016, dt = Math.min(vrai, 0.06), sy = win.scrollY;
      if (avant && vrai < 0.0135) return; avant = nu;
      pousse += (sy - dernier) * pc(d.df); dernier = sy;
      if (d.sd === "seul") { defile += (pousse - defile) * Math.min(1, dt * 7); if (image >= 0 && Math.abs(pousse - defile) < 0.4 && !D.m.la && D.m.p < 0.01) return; T = I.t0 + defile / 170; D.t = Math.max(0, T); I.dessine(dt); image = 0; return; }
      var va = d.qd ? allure(dt) : 1; if (va < 0) return;
      if (d.sd === "avance") { defile += Math.min(Math.abs(pousse), 400) * dt * 5; pousse *= 1 - Math.min(1, dt * 5); T += Math.min(Math.abs(pousse), 900) * dt * 0.022 * (V || 1); }
      T += dt * (d.qd && !V ? 1 : V) * (d.qd ? va : ease(nu));
      if (d.sac) { tic += dt; if (tic < 1 / d.sac && image >= 0) return; tic %= 1 / d.sac; image = 0; D.t = T; I.dessine(V / d.sac, 1 / d.sac); return; }      // image par image, comme un dessin animé fait à la main
      image = 0; D.t = T; I.dessine(dt * V, dt);
      if (vrai < 0.25) { lent = lent * 0.95 + vrai * 0.05; if (lent > 0.029 && ++I.peine > 45) { I.peine = 0; lent = 0.016; if (finesse > 0.5) { finesse *= 0.75; I.mesure(); } else moitie = true; } }      // l'ordinateur peine : une toile moins fine, puis une image sur deux
    };
    var ease = function (nu) { return I.joue ? doux((I.jusqua - nu) / 900) : 1; };      // « Voir » s'endort doucement
    I.peine = 0; lent = 0.016; I.t0 = T; D.t = T; dernier = win.scrollY || 0;
    I.fige = function () { if (I.mesure()) { D.fige = true; I.dessine(0); D.fige = false; } };
    I.reprend = function () { avant = 0; dernier = win.scrollY || 0; };
    I.va = function (nu) { return I.vu && !P.calme && !!f && (!P.edition() || nu < I.jusqua); };
    return I;
  }

  function Page(doc) {                 // les décors d'une page : une seule boucle, une seule souris
    var win = doc.defaultView, P = { doc: doc, win: win, l: [], clics: [], sx: -1e4, sy: -1e4, sla: false, h: 0, nu: 0, calme: !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches), doigt: !!(win.matchMedia && win.matchMedia("(hover: none)").matches) };
    P.edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
    var image = function (nu) { P.h = 0; P.nu = nu; var encore = false; P.l.forEach(function (I) { if (I.va(nu)) { encore = true; I.avance(nu); } else if (I.joue && nu >= I.jusqua) { I.joue = false; if (I.D.d.qd && P.edition()) { I.repose(); I.fige(); } } }); if (P.clics.length && nu - P.clics[0].t > 4000) P.clics.shift(); if (encore) P.h = win.requestAnimationFrame(image); };
    P.reveille = function () { if (P.h) return; P.l.forEach(function (I) { I.reprend(); }); P.h = win.requestAnimationFrame(image); };
    P.voit = win.IntersectionObserver ? new win.IntersectionObserver(function (L) { L.forEach(function (x) { P.l.forEach(function (I) { if (I.m !== x.target) return; var avant = I.vu; I.vu = x.isIntersecting; if (I.vu && !avant) { I.arrive(); I.fige(); I.reprend(); P.reveille(); } }); }); }, { rootMargin: "120px 0px" }) : null;
    P.taille = win.ResizeObserver ? new win.ResizeObserver(function (L) { L.forEach(function (x) { P.l.forEach(function (I) { if (I.m === x.target && I.vu) I.fige(); else if (I.e === x.target && I.vu && I.D.d.lis) I.textes(); }); }); }) : null;
    var ici = function (ev) { P.sx = ev.clientX; P.sy = ev.clientY; P.sla = true; }, non = function () { P.sla = false; };
    doc.addEventListener("pointermove", ici, { passive: true }); doc.addEventListener("pointerdown", function (ev) { ici(ev); P.clics.push({ x: ev.clientX, y: ev.clientY, t: win.performance.now() }); if (P.clics.length > 12) P.clics.shift(); }, { passive: true });
    doc.addEventListener("pointerup", function (ev) { if (ev.pointerType === "touch") non(); }, { passive: true }); doc.addEventListener("pointercancel", non, { passive: true }); doc.documentElement.addEventListener("mouseleave", non);
    var relit = function () { P.l.forEach(function (I) { if (I.vu && I.D.d.lis) I.fige(); }); }; win.addEventListener("load", relit); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(relit);      // les lettres ont pris leur place
    win.addEventListener("resize", function () { P.l.forEach(function (I) { if (I.vu) I.fige(); }); });
    win.addEventListener("scroll", function () { P.l.forEach(function (I) { if (!I.vu) return; I.tient(); if (P.calme || P.edition() && !I.joue) I.fige(); }); }, { passive: true, capture: true });      // immobile, un décor suit quand même la fenêtre de sa toile
    if (win.MutationObserver) new win.MutationObserver(function () { P.reveille(); if (P.edition()) P.l.forEach(function (I) { I.repose(); if (I.vu) I.fige(); }); }).observe(doc.documentElement, { attributes: true, attributeFilter: ["class"] });
    return P;
  }
  var SANS = /^(IMG|VIDEO|AUDIO|IFRAME|CANVAS|SVG|INPUT|TEXTAREA|SELECT|BR|HR|P|H[1-6]|UL|OL|TABLE|TR|TD|TH|TBODY|THEAD|DL|SPAN|B|I|EM|STRONG|BUTTON|PICTURE|HTML)$/i;
  /* Dans plusieurs gabarits, le fond d'une section est un enfant étalé sous le reste (.h-hero-bg, .h-wide-img…) : le décor se glisse juste au-dessus de lui. */
  function etale(e, win) {
    var b = e.firstElementChild; if (!b || e === e.ownerDocument.body || /^(MEP-|svg$)/i.test(b.tagName) || b.textContent.trim()) return null;
    var c = win.getComputedStyle(b); if (!/absolute|fixed/.test(c.position) || c.display === "none") return null;
    var r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); return q.width >= r.width * 0.95 && q.height >= Math.min(r.height, win.innerHeight) * 0.9 ? b : null;
  }
  var peint = function (c) { return c.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor); };
  /* Pose les décors de la mise en page (appelé par applique.js à chaque rendu) : un calque par objet, gardé tel quel tant que rien n'a changé pour lui. */
  function pose(doc, liste) {
    var P = doc.__mepD; if (!P) { if (!liste || !liste.length) return; P = doc.__mepD = Page(doc); }
    var garde = [], win = P.win;
    (liste || []).forEach(function (x) {
      var hotes = []; try { hotes = x.tous ? [].slice.call(doc.querySelectorAll(x.s), 0, 24) : [doc.querySelector(x.s)]; } catch (e) {}
      hotes.forEach(function (e) {
        if (!e || SANS.test(e.tagName) || !x.d || !SCENES[x.d.t]) return;
        var m = [].filter.call(e.children, function (c) { return c.tagName === "MEP-D"; })[0], cle = JSON.stringify(x.d), I = m && m.__mepI;
        if (!m) { m = doc.createElement("mep-d"); m.setAttribute("aria-hidden", "true"); m.appendChild(doc.createElement("canvas")); }
        var b = e.firstElementChild, F = x.d.dev ? null : etale(e, win);
        if (e.tagName === "MEP-S" && !x.d.dev) { if (b && b.tagName === "MEP-B") b = b.nextElementSibling; if (b !== m) e.insertBefore(m, b); }      // sous les objets de la section, devant son image de fond
        else if (F) { if (F.nextElementSibling !== m) e.insertBefore(m, F.nextSibling); }
        else if (m !== e.lastElementChild) e.appendChild(m);      // ailleurs, le dernier : le rang des autres ne change pas
        if (F) m.style.setProperty("z-index", parseInt(win.getComputedStyle(F).zIndex) || 0, "important"); else m.style.removeProperty("z-index");
        var marque = e === doc.body && peint(win.getComputedStyle(doc.documentElement)) ? "i" : "";      // « i » : sous la page, il y a déjà un fond (celui de <html>) ; le décor reste alors devant celui de <body>
        if (e.getAttribute("data-mepd") !== marque) e.setAttribute("data-mepd", marque);
        if (e !== doc.body && !m.__rel && win.getComputedStyle(e).position === "static") { e.style.position = "relative"; m.__rel = 1; }
        m.classList.toggle("f", !!x.d.fixe && e !== doc.body);
        var st = win.getComputedStyle(e), teinte = (x.d.x ? st.fontFamily : "") + ((x.d.cs || []).join().match(/--[\w-]+/g) || []).map(function (v) { return st.getPropertyValue(v); }).join();      // une couleur du thème qui change : le décor la reprend
        if (!I || I.cle !== cle + teinte) { var n = Decor(P, e, m, { d: x.d, cle: cle + teinte, temps: I && I.D.d.t === x.d.t && I.D.d.g === x.d.g ? I.temps() : null });      // le même, réglé autrement : il continue d'où il en était
          n.vu = I ? I.vu : false; if (I) { P.l.splice(P.l.indexOf(I), 1); n.jusqua = I.jusqua; n.joue = I.joue; n.debut = I.debut; } m.__mepI = n; P.l.push(n); if (!I) { if (P.voit) P.voit.observe(m); else n.vu = true; if (P.taille) { P.taille.observe(m); P.taille.observe(e); } } if (n.vu) { n.fige(); P.reveille(); } I = n; }
        else if (x.d.lis && I.vu) { I.textes(); if (P.edition() && !I.joue) I.dessine(0); }      // un texte a pu bouger
        garde.push(I);
      });
    });
    P.l.slice().forEach(function (I) {
      if (garde.indexOf(I) >= 0 && I.m.isConnected) return;
      P.l.splice(P.l.indexOf(I), 1); if (P.voit) P.voit.unobserve(I.m); if (P.taille) { P.taille.unobserve(I.m); P.taille.unobserve(I.e); }
      if (I.m.__rel) I.e.style.position = ""; if (I.m.parentNode) I.m.remove(); if (![].some.call(I.e.children, function (c) { return c.tagName === "MEP-D"; })) I.e.removeAttribute("data-mepd");
    });
  }
  function joue(doc, e, s) {           // « Voir » : le décor de l'objet e (ou tous, sans e) vit s secondes dans l'éditeur, puis s'endort
    var P = doc.__mepD; if (!P) return 0; var nu = P.win.performance.now(), n = 0;
    P.l.forEach(function (I) { if (e && I.e !== e) return; n++; if (!I.joue) I.debut = nu; I.joue = true; I.jusqua = nu + (s || 6) * 1000; I.reprend(); });
    P.reveille(); return n;
  }
  function arrete(doc) { var P = doc && doc.__mepD; if (P) P.l.forEach(function (I) { I.jusqua = 0; I.joue = false; }); }
  /* Un décor dans une petite toile (les cases du catalogue) : rend f(t), qui en dessine une image. w, h : la place que le décor croit avoir. */
  function vignette(toile, d, w, h) {
    var D = Dessin(Object.assign({}, d, { sk: 0 }), (d.cs || ["#9781ff"]).map(couleur)), x = toile.getContext("2d"), q = toile.width / w, f;
    D.x = x; D.t0 = quand(d, "t0", 12); D.police = d.po || "Barlow, sans-serif"; D.w = w; D.h = h; D.H = h; D.hv = h; D.q = q; D.marge = 0; D.dy = 0; f = SCENES[d.t](D);
    return function (t) { D.t = t; D.dt = 0.016; D.coup = Math.floor(t * 7); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.clearRect(0, 0, toile.width, toile.height); x.setTransform(q, 0, 0, q, 0, 0); x.lineCap = x.lineJoin = "round"; f(t, 0.016); };
  }
  return { pose: pose, joue: joue, arrete: arrete, vignette: vignette, quand: quand, scenes: SCENES, outils: { TAU: TAU, borne: borne, mele: mele, doux: doux, hasard: hasard, bruit: bruit, TIRES: TIRES, couleur: couleur } };
})();
