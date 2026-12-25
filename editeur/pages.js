/* Origami Atelier : les pages du site. Créer une page (vierge, ou avec l'en-tête et le pied de page de la version),
   régler son titre et sa description, la dupliquer, la supprimer ; choisir les polices du site.
   La fiche d'une page est rangée dans son entrée de mise-en-page.json :
   pages["<version>/<page>"].page = { cree, nom, titre, desc, image, cache } (cree : "vide" ou "gabarit", et nom, seulement pour une page créée ici) ;
   celle du site dans pages["<version>/*"].page = { polices: [{ n, q }] }.
   mep.py écrit le fichier d'une page créée (cree_pages) et pose le titre, la description, l'image de partage et les polices (regle_page).
   Une page créée s'ouvre ici dans une page de départ (_vierge.html ou _gabarit.html), fabriquée pour chaque version :
   elle se compose donc tout de suite, avant même que le site soit refabriqué. */
"use strict";
/* Les polices proposées : celles de Google Fonts, avec les graisses à demander (vérifiées une à une). */
const POLICES = [["Abril Fatface", ""], ["Alfa Slab One", ""], ["Amatic SC", "wght@400;700"], ["Anton", ""], ["Archivo Black", ""], ["Bangers", ""], ["Barlow", "ital,wght@0,300;0,400;0,500;0,600;0,700;1,400"],
  ["Barlow Condensed", "ital,wght@0,300;0,400;0,500;0,600;0,700;1,400"], ["Bebas Neue", ""], ["Bodoni Moda", "ital,wght@0,400..900;1,400..900"], ["Bungee", ""], ["Bungee Shade", ""], ["Cabin Sketch", "wght@400;700"],
  ["Caveat", "wght@400..700"], ["Chelsea Market", ""], ["Cinzel", "wght@400..900"], ["Cormorant Garamond", "ital,wght@0,300..700;1,300..700"], ["Courier Prime", "ital,wght@0,400;0,700;1,400"], ["Dancing Script", "wght@400..700"],
  ["DM Sans", "ital,wght@0,100..1000;1,100..1000"], ["DM Serif Display", "ital@0;1"], ["EB Garamond", "ital,wght@0,400..800;1,400..800"], ["Fraunces", "ital,wght@0,100..900;1,100..900"], ["Fredericka the Great", ""], ["Gloock", ""],
  ["IBM Plex Mono", "ital,wght@0,400;0,600;1,400"], ["Indie Flower", ""], ["Inspiration", ""], ["Inter", "ital,wght@0,100..900;1,100..900"], ["Josefin Sans", "ital,wght@0,100..700;1,100..700"], ["Jost", "ital,wght@0,100..900;1,100..900"],
  ["Libre Baskerville", "ital,wght@0,400;0,700;1,400"], ["Lobster", ""], ["Londrina Sketch", ""], ["Lora", "ital,wght@0,400..700;1,400..700"], ["Monoton", ""], ["Montserrat", "ital,wght@0,100..900;1,100..900"], ["Oswald", "wght@200..700"],
  ["Pacifico", ""], ["Permanent Marker", ""], ["Playfair Display", "ital,wght@0,400..900;1,400..900"], ["Poppins", "ital,wght@0,300;0,400;0,500;0,600;0,700;1,400"], ["Raleway", "ital,wght@0,100..900;1,100..900"], ["Righteous", ""],
  ["Rock Salt", ""], ["Rubik Mono One", ""], ["Rye", ""], ["Shadows Into Light", ""], ["Space Grotesk", "wght@300..700"], ["Space Mono", "ital,wght@0,400;0,700;1,400"], ["Special Elite", ""], ["Syne", "wght@400..800"],
  ["Unbounded", "wght@200..900"], ["Work Sans", "ital,wght@0,100..900;1,100..900"]];
const adressePolice = p => "https://fonts.googleapis.com/css2?family=" + p.n.replace(/[^A-Za-z0-9 ]/g, "").trim().replace(/ /g, "+") + (p.q ? ":" + p.q.replace(/[^a-z0-9,;@.]/g, "") : "") + "&display=swap";      // la même que dans mep.py

