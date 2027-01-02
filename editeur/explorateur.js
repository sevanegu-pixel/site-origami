/* Origami Atelier : l'explorateur de fichiers. Les fichiers du site rangés en dossiers (mediatheque.js), les banques d'images libres
   (banques.js) et les fichiers de l'ordinateur, dans une même fenêtre : chercher, voir en grand, ranger, importer, poser sur la page.
   xpOuvre(o) : ouvre la fenêtre, ou la ramène devant. o.lieu : où aller ("tous", "image", "banques", "ordi"…) ; o.choisir : on vient chercher
   un fichier pour un réglage, { sorte, plusieurs, suite, annule } : la page attend sous un voile tant que le choix n'est pas fait.
   xpMonte(racine, o) : peint l'explorateur dans une racine donnée, de n'importe quel document (rien ici ne suppose qu'il vit dans la page de
   l'éditeur : ses écouteurs sont sur sa racine). La racine vient de window.ATELIER_FENETRE quand l'appli sait ouvrir des fenêtres, sinon d'un
   panneau flottant fait ici. Les fichiers du Mac viennent de window.ATELIER_ORDI quand l'appli le donne, sinon de ce que permet le navigateur.
   choisirPhoto, choisirVideo, choisirFichier : ce qu'appellent le volet de droite et le catalogue « Ajouter ». */
