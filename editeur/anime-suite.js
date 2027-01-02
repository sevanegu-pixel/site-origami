/* Origami Atelier : d'une section à l'autre. Pendant qu'on fait défiler la page, une section arrive : elle se déplie, s'ouvre en étoile, se colorie au feutre… ; ou la page
   s'arrête le temps que la suivante remplace celle d'avant, comme on tourne une page. Sert au site (collé par mep.py, avec les seuls passages dont la page a besoin) et à l'éditeur.

     MepSuite.pose(doc, l)        l : [{ s: la section, d: ses réglages (voir anime-suites.js, suiteCompile) }] ; rien : plus rien
     MepSuite.force(doc, oui)     dans l'éditeur, où tout est immobile : les montre (« Voir »)
     MepSuite.scene(S, d, k)      une petite scène de deux sections, pour les images du catalogue et le volet

   Les dessins sont ceux des passages d'une page à l'autre (passage.js : MepPassage dans l'appli, MepVolets sur le site), plus quelques-uns d'ici (E, ci-dessous, dans la même
   forme ; un résultat peut dire en plus « or », le point autour duquel il tourne, en %).
   Deux façons :
     elle arrive     la section suit le défilement, et son effet avance avec elle (q : rien) ou se joue une fois qu'elle est là (q : "une", "chaque")
     d.ti            la page s'arrête : ce qui part tient en place (position:sticky), ce qui arrive aussi, et le défilement d'un écran mène le passage. Il faut un écran entier
                     avant la section ; sinon, elle arrive, simplement. */
