/* Origami Atelier : l'historique des enregistrements.
   Chaque « Enregistrer » écrit mise-en-page.json dans le dépôt du site, et GitHub garde toutes les versions de ce fichier. Ici : leur
   liste (fenetreHistoire), voir l'une d'elles dans l'appli sans rien modifier (voirJadis), et la reprendre : une page, ce qui est commun
   à toutes les pages, toute une version du site, ou tout (fenetreReprise).
   jadis : l'enregistrement qu'on regarde. Tant qu'il est là, store est le fichier d'alors et celui d'aujourd'hui attend dans jadis.store ;
   la page se parcourt comme en mode « Naviguer » et rien ne s'écrit : range(), marque() et noteBrouillon() ne font rien, enregistre() et
   publie() refusent, les volets et les boutons qui modifient sont éteints (habilleJadis).
   Reprendre remet les entrées choisies dans le store d'aujourd'hui, comme une modification pas encore enregistrée, que ⌘Z annule (fil.js) ;
   reprises garde l'état d'avant chaque reprise pour « Annuler la reprise », qui défait aussi ce qu'on a changé depuis, jusqu'au prochain
   enregistrement (ensuite, l'historique lui-même permet de revenir).
   Lire l'historique ne demande pas de clé : le dépôt du site est public (GitHub limite alors à 60 lectures par heure).
   Les noms donnés aux versions restent sur cet ordinateur (localStorage "mep-versions"). */
"use strict";
const NOMS_JADIS = "mep-versions", PAR_PAGE_JADIS = 30;
// jadis (déclaré dans editeur.js) : { v, d, store, mode, page, version, occupe }
let reprises = [];                    // l'état d'avant chaque reprise pas encore enregistrée : { pages, sales, de }
let histoire = null;                  // ce qu'on a lu chez GitHub : { liste: [{ sha, quand, msg, qui }], page, fini, enLigne, publies }
let filtreJadis = "", tourJadis = 0, tourVoir = 0;

/* ---------- lire chez GitHub ---------- */
async function ghLit(chemin) {        // avec la clé s'il y en a une ; sans elle, ou si elle ne passe pas, comme n'importe quel visiteur du dépôt
  const va = cle => fetch("https://api.github.com/repos/" + site.depot + chemin, { headers: Object.assign({ Accept: "application/vnd.github+json" }, cle ? { Authorization: "Bearer " + cle } : {}), cache: "no-store" });
  let r;
  try { r = await va(jeton); if (jeton && [401, 403, 404].includes(r.status)) r = await va(""); }
  catch (e) { throw new Error("GitHub ne répond pas (vérifier la connexion)"); }
  if (!r.ok) throw new Error(r.status === 403 || r.status === 429 ? "GitHub demande de patienter un moment" + (jeton ? "" : " ; relier l'appli au site (bouton ⚙) lève cette limite") : r.status === 404 ? "introuvable chez GitHub" : "erreur " + r.status);
  return r.json();
}
async function fichierDu(ref) {       // mise-en-page.json tel qu'il était à un enregistrement
  if (/^local:/.test(ref)) return synchro.version(ref);      // un enregistrement gardé dans l'ordinateur (appli Mac)
  let j = await ghLit("/contents/mise-en-page.json?ref=" + encodeURIComponent(ref));
  if (!j.content) j = await ghLit("/git/blobs/" + j.sha);      // au-delà d'1 Mo, GitHub donne le contenu à part
  let d;
  try { d = JSON.parse(deb64(j.content)); } catch (e) { throw new Error("le fichier de cette version ne se lit pas"); }
  if (!d || typeof d !== "object" || Array.isArray(d)) throw new Error("le fichier de cette version ne se lit pas");
  if (!d.pages || typeof d.pages !== "object" || Array.isArray(d.pages)) d.pages = {};
  for (const k in d.pages) if (!d.pages[k] || typeof d.pages[k] !== "object") delete d.pages[k];
  return d;
}
const dateCommit = c => new Date((((c || {}).commit || {}).committer || ((c || {}).commit || {}).author || {}).date || 0);
async function publications() {       // l'enregistrement que montre le vrai site, et les dates des publications ; si cette lecture échoue, la liste reste juste, sans ses pastilles
  const r = { enLigne: "", publies: [] }, b = encodeURIComponent(site.branche);
  try {
    const [f, l] = await Promise.all([ghLit("/contents/PUBLIE?ref=" + b), ghLit(`/commits?path=PUBLIE&sha=${b}&per_page=30`)]);
    r.publies = (Array.isArray(l) ? l : []).map(dateCommit);
    const tete = deb64(f.content || "").trim();      // le fichier PUBLIE note le commit que montre le vrai site
    if (/^[0-9a-f]{40}$/.test(tete)) { const c = await ghLit(`/commits?path=mise-en-page.json&sha=${tete}&per_page=1`); if (c[0]) r.enLigne = c[0].sha; }
  } catch (e) {}
  return r;
}
async function litHistoire(suite) {   // les enregistrements, du plus récent au plus ancien, 30 à la fois
  const b = encodeURIComponent(site.branche), p = suite && histoire ? histoire.page + 1 : 1;
  let l = [], pub = null, sans = "";
  if (site.depot) try { [l, pub] = await Promise.all([ghLit(`/commits?path=mise-en-page.json&sha=${b}&per_page=${PAR_PAGE_JADIS}&page=${p}`), p === 1 ? publications() : null]); }
  catch (e) { if (!synchro || p > 1) throw e; sans = e.message; }      // dans l'appli Mac, sans connexion : il reste ceux de l'ordinateur
  if (!Array.isArray(l)) throw new Error("réponse inattendue de GitHub");
  if (p === 1 || !histoire) histoire = Object.assign({ liste: [], page: 0, fini: false, enLigne: "", publies: [] }, pub);
  l.forEach(c => { if (c && c.sha && !histoire.liste.some(x => x.sha === c.sha)) histoire.liste.push({ sha: c.sha, quand: dateCommit(c), msg: (c.commit || {}).message || "", qui: ((c.commit || {}).author || {}).name || "" }); });
  if (synchro && p === 1) (await synchro.histoire()).forEach(x => { if (!histoire.liste.some(y => y.sha === x.sha)) histoire.liste.push(x); });
  if (synchro) {                      // l'envoi en ligne d'un ou plusieurs enregistrements d'ici ne se montre pas en double
    const partis = new Set(histoire.liste.map(x => x.commit).filter(Boolean)), venu = x => site.depot && !sans && /^local:/.test(x.sha) && /^Reçu d'en ligne/.test(x.msg);      // ni ce qui est arrivé d'en ligne, qui y est déjà
    histoire.liste = histoire.liste.filter(x => !partis.has(x.sha) && !venu(x)).sort((x, y) => y.quand - x.quand);
  }
  histoire.sans = sans; histoire.page = p; histoire.fini = l.length < PAR_PAGE_JADIS;
}

