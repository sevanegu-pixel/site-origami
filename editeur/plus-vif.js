/* Origami Atelier : les textes qui se mettent à jour seuls. Dans un texte, « {année} » montre l'année qu'il est chez le visiteur, « {délai 12.05.2027} » : dans 130 jours,
   demain, aujourd'hui… Chargé dans l'éditeur, et dans les pages du site qui en ont (out.vifs, mep.py, qui écrit déjà dans la page la valeur du jour de la mise en ligne).
   Dans la page, le texte devient <mep-v data-v="© {année} Origami">© 2027 Origami</mep-v> ; rends() lui remet ses accolades, avant qu'on y écrive ou que la page soit reposée. */
var MepVif = (function () {
  var RE = /\{([^{}<>\n]{2,60})\}/g, JOUR = 864e5;
  var net = function (t) { return String(t).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim(); };
  function jourDe(t) {                 // « 12.05.2027 », « 12/5/2027 », « 2027-05-12 », « 2018 » (le 1er janvier) : ce jour-là, à midi ; sinon rien
    var m, a, b, c; t = String(t || "").trim();
    if ((m = /^(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})$/.exec(t))) { a = +m[3]; b = +m[2]; c = +m[1]; } else if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t))) { a = +m[1]; b = +m[2]; c = +m[3]; } else if ((m = /^(\d{4})$/.exec(t))) { a = +m[1]; b = c = 1; } else return null;
    var d = new Date(a, b - 1, c, 12); return d.getFullYear() === a && d.getMonth() === b - 1 && d.getDate() === c ? d : null;
  }
  var midi = function (d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); }, ecart = function (a, b) { return Math.round((midi(a) - midi(b)) / JOUR); };
  var dit = function (d, o, l) { var t = d.toLocaleDateString(l, o); return /^fr/.test(l) && o.day === "numeric" ? t.replace(/(^|\s)1(?=\s)/, "$11er") : t; };
  function valeur(mot, d, l) {         // ce que montre un mot entre accolades, à ce moment-là ; rien pour un mot inconnu. « {Jour} », avec sa majuscule, en donne une : Samedi
    var v = dedans(net(mot), d, l || "fr"), m = String(mot).trim().charAt(0); return v != null && m !== m.toLowerCase() ? v.charAt(0).toUpperCase() + v.slice(1) : v;
  }
  function dedans(t, d, l) {
    var m, x;
    if ((m = /^annee ?(?:([+-]) ?(\d{1,3}))?$/.exec(t))) return String(d.getFullYear() + (m[2] ? +(m[1] + m[2]) : 0));
    if ((m = /^saison ?(?:([+-]) ?(\d{1,3}))?$/.exec(t))) { x = d.getFullYear() - (d.getMonth() < 7 ? 1 : 0) + (m[2] ? +(m[1] + m[2]) : 0); return x + "-" + (x + 1); }      // une saison commence en août
    if (t === "date") return dit(d, { day: "numeric", month: "long", year: "numeric" }, l);
    if (t === "date longue") return dit(d, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, l);
    if (t === "date courte") return ("0" + d.getDate()).slice(-2) + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + d.getFullYear();
    if (t === "jour") return dit(d, { weekday: "long" }, l);
    if (t === "mois") return dit(d, { month: "long" }, l);
    if (t === "heure") return /^fr/.test(l) ? d.getHours() + "h" + ("0" + d.getMinutes()).slice(-2) : d.toLocaleTimeString(l, { hour: "numeric", minute: "2-digit" });
    if (t === "bonjour") { x = { en: ["Hello", "Good evening"], de: ["Guten Tag", "Guten Abend"], it: ["Buongiorno", "Buonasera"], es: ["Hola", "Buenas noches"] }[l.slice(0, 2)] || ["Bonjour", "Bonsoir"]; return x[d.getHours() >= 18 || d.getHours() < 5 ? 1 : 0]; }
    if ((m = /^(delai|jours avant|jours depuis|ans depuis) (?:le )?(.+)$/.exec(t)) && (x = jourDe(m[2]))) {
      if (m[1] === "delai") return new Intl.RelativeTimeFormat(l, { numeric: "auto" }).format(ecart(x, d), "day").replace(/’/g, "'");
      if (m[1] === "jours avant") return String(Math.max(0, ecart(x, d))); if (m[1] === "jours depuis") return String(Math.max(0, ecart(d, x)));
      var an = d.getFullYear() - x.getFullYear() - (d.getMonth() < x.getMonth() || (d.getMonth() === x.getMonth() && d.getDate() < x.getDate()) ? 1 : 0); return String(Math.max(0, an));
    }
    return null;
  }
  var aVif = function (h) { h = String(h || ""); return h.indexOf("{") >= 0 && rendu(h.replace(/&nbsp;/g, " "), new Date(2027, 0, 2, 12), "fr") != null; };      // ce texte (ou ce HTML) en a-t-il ?
  var langue = function (doc) { return doc.documentElement.lang || "fr"; }, maintenant = function (doc) { return new ((doc.defaultView || window).Date)(); };
  function rendu(t, d, l) { var n = 0, r = String(t).replace(RE, function (tout, m) { var v = valeur(m, d, l); if (v == null) return tout; n++; return v; }); return n ? r : null; }      // le texte, ses mots entre accolades remplacés ; rien s'il n'en a pas
  function pose(doc, liste, sauf) {    // liste : les repères des objets qui en ont
    var d = maintenant(doc), l = langue(doc);
    (liste || []).forEach(function (s) {
      var L = []; try { L = [].slice.call(doc.querySelectorAll(s)); } catch (e) {}
      L.forEach(function (e) {
        if (sauf && (e === sauf || sauf.contains(e))) return; var w = doc.createTreeWalker(e, 4), N = [], n;
        while ((n = w.nextNode())) if (n.data.indexOf("{") >= 0 && !(sauf && sauf.contains(n)) && !/^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE|MEP-V)$/i.test(n.parentNode.tagName)) N.push(n);
        N.forEach(function (n) { var r = rendu(n.data, d, l), b; if (r == null) return; b = doc.createElement("mep-v"); b.setAttribute("data-v", n.data); b.textContent = r; n.parentNode.replaceChild(b, n); });      // tout le morceau de texte ensemble : dans un bouton (flex), deux morceaux perdraient l'espace qui les sépare
      });
    });
    if (!doc.__mepVifT && doc.querySelector("mep-v") && !doc.documentElement.classList.contains("mep-edit")) doc.__mepVifT = (doc.defaultView || window).setInterval(function () { suit(doc); }, 15000);      // l'heure tourne, minuit passe
  }
  function suit(doc) { var d = maintenant(doc), l = langue(doc); [].forEach.call(doc.querySelectorAll("mep-v"), function (b) { var v = rendu(b.getAttribute("data-v"), d, l); if (v != null && !b.firstElementChild && b.textContent !== v) b.textContent = v; }); }      // un texte découpé en lettres (une animation, une courbe) garde celles du départ
  function rends(doc, dans) { [].slice.call((dans || doc).querySelectorAll("mep-v")).forEach(function (b) { b.parentNode.replaceChild(doc.createTextNode(b.getAttribute("data-v")), b); }); }
  return { valeur: valeur, rendu: rendu, aVif: aVif, pose: pose, suit: suit, rends: rends, jourDe: jourDe };
})();
