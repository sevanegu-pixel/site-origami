/* Origami Atelier : édition visuelle de la mise en page du site.
   Les réglages vivent dans mise-en-page.json (voir mep.py) ; rien d'autre du site n'est touché.
   moteur.js : des réglages au CSS · editeur.js (ici) : la page, la sélection, les gestes · guides.js : repères aimantés
   calques.js : volet de gauche (calques, ajouter) · panneau.js : volet de droite (réglages de l'objet choisi). */
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const frame = $("#frame"), cadre = $("#cadre"), vue = $("#vue"), calque = $("#calque"), panneau = $("#panneau"), bouclier = $("#bouclier"), dlg = $("#dlg"), scene = $("#scene"), menu = $("#menu"), ascenseur = $("#ascenseur"), cabine = ascenseur.firstElementChild;
const BROUILLON = "mep-brouillon", JETON = "mep-jeton";
const COULEURS = ["#000000", "#ffffff", "#9781ff", "#ed11ff", "#041354", "#ffe0d9", "#d8436f", "#e9a91e", "#1f7a6d", "#3257a8", "#e0662b", "#7b4fa0"];
const NOMS = { H1: "Titre", H2: "Titre", H3: "Titre", H4: "Titre", H5: "Titre", H6: "Titre", P: "Texte", IMG: "Image", A: "Lien", BUTTON: "Bouton", SECTION: "Section", HEADER: "En-tête", FOOTER: "Pied de page",
  NAV: "Menu", UL: "Liste", OL: "Liste", LI: "Ligne", VIDEO: "Vidéo", FIGURE: "Cadre d'image", FIGCAPTION: "Légende", SPAN: "Morceau", DIV: "Zone", MAIN: "Page", svg: "Dessin", FORM: "Formulaire", BODY: "Toute la page",
  ARTICLE: "Article", ASIDE: "Encart", DETAILS: "Volet", SUMMARY: "Bouton du volet", INPUT: "Champ", TEXTAREA: "Champ", SELECT: "Liste de choix", LABEL: "Libellé", IFRAME: "Cadre intégré", BLOCKQUOTE: "Citation",
  TABLE: "Tableau", HR: "Trait", I: "Morceau", B: "Morceau", EM: "Morceau", STRONG: "Morceau", SMALL: "Petit texte", TIME: "Date", AUDIO: "Son", CANVAS: "Dessin", PICTURE: "Image", "MEP-S": "Section ajoutée" };
const TYPES = { texte: "Texte ajouté", bouton: "Bouton ajouté", image: "Image ajoutée", forme: "Forme ajoutée", ligne: "Ligne ajoutée", separateur: "Séparateur", boite: "Boîte" };
const SECTIONS = /^(SECTION|HEADER|FOOTER|MAIN|ARTICLE)$/;
const BRUIT = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|LINK|META|BR|WBR|MEP-C|MEP-O|MEP-F|MEP-X|MEP-B|MEP-D|MEP-LUM|MEP-CUR|MEP-TX|MEP-M|MEP-L|MEP-LX|MEP-LC|MEP-LV|MEP-LM|MEP-LL|MEP-LB|MEP-N|MEP-K|MEP-P|MEP-V|MEP-RESA|HEAD|TITLE|SOURCE|TRACK|OPTION|BASE)$/;
const MEDIA = /^(IMG|VIDEO|SVG|CANVAS|IFRAME|INPUT|TEXTAREA|SELECT|BUTTON|AUDIO|PICTURE|HR|OBJECT|EMBED)$/i;

let site, store = { pages: {} }, sales = new Set(), base = {};   // sales : pages à enregistrer · base : ce qui est déjà enregistré, page par page
let version, page, appareil = "d", mode = "edit", zoom = 1, zoomVoulu = 0;
let P = { el: {}, aj: [], sec: [], cop: [], ord: {}, com: {} }; // réglages de la page ouverte (ceux de « toutes les pages » portent partout:true) ; sec : sections ajoutées ; cop : copies d'éléments du site (copies.js) ; ord : ordre changé des sections ; com : les réglages communs que cette page cache avec les siens (portee.js)
let sel = null, sels = [];           // la sélection : sel = l'objet principal, sels = tous les objets choisis
let cote = "haut", doc = null, win = null, enTexte = null, survol = null, depart = null;
let pile = [], avenir = [], dernier = "", signature = "", compteur = 0, presse = null, minuteur = 0, motTenu = "", motBouton = null;      // pile, avenir : les gestes sur la page, pour « Annuler » et « Rétablir » (fil.js) ; motBouton : le bouton au bout du mot qui se montre
let guides = [], bulle = null, cadreSel = null;   // repères, étiquette de mesure et cadre de sélection en cours
let fenId = null;                     // la fenêtre surgissante ouverte dans la page pour qu'on la compose (fenetres.js), ou rien
let jadis = null;                     // l'enregistrement d'avant qu'on regarde (historique.js), ou rien : tant qu'il est là, rien ne s'écrit
let jalonSel = null, pileJ = [], avenirJ = [];      // le repère posé qui est choisi : { k, axe, i } ; les gestes faits hors de la page (le thème, les pages, les repères…), à leur tour parmi les autres (fil.js)
let jeton = localStorage.getItem(JETON) || "";
/* Les options de travail : comment l'appli se comporte (rien du site). Gardées sur cet ordinateur (localStorage "mep-options").
   Elles se règlent dans la fenêtre « Options » (options.js, qui les décrit) et se lisent là où elles jouent. */
const OPT_DEPART = { repli: 1, txt: "coins", images: 1, pas: 1, pas10: 10, boites: 1 };
const OPT = (() => { let o = null; try { o = JSON.parse(localStorage.getItem("mep-options") || "{}"); } catch (e) {} return Object.assign({}, OPT_DEPART, o && typeof o === "object" ? o : {}); })();
function regleOption(k, v) { OPT[k] = v; try { localStorage.setItem("mep-options", JSON.stringify(OPT)); } catch (e) {} }
const imports = {};                   // fichiers tout juste importés (mediatheque.js) : leur adresse provisoire, en attendant que l'aperçu en ligne les ait
const ouvreDlg = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); };
const fermeDlg = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); };

/* ---------- la page ouverte ---------- */
const cle = () => `${version}/${page}`, clePartout = () => `${version}/*`;
function lisPage() {                  // les réglages de la page ouverte, d'après le fichier : les siens, et ceux de toutes les pages
  const a = store.pages[cle()] || {}, b = store.pages[clePartout()] || {};
  const p = Object.assign({ el: {}, aj: [], sec: [], cop: [], ord: copie(a.ord) }, porteeOuvre(a.el || {}, b.el || {}));      // les réglages de cette page et ceux de toutes les pages (portee.js)
  ["aj", "sec", "cop"].forEach(q => { (b[q] || []).forEach(x => p[q].push(Object.assign(copie(x), { partout: true }))); (a[q] || []).forEach(x => p[q].push(copie(x))); });
  return p;
}
function ouvre() {
  P = lisPage(); dernier = JSON.stringify(P); sel = null; sels = []; doc = null; fenId = null; jalonSel = null;
  Fil.ouvre();                        // ce qu'on a fait sur les autres pages peut toujours s'annuler (fil.js)
  frame.src = `../${version}/${coquePage(page) || page}?edition=1`;      // une page créée ici s'ouvre dans sa page de départ (voir pages.js)
  peintPages();
}
function vide(it) {
  const v = o => !o || !Object.keys(o).some(k => k === "ancre" ? false : k === "bords" ? COTES.some(c => o.bords[c] && o.bords[c].type && o.bords[c].type !== "droit") : plein(o[k]));
  return v(it.d) && v(it.m) && !it.t && v(it.c) && !it.ver && !it.alias && !it.grp && !it.hm && !it.apart;
}
function range(pas) {                 // de la page ouverte vers le fichier (et le brouillon) ; pas : le geste qui vient de finir, s'il y en a un (valide)
  if (jadis || hauteursSeules()) return;      // on regarde un enregistrement d'avant (historique.js) : rien ne s'écrit ; seuls des agendas ont changé de hauteur tout seuls : rien à ranger (hauteurs.js)
  const moi = { el: {}, aj: [] }, tous = { el: {}, aj: [] };
  for (const s in P.el) {
    const it = P.el[s], seule = !it.partout && (P.com || {})[s];      // seule : cette page a son propre réglage là où il y en a un commun
    if (s === "body" || (!estAjout(s) && !estSection(s) && vide(it) && !seule && !it.px)) continue;
    const c = copie(it); delete c.partout; delete c.px; if ((seule || it.px) && vide(it)) c.px = 1;
    (it.partout ? tous : moi).el[s] = c;
  }
  porteeRange(moi, tous);             // « Toute la page », rubrique par rubrique, et les réglages communs que cette page cache (portee.js)
  Entetes.garde(tous);                // l'en-tête qu'une autre page règle à part ne bouge pas avec celui du site (entetes.js)
  P.aj.forEach(a => { const c = copie(a); delete c.partout; (a.partout ? tous : moi).aj.push(c); });
  (P.sec || []).forEach(x => { const c = copie(x), v = x.partout ? tous : moi; delete c.partout; (v.sec = v.sec || []).push(c); });
  (P.cop || []).forEach(x => { const c = copie(x), v = x.partout ? tous : moi; delete c.partout; (v.cop = v.cop || []).push(c); });
  if (Object.keys(P.ord || {}).length) moi.ord = copie(P.ord);
  [[cle(), moi], [clePartout(), tous]].forEach(([k, v]) => {
    const pg = (store.pages[k] || {}).page;         // les réglages de la page elle-même (titre, description…) : voir pages.js
    if (pg) v.page = pg;
    if (Object.keys(v.el).length || v.aj.length || v.ord || v.sec || v.cop || v.page) { v.out = sortie(k, v); store.pages[k] = v; } else delete store.pages[k];
    const s = JSON.stringify(store.pages[k] || null); if (s === (base[k] || "null")) sales.delete(k); else sales.add(k);   // revenu à ce qui est enregistré : plus rien à enregistrer
    Fil.note(k, s, pas);
  });
  noteBrouillon(); peintPages();      // la fenêtre « Pages » liste aussi les fenêtres surgissantes
}
function etat(msg) {
  if (!msg) msg = motTenu; else if (msg !== motTenu) { motTenu = ""; clearTimeout(minuteur); }      // un mot de dit() tient son temps, même si la page se recharge ou se repeint entre-temps ; un autre message le remplace
  const fait = synchro && site ? synchro.mot() : ["Enregistré", "Tout est enregistré"];      // dans l'appli Mac : enregistré ici, et parti en ligne ou pas encore (synchro.js)
  const long = jadis ? "Vous regardez une version d'avant : rien n'est modifié" : sales.size ? "Des modifications ne sont pas encore enregistrées" : fait[1];
  $("#etat").textContent = msg || (jadis ? "Historique" : sales.size ? "À enregistrer" : fait[0]); $("#etat").title = msg || long;      // dans la barre, la place est comptée : l'état tient en un mot
  const m = $("#mot"), b = msg && msg === motTenu ? motBouton : null;      // un message se lit en entier au bas de la page, avec le bouton qui l'accompagne s'il en a un
  if (m.__t !== (msg || "") || m.__b !== b) { m.textContent = m.__t = msg || ""; m.__b = b; if (b) { const x = document.createElement("button"); x.textContent = b.t; x.title = b.aide || ""; x.onclick = b.f; m.append(" ", x); } }      // repeint seulement s'il change : un clic sur le bouton ne se perd pas
  m.hidden = !msg;
  $("#enregistrer").classList.toggle("fort", sales.size > 0 && !jadis);
  $("#annuler").disabled = !(pile.length || pileJ.length) || !!jadis; $("#retablir").disabled = !(avenir.length || avenirJ.length) || !!jadis;
}
function dit(msg, duree, bouton) { clearTimeout(minuteur); motTenu = msg; motBouton = bouton || null; etat(msg); minuteur = setTimeout(() => { motTenu = ""; etat(); }, duree || 5000); }   // un mot dans la barre et au bas de la page, pour quelques secondes ; bouton : { t, aide, f }, ce qu'on peut faire tout de suite après
function amene(e, bloc) {             // amène un élément de la page sous les yeux. scrollIntoView fait aussi défiler les boîtes qui découpent ce qui dépasse (overflow:hidden), ce qu'aucun visiteur ne peut faire : leur contenu se décalerait dans l'appli seulement
  const gardes = [];
  for (let p = e.parentElement; p && p !== doc.body && p !== doc.documentElement; p = p.parentElement) { const cs = win.getComputedStyle(p), y = /hidden|clip/.test(cs.overflowY), x = /hidden|clip/.test(cs.overflowX); if (x || y) gardes.push([p, y ? p.scrollTop : null, x ? p.scrollLeft : null]); }
  e.scrollIntoView({ block: bloc });
  gardes.forEach(([p, t, l]) => { if (t != null && p.scrollTop !== t) p.scrollTop = t; if (l != null && p.scrollLeft !== l) p.scrollLeft = l; });
}
/* Écrit une feuille de style dans la page ouverte. Tant qu'une autre se charge (celle d'une police qu'on vient de prendre), Safari n'applique pas une feuille
   réécrite : la page garde l'ancienne, et ce qu'on y mesure juste après aussi. L'éteindre et la rallumer la lui fait prendre tout de suite. */
