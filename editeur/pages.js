/* Origami Atelier : les pages du site. Créer une page (vierge, avec l'en-tête et le pied de page de la version, ou copie d'une autre),
   la renommer, régler son titre et sa description, la dupliquer, la supprimer ; ranger les pages (ordre, sous-pages, pages hors du menu) :
   les menus du site suivent ; choisir les polices du site. Tout se fait dans la fenêtre « Pages », qu'on garde de côté (flottant.js).
   La fiche d'une page est rangée dans son entrée de mise-en-page.json :
   pages["<version>/<page>"].page = { cree, de, nom, titre, desc, image, cache, retiree, et ce que règle plus-page.js } (cree : "vide", "gabarit" ou "copie" (de : la page copiée),
   pour une page créée ici ; retiree : une page du gabarit supprimée ici, avec la place qu'elle avait dans le plan) ;
   celle du site dans pages["<version>/*"].page = { polices: [{ n }] (voir polices.js), plan: [...] } (le plan : voir plus bas).
   mep.py écrit le fichier d'une page créée (cree_pages), ôte du vrai site ceux des pages retirées (retire_pages) et pose le titre, la description,
   l'image de partage et les polices (regle_page). Une page créée s'ouvre ici dans une page de départ (_vierge.html, _gabarit.html, ou la page
   qu'elle copie), fabriquée pour chaque version : elle se compose donc tout de suite, avant même que le site soit refabriqué. */
"use strict";
const versionOuverte = () => site.versions.find(v => v.nom === version) || { pages: [], creees: [] };
const fichePage = f => (store.pages[`${version}/${f}`] || {}).page || null;
const estCreee = f => !!(fichePage(f) || {}).cree;
const estRetiree = f => !!(fichePage(f) || {}).retiree;
const ERREUR = "404.html";             // la page d'erreur : elle se règle comme une autre, mais n'est jamais dans le plan ni dans les menus
function pagesGabarit() {             // les pages que le gabarit de la version fabrique (retirées ici ou non), l'accueil d'abord
  const v = versionOuverte(), cr = new Set(v.creees || []), r = v.pages.filter(p => p !== ERREUR && !cr.has(p));
  if (r.includes("index.html")) r.unshift(r.splice(r.indexOf("index.html"), 1)[0]);
  return r;
}
function pagesExistantes() {          // les pages de la version, sans ordre voulu : celles de son gabarit qui n'ont pas été retirées, puis celles créées ici (même pas encore fabriquées)
  const v = versionOuverte(), faites = new Set(v.creees || []);
  const r = v.pages.filter(p => p !== ERREUR && (!faites.has(p) || estCreee(p)) && !estRetiree(p));      // une page créée puis supprimée ici quitte la liste sans attendre la prochaine fabrication
  if (r.includes("index.html")) r.unshift(r.splice(r.indexOf("index.html"), 1)[0]);
  Object.keys(store.pages).forEach(k => { const i = k.indexOf("/"), f = k.slice(i + 1); if (k.slice(0, i) === version && f !== "*" && estCreee(f) && !r.includes(f)) r.push(f); });
  return r;
}
function pagesVersion() {             // les pages de la version dans l'ordre du plan (une page et ses sous-pages à la suite), puis la page d'erreur
  const r = [];
  planSite().forEach(x => { if (x.f) r.push(x.f); (x.sous || []).forEach(y => { if (y.f) r.push(y.f); }); });
  if (versionOuverte().pages.includes(ERREUR)) r.push(ERREUR);
  return r;
}
function nomsGabarit() {              // le nom que le menu du gabarit donne à chaque page
  const n = {}, lit = x => { if (x.f && x.l && !n[x.f]) n[x.f] = x.l; (x.sous || []).forEach(lit); };
  (versionOuverte().menu || []).forEach(lit);
  return n;
}
const nomParDefaut = f => nomsGabarit()[f] || (f === "index.html" ? "Accueil" : f === ERREUR ? "Page introuvable (404)" : f.replace(/\.html$/, "").replace(/[-_]+/g, " ").replace(/^./, c => c.toUpperCase()));
const nomPage = f => (fichePage(f) || {}).nom || nomParDefaut(f);
function coquePage(f) {               // la page de départ dans laquelle une page créée ici s'ouvre (rien pour une page du gabarit)
  const p = fichePage(f), v = versionOuverte();
  if (!p || !p.cree) return null;
  if (p.cree === "copie" && p.de && p.de !== f && v.pages.includes(p.de) && !(v.creees || []).includes(p.de)) return p.de;
  return p.cree === "gabarit" && v.gabarit ? "_gabarit.html" : "_vierge.html";
}

/* ---------- le plan du site : l'ordre des pages, leurs sous-pages, ce que montrent les menus ---------- */
/* Rangé dans la fiche du site, pages["<version>/*"].page.plan = [{ f } (une page) ou { l, href, n } (un lien libre du menu, n : dans un nouvel
   onglet ; sans href : un simple titre de sous-menu), avec hors: 1 (pas dans les menus ; pour une entrée de premier niveau, ses sous-pages non
   plus) et sous: [pareil, sans sous]]. Il n'y est que s'il diffère de celui du gabarit, ou si une page du gabarit a été renommée ou retirée :
   tant qu'il n'y est pas, les pages fabriquées gardent leurs menus tels quels (out.menu absent).
   Celui du gabarit vient du menu de la version (site.versions[i].menu, lu par mep.py dans sa page d'accueil), suivi des pages que ce menu ne
   montre pas. Une version sans menu (la version « vierge ») n'a qu'un ordre de pages : rien n'y est « hors du menu ». */
