/* Origami Atelier : ce que la souris fait au site. Un curseur pour toute la page (ce qui suit la souris, sa traînée, l'éclat d'un clic), des objets qui lui
   répondent (ils se penchent, s'écartent, se balancent…), une lumière qui la suit dans un objet, une section ou toute la page.
   Sert au site (collé par mep.py dans les pages qui en ont, avec les seuls effets qu'elles montrent) et à l'éditeur (« Voir », les petites images).
   Les noms, les réglages et le volet sont dans anime-souris-volet.js.

   Reçoit out.souris : [{ s : le repère de l'objet (« body » : toute la page), tous, m : son geste, l : sa lumière, c : le curseur (body seulement) }]
     geste   { t, f la force, s la souplesse, ray la portée (px), a un angle, inv dans l'autre sens }
     lumière { t, cs les couleurs, k la taille, f la force, b le flou du bord, s la souplesse, rep sans souris (part, reste, promene), mel le mélange, der derrière le contenu }
     curseur { f { t, k, s, cs, x, nat, li, mot, mel }, q { t, n, k, d, cs, x } la traînée, k { t, n, k, d, cs, x } le clic }
   Les pourcentages valent 100 quand ils ne sont pas dits. Rien ne joue pendant qu'on édite (sauf « Voir »), ni pour qui demande moins de mouvement : il ne
   lui reste que les lumières, qui suivent sa souris et rien d'autre. Une boucle par page, qui s'arrête dès que tout est au repos.
   Chaque effet est entre deux marques, comme dans anime-scenes.js : mep.py ne garde que ceux de la page. */