function ecritFeuille(st, css) {
  if (st.textContent === css) return;
  st.textContent = css; if (st.sheet) { st.sheet.disabled = true; st.sheet.disabled = false; }
}
function rendu() {                    // repose toute la mise en page sur la page affichée
  if (!doc) return; Parties.pose();      // P.el sait lire les parties des modules (mod-parties.js)
  MepTextes.rends(doc);               // un texte animé qui joue (« Voir », « Naviguer ») redevient lui-même avant qu'on touche à la page
  marqueSeps(); mesureFonds(); porteeZones(); Marges.noteUnites();
  const out = provisoire(compile(P.el, P.aj, P.ord, P.sec, P.cop)), menus = menuSorti();
  if (menus) out.menu = menus;        // les menus du gabarit suivent le plan du site (pages.js)
  out.ici = page;                     // une page créée s'ouvre dans une page de départ : c'est son adresse à elle qui compte
  mepOrdonne(doc, out.ordre, out.sections, out.copies);      // les copies, les sections ajoutées et l'ordre des sections d'abord : les repères sont notés dans cet ordre-là
  ecritFeuille($("#mep-css", doc), site.css + out.css);      // seulement si elle change : réécrite pour rien, elle ferait relire à WebKit les grandes photos de fond à chaque mouvement d'un curseur
  poseFiltres(doc, out.filtres);      // la chaîne des retouches : ses filtres SVG (textures.js)
  const redessines = new Set(Object.keys(out.dessins || {}).map(s => { const e = trouve(s); if (e) e.__mepSel = s; return e; }));
  doc.querySelectorAll("*").forEach(e => {   // ce qui n'est plus réglé reprend son texte, son dessin, son image, son lien d'origine
    if (e.__mepDes && !redessines.has(e)) mepDessin(e, null);
    if (e.__mepOrig !== undefined && e !== enTexte && !(e.__mepSel in out.textes)) { e.innerHTML = e.__mepOrig; delete e.__mepOrig; }
    if (e.__mepAttrs) { const v = out.attrs[e.__mepSel] || {}; for (const a in e.__mepAttrs) if (!(a in v)) { e.__mepAttrs[a] == null ? e.removeAttribute(a) : e.setAttribute(a, e.__mepAttrs[a]); delete e.__mepAttrs[a]; } }
  });
  for (const s in out.textes) { const e = trouve(s); if (e) e.__mepSel = s; }
  for (const s in out.attrs) { const e = trouve(s); if (e) e.__mepSel = s; }
  mepApplique(doc, out, enTexte);
  noteLoupes();                        // les images du site grossies dans leur cadre
  prisesLignes();                      // de quoi attraper les lignes (lignes.js)
  if (survolMontre) survolAJour();     // l'objet dont on montre le survol (survol.js)
  marqueVus();                         // un objet choisi qui n'apparaît qu'au survol d'un autre (survol.js)
  fenAJour();                          // la fenêtre surgissante qu'on compose reste ouverte dans la page (fenetres.js)
  Dessins.rafraichit();                // la copie d'un dessin du site, dans le volet (dessins.js)
  figeEditeur();                       // les animations du gabarit coupées (elements-site.js)
  eveilleCopies();                     // une copie qui vient d'arriver se montre comme ses semblables (copies.js)
  suitNavigation();                    // ce que le volet montre de la barre de défilement et du texte sélectionné (navigation.js)
  VoletVu.suit();                      // le volet ☰ montré pendant qu'on le règle suit ce qu'on y change (menu-reglages.js)
  hauteursAJour();                     // une section s'allonge avec son agenda (hauteurs.js)
}
let loupes = [];
function noteLoupes() {
  loupes.forEach(e => { delete e.__mepLoupe; }); loupes = [];
  for (const s in P.el) if (!estAjout(s) && zoomImage(P.el[s].c)) { const e = trouve(s); if (e && /^(IMG|VIDEO)$/.test(e.tagName)) { e.__mepLoupe = P.el[s]; loupes.push(e); } }
}
function provisoire(out) {            // un fichier tout juste importé n'est pas encore dans l'aperçu en ligne : la page de l'éditeur (elle seule) le prend à son adresse provisoire
  if (!Object.keys(imports).length) return out;
  const f = t => typeof t === "string" ? t.replace(/\.\.\/(?:photos|videos|fichiers)\/([^"')\s,?#]+)/g, (tout, n) => imports[n] || tout) : t, tous = o => { for (const k in o) o[k] = f(o[k]); };
  out.css = f(out.css); tous(out.textes); out.ajouts.forEach(x => { x.html = f(x.html); }); (out.copies || []).forEach(x => { x.h = f(x.h); }); for (const s in out.attrs) tous(out.attrs[s]);
  return out;
}
const adresseSite = u => { const n = u && Object.keys(imports).find(k => imports[k] === u); return n ? `../${(site.videos || []).includes(n) ? "videos" : (site.fichiers || []).includes(n) ? "fichiers" : "photos"}/${n}` : u; };      // et l'inverse, pour ce qu'on relit dans la page
function valide() {                   // une modification est finie : on la garde pour « Annuler » et on range
  if (Parties.menage()) rendu();      // une partie d'un module sans réglage ne laisse rien (mod-parties.js)
  if (Zones.menage()) rendu();        // un onglet retiré part avec ses objets, un onglet dupliqué a les siens (zones.js)
  Filtres.ajuste();                   // les retouches faites de carreaux suivent la taille de leur objet (plus-filtres.js)
  Formes.ajuste();                    // une forme de la banque se refait aux nouvelles proportions de son objet (formes.js)
  if (porteeRend()) rendu();          // un réglage propre à cette page retiré d'un coup : le réglage commun revient (portee.js)
  if (Dessins.menage()) rendu();      // les pièces d'un dessin du site ne restent notées que si un réglage s'en sert (dessins.js)
  noteNatures(); oublieTablettes();   // ce que l'automatique des tablettes doit savoir (tablette.js)
  let j = JSON.stringify(P);
  if (j === dernier) return;
  if (Zones.note()) j = JSON.stringify(P);      // la hauteur de ce que contient un onglet, un volet, un bloc
  oublieOrigines();                   // les valeurs de départ se relisent : un réglage posé sur une zone change ce que reçoivent ses textes (origine.js)
  const pas = Fil.pas(dernier, j); dernier = j; range(pas); Fil.pose(pas); porteeAJour(); Verifie.suit();      // une étape de plus dans le fil des actions, avec ce qu'elle change dans le fichier (fil.js)
}
function recule(de) { Fil.recule(de === pile); }      // le dernier geste se défait (de : pile) ou se refait (de : avenir), sans changer de page ; ⌘Z y va d'abord, s'il le faut (Fil.annule)

/* ---------- repérer les éléments ---------- */
function trouve(s) { try { return !s || !doc ? null : Pareils.est(s) ? Pareils.tenu(s) : doc.querySelector(s); } catch (e) { return null; } }
const guilCss = v => String(v).replace(/["\\]/g, "\\$&");
function entreeMenu(el) {             // l'entrée d'un menu du gabarit dont el est le lien ou la balise (mepMenuLit, applique.js), si son adresse la désigne sans doute possible
  if (!el.closest || !el.closest("nav")) return null;
  for (const N of mepMenusDe(doc)) {
    if (!N.C || !N.C.contains(el)) continue;
    const tous = []; N.items.forEach(it => { tous.push(it); it.sous.forEach(x => tous.push(x)); }); Object.keys(N.copies).forEach(k => tous.push(N.copies[k]));
    const o = tous.find(x => x.a === el || x.n === el), v = o ? o.a.getAttribute("href") : null;
    if (v == null || N.C.querySelectorAll(`a[href="${guilCss(v)}"]`).length !== 1) return null;
    return { C: N.C, a: o.a, v };
  }
  return null;
}
function entreeMenuDe(el) {           // l'entrée (lien ou balise de premier niveau, ou de sous-menu) d'un menu du site qui suit le plan, pour el : { N, o, sous }
  if (!el || !el.closest || !el.closest("nav") || sansMenu()) return null;
  for (const N of mepMenusDe(doc)) {
    if (!N.suit || !N.C || !N.C.contains(el)) continue;
    for (const it of N.items) { if (it.n === el) return { N, o: it }; const s = it.sous.find(x => x.n === el); if (s) return { N, o: s, sous: true }; }
    const c = Object.keys(N.copies).map(k => N.copies[k]).find(x => x.n === el);
    if (c) return { N, o: c, sous: c.n.parentNode !== N.C };
  }
  return null;
}
function rangeMenu(e, vers, avant) {  // dans la page ou dans les calques, un lien de menu glissé avant (ou après) son voisin : la même chose dans le plan du site
  const a = entreeMenuDe(e), b = entreeMenuDe(vers), plan = planSite();
  const lieu = m => { const h = m && m.o.a.getAttribute("href"), f = m && (m.o.f || mepFichier(h)); for (let i = 0; m && i < plan.length; i++) { const x = plan[i]; if (f ? x.f === f : !x.f && x.href === h) return { i }; const j = (x.sous || []).findIndex(y => f ? y.f === f : !y.f && y.href === h); if (j >= 0) return { i, j }; } return null; };
  const la = lieu(a), lb = lieu(b);
  if (!la || !lb || (la.j == null) !== (lb.j == null) || (la.j != null && la.i !== lb.i)) { dit("L'ordre du menu est celui des pages du site : il se règle dans la fenêtre « Pages »."); fenetrePages(); return; }
  const liste = la.j != null ? plan[la.i].sous : plan, x = liste[la.j != null ? la.j : la.i], y = liste[lb.j != null ? lb.j : lb.i];
  liste.splice(liste.indexOf(x), 1); liste.splice(liste.indexOf(y) + (avant ? 0 : 1), 0, x);
  fixePlan(plan); apresPlan();
  dit("Le menu suit le plan des pages : ce changement vaut pour toutes les pages du site.");
}
function selecteur(el, auRang) {      // le repère d'un élément. auRang : comme avant que les menus suivent le plan des pages (pour retrouver d'anciens réglages)
  if (el.tagName === "MEP-A") return `mep-a[data-id="${el.getAttribute("data-id")}"]`;
  if (el.tagName === "MEP-S") return `mep-s[data-id="${el.getAttribute("data-id")}"]`;
  const parts = [];
  while (el && el !== doc.body && el.nodeType === 1) {
    const tag = el.tagName.toLowerCase();
    if (el.hasAttribute("data-mep-c")) { parts.unshift(`[data-mep-c="${el.getAttribute("data-mep-c")}"]`); return parts.join(">"); }      // une copie faite dans l'appli (copies.js)
    if (el.hasAttribute("data-mep-j")) { parts.unshift(`[data-mep-j="${el.getAttribute("data-mep-j")}"]`); return parts.join(">"); }      // une date de l'agenda : son jour, pas son rang (nommeDates, copies.js)
    if (el.id && doc.querySelectorAll("#" + CSS.escape(el.id)).length === 1) { parts.unshift("#" + CSS.escape(el.id)); return parts.join(">"); }
    const c = el.classList && el.classList[0];
    if (c && !/^(is-|on$|in$|vu$|visible|active|open|mep-)/.test(c)) { const s = tag + "." + CSS.escape(c); if (doc.querySelectorAll(s).length === 1) { parts.unshift(s); return parts.join(">"); } }
    const m = auRang ? null : entreeMenu(el);      // un lien de menu se repère par son adresse, pas par son rang : ses réglages le suivent quand le plan des pages le déplace
    if (m) {
      const q = `a[href="${guilCss(m.v)}"]`, part = el === m.a ? q : m.a.parentNode === el ? `${tag}:has(>${q})` : null;
      if (part) { parts.unshift(part); return selecteur(m.C) + " " + parts.join(">"); }
    }
    let i = 1, f = el; while ((f = f.previousElementSibling)) if (f.tagName === el.tagName) i++;
    parts.unshift(`${tag}:nth-of-type(${i})`);
    el = el.parentElement;
  }
  parts.unshift("body");
  return parts.join(">");
}
/* Les liens des menus du gabarit se repéraient par leur rang ; depuis que les menus suivent le plan des pages, ils se repèrent par leur adresse.
   carteMenu lit, sur la page ouverte, l'ancien repère de chaque élément d'un menu et le nouveau : à faire tant que les menus sont dans l'ordre
   où ces anciens repères ont été notés, donc à l'ouverture de la page, avant qu'un plan soit posé. */
const cartesMenu = {};                // par version : la carte lue sur une page du gabarit telle qu'il l'a faite (pour les autres pages de la version)
function carteMenu() {
  const c = {};
  mepMenusDe(doc).forEach(N => { if (N.C) N.C.querySelectorAll("*").forEach(e => { if (e.closest("mep-a")) return; const a = selecteur(e, true), b = selecteur(e); if (a !== b) c[a] = b; }); });
  return c;
}
function renommeCles(o, c) {          // dans une page ouverte (P) ou une entrée du fichier : les repères connus de la carte prennent leur nouveau nom. Rend leur nombre
  let n = 0;
  const neuf = s => (s && Object.prototype.hasOwnProperty.call(c, s) ? (n++, c[s]) : s);
  ["el", "com"].forEach(z => { if (!o[z]) return; const el = {}; for (const s in o[z]) el[Object.prototype.hasOwnProperty.call(c, s) && !(c[s] in o[z]) ? (n++, c[s]) : s] = o[z][s]; o[z] = el; });      // un réglage déjà noté sous le nouveau nom garde la place
  for (const s in o.el || {}) chaqueGeo(o.el[s], g => { if (g.ancre) g.ancre = neuf(g.ancre); });
  (o.aj || []).forEach(a => { if (a.dans) a.dans = neuf(a.dans); });
  if (o.ord) { const ord = {}; for (const s in o.ord) ord[neuf(s)] = o.ord[s]; o.ord = ord; }
  return n;
}
function normaliseMenus() {           // à l'ouverture d'une page, avant de rien poser : les anciens repères de ses liens de menu prennent leur nouveau nom
  if (!doc || !mepMenusDe(doc).some(N => N.C)) return;
  const pur = carteMenu();
  if (!coquePage(page) && !cartesMenu[version]) cartesMenu[version] = pur;
  let c = pur;
  if (Object.keys(P.ord || {}).length || P.cop.length) { const o = compile(P.el, P.aj, P.ord, P.sec, P.cop); mepOrdonne(doc, o.ordre, o.sections, o.copies); c = carteMenu(); }      // l'ordre des zones de cette page a été changé : ses repères ont été notés dans cet ordre-là
  if (renommeCles(P, c)) Fil.redit();      // sans pas de plus dans « Annuler » : rien n'a changé pour la personne
  if (planGarde()) Fil.muet(migreClesMenu);   // un plan est posé : aucune page de la version ne doit garder d'ancien repère (une reprise de l'historique a pu en ramener)
}
function migreClesMenu() {            // les autres pages de la version : mêmes menus, mêmes repères à renommer, et leurs réglages retraduits
  const c = cartesMenu[version] || (doc && !coquePage(page) && !menuSorti() ? carteMenu() : null), v = version + "/";
  if (!c || !Object.keys(c).length) return;
  Object.keys(store.pages).forEach(k => {
    if (k.indexOf(v) || k === cle() || k === clePartout()) return;      // la page ouverte et ce qui est commun à toutes passent par P
    const e = store.pages[k];
    if (renommeCles(e, c)) { e.out = sortie(k, e); marque(k); }
  });
  if (renommeCles(P, c)) { Fil.redit(); range(); }
}
const bruit = e => BRUIT.test(e.tagName) || (e.classList && (e.classList.contains("vbar") || e.classList.contains("mepf-x")));      // mepf-x : la croix d'une fenêtre surgissante (elle se règle avec sa fenêtre)
const texteDirect = e => [].some.call(e.childNodes, n => (n.nodeType === 3 || /^MEP-(TX|LX|V)$/.test(n.nodeName)) && n.textContent.trim());      // mep-tx : un texte dont les lettres bougent en ce moment (anime-texte.js)
const estFeuille = e => e.tagName === "MEP-A" || (e.tagName !== "MEP-S" && (MEDIA.test(e.tagName) || !e.firstElementChild || texteDirect(e)));      // une section ajoutée, même vide, reste une zone
const estFond = e => /(^|[-_])(bg|fond|background)([-_]|$)/i.test(String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className || ""));
function mediaDeFond(e) {             // une image ou une vidéo posée en fond de sa section : dans une boîte « fond » du gabarit, fixée à l'écran, ou étalée derrière tout le contenu
  if (e.tagName !== "IMG" && e.tagName !== "VIDEO") return false;
  const S = sectionDe(e); if (!S || S === doc.body || S === e) return false;
  const rs = S.getBoundingClientRect(), re = e.getBoundingClientRect();
  const grand = (re.width >= rs.width * 0.6 && re.height >= rs.height * 0.6) || (re.width >= win.innerWidth * 0.6 && re.height >= win.innerHeight * 0.6);      // un fond est grand : il couvre l'essentiel de sa section, ou de l'écran s'il y est fixé (un aperçu ou un logo fixés à l'écran n'en sont pas)
  for (let x = e; x && x !== S; x = x.parentElement) {
    if (x.tagName === "MEP-A") return false;
    if (x !== e && estFond(x)) return true;
    if (!grand) continue;
    const cs = win.getComputedStyle(x);
    if (cs.position === "fixed") return true;
    if (cs.position === "absolute" && (cs.pointerEvents === "none" || !(parseInt(cs.zIndex) > 0))) { const r = x.getBoundingClientRect(); if (r.width >= rs.width * 0.9 && r.height >= rs.height * 0.9) return true; }
  }
  return false;
}
function fondsDe(S) {                 // les images et vidéos de fond d'une section, sinon ses boîtes « fond » : pour les atteindre d'un clic depuis le volet de droite
  if (!S || S === doc.body) return [];
  const r = [].filter.call(S.querySelectorAll("img,video"), mediaDeFond);
  if (!r.length) S.querySelectorAll("*").forEach(x => { if (!x.closest("mep-a") && !bruit(x) && estFond(x) && win.getComputedStyle(x).display !== "none") r.push(x); });
  return r.slice(0, 4);
}
function partVue(el, r) {             // ce qu'on voit d'un élément que sa section découpe (image fixée à l'écran, fond plus grand que sa bande) ; rien s'il se voit en entier ou presque
  let l = r.left, t = r.top, d = r.right, b = r.bottom, fixe = false;
  const S = sectionDe(el);
  for (let x = el; x && x !== doc.body && x !== doc.documentElement; x = x.parentElement) {
    const cs = win.getComputedStyle(x);
    if (cs.position === "fixed") fixe = true;
    if (x !== el && (cs.overflowX !== "visible" || cs.overflowY !== "visible" || cs.clipPath !== "none")) { const q = x.getBoundingClientRect(); l = Math.max(l, q.left); t = Math.max(t, q.top); d = Math.min(d, q.right); b = Math.min(b, q.bottom); }
    if (x === S) break;
  }
  if (d - l < 2 || b - t < 2) return null;
  const part = (d - l) * (b - t) / Math.max(1, r.width * r.height);
  return part < 0.98 && (fixe || mediaDeFond(el)) ? { left: l, top: t, width: d - l, height: b - t } : null;      // tout autre objet que sa section découpe garde son cadre entier et ses poignées
}
function estObjet(e) {                // un objet « au bout » : texte, image, bouton, ajout… (pas une zone, pas un morceau de texte)
  if (estSep(e)) return false;        // un séparateur tient au bord de sa section : ni le cadre de sélection ni les repères aimantés ne le prennent (separateurs.js)
  if (e.tagName === "MEP-A") return !e.__mepZ && !Zones.cache(e);      // ni la zone d'un module, ni ce que cache un onglet, un volet fermé (zones.js)
  if (bruit(e) || e.ownerSVGElement || e.closest("mep-a") || !estFeuille(e)) return false;
  for (let p = e.parentElement; p && p !== doc.body; p = p.parentElement) if (texteDirect(p)) return false;
  const cs = win.getComputedStyle(e);
  return cs.display !== "none" && cs.visibility !== "hidden" && cs.pointerEvents !== "none";
}
function nomDe(el) {
  if (el.tagName === "MEP-A") return TYPES[el.getAttribute("data-type")] || "Ajout";
  if (el.tagName === "MEP-S" && el.parentElement && el.parentElement.tagName === "MEP-F") return "Fenêtre surgissante";
  if (estSepSite(el)) return estGroupeSep(el) ? "Séparateur" : "Couche de séparateur";
  if (el !== doc.body && el.tagName !== "IMG" && el.tagName !== "VIDEO" && estFond(el)) return "Fond";
  if (Dessins.estDessin(el)) return Dessins.nom(el);
  let n = NOMS[el.tagName] || el.tagName.toLowerCase();
  if (el.tagName === "A" && /btn|bouton|button|cta/i.test(el.className)) n = "Bouton";
  if (estPhoto(el)) n = "Photo";      // une vignette que le site ouvre en grand (listes.js)
  if ((el.tagName === "IMG" || el.tagName === "VIDEO") && mediaDeFond(el)) n += " de fond";
  return n;
}
function etiquette(el) {              // un nom lisible, gardé avec les réglages (pour les retrouver si la page change)
  const im = el.tagName === "IMG" ? el : estPhoto(el) ? el.querySelector("img") : null, t = (im ? im.getAttribute("alt") || "" : estFeuille(el) && !/^(boite|film)$/.test(el.getAttribute("data-type")) ? el.textContent || "" : "").replace(/\s+/g, " ").trim();
  return nomDe(el) + (t ? " · " + (t.length > 36 ? t.slice(0, 36) + "…" : t) : "");
}
function drapeaux(it, e) {            // ce qu'il faut savoir de l'élément pour que les réglages prennent
  const cs = e ? win.getComputedStyle(e) : null;
  delete it.ib; delete it.zp; delete it.rz; delete it.mi; delete it.cb;
  if (cs && cs.display === "inline") it.ib = 1;
  if (cs && cs.position === "static") it.zp = 1;
  if (cs && cs.boxSizing === "content-box" && !/^MEP-/.test(e.tagName)) it.cb = 1;      // le gabarit compte sa taille sans ses marges intérieures ni sa bordure : le volet et les poignées, eux, montrent la taille entière
  if (cs && !/^MEP-/.test(e.tagName)) { const m = [cs.minWidth, cs.minHeight].map(v => /px$/.test(v) ? Math.round(parseFloat(v)) : 0); if (m[0] || m[1]) it.mi = m; }      // la plus petite taille que le gabarit lui laisse (un bouton) : une largeur ou une hauteur réglée plus petite passe outre
  if (cs && /^(IMG|VIDEO)$/.test(e.tagName)) { const c = it.c || {}, r = parseFloat(cs.borderTopLeftRadius); if (r > 0 && !/%/.test(cs.borderTopLeftRadius) && !c.rond && !c.rayons && c.rayon == null) it.rz = r; }      // les coins que le gabarit donne à une image : à refaire quand elle est grossie dans son cadre
  if (e) { it.nom = etiquette(e); noteCalques(it, e); }
}
/* Pour bordSuitDecoupe (moteur.js), de quoi peindre une bordure qui suit la découpe d'un élément du site. it.pa : 1 son ::after est libre, 2 son ::before l'est,
   4 un calque y demande « position:relative », 8 un filtre peut s'y poser (pas d'objet fixé à l'écran dedans, qu'un filtre décrocherait) ; it.tb : sa taille ;
   it.gf : les filtres que le gabarit lui donne, que le filtre de la bordure ne doit pas chasser ; it.rx : les coins qu'il lui donne. */
function calquesLibres(e, avant) {
  if (!e) return 0; if (e.tagName === "MEP-A") return 3;
  if (SANS_CALQUE.test(e.tagName)) return 8;      // une image, une vidéo : pas de calque à elles, un filtre
  let fixe = false, pose = false;
  [...e.querySelectorAll("*")].forEach(x => { const p = win.getComputedStyle(x).position; if (p === "fixed") fixe = true; else if (p === "absolute" && x.offsetParent !== e) pose = true; });
  const filtre = fixe ? 0 : 8, libre = q => { const p = win.getComputedStyle(e, q); return /^(none|normal)$/.test(p.content) || p.zIndex === "2147483000" || p.getPropertyValue("--mep-q").trim() === "1"; };      // le calque est déjà le nôtre (bordSuitDecoupe, calqueVide)
  const cs = win.getComputedStyle(e); if (!/^visible( visible)?$/.test(cs.overflow)) return filtre;      // il couperait le calque au ras de la bordure
  let r = (libre("::after") ? 1 : 0) | (libre("::before") ? 2 : 0);
  if (r && (cs.position === "static" || (avant & 4))) { if (pose) return filtre; r |= 4; }      // « position:relative » décrocherait les objets posés dedans
  return r | filtre;
}
function noteCalques(it, e) {
  it.pa = calquesLibres(e, it.pa); if (e.tagName === "MEP-A") return;
  if (e.offsetWidth > 0 && e.offsetHeight > 0) it.tb = [e.offsetWidth, e.offsetHeight];
  const cs = win.getComputedStyle(e), f = cs.filter, c = it.c || {}, r = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(k => cs[`border${k}Radius`] || "");
  if (!c.rond && !c.rayons && c.rayon == null) { if (r.every(v => /^\d+%$/.test(v) && parseFloat(v) >= 50)) it.rx = "50%"; else if (r.some(v => parseFloat(v) > 0) && r.every(v => /^[\d.]+px$/.test(v))) it.rx = r.map(parseFloat); else delete it.rx; }      // les coins que le gabarit lui donne
  if (!/mep-/.test(f) && !(c.fil && Object.keys(c.fil).some(k => c.fil[k] != null)) && !(c.omb && c.omb.forme)) { if (f && f !== "none") it.gf = f; else delete it.gf; }
}
/* Dans une rangée ou une colonne du gabarit (« flex »), c'est elle qui partage la place : une largeur (une hauteur dans une colonne) réglée n'y ferait rien,
   ou s'arrêterait en route. it.rg le retient par appareil ({ d: "r", m: "c" }) : declGeo (moteur.js) l'en dégage dès que cette taille est réglée. */
function noteRangee(it, e) {
  if (!e || /^MEP-/.test(e.tagName)) return;
  let p = e.parentElement, cs; while (p && (cs = win.getComputedStyle(p)).display === "contents") p = p.parentElement;
  if (p && /flex$/.test(cs.display)) (it.rg = it.rg || {})[appareil] = /^column/.test(cs.flexDirection) ? "c" : "r";
}
const communAuSite = e => !!e && !!doc && e !== doc.body && e !== doc.documentElement && doc.body.contains(e) && !!doc.querySelector("main") && !e.closest("main,mep-a,mep-s,mep-f,mep-c,mep-o");      // un élément du gabarit hors du contenu de la page : il est le même sur toutes les pages
function itemDe(s, creer) {
  if (!s) return null;
  if (!P.el[s] && creer) {
    const e = trouve(s);
    P.el[s] = { d: {}, m: {}, c: {} }; drapeaux(P.el[s], e);
    if (Parties.est(s)) ;
    else if (Pareils.est(s)) { P.el[s].partout = true; P.el[s].nom = "Tous les pareils · " + nomDe(e); }
    else if (communAuSite(e) && !estAjout(s) && !estSection(s) && !Entetes.aPart(e)) P.el[s].partout = true;      // l'en-tête, les menus, le pied de page : un réglage y vaut d'office pour toutes les pages (« Vaut pour », portee.js, le change)
  }
  const it = P.el[s];
  if (creer && it.partout && !estAjout(s) && !estSection(s) && s !== "body" && !Pareils.est(s) && Entetes.aPart(trouve(s))) { (P.com = P.com || {})[s] = copie(it); delete P.com[s].partout; delete it.partout; }      // l'en-tête de cette page est réglé à part (entetes.js) : ce qu'on change dedans ne touche pas les autres
  if (it) { it.d = it.d || {}; it.m = it.m || {}; it.c = it.c || {}; }
  if (creer && it && it.apart && !it.nom) drapeaux(it, trouve(s));      // réglé à part sans avoir jamais été touché
  if (creer && it && !estAjout(s) && !Pareils.est(s)) noteRangee(it, trouve(s));
  if (creer && it && s === "body") porteeDoffice(it);      // ce qui vaut d'office pour toutes les pages (portee.js)
  if (it && it.pa === undefined && !estAjout(s)) { const e = trouve(s); if (e) noteCalques(it, e); }      // noté avant que les bordures suivent la découpe
  if (creer && it && !it.nat && !Pareils.est(s) && !placeAuto(s, it)) { const n = natureDe(trouve(s), it); if (n) it.nat = n; }      // sa place naturelle sur ordinateur, avant qu'on le déplace : elle sert sur tablette (tablette.js)
  return it;
}
const item = creer => itemDe(sel, creer);
const ajoutDe = s => s && estAjout(s) ? P.aj.find(a => s === cleAjout(a)) : null;
const ajout = () => ajoutDe(sel);
const geoDe = (s, creer) => { const it = itemDe(s, creer); return !it ? {} : appareil === "t" ? geoTablette(s, it, creer) : it[appareil]; };      // sa place sur l'appareil regardé ; sur tablette, celle que l'automatique lui donne tant qu'il n'en a pas une à lui
const geo = creer => geoDe(sel, creer);
const verrou = s => Pareils.est(s) || !!(P.el[s] && P.el[s].ver);      // tous les pareils à la fois : leur allure se règle, chacun garde sa place
function cibles() {                   // les objets choisis qu'on a le droit de bouger ; une boîte, une zone choisies emmènent ce qu'elles contiennent
  const l = sansContenu(sels).filter(s => !verrou(s) && trouve(s)), es = l.length > 1 ? l.map(trouve) : [];
  return es.length ? l.filter((s, i) => !es.some((e, j) => j !== i && e !== es[i] && e.contains(es[i]))) : l;
}
function choisit(el, plus, seul) {    // plus : ajoute à la sélection (ou retire) · seul : cet objet-là, sans emmener son groupe
  finTexte(); el = Zones.hors(el);    // le vide d'un onglet, d'un volet : le module
  jalonSel = null;                    // un objet choisi, ou plus rien : le repère choisi ne l'est plus
  const s = el && el !== doc.documentElement ? selecteur(el) : null, u = !s ? [] : seul ? [s] : Groupes.unite(el, Groupes.contexte());      // un objet groupé emmène son groupe, tant qu'on n'y est pas entré (groupes.js)
  if (plus && s) {
    if (u.every(x => sels.includes(x))) { sels = sels.filter(x => !u.includes(x)); sel = sels[sels.length - 1] || null; } else { sels = sels.filter(x => !u.includes(x)).concat(u); sel = Groupes.principal(u, el); }
  } else { sels = u; sel = Groupes.principal(u, el); }
  suitSurvol();                       // en mode Survol, l'objet choisi se montre survolé (survol.js)
  suitDevoile();                      // ce que le site cache tant qu'on ne clique pas s'ouvre pour l'objet choisi (etats.js)
  cote = "haut";
  peint();
  surveilleOrigine();                 // la page peut encore bouger juste après (origine.js)
}
/* La boîte d'un élément à l'écran. Une image du site grossie dans son cadre déborde de lui, et la page l'y découpe : sa boîte est ce cadre. */
const rectSansZoom = (e, it) => { const r = e.getBoundingClientRect(), z = zoomImage((it || {}).c); if (!z || !r.width) return r; const [x, y] = pointCadre(it.c), w = r.width / z, h = r.height / z; return new DOMRect(r.left + w * x / 100 * (z - 1), r.top + h * y / 100 * (z - 1), w, h); };
const rectNet = e => e.__mepLoupe && !mediaDeFond(e) ? rectSansZoom(e, e.__mepLoupe) : e.getBoundingClientRect();
const rectPage = e => { const r = rectNet(e); return { l: r.left + win.scrollX, t: r.top + win.scrollY, r: r.right + win.scrollX, b: r.bottom + win.scrollY }; };
const union = rs => rs.length ? { l: Math.min(...rs.map(r => r.l)), t: Math.min(...rs.map(r => r.t)), r: Math.max(...rs.map(r => r.r)), b: Math.max(...rs.map(r => r.b)) } : null;

/* ---------- la scène : cadre, zoom, calque de sélection ---------- */
/* La largeur de travail sur ordinateur : 1280 px au moins (réduite à l'écran s'il le faut). C'est la largeur des plus petits
   écrans d'ordinateur courants : ce qui se voit ici se voit partout, et les gabarits du site y ont déjà leur mise en page
   définitive, celle des écrans plus larges (la version « wix » est dessinée pour 1264 px, centrée au-delà). */
const LARGE = 1280;
function cadrage(mini) {              // la taille du cadre de la page et son zoom, pour une largeur de travail donnée
  const W = vue.clientWidth, H = vue.clientHeight, large = appareil === "m" ? 390 : appareil === "t" ? TAB.large : Math.max(W, mini || LARGE), z = zoomVoulu || (appareil === "m" ? 1 : Math.min(1, W / large));
  return { W, H, large, z, l: large + "px", h: H / z + "px" };
}
function taille() {
  const { W, H, large, z } = cadrage();
  zoom = z;
  cadre.style.width = large + "px"; cadre.style.height = H / zoom + "px";
  cadre.style.transform = `scale(${zoom})`; cadre.style.left = Math.max(0, (W - large * zoom) / 2) + "px";
  vue.style.overflowX = large * zoom > W + 1 ? "auto" : "hidden";
  if (doc) doc.documentElement.style.setProperty("--mep-zoom", zoom);      // une ligne s'attrape sur la même largeur à l'écran, quel que soit le zoom (lignes.js)
}
function angleDe(v) {
  const m = /(-?[\d.]+(?:e-?\d+)?)(deg|rad|turn|grad)\s*$/.exec(v || "");
  if (!m) return 0;
  const n = parseFloat(m[1]);
  return m[2] === "deg" ? n * Math.PI / 180 : m[2] === "rad" ? n : m[2] === "turn" ? n * 2 * Math.PI : n * Math.PI / 200;
}
function repere(el) {                 // centre, taille, angle et échelle d'un élément, dans la scène
  const r = el.getBoundingClientRect(), f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect();
  const cs = win.getComputedStyle(el), m = cs.transform && cs.transform !== "none" ? new DOMMatrix(cs.transform) : null;
  const B = portee(el) ? tourBoites(el) : null;      // dans une boîte ou une section penchée ou agrandie : il l'est avec elle (boites.js)
  const ang = (B ? B.a : 0) + (B ? B.sens : 1) * ((m ? Math.atan2(m.b, m.a) : 0) + angleDe(cs.rotate)), ech = (B ? B.k : 1) * (m ? Math.hypot(m.a, m.b) : 1) * Math.abs(parseFloat(cs.scale) || 1) * zoomDe(el);
  let w = el.offsetWidth, h = el.offsetHeight;
  if (w == null) { w = parseFloat(cs.width); h = parseFloat(cs.height); if (cs.boxSizing !== "border-box") { w += parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight); h += parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); } }      // un dessin (svg) : sa vraie taille, même tourné
  if (!(w || h)) { w = r.width / ech; h = r.height / ech; }
  const q = estSepSite(el) ? cadreSep(el) : null;      // un séparateur du site : le cadre entoure ses couches (sa boîte, elle, couvre toute la section)
  if (q) return { cx: f.left - s.left + (q.left + q.width / 2) * zoom, cy: f.top - s.top + (q.top + q.height / 2) * zoom, w: q.width, h: q.height, ang: 0, ech: 1, rien: false, coupe: 1, sep: 1 };
  if (el.__mepLoupe && !mediaDeFond(el)) {      // une image du site grossie dans son cadre : on montre le cadre
    const c = el.__mepLoupe.c, z = zoomImage(c), [x, y] = pointCadre(c), k = ech / z, dx = (1 - z) * (x / 100 - 0.5) * w * k, dy = (1 - z) * (y / 100 - 0.5) * h * k, ca = Math.cos(ang), sa = Math.sin(ang);
    return { cx: f.left - s.left + (r.left + r.width / 2 - dx * ca + dy * sa) * zoom, cy: f.top - s.top + (r.top + r.height / 2 - dx * sa - dy * ca) * zoom, w, h, ang, ech: k, rien: !r.width && !r.height };
  }
  const vu = el.tagName !== "MEP-A" && el.tagName !== "MEP-S" && el !== doc.body && Math.abs(ang) < 1e-3 && r.width && r.height ? partVue(el, r) : null;
  if (vu) return { cx: f.left - s.left + (vu.left + vu.width / 2) * zoom, cy: f.top - s.top + (vu.top + vu.height / 2) * zoom, w: vu.width / ech, h: vu.height / ech, ang: 0, ech, rien: false, coupe: 1 };      // un fond fixé à l'écran, ou plus grand que sa bande : le cadre entoure ce qu'on en voit, et ne grandit pas quand on le zoome
  return { cx: f.left - s.left + (r.left + r.width / 2) * zoom, cy: f.top - s.top + (r.top + r.height / 2) * zoom, w, h, ang, ech, rien: !r.width && !r.height };
}
function pointDe(p, ux, uy) {         // un point du cadre d'un élément (ux, uy de -1 à 1 depuis son centre), dans la scène
  const k = p.ech * zoom, x = ux * p.w / 2, y = uy * p.h / 2, c = Math.cos(p.ang), s = Math.sin(p.ang);
  return { x: p.cx + (x * c - y * s) * k, y: p.cy + (x * s + y * c) * k };
}
const versScene = (x, y) => { const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(); return { x: f.left - s.left + (x - win.scrollX) * zoom, y: f.top - s.top + (y - win.scrollY) * zoom }; };   // d'un point de la page à la scène
function margeCadre(p, a) {           // le vide laissé entre un objet et son cadre : les poignées ne recouvrent pas une ligne, ni un objet tout petit ou très fin
  const k = p.ech * zoom, w = p.w * k, h = p.h * k;
  if (!a || p.coupe || a.type === "texte") return 0;
  if (a.type === "ligne") return 14 + (+a.data.ep || 4) / 2 * zoom;
  return Math.min(w, h) < 16 ? (28 - Math.min(w, h)) / 2 : Math.max(w, h) < 40 ? (40 - Math.max(w, h)) / 2 : 0;
}
function boite(p, classe, nom, marge) {
  const b = document.createElement("div"), k = p.ech * zoom, m = marge || 0;
  b.className = "boite " + classe + (p.coupe ? " coupe" : "");
  b.style.cssText = `left:${p.cx - p.w * k / 2 - m}px;top:${p.cy - p.h * k / 2 - m}px;width:${p.w * k + 2 * m}px;height:${p.h * k + 2 * m}px;transform:rotate(${p.ang}rad)`;
  if (nom) b.innerHTML = `<span class="nom">${esc(nom)}</span>`;
  calque.appendChild(b);
  return b;
}
function peintGuides() {             // ce qui accompagne un geste : les traits d'alignement, l'étiquette de mesure
  guides.forEach(l => {               // les repères aimantés : traits, et écarts égaux
    const t = document.createElement("div"), u = l.x != null ? versScene(l.x, l.a) : versScene(l.a, l.y), v = l.x != null ? versScene(l.x, l.b) : versScene(l.b, l.y);
    t.className = "guide" + (l.ecart ? " ecart" : "");
    t.style.cssText = l.x != null ? `left:${u.x}px;top:${u.y}px;height:${v.y - u.y}px;width:0` : `left:${u.x}px;top:${u.y}px;width:${v.x - u.x}px;height:0`;
    if (l.ecart) t.innerHTML = `<b>${l.ecart}</b>`;
    calque.appendChild(t);
  });
  if (bulle) { const t = document.createElement("div"); t.className = "bulle"; t.textContent = bulle.t; t.style.cssText = `left:${bulle.x + 14}px;top:${bulle.y + 16}px`; calque.appendChild(t); }
}
const POIGNEES = [["nw", -1, -1], ["n", 0, -1], ["ne", 1, -1], ["e", 1, 0], ["se", 1, 1], ["s", 0, 1], ["sw", -1, 1], ["w", -1, 0]];
function calqueAJour() {              // redessine le cadre de sélection quand quelque chose a bougé
  if (!doc || mode !== "edit") { if (rec) finRec(true); if (signature || calque.firstChild) { calque.textContent = ""; signature = ""; } return; }
  if (rec) { recadreAJour(); return; }      // une image se recadre : ses poignées à elle (recadrer.js)
  if (outil === "decouper" && decoupeAJour()) return;      // le contour de l'objet choisi, avec ses points (decouper.js)
  const e = sel && trouve(sel), a = ajout(), g = geo();
  const ps = survol && survol !== e && survol.isConnected && !(depart && depart.bouge) ? repere(survol) : null, p = e ? repere(e) : null;
  const autres = (Pareils.la() ? Pareils.autres() : sels.filter(s => s !== sel).map(trouve).filter(Boolean)).map(repere);
  const bd = e && g.bords && g.bords[cote] && g.bords[cote].type === "libre" && !g.forme ? g.bords[cote] : null;
  const defile = guides.length || cadreSel ? [win.scrollX, win.scrollY] : 0;
  const LS = liensSurvol();      // en mode Survol : la place normale, la flèche vers la place survolée, les traits vers ce qui apparaît (survol.js)
  const DS = Dessins.cadres();      // la pièce choisie d'un dessin du site (dessins.js)
  const vise = boiteVisee && trouve(boiteVisee), pv = vise ? repere(vise) : null;      // la boîte où va entrer ce qu'on glisse (boites.js)
  const GR = Groupes.vue();      // plusieurs objets choisis : un seul cadre ; le groupe où l'on est entré, celui que la souris vise (groupes.js)
  const sig = JSON.stringify([pv, LS, ps, p, autres, sel, cote, appareil, zoom, !!enTexte, a && a.type === "ligne" ? [a.data.pts, a.data.ep, futur && [futur.x, futur.y]] : 0, bd ? bd.pts : 0, guides, cadreSel, bulle, defile, sel && verrou(sel), signeLigneP(), signeFxAu(), DS, Groupes.signe(GR)]);
  if (sig === signature) return;
  signature = sig; calque.textContent = "";
  if (GR.autour) boite(GR.autour.p, "gr-autour", GR.autour.nom);
  if (GR.V) boite(GR.V.p, "survol", GR.V.nom); else if (ps && !ps.rien) boite(ps, "survol", nomDe(survol), margeCadre(ps, survol.tagName === "MEP-A" && ajoutDe(selecteur(survol))));
  (GR.G && p ? autres.concat(p) : autres).forEach(q => { if (!q.rien) boite(q, "autre"); });
  if (pv && !pv.rien) boite(pv, "vise", nomBoite(boiteVisee));
  peintLiensSurvol(LS);
  DS.forEach(q => { const i = document.createElement("i"); i.className = q[4]; i.style.cssText = `left:${q[0]}px;top:${q[1]}px;width:${q[2]}px;height:${q[3]}px`; calque.appendChild(i); });
  if (outil === "pousser") peintLigneP();      // la coupure, et l'espace qu'elle ouvre (pousser.js)
  if (p && !p.rien && !enTexte) peintFxAu();      // la flèche des retouches, quand la rubrique « Effets » est ouverte (textures.js)
  peintGuides();
  if (cadreSel) {
    const u = versScene(Math.min(cadreSel.x0, cadreSel.x1), Math.min(cadreSel.y0, cadreSel.y1)), v = versScene(Math.max(cadreSel.x0, cadreSel.x1), Math.max(cadreSel.y0, cadreSel.y1)), t = document.createElement("div");
    t.className = "lasso"; t.style.cssText = `left:${u.x}px;top:${u.y}px;width:${v.x - u.x}px;height:${v.y - u.y}px`; calque.appendChild(t);
  }
  if (GR.G) { Groupes.peintCadre(GR.G); return; }
  if (!p || p.rien) return;
  const m = margeCadre(p, a), b = boite(p, verrou(sel) ? "verrou" : survolMontre === sel ? "survole" : "", (Pareils.la() ? Pareils.nom() + (Parties.la() ? "" : " · ") : verrou(sel) ? "🔒 " : "") + (Parties.la() ? "" : (P.el[sel] || {}).alias || nomDe(e)) + (survolMontre === sel ? " · survol" : enSurvol && estRevele(sel) ? " · apparaît au survol" : estTouche(sel) ? ` · au survol de « ${nomPar(svPin)} »` : ""), m), k = p.ech * zoom;
  if (enTexte || verrou(sel) || e === doc.body || (survolMontre === sel && !enSurvol)) return;      // l'état survolé qui se regarde seulement : ses poignées reviennent avec l'état ordinaire ; en mode Survol, elles règlent la place survolée (geoSurvol)
  const poignee = (c, x, y, titre, fn) => { const h = document.createElement("i"); h.className = "poignee " + c; h.style.left = x + "%"; h.style.top = y + "%"; h.title = titre; h.addEventListener("mousedown", fn); b.appendChild(h); };
  if (p.sep) { const bas = coinSep(e)[0] === "b"; poignee(bas ? "n" : "s", 50, bas ? 0 : 100, "Hauteur du séparateur", ev => tireSep(ev, e, bas)); return; }      // un séparateur du site : une seule poignée, du côté libre, règle sa hauteur
  if (p.coupe) {                        // un fond dont on ne voit qu'une part : il se cadre en le glissant, ou dans le volet ; la poignée du bas règle la hauteur de sa bande
    if (bandeDe(e)) poignee("s", 50, 100, "Hauteur de la bande", ev => tireBande(ev, e));
    return;
  }
  if (outil === "pousser" && !fenDe(sel)) {      // une seule poignée : agrandir, et pousser ce qui est dessous
    if (!FIXES[g.fixe] && !tientEcran(e) && !boiteDe(sel) && !(a && /^(ligne|separateur)$/.test(a.type))) poignee("s", 50, 100, sectionDe(e) === e ? "Hauteur de la section" : "Agrandir, et pousser ce qui est dessous", ev => tirePousse(ev, e));
    return;
  }
  if (e.tagName === "MEP-S") {          // une section ajoutée : seule sa hauteur se règle à la main ; une fenêtre surgissante : sa hauteur et sa largeur
    if (!fenDe(sel)) { poignee("s", 50, 100, "Hauteur de la section", ev => tireSection(ev, e)); return; }
    const f = FIXES[g.fp] || "mc";      // la poignée est du côté qui bouge : en face du bord de l'écran où la fenêtre est rangée
    if (g.hv == null) poignee(f[0] === "b" ? "n" : "s", 50, f[0] === "b" ? 0 : 100, "Hauteur de la fenêtre", ev => tireFen(ev, e, "h"));
    if (!g.lp) poignee(f[1] === "d" ? "w" : "e", f[1] === "d" ? 0 : 100, 50, "Largeur de la fenêtre", ev => tireFen(ev, e, "w"));
    return;
  }
  if (a && a.type === "separateur" && g.acc === "e" && !g.rot) {      // un séparateur ajouté, à son bord : comme ceux du site, une seule poignée, du côté libre, règle sa hauteur
    const bas = a.data.bord === "b";
    poignee(bas ? "n" : "s", 50, bas ? 0 : 100, "Hauteur du séparateur", ev => tire(0, bas ? -1 : 1)(ev, e, p));
    return;
  }
  const L = a && a.type === "ligne" ? boiteLigne(a.data) : null, sansH = hautAuto(a) || (L && (L[3] - L[1]) * p.h < 100), sansL = L && (L[2] - L[0]) * p.w < 100;      // une hauteur qui suit le contenu, une ligne toute droite : rien à étirer dans ce sens
  POIGNEES.forEach(([c, hx, hy]) => {
    if ((sansH && hy && (!hx || L)) || (sansL && hx)) return;
    const h = document.createElement("i"); h.className = "poignee " + c; h.style.left = (hx + 1) * 50 + "%"; h.style.top = (hy + 1) * 50 + "%";
    h.addEventListener("mousedown", ev => tire(hx, hy)(ev, e, p)); b.appendChild(h);
  });
  const r = document.createElement("i"); r.className = "poignee rot"; r.title = "Tourner (Maj : par pas de 15°)"; r.addEventListener("mousedown", ev => tourne(ev, e, p)); b.appendChild(r);
  if (m) { const t = document.createElement("i"); t.className = "poignee depl"; t.title = "Déplacer"; t.addEventListener("mousedown", deplacePoignee); b.appendChild(t); }
  const point = (hote, x, y, fn) => { const h = document.createElement("i"); h.className = "point"; h.title = "Glisser. Double-clic : retirer ce point"; h.style.left = x + "px"; h.style.top = y + "px"; h.addEventListener("mousedown", fn); hote.appendChild(h); return h; };
  const pose = (x, y, fn) => point(b, x * k + m, y * k + m, fn);
  if (L) {                              // les points d'une ligne, là où ils tombent sur la page (lignes.js)
    const V = vueLigne(sel);
    a.data.pts.forEach((q, i) => point(calque, ...V.vers(q), ev => tirePoint(ev, i)));
    if (futur) { const h = point(calque, futur.x, futur.y, () => {}); h.className = "point futur"; h.title = ""; }
  }
  if (bd) (bd.pts || []).forEach((pt, i) => {
    const [x, y] = { haut: [pt[0] * p.w, pt[1]], bas: [pt[0] * p.w, p.h - pt[1]], gauche: [pt[1], pt[0] * p.h], droite: [p.w - pt[1], pt[0] * p.h] }[cote];
    pose(x, y, ev => glissePoint(ev, p, (lx, ly) => {
      const t = cote === "haut" || cote === "bas" ? lx / p.w : ly / p.h, o = { haut: ly, bas: p.h - ly, gauche: lx, droite: p.w - lx }[cote];
      pt[0] = +Math.min(1, Math.max(0, t)).toFixed(3); pt[1] = Math.round(Math.max(0, o));
    }, () => { bd.pts.splice(i, 1); }));
  });
}
/* L'ascenseur : la barre de défilement de la page, dessinée par l'appli. Dans le cadre, la page n'a pas de barre à elle (voir brancheCadre) :
   là où les barres prennent de la place (Mac avec une souris, Windows), elle y perdrait 15 à 17 px et ne ferait plus la largeur de travail,
   et un navigateur qui compte ses largeurs d'écran sans la barre (Safari, donc l'appli Mac) la prendrait pour une tablette. */
let sigAsc = "";
function ascenseurAJour() {
  let s = "";
  if (doc && doc.body) {
    const total = doc.documentElement.scrollHeight, vu = doc.documentElement.clientHeight || win.innerHeight;
    if (total > vu + 1) { const f = frame.getBoundingClientRect(), sc = scene.getBoundingClientRect(); s = [total, vu, Math.round(win.scrollY), Math.round(Math.min(f.right, sc.right) - sc.left), scene.clientHeight - (document.body.classList.contains("regles") ? 20 : 0)].join(); }      // sous la règle du haut, quand elle est là
  }
  if (s === sigAsc) return;
  sigAsc = s; ascenseur.hidden = !s;
  if (!s) return;
  const [total, vu, y, droite, H] = s.split(",").map(Number), h = Math.max(32, Math.round(H * vu / total));
  ascenseur.style.left = droite - 12 + "px";
  cabine.style.height = h + "px"; cabine.style.top = Math.round((H - h) * Math.min(1, Math.max(0, y / (total - vu)))) + "px";
}
cabine.addEventListener("pointerdown", ev => {      // tirer la cabine fait défiler la page
  if (ev.button || !doc) return;
  ev.preventDefault();
  const y0 = ev.clientY, s0 = win.scrollY, course = Math.max(1, ascenseur.clientHeight - cabine.offsetHeight), reste = doc.documentElement.scrollHeight - (doc.documentElement.clientHeight || win.innerHeight);
  const bouge = e => win.scrollTo({ top: s0 + (e.clientY - y0) / course * reste, behavior: "instant" });
  const fin = () => {
    ascenseur.classList.remove("tenu"); ["pointermove", "pointerup", "pointercancel"].forEach((n, i) => cabine.removeEventListener(n, i ? fin : bouge));
    try { cabine.releasePointerCapture(ev.pointerId); } catch (err) {}
  };
  ascenseur.classList.add("tenu");
  try { cabine.setPointerCapture(ev.pointerId); } catch (err) {}      // la souris continue de la tenir au-dessus de la page
  cabine.addEventListener("pointermove", bouge); cabine.addEventListener("pointerup", fin); cabine.addEventListener("pointercancel", fin);
});
cabine.addEventListener("wheel", ev => { if (doc) win.scrollBy({ top: ev.deltaY / zoom, behavior: "instant" }); }, { passive: true });
(function boucle() {
  try {
    if (depart && depart.bouge && depart.vu && doc) {   // glisser près du haut ou du bas de l'écran fait défiler la page
      const y = depart.vu.clientY, H = win.innerHeight, pas = y < 36 ? -14 : y > H - 36 ? 14 : 0;
      if (pas) { const avant = win.scrollY; win.scrollBy(0, pas); if (win.scrollY !== avant) glisse(depart.vu); }
    }
    calqueAJour(); ascenseurAJour();
  } catch (e) {}
  requestAnimationFrame(boucle);
})();

/* ---------- gestes ---------- */
/* Pendant un geste, la page ne raccourcit pas : sinon le navigateur la fait défiler sous la souris, la poignée s'échappe, ce qu'on tire se croit déplacé, et
   Safari peut laisser une section peinte à son ancienne place. Au lâcher, la page défile d'abord là où elle doit s'arrêter, puis reprend sa hauteur. */
let tenue = null;
function tientPage() {
  if (!doc || !doc.body) return;
  if (tenue) clearTimeout(tenue.t);
  const e = doc.documentElement; if (!tenue || tenue.e !== e) tenue = { e, avant: e.style.minHeight };
  tenue.t = 0; e.style.minHeight = e.scrollHeight + "px";
}
function rendPage() {
  if (!tenue || tenue.t) return;
  const T = tenue, w = win, rend = () => { if (tenue === T) tenue = null; T.e.style.minHeight = T.avant; };
  if (!doc || doc.documentElement !== T.e) { tenue = null; return; }
  const b = doc.body, bas = b.getBoundingClientRect().bottom + w.scrollY + (parseFloat(w.getComputedStyle(b).marginBottom) || 0), y = Math.max(0, Math.ceil(bas - w.innerHeight));
  if (w.scrollY > y) w.scrollTo({ left: w.scrollX, top: y, behavior: "instant" });
  T.t = setTimeout(rend, 60);
}
function geste(ev, bouge, fin) {      // suit la souris jusqu'au relâchement, où qu'elle aille
  ev.preventDefault(); ev.stopPropagation(); cacheSurvol();
  bouclier.hidden = false; bouclier.style.cursor = getComputedStyle(ev.target).cursor;
  tientPage();
  const x0 = ev.clientX, y0 = ev.clientY;
  const mv = e => bouge(e.clientX - x0, e.clientY - y0, e), up = () => {
    bouclier.hidden = true; window.removeEventListener("mousemove", mv, true); window.removeEventListener("mouseup", up, true);
    guides = []; bulle = null;
    if (fin) fin(); valide(); peint(); rendPage();
  };
  window.addEventListener("mousemove", mv, true); window.addEventListener("mouseup", up, true);
}
const sourisScene = e => { const s = scene.getBoundingClientRect(); return { x: e.clientX - s.left, y: e.clientY - s.top }; };
const estTexte = (e, a) => a ? a.type === "texte" : !MEDIA.test(e.tagName) && texteDirect(e);
const garde = (e, a) => a ? /^(image|film)$/.test(a.type) : /^(IMG|VIDEO|SVG|CANVAS|PICTURE)$/i.test(e.tagName);   // ce qui garde ses proportions par les coins
const tire = (hx, hy) => (ev, el, p) => {      // une poignée de taille : hx, hy disent quel bord bouge (-1, 0, 1)
  if (!enSurvol && OPT.pousse && hy > 0 && !hx && !FIXES[geo().fixe] && !tientEcran(el) && !fenDe(sel) && !boiteDe(sel)) return tirePousse(ev, el);
  detendFixe(sel, hx, hy);              // une barre sur toute la largeur de l'écran, dont on tire un bord : elle prend cette largeur-là (animations.js)
  const g = svRegle(sel) ? geoSurvol(sel) : geo(true), a = ajout(), w0 = p.w, h0 = p.h, c = Math.cos(-p.ang), s = Math.sin(-p.ang), k = p.ech * zoom, ratio = h0 / (w0 || 1);
  const x0 = g.x || 0, y0 = g.y || 0, fs0 = parseFloat(win.getComputedStyle(el).fontSize) || 16, coin = hx && hy, avant = ["w", "h", "fs", "lh"].map(n => [n, g[n]]), lh0 = parseFloat(win.getComputedStyle(el).lineHeight) / fs0;
  const grossit = e => estTexte(el, a) && (OPT.txt === "bords" || (OPT.txt !== "non" && !!coin)) !== e.shiftKey;      // les écritures suivent-elles le cadre ? (« Options » ; Maj : l'inverse)
  const fixe = pointDe(p, -hx, -hy), r0 = rectPage(el), pris = sel;
  rebase(pris);
  prepareAimants([el]);
  geste(ev, (dx, dy, e) => {
    let lx = (dx * c - dy * s) / k, ly = (dx * s + dy * c) / k;
    const txt = grossit(e); avant.forEach(([n, v]) => { if (v == null) delete g[n]; else g[n] = v; });
    guides = [];
    if (!p.ang && !(e.metaKey || e.ctrlKey)) {          // le bord qu'on tire s'aimante aux repères (objet non tourné)
      const m = aimante({ l: r0.l + (hx < 0 ? lx * p.ech : 0), r: r0.r + (hx > 0 ? lx * p.ech : 0), t: r0.t + (hy < 0 ? ly * p.ech : 0), b: r0.b + (hy > 0 ? ly * p.ech : 0) }, { x: hx < 0 ? ["l"] : hx > 0 ? ["r"] : [], y: txt && hx ? [] : hy < 0 ? ["t"] : hy > 0 ? ["b"] : [] });
      lx += m.dx / p.ech; ly += m.dy / p.ech; guides = m.lignes;
    }
    let w = Math.max(8, w0 + hx * lx), h = Math.max(8, h0 + hy * ly);
    if (txt) {                          // comme dans Canva : le texte grossit avec son cadre, sans se couper autrement
      const f = hx ? w / (w0 || 1) : h / (h0 || 1); g.w = Math.round(w0 * f); g.fs = +(fs0 * f).toFixed(1); if (g.h != null) g.h = Math.round(h0 * f); if (g.lh == null && lh0) g.lh = +lh0.toFixed(3);      // l'interligne du gabarit, souvent en pixels, grandit avec les lettres
    }
    else {
      if (coin && ((garde(el, a) && !!OPT.images) !== e.shiftKey)) { if (Math.abs(lx) * ratio >= Math.abs(ly)) h = w * ratio; else w = h / (ratio || 1); }
      if (hx) g.w = Math.round(w);
      if (hy && !hautAuto(a)) g.h = Math.round(h);        // un élément qui prend la hauteur de son contenu ne se règle qu'en largeur
      if (g.hp) { g.h = Math.round(h); g.hl = Math.round(w); }      // sa hauteur suit sa largeur (un séparateur) : elle se note pour la largeur qu'il a maintenant
    }
    g.x = x0; g.y = y0; rendu();
    const q = pointDe(repere(el), -hx, -hy), [ex, ey] = versPlace(el, (fixe.x - q.x) / zoom, (fixe.y - q.y) / zoom);              // le bord d'en face ne doit pas bouger : on rattrape l'écart mesuré
    g.x = Math.round(x0 + ex); g.y = Math.round(y0 + ey);
    if (!g.x) delete g.x; if (!g.y) delete g.y;
    rendu(); champs();
    const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: `${Math.round(el.offsetWidth)} × ${Math.round(el.offsetHeight)}` + (txt ? ` · ${g.fs} px` : "") };
  }, () => { if (accroches([pris])) rendu(); });
};
function tourne(ev, el, p) {
  const pris = sel;
  const g = svRegle(sel) ? geoSurvol(sel) : geo(true), s = scene.getBoundingClientRect(), r0 = g.rot || 0, a0 = Math.atan2(ev.clientY - s.top - p.cy, ev.clientX - s.left - p.cx), sens = portee(el) ? tourBoites(el).sens : 1;
  geste(ev, (dx, dy, e) => {
    let a = r0 + sens * (Math.atan2(e.clientY - s.top - p.cy, e.clientX - s.left - p.cx) - a0) * 180 / Math.PI;
    a = ((a + 540) % 360) - 180;
    if (e.shiftKey) a = Math.round(a / 15) * 15;
    else if (!(e.metaKey || e.ctrlKey)) { const pres = Math.round(a / 45) * 45; if (Math.abs(a - pres) < 3) a = pres; }   // s'arrête sur l'horizontale, la verticale, les diagonales
    g.rot = +a.toFixed(1); if (!g.rot) delete g.rot; rendu(); champs();
    const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: (g.rot || 0) + "°" };
  }, () => { if (accroches([pris])) rendu(); });
}
function glissePoint(ev, p, pose, retire) {
  if (ev.detail === 2) { ev.preventDefault(); retire(); rendu(); valide(); peint(); return; }
  const s = scene.getBoundingClientRect(), c = Math.cos(-p.ang), n = Math.sin(-p.ang), k = p.ech * zoom;
  geste(ev, (dx, dy, e) => {
    const x = e.clientX - s.left - p.cx, y = e.clientY - s.top - p.cy;
    pose((x * c - y * n) / k + p.w / 2, (x * n + y * c) / k + p.h / 2); rendu();
  });
}
/* L'accroche d'un objet ajouté : le point de sa section depuis lequel sa place est comptée, par appareil.
   Au milieu (le cas courant) : l'objet suit le contenu centré du site sur un écran plus large ou plus étroit.
   Contre un bord, ou au-delà : il y reste collé. D'un bord à l'autre : il s'étire avec la page.
   De haut en bas : le haut de sa section, ou son bas quand l'objet y touche (une séparation reste sur sa frontière
   quand la section change de hauteur) ; dans une section haute comme l'écran, le tiers où il se trouve (haut, milieu, bas).
   g.acc : g c d e (e : étiré, sa largeur g.w vaut pour une section large de g.wl) · g.accy : m b (rien : le haut)
   g.accf : "x", "y" ou "xy" quand l'accroche est choisie à la main dans le volet (la règle automatique n'y touche plus). */
