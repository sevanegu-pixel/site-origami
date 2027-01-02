/* Origami Atelier : la fenêtre « Passages d'une page à l'autre » (fenêtre de l'appli, flottant.js) : comment une page du site laisse la place à la suivante,
   pour tout le site, et page par page. Chaque passage est dessiné par passage.js, le même fichier que sur le site ; ici, ses noms, ses réglages, ses
   aperçus, et l'endroit où c'est rangé :
     pages["<version>/*"].page.passage       celui de tout le site : { t, s, d, r, cs, n, a, g, x, l } (voir passage.js), et q, h, ph, rv
     pages["<version>/<page>"].page.passage   celui qu'on voit en arrivant sur cette page ; { t: "non" } : aucun ; rien : celui du site
   mep.py (pose_passage) l'écrit dans les pages fabriquées. Jusqu'au 2027-01-02, il était dans « Toute la page » (el.body.c.pas) : il y est encore lu, et
   passe dans la fiche au premier changement. */
"use strict";
const FAMILLES_PASSAGES = { doux: "Doux", glisses: "Glissés", volets: "Volets", formes: "Formes", morceaux: "Morceaux", espace: "Dans l'espace", rideaux: "Rideaux", accidents: "Accidents" };
const PASSAGES = {                    // [nom, famille, ce qui se règle : { s : de quel côté, n : [nom, min, max, d'office], a : nom de l'ampleur, c : [[nom, couleur d'office], …], x : un texte, g : un tirage au sort, clic : il part de l'endroit du clic, v : où l'on voit le mieux son milieu }]
  fondu: ["Fondu", "doux", {}], couleur: ["Par une couleur", "doux", { c: [["Entre les deux", "#000000"]], v: 0.34 }], flou: ["Dans le flou", "doux", { a: "Flou" }], zoom: ["Zoom avant", "doux", { a: "Force", v: 0.45 }], recule: ["Zoom arrière", "doux", { a: "Force", c: [["Derrière", "#000000"]], v: 0.45 }],
  balaye: ["Fondu qui balaie", "doux", { s: 1, a: "Largeur du fondu" }], flash: ["Éblouissement", "doux", { a: "Force", v: 0.6 }], noirblanc: ["Par le noir et blanc", "doux", {}],
  glisse: ["Glissé", "glisses", { s: 1 }], couvre: ["Par-dessus", "glisses", { s: 1, a: "Recul de l'ancienne" }], decouvre: ["Découvert", "glisses", { s: 1, a: "Élan de la nouvelle" }], cartes: ["Cartes", "glisses", { s: 1, a: "Recul", c: [["Derrière", "#1d1150"]], v: 0.58 }],
  chute: ["Décrochée", "glisses", { s: 1, a: "Balancement", v: 0.3 }], trapeze: ["Trapèze", "glisses", { s: 1, a: "Balancement", v: 0.28 }],
  volet: ["Volet droit", "volets", { s: 1 }], biais: ["Volet en biais", "volets", { s: 1, a: "Biais" }], tordu: ["Volet tordu", "volets", { s: 1, n: ["Angles", 2, 40, 8], a: "Torsion", g: 1 }], vague: ["Vague", "volets", { s: 1, n: ["Vagues", 1, 12, 3], a: "Hauteur" }],
  dents: ["Dents de scie", "volets", { s: 1, n: ["Dents", 2, 40, 9], a: "Longueur" }], dechire: ["Papier déchiré", "volets", { s: 1, a: "Déchirure", c: [["La fibre", "#ffffff"]], g: 1 }], milieu: ["Par le milieu", "volets", { s: 1, a: "Biais", v: 0.45 }],
  cercle: ["Cercle", "formes", { clic: 1, v: 0.3 }], losange: ["Losange", "formes", { a: "Tour", clic: 1 }], triangle: ["Triangle", "formes", { a: "Tour", clic: 1 }], etoile: ["Étoile", "formes", { n: ["Branches", 3, 24, 5], a: "Tour", clic: 1, v: 0.45 }], tache: ["Tache", "formes", { a: "Coulures", g: 1, clic: 1 }],
  iris: ["Iris du cinéma", "formes", { c: [["Entre les deux", "#000000"]], clic: 1, v: 0.62 }], paupiere: ["Paupière", "formes", { a: "Courbe", c: [["Paupière", "#000000"]], v: 0.6 }], spirale: ["Spirale", "formes", { n: ["Tours", 2, 14, 5], a: "Tourne" }], helice: ["Hélice", "formes", { s: 1, n: ["Pales", 1, 16, 1], v: 0.55 }],
  damier: ["Damier", "morceaux", { s: 1, n: ["Cases", 2, 20, 8] }], mosaique: ["Mosaïque", "morceaux", { n: ["Carreaux", 3, 22, 11], g: 1 }], stores: ["Stores", "morceaux", { s: 1, n: ["Lames", 2, 40, 9] }], lames: ["Lames tordues", "morceaux", { s: 1, n: ["Lames", 2, 24, 7], a: "Torsion", g: 1 }],
  eclats: ["Éclats de papier", "morceaux", { s: 1, n: ["Éclats", 2, 14, 7], a: "Désordre", g: 1 }], points: ["Trame de points", "morceaux", { s: 1, n: ["Points", 4, 20, 12] }], feutre: ["Au feutre", "morceaux", { n: ["Traits", 3, 20, 7], a: "Tremblé", g: 1 }],
  tournee: ["Page tournée", "espace", { s: 1, v: 0.35 }], porte: ["Porte", "espace", { s: 1, a: "Recul de la nouvelle", c: [["Derrière", "#000000"]], v: 0.38 }], cube: ["Cube", "espace", { s: 1, a: "Recul", c: [["Derrière", "#000000"]], v: 0.55 }], bascule: ["Carte retournée", "espace", { s: 1, a: "Recul", c: [["Derrière", "#000000"]], v: 0.66 }], pli: ["Pli en diagonale", "espace", { s: 1, c: [["Dos de la feuille", "#ffffff"]], g: 1, v: 0.48 }],
  rideau: ["Rideau de théâtre", "rideaux", { n: ["Plis", 3, 16, 7], a: "Balancement", c: [["Tissu", "#b0122b"], ["Frange", "#ffd23f"]], g: 1, v: 0.28 }], bandes: ["Bandes tordues", "rideaux", { s: 1, n: ["Bandes", 2, 20, 6], a: "Torsion", c: [["Première", "#9781ff"], ["Deuxième", "#1d1150"], ["Troisième", "#ffd23f"]], g: 1, v: 0.3 }],
  encre: ["Encre", "rideaux", { n: ["Taches", 4, 40, 12], a: "Coulures", c: [["Encre", "#0c0714"]], g: 1, v: 0.7 }], gribouille: ["Gribouillis", "rideaux", { n: ["Traits", 5, 30, 13], a: "Tremblé", c: [["Crayon", "#9781ff"]], g: 1, v: 0.24 }],
  pliage: ["Pliages", "rideaux", { s: 1, n: ["Triangles", 3, 16, 7], c: [["Papier", "#9781ff"], ["Son autre ton", "#7a5cf0"], ["Quelques-uns", "#ffffff"]], g: 1, v: 0.2 }], confettis: ["Confettis", "rideaux", { n: ["Confettis", 60, 900, 320], a: "Taille", c: [["Première", "#9781ff"], ["Deuxième", "#ffd23f"], ["Troisième", "#ff5a5f"]], g: 1, v: 0.5 }],
  nom: ["Nom de la page", "rideaux", { s: 1, x: 1, a: "Tremblement", c: [["Fond", "#1d1150"], ["Lettres", "#9781ff"]], g: 1, v: 0.5 }], projecteur: ["Projecteur", "rideaux", { a: "Taille du rond", c: [["Le noir", "#000000"]], g: 1, v: 0.64 }],
  glitch: ["Glitch", "accidents", { n: ["Tranches", 4, 40, 16], a: "Force", c: [["Première", "#00e5ff"], ["Deuxième", "#ff2e88"]], g: 1, v: 0.5 }], tele: ["Télé éteinte", "accidents", { c: [["Écran éteint", "#000000"]], v: 0.2 }], pellicule: ["Pellicule qui saute", "accidents", { a: "Tremblement", c: [["Entre les images", "#000000"]], g: 1, v: 0.37 }], neige: ["Plus de signal", "accidents", { a: "Force", g: 1, v: 0.2 }],
};
const RYTHMES_PASSAGES = { doux: "Doux", vif: "Vif au départ", lance: "Il prend son élan", regulier: "Régulier", ressort: "Comme un ressort", rebond: "Il rebondit", saccade: "Par saccades" };
const Passages = (() => {
  const TOUS = "*", COTES = [["", "De droite"], ["g", "De gauche"], ["b", "D'en bas"], ["h", "D'en haut"]], DEPART = ["tordu", "pli", "eclats", "biais", "encre", "cercle"], TAILLE = [1280, 800];
  let R = null, sur = TOUS, famille = "", essai = null, jeu = null, montreEnCours = 0, sourdine = null;      // sur : ce qu'on règle, « * » ou une page ; essai : un réglage en train de bouger, pas encore noté
  const clef = f => f === TOUS ? clePartout() : `${version}/${f}`, calme = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  const vieux = e => (((e.el || {}).body || {}).c || {}).pas;
  /* ----- ce qui est choisi ----- */
  function note(f) { const e = store.pages[clef(f)] || {}, p = (e.page || {}).passage || vieux(e); return p && p.t && (p.t === "non" || p.t === "hasard" || PASSAGES[p.t]) ? p : p && f === TOUS ? Object.assign({}, p, { t: "" }) : null; }
  const duSite = () => note(TOUS) || {}, de = f => f === TOUS ? duSite() : note(f) || duSite();      // ce qu'on voit en arrivant sur cette page
  const nomDuPassage = p => !p || !p.t || p.t === "non" ? "aucun" : p.t === "hasard" ? "surprise" : PASSAGES[p.t][0];
  const mot = f => { const p = note(f); return f === TOUS ? nomDuPassage(p) : p ? nomDuPassage(p) : "comme le site"; };
  const ses = () => pagesVersion().filter(f => note(f));      // les pages qui ont le leur
  function propre(p) {                // sans ce qui ne dit rien
    if (!p) return null; const r = {}, d = (PASSAGES[p.t] || [])[2] || {};
    ["t", "s", "d", "r", "n", "a", "g", "x", "q"].forEach(k => { if (p[k] != null && p[k] !== "") r[k] = p[k]; }); if (r.r === "origine") delete r.r;
    const cs = (p.cs || (p.c ? [p.c] : [])).slice(0, (d.c || []).length); while (cs.length && !cs[cs.length - 1]) cs.pop(); if (cs.length) r.cs = Array.from(cs, c => c || "");
    if (p.t === "hasard") r.l = (p.l || DEPART).filter(t => PASSAGES[t]); ["h", "ph"].forEach(k => { if (p[k]) r[k] = 1; }); if (p.rv === 0) r.rv = 0;
    return Object.keys(r).length ? r : null;
  }
  function demenage() {               // les passages notés dans « Toute la page » (avant le 2027-01-02) passent dans la fiche
    const v = version + "/"; Object.keys(store.pages).forEach(k => {
      const e = store.pages[k], p = !k.indexOf(v) && vieux(e); if (!p) return;
      delete e.el.body.c.pas; if (PASSAGES[p.t]) { const fi = ficheDe(k, true); if (!fi.passage) fi.passage = propre(p); } e.out = sortie(k, e); nettoie(k); marque(k);
    });
    [P.el.body, (P.com || {}).body].forEach(x => { if (x && x.c) delete x.c.pas; });
  }
  function change(f, p, nom) {        // donne ce passage à tout le site ou à une page ; rien : celui du site
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour changer les passages."); return false; }
    const k = clef(f), fait = () => { demenage(); const fi = ficheDe(k, true); p = propre(p); if (p) fi.passage = p; else delete fi.passage; nettoie(k); marque(k); };
    if (typeof Fil === "undefined") fait(); else Fil.geste(nom || "Passage d'une page à l'autre", fait, f === TOUS ? {} : { page: f });
    suit(); return true;
  }
  function suit() { peintPages(); if (sel === "body" || !sel) peint(); if (R) repeint(); }      // la fenêtre « Pages », le volet de droite et cette fenêtre montrent la même chose
  const courant = () => essai || (sur === TOUS ? duSite() : note(sur) || {});

  /* ----- les vignettes ----- */
  const PAGE_A = '<div class="psg-a"></div>', PAGE_N = '<div class="psg-n"></div>';
  function vignette(h, p) {           // le même passage, sur deux petites pages dessinées : arrêté en son milieu, il joue sous la souris
    const d = h.ownerDocument, e = d.createElement("i"), t = p.t, def = PASSAGES[t] && PASSAGES[t][2]; e.className = "psg-mini"; e.innerHTML = PAGE_A + PAGE_N + (def ? "<canvas></canvas>" : ""); h.insertBefore(e, h.firstChild); if (!def) { e.classList.add("rien"); return; }
    const S = { a: e.children[0], n: e.children[1], c: e.children[2] }, q = { nom: "Page", police: "Georgia,serif", x: 50, y: 50 }, pose = k => { if (e.__jeu) e.__jeu.arrete(); S.w = e.clientWidth || 110; S.h = e.clientHeight || 69; e.__jeu = MepPassage.joue(S, p, Object.assign({ fixe: k }, q)); };
    pose(def.v || 0.5); let dessus = false; e.__pose = () => { if (!dessus) pose(def.v || 0.5); };
    const tourne = () => { if (!dessus || !e.isConnected) return pose(def.v || 0.5); if (e.__jeu) e.__jeu.arrete(); const j = e.__jeu = MepPassage.joue(S, Object.assign({}, p, { d: Math.min(1700, Math.max(900, MepPassage.duree(p))) }), Object.assign({ garde: true }, q)); j.fin.then(() => setTimeout(() => { if (e.__jeu === j) tourne(); }, 420)); };
    h.addEventListener("pointerenter", () => { if (calme()) return; dessus = true; tourne(); }); h.addEventListener("pointerleave", () => { if (dessus) { dessus = false; pose(def.v || 0.5); } });
  }

  /* ----- les deux vraies pages, en petit ----- */
  const adresse = f => new URL(`../${version}/${f}`, location.href).href;
  const existe = D => { try { const d = D.contentDocument; return !!d && !!d.body && !!d.querySelector("header,main,mep-s,#mep-page,footer"); } catch (e) { return false; } };
  const depart = () => { const l = pagesVersion().filter(f => f !== ERREUR); return sur === TOUS ? page : page !== sur ? page : l.find(f => f !== sur) || page; }, arrivee = () => { const l = pagesVersion().filter(f => f !== ERREUR); return sur !== TOUS ? sur : l[(l.indexOf(page) + 1) % l.length] || page; };
  function fausse(d, f) { const e = d.createElement("div"); e.className = "psg-fausse"; e.textContent = nomPage(f); return e; }
  function nue(x) { const d = x.contentDocument, st = d.createElement("style"); st.textContent = "html:root{scrollbar-width:none!important}html:root::-webkit-scrollbar{display:none!important}.vbar{display:none!important}"; d.head.appendChild(st); }      // sans la barre de défilement ni le sélecteur de versions de l'aperçu
  function monte() {                  // met dans l'écran de la fenêtre la page qui part et celle qui arrive
    const E = R.querySelector(".psg-ecran"); if (!E) return; const cle = version + depart() + "|" + arrivee(); if (E.dataset.cle === cle) return; if (jeu) { jeu.arrete(); jeu = null; } E.dataset.cle = cle; E.innerHTML = '<div class="psg-p"></div><div class="psg-p"></div><canvas></canvas>'; const d = R.ownerDocument;
    [depart(), arrivee()].forEach((f, i) => { const h = E.children[i], x = d.createElement("iframe"); h.appendChild(fausse(d, f)); x.tabIndex = -1; x.title = nomPage(f); x.setAttribute("aria-hidden", "true"); x.onload = () => { if (!existe(x)) { x.remove(); return; } nue(x); const g = h.querySelector(".psg-fausse"); if (g) g.remove(); }; x.src = adresse(f); h.appendChild(x); }); E.children[1].style.visibility = "hidden";
    echelle();
  }
  function echelle() { const S = R && R.querySelector(".psg-scene"), E = S && S.querySelector(".psg-ecran"); if (E) E.style.transform = `scale(${S.clientWidth / TAILLE[0]})`; }
  function joueScene(retour) {        // joue le passage en cours dans l'écran de la fenêtre
    const E = R && R.querySelector(".psg-ecran"), p = propre(courant()); if (!E || !E.children.length) return; if (jeu) { jeu.arrete(); jeu = null; }
    const v = p && p.t ? p : sur === TOUS ? null : p ? null : duSite(); E.children[1].style.visibility = "hidden"; if (!v || !v.t || v.t === "non") return;
    const j = jeu = MepPassage.joue({ a: E.children[0], n: E.children[1], c: E.children[2], w: TAILLE[0], h: TAILLE[1], z: 0.6 }, v, { nom: nomPage(arrivee()), police: policeTitre(), garde: true, x: 50, y: 50, retour }); if (!j) return;
    j.fin.then(() => setTimeout(() => { if (jeu === j) { j.arrete(); jeu = null; E.children[1].style.visibility = "hidden"; } }, 900));
  }
  const policeTitre = () => { try { return win.getComputedStyle(doc.querySelector("h1,h2") || doc.body).fontFamily; } catch (e) { return "serif"; } };

  /* ----- en grand, à la place de la page ouverte ----- */
  async function montre(f, o) {       // la page ouverte s'en va comme sur le site, la page f arrive. o.suite : on y reste (mode « Naviguer ») ; sinon, la page ouverte revient
    o = o || {}; const p = o.p || de(f); if (!doc || !p || !p.t || p.t === "non") return false; const n = ++montreEnCours, d0 = doc, W = frame.clientWidth, H = frame.clientHeight, c = document.createElement("canvas"); let x = document.createElement("iframe");
    c.className = x.className = "psg-arrive"; x.style.visibility = "hidden"; x.title = nomPage(f); cadre.append(x, c); document.body.classList.add("psg-joue");
    const range_ = () => { x.remove(); c.remove(); if (n === montreEnCours) document.body.classList.remove("psg-joue"); };
    await new Promise(ok => { const t = setTimeout(ok, 5000); x.onload = () => { clearTimeout(t); setTimeout(ok, 120); }; x.src = adresse(f); });
    if (n !== montreEnCours || doc !== d0) { range_(); return false; }
    if (existe(x)) nue(x); else { const g = fausse(document, f), cs = win.getComputedStyle(doc.body); g.classList.add("psg-arrive"); g.style.color = cs.color; g.style.background = [doc.body, doc.documentElement].map(e => win.getComputedStyle(e).backgroundColor).find(v => !/^(transparent|rgba\(0, 0, 0, 0\))$/.test(v)) || "#fff"; x.replaceWith(g); x = g; }
    const j = MepPassage.joue({ a: frame, n: x, c, w: W, h: H }, p, { nom: nomPage(f), police: policeTitre(), x: o.x, y: o.y, garde: true }); if (!j) { range_(); return false; } await j.fin;
    if (o.suite) return () => { j.arrete(); range_(); };
    await new Promise(ok => setTimeout(ok, 800)); j.arrete(); x.style.zIndex = 3; x.style.transition = "opacity .35s"; x.style.opacity = 0; await new Promise(ok => setTimeout(ok, 380)); range_(); return true;
  }
  function suitLiens(d) {             // en « Naviguer », un lien vers une autre page joue son passage, comme sur le site (brancheCadre, editeur.js)
    d.addEventListener("click", ev => {
      const a = ev.target.closest && ev.target.closest("a[href]"); if (mode !== "nav" || ev.defaultPrevented || !a || a.target === "_blank" || a.hasAttribute("download") || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
      const u = new URL(a.href, d.baseURI), s = u.pathname.split("/"), f = s.pop() || "index.html", p = de(f); if (u.protocol + u.host !== location.protocol + location.host || s.pop() !== version || f === page || !pagesVersion().includes(f) || calme() || !p.t || p.t === "non" || (duSite().q === "menu" && !a.closest("nav,header,.mepw-menu,.mepw-nav,mep-o"))) return;
      ev.preventDefault(); const r = [ev.clientX / win.innerWidth * 100, ev.clientY / win.innerHeight * 100];
      montre(f, { x: r[0], y: r[1], suite: true }).then(fin => { if (typeof fin !== "function") { if (fin === false && doc === d) ouvrePage(f); return; } let fait = false; const net = () => { if (!fait) { fait = true; setTimeout(fin, 260); } }; frame.addEventListener("load", net, { once: true }); setTimeout(net, 6000); frame.style.visibility = "hidden"; ouvrePage(f); });
    });
  }

  /* ----- la fenêtre ----- */
  const rangee = (l, h) => `<div class="rang"><label>${l}</label><div class="duo">${h}</div></div>`, curseur = (l, k, a, b, pas, v, ph, u) => rangee(l, `<input type="range" data-v="${k}" min="${a}" max="${b}" step="${pas}" value="${v == null ? ph : v}"><input type="number" data-v="${k}" min="${a}" max="${b}" step="${pas}" value="${v == null ? "" : v}" placeholder="${ph}"${u ? ` title="${u}"` : ""}>`);
  const pastilles = (i, c) => `<input type="color" data-coul="${i}" value="${c}"><div class="pastilles">${couleursTheme().map(x => `<i style="background:${x.v}" data-teinte="${esc(String(x.v).slice(0, 7))}" data-pour="${i}" title="Thème : ${esc(x.nom || x.id)}"></i>`).join("")}</div>`;
  const officeDuree = t => MepPassage.duree({ t });
  function reglagesDe(p) {            // ce qui se règle pour ce passage-là
    const d = PASSAGES[p.t] && PASSAGES[p.t][2]; if (p.t === "hasard") return `<p class="petit">À chaque page, l'un de ceux qui sont cochés ci-dessous, au hasard. Un clic sur un passage le coche ou l'enlève (${(p.l || DEPART).length} cochés).</p>` + curseur("Durée", "d", 200, 4000, 50, p.d, 800, "en millièmes de seconde ; vide : celle de chacun");
    if (!d) return ""; const cs = p.cs || (p.c ? [p.c] : []);
    return (d.s ? rangee("Elle arrive", `<select data-v="s">${COTES.map(x => `<option value="${x[0]}"${(p.s || "") === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`) : "") + curseur("Durée", "d", 100, 4000, 50, p.d, officeDuree(p.t), "en millièmes de seconde")
      + rangee("Rythme", `<select data-v="r"><option value="">Celui de ce passage</option>${Object.keys(RYTHMES_PASSAGES).map(r => `<option value="${r}"${p.r === r ? " selected" : ""}>${RYTHMES_PASSAGES[r]}</option>`).join("")}</select>`)
      + (d.n ? curseur(d.n[0], "n", d.n[1], d.n[2], 1, p.n, d.n[3]) : "") + (d.a ? curseur(d.a, "a", 0, 300, 5, p.a, 100, "100 : comme d'origine") : "")
      + (d.x ? rangee("Texte", `<input type="text" data-v="x" value="${esc(p.x || "")}" placeholder="le nom de la page">`) : "") + (d.c || []).map((c, i) => rangee(c[0], pastilles(i, cs[i] || c[1]))).join("")
      + (d.clic ? '<p class="petit">Il s\'ouvre depuis l\'endroit où l\'on a cliqué.</p>' : "") + `<div class="outils">${d.g ? '<button data-a="tirage" title="Le même passage, avec d\'autres formes tirées au sort">Autre tirage</button>' : ""}<button data-a="origine" title="Durée, rythme, couleurs… comme au départ">Comme au départ</button></div>`;
  }
  function options(p) {               // ce qui vaut pour tous les passages du site
    const l = ses(); return `<h4>Pour tous les passages du site</h4>
      ${rangee("Ils se jouent", `<div class="segs"><button data-q=""${p.q === "menu" ? "" : ' class="on"'}>À chaque lien</button><button data-q="menu"${p.q === "menu" ? ' class="on"' : ""}>Depuis un menu seulement</button></div>`)}
      <div class="rang seul"><label><input type="checkbox" data-o="rv"${p.rv === 0 ? "" : " checked"}> « Page précédente » le joue à l'envers</label></div>
      <div class="rang seul"><label><input type="checkbox" data-o="h"${p.h ? " checked" : ""}> L'en-tête reste en place, seul le reste change</label></div>
      <div class="rang seul"><label><input type="checkbox" data-o="ph"${p.ph ? " checked" : ""}> Une photo cliquée grandit jusqu'à sa place dans l'autre page</label></div>
      ${l.length ? `<p class="petit">${l.length === 1 ? "Une page a le sien" : l.length + " pages ont le leur"} : ${l.map(f => `<button class="lien" data-f="${esc(f)}">${esc(nomPage(f))}</button> (${esc(mot(f))})`).join(", ")}. <button class="lien" data-a="toutes">Toutes comme le site</button></p>` : ""}
      <p class="petit">Le visiteur les voit dans Chrome, Edge et Safari (depuis la fin 2024). Dans un navigateur plus ancien, ou s'il a demandé moins de mouvement à son ordinateur, la page change simplement.</p>`;
  }
  function html() {
    const p = courant(), mien = sur !== TOUS && !!note(sur), t = p.t || "", suit_ = sur !== TOUS && !mien, l = p.l || DEPART, surprise = t === "hasard";
    const ligne = (f, nom, sous) => `<button data-f="${esc(f)}" class="${f === sur ? "on" : ""}${f !== TOUS && note(f) ? " sien" : ""}${sous ? " n1" : ""}"><b>${esc(nom)}</b>${f === TOUS || note(f) ? `<small>${esc(mot(f))}</small>` : ""}</button>`, sousP = new Set(); planSite().forEach(x => { if (x.f) (x.sous || []).forEach(y => { if (y.f) sousP.add(y.f); }); });
    const liste = Object.keys(PASSAGES).filter(k => !famille || PASSAGES[k][1] === famille);
    return `<nav class="psg-pages">${ligne(TOUS, "Tout le site")}<h4>Page par page</h4><p class="petit">D'office, chacune suit le site.</p>${pagesVersion().map(f => ligne(f, nomPage(f), sousP.has(f))).join("")}</nav>
    <div class="psg-corps"><h3>${sur === TOUS ? "D'une page à l'autre, sur tout le site" : `En arrivant sur « ${esc(nomPage(sur))} »`}</h3>
      ${sur === TOUS ? "" : `<div class="segs psg-qui"><button data-pour="site"${suit_ ? ' class="on"' : ""}>Comme le site (${esc(nomDuPassage(duSite()))})</button><button data-pour="sien"${mien && t !== "non" ? ' class="on"' : ""}>Le sien</button><button data-pour="non"${t === "non" ? ' class="on"' : ""}>Aucun</button></div>`}
      <div class="psg-haut"><div class="psg-montre"><div class="psg-scene" title="Rejouer"><div class="psg-ecran"></div></div><div class="outils"><button data-a="joue" class="fort"${(suit_ ? duSite() : p).t && t !== "non" ? "" : " disabled"}>▶ Rejouer</button><button data-a="envers" title="Ce que fait « Page précédente »"${(suit_ ? duSite() : p).t && t !== "non" ? "" : " disabled"}>◀ À l'envers</button><button data-a="grand" title="La page ouverte dans l'appli s'en va, l'autre arrive, et elle revient"${(suit_ ? duSite() : p).t && t !== "non" ? "" : " disabled"}>Voir en grand</button></div></div>
        <div class="psg-regl"><div>${suit_ ? `<p class="petit">Cette page suit le site. « Le sien » lui donne son propre passage ; « Aucun » : elle s'affiche d'un coup.</p>` : t === "non" ? `<p class="petit">Cette page s'affiche d'un coup, sans passage.</p>` : t ? `<h4>${esc(surprise ? "Surprise" : PASSAGES[t][0])}</h4>${reglagesDe(p)}` : `<p class="petit">Aucun passage pour l'instant : les pages changent d'un coup. En choisir un ci-dessous ; la souris dessus le fait jouer.</p>`}</div></div></div>
      <div class="psg-bas">      ${suit_ || t === "non" ? "" : `<div class="psg-fam"><button data-fam=""${famille ? "" : ' class="on"'}>Tous</button>${Object.keys(FAMILLES_PASSAGES).map(k => `<button data-fam="${k}"${famille === k ? ' class="on"' : ""}>${FAMILLES_PASSAGES[k]}</button>`).join("")}</div>
      <div class="psg-grille">${sur === TOUS && !famille ? `<button data-t="" class="${t ? "" : "on"}"><span>Aucun</span></button>` : ""}${famille ? "" : `<button data-t="hasard" class="${surprise ? "on" : ""}"><i class="psg-mini surprise">?</i><span>Surprise</span></button>`}${liste.map(k => `<button data-t="${k}" class="${surprise ? l.includes(k) ? "coche" : "" : k === t ? "on" : ""}"><span>${esc(PASSAGES[k][0])}</span></button>`).join("")}</div>`}
      ${sur === TOUS ? `<div class="psg-opt">${options(p)}</div>` : ""}</div></div>`;
  }
  function repeint(force) {
    if (!R || !R.isConnected) return; if (sur !== TOUS && !pagesVersion().includes(sur)) sur = TOUS;
    const h = html(), T = R.querySelector(".psg-tout"); if (T.__html === h && !force) return; T.__html = h;
    const E = R.querySelector(".psg-ecran"), lieux = [".psg-corps", ".psg-pages", ".psg-bas", ".psg-regl>div"], y = lieux.map(s => (R.querySelector(s) || "").scrollTop || 0), a = R.ownerDocument.activeElement, tenu = a && R.contains(a) && a.dataset.v ? [a.dataset.v, a.type] : null;
    const neuf = R.ownerDocument.createElement("div"); neuf.innerHTML = h; if (E) neuf.querySelector(".psg-ecran").remove();
    /* L'écran et la grille restent en place quand ils ne changent pas : les deux pages ne se rechargent pas, les vignettes ne se redessinent pas. */
    const sigG = x => [...x.querySelectorAll(".psg-grille>button")].map(b => b.dataset.t).join(), G = R.querySelector(".psg-grille"), G2 = neuf.querySelector(".psg-grille");
    if (G && G2 && sigG(R) === sigG(neuf)) { [...G2.children].forEach((b, i) => { G.children[i].className = b.className; }); G2.replaceWith(G); } else if (G2) [...G2.children].forEach(b => { if (b.dataset.t !== "hasard") vignettes.push([b, { t: b.dataset.t }]); });
    T.replaceChildren(...neuf.childNodes); if (E) R.querySelector(".psg-scene").appendChild(E);
    lieux.forEach((s, i) => { const x = R.querySelector(s); if (x) x.scrollTop = y[i]; }); if (tenu) { const x = [...R.querySelectorAll(`[data-v="${tenu[0]}"]`)].find(x => x.type === tenu[1]); if (x) x.focus(); }
    monte(); echelle(); dessine();
  }
  let vignettes = [];
  function dessine() {                // les vignettes se dessinent par petits paquets : la fenêtre s'ouvre tout de suite
    const W = R && R.ownerDocument.defaultView; if (!W || !vignettes.length || sourdine) return; sourdine = true;
    W.setTimeout(() => { sourdine = null; if (!R) { vignettes = []; return; } vignettes.splice(0, 10).forEach(([b, p]) => { if (b.isConnected && !b.querySelector(".psg-mini")) vignette(b, p); }); dessine(); }, 0);
  }
  function prend(q, fini, nom) {      // change le passage en cours. fini : faux pendant qu'un curseur glisse
    const p = Object.assign({}, courant(), q); Object.keys(q).forEach(k => { if (q[k] === undefined) delete p[k]; });
    if (!fini) { essai = p; return; } essai = null; const cle = JSON.stringify(propre(p)), avant = JSON.stringify(propre(sur === TOUS ? duSite() : note(sur))); if (cle === avant) { repeint(); return; }
    if (change(sur, p, nom)) joueScene();
  }
  function choisitPassage(t) {
    const p = courant(), gard = {}; if (sur === TOUS) ["q", "h", "ph", "rv"].forEach(k => { if (p[k] != null) gard[k] = p[k]; });
    if (p.t === "hasard" && t && t !== "hasard") { let l = (p.l || DEPART).slice(); l = l.includes(t) ? l.filter(x => x !== t) : l.concat(t); if (l.length < 2) { dit("Il en faut au moins deux pour une surprise."); return; } prend({ l }, true); return; }
    const q = t && p.t && PASSAGES[t] && PASSAGES[p.t] ? { s: PASSAGES[t][2].s ? p.s : undefined } : {}; essai = null; change(sur, Object.assign({ t }, q, t === "hasard" ? { l: DEPART } : {}, gard), t ? "Passage : " + (PASSAGES[t] ? PASSAGES[t][0] : "surprise") : "Plus de passage"); joueScene();
  }
  const GESTES = {
    joue: () => joueScene(), envers: () => joueScene(true), grand: () => montre(arrivee(), { p: propre(sur !== TOUS && !note(sur) ? duSite() : courant()) }),
    tirage: () => prend({ g: 1 + Math.floor(Math.random() * 9999) }, true, "Passage : autre tirage"),
    origine: () => { const p = courant(), g = { t: p.t }; if (p.l) g.l = p.l; if (sur === TOUS) ["q", "h", "ph", "rv"].forEach(k => { if (p[k] != null) g[k] = p[k]; }); change(sur, g, "Passage comme au départ"); joueScene(); },
    toutes: () => { const l = ses(), fait = () => l.forEach(f => change(f, null)); if (typeof Fil === "undefined") fait(); else Fil.geste("Toutes les pages suivent le passage du site", fait); },
  };
  function branche(r) {
    r.addEventListener("click", ev => {
      const s = ev.target.closest(".psg-scene"); if (s) { joueScene(); return; } const b = ev.target.closest("button,[data-teinte]"); if (!b || !r.contains(b) || b.disabled) return; const d = b.dataset;
      if (d.f) { sur = d.f; essai = null; repeint(); joueScene(); }
      else if (d.teinte) { const p = courant(), cs = (p.cs || []).slice(); cs[+d.pour] = d.teinte; prend({ cs, c: undefined }, true, "Couleur du passage"); }
      else if (d.t != null) choisitPassage(d.t);
      else if (d.fam != null) { famille = d.fam; repeint(); }
      else if (d.q != null) prend({ q: d.q || undefined }, true, "Quand les passages se jouent");
      else if (d.pour) { const p = note(sur), s = duSite(); if (d.pour === "site") change(sur, null, "Passage comme le site"); else if (d.pour === "non") change(sur, { t: "non" }, "Pas de passage sur cette page"); else if (!p || p.t === "non") change(sur, s.t && s.t !== "non" ? Object.assign({}, s, { q: undefined, h: undefined, ph: undefined, rv: undefined }) : { t: "tordu" }, "Son propre passage"); joueScene(); }
      else if (GESTES[d.a]) GESTES[d.a]();
    });
    let attend = 0;
    const entre = fini => ev => {
      const e = ev.target, d = e.dataset; if (d.o) { if (fini) prend({ [d.o]: d.o === "rv" ? e.checked ? undefined : 0 : e.checked ? 1 : undefined }, true, "Passages du site"); return; }
      if (d.coul != null) { const p = courant(), cs = (p.cs || []).slice(); cs[+d.coul] = e.value; prend({ cs, c: undefined }, fini, "Couleur du passage"); return; }
      if (!d.v) return; let v = e.value; if (e.type === "range" || e.type === "number") { v = v === "" ? undefined : Math.max(+e.min, Math.min(+e.max, +v)); r.querySelectorAll(`[data-v="${d.v}"]`).forEach(x => { if (x !== e) x.value = v == null ? x.type === "range" ? x.nextElementSibling.placeholder : "" : v; }); }
      if (!fini && e.type === "number") return; prend({ [d.v]: v === "" ? undefined : v }, fini, "Réglage du passage");
    };
    r.addEventListener("input", entre(false)); r.addEventListener("change", entre(true));
    r.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.tagName === "INPUT" && /^(text|number)$/.test(ev.target.type)) { ev.preventDefault(); ev.target.blur(); } });
    const W = r.ownerDocument.defaultView; if (W.ResizeObserver) { const o = new W.ResizeObserver(() => { clearTimeout(attend); attend = setTimeout(() => { echelle(); r.querySelectorAll(".psg-mini").forEach(e => { if (e.__pose) e.__pose(); }); }, 60); }); o.observe(r); }
  }
  async function fenetre(f) {
    finTexte(); if (doc) range(); if (f) { sur = f; essai = null; }
    const r = await window.ATELIER_FENETRE("passages", "Passages d'une page à l'autre", 900, 760); if (!r) return;
    if (R !== r) {
      R = r; r.classList.add("psg"); r.innerHTML = '<div class="psg-tout"></div>'; branche(r); const stop = typeof Fil === "undefined" || !Fil.ecoute ? null : Fil.ecoute(() => { essai = null; repeint(); });
      r.addEventListener("atelier-ferme", () => { if (R !== r) return; if (jeu) { jeu.arrete(); jeu = null; } R = null; essai = null; vignettes = []; if (stop) stop(); }, { once: true });
    }
    repeint(); joueScene();
  }

  /* ----- ailleurs dans l'appli ----- */
  function groupeVolet(f) {           // le volet de droite : ce qu'on voit en arrivant sur cette page, et la fenêtre
    const p = note(f), qui = !p ? "site" : p.t === "non" ? "non" : "sien", b = (v, t, a) => `<button data-act="passagePour" data-v="${v}" title="${a}"${qui === v ? ' class="on"' : ""}>${t}</button>`;
    return `<div class="segs">${b("site", "Comme le site", "Elle suit le passage de tout le site : " + nomDuPassage(duSite()))}${b("sien", "Le sien", "Un passage à elle, à choisir dans la fenêtre")}${b("non", "Aucun", "Elle s'affiche d'un coup")}</div>
      <p class="petit">${qui === "non" ? "Elle s'affiche d'un coup." : `Ce qu'on voit quand on y arrive : <b>${esc(nomDuPassage(p || duSite()))}</b>${qui === "site" ? ", comme sur tout le site" : ""}.`}</p><div class="outils"><button data-act="passageVoir"${nomDuPassage(p || duSite()) === "aucun" ? " disabled" : ""}>▶ Voir</button><button data-act="passageFenetre" data-v="${esc(f)}">Le choisir, le régler…</button></div>`;
  }
  const rang = (f, v) => {            // la fiche d'une page (fenetreReglages, pages.js) : une liste. v : ce qui y a déjà été choisi
    const p = note(f), t = v != null ? v : p ? p.t : ""; return `<div class="rang"><label>Passage à l'arrivée</label><div class="duo"><select data-c="passage"><option value="">Comme le site (${esc(nomDuPassage(duSite()))})</option><option value="non"${t === "non" ? " selected" : ""}>Aucun</option>${t === "hasard" ? '<option value="hasard" selected>Surprise</option>' : ""}${Object.keys(FAMILLES_PASSAGES).map(k => `<optgroup label="${FAMILLES_PASSAGES[k]}">${Object.keys(PASSAGES).filter(x => PASSAGES[x][1] === k).map(x => `<option value="${x}"${x === t ? " selected" : ""}>${esc(PASSAGES[x][0])}</option>`).join("")}</optgroup>`).join("")}</select></div></div><p class="petit">Comment cette page arrive à l'écran quand on clique sur un lien qui y mène.</p>`;
  };
  const poseRang = (f, t) => { const p = note(f); if (t == null || (p ? p.t : "") === t) return; change(f, t ? { t } : null, "Passage à l'arrivée sur « " + nomPage(f) + " »"); };
  return { fenetre, change, note, de, duSite, mot, nom: nomDuPassage, montre, suitLiens, groupeVolet, rang, poseRang, suit, get racine() { return R; }, get joue() { return jeu; } };
})();
const passagePage = f => groupe("passagepage", "En arrivant sur cette page", Passages.groupeVolet(f), true);      // dans la rubrique de la page (entetes.js)
const FAITS_PASSAGES = {
  passageFenetre: ev => Passages.fenetre(ev.currentTarget.dataset.v || "*"),
  passageVoir: () => Passages.montre(page),
  passagePour: ev => { const v = ev.currentTarget.dataset.v, p = Passages.note(page); if (v === "site") Passages.change(page, null, "Passage comme le site"); else if (v === "non") Passages.change(page, { t: "non" }, "Pas de passage sur cette page"); else { if (!p || p.t === "non") { const s = Passages.duSite(); Passages.change(page, { t: s.t && s.t !== "non" && s.t !== "hasard" ? s.t : "tordu", s: s.s }, "Son propre passage"); } Passages.fenetre(page); } },
};