var MepSouris = (function () {
  "use strict";
  var GESTES = {}, LUMIERES = {}, FORMES = {}, TRAINEES = {}, CLICS = {};
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min, sol = Math.floor, hyp = function (a, b) { return Math.sqrt(a * a + b * b); };
  var borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, mele = function (a, b, q) { return a + (b - a) * q; }, doux = function (q) { q = borne(q, 0, 1); return q * q * (3 - 2 * q); };
  var pc = function (v) { return v == null || v === "" ? 1 : v / 100; };
  var graine = 7, R = function () { graine = graine + 0x6D2B79F5 | 0; var t = Math.imul(graine ^ graine >>> 15, 1 | graine); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, Z = function () { return R() * 2 - 1; };
  var tourneVers = function (a, b) { var d = (b - a) % TAU; return d > PI ? d - TAU : d < -PI ? d + TAU : d; };      // le plus court chemin de l'angle a à l'angle b

  /* ---------- couleurs ---------- */
  var oeil = null;
  function couleur(css) {
    if (!oeil) { var c = document.createElement("canvas"); c.width = c.height = 1; oeil = c.getContext("2d", { willReadFrequently: true }); }
    oeil.clearRect(0, 0, 1, 1); oeil.fillStyle = "#9781ff"; try { oeil.fillStyle = css; } catch (e) {} oeil.fillRect(0, 0, 1, 1); var d = oeil.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
  }
  function teintes(e, cs) {            // les couleurs du réglage, celles du thème comprises (var(--mep-c3,…)), lues sur l'élément e. Rend c(i, a) : la couleur i, transparente de a
    var win = e.ownerDocument.defaultView, avant = e.style.color, L = (cs && cs.length ? cs : ["#9781ff"]).map(function (c) { e.style.color = ""; e.style.color = c; return couleur(win.getComputedStyle(e).color); }); e.style.color = avant;
    var c = function (i, a) { var q = L[i % L.length]; return "rgba(" + q[0] + "," + q[1] + "," + q[2] + "," + +(borne(a == null ? 1 : a, 0, 1) * q[3]).toFixed(3) + ")"; };
    c.n = L.length; c.ombre = function (i, l, a) { var q = L[i % L.length], f = l > 0 ? 255 : 0, k = min(1, abs(l)); return "rgba(" + Math.round(mele(q[0], f, k)) + "," + Math.round(mele(q[1], f, k)) + "," + Math.round(mele(q[2], f, k)) + "," + +((a == null ? 1 : a) * q[3]).toFixed(3) + ")"; };
    c.hasard = function (a) { return c(sol(R() * L.length), a); }; return c;
  }

  /* ---------- une page (ou une maquette dans l'appli) : sa souris, sa boucle ----------
     Tout se compte en pixels de la page. Une maquette est une boîte dessinée plus grande que nature puis réduite : z est sa réduction. */
  function Monde(doc, boite, z) {
    var win = doc.defaultView, racine = doc.documentElement, m = { x: -1e4, y: -1e4, px: 0, py: 0, vx: 0, vy: 0, v: 0, a: -2.3, la: false, neuf: true, bas: false, doigt: false };
    var P = { doc: doc, win: win, boite: boite || null, z: z || 1, l: [], m: m, h: 0, av: 0, nu: 0, t: 0, sim: null, calme: !boite && !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches) };
    P.edition = function () { return !boite && racine.classList.contains("mep-edit"); };
    P.rect = function (e) { var r = e.getBoundingClientRect(); if (!boite) return r; var o = boite.getBoundingClientRect(), q = P.z; return { left: (r.left - o.left) / q, top: (r.top - o.top) / q, width: r.width / q, height: r.height / q }; };
    P.large = function () { return boite ? boite.offsetWidth : win.innerWidth; }; P.haut = function () { return boite ? boite.offsetHeight : win.innerHeight; };
    P.fleche = function (sans) { if (!boite) racine.classList.toggle("mep-sans-fleche", sans); };      // la flèche ordinaire s'en va seulement quand une autre est là
    P.va = function (I) { return I.vu && (!P.edition() || I.joue); };
    P.endroit = function () {            // le curseur de l'endroit : celui du plus petit objet sous la souris qui en a un, sinon celui de la page
      var aire = 1 / 0; P.cur = null; if (m.la) P.l.forEach(function (I) {
        if (!I.c || !P.va(I)) return; if (!I.zones) { if (!P.cur) P.cur = I; return; }
        I.zones.forEach(function (e) { var r = P.rect(e), a = r.width * r.height, t = m.cible; if (a < aire && m.x >= r.left && m.y >= r.top && m.x < r.left + r.width && m.y < r.top + r.height && (P.sim || !t || e.contains(t) || t.contains(e))) { aire = a; P.cur = I; } });
      });
    };
    P.avance = function (dt) {           // une image
      P.t += dt; if (P.sim) P.simule(dt);
      if (m.neuf) { m.px = m.x; m.py = m.y; m.neuf = false; }
      var vx = dt ? (m.x - m.px) / dt : 0, vy = dt ? (m.y - m.py) / dt : 0, k = 1 - Math.exp(-dt * 22); m.px = m.x; m.py = m.y; m.vx += (vx - m.vx) * k; m.vy += (vy - m.vy) * k; m.v = hyp(m.vx, m.vy);
      P.endroit();
      if (!boite) { m.fl = P.cur ? P.cur.nat : 1; P.fleche(!!P.cur && !P.cur.nat && !m.doigt && !m.cache && !P.sim && !P.edition()); }
      if (m.v > 60) m.a += tourneVers(m.a, Math.atan2(m.vy, m.vx)) * (1 - Math.exp(-dt * 14));
      var encore = !!P.sim || m.v > 1; P.l.forEach(function (I) { if (P.va(I) && I.avance(dt, m)) encore = true; }); return encore;
    };
    var image = function (nu) { P.h = 0; var dt = P.av ? min((nu - P.av) / 1000, 0.05) : 0.016; P.av = nu; if (P.avance(dt)) P.h = win.requestAnimationFrame(image); else P.av = 0; };
    P.reveille = function () { if (!P.h && !P.main) P.h = win.requestAnimationFrame(image); };      // main : la maquette avance à la main
    P.clic = function (x, y) { P.endroit(); P.l.forEach(function (I) { if (I.clic && P.va(I)) I.clic(x, y); }); };
/*[appli]*/
    /* Une souris imaginaire, pour « Voir » et les petites images : elle entre, se promène dans r, clique de temps en temps, puis s'en va. */
    P.simule = function (dt) {
      var S = P.sim, t = S.t += dt, r = typeof S.r === "function" ? S.r() : S.r, q = doux(t / 0.8), a = S.a0 + t * S.pas, X = r.left + r.width / 2 + sin(a) * r.width * S.ax, Y = r.top + r.height / 2 + sin(a * 1.7 + 0.6) * r.height * S.ay;
      m.x = mele(r.left - 40, X, q); m.y = mele(r.top + r.height * 0.95, Y, q); if (!S.parti) { S.parti = true; m.neuf = true; } m.la = t < S.dur - 0.9; var c = !boite && doc.elementFromPoint(m.x, m.y); m.lien = c && c.closest ? c.closest("a[href],button") : null;
      var n = sol((t - 0.9) / 1.7), b = t > 0.9 && (t - 0.9) % 1.7 < 0.16 && m.la; if (b && S.n !== n) { S.n = n; P.clic(m.x, m.y); } m.bas = b;
      if (t > S.dur) { P.sim = null; m.la = m.bas = false; P.l.forEach(function (I) { I.joue = false; if (I.repos) I.repos(); }); if (S.fini) S.fini(); }
    };
    P.joue = function (r, o) { P.sim = { r: r, t: 0, a0: o.a0 || 0, pas: o.pas || 1.5, ax: o.ax || 0.38, ay: o.ay || 0.32, dur: o.dur || 6, fini: o.fini, n: -1 }; P.reveille(); };
/*[/appli]*/
    if (boite) return P;
    var tactile = !!(win.matchMedia && win.matchMedia("(hover:none) and (pointer:coarse)").matches);      // un téléphone, une tablette : pas de flèche à remplacer, même quand un toucher se fait passer pour une souris
    var ici = function (ev) {
      if (P.edition() || P.sim) return; var t = tactile || ev.pointerType === "touch"; if (!m.la || m.doigt !== t) m.neuf = true; m.x = ev.clientX; m.y = ev.clientY; m.doigt = t; m.la = !t || m.bas || ev.type === "pointerdown"; P.reveille();
    };
    var ouvre = { passive: true, capture: true }, sort = function () { if (P.sim) return; m.la = m.bas = false; P.reveille(); };
    win.addEventListener("pointermove", ici, ouvre);
    win.addEventListener("pointerdown", function (ev) { if (P.edition() || P.sim) return; m.bas = true; ici(ev); if (!ev.button) P.clic(ev.clientX, ev.clientY); }, ouvre);
    win.addEventListener("pointerup", function (ev) { if (P.sim) return; m.bas = false; if (ev.pointerType === "touch") m.la = false; P.reveille(); }, ouvre); win.addEventListener("pointercancel", sort, ouvre);
    win.addEventListener("pointerover", function (ev) { var t = ev.target; if (P.sim || !t || !t.closest) return; m.cible = t; m.lien = t.closest("a[href],button,summary,label,select,[role=button],[onclick],input[type=submit],input[type=button],input[type=checkbox],input[type=radio],[data-full]"); m.cache = t.tagName === "IFRAME" || /^(INPUT|TEXTAREA)$/.test(t.tagName) && !m.lien || t.isContentEditable; if (t.tagName === "IFRAME") sort(); }, ouvre);
    racine.addEventListener("mouseleave", sort); win.addEventListener("blur", sort);
    win.addEventListener("scroll", function () { if (P.l.length && (m.la || P.l.some(function (I) { return I.marche; }))) P.reveille(); }, ouvre); win.addEventListener("resize", function () { P.l.forEach(function (I) { if (I.taille) I.taille(); }); P.reveille(); });
    P.voit = win.IntersectionObserver ? new win.IntersectionObserver(function (L) { L.forEach(function (x) { P.l.forEach(function (I) { if (I.e !== x.target || I.c) return; I.vu = x.isIntersecting; if (I.vu) P.reveille(); else if (I.repos) I.repos(); }); }); }, { rootMargin: "100px" }) : null;
    P.suit = win.ResizeObserver ? new win.ResizeObserver(function (L) { var vu = false; L.forEach(function (x) { P.l.forEach(function (I) { if (I.e === x.target && I.taille) { I.taille(); vu = true; } }); }); if (vu) P.reveille(); }) : null;
    P.ed = P.edition(); if (win.MutationObserver) new win.MutationObserver(function () { var ed = P.edition(); if (ed === P.ed) return; P.ed = ed; if (ed) P.fleche(false); P.l.forEach(function (I) { if (I.mode) I.mode(); if (ed && !I.joue && I.repos) I.repos(); }); P.reveille(); }).observe(racine, { attributes: true, attributeFilter: ["class"] });
    return P;
  }

  /* ---------- les objets qui répondent à la souris ----------
     Un geste dit où l'objet voudrait être (O.c) ou le bouscule (O.v) ; un ressort l'y mène. x y (px), r rx ry sk (degrés), k kx ky (en plus de 1).
     O : w h sa taille, dx dy la souris depuis son centre, dans, entre (elle vient d'entrer), q sa présence (1 : dessus, 0 : hors de portée), f la force, t le temps.
     Le mouvement s'ajoute à la transformation de l'objet (composite: add) et n'en laisse rien au repos. */
/*[mod-geste]*/
  var AXES = ["x", "y", "r", "rx", "ry", "k", "kx", "ky", "sk"];
  function Geste(P, e, d) {
    var G = GESTES[d.t], s = {}, v = {}, c = {}, O = { P: P, e: e, d: d, s: s, v: v, c: c, f: pc(d.f) * (d.inv ? -1 : 1), R: d.ray == null || d.ray === "" ? G.ray == null ? 160 : G.ray : +d.ray, a: (+d.a || 0), w: 1, h: 1, dans: false, t: 0, px: 0, py: 0, S: {} };
    var w = (G.w || 11) / max(0.1, pc(d.s)), z = G.z || 0.85, A = null, base = null, I = { e: e, vu: true, joue: false, marche: false }, anime = {};
    AXES.forEach(function (a) { s[a] = v[a] = c[a] = 0; });
    var ecrit = function (cle, k, compo) {
      if (!k) { if (anime[cle]) { anime[cle].cancel(); anime[cle] = null; } return; }
      if (anime[cle]) { anime[cle].effect.setKeyframes([k, k]); return; }
      try { var x = anime[cle] = e.animate([k, k], { duration: 1000, fill: "both", composite: compo || "add" }); x.pause(); } catch (err) {}
    };
    var dit = function (v, u) { return (abs(v) < 0.005 ? 0 : +v.toFixed(3)) + u; };
    I.repos = function () { AXES.forEach(function (a) { s[a] = v[a] = c[a] = 0; }); I.marche = false; O.dans = false; ["t", "c", "f"].forEach(function (k) { ecrit(k, null); }); if (e.__mepL) e.__mepL(); };
    /* Un lien dans une phrase ne se transforme pas : il devient un petit bloc, à la même place. */
    var cs = P.win.getComputedStyle(e); if (cs.display === "inline" && !P.boite && e.getClientRects().length < 2) {
      var h = -(parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.borderTopWidth) || 0), b = -(parseFloat(cs.paddingBottom) || 0) - (parseFloat(cs.borderBottomWidth) || 0);
      e.style.display = "inline-block"; if (h) e.style.marginTop = h + "px"; if (b) e.style.marginBottom = b + "px"; e.__mepI = ["display", "margin-top", "margin-bottom"];
    }
    var encre = typeof mepEncre === "function" && !P.boite ? mepEncre(P.doc || e.ownerDocument, e) : null;      // Safari couperait l'encre qui sort de l'objet (vivant.js)
    I.fin = function () { (e.__mepI || []).forEach(function (k) { e.style.removeProperty(k); }); delete e.__mepI; if (encre) encre(); };
    I.avance = function (dt, m) {
      var r = P.rect(e), sx = P.boite ? 0 : P.win.scrollX, sy = P.boite ? 0 : P.win.scrollY;
      if (!I.marche) base = { x: r.left + r.width / 2 + sx, y: r.top + r.height / 2 + sy, w: e.offsetWidth || r.width, h: e.offsetHeight || r.height };
      else if (!G.pivot && !s.r && !s.rx && !s.ry) { base.x = r.left + r.width / 2 - s.x + sx; base.y = r.top + r.height / 2 - s.y + sy; }
      O.w = base.w; O.h = base.h; O.cx = base.x - sx; O.cy = base.y - sy; O.dx = m.x - O.cx; O.dy = m.y - O.cy; O.t += dt;
      var bx = max(0, abs(O.dx) - O.w / 2), by = max(0, abs(O.dy) - O.h / 2), dist = hyp(bx, by), avant = O.dans; O.dans = m.la && !dist; O.entre = O.dans && !avant; O.q = m.la ? O.R > 0 ? doux(1 - dist / O.R) : dist ? 0 : 1 : 0;
      if (!G.garde) AXES.forEach(function (a) { c[a] = 0; }); O.plus = null; O.clip = O.filtre = null;
      G(O, m, dt);
      var n = Math.ceil(dt / 0.008) || 1, q = dt / n, i, vif = false; for (i = 0; i < n; i++) AXES.forEach(function (a) { v[a] += (w * w * (c[a] - s[a]) - 2 * z * w * v[a]) * q; s[a] += v[a] * q; });
      AXES.forEach(function (a) { var k = a[0] === "k" ? 400 : a[0] === "r" || a === "sk" ? 6 : 4; if (abs(v[a]) * k > 1 || abs(c[a] - s[a]) * k > 0.3) vif = true; });
      var ailleurs = AXES.some(function (a) { return abs(s[a]) > (a[0] === "k" ? 0.0004 : 0.02); }) || O.plus || O.clip;
      if (!vif && !O.plus && !O.clip && AXES.every(function (a) { return !c[a]; })) ailleurs = false;      // presque à sa place, et plus rien ne l'en éloigne : il y est
      if (!vif && !ailleurs && !O.filtre) { AXES.forEach(function (a) { if (!G.garde) s[a] = v[a] = 0; }); if (I.marche) { ecrit("t", null); ecrit("c", null); ecrit("f", null); if (e.__mepL) e.__mepL(); } I.marche = false; return false; }
      I.marche = true; var p = O.plus || { x: 0, y: 0, r: 0 }, T = "translate(" + dit(s.x + p.x, "px") + "," + dit(s.y + p.y, "px") + ")", pv = O.px || O.py;
      if (pv) T += " translate(" + dit(O.px, "px") + "," + dit(O.py, "px") + ")";
      if (abs(s.rx) > 0.01 || abs(s.ry) > 0.01) T += " perspective(" + Math.round(max(360, O.w * 1.4)) + "px) rotateX(" + dit(s.rx, "deg") + ") rotateY(" + dit(s.ry, "deg") + ")";
      if (s.r + p.r) T += " rotate(" + dit(s.r + p.r, "deg") + ")"; if (s.sk) T += " skewX(" + dit(s.sk, "deg") + ")";
      if (s.k || s.kx || s.ky) T += " scale(" + dit(max(0.05, 1 + s.k + s.kx), "") + "," + dit(max(0.05, 1 + s.k + s.ky), "") + ")";
      if (pv) T += " translate(" + dit(-O.px, "px") + "," + dit(-O.py, "px") + ")";
      ecrit("t", { transform: T }); ecrit("c", O.clip && { clipPath: O.clip }, "replace"); ecrit("f", O.filtre && { filter: O.filtre }); if (e.__mepL) e.__mepL();      // la lumière posée à côté d'une image la suit
      return vif || !!O.plus || !!O.encore;
    };
    return I;
  }

/*[/mod-geste]*/
/*[g-attire mod-geste]*/
  GESTES.attire = function (O) { O.c.x = borne(O.dx * 0.35, -70, 70) * O.f * O.q; O.c.y = borne(O.dy * 0.35, -70, 70) * O.f * O.q; };
/*[/g-attire]*/
/*[g-aimant mod-geste]*/
  GESTES.aimant = function (O) { if (O.q > 0) { O.c.x = O.dx * 0.55 * O.f; O.c.y = O.dy * 0.55 * O.f; O.c.k = 0.05 * abs(O.f); } };
  GESTES.aimant.ray = 50; GESTES.aimant.w = 13; GESTES.aimant.z = 0.55;
/*[/g-aimant]*/
/*[g-fuit mod-geste]*/
  GESTES.fuit = function (O) { var d = hyp(O.dx, O.dy) || 1; O.c.x = -O.dx / d * 90 * O.f * O.q; O.c.y = -O.dy / d * 90 * O.f * O.q; O.c.r = -O.dx / d * 5 * O.f * O.q; };
  GESTES.fuit.w = 9; GESTES.fuit.z = 0.6;
/*[/g-fuit]*/
/*[g-penche mod-geste]*/
  GESTES.penche = function (O) { if (O.dans) { O.c.ry = O.dx / O.w * 2 * 13 * O.f; O.c.rx = -O.dy / O.h * 2 * 13 * O.f; O.c.k = 0.03; } };
/*[/g-penche]*/
/*[g-horizon mod-geste]*/
  GESTES.horizon = function (O, m) { if (m.la) { O.c.ry = borne(O.dx / O.P.large(), -1, 1) * 30 * O.f; O.c.rx = -borne(O.dy / O.P.haut(), -1, 1) * 30 * O.f; } };
  GESTES.horizon.w = 6;
/*[/g-horizon]*/
/*[g-regard mod-geste]*/
  GESTES.regard = function (O, m) { if (m.la) { var b = Math.atan2(O.dy, O.dx) * 180 / PI + O.a, k = O.S.r == null ? 0 : O.S.r, d = ((b - k) % 360 + 540) % 360 - 180; O.S.r = k + d; } else O.S.r = Math.round((O.S.r || 0) / 360) * 360; O.c.r = O.S.r; };
  GESTES.regard.w = 8; GESTES.regard.pivot = 1;
/*[/g-regard]*/
/*[g-pupille mod-geste]*/
  GESTES.pupille = function (O, m) { if (m.la) { var d = hyp(O.dx, O.dy) || 1, q = min(1, d / 220); O.c.x = O.dx / d * 24 * O.f * q; O.c.y = O.dy / d * 24 * O.f * q; } };
/*[/g-pupille]*/
/*[g-profondeur mod-geste]*/
  GESTES.profondeur = function (O, m) { if (m.la) { O.c.x = -(m.x / O.P.large() - 0.5) * 70 * O.f; O.c.y = -(m.y / O.P.haut() - 0.5) * 50 * O.f; } };
  GESTES.profondeur.w = 5; GESTES.profondeur.z = 1;
/*[/g-profondeur]*/
/*[g-gelee mod-geste]*/
  GESTES.gelee = function (O, m) { if (O.q > 0.6) { O.c.sk = borne(m.vx * 0.016, -20, 20) * O.f; O.c.ky = borne(m.vy * 0.0002, -0.18, 0.18) * O.f; O.c.kx = -O.c.ky; } };
  GESTES.gelee.ray = 30; GESTES.gelee.w = 15; GESTES.gelee.z = 0.16;
/*[/g-gelee]*/
/*[g-bouscule mod-geste]*/
  GESTES.bouscule = function (O, m, dt) { if (!O.dans) return; var k = min(1, dt * 9) * O.f; O.v.x += borne(m.vx, -1600, 1600) * 0.34 * k; O.v.y += borne(m.vy, -1600, 1600) * 0.34 * k; O.v.r += borne((O.dx * m.vy - O.dy * m.vx) / (O.w * O.h + 9000) * 60, -400, 400) * k; };
  GESTES.bouscule.w = 6; GESTES.bouscule.z = 0.3;
/*[/g-bouscule]*/
/*[g-pendule mod-geste]*/
  GESTES.pendule = function (O, m, dt) { O.py = -O.h / 2; if (O.dans) O.v.r -= borne(m.vx, -1500, 1500) * 0.22 * min(1, dt * 9) * O.f; else if (abs(O.s.r) < 3) O.v.r *= 1 - min(1, dt * 1.6); };
  GESTES.pendule.w = 4.6; GESTES.pendule.z = 0.09; GESTES.pendule.pivot = 1;
/*[/g-pendule]*/
/*[g-toupie mod-geste]*/
  GESTES.toupie = function (O, m, dt) { O.c.r = Math.round(O.s.r / 360) * 360; if (O.dans) O.v.r += borne((O.dx * m.vy - O.dy * m.vx) / (O.w * O.h + 4000) * 400, -2600, 2600) * min(1, dt * 7) * O.f; if (abs(O.v.r) < 1 && abs(O.s.r - O.c.r) < 0.5) O.s.r = O.c.r = 0; };
  GESTES.toupie.w = 1.3; GESTES.toupie.z = 0.75; GESTES.toupie.pivot = 1;
/*[/g-toupie]*/
/*[g-gonfle mod-geste]*/
  GESTES.gonfle = function (O) { O.c.k = 0.2 * O.f * O.q; };
  GESTES.gonfle.z = 0.6;
/*[/g-gonfle]*/
/*[g-rapetisse mod-geste]*/
  GESTES.rapetisse = function (O) { O.c.k = -0.3 * O.f * O.q; };
  GESTES.rapetisse.z = 0.6;
/*[/g-rapetisse]*/
/*[g-peur mod-geste]*/
  GESTES.peur = function (O) { var q = O.q * abs(O.f); if (q > 0.01) { if (!O.S.p || O.t - O.S.t > 0.045) { O.S.t = O.t; O.S.p = { x: Z() * 6 * q, y: Z() * 5 * q, r: Z() * 2.4 * q }; } O.plus = O.S.p; } else O.S.p = null; };
/*[/g-peur]*/
/*[g-accompagne mod-geste]*/
  GESTES.accompagne = function (O, m) { if (!m.la) return; var h = O.P.boite || O.e.closest("section,mep-s,main,header,footer") || O.P.doc.body, r = O.P.rect(h), x = borne(m.x, r.left + O.w / 2, max(r.left + O.w / 2, r.left + r.width - O.w / 2)), y = borne(m.y, r.top + O.h / 2, max(r.top + O.h / 2, r.top + r.height - O.h / 2)); if (m.y < r.top - 60 || m.y > r.top + r.height + 60) return; O.c.x = (x - O.cx) * min(1, abs(O.f)); O.c.y = (y - O.cy) * min(1, abs(O.f)); O.c.r = borne(O.v.x * 0.02, -14, 14); };
  GESTES.accompagne.w = 4.5; GESTES.accompagne.z = 0.8;
/*[/g-accompagne]*/
/*[g-coin mod-geste]*/
  GESTES.coin = function (O) { if (O.dans) { O.S.x = O.dx; O.S.y = O.dy; } var x = O.S.x || 0, y = O.S.y || 0, u = x / O.w * 2, v = y / O.h * 2; O.px = -borne(u * 1.4, -1, 1) * O.w / 2; O.py = -borne(v * 1.4, -1, 1) * O.h / 2; if (O.dans) { O.c.ry = -u * 24 * O.f; O.c.rx = v * 24 * O.f; O.c.r = u * v * 3 * O.f; } };
  GESTES.coin.w = 9; GESTES.coin.z = 0.6; GESTES.coin.pivot = 1;
/*[/g-coin]*/
/*[g-battant mod-geste]*/
  GESTES.battant = function (O) { if (O.entre) O.S.c = O.dx < 0 ? 1 : -1; if (O.S.c) O.px = O.S.c * O.w / 2; if (O.dans) O.c.ry = O.S.c * 38 * O.f; };
  GESTES.battant.w = 7; GESTES.battant.z = 0.35; GESTES.battant.pivot = 1;
/*[/g-battant]*/
/*[g-loupe mod-geste]*/
  GESTES.loupe = function (O) {        // l'image grossit sous la souris sans sortir de son cadre
    O.c.k = 0; if (O.dans) { O.S.x = O.dx; O.S.y = O.dy; O.S.c = 1; } O.S.p = (O.S.p || 0) + ((O.dans ? 1 : 0) - (O.S.p || 0)) * 0.14; if (O.S.p < 0.004) { O.S.p = 0; return; }
    var z = 1 + 0.9 * abs(O.f) * O.S.p, x = O.S.x * (1 - z), y = O.S.y * (1 - z), w = O.w / 2, h = O.h / 2, k = function (a) { return max(0, a).toFixed(2) + "px"; }, r = O.S.r == null ? O.S.r = parseFloat(O.P.win.getComputedStyle(O.e).borderTopLeftRadius) || 0 : O.S.r;
    O.s.x = O.c.x = x; O.s.y = O.c.y = y; O.v.x = O.v.y = 0; O.s.k = O.c.k = z - 1; O.v.k = 0; O.encore = O.dans || O.S.p > 0;
    O.clip = "inset(" + k(h + (-h - y) / z) + " " + k(w - (w - x) / z) + " " + k(h - (h - y) / z) + " " + k(w + (-w - x) / z) + (r ? " round " + (r / z).toFixed(2) + "px" : "") + ")";
  };
  GESTES.loupe.pivot = 1;
/*[/g-loupe]*/
/*[g-saute mod-geste]*/
  GESTES.saute = function (O) { if (O.entre) { O.v.y -= 560 * O.f; O.v.r += Z() * 160 * O.f; } };
  GESTES.saute.w = 12; GESTES.saute.z = 0.22;
/*[/g-saute]*/
/*[g-vrille mod-geste]*/
  GESTES.vrille = function (O, m) { if (O.entre) O.S.n = (O.S.n || 0) + (m.vx < 0 ? -1 : 1) * (O.f < 0 ? -1 : 1); O.c.r = (O.S.n || 0) * 360; O.c.k = O.S.n && abs(O.s.r - O.c.r) > 30 ? 0.12 * abs(O.f) : 0; if (abs(O.s.r - O.c.r) < 0.4 && abs(O.v.r) < 2) { O.s.r = O.v.r = O.c.r = 0; O.S.n = 0; } };
  GESTES.vrille.w = 6; GESTES.vrille.z = 0.7; GESTES.vrille.pivot = 1;
/*[/g-vrille]*/
/*[g-pirouette mod-geste]*/
  GESTES.pirouette = function (O, m) { if (O.entre) O.S.n = (O.S.n || 0) + (m.vx < 0 ? -1 : 1) * (O.f < 0 ? -1 : 1); O.c.ry = (O.S.n || 0) * 360; if (abs(O.s.ry - O.c.ry) < 0.4 && abs(O.v.ry) < 2) { O.s.ry = O.v.ry = O.c.ry = 0; O.S.n = 0; } };
  GESTES.pirouette.w = 5.5; GESTES.pirouette.z = 0.75; GESTES.pirouette.pivot = 1;
/*[/g-pirouette]*/
/*[g-ecrase mod-geste]*/
  GESTES.ecrase = function (O, m) { if (O.dans && m.bas) { O.c.ky = -0.24 * O.f; O.c.kx = 0.13 * O.f; O.c.y = O.h * 0.1 * O.f; } else if (O.dans) O.c.k = 0.03; };
  GESTES.ecrase.w = 17; GESTES.ecrase.z = 0.24;
/*[/g-ecrase]*/
/*[g-vent mod-geste]*/
  GESTES.vent = function (O, m) { var q = O.q * O.f; O.c.x = borne(m.vx * 0.06, -90, 90) * q; O.c.y = borne(m.vy * 0.05, -60, 60) * q; O.c.r = borne(m.vx * 0.012, -16, 16) * q; O.c.sk = -borne(m.vx * 0.008, -12, 12) * q; };
  GESTES.vent.ray = 220; GESTES.vent.w = 5; GESTES.vent.z = 0.45;
/*[/g-vent]*/
/*[g-ombre mod-geste]*/
  GESTES.ombre = function (O, m) {     // l'ombre tombe à l'opposé de la souris, comme devant une lampe
    var S = O.S, k = 0.16, x = 0, y = 0; if (m.la) { var d = hyp(O.dx, O.dy) || 1, l = min(1, d / 260) * 26 * O.f; x = -O.dx / d * l; y = -O.dy / d * l; } S.x = (S.x || 0) + (x - (S.x || 0)) * k; S.y = (S.y || 0) + (y - (S.y || 0)) * k;
    if (abs(S.x) + abs(S.y) < 0.1 && !m.la) return; O.filtre = "drop-shadow(" + S.x.toFixed(1) + "px " + S.y.toFixed(1) + "px " + (2 + hyp(S.x, S.y) * 0.35).toFixed(1) + "px " + (O.S.c || (O.S.c = teintes(O.e, O.d.cs || ["rgba(0,0,0,.6)"])(0))) + ")"; O.encore = abs(x - S.x) + abs(y - S.y) > 0.1;
  };
/*[/g-ombre]*/

  /* ---------- la lumière qui suit la souris, dans un calque posé sur l'objet ----------
     L : css({ … }) l'allure du calque, c(i, a) ses couleurs, r le rayon (px), f la force, b le flou du bord (0 à 1), w h, toile() une toile de dessin.
     Le calque porte --x --y (px), --u --v (0 à 1), --p (présence de la souris, 0 à 1). Une lumière dessinée rend la fonction qui la dessine. */
/*[mod-lumiere]*/
  function Lumiere(P, e, calque, d) {
    var F = LUMIERES[d.t], rep = d.rep || F.rep || "part", r = (e === P.doc.body ? 240 : 170) * pc(d.k), L = { P: P, c: teintes(calque, d.cs), r: r, f: pc(d.f), b: d.b == null || d.b === "" ? F.b == null ? 0.6 : F.b : d.b / 100, d: d, rep: rep, w: 1, h: 1, x: 0, y: 0, p: 0, calque: calque, t: 0 };
    var I = { e: e, m: calque, vu: true, joue: false, marche: false }, X = null, Y = null, lag = 15 / max(0.1, pc(d.s)), dernier = "", dessin = null, c = null;
    L.css = function (o) { for (var k in o) { calque.style.setProperty(k, o[k], "important"); } };
    L.rond = function (dans, dehors) { var q = (100 * (1 - L.b)).toFixed(0) + "%"; return "radial-gradient(circle max(.5px,calc(" + r.toFixed(0) + "px*var(--p))) at var(--x) var(--y)," + dans + " 0," + dans + " " + q + "," + dehors + " 100%)"; };
    L.tache = function (o) { var g = L.rond("#000", "transparent"); L.css(Object.assign({ "-webkit-mask-image": g, "mask-image": g }, o)); };      // le calque ne se voit que sous la souris
    L.trou = function (o) { var g = L.rond("transparent", "#000"); L.css(Object.assign({ "-webkit-mask-image": g, "mask-image": g, opacity: rep === "part" ? "var(--p)" : "1" }, o)); };      // partout, sauf sous la souris
    L.verre = function (v) { return { "-webkit-backdrop-filter": v, "backdrop-filter": v }; };
    L.toile = function () { if (!c) { c = P.doc.createElement("canvas"); calque.appendChild(c); } return c.getContext("2d"); };
    var mesure = function () {
      var w = calque.offsetWidth, h = calque.offsetHeight; if (w === L.w && h === L.h) return false; L.w = w || 1; L.h = h || 1;
      if (c) { var q = min(P.win.devicePixelRatio || 1, 2, Math.sqrt(3e6 / (L.w * L.h))); L.q = q; c.width = max(1, Math.round(L.w * q)); c.height = max(1, Math.round(L.h * q)); L.neuf = true; } return true;
    };
    var ecrit = function () { var t = "--x:" + L.x.toFixed(1) + "px;--y:" + L.y.toFixed(1) + "px;--u:" + (L.x / L.w).toFixed(4) + ";--v:" + (L.y / L.h).toFixed(4) + ";--p:" + L.p.toFixed(3); if (t === dernier) return; dernier = t; t.split(";").forEach(function (q) { var i = q.indexOf(":"); calque.style.setProperty(q.slice(0, i), q.slice(i + 1)); }); };
    I.taille = function () { if (calque.__a) calque.__a(); mesure(); };
    I.repos = function () { if (calque.__a) calque.__a(); L.p = rep === "promene" ? 1 : 0; X = Y = null; mesure(); L.x = L.w / 2; L.y = L.h / 2; ecrit(); I.marche = false; if (dessin) { L.neuf = true; image(0, P.m); } I.mode(); };
    I.mode = function () { calque.style.setProperty("display", F.couvre && P.edition() && !I.joue ? "none" : "block", "important"); };
    var image = function (dt, m) { var x = L.toile(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; if (!F.reste) x.clearRect(0, 0, c.width, c.height); x.setTransform(L.q, 0, 0, L.q, 0, 0); var q = dessin(x, dt, m); L.neuf = false; return q; };
    I.avance = function (dt, m) {
      if (calque.__a) calque.__a(); mesure(); var q = P.rect(calque), zx = q.width / L.w || 1, zy = q.height / L.h || 1, x = (m.x - q.left) / zx, y = (m.y - q.top) / zy, marge = F.marge || 0, dans = m.la && x > -marge && y > -marge && x < L.w + marge && y < L.h + marge, seul = !dans && rep === "promene"; L.t += dt; L.dans = dans;
      if (seul) { var t = L.t * 0.5; x = L.w * (0.5 + 0.34 * sin(t * 1.1)); y = L.h * (0.5 + 0.28 * sin(t * 1.7 + 0.8)); if (P.calme) { x = L.w / 2; y = L.h / 2; } }
      var la = dans || seul, k = 1 - Math.exp(-dt * (seul ? 3 : lag)); if (la) { if (X == null || L.p < 0.02) { L.x = x; L.y = y; } X = x; Y = y; } if (X != null) { L.x += (X - L.x) * k; L.y += (Y - L.y) * k; }
      L.p += ((la ? 1 : 0) - L.p) * (1 - Math.exp(-dt * 7)); if (!la && L.p < 0.004) L.p = 0; ecrit();
      var encore = la && hyp(X - L.x, Y - L.y) > 0.3 || L.p > 0 && !la || la && L.p < 0.995 || seul && !P.calme; if (dessin && image(dt, m)) encore = true; if (calque.__a && la && e.getAnimations && e.getAnimations().length) encore = true; I.marche = encore; return encore;
    };
    if (d.mel || F.mel) L.css({ "mix-blend-mode": d.mel || F.mel });
    dessin = F(L) || null; if (dessin) L.toile(); mesure();
    I.repos(); return I;
  }

  function etale(e, win) {             // le fond d'un gabarit, enfant étalé sous le reste (voir anime-decor.js)
    var b = e.firstElementChild; if (!b || e === e.ownerDocument.body || /^(MEP-|svg$)/i.test(b.tagName) || b.textContent.trim()) return null;
    var c = win.getComputedStyle(b); if (!/absolute|fixed/.test(c.position) || c.display === "none") return null; var r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); return q.width >= r.width * 0.95 && q.height >= min(r.height, win.innerHeight) * 0.9 ? b : null;
  }
  function calqueDe(P, e, d) {         // le calque d'une lumière, devant le contenu de l'objet (ou derrière), gardé d'une fois sur l'autre
    var doc = P.doc; if (IMAGE.test(e.tagName)) return aCote(P, e);
    var m = [].filter.call(e.children, function (c) { return c.tagName === "MEP-LUM" && !c.__a; })[0], n = m || doc.createElement("mep-lum"); n.setAttribute("aria-hidden", "true"); n.textContent = ""; n.removeAttribute("style");
    var F = d.der ? etale(e, P.win) : null, b = e.firstElementChild;
    if (d.der && e.tagName === "MEP-S") { while (b && /^MEP-(B|D)$/.test(b.tagName)) b = b.nextElementSibling; if (b !== n) e.insertBefore(n, b); } else if (F) { var k = F.nextSibling; while (k && k.tagName === "MEP-D") k = k.nextSibling; if (k !== n) e.insertBefore(n, k); } else if (n !== e.lastElementChild) e.appendChild(n);
    if (F) n.style.setProperty("z-index", parseInt(P.win.getComputedStyle(F).zIndex) || 0, "important");
    if (e !== doc.body && P.win.getComputedStyle(e).position === "static") { e.style.position = "relative"; n.__rel = 1; } e.setAttribute("data-mepu", e === doc.body && d.der && peint(P.win.getComputedStyle(doc.documentElement)) ? "i" : ""); return n;      // « i » : comme pour les décors, <html> a déjà un fond
  }
  var IMAGE = /^(IMG|VIDEO)$/, peint = function (c) { return c.backgroundImage !== "none" || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor); };
  /* Une image ne peut rien contenir : son calque se pose à côté d'elle, par-dessus, et suit sa place, sa taille, sa découpe et ses mouvements. */
  function aCote(P, e) {
    var n = P.doc.createElement("mep-lum"), voisin = e.parentNode.tagName === "PICTURE" ? e.parentNode : e, win = P.win, dernier = ""; n.setAttribute("aria-hidden", "true");
    var q = voisin.nextElementSibling; while (q && win.getComputedStyle(q).position === "static") q = q.nextElementSibling;      // une légende posée sur l'image reste devant la lumière
    if (q) voisin.parentNode.insertBefore(n, (voisin.nextElementSibling.tagName === "MEP-PH" ? voisin.nextElementSibling : voisin).nextSibling); else voisin.parentNode.appendChild(n);
    n.__a = function () {
      var c = win.getComputedStyle(e), x = e.offsetLeft, y = e.offsetTop; if (n.offsetParent && e.offsetParent !== n.offsetParent) { var o = e.offsetParent, b = n.offsetParent; while (o && o !== b && b.contains(o)) { x += o.offsetLeft + o.clientLeft; y += o.offsetTop + o.clientTop; o = o.offsetParent; } }
      var t = { left: x + "px", top: y + "px", right: "auto", bottom: "auto", width: e.offsetWidth + "px", height: e.offsetHeight + "px", "z-index": parseInt(c.zIndex) || 0, transform: c.transform, translate: c.translate, rotate: c.rotate, scale: c.scale, "transform-origin": c.transformOrigin, "border-radius": c.borderRadius, "clip-path": c.clipPath, visibility: c.visibility };
      var cle = JSON.stringify(t); if (cle === dernier && n.style.left) return; dernier = cle; for (var k in t) if (t[k] != null && t[k] !== "") n.style.setProperty(k, t[k], "important");
    };
    e.__mepL = n.__a; n.__a(); return n;
  }