const milieuEcran = s => { const r = trouve(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };      // l'objet peut changer de calque en route : on le retrouve à chaque mesure
function rattrape(s, g, avant) {      // après un changement d'accroche, l'objet revient où il était à l'écran
  rendu();
  const apres = milieuEcran(s), [dx, dy] = versPlace(trouve(s), avant[0] - apres[0], avant[1] - apres[1]);
  g.x = Math.round((g.x || 0) + dx); g.y = Math.round((g.y || 0) + dy);
  if (!g.x) delete g.x; if (!g.y) delete g.y;
}
function zoneAccroche(s) {            // la section qui porte un objet ajouté (rien pour un objet du site ou épinglé à l'écran)
  const a = ajoutDe(s), g = a && P.el[s] && geoVu(s);
  return g && !FIXES[g.fixe] ? trouve(g.ancre || a.dans) : null;
}
function decalAccroche(s) {           // de combien le point d'accroche est loin du coin haut gauche de la section : le volet montre toujours la place comptée depuis ce coin
  const S = zoneAccroche(s), g = S && geoDe(s); if (!S) return [0, 0];
  if (S.tagName === "MEP-A") return [{ c: Math.round(S.clientWidth / 2), d: S.clientWidth }[g.acc] || 0, { m: Math.round(S.clientHeight / 2), b: S.clientHeight }[g.accy] || 0];      // dans une boîte, même tournée : depuis son coin à elle
  const r = S.getBoundingClientRect(), z = zoomSel(s), zS = zoomDe(S), loin = (l, bord) => Math.round((l - bord * zS) / z);      // dans l'échelle de l'objet, réduite ou non (tablette.js)
  const pied = g.pied ? Math.round((trouve(s) || {}).offsetHeight || 0) : 0;      // posé sur son pied (un séparateur du bas) : sa place se compte depuis son bord du bas
  return [g.acc === "c" ? loin(r.width / 2, S.clientLeft) : g.acc === "d" ? loin(r.width, S.clientLeft) : 0, (g.accy === "m" ? loin(r.height / 2, S.clientTop) : g.accy === "b" ? loin(r.height, S.clientTop) : 0) - pied];
}
function rebase(s) {                  // un objet étiré : sa largeur est notée pour une largeur de section ; avant d'y toucher, on la ramène à la largeur de maintenant (rien ne change à l'écran)
  const S = zoneAccroche(s), g = S && geoDe(s);
  if (!g || g.acc !== "e" || g.wl == null || g.w == null || !S.clientWidth || S.clientWidth === g.wl) return;
  g.w = Math.round(g.w + S.clientWidth - g.wl); g.wl = S.clientWidth;
}
/* La sonde : comment le contenu du site se déplace quand l'écran change de taille. Le cadre de la page devient un instant
   plus large, puis de la hauteur d'un vrai écran, et reprend sa taille dans la même foulée : rien ne s'affiche entre-temps.
   On note où vont les textes, les images et les boutons du site ; un objet ajouté prend l'accroche de son plus proche voisin
   (à côté d'un menu calé à droite, il se cale à droite ; sous un titre centré, il suit le milieu). */
let sonde = null;
function signeSite() { return JSON.stringify([cle(), appareil, cadre.style.width, cadre.style.height, doc.documentElement.scrollHeight, P.ord, Object.keys(P.el).filter(s => !estAjout(s)).sort().map(s => [s, P.el[s]])]); }
function previentPage() {             // le cadre vient de changer de taille dans la même tâche : une page qui se règle par script à chaque changement
  try { void doc.documentElement.offsetWidth; win.dispatchEvent(new win.Event("resize")); } catch (err) {}      // (sa largeur notée dans une variable CSS, par exemple) le fait tout de suite, sans attendre l'événement du navigateur
}
function sondeSite(S) {
  if (!doc || !doc.body) return null;
  const signe = signeSite();
  if (sonde && sonde.doc === doc && sonde.signe === signe && sonde.zones.includes(S)) return sonde.ok ? sonde : null;
  const plage = doc.createRange(), sx = win.scrollX, sy = win.scrollY;
  const boite = e => {                 // un texte : la boîte de ses lignes (un titre centré dans un bloc large n'en occupe que le milieu) ; le reste : sa boîte
    let r = null;
    if (!MEDIA.test(e.tagName)) { try { plage.selectNodeContents(e); r = plage.getBoundingClientRect(); } catch (err) {} }
    if (!r || (!r.width && !r.height)) r = e.getBoundingClientRect();
    return { l: r.left + win.scrollX, t: r.top + win.scrollY, r: r.right + win.scrollX, b: r.bottom + win.scrollY };
  };
  const els = [...doc.querySelectorAll("body *")].filter(e => !bruit(e) && !e.ownerSVGElement && !e.closest("mep-a,mep-c,mep-o") && (MEDIA.test(e.tagName) || texteDirect(e)) && !estFond(e))
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).slice(0, 900);
  const zones = [...new Set([...doc.querySelectorAll("header,footer,section,main,article"), ...P.aj.map(a => { return trouve(geoVu(cleAjout(a)).ancre || a.dans); }), S].filter(Boolean))];
  const prend = () => ({ W: doc.documentElement.clientWidth, H: win.innerHeight, els: els.map(boite), zones: zones.map(e => { const r = e.getBoundingClientRect(); return { l: r.left + win.scrollX, t: r.top + win.scrollY, r: r.right + win.scrollX, b: r.bottom + win.scrollY }; }) });
  const w0 = cadre.style.width, h0 = cadre.style.height, W = parseFloat(w0), H = parseFloat(h0);
  const calme = doc.createElement("style"); calme.textContent = "*,*::before,*::after{transition:none!important}";      // sans transitions : chaque chose est mesurée à sa place d'arrivée
  doc.head.appendChild(calme);
  let ici = null, large = null, haut = null;
  try {
    ici = prend();
    const essai = (w, h) => { cadre.style.width = w + "px"; cadre.style.height = h + "px"; previentPage(); return prend(); };
    large = essai(W + (appareil === "m" ? 40 : appareil === "t" ? 200 : 300), H);      // vers les écrans plus larges que la largeur de travail : c'est là que sont les visiteurs
    const vrai = Math.round(W * (appareil === "m" ? 1.75 : appareil === "t" ? 1.42 : 0.56));      // la hauteur d'un vrai écran de cette largeur : le cadre de l'appli, réduit pour tenir à l'écran, montre bien plus haut
    haut = essai(W, Math.abs(H - vrai) > 120 ? vrai : H + 200);
  } catch (err) {}
  cadre.style.width = w0; cadre.style.height = h0; previentPage(); calme.remove();
  if (win.scrollX !== sx || win.scrollY !== sy) win.scrollTo({ left: sx, top: sy, behavior: "instant" });
  sonde = { doc, signe: signeSite(), els, zones, ici, large, haut, ok: !!(haut && Math.abs(large.W - ici.W) > 2) };
  return sonde.ok ? sonde : null;
}
function suitSite(S, O) {             // { h, v, d } : l'accroche du contenu du site le plus proche de l'objet (O : son cadre dans la page), et sa distance (une lettre manque quand la sonde n'apprend rien)
  const q = sondeSite(S), out = {}; if (!q) return out;
  const z = q.zones.indexOf(S), aireO = (O.r - O.l) * (O.b - O.t), lz = m => m.zones[z].r - m.zones[z].l, hz = m => m.zones[z].b - m.zones[z].t;
  const dl = lz(q.large) - lz(q.ici), dh = hz(q.haut) - hz(q.ici), Z = q.ici.zones[z];
  let i = -1, dmin = Infinity, amin = Infinity;
  q.els.forEach((c, k) => {
    if (!S.contains(c)) return;
    const C = q.ici.els[k], L = q.large.els[k], aire = (C.r - C.l) * (C.b - C.t);
    if (C.l <= O.l && C.r >= O.r && C.t <= O.t && C.b >= O.b && aire >= 4 * aireO) return;      // un fond derrière l'objet ne dit rien de la place du contenu
    if (C.r - C.l >= 0.9 * (Z.r - Z.l) && Math.abs(dl) > 2 && (L.r - L.l) - (C.r - C.l) >= 0.5 * dl) return;      // une image ou une bande qui s'étire avec la page non plus
    const d = Math.hypot(Math.max(0, C.l - O.r, O.l - C.r), Math.max(0, C.t - O.b, O.t - C.b));
    if (d < dmin - 0.5 || (Math.abs(d - dmin) <= 0.5 && aire < amin)) { i = k; dmin = d; amin = aire; }
  });
  if (i < 0) {                          // rien à côté de lui. Dans une section haute comme l'écran : le tiers où il se trouve
    if (Math.abs(dh) > 2) { const t = ((O.t + O.b) / 2 - Z.t) / ((Z.b - Z.t) || 1); out.v = t < 1 / 3 ? "h" : t > 2 / 3 ? "b" : "m"; }
    return out;
  }
  out.d = dmin;                         // à quelle distance est ce voisin : un bord de la section plus proche que lui l'emporte (voir accroche)
  const C = q.ici.els[i], borne = t => Math.max(0, Math.min(1, t)), pres = (a, b) => Math.abs(a - b) <= 4;
  // le point du voisin que l'objet suit : le bord sur lequel il est aligné (gauche, droite, milieu), sinon le point le plus proche de son centre
  const tx = pres(O.l, C.l) ? 0 : pres(O.r, C.r) ? 1 : pres(O.l + O.r, C.l + C.r) ? 0.5 : borne(((O.l + O.r) / 2 - C.l) / ((C.r - C.l) || 1));
  const ty = pres(O.t, C.t) ? 0 : pres(O.b, C.b) ? 1 : pres(O.t + O.b, C.t + C.b) ? 0.5 : borne(((O.t + O.b) / 2 - C.t) / ((C.b - C.t) || 1));
  const px = m => m.els[i].l + tx * (m.els[i].r - m.els[i].l) - m.zones[z].l, py = m => m.els[i].t + ty * (m.els[i].b - m.els[i].t) - m.zones[z].t;      // le point du voisin en face de l'objet, compté depuis le coin de la section
  if (Math.abs(dl) > 2) { const k = (px(q.large) - px(q.ici)) / dl; out.h = k < 0.25 ? "g" : k > 0.75 ? "d" : "c"; }
  // de haut en bas : la section suit-elle la hauteur de l'écran ? sinon, que fait son contenu quand elle change un peu de hauteur sur un écran plus large ?
  const dv = Math.abs(hz(q.large) - hz(q.ici)), m = Math.abs(dh) > 2 ? q.haut : dv > 2 && dv <= 0.25 * hz(q.ici) ? q.large : null;      // beaucoup plus haute ou plus basse : la page s'est rangée autrement, on n'en tire rien
  if (m) { const k = (py(m) - py(q.ici)) / (hz(m) - hz(q.ici)); out.v = k < 0.25 ? "h" : k > 0.75 ? "b" : "m"; }
  return out;
}
function accroche(s, force) {         // force : { h, v } choisis à la main ; sinon la règle automatique. Rend vrai si quelque chose a changé ; l'objet ne bouge pas.
  if (svRegle(s) || Zones.est(s)) return false;      // la place survolée ne change pas l'accroche de la version normale ; une zone suit son module (zones.js)
  if (appareil === "t" && !force && !(P.el[s] || {}).t) return false;      // sur tablette, un objet auquel on n'a pas touché reste automatique
  const S = zoneAccroche(s), e = trouve(s), g = S && geoDe(s, true);
  if (!S || !e) return false;
  if (S.tagName === "MEP-A") return accrocheBoite(s, S, e, g, force);
  const moi = rectPage(e), r = rectPage(S), f = g.accf || "";
  if ((moi.r === moi.l && moi.b === moi.t) || (r.r === r.l && r.b === r.t)) return false;      // masqué : rien à mesurer
  if (appareil === "d") { if (r.r - r.l < largePage() * 0.98) P.el[s].zl = Math.round(r.r - r.l); else delete P.el[s].zl; }      // la largeur de sa zone, quand elle est moins large que la page : sur tablette, elle ne le range pas pareil (reductions, dans tablette.js)
  let h = (force && force.h) || (f.includes("x") ? g.acc || "g" : ""), v = (force && force.v) || (f.includes("y") ? g.accy || "h" : "");
  if (!h || !v) {                       // la règle automatique. L'objet suit ce dont il est le plus près : un bord de sa section qu'il touche ou longe, sinon le contenu du site à côté de lui
    const tour = Math.abs((((g.rot || 0) % 180) + 180) % 180), couche = (tour < 30 || tour > 150) && (g.sc == null || g.sc === 1);      // étirer n'a de sens que pour un objet à peu près à plat
    const o = Groupes.cadreCommun(s, S, moi, rectPage, x => x.l <= r.l + 1 && x.r >= r.r - 1);      // un groupe : la même accroche pour tous ses objets, ils restent ensemble sur tous les écrans
    const gauche = o.l <= r.l + 1, droite = o.r >= r.r - 1, vu = suitSite(S, o);
    const longe = (bord, enFace) => bord <= 60 && bord <= enFace && (vu.d == null || bord <= vu.d);      // à 60 px au plus d'un bord, et plus près de lui que de tout contenu
    const bh = gauche && droite ? (couche ? "e" : "c") : gauche ? "g" : droite ? "d" : longe(o.l - r.l, r.r - o.r) ? "g" : longe(r.r - o.r, o.l - r.l) ? "d" : "";
    const bv = o.t <= r.t + 2 ? "h" : o.b >= r.b - 2 ? "b" : longe(o.t - r.t, r.b - o.b) ? "h" : longe(r.b - o.b, o.t - r.t) ? "b" : "";      // posé sur le bas de sa section (une séparation sur la frontière) : il suit ce bas
    const aj = ajoutDe(s), vif = aj && (ELEMENTS[aj.type] || {}).suit;      // sa hauteur change toute seule (un formulaire) : il grandit vers le bas, jamais par-dessus ce qui est au-dessus de lui
    h = h || bh || vu.h || "c"; v = v || ((typeof vif === "function" ? vif(aj.data || {}) : vif) ? "h" : bv || vu.v || "h");       // rien à côté de lui, loin des bords : le milieu, comme une page composée sur une toile centrée
  }
  const l = S.clientWidth || Math.round(r.r - r.l), w = Math.round(e.offsetWidth);
  if (g.acc === h && (g.accy || "h") === v && (h !== "e" || (g.wl === l && g.w === w))) return false;
  const avant = milieuEcran(s);
  if (h === "e") { g.w = w; g.wl = l; } else { if (g.acc === "e") g.w = w; delete g.wl; }
  g.acc = h; if (v === "h") delete g.accy; else g.accy = v;
  rattrape(s, g, avant);
  return true;
}
function regleAccroche(axe, v) {      // depuis le volet. v vide : la règle automatique reprend la main
  (sels.length ? sels : [sel]).forEach(s => {
    const g = zoneAccroche(s) && geoDe(s, true); if (!g) return;
    const f = new Set((g.accf || "").split("")); if (v) f.add(axe); else f.delete(axe);
    g.accf = [...f].sort().join(""); if (!g.accf) delete g.accf;
    accroche(s, v ? (axe === "x" ? { h: v } : { v }) : null);
  });
  rendu(); valide(); peint();
}
function accroches(liste) { let n = 0; Groupes.avecLesSiens(liste).forEach(s => { if (accroche(s)) { n++; if (estBoite(s)) rendu(); } }); return n; }      // une boîte se repose tout de suite : la place de ce qu'elle contient se mesure après
function accrocheAnciens() {          // les objets ajoutés avant les accroches étaient comptés depuis le bord gauche : on les accroche sans les bouger
  if (!doc || mode !== "edit" || depart || appareil === "t") return;      // sur tablette, ils suivent l'ordinateur
  const vieux = P.aj.map(cleAjout).filter(s => { const g = (P.el[s] || {})[appareil]; return g && g.acc == null && !Zones.est(s) && zoneAccroche(s) && trouve(s); });
  if (!vieux.length) return;
  const l0 = cadre.style.width, h0 = cadre.style.height, sx = win.scrollX, sy = win.scrollY, c = cadrage(1200);      // ils ont été posés dans un cadre large de 1200 px (la largeur de travail d'alors) : on les accroche là où ils étaient à ce moment-là
  if (c.l !== l0) { cadre.style.width = c.l; cadre.style.height = c.h; previentPage(); rendu(); }
  const n = accroches(vieux);
  if (c.l !== l0) { cadre.style.width = l0; cadre.style.height = h0; previentPage(); if (win.scrollX !== sx || win.scrollY !== sy) win.scrollTo({ left: sx, top: sy, behavior: "instant" }); }
  rendu(); if (!n) return;
  valide(); peint();
  dit("Les objets ajoutés suivent maintenant leur section sur tous les écrans (réglage « Accroche »)");
}
function reancre() {                  // un ajout s'accroche à la section sur laquelle on le lâche ; un groupe reste ensemble : celle qui est sous son milieu, sauf un objet qui n'y touche presque pas
  const milieu = r => [(r.l + r.r) / 2 - win.scrollX, (r.t + r.b) / 2 - win.scrollY], zoneSous = ([x, y]) => { if (x < 0 || y < 0 || x > win.innerWidth || y > win.innerHeight) return null; const e = dessousDe(x, y), z = e ? sectionDe(e) : null; return z === doc.body ? null : z; };
  Groupes.paquets(sels).forEach(u => {
    const l = u.ss.map(s => ({ s, a: ajoutDe(s), n: trouve(s) })).filter(x => x.a && x.n && !boiteDe(x.s) && !fenDans(x.a)).map(x => Object.assign(x, { r: rectPage(x.n) }));      // un objet d'une boîte ou d'une fenêtre surgissante y reste
    const Z = l.length > 1 ? zoneSous(milieu(union(l.map(x => x.r)))) : null, z = Z && rectPage(Z);
    l.forEach(({ s, a, r }) => {
      const g = geoDe(s, true), c = milieu(r), ici = z && (Math.min(r.b, z.b) - Math.max(r.t, z.t)) / Math.max(1, r.b - r.t) > 0.25, vieux = trouve(g.ancre || a.dans), cible = ici ? Z : zoneSous(c);
      if (!vieux || !cible || cible === vieux || FIXES[g.fixe]) return;      // épinglé à l'écran : sa place ne dépend d'aucune section
      versSection(s, cible);
      rattrape(s, g, c);
    });
  });
}
function finTexte() {                  // ce qui était en cours sur la page se termine : le recadrage d'une image, l'écriture d'un texte
  if (rec) finRec(true);
  if (!enTexte) return;
  const e = enTexte, a = e.closest("mep-a");
  Correcteur.fin();                   // plus rien de souligné (correcteur.js)
  enTexte = null; e.removeAttribute("contenteditable");      // dans cet ordre : le retirer lui ôte la main, ce qui rappellerait finTexte
  if (a) {
    const x = P.aj.find(q => q.id === a.getAttribute("data-id")), ou = e.getAttribute("data-e");
    if (x && ou) {                      // un texte d'un élément tout fait (volet d'accordéon, onglet, bloc…) : il retourne dans ses réglages
      const p = ou.split("."); let o = x.data;
      for (let i = 0; i < p.length - 1 && o; i++) o = o[p[i]];
      const Z = Zones.zonesDe(cleAjout(x)).length, n = p[p.length - 1]; if (Z && !e.textContent.trim() && !e.querySelector("img,video,hr")) e.textContent = "";
      if (o) o[n] = e.hasAttribute("data-brut") ? e.textContent.replace(/\s+/g, " ").trim() || undefined : propre(e.innerHTML);      // data-brut : un titre, une ville… qui n'a pas de mise en forme à lui
      a.__mepHtml = Z && o && o[n] === e.innerHTML ? htmlAjout(x, P.el[cleAjout(x)]) : null;      // ses zones portent des objets : la page a déjà ce texte, rien n'est refait
    } else if (x) { x.data.html = e.innerHTML; a.__mepHtml = htmlAjout(x, P.el[cleAjout(x)]); if (texteFini(x)) return; }
  }
  else {
    const s = selecteur(e); sel = s; sels = [s]; const it = item(true);
    if (e.__mepOrig === undefined) e.__mepOrig = e.__mepAvant;
    e.__mepSel = s;
    if (e.innerHTML !== e.__mepOrig) it.c.html = e.innerHTML; else delete it.c.html;
    it.nom = etiquette(e);
  }
  rendu(); valide(); peint();
}
let tientTexte = false;               // vrai pendant qu'on se sert des boutons de mise en forme : le texte reste ouvert
function texte(el, vise) {           // vise : l'endroit précis du double-clic (dans un élément tout fait, seuls certains textes s'écrivent sur place)
  if (el.tagName === "MEP-A") {
    if (/^(texte|bouton)$/.test(el.getAttribute("data-type"))) el = el.firstElementChild;
    else {
      const E = ELEMENTS[el.getAttribute("data-type")]; if (E && E.ouvre && vise && vise.nodeType === 1 && !vise.closest("[data-e]") && E.ouvre(el, vise)) return;      // ce qui ne s'écrit pas sur place s'ouvre ailleurs (une date de l'agenda : agenda-reglages.js)
      if (el.getAttribute("data-type") === "tableau") vise = TableauPlus.pret(el, vise);
      const z = vise && vise.nodeType === 1 ? vise.closest("[data-e]") : null;
      if (!z || !el.contains(z)) { if (el.getAttribute("data-type") === "formulaire") FormStudio.ouvre({ id: el.getAttribute("data-id"), sous: vise }); else if (ELEMENTS[el.getAttribute("data-type")]) dit("Le contenu de cet objet se règle dans le volet de droite"); return; }
      el = z;
    }
  }
  else if (!texteDirect(el)) return;
  cacheSurvol();
  finTexte(); MepTextes.rends(doc); MepLettres.rends(doc, el); MepVif.rends(doc, el); MepSouris.rends(doc, el);      // ses lettres ne bougent plus : c'est le vrai texte qu'on écrit
  enTexte = el; if (el.__mepOrig === undefined) el.__mepAvant = el.innerHTML;
  el.setAttribute("contenteditable", el.hasAttribute("data-brut") ? "plaintext-only" : "true"); el.focus();
  Correcteur.suit(el);                // les fautes soulignées pendant qu'on écrit, si le correcteur est en marche (correcteur.js)
  const quitte = () => { if (tientTexte) { el.addEventListener("blur", quitte, { once: true }); return; } if (enTexte === el) finTexte(); };
  el.addEventListener("blur", quitte, { once: true });
  peint();
}
const cible = e => {
  let t = e.target; if (t.nodeType !== 1) t = t.parentElement;
  for (let z; (z = t.closest("mep-lx,mep-v"));) t = z.parentElement;      // une lettre posée à part (plus-courbe.js), un texte qui se met à jour seul (plus-vif.js) : c'est l'objet qu'on vise
  if (t.tagName === "MEP-F" || (t.classList && t.classList.contains("mepf-x"))) t = t.closest("mep-f").querySelector("mep-s") || t;      // le voile d'une fenêtre surgissante, sa croix : c'est la fenêtre qu'on choisit
  return Zones.hors(viseSep(e, videoSous(e, t.closest("mep-a") || t.ownerSVGElement || t)));      // les séparateurs : voir separateurs.js ; le vide d'un onglet : zones.js
};
function videoSous(e, t) {            // pendant l'édition, les vidéos et les cadres du site laissent passer la souris (leurs boutons de lecture la prendraient), et le gabarit y rend sourdes certaines images : le clic arrive à la zone, on le rend à ce qui est sous le pointeur
  if (e.clientX == null || t === doc.body || t === doc.documentElement || estFeuille(t)) return t;
  const sous = q => e.clientX >= q.left && e.clientX <= q.right && e.clientY >= q.top && e.clientY <= q.bottom;
  const l = [].filter.call(t.querySelectorAll("video,iframe,img"), x => {
    if (!sous(x.getBoundingClientRect()) || x.closest("mep-a") || bruit(x)) return false;
    const cs = win.getComputedStyle(x);
    if (cs.pointerEvents !== "none" || cs.visibility === "hidden" || +cs.opacity === 0) return false;
    for (let p = x.parentElement; p && p !== t; p = p.parentElement) { const o = win.getComputedStyle(p); if (+o.opacity === 0 || ((o.overflowX !== "visible" || o.overflowY !== "visible") && !sous(p.getBoundingClientRect()))) return false; }      // caché, ou coupé par sa boîte à cet endroit
    return true;
  });
  return l.pop() || t;
}
function glisse(e) {                  // la souris bouge, bouton enfoncé, dans la page
  const d = depart; d.vu = { clientX: e.clientX, clientY: e.clientY, shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey };
  let dx = e.clientX - d.x + win.scrollX - d.sx, dy = e.clientY - d.y + win.scrollY - d.sy;
  if (!d.bouge && Math.hypot(dx, dy) < 4) return;
  if (d.cadre) { d.bouge = true; cadreSel = { x0: d.x + d.sx, y0: d.y + d.sy, x1: e.clientX + win.scrollX, y1: e.clientY + win.scrollY }; return; }
  if (!d.bouge) {
    d.bouge = true;
    const cs_ = cibles(), seul = cs_.length === 1 ? trouve(cs_[0]) : null;
    const rv = enSurvol && seul && estRevele(cs_[0]);      // un objet qui n'apparaît qu'au survol : il glisse vers sa place, et on reste en mode Survol (survol.js)
    d.sv = !rv && enSurvol && seul && cs_[0] === sel && !mediaDeFond(seul) && !estSepSite(seul);      // en mode Survol, l'objet choisi glisse vers sa place survolée (geoSurvol)
    if (!d.sv && !rv) { quitteSurvol("déplacer l'objet"); cacheSurvol(); }
    if (seul && mediaDeFond(seul)) {    // une image ou une vidéo de fond ne se déplace pas : la glisser la recadre dans sa bande
      const c = itemDe(cs_[0], true).c, pos = win.getComputedStyle(seul).objectPosition.split(" ").map(parseFloat), lu = (v, i) => v == null ? (isNaN(pos[i]) ? 50 : pos[i]) : v;
      /* jx, jy : le jeu de l'image dans sa boîte (largeur de la boîte moins celle de l'image dessinée ; négatif quand l'image déborde, le cas d'un fond
         qui couvre sa bande). Une image dont on ne sait pas encore la taille (vidéo pas chargée) se cadre comme si elle débordait d'une demi-boîte. */
      const nw = seul.naturalWidth || seul.videoWidth || 0, nh = seul.naturalHeight || seul.videoHeight || 0, bw = seul.clientWidth, bh = seul.clientHeight, fit = win.getComputedStyle(seul).objectFit;
      const k = !nw || !nh ? 0 : fit === "cover" ? Math.max(bw / nw, bh / nh) : fit === "contain" ? Math.min(bw / nw, bh / nh) : fit === "none" ? 1 : fit === "scale-down" ? Math.min(1, bw / nw, bh / nh) : 0;
      const z = zoomImage(c) || 1, lw = k ? nw * k : bw, lh = k ? nh * k : bh;      // l'image dessinée, que le zoom grossit autour du point de cadrage
      d.cadrage = { c, x: lu(c.posx, 0), y: lu(c.posy, 1), jx: nw && nh ? bw - lw * z : -bw / 2, jy: nw && nh ? bh - lh * z : -bh / 2 };
    } else {
      d.items = cs_.filter(s => !estSepSite(trouve(s))).map(s => { const g = d.sv ? geoSurvol(s) : geoDe(s, true); return { s, g, x: g.x || 0, y: g.y || 0, z: zoomSel(s), dx: 0, dy: 0, droit: sepTendu(s) }; });      // un séparateur du site reste dans son coin
      d.fige = d.items.length < cs_.length;
      const es = d.items.map(i => trouve(i.s));
      if (es.length) { d.r0 = union(es.map(rectPage)); prepareAimants(es); }
      const x = seul && secDe(cs_[0]); if (x && !d.sv && !x.fen && !aSaPlace(x)) d.rang = seul;      // une section ajoutée se range parmi ses voisines (⌘ : elle se pose librement, par-dessus s'il le faut) ; en mode Survol, elle glisse vers sa place survolée
    }
  }
  if (d.cadrage) {
    const q = d.cadrage, borne = v => Math.max(0, Math.min(100, Math.round(v))), f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(), libre = Math.abs(q.jx) > 1 || Math.abs(q.jy) > 1;
    if (libre) { q.c.posx = Math.abs(q.jx) > 1 ? borne(q.x + dx / q.jx * 100) : borne(q.x); q.c.posy = Math.abs(q.jy) > 1 ? borne(q.y + dy / q.jy * 100) : borne(q.y); rendu(); champs(); }
    bulle = { x: f.left - s.left + e.clientX * zoom, y: f.top - s.top + e.clientY * zoom, t: libre ? `cadrage ${q.c.posx} % ; ${q.c.posy} %` : "ce fond remplit déjà sa bande : rien à recadrer" };
    return;
  }
  if (!d.items.length) {
    if (d.fige) { const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(); bulle = { x: f.left - s.left + e.clientX * zoom, y: f.top - s.top + e.clientY * zoom, t: "ce séparateur tient à son coin : sa poignée règle sa hauteur" }; }
    return;
  }
  if (d.rang) {
    const e_ = d.rang, i = d.items[0], libre = e.metaKey || e.ctrlKey; e_.style.zIndex = 50; d.vers = null;
    if (!libre) {
      i.g.x = i.x; i.g.y = Math.round(i.y + dy / i.z); if (!i.g.x) delete i.g.x; rendu(); champs();
      const V = d.vers = rangVise(e_, dy), r = rectPage(e_), nom = V && esc((P.el[selecteur(V.v)] || {}).alias || nomDe(V.v)); guides = V ? [{ y: V.y, a: r.l, b: r.r }] : [];
      const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect();
      bulle = { x: f.left - s.left + e.clientX * zoom, y: f.top - s.top + e.clientY * zoom, t: (V ? `${V.avant ? "avant" : "après"} « ${nom} »` : "reste à sa place") + " · ⌘ : poser librement" };
      return;
    }
  }
  const droit = d.items.every(i => i.droit);      // un séparateur tendu d'un bord à l'autre ne glisse que de haut en bas
  if (droit) dx = 0;
  else if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }   // Maj : tout droit
  guides = [];
  if (!(e.metaKey || e.ctrlKey)) { const m = aimante({ l: d.r0.l + dx, t: d.r0.t + dy, r: d.r0.r + dx, b: d.r0.b + dy }, droit ? { x: [], y: ["t", "b"] } : undefined); dx += m.dx; dy += m.dy; guides = m.lignes; }
  if (droit) dx = 0;
  d.items.forEach(i => {
    const fixe = FIXES[i.g.fixe] ? 1 : 0;      // un objet épinglé à l'écran ne suit pas le défilement de la page
    const [px, py] = versPlace(trouve(i.s), dx - i.dx - fixe * (win.scrollX - d.sx), dy - i.dy - fixe * (win.scrollY - d.sy));      // i.dx, i.dy : ce qui était déjà parcouru quand il a changé de boîte
    if (!i.droit) i.g.x = Math.round(i.x + px);
    i.g.y = Math.round(i.y + py);
    if (!i.g.x) delete i.g.x; if (!i.g.y) delete i.g.y;
  });
  rendu(); if (glisseBoites(d, dx, dy, e)) rendu(); champs();      // il entre dans la boîte qu'il recouvre, ou sort de la sienne (boites.js)
  const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(), g = d.items[0].g;
  const dc = decalAccroche(d.items[0].s);
  bulle = { x: f.left - s.left + e.clientX * zoom, y: f.top - s.top + e.clientY * zoom, t: (d.items.length > 1 && Groupes.motPlace() || `${(g.x || 0) + dc[0]} ; ${(g.y || 0) + dc[1]}`) + motBoites(d) };
}
function rangVise(e, dy) {            // une section glissée : devant ou derrière quelle voisine elle se range, dès qu'elle en passe la moitié. { v, avant, y } ou rien : elle reste là
  const m = rectPage(e); let r = null;
  for (let v = voisine(e, dy < 0 ? -1 : 1); v; v = voisine(v, dy < 0 ? -1 : 1)) {
    if (aSaPlace(secDe(selecteur(v)))) break;
    const q = rectPage(v), mi = (q.t + q.b) / 2; if (dy < 0 ? m.t > mi : m.b < mi) break;
    r = { v, avant: dy < 0, y: dy < 0 ? q.t : q.b };
  }
  return r;
}
let clicNet = false;                  // le dernier appui était un simple clic sur un objet déjà choisi
function lache() {
  if (!depart) return;
  const d = depart; depart = null; guides = []; bulle = null;
  clicNet = !d.bouge && !d.cadre && ((!!d.deja && !d.sous) || !!d.dedans);
  if (d.cadre) { if (d.bouge) finCadre(d); cadreSel = null; signature = ""; return; }
  if (d.cadrage) { valide(); peint(); return; }
  if (d.rang) d.rang.style.zIndex = "";
  if (d.bouge && d.rang && !(d.vu.metaKey || d.vu.ctrlKey)) {      // rangée, et collée à ses voisines
    const s = d.items[0].s, y = d.items[0].y; chaqueGeo(P.el[s], g => { delete g.y; }); if (vide(P.el[s])) delete P.el[s]; rendu();
    if (d.vers) reordonne(trouve(s), d.vers.v, d.vers.avant); else { valide(); peint(); if (y) dit("Section recollée à ses voisines"); }
    return;
  }
  if (d.bouge && d.sv) { rendu(); valide(); peint(); }      // la place survolée : l'accroche et la section de l'objet restent celles de la version normale
  else if (d.bouge) { const pris = (d.items || []).map(i => i.s); reancre(); ancreFixes(pris); rendu(); if (accroches(pris)) rendu(); lacheBoites(d); valide(); peint(); } else if (d.deja && !d.poignee && (d.t !== d.cible || sels.length > 1)) Groupes.descend(d.t);      // un groupe : on y entre ; plusieurs objets : celui-là seul
  else if (clicNet && d.un) plantePoint({ clientX: d.x, clientY: d.y });      // sur une ligne déjà choisie : un point de plus (lignes.js)
  if (!d.bouge && !d.cadre && !d.poignee) Zones.clic(d.e);      // un clic dans un onglet, un volet, un bloc : ce qu'on ajoute ensuite y arrive (zones.js)
}
function finCadre(d) {                // le cadre de sélection prend tous les objets qu'il touche
  const c = cadreSel; if (!c) return;
  const l = Math.min(c.x0, c.x1), r = Math.max(c.x0, c.x1), t = Math.min(c.y0, c.y1), b = Math.max(c.y0, c.y1), pris = d.ajoute ? sels.slice() : [];
  const F = fenBoite();
  doc.querySelectorAll("body *").forEach(e => {
    if (!estObjet(e) || (F && !F.contains(e))) return;      // une fenêtre surgissante est ouverte : seulement ses objets
    const q = rectPage(e);
    if (q.r - q.l < 3 || q.b - q.t < 3 || q.r < l || q.l > r || q.b < t || q.t > b) return;
    if (e.getAttribute("data-type") === "ligne" && e.tagName === "MEP-A") { if (!ligneDans(selecteur(e), { l, t, r, b })) return; }      // une ligne : son tracé, pas son cadre
    else if (q.l <= l && q.r >= r && q.t <= t && q.b >= b) return;      // le cadre est tracé dedans : c'est un fond
    const s = selecteur(e); if (!pris.includes(s) && !verrou(s)) pris.push(s);
  });
  sels = Groupes.complete(sansContenu(pris), d.ajoute ? Groupes.contexte() : []); sel = sels[sels.length - 1] || null; cote = "haut"; peint();      // une boîte prise : elle emmène ce qu'elle contient ; un objet d'un groupe : tout son groupe
}
window.addEventListener("mouseup", () => { outilLache(); lache(); });
function brancheCadre() {
  let d = null;
  try { d = frame.contentDocument; } catch (e) {}
  if (!d || !d.body || !frame.contentWindow.location.host) { doc = null; survol = null; peint(); if (d === null) etat("Cette page ne peut pas s'afficher ici : choisir une page dans la liste."); return; }
  if (rec) { rec.hote.remove(); rec = null; }
  win = frame.contentWindow; survol = null; enTexte = null; depart = null; survolMontre = null; futur = null;
  if (enSurvol) { enSurvol = false; svPin = null; etatEdite = ""; peintBoutonSurvol(); }      // une autre page : on revient en « Normal » (survol.js)
  devoiles = [];                      // ce qui était ouvert l'était dans l'autre page (etats.js)
  const chemin = win.location.pathname, seg = chemin.split("/").filter(Boolean), pg = chemin.endsWith("/") ? "index.html" : seg.pop(), v = seg.pop();
  if (!/[?&]edition/.test(win.location.search) || v !== version || pg !== (coquePage(page) || page)) {   // on a suivi un lien en mode « Naviguer »
    doc = null;
    if (site.versions.some(x => x.nom === v)) { version = v; page = /\.html$/.test(pg) ? pg : "index.html"; listes(); ouvre(); }
    return;
  }
  doc = d; oublieOrigines();
  if (mepZoomVieux(doc)) {              // les Safari d'avant 2025 donnent la place d'un objet réduit (« zoom ») sans sa réduction : ici, tout se mesure en pixels de la page, comme ailleurs
    const E = win.Element.prototype, brut = E.getBoundingClientRect;
    E.getBoundingClientRect = function () { const r = brut.call(this), z = +win.getComputedStyle(this).getPropertyValue("--mep-z") || 1; return z === 1 ? r : new win.DOMRect(r.x * z, r.y * z, r.width * z, r.height * z); };
    doc.__mepZoomVieux = false;         // mepCale n'a plus à corriger
  }
  const vieux = $("#mep-css", doc); if (vieux) vieux.remove();
  const st = doc.createElement("style"); st.id = "mep-css"; doc.head.appendChild(st);
  const ed = doc.createElement("style");
  ed.textContent = "@view-transition{navigation:none}html:root{scrollbar-width:none!important;scrollbar-gutter:auto!important}html:root::-webkit-scrollbar{display:none!important}"      // pas de barre de défilement à la page : là où elle prend de la place, la page ne ferait plus la largeur de travail (l'appli dessine la sienne : l'ascenseur)
    + "html.mep-edit iframe,html.mep-edit video{pointer-events:none}html.mep-edit mep-a{pointer-events:auto!important}html.mep-edit *{cursor:default!important}"
    + "html.mep-edit,html.mep-edit body{-webkit-user-select:none;user-select:none}"
    + "html.mep-edit:not(.mep-passe):not(#_):not(#_) *{transition:none!important}"      // pendant l'édition, rien ne traîne derrière la souris (sauf le temps de montrer un survol : survol.js)
    + "html.mep-edit mep-b>i.dia:not(.joue)>b.vu{opacity:1!important;z-index:5!important}"      // l'image d'un diaporama de fond qu'on règle dans le volet (Diapo.montre)
    + "html.mep-edit mep-ll.choisie{outline:2px solid #ffd84a;outline-offset:1px}"
    + "html.mep-edit [contenteditable]{outline:2px dashed #ffd84a;outline-offset:3px;cursor:text!important;-webkit-user-select:text;user-select:text}.vbar{display:none!important}"
    + "html.mep-edit mep-a>[contenteditable]{-webkit-line-clamp:none!important;line-clamp:none!important;overflow:visible!important}"      // pendant qu'on écrit, toutes les lignes, même celles que « Lignes montrées » cache
    + "html.mep-edit .mepw-ici{outline:2px dashed #9781ff;outline-offset:4px}"      // la date d'un agenda qu'on a dépliée dans le volet
    + "html.mep-edit mep-s{outline:1px dashed rgba(151,129,255,.6);outline-offset:-1px}"      // une section ajoutée se voit même vide
    + "html.mep-edit [data-mep-vu]:not(#_):not(#_){visibility:visible!important;opacity:.55!important}"      // un objet qui n'apparaît qu'au survol d'un autre, choisi en mode Normal : on le voit, en pâle (survol.js)
    + "html.mep-edit #mep-page:empty{min-height:260px;position:relative;outline:1px dashed rgba(151,129,255,.6);outline-offset:-1px}"      // une page créée ici, encore vide, montre où elle commence
    + "html.mep-edit #mep-page:empty::before{content:'Page vide : y ajouter une section ou un objet (volet « Ajouter »)';position:absolute;left:0;right:0;top:50%;translate:0 -50%;text-align:center;font:400 15px/1.4 system-ui,sans-serif;color:#9781ff;pointer-events:none}"
    + "html.mep-edit mep-s:empty::before{content:'Section vide : y ajouter des objets (volet « Ajouter »), régler son fond à droite';position:absolute;left:0;right:0;top:50%;translate:0 -50%;text-align:center;font:400 15px/1.4 system-ui,sans-serif;color:#9781ff;pointer-events:none}"
    + CSS_EDITION_BOITES                // les boîtes se voient même vides (boites.js)
    + Zones.CSS                         // les panneaux des modules où l'on peut poser des objets (zones.js)
    + CSS_EDITION_SEP                   // les séparateurs se cliquent là où ils sont peints (separateurs.js)
    + CSS_EDITION_LIGNE                 // les lignes, le long de leur tracé (lignes.js)
    + CSS_EDITION_FEN                   // les fenêtres surgissantes pendant qu'on les compose (fenetres.js)
    + CSS_EDITION_MENU                  // ce que fait le survol d'un lien de menu, montré sans le survoler (menu-reglages.js)
    + CSS_EDITION_OUTILS                // la souris de chaque outil (outils.js)
    + CSS_EDITION_CORRECTEUR            // les fautes soulignées pendant qu'on écrit (correcteur.js)
    + CSS_EDITION_CADRES;               // l'option « Montrer le cadre de tous les objets » (options.js)
  doc.head.appendChild(ed); previentPage();      // la page vient de gagner la place de sa barre de défilement
  doc.documentElement.classList.toggle("mep-edit", mode === "edit"); peintOutils();
  doc.querySelectorAll("mep-f,mep-s,mep-a[data-pose]").forEach(n => n.remove());      // ce que mep.py a écrit d'avance dans une page créée de zéro : ici, tout est reposé d'après les réglages en cours
  posePolices(); poseTheme(); policesAppli(); peintTextesTheme();
  if (coquePage(page)) doc.querySelectorAll('nav [aria-current="page"]').forEach(a => { if (!a.closest("mep-a")) a.removeAttribute("aria-current"); });      // la page de départ d'une copie est la page copiée : son menu ne dit pas « vous êtes ici »
  nommeDates(doc); doc.__mepPose = l => poseCopies(d, l);      // les copies d'éléments du site (copies.js)
  poseMail(); normaliseMenus(); normaliseDates(); suitScripts();      // suitScripts : ce que les scripts du gabarit changent sur la page (elements-site.js)
  rendu(); Verifie.suit();
  setTimeout(PagesModeles.arrive, 0);          // une page neuve faite d'après une page entière (modeles-pages.js)
  if (fenAttendue) setTimeout(fenEnAttente, 0);      // une fenêtre surgissante demandée depuis la fenêtre « Pages »
  ResaSite.suitLiens(d);              // et ce qui se réserve ouvre la fenêtre des visiteurs (resa-site.js)
  Passages.suitLiens(d);              // en « Naviguer », un lien vers une autre page joue son passage (passages.js)
  porteeArrive();                     // une page ouverte depuis « Vaut pour » : le même élément s'y choisit (portee.js)
  Entetes.arrive();                   // ou pour recevoir un en-tête, un pied de page à elle (entetes.js)
  const anciens = () => Fil.muet(() => { accrocheAnciens(); if (doc === d && mode === "edit" && !depart) recadreAnciennes(); });
  win.addEventListener("load", () => setTimeout(anciens, 300));      // une fois la page en place : ses images et ses polices changent encore les mesures
  if (doc.readyState === "complete") setTimeout(anciens, 300);
  doc.addEventListener("mousedown", e => {
    fermeMenu();
    if (mode !== "edit" || e.button) return;
    if (enTexte && enTexte.contains(e.target)) return;
    if (choixPar) { e.preventDefault(); finChoixPar(cible(e)); return; }      // on désigne l'objet qui en fera apparaître un autre (survol.js)
    if (Courbe.presse(e)) return;      // une lettre prise à la main (plus-courbe-volet.js)
    if (outilPresse(e)) return;        // un autre outil que « Libre » est en main (outils.js)
    e.preventDefault(); finTexte();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();   // valide la case en cours du panneau
    if (Parties.presse(e)) { clicNet = true; return; }      // une autre partie du module qu'on dessine (mod-parties.js)
    let t = cible(e);
    const ici = { x: e.clientX, y: e.clientY, sx: win.scrollX, sy: win.scrollY, t, bouge: false, un: e.detail < 2 };
    if (t === doc.documentElement || t === doc.body) { if (!e.shiftKey) choisit(null); depart = Object.assign(ici, { cadre: true, ajoute: e.shiftKey }); return; }
    if (e.target.nodeType === 1 && e.target.tagName === "MEP-F") { if (!e.shiftKey) choisit(t); depart = Object.assign(ici, { cadre: true, ajoute: e.shiftKey }); return; }      // le voile d'une fenêtre surgissante : un clic choisit la fenêtre, glisser trace un cadre de sélection
    if (e.metaKey || e.ctrlKey) t = ici.t = derriere(e, t);        // ⌘-clic : l'objet juste derrière
    if (e.shiftKey) { choisit(t, true); depart = Object.assign(ici, { cadre: true, ajoute: true }); return; }
    let courant = sels.map(trouve).find(c => c && c.contains(t)), sous = false;
    if (!courant && sels.length === 1 && !estFeuille(t)) {      // une image ou une vidéo de fond déjà choisie, sous le contenu : appuyer dans le vide de sa bande (sur une zone, pas sur un objet) et glisser la recadre ; un simple clic choisit la zone, comme d'habitude
      const F = trouve(sel), q = F && mediaDeFond(F) && !verrou(sel) ? F.getBoundingClientRect() : null, v = q && (partVue(F, q) || q);
      if (v && e.clientX >= v.left && e.clientX <= v.left + v.width && e.clientY >= v.top && e.clientY <= v.top + v.height) { courant = F; sous = true; }
    }
    if (ici.un) dejaChoisi = !!courant && sels.length === 1;
    const dedans = sels.length === 1 && t.tagName === "MEP-A" && dansBoite(sel, selecteur(t)); ici.e = e.target;
    if (!courant) {
      choisit(t); ici.dedans = dedans;      // on était dans ce module : un clic sur un de ses onglets l'ouvre du premier coup
      if (!estFeuille(t) || verrou(sel)) { depart = Object.assign(ici, { cadre: true }); return; }   // une zone : un clic la choisit ; glisser trace un cadre de sélection
    }
    depart = Object.assign(ici, { cible: courant || t, deja: !!courant, sous });
  }, true);
  doc.addEventListener("mousemove", e => {
    if (mode !== "edit" || outilBouge(e)) return;
    if (!depart) { survol = cible(e); if (survol === doc.body || survol === doc.documentElement) survol = null; Groupes.vise(survol); viseLigne(e); return; }
    futur = null;
    glisse(e);
  }, true);
  doc.addEventListener("mouseup", () => { outilLache(); lache(); }, true);
  doc.addEventListener("mouseleave", () => { survol = null; futur = null; Groupes.vise(null); });
  doc.addEventListener("click", e => {
    if (mode === "edit") {
      const net = clicNet; clicNet = false;
      if (enTexte && enTexte.contains(e.target)) return;
      if (net && e.target.closest && e.target.closest("[data-mepw-nav]")) { setTimeout(Zones.marque, 0); return; }      // les commandes d'un objet déjà choisi répondent : onglet, flèche de diaporama, titre d'accordéon
      e.preventDefault(); e.stopPropagation(); return;
    }
    const a = e.target.closest ? e.target.closest("a[href]") : null;   // en promenade, un lien vers l'extérieur s'ouvre à part
    if (a && /^https?:$/.test(a.protocol) && (a.origin !== win.location.origin || a.target === "_blank")) { e.preventDefault(); window.open(a.href, "_blank", "noopener"); }
  }, true);
  doc.addEventListener("dblclick", e => { if (mode !== "edit" || (enTexte && enTexte.contains(e.target))) return; e.preventDefault(); if (outil !== "libre") return; const t = cible(e); if (verrou(selecteur(t)) || retireSous(e)) return;
    const vise = e.target.nodeType === 1 ? e.target : e.target.parentElement; choisit(t, false, true);
    if (!vise.closest("[data-e]")) { const q = viseImage(t, vise); if (q ? recadre(sel, q.i, q.vue) : recadrable(sel) && recadre(sel)) return; }      // une image : on la recadre (recadrer.js)
    if (Dessins.vise(t, vise)) return;      // un dessin du site : la pièce sous la souris (dessins.js)
    texte(t, vise); }, true);
  doc.addEventListener("contextmenu", e => {
    if (mode !== "edit" || (enTexte && enTexte.contains(e.target))) return;
    e.preventDefault();
    const t = cible(e), f = frame.getBoundingClientRect();
    if (t !== doc.body && t !== doc.documentElement && (Pareils.la() || !sels.map(trouve).some(c => c && c.contains(t)))) choisit(t);
    Parties.droit(e.target); menuObjet(f.left + e.clientX * zoom, f.top + e.clientY * zoom, sousLePointeur(e.clientX, e.clientY));
  }, true);
  doc.addEventListener("submit", e => { if (mode === "edit") e.preventDefault(); }, true);
  doc.addEventListener("keydown", touche, true); doc.addEventListener("keyup", relache, true); suitCases(doc);
  ["copy", "cut", "paste"].forEach(n => doc.addEventListener(n, e => pressePapier(n, e), true));
  win.addEventListener("wheel", molette, { passive: false });
  peint();
  Fil.arrive();                       // on vient ici pour voir ce que ⌘Z a changé : il s'entoure un instant (fil.js)
}
frame.addEventListener("load", brancheCadre);
/* La molette et le balayage à deux doigts sur la page. Laissé au navigateur, le défilement de la page se fait à part (hors du fil de l'appli) :
   la page bouge aussitôt, mais le cadre de sélection, ses poignées et le contour des sections, dessinés par l'appli au-dessus de la page,
   ne suivent qu'à l'image d'après, ou plus tard quand l'appli est occupée. Ils traînaient derrière la page puis la rattrapaient.
   En mode Édition, c'est donc l'appli qui fait défiler la page, et elle redessine le cadre dans le même temps : tout bouge ensemble.
   Restent au navigateur : ⌘ ou Ctrl (zoom, pincement), Maj, ce qu'un objet de la page prend pour lui (loupe, recadrage…),
   et une boîte de la page qui défile elle-même dans ce sens (galerie qui défile, fenêtre à ascenseur). */
