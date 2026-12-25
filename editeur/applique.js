/* Pose la mise en page (textes, images, liens, ajouts) faite dans l'éditeur sur une page du site.
   Sert au site lui-même (collé dans chaque page par mep.py) et à l'éditeur.
   On peut la relancer autant de fois qu'on veut : elle ne refait que ce qui a changé. */
function mepApplique(doc, out, sauf) {
  var win = doc.defaultView;
  var q = function (s) { try { return s ? doc.querySelector(s) : null; } catch (e) { return null; } };
  var s, e, a;
  mepOrdonne(doc, out.ordre, out.sections);      // d'abord les sections ajoutées et l'ordre des sections : tous les repères sont notés dans cet ordre-là
  for (s in out.textes || {}) {
    e = q(s);
    if (!e || e === sauf) continue;
    if (e.__mepOrig === undefined) e.__mepOrig = e.innerHTML;
    if (e.innerHTML !== out.textes[s]) e.innerHTML = out.textes[s];
  }
  for (s in out.attrs || {}) {
    e = q(s);
    if (!e) continue;
    if (!e.__mepAttrs) e.__mepAttrs = {};
    for (a in out.attrs[s]) {
      if (!(a in e.__mepAttrs)) e.__mepAttrs[a] = e.getAttribute(a);
      if (e.getAttribute(a) !== out.attrs[s][a]) e.setAttribute(a, out.attrs[s][a]);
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
    var n = null;
    doc.querySelectorAll("mep-a").forEach(function (m) { if (m.getAttribute("data-id") === x.id) n = m; });
    if (!n || n.parentNode !== hote) {
      if (n) n.remove();
      n = doc.createElement("mep-a");
      n.setAttribute("data-id", x.id);
      hote.appendChild(n);
    }
    if (n.getAttribute("data-type") !== x.type) n.setAttribute("data-type", x.type);
    if (n.__mepHtml === undefined && n.hasAttribute("data-pose")) n.__mepHtml = x.html;      // déjà écrit dans la page par mep.py : on n'y retouche pas
    if (n.__mepHtml !== x.html && !(sauf && n.contains(sauf))) { n.innerHTML = x.html; n.__mepHtml = x.html; }
    n.__mepAncre = x.libre ? x.ancre || { d: x.dans, m: x.dans } : { d: x.dans, m: x.dans };
    n.__mepAcc = x.acc || null;
    garde[x.id] = 1;
  });
  doc.querySelectorAll("mep-a").forEach(function (m) { if (!garde[m.getAttribute("data-id")]) m.remove(); });
  mepCale(doc);
  doc.__mepAnim = out.anim || [];     // apparitions, effets au défilement (lus par vivant.js)
  doc.__mepFen = (out.sections || []).filter(function (x) { return x.fen; });      // fenêtres surgissantes : vivant.js les ouvre et les ferme
  if (typeof mepVit === "function") mepVit(doc);      // diaporamas, onglets, menus, animations… (vivant.js, présent seulement si la page en a)
  if (!doc.__mepSuivi) {   // les ajouts suivent leur section quand la page change de taille
    doc.__mepSuivi = 1;
    var suit = function () { mepCale(doc); };
    win.addEventListener("resize", suit);
    win.addEventListener("load", suit);
    if (win.ResizeObserver) new win.ResizeObserver(suit).observe(doc.body);
  }
}
/* Les sections ajoutées dans l'éditeur : des balises <mep-s data-id>, posées dans la page parmi les sections du gabarit
   (ou seules, sur une page vierge). sections : [{ id, dans (le repère de leur parent), place ("haut" ou "bas" pour une section
   commune à toutes les pages), fen (une fenêtre surgissante : voir mepFenetre) }]. Une page fabriquée peut les contenir déjà (mep.py) :
   on garde alors celles qui y sont. */