/*[/mod-lumiere]*/
/*[l-halo mod-lumiere]*/
  LUMIERES.halo = function (L) { L.css({ background: "radial-gradient(circle " + L.r + "px at var(--x) var(--y)," + L.c(0, 0.85 * L.f) + "," + L.c(0, 0.36 * L.f) + " 38%,transparent)", opacity: "var(--p)" }); };
  LUMIERES.halo.mel = "screen";
/*[/l-halo]*/
/*[l-duo mod-lumiere]*/
  LUMIERES.duo = function (L) { var g = function (i, x, y) { return "radial-gradient(circle " + L.r * 1.25 + "px at " + x + " " + y + "," + L.c(i, 0.8 * L.f) + "," + L.c(i, 0.3 * L.f) + " 42%,transparent)"; }; L.css({ background: g(0, "var(--x)", "var(--y)") + "," + g(1, "calc(100% - var(--x))", "calc(100% - var(--y))"), opacity: "var(--p)" }); };
  LUMIERES.duo.mel = "screen";
/*[/l-duo]*/
/*[l-projecteur mod-lumiere]*/
  LUMIERES.projecteur = function (L) { L.css({ background: L.rond("transparent", L.c(0, 0.94 * L.f)), opacity: L.rep === "part" ? "var(--p)" : "1" }); };
  LUMIERES.projecteur.rep = "promene"; LUMIERES.projecteur.b = 0.22; LUMIERES.projecteur.couvre = 1;
/*[/l-projecteur]*/
/*[l-lampe mod-lumiere]*/
  LUMIERES.lampe = function (L) {      // une lampe de poche : sa lumière chaude, et la nuit autour
    L.css({ background: "radial-gradient(circle " + L.r * 0.5 + "px at var(--x) var(--y)," + L.c(0, 0.34) + ",transparent)," + L.rond("transparent", L.c(1, 0.95 * L.f)) + ",radial-gradient(circle " + L.r * 1.02 + "px at var(--x) var(--y)," + L.c(0, 0.16) + " 60%," + L.c(0, 0.3) + " 96%,transparent)", opacity: L.rep === "part" ? "var(--p)" : "1" });
  };
  LUMIERES.lampe.rep = "promene"; LUMIERES.lampe.b = 0.4; LUMIERES.lampe.couvre = 1;
/*[/l-lampe]*/
/*[l-couleur mod-lumiere]*/
  LUMIERES.couleur = function (L) { L.trou(L.verre("grayscale(" + min(1, L.f) + ")")); };
  LUMIERES.couleur.rep = "reste"; LUMIERES.couleur.b = 0.3;
/*[/l-couleur]*/
/*[l-noirblanc mod-lumiere]*/
  LUMIERES.noirblanc = function (L) { L.tache(L.verre("grayscale(1) contrast(" + (1 + 0.25 * L.f) + ")")); };
  LUMIERES.noirblanc.b = 0.3;
/*[/l-noirblanc]*/
/*[l-net mod-lumiere]*/
  LUMIERES.net = function (L) { L.trou(L.verre("blur(" + 9 * L.f + "px)")); };
  LUMIERES.net.rep = "promene"; LUMIERES.net.b = 0.45; LUMIERES.net.couvre = 1;
/*[/l-net]*/
/*[l-floute mod-lumiere]*/
  LUMIERES.floute = function (L) { L.tache(L.verre("blur(" + 9 * L.f + "px)")); };
  LUMIERES.floute.b = 0.4;
/*[/l-floute]*/
/*[l-negatif mod-lumiere]*/
  LUMIERES.negatif = function (L) { L.tache(L.verre("invert(" + min(1, L.f) + ")")); };
  LUMIERES.negatif.b = 0;
/*[/l-negatif]*/
/*[l-tourneteinte mod-lumiere]*/
  LUMIERES.tourneteinte = function (L) { L.tache(L.verre("hue-rotate(" + Math.round(140 * L.f) + "deg) saturate(1.5)")); };
  LUMIERES.tourneteinte.b = 0.25;
/*[/l-tourneteinte]*/
/*[l-eclat mod-lumiere]*/
  LUMIERES.eclat = function (L) { L.tache(L.verre("brightness(" + (1 + 0.45 * L.f) + ") saturate(" + (1 + 0.5 * L.f) + ")")); };
  LUMIERES.eclat.b = 0.8;
/*[/l-eclat]*/
/*[l-teinte mod-lumiere]*/
  LUMIERES.teinte = function (L) { L.tache({ background: L.c(0, min(1, L.f)) }); };
  LUMIERES.teinte.mel = "color"; LUMIERES.teinte.b = 0.35;
/*[/l-teinte]*/
/*[l-trame mod-lumiere]*/
  LUMIERES.trame = function (L) { var p = 9; L.tache({ background: "radial-gradient(circle," + L.c(0, L.f) + " 0 " + (p * 0.27).toFixed(1) + "px,transparent " + (p * 0.33).toFixed(1) + "px) 0 0/" + p + "px " + p + "px" }); };
/*[/l-trame]*/
/*[l-reflet mod-lumiere]*/
  LUMIERES.reflet = function (L) { var a = "calc(var(--u)*140% - 20%"; L.css({ background: "linear-gradient(112deg,transparent " + a + " - 22%)," + L.c(0, 0.5 * L.f) + " " + a + " - 3%)," + L.c(0, 0.72 * L.f) + " " + a + ")," + L.c(0, 0.18 * L.f) + " " + a + " + 4%),transparent " + a + " + 18%))", opacity: "var(--p)" }); };
  LUMIERES.reflet.mel = "screen";
/*[/l-reflet]*/
/*[l-holo mod-lumiere]*/
  LUMIERES.holo = function (L) {       // les reflets d'une carte holographique, qui glissent quand la souris bouge
    L.css({ background: "radial-gradient(circle " + L.r * 1.5 + "px at var(--x) var(--y),rgba(255,255,255,.75),transparent),repeating-linear-gradient(calc(100deg + var(--v)*30deg),#ff4fd8 0,#ffd84a 8%,#6dff9c 16%,#4ad8ff 24%,#9781ff 32%,#ff4fd8 40%) calc(var(--u)*100%) calc(var(--v)*100%)/300% 300%", "background-blend-mode": "multiply", opacity: "calc(var(--p)*" + min(1, 0.55 * L.f).toFixed(2) + ")" });
  };
  LUMIERES.holo.mel = "color-dodge";
/*[/l-holo]*/
/*[l-bord mod-lumiere]*/
  LUMIERES.bord = function (L) { var m = "linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0)"; L.css({ padding: (3 * max(0.3, L.f)).toFixed(1) + "px", "box-sizing": "border-box", background: "radial-gradient(circle " + L.r * 1.3 + "px at var(--x) var(--y)," + L.c(0) + "," + L.c(1, 0.8) + " 45%,transparent)", opacity: "var(--p)", "-webkit-mask": m, "-webkit-mask-composite": "xor", mask: m, "mask-composite": "exclude" }); };
  LUMIERES.bord.marge = 120;
/*[/l-bord]*/
/*[l-points mod-lumiere]*/
  LUMIERES.points = function (L) {     // une nappe de points qui grossissent et s'écartent sous la souris
    return function (x) {
      var g = 22, i, j, nx = Math.ceil(L.w / g), ny = Math.ceil(L.h / g), rr = L.r * 1.3; if (L.p < 0.004 && L.rep !== "reste") return false;
      for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { var X = i * g + (j % 2) * g / 2, Y = j * g, dx = X - L.x, dy = Y - L.y, d = hyp(dx, dy), q = d < rr ? doux(1 - d / rr) * L.p : 0, a = L.rep === "reste" ? 0.16 + 0.84 * q : q; if (a < 0.02) continue; x.globalAlpha = a * min(1, L.f); x.fillStyle = L.c(q > 0.55 ? 1 : 0); x.beginPath(); x.arc(X + dx * q * 0.16, Y + dy * q * 0.16, 1.2 + 5.2 * q, 0, TAU); x.fill(); } return false;
    };
  };
/*[/l-points]*/
/*[l-aiguilles mod-lumiere]*/
  LUMIERES.aiguilles = function (L) {  // un champ d'aiguilles qui se tournent vers la souris
    return function (x) {
      var g = 30, i, j, nx = Math.ceil(L.w / g), ny = Math.ceil(L.h / g), rr = L.r * 2.2; x.lineCap = "round"; x.lineWidth = 1.8;
      for (j = 0; j <= ny; j++) for (i = 0; i <= nx; i++) { var X = i * g + 8, Y = j * g + 8, dx = L.x - X, dy = L.y - Y, d = hyp(dx, dy), q = d < rr ? doux(1 - d / rr) * L.p : 0, a0 = 0.5 + 0.5 * sin(i * 0.5 + j * 0.3), a = a0 + tourneVers(a0, Math.atan2(dy, dx)) * L.p, l = 7 + 5 * q, o = (L.rep === "part" ? L.p * 0.25 : 0.25) + 0.75 * q; if (o < 0.02) continue; x.strokeStyle = L.c(q > 0.5 ? 1 : 0, o * min(1, L.f)); x.beginPath(); x.moveTo(X - cos(a) * l, Y - sin(a) * l); x.lineTo(X + cos(a) * l, Y + sin(a) * l); x.stroke(); } return false;
    };
  };
  LUMIERES.aiguilles.rep = "reste";
/*[/l-aiguilles]*/
/*[l-plis mod-lumiere]*/
  LUMIERES.plis = function (L) {       // du papier froissé, dont chaque facette prend la lumière de la souris
    var N = null; return function (x) {
      var g = 58, nx = Math.ceil(L.w / g) + 2, ny = Math.ceil(L.h / (g * 0.86)) + 2, i, j, k; if (!N || N.w !== L.w || N.h !== L.h) { graine = 5; N = []; N.w = L.w; N.h = L.h; for (j = 0; j < ny; j++) { N[j] = []; for (i = 0; i < nx; i++) N[j][i] = [(i - 0.5 + (j % 2) * 0.5 + Z() * 0.26) * g, (j - 0.5 + Z() * 0.26) * g * 0.86, Z() * 20]; } }
      var tri = function (a, b, c) { var X = (a[0] + b[0] + c[0]) / 3, Y = (a[1] + b[1] + c[1]) / 3, dx = L.x - X, dy = L.y - Y, d = hyp(dx, dy), rr = L.r * 1.7, q = d < rr ? doux(1 - d / rr) * L.p : 0; if (L.rep !== "reste" && q < 0.02) return; var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n1 = uy * vz - uz * vy, n2 = uz * vx - ux * vz, n3 = ux * vy - uy * vx, nl = Math.sqrt(n1 * n1 + n2 * n2 + n3 * n3) || 1; if (n3 < 0) { n1 = -n1; n2 = -n2; n3 = -n3; } var ll = Math.sqrt(dx * dx + dy * dy + 8100), s = (n1 * dx + n2 * dy + n3 * 90) / nl / ll; x.fillStyle = s > 0.55 ? L.c(0, (s - 0.5) * 1.3 * q * L.f) : L.c(1, (0.62 - s) * 0.9 * (L.rep === "reste" ? 0.3 + 0.7 * q : q) * L.f); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.fill(); };
      for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) { var A = N[j][i], B = N[j][i + 1], C = N[j + 1][i], D = N[j + 1][i + 1]; if (j % 2) { tri(A, B, D); tri(A, D, C); } else { tri(A, B, C); tri(B, D, C); } } return false;
    };
  };
/*[/l-plis]*/
/*[l-creuse mod-lumiere]*/
  LUMIERES.creuse = function (L) {     // un filet qui se creuse sous la souris
    return function (x) {
      var g = 34, i, j, rr = L.r * 1.7, pt = function (X, Y) { var dx = L.x - X, dy = L.y - Y, d = hyp(dx, dy), q = d < rr ? doux(1 - d / rr) * L.p : 0; return [X + dx * q * 0.62, Y + dy * q * 0.62]; }; x.strokeStyle = L.c(0, (L.rep === "part" ? L.p : 1) * 0.7 * min(1, L.f)); x.lineWidth = 1.3; x.beginPath();
      for (j = -1; j * g <= L.h + g; j++) for (i = -1; i * g <= L.w + 12; i += 0.35) { var p = pt(i * g, j * g + 6 * sin(i * 0.5 + j)); if (i < 0 && i > -1.01 && i < -0.9) x.moveTo(p[0], p[1]); else x.lineTo(p[0], p[1]); }
      for (i = -1; i * g <= L.w + g; i++) for (j = -1; j * g <= L.h + 12; j += 0.35) { var k = pt(i * g + 6 * sin(j * 0.5 + i * 1.3), j * g); if (j < -0.9) x.moveTo(k[0], k[1]); else x.lineTo(k[0], k[1]); } x.stroke(); return false;
    };
  };
  LUMIERES.creuse.rep = "reste";
/*[/l-creuse]*/
/*[l-gratte mod-lumiere]*/
  LUMIERES.gratte = function (L) {     // une couche à gratter : la souris découvre ce qu'il y a dessous, qui se recouvre peu à peu
    var ax = null, ay, repousse = 0; return function (x, dt) {
      if (L.neuf) { x.globalCompositeOperation = "source-over"; x.fillStyle = L.c(0, min(1, L.f)); x.clearRect(0, 0, L.w, L.h); x.fillRect(0, 0, L.w, L.h); graine = 3; for (var i = 0; i < L.w * L.h / 900; i++) { x.strokeStyle = L.c(1, 0.05 + 0.13 * R()); x.lineWidth = 1 + R() * 2; var X = R() * L.w, Y = R() * L.h, a = 0.5 + Z() * 0.25; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + cos(a) * 30, Y + sin(a) * 30); x.stroke(); } ax = null; }
      if (L.dans || L.rep === "promene" && L.p > 0.1) { if (ax == null) { ax = L.x; ay = L.y; } x.globalCompositeOperation = "destination-out"; x.lineCap = "round"; x.lineJoin = "round"; for (var k = 0; k < 3; k++) { x.lineWidth = L.r * (0.45 - k * 0.1); x.globalAlpha = 0.4 + 0.3 * k; x.beginPath(); x.moveTo(ax + Z() * 7, ay + Z() * 7); x.lineTo(L.x + Z() * 7, L.y + Z() * 7); x.stroke(); } ax = L.x; ay = L.y; repousse = 8; } else ax = null;
      if (L.d.rev !== 0) { repousse -= dt; L.tic = (L.tic || 0) + dt; if (L.tic > 0.12) { x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.fillStyle = L.c(0, min(1, L.f) * 0.022 / max(0.1, L.d.rev == null ? 1 : L.d.rev / 100)); x.fillRect(0, 0, L.w, L.h); L.tic = 0; } } return repousse > -4 && L.d.rev !== 0;
    };
  };
  LUMIERES.gratte.couvre = 1; LUMIERES.gratte.reste = 1; LUMIERES.gratte.rep = "reste";