function defileSeule(t, dx, dy) {     // une boîte sous la souris peut-elle encore défiler dans le sens du geste ?
  const h = Math.abs(dx) > Math.abs(dy), d = h ? dx : dy;
  for (let e = t && t.nodeType === 1 ? t : t && t.parentElement; e && e !== doc.body && e !== doc.documentElement; e = e.parentElement) {
    const o = win.getComputedStyle(e)[h ? "overflowX" : "overflowY"];
    if (!/auto|scroll/.test(o)) continue;
    const pos = h ? e.scrollLeft : e.scrollTop, max = h ? e.scrollWidth - e.clientWidth : e.scrollHeight - e.clientHeight;
    if (max > 1 && (d < 0 ? pos > 0 : pos < max - 1)) return true;
  }
  return false;
}
function molette(ev) {
  if (mode !== "edit" || !doc || ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.shiftKey || !ev.cancelable) return;
  const u = ev.deltaMode === 1 ? 40 : ev.deltaMode === 2 ? win.innerHeight * 0.875 : 1, dx = ev.deltaX * u, dy = ev.deltaY * u;
  if (!dx && !dy) return;
  if (defileSeule(ev.target, dx, dy)) return;
  ev.preventDefault();
  if (dy) win.scrollBy({ top: dy, behavior: "instant" });
  if (dx) { if (vue.scrollWidth > vue.clientWidth + 1) vue.scrollLeft += dx * zoom; else win.scrollBy({ left: dx, behavior: "instant" }); }      // la page plus large que l'écran (zoom à 100 %) : c'est la vue qui défile de côté
  try { calqueAJour(); ascenseurAJour(); } catch (e) {}
}
function sousLePointeur(x, y) {       // tous les objets empilés sous un point de la page, du dessus vers le fond
  const haut = doc.elementFromPoint(x, y), zone = haut ? sectionDe(haut.closest("mep-a") ? trouve(cleHote(ajoutDe(selecteur(haut.closest("mep-a"))))) || haut : haut) : doc.body, r = [];
  (fenBoite() || doc).querySelectorAll("mep-a").forEach(e => r.push(e));      // une fenêtre surgissante ouverte : seulement ses objets
  zone.querySelectorAll("*").forEach(e => { if (!e.closest("mep-a")) r.push(e); });
  if (zone !== doc.body) r.push(zone);
  return r.filter(e => {
    if (bruit(e) || e.ownerSVGElement || e.__mepZ || Zones.cache(e)) return false;
    for (let p = e.parentElement; p && p !== doc.body; p = p.parentElement) if (p.tagName !== "MEP-A" && texteDirect(p)) return false;
    if (e.tagName === "MEP-A" && e.getAttribute("data-type") === "ligne") return toucheLigne(selecteur(e), { clientX: x, clientY: y });
    const q = e.getBoundingClientRect();
    return q.width > 2 && q.height > 2 && x >= q.left && x <= q.right && y >= q.top && y <= q.bottom && win.getComputedStyle(e).display !== "none";
  }).reverse().sort((a, b) => (b.tagName === "MEP-A") - (a.tagName === "MEP-A")).slice(0, 12);
}
function derriere(e, t) {             // l'objet sous celui qui est choisi, au même endroit (pour atteindre un fond)
  const pile = sousLePointeur(e.clientX, e.clientY), i = pile.indexOf(sel ? trouve(sel) : null);
  return pile[i + 1] || pile[0] || t;
}