/* ---------- dire une date, un enregistrement ---------- */
function jourJadis(q) {               // « aujourd'hui », « hier », sinon « jeu. 24 déc. » (avec l'année si ce n'est pas celle-ci)
  const n = new Date(), j = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), e = Math.round((j(n) - j(q)) / 864e5);
  return e === 0 ? "aujourd'hui" : e === 1 ? "hier" : q.toLocaleDateString("fr-FR", Object.assign({ weekday: "short", day: "numeric", month: "short" }, q.getFullYear() === n.getFullYear() ? {} : { year: "numeric" }));
}
const heureJadis = q => q.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
const quandJadis = q => jourJadis(q) + " à " + heureJadis(q);
const duJadis = q => (/^(aujourd|hier)/.test(jourJadis(q)) ? "d'" : "du ") + quandJadis(q);      // « d'hier à 14:02 », « du jeu. 24 déc. à 14:02 »
const dateJadis = q => "du " + q.toLocaleDateString("fr-FR") + " à " + heureJadis(q);      // pour ce qui reste écrit : « du 24/12/2026 à 14:02 »
function nomsJadis() { try { const n = JSON.parse(localStorage.getItem(NOMS_JADIS) || "{}"); return n && typeof n === "object" ? n : {}; } catch (e) { return {}; } }
const titreVersion = v => v === "*" ? "tout le site" : (site.versions.find(x => x.nom === v) || {}).titre || v;
function nomCle(k) {                  // « Accueil », « toutes les pages »… pour une entrée "<version>/<page>" du fichier
  if (k === CLE_SITE) return "les réglages du site"; if (k === CLE_AGD) return "l'agenda du site";
  const f = k.slice(k.indexOf("/") + 1), p = (store.pages[k] || {}).page || (((jadis || {}).store || { pages: {} }).pages[k] || {}).page || {};
  return f === "*" ? "le commun à toutes les pages" : p.nom || (f === "index.html" ? "Accueil" : f.replace(/\.html$/, "").replace(/[-_]+/g, " ").replace(/^./, c => c.toUpperCase()));
}
function quoiJadis(v) {               // ce qu'un enregistrement a touché, d'après son message (« Mise en page : wix/index.html, wix/* ») ; sinon son message, tel quel
  const l1 = v.msg.split("\n")[0], m = /^(?:Mise en page|(Reçu d'en ligne|Changé hors de l'appli)) : (.*?)(?: \((reprise [^)]*)\))?$/.exec(l1);
  if (!m && /^local:/.test(v.sha)) return l1.replace(/^./, c => c.toLowerCase());      // noté par l'appli Mac : « point de départ »…
  if (!m) return "hors de l'appli" + (v.qui ? ", par " + v.qui : "") + " : " + (l1.length > 110 ? l1.slice(0, 110) + "…" : l1 || "sans message");
  const parV = {}, commun = {}, tout = [CLE_SITE, CLE_AGD].filter(k => m[2].split(", ").includes(k));
  m[2].split(", ").forEach(k => { if (tout.includes(k)) return; const i = k.indexOf("/"), x = k.slice(0, i); if (i < 1) return; parV[x] = parV[x] || []; if (k.slice(i + 1) === "*") commun[x] = true; else parV[x].push(nomCle(k)); });
  const seule = Object.keys(parV).length === 1 && parV[version];
  const t = Object.keys(parV).map(x => { const n = parV[x], l = n.length > 4 ? n.slice(0, 3).join(", ") + " et " + (n.length - 3) + " autres" : n.join(", "); return l + (commun[x] ? (l ? " + " : "") + "le commun à toutes les pages" : "") + (seule ? "" : " (" + titreVersion(x) + ")"); }).concat(tout.map(nomCle)).join(" · ");
  return (m[1] ? m[1].replace(/^./, c => c.toLowerCase()) + " : " : "") + (t || "mise en page") + (m[3] ? " · " + m[3] : "");
}
function pastilleJadis(v, i) {        // « en ligne sur le vrai site » pour l'enregistrement que le vrai site montre ; « publiée le … » pour ceux qu'il a montrés avant
  if ((v.commit || v.sha) === histoire.enLigne && !(i && v.commit && histoire.liste[i - 1].commit === v.commit)) return { en: true, t: "en ligne sur le vrai site" };
  const suivant = i ? histoire.liste[i - 1].quand : null;      // jusqu'à l'enregistrement suivant, celui-ci était le dernier en date : une publication faite entre les deux l'a mis en ligne
  const p = histoire.publies.slice(histoire.enLigne ? 1 : 0).find(q => q >= v.quand && (!suivant || q < suivant));
  return p ? { t: "publiée " + (/^(aujourd|hier)/.test(jourJadis(p)) ? "" : "le ") + jourJadis(p) } : null;
}
function compteJadis(cles) {          // « 2 pages et le commun à toutes les pages », pour une liste d'entrées du fichier
  const np = cles.filter(k => !k.endsWith("/*") && k !== CLE_AGD).length, l = [];
  if (np) l.push(np + " page" + (np > 1 ? "s" : ""));
  if (cles.some(k => k !== CLE_SITE && k.endsWith("/*"))) l.push("le commun à toutes les pages");
  [CLE_AGD, CLE_SITE].forEach(k => { if (cles.includes(k)) l.push(nomCle(k)); });
  return l.length > 2 ? l.slice(0, -1).join(", ") + " et " + l[l.length - 1] : l.join(" et ");
}
const noteReprise = () => reprises.length ? " (reprise de la version " + reprises[reprises.length - 1].de.replace(/[()]/g, " ").replace(/\s+/g, " ").trim() + ")" : "";      // dans le message de l'enregistrement : l'historique dira d'où il vient

