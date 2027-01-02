/* Fait vivre, sur le site, les agendas de l'éditeur (classe « mepw-agd », écrits par elements-agenda.js) : tout ce qui dépend du jour où l'on
   visite. Les dates passées s'en vont (ou restent seules, pour des archives), « Voir plus », les filtres, le calendrier (un mois, une année, une
   semaine, une bande de jours), le compte à rebours, les flèches et le glisser d'une rangée qui défile, les clapets du tableau des départs,
   l'image qui suit la souris, le bandeau. Collé par mep.py avant vivant.js dans les seules pages qui ont un agenda ; vivant.js l'appelle.
   Dans l'éditeur (html.mep-edit), la page montre la même chose que chez un visiteur d'aujourd'hui, sans rien qui bouge ni qui se clique.
   etat : ce que le visiteur a choisi, gardé d'un dessin à l'autre. */
function mepAgenda(r, doc, etat) {
  var win = doc.defaultView, edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
  var tous = function (q, o) { return [].slice.call((o || r).querySelectorAll(q)); }, un = function (q) { return r.querySelector(q); }, lit = function (e, n) { return e.getAttribute("data-" + n) || ""; };
  var deux = function (v) { return (v < 10 ? "0" : "") + v; }, iso = function (d) { return d.getFullYear() + "-" + deux(d.getMonth() + 1) + "-" + deux(d.getDate()); }, jour = function (s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +(p[2] || 1), 12); };
  var esc = function (t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }, nu = function (t) { t = String(t || "").toLowerCase(); return t.normalize ? t.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : t; };
  var calme = !!win.matchMedia && win.matchMedia("(prefers-reduced-motion:reduce)").matches;
  var lis = tous(".mepw-ev"), vue = lit(r, "vue"), quoi = lit(r, "q") || "avenir", etroit = win.matchMedia && win.matchMedia("(max-width:760px)"), max = 0, lg = lit(r, "lg") || "fr", auj = iso(new Date());
  var F = etat.f || (etat.f = {}), liste = un(".mepw-agd-l"), plus = un(".mepw-agd-p"), vide = un(".mepw-agd-0"), cal = un(".mepw-cal"), apres = [];

  /* ----- quelles dates se voient ----- */
  function tient(li, sans) {
    var d = lit(li, "d"), f = lit(li, "f") || d, t; sans = sans || "";
    if (quoi === "avenir" ? f < auj : quoi === "passees" && f >= auj) return false;
    if (sans === "tri") return true;
    if (F.cat && lit(li, "cat") !== F.cat || F.ville && lit(li, "ville") !== F.ville) return false;
    if (F.q) { t = nu(li.textContent); if (!nu(F.q).split(/\s+/).every(function (m) { return t.indexOf(m) >= 0; })) return false; }
    if (sans === "jour") return true;
    return !(F.mois && (d.slice(0, 7) > F.mois || f.slice(0, 7) < F.mois)) && !(F.jour && (d > F.jour || f < F.jour));
  }
  function peint() {
    max = +(etroit && etroit.matches && lit(r, "nm") || lit(r, "n")) || 0;      // sur téléphone, moins de dates au départ si on l'a voulu
    var l = lis.filter(function (li) { return tient(li); }), ici = edition() && etat.ici != null ? un('.mepw-ev[data-i="' + etat.ici + '"]') : null, n = F.jour || !max ? l.length : Math.min(l.length, Math.max(max, edition() ? l.indexOf(ici) + 1 : etat.n || 0));
    lis.forEach(function (li) { li.hidden = true; });
    l.slice(0, n).forEach(function (li, i) { li.hidden = false; li.style.setProperty("--i", i); li.setAttribute("data-p", i % 2 ? "p" : "i"); if (i) li.removeAttribute("data-un"); else li.setAttribute("data-un", ""); });
    lis.forEach(function (li) { li.classList.toggle("mepw-ici", li === ici); var p = li === ici && li.querySelector("details"); if (p) p.open = true; });
    tous(".mepw-agd-g").forEach(function (g) { g.hidden = !g.querySelector(".mepw-ev:not([hidden])"); });
    if (plus) plus.hidden = n >= l.length || max === 1;
    if (vide) vide.hidden = n > 0;
    tous(".mepw-agd-th,.mepw-agd-n,.mepw-agd-r,.mepw-agd-su").forEach(function (e) { e.hidden = !n; });
    apres.forEach(function (f) { f(); });
  }
  if (lit(r, "nm") && etroit && etroit.addEventListener) etroit.addEventListener("change", function () { if (r.isConnected) peint(); });
  if (plus) plus.addEventListener("click", function () { if (edition()) return; etat.n = Math.max(max, etat.n || 0) + max; peint(); });

  /* ----- les filtres : un choix qui ne mène plus à rien (un mois passé) ne se montre pas ----- */
  tous("[data-fk]").forEach(function (b) {
    var k = lit(b, "fk"), v = lit(b, "fv"), la = function (v) { return !v || lis.some(function (li) { return tient(li, "tri") && (k === "mois" ? lit(li, "d").slice(0, 7) <= v && (lit(li, "f") || lit(li, "d")).slice(0, 7) >= v : lit(li, k) === v); }); };
    if (b.tagName === "INPUT") { b.value = F.q || ""; b.addEventListener("input", function () { F.q = b.value.trim(); peint(); dessine(); }); return; }
    if (b.tagName === "SELECT") { [].forEach.call(b.options, function (o) { o.hidden = o.disabled = !la(o.value); }); b.value = F[k] || ""; b.addEventListener("change", function () { F[k] = b.value; F.jour = ""; etat.n = 0; if (k === "mois" && b.value) etat.m = b.value; peint(); dessine(); }); return; }
    b.hidden = !la(v);
    b.addEventListener("click", function () { if (edition()) return; F[k] = v; F.jour = ""; etat.n = 0; marque(); peint(); dessine(); });
  });
  function marque() { tous("button[data-fk]").forEach(function (b) { var on = (F[lit(b, "fk")] || "") === lit(b, "fv"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); }
  marque();

  /* ----- le calendrier ----- */
  var dit = function (d, o) { try { return new win.Intl.DateTimeFormat(lg, o).format(d); } catch (e) { return ""; } }, grand = function (t) { return t.charAt(0).toUpperCase() + t.slice(1); };
  function dessine() {
    if (!cal) return;
    var sorte = lit(r, "cf") || "mois", dedans = lit(r, "cc"), l = lis.filter(function (li) { return tient(li, "jour"); }), par = {}, h = "", i;
    l.forEach(function (li) { var d = jour(lit(li, "d")), f = lit(li, "f") || lit(li, "d"), n = 0; while (iso(d) <= f && n++ < 62) { (par[iso(d)] = par[iso(d)] || []).push(li); d.setDate(d.getDate() + 1); } });
    var jours = Object.keys(par).sort(), debut = quoi === "avenir" ? auj : jours[0] || auj, premier = jours.filter(function (j) { return j >= debut; })[0] || auj, dernier = jours[jours.length - 1] || auj;
    var titre = function (li) { var t = li.querySelector(".mepw-ev-tt"); return t ? t.textContent : lit(li, "ville"); }, heure = function (li) { return lit(li, "ht"); };
    function case1(j, hors, mois) {    // une case ; hors : un jour d'un autre mois
      var e = par[j], d = jour(j), n = d.getDate(), c = "mepw-cj" + (hors ? " hors" : "") + (j === auj ? " auj" : ""), x = dedans ? "<b>" + n + '<span class="p"> ' + dit(d, { weekday: "long" }) + "</span></b>" : mois ? "<small>" + dit(d, { weekday: "short" }) + "</small><b>" + n + "</b><small>" + dit(d, { month: "short" }) + "</small>" : String(n), im;
      if (!e || hors) return '<span class="' + c + '">' + x + "</span>";
      if (dedans) { im = lit(e[0], "im"); if (im) x = '<img src="' + esc(im) + '" alt="" loading="lazy">' + x; x += e.slice(0, 3).map(function (li) { var q = heure(li); return '<span class="t">' + (q ? "<small>" + esc(q) + "</small>" : "") + esc(titre(li)) + "</span>"; }).join("") + (e.length > 3 ? "<small>+ " + (e.length - 3) + "</small>" : ""); }
      return '<button type="button" class="' + c + " a" + (F.jour === j ? " on" : "") + '" data-j="' + j + '" aria-pressed="' + (F.jour === j) + '" aria-label="' + esc(dit(d, { weekday: "long", day: "numeric", month: "long" }) + " : " + e.map(titre).join(", ")) + '">' + x + "</button>";
    }
    var semaine = function () { var t = "", k; for (k = 0; k < 7; k++) t += '<i aria-hidden="true">' + esc(dit(new Date(2024, 0, 1 + k, 12), { weekday: dedans || sorte === "mois" ? "short" : "narrow" })) + "</i>"; return t; };
    var nav = function (av, ap) { return '<span><button type="button" data-cv="-1" aria-label="' + esc(lit(cal, "avant")) + '"' + (av ? "" : " disabled") + '>‹</button><button type="button" data-cv="1" aria-label="' + esc(lit(cal, "apres")) + '"' + (ap ? "" : " disabled") + ">›</button></span>"; };
    function mois(a, m, fleches) {
      var dec = (new Date(a, m, 1, 12).getDay() + 6) % 7, nb = new Date(a, m + 1, 0, 12).getDate(), t = '<div class="mepw-cal-h"><b>' + esc(grand(dit(new Date(a, m, 1, 12), { month: "long" }))) + " " + a + "</b>" + (fleches || "") + '</div><div class="mepw-cal-g">' + semaine(), k;
      for (k = 1 - dec; k <= Math.ceil((dec + nb) / 7) * 7 - dec; k++) t += case1(iso(new Date(a, m, k, 12)), k < 1 || k > nb);
      return t + "</div>";
    }
    if (sorte === "annee") {
      var p = jour(premier.slice(0, 7)); for (i = 0; i < 12; i++) h += "<div>" + mois(new Date(p.getFullYear(), p.getMonth() + i, 1, 12).getFullYear(), new Date(p.getFullYear(), p.getMonth() + i, 1, 12).getMonth()) + "</div>";
      h = '<div class="mepw-cal-a">' + h + "</div>";
    } else if (sorte === "bande") {
      var b = jour(quoi === "avenir" ? auj : premier); for (i = 0; i < 120 && iso(b) <= dernier; i++) { h += case1(iso(b), false, true); b.setDate(b.getDate() + 1); }
      h = '<div class="mepw-cal-b">' + h + "</div>";
    } else if (sorte === "semaine") {
      var s = jour(etat.s || premier), fin; s.setDate(s.getDate() - (s.getDay() + 6) % 7); etat.s = iso(s); fin = new Date(s); fin.setDate(fin.getDate() + 6);
      h = '<div class="mepw-cal-h"><b>' + esc(s.getDate() + (s.getMonth() === fin.getMonth() ? "" : " " + dit(s, { month: "long" })) + " – " + fin.getDate() + " " + dit(fin, { month: "long" })) + "</b>" + nav(etat.s > debut, iso(fin) < dernier) + '</div><div class="mepw-cal-g">' + semaine();
      for (i = 0; i < 7; i++) { h += case1(iso(s), false); s.setDate(s.getDate() + 1); } h += "</div>";
    } else {
      etat.m = etat.m || premier.slice(0, 7); var m = jour(etat.m);
      h = mois(m.getFullYear(), m.getMonth(), nav(etat.m > (debut < premier ? debut : premier).slice(0, 7), etat.m < dernier.slice(0, 7)));
    }
    cal.innerHTML = h;
    if (sorte === "bande") { var o = cal.querySelector(".on") || cal.querySelector(".a"), bo = cal.firstChild; if (o) bo.scrollLeft = etat.b != null ? etat.b : Math.max(0, o.offsetLeft - 70); }
  }
  if (cal) cal.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest("button"), v, d; if (!b || edition()) return;
    v = lit(b, "cv");
    if (v) { if (etat.s) { d = jour(etat.s); d.setDate(d.getDate() + 7 * v); etat.s = iso(d); } else { d = jour(etat.m); d = new Date(d.getFullYear(), d.getMonth() + +v, 1, 12); etat.m = iso(d).slice(0, 7); } dessine(); d = cal.querySelector('[data-cv="' + v + '"]'); if (d && !d.disabled) d.focus(); return; }
    v = lit(b, "j"); if (!v) return;
    if (cal.querySelector(".mepw-cal-b")) etat.b = cal.querySelector(".mepw-cal-b").scrollLeft;
    F.jour = F.jour === v ? "" : v; peint(); dessine(); d = cal.querySelector('[data-j="' + v + '"]'); if (d) d.focus({ preventScroll: true });
    d = liste && liste.getBoundingClientRect(); if (F.jour && d && (d.top > win.innerHeight - 80 || d.bottom < 80)) un(".mepw-agd-x").scrollIntoView({ block: "center", behavior: calme ? "auto" : "smooth" });
  });

  /* ----- la prochaine date, et le temps qu'il reste ----- */
  var reb = un(".mepw-agd-r"), h1 = 0;
  if (reb) {
    var cases = {}; tous("[data-u]", reb).forEach(function (b) { cases[lit(b, "u")] = b; });
    var bat = function () {
      if (!r.isConnected) { win.clearInterval(h1); return; }
      var li = un(".mepw-ev:not([hidden])"), h = li && /^(\d\d?)[:h](\d\d)?/.exec(lit(li, "h")), but = li && jour(lit(li, "d")), s;
      if (but) but.setHours(h ? +h[1] : 0, h ? +(h[2] || 0) : 0, 0, 0);
      s = but ? Math.max(0, Math.floor((but - Date.now()) / 1000)) : 0;
      reb.hidden = !but || (!s && !edition());
      cases.j.textContent = Math.floor(s / 86400); cases.h.textContent = deux(Math.floor(s % 86400 / 3600)); cases.m.textContent = deux(Math.floor(s % 3600 / 60)); cases.s.textContent = deux(s % 60);
    };
    apres.push(bat); h1 = win.setInterval(bat, 1000);
  }

  /* ----- une rangée qui défile sur le côté : ses flèches, et la souris qui la tire ----- */
  if (r.hasAttribute("data-defil") && liste) {
    var fl = tous("[data-va]"), etatFl = function () { var m = liste.scrollWidth - liste.clientWidth; fl.forEach(function (b) { b.disabled = +lit(b, "va") < 0 ? liste.scrollLeft < 4 : liste.scrollLeft > m - 4; }); };
    fl.forEach(function (b) { b.addEventListener("click", function () { if (!edition()) liste.scrollBy({ left: lit(b, "va") * liste.clientWidth * .85, behavior: calme ? "auto" : "smooth" }); }); });
    liste.addEventListener("scroll", etatFl, { passive: true }); apres.push(etatFl); if (win.ResizeObserver) new win.ResizeObserver(etatFl).observe(liste);
    var x0 = null, g0 = 0, tire = false;
    liste.addEventListener("pointerdown", function (ev) { if (edition() || ev.pointerType !== "mouse" || ev.button) return; x0 = ev.clientX; g0 = liste.scrollLeft; tire = false; });
    win.addEventListener("pointermove", function (ev) { if (x0 === null || !r.isConnected) return; if (!tire && Math.abs(ev.clientX - x0) > 6) { tire = true; liste.classList.add("tire"); } if (tire) liste.scrollLeft = g0 - (ev.clientX - x0); });
    win.addEventListener("pointerup", function () { if (x0 === null) return; x0 = null; if (tire) win.setTimeout(function () { liste.classList.remove("tire"); }, 0); });
    liste.addEventListener("dragstart", function (ev) { if (!edition()) ev.preventDefault(); });
  }

  /* ----- l'image d'un grand titre suit la souris ----- */
  if (vue === "gros") lis.forEach(function (li) {
    li.addEventListener("pointermove", function (ev) { if (edition() || ev.pointerType === "touch") return; var q = li.getBoundingClientRect(); li.style.setProperty("--x", Math.round(ev.clientX - q.left) + "px"); li.style.setProperty("--y", Math.round(ev.clientY - q.top) + "px"); });
  });

  /* ----- la frise se remplit à mesure qu'on descend ----- */
  if (vue === "frise") {
    var avance = function () { if (!r.isConnected) { win.removeEventListener("scroll", avance); return; } tous(".mepw-agd-l").forEach(function (l) { var q = l.getBoundingClientRect(); l.style.setProperty("--av", edition() || !q.height ? 0 : Math.max(0, Math.min(1, (win.innerHeight * .62 - q.top) / q.height)).toFixed(3)); }); };
    win.addEventListener("scroll", avance, { passive: true }); apres.push(avance);
  }

  /* ----- les clapets du tableau des départs : ils tournent quand le tableau arrive à l'écran ----- */
  function clapets() {
    var c = []; lis.forEach(function (li, i) { if (!li.hidden) tous(".mepw-cl i", li).forEach(function (e, k) { if (e.textContent) c.push({ e: e, t: e.textContent, de: i * 3 + Math.floor(k / 3), n: 4 + Math.floor(Math.random() * 6) }); }); });
    var A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", tour = 0, h = win.setInterval(function () {
      var reste = false; tour++;
      c.forEach(function (x) { if (tour < x.de) { reste = true; return; } if (tour < x.de + x.n) { x.e.textContent = A.charAt(Math.floor(Math.random() * A.length)); reste = true; } else if (!x.ok) { x.ok = 1; x.e.textContent = x.t; } });
      if (!reste) win.clearInterval(h);
    }, 60);
  }

  /* ----- le bandeau : ses dates se répètent, et le tour se compte en pixels ----- */
  function bandeau() {
    if (vue !== "defile" || !liste || r.hasAttribute("data-fixe")) return;
    tous("[data-copie]").forEach(function (e) { e.remove(); });
    var l = lis.filter(function (li) { return !li.hidden; }), boite = un(".mepw-agd-x").clientWidth, w = 0; if (!l.length || !boite) return;
    l.forEach(function (li) { w += li.getBoundingClientRect().width; }); if (!(w > 0)) return;
    var n = Math.min(12, Math.ceil(boite / w) + 1), k; for (k = 0; k < n; k++) l.forEach(function (li) { var c = li.cloneNode(true); c.setAttribute("data-copie", ""); c.setAttribute("aria-hidden", "true"); tous("a", c).forEach(function (a) { a.tabIndex = -1; }); liste.appendChild(c); });
    liste.style.setProperty("--tour", w + "px"); liste.style.setProperty("--tour-n", w); if (!calme) liste.setAttribute("data-tourne", "");
  }

  /* ----- dans l'éditeur, de « Naviguer » à « Modifier » : ce que le visiteur avait trié se défait ----- */
  var av = edition();
  r.__mwNet = function () {
    if (edition() === av) return; av = !av;
    if (av) { Object.keys(F).forEach(function (k) { delete F[k]; }); etat.n = 0; etat.m = etat.s = ""; tous("input[data-fk],select[data-fk]").forEach(function (b) { b.value = ""; }); marque(); }
    peint(); dessine();
  };
  if (win.MutationObserver) { var ob = new win.MutationObserver(function () { if (r.isConnected) r.__mwNet(); else ob.disconnect(); }); ob.observe(doc.documentElement, { attributes: true, attributeFilter: ["class"] }); }

  r.__mwIci = peint;                   // dans l'éditeur : la date dépliée dans le volet est entourée (agenda-reglages.js)
  peint(); dessine();
  if (r.hasAttribute("data-ouvert")) { var d1 = un(".mepw-ev:not([hidden]) details"); if (d1) d1.open = true; }
  if (vue === "defile") { bandeau(); if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(bandeau); if (win.ResizeObserver) { var large = 0; new win.ResizeObserver(function () { var w = r.clientWidth; if (Math.abs(w - large) > 2) { large = w; bandeau(); } }).observe(r); } }
  if (vue === "departs" && !edition() && !calme && win.IntersectionObserver && !etat.tourne) { etat.tourne = 1; new win.IntersectionObserver(function (l, o) { if (l.some(function (x) { return x.isIntersecting; })) { o.disconnect(); clapets(); } }, { threshold: .2 }).observe(r); }
}
