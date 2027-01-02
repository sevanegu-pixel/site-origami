/* Pose la mise en page (textes, images, liens, ajouts) faite dans l'éditeur sur une page du site.
   Sert au site lui-même (collé dans chaque page par mep.py) et à l'éditeur.
   On peut la relancer autant de fois qu'on veut : elle ne refait que ce qui a changé. */
function mepApplique(doc, out, sauf) {
  var win = doc.defaultView;
  var q = function (s) { try { return s ? doc.querySelector(s) : null; } catch (e) { return null; } };
  var s, e, a;
  if (doc.__mepTx) doc.__mepTx.rends();      // les textes découpés en lettres (anime-texte.js) redeviennent eux-mêmes le temps de poser la page ; vivant.js les relance
  if (typeof MepLettres !== "undefined") MepLettres.rends(doc);      // ceux dont les lettres sont posées une à une (plus-courbe.js) aussi
  if (typeof MepVif !== "undefined") MepVif.rends(doc);      // « {année} » reprend ses accolades (plus-vif.js)
  mepOrdonne(doc, out.ordre, out.sections, out.copies);      // d'abord les copies, les sections ajoutées et l'ordre des sections : tous les repères sont notés dans cet ordre-là
  mepMenu(doc, out.menu, out.ici || mepIci(doc), sauf);      // puis les menus du gabarit, rangés d'après le plan du site
  for (s in out.textes || {}) {
    e = q(s);
    if (!e || e === sauf) continue;
    if (e.__mepOrig === undefined) e.__mepOrig = e.innerHTML;
    if (e.innerHTML !== out.textes[s]) e.innerHTML = out.textes[s];
  }
  var tard = 0, dessine = function () { for (var k in out.dessins || {}) { var S = q(k); if (S) mepDessin(S, out.dessins[k]); else tard = 1; } };      // les dessins du site, redessinés ou remplacés
  dessine();
  if (tard && doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", dessine);      // un dessin que le script de la page n'a pas encore dessiné
  for (s in out.attrs || {}) {
    e = q(s);
    if (!e) continue;
    if (!e.__mepAttrs) e.__mepAttrs = {};
    for (a in out.attrs[s]) {
      if (!(a in e.__mepAttrs)) e.__mepAttrs[a] = e.getAttribute(a);
      if (out.attrs[s][a] === null) { if (e.hasAttribute(a)) e.removeAttribute(a); }      // un attribut que le réglage retire (une vidéo sans boucle…)
      else if (e.getAttribute(a) !== out.attrs[s][a]) e.setAttribute(a, out.attrs[s][a]);
      if (e.tagName === "VIDEO" && a === "muted") e.muted = out.attrs[s][a] !== null;      // la propriété ne suit plus l'attribut une fois la vidéo faite
      if (e.tagName === "VIDEO" && a === "autoplay" && !doc.documentElement.classList.contains("mep-edit")) { if (out.attrs[s][a] === null) { if (!e.paused) e.pause(); } else if (e.paused) { var pr = e.play(); if (pr && pr.catch) pr.catch(function () {}); } }
      if (a === "src" && e.hasAttribute("srcset")) e.removeAttribute("srcset");
    }
  }
  // Les ajouts. « libre » : dans un calque posé sur toute la page (il peut dépasser de sa section) ;
  // sinon : dans sa section (découpé et empilé avec elle). Dans les deux cas, mepCale le place.
  var garde = {}, calque = doc.querySelector("mep-c");
  (out.ajouts || []).forEach(function (x) {
    var hote;
    if (x.libre) {
      if (!calque) { calque = doc.createElement("mep-c"); doc.body.appendChild(calque); }
      hote = calque;
    } else hote = q(x.dans) || doc.body;
    if (x.z && hote !== doc.body) hote = mepCase(hote, x.id);      // la zone d'un module (un onglet, un volet…) : dans la case qu'il lui garde
    var n = null;
    doc.querySelectorAll("mep-a").forEach(function (m) { if (m.getAttribute("data-id") === x.id) n = m; });
    if (n && n.parentNode !== hote && (hote.tagName === "MEP-A" || n.parentNode.tagName === "MEP-A" || x.type === "boite")) {      // il entre dans une boîte, il en sort, ou c'est la boîte qui change de place : le même, avec ce qu'il montre
      n.style.left = n.style.top = n.style.visibility = ""; n.__mepX = n.__mepY = undefined;
      hote.appendChild(n);
    }
    if (!n || n.parentNode !== hote) {
      if (n) n.remove();
      n = doc.createElement("mep-a");
      n.setAttribute("data-id", x.id);
      hote.appendChild(n);
    }
    if (n.getAttribute("data-type") !== x.type) n.setAttribute("data-type", x.type);
    if (n.__mepHtml === undefined && n.hasAttribute("data-pose")) n.__mepHtml = x.html;      // déjà écrit dans la page par mep.py : on n'y retouche pas
    if (n.__mepHtml !== x.html && !(sauf && n.contains(sauf))) { if (x.type === "boite") mepBoite(n, x.html); else mepGarnit(n, x.html, n.__mepHtml); n.__mepHtml = x.html; }
    n.__mepAncre = x.libre ? x.ancre || { d: x.dans, m: x.dans } : { d: x.dans, m: x.dans };
    n.__mepAcc = x.acc || null;
    n.__mepZ = x.z || 0; n.__mepZy = x.zy || null;      // une zone, et ce qu'elle tient (vivant.js lui donne la hauteur de son contenu)
    garde[x.id] = 1;
  });
  doc.querySelectorAll("mep-a").forEach(function (m) { if (!garde[m.getAttribute("data-id")]) m.remove(); });
  doc.__mepTab = out.tab || null; doc.__mepTabVu = "";
  mepCale(doc);
  mepFixes(doc, out.fixes);
  if (typeof MepDecors !== "undefined") MepDecors.pose(doc, out.decors);      // les décors qui bougent (anime-decor.js, présent seulement si la page en a)
  if (typeof MepSouris !== "undefined") MepSouris.pose(doc, out.souris);      // ce qui répond à la souris (anime-souris.js, même chose)
  if (typeof MepPhotos !== "undefined") MepPhotos.pose(doc, out.photos);      // les photos vivantes (anime-photo.js, même chose)
  if (typeof MepFil !== "undefined") MepFil.pose(doc, out.filp);      // le fil de la page (anime-fil.js, même chose)
  if (typeof MepSuite !== "undefined") MepSuite.pose(doc, out.suites);      // d'une section à l'autre (anime-suite.js, même chose)
  if (out.prot && doc.__mepProt === undefined) ["contextmenu", "dragstart"].forEach(function (t) { doc.addEventListener(t, function (e) { if (doc.__mepProt && !doc.documentElement.classList.contains("mep-edit") && e.target.closest && e.target.closest("img,video,picture")) e.preventDefault(); }); });
  if (out.prot || doc.__mepProt) doc.__mepProt = !!out.prot;      // « Gêner la copie des images » (navigation.js)
  doc.__mepFonds = out.fonds || [];   // images de fond zoomées (lues par vivant.js)
  doc.__mepAnim = out.anim || [];     // apparitions, effets au défilement (lus par vivant.js)
  if (typeof MepVif !== "undefined") MepVif.pose(doc, out.vifs, sauf);      // les textes qui se mettent à jour seuls : l'année, la date, les jours restants
  doc.__mepCourbes = out.courbes || null; if (typeof MepLettres !== "undefined") MepLettres.pose(doc, sauf);      // les lettres posées une à une
  doc.__mepFen = (out.sections || []).filter(function (x) { return x.fen; });      // fenêtres surgissantes : vivant.js les ouvre et les ferme
  doc.__mepCp = out.cp || "";       // d'où charger les composants libres (vivant.js) ; dans l'appli, c'est elle qui le dit (composants.js)
  doc.__mepTenus = out.tenus || null; doc.__mepQuand = out.quand || null; doc.__mepPlusO = out.plus || null;      // ce qui ne se montre qu'à certains moments (plus-espace.js)
  if (typeof mepPlus === "function") mepPlus(doc);    // vitesse et boutons d'une vidéo, seconde image, loupe, liens qui font quelque chose (plus-vivant.js, présent seulement si la page en a)
  if (typeof mepSousTitres === "function") mepSousTitres(doc);      // les sous-titres d'une vidéo (plus-soustitres.js : de même)
  if (typeof mepObjets === "function") mepObjets(doc);      // une bulle, « Lire la suite », un texte à la largeur de son cadre (plus-objets.js : de même)
  if (typeof mepVit === "function") mepVit(doc);      // diaporamas, onglets, menus, animations… (vivant.js, présent seulement si la page en a)
  if (!doc.__mepSuivi) {   // les ajouts suivent leur section quand la page change de taille
    doc.__mepSuivi = 1;
    var suit = function () { mepCale(doc); };
    win.addEventListener("resize", suit);
    win.addEventListener("load", suit);
    if (win.ResizeObserver) new win.ResizeObserver(suit).observe(doc.body);
  }
}
/* Un dessin du site (un <svg> du gabarit) redessiné ou remplacé, voir editeur/dessins.js. x : { h : tout ce qu'il y a dans le <svg>, vb : son cadre }, ou
   { p : [[le chemin d'une pièce, celle qui prend sa place]…], a : [les pièces en plus] } ; rien : le dessin du gabarit. Les pièces remplacées sont gardées de
   côté et les autres ne sont pas refaites : les scripts de la page qui les font bouger les ont toujours en main. */
function mepDessin(e, x) {
  var d = e.__mepDes, sig = x ? JSON.stringify(x) : "", vb;
  if (!d) { if (!x) return; d = e.__mepDes = { sig: "", vb: e.getAttribute("viewBox"), mis: [] }; }
  if (d.sig === sig) return;
  d.sig = sig;
  d.mis.reverse().forEach(function (m) {
    if (m.tout) { e.textContent = ""; m.tout.forEach(function (n) { e.appendChild(n); }); }
    else if (m.vrai) m.mis.parentNode.replaceChild(m.vrai, m.mis); else m.mis.remove();
  });
  d.mis = []; vb = x && x.vb || d.vb;
  if (vb == null) e.removeAttribute("viewBox"); else if (e.getAttribute("viewBox") !== vb) e.setAttribute("viewBox", vb);
  if (!x) return;
  if (x.h != null) { d.mis.push({ tout: [].slice.call(e.childNodes) }); e.innerHTML = x.h; return; }
  var lit = function (h) { var t = e.cloneNode(false); t.innerHTML = h; return t.firstElementChild; };
  (x.p || []).map(function (p) { var v = null; try { v = e.querySelector(":scope" + p[0]); } catch (err) {} return { vrai: v, mis: v && lit(p[1]) }; })
    .forEach(function (m) { if (m.mis) { m.vrai.parentNode.replaceChild(m.mis, m.vrai); d.mis.push(m); } });
  (x.a || []).forEach(function (h) { var n = lit(h); if (n) { e.appendChild(n); d.mis.push({ mis: n }); } });
}
function mepCase(m, id) {               // la case qu'un module garde à une de ses zones ; son entrée n'est plus là : une case cachée, plutôt que la zone n'importe où dans la page
  var r = null;
  [].forEach.call(m.querySelectorAll(".mepw-z"), function (c) { if (c.getAttribute("data-z") === id && c.closest("mep-a") === m) r = c; });
  if (!r) { r = m.ownerDocument.createElement("div"); r.className = "mepw-z"; r.setAttribute("data-z", id); r.style.display = "none"; m.appendChild(r); }
  return r;
}
function mepBoite(n, html) {           // une boîte : seulement ce qui est à elle (son lien), devant ses objets dans l'ordre de la page ; eux ne bougent pas, ni son image tenue à l'écran (mepFixes), ni son décor (anime-decor.js) ni sa lumière (anime-souris.js)
  [].slice.call(n.childNodes).forEach(function (x) { if (x.tagName !== "MEP-A" && x.tagName !== "MEP-B" && x.tagName !== "MEP-D" && x.tagName !== "MEP-LUM") x.remove(); });
  if (html) n.insertAdjacentHTML("afterbegin", html);
}
/* Les images de fond qui restent en place quand la page défile (voir fondFixe, moteur.js) : un calque <mep-b> derrière le contenu de l'objet, qui fait
   fenêtre sur une image tenue à l'écran. liste : [{ s, n : une valeur par couche, 1 : tenue à l'écran, 0 : dans l'objet }].
   Dans un objet déplacé, tourné ou filtré, « position:fixed » se compte sur lui et non sur l'écran : l'image y est remise en place à chaque défilement. */
function mepFixes(doc, liste) {
  var win = doc.defaultView, F = doc.__mepB || (doc.__mepB = { l: [] }), garde = [];
  (liste || []).forEach(function (x) {
    var e = null; try { e = doc.querySelector(x.s); } catch (err) {}
    if (!e || !/^(MEP-S|MEP-A|SECTION|HEADER|FOOTER|MAIN|BODY)$/.test(e.tagName) || (e.closest("mep-f") && (!x.d || x.n[0]))) return;
    var b = [].filter.call(e.children, function (c) { return c.tagName === "MEP-B"; })[0], n = (x.d ? "d" : "") + x.n.join("");
    if (!b) { b = doc.createElement("mep-b"); b.setAttribute("aria-hidden", "true"); }
    if (e.tagName === "MEP-S") { if (b !== e.firstElementChild) e.insertBefore(b, e.firstElementChild); }      // sous les objets de la section, qui sont au même plan ou plus haut
    else if (b !== e.lastElementChild) e.appendChild(b);      // ailleurs, le dernier : le rang des autres ne change pas
    if (b.__n !== n) { b.__n = n; b.innerHTML = x.n.map(function (f) { return f ? '<i class="f"></i>' : "<i></i>"; }).join(""); if (x.d) b.firstChild.classList.add("dia"); }
    if (x.d && typeof mepDiapo === "function") mepDiapo(doc, b, x);      // plusieurs images qui se suivent (plus-diapo-vit.js, présent seulement si la page en a)
    if (!e.hasAttribute("data-mepb")) e.setAttribute("data-mepb", "");
    if (e !== doc.body && win.getComputedStyle(e).position === "static") { e.style.position = "relative"; b.__rel = 1; }
    garde.push(b);
  });
  F.l.forEach(function (b) {
    if (garde.indexOf(b) >= 0) return;
    var e = b.parentNode; if (!e) return;
    if (b.__rel) e.style.position = "";
    e.removeAttribute("data-mepb"); b.remove();
  });
  F.l = garde;
  var regarde = function () {             // ce qui l'entoure retient-il l'image ? et les coins arrondis de l'objet
    F.l.forEach(function (b) {
      var p, c, tenu = false;
      for (p = b.parentElement; p && p !== doc.documentElement && !tenu; p = p.parentElement) {
        c = win.getComputedStyle(p);
        tenu = [c.transform, c.translate, c.rotate, c.scale, c.filter, c.perspective, c.backdropFilter || c.webkitBackdropFilter].some(function (v) { return v && v !== "none"; }) || /transform|translate|rotate|scale|filter|perspective/.test(c.willChange) || /paint|layout|strict|content/.test(c.contain);
      }
      c = win.getComputedStyle(b.parentElement); b.style.clipPath = parseFloat(c.borderTopLeftRadius) || parseFloat(c.borderTopRightRadius) || parseFloat(c.borderBottomLeftRadius) || parseFloat(c.borderBottomRightRadius) ? "inset(0 round " + c.borderRadius + ")" : "";
      b.classList.toggle("suit", tenu);
      if (!tenu) [].forEach.call(b.children, function (i) { i.style.transform = i.style.width = i.style.height = ""; });
    });
    suit();
  };
  var suit = function () {
    F.l.forEach(function (b) {
      if (!b.classList.contains("suit") || !b.offsetWidth) return;
      var r = b.getBoundingClientRect(), kx = r.width / b.offsetWidth || 1, ky = r.height / b.offsetHeight || 1, z = parseFloat(win.getComputedStyle(b).zoom) || 1;
      [].forEach.call(b.children, function (i) {
        if (!i.classList.contains("f")) return;
        i.style.width = doc.documentElement.clientWidth / kx + "px"; i.style.height = win.innerHeight / ky + "px";
        i.style.transform = "translate(" + -r.left / kx + "px," + -r.top / ky + "px)";
      });
    });
  };
  F.regarde = regarde; F.suit = suit;
  if (F.l.length && !F.ecoute) {
    F.ecoute = 1;
    win.addEventListener("scroll", function () { F.suit(); }, { passive: true, capture: true });      // tout de suite : le navigateur n'annonce qu'un défilement par image, et attendre la suivante laisserait l'image en retard
    ["resize", "load"].forEach(function (n) { win.addEventListener(n, function () { F.regarde(); }); });
    if (win.ResizeObserver) new win.ResizeObserver(function () { F.regarde(); }).observe(doc.body);
  }
  if (F.l.length) regarde();
}
/* Garnit un ajout de son nouveau contenu. Refaites à chaque cran d'un curseur, les images d'une mosaïque attendraient leur tour d'être chargées,
   et elle se fermerait pour se rouvrir ; un cadre (YouTube, une carte) repartirait de zéro. Donc, quand seule l'allure change (« style »), elle
   change sur place ; sinon le contenu est refait, et les images et vidéos qui y étaient déjà passent telles quelles de l'ancien au nouveau.
   « sizes » n'est pas récrit sur une image déjà chargée : Safari la viderait un instant, pour la choisir de nouveau.
   Ce que tiennent ses zones n'est jamais refait : le module change autour (mepMorphe), ou elles passent telles quelles dans leurs nouvelles cases.
   avant : le contenu écrit la dernière fois. */
function mepGarnit(n, html, avant) {
  var mien = function (x) { return x.closest("mep-a") === n; }, zones = [].filter.call(n.querySelectorAll(".mepw-z"), mien), vieux = [].filter.call(n.querySelectorAll("img,video"), mien);
  if (!vieux.length && !zones.length && !n.querySelector("iframe")) { n.innerHTML = html; return; }
  var ailleurs = n.ownerDocument.implementation.createHTMLDocument(""), lit = function (h) { var d = ailleurs.createElement("div"); d.innerHTML = h; return d; };      // un document à part, où rien ne se charge
  var d = lit(html), la = function (x) { return x.tagName === "IMG" && x.complete && x.naturalWidth > 0; };
  if (avant && mepAllure(n, lit(avant), d, la)) return;
  if (avant && zones.length && mepMorphe(n, lit(avant), d, la)) return;
  var tenues = zones.map(function (c) { return [c.getAttribute("data-z"), [].slice.call(c.childNodes)]; });
  var pris = [];
  [].forEach.call(d.querySelectorAll("img,video"), function (m) {
    var i = vieux.findIndex(function (x) { return x && x.tagName === m.tagName && x.getAttribute("src") === m.getAttribute("src") && (x.getAttribute("srcset") || "") === (m.getAttribute("srcset") || "") && x.className === m.className && x.innerHTML === m.innerHTML; });
    if (i < 0) return;
    var x = vieux[i], place = ailleurs.createElement("i"); vieux[i] = null;
    [].slice.call(x.attributes).forEach(function (a) { if (!m.hasAttribute(a.name)) x.removeAttribute(a.name); });
    [].slice.call(m.attributes).forEach(function (a) { if (x.getAttribute(a.name) !== a.value && !(a.name === "sizes" && la(x))) x.setAttribute(a.name, a.value); });
    m.parentNode.replaceChild(place, m); pris.push([place, x]);
  });
  n.textContent = "";
  while (d.firstChild) n.appendChild(d.firstChild);
  pris.forEach(function (p) { p[0].parentNode.replaceChild(p[1], p[0]); });
  var cases = {}; [].forEach.call(n.querySelectorAll(".mepw-z"), function (c) { cases[c.getAttribute("data-z")] = c; });
  tenues.forEach(function (t) { var c = cases[t[0]]; if (c) t[1].forEach(function (x) { c.appendChild(x); }); });
}
/* Un module qui a des zones change sur place quand il garde la même forme (les mêmes balises, le même nombre d'entrées) : un formulaire à moitié rempli,
   une vidéo en route dans un de ses onglets ne repartent pas de zéro parce qu'une couleur ou un titre a changé. v : l'ancien contenu, r : le nouveau ;
   ils sont suivis ensemble, balise par balise. Rend faux, sans avoir rien touché, quand ils ne se ressemblent plus. Le script du module reprend
   ensuite son état (__mwSuit, vivant.js). */
function mepMorphe(n, v, r, la) {
  var faire = [], ecrit = function (x) { return [].some.call(x.childNodes, function (t) { return t.nodeType === 3 && t.data.trim(); }); };
  if (!/^(onglets|accordeon|blocs|tableau)$/.test(n.getAttribute("data-type"))) return false;      // ailleurs (une galerie, un bandeau qui défile), le script ajoute ses propres balises
  var suit = function (e, a, b) {
    var i, A = a.children, B = b.children;
    if (!e || a.tagName !== b.tagName || (a !== v && e.tagName !== a.tagName) || a.getAttribute("data-z") !== b.getAttribute("data-z")) return false;
    if (a !== v) faire.push(function () { mepAttrs(e, a, b, la); });
    if (a.innerHTML === b.innerHTML) return true;
    if (A.length !== B.length || !A.length || ecrit(a) || ecrit(b) || b.hasAttribute("data-e")) {      // un texte, un signe : récrit d'un bloc
      if (a.querySelector(".mepw-z") || b.querySelector(".mepw-z")) return false;
      faire.push(function () { e.innerHTML = b.innerHTML; });
      return true;
    }
    for (i = 0; i < A.length; i++) if (!suit(e.children[i], A[i], B[i])) return false;
    return true;
  };
  if (!suit(n, v, r)) return false;
  faire.forEach(function (f) { f(); });
  [].forEach.call(n.children, function (x) { if (x.__mwSuit) x.__mwSuit(); });
  return true;
}
function mepAttrs(e, a, b, la) {      // les attributs qui ont changé d'une écriture à l'autre ; les classes une à une : celles que le script de la page a posées restent
  var mots = function (x) { return (x.getAttribute("class") || "").split(/\s+/).filter(Boolean); }, A = mots(a), B = mots(b);
  [].slice.call(a.attributes).forEach(function (t) { if (t.name !== "class" && !b.hasAttribute(t.name)) e.removeAttribute(t.name); });
  [].slice.call(b.attributes).forEach(function (t) { if (t.name !== "class" && a.getAttribute(t.name) !== t.value && !(t.name === "sizes" && la(e))) e.setAttribute(t.name, t.value); });
  A.forEach(function (c) { if (B.indexOf(c) < 0) e.classList.remove(c); });
  B.forEach(function (c) { if (A.indexOf(c) < 0) e.classList.add(c); });
}
function mepAllure(n, v, r, la) {     // v : l'ancien contenu, r : le nouveau. S'ils ne diffèrent que par l'allure, la pose sur place et rend vrai
  var nu = function (d) { var c = d.cloneNode(true); [].forEach.call(c.querySelectorAll("[style],[sizes]"), function (e) { e.removeAttribute("style"); e.removeAttribute("sizes"); }); return c.innerHTML; };
  if (nu(v) !== nu(r)) return false;
  var a = v.querySelectorAll("*"), b = r.querySelectorAll("*"), change = [], k, e, p, c;
  for (k = 0; k < a.length; k++) {
    if (a[k].getAttribute("style") === b[k].getAttribute("style") && a[k].getAttribute("sizes") === b[k].getAttribute("sizes")) continue;
    for (c = [], p = a[k]; p !== v; p = p.parentNode) c.unshift([].indexOf.call(p.parentNode.children, p));      // le même élément dans la page : on y va par sa place (le script d'une galerie n'ajoute que ses points, à la fin)
    for (e = n; e && c.length; ) e = e.children[c.shift()];
    if (!e || e.tagName !== a[k].tagName) return false;
    change.push([e, b[k]]);
  }
  change.forEach(function (x) {
    ["style", "sizes"].forEach(function (t) {
      var w = x[1].getAttribute(t);
      if (t === "sizes" && la(x[0])) return;
      if (w == null) x[0].removeAttribute(t); else if (x[0].getAttribute(t) !== w) x[0].setAttribute(t, w);
    });
  });
  [].forEach.call(n.children, function (x) { if (x.__mwCale) x.__mwCale(); });      // un diaporama, une bande : l'image montrée reste en place dans son cadre (vivant.js)
  return true;
}
/* Les sections ajoutées dans l'éditeur : des balises <mep-s data-id>, posées dans la page parmi les sections du gabarit
   (ou seules, sur une page vierge). sections : [{ id, dans (le repère de leur parent), place ("haut" ou "bas" pour un en-tête, un pied de
   page : ceux de toutes les pages, ou celui d'une seule), fen (une fenêtre surgissante : voir mepFenetre) }]. Une page fabriquée peut les
   contenir déjà (mep.py) : on garde alors celles qui y sont. */
function mepCherche(doc, s) { try { return s ? doc.querySelector(s) : null; } catch (err) { return null; } }
/* Le parent d'une section. Un en-tête ou un pied de page commun à toutes les pages porte le repère du contenu de la page où on l'a posé
   (« main.home »), qui s'appelle autrement sur une autre : il va alors dans le contenu de celle-ci. */
function mepParent(doc, x) { return mepCherche(doc, x.dans) || (x.place ? doc.querySelector("main") : null); }
function mepSections(doc, sections) {
  var garde = {}, gardeF = {};
  (sections || []).forEach(function (x) {
    var p = null, n = null;
    if (x.fen) { p = mepFenetre(doc, x); gardeF[x.id] = 1; } else p = mepParent(doc, x);
    doc.querySelectorAll("mep-s").forEach(function (m) { if (m.getAttribute("data-id") === x.id) n = m; });
    if (!p) { if (n) n.remove(); return; }
    if (!n || n.parentNode !== p) {
      if (n) n.remove();
      n = doc.createElement("mep-s"); n.setAttribute("data-id", x.id); p.appendChild(n);
    }
    if (x.fen) mepCroix(doc, n, x.fen);
    garde[x.id] = 1;
  });
  doc.querySelectorAll("mep-s").forEach(function (m) { if (!garde[m.getAttribute("data-id")]) m.remove(); });
  doc.querySelectorAll("mep-f").forEach(function (m) { if (!gardeF[m.getAttribute("data-id")]) m.remove(); });
}
/* Une fenêtre surgissante : sa boîte est une section ajoutée comme les autres (<mep-s>, avec ses objets), posée dans un voile
   <mep-f data-id> qui couvre l'écran et reste caché tant que la fenêtre n'est pas ouverte. C'est vivant.js qui l'ouvre et la ferme
   (un lien vers #mep-fen-<id>, l'arrivée sur la page, le défilement…) ; x.fen porte ce qu'il doit en savoir. */
function mepFenetre(doc, x) {
  var f = null, fen = x.fen || {};
  doc.querySelectorAll("mep-f").forEach(function (m) { if (m.getAttribute("data-id") === x.id) f = m; });
  if (!f) { f = doc.createElement("mep-f"); f.setAttribute("data-id", x.id); doc.body.appendChild(f); }
  var attr = function (k, v) { if (v == null) { if (f.hasAttribute(k)) f.removeAttribute(k); } else if (f.getAttribute(k) !== v) f.setAttribute(k, v); };
  attr("role", "dialog"); attr("aria-modal", fen.l ? null : "true"); attr("aria-label", fen.n || "Fenêtre");
  attr("data-libre", fen.l ? "" : null);      // sans voile : la page reste utilisable autour de la fenêtre
  return f;
}
function mepCroix(doc, boite, fen) {   // la croix qui ferme la fenêtre, dans le coin de sa boîte
  var b = null;
  [].forEach.call(boite.children, function (c) { if (c.className === "mepf-x") b = c; });
  if (fen.x === 0) { if (b) b.remove(); return; }
  if (!b) { b = doc.createElement("button"); b.type = "button"; b.className = "mepf-x"; b.setAttribute("aria-label", "Fermer"); b.textContent = "\u00d7"; boite.appendChild(b); }
}
/* Les copies d'éléments du site faites dans l'éditeur (une date de l'agenda, une photo de galerie, une carte, une zone, une section) : mep.py les a
   écrites dans le fichier, chacune à côté de ce qu'elle suit (data-mep-c="<id>"), et les scripts du gabarit les trouvent comme le reste.
   copies : [{ id }]. L'éditeur, qui travaille sur une page déjà ouverte, les pose lui-même (__mepPose : poseCopies, dans copies.js). Note le
   voisin de chacune : ce qui la précède (la toute première : l'élément du gabarit qui la suit). Rend les zones qui en contiennent. */
function mepCopieDe(doc, id) { var r = null; doc.querySelectorAll("[data-mep-c]").forEach(function (n) { if (n.getAttribute("data-mep-c") === id) r = n; }); return r; }
function mepVoisin(n) {
  var l = mepEnfants(n.parentNode), i = l.indexOf(n), k = i + 1;
  if (i > 0) { n.__mepDe = l[i - 1]; n.__mepAv = false; return; }
  while (l[k] && l[k].hasAttribute("data-mep-c")) k++;
  n.__mepDe = l[k] || null; n.__mepAv = !!l[k];
}
function mepCopies(doc, copies) {
  if (doc.__mepPose) return doc.__mepPose(copies || []);
  var zones = [];
  (copies || []).forEach(function (x) {
    var n = mepCopieDe(doc, x.id), z = n && n.parentNode; if (!n) return;
    if (n.__mepDe === undefined) mepVoisin(n);
    if (z.hasAttribute("data-mep-z") && z.__mepDe === undefined) z.__mepDe = z.previousElementSibling;      // une zone que le gabarit n'écrit plus, refaite par mep.py
    if (zones.indexOf(z) < 0) zones.push(z);
  });
  return zones;
}
/* Change l'ordre d'éléments voisins (les sections d'une page, par exemple). ordre : { repère du parent : [dans l'ordre voulu, le rang
   d'origine de chaque élément du gabarit, "s:<id>" pour une section ajoutée, "c:<id>" pour une copie] }. Une copie qui n'y est pas suit son
   voisin (voir mepCopies).
   Un parent qui n'y est plus retrouve son ordre d'origine ; si le gabarit a changé (pas le même nombre d'enfants), ses éléments gardent
   leur ordre et les sections ajoutées vont à la fin. Un en-tête, un pied de page (place) vont tout en haut ou tout en bas. */
function mepEnfants(p) { return [].filter.call(p.children, function (c) { return c.tagName !== "MEP-A" && c.tagName !== "MEP-C" && c.tagName !== "MEP-F" && c.tagName !== "MEP-B" && c.tagName !== "MEP-D" && c.tagName !== "MEP-LUM" && c.tagName !== "MEP-PH" && c.tagName !== "MEP-FIL" && c.tagName !== "MEP-SUITE"; }); }
function mepOrigine(p) {               // les enfants venus du gabarit, dans leur ordre d'origine (noté à la première rencontre)
  var enf = mepEnfants(p).filter(function (c) { return c.tagName !== "MEP-S" && !c.hasAttribute("data-mep-c") && !c.hasAttribute("data-mep-z"); });
  enf.forEach(function (c, i) { if (c.__mepRang === undefined) c.__mepRang = i; });
  return enf.sort(function (x, y) { return x.__mepRang - y.__mepRang; });
}
function mepPlace(p, voulu) {          // met les enfants de p dans l'ordre voulu, en ne déplaçant que ceux qui ne sont pas à leur place
  var enf = mepEnfants(p), i = 0;
  voulu.forEach(function (c) {
    if (enf[i] === c) { i++; return; }
    p.insertBefore(c, enf[i] || null);
    enf.splice(enf.indexOf(c), 1); enf.splice(i, 0, c); i++;
  });
}
function mepOrdonne(doc, ordre, sections, copies) {
  var zones = mepCopies(doc, copies);  // les copies d'abord : elles comptent dans les rangs que disent tous les autres repères
  mepSections(doc, sections);
  var vus = doc.__mepOrdre || (doc.__mepOrdre = []), faits = [], parents = {};
  var fil = (sections || []).filter(function (x) { return !x.fen; }), M = doc.querySelector("main");      // une fenêtre surgissante n'est pas dans le fil de la page
  var nomM = Object.keys(ordre || {}).concat(fil.map(function (x) { return x.dans; })).filter(function (s) { return M && mepCherche(doc, s) === M; })[0] || "main";      // le contenu de la page sous un seul nom : rangé deux fois, le second rangement déferait le premier
  fil.forEach(function (x) { var s = M && mepParent(doc, x) === M ? nomM : x.dans; (parents[s] = parents[s] || []).push(x); });
  Object.keys(ordre || {}).forEach(function (s) { parents[s] = parents[s] || []; });
  var range = function (p, liste, secs) {
    var origine = mepOrigine(p), noeud = {}, place = {}, vu = {};
    mepEnfants(p).forEach(function (c) { if (c.tagName === "MEP-S") noeud["s:" + c.getAttribute("data-id")] = c; else if (c.hasAttribute("data-mep-c")) noeud["c:" + c.getAttribute("data-mep-c")] = c; });
    (secs || []).forEach(function (x) { if (x.place) place["s:" + x.id] = x.place; });
    var nums = (liste || []).filter(function (x) { return typeof x === "number"; });
    var bon = !!liste && nums.length === origine.length && nums.every(function (i) { if (!origine[i] || vu[i]) return false; vu[i] = 1; return true; });
    var milieu = [];
    if (bon) liste.forEach(function (x) {
      var c = typeof x === "number" ? origine[x] : place[x] ? null : noeud[x];
      if (c && milieu.indexOf(c) < 0) milieu.push(c);
    }); else milieu = origine.slice();
    var suit = function (n) {          // à côté de son voisin (rien : à la fin)
      var k = n.__mepDe ? milieu.indexOf(n.__mepDe) : -1;
      if (milieu.indexOf(n) < 0) milieu.splice(k < 0 ? milieu.length : n.__mepAv ? k : k + 1, 0, n);
    };
    mepEnfants(p).forEach(function (c) { if (c.hasAttribute("data-mep-c")) suit(c); });
    mepEnfants(p).forEach(function (c) { if (c.hasAttribute("data-mep-z")) suit(c); });
    var haut = [], bas = [], reste = [];
    (secs || []).forEach(function (x) {
      var n = noeud["s:" + x.id]; if (!n) return;
      if (x.place === "haut") haut.push(n); else if (x.place === "bas") bas.push(n); else if (milieu.indexOf(n) < 0) reste.push(n);
    });
    mepPlace(p, haut.concat(milieu, reste, bas));
    p.__mepListe = !!liste || !!(secs && secs.length);
  };
  zones.forEach(function (p) { if (!p.__mepListe) range(p, null, null); if (vus.indexOf(p) < 0) vus.push(p); });      // chaque copie à sa place avant de lire les repères, qui comptent avec elles (une zone qui a son ordre à elle est rangée juste après)
  Object.keys(parents).sort(function (x, y) { return x.split(">").length - y.split(">").length; }).forEach(function (s) {
    var p = mepCherche(doc, s);
    if (!p) return;
    range(p, (ordre || {})[s], parents[s]); faits.push(p); if (vus.indexOf(p) < 0) vus.push(p);
  });
  vus.forEach(function (p) { if (faits.indexOf(p) < 0 && p.isConnected) range(p, null, null); });
  doc.documentElement.classList.remove("mep-ordre");
}
/* Les menus du gabarit suivent le plan du site (fenêtre « Pages » de l'éditeur). menu : { plan: [{ f (une page) ou href (un lien libre), l (le nom
   à écrire ; rien : le lien garde le texte du gabarit), n (nouvel onglet), sous: [pareil] }], sans: [les pages dont le lien quitte les menus] } ;
   ici : la page affichée. Chaque menu (<nav> hors du contenu de la page) est rangé d'après ce qu'il était : ses liens changent de place (les mêmes
   balises, avec leurs décors et ce que les scripts de la page y ont branché), ceux des pages cachées ou retirées sortent, une page créée y entre
   comme copie d'un lien voisin (data-mep-p). Un menu à sous-menus suit le plan sur ses deux niveaux ; un menu d'un seul niveau montre les pages du
   premier niveau et garde à plat les liens de sous-pages qu'il avait déjà. Sans menu (rien), tout revient comme le gabarit l'a fait.
   On peut la relancer autant de fois qu'on veut : elle ne refait que ce qui a changé. */
function mepIci(doc) { var p = doc.location.pathname.split("/").pop() || "index.html"; return /\./.test(p) ? p : p + ".html"; }
function mepFichier(h) {               // la page du site que vise un lien (« x.html »), ou rien pour un lien vers ailleurs
  if (!h || /^#|^[a-z][a-z0-9+.-]*:|^\/\//i.test(h)) return null;
  h = h.split("#")[0].split("?")[0].replace(/^(\.\/)+/, "");
  if (h === "") return "index.html";
  return /^[^\/]+\.html$/.test(h) ? h : null;
}
function mepMenuNumero(a) {            // le numéro posé devant un lien de menu (« 1. »), s'il en a un
  var r = null;
  [].some.call(a.querySelectorAll("*"), function (x) { if (!x.firstElementChild && /^\d+\s*[.)]?$/.test(x.textContent.trim())) { r = x; return true; } return false; });
  return r;
}
function mepMenuTexte(a) {             // le texte d'un lien de menu, sans ses décors (numéro, lettres doublées pour une animation)
  var c = a.cloneNode(true), n;
  [].forEach.call(c.querySelectorAll('[aria-hidden="true"]'), function (x) { x.remove(); });
  while ((n = mepMenuNumero(c))) n.remove();
  return c.textContent.replace(/\s+/g, " ").trim();
}
function mepMenuPur(a) {               // un lien de menu tel que le gabarit l'a écrit : son contenu, et ceux de ses attributs qu'un nom a changés
  return { html: a.__mepNom0 !== undefined ? a.__mepNom0 : a.__mepOrig !== undefined ? a.__mepOrig : a.innerHTML, attrs: a.__mepNomA || {} };
}
function mepMenuNom(doc, a, nom, sauf) {      // écrit le nom d'une page dans son lien de menu, en gardant les décors du gabarit ; rien : le texte du gabarit
  if (a.__mepOrig !== undefined || (sauf && (a === sauf || a.contains(sauf)))) return false;      // son texte a été récrit à la main dans l'éditeur : c'est lui qui se lit
  if (a.__mepNom0 === undefined) { a.__mepNom0 = a.innerHTML; a.__mepNomA = {}; }
  if ((a.__mepNom == null ? null : a.__mepNom) === nom) return true;
  var k, vieux, textes = [], t, fait = false, w;
  a.innerHTML = a.__mepNom0;
  for (k in a.__mepNomA) a.setAttribute(k, a.__mepNomA[k]);
  a.__mepNomA = {}; a.__mepNom = nom;
  if (nom == null) return true;
  vieux = mepMenuTexte(a);
  w = doc.createTreeWalker(a, 4, null);      // 4 : les textes
  while ((t = w.nextNode())) textes.push(t);
  textes.forEach(function (x) {
    if (!x.data.trim()) return;
    var p = x.parentNode, q;
    for (q = p; q && q !== a.parentNode; q = q.parentNode) if (q.getAttribute && q.getAttribute("aria-hidden") === "true") return;
    if (p !== a && !p.firstElementChild && /^\d+\s*[.)]?$/.test(p.textContent.trim())) return;      // un numéro posé devant
    if (fait) { x.data = ""; return; }
    x.data = x.data.replace(/\S[\s\S]*\S|\S/, function () { return nom; }); fait = true;
  });
  [].forEach.call(a.querySelectorAll('[aria-hidden="true"]'), function (b) {      // des lettres animées une à une, cachées aux lecteurs d'écran : autant de lettres que le nouveau nom
    var ls = b.children, m, suite = [];
    if (ls.length < 2 || ![].every.call(ls, function (l) { return !l.firstElementChild && l.textContent.length <= 1; })) return;
    if (b.textContent.replace(/\s/g, "") !== vieux.replace(/\s/g, "")) return;
    m = ls[0];
    Array.from(nom).forEach(function (c, i) {
      var l = m.cloneNode(false); l.textContent = c === " " ? "\u00a0" : c;
      if (l.style && l.style.getPropertyValue("--i") !== "") l.style.setProperty("--i", i);
      suite.push(l);
    });
    b.textContent = ""; suite.forEach(function (l) { b.appendChild(l); });
  });
  ["data-t", "aria-label", "title"].forEach(function (c) { if (a.getAttribute(c) === vieux) { a.__mepNomA[c] = vieux; a.setAttribute(c, nom); } });
  return true;
}
function mepMenuLit(doc, nav) {        // ce qu'est un menu du gabarit, noté à la première rencontre
  var a0 = nav.querySelector("a[href]"), C = nav.querySelector("ul,ol"), N = { C: null, items: [], parF: {}, copies: {}, cp: [], sep: null, num: false, rang: false, modele: null, modeleSous: null, modeleS: null };
  if (!a0) return N;
  if (!C || !C.contains(a0)) C = a0.parentNode;
  var lien = function (n) { return n.tagName === "A" ? (n.hasAttribute("href") ? n : null) : n.querySelector("a[href]"); };
  N.C = C;
  [].forEach.call(C.children, function (n) {
    var a = lien(n), S = n.tagName === "A" ? null : n.querySelector("ul,ol");
    if (!a || (S && S.contains(a))) return;
    var it = { n: n, a: a, f: mepFichier(a.getAttribute("href")), S: S, sous: [] };
    if (S) [].forEach.call(S.children, function (x) { var b = lien(x); if (b) it.sous.push({ n: x, a: b, f: mepFichier(b.getAttribute("href")), S: null, sous: [] }); });
    N.items.push(it);
  });
  if (!N.items.length) return N;
  N.items.forEach(function (it) { if (it.f && !N.parF[it.f]) N.parF[it.f] = it; });
  N.items.forEach(function (it) { it.sous.forEach(function (x) { if (x.f && !N.parF[x.f]) N.parF[x.f] = x; }); });
  var avec = N.items.filter(function (i) { return i.S; }), seuls = N.items.filter(function (i) { return !i.S; });
  if (avec.length) {      // ce qui distingue, dans ce menu, un lien qui a un sous-menu : ses classes (« has-sub »…)
    [].forEach.call(avec[0].n.classList, function (c) {
      if (avec.every(function (i) { return i.n.classList.contains(c); }) && !seuls.some(function (i) { return i.n.classList.contains(c); })) N.cp.push(c);
    });
    N.modeleS = avec[0].S;
    avec.forEach(function (i) { i.sous.forEach(function (x) { if (!N.modeleSous || (N.modeleSous.n.classList.length && !x.n.classList.length)) N.modeleSous = x; }); });
  }
  seuls.forEach(function (i) { if (i.f !== "index.html" || !N.modele) N.modele = i; });      // le lien qu'on copie pour une page créée : le dernier lien simple
  if (!N.modele) N.modele = N.items[N.items.length - 1];
  N.num = N.items.length > 1 && N.items.every(function (it, i) { var x = mepMenuNumero(it.a); return x && parseInt(x.textContent, 10) === i + 1; });
  N.rang = N.items.length > 1 && N.items.every(function (it, i) { return it.n.style && it.n.style.getPropertyValue("--i").trim() === String(i); });
  var t = N.items.length > 1 ? N.items[0].n.nextSibling : null;
  if (t && t.nodeType === 3 && t.data.trim() && t.nextSibling === N.items[1].n) N.sep = t.data;      // un signe entre les liens (« · »)
  C.__mepDebut = doc.createComment("menu"); C.insertBefore(C.__mepDebut, N.items[0].n);      // là où le menu commence
  return N;
}
function mepMenusDe(doc) {             // les menus du gabarit de la page (<nav> hors de son contenu), lus une fois
  var M = doc.__mepMenus, max = 0;
  if (M) return M;
  M = doc.__mepMenus = [].filter.call(doc.querySelectorAll("nav"), function (n) { return !n.closest("mep-a") && !n.closest("main"); }).map(function (n) { return mepMenuLit(doc, n); });
  M.forEach(function (N) { N.pages = Object.keys(N.parF).length; if (N.pages > max) max = N.pages; });
  M.principal = null;                  // le menu du site : celui qui mène au plus de pages (le premier, à égalité : même règle que menu_version, dans mep.py)
  M.forEach(function (N) { if (!M.principal && N.pages > 0 && N.pages === max) M.principal = N; });
  M.forEach(function (N) {             // un menu « suit » le plan s'il reprend au moins la moitié des liens de premier niveau du menu du site (menu du téléphone, rappel en pied de page) ; les autres (trois liens en bas de page) gardent leurs liens
    var P0 = M.principal, haut = P0 ? P0.items.filter(function (i) { return i.f; }) : [], n = haut.filter(function (i) { return N.parF[i.f]; }).length;
    N.suit = N === P0 || (n >= 2 && n * 2 >= haut.length);
  });
  return M;
}
function mepMenu(doc, menu, ici, sauf) {
  var H = doc.documentElement, sig;
  if (!menu && !doc.__mepMenuPose) { H.classList.remove("mep-menu"); return; }      // aucun plan n'a été posé sur cette page : ses menus sont ceux du gabarit, on n'y touche pas
  sig = JSON.stringify([menu || null, ici || ""]);
  if (doc.__mepMenuSig === sig) { H.classList.remove("mep-menu"); return; }
  doc.__mepMenuSig = sig; doc.__mepMenuPose = !!menu;
  mepMenusDe(doc);
  var range = function (C, liste) {    // met des liens dans l'ordre voulu, en ne déplaçant que ceux qui ne sont pas à leur place
    var d = C.__mepDebut, ref, suiv = function (x) { x = x.nextSibling; while (x && x.nodeType !== 1) x = x.nextSibling; return x; };
    if (!d || d.parentNode !== C) { d = C.__mepDebut = doc.createComment("menu"); C.insertBefore(d, C.firstChild); }
    ref = d;
    liste.forEach(function (o) { if (suiv(ref) !== o.n) C.insertBefore(o.n, ref.nextSibling); ref = o.n; });
  };
  doc.__mepMenus.forEach(function (N) {
    if (!N.items.length) return;
    var haut = [], tous = [], voulus, cache = {}, otees = {}, hier = !!N.modeleS;
    N.items.forEach(function (it) { tous.push(it); it.sous.forEach(function (x) { tous.push(x); }); });
    Object.keys(N.copies).forEach(function (k) { tous.push(N.copies[k]); });
    var noeud = function (x, niveau) {  // la balise d'une entrée du plan : celle du gabarit, ou la copie d'un lien voisin
      var o = x.f ? N.parF[x.f] : null, cle = x.f || "@" + (x.href || "") + "|" + (x.l || ""), m, n, a, pur, k;
      if (!o) {
        o = N.copies[cle];
        if (!o) {
          m = niveau && N.modeleSous ? N.modeleSous : N.modele; n = m.n.cloneNode(true); a = n.tagName === "A" ? n : n.querySelector("a[href]"); pur = mepMenuPur(m.a);
          [].forEach.call(n.querySelectorAll("ul,ol"), function (u) { u.remove(); });
          [n].concat([].slice.call(n.querySelectorAll("[id]"))).forEach(function (e) { e.removeAttribute("id"); });
          a.innerHTML = pur.html; for (k in pur.attrs) a.setAttribute(k, pur.attrs[k]);
          a.__mepNom0 = pur.html; a.__mepNomA = {};
          a.removeAttribute("aria-current"); n.setAttribute("data-mep-p", x.f || "lien");
          N.cp.forEach(function (c) { n.classList.remove(c); });
          o = N.copies[cle] = { n: n, a: a, f: x.f || null, S: null, sous: [], copie: 1 }; tous.push(o);
        }
        a = o.a; k = x.f || x.href || "#";
        if (a.getAttribute("href") !== k) a.setAttribute("href", k);
        if (x.n && !x.f) { a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener"); } else { a.removeAttribute("target"); a.removeAttribute("rel"); }
        if (!x.f && !x.href && !a.__mepTitre) { a.__mepTitre = 1; a.setAttribute("role", "button"); a.addEventListener("click", function (ev) { ev.preventDefault(); }); }      // un titre de sous-menu ne mène nulle part
        if (x.f && x.f === ici) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
      }
      o.x = x; o.veut = [];
      return o;
    };
    if (!menu) N.items.forEach(function (it) { it.x = null; it.veut = it.sous.slice(); it.sous.forEach(function (x) { x.x = null; x.veut = []; }); haut.push(it); });
    else if (!N.suit) {                // un menu à part (quelques liens en pied de page) garde ses liens et leur ordre : seules les pages retirées du site le quittent, et les noms suivent
      (menu.otees || []).forEach(function (f) { otees[f] = 1; });
      var parPlan = {}, reste = function (o) { return !(o.f && otees[o.f]); };
      (menu.plan || []).forEach(function (x) { if (x.f) parPlan[x.f] = x; (x.sous || []).forEach(function (y) { if (y.f) parPlan[y.f] = y; }); });
      N.items.filter(reste).forEach(function (it) {
        it.x = (it.f && parPlan[it.f]) || null; it.veut = it.sous.filter(reste);
        it.veut.forEach(function (s) { s.x = (s.f && parPlan[s.f]) || null; s.veut = []; });
        haut.push(it);
      });
    }
    else {
      (menu.sans || []).concat(menu.otees || []).forEach(function (f) { cache[f] = 1; });
      var P0 = doc.__mepMenus.principal, omis = function (x) { return !!(x.f && N !== P0 && !N.parF[x.f] && P0 && P0.parF[x.f]); };      // une page du menu du site que ce menu-ci n'avait pas (l'accueil, souvent) : il ne la gagne pas
      (menu.plan || []).forEach(function (x) {
        if (x.f && cache[x.f]) return;
        var titre = !x.f && !x.href, o = omis(x) || (titre && !hier) ? null : noeud(x, 0);      // un titre de sous-menu n'a pas sa place dans un menu d'un seul niveau
        if (o) haut.push(o);
        (x.sous || []).forEach(function (y) {
          if ((y.f && cache[y.f]) || omis(y)) return;
          if (hier && o) o.veut.push(noeud(y, 1));
          else if (titre || (y.f && N.parF[y.f])) haut.push(noeud(y, 0));      // un menu d'un seul niveau garde à plat les liens de sous-pages qu'il avait, et ceux qu'un titre range (sans lui, rien n'y mènerait)
        });
      });
    }
    voulus = haut.slice(); haut.forEach(function (o) { o.veut.forEach(function (x) { voulus.push(x); }); });
    tous.forEach(function (o) { if (voulus.indexOf(o) < 0 && o.n.parentNode) o.n.parentNode.removeChild(o.n); });
    range(N.C, haut);
    voulus.forEach(function (o) {      // les sous-menus : celui du gabarit, ou un pareil pour un lien qui n'en avait pas
      var S = o.S || o.S1, parent = haut.indexOf(o) >= 0 && o.veut.length;
      if (parent) {
        if (!S) { S = o.S1 = N.modeleS.cloneNode(false); S.removeAttribute("id"); }
        if (S.parentNode !== o.n) o.n.appendChild(S);
        range(S, o.veut);
      } else if (S && S.parentNode) S.parentNode.removeChild(S);
      N.cp.forEach(function (c) { if (o.n.classList.contains(c) !== !!parent) o.n.classList.toggle(c, !!parent); });
    });
    if (N.sep) {                       // un signe entre les liens : un entre deux liens voisins, ni plus ni moins
      var txt = [].filter.call(N.C.childNodes, function (t) { return t.nodeType === 3 && t.data.trim() === N.sep.trim(); });
      var bon = txt.length === Math.max(0, haut.length - 1) && haut.every(function (o, i) { var t = o.n.previousSibling; return !i || (t && t.nodeType === 3 && t.data === N.sep && t.previousSibling === haut[i - 1].n); });
      if (!bon) { txt.forEach(function (t) { N.C.removeChild(t); }); haut.forEach(function (o, i) { if (i) N.C.insertBefore(doc.createTextNode(N.sep), o.n); }); }
    }
    voulus.forEach(function (o) {
      var x = o.x, k = haut.indexOf(o), num;
      if (!mepMenuNom(doc, o.a, x && x.l ? x.l : o.copie ? (x && x.f) || "" : null, sauf)) doc.__mepMenuSig = null;      // un texte récrit à la main : on y reviendra
      if (k < 0) return;
      if (N.num && (num = mepMenuNumero(o.a)) && parseInt(num.textContent, 10) !== k + 1) num.textContent = num.textContent.replace(/\d+/, k + 1);
      if (N.rang && o.n.style.getPropertyValue("--i").trim() !== String(k)) o.n.style.setProperty("--i", k);
    });
  });
  H.classList.remove("mep-menu");
}
/* Les éléments du site déplacés sur ordinateur, sur une tablette (out.tab : leur milieu et leur largeur sur ordinateur, en % de la page et en px).
   Le gabarit y range parfois la page autrement : deux colonnes passent l'une sous l'autre. Chacun est mesuré à sa place naturelle (data-mep-nat="n") :
   loin de celle de l'ordinateur, il la garde ; au même endroit avec la même taille en pixels, « p » ; sinon, rien : il suit la largeur de l'écran. */
function mepTablette(doc, tab) {
  var win = doc.defaultView, m = doc.__mepTab, W = doc.documentElement.clientWidth, vu = tab && m ? W + JSON.stringify(m) : "-";
  if (doc.__mepTabVu === vu) return;
  doc.__mepTabVu = vu;
  doc.querySelectorAll("[data-mep-nat]").forEach(function (e) { e.removeAttribute("data-mep-nat"); });
  if (!tab || !m) return;
  var l = [], calme = doc.createElement("style"), s;
  calme.textContent = "*,*::before,*::after{transition:none!important}"; doc.head.appendChild(calme);      // rien ne glisse pendant la mesure
  for (s in m) { try { var e = doc.querySelector(s); if (e) { e.setAttribute("data-mep-nat", "n"); l.push([e, m[s]]); } } catch (err) {} }
  l.forEach(function (x) { x.r = x[0].getBoundingClientRect(); });
  l.forEach(function (x) {
    var n = x[1], r = x.r, milieu = (r.left + r.width / 2 + win.pageXOffset) / W * 100, k = n[1] ? r.width / W * 100 / n[1] : 1, etat = "n";
    if (!r.width || Math.abs(milieu - n[0]) <= 8) { if (Math.abs(r.width - n[2]) <= n[2] * 0.08 && n[1] < 60) etat = "p"; else if (k > 0.75 && k < 1.34) etat = ""; }
    if (etat !== "n") { if (etat) x[0].setAttribute("data-mep-nat", etat); else x[0].removeAttribute("data-mep-nat"); }
  });
  void doc.body.offsetWidth; calme.remove();
}
function mepZoomVieux(doc) {          // vrai quand ce navigateur donne les mesures d'un élément réduit (« zoom ») sans sa réduction
  if (doc.__mepZoomVieux === undefined) {
    var d = doc.createElement("div"); d.style.cssText = "position:absolute!important;left:0;top:0;width:100px!important;height:1px;zoom:.5;visibility:hidden;transform:none!important"; doc.body.appendChild(d);
    doc.__mepZoomVieux = d.getBoundingClientRect().width > 75; d.remove();
  }
  return doc.__mepZoomVieux;
}
/* Place chaque ajout sur son point d'accroche (le décalage choisi dans l'éditeur s'y ajoute en CSS).
   Le point d'accroche est un point de sa section, noté par appareil en deux lettres :
   g le bord gauche (aussi quand rien n'est noté), c le milieu, d le bord droit, e étiré d'un bord à l'autre (sa largeur suit celle de la section, --mw-l) ;
   puis h le haut (aussi quand rien n'est noté), m le milieu, b le bas. Accroché au milieu, un objet suit le contenu centré du site sur un écran plus large ou plus étroit. */
function mepCale(doc) {
  var win = doc.defaultView, petit = win.matchMedia("(max-width:760px)").matches, tab = win.matchMedia("(min-width:761px) and (max-width:1100px)").matches;
  mepTablette(doc, tab);
  var boite = function (e) {           // la boîte d'une section dans la page. Une section réduite (« zoom ») : les Safari d'avant 2025 donnent ses mesures sans la réduction
    var r = e.getBoundingClientRect(), z = mepZoomVieux(doc) ? parseFloat(win.getComputedStyle(e).getPropertyValue("--mep-z")) || 1 : 1;
    return z === 1 ? r : { left: r.left * z, top: r.top * z, right: r.right * z, bottom: r.bottom * z, width: r.width * z, height: r.height * z };
  };
  doc.querySelectorAll("mep-a").forEach(function (n) {
    if (n.__mepZ || n.parentNode.tagName === "MEP-A") {      // dans une boîte, ou la zone d'un module : sa place est en CSS, et il se montre et se cache avec elle
      if (n.__mepX !== "b") { n.style.left = n.style.top = n.style.visibility = ""; n.style.removeProperty("--mw-l"); n.__mepX = n.__mepY = "b"; n.__mepL = ""; }
      return;
    }
    var q = petit ? "m" : tab && ((n.__mepAncre && n.__mepAncre.t) || (n.__mepAcc && n.__mepAcc.t)) ? "t" : "d";      // sur tablette : sa place à part s'il en a une, sinon celle de l'ordinateur
    var s = n.__mepAncre && (n.__mepAncre[q] || n.__mepAncre.d), acc = (n.__mepAcc && n.__mepAcc[q]) || "", e = null, p = n.offsetParent, x = 0, y = 0, l = "", z = 1;
    try { e = s ? doc.querySelector(s) : null; } catch (err) {}
    if (e && p) {
      var r = boite(e);
      if (r.width || r.height) {
        z = parseFloat(win.getComputedStyle(n).getPropertyValue("--mep-z")) || 1;      // réduit, lui ou sa section : sa place se compte dans son échelle
        var fixe = win.getComputedStyle(p).position === "static";   // pas d'ancêtre placé : on compte depuis le coin de la page
        var o = fixe ? { left: -win.pageXOffset, top: -win.pageYOffset } : boite(p);
        var h = acc.charAt(0), v = acc.charAt(1);
        x = (h === "c" ? r.left + r.width / 2 : h === "d" ? r.right : r.left + e.clientLeft) - o.left - (fixe ? 0 : p.clientLeft);
        y = (v === "m" ? r.top + r.height / 2 : v === "b" ? r.bottom : r.top + e.clientTop) - o.top - (fixe ? 0 : p.clientTop);
        if (h === "c") x = Math.round(x);      // sur un pixel entier : un texte posé sur un demi-pixel serait flou
        if (v === "m") y = Math.round(y);
        if (h === "e") {
          var ze = parseFloat(win.getComputedStyle(e).getPropertyValue("--mep-z")) || 1;
          l = Math.round((e.clientWidth || Math.round(r.width / ze)) * ze / z) + "px";      // dans l'échelle de l'objet, quand il est réduit et sa section non (une boîte étirée, sur tablette)
        }
      }
    }
    x = Math.round(x / z * 10) / 10; y = Math.round(y / z * 10) / 10;
    if (n.__mepX !== x) { n.style.left = x + "px"; n.__mepX = x; }
    if (n.__mepY !== y) { n.style.top = y + "px"; n.__mepY = y; }
    if ((n.__mepL || "") !== l) { if (l) n.style.setProperty("--mw-l", l); else n.style.removeProperty("--mw-l"); n.__mepL = l; }
    if (n.style.visibility !== "visible") n.style.visibility = "visible";
  });
  if (doc.__mepB && doc.__mepB.suit) doc.__mepB.suit();      // les images tenues à l'écran, dans ce qui vient de bouger
}
if (typeof window !== "undefined" && document.getElementById("mep-data") && !/[?&]edition/.test(location.search)) {
  (function () {
    var out = JSON.parse(document.getElementById("mep-data").textContent);
    var pose = function () { mepApplique(document, out); };
    pose();   // tout de suite, puis après les scripts de la page, qui peuvent encore la retoucher
    document.addEventListener("DOMContentLoaded", pose);
    window.addEventListener("load", pose);
  })();
}