/* Une case où l'on est en train d'écrire : ⌘Z y reprend d'abord ce qu'on tape. Une fois la case validée (Entrée, ou la main ailleurs), il défait l'action qu'elle a faite. */
const enSaisie = e => !!e && (e.isContentEditable || (!!e.__tape && (e.tagName === "TEXTAREA" || (e.tagName === "INPUT" && !/^(range|checkbox|radio|color|button|file)$/.test(e.type)))));
function suitCases(d) { [["input", true], ["change", false], ["focusin", false]].forEach(([n, v]) => d.addEventListener(n, ev => { if (ev.target && ev.target.tagName) ev.target.__tape = v; }, true)); }      // d : le document de l'appli, de la page ou d'une fenêtre à part
suitCases(document);
// Les menus Annuler et Rétablir de l'appli Mac (appli-mac/Atelier.swift) : même effet que les raccourcis clavier.
function defaire(refaire) {
  let a = enTexte ? null : document.activeElement; if (a === frame && doc) a = doc.activeElement;
  if (enTexte || enSaisie(a)) { (enTexte ? doc : a.ownerDocument).execCommand(refaire ? "redo" : "undo"); return; }
  if (!dlg.hasAttribute("open")) { refaire ? Fil.retablit() : Fil.annule(); return; }
  const F = dlg.__fil; if (!F || !F.tete.isConnected) return;      // une fenêtre qui change le site à mesure (« Thème », « Fond des pages ») : ce qu'on y a fait s'y défait. Les autres ne changent rien avant leur bouton
  const x = Fil.prochaine(!refaire); if (!x || x.quand < F.depuis) return;
  Fil.agit(!refaire, true); F.repeint();
}
function filDlg(repeint) { const F = dlg.hasAttribute("open") && dlg.__fil; dlg.__fil = { depuis: F ? F.depuis : Date.now(), tete: dlg.firstElementChild, repeint }; }
window.atelier = { annuler: () => defaire(false), retablir: () => defaire(true) };
const dansChamp = e => /INPUT|SELECT|TEXTAREA/.test((e.target && e.target.tagName) || "") || dlg.hasAttribute("open");
function touche(e) {
  if (rec && toucheRec(e)) return;
  if (enTexte) { if (e.key === "Escape" || (e.key === "Enter" && !e.isComposing && enTexte.hasAttribute("data-brut"))) { if (e.key === "Enter") e.preventDefault(); tientTexte = false; finTexte(); } else if (e.key === "Tab" && TableauPlus.suivante(enTexte, e.shiftKey)) e.preventDefault(); return; }
  const cmd = e.metaKey || e.ctrlKey, k = (e.key || "").toLowerCase(), fait = f => { e.preventDefault(); f(); };
  if (cmd && k === "f" && !e.altKey && !e.shiftKey && !(e.metaKey && e.ctrlKey) && !dlg.hasAttribute("open") && mode === "edit" && doc) return fait(Trouve.prend);      // trouver un réglage (plus-trouve.js)
  if (cmd && k === "z") { if (!enSaisie(e.target)) fait(() => defaire(e.shiftKey)); return; }      // la main sur un curseur, une liste ou une case du volet aussi
  if (dansChamp(e)) return;
  if (cmd && k === "s") return fait(enregistre);
  if (cmd && (k === "=" || k === "+")) return fait(() => zoome(1));
  if (cmd && k === "-") return fait(() => zoome(-1));
  if (cmd && k === "0") return fait(() => zoome(0));
  if (!cmd && !e.altKey && e.shiftKey && k === "r") return fait(() => basculeRegles("on"));
  if (!cmd && !e.altKey && e.shiftKey && k === "g") return fait(() => basculeRegles("grille"));
  if (!cmd && !e.altKey && e.shiftKey && k === "m") return fait(() => basculeRegles("marges"));
  if (toucheOutil(e, k, cmd)) return;      // les lettres des outils, la barre d'espace, les points d'une découpe (outils.js)
  if (mode !== "edit" || !doc) return;
  if (!cmd && !e.altKey && !e.shiftKey && k === "s") return fait(() => passeSurvol(!enSurvol));      // Normal / Survol (survol.js)
  if (jalonSel && !sel && toucheJalon(e)) { e.preventDefault(); return; }      // un repère posé est choisi : Suppr le retire, les flèches le déplacent, Échap le lâche
  if (e.key === "Escape" && choixPar) { finChoixPar(null); return; }
  if (e.key === "Escape") {
    fermeMenu(); if (depart && depart.cadre) { depart = null; cadreSel = null; return; }
    const el = sel && trouve(sel);
    if (Pareils.sort()) return;      // tous les pareils : l'élément d'où l'on est parti
    if (Dessins.sort()) return;      // une pièce d'un dessin : tout le dessin
    if (!el && fenId) { fermeFen(); return; }      // rien de choisi, une fenêtre surgissante ouverte : on revient à la page
    if (Groupes.remonte()) return;      // entré dans un groupe : le groupe entier
    if (el && enBoite(el)) { choisit(el.parentElement, false, true); return; }      // dans une boîte : sa boîte
    choisit(el && el.parentElement && el.parentElement !== doc.documentElement && el !== doc.body && el.tagName !== "MEP-A" && el.parentElement.tagName !== "MEP-F" ? el.parentElement : null); return;
  }
  if (cmd && k === "v") return fait(() => e.altKey ? (e.shiftKey ? StylePart.ouvre() : collerStyle()) : coller());
  if (cmd && k === "a" && !e.altKey) return fait(() => { if (!(outil === "decouper" && tousLesPoints())) toutChoisir(); });      // dans la découpe : tous les points de la forme (decouper.js)
  if (!sel) return;
  if (cmd && k === "c") return fait(() => e.altKey ? copierStyle() : copier());
  if (cmd && k === "x") return fait(couper);
  if (cmd && k === "d") return fait(dupliquer);
  if (cmd && e.altKey && e.code === "KeyG") return fait(encadre);      // une boîte autour de ce qui est choisi (boites.js)
  if (cmd && k === "g") return fait(() => e.shiftKey ? degrouper() : grouper());
  if (cmd && k === "l") return fait(verrouille);
  if (cmd && e.key === "ArrowUp") return fait(() => plan(e.shiftKey ? "avant" : "devant"));
  if (cmd && e.key === "ArrowDown") return fait(() => plan(e.shiftKey ? "arriere" : "derriere"));
  if (cmd) return;
  const pas = (e.shiftKey ? OPT.pas10 : OPT.pas) || 1, f = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
  if (f) fait(() => {
    const un = cibles().length === 1 && cibles()[0] === sel, sv = un && svRegle(sel);      // en mode Survol : la place survolée ; un objet qui n'apparaît qu'au survol, sa place
    if (!sv && !(un && enSurvol && estRevele(sel))) quitteSurvol("déplacer l'objet");
    cibles().forEach(s => {
      const droit = sepTendu(s) || estSepSite(trouve(s)); if (droit && !f[1]) return;      // un séparateur va d'un bord à l'autre : les flèches ne le poussent que vers le haut ou le bas
      const g = sv ? geoSurvol(s) : geoDe(s, true); if (!droit) g.x = (g.x || 0) + f[0]; g.y = (g.y || 0) + f[1]; if (!g.x) delete g.x; if (!g.y) delete g.y;
    });
    rendu(); if (accroches(cibles())) rendu(); valide(); champs();
  });
  else if (e.key === "Backspace" || e.key === "Delete") fait(supprimer);
}
window.addEventListener("keydown", touche); window.addEventListener("keyup", e => relache(e)); window.addEventListener("blur", () => relache());
window.addEventListener("resize", taille);
function pressePapier(n, e) {         // Copier, Couper, Coller venus des menus de l'appli ou du navigateur
  if (mode !== "edit" || enTexte || dansChamp(e) || !doc) return;
  if (n !== "paste" && !sel) return;
  e.preventDefault(); n === "copy" ? copier() : n === "cut" ? couper() : coller();
}
["copy", "cut", "paste"].forEach(n => document.addEventListener(n, e => pressePapier(n, e)));
function zoome(sens) {
  const pas = [0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2];
  if (!sens) zoomVoulu = 0; else { const i = pas.findIndex(v => v > zoom - 0.001); zoomVoulu = sens > 0 ? pas[Math.min(pas.length - 1, (pas[i] - zoom < 0.001 ? i : i - 1) + 1)] : pas[Math.max(0, (i < 0 ? pas.length : i) - 1)]; }
  const z = $("#zoom"); if (z) z.value = [...z.options].some(o => +o.value === zoomVoulu) ? String(zoomVoulu) : "0";
  taille(); signature = "";
}

