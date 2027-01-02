/* Origami Atelier : le diaporama d'un fond, chez le visiteur et dans l'éditeur (voir plus-diapo.js). Appelé par mepFixes (applique.js) pour chaque calque <mep-b>
   qui en porte un ; collé par mep.py dans les seules pages qui en ont. Le mouvement est en CSS : il ne part qu'une fois toutes les images arrivées
   (classe « va »), après le reste de la page. Jusque-là, et si une image manque ou que le script ne tourne pas, c'est la première qui se voit. */
function mepDiapo(doc, b, x) {
  var win = doc.defaultView, d = x.d, boite = b.firstElementChild, cle = JSON.stringify(d), edite = doc.documentElement.classList.contains("mep-edit"), n = d.u.length + 1, i;
  while (boite.children.length > n) boite.lastElementChild.remove();
  while (boite.children.length < n) boite.appendChild(doc.createElement("b"));
  if (boite.__d === cle) return; boite.__d = cle;
  var rangs = []; for (i = 1; i < n; i++) rangs.push(i);
  if (d.h) for (i = rangs.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = rangs[i]; rangs[i] = rangs[j]; rangs[j] = t; }      // dans le désordre : la première reste la première
  [].forEach.call(boite.children, function (q, k) { q.style.setProperty("--mepd-r", k ? rangs[k - 1] : 0); });
  if (edite) { boite.classList.add("va"); return; }
  var part = function () {             // les images d'abord, le mouvement ensuite
    var reste = d.u.length, une = function () { if (!--reste && boite.__d === cle) boite.classList.add("va"); };
    d.u.forEach(function (u) { var m = new win.Image(); m.onload = m.onerror = une; m.src = u; });
  };
  if (d.t === 0 && win.matchMedia("(max-width:760px)").matches) return;      // pas sur le téléphone : ses images ne se chargent même pas
  if (doc.readyState === "complete") part(); else win.addEventListener("load", part, { once: true });
}