/* ---------- la fenêtre « Historique » ---------- */
async function fenetreHistoire(garde) {      // garde : la liste déjà lue suffit (on revient d'un réglage de la fenêtre, ou on regarde déjà une version)
  finTexte(); if (doc) range();
  const tour = ++tourJadis;
  if (!garde || !histoire) {
    dlg.innerHTML = `<h3 data-histoire>Historique des enregistrements</h3><p class="petit" data-attente>Lecture de l'historique…</p><div class="pied"><button data-x>Fermer</button></div>`;
    $("[data-x]", dlg).onclick = fermeDlg;
    if (!dlg.hasAttribute("open")) ouvreDlg();
    try { await litHistoire(); }
    catch (e) { if (tour === tourJadis && $("[data-attente]", dlg)) $("[data-attente]", dlg).textContent = "L'historique n'a pas pu être lu : " + e.message + "."; return; }
    if (tour !== tourJadis || !$("[data-attente]", dlg) || !dlg.hasAttribute("open")) return;      // la fenêtre a été refermée, ou une autre a pris sa place
  }
  peintHistoire();
  if (!dlg.hasAttribute("open")) ouvreDlg();
}
function peintHistoire(haut) {        // haut : où en était la liste (elle ne remonte pas quand on la complète)
  const noms = nomsJadis(), H = histoire, R = reprises[reprises.length - 1];
  const vus = H.liste.map((v, i) => ({ v, i, p: pastilleJadis(v, i), nom: noms[v.sha] || "" })).filter(x => filtreJadis === "nom" ? x.nom : filtreJadis === "pub" ? x.p : true);
  const ligne = x => `<div class="pg hv${jadis && jadis.v.sha === x.v.sha ? " on" : ""}" data-sha="${esc(x.v.sha)}"><div><b>${esc(x.nom || quandJadis(x.v.quand))}</b><small>${x.nom ? esc(quandJadis(x.v.quand)) + " · " : ""}${esc(quoiJadis(x.v))}</small>
    ${x.i === 0 || x.p ? `<span class="psts">${x.i === 0 ? `<i class="pst">dernier enregistrement</i>` : ""}${x.p ? `<i class="pst${x.p.en ? " en" : ""}">${esc(x.p.t)}</i>` : ""}</span>` : ""}</div>
    <button data-a="nommer" title="Donner un nom à cette version, pour la retrouver (il reste sur cet ordinateur)">✎</button><button data-a="voir" title="Montrer cette version dans l'appli, sans rien modifier">Voir</button></div>`;
  dlg.innerHTML = `<h3 data-histoire>Historique des enregistrements</h3>
    ${R && !jadis ? `<div class="avis"><span>La version ${esc(R.de)} est reprise, et pas encore enregistrée.</span><button data-sans-reprise>Annuler la reprise</button></div>` : !jadis && sales.size ? `<p class="petit">En ce moment, des modifications ne sont pas encore enregistrées : elles entreront dans l'historique au prochain « Enregistrer ». Pour les abandonner : « Voir » le dernier enregistrement, puis « Reprendre… ».</p>` : ""}
    <div class="groupe filtre">${[["", "Tous"], ["nom", "Nommés"], ["pub", "Publiés"]].map(f => `<button data-f="${f[0]}" class="${filtreJadis === f[0] ? "on" : ""}">${f[1]}</button>`).join("")}</div>
    <div class="pages hist">${vus.map(ligne).join("") || `<p class="petit">${!H.liste.length ? "Aucun enregistrement pour l'instant." : filtreJadis === "nom" ? "Aucune version nommée parmi celles-ci. Le crayon ✎ d'une version lui donne un nom." : "Aucune version publiée parmi celles-ci."}</p>`}</div>
    ${H.sans ? `<p class="petit">Sans connexion : voici les enregistrements gardés dans cet ordinateur.</p>` : ""}
    ${H.fini ? "" : `<div class="suite"><button data-plus>Plus anciens…</button></div>`}
    <p class="petit">« Voir » montre une version dans l'appli sans rien modifier ; de là, on peut la reprendre, en entier ou page par page. L'historique garde ce que vous enregistrez ici ; les gabarits du site, que fabrique Claude, restent ceux d'aujourd'hui.</p>
    <div class="pied">${jadis ? `<button data-retour>Revenir à maintenant</button>` : ""}<button data-x>Fermer</button></div>`;
  if (haut) $(".hist", dlg).scrollTop = haut;
  $("[data-x]", dlg).onclick = fermeDlg;
  dlg.querySelectorAll("[data-f]").forEach(b => b.onclick = () => { filtreJadis = b.dataset.f; peintHistoire(); });
  if ($("[data-sans-reprise]", dlg)) $("[data-sans-reprise]", dlg).onclick = annuleReprise;
  if ($("[data-retour]", dlg)) $("[data-retour]", dlg).onclick = () => { fermeDlg(); quitteJadis(); };
  if ($("[data-plus]", dlg)) $("[data-plus]", dlg).onclick = async ev => {
    const b = ev.currentTarget, tour = ++tourJadis, y = $(".hist", dlg).scrollTop; b.disabled = true; b.textContent = "Lecture…";
    try { await litHistoire(true); } catch (e) { if (tour === tourJadis && b.isConnected) { b.disabled = false; b.textContent = "Plus anciens…"; alert("La suite n'a pas pu être lue : " + e.message + "."); } return; }
    if (tour === tourJadis && b.isConnected) peintHistoire(y);
  };
  dlg.querySelectorAll(".hv button").forEach(b => b.onclick = () => {
    const l = b.closest(".hv"), v = H.liste.find(x => x.sha === l.dataset.sha); if (!v) return;
    if (b.dataset.a === "voir") voirJadis(v, b); else nommeJadis(l, v);
  });
}
function nommeJadis(l, v) {           // le nom d'une version s'écrit dans sa ligne ; vide, elle redevient sa date
  const noms = nomsJadis(), b = l.querySelector("b");
  b.innerHTML = `<input type="text" maxlength="60" placeholder="Nom de cette version (vide : sans nom)" value="${esc(noms[v.sha] || "")}">`;
  const c = b.firstChild; let fini = false;
  const garde = oui => {
    if (fini) return; fini = true;
    if (oui) { const n = c.value.trim(); if (n) noms[v.sha] = n; else delete noms[v.sha]; try { localStorage.setItem(NOMS_JADIS, JSON.stringify(noms)); } catch (e) {} }
    const nom = nomsJadis()[v.sha] || "";
    if (l.isConnected) {      // la ligne se remet en place sans repeindre la fenêtre : un clic en cours sur un autre bouton (« Voir », « Fermer ») n'est pas perdu
      b.textContent = nom || quandJadis(v.quand); l.querySelector("small").textContent = (nom ? quandJadis(v.quand) + " · " : "") + quoiJadis(v);
      if (filtreJadis === "nom" && !nom) { l.remove(); if (!$(".hv", dlg)) peintHistoire(); }
    }
    if (jadis && jadis.v.sha === v.sha) { habilleJadis(); peint(); }
  };
  c.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); garde(true); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); garde(false); } };
  c.onblur = () => garde(true);
  c.focus(); c.select();
}

/* ---------- regarder un enregistrement d'avant ---------- */
function habilleJadis() {             // l'appli montre qu'on regarde le passé (ou qu'on en revient) : une pastille sur la page, et ce qui modifie est éteint
  const j = !!jadis, b = $("#hist-barre");
  document.body.classList.toggle("jadis", j);
  ["#pages", "#theme", "#voir", "#reglages", "#enregistrer", "#publier"].forEach(s => { $(s).disabled = j; });
  peintOutils();
  $("#gauche").inert = j;
  b.hidden = !j;
  if (j) { const n = nomsJadis()[jadis.v.sha]; b.firstElementChild.textContent = "🕘 " + (n ? "« " + n + " », " + quandJadis(jadis.v.quand) : "Enregistrement " + duJadis(jadis.v.quand)); }
}
async function voirJadis(v, bouton) { // montre un enregistrement dans l'appli ; bouton : celui de la liste, qui patiente pendant la lecture
  if (jadis && jadis.occupe) return;
  const tour = ++tourVoir;
  if (bouton) { bouton.disabled = true; bouton.textContent = "Lecture…"; }
  if (jadis) jadis.occupe = true;
  etat("Lecture de la version…");
  let d;
  try { d = await fichierDu(v.sha); }
  catch (e) { if (tour !== tourVoir) return; if (jadis) jadis.occupe = false; etat(); if (bouton && bouton.isConnected) { bouton.disabled = false; bouton.textContent = "Voir"; } alert("Cette version n'a pas pu être lue : " + e.message + "."); return; }
  if (tour !== tourVoir) return;      // entre-temps, on est revenu à maintenant ou on a demandé une autre version : cette lecture ne compte plus
  if (jadis) jadis.occupe = false;
  if (bouton && (!bouton.isConnected || !dlg.hasAttribute("open"))) { etat(); return; }      // la fenêtre a été refermée ou a changé pendant la lecture
  if (dlg.hasAttribute("open")) fermeDlg();
  finTexte();
  if (!jadis) { if (doc) range(); jadis = { store, mode, page, version }; }      // l'état d'aujourd'hui est rangé, puis mis de côté
  jadis.v = v; jadis.d = d;
  store = d; mode = "nav"; survol = null;
  habilleJadis();
  if (!pagesVersion().includes(page)) page = "index.html";      // une page créée depuis n'existait pas encore
  listes(); ouvre();
}
function quitteJadis() {              // retour à aujourd'hui, sur la page qu'on regardait : passer de l'une à l'autre compare les deux
  if (!jadis) return;
  const j = jadis; jadis = null; tourVoir++;
  store = j.store; mode = j.mode; habilleJadis();
  if (!pagesVersion().includes(page)) page = "index.html";
  listes(); ouvre(); etat();          // « Annuler » a gardé sa mémoire
}
const triJadis = o => JSON.stringify(o, (k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v).sort().reduce((r, x) => { r[x] = v[x]; return r; }, {}) : v);
function nuJadis(e) {                 // une entrée sans ce qui s'en déduit (la traduction « out », la feuille du thème), les clés dans l'ordre : deux entrées égales se disent pareil
  if (!e) return "null";
  const c = copie(e); delete c.out;
  if (c.el && !Object.keys(c.el).length) delete c.el; if (c.aj && !c.aj.length) delete c.aj;      // rien, ou une liste vide : pareil
  if (c.page && c.page.theme) delete c.page.theme.css;
  return triJadis(c);
}
function ecartsJadis() {              // les entrées qui diffèrent entre l'enregistrement qu'on regarde et maintenant (modifications en cours comprises)
  const a = store.pages, b = jadis.store.pages;
  return [...new Set(Object.keys(a).concat(Object.keys(b)))].filter(k => nuJadis(a[k]) !== nuJadis(b[k]));
}
function peintJadis() {               // le volet de droite, pendant qu'on regarde un enregistrement
  const E = ecartsJadis(), v = version + "/", ici = E.filter(k => k.startsWith(v)), ailleurs = E.filter(k => !k.startsWith(v) && k !== CLE_SITE && k !== CLE_AGD), liste = pagesVersion();
  const i = histoire ? histoire.liste.findIndex(x => x.sha === jadis.v.sha) : -1, n = nomsJadis()[jadis.v.sha];
  const lien = k => { const f = k.slice(v.length); return f === "*" ? `<span>ce qui est commun à toutes les pages</span>` : liste.includes(f) ? `<button data-page="${esc(f)}" class="${f === page ? "on" : ""}">${esc(nomCle(k))}</button>` : `<span>${esc(nomCle(k))} (créée depuis)</span>`; };
  panneau.innerHTML = `<div class="entete"><span class="ic">🕘</span><div><b>${esc(n || "Version " + duJadis(jadis.v.quand))}</b><small>${n ? esc("Version " + duJadis(jadis.v.quand)) + " · " : ""}rien n'est modifié</small></div></div>
    <div class="bloc"><p>Vous regardez un enregistrement d'avant. La page se parcourt comme en mode « Naviguer » ; les listes « Version » et « Page », en haut, montrent le reste.</p>
    <p class="petit">Cet enregistrement a touché : ${esc(quoiJadis(jadis.v))}.</p>
    <div class="outils"><button data-h="avant"${i >= 0 && !(i === histoire.liste.length - 1 && histoire.fini) ? "" : " disabled"} title="L'enregistrement d'avant celui-ci">◀ Plus ancienne</button><button data-h="apres"${i > 0 ? "" : " disabled"} title="L'enregistrement d'après celui-ci">Plus récente ▶</button></div>
    <h3>Par rapport à maintenant</h3>
    ${E.length ? `<p>${ici.length ? "Ce qui diffère dans cette version du site :" : "Rien ne diffère dans cette version du site."}</p>${ici.length ? `<div class="fil">${ici.map(lien).join("")}</div>` : ""}${ailleurs.length ? `<p>Dans d'autres versions du site : ${esc(compteJadis(ailleurs))}.</p>` : ""}${E.includes(CLE_AGD) ? `<p>L'agenda du site diffère aussi.</p>` : ""}${E.includes(CLE_SITE) ? `<p>Les réglages du site diffèrent aussi (nom, icône, Google, contact, anciennes adresses).</p>` : ""}` : `<p>Cet enregistrement est identique à ce que vous avez maintenant.</p>`}
    <div class="outils"><button data-h="reprendre" class="fort"${E.length ? "" : " disabled"}>Reprendre…</button><button data-h="retour">Revenir à maintenant</button></div>
    <p class="petit">« Reprendre… » demande quoi reprendre : cette page, toute la version, ou tout. « Maintenant » compte vos modifications en cours. Les gabarits du site, que fabrique Claude, restent ceux d'aujourd'hui : c'est votre mise en page qui remonte dans le temps.</p></div>`;
  panneau.querySelectorAll("[data-h]").forEach(b => b.onclick = () => acteJadis(b.dataset.h));
  panneau.querySelectorAll("[data-page]").forEach(b => b.onclick = () => ouvrePage(b.dataset.page));
}
async function acteJadis(a) {         // les boutons du volet et de la pastille
  if (!jadis || jadis.occupe) return;
  if (a === "retour") return quitteJadis();
  if (a === "reprendre") return fenetreReprise();
  const sha = jadis.v.sha, i = histoire ? histoire.liste.findIndex(x => x.sha === sha) : -1;
  if (i < 0) return;
  if (a === "avant" && i === histoire.liste.length - 1 && !histoire.fini) {      // le plus ancien de ceux déjà lus : on va chercher la suite
    jadis.occupe = true; etat("Lecture de l'historique…");
    try { await litHistoire(true); } catch (e) { if (jadis) jadis.occupe = false; dit("La suite de l'historique n'a pas pu être lue : " + e.message); return; }
    if (!jadis) return;
    jadis.occupe = false; etat();
  }
  const v = histoire.liste[i + (a === "avant" ? 1 : -1)];
  if (v) voirJadis(v); else { dit(a === "avant" ? "C'est le plus ancien enregistrement" : "C'est le dernier enregistrement"); peint(); }
}