/*[/l-gratte]*/
/*[l-buee mod-lumiere]*/
  LUMIERES.buee = function (L) {       // de la buée sur une vitre : on dessine du bout du doigt, elle revient
    var ax = null, ay, rev = 0, G = [], voile = function (x, a) { var g = x.createLinearGradient(0, 0, L.w * 0.3, L.h); g.addColorStop(0, L.c(0, 0.62 * a * L.f)); g.addColorStop(1, L.c(0, 0.44 * a * L.f)); x.fillStyle = g; x.fillRect(0, 0, L.w, L.h); };
    return function (x, dt) {
      if (L.neuf) { x.clearRect(0, 0, L.w, L.h); voile(x, 1); graine = 9; for (var i = 0; i < L.w * L.h / 700; i++) { x.fillStyle = L.c(0, 0.1 + 0.2 * R()); x.beginPath(); x.arc(R() * L.w, R() * L.h, 0.6 + 2.2 * R() * R(), 0, TAU); x.fill(); } ax = null; G = []; }
      x.globalCompositeOperation = "destination-out"; x.lineCap = "round";
      if (L.dans || L.rep === "promene" && L.p > 0.1) { if (ax == null) { ax = L.x; ay = L.y; } for (var k = 0; k < 3; k++) { x.lineWidth = L.r * (0.34 - k * 0.08); x.globalAlpha = 0.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(L.x, L.y); x.stroke(); } if (hyp(L.x - ax, L.y - ay) > 2 && R() < 0.05) G.push({ x: L.x + Z() * 12, y: L.y + L.r * 0.15, v: 10 + R() * 40, r: 1.5 + R() * 2.4 }); ax = L.x; ay = L.y; rev = 10; } else ax = null;
      x.globalAlpha = 0.9; G = G.filter(function (g) { var y = g.y; g.y += g.v * dt; g.v *= 1 - dt * 0.2; x.lineWidth = g.r * 2; x.beginPath(); x.moveTo(g.x, y); x.lineTo(g.x += Z() * 0.4, g.y); x.stroke(); return g.y < L.h && g.v > 4; });
      rev -= dt; L.tic = (L.tic || 0) + dt; if (L.tic > 0.15 && rev < 8.5) { x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; voile(x, 0.03); L.tic = 0; } return rev > -2 || G.length > 0;
    };
  };
  LUMIERES.buee.reste = 1; LUMIERES.buee.rep = "reste"; LUMIERES.buee.couvre = 1;
/*[/l-buee]*/
/*[l-ondes mod-lumiere]*/
  LUMIERES.ondes = function (L) {      // des ronds dans l'eau
    var O = [], ax = 0, ay = 0; return function (x, dt, m) {
      if (L.dans && hyp(L.x - ax, L.y - ay) > 34 || L.rep === "promene" && !L.dans && L.p > 0.5 && R() < dt * 1.4) { ax = L.x; ay = L.y; O.push({ x: ax, y: ay, t: 0, f: L.dans && m.bas ? 1.6 : 1 }); }
      O = O.filter(function (o) { o.t += dt; var q = o.t / 2.1; if (q >= 1) return false; for (var k = 0; k < 3; k++) { var r = (o.t - k * 0.17) * L.r * 0.62 * o.f; if (r <= 0) continue; x.strokeStyle = L.c(k % 2, (1 - q) * (1 - q) * 0.8 * L.f / (1 + k * 0.5)); x.lineWidth = 2.6 * (1 - q) + 0.5; x.beginPath(); x.ellipse(o.x, o.y, r, r * 0.62, 0, 0, TAU); x.stroke(); } return true; }); return O.length > 0;
    };
  };
/*[/l-ondes]*/

  /* ---------- petits dessins, centrés en 0,0 ---------- */
/*[mod-dessins]*/
  var trace = function (x, p, ferme) { x.beginPath(); for (var i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); if (ferme !== false) x.closePath(); };
  var D = {
    etoile: function (x, r, n, k) { n = n || 5; k = k || 0.42; x.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i / n * PI - PI / 2, q = i % 2 ? r * k : r; x.lineTo(cos(a) * q, sin(a) * q); } x.closePath(); },
    eclat: function (x, r) { x.beginPath(); for (var i = 0; i < 8; i++) { var a = i / 4 * PI, q = i % 2 ? r * 0.16 : r; x.lineTo(cos(a) * q, sin(a) * q); } x.closePath(); },
    coeur: function (x, r) { x.beginPath(); x.moveTo(0, r * 0.9); x.bezierCurveTo(-r * 1.5, -r * 0.15, -r * 0.75, -r * 1.15, 0, -r * 0.4); x.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.15, 0, r * 0.9); x.closePath(); },
    grue: function (x, r, b, c, i) {     // une grue de papier qui vole vers la droite ; b : le battement (-1 à 1)
      var w = -b * r * 1.05; x.fillStyle = c.ombre(i, -0.35); trace(x, [-r * 0.2, 0, r * 0.35, -r * 0.05, r * 0.1, w - r * 0.18]); x.fill(); x.fillStyle = c.ombre(i, 0.1); trace(x, [-r * 0.35, r * 0.1, r * 0.3, 0, -r * 0.02, r * 0.3]); x.fill(); x.fillStyle = c(i); trace(x, [-r * 0.3, r * 0.1, -r * 1.15, -r * 0.35, -r * 0.1, r * 0.02]); x.fill();
      x.fillStyle = c(i); trace(x, [r * 0.22, r * 0.05, r * 0.95, -r * 0.5, r * 0.3, r * 0.14]); x.fill(); x.fillStyle = c.ombre(i, -0.2); trace(x, [r * 0.95, -r * 0.5, r * 1.25, -r * 0.34, r * 0.84, -r * 0.41]); x.fill(); x.fillStyle = c.ombre(i, 0.32); trace(x, [-r * 0.3, r * 0.05, r * 0.3, 0.04 * r, -r * 0.12, w]); x.fill();
    },
    avion: function (x, r, c, i) { x.fillStyle = c.ombre(i, -0.5); trace(x, [0, 0, -r * 1.5, r * 0.1, -r * 1.15, r * 0.42]); x.fill(); x.fillStyle = c(i); trace(x, [0, 0, -r * 1.75, -r * 0.72, -r * 1.35, r * 0.06]); x.fill(); x.fillStyle = c.ombre(i, -0.2); trace(x, [0, 0, -r * 1.35, r * 0.06, -r * 1.55, r * 0.75]); x.fill(); },      // la pointe en 0,0
    fleche: function (x, r) { trace(x, [0, 0, 0, r * 1.5, r * 0.36, r * 1.17, r * 0.62, r * 1.76, r * 0.88, r * 1.64, r * 0.62, r * 1.07, r * 1.08, r * 1.04]); },
    pan: function (x, r, a, c, i) { x.fillStyle = c(i); trace(x, [-r, r * 0.6, 0, -r, r * 0.15, r * 0.75]); x.fill(); x.fillStyle = c.ombre(i, -0.28); trace(x, [0, -r, r, r * 0.45, r * 0.15, r * 0.75]); x.fill(); },      // un bout de papier plié
    plume: function (x, r, c, i) { x.fillStyle = c(i); x.beginPath(); x.moveTo(0, r * 1.2); x.quadraticCurveTo(-r * 0.62, r * 0.2, 0, -r * 1.1); x.quadraticCurveTo(r * 0.5, r * 0.1, 0, r * 1.2); x.fill(); x.strokeStyle = c.ombre(i, -0.4); x.lineWidth = max(0.6, r * 0.07); x.beginPath(); x.moveTo(0, r * 1.5); x.lineTo(0, -r * 0.8); x.stroke(); },
    note: function (x, r, k) { x.beginPath(); x.ellipse(-r * 0.3, r * 0.7, r * 0.4, r * 0.3, -0.4, 0, TAU); x.fill(); x.lineWidth = r * 0.16; x.beginPath(); x.moveTo(r * 0.06, r * 0.62); x.lineTo(r * 0.06, -r); x.stroke(); if (k) { x.beginPath(); x.moveTo(r * 0.06, -r); x.quadraticCurveTo(r * 0.8, -r * 0.55, r * 0.5, r * 0.05); x.quadraticCurveTo(r * 0.6, -r * 0.4, r * 0.06, -r * 0.55); x.fill(); } else { x.beginPath(); x.ellipse(r * 0.72, r * 0.5, r * 0.4, r * 0.3, -0.4, 0, TAU); x.fill(); x.lineWidth = r * 0.3; x.beginPath(); x.moveTo(r * 0.02, -r * 0.92); x.lineTo(r * 1.1, -r * 1.1); x.stroke(); x.lineWidth = r * 0.16; x.beginPath(); x.moveTo(r * 1.06, r * 0.45); x.lineTo(r * 1.06, -r * 1.1); x.stroke(); } },
    flocon: function (x, r) { x.beginPath(); for (var i = 0; i < 6; i++) { var a = i / 6 * TAU, c = cos(a), s = sin(a); x.moveTo(0, 0); x.lineTo(c * r, s * r); for (var j = -1; j < 2; j += 2) { x.moveTo(c * r * 0.55, s * r * 0.55); x.lineTo(c * r * 0.55 + cos(a + j) * r * 0.34, s * r * 0.55 + sin(a + j) * r * 0.34); } } x.stroke(); }
  };

/*[/mod-dessins]*/
  /* ---------- le curseur : ce qui suit la souris, sa traînée, l'éclat d'un clic ----------
     Une forme, F → f(x, S, dt) : dessine autour de 0,0. S : v la vitesse, a sa direction, lien (0 à 1) sur un lien, bas (0 à 1) bouton enfoncé, t le temps, dx dy la vraie
     souris depuis la forme, qui traîne un peu derrière. F : c(i, a) les couleurs, k la taille, mot.
       .s : sa paresse (0 : elle est la souris même) ; .nat : la flèche ordinaire reste ; .ox .oy : à côté de la souris ; .mel ; .lien : elle dit elle-même ce qu'elle fait sur un lien.
     Une traînée, T → { bouge(x, y, dt, m), dessine(x, dt) → vrai tant qu'il en reste }. Un clic, K → (x, y) → { dessine(x, dt) → vrai tant qu'il en reste }. */
/*[mod-grains]*/
  function grains(T, o) {              // des particules semées par la souris. o : pas (px entre deux), vie (s), v (px/s), g (chute), frein, tour, fait(p), dessin(x, p, q)
    var L = [], reste = 0, pas = o.pas / max(0.1, T.n), N = o.max || 260;
    var G = { l: L, seme: function (x, y, vx, vy) { if (L.length >= N) L.shift(); var a = R() * TAU, v = (o.v || 0) * (0.3 + R() * 0.7), p = { x: x + Z() * (o.large || 3) * T.k, y: y + Z() * (o.large || 3) * T.k, vx: cos(a) * v + (vx || 0) * (o.elan || 0), vy: sin(a) * v + (vy || 0) * (o.elan || 0), t: 0, vie: o.vie * T.d * (0.6 + R() * 0.7), a: R() * TAU, va: Z() * (o.tour || 0), i: sol(R() * T.c.n), s: R(), k: T.k * (0.6 + R() * 0.8) }; if (o.fait) o.fait(p); L.push(p); },
      bouge: function (x, y, dt, m) { var dx = x - m.px0, dy = y - m.py0, l = hyp(dx, dy); reste += min(l, 400); var n = sol(reste / pas); if (n > 24) { reste = n = 24; } reste -= n * pas; reste = max(0, reste); for (var i = 0; i < n; i++) { var q = (i + R()) / n; G.seme(m.px0 + dx * q, m.py0 + dy * q, m.vx, m.vy); } if (o.seul && R() < dt * o.seul * T.n) G.seme(x, y, 0, 0); },
      dessine: function (x, dt) { for (var i = L.length - 1; i >= 0; i--) { var p = L[i]; p.t += dt; if (p.t >= p.vie) { L.splice(i, 1); continue; } var f = Math.exp(-dt * (o.frein || 0)); p.vx *= f; p.vy = p.vy * f + (o.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (o.suit) o.suit(p, dt); x.save(); x.translate(p.x, p.y); o.dessin(x, p, p.t / p.vie); x.restore(); } x.globalAlpha = 1; return L.length > 0; } };
    return G;
  }
/*[/mod-grains]*/
/*[mod-fil]*/
  function fil(T, o) {                 // le chemin de la souris, gardé un moment. o : vie (s), trace(x, L, T) avec L = [{ x, y, q (1 : maintenant, 0 : s'en va), vx, vy }]
    var L = []; return { l: L, bouge: function (x, y, dt, m) { var b = L[L.length - 1]; if (!b || hyp(b.x - x, b.y - y) > 2.5) L.push({ x: x, y: y, t: 0, vx: m.vx, vy: m.vy, n: (b ? b.n : 0) + 1, l: (b ? b.l + hyp(b.x - x, b.y - y) : 0) }); if (L.length > 220) L.shift(); },
      dessine: function (x, dt) { var v = o.vie * T.d; L.forEach(function (p) { p.t += dt; p.q = 1 - p.t / v; if (o.suit) o.suit(p, dt); }); while (L.length && L[0].q <= 0) L.shift(); if (L.length > 1) { x.save(); x.lineCap = x.lineJoin = "round"; o.trace(x, L, T); x.restore(); } return L.length > 0; } };
  }
  var large = function (x, L, f, pas) { for (var i = 1; i < L.length; i += 1) { var a = L[i - 1], b = L[i], w = f(b, i); if (w <= 0) continue; x.lineWidth = w; x.beginPath(); if (i > 1) { var z = L[i - 2]; x.moveTo((z.x + a.x) / 2, (z.y + a.y) / 2); x.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2); } else { x.moveTo(a.x, a.y); x.lineTo((a.x + b.x) / 2, (a.y + b.y) / 2); } x.stroke(); } };
/*[/mod-fil]*/
/*[mod-gerbe]*/
  function gerbe(K, x0, y0, o) {       // l'éclat d'un clic fait de particules. o : n, v, g, vie, frein, tour, haut, fait, dessin
    var L = [], n = Math.round(o.n * K.n), i; for (i = 0; i < n; i++) { var a = o.rond ? i / n * TAU + Z() * 0.12 : R() * TAU, v = o.v * K.k * (o.rond ? 0.9 + R() * 0.2 : 0.25 + R() * 0.75), p = { x: x0, y: y0, vx: cos(a) * v, vy: sin(a) * v - (o.haut || 0) * K.k, t: 0, vie: o.vie * K.d * (0.65 + R() * 0.5), a: o.rond ? a : R() * TAU, va: Z() * (o.tour || 0), i: o.rond ? i % K.c.n : sol(R() * K.c.n), s: R(), k: K.k * (0.6 + R() * 0.8) }; if (o.fait) o.fait(p, i); L.push(p); }
    return { dessine: function (x, dt) { L = L.filter(function (p) { p.t += dt; if (p.t >= p.vie) return false; var f = Math.exp(-dt * (o.frein || 0)); p.vx *= f; p.vy = p.vy * f + (o.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; x.save(); x.translate(p.x, p.y); o.dessin(x, p, p.t / p.vie); x.restore(); return true; }); return L.length > 0; } };
  }

/*[/mod-gerbe]*/
/*[f-anneau mod-curseur]*/
  FORMES.anneau = function (F) { return function (x, S) { var r = 17 * F.k * (1 + 0.75 * S.lien - 0.3 * S.bas); S.cadre(r, function () { x.fillStyle = F.c(0, 0.18 * S.lien); x.fill(); x.strokeStyle = F.c(0); x.lineWidth = 2; x.stroke(); }); }; };
  FORMES.anneau.s = 1; FORMES.anneau.nat = 1; FORMES.anneau.lien = 1; FORMES.anneau.cadre = 1;
/*[/f-anneau]*/
/*[f-cible mod-curseur]*/
  FORMES.cible = function (F) { return function (x, S) { var r = 19 * F.k * (1 + 0.7 * S.lien - 0.3 * S.bas); S.cadre(r, function () { x.strokeStyle = F.c(0, 0.9); x.lineWidth = 1.8; x.stroke(); }); x.fillStyle = F.c(1); x.beginPath(); x.arc(S.dx, S.dy, 4 * F.k * (1 - 0.5 * S.lien), 0, TAU); x.fill(); }; };
  FORMES.cible.s = 1.3; FORMES.cible.lien = 1; FORMES.cible.cadre = 1;
/*[/f-cible]*/
/*[f-inverse mod-curseur]*/
  FORMES.inverse = function (F) { return function (x, S) { var r = 13 * F.k * (1 + 1.6 * S.lien - 0.3 * S.bas); S.cadre(r, function () { x.fillStyle = "#fff"; x.fill(); }); }; };
  FORMES.inverse.s = 0.35; FORMES.inverse.mel = "difference"; FORMES.inverse.lien = 1; FORMES.inverse.cadre = 1;
/*[/f-inverse]*/
/*[f-goutte mod-curseur]*/
  FORMES.goutte = function (F) { return function (x, S) { var q = min(0.62, S.v / 1900), r = 12 * F.k * (1 + 0.7 * S.lien - 0.25 * S.bas); x.rotate(S.a); x.fillStyle = F.c(0); x.beginPath(); x.ellipse(0, 0, r * (1 + q * 1.5), r * (1 - q * 0.62), 0, 0, TAU); x.fill(); x.fillStyle = F.c(1, 0.8); x.beginPath(); x.arc(r * 0.28, -r * 0.28 * (1 - q), r * 0.24, 0, TAU); x.fill(); }; };
  FORMES.goutte.s = 0.6; FORMES.goutte.lien = 1;
/*[/f-goutte]*/
/*[f-crayonnee mod-curseur mod-dessins]*/
  FORMES.crayonnee = function (F) { var n = -1, p; return function (x, S) { var k = sol(S.t * 7); if (k !== n) { n = k; p = []; for (var i = 0; i < 14; i++) p.push(Z() * 1.1); } var r = 15 * F.k, P = [0, 0, 0, r * 1.5, r * 0.36, r * 1.17, r * 0.62, r * 1.76, r * 0.88, r * 1.64, r * 0.62, r * 1.07, r * 1.08, r * 1.04].map(function (v, i) { return i < 2 ? v : v + p[i]; }); x.lineJoin = "round"; x.fillStyle = F.c(0); x.strokeStyle = F.c(1); x.lineWidth = 2.1; trace(x, P); x.fill(); x.stroke(); }; };
/*[/f-crayonnee]*/
/*[f-pliee mod-curseur mod-dessins]*/
  FORMES.pliee = function (F) { return function (x) { var r = 24 * F.k; x.rotate(-0.1); x.fillStyle = F.c.ombre(0, 0.25); trace(x, [0, 0, r * 0.1, r * 1.1, r * 0.42, r * 0.5]); x.fill(); x.fillStyle = F.c(0); trace(x, [0, 0, r * 0.42, r * 0.5, r * 0.92, r * 0.62]); x.fill(); x.fillStyle = F.c.ombre(0, -0.35); trace(x, [r * 0.42, r * 0.5, r * 0.1, r * 1.1, r * 0.56, r * 0.72]); x.fill(); x.fillStyle = F.c.ombre(0, -0.15); trace(x, [r * 0.42, r * 0.5, r * 0.92, r * 0.62, r * 0.56, r * 0.72]); x.fill(); }; };
/*[/f-pliee]*/
/*[f-avion mod-curseur mod-dessins]*/
  FORMES.avion = function (F) { return function (x, S) { x.rotate(S.a + sin(S.t * 3) * 0.05); x.scale(1, 1 - 0.25 * S.bas); D.avion(x, 17 * F.k, F.c, 0); }; };
/*[/f-avion]*/
/*[f-grue mod-curseur mod-dessins]*/
  FORMES.grue = function (F) { return function (x, S) { var g = cos(S.a) < 0 ? -1 : 1, b = sin(S.t * (5 + min(12, S.v / 90))); F.g = F.g == null ? g : F.g + (g - F.g) * 0.14; x.translate(0, b * 2.4); x.scale(F.g, 1); x.rotate(borne(sin(S.a) * min(1, S.v / 500), -1, 1) * 0.5); D.grue(x, 19 * F.k, b, F.c, 0); }; };
  FORMES.grue.s = 2.6; FORMES.grue.nat = 1; FORMES.grue.ox = 34; FORMES.grue.oy = -26;
/*[/f-grue]*/
/*[f-nez mod-curseur]*/
  FORMES.nez = function (F) { return function (x, S) { var r = 13 * F.k * (1 + 0.22 * S.lien), q = S.bas * 0.35; x.scale(1 + q, 1 - q); var g = x.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.05, 0, 0, r); g.addColorStop(0, F.c.ombre(0, 0.75)); g.addColorStop(0.3, F.c(0)); g.addColorStop(1, F.c.ombre(0, -0.42)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); }; };