var MepSuite = (function () {
  "use strict";
  var V = typeof MepVolets !== "undefined" ? MepVolets : MepPassage, E = Object.create(V.effets), PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, n2 = function (v) { return +v.toFixed(2); };
  var part = function (k, a, b) { return borne((k - a) / (b - a), 0, 1); }, mele = function (a, b, k) { return a + (b - a) * k; }, sorti = function (k) { return 1 - Math.pow(1 - k, 3); };
  function carte(x0, y0, x1, y1, r) { var P = [], i, j, C = [[x1 - r, y0 + r, -PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, PI / 2], [x0 + r, y0 + r, PI]]; for (j = 0; j < 4; j++) for (i = 0; i <= 6; i++) { var a = C[j][2] + i / 6 * PI / 2; P.push([C[j][0] + cos(a) * r, C[j][1] + sin(a) * r]); } return P; }
  var vue = 1;                         // la part de l'écran déjà remplie par la section qui arrive, pour les dessins d'ici qui s'y règlent
  var enPoly = function (P) { return "polygon(" + P.map(function (q) { return n2(q[0]) + "px " + n2(q[1]) + "px"; }).join(",") + ")"; };
/*[deplie]*/
  /* Un rabat de papier : elle pend au bord de celle d'avant et se relève vers nous. */
  E.deplie = function (G) { return { n: function (k) { var a = 88 * G.am * (1 - k); return { or: [50, 0], t: "perspective(" + n2(G.h * 1.7) + "px) rotateX(" + n2(-min(89.5, a)) + "deg)", f: "brightness(" + n2(1 - 0.62 * (1 - k)) + ")", o: a > 89 ? 0 : 1 }; } }; };
  E.deplie.r = "regulier";
/*[/deplie]*/
/*[grandit]*/
  /* Une carte aux coins ronds qui grandit jusqu'aux bords. */
  E.grandit = function (G) { return { n: function (k) { var q = 1 - k, x = G.w * 0.1 * G.am * q, y = min(G.h * 0.3, G.w * 0.05) * G.am * q, r = min(G.w, G.h) * 0.14 * part(q, 0, 0.5); return q <= 0 ? {} : { or: [50, 0], c: enPoly(carte(x, y, G.w - x, G.h - y * 0.5, max(0.1, r))), px: 1, t: "scale(" + mele(1, 0.94, q).toFixed(4) + ")" }; } }; };
  E.grandit.r = "regulier";
/*[/grandit]*/
/*[penche]*/
  E.penche = function (G) { var s = G.s === "g" ? -1 : 1; return { n: function (k) { var q = 1 - k; return { or: [s > 0 ? 0 : 100, 0], t: "translate(0," + n2(7 * q * G.am) + "%) rotate(" + n2(9 * s * q * G.am) + "deg)" }; } }; };
  E.penche.r = "regulier";
/*[/penche]*/
/*[feuille]*/
  /* Elle tombe comme une feuille, en se balançant. */
  E.feuille = function (G) { var g = 1 + G.r() * 0.4; return { n: function (k) { var q = 1 - k, b = sin(k * PI * 3.2 * g) * q; return { or: [50, 20], t: "perspective(" + n2(G.w) + "px) translate(" + n2(15 * b * G.am) + "%," + n2(-34 * q * G.am) + "%) rotate(" + n2(15 * cos(k * PI * 3.2 * g) * q * G.am) + "deg) rotateX(" + n2(34 * b) + "deg) scale(" + n2(1 - 0.28 * q) + ")", o: part(k, 0, 0.18) }; } }; };
  E.feuille.r = "regulier";
/*[/feuille]*/
/*[plonge]*/
  /* On plonge dans la section qui part, et on ressort dans l'autre. */
  E.plonge = function (G) { return { fond: G.c(0, "#000000"), dos: 1, a: function (k) { return { t: "scale(" + n2(1 + 7 * G.am * k * k * k) + ") rotate(" + n2(10 * G.am * k * k) + "deg)", o: 1 - part(k, 0.5, 0.86), f: "blur(" + n2(7 * part(k, 0.4, 0.9)) + "px)" }; }, n: function (k) { return { t: "scale(" + n2(mele(0.55, 1, sorti(part(k, 0.25, 1)))) + ")", o: part(k, 0.3, 0.62) }; } }; };
  E.plonge.r = "regulier";
/*[/plonge]*/
/*[enroule]*/
  /* Elle se déroule comme une affiche, jusqu'au bas de ce qu'on voit d'elle. */
  E.enroule = function (G) { var q = function (k) { return G.h * k * vue; }; return { n: function (k) { return k >= 1 ? {} : { c: enPoly([[-G.w, -G.h], [G.w * 2, -G.h], [G.w * 2, q(k)], [-G.w, q(k)]]), px: 1 }; }, d: function (x, k) {
    if (k <= 0 || k >= 1) return; var y = q(k), r = G.h * (0.085 - 0.055 * k) * G.am + 3, g = x.createLinearGradient(0, y - r, 0, y + r * 1.15), c = G.c(0, "#f6f1e6"); x.save(); x.shadowColor = "rgba(0,0,0,.45)"; x.shadowBlur = r; x.shadowOffsetY = r * 0.5; x.fillStyle = c; x.fillRect(0, y - r, G.w, r * 2.15); x.restore();
    g.addColorStop(0, "rgba(0,0,0,.34)"); g.addColorStop(0.3, "rgba(255,255,255,.34)"); g.addColorStop(0.62, "rgba(0,0,0,.06)"); g.addColorStop(1, "rgba(0,0,0,.5)"); x.fillStyle = g; x.fillRect(0, y - r, G.w, r * 2.15);
  } }; };
  E.enroule.r = "regulier";
/*[/enroule]*/

  /* ---------- d'un résultat { o, t, c, f, m } compté en % d'un écran, au style d'un élément posé quelque part dans cet écran ---------- */
  function lisPoly(c, w, h) {          // les points d'un clip-path, en px ; rien : on ne sait pas le lire
    var m = /^(polygon|circle|inset)\((.*)\)$/.exec((c || "").trim()), v = function (t, L) { var n = 0, q = /(-?[\d.]+(?:e-?\d+)?)(px|%)?/, s = t.replace(/^calc\((.*)\)$/, "$1"); s.replace(/([+-])\s+/g, "$1").split(/\s+/).forEach(function (x) { var z = q.exec(x.replace(/^\+/, "")); if (z) n += z[2] === "%" ? z[1] * L / 100 : +z[1]; }); return n; }, a, i, P = [];
    var mots = function (s) { var r = [], p = 0, d = ""; s.split("").forEach(function (x) { if (x === "(") p++; if (x === ")") p--; if (x === " " && !p) { if (d) r.push(d); d = ""; } else d += x; }); if (d) r.push(d); return r; };
    if (!m) return null; if (m[1] === "circle") { a = /^([\d.]+)px at ([-\d.]+)% ([-\d.]+)%$/.exec(m[2]); if (!a) return null; for (i = 0; i < 72; i++) P.push([a[2] * w / 100 + cos(i / 36 * PI) * a[1], a[3] * h / 100 + sin(i / 36 * PI) * a[1]]); return P; }
    if (m[1] === "inset") { a = mots(m[2].split(" round ")[0]); i = [v(a[0], h), v(a[1] || a[0], w), v(a[2] || a[0], h), v(a[3] || a[1] || a[0], w)]; return [[i[3], i[0]], [w - i[1], i[0]], [w - i[1], h - i[2]], [i[3], h - i[2]]]; }
    a = m[2].replace(/^(evenodd|nonzero),\s*/, "").split(/,(?![^(]*\))/); for (i = 0; i < a.length; i++) { var q = mots(a[i]); if (q.length < 2) return null; P.push([v(q[0], w), v(q[1], h)]); } return P;
  }
  function convexe(P) { var s = 0, i, n = P.length; for (i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n], c = P[(i + 2) % n], z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (abs(z) < 0.5) continue; if (s && z * s < 0) return 0; s = z > 0 ? 1 : -1; } return s; }
  function commun(P, C) {              // P coupé par C, qui est convexe (Sutherland et Hodgman)
    var s = convexe(C), i, j, n = C.length; if (!s) return null;
    for (i = 0; i < n && P.length; i++) { var a = C[i], b = C[(i + 1) % n], ux = b[0] - a[0], uy = b[1] - a[1], R = []; if (abs(ux) + abs(uy) < 0.01) continue; var d = function (p) { return ((p[1] - a[1]) * ux - (p[0] - a[0]) * uy) * s; }; for (j = 0; j < P.length; j++) { var p = P[j], q = P[(j + 1) % P.length], dp = d(p), dq = d(q); if (dp >= 0) R.push(p); if (dp >= 0 !== dq >= 0) { var k = dp / (dp - dq); R.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } } P = R; }
    return P;
  }
  function enPx(t, w, h) { return t.replace(/translate(X|Y|3d)?\(([^)]*)\)/g, function (x, q, a) { return "translate" + (q || "") + "(" + a.split(",").map(function (v, i) { v = v.trim(); return v.slice(-1) === "%" ? n2(parseFloat(v) * (q === "Y" || i === 1 ? h : w) / 100) + "px" : v; }).join(",") + ")"; }); }
  var CLES = ["opacity", "transform", "transform-origin", "-webkit-clip-path", "clip-path", "filter", "-webkit-mask-image", "mask-image", "-webkit-mask-size", "mask-size", "-webkit-mask-position", "mask-position", "-webkit-mask-repeat", "mask-repeat", "will-change", "transition"];      // transition : le gabarit en a souvent une, qui ferait traîner chaque image
  /* vu : pour une section qui arrive, la part de l'écran déjà remplie : la découpe s'y joue, on ne la rate pas parce qu'elle est plus bas que l'écran.
     r : le résultat ; w, h : l'écran ; e : { x, y, w, h } l'élément dans cet écran ; b : ce que l'élément a déjà (repos) */
  function style(r, w, h, e, b, vu) {
    var S = {}, I = function (k, v) { S[k] = v; }, c; if (r.o != null && r.o !== "") I("opacity", String(n2(r.o * (b.o == null ? 1 : b.o)))); if (r.f || r.f0) I("filter", (b.f ? b.f + " " : "") + r.f);
    if (r.t && r.t !== "none") { var or = r.or || [50, 50], cx = n2(or[0] * w / 100 - e.x), cy = n2(or[1] * h / 100 - e.y); I("transform-origin", "0 0"); I("transform", "translate(" + cx + "px," + cy + "px) " + enPx(r.t, w, h) + " translate(" + -cx + "px," + -cy + "px)" + (b.t ? " translate(" + b.ox + "px," + b.oy + "px) " + b.t + " translate(" + -b.ox + "px," + -b.oy + "px)" : "")); I("will-change", "transform"); }
    if (r.c && r.c !== "none") {
      var P = lisPoly(r.c, w, h); if (P) { P = P.map(function (q) { return [q[0] - e.x, q[1] * (vu || 1) - e.y]; }); if (b.c) { var C = lisPoly(b.c, e.w, e.h); if (C) { var Q = convexe(C) ? commun(P, C) : convexe(P) ? commun(C, P) : null; if (Q) P = Q; } } c = P.length > 2 ? enPoly(P) : "polygon(0 0,0 0,0 0)"; } else c = r.c; I("-webkit-clip-path", c); I("clip-path", c);
    }
    if (r.m && r.m !== "none") ["-webkit-mask-", "mask-"].forEach(function (k) { I(k + "image", r.m); I(k + "size", n2(w) + "px " + n2(h) + "px"); I(k + "position", n2(-e.x) + "px " + n2(-e.y) + "px"); I(k + "repeat", "no-repeat"); });
    if (Object.keys(S).length) I("transition", "none"); return S;
  }
  function met(el, S) { var A = el.__mepSuiteA, a = el.__mepSuiteS || {}; if (!A) { if (!Object.keys(S).length) return; A = el.__mepSuiteA = {}; CLES.forEach(function (k) { A[k] = [el.style.getPropertyValue(k), el.style.getPropertyPriority(k)]; }); } CLES.forEach(function (k) { if (S[k] === a[k]) return; if (S[k] == null) { var v = A[k]; if (v[0]) el.style.setProperty(k, v[0], v[1]); else el.style.removeProperty(k); } else el.style.setProperty(k, S[k], "important"); }); el.__mepSuiteS = S; if (!Object.keys(S).length) { delete el.__mepSuiteA; delete el.__mepSuiteS; if (!el.getAttribute("style")) el.removeAttribute("style"); } }
  function prepare(d, w, h, y) { var J = V.prepare(Object.assign({ e: E[d.t] }, d), w, h, { x: 50, y: y || 50, nom: d.x || "", police: d.po }); if (!J) return null; if (!d.r && !E[d.t].r) J.rythme = function (k) { return 0.35 * k + 0.65 * k * k * (3 - 2 * k); }; var a = J.N(0.25), b = J.N(0.75); J.deux = a.o === 0 && b.o !== 0; J.muet = J.devant === "a" || !J.D && JSON.stringify(J.N(0)) === "{}"; return J; }      // deux : tout se referme, puis s'ouvre ; muet : c'est ce qui part qui bouge, il faut que la page s'arrête

  /* ---------- dans une page ---------- */
  function Page(doc) {
    var win = doc.defaultView, P = { doc: doc }, L = [], cle = "", h = 0, avant = 0, vh = 0, W = 0, H = 0, tard = 0, force = false, fond = null, vu = 0, nb = 0, calme = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches), doigt = !!(win.matchMedia && win.matchMedia("(pointer: coarse)").matches);
    var vif = function () { return L.length && !calme && (force || !doc.documentElement.classList.contains("mep-edit")); }, defile = function () { return max(0, win.scrollY || doc.documentElement.scrollTop || 0); };
    /* Ce qui tient en place. Une section peut partir dans un passage et être arrivée dans celui d'avant : chaque passage (cle) dit sa part, et elles se cumulent. */
    var TENU = ["position", "top", "bottom", "z-index"], tient = function (e, cle, p) {
      var T = e.__mepSuiteT || (e.__mepSuiteT = {}), R = {}, n = 0, q; if (p) T[cle] = p; else delete T[cle]; for (q in T) { n++; Object.assign(R, T[q]); }
      if (n && !e.__mepSuiteP) e.__mepSuiteP = TENU.map(function (k) { return [e.style.getPropertyValue(k), e.style.getPropertyPriority(k)]; });
      if (e.__mepSuiteP) TENU.forEach(function (k, i) { var v = e.__mepSuiteP[i]; if (R[k] != null) e.style.setProperty(k, R[k], "important"); else if (v[0]) e.style.setProperty(k, v[0], v[1]); else e.style.removeProperty(k); });
      if (!n) { delete e.__mepSuiteT; delete e.__mepSuiteP; if (!e.getAttribute("style")) e.removeAttribute("style"); }
    };
    var toile = function (I, oui) { if (oui && !I.boite) { I.boite = doc.createElement("mep-suite"); I.boite.setAttribute("aria-hidden", "true"); I.toile = doc.createElement("canvas"); I.boite.appendChild(I.toile); I.x = I.toile.getContext("2d"); doc.body.appendChild(I.boite); } else if (!oui && I.boite) { I.boite.remove(); I.boite = I.toile = I.x = null; } };
    var lache = function (I, q) { (q === "a" ? I.avant : I.apres).forEach(function (t) { tient(t.e, q + I.i, null); }); }, pose_ = function (I) { I.avant.forEach(function (t) { tient(t.e, "a" + I.i, Object.assign({ position: "sticky", top: n2(t.ey) + "px" }, I.J.devant === "a" && I.colle === 1 ? { "z-index": "1" } : {})); }); };
    var repose = function (I) {        // plus rien de l'effet : la page telle qu'elle est
      if (I.etat) { I.etat = 0; I.avant.concat(I.apres, [I.X]).forEach(function (q) { met(q.e, {}); }); } toile(I, false); lache(I, "a"); lache(I, "n"); I.colle = 0;
    };
    var clair = function (l) { return l.every(function (q) { var c = win.getComputedStyle(q.e), m = /^rgba?\(([^)]+)\)/.exec(c.backgroundColor), a = m && m[1].split(","); return c.backgroundImage === "none" && !(a && (a.length < 4 || +a[3] > 0.6)) && !q.e.querySelector(":scope>mep-b,:scope>mep-d"); }); };
    var bouche = function (e) { var q = e.parentElement; while (q && q !== doc.documentElement) { var c = win.getComputedStyle(q); if (q !== doc.body && (/(auto|scroll|hidden)/.test(c.overflowX + c.overflowY)) || c.transform !== "none" && q !== doc.body) return true; q = q.parentElement; } return false; };      // un parent qui défile ou qui coupe : rien ne peut y tenir en place
    P.mesure = function () {
      L.forEach(repose); W = doc.documentElement.clientWidth; var v = win.innerHeight; if (!(doigt && vh && abs(v - vh) < 160 && W === vu)) vh = v; vu = W; H = doc.documentElement.scrollHeight; var y = defile(), fin = 0, mx = H - vh;
      var boite = function (e) {     // sa place dans la page ; celle de la mise en page, pas celle que lui donne une transformation (un gabarit qui déplie ses sections les mesure en travers)
        var r = e.getBoundingClientRect(), q = e, o = { e: e, x: r.left + (win.scrollX || 0), y: r.top + y, w: r.width, h: r.height }; if (win.getComputedStyle(e).transform === "none" || e.offsetHeight == null) return o;
        o.w = e.offsetWidth; o.h = e.offsetHeight; o.x = o.y = 0; while (q) { o.x += q.offsetLeft + (q === e ? 0 : q.clientLeft); o.y += q.offsetTop + (q === e ? 0 : q.clientTop); q = q.offsetParent; } return o;
      }, flux = function (e) { return e.offsetHeight > 0 && !/^(fixed|absolute)$/.test(win.getComputedStyle(e).position) && !/^MEP-(FIL|D|O|X|SUITE|LUM|CUR)$/.test(e.tagName); };
      L.forEach(function (I) { I.avant = []; I.apres = []; I.ti = 0; I.attend = 0; Object.assign(I.X, boite(I.X.e)); }); L.sort(function (a, b) { return a.X.y - b.X.y; });
      L.forEach(function (I) {
        var q = I.X, e = q.e, d = I.d; I.ok = q.h > 8 && q.w > 8; if (!I.ok) return; q.b = repos(win.getComputedStyle(e), q); I.h = min(q.h, vh); I.J = prepare(d, q.w, I.h, 30); if (!I.J) { I.ok = false; return; }
        if ((d.ti || I.J.muet) && q.y >= vh - 2 && q.y <= mx + 1 && q.y - vh >= fin - 2 && !bouche(e)) {
          var A = [], N = [], f = e, t; while ((f = f.previousElementSibling)) if (flux(f)) { t = boite(f); if (t.y + t.h > q.y - vh + 1) A.push(t); else break; } f = e; N.push(boite(e)); var suite = function (f) { while ((f = f.nextElementSibling)) if (flux(f)) { t = boite(f); if (t.y < q.y + vh - 1) N.push(t); else return; } }; suite(e); if (e.parentElement !== doc.body) { var par = e; while (par.parentElement && par.parentElement !== doc.body) par = par.parentElement; suite(par); }
          if (A.length && A.reduce(function (s, t) { return s + min(t.y + t.h, q.y) - max(t.y, q.y - vh); }, 0) > vh * 0.5) {
            I.ti = 1; fin = q.y; I.de = q.y - vh; I.h = vh; I.J = prepare(d, W, vh); A.concat(N).forEach(function (t) { t.b = repos(win.getComputedStyle(t.e), t); }); A.forEach(function (t) { t.ey = t.y - I.de; }); N.forEach(function (t) { t.ey = t.y - q.y; }); I.avant = A; I.apres = N; I.clairN = clair(N); I.clairA = clair(A);
            pose_(I);
          }
        }
        if (!I.ti) { if (I.J.muet) { I.ok = false; return; } I.zone = min(I.h, vh) * borne((d.z || 62) / 100, 0.1, 1.2); I.de = q.y - vh * 0.98; I.a = min(I.de + I.zone, mx); if (I.a - I.de < 30) I.de = I.a - 30; I.seuil = min(I.de + min(I.h, vh) * 0.3, mx - 2); if (q.y < vh * 0.35) I.ok = false; if (I.fait == null && d.q && y > q.y + q.h) I.fait = 1; }
      });
      /* Une section qui arrive d'elle-même, prise dans un passage où la page s'arrête : si elle est de celles d'avant, elle a fini d'arriver quand il commence ; si elle est de celles d'après, elle attend, cachée, qu'il soit fini. */
      L.forEach(function (T) { if (T.ti) L.forEach(function (I) { if (!I.ok || I.ti) return; var dans = function (t) { return t.e === I.X.e; }; if (T.avant.some(dans)) { I.a = max(min(I.a, T.de), I.de + 1); I.seuil = min(I.seuil, I.de + (I.a - I.de) * 0.5); } T.apres.forEach(function (t) { if (dans(t) && I.de < T.de + vh) { t.seul = 1; I.attend = T.de + vh; I.de = I.attend; I.a = min(I.de + max(120, I.zone * 0.7), mx); I.seuil = min(I.de + 20, mx - 2); if (I.a - I.de < 24) { I.ok = false; t.seul = 0; } } }); }); });
    };
    /* Ce que l'élément a déjà, et que l'effet garde. Un gabarit qui fait apparaître ses sections (une transition, et pour l'instant invisible, pliée, rétrécie…) : on prend l'état où elles finiront. */
    var repos = function (c, q) {
      var R = { o: +c.opacity, t: c.transform && c.transform !== "none" ? c.transform : "", c: c.clipPath && c.clipPath !== "none" ? c.clipPath : "", f: c.filter && c.filter !== "none" ? c.filter : "" }, o = (c.transformOrigin || "0 0").split(" ").map(parseFloat), m, P; R.ox = o[0] || 0; R.oy = o[1] || 0;
      if (/(^|[ ,])(all|transform|opacity|filter|clip-path|-webkit-clip-path)/.test(c.transitionProperty || "") && /[1-9]/.test(c.transitionDuration || "") || c.animationName && c.animationName !== "none") {
        R.o = 1; if (/blur/.test(R.f)) R.f = ""; m = /^matrix\((.*)\)$/.exec(R.t); m = m && m[1].split(",").map(Number); if (!m || max(abs(Math.hypot(m[0], m[1]) - 1), abs(Math.hypot(m[2], m[3]) - 1)) > 0.3 || abs(m[4]) > q.w * 0.06 || abs(m[5]) > q.h * 0.06 + 20) R.t = "";
        if (R.c && (P = lisPoly(R.c, q.w, q.h)) && P.reduce(function (s, a, i) { var b = P[(i + 1) % P.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2 < q.w * q.h * 0.5 && P.reduce(function (s, a, i) { var b = P[(i + 1) % P.length]; return s + b[0] * a[1] - a[0] * b[1]; }, 0) / 2 < q.w * q.h * 0.5) R.c = "";
      } return R;
    };
    var dessine = function (I, k, fixe) {
      if (!I.J.D || k <= 0 || k >= 1) { if (I.boite) I.boite.style.setProperty("display", "none", "important"); return; } toile(I, true); var w = fixe ? W : I.X.w, h = I.h, g = fixe ? 0 : max(0, -I.X.x); if (!fixe) w = min(W, I.X.x + w) - max(0, I.X.x); var q = min(1.5, win.devicePixelRatio || 1, 2200 / max(w, h)), s = I.boite.style, a = Math.round(w * q), b = Math.round(h * q);
      s.cssText = (fixe ? "position:fixed!important;left:0!important;top:0" : "position:absolute!important;left:" + n2(max(0, I.X.x)) + "px!important;top:" + n2(I.X.y) + "px") + "!important;width:" + n2(w) + "px!important;height:" + n2(h) + "px!important"; if (I.toile.width !== a || I.toile.height !== b) { I.toile.width = a; I.toile.height = b; }
      var x = I.x; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, a, b); x.setTransform(q, 0, 0, q, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.lineCap = x.lineJoin = "round"; x.shadowColor = "transparent"; x.save(); x.translate(-g, 0); I.J.D(x, k); x.restore();
    };
    var montre = function (I, k) {     // k : où en est le passage, de 0 à 1
      var J = I.J, kk;
      if (I.ti) {
        kk = J.rythme(k); var A = J.A(kk), N = J.N(kk), a = Object.assign({}, A), n = Object.assign({}, N); if (I.clairN && J.devant !== "a" && !J.deux) a.o = (a.o == null ? 1 : a.o) * (1 - part(k, 0.12, 0.7)); if (I.clairA && J.devant === "a") n.o = (n.o == null ? 1 : n.o) * part(k, 0.3, 0.85);
        I.avant.forEach(function (t) { met(t.e, style(a, W, vh, { x: t.x, y: t.ey, w: t.w, h: t.h }, t.b)); }); I.apres.forEach(function (t) { met(t.e, style(t.seul || k <= 0 && J.devant !== "a" ? { o: 0 } : n, W, vh, { x: t.x, y: t.ey, w: t.w, h: t.h }, t.b)); }); I.etat = 1; dessine(I, kk, true); return;
      }
      kk = J.rythme(J.deux ? 0.5 + k / 2 : k); vue = borne((vh - I.X.y + defile()) / I.h, 0.08, 1); var r = J.N(kk); if (I.attend) { r = Object.assign({}, r); r.o = (r.o == null ? 1 : r.o) * part(k, 0, 0.3); } met(I.X.e, style(r, I.X.w, I.h, { x: 0, y: 0, w: I.X.w, h: I.X.h }, I.X.b, J.D || r.t ? 1 : vue)); I.etat = 1; dessine(I, kk, false); vue = 1;
    };
    var passe = function (I, y, dt, sec) { // rend « oui » tant que ça bouge
      if (!I.ok) return false; var p, neuf = I.k == null;
      if (I.ti) {
        p = borne((y - I.de) / vh, 0, 1); if (neuf || sec) I.k = p; else I.k += (p - I.k) * (1 - Math.exp(-dt * 14)); if (abs(p - I.k) < 0.0008) I.k = p; var la = y > I.de - 1 && y < I.de + vh - 0.5 || I.k > 0 && I.k < 1 && y > I.de - 2 && y < I.de + vh * 1.02;
        if (y >= I.de + vh - 0.5) { if (I.colle !== 2) { repose(I); I.colle = 2; } I.k = 1; return false; }      // passée : chacun retrouve sa place, celle d'avant est déjà plus haut que l'écran
        if (I.colle === 2) { I.colle = 0; pose_(I); }
        if (la && I.colle !== 1) { I.colle = 1; I.apres.forEach(function (t) { tient(t.e, "n" + I.i, Object.assign({ position: "sticky", bottom: n2(vh - t.ey - t.h) + "px" }, I.J.devant === "a" ? { "z-index": "0" } : {})); }); pose_(I); if (I.J.fond) pan(I.J.fond); }
        if (!la && I.colle === 1) { I.colle = 0; lache(I, "n"); I.avant.concat(I.apres).forEach(function (t) { met(t.e, {}); }); pose_(I); toile(I, false); I.etat = 0; pan(""); I.k = p; return false; }
        if (la) montre(I, I.k); return I.k !== p;
      }
      if (I.attend && y < I.attend - 0.5) { if (I.etat) { I.etat = 0; toile(I, false); } I.k = 0; I.part = 0; if (I.d.q === "chaque") I.fait = 0; return false; }      // un autre passage la tient encore
      if (I.d.q) {                     // elle se joue d'elle-même une fois là
        if (I.fait === 1 && (I.d.q === "une" || y > I.X.y - vh)) { if (I.etat) repose(I); return false; } if (I.d.q === "chaque" && y < I.X.y - vh - 2) { I.fait = 0; I.k = 0; } if (y > I.seuil && !I.part) I.part = 1;
        if (!I.part) { I.k = 0; if (y > I.X.y - vh * 1.6) montre(I, 0); else if (I.etat) repose(I); return false; } I.k = min(1, (I.k || 0) + dt * 1000 / I.duree); if (I.k >= 1) { I.fait = 1; I.part = 0; repose(I); return false; } montre(I, I.k); return true;
      }
      p = borne((y - I.de) / (I.a - I.de), 0, 1); if (neuf || sec) I.k = p; else I.k += (p - I.k) * (1 - Math.exp(-dt * 14)); if (abs(p - I.k) < 0.0008) I.k = p;
      if (I.k >= 1 || y < I.X.y - vh * 1.6) { if (I.etat) repose(I); } else montre(I, I.k); return I.k !== p;
    };
    var pan = function (c) { if (c && !fond) { fond = doc.createElement("mep-suite"); fond.setAttribute("aria-hidden", "true"); fond.setAttribute("data-f", ""); doc.body.appendChild(fond); } if (fond) { if (c) { fond.style.background = c; doc.body.setAttribute("data-mepsuite", "f"); } else { fond.remove(); fond = null; doc.body.removeAttribute("data-mepsuite"); } } };
    var image = function (nu) {
      h = 0; if (!vif()) { avant = 0; return; } var dt = avant ? min(0.05, (nu - avant) / 1000) : 0.016, y = defile(), b = false; avant = nu; L.forEach(function (I) { if (passe(I, y, dt)) b = true; }); if (fond && !L.some(function (I) { return I.ti && I.colle === 1 && I.J.fond; })) pan(""); if (b) h = win.requestAnimationFrame(image); else avant = 0;
    };
    var reveille = function () { if (!h && vif()) h = win.requestAnimationFrame(image); };
    var tout = function (sec) { if (vif()) { P.mesure(); doc.body.setAttribute("data-mepsuitel", doc.body.getBoundingClientRect().bottom + defile() > H - 3 ? "b" : ""); var y = defile(); L.forEach(function (I) { passe(I, y, 0.016, sec); }); reveille(); } else { L.forEach(repose); pan(""); doc.body.removeAttribute("data-mepsuitel"); } };
    var refait = function () { win.clearTimeout(tard); tard = win.setTimeout(function () { tout(true); }, 150); };
    /* Un lien vers un endroit de la page : tout reprend sa place le temps que le navigateur y aille, sinon il viserait une section qui tient encore en haut. */
    doc.addEventListener("click", function (ev) { var a = ev.target.closest && ev.target.closest("a[href*='#']"); if (!a || !vif() || !L.some(function (I) { return I.ti; })) return; L.forEach(function (I) { if (I.ti) { repose(I); I.k = null; } }); win.setTimeout(function () { tout(true); }, 60); }, true);
    win.addEventListener("scroll", reveille, { passive: true }); win.addEventListener("resize", refait); win.addEventListener("load", refait); win.addEventListener("beforeprint", function () { L.forEach(repose); pan(""); }); win.addEventListener("afterprint", refait); doc.addEventListener("visibilitychange", reveille); var vieux = 0;
    if (win.ResizeObserver) new win.ResizeObserver(function () { var n = doc.body.offsetHeight; if (L.length && abs(n - vieux) > 1) { vieux = n; refait(); } }).observe(doc.body);
    P.pose = function (l) {
      var c = JSON.stringify(l || []), N = []; (l || []).forEach(function (x) { var e = null; try { e = doc.querySelector(x.s); } catch (z) {} if (e && E[x.d.t]) N.push({ e: e, d: x.d }); });
      if (c === cle && N.length === L.length && N.every(function (n, i) { return L[i].X.e === n.e; })) { if (L.length) refait(); return; } cle = c; L.forEach(repose); pan(""); L = N.map(function (n) { var I = { i: nb++, X: { e: n.e }, d: n.d, avant: [], apres: [] }; I.duree = borne(+n.d.d || 1100, 100, 8000); return I; }); tout(true);
    };
    P.force = function (oui) { if (force === !!oui) return; force = !!oui; L.forEach(function (I) { I.k = null; I.fait = null; I.part = 0; }); tout(true); };
    P.etat = function () { return L.map(function (I) { return { k: I.k, ti: I.ti, ok: I.ok, colle: I.colle, de: I.de, a: I.ti ? I.de + vh : I.a }; }); };
    P.haut = function (e) { var r = null; L.forEach(function (I) { [I.X].concat(I.avant, I.apres).forEach(function (q) { if (q.e === e && q.y != null) r = q.y; }); }); return r; };
    return P;
  }
  function pose(doc, l) { var P = doc.__mepSuite; if (!P) { if (!l || !l.length) return; P = doc.__mepSuite = Page(doc); } P.pose(l); }

  /* ---------- la petite scène ---------- */
  /* S : { a, n : les deux petites sections, c : la toile, w, h } ; k : de 0 (celle d'avant) à 1 (la suivante) */
  function scene(S, d, k) {
    var J = S.J && S.cle === JSON.stringify(d) ? S.J : S.J = prepare(d, S.w, S.h); S.cle = JSON.stringify(d); if (!J) return; var ti = d.ti || J.muet, kk, e = { x: 0, y: 0, w: S.w, h: S.h }, b = {}, A = {}, N, y = ti ? 0 : 1 - k; kk = ti ? J.rythme(k) : J.rythme(J.deux ? 0.5 + part(k, 0.04, 0.94) / 2 : part(k, 0.04, 0.94)); vue = ti ? 1 : max(0.08, k); N = J.N(kk); if (ti) A = J.A(kk);
    S.a.parentNode.style.transform = ti ? "" : "translateY(" + n2(-100 * k) + "%)"; S.n.parentNode.style.transform = ti ? "" : "translateY(" + n2(100 * y) + "%)"; S.a.parentNode.style.zIndex = ti && J.devant === "a" ? 2 : 1; S.n.parentNode.style.zIndex = ti && J.devant === "a" ? 1 : 2; if (S.fond) S.fond.style.background = ti && J.fond || "";
    met(S.a, ti && k >= 1 ? { opacity: "0" } : style(A, S.w, S.h, e, b)); met(S.n, ti && k <= 0 && J.devant !== "a" ? { opacity: "0" } : style(N, S.w, S.h, e, b, ti || J.D || N.t ? 1 : max(0.08, k)));
    var q = S.c.width / S.w, x = S.c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S.c.width, S.c.height); if (J.D && kk > 0 && kk < 1) { x.setTransform(q, 0, 0, q, 0, ti ? 0 : y * S.h * q); x.globalAlpha = 1; x.lineCap = x.lineJoin = "round"; x.save(); J.D(x, kk); x.restore(); } vue = 1;
  }
  return { pose: pose, force: function (doc, oui) { if (doc.__mepSuite) doc.__mepSuite.force(oui); }, scene: scene, muet: function (t) { var J = prepare({ t: t }, 1000, 700); return !!J && J.muet; }, style: style, commun: commun, lis: lisPoly };
})();