"use strict";
const { xpMonte, xpOuvre } = (() => {
  const M = xpMedias, K = xpBanques, nu = M.nu, GOUTS = "mep-explorateur";
  const gouts = Object.assign({ vue: "tuiles", cote: 128, tri: "recent", volet: 1, lieu: "tous", plis: {}, genre: "images", sens: "", libre: 0 }, (() => { try { return JSON.parse(localStorage.getItem(GOUTS)) || {}; } catch (e) { return {}; } })());
  const noteGouts = () => { try { localStorage.setItem(GOUTS, JSON.stringify(gouts)); } catch (e) {} };
  const TRACES = {
    tous: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z", image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01", video: "M3 6h12v12H3zM15 10.5l6-3.5v10l-6-3.5", son: "M9 18V6l10-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z", doc: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
    coeur: "M12 20s-7.5-4.8-7.5-10.4A4.1 4.1 0 0 1 12 7.2a4.1 4.1 0 0 1 7.5 2.4C19.500 15.200 12 20 12 20z", vrac: "M4 13h4l2 3h4l2-3h4M4 13l3-8h10l3 8v6H4z", corbeille: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5", dossier: "M3 6h6l2 2h10v11H3z", globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3.500 3.500 3.500 14.500 0 18M12 3c-3.500 3.500-3.500 14.500 0 18",
    ordi: "M5 5h14v10H5zM2.500 19h19", loupe: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 20 20", liste: "M4 6h16M4 12h16M4 18h16", plus: "M12 5v14M5 12h14", importe: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4", telecharge: "M12 4v12M7 11l5 5 5-5M4 20h16", ferme: "M6 6l12 12M18 6 6 18", oeil: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z",
    gauche: "M15 5l-7 7 7 7", droite: "M9 5l7 7-7 7", grand: "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7", volet: "M4 5h16v14H4zM9.500 5v14", points: "M5.500 12h.01M12 12h.01M18.500 12h.01", lien: "M14 5h5v5M19 5l-8 8M17 14v5H5V7h5", coche: "M5 12.500l4.500 4.500L19 7.500", fleche: "M12 5v14M6 13l6 6 6-6", page: "M4 4h16v16H4zM4 9h16M9 9v11",
    photo: "M7 3v14h14M3 7h14v14", retouche: "M7 3v14h14M3 7h14v14", ciseaux: "M6 6.500a2.500 2.500 0 1 0 0 .1M6 17.500a2.500 2.500 0 1 0 0 .1M8 8l12 9M8 16l12-9",
  };
  const ic = n => `<svg class="xp-ic${n === "points" ? " gros" : ""}" viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[n] || TRACES.doc}"/></svg>`;
  const SORTES = { image: "Images", video: "Vidéos", son: "Sons", doc: "Documents" }, UNE = { image: "Image", video: "Vidéo", son: "Son", doc: "Document" };
  const COTES = [84, 420];            // la plus petite et la plus grande des vignettes
  const TRIS = { recent: "Les plus récents", nom: "Nom, de A à Z", nomz: "Nom, de Z à A", poids: "Les plus lourds", sorte: "Par sorte" };
  const GENRES = { images: "Images", photo: "Photos", dessin: "Dessins", video: "Vidéos", son: "Sons" };
  const IDEES = ["cirque", "funambule", "masque", "rideau rouge", "affiche ancienne", "fumée", "papier plié", "engrenages", "toits la nuit", "ciel étoilé"];
  const minutes = s => s ? Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0") : "";
  const compte = (n, un, des) => `${n.toLocaleString("fr")} ${n > 1 ? des || un + "s" : un}`;
  const comparable = (a, b) => a.localeCompare(b, "fr", { numeric: true, sensitivity: "base" });
  const DEBUT = new RegExp(`^(https?:|blob:|data:image/|${location.protocol})`, "i");      // les seules adresses qu'on écrit dans la fenêtre (l'essai Mac sert le site par une adresse à lui)
  const src = u => DEBUT.test(u || "") ? esc(u) : "";
  const convient = (m, sorte) => sorte === "pdf" ? m.ext === "pdf" : sorte === "fichier" ? m.d === "fichiers" : m.sorte === sorte;
  const heure = t => { const d = new Date(t), j = new Date(), demain = new Date(+j + 864e5); return (d.toDateString() === j.toDateString() ? "aujourd'hui" : d.toDateString() === demain.toDateString() ? "demain" : d.toLocaleDateString("fr", { weekday: "long" })) + " à " + d.toLocaleTimeString("fr", { hour: "2-digit", minute: "2-digit" }); };
  let porte = null;                   // ce qu'on glisse hors de l'explorateur : { objets, instance } ; la page le lit au moment du dépôt

  /* ---------- poser sur la page ---------- */
  const empeche = () => !doc ? "La page n'est pas encore là" : jadis ? "Vous regardez une version d'avant : « Revenir à maintenant » d'abord" : mode !== "edit" ? "Repasser sur « Éditer » pour ajouter un objet" : "";
  const nomCalque = m => UNE[m.sorte] + " · " + (m.titre.length > 40 ? m.titre.slice(0, 40) + "…" : m.titre);
  function proportions(m) {           // largeur sur hauteur, notée à l'import ou lue dans l'image
    if (m.f.dim && m.f.dim[1]) return Promise.resolve(m.f.dim[0] / m.f.dim[1]);
    if (!m.mini) return Promise.resolve(m.sorte === "video" ? 16 / 9 : 1.4);
    return new Promise(ok => { const i = new Image(), t = setTimeout(() => ok(1.4), 5000), fin = r => { clearTimeout(t); ok(r > 0.05 && r < 20 ? r : 1.4); }; i.onload = () => fin(i.naturalWidth / i.naturalHeight); i.onerror = () => fin(1.4); i.src = m.mini; });
  }
  const boite = (r, L, H) => { let w = L, h = L / r; if (h > H) { h = H; w = H * r; } return [Math.max(40, Math.round(w)), Math.max(30, Math.round(h))]; };
  function unObjet(m, r) {
    if (m.sorte === "image") { const [w, h] = boite(r, 420, 460); ajoute("image", Object.assign({ src: m.src }, m.f.alt ? { alt: m.f.alt } : {}), w, h, { nom: nomCalque(m) }); }
    else if (m.sorte === "video") { const [w, h] = boite(r, 640, 520); ajoute("film", Object.assign({ source: "fichier", src: m.src, commandes: true, fit: "contain" }, m.affiche ? { poster: "../" + m.affiche } : {}), w, h, { nom: nomCalque(m) }); }
    else if (m.sorte === "son") ajoute("son", { src: m.src, titre: m.titre }, 360, 80, { nom: nomCalque(m) });
    else if (m.ext === "pdf") ajoute("code", { sorte: "site", url: m.src, titre: m.titre, lien: true, lienTexte: "Ouvrir le document" }, 560, 720, { nom: nomCalque(m) });
    else ajoute("bouton", { html: "Télécharger " + esc(m.titre), href: m.src, cible: true }, 280, 54, { nom: "Bouton de téléchargement", c: { bg: "#9781ff", color: "#0b0a10", gras: "600" } });
  }
  function placeA(s, x, y) { const g = geoDe(s, true); rattrape(s, g, [x, y]); rangeParPlace(s); reancre(); accroches([s]); rendu(); valide(); }      // le milieu de l'objet vient sous la souris, dans la section qu'elle montre
  function dUnGeste(fn) {             // plusieurs objets posés d'un coup : un seul « Annuler » les retire
    const avant = dernier; fn();
    const i = pile.lastIndexOf(avant); if (i >= 0) pile.length = i + 1;
    peint();
  }
  async function posePage(ms, o) {    // o.x, o.y : là où on lâche ; o.galerie : tout dans une galerie
    o = o || {}; const non = empeche(); if (non) { dit(non); return false; }
    ms = ms.filter(Boolean); if (!ms.length) return false;
    const formats = await Promise.all(ms.map(proportions)); if (empeche()) return false;
    finTexte();
    dUnGeste(() => {
      if (o.x != null) choisit(null);
      if (o.galerie) { ajoute("galerie", { items: ms.map(m => Object.assign({ src: m.src }, m.f.alt ? { alt: m.f.alt } : {})), mode: "grille", cols: 3, colsm: 2, gap: 8, ratio: "1/1", fit: "cover", clic: "agrandir", survol: "zoom" }, 640, 430, { nom: "Galerie en grille" }); if (o.x != null) placeA(sel, o.x, o.y); }
      else ms.forEach((m, i) => { unObjet(m, formats[i]); if (o.x != null) placeA(sel, o.x + i * 30, o.y + i * 30); });
    });
    dit(ms.length > 1 ? (o.galerie ? "La galerie est" : ms.length + " objets sont") + " sur la page" : `« ${ms[0].titre} » est sur la page`);
    return true;
  }
  function poseCredit(liste, sous) {  // le crédit d'une image à citer, en petit : sous l'image qu'on vient de poser, ou là où on regarde
    const non = empeche(); if (non) { dit(non); return; }
    const e = sous && trouve(sous), r = e && e.getBoundingClientRect(), html = liste.map(c => K.phraseHtml(c)).join("<br>");
    dUnGeste(() => {
      ajoute("texte", { html }, r ? Math.max(180, Math.round(r.width)) : 420, 20, { nom: "Crédit" + (liste.length > 1 ? "s" : ""), g: { fs: 11, lh: 1.4 }, c: { color: "#ffffff", op: 0.75, font: policeDe("main p,p") } });
      if (r) { const h = trouve(sel).getBoundingClientRect().height; placeA(sel, r.left + r.width / 2, r.bottom + 8 + h / 2); }
    });
    dit("Le crédit est posé : il se déplace et se règle comme un texte");
  }
  function recoit(m) {                // ce que l'objet choisi sur la page peut faire de ce fichier : { mot, fait }
    const e = doc && sel && sels.length < 2 && !empeche() && trouve(sel); if (!e) return null;
    const a = ajout(), G = genre(e, a), vers = (mot, fait) => ({ mot, fait: () => { fait(ajout()); rendu(); valide(); peint(); dit(mot + " : c'est fait"); } });
    if (m.sorte === "image" && G === "image") return vers("Remplacer l'image choisie", x => { if (x) { x.data.src = m.src; if (m.f.alt) x.data.alt = m.f.alt; } else item(true).c.src = m.src; });
    if (m.sorte === "image" && G === "galerie") return vers("Ajouter à la galerie choisie", x => { (x.data.items = x.data.items || []).push({ src: m.src }); });
    if (m.sorte === "image" && /^(section|zone|page|forme)$/.test(G)) return vers(G === "section" ? "Mettre en fond de la section choisie" : G === "page" ? "Mettre en fond de la page" : "Mettre en fond de l'objet choisi", () => ecrire("c.bgi", m.src));
    if (m.sorte === "video" && G === "video") return vers("Remplacer la vidéo choisie", () => { item(true).c.src = m.src; });
    if (m.sorte === "video" && G === "film") return vers("Remplacer la vidéo choisie", x => { Object.assign(x.data, { source: "fichier", src: m.src }); if (m.affiche) x.data.poster = "../" + m.affiche; else delete x.data.poster; });
    if (m.sorte === "son" && G === "son") return vers("Remplacer le son choisi", x => { x.data.src = m.src; x.data.titre = m.titre; });
    if (m.ext === "pdf" && G === "code" && a.data.sorte === "site") return vers("Remplacer le document choisi", x => { x.data.url = m.src; });
    if (G === "bouton" && m.d === "fichiers") return vers("Le bouton choisi ouvre ce fichier", x => { x.data.href = m.src; x.data.cible = true; });
    return null;
  }
  const deFichiers = ev => ev.dataTransfer && [...ev.dataTransfer.types].includes("Files");
  function brancheDepot() {           // la page ouverte reçoit ce qu'on lâche dessus : un fichier de l'explorateur, une image d'une banque, un fichier du Finder
    const d = frame.contentDocument; if (!d || d.__xpDepot) return; d.__xpDepot = 1;
    const suit = ev => { if (!porte && !deFichiers(ev)) return; ev.preventDefault(); ev.stopPropagation(); ev.dataTransfer.dropEffect = "copy"; };
    d.addEventListener("dragenter", suit, true); d.addEventListener("dragover", suit, true);
    d.addEventListener("drop", async ev => {
      if (!porte && !deFichiers(ev)) return;
      ev.preventDefault(); ev.stopPropagation();
      const non = empeche(); if (non) { dit(non); return; }
      const p = porte, x = ev.clientX, y = ev.clientY, vise = ev.altKey ? ev.target.closest("mep-a[data-type=image],img") : null, fs = p ? null : [...ev.dataTransfer.files]; porte = null;
      const i = p ? p.instance : await xpOuvre({ discret: true }); if (!i) return;
      const ms = await i.convertit(p ? p.objets : fs.map(f => i.duFichier(f))); repart(); if (!ms || !ms.length) return;
      if (vise && ms.length === 1 && ms[0].sorte === "image") { choisit(vise.closest("mep-a") || vise, false, true); const r = recoit(ms[0]); if (r) { r.fait(); return; } }
      if (await posePage(ms, { x, y })) i.apresPose(ms, sel);
    }, true);
  }
  frame.addEventListener("load", brancheDepot);
  ["dragover", "drop"].forEach(n => window.addEventListener(n, ev => { if (deFichiers(ev) && !ev.defaultPrevented) { ev.preventDefault(); if (n === "drop") dit("Lâcher un fichier sur la page, ou dans l'explorateur de fichiers"); } }));      // un fichier lâché à côté ne doit pas remplacer l'appli

  /* ---------- les fichiers de l'ordinateur ---------- */
  /* Un nœud : { id, nom, dossier, taille, modifie, sorte, enfants() → [nœuds], lire() → File }. Trois provenances : l'appli Mac (ATELIER_ORDI),
     un dossier ouvert ou lâché dans le navigateur, des fichiers choisis un à un. Rien ne quitte l'ordinateur tant qu'on n'importe pas. */
  let rang = 0;
  const noeud = (nom, plus) => Object.assign({ id: "n" + rang++, nom, dossier: false, sorte: M.sorteDe(nom) === "doc" && /\.(hei[cf]|tiff?|bmp)$/i.test(nom) ? "image" : M.sorteDe(nom), ext: M.extDe(nom) }, plus);
  const deFile = f => noeud(f.name, { taille: f.size, modifie: f.lastModified, lire: async () => f });
  const ordre = l => l.filter(n => !/^[.~$]/.test(n.nom) && n.nom !== "Icon\r").sort((a, b) => (b.dossier ? 1 : 0) - (a.dossier ? 1 : 0) || comparable(a.nom, b.nom));
  const memo = fn => { let p = null; return () => p || (p = fn().then(ordre, e => { p = null; throw e; })); };
  const dePoignee = h => h.kind === "directory" ? noeud(h.name, { dossier: true, enfants: memo(async () => { const r = []; for await (const e of h.values()) r.push(dePoignee(e)); await Promise.all(r.filter(n => !n.dossier).map(async n => { try { const f = await n.lire(); n.taille = f.size; n.modifie = f.lastModified; } catch (e) {} })); return r; }) }) : noeud(h.name, { lire: () => h.getFile() });
  const deEntree = e => e.isDirectory ? noeud(e.name, { dossier: true, enfants: memo(async () => {
    const l = e.createReader(), r = []; for (;;) { const p = await new Promise((ok, non) => l.readEntries(ok, non)); if (!p.length) break; r.push(...p); }
    const n = r.map(deEntree); await Promise.all(n.filter(x => !x.dossier).map(async x => { try { const f = await x.lire(); x.taille = f.size; x.modifie = f.lastModified; } catch (err) {} })); return n;
  }) }) : noeud(e.name, { lire: () => new Promise((ok, non) => e.file(ok, non)) });
  function deChemins(fs) {            // la réponse d'un <input webkitdirectory> : une liste plate de fichiers avec leur chemin
    const racines = [], par = new Map(), dossierDe = c => {
      if (par.has(c)) return par.get(c);
      const i = c.lastIndexOf("/"), l = [], n = noeud(c.slice(i + 1), { dossier: true, enfants: async () => ordre(l) }); n.__l = l; par.set(c, n);
      if (i < 0) racines.push(n); else dossierDe(c.slice(0, i)).__l.push(n);
      return n;
    };
    fs.forEach(f => { const c = f.webkitRelativePath || f.name, i = c.lastIndexOf("/"); if (i < 0) racines.push(deFile(f)); else dossierDe(c.slice(0, i)).__l.push(deFile(f)); });
    return racines;
  }
  const MACS = new Map();             // un fichier du Mac garde son nœud, donc sa vignette et sa place dans la sélection, tant qu'il n'a pas changé ; un dossier se relit chaque fois qu'on l'ouvre
  function deMac(x) {
    const la = MACS.get(x.id); if (la && la.nom === x.nom && (la.dossier || (la.taille === x.taille && la.modifie === x.modifie))) return la;
    const n = x.dossier !== false ? noeud(x.nom, { dossier: true, mac: x.id, enfants: async () => ordre((await window.ATELIER_ORDI.lister(x.id)).map(deMac)) })
      : noeud(x.nom, { taille: x.taille, modifie: x.modifie, mac: x.id, lire: async () => { const b = await window.ATELIER_ORDI.lire(x.id); return new File([b], x.nom, { type: b.type || x.type || "", lastModified: x.modifie || Date.now() }); } });
    if (n.sorte === "video" || n.sorte === "son") n.url = new URL(`/ordi/${encodeURIComponent(x.id)}`, location.href).href;      // il se lit là où il est, par morceaux : une prise de plusieurs Go s'ouvre tout de suite
    MACS.set(x.id, n); return n;
  }
  const ORDI = { racines: [], pile: [], vus: new Set() };
  function ajouteRacines(l) { l.forEach(n => { if (!(n.mac && ORDI.vus.has(n.mac))) { if (n.mac) ORDI.vus.add(n.mac); ORDI.racines.push(n); } }); }
  const vignettes = [];               // les petites images des photos de l'ordinateur se font deux par deux : une photo de téléphone pèse lourd une fois ouverte
  let enCours = 0;
  function vignette(n) {
    if (n.vig) return n.vig;
    return n.vig = new Promise(ok => { vignettes.push([n, ok]); tourne_(); });
  }
  async function tourne_() {
    if (enCours > 1 || !vignettes.length) return;
    const [n, ok] = vignettes.shift(); enCours++;
    try {
      const f = await n.lire(); let i;
      if (n.ext === "svg" || n.ext === "gif") ok(URL.createObjectURL(f));
      else {
        try { i = await createImageBitmap(f, { resizeWidth: 320, resizeQuality: "medium", imageOrientation: "from-image" }); } catch (e) { const u = URL.createObjectURL(f); i = new Image(); i.src = u; await i.decode(); setTimeout(() => URL.revokeObjectURL(u), 3000); }
        const w = i.naturalWidth || i.width, h = i.naturalHeight || i.height, k = Math.min(1, 320 / w), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); if (i.close) i.close();
        c.toBlob(b => ok(b ? URL.createObjectURL(b) : ""), "image/webp", 0.8);
      }
    } catch (e) { ok(""); }
    enCours--; tourne_();
  }
  const adresseNoeud = async n => n.url || (n.url = URL.createObjectURL(await n.lire()));

  /* ---------- la fenêtre ---------- */
  function xpMonte(racine, options) {
    options = options || {};
    const D = racine.ownerDocument, R = D.createElement("div"), q = s => R.querySelector(s), qa = s => [...R.querySelectorAll(s)];
    if (!D.querySelector("link[data-xp]")) {      // la feuille de style suit l'explorateur dans la fenêtre où il s'ouvre
      const l = D.createElement("link"), ici = document.querySelector('link[href*="explorateur.css"]'); l.rel = "stylesheet"; l.href = ici ? ici.href : new URL("explorateur.css", location.href).href; l.setAttribute("data-xp", ""); D.head.appendChild(l);
    }
    let choix = null, lieu = gouts.lieu, cherche = "", filtres = { usage: "", citer: false }, choisis = [], ancre = null, vis = null, connus = new Map(), affiches = [], retire = null, envoi = null, fini = false, minuterie = 0, deFiche = false;
    const B = { q: "", en: "", force: null, items: [], etats: {}, attente: {}, vus: new Set(), stop: null, ecartees: 0, tour: 0, seule: "" };      // la recherche en cours dans les banques
    R.className = "xp"; R.tabIndex = -1; R.lang = "fr";
    R.innerHTML = `<header class="xp-haut">
        <button data-f="volet" title="Montrer ou cacher les dossiers" aria-label="Montrer ou cacher les dossiers">${ic("volet")}</button>
        <div class="xp-fil"></div>
        <form class="xp-cherche" role="search">${ic("loupe")}<input type="search" placeholder="Chercher…" aria-label="Chercher"></form>
        <button data-f="affichage" title="Trier, filtrer, changer l'affichage"><span>Affichage</span> ▾</button>
        <button data-f="importe" class="fort" title="Mettre sur le site des fichiers de cet ordinateur">${ic("importe")}<span>Importer</span></button>
      </header>
      <nav class="xp-lieux" aria-label="Où chercher"></nav>
      <div class="xp-outils"></div>
      <div class="xp-liste" role="listbox" aria-multiselectable="true" tabindex="0" aria-label="Fichiers"></div>
      <aside class="xp-fiche" aria-label="Le fichier choisi"></aside>
      <div class="xp-envoi" hidden></div>
      <footer class="xp-pied"></footer>
      <div class="xp-mot" role="status" hidden></div>
      <input type="file" multiple hidden data-fichiers>`;
    racine.appendChild(R);
    const L = q(".xp-liste"), F = q(".xp-fiche"), V = q(".xp-lieux"), O = q(".xp-outils"), P_ = q(".xp-pied"), saisie = q(".xp-cherche input"), entree = q("[data-fichiers]");
    const estBanque = () => /^banque/.test(lieu), estOrdi = () => lieu === "ordi", dossierIci = () => /^dossier:/.test(lieu) ? lieu.slice(8) : "";

    /* Repeindre au mauvais moment fait perdre un clic, une saisie ou la vidéo qu'on regarde : on n'écrit que ce qui a changé, et le clavier
       reste ici (perdu, il irait à la page : « Supprimer » y effacerait l'objet choisi). */
    const vus = new WeakMap();
    function ecris(el, h) {
      if (vus.get(el) === h) return false;
      const a = D.activeElement, dedans = a && a !== el && el.contains(a), f = dedans && a.dataset.f;
      vus.set(el, h); el.innerHTML = h;
      if (dedans) (f && el.querySelector(`[data-f="${f}"]`) || R).focus({ preventScroll: true });
      return true;
    }

    /* un mot en bas, avec parfois un geste à proposer */
    const cachee = () => !!options.cachee && options.cachee();
    function mot(t, geste, f, duree) {
      if (cachee()) { dit(t); return; }
      const m = q(".xp-mot"); clearTimeout(minuterie); m.innerHTML = `<span>${esc(t)}</span>${geste ? `<button>${esc(geste)}</button>` : ""}<button class="xp-x" aria-label="Fermer ce message">${ic("ferme")}</button>`; m.hidden = false;
      const ferme = () => { if (m.contains(D.activeElement)) R.focus({ preventScroll: true }); m.hidden = true; }; m.querySelector(".xp-x").onclick = ferme;
      if (geste) m.querySelector("button").onclick = () => { ferme(); f(); };
      minuterie = setTimeout(ferme, duree || (geste ? 9000 : 5000));
    }
    const annulable = t => mot(t, "Annuler", () => { M.annule(); });

    /* ---------- une petite fenêtre dans la fenêtre ---------- */
    function demande(o) {             // o : { titre, corps, ok, danger, autre, prete(boite) } ; rend l'objet des champs (data-c), false (annulé) ou "autre"
      if (cachee()) options.montre();
      return new Promise(rends => {
        const v = D.createElement("div"); v.className = "xp-dial"; v.innerHTML = `<form role="dialog" aria-modal="true"><h3>${esc(o.titre)}</h3><div class="xp-corps">${o.corps || ""}</div><div class="xp-gestes">${o.autre ? `<button type="button" data-autre style="margin-right:auto">${esc(o.autre)}</button>` : ""}${o.seul ? "" : `<button type="button" data-non>Annuler</button>`}<button class="fort${o.danger ? " danger" : ""}">${esc(o.ok || "D'accord")}</button></div></form>`;
        const avant = D.activeElement, fin = r => { v.remove(); (avant && avant.isConnected && R.contains(avant) ? avant : R).focus({ preventScroll: true }); rends(r); }, f = v.firstElementChild;
        f.onsubmit = ev => { ev.preventDefault(); const r = {}; v.querySelectorAll("[data-c]").forEach(c => { if (c.type === "radio") { if (c.checked) r[c.dataset.c] = c.value; } else r[c.dataset.c] = c.type === "checkbox" ? c.checked : c.value.trim(); }); if (o.verifie) { const e = f.querySelector(".xp-non") || f.querySelector(".xp-corps").appendChild(Object.assign(D.createElement("p"), { className: "xp-non" })), b = f.querySelector(".fort"); b.disabled = true; e.textContent = "Un instant…"; Promise.resolve().then(() => o.verifie(r)).then(() => fin(r), err => { b.disabled = false; e.textContent = err.message; }); } else fin(r); };
        if (!o.seul) v.querySelector("[data-non]").onclick = () => fin(false);
        if (o.autre) v.querySelector("[data-autre]").onclick = () => fin("autre");
        v.addEventListener("keydown", ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); fin(false); } });
        R.appendChild(v); if (o.prete) o.prete(v);
        const c = v.querySelector("input:not([type=checkbox]):not([type=radio]),select,textarea") || v.querySelector(".fort"); c.focus(); if (c.select) c.select();
      });
    }
    const nommer = (titre, valeur, ok) => demande({ titre, ok, corps: `<input type="text" data-c="nom" value="${esc(valeur || "")}" maxlength="120" aria-label="Nom">` }).then(r => r && r.nom);
    function relie() { demande({ titre: "Relier l'appli au site", ok: "Relier…", corps: `<p>Pour mettre un fichier sur le site, l'appli a besoin de sa clé (une fois par an). Le rangement, lui, se garde déjà sur cet ordinateur.</p>` }).then(r => { if (r) relier(false); }); }

    /* ---------- les lieux, à gauche ---------- */
    function peintLieux() {
      const ms = M.medias().filter(m => !m.f.corbeille), n = f => ms.filter(f).length, corb = M.medias().filter(m => m.f.corbeille).length, dans = {};
      ms.forEach(m => { dans[m.dossier] = (dans[m.dossier] || 0) + 1; });
      const l = (id, icone, nom, nb, plus) => `<button class="xp-l${lieu === id ? " on" : ""}" data-lieu="${esc(id)}"${plus || ""}>${ic(icone)}<span>${esc(nom)}</span>${nb ? `<small>${nb}</small>` : ""}</button>`;
      const branche = (id, niveau) => M.sousDossiers(id).map(d => { const fils = M.sousDossiers(d.id).length, plie = gouts.plis[d.id]; return `<div class="xp-r" style="--n:${niveau}">${fils ? `<button class="xp-pli" data-pli="${esc(d.id)}" aria-label="${plie ? "Déplier" : "Replier"}">${plie ? "▸" : "▾"}</button>` : ""}${l("dossier:" + d.id, "dossier", d.nom, dans[d.id], ` draggable="true" data-dossier="${esc(d.id)}"`)}</div>${fils && !plie ? branche(d.id, niveau + 1) : ""}`; }).join("");
      const s = !choix || !/^(image|video|son)$/.test(choix.sorte) ? Object.keys(SORTES).filter(k => !choix || k === "doc" || (choix.sorte === "fichier" && k === "son")) : [choix.sorte], banques = !choix || /^(image|video|son)$/.test(choix.sorte);
      const haut = V.scrollTop;
      ecris(V, `<h4>Le site</h4>${l("tous", "tous", choix ? "Tout ce qui convient" : "Tous les fichiers", choix ? n(m => convient(m, choix.sorte)) : ms.length)}${s.map(k => l(k, k, SORTES[k], n(m => m.sorte === k))).join("")}${l("favoris", "coeur", "Favoris", n(m => m.f.favori))}
        <h4><button data-lieu="dossier:" class="${lieu === "dossier:" ? "on" : ""}" title="Les dossiers, et les fichiers rangés dans aucun">Dossiers</button><button data-f="dossier" title="Nouveau dossier" aria-label="Nouveau dossier">${ic("plus")}</button></h4>${branche("", 0) || `<p class="xp-petit">Aucun dossier pour l'instant.</p>`}${l("vrac", "vrac", "Non classés", dans[""])}
        ${banques ? `<h4>Banques libres de droits</h4>${l("banques", "globe", "Toutes les banques")}${Object.keys(K.BANQUES).filter(k => !choix || genresPermis().some(g => K.BANQUES[k].genres.includes(g))).map(k => l("banque:" + k, "globe", K.BANQUES[k].nom, K.pret(k) ? 0 : "à activer")).join("")}` : ""}
        <h4>Cet ordinateur</h4>${l("ordi", "ordi", "Fichiers de l'ordinateur")}
        ${choix ? "" : `<h4></h4>${l("corbeille", "corbeille", "Corbeille", corb)}`}`);
      V.scrollTop = haut;
    }
    const genresPermis = () => !choix ? Object.keys(GENRES) : choix.sorte === "image" ? ["images", "photo", "dessin"] : [choix.sorte];

    /* ---------- ce qui s'affiche au milieu ---------- */
    const clM = m => "m:" + m.k, clR = r => `b:${r.banque}:${r.id}`;
    function objets() {
      if (estBanque()) return B.items.filter(r => !B.seule || r.banque === B.seule).map(r => ({ cl: clR(r), r }));
      if (estOrdi()) return (ORDI.liste || []).filter(n => n.dossier || !choix || (choix.sorte === "pdf" ? n.ext === "pdf" : choix.sorte === "fichier" ? /doc|son/.test(n.sorte) : n.sorte === choix.sorte)).filter(n => nu(cherche).split(/\s+/).every(x => nu(n.nom).includes(x))).map(n => ({ cl: "o:" + n.id, n }));
      const mots = nu(cherche).split(/\s+/).filter(Boolean), id = dossierIci(), dansDossiers = /^dossier:/.test(lieu);
      let ms = M.medias().filter(m => !!m.f.corbeille === (lieu === "corbeille") && (!choix || convient(m, choix.sorte))), ds = [];
      if (SORTES[lieu]) ms = ms.filter(m => m.sorte === lieu);
      else if (lieu === "favoris") ms = ms.filter(m => m.f.favori);
      else if (lieu === "vrac") ms = ms.filter(m => !m.dossier);
      else if (dansDossiers) { if (mots.length) { const la = M.dedans(id); ms = ms.filter(m => !id || la.has(m.dossier)); } else { ms = ms.filter(m => m.dossier === id); ds = M.sousDossiers(id); } }
      if (mots.length) { ms = ms.filter(m => mots.every(x => m.cherche.includes(x))); ds = Object.values(M.dossiers()).filter(d => (lieu === "tous" || dansDossiers) && mots.every(x => nu(d.nom).includes(x)) && (!id || (d.id !== id && M.dedans(id).has(d.id)))); }
      if (filtres.usage) ms = ms.filter(m => !!M.emplois(m).length === (filtres.usage === "oui"));
      if (filtres.citer) ms = ms.filter(m => m.f.credit && m.f.credit.citer);
      const t = gouts.tri; ms = ms.slice().sort((a, b) => (t === "recent" ? (b.date || 0) - (a.date || 0) : t === "poids" ? b.poids - a.poids : t === "sorte" ? Object.keys(SORTES).indexOf(a.sorte) - Object.keys(SORTES).indexOf(b.sorte) : 0) || comparable(a.titre, b.titre) * (t === "nomz" ? -1 : 1));
      return ds.map(d => ({ cl: "d:" + d.id, d })).concat(ms.map(m => ({ cl: clM(m), m })));
    }
    const nomDe_ = o => o.m ? o.m.titre : o.r ? o.r.titre : o.d ? o.d.nom : o.n.nom;
    const sorteDe_ = o => o.m ? o.m.sorte : o.r ? o.r.sorte : o.n && !o.n.dossier ? o.n.sorte : "dossier";
    const sinon = (u, v) => src(u) && u !== v ? ` data-sinon="${src(u)}"` : "";      // l'adresse à essayer si la première ne vient pas
    const vignetteDe = x => gouts.cote > 190 && src(x.moyen) ? x.moyen : x.mini;      // en grand, la petite image serait floue
    function vue(o, liste) {          // l'image d'une tuile
      const x = o.m || o.r || o.n || o.d, s = sorteDe_(o), dure = o.r ? o.r.duree : o.m ? o.m.f.duree : 0;
      if (s === "dossier") return `<span class="xp-v xp-dos">${ic("dossier")}</span>`;
      const v = o.n || liste ? x.mini : vignetteDe(x);
      const img = o.n ? (s === "image" ? `<img data-vig="${o.n.id}" alt="">` : "") : src(v) ? `<img src="${src(v)}" alt="" loading="lazy" decoding="async"${o.r ? sinon(v === x.mini ? x.moyen : x.mini, v) : ""} draggable="false">` : "";
      return `<span class="xp-v${img ? "" : " xp-nue"}">${img || ic(s)}${!img && !liste ? `<b>${esc((x.ext || "").toUpperCase())}</b>` : ""}${s === "video" && img ? `<i class="xp-lit">▶${dure ? " " + minutes(dure) : ""}</i>` : s === "son" && dure ? `<i class="xp-lit">${minutes(dure)}</i>` : ""}</span>`;
    }
    function tuile(o) {
      const n = nomDe_(o), m = o.m, tete = `data-cl="${esc(o.cl)}" role="option" aria-selected="false"${o.d || !(o.n && o.n.dossier) ? ' draggable="true"' : ""} title="${esc(n)}"`;
      if (o.r) return `<div class="xp-t xp-b" ${tete} style="--r:${Math.min(2.6, Math.max(0.5, o.r.w && o.r.h ? o.r.w / o.r.h : o.r.ratio || (o.r.sorte === "son" ? 1 : 1.5))).toFixed(2)}">${vue(o)}<span class="xp-leg"><b>${esc(n)}</b><small>${esc(K.BANQUES[o.r.banque].nom)}${o.r.citer ? " · auteur à citer" : ""}</small></span></div>`;
      const nb = o.d ? M.medias().filter(x => !x.f.corbeille && M.dedans(o.d.id).has(x.dossier)).length : 0;
      if (gouts.vue === "liste") return `<div class="xp-t xp-rang" ${tete}>${vue(o, true)}<span class="xp-n">${esc(n)}</span><span>${o.d || (o.n && o.n.dossier) ? "Dossier" : UNE[sorteDe_(o)] + " " + esc((m || o.n).ext)}</span><span>${o.d ? compte(nb, "fichier") : m ? M.taille(m.poids) : o.n.taille ? M.taille(o.n.taille) : ""}</span><span>${m && m.date ? new Date(m.date).toLocaleDateString("fr") : o.n && o.n.modifie ? new Date(o.n.modifie).toLocaleDateString("fr") : ""}</span></div>`;
      return `<div class="xp-t" ${tete}>${vue(o)}<span class="xp-n">${esc(n)}</span>${o.d ? `<small>${compte(nb, "fichier")}</small>` : ""}${m && m.f.favori ? `<i class="xp-fav">${ic("coeur")}</i>` : ""}${m && m.f.credit && m.f.credit.citer ? `<i class="xp-cit" title="Auteur à citer">©</i>` : ""}</div>`;
    }
    function rien() {                 // quand il n'y a rien à montrer : pourquoi, et quoi faire
      if (estBanque()) return accueilBanque();
      if (estOrdi()) return accueilOrdi();
      if (cherche) return `<div class="xp-rien">${ic("loupe")}<p>Rien ne correspond à « ${esc(cherche)} »${lieu === "tous" ? "" : " ici"}.</p>${lieu === "tous" ? "" : `<button data-lieu="tous" data-garde>Chercher dans tous les fichiers</button>`}${!choix || /^(image|video|son)$/.test(choix.sorte) ? `<button data-f="versBanques">Chercher dans les banques libres</button>` : ""}</div>`;
      if (filtres.usage || filtres.citer) return `<div class="xp-rien"><p>Aucun fichier ne passe ce filtre.</p><button data-f="sansFiltre">Retirer le filtre</button></div>`;
      const t = { favoris: "Un clic sur le cœur d'un fichier le met ici.", corbeille: "La corbeille est vide.", vrac: "Tout est rangé." }[lieu] || (choix ? "Rien de cette sorte ici pour l'instant." : "Ce dossier est vide. Glisser des fichiers dessus, ou en importer.");
      return `<div class="xp-rien"><p>${t}</p>${/favoris|corbeille|vrac/.test(lieu) ? "" : `<button data-f="importe">${ic("importe")} Importer</button>${!choix || /^(image|video|son)$/.test(choix.sorte) ? `<button data-lieu="banques">${ic("globe")} Images libres de droits</button>` : ""}`}</div>`;
    }
    const releve = () => { affiches = objets(); affiches.forEach(o => connus.set(o.cl, o)); return affiches.length ? affiches.map(tuile).join("") + (estBanque() ? finBanque() : "") : rien(); };
    function peintListe(garde) {
      if (fini) return;
      const haut = L.scrollTop, h = releve();
      if (!garde && !panier()) choisis = choisis.filter(c => affiches.some(o => o.cl === c));
      L.className = "xp-liste" + (estBanque() ? " xp-mur" : gouts.vue === "liste" ? " xp-rangs" : " xp-tuiles"); L.style.setProperty("--cote", gouts.cote + "px");
      if (ecris(L, h)) observe();
      L.scrollTop = garde === "haut" ? 0 : haut;
      peintTuiles(); peintOutils(); peintPied();
    }
    const pose_ = i => { const o = [...connus.values()].find(y => y.n && y.n.id === i.dataset.vig); i.dataset.lue = "1"; if (o) vignette(o.n).then(u => { if (u) i.src = u; else if (i.parentNode) i.parentNode.innerHTML = ic("image"); }); };
    const guet = W_() ? new (W_())(l => l.forEach(x => { if (!x.isIntersecting) return; guet.unobserve(x.target); pose_(x.target); }), { root: L, rootMargin: "200px" }) : null;
    function W_() { return (D.defaultView || window).IntersectionObserver || window.IntersectionObserver; }
    function observe() { qa("img[data-vig]:not([data-lue])").forEach(i => { if (!L.contains(i)) pose_(i); else if (guet) guet.observe(i); }); }      // dans la liste, à mesure qu'on défile ; dans la fiche et dans le panier, tout de suite
    function peintTuiles() { qa(".xp-t").forEach(e => { const on = choisis.includes(e.dataset.cl); if (e.classList.contains("on") === on) return; e.classList.toggle("on", on); e.setAttribute("aria-selected", on); const c = e.querySelector(".xp-ok"); if (on && !c) e.insertAdjacentHTML("beforeend", `<i class="xp-ok">${ic("coche")}</i>`); else if (!on && c) c.remove(); }); }

    /* la barre au-dessus de la liste, et le fil d'Ariane */
    function peintOutils() {
      const f = q(".xp-fil"), id = dossierIci(), nomLieu = SORTES[lieu] || { tous: choix ? "Tout ce qui convient" : "Tous les fichiers", favoris: "Favoris", vrac: "Non classés", corbeille: "Corbeille", banques: "Toutes les banques", ordi: "Cet ordinateur" }[lieu] || (/^banque:/.test(lieu) ? K.BANQUES[lieu.slice(7)].nom : "");
      ecris(f, /^dossier:/.test(lieu) ? `<button data-lieu="dossier:" data-vers="">Dossiers</button>` + M.cheminDossier(id).map(d => `<i>›</i><button data-lieu="dossier:${esc(d.id)}" data-vers="${esc(d.id)}">${esc(d.nom)}</button>`).join("")
        : estOrdi() ? `<button data-f="ordiHaut">Cet ordinateur</button>` + ORDI.pile.map((n, i) => `<i>›</i><button data-niveau="${i}">${esc(n.nom)}</button>`).join("") : `<b>${esc(nomLieu)}</b>`);
      saisie.placeholder = estBanque() ? "Chercher une image libre : cirque, fumée, masque…" : estOrdi() ? "Chercher dans ce dossier…" : /^dossier:./.test(lieu) ? "Chercher dans ce dossier…" : "Chercher un nom, un mot-clé, un spectacle…";
      q('[data-f="affichage"]').hidden = estBanque();
      const h = [];
      if (estBanque() && B.q && !(/^banque:/.test(lieu) && !K.pret(lieu.slice(7)))) {
        const g = genresPermis(), l = lieu === "banques" ? Object.keys(K.BANQUES) : [lieu.slice(7)];
        h.push(`<div class="xp-segs">${g.filter(k => l.some(b => K.BANQUES[b].genres.includes(k))).map(k => `<button data-genre="${k}" class="${B.genre === k ? "on" : ""}">${GENRES[k]}</button>`).join("")}</div>`);
        if (/images|photo|dessin/.test(B.genre)) h.push(`<select data-sens aria-label="Format">${[["", "Tous les formats"], ["paysage", "En largeur"], ["portrait", "En hauteur"], ["carre", "Carré"]].map(x => `<option value="${x[0]}"${gouts.sens === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`);
        h.push(`<label class="xp-case"><input type="checkbox" data-libre${gouts.libre ? " checked" : ""}> Sans auteur à citer</label>`);
        h.push(`<div class="xp-puces">${l.filter(b => K.BANQUES[b].genres.includes(B.genre)).map(puce).join("")}</div>`);
        h.push(`<p class="xp-petit">${B.en && nu(B.en) !== nu(B.q) ? `Cherché aussi en anglais : <b>${esc(B.en)}</b>` : "Ces fonds sont surtout légendés en anglais."} <button data-f="anglais">${B.en ? "changer" : "donner le mot anglais"}</button>${B.ecartees ? ` · ${compte(B.ecartees, "image faite par une IA écartée", "images faites par une IA écartées")}` : ""}</p>`);
      } else if (estOrdi() && ORDI.racines.length) h.push(`<button data-f="ordiDossier">${ic("dossier")} Ouvrir un autre dossier…</button><button data-f="ordiFichiers">${ic("doc")} Choisir des fichiers…</button><p class="xp-petit">Rien n'est envoyé tant qu'on n'ajoute pas un fichier au site.</p>`);
      else if (lieu === "vrac" && !choix && !cherche && rangeables().length > 5) h.push(`<button data-f="range">${ic("dossier")} Ranger par spectacle</button><p class="xp-petit">Un dossier par page du site, d'après l'endroit où chaque fichier sert. S'annule d'un clic.</p>`);
      else if (lieu === "corbeille" && affiches.length) h.push(`<button data-f="vide">${ic("corbeille")} Vider la corbeille…</button><p class="xp-petit">Un fichier à la corbeille reste en ligne là où une page s'en sert.</p>`);
      else if (/^dossier:/.test(lieu) && !cherche) h.push(`<button data-f="dossier">${ic("plus")} Nouveau dossier</button>`);
      if (filtres.usage || filtres.citer) h.push(`<button data-f="sansFiltre" class="xp-filtre">${filtres.usage === "oui" ? "Utilisés" : filtres.usage ? "Pas utilisés" : ""}${filtres.citer ? (filtres.usage ? ", " : "") + "Auteur à citer" : ""} ✕</button>`);
      if (choix && choix.plusieurs && !estBanque()) h.push(`<p class="xp-petit">Un clic coche une image ; on peut passer d'un dossier à l'autre, la sélection reste.</p>`);
      ecris(O, h.join("")); O.hidden = !h.length;
    }
    function puce(b) {
      const e = B.etats[b] || {}, n = K.BANQUES[b].nom, nb = B.items.filter(r => r.banque === b).length;
      const t = !K.pret(b) ? "à activer" : e.etat === "cherche" && e.quand > Date.now() ? "attend son tour" : e.etat === "cherche" && !nb ? "cherche…" : e.etat === "erreur" ? (e.jusque ? "revient " + heure(e.jusque) : e.erreur) : e.etat === "coupee" ? "coupée" : e.total ? e.total.toLocaleString("fr") : nb ? nb + (e.suite ? "+" : "") : e.etat ? "rien" : "";
      return `<button data-banque="${b}" class="xp-puce${e.etat === "erreur" ? " rate" : B.seule === b ? " on" : ""}" title="${esc(e.etat === "erreur" ? `${n} : ${e.erreur}` : `Ne montrer que ${n}`)}">${esc(n)}${t ? ` <small>${esc(t)}</small>` : ""}</button>`;
    }

    /* ---------- la fiche, à droite ---------- */
    const unSeul = () => choisis.length === 1 ? connus.get(choisis[0]) : null;
    const objetsChoisis = () => choisis.map(c => connus.get(c)).filter(Boolean);
    function apercu(o) {
      const s = sorteDe_(o), x = o.m || o.r;
      if (s === "dossier") return `<div class="xp-grand xp-nue">${ic("dossier")}</div>`;
      if (s === "image") return `<button class="xp-grand" data-f="voir" title="Voir en grand (barre d'espace)">${x ? `<img src="${src(x.moyen)}" alt="" data-dim${src(o.m ? o.m.url : o.r.fichiers[0]) ? ` data-grande="${src(o.m ? o.m.url : o.r.fichiers[0])}"` : ""}>` : `<img data-noeud alt="" data-dim>`}</button>`;
      const agrandir = `<button class="xp-agrandir" data-f="voir" title="Voir en grand (double-clic, ou barre d'espace)" aria-label="Voir en grand">${ic("grand")}</button>`;
      // « #t » : sans image d'attente, Safari laisserait l'aperçu vide jusqu'à la lecture
      if (s === "video") return x && src(o.r ? o.r.film : o.m.url) ? `<div class="xp-grand"><video controls controlslist="nofullscreen" preload="metadata" playsinline src="${src(o.r ? o.r.film : o.m.url)}${src(x.mini) ? "" : "#t=0.1"}"${src(x.mini) ? ` poster="${src(o.r ? o.r.moyen : x.mini)}"` : ""}${o.r ? sinon(o.r.survol, o.r.film) : ""}></video>${agrandir}</div>` : `<div class="xp-grand"><video controls controlslist="nofullscreen" preload="metadata" playsinline data-noeud></video>${agrandir}</div>`;
      if (s === "son") return `<div class="xp-grand xp-nue">${ic("son")}<audio controls preload="none"${x ? ` src="${src(o.r ? o.r.film : o.m.url)}"` : " data-noeud"}></audio></div>`;
      return `<button class="xp-grand xp-nue" data-f="voir" title="Voir (barre d'espace)">${ic("doc")}<b>${esc((o.m || o.n).ext.toUpperCase())}</b></button>`;
    }
    function gestesPage(ms) {         // ajouter à la page, remplacer ce qui y est choisi
      if (choix) return "";
      const r = ms.length === 1 && ms[0].m ? recoit(ms[0].m) : null, ims = ms.every(o => sorteDe_(o) === "image");
      return ms.length > 1 ? (ims ? `<button class="fort" data-f="galerie">Ajouter en galerie</button>` : "") + `<button${ims ? "" : ' class="fort"'} data-f="poser">${ims ? "Une par une" : "Ajouter à la page"}</button>` : `<button class="fort" data-f="poser">Ajouter à la page</button>${r ? `<button data-f="remplacer">${esc(r.mot)}</button>` : ""}`;
    }
    /* Retoucher dans le Studio photo (dans PhotoCraft, pour ses documents, ceux de Photoshop et les photos brutes), monter dans le Studio vidéo (ateliers.js) : les fichiers du site et ceux de l'ordinateur, jamais un résultat de banque avant qu'il soit sur le site. */
    const RETOUCHABLE = /^(pcraft|psd|psb|xcf|kra|ora|dng|cr[23]|nef|nrw|arw|raf|orf|rw2|pef|tga|exr|hdr)$/i;      // les documents de PhotoCraft, de Photoshop, de GIMP ou de Krita et les photos brutes d'un appareil, que l'explorateur range parmi les documents
    const sourceDe = o => o.m ? atelierOuvre.deMedia(o.m) : { nom: o.n.nom.replace(/\.[^.]+$/, ""), sorte: o.n.sorte, ext: o.n.ext, url: /^blob:/.test(o.n.url || "") ? "" : o.n.url, lis: () => o.n.lire() };
    const atelierDe = os => {
      if (choix || lieu === "corbeille" || !os.length || !os.every(o => o.m || (o.n && !o.n.dossier))) return "";
      const s = os.map(o => sorteDe_(o) === "doc" && RETOUCHABLE.test((o.m || o.n).ext) ? "brute" : sorteDe_(o));
      return s.every(x => x === "image") ? "photo" : s.every(x => x === "image" || x === "brute") ? "retouche" : s.includes("video") && !s.includes("doc") ? "video" : "";
    };
    const montageDe = os => os.length === 1 ? atelierMontage(os[0].m ? os[0].m.k : "ordi:" + sourceDe(os[0]).nom) : "";      // le montage gardé qui part de cette vidéo, ou dont elle sort
    const icAtelier = a => ic(a === "video" ? "ciseaux" : a), motAtelier = (a, nb) => a === "photo" || a === "retouche" ? "Retoucher" : nb > 1 ? "Monter ensemble" : "Monter";
    const boutonAtelier = os => { const a = atelierDe(os), k = a === "video" && montageDe(os); return a ? `<button data-f="${a}" title="${{ photo: "Recadrer, lumière, couleurs, filtres, effets ; l'original reste", retouche: "L'ouvrir dans PhotoCraft ; l'original reste", video: "Couper, recadrer, assembler, ajouter des textes et du son ; l'original reste" }[a]}">${icAtelier(a)} ${motAtelier(a, os.length)}</button>${k ? `<button data-f="reprise" title="Rouvrir le montage gardé avec cette vidéo, là où il en était">Reprendre le montage</button>` : ""}` : ""; };
    const lignes = t => Math.min(4, Math.ceil(t.length / 30));      // un nom long se lit en entier
    const ligneInfo = (k, v) => v ? `<div><dt>${k}</dt><dd>${v}</dd></div>` : "";
    function blocCredit(c) {
      return `<h5>Crédit</h5><p>${K.phraseHtml(c)}</p><p class="xp-petit">${c.citer ? "Licence libre, à condition de citer l'auteur." + (/-SA/i.test(c.licence || "") ? " Si l'image est transformée, elle garde la même licence." : "") : "Libre d'emploi, personne à citer."}</p><div class="xp-gestes"><button data-f="copieCredit">Copier</button>${choix ? "" : `<button data-f="poseCredit">Poser sur la page</button>`}</div>`;
    }
    function htmlFiche() {
      const os = objetsChoisis(), o = unSeul();
      if (!os.length) return `<div class="xp-vide">${estBanque() ? `<h4>Libres de droits</h4><p>Ces images peuvent servir sur le site, dans une affiche, et être retouchées. Certaines demandent de citer leur auteur : l'explorateur garde le crédit avec l'image et sait le poser sur la page.</p><p>Une personne reconnaissable garde son droit à l'image : éviter de lui faire dire quelque chose.</p>` : estOrdi() ? `<h4>Cet ordinateur</h4><p>Choisir un fichier pour le voir ici. Il n'est mis sur le site qu'avec « Ajouter ».</p>` : `<h4>Choisir un fichier</h4><p>Un clic le montre ici, un double-clic ou la barre d'espace l'ouvre en grand.</p><p>Il se glisse sur la page, ou dans un dossier à gauche. Des fichiers du Finder se déposent n'importe où dans cette fenêtre.</p><p>Tout ce qui est sur le site est public : ni contrats, ni fiches de salaire.</p>`}</div>`;
      if (os.length > 1) {
        const ms = os.filter(x => x.m), po = ms.reduce((s, x) => s + x.m.poids, 0);
        return `<div class="xp-pile">${os.slice(0, 9).map(x => vue(x)).join("")}</div><h4>${compte(os.length, "élément")} ${os.length > 1 ? "choisis" : "choisi"}</h4>${po ? `<p class="xp-petit">${M.taille(po)}</p>` : ""}<div class="xp-gestes">${os.some(x => x.d) ? "" : gestesPage(os)}${boutonAtelier(os)}${os.every(x => x.r || x.n) && !choix ? `<button data-f="garder">Ajouter au site</button>` : ""}</div>
          ${ms.length === os.length && !choix ? `<div class="xp-gestes"><button data-f="ranger">${ic("dossier")} Ranger dans…</button><button data-f="motscles">Mots-clés…</button><button data-f="favori">${ic("coeur")} Favoris</button>${lieu === "corbeille" ? `<button data-f="remettre">Remettre</button><button data-f="effacer">Effacer…</button>` : `<button data-f="jeter">${ic("corbeille")} Corbeille</button>`}</div>` : ""}`;
      }
      if (!o) return "";
      if (o.d) { const nb = M.medias().filter(x => !x.f.corbeille && M.dedans(o.d.id).has(x.dossier)).length; return `${apercu(o)}<textarea class="xp-titre" data-dosnom rows="${lignes(o.d.nom)}" aria-label="Nom du dossier">${esc(o.d.nom)}</textarea><p class="xp-petit">${compte(nb, "fichier")}, ${compte(M.sousDossiers(o.d.id).length, "sous-dossier")}</p><div class="xp-gestes"><button class="fort" data-lieu="dossier:${esc(o.d.id)}">Ouvrir</button><button data-f="rangerDossier">Déplacer…</button><button data-f="retirerDossier">Supprimer</button></div>`; }
      if (o.n) {
        return o.n.dossier ? `${apercu(o)}<h4>${esc(o.n.nom)}</h4><div class="xp-gestes"><button class="fort" data-f="ordiEntre">Ouvrir</button></div>`
          : `${apercu(o)}<h4>${esc(o.n.nom)}</h4><div class="xp-gestes">${gestesPage(os)}${choix ? "" : `<button data-f="garder">Ajouter au site</button>`}${boutonAtelier(os)}</div><dl>${ligneInfo("Sorte", UNE[o.n.sorte] + " " + esc(o.n.ext.toUpperCase()))}${ligneInfo("Dimensions", `<span data-dimensions></span>`)}${ligneInfo("Poids", o.n.taille ? M.taille(o.n.taille) : "")}${ligneInfo("Modifié", o.n.modifie ? new Date(o.n.modifie).toLocaleDateString("fr", { dateStyle: "long" }) : "")}</dl>`;
      }
      if (o.r) {
        const r = o.r; return `${apercu(o)}<h4>${esc(r.titre)}</h4><p class="xp-petit">${r.auteur ? (r.lienAuteur ? `<a href="${src(r.lienAuteur)}" target="_blank" rel="noopener noreferrer">${esc(r.auteur)}</a>` : esc(r.auteur)) + " · " : ""}<a href="${src(r.page)}" target="_blank" rel="noopener noreferrer">${esc(K.BANQUES[r.banque].nom)}${r.source ? " (" + esc(r.source) + ")" : ""}</a></p>
          <div class="xp-gestes">${gestesPage(os)}${choix ? "" : `<button data-f="garder">Ajouter au site</button>`}<button data-f="chez">${ic("lien")} Voir chez ${esc(K.BANQUES[r.banque].nom)}</button></div>
          <dl>${ligneInfo("Licence", r.lienLicence ? `<a href="${src(r.lienLicence)}" target="_blank" rel="noopener noreferrer">${esc(r.licence)}</a>` : esc(r.licence))}${ligneInfo("Dimensions", r.w ? `${r.w} × ${r.h}` : "")}${ligneInfo("Durée", minutes(r.duree))}${ligneInfo("Poids", r.poids ? M.taille(r.poids) : "")}</dl>
          <p class="xp-petit">${r.citer ? "Réutilisable, en citant l'auteur : le crédit sera gardé avec le fichier." + (/-SA/i.test(r.licence) ? " Transformée, l'image garde la même licence." : "") : r.conseil ? "Libre d'emploi. " + esc(r.conseil) : "Libre d'emploi, personne à citer."}${/\.webm($|\?)/.test(r.fichiers[0]) ? " Vidéo au format WebM : les iPhone d'avant 2024 ne la lisent pas." : ""}</p>`;
      }
      const m = o.m, l = M.emplois(m), ici = l.filter(x => x.v === version), ailleurs_ = new Set(l.filter(x => x.v !== version).map(x => x.v)).size;
      return `${apercu(o)}<textarea class="xp-titre" data-m="nom" rows="${lignes(m.titre)}" aria-label="Nom du fichier">${esc(m.titre)}</textarea>
        <div class="xp-gestes">${gestesPage(os)}${boutonAtelier(os)}<button data-f="favori" class="${m.f.favori ? "on" : ""}" title="Favori" aria-pressed="${!!m.f.favori}">${ic("coeur")}</button><button data-f="menu" title="Autres gestes" aria-label="Autres gestes">${ic("points")}</button></div>
        ${m.sorte === "image" ? `<label>Description<textarea data-m="alt" rows="2" placeholder="Ce que montre l'image, pour Google et les personnes aveugles">${esc(m.f.alt || "")}</textarea></label>` : ""}
        <label>Mots-clés<input data-m="mots" value="${esc((m.f.mots || []).join(", "))}" placeholder="scène, 2026, portrait…"></label>
        <label>Dossier<button data-f="ranger" class="xp-ou">${ic("dossier")}<span>${esc(M.cheminDossier(m.dossier).map(d => d.nom).join(" › ") || "Non classé")}</span></button></label>
        ${m.f.credit ? blocCredit(m.f.credit) : ""}
        <h5>Utilisé dans</h5>${l.length ? `<p class="xp-pages">${ici.map(x => x.p === "*" ? `<span>${esc(x.titre)}</span>` : `<button data-page="${esc(x.p)}" title="Ouvrir cette page">${esc(x.titre)}</button>`).join("")}${ailleurs_ ? `<span class="xp-petit">${ici.length ? "et " : ""}${compte(ailleurs_, "autre version", "autres versions")} du site</span>` : ""}</p>` : `<p class="xp-petit">Aucune page pour l'instant.</p>`}
        <dl>${ligneInfo("Sorte", UNE[m.sorte] + " " + esc(m.ext.toUpperCase()))}${ligneInfo("Dimensions", m.sorte === "image" || m.f.dim ? `<span data-dimensions>${m.f.dim ? m.f.dim.join(" × ") : ""}</span>` : "")}${ligneInfo("Durée", minutes(m.f.duree))}${ligneInfo("Poids", m.poids ? M.taille(m.poids) : "")}${ligneInfo("Ajouté", m.date ? new Date(m.date).toLocaleDateString("fr", { dateStyle: "long" }) : "")}${ligneInfo("Fichier", `<code>${esc(m.nomf)}</code>`)}</dl>`;
    }
    const laFiche = () => (choisis.length ? `<button class="xp-x" data-f="refermeFiche" title="Refermer (Échap)" aria-label="Refermer la fiche">${ic("ferme")}</button>` : "") + htmlFiche();
    function peintFiche() {
      if (fini) return;
      const o = unSeul(), m = o && o.m; R.classList.toggle("avec-fiche", !!choisis.length);
      if (!ecris(F, laFiche())) return;
      F.scrollTop = 0; observe(); const g = F.querySelector(".xp-grand"); if (g && g.querySelector("img,video")) xpLoupe(g);
      const e = F.querySelector("[data-noeud]"); if (e && o) (o.n.sorte === "image" ? vignette(o.n).then(v => v || adresseNoeud(o.n)) : adresseNoeud(o.n)).then(u => { if (e.tagName === "VIDEO") e.addEventListener("loadedmetadata", () => { if (!e.currentTime) e.currentTime = 0.1; }, { once: true }); e.src = u; }, () => {});
      const d = F.querySelector("[data-dimensions]"); if (d && !d.textContent && (m || (o && o.n && o.n.sorte === "image"))) { const i = new Image(); i.onload = () => { d.textContent = `${i.naturalWidth} × ${i.naturalHeight}`; }; if (m) i.src = m.url; else adresseNoeud(o.n).then(u => { i.src = u; }, () => {}); }
    }
    function saisie_(f) { deFiche = true; try { f(); } finally { deFiche = false; } vus.set(F, laFiche()); }      // un champ de la fiche vient de changer : elle le montre déjà, pas question de la repeindre sous les doigts

    /* ---------- le bas : ce qu'on voit, l'état du rangement, ou le choix à valider ---------- */
    function peintPied() {
      if (fini) return;
      if (choix) {
        const os = objetsChoisis().filter(valable), mots = { image: ["Choisir une image", "Choisir des images", "image"], video: ["Choisir une vidéo", "", "vidéo"], son: ["Choisir un son", "", "son"], pdf: ["Choisir un PDF", "", "PDF"], fichier: ["Choisir un fichier", "", "fichier"] }[choix.sorte];
        ecris(P_, `<b>${choix.plusieurs ? mots[1] : mots[0]}</b><div class="xp-panier">${choix.plusieurs ? os.slice(-14).map(o => `<button data-sort="${esc(o.cl)}" title="Retirer « ${esc(nomDe_(o))} »">${vue(o)}</button>`).join("") : ""}</div><button data-f="renonce">Annuler</button><button class="fort" data-f="choisit"${os.length ? "" : " disabled"}>${choix.plusieurs && os.length ? `Ajouter ${compte(os.length, mots[2])}` : "Choisir"}</button>`);
        P_.className = "xp-pied choisir"; observe(); return;
      }
      const ms = affiches.filter(o => o.m), po = ms.reduce((s, o) => s + o.m.poids, 0), e = M.etat(); P_.className = "xp-pied";
      const rang_ = e.part ? "Rangement : enregistrement…" : e.erreur && e.attend ? `Rangement pas encore enregistré (${e.erreur}), gardé sur cet ordinateur` : e.attend ? (e.clef ? "Rangement : enregistrement…" : "Rangement gardé sur cet ordinateur") : e.clef ? "Rangement enregistré" : "";
      ecris(P_, `<span>${estBanque() ? (B.items.length ? compte(affiches.length, "trouvaille") : "") : estOrdi() && !ORDI.racines.length ? "" : compte(affiches.length, "élément") + (po ? " · " + M.taille(po) : "")}</span><span class="xp-etat">${esc(rang_)}${!e.clef ? ` <button data-f="relie">Relier l'appli au site…</button>` : ""}</span><input type="range" min="${COTES[0]}" max="${COTES[1]}" value="${gouts.cote}" data-cote title="Taille des images (ou deux doigts écartés sur le trackpad)" aria-label="Taille des images"${gouts.vue === "liste" && !estBanque() ? " hidden" : ""}><button data-f="credits" title="Les auteurs à citer pour les images du site">Crédits</button>`);
    }
    const panier = () => choix && choix.plusieurs;
    const valable = o => o.r ? true : o.n ? !o.n.dossier : !!o.m;

    /* ---------- aller d'un lieu à l'autre ---------- */
    function va(l, garde) {
      if (/^dossier:./.test(l) && !M.dossiers()[l.slice(8)]) l = "dossier:";
      if (l === lieu && !garde) { if (cherche || filtres.usage || filtres.citer) { cherche = saisie.value = ""; filtres = { usage: "", citer: false }; peintListe("haut"); } if (estOrdi()) { ORDI.pile = []; listeOrdi(); } return; }
      const avantB = estBanque(); lieu = l; if (!choix) { gouts.lieu = l; noteGouts(); }
      if (!panier()) choisis = []; ancre = null; B.seule = "";
      if (!garde) { if (estBanque()) saisie.value = B.q; else { cherche = saisie.value = ""; } }
      if (estOrdi()) { listeOrdi(); if (window.ATELIER_ORDI && window.ATELIER_ORDI.racines && !ORDI.lues) { ORDI.lues = 1; window.ATELIER_ORDI.racines().then(r => { ajouteRacines((r || []).map(deMac)); listeOrdi(); }, () => {}); } }
      peintLieux(); peintListe("haut"); peintFiche(); R.classList.remove("volet-dessus");
      if (estBanque() && B.q && (avantB ? true : B.lieu !== lieu)) lance(B.q);
    }
    function choisitObjets(l, a) { choisis = l; if (a !== undefined) ancre = a; peintTuiles(); peintFiche(); if (choix) peintPied(); }
    function clicTuile(cl, ev) {
      const o = connus.get(cl); if (!o) return;
      const touche_ = ev.metaKey || ev.ctrlKey;
      if (ev.shiftKey && ancre && !(choix && !choix.plusieurs)) { const i = affiches.findIndex(x => x.cl === ancre), j = affiches.findIndex(x => x.cl === cl); if (i >= 0 && j >= 0) { const t = affiches.slice(Math.min(i, j), Math.max(i, j) + 1).map(x => x.cl); choisitObjets(touche_ || panier() ? [...new Set(choisis.concat(t))] : t); return; } }
      if ((touche_ && !(choix && !choix.plusieurs)) || (panier() && valable(o))) choisitObjets(choisis.includes(cl) ? choisis.filter(x => x !== cl) : choisis.concat(cl), cl);
      else choisitObjets(panier() ? choisis : [cl], cl);
    }
    function ouvreObjet(o) {          // double-clic, Entrée
      if (o.d) va("dossier:" + o.d.id); else if (o.n && o.n.dossier) entre(o.n); else if (choix && !choix.plusieurs) { choisitObjets([o.cl], o.cl); valideChoix(); } else ouvreVis(o.cl);
    }

    /* ---------- la visionneuse ---------- */
    function ouvreVis(cl) {
      fermeVis(); const l = affiches.filter(o => sorteDe_(o) !== "dossier"), v = D.createElement("div"); if (!l.some(o => o.cl === cl)) return;
      v.className = "xp-vis"; v.innerHTML = `<header><b></b><small></small><span></span><button data-v="atelier"></button><button data-v="page">Ajouter à la page</button><button data-v="dehors">${ic("lien")}</button><button data-v="ferme" title="Fermer (Échap ou barre d'espace)" aria-label="Fermer">${ic("ferme")}</button></header><button data-v="avant" class="xp-fleche" title="Précédent (←)" aria-label="Précédent">${ic("gauche")}</button><div class="xp-scene"></div><button data-v="apres" class="xp-fleche d" title="Suivant (→)" aria-label="Suivant">${ic("droite")}</button>`;
      const f = q(".xp-fiche video,.xp-fiche audio"), ou = f ? { src: f.currentSrc.split("#")[0], t: f.currentTime } : null; if (f) f.pause();      // ce qui jouait dans l'aperçu continue en grand, sans jouer deux fois
      v.addEventListener("click", ev => { if (ev.detail > 1 && vis && Date.now() - vis.ne < 900) { ev.preventDefault(); ev.stopPropagation(); } }, true);      // un double-clic sur l'aperçu : son second clic tombe ici, il n'y fait rien
      R.appendChild(v); vis = { v, l, i: l.findIndex(o => o.cl === cl), ne: Date.now(), loupe: xpLoupe(v.querySelector(".xp-scene"), { clic: true }) }; v.onclick = ev => { const b = ev.target.closest("[data-v]"); if (b) ({ page: () => (choix ? valideUn(vis.l[vis.i]) : FAITS.poser()), atelier: () => { const o = vis.l[vis.i]; fermeVis(); atelierOuvre(atelierDe([o]), [sourceDe(o)]); }, dehors: () => dehors(vis.l[vis.i]), ferme: fermeVis, avant: () => tourneVis(-1), apres: () => tourneVis(1) })[b.dataset.v](); else if (ev.target.classList.contains("xp-scene")) fermeVis(); };
      vis.ou = ou; peintVis();
    }
    const valideUn = o => { if (!choix.plusieurs) { choisitObjets([o.cl], o.cl); fermeVis(); valideChoix(); } else { if (!choisis.includes(o.cl)) choisitObjets(choisis.concat(o.cl), o.cl); peintVis(); } };
    function tourneVis(d) { if (!vis || !vis.l[vis.i + d]) return; vis.i += d; peintVis(); if (!panier()) { choisitObjets([vis.l[vis.i].cl], vis.l[vis.i].cl); montreTuile(vis.l[vis.i].cl); } }
    function fermeVis() { if (!vis) return; vis.v.remove(); vis = null; R.focus({ preventScroll: true }); }
    async function peintVis() {
      const o = vis.l[vis.i], S = vis.v.querySelector(".xp-scene"), s = sorteDe_(o), x = o.m || o.r, moi = vis;
      vis.v.querySelector("b").textContent = nomDe_(o); vis.v.querySelector("small").textContent = `${vis.i + 1} / ${vis.l.length}` + (o.r ? ` · ${o.r.auteur || K.BANQUES[o.r.banque].nom} · ${o.r.licence}` : "");
      const b = vis.v.querySelector('[data-v="page"]'); b.textContent = choix ? (choix.plusieurs ? (choisis.includes(o.cl) ? "Cochée" : "Cocher") : "Choisir") : "Ajouter à la page"; b.className = "fort";
      const t = vis.v.querySelector('[data-v="atelier"]'), a = atelierDe([o]); t.hidden = !a; if (a) t.innerHTML = icAtelier(a) + " " + motAtelier(a, 1);
      const d = vis.v.querySelector('[data-v="dehors"]'); d.hidden = !aDehors(o); d.title = motDehors(o); d.setAttribute("aria-label", d.title);
      vis.v.querySelector('[data-v="avant"]').disabled = !vis.i; vis.v.querySelector('[data-v="apres"]').disabled = vis.i === vis.l.length - 1;
      S.className = "xp-scene"; S.innerHTML = `<p class="xp-petit">Un instant…</p>`;
      let u = x ? (o.m ? o.m.url : s === "image" ? o.r.moyen : o.r.film) : ""; if (o.n) try { u = await adresseNoeud(o.n); } catch (e) { S.innerHTML = `<p>Ce fichier ne se lit pas.</p>`; return; }
      if (vis !== moi || moi.l[moi.i] !== o) return;
      if (s === "image") {
        S.innerHTML = `<img alt="" src="${src(u)}">`; const i = S.firstChild;
        i.onerror = () => { S.innerHTML = `<p>Cette image ne s'affiche pas ici.</p>`; };
        if (o.r) { const g = o.r.fichiers[0], n = new Image(); n.onload = () => { if (i.isConnected) i.src = g; }; n.src = g; }      // la vraie taille arrive par-dessus l'aperçu
      } else if (s === "video") S.innerHTML = `<video controls autoplay playsinline src="${src(u)}"${x && src(x.mini) ? ` poster="${src(o.r ? o.r.moyen : x.mini)}"` : ""}${o.r ? sinon(o.r.survol, o.r.film) : ""}></video>`;
      else if (s === "son") S.innerHTML = `<div class="xp-nue">${ic("son")}<audio controls autoplay src="${src(u)}"></audio></div>`;
      else {
        const e = (o.m || o.n).ext;
        if (e === "pdf") {
          S.innerHTML = `<iframe title="${esc(nomDe_(o))}" src="${src(u)}"></iframe>`; const f = S.firstChild;
          f.style.pointerEvents = "none"; setTimeout(() => { f.style.pointerEvents = ""; }, 900);      // le second clic d'un double-clic y tomberait, et le lecteur de pdf garderait le clavier : Échap ne refermerait plus
        }
        else if (/^(txt|md|csv|json|srt|vtt|ics|vcf|gpx|rtf)$/.test(e)) { const t = await fetch(u).then(r => r.text()).catch(() => null); if (vis !== moi || moi.l[moi.i] !== o) return; S.innerHTML = "<pre></pre>"; S.firstChild.textContent = t == null ? "Ce fichier ne se lit pas." : t.slice(0, 200000); }
        else S.innerHTML = `<div class="xp-nue">${ic("doc")}<b>${esc(e.toUpperCase())}</b><p>Ce format ne s'affiche pas ici.</p>${aDehors(o) ? `<button data-v="dehors">${/Finder/.test(motDehors(o)) ? motDehors(o) : o.n ? "L'enregistrer" : "L'ouvrir à part"}</button>` : ""}</div>`;
      }
      const lit = S.querySelector("video,audio"), ou = vis.ou; vis.ou = null; if (lit && ou && ou.t > 0.3) lit.addEventListener("loadedmetadata", () => { if (lit.currentSrc === ou.src && ou.t < lit.duration - 0.3) lit.currentTime = ou.t; }, { once: true });
    }
    const FINDER = window.ATELIER_DISQUE && window.ATELIER_DISQUE.montre, FINDER_ORDI = window.ATELIER_ORDI && window.ATELIER_ORDI.montre;      // dans l'appli Mac, un fichier du site est un vrai fichier : on le montre au lieu de l'ouvrir dans un onglet
    const motDehors = o => FINDER && (o.m || (o.n && o.n.mac)) ? "Montrer dans le Finder" : "Ouvrir à part", aDehors = o => !(FINDER && o.n && o.n.mac && !FINDER_ORDI);
    async function dehors(o) { if (FINDER_ORDI && o.n && o.n.mac) return void FINDER_ORDI(o.n.mac); if (FINDER && o.m) return void FINDER(o.m.src.replace(/^(\.\.\/)+/, "").split("/").map(decodeURIComponent).join("/")); const u = o.r ? o.r.page : o.m ? o.m.url : await adresseNoeud(o.n); if (o.n) telecharge(u, o.n.nom); else window.open(u, "_blank", "noopener"); }
    async function telecharge(u, nom) {      // une adresse blob garde le nom choisi, même pour un fichier d'un autre site
      let v = u; if (!/^blob:/.test(u)) try { v = URL.createObjectURL(await (await fetch(u)).blob()); } catch (e) {}
      const a = document.createElement("a"); a.href = v; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); if (v !== u) setTimeout(() => URL.revokeObjectURL(v), 60000);
    }
    const montreTuile = cl => { const e = qa(".xp-t").find(x => x.dataset.cl === cl); if (e) { const r = e.getBoundingClientRect(), b = L.getBoundingClientRect(); if (r.top < b.top + 6) L.scrollTop += r.top - b.top - 12; else if (r.bottom > b.bottom - 6) L.scrollTop += r.bottom - b.bottom + 12; } };

    /* ---------- importer, depuis l'ordinateur ou une banque ---------- */
    const duFichier = f => { const n = deFile(f), o = { cl: "o:" + n.id, n }; connus.set(o.cl, o); return o; };
    async function permis(ns) {       // avant d'envoyer des fichiers de l'ordinateur : beaucoup d'un coup, ou des documents que n'importe qui pourra ouvrir
      const docs = ns.filter(n => n.sorte === "doc" && M.accepte(n.ext)).length;
      if (ns.length > 60 && !(await demande({ titre: `Envoyer ${ns.length} fichiers sur le site ?`, ok: "Tout envoyer", corps: `<p>${M.taille(ns.reduce((s, n) => s + (n.taille || 0), 0))} en tout. Les photos seront réduites en route, mais cela peut prendre un long moment.</p>` }))) return false;
      if (!docs || gouts.public) return true;
      const r = await demande({ titre: docs > 1 ? "Ces documents seront publics" : "Ce document sera public", ok: "Le mettre sur le site", corps: `<p>Tout ce qui est sur le site peut être ouvert par n'importe qui, même sans lien sur une page : pas de contrat, de fiche de salaire ni de pièce d'identité.</p><label class="xp-case"><input type="checkbox" data-c="su"> C'est noté, ne plus me le dire</label>` });
      if (r && r.su) { gouts.public = 1; noteGouts(); }
      return !!r;
    }
    async function convertit(os, dossier, su) {      // des objets de toute provenance deviennent des médias du site, dans l'ordre ; rend null si rien n'a pu l'être. dossier : le même pour tous, ou une Map (objet → dossier)
      const neufs = os.filter(o => o.r || (o.n && !o.n.dossier)); if (!neufs.length) return os.map(o => o.m).filter(Boolean);
      if (!M.peut()) { relie(); return null; }
      if (!su && !(await permis(neufs.filter(o => o.n).map(o => o.n)))) return null;
      const liste = [], d = dossier === undefined ? (/^dossier:./.test(lieu) ? dossierIci() : "") : dossier, rates = [], place = new Map();
      for (let i = 0; i < neufs.length; i++) {
        const o = neufs[i], nom = nomDe_(o), ou = d instanceof Map ? d.get(o) : d, dis = part => progres({ texte: o.r ? `Copie depuis ${K.BANQUES[o.r.banque].nom}` : "Lecture", nom, fait: i, total: neufs.length, part });
        if (o.r && dejaLa(o.r)) { place.set(o, dejaLa(o.r)); continue; }
        dis(0);
        try { const x = o.r ? await K.rapatrie(o.r, dis) : { fichier: await o.n.lire() }; liste.push({ o, fichier: x.fichier, fiche: Object.assign(ou ? { dossier: ou } : {}, x.fiche) }); } catch (e) { rates.push({ nom, raison: e.message || "illisible", page: e.page }); }
      }
      let r = { par: {}, rates: [], avis: [] };
      if (liste.length) try { r = await M.importe(liste, { suivi: x => progres(Object.assign({ texte: "Envoi vers le site" }, x)) }); } catch (e) { progres(null); if (e.cle) relie(); else mot("L'envoi n'a pas abouti : " + e.message); return null; }
      progres(null); liste.forEach((x, j) => { if (r.par[j]) place.set(x.o, M.media(r.par[j])); });
      const tous = rates.concat(r.rates); if (tous.length || r.avis.length) bilan(tous, r.avis);
      const ms = os.map(o => o.m || place.get(o)).filter(Boolean); return ms.length ? ms : null;
    }
    const dejaLa = r => M.medias().find(m => m.f.credit && m.f.credit.page && m.f.credit.page === r.page && m.sorte === r.sorte && !m.f.corbeille);      // déjà rapportée de cette banque : pas de deuxième copie
    function bilan(rates, avis) { demande({ titre: rates.length ? (rates.length > 1 ? `${rates.length} fichiers n'ont pas pu être ajoutés` : "Un fichier n'a pas pu être ajouté") : "À savoir", seul: true, ok: "D'accord", corps: `<ul>${rates.map(x => `<li><b>${esc(x.nom)}</b> : ${esc(x.raison)}${x.page ? `. <a href="${src(x.page)}" target="_blank" rel="noopener noreferrer">Ouvrir sa page</a>, la télécharger, puis la glisser ici` : ""}</li>`).join("")}${avis.map(a => `<li>${esc(a)}</li>`).join("")}</ul>` }); }
    function progres(p) {
      if (cachee() && p && (!envoi || envoi.nom !== p.nom)) dit(`${p.texte}${p.total > 1 ? ` ${p.fait + 1} / ${p.total}` : ""} : ${p.nom || ""}…`);
      envoi = p; const e = q(".xp-envoi"); e.hidden = !p; if (!p) return; const part = (p.fait + (p.part || 0)) / p.total; e.innerHTML = `<span>${esc(p.texte)}${p.total > 1 ? ` ${p.fait + 1} / ${p.total}` : ""} : ${esc(p.nom || "")}</span><i><b style="width:${Math.round(part * 100)}%"></b></i>`;
    }
    async function depose(os, dossier) { const ms = await convertit(os, dossier); if (!ms) return null; if (!estBanque() && !estOrdi()) choisitObjets(ms.map(clM).filter(c => connus.has(c))); else mot(ms.length > 1 ? `${ms.length} fichiers sont sur le site` : `« ${ms[0].titre} » est sur le site`, "Le voir", () => { va("tous"); choisitObjets(ms.map(clM)); montreTuile(clM(ms[0])); }); return ms; }
    function apresPose(ms, s) { const m = ms.find(x => x.f.credit && x.f.credit.citer); if (m) mot(`Auteur à citer : ${m.f.credit.auteur || "voir la fiche"}`, "Poser le crédit", () => poseCredit(ms.filter(x => x.f.credit && x.f.credit.citer).map(x => x.f.credit), ms.length === 1 ? s : null), 15000); }
    async function lisDepot(dt) {     // ce qui est lâché depuis le Finder : fichiers, ou dossiers entiers
      const es = [...(dt.items || [])].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), fs = [...dt.files];
      return es.some(e => e.isDirectory) ? { dossiers: es.map(deEntree) } : { fichiers: fs };
    }
    async function importeDossiers(ns, dans) {      // un dossier du Finder lâché ici : ses sous-dossiers deviennent des dossiers
      if (!M.peut()) { relie(); return; }
      const ou = new Map(), dossiers = {}, parcours = async (n, id, prof) => {
        if (!n.dossier) { const o = { cl: "o:" + n.id, n }; connus.set(o.cl, o); ou.set(o, id); return; }
        let la = id; if (prof < 6) dossiers[la = M.idDossier()] = Object.assign({ nom: n.nom }, id ? { dans: id } : {});
        for (const e of await n.enfants()) await parcours(e, la, prof + 1);
      };
      try { for (const n of ns) await parcours(n, dans, 0); } catch (e) { mot("Ce dossier ne s'ouvre pas : " + (e.message || "accès refusé")); return; }
      const os = [...ou.keys()]; if (!os.length) { mot("Ce dossier est vide"); return; }
      if (!(await permis(os.map(o => o.n)))) return;
      M.change({ dossiers }); const ms = await convertit(os, ou, true);
      if (ms) mot(`${ms.length > 1 ? ms.length + " fichiers sont" : "1 fichier est"} sur le site, dans « ${ns[0].nom} »`);
    }

    /* ---------- les fichiers de l'ordinateur ---------- */
    async function listeOrdi() {
      const n = ORDI.pile[ORDI.pile.length - 1], moi = ORDI.tour = (ORDI.tour || 0) + 1;
      if (!n) { ORDI.liste = ORDI.racines.slice(); peintListe("haut"); return; }
      ORDI.liste = []; ecris(L, `<div class="xp-rien"><p>Lecture du dossier…</p></div>`);
      try { const l = await n.enfants(); if (ORDI.tour !== moi) return; ORDI.liste = l; } catch (e) { mot("Ce dossier ne s'ouvre pas : " + (e.message || "accès refusé")); ORDI.pile.pop(); return listeOrdi(); }
      if (estOrdi()) { peintListe("haut"); if (!ORDI.liste.length) ecris(L, `<div class="xp-rien"><p>Ce dossier est vide.</p></div>`); }
    }
    async function relisOrdi() {      // de retour du Finder : ce qui a changé dans le dossier ouvert se voit, sans rien perdre de la sélection
      const n = estOrdi() && ORDI.pile[ORDI.pile.length - 1], tour = ORDI.tour; if (!n || !n.mac || fini) return;
      const l = await n.enfants().catch(() => null); if (!l || fini || ORDI.tour !== tour || !estOrdi() || (l.length === ORDI.liste.length && l.every((x, k) => x === ORDI.liste[k]))) return;
      ORDI.liste = l; peintListe("garde"); if (!l.length) ecris(L, `<div class="xp-rien"><p>Ce dossier est vide.</p></div>`);
    }
    const entre = n => { ORDI.pile.push(n); choisis = panier() ? choisis : []; cherche = saisie.value = ""; peintFiche(); listeOrdi(); };
    const mac = /OrigamiAtelier/.test(navigator.userAgent);
    const accueilOrdi = () => cherche ? `<div class="xp-rien"><p>Rien ne correspond à « ${esc(cherche)} » dans ce dossier.</p></div>` : `<div class="xp-rien xp-bienvenue">${ic("ordi")}<h4>Les fichiers de cet ordinateur</h4><p>Parcourir un dossier, voir les photos en grand, écouter, lire les PDF, puis n'ajouter au site que ce qui sert.</p><div class="xp-gestes"><button class="fort" data-f="ordiDossier">${ic("dossier")} Ouvrir un dossier…</button><button data-f="ordiFichiers">${ic("doc")} Choisir des fichiers…</button></div><p class="xp-petit">${mac && !window.ATELIER_ORDI ? "Dans l'appli Mac, le plus simple pour l'instant : glisser un dossier du Finder dans cette fenêtre." : "On peut aussi glisser ici des fichiers ou un dossier du Finder."} Rien n'est envoyé tant qu'on n'ajoute pas un fichier au site.</p></div>`;
    async function ouvreDossierOrdi() {
      if (window.ATELIER_ORDI) { const d = await window.ATELIER_ORDI.choisir().catch(e => { mot("Ce dossier ne s'ouvre pas : " + e.message); }); if (d) { ajouteRacines([deMac(d)]); ORDI.pile = [ORDI.racines.find(n => n.mac === d.id)]; listeOrdi(); } return; }
      if (window.showDirectoryPicker) { try { const n = dePoignee(await window.showDirectoryPicker({ mode: "read" })); ajouteRacines([n]); ORDI.pile = [n]; listeOrdi(); } catch (e) { if (e.name !== "AbortError") mot("Ce dossier ne s'ouvre pas : " + e.message); } return; }
      entree.webkitdirectory = true; entree.accept = ""; entree.onchange = () => { const l = deChemins([...entree.files]); entree.value = ""; entree.webkitdirectory = false; if (!l.length) return; ajouteRacines(l); ORDI.pile = l.length === 1 && l[0].dossier ? [l[0]] : []; if (!estOrdi()) va("ordi"); else listeOrdi(); }; entree.click();
    }
    const ACCEPTE = { image: "image/*", video: "video/*", son: "audio/*", pdf: "application/pdf" };
    function choisitFichiers(fait) { entree.webkitdirectory = false; entree.accept = choix ? ACCEPTE[choix.sorte] || "" : ""; entree.multiple = !choix || !!choix.plusieurs; entree.onchange = () => { const l = [...entree.files]; entree.value = ""; if (l.length) fait(l); }; entree.click(); }

    /* ---------- les banques ---------- */
    const lesBanques = () => (lieu === "banques" ? Object.keys(K.BANQUES) : [lieu.slice(7)]).filter(b => K.pret(b) && K.BANQUES[b].genres.includes(B.genre));
    const enCours = () => { const s = Math.ceil((((B.etats.commons || {}).quand || 0) - Date.now()) / 1000); return `Recherche de « ${B.q} »…` + (s > 0 ? ` Wikimedia Commons limite le nombre de recherches par minute : la sienne part toute seule dans ${s} seconde${s > 1 ? "s" : ""}.` : ""); };
    function accueilBanque() {
      const b = /^banque:/.test(lieu) ? lieu.slice(7) : "";
      if (b && !K.pret(b)) return clePixabay();
      if (B.q && Object.values(B.etats).some(e => e.etat === "cherche")) return `<div class="xp-rien"><p>${esc(enCours())}</p></div>`;
      if (B.q) {
        const e = Object.values(B.etats).filter(x => x.etat === "erreur"), muettes = e.length > 0 && e.length === Object.keys(B.etats).length;
        return `<div class="xp-rien">${ic("loupe")}<p>${muettes ? `${e.length > 1 ? "Ces banques n'ont pas répondu" : "Cette banque n'a pas répondu"} : ${esc(e[0].erreur)}${e[0].jusque ? `. Elle revient ${esc(heure(e[0].jusque))}` : ""}.` : `Rien trouvé pour « ${esc(B.q)} ». Essayer un mot plus simple, ou son équivalent anglais.`}</p>${muettes ? "" : `<button data-f="anglais">Donner le mot anglais</button>`}${b === "openverse" || (B.etats.openverse || {}).jusque ? `<button data-f="openverse">Accès gratuit à Openverse…</button>` : ""}</div>`;
      }
      const n = b ? K.BANQUES[b] : null;
      return `<div class="xp-rien xp-bienvenue">${ic("globe")}<h4>${n ? esc(n.nom) : "Images, vidéos et sons libres de droits"}</h4><p>${n ? esc(n.mot) : "Une seule recherche dans toutes les banques. Ce qu'on choisit est copié sur le site, avec son crédit."}</p><p class="xp-idees">${IDEES.map(x => `<button data-idee="${x}">${x}</button>`).join("")}</p>${!b && !K.pret("pixabay") ? `<p class="xp-petit">Pixabay s'ajoute avec une clé gratuite : <button data-lieu="banque:pixabay">l'activer</button></p>` : ""}${b === "openverse" ? accesOpenverse() : b === "pixabay" ? `<p class="xp-petit">Clé en place. <button data-f="sansPixabay">La retirer</button></p>` : ""}</div>`;
    }
    const accesOpenverse = () => K.acces("openverse") ? `<p class="xp-petit">Accès personnel en place : la limite du jour est large (il faut avoir cliqué le lien reçu par mail). <button data-f="sansOpenverse">Le retirer</button></p>` : `<p class="xp-petit">Sans accès, Openverse ne répond qu'à une quinzaine de recherches par jour. <button data-f="openverse">Demander un accès gratuit…</button></p>`;
    const clePixabay = () => `<div class="xp-rien xp-bienvenue">${ic("globe")}<h4>Activer Pixabay</h4><p>Des millions de photos, de dessins et de vidéos, sans auteur à citer. Il faut une clé gratuite, à prendre une fois :</p><ol><li>Créer un compte sur <a href="https://pixabay.com/accounts/register/" target="_blank" rel="noopener noreferrer">pixabay.com</a>, ou s'y connecter.</li><li>Ouvrir <a href="https://pixabay.com/api/docs/#api_search_images" target="_blank" rel="noopener noreferrer">la page de l'API</a> : la clé y est écrite en vert, à la ligne « key ».</li><li>La coller ici. Elle reste sur cet ordinateur.</li></ol><form data-pixabay><input type="text" autocomplete="off" spellcheck="false" placeholder="12345678-0a1b2c…" aria-label="Clé Pixabay"><button class="fort">Activer</button></form><p class="xp-non" role="alert"></p></div>`;
    function finBanque() {
      const l = Object.keys(B.etats).filter(b => !B.seule || b === B.seule), compte_ = b => b === "openverse" && !K.acces("openverse");
      if (l.some(b => B.etats[b].etat === "cherche")) return `<p class="xp-fin">La suite arrive…</p>`;
      if (l.some(b => B.etats[b].suite && !compte_(b))) return `<p class="xp-fin"></p>`;
      return l.some(b => B.etats[b].suite) ? `<p class="xp-fin"><button data-f="suiteOpenverse">Demander la suite à Openverse</button> <small>(une de ses recherches du jour)</small></p>` : `<p class="xp-fin">C'est tout ce que ${l.length > 1 ? "ces banques ont" : "cette banque a"} trouvé.</p>`;
    }
    async function lance(mots, o) {   // une nouvelle recherche, dans toutes les banques du lieu à la fois
      o = o || {}; mots = mots.trim(); if (!mots) return;
      if (B.stop) B.stop.abort(); const moi = B.stop = new AbortController(), permis = genresPermis();
      if (!permis.includes(B.genre)) B.genre = permis.includes(gouts.genre) ? gouts.genre : permis[0];
      if (mots !== B.q) B.force = null;
      Object.assign(B, { q: mots, lieu, items: [], etats: {}, attente: {}, vus: new Set(), ecartees: 0, seule: "" }); saisie.value = mots;
      if (!lesBanques().length && lieu !== "banques") { const g = K.BANQUES[lieu.slice(7)].genres.find(x => permis.includes(x)); if (g) B.genre = g; }
      lesBanques().forEach(b => { B.etats[b] = { etat: "cherche", page: 0 }; }); if (!panier()) choisis = [];
      peintListe("haut"); peintFiche();
      B.en = B.force != null ? B.force : await Promise.race([K.enAnglais(mots), new Promise(ok => setTimeout(() => ok(""), 4000))]);
      if (moi !== B.stop) return;
      const tous = lesBanques().map(b => page_(b, moi)); if (tous.length) aMesure(tous, moi); else peintListe("haut");
    }
    function aMesure(tous, moi) {     // les premières réponses se mélangent ; une banque lente, ou qui fait attendre, arrive à la suite, sans rien déplacer
      const debut = Date.now(); let reste = tous.length; tous.forEach(p => p.then(() => { reste--; if (!reste || Date.now() - debut > 2500) verse(moi); })); setTimeout(() => { if (reste) verse(moi); }, 2600);
    }
    async function page_(b, moi) {
      const e = B.etats[b] = B.etats[b] || { page: 0 }; e.etat = "cherche"; e.erreur = ""; e.quand = 0;
      const attend = q => { if (moi !== B.stop || fini) return; const neuf = !e.quand; e.quand = q; if (neuf) peintOutils(); const p = !B.items.length && L.querySelector(".xp-rien p"); if (p) p.textContent = enCours(); };
      const sans = b === "openverse" ? Object.keys(B.etats).filter(x => x !== "openverse" && B.etats[x].etat !== "erreur").map(x => ({ commons: "wikimedia", nasa: "nasa" }[x])).filter(Boolean) : [];
      try { const r = await K.cherche(b, { q: B.q, en: B.en, genre: B.genre, sens: gouts.sens, libre: !!gouts.libre, page: e.page + 1, sans, signal: moi.signal, attend }); if (moi !== B.stop) return; e.page++; e.suite = r.suite; e.total = r.total; B.ecartees += r.ecartees; e.etat = "ok"; const neufs = r.items.filter(x => { const k = x.page || x.id; if (B.vus.has(k)) return false; B.vus.add(k); return true; }); B.attente[b] = (B.attente[b] || []).concat(neufs); if (!neufs.length && (e.vides = (e.vides || 0) + 1) > 2) e.suite = false; }
      catch (err) { if (moi !== B.stop || err.arret) return; e.etat = "erreur"; e.erreur = err.message; e.jusque = err.jusque; e.suite = false; }
      peintOutils();
    }
    function verse(moi) {             // mélange ce qui vient d'arriver : une image de chaque banque à tour de rôle
      if (moi !== B.stop || fini) return;
      const l = Object.keys(B.etats).map(b => B.attente[b] || []), neufs = []; B.attente = {};
      for (let i = 0; l.some(x => x[i]); i++) l.forEach(x => { if (x[i]) neufs.push(x[i]); });
      B.items.push(...neufs); if (!estBanque()) return;
      if (neufs.length && affiches.length && B.items.length > neufs.length) { const f = L.querySelector(".xp-fin"), tout = releve(), h = neufs.filter(r => !B.seule || r.banque === B.seule).map(r => tuile({ cl: clR(r), r })).join("") + finBanque(); if (f) { f.insertAdjacentHTML("beforebegin", h); f.remove(); } else L.insertAdjacentHTML("beforeend", h); vus.set(L, tout); peintTuiles(); peintOutils(); peintPied(); } else peintListe(B.items.length ? "garde" : undefined);
      setTimeout(pres, 60);
    }
    function pres() {                 // en bas de la liste : la page suivante de chaque banque (Openverse sans accès compte ses recherches : on la demande par un bouton)
      if (fini || !estBanque() || !B.stop || L.scrollHeight - L.scrollTop - L.clientHeight > 700 || Object.values(B.etats).some(e => e.etat === "cherche")) return;
      const l = Object.keys(B.etats).filter(b => (!B.seule || b === B.seule) && B.etats[b].suite && (b !== "openverse" || K.acces("openverse"))); if (l.length) suivantes(l);
    }
    function suivantes(l) { const moi = B.stop, p = l.map(b => page_(b, moi)); const f = L.querySelector(".xp-fin"); if (f) f.textContent = "La suite arrive…"; aMesure(p, moi); }
    async function anglais() { const r = await demande({ titre: "Le mot en anglais", ok: "Chercher", corps: `<p>Pour « ${esc(B.q)} », chercher aussi :</p><input type="text" data-c="en" value="${esc(B.en)}" aria-label="En anglais">` }); if (r) { B.force = r.en; lance(B.q); } }

    /* ---------- ranger ---------- */
    const GENERALES = /^(compagnie origami|accueil|spectacles?|agenda|contact|page introuvable|mentions? l[ée]gales?)$/i;
    function pageDe(m) {              // la page à laquelle un fichier appartient : celle que dit son nom, sinon la première qui n'est pas un sommaire
      const t = [...new Set(m.usages.map(M.titrePage).filter(Boolean))]; if (!t.length) return "";
      return t.filter(x => nu(m.titre).includes(nu(x)) && !GENERALES.test(x)).sort((a, b) => b.length - a.length)[0] || t.find(x => !GENERALES.test(x)) || "";
    }
    const court = t => nu(t).replace(/[^a-z0-9]+/g, " ").trim();      // « Qui sommes-nous » et « Qui sommes nous » : la même page, d'une version du site à l'autre
    const rangeables = () => M.medias().filter(m => !m.dossier && !m.f.corbeille && pageDe(m));
    function rangeTout() {
      const g = { dossiers: {}, fiches: {} }, par = {}; M.sousDossiers("").forEach(d => { par[court(d.nom)] = d.id; }); let i = 0;
      rangeables().forEach(m => { const t = pageDe(m), k = court(t); if (!par[k]) { par[k] = "d" + Date.now().toString(36) + "r" + i++; g.dossiers[par[k]] = { nom: t }; } g.fiches[m.k] = { dossier: par[k] }; });
      const n = Object.keys(g.fiches).length; M.change(g); va("dossier:"); annulable(`${compte(n, "fichier rangé", "fichiers rangés")} dans ${compte(new Set(Object.values(g.fiches).map(f => f.dossier)).size, "dossier")}`);
    }
    async function choisitDossier(titre, sauf) {      // la liste des dossiers, décalée ; rend un numéro, "" (aucun) ou undefined (annulé)
      const l = [], suis = (id, n) => M.sousDossiers(id).forEach(d => { if (sauf && sauf.has(d.id)) return; l.push(`<label class="xp-ch" style="--n:${n}"><input type="radio" name="ou" data-c="ou" value="${esc(d.id)}">${ic("dossier")}${esc(d.nom)}</label>`); suis(d.id, n + 1); }); suis("", 0);
      const r = await demande({ titre, ok: "Ranger ici", autre: "Nouveau dossier…", corps: `<div class="xp-choix"><label class="xp-ch" style="--n:0"><input type="radio" name="ou" data-c="ou" value="" checked>${ic("vrac")}Aucun dossier</label>${l.join("")}</div>` });
      if (r === "autre") { const n = await nommer("Nouveau dossier", "", "Créer"); return n ? M.nouveauDossier(n, dossierIci()) : undefined; }
      return r ? r.ou : undefined;
    }
    const mediasChoisis = () => objetsChoisis().map(o => o.m).filter(Boolean);
    const pourTous = (ms, champs, t) => { const g = { fiches: {} }; ms.forEach(m => { g.fiches[m.k] = typeof champs === "function" ? champs(m) : champs; }); M.change(g); if (t) annulable(t); };
    function jette(ms) { if (!ms.length) return; pourTous(ms, { corbeille: Math.round(Date.now() / 1000) }, ms.length > 1 ? `${ms.length} fichiers à la corbeille` : `« ${ms[0].titre} » est à la corbeille`); choisitObjets([]); }
    async function effaceTout(ms) {
      const non = ms.map(m => [m, M.effacable(m)]).filter(x => x[1]), oui = ms.filter(m => !M.effacable(m));
      if (!oui.length) { demande({ titre: "Rien ne peut être effacé", seul: true, ok: "D'accord", corps: `<p>${non.length > 1 ? "Ces fichiers restent" : "Ce fichier reste"} à la corbeille, sans gêner :</p><ul>${non.slice(0, 8).map(x => `<li><b>${esc(x[0].titre)}</b> : ${esc(x[1])}</li>`).join("")}${non.length > 8 ? `<li>et ${non.length - 8} autres</li>` : ""}</ul>` }); return; }
      const r = await demande({ titre: `Effacer ${oui.length > 1 ? oui.length + " fichiers" : "« " + oui[0].titre + " »"} pour de bon ?`, danger: true, ok: "Effacer", corps: `<p>Cela ne s'annule pas depuis l'appli.${non.length ? ` ${non.length > 1 ? non.length + " autres fichiers restent" : "Un autre fichier reste"} à la corbeille : ${non.length > 1 ? "ils servent encore ou viennent" : "il sert encore ou vient"} du site d'origine.` : ""}</p>` });
      if (!r) return;
      if (!M.peut()) { relie(); return; }
      try { await M.efface(oui); choisitObjets([]); mot(oui.length > 1 ? oui.length + " fichiers effacés" : "Fichier effacé"); } catch (e) { mot("Pas effacé : " + e.message); }
    }
    async function credits() {
      const ms = M.medias().filter(m => m.f.credit && m.f.credit.citer && !m.f.corbeille), servent = ms.filter(m => M.emplois(m).length), signes = symboles.aCiter(), l = (servent.length || signes.length ? servent : ms).map(m => m.f.credit).concat(signes);
      if (!l.length) { demande({ titre: "Crédits", seul: true, ok: "D'accord", corps: "<p>Aucune image ni aucun symbole du site ne demande qu'on cite son auteur. Ceux qu'on rapporte d'une banque avec cette condition apparaîtront ici.</p>" }); return; }
      const r = await demande({ titre: "Les auteurs à citer", ok: "Poser sur la page", autre: "Copier la liste", corps: `<p>${servent.length || signes.length ? `Pour ${[servent.length ? "les images" : "", signes.length ? "les symboles" : ""].filter(Boolean).join(" et ")} qui servent sur une page :` : "Ces images ne servent encore sur aucune page :"}</p><ul>${l.map(c => `<li>${K.phraseHtml(c)}</li>`).join("")}</ul>` });
      if (r === "autre") copie_(l.map(K.phrase).join("\n"), "Les crédits sont copiés"); else if (r) poseCredit(l);
    }
    function copie_(t, dis) { (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(() => { const a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); }).then(() => mot(dis)); }

    /* ---------- le menu du clic droit ---------- */
    let menuX = null;
    const fermeMenuX = () => { if (menuX) { if (menuX.contains(D.activeElement)) R.focus({ preventScroll: true }); menuX.remove(); menuX = null; } };
    function menuA(x, y, l) {
      fermeMenuX(); menuX = D.createElement("div"); menuX.className = "xp-menu"; menuX.innerHTML = l.filter(Boolean).map((e, i) => e === "-" ? "<hr>" : e.t ? `<h4>${esc(e.t)}</h4>` : `<button data-i="${i}">${e.coche != null ? `<i>${e.coche ? "✓" : ""}</i>` : ""}<span>${esc(e.l)}</span>${e.k ? `<kbd>${e.k}</kbd>` : ""}</button>`).join("");
      const vrais = l.filter(Boolean); menuX.onclick = ev => { const b = ev.target.closest("[data-i]"); if (b) { fermeMenuX(); vrais[+b.dataset.i].f(); } }; R.appendChild(menuX);
      const r = R.getBoundingClientRect(), b = menuX.getBoundingClientRect(); menuX.style.left = Math.max(4, Math.min(x - r.left, r.width - b.width - 6)) + "px"; menuX.style.top = Math.max(4, Math.min(y - r.top, r.height - b.height - 6)) + "px";
    }
    function menuObjet(x, y) {
      const os = objetsChoisis(), o = unSeul(), ms = mediasChoisis(); if (!os.length) return;
      if (o && o.d) return menuA(x, y, [{ l: "Ouvrir", f: () => ouvreObjet(o) }, { l: "Renommer…", f: FAITS.renommer }, { l: "Nouveau dossier dedans…", f: () => nommer("Nouveau dossier", "", "Créer").then(n => { if (n) M.nouveauDossier(n, o.d.id); }) }, { l: "Déplacer…", f: FAITS.rangerDossier }, "-", { l: "Supprimer le dossier", f: FAITS.retirerDossier }]);
      if (os.every(z => z.n && z.n.dossier)) return menuA(x, y, [{ l: "Ouvrir", f: () => ouvreObjet(o) }]);
      const at = atelierDe(os), atelier = at ? [{ l: motAtelier(at, os.length) + "…", f: FAITS[at] }] : [];
      const r = o && o.m && !choix ? recoit(o.m) : null, page = choix ? [{ l: "Choisir", f: valideChoix }] : [{ l: "Ajouter à la page", f: FAITS.poser }, os.length > 1 && os.every(z => sorteDe_(z) === "image") && { l: "Ajouter en galerie", f: FAITS.galerie }, r && { l: r.mot, f: FAITS.remplacer }];
      if (ms.length !== os.length) return menuA(x, y, [o && { l: "Voir en grand", k: "Espace", f: FAITS.voir }].concat(page, atelier, choix ? [] : [{ l: "Ajouter au site", f: FAITS.garder }], o && o.n && FINDER_ORDI ? ["-", { l: motDehors(o), f: () => dehors(o) }] : [], o && o.r ? ["-", { l: "Voir chez " + K.BANQUES[o.r.banque].nom, f: FAITS.chez }] : []));
      menuA(x, y, [o && { l: "Voir en grand", k: "Espace", f: FAITS.voir }].concat(page, atelier, ["-", o && { l: "Renommer…", k: "F2", f: FAITS.renommer }, { l: "Ranger dans…", f: FAITS.ranger }, { l: "Mots-clés…", f: FAITS.motscles }, { l: ms.every(m => m.f.favori) ? "Retirer des favoris" : "Mettre en favori", f: FAITS.favori }, "-", o && { l: "Télécharger", f: FAITS.telecharger }, o && !FINDER && { l: "Copier l'adresse", f: FAITS.copieAdresse }, o && { l: motDehors(o), f: () => dehors(o) }], choix ? [] : ["-", lieu === "corbeille" ? { l: "Remettre", f: FAITS.remettre } : { l: "Mettre à la corbeille", k: "⌫", f: FAITS.jeter }, lieu === "corbeille" && { l: "Effacer pour de bon…", f: FAITS.effacer }]));
    }

    /* ---------- choisir un fichier pour un réglage ---------- */
    async function valideChoix() {
      const c = choix, os = objetsChoisis().filter(valable); if (!c || !os.length) return;
      const ms = await convertit(c.plusieurs ? os : os.slice(0, 1), ""); if (!ms || !ms.length || choix !== c) return;
      const bons = ms.filter(m => convient(m, c.sorte)); if (!bons.length) { mot("Ce fichier ne convient pas ici"); return; }
      finChoix(); c.suite(c.plusieurs ? bons : bons[0]);
      const cite = bons.filter(m => m.f.credit && m.f.credit.citer).map(m => m.f.credit.auteur).filter(Boolean); if (cite.length) dit(`Auteur à citer : ${[...new Set(cite)].join(", ")}. Son crédit se retrouve dans « Fichiers », bouton « Crédits »`, 10000);
    }
    function finChoix() { choix = null; choisis = []; R.classList.remove("choisir"); if (options.finChoix) options.finChoix(); if (!fini) { va(gouts.lieu, true); saisie.value = cherche = ""; peintLieux(); peintListe("haut"); peintFiche(); } }
    function renonce() { const c = choix; if (!c) return; finChoix(); if (c.annule) c.annule(); }
    function choisir(c) {
      if (choix) { const vieux = choix; choix = null; if (vieux.annule) vieux.annule(); }
      choix = c; choisis = []; cherche = saisie.value = ""; filtres = { usage: "", citer: false }; R.classList.add("choisir"); fermeVis(); fermeMenuX();
      B.genre = c.sorte === "image" ? (/images|photo|dessin/.test(gouts.genre) ? gouts.genre : "images") : c.sorte; if (B.q && !B.items.some(r => r.sorte === c.sorte)) { B.items = []; B.q = ""; B.etats = {}; }
      const l = c.lieu || (/^(dossier:.|favoris)/.test(gouts.lieu) && M.medias().some(m => convient(m, c.sorte) && (m.dossier === gouts.lieu.slice(8) || (gouts.lieu === "favoris" && m.f.favori))) ? gouts.lieu : "tous");
      lieu = ""; va(l); R.focus({ preventScroll: true });
    }

    /* ---------- les gestes ---------- */
    const FAITS = {
      refermeFiche: () => { if (panier()) R.classList.remove("avec-fiche"); else choisitObjets([], null); L.focus({ preventScroll: true }); },      // pendant un choix de plusieurs fichiers, la sélection reste
      volet: () => { if (R.classList.contains("etroit")) R.classList.toggle("volet-dessus"); else { gouts.volet = gouts.volet ? 0 : 1; noteGouts(); R.classList.toggle("sans-volet", !gouts.volet); } },
      affichage: (b) => { const r = b.getBoundingClientRect(), t = (k, v, l) => ({ l, coche: gouts[k] === v, f: () => { gouts[k] = v; noteGouts(); peintListe("haut"); } }), u = (v, l) => ({ l, coche: filtres.usage === v, f: () => { filtres.usage = v; peintListe("haut"); } }); menuA(r.left, r.bottom + 4, [{ t: "Montrer" }, t("vue", "tuiles", "En tuiles"), t("vue", "liste", "En liste")].concat(estOrdi() ? [] : [{ t: "Trier" }], estOrdi() ? [] : Object.keys(TRIS).map(k => t("tri", k, TRIS[k])), estOrdi() ? [] : [{ t: "Filtrer" }, u("", "Tout"), u("oui", "Utilisés sur une page"), u("non", "Utilisés nulle part"), { l: "Auteur à citer", coche: filtres.citer, f: () => { filtres.citer = !filtres.citer; peintListe("haut"); } }])); },
      importe: () => choisitFichiers(async l => { if (estBanque() || estOrdi() || lieu === "corbeille") va("tous"); const ms = await depose(l.map(duFichier)); if (ms && choix && !choix.plusieurs && ms.length === 1) valideChoix(); }),
      dossier: () => nommer("Nouveau dossier", "", "Créer").then(n => { if (!n) return; const p = dossierIci(), id = M.nouveauDossier(n, p); if (p) delete gouts.plis[p]; if (!/^dossier:/.test(lieu)) va("dossier:"); choisitObjets(["d:" + id]); }),
      versBanques: () => { const t = cherche; va("banques"); lance(t); }, sansFiltre: () => { filtres = { usage: "", citer: false }; peintListe("haut"); }, range: rangeTout, vide: () => effaceTout(affiches.map(o => o.m).filter(Boolean)), relie, credits,
      voir: () => { const o = unSeul(); if (o) ouvreVis(o.cl); },
      poser: async () => { const os = vis ? [vis.l[vis.i]] : objetsChoisis().filter(valable), ms = await convertit(os); if (ms && await posePage(ms)) { fermeVis(); apresPose(ms, sel); } },
      galerie: async () => { const ms = await convertit(objetsChoisis().filter(valable)); if (ms && await posePage(ms, { galerie: true })) apresPose(ms, sel); },
      remplacer: () => { const m = mediasChoisis()[0], r = m && recoit(m); if (r) { r.fait(); apresPose([m], sel); } },
      photo: () => atelierOuvre("photo", objetsChoisis().map(sourceDe)), retouche: () => atelierOuvre("retouche", objetsChoisis().map(sourceDe)), video: () => atelierOuvre("video", objetsChoisis().map(sourceDe)), reprise: () => atelierOuvre.reprend(montageDe(objetsChoisis())),
      garder: () => depose(objetsChoisis().filter(valable)), chez: () => window.open(unSeul().r.page, "_blank", "noopener"),
      favori: () => { const ms = mediasChoisis(), oui = !ms.every(m => m.f.favori); pourTous(ms, { favori: oui ? 1 : null }); peintFiche(); },
      menu: b => { const r = b.getBoundingClientRect(); menuObjet(r.left, r.bottom + 4); },
      ranger: async () => { const ms = mediasChoisis(), id = await choisitDossier(ms.length > 1 ? `Ranger ${ms.length} fichiers dans` : `Ranger « ${ms[0].titre} » dans`); if (id === undefined) return; if (M.deplace(ms.map(media => ({ media })), id)) annulable(id ? `Rangé dans « ${M.dossiers()[id].nom} »` : "Sorti de son dossier"); peintFiche(); },
      motscles: async () => { const ms = mediasChoisis(), r = await demande({ titre: "Mots-clés", ok: "Ajouter", corps: `<p>Séparés par des virgules, ajoutés à ${ms.length > 1 ? `ces ${ms.length} fichiers` : "ce fichier"} :</p><input type="text" data-c="mots" placeholder="scène, 2026, portrait…" aria-label="Mots-clés">` }); if (!r || !r.mots) return; const l = r.mots.split(",").map(x => x.trim()).filter(Boolean); pourTous(ms, m => ({ mots: [...new Set((m.f.mots || []).concat(l))] }), "Mots-clés ajoutés"); peintFiche(); },
      renommer: async () => { const o = unSeul(); if (!o || !(o.m || o.d)) return; const n = await nommer("Renommer", nomDe_(o), "Renommer"); if (n) { if (o.m) pourTous([o.m], { nom: n }); else M.change({ dossiers: { [o.d.id]: { nom: n } } }); peintFiche(); } },
      jeter: () => jette(mediasChoisis()), remettre: () => { const ms = mediasChoisis(); pourTous(ms, { corbeille: null }, ms.length > 1 ? "Fichiers remis à leur place" : "Remis à sa place"); choisitObjets([]); }, effacer: () => effaceTout(mediasChoisis()),
      telecharger: () => { const m = mediasChoisis()[0]; if (m) telecharge(m.url, m.titre.replace(/[\\/:]+/g, " ") + "." + m.ext); }, copieAdresse: () => { const m = mediasChoisis()[0]; if (m) copie_(new URL(m.src, new URL("../x/", location.href)).href, "L'adresse du fichier est copiée"); },
      copieCredit: () => { const m = mediasChoisis()[0]; if (m && m.f.credit) copie_(K.phrase(m.f.credit), "Le crédit est copié"); }, poseCredit: () => { const m = mediasChoisis()[0]; if (m && m.f.credit) poseCredit([m.f.credit]); },
      rangerDossier: async () => { const o = unSeul(), id = await choisitDossier(`Déplacer « ${o.d.nom} » dans`, M.dedans(o.d.id)); if (id !== undefined && M.deplace([{ dossier: o.d.id }], id)) annulable("Dossier déplacé"); },
      retirerDossier: () => { const o = unSeul(); if (!o || !o.d) return; const n = o.d.nom; if (lieu === "dossier:" + o.d.id) va("dossier:" + o.d.dans); M.retireDossier(o.d.id); choisitObjets([]); annulable(`Dossier « ${n} » supprimé : ce qu'il contenait est remonté d'un cran`); },
      ordiDossier: ouvreDossierOrdi, ordiFichiers: () => choisitFichiers(l => { ajouteRacines(l.map(deFile)); ORDI.pile = []; if (!estOrdi()) va("ordi"); else listeOrdi(); }), ordiHaut: () => { ORDI.pile = []; choisis = panier() ? choisis : []; peintFiche(); listeOrdi(); }, ordiEntre: () => entre(unSeul().n),
      anglais, suiteOpenverse: () => suivantes(["openverse"]),
      openverse: async () => { const r = await demande({ titre: "Accès gratuit à Openverse", ok: "Demander", corps: `<p>Openverse envoie un message à cette adresse : cliquer le lien qu'il contient lève la limite d'une quinzaine de recherches par jour. L'adresse n'est donnée qu'à Openverse, et l'accès reste sur cet ordinateur.</p><input type="email" data-c="mail" placeholder="nom@exemple.ch" required aria-label="Adresse mail">`, verifie: async v => { if (!/^\S+@\S+\.\S+$/.test(v.mail)) throw new Error("Cette adresse n'a pas l'air complète."); try { await K.demandeOpenverse(v.mail); } catch (e) { throw new Error("Openverse n'a pas accepté la demande : " + e.message + "."); } } }); if (r) { mot("Demande envoyée : il reste à cliquer le lien du message d'Openverse", null, null, 12000); if (B.q) lance(B.q); else peintListe(); } },
      sansOpenverse: () => { K.oublieOpenverse(); peintListe(); }, sansPixabay: () => { K.reglePixabay(""); peintLieux(); peintListe(); }, choisit: valideChoix, renonce,
    };

    /* La taille des vignettes : le curseur du bas, ou deux doigts sur le trackpad. Ce qui est sous le pointeur y reste. */
    let prise = null, note_ = 0;
    function taille(v, x, y, debut) {
      if (gouts.vue === "liste" && !estBanque()) return;
      const b = L.getBoundingClientRect(), petite = gouts.cote <= 190; if (y == null) { x = b.left + b.width / 2; y = b.top + b.height / 2; debut = true; }
      if (debut || !prise || !prise.t.isConnected) {
        const loin = t => { const r = t.getBoundingClientRect(); return Math.hypot(Math.max(r.left - x, x - r.right, 0), Math.max(r.top - y, y - r.bottom, 0)); }, t = qa(".xp-liste .xp-t").map(t => [loin(t), t]).sort((p, q) => p[0] - q[0])[0];
        prise = t ? { t: t[1], f: (y - t[1].getBoundingClientRect().top) / t[1].offsetHeight } : null;
      }
      gouts.cote = Math.max(COTES[0], Math.min(COTES[1], v)); L.style.setProperty("--cote", gouts.cote + "px");
      if (prise) { const r = prise.t.getBoundingClientRect(); L.scrollTop += r.top + prise.f * r.height - y; }
      const c = P_.querySelector("[data-cote]"); if (c && D.activeElement !== c) c.value = gouts.cote;
      if (petite !== gouts.cote <= 190) {      // assez grandes pour une image plus nette, ou de nouveau petites
        qa(".xp-liste .xp-t").forEach(e => { const o = connus.get(e.dataset.cl), i = e.querySelector(".xp-v img"), z = o && (o.m || o.r); if (!z || !i) return; const u = vignetteDe(z); if (o.r) i.dataset.sinon = u === z.mini ? z.moyen : z.mini; if (i.getAttribute("src") !== u) i.src = u; });
        vus.set(L, releve());
      }
      clearTimeout(note_); note_ = setTimeout(() => { gouts.cote = Math.round(gouts.cote); noteGouts(); pres(); }, 400);
    }
    xpPince(L, (k, x, y, debut) => taille(gouts.cote * k, x, y, debut), "GestureEvent" in (D.defaultView || window));

    /* ---------- écouteurs, tous sur la racine ---------- */
    R.addEventListener("click", ev => {
      if (menuX && !menuX.contains(ev.target)) fermeMenuX();
      const e = ev.target, b = e.closest("[data-f],[data-lieu],[data-pli],[data-niveau],[data-genre],[data-banque],[data-idee],[data-page],[data-sort],a[href]");
      if (b && R.contains(b) && !e.closest(".xp-vis,.xp-menu,.xp-dial")) {
        const d = b.dataset;
        if (d.f) FAITS[d.f] && FAITS[d.f](b, ev);
        else if (d.lieu != null) { const t = cherche; if (d.garde != null) { va(d.lieu, true); cherche = saisie.value = t; peintListe("haut"); } else va(d.lieu); }
        else if (d.pli) { if (gouts.plis[d.pli]) delete gouts.plis[d.pli]; else gouts.plis[d.pli] = 1; noteGouts(); peintLieux(); }
        else if (d.niveau) { ORDI.pile = ORDI.pile.slice(0, +d.niveau + 1); listeOrdi(); }
        else if (d.genre) { B.genre = d.genre; if (!choix) { gouts.genre = d.genre; noteGouts(); } lance(B.q); }
        else if (d.banque) { const s = B.etats[d.banque]; if (!K.pret(d.banque) || (s && s.jusque)) va("banque:" + d.banque); else if (s && s.etat === "erreur") { page_(d.banque, B.stop).then(() => verse(B.stop)); peintOutils(); } else { B.seule = B.seule === d.banque ? "" : d.banque; peintListe("haut"); setTimeout(pres, 60); } }
        else if (d.idee) lance(d.idee);
        else if (d.page) ouvrePage(d.page);
        else if (d.sort) choisitObjets(choisis.filter(c => c !== d.sort));
        return;
      }
      if (e.closest(".xp-vis,.xp-menu,.xp-dial,.xp-mot")) return;
      const t = e.closest(".xp-t"); if (t) { clicTuile(t.dataset.cl, ev); L.focus({ preventScroll: true }); } else if (e.closest(".xp-liste") && !panier() && choisis.length) choisitObjets([], null);
    });
    // l'aperçu de la fiche se manie comme une vignette : double-clic et barre d'espace l'ouvrent en grand. À l'aller, avant le lecteur vidéo, qui garderait le clavier et prendrait le double-clic pour du plein écran (« nofullscreen », plus haut : Chrome le fait même quand on l'en empêche ici)
    const apercuDe = ev => !vis && !ev.target.closest(".xp-agrandir") && !!ev.target.closest(".xp-fiche .xp-grand"), agranditDe = ev => { ev.preventDefault(); ev.stopPropagation(); const o = unSeul(); if (o && sorteDe_(o) === "dossier") ouvreObjet(o); else FAITS.voir(); };
    R.addEventListener("click", ev => { if (apercuDe(ev)) L.focus({ preventScroll: true }); }, true);
    R.addEventListener("dblclick", ev => { if (apercuDe(ev)) agranditDe(ev); }, true);
    R.addEventListener("keydown", ev => { if (ev.key === " " && ev.target.matches("video,audio") && apercuDe(ev)) agranditDe(ev); }, true);
    R.addEventListener("dblclick", ev => { const t = ev.target.closest(".xp-t"); if (t && connus.has(t.dataset.cl)) ouvreObjet(connus.get(t.dataset.cl)); });
    R.addEventListener("contextmenu", ev => {
      if (ev.target.closest("input,textarea")) return; ev.preventDefault();
      const t = ev.target.closest(".xp-t"), d = ev.target.closest("[data-dossier]");
      if (t) { if (!choisis.includes(t.dataset.cl)) choisitObjets(panier() ? choisis.concat(t.dataset.cl) : [t.dataset.cl], t.dataset.cl); menuObjet(ev.clientX, ev.clientY); }
      else if (d && !choix) { const x = M.dossiers()[d.dataset.dossier], o = { cl: "d:" + x.id, d: x }; connus.set(o.cl, o); choisis = [o.cl]; peintTuiles(); peintFiche(); menuObjet(ev.clientX, ev.clientY); }
      else if (ev.target.closest(".xp-liste") && !estBanque() && !estOrdi()) menuA(ev.clientX, ev.clientY, [{ l: "Nouveau dossier…", f: FAITS.dossier }, { l: "Importer…", f: FAITS.importe }, "-", { l: "Tout choisir", k: "⌘A", f: () => choisitObjets(affiches.map(o => o.cl)) }]);
    });
    R.addEventListener("submit", ev => {
      if (ev.target.closest(".xp-dial")) return; ev.preventDefault();
      if (ev.target.matches(".xp-cherche")) { if (estBanque()) { if (saisie.value.trim()) lance(saisie.value); } else if (affiches[0]) { L.focus(); choisitObjets([affiches[0].cl], affiches[0].cl); } }
      if (ev.target.matches("[data-pixabay]")) { const i = ev.target.querySelector("input"), b = ev.target.querySelector("button"), non = L.querySelector(".xp-non"); b.disabled = true; non.textContent = "Essai de la clé…"; K.reglePixabay(i.value).then(() => { mot("Pixabay est prêt"); peintLieux(); if (B.q) lance(B.q); else peintListe(); }, e => { b.disabled = false; non.textContent = e.message; }); }
    });
    R.addEventListener("input", ev => {
      if (ev.target === saisie && !estBanque()) { cherche = saisie.value; clearTimeout(saisie.__t); saisie.__t = setTimeout(() => peintListe("haut"), 120); }
      if (ev.target.dataset.cote != null) taille(+ev.target.value);
    });
    R.addEventListener("change", ev => {
      const e = ev.target, d = e.dataset, o = unSeul(); if (e.closest(".xp-dial")) return;
      if (d.sens != null) { gouts.sens = e.value; noteGouts(); lance(B.q); }
      if (d.libre != null) { gouts.libre = e.checked ? 1 : 0; noteGouts(); lance(B.q); }
      if (d.dosnom != null && o && o.d && e.value.trim()) saisie_(() => M.change({ dossiers: { [o.d.id]: { nom: e.value.trim() } } }));
      if (d.m && o && o.m) { const v = e.value.trim(); if (d.m === "nom" && !v) { e.value = o.m.titre; return; } saisie_(() => M.change({ fiches: { [o.m.k]: { [d.m]: d.m === "mots" ? v.split(",").map(x => x.trim()).filter(Boolean) : v || null } } })); }
    });
    R.addEventListener("keydown", ev => {
      ev.stopPropagation();           // les raccourcis de la page (supprimer, coller, flèches…) ne doivent rien entendre d'ici
      const k = ev.key, cmd = ev.metaKey || ev.ctrlKey, champ = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) && ev.target.type !== "range" && ev.target.type !== "checkbox", fait = f => { ev.preventDefault(); f(); };
      if (cmd && k.toLowerCase() === "s") return fait(() => { if (typeof enregistre === "function") enregistre(); });
      if (cmd && k.toLowerCase() === "f") return fait(() => { saisie.focus(); saisie.select(); });
      if (champ) { if (k === "Escape") fait(() => { if (ev.target === saisie && saisie.value && !estBanque()) { cherche = saisie.value = ""; peintListe("haut"); } L.focus(); }); else if (k === "Enter" && ev.target.matches("[data-m]:not([data-m=alt]),[data-dosnom]")) fait(() => { ev.target.blur(); L.focus(); }); else if (k === "ArrowDown" && ev.target === saisie && affiches[0]) fait(() => { L.focus(); choisitObjets(panier() ? choisis : [affiches[0].cl], affiches[0].cl); }); return; }
      if (cmd && k.toLowerCase() === "z") return fait(() => { if (ev.shiftKey ? M.refait() : M.annule()) mot(ev.shiftKey ? "Refait" : "Annulé"); });
      if (cmd && k.toLowerCase() === "a" && !vis && !(choix && !choix.plusieurs)) return fait(() => choisitObjets(affiches.filter(o => !panier() || valable(o)).map(o => o.cl)));
      if (vis) { if (k === "Escape" || k === " ") fait(fermeVis); else if (k === "ArrowLeft") fait(() => tourneVis(-1)); else if (k === "ArrowRight") fait(() => tourneVis(1)); else if (k === "+" || k === "=") fait(() => vis.loupe.zoome(1.5, null, null, true)); else if (k === "-") fait(() => vis.loupe.zoome(1 / 1.5, null, null, true)); else if (k === "0") fait(() => vis.loupe.remet(true)); return; }
      if (k === "Escape") return fait(() => { if (menuX) fermeMenuX(); else if (choisis.length && !panier()) choisitObjets([], null); else if (cherche) { cherche = saisie.value = ""; peintListe("haut"); } else if (choix) renonce(); });
      if (ev.target.closest("button,a,summary") && (k === "Enter" || k === " ")) return;
      const o = connus.get(ancre) || unSeul();
      if (k === " " && o) return fait(() => ouvreVis(o.cl));
      if (k === "Enter" && o) return fait(() => (choix && choix.plusieurs ? valideChoix() : ouvreObjet(o)));
      if (k === "F2") return fait(FAITS.renommer);
      if ((k === "Backspace" || k === "Delete") && !choix) return fait(() => { if (lieu !== "corbeille" && mediasChoisis().length) jette(mediasChoisis()); else if (o && o.d) FAITS.retirerDossier(); });
      const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: "h", ArrowDown: "b" }[k]; if (!d || !affiches.length) return;
      fait(() => {                    // les flèches suivent les rangées telles qu'elles sont à l'écran
        const ts = qa(".xp-liste .xp-t"), i = Math.max(-1, affiches.findIndex(x => x.cl === ancre)); let j = i;
        if (typeof d === "number") j = i + d; else if (i < 0) j = 0; else { const r = ts[i].getBoundingClientRect(), cx = r.left + r.width / 2, l = ts.map((t, n) => [n, t.getBoundingClientRect()]).filter(([, b]) => d === "b" ? b.top > r.bottom - 6 : b.bottom < r.top + 6); if (l.length) { const y = d === "b" ? Math.min(...l.map(z => z[1].top)) : Math.max(...l.map(z => z[1].top)); j = l.filter(z => Math.abs(z[1].top - y) < 6).sort((a, b) => Math.abs(a[1].left + a[1].width / 2 - cx) - Math.abs(b[1].left + b[1].width / 2 - cx))[0][0]; } }
        j = Math.max(0, Math.min(affiches.length - 1, j)); const cl = affiches[j].cl; if (panier()) { ancre = cl; ts.forEach(t => t.classList.toggle("vise", t.dataset.cl === cl)); peintFiche(); } else if (ev.shiftKey && !choix) choisitObjets([...new Set(choisis.concat(cl))], cl); else choisitObjets([cl], cl); montreTuile(cl);
      });
    });
    ["keyup", "keypress", "copy", "cut"].forEach(n => R.addEventListener(n, ev => ev.stopPropagation()));
    R.addEventListener("paste", ev => { ev.stopPropagation(); const l = [...((ev.clipboardData || {}).files || [])]; if (l.length && !/^(INPUT|TEXTAREA)$/.test(ev.target.tagName)) { ev.preventDefault(); if (estBanque() || estOrdi()) va("tous"); depose(l.map(f => duFichier(/^image\.\w+$/.test(f.name) ? new File([f], "Image collée." + M.extDe(f.name), { type: f.type }) : f))); } });
    L.addEventListener("scroll", () => { clearTimeout(L.__t); L.__t = setTimeout(pres, 80); }, { passive: true });
    R.addEventListener("error", ev => { const e = ev.target, s = e.dataset && e.dataset.sinon; if (s) { delete e.dataset.sinon; e.src = s; return; } if (e.tagName !== "IMG" || !e.closest(".xp-v")) return; const t = e.closest(".xp-t"), o = t && connus.get(t.dataset.cl); if (o && o.r) { B.items = B.items.filter(x => x !== o.r); t.remove(); vus.set(L, releve()); peintPied(); } else e.parentNode.innerHTML = ic("image"); }, true);      // une vignette qui ne vient pas
    /* la vidéo d'une tuile se lance sous la souris */
    let film = 0; const sansFilm = () => { clearTimeout(film); qa(".xp-t video").forEach(v => v.remove()); };
    L.addEventListener("mouseover", ev => { const t = ev.target.closest(".xp-t"); if (!t || t.contains(ev.relatedTarget)) return; sansFilm(); const o = connus.get(t.dataset.cl), u = o && (o.r && o.r.sorte === "video" ? o.r.survol || o.r.film : o.m && o.m.sorte === "video" ? o.m.url : ""); if (!u) return; film = setTimeout(() => { const v = D.createElement("video"); Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, src: u }); v.setAttribute("muted", ""); t.querySelector(".xp-v").appendChild(v); }, 350); });
    L.addEventListener("mouseleave", sansFilm);

    /* ---------- glisser, déposer ---------- */
    const cibleDepot = ev => { const l = ev.target.closest("[data-dossier],[data-lieu],[data-vers],.xp-t"); if (!l) return null; const cl = l.dataset.cl || ""; if (/^d:/.test(cl)) return { e: l, dossier: cl.slice(2) }; if (l.dataset.dossier) return { e: l, dossier: l.dataset.dossier }; if (l.dataset.vers != null) return { e: l, dossier: l.dataset.vers }; const v = l.dataset.lieu; return v === "vrac" || v === "dossier:" ? { e: l, dossier: "" } : v === "favoris" || v === "corbeille" ? { e: l, fait: v } : null; };
    const eteint = () => { qa(".xp-vise").forEach(e => e.classList.remove("xp-vise")); R.classList.remove("xp-recoit"); };
    R.addEventListener("dragstart", ev => {
      const t = ev.target.closest && ev.target.closest(".xp-t,[data-dossier]"); if (!t) return; sansFilm();
      if (t.dataset.cl) { if (!choisis.includes(t.dataset.cl)) choisitObjets(panier() ? choisis.concat(t.dataset.cl) : [t.dataset.cl], t.dataset.cl); porte = { objets: objetsChoisis(), instance: moi }; } else { const x = M.dossiers()[t.dataset.dossier]; porte = { objets: [{ cl: "d:" + x.id, d: x }], instance: moi }; }
      ev.dataTransfer.effectAllowed = "copyMove"; try { ev.dataTransfer.setData("text/plain", porte.objets.map(nomDe_).join(", ")); } catch (e) {}
      const i = t.querySelector(".xp-v img"); if (i && i.complete && ev.dataTransfer.setDragImage) { const g = D.createElement("div"); g.className = "xp-traine"; g.innerHTML = `<img src="${src(i.src)}" alt="">${porte.objets.length > 1 ? `<b>${porte.objets.length}</b>` : ""}`; R.appendChild(g); ev.dataTransfer.setDragImage(g, 40, 30); setTimeout(() => g.remove(), 0); }
    });
    R.addEventListener("dragend", () => { setTimeout(() => { porte = null; }, 0); eteint(); });
    R.addEventListener("dragover", ev => {
      const f = deFichiers(ev); if (!porte && !f) return; const c = cibleDepot(ev); eteint();
      if (f && !porte) { ev.preventDefault(); ev.dataTransfer.dropEffect = "copy"; if (c && c.dossier !== undefined) c.e.classList.add("xp-vise"); else R.classList.add("xp-recoit"); return; }
      if (c && !(c.dossier !== undefined && porte.objets.some(o => o.d && M.dedans(o.d.id).has(c.dossier)))) { ev.preventDefault(); ev.dataTransfer.dropEffect = porte.objets.every(o => o.m || o.d) ? "move" : "copy"; c.e.classList.add("xp-vise"); }
    });
    R.addEventListener("dragleave", ev => { if (!R.contains(ev.relatedTarget)) eteint(); });
    R.addEventListener("drop", async ev => {
      const c = cibleDepot(ev), p = porte; eteint(); if (!p && !deFichiers(ev)) return; ev.preventDefault(); ev.stopPropagation(); porte = null;
      if (!p) {
        const x = await lisDepot(ev.dataTransfer), dans = c && c.dossier !== undefined ? c.dossier : undefined;
        if (estOrdi() && dans === undefined) { ajouteRacines(x.dossiers || x.fichiers.map(deFile)); ORDI.pile = x.dossiers && x.dossiers.length === 1 ? [x.dossiers[0]] : []; listeOrdi(); return; }
        if (estBanque()) va("tous");
        if (x.dossiers) importeDossiers(x.dossiers, dans === undefined ? dossierIci() : dans); else depose(x.fichiers.map(duFichier), dans);
        return;
      }
      if (!c) return;
      const ms = p.objets.map(o => o.m).filter(Boolean);
      if (c.fait === "favoris") pourTous(ms, { favori: 1 }, "En favori"); else if (c.fait === "corbeille") jette(ms);
      else if (p.objets.some(o => o.r || o.n)) depose(p.objets.filter(valable), c.dossier);
      else if (M.deplace(p.objets.map(o => o.m ? { media: o.m } : { dossier: o.d.id }), c.dossier)) annulable(`${p.objets.length > 1 ? p.objets.length + " éléments rangés" : `« ${nomDe_(p.objets[0])} » rangé`} ${c.dossier ? `dans « ${M.dossiers()[c.dossier].nom} »` : "hors des dossiers"}`);
    });

    /* ---------- la vie de la fenêtre ---------- */
    const silence = M.ecoute(() => {  // le rangement ou la liste a changé, ici ou chez GitHub
      if (fini) return; connus.forEach((o, cl) => { if (o.m) { const m = M.media(o.m.k); if (m) o.m = m; else connus.delete(cl); } else if (o.d) { const d = M.dossiers()[o.d.id]; if (d) o.d = d; else connus.delete(cl); } });
      if (/^dossier:./.test(lieu) && !M.dossiers()[dossierIci()]) lieu = "dossier:";
      choisis = choisis.filter(c => connus.has(c)); peintLieux(); if (!estBanque() && !estOrdi()) peintListe(panier() ? "garde" : undefined); else peintPied();
      if (!deFiche && !(F.contains(D.activeElement) && /^(INPUT|TEXTAREA)$/.test(D.activeElement.tagName))) peintFiche();
    });
    const auMontage = () => { if (!fini && !F.contains(D.activeElement)) peintFiche(); }; addEventListener("atelier-montages", auMontage);      // un montage gardé, ou oublié (ateliers.js)
    const largeurs = () => { const l = R.clientWidth, e = l < 760; R.classList.toggle("etroit", e); R.classList.toggle("moyen", !e && l < 980); if (!e) R.classList.remove("volet-dessus"); if (vis) vis.loupe.pose(); };
    const vitre = D.defaultView || window, retour = () => relisOrdi(); if (window.ATELIER_ORDI) vitre.addEventListener("focus", retour);
    const RO = vitre.ResizeObserver || window.ResizeObserver, regle = RO ? new RO(largeurs) : null; if (regle) regle.observe(R);
    R.addEventListener("pointerenter", () => { const o = unSeul(), g = F.querySelector(".xp-gestes"); if (o && o.m && g && !choix && !F.contains(D.activeElement)) { const r = recoit(o.m), b = g.querySelector('[data-f="remplacer"]'); if ((r ? r.mot : "") !== (b ? b.textContent : "")) peintFiche(); } });      // l'objet choisi sur la page a pu changer depuis
    const moi = {
      va, choisir, renonce, convertit, duFichier, importe: async l => { if (estBanque() || estOrdi() || lieu === "corbeille") va("tous"); return depose(l.map(duFichier)); }, apresPose, racine, R, montre: k => { const m = M.media(k); if (!m || choix) return; const cl = clM(m); if (!affiches.some(o => o.cl === cl)) va(m.dossier ? "dossier:" + m.dossier : "tous"); if (connus.has(cl)) { choisitObjets([cl], cl); montreTuile(cl); } }, enChoix: () => !!choix, occupe: () => !!envoi || !!q(".xp-dial"), cherche: t => { if (!estBanque()) va("banques"); if (t) lance(t); else setTimeout(() => saisie.focus(), 30); }, focus: () => R.focus({ preventScroll: true }), actif: () => R.contains(D.activeElement),
      ferme() { if (fini) return; if (choix) renonce(); fini = true; silence(); removeEventListener("atelier-montages", auMontage); if (regle) regle.disconnect(); if (guet) guet.disconnect(); if (B.stop) B.stop.abort(); vitre.removeEventListener("focus", retour); R.remove(); },
    };
    B.genre = gouts.genre; R.classList.toggle("sans-volet", !gouts.volet); if (/^(ordi|corbeille)$/.test(lieu)) lieu = "tous"; largeurs();
    const l0 = lieu; lieu = ""; va(options.lieu || l0);
    M.charge().then(() => { if (M.etat().attend) M.enregistre(); });
    return moi;
  }

  /* ---------- ouvrir la fenêtre ---------- */
  let instance = null, voile = null, secours = null, passage = false;      // passage : la fenêtre ne s'est ouverte que pour un choix ou un envoi
  function panneauFlottant(titre, l, h, cache) {      // tant que l'appli ne sait pas ouvrir de fenêtre : un panneau qui se déplace et se redimensionne par-dessus l'éditeur. cache : il ne se montre que s'il a une question à poser
    const f = document.createElement("section"), g = gouts.fen || [], W = innerWidth, H = innerHeight, tient = (v, a, b) => Math.max(a, Math.min(b, v));
    l = tient(g[2] || l, 480, W - 40); h = tient(g[3] || h, 420, H - 40);
    f.className = "xp-fen"; f.setAttribute("role", "dialog"); f.setAttribute("aria-label", titre); f.innerHTML = `<header><b>${esc(titre)}</b><button title="Fermer" aria-label="Fermer">${ic("ferme")}</button></header><div class="xp-racine"></div><i></i>`;
    const pose_ = (x, y, w, z) => { f.style.cssText = `left:${tient(x, 60 - w, W_() - 60)}px;top:${tient(y, 0, H_() - 40)}px;width:${w}px;height:${z}px`; }, W_ = () => innerWidth, H_ = () => innerHeight;
    pose_(g[0] == null ? Math.max(20, (W - l) / 2) : g[0], g[1] == null ? Math.max(20, (H - h) / 2) : g[1], l, h);
    const tire = (poignee, geste) => poignee.addEventListener("pointerdown", ev => {
      if (ev.button || ev.target.closest("button")) return; ev.preventDefault(); const r = f.getBoundingClientRect(), x0 = ev.clientX, y0 = ev.clientY; poignee.setPointerCapture(ev.pointerId);
      const bouge = e => geste(r, e.clientX - x0, e.clientY - y0), fin = () => { poignee.removeEventListener("pointermove", bouge); poignee.removeEventListener("pointerup", fin); poignee.removeEventListener("pointercancel", fin); const b = f.getBoundingClientRect(); gouts.fen = [b.left, b.top, b.width, b.height].map(Math.round); noteGouts(); };
      poignee.addEventListener("pointermove", bouge); poignee.addEventListener("pointerup", fin); poignee.addEventListener("pointercancel", fin);
    });
    tire(f.querySelector("header"), (r, dx, dy) => pose_(r.left + dx, r.top + dy, r.width, r.height));
    tire(f.querySelector("i:last-child"), (r, dx, dy) => pose_(r.left, r.top, tient(r.width + dx, 480, innerWidth - r.left), tient(r.height + dy, 420, innerHeight - r.top)));
    document.body.appendChild(f);
    const racine = f.querySelector(".xp-racine"); f.querySelector("header button").onclick = () => { racine.dispatchEvent(new CustomEvent("atelier-ferme")); f.remove(); secours = null; };
    ["keydown", "keyup"].forEach(n => f.addEventListener(n, ev => ev.stopPropagation()));
    f.classList.toggle("cache", !!cache);
    secours = { racine, ferme: () => { f.remove(); secours = null; }, cachee: () => f.classList.contains("cache"), montre: () => f.classList.remove("cache") };
    return racine;
  }
  function pose_voile(oui) {          // pendant qu'on choisit un fichier pour un réglage, la page et les volets attendent
    if (voile) { voile.remove(); voile = null; }
    if (!oui) return;
    voile = document.createElement("div"); voile.className = "xp-voile"; voile.innerHTML = `<button>Annuler le choix</button>`; document.body.appendChild(voile);
    voile.onclick = ev => { if (ev.target.tagName === "BUTTON") instance && instance.renonce(); else fenetre(); };
  }
  const fenetre = () => window.ATELIER_FENETRE ? window.ATELIER_FENETRE("fichiers", "Fichiers", 1080, 700) : secours ? secours.racine : panneauFlottant("Fichiers", 1080, 700);      // l'ouvre, ou la ramène devant
  function monte(racine, lieu) {
    if (instance) instance.ferme();
    if (secours && secours.racine !== racine) secours.ferme();
    const i = instance = xpMonte(racine, { lieu, finChoix: () => { pose_voile(false); repart(); }, cachee: () => !!secours && secours.cachee(), montre: () => secours && secours.montre() });
    racine.addEventListener("atelier-ferme", () => { i.ferme(); if (instance === i) instance = null; }, { once: true });
    return i;
  }
  function repart(delai) {            // la fenêtre n'était là que pour un choix ou un envoi : elle s'en va avec lui, sauf si elle a encore quelque chose à dire
    setTimeout(() => { if (!passage || !instance || instance.enChoix()) return; if (instance.occupe()) return repart(300); passage = false; xpOuvre.ferme(); }, delai || 0);
  }
  async function xpOuvre(o) {
    o = o || {};
    if (!site) return null;
    const neuve = !instance || !instance.R.isConnected;
    if (o.discret) { if (!neuve) return instance; passage = true; return monte(panneauFlottant("Fichiers", 1080, 700, true)); }
    passage = !!o.choisir && (neuve || passage);
    const racine = await fenetre(); if (!racine) return null;
    if (secours) secours.montre();
    if (!instance || instance.racine !== racine || !instance.R.isConnected) monte(racine, o.lieu); else if (o.lieu && !o.choisir) instance.va(o.lieu);
    if (o.choisir) { pose_voile(true); instance.choisir(o.choisir); }
    if (o.cherche != null) instance.cherche(o.cherche);
    instance.focus();
    return instance;
  }
  xpOuvre.ferme = () => { if (!instance) return; const i = instance; instance = null; i.ferme(); if (secours) secours.ferme(); else if (window.ATELIER_FENETRE && window.ATELIER_FENETRE.ferme) window.ATELIER_FENETRE.ferme("fichiers"); };
  xpOuvre.instance = () => instance;
  /* Annuler et Rétablir, venus des menus de l'appli Mac : dans l'explorateur, ils défont la frappe ou le rangement ; ailleurs, la page. */
  const page_ = window.atelier, menu_ = (sens, ordre, fait) => () => {
    if (!instance || !instance.actif()) return page_[sens]();
    const d = instance.R.ownerDocument, a = d.activeElement;
    if (/^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(range|checkbox|radio)$/.test(a.type)) d.execCommand(ordre); else fait();
  };
  window.atelier = Object.assign({}, page_, { annuler: menu_("annuler", "undo", M.annule), retablir: menu_("retablir", "redo", M.refait) });
  xpOuvre.poseCredit = poseCredit;
  return { xpMonte, xpOuvre };
})();

/* Les trois sélecteurs de l'éditeur. suite reçoit l'adresse à écrire dans la page (une liste si « plusieurs »), puis le média ou les médias choisis. */
function xpChoisit(sorte, plusieurs, suite) {
  const revient = dlg.hasAttribute("open"); if (revient) fermeDlg();      // une fenêtre de l'éditeur (réglages d'une page) attendait dessous : elle se rouvre si on renonce
  xpOuvre({ choisir: { sorte, plusieurs, suite: m => { if (plusieurs) suite(m.map(x => x.src), m); else suite(m.src, m); }, annule: () => { if (revient) ouvreDlg(); } } });
}
function choisirPhoto(suite, plusieurs) { xpChoisit("image", !!plusieurs, suite); }
function choisirVideo(suite) { xpChoisit("video", false, suite); }
function choisirFichier(suite, sorte) { xpChoisit(sorte === "son" ? "son" : sorte === "pdf" ? "pdf" : "fichier", false, suite); }
document.getElementById("rail-fichiers").onclick = () => xpOuvre();