/* ---------- reprendre ---------- */
function fenetreReprise() {           // quoi reprendre : seules les parts qui diffèrent d'aujourd'hui sont proposées
  if (!jadis) return;
  const E = ecartsJadis(), v = version + "/", ici = cle(), commun = clePartout(), t = titreVersion(version), A = jadis.store.pages, V = store.pages;
  const cree = e => !!((e || {}).page || {}).cree;
  const precise = k => !V[k] ? (cree(A[k]) ? " (créée depuis : elle sera supprimée)" : " (pas encore de mise en page à cette date : elle perd la sienne)") : !A[k] && cree(V[k]) ? " (supprimée depuis : elle revient)" : "";
  const autres = E.filter(k => k.startsWith(v) && k !== ici && k !== commun), ailleurs = E.filter(k => !k.startsWith(v) && k !== CLE_SITE && k !== CLE_AGD), vs = [...new Set(ailleurs.map(k => titreVersion(k.slice(0, k.indexOf("/")))))];
  const G = [["ici", E.filter(k => k === ici), `La page « ${esc(nomPage(page))} »${esc(precise(ici))}`],
    ["commun", E.filter(k => k === commun), `Ce qui est commun à toutes les pages de « ${esc(t)} » : fond, objets et sections mis partout, polices ajoutées, thème`],
    ["autres", autres, `${autres.length > 1 ? `Les ${autres.length} autres pages` : "L'autre page"} de « ${esc(t)} » qui ${autres.length > 1 ? "diffèrent" : "diffère"} : ${autres.map(k => esc(nomCle(k) + precise(k))).join(", ")}`],
    ["ailleurs", ailleurs, `Les autres versions du site : ${esc(compteJadis(ailleurs))} (${esc(vs.join(", "))})`],
    ["agenda", E.filter(k => k === CLE_AGD), "L'agenda du site : les événements, leurs dates, les lieux"],
    ["site", E.filter(k => k === CLE_SITE), "Les réglages du site : nom, langue, icône, Google et partages, contact, anciennes adresses"]].filter(g => g[1].length);
  const coche = G.some(g => g[0] === "ici") ? "ici" : G.length === 1 ? G[0][0] : "";
  dlg.innerHTML = `<h3>Reprendre la version ${esc(duJadis(jadis.v.quand))}</h3>
    ${G.length ? `<p>Que faut-il reprendre ?</p><div class="choix-reprise">${G.map(g => `<label><input type="checkbox" data-g="${g[0]}"${g[0] === coche ? " checked" : ""}><span>${g[2]}</span></label>`).join("")}</div>
    ${G.some(g => g[0] === "ici") ? "" : `<p class="petit">La page « ${esc(nomPage(page))} » est la même qu'aujourd'hui.</p>`}
    <p class="petit">La reprise arrive comme une modification pas encore enregistrée : « Enregistrer » la garde. D'ici là, l'historique (bouton 🕘) propose « Annuler la reprise ».${E.some(k => sales.has(k)) ? " Vos modifications pas encore enregistrées sur ce qui est repris seront remplacées." : ""}</p>` : `<p>Cet enregistrement est identique à ce que vous avez maintenant : il n'y a rien à reprendre.</p>`}
    <div class="pied"><button data-x>Annuler</button><button class="fort" data-ok${coche ? "" : " disabled"}>Reprendre</button></div>`;
  const ok = $("[data-ok]", dlg), choisies = () => G.filter(g => $(`[data-g="${g[0]}"]`, dlg).checked);
  dlg.querySelectorAll("[data-g]").forEach(c => c.onchange = () => { ok.disabled = !choisies().length; });
  $("[data-x]", dlg).onclick = fermeDlg;
  ok.onclick = () => { const cles = [].concat(...choisies().map(g => g[1])); if (!cles.length) return; fermeDlg(); appliqueReprise(cles); };
  if (!dlg.hasAttribute("open")) ouvreDlg();
}
function appliqueReprise(cles) {      // les entrées choisies reprennent leur état d'alors (ou disparaissent, si elles n'existaient pas encore)
  if (!jadis) return;
  const j = jadis, vieux = j.d.pages, n = nomsJadis()[j.v.sha], de = (n ? "« " + n + " », " : "") + dateJadis(j.v.quand);
  const quoi = cles.length === 1 && cles[0] === cle() ? `la page « ${nomPage(page)} »` : compteJadis(cles);
  jadis = null; tourVoir++; store = j.store; mode = j.mode; habilleJadis();
  const R = { pages: copie(store.pages), sales: [...sales], de }; reprises.push(R);
  Fil.geste(`Reprise de la version ${de}`, () => {
  const mail = mailSite();
  cles.forEach(k => {
    if (!vieux[k]) { delete store.pages[k]; return; }
    const e = copie(vieux[k]); delete e.out;
    if (k === CLE_SITE || k === CLE_AGD) { store.pages[k] = e; return; }      // les réglages du site et son agenda ne se traduisent pas
    if (e.page && e.page.theme && Array.isArray(e.page.theme.couleurs) && Array.isArray(e.page.theme.textes)) e.page.theme.css = cssTheme(e.page.theme);
    const menu = (vieux[k].out || {}).menu;
    e.out = menu ? { menu } : {};      // le plan des menus d'alors (celui de la version ouverte est refait d'après les pages d'aujourd'hui)
    store.pages[k] = e;
  });
  /* Traduit par l'appli d'aujourd'hui, comme tout ce qu'elle enregistre, une fois toutes les entrées en place : celle qui est commune à une
     version laisse à part ce que ses pages ont à elles (sortieCommune, portee.js). */
  new Set(cles.concat(cles.map(k => k.slice(0, k.indexOf("/")) + "/*"), clePartout())).forEach(k => { const e = store.pages[k]; if (e && k !== CLE_SITE && k !== CLE_AGD) e.out = sortie(k, e); marque(k); });
  if (cles.includes(CLE_AGD)) Agd.relit();
  if (cles.includes(CLE_SITE)) suisMail(mail);
  if (!pagesVersion().includes(page)) page = "index.html";
  listes(); ouvre();
  }, { fait: arriere => { reprises = arriere ? reprises.filter(x => x !== R) : reprises.concat(R); } });      // défaite par ⌘Z : il n'y a plus de reprise à annuler ici
  dit(`Version ${de} reprise : ${quoi}. ${sales.size ? "« Enregistrer » la garde." : "C'est aussi ce qui est déjà enregistré : il n'y a rien à enregistrer."} Pour revenir en arrière : ⌘Z.`, 12000);
}
function annuleReprise() {            // défait la dernière reprise pas encore enregistrée, et ce qui a été modifié depuis
  const R = reprises[reprises.length - 1];
  if (!R || jadis) return;
  if (!confirm(`Annuler la reprise de la version ${R.de} ? Tout redevient comme juste avant elle : ce que vous avez modifié depuis sera défait aussi.`)) return;
  finTexte(); if (dlg.hasAttribute("open")) fermeDlg();
  Fil.geste(`Annulation de la reprise (version ${R.de})`, () => {
    reprises = reprises.filter(x => x !== R);
    const avant = Object.keys(store.pages); store.pages = copie(R.pages);
    const cles = [...new Set(avant.concat(Object.keys(store.pages)))];
    cles.forEach(k => { if (!R.sales.includes(k)) { if (base[k]) store.pages[k] = JSON.parse(base[k]); else delete store.pages[k]; } });      // ce qui n'était pas modifié alors : tel qu'il est enregistré aujourd'hui
    marque(...cles);
    if (!pagesVersion().includes(page)) page = "index.html";
    listes(); ouvre();
  }, { fait: arriere => { reprises = arriere ? reprises.concat(R) : reprises.filter(x => x !== R); } });
  dit("Reprise annulée : tout est revenu comme juste avant.");
}
$("#hist-barre").querySelectorAll("button").forEach(b => b.onclick = () => acteJadis(b.dataset.h));
