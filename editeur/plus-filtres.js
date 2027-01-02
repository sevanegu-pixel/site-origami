/* Origami Atelier : les retouches dans le volet de droite (rubrique « Effets », « Filtres et retouches ») : les filtres tout faits et chaque retouche à
   ajouter se montrent sur l'image de l'objet choisi (sa photo, l'image de sa vidéo, le fond de sa section, ses lettres), en petit. Ce qu'une retouche
   devient sur la page : filtreChaine (moteur.js) et plus-effets.js ; la chaîne elle-même, ses cartes et la flèche d'effet : textures.js.
   Un filtre tout fait pose ses retouches dans la chaîne, marquées p: 1 : un autre filtre prend leur place, celles ajoutées à la main restent. */
"use strict";
const Filtres = (() => {
  /* ---------- les filtres tout faits ----------
     [nom, [la chaîne]]. « @c3 » : la couleur 3 du thème. Les noms sont ceux du Studio photo (studio-filtres.js) quand c'est la même idée. Un nom ne change pas de place : les essais les appellent par leur rang. */
  const LISTE = {
    "Photo": [
      ["Vidéo adoucie", [{ t: "flou", f: 8 }, { t: "grain", f: 35 }]], ["Rêve", [{ t: "flou", f: 3 }, { t: "lum", f: 115 }, { t: "sat", f: 140 }, { t: "grain", f: 25 }]],
      ["Éclairer la scène", [{ t: "tons", om: 75, hl: -20 }, { t: "lum", f: 108 }, { t: "sat", f: 112 }]], ["Projecteurs", [{ t: "con", f: 114 }, { t: "lueur", f: 85, r: 40, s: 60 }, { t: "vignettage", f: 45 }]],
      ["Couleurs franches", [{ t: "sat", f: 150 }, { t: "con", f: 114 }]], ["Heure dorée", [{ t: "chaleur", te: 45, ti: 6 }, { t: "tons", om: 15, hl: -10 }, { t: "lueur", f: 50, r: 45, s: 55, c: "#ffd9a0" }]],
      ["Orange et bleu", [{ t: "duo", f: 38, c: "#06384f", c2: "#ffcf9e" }, { t: "con", f: 115 }, { t: "sat", f: 135 }]], ["Pastel", [{ t: "sat", f: 78 }, { t: "tons", om: 20, hl: 0, no: 50 }, { t: "lum", f: 106 }]],
      ["Glacé", [{ t: "chaleur", te: -48 }, { t: "sat", f: 80 }, { t: "con", f: 114 }]], ["Nuit américaine", [{ t: "lum", f: 58 }, { t: "chaleur", te: -80 }, { t: "sat", f: 70 }, { t: "con", f: 116 }]],
      ["Rouge seul", [{ t: "garde", te: 0 }]], ["Infrarouge", [{ t: "canaux", p: "i" }, { t: "con", f: 112 }]]],
    "Noir et blanc": [
      ["Noir et blanc", [{ t: "gris" }]], ["Noir et blanc granuleux", [{ t: "gris" }, { t: "con", f: 125 }, { t: "argentique", f: 50 }]], ["Contrasté", [{ t: "nbc", r: 50, v: 45, b: 5 }, { t: "con", f: 155 }]], ["Velouté", [{ t: "nbc", r: 50, v: 42, b: 8 }, { t: "tons", om: 15, hl: -10, no: 40, bl: 10 }]],
      ["Film noir", [{ t: "gris" }, { t: "con", f: 160 }, { t: "argentique", f: 30 }, { t: "vignettage", f: 85, tl: 65 }]], ["Ciel d'orage", [{ t: "nbc", r: 110, v: 40, b: -50 }, { t: "con", f: 118 }]], ["Sépia", [{ t: "sep", f: 85 }, { t: "con", f: 92 }]], ["Cyanotype", [{ t: "duo", c: "#06162f", c3: "#3f78ae", c2: "#f3f6ee" }]]],
    "Pellicule": [
      ["Vieux film", [{ t: "sep", f: 45 }, { t: "argentique", f: 55 }, { t: "poussiere", f: 50 }]], ["Pellicule chaude", [{ t: "chaleur", te: 24 }, { t: "tons", om: 10, hl: -5, no: 22 }, { t: "argentique", f: 32 }]], ["Pellicule froide", [{ t: "chaleur", te: -24, ti: -6 }, { t: "tons", om: 10, hl: -5, no: 22 }, { t: "argentique", f: 32 }]],
      ["Années 70", [{ t: "chaleur", te: 55, ti: 10 }, { t: "sat", f: 78 }, { t: "tons", om: 5, hl: 0, no: 45 }, { t: "argentique", f: 42 }]], ["Instantané", [{ t: "duo", f: 22, c: "#1c2f63", c2: "#fff1c9" }, { t: "tons", om: 5, hl: -10, no: 40, bl: 12 }, { t: "vignettage", f: 30 }]],
      ["Fané au soleil", [{ t: "sat", f: 62 }, { t: "duo", f: 20, c: "#6b2f4a", c2: "#ffeec2" }, { t: "tons", om: 10, hl: 0, no: 62, bl: 14 }]], ["Sans blanchiment", [{ t: "sat", f: 42 }, { t: "con", f: 145 }]], ["Solarisé", [{ t: "gris" }, { t: "solar" }, { t: "con", f: 120 }]]],
    "Deux couleurs": [
      ["Couleurs du thème", [{ t: "duo", c: "@c4", c3: "@c3", c2: "@c2" }]], ["Lavande", [{ t: "duo", c: "#0b0a10", c3: "#7d68ec", c2: "#f6f3ff" }]], ["Encre violette", [{ t: "duo", c: "#1d0c4a", c2: "#ffffff" }]], ["Rouge vif", [{ t: "duo", c: "#140003", c3: "#e3122b", c2: "#ffe7d6" }]],
      ["Braise", [{ t: "duo", c: "#12020a", c3: "#d9482f", c2: "#fff4d2" }]], ["Océan", [{ t: "duo", c: "#03132b", c3: "#2a93a5", c2: "#f0fff6" }]], ["Acide", [{ t: "duo", c: "#1b0047", c3: "#ff2e93", c2: "#ffe600" }]], ["Sous-bois", [{ t: "duo", c: "#06150e", c3: "#4f8f55", c2: "#fbfbe6" }]],
      ["Crépuscule", [{ t: "duo", c: "#120833", c3: "#c4508f", c2: "#ffe9b8" }]], ["Menthe rose", [{ t: "duo", c: "#14463f", c3: "#57c4a5", c2: "#ffd7e2" }]], ["Encre sur kraft", [{ t: "duo", con: 130, c: "#1c1613", c2: "#d9b98a" }]], ["Voile du thème", [{ t: "gris" }, { t: "voile", c: "@c3", m: "multiply", f: 100 }]]],
    "Dessin": [
      ["Crayon", [{ t: "contours", c: "#2a2833", c2: "#fbfaf6", s: 62 }]], ["Craie", [{ t: "contours", c: "#f4f0e6", c2: "#20242c", s: 62 }]], ["Trait et couleur", [{ t: "sat", f: 130 }, { t: "contours", sur: "img", c: "#0b0a10", e: 1.6 }]], ["Bande dessinée", [{ t: "sat", f: 160 }, { t: "aplats", n: 5, ad: 2 }, { t: "contours", sur: "img", c: "#0b0a10", e: 1.8 }]],
      ["Journal", [{ t: "gris" }, { t: "con", f: 120 }, { t: "trame", c: "#1a1815", c2: "#efe9dc", tl: 7 }]], ["Affiche", [{ t: "trame", c: "#1d0c4a", c2: "#f4efff", tl: 15 }]], ["Trame en couleurs", [{ t: "sat", f: 140 }, { t: "trame", coul: true, c2: "#ffffff", tl: 9 }]], ["Photocopie", [{ t: "seuil", c: "#111114", c2: "#f6f6f2", d: 16 }, { t: "grain", f: 45 }]],
      ["Pochoir", [{ t: "seuil", c: "@c3", c2: "#ffffff", ad: 3 }]], ["Peinture", [{ t: "sat", f: 120 }, { t: "peinture", r: 3 }, { t: "papier", f: 32 }]], ["Bas-relief", [{ t: "relief", gris: true, e: 2, f: 100 }]], ["Sérigraphie", [{ t: "duo", con: 150, c: "#1d3557", c3: "#e63946", c2: "#f1faee" }, { t: "aplats", n: 4, ad: 3 }]]],
    "Écran": [
      ["Bug", [{ t: "tranches" }, { t: "rvb", f: 6 }]], ["Cassette vidéo", [{ t: "sat", f: 88 }, { t: "rvb", f: 3 }, { t: "tons", om: 10, hl: 0, no: 28 }, { t: "balayage", f: 20, tl: 3 }]], ["Vieille télé", [{ t: "lueur", f: 60, r: 14 }, { t: "balayage", f: 48, tl: 4 }, { t: "vignettage", f: 80, tl: 50 }]], ["Lunettes 3D", [{ t: "gris" }, { t: "rvb", p: "r", f: 8 }]],
      ["Gros pixels", [{ t: "pixels", tl: 18 }]], ["Écran de nuit", [{ t: "duo", c: "#001a08", c2: "#8dff9e" }, { t: "balayage", f: 40, tl: 4 }, { t: "vignettage", f: 70 }]], ["Néon", [{ t: "contours", c: "#39ffd0", c2: "#07030f", s: 70, e: 1.8 }, { t: "lueur", f: 190, r: 9, s: 0 }]], ["Sous l'eau", [{ t: "ondule", f: 16, tl: 140 }, { t: "chaleur", te: -55, ti: -35 }]],
      ["Drapeau", [{ t: "ondule", sens: "v", f: 26, tl: 240 }]], ["Passage éclair", [{ t: "file", f: 24 }]], ["Rayons X", [{ t: "gris" }, { t: "inv" }, { t: "duo", f: 70, c: "#02121f", c2: "#d6f4ff" }]], ["Vu double", [{ t: "echo", d: 22, n: 2 }]]],
    "Lettres et formes": [
      ["Autocollant", [{ t: "lisere", e: 8 }]], ["Double liseré", [{ t: "lisere", e: 5 }, { t: "lisere", e: 5, c: "@c3" }]], ["Halo", [{ t: "lisere", e: 22, d: 100, c: "@c3" }]], ["Découpé dans la page", [{ t: "dedans" }]],
      ["Traînée", [{ t: "echo", n: 4, d: 10, f: 55, deb: true }]], ["Fantôme", [{ t: "flou", f: 3, doux: true }]], ["Lettres qui sautent", [{ t: "tranches", f: 10, tl: 14, deb: true }, { t: "rvb", f: 3, deb: true }]], ["Encre qui bave", [{ t: "ondule", f: 7, tl: 22, n: 3, deb: true }]],
      ["Papier froissé", [{ t: "ondule", f: 10, tl: 60, n: 4, deb: true }, { t: "papier", f: 45 }]], ["Photocopié", [{ t: "grain", f: 70 }]], ["Lunettes 3D", [{ t: "rvb", p: "r", f: 4, deb: true }]], ["Enseigne", [{ t: "lueur", f: 220, r: 12, s: 0, deb: true }]]],
  };
  const PLAT = [], RANG = {}; Object.keys(LISTE).forEach(f => { RANG[f] = PLAT.length; LISTE[f].forEach(x => PLAT.push(x)); });
  /* ce qui s'ajoute une à une, par familles : celles de toujours d'abord, puis celles de plus-effets.js */
  const AJOUTS = Object.assign({ "Simples": FX_ORDRE }, ...EFFETS_FAMILLES.map(([id, n]) => ({ [n]: Object.keys(EFFETS).filter(t => EFFETS[t].fam === id) })));
  const MONTRE = { nettete: { f: 320 }, chaleur: { te: 80 }, tons: { om: 80, hl: 20, no: 30 }, rvb: { f: 9 }, file: { f: 26 }, lueur: { f: 160 }, dedans: { d: 9, r: 9, f: 90 }, canaux: {}, flou: { f: 8 }, grain: { f: 80 }, argentique: { f: 80 }, papier: { f: 90 }, fibres: { f: 90 }, poussiere: { f: 100, q: 90 }, lum: { f: 150 }, con: { f: 170 }, sat: { f: 250 }, balayage: { f: 60, tl: 12 }, trame: { tl: 14 }, pixels: { tl: 24 }, relief: { e: 3 }, peinture: { r: 5 } };      // en vignette, assez fort pour se voir

  /* ---------- ce qu'on montre dans les vignettes ---------- */
  const L_V = 62, H_V = 46;            // une vignette
  const SCENE = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 124 92" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="a" x2="0" y2="1"><stop stop-color="#33408c"/><stop offset=".7" stop-color="#e0828a"/><stop offset="1" stop-color="#ffd08a"/></linearGradient></defs><rect width="124" height="92" fill="url(#a)"/><circle cx="92" cy="25" r="12" fill="#fff3c9"/><path d="M0 72L30 44l20 20 22-27 52 40V92H0z" fill="#2f6b57"/><path d="M0 80q40-10 124 2V92H0z" fill="#173b33"/><circle cx="46" cy="47" r="6.5" fill="#e9b28f"/><path d="M37 82l3-26q6-5 12 0l3 26z" fill="#d7263d"/><path d="M52 58l15-15" stroke="#e9b28f" stroke-width="4" stroke-linecap="round"/></svg>`);      // rien à montrer de l'objet : une petite scène dessinée
  const memoire = new Map();           // l'image d'un objet, réduite : son adresse → { url, trouee }
  const lettres = s => /^(texte|bouton|lien|icone|symbole|forme|dessin|ligne|reseaux|menu)$/.test(genre(trouve(s), ajoutDe(s)));
  const adresseFond = e => { const m = /url\((["']?)(.*?)\1\)/.exec(win.getComputedStyle(e).backgroundImage); return m && !/^data:image\/svg/.test(m[2]) ? m[2] : ""; };
  function modele(s) {                 // ce qui représente l'objet : { e: une image ou une vidéo de la page } ou { src } ou { aa: un texte } ou rien
    const e = s && trouve(s), it = P.el[s] || {}; if (!e) return {};
    if (/^(IMG|VIDEO)$/.test(e.tagName)) return { e };
    if (lettres(s) && !e.querySelector("img,video")) return e.textContent.trim() || /^(texte|bouton|lien)$/.test(genre(e, ajoutDe(s))) ? { aa: e } : {};
    const fond = adresseFond(e), dans = [...e.querySelectorAll("img,video")].filter(x => x.offsetWidth > 40), grand = dans.sort((a, b) => b.offsetWidth * b.offsetHeight - a.offsetWidth * a.offsetHeight)[0];
    if ((it.c || {}).fxo === "fond" || !grand) return fond ? { src: fond } : grand ? { e: grand } : {};
    return { e: grand };
  }
  function reduit(x, w, h) {           // une image ou une vidéo, recadrée à la taille d'une vignette (le double, pour un écran fin)
    const c = document.createElement("canvas"), W = c.width = L_V * 2, H = c.height = H_V * 2, k = Math.max(W / w, H / h), g = c.getContext("2d", { willReadFrequently: true });
    g.imageSmoothingQuality = "high"; g.drawImage(x, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k);
    const bords = [[2, 2], [W - 3, 2], [2, H - 3], [W - 3, H - 3]].filter(([a, b]) => g.getImageData(a, b, 1, 1).data[3] < 40).length;      // des coins transparents : une image détourée
    return { url: c.toDataURL(bords ? "image/png" : "image/jpeg", 0.86), trouee: bords > 1 };
  }
  function vue(s, suite) {             // → { url, trouee } tout de suite, ou plus tard par suite(…)
    const m = modele(s), v = m.e && m.e.tagName === "VIDEO" && m.e.readyState >= 2 && m.e.videoWidth ? m.e : null, src = m.src || (m.e ? (v ? "" : m.e.tagName === "VIDEO" ? m.e.poster : m.e.currentSrc || m.e.src) : ""), cle = v ? "video " + (v.currentSrc || v.src) : src;
    if (!cle) return { url: SCENE }; if (memoire.has(cle)) return memoire.get(cle);
    const garde = r => { if (memoire.size > 40) memoire.clear(); memoire.set(cle, r); return r; };
    try {
      if (v) return garde(reduit(v, v.videoWidth, v.videoHeight));
      if (m.e && m.e.complete && m.e.naturalWidth) return garde(reduit(m.e, m.e.naturalWidth, m.e.naturalHeight));
    } catch (e) { return garde({ url: src || SCENE }); }      // une image d'un autre site ne se laisse pas lire : elle se montre telle quelle
    const i = new Image(); i.onload = () => { let r; try { r = reduit(i, i.naturalWidth || 800, i.naturalHeight || 600); } catch (e) { r = { url: src }; } garde(r); if (suite) suite(r); }; i.onerror = () => garde({ url: SCENE }); i.src = src; return { url: SCENE };
  }

  /* ---------- une retouche neuve, un filtre prêt à poser ---------- */
  const clarte = v => { const q = String(v).match(/[\d.]+/g) || [0, 0, 0]; return 0.3 * q[0] + 0.59 * q[1] + 0.11 * q[2]; };
  function decoupe(s) {                // des lettres, une forme, une image détourée : les effets qui débordent débordent d'emblée ("clair" : des lettres claires, un liseré blanc les mangerait)
    const m = lettres(s) ? modele(s) : null; if (m) return m.aa && clarte(win.getComputedStyle(m.aa.querySelector("a,span,b") || m.aa).color) > 170 ? "clair" : true; return !!vue(s).trouee;
  }
  const lisible = (x, dec) => { if (dec === "clair" && x.t === "lisere" && x.c === "#ffffff") x.c = "#14121c"; return x; };
  function neuve(t, dec) {
    const x = { t }, E = EFFETS[t]; if (!E) return x;
    (E.coul || []).forEach(([k, n, d]) => { if (d) x[k] = d; }); if (dec && E.texte) Object.assign(x, E.texte); return lisible(couleursPret(x, false), dec);
  }
  const prepare = (i, dec) => PLAT[i][1].map(x => { const E = EFFETS[x.t], y = Object.assign(neuve(x.t, dec), couleursPret(x, false), { p: 1 }); if (dec && x.t === "flou") y.doux = true; if (dec && E && E.texte) Object.assign(y, E.texte); return lisible(y, dec); });
  const nu = l => JSON.stringify(l.map(x => Object.keys(x).filter(k => !/^(au|cache)$/.test(k)).sort().map(k => [k, x[k]])));
  function actif(c, dec) {                  // le filtre tout fait posé, s'il est resté tel quel : son rang ; -1 : aucun ; -2 : un filtre dont on a changé les réglages
    const l = (Array.isArray(c.fx) ? c.fx : []).filter(x => x && x.p); if (!l.length) return -1; const j = nu(l), i = PLAT.findIndex((x, n) => x[1].length === l.length && x[1][0].t === l[0].t && [dec, false, true, "clair"].some(d => nu(prepare(n, d)) === j)); return i < 0 ? -2 : i;
  }

  /* ---------- les vignettes ---------- */
  const ouverts = { fx: {}, plus: {} };      // la famille choisie dans chaque galerie, pour une image et pour des lettres
  const AU_MOINS = { trame: ["tl", 5.2], balayage: ["tl", 3.2], pixels: ["tl", 5], contours: ["e", 1.3], relief: ["e", 1], tranches: ["tl", 5], ondule: ["tl", 9] };      // en vignette, un dessin trop fin ne se verrait pas : sa taille, en px de la vignette
  const pourVoir = (x, ech) => { const m = AU_MOINS[x.t], v = m && valFx(x, m[0]); return m && v * ech < m[1] ? Object.assign({}, x, { [m[0]]: m[1] / ech }) : x; };
  function styleVue(s, V) {            // → { dedans: ce qu'une vignette contient, W: la largeur simulée, ech }
    const m = modele(s), e = trouve(s);
    if (m.aa) { const cs = win.getComputedStyle(m.aa.querySelector("a,span,b") || m.aa), fs = parseFloat(cs.fontSize) || 20, n = (m.aa.textContent.trim() || "Aa").slice(0, 2); let fond = "", x = m.aa; for (; x; x = x.parentElement) { const q = win.getComputedStyle(x).backgroundColor; if (!/^(transparent|rgba\(.*, 0\))$/.test(q)) { fond = q; break; } }
      if (!fond || Math.abs(clarte(fond) - clarte(cs.color)) < 50) fond = clarte(cs.color) > 110 ? "#1d1830" : "#e9e6f4";      // ses lettres, sur la couleur qui est derrière ; sinon, sur un fond où elles se voient
      return { aa: `<i class="fx-aa" style="color:${esc(cs.color)};font-family:${esc(cs.fontFamily)};font-weight:${esc(cs.fontWeight)};font-style:${esc(cs.fontStyle)};FILTRE">${esc(n)}</i>`, fond: esc(fond), W: L_V / Math.max(0.3, Math.min(1, 26 / fs)) }; }
    return { W: Math.max(90, Math.min(300, e ? e.offsetWidth || 300 : 300)), trouee: V.trouee };
  }
  function vignettes(s, L) {           // L : [[acte, valeur, nom, chaîne, aide, classe]]
    const V = vue(s, r => panneau.querySelectorAll(".fx-galerie").forEach(g => g.style.setProperty("--vue", `url("${r.url}")`))), S = styleVue(s, V), ech = L_V / S.W, filtres = {};
    const h = L.map(([act, v, nom, chaine, aide, cl]) => {
      const f = chaine && chaine.length ? filtreChaine({ fx: chaine.map(x => pourVoir(x, ech)), fxr: [S.W, S.W * H_V / L_V] }, ech) : null; if (f) filtres[f.id] = f.svg; const fil = f ? `-webkit-filter:url(#${f.id});filter:url(#${f.id})` : "", petit = chaine && chaine.some(x => x.deb || x.doux || x.t === "lisere");
      return `<button data-act="${act}" data-v="${v}"${aide ? ` title="${esc(aide)}"` : ""} class="${cl || ""}"><b${S.aa ? ` style="background:${S.fond}"` : ""}>${S.aa ? S.aa.replace("FILTRE", fil) : `<i class="fx-v${petit ? " petit" : ""}" style="${fil}"></i>`}</b><span>${esc(nom)}</span></button>`;
    }).join("");
    return { h: `<svg class="fx-defs" width="0" height="0" aria-hidden="true">${Object.values(filtres).join("")}</svg>${h}`, vue: V.url };
  }
  const familles = (g, L, on) => `<div class="fx-fam">${L.map(f => `<button data-fam="${esc(f)}" data-gal="${g}" class="${f === on ? "on" : ""}">${esc(f)}</button>`).join("")}</div>`;
  const voulus = {};                   // une recherche en cours (plus-trouve.js) : « fx », les filtres tout faits, « plus », les retouches ; ce qu'on montre, toutes familles réunies
  function cherche(g, f) {             // f(nom, famille) : vrai si on le montre ; rien : fin de la recherche. Rend combien répondent
    const d = panneau.querySelector(`.fx-galerie[data-galerie="fx-${g}"]`), avait = voulus[g]; delete voulus[g]; let n = 0;
    if (f) { const L = g === "plus" ? [].concat(...Object.values(AJOUTS)).filter(t => f(defFx(t)[0], Object.keys(AJOUTS).find(F => AJOUTS[F].includes(t)))) : [].concat(...Object.keys(LISTE).map(F => LISTE[F].map((x, i) => [F, i]).filter(([, i]) => f(LISTE[F][i][0], F)))); n = L.length; if (n) voulus[g] = L; }
    if (d && (avait || voulus[g])) { d.innerHTML = ""; const p = d.closest("details"); if (p && p.open) remplit(d); } return n;
  }
  function galerie(g) {
    const s = sel, c = (P.el[s] || {}).c || {}, dec = decoupe(s), genreVu = dec ? "lettres" : "image", choisie = ouverts[g][genreVu];
    if (voulus[g]) { const on = g === "plus" ? -1 : actif(c, dec), V = vignettes(s, g === "plus" ? voulus[g].map(t => ["fxAjoute", t, defFx(t)[0], [Object.assign(neuve(t, dec), MONTRE[t])], (EFFETS[t] || {}).aide || TEX_AIDES[t] || ""]) : voulus[g].map(([F, i]) => ["fxPreset", RANG[F] + i, LISTE[F][i][0], prepare(RANG[F] + i, dec), "", on === RANG[F] + i ? "on" : ""])); return [`<div class="al-choix fx-choix">${V.h}</div>`, V.vue]; }
    if (g === "plus") {
      const F = AJOUTS[choisie] ? choisie : "Simples", V = vignettes(s, AJOUTS[F].map(t => ["fxAjoute", t, defFx(t)[0], [Object.assign(neuve(t, dec), MONTRE[t])], (EFFETS[t] || {}).aide || TEX_AIDES[t] || ""]));
      return [familles(g, Object.keys(AJOUTS), F) + `<div class="al-choix fx-choix">${V.h}</div>`, V.vue];
    }
    const on = actif(c, dec), F = LISTE[choisie] ? choisie : (on >= 0 ? Object.keys(LISTE).find(f => on >= RANG[f] && on < RANG[f] + LISTE[f].length) : dec ? "Lettres et formes" : "Photo");
    const V = vignettes(s, [["fxPreset", "non", "Aucun", null, "Retirer le filtre tout fait ; les retouches ajoutées à la main restent"]].concat(LISTE[F].map((x, i) => ["fxPreset", RANG[F] + i, x[0], prepare(RANG[F] + i, dec), "", on === RANG[F] + i ? "on" : ""])));
    return [familles(g, Object.keys(LISTE), F) + `<div class="al-choix fx-choix">${V.h}</div>` + (on === -2 ? `<p class="petit">Un filtre est posé, avec d'autres réglages que les siens.</p>` : ""), V.vue];
  }
  const boite = (g, id, titre, ouvert) => repli(id, titre, `<div class="fx-galerie" data-galerie="fx-${g}"></div>`, ouvert);      // remplie par branche() : fermée, elle ne dessine rien
  function remplit(d) { if (!d.isConnected || !sel || !trouve(sel)) return; const [h, v] = galerie(d.dataset.galerie.slice(3)); d.style.setProperty("--vue", `url("${v}")`); d.innerHTML = h; d.querySelectorAll("button[data-act]").forEach(b => { b.onclick = FAITS[b.dataset.act]; }); d.querySelectorAll("button[data-fam]").forEach(b => { b.onclick = () => { ouverts[b.dataset.gal][decoupe(sel) ? "lettres" : "image"] = b.dataset.fam; remplit(d); }; }); }
  function branche() {
    panneau.querySelectorAll(".fx-galerie").forEach(d => { const p = d.closest("details"), g = d.closest(".grp"); if (!p) return;
      const voit = () => p.open && !d.firstChild && !(g && g.hidden) && !!d.offsetParent; if (voit()) remplit(d); else if (p.open) requestAnimationFrame(() => { if (d.isConnected && voit()) remplit(d); });
      p.addEventListener("toggle", () => { if (p.open && !d.firstChild) remplit(d); }); });
    const a = panneau.querySelector('[data-act="fxAvant"]'); if (a) { const bas = ev => { ev.preventDefault(); avant(true); }, haut = () => avant(false); a.addEventListener("pointerdown", bas); ["pointerup", "pointerleave", "pointercancel", "blur"].forEach(n => a.addEventListener(n, haut)); a.addEventListener("keydown", ev => { if (/^( |Enter)$/.test(ev.key) && !ev.repeat) bas(ev); }); a.addEventListener("keyup", haut); }
  }
  let cachees = false;
  function avant(oui) {                // tant qu'on appuie : l'objet sans ses retouches. Le réglage est remis aussitôt la page peinte : rien n'est noté ni perdu
    if (oui === cachees) return; cachees = oui; if (!oui) { rendu(); return; }
    const l = (sels.length ? sels : [sel]).map(s => s && P.el[s] && P.el[s].c).filter(c => c && c.fx), g = l.map(c => c.fx); l.forEach(c => { c.fx = []; }); try { rendu(); } finally { l.forEach((c, i) => { c.fx = g[i]; }); }
  }

  /* ---------- le bloc du volet (groupeRetouches, textures.js) ---------- */
  function haut(c) { const g = genre(trouve(sel), ajoutDe(sel)); return boite("fx", "filtres", `Filtres tout faits : ${PLAT.length}, en un clic`, /^(image|video|film)$/.test(g)); }
  function bas(c, l) {
    return (l.length ? num("Force de l'ensemble", "c.fxf", { min: 0, max: 100, u: "%", ph: 100 }) : "") + boite("plus", "retouches", `Ajouter une retouche : ${Object.values(AJOUTS).reduce((n, x) => n + x.length, 0)}`, true)
      + (l.length ? `<div class="outils">${bouton("fxAvant", "◐ Avant", ' title="Garder appuyé : l\'objet sans ses retouches"')}${bouton("fxTout", "Retirer toute la chaîne")}</div>` + (sel !== "body" ? choix("Au survol", "c.sv.fxs", [["", "Toujours là"], ["sans", "Elles s'enlèvent"], ["avec", "Elles n'arrivent qu'alors"]]) : "") : "");
  }
  function reglages(x, k) {            // les réglages d'un effet de plus-effets.js, après ses curseurs
    const E = EFFETS[x.t]; if (!E) return "";
    return (E.coul || []).map(([c, n]) => couleur(n, k + c)).join("") + (E.echange ? `<div class="outils">${bouton("fxEchange", "⇄ Échanger les deux couleurs", ` data-v="${k.split(".")[2]}"`)}</div>` : "")
      + (E.choix || []).map(([c, n, o]) => choix(n, k + c, o)).join("") + (E.coches || []).map(([c, t]) => coche(k + c, t)).join("");
  }
  const plies = new WeakSet(), deplies = new WeakSet(), plie = (x, n) => plies.has(x) || (n > 2 && !deplies.has(x));      // une longue chaîne : ses cartes se replient sur leur nom

  /* ---------- la taille de l'objet (c.fxr), pour les effets faits de carreaux et ceux qui débordent (leur zone) ---------- */
  const aCarreaux = c => Array.isArray(c.fx) && c.fx.some(x => x && !x.cache && ((EFFETS[x.t] && EFFETS[x.t].bb) || x.deb || x.doux || x.t === "lisere"));
  function mesure(c, s) { if (!aCarreaux(c)) { if (c.fxr) { delete c.fxr; return true; } return false; } const r = tailleFxAu(s); if (!r || r[0] < 4 || r[1] < 4) return false; if (c.fxr && (appareil !== "d" || [0, 1].every(i => Math.abs(c.fxr[i] / r[i] - 1) < 0.015))) return false; c.fxr = r; return true; }
  function ajuste() {                  // un objet agrandi, un texte plus long : les carreaux restent carrés (valide, editeur.js)
    let oui = false; for (const s in P.el) { const c = P.el[s].c; if (c && (c.fxr || c.fx) && mesure(c, s)) oui = true; } if (oui) rendu();
  }

  const chaque = fn => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true), l = it && Array.isArray(it.c.fx) ? it.c.fx : null; if (l) fn(l, it.c, s); }); rendu(); valide(); peint(); };
  const pose = faitsListe("fx", (l, x) => { const y = x.p ? x : neuve(x.t, decoupe(sel)); if (/var\(--mep-c/.test(JSON.stringify(y))) fixeTheme(); l.push(y); }, []);
  const FAITS = {
    fxAjoute: ev => pose.fxAjoute(ev),
    fxPreset: ev => { const v = ev.currentTarget.dataset.v; poseListe(v === "non" ? null : +v); },
    fxEchange: ev => { const i = +ev.currentTarget.dataset.v; chaque(l => { const x = l[i]; if (x) [x.c, x.c2] = [x.c2 || "#ffffff", x.c || "#000000"]; }); },
    fxPlie: ev => { const i = +ev.currentTarget.dataset.v, l = lire("c.fx") || [], x = l[i]; if (!x) return; if (plie(x, l.length)) { plies.delete(x); deplies.add(x); } else { deplies.delete(x); plies.add(x); } peint(); },
    fxAvant: () => {},
  };
  function poseListe(i) {              // un filtre tout fait prend la place de celui d'avant, là où il était dans la chaîne
    (sels.length ? sels : [sel]).forEach(s => {
      const it = s && itemDe(s, true); if (!it) return; const l = Array.isArray(it.c.fx) ? it.c.fx : [], vide = !l.length, n = l.findIndex(x => x && x.p), y = i == null ? [] : prepare(i, decoupe(s));
      if (/var\(--mep-c/.test(JSON.stringify(y))) fixeTheme(); const r = l.filter(x => !(x && x.p)); r.splice(n < 0 ? r.length : l.slice(0, n).filter(x => !(x && x.p)).length, 0, ...y);
      if (!r.length) { delete it.c.fx; delete it.c.fxau; delete it.c.fxf; delete it.c.fxr; if (it.c.sv) delete it.c.sv.fxs; regleCibleFx(it.c, s, "tout"); return; }
      if (vide && !it.c.fxo && /^(section|zone)$/.test(genre(trouve(s), ajoutDe(s)))) regleCibleFx(it.c, s, "fond"); if (it.c.fxau && y.length) y.forEach(x => { x.au = true; }); it.c.fx = r; mesure(it.c, s);
    });
    rendu(); valide(); peint();
  }
  return { cherche, haut, bas, branche, reglages, ajuste, plie, actif, avant, FAITS, LISTE, PLAT, AJOUTS, RANG };
})();