function mepSections(doc, sections) {
  var garde = {}, gardeF = {};
  (sections || []).forEach(function (x) {
    var p = null, n = null;
    if (x.fen) { p = mepFenetre(doc, x); gardeF[x.id] = 1; }
    else try { p = doc.querySelector(x.dans); } catch (err) {}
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
/* Change l'ordre d'éléments voisins (les sections d'une page, par exemple). ordre : { repère du parent : [dans l'ordre voulu, le rang
   d'origine de chaque élément du gabarit, ou "s:<id>" pour une section ajoutée] }.
   Un parent qui n'y est plus retrouve son ordre d'origine ; si le gabarit a changé (pas le même nombre d'enfants), ses éléments gardent
   leur ordre et les sections ajoutées vont à la fin. Les sections communes vont tout en haut ou tout en bas. */
function mepEnfants(p) { return [].filter.call(p.children, function (c) { return c.tagName !== "MEP-A" && c.tagName !== "MEP-C" && c.tagName !== "MEP-F"; }); }
function mepOrigine(p) {               // les enfants venus du gabarit, dans leur ordre d'origine (noté à la première rencontre)
  var enf = mepEnfants(p).filter(function (c) { return c.tagName !== "MEP-S"; });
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
function mepOrdonne(doc, ordre, sections) {
  mepSections(doc, sections);
  var vus = doc.__mepOrdre || (doc.__mepOrdre = []), faits = [], parents = {};
  (sections || []).forEach(function (x) { if (!x.fen) (parents[x.dans] = parents[x.dans] || []).push(x); });      // une fenêtre surgissante n'est pas dans le fil de la page
  Object.keys(ordre || {}).forEach(function (s) { parents[s] = parents[s] || []; });
  var range = function (p, liste, secs) {
    var origine = mepOrigine(p), noeud = {}, place = {}, vu = {};
    mepEnfants(p).forEach(function (c) { if (c.tagName === "MEP-S") noeud[c.getAttribute("data-id")] = c; });
    (secs || []).forEach(function (x) { if (x.place) place[x.id] = x.place; });
    var nums = (liste || []).filter(function (x) { return typeof x === "number"; });
    var bon = !!liste && nums.length === origine.length && nums.every(function (i) { if (!origine[i] || vu[i]) return false; vu[i] = 1; return true; });
    var milieu = [];
    if (bon) liste.forEach(function (x) {
      var c = typeof x === "number" ? origine[x] : place[String(x).slice(2)] ? null : noeud[String(x).slice(2)];
      if (c && milieu.indexOf(c) < 0) milieu.push(c);
    }); else milieu = origine.slice();
    var haut = [], bas = [], reste = [];
    (secs || []).forEach(function (x) {
      var n = noeud[x.id]; if (!n) return;
      if (x.place === "haut") haut.push(n); else if (x.place === "bas") bas.push(n); else if (milieu.indexOf(n) < 0) reste.push(n);
    });
    mepPlace(p, haut.concat(milieu, reste, bas));
  };
  Object.keys(parents).sort(function (x, y) { return x.split(">").length - y.split(">").length; }).forEach(function (s) {
    var p = null; try { p = doc.querySelector(s); } catch (err) {}
    if (!p) return;
    range(p, (ordre || {})[s], parents[s]); faits.push(p); if (vus.indexOf(p) < 0) vus.push(p);
  });
  vus.forEach(function (p) { if (faits.indexOf(p) < 0 && p.isConnected) range(p, null, null); });
  doc.documentElement.classList.remove("mep-ordre");
}
/* Place chaque ajout sur son point d'accroche (le décalage choisi dans l'éditeur s'y ajoute en CSS).
   Le point d'accroche est un point de sa section, noté par appareil en deux lettres :
   g le bord gauche (aussi quand rien n'est noté), c le milieu, d le bord droit, e étiré d'un bord à l'autre (sa largeur suit celle de la section, --mw-l) ;
   puis h le haut (aussi quand rien n'est noté), m le milieu, b le bas. Accroché au milieu, un objet suit le contenu centré du site sur un écran plus large ou plus étroit. */
function mepCale(doc) {
  var win = doc.defaultView, petit = win.matchMedia("(max-width:760px)").matches, q = petit ? "m" : "d";
  doc.querySelectorAll("mep-a").forEach(function (n) {
    var s = n.__mepAncre && n.__mepAncre[q], acc = (n.__mepAcc && n.__mepAcc[q]) || "", e = null, p = n.offsetParent, x = 0, y = 0, l = "";
    try { e = s ? doc.querySelector(s) : null; } catch (err) {}
    if (e && p) {
      var r = e.getBoundingClientRect();
      if (r.width || r.height) {
        var fixe = win.getComputedStyle(p).position === "static";   // pas d'ancêtre placé : on compte depuis le coin de la page
        var o = fixe ? { left: -win.pageXOffset, top: -win.pageYOffset } : p.getBoundingClientRect();
        var h = acc.charAt(0), v = acc.charAt(1);
        x = (h === "c" ? r.left + r.width / 2 : h === "d" ? r.right : r.left + e.clientLeft) - o.left - (fixe ? 0 : p.clientLeft);
        y = (v === "m" ? r.top + r.height / 2 : v === "b" ? r.bottom : r.top + e.clientTop) - o.top - (fixe ? 0 : p.clientTop);
        if (h === "c") x = Math.round(x);      // sur un pixel entier : un texte posé sur un demi-pixel serait flou
        if (v === "m") y = Math.round(y);
        if (h === "e") l = (e.clientWidth || Math.round(r.width)) + "px";
      }
    }
    x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10;
    if (n.__mepX !== x) { n.style.left = x + "px"; n.__mepX = x; }
    if (n.__mepY !== y) { n.style.top = y + "px"; n.__mepY = y; }
    if ((n.__mepL || "") !== l) { if (l) n.style.setProperty("--mw-l", l); else n.style.removeProperty("--mw-l"); n.__mepL = l; }
    if (n.style.visibility !== "visible") n.style.visibility = "visible";
  });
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
