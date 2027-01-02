/* Origami Atelier : les fichiers du site (photos, vidéos, sons, documents), vus comme une bibliothèque qu'on range.
   Les fichiers restent à plat dans photos/, videos/ et fichiers/ : leur adresse ne change jamais, aucune page ne casse quand on range.
   Leur rangement (dossiers, noms, mots-clés, descriptions, crédits, favoris, corbeille) est à part, dans mediatheque.json à la racine du dépôt.
   Ce qu'on y change est d'abord un écart gardé sur cet ordinateur (localStorage "mep-rangement"), posé ensuite sur la dernière version du
   fichier chez GitHub : deux ordinateurs peuvent ranger chacun de leur côté. Rien ne s'affiche ici : voir explorateur.js. */
"use strict";
const xpMedias = (() => {
  const RANGEMENT = "mep-rangement", RECENTS = "mep-recents", FICHIER = "mediatheque.json", DOSSIERS = ["photos", "videos", "fichiers"];
  const LARGEURS = /-(500|900|1800)\.(webp|jpe?g|png)$/;      // une photo gardée en plusieurs largeurs est un seul média
  const EXTENSIONS = { image: "webp jpg jpeg png gif svg avif", video: "mp4 m4v mov webm", son: "mp3 m4a aac ogg oga opus wav flac" };
  const PERMIS = "pdf doc docx odt rtf txt md csv xls xlsx ods ppt pptx odp key pages numbers epub zip ics vcf gpx json ttf otf woff woff2 stl step stp glb gltf dwg dxf ai eps psd indd mid midi srt vtt";      // les documents qu'on peut déposer ; jamais ce qui exécuterait du code à l'adresse du site (html, js, xml…)
  const ICONES = /^(icone-[0-9a-f]+(-tel)?\.png|mail-[0-9a-f]+\.(jpg|png))$/;      // les fichiers que l'appli fait de l'icône du site (reglages-site.js) et des images des mails (mails-images.js) : rien à y choisir ni à y ranger
  const LOURD = 40e6;                 // au-delà, GitHub refuse un envoi depuis l'appli
  const disque = window.ATELIER_DISQUE;      // l'appli Mac : les fichiers et leur rangement vivent dans le dossier du site, synchro.js les envoie en ligne
  const peut = () => !!(disque || jeton);
  const lit = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const note = (k, v) => { try { if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) {} };
  const pause = ms => new Promise(r => setTimeout(r, ms));
  const nu = s => String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();      // pour comparer sans accents ni majuscules
  const extDe = n => ((/\.([a-z0-9]+)$/i.exec(n || "") || [])[1] || "").toLowerCase();
  const sorteDe = n => Object.keys(EXTENSIONS).find(s => EXTENSIONS[s].split(" ").includes(extDe(n))) || "doc";
  const propreNom = n => nu(String(n || "").replace(/\.[^.]+$/, "")).replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, "-").slice(0, 40).replace(/^-+|-+$/g, "") || "fichier";
  const absolue = c => new URL("../" + c, location.href).href;      // l'explorateur peut vivre dans une autre fenêtre : jamais d'adresse relative
  const brute = c => `https://raw.githubusercontent.com/${site.depot}/${site.branche}/${c.split("/").map(encodeURIComponent).join("/")}`;      // le fichier tel qu'il est chez GitHub, avant que le site soit refabriqué

  /* ---------- le rangement : ce qui est enregistré, et l'écart ---------- */
  const vide = () => ({ dossiers: {}, fiches: {} });
  const plein_ = e => !!e && (Object.keys(e.dossiers).length > 0 || Object.keys(e.fiches).length > 0);
  const forme = r => ({ dossiers: Object.assign({}, r && r.dossiers), fiches: Object.assign({}, r && r.fiches) });
  let base = vide(), ecart = forme(lit(RANGEMENT)), envol = null;      // envol : l'écart qui part en ce moment
  let infos = { medias: {}, pages: {} }, poids = {};      // infos : medias.json, écrit par mediatheque.py à la fabrication
  let vueFaite = null, listeFaite = null, erreur = "", minuteur = 0, essais = 0, pret = null, deployes = null, queue = Promise.resolve();
  const pileR = [], avenirR = [], ecoutes = new Set();
  const avise = () => { vueFaite = listeFaite = null; ecoutes.forEach(f => f()); };

  function applique(r, e) {           // pose un écart sur un rangement ; null retire (un dossier, une fiche, un champ)
    const s = forme(r);
    if (!e) return s;
    for (const id in e.dossiers) { if (e.dossiers[id]) s.dossiers[id] = Object.assign({}, s.dossiers[id], e.dossiers[id]); else delete s.dossiers[id]; }
    for (const k in e.fiches) {
      const f = e.fiches[k] ? Object.assign({}, s.fiches[k], e.fiches[k]) : {};
      for (const c in f) if (f[c] == null || f[c] === "" || (Array.isArray(f[c]) && !f[c].length)) delete f[c];
      if (Object.keys(f).length) s.fiches[k] = f; else delete s.fiches[k];
    }
    return s;
  }
  function cumule(a, b) {             // deux écarts à la suite n'en font plus qu'un (les retraits se gardent : ils valent pour ce qui est enregistré)
    const s = forme(a);
    for (const id in b.dossiers) s.dossiers[id] = b.dossiers[id] ? Object.assign({}, s.dossiers[id], b.dossiers[id]) : null;
    for (const k in b.fiches) s.fiches[k] = b.fiches[k] ? Object.assign({}, s.fiches[k], b.fiches[k]) : null;
    return s;
  }
  const vue = () => vueFaite || (vueFaite = applique(applique(base, envol), ecart));
  const garde = () => { const e = envol ? cumule(envol, ecart) : ecart; note(RANGEMENT, plein_(e) ? e : null); };
  function change(gestes, o) {        // gestes : { dossiers: { id: {…} ou null }, fiches: { chemin: {…} } } ; o.muet : ne s'annule pas
    const g = forme(gestes), r = vue(), avant = vide();
    for (const id in g.dossiers) avant.dossiers[id] = r.dossiers[id] ? Object.assign({}, r.dossiers[id]) : null;
    for (const k in g.fiches) { const f = r.fiches[k] || {}, x = avant.fiches[k] = {}; for (const c in g.fiches[k] || f) x[c] = f[c] == null ? null : f[c]; }
    if (!(o && o.muet)) { pileR.push({ avant, apres: g }); if (pileR.length > 60) pileR.shift(); avenirR.length = 0; }
    ecart = cumule(ecart, g); garde(); avise(); prevois();
  }
  function rejoue(de, vers, sens) {
    const x = de.pop(); if (!x) return false;
    vers.push(x); ecart = cumule(ecart, x[sens]); garde(); avise(); prevois(); return true;
  }
  function prevois() { clearTimeout(minuteur); if (disque) minuteur = setTimeout(() => enregistre(), 300); else if (jeton) minuteur = setTimeout(() => enregistre(), essais ? Math.min(120000, 8000 * essais) : 4000); }

  /* ---------- GitHub ---------- */
  function refus(code, attente) {
    const e = new Error(code === 401 ? "la clé n'est plus valable" : code === 403 || code === 404 ? "la clé n'a pas le droit d'écrire dans le site" : code === 413 ? "trop lourd pour GitHub" : "erreur " + code);
    e.code = code; e.attente = attente; return e;
  }
  const entetes = () => ({ Authorization: "Bearer " + jeton, Accept: "application/vnd.github+json" });
  async function api(chemin, corps, methode) {
    let r;
    try { r = await fetch("https://api.github.com/repos/" + site.depot + chemin, { method: methode || (corps ? "POST" : "GET"), headers: entetes(), cache: "no-store", body: corps ? JSON.stringify(corps) : undefined }); } catch (e) { throw new Error("pas de connexion"); }
    if (!r.ok) throw refus(r.status, +r.headers.get("retry-after") || 0);
    return r.json();
  }
  async function insiste(fn) {        // GitHub demande parfois de ralentir, ou trébuche : on attend, puis on recommence
    for (let n = 0; ; n++) try { return await fn(); } catch (e) {
      if (n > 3 || !(e.attente || e.code === 429 || e.code >= 500)) throw e;
      await pause(Math.min(90000, (e.attente || 2 * (n + 1)) * 1000));
    }
  }
  const enBase64 = b => new Promise((ok, non) => { const l = new FileReader(); l.onload = () => ok(String(l.result).split(",")[1] || ""); l.onerror = () => non(new Error("le fichier ne se lit pas")); l.readAsDataURL(b); });
  async function televerse(b, suivi) {      // un fichier part chez GitHub, avec sa progression ; rend son numéro
    const contenu = JSON.stringify({ content: await enBase64(b), encoding: "base64" });
    return insiste(() => new Promise((ok, non) => {
      const x = new XMLHttpRequest(), e = entetes();
      x.open("POST", "https://api.github.com/repos/" + site.depot + "/git/blobs");
      for (const k in e) x.setRequestHeader(k, e[k]);
      x.upload.onprogress = ev => { if (suivi && ev.lengthComputable) suivi(ev.loaded / ev.total); };
      x.onload = () => { if (x.status < 200 || x.status > 299) return non(refus(x.status === 422 ? 413 : x.status, +x.getResponseHeader("retry-after") || 0)); try { ok(JSON.parse(x.responseText).sha); } catch (err) { non(new Error("réponse illisible")); } };
      x.onerror = () => non(new Error("pas de connexion"));
      x.send(contenu);
    }));
  }
  const tri = o => { const r = {}; Object.keys(o).sort().forEach(k => { r[k] = o[k]; }); return r; };
  const ecrit = r => JSON.stringify({ dossiers: tri(r.dossiers), fiches: tri(r.fiches) }, null, 1) + "\n";
  async function litDistant(ref) {
    try {
      let j = await api("/contents/" + FICHIER + "?ref=" + ref);
      if (!j.content) j = await api("/git/blobs/" + j.sha);      // au-delà d'1 Mo, GitHub donne le contenu à part
      return forme(JSON.parse(deb64(j.content)));
    } catch (e) { if (e.code === 404) return vide(); throw e; }
  }
  async function pousse(o) {          // un seul enregistrement chez GitHub : des fichiers en plus (plus), en moins (moins), et l'écart du rangement (gestes)
    if (disque) return forme(await synchro.pose(r => applique(r, o.gestes), o.moins));      // dans l'ordinateur, les fichiers en plus sont déjà écrits
    for (let tour = 1; ; tour++) {
      const tete = (await api("/git/ref/heads/" + site.branche)).object.sha, arbre = (await api("/git/commits/" + tete)).tree.sha;
      const la = await litDistant(tete), neuf = applique(la, o.gestes);
      const tree = (o.plus || []).map(x => ({ path: x.chemin, mode: "100644", type: "blob", sha: x.sha })).concat((o.moins || []).map(path => ({ path, mode: "100644", type: "blob", sha: null })));
      if (ecrit(neuf) !== ecrit(la)) tree.push({ path: FICHIER, mode: "100644", type: "blob", content: ecrit(neuf) });
      if (!tree.length) return neuf;
      const a = await api("/git/trees", { base_tree: arbre, tree }), c = await api("/git/commits", { message: o.message, tree: a.sha, parents: [tete] });
      try { await api("/git/refs/heads/" + site.branche, { sha: c.sha }, "PATCH"); return neuf; }
      catch (e) { if (tour > 4 || (e.code !== 422 && e.code !== 409)) throw e; await pause(400 * tour); }      // un autre enregistrement est passé entre-temps : on repose le nôtre par-dessus
    }
  }
  const aSonTour = fn => { const p = queue.then(fn, fn); queue = p.catch(() => {}); return p; };      // un envoi à la fois
  function enregistre() {             // le rangement part tout seul ; « [skip ci] » : pas la peine de refabriquer le site pour cela
    clearTimeout(minuteur);
    return aSonTour(async () => {
      if (!plein_(ecart) || !peut()) return;
      envol = ecart; ecart = vide(); avise();
      try { base = await insiste(() => pousse({ gestes: envol, message: "Rangement des fichiers du site [skip ci]" })); envol = null; erreur = ""; essais = 0; }
      catch (e) { ecart = cumule(envol, ecart); envol = null; erreur = e.message; essais++; if (e.code !== 401 && e.code !== 403 && e.code !== 404) prevois(); }
      garde(); avise();
    });
  }

  /* ---------- la liste des fichiers ---------- */
  function recents() {                // au démarrage : ce qu'on vient d'importer et que le site n'a pas encore se montre depuis GitHub
    const r = lit(RECENTS) || {}; let change_ = false;
    deployes = new Set(); DOSSIERS.forEach(d => { (site[d] = site[d] || []).forEach(n => deployes.add(d + "/" + n)); });
    for (const c in r) {
      const [d, n] = c.split("/");
      if (!DOSSIERS.includes(d) || deployes.has(c) || Date.now() - r[c] > 2 * 864e5) { delete r[c]; change_ = true; continue; }
      if (!site[d].includes(n)) site[d].push(n);
      imports[n] = imports[n] || brute(c);
    }
    if (change_) note(RECENTS, Object.keys(r).length ? r : null);
  }
  function charge() {                 // une fois par ouverture de l'appli
    return pret || (pret = (async () => {
      if (!deployes) recents();
      try { const j = await (await fetch("medias.json", { cache: "no-store" })).json(); infos = { medias: j.medias || {}, pages: j.pages || {} }; base = forme(j.rangement); } catch (e) {}
      avise();
      if (peut()) await rafraichit();
    })());
  }
  async function rafraichit() {       // dans l'appli Mac : le dossier du site tel qu'il est ; sinon, avec la clé : le rangement et la liste tels qu'ils sont maintenant chez GitHub, même si le site n'est pas refabriqué
    if (disque) {
      base = forme(await synchro.rangement()); poids = await synchro.listeFichiers(); if (plein_(ecart)) prevois();
      avise(); return;
    }
    try {
      const [r, a] = await Promise.all([litDistant(site.branche), api(`/git/trees/${site.branche}?recursive=1`)]);
      base = r; if (plein_(ecart)) prevois();
      if (a.tree && !a.truncated) {
        const listes_ = { photos: [], videos: [], fichiers: [] };
        a.tree.forEach(x => { const m = /^(photos|videos|fichiers)\/([^/]+)$/.exec(x.path); if (m && x.type === "blob") { listes_[m[1]].push(m[2]); poids[x.path] = x.size; if (!deployes.has(x.path)) imports[m[2]] = imports[m[2]] || brute(x.path); } });
        DOSSIERS.forEach(d => { if (listes_[d].length || !(site[d] || []).length) site[d] = listes_[d].concat((site[d] || []).filter(n => !listes_[d].includes(n) && (lit(RECENTS) || {})[d + "/" + n])); });
      }
      avise();
    } catch (e) {}                    // sans réseau ou sans droit : la liste du site fabriqué suffit
  }
  const voir = c => { const v = imports[c.split("/").pop()]; return v || absolue(c); };
  function medias() {
    if (listeFaite) return listeFaite;
    const r = vue(), par = new Map(), sansNom = {};
    DOSSIERS.forEach(d => (site[d] || []).forEach(n => {
      if (/^\./.test(n) || (d === "fichiers" && ICONES.test(n))) return;
      const t = d === "photos" && LARGEURS.exec(n), k = `${d}/${t ? n.replace(LARGEURS, "." + t[2]) : n}`;
      if (!par.has(k)) par.set(k, { k, d, fichiers: [], tailles: {}, sorte: sorteDe(n), ext: extDe(n) });
      par.get(k).fichiers.push(n); if (t) par.get(k).tailles[t[1]] = n;
    }));
    par.forEach((m, k) => {           // l'image d'attente d'une vidéo (même nom, en .jpg) va avec elle
      if (m.d !== "videos" || m.sorte !== "video") return;
      const p = k.replace(/\.\w+$/, ".jpg"); if (par.has(p)) { m.affiche = p; m.fichiers.push(p.split("/")[1]); par.delete(p); }
    });
    par.forEach((m, k) => {
      const l = ["1800", "900", "500"].map(w => m.tailles[w]).filter(Boolean), i = (infos.medias || {})[k] || {}, f = m.f = r.fiches[k] || {};
      m.nomf = l[0] || m.fichiers[0]; m.petit = l[l.length - 1] || m.nomf;
      m.src = `../${m.d}/${m.nomf}`; m.chemin = `${m.d}/${m.nomf}`;
      m.url = voir(m.chemin); m.mini = m.sorte === "image" ? voir(`${m.d}/${m.petit}`) : m.affiche ? voir(m.affiche) : ""; m.moyen = m.tailles[900] ? voir(`${m.d}/${m.tailles[900]}`) : m.sorte === "image" ? m.url : m.mini;
      m.poids = poids[m.chemin] || i.o || 0; m.usages = i.u || []; m.origine = !(f.ajoute || /^ajout-/.test(m.nomf)); m.date = f.ajoute ? f.ajoute * 1000 : 0;
      m.dossier = r.dossiers[f.dossier] ? f.dossier : "";
      m.titre = f.nom || i.n || nomLisible(m, sansNom);
    });
    listeFaite = { liste: [...par.values()], par, dossiers: arbre(r.dossiers) };
    listeFaite.liste.forEach(m => { m.cherche = nu([m.titre, m.nomf, m.f.alt, (m.f.mots || []).join(" "), m.f.credit ? [m.f.credit.auteur, m.f.credit.banque, m.f.credit.titre].join(" ") : "", cheminDossier(m.dossier).map(d => d.nom).join(" "), [...new Set(m.usages.map(u => infos.pages[u] || ""))].join(" ")].join(" ")); });
    return listeFaite;
  }
  function nomLisible(m, vus) {       // un fichier sans nom donné : ce que dit son nom de fichier, ou la page qui s'en sert
    const sans = m.nomf.replace(LARGEURS, "").replace(/\.\w+$/, ""), t = sans.replace(/^ajout-/, "").replace(/-[a-z0-9]{7,}$/, "").replace(/[-_]+/g, " ").trim();
    if (!/^[0-9a-f]{6}_[0-9a-f]{30}/i.test(sans)) return t ? t[0].toUpperCase() + t.slice(1) : m.nomf;
    const ou = m.usages.map(u => infos.pages[u]).find(Boolean), n = ({ image: "Image", video: "Vidéo", son: "Son", doc: "Document" })[m.sorte] + (ou ? " · " + ou : " sans nom");
    vus[n] = (vus[n] || 0) + 1; return vus[n] > 1 ? `${n} ${vus[n]}` : n;
  }
  function arbre(d) {                 // les dossiers, avec leur chemin ; un dossier dont le parent n'existe plus revient à la racine
    const l = {};
    for (const id in d) l[id] = { id, nom: d[id].nom || "Sans nom", dans: d[id].dans && d[d[id].dans] ? d[id].dans : "" };
    for (const id in l) { let p = l[id].dans, n = 0; while (p && p !== id && n++ < 50) p = l[p].dans; if (p) l[id].dans = ""; }      // deux dossiers rangés l'un dans l'autre (sur deux ordinateurs) : le tour est coupé
    return l;
  }
  function cheminDossier(id) { const l = (listeFaite || {}).dossiers || arbre(vue().dossiers), r = []; for (let n = 0; id && l[id] && n < 50; n++) { r.unshift(l[id]); id = l[id].dans; } return r; }
  const sousDossiers = id => Object.values(medias().dossiers).filter(d => d.dans === (id || "")).sort((a, b) => a.nom.localeCompare(b.nom, "fr", { numeric: true, sensitivity: "base" }));
  const dedans = id => { const r = new Set([id]); for (let n = -1; n !== r.size;) { n = r.size; Object.values(medias().dossiers).forEach(d => { if (r.has(d.dans)) r.add(d.id); }); } return r; };      // un dossier et tout ce qu'il contient
  function emplois(m) {               // les pages qui s'en servent : dans le dernier aperçu fabriqué, et dans la mise en page ouverte ici
    const r = new Set(m.usages.filter(u => /\.html$/.test(u))), noms = m.fichiers.map(n => "/" + n);
    for (const k in store.pages) { const j = JSON.stringify(store.pages[k]); if (noms.some(n => j.includes(n))) r.add(k); }
    return [...r].map(u => { const [v, p] = u.split("/"); return { v, p, titre: u === CLE_SITE ? "Réglages du site" : p === "*" ? "Toutes les pages" : infos.pages[u] || ((store.pages[u] || {}).page || {}).nom || p.replace(".html", "") }; });
  }

  /* ---------- dossiers ---------- */
  let suite = 0;
  const idDossier = () => "d" + Date.now().toString(36) + (suite++).toString(36);
  function nouveauDossier(nom, dans) { const id = idDossier(); change({ dossiers: { [id]: Object.assign({ nom: nom || "Nouveau dossier" }, dans ? { dans } : {}) } }); return id; }
  function retireDossier(id) {        // ses fichiers et ses sous-dossiers remontent d'un cran : rien ne se perd
    const d = medias().dossiers[id]; if (!d) return;
    const g = { dossiers: { [id]: null }, fiches: {} };
    sousDossiers(id).forEach(x => { g.dossiers[x.id] = { nom: x.nom, dans: d.dans || null }; });
    medias().liste.filter(m => m.dossier === id).forEach(m => { g.fiches[m.k] = { dossier: d.dans || null }; });
    change(g);
  }
  function deplace(objets, dossier) { // objets : [{ media }] ou [{ dossier }]
    const g = { dossiers: {}, fiches: {} };
    objets.forEach(o => {
      if (o.media) { if (o.media.dossier !== (dossier || "") || o.media.f.corbeille) g.fiches[o.media.k] = { dossier: dossier || null, corbeille: null }; }
      else if (o.dossier !== dossier && !dedans(o.dossier).has(dossier)) g.dossiers[o.dossier] = { dans: dossier || null };
    });
    if (Object.keys(g.fiches).length || Object.keys(g.dossiers).length) { change(g); return true; }
    return false;
  }

  /* ---------- importer ---------- */
  async function pixels(f) {          // une image, décodée et redressée
    try { return await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) {}
    const u = URL.createObjectURL(f), i = new Image();
    i.src = u;
    try { await i.decode(); return i; } catch (e) { throw new Error(/hei[cf]/i.test(f.type + f.name) ? "format HEIC de l'iPhone, illisible ici : l'enregistrer d'abord en JPEG" : "cette image ne s'ouvre pas"); }
    finally { setTimeout(() => URL.revokeObjectURL(u), 5000); }
  }
  const enBlob = (c, type, q) => new Promise((ok, non) => c.toBlob(b => b ? ok(b) : non(new Error("image trop grande pour cet ordinateur")), type, q));
  function toile(img, w, h) { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(img, 0, 0, c.width, c.height); return c; }
  function ajouree(img) { const d = toile(img, 64, 64).getContext("2d").getImageData(0, 0, 64, 64).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true; return false; }      // a-t-elle des parties transparentes ?
  async function prepareImage(f, racine) {      // ramenée à 1800 px au plus, avec ses petites tailles pour les téléphones ; la refaire efface aussi le lieu et la date que garde une photo de téléphone
    if (/gif$/i.test(f.type) || /\.gif$/i.test(f.name)) { if (f.size > LOURD) throw new Error("trop lourd"); return { pieces: [{ chemin: `photos/${racine}.gif`, blob: f }] }; }      // un GIF peut bouger : il reste tel quel
    if (/svg/i.test(f.type) || /\.svg$/i.test(f.name)) return { pieces: [{ chemin: `photos/${racine}.svg`, blob: new Blob([sageSvg(await f.text())], { type: "image/svg+xml" }) }] };
    const img = await pixels(f), W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
    if (!W || !H) throw new Error("cette image ne s'ouvre pas");
    const k = Math.min(1, 1800 / Math.max(W, H)), grande = toile(img, W * k, H * k), trous = /png|webp|avif/i.test(f.type + f.name) && ajouree(grande);
    let type = "image/jpeg", ext = "jpg";
    if (trous) { type = "image/webp"; ext = "webp"; if ((await enBlob(toile(grande, 8, 8), type, 0.9)).type !== type) { type = "image/png"; ext = "png"; } }      // Safari n'écrit pas le webp : le png garde lui aussi la transparence
    const l = grande.width, nom = l > 900 ? "-1800" : l > 500 ? "-900" : "", pieces = [{ chemin: `photos/${racine}${nom}.${ext}`, blob: await enBlob(grande, type, 0.86) }];
    for (const w of [900, 500]) if (l > w) pieces.push({ chemin: `photos/${racine}-${w}.${ext}`, blob: await enBlob(toile(grande, w, grande.height * w / l), type, 0.82) });
    if (img.close) img.close();
    return { pieces, dim: [grande.width, grande.height] };
  }
  function sageSvg(t) {               // un dessin vectoriel peut contenir du code : on ne garde que le dessin
    const d = new DOMParser().parseFromString(t, "image/svg+xml");
    if (d.querySelector("parsererror") || !d.documentElement || d.documentElement.localName !== "svg") throw new Error("ce dessin SVG est illisible");
    d.querySelectorAll("*").forEach(e => {
      if (/^(script|foreignobject|iframe|object|embed|handler|listener)$/i.test(e.localName)) { e.remove(); return; }
      [...e.attributes].forEach(a => { if (/^on/i.test(a.localName) || (/href$/i.test(a.name) && !/^(#|data:image\/(png|jpe?g|gif|webp))/i.test(a.value.trim())) || /javascript:/i.test(a.value)) e.removeAttributeNode(a); });
    });
    return new XMLSerializer().serializeToString(d);
  }
  async function hevc(f) {            // une vidéo d'iPhone est souvent en HEVC, que beaucoup de navigateurs ne lisent pas : cela s'écrit au début ou à la fin du fichier
    const lis = async b => new TextDecoder("latin1").decode(await b.arrayBuffer()), t = await lis(f.slice(0, 2e6)) + (f.size > 2e6 ? await lis(f.slice(Math.max(2e6, f.size - 3e6))) : "");
    return /hvc1|hev1/.test(t);
  }
  function imageVideo(f) {            // une image d'attente, prise après une seconde de film
    return new Promise(ok => {
      const v = document.createElement("video"), u = URL.createObjectURL(f), fin = b => { clearTimeout(t); v.removeAttribute("src"); URL.revokeObjectURL(u); ok(b); }, t = setTimeout(() => fin(null), 12000);
      v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = u;
      v.onerror = () => fin(null);
      v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 3); };
      v.onseeked = async () => { try { const k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight)); fin({ blob: await enBlob(toile(v, v.videoWidth * k, v.videoHeight * k), "image/jpeg", 0.82), dim: [v.videoWidth, v.videoHeight], duree: Math.round(v.duration) || undefined }); } catch (e) { fin(null); } };
    });
  }
  async function prepare(f, n, pris) {      // ce qu'un fichier devient sur le site : { pieces: [{ chemin, blob }], dim, duree, avis }
    const sorte = /^image\//.test(f.type) || sorteDe(f.name) === "image" || /\.(hei[cf]|tiff?|bmp)$/i.test(f.name) ? "image" : /^video\//.test(f.type) && sorteDe(f.name) !== "son" ? "video" : sorteDe(f.name), x = extDe(f.name);
    const racine = `${propreNom(f.name)}-${(Date.now() + n).toString(36)}`;
    if (sorte === "image") return prepareImage(f, "ajout-" + racine);
    if (f.size > LOURD && site.depot) throw new Error(`${taille_(f.size)}, c'est trop lourd pour aller en ligne (40 Mo au plus)` + (sorte === "video" ? " : la mettre sur YouTube ou Vimeo, puis l'ajouter par « Vidéo »" : ""));
    if (sorte === "video") {
      const ext = EXTENSIONS.video.split(" ").includes(x) ? x : /webm/.test(f.type) ? "webm" : "mp4", i = await imageVideo(f), avis = await hevc(f) ? "vidéo au format HEVC (iPhone) : beaucoup de visiteurs ne la verront pas. L'exporter en H.264 (QuickTime, « Exporter en 1080p »), puis la reprendre" : "";
      return { pieces: [{ chemin: `videos/${racine}.${ext}`, blob: f }].concat(i ? [{ chemin: `videos/${racine}.jpg`, blob: i.blob }] : []), dim: i && i.dim, duree: i && i.duree, avis };
    }
    if (sorte !== "son" && !PERMIS.split(" ").includes(x)) throw new Error(x ? `les fichiers .${x} ne peuvent pas aller sur le site` : "fichier sans extension : impossible de savoir ce que c'est");
    let nom = propreNom(f.name), i = 2;      // un document garde un nom propre : c'est celui que voit la personne qui le télécharge
    while ((site.fichiers || []).includes(`${nom}.${x}`) || pris.has(`${nom}.${x}`)) nom = `${propreNom(f.name)}-${i++}`;
    pris.add(`${nom}.${x}`);
    return { pieces: [{ chemin: `fichiers/${nom}.${x}`, blob: f }] };
  }
  const taille_ = o => o >= 1e6 ? (o / 1e6).toLocaleString("fr", { maximumFractionDigits: o < 1e7 ? 1 : 0 }) + " Mo" : o >= 1e3 ? Math.round(o / 1e3) + " Ko" : o + " octets";
  /* liste : [{ fichier: File, fiche: { nom, alt, dossier, credit, mots }, tel }] ; tel : le fichier se range sous son nom, tel quel et sans fiche (l'icône
     du site). o.suivi({ fait, total, part, nom }) : la progression. o.suite : un enregistrement suit, qui refera le site.
     Rend { cles: [les médias arrivés], rates: [{ nom, raison }], avis: [phrases] }. Les fichiers partent par paquets : un accident en route ne perd pas ce qui est déjà arrivé. */
  function importe(liste, o) {
    o = o || {};
    if (!peut()) return Promise.reject(Object.assign(new Error("relier d'abord l'appli au site"), { cle: true }));
    return aSonTour(async () => {
      const r = { cles: [], par: {}, rates: [], avis: [] }, pris = new Set(), PAQUET = 12;      // par : le média né du fichier de tel rang
      for (let i = 0; i < liste.length; i += PAQUET) {
        const plus = [], neufs = vide(), faits = [];
        for (let j = i; j < Math.min(liste.length, i + PAQUET); j++) {
          const f = liste[j].fichier, dis = part => { if (o.suivi) o.suivi({ fait: j, total: liste.length, part, nom: f.name }); };
          try {
            dis(0);
            const p = liste[j].tel ? { pieces: [{ chemin: "fichiers/" + f.name, blob: f }] } : await prepare(f, j, pris), total = p.pieces.reduce((s, x) => s + x.blob.size, 0) || 1; let parti = 0;
            for (const x of p.pieces) { const suivi = k => dis((parti + k * x.blob.size) / total); if (disque) await disque.ecrit(x.chemin, x.blob, suivi); else x.sha = await televerse(x.blob, suivi); parti += x.blob.size; }
            const t = p.pieces[0].chemin, m = LARGEURS.exec(t), k = /^photos/.test(t) && m ? t.replace(LARGEURS, "." + m[2]) : t;
            plus.push(...p.pieces.map(x => ({ chemin: x.chemin, sha: x.sha })));
            if (!liste[j].tel) neufs.fiches[k] = Object.assign({ nom: String(f.name || "").replace(/\.[^.]+$/, "").trim() || undefined, ajoute: Math.round(Date.now() / 1000), dim: p.dim, duree: p.duree }, liste[j].fiche);
            if (p.avis) r.avis.push(`${f.name} : ${p.avis}`);
            faits.push([k, p.pieces, j]);
          } catch (e) { r.rates.push({ nom: f.name || "fichier", raison: e.message }); if (e.code === 401 || e.code === 403 || e.code === 404 || e.message === "pas de connexion") { liste.slice(j + 1).forEach(x => r.rates.push({ nom: x.fichier.name, raison: e.message })); i = liste.length; break; } }
        }
        if (!faits.length) continue;
        envol = ecart; ecart = vide();
        try {
          base = await insiste(() => pousse({ plus, gestes: cumule(envol, neufs), message: (faits.length > 1 ? faits.length + " fichiers ajoutés" : "Fichier ajouté") + " depuis l'éditeur" + (o.suite || i + PAQUET < liste.length ? " [skip ci]" : "") }));
          envol = null;
          const rec = lit(RECENTS) || {};
          faits.forEach(([k, pieces, j]) => { r.cles.push(k); r.par[j] = k; pieces.forEach(x => { const [d, n] = x.chemin.split("/"); if (!disque) { imports[n] = URL.createObjectURL(x.blob); rec[x.chemin] = Date.now(); } if (!site[d].includes(n)) site[d].push(n); poids[x.chemin] = x.blob.size; }); });
          if (!disque) note(RECENTS, rec);
        } catch (e) { ecart = cumule(envol, ecart); envol = null; faits.forEach(([k]) => r.rates.push({ nom: (neufs.fiches[k] || {}).nom || k, raison: e.message })); }
        garde(); avise();
      }
      return r;
    });
  }
  function effacable(m) {             // seulement ce qu'on a ajouté depuis l'appli et qui ne sert nulle part : le reste casserait des pages
    if (m.origine) return "il fait partie du site d'origine : ses pages le demandent en se fabriquant";
    const l = emplois(m); if (!l.length) return "";
    const n = [...new Set(l.map(x => x.titre))]; return `il sert encore (${n.slice(0, 3).join(", ")}${n.length > 3 ? "…" : ""})`;
  }
  function efface(liste) {            // pour de bon, chez GitHub
    if (!peut()) return Promise.reject(Object.assign(new Error("relier d'abord l'appli au site"), { cle: true }));
    return aSonTour(async () => {
      const gestes = { dossiers: {}, fiches: {} }, moins = [];
      liste.forEach(m => { gestes.fiches[m.k] = null; m.fichiers.forEach(n => moins.push(`${m.d}/${n}`)); });
      envol = ecart; ecart = vide();
      try { base = await insiste(() => pousse({ moins, gestes: cumule(envol, gestes), message: (liste.length > 1 ? liste.length + " fichiers supprimés" : "Fichier supprimé") + " depuis l'éditeur" })); envol = null; }
      catch (e) { ecart = cumule(envol, ecart); envol = null; garde(); avise(); throw e; }
      const rec = lit(RECENTS) || {};
      moins.forEach(c => { const [d, n] = c.split("/"); site[d] = site[d].filter(x => x !== n); delete imports[n]; delete rec[c]; });
      note(RECENTS, Object.keys(rec).length ? rec : null); pileR.length = avenirR.length = 0;      // on n'annule plus par-dessus un fichier disparu
      garde(); avise();
    });
  }

  return {
    charge, recents, rafraichit, medias: () => medias().liste, media: k => medias().par.get(k), dossiers: () => medias().dossiers, sousDossiers, dedans, cheminDossier, emplois, titrePage: u => infos.pages[u] || "",
    deSrc: src => { const m = /(photos|videos|fichiers)\/([^/?#]+)$/.exec(src || ""); if (!m) return null; return medias().par.get(`${m[1]}/${LARGEURS.test(m[2]) ? m[2].replace(LARGEURS, ".$2") : m[2]}`) || null; },
    change, annule: () => rejoue(pileR, avenirR, "avant"), refait: () => rejoue(avenirR, pileR, "apres"), idDossier, nouveauDossier, retireDossier, deplace, importe, efface, effacable,
    ecoute: f => { ecoutes.add(f); return () => ecoutes.delete(f); }, enregistre, nu, extDe, sorteDe, accepte: ext => PERMIS.split(" ").includes(ext), taille: taille_,
    peut, televerse, etat: () => ({ clef: peut(), attend: plein_(ecart) || !!envol, part: !!envol, erreur }),
  };
})();