const versionOuverte = () => site.versions.find(v => v.nom === version) || { pages: [], creees: [] };
const fichePage = f => (store.pages[`${version}/${f}`] || {}).page || null;
const estCreee = f => !!(fichePage(f) || {}).cree;
function pagesVersion() {             // les pages de la version : celles de son gabarit, puis celles créées ici (même pas encore fabriquées)
  const v = versionOuverte(), faites = new Set(v.creees || []);
  const r = v.pages.filter(p => p !== "404.html" && (!faites.has(p) || estCreee(p)));      // une page créée puis supprimée ici quitte la liste sans attendre la prochaine fabrication
  if (r.includes("index.html")) r.unshift(r.splice(r.indexOf("index.html"), 1)[0]);      // l'accueil d'abord
  Object.keys(store.pages).forEach(k => { const i = k.indexOf("/"), f = k.slice(i + 1); if (k.slice(0, i) === version && f !== "*" && estCreee(f) && !r.includes(f)) r.push(f); });
  return r;
}
const nomPage = f => (fichePage(f) || {}).nom || (f === "index.html" ? "Accueil" : f.replace(/\.html$/, "").replace(/[-_]+/g, " ").replace(/^./, c => c.toUpperCase()));
function coquePage(f) {               // la page de départ dans laquelle une page créée ici s'ouvre (rien pour une page du gabarit)
  const p = fichePage(f);
  return p && p.cree ? (p.cree === "gabarit" && versionOuverte().gabarit ? "_gabarit.html" : "_vierge.html") : null;
}
function noteBrouillon() {            // garde sur cet ordinateur ce qui n'est pas encore enregistré
  if (jadis) return;                  // rien ne s'écrit pendant qu'on regarde un enregistrement d'avant (historique.js)
  const b = {}; sales.forEach(k => b[k] = store.pages[k] || null);
  try { sales.size ? localStorage.setItem(BROUILLON, JSON.stringify(b)) : localStorage.removeItem(BROUILLON); } catch (e) {}
  etat();
}
function marque(k) {                  // l'entrée k vient de changer hors de la page ouverte : à enregistrer (ou plus, si elle est revenue à ce qui est enregistré)
  if (jadis) return;
  if (JSON.stringify(store.pages[k] || null) === (base[k] || "null")) sales.delete(k); else sales.add(k);
  noteBrouillon();
}
function ficheDe(k, creer) {          // la fiche d'une entrée (une page, ou "<version>/*" pour le site), créée au besoin
  let e = store.pages[k];
  if (!e && creer) e = store.pages[k] = { el: {}, aj: [], out: compile({}, [], {}, []) };
  if (e && !e.page && creer) { const out = e.out; delete e.out; e.page = {}; e.out = out; }      // « page » se range avant « out », comme le fait range()
  return e ? e.page || null : null;
}
function nettoie(k) {                 // une fiche vidée disparaît ; une entrée qui n'a plus rien aussi
  const e = store.pages[k]; if (!e) return;
  if (e.page) for (const x in e.page) if (!plein(e.page[x])) delete e.page[x];
  if (e.page && !Object.keys(e.page).length) delete e.page;
  if (!e.page && !Object.keys(e.el || {}).length && !(e.aj || []).length && !e.ord && !(e.sec || []).length) delete store.pages[k];
}
const adresseDe = n => (n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\.html?$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "page") + ".html";
const adresseLibre = (f, sauf) => f === sauf || (!pagesVersion().includes(f) && !versionOuverte().pages.includes(f) && !/^_/.test(f));
function adresseNeuve(nom, sauf) {    // l'adresse d'une page d'après son nom, numérotée si elle est déjà prise
  let f = adresseDe(nom || "page"), i = 2;
  while (!adresseLibre(f, sauf)) f = f.replace(/(-\d+)?\.html$/, "-" + i++ + ".html");
  return f;
}

/* ---------- polices du site ---------- */
const policesSite = () => ((store.pages[clePartout()] || {}).page || {}).polices || [];
function posePolices() {              // les polices choisies arrivent dans la page ouverte (sur le site, c'est mep.py qui pose les mêmes feuilles)
  if (!doc) return;
  const voulues = policesSite().map(adressePolice), la = () => [].slice.call(doc.querySelectorAll("link[data-mep-police]"));
  la().forEach(l => { if (!voulues.includes(l.getAttribute("href"))) l.remove(); });
  voulues.forEach(u => {
    if (la().some(l => l.getAttribute("href") === u)) return;
    const l = doc.createElement("link"); l.rel = "stylesheet"; l.setAttribute("href", u); l.setAttribute("data-mep-police", "");
    l.onload = () => { if (doc && doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => { if (!enTexte) peint(); }); };      // la liste « Police » du volet de droite les propose dès qu'elles sont là
    doc.head.appendChild(l);
  });
}