/* ---------- copier, coller, dupliquer, supprimer ---------- */
const enHex = v => { const m = /^rgba?\(\s*(\d+)[, ]+(\d+)[, ]+(\d+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(v || ""); if (!m) return v; const h = n => (+n).toString(16).padStart(2, "0"), a = m[4] == null ? 1 : /%$/.test(m[4]) ? parseFloat(m[4]) / 100 : +m[4]; return "#" + h(m[1]) + h(m[2]) + h(m[3]) + (a < 1 ? h(Math.round(a * 255)) : ""); };
function enAjout(e) {                 // l'équivalent « ajouté » d'un objet du site, pour le copier ou le dupliquer
  const cs = win.getComputedStyle(e), w = Math.round(e.offsetWidth || e.getBoundingClientRect().width), h = Math.round(e.offsetHeight || e.getBoundingClientRect().height);
  if (e.tagName === "IMG") return { type: "image", data: { src: adresseSite(e.getAttribute("src")) || "", alt: e.getAttribute("alt") || "" }, g: { w, h }, c: { fit: cs.objectFit === "fill" ? "" : cs.objectFit, rayon: parseFloat(cs.borderTopLeftRadius) || undefined } };
  if (MEDIA.test(e.tagName) || !texteDirect(e)) return null; MepLettres.rends(doc, e); MepVif.rends(doc, e);
  const lien = e.tagName === "A" || e.tagName === "BUTTON", fond = enHex(cs.backgroundColor);
  const c = { color: enHex(cs.color), font: cs.fontFamily, gras: cs.fontWeight, align: /center|right|justify/.test(cs.textAlign) ? cs.textAlign : undefined, ital: cs.fontStyle === "italic" ? "italic" : undefined,
    maj: cs.textTransform !== "none" ? cs.textTransform : undefined, ls: parseFloat(cs.letterSpacing) || undefined, bg: /^#\w{6}$/.test(fond) || (/^#\w{8}$/.test(fond) && !/00$/.test(fond)) ? fond : undefined, rayon: parseFloat(cs.borderTopLeftRadius) || undefined };
  const g = { w, fs: Math.round(parseFloat(cs.fontSize) * 10) / 10, lh: cs.lineHeight === "normal" ? undefined : +(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize)).toFixed(2) };
  if (lien) g.h = h;
  return { type: lien ? "bouton" : "texte", data: lien ? { html: e.innerHTML, href: e.getAttribute("href") || "#" } : { html: e.innerHTML }, g, c };
}
function fiche(s) {                   // un objet choisi, prêt à être reposé ailleurs : { a, it }
  const a = ajoutDe(s), e = trouve(s);
  if (a) return Object.assign({ a: copie(a), it: copie(P.el[s]) }, placeVue(e), a.type === "boite" || enfantsBoite(s).length ? { contenu: ficheContenu(s) } : {});      // une boîte, un module se copient avec ce qu'ils contiennent
  if (secDe(s)) return ficheSection(s);
  if (e && estSepSite(e)) return ficheSepSite(e);      // un séparateur du site : son pareil en séparateur ajouté (separateurs.js)
  const x = e && enAjout(e); if (!x) return null;
  const hote = sectionDe(e), r = e.getBoundingClientRect(), o = hote.getBoundingClientRect(), g = Object.assign({ x: Math.round(r.left - o.left - o.width / 2), y: Math.round(r.top - o.top - hote.clientTop), acc: "c" }, x.g);
  return Object.assign({ a: { id: "", dans: selecteur(hote), type: x.type, data: x.data }, it: Groupes.note(s, { d: copie(g), m: copie(g), c: copie(x.c), nom: TYPES[x.type] }) }, placeVue(e));
}
const placeVue = e => { if (!e || !e.offsetWidth) return {}; const r = cadreDroit(e), w = e.offsetWidth, h = e.offsetHeight, n = v => +v.toFixed(1); return { ou: { q: appareil, x: n((r.l + r.r - w) / 2), y: n((r.t + r.b - h) / 2), w, h } }; };      // où il était, compté dans ce qui le portait : des objets copiés ensemble se reposent dans la même disposition
function disposition(fs, q) {         // la place des uns par rapport aux autres sur cet appareil : { l : [{ x, y }], w, h } ; rien pour un objet seul, ou quand elle ne se déduit pas (ils ne se comptent pas depuis le même point)
  const gs = fs.map(f => f.it[q]), vus = fs.every(f => f.ou && f.ou.q === q), d = (f, g) => [g.ancre || f.a.dans, g.acc || "g", g.accy || "h"].join("|"); if (fs.length < 2 || gs.some(g => !g)) return null;
  if (!vus && (gs[0].acc === "e" || gs.some((g, i) => d(fs[i], g) !== d(fs[0], gs[0])))) return null;
  const l = vus ? fs.map(f => f.ou) : gs.map(g => ({ x: g.x || 0, y: g.y || 0, w: g.w || 200, h: g.h || 40 })), x = Math.min(...l.map(p => p.x)), y = Math.min(...l.map(p => p.y));
  return { l: l.map(p => ({ x: p.x - x, y: p.y - y })), w: Math.max(...l.map(p => p.x + p.w)) - x, h: Math.max(...l.map(p => p.y + p.h)) - y };
}
const pose = (...x) => Groupes.ensemble(() => poseFiches(...x));      // des objets groupés copiés ensemble font un nouveau groupe
function poseFiches(fiches, dx, dy, ici, B) {      // repose des objets copiés ; ici : dans la section sous les yeux plutôt qu'à leur place d'origine ; B : dans cette boîte
  const neufs = [], libres = [], logis = [], suites = [], noms = {}, hote = ici ? section() : null, prises = new Set(fiches.filter(f => f.sec).map(f => cleSection(f.sec)));
  const F = fenBoite(), cleF = F ? selecteur(F) : null, choisie = sectionChoisie();
  const bloc = fiches.filter(f => f.a && f.a.type !== "separateur" && !APPAREILS.some(q => FIXES[((f.it || {})[q] || {}).fixe]) && !prises.has(cleHote(f.a))), dispo = { d: disposition(bloc, "d"), m: disposition(bloc, "m") };      // plusieurs objets : ils gardent leur disposition
  fiches.forEach(f => {
    if (f.sec) { const n = poseSection(f, ici); if (n) neufs.push(n); return; }
    if (prises.has(cleHote(f.a))) return;      // déjà reposé avec sa section
    const id = nouvelId(), s = `mep-a[data-id="${id}"]`, a = Object.assign(copie(f.a), { id }), it = copie(f.it);
    delete it.partout; delete a.partout; Groupes.suis(it);
    if (ici) delete it.t;             // collé ailleurs : sur tablette, il se range tout seul
    const moi = appareil === "m" ? it.m : it.d, dans_ = q => { const D = dispo[q], p = D && D.l[bloc.indexOf(f)]; return p ? { x: p.x - D.w / 2, y: p.y } : null; };      // sa place dans l'ensemble, depuis le milieu du haut
    const nid = B && a.type !== "separateur", dansB = !nid && estAjout(a.dans);      // nid : il va dans la boîte choisie ; dansB : il vient d'une boîte
    const ailleurs = F ? cleHote(a) !== cleF : !!fenDans(a);      // une fenêtre surgissante est ouverte : tout se colle dedans ; elle est fermée : rien ne s'y colle, l'objet va dans la page
    const sep = a.type === "separateur" && moi.acc === "e";      // un séparateur reste collé à son bord : il ne se décale pas
    const origine = sep ? trouve(moi.ancre || a.dans) : null, vers = sep && !hote && !ailleurs && choisie && origine && choisie !== origine ? choisie : null;      // un séparateur collé alors qu'une autre section est choisie : il va sur celle-là, au même bord
    if (nid) { a.dans = B; delete a.libre; delete it.zl; chaqueGeo(it, g => { delete g.ancre; delete g.fixe; }); logis.push(s); }
    else if (hote || ailleurs || !trouve(a.dans) || vers) {
      if (dansB) chaqueGeo(it, (g, q) => { ["accy", "accf", "wl"].forEach(k => delete g[k]); const p = dans_(q) || { x: -(g.w || 200) / 2, y: 0 }; g.acc = "c"; g.x = Math.round(p.x); g.y = Math.round(40 + p.y); });      // sorti de sa boîte : au milieu de la section
      const h = vers || hote || section(); a.dans = selecteur(h); chaqueGeo(it, g => { if (g.ancre) g.ancre = a.dans; });
      if ((ici || ailleurs) && !sep) { const r = h.getBoundingClientRect(); delete moi.accy; moi.y = Math.round(Math.max(20, (F ? r.height / 2 : win.innerHeight / 2 - r.top) - 60) + (dans_(appareil === "m" ? "m" : "d") || { y: 0 }).y); }
      if (F) entreFen(a, it, cleF);      // dans la fenêtre : pour de bon, au milieu de sa largeur (fenetres.js)
    }
    if (sep) { if (!hote && !ailleurs && !vers) autreBordSep(a, it); }      // dupliqué dans sa section : il arrive sur l'autre bord
    else chaqueGeo(it, g => { g.x = (g.x || 0) + dx; g.y = (g.y || 0) + dy; });
    P.aj.push(a); P.el[s] = it; neufs.push(s); libres.push(s); noms[cleAjout(f.a)] = s;
    if (f.contenu) { const l = poseContenu(f.contenu, noms); if (ici) l.forEach(x => { delete P.el[x].t; }); Zones.suitNoms([s], noms); }
    if (!nid && Zones.est(a.dans)) suites.push([s, cleAjout(f.a)]);      // dupliqué dans un onglet, un volet : sous l'original
    suitPartage(s);
  });
  ancreNoms(Object.values(noms), noms);
  if (neufs.length) { sels = neufs; sel = neufs[neufs.length - 1]; rendu(); if (logis.length > 1 && logis.length === bloc.length) logeBloc(logis, dispo); else logis.forEach(s => logeNeuf(s)); Zones.apres(suites); if (accroches(libres)) rendu(); neufs.forEach(s => { if ((ajoutDe(s) || {}).type === "separateur") regleNiveauSep(s); }); valide(); peint(); const n = trouve(sel); if (n && estSection(sel)) montre(n); }      // un séparateur recopié choisit son niveau là où il arrive
  return neufs.length;
}
const duSite = s => { const e = trouve(s); return !!e && e !== doc.body && !estAjout(s) && !estSection(s) && !estSepSite(e) && (estEntree(e) || !enAjout(e)); };      // une zone, une section, une entrée d'une liste du site : sa copie reste un morceau du site (copies.js). Un texte, une image ou un bouton du site se copie en objet libre
const ficheChoisie = s => duSite(s) ? ficheSite(s, true) : fiche(s);
function copier() {
  if (Pareils.refuse("Copier")) return;
  const ss = sansContenu(sels), fs = ss.map(ficheChoisie).filter(Boolean), non = ss.filter(duSite).map(s => refusCopie(trouve(s))).find(Boolean);
  presse = { fiches: fs, cle: cle(), groupes: Groupes.copies(ss), style: presse && presse.style };
  dit(fs.length ? (fs.length > 1 ? fs.length + " objets copiés" : "Copié") : non || "Cet objet ne se copie pas tel quel : « Copier le style » marche pour tout.", non && !fs.length ? 8000 : undefined);
}
function couper() { if (Pareils.refuse("Couper")) return; copier(); if (presse.fiches.length) supprimer(); }
function coller() {
  if (!presse || !presse.fiches || !presse.fiches.length) { dit("Rien à coller pour l'instant"); return; }
  const fs = presse.fiches.filter(f => !f.site), sites = presse.fiches.filter(f => f.site);
  const B = sels.length !== 1 || fs.some(f => f.sec || cleAjout(f.a) === sel) ? null : estBoite(sel) ? sel : Zones.pourColler(fs);      // une boîte est choisie : ce qu'on colle va dedans ; pareil pour l'onglet ou le volet qu'on a sous les yeux
  Groupes.ensemble(() => poseEnsemble(sites.length ? colleSite(sites) : [], fs, presse.cle !== cle(), B), presse.groupes);
}
function dupliquer() {
  if (Pareils.refuse("Dupliquer")) return;
  const ss = sansContenu(sels), sites = ss.filter(duSite), fs = ss.filter(s => !sites.includes(s)).map(fiche).filter(Boolean);
  if (!Groupes.ensemble(() => poseEnsemble(sites.length ? dupliqueSites(sites.map(trouve)) : [], fs), Groupes.copies(ss)) && !sites.length) dit("Cet objet ne se duplique pas.");
}
function poseEnsemble(copies, fs, ici, B) {      // ce qui vient du site (déjà posé : copies, ses éléments), puis les objets libres. Un seul pas pour « Annuler ». Rend leur nombre
  const n = fs.length ? pose(fs, 24, 24, ici, B) : 0; if (!copies.length) return n;
  const neufs = copies.map(selecteur).concat(n ? sels : []); sels = neufs; sel = neufs[0]; rendu();
  if (!n) valide(); else Fil.encore();
  peint(); const e = trouve(sel); if (e) montre(e);
  const c = copieDe(sel), k = copies.length;
  dit(`${k > 1 ? k + " copies posées" : "Copie posée"} ${ici ? "sur cette page" : "juste après l'original"}${c && c.partout ? ", sur toutes les pages" : ""}. ⌘Z ${k > 1 ? "les" : "la"} retire.`);
  return n + k;
}
function copierStyle() { if (!sel || !trouve(sel)) return; presse = Object.assign(presse || {}, { style: StylePart.copieDe(sel) }); dit("Style copié. ⌥⌘V le colle en entier, ⇧⌥⌘V seulement une partie."); }
function collerStyle() {
  if (!presse || !presse.style || !sel) { dit("Aucun style copié"); return; }
  sels.forEach(s => {
    const it = itemDe(s, true), c = copie(presse.style.c), g = presse.style.g;
    StylePart.PAS_COPIES.forEach(k => delete c[k]);      // ce qui est à l'objet, pas à son style (plus-style.js)
    Dessins.style(c, it.c, s);        // un dessin du site : ses couleurs et ses traits passent à un autre dessin, pas ses pièces (dessins.js)
    const sens = it.c.sensx; Object.assign(it.c, c);
    if (it.c.sensx !== sens) Ecriture.ecrit(s, "c.sensx", it.c, it.c.sensx, sens);      // un texte qui passe de côté : son cadre tourne avec lui (plus-texte.js)
    const ici = geoDe(s, true); ["fs", "lh", "rot", "pad", "forme", "tr", "bords", "cn", "r3x", "r3y", "r3p", "r3o"].forEach(k => { if (g && g[k] != null) ici[k] = copie({ v: g[k] }).v; });
  });
  rendu(); valide(); peint();
}
/* Une section garde le décalage qu'on lui a donné en la glissant, par-dessus une voisine ou loin d'elle. Quand cette voisine change (supprimée, déplacée), le décalage
   n'a plus de sens : la section revient toucher la nouvelle, avec celles qui la suivaient du même pas. Un chevauchement voulu ailleurs dans la page reste. */
const decalage = e => geoVu(selecteur(e)).y || 0;
const voisine = (e, sens) => { do e = sens < 0 ? e.previousElementSibling : e.nextElementSibling; while (e && (bruit(e) || !e.offsetHeight)); return e && sectionDe(e) === e ? e : null; };
function recolle(e) {                 // la section et celles qui la suivent avec le même décalage
  const y = e ? decalage(e) : 0; if (!y) return false;
  for (let x = e; x && decalage(x) === y; x = voisine(x, 1)) { const s = selecteur(x); chaqueGeo(P.el[s], g => { delete g.y; }); if (vide(P.el[s])) delete P.el[s]; }
  return true;
}
const tientTout = e => !!e && (e === doc.body || e.id === "mep-page" || e.tagName === "MAIN" || !!e.querySelector("#mep-page,main"));      // la zone qui contient toutes les sections
function gardeTout() {                // elle ne se supprime pas et ne se masque pas : la page entière disparaîtrait, avec tout ce qu'on y ajoute ensuite. Rend vrai s'il ne reste rien à faire
  const garde = sels.filter(s => { const e = trouve(s); return !e || !tientTout(e); }); if (garde.length === sels.length) return false;
  if (garde.length) { sels = garde; sel = garde[garde.length - 1]; return false; }
  dit("Cette zone contient toutes les sections de la page : elle ne se supprime pas. Choisir une section, puis la supprimer.", 7000); return true;
}
function supprimer(su) {              // un ajout, une copie disparaissent ; un objet du site est masqué (il revient par l'œil des calques), une entrée d'une de ses listes retirée (listes.js)
  let masques = 0, sections = 0, partis = 0, fens = 0, copies = 0, otees = 0, communs = 0; if (Pareils.refuse("Supprimer") || gardeTout()) return;
  if (su !== "toutes" && Entetes.retire()) return;      // l'en-tête, le pied de page du site : de cette page seulement, ou de toutes ? (« toutes » : c'est répondu)
  const tenus = new Map(sels.map(s => [s, trouve(s)])), groupes = [].concat(...sels.map(Groupes.notes)), zs = P.aj.map(cleAjout).filter(Zones.est), boites = sels.every(estBoite);      // un élément du site qui s'en va change le repère de ses voisins : on suit les éléments
  sels.slice().forEach(s0 => {
    const e0 = tenus.get(s0), s = estAjout(s0) || estSection(s0) || !e0 || !e0.isConnected ? s0 : selecteur(e0), a = ajoutDe(s), x = secDe(s);
    if (e0 && !e0.isConnected && !a && !x) return;      // parti avec la copie qui le contenait
    if (estAjout(s) && !a) return;      // parti avec sa section
    if ((a || x || {}).partout) communs++;
    if (a) { P.aj.splice(P.aj.indexOf(a), 1); delete P.el[s]; }
    else if (x) {
      const e = trouve(s); if (e && !x.fen) { recolle(voisine(e, 1)); const p = voisine(e, -1); if (p && decalage(p) > 0) recolle(p); }
      partis += retireSection(x); sections++; if (x.fen) fens++; }
    else if (copieDe(s)) { const non = refusRetrait(s); if (non) dit(non, 9000); else { retireCopie(s); copies++; } }
    else if (s !== "body" && e0) { const v = aRetirer(e0); if (!v) { geoDe(s, true).hide = true; masques++; if (P.el[s].partout) communs++; } else { const r = retireEntree(v); if (r === "copie") copies++; else if (r) otees++; } }
  });
  const contenu = nettoieBoites(zs);   // une boîte part avec ce qu'elle contient
  Groupes.menage(groupes);             // d'un groupe, il ne reste peut-être qu'un objet
  sel = null; sels = []; rendu(); valide(); peint();
  const dou = communs ? ", de toutes les pages" : "";      // ce qu'on voyait partout n'est plus nulle part : le dire
  if (contenu && !sections) dit(`${boites ? "Boîte supprimée" : "Supprimé"} avec ${contenu > 1 ? "ses " + contenu + " objets" : "son objet"}${dou}. ⌘Z ${boites ? "la" : "le"} fait revenir.`);
  if (sections) dit(`${fens ? "Fenêtre" : "Section"} supprimée${partis ? ` avec ${partis > 1 ? "ses " + partis + " objets" : "son objet"}` : ""}${dou}. ⌘Z la fait revenir.`);
  else if (masques) dit("Masqué sur " + NOMS_APPAREIL[appareil] + (communs ? ", sur toutes les pages" : "") + " : l'œil, dans les calques, le fait revenir.");
  else if (otees) dit(`${otees > 1 ? "Retirés" : "Retiré"} de la page, sur tous les écrans. L'œil des calques ou ⌘Z ${otees > 1 ? "les" : "le"} remet.`, 7000);
  else if (copies) dit(copies > 1 ? "Copies supprimées. ⌘Z les fait revenir." : "Copie supprimée. ⌘Z la fait revenir.");
  else if (communs && !contenu) dit(`${communs > 1 ? "Supprimés" : "Supprimé"} de toutes les pages. ⌘Z ${communs > 1 ? "les" : "le"} fait revenir.`);
}
const retireAjout = supprimer;
function toutChoisir() {              // tous les objets de la section sous les yeux
  const B = sel && boiteDe(sel);       // dans une boîte : tout ce qu'elle contient
  if (B) { sels = Groupes.complete(enfantsBoite(B).map(cleAjout).filter(s => trouve(s) && !verrou(s))); sel = sels[sels.length - 1] || null; peint(); return; }
  const z = section(), pris = [];
  P.aj.forEach(a => { const s = cleAjout(a), n = trouve(s); if (n && !boiteDe(s) && !Zones.est(s) && a.type !== "separateur" && !verrou(s) && z.contains(trouve(geoVu(s).ancre || a.dans))) pris.push(s); });
  z.querySelectorAll("*").forEach(e => { if (estObjet(e) && e.tagName !== "MEP-A") { const s = selecteur(e); if (!verrou(s)) pris.push(s); } });
  sels = Groupes.complete(sansContenu(pris)); sel = sels[sels.length - 1] || null; peint();
}

/* ---------- ranger : plans, alignement, groupes, verrou ---------- */
const niveauDe = e => { const s = selecteur(e), z = s && P.el[s] ? geoVu(s).z : null; return z != null ? z : parseInt(win.getComputedStyle(e).zIndex) || 0; };      // le niveau choisi (celui qui s'écrit peut être renuméroté : plansBas, moteur.js)
function enferme(e) {                 // cet élément garde-t-il ses objets pour lui ? (décalé, tourné, transparent, découpé, filtré… : le navigateur les range alors tous ensemble)
  const c = win.getComputedStyle(e), oui = v => !!v && v !== "none";
  return (c.zIndex !== "auto" && c.position !== "static") || /fixed|sticky/.test(c.position) || c.opacity < 1 || c.isolation === "isolate" || (c.mixBlendMode && c.mixBlendMode !== "normal") || [c.transform, c.translate, c.rotate, c.scale, c.filter, c.backdropFilter || c.webkitBackdropFilter, c.clipPath, c.maskImage || c.webkitMaskImage, c.perspective].some(oui) || /transform|opacity|filter/.test(c.willChange || "");
}
const boiteQuiEnferme = e => { let r = null; for (let p = e.parentElement; p && p !== doc.body; p = p.parentElement) if (enferme(p)) r = p; return r; };      // la plus grande
function dessus(e, sauf) {            // le plus haut niveau, dans la page, de ce qui touche cet objet hors de « sauf » ; null : rien ne le touche
  const r = rectPage(e); let haut = null;
  doc.querySelectorAll("mep-a,mep-s").forEach(x => {
    if (x === e || x.__mepZ || sauf.contains(x) || x.contains(e) || x.closest("mep-f")) return;
    const q = rectPage(x), b = boiteQuiEnferme(x) || x; if (q.r <= r.l || q.l >= r.r || q.b <= r.t || q.t >= r.b || /fixed|sticky/.test(win.getComputedStyle(b).position)) return;
    haut = Math.max(haut == null ? -Infinity : haut, niveauDe(b));
  });
  return haut;
}
const plusHaut = (a, b) => niveauDe(a) - niveauDe(b) || (a.compareDocumentPosition(b) & 4 ? -1 : 1);      // positif : a est dessiné devant b (à niveau égal, le dernier de la page)
function voisinsDePile(e) {            // les ajouts qui s'empilent avec lui, du fond vers le devant, sans lui
  const seul = !boiteQuiEnferme(e), fixe = x => { const s = selecteur(x), it = P.el[s]; return !!(it && FIXES[geoVu(s).fixe]); };
  return [...doc.querySelectorAll("mep-a")].filter(x => x !== e && !x.__mepZ && !fixe(x) && x.closest("mep-f") === e.closest("mep-f") && (x.parentElement === e.parentElement || (seul && !boiteQuiEnferme(x)))).sort(plusHaut);
}
function posePile(e, b, avant) {       // juste devant (avant) ou juste derrière b ; ceux du dessus ne montent d'un niveau que s'il n'y a pas de place entre eux
  const l = voisinsDePile(e), apres = (x, y) => !!(x.compareDocumentPosition(y) & 4), k = l.indexOf(b) + (avant ? 1 : 0), n = new Map(l.map(x => [x, niveauDe(x)]));
  n.set(e, avant ? n.get(b) + (apres(b, e) ? 0 : 1) : n.get(b) - (apres(e, b) ? 0 : 1)); l.splice(k, 0, e);
  for (let i = Math.max(1, k); i < l.length; i++) {
    const x = l[i], d = l[i - 1], bas = n.get(d) + (apres(d, x) ? 0 : 1);
    if (n.get(x) < bas) n.set(x, bas); else if (i > k) break;
  }
  n.forEach((z, x) => { if (x === e || z !== niveauDe(x)) geoDe(selecteur(x), true).z = z; });
}
function plan(quoi) {                 // avant · arriere · devant (d'un cran) · derriere (d'un cran)
  let levee = false, bout = ""; const l = cibles().map(trouve), faits = new Set(), sens = quoi === "devant" ? 1 : -1;
  if (/^de/.test(quoi)) Groupes.piles(l.filter(e => ajoutDe(selecteur(e)) && !FIXES[geoVu(selecteur(e)).fixe])).forEach(es => {      // d'un cran : derrière (ou devant) un objet de plus, pas un niveau de plus, qui ne changerait souvent rien à voir ; ce qui est choisi avance ensemble
    const n = Groupes.cranDe(es, sens); if (n) es.forEach(e => faits.add(e)); else if (n === null) es.forEach(e => { if (secDe(selecteur(sectionDe(e)))) { bout = quoi; faits.add(e); } });      // parmi le contenu du site, le niveau continue : c'est lui qui passe derrière ou devant ce contenu
  });
  else if (l.length > 1) l.sort(quoi === "avant" ? plusHaut : (a, b) => plusHaut(b, a));      // chacun passe à son tour : ils gardent leur ordre entre eux
  l.filter(e => !faits.has(e)).forEach(e => {
    const s = selecteur(e), g = geoDe(s, true), z = g.z != null ? g.z : parseInt(win.getComputedStyle(e).zIndex) || 0;
    const autres = [...e.parentElement.children].filter(x => x !== e).map(niveauDe);
    g.z = quoi === "avant" ? Math.max(z, ...autres) + 1 : quoi === "arriere" ? Math.min(z, ...autres) - 1 : quoi === "devant" ? z + 1 : z - 1;
    if (quoi !== "avant" || !ajoutDe(s) || FIXES[g.fixe]) return;
    const S = sectionDe(e), h = dessus(e, S || e); if (h == null) return;      // il déborde sur ses voisines : devant elles aussi
    const B = boiteQuiEnferme(e);
    if (!B) g.z = Math.max(g.z, h + 1);
    else if (B === S && secDe(selecteur(S)) && niveauDe(S) <= h) { geoDe(selecteur(S), true).z = h + 1; levee = true; }      // sa section le garde pour elle : c'est elle qui passe devant
  });
  rendu(); valide(); peint();
  if (bout) { const un = l.length < 2; dit(bout === "devant" ? (un ? "Il est déjà devant tout ce qu'il touche." : "Ils sont déjà devant tout ce qu'ils touchent.") : un ? "Il est déjà derrière tout ce qu'il touche." : "Ils sont déjà derrière tout ce qu'ils touchent."); }
  if (levee) dit("Toute la section passe devant ses voisines : décalée, transparente ou découpée, elle ne laisse pas un objet passer devant tout seul.");
}
function zoneDe(e) { const a = ajoutDe(selecteur(e)); return a ? trouve(geoDe(selecteur(e)).ancre || a.dans) || doc.body : e.parentElement; }
/* aligner, répartir, donner la même taille, grouper : un groupe entier compte pour un seul objet (groupes.js) */
const aligne = quoi => Groupes.aligne(quoi), repartit = axe => Groupes.repartit(axe), memeTaille = quoi => Groupes.memeTaille(quoi);
const grouper = () => Groupes.grouper(), degrouper = () => Groupes.degrouper();
function verrouille() { if (Pareils.refuse("Verrouiller")) return; const v = !sels.every(verrou); sels.forEach(s => { const it = itemDe(s, true); if (v) it.ver = 1; else delete it.ver; }); valide(); peint(); }
function masque() { if (gardeTout()) return; sels.forEach(s => { if (s !== "body") geoDe(s, true).hide = true; }); rendu(); valide(); peint(); Entetes.ditMasque(sels); }
function gardeReperes(bouge, partout) {  // bouge() déplace, ajoute ou retire des éléments dans la page : les repères qui passent par eux (« la 3e section ») changent de nom, et on les suit.
  const reps = new Map(), note = s => { if (s && !reps.has(s) && !Pareils.est(s)) { const x = trouve(s); if (x) reps.set(s, x); } };      // partout : le changement vaut pour toutes les pages (une copie dans le pied de page), les réglages communs changent donc de nom aussi
  const VERS = ["svpar", "svx"], change = (o, k, f) => { if (o && o[k]) o[k] = f(o[k]); };
  Object.keys(P.el).forEach(s => { const it = P.el[s]; if (partout || !it.partout) note(s); chaqueGeo(it, g => note(g.ancre)); VERS.forEach(k => note(it[k])); });
  if (partout) Object.keys(P.com || {}).forEach(note);
  P.aj.forEach(a => note(a.dans)); P.sec.forEach(x => { if (partout || !x.partout) note(x.dans); }); Object.keys(P.ord).forEach(note); sels.forEach(note);
  const copies = presse && presse.cle === cle() ? (presse.fiches || []).filter(f => f.a) : [];          // ce qui est copié garde aussi sa section
  const sites = presse && presse.cle === cle() ? (presse.fiches || []).filter(f => f.site) : []; sites.forEach(f => note(f.s));      // et ce qui vient du site, l'endroit d'où il vient (copies.js)
  copies.forEach(f => { note(f.a.dans); chaqueGeo(f.it, g => note(g.ancre)); });
  bouge();
  const neuf = s => reps.has(s) && reps.get(s).isConnected ? selecteur(reps.get(s)) : s, el = {}, ord = {};
  for (const s in P.el) el[neuf(s)] = P.el[s];
  P.el = el;
  if (partout) { const com = {}; for (const s in P.com || {}) com[neuf(s)] = P.com[s]; P.com = com; }      // les réglages communs que cette page cache (portee.js)
  for (const s in P.el) { chaqueGeo(P.el[s], g => change(g, "ancre", neuf)); VERS.forEach(k => change(P.el[s], k, neuf)); }
  P.aj.forEach(a => { a.dans = neuf(a.dans); }); P.sec.forEach(x => { if (partout || !x.partout) change(x, "dans", neuf); });
  copies.forEach(f => { f.a.dans = neuf(f.a.dans); chaqueGeo(f.it, g => change(g, "ancre", neuf)); }); sites.forEach(f => change(f, "s", neuf));
  for (const s in P.ord) ord[neuf(s)] = P.ord[s];
  P.ord = ord; sels = sels.map(neuf); sel = sel ? neuf(sel) : null;
}
function reordonne(l, vers, avant) {  // place un élément (ou plusieurs, voisins eux aussi) juste avant ou après son voisin « vers » : ils changent vraiment de place dans la page
  const es = [].concat(l), e = es[0], p = e.parentElement, enf = mepEnfants(p);
  if (entreeMenuDe(e)) { rangeMenu(e, vers, avant); return; }      // un lien d'un menu du site : c'est le plan des pages qui change, donc tous les menus de toutes les pages
  if (aSaPlace(secDe(selecteur(e)))) { dit("Un en-tête ou un pied de page se place tout en haut ou tout en bas : réglage « Place », dans le volet de droite."); return; }
  if (sectionDe(e) === e) [e, voisine(e, 1), avant ? vers : voisine(vers, 1)].forEach(recolle);      // les sections qui changent de voisine se collent à la nouvelle
  mepOrigine(p);
  const suite = enf.filter(x => !es.includes(x)); suite.splice(suite.indexOf(vers) + (avant ? 0 : 1), 0, ...es);
  gardeReperes(() => mepPlace(p, suite));
  noteOrdre(p);
  rendu(); valide(); peint();
}
const rangVu = c => c.tagName === "MEP-S" ? "s:" + c.getAttribute("data-id") : estCopie(c) ? "c:" + c.getAttribute("data-mep-c") : c.__mepRang;      // comme P.ord le dit
function ordreNaturel(p, k) {         // l'ordre des enfants de p quand rien n'est noté, tel que mepOrdonne le ferait (applique.js)
  const l = mepOrigine(p).map(c => c.__mepRang);
  mepEnfants(p).filter(estCopie).forEach(c => { const i = c.__mepDe ? l.indexOf(rangVu(c.__mepDe)) : -1; l.splice(i < 0 ? l.length : c.__mepAv ? i : i + 1, 0, rangVu(c)); });
  return l.concat(P.sec.filter(x => !aSaPlace(x) && !x.fen && x.dans === k).map(x => "s:" + x.id));
}
function noteOrdre(p) {               // note l'ordre des enfants de p tel qu'il est dans la page (rien à noter s'il va de soi)
  mepOrigine(p); noteVoisins(p);
  const k = selecteur(p), tenues = new Set(P.sec.filter(aSaPlace).map(x => x.id));
  const liste = mepEnfants(p).filter(c => !(c.tagName === "MEP-S" && tenues.has(c.getAttribute("data-id"))) && !c.hasAttribute("data-mep-z")).map(rangVu);
  // va de soi : les éléments du gabarit dans leur ordre, chaque copie après son voisin, puis les sections ajoutées dans l'ordre où elles ont été créées
  if (JSON.stringify(liste) === JSON.stringify(ordreNaturel(p, k))) delete P.ord[k]; else P.ord[k] = liste;
}
function allegeOrdre() {              // un ordre noté qui va de nouveau de soi ne se garde pas
  for (const k in P.ord) { const p = trouve(k); if (P.ord[k].every((v, i) => v === i) || (p && JSON.stringify(P.ord[k]) === JSON.stringify(ordreNaturel(p, k)))) delete P.ord[k]; }
}
function ordre(sens) {                // monter ou descendre l'objet parmi ses voisins (les sections d'une page, par exemple)
  const e = sel && trouve(sel); if (!e || e === doc.body || e.tagName === "MEP-A") return;
  const fr = mepEnfants(e.parentElement).filter(x => x === e || (!bruit(x) && win.getComputedStyle(x).display !== "none")), v = fr[fr.indexOf(e) + sens];
  if (!v) { dit(sens < 0 ? "C'est déjà le premier" : "C'est déjà le dernier"); return; }
  reordonne(e, v, sens < 0);
  const n = trouve(sel); if (n) amene(n, "center");
}

/* ---------- menu du clic droit ---------- */
function ouvreMenu(x, y, lignes) {    // lignes : { l, k, f, off } · "-" (trait) · { t } (titre)
  lignes = lignes.filter((m, i, l) => m !== "-" || (i > 0 && i < l.length - 1 && l[i - 1] !== "-"));      // jamais deux traits de suite, ni un trait au bord
  menu.innerHTML = lignes.map((m, i) => m === "-" ? "<hr>" : m.t ? `<h4>${esc(m.t)}</h4>` : `<button data-i="${i}"${m.off ? " disabled" : ""}><span>${esc(m.l)}</span><kbd>${m.k || ""}</kbd></button>`).join("");
  menu.hidden = false;
  menu.style.left = Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 4)) + "px"; menu.style.top = Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 4)) + "px";
  menu.querySelectorAll("button").forEach(b => b.onclick = () => { fermeMenu(); lignes[+b.dataset.i].f(); });
}
function fermeMenu() { menu.hidden = true; }
window.addEventListener("mousedown", e => { if (!menu.hidden && !menu.contains(e.target)) fermeMenu(); }, true);
window.addEventListener("blur", fermeMenu);
function menuObjet(x, y, dessous) {
  const e = sel && trouve(sel), a = ajout(), n = sels.length, ou = NOMS_APPAREIL[appareil], groupe = Groupes.dansSels().length, L = [];
  if (e) {
    L.push({ l: "Copier", k: "⌘C", f: copier }, { l: "Couper", k: "⌘X", f: couper }, { l: "Coller", k: "⌘V", f: coller, off: !(presse && presse.fiches && presse.fiches.length) }, { l: "Dupliquer", k: "⌘D", f: dupliquer },
      { l: a || n > 1 ? "Supprimer" : fenDe(sel) ? "Supprimer la fenêtre" : secDe(sel) ? "Supprimer la section" : motRetrait(e) || "Masquer sur " + ou, k: "⌫", f: supprimer }, "-",
      { l: "Copier le style", k: "⌥⌘C", f: copierStyle }, { l: "Coller le style", k: "⌥⌘V", f: collerStyle, off: !(presse && presse.style) }, { l: "Coller une partie du style…", k: "⇧⌥⌘V", f: () => StylePart.ouvre(x, y), off: !(presse && presse.style) }, "-",
      { l: "Mettre au premier plan", k: "⇧⌘↑", f: () => plan("avant") }, { l: "Avancer d'un cran", k: "⌘↑", f: () => plan("devant") }, { l: "Reculer d'un cran", k: "⌘↓", f: () => plan("derriere") }, { l: "Mettre à l'arrière-plan", k: "⇧⌘↓", f: () => plan("arriere") }, "-");
    if (n > 1 && !Groupes.exact()) L.push({ l: "Grouper", k: "⌘G", f: grouper });
    if (groupe) L.push({ l: "Dégrouper", k: "⇧⌘G", f: degrouper });
    if (Groupes.dessus()) { L.push({ l: "Choisir son groupe", k: "Échap", f: Groupes.remonte }); if (!groupe) L.push({ l: "Sortir du groupe", k: "⇧⌘G", f: Groupes.sortDuGroupe }); }
    L.push(...menuBoites());            // boites.js
    L.push(...menuModeles());           // garder comme modèle (modeles.js)
    L.push({ l: sels.every(verrou) ? "Déverrouiller" : "Verrouiller", k: "⌘L", f: verrouille });
    if (n === 1 && e !== doc.body) {
      if (estTexte(e, a) || (a && a.type === "bouton")) L.push({ l: "Modifier le texte", k: "double-clic", f: () => texte(e) });
      if (recadrable(sel)) L.push({ l: "Recadrer", k: "double-clic", f: () => recadre(sel) });
      L.push(...Dessins.menu());        // un dessin du site (dessins.js)
      L.push(...Parties.menu());        // la partie du module sous la souris (mod-parties.js)
      L.push(...atelierOuvre.menu());
      if (fenDe(sel)) L.push({ l: "Voir son ouverture", f: voirFen }, { l: "Revenir à la page", k: "Échap", f: fermeFen });
      else if (secDe(sel)) L.push({ l: "Monter la section", f: () => ordre(-1) }, { l: "Descendre la section", f: () => ordre(1) }, { l: "Ajouter une section après", f: () => ajouteSection() });
      else if (!a) L.push({ l: "Choisir la zone qui le contient", k: Groupes.dessus() ? "" : "Échap", f: () => choisit(e.parentElement, false, true) }, { l: "Remettre d'origine", f: () => { porteeOublie(sel); rendu(); valide(); peint(); } });
    }
  } else L.push({ l: "Coller", k: "⌘V", f: coller, off: !(presse && presse.fiches && presse.fiches.length) });
  const fr = frame.getBoundingClientRect();
  if (!fenId && x >= fr.left && x <= fr.right && y >= fr.top && y <= fr.bottom) {      // le clic droit est sur la page : on peut y poser un repère
    const ici = { x: (x - fr.left) / zoom + win.scrollX, y: (y - fr.top) / zoom + win.scrollY };
    L.push("-", { l: "Poser un repère vertical ici", f: () => { poseJalon("v", ici.x); peint(); } }, { l: "Poser un repère horizontal ici", f: () => { poseJalon("h", ici.y); peint(); } });
  }
  const pile = (dessous || []).filter(x => x !== e);
  if (pile.length) { L.push("-", { t: "Sous le pointeur" }); pile.forEach(x => L.push({ l: (P.el[selecteur(x)] || {}).alias || etiquette(x), f: () => choisit(x, false, true) })); }
  ouvreMenu(x, y, L);
}