const sansMenu = () => !(versionOuverte().menu || []).length;
function planGabarit() {
  const tout = pagesGabarit(), vues = new Set(), plan = [];
  const entre = x => {
    if (x.f) { if (!tout.includes(x.f) || vues.has(x.f)) return null; vues.add(x.f); return { f: x.f }; }
    return x.l ? (x.href ? { l: x.l, href: x.href } : { l: x.l }) : null;
  };
  (versionOuverte().menu || []).forEach(x => {
    const e = entre(x), sous = (x.sous || []).map(entre).filter(Boolean);
    if (!e) { plan.push(...sous); return; }
    if (sous.length) e.sous = sous;
    plan.push(e);
  });
  tout.forEach(f => { if (vues.has(f)) return; const x = sansMenu() ? { f } : { f, hors: 1 }; if (f === "index.html") plan.unshift(x); else plan.push(x); });      // l'accueil, quand le menu du gabarit n'y mène pas (le logo s'en charge), reste en tête de liste
  return plan;
}
function accordePlan(plan) {          // met un plan d'accord avec les pages qui existent : sans les pages supprimées ou retirées, avec celles qu'il ne connaît pas (hors du menu, à la fin)
  const tout = pagesExistantes(), vues = new Set(), r = [];
  const bon = x => { if (!x.f) return !!x.l; if (!tout.includes(x.f) || vues.has(x.f)) return false; vues.add(x.f); return true; };
  copie(Array.isArray(plan) ? { p: plan } : { p: [] }).p.forEach(x => {
    if (!x || typeof x !== "object") return;
    const ok = bon(x), sous = (Array.isArray(x.sous) ? x.sous : []).filter(y => y && typeof y === "object" && bon(y)).map(y => { delete y.sous; return y; });
    delete x.sous;
    if (!ok) { r.push(...sous); return; }
    if (sous.length) x.sous = sous;
    r.push(x);
  });
  tout.forEach(f => { if (!vues.has(f)) r.push(sansMenu() ? { f } : { f, hors: 1 }); });
  return r;
}
const planGarde = () => ((store.pages[clePartout()] || {}).page || {}).plan || null;
const planSite = () => accordePlan(planGarde() || planGabarit());
function fixePlan(plan) {             // range le plan (ou l'oublie, s'il est redevenu celui du gabarit) et ce que les pages fabriquées doivent en savoir
  const k = clePartout(), net = x => { const y = {}; ["f", "l", "href"].forEach(c => { if (x[c]) y[c] = String(x[c]); }); if (x.n && !x.f) y.n = 1; if (x.hors) y.hors = 1; return y; };
  const propre = accordePlan(plan).map(x => { const y = net(x); if (x.sous && x.sous.length) y.sous = x.sous.map(net); return y; });
  const tenu = pagesGabarit().some(f => { const p = fichePage(f) || {}; return p.nom || p.retiree; });
  const premier = !planGarde(), fiche = ficheDe(k, true);
  if (!tenu && JSON.stringify(propre) === JSON.stringify(accordePlan(planGabarit()))) delete fiche.plan; else fiche.plan = propre;
  if (premier && fiche.plan) migreClesMenu();      // les réglages déjà faits sur des liens de menu se repèrent désormais par leur adresse dans toutes les pages (editeur.js)
  const e = store.pages[k]; e.out = sortie(k, e);
  nettoie(k); marque(k);
}
function menuSorti() {                // ce que les pages fabriquées doivent savoir du plan (out.menu, lu par mepMenu dans applique.js) ; rien tant que le plan n'est pas rangé
  if (!planGarde() || sansMenu()) return null;
  const gab = pagesGabarit(), noms = nomsGabarit(), plan = [], sans = [], otees = gab.filter(estRetiree);
  const entree = x => x.f ? (estCreee(x.f) || ((fichePage(x.f) || {}).nom && fichePage(x.f).nom !== noms[x.f]) ? { f: x.f, l: nomPage(x.f) } : { f: x.f }) : Object.assign({ l: x.l }, x.href ? { href: x.href } : {}, x.n ? { n: 1 } : {});
  const cache = y => { if (y.f && gab.includes(y.f) && !sans.includes(y.f)) sans.push(y.f); };
  planSite().forEach(x => {
    if (x.hors) { cache(x); (x.sous || []).forEach(cache); return; }
    const e = entree(x), sous = [];
    (x.sous || []).forEach(y => { if (y.hors) cache(y); else sous.push(entree(y)); });
    if (sous.length) e.sous = sous;
    plan.push(e);
  });
  const m = { plan };
  if (sans.length) m.sans = sans;      // les pages du gabarit qu'on ne montre plus dans les menus
  if (otees.length) m.otees = otees;   // celles qui ont quitté le site : plus aucun menu n'y mène
  return m;
}
function sortie(k, e) {               // ce qu'une entrée donne aux pages fabriquées : ses réglages traduits et, pour l'entrée du site, le plan des menus
  const out = porteeUnique(k) ? compile(e.el || {}, e.aj || [], e.ord, e.sec, e.cop) : sortieCommune(k, e);      // l'entrée commune laisse à part ce qu'une page peut avoir à elle (portee.js)
  if (porteeUnique(k) && (e.el || {}).body) out.propres = porteeRubs(e.el.body);      // les rubriques de « Toute la page » que cette page ne suit pas
  if (k === clePartout()) { const m = menuSorti(); if (m) out.menu = m; }
  else if (e.out && e.out.menu && k.slice(-2) === "/*") out.menu = e.out.menu;      // l'entrée du site d'une autre version que celle ouverte : son plan ne se recalcule pas d'ici
  return out;
}
function apresPlan() {                // le plan, un nom ou la liste des pages vient de changer : les menus de la page ouverte, les listes et la fenêtre « Pages » suivent
  listes();
  if (doc) { rendu(); if (sel && !trouve(sel)) choisit(null); else peint(); }
}
function menuAJour() { fixePlan(planSite()); apresPlan(); }      // après un nom changé, une page créée, supprimée, retirée ou rétablie
function placePlan(plan, f) {         // où est la page f dans un plan : { i, j } (j : parmi les sous-pages de l'entrée i)
  for (let i = 0; i < plan.length; i++) {
    if (plan[i].f === f) return { i };
    const j = (plan[i].sous || []).findIndex(y => y.f === f);
    if (j >= 0) return { i, j };
  }
  return null;
}
function noteBrouillon() {            // garde sur cet ordinateur ce qui n'est pas encore enregistré
  if (jadis) return;                  // rien ne s'écrit pendant qu'on regarde un enregistrement d'avant (historique.js)
  const b = {}; sales.forEach(k => b[k] = store.pages[k] || null);
  try { sales.size ? localStorage.setItem(BROUILLON, JSON.stringify(b)) : localStorage.removeItem(BROUILLON); } catch (e) {}
  etat();
}
function marque(...cles) {            // ces entrées viennent de changer hors de la page ouverte : à enregistrer (ou plus, si elles sont revenues à ce qui est enregistré), et à pouvoir annuler (fil.js)
  if (jadis) return;
  cles.forEach(k => { if (JSON.stringify(store.pages[k] || null) === (base[k] || "null")) sales.delete(k); else sales.add(k); Fil.marque(k); });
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
  if (!e.page && !Object.keys(e.el || {}).length && !(e.aj || []).length && !e.ord && !(e.sec || []).length && !(e.cop || []).length) delete store.pages[k];
}
const adresseDe = n => (n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\.html?$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "page") + ".html";
const adresseLibre = (f, sauf) => f === sauf || (!pagesVersion().includes(f) && !versionOuverte().pages.includes(f) && !/^_/.test(f));
function adresseNeuve(nom, sauf) {    // l'adresse d'une page d'après son nom, numérotée si elle est déjà prise
  let f = adresseDe(nom || "page"), i = 2;
  while (!adresseLibre(f, sauf)) f = f.replace(/(-\d+)?\.html$/, "-" + i++ + ".html");
  return f;
}

/* ---------- la fenêtre « Pages » ---------- */
/* Une fenêtre de l'appli qu'on garde de côté (ATELIER_FENETRE, flottant.js) : le plan du site en arbre, dans l'ordre des menus. Une ligne se glisse
   par sa prise (vers la droite : elle devient une sous-page), se renomme d'un double-clic, s'ouvre d'un clic ; l'œil la sort des menus ; une petite page
   montre et change ce qu'elle a en haut et en bas (entetes.js) ; « ⋯ » donne
   le reste (dupliquer, monter, descendre, supprimer…). Dessous : la page d'erreur, les pages retirées, les fenêtres surgissantes de la version,
   les polices du site. Tout ce qui s'y fait passe par fixePlan ou par la fiche d'une page (marque), et s'annule avec ⌘Z comme le reste (fil.js). */