/*[/f-nez]*/
/*[f-oeil mod-curseur]*/
  FORMES.oeil = function (F) { return function (x, S) { var r = 17 * F.k, cl = S.t % 3.4 < 0.16 ? 0.08 : 1, o = max(0.06, cl * (1 + 0.25 * S.lien) * (1 - 0.9 * S.bas)), q = min(1, S.v / 420), px = cos(S.a) * r * 0.42 * q, py = sin(S.a) * r * 0.26 * q; x.fillStyle = F.c(0); x.strokeStyle = F.c(2); x.lineWidth = 2; x.beginPath(); x.moveTo(-r, 0); x.quadraticCurveTo(0, -r * 1.25 * o, r, 0); x.quadraticCurveTo(0, r * 1.25 * o, -r, 0); x.closePath(); x.fill(); x.save(); x.clip(); x.fillStyle = F.c(1); x.beginPath(); x.arc(px, py, r * 0.42, 0, TAU); x.fill(); x.fillStyle = F.c(2); x.beginPath(); x.arc(px, py, r * 0.2, 0, TAU); x.fill(); x.restore(); x.stroke(); }; };
/*[/f-oeil]*/
/*[f-etoile mod-curseur mod-dessins]*/
  FORMES.etoile = function (F) { var a = 0; return function (x, S, dt) { a += dt * (0.6 + S.v / 170) * (cos(S.a) < 0 ? -1 : 1); x.rotate(a); x.fillStyle = F.c(0); x.lineJoin = "round"; D.etoile(x, 15 * F.k * (1 + 0.5 * S.lien - 0.3 * S.bas), 5, 0.46); x.fill(); }; };
/*[/f-etoile]*/
/*[f-losange mod-curseur mod-dessins]*/
  FORMES.losange = function (F) { var a = 0; return function (x, S) { a += (S.lien * PI / 2 - a) * 0.2; var r = 14 * F.k * (1 - 0.25 * S.bas), l = r * 0.66; x.rotate(a + S.v * 0.0002); x.fillStyle = F.c(0); trace(x, [0, -r, l, 0, 0, 0]); x.fill(); x.fillStyle = F.c.ombre(0, -0.22); trace(x, [l, 0, 0, r, 0, 0]); x.fill(); x.fillStyle = F.c.ombre(0, -0.42); trace(x, [0, r, -l, 0, 0, 0]); x.fill(); x.fillStyle = F.c.ombre(0, 0.3); trace(x, [-l, 0, 0, -r, 0, 0]); x.fill(); }; };
/*[/f-losange]*/
/*[f-croix mod-curseur]*/
  FORMES.croix = function (F) { var a = 0; return function (x, S) { a += (S.lien - a) * 0.2; var r = 15 * F.k * (1 - 0.4 * S.bas), i; x.rotate(a * PI / 4); x.strokeStyle = F.c(0); x.lineWidth = 2.4; x.lineCap = "round"; x.beginPath(); for (i = 0; i < 4; i++) { var b = i * PI / 2; x.moveTo(cos(b) * r * 0.3, sin(b) * r * 0.3); x.quadraticCurveTo(cos(b + 0.25) * r * 0.65, sin(b + 0.25) * r * 0.65, cos(b) * r, sin(b) * r); } x.stroke(); }; };
/*[/f-croix]*/
/*[f-baguette mod-curseur mod-dessins]*/
  FORMES.baguette = function (F) { return function (x, S) { var r = 30 * F.k; x.rotate(-0.12 - 0.22 * S.bas); x.lineCap = "round"; x.strokeStyle = F.c(1); x.lineWidth = 4 * F.k; x.beginPath(); x.moveTo(r * 0.16, r * 0.2); x.quadraticCurveTo(r * 0.55, r * 0.5, r * 0.8, r * 1.05); x.stroke(); x.fillStyle = F.c(0); x.save(); x.rotate(sin(S.t * 2.4) * 0.3); D.etoile(x, r * 0.36 * (1 + 0.45 * S.lien), 5, 0.46); x.fill(); x.restore(); x.strokeStyle = F.c(0, 0.5 + 0.5 * sin(S.t * 6)); x.lineWidth = 1.4; for (var i = 0; i < 5; i++) { var a = i / 5 * TAU + S.t, q = r * (0.5 + 0.12 * sin(S.t * 5 + i)); x.beginPath(); x.moveTo(cos(a) * q, sin(a) * q); x.lineTo(cos(a) * q * 1.3, sin(a) * q * 1.3); x.stroke(); } }; };
/*[/f-baguette]*/
/*[f-balles mod-curseur]*/
  FORMES.balles = function (F) { return function (x, S) { var r = 30 * F.k, v = 1.5 + S.lien; for (var i = 0; i < 3; i++) { var q = (S.t * v * 0.55 + i / 3) % 1, g = q < 0.72, t = g ? q / 0.72 : (q - 0.72) / 0.28, X = g ? mele(-r * 0.8, r * 0.8, t) : mele(r * 0.8, -r * 0.8, t), Y = g ? -4 * r * 0.95 * t * (1 - t) : r * 0.22 * sin(t * PI); x.fillStyle = F.c(i); x.beginPath(); x.arc(X, Y - r * 0.2, 5.4 * F.k, 0, TAU); x.fill(); } }; };
  FORMES.balles.s = 0.8; FORMES.balles.nat = 1;
/*[/f-balles]*/
/*[f-rondmot mod-curseur]*/
  FORMES.rondmot = function (F) { return function (x, S) { var m = (F.mot || "Compagnie Origami").trim() + " · ", p = 11 * F.k, r, w, i, a, L = []; x.font = "600 " + p.toFixed(1) + "px " + F.police; w = 0; for (i = 0; i < m.length; i++) { L[i] = x.measureText(m[i]).width + p * 0.16; w += L[i]; } var tours = max(1, Math.round(TAU * 24 * F.k / w)); r = w * tours / TAU; x.fillStyle = F.c(0); x.textAlign = "center"; x.textBaseline = "middle"; a = S.t * 0.7; r *= 1 + 0.2 * S.lien; for (var k = 0; k < tours; k++) for (i = 0; i < m.length; i++) { a += L[i] / 2 / (w * tours) * TAU; x.save(); x.rotate(a); x.translate(0, -r); x.fillText(m[i], 0, 0); x.restore(); a += L[i] / 2 / (w * tours) * TAU; } }; };
  FORMES.rondmot.s = 0.7; FORMES.rondmot.nat = 1;
/*[/f-rondmot]*/
/*[f-etiquette mod-curseur mod-dessins]*/
  FORMES.etiquette = function (F) { var a = 0; return function (x, S) { var p = 14 * F.k, m = F.mot || "Bonjour !"; a += (borne(S.vx * 0.0004, -0.35, 0.35) - a) * 0.15; x.font = "600 " + p.toFixed(1) + "px " + F.police; var w = x.measureText(m).width + p * 1.3, h = p * 1.9; x.rotate(a - 0.05); x.fillStyle = F.c(0); trace(x, [0, 3, w, 0, w - 3, h, 4, h - 3]); x.fill(); x.fillStyle = F.c(1); x.textBaseline = "middle"; x.fillText(m, p * 0.65, h / 2 + 1); }; };
  FORMES.etiquette.s = 1.2; FORMES.etiquette.nat = 1; FORMES.etiquette.ox = 18; FORMES.etiquette.oy = 16;
/*[/f-etiquette]*/
/*[f-mine mod-curseur mod-dessins]*/
  FORMES.mine = function (F) { return function (x, S) { var r = 9 * F.k, l = 46 * F.k; x.rotate(-PI / 4 + PI / 2 + 0.1 * sin(S.t * 9) * min(1, S.v / 300)); x.rotate(-PI / 2); x.fillStyle = F.c.ombre(1, 0.6); trace(x, [0, 0, r * 1.5, -r * 0.5, r * 1.5, r * 0.5]); x.fill(); x.fillStyle = F.c(2); trace(x, [0, 0, r * 0.55, -r * 0.18, r * 0.55, r * 0.18]); x.fill(); x.fillStyle = F.c(0); x.fillRect(r * 1.5, -r * 0.5, l, r * 0.5); x.fillStyle = F.c.ombre(0, -0.28); x.fillRect(r * 1.5, 0, l, r * 0.5); x.fillStyle = F.c(1); x.fillRect(r * 1.5 + l, -r * 0.5, r * 0.9, r); }; };
/*[/f-mine]*/
/*[f-ciseaux mod-curseur mod-dessins]*/
  FORMES.ciseaux = function (F) { var o = 0.5, d = 0; return function (x, S, dt) { d += S.v * dt; o += ((S.bas ? 0.04 : 0.16 + 0.3 * abs(sin(d * 0.03))) - o) * 0.4; var r = 26 * F.k; x.rotate(S.a); [1, -1].forEach(function (s) { x.save(); x.translate(-r * 0.9, 0); x.rotate(o * s); x.fillStyle = s > 0 ? F.c(0) : F.c.ombre(0, -0.25); trace(x, [0, -r * 0.05, r * 0.95, 0, 0, r * 0.1 * s + r * 0.05]); x.fill(); x.strokeStyle = F.c(1); x.lineWidth = r * 0.12; x.beginPath(); x.ellipse(-r * 0.5, -s * r * 0.08, r * 0.3, r * 0.2, 0, 0, TAU); x.stroke(); x.restore(); }); x.fillStyle = F.c(1); x.beginPath(); x.arc(-r * 0.9, 0, r * 0.07, 0, TAU); x.fill(); }; };
/*[/f-ciseaux]*/
/*[f-ampoule mod-curseur]*/
  FORMES.ampoule = function (F) { var l = 0; return function (x, S) { l += (max(0.25, S.lien, S.bas) - l) * 0.16; var r = 13 * F.k, g = x.createRadialGradient(0, 0, 0, 0, 0, r * 4.4); g.addColorStop(0, F.c(0, 0.55 * l)); g.addColorStop(1, F.c(0, 0)); x.fillStyle = g; x.fillRect(-r * 5, -r * 5, r * 10, r * 10); x.fillStyle = F.c(0, 0.35 + 0.65 * l); x.beginPath(); x.arc(0, 0, r, 0.62 * PI, 0.38 * PI); x.lineTo(r * 0.32, r * 1.3); x.lineTo(-r * 0.32, r * 1.3); x.closePath(); x.fill(); x.fillStyle = F.c(1); x.fillRect(-r * 0.36, r * 1.34, r * 0.72, r * 0.5); x.strokeStyle = F.c(1, 0.8); x.lineWidth = 1.3; x.beginPath(); x.moveTo(-r * 0.3, r * 1.2); x.lineTo(-r * 0.25, r * 0.1); x.lineTo(0, r * 0.4); x.lineTo(r * 0.25, r * 0.1); x.lineTo(r * 0.3, r * 1.2); x.stroke(); }; };
/*[/f-ampoule]*/
/*[f-plume mod-curseur mod-dessins]*/
  FORMES.plume = function (F) { return function (x, S) { x.rotate(0.72 + borne(S.vx * 0.0006, -0.5, 0.5)); x.translate(0, -24 * F.k); D.plume(x, 16 * F.k, F.c, 0); }; };
/*[/f-plume]*/
/*[f-papillon mod-curseur mod-dessins]*/
  FORMES.papillon = function (F) { return function (x, S) { var r = 15 * F.k, b = 0.25 + 0.75 * abs(sin(S.t * (6 + min(8, S.v / 120)))); x.translate(4 * sin(S.t * 2.3), 5 * sin(S.t * 3.1)); x.rotate(0.5 + 0.3 * sin(S.t * 1.7)); [1, -1].forEach(function (s) { x.save(); x.scale(s * b, 1); x.fillStyle = F.c(0); trace(x, [0, 0, r * 1.15, -r * 1.05, r * 1.2, -r * 0.1]); x.fill(); x.fillStyle = F.c(1); trace(x, [0, 0, r * 1.05, r * 0.1, r * 0.6, r * 0.9]); x.fill(); x.restore(); }); x.strokeStyle = F.c.ombre(0, -0.6); x.lineWidth = 2.2; x.lineCap = "round"; x.beginPath(); x.moveTo(0, -r * 0.5); x.lineTo(0, r * 0.55); x.stroke(); }; };
  FORMES.papillon.s = 3.4; FORMES.papillon.nat = 1; FORMES.papillon.ox = 26; FORMES.papillon.oy = -24;
/*[/f-papillon]*/
/*[f-roue mod-curseur]*/
  FORMES.roue = function (F) { var a = 0; return function (x, S, dt) { var r = 17 * F.k; a += S.vx * dt / r; x.strokeStyle = F.c(0); x.lineWidth = 3; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.lineWidth = 1; x.beginPath(); for (var i = 0; i < 10; i++) { x.moveTo(0, 0); x.lineTo(cos(a + i * TAU / 10) * r, sin(a + i * TAU / 10) * r); } x.stroke(); x.strokeStyle = F.c(1); x.lineWidth = 3; x.lineCap = "round"; x.beginPath(); x.moveTo(-cos(a) * r * 0.45, -sin(a) * r * 0.45); x.lineTo(cos(a) * r * 0.45, sin(a) * r * 0.45); x.moveTo(0, 0); x.lineTo(S.vx * 0.004, -r * 1.55); x.moveTo(-r * 0.38, -r * 1.6); x.quadraticCurveTo(0, -r * 1.42, r * 0.38, -r * 1.64); x.stroke(); }; };
  FORMES.roue.s = 1.4; FORMES.roue.nat = 1; FORMES.roue.ox = 30; FORMES.roue.oy = 30;
/*[/f-roue]*/
/*[f-ballon mod-curseur mod-dessins]*/
  FORMES.ballon = function (F) {       // un ballon au bout d'un fil, que la souris tire
    var px = null, py, vx = 0, vy = 0; return function (x, S, dt) { var l = 62 * F.k; if (px == null || hyp(px - S.X, py - S.Y) > 900) { px = S.X; py = S.Y - l; } var n = 3, h = dt / n; while (n--) { vx += (sin(S.t * 1.3) * 26 - vx * 1.5) * h; vy += (-430 - vy * 2.1) * h; px += vx * h; py += vy * h; var dx = px - S.X, dy = py - S.Y, d = hyp(dx, dy) || 1; if (d > l) { var q = (d - l) / d; px -= dx * q; py -= dy * q; if (h) { vx -= dx * q / h * 0.5; vy -= dy * q / h * 0.5; } } }
      var bx = px - S.X, by = py - S.Y, r = 15 * F.k * (1 + 0.15 * S.lien); x.strokeStyle = F.c(1, 0.9); x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(bx * 0.3 - by * 0.08, by * 0.5, bx, by + r * 1.2); x.stroke(); x.translate(bx, by); x.rotate(borne(vx * 0.0012, -0.6, 0.6)); x.fillStyle = F.c(0); x.beginPath(); x.ellipse(0, 0, r, r * 1.18, 0, 0, TAU); x.fill(); trace(x, [0, r * 1.1, -r * 0.2, r * 1.42, r * 0.2, r * 1.42]); x.fill(); x.fillStyle = F.c.ombre(0, 0.6, 0.7); x.beginPath(); x.ellipse(-r * 0.35, -r * 0.45, r * 0.16, r * 0.3, 0.5, 0, TAU); x.fill(); };
  };
  FORMES.ballon.nat = 1; FORMES.ballon.vif = 1;
/*[/f-ballon]*/
/*[f-yoyo mod-curseur]*/
  FORMES.yoyo = function (F) { var a = 0, va = 0, r0 = 0; return function (x, S, dt) { va += (-a * 34 - va * 1.3 - S.ax * 0.0011) * dt; a = borne(a + va * dt, -1.3, 1.3); r0 += dt * 9; var l = (30 + 26 * sin(S.t * 2.6)) * F.k, r = 10 * F.k; x.rotate(-a); x.strokeStyle = F.c(1); x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, l); x.stroke(); x.translate(0, l + r); x.rotate(r0); x.fillStyle = F.c(0); x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); x.fillStyle = F.c(1); x.beginPath(); x.arc(0, 0, r * 0.62, 0, PI); x.fill(); }; };
  FORMES.yoyo.nat = 1; FORMES.yoyo.vif = 1;
