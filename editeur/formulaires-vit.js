/* Fait vivre, sur le site, les formulaires faits dans le créateur de formulaires (classe « mepw-fx », écrits par formulaires.js) : champs qui
   paraissent selon les réponses, étapes, vérifications, total, curseurs, étoiles, fichiers, envoi et ce qui vient après. Collé par mep.py avant
   vivant.js dans les seules pages qui en ont un ; vivant.js l'appelle. Un formulaire simple n'en a pas besoin.
   Les dates ont leur fichier, formulaires-dates.js, que mep.py colle avant celui-ci quand il en faut : champ[id].__dt est alors leur façon d'être choisies.
   Ses réglages sont dans data-fx, en JSON : { c : { id du champ : { t sorte, n nom dans le mail, si condition, err, mn, mx… } }, b : le comportement }.
   Dans l'éditeur (html.mep-edit), rien ne part, tous les champs se voient et une seule étape à la fois. win.__mepEssai (l'aperçu du créateur) :
   l'envoi est joué, sans rien envoyer. */
function mepFormulaire(f, doc, etat) {
  if (f.__mx) return; f.__mx = 1;
  var win = doc.defaultView, X = {}, t0 = Date.now(), touches = {}, envoye = false, pret = false;
  try { X = JSON.parse(f.getAttribute("data-fx") || "{}"); } catch (e) {}
  var C = X.c || {}, B = X.b || {}, T = X.t || {}, champ = {}, ordre = [];
  var edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
  var tous = function (r, s) { return r ? [].slice.call(r.querySelectorAll(s)) : []; };
  var un = function (s) { return f.querySelector(s); };
  var nu = function (s) { s = String(s == null ? "" : s).trim().toLowerCase(); return s.normalize ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s; };
  var clair = function (s) { try { return decodeURIComponent(win.escape(win.atob(s || ""))); } catch (e) { return ""; } };
  var cle = "mepx:" + (X.id || "") + ":" + win.location.pathname;
  tous(f, ".mepw-ch[data-c]").forEach(function (e) { var id = e.getAttribute("data-c"); champ[id] = e; ordre.push(id); });

  /* ---------- lire les réponses ---------- */
  var cases = function (id) { var l = tous(champ[id], ".mepw-dv"); return l.length ? l : tous(champ[id], "input,select,textarea"); };      // là où est la réponse ; d'une date, elle est dans un champ caché
  var gestes = function (id) { var d = champ[id].__dt; return d ? d.commandes() : cases(id); }, prise = function (id) { var d = champ[id].__dt; return d ? d.prise() : cases(id)[0]; };      // là où l'on agit
  var prend = function (x) { if (x) { try { x.focus({ preventScroll: true }); } catch (e) {} } }, premier = function () { ordre.some(function (id) { var x = champ[id].offsetParent && prise(id); if (x && x.type !== "hidden") prend(x); return x && x.type !== "hidden"; }); };
  var precise = function (x) { var a = x.hasAttribute("data-autre") && x.parentNode.querySelector(".mepw-ai"); return a ? a.value.trim() : ""; };      // ce que le visiteur écrit à côté de « Autre »
  var cochees = function (id, dit) { return cases(id).filter(function (x) { return x.checked; }).map(function (x) { var p = dit && precise(x); return p ? x.value + " : " + p : x.value; }); };
  var efface = function (id) { var e = champ[id]; return !e || e.hasAttribute("data-cache"); };      // un champ que sa condition cache ne répond rien
  function val(id) {
    var t = (C[id] || {}).t, l;
    if (efface(id)) return t === "cases" ? [] : "";
    if (t === "cases") return cochees(id);
    if (/^(radio|note|echelle|images)$/.test(t)) { l = cochees(id); return C[id].pl ? l : l[0] || ""; }
    if (t === "coche" || t === "inter") return cochees(id).length ? "oui" : "";
    if (t === "periode") { l = cases(id).map(function (x) { return x.value; }); return l[0] || l[1] ? l : ""; }
    if (t === "fichier") return fichiers(id).map(function (x) { return x.name; });
    if (t === "total") return String(total(id));
    l = cases(id)[0]; return l ? l.type === "radio" ? cochees(id)[0] || "" : l.value : "";
  }
  var rempli = function (v) { return Array.isArray(v) ? v.some(function (x) { return String(x).trim(); }) : !!String(v).trim(); };
  var nombre = function (v) { v = parseFloat(String(v).replace(/['\u2019\s]/g, "").replace(",", ".")); return isNaN(v) ? 0 : v; };
  var jolie = function (v) { var m = /^(\d{4})-(\d\d)(?:-(\d\d)(?:T(\d\d:\d\d))?)?/.exec(v); return !m ? v : m[3] ? m[3] + "." + m[2] + "." + m[1] + (m[4] ? " à " + m[4] : "") : typeof mepDates === "undefined" ? m[2] + "." + m[1] : mepDates.noms(doc.documentElement.lang).m[+m[2] - 1] + " " + m[1]; };      // 2027-03-05 → 05.03.2027 ; 2027-03 → mars 2027
  function argent(n, dec) { dec = dec == null ? (Math.abs(n - Math.round(n)) < 0.005 ? 0 : 2) : dec; var p = Math.abs(n).toFixed(dec).split("."); return (n < 0 ? "-" : "") + p[0].replace(/\B(?=(\d{3})+$)/g, "'") + (p[1] ? "." + p[1] : ""); }
  function texte(id) {                 // la réponse, telle qu'on la lit dans le mail
    var c = C[id], v = val(id), t = c.t;
    if (!rempli(v)) return "";
    if (/^(radio|cases|images)$/.test(t)) return cochees(id, true).join(", ");
    if (t === "periode") return v[0] && v[1] ? "du " + jolie(v[0]) + " au " + jolie(v[1]) : v[0] ? "dès le " + jolie(v[0]) : "jusqu'au " + jolie(v[1]);
    if (Array.isArray(v)) return v.join(", ");
    if (/^(date|dateheure)$/.test(t)) return jolie(v) + (c.age ? " (" + mepDates.age(v) + " ans)" : "");
    if (t === "note") return v + " / " + (c.mx || 5);
    if (t === "total") return argent(+v, c.dec) + (c.u ? " " + c.u : "");
    if (t === "coche" || t === "inter") return v;
    return String(v).trim() + (c.u && /^(nombre|compteur|curseur)$/.test(t) ? " " + c.u : "");
  }

  /* ---------- le total ---------- */
  function prix(id) {                  // ce que vaut un champ : le prix de ses choix, 1 pour une case cochée, le nombre écrit sinon
    var c = C[id] || {}, v = val(id);
    if (c.px) return [].concat(v).reduce(function (s, x) { return s + (c.px[x] != null ? +c.px[x] : 0); }, 0);
    if (c.t === "coche" || c.t === "inter") return v ? 1 : 0;
    if (c.t === "cases") return v.length;
    return nombre(v);
  }
  function total(id) {
    var c = C[id] || {};
    return (c.l || []).reduce(function (s, r) { return s + (r.c ? prix(r.c) : 1) * (r.p == null ? 1 : +r.p) * (r.x ? prix(r.x) : 1); }, +c.base || 0);
  }

  /* ---------- paraître ou non selon les réponses ---------- */
  function vrai(r) {
    var v = val(r[0]), l = [].concat(v).map(nu), q = nu(r[2]), n = nombre(Array.isArray(v) ? v.length : v), t = (C[r[0]] || {}).t;
    if (r[1] === "r") return rempli(v); if (r[1] === "v") return !rempli(v);
    if (r[1] === "=") return l.indexOf(q) >= 0 && rempli(v); if (r[1] === "!") return l.indexOf(q) < 0;
    if (r[1] === "+") return !!q && l.some(function (x) { return x.indexOf(q) >= 0; });
    if (/^a[<>]$/.test(r[1])) return rempli(v) && typeof mepDates !== "undefined" && (r[1] === "a>" ? mepDates.age(v) >= +r[2] : mepDates.age(v) < +r[2]);      // « a moins de 18 ans »
    if (/^(date|dateheure|heure)$/.test(t)) return rempli(v) && (r[1] === ">" ? String(v) > String(r[2]) : String(v) < String(r[2]));
    return rempli(v) && (r[1] === ">" ? n > nombre(r[2]) : n < nombre(r[2]));
  }
  var tient = function (si) { var l = si.r || [], ok = !l.length || (si.m === "un" ? l.some(vrai) : l.every(vrai)); return si.x ? !ok : ok; };
  function conditions() {
    if (edition()) return;
    for (var tour = 0, change = true; change && tour < 6; tour++) {      // un champ caché peut en cacher d'autres : on repasse tant que quelque chose bouge
      change = false;
      ordre.forEach(function (id) {
        var si = (C[id] || {}).si, e = champ[id]; if (!si) return;
        var oui = tient(si); if (oui === !e.hasAttribute("data-cache")) return;
        change = true;
        if (oui) { e.removeAttribute("data-cache"); e.hidden = false; e.classList.toggle("mepw-arrive", pret); } else { e.setAttribute("data-cache", ""); e.hidden = true; faute(id, ""); }
        tous(e, "input,select,textarea").forEach(function (x) { x.disabled = !oui; });
      });
    }
  }

  /* ---------- vérifier ---------- */
  var MOTS = { req: "Ce champ est à remplir.", choix: "Choisir une réponse.", coche: "Cocher cette case pour continuer.", fichier: "Ajouter un fichier.", mail: "Cette adresse e-mail ne semble pas complète.", tel: "Ce numéro ne semble pas complet.",
    url: "Une adresse commence par https://", nombre: "Écrire un nombre.", min: "Au moins {n}.", max: "Au plus {n}.", court: "Encore {n} caractères au moins.", long: "{n} caractères au plus.", dmin: "Choisir une date dès le {n}.", dmax: "Choisir une date jusqu'au {n}.",
    ordre: "La fin vient avant le début.", moins: "Choisir au moins {n} réponses.", plus: "Choisir au plus {n} réponses.", forme: "Ce n'est pas la forme attendue.", poids: "Ce fichier est trop lourd ({n} Mo au plus).", sorte: "Cette sorte de fichier n'est pas acceptée.", robot: "Ce n'est pas la bonne réponse.", autre: "Écrire votre réponse à côté de « Autre ».",
    dpart: "La date n'est pas complète.", dheure: "Il manque l'heure.", dfaux: "Cette date n'existe pas.", djour: "Ce jour-là n'est pas possible.", agn: "Il faut avoir au moins {n} ans.", agx: "Il faut avoir {n} ans au plus." };
  var mot = function (k, n) { return String(T[k] || MOTS[k]).replace("{n}", n == null ? "" : n); };
  function jour(v) {                   // « auj », « +3 » (dans trois jours) ou une date : 2027-03-05
    var m = /^(?:auj|([+-]\d+))$/.exec(v || ""); if (!m) return v || "";
    var d = new Date(Date.now() + (+m[1] || 0) * 864e5); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function jugeDate(c, l, deb, fin) {  // l : les dates à comparer aux limites ; deb, fin : la première et la dernière
    var borne = function (k, v) { return jour(c[k]).slice(0, v.length); }, m = ""; deb = deb.slice(0, 10); fin = fin.slice(0, 10);
    if (c.min && deb && deb < borne("min", deb)) m = mot("dmin", jolie(borne("min", deb))); else if (c.max && fin && fin > borne("max", fin)) m = mot("dmax", jolie(borne("max", fin)));
    else if (c.d && l.some(function (x) { return x && !mepDates.possible(x, c.d); })) m = mot("djour");
    else if (c.agn && mepDates.age(deb) < +c.agn) m = mot("agn", c.agn); else if (c.agx && mepDates.age(deb) > +c.agx) m = mot("agx", c.agx);
    return m;
  }
  function juge(id) {                  // ce qui ne va pas dans un champ, ou rien
    var c = C[id] || {}, t = c.t, v = val(id), s = Array.isArray(v) ? "" : String(v).trim(), n, e = champ[id], m = "";
    if (efface(id) || /^(titre|par|trait|espace|total|cache)$/.test(t)) return "";
    if (e.__dt && e.__dt.manque()) return c.err || mot(e.__dt.manque());
    if (!rempli(v)) {
      var x0 = cases(id)[0]; if (x0 && x0.validity && x0.validity.badInput) return c.err || mot("nombre");
      return e.hasAttribute("data-oblig") ? c.err || mot(t === "coche" || t === "inter" ? "coche" : t === "fichier" ? "fichier" : /^(radio|cases|note|echelle|images|choix)$/.test(t) ? "choix" : "req") : "";
    }
    if (/^(radio|cases|images)$/.test(t) && e.hasAttribute("data-oblig") && cases(id).some(function (x) { return x.checked && x.hasAttribute("data-autre") && !precise(x); })) m = mot("autre");
    else if (t === "email" && !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z\u00c0-\uffff]{2,}$/i.test(s)) m = mot("mail");
    else if (t === "tel" && (s.replace(/\D/g, "").length < 6 || /[a-z]/i.test(s))) m = mot("tel");
    else if (t === "url" && !/^https?:\/\/[^\s.]+\.\S{2,}$/i.test(s)) m = mot("url");
    else if (/^(nombre|compteur|curseur)$/.test(t)) { n = nombre(s); if (!/\d/.test(s)) m = mot("nombre"); else if (c.min != null && n < +c.min) m = mot("min", c.min); else if (c.max != null && n > +c.max) m = mot("max", c.max); }
    else if (/^(date|dateheure)$/.test(t)) m = jugeDate(c, [s], s, s);
    else if (t === "periode") { if (e.hasAttribute("data-oblig") && !(v[0] && v[1])) m = mot("dpart"); else if (v[0] && v[1] && v[1] < v[0]) m = mot("ordre"); else m = jugeDate(c, v, v[0], v[1]); }
    else if (Array.isArray(v) && t !== "fichier") { if (c.cmin && v.length < +c.cmin) m = mot("moins", c.cmin); else if (c.cmax && v.length > +c.cmax) m = mot("plus", c.cmax); }
    else if (t === "fichier") { var lourd = +c.mo || 8, ok = String(c.ext || "").toLowerCase().split(/[\s,;]+/).filter(Boolean); fichiers(id).forEach(function (x) { if (x.size > lourd * 1048576) m = m || mot("poids", lourd); var b = "." + x.name.split(".").pop().toLowerCase(); if (ok.length && ok.indexOf(b) < 0 && ok.indexOf(b.slice(1)) < 0) m = m || mot("sorte"); }); }
    else if (t === "robot") { if (nu(s) !== nu(clair(c.rep))) m = mot("robot"); }
    if (!m && s && c.mn && s.length < +c.mn) m = mot("court", +c.mn - s.length);
    if (!m && s && c.mx && /^(texte|zone)$/.test(t) && s.length > +c.mx) m = mot("long", c.mx);
    if (!m && s && c.re) { try { if (!new RegExp("^(?:" + c.re + ")$", "i").test(s)) m = mot("forme"); } catch (x) {} }
    return m && (c.err || m);
  }
  function faute(id, m) {
    var e = champ[id], p = e.querySelector(".mepw-mal");
    e.classList.toggle("mepw-faux", !!m);
    gestes(id).forEach(function (x) { if (m) x.setAttribute("aria-invalid", "true"); else x.removeAttribute("aria-invalid"); });
    if (!m) { if (p) p.remove(); return; }
    if (!p) { p = doc.createElement("small"); p.className = "mepw-mal"; p.setAttribute("role", "alert"); e.appendChild(p); }
    p.textContent = m;
  }
  function verifie(id, montre) {       // rend vrai si le champ est bon ; montre : écrire ce qui ne va pas, sinon seulement l'effacer
    var m = juge(id), e = champ[id];
    if (!m) faute(id, ""); else if (montre) faute(id, m);
    e.classList.toggle("mepw-juste", !m && !!touches[id] && rempli(val(id)));
    return !m;
  }

  /* ---------- les champs qui ont une vie à eux ---------- */
  var reserve = {};                    // les fichiers choisis, champ par champ : on peut en ajouter et en retirer
  function fichiers(id) { return reserve[id] || []; }
  function listeFichiers(id) {
    var L = champ[id].querySelector(".mepw-fic-l"); if (!L) return;
    L.innerHTML = "";
    fichiers(id).forEach(function (x, i) {
      var li = doc.createElement("li"), s = doc.createElement("span"), b = doc.createElement("button");
      s.textContent = x.name + " (" + (x.size > 1048576 ? (x.size / 1048576).toFixed(1).replace(".", ",") + " Mo" : Math.max(1, Math.round(x.size / 1024)) + " Ko") + ")";
      b.type = "button"; b.textContent = "\u00d7"; b.setAttribute("aria-label", "Retirer " + x.name);
      b.addEventListener("click", function () { reserve[id].splice(i, 1); listeFichiers(id); apres(id); });
      li.appendChild(s); li.appendChild(b); L.appendChild(li);
    });
  }
  ordre.forEach(function (id) {
    var e = champ[id], c = C[id] || {}, t = c.t;
    if (t === "curseur") {
      var r = e.querySelector("input"), o = e.querySelector("output");
      e.__mx = function () { var p = (r.value - r.min) / ((r.max - r.min) || 1); r.style.setProperty("--p", p); e.style.setProperty("--p", p); if (o) o.textContent = r.value + (c.u ? " " + c.u : ""); };
    } else if (t === "compteur") {
      var q = e.querySelector("input");
      tous(e, "button[data-n]").forEach(function (b) {
        b.addEventListener("click", function () {
          if (edition()) return;
          var pas = +q.step || 1, v = (q.value === "" ? (c.min != null ? +c.min - (b.getAttribute("data-n") > 0 ? pas : 0) : 0) : nombre(q.value)) + pas * b.getAttribute("data-n");
          if (c.min != null) v = Math.max(+c.min, v); if (c.max != null) v = Math.min(+c.max, v);
          q.value = Math.round(v * 1e6) / 1e6; touches[id] = 1; apres(id);
        });
      });
      e.__mx = function () { var v = nombre(q.value); tous(e, "button[data-n]").forEach(function (b) { b.disabled = b.getAttribute("data-n") > 0 ? c.max != null && v >= +c.max : c.min != null && q.value !== "" && v <= +c.min; }); };
    } else if (t === "note") {
      var ls = tous(e, "label"), allume = function (n) { ls.forEach(function (l, i) { l.classList.toggle("on", i < n); }); }, choisi = function () { var v = cochees(id)[0]; return v ? +v : 0; };
      ls.forEach(function (l, i) {
        l.addEventListener("mouseenter", function () { if (!edition()) allume(i + 1); });
        l.addEventListener("click", function (ev) { var x = l.querySelector("input"); if (x && x.checked && ev.target === x && e.__n === i + 1 && !e.hasAttribute("data-oblig")) { x.checked = false; e.__n = 0; apres(id); } else if (ev.target === x) e.__n = i + 1; });      // un second clic sur la même étoile la retire
      });
      e.addEventListener("mouseleave", function () { allume(choisi()); });
      e.__mx = function () { allume(choisi()); };
    } else if (t === "fichier") {
      var zone = e.querySelector(".mepw-fic"), ch = e.querySelector("input"), prend = function (l) {
        if (edition()) return;
        reserve[id] = c.pl ? fichiers(id).concat([].slice.call(l)).slice(0, 10) : [].slice.call(l, 0, 1);
        ch.value = ""; touches[id] = 1; listeFichiers(id); verifie(id, true); apres(id);
      };
      ch.addEventListener("change", function () { if (ch.files && ch.files.length) prend(ch.files); });
      ["dragenter", "dragover"].forEach(function (n) { zone.addEventListener(n, function (ev) { ev.preventDefault(); zone.classList.add("ici"); }); });
      ["dragleave", "drop"].forEach(function (n) { zone.addEventListener(n, function (ev) { ev.preventDefault(); zone.classList.remove("ici"); if (n === "drop" && ev.dataTransfer && ev.dataTransfer.files.length) prend(ev.dataTransfer.files); }); });
    } else if (t === "total") {
      var s = e.querySelector("output"); e.__mx = function () { s.textContent = argent(total(id), c.dec) + (c.u ? " " + c.u : ""); };
    } else if (e.hasAttribute("data-dt") && e.getAttribute("data-dt") !== "natif" && typeof mepDates !== "undefined") {
      e.__dt = mepDates.vit({ e: e, c: c, doc: doc, win: win, edition: edition, jour: jour, mot: function (k) { return T[k]; }, libre: function () { return !!win.__mepEssai || edition(); }, bouge: function () { try { f.dispatchEvent(new win.CustomEvent("mepw-bouge")); } catch (x) {} },
        change: function () { if (pret) { if (!touches[id]) touches[id] = 1; apres(id); } }, fini: function () { if (!edition() && touches[id]) { touches[id] = 2; if (B.qd) verifie(id, true); } } });
      e.__mx = function () { e.__dt.relit(); };
    } else if (/^(date|dateheure|periode)$/.test(t)) {
      cases(id).forEach(function (x) { ["min", "max"].forEach(function (k) { if (c[k]) x.setAttribute(k, jour(c[k]) + (t === "dateheure" ? k === "min" ? "T00:00" : "T23:59" : "")); }); });
    } else if (t === "zone" && c.gr) {
      var z = e.querySelector("textarea"); e.__mx = function () { z.style.height = "auto"; if (z.scrollHeight) z.style.height = z.scrollHeight + 2 + "px"; };
      if (win.ResizeObserver) { var larg = 0; new win.ResizeObserver(function () { var l = z.offsetWidth; if (l !== larg) { larg = l; if (l) e.__mx(); } }).observe(z); }      // un onglet qui s'ouvre, une étape, une page plus étroite : les lignes ne sont plus les mêmes
    } else if (t === "cache") {
      var h = cases(id)[0]; if (h && c.de === "page") h.value = win.location.href.split("#")[0]; else if (h && c.de === "param") h.value = parametre(c.cle) || h.value; else if (h && c.de === "venu") h.value = doc.referrer || "";
    }
    var cpt = e.querySelector(".mepw-cpt"); if (cpt) e.__cpt = function () { var n = (cases(id)[0].value || "").length; cpt.textContent = c.mx ? n + " / " + c.mx : n + (n > 1 ? " caractères" : " caractère"); cpt.classList.toggle("trop", !!c.mx && n > +c.mx); };
  });
  function parametre(k) {              // ce que dit l'adresse de la page : contact.html?sujet=Atelier
    var r = ""; k = nu(k).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    win.location.search.slice(1).split("&").forEach(function (p) { var i = p.indexOf("="); if (i < 0) return; var n = ""; try { n = decodeURIComponent(p.slice(0, i).replace(/\+/g, " ")); if (nu(n).replace(/[^a-z0-9]+/g, "-") === k) r = decodeURIComponent(p.slice(i + 1).replace(/\+/g, " ")); } catch (e) {} });
    return r;
  }
  function etats() {                   // ce qui se voit d'un champ selon ce qu'il contient
    ordre.forEach(function (id) {
      var e = champ[id]; if (e.__mx) e.__mx(); if (e.__cpt) e.__cpt();
      e.classList.toggle("mepw-plein", /^(titre|par|trait|espace)$/.test((C[id] || {}).t) ? false : rempli(val(id)));
    });
    if (B.blo) { var bt = un('.mepw-form-pied [type="submit"]'), ok = edition() || ordre.every(function (id) { return !juge(id); }); if (bt && !f.__part) bt.disabled = !ok; }
  }
  function apres(id) {                 // une réponse vient de changer
    conditions(); etats();
    if (id && (champ[id].classList.contains("mepw-faux") || (B.qd === "tape" && touches[id] === 2))) verifie(id, true); else if (id && X.ju) verifie(id, false);
    brouillon(); entetePas();
  }
  tous(f, ".mepw-ai").forEach(function (a) {
    var q = a.parentNode.querySelector("[data-autre]");
    a.addEventListener("input", function () { if (a.value.trim()) q.checked = true; });
    q.addEventListener("click", function (ev) { if (q.checked && ev.detail && !edition()) a.focus(); });
  });
  var chezQui = function (ev) { var e = ev.target.closest && ev.target.closest(".mepw-ch[data-c]"); return e && e.getAttribute("data-c"); };
  ["input", "change"].forEach(function (n) { f.addEventListener(n, function (ev) { var id = chezQui(ev); if (!id || edition()) return; if (!touches[id]) touches[id] = 1; var t = (C[id] || {}).t; if (n === "change" && /^(radio|cases|choix|images|echelle|note|coche|inter)$/.test(t) && B.qd) verifie(id, true); apres(id); }); });
  f.addEventListener("focusout", function (ev) {
    var id = chezQui(ev); if (!id || edition() || !touches[id]) return;
    if (champ[id].__ouvert || (ev.relatedTarget && champ[id].contains(ev.relatedTarget))) return;      // le calendrier est ouvert : on n'a pas quitté le champ
    touches[id] = 2; if (B.qd) verifie(id, true);
  });
  f.addEventListener("keydown", function (ev) { if (ev.key === "Enter" && B.ent && ev.target.tagName === "INPUT" && !/^(submit|button)$/.test(ev.target.type)) ev.preventDefault(); });

  /* ---------- les étapes ---------- */
  var pas = tous(f, ".mepw-pas"), entete = un(".mepw-pas-h"), ici = Math.min(etat && etat.pas || 0, Math.max(0, pas.length - 1));
  var auPas = function (k) { return pas[k] ? tous(pas[k], ".mepw-ch[data-c]").map(function (e) { return e.getAttribute("data-c"); }) : ordre; };
  var saute = function (k) { if (edition() || !pas[k]) return false; var si = (X.e || [])[k]; if (si && si.r && !tient(si)) return true; if (pas[k].classList.contains("mepw-recap")) return false; var l = auPas(k); return l.length > 0 && l.every(efface); };      // une étape dont tous les champs sont cachés se saute
  var suivant = function (k, d) { k += d; while (k >= 0 && k < pas.length && saute(k)) k += d; return k; };
  function entetePas() {
    if (!pas.length) return;
    var vus = pas.map(function (p, k) { return k; }).filter(function (k) { return !saute(k); }), rang = vus.indexOf(ici), fin = suivant(ici, 1) >= pas.length;
    if (entete) {
      tous(entete, "li").forEach(function (li, k) { li.hidden = vus.indexOf(k) < 0; li.classList.toggle("ici", k === ici); li.classList.toggle("fait", k < ici); var i = li.querySelector("i"); if (i && !i.hasAttribute("data-fixe")) i.textContent = vus.indexOf(k) + 1; });
      entete.style.setProperty("--p", vus.length > 1 ? rang / (vus.length - 1) : 1); entete.style.setProperty("--q", (rang + 1) / vus.length);
      var n = entete.querySelector(".mepw-pas-n"); if (n) n.textContent = (B.ptx || "Étape {n} sur {t}").replace("{n}", rang + 1).replace("{t}", vus.length);
    }
    tous(f, ".mepw-form-pied [data-va]").forEach(function (b) { b.hidden = b.getAttribute("data-va") < 0 ? suivant(ici, -1) < 0 : fin; });
    var s = un('.mepw-form-pied [type="submit"]'); if (s) s.hidden = !fin;
  }
  function recap() {
    var d = un(".mepw-recap dl"); if (!d) return;
    d.innerHTML = "";
    ordre.forEach(function (id) {
      var v = edition() ? texte(id) || "…" : texte(id); if (!v || !(C[id] || {}).n || /^(cache|robot|titre|par|trait|espace)$/.test(C[id].t)) return;
      var a = doc.createElement("dt"), b = doc.createElement("dd"); a.textContent = C[id].n; b.textContent = v; d.appendChild(a); d.appendChild(b);
      if (edition()) return;
      var k = pas.findIndex(function (p) { return p.contains(champ[id]); }), m = doc.createElement("button"); m.type = "button"; m.textContent = T.modif || "Modifier"; m.addEventListener("click", function () { va(k); prend(prise(id)); }); b.appendChild(doc.createTextNode(" ")); b.appendChild(m);
    });
  }
  function va(k, doux) {
    if (!pas.length) return;
    k = Math.max(0, Math.min(pas.length - 1, k)); ici = k; if (etat) etat.pas = k;
    pas.forEach(function (p, j) { p.hidden = j !== k; });
    if (pas[k].classList.contains("mepw-recap")) recap();
    entetePas();
    if (doux) return;
    f.setAttribute("data-bouge", "");
    var r = f.getBoundingClientRect(); if (r.top < 0 || r.top > win.innerHeight * 0.7) win.scrollTo({ top: win.pageYOffset + r.top - 90, behavior: "smooth" });      // la nouvelle étape se lit depuis son début
    var t = pas[k].querySelector(".mepw-pas-t") || pas[k]; t.setAttribute("tabindex", "-1"); try { t.focus({ preventScroll: true }); } catch (e) {}
  }
  function bons(l) {                   // vérifie ces champs ; le premier qui ne va pas prend la main
    var mal = l.filter(function (id) { touches[id] = 2; return !verifie(id, true); });
    if (!mal.length) return true;
    f.classList.remove("mepw-secoue"); f.getBoundingClientRect(); f.classList.add("mepw-secoue");
    if (B.cur !== 0) { var e = champ[mal[0]], r = e.getBoundingClientRect(); if (r.top < 60 || r.bottom > win.innerHeight) win.scrollTo({ top: win.pageYOffset + r.top - 120, behavior: "smooth" }); prend(prise(mal[0])); }
    return false;
  }
  tous(f, ".mepw-form-pied [data-va]").forEach(function (b) { b.addEventListener("click", function () { if (edition()) return; var d = +b.getAttribute("data-va"); if (d > 0 && !bons(auPas(ici))) return; var k = suivant(ici, d); if (k >= 0 && k < pas.length) va(k); }); });
  if (entete) tous(entete, "li").forEach(function (li, k) { li.addEventListener("click", function () { if (edition() || k === ici || (!B.lib && k > ici)) return; if (k > ici && !bons(auPas(ici))) return; va(k); }); });

  /* ---------- ce que le visiteur a commencé, l'adresse de la page ---------- */
  function memoire(k, v) { try { if (v === undefined) return win.localStorage.getItem(k); if (v === null) win.localStorage.removeItem(k); else win.localStorage.setItem(k, v); } catch (e) {} return null; }
  var aGarder = function (id) { return !/^(cache|robot|fichier|total|titre|par|trait|espace)$/.test((C[id] || {}).t); };
  var attente = 0;
  function brouillon() {               // gardé dans le navigateur du visiteur, et nulle part ailleurs
    if (!B.bro || edition() || win.__mepEssai || envoye) return;
    win.clearTimeout(attente); attente = win.setTimeout(function () {
      var o = {}; ordre.forEach(function (id) { if (!aGarder(id)) return; var v = cases(id).map(function (x) { return /^(checkbox|radio)$/.test(x.type) ? (x.checked ? 1 : 0) : x.value; }); if (v.some(Boolean)) o[id] = v; });
      memoire(cle, Object.keys(o).length ? JSON.stringify({ q: Date.now(), v: o }) : null);
    }, 400);
  }
  function met(id, v) {                // écrit une réponse venue d'ailleurs
    var t = (C[id] || {}).t, l = cases(id);
    if (/^(radio|cases|images|note|echelle|coche|inter)$/.test(t)) { var q = String(v).split(/\s*[|;]\s*/).map(nu); l.forEach(function (x) { x.checked = t === "coche" || t === "inter" ? /^(1|oui|on|true)$/.test(nu(v)) : q.indexOf(nu(x.value)) >= 0; }); }
    else if (t === "choix") { tous(champ[id], "option").forEach(function (o) { if (nu(o.value) === nu(v) && o.value) l[0].value = o.value; }); }
    else if (t === "heure" && l[0] && l[0].type === "radio") l.forEach(function (x) { x.checked = x.value === v; });
    else if (/^(date|dateheure|periode)$/.test(t)) { var h = /(?:T|\s|à)(\d\d?)[:hH](\d\d)/.exec(v); q = t === "periode" ? String(v).split(/\s*(?:[|;]|\bau\b|→)\s*/) : [v]; l.forEach(function (x, i) { var w = q[i] || ""; x.value = typeof mepDates === "undefined" ? w : (w = mepDates.lit(w.replace(/(?:T|\s|à)+\d\d?[:hH]\d\d.*$/, ""), (C[id] || {}).d)) && t === "dateheure" && h ? w + "T" + ("0" + h[1]).slice(-2) + ":" + h[2] : w; }); }
    else if (l[0] && t !== "fichier") l[0].value = v;
  }
  if (!edition()) {
    if (B.bro && !win.__mepEssai) { var g = null; try { g = JSON.parse(memoire(cle)); } catch (e) {} if (g && g.v && Date.now() - g.q < 30 * 864e5) ordre.forEach(function (id) { var v = g.v[id]; if (v && aGarder(id)) cases(id).forEach(function (x, i) { if (v[i] == null) return; if (/^(checkbox|radio)$/.test(x.type)) x.checked = !!v[i]; else x.value = v[i]; }); }); }
    if (B.pre) ordre.forEach(function (id) { var c = C[id] || {}, v = aGarder(id) && (parametre(c.n) || parametre(id)); if (v) met(id, v); });
  }

  /* ---------- envoyer ---------- */
  var P = un(".mepw-form-etat"), OK = un(".mepw-ok");
  var dit = function (t, mal) { if (P) { P.textContent = t; P.classList.toggle("mal", !!mal); P.classList.toggle("bien", !!t && !mal && envoye); } };
  function reponses() { var l = []; ordre.forEach(function (id) { var c = C[id] || {}, v = c.n && c.t !== "robot" ? texte(id) : ""; if (v) l.push([c.n, v]); }); return l; }
  function rempl(t) { return String(t || "").replace(/\{([^{}]{1,80})\}/g, function (m, k) { var r = ""; ordre.forEach(function (id) { if (!r && C[id] && nu(C[id].n) === nu(k)) r = texte(id); }); return r || ""; }).replace(/\s{2,}/g, " ").trim(); }      // « Réservation de {Nom} »
  function pour() {                    // à qui part le message : selon une réponse, sinon l'adresse du formulaire
    var r = B.rt, v = r && [].concat(val(r.c)).map(nu), a = ""; if (r && r.l) r.l.forEach(function (x) { if (!a && v.indexOf(nu(x[0])) >= 0) a = clair(x[1]); });
    return a || clair(f.getAttribute("data-m"));
  }
  function lit(x) { return new win.Promise(function (ok, non) { var r = new win.FileReader(); r.onload = function () { ok({ nom: x.name, type: x.type || "application/octet-stream", data: String(r.result).split(",")[1] || "" }); }; r.onerror = non; r.readAsDataURL(x); }); }
  function mailVisiteur() {            // l'adresse de la personne qui répond : celle du champ choisi, sinon du premier champ « Adresse e-mail » rempli
    var a = B.rep ? texte(B.rep) : ""; ordre.forEach(function (id) { if (!a && (C[id] || {}).t === "email") a = texte(id); }); return a;
  }
  function bruts() {                   // ses choix, ses dates et ses nombres, tels quels : le script ne les reprend dans un mail au visiteur qu'après les avoir comparés à ce que propose le formulaire publié
    var o = {}; ordre.forEach(function (id) { var v; if (/^(choix|radio|cases|images|note|echelle|nombre|compteur|curseur|total|date|dateheure|heure|periode|coche|inter)$/.test((C[id] || {}).t)) { v = val(id); if (rempli(v)) o[id] = v; } }); return o;
  }
  function confettis(voir) {           // voir : le bouton « Voir » du créateur
    if (!B.fete || (!voir && win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var c = doc.createElement("canvas"), r = f.getBoundingClientRect(), g, l = [], co = String(B.fete).split(","), deb = 0, sorte = B.fs || "", n = sorte === "ballon" ? 26 : sorte === "ruban" ? 50 : 90, dure = sorte === "ballon" ? 3600 : 2400;
    c.style.cssText = "position:fixed;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2147483600"; c.width = win.innerWidth; c.height = win.innerHeight; doc.body.appendChild(c); g = c.getContext("2d");
    var trace = { etoile: function (p) { for (var i = 0; i < 10; i++) { var a = i * Math.PI / 5 - 1.57, q = p.w * (i % 2 ? 0.45 : 1); g[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } },
      coeur: function (p) { var w = p.w; g.moveTo(0, w); g.bezierCurveTo(-w * 1.9, -w * 0.3, -w * 0.9, -w * 1.5, 0, -w * 0.5); g.bezierCurveTo(w * 0.9, -w * 1.5, w * 1.9, -w * 0.3, 0, w); },
      bulle: function (p) { g.arc(0, 0, p.w * 0.9, 0, 7); }, ballon: function (p) { var w = p.w * 1.9; g.ellipse(0, 0, w, w * 1.22, 0, 0, 7); g.moveTo(0, w * 1.2); g.lineTo(-w * 0.2, w * 1.42); g.lineTo(w * 0.2, w * 1.42); },
      ruban: function (p) { g.moveTo(-p.w * 2, 0); g.bezierCurveTo(-p.w, -p.w * 1.6, p.w * 0.6, p.w * 1.8, p.w * 2, 0); g.lineTo(p.w * 2, p.h * 0.6); g.bezierCurveTo(p.w * 0.6, p.w * 1.8 + p.h * 0.6, -p.w, -p.w * 1.6 + p.h * 0.6, -p.w * 2, p.h * 0.6); } }[sorte];
    for (var i = 0; i < n; i++) l.push(sorte === "ballon" ? { x: Math.random() * c.width, y: c.height + 30 + Math.random() * c.height * 0.5, a: (Math.random() - 0.5) * 0.8, b: -4 - Math.random() * 4, r: 0, v: 0, w: 9 + Math.random() * 7, h: 5, c: co[i % co.length], p: 0 } : { x: r.left + r.width / 2, y: Math.min(win.innerHeight - 40, Math.max(60, r.top + r.height / 2)), a: (Math.random() - 0.5) * 11, b: -5 - Math.random() * 9, r: Math.random() * 6, v: (Math.random() - 0.5) * 0.4, w: 5 + Math.random() * 8, h: 3 + Math.random() * 5, c: co[i % co.length], p: Math.random() * 6 - 3 });
    win.requestAnimationFrame(function tour(t) {
      deb = deb || t; g.clearRect(0, 0, c.width, c.height);
      l.forEach(function (p) { p.x += p.a; p.y += p.b; if (sorte !== "ballon") p.b += 0.28; p.a *= 0.985; p.r += p.v; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.globalAlpha = Math.max(0, 1 - (t - deb) / dure); g.fillStyle = p.c; g.beginPath(); if (trace) trace(p); else { g.moveTo(-p.w / 2, -p.h / 2); g.lineTo(p.w / 2, -p.h / 2 + p.p); g.lineTo(p.w / 2 - 2, p.h / 2); g.lineTo(-p.w / 2 + 2, p.h / 2 + p.p / 2); } g.fill(); g.restore(); });      // à défaut de dessin, des bouts de papier aux bords tordus
      if (t - deb < dure) win.requestAnimationFrame(tour); else c.remove();
    });
  }
  function fini(t, dabord) {           // c'est parti : ce que voit le visiteur ensuite (dabord : des mots qui passent avant ceux du formulaire)
    envoye = true; memoire(cle, null); if (B.un && !win.__mepEssai) memoire(cle + ":un", "1");
    var nom = reponses();              // avant de vider : les mots de la confirmation peuvent citer une réponse
    if (OK) { tous(OK, "[data-mot]").forEach(function (e) { e.textContent = rempl(e.getAttribute("data-mot")); }); if (dabord) un(".mepw-ok-x").textContent = dabord; }
    var phrase = rempl(dabord || f.getAttribute("data-merci") || t);
    if (B.vide !== 0) remet();
    confettis();
    try { f.dispatchEvent(new win.CustomEvent("mepw-envoye", { bubbles: true, detail: nom })); } catch (e) {}
    if (B.ap === "page" && B.url && !win.__mepEssai) { win.location.href = B.url; return; }
    if (B.ap === "fen" && B.fen && !win.__mepEssai) { var a = doc.createElement("a"); a.href = "#mep-fen-" + B.fen; a.hidden = true; f.appendChild(a); a.click(); a.remove(); dit(""); return; }
    if (B.ap === "place" && OK) { var h = f.offsetHeight; f.classList.add("mepw-fait"); OK.hidden = false; if (B.gh) f.style.minHeight = h + "px"; OK.setAttribute("tabindex", "-1"); try { OK.focus({ preventScroll: true }); } catch (e) {} var r = f.getBoundingClientRect(); if (r.top < 0) win.scrollTo({ top: win.pageYOffset + r.top - 90, behavior: "smooth" }); return; }
    dit(win.__mepEssai && B.ap === "page" ? "(Le visiteur va maintenant à la page " + B.url + ")" : win.__mepEssai && B.ap === "fen" ? "(La fenêtre choisie s'ouvre)" : phrase);
  }
  function remet() {                   // le formulaire, comme au premier jour
    f.reset(); reserve = {}; touches = {}; ordre.forEach(function (id) { faute(id, ""); champ[id].classList.remove("mepw-juste"); champ[id].__n = 0; if (champ[id].__dt) champ[id].__dt.remet(); if (C[id] && C[id].t === "fichier") listeFichiers(id); });
    conditions(); etats(); if (pas.length) va(0, true);
  }
  var encore = un(".mepw-ok [data-encore]"); if (encore) encore.addEventListener("click", function () { if (edition()) return; envoye = false; t0 = Date.now(); f.classList.remove("mepw-fait"); OK.hidden = true; f.style.minHeight = ""; dit(""); remet(); premier(); });
  var vider = un("[data-raz]"); if (vider) vider.addEventListener("click", function () { if (edition()) return; remet(); dit(""); memoire(cle, null); premier(); });
  /* Un autre module de l'appli peut prendre l'envoi à son compte (les réservations) : data-envoi porte son nom, et window.mepEnvois[nom] = { pret, envoie }.
     pret(f, o) est appelé à l'ouverture, envoie(f, o) à l'envoi ; il rend une promesse : tenue avec { texte }, le formulaire fait la suite choisie ; rejetée avec { dit },
     le visiteur lit ces mots. o : ses réglages, les réponses, valeur(id du champ), et maj() à appeler quand il a changé un champ lui-même. */
  var ailleurs = (win.mepEnvois || {})[f.getAttribute("data-envoi")];
  function outils(objet, l) { return { reglages: B.env || {}, reponses: l || reponses(), valeur: val, objet: objet || "", page: win.location.href, edition: edition(), essai: !!win.__mepEssai, maj: function () { conditions(); etats(); } }; }
  function part() {
    var bt = un('.mepw-form-pied [type="submit"]'), mode = f.getAttribute("data-envoi"), objet = rempl(f.getAttribute("data-objet")) || "Message depuis le site", l = reponses(), fics = [], F = doc.querySelector("script[data-formulaires]"), direct = F && F.getAttribute("data-envoi"), m = pour() || (F && F.getAttribute("data-mail")) || "";
    ordre.forEach(function (id) { if (!efface(id)) fics = fics.concat(fichiers(id)); });
    var occupe = function (oui) { f.__part = oui; if (bt) { bt.disabled = oui; bt.classList.toggle("mepw-part", oui); } };
    var rate = function () { occupe(false); dit(f.getAttribute("data-erreur") || "Le message n'a pas pu partir. Merci de réessayer" + (m && mode !== "service" ? ", ou d'écrire à " + m : "") + ".", true); };
    dit(f.getAttribute("data-attente") || "Envoi en cours…"); occupe(true);
    if (win.__mepEssai) { f.__mxEnvoi = { objet: objet, a: m, fichiers: fics.map(function (x) { return x.name; }), visiteur: mailVisiteur(), bruts: bruts() }; win.setTimeout(function () { if (win.__mepEssai.rate) return rate(); occupe(false); fini("Merci, votre message est bien parti."); }, 900); return; }
    if (ailleurs && ailleurs.envoie) {
      win.Promise.resolve().then(function () { return ailleurs.envoie(f, outils(objet, l)); }).then(function (r) { occupe(false); fini("Merci, c'est bien enregistré.", r && r.texte); })["catch"](function (e) { if (e && e.dit) { occupe(false); dit(e.dit, true); } else rate(); });
      return;
    }
    if (mode === "service") {
      var u = f.getAttribute("action"), opaque = /^https:\/\/script\.google\.com\//.test(u), d = new win.FormData(); d.append("_subject", objet); l.forEach(function (x) { d.append(x[0], x[1]); });
      ordre.forEach(function (id) { if (!efface(id)) fichiers(id).forEach(function (x) { d.append(C[id].n || "Fichier", x, x.name); }); });
      win.fetch(u, { method: "POST", body: d, headers: opaque ? {} : { Accept: "application/json" }, mode: opaque ? "no-cors" : "cors" }).then(function (r) { if (!opaque && !r.ok) throw new Error(r.status); occupe(false); fini("Merci, votre message est bien parti."); })["catch"](rate);
      return;
    }
    if (direct) {
      var poids = fics.reduce(function (s, x) { return s + x.size; }, 0); if (poids > 18 * 1048576) { occupe(false); dit(mot("poids", 18), true); return; }
      win.Promise.all(fics.map(lit)).then(function (L) {
        return win.fetch(direct, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ formulaire: "atelier", form: B.ar || B.fi ? X.id : undefined, nom: X.n || "", objet: objet, entier: /\{/.test(f.getAttribute("data-objet") || "") ? 1 : 0, a: m, page: win.location.href, champs: l, fichiers: L, repondre: mailVisiteur(), bruts: B.ar ? bruts() : undefined }) });
      }).then(function (r) { return r.json(); }).then(function (r) { if (!r || !r.ok) throw new Error("refus"); occupe(false); fini("Merci, votre message est bien parti."); })["catch"](rate);
      return;
    }
    occupe(false);
    var corps = l.map(function (x) { return x[0] + " : " + (/\n/.test(x[1]) ? "\n" + x[1] + "\n" : x[1]); }).join("\n"); if (fics.length) corps += "\n\n(Fichiers à joindre à ce mail : " + fics.map(function (x) { return x.name; }).join(", ") + ")";
    win.location.href = "mailto:" + m + "?subject=" + encodeURIComponent(objet) + "&body=" + encodeURIComponent(corps);
    fini("Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer.");
  }
  f.noValidate = true;
  f.addEventListener("submit", function (ev) {
    ev.preventDefault();
    if (edition() || f.__part) return;
    var miel = un(".mepw-miel"); if (miel && miel.value) return;      // un robot a rempli la case cachée
    if (pas.length && suivant(ici, 1) < pas.length) { var b = un('.mepw-form-pied [data-va="1"]'); if (b) b.click(); return; }      // « Entrée » au milieu des étapes : la suivante
    if (pas.length && !pas.every(function (p, k) { if (saute(k) || p.classList.contains("mepw-recap")) return true; var l = auPas(k); if (l.every(function (id) { return !juge(id); })) return true; if (k !== ici) va(k, true); bons(l); return false; })) return;
    if (!pas.length && !bons(ordre)) return;
    if (B.del && Date.now() - t0 < B.del * 1000) { dit(T.vite || "C'est un peu rapide : attendre un instant, puis réessayer.", true); return; }      // personne ne remplit un formulaire en deux secondes
    part();
  });

  /* ---------- ouvert, fermé, déjà répondu ---------- */
  function ferme() {
    if (edition()) return "";
    var d = new Date(), p = function (n) { return ("0" + n).slice(-2); }, ici_ = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "T" + p(d.getHours()) + ":" + p(d.getMinutes());
    if (B.de && ici_ < B.de) return B.avant || "Ce formulaire ouvre le " + jolie(B.de) + ".";
    if (B.au && ici_ > B.au) return B.apres || "Ce formulaire est fermé.";
    if (B.un && !win.__mepEssai && memoire(cle + ":un")) return B.deja || "Vous avez déjà répondu. Merci !";
    return "";
  }
  var clos = ferme(); if (clos) { f.classList.add("mepw-clos"); dit(clos); return; }
  conditions(); etats(); if (pas.length) va(ici, true);
  if (ailleurs && ailleurs.pret) { try { ailleurs.pret(f, outils()); } catch (e) {} }
  pret = true;
  f.__mxMode = function () {           // l'éditeur passe de « Modifier » à « Naviguer », ou en revient : le formulaire repart de zéro, comme chez le visiteur ou tout entier
    var c = edition() ? "" : ferme(); envoye = false; t0 = Date.now(); f.classList.remove("mepw-fait"); if (OK) OK.hidden = true; f.style.minHeight = ""; f.classList.toggle("mepw-clos", !!c); remet(); dit(c);
    if (edition()) ordre.forEach(function (id) { var e = champ[id]; if (!e.hasAttribute("data-cache")) return; e.removeAttribute("data-cache"); e.hidden = false; tous(e, "input,select,textarea").forEach(function (x) { x.disabled = false; }); });
  };
  f.__mxVoir = function (k) { if (pas.length) va(k, true); };      // le créateur montre l'étape du champ choisi
  f.__mxFete = function () { confettis(1); };
  f.__mxCal = function (id) { var l = ordre.filter(function (x) { return champ[x].__dt; }); l.forEach(function (x) { champ[x].__dt.voir(false); }); l = id == null ? [] : l.filter(function (x) { return champ[x].offsetParent; }); return (l.indexOf(id) >= 0 ? [id] : []).concat(l).some(function (x) { return champ[x].__dt.voir(true); }); };      // le créateur montre un calendrier ouvert, celui de ce champ d'abord ; null : aucun
  f.__mxFaute = function () { ordre.forEach(function (id) { if (champ[id].hasAttribute("data-oblig") || (C[id] || {}).t === "email") faute(id, (C[id] || {}).err || juge(id) || mot("req")); }); };
  if (!edition() && !win.__mepEssai) win.addEventListener("pageshow", function () { conditions(); etats(); });      // le navigateur a remis les réponses d'avant (retour en arrière)
}
