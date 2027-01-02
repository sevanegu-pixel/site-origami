/* Les dates des formulaires du créateur : d'autres façons de les choisir que celle du navigateur, où l'on remonte mois par mois. Trois listes, des
   molettes, une date à écrire, un calendrier où l'année se choisit d'un clic, les prochains jours en étiquettes. Collé par mep.py avant
   formulaires-vit.js dans les seules pages qui en ont besoin (« mepw-dt » dans leur html : la classe de ces champs-là, data-dt dit leur façon) ;
   formulaires-vit.js appelle mepDates.vit pour chacun.
   La vraie réponse (1997-01-24 ; 1997-01 ou 1997 quand on ne demande pas le jour) tient dans un champ caché, .mepw-dv : deux pour une période. Ce que
   voit le visiteur l'écrit et la relit ; conditions, vérifications, brouillon et envoi ne connaissent qu'elle.
   Réglages du champ (data-fx, d) : s la façon, u l'usage (naissance, venir, passe), p la précision (m, a), f ce qui sépare, m les mois (c courts, n en chiffres),
   n combien de jours, j les jours de la semaine possibles (« 12345 »), z les dates fermées, w deux mois, r les raccourcis, t celui du téléphone, l la
   semaine commence le dimanche, i les lettres des jours, o une forme dessinée autour du calendrier.
   formulaires.js se sert de mepDates.calendrier pour montrer un calendrier dans l'éditeur. */
