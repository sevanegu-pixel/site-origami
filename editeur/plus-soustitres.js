/* Origami Atelier : les sous-titres d'une vidéo (un fichier du site, pas YouTube ni Vimeo). Sert au site, collé par mep.py dans les seules pages qui en ont, et à l'éditeur ;
   applique.js l'appelle après avoir posé la page, autant de fois qu'on veut. La vidéo porte data-mepst, écrit par plus-medias.js :
     l  les langues, chacune { g : son code, n : son nom, c : ses phrases [[début, fin, texte], …] }
     t  la taille, en % ; c, f  la couleur et le fond ; p  « h » : en haut ; m  la marge au bord, en % de la hauteur ; fo, gr  la police et la graisse
     q  au départ : rien (montrés), « off » (éteints), « muet » (montrés tant que le son est coupé) ; b  le coin du bouton (hd, hg, bd, bg) ; x  un autre bouton est déjà dans ce coin
   Les phrases se dessinent par-dessus la vidéo ; en plein écran, où rien d'autre que la vidéo ne se voit, ce sont les sous-titres du navigateur qui prennent le relais. */
function mepSousTitres(doc) {
  var M = doc.__mepSt || (doc.__mepSt = []), e = doc.documentElement.classList.contains("mep-edit");
  for (var i = M.length - 1; i >= 0; i--) { var x = M[i]; if (x.v.isConnected && x.b.isConnected && x.v.getAttribute("data-mepst") === x.k && x.e === e) continue; x.fin(); M.splice(i, 1); }
  [].forEach.call(doc.querySelectorAll("video[data-mepst]"), function (v) {
    if (M.some(function (y) { return y.v === v; })) return;
    var k = v.getAttribute("data-mepst"), d; try { d = JSON.parse(k); } catch (er) { return; }
    var s = mepSousTitre(v, d, { edition: e }); M.push({ v: v, k: k, e: e, b: s.b, fin: s.fin });
  });
}
function mepSousTitre(v, d, o) {      // o.edition : dans l'éditeur, une phrase se montre même à l'arrêt, pour la régler ; o.hote : où poser les phrases ; o.lg : la langue, sans en demander d'autre
  var doc = v.ownerDocument, win = doc.defaultView, fins = [], L = (d.l || []).filter(function (x) { return x.c && x.c.length; }), cle = "mep-sous-titres", lg = -1, dit, vu = null, r = 0, pleins = null, menu = null;
  var ecoute = function (e, n, f, x) { if (!e) return; e.addEventListener(n, f, x); fins.push(function () { e.removeEventListener(n, f, x); }); };
  var boite = o.hote || (v.parentElement && v.parentElement.classList.contains("mepw-film") ? v.parentElement : null), P = boite || v.offsetParent || doc.body;
  var coupe = function () { return v.muted || v.volume === 0; }, garde = function (x) { try { if (x === undefined) return win.localStorage.getItem(cle); win.localStorage.setItem(cle, x); } catch (e) {} return null; };
  var langue = function () {          // celle qu'on a déjà choisie, celle du navigateur, la première
    var g = garde(), rang = function (x) { for (var i = 0; i < L.length; i++) if (L[i].g && L[i].g === String(x || "").slice(0, 2).toLowerCase()) return i; return -1; }, i = rang(g); if (i >= 0) return i;
    [].slice.call(win.navigator.languages || [win.navigator.language]).some(function (x) { i = rang(x); return i >= 0; }); return Math.max(0, i);
  };
  dit = o.edition || o.lg != null ? null : garde(); lg = o.lg != null ? o.lg : dit === "non" ? -1 : d.q === "off" && !dit ? -1 : L.length ? langue() : -1;
  var voit = function () { return lg >= 0 && (o.edition || o.lg != null || dit || d.q !== "muet" || coupe()); };
  var b = doc.createElement("mep-st"), s = doc.createElement("span"); b.setAttribute("aria-hidden", "true"); b.appendChild(s);
  b.style.cssText = "position:absolute;display:flex;justify-content:center;pointer-events:none;z-index:3;margin:0;padding:0;box-sizing:border-box;text-align:center";
  s.style.cssText = "display:inline-block;max-width:88%;box-sizing:border-box;padding:.16em .6em .2em;border-radius:.3em;white-space:pre-line;line-height:1.32;letter-spacing:normal;text-transform:none;text-wrap:balance;font-style:normal;color:" + (d.c || "#ffffff") + ";background:" + (d.f || "#000000b8") + ";font-family:" + (d.fo || "system-ui,-apple-system,'Helvetica Neue',Arial,sans-serif") + ";font-weight:" + (d.gr || 500)
    + (/^(transparent|#[0-9a-f]{6}00)$/i.test(d.f || "") ? ";text-shadow:0 0 .12em #000,0 0 .3em #000c,0 .06em .1em #000c" : "");
  P.appendChild(b); fins.push(function () { b.remove(); });
  var texte = function () {
    var c = (L[lg] || {}).c || [], t = v.currentTime, l = []; for (var i = 0; i < c.length; i++) if (c[i][0] <= t + 0.02 && t < c[i][1]) l.push(c[i][2]);
    if (!l.length && o.edition && v.paused && c.length) { var p = c[0]; for (i = 0; i < c.length; i++) if (c[i][0] <= t) p = c[i]; l.push(p[2]); }
    return l.join("\n");
  };
  var dessine = function () { var x = voit() ? texte() : ""; if (x === vu) return; vu = x; s.textContent = x; s.style.visibility = x ? "visible" : "hidden"; };
  var cale = function () {            // à la largeur de la vidéo, au-dessus de ses commandes
    var W = v.clientWidth || v.offsetWidth, H = v.clientHeight || v.offsetHeight, V = v.getBoundingClientRect(), Q = P.getBoundingClientRect(), k = P.offsetWidth ? Q.width / P.offsetWidth || 1 : 1;
    var x0 = Math.max(V.left, Q.left), x1 = Math.min(V.right, Q.right), y0 = Math.max(V.top, Q.top), y1 = Math.min(V.bottom, Q.bottom), m = Math.round(H * (d.m != null ? +d.m : 6) / 100); if (!W || !H) return;
    b.style.left = Math.round((x0 - Q.left) / k - P.clientLeft) + "px"; b.style.width = Math.round((x1 - x0) / k) + "px"; s.style.fontSize = Math.round(Math.max(12, Math.min(46, W * 0.036)) * (+d.t || 100)) / 100 + "px";
    if (d.p === "h") { b.style.top = Math.round((y0 - Q.top) / k - P.clientTop + m) + "px"; b.style.bottom = "auto"; } else { b.style.top = "auto"; b.style.bottom = Math.round((Q.bottom - y1) / k - P.clientTop + Math.max(m, v.controls && H > 160 ? 56 : 0)) + "px"; }
    if (c) { var g = /g/.test(d.b), h = /h/.test(d.b), e = (d.x ? 64 : 12) + "px"; c.style.left = g ? Math.round((x0 - Q.left) / k) + "px" : ""; c.style.right = g ? "" : Math.round((Q.right - x1) / k) + "px"; c.style.marginLeft = c.style.marginRight = e; c.style.top = h ? Math.round((y0 - Q.top) / k + 12) + "px" : ""; c.style.bottom = h ? "" : Math.round((Q.bottom - y1) / k + (v.controls ? 56 : 12)) + "px"; }
  };
  var tourne = function () { r = 0; dessine(); if (!v.paused && !v.ended) r = win.requestAnimationFrame(tourne); };
  ["play", "playing"].forEach(function (n) { ecoute(v, n, function () { if (!r) tourne(); }); }); ["timeupdate", "seeking", "seeked", "pause", "volumechange", "emptied"].forEach(function (n) { ecoute(v, n, dessine); });
  ecoute(win, "resize", cale); ecoute(v, "loadedmetadata", function () { cale(); dessine(); }); if (win.ResizeObserver) { var ro = new win.ResizeObserver(cale); ro.observe(v); if (P !== doc.body) ro.observe(P); fins.push(function () { ro.disconnect(); }); } fins.push(function () { win.cancelAnimationFrame(r); });

  /* en plein écran */
  var plein = function (oui) {
    if (!oui) { (pleins || []).forEach(function (t) { t.mode = "disabled"; }); dessine(); return; }
    if (!pleins) pleins = L.map(function (x) { var t = v.addTextTrack("subtitles", x.n || x.g || "Sous-titres", x.g || ""); x.c.forEach(function (y) { try { t.addCue(new win.VTTCue(y[0], y[1], y[2])); } catch (e) {} }); t.mode = "disabled"; return t; });
    pleins.forEach(function (t, i) { t.mode = voit() && i === lg ? "showing" : "disabled"; });
  };
  if (!o.edition && v.addTextTrack && win.VTTCue) {
    var change = function () { var q = doc.fullscreenElement || doc.webkitFullscreenElement; plein(q === v); }; ["fullscreenchange", "webkitfullscreenchange"].forEach(function (n) { ecoute(doc, n, change); });
    [["webkitbeginfullscreen", true], ["webkitendfullscreen", false], ["enterpictureinpicture", true], ["leavepictureinpicture", false]].forEach(function (n) { ecoute(v, n[0], function () { plein(n[1]); }); });
  }

  /* le bouton des visiteurs : il allume, éteint, ou ouvre la liste des langues */
  var c = null, NU = "all:unset;box-sizing:border-box;cursor:pointer;font:500 14px/1.3 system-ui,-apple-system,sans-serif;color:#fff;";
  var choisit = function (i) { lg = i; dit = i < 0 ? "non" : L[i].g || "oui"; garde(dit); vu = null; dessine(); etat(); if (menu) { menu.remove(); menu = null; c.setAttribute("aria-expanded", "false"); } };
  var etat = function () { if (c) { var oui = voit(); c.setAttribute("aria-pressed", String(oui)); c.style.opacity = oui ? "1" : ".72"; c.querySelector("[data-non]").style.display = oui ? "none" : ""; } };
  if (d.b && L.length && o.lg == null) {
    c = doc.createElement("mep-p"); c.setAttribute("role", "button"); c.setAttribute("tabindex", "0"); c.setAttribute("aria-label", "Sous-titres"); c.title = "Sous-titres";
    c.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 11h3M13 11h4M7 15h6M16 15h1"/><path data-non d="M3 3l18 18"/></svg>';
    c.style.cssText = NU + "position:absolute;z-index:61;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#00000080"; P.appendChild(c); fins.push(function () { c.remove(); if (menu) menu.remove(); });
    var ouvre = function () {
      if (menu) { menu.remove(); menu = null; c.setAttribute("aria-expanded", "false"); return; } if (L.length < 2) { choisit(voit() ? -1 : Math.max(0, lg < 0 ? langue() : lg)); return; }
      menu = doc.createElement("mep-p"); menu.setAttribute("role", "menu"); c.setAttribute("aria-expanded", "true"); menu.style.cssText = NU + "cursor:default;position:absolute;z-index:62;display:block;min-width:150px;padding:6px;border-radius:12px;background:#000000d9;" + (/g/.test(d.b) ? "left:" : "right:") + "12px;" + (/h/.test(d.b) ? "top:62px" : "bottom:" + (v.controls ? 106 : 62) + "px");
      L.map(function (x, i) { return [i, x.n || x.g]; }).concat([[-1, "Sans sous-titres"]]).forEach(function (x) { var l = doc.createElement("mep-p"); l.setAttribute("role", "menuitemradio"); l.setAttribute("tabindex", "0"); l.setAttribute("aria-checked", String(voit() ? x[0] === lg : x[0] < 0)); l.style.cssText = NU + "display:block;width:100%;padding:8px 12px;border-radius:8px;" + (l.getAttribute("aria-checked") === "true" ? "background:#ffffff2e" : ""); l.textContent = x[1];
        l.addEventListener("click", function (ev) { ev.stopPropagation(); ev.preventDefault(); choisit(x[0]); c.focus(); }); l.addEventListener("keydown", touche); menu.appendChild(l); });
      P.appendChild(menu); menu.firstChild.focus();
    };
    var touche = function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); ev.currentTarget.click(); } else if (ev.key === "Escape" && menu) { ouvre(); c.focus(); } else if (/^Arrow(Up|Down)$/.test(ev.key) && menu && ev.currentTarget !== c) { ev.preventDefault(); var n = ev.key === "ArrowDown" ? ev.currentTarget.nextSibling : ev.currentTarget.previousSibling; if (n) n.focus(); } };
    ecoute(c, "click", function (ev) { if (o.edition) return; ev.preventDefault(); ev.stopPropagation(); ouvre(); }); ecoute(c, "keydown", touche); ecoute(v, "volumechange", etat); ecoute(doc, "click", function () { if (menu) ouvre(); }); etat();
  }
  cale(); dessine(); if (!v.paused) tourne();
  return { b: b, dessine: function () { vu = null; dessine(); }, cale: cale, fin: function () { fins.forEach(function (f) { f(); }); (pleins || []).forEach(function (t) { t.mode = "disabled"; }); } };
}