/* ---------- ajouts ---------- */
function sectionDe(e) {               // la grande zone (section, en-tête, pied…) qui contient un élément
  if (!e || e === doc.documentElement) return doc.body;
  while (e !== doc.body && e.tagName !== "MEP-S" && !SECTIONS.test(e.tagName) && e.parentElement && e.parentElement !== doc.body && e.parentElement.tagName !== "MAIN") e = e.parentElement;      // une section ajoutée en est une où qu'elle soit (la boîte d'une fenêtre surgissante aussi)
  return e;
}
function section(h) {                 // celle de la sélection si elle est à l'écran, sinon celle du milieu de l'écran : ce qu'on ajoute doit se voir. h : la hauteur de ce qui arrive
  const F = fenBoite(); if (F) return F;      // une fenêtre surgissante est ouverte : c'est elle qu'on compose
  let e = sel && trouve(sel);
  if (e && e.tagName === "MEP-A") e = hoteDe(sel);
  let z = e && e !== doc.body ? sectionDe(e) : null;
  if (z && z !== doc.body) { const r = z.getBoundingClientRect(); if (r.bottom < 60 || r.top > win.innerHeight - 60 || (h > r.height && communAuSite(z))) z = null; }      // une galerie ne va pas dans la barre du menu parce qu'un de ses liens était choisi
  return z && z !== doc.body ? z : sectionDe(dessousDe(win.innerWidth / 2, win.innerHeight / 2));
}
function tientEcran(e) { for (; e && e.nodeType === 1 && e !== doc.body; e = e.parentElement) if (win.getComputedStyle(e).position === "fixed") return true; return false; }
function dessousDe(x, y) {            // ce que la page montre à cet endroit de l'écran, sans les ajouts ni ce qui tient à l'écran (écran d'accueil, logo ou menu fixes) :
  return doc.elementsFromPoint(x, y).find(e => !e.closest("mep-a") && e.tagName !== "MEP-C" && e !== doc.documentElement && !tientEcran(e)) || doc.body;      // un objet accroché à cela ne suivrait pas la page
}
/* ---------- sections ajoutées ---------- */
/* Une section ajoutée est une balise <mep-s> posée dans le fil de la page : parmi les sections du gabarit, ou seule sur une page vierge.
   P.sec : [{ id, dans (le repère de son parent), partout, place (« haut », « bas » : un en-tête, un pied de page) }] ; ses réglages (hauteur, fond, bords…) sont dans P.el comme ceux de
   n'importe quelle zone ; sa place parmi ses voisines est dans P.ord ("s:<id>"). Les objets qu'on y pose sont ses enfants : leur place
   se dit en CSS (voir declAccroche), si bien qu'une page créée de zéro s'écrit toute faite dans son fichier. */