var mepDates = (function () {
  var MOIS = "janvier février mars avril mai juin juillet août septembre octobre novembre décembre".split(" "), BREFS = "janv. févr. mars avril mai juin juil. août sept. oct. nov. déc.".split(" "), JOURS = "lundi mardi mercredi jeudi vendredi samedi dimanche".split(" ");
  var MOTS = { dj: "Jour", dm: "Mois", da: "Année", dauj: "Aujourd'hui", deff: "Effacer", dprec: "Précédent", dsuiv: "Suivant", dcal: "Ouvrir le calendrier", dchoix: "Choisir une date", dautre: "Une autre date", dauj1: "auj." };
  var p2 = function (n) { return ("0" + n).slice(-2); }, iso = function (a, m, j) { return ("000" + a).slice(-4) + (m ? "-" + p2(m) + (j ? "-" + p2(j) : "") : ""); };      // m : de 1 à 12
  var duree = function (a, m) { return new Date(Date.UTC(a, m, 0)).getUTCDate(); };
  var rang = function (v) { var d = v.split("-"); return new Date(Date.UTC(+d[0], +d[1] - 1, +d[2])).getUTCDay() || 7; };      // 1 lundi … 7 dimanche
  var plus = function (v, n) { var d = v.split("-"), x = new Date(Date.UTC(+d[0], +d[1] - 1, +d[2] + n)); return iso(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); };
  var auj = function () { var d = new Date(); return iso(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  var nu = function (s) { s = String(s).toLowerCase(); return s.normalize ? s.normalize("NFD").replace(/[\u0300-\u036f]/g, "") : s; };
  var tous = function (r, s) { return [].slice.call(r.querySelectorAll(s)); };
  function noms(langue) {              // une page écrite dans une autre langue a les mois et les jours de cette langue
    if (!langue || /^fr/i.test(langue) || typeof Intl === "undefined") return { m: MOIS, b: BREFS, j: JOURS };
    try {
      var f = function (o, l) { var F = new Intl.DateTimeFormat(langue, Object.assign({ timeZone: "UTC" }, o)); return l.map(function (d) { return F.format(d); }); }, M = [], J = [], i;
      for (i = 0; i < 12; i++) M.push(new Date(Date.UTC(2024, i, 15))); for (i = 1; i < 8; i++) J.push(new Date(Date.UTC(2024, 0, i)));
      return { m: f({ month: "long" }, M), b: f({ month: "short" }, M), j: f({ weekday: "long" }, J) };
    } catch (e) { return { m: MOIS, b: BREFS, j: JOURS }; }
  }

  /* ---------- lire et écrire une date ---------- */
  function annee(a, u) { var ici = new Date().getFullYear(); return a >= 100 ? a : a + (u === "venir" ? 2000 : a > ici % 100 ? 1900 : 2000); }      // « 97 » : 1997
  function lit(t, d) {                 // « 24/01/1997 », « 24.1.97 », « 24011997 », « 24 janvier 1997 », 1997-01-24 → 1997-01-24 ; rien si cette date n'existe pas
    var s = nu(t || "").trim(), P = (d || {}).p || "", m, a = 0, mo = 0, j = 0, l, k;
    if ((m = /^(\d{4})-(\d\d?)(?:-(\d\d?))?(?:t.*)?$/.exec(s))) { a = +m[1]; mo = +m[2]; j = +m[3] || 0; }
    else if ((m = /^(?:[a-z]+\.? +)?(?:(\d{1,2})(?:er)?[\s.\/-]+)?([a-z]{3,}\.?)[\s.\/-]+(\d{2,4})$/.exec(s))) { j = +m[1] || 0; a = +m[3]; for (k = 0; k < 12; k++) if (nu(MOIS[k]).indexOf(m[2].replace(".", "")) === 0) { mo = k + 1; break; } if (!mo) return ""; }
    else {
      l = s.split(/\D+/).filter(Boolean); if (!l.length || /[a-z]/.test(s)) return "";
      if (l.length === 1) { s = l[0]; l = P === "a" ? [s] : P === "m" ? [s.slice(0, 2), s.slice(2)] : s.length === 8 || s.length === 6 ? [s.slice(0, 2), s.slice(2, 4), s.slice(4)] : []; }
      if (l.length === 3) { j = +l[0]; mo = +l[1]; a = l[2]; } else if (l.length === 2) { mo = +l[0]; a = l[1]; } else if (l.length === 1) a = l[0]; else return "";
      if (String(a).length !== 2 && String(a).length !== 4) return ""; a = +a;
    }
    a = annee(a, (d || {}).u);
    if (P === "a") return iso(a); if (mo < 1 || mo > 12) return ""; if (P === "m") return iso(a, mo);
    return j < 1 || j > duree(a, mo) ? "" : iso(a, mo, j);
  }
  function ecrit(v, d) {               // 1997-01-24 → 24/01/1997
    var l = String(v || "").slice(0, 10).split("-"); return l[0] ? l.reverse().join((d || {}).f || "/") : "";
  }
  function possible(v, d) {            // un jour de la semaine ou une date que le formulaire refuse
    if (!d || !/^\d{4}-\d\d-\d\d/.test(v)) return true; v = v.slice(0, 10);
    if (d.j && d.j.indexOf(rang(v)) < 0) return false;
    return !(d.z || []).some(function (x) { var l = x.split("/"), a = l[0], b = l[1] || a, w = a.charAt(0) === "-" ? "-" + v.slice(4) : v; return a <= b ? w >= a && w <= b : w >= a || w <= b; });      // « --12-25 » : chaque année ; « --12-24/--01-02 » passe par le nouvel an
  }
  function age(v) { var t = auj(), a = +t.slice(0, 4) - +v.slice(0, 4); return v.length < 10 ? a : a - (t.slice(5) < v.slice(5, 10) ? 1 : 0); }

  /* ---------- le calendrier, écrit d'après son état ----------
     s : { v ce qu'on voit (j les jours, m les mois, a les années), a, m (de 1 à 12), de, au ce qui est choisi, sur le jour survolé d'une période }
     o : { min, max, a1, a2 les années proposées, n noms, mots, w combien de mois à la fois, per une période, d les réglages du champ, rac, fo, auj, nu : un exemple,
     écrit dans la page en attendant le vrai } */
  function calendrier(s, o) {
    var N = o.n || noms(), M = o.mots || MOTS, d = o.d || {}, h = o.fo ? '<i class="mepw-fo" aria-hidden="true"></i>' : "", i, k;
    var bt = function (at, dans, cl, non, nom) { return '<button type="button" ' + at + (cl ? ' class="' + cl + '"' : "") + (non ? " disabled" : "") + (nom && !o.nu ? ' aria-label="' + nom + '"' : "") + ">" + dans + "</button>"; };
    var fle = function (q, non) { return bt('data-va="' + q + '"', '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="' + (q < 0 ? "M7.8 2L4 6l3.8 4" : "M4.2 2L8 6l-3.8 4") + '"/></svg>', "mepw-cal-f", non, q < 0 ? M.dprec : M.dsuiv); };
    var tete = function (g, t, r) { return '<div class="mepw-cal-h">' + g + "<span>" + t + "</span>" + r + "</div>"; }, hors = function (a, b) { return (o.min && b < o.min.slice(0, b.length)) || (o.max && a > o.max.slice(0, a.length)); };
    var an = function (a) { return bt('data-vue="a" aria-haspopup="true"', String(a), "mepw-cal-t"); };
    if (s.v === "a") {
      h += tete(fle(-1, s.a <= o.a1), '<b class="mepw-cal-t">' + M.da + "</b>", fle(1, s.a >= o.a2)) + '<div class="mepw-cal-a">';
      for (i = o.a1; i <= o.a2; i++) h += bt('data-a="' + i + '"', String(i), (s.de && +s.de.slice(0, 4) === i ? "on" : "") + (i === s.a ? " ici" : ""), hors(iso(i), iso(i)));
      h += "</div>";
    } else if (s.v === "m") {
      h += tete(fle(-1, s.a <= o.a1), an(s.a), fle(1, s.a >= o.a2)) + '<div class="mepw-cal-m">';
      for (i = 1; i < 13; i++) h += bt('data-m="' + i + '"', N.b[i - 1], s.de && s.de.slice(0, 7) === iso(s.a, i) ? "on" : "", hors(iso(s.a, i), iso(s.a, i)), N.m[i - 1] + " " + s.a);
      h += "</div>";
    } else {
      h += '<div class="mepw-cal-l">';
      for (k = 0; k < (o.w || 1); k++) {
        var a = s.a + Math.floor((s.m - 1 + k) / 12), m = (s.m - 1 + k) % 12 + 1, n = duree(a, m), v = iso(a, m, 1), vide = (rang(v) - 1 + (d.l ? 1 : 0)) % 7, t;
        t = k ? '<b class="mepw-cal-t">' + N.m[m - 1] + " " + a + "</b>" : bt('data-vue="m" aria-haspopup="true"', N.m[m - 1], "mepw-cal-t") + an(a);
        h += "<div>" + tete(k ? "<i></i>" : fle(-1, o.min && v <= o.min), t, k < (o.w || 1) - 1 ? "<i></i>" : fle(1, o.max && iso(a, m, n) >= o.max)) + '<div class="mepw-cal-g" role="group" aria-label="' + N.m[m - 1] + " " + a + '">';
        for (i = 0; i < 7; i++) { t = N.j[(i + (d.l ? 6 : 0)) % 7]; h += '<i aria-hidden="true">' + (+d.i > 1 ? t.slice(0, +d.i) : t.charAt(0).toUpperCase()) + "</i>"; }
        for (i = 0; i < vide; i++) h += "<i></i>";
        for (i = 1; i <= n; i++) {
          v = iso(a, m, i); var fin = s.sur > s.de ? s.sur : s.au, cl = [];
          if (v === s.de || v === s.au) cl.push("on"); if (o.per && s.de && fin) { if (v > s.de && v < fin) cl.push("dans"); if (v === s.de && fin > v) cl.push("deb"); if (v === fin && v > s.de) cl.push("fin"); }
          if (v === o.auj) cl.push("auj");
          h += bt((o.nu ? "data-j" : 'data-j="' + v + '"') + (v === s.de || v === s.au ? ' aria-pressed="true"' : ""), String(i), cl.join(" "), hors(v, v) || !possible(v, d), N.j[rang(v) - 1] + " " + i + " " + N.m[m - 1] + " " + a);
        }
        h += "</div></div>";
      }
      h += "</div>";
    }
    if (o.rac) h += '<div class="mepw-cal-p">' + (d.p || hors(o.auj || "", o.auj || "") || !possible(o.auj || "", d) ? "<i></i>" : bt("data-auj", M.dauj)) + bt("data-eff", M.deff, "", !s.de) + "</div>";
    return h;
  }

  /* ---------- un champ se met à vivre ----------
     k : { e le champ, c ses réglages, doc, win, edition(), change() une réponse vient de changer, fini() on quitte le calendrier, bouge() il s'ouvre, se ferme ou change de
     taille, libre() : dans l'aperçu du créateur, la page s'allonge pour lui, jour(v) « auj », « +3 » en date, mot(clé) } */
  function vit(k) {
    var bo = k.e, S = bo.getAttribute("data-dt"); if (!S || S === "natif") return null;
    var doc = k.doc, win = k.win, d = k.c.d || {}, P = d.p || "", V = tous(bo, ".mepw-dv"), per = V.length > 1, N = noms(doc.documentElement.lang), ja = auj(), ici = +ja.slice(0, 4);
    var mots = {}; Object.keys(MOTS).forEach(function (x) { mots[x] = k.mot(x) || MOTS[x]; });
    var min = k.jour(k.c.min) || "", max = k.jour(k.c.max) || "", a1 = min ? +min.slice(0, 4) : ici - (d.u === "venir" ? 0 : 110), a2 = Math.max(a1, max ? +max.slice(0, 4) : ici + (d.u === "venir" ? 5 : d.u === "naissance" || d.u === "passe" ? 0 : 10));
    var vu = [], cru = ["", ""], mq = ["", "", ""], relire = [], montre = [], HE = bo.querySelector("[data-dh]");      // mq : ce qui manque à la première date, à la seconde, l'heure
    V.forEach(function (x) { if (x.defaultValue && /^(auj|[+-]\d)/.test(x.defaultValue)) x.defaultValue = k.jour(x.defaultValue); });

    /* la réponse : cru[i], la date choisie ; l'heure s'y ajoute quand on la demande aussi */
    var heure = function () { var x = HE && (HE.tagName === "DIV" ? HE.querySelector("input:checked") : HE); return x ? x.value : ""; };
    function pose(i, v) { if (vu[i] === v && V[i].value === v) return; vu[i] = v; V[i].value = v; }
    function dit(i, v) {
      cru[i] = v; var h = heure(); pose(i, HE ? v && h ? v + "T" + h : "" : v);
      if (HE) mq[2] = v && !h ? "dheure" : h && !v ? "dpart" : "";
      k.change();
    }
    function relit(force) { V.forEach(function (x, i) { if (!force && x.value === vu[i]) return; vu[i] = x.value; mq[i] = mq[2] = ""; var l = x.value.split("T"); cru[i] = l[0]; if (HE && l[1]) { if (HE.tagName === "DIV") tous(HE, "input").forEach(function (y) { y.checked = y.value === l[1].slice(0, 5); }); else HE.value = l[1].slice(0, 5); if (heure() !== l[1].slice(0, 5)) { if (HE.tagName === "SELECT") HE.value = ""; vu[i] = x.value = ""; mq[2] = "dheure"; } } if (relire[i]) relire[i](l[0]); }); }
    if (HE) HE.addEventListener("change", function () { if (!k.edition()) dit(0, cru[0]); });
    var doigt = win.matchMedia && win.matchMedia("(pointer: coarse)").matches; if (doigt && d.t && /^(cal|saisie)$/.test(S)) telephone();

    /* celui du téléphone : le champ à écrire devient un champ de date */
    function telephone() { tous(bo, "[data-ds]").forEach(function (I) { I.type = P === "m" ? "month" : P === "a" ? "number" : "date"; if (!P) { if (min) I.min = min; if (max) I.max = max; } I.removeAttribute("maxlength"); I.removeAttribute("inputmode"); }); tous(bo, ".mepw-dj").forEach(function (b) { b.hidden = true; }); S = "tel"; }

    /* ---------- trois listes ---------- */
    function garnit(L, l) {            // l : [valeur, texte] ; la première ligne, « Jour », reste
      var v = L.value, T = L.options[0]; while (L.options.length > 1) L.remove(1);
      l.forEach(function (x) { var o = doc.createElement("option"); o.value = x[0]; o.textContent = x[1]; L.appendChild(o); }); L.value = v; if (L.value !== v) L.value = ""; return T;
    }
    function annees() { var l = [], a; for (a = a1; a <= a2; a++) l.push([String(a), String(a)]); return d.u === "venir" || (!d.u && min) ? l : l.reverse(); }
    function listes(i, R) {
      var J = R.querySelector('[data-q="j"]'), M = R.querySelector('[data-q="m"]'), A = R.querySelector('[data-q="a"]'), l = [A, M, J].filter(Boolean);
      var jours = function () { if (!J) return; var n = M && +M.value ? duree(+A.value || 2000, +M.value) : 31, x = [], q; for (q = 1; q <= n; q++) x.push([String(q), String(q)]); if (J.options.length !== n + 1) garnit(J, x); };
      garnit(A, annees()); if (M) garnit(M, N[d.m === "c" ? "b" : "m"].map(function (x, q) { return [String(q + 1), d.m === "n" ? p2(q + 1) : x]; })); jours();
      var rend = function () { jours(); var plein = l.filter(function (x) { return x.value; }).length; mq[i] = plein && plein < l.length ? "dpart" : ""; dit(i, plein === l.length ? iso(+A.value, M && +M.value, J && +J.value) : ""); };
      l.forEach(function (x) { x.addEventListener("change", function () { if (!k.edition()) rend(); }); });
      relire[i] = function (v) { var p = v.split("-"); A.value = p[0] || ""; if (M) M.value = p[1] ? String(+p[1]) : ""; jours(); if (J) J.value = p[2] ? String(+p[2]) : ""; l.forEach(function (x) { if (x.selectedIndex < 0) x.value = ""; }); };
    }

    /* ---------- une date à écrire : les barres se mettent toutes seules ---------- */
    function saisie(i, I) {
      var F = d.f || "/";
      if (S === "tel") { I.addEventListener("input", function () { if (!k.edition()) dit(i, P === "a" && I.value ? iso(+I.value) : I.value); }); relire[i] = function (v) { I.value = v; }; return; }
      var masque = function () {
        var s = I.value, l = s.split(/[^\d]+/), n = P === "a" ? 1 : P === "m" ? 2 : 3, r = [], reste, q, x, sep = /[^\d]$/.test(s); if (/[a-z\u00c0-\u024f]/i.test(s)) return; if (/^\d{4}-\d\d/.test(s)) { I.value = ecrit(lit(s, d), d) || s; return; }      // une date remplie par le navigateur, ou collée : 1997-01-24
        reste = l.slice(); for (q = 0; q < n; q++) {
          x = reste.shift(); if (x == null) break;
          if (q === n - 1) { r.push((x + reste.join("")).slice(0, 4)); break; }
          var trop = q === n - 3 ? 3 : 1;      // un jour ne commence pas par 4, un mois par 2 : il est déjà complet
          if (x.length === 1 && (+x > trop || (reste.length && x !== "0"))) x = "0" + x;
          if (x.length > 2) { reste.unshift(x.slice(2)); x = x.slice(0, 2); }
          r.push(x); if (x.length === 2 && !reste.length) reste.push("");
          if (x.length < 2) { if (sep && +x) { r[r.length - 1] = "0" + x; r.push(""); } break; }
        }
        I.value = r.join(F);
      };
      var juge = function (fin) {
        var t = I.value.trim(), long = P === "a" ? 4 : P === "m" ? 7 : 10, v = t && (fin || t.length >= long) ? lit(t, d) : ""; if (fin && v) I.value = ecrit(v, d);
        mq[i] = t && !v ? t.replace(/\D/g, "").length < (P === "a" ? 4 : P === "m" ? 6 : 8) ? "dpart" : "dfaux" : ""; return v;
      };
      I.addEventListener("input", function (ev) { if (k.edition()) return; if (!/^delete/.test(ev.inputType || "") && I.selectionStart === I.value.length) masque(); var v = juge(); dit(i, v); if (v && s && ouvert) { va(v); s.v = P || "j"; s.de = cru[0]; s.au = cru[1] || ""; dessine(); } });
      I.addEventListener("change", function () { if (!k.edition()) dit(i, juge(1)); });
      relire[i] = function (v) { I.value = ecrit(v, d); };
    }

    /* ---------- le calendrier, dans une bulle ou posé dans le formulaire ---------- */
    var cal = null, ouvert = false, s = null, ancre = null, main = false, haut = false, ou = 0, second = false;      // second : d'une période, c'est la fin qu'on choisit maintenant
    var o = { min: min, max: max, a1: a1, a2: a2, n: N, mots: mots, per: per, d: d, rac: d.r, fo: d.o, auj: ja };
    var va = function (v) { s.a = +v.slice(0, 4); s.m = +v.slice(5, 7) || s.m; };
    function etat() {                  // où il s'ouvre : sur la date choisie ; une naissance commence par les années, il y a une trentaine d'années
      second = per && ou === 1 && !!cru[0]; var v = cru[ou] || cru[0], dep = v || (min && min > ja ? min : max && max < ja ? max : ja);
      s = { v: P === "a" ? "a" : P === "m" ? "m" : "j", a: +dep.slice(0, 4), m: +dep.slice(5, 7) || 1, de: cru[0], au: cru[1] || "", sur: "" };
      if (!v && d.u === "naissance") { s.v = "a"; s.a = Math.max(a1, Math.min(a2, +dep.slice(0, 4) - (max && max < ja ? 0 : 30))); }
    }
    function dessine(focus) {
      o.w = s.v === "j" && d.w && (win.innerWidth || 0) > 700 && (S !== "calo" || bo.clientWidth > 520) ? 2 : 1;
      var dedans = cal.contains(doc.activeElement); cal.innerHTML = calendrier(s, o);
      var A = cal.querySelector(".mepw-cal-a"), x = A && (A.querySelector(".ici") || A.querySelector(".on")); if (x) A.scrollTop = x.offsetTop - A.offsetTop - A.clientHeight / 2 + x.offsetHeight / 2;
      if (focus || dedans) { x = (typeof focus === "string" && cal.querySelector(focus)) || cal.querySelector(".on:not(:disabled)") || x || cal.querySelector(".auj:not(:disabled)") || cal.querySelector("[data-j]:not(:disabled),[data-m]:not(:disabled)"); if (x) x.focus({ preventScroll: true }); }
      if (ouvert) place(); k.bouge();
    }
    function place() {
      if (!ouvert || !ancre) return; cal.classList.remove("mepw-cal-c"); var r = ancre.getBoundingClientRect(), g = per && ancre.closest(".mepw-per"), R = g ? g.getBoundingClientRect() : r, w = cal.offsetWidth, h = cal.offsetHeight, W = doc.documentElement.clientWidth, H = k.libre() ? 1e5 : win.innerHeight, x = Math.max(8, Math.min(r.left, W - w - 8)), y = R.bottom + 6;      // R : d'une période, les deux champs, qui peuvent être l'un sous l'autre
      if (haut && h > H - 12) { cal.classList.add("mepw-cal-c"); h = cal.offsetHeight; } if (y + h > H - 6) y = R.top - h - 6 > 6 ? R.top - h - 6 : haut ? Math.max(6, H - h - 6) : y;
      if (!haut) { var q = bo.getBoundingClientRect(); x -= q.left; y -= q.top; }
      cal.style.left = Math.round(x) + "px"; cal.style.top = Math.round(y) + "px";
    }
    var dehors = function (ev) { if (!cal.contains(ev.target) && !ancre.contains(ev.target)) ferme(); };
    function ouvre(A, i, clavier) {
      ancre = A; ou = i || 0;
      if (!cal) { cal = doc.createElement("div"); cal.className = "mepw-cal"; cal.setAttribute("role", "dialog"); cal.setAttribute("aria-label", mots.dchoix); haut = typeof cal.showPopover === "function"; if (haut) cal.setAttribute("popover", "manual"); bo.appendChild(cal); gestes(); }
      etat(); if (!ouvert) { ouvert = true; bo.__ouvert = true; cal.hidden = false; if (haut) { try { cal.showPopover(); } catch (er) { haut = false; cal.removeAttribute("popover"); } } doc.addEventListener("pointerdown", dehors, true); win.addEventListener("scroll", place, true); win.addEventListener("resize", place); }
      tous(bo, ".mepw-dj").forEach(function (b) { b.setAttribute("aria-expanded", "true"); }); dessine(clavier);
    }
    function ferme(rends) {
      if (!ouvert) return; ouvert = false; bo.__ouvert = false; if (haut) { try { cal.hidePopover(); } catch (er) {} } cal.hidden = true; k.bouge(); doc.removeEventListener("pointerdown", dehors, true); win.removeEventListener("scroll", place, true); win.removeEventListener("resize", place);
      tous(bo, ".mepw-dj").forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      if (rends) { var I = ancre.querySelector("input"); if (I) { main = true; I.focus({ preventScroll: true }); main = false; } } else k.fini();
    }
    function choisi(v) {               // un jour, un mois ou une année vient d'être choisi pour de bon
      mq[0] = mq[1] = "";
      if (!per) { cru[0] = s.de = v; if (relire[0] && S !== "calo") relire[0](v); dit(0, v); if (ouvert) ferme(true); else dessine(); return; }
      if (second && v >= cru[0]) { cru[1] = v; second = false; } else { cru = [v, ""]; second = true; }
      s.de = cru[0]; s.au = cru[1]; s.sur = ""; [0, 1].forEach(function (i) { if (relire[i] && S !== "calo") relire[i](cru[i]); pose(i, cru[i]); }); k.change();
      if (!second && ouvert) ferme(true); else { if (P) s.v = P; dessine(P ? "" : '[data-j="' + v + '"]'); }
    }
    function gestes() {
      cal.addEventListener("click", function (ev) {
        var b = ev.target.closest("button"); if (!b || k.edition()) return; var g = function (x) { return b.getAttribute(x); }, n, A;
        if (g("data-j")) return choisi(g("data-j"));
        if (b.hasAttribute("data-auj")) { va(ja); s.v = "j"; return choisi(ja); }
        if (b.hasAttribute("data-eff")) { cru = ["", ""]; s.de = s.au = s.sur = ""; second = false; V.forEach(function (x, i) { if (relire[i] && S !== "calo") relire[i](""); mq[i] = ""; pose(i, ""); }); dit(0, ""); return dessine(); }
        if (g("data-vue")) { s.v = g("data-vue"); return dessine(); }
        if (g("data-a")) { s.a = +g("data-a"); if (P === "a") return choisi(iso(s.a)); s.v = "m"; return dessine(); }
        if (g("data-m")) { s.m = +g("data-m"); if (P === "m") return choisi(iso(s.a, s.m)); s.v = "j"; return dessine(); }
        if (g("data-va")) { n = +g("data-va"); if (s.v === "a") { A = cal.querySelector(".mepw-cal-a"); A.scrollBy({ top: n * A.clientHeight * 0.8, behavior: "smooth" }); return; } if (s.v === "m") s.a += n; else { s.m += n; if (s.m < 1) { s.m = 12; s.a--; } if (s.m > 12) { s.m = 1; s.a++; } } dessine('[data-va="' + n + '"]:not(:disabled)'); }
      });
      cal.addEventListener("mouseover", function (ev) { var b = per && ev.target.closest("[data-j]"); if (!b || !second || s.sur === b.getAttribute("data-j")) return; s.sur = b.getAttribute("data-j"); tous(cal, "[data-j]").forEach(function (x) { var v = x.getAttribute("data-j"); x.classList.toggle("dans", v > cru[0] && v < s.sur); x.classList.toggle("fin", v === s.sur && v > cru[0]); x.classList.toggle("deb", v === cru[0] && s.sur > v); }); });
      cal.addEventListener("keydown", function (ev) {
        var b = ev.target.closest("button"), K = ev.key, n = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[K]; if (K === "Escape" && ouvert) { ev.preventDefault(); ev.stopPropagation(); return ferme(true); } if (!b) return;
        var v = b.getAttribute("data-j"), m;
        if (v) {
          if (K === "Home") n = 1 - rang(v); if (K === "End") n = 7 - rang(v);
          if (K === "PageUp" || K === "PageDown") { m = (K === "PageUp" ? -1 : 1) * (ev.shiftKey ? 12 : 1) + +v.slice(5, 7) - 1; var a = +v.slice(0, 4) + Math.floor(m / 12); m = (m % 12 + 12) % 12 + 1; v = iso(a, m, Math.min(+v.slice(8), duree(a, m))); n = 0; }
          if (n == null) return; ev.preventDefault(); v = n ? plus(v, n) : v; if (min && v < min) v = min; if (max && v > max) v = max; m = s.a * 12 + s.m; if (+v.slice(0, 4) * 12 + +v.slice(5, 7) < m || +v.slice(0, 4) * 12 + +v.slice(5, 7) >= m + o.w) va(v);
          dessine('[data-j="' + v + '"]');
        } else if (n && (b.hasAttribute("data-m") || b.hasAttribute("data-a"))) { ev.preventDefault(); var l = tous(b.parentNode, "button"), c = b.hasAttribute("data-m") ? 3 : 4, x = l[l.indexOf(b) + (Math.abs(n) === 7 ? n / 7 * c : n)]; if (x) x.focus(); }
      });
      cal.addEventListener("focusout", function (ev) { if (ouvert && ev.relatedTarget && !bo.contains(ev.relatedTarget)) ferme(); });
    }

    /* ---------- les prochains jours, en étiquettes ---------- */
    function prochains() {
      var G = bo.querySelector(".mepw-xs"), modele = G.querySelector(".mepw-xo"), autre = G.querySelector("[data-dautre]"), suite = bo.querySelector("[data-dsuite]"), I = suite && suite.querySelector("input"), sens = d.u === "passe" ? -1 : 1, v = sens > 0 ? min && min > ja ? min : ja : max && max < ja ? max : ja, l = [], n = 0, hote = modele.parentNode, x; modele = modele.cloneNode(true);
      while (l.length < (+d.n || 7) && n++ < 400 && !(max && v > max) && !(min && v < min)) { if (possible(v, d)) l.push(v); v = plus(v, sens); }
      tous(hote, ".mepw-xo").forEach(function (b) { if (b !== autre) b.remove(); });
      l.forEach(function (w) {
        x = modele.cloneNode(true); var q = x.querySelector("input"), t = x.querySelectorAll("[data-jr]"); q.value = w; q.checked = false; q.defaultChecked = false;
        t[0].textContent = w === ja ? mots.dauj1 : N.j[rang(w) - 1].slice(0, 3) + "."; t[1].textContent = String(+w.slice(8)); t[2].textContent = N.b[+w.slice(5, 7) - 1]; q.setAttribute("aria-label", N.j[rang(w) - 1] + " " + +w.slice(8) + " " + N.m[+w.slice(5, 7) - 1]); hote.insertBefore(x, autre);
      });
      var montreSuite = function (oui) { if (suite) suite.hidden = !oui; };
      G.addEventListener("change", function (ev) { if (k.edition() || ev.target.type !== "radio") return; if (autre && autre.contains(ev.target)) { montreSuite(true); dit(0, I ? lit(I.value, d) : ""); if (I) I.focus(); } else { montreSuite(false); mq[0] = ""; if (I) I.value = ""; dit(0, ev.target.value); } });
      var avant = relire[0]; relire[0] = function (w) { var trouve = false; tous(G, "input").forEach(function (q) { var y = autre && autre.contains(q); if (!y) { q.checked = !!w && q.value === w; trouve = trouve || q.checked; } }); if (autre) autre.querySelector("input").checked = !!w && !trouve; montreSuite(!!w && !trouve); if (avant && !trouve) avant(w); };
    }

    /* ---------- trois molettes à faire défiler ---------- */
    function molettes(i, R) {          // tant qu'on n'y a pas touché, elles proposent une date (en pâle) et ne répondent rien
      var cols = tous(R, ".mepw-mo"), quoi = {}, choix = {}, touche = false, deb = cru[i] || (d.u === "naissance" ? iso(Math.max(a1, Math.min(a2, ici - 30)), 6, 15) : iso(Math.max(a1, Math.min(a2, ici)), +ja.slice(5, 7), +ja.slice(8))), pd = deb.split("-");
      R.classList.add("mepw-mos-p"); choix.a = +pd[0]; choix.m = +pd[1] || 1; choix.j = +pd[2] || 1;
      var valeurs = function (q) { var l = [], x, n = q === "j" ? duree(choix.a, choix.m) : 12; if (q === "a") for (x = a1; x <= a2; x++) l.push(x); else for (x = 1; x <= n; x++) l.push(x); return l; };
      var texte = function (q, x) { return q === "m" ? d.m === "n" ? p2(x) : N[d.m === "c" ? "b" : "m"][x - 1] : String(x); };
      var haut1 = function (c) { var l = c.children, n = l.length; return n > 1 ? (l[n - 1].offsetTop - l[0].offsetTop) / (n - 1) : n ? l[0].offsetHeight : 0; };      // mesurée sur toute la colonne : arrondie, elle décalerait les années d'une ligne
      var marque = function (c) { var q = c.getAttribute("data-q"), n = quoi[q].indexOf(choix[q]); [].forEach.call(c.children, function (x, y) { x.classList.toggle("on", y === n); }); c.setAttribute("aria-valuenow", choix[q]); c.setAttribute("aria-valuetext", texte(q, choix[q])); return n; };
      var met = function (c, doux) { var n = marque(c), h = haut1(c); if (!h) return; c.__sien = Date.now() + (doux ? 600 : 120); if (doux && c.scrollTo) c.scrollTo({ top: n * h, behavior: "smooth" }); else c.scrollTop = n * h; };
      var remplis = function (c) { var q = c.getAttribute("data-q"), l = valeurs(q); if (quoi[q] && quoi[q].length === l.length && q !== "a") return; quoi[q] = l; if (l.indexOf(choix[q]) < 0) choix[q] = Math.min(l[l.length - 1], Math.max(l[0], choix[q])); c.innerHTML = ""; l.forEach(function (x) { var t = doc.createElement("span"); t.textContent = texte(q, x); c.appendChild(t); }); met(c); };
      var rend = function () { cols.forEach(remplis); cols.forEach(marque); R.classList.add("mepw-mos-v"); mq[i] = ""; dit(i, iso(choix.a, quoi.m && choix.m, quoi.j && choix.j)); };
      cols.forEach(remplis);
      cols.forEach(function (c) {
        var q = c.getAttribute("data-q"), att = 0, tire = null, prend = function (n, doux) { n = Math.max(0, Math.min(quoi[q].length - 1, n)); touche = true; choix[q] = quoi[q][n]; if (doux != null) met(c, doux); rend(); };
        ["pointerdown", "wheel", "touchstart", "keydown"].forEach(function (x) { c.addEventListener(x, function () { if (!k.edition()) { touche = true; c.__sien = 0; } }, { passive: true }); });
        c.addEventListener("scroll", function () { if (!touche || k.edition() || Date.now() < (c.__sien || 0)) return; win.clearTimeout(att); att = win.setTimeout(function () { var h = haut1(c); if (h && !tire) { var n = Math.round(c.scrollTop / h); if (quoi[q][n] != null && (quoi[q][n] !== choix[q] || !vu[i])) prend(n); } }, 110); });
        c.addEventListener("click", function (ev) { if (k.edition() || c.__glisse) return; var n = [].indexOf.call(c.children, ev.target); if (n >= 0) prend(n, true); });
        c.addEventListener("keydown", function (ev) { var p = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 }[ev.key]; if (!p || k.edition()) return; ev.preventDefault(); prend(quoi[q].indexOf(choix[q]) + p, false); });
        c.addEventListener("pointerdown", function (ev) { if (ev.pointerType !== "mouse" || k.edition()) return; tire = { y: ev.clientY, s: c.scrollTop }; c.__glisse = false; c.style.scrollSnapType = "none"; var bouge = function (x) { if (Math.abs(x.clientY - tire.y) > 3) c.__glisse = true; c.scrollTop = tire.s - (x.clientY - tire.y); }, lache = function () { doc.removeEventListener("pointermove", bouge); doc.removeEventListener("pointerup", lache); tire = null; c.style.scrollSnapType = ""; if (c.__glisse) { var h = haut1(c); prend(Math.round(c.scrollTop / h), true); win.setTimeout(function () { c.__glisse = false; }, 0); } }; doc.addEventListener("pointermove", bouge); doc.addEventListener("pointerup", lache); });
      });
      relire[i] = function (v) { var p = v.split("-"); R.classList.toggle("mepw-mos-v", !!v); if (v) { choix.a = +p[0]; choix.m = +p[1] || choix.m; choix.j = +p[2] || choix.j; } cols.forEach(remplis); cols.forEach(function (c) { met(c); }); };
      montre.push(function () { cols.forEach(function (c) { met(c); }); });
    }

    /* ---------- qui fait quoi ---------- */
    var champs = tous(bo, "[data-ds]");
    if (S === "listes") tous(bo, ".mepw-dl").forEach(function (R, i) { listes(i, R); });
    if (S === "molettes") tous(bo, ".mepw-mos").forEach(function (R, i) { molettes(i, R); });
    champs.forEach(function (I, i) { saisie(i, I); });
    if (S === "jours") prochains();
    if (S === "calo") { cal = bo.querySelector(".mepw-cal"); cru = V.map(function (x) { return x.value.split("T")[0]; }).concat(""); etat(); gestes(); dessine(); relire[0] = relire[1] = function () { etat(); dessine(); }; }
    if (S === "cal" || (S === "jours" && champs.length)) {
      champs.forEach(function (I, i) {
        var A = I.closest(".mepw-cx"), b = A.querySelector(".mepw-dj"); if (doigt) I.setAttribute("inputmode", "none");      // au doigt, le calendrier suffit : pas de clavier par-dessus
        I.addEventListener("click", function () { if (!k.edition() && !main && (!ouvert || ancre !== A)) ouvre(A, i); });
        I.addEventListener("keydown", function (ev) { if (k.edition()) return; if (ev.key === "ArrowDown") { ev.preventDefault(); ouvre(A, i, true); } else if (ouvert && (ev.key === "Escape" || ev.key === "Enter")) { ev.preventDefault(); ev.stopPropagation(); ferme(true); } });
        if (b) b.addEventListener("click", function (ev) { ev.preventDefault(); if (k.edition()) return; if (ouvert && ancre === A) ferme(true); else ouvre(A, i, !ev.detail); });
      });
      bo.addEventListener("focusout", function (ev) { if (ouvert && ev.relatedTarget && !bo.contains(ev.relatedTarget)) ferme(); });
    }
    relit(true);
    if (montre.length && win.IntersectionObserver) new win.IntersectionObserver(function (l) { if (l.some(function (x) { return x.isIntersecting; })) montre.forEach(function (f) { f(); }); }).observe(bo);      // une molette cachée (étape, onglet) ne sait pas encore où elle est
    return {
      relit: relit, remet: function () { ferme(); cru = ["", ""]; mq = ["", "", ""]; second = false; relit(true); }, manque: function () { return mq[0] || mq[1] || mq[2]; },
      prise: function () { return tous(bo, 'select,[data-ds],input[type="radio"],.mepw-mo,.mepw-cal button').filter(function (x) { return !x.disabled && x.offsetParent; })[0]; },
      commandes: function () { return tous(bo, "select,input:not(.mepw-dv),.mepw-mo"); },
      voir: function (oui) { if (!champs.length || S !== "cal") return false; if (oui) { ouvre(champs[0].closest(".mepw-cx"), 0); doc.removeEventListener("pointerdown", dehors, true); } else ferme(); return true; }
    };
  }
  return { calendrier: calendrier, vit: vit, lit: lit, ecrit: ecrit, possible: possible, age: age, noms: noms, iso: iso, duree: duree, rang: rang, MOIS: MOIS, BREFS: BREFS, JOURS: JOURS, MOTS: MOTS };
})();
