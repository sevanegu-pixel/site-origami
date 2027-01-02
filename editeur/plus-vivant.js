/* Origami Atelier : ce que les réglages de plus-medias.js demandent au navigateur du visiteur. Sert au site (collé par mep.py dans les seules pages qui en ont
   besoin) et à l'éditeur ; applique.js l'appelle après avoir posé la page, autant de fois qu'on veut.
     data-mepp-v      une vidéo : sa vitesse, son extrait, quand elle joue, ses boutons           data-mepp-2      la seconde image d'une image du site
     data-mepp-loupe  une loupe sous la souris                                                   href="#mep-…"    un lien qui fait quelque chose : copier, partager, imprimer…
   Dans l'éditeur (html.mep-edit), rien ne part tout seul. */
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

  /* ----- les liens qui font quelque chose ----- */
  if (M.gestes) return; M.gestes = 1;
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
    copie: function (v, e) { copie(v, e); },
    adresse: function (v, e) { copie(win.location.href.split("#")[0], e, "Lien copié"); },
    partage: function (v, e) { var u = win.location.href.split("#")[0]; if (win.navigator.share) promis(win.navigator.share({ title: doc.title, url: u })); else copie(u, e, "Lien copié"); },
    imprime: function () { win.print(); },
    retour: function () { if (win.history.length > 1) win.history.back(); else win.location.href = "./"; },
    plein: function () { var d = doc.fullscreenElement || doc.webkitFullscreenElement, r = doc.documentElement; if (d) (doc.exitFullscreen || doc.webkitExitFullscreen).call(doc); else if (r.requestFullscreen || r.webkitRequestFullscreen) promis((r.requestFullscreen || r.webkitRequestFullscreen).call(r)); },
    hasard: function (v) { var l = v.split("|").filter(function (x) { return x && !/^\s*(javascript|data|vbscript):/i.test(x) && new URL(x, win.location.href).pathname !== win.location.pathname; }); if (l.length) win.location.href = l[Math.floor(Math.random() * l.length)]; },
    video: function (v) { var x = null; try { x = doc.querySelector(v); } catch (er) {} if (x && x.tagName !== "VIDEO") x = x.querySelector("video"); if (!x) return; if (x.paused) { x.muted = false; var p = x.play(); if (p && p.catch) p.catch(function () { x.muted = true; promis(x.play()); }); var q = x.getBoundingClientRect(); if (q.bottom < 0 || q.top > win.innerHeight) x.scrollIntoView({ behavior: "smooth", block: "center" }); } else x.pause(); },
  };
  doc.addEventListener("click", function (ev) {
    if (edition() || !ev.target.closest) return; var e = ev.target.closest('a[href^="#mep-"],[data-mep-lien^="#mep-"]'); if (!e) return;
    var m = /^#mep-([a-z]+)(?:=([\s\S]*))?$/.exec(e.getAttribute("href") || e.getAttribute("data-mep-lien") || ""); if (!m || !GESTES[m[1]]) return;
    var v = m[2] || ""; try { v = decodeURIComponent(v); } catch (er) {} ev.preventDefault(); ev.stopPropagation(); GESTES[m[1]](v, e);
  }, true);
}