function ouvrePage(f) { finTexte(); if (doc) range(); page = f; listes(); ouvre(); }
let racinePages = null, gestePages = false, clicNom = 0, fenAttendue = null;      // fenAttendue : la fenêtre surgissante à ouvrir, une fois sa page affichée
const entreePlan = (plan, i, j) => { const x = plan[i]; return (j == null ? x : x && x.sous ? x.sous[j] : null) || null; };
const nomEntree = x => x.f ? nomPage(x.f) : x.l;
async function fenetrePages() {       // ouvre la fenêtre « Pages », ou la ramène devant
  finTexte(); if (doc) range();
  const r = await window.ATELIER_FENETRE("pages", "Pages", 390, 640);
  if (!r) return;
  if (racinePages !== r) {
    racinePages = r; r.classList.add("pgs"); branchePages(r);
    r.addEventListener("atelier-ferme", () => { if (racinePages === r) racinePages = null; }, { once: true });
  }
  peintPages();
}
function fenetresSite() {             // les fenêtres surgissantes de la version : [{ f (sa page, ou "*" : toutes), id, nom }]
  const r = [], v = version + "/", de = (f, secs, el) => (secs || []).forEach(x => { if (x.fen) r.push({ f: x.partout ? "*" : f, id: x.id, nom: ((el || {})[cleSection(x)] || {}).alias || "Fenêtre" }); });
  de(page, P.sec, P.el);              // la page ouverte et ce qui est commun à toutes : telles qu'on les voit
  Object.keys(store.pages).forEach(k => { const f = k.slice(v.length); if (!k.indexOf(v) && f !== "*" && f !== page) de(f, store.pages[k].sec, store.pages[k].el); });
  return r;
}
function peintPages() {
  const R = racinePages;
  if (!R || !R.isConnected || gestePages || typeof P === "undefined" || !P) return;
  const v = versionOuverte(), plan = planSite(), menus = !sansMenu(), otees = pagesGabarit().filter(estRetiree), fens = fenetresSite(), pol = policesSite(), haut = R.scrollTop;
  const bouts = f => `<button data-a="bout" title="En-tête : ${esc(Entetes.mot(Entetes.etat(f, "haut")))}. Pied de page : ${esc(Entetes.mot(Entetes.etat(f, "bas")))}. Un clic pour changer">${Entetes.vue(f)}</button>`;      // une petite page montre ce qu'elle a en haut et en bas (entetes.js)
  const ligne = (x, i, j) => {
    const sous = j != null, f = x.f, parentHors = sous && plan[i].hors, hors = menus && (x.hors || parentHors);
    const detail = f ? f + (estCreee(f) ? " · créée ici" : "") + ((fichePage(f) || {}).cache ? " · cachée à Google" : "") + ((fichePage(f) || {}).renvoi ? " · envoie vers " + fichePage(f).renvoi : "") : x.href ? x.href + (x.n ? " · nouvel onglet" : "") : "titre de sous-menu";
    return `<div class="pgs-l${sous ? " n1" : ""}${f && f === page ? " on" : ""}${hors ? " hors" : ""}" data-i="${i}" data-j="${sous ? j : ""}"${f ? ` data-f="${esc(f)}"` : ""}>
      <span class="pgs-prise" title="Glisser pour ranger. Vers la droite : la ligne devient une sous-page de celle du dessus">⠿</span>
      <button class="pgs-nom" data-a="${f ? "ouvrir" : "modifier"}" title="${f ? "Ouvrir cette page. Double-clic : la renommer" : "Modifier. Double-clic : changer le texte"}"><b>${f ? "" : x.href ? "↗ " : "▾ "}${esc(nomEntree(x))}</b><small>${esc(detail)}</small></button>
      ${menus ? `<button data-a="oeil"${parentHors ? " disabled" : ""} title="${parentHors ? "La ligne du dessus est hors du menu : celle-ci aussi" : hors ? "Hors du menu : la montrer dans le menu" : "Dans le menu : la cacher du menu (la page reste sur le site)"}">${hors ? "◌" : "●"}</button>` : ""}
      ${f ? bouts(f) + `<button data-a="regler" title="Nom, en-tête et pied de page, titre, description, image de partage">⚙</button>` : ""}<button data-a="plus" title="Dupliquer, monter, descendre, supprimer…">⋯</button></div>`;
  };
  const html = `<div class="pgs-outils"><button data-neuve class="fort" title="Une nouvelle page, vierge ou avec l'en-tête et le pied de page">＋ Page</button>${menus ? `<button data-lien title="Un lien du menu vers un autre site, un fichier, un endroit d'une page">＋ Lien</button><button data-titre title="Un titre qui ne mène nulle part et porte un sous-menu">＋ Titre</button>` : ""}<span class="pgs-version">${esc(v.titre || version)}</span></div>
    <div class="pgs-liste">${plan.map((x, i) => ligne(x, i) + (x.sous || []).map((y, j) => ligne(y, i, j)).join("")).join("")}</div>
    <p class="petit">${menus ? "L'ordre des lignes est celui des menus du site. ● : dans le menu ; ◌ : la page existe, hors du menu." : "Cette version n'a pas de menu fait d'avance : l'ordre des lignes est celui des listes de l'appli."}</p>
    ${Entetes.bilan()}
    ${v.pages.includes(ERREUR) ? `<h4>Page d'erreur</h4><div class="pgs-l${page === ERREUR ? " on" : ""}" data-f="${ERREUR}"><button class="pgs-nom" data-a="erreur" title="La page que voit un visiteur quand une adresse n'existe pas"><b>${esc(nomPage(ERREUR))}</b><small>${ERREUR}</small></button>${bouts(ERREUR)}<button data-a="regler-erreur" title="En-tête et pied de page, titre et description">⚙</button></div>` : ""}
    ${otees.length ? `<h4>Pages retirées</h4>${otees.map(f => `<div class="pgs-l hors" data-f="${esc(f)}"><button class="pgs-nom" disabled><b>${esc(nomPage(f))}</b><small>${esc(f)}</small></button><button data-a="retablir" title="La page revient sur le site, à sa place dans le plan">Rétablir</button></div>`).join("")}` : ""}
    <h4>Fenêtres surgissantes</h4>
    ${fens.map(w => `<div class="pgs-l" data-fen="${esc(w.id)}" data-f="${esc(w.f)}"><button class="pgs-nom" data-a="fen-ouvrir" title="L'ouvrir dans l'appli pour la composer"><b>❐ ${esc(w.nom)}</b><small>${w.f === "*" ? "sur toutes les pages" : "page « " + esc(nomPage(w.f)) + " »"}</small></button><button data-a="fen-copier" title="Une autre fenêtre, pareille">Dupliquer</button><button data-a="fen-retirer" title="Supprimer cette fenêtre et ce qu'elle contient">🗑</button></div>`).join("") || `<p class="petit">Aucune pour l'instant.</p>`}
    <div class="pgs-outils"><button data-a="fen-neuve" title="Une fenêtre vide sur la page ouverte ; les fenêtres toutes faites sont dans le volet « Ajouter »">＋ Fenêtre</button></div>
    <h4>Polices du site</h4>
    <p class="petit">En plus de celles de la version. Elles paraissent ensuite dans la liste « Police » du volet de droite, sur toutes les pages.</p>
    <div class="fil">${pol.map((p, i) => `<button data-sans="${i}" title="Retirer cette police du site">${esc(p.n)} ✕</button>`).join("") || `<span class="petit">Aucune police ajoutée pour l'instant.</span>`}</div>
    <div class="pgs-outils"><button data-polices title="Les polices du logiciel et les vôtres, chacune écrite avec ses lettres">Choisir ou ajouter des polices…</button></div>
    <h4>Tout le site</h4>
    <div class="pgs-outils"><button data-site title="Ce qui vaut pour toutes les pages : nom, langue, icône de l'onglet, Google et partages, contact, anciennes adresses">Réglages du site…</button><button data-passages title="Comment une page laisse la place à la suivante quand on clique sur un lien : pour tout le site, et page par page">Passages d'une page à l'autre…</button><button data-ouverture title="Ce qu'un visiteur voit un instant en arrivant, avant la page : facultatif, pour tout le site ou pour une page">Ouverture du site…</button><button data-verifie title="Ce qu'un visiteur trouverait cassé ou gênant : liens perdus, images sans description, textes qui se lisent mal ou dépassent au téléphone">Vérifier le site…</button></div>`;
  if (R.__html === html && R.firstChild) return;      // rien n'a changé : on ne repeint pas (un bouton remplacé entre l'appui et le relâchement de la souris perd son clic)
  R.__html = html; R.innerHTML = html; R.scrollTop = haut;
}
function fermeMenuPages() { if (racinePages) racinePages.querySelectorAll(".pgs-menu").forEach(m => m.remove()); }
function menuDeja(L, quoi) {          // ferme le menu ouvert ; rend « oui » si c'était celui-là : un second clic le ferme
  const m = racinePages.querySelector(".pgs-menu"), meme = !!m && m.dataset.quoi === quoi && ["i", "j", "f"].every(k => m.dataset[k] === (L.dataset[k] || ""));
  fermeMenuPages(); return meme;
}
function menuPages(L, b) {            // le menu « ⋯ » d'une ligne
  const i = +L.dataset.i, j = L.dataset.j === "" ? null : +L.dataset.j, plan = planSite(), x = entreePlan(plan, i, j);
  if (menuDeja(L, "plus") || !x) return;
  const f = x.f, sous = j != null, liste = sous ? plan[i].sous : plan, rang = sous ? j : i, l = [];
  if (f) l.push(["ouvrir", "Ouvrir"], ["renommer", "Renommer"], ["regler", "Régler… (titre, description, partage)"], ["bouts", "En-tête et pied de page…"], ["fond", "Fond de cette page…"], ["passage", "Passage à l'arrivée…"], ["ouverture", "Écran d'ouverture…"], ["copier", "Dupliquer"]); else l.push(["modifier", "Modifier…"]);
  l.push(null);
  if (sous) l.push(["remonter", "Remonter au premier niveau"]);
  else if (i > 0 && !(x.sous && x.sous.length) && f !== "index.html") l.push(["sous", `En faire une sous-page de « ${nomEntree(plan[i - 1])} »`]);
  if (rang > 0) l.push(["monter", "Monter"]);
  if (rang < liste.length - 1) l.push(["descendre", "Descendre"]);
  if (!sansMenu() && !(sous && plan[i].hors)) l.push(["oeil", x.hors ? "Montrer dans le menu" : "Cacher du menu"]);
  if (f !== "index.html") l.push(null, ["retirer", f ? "Supprimer la page" : "Supprimer"]);
  poseMenuPages(L, b, "plus", l.map(o => o ? `<button data-a="${o[0]}">${esc(o[1])}</button>` : "<hr>").join(""));
}
function poseMenuPages(L, b, quoi, html) {      // un petit menu, à côté du bouton b de la ligne L
  const R = racinePages, m = R.ownerDocument.createElement("div");
  m.className = "pgs-menu"; m.dataset.quoi = quoi; ["i", "j", "f"].forEach(k => { m.dataset[k] = L.dataset[k] || ""; });
  m.innerHTML = html; R.appendChild(m);
  const rb = b.getBoundingClientRect(), rr = R.getBoundingClientRect(), h = m.offsetHeight + 4, haut = rb.top - rr.top, y = t => { m.style.top = R.scrollTop + t + "px"; };
  if (rr.bottom - rb.bottom > h) y(rb.bottom - rr.top + 2); else if (haut > h) y(haut - h + 2);
  else {                              // ni dessous ni dessus : à côté des boutons de sa ligne, jamais sur eux
    m.style.right = rr.right - (L.querySelector("[data-a]:not(.pgs-nom)") || b).getBoundingClientRect().left + 6 + "px"; m.style.maxWidth = "240px";
    y(Math.max(2, Math.min(haut, rr.height - m.offsetHeight - 6)));
  }
}
function agitPage(a, i, j) {          // une action sur la ligne (i, j) du plan
  const plan = planSite(), x = entreePlan(plan, i, j); if (!x) return;
  const f = x.f, sous = j != null, liste = sous ? plan[i].sous : plan, rang = sous ? j : i, change = () => { fixePlan(plan); apresPlan(); };
  if (a === "ouvrir") { if (f && f !== page) ouvrePage(f); }
  else if (a === "renommer") renommeLigne(racinePages.querySelector(`.pgs-liste .pgs-l[data-i="${i}"][data-j="${sous ? j : ""}"]`));
  else if (a === "regler") fenetreReglages(f);
  else if (a === "fond") porteeRegleFond(f);
  else if (a === "passage") Passages.fenetre(f);
  else if (a === "ouverture") Ouvertures.fenetre(f);
  else if (a === "copier") fenetreNouvelle(f);
  else if (a === "modifier") fenetreLien(i, j);
  else if (a === "oeil") { if (x.hors) delete x.hors; else x.hors = 1; change(); }
  else if (a === "monter" || a === "descendre") { const n = rang + (a === "monter" ? -1 : 1); if (n < 0 || n >= liste.length) return; liste.splice(rang, 1); liste.splice(n, 0, x); change(); }
  else if (a === "sous") { if (sous || !i || (x.sous && x.sous.length) || f === "index.html") return; plan.splice(i, 1); (plan[i - 1].sous = plan[i - 1].sous || []).push(x); change(); }
  else if (a === "remonter") { if (!sous) return; plan[i].sous.splice(j, 1); plan.splice(i + 1, 0, x); change(); }
  else if (a === "retirer") { if (f) retirePage(f); else { if (sous) plan[i].sous.splice(j, 1); else plan.splice(i, 1, ...(x.sous || [])); change(); } }      // un titre supprimé laisse ses sous-pages au premier niveau
}
function agitFen(f, id, a) {          // ouvrir, dupliquer ou supprimer une fenêtre surgissante, depuis la fenêtre « Pages » ; celle d'une autre page : on y va d'abord
  if (jadis) return;
  if (f !== "*" && f !== page) { fenAttendue = { id, a }; ouvrePage(f); return; }
  if (mode !== "edit") { dit("Repasser sur « Éditer » pour toucher aux fenêtres surgissantes"); return; }
  if (!trouve(cleSection({ id }))) return;
  ouvreFen(id);
  if (a === "copier") dupliquer(); else if (a === "retirer") supprimer();
  peintPages();
}
function fenEnAttente() {             // la page vient de s'afficher : la fenêtre surgissante demandée depuis une autre page s'ouvre
  const w = fenAttendue; fenAttendue = null;
  if (w && P.sec.some(x => x.fen && x.id === w.id)) agitFen(page, w.id, w.a);
}
function renommeLigne(L) {            // le nom d'une ligne s'écrit sur place : Entrée le garde, Échap l'abandonne
  if (!L || gestePages) return;
  const R = racinePages, bouton = L.querySelector(".pgs-nom"), i = +L.dataset.i, j = L.dataset.j === "" ? null : +L.dataset.j, f = L.dataset.f || null, x = entreePlan(planSite(), i, j);
  if (!x || !bouton) return;
  const c = R.ownerDocument.createElement("input"), avant = nomEntree(x);
  c.type = "text"; c.className = "pgs-saisie"; c.value = avant; c.setAttribute("aria-label", "Nom");
  bouton.hidden = true; L.insertBefore(c, bouton); gestePages = true; fermeMenuPages(); c.focus(); c.select();
  let fini = false;
  const fin = garde => {
    if (fini) return; fini = true; gestePages = false;
    const v = c.value.trim(), plan = planSite(), y = entreePlan(plan, i, j);
    c.remove(); bouton.hidden = false;      // la ligne revient telle quelle ; si le nom a changé, elle est repeinte juste après
    if (garde && v && v !== avant && y && (f ? y.f === f : !y.f && y.l === avant)) { if (f) nommePage(f, v); else { y.l = v; fixePlan(plan); } apresPlan(); }
    else peintPages();
  };
  c.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); fin(true); } else if (ev.key === "Escape") { ev.preventDefault(); fin(false); } });
  c.addEventListener("blur", () => setTimeout(() => fin(true), 200));      // un clic ailleurs dans la fenêtre garde le nom ; on lui laisse le temps d'arriver avant de repeindre la liste, sinon le bouton visé change sous la souris
}
function nommePage(f, nom) {          // le nom d'une page, dans l'appli et dans les menus (pour une page du gabarit, vide ou son nom d'origine : elle le reprend)
  const k = `${version}/${f}`, fiche = ficheDe(k, true);
  if (estCreee(f)) { if (nom) fiche.nom = nom; } else if (nom && nom !== nomParDefaut(f)) fiche.nom = nom; else delete fiche.nom;
  nettoie(k); marque(k); fixePlan(planSite());
}
function glissePage(ev, L) {          // glisser une ligne par sa prise : sa place dit l'ordre, son cran dit le niveau (une ligne entraîne ses sous-pages)
  if (gestePages || jadis) return;
  const R = racinePages, D = R.ownerDocument, W = D.defaultView, liste = L.parentNode, plan = planSite();
  const i = +L.dataset.i, j = L.dataset.j === "" ? null : +L.dataset.j, x = entreePlan(plan, i, j); if (!x) return;
  const lignes = [].slice.call(liste.querySelectorAll(".pgs-l")), bloc = lignes.filter(l => l === L || (j == null && +l.dataset.i === i)), autres = lignes.filter(l => !bloc.includes(l));
  const de = l => entreePlan(plan, +l.dataset.i, l.dataset.j === "" ? null : +l.dataset.j), trait = D.createElement("i");
  let cible = null, parti = false;
  const ecran = D.createElement("div");      // le temps du geste, un écran par-dessus tout : la souris qui sort de la fenêtre et passe sur la page (un cadre à part) n'emporte pas ses mouvements
  ecran.className = "pgs-ecran"; ecran.style.cursor = "grabbing";
  ev.preventDefault(); fermeMenuPages();
  const bouge = e => {
    if (!parti) { if (Math.abs(e.clientY - ev.clientY) + Math.abs(e.clientX - ev.clientX) < 4) return; parti = true; gestePages = true; trait.className = "pgs-trait"; liste.appendChild(trait); D.body.appendChild(ecran); bloc.forEach(l => l.classList.add("tenu")); }
    let g = autres.findIndex(l => { const b = l.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; }); if (g < 0) g = autres.length;
    const avant = autres[g - 1] || null, apres = autres[g] || null, cadre = liste.getBoundingClientRect();
    const peut0 = !apres || apres.dataset.j === "", peut1 = !!avant && !(x.sous && x.sous.length) && x.f !== "index.html";      // au premier niveau : entre deux entrées de premier niveau ; un cran à droite : sous la ligne du dessus
    const niv = peut1 && (!peut0 || e.clientX > cadre.left + 64) ? 1 : peut0 ? 0 : null;
    cible = niv == null ? null : { niv, avant, apres };
    trait.hidden = !cible;
    if (cible) { trait.style.top = (apres ? apres.offsetTop : avant ? avant.offsetTop + avant.offsetHeight : 0) - 1 + "px"; trait.style.left = (niv ? 40 : 8) + "px"; }
  };
  const fin = () => {
    W.removeEventListener("pointermove", bouge, true); W.removeEventListener("pointerup", fin, true); W.removeEventListener("pointercancel", fin, true); W.removeEventListener("blur", fin);
    trait.remove(); ecran.remove(); bloc.forEach(l => l.classList.remove("tenu")); gestePages = false;
    if (!parti || !cible) return;
    const A = cible.avant && { e: de(cible.avant), p: plan[+cible.avant.dataset.i], sous: cible.avant.dataset.j !== "" }, B = cible.apres && de(cible.apres);
    if (j == null) plan.splice(i, 1); else plan[i].sous.splice(j, 1);
    if (cible.niv) { const p = A.sous ? A.p : A.e; p.sous = p.sous || []; p.sous.splice(A.sous ? p.sous.indexOf(A.e) + 1 : 0, 0, x); }
    else plan.splice(B ? plan.indexOf(B) : plan.length, 0, x);
    fixePlan(plan); apresPlan();
  };
  W.addEventListener("pointermove", bouge, true); W.addEventListener("pointerup", fin, true); W.addEventListener("pointercancel", fin, true); W.addEventListener("blur", fin);
}
function branchePages(R) {
  R.addEventListener("pointerdown", ev => { const p = ev.target.closest(".pgs-prise"); if (p && !ev.button) glissePage(ev, p.closest(".pgs-l")); });
  R.addEventListener("dblclick", ev => { const n = ev.target.closest(".pgs-liste .pgs-nom"); if (n && !jadis) { clearTimeout(clicNom); renommeLigne(n.closest(".pgs-l")); } });
  R.addEventListener("click", ev => {
    const b = ev.target.closest("button"), dansMenu = b && b.closest(".pgs-menu"), L = b && b.closest(".pgs-l,.pgs-menu");
    if (!b || !R.contains(b) || b.disabled) { fermeMenuPages(); return; }
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour toucher aux pages."); return; }
    finTexte(); if (doc) range();
    const a = b.dataset.a;
    if (a === "plus") { menuPages(L, b); return; }
    if (a === "bout") { if (!menuDeja(L, "bout")) poseMenuPages(L, b, "bout", Entetes.menu(L.dataset.f)); return; }
    if (b.dataset.bout) {             // un choix de ce menu : il reste ouvert, pour choisir aussi l'autre bout de la page
      const f = L.dataset.f; fermeMenuPages(); if (!Entetes.regle(f, b.dataset.bout, b.dataset.v)) return;
      const l = [...R.querySelectorAll(".pgs-l")].find(x => x.dataset.f === f), c = l && l.querySelector('[data-a="bout"]'); if (c) poseMenuPages(l, c, "bout", Entetes.menu(f)); return;
    }
    fermeMenuPages();
    if (b.dataset.lienPage) { if (b.dataset.lienPage !== page) ouvrePage(b.dataset.lienPage); return; }
    if (a === "bouts") { Entetes.fenetre(); return; }
    if (b.hasAttribute("data-neuve")) fenetreNouvelle();
    else if (b.hasAttribute("data-lien")) fenetreLien();
    else if (b.hasAttribute("data-titre")) fenetreLien(null, null, true);
    else if (b.hasAttribute("data-polices")) fenetrePolices();
    else if (b.hasAttribute("data-site")) fenetreSite();
    else if (b.hasAttribute("data-verifie")) Verifie.ouvre({ tout: true });
    else if (b.hasAttribute("data-passages")) Passages.fenetre("*");
    else if (b.hasAttribute("data-ouverture")) Ouvertures.fenetre();
    else if (b.hasAttribute("data-sans")) policeSite(l => l.splice(+b.dataset.sans, 1));
    else if (a === "erreur") { if (page !== ERREUR) ouvrePage(ERREUR); }
    else if (a === "regler-erreur") fenetreReglages(ERREUR);
    else if (a === "retablir") retablitPage(L.dataset.f);
    else if (a === "fen-neuve") { if (mode !== "edit") dit("Repasser sur « Éditer » pour créer une fenêtre surgissante"); else { ajouteFen(); peintPages(); } }
    else if (a && !a.indexOf("fen-")) agitFen(L.dataset.f, L.dataset.fen, a.slice(4));
    else if (a && L && (dansMenu || L.dataset.i != null)) {
      const i = +L.dataset.i, j = L.dataset.j === "" ? null : +L.dataset.j;
      clearTimeout(clicNom);
      if (!dansMenu && b.classList.contains("pgs-nom")) clicNom = setTimeout(() => agitPage(a, i, j), 260);      // un clic sur un nom ouvre la page, un double-clic le renomme : on attend de savoir lequel c'est
      else agitPage(a, i, j);
    }
  });
}
function fenetreLien(i, j, titre) {   // un lien libre du menu (vers un autre site, un fichier, un endroit d'une page), ou un simple titre de sous-menu ; sans i : un nouveau
  const plan = planSite(), x = i != null ? entreePlan(plan, i, j) : null, t = x ? !x.href : !!titre;
  if (x && x.f) return;
  dlg.innerHTML = `<h3>${x ? (t ? "Titre de sous-menu" : "Lien du menu") : t ? "Nouveau titre de sous-menu" : "Nouveau lien dans le menu"}</h3>
    <div class="rang"><label>Texte</label><div class="duo"><input type="text" data-c="l" value="${esc(x ? x.l : "")}" placeholder="${t ? "Nos spectacles" : "Billetterie"}"></div></div>
    ${t ? `<p class="petit">Un titre ne mène nulle part : il porte un sous-menu. Glisser ensuite des pages dessous, un cran à droite.</p>` : `<div class="rang"><label>Adresse</label><div class="duo"><input type="text" data-c="href" value="${esc(x ? x.href || "" : "")}" placeholder="https://…, #ancre ou ../fichiers/dossier.pdf"></div></div>
    <div class="rang seul"><label><input type="checkbox" data-c="n"${x && x.n ? " checked" : ""}> Ouvrir dans un nouvel onglet</label></div>
    <p class="petit">Pour une page du site, pas besoin de lien : elle est déjà dans la liste, l'œil la montre dans le menu.</p>`}
    <div class="pied"><button data-x>Annuler</button><button class="fort" data-ok>${x ? "Valider" : "Ajouter au menu"}</button></div>`;
  const val = c => { const e = $(`[data-c="${c}"]`, dlg); return e ? (e.type === "checkbox" ? e.checked : e.value.trim()) : ""; };
  $("[data-x]", dlg).onclick = fermeDlg;
  $("[data-ok]", dlg).onclick = () => {
    const l = val("l"), href = t ? "" : val("href");
    if (!l || (!t && !href)) { dit(t ? "Il manque le texte du titre." : "Il manque le texte ou l'adresse du lien."); return; }
    const y = x || {};
    y.l = l; if (href) y.href = href; else delete y.href; if (href && val("n")) y.n = 1; else delete y.n;
    if (!x) { let d = plan.length; while (d > 0 && plan[d - 1].hors) d--; plan.splice(d, 0, y); }      // un nouveau : à la suite de ce que montre le menu
    fixePlan(plan); fermeDlg(); apresPlan();
  };
  if (!dlg.hasAttribute("open")) ouvreDlg();
  setTimeout(() => { const c = $('[data-c="l"]', dlg); if (c) c.focus(); }, 30);
}
function fenetreReglages(f, saisi) {  // la fiche d'une page : son nom, son adresse, et ce que montrent l'onglet du navigateur, Google et les partages
  const p = saisi || Object.assign({ adresse: f }, fichePage(f) || {}), cree = estCreee(f), k = `${version}/${f}`, erreur = f === ERREUR;
  dlg.innerHTML = `<h3>Régler la page « ${esc(nomPage(f))} »</h3>
    ${erreur ? "" : `<div class="rang"><label>Nom</label><div class="duo"><input type="text" data-c="nom" value="${esc(p.nom || "")}" placeholder="${esc(nomParDefaut(f))}"></div></div>`}
    ${cree ? `<div class="rang"><label>Adresse</label><div class="duo"><input type="text" data-c="adresse" value="${esc(p.adresse)}"></div></div>
    <p class="petit">Le nom sert dans l'appli et dans les menus. L'adresse est celle que voient les visiteurs : si elle change, les liens posés dans l'appli suivent.</p>` : `<p class="petit">${erreur ? "" : "Le nom sert dans l'appli et dans les menus. "}Adresse de la page : <b>${esc(f)}</b></p>`}
    ${Entetes.rangs(f, p.bouts)}
    <div class="rang"><label>Titre</label><div class="duo"><input type="text" data-c="titre" value="${esc(p.titre || "")}" placeholder="${cree ? "le nom de la page" : "celui du gabarit"}"></div></div>
    <p class="petit">Ce que montrent l'onglet du navigateur et Google.</p>
    <div class="rang seul"><label>Description</label></div><textarea data-c="desc" rows="3" placeholder="${cree ? "Une ou deux phrases qui disent ce qu'on trouve sur la page." : "celle du gabarit"}">${esc(p.desc || "")}</textarea>
    <p class="petit">Google la montre sous le titre, les réseaux quand on partage la page.</p>
    <div class="rang"><label>Image de partage</label><div class="duo">${p.image ? `<img class="mini" src="${esc(p.image)}" alt="">` : `<span class="petit">${cree ? "aucune" : "celle du gabarit"}</span>`}<button data-image>Choisir…</button>${p.image ? `<button data-sans-image>Retirer</button>` : ""}</div></div>
    ${erreur ? "" : `<div class="rang seul"><label><input type="checkbox" data-c="cache"${p.cache ? " checked" : ""}> Ne pas montrer cette page dans Google</label></div>${Passages.rang(f, typeof p.passage === "string" ? p.passage : null)}${PagePlus.rangs(f, p)}`}
    <div class="pied"><button data-x>Annuler</button><button class="fort" data-ok>Valider</button></div>`;
  const lu = () => { dlg.querySelectorAll("[data-c]").forEach(c => p[c.dataset.c] = c.type === "checkbox" ? c.checked : c.value.trim()); p.bouts = Entetes.lisRangs(dlg); return p; };
  const T = $('[data-c="titre"]', dlg); ReglagesSite.titreSansLeSien(f, version).then(t => { if (t && T.isConnected) T.placeholder = t; });      // le titre qu'elle a si on n'en donne pas : il finit par le nom du site
  $("[data-x]", dlg).onclick = fermeDlg;
  $("[data-image]", dlg).onclick = () => { lu(); choisirPhoto(src => { p.image = src; fenetreReglages(f, p); ouvreDlg(); }); };
  if ($("[data-sans-image]", dlg)) $("[data-sans-image]", dlg).onclick = () => { lu(); delete p.image; fenetreReglages(f, p); };
  if (!erreur) PagePlus.branche(f, p, cree);
  $("[data-ok]", dlg).onclick = () => {
    lu(); const souci = erreur ? "" : PagePlus.net(p, f); if (souci) { dit(souci); return; }
    const g = cree && p.adresse && adresseDe(p.adresse) !== f ? adresseNeuve(p.adresse, f) : f;
    Fil.geste(g !== f ? `Adresse de la page « ${p.nom || nomPage(f)} »` : "", () => {
      const fiche = ficheDe(k, true);
      ["titre", "desc", "image", "cache"].concat(PagePlus.CLES).forEach(c => { if (plein(p[c])) fiche[c] = p[c]; else delete fiche[c]; });
      nettoie(k); marque(k);
      if (!erreur) Passages.poseRang(f, p.passage);
      if (!erreur) nommePage(f, p.nom || "");
      fermeDlg();
      if (g !== f) renommePage(f, g); else apresPlan();
      Entetes.poseRangs(g, p.bouts);
    }, { reste: true, large: `Réglages de la page « ${p.nom || nomPage(f)} »` });
  };
  if (!dlg.hasAttribute("open")) ouvreDlg();
}
function renommePage(f, g) {          // change l'adresse d'une page créée ; les liens posés dans l'appli (menus, boutons, images, textes…) et le plan suivent, sur toutes les pages
  const v = version + "/", motif = new RegExp('"' + f.replace(/[.]/g, "\\.") + '(\\\\?["#?])', "g"), pl = planGarde(), connue = !!base[v + f];
  let relire = false;
  store.pages[v + g] = store.pages[v + f]; delete store.pages[v + f]; marque(v + f); marque(v + g);
  if (page === f) page = g;
  if (pl) pl.forEach(x => { if (x.f === f) x.f = g; (x.sous || []).forEach(y => { if (y.f === f) y.f = g; }); });
  Object.keys(store.pages).forEach(k => {
    if (k.indexOf(v)) return; PagePlus.suit(k, f, g);
    const e = store.pages[k], avant = JSON.stringify([e.el || {}, e.aj || []]), apres = avant.replace(motif, '"' + g + "$1");
    if (apres === avant) return;
    [e.el, e.aj] = JSON.parse(apres); e.out = sortie(k, e); marque(k);
    if (k === cle() || k === clePartout()) relire = true;
  });
  fixePlan(planSite()); redirigeAncienne(f, g, connue);
  if (relire) { listes(); ouvre(); } else apresPlan();      // la page ouverte n'est relue que si ses liens ont changé
}
function fenetreNouvelle(source) {    // source : la page à dupliquer (sinon une page neuve)
  const v = versionOuverte();
  dlg.innerHTML = `<h3>${source ? `Dupliquer « ${esc(nomPage(source))} »` : "Nouvelle page"}</h3>
    <div class="rang"><label>Nom</label><div class="duo"><input type="text" data-nom placeholder="Ateliers" value="${source ? esc(nomPage(source) + " (copie)") : ""}"></div></div>
    <p class="petit">Adresse de la page : <b data-adresse></b></p>
    ${source ? `<p class="petit">${estCreee(source) ? "La copie reprend tout ce que contient la page." : "La copie reprend la page telle que le site la fabrique, avec les réglages faits ici. Elle suivra les changements du gabarit de cette page."}</p>` : `<div class="rang seul"><label><input type="radio" name="modele" value="vide" checked> Page vierge : tout se compose ici, section par section</label></div>
    ${v.gabarit ? `<div class="rang seul"><label><input type="radio" name="modele" value="gabarit"> Avec l'en-tête et le pied de page de cette version du site</label></div>` : ""}
    <div class="rang seul"><label><input type="radio" name="modele" value="modele"> D'après un modèle de page : il prend les couleurs et les styles de texte du site</label></div>
    <div class="ms-pages" data-ms hidden></div>${v.gabarit ? `<div class="rang seul" data-avec hidden><label><input type="checkbox" checked> Avec l'en-tête et le pied de page de cette version du site</label></div>` : ""}${!v.gabarit && Entetes.BOUTS.some(b => Entetes.dejaLa(b).length) ? `<div class="rang seul"><label><input type="checkbox" data-bouts checked> Avec l'en-tête et le pied de page du site</label></div>` : ""}`}
    <div class="pied"><button data-x>Annuler</button><button class="fort" data-ok>Créer la page</button></div>`;
  const nom = $("[data-nom]", dlg), adresse = $("[data-adresse]", dlg);
  nom.oninput = () => { adresse.textContent = adresseNeuve(nom.value); }; nom.oninput();
  $("[data-x]", dlg).onclick = () => { ModelesSites.cache(); fermeDlg(); };
  let pris = null, auto = "";      // la page de modèle choisie ; le nom qu'elle a mis dans le champ
  const ms = $("[data-ms]", dlg);
  if (ms) {
    const avec = () => { const a = $("[data-avec]", dlg); if (a) a.hidden = ms.hidden || !(pris && pris.vive); };      // une page faite de sections se pose aussi entre l'en-tête et le pied de page du gabarit
    dlg.querySelectorAll('input[name="modele"]').forEach(r => r.onchange = () => { ms.hidden = r.value !== "modele" || !r.checked; avec(); });
    ModelesSites.dansNouvelle(ms, x => {
      pris = x; dlg.querySelector('input[value="modele"]').checked = true; ms.hidden = false; avec();
      if (!nom.value.trim() || nom.value === auto) { nom.value = auto = x.p.nom; nom.oninput(); }
      $("[data-ok]", dlg).textContent = x.p.erreur && !v.gabarit ? "Poser sur la page d'erreur" : "Créer la page";
    });
  }
  $("[data-ok]", dlg).onclick = async () => {
    const choix = dlg.querySelector('input[name="modele"]:checked');
    if (!source && choix && choix.value === "modele") {
      if (!pris) return dit("Choisir d'abord une page parmi les modèles");
      const bouton = $("[data-ok]", dlg); bouton.disabled = true;
      try {
        if (pris.p.erreur && !v.gabarit) {      // « Page introuvable » : la page d'erreur du site, qui existe déjà
          const k = `${version}/${ERREUR}`;
          if (((store.pages[k] || {}).aj || []).length && !confirm("La page d'erreur a déjà des objets : les remplacer par ceux du modèle ?")) { bouton.disabled = false; return; }
          await Fil.geste("Modèle de la page d'erreur", async () => { await ModelesSites.pose(k, pris.m, pris.p); ModelesSites.cache(); fermeDlg(); ouvrePage(ERREUR); }, { page: ERREUR });
          return dit("La page d'erreur (404) reprend le modèle « Page introuvable ». Elle sera en ligne après « Enregistrer ».", 8000);
        }
        await creeNouvelle(pris.vive && $("[data-avec] input", dlg) && $("[data-avec] input", dlg).checked ? "gabarit" : "vide", pris);
      } catch (e) { bouton.disabled = false; dit("La page n'a pas pu être créée : " + e.message, 8000); }
      return;
    }
    creeNouvelle(choix ? choix.value : "vide", null);
  };
  const creeNouvelle = (sorte, pris) => { const f = adresseNeuve(nom.value), n = nom.value.trim() || "Nouvelle page"; return Fil.geste(`Création de la page « ${n} »`, () => pose_(sorte, pris, f, n), { page: f }); };      // la page, sa place dans le menu et les polices de son modèle : une seule action
  const pose_ = async (sorte, pris, f, n) => {
    const k = `${version}/${f}`;
    const posee = pris && pris.vive ? PagesModeles.attend(f, pris.vive) : null;      // ses sections se posent une fois la page affichée (modeles-pages.js) : c'est encore le même geste
    if (pris && !posee) { ficheDe(k, true).cree = "vide"; await ModelesSites.pose(k, pris.m, pris.p); }
    if (source) {
      const e = copie(store.pages[`${version}/${source}`] || {}), fiche = Object.assign({}, e.page, { nom: n });
      delete e.out; delete e.page; delete fiche.titre; delete fiche.retiree; delete fiche.plan; delete fiche.polices; delete fiche.theme;
      if (!fiche.cree) { fiche.cree = "copie"; fiche.de = source; }      // la copie d'une page du gabarit s'ouvre dans cette page-là, et mep.py en fait le fichier
      e.el = e.el || {}; e.aj = e.aj || []; e.page = fiche; e.out = sortie(k, e); store.pages[k] = e;
    } else Object.assign(ficheDe(k, true), { cree: sorte, nom: n });
    marque(k);
    if ($("[data-bouts]", dlg) && !$("[data-bouts]", dlg).checked) Entetes.BOUTS.forEach(b => Entetes.regle(f, b, "aucun", true));
    const plan = planSite(), pl = placePlan(plan, f), x = pl ? (pl.j != null ? plan[pl.i].sous.splice(pl.j, 1)[0] : plan.splice(pl.i, 1)[0]) : { f };
    const ps = source ? placePlan(plan, source) : null;
    delete x.hors;                    // une page neuve entre dans le menu, comme dans Wix : après celle qu'elle copie, sinon à la suite de ce que le menu montre
    if (ps && ps.j != null) plan[ps.i].sous.splice(ps.j + 1, 0, x);
    else if (ps) plan.splice(ps.i + 1, 0, x);
    else { let d = plan.length; while (d > 0 && plan[d - 1].hors) d--; plan.splice(d, 0, x); }
    fixePlan(plan);
    ModelesSites.cache(); fermeDlg(); ouvrePage(f); if (posee) await posee;
    dit(`Page « ${n} » créée${pris ? ` d'après « ${pris.p.nom} »${pris.vive ? "" : ` (${pris.m.nom})`}` : ""}${sansMenu() ? "" : " et ajoutée au menu"}. Elle sera en ligne après « Enregistrer ».`, pris ? 8000 : 5000);
  };
  if (!dlg.hasAttribute("open")) ouvreDlg();
  setTimeout(() => nom.focus(), 30);
}
function retirePage(f) {              // une page créée ici disparaît pour de bon ; une page du gabarit est retirée du site, et se rétablit
  if (f === "index.html" || f === ERREUR) return;
  const k = `${version}/${f}`, e = store.pages[k] || {}, nom = nomPage(f);
  const cree = estCreee(f), n = (e.aj || []).length;
  if (cree && !confirm(`Supprimer la page « ${nom} »${n ? ` et ses ${n} objet${n > 1 ? "s" : ""}` : ""} ? ⌘Z la ramène.`)) return;
  Fil.geste(`${cree ? "Suppression" : "Retrait"} de la page « ${nom} »`, () => {
  if (cree) { delete store.pages[k]; marque(k); } else {
    const plan = planSite(), pl = placePlan(plan, f) || { i: plan.length }, x = entreePlan(plan, pl.i, pl.j) || {};
    ficheDe(k, true).retiree = Object.assign({ i: pl.i }, pl.j != null ? { j: pl.j } : {}, x.hors ? { h: 1 } : {});      // sa place dans le plan, pour la lui rendre
    marque(k);
    dit(`Page « ${nom} » retirée : plus aucun menu n'y mène, et son adresse quittera le vrai site au prochain « Publier ». « Rétablir », dans la fenêtre « Pages », la ramène.`, 10000);
  }
  fixePlan(planSite());
  if (f === page) { page = "index.html"; listes(); ouvre(); } else apresPlan();
  }, { page: f });
}
function retablitPage(f) {            // une page retirée revient sur le site, là où elle était dans le plan
  Fil.geste(`Retour de la page « ${nomPage(f)} »`, () => {
  const k = `${version}/${f}`, fiche = ficheDe(k, true), ou = fiche.retiree && typeof fiche.retiree === "object" ? fiche.retiree : {};
  delete fiche.retiree; nettoie(k); marque(k);
  const plan = planSite(), pl = placePlan(plan, f);      // elle revient en fin de plan, hors du menu
  if (pl && ou.i != null) {
    const x = pl.j != null ? plan[pl.i].sous.splice(pl.j, 1)[0] : plan.splice(pl.i, 1)[0], parent = ou.j != null ? plan[ou.i] : null;
    if (ou.h) x.hors = 1; else delete x.hors;
    if (parent) (parent.sous = parent.sous || []).splice(Math.min(ou.j, parent.sous.length), 0, x); else plan.splice(Math.min(ou.i, plan.length), 0, x);
  }
  fixePlan(plan); apresPlan();
  }, { page: f });
  dit(`Page « ${nomPage(f)} » rétablie.`);
}
