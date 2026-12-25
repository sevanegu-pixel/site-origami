/* Pose la mise en page (textes, images, liens, ajouts) faite dans l'éditeur sur une page du site.
   Sert au site lui-même (collé dans chaque page par mep.py) et à l'éditeur. */
function mepApplique(doc, out, sauf) {
  var q = function (s) { try { return doc.querySelector(s); } catch (e) { return null; } };
  doc.querySelectorAll("mep-a").forEach(function (n) { n.remove(); });
  doc.querySelectorAll("[data-mep-hote]").forEach(function (n) { n.removeAttribute("data-mep-hote"); });
  var s, e;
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
    for (var a in out.attrs[s]) {
      if (!(a in e.__mepAttrs)) e.__mepAttrs[a] = e.getAttribute(a);
      e.setAttribute(a, out.attrs[s][a]);
      if (a === "src") e.removeAttribute("srcset");
    }
  }
  (out.ajouts || []).forEach(function (a) {
    var h = q(a.dans) || doc.body;
    if (doc.defaultView.getComputedStyle(h).position === "static") h.setAttribute("data-mep-hote", "");
    var n = doc.createElement("mep-a");
    n.setAttribute("data-id", a.id);
    n.setAttribute("data-type", a.type);
    n.innerHTML = a.html;
    h.appendChild(n);
  });
}
if (typeof window !== "undefined" && document.getElementById("mep-data") && !/[?&]edition/.test(location.search)) {
  mepApplique(document, JSON.parse(document.getElementById("mep-data").textContent));
}
