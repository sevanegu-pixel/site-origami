/* Origami Atelier : changer l'allure d'un bouton ou d'un menu déjà posé. Une fenêtre, à gauche de la page, montre tous les modèles de sa famille
   (modeles-boutons.js, modeles-boutons-plus.js, modeles-menus.js, modeles-menus-plus.js) : la souris sur une case le montre sur l'objet, un clic le garde.
   Ses mots, son adresse, ses liens et sa place restent les siens. L'agenda a la même chose dans son volet (agenda-reglages.js). */
"use strict";
const Habille = (() => {
  const GARDE = ["qd", "trav", "nosel", "pasimp", "svx", "inf"], ALLURE_G = ["rot", "fs", "lh", "ls", "al", "forme", "tr", "bords", "pad", "pt", "pb", "pl", "pr", "incx", "incy", "r3x", "r3y", "r3p", "r3o"];
  const SORTES = {
    bouton: { famille: "Boutons et liens", titre: "Changer l'allure du bouton", va: id => !!MODELES_BOUTONS_ID[id] },
    menu: { famille: "Menus et repères", titre: "Changer l'allure du menu", va: id => !/^(Sur le côté de l'écran|En bas du téléphone|Repères de la page)$/.test(GROUPES_CASES["mod:" + id] || "") },
  };
  const MODELES_BOUTONS_ID = Object.fromEntries(Object.keys(MODELES_BOUTONS).map(k => [mbId(k), k]));
  let bulle = null, type = "", mots = "";
  const sorteDe = s => { const a = s && ajoutDe(s); return a && SORTES[a.type] ? a.type : ""; };
  const cibles = () => (sels.length ? sels : [sel]).filter(s => sorteDe(s) === type);

  /* ---------- poser une allure ---------- */
  const demi = v => Math.round(v * 2) / 2;      // au demi-pixel : d'un modèle à l'autre, le milieu ne glisse pas
  function geo(g, f, petit, aussi) {   // g : la place d'un appareil ; f : ce que rend le modèle ; petit : au téléphone
    const w0 = g.w, h0 = g.h; ALLURE_G.forEach(k => delete g[k]); const gg = Object.assign({}, f.g, petit ? f.gm : null); ALLURE_G.forEach(k => { if (gg[k] != null) g[k] = copie(gg[k]); });
    let w = petit && f.gm && f.gm.w || f.w, h = petit && f.gm && f.gm.h || f.h;
    if (petit && !(f.gm && f.gm.w) && w > 300) { h = Math.round(h * 300 / w); if (g.fs) g.fs = Math.max(14, Math.round(g.fs * Math.max(0.55, 300 / w))); w = 300; }
    if (w0 == null || !aussi) return;
    g.w = w; delete g.wl; if ((g.acc || "g") === "c" && g.x != null) g.x = demi(g.x + (w0 - w) / 2);
    if (h0 != null) { g.h = h; if (g.y != null) g.y = demi(g.y + (h0 - h) / 2); }      // un bord tenu reste à sa place ; sinon, le milieu
  }
  function serre(s, f) {               // un mot plus long que celui du modèle : le bouton s'élargit ; un rond, une étiquette debout, une forme : ils grandissent
    const c = f.c || {}, e = trouve(s), l = e && e.querySelector("a"); if (!l) return;
    const it = P.el[s], g = it[appareil === "t" ? (it.t ? "t" : "d") : appareil];
    if (c.rond || c.sensx || f.g && f.g.forme) {
      for (let i = 0; i < 9 && (l.scrollWidth > l.clientWidth + 2 || l.scrollHeight > l.clientHeight + 2); i++) {
        const k = 1.16, debout = c.sensx && g.h < 460, w = debout ? g.w : Math.round(g.w * k), h = c.sensx && !debout ? g.h : Math.round(g.h * k); if (w > 420) break;
        if ((g.acc || "g") === "c" && g.x != null) g.x = demi(g.x - (w - g.w) / 2); if (g.y != null) g.y = demi(g.y - (h - g.h) / 2); g.w = w; g.h = h; rendu();
      }
      return;
    }
    const r = doc.createRange(); l.style.setProperty("white-space", "nowrap", "important"); r.selectNodeContents(l);
    const z = zoomSel(s) || 1, cs = win.getComputedStyle(l), large = r.getBoundingClientRect().width / z, fs = g.fs || parseFloat(cs.fontSize) || 16, pad = (parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)) / fs; l.style.removeProperty("white-space");
    const ic = c.ic && !/^(h|b|seul)$/.test(c.ic.ou || "") ? ((c.ic.t || 115) + (c.ic.e == null ? 45 : c.ic.e)) / 100 : 0, marge = (c.bd || {}).e ? 2 * c.bd.e + 4 : 4;
    ["d", "m", "t"].forEach(q => {       // les autres écrans se comptent d'après celui-ci : la largeur d'un mot suit la taille de ses lettres
      const h = it[q]; if (!h || h.w == null) return; const f0 = h.fs || fs, mw = q === "m" ? 350 : 1100, k = large / fs + ic + pad; if (k * f0 + marge <= h.w) return;
      const w = Math.min(Math.ceil(k * f0 + marge), mw); if (k * f0 + marge > mw) h.fs = Math.max(13, Math.floor((mw - marge) / k));      // encore trop long : des lettres plus petites
      if ((h.acc || "g") === "c" && h.x != null) h.x = demi(h.x - (w - h.w) / 2); h.w = w;
    });
  }
  function habille(s, id) {
    const a = ajoutDe(s), it = P.el[s], f = MODELES[id].fait(); if (!a || !it || !f || f.type !== a.type) return;
    const c = f.c || {}; GARDE.forEach(k => { if (it.c && it.c[k] != null) c[k] = it.c[k]; }); it.c = c;
    ["d", "m", "t"].forEach(q => { if (it[q]) geo(it[q], f, q === "m", a.type === "bouton"); });
    if (a.type === "menu") {
      const siens = a.data.items || [], ex = (f.data.items || []).filter(x => x && (x.img || x.ic)), d = f.data; a.data = d; a.data.items = siens;
      if (/^(cartes|bandes|rangs)$/.test(d.pr) || d.burger && /^(images|cartes)$/.test(d.vd)) { const im = ex.filter(x => x.img); if (im.length && !siens.some(x => x && x.img)) siens.forEach((x, i) => { x.img = im[i % im.length].img; }); }      // un menu en images : des images d'exemple, à changer
      if ((d.icp || ex.some(x => x.ic)) && !siens.some(x => x && x.ic)) siens.forEach((x, i) => { x.ic = symbolePour(x.l, i); });
      ["d", "m", "t"].forEach(q => { const g = it[q]; if (!g) return; if (f.g && f.g.h) g.h = f.g.h; else delete g.h; if (g.w == null) return; const coin = d.burger === "toujours", w = coin ? f.w : Math.max(g.w, Math.min(f.w, q === "m" ? 350 : d.pr ? 1120 : 760)); if (coin || g.w < 200) { if ((g.acc || "g") === "c" && g.x != null) g.x = demi(g.x + (g.w - w) / 2); g.w = w; } });
    }
    accentsTheme(a.data); accentsTheme(it.c); Lisible.ici(s); if (f.nom && /^(Menu|Bouton)/.test(it.alias || "")) it.alias = f.nom;
    rendu(); if (a.type === "bouton") { serre(s, f); rendu(); }
  }
  const geste = id => () => { cibles().forEach(s => habille(s, id)); valide(); peint(); };

  /* ---------- la fenêtre ---------- */
  function liste() {
    const F = FAMILLES_MODELES.find(x => x[0] === SORTES[type].famille), groupes = new Map(), q = mots.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/\s+/).filter(Boolean);
    (F ? F[1] : []).filter(SORTES[type].va).forEach(id => {
      const m = MODELES[id], g = GROUPES_CASES["mod:" + id] || "Autres"; if (q.length) { const t = `${m.nom} ${m.mots || ""} ${g}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); if (!q.every(x => t.includes(x))) return; }
      if (!groupes.has(g)) groupes.set(g, []); groupes.get(g).push(id); NOUVEAUX["hab:" + id] = geste(id);
    });
    const ordre = ORDRE_GROUPES[SORTES[type].famille] || [], rang = g => ordre.includes(g) ? ordre.indexOf(g) : 99;
    return [...groupes.keys()].sort((a, b) => rang(a) - rang(b)).map(g => `<h4>${esc(g)}</h4><div class="hab-cases${type === "menu" ? " larges" : ""}">${groupes.get(g).map(id => `<button type="button" data-hab="${id}" title="${esc(MODELES[id].nom)}">${vignette(id) || MODELES[id].mini || ""}<span>${esc(MODELES[id].nom)}</span></button>`).join("")}</div>`).join("") || `<p class="petit">Rien de ce nom-là.</p>`;
  }
  function peintListe() { const l = bulle.querySelector(".hab-liste"); l.innerHTML = liste(); l.scrollTop = 0; }
  function ferme() { if (!bulle) return; apercuFin(); bulle.remove(); bulle = null; }
  function ouvre() {
    const t = sorteDe(sel); if (!t) return; if (bulle && type === t) return ferme(); ferme(); type = t; mots = "";
    bulle = document.createElement("div"); bulle.id = "habille"; bulle.setAttribute("role", "dialog"); bulle.setAttribute("aria-label", SORTES[t].titre);
    bulle.innerHTML = `<header><b>${SORTES[t].titre}</b><button type="button" data-ferme title="Fermer (Échap)" aria-label="Fermer">✕</button></header><input type="search" placeholder="Chercher : billet, néon, papier…" aria-label="Chercher un modèle"><div class="hab-liste"></div><p class="petit">La souris sur une case le montre sur la page, un clic le garde. ${t === "menu" ? "Les liens restent." : "Le texte et le lien restent."}</p>`;
    document.body.appendChild(bulle); peintListe();
    const caseDe = ev => ev.target.closest && ev.target.closest("[data-hab]"); let h = 0;
    bulle.addEventListener("pointerover", ev => { const b = caseDe(ev); if (!b || b.contains(ev.relatedTarget)) return; clearTimeout(h); h = setTimeout(() => { if (bulle && cibles().length) apercuDebut("hab:" + b.dataset.hab, b); }, apercuEnCours ? 90 : 220); });
    bulle.addEventListener("pointerout", ev => { const b = caseDe(ev); if (!b || b.contains(ev.relatedTarget)) return; clearTimeout(h); if (!(ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest("[data-hab]"))) apercuFin(); });
    bulle.addEventListener("click", ev => {
      if (ev.target.closest("[data-ferme]")) return ferme(); const b = caseDe(ev); if (!b) return; clearTimeout(h); apercuFin(); if (!cibles().length) return ferme();
      Fil.clos(); geste(b.dataset.hab)(); bulle.querySelectorAll(".on").forEach(x => x.classList.remove("on")); b.classList.add("on"); dit(`« ${MODELES[b.dataset.hab].nom} » : ⌘Z pour revenir`);
    });
    bulle.querySelector("input").addEventListener("input", ev => { mots = ev.target.value; apercuFin(); peintListe(); });
    bulle.addEventListener("keydown", ev => { ev.stopPropagation(); if (ev.key === "Escape") ferme(); });
  }
  const suit = () => { if (bulle && !apercuEnCours && !enApercu && sorteDe(sel) !== type) ferme(); };      // un autre objet est choisi : elle s'en va (un autre bouton : elle reste, pour lui)
  const ligne = t => `<div class="outils hab-ouvre"><button type="button" data-act="habille" title="Tous les modèles, montrés sur la page quand la souris passe dessus">${SORTES[t].titre}…</button></div>`;
  return { ouvre, ferme, suit, ligne, habille, ouverte: () => !!bulle };
})();
FAITS_ELEMENTS.habille = () => Habille.ouvre();
