/* Fait vivre les éléments ajoutés dans l'éditeur (diaporama, agrandissement des photos, menu de téléphone, onglets,
   accordéon, compte à rebours, formulaire, bandeau défilant, partage…), les animations et les fenêtres surgissantes.
   Sert au site (collé par mep.py dans les pages qui en ont besoin) et à l'éditeur. mepApplique l'appelle après avoir posé
   les ajouts ; on peut la relancer autant de fois qu'on veut : un élément déjà en marche n'est pas refait.
   Dans l'éditeur (html.mep-edit), rien ne part tout seul et rien ne s'ouvre par-dessus la page. */
/* L'ouverture de la page (le logo sur son fond, « .loader » dans les gabarits) la couvre-t-elle encore ? Les arrivées attendent qu'on les voie, dix secondes au plus. */
function mepCouverte(doc) {
  var win = doc.defaultView, L = doc.querySelectorAll(".loader,[data-mep-ouverture]"), i, c, r;
  if (win.performance.now() > 10000) return false;
  for (i = 0; i < L.length; i++) {
    c = win.getComputedStyle(L[i]); if (c.display === "none" || c.visibility === "hidden" || +c.opacity < 0.5 || /inset\([^)]*100%/.test(c.clipPath || "")) continue;
    r = L[i].getBoundingClientRect(); if (r.width >= win.innerWidth * 0.9 && r.top < win.innerHeight * 0.4 && r.bottom > win.innerHeight * 0.6) return true;
  }
  return false;
}
/* Safari donne à un objet qui bouge une image de la taille de sa boîte, et perd l'encre qui en sort : la boucle d'un grand T, la queue d'un y, dans une police
   manuscrite. Un contour invisible agrandit cette image sans rien déplacer. Rend de quoi l'ôter, ou rien s'il n'y avait rien à faire. (Lettre par lettre : encre, anime-texte.js) */
