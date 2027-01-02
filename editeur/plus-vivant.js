/* Origami Atelier : ce que les réglages de plus-medias.js demandent au navigateur du visiteur. Sert au site (collé par mep.py dans les seules pages qui en ont
   besoin) et à l'éditeur ; applique.js l'appelle après avoir posé la page, autant de fois qu'on veut.
     data-mepp-v      une vidéo : sa vitesse, son extrait, quand elle joue, ses boutons           data-mepp-2      la seconde image d'une image du site
     data-mepp-loupe  une loupe sous la souris                                                   href="#mep-…"    un lien qui fait quelque chose : copier, partager, imprimer…
     doc.__mepTenus   ce qui tourne en 3D au survol : il reste survolé tant que la souris est là où il était
     doc.__mepQuand   quand un objet se montre (c.qd, plus-espace.js) : { sélecteur : ses conditions }
   Dans l'éditeur (html.mep-edit), rien ne part tout seul. */
/* Ces conditions sont-elles remplies ? d : l'heure qu'il est ; v : ce qu'on sait du visiteur { ap : secondes passées sur la page, df : part descendue, vi : 1 s'il
   vient pour la première fois, sy : son appareil, lg : sa langue }. Les dates et les heures sont celles du lieu où elles ont été écrites (q.tz). */