/*[/f-yoyo]*/
/*[f-gant mod-curseur]*/
  FORMES.gant = function (F) { return function (x, S) { var r = 12 * F.k; x.rotate(-0.3 + 0.12 * sin(S.t * 2) * (1 - S.bas)); x.fillStyle = F.c(0); x.strokeStyle = F.c(1); x.lineWidth = 1.8; x.lineJoin = "round"; x.beginPath(); x.moveTo(-r * 0.28, r * 1.3); x.lineTo(-r * 0.28, r * 0.15); x.quadraticCurveTo(0, -r * 0.18, r * 0.28, r * 0.15); x.lineTo(r * 0.28, r * (1.15 + 0.1 * S.bas)); for (var i = 0; i < 3; i++) { var X = r * (0.28 + i * 0.5), Y = r * (1.15 + i * 0.12); x.bezierCurveTo(X + r * 0.02, Y - r * 0.32, X + r * 0.48, Y - r * 0.32, X + r * 0.5, Y + r * 0.12); } x.quadraticCurveTo(r * 1.86, r * 2.5, r * 1.2, r * 2.9); x.lineTo(r * 0.05, r * 2.9); x.quadraticCurveTo(-r * 0.35, r * 2.5, -r * 0.95, r * 1.75); x.quadraticCurveTo(-r * 1.02, r * 1.25, -r * 0.28, r * 1.75); x.closePath(); x.fill(); x.stroke(); x.fillStyle = F.c(1); x.fillRect(0, r * 2.95, r * 1.25, r * 0.42); }; };
/*[/f-gant]*/

/*[q-ruban mod-curseur mod-fil mod-dessins]*/
  TRAINEES.ruban = function (T) { return fil(T, { vie: 0.95, suit: function (p, dt) { p.y += 16 * dt; p.x += sin(p.l * 0.03 + p.t * 4) * 10 * dt; }, trace: function (x, L) { var w = 17 * T.k, i; for (i = 1; i < L.length; i++) { var a = L[i - 1], b = L[i], dx = b.x - a.x, dy = b.y - a.y, d = hyp(dx, dy) || 1, f = function (p) { return cos(p.l * 0.026 - p.t * 2.4) * w * 0.5 * min(1, p.q * 2.2); }, wa = f(a), wb = f(b), nx = -dy / d, ny = dx / d; x.fillStyle = wa + wb > 0 ? T.c(0) : T.c(1); trace(x, [a.x + nx * wa, a.y + ny * wa, b.x + nx * wb, b.y + ny * wb, b.x - nx * wb, b.y - ny * wb, a.x - nx * wa, a.y - ny * wa]); x.fill(); x.strokeStyle = x.fillStyle; x.lineWidth = 1; x.stroke(); } } }); };
/*[/q-ruban]*/
/*[q-pinceau mod-curseur mod-fil]*/
  TRAINEES.pinceau = function (T) { return fil(T, { vie: 0.9, trace: function (x, L) { x.strokeStyle = T.c(0); large(x, L, function (p) { return max(0, (13 - min(9, hyp(p.vx, p.vy) * 0.006)) * T.k * min(1, p.q * 1.5)); }); } }); };
/*[/q-pinceau]*/
/*[q-encre mod-curseur mod-fil]*/
  TRAINEES.encre = function (T) { return fil(T, { vie: 2.2, suit: function (p, dt) { if (p.r == null) { p.r = 0.5 + R(); p.g = R() < 0.09 ? 12 + R() * 34 : 0; p.c = 0; } if (p.g) p.c += p.g * dt * p.q; }, trace: function (x, L) { x.strokeStyle = x.fillStyle = T.c(0); x.globalAlpha = 0.95; large(x, L, function (p) { return max(0, 9 * T.k * (0.55 + 0.45 * p.r) * min(1, p.q * 3)); }); L.forEach(function (p) { if (p.g) { var r = 2.6 * T.k * min(1, p.q * 3); x.lineWidth = r * 1.3; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x, p.y + p.c); x.stroke(); x.beginPath(); x.arc(p.x, p.y + p.c, r, 0, TAU); x.fill(); } }); } }); };
/*[/q-encre]*/
/*[q-craie mod-curseur mod-grains]*/
  TRAINEES.craie = function (T) { return grains(T, { pas: 1.1, vie: 1.5, large: 5, max: 900, dessin: function (x, p, q) { x.globalAlpha = min(1, (1 - q) * 1.5) * (0.45 + 0.55 * p.s); x.fillStyle = T.c(0); var r = (0.7 + 1.5 * p.s) * T.k; x.fillRect(-r, -r, r * 2, r * 1.4); } }); };
/*[/q-craie]*/
/*[q-neon mod-curseur mod-fil]*/
  TRAINEES.neon = function (T) { return fil(T, { vie: 0.7, trace: function (x, L) { [[13, 0.14], [7, 0.34], [2.4, 1]].forEach(function (k, j) { x.strokeStyle = j === 2 ? T.c.ombre(0, 0.65) : T.c(0, k[1]); large(x, L, function (p) { return k[0] * T.k * min(1, p.q * 1.6); }); }); } }); };
/*[/q-neon]*/
/*[q-arcenciel mod-curseur mod-fil]*/
  TRAINEES.arcenciel = function (T) { return fil(T, { vie: 0.9, trace: function (x, L) { var n = T.c.n, w = 3.6 * T.k, i, j; for (j = 0; j < n; j++) { x.strokeStyle = T.c(j); x.lineWidth = w * 1.1; for (i = 1; i < L.length; i++) { var a = L[i - 1], b = L[i], z = L[max(0, i - 2)], n1 = hyp(a.x - z.x, a.y - z.y) || 1, n2 = hyp(b.x - a.x, b.y - a.y) || 1, e = (j - (n - 1) / 2) * w * min(1, b.q * 2); x.globalAlpha = min(1, b.q * 2); x.beginPath(); x.moveTo(a.x - (a.y - z.y) / n1 * e, a.y + (a.x - z.x) / n1 * e); x.lineTo(b.x - (b.y - a.y) / n2 * e, b.y + (b.x - a.x) / n2 * e); x.stroke(); } } } }); };
/*[/q-arcenciel]*/
/*[q-couture mod-curseur mod-fil]*/
  TRAINEES.couture = function (T) { return fil(T, { vie: 1.8, trace: function (x, L) { var s = 15 * T.k, i; x.strokeStyle = T.c(0); x.lineWidth = 2.6 * T.k; for (i = 1; i < L.length; i++) { var a = L[i - 1], b = L[i]; if (sol(a.l / s) % 2) continue; x.globalAlpha = min(1, b.q * 2.5); x.beginPath(); x.moveTo(a.x, a.y); x.lineTo(b.x, b.y); x.stroke(); } } }); };
/*[/q-couture]*/
/*[q-eclair mod-curseur mod-fil]*/
  TRAINEES.eclair = function (T) { return fil(T, { vie: 0.32, trace: function (x, L) { for (var k = 0; k < 2; k++) { x.strokeStyle = k ? T.c.ombre(0, 0.7) : T.c(0, 0.4); x.lineWidth = (k ? 1.8 : 6) * T.k; x.beginPath(); L.forEach(function (p, i) { var e = i && i < L.length - 1 ? 9 * T.k : 0; x.lineTo(p.x + Z() * e, p.y + Z() * e); if (k && R() < 0.05) { x.lineTo(p.x + Z() * 34 * T.k, p.y + Z() * 34 * T.k); x.moveTo(p.x, p.y); } }); x.stroke(); } } }); };
/*[/q-eclair]*/
/*[q-serpentin mod-curseur mod-fil]*/
  TRAINEES.serpentin = function (T) { return fil(T, { vie: 1.5, suit: function (p, dt) { p.y += 30 * dt * (1.2 - p.q); }, trace: function (x, L) { x.lineWidth = 3.4 * T.k; for (var i = 1; i < L.length; i++) { var a = L[i - 1], b = L[i], f = function (p) { var w = 13 * T.k * min(1, p.q * 2); return [p.x + cos(p.l * 0.13) * w, p.y + sin(p.l * 0.13) * w * 0.7]; }, A = f(a), B = f(b); x.strokeStyle = sin(b.l * 0.13) > 0 ? T.c(0) : T.c.ombre(0, -0.35); x.globalAlpha = min(1, b.q * 2); x.beginPath(); x.moveTo(A[0], A[1]); x.lineTo(B[0], B[1]); x.stroke(); } } }); };
/*[/q-serpentin]*/
/*[q-toile mod-curseur mod-grains]*/
  TRAINEES.toile = function (T) { var G = grains(T, { pas: 26, vie: 1.6, v: 18, large: 16, max: 60, dessin: function (x, p, q) { x.fillStyle = T.c(1, 1 - q); x.beginPath(); x.arc(0, 0, 2.3 * p.k, 0, TAU); x.fill(); } }), d = G.dessine; G.dessine = function (x, dt) { var L = G.l, i, j; x.lineWidth = 1.5; for (i = 0; i < L.length; i++) for (j = i + 1; j < L.length; j++) { var l = hyp(L[i].x - L[j].x, L[i].y - L[j].y), m = 95 * T.k; if (l < m) { x.strokeStyle = T.c(0, min(1, 1.6 * (1 - l / m)) * (1 - max(L[i].t / L[i].vie, L[j].t / L[j].vie))); x.beginPath(); x.moveTo(L[i].x, L[i].y); x.lineTo(L[j].x, L[j].y); x.stroke(); } } return d(x, dt); }; return G; };
/*[/q-toile]*/
/*[q-etincelles mod-curseur mod-grains]*/
  TRAINEES.etincelles = function (T) { return grains(T, { pas: 5, vie: 0.8, v: 190, g: 420, frein: 1.6, dessin: function (x, p, q) { x.globalAlpha = min(1, (1 - q) * 1.8); x.strokeStyle = T.c(p.i); x.lineWidth = 2.6 * p.k; x.lineCap = "round"; x.beginPath(); x.moveTo(0, 0); x.lineTo(-p.vx * 0.075, -p.vy * 0.075); x.stroke(); } }); };
/*[/q-etincelles]*/
/*[q-etoiles mod-curseur mod-grains mod-dessins]*/
  TRAINEES.etoiles = function (T) { return grains(T, { pas: 17, vie: 1.1, v: 26, g: 40, large: 9, tour: 2, dessin: function (x, p, q) { x.rotate(p.a); x.globalAlpha = sin(min(1, q * 1.1) * PI); x.fillStyle = T.c(p.i); D.eclat(x, 11 * p.k * (1 - q * 0.4)); x.fill(); } }); };
/*[/q-etoiles]*/
/*[q-confettis mod-curseur mod-grains]*/
  TRAINEES.confettis = function (T) { return grains(T, { pas: 13, vie: 1.6, v: 110, g: 320, frein: 1.8, tour: 6, elan: 0.12, dessin: function (x, p, q) { x.rotate(p.a); x.scale(1, cos(p.t * 9 + p.s * 9)); x.globalAlpha = min(1, (1 - q) * 3); x.fillStyle = T.c(p.i); x.fillRect(-4.4 * p.k, -2.8 * p.k, 8.8 * p.k, 5.6 * p.k); } }); };
/*[/q-confettis]*/
/*[q-bulles mod-curseur mod-grains]*/
  TRAINEES.bulles = function (T) { return grains(T, { pas: 21, vie: 1.9, v: 22, g: -60, frein: 0.6, large: 7, suit: function (p, dt) { p.x += sin(p.t * 5 + p.s * 9) * 18 * dt; }, dessin: function (x, p, q) { var r = (4 + 8 * p.s) * T.k * min(1, q * 6); x.globalAlpha = q > 0.94 ? 0.3 : 0.9; if (q > 0.94) r *= 1.35; x.strokeStyle = T.c(p.i); x.lineWidth = 1.5; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.fillStyle = T.c.ombre(p.i, 0.6, 0.8); x.beginPath(); x.arc(-r * 0.35, -r * 0.35, r * 0.18, 0, TAU); x.fill(); } }); };
/*[/q-bulles]*/
/*[q-paillettes mod-curseur mod-grains]*/
  TRAINEES.paillettes = function (T) { return grains(T, { pas: 3.4, vie: 1.4, v: 46, g: 90, frein: 1, large: 9, max: 520, dessin: function (x, p, q) { x.globalAlpha = min(1, (1 - q) * 1.6) * (0.25 + 0.75 * abs(sin(p.t * 11 + p.s * 20))); x.fillStyle = T.c(p.i); var r = 4.2 * p.k; x.rotate(p.a); x.fillRect(-r / 2, -r / 2, r, r); } }); };
/*[/q-paillettes]*/
/*[q-flocons mod-curseur mod-grains mod-dessins]*/
  TRAINEES.flocons = function (T) { return grains(T, { pas: 24, vie: 2, v: 24, g: 46, frein: 0.8, tour: 1.5, large: 9, suit: function (p, dt) { p.x += sin(p.t * 3 + p.s * 9) * 22 * dt; }, dessin: function (x, p, q) { x.rotate(p.a); x.globalAlpha = min(1, (1 - q) * 2); x.strokeStyle = T.c(p.i); x.lineWidth = 1.3; D.flocon(x, 8 * p.k); } }); };
/*[/q-flocons]*/
/*[q-plumes mod-curseur mod-grains mod-dessins]*/
  TRAINEES.plumes = function (T) { return grains(T, { pas: 44, vie: 2.4, v: 24, g: 44, frein: 1.1, large: 8, max: 60, suit: function (p, dt) { p.x += cos(p.t * 2.6 + p.s * 9) * 46 * dt; p.a = sin(p.t * 2.6 + p.s * 9) * 0.9 + 1.2; }, dessin: function (x, p, q) { x.rotate(p.a); x.globalAlpha = min(1, (1 - q) * 2); D.plume(x, 11 * p.k, T.c, p.i); } }); };
/*[/q-plumes]*/
/*[q-papiers mod-curseur mod-grains mod-dessins]*/
  TRAINEES.papiers = function (T) { return grains(T, { pas: 27, vie: 1.8, v: 50, g: 110, frein: 1, tour: 4, large: 8, max: 120, dessin: function (x, p, q) { x.rotate(p.a); x.scale(0.35 + 0.65 * abs(cos(p.t * 4 + p.s * 9)), 1); x.globalAlpha = min(1, (1 - q) * 3); D.pan(x, 8.5 * p.k, 0, T.c, p.i); } }); };
/*[/q-papiers]*/
/*[q-petales mod-curseur mod-grains]*/
  TRAINEES.petales = function (T) { return grains(T, { pas: 26, vie: 2.1, v: 26, g: 60, frein: 0.9, tour: 2.5, large: 8, suit: function (p, dt) { p.x += sin(p.t * 3.1 + p.s * 9) * 34 * dt; }, dessin: function (x, p, q) { x.rotate(p.a); x.scale(0.5 + 0.5 * abs(cos(p.t * 3 + p.s * 7)), 1); x.globalAlpha = min(1, (1 - q) * 2.4); x.fillStyle = T.c(p.i); x.beginPath(); var r = 8 * p.k; x.moveTo(0, r); x.bezierCurveTo(-r * 1.1, r * 0.1, -r * 0.6, -r, 0, -r * 0.7); x.bezierCurveTo(r * 0.6, -r, r * 1.1, r * 0.1, 0, r); x.fill(); } }); };
/*[/q-petales]*/
/*[q-notes mod-curseur mod-grains mod-dessins]*/
  TRAINEES.notes = function (T) { return grains(T, { pas: 38, vie: 1.7, v: 18, g: -46, frein: 0.4, large: 8, max: 70, suit: function (p, dt) { p.x += sin(p.t * 4 + p.s * 9) * 24 * dt; }, dessin: function (x, p, q) { x.rotate(sin(p.t * 4 + p.s * 9) * 0.3); x.globalAlpha = min(1, (1 - q) * 2); x.fillStyle = x.strokeStyle = T.c(p.i); D.note(x, 9 * p.k, p.s > 0.45); } }); };
/*[/q-notes]*/
/*[q-coeurs mod-curseur mod-grains mod-dessins]*/
  TRAINEES.coeurs = function (T) { return grains(T, { pas: 29, vie: 1.4, v: 20, g: -50, large: 8, max: 80, suit: function (p, dt) { p.x += sin(p.t * 4 + p.s * 9) * 20 * dt; }, dessin: function (x, p, q) { x.rotate(sin(p.t * 3 + p.s * 9) * 0.3); x.globalAlpha = min(1, (1 - q) * 2); x.fillStyle = T.c(p.i); D.coeur(x, 7.5 * p.k * min(1, q * 7)); x.fill(); } }); };
/*[/q-coeurs]*/
/*[q-lettres mod-curseur mod-grains]*/
  TRAINEES.lettres = function (T) { var k = 0, m = (T.mot || "ORIGAMI").replace(/\s+/g, ""); return grains(T, { pas: 30, vie: 1.5, v: 16, g: 90, frein: 0.6, large: 5, tour: 1.4, max: 90, fait: function (p) { p.l = m[k++ % m.length]; p.a = Z() * 0.5; }, dessin: function (x, p, q) { x.rotate(p.a); x.globalAlpha = min(1, (1 - q) * 2); x.fillStyle = T.c(p.i); x.font = "700 " + (21 * T.k).toFixed(0) + "px " + T.police; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(p.l, 0, 0); } }); };
