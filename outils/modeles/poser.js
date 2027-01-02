/* Joué dans l'éditeur (Origami Atelier, version « vierge ») par fabrique.js : compose un modèle de site à partir de sa recette
   (recettes.js) avec les fonctions mêmes de l'éditeur (creeSection, poseDans, changeTheme…), pour que ce qui est rangé soit exactement
   ce que l'appli aurait écrit. Rend les entrées de mise-en-page.json du modèle. */
"use strict";
window.MODELE = (() => {
  let th = null;                        // le thème du modèle en cours : les couleurs s'écrivent liées à lui
  const hexDe = id => { const c = th.couleurs.find(x => x.id === id); return c ? c.v : "#000000"; };
  const col = (id, a) => ecritLiee(id, hexDe(id), a);      // var(--mep-c3,#hex) : la couleur suit le thème du site où le modèle se pose
  const attends = (ok, ms = 15000) => new Promise((oui, non) => { const t = Date.now(); (function v() { let r = false; try { r = ok(); } catch (e) {} if (r) oui(r); else if (Date.now() - t > ms) non(new Error("trop long")); else setTimeout(v, 50); })(); });
  const pret = () => attends(() => doc && doc.readyState === "complete" && doc.querySelector("#mep-css") && doc.querySelector("#mep-page")).then(() => new Promise(r => setTimeout(r, 250)));

  function theme(t) {
    th = t;
    changeTheme(x => {
      x.couleurs = t.couleurs.map(c => Object.assign({}, c));
      x.textes = t.textes.map(s => Object.assign({ ital: "normal", maj: "none", ls: 0, color: col("c2") }, s, s.color ? { color: col(s.color) } : {}));
      x.n = { c: t.couleurs.length, t: t.textes.length };
    });
    policeSite(l => { l.length = 0; t.polices.forEach(n => l.push({ n })); });
  }
  let derniere = null;                  // la section posée juste avant : la suivante vient après elle
  /* Les polices d'une section, avant de la poser : ses textes se mesurent (Lisible.place, lisibles.js). */
  const gardees = new WeakMap();
  async function polices(s) {
    const l = new Set(), sty = id => th.textes.find(t => t.id === id) || {};
    (s.objets || []).forEach(o => { const c = o[4] || {}, t = sty(c.st), f = c.font || t.font || (o[0] !== "texte" && sty("t5").font); if (f) l.add(`${c.ital || t.ital || "normal"} ${c.gras || t.gras || 400} 20px ${String(f).split(",")[0]}`); });
    if (!gardees.has(doc)) gardees.set(doc, new Set()); const vues = gardees.get(doc), manque = [...l].filter(x => !vues.has(x)); if (!manque.length) return; manque.forEach(x => vues.add(x));
    policeSite(L => manque.forEach(x => { const n = (x.match(/"([^"]+)"/) || [])[1]; if (n && !L.some(y => y.n === n)) L.push({ n }); }));
    await Polices.charge(); Polices.poseTout(); posePolices();
    await Promise.all([...doc.querySelectorAll("link[rel=stylesheet],link[data-mep-police]")].filter(x => !x.sheet).map(x => new Promise(r => { ["load", "error"].forEach(n => x.addEventListener(n, r, { once: true })); setTimeout(r, 4000); })));
    await Promise.all(manque.map(x => doc.fonts.load(x).catch(() => 0)));
    manque.forEach(x => { if (!doc.fonts.check(x)) console.warn("police absente : " + x); });
  }
  async function section(s) {           // une section, puis ses objets ; rend sa clé. hb, hbm : sa hauteur se trouve toute seule, ses objets se suivent
    if (s.hb != null || s.hbm != null || (s.objets || []).some(o => [o[2], o[3]].some(p => p && (p.fb || typeof p.y === "string")))) { await polices(s); s = Lisible.place(Object.assign({ sorte: "section" }, s)); }
    const d = Object.assign({ h: s.h }, s.d || {}), m = Object.assign({ h: s.hm }, s.m || {});
    if (s.bords) { d.bords = copie(s.bords); m.bords = copie(s.mbords || s.bords); }
    const partage = s.partout ? { partout: true, place: s.place } : null;
    const k = creeSection({ d, m, c: copie(s.c || {}), alias: s.alias }, !partage && derniere && trouve(derniere) || null, partage);
    if (!partage) derniere = k;
    if (!trouve(k)) throw new Error("section pas posée : " + s.alias);
    if (partage) P.el[k].partout = true;
    (s.objets || []).forEach(o => { const c = copie(o[4] || {}); poseDans(k, o[0], copie(o[1]), copie(o[2]), copie(o[3]), c, o[5]); });
    rendu();
    return k;
  }
  function fond(c) { porteeRegleCommun(x => Object.assign(x, c)); rendu(); }      // le même pour toutes les pages (portee.js) : le changer une fois change tout le site
  function creePage(f, nom) {
    if (f !== "index.html") Object.assign(ficheDe(`${version}/${f}`, true), { cree: "vide", nom });
    else if (nom) nommePage(f, nom);
    marque(`${version}/${f}`);
  }
  async function compose(R) {
    finTexte(); if (doc) range();       // ce qui est à l'écran est rangé d'abord, puis tout part : le modèle part d'un site vide
    Object.keys(store.pages).forEach(k => { if (k.startsWith(version + "/")) { delete store.pages[k]; sales.add(k); } });
    page = "index.html"; listes(); ouvre(); await pret();
    theme(R.theme);
    R.pages.concat(R.autres || []).forEach(p => creePage(p.f, p.nom));
    fixePlan(R.pages.map(p => ({ f: p.f })).concat(R.horsMenu ? R.horsMenu.map(f => ({ f, hors: 1 })) : []));
    for (const [i, p] of R.pages.concat(R.autres || []).entries()) {
      page_(p.f); await pret();
      if (!i && R.fond) fond(R.fond(col));
      derniere = null;
      if (p.fond) { const e = P.el.body = P.el.body || { d: {}, m: {}, c: {}, nom: "Toute la page" }; Object.assign(e.c = e.c || {}, p.fond(col)); rendu(); }
      if (!i) { if (R.entete) await section(R.entete(col)); if (R.pied) await section(R.pied(col)); }
      for (const s of p.sections(col)) await section(s);
      rendu(); recadreAnciennes(); valide(); range();      // la boîte d'une ligne à la taille de son dessin, comme l'éditeur la remettrait en ouvrant la page (lignes.js) : un site neuf n'a rien à enregistrer
    }
    page_("index.html"); await pret();
    if (R.passage) Passages.change("*", R.passage);      // d'une page à l'autre (passages.js)
    Fil.clos(); range();
    const r = {}; Object.keys(store.pages).filter(k => k.startsWith(version + "/")).sort().forEach(k => { r[k] = store.pages[k]; });
    return JSON.parse(JSON.stringify(r));
  }
  function page_(f) { finTexte(); if (doc) range(); page = f; listes(); ouvre(); }
  return { compose, col, pret };
})();