function mepPlusQuand(q, d, v) {
  var p = {}, f = { hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }, fmt;
  if (q.tz) f.timeZone = q.tz;
  try { fmt = new Intl.DateTimeFormat("en-GB", f); } catch (e) { delete f.timeZone; fmt = new Intl.DateTimeFormat("en-GB", f); }
  fmt.formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
  var h = p.hour + ":" + p.minute, ici = p.year + "-" + p.month + "-" + p.day + "T" + h, jour = new Date(Date.UTC(+p.year, p.month - 1, +p.day)).getUTCDay() || 7, oui = true;
  if (q.de && ici < q.de) oui = false;
  if (q.a && ici >= q.a) oui = false;
  var h1 = q.h1 || "00:00", h2 = q.h2 || "24:00", nuit = h1 > h2;          // de 22 h à 2 h : la nuit d'un jour finit le lendemain
  if ((q.h1 || q.h2) && !(nuit ? h >= h1 || h < h2 : h >= h1 && h < h2)) oui = false;
  if (q.j && String(q.j).indexOf(String(nuit && h < h2 ? jour - 1 || 7 : jour)) < 0) oui = false;
  if (q.ap && !(v.ap >= +q.ap)) oui = false;
  if (q.df && !(v.df >= +q.df)) oui = false;
  if (q.vi && String(q.vi) !== String(v.vi)) oui = false;
  if (q.sy && q.sy.split(" ").indexOf(v.sy) < 0) oui = false;
  if (q.lg && q.lg.split(" ").indexOf(v.lg) < 0) oui = false;
  return q.inv ? !oui : oui;
}
function mepPlus(doc) {
  var win = doc.defaultView, M = doc.__mepp || (doc.__mepp = { v: [] });
  var tous = function (s) { return [].slice.call(doc.querySelectorAll(s)); }, edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
  var borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, lit = function (e, k) { try { return JSON.parse(e.getAttribute(k)) || {}; } catch (x) { return {}; } };
  var promis = function (p) { if (p && p.catch) p.catch(function () {}); return p; };

  /* ----- une vidéo ----- */
  function video(v, k) {
    var fins = [], ecoute = function (e, n, f, o) { e.addEventListener(n, f, o); fins.push(function () { e.removeEventListener(n, f, o); }); };
    var boite = v.parentElement && v.parentElement.classList.contains("mepw-film") ? v.parentElement : null, hote = v.closest("mep-a") || v, de = k.d || 0, boucle = v.loop || v.hasAttribute("loop"), voulu = false, lance = false;
    var etat = function () { if (!boite) return; if (v.paused) boite.removeAttribute("data-joue"); else boite.setAttribute("data-joue", ""); if (v.muted || v.volume === 0) boite.removeAttribute("data-son"); else boite.setAttribute("data-son", ""); var s = son && son(); if (s) s.setAttribute("aria-pressed", String(!v.muted)); };
    var son = function () { return boite ? boite.querySelector(".mepp-son") : bouton; }, bouton = null;
    var regle = function () { if (k.v) { v.defaultPlaybackRate = k.v / 100; v.playbackRate = k.v / 100; } if (k.o != null) { try { v.volume = borne(k.o / 100, 0, 1); } catch (e) {} } };
    var joue = function () { if (edition() && !v.__meppEssai) return; voulu = true; lance = true; if (k.a && v.currentTime >= k.a - 0.05) v.currentTime = de; var p = v.play(); if (p && p.catch) p.catch(function () { if (voulu && !v.muted) { v.muted = true; promis(v.play()); } }); };
    var arrete = function () { voulu = false; v.pause(); };
    var fini = function () { if (boucle) { v.currentTime = de; promis(v.play()); return; } voulu = false; if (k.f === "debut") { v.pause(); v.currentTime = de; } else if (k.f === "affiche" && v.poster) { v.pause(); v.load(); } else if (k.a) v.pause(); };
    regle(); ["loadedmetadata", "play"].forEach(function (n) { ecoute(v, n, regle); }); ["play", "pause", "volumechange", "ended", "emptied"].forEach(function (n) { ecoute(v, n, etat); });
    if (de) { var va = function () { if (v.currentTime < de - 0.2) v.currentTime = de; }; if (v.readyState >= 1) va(); ecoute(v, "loadedmetadata", va); ecoute(v, "play", va); }
    if (boucle && de) v.removeAttribute("loop"), v.loop = false;
    ecoute(v, "ended", fini);
    if (k.a) { var h = 0, suit = function () { h = 0; if (v.paused) return; if (v.currentTime >= k.a) fini(); h = win.requestAnimationFrame(suit); }; ecoute(v, "play", function () { if (!h) h = win.requestAnimationFrame(suit); }); ecoute(v, "timeupdate", function () { if (!v.paused && v.currentTime >= k.a) fini(); }); fins.push(function () { win.cancelAnimationFrame(h); }); }
    var bascule = function () { if (v.paused) joue(); else arrete(); };
    if (boite && boite.querySelector(".mepp-jouer")) ecoute(boite.querySelector(".mepp-jouer"), "click", function (ev) { if (edition()) return; ev.preventDefault(); ev.stopPropagation(); bascule(); });
    if (k.s) {                         // le bouton du son ; sur une vidéo du site, il est posé ici, dans le coin de la vidéo
      if (!boite && !edition()) { var P = v.offsetParent || doc.body; bouton = doc.createElement("mep-p"); bouton.setAttribute("role", "button"); bouton.setAttribute("tabindex", "0"); bouton.setAttribute("aria-label", "Mettre ou couper le son");
        bouton.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path data-on d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path data-off d="M16 9.5l5 5m0-5l-5 5"/></svg>';
        bouton.style.cssText = "position:absolute;z-index:60;width:44px;height:44px;display:flex;align-items:center;justify-content:center;border-radius:50%;cursor:pointer;color:" + (k.sc || "#fff") + ";background:" + (k.sf || "#00000080");
        var cale = function () { var bas = !/h/.test(k.s), g = /g/.test(k.s), V = v.getBoundingClientRect(), Q = P.getBoundingClientRect(), x0 = Math.max(V.left, Q.left, 0), x1 = Math.min(V.right, Q.right, doc.documentElement.clientWidth), y0 = Math.max(V.top, Q.top), y1 = Math.min(V.bottom, Q.bottom); bouton.style.left = Math.round((g ? x0 + 14 : x1 - 58) - Q.left) + "px"; bouton.style.top = Math.round((bas ? y1 - 58 : y0 + 14) - Q.top) + "px"; };
        var dit = function () { bouton.querySelector("[data-on]").style.display = v.muted ? "none" : ""; bouton.querySelector("[data-off]").style.display = v.muted ? "" : "none"; };
        P.appendChild(bouton); cale(); dit(); ecoute(win, "resize", cale); ecoute(v, "loadedmetadata", cale); ecoute(v, "volumechange", dit); win.setTimeout(cale, 600); fins.push(function () { bouton.remove(); });
        ecoute(bouton, "keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); bouton.click(); } }); }
      var S = son(); if (S) ecoute(S, "click", function (ev) { if (edition()) return; ev.preventDefault(); ev.stopPropagation(); v.muted = !v.muted; if (!v.muted) { if (v.volume === 0) v.volume = 1; if (v.paused) joue(); } });
    }
    var observe = function (seuil, oui, non) { if (!win.IntersectionObserver) return oui(); var o = new win.IntersectionObserver(function (l) { var x = l[l.length - 1]; if (x.isIntersecting && x.intersectionRatio >= seuil) oui(); else if (!x.isIntersecting || x.intersectionRatio < seuil * 0.6) non(); }, { threshold: [0, seuil * 0.6, seuil] }); o.observe(v); fins.push(function () { o.disconnect(); }); };
    if (k.q === "ecran") observe(0.35, joue, arrete);
    if (k.q === "survol") {
      var zone = hote === v ? v.closest("section,header,footer,article,figure") || v : hote, W = v.getBoundingClientRect(), Z = zone.getBoundingClientRect(); if (zone !== v && hote === v && (Z.width > W.width * 1.15 || Z.height > W.height * 1.3)) zone = v.parentElement || v;      // une vidéo de fond est sous son contenu : c'est sa zone qui sent la souris
      if (win.matchMedia && win.matchMedia("(hover: none)").matches) observe(0.6, joue, arrete);
      else { ecoute(zone, "mouseenter", joue); ecoute(zone, "mouseleave", function () { arrete(); if (k.r) v.currentTime = de; }); ecoute(zone, "focusin", joue); ecoute(zone, "focusout", arrete); }
    }
    if (k.q === "clic") { if (!v.controls) { ecoute(v, "click", function (ev) { if (edition()) return; ev.preventDefault(); bascule(); }); v.style.cursor = "pointer"; fins.push(function () { v.style.cursor = ""; }); } if (!v.paused && !lance) v.pause(); }
    if (k.q === "defile") {            // la page avance, la vidéo aussi : sa première image quand elle arrive en bas de l'écran, la dernière quand elle en sort
      v.preload = "auto"; v.pause(); var but = 0, r = 0, pas = function () { r = 0; if (edition() || !v.duration || !isFinite(v.duration)) return; var d = but - v.currentTime; if (Math.abs(d) < 0.02) return; if (!v.seeking) v.currentTime += Math.abs(d) > 2.5 ? d : d * 0.35; r = win.requestAnimationFrame(pas); };
      var mesure = function () { if (edition() || !v.duration) return; var q = v.getBoundingClientRect(), H = win.innerHeight, p = borne((H - q.top) / (H + q.height), 0, 1), f = k.a && k.a < v.duration ? k.a : v.duration - 0.05; but = de + p * (f - de); if (!r) r = win.requestAnimationFrame(pas); };
      ecoute(doc, "scroll", mesure, { passive: true, capture: true }); ecoute(win, "resize", mesure); ecoute(v, "loadedmetadata", mesure); ecoute(v, "seeked", function () { if (!r) r = win.requestAnimationFrame(pas); }); mesure(); fins.push(function () { win.cancelAnimationFrame(r); });
    }
    etat();
    return function () { fins.forEach(function (f) { f(); }); if (boucle) { v.loop = true; v.setAttribute("loop", ""); } v.defaultPlaybackRate = 1; v.playbackRate = 1; if (boite) { boite.removeAttribute("data-joue"); boite.removeAttribute("data-son"); } };
  }
  var mode = edition() ? "e" : "n";
  M.v = M.v.filter(function (x) { if (x.v.isConnected && x.v.getAttribute("data-mepp-v") === x.k && x.m === mode) return true; x.f(); if (mode === "e") x.v.pause(); return false; });
  tous("video[data-mepp-v]").forEach(function (v) { if (M.v.some(function (x) { return x.v === v; })) return; var k = v.getAttribute("data-mepp-v"); M.v.push({ v: v, k: k, m: mode, f: video(v, lit(v, "data-mepp-v")) }); });

  /* ----- la seconde image d'une image du site : posée sur elle, même place, même forme (ce qui la montre est dans le CSS) ----- */
  var deux = M.d || (M.d = []);
  M.d = deux = deux.filter(function (x) { if (x.i.isConnected && x.i.getAttribute("data-mepp-2") === x.k && x.i.nextElementSibling === x.e) return true; if (x.o) x.o.disconnect(); win.removeEventListener("resize", x.f); x.e.remove(); return false; });
  tous("img[data-mepp-2]").forEach(function (i) {
    var x = null; deux.forEach(function (y) { if (y.i === i) x = y; }); if (x) { x.f(); return; }
    var k = lit(i, "data-mepp-2"), e = doc.createElement("mep-i2"); if (!k.src) return; e.setAttribute("aria-hidden", "true"); e.innerHTML = "<i></i>"; i.parentNode.insertBefore(e, i.nextSibling);
    var cale = function () { var c = win.getComputedStyle(i), f = e.firstChild, fit = c.objectFit;
      e.style.cssText = "position:absolute;display:block;pointer-events:none;overflow:hidden;margin:0;left:" + i.offsetLeft + "px;top:" + i.offsetTop + "px;width:" + i.offsetWidth + "px;height:" + i.offsetHeight + "px;border-radius:" + c.borderRadius + ";z-index:" + (c.zIndex === "auto" ? "auto" : c.zIndex) + (k.g ? ";-webkit-clip-path:" + c.clipPath + ";clip-path:" + c.clipPath : "") + ";filter:" + c.filter + (c.transform && c.transform !== "none" ? ";transform:" + c.transform : "") + ";transform-origin:" + c.transformOrigin + ";" + ["rotate", "scale", "translate"].map(function (n) { return c[n] && c[n] !== "none" ? n + ":" + c[n] : ""; }).filter(Boolean).join(";");
      f.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;background:url(" + JSON.stringify(k.src) + ") " + c.objectPosition + "/" + (fit === "contain" ? "contain" : "cover") + " no-repeat"; };
    var o = win.ResizeObserver ? new win.ResizeObserver(cale) : null; cale(); if (o) o.observe(i); win.addEventListener("resize", cale); ["load", "transitionend", "animationend", "pointerenter"].forEach(function (n) { i.addEventListener(n, function () { if (e.isConnected) cale(); }); }); deux.push({ i: i, e: e, k: i.getAttribute("data-mepp-2"), f: cale, o: o });
  });

  /* ----- une loupe sous la souris ----- */
  tous("img[data-mepp-loupe]").forEach(function (i) {
    if (i.__meppL) return; i.__meppL = 1; var L = null, src = "";
    var grande = function () { var g = i.getAttribute("data-grand"), m = 0, u = i.currentSrc || i.src; if (g) return new URL(g, doc.baseURI).href; (i.getAttribute("srcset") || "").split(",").forEach(function (x) { var q = x.trim().split(/\s+/), w = parseFloat(q[1]) || 0; if (w > m) { m = w; u = new URL(q[0], doc.baseURI).href; } }); return u; };
    var ote = function () { if (L) { L.remove(); L = null; } };
    var suit = function (ev) {
      if (edition() || !i.hasAttribute("data-mepp-loupe") || (ev.pointerType && ev.pointerType !== "mouse")) return ote(); var k = lit(i, "data-mepp-loupe"), z = Math.max(1.1, (+k.z || 220) / 100), D = +k.d || 170, q = i.getBoundingClientRect(), c = win.getComputedStyle(i);
      if (ev.clientX < q.left || ev.clientX > q.right || ev.clientY < q.top || ev.clientY > q.bottom) return ote();
      if (!L) { src = grande(); L = doc.createElement("mep-p"); L.setAttribute("aria-hidden", "true"); doc.body.appendChild(L); }
      var nw = i.naturalWidth || q.width, nh = i.naturalHeight || q.height, kx = q.width / nw, ky = q.height / nh, s = c.objectFit === "contain" ? Math.min(kx, ky) : c.objectFit === "fill" ? 0 : Math.max(kx, ky), w = s ? nw * s : q.width, h = s ? nh * s : q.height, p = c.objectPosition.split(" ").map(function (t) { return /%$/.test(t) ? parseFloat(t) / 100 : 0.5; });
      var x = ev.clientX - q.left - (q.width - w) * p[0], y = ev.clientY - q.top - (q.height - h) * (p[1] == null ? 0.5 : p[1]);
      L.style.cssText = "position:fixed;z-index:2147483600;pointer-events:none;box-sizing:border-box;border-radius:50%;width:" + D + "px;height:" + D + "px;left:" + (ev.clientX - D / 2) + "px;top:" + (ev.clientY - D / 2) + "px;border:3px solid " + (/^[#\w(),.% -]+$/.test(k.c || "") ? k.c : "#fff") + ";box-shadow:0 8px 30px #0008;filter:" + c.filter + ";background:#000 url(" + JSON.stringify(src) + ") " + (D / 2 - 3 - x * z) + "px " + (D / 2 - 3 - y * z) + "px/" + w * z + "px " + h * z + "px no-repeat";
    };
    i.addEventListener("pointermove", suit); i.addEventListener("pointerleave", ote); win.addEventListener("blur", ote); doc.addEventListener("scroll", ote, { passive: true, capture: true });
  });

  /* ----- ce qui tourne en 3D sous la souris : de profil, il se dérobe ; il reste survolé (.mepp-tenu) tant qu'elle est à sa place du départ ----- */
  (doc.__mepTenus || []).forEach(function (s) { tous(s).forEach(function (e) {
    if (e.__meppT) return; e.__meppT = 1; var place = null, x = 0, y = 0;
    var laisse = function () { e.classList.remove("mepp-tenu"); doc.removeEventListener("pointermove", suit); doc.removeEventListener("scroll", juge, true); doc.documentElement.removeEventListener("pointerleave", laisse); };
    var juge = function () { var X = x + win.pageXOffset, Y = y + win.pageYOffset; if (edition() || !place || X < place[0] || X > place[2] || Y < place[1] || Y > place[3]) laisse(); }, suit = function (ev) { x = ev.clientX; y = ev.clientY; juge(); };
    e.addEventListener("pointerenter", function (ev) {
      if (edition() || ev.pointerType !== "mouse" || e.classList.contains("mepp-tenu") || !(doc.__mepTenus || []).some(function (q) { return e.matches(q); })) return;
      if (!place || !e.getAnimations || !e.getAnimations().length) { var r = e.getBoundingClientRect(); place = [r.left + win.pageXOffset, r.top + win.pageYOffset, r.right + win.pageXOffset, r.bottom + win.pageYOffset]; }
      x = ev.clientX; y = ev.clientY; e.classList.add("mepp-tenu"); doc.addEventListener("pointermove", suit, { passive: true }); doc.addEventListener("scroll", juge, { passive: true, capture: true }); doc.documentElement.addEventListener("pointerleave", laisse);
    });
  }); });

  /* ----- un objet qui arrive, qui s'en va ----- */
  var ARRIVE = { monte: "translateY(48px)", descend: "translateY(-48px)", gauche: "translateX(-60px)", droite: "translateX(60px)", grandit: "scale(.7)", retrecit: "scale(1.25)", tourne: "rotate(-12deg) scale(.8)", bascule: "perspective(900px) rotateX(70deg)" };
  function passe(e, q, part) {         // part : il s'en va. Rend l'animation, ou rien quand il n'y en a pas
    q = q || {}; var d = q.dr != null && q.dr !== "" ? +q.dr : 450, k = { opacity: 0, offset: part ? 1 : 0 }; if (!e.animate || !(d > 0) || (win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches)) return null;
    if (ARRIVE[q.ar]) k.transform = ARRIVE[q.ar]; if (q.ar === "net") return null;
    try { return e.animate([k], { duration: part ? d * 0.7 : d, easing: part ? "ease-in" : "cubic-bezier(.2,.8,.3,1)", fill: part ? "forwards" : "none" }); } catch (x) { return null; }
  }
  var recale = function () { if (typeof mepCale === "function") mepCale(doc); };
  function pose(e, oui, cls, q, vif) { // le montrer ou le cacher ; vif : en mouvement. Rend vrai si quelque chose a changé
    var la = !e.classList.contains(cls) && !e.__meppSort; if (la === oui) return false; if (e.__meppSort) { e.__meppSort.onfinish = null; e.__meppSort.cancel(); e.__meppSort = null; if (oui) return true; }
    if (oui) { e.classList.remove(cls); if (vif) passe(e, q); return true; }
    var a = vif && passe(e, q, true); if (!a) { e.classList.add(cls); return true; }
    e.__meppSort = a; a.onfinish = function () { e.__meppSort = null; e.classList.add(cls); a.cancel(); recale(); }; return false;
  }

  /* ----- ce qui ne se montre qu'à certains moments, ou à certains visiteurs ----- */
  (function () {
    var R = doc.__mepQuand || {}, S = Object.keys(R), K = M.q, H = doc.documentElement;
    if (K) { K.fin(); M.q = null; }
    if (!S.length || edition()) { tous(".mepp-cache").forEach(function (e) { e.classList.remove("mepp-cache"); }); M.juge = null; if (edition()) H.removeAttribute("data-mepp-q"); else H.setAttribute("data-mepp-q", ""); return; }
    var a = function (k) { return S.some(function (s) { return R[s][k]; }); }, nav = win.navigator, ua = nav.userAgent || "", vu = M.q0 = M.q0 || {}, t0 = M.t0 = M.t0 || Date.now(), minuteries = [];
    var v = { ap: 0, df: 0, vi: 1, lg: String(nav.language || "").slice(0, 2).toLowerCase(), sy: /android/i.test(ua) ? "android" : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && nav.maxTouchPoints > 1) ? "ios" : "ordi" };
    if (a("vi")) try {                 // combien de fois ce visiteur est venu : compté chez lui, et seulement si la page s'en sert
      var n = +win.localStorage.getItem("mepp-visites") || 0; if (!win.sessionStorage.getItem("mepp-visite")) { n++; win.localStorage.setItem("mepp-visites", n); win.sessionStorage.setItem("mepp-visite", "1"); } v.vi = n > 1 ? 2 : 1;
    } catch (e) {}
    var juge = function () {
      var h = H.scrollHeight - win.innerHeight, y = h > 4 ? 100 * (win.pageYOffset || H.scrollTop) / h : 100, change = false; v.ap = (Date.now() - t0) / 1000 + 0.02;
      S.forEach(function (s) {
        var q = R[s]; v.df = y + (q.df && vu[s] !== undefined && vu[s] !== !!q.inv ? 3 : 0);          // une fois là, il ne repart que 3 % plus haut : la page qui s'allonge ne le fait pas clignoter
        var temps = mepPlusQuand(q, new Date(), v); vu[s] = temps;
        tous(s).forEach(function (e) { var oui = temps && (e.__meppClic !== undefined ? e.__meppClic : !q.cl), avant = e.__meppVu; e.__meppVu = oui; if (pose(e, oui, "mepp-cache", q, oui ? avant === false : !!M.vif)) change = true; });      // ce qu'un clic a montré ou caché le reste
      });
      H.setAttribute("data-mepp-q", ""); if (change) recale();
    };
    M.juge = juge;
    var r = 0, defile = function () { if (!r) r = win.requestAnimationFrame(function () { r = 0; juge(); }); };
    juge();
    if (["de", "a", "j", "h1", "h2"].some(a)) { var i = win.setInterval(juge, 15000); minuteries.push(function () { win.clearInterval(i); }); }
    S.forEach(function (s) { var d = +R[s].ap || 0; if (d && d * 1000 > Date.now() - t0) { var t = win.setTimeout(juge, t0 + d * 1000 - Date.now()); minuteries.push(function () { win.clearTimeout(t); }); } });
    if (a("df")) { win.addEventListener("scroll", defile, { passive: true }); win.addEventListener("resize", defile); win.addEventListener("load", defile); }
    M.q = { fin: function () { minuteries.forEach(function (f) { f(); }); win.cancelAnimationFrame(r); win.removeEventListener("scroll", defile); win.removeEventListener("resize", defile); win.removeEventListener("load", defile); } };
  })();

  /* ----- ce qu'un clic montre ou cache (#mep-montre=…) ----- */
  /* L'adresse dit « options;verbe objet;verbe objet… » : b bascule, m montre, c cache ; options : v la page y descend, h un clic ailleurs (ou Échap) le referme,
     1 ou 2 : on s'en souvient pendant la visite, ou toujours. */
  function lisMontre(v) { var p = String(v || "").split(";"); return { o: p[0], l: p.slice(1).map(function (x) { return [x.charAt(0), x.slice(2)]; }).filter(function (x) { return x[1]; }) }; }
  var objets = function (s) { try { return tous(s); } catch (e) { return []; } }, garde = function (k) { try { return k === "2" ? win.localStorage : win.sessionStorage; } catch (e) { return null; } };
  var souvenirs = function (k) { var g = garde(k); try { return g && JSON.parse(g.getItem("mepp-clics")) || {}; } catch (e) { return {}; } };
  var regleeDe = function (e) { var R = doc.__mepQuand || {}; for (var s in R) { try { if (e.matches(s)) return R[s]; } catch (x) {} } return null; }, estLa = function (e) { return e.__meppClic !== undefined ? e.__meppClic : !(regleeDe(e) || {}).cl; };
  function montre(s, v) {              // v : « b », « m », « c ». Rend ce que l'objet devient
    var l = objets(s), veut = v === "b" ? !l.some(estLa) : v === "m", change = false; l.forEach(function (e) { e.__meppClic = veut; if (!regleeDe(e) && pose(e, veut, "mepp-parti", null, true)) change = true; });
    if (M.juge) { M.vif = 1; M.juge(); M.vif = 0; } if (change) recale(); return l.length ? veut : null;
  }
  function etats() {                   // un lecteur d'écran sait si ce que le bouton ouvre est ouvert
    tous('[href^="#mep-montre="],[data-mep-lien^="#mep-montre="]').forEach(function (a) { var x; try { x = lisMontre(decodeURIComponent((a.getAttribute("href") || a.getAttribute("data-mep-lien")).slice(12))); } catch (e) { return; } var p = x.l[0], o = p && p[0] !== "c" && objets(p[1]); if (o && o.length) { var la = o.some(estLa); a.setAttribute("aria-expanded", la ? "true" : "false"); a.classList.toggle("mepp-ouvert", la); } });
  }
  if (edition()) { tous(".mepp-parti").forEach(function (e) { e.classList.remove("mepp-parti"); }); tous(".mepp-ouvert").forEach(function (e) { e.classList.remove("mepp-ouvert"); e.removeAttribute("aria-expanded"); }); }
  else if (doc.querySelector('[href^="#mep-montre="],[data-mep-lien^="#mep-montre="]')) {
    if (!doc.getElementById("mepp-parti")) { var st = doc.createElement("style"); st.id = "mepp-parti"; st.textContent = "html:not(#_):not(#_) .mepp-parti{display:none!important}"; doc.head.appendChild(st); }
    if (!M.souv) { M.souv = 1; ["2", "1"].forEach(function (k) { var x = souvenirs(k); for (var s in x) objets(s).forEach(function (e) { e.__meppClic = !!x[s]; if (!regleeDe(e)) pose(e, !!x[s], "mepp-parti"); }); }); if (M.juge) M.juge(); recale(); }
    etats();
  }

  /* ----- les liens qui font quelque chose ----- */
  if (M.gestes) return; M.gestes = 1;
  var ouverts = [];                    // ce qui se referme d'un clic ailleurs : { l : les objets, e : ce qui les a ouverts, s : leurs noms }
  function referme(ev) { ouverts = ouverts.filter(function (o) { if (ev && (o.e.contains(ev.target) || o.l.some(function (x) { return x.contains(ev.target); }))) return true; o.s.forEach(function (s) { montre(s, "c"); }); etats(); return false; }); }
  function hautFixe() { var h = 0; tous("header,nav,mep-s,mep-a").forEach(function (e) { var p = win.getComputedStyle(e).position, q = (p === "fixed" || p === "sticky") && e.getBoundingClientRect(); if (q && q.width > win.innerWidth * 0.6 && q.top <= 1 && q.height < win.innerHeight * 0.4) h = Math.max(h, q.bottom); }); return h; }      // un en-tête qui reste en haut de l'écran cacherait le début de l'objet
  function descend(e, milieu) { if (!e) return; var q = e.getBoundingClientRect(), y = win.pageYOffset + q.top - (milieu && q.height < win.innerHeight ? (win.innerHeight - q.height) / 2 : hautFixe() + 16); win.scrollTo({ top: Math.max(0, y), behavior: win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }
  function bulle(t, e) {
    var b = doc.createElement("mep-p"), q = e.getBoundingClientRect(); b.setAttribute("role", "status"); b.textContent = t;
    b.style.cssText = "position:fixed;z-index:2147483600;left:" + borne(q.left + q.width / 2, 80, win.innerWidth - 80) + "px;top:" + (q.top > 60 ? q.top - 12 : q.bottom + 44) + "px;transform:translate(-50%,-100%);padding:8px 14px;border-radius:8px;background:#14121c;color:#fff;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 6px 24px #0006;transition:opacity .3s;pointer-events:none;white-space:nowrap";
    doc.body.appendChild(b); win.setTimeout(function () { b.style.opacity = "0"; win.setTimeout(function () { b.remove(); }, 350); }, 1500);
  }
  function copie(t, e, mot) {
    var ok = function () { bulle(mot || "Copié", e); }, vieux = function () { var x = doc.createElement("textarea"); x.value = t; x.style.cssText = "position:fixed;opacity:0"; doc.body.appendChild(x); x.select(); try { if (doc.execCommand("copy")) ok(); } catch (er) {} x.remove(); };
    if (win.navigator.clipboard && win.navigator.clipboard.writeText) win.navigator.clipboard.writeText(t).then(ok, vieux); else vieux();
  }
  var GESTES = {
    montre: function (v, e) {
      var x = lisMontre(v), vus = [], noms = []; x.l.forEach(function (p) { if (montre(p[1], p[0])) { vus = vus.concat(objets(p[1])); noms.push(p[1]); } });
      ouverts = ouverts.filter(function (o) { return o.e !== e; }); if (/h/.test(x.o) && vus.length) ouverts.push({ l: vus, e: e, s: noms });
      var k = (/[12]/.exec(x.o) || [])[0], g = k && garde(k); if (g) try { var m = souvenirs(k); x.l.forEach(function (p) { var o = objets(p[1])[0]; if (o) m[p[1]] = estLa(o) ? 1 : 0; }); g.setItem("mepp-clics", JSON.stringify(m)); } catch (er) {}
      if (/v/.test(x.o) && vus[0]) { var q = vus[0].getBoundingClientRect(); if (q.top < hautFixe() || q.bottom > win.innerHeight) descend(vus[0], q.height < win.innerHeight * 0.8); } etats();
    },
    va: function (v) { var p = String(v).split(";"); descend(objets(p.slice(1).join(";"))[0], p[0] === "m"); },
    copie: function (v, e) { copie(v, e); },
    adresse: function (v, e) { copie(win.location.href.split("#")[0], e, "Lien copié"); },
    partage: function (v, e) { var u = win.location.href.split("#")[0]; if (win.navigator.share) promis(win.navigator.share({ title: doc.title, url: u })); else copie(u, e, "Lien copié"); },
    imprime: function () { win.print(); },
    retour: function () { if (win.history.length > 1) win.history.back(); else win.location.href = "./"; },
    plein: function () { var d = doc.fullscreenElement || doc.webkitFullscreenElement, r = doc.documentElement; if (d) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); else if (r.requestFullscreen || r.webkitRequestFullscreen) promis((r.requestFullscreen || r.webkitRequestFullscreen).call(r)); },
    hasard: function (v) { var l = v.split("|").filter(function (x) { return x && !/^\s*(javascript|data|vbscript):/i.test(x) && new URL(x, win.location.href).pathname !== win.location.pathname; }); if (l.length) win.location.href = l[Math.floor(Math.random() * l.length)]; },
    video: function (v) { var x = null; try { x = doc.querySelector(v); } catch (er) {} if (x && x.tagName !== "VIDEO") x = x.querySelector("video"); if (!x) return; if (x.paused) { x.muted = false; var p = x.play(); if (p && p.catch) p.catch(function () { x.muted = true; promis(x.play()); }); var q = x.getBoundingClientRect(); if (q.bottom < 0 || q.top > win.innerHeight) x.scrollIntoView({ behavior: "smooth", block: "center" }); } else x.pause(); },
  };
  doc.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && ouverts.length && !edition()) referme(null); });
  doc.addEventListener("click", function (ev) {
    if (edition() || !ev.target.closest) return; if (ouverts.length) referme(ev); var e = ev.target.closest('a[href^="#mep-"],[data-mep-lien^="#mep-"]'); if (!e) return;
    var m = /^#mep-([a-z]+)(?:=([\s\S]*))?$/.exec(e.getAttribute("href") || e.getAttribute("data-mep-lien") || ""); if (!m || !GESTES[m[1]]) return;
    var v = m[2] || ""; try { v = decodeURIComponent(v); } catch (er) {} ev.preventDefault(); ev.stopPropagation(); GESTES[m[1]](v, e);
  }, true);
}
