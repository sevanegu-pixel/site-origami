/* Pose la mise en page (textes, images, liens, ajouts) faite dans l'éditeur sur une page du site.
   Sert au site lui-même (collé dans chaque page par mep.py) et à l'éditeur.
   On peut la relancer autant de fois qu'on veut : elle ne refait que ce qui a changé. */
function mepApplique(doc, out, sauf) {
  var win = doc.defaultView;
  var q = function (s) { try { return s ? doc.querySelector(s) : null; } catch (e) { return null; } };
  var s, e, a;
  mepOrdonne(doc, out.ordre);          // d'abord l'ordre des sections : tous les repères sont notés dans cet ordre-là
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
    if (n.__mepHtml !== x.html && !(sauf && n.contains(sauf))) { n.innerHTML = x.html; n.__mepHtml = x.html; }
    n.__mepAncre = x.libre ? x.ancre || { d: x.dans, m: x.dans } : { d: x.dans, m: x.dans };
    n.__mepAcc = x.acc || null;
    garde[x.id] = 1;
  });
  doc.querySelectorAll("mep-a").forEach(function (m) { if (!garde[m.getAttribute("data-id")]) m.remove(); });
  mepCale(doc);
  doc.__mepAnim = out.anim || [];     // apparitions, effets au défilement (lus par vivant.js)
  if (typeof mepVit === "function") mepVit(doc);      // diaporamas, onglets, menus, animations… (vivant.js, présent seulement si la page en a)
  if (!doc.__mepSuivi) {   // les ajouts suivent leur section quand la page change de taille
    doc.__mepSuivi = 1;
    var suit = function () { mepCale(doc); };
    win.addEventListener("resize", suit);
    win.addEventListener("load", suit);
    if (win.ResizeObserver) new win.ResizeObserver(suit).observe(doc.body);
  }
}
/* Change l'ordre d'éléments voisins (les sections d'une page, par exemple). ordre : { repère du parent : [rangs d'origine, dans l'ordre voulu] }.
   Un parent qui n'y est plus retrouve son ordre d'origine ; si la page a changé (pas le même nombre d'enfants), on ne touche à rien. */
function mepEnfants(p) { return [].filter.call(p.children, function (c) { return c.tagName !== "MEP-A" && c.tagName !== "MEP-C"; }); }
function mepPlace(p, voulu) {          // met les enfants de p dans l'ordre voulu, en ne déplaçant que ceux qui ne sont pas à leur place
  var enf = mepEnfants(p), i = 0;
  voulu.forEach(function (c) {
    if (enf[i] === c) { i++; return; }
    p.insertBefore(c, enf[i] || null);
    enf.splice(enf.indexOf(c), 1); enf.splice(i, 0, c); i++;
  });
}
function mepOrdonne(doc, ordre) {
  var vus = doc.__mepOrdre || (doc.__mepOrdre = []), faits = [];
  var range = function (p, liste) {
    var enf = mepEnfants(p);
    enf.forEach(function (c, i) { if (c.__mepRang === undefined) c.__mepRang = i; });
    var origine = enf.slice().sort(function (x, y) { return x.__mepRang - y.__mepRang; });
    var voulu = liste && liste.length === origine.length ? liste.map(function (i) { return origine[i]; }) : origine;
    if (voulu.some(function (c) { return !c; })) voulu = origine;
    mepPlace(p, voulu);
  };
  Object.keys(ordre || {}).sort(function (x, y) { return x.split(">").length - y.split(">").length; }).forEach(function (s) {
    var p = null; try { p = doc.querySelector(s); } catch (err) {}
    if (!p) return;
    range(p, ordre[s]); faits.push(p); if (vus.indexOf(p) < 0) vus.push(p);
  });
  vus.forEach(function (p) { if (faits.indexOf(p) < 0 && p.isConnected) range(p, null); });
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
