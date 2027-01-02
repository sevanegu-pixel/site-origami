/* Origami Atelier : les lettres d'un texte posées une à une. Sur une courbe (arc, cercle, vague, spirale…), penchées au hasard, ou déplacées à la main.
   Sert au site (collé par mep.py dans les seules pages qui en ont) et à l'éditeur ; applique.js l'appelle. Le volet est dans plus-courbe-volet.js.
     doc.__mepCourbes : { repère : c.cb }, avec c.cb = {
       t : la courbe (voir FORMES) ; k : sa force ; n : combien (vagues, tours, marches) ; a : d'où part un cercle (degrés) ; i : à l'intérieur du cercle ;
       d : les lettres restent droites ; e : l'écart des lettres, en % ; u : tout sur une ligne ;
       hr, hy, hs : penchées, décalées, grandies au hasard (degrés, % de la taille, %) ; ha : une sur deux, au lieu du hasard ; g : le tirage ;
       l : { rang d'une lettre : { r, x, y, s, c } } }      (degrés ; % de la taille des lettres ; % ; couleur)
   Le texte de la page est remplacé, morceau par morceau, par un <mep-lx> : le morceau entier, invisible (les lecteurs d'écran, la recherche, la copie), puis ses
   lettres, écrites par le CSS (attr(data-l)) : elles ne comptent pas dans le texte de la page. rends() remet les vrais morceaux, les mêmes : applique.js le fait
   avant de poser la page, l'éditeur avant d'écrire. Un texte dont les lettres bougent aussi (c.an.l) a de vraies lettres, qu'anime-texte.js sait prendre.
   Sans JavaScript, le texte est droit. */