function mepEncre(doc, el) {
  var win = doc.defaultView, m = 0, i = 0, vus = {}, n, w, c; if (!el || el.style.outline || !/Apple/.test(win.navigator.vendor || "") || !/^(none|auto)?$/.test(win.getComputedStyle(el).outlineStyle)) return null;
  w = doc.createTreeWalker(el, 4); try { c = doc.createElement("canvas").getContext("2d"); } catch (e) {} if (!c) return null;
  while (i < 60 && (n = w.nextNode())) {
    var p = n.parentElement, t = n.data.trim(), s, f, lh; if (!t || !p || /^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.tagName)) continue; i++; s = win.getComputedStyle(p); f = [s.fontStyle, s.fontWeight, s.fontSize, s.fontFamily].join(" "); c.font = f; lh = parseFloat(s.lineHeight);
    (s.textTransform === "uppercase" ? t.toLocaleUpperCase() : t).slice(0, 400).split("").forEach(function (z) { if (vus[f + z]) return; vus[f + z] = 1; var x = c.measureText(z), A = x.fontBoundingBoxAscent, B = x.fontBoundingBoxDescent, d = A == null || !lh ? 0 : (lh - A - B) / 2; m = Math.max(m, x.actualBoundingBoxLeft, x.actualBoundingBoxRight - x.width, A == null ? 0 : x.actualBoundingBoxAscent - A - d, B == null ? 0 : x.actualBoundingBoxDescent - B - d); });
  }
  if (!(m >= 1)) return null; el.style.outline = Math.ceil(m + 1) + "px solid transparent"; return function () { el.style.outline = ""; };
}
function mepVit(doc) {
  var win = doc.defaultView;
  var tous = function (r, s) { return [].slice.call(r.querySelectorAll(s)); };
  var edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
  var borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var miens = function (r, s) { var h = r.closest("mep-a"); return tous(r, s).filter(function (x) { return x.closest("mep-a") === h; }); };      // les parties d'un module, sans celles des modules posés dans ses zones

  /* ----- une image en grand, par-dessus la page ----- */
  function visionneuse(liste, i, depuis) {
    var o = doc.createElement("mep-o"), avant = doc.documentElement.style.overflow, x0 = null;
    o.className = "mepw-vis"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Image agrandie");
    if (depuis && depuis.style) o.style.cssText = depuis.style.cssText;
    var vx = depuis && depuis.getAttribute ? depuis.getAttribute("data-vx") || "" : ""; if (vx) o.setAttribute("data-vx", vx);      // ce qu'on y montre (mod-galerie.js)
    o.innerHTML = '<span class="n"></span><span class="c"><img alt=""></span><p></p><button type="button" class="f" aria-label="Fermer">×</button>'
      + (liste.length > 1 ? '<button type="button" class="p" aria-label="Image précédente">‹</button><button type="button" class="s" aria-label="Image suivante">›</button>' : "");
    var img = o.querySelector("img"), p = o.querySelector("p"), n = o.querySelector(".n"), vigs = null;
    if (/vig/.test(vx) && liste.length > 1) { vigs = doc.createElement("div"); vigs.className = "v"; liste.forEach(function (x, k) { var b = doc.createElement("button"), m = doc.createElement("img"); b.type = "button"; b.setAttribute("aria-label", "Image " + (k + 1)); m.alt = ""; m.src = x.src; b.appendChild(m); b.addEventListener("click", function (ev) { ev.stopPropagation(); va(k); }); vigs.appendChild(b); }); o.appendChild(vigs); }
    var c = o.querySelector(".c"), cadre = function () {      // une image recadrée pour le plein écran : son cadre prend la place qu'elle aurait eue entière
      var v = cadrage(liste[i].cag), m = v && mesure(v, img);
      if (v) c.setAttribute("data-r", ""); else c.removeAttribute("data-r");
      c.style.cssText = m ? "aspect-ratio:" + v.r + ";width:" + m : "";
      img.style.cssText = v ? "object-position:" + v.p + ";transform-origin:" + v.p + ";scale:" + v.z : "";
    };
    img.addEventListener("load", cadre);
    var va = function (k) {
      i = (k + liste.length) % liste.length;
      img.src = liste[i].src; img.alt = liste[i].alt || ""; cadre();
      p.textContent = liste[i].leg || ""; p.style.display = liste[i].leg ? "" : "none";
      n.textContent = liste.length > 1 ? (i + 1) + " / " + liste.length : "";
      if (vigs) { tous(vigs, "button").forEach(function (b, j) { b.classList.toggle("on", j === i); }); var b = vigs.children[i]; vigs.scrollLeft = b.offsetLeft - (vigs.clientWidth - b.offsetWidth) / 2; }
    };
    var touche = function (ev) {
      if (ev.key === "Escape") ferme(); else if (ev.key === "ArrowRight") va(i + 1); else if (ev.key === "ArrowLeft") va(i - 1); else return;
      ev.preventDefault();
    };
    var ferme = function () { o.remove(); doc.removeEventListener("keydown", touche, true); doc.documentElement.style.overflow = avant; };
    o.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t === o || t.className === "f" || t === p) ferme();
      else if (t.className === "p") va(i - 1);
      else if (t.className === "s" || (t === img && liste.length > 1)) va(i + 1);
    });
    o.addEventListener("touchstart", function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    o.addEventListener("touchend", function (ev) { if (x0 == null) return; var d = ev.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50 && liste.length > 1) va(i + (d < 0 ? 1 : -1)); });
    doc.addEventListener("keydown", touche, true);
    doc.documentElement.style.overflow = "hidden";
    va(i); doc.body.appendChild(o); o.querySelector(".f").focus();
  }
  var grande = function (img) { return img.getAttribute("data-autre") || img.getAttribute("data-grand") || img.currentSrc || img.src; };
  /* Le cadrage d'une image ouverte en grand, écrit « x y zoom format » par l'éditeur. */
  function cadrage(t) {
    var v = String(t || "").split(" ").map(parseFloat);
    return v.length === 4 && v.every(isFinite) && v[2] > 0 && v[3] > 0 ? { x: v[0], y: v[1], z: v[2], r: v[3], p: v[0] + "% " + v[1] + "%" } : null;
  }
  function mesure(v, im) {               // sa largeur : ce que l'écran permet, sans étirer la part gardée à plus du double de ses vrais pixels
    var l = "92vw,calc(84vh*" + v.r + ")", w = im.naturalWidth, h = im.naturalHeight;
    if (w && h) l += "," + Math.round(2 * Math.min(w, h * v.r) / v.z) + "px";
    return "min(" + l + ")";
  }
  /* Les galeries du gabarit ouvrent elles-mêmes leurs images en grand (l'adresse est dans « data-full »). Quand une de leurs images a été
     changée ou recadrée pour le plein écran dans l'éditeur, on suit ce que leur script montre, et on y met la bonne image, avec son cadrage. */
  function grandesDuSite() {
    if (doc.__mwGrandes || !win.MutationObserver || !doc.querySelector("[data-full] [data-mep-cag],[data-full] [data-mep-full]")) return;
    doc.__mwGrandes = 1;
    var pose = function (li, im) {
      var v = im && cadrage(im.getAttribute("data-mep-cag"));
      if (li.__mwAvant != null) { li.style.cssText = li.__mwAvant; li.__mwAvant = null; }
      if (!v) return;
      li.__mwAvant = li.style.cssText;
      var k = 1 - 1 / v.z, f = function (n) { return (n * k).toFixed(3) + "%"; }, d = function (n) { return ((1 - v.z) * (n - 50)).toFixed(3) + "%"; };
      var regle = function (n, t) { li.style.setProperty(n, t, "important"); };
      regle("width", mesure(v, li)); regle("height", "auto"); regle("max-width", "none"); regle("max-height", "none"); regle("aspect-ratio", String(v.r)); regle("object-fit", "cover"); regle("object-position", v.p);
      if (v.z !== 1) { regle("transform", "translate(" + d(v.x) + "," + d(v.y) + ") scale(" + v.z + ")"); regle("clip-path", "inset(" + [f(v.y), f(100 - v.x), f(100 - v.y), f(v.x)].join(" ") + ")"); }
    };
    new win.MutationObserver(function (l) {
      l.forEach(function (m) {
        var li = m.target, src = li.getAttribute("src");
        if (li.tagName !== "IMG" || li.closest("[data-full],mep-a,mep-o") || li.__mwPose === src) { if (li.tagName === "IMG") li.__mwPose = null; return; }
        var l2 = src ? tous(doc, "[data-full]").filter(function (x) { return x.tagName !== "IMG" && x.getAttribute("data-full") === src; }) : [], b = l2.indexOf(doc.__mwClic) >= 0 ? doc.__mwClic : l2[0], im = b && b.querySelector("img"), full = im && im.getAttribute("data-mep-full");
        if (full && full !== src) { li.__mwPose = full; li.setAttribute("src", full); }
        pose(li, im);
        if (im && im.hasAttribute("data-mep-cag") && !li.complete) li.addEventListener("load", function () { if (li.__mwAvant != null) pose(li, im); }, { once: true });
      });
    }).observe(doc.body, { attributes: true, attributeFilter: ["src"], subtree: true });
  }

  /* Une photo retirée d'une galerie du gabarit (data-mep-ote) y reste, cachée. Le script du gabarit fait défiler en grand toutes les photos de la
     galerie où l'on clique, et la montrerait : le temps de ce clic, elle n'y est donc plus. */
  function sansRetirees() {
    if (doc.__mwOtees || !doc.querySelector("[data-full]")) return;
    doc.__mwOtees = 1;
    var hors = [], remet = function () { while (hors.length) { var x = hors.pop(); x[0].insertBefore(x[1], x[2]); } };
    win.addEventListener("click", function (ev) {
      var g = ev.target.closest && ev.target.closest("[data-full]"), z = g && g.parentElement && (g.parentElement.parentElement || g.parentElement);
      if (!z || edition()) return;
      remet(); doc.__mwClic = g;
      tous(z, "[data-mep-ote]").forEach(function (x) { if (!x.contains(g) && x.parentNode && (x.hasAttribute("data-full") || x.querySelector("[data-full]"))) { hors.push([x.parentNode, x, x.nextSibling]); x.remove(); } });
      if (hors.length) setTimeout(remet, 0);
    }, true);
    win.addEventListener("click", remet);
  }

  /* ----- tableau : ranger les lignes, chercher, « Voir plus » (mod-tableau.js) ----- */
  var MOIS = "janv|fevr|mars|avri|mai|juin|juil|aout|sept|octo|nove|dece".split("|");
  var nu = function (t) { t = String(t || "").toLowerCase(); return (t.normalize ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : t).replace(/\s+/g, " ").trim(); };
  function valeur(t) {                    // ce qu'une case vaut pour se ranger : une date, un nombre, sinon ses mots
    var s = nu(t), m = /(\d{1,2})(?:er)?\s*(janv|fevr?|mars|avr|mai|juin|juil|aout|sept?|oct|nov|dec)[a-z.]*\s*(\d{4})?(?:\D+(\d{1,2})\s*[h:]\s*(\d{2})?)?/.exec(s), d = /^(?:[a-z]+\.? )?(\d{1,2})([.\/])(\d{1,2})(?:[.\/](\d{2,4})?(?!\d)|$)/.exec(s), i, h;
    if (m) { for (i = 0; i < 12; i++) if (MOIS[i].indexOf(m[2].slice(0, 3)) === 0 && (m[2].slice(0, 3) !== "jui" || MOIS[i].slice(0, 4) === m[2].slice(0, 4))) break; return ((+m[3] || 0) * 10000 + (i + 1) * 100 + +m[1]) + ((+m[4] || 0) * 60 + (+m[5] || 0)) / 1e4; }
    if (d && +d[3] && +d[3] < 13 && +d[1] < 32 && (d[4] || d[2] === "/" || /^[a-z]|[.]$/.test(s)) && !/^(chf|fr|eur)/.test(s)) return (d[4] ? (d[4].length < 3 ? 2000 : 0) + +d[4] : 0) * 10000 + +d[3] * 100 + +d[1];      // « 12.03 » tout seul peut être un prix
    h = /^(\d{1,2})\s*[h:]\s*(\d{2})?$/.exec(s); if (h) return +h[1] * 60 + (+h[2] || 0);
    m = /-?\d[\d\s'’\u202f]*(?:[.,]\d+)?/.exec(s); if (m && s.replace(m[0], "").replace(/chf|francs?|fr\.?|euros?|eur|€|%|\.?-+|places?|[\s.]/g, "") === "") return parseFloat(m[0].replace(/[\s'’\u202f]/g, "").replace(",", "."));
    return s;
  }
  function tableau(r, etat) {
    var t = r.querySelector(".mepw-tab-d>table"), corps = t && t.tBodies[0], suite = miens(r, ".mepw-plus>button")[0]; if (!corps) return;
    if (edition()) {      // dans l'appli, il se trie et se cherche en « Naviguer » (passeMode, editeur.js) ; en « Modifier », « Voir plus » montre tout, pour écrire dans ces lignes
      var ouvre = function () { r.classList.toggle("mepw-tout", !!etat.tout); }; ouvre(); r.__mwSuit = ouvre; r.__mwMode = function () { if (!edition()) { etat.tout = false; ouvre(); r.__mwSuit = null; tableau(r, etat); } };
      if (suite) suite.addEventListener("click", function () { if (edition()) { etat.tout = true; ouvre(); hauteurs(); } }); return;
    }
    var L = [].slice.call(corps.rows), q = miens(r, ".mepw-tab-q")[0], plus = miens(r, ".mepw-plus>button")[0], pas = parseInt(r.getAttribute("data-max"), 10) || 0, montres = pas;
    var rang = function () { return [].slice.call(corps.rows); }, suit = function () {      // combien on en montre : en cherchant, tout ce qui convient
      var mots = q ? nu(q.value).split(" ").filter(Boolean) : [], n = 0; if (edition()) return;
      rang().forEach(function (l) { var s = nu(l.textContent), ok = mots.every(function (m) { return s.indexOf(m) >= 0; }); l.classList.toggle("mepw-hors", !ok); if (pas) l.classList.toggle("mepw-sup", ok && !mots.length && n >= montres); if (ok) n++; });
      if (pas) r.classList.toggle("mepw-tout", !!mots.length || montres >= L.length); hauteurs();
    };
    if (q) q.addEventListener("input", suit);
    if (plus) plus.addEventListener("click", function () { if (edition()) { etat.tout = true; r.__mwSuit(); hauteurs(); return; } montres += pas; suit(); });
    r.__mwSuit = function () { if (edition()) r.classList.toggle("mepw-tout", !!etat.tout); };
    r.__mwMode = function () {      // l'appli change de mode : ses lignes dans leur ordre, comme à l'arrivée
      if (q) q.value = ""; montres = pas; etat.tout = false; r.classList.remove("mepw-tout"); if (t.tHead) [].forEach.call(t.tHead.rows[0].cells, function (x) { x.removeAttribute("aria-sort"); });
      L.forEach(function (l, i) { if (l.parentNode === corps) corps.appendChild(l); l.classList.remove("mepw-hors"); if (pas) l.classList.toggle("mepw-sup", i >= pas); });
    };
    if (q || plus) { var h0 = 0, large = 0, pose = function () { if (large !== r.offsetWidth && !(q && q.value) && montres === pas) { large = r.offsetWidth; h0 = r.parentNode.offsetHeight; } }; pose(); r.__mwNu = function () { pose(); return !(q && q.value) && montres === pas || !h0 ? null : h0; }; }
    if (r.hasAttribute("data-tri") && t.tHead) [].forEach.call(t.tHead.rows[0].cells, function (th, c) {
      var va = function () {
        if (edition()) return; var sens = th.getAttribute("aria-sort") === "ascending" ? -1 : 1; [].forEach.call(th.parentNode.cells, function (x) { x.removeAttribute("aria-sort"); }); th.setAttribute("aria-sort", sens > 0 ? "ascending" : "descending");
        rang().map(function (l, i) { return [valeur(l.cells[c] ? l.cells[c].textContent : ""), i, l]; }).sort(function (a, b) {
          var x = a[0], y = b[0], vx = x === "", vy = y === "", k; if (vx || vy) return vx && vy ? a[1] - b[1] : vx ? 1 : -1;      // les cases vides à la fin
          k = typeof x === "number" && typeof y === "number" ? x - y : typeof x === "number" ? -1 : typeof y === "number" ? 1 : x < y ? -1 : x > y ? 1 : 0; return k * sens || a[1] - b[1];
        }).forEach(function (x) { corps.appendChild(x[2]); }); suit();
      };
      th.tabIndex = 0; th.addEventListener("click", function (ev) { if (!ev.target.closest("a,button,input")) va(); }); th.addEventListener("keydown", function (ev) { if (ev.target === th && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); va(); } });
    });
  }

  /* ----- galerie, ce qu'elle a de plus (mod-galerie.js) : rangées remplies, bande sans fin, « Voir plus », tri par catégorie ----- */
  function galeriePlus(r, piste, ims, tout, mode, etat) {
    if (mode === "rangs") ims.forEach(function (f) {      // la forme de chaque image fait sa place dans la rangée
      var im = f.querySelector("img"), met = function () { if (im.naturalWidth && im.naturalHeight && !f.__mwQ) f.style.setProperty("--mw-q", (im.naturalWidth / im.naturalHeight).toFixed(4)); };
      f.__mwQ = !!f.style.getPropertyValue("--mw-q"); if (im.complete) met(); im.addEventListener("load", met);
    });
    if (mode === "sansfin") {
      var vite = function () { var l = piste.scrollWidth / 2; if (l > 0) r.style.setProperty("--mw-d", Math.max(3, l / (parseFloat(r.getAttribute("data-v")) || 50)).toFixed(1) + "s"); };
      tout.forEach(function (f) { var im = f.querySelector("img"); if (im.loading === "lazy") im.loading = "eager"; if (!im.complete) im.addEventListener("load", vite); }); vite(); r.__mwCale = vite;
      if (edition()) piste.style.animationPlayState = "paused";
    }
    var plus = miens(r, ".mepw-plus>button")[0], barre = miens(r, ".mepw-tri")[0], pas = parseInt(r.getAttribute("data-max"), 10) || 0, vus = function () { hauteurs(); if (doc.__mepE && doc.__mepE.mesure) doc.__mepE.mesure(); };
    if (plus) plus.addEventListener("click", function () {
      var l = ims.filter(function (f) { return f.classList.contains("mepw-sup") && !f.classList.contains("mepw-hors"); }); l.slice(0, pas || l.length).forEach(function (f) { f.classList.remove("mepw-sup"); f.__mwSup = 1; });
      if (l.length <= (pas || l.length)) r.classList.add("mepw-tout"); vus();
    });
    if (plus) {      // dans l'appli : elle reste dépliée pendant qu'on y écrit, et se replie en changeant de mode
      r.__mwSuit = function () { if (!edition() || !etat.sup) return; ims.forEach(function (f, k) { if (k < etat.sup && f.classList.contains("mepw-sup")) { f.classList.remove("mepw-sup"); f.__mwSup = 1; } }); if (etat.sup >= ims.length) r.classList.add("mepw-tout"); }; r.__mwSuit();
      plus.addEventListener("click", function () { etat.sup = ims.filter(function (f) { return !f.classList.contains("mepw-sup"); }).length; });
      r.__mwMode = function () { etat.sup = 0; ims.forEach(function (f) { if (f.__mwSup) { f.__mwSup = 0; f.classList.add("mepw-sup"); } }); r.classList.remove("mepw-tout"); };
    }
    if (barre) barre.addEventListener("click", function (ev) {
      var b = ev.target.closest("button"), c; if (!b || b.parentNode !== barre) return; c = b.getAttribute("data-c"); etat.c = c;
      tous(barre, "button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      ims.forEach(function (f) { f.classList.toggle("mepw-hors", !!c && (" " + (f.getAttribute("data-cat") || "") + " ").indexOf(" " + c + " ") < 0); }); r.classList.toggle("mepw-trie", !!c); vus();
    });
    if (barre && etat.c) tous(barre, "button").forEach(function (b) { if (b.getAttribute("data-c") === etat.c) b.click(); });
    if (plus || barre) r.__mwNu = function () {      // pour « pousser ce qui est dessous » (ecart) : sa hauteur comme à l'arrivée sur la page
      var h = ims.filter(function (f) { return f.classList.contains("mepw-hors"); }), s = ims.filter(function (f) { return f.__mwSup; }), t = r.classList.contains("mepw-tout"), v;
      if (!h.length && !s.length) return null;
      h.forEach(function (f) { f.classList.remove("mepw-hors"); }); s.forEach(function (f) { f.classList.add("mepw-sup"); }); r.classList.remove("mepw-tout"); v = r.parentNode.offsetHeight;
      h.forEach(function (f) { f.classList.add("mepw-hors"); }); s.forEach(function (f) { f.classList.remove("mepw-sup"); }); if (t) r.classList.add("mepw-tout"); return v;
    };
  }

  /* ----- galerie : agrandissement, diaporama, bande qui défile ----- */
  function galerie(r, etat) {
    var piste = r.querySelector(".mepw-piste"), mode = r.getAttribute("data-mode"), fx = r.getAttribute("data-fx");
    if (r.hasAttribute("data-hasard") && piste && !edition()) {      // un autre ordre à chaque visite ; les vignettes suivent
      var L = tous(piste, ".mepw-im:not(.mepw-dbl)"), b0 = r.querySelector(".mepw-vigs"), V = b0 ? tous(b0, "button") : [], sup = L.map(function (f) { return f.classList.contains("mepw-sup"); }), ordre = L.map(function (f, k) { return [Math.random(), k]; }).sort(function (a, b) { return a[0] - b[0]; });
      ordre.slice().reverse().forEach(function (o, j) { var k = ordre.length - 1 - j; L[o[1]].classList.toggle("mepw-sup", sup[k]); piste.insertBefore(L[o[1]], piste.firstChild); if (V[o[1]]) b0.insertBefore(V[o[1]], b0.firstChild); });
      tous(piste, ".mepw-dbl").forEach(function (f, j) { var m = L[ordre[j % L.length][1]].cloneNode(true); m.classList.add("mepw-dbl"); m.setAttribute("aria-hidden", "true"); piste.replaceChild(m, f); });
    }
    var tout = tous(r, ".mepw-im"), ims = tout.filter(function (f) { return !f.classList.contains("mepw-dbl"); }), n = ims.length;      // mepw-dbl : les doubles de la bande sans fin
    if (!piste || !n) return;
    galeriePlus(r, piste, ims, tout, mode, etat);
    if (r.getAttribute("data-clic") === "agrandir") {
      var liste = ims.map(function (f) { var im = f.querySelector("img"); return { src: grande(im), alt: im.alt, leg: im.getAttribute("data-leg") || "", cag: im.getAttribute("data-cag") }; });
      tout.forEach(function (f, k) { f.querySelector(".mepw-cadre").addEventListener("click", function (ev) { if (edition()) return; ev.preventDefault(); if (fx === "cover" && !f.classList.contains("on")) return; var vus = ims.map(function (x, j) { return j; }).filter(function (j) { return !ims[j].classList.contains("mepw-hors"); }); visionneuse(vus.map(function (j) { return liste[j]; }), Math.max(0, vus.indexOf(k % n)), r); }); });
    }
    if (mode !== "diapo" && mode !== "bande") return;
    r.classList.add("mepw-js");
    var fondu = r.getAttribute("data-effet") === "fondu", boucle = r.getAttribute("data-boucle") !== "0", i = 0, attente = 0, dessus = false;
    var points = r.querySelector(".mepw-points"), cpt = r.querySelector(".mepw-cpt"), prec = r.querySelector(".mepw-prec"), suiv = r.querySelector(".mepw-suiv");
    var bande = r.querySelector(".mepw-vigs"), vigs = bande ? tous(bande, "button") : [];
    var visibles = function () { return fondu ? 1 : Math.max(1, Math.round(parseFloat(win.getComputedStyle(r).getPropertyValue("--mw-vis")) || 1)); };
    var dernier = function () { return Math.max(0, n - visibles()); };
    var marque = function () {
      if (points) {
        var m = dernier() + 1;
        if (points.children.length !== m) { points.innerHTML = ""; for (var k = 0; k < m; k++) { var b = doc.createElement("button"); b.type = "button"; b.setAttribute("data-mepw-nav", ""); b.setAttribute("aria-label", "Image " + (k + 1)); points.appendChild(b); } }
        tous(points, "button").forEach(function (b, k) { b.classList.toggle("on", k === i); });
      }
      vigs.forEach(function (b, k) { b.classList.toggle("on", k === i); });
      if (vigs[i]) {                     // la vignette de l'image montrée reste en vue dans sa bande (sans faire défiler la page)
        var v = vigs[i]; bande.scrollLeft = v.offsetLeft - (bande.clientWidth - v.offsetWidth) / 2; bande.scrollTop = v.offsetTop - (bande.clientHeight - v.offsetHeight) / 2;
      }
      if (cpt) cpt.textContent = (i + 1) + " / " + n;
      if (!boucle) { if (prec) prec.disabled = i <= 0; if (suiv) suiv.disabled = i >= dernier(); }
    };
    var montre = function (k, net) {
      var m = dernier();
      if (k > m) k = boucle ? 0 : m;
      if (k < 0) k = boucle ? m : 0;
      i = etat.i = k;
      if (fondu) {
        if (fx === "pile" || fx === "cover") ims.forEach(function (f, j) {      // à combien d'images de celle qu'on montre
          var e = ((j - i) % n + n) % n; if (fx === "cover" && e > n / 2) e -= n;
          f.style.setProperty("--mw-k", e);
        });
        if (fx && !net) ims.forEach(function (f, j) {      // celle qui s'en va : dessous le temps du passage, ou jetée de côté (pile)
          win.clearTimeout(f.__mwT); f.classList.remove("mepw-parti"); if (j === i || !f.classList.contains("on")) return;
          f.classList.add("mepw-parti"); f.__mwT = win.setTimeout(function () { f.classList.remove("mepw-parti"); }, (parseFloat(win.getComputedStyle(r).getPropertyValue("--mw-fd")) || .8) * (fx === "pile" ? 650 : 1000));
        });
        ims.forEach(function (f, j) { f.classList.toggle("on", j === i); });
      }
      else {
        var x = ims[i].offsetLeft - ims[0].offsetLeft;
        if (piste.scrollTo && !net && !edition()) piste.scrollTo({ left: x, behavior: "smooth" }); else piste.scrollLeft = x;
      }
      marque();
    };
    var choix = 0, choisit = function (k) { choix = Date.now(); montre(k); };      // une image choisie par le visiteur reste au moins une durée entière avant que le défilement automatique reprenne
    if (prec) prec.addEventListener("click", function () { choisit(i - 1); });
    if (suiv) suiv.addEventListener("click", function () { choisit(i + 1); });
    vigs.forEach(function (b, k) { b.addEventListener("click", function () { choisit(k); }); });
    if (fx === "cover") ims.forEach(function (f, k) { f.addEventListener("click", function () { if (k !== i && !edition()) win.setTimeout(function () { choisit(k); }, 0); }); });      // un clic sur une image de côté l'amène devant
    if (points) points.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) choisit([].indexOf.call(points.children, b)); });
    if (!fondu) piste.addEventListener("scroll", function () {      // on a fait glisser la bande au doigt : les points suivent
      win.clearTimeout(attente);
      attente = win.setTimeout(function () {
        var pas = n > 1 ? ims[1].offsetLeft - ims[0].offsetLeft : 0; if (!pas) return;
        var k = borne(Math.round(piste.scrollLeft / pas), 0, dernier());
        if (k !== i) { choix = Date.now(); i = etat.i = k; marque(); }
      }, 120);
    });
    r.addEventListener("keydown", function (ev) { if (ev.key === "ArrowRight") choisit(i + 1); else if (ev.key === "ArrowLeft") choisit(i - 1); });
    r.addEventListener("mouseenter", function () { dessus = true; });
    r.addEventListener("mouseleave", function () { dessus = false; });
    montre(borne(etat.i || 0, 0, dernier()), true);
    r.__mwCale = function () { montre(borne(i, 0, dernier()), true); };
    var duree = parseFloat(r.getAttribute("data-auto")) || 0, pause = r.getAttribute("data-pause") !== "0";
    if (duree > 0 && n > 1) var h = win.setInterval(function () {
      if (!r.isConnected) { win.clearInterval(h); return; }
      if (edition() || doc.hidden || (dessus && pause) || doc.querySelector("mep-o") || Date.now() - choix < duree * 1000) return;
      montre(i + 1);
    }, Math.max(1, duree) * 1000);
    if (win.addEventListener) win.addEventListener("resize", function () { if (r.isConnected) montre(borne(i, 0, dernier()), true); });
  }

  /* ----- vidéo de YouTube ou Vimeo chargée seulement au clic ----- */
  function film(r) {
    var b = r.querySelector(".mepw-film-f");
    if (b) b.addEventListener("click", function () {
      if (edition() || !b.getAttribute("data-src")) return;
      var f = doc.createElement("iframe");
      f.src = b.getAttribute("data-src"); f.title = b.getAttribute("aria-label") || "Vidéo";
      f.setAttribute("allow", "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen");
      f.setAttribute("allowfullscreen", ""); f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      f.__mepAffiche = b;                // pour arrêter le film : l'image de départ reprend sa place (une fenêtre surgissante qu'on ferme)
      r.replaceChild(f, b);
    });
  }

  /* ----- menu : page en cours, sous-menus, volet du bouton ☰ ----- */
  var chemin = function (u) { return u.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, ""); };
  function ici(liens) {
    liens.forEach(function (a) {
      var h = a.getAttribute("href") || "";
      if (!h || h.charAt(0) === "#" || /^(mailto|tel):/.test(h)) return;
      try { var u = new URL(a.href, win.location.href); if (u.origin === win.location.origin && chemin(u) === chemin(win.location) && !u.hash) { a.classList.add("mepw-ici"); a.setAttribute("aria-current", "page"); } } catch (e) {}
    });
  }
  function menu(r, etat) {
    ici(tous(r, "a"));
    var b = r.querySelector(".mepw-burger"), liens = r.querySelector(".mepw-liens"), parents = tous(r, ".mepw-liens>.mepw-parent");
    var replie = function () { parents.forEach(function (li) { li.classList.remove("mepw-ouvert"); }); };
    if (edition()) {                    // dans l'appli, le sous-menu du lien déplié dans le volet de droite reste visible
      var li = liens && etat.menu != null && liens.children[etat.menu];
      if (li && li.classList.contains("mepw-parent")) li.classList.add("mepw-ouvert");
    } else if (parents.length && (r.getAttribute("data-sens") !== "v" || r.hasAttribute("data-sv"))) {
      // Sans souris, rien ne « survole » : le premier appui sur un lien qui a un sous-menu l'ouvre, le deuxième suit le lien.
      parents.forEach(function (li) {
        li.firstElementChild.addEventListener("click", function (ev) {
          if (edition() || !(win.matchMedia && win.matchMedia("(hover: none)").matches) || li.classList.contains("mepw-ouvert")) return;
          ev.preventDefault(); replie(); li.classList.add("mepw-ouvert");
        });
      });
      var dehors = function (ev) { if (!r.isConnected) { doc.removeEventListener("click", dehors, true); return; } if (!r.contains(ev.target)) replie(); };
      doc.addEventListener("click", dehors, true);
    }
    var place = function (li) {           // un grand panneau de sous-liens s'ouvre sous son lien, sans sortir de l'écran
      var p = li.querySelector(".mepw-sous"), N = r.getBoundingClientRect(), l = li.getBoundingClientRect(), k = r.offsetWidth ? N.width / r.offsetWidth : 1, W = doc.documentElement.clientWidth, w = p && p.getBoundingClientRect().width;
      if (w) r.style.setProperty("--mw-sx", Math.round((borne(l.left + l.width / 2 - w / 2, 8, Math.max(8, W - w - 8)) - N.left) / (k || 1)) + "px");
    };
    if (r.hasAttribute("data-sd") && r.getAttribute("data-sens") !== "v") {
      parents.forEach(function (li) { ["mouseenter", "focusin", "click"].forEach(function (n) { li.addEventListener(n, function () { place(li); win.setTimeout(function () { place(li); }, 0); }); }); });
      r.__mwPlace = function () { parents.forEach(function (li) { if (li.classList.contains("mepw-ouvert")) place(li); }); }; r.__mwPlace();
    }
    if (r.hasAttribute("data-sv")) parents.forEach(function (li) {      // un sous-menu ouvert à côté de sa colonne ne descend pas sous l'écran
      var p = li.querySelector(".mepw-sous"), monte = function () { p.style.marginTop = ""; var q = p.getBoundingClientRect(), H = win.innerHeight; if (q.height && q.bottom > H - 8) p.style.marginTop = -Math.max(0, Math.min(q.bottom - H + 8, q.top - 8)) + "px"; };
      if (p) ["mouseenter", "focusin", "click"].forEach(function (n) { li.addEventListener(n, function () { win.setTimeout(monte, 0); }); });
    });
    if (!b || !liens) return;
    r.__mwVolet = function (essai) {      // ouvre le volet ; essai : depuis l'appli, pour le montrer pendant qu'on édite. Rend de quoi le refermer
      if ((edition() && !essai) || doc.querySelector("mep-o.mepw-volet")) return null;
      var o = doc.createElement("mep-o"), avant = doc.documentElement.style.overflow, cs = win.getComputedStyle(r), riche = r.hasAttribute("data-r"), cote = r.getAttribute("data-volet") || "droite";
      o.className = "mepw-volet"; o.style.cssText = r.style.cssText; o.style.fontFamily = cs.fontFamily;
      o.setAttribute("data-cote", cote); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Menu");
      o.innerHTML = '<div><button type="button" class="x" aria-label="Fermer le menu">×</button><ul>' + liens.innerHTML + "</ul></div>";
      if (riche) voletRiche(r, o, b, cote, cs);
      var touche = function (ev) { if (ev.key === "Escape") ferme(); };
      var ferme = function () {
        o.classList.remove("on"); doc.removeEventListener("keydown", touche, true); if (cote !== "coin") doc.documentElement.style.overflow = avant; b.setAttribute("aria-expanded", "false");
        win.setTimeout(function () { o.remove(); }, riche ? 720 : 320);
      };
      o.addEventListener("click", function (ev) { if (ev.target.closest(".mepw-pli")) return; if (ev.target === o || ev.target.closest(".x") || ev.target.closest("a")) ferme(); });
      doc.addEventListener("keydown", touche, true);
      if (cote !== "coin") doc.documentElement.style.overflow = "hidden";
      b.setAttribute("aria-expanded", "true");
      doc.body.appendChild(o);
      o.getBoundingClientRect(); o.classList.add("on");          // le volet glisse en place
      if (!essai) o.querySelector(cote === "coin" ? "a" : ".x").focus();
      return ferme;
    };
    b.addEventListener("click", function () { r.__mwVolet(); });
  }
  /* Le volet d'un menu qui se sert des réglages d'elements-menu.js : son titre, son texte du bas, ses images, son arrivée. */
  function voletRiche(r, o, b, cote, cs) {
    var d = o.firstElementChild, ul = d.querySelector("ul"), q = b.getBoundingClientRect(), W = doc.documentElement.clientWidth, H = win.innerHeight;
    var lis = function () { return [].slice.call(ul.children); };
    o.setAttribute("data-r", ""); ["num", "vd", "vj", "vv", "vq", "vh", "vs"].forEach(function (k) { if (r.hasAttribute("data-" + k)) o.setAttribute("data-" + k, r.getAttribute("data-" + k)); });
    ["letterSpacing", "textTransform", "fontWeight", "fontStyle"].forEach(function (k) { o.style[k] = cs[k]; });
    var mot = function (classe, texte) {      // du texte simple ; une adresse mail, un téléphone ou une adresse de site y deviennent des liens
      var p = doc.createElement("p"); p.className = classe;
      texte.split("\n").forEach(function (l, i) {
        if (i) p.appendChild(doc.createElement("br"));
        l.split(/(https?:\/\/[^\s]+|[\w.+-]+@[\w-]+\.[\w.-]+|\+?\d[\d ().\/-]{8,}\d)/).forEach(function (m, j) {
          if (!m) return; if (j % 2 === 0) { p.appendChild(doc.createTextNode(m)); return; }
          var a = doc.createElement("a"); a.textContent = m.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""); a.href = /^http/.test(m) ? m : m.indexOf("@") > 0 ? "mailto:" + m : "tel:" + m.replace(/[^\d+]/g, ""); p.appendChild(a);
        });
      });
      return p;
    };
    if (r.style.getPropertyValue("--mw-vec")) o.style.setProperty("--mw-ec", r.style.getPropertyValue("--mw-vec")); else o.style.removeProperty("--mw-ec");      // la couleur de l'effet du volet, à part de celle du menu
    if (r.getAttribute("data-vtl")) d.insertBefore(mot("mepw-vtl", r.getAttribute("data-vtl")), ul);
    if (r.getAttribute("data-vp")) d.appendChild(mot("mepw-vp", r.getAttribute("data-vp")));
    if (r.getAttribute("data-vbi")) { var f = doc.createElement("img"); f.className = "mepw-vbi"; f.alt = ""; f.src = r.getAttribute("data-vbi"); d.insertBefore(f, d.firstChild); }
    tous(ul, "img").forEach(function (im) { im.removeAttribute("loading"); });
    if (r.getAttribute("data-vd") === "images") {
      var z = doc.createElement("div"), ims = []; z.className = "mepw-vim"; z.setAttribute("aria-hidden", "true");
      var montre = function (i) { if (!ims[i]) return; ims.forEach(function (x, k) { if (x) x.classList.toggle("on", k === i); }); };
      lis().forEach(function (li, i) {
        var a = li.querySelector("a"), im = a && a.querySelector(".mepw-im"); if (!im) return;
        ims[i] = im.cloneNode(); ims[i].className = ""; z.appendChild(ims[i]);
        ["mouseenter", "focusin"].forEach(function (n) { li.addEventListener(n, function () { montre(i); }); });
      });
      if (z.childElementCount) { d.appendChild(z); win.setTimeout(function () { montre(ims.findIndex(Boolean)); }, 60); } else o.removeAttribute("data-vd");
    }
    if (r.hasAttribute("data-vs")) lis().forEach(function (li) {      // les sous-menus repliés : un « + » les ouvre
      var s = li.querySelector("ul"), a = li.querySelector("a"); if (!s || !a) return;
      var p = doc.createElement("button"); p.type = "button"; p.className = "mepw-pli"; p.setAttribute("aria-label", "Ouvrir le sous-menu"); p.setAttribute("aria-expanded", "false");
      p.addEventListener("click", function () { p.setAttribute("aria-expanded", li.classList.toggle("deplie")); });
      a.insertAdjacentElement("afterend", p);
      if ((a.getAttribute("href") || "#") === "#") a.addEventListener("click", function (ev) { ev.preventDefault(); ev.stopPropagation(); p.click(); });
    });
    if (cote === "bandes") { var bd = doc.createElement("b"); bd.className = "mepw-bd"; bd.innerHTML = "<i></i><i></i><i></i><i></i><i></i><i></i>"; o.insertBefore(bd, d); }
    if (cote === "cercle") { o.style.setProperty("--mx", Math.round(q.left + q.width / 2) + "px"); o.style.setProperty("--my", Math.round(q.top + q.height / 2) + "px"); }
    if (cote === "coin") {                // la petite carte s'ouvre à côté du bouton, du côté où il y a la place
      var droite = q.left + q.width / 2 > W / 2, bas = q.top + q.height / 2 > H / 2, large = Math.min(W - 24, parseFloat(r.style.getPropertyValue("--mw-vl")) || 300);
      d.style[droite ? "right" : "left"] = Math.max(12, Math.min(W - 12 - large, Math.round(droite ? W - q.right : q.left))) + "px"; d.style[bas ? "bottom" : "top"] = Math.max(12, Math.round(bas ? H - q.top + 10 : q.bottom + 10)) + "px";
      d.style.maxHeight = Math.max(200, Math.round(bas ? q.top - 22 : H - q.bottom - 22)) + "px";
      d.style.transformOrigin = (droite ? "100%" : "0") + " " + (bas ? "100%" : "0");
    }
  }

  /* ----- repères : des points (ou des traits, des numéros, des titres) pour aller d'une partie de la page à l'autre, ou la barre de lecture ----- */
  function reperes(r) {
    var sorte = r.getAttribute("data-sorte") || "points", barre = r.querySelector(".mepw-rep-b"), ul = r.querySelector("ul"), parties = [], minute = 0;
    var trouve = function () {
      var P = doc.getElementById("mep-page") || doc.querySelector("main") || doc.body, H = win.innerHeight;
      return [].filter.call(P.querySelectorAll("mep-s,section"), function (s) {
        if (s.closest("header,footer,nav,mep-f,mep-o,mep-a") || (s.parentElement && s.parentElement.closest("mep-s,section"))) return false;
        var b = s.getBoundingClientRect(); return b.width > 0 && b.height > H * 0.28;
      });
    };
    var dits = (r.getAttribute("data-noms") || "").split("\n").map(function (x) { return x.trim(); });
    var titre = function (s, i) {          // le nom choisi, sinon le plus gros texte de la partie
      if (dits[i]) return dits[i];
      var g = null, t = 0; tous(s, "h1,h2,h3,mep-a[data-type=texte]").forEach(function (e) { var x = (e.textContent || "").replace(/\s+/g, " ").trim(), f = parseFloat(win.getComputedStyle(e.querySelector("*") || e).fontSize) || 0; if (x && x.length < 90 && f > t) { t = f; g = x; } });
      return g ? (g.length > 34 ? g.slice(0, 32).replace(/\s+\S*$/, "") + "…" : g) : "Partie " + (i + 1);
    };
    var ou = function () {
      if (!r.isConnected) { win.removeEventListener("scroll", suit); win.removeEventListener("resize", refait); return; }
      if (barre) { var h = doc.documentElement.scrollHeight - win.innerHeight; barre.style.transform = "scaleX(" + (h > 0 ? borne(win.scrollY / h, 0, 1) : 0) + ")"; return; }
      var m = win.innerHeight * 0.45, k = 0; parties.forEach(function (s, i) { if (s.getBoundingClientRect().top <= m) k = i; });
      tous(ul, "a").forEach(function (a, i) { a.classList.toggle("on", i === k); if (i === k) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    };
    var suit = function () { if (!minute) minute = win.requestAnimationFrame(function () { minute = 0; ou(); }); };
    var refait = function () {
      if (barre) { ou(); return; }
      var noms = new Map(), l = trouve().filter(function (s, i) { if (dits[i] === "-") return false; noms.set(s, titre(s, i)); return true; });      // un tiret : cette partie n'a pas de repère
      if (l.length === parties.length && l.every(function (s, i) { return s === parties[i]; })) { ou(); return; }
      parties = l; ul.textContent = "";
      l.forEach(function (s, i) {
        var li = doc.createElement("li"), a = doc.createElement("a"), b = doc.createElement("b"), n = doc.createElement("span"), t = noms.get(s);
        a.href = "#"; a.setAttribute("aria-label", t); b.textContent = sorte === "numeros" ? (i < 9 ? "0" : "") + (i + 1) : ""; n.textContent = t; a.appendChild(b); a.appendChild(n); li.appendChild(a); ul.appendChild(li);
        a.addEventListener("click", function (ev) { ev.preventDefault(); if (!edition()) s.scrollIntoView({ behavior: win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); });
      });
      ou();
    };
    refait(); win.addEventListener("scroll", suit, { passive: true }); win.addEventListener("resize", refait); win.addEventListener("load", refait);
    r.__mwRefait = refait;
  }

  /* ----- formulaire : le message part par la messagerie du visiteur, ou par un service d'envoi ----- */
  function formulaire(f, memo) {
    if (f.classList.contains("mepw-fx") && typeof mepFormulaire === "function") { mepFormulaire(f, doc, memo); if (typeof suitHauteur === "function") suitHauteur(f); return; }      // fait dans le créateur de formulaires (formulaires-vit.js) ; sa section s'allonge avec lui (hauteurs.js)
    var etat = f.querySelector(".mepw-form-etat"), dit = function (t, mal) { if (etat) { etat.textContent = t; etat.classList.toggle("mal", !!mal); } };
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (edition()) return;
      var miel = f.querySelector(".mepw-miel"); if (miel && miel.value) return;                 // un robot a rempli la case cachée
      var d = new win.FormData(f), lignes = [], envoi = f.getAttribute("data-envoi");
      d.forEach(function (v, k) { if (k !== "_miel" && typeof v === "string" && v.trim()) lignes.push(k + " : " + (/\n/.test(v) ? "\n" + v + "\n" : v)); });
      if (envoi === "service") {
        var url = f.getAttribute("action"), bouton = f.querySelector("[type=submit]"), opaque = /^https:\/\/script\.google\.com\//.test(url);
        if (bouton) bouton.disabled = true;
        dit(f.getAttribute("data-attente") || "Envoi en cours…");
        d.delete("_miel");
        win.fetch(url, { method: "POST", body: d, headers: opaque ? {} : { Accept: "application/json" }, mode: opaque ? "no-cors" : "cors" })
          .then(function (rep) { if (!opaque && !rep.ok) throw new Error(rep.status); f.reset(); dit(f.getAttribute("data-merci") || "Merci, votre message est bien parti."); })
          .catch(function () { dit(f.getAttribute("data-erreur") || "Le message n'a pas pu partir. Merci de réessayer ou d'écrire directement.", true); })
          .then(function () { if (bouton) bouton.disabled = false; });
        return;
      }
      var m = "", F = doc.querySelector("script[data-formulaires]"), direct = F && F.getAttribute("data-envoi"); try { m = win.atob(f.getAttribute("data-m") || ""); } catch (e) {}
      if (!m && F) m = F.getAttribute("data-mail") || "";      // un formulaire sans adresse à lui écrit à celle du site (« Réglages du site », Contact)
      if (direct) {              // le site a son script d'envoi (« Réglages du site », Contact) : le message part tout seul et arrive par mail à m
        var b2 = f.querySelector("[type=submit]"), champs = []; if (b2) b2.disabled = true;
        d.forEach(function (v, k) { if (k !== "_miel" && typeof v === "string" && v.trim()) champs.push([k, v]); });
        dit(f.getAttribute("data-attente") || "Envoi en cours…");
        win.fetch(direct, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ formulaire: "atelier", objet: f.getAttribute("data-objet") || "Message depuis le site", a: m, page: win.location.href, champs: champs }) })
          .then(function (rep) { return rep.json(); }).then(function (r) { if (!r || !r.ok) throw new Error("refus"); f.reset(); dit(f.getAttribute("data-merci") || "Merci, votre message est bien parti."); })
          .catch(function () { dit(f.getAttribute("data-erreur") || "Le message n'a pas pu partir. Merci de réessayer" + (m ? ", ou d'écrire à " + m : "") + ".", true); })
          .then(function () { if (b2) b2.disabled = false; });
        return;
      }
      win.location.href = "mailto:" + m + "?subject=" + encodeURIComponent(f.getAttribute("data-objet") || "Message depuis le site") + "&body=" + encodeURIComponent(lignes.join("\n"));
      dit(f.getAttribute("data-merci") || "Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer.");
    });
  }

  /* ----- un panneau (un onglet, un volet d'accordéon) s'ouvre ou se ferme -----
     Ce qui s'y est mis en route pendant qu'il était caché n'avait pas de taille : ses zones, ses diaporamas, ses composants se mesurent à l'ouverture.
     Ce qui y joue se tait quand il se ferme. Chaque objet posé dedans reçoit « mep-montre » ou « mep-cache » : ce qui s'anime peut l'écouter. */
  function seVoit(e) { return e.getClientRects().length > 0 && win.getComputedStyle(e).visibility !== "hidden"; }      // les onglets de même hauteur gardent leur place quand on ne les voit pas
  function panneau(p, ouvert) {
    if (!p) return;
    hauteurs();
    if (ouvert) {
      tous(p, ".mepw").forEach(function (x) { if (x.__mwCale) x.__mwCale(); if (x.__mepCp && x.__mepCp.cache && seVoit(x)) x.__mepCp.refait(); });
      if (doc.__mepE && doc.__mepE.mesure) doc.__mepE.mesure();
      if (doc.__mepE && doc.__mepE.regarde) doc.__mepE.regarde();
    } else {
      tous(p, "video,audio").forEach(function (m) { if (!m.autoplay || !m.muted) try { m.pause(); } catch (e) {} });      // une vidéo muette qui tourne en boucle reprend d'elle-même
      tous(p, "iframe").forEach(function (f) { if (f.__mepAffiche && f.parentNode) f.parentNode.replaceChild(f.__mepAffiche, f); });
    }
    if (typeof win.CustomEvent !== "function") return;
    tous(p, "mep-a").forEach(function (x) { if (!ouvert || seVoit(x)) x.dispatchEvent(new win.CustomEvent(ouvert ? "mep-montre" : "mep-cache")); });
  }

  /* ----- les hauteurs : les zones, et ce qu'un module pousse en s'ouvrant -----
     Une zone est la case d'un module où l'on pose n'importe quel objet (zones.js). Ses objets y sont posés librement : rien dans la page ne donne sa hauteur
     au panneau. On la compte donc ici, d'après l'objet qui descend le plus bas, tourné et agrandi comme il est ; de l'intérieur vers l'extérieur, une zone
     pouvant contenir un module qui a les siennes.
     Un module réglé pour « pousser ce qui est dessous » (data-pousse : ses entrées ouvertes à l'arrivée) fait descendre en s'ouvrant les objets posés sous
     lui, et s'allonger ce qui le porte : sa boîte, l'onglet où il est, sa section. Tout revient quand il se referme. On repart chaque fois de la page comme
     elle est à l'arrivée, rien ne s'additionne ; pendant qu'on édite, rien n'est poussé. */
  function pose(n, q, W, H, h) {      // la place d'un objet dans ce qui le porte (large de W, haut de H), au repos, haut de h : ses côtés, son haut, son bas ; v : par où il tient en hauteur
    var Y = n.__mepZy || {}, k = q in Y ? q : "d", p = Y[k], a = String((n.__mepAcc || {})[k] || "gh");
    if (p === 0) return null;          // épinglé à l'écran
    p = p || [0, 0, 1, 0];
    var w = n.offsetWidth, t = p[1] * Math.PI / 180, si = Math.abs(Math.sin(t)), co = Math.abs(Math.cos(t)), dx = (co * w + si * h) * p[2] / 2, dy = (si * w + co * h) * p[2] / 2;
    var x = ({ c: 0.5, d: 1 }[a.charAt(0)] || 0) * W + (p[3] || 0) + w / 2, y = ({ m: 0.5, b: 1 }[a.charAt(1)] || 0) * H + p[0] + h / 2;
    return { n: n, g: x - dx, d: x + dx, h: y - dy, b: y + dy, v: a.charAt(1), h0: h, k: co * p[2], tourne: !!p[1] || p[2] !== 1 };
  }
  function parLien(r, liste, montre) { // « #son-titre » dans l'adresse de la page, ou dans un lien : cette entrée s'ouvre. liste() : celles du module ; montre(j)
    var va = function (ev) {
      var h = ""; try { h = decodeURIComponent(win.location.hash.slice(1)); } catch (err) {}
      var l = liste(), j = h ? l.findIndex(function (b) { return b.getAttribute("data-h") === h; }) : -1; if (j < 0 || !r.isConnected) return;
      montre(j); var e = r.classList.contains("mepw-acc") ? l[j] : r, y = e.getBoundingClientRect().top; if (ev || y < 0 || y > win.innerHeight * 0.6) win.scrollTo({ top: Math.max(0, win.scrollY + y - 90), behavior: ev ? "smooth" : "auto" });
    };
    if (edition() || !liste().some(function (b) { return b.hasAttribute("data-h"); })) return;
    win.addEventListener("hashchange", va); va();
  }
  function ecart(n, vrai) {               // de combien un module qui pousse est plus haut qu'à l'arrivée sur la page, par les volets qu'on a ouverts ou fermés
    var r = edition() && !vrai ? null : [].filter.call(n.children, function (x) { return x.hasAttribute("data-pousse"); })[0], ds = r ? miens(r, "details") : [], t = 0, la, cs, on, k;
    if (!r) return 0;
    if (r.__mwNu) { k = r.__mwNu(); return k == null ? 0 : n.offsetHeight - k; }      // une galerie triée, ou dont on a demandé la suite
    if (r.classList.contains("mepw-gal")) return 0;
    la = r.getAttribute("data-pousse").split(",");
    if (r.classList.contains("mepw-acc")) {
      ds.forEach(function (d, i) { var o = la.indexOf(String(i)) >= 0; if (d.__mwPlein != null) t += d.clientHeight - d.firstElementChild.offsetHeight - (o ? d.__mwPlein : 0); else if (d.open !== o) t += d.open ? volet(d) : -volet(d); });      // __mwPlein : il est en train de se dérouler
      return t;
    }
    if (r.hasAttribute("data-haut")) return 0;
    cs = miens(r, ".mepw-ong-c"); k = borne(parseInt(la[0], 10) || 0, 0, cs.length - 1); on = cs.findIndex(function (c) { return c.classList.contains("on"); });
    if (on < 0 || on === k) { r.__mwH = [r.offsetWidth, n.offsetHeight]; return 0; }
    if (!r.__mwH || Math.abs(r.__mwH[0] - r.offsetWidth) > 1) {      // l'écran a changé de largeur depuis qu'on a vu l'onglet de l'arrivée : on le remontre, le temps de le mesurer
      cs[on].classList.remove("on"); cs[k].classList.add("on"); r.__mwH = [r.offsetWidth, n.offsetHeight];
      cs[k].classList.remove("on"); cs[on].classList.add("on"); cs[on].style.animation = "none";
    }
    return n.offsetHeight - r.__mwH[1];
  }
  function volet(d) {                 // la hauteur de ce que montre un volet ; fermé, celle qu'il avait, ou on l'ouvre le temps de la lire
    var lit = function () { d.__mwH = [d.offsetWidth, d.clientHeight - d.firstElementChild.offsetHeight]; };
    if (d.open) lit(); else if (!d.__mwH || Math.abs(d.__mwH[0] - d.offsetWidth) > 1) { d.open = true; lit(); d.open = false; }
    return d.__mwH[1];
  }
  function hauteurs() {
    var q = win.matchMedia("(max-width:760px)").matches ? "m" : win.matchMedia("(min-width:761px) and (max-width:1100px)").matches ? "t" : "d";
    var S = doc.__mwPousse || (doc.__mwPousse = []), avant = S.length > 0, cale = null;      // ce que le dernier passage a poussé ou allongé : [élément, propriété]
    var vu = function (n) { return n.getClientRects().length > 0; }, tient = function (n) { return n.tagName === "MEP-A" && (n.offsetWidth || n.offsetHeight); };
    var haute = function (z, h) { var t = Math.ceil(h - 0.05) + "px"; if (z.style.getPropertyValue("height") !== t) z.style.setProperty("height", t, "important"); };
    if (avant) {                       // la page comme à l'arrivée ; elle garde sa longueur le temps qu'on mesure, pour que le défilement ne saute pas
      cale = doc.createElement("i"); cale.style.cssText = "position:absolute;left:0;width:1px;height:1px;top:" + (doc.documentElement.scrollHeight - 1) + "px"; doc.documentElement.appendChild(cale);
      S.splice(0).forEach(function (x) { x[0].style.removeProperty(x[1]); });
    }
    tous(doc, "mep-a").filter(function (z) { return z.__mepZ && vu(z); }).reverse().forEach(function (z) {      // un panneau fermé : à son ouverture
      var bas = 0;
      [].filter.call(z.children, tient).forEach(function (n) { var o = pose(n, q, 0, 0, n.offsetHeight - ecart(n)); if (o) bas = Math.max(bas, o.v === "m" ? 2 * Math.max(o.b, -o.h) : o.v === "b" ? -o.h : o.b); });
      haute(z, bas);
    });
    var ouverts = edition() ? [] : tous(doc, "mep-a>.mepw[data-pousse]").filter(function (r) { return vu(r) && Math.abs(ecart(r.parentNode)) > 0.5 && !(parseFloat(win.getComputedStyle(r.parentNode).getPropertyValue("--mw-ha")) > 0); });      // --mw-ha : sa section le suit déjà (suitHauteur)
    if (ouverts.length) pousse(ouverts.map(function (r) { return r.parentNode; }), q, S, tient, haute);
    if (cale) cale.remove();
    if (avant || S.length) {
      if (typeof mepCale === "function") mepCale(doc);      // les sections ont changé de hauteur : ce qui s'y accroche suit
      if (doc.__mepE && doc.__mepE.mesure) doc.__mepE.mesure();
    }
  }
  function pousse(modules, q, S, tient, haute) {      // modules : ceux qui ne sont plus comme à l'arrivée, dans une page qui, elle, l'est encore
    var met = function (e, p, v) { e.style.setProperty(p, v, "important"); S.push([e, p]); }, px = function (v) { return Math.round(v * 10) / 10 + "px"; }, chaine = [];
    var porteur = function (n) {       // ce qui porte un objet : sa zone (z), sa boîte (b), ou sa section (s)
      var A = n.__mepAncre || {}, k = q === "t" && !A.t && !(n.__mepAcc && n.__mepAcc.t) ? "d" : q, e = null;
      if (n.parentNode.tagName === "MEP-A") return { e: n.parentNode, g: n.parentNode.__mepZ ? "z" : "b" };
      try { e = A[k] || A.d ? doc.querySelector(A[k] || A.d) : null; } catch (err) {}
      return e && e !== doc.body && e !== doc.documentElement ? { e: e, g: "s" } : null;
    };
    var libres = tous(doc, "mep-a").filter(function (n) { return !n.__mepZ && n.parentNode.tagName !== "MEP-A" && tient(n); }).map(function (n) { return [n, porteur(n)]; });
    modules.forEach(function (n) {
      for (var c = porteur(n), p; c; c = porteur(n)) {
        if (chaine.some(function (x) { return x.e === c.e; })) return;
        for (c.p = 0, p = c.e; c.g !== "s" && p; p = p.parentElement) if (p.tagName === "MEP-A") c.p++;
        chaine.push(c);
        if (c.g === "s") return;
        n = c.g === "z" ? c.e.parentNode.closest("mep-a") : c.e;
      }
    });
    chaine.sort(function (a, b) { return b.p - a.p; }).forEach(function (c) {      // tout ce qu'ils portent, comme à l'arrivée
      c.H = c.e.clientHeight;
      c.l = (c.g === "s" ? libres.filter(function (x) { return x[1] && x[1].e === c.e; }).map(function (x) { return x[0]; }) : [].filter.call(c.e.children, tient))
        .map(function (n) { return pose(n, q, c.e.clientWidth, c.H, n.offsetHeight - ecart(n)); }).filter(Boolean);
    });
    chaine.forEach(function (c) {      // puis, du plus profond au plus large, ce que chacun devient
      var pied = 0, bouge = false, bas0 = -1e6, bas1 = -1e6, tout0 = -1e6, tout1 = -1e6, premier = 1e6, H1 = c.H, G, cs, v;
      var l = c.l.filter(function (o) { if (o.n.getAttribute("data-type") !== "separateur") return true; if (o.v === "b") pied = Math.max(pied, o.n.offsetHeight); return false; }).sort(function (a, b) { return a.h - b.h; });
      l.forEach(function (o, i) {
        var j, p, s = null;
        for (j = 0; j < i; j++) { p = l[j]; if (p.b - Math.min(24, (p.b - p.h) / 3) <= o.h && p.g < o.d - 1 && p.d > o.g + 1) s = s === null ? p.s + p.x : Math.max(s, p.s + p.x); }      // il descend autant que ce qui est au-dessus de lui et qui descend ou s'allonge le plus
        o.s = s || 0; o.x = (o.n.offsetHeight - o.h0) * o.k; if (Math.abs(o.x) < 0.5) o.x = 0;
        tout0 = Math.max(tout0, o.b); tout1 = Math.max(tout1, o.b + o.s + o.x);
        if (!o.s && !o.x) return;
        bouge = true; bas0 = Math.max(bas0, o.b); bas1 = Math.max(bas1, o.b + o.s + o.x); if (o.x) premier = Math.min(premier, o.b);
      });
      if (!bouge) return;
      if (c.g === "z") H1 = Math.ceil(tout1 - 0.05);
      else {
        cs = win.getComputedStyle(c.e); v = bas1 + Math.min(60, Math.max(0, c.H - pied - bas0)) + pied;      // la place libre sert d'abord ; il en reste un peu en bas
        if (v > c.H) H1 = v; else if (tout1 < tout0 - 1 && /^MEP-[AS]$/.test(c.e.tagName)) H1 = c.H - (tout0 - tout1);
      }
      G = H1 - c.H;
      if (c.g === "z") haute(c.e, H1);
      else if (Math.abs(G) > 0.5) {
        v = H1 + (cs.boxSizing === "border-box" ? c.e.offsetHeight - c.H : -(parseFloat(cs.paddingTop) || 0) - (parseFloat(cs.paddingBottom) || 0));
        met(c.e, G > 0 ? "min-height" : "height", px(G > 0 ? v : Math.max(v, parseFloat(cs.minHeight) || 0)));
      }
      l.forEach(function (o) {         // accroché au milieu ou au bas de ce qui s'allonge, un objet bougerait tout seul : on en tient compte
        var m = o.s - ({ m: G / 2, b: G }[o.v] || 0);
        if (o.v === "b" && !o.s && !o.x && o.h >= premier) m = 0;      // posé au bas de la section, à côté : il y reste
        if (Math.abs(m) > 0.4) met(o.n, "margin-top", px((parseFloat(win.getComputedStyle(o.n).marginTop) || 0) + m));
        if (o.x && o.tourne) met(o.n, "transform-origin", "50% " + px(o.h0 / 2));      // penché, il s'allonge sans que son titre bouge sous la souris
      });
    });
  }
  function zones() {
    var Z = tous(doc, "mep-a").filter(function (z) { return z.__mepZ; }), P = edition() ? [] : tous(doc, "mep-a>.mepw[data-pousse]"), S = doc.__mwZones;
    doc.__mwHauteurs = hauteurs; doc.__mwEcart = function (n) { return ecart(n, true); };      // l'éditeur, où rien n'est poussé, met devant ce qui s'est allongé (zones.js)
    if (Z.length || P.length || (doc.__mwPousse || []).length) hauteurs();
    if (!Z.length && !P.length) { if (S) { S.ro.disconnect(); S.vus = []; } return; }
    if (!win.ResizeObserver) return;
    if (!S) {
      var attend = false, demande = function () { if (!attend) { attend = true; (win.requestAnimationFrame || win.setTimeout)(function () { attend = false; hauteurs(); }); } };
      S = doc.__mwZones = { vus: [], ro: new win.ResizeObserver(demande) };
      win.addEventListener("resize", demande); win.addEventListener("load", demande);
    }
    var vise = P.slice(); Z.forEach(function (z) { vise.push(z.parentNode); [].forEach.call(z.children, function (n) { if (n.tagName === "MEP-A") vise.push(n); }); });
    S.vus.forEach(function (e) { if (vise.indexOf(e) < 0) S.ro.unobserve(e); });
    vise.forEach(function (e) { if (S.vus.indexOf(e) < 0) S.ro.observe(e); });
    S.vus = vise;
  }

  /* ----- accordéon : un seul volet ouvert à la fois, si on l'a demandé ----- */
  function accordeon(r, etat) {
    var ds = miens(r, "details");
    if (etat.o && etat.n === ds.length) ds.forEach(function (d, j) { d.open = etat.o.indexOf(j) >= 0; });
    var connu = ds.map(function (d) { return d.open; });      // un volet ouvert d'origine s'annonce après coup : il ne doit pas refermer celui qu'on vient d'ouvrir
    ds.forEach(function (d, j) {
      d.addEventListener("toggle", function () {
        var change = d.open !== connu[j]; connu[j] = d.open;
        if (change && d.open && r.hasAttribute("data-un") && !d.__mwAnim) ds.forEach(function (x) { if (x !== d) x.open = false; });
        etat.n = ds.length; etat.o = []; ds.forEach(function (x, k) { if (x.open) etat.o.push(k); });
        if (change) panneau(d, d.open);
      });
    });
    if (r.getAttribute("data-ouv") === "deroule" && ds[0] && ds[0].animate) ds.forEach(function (d) {      // il se déroule, et se referme, peu à peu
      d.firstElementChild.addEventListener("click", function (ev) {
        if (edition() || ev.defaultPrevented || (win.matchMedia && win.matchMedia("(prefers-reduced-motion:reduce)").matches)) return;
        ev.preventDefault(); var ouvre = !(d.open && d.__mwSens !== -1); deroule(d, ouvre);
        if (ouvre && r.hasAttribute("data-un")) ds.forEach(function (x) { if (x !== d && x.open && x.__mwSens !== -1) deroule(x, false); });
      });
    });
    function deroule(d, ouvre) {
      var s = d.firstElementChild, h0 = d.offsetHeight, bords = d.offsetHeight - d.clientHeight, cote = r.getAttribute("data-sens") === "h" && win.getComputedStyle(s).position === "absolute", plein, h1, a;
      if (cote) { d.open = ouvre; return; }      // côte à côte, c'est leur largeur qui change (le css s'en charge)
      if (d.__mwAnim) { d.__mwAnim.onfinish = null; d.__mwAnim.cancel(); }
      if (ouvre) d.open = true;
      plein = d.offsetHeight - bords - s.offsetHeight; d.__mwPlein = plein; h1 = s.offsetHeight + bords + (ouvre ? plein : 0); d.__mwSens = ouvre ? 1 : -1;
      a = d.__mwAnim = d.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: parseFloat(r.getAttribute("data-od")) || 380, easing: "cubic-bezier(.3,.8,.3,1)", fill: "forwards" });
      d.classList.toggle("mepw-ferme", !ouvre);      // son signe revient dès qu'il commence à se refermer
      a.onfinish = function () { d.__mwAnim = null; d.__mwPlein = null; d.__mwSens = 0; if (!ouvre) d.open = false; d.classList.remove("mepw-ferme"); a.cancel(); hauteurs(); };
    }
    parLien(r, function () { return ds; }, function (j) { ds[j].open = true; });
    r.__mwVa = function (k, seul) {      // montre ce volet ; seul : et ferme les autres
      if (!ds[k]) return;
      if (seul || r.hasAttribute("data-un")) ds.forEach(function (x, j) { if (j !== k) x.open = false; });
      ds[k].open = true;
    };
  }

  /* ----- blocs : ceux qui défilent sur une ligne, et les cartes qui se retournent (mod-blocs.js) ----- */
  function blocs(r, etat) {
    var l = miens(r, ".mepw-bloc"), nav = r.parentNode && [].filter.call(r.parentNode.children, function (x) { return x.classList.contains("mepw-bn"); })[0], minuterie = 0;
    if (r.getAttribute("data-dispo") === "retourne") r.addEventListener("click", function (ev) {      // au doigt : un appui la retourne
      var b = ev.target.closest(".mepw-bloc"); if (edition() || !b || l.indexOf(b) < 0 || ev.target.closest("a,button,input,select,textarea,label,video,audio,iframe") || !win.matchMedia("(hover:none)").matches) return;
      b.classList.toggle("mepw-dos");
    });
    if (!r.hasAttribute("data-def") || !l.length) return;
    var prec = nav && nav.querySelector(".mepw-prec"), suiv = nav && nav.querySelector(".mepw-suiv"), points = nav ? tous(nav, ".mepw-bp>button") : [];
    var pas = function () { return l.length > 1 ? l[1].offsetLeft - l[0].offsetLeft : r.clientWidth; }, bout = function () { return r.scrollWidth - r.clientWidth; }, ou = function () { return Math.round(r.scrollLeft / (pas() || 1)); };
    var dit = function () {
      var k = ou(), fin = r.scrollLeft >= bout() - 2; if (fin && bout() > 2) points.forEach(function (p, j) { p.classList.toggle("on", j === Math.max(k, Math.ceil(bout() / (pas() || 1)))); }); else points.forEach(function (p, j) { p.classList.toggle("on", j === k); });
      points.forEach(function (p, j) { p.style.display = j > Math.ceil((bout() - 2) / (pas() || 1)) ? "none" : ""; });      // un point par arrêt possible
      if (prec) prec.disabled = r.scrollLeft < 2; if (suiv) suiv.disabled = fin; etat.x = r.scrollLeft;
    };
    var va = function (k, net) { r.scrollTo({ left: Math.max(0, Math.min(bout(), k * pas())), behavior: net ? "auto" : "smooth" }); };
    var stop = function () { win.clearInterval(minuterie); };
    if (prec) prec.addEventListener("click", function () { stop(); va(ou() - 1); }); if (suiv) suiv.addEventListener("click", function () { stop(); va(ou() + 1); });
    points.forEach(function (p, j) { p.addEventListener("click", function () { stop(); va(j); }); });
    r.addEventListener("scroll", dit, { passive: true }); if (win.ResizeObserver) new win.ResizeObserver(dit).observe(r);
    if (etat.x) r.scrollLeft = etat.x; dit();
    var s = parseFloat(r.getAttribute("data-auto")); if (!s) return;
    ["pointerdown", "wheel", "touchstart"].forEach(function (t) { r.addEventListener(t, stop, { passive: true }); });
    minuterie = win.setInterval(function () { if (!r.isConnected) { stop(); return; } if (edition() || doc.hidden || r.matches(":hover,:focus-within") || win.matchMedia("(prefers-reduced-motion:reduce)").matches) return; va(r.scrollLeft >= bout() - 2 ? 0 : ou() + 1); }, s * 1000);
  }

  /* ----- onglets ----- */
  function onglets(r, etat) {
    var barre = miens(r, ".mepw-ong-t")[0], boutons = function () { return barre ? [].filter.call(barre.children, function (b) { return b.tagName === "BUTTON"; }) : []; };
    if (!boutons().length) return;
    r.classList.add("mepw-js");
    var ind = [].filter.call(barre.children, function (x) { return x.tagName === "I"; })[0], minuterie = 0;
    var place = function () {          // ce qui glisse d'un onglet à l'autre (mod-onglets.js) se pose sur celui qui est choisi
      var b = boutons()[etat.i]; if (!b || !r.isConnected) return;
      if (ind) [["x", b.offsetLeft], ["y", b.offsetTop], ["w", b.offsetWidth], ["h", b.offsetHeight]].forEach(function (x) { var v = x[1] + "px"; if (ind.style.getPropertyValue("--mw-i" + x[0]) !== v) ind.style.setProperty("--mw-i" + x[0], v); });
      if (barre.scrollWidth > barre.clientWidth + 1 && win.getComputedStyle(barre).overflowX === "auto") barre.scrollLeft = b.offsetLeft - (ind || win.getComputedStyle(barre).position !== "static" ? 0 : barre.offsetLeft) - (barre.clientWidth - b.offsetWidth) / 2;
    };
    var va = function (k) {
      var bs = boutons(), change = [];
      k = borne(k || 0, 0, bs.length - 1);
      if (etat.i != null && etat.i !== k && r.hasAttribute("data-tr")) r.style.setProperty("--mw-sens", k > etat.i ? 1 : -1);      // le sens du passage
      etat.i = k;
      bs.forEach(function (b, j) { b.classList.toggle("on", j === k); b.setAttribute("aria-selected", j === k ? "true" : "false"); b.tabIndex = j === k ? 0 : -1; });
      miens(r, ".mepw-ong-c").forEach(function (c, j) { if (c.classList.contains("on") !== (j === k)) { c.classList.toggle("on", j === k); c.style.animation = ""; change.push([c, j === k]); } });
      change.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (x) { panneau(x[0], x[1]); });      // celui qui se ferme d'abord
      place();
    };
    var suite = function () {          // passe au suivant tout seul
      win.clearInterval(minuterie); var s = parseFloat(r.getAttribute("data-auto")); if (!s) return;
      minuterie = win.setInterval(function () { if (!r.isConnected) { win.clearInterval(minuterie); return; } if (edition() || doc.hidden || r.matches(":hover,:focus-within") || win.matchMedia("(prefers-reduced-motion:reduce)").matches) return; va((etat.i + 1) % boutons().length); }, s * 1000);
    };
    barre.addEventListener("click", function (ev) { var j = boutons().indexOf(ev.target.closest("button")); if (j >= 0) { va(j); win.clearInterval(minuterie); } });
    barre.addEventListener("pointerover", function (ev) { if (!r.hasAttribute("data-surv") || edition() || ev.pointerType === "touch") return; var j = boutons().indexOf(ev.target.closest("button")); if (j >= 0 && j !== etat.i) va(j); });
    barre.addEventListener("keydown", function (ev) {
      var bs = boutons(), d = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0;
      if (!d || bs.indexOf(ev.target) < 0) return;
      ev.preventDefault(); va((etat.i + d + bs.length) % bs.length); bs[etat.i].focus();
    });
    r.__mwVa = va; r.__mwSuit = function () { va(etat.i); };      // mis à jour sur place (mepMorphe, applique.js) : il reste sur le même onglet
    if (etat.i == null) etat.i = Math.max(0, boutons().findIndex(function (b) { return b.classList.contains("on"); }));      // l'onglet ouvert à l'arrivée
    va(etat.i);
    if (win.ResizeObserver && (ind || r.hasAttribute("data-nw") || r.hasAttribute("data-tel"))) { var ro = new win.ResizeObserver(place); ro.observe(barre); boutons().forEach(function (b) { ro.observe(b); }); }
    suite();
    parLien(r, boutons, function (j) { va(j); win.clearInterval(minuterie); });
  }

  /* ----- compte à rebours ----- */
  /* ----- la carte, ce qu'elle a de plus (mod-plan.js) ----- */
  function plan(r) {
    var c = miens(r, ".mepw-plan-c")[0], f = c && c.querySelector("iframe"), g = c && [].filter.call(c.children, function (x) { return x.classList.contains("mepw-plan-g"); })[0], v = c && [].filter.call(c.children, function (x) { return x.classList.contains("mepw-plan-v"); })[0]; if (!f) return;
    if (g) g.addEventListener("click", function () { f.src = f.getAttribute("data-src"); r.classList.add("mepw-vue"); });
    if (v && v.tagName === "BUTTON") { v.addEventListener("click", function () { if (!edition()) r.classList.add("mepw-libre"); }); r.addEventListener("mouseleave", function () { r.classList.remove("mepw-libre"); }); doc.addEventListener("pointerdown", function (ev) { if (!r.contains(ev.target)) r.classList.remove("mepw-libre"); }); }
  }

  /* ----- le lecteur de sons (mod-son.js) : un seul son à la fois dans la page ----- */
  function son(r) {
    var A = miens(r, "audio")[0], de = function (s) { return miens(r, ".mepw-so>" + s)[0]; }, L = miens(r, ".mepw-so-p>li>button"), ligne = de(".mepw-so-l"), tps = miens(r, ".mepw-so>.mepw-so-h>span"), B = de(".mepw-so-b>.mepw-so-j"), ici = 0, tire = false; if (!A || !B) return;
    var mn = function (t) { if (!isFinite(t)) return ""; t = Math.floor(t); var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + (m < 10 ? "0" : "") : "") + m + ":" + (s < 10 ? "0" : "") + s; };
    var montre = function () {
      var d = A.duration, p = d > 0 && isFinite(d) ? A.currentTime / d : 0; r.style.setProperty("--mw-p", p.toFixed(4)); if (tps[0]) tps[0].textContent = mn(A.currentTime) || "0:00"; if (tps[1]) tps[1].textContent = mn(d); if (ligne) { ligne.setAttribute("aria-valuenow", Math.round(p * 100)); ligne.setAttribute("aria-valuetext", mn(A.currentTime)); } };
    var image = 0, suis = function () { montre(); image = A.paused ? 0 : win.requestAnimationFrame(suis); };
    var joue = function () { tous(doc, "audio").forEach(function (x) { if (x !== A && !x.paused) x.pause(); }); var q = A.play(); if (q && q.catch) q.catch(function () {}); };
    var va = function (i, lance) {        // une autre piste
      var b = L[i]; if (!b) return; ici = i; L.forEach(function (x, k) { x.classList.toggle("on", k === i); if (k === i) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); }); A.src = b.getAttribute("data-src"); A.load();
      var t = de(".mepw-so-x>.mepw-son-t"), a = de(".mepw-so-x>.mepw-so-a"), po = de(".mepw-so-i"), tel = de(".mepw-so-v>.mepw-so-t"), im = b.getAttribute("data-im"), on = b.getAttribute("data-on"); if (t) t.textContent = b.getAttribute("data-t"); if (a) a.textContent = b.getAttribute("data-a") || ""; if (tel) tel.href = A.src;
      if (po) { po.innerHTML = ""; if (im) { var g = doc.createElement("img"); g.alt = ""; g.src = im; po.appendChild(g); } }
      if (on && ligne) { var d = on.split("").map(function (c, k) { var h = Math.max(1.5, parseInt(c, 36) / 35 * 20); return "M" + k * 3 + " " + (10 - h / 2).toFixed(1) + "h2v" + h.toFixed(1) + "h-2z"; }).join(""); tous(ligne, "svg").forEach(function (s) { s.setAttribute("viewBox", "0 0 " + (on.length * 3 - 1) + " 20"); s.firstElementChild.setAttribute("d", d); }); }
      montre(); if (lance) joue();
    };
    var clic = function (b, f) { if (b) b.addEventListener("click", function (ev) { ev.preventDefault(); f(ev); }); };
    clic(B, function () { if (A.paused) joue(); else A.pause(); }); L.forEach(function (b, i) { clic(b, function () { if (i !== ici) va(i, true); else if (A.paused) joue(); else A.pause(); }); });
    clic(de(".mepw-so-b>.mepw-so-n"), function () { va((ici + 1) % L.length, !A.paused); }); clic(de(".mepw-so-b>.mepw-so-r"), function () { if (A.currentTime > 4) { A.currentTime = 0; montre(); } else va((ici + L.length - 1) % L.length, !A.paused); });
    miens(r, ".mepw-so>.mepw-so-b>[data-s]").forEach(function (b) { clic(b, function () { A.currentTime = Math.max(0, Math.min(A.duration || 0, A.currentTime + +b.getAttribute("data-s"))); montre(); }); });
    clic(de(".mepw-so-v>.mepw-so-w"), function (ev) { var v = [1, 1.25, 1.5, 2, .75], k = (v.indexOf(A.playbackRate) + 1) % v.length; A.playbackRate = A.defaultPlaybackRate = v[k]; ev.currentTarget.textContent = "×" + String(v[k]).replace(".", ","); });
    clic(de(".mepw-so-v>.mepw-so-m"), function () { A.muted = !A.muted; }); var vol = de(".mepw-so-v>input"); if (vol) vol.addEventListener("input", function () { A.volume = vol.value / 100; A.muted = false; });
    if (ligne) {
      var au = function (ev) { var q = ligne.getBoundingClientRect(); if (A.duration > 0) { A.currentTime = Math.max(0, Math.min(1, (ev.clientX - q.left) / q.width)) * A.duration; montre(); } };
      ligne.addEventListener("pointerdown", function (ev) { if (ev.button) return; tire = true; try { ligne.setPointerCapture(ev.pointerId); } catch (e) {} au(ev); }); ligne.addEventListener("pointermove", function (ev) { if (tire) au(ev); }); ["pointerup", "pointercancel"].forEach(function (n) { ligne.addEventListener(n, function () { tire = false; }); });
      ligne.addEventListener("keydown", function (ev) { var d = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[ev.key]; if (!d) return; ev.preventDefault(); A.currentTime = Math.max(0, Math.min(A.duration || 0, A.currentTime + d)); montre(); });
    }
    A.addEventListener("play", function () { r.classList.add("mepw-joue"); B.setAttribute("aria-label", "Pause"); B.title = "Pause"; if (!image) suis(); }); A.addEventListener("pause", function () { r.classList.remove("mepw-joue"); B.setAttribute("aria-label", "Écouter"); B.title = "Écouter"; });
    A.addEventListener("volumechange", function () { r.classList.toggle("mepw-muet", A.muted || !A.volume); }); ["loadedmetadata", "durationchange", "timeupdate", "seeked"].forEach(function (n) { A.addEventListener(n, montre); });
    A.addEventListener("ended", function () { var fin = ici >= L.length - 1, boucle = r.hasAttribute("data-boucle"); if (L.length && r.getAttribute("data-suite") !== "non" && (!fin || boucle)) va(fin ? 0 : ici + 1, true); else if (boucle && !L.length) { A.currentTime = 0; joue(); } else { A.currentTime = 0; montre(); } });
    A.addEventListener("error", function () { if (tps[0] && A.getAttribute("src")) { tps[0].textContent = "Ce son ne se lit pas"; if (tps[1]) tps[1].textContent = ""; } }); montre();
  }

  /* ----- compte à rebours, ce qu'il a de plus (mod-rebours.js) ----- */
  function reboursPlus(r) {
    var D0 = new Date(Date.parse(r.getAttribute("data-date"))), fin = r.getAttribute("data-fin"), rep = r.getAttribute("data-rep"), depuis = r.getAttribute("data-sens") === "depuis", pd = (parseFloat(r.getAttribute("data-pd")) || 0) * 6e4, deb = Date.parse(r.getAttribute("data-deb")), jm = parseFloat(r.getAttribute("data-jm")) || 30, hote = r.closest("mep-a"), nul = isNaN(D0), h = 0;
    var cases = tous(r, "[data-u]").map(function (b) { return { k: b.getAttribute("data-u"), b: b, n: +b.getAttribute("data-n") || 1, mot: b.parentNode.querySelector("span[data-un]"), v: null }; }), a_ = function (k) { return cases.some(function (c) { return c.k === k; }); }, total = miens(r, ".mepw-reb-t")[0];
    var saute = function (q, n) {         // la même date, n fois plus loin ; le 31 d'un mois court est son dernier jour
      var t = new Date(D0.getTime()); if (q === "jour") t.setDate(t.getDate() + n); else if (q === "sem") t.setDate(t.getDate() + 7 * n); else { t.setDate(1); t.setMonth(t.getMonth() + (q === "an" ? 12 : 1) * n); t.setDate(Math.min(D0.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); } return t; };
    var mois = function (de, n) { var t = new Date(de.getTime()); t.setDate(1); t.setMonth(t.getMonth() + n); t.setDate(Math.min(de.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate())); return t; };
    var autour = function (m) {           // la fois d'avant et la fois d'après
      if (!rep) return D0 <= m ? [D0, null] : [null, D0]; var n = Math.floor((m - D0) / 864e5 / { jour: 1, sem: 7, mois: 30.44, an: 365.25 }[rep]) - 1; while (saute(rep, n + 1) <= m) n++; while (saute(rep, n) > m) n--; return [saute(rep, n), saute(rep, n + 1)];
    };
    var temps = function (de, a) {        // un écart, réparti dans les cases qu'on montre
      var u = {}, n = 0, s; if (a_("a") || a_("mo")) { n = (a.getFullYear() - de.getFullYear()) * 12 + a.getMonth() - de.getMonth(); while (n > 0 && mois(de, n) > a) n--; if (!a_("mo")) n -= n % 12; u.a = a_("a") ? Math.floor(n / 12) : 0; u.mo = n - u.a * 12; de = mois(de, n); }
      s = Math.max(0, Math.floor((a - de) / 1000)); u.w = a_("w") ? Math.floor(s / 604800) : 0; s -= u.w * 604800; u.j = Math.floor(s / 86400); u.h = Math.floor(s % 86400 / 3600); u.m = Math.floor(s % 3600 / 60); u.s = s % 60; if (!a_("j")) u.h += u.j * 24; if (!a_("j") && !a_("h")) u.m += u.h * 60; if (!a_("j") && !a_("h") && !a_("m")) u.s += u.m * 60; return u;
    };
    var ecrit = function (c, v) {         // un chiffre ne bouge que s'il change
      var t = String(v), l = [].filter.call(c.b.children, function (x) { return x.classList.contains("mepw-ch"); }), vif = c.v !== null; while (t.length < c.n) t = "0" + t; if (c.mot) c.mot.textContent = c.mot.getAttribute(v < 2 ? "data-un" : "data-pl"); if (c.v === t) return; c.v = t;
      if (!l.length) { c.b.textContent = t; return; }
      while (l.length < t.length) { l.unshift(c.b.insertBefore(l[0].cloneNode(true), l[0])); } while (l.length > t.length) c.b.removeChild(l.shift());
      l.forEach(function (x, i) { var e = x.firstElementChild, avant = e.textContent; if (avant === t[i]) return; x.setAttribute("data-av", avant); tous(x, "em,i").forEach(function (y) { y.textContent = t[i]; }); x.classList.remove("mepw-t"); if (!vif || doc.hidden) return; void x.offsetWidth; x.classList.add("mepw-t"); });
    };
    var bat = function () {
      if (!r.isConnected) return; var m = new Date(), q = nul ? [null, null] : autour(m), encours = !depuis && rep && pd && q[0] && m - q[0] < pd, passe = !depuis && !rep && !!q[0], u = depuis ? (q[0] ? temps(q[0], m) : {}) : encours || passe || nul ? {} : temps(m, q[1]), plein = { a: 10, mo: 12, w: 4, j: jm, h: 24, m: 60, s: 60 };
      cases.forEach(function (c) { var v = u[c.k] || 0; ecrit(c, v); c.b.parentNode.style.setProperty("--mw-p", Math.min(1, v / plein[c.k]).toFixed(4)); });
      if (total) { var d = isNaN(deb) ? (q[1] || q[0] || m).getTime() - 2592e6 : deb, f = depuis ? m.getTime() : (q[1] || q[0] || m).getTime(); if (rep && q[0]) d = q[0].getTime(); total.style.setProperty("--mw-p", passe || encours ? 1 : Math.max(0, Math.min(1, (m - d) / Math.max(1, f - d))).toFixed(4)); }
      r.classList.toggle("mepw-fini", !!(encours || (passe && fin === "texte"))); if (hote && !edition()) hote.style.display = passe && fin === "cacher" ? "none" : "";
      h = win.setTimeout(bat, 1010 - Date.now() % 1000);      // juste après chaque seconde
    };
    bat();
  }

  function rebours(r) {
    if (r.hasAttribute("data-rb")) { reboursPlus(r); return; }
    var but = Date.parse(r.getAttribute("data-date")), fin = r.getAttribute("data-fin"), hote = r.closest("mep-a");
    var cases = {}; tous(r, "[data-u]").forEach(function (b) { cases[b.getAttribute("data-u")] = b; });
    var deux = function (v) { return (v < 10 ? "0" : "") + v; };
    var bat = function () {
      if (!r.isConnected) { win.clearInterval(h); return; }
      var s = Math.max(0, Math.floor((but - Date.now()) / 1000)), passe = !(but > Date.now());
      if (isNaN(but)) s = 0;
      var j = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      if (!cases.j) hh += j * 24;
      if (!cases.j && !cases.h) m += hh * 60;
      if (cases.j) cases.j.textContent = j;
      if (cases.h) cases.h.textContent = deux(hh);
      if (cases.m) cases.m.textContent = deux(m);
      if (cases.s) cases.s.textContent = deux(sec);
      var montreFin = passe && fin === "texte" && !isNaN(but);
      r.classList.toggle("mepw-fini", montreFin);
      if (hote && !edition()) hote.style.display = passe && fin === "cacher" && !isNaN(but) ? "none" : "";
    };
    var h = win.setInterval(bat, 1000); bat();
  }

  /* ----- boutons de partage ----- */
  function partage(r) {
    var canon = doc.querySelector('link[rel="canonical"]'), url = (canon && canon.href) || win.location.href.split("#")[0], t = r.getAttribute("data-texte") || doc.title, e = encodeURIComponent;
    var adresses = { facebook: "https://www.facebook.com/sharer/sharer.php?u=" + e(url), x: "https://twitter.com/intent/tweet?url=" + e(url) + "&text=" + e(t), whatsapp: "https://wa.me/?text=" + e(t + " " + url),
      telegram: "https://t.me/share/url?url=" + e(url) + "&text=" + e(t), linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + e(url), mail: "mailto:?subject=" + e(t) + "&body=" + e(url) };
    tous(r, "[data-p]").forEach(function (b) {
      var p = b.getAttribute("data-p");
      if (adresses[p]) { b.setAttribute("href", adresses[p]); return; }
      if (p === "natif" && !win.navigator.share) { b.parentNode.style.display = "none"; return; }
      b.addEventListener("click", function (ev) {
        ev.preventDefault(); if (edition()) return;
        if (p === "natif") { win.navigator.share({ title: t, url: url }).catch(function () {}); return; }
        var s = b.querySelector("span") || b, avant = s.innerHTML, fait = function () { if (s.textContent === "✓") return; s.textContent = "✓"; win.setTimeout(function () { s.innerHTML = avant; }, 1600); };
        if (win.navigator.clipboard && win.navigator.clipboard.writeText) win.navigator.clipboard.writeText(url).then(fait, function () {});
      });
    });
  }

  /* ----- bandeau défilant : assez de copies du texte pour ne jamais montrer de trou, et une vitesse en pixels par seconde ----- */
  function defilant(r) {
    var l = [].filter.call(r.children, function (p) { return p.classList.contains("mepw-def-p") && p.firstElementChild; }); if (!l.length) return; l.forEach(function (p, k) { rangee(r, p, k); });
    if (r.hasAttribute("data-dp")) tous(r, "img").forEach(function (i) { if (!i.complete) i.addEventListener("load", function () { if (r.__mwCale) r.__mwCale(); }); });      // un logo arrivé tard change la largeur
    r.__mwCale = function () { l.forEach(function (p) { if (p.__regle) p.__regle(); }); };      // posé dans un onglet fermé, il n'avait pas de largeur
    var mv = r.getAttribute("data-mv"); if (!mv) return; var V = function () { return l.map(function (p) { return p.getAnimations ? p.getAnimations()[0] : null; }); }, y0 = win.scrollY, elan = 0, bat = 0;
    var suit = function () { V().forEach(function (a, k) { if (!a) return; a.pause(); var d = a.effect.getTiming().duration || 1e4; a.currentTime = d + (win.scrollY * 1000 / 110) % d; }); };      // un tour de page de 110 px vaut une seconde de marche
    var ralentit = function () { bat = 0; elan *= .93; if (elan < .05) elan = 0; V().forEach(function (a) { if (a) a.playbackRate = 1 + elan; }); if (elan && r.isConnected) bat = win.requestAnimationFrame(ralentit); };
    win.addEventListener("scroll", function () { if (!r.isConnected || edition()) return; if (mv === "page") { suit(); return; } var y = win.scrollY; elan = Math.min(9, Math.max(elan, Math.abs(y - y0) * .12)); y0 = y; if (!bat) bat = win.requestAnimationFrame(ralentit); }, { passive: true });
    r.__mwMode = function () { if (!edition()) { if (mv === "page") suit(); return; } elan = 0; l.forEach(function (p) { p.style.animation = "none"; }); void r.offsetWidth; l.forEach(function (p) { p.style.animation = ""; }); };      // l'appli passe en « Naviguer », ou en revient
    if (mv === "page" && !edition()) { suit(); win.setTimeout(function () { if (!edition()) suit(); }, 400); }
  }
  function rangee(r, p, rang) {           // une ligne du bandeau : assez de copies pour que rien ne manque, à la bonne vitesse
    var u = p.firstElementChild, haut = r.hasAttribute("data-vert"), dim = haut ? "offsetHeight" : "offsetWidth";
    var modele = u.cloneNode(true), vitesse = parseFloat(p.getAttribute("data-v")) || parseFloat(r.getAttribute("data-v")) || 60;
    var regle = function () {
      if (!r.isConnected) return;
      p.innerHTML = ""; p.appendChild(modele.cloneNode(true));
      var lu = p.firstElementChild[dim], lr = r[dim];      // largeurs de mise en page : une rotation de l'objet ne les fausse pas
      if (!lu || !lr) return;
      var n = Math.min(60, Math.ceil(lr / lu) + 1);
      for (var k = 1; k < 2 * n; k++) { var c = modele.cloneNode(true); c.setAttribute("aria-hidden", "true"); p.appendChild(c); }
      p.style.setProperty("--mw-d", Math.max(2, n * lu / vitesse).toFixed(2) + "s");
    };
    p.__regle = regle; regle();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(regle);
    var l0 = r.offsetWidth;
    win.addEventListener("resize", function () { if (r.isConnected && r.offsetWidth !== l0) { l0 = r.offsetWidth; regle(); } });
  }

  /* ----- une image ou une zone du site qui mène quelque part d'un clic (réglage « Lien au clic ») ----- */
  function liensSite() {
    if (doc.__mwLiens || !doc.querySelector("[data-mep-lien]")) return;
    doc.__mwLiens = 1;
    var va = function (x) {
      var u = x.getAttribute("data-mep-lien") || "";
      if (!u || /^\s*(javascript|data|vbscript):/i.test(u)) return;
      if (x.getAttribute("data-mep-cible")) win.open(u, "_blank", "noopener"); else win.location.href = u;
    };
    var dedans = "a,button,input,select,textarea,label,summary";
    doc.addEventListener("click", function (ev) {
      if (edition() || !ev.target.closest) return;
      var x = ev.target.closest("[data-mep-lien]"), y = ev.target.closest(dedans);
      if (!x || (y && x.contains(y))) return;
      ev.preventDefault(); va(x);
    });
    doc.addEventListener("keydown", function (ev) { if (!edition() && ev.key === "Enter" && ev.target.hasAttribute && ev.target.hasAttribute("data-mep-lien")) { ev.preventDefault(); va(ev.target); } });
  }

  /* ----- images de fond zoomées : la hauteur de leur cadre (--mw-h), que CSS ne sait pas lire dans une largeur. Vaut aussi pendant qu'on édite ----- */
  function fonds() {
    var liste = doc.__mepFonds || [], F = doc.__mepFd || (doc.__mepFd = { cle: "[]", els: [], ro: null }), cle = JSON.stringify(liste);
    if (cle === F.cle && F.els.every(function (e) { return e.isConnected; })) return;
    if (F.ro) F.ro.disconnect();
    F.els.forEach(function (e) { e.style.removeProperty("--mw-h"); });
    F.cle = cle; F.els = []; F.ro = null;
    liste.forEach(function (s) { try { var e = doc.querySelector(s); if (e) F.els.push(e); } catch (err) {} });
    var pose = function (e) { e.style.setProperty("--mw-h", (e.clientHeight || e.offsetHeight) + "px"); };
    F.els.forEach(pose);
    if (win.ResizeObserver && F.els.length) { F.ro = new win.ResizeObserver(function (l) { l.forEach(function (x) { pose(x.target); }); }); F.els.forEach(function (e) { F.ro.observe(e); }); }
  }

  /* ----- animations : apparition à l'écran, effets liés au défilement, objets épinglés qui attendent qu'on ait fait défiler -----
     La liste vient de la mise en page (doc.__mepAnim). Pendant qu'on édite, tout est défait : les objets restent à leur place, visibles. */
  function animations() {
    var liste = doc.__mepAnim || [], E = doc.__mepE || (doc.__mepE = { cle: "", defait: [] });
    var calme = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var cle = (edition() ? "e" : "n") + JSON.stringify(liste);
    if (cle === E.cle) return;
    E.cle = cle;
    E.defait.forEach(function (f) { try { f(); } catch (e) {} }); E.defait = [];
    // l'encre qui sort des objets qui bougent (Safari), une fois les polices là : ceux de la liste, et ceux qui bougent sans fin d'après la feuille de style
    var encres = function () {
      if (E.cle !== cle) return; var L = liste.map(function (a) { return a.s && doc.querySelector(a.s); }); try { doc.getAnimations().forEach(function (a) { var f = a.effect; if (/^mep/.test(a.animationName || "") && f && f.target && !f.pseudoElement) L.push(f.target); }); } catch (e) {}
      L.slice(0, 300).forEach(function (e) { var f = e && mepEncre(doc, e); if (f) E.defait.push(f); });
    };
    if (!edition() && !calme) { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(encres, encres); else encres(); }
    if (edition() || !liste.length) return;
    var q = function (sel) { try { return doc.querySelector(sel); } catch (e) { return null; } };
    var petit = function () { return win.matchMedia("(max-width:760px)").matches; }, tab = function () { return win.matchMedia("(min-width:761px) and (max-width:1100px)").matches; };
    var hauteur = function (el, r) { return el.offsetHeight || r.height; };

    // apparition : la feuille de style tient l'objet dans son état de départ tant que la page porte « mep-anim » ;
    // ici on le fait jouer (.mepe-j) quand il est assez visible, puis on le libère (.mepe-fait)
    var entrees = liste.filter(function (a) { return a.e; });
    if (entrees.length && !calme) {
      doc.documentElement.classList.add("mep-anim"); win.__mepAnim = 1;
      E.defait.push(function () { doc.documentElement.classList.remove("mep-anim"); });
      var guets = [], vus = false, pret = false;
      // L'objet est-il à l'écran ? On le compte à sa place d'arrivée : son départ peut être hors de l'écran
      // (« Tombe » en haut de page) ou coupé par sa section, et il ne se lancerait jamais.
      var cachee = function (el) { for (var p = el.parentElement; p; p = p.parentElement) if (p.classList.contains("mepw-ong-c") && !p.classList.contains("on")) return true; return false; };      // dans un onglet qui garde sa place sans se montrer
      var vue = function (o) {
        var el = o.el, r = el.getBoundingClientRect(), attend = !el.classList.contains("mepe-fait");
        if ((!r.width && !r.height && !el.getClientRects().length) || cachee(el)) return null;      // pas affiché du tout
        var w = Math.max(1, el.offsetWidth || r.width), h = Math.max(1, el.offsetHeight || r.height), H = win.innerHeight, L = doc.documentElement.clientWidth;
        var x = r.left + r.width / 2 - w / 2 - (attend ? o.e.dx || 0 : 0), y = r.top + r.height / 2 - h / 2 - (attend ? o.e.dy || 0 : 0);
        var vw = Math.min(x + w, L) - Math.max(x, 0), vh = Math.min(y + h, H) - Math.max(y, 0);
        return { dedans: vw > 0 && vh > 0, part: Math.max(0, vw) * Math.max(0, vh) / (w * h), plein: Math.min(w, L) * Math.min(h, H) / (w * h) };
      };
      var chargee = function (o) {            // une image attend d'être arrivée pour faire son entrée
        var im = o.el.tagName === "IMG" ? o.el : o.el.getAttribute("data-type") === "image" ? o.el.querySelector("img") : null;
        if (!im || im.complete) return true;
        if (!o.ecoute) { o.ecoute = 1; im.addEventListener("load", demandeE); im.addEventListener("error", demandeE); }
        return false;
      };
      var regarde = function () {
        vus = false;
        if (!pret) return;
        if (guets.some(function (o) { return !o.fini; }) && mepCouverte(doc)) { win.setTimeout(demandeE, 120); return; }
        guets.forEach(function (o) {
          var el = o.el;
          if (o.fini || el.classList.contains("mepe-j")) return;      // lancé une fois pour toutes, ou en train de jouer
          var v = vue(o);
          if (v && v.dedans && v.part >= Math.min(o.e.seuil || 0, 0.9 * v.plein)) {      // un objet plus grand que l'écran doit pouvoir se lancer
            if (el.classList.contains("mepe-fait") || !chargee(o)) return;
            el.classList.add("mepe-j");
            if (!o.e.fois) o.fini = true;
          } else if (o.e.fois && !(v && v.dedans)) el.classList.remove("mepe-fait");      // « à chaque passage » : sorti de l'écran, il reprend son départ
        });
      };
      var demandeE = function () { if (!vus) { vus = true; (win.requestAnimationFrame || win.setTimeout)(regarde); } };
      entrees.forEach(function (a) {
        var el = q(a.s);
        if (!el) return;
        var fin = function (ev) { if (ev.target === el && /^mepe/.test(ev.animationName)) { el.classList.add("mepe-fait"); el.classList.remove("mepe-j"); demandeE(); } };
        el.addEventListener("animationend", fin);
        guets.push({ el: el, e: a.e, fini: false });
        E.defait.push(function () { el.removeEventListener("animationend", fin); el.classList.remove("mepe-j"); el.classList.remove("mepe-fait"); });
      });
      // ce qui peut faire entrer un objet à l'écran : le défilement, la taille de la fenêtre, une page qui s'allonge, un volet qui s'ouvre
      var io = win.IntersectionObserver ? new win.IntersectionObserver(demandeE, { threshold: [0, 0.25, 0.5, 0.75, 1] }) : null;
      var ro = win.ResizeObserver ? new win.ResizeObserver(demandeE) : null;
      if (io) guets.forEach(function (o) {
        io.observe(o.el);
        for (var b = o.el.parentElement; b && b !== doc.body; b = b.parentElement) if (win.getComputedStyle(b).overflowY !== "visible") { io.observe(b); break; }      // et ce qui le coupe (une fenêtre surgissante, un volet) : d'un départ hors de là, on ne le verrait jamais arriver
      });
      if (ro && doc.body) ro.observe(doc.body);
      win.addEventListener("scroll", demandeE, { passive: true }); win.addEventListener("resize", demandeE); win.addEventListener("load", demandeE);
      // on attend les polices de la page (1,2 s au plus) : un titre ne fait pas son entrée avant d'avoir ses lettres
      var lance = function () { if (!pret) { pret = true; demandeE(); } };
      var minuteur = win.setTimeout(lance, 1200);
      if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) { void doc.documentElement.offsetHeight; doc.fonts.ready.then(lance, lance); } else lance();      // la mise en page d'abord : c'est elle qui réclame les polices
      E.regarde = demandeE;             // un onglet, un volet qui s'ouvre
      E.defait.push(function () {
        E.regarde = null; pret = true; guets.length = 0; win.clearTimeout(minuteur);
        if (io) io.disconnect(); if (ro) ro.disconnect();
        win.removeEventListener("scroll", demandeE); win.removeEventListener("resize", demandeE); win.removeEventListener("load", demandeE);
      });
    } else doc.documentElement.classList.remove("mep-anim");

    // défilement : --mw-p suit le passage de l'objet à l'écran (0,5 : à sa place), --mw-q sa présence (1 : entièrement là)
    var suivis = [];
    liste.forEach(function (a) {
      var el = (a.d || a.f) && q(a.s);
      if (!el) return;
      var o = { el: el, d: calme ? null : a.d, f: a.f, p: -1, q: -1, dy: 0, p0: 0.5, debut: false };
      if (o.f) el.classList.add("mepe-pin");
      suivis.push(o);
      E.defait.push(function () { el.style.removeProperty("--mw-p"); el.style.removeProperty("--mw-q"); el.style.removeProperty("--mw-r"); el.classList.remove("mepe-pin"); el.classList.remove("mepe-attend"); });
    });
    if (!suivis.length) return;
    var mesurable = function (o) { return o.d && o.d.b && o.el.parentElement || o.el; };      // un fond se compte sur sa bande : lui dépasse d'elle, ou tient à l'écran
    var hautPage = function (o) {             // le haut de l'objet dans la page, sans ses déplacements (qui fausseraient la mesure)
      var m = mesurable(o), e = m, y = 0;
      if (e.offsetParent) { for (; e; e = e.offsetParent) y += e.offsetTop + (e === m ? 0 : e.clientTop || 0); return y; }
      var r = m.getBoundingClientRect();
      return r.top + r.height / 2 - hauteur(m, r) / 2 + win.pageYOffset - o.dy;
    };
    var passage = function (o, haut) {        // 0 quand le haut de l'objet touche le bas de l'écran, 1 quand son bas a quitté le haut
      var H = win.innerHeight, m = mesurable(o), h = hauteur(m, m.getBoundingClientRect());
      return borne((H - haut) / (H + h), 0, 1);
    };
    var mesure = function () {                // ce qui se voit en ouvrant la page reste exactement là où on l'a posé
      suivis.forEach(function (o) {
        if (!o.d) return;
        var haut = hautPage(o);
        o.debut = haut < win.innerHeight;
        if (o.d.b) {
          var m = mesurable(o);
          o.debut = haut + hauteur(m, m.getBoundingClientRect()) / 2 < win.innerHeight;      // une bande qui ne fait que dépasser en bas de l'écran n'est pas encore arrivée
          var w = o.el.offsetWidth, h = o.el.offsetHeight;
          if (w && h) o.el.style.setProperty("--mw-r", Math.max(w / h, h / w).toFixed(2));
        }
        o.p0 = o.debut ? passage(o, haut) : 0.5;
      });
    };
    var attente = false;
    var maj = function () {
      attente = false;
      var y = win.pageYOffset, tel = petit();
      suivis.forEach(function (o) {
        if (o.f) o.el.classList.toggle("mepe-attend", y < (tel ? o.f.m : o.f.t != null && tab() ? o.f.t : o.f.d));
        if (!o.d || !o.el.isConnected) return;
        var p = passage(o, hautPage(o) - y), v = borne(o.d.b && o.debut && o.p0 < 1 ? 0.5 + (p - o.p0) / (1 - o.p0) / 2 : p - o.p0 + 0.5, 0, 1);      // un fond visible dès l'ouverture part du milieu et finit sa course en quittant l'écran
        if (v !== o.p) { o.p = v; o.el.style.setProperty("--mw-p", v.toFixed(4)); o.dy = (v - 0.5) * (o.d.py || 0); }
        if (o.d.q) {
          var zone = o.d.zone || 0, qe = o.debut || !zone ? 1 : borne(p / zone, 0, 1), qs = o.d.sortie && zone ? borne((1 - p) / zone, 0, 1) : 1, pres = Math.min(qe, qs);
          if (pres !== o.q) { o.q = pres; o.el.style.setProperty("--mw-q", pres.toFixed(4)); }
        }
      });
    };
    var demande = function () { if (!attente) { attente = true; (win.requestAnimationFrame || win.setTimeout)(maj); } };
    var taille = function () { mesure(); demande(); };
    win.addEventListener("scroll", demande, { passive: true }); win.addEventListener("resize", taille); win.addEventListener("load", taille);
    E.defait.push(function () { win.removeEventListener("scroll", demande); win.removeEventListener("resize", taille); win.removeEventListener("load", taille); });
    E.mesure = taille; E.defait.push(function () { E.mesure = null; });      // un onglet qui s'ouvre montre des objets qu'on n'avait pas pu mesurer
    mesure(); maj();
  }

  /* ----- fenêtres surgissantes : ce qui les ouvre (un lien, l'arrivée sur la page, le défilement, la souris qui s'en va, l'inactivité)
     et ce qui les ferme (la croix, un clic à côté, Échap, un lien vers #mep-ferme, un délai) -----
     La liste vient de la mise en page (doc.__mepFen, posée par mepApplique) : { id, fen: { n son nom, o ce qui l'ouvre toute seule
     (a arrivée, d défilement, s sortie, r repos), t secondes, p part de la page, f fréquence (rien : une fois par session, t toujours,
     j par jour, s par semaine, u une seule fois, f jusqu'à ce qu'on la ferme), x 0 sans croix, v 0 le voile ne ferme pas,
     e 0 Échap ne ferme pas, a fermeture seule (secondes), l 1 sans voile (la page reste utilisable) } }.
     Une seule fenêtre à voile est ouverte à la fois : celle qui s'ouvre toute seule attend que l'autre soit fermée, celle qu'un lien
     ouvre la remplace. Les fenêtres sans voile (un bandeau en bas de l'écran) vivent à côté, autant qu'on veut.
     Pendant qu'on édite, rien ne s'ouvre : l'éditeur montre lui-même la fenêtre qu'on compose. */
  function fenetres() {
    var liste = doc.__mepFen || [], F = doc.__mepF || (doc.__mepF = { cle: "", defait: [] });
    var cle = (edition() ? "e" : "n") + JSON.stringify(liste);
    if (cle === F.cle) return;
    F.cle = cle;
    F.defait.forEach(function (f) { try { f(); } catch (e) {} }); F.defait = [];
    if (edition() || !liste.length) return;
    var calme = !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var essai = /[?&]edition/.test(win.location.search);      // dans l'éditeur, en mode « Naviguer » : rien n'est retenu, chaque essai repart de zéro
    var parId = {}, ouvertes = [], enAttente = [], vues = {}, appui = null;      // ouvertes : dans l'ordre où elles se sont ouvertes
    liste.forEach(function (x) { parId[x.id] = x; });
    var voile = function (x) { var r = null; tous(doc, "mep-f").forEach(function (m) { if (m.getAttribute("data-id") === x.id) r = m; }); return r; };
    var lit = function (zone, k) { try { return win[zone].getItem(k); } catch (e) { return null; } };
    var ecrit = function (zone, k, v) { try { win[zone].setItem(k, v); } catch (e) {} };
    var etatDe = function (x) { for (var i = 0; i < ouvertes.length; i++) if (ouvertes[i].x === x) return ouvertes[i]; return null; };
    var devant = function () { for (var i = ouvertes.length - 1; i >= 0; i--) if (!ouvertes[i].x.fen.l) return ouvertes[i]; return null; };      // celle qui a pris la main (une seule à la fois) ; les fenêtres « sans voile » vivent à côté
    var peut = function (x) {            // la fréquence choisie permet-elle de l'ouvrir toute seule ?
      var f = x.fen.f || "", k = "mep-fen:" + x.id;
      if (vues[x.id]) return false;      // déjà ouverte toute seule depuis l'arrivée sur cette page
      if (essai) return true;
      var d = new Date(), jour = d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
      if ((x.fen.du && jour < x.fen.du) || (x.fen.au && jour > x.fen.au)) return false;      // hors des jours choisis, seul un lien l'ouvre
      if (f === "t") return true;
      if (f === "f") return lit("localStorage", k + ":f") == null;
      if (!f) return lit("sessionStorage", k) == null;
      var t = +lit("localStorage", k) || 0;
      return f === "u" ? !t : Date.now() - t > (f === "j" ? 1 : 7) * 86400000;
    };
    var ferme = function (E, visiteur, vite) {      // visiteur : c'est lui qui la ferme (croix, clic à côté, Échap, lien) ; vite : sans attendre la fin du fondu
      var i = ouvertes.indexOf(E); if (i < 0) return;
      ouvertes.splice(i, 1); win.clearTimeout(E.min);
      if (visiteur && !essai && E.x.fen.f === "f") ecrit("localStorage", "mep-fen:" + E.x.id + ":f", "1");
      if (E.defile != null) doc.documentElement.style.overflow = E.defile;
      tous(E.el, "video,audio").forEach(function (m) { try { m.pause(); } catch (e) {} });      // rien ne continue de jouer dans une fenêtre fermée
      tous(E.el, "iframe").forEach(function (f) { if (f.__mepAffiche && f.parentNode) f.parentNode.replaceChild(f.__mepAffiche, f); });
      var fin = function () { if (etatDe(E.x)) return; E.el.removeAttribute("data-ouvert"); E.el.removeAttribute("data-ferme"); };      // rouverte entre-temps : elle reste
      if (calme || vite || E.x.fen.q === 0) fin(); else { E.el.setAttribute("data-ferme", ""); win.setTimeout(fin, 200); }
      if (!E.x.fen.l && E.avant && E.avant !== doc.body && E.avant.focus && doc.documentElement.contains(E.avant)) { try { E.avant.focus({ preventScroll: true }); } catch (e) {} }
      if (!E.x.fen.l && enAttente.length && !vite) { var s = enAttente.shift(); win.setTimeout(function () { if (!devant() && peut(s)) ouvre(s, true); }, 400); }
    };
    var ouvre = function (x, seule) {    // seule : ouverte par la page (et non par un lien) ; rend vrai si elle s'est ouverte
      var el = voile(x), boite = el && el.querySelector("mep-s");
      if (!el || !boite || etatDe(x)) return false;
      if (win.getComputedStyle(boite).display === "none") return false;      // masquée sur cet appareil
      var D = x.fen.l ? null : devant();
      if (D) { if (seule) { if (enAttente.indexOf(x) < 0) enAttente.push(x); return false; } ferme(D, false, true); }      // une seule prend la main à la fois : celle qui s'ouvre toute seule attend son tour, celle qu'un lien ouvre remplace l'autre
      var E = { x: x, el: el, avant: doc.activeElement, defile: null, min: 0 };
      ouvertes.push(E);
      el.removeAttribute("data-ferme"); el.setAttribute("data-ouvert", "");
      el.scrollTop = 0;
      tous(el, "video[autoplay]").forEach(function (m) { try { var j = m.play(); if (j && j.catch) j.catch(function () {}); } catch (e) {} });      // une vidéo réglée pour partir seule repart à chaque ouverture
      if (!x.fen.l) {                    // elle prend la main : la page ne défile plus derrière elle, le clavier reste dedans
        E.defile = doc.documentElement.style.overflow; doc.documentElement.style.overflow = "hidden";
        boite.setAttribute("tabindex", "-1"); try { boite.focus({ preventScroll: true }); } catch (e) { try { boite.focus(); } catch (e2) {} }
      }
      if (x.fen.a) E.min = win.setTimeout(function () { ferme(E, false); }, x.fen.a * 1000);
      if (seule) { vues[x.id] = 1; if (!essai) { ecrit("sessionStorage", "mep-fen:" + x.id, "1"); ecrit("localStorage", "mep-fen:" + x.id, String(Date.now())); } }
      return true;
    };
    var atteints = function (el) {
      return tous(el, "a[href],button,input,select,textarea,iframe,audio[controls],video[controls],[tabindex]").filter(function (n) { return n.tabIndex >= 0 && !n.disabled && n.getClientRects().length; });
    };
    var touche = function (ev) {
      if (!ouvertes.length || doc.querySelector("mep-o")) return;      // une image agrandie par-dessus la fenêtre : c'est elle qui a la main
      var D = devant();
      if (ev.key === "Escape" || ev.key === "Esc") {      // Échap ferme celle qui a la main ; sinon la dernière ouverte « sans voile »
        var E = D || ouvertes[ouvertes.length - 1];
        if (E.x.fen.e !== 0) { ev.preventDefault(); ferme(E, true); }
        return;
      }
      if (ev.key !== "Tab" || !D) return;
      var f = atteints(D.el), a = doc.activeElement, dedans = D.el.contains(a) && a !== D.el.querySelector("mep-s");
      if (!f.length) { ev.preventDefault(); return; }
      if (ev.shiftKey && (!dedans || a === f[0])) { ev.preventDefault(); f[f.length - 1].focus(); }
      else if (!ev.shiftKey && (!dedans || a === f[f.length - 1])) { ev.preventDefault(); f[0].focus(); }
    };
    var presse = function (ev) { appui = ev.target; };
    var clic = function (ev) {
      var t = ev.target, depart = appui; appui = null;
      if (!t || !t.closest) return;
      var v = t.closest("mep-f"), E = null;      // la fenêtre où le clic a lieu
      if (v) ouvertes.forEach(function (o) { if (o.el === v) E = o; });
      if (E) {
        if (t.closest(".mepf-x")) { ev.preventDefault(); ferme(E, true); return; }
        if (t === E.el && depart === t && E.x.fen.v !== 0) { ferme(E, true); return; }      // un clic sur le voile, commencé sur le voile
      }
      if (ev.defaultPrevented || ev.button || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
      var a = t.closest("a[href]"); if (!a) return;
      var h = a.getAttribute("href") || "", i = h.indexOf("#"); if (i < 0) return;
      if (i > 0 && (a.host !== win.location.host || chemin(a) !== chemin(win.location))) return;      // un lien vers une autre page : la fenêtre s'ouvrira là-bas, à l'arrivée
      var nom = h.slice(i + 1), x = /^mep-fen-/.test(nom) ? parId[nom.slice(8)] : null;
      if (nom === "mep-ferme") { ev.preventDefault(); E = E || devant() || ouvertes[ouvertes.length - 1]; if (E) ferme(E, true); }      // la fenêtre où se trouve le lien ; depuis la page : celle qui a la main
      else if (x) { ev.preventDefault(); ouvre(x, false); }
    };
    doc.addEventListener("keydown", touche, true); doc.addEventListener("mousedown", presse, true); doc.addEventListener("click", clic);
    F.defait.push(function () {
      doc.removeEventListener("keydown", touche, true); doc.removeEventListener("mousedown", presse, true); doc.removeEventListener("click", clic);
      enAttente.length = 0; ouvertes.slice().forEach(function (E) { ferme(E, false, true); });
    });
    // ce qui ouvre une fenêtre toute seule
    liste.forEach(function (x) {
      var o = x.fen.o; if (!o || !peut(x)) return;
      var lance = function () { if (peut(x)) ouvre(x, true); };
      if (o === "a") {
        var m = win.setTimeout(lance, (x.fen.t || 0) * 1000);
        F.defait.push(function () { win.clearTimeout(m); });
      } else if (o === "d") {              // la page a défilé d'une certaine part de sa hauteur
        var suit = function () {
          var max = doc.documentElement.scrollHeight - win.innerHeight;
          if (max > 0 && win.pageYOffset >= max * (x.fen.p || 0) / 100 - 1 && win.pageYOffset > 0) { win.removeEventListener("scroll", suit); lance(); }
        };
        win.addEventListener("scroll", suit, { passive: true });
        F.defait.push(function () { win.removeEventListener("scroll", suit); });
      } else if (o === "s") {              // la souris quitte la page par le haut (vers la barre d'adresse ou les onglets) : ordinateur seulement
        var t0 = Date.now(), sort = function (ev) { if (ev.clientY <= 0 && !ev.relatedTarget && Date.now() - t0 > 1500) lance(); };
        doc.documentElement.addEventListener("mouseleave", sort);
        F.defait.push(function () { doc.documentElement.removeEventListener("mouseleave", sort); });
      } else if (o === "r") {              // un moment sans rien faire
        var r = 0, noms = ["mousemove", "keydown", "scroll", "touchstart", "click"];
        var arme = function () { win.clearTimeout(r); if (!vues[x.id]) r = win.setTimeout(lance, (x.fen.t || 20) * 1000); };
        noms.forEach(function (n) { win.addEventListener(n, arme, { passive: true }); });
        arme();
        F.defait.push(function () { win.clearTimeout(r); noms.forEach(function (n) { win.removeEventListener(n, arme); }); });
      }
    });
    // une adresse qui finit par #mep-fen-<id> : la fenêtre s'ouvre à l'arrivée
    var vise = /^#mep-fen-(.+)$/.exec(win.location.hash || "");
    if (vise && parId[vise[1]] && !doc.__mepFenVise) { doc.__mepFenVise = 1; ouvre(parId[vise[1]], false); }
  }

  /* ----- les composants libres (composants.js) : leurs fichiers chargés une fois dans la page, puis chacun mis en route.
     Dans l'appli, ils viennent du logiciel (MEP_CP_BASE, posé par composants.js) ; sur le site, du dossier composants/ que la fabrication y copie.
     Une boîte dont le mode change (Éditer / Naviguer) ou qui quitte la page est arrêtée et remise comme la page l'a écrite, puis refaite. ----- */
  var moins = function () { return !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches); };
  function vraie(c, dans) {             // une couleur telle que la peint la page (une couleur du thème est une variable CSS : un canevas ne la lit pas)
    if (!c) return c;
    var s = doc.createElement("i"); s.style.cssText = "display:none;color:" + c; (dans || doc.body).appendChild(s);
    var v = win.getComputedStyle(s).color; s.remove(); return v || c;
  }
  function hexa(c, dans) {              // la même, en #rrggbb (canvas-confetti ne lit que ça)
    var m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(vraie(c, dans) || "");
    return m ? "#" + [m[1], m[2], m[3]].map(function (n) { return ("0" + Math.round(+n).toString(16)).slice(-2); }).join("") : c;
  }
  function cpCharge(id, fichiers) {
    var c = doc.__mepCpCharge || (doc.__mepCpCharge = {});
    if (c[id]) return c[id];
    var base = doc.__mepCp || window.MEP_CP_BASE || "../composants/";
    return (c[id] = fichiers.reduce(function (p, f) {
      return p.then(function () {
        return new Promise(function (ok, non) {
          var css = /\.css$/.test(f), e = doc.createElement(css ? "link" : "script");
          e.setAttribute("data-mep-cp", id);
          e.onload = function () { ok(); };
          e.onerror = function () { e.remove(); non(new Error("Composant « " + id + " » : " + f + " ne se charge pas")); };
          if (css) { e.rel = "stylesheet"; e.href = base + id + "/" + f; } else { e.async = false; e.src = base + id + "/" + f; }
          doc.head.appendChild(e);
        });
      });
    }, Promise.resolve()).catch(function (e) { delete c[id]; throw e; }));
  }
  function cpQuand(el, q, part, x, fin) {      // part() : quand l'effet se met en route ; fin() : quand la souris s'en va (au survol)
    var sur = function (n, f) { el.addEventListener(n, f); x.fins.push(function () { el.removeEventListener(n, f); }); };
    if (q === "auto") part();
    else if (q === "survol") { sur("mouseenter", part); if (fin) sur("mouseleave", fin); }
    else if (q === "clic") sur("click", part);
    else if (!win.IntersectionObserver) part();
    else {                               // en arrivant à l'écran (un quart de l'objet visible), une fois
      var io = new win.IntersectionObserver(function (l) { if (l.some(function (e) { return e.isIntersecting; })) { io.disconnect(); part(); } }, { threshold: 0.25 });
      io.observe(el); x.fins.push(function () { io.disconnect(); });
    }
  }
  var CP = {
    glitch: function (el, r, ed, x) {
      var c = el.firstElementChild, P = win.PowerGlitch; if (!c || !P || ed || moins()) return;
      var mode = r.quand === "survol" ? "hover" : r.quand === "clic" ? "click" : "always";
      var g = P.glitch([c], { playMode: mode, createContainers: true, hideOverflow: !!r.coupe,
        timing: { duration: r.duree * 1000, iterations: mode === "click" ? 1 : Infinity },
        glitchTimeSpan: r.de < r.a && !(r.de === 0 && r.a === 100) ? { start: r.de / 100, end: r.a / 100 } : false,
        shake: r.secoue ? { velocity: 15, amplitudeX: r.secoue / 100, amplitudeY: r.secoue / 100 } : false,
        slice: r.tranches ? { count: r.tranches, velocity: 15, minHeight: 0.02, maxHeight: Math.max(0.02, r.haut / 100), hueRotate: r.teinte !== false, cssFilters: "" } : false,
        pulse: r.pulse ? { scale: 1.08 } : false });
      x.fins.push(function () { g.stopGlitch(); });
    },
    avantapres: function () {},          // l'élément <img-comparison-slider> vit tout seul ; dans l'appli, la souris le traverse (CSS)
    panorama: function (el, r, ed, x) {
      var p = el.querySelector(".mepw-cp-pano"), P = win.pannellum; if (!p || !P) return;
      p.innerHTML = "";
      var o = { type: "equirectangular", panorama: r.src, autoLoad: true, autoRotate: ed || moins() ? 0 : -r.tourne, autoRotateInactivityDelay: 4000,
        yaw: r.yaw, pitch: r.pitch, hfov: r.champ, showControls: !ed && (r.commandes || r.plein), showZoomCtrl: !!r.commandes, showFullscreenCtrl: !!r.plein,
        mouseZoom: !ed && !!r.molette, keyboardZoom: !ed, doubleClickZoom: !ed, draggable: !ed, disableKeyboardCtrl: ed, compass: !!r.boussole,
        strings: { loadButtonLabel: "Ouvrir la<br>photo à 360°", loadingLabel: "Chargement…", bylineLabel: "par %s", noPanoramaError: "Aucune photo choisie.",
          fileAccessError: "La photo %s ne s'ouvre pas.", malformedURLError: "L'adresse de la photo ne va pas.", iOS8WebGLError: "Cet appareil ne lit que les JPEG progressifs.",
          genericWebGLError: "Ce navigateur ne sait pas montrer une photo à 360° (WebGL).", textureSizeError: "Cette photo est trop grande pour cet appareil : %spx de large, il en accepte %spx au plus.",
          unknownError: "La photo à 360° n'a pas pu s'afficher." } };
      if (r.titre) o.title = r.titre;      // pannellum montre un titre dès que la clé existe
      var v = P.viewer(p, o);
      x.fins.push(function () { try { v.destroy(); } catch (e) {} });
    },
    onde: function (el, r, ed, x) {
      var au = el.querySelector("audio"), w = el.querySelector(".mepw-cp-w"), W = win.WaveSurfer; if (!au || !w || !W) return;
      var b = el.querySelector(".mepw-cp-lire"), t = el.querySelector(".mepw-cp-tps"), o = { container: w, media: au, height: r.haut, waveColor: vraie(r.couleur, el), progressColor: vraie(r.lu, el),
        cursorColor: r.curseur ? vraie(r.curseur, el) : "transparent", cursorWidth: r.curseur ? 2 : 0, normalize: !!r.plat, interact: !ed, dragToSeek: !ed };
      if (r.barre) { o.barWidth = r.barre; o.barGap = r.ecart; o.barRadius = r.arrondi; }
      var ws = W.create(o);
      el.classList.add("mepw-cp-pret");
      var mmss = function (s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); };
      var temps = function () { if (t) t.textContent = mmss(ws.getCurrentTime()) + " / " + mmss(ws.getDuration()); };
      ws.on("ready", temps); ws.on("timeupdate", temps);
      ws.on("play", function () { b.textContent = "\u275A\u275A"; b.setAttribute("aria-label", "Pause"); });
      ws.on("pause", function () { b.textContent = "\u25B6\uFE0E"; b.setAttribute("aria-label", "Lire"); });
      ws.on("error", function () { el.classList.remove("mepw-cp-pret"); });      // un son que le navigateur ne décode pas : le lecteur habituel revient
      if (b) b.addEventListener("click", function () { if (!edition()) ws.playPause(); });
      x.fins.push(function () { au.pause(); ws.destroy(); });
    },
    lottie: function (el, r, ed, x) {
      var b = el.querySelector(".mepw-cp-lot"), L = win.lottie; if (!b || !L) return;
      var an = L.loadAnimation({ container: b, renderer: "svg", loop: r.boucle, autoplay: false, path: r.src, rendererSettings: { preserveAspectRatio: r.remplir ? "xMidYMid slice" : "xMidYMid meet" } });
      x.fins.push(function () { an.destroy(); });
      an.setSpeed(r.vitesse);
      an.addEventListener("DOMLoaded", function () {
        an.goToAndStop(Math.round(Math.max(0, an.totalFrames - 1) * r.arret / 100), true);
        if (ed || moins()) return;
        var lit = function () { an.setDirection(1); if (!r.boucle && an.currentFrame >= an.totalFrames - 1) an.goToAndPlay(0, true); else an.play(); };
        if (r.quand === "clic") cpQuand(el, "clic", function () { if (an.isPaused) lit(); else an.pause(); }, x);
        else cpQuand(el, r.quand, lit, x, r.quand === "survol" ? function () { if (r.retour) { an.setDirection(-1); an.play(); } else an.pause(); } : null);
      });
    },
    annote: function (el, r, ed, x) {
      var R = win.RoughNotation, mots = tous(el, ".mepw-cp-m"); if (!R || !mots.length) return;
      var anime = !ed && !moins(), c = vraie(r.couleur, el);
      var l = mots.map(function (m) { return R.annotate(m, { type: r.forme, color: c, strokeWidth: r.ep, padding: r.marge, iterations: r.passes, animate: anime, animationDuration: r.duree * 1000, multiline: true, brackets: ["left", "right"] }); });
      x.fins.push(function () { l.forEach(function (a) { a.remove(); }); });
      var montre = function () { if (r.suite && l.length > 1 && anime) R.annotationGroup(l).show(); else l.forEach(function (a) { a.show(); }); };
      if (!anime) montre();
      else cpQuand(el, r.quand, montre, x, r.quand === "survol" ? function () { l.forEach(function (a) { a.hide(); }); } : null);
    },
    machine: function (el, r, ed, x) {
      var t = el.querySelector(".mepw-cp-tape"), T = win.Typed; if (!t || !T || ed || moins()) return;
      cpQuand(el, r.quand, function () {
        t.textContent = "";                // le texte écrit dans la page (la première phrase) : Typed le reprendrait comme une phrase de plus
        var ty = new T(t, { strings: r.phrases, typeSpeed: r.frappe, backSpeed: r.efface, backDelay: r.pause * 1000, loop: r.boucle, shuffle: r.melange,
          showCursor: !!r.curseur, cursorChar: r.curseur || "|", contentType: "null", autoInsertCss: false, smartBackspace: true });
        x.fins.push(function () { ty.destroy(); });
      }, x);
    },
    compteur: function (el, r, ed, x) {
      var n = el.querySelector(".mepw-cp-n"), C = win.countUp && win.countUp.CountUp; if (!n || !C || ed || moins()) return;
      var ecrit = function (v) {          // le chiffre comme composants.js l'écrit dans la page
        var p = Math.abs(v).toFixed(r.dec).split("."), s = (v < 0 ? "\u2212" : "") + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, r.sep) + (p[1] ? r.virg + p[1] : "");
        return (r.avant + s + r.apres).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      };
      var c = new C(n, r.a, { startVal: r.de, duration: r.duree, decimalPlaces: r.dec, useEasing: r.doux !== false, formattingFn: ecrit });
      if (c.error) return;
      c.reset();
      cpQuand(el, r.quand, function () { c.reset(); c.start(); }, x);
      x.fins.push(function () { c.reset(); });
    },
    confettis: function (el, r, ed, x) {
      var F = win.confetti; if (!F || ed) return;
      var couleurs = (r.couleurs && r.couleurs.length ? r.couleurs : ["var(--mep-c3,#9781ff)", "var(--mep-c5,#ed11ff)", "#ffffff", "#ffd84a"]).map(function (c) { return hexa(c, el); });
      var formes = r.formes === "mix" ? ["square", "circle"] : [r.formes], h = 0;
      var un = function (n, o) {
        var b = { particleCount: Math.max(1, Math.round(n)), spread: r.large, startVelocity: r.vitesse, gravity: r.gravite, scalar: r.taille, shapes: formes, colors: couleurs, disableForReducedMotion: true, zIndex: 2147483000 };
        for (var k in o) b[k] = o[k];
        F(b);
      };
      var gerbe = function (n, pluie) {
        if (r.depuis === "bas") un(n, { origin: { x: 0.5, y: 1.05 }, angle: 90 });
        else if (r.depuis === "haut") {
          if (pluie) un(n, { origin: { x: Math.random(), y: -0.08 }, angle: 270, startVelocity: Math.max(2, r.vitesse / 4), drift: Math.random() - 0.5 });
          else for (var i = 0; i < 6; i++) un(n / 6, { origin: { x: (i + 0.5) / 6, y: -0.08 }, angle: 270, startVelocity: Math.max(2, r.vitesse / 4) });
        } else if (r.depuis === "cotes") { un(n / 2, { origin: { x: -0.04, y: 0.7 }, angle: 60 }); un(n / 2, { origin: { x: 1.04, y: 0.7 }, angle: 120 }); }
        else { var q = el.getBoundingClientRect(); un(n, { origin: { x: (q.left + q.width / 2) / win.innerWidth, y: (q.top + q.height / 2) / win.innerHeight }, angle: 90 }); }
      };
      var part = function () {
        if (!r.duree) { gerbe(r.nombre); return; }
        win.clearInterval(h);
        var fin = Date.now() + r.duree * 1000, n = r.nombre / (r.duree * 5);
        h = win.setInterval(function () { if (Date.now() > fin || !el.isConnected) { win.clearInterval(h); return; } gerbe(n, true); }, 200);
      };
      cpQuand(el, r.quand, part, x);
      x.fins.push(function () { win.clearInterval(h); });
    },
    penche: function (el, r, ed, x) {
      var c = el.querySelector(".mepw-cp-carte"), V = win.VanillaTilt; if (!c || !V || ed || moins()) return;
      V.init(c, { max: r.max, speed: r.vitesse, perspective: r.persp, scale: r.echelle, glare: !!r.reflet, "max-glare": r.refletMax, axis: r.axe === "x" ? "y" : r.axe === "y" ? "x" : null, reverse: !!r.inverse, gyroscope: !!r.gyro, reset: true });
      x.fins.push(function () { if (c.vanillaTilt) c.vanillaTilt.destroy(); });
    },
    livre: function (el, r, ed, x) {
      var b = el.querySelector(".mepw-cp-pages"), S = win.St; if (!b || !S || ed) return;
      var pages = tous(b, ".mepw-cp-page"), W = el.clientWidth, H = el.clientHeight; if (!pages.length || !W || !H) return;
      // sa taille : le livre ouvert (deux pages) tient dans le cadre ; une page seule si on le demande ou si deux pages seraient trop étroites
      var deux = Math.min(W, H * 2 * r.ratio), une = r.une || deux < 420 || pages.length < 2, bw = Math.floor(une ? Math.min(W, H * r.ratio) : deux), bh = une ? bw / r.ratio : bw / (2 * r.ratio);
      b.style.cssText = "width:" + bw + "px;margin:" + Math.max(0, Math.floor((H - bh) / 2)) + "px auto 0";
      el.classList.add("mepw-cp-pret");
      var f = new S.PageFlip(b, { width: Math.round(1000 * r.ratio), height: 1000, size: "stretch", minWidth: une ? Math.ceil(bw / 2) + 1 : 1, maxWidth: 99999, minHeight: 1, maxHeight: 99999,
        usePortrait: une, showCover: !!r.couverture, drawShadow: r.ombre > 0, maxShadowOpacity: r.ombre || 0.01, flippingTime: moins() ? 250 : r.vitesse, showPageCorners: r.coins !== false,
        mobileScrollSupport: true, startPage: Math.min(el.__mepCpPage || 0, pages.length - 1) });
      f.loadFromHTML(pages);
      b.style.width = bw + "px"; b.style.maxWidth = "none"; b.style.minWidth = "0px"; f.update();      // PageFlip lui donne toute la largeur du cadre : il reprend la sienne
      f.on("flip", function (e) { el.__mepCpPage = e.data; });
      var prec = el.querySelector(".mepw-cp-prec"), suiv = el.querySelector(".mepw-cp-suiv");
      if (prec) prec.addEventListener("click", function () { if (!edition()) f.flipPrev("bottom"); });
      if (suiv) suiv.addEventListener("click", function () { if (!edition()) f.flipNext("bottom"); });
      var t = 0, taille = function () {      // le cadre change de taille (fenêtre, téléphone) : le livre se refait à la nouvelle mesure, à la même page
        win.clearTimeout(t);
        t = win.setTimeout(function () { if (el.isConnected && (Math.abs(el.clientWidth - W) > 2 || Math.abs(el.clientHeight - H) > 2)) x.refait(); }, 200);
      };
      var ro = win.ResizeObserver ? new win.ResizeObserver(taille) : null;
      if (ro) ro.observe(el); else win.addEventListener("resize", taille);
      x.fins.push(function () { if (ro) ro.disconnect(); else win.removeEventListener("resize", taille); win.clearTimeout(t); try { f.destroy(); } catch (e) {} });
    },
    objet3d: function (el, r, ed) {
      var m = el.querySelector("model-viewer"); if (!m || ed) return;      // dans l'appli : l'objet immobile, sous son point de vue de départ
      if (r.tourne && !moins()) { m.setAttribute("auto-rotate", ""); m.setAttribute("auto-rotate-delay", "0"); m.setAttribute("rotation-per-second", r.vitesse + "deg"); }
      if (r.camera) { m.setAttribute("camera-controls", ""); m.setAttribute("touch-action", "pan-y"); if (!r.zoom) m.setAttribute("disable-zoom", ""); }
    },
    brouille: function (el, r, ed, x) {
      var t = el.querySelector(".mepw-cp-t"), B = win.baffle; if (!t || !B || ed || moins()) return;
      var w = doc.createTreeWalker(t, 4), n, l = [], m = [];      // baffle réécrit tout le texte d'un élément : chaque bout de texte reçoit le sien, les retours à la ligne restent
      while ((n = w.nextNode())) if (n.nodeValue.trim()) l.push(n);
      l.forEach(function (n) { var s = doc.createElement("span"); n.parentNode.insertBefore(s, n); s.appendChild(n); m.push(s); });
      if (!m.length) return;
      var b = B(m, { characters: r.signes, speed: r.vitesse }), h = 0;
      var part = function () {
        b.start().reveal(r.duree * 1000);
        if (r.repete > 0 && !h) h = win.setInterval(function () { if (!doc.hidden) b.start().reveal(r.duree * 1000); }, (r.repete + r.duree) * 1000);
      };
      cpQuand(el, r.quand, part, x);
      x.fins.push(function () { win.clearInterval(h); b.stop(); });
    },
    qrcode: function () {}               // dessiné dans l'appli : rien à faire dans la page
  };
  function composants() {
    var vus = doc.__mepCpVus || (doc.__mepCpVus = []), ed = edition();
    var arrete = function (x) {
      x.mort = true; vus.splice(vus.indexOf(x), 1);
      x.fins.forEach(function (f) { try { f(); } catch (e) {} });
      if (x.el.isConnected) { x.el.innerHTML = x.html; x.el.className = x.cls; }
      x.el.__mepCp = null;
    };
    vus.slice().forEach(function (x) { if (!x.el.isConnected || x.ed !== ed) arrete(x); });
    tous(doc, "mep-a .mepw-cp[data-cp]").forEach(function (el) {
      if (el.__mepCp) return;
      var id = el.getAttribute("data-cp"), x = { el: el, ed: ed, html: el.innerHTML, cls: el.className, fins: [] }, r = {};
      if (!CP.hasOwnProperty(id)) return;
      el.__mepCp = x; vus.push(x); x.cache = !el.getClientRects().length;      // dans un onglet fermé : il sera refait à sa vraie taille quand on l'ouvrira
      x.refait = function () { if (!x.mort) { arrete(x); composants(); } };
      try { r = JSON.parse(el.getAttribute("data-r") || "{}") || {}; } catch (e) {}
      var f = (el.getAttribute("data-f") || "").split(" ").filter(function (n) { return /^[\w.-]+$/.test(n); });
      cpCharge(id, f).then(function () { if (!x.mort) CP[id](el, r, ed, x); })
        .catch(function (e) { if (win.console) win.console.warn(e); });
    });
  }

  /* ----- un widget qui se charge au clic (widgets.js) : son cadre n'est posé qu'à ce moment-là ----- */
  function widget(r) {
    var b = r.querySelector(".mepw-wid-f"); if (!b) return;
    b.addEventListener("click", function () {
      if (edition() || !/^https:\/\//.test(b.getAttribute("data-src") || "")) return;
      var f = doc.createElement("iframe");
      f.src = b.getAttribute("data-src"); f.title = b.getAttribute("data-titre") || "";
      f.setAttribute("allow", b.getAttribute("data-allow") || ""); f.setAttribute("allowfullscreen", ""); f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      if (b.getAttribute("data-sandbox")) f.setAttribute("sandbox", b.getAttribute("data-sandbox"));
      b.parentNode.replaceChild(f, b);
    });
  }

  /* ----- un objet qui change de hauteur (un agenda) : sa section et ce qui est dessous le suivent (hauteurs.js a écrit les règles) ----- */
  function suitHauteur(r) {
    var h = r.closest("mep-a"), s = h && h.closest("mep-s"), n = h && "--mw-hd-" + h.getAttribute("data-id"), vu = 0; if (!s) return;
    if (h.__mwHaut) { h.__mwHaut(); return; }      // redessiné dans l'éditeur : son hôte est déjà suivi
    var voit = h.__mwHaut = function () {
      if (!h.isConnected) return;
      var ha = edition() ? 0 : parseFloat(win.getComputedStyle(h).getPropertyValue("--mw-ha")), d = ha > 0 && h.offsetHeight ? h.offsetHeight - ha : 0; if (Math.abs(d) < 2 || (d < 0 && [].some.call(h.querySelectorAll("img"), function (i) { return !i.complete && i.getClientRects().length && i.offsetHeight < 30; }))) d = 0;      // ses photos arrivent : il va encore grandir
      if (d !== vu) { vu = d; if (d) s.style.setProperty(n, d + "px"); else s.style.removeProperty(n); }
    };
    voit(); win.addEventListener("resize", voit); if (win.ResizeObserver) new win.ResizeObserver(voit).observe(h);
  }

  var sortes = [["mepw-gal", galerie], ["mepw-wid", widget], ["mepw-film", film], ["mepw-menu", menu], ["mepw-rep", reperes], ["mepw-form", formulaire], ["mepw-acc", accordeon], ["mepw-blocs", blocs], ["mepw-ong", onglets], ["mepw-reb", rebours], ["mepw-part", partage], ["mepw-def", defilant], ["mepw-tab", tableau], ["mepw-son", son], ["mepw-plan", plan], ["mepw-agd", function (r, etat) { if (typeof mepAgenda === "function") mepAgenda(r, doc, etat); suitHauteur(r); }]];      // un agenda : agenda-vit.js
  tous(doc, "mep-a .mepw").forEach(function (r) {
    if (r.__mw) return; r.__mw = 1;
    var hote = r.closest("mep-a"), etat = hote.__mwEtat || (hote.__mwEtat = {});
    sortes.forEach(function (s) { if (r.classList.contains(s[0])) { try { s[1](r, etat); } catch (e) { if (win.console) win.console.error(e); } } });
    if (!hote.__mwHaut && !edition() && win.getComputedStyle(hote).getPropertyValue("--mw-ha")) suitHauteur(r);      // un accordéon, une mosaïque, des blocs que leur section suit
  });
  tous(doc, "mep-a img.mepw-zoom").forEach(function (im) {      // une image seule qui s'agrandit au clic
    if (im.__mw) return; im.__mw = 1;
    im.addEventListener("click", function (ev) { if (edition()) return; ev.preventDefault(); visionneuse([{ src: grande(im), alt: im.alt, leg: im.getAttribute("data-leg") || "", cag: im.getAttribute("data-cag") }], 0, null); });
  });
  zones();
  liensSite();
  fonds();
  animations();
  fenetres();
  grandesDuSite();
  sansRetirees();
  composants();
  if (typeof MepTextes !== "undefined") MepTextes.vit(doc);      // les textes animés (anime-texte.js, présent seulement si la page en a)
  // Une adresse qui finit par #nom : les ancres ajoutées n'existaient pas encore quand la page s'est ouverte, on y va maintenant.
  if (!doc.__mwAncre && win.location.hash.length > 1 && !edition()) {
    var cible = null; try { cible = doc.getElementById(decodeURIComponent(win.location.hash.slice(1))); } catch (e) {}
    if (cible && cible.closest("mep-a")) { doc.__mwAncre = 1; win.setTimeout(function () { cible.scrollIntoView(); }, 80); }
  }
}
