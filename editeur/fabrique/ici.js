/* Origami Atelier : posé en tête des pages quand on les voit dans le navigateur depuis les fichiers de l'ordinateur (vrai_site.py ; jamais en ligne).
   Un lien vers le site écrit avec son adresse entière mène à la page de cette copie, même avec internet ; une étiquette dit d'où vient la page. */
(function () {
  var DOMAINES = [/* domaines */];
  /* l'adresse, dans cette copie, d'une adresse du site en ligne ; null si elle mène ailleurs */
  function ici(u) {
    var x;
    try { x = new URL(u, location.href); } catch (e) { return null; }
    if (!/^https?:$/.test(x.protocol) || DOMAINES.indexOf(x.hostname.replace(/^www\./, "")) < 0) return null;
    var p = x.pathname;
    if (/\.github\.io$/.test(x.hostname)) {      /* l'adresse de l'aperçu : le dépôt, puis la version */
      if (!/^\/site-origami(\/|$)/.test(p)) return null;
      p = p.replace(/^\/site-origami/, "");
    }
    p = p.replace(/^\/apercu(\/[^/]*)?/, "");
    return (p.charAt(0) === "/" ? p : "/" + p) + x.search + x.hash;
  }
  function change(e, a) {
    var v = e.getAttribute(a), y = v && /^\s*(https?:)?\/\//i.test(v) ? ici(v) : null;
    if (y !== null) e.setAttribute(a, y);
  }
  function range(e) {
    if (e.nodeType !== 1) return;
    if (e.hasAttribute("href") && !/^(link|base)$/i.test(e.tagName)) change(e, "href");
    if (e.tagName === "FORM" && e.hasAttribute("action")) change(e, "action");
  }
  function toute(n) {
    range(n);
    if (n.querySelectorAll) [].forEach.call(n.querySelectorAll("[href],form[action]"), range);
  }
  new MutationObserver(function (l) {
    l.forEach(function (m) { if (m.type === "attributes") range(m.target); else [].forEach.call(m.addedNodes, toute); });
  }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["href", "action"] });
  var ouvre = window.open;
  window.open = function (u) {
    var a = [].slice.call(arguments), y = u ? ici(u) : null;
    if (y !== null) a[0] = y;
    return ouvre.apply(window, a);
  };

  /* l'étiquette, dans son coin à elle (shadow root) : le style du site ne la touche pas, elle ne touche pas au site */
  function etiquette() {
    try { if (sessionStorage.getItem("atelier-ici")) return; } catch (e) {}
    var h = document.createElement("atelier-ici"), s = h.attachShadow({ mode: "open" });
    h.style.cssText = "all:initial;position:fixed;left:14px;bottom:14px;z-index:2147483646";
    s.innerHTML = '<style>div{display:flex;align-items:center;gap:10px;max-width:min(430px,calc(100vw - 28px));box-sizing:border-box;padding:9px 9px 9px 13px;border-radius:9px;background:#9781ff;color:#0b0a10;font:500 13px/1.35 Barlow,system-ui,sans-serif;box-shadow:0 6px 22px rgba(0,0,0,.45)}' +
      'b{display:block;font-weight:700}button{all:unset;cursor:pointer;flex:none;width:26px;height:26px;border-radius:6px;text-align:center;font:600 17px/26px system-ui}button:hover{background:rgba(11,10,16,.16)}button:focus-visible{outline:2px solid #0b0a10}@media print{div{display:none}}</style>' +
      '<div role="note"><span><b>Copie de ton ordinateur, pas le site en ligne</b>Elle vient des fichiers d\'Origami Atelier et s\'affiche tant que l\'appli est ouverte.</span><button type="button" aria-label="Cacher ce mot" title="Cacher ce mot">×</button></div>';
    s.querySelector("button").onclick = function () { h.remove(); try { sessionStorage.setItem("atelier-ici", "1"); } catch (e) {} };
    document.documentElement.appendChild(h);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", etiquette); else etiquette();
})();