var MepLettres = (function () {
  "use strict";
  var DEG = Math.PI / 180, borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  function hasard(n) { n = (n + 1) * 7919 >>> 0; return function () { n = n + 0x6D2B79F5 | 0; var t = Math.imul(n ^ n >>> 15, 1 | n); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  /* La place de chaque lettre. L : les lignes, [{ y : le milieu de la ligne, l : [{ x : le milieu de la lettre, w, m : le rang de son mot }] }], en parts de la
     taille des lettres, x et y comptés du milieu du texte. Rend, lettre après lettre, { x, y : de combien la pousser, r : degrés, s : échelle }. */
  function trace(c, L) {
    var R = [], t = c.t || "", k = c.k == null || c.k === "" ? null : +c.k, v = function (d) { return k == null ? d : k; }, large = 0.01, n = 0, mots = 0;
    L.forEach(function (q) { q.l.forEach(function (p) { n++; mots = Math.max(mots, p.m + 1); }); });
    L = L.map(function (q) {           // la taille des lettres d'abord : elle change leur place
      var l = q.l, x0 = l[0].x - l[0].w / 2, d = l[l.length - 1], x1 = d.x + d.w / 2, W = Math.max(0.01, x1 - x0), m = (x0 + x1) / 2, N = [], x = x0, av = x0;
      l.forEach(function (p) {
        var u = (p.x - x0) / W, s = 1, z = v(60) / 100;
        if (t === "gonfle") s = 1 + z * (1 - Math.pow(2 * u - 1, 2)); else if (t === "creuse") s = 1 + z * Math.pow(2 * u - 1, 2); else if (t === "fuit") s = 1 + z * (1 - u); else if (t === "vient") s = 1 + z * u;
        else if (t === "spirale") s = 1 - 0.6 * u * borne(v(100) / 100, 0, 1.5);
        x += (p.x - p.w / 2 - av) * s; av = p.x + p.w / 2; N.push({ x: x + p.w * s / 2, s: s, m: p.m }); x += p.w * s;
      });
      var e = (c.e == null || c.e === "" ? 100 : +c.e) / 100, mi = (x0 + x) / 2; N.forEach(function (p) { p.x = m + (p.x - mi) * e; }); large = Math.max(large, (x - x0) * e, 2 * Math.max(Math.abs(N[0].x), Math.abs(N[N.length - 1].x)));
      return { y: q.y, y0: q.y, l: N };
    });
    var i = 0;
    L.forEach(function (q, j) { q.l.forEach(function (p) {
      var x = p.x, y = q.y, r = 0, ray, f, A;
      if (t === "arc" || t === "cercle") {
        var T = t === "cercle" ? (c.i ? -360 : 360) * large / (large + 0.45) : borne(v(90), -355, 355);
        if (Math.abs(T) > 0.5) { ray = large / (T * DEG); f = x / (ray - q.y) + (t === "cercle" ? (+c.a || 0) * DEG : 0); A = ray - q.y; x = A * Math.sin(f); y = ray - A * Math.cos(f) - (t === "cercle" ? ray : ray * (1 - Math.cos(T * DEG / 2)) / 2); r = f / DEG; }
      } else if (t === "vague") { A = v(40) / 100; f = 2 * Math.PI * (c.n == null || c.n === "" ? 1.5 : +c.n) / large; y += -A * Math.sin(f * (x + large / 2)); r = Math.atan(-A * f * Math.cos(f * (x + large / 2))) / DEG; }
      else if (t === "monte") { f = borne(v(12), -75, 75); y += -Math.tan(f * DEG) * x; r = 0; }
      else if (t === "marches") y += -(p.m - (mots - 1) / 2) * v(50) / 100;
      else if (t === "zigzag") y += (i % 2 ? 1 : -1) * v(25) / 200;
      else if (t === "dome") { f = 2 * x / large; y += v(60) / 100 * (f * f - 0.5); }
      else if (t === "toit") { A = v(50) / 100; f = 2 * x / large; y += A * (Math.abs(f) - 0.5); r = (f < 0 ? -1 : 1) * Math.atan(2 * A / large) / DEG; }
      else if (t === "eventail") { r = 2 * x / large * v(45); y += (1 - Math.cos(r * DEG)) * 1.1; x *= 1 + Math.abs(v(45)) / 250; }
      else if (t === "chute") { f = borne(x / large + 0.5, 0, 1); A = v(150) / 100; y += A * f * f * f; r = A * f * f * 42 * (i % 2 ? 1 : 0.35); }
      else if (t === "spirale") {      // elle part du haut, tourne à droite et se resserre
        var tours = c.n == null || c.n === "" ? 2 : +c.n, F = 2 * Math.PI * Math.max(0.3, tours), b = 0.72, R0 = large / (F * (1 - b / 2)), s = borne(x + large / 2, 0, large) / R0; f = (1 - Math.sqrt(Math.max(0, 1 - 2 * b * s / F))) * F / b; A = R0 * (1 - b * f / F) - q.y; x = A * Math.sin(f); y = -A * Math.cos(f); r = f / DEG;
      }
      R.push({ x: x, y: y - q.y0, r: c.d ? 0 : r, s: p.s, i: i, j: j, px: p.x }); i++;
    }); });
    var z = hasard(+c.g || 0), hr = +c.hr || 0, hy = +c.hy || 0, hs = +c.hs || 0;
    R.forEach(function (p, i) {
      var a = z() * 2 - 1, b = z() * 2 - 1, d = z() * 2 - 1; if (c.ha) a = b = d = i % 2 ? -1 : 1;
      p.r += a * hr; p.y += b * hy / 100; p.s *= Math.max(0.1, 1 + d * hs / 100);
      var m = (c.l || {})[i]; if (m) { p.r += +m.r || 0; p.x += (+m.x || 0) / 100; p.y += (+m.y || 0) / 100; if (m.s) p.s *= m.s / 100; p.c = m.c; }
    });
    return R;
  }

  /* ---------- dans la page ---------- */
  var coupe = function (t) { if (typeof Intl !== "undefined" && Intl.Segmenter) { var r = []; new Intl.Segmenter("fr", { granularity: "grapheme" }).segment(t)[Symbol.iterator] && Array.from(new Intl.Segmenter("fr", { granularity: "grapheme" }).segment(t)).forEach(function (x) { r.push(x.segment); }); return r; } return Array.from(t); };
  var LIEES = /[\u0590-\u08ff\u0900-\u109f\u1780-\u18af\ufb1d-\ufdff\ufe70-\ufefc]/, BLANC = /^[\s\u00a0\u202f]$/;      // l'arabe, l'hindi… : des lettres qui se tiennent, on les laisse
  function rends(doc, dans) {          // les vrais morceaux de texte reviennent
    var M = doc.__mepLx; if (!M) return;
    M.f = M.f.filter(function (x) { if (dans && !dans.contains(x[0])) return true; x[0].style.removeProperty(x[1]); return false; });
    M.l = M.l.filter(function (x) { if (dans && !dans.contains(x.lx)) return true; if (x.lx.parentNode) x.lx.parentNode.replaceChild(x.n, x.lx); return false; });
  }
  function morceaux(e) {
    var w = e.ownerDocument.createTreeWalker(e, 4), r = [], n;
    while ((n = w.nextNode())) { var p = n.parentElement; if (!/[^\s]/.test(n.data) || LIEES.test(n.data) || p.closest("svg,script,style,textarea,select,mep-lx,mep-tx") || (e.tagName !== "MEP-A" || e.getAttribute("data-type") === "boite" ? p.closest("mep-a") !== (e.closest("mep-a") || null) : p.closest("mep-a") !== e)) continue; r.push(n); }
    return r;
  }
  function unTexte(e, c, M) {
    var doc = e.ownerDocument, win = doc.defaultView, T = morceaux(e); if (!T.length) return;
    var cs = win.getComputedStyle(e), tourne = [cs.transform, cs.rotate, cs.scale].some(function (v) { return v && v !== "none"; }), st = e.style, avant = null;
    if (tourne) { avant = e.getAttribute("style"); ["transition", "animation", "transform", "rotate", "scale"].forEach(function (k) { st.setProperty(k, "none", "important"); }); }      // mesuré droit ; rien ne se peint entre-temps
    var vif = (doc.__mepAnim || []).some(function (a) { if (!a.l) return false; try { return e.matches(a.s); } catch (x) { return false; } });
    var fs = parseFloat(win.getComputedStyle(T[0].parentElement).fontSize) || 16, B = e.getBoundingClientRect(), kx = e.offsetWidth ? B.width / e.offsetWidth : 1, g = doc.createRange(), lignes = [], X0 = B.left + B.width / 2, Y0 = B.top + B.height / 2, traits = [], rang = 0, mot = -1, neuf = true, der = null;
    if (!(kx > 0.01)) { if (tourne) rend(); return; }
    var P = T.map(function (n) {       // chaque morceau : ses bouts, blancs ou mots, et leurs lettres
      var S = coupe(n.data), i = 0, bouts = [], s2 = win.getComputedStyle(n.parentElement), ls = parseFloat(s2.letterSpacing) || 0, f2 = parseFloat(s2.fontSize) || fs, b = null;
      S.forEach(function (ch) {
        g.setStart(n, i); g.setEnd(n, i + ch.length); i += ch.length;
        if (BLANC.test(ch) && !/[\u00a0\u202f]/.test(ch)) { if (!b || !b.blanc) bouts.push(b = { blanc: 1, t: "" }); b.t += ch; neuf = true; return; }
        var q = g.getClientRects(), r = q[q.length - 1]; if (!r) return; if (neuf) { mot++; neuf = false; }
        if (!b || b.blanc || b.fin) bouts.push(b = { l: [] });
        var o = { t: ch, w: r.width / kx, f: f2, ls: ls, vide: BLANC.test(ch), x: ((r.left + r.width / 2 - X0) / kx - ls / 2) / fs, y: ((r.top + r.height / 2 - Y0) / kx) / fs, h: r.height / kx / fs, m: mot }; b.l.push(o);
        if (/[-\u2010\u2013\u2014]/.test(ch)) b.fin = 1;      // « peut-être » se coupe après son trait d'union
        if (o.vide) return;
        if (!der || (o.x < der.x - 0.2 && o.y > der.y + 0.35 * Math.min(o.h, der.h))) lignes.push({ y: o.y, l: [] });
        lignes[lignes.length - 1].l.push({ x: o.x, w: (o.w - ls) / fs, m: o.m }); o.i = rang++; der = o;
      });
      var D = null, p = n.parentElement; for (; p; p = p.parentElement) { var d = win.getComputedStyle(p); if (d.textDecorationLine !== "none") { D = traits.filter(function (x) { return x[0] === p; })[0]; if (!D) traits.push(D = [p, { textDecorationLine: d.textDecorationLine, textDecorationStyle: d.textDecorationStyle, textDecorationColor: d.textDecorationColor, textDecorationThickness: d.textDecorationThickness, textUnderlineOffset: d.textUnderlineOffset, textDecorationSkipInk: d.textDecorationSkipInk || "auto" }]); break; } if (p === e) break; }
      return { n: n, bouts: bouts, d: D && D[1] };
    });
    var fond = /text/.test(cs.webkitBackgroundClip || cs.backgroundClip || "") ? { im: cs.backgroundImage, c: cs.backgroundColor, sz: cs.backgroundSize, pos: cs.backgroundPosition, w: e.offsetWidth, h: e.offsetHeight } : null;
    if (lignes.length) {               // tout se compte du milieu du texte, pas de celui de sa boîte ; sur une seule ligne, trop longue, le texte reste au milieu de la boîte
      var my = (lignes[0].y + lignes[lignes.length - 1].y) / 2, a = 1e9, b = -1e9, xc; lignes.forEach(function (q) { q.l.forEach(function (p) { a = Math.min(a, p.x - p.w / 2); b = Math.max(b, p.x + p.w / 2); }); }); xc = (a + b) / 2;
      lignes.forEach(function (q) { q.y -= my; q.l.forEach(function (p) { p.x -= xc; }); }); pose(P, trace(c, lignes), c.u && (b - a) * fs > e.clientWidth && cs.textAlign === "center" ? 0 : xc);
    }
    if (tourne) rend(); if (fond) ["background-image", "background-color"].forEach(function (k) { st.setProperty(k, k === "background-color" ? "transparent" : "none", "important"); M.f.push([e, k]); });      // chaque lettre porte sa part du fond
    traits.forEach(function (x) { x[0].style.setProperty("text-decoration-line", "none", "important"); M.f.push([x[0], "text-decoration-line"]); });      // et son bout de trait
    function rend() { ["transform", "rotate", "scale"].forEach(function (k) { st.removeProperty(k); }); if (avant) { e.setAttribute("style", avant); st.setProperty("transition", "none", "important"); } e.offsetWidth; if (avant == null) e.removeAttribute("style"); else e.setAttribute("style", avant); }
    function pose(P, R, xc) {
      P.forEach(function (q) {
        var lx = doc.createElement("mep-lx"), lc = doc.createElement("mep-lc"), lv = doc.createElement("mep-lv"); lc.textContent = q.n.data; if (!vif) lv.setAttribute("aria-hidden", "true");
        q.bouts.forEach(function (b) {
          if (b.blanc) { if (vif) lv.appendChild(doc.createTextNode(b.t)); else { var v = doc.createElement("mep-lb"); v.setAttribute("data-l", b.t.replace(/\s+/g, " ")); lv.appendChild(v); } return; } var m = doc.createElement("mep-lm");
          b.l.forEach(function (o) {
            var s = doc.createElement("mep-ll"), p = o.i == null ? null : R[o.i], t; if (vif) s.textContent = o.t; else s.setAttribute("data-l", o.t); s.style.width = (o.w / o.f).toFixed(4) + "em"; m.appendChild(s); if (!p) return;
            s.setAttribute("data-i", o.i); if (q.d) Object.assign(s.style, q.d); t = []; var ex = (p.x + xc - o.x) * fs / o.f, ey = p.y * fs / o.f;
            if (Math.abs(ex) > 0.001 || Math.abs(ey) > 0.001) t.push("translate(" + ex.toFixed(3) + "em," + ey.toFixed(3) + "em)"); if (Math.abs(p.r) > 0.05) t.push("rotate(" + p.r.toFixed(2) + "deg)"); if (Math.abs(p.s - 1) > 0.002) t.push("scale(" + p.s.toFixed(3) + ")");
            if (t.length) s.style.transform = t.join(" "); s.style.transformOrigin = ((o.w - o.ls) / 2 / o.f).toFixed(3) + "em 62%"; if (p.c) { s.style.color = p.c; s.style.webkitTextFillColor = p.c; }
            else if (fond) { s.style.backgroundImage = fond.im; s.style.backgroundColor = fond.c; s.style.backgroundSize = /px/.test(fond.sz) ? fond.sz : fond.w + "px " + fond.h + "px"; s.style.backgroundPosition = (-(o.x * fs + fond.w / 2 - o.w / 2)).toFixed(1) + "px " + (-(o.y * fs + fond.h / 2 - o.h * fs / 2)).toFixed(1) + "px"; s.style.webkitBackgroundClip = s.style.backgroundClip = "text"; s.style.webkitTextFillColor = "transparent"; }
          });
          lv.appendChild(m);
        });
        if (!vif) lx.appendChild(lc); lx.appendChild(lv); q.n.parentNode.replaceChild(lx, q.n); M.l.push({ n: q.n, lx: lx, e: e });
      });
    }
  }
  function pose(doc, sauf) {           // sauf : le texte qu'on écrit
    var C = doc.__mepCourbes, win = doc.defaultView, M = doc.__mepLx; if (!C && !M && !doc.__mepLxPlus) return;
    if (!M) {
      M = doc.__mepLx = { l: [], f: [], W: 0 }; var st = doc.createElement("style"); st.textContent = CSS; doc.head.appendChild(st);
      var refait = function () { if (!doc.__mepCourbes) return; if (doc.__mepTx) doc.__mepTx.rends(); pose(doc, doc.querySelector("[contenteditable=true]")); };
      win.addEventListener("resize", function () { if (Math.abs(win.innerWidth - M.W) > 0.5) refait(); }); win.addEventListener("load", refait);
      if (doc.fonts) { if (doc.fonts.ready) doc.fonts.ready.then(refait); if (doc.fonts.addEventListener) doc.fonts.addEventListener("loadingdone", refait); }
    }
    rends(doc); M.W = win.innerWidth; C = Object.assign({}, doc.__mepLxPlus, C);      // __mepLxPlus : dans l'éditeur, un texte dont on va prendre les lettres à la main
    Object.keys(C).forEach(function (s) { var l; try { l = doc.querySelectorAll(s); } catch (x) { return; } [].forEach.call(l, function (e) { if (sauf && (e.contains(sauf) || sauf.contains(e))) return; unTexte(e, C[s], M); }); });
    if (doc.__mepLxApres) doc.__mepLxApres();
  }
  var CSS = "mep-lc{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;-webkit-user-select:none;user-select:none}mep-lb::before{content:attr(data-l)}mep-lm,mep-ll{display:inline-block;text-indent:0;white-space:pre}mep-ll{text-align:left}mep-ll[data-l]::before{content:attr(data-l)}";
  return { trace: trace, pose: pose, rends: rends };
})();