const secDe = s => estSection(s) ? P.sec.find(x => cleSection(x) === s) || null : null;
const aSaPlace = x => !!x && !x.fen && !!(x.partout || x.place);      // un en-tête, un pied de page (de toutes les pages, ou d'une seule : entetes.js) : tout en haut ou tout en bas, hors de l'ordre des autres sections
const enfantsSection = s => P.aj.filter(a => a.dans === s);
function creeSection(it, ref, plus) { // pose une section après la zone « ref » (celle qu'on a sous les yeux, par défaut) et rend son repère
  if (fenId) { fenId = null; fenAJour(); if (ref && ref.closest("mep-f")) ref = null; }      // une fenêtre surgissante était ouverte : on revient à la page
  ref = ref || section();
  const compose = doc.querySelector("#mep-page");      // une page composée ici : ses sections vont dans sa zone, pas à côté de l'en-tête ou du pied de page de la version
  let p, apres = null, debut = false;
  if (compose && (ref === compose || !compose.contains(ref))) { p = compose; debut = ref !== doc.body && !ref.contains(compose) && !!(ref.compareDocumentPosition(compose) & 4); }      // on regardait l'en-tête : la section arrive en haut de la page
  else if (ref !== doc.body && ref.tagName === "MAIN" && !ref.firstElementChild) p = ref;      // une page encore vide
  else if (ref !== doc.body && ref.parentElement) { p = ref.parentElement; apres = ref; }
  else { const m = doc.querySelector("main"); p = m && !texteDirect(m) ? m : doc.body; }
  for (let z = p; z && z !== doc.body; z = z.parentElement) { const k = selecteur(z), g = P.el[k] && geoVu(k); if (g && g.hide) { remontre(k); dit("La zone de la page était masquée : elle se montre de nouveau, avec ses sections."); } }      // sinon la section arriverait invisible
  const id = "s" + nouvelId(), s = cleSection({ id });
  P.sec.push(Object.assign({ id, dans: selecteur(p) }, plus || {}));
  P.el[s] = Object.assign({ d: { h: 520 }, m: { h: 460 }, c: {}, nom: "Section ajoutée" }, copie(it));
  rendu();
  const n = trouve(s);
  if (n && (apres || debut) && !aSaPlace(plus)) { const suite = mepEnfants(p).filter(x => x !== n); suite.splice(debut ? 0 : suite.indexOf(apres) + 1, 0, n); mepPlace(p, suite); }
  if (n) { noteOrdre(p); rendu(); }
  return s;
}
function ajouteSection(it) {
  const s = creeSection(it), n = trouve(s);
  if (!n) { dit("La section n'a pas pu être posée sur cette page"); return null; }
  sel = s; sels = [s]; valide(); peint(); montre(n);
  return s;
}
function retireSection(x) {           // la section part avec ce qu'elle contient ; rend le nombre d'objets partis avec elle
  const s = cleSection(x); let n = 0;
  P.aj.slice().forEach(a => {
    const k = cleAjout(a), it = P.el[k] || {};
    if (a.dans === s) { P.aj.splice(P.aj.indexOf(a), 1); delete P.el[k]; n++; return; }
    chaqueGeo(it, g => { if (g.ancre === s) g.ancre = a.dans; });      // un objet d'une autre section qui passait par ici y retourne
  });
  n += nettoieBoites();                // et ce que contenaient ses boîtes
  P.sec.splice(P.sec.indexOf(x), 1); delete P.el[s];
  for (const k in P.ord) P.ord[k] = P.ord[k].filter(v => v !== "s:" + x.id);
  allegeOrdre();
  return n;
}
function ficheSection(s) {            // une section et ce qu'elle contient, prêtes à être reposées
  return { sec: copie(secDe(s)), it: copie(P.el[s]), enfants: ficheContenu(s) };
}
function poseSection(f, ici) {        // dupliquée : juste après l'originale ; collée sur une autre page : après la section qu'on a sous les yeux
  const vieux = cleSection(f.sec), orig = ici ? null : trouve(vieux), it = copie(f.it);
  delete it.partout; delete it.grp; if (!f.sec.fen) chaqueGeo(it, g => { delete g.y; });      // la copie se pose sous l'originale, sans son décalage
  const s = f.sec.fen ? creeFen(it) : creeSection(it, orig || section());      // une fenêtre surgissante : une autre fenêtre
  if (!trouve(s)) return null;
  const noms = { [vieux]: s }; Groupes.ensemble(() => ancreNoms(poseContenu(f.enfants, noms), noms));      // ses objets, et ce que contiennent ses boîtes
  return s;
}
function suitPartage(s) {             // un objet posé dans une section commune à toutes les pages l'est aussi ; dans une section propre à la page, il l'est comme elle
  const a = ajoutDe(s), it = P.el[s], x = a ? secDe(a.dans) || ajoutDe(a.dans) : null;      // sa section, ou sa boîte
  if (epingleAuSite(s)) { enfantsBoite(s).forEach(y => suitPartage(cleAjout(y))); return; }      // épinglé à l'écran sur toutes les pages : il ne dépend d'aucune section (animations.js)
  if (x && it) { if (x.partout) { a.partout = true; it.partout = true; } else { delete a.partout; delete it.partout; } }
  if (a) enfantsBoite(s).forEach(y => suitPartage(cleAjout(y)));
}
function partageSection(s, oui) {     // une section commune à toutes les pages (en-tête, pied de page) : elle se range tout en haut ou tout en bas de chaque page
  const x = secDe(s), n = trouve(s); if (!x || !n) return;
  if (oui) { x.partout = true; P.el[s].partout = true; placeSection(x, x.place || bordDe(n)); }
  else { delete x.partout; delete P.el[s].partout; if (!x.place) noteOrdre(n.parentElement); }      // redevenue propre à la page, elle y reste où elle était
  enfantsSection(s).forEach(a => suitPartage(cleAjout(a)));
  rendu(); valide(); peint();
}
const bordDe = n => { const l = mepEnfants(n.parentElement); return l.indexOf(n) < l.length / 2 ? "haut" : "bas"; };      // est-elle plutôt en haut, ou plutôt en bas de la page ?
function placeSection(x, place) {     // « haut » : l'en-tête, « bas » : le pied de page, avant ou après tout le reste ; rien : parmi les autres sections, là où elle est
  const n = trouve(cleSection(x));
  if (place) { x.place = place; for (const k in P.ord) P.ord[k] = P.ord[k].filter(v => v !== "s:" + x.id); allegeOrdre(); }
  else { delete x.place; if (n) noteOrdre(n.parentElement); }
}
function versSection(s, zone) {       // l'ajout s passe dans une autre section : dans une section ajoutée, il y entre pour de bon ; ailleurs, il passe dans le calque de la page (rien ne le coupe)
  const a = ajoutDe(s), it = itemDe(s, true), g = geoDe(s, true), k = selecteur(zone);
  if (fenDe(k)) { entreFen(a, it, k); suitPartage(s); return; }      // dans une fenêtre surgissante : il y entre pour de bon, même s'il pouvait dépasser de sa section
  if (zone.tagName === "MEP-S" && !a.libre) {
    a.dans = k;
    chaqueGeo(it, (go, q) => { if (q === appareil) return; const hz = P.el[k] || {}, hs = (hz[q] || (q === "t" && hz.d) || {}).h; if (hs && !go.accy) { go.y = Math.max(0, Math.min(go.y || 0, hs - (go.h || 60))); if (!go.y) delete go.y; } });      // sur les autres appareils, il reste dans la hauteur de sa nouvelle section
  } else {
    if (fenDe(a.dans)) { a.dans = k; a.libre = true; chaqueGeo(it, x => { x.ancre = k; }); }      // il sort d'une fenêtre surgissante : sur tous les appareils (elle est cachée, rien ne peut s'y accrocher)
    if (!a.libre) { a.libre = true; chaqueGeo(it, x => { x.ancre = x.ancre || a.dans; }); }
    g.ancre = k;
  }
  suitPartage(s);
}
function boitesOrdi(S, liste, mesure) {       // la place de chaque objet dans sa section (mesure : dans une boîte) sur ordinateur : le cadre prend un instant la largeur d'un ordinateur, le temps de mesurer
  const w0 = cadre.style.width, sx = win.scrollX, sy = win.scrollY, calme = doc.createElement("style");
  calme.textContent = "*,*::before,*::after{transition:none!important}"; doc.head.appendChild(calme);
  const auJuge = x => { const g = P.el[x.k].d || {}; return { l: x.px, t: x.py, r: x.px + (g.w || 0), b: x.py + (g.h || 0), w: g.w }; }; let B = null;
  try {
    cadre.style.width = LARGE + "px"; previentPage();
    const R = S.getBoundingClientRect();
    B = liste.map(x => {
      const e = trouve(x.k), b = e.getBoundingClientRect();
      return b.width || b.height ? Object.assign(mesure ? mesure(e) : { l: b.left - R.left, t: b.top - R.top, r: b.right - R.left, b: b.bottom - R.top }, { w: e.offsetWidth }) : auJuge(x);      // masqué sur ordinateur : la place qu'il y aurait
    });
  } catch (err) { B = liste.map(auJuge); }
  cadre.style.width = w0; previentPage(); calme.remove();
  if (win.scrollX !== sx || win.scrollY !== sy) win.scrollTo({ left: sx, top: sy, behavior: "instant" });
  return B;
}
function ordreLecture(B) {            // l'ordre où se lisent des boîtes { l, t, r, b } : de haut en bas, et une colonne après l'autre quand elles sont côte à côte
  const coupe = (ids, a, z) => {      // les groupes que sépare un vide le long d'un axe, et le plus grand de ces vides
    const tri = ids.slice().sort((p, q) => B[p][a] - B[q][a] || B[p][z] - B[q][z]), groupes = [[tri[0]]];
    let fin = B[tri[0]][z], vide = 0;
    tri.slice(1).forEach(i => { const e = B[i][a] - fin; if (e > 2) { groupes.push([i]); vide = Math.max(vide, e); } else groupes[groupes.length - 1].push(i); fin = Math.max(fin, B[i][z]); });
    return { groupes, vide };
  };
  const range = ids => {
    if (ids.length < 2) return ids;
    const h = coupe(ids, "t", "b"), v = coupe(ids, "l", "r");
    if (h.groupes.length < 2 && v.groupes.length < 2) return ids.slice().sort((p, q) => B[p].t - B[q].t || B[p].l - B[q].l);      // elles se chevauchent toutes : de haut en bas
    const c = h.groupes.length > 1 && (v.groupes.length < 2 || h.vide >= v.vide) ? h : v;      // des rangées, ou des colonnes : le plus grand vide décide
    return [].concat(...c.groupes.map(range));
  };
  return range(B.map((x, i) => i));
}
function empileSection(s) {           // sur téléphone : range les objets d'une section les uns sous les autres, centrés, dans l'ordre où ils se lisent sur ordinateur ; un groupe reste d'un bloc (groupes.js)
  const S = trouve(s), it = P.el[s]; if (!S || !it) return;
  const hd = (it.d || {}).h || 520, large = S.clientWidth, vus = enfantsSection(s).filter(a => !a.libre).map(a => ({ a, k: cleAjout(a) })).filter(x => trouve(x.k) && P.el[x.k] && !(P.el[x.k].m || {}).hide && !FIXES[(P.el[x.k].m || {}).fixe] && x.a.type !== "separateur");
  vus.forEach(x => { const g = P.el[x.k].d || {}; x.px = ({ c: LARGE / 2, d: LARGE }[g.acc] || 0) + (g.x || 0); x.py = ({ m: hd / 2, b: hd }[g.accy] || 0) + (g.y || 0); });      // sa place sur ordinateur, depuis le coin de la section
  const B = boitesOrdi(S, vus), mesure = e => { const r = rectPage(e), o = rectPage(S), x = o.l + S.clientLeft, y = o.t + S.clientTop; return { l: r.l - x, r: r.r - x, t: r.t - y, b: r.b - y }; };
  const deborde = b => { const e = trouve(b); if (!estBoite(b)) return Zones.zonesDe(b).some(Z => Zones.enVue(Z, () => deborde(Z))); return enfantsBoite(b).some(y => { const n = trouve(cleAjout(y)), q = n && n.offsetWidth ? placeEnBoite(n) : null; return q && (q.l < -1 || q.r > e.clientWidth + 1 || q.b > e.clientHeight + 1); }); };
  const pile_ = Groupes.empile(vus.map((x, i) => ({ s: x.k, b: B[i] })), { W: large - 40, large, y: 28, trou: 18, mesure, boite: b => { if (deborde(b)) pileBoite(b); } });      // une boîte où tout ne tient plus : ses objets s'empilent aussi (boites.js)
  if (!pile_) { dit("Rien à empiler dans cette section (les bandes et les lignes restent où elles sont)"); return; }
  it.m = it.m || {}; it.m.h = pile_.bas + 28; delete it.m.hv;
  rendu(); accroches(pile_.ss); rendu(); valide(); peint();
  dit("Objets empilés pour le téléphone : ils se déplacent ensuite comme d'habitude");
}
function tireSection(ev, el) {        // la poignée du bas d'une section ajoutée règle sa hauteur
  const g = geo(true), h0 = el.offsetHeight, kz = zoom * zoomDe(el);
  geste(ev, (dx, dy, e) => {
    g.h = Math.max(40, Math.round(h0 + dy / kz)); delete g.hv;
    rendu(); champs();
    const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: g.h + " px de haut" };
  });
}
const nouvelId = () => "a" + Date.now().toString(36) + (compteur++).toString(36);
const largePage = () => doc.documentElement.getBoundingClientRect().width || doc.documentElement.clientWidth;      // la largeur où la page se met en page : sans la barre de défilement, ni la gouttière qu'un gabarit lui réserve (scrollbar-gutter)
function ajoute(type, data, w, h, plus) {
  plus = plus || {};
  const par = enSurvol ? (svPin || (estRevele(sel) ? P.el[sel].svpar : sel)) : null;      // en mode Survol, ce qu'on ajoute n'apparaîtra qu'au survol de l'objet épinglé (survol.js)
  const ici = plus.ici;                 // l'outil « Texte » : { t, x, y }, là où on a cliqué dans la page (son élément, sa place à l'écran)
  const nid = ici ? ici.t.closest && ici.t.closest('mep-a[data-type="boite"]') : null, B = ici ? Zones.pourClic(ici.t, type) || (nid && !nid.__mepZ && !/^(boite|separateur)$/.test(type) ? selecteur(nid) : null) : boitePour(type, plus.commun);      // dans la boîte choisie, ou celle où l'on a cliqué (boites.js)
  const seul = plus.commun && !B && !ici && !fenBoite();      // épinglé à l'écran sur toutes les pages : il ne vit dans aucune section
  let hote = B ? hoteDe(B) || doc.body : ici ? sectionDe(ici.t) : seul ? doc.body : section(h);
  if (!B && !seul && doc.querySelector("#mep-page") && (hote === doc.body || hote.id === "mep-page")) hote = trouve(creeSection()) || hote;      // page composée ici : un objet vit dans une section, le premier crée la sienne
  const r = hote.getBoundingClientRect(), id = nouvelId(), s = `mep-a[data-id="${id}"]`, petit = Math.min(w, 300), hp = Math.round(h * petit / w);
  const milieu = (l, moi) => Math.round((moi ? largePage() / 2 - r.left - r.width / 2 : 0) - l / 2);      // compté depuis le milieu de la section : au milieu de l'écran ici, centré sur l'autre appareil
  const vu = (Math.max(r.top, 0) + Math.min(r.bottom, win.innerHeight)) / 2;      // le milieu de ce qu'on voit de la section (le milieu de l'écran, si elle le couvre)
  let y = Math.round(Math.min(Math.max(vu - r.top - h / 2, 0), Math.max(0, r.height - h)));
  const a = { id, dans: selecteur(hote), type, data };
  const grand = Object.assign({ x: milieu(w, appareil !== "m"), y, w, h, acc: "c" }, copie(plus.g));
  const mobile = Object.assign({ x: milieu(petit, appareil === "m"), y, w: petit, h: hp, acc: "c" }, copie(plus.g));
  const moi = appareil === "m" ? mobile : grand, gauche = r.width / 2 + moi.x, decor = /^(forme|ligne|separateur)$/;
  const voisins = [...(fenBoite() || doc).querySelectorAll("mep-a")].filter(n => (decor.test(type) || !decor.test(n.getAttribute("data-type"))) && win.getComputedStyle(n).position !== "fixed")      // tous les objets ajoutés, ceux qui peuvent dépasser compris ;
    .map(n => n.getBoundingClientRect()).filter(b => b.width && b.height);      // une bande ou une ligne ne gêne que ses pareilles : un texte se pose volontiers dessus
  if (ici) { grand.y = mobile.y = y = Math.round(ici.y - r.top); moi.x = Math.round(ici.x - r.left - r.width / 2); }
  else for (let yy = y, tour = 0; tour < 20; tour++) {      // la place est prise par un autre objet ajouté : le nouveau arrive dessous, tant que la section a de la place
    const gene = voisins.find(b => b.top - r.top < yy + moi.h && b.bottom - r.top > yy && b.left - r.left < gauche + moi.w && b.right - r.left > gauche);
    if (!gene) { grand.y = mobile.y = y = yy; break; }
    yy = Math.round(gene.bottom - r.top + 14);
    if (yy + moi.h > r.height) break;
  }
  if (plus.g && plus.g.fs && petit < w) mobile.fs = Math.max(14, Math.round(plus.g.fs * Math.max(0.55, petit / w)));
  if (type === "texte" || hautAuto({ type, data })) { delete grand.h; delete mobile.h; }
  const aPart = (g, x) => { if (!x) return g; if (x.fixe) ["x", "y", "acc", "accy"].forEach(k => delete g[k]); return Object.assign(g, copie(x)); };      // une place à part sur chaque appareil (gd, gm, gt) : épinglé en bas du téléphone, caché sur ordinateur…
  aPart(grand, plus.gd); aPart(mobile, plus.gm); const tablette = plus.gt ? aPart(copie(plus.gt === "m" ? mobile : grand), plus.gt === "m" ? null : plus.gt) : null;      // gt : "m", la tablette comme le téléphone
  if ((plus.libre || h > r.height + 1) && hote.tagName !== "MEP-S") { a.libre = true; grand.ancre = mobile.ancre = a.dans; if (tablette) tablette.ancre = a.dans; }   // plus haut que sa section : il la dépasse, au lieu d'y être découpé (une section ajoutée ne coupe rien)
  if (B) { a.dans = B; delete a.libre; delete grand.ancre; delete mobile.ancre; if (tablette) delete tablette.ancre; }
  P.aj.push(a);
  P.el[s] = { d: grand, m: mobile, c: copie(plus.c), nom: plus.nom || TYPES[type] }; if (tablette) P.el[s].t = tablette;
  if (plus.nom) P.el[s].alias = plus.nom;
  if (doc.querySelector("#mep-page")) fixeTheme();      // une page composée ici : le site a son thème dès le premier objet
  accentsTheme(a.data); accentsTheme(P.el[s].c);        // avec un thème, ses couleurs d'accent suivent celles du thème (theme.js)
  suitPartage(s);
  if (type === "ligne") recadreLigne(s);
  if (plus.commun && !fenDe(a.dans)) epinglePartout(s, true);
  sel = s; sels = [s]; rendu();
  if (B) logeNeuf(s, ici);
  else if (appareil !== "d") { const z = zoomSel(s); if (z !== 1) { moi.y = Math.round(moi.y / z); if (ici) moi.x = Math.round(moi.x / z); rendu(); } }      // posé dans une section réduite, sur tablette ou téléphone : sa place se compte dans l'échelle de la section
  if (enSurvol) attacheNeuf(s, par);
  if (accroche(s)) rendu(); valide(); peint();      // plus large que sa section : il s'accroche à ses bords
}
const policeDe = q => {                // la police des titres ou des textes de la page ; sur une page vierge, les titres prennent la police de titre qu'elle charge
  const e = [].find.call(doc.querySelectorAll(q), x => !x.closest("mep-a"));
  return e ? win.getComputedStyle(e).fontFamily : /h1/.test(q) && doc.querySelector("#mep-page") && [...doc.fonts].some(f => /Bodoni Moda/.test(f.family)) ? '"Bodoni Moda"' : undefined;
};
const avecAlt = (o, m) => m && m.f.alt ? Object.assign(o, { alt: m.f.alt }) : o;      // la description donnée à une image dans l'explorateur la suit sur la page
const LIGNE = [[0, 55], [22, 20], [48, 78], [74, 30], [100, 60]];
const NOUVEAUX = {
  section: () => ajouteSection(),
  titre: () => ajoute("texte", { html: "Nouveau titre", niv: "2" }, 520, 80, { nom: "Titre ajouté", g: { fs: 56, lh: 1.1 }, c: { color: "#ffffff", font: policeDe("h1,h2"), gras: "700" } }),
  soustitre: () => ajoute("texte", { html: "Nouveau sous-titre", niv: "3" }, 420, 50, { nom: "Sous-titre ajouté", g: { fs: 30, lh: 1.2 }, c: { color: "#ffffff", font: policeDe("h2,h3,h1") } }),
  texte: () => ajoute("texte", { html: "Nouveau texte. Double-clic pour l'écrire." }, 360, 60, { g: { fs: 18, lh: 1.5 }, c: { color: "#ffffff", font: policeDe("main p,p") } }),
  bouton: () => ajoute("bouton", { html: "Nouveau bouton", href: "#" }, 220, 54, { g: { rot: -2 }, c: { bg: "#9781ff", color: "#0b0a10", gras: "600" } }),
  boutonContour: () => ajoute("bouton", { html: "Nouveau bouton", href: "#" }, 220, 54, { nom: "Bouton en contour", c: { color: "#ffffff", gras: "600", bd: { e: 2, c: "#ffffff" } } }),
  boutonRond: () => ajoute("bouton", { html: "Nouveau bouton", href: "#" }, 220, 54, { nom: "Bouton arrondi", c: { bg: "#ffffff", color: "#0b0a10", gras: "600", rayon: 40 } }),
  boutonTexte: () => ajoute("bouton", { html: "En savoir plus →", href: "#" }, 200, 40, { nom: "Lien ajouté", c: { color: "#9781ff", gras: "600", deco: "underline" } }),
  image: () => choisirPhoto((src, m) => ajoute("image", avecAlt({ src }, m), 380, 270, { g: { rot: 2, bords: { haut: { type: "penche", inc: 14 }, bas: { type: "penche", inc: -18 } } } })),
  imageDroite: () => choisirPhoto((src, m) => ajoute("image", avecAlt({ src }, m), 380, 270, { nom: "Image ajoutée" })),
  imageRonde: () => choisirPhoto((src, m) => ajoute("image", avecAlt({ src }, m), 280, 280, { nom: "Image ronde", c: { rond: true } })),
  forme: () => ajoute("forme", {}, 700, 110, { libre: true, nom: "Bande tordue", g: { rot: -3, bords: { haut: { type: "main", amp: 18, n: 7, graine: 11 }, bas: { type: "main", amp: 22, n: 6, graine: 4 } } }, c: { bg: "#9781ff" } }),
  rectangle: () => ajoute("forme", {}, 300, 200, { libre: true, nom: "Rectangle", c: { bg: "#9781ff" } }),
  cadre: () => ajoute("forme", {}, 300, 200, { libre: true, nom: "Cadre vide", c: { bd: { e: 3, c: "#9781ff" } } }),
  ligne: () => ajoute("ligne", { pts: copie({ p: LIGNE }).p, couleur: "#9781ff", ep: 4, tremble: 3, graine: 5 }, 640, 90, { libre: true, nom: "Ligne tordue" }),
  ligneDroite: () => ajoute("ligne", { pts: [[0, 50], [100, 50]], couleur: "#9781ff", ep: 3 }, 500, 20, { libre: true, nom: "Ligne droite" }),
  ligneCourbe: () => ajoute("ligne", { pts: copie({ p: LIGNE }).p, couleur: "#9781ff", ep: 4, courbe: true }, 640, 90, { libre: true, nom: "Ligne courbe" }),
  lignePoints: () => ajoute("ligne", { pts: [[0, 50], [100, 50]], couleur: "#ffffff", ep: 5, trait: "points", te: 7 }, 500, 20, { libre: true, nom: "Pointillés" }),
  ligneTirets: () => ajoute("ligne", { pts: [[0, 50], [100, 50]], couleur: "#ffffff", ep: 4, trait: "tirets" }, 500, 20, { libre: true, nom: "Tirets" }),
  ligneVerticale: () => ajoute("ligne", { pts: [[50, 0], [50, 100]], couleur: "#9781ff", ep: 3 }, 20, 300, { libre: true, nom: "Ligne verticale" }),
};
NOUVEAUX.formes = () => Formes.ouvre({ pour: "page" });      // la banque de formes (formes.js)
Object.keys(FORMES).forEach(k => { NOUVEAUX["forme:" + k] = () => ajoute("forme", {}, /fleche|chevron|parallelogramme|trapeze|bulle|dechire/.test(k) ? 320 : 220, 220, { libre: true, nom: FORMES[k][0], g: { forme: k }, c: { bg: "#9781ff" } }); });

/* ---------- enregistrer, publier ---------- */
const b64 = s => { const o = new TextEncoder().encode(s); let r = ""; for (let i = 0; i < o.length; i += 0x8000) r += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000)); return btoa(r); };
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), c => c.charCodeAt(0)));
async function gh(chemin, o) {
  const r = await fetch("https://api.github.com/repos/" + site.depot + chemin, Object.assign({}, o, { headers: { Authorization: "Bearer " + jeton, Accept: "application/vnd.github+json" }, cache: "no-store" }));
  if (!r.ok) throw new Error(r.status === 401 ? "la clé n'est plus valable" : r.status === 403 || r.status === 404 ? "la clé n'a pas le droit d'écrire dans le site" : r.status === 409 ? "le fichier vient de changer, réessayer" : "erreur " + r.status);
  return r.json();
}
async function distant() {
  let j = await gh("/contents/mise-en-page.json?ref=" + site.branche);
  const sha = j.sha;
  if (!j.content) j = await gh("/git/blobs/" + sha);   // au-delà d'1 Mo, GitHub donne le contenu à part
  const d = JSON.parse(deb64(j.content)); d.pages = d.pages || {};
  return { sha, d };
}
async function enregistre() {
  if (jadis) { dit("Vous regardez une version d'avant : « Revenir à maintenant » ou « Reprendre… » d'abord"); return false; }
  finTexte(); if (doc) range();
  if (!sales.size) { if (synchro) synchro.passe(); dit(synchro ? synchro.mot()[1] : "Tout est déjà enregistré"); return true; }
  if (synchro) return synchro.enregistre();      // dans l'appli Mac : d'abord dans l'ordinateur, puis en ligne quand il y a une connexion
  if (!jeton) { relier(true); return false; }
  try {
    etat("Enregistrement…"); await avantSortie();
    const r = await distant();
    sales.forEach(k => { if (store.pages[k]) r.d.pages[k] = store.pages[k]; else delete r.d.pages[k]; });
    await gh("/contents/mise-en-page.json", { method: "PUT", body: JSON.stringify({ message: "Mise en page : " + [...sales].join(", ") + noteReprise(), content: b64(JSON.stringify(r.d, null, 1) + "\n"), sha: r.sha, branch: site.branche }) });
    sales.forEach(k => { if (store.pages[k]) base[k] = JSON.stringify(store.pages[k]); else delete base[k]; });
    sales.clear(); localStorage.removeItem(BROUILLON); reprises = []; histoire = null;      // une reprise enregistrée ne s'annule plus : elle est dans l'historique, comme ce qu'il y avait avant elle
    etat("Enregistré. L'aperçu en ligne se met à jour d'ici deux minutes.");
    return true;
  } catch (e) { etat(); alert("Pas enregistré : " + e.message + ". Vos modifications restent gardées sur cet ordinateur."); return false; }
}
function relier(pourEnregistrer) {
  if (!site.depot) { dit("Ce site vit seulement sur cet ordinateur : il n'est relié à aucune adresse en ligne", 8000); return; }
  const [proprio, depot] = site.depot.split("/");   // la page de GitHub arrive préremplie : nom, compte, durée d'un an, permission d'écrire les fichiers
  const lien = "https://github.com/settings/personal-access-tokens/new?name=Origami+Atelier&description=" + encodeURIComponent("Enregistrer la mise en page du site depuis l'appli Origami Atelier")
    + "&target_name=" + encodeURIComponent(proprio) + "&expires_in=366&contents=write";
  dlg.innerHTML = `<h3>Relier l'appli au site</h3>
    <p>Pour ${synchro ? "envoyer en ligne ce qui est enregistré ici" : "enregistrer dans le site"}, l'appli a besoin d'une clé GitHub, à créer une fois par an. Elle reste sur cet ordinateur.</p>
    <ol><li>Ouvrir <a href="${esc(lien)}" target="_blank" rel="noopener">la page de création de clé</a>, connectée au compte GitHub du site (<b>${esc(proprio)}</b>). Le nom, la durée et la permission (« Contents » en écriture) y sont déjà remplis.</li>
    <li>Sous « Repository access », choisir <b>Only select repositories</b>, puis <b>${esc(depot)}</b>.</li>
    <li>Tout en bas, « Generate token », puis copier la clé (elle commence par github_pat_) et la coller ici.</li></ol>
    <input type="password" placeholder="github_pat_…" value="${esc(jeton)}" autocomplete="off">
    <div class="pied">${pourEnregistrer ? `<button data-f style="margin-right:auto">Plutôt télécharger le fichier</button>` : ""}${jeton ? `<button data-o>Oublier la clé</button>` : ""}<button data-x>Annuler</button><button class="fort" data-ok>Relier</button></div>`;
  $("[data-x]", dlg).onclick = fermeDlg;
  if ($("[data-o]", dlg)) $("[data-o]", dlg).onclick = () => { jeton = ""; localStorage.removeItem(JETON); fermeDlg(); };
  if ($("[data-f]", dlg)) $("[data-f]", dlg).onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 1)], { type: "application/json" })); a.download = "mise-en-page.json"; document.body.appendChild(a); a.click(); a.remove(); fermeDlg(); };
  $("[data-ok]", dlg).onclick = async () => {
    const v = $("input", dlg).value.trim(), ancien = jeton; jeton = v;
    try { await distant(); localStorage.setItem(JETON, v); fermeDlg(); if (synchro) synchro.passe({ insiste: true }); else if (pourEnregistrer) enregistre(); else etat("Appli reliée au site"); }
    catch (e) { jeton = ancien; alert("Cette clé ne marche pas : " + e.message + "."); }
  };
  ouvreDlg();
}
async function publie() {
  if (jadis) { dit("Vous regardez une version d'avant : « Revenir à maintenant » d'abord"); return; }
  if (!site.depot) { dit("Ce site vit seulement sur cet ordinateur : « Fichier, Exporter le site… » en fait un dossier à mettre en ligne", 9000); return; }
  if (!jeton) { relier(false); return; }
  if (sales.size && !confirm("Des modifications ne sont pas enregistrées. Les enregistrer puis publier ?")) return;
  if (sales.size && !(await enregistre())) return;
  if (synchro && !(await synchro.passe({ insiste: true }))) return;      // le vrai site prend ce qui est en ligne : tout doit y être
  if (!confirm("Publier ? Le vrai site prendra l'état actuel de l'aperçu, toutes pages confondues, y compris les travaux en cours qui s'y trouvent.")) return;
  try {
    etat("Publication…");
    const tete = (await gh("/git/ref/heads/" + site.branche)).object.sha, f = await gh("/contents/PUBLIE?ref=" + site.branche);
    await gh("/contents/PUBLIE", { method: "PUT", body: JSON.stringify({ message: "Publie le site", content: btoa(tete + "\n"), sha: f.sha, branch: site.branche }) });
    etat("Publié. Le vrai site se met à jour d'ici deux minutes.");
  } catch (e) { etat(); alert("Pas publié : " + e.message + "."); }
}

/* ---------- barre du haut et démarrage ---------- */
function listes() {
  $("#version").innerHTML = site.versions.map(v => `<option value="${v.nom}"${v.nom === version ? " selected" : ""}>${esc(v.titre)}${v.nom === site.public ? " (vrai site)" : ""}</option>`).join("");
  const sous = new Set(); planSite().forEach(x => { if (x.f) (x.sous || []).forEach(y => { if (y.f) sous.add(y.f); }); });      // les sous-pages, en retrait sous leur page
  $("#page").innerHTML = pagesVersion().map(p => `<option value="${esc(p)}"${p === page ? " selected" : ""}>${sous.has(p) ? "\u00a0\u00a0\u00a0" : ""}${esc(nomPage(p))}</option>`).join("");
  peintPages(); peintSite();            // les fenêtres « Pages » et « Réglages du site », si elles sont ouvertes, montrent la même chose
}
function boutons(id, fn) { $(id).querySelectorAll("button").forEach(b => b.onclick = () => { $(id).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); fn(b.dataset.v); }); }
function passeMode(v) {              // « edit » : on compose ; « nav » : on se promène dans le site comme un visiteur
  finTexte(); cacheSurvol(); mode = v; survol = null; futur = null;
  if (v === "edit" && win && win.mepResa) win.mepResa.sort();
  if (v !== "edit") fermeDevoiles();      // en « Naviguer », le site s'ouvre et se ferme comme chez le visiteur (etats.js)
  if (doc) { doc.documentElement.classList.toggle("mep-edit", v === "edit"); doc.querySelectorAll("mep-o").forEach(o => o.remove()); doc.querySelectorAll("mep-f").forEach(f => { f.removeAttribute("data-ouvert"); f.removeAttribute("data-ferme"); }); doc.documentElement.style.overflow = ""; doc.querySelectorAll(".mepw-fx").forEach(f => { if (f.__mxMode) f.__mxMode(); }); rendu(); doc.querySelectorAll("mep-a .mepw").forEach(r => { if (r.__mwMode) r.__mwMode(); }); }   // rien ne reste ouvert par-dessus la page ; les animations se mettent en route ou s'arrêtent
  peint();
  if (v === "edit") setTimeout(() => Fil.muet(accrocheAnciens), 300);
}
async function demarre() {
  try {
    site = await (await fetch("site.json", { cache: "no-store" })).json();
    store = synchro ? await synchro.prepare() : await (await fetch("mise-en-page.json", { cache: "no-store" })).json(); store.pages = store.pages || {};
  } catch (e) { $("#etat").textContent = "L'éditeur n'a pas pu se charger : " + (synchro ? e.message : "vérifier la connexion, puis recharger."); return; }
  if (jeton && !synchro) try { store = (await distant()).d; } catch (e) {}
  xpMedias.recents();
  for (const k in store.pages) base[k] = JSON.stringify(store.pages[k]);
  try { const b = JSON.parse(localStorage.getItem(BROUILLON) || "{}"); for (const k in b) { if (b[k]) store.pages[k] = b[k]; else delete store.pages[k]; sales.add(k); } } catch (e) {}
  Fil.depart();
  const q = new URLSearchParams(location.search);
  version = q.get("version") || localStorage.getItem("mep-version") || site.public; if (!site.versions.some(v => v.nom === version)) version = site.public;
  page = q.get("page") || "index.html";
  if (localStorage.getItem("mep-gauche") === "0") document.body.classList.add("sans-gauche");
  listes(); taille(); ouvre();
  $("#version").onchange = e => { finTexte(); if (doc) range(); version = e.target.value; page = "index.html"; localStorage.setItem("mep-version", version); listes(); ouvre(); };
  $("#page").onchange = e => { finTexte(); if (doc) range(); page = e.target.value; ouvre(); };
  boutons("#appareil", v => { finTexte(); jalonSel = null; appareil = v; taille(); setTimeout(() => { if (doc) rendu(); peint(); setTimeout(() => Fil.muet(accrocheAnciens), 300); }, 80); });
  monteOutils();
  boutons("#onglets", v => { $("#calques").hidden = v !== "calques"; $("#ajouter").hidden = v !== "ajouter"; });
  $("#zoom").onchange = e => { zoomVoulu = +e.target.value; taille(); signature = ""; };
  $("#replier").onclick = () => { const f = document.body.classList.toggle("sans-gauche"); localStorage.setItem("mep-gauche", f ? "0" : "1"); taille(); signature = ""; };
  $("#enregistrer").onclick = enregistre; $("#publier").onclick = publie; $("#reglages").onclick = () => fenetreSite(site.depot && !jeton && !synchro ? "connexion" : ""); $("#pages").onclick = fenetrePages; $("#theme").onclick = () => fenetreTheme(); $("#historique").onclick = () => fenetreHistoire(!!jadis);
  window.addEventListener("beforeunload", () => { finTexte(); if (doc) range(); });
  peintAjouter();
  document.body.classList.toggle("un-site", site.versions.length < 2);      // un site créé ici n'a qu'une version : pas de choix à montrer
  document.body.classList.toggle("sans-depot", !!synchro && !site.depot);   // et rien à relier ni à publier : il s'exporte (menu Fichier)
  if (synchro) ModelesSites.poseEnAttente().catch(e => console.warn(e));      // un site que vient de créer une appli Mac d'avant les modèles (modeles-sites.js)
  if (synchro) { setTimeout(() => synchro.passe(), 1500); setTimeout(() => Polices.partage().catch(e => console.warn(e)), 4000); }      // les polices ajoutées à ce site se proposent aussi dans les autres
}
