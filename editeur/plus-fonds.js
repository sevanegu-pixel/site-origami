/* Origami Atelier : les motifs dans le volet de droite (rubrique « Fond », bloc « Textures et motifs ») : la galerie, les motifs tout faits en couleurs,
   et les réglages de chacun. Ce qu'un motif devient sur la page : plus-motifs.js. Les autres textures, et la liste où ils se rangent : textures.js. */
"use strict";
const Fonds = (() => {
  /* ---------- la galerie ----------
     [nom, le motif de départ]. Il se pose d'une seule couleur, celle du thème (M_DEF) ; les « tout faits » ont les leurs, et leur fond. « @c3 » : la couleur 3 du thème. */
  const GALERIE = {
    "Formes": [
      ["Damier", { t: "m-damier" }], ["Carreaux", { t: "m-damier", gr: 84, r: 22, tl: 30, c2: "@c3" }], ["Losanges", { t: "m-losanges" }], ["Triangles", { t: "m-triangles" }], ["Cubes", { t: "m-cubes" }], ["Nid d'abeille", { t: "m-hexa" }], ["Alvéoles", { t: "m-hexa", trait: 1, gr: 100 }],
      ["Moulins", { t: "m-moulins" }], ["Pétales", { t: "m-petales" }], ["Cercles croisés", { t: "m-petales", trait: 1 }], ["Ronds", { t: "m-ronds" }], ["Brisures", { t: "m-truchet", des: "tri" }], ["Papier plié", { t: "m-pli" }], ["Pli régulier", { t: "m-miura" }]],
    "Lignes": [
      ["Rayures", { t: "m-rayures" }], ["En biais", { t: "m-rayures", a: 45, tl: 28 }], ["Filets", { t: "m-rayures", tl: 12, gr: 12 }], ["Quadrillage", { t: "m-quadri" }], ["Millimétré", { t: "m-quadri", tl: 60, n: 5, ep: 1.5 }], ["Cahier", { t: "m-cahier", c2: "#e0435c" }], ["Portées", { t: "m-portees" }], ["Isométrique", { t: "m-iso" }],
      ["Filet", { t: "m-filet" }], ["Tirets", { t: "m-tirets" }], ["Vagues", { t: "m-vagues" }], ["Zigzags", { t: "m-zigzag" }], ["Festons", { t: "m-festons" }], ["Créneaux", { t: "m-creneaux" }], ["Grecque", { t: "m-grec" }], ["Labyrinthe", { t: "m-truchet" }], ["Dédale", { t: "m-truchet", des: "diag", tl: 28 }]],
    "Tissus": [
      ["Vichy", { t: "m-vichy" }], ["Écossais", { t: "m-tartan" }], ["Jacquard", { t: "m-jacquard" }], ["Pied-de-poule", { t: "m-poule" }], ["Marinière", { t: "m-rayures", a: 90, gr: 30, tl: 32 }], ["Chevrons", { t: "m-chevrons" }], ["Vannerie", { t: "m-vannerie" }]],
    "Murs et toits": [
      ["Briques", { t: "m-briques" }], ["Joints", { t: "m-briques", trait: 1, ep: 0, tr: 1.5 }], ["Carrelage", { t: "m-briques", ht: 50, ep: 4, r: 12 }], ["Parquet", { t: "m-parquet", a: 45 }], ["Point de Hongrie", { t: "m-chevrons", gr: 92, ec: 22, tl: 110, ht: 90 }], ["Écailles", { t: "m-ecailles" }], ["Éventails", { t: "m-eventails" }]],
    "Semis": [
      ["Pois", { t: "m-semis", gr: 40 }], ["Pois décalés", { t: "m-semis", gr: 40, dec: 1 }], ["Anneaux", { t: "m-semis", fo: "anneau", gr: 50, dec: 1 }], ["Croix", { t: "m-semis", fo: "croix", gr: 40, dec: 1 }], ["Étoiles", { t: "m-semis", fo: "etoile", gr: 55, dec: 1 }], ["Étincelles", { t: "m-semis", fo: "eclat4", gr: 60, ta: 80, al: 70 }], ["Cœurs", { t: "m-semis", fo: "coeur", gr: 50, dec: 1 }], ["Gouttes", { t: "m-semis", fo: "goutte", gr: 50, dec: 1, ar: 20 }],
      ["Feuilles", { t: "m-semis", fo: "feuille", gr: 65, al: 40, rt: 1 }], ["Fleurs", { t: "m-semis", fo: "fleur", gr: 60, dec: 1 }], ["Lunes", { t: "m-semis", fo: "lune", gr: 55, dec: 1, ar: 20 }], ["Éclairs", { t: "m-semis", fo: "eclair", gr: 70, dec: 1 }], ["Confettis", { t: "m-semis", fo: "baton", gr: 42, tl: 34, al: 90, rt: 1, ta: 30 }], ["Éclats", { t: "m-semis", fo: "eclat", gr: 70, al: 70, ta: 60, rt: 1 }], ["Un symbole", { t: "m-semis", fo: "symbole", sy: "★", gr: 60, dec: 1 }]],
    "En grand": [["Soleil", { t: "m-soleil" }], ["Tourbillon", { t: "m-soleil", tw: 60, n: 10 }], ["Cible", { t: "m-cible" }], ["Spirale", { t: "m-spirale", gr: 40 }], ["Fanions", { t: "m-fanions" }]],
  };
  const TOUT_FAITS = [
    ["Arlequin", { t: "m-losanges", c: "#d7263d", c2: "#1b1b3a", cf: "#f4d35e", gr: 97 }], ["Chapiteau", { t: "m-soleil", c: "#c8102e", cf: "#fff1dc", n: 16, y: 0 }], ["Nappe", { t: "m-vichy", c: "#c8102e", cf: "#ffffff" }], ["Cahier", { t: "m-cahier", c: "#8a86d6", c2: "#e0435c", cf: "#fffdf6", tl: 30 }],
    ["Marinière", { t: "m-rayures", a: 90, c: "#1d2a57", cf: "#f6f3ea", gr: 32, tl: 34 }], ["Plan bleu", { t: "m-quadri", c: "#bcd4ff", cf: "#14387f", tl: 80, n: 4, f: 70 }], ["Bauhaus", { t: "m-truchet", des: "tri", c: "#e63946", c2: "#1d3557", cf: "#f1faee", tl: 52 }], ["Terrazzo", { t: "m-semis", fo: "eclat", c: "#d98c6a", c2: "#5b7b7a", c3: "#2b2b2b", cf: "#efe9df", gr: 75, tl: 38, al: 80, ta: 70, rt: 1 }],
    ["Nuit étoilée", { t: "m-semis", fo: "eclat4", c: "#ffe9a8", c2: "#8fa8ff", cf: "#0d1033", gr: 60, tl: 50, al: 90, ta: 85 }], ["Estampe", { t: "m-eventails", c: "#f3f7f0", cf: "#10375c" }], ["Papier plié", { t: "m-pli", cf: "@c3" }], ["Kraft plié", { t: "m-pli", cf: "#c79a63", rel: 35 }],
    ["Kilt", { t: "m-tartan", c: "#0f2d1e", c2: "#ffd84a", cf: "#a3172b" }], ["Veste", { t: "m-poule", c: "#141414", cf: "#f4f0e6", tl: 32 }], ["Ruche", { t: "m-hexa", c: "#f5b82e", cf: "#4a2c06", gr: 93 }], ["Hypnose", { t: "m-spirale", c: "#0b0a10", cf: "#f4f0e6", tl: 60 }],
    ["Fête", { t: "m-semis", fo: "baton", c: "#ff5d8f", c2: "#ffd84a", c3: "#3ec1d3", cf: "#fffaf0", gr: 44, tl: 34, al: 90, rt: 1, ta: 30 }], ["Brique", { t: "m-briques", c: "#a8452f", c2: "#98402c", cf: "#d9c7b4" }], ["Vague", { t: "m-vagues", c: "#3ec1d3", c2: "#14387f", cf: "#e8fbff", ep: 8, ec: 20 }], ["Losanges", { t: "m-losanges", c: "@c3", c2: "@c4" }],
  ];
  const PLAT = []; Object.keys(GALERIE).forEach(f => GALERIE[f].forEach(x => PLAT.push([x[0], [x[1]]]))); const N_GAL = PLAT.length; TOUT_FAITS.forEach(x => PLAT.push([x[0], [x[1]]]));

  /* ---------- une vignette ---------- */
  const LARGE = { "m-damier": 3.6, "m-portees": 7, "m-parquet": 9, "m-fanions": 4, "m-truchet": 4, "m-semis": 2.6, "m-quadri": 2.2, "m-cible": 4, "m-spirale": 5, "m-vagues": 1.7, "m-zigzag": 2, "m-festons": 2, "m-creneaux": 2, "m-grec": 1.8, "m-triangles": 2.4, "m-vichy": 2.6, "m-tartan": 1.5, "m-chevrons": 1.7, "m-briques": 2, "m-rayures": 2.6, "m-cahier": 2.4 };      // combien de fois sa taille on en montre
  const clair = v => { const h = teinteNue(v).c; return [0.3, 0.59, 0.11].reduce((t, x, i) => t + x * parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16), 0); };
  function style(x, px) {              // le motif, vu sur px pixels de large, sur un fond où il se voit
    const T = x.t === "m-soleil" ? 90 : valTex(x, "tl"), ech = px / (T * (x.t === "m-semis" && x.al ? 4.2 : LARGE[x.t] || 2.2)), y = Object.assign({}, x, { cache: 0, dx: 0, dy: 0 }); if (x.t === "m-cahier") y.mg = T * 0.55;
    const l = [].concat(coucheMotif(y, 0, Math.min(ech, 1.4))), fond = MOTIFS[x.t].noir ? "#9781ff" : clair(x.c || M_DEF) < 60 && !x.c2 ? "#d9d4ee" : "#1d1830";
    return `background:${l.map(k => `${k.i} ${k.p}/${k.s} ${k.r}`).join(",")},${fond}`;
  }
  const memoire = {};                  // les vignettes de la galerie ne changent qu'avec le thème
  function galerie() {
    const th = couleursTheme().map(c => c.v).join(); if (memoire.th === th) return memoire.h;
    let n = 0; const b = (x, i) => `<button data-act="motifPose" data-v="${i}" title="${esc(x[0])}"><b style="${esc(style(couleursPret(x[1][0], false), 62))}"></b><span>${esc(x[0])}</span></button>`;
    const h = Object.keys(GALERIE).map(f => `<h5>${esc(f)}</h5><div class="al-choix mo-choix">${GALERIE[f].map(() => b(PLAT[n], n++)).join("")}</div>`).join("") + `<h5>Tout faits, en couleurs</h5><div class="al-choix mo-choix">${TOUT_FAITS.map(() => b(PLAT[n], n++)).join("")}</div>`;
    memoire.th = th; memoire.h = h; return h;
  }
  const bloc = () => repli("motifs", `Motifs : ${N_GAL} dessins, ${TOUT_FAITS.length} tout faits`, `<div class="mo-galerie" data-galerie="motifs">${REPLIS.motifs ? galerie() : ""}</div>`);      // fermé, il ne dessine rien
  function branche() {
    const g = panneau.querySelector('[data-galerie="motifs"]'), d = g && g.closest("details"); if (!d) return;
    const arme = () => g.querySelectorAll("button[data-act]").forEach(b => { b.onclick = FAITS[b.dataset.act]; });
    d.addEventListener("toggle", () => { if (d.open && !g.firstChild) { g.innerHTML = galerie(); arme(); } });
    if (d.open && !g.firstChild) { g.innerHTML = galerie(); } arme();
  }

  /* ---------- les réglages d'un motif ---------- */
  const svgForme = n => { const d = FORMES_SEMIS[n][1]; return `<svg viewBox="-1.15 -1.15 2.3 2.3" aria-hidden="true"><path d="${typeof d === "function" ? "M-.5-.7L.35-.85L.9-.1L.3.8L-.7.55z" : d}"/></svg>`; };
  const nom = x => x.t === "m-semis" ? `Semis · ${x.fo === "symbole" ? "symbole" : (FORMES_SEMIS[x.fo] || FORMES_SEMIS.rond)[0].toLowerCase()}` : MOTIFS[x.t].n;
  function reglages(x, i) {
    const m = MOTIFS[x.t], k = `c.tex.${i}.`, R = TEXTURES[x.t][2], un = n => { const d = R[n]; return num(d[0], k + n, { min: d[1], max: d[2], pas: d[3], u: d[5], ph: d[4] }); }, place = /^(h|dx|dy|a|f)$/, cases = []; let h = "";
    if (x.t === "m-semis") h += `<div class="rang haut"><label>Forme</label><div class="mo-formes">${Object.keys(FORMES_SEMIS).map(n => `<button data-act="motifForme" data-pour="${i}" data-v="${n}" title="${esc(FORMES_SEMIS[n][0])}" class="${(x.fo || "rond") === n ? "on" : ""}">${svgForme(n)}</button>`).join("")}<button data-act="motifForme" data-pour="${i}" data-v="symbole" title="Un symbole, une lettre, un émoji" class="${x.fo === "symbole" ? "on" : ""}">A★</button></div></div>`
      + (x.fo === "symbole" ? champSymbole("Symbole", k + "sy", x.sy) : "");
    if (m.des) h += choix("Dessin", k + "des", m.des, true);
    h += un("f");
    h += couleur(m.b1 || "Couleur", k + "c") + (m.b || m.b2 ? couleur(m.b2 || "Seconde couleur", k + "c2") : "") + (m.c3 ? couleur("Troisième couleur", k + "c3") : "") + couleur("Derrière le motif", k + "cf");
    h += `<div class="outils">${m.b && !m.noir ? bouton("motifEchange", "⇄ Échanger les deux", ` data-v="${i}" title="La première couleur à la place de la seconde, et l'inverse"`) : ""}${bouton("motifInverse", "Motif ⇄ fond", ` data-v="${i}" title="La couleur du motif passe derrière, celle de derrière devant"`)}</div>`;
    Object.keys(R).filter(n => !place.test(n) && !(n === "ep" && m.trait && x.t !== "m-briques" && !x.trait) && !(n === "tr" && !x.trait) && !(x.t === "m-truchet" && x.des === "tri" && /^(ep|n2)$/.test(n))).forEach(n => { h += un(n); });
    h += un("a");
    if (m.trait && x.fo !== "symbole") cases.push(coche(k + "trait", "Au trait (seulement le contour)", false, true)); if (m.dec) cases.push(coche(k + "dec", "Une rangée sur deux décalée"), coche(k + "rt", "Tournées au hasard", false, true)); if (m.ra) cases.push(coche(k + "ra", x.t === "m-tirets" ? "Bouts ronds" : "Angles ronds"));
    h += cases.join("");
    return h + repli("motif-place", "Place, étirement et mélange", (m.plein ? "" : un("h") + un("dx") + un("dy")) + choix("Mélange", k + "m", [["", "Par défaut (Normal)"]].concat(MELANGES_TEX)) + coche(k + "fixe", "Reste fixe à l'écran quand la page défile"));
  }
  /* ---------- sous le contenu, ou par-dessus ---------- */
  function cible(s) {                  // → { peut, q, pos } : l'objet peut-il porter un calque devant son contenu ?
    const e = trouve(s), a = ajoutDe(s); if (!e || e === doc.body || estSep(e) || (a && /^(ligne|separateur|texte)$/.test(a.type))) return { peut: false };
    if (a || e.tagName === "MEP-S") return { peut: true }; if ((!e.firstElementChild && !estFond(e)) || SANS_CALQUE.test(e.tagName)) return { peut: false };
    const O = origineDe(s) || {}, c = (P.el[s] || {}).c || {}, fx = c.fxo === "fond" ? c.fxq || "b" : "", ap = !O.ap && fx !== "a", av = !O.av && fx !== "b"; return { peut: ap || av, q: ap ? "" : "b", pos: c.texpos || win.getComputedStyle(e).position === "static" };
  }
  function place(c, s, dessus) {
    ["texd", "texq", "texpos"].forEach(k => delete c[k]); const C = dessus && cible(s); if (!C || !C.peut) return;
    c.texd = 1; if (C.q) c.texq = C.q; if (C.pos) c.texpos = 1;
  }
  const PLEINS = /^(image|film|plan|code)$/, poseDoffice = (c, s) => { const a = ajoutDe(s); if (a && PLEINS.test(a.type)) place(c, s, true); };      // une image, une vidéo ajoutées remplissent leur cadre : dessous, rien ne se verrait
  function couvert() {                 // une image, une vidéo ou une boîte du gabarit qui couvre toute la section choisie : → [elle, la boîte « fond » qui la tient, ou elle-même]
    const S = sel && trouve(sel); if (!S || sectionDe(S) !== S || !fondsVus.length) return null;
    const r = S.getBoundingClientRect(), media = x => /^(IMG|VIDEO)$/.test(x.tagName), peinte = cs => cs.backgroundImage !== "none" || /^rgb\(/.test(cs.backgroundColor);
    const m = fondsVus.find(x => { const q = x.getBoundingClientRect(), cs = win.getComputedStyle(x); return q.width >= r.width * 0.95 && q.height >= r.height * 0.95 && !(parseFloat(cs.opacity) < 0.95) && (media(x) || peinte(cs)); }); if (!m) return null;
    if (!media(m)) return [m, m];
    for (let x = m.parentElement; x && x !== S; x = x.parentElement) if (estFond(x)) return [m, x]; return [m, null];
  }
  const motCouvert = m => m.tagName === "VIDEO" ? ["Une vidéo de fond", "la vidéo"] : m.tagName === "IMG" ? ["Une image de fond", "l'image"] : ["Un fond du gabarit", "ce fond"];
  function ou(c) {                     // le choix, au-dessus de la liste
    if (svRegle()) return ""; const C = cible(sel), K = couvert(), l = Array.isArray(c.tex) && c.tex.length, M = K && motCouvert(K[0]);
    return (C.peut && !c.bgtexte ? actes("Les poser", "texOu", [["", "Sous le contenu", "Avec la couleur et l'image de fond"], ["1", "Par-dessus", "Devant tout ce que l'objet contient ; la souris passe au travers"]]).replace(`data-v="${c.texd ? 1 : ""}"`, `data-v="${c.texd ? 1 : ""}" class="on"`) : "")
      + (K && !c.texd ? `<p class="petit avert">${M[0]} couvre toute cette section : ce qui est réglé ici reste caché derrière.</p>${K[1] ? `<div class="outils">${bouton("texFond", `${l ? "Les mettre" : "Poser un motif"} devant ${M[1]}`, ' class="long" title="Mais derrière les textes : sur le calque « Fond » de la section"')}</div>` : ""}` : "");
  }
  const chaque = fn => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true), l = it && Array.isArray(it.c.tex) ? it.c.tex : null; if (l) fn(l, it.c); }); rendu(); valide(); peint(); };
  const poses = faitsListe("tex", (l, x, n) => { if (/var\(--mep-c/.test(JSON.stringify(x = couleursPret(x)))) fixeTheme(); l.splice(n, 0, x); }, PLAT);
  const FAITS = {
    texOu: ev => { const d = !!ev.currentTarget.dataset.v; (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true); if (it) place(it.c, s, d); }); rendu(); valide(); peint(); },
    texFond: () => {
      const K = couvert(); if (!K || !K[1]) return; const c = itemDe(sel, true).c, l = Array.isArray(c.tex) ? c.tex : []; delete c.tex; rubVoulue = "fond"; choisit(K[1]);
      const d = itemDe(sel, true).c; d.tex = (l.length ? l : [{ t: "m-semis", gr: 30, dec: 1, tl: 30, f: 45 }]).concat(Array.isArray(d.tex) ? d.tex : []); place(d, sel, true); rendu(); valide(); peint();
    },
    motifPose: ev => poses.texPreset(ev),
    motifForme: ev => { const b = ev.currentTarget.dataset; chaque(l => { const x = l[+b.pour]; if (!x || x.t !== "m-semis") return; if (b.v === "rond") delete x.fo; else x.fo = b.v; if (b.v === "symbole" && !x.sy) x.sy = "★"; }); },
    motifEchange: ev => { const i = +ev.currentTarget.dataset.v; chaque(l => { const x = l[i]; if (!x || !MOTIFS[x.t]) return; const a = x.c || M_DEF; if (x.c2) x.c = x.c2; else delete x.c; x.c2 = a; if (!x.c) x.c = "#ffffff"; }); },
    motifInverse: ev => { const i = +ev.currentTarget.dataset.v; chaque((l, c) => { const x = l[i]; if (!x || !MOTIFS[x.t]) return; const a = x.c || (MOTIFS[x.t].noir ? "#000000" : M_DEF); x.c = x.cf || (/^(#[0-9a-f]{6}|var\()/i.test(c.bg || "") ? c.bg : "#ffffff"); x.cf = a; }); },
  };
  const credits = () => { const r = []; Object.values(store.pages).concat(doc ? [P] : []).forEach(p => { for (const s in p.el || {}) [].concat((((p.el[s] || {}).c || {}).tex) || []).forEach(x => { if (x && x.sy && x.sy.credit && x.sy.credit.citer) r.push(x.sy.credit); }); }); return r; };      // les auteurs des symboles semés (symboles.aCiter)
  return { noms: () => PLAT.map(x => x[0]), bloc, branche, ou, place, poseDoffice, couvert, reglages, nom, style, credits, FAITS, GALERIE, TOUT_FAITS, PLAT };
})();