/*[/q-lettres]*/
/*[q-fumee mod-curseur mod-grains]*/
  TRAINEES.fumee = function (T) { return grains(T, { pas: 11, vie: 1.5, v: 16, g: -44, frein: 0.5, large: 5, max: 170, dessin: function (x, p, q) { var r = (7 + 26 * q) * p.k, g = x.createRadialGradient(0, 0, 0, 0, 0, r), a = 0.32 * (1 - q); g.addColorStop(0, T.c(p.i, a)); g.addColorStop(1, T.c(p.i, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); } }); };
/*[/q-fumee]*/
/*[q-feu mod-curseur mod-grains]*/
  TRAINEES.feu = function (T) { return grains(T, { pas: 5, vie: 0.62, v: 30, g: -260, frein: 1, large: 5, max: 300, seul: 26, dessin: function (x, p, q) { var r = 10 * p.k * (1 - q) + 1; x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.5 * (1 - q); x.fillStyle = T.c(min(T.c.n - 1, sol(q * T.c.n))); x.beginPath(); x.moveTo(0, -r * 1.8); x.quadraticCurveTo(r, 0, 0, r); x.quadraticCurveTo(-r, 0, 0, -r * 1.8); x.fill(); } }); };
/*[/q-feu]*/
/*[q-taches mod-curseur mod-grains]*/
  TRAINEES.taches = function (T) { return grains(T, { pas: 32, vie: 1.9, large: 9, max: 90, fait: function (p) { p.b = []; for (var i = 0; i < 9; i++) p.b.push(0.65 + R() * 0.6); }, dessin: function (x, p, q) { var r = 9 * p.k * min(1, q * 14) * (q > 0.7 ? 1 - (q - 0.7) / 0.3 : 1), i, n = p.b.length; x.rotate(p.a); x.fillStyle = T.c(p.i); x.beginPath(); for (i = 0; i <= n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU, u = p.b[i % n] * r, v = p.b[(i + 1) % n] * r, X = cos(a) * u, Y = sin(a) * u, X2 = cos(b) * v, Y2 = sin(b) * v; if (!i) x.moveTo((X + X2) / 2, (Y + Y2) / 2); else x.quadraticCurveTo(X, Y, (X + X2) / 2, (Y + Y2) / 2); } x.fill(); } }); };
/*[/q-taches]*/
/*[q-pas mod-curseur mod-grains]*/
  TRAINEES.pas = function (T) { var g = 1; return grains(T, { pas: 30, vie: 2, large: 0, max: 60, fait: function (p) { g = -g; p.g = g; p.a = T.m.a; }, dessin: function (x, p, q) { x.rotate(p.a); x.translate(0, p.g * 8 * T.k); x.globalAlpha = min(1, (1 - q) * 2); x.fillStyle = T.c(0); x.beginPath(); x.ellipse(3 * T.k, 0, 6.4 * T.k, 3.5 * T.k, 0, 0, TAU); x.fill(); x.beginPath(); x.ellipse(-6.6 * T.k, 0, 2.9 * T.k, 2.8 * T.k, 0, 0, TAU); x.fill(); } }); };
/*[/q-pas]*/
/*[q-echos mod-curseur mod-grains mod-dessins]*/
  TRAINEES.echos = function (T) { return grains(T, { pas: 21, vie: 0.6, large: 0, max: 40, fait: function (p) { p.k = T.k; p.i = T.e = ((T.e || 0) + 1) % T.c.n; }, dessin: function (x, p, q) { x.globalAlpha = 0.85 * (1 - q); x.fillStyle = T.c(p.i); D.fleche(x, 12 * T.k); x.fill(); } }); };
/*[/q-echos]*/
/*[q-chenille mod-curseur]*/
  TRAINEES.chenille = function (T) { var L = [], n = Math.round(borne(13 * T.n, 3, 40)); return { bouge: function () {}, dessine: function (x, dt, m) { var i, vif = false; if (!L.length || m.saute) { for (i = 0; i < n; i++) L[i] = { x: m.x, y: m.y }; } var k = 1 - Math.exp(-dt * 30 / T.d); for (i = 0; i < n; i++) { var c = i ? L[i - 1] : m, dx = c.x - L[i].x, dy = c.y - L[i].y; L[i].x += dx * k; L[i].y += dy * k; if (abs(dx) + abs(dy) > 0.3) vif = true; } for (i = n - 1; i >= 0; i--) { x.fillStyle = T.c(i); x.beginPath(); x.arc(L[i].x, L[i].y, 9 * T.k * (1 - i / n * 0.8), 0, TAU); x.fill(); } return vif || m.la; } }; };
  TRAINEES.chenille.suit = 1;
/*[/q-chenille]*/
/*[q-motsuit mod-curseur]*/
  TRAINEES.motsuit = function (T) { var L = [], m0 = T.mot || "Origami"; return { bouge: function () {}, dessine: function (x, dt, m) { var i, n = m0.length, vif = false, p = 19 * T.k; if (!L.length || m.saute) for (i = 0; i < n; i++) L[i] = { x: m.x + 22 + i * p * 0.66, y: m.y + 12 }; x.font = "700 " + p.toFixed(0) + "px " + T.police; x.textBaseline = "middle"; for (i = 0; i < n; i++) { var c = i ? L[i - 1] : { x: m.x + 20, y: m.y + 14 }, e = i ? x.measureText(m0[i - 1]).width + 1 : 0, k = 1 - Math.exp(-dt * (26 - i * 0.5) / T.d), X = c.x + e, Y = c.y, dx = X - L[i].x, dy = Y - L[i].y; L[i].x += dx * k; L[i].y += dy * k; if (abs(dx) + abs(dy) > 0.3) vif = true; x.save(); x.translate(L[i].x, L[i].y); x.rotate(borne(dy * 0.012, -0.5, 0.5)); x.fillStyle = T.c(i); x.fillText(m0[i], 0, 0); x.restore(); } return vif || m.la; } }; };
  TRAINEES.motsuit.suit = 1;
/*[/q-motsuit]*/
/*[q-volee mod-curseur mod-dessins]*/
  TRAINEES.volee = function (T) { var L = [], n = Math.round(borne(6 * T.n, 1, 24)), t = 0; return { bouge: function () {}, dessine: function (x, dt, m) { t += dt; var i; if (!L.length || m.saute) for (i = 0; i < n; i++) L[i] = { x: m.x + Z() * 90, y: m.y + Z() * 90, vx: 0, vy: 0, s: R(), g: 1 }; for (i = 0; i < n; i++) { var p = L[i], a = i / n * TAU + t * 0.5, X = m.x + cos(a) * (46 + 22 * p.s) * T.k, Y = m.y + sin(a) * (34 + 16 * p.s) * T.k - 10, q = 16 / T.d; p.vx += ((X - p.x) * q - p.vx * 4.4) * dt; p.vy += ((Y - p.y) * q - p.vy * 4.4) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.g += ((p.vx < 0 ? -1 : 1) - p.g) * min(1, dt * 7); x.save(); x.translate(p.x, p.y); x.scale(p.g, 1); x.rotate(borne(p.vy / (abs(p.vx) + 90), -0.7, 0.7)); D.grue(x, (8 + 6 * p.s) * T.k, sin(t * (8 + 4 * p.s) + i * 2), T.c, i); x.restore(); } return true; } }; };
  TRAINEES.volee.suit = 1;
/*[/q-volee]*/
/*[q-corde mod-curseur]*/
  TRAINEES.corde = function (T) {      // une corde accrochée à la souris, qui pend et se balance
    var L = [], n = Math.round(borne(15 * T.n, 5, 40)), l = 9 * T.k; return { bouge: function () {}, dessine: function (x, dt, m) { var i, k, q = min(dt, 0.033), vif = 0; if (!L.length || m.saute) for (i = 0; i < n; i++) L[i] = { x: m.x, y: m.y + i * l, a: m.x, b: m.y + i * l }; for (i = 1; i < n; i++) { var p = L[i], vx = (p.x - p.a) * 0.985, vy = (p.y - p.b) * 0.985; p.a = p.x; p.b = p.y; p.x += vx; p.y += vy + 1500 * q * q; vif = max(vif, abs(vx) + abs(vy)); } for (k = 0; k < 9; k++) { L[0].x = m.x; L[0].y = m.y; for (i = 1; i < n; i++) { var u = L[i - 1], v = L[i], dx = v.x - u.x, dy = v.y - u.y, d = hyp(dx, dy) || 1, e = (d - l) / d * (i === 1 ? 1 : 0.5); v.x -= dx * e; v.y -= dy * e; if (i > 1) { u.x += dx * e; u.y += dy * e; } } } x.save(); x.lineCap = x.lineJoin = "round"; x.strokeStyle = T.c(0); x.lineWidth = 4.2 * T.k; x.beginPath(); x.moveTo(L[0].x, L[0].y); for (i = 1; i < n - 1; i++) x.quadraticCurveTo(L[i].x, L[i].y, (L[i].x + L[i + 1].x) / 2, (L[i].y + L[i + 1].y) / 2); x.stroke(); x.strokeStyle = T.c(1); x.lineWidth = 1.4 * T.k; x.setLineDash([4, 5]); x.stroke(); x.setLineDash([]); x.fillStyle = T.c(1); x.beginPath(); x.arc(L[n - 1].x, L[n - 1].y, 5.5 * T.k, 0, TAU); x.fill(); x.restore(); return m.la && vif > 0.05 || vif > 0.3; } };
  };
  TRAINEES.corde.suit = 1;
/*[/q-corde]*/

/*[k-onde mod-curseur]*/
  CLICS.onde = function (K, X, Y) { var t = 0, v = 0.75 * K.d; return { dessine: function (x, dt) { t += dt; var q = t / v; if (q >= 1) return false; var e = 1 - Math.pow(1 - q, 3); x.strokeStyle = K.c(0, 1 - q); x.lineWidth = 7 * (1 - q) * K.k + 0.5; x.beginPath(); x.arc(X, Y, 62 * e * K.k, 0, TAU); x.stroke(); return true; } }; };
/*[/k-onde]*/
/*[k-anneaux mod-curseur]*/
  CLICS.anneaux = function (K, X, Y) { var t = 0, n = Math.round(3 * K.n) || 1; return { dessine: function (x, dt) { t += dt; var vif = false; for (var i = 0; i < n; i++) { var q = (t - i * 0.13 * K.d) / (0.9 * K.d); if (q < 1) vif = true; if (q <= 0 || q >= 1) continue; x.strokeStyle = K.c(i, 1 - q); x.lineWidth = 2.6; x.beginPath(); x.arc(X, Y, (1 - (1 - q) * (1 - q)) * 78 * K.k, 0, TAU); x.stroke(); } return vif; } }; };
/*[/k-anneaux]*/
/*[k-rayons mod-curseur]*/
  CLICS.rayons = function (K, X, Y) { var t = 0, n = Math.round(10 * K.n), a0 = R() * TAU; return { dessine: function (x, dt) { t += dt; var q = t / (0.55 * K.d); if (q >= 1) return false; var e = 1 - Math.pow(1 - q, 3), i; x.lineCap = "round"; x.lineWidth = 3.4 * (1 - q) * K.k + 0.6; for (i = 0; i < n; i++) { var a = a0 + i / n * TAU, l = (i % 2 ? 0.72 : 1) * 54 * K.k; x.strokeStyle = K.c(i); x.beginPath(); x.moveTo(X + cos(a) * l * e * e, Y + sin(a) * l * e * e); x.lineTo(X + cos(a) * (10 * K.k + l * e), Y + sin(a) * (10 * K.k + l * e)); x.stroke(); } return true; } }; };
/*[/k-rayons]*/
/*[k-confettis mod-curseur mod-gerbe]*/
  CLICS.confettis = function (K, X, Y) { return gerbe(K, X, Y, { n: 30, v: 420, haut: 130, g: 760, frein: 2.2, vie: 1.5, tour: 9, dessin: function (x, p, q) { x.rotate(p.a); x.scale(1, cos(p.t * 11 + p.s * 9)); x.globalAlpha = min(1, (1 - q) * 3); x.fillStyle = K.c(p.i); x.fillRect(-4.6 * p.k, -3 * p.k, 9.2 * p.k, 6 * p.k); } }); };
/*[/k-confettis]*/
/*[k-etoiles mod-curseur mod-gerbe mod-dessins]*/
  CLICS.etoiles = function (K, X, Y) { return gerbe(K, X, Y, { n: 11, v: 260, frein: 2.6, g: 90, vie: 0.95, tour: 5, rond: 1, dessin: function (x, p, q) { x.rotate(p.a + p.t * 3); x.globalAlpha = min(1, (1 - q) * 2); x.fillStyle = K.c(p.i); D.etoile(x, 9 * p.k * (1 - q * 0.6), 5, 0.45); x.fill(); } }); };
/*[/k-etoiles]*/
/*[k-papiers mod-curseur mod-gerbe mod-dessins]*/
  CLICS.papiers = function (K, X, Y) { return gerbe(K, X, Y, { n: 15, v: 330, haut: 60, frein: 2.1, g: 430, vie: 1.3, tour: 7, dessin: function (x, p, q) { x.rotate(p.a); x.scale(0.3 + 0.7 * abs(cos(p.t * 6 + p.s * 9)), 1); x.globalAlpha = min(1, (1 - q) * 3); D.pan(x, 10 * p.k, 0, K.c, p.i); } }); };
/*[/k-papiers]*/
/*[k-bulles mod-curseur mod-gerbe]*/
  CLICS.bulles = function (K, X, Y) { return gerbe(K, X, Y, { n: 13, v: 130, frein: 1.6, g: -130, vie: 1.3, dessin: function (x, p, q) { var r = (4 + 9 * p.s) * K.k * (q > 0.9 ? 1.3 : min(1, q * 8)); x.globalAlpha = q > 0.9 ? 0.35 : 0.95; x.strokeStyle = K.c(p.i); x.lineWidth = 1.7; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); x.fillStyle = K.c.ombre(p.i, 0.6); x.beginPath(); x.arc(-r * 0.35, -r * 0.35, r * 0.18, 0, TAU); x.fill(); } }); };
/*[/k-bulles]*/
/*[k-encre mod-curseur]*/
  CLICS.encre = function (K, X, Y) { var t = 0, n = 26, B = [], G = [], i; for (i = 0; i < n; i++) B.push(R() < 0.26 ? 1.25 + R() * 0.75 : 0.6 + R() * 0.3); for (i = 0; i < 9 * K.n; i++) G.push([R() * TAU, 1.3 + R() * 1.3, 0.06 + R() * 0.14]); var a0 = R() * TAU; return { dessine: function (x, dt) { t += dt; var q = t / (1.5 * K.d); if (q >= 1) return false; var e = 1 - Math.pow(1 - min(1, q * 7), 3), r = 30 * K.k * e; x.save(); x.translate(X, Y); x.rotate(a0); x.globalAlpha = q > 0.6 ? (1 - q) / 0.4 : 1; x.fillStyle = K.c(0); x.beginPath(); for (i = 0; i <= n; i++) { var a = i / n * TAU, b = (i + 1) / n * TAU, u = B[i % n] * r, v = B[(i + 1) % n] * r, A = [cos(a) * u, sin(a) * u], C = [(A[0] + cos(b) * v) / 2, (A[1] + sin(b) * v) / 2]; if (!i) x.moveTo(C[0], C[1]); else x.quadraticCurveTo(A[0], A[1], C[0], C[1]); } x.fill(); G.forEach(function (g) { x.beginPath(); x.arc(cos(g[0]) * g[1] * r, sin(g[0]) * g[1] * r, g[2] * r, 0, TAU); x.fill(); }); x.restore(); return true; } }; };
/*[/k-encre]*/
/*[k-coeurs mod-curseur mod-gerbe mod-dessins]*/
  CLICS.coeurs = function (K, X, Y) { return gerbe(K, X, Y, { n: 9, v: 150, haut: 60, frein: 1.8, g: -40, vie: 1.2, dessin: function (x, p, q) { x.rotate(sin(p.t * 5 + p.s * 9) * 0.3); x.globalAlpha = min(1, (1 - q) * 2); x.fillStyle = K.c(p.i); D.coeur(x, 9 * p.k * min(1, q * 9)); x.fill(); } }); };
/*[/k-coeurs]*/
/*[k-boum mod-curseur]*/
  CLICS.boum = function (K, X, Y) { var t = 0, a = Z() * 0.25, L = [], n = 13, i; for (i = 0; i < n * 2; i++) L.push(i % 2 ? 0.66 + R() * 0.08 : 0.94 + R() * 0.3); return { dessine: function (x, dt) { t += dt; var q = t / (0.95 * K.d); if (q >= 1) return false; var e = q < 0.16 ? 1.18 * doux(q / 0.16) : q < 0.26 ? mele(1.18, 1, (q - 0.16) / 0.1) : 1, m = K.mot || "Boum !", p = 24 * K.k; x.save(); x.translate(X, Y); x.rotate(a); x.globalAlpha = q > 0.75 ? (1 - q) / 0.25 : 1; x.font = "800 " + p.toFixed(0) + "px " + K.police; var w = x.measureText(m).width * 0.5 + p * 1.15, h = max(p * 1.7, w * 0.62); x.scale(e, e); x.fillStyle = K.c(0); x.strokeStyle = K.c(1); x.lineWidth = 3; x.lineJoin = "round"; x.beginPath(); for (i = 0; i < n * 2; i++) { var b = i / n * PI; x.lineTo(cos(b) * w * L[i], sin(b) * h * L[i]); } x.closePath(); x.fill(); x.stroke(); x.fillStyle = K.c(1); x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(m, 0, 1); x.restore(); return true; } }; };
/*[/k-boum]*/
/*[k-fleur mod-curseur]*/
  CLICS.fleur = function (K, X, Y) { var t = 0, n = Math.round(borne(7 * K.n, 3, 24)), a0 = R() * TAU; return { dessine: function (x, dt) { t += dt; var q = t / (1.3 * K.d); if (q >= 1) return false; var e = doux(q * 3), f = q > 0.65 ? (1 - q) / 0.35 : 1, r = 25 * K.k; x.save(); x.translate(X, Y); x.rotate(a0 + q * 0.7); x.globalAlpha = f; for (var i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU); x.fillStyle = K.c(i % 2 ? 1 : 0); x.beginPath(); x.ellipse(0, -r * e * 1.05, r * 0.42 * e, r * 0.95 * e, 0, 0, TAU); x.fill(); x.restore(); } x.fillStyle = K.c(2); x.beginPath(); x.arc(0, 0, r * 0.42 * e, 0, TAU); x.fill(); x.restore(); return true; } }; };
/*[/k-fleur]*/
/*[k-verre mod-curseur mod-gerbe mod-dessins]*/
  CLICS.verre = function (K, X, Y) { return gerbe(K, X, Y, { n: 18, v: 360, frein: 2, g: 620, vie: 1, tour: 8, fait: function (p) { var r = 13 * p.k; p.p = [Z() * r * 0.5, -r * (0.4 + R() * 0.6), r * (0.4 + R() * 0.6), r * (0.2 + R() * 0.5), -r * (0.3 + R() * 0.6), r * (0.2 + R() * 0.6)]; }, dessin: function (x, p, q) { x.rotate(p.a); x.globalAlpha = (1 - q) * 0.95; x.fillStyle = K.c(p.i, 0.62); x.strokeStyle = K.c.ombre(p.i, 0.6); x.lineWidth = 1; trace(x, p.p); x.fill(); x.stroke(); } }); };
/*[/k-verre]*/
/*[k-artifice mod-curseur mod-gerbe]*/
  CLICS.artifice = function (K, X, Y) { return gerbe(K, X, Y, { n: 34, v: 400, frein: 2.4, g: 190, vie: 1.2, rond: 1, fait: function (p) { var k = 0.55 + R() * 0.5; p.vx *= k; p.vy *= k; }, dessin: function (x, p, q) { x.globalCompositeOperation = "lighter"; x.globalAlpha = (1 - q) * (0.7 + 0.3 * sin(p.t * 40 + p.s * 9)); x.strokeStyle = K.c(p.i); x.lineWidth = 2.4 * (1 - q) + 0.4; x.lineCap = "round"; x.beginPath(); x.moveTo(0, 0); x.lineTo(-p.vx * 0.07, -p.vy * 0.07); x.stroke(); } }); };