/* ---------- la fenêtre « Pages » ---------- */
function ouvrePage(f) { finTexte(); if (doc) range(); page = f; listes(); ouvre(); }
function fenetrePages() {
  finTexte(); if (doc) range();
  const v = versionOuverte(), liste = pagesVersion(), pol = policesSite();
  dlg.innerHTML = `<h3>Pages · ${esc(v.titre || version)}</h3>
    <div class="pages">${liste.map(f => `<div class="pg${f === page ? " on" : ""}" data-f="${esc(f)}"><div><b>${esc(nomPage(f))}</b><small>${esc(f)}${estCreee(f) ? " · créée ici" : ""}${(fichePage(f) || {}).cache ? " · cachée à Google" : ""}</small></div>
      <button data-a="ouvrir">Ouvrir</button><button data-a="regler" title="Nom, titre, description, image de partage">Régler</button>${estCreee(f) ? `<button data-a="copier" title="Une nouvelle page avec le même contenu">Dupliquer</button><button data-a="retirer" title="Supprimer cette page">🗑</button>` : ""}</div>`).join("")}</div>
    <div class="outils"><button data-neuve class="fort">＋ Nouvelle page</button></div>
    <h3>Polices du site</h3>
    <p class="petit">En plus de celles de la version. Elles paraissent ensuite dans la liste « Police » du volet de droite, sur toutes les pages.</p>
    <div class="fil">${pol.map((p, i) => `<button data-sans="${i}" title="Retirer cette police du site">${esc(p.n)} ✕</button>`).join("") || `<span class="petit">Aucune police ajoutée pour l'instant.</span>`}</div>
    <div class="rang"><label>Ajouter</label><div class="duo"><select data-police><option value="">Choisir une police…</option>${POLICES.filter(x => !pol.some(p => p.n === x[0])).map(x => `<option>${esc(x[0])}</option>`).join("")}</select></div></div>
    <div class="pied"><button data-x>Fermer</button></div>`;
  $("[data-x]", dlg).onclick = fermeDlg;
  $("[data-neuve]", dlg).onclick = () => fenetreNouvelle();
  dlg.querySelectorAll(".pg button").forEach(b => b.onclick = () => {
    const f = b.closest(".pg").dataset.f, a = b.dataset.a;
    if (a === "ouvrir") { fermeDlg(); ouvrePage(f); }
    if (a === "regler") fenetreReglages(f);
    if (a === "copier") fenetreNouvelle(f);
    if (a === "retirer") retirePage(f);
  });
  const change = fn => { const k = clePartout(), p = ficheDe(k, true); p.polices = p.polices || []; fn(p.polices); nettoie(k); marque(k); posePolices(); fenetrePages(); };
  dlg.querySelectorAll("[data-sans]").forEach(b => b.onclick = () => change(l => l.splice(+b.dataset.sans, 1)));
  $("[data-police]", dlg).onchange = ev => { const x = POLICES.find(y => y[0] === ev.target.value); if (x) change(l => l.push(x[1] ? { n: x[0], q: x[1] } : { n: x[0] })); };
  if (!dlg.hasAttribute("open")) ouvreDlg();
}
function fenetreReglages(f, saisi) {  // la fiche d'une page : son nom, son adresse, et ce que montrent l'onglet du navigateur, Google et les partages
  const p = saisi || Object.assign({ adresse: f }, fichePage(f) || {}), cree = estCreee(f), k = `${version}/${f}`;
  dlg.innerHTML = `<h3>Régler la page « ${esc(nomPage(f))} »</h3>
    ${cree ? `<div class="rang"><label>Nom</label><div class="duo"><input type="text" data-c="nom" value="${esc(p.nom || "")}" placeholder="Ateliers"></div></div>
    <div class="rang"><label>Adresse</label><div class="duo"><input type="text" data-c="adresse" value="${esc(p.adresse)}"></div></div>
    <p class="petit">Le nom sert dans l'appli et dans les menus. L'adresse est celle que voient les visiteurs : si elle change, les liens posés dans l'appli suivent.</p>` : `<p class="petit">Adresse de la page : <b>${esc(f)}</b></p>`}
    <div class="rang"><label>Titre</label><div class="duo"><input type="text" data-c="titre" value="${esc(p.titre || "")}" placeholder="${cree ? "le nom de la page" : "celui du gabarit"}"></div></div>
    <p class="petit">Ce que montrent l'onglet du navigateur et Google.</p>
    <div class="rang seul"><label>Description</label></div><textarea data-c="desc" rows="3" placeholder="${cree ? "Une ou deux phrases qui disent ce qu'on trouve sur la page." : "celle du gabarit"}">${esc(p.desc || "")}</textarea>
    <p class="petit">Google la montre sous le titre, les réseaux quand on partage la page.</p>
    <div class="rang"><label>Image de partage</label><div class="duo">${p.image ? `<img class="mini" src="${esc(p.image)}" alt="">` : `<span class="petit">${cree ? "aucune" : "celle du gabarit"}</span>`}<button data-image>Choisir…</button>${p.image ? `<button data-sans-image>Retirer</button>` : ""}</div></div>
    <div class="rang seul"><label><input type="checkbox" data-c="cache"${p.cache ? " checked" : ""}> Ne pas montrer cette page dans Google</label></div>
    <div class="pied"><button data-retour>Retour</button><button class="fort" data-ok>Valider</button></div>`;
  const lu = () => { dlg.querySelectorAll("[data-c]").forEach(c => p[c.dataset.c] = c.type === "checkbox" ? c.checked : c.value.trim()); return p; };
  $("[data-retour]", dlg).onclick = fenetrePages;
  $("[data-image]", dlg).onclick = () => { lu(); choisirPhoto(src => { p.image = src; fenetreReglages(f, p); ouvreDlg(); }); };
  if ($("[data-sans-image]", dlg)) $("[data-sans-image]", dlg).onclick = () => { lu(); delete p.image; fenetreReglages(f, p); };
  $("[data-ok]", dlg).onclick = () => {
    lu();
    const fiche = ficheDe(k, true);
    ["nom", "titre", "desc", "image", "cache"].forEach(c => { if (plein(p[c]) && (cree || c !== "nom")) fiche[c] = p[c]; else delete fiche[c]; });
    if (cree && !fiche.nom) fiche.nom = nomPage(f);
    nettoie(k); marque(k);
    const g = cree && p.adresse && adresseDe(p.adresse) !== f ? adresseNeuve(p.adresse, f) : f;
    if (g !== f) renommePage(f, g);
    listes(); fenetrePages();
  };
}
function renommePage(f, g) {          // change l'adresse d'une page créée ; les liens posés dans l'appli (menus, boutons, images…) suivent, sur toutes les pages
  const v = version + "/", motif = new RegExp('"' + f.replace(/[.]/g, "\\.") + '(["#?])', "g");
  let relire = false;
  store.pages[v + g] = store.pages[v + f]; delete store.pages[v + f]; marque(v + f); marque(v + g);
  if (page === f) page = g;
  Object.keys(store.pages).forEach(k => {
    if (k.indexOf(v)) return;
    const e = store.pages[k], avant = JSON.stringify([e.el || {}, e.aj || []]), apres = avant.replace(motif, '"' + g + "$1");
    if (apres === avant) return;
    [e.el, e.aj] = JSON.parse(apres); e.out = compile(e.el, e.aj, e.ord, e.sec); marque(k);
    if (k === cle() || k === clePartout()) relire = true;
  });
  listes(); if (relire) ouvre();      // la page ouverte n'est relue que si ses liens ont changé
}
function fenetreNouvelle(source) {    // source : la page créée ici à dupliquer (sinon une page neuve)
  const v = versionOuverte();
  dlg.innerHTML = `<h3>${source ? `Dupliquer « ${esc(nomPage(source))} »` : "Nouvelle page"}</h3>
    <div class="rang"><label>Nom</label><div class="duo"><input type="text" data-nom placeholder="Ateliers" value="${source ? esc(nomPage(source) + " (copie)") : ""}"></div></div>
    <p class="petit">Adresse de la page : <b data-adresse></b></p>
    ${source ? "" : `<div class="rang seul"><label><input type="radio" name="modele" value="vide" checked> Page vierge : tout se compose ici, section par section</label></div>
    ${v.gabarit ? `<div class="rang seul"><label><input type="radio" name="modele" value="gabarit"> Avec l'en-tête et le pied de page de cette version du site</label></div>` : ""}`}
    <div class="pied"><button data-retour>Retour</button><button class="fort" data-ok>Créer la page</button></div>`;
  const nom = $("[data-nom]", dlg), adresse = $("[data-adresse]", dlg);
  nom.oninput = () => { adresse.textContent = adresseNeuve(nom.value); }; nom.oninput();
  $("[data-retour]", dlg).onclick = fenetrePages;
  $("[data-ok]", dlg).onclick = () => {
    const f = adresseNeuve(nom.value), k = `${version}/${f}`, n = nom.value.trim() || "Nouvelle page", choix = dlg.querySelector('input[name="modele"]:checked');
    if (source) {
      const e = copie(store.pages[`${version}/${source}`]), out = e.out;
      delete e.out; e.page = Object.assign({}, e.page, { nom: n }); delete e.page.titre; e.out = out; store.pages[k] = e;
    } else Object.assign(ficheDe(k, true), { cree: choix ? choix.value : "vide", nom: n });
    marque(k); fermeDlg(); ouvrePage(f);
    dit(`Page « ${n} » créée. Elle sera en ligne après « Enregistrer ».`);
  };
  setTimeout(() => nom.focus(), 30);
}
function retirePage(f) {
  const k = `${version}/${f}`, e = store.pages[k] || {}, n = (e.aj || []).length;
  if (!confirm(`Supprimer la page « ${nomPage(f)} »${n ? ` et ses ${n} objet${n > 1 ? "s" : ""}` : ""} ? Cela ne s'annule pas avec ⌘Z.`)) return;
  delete store.pages[k]; marque(k);
  if (f === page) { fermeDlg(); page = "index.html"; listes(); ouvre(); } else { listes(); fenetrePages(); }
}
