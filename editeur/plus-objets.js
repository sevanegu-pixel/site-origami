/* Origami Atelier : chez le visiteur, quatre choses qu'un objet peut avoir en plus. Ce script n'est dans une page que si elle en a (mep.py). doc.__mepPlusO, posé par
   applique.js, dit qui a quoi : { sélecteur : { b : une bulle, su : « Lire la suite », la : un texte à la largeur de son cadre, cf : un texte écrit dans une forme } } (plus-objets-volet.js).
     b   { t : le texte, im : une image, hi : sa hauteur, ou : "" dessus, b dessous, g à gauche, d à droite, bg, c, bd : couleurs, fs, l : largeur, r : arrondi, n : sans pointe, dl : délai (ms), cl : au clic }
     su  { t : « Lire la suite », f : « Réduire », u : une seule fois (le bouton s'en va), c : sa couleur, n : sans trait dessous, fd : les dernières lignes s'effacent }
     la  { l : chaque ligne à sa taille, min, max : en pixels } */
function mepObjets(doc) {
  var win = doc.defaultView, M = doc.__meppO || (doc.__meppO = {}), O = doc.__mepPlusO || {}, H = doc.documentElement, edition = H.classList.contains("mep-edit");
  var tous = function (s) { try { return [].slice.call(doc.querySelectorAll(s)); } catch (e) { return []; } }, borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var calme = function () { return !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches); }, recale = function () { if (typeof mepCale === "function") mepCale(doc); };
  var qui = function (k) { var l = []; Object.keys(O).forEach(function (s) { if (O[s][k]) tous(s).forEach(function (e) { l.push([e, O[s][k], s]); }); }); return l; };

  /* ----- une bulle ----- */
  function ote() { var b = M.bulle; if (!b) return; M.bulle = null; if (b.e.getAttribute("aria-describedby") === "mepp-bulle") b.e.removeAttribute("aria-describedby"); b.n.removeAttribute("id"); b.n.style.opacity = "0"; win.setTimeout(function () { b.n.remove(); }, 200); }
  function bulle(e, o, x, y) {         // x, y : où est la souris, pour un objet plus grand que l'écran
    if (M.bulle && M.bulle.e === e) return; ote(); if (!o.t && !o.im) return;
    var n = doc.createElement("mep-p"), i = doc.createElement("mep-p"), d = doc.createElement("mep-p"), bord = o.bd ? "1.5px solid " + o.bd : "0", fond = o.bg || "#14121c"; n.id = "mepp-bulle"; n.setAttribute("role", "tooltip");
    n.style.cssText = "position:fixed;left:0;top:0;z-index:2147483600;box-sizing:border-box;width:max-content;max-width:" + Math.min(+o.l || 260, H.clientWidth - 24) + "px;padding:" + (o.im && !o.t ? "6px" : ".6em .85em") + ";border-radius:" + (o.r == null ? 8 : +o.r) + "px;pointer-events:" + (o.cl ? "auto" : "none") + ";opacity:0;transition:opacity .18s,translate .18s;box-shadow:0 8px 28px #0007;text-align:left;line-height:1.35;letter-spacing:normal;text-transform:none";
    n.style.background = fond; n.style.color = o.c || "#ffffff"; n.style.border = bord; n.style.fontSize = (+o.fs || 15) + "px";
    if (o.im) { var g = doc.createElement("img"); g.alt = ""; g.src = o.im; g.style.cssText = "display:block;max-width:100%;border-radius:" + Math.max(0, (o.r == null ? 8 : +o.r) - 3) + "px;object-fit:cover;width:100%;height:" + (+o.hi || 140) + "px;margin:0 0 " + (o.t ? ".5em" : "0"); g.onload = function () { cale(); }; n.appendChild(g); }
    if (o.t) { d.style.cssText = "display:block;white-space:pre-line;position:relative"; d.textContent = o.t; n.appendChild(d); }
    i.style.cssText = "position:absolute;width:12px;height:12px;rotate:45deg;z-index:-1"; i.style.background = fond; if (!o.n) n.appendChild(i);
    doc.body.appendChild(n); M.bulle = { e: e, n: n }; if (!e.getAttribute("aria-describedby")) e.setAttribute("aria-describedby", "mepp-bulle");
    var cale = function () {
      var q = e.getBoundingClientRect(), W = H.clientWidth, h = win.innerHeight, w = n.offsetWidth, t = n.offsetHeight, e0 = o.n ? 8 : 12, ou = o.ou || "h", cx = (Math.max(q.left, 0) + Math.min(q.right, W)) / 2, cy = (Math.max(q.top, 0) + Math.min(q.bottom, h)) / 2; if (x != null && q.width > W * 0.7) cx = x; if (y != null && q.height > h * 0.7) cy = y;
      if (ou === "h" && q.top - e0 - t < 4 && q.bottom + e0 + t < h) ou = "b"; else if (ou === "b" && q.bottom + e0 + t > h - 4 && q.top - e0 - t > 4) ou = "h"; else if (ou === "g" && q.left - e0 - w < 4) ou = q.right + e0 + w < W ? "d" : "h"; else if (ou === "d" && q.right + e0 + w > W - 4) ou = q.left - e0 - w > 4 ? "g" : "h";
      var X = ou === "g" ? q.left - e0 - w : ou === "d" ? q.right + e0 : cx - w / 2, Y = ou === "h" ? q.top - e0 - t : ou === "b" ? q.bottom + e0 : cy - t / 2; X = borne(X, 8, Math.max(8, W - w - 8)); Y = borne(Y, 8, Math.max(8, h - t - 8)); n.style.left = X + "px"; n.style.top = Y + "px";
      if (ou === "h" || ou === "b") { i.style.left = borne(cx - X - 6, 10, w - 22) + "px"; i.style[ou === "h" ? "bottom" : "top"] = "-6px"; } else { i.style.top = borne(cy - Y - 6, 10, t - 22) + "px"; i.style[ou === "g" ? "right" : "left"] = "-6px"; }
      if (o.bd) { var s = { h: ["right", "bottom"], b: ["left", "top"], g: ["right", "top"], d: ["left", "bottom"] }[ou]; i.style.borderRight = i.style.borderLeft = i.style.borderTop = i.style.borderBottom = "0"; s.forEach(function (c) { i.style["border" + c.charAt(0).toUpperCase() + c.slice(1)] = bord; }); i.style.zIndex = "0"; }
      n.style.translate = { h: "0 6px", b: "0 -6px", g: "6px 0", d: "-6px 0" }[ou];
    };
    cale(); void n.offsetWidth; n.style.opacity = "1"; if (calme()) n.style.transition = "none"; n.style.translate = "0 0";
  }
  M.montreBulle = bulle; M.oteBulle = ote;
  function laBulle(t) { for (; t && t.nodeType === 1; t = t.parentElement) for (var s in O) { if (!O[s].b) continue; try { if (t.matches(s)) return [t, O[s].b]; } catch (x) {} } return null; }
  if (!M.ecoute) {
    M.ecoute = 1; var att = 0, doigt = 0, montre = function (x, ev, d) { win.clearTimeout(att); att = win.setTimeout(function () { bulle(x[0], x[1], ev && ev.clientX, ev && ev.clientY); }, d); }, la = function (ev) { return doc.documentElement.classList.contains("mep-edit") || !ev.target || ev.target.nodeType !== 1 ? null : laBulle(ev.target); };
    O = {}; laBulle = (function (f) { return function (t) { O = doc.__mepPlusO || {}; return f(t); }; })(laBulle);      // les réglages du moment, pas ceux du premier passage
    doc.addEventListener("pointerover", function (ev) { if (ev.pointerType === "touch") return; var x = la(ev); if (x && !x[1].cl) montre(x, ev, x[1].dl == null ? 120 : +x[1].dl); else if (!x && M.bulle && !M.bulle.fixe) { win.clearTimeout(att); ote(); } else if (!x) win.clearTimeout(att); });
    doc.addEventListener("pointerdown", function (ev) { doigt = ev.pointerType === "touch" ? 1 : 0; });
    doc.addEventListener("click", function (ev) {      // au doigt, ou quand elle ne vient qu'au clic ; sur un lien, le lien passe d'abord
      var x = la(ev), b = M.bulle; if (b && b.n.contains(ev.target)) return; if (!x) { if (b) ote(); return; } if (!x[1].cl && (!doigt || (ev.target.closest("a[href]")))) return;
      if (b && b.e === x[0]) { ote(); return; } bulle(x[0], x[1], ev.clientX, ev.clientY); if (M.bulle) M.bulle.fixe = 1;
    });
    doc.addEventListener("focusin", function (ev) { var x = la(ev); if (x && !x[1].cl && ev.target.matches && ev.target.matches(":focus-visible")) bulle(x[0], x[1]); }); doc.addEventListener("focusout", function () { if (M.bulle && !M.bulle.fixe) ote(); });
    doc.addEventListener("keydown", function (ev) { if (ev.key === "Escape") ote(); }); win.addEventListener("scroll", function () { ote(); }, { passive: true }); win.addEventListener("resize", ote);
    O = doc.__mepPlusO || {};
  }
  if (!edition) qui("b").forEach(function (x) { if (x[1].cl && !x[0].matches("a,button,[tabindex]") && !x[0].querySelector("a,button")) { x[0].setAttribute("tabindex", "0"); x[0].style.cursor = "pointer"; if (!x[0].__meppB) { x[0].__meppB = 1; x[0].addEventListener("keydown", function (ev) { if (ev.key === "Enter") x[0].click(); }); } } });

  /* ----- « Lire la suite » ----- */
  var texteDe = function (e) { return e.tagName === "MEP-A" ? e.querySelector(":scope>div") || e : e; };
  /* Ce qui est sous un objet descend d'autant que lui grandit, dans sa section ou dans sa boîte, qui grandit aussi. Rend de quoi tout remettre. */
  function pousse(e, de, h) {
    var faits = [], pose = function (x, p, v) { faits.push([x, p, x.style.getPropertyValue(p), x.style.getPropertyPriority(p)]); x.style.setProperty(p, v, "important"); };
    var va = function (e, q, h) {      // q : sa place avant ; h : de combien il grandit
      var boite = e.parentElement && e.parentElement.closest("mep-a"), ancre = e.tagName === "MEP-A" && !boite && e.__mepAncre && (e.__mepAncre[win.innerWidth <= 760 ? "m" : "d"] || e.__mepAncre.d || e.__mepAncre), S = boite || (ancre && typeof ancre === "string" && doc.querySelector(ancre)) || e.closest("mep-s,section,footer,header"); if (!S) return;
      if (!boite && q.top >= S.getBoundingClientRect().bottom - 2) S = tous("mep-s,section,footer,header,main").filter(function (x) { var r = x.getBoundingClientRect(); return r.top <= q.top && r.bottom > q.top && !x.closest("mep-a"); }).pop() || S;      // accroché à une section, posé plus bas qu'elle : c'est celle qu'on voit derrière lui qui compte
      var R = S.getBoundingClientRect(), freres = boite ? [].slice.call(boite.querySelectorAll("mep-a")).filter(function (x) { return x !== e && x.parentElement.closest("mep-a") === boite; }) : tous("mep-a").filter(function (x) { if (x === e || (x.parentElement && x.parentElement.closest("mep-a")) || x.getAttribute("data-type") === "separateur" || win.getComputedStyle(x).position === "fixed") return false; var r = x.getBoundingClientRect(); return r.height && r.top >= R.top - 2 && r.top < R.bottom; });
      var bas = q.bottom, zones = [[q.left, q.right]], reste = freres.map(function (x) { return [x, x.getBoundingClientRect()]; }).sort(function (a, b) { return a[1].top - b[1].top; }), plusBas = reste.reduce(function (m, x) { return Math.max(m, x[1].bottom); }, bas), fin = bas + h;
      reste.forEach(function (x) { var r = x[1]; if (r.top < bas - Math.max(6, q.height / 2)) { return; } if (!zones.some(function (z) { return r.left < z[1] && r.right > z[0]; })) { return; } zones.push([r.left, r.right]); fin = Math.max(fin, r.bottom + h); pose(x[0], "margin-top", (parseFloat(win.getComputedStyle(x[0]).marginTop) || 0) + h + "px"); });
      var g = fin - plusBas; if (e.tagName !== "MEP-A" && !boite) g = 0; if (g > 0 && (boite || plusBas <= R.bottom + 2)) { g = Math.max(0, Math.min(g, fin + 20 - R.bottom)); if (g > 0) { pose(S, "height", S.offsetHeight + g + "px"); if (boite) va(S, R, g); } }
    };
    va(e, de, h); return faits;
  }
  function suite(e, o) {
    var T = texteDe(e), S = e.__meppSuite, cs = win.getComputedStyle(T), coupe = T.scrollHeight > T.clientHeight + 2 && cs.overflow !== "visible";
    if (S && S.b.isConnected && S.T === T) { if (!S.la) S.b.style.display = coupe ? "" : "none"; } else { if (S) S.b.remove(); S = e.__meppSuite = { T: T, b: doc.createElement("mep-p"), la: false }; S.b.className = "mepp-suite"; if (e === T) e.parentNode.insertBefore(S.b, e.nextSibling); else e.appendChild(S.b); S.b.style.display = coupe ? "" : "none";
      var agit = function (ev) { if (doc.documentElement.classList.contains("mep-edit")) return; ev.preventDefault(); ev.stopPropagation(); bascule(S); }; S.b.addEventListener("click", agit); S.b.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") agit(ev); }); }
    S.o = o; S.e = e; var b = S.b; b.setAttribute("role", "button"); if (!edition) b.setAttribute("tabindex", "0"); b.setAttribute("aria-expanded", S.la ? "true" : "false"); b.textContent = S.la ? o.f || "Réduire" : o.t || "Lire la suite";
    b.style.cssText = "display:" + (coupe || S.la ? "table" : "none") + ";margin:.5em " + (/center/.test(cs.textAlign) ? "auto" : /right|end/.test(cs.textAlign) ? "0 0 auto" : "0") + " 0;cursor:pointer;font:600 1em/1.3 " + cs.fontFamily.replace(/"/g, "'") + ";font-size:" + cs.fontSize + ";color:" + (o.c || cs.color) + ";text-decoration:" + (o.n ? "none" : "underline") + ";text-underline-offset:.2em;pointer-events:auto;width:max-content;max-width:100%";
    var m = o.fd && coupe && !S.la ? "linear-gradient(#000 calc(100% - 3.2em),#0002)" : ""; ["-webkit-mask-image", "mask-image"].forEach(function (p) { if (m) T.style.setProperty(p, m); else if (S.m) T.style.removeProperty(p); }); S.m = m;
  }
  function bascule(S, net) {
    var T = S.T, h0 = T.offsetHeight, q = S.e.getBoundingClientRect(), y0 = S.b.getBoundingClientRect().top; S.la = !S.la; var P = { display: "block", "-webkit-line-clamp": "none", "line-clamp": "none", overflow: "visible", "max-height": "none" };
    if (S.la) { for (var k in P) T.style.setProperty(k, P[k], "important"); } else { for (k in P) T.style.removeProperty(k); (S.f || []).reverse().forEach(function (x) { if (x[2]) x[0].style.setProperty(x[1], x[2], x[3]); else x[0].style.removeProperty(x[1]); }); S.f = null; }
    var h1 = T.offsetHeight; suite(S.e, S.o); if (S.la) { S.b.style.display = S.o.u ? "none" : "table"; S.f = pousse(S.e, q, S.e.getBoundingClientRect().height - q.height); }
    if (!net && !calme() && T.animate) T.animate([{ height: h0 + "px", overflow: "hidden" }, { height: h1 + "px", overflow: "hidden" }], { duration: Math.min(500, 180 + Math.abs(h1 - h0) * 0.6), easing: "ease-in-out" });
    recale(); if (!S.la && !net) { var y = S.b.getBoundingClientRect().top; if (y < 0 || y0 - y > win.innerHeight * 0.5) win.scrollBy({ top: y - Math.min(y0, win.innerHeight * 0.6), behavior: calme() ? "auto" : "smooth" }); }      // le texte replié reste sous les yeux
  }
  var S_ = qui("su"); tous(".mepp-suite").forEach(function (b) { var e = b.parentNode && S_.some(function (x) { return x[0].__meppSuite && x[0].__meppSuite.b === b; }); if (!e) b.remove(); });
  (M.suites || []).forEach(function (S) { if (!S_.some(function (x) { return x[0] === S.e; })) { if (S.la) bascule(S, true); S.b.remove(); if (S.m) ["-webkit-mask-image", "mask-image"].forEach(function (p) { S.T.style.removeProperty(p); }); S.e.__meppSuite = null; } });
  S_.forEach(function (x) { var S = x[0].__meppSuite; if (!(S && S.la && S.b.isConnected && !edition)) suite(x[0], x[1]); });      // celui qu'on lit déplié le reste M.suites = S_.map(function (x) { return x[0].__meppSuite; });

  /* ----- un texte à la largeur de son cadre ----- */
  function largeur() {
    var L = []; O = doc.__mepPlusO || {}; qui("la").forEach(function (x) { L.push(x); }); var st = doc.getElementById("mepp-la"); if (!L.length) { if (st) st.remove(); return; } if (!st) { st = doc.createElement("style"); st.id = "mepp-la"; doc.head.appendChild(st); }
    var F = "html:not(#_):not(#_) ", css = "", tete = function (x) { return F + x[2] + (x[0].tagName === "MEP-A" ? ">div" : ""); }, dans = function (e, v) { var c = win.getComputedStyle(e), n = function (k) { return parseFloat(c[k]) || 0; }; return v - n("paddingLeft") - n("paddingRight") - n("borderLeftWidth") - n("borderRightWidth"); };
    var blocsDe = function (x, T) { var b = x[1].l ? [].slice.call(T.children).filter(function (n) { return /^(DIV|P|H[1-6])$/.test(n.tagName); }) : []; return [].some.call(T.childNodes, function (n) { return (n.nodeType === 3 || n.nodeName === "MEP-V") && n.textContent.trim(); }) ? [] : b; };
    /* Mesuré à 40 puis à 200 px, sur une seule ligne, sans rien pour le retenir : un écart entre les lettres en px ne grandit pas avec elles. Puis deux fois à la taille trouvée : certaines polices s'affinent en grandissant. */
    var X = L.map(function (x) { var T = texteDe(x[0]), B = blocsDe(x, T); return { o: x[1], T: T, t: tete(x), W: dans(T, T.offsetWidth), l: (B.length ? B : [null]).map(function (b) { return { e: b, n: b ? [].indexOf.call(T.children, b) + 1 : 0, fs: 40 }; }) }; });
    var ecrit = function (libre) { return X.map(function (m) { return m.t + "{white-space:nowrap!important}" + (libre ? m.t + "," + m.t + ">*{width:max-content!important;max-width:none!important;min-width:0!important}" : "") + m.l.map(function (p) { var s = m.t + (p.n ? ">:nth-child(" + p.n + ")" : ""); return p.fs ? s + "," + s + " *{font-size:" + p.fs + "px!important}" + (p.n ? s + "{line-height:1.05!important}" : "") : ""; }).join(""); }).join(""); };
    var chaque = function (f) { X.forEach(function (m) { m.l.forEach(function (p) { f(p, m); }); }); }, mesure = function () { st.textContent = ecrit(true); chaque(function (p, m) { p.la = p.l; p.l = p.e ? p.e.offsetWidth : dans(m.T, m.T.offsetWidth); }); };
    var taille = function (v, m) { return borne(Math.floor(v * 100) / 100, +m.o.min || 4, +m.o.max || 2000); };
    mesure(); chaque(function (p) { p.fs = 200; }); mesure();
    chaque(function (p, m) { p.k = (p.l - p.la) / 160; p.r = p.l - 200 * p.k; p.fs = p.k > 0 && m.W > 0 ? taille((m.W - 0.5 - p.r) / p.k * 0.998, m) : 0; });
    for (var tour = 0; tour < 2; tour++) { mesure(); chaque(function (p, m) { if (p.fs && Math.abs(p.l / m.W - 0.997) > 0.004 && p.l > p.r) p.fs = taille(p.fs * (m.W * 0.997 - p.r) / (p.l - p.r), m); }); }
    css = ecrit(false);
    st.textContent = css; recale();
  }
  largeur();

  /* ----- un texte écrit dans une forme (plus-contour.js) : la forme est juste assez haute pour lui, ou prend la hauteur de son cadre quand elle est réglée plus grande ----- */
  function formes() {
    O = doc.__mepPlusO || {}; var L = qui("cf").map(function (x) { return x[0]; }); (M.cf || []).forEach(function (e) { if (L.indexOf(e) < 0) { e.style.removeProperty("--mep-cfh"); delete e.__mepCf; } }); M.cf = L;
    L.forEach(function (e) {
      var T = texteDe(e), cs = win.getComputedStyle(T), cb = win.getComputedStyle(e), nu = function (x) { return /^(none|normal)$/.test(win.getComputedStyle(x, "::before").content); }, n = function (c, k) { return parseFloat(c[k]) || 0; };
      if (T.isContentEditable && T.contains(doc.activeElement)) return; if (nu(T) && nu(e)) { e.style.removeProperty("--mep-cfh"); return; }
      var m = doc.createElement("mep-p"); m.style.cssText = "display:block!important;height:0!important;margin:0!important;padding:0!important;float:none!important;clear:none!important;position:static!important"; T.appendChild(m);
      var lh = parseFloat(cs.lineHeight) || n(cs, "fontSize") * 1.3, haut = m.offsetParent === T ? n(cs, "paddingTop") : T.offsetTop + n(cs, "borderTopWidth") + n(cs, "paddingTop"), pose = function (h) { e.style.setProperty("--mep-cfh", h + "px"); }, va = function (h) { pose(h); return m.offsetTop - haut <= h + 1; };
      pose(0); var b0 = m.offsetTop - haut, H = e.clientHeight - n(cb, "paddingTop") - n(cb, "paddingBottom"), h = e.__mepCf, lo, hi;
      if (b0 > 0) {
        if (H > b0 + lh * 0.6 && va(H)) h = H;
        else if (!(h && va(h) && !va(h - lh * 0.25))) { lo = 0; hi = Math.max(b0, lh); while (!va(hi) && hi < 20000) { lo = hi; hi *= 1.4; } while (hi - lo > Math.max(1, lh * 0.1)) { h = (lo + hi) / 2; if (va(h)) hi = h; else lo = h; } h = Math.ceil(hi); }
        e.__mepCf = h; pose(h);
      }
      m.remove();
    });
    if (L.length) recale();
  }
  formes(); M.formes = formes;
  if (!M.taille) { M.taille = 1; var w0 = win.innerWidth, r = 0; win.addEventListener("resize", function () { if (win.innerWidth === w0) return; w0 = win.innerWidth; win.cancelAnimationFrame(r); r = win.requestAnimationFrame(function () { largeur(); formes(); (M.suites || []).forEach(function (S) { if (S.la) { bascule(S, true); bascule(S, true); } else suite(S.e, S.o); }); }); }); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { largeur(); formes(); (M.suites || []).forEach(function (S) { if (!S.la) suite(S.e, S.o); }); }); }
}