/*[/k-artifice]*/
/*[k-plop mod-curseur]*/
  CLICS.plop = function (K, X, Y) { var t = 0, n = Math.round(9 * K.n) || 1, a0 = R() * TAU; return { dessine: function (x, dt) { t += dt; var q = t / (0.6 * K.d); if (q >= 1) return false; var e = 1 - Math.pow(1 - q, 3), i; if (q < 0.5) { x.strokeStyle = K.c(0); x.lineWidth = 12 * (1 - q * 2) * K.k; x.beginPath(); x.arc(X, Y, 20 * e * K.k, 0, TAU); x.stroke(); } for (i = 0; i < n; i++) { var a = a0 + i / n * TAU; x.fillStyle = K.c(i); x.beginPath(); x.arc(X + cos(a) * 46 * e * K.k, Y + sin(a) * 46 * e * K.k, 5.4 * (1 - q) * K.k, 0, TAU); x.fill(); } return true; } }; };
/*[/k-plop]*/
/*[k-glitch mod-curseur]*/
  CLICS.glitch = function (K, X, Y) { var t = 0, n = -1, L = []; return { dessine: function (x, dt) { t += dt; var q = t / (0.45 * K.d), k = sol(t * 22), i; if (q >= 1) return false; if (k !== n) { n = k; L = []; for (i = 0; i < 12 * K.n; i++) L.push([Z() * 90 * K.k, Z() * 46 * K.k, (14 + R() * 90) * K.k, (1.5 + R() * 9) * K.k, sol(R() * K.c.n)]); } x.save(); x.globalCompositeOperation = "screen"; L.forEach(function (r) { x.fillStyle = K.c(r[4], 0.9); x.fillRect(X + r[0] - r[2] / 2, Y + r[1], r[2], r[3]); }); x.restore(); return true; } }; };
/*[/k-glitch]*/
/*[k-plumes mod-curseur mod-gerbe mod-dessins]*/
  CLICS.plumes = function (K, X, Y) { return gerbe(K, X, Y, { n: 9, v: 210, haut: 70, frein: 2.4, g: 120, vie: 1.9, dessin: function (x, p, q) { p.x += cos(p.t * 3 + p.s * 9) * 0.8; x.rotate(sin(p.t * 3 + p.s * 9) * 0.9 + 1.2); x.globalAlpha = min(1, (1 - q) * 2); D.plume(x, 12 * p.k, K.c, p.i); } }); };
/*[/k-plumes]*/

/*[mod-curseur]*/
  /* zones : les objets au-dessus desquels ce curseur paraît (rien : toute la page). Son calque n'existe qu'une fois la souris là. */
  function Curseur(P, d, zones) {
    var doc = P.doc, win = P.win, f = d.f && FORMES[d.f.t], q = d.q && TRAINEES[d.q.t], k = d.k && CLICS[d.k.t], calque = null, A, B, xa, xb, police, F, T, K, dessin, trainee, eclats = [];
    var s = f ? (f.s || 0) * pc(d.f.s) + (!f.s && d.f.s > 100 ? (d.f.s - 100) / 200 : 0) : 0, nat = f ? d.f.nat == null ? f.nat : d.f.nat : 1, li = d.f ? d.f.li || "grandit" : "", cote = 0, qa = 1, qb = 1;
    var S = { v: 0, a: -2.3, vx: 0, ax: 0, lien: 0, bas: 0, t: 0, dx: 0, dy: 0, X: 0, Y: 0 }, M = { x: 0, y: 0, vx: 0, vy: 0, v: 0, a: 0, la: false, saute: true, px0: 0, py0: 0 }, X = null, Y = null, op = 0, w = 0, h = 0, sale = false, peint = false, avx = 0, mot = 0;
    var I = { e: zones ? zones[0] : doc.documentElement, zones: zones, c: 1, vu: true, joue: false, marche: false, nat: nat };
    var regle = function (r) { return { n: pc(r.n), k: pc(r.k), d: max(0.1, pc(r.d)), c: teintes(calque, r.cs), mot: r.x || "", police: police, m: M }; };
    var efface = function (x, c) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); };
    var ouvre = function () {
      calque = doc.createElement("mep-cur"); A = doc.createElement("canvas"); B = doc.createElement("canvas"); xa = A.getContext("2d"); xb = B.getContext("2d"); calque.setAttribute("aria-hidden", "true"); if (q || k) calque.appendChild(A); if (f) calque.appendChild(B); (P.boite || doc.documentElement).appendChild(calque);
      police = win.getComputedStyle(P.boite || zones && zones[0] || doc.body).fontFamily || "sans-serif"; if (f) { F = regle(d.f); dessin = f(F); var mel = d.f.mel || f.mel; if (mel) calque.style.setProperty("mix-blend-mode", mel, "important"); } if (q) { T = regle(d.q); trainee = q(T); } if (k) K = regle(d.k); I.taille();
    };
    var ferme = function () { if (calque) calque.remove(); calque = null; X = null; op = 0; eclats = []; I.marche = false; };
    I.taille = function () {
      if (!calque) return; w = P.large(); h = P.haut(); var z = min(win.devicePixelRatio || 1, 2) * (P.boite ? P.z * 2 : 1); qb = z; qa = min(z, Math.sqrt(8e6 / (w * h || 1)));
      if (q || k) { A.width = max(1, Math.round(w * qa)); A.height = max(1, Math.round(h * qa)); A.style.width = w + "px"; A.style.height = h + "px"; } if (f) { cote = Math.ceil(260 * max(1, F.k)); B.width = B.height = max(1, Math.round(cote * qb)); B.style.width = B.style.height = cote + "px"; }
    };
    I.repos = I.fin = ferme;
    I.clic = function (x, y) { if (!k || P.cur !== I) return; if (!calque) ouvre(); eclats.push(k(K, x, y)); if (eclats.length > 8) eclats.shift(); P.reveille(); };
    /* Le tour de la forme : un rond de rayon r ou, avec « Il entoure le lien », le contour du lien. */
    S.cadre = function (r, peint) {
      var o = S.R, e = S.entoure || 0; xb.beginPath(); if (e < 0.01 || !o) { xb.arc(0, 0, r, 0, TAU); peint(); return; }
      var W = mele(r, o[2] / 2 + 7, e), H = mele(r, o[3] / 2 + 5, e), c = min(W, H, mele(r, 12, e)), cx = mele(0, o[0] - S.X, e), cy = mele(0, o[1] - S.Y, e); xb.moveTo(cx - W + c, cy - H); xb.arcTo(cx + W, cy - H, cx + W, cy + H, c); xb.arcTo(cx + W, cy + H, cx - W, cy + H, c); xb.arcTo(cx - W, cy + H, cx - W, cy - H, c); xb.arcTo(cx - W, cy - H, cx + W, cy - H, c); xb.closePath(); peint();
    };
    I.avance = function (dt, m) {
      var la = m.la && !m.cache && P.cur === I; if (!calque) { if (!la) return false; ouvre(); }
      var vif = false, neuf = X == null; if (neuf) { if (la) { X = m.x; Y = m.y; M.px0 = m.x; M.py0 = m.y; } else if (!eclats.length && !sale) { if (zones) ferme(); return false; } }
      M.x = m.x; M.y = m.y; M.vx = m.vx; M.vy = m.vy; M.v = m.v; M.a = m.a; M.la = la; M.bas = m.bas; M.saute = neuf;
      S.t += dt; op += ((la && !m.doigt ? 1 : 0) - op) * (1 - Math.exp(-dt * 16)); if (!la && op < 0.01) op = 0;
      if (q || k) { if (sale || q || eclats.length) { efface(xa, A); xa.setTransform(qa, 0, 0, qa, 0, 0); } sale = false; }
      if (q && X != null) { if (la && !neuf) trainee.bouge(m.x, m.y, dt, M); M.px0 = m.x; M.py0 = m.y; if (q.suit) xa.globalAlpha = op; if ((!q.suit || op > 0) && trainee.dessine(xa, dt, M)) vif = sale = true; xa.globalAlpha = 1; }
      if (eclats.length) { eclats = eclats.filter(function (e) { xa.save(); var v = e.dessine(xa, dt); xa.restore(); return v; }); vif = sale = true; }
      if (f && X != null && op > 0) {
        var lien = m.lien && m.lien.isConnected !== false ? m.lien : null, z = s > 0 ? 1 - Math.exp(-dt * 17 / s) : 1, r = lien && li === "entoure" && f.cadre ? P.rect(lien) : null; if (r && r.width > w * 0.7 && r.height > h * 0.5) r = null;
        if (r) S.R = [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; S.entoure = (S.entoure || 0) + ((r ? 1 : 0) - (S.entoure || 0)) * (1 - Math.exp(-dt * 13)); if (S.entoure < 0.004) S.entoure = 0;
        var cx = m.x + (f.ox || 0) * F.k, cy = m.y + (f.oy || 0) * F.k, kb = 1 - Math.exp(-dt * 15); if (neuf) { X = cx; Y = cy; } X += (cx - X) * z; Y += (cy - Y) * z;
        S.v = m.v; S.a = m.a; S.vx = m.vx; S.ax = dt ? (m.vx - avx) / dt : 0; avx = m.vx; S.X = X; S.Y = Y; S.dx = m.x - X; S.dy = m.y - Y; S.lien += ((lien && li !== "rien" ? 1 : 0) - S.lien) * kb; S.bas += ((m.bas ? 1 : 0) - S.bas) * (1 - Math.exp(-dt * 26)); mot += ((lien && li === "mot" ? 1 : 0) - mot) * kb;
        efface(xb, B); xb.setTransform(qb, 0, 0, qb, cote / 2 * qb, cote / 2 * qb); xb.globalAlpha = op; xb.save(); if (!f.lien) { var g = (1 + 0.28 * S.lien) * (1 - 0.12 * S.bas); xb.scale(g, g); } dessin(xb, S, dt); xb.restore();
        if (mot > 0.02) { var mm = d.f.mot || "Voir", lw; xb.globalAlpha = op * mot; xb.font = "600 13px " + police; lw = xb.measureText(mm).width + 20; xb.translate(S.dx + 20, S.dy + 18); xb.fillStyle = F.c(0); xb.beginPath(); xb.moveTo(0, 2); xb.lineTo(lw * mot, 0); xb.lineTo(lw * mot - 2, 27); xb.lineTo(3, 25); xb.closePath(); xb.fill(); xb.clip(); xb.fillStyle = F.c.n > 1 ? F.c(1) : "#0b0a10"; xb.textBaseline = "middle"; xb.fillText(mm, 10, 14); }
        B.style.transform = "translate3d(" + (X - cote / 2).toFixed(2) + "px," + (Y - cote / 2).toFixed(2) + "px,0)"; peint = vif = true;
      } else if (peint) { efface(xb, B); peint = false; }
      if (!la && !op) { X = null; if (!vif && zones) ferme(); }
      I.marche = vif; return vif;
    };
    return I;
  }
/*[/mod-curseur]*/

  /* ---------- pose, « Voir », maquettes ---------- */
  var SANS = /^(AUDIO|IFRAME|CANVAS|SVG|INPUT|TEXTAREA|SELECT|BR|HR|PICTURE|HTML)$/i;
  function retire(P, I) { P.l.splice(P.l.indexOf(I), 1); if (I.repos) I.repos(); if (I.fin) I.fin(); if (!I.c && !P.l.some(function (x) { return x.e === I.e; })) { if (P.voit) P.voit.unobserve(I.e); if (P.suit) P.suit.unobserve(I.e); } if (I.m) { if (I.m.__rel) I.e.style.position = ""; if (I.m.__a) delete I.e.__mepL; I.m.remove(); I.e.removeAttribute("data-mepu"); } }
  function ajoute(P, I) { P.l.push(I); if (!I.c && P.voit) { I.vu = false; P.voit.unobserve(I.e); P.voit.observe(I.e); } if (!I.c && P.suit) P.suit.observe(I.e); }
  function pose(doc, liste) {
    var P = doc.__mepU; if (!P) { if (!liste || !liste.length) return; P = doc.__mepU = Monde(doc); }
    var garde = [], win = P.win, joue = P.sim ? P.l.filter(function (I) { return I.joue; }).map(function (I) { return I.sorte + I.s; }) : [];
    (liste || []).forEach(function (x) {
      var L = []; try { L = x.tous ? [].slice.call(doc.querySelectorAll(x.s), 0, 60) : [doc.querySelector(x.s)]; } catch (e) {} L = L.filter(Boolean); if (!L.length) return;
      var fait = function (sorte, e, i, d, f) {      // ce qui n'a pas changé reste tel quel
        var txt = JSON.stringify(d), st = win.getComputedStyle(e), cle = txt + (txt.match(/--[\w-]+/g) || []).map(function (v) { return st.getPropertyValue(v); }).join() + (sorte === "c" ? st.fontFamily + L.length : ""), I = P.l.filter(function (I) { return I.sorte === sorte && I.hote === e && I.s === x.s + i; })[0], j = I && I.joue;
        if (I && I.cle === cle && (!I.m || (I.m.__a ? I.m.isConnected && I.m.parentNode.contains(e) : I.m.parentNode === e))) { garde.push(I); if (I.taille) I.taille(); return; } if (I) retire(P, I); I = f(); I.sorte = sorte; I.hote = e; I.s = x.s + i; I.cle = cle; I.joue = !!j || joue.indexOf(sorte + I.s) >= 0; ajoute(P, I); if (I.mode) I.mode(); garde.push(I);
      };
      L.forEach(function (e, i) {
        if (e.parentElement && e.parentElement.closest("[contenteditable]")) return;      // dans un texte qu'on est en train d'écrire
        if (!P.calme && e.animate && x.m && GESTES[x.m.t]) fait("m", e, i, x.m, function () { return Geste(P, e, x.m); });
        if (x.l && LUMIERES[x.l.t] && !SANS.test(e.tagName)) fait("l", e, i, x.l, function () { return Lumiere(P, e, calqueDe(P, e, x.l), x.l); });
      });
      if (!P.calme && x.c) fait("c", L[0], "", x.c, function () { return Curseur(P, x.c, L[0] === doc.body ? null : L); });
    });
    P.l.slice().forEach(function (I) { if (garde.indexOf(I) < 0 || !I.e.isConnected) retire(P, I); });
    P.reveille();
  }
  function rends(doc, e) { var P = doc.__mepU; if (P) P.l.slice().forEach(function (I) { if (!I.c && I.e !== e && e.contains(I.e)) retire(P, I); }); }      // l'élément e va être écrit, ou copié : ce qu'il contient redevient lui-même
  var API = { pose: pose, rends: rends, gestes: GESTES, lumieres: LUMIERES, formes: FORMES, trainees: TRAINEES, clics: CLICS };
/*[appli]*/
  function fleche(doc) {               // la flèche ordinaire, dessinée : une souris imaginaire n'en a pas
    var n = doc.createElement("mep-cur"); n.setAttribute("aria-hidden", "true"); n.innerHTML = '<svg viewBox="-2 -2 24 34" width="24" height="34"><path d="M0 0V24L5.8 18.7 9.8 28.2 14 26.2 9.8 17H17.3Z" fill="#fff" stroke="#111" stroke-width="1.6"/></svg>';
    n.__va = function (m, oui, k) { n.firstChild.style.cssText = "position:absolute;left:0;top:0;margin:-2px 0 0 -2px;overflow:visible;transform-origin:2px 2px;transform:translate(" + m.x + "px," + m.y + "px) scale(" + (k || 1) + ");opacity:" + (m.la && oui ? 1 : 0); }; return n;
  }
  /* « Voir », dans l'éditeur : une souris imaginaire passe sur e (ou dans la fenêtre), et les effets de e (ou ceux de la page) lui répondent. */
  function joue(doc, e, s, fini) {
    var P = doc.__mepU; if (!P) return 0; var page = !e || e === doc.body, n = 0, pris = P.l.filter(function (I) { return page ? I.c && !I.zones || I.e === doc.body : I.e === e || I.zones && I.zones.indexOf(e) >= 0; }); if (!pris.length) return 0;
    P.l.forEach(function (I) { var oui = pris.indexOf(I) >= 0; if (I.joue && !oui) { I.joue = false; if (I.repos) I.repos(); } I.joue = oui; if (oui) { I.vu = true; n++; if (I.mode) I.mode(); } });
    var fl = P.fl = P.fl || fleche(doc); doc.documentElement.appendChild(fl); var suit = function () { if (!P.sim) { fl.remove(); return; } fl.__va(P.m, P.m.fl); P.win.requestAnimationFrame(suit); };
    var r = function () { if (page) return { left: P.large() * 0.08, top: P.haut() * 0.08, width: P.large() * 0.84, height: P.haut() * 0.84 }; var q = P.rect(e), l = max(q.width, 60), h = max(q.height, min(90, q.height * 1.4 + 6)), g = pris.some(function (I) { return I.sorte === "m"; }) ? 1.25 : 1; return { left: q.left + q.width / 2 - l * g / 2, top: q.top + q.height / 2 - h * g / 2, width: l * g, height: h * g }; };
    P.joue(r, { dur: s || 7, ax: 0.44, ay: 0.4, fini: fini }); suit(); return n;
  }
  function arrete(doc) { var P = doc && doc.__mepU; if (!P || !P.sim) return; P.sim.t = 1e6; P.sim.dur = 0; P.avance(0); }
  /* Une maquette, dans l'appli : boite (un élément placé, w × h px, réduit de z) où v joue sous une souris imaginaire. Rend { avance(dt), arrete() }. cible : l'objet du geste. */
  function maquette(boite, v, z, o) {
    var P = Monde(boite.ownerDocument, boite, z), c = o && o.cible; P.main = true; graine = 7;
    if (v.m) ajoute(P, Geste(P, c, v.m)); if (v.l) { var e = c || boite; ajoute(P, Lumiere(P, e, calqueDe(P, e, v.l), v.l)); } if (v.c) ajoute(P, Curseur(P, v.c));
    P.joue({ left: 0, top: 0, width: P.large(), height: P.haut() }, { dur: 1e9, a0: o && o.a0 || 0, pas: o && o.pas || 2, ax: o && o.ax || 0.34, ay: o && o.ay || 0.3 });
    var fl = !v.c || !v.c.f || (v.c.f.nat == null ? FORMES[v.c.f.t].nat : v.c.f.nat) ? boite.appendChild(fleche(boite.ownerDocument)) : null;
    return { P: P, avance: function (dt) { var n = Math.ceil(dt / 0.02); for (var i = 0; i < n; i++) P.avance(dt / n); if (fl) fl.__va(P.m, true, o && o.fl || 1); }, arrete: function () { if (fl) fl.remove(); P.l.slice().forEach(function (I) { retire(P, I); }); } };
  }
  API.joue = joue; API.arrete = arrete; API.maquette = maquette;
/*[/appli]*/
  return API;
})();
