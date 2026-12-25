/* Fait vivre les éléments ajoutés dans l'éditeur (diaporama, agrandissement des photos, menu de téléphone, onglets,
   accordéon, compte à rebours, formulaire, bandeau défilant, partage…).
   Sert au site (collé par mep.py dans les pages qui en ont besoin) et à l'éditeur. mepApplique l'appelle après avoir posé
   les ajouts ; on peut la relancer autant de fois qu'on veut : un élément déjà en marche n'est pas refait.
   Dans l'éditeur (html.mep-edit), rien ne part tout seul et rien ne s'ouvre par-dessus la page. */
function mepVit(doc) {
  var win = doc.defaultView;
  var tous = function (r, s) { return [].slice.call(r.querySelectorAll(s)); };
  var edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
  var borne = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ----- une image en grand, par-dessus la page ----- */
  function visionneuse(liste, i, depuis) {
    var o = doc.createElement("mep-o"), avant = doc.documentElement.style.overflow, x0 = null;
    o.className = "mepw-vis"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Image agrandie");
    if (depuis && depuis.style) o.style.cssText = depuis.style.cssText;
    o.innerHTML = '<span class="n"></span><img alt=""><p></p><button type="button" class="f" aria-label="Fermer">×</button>'
      + (liste.length > 1 ? '<button type="button" class="p" aria-label="Image précédente">‹</button><button type="button" class="s" aria-label="Image suivante">›</button>' : "");
    var img = o.querySelector("img"), p = o.querySelector("p"), n = o.querySelector(".n");
    var va = function (k) {
      i = (k + liste.length) % liste.length;
      img.src = liste[i].src; img.alt = liste[i].alt || "";
      p.textContent = liste[i].leg || ""; p.style.display = liste[i].leg ? "" : "none";
      n.textContent = liste.length > 1 ? (i + 1) + " / " + liste.length : "";
    };
    var touche = function (ev) {
      if (ev.key === "Escape") ferme(); else if (ev.key === "ArrowRight") va(i + 1); else if (ev.key === "ArrowLeft") va(i - 1); else return;
      ev.preventDefault();
    };
    var ferme = function () { o.remove(); doc.removeEventListener("keydown", touche, true); doc.documentElement.style.overflow = avant; };
    o.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t === o || t.className === "f" || t === p) ferme();
      else if (t.className === "p") va(i - 1);
      else if (t.className === "s" || (t === img && liste.length > 1)) va(i + 1);
    });
    o.addEventListener("touchstart", function (ev) { x0 = ev.touches[0].clientX; }, { passive: true });
    o.addEventListener("touchend", function (ev) { if (x0 == null) return; var d = ev.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(d) > 50 && liste.length > 1) va(i + (d < 0 ? 1 : -1)); });
    doc.addEventListener("keydown", touche, true);
    doc.documentElement.style.overflow = "hidden";
    va(i); doc.body.appendChild(o); o.querySelector(".f").focus();
  }
  var grande = function (img) { return img.getAttribute("data-grand") || img.currentSrc || img.src; };

  /* ----- galerie : agrandissement, diaporama, bande qui défile ----- */
  function galerie(r, etat) {
    var piste = r.querySelector(".mepw-piste"), ims = tous(r, ".mepw-im"), n = ims.length, mode = r.getAttribute("data-mode");
    if (!piste || !n) return;
    if (r.getAttribute("data-clic") === "agrandir") {
      var liste = ims.map(function (f) { var im = f.querySelector("img"); return { src: grande(im), alt: im.alt, leg: im.getAttribute("data-leg") || "" }; });
      ims.forEach(function (f, k) { f.querySelector(".mepw-cadre").addEventListener("click", function (ev) { if (edition()) return; ev.preventDefault(); visionneuse(liste, k, r); }); });
    }
    if (mode !== "diapo" && mode !== "bande") return;
    r.classList.add("mepw-js");
    var fondu = r.getAttribute("data-effet") === "fondu", boucle = r.getAttribute("data-boucle") !== "0", i = 0, attente = 0, dessus = false;
    var points = r.querySelector(".mepw-points"), cpt = r.querySelector(".mepw-cpt"), prec = r.querySelector(".mepw-prec"), suiv = r.querySelector(".mepw-suiv");
    var visibles = function () { return fondu ? 1 : Math.max(1, Math.round(parseFloat(win.getComputedStyle(r).getPropertyValue("--mw-vis")) || 1)); };
    var dernier = function () { return Math.max(0, n - visibles()); };
    var marque = function () {
      if (points) {
        var m = dernier() + 1;
        if (points.children.length !== m) { points.innerHTML = ""; for (var k = 0; k < m; k++) { var b = doc.createElement("button"); b.type = "button"; b.setAttribute("data-mepw-nav", ""); b.setAttribute("aria-label", "Image " + (k + 1)); points.appendChild(b); } }
        tous(points, "button").forEach(function (b, k) { b.classList.toggle("on", k === i); });
      }
      if (cpt) cpt.textContent = (i + 1) + " / " + n;
      if (!boucle) { if (prec) prec.disabled = i <= 0; if (suiv) suiv.disabled = i >= dernier(); }
    };
    var montre = function (k, net) {
      var m = dernier();
      if (k > m) k = boucle ? 0 : m;
      if (k < 0) k = boucle ? m : 0;
      i = etat.i = k;
      if (fondu) ims.forEach(function (f, j) { f.classList.toggle("on", j === i); });
      else {
        var x = ims[i].offsetLeft - ims[0].offsetLeft;
        if (piste.scrollTo && !net && !edition()) piste.scrollTo({ left: x, behavior: "smooth" }); else piste.scrollLeft = x;
      }
      marque();
    };
    if (prec) prec.addEventListener("click", function () { montre(i - 1); });
    if (suiv) suiv.addEventListener("click", function () { montre(i + 1); });
    if (points) points.addEventListener("click", function (ev) { var b = ev.target.closest("button"); if (b) montre([].indexOf.call(points.children, b)); });
    if (!fondu) piste.addEventListener("scroll", function () {      // on a fait glisser la bande au doigt : les points suivent
      win.clearTimeout(attente);
      attente = win.setTimeout(function () {
        var pas = n > 1 ? ims[1].offsetLeft - ims[0].offsetLeft : 0; if (!pas) return;
        var k = borne(Math.round(piste.scrollLeft / pas), 0, dernier());
        if (k !== i) { i = etat.i = k; marque(); }
      }, 120);
    });
    r.addEventListener("keydown", function (ev) { if (ev.key === "ArrowRight") montre(i + 1); else if (ev.key === "ArrowLeft") montre(i - 1); });
    r.addEventListener("mouseenter", function () { dessus = true; });
    r.addEventListener("mouseleave", function () { dessus = false; });
    montre(borne(etat.i || 0, 0, dernier()), true);
    var duree = parseFloat(r.getAttribute("data-auto")) || 0, pause = r.getAttribute("data-pause") !== "0";
    if (duree > 0 && n > 1) var h = win.setInterval(function () {
      if (!r.isConnected) { win.clearInterval(h); return; }
      if (edition() || doc.hidden || (dessus && pause) || doc.querySelector("mep-o")) return;
      montre(i + 1);
    }, Math.max(1, duree) * 1000);
    if (win.addEventListener) win.addEventListener("resize", function () { if (r.isConnected) montre(borne(i, 0, dernier()), true); });
  }

  /* ----- vidéo de YouTube ou Vimeo chargée seulement au clic ----- */
  function film(r) {
    var b = r.querySelector(".mepw-film-f");
    if (b) b.addEventListener("click", function () {
      if (edition()) return;
      var f = doc.createElement("iframe");
      f.src = b.getAttribute("data-src"); f.title = b.getAttribute("aria-label") || "Vidéo";
      f.setAttribute("allow", "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen");
      f.setAttribute("allowfullscreen", ""); f.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      r.replaceChild(f, b);
    });
  }

  /* ----- menu : page en cours, sous-menus, volet du bouton ☰ ----- */
  var chemin = function (u) { return u.pathname.replace(/\/index\.html$/, "/").replace(/\.html$/, ""); };
  function ici(liens) {
    liens.forEach(function (a) {
      var h = a.getAttribute("href") || "";
      if (!h || h.charAt(0) === "#" || /^(mailto|tel):/.test(h)) return;
      try { var u = new URL(a.href, win.location.href); if (u.origin === win.location.origin && chemin(u) === chemin(win.location) && !u.hash) { a.classList.add("mepw-ici"); a.setAttribute("aria-current", "page"); } } catch (e) {}
    });
  }
  function menu(r, etat) {
    ici(tous(r, "a"));
    var b = r.querySelector(".mepw-burger"), liens = r.querySelector(".mepw-liens"), parents = tous(r, ".mepw-liens>.mepw-parent");
    var replie = function () { parents.forEach(function (li) { li.classList.remove("mepw-ouvert"); }); };
    if (edition()) {                    // dans l'appli, le sous-menu du lien déplié dans le volet de droite reste visible
      var li = liens && etat.menu != null && liens.children[etat.menu];
      if (li && li.classList.contains("mepw-parent")) li.classList.add("mepw-ouvert");
    } else if (parents.length && r.getAttribute("data-sens") !== "v") {
      // Sans souris, rien ne « survole » : le premier appui sur un lien qui a un sous-menu l'ouvre, le deuxième suit le lien.
      parents.forEach(function (li) {
        li.firstElementChild.addEventListener("click", function (ev) {
          if (edition() || !(win.matchMedia && win.matchMedia("(hover: none)").matches) || li.classList.contains("mepw-ouvert")) return;
          ev.preventDefault(); replie(); li.classList.add("mepw-ouvert");
        });
      });
      var dehors = function (ev) { if (!r.isConnected) { doc.removeEventListener("click", dehors, true); return; } if (!r.contains(ev.target)) replie(); };
      doc.addEventListener("click", dehors, true);
    }
    if (!b || !liens) return;
    b.addEventListener("click", function () {
      if (edition() || doc.querySelector("mep-o.mepw-volet")) return;
      var o = doc.createElement("mep-o"), avant = doc.documentElement.style.overflow, cs = win.getComputedStyle(r);
      o.className = "mepw-volet"; o.style.cssText = r.style.cssText; o.style.fontFamily = cs.fontFamily;
      o.setAttribute("data-cote", r.getAttribute("data-volet") || "droite"); o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Menu");
      o.innerHTML = '<div><button type="button" class="x" aria-label="Fermer le menu">×</button><ul>' + liens.innerHTML + "</ul></div>";
      var touche = function (ev) { if (ev.key === "Escape") ferme(); };
      var ferme = function () {
        o.classList.remove("on"); doc.removeEventListener("keydown", touche, true); doc.documentElement.style.overflow = avant; b.setAttribute("aria-expanded", "false");
        win.setTimeout(function () { o.remove(); }, 320);
      };
      o.addEventListener("click", function (ev) { if (ev.target === o || ev.target.closest(".x") || ev.target.closest("a")) ferme(); });
      doc.addEventListener("keydown", touche, true);
      doc.documentElement.style.overflow = "hidden"; b.setAttribute("aria-expanded", "true");
      doc.body.appendChild(o);
      o.getBoundingClientRect(); o.classList.add("on");          // le volet glisse en place
      o.querySelector(".x").focus();
    });
  }

  /* ----- formulaire : le message part par la messagerie du visiteur, ou par un service d'envoi ----- */
  function formulaire(f) {
    var etat = f.querySelector(".mepw-form-etat"), dit = function (t, mal) { if (etat) { etat.textContent = t; etat.classList.toggle("mal", !!mal); } };
    f.addEventListener("submit", function (ev) {
      ev.preventDefault();
      if (edition()) return;
      var miel = f.querySelector(".mepw-miel"); if (miel && miel.value) return;                 // un robot a rempli la case cachée
      var d = new win.FormData(f), lignes = [], envoi = f.getAttribute("data-envoi");
      d.forEach(function (v, k) { if (k !== "_miel" && typeof v === "string" && v.trim()) lignes.push(k + " : " + (/\n/.test(v) ? "\n" + v + "\n" : v)); });
      if (envoi === "service") {
        var url = f.getAttribute("action"), bouton = f.querySelector("[type=submit]"), opaque = /^https:\/\/script\.google\.com\//.test(url);
        if (bouton) bouton.disabled = true;
        dit(f.getAttribute("data-attente") || "Envoi en cours…");
        d.delete("_miel");
        win.fetch(url, { method: "POST", body: d, headers: opaque ? {} : { Accept: "application/json" }, mode: opaque ? "no-cors" : "cors" })
          .then(function (rep) { if (!opaque && !rep.ok) throw new Error(rep.status); f.reset(); dit(f.getAttribute("data-merci") || "Merci, votre message est bien parti."); })
          .catch(function () { dit(f.getAttribute("data-erreur") || "Le message n'a pas pu partir. Merci de réessayer ou d'écrire directement.", true); })
          .then(function () { if (bouton) bouton.disabled = false; });
        return;
      }
      var m = ""; try { m = win.atob(f.getAttribute("data-m") || ""); } catch (e) {}
      win.location.href = "mailto:" + m + "?subject=" + encodeURIComponent(f.getAttribute("data-objet") || "Message depuis le site") + "&body=" + encodeURIComponent(lignes.join("\n"));
      dit(f.getAttribute("data-merci") || "Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer.");
    });
  }

  /* ----- accordéon : un seul volet ouvert à la fois, si on l'a demandé ----- */
  function accordeon(r, etat) {
    var ds = tous(r, "details"), un = r.hasAttribute("data-un");
    if (etat.o && etat.n === ds.length) ds.forEach(function (d, j) { d.open = etat.o.indexOf(j) >= 0; });
    var connu = ds.map(function (d) { return d.open; });      // un volet ouvert d'origine s'annonce après coup : il ne doit pas refermer celui qu'on vient d'ouvrir
    ds.forEach(function (d, j) {
      d.addEventListener("toggle", function () {
        var souvre = d.open && !connu[j]; connu[j] = d.open;
        if (souvre && un) ds.forEach(function (x) { if (x !== d) x.open = false; });
        etat.n = ds.length; etat.o = []; ds.forEach(function (x, k) { if (x.open) etat.o.push(k); });
      });
    });
  }

  /* ----- onglets ----- */
  function onglets(r, etat) {
    var bs = tous(r, ".mepw-ong-t button"), cs = tous(r, ".mepw-ong-c");
    if (!bs.length) return;
    r.classList.add("mepw-js");
    var va = function (k) {
      k = borne(k, 0, bs.length - 1); etat.i = k;
      bs.forEach(function (b, j) { b.classList.toggle("on", j === k); b.setAttribute("aria-selected", j === k ? "true" : "false"); b.tabIndex = j === k ? 0 : -1; });
      cs.forEach(function (c, j) { c.classList.toggle("on", j === k); });
    };
    bs.forEach(function (b, j) {
      b.addEventListener("click", function () { va(j); });
      b.addEventListener("keydown", function (ev) { var d = ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : ev.key === "ArrowLeft" || ev.key === "ArrowUp" ? -1 : 0; if (!d) return; ev.preventDefault(); va((j + d + bs.length) % bs.length); bs[etat.i].focus(); });
    });
    va(etat.i || 0);
  }

  /* ----- compte à rebours ----- */
  function rebours(r) {
    var but = Date.parse(r.getAttribute("data-date")), fin = r.getAttribute("data-fin"), hote = r.closest("mep-a");
    var cases = {}; tous(r, "[data-u]").forEach(function (b) { cases[b.getAttribute("data-u")] = b; });
    var deux = function (v) { return (v < 10 ? "0" : "") + v; };
    var bat = function () {
      if (!r.isConnected) { win.clearInterval(h); return; }
      var s = Math.max(0, Math.floor((but - Date.now()) / 1000)), passe = !(but > Date.now());
      if (isNaN(but)) s = 0;
      var j = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
      if (!cases.j) hh += j * 24;
      if (!cases.j && !cases.h) m += hh * 60;
      if (cases.j) cases.j.textContent = j;
      if (cases.h) cases.h.textContent = deux(hh);
      if (cases.m) cases.m.textContent = deux(m);
      if (cases.s) cases.s.textContent = deux(sec);
      var montreFin = passe && fin === "texte" && !isNaN(but);
      r.classList.toggle("mepw-fini", montreFin);
      if (hote && !edition()) hote.style.display = passe && fin === "cacher" && !isNaN(but) ? "none" : "";
    };
    var h = win.setInterval(bat, 1000); bat();
  }

  /* ----- boutons de partage ----- */
  function partage(r) {
    var canon = doc.querySelector('link[rel="canonical"]'), url = (canon && canon.href) || win.location.href.split("#")[0], t = r.getAttribute("data-texte") || doc.title, e = encodeURIComponent;
    var adresses = { facebook: "https://www.facebook.com/sharer/sharer.php?u=" + e(url), x: "https://twitter.com/intent/tweet?url=" + e(url) + "&text=" + e(t), whatsapp: "https://wa.me/?text=" + e(t + " " + url),
      telegram: "https://t.me/share/url?url=" + e(url) + "&text=" + e(t), linkedin: "https://www.linkedin.com/sharing/share-offsite/?url=" + e(url), mail: "mailto:?subject=" + e(t) + "&body=" + e(url) };
    tous(r, "[data-p]").forEach(function (b) {
      var p = b.getAttribute("data-p");
      if (adresses[p]) { b.setAttribute("href", adresses[p]); return; }
      if (p === "natif" && !win.navigator.share) { b.parentNode.style.display = "none"; return; }
      b.addEventListener("click", function (ev) {
        ev.preventDefault(); if (edition()) return;
        if (p === "natif") { win.navigator.share({ title: t, url: url }).catch(function () {}); return; }
        var s = b.querySelector("span"), avant = s.textContent, fait = function () { s.textContent = "✓"; win.setTimeout(function () { s.textContent = avant; }, 1600); };
        if (win.navigator.clipboard && win.navigator.clipboard.writeText) win.navigator.clipboard.writeText(url).then(fait, function () {});
      });
    });
  }

  /* ----- bandeau défilant : assez de copies du texte pour ne jamais montrer de trou, et une vitesse en pixels par seconde ----- */
  function defilant(r) {
    var p = r.querySelector(".mepw-def-p"), u = p && p.firstElementChild;
    if (!u) return;
    var modele = u.cloneNode(true), vitesse = parseFloat(r.getAttribute("data-v")) || 60;
    var regle = function () {
      if (!r.isConnected) return;
      p.innerHTML = ""; p.appendChild(modele.cloneNode(true));
      var lu = p.firstElementChild.offsetWidth, lr = r.offsetWidth;      // largeurs de mise en page : une rotation de l'objet ne les fausse pas
      if (!lu || !lr) return;
      var n = Math.min(60, Math.ceil(lr / lu) + 1);
      for (var k = 1; k < 2 * n; k++) { var c = modele.cloneNode(true); c.setAttribute("aria-hidden", "true"); p.appendChild(c); }
      p.style.setProperty("--mw-d", Math.max(2, n * lu / vitesse).toFixed(2) + "s");
    };
    regle();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(regle);
    var l0 = r.offsetWidth;
    win.addEventListener("resize", function () { if (r.isConnected && r.offsetWidth !== l0) { l0 = r.offsetWidth; regle(); } });
  }

  var sortes = [["mepw-gal", galerie], ["mepw-film", film], ["mepw-menu", menu], ["mepw-form", formulaire], ["mepw-acc", accordeon], ["mepw-ong", onglets], ["mepw-reb", rebours], ["mepw-part", partage], ["mepw-def", defilant]];
  tous(doc, "mep-a .mepw").forEach(function (r) {
    if (r.__mw) return; r.__mw = 1;
    var hote = r.closest("mep-a"), etat = hote.__mwEtat || (hote.__mwEtat = {});
    sortes.forEach(function (s) { if (r.classList.contains(s[0])) { try { s[1](r, etat); } catch (e) { if (win.console) win.console.error(e); } } });
  });
  tous(doc, "mep-a img.mepw-zoom").forEach(function (im) {      // une image seule qui s'agrandit au clic
    if (im.__mw) return; im.__mw = 1;
    im.addEventListener("click", function (ev) { if (edition()) return; ev.preventDefault(); visionneuse([{ src: grande(im), alt: im.alt, leg: im.getAttribute("data-leg") || "" }], 0, null); });
  });
  // Une adresse qui finit par #nom : les ancres ajoutées n'existaient pas encore quand la page s'est ouverte, on y va maintenant.
  if (!doc.__mwAncre && win.location.hash.length > 1 && !edition()) {
    var cible = null; try { cible = doc.getElementById(decodeURIComponent(win.location.hash.slice(1))); } catch (e) {}
    if (cible && cible.closest("mep-a")) { doc.__mwAncre = 1; win.setTimeout(function () { cible.scrollIntoView(); }, 80); }
  }
}
