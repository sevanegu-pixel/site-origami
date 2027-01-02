// Essai de l'éditeur dans l'appli Mac (donc dans WebKit, le moteur de Safari).
// C'est le corps d'une fonction asynchrone, lancé par l'appli quand ATELIER_ESSAI est donné
// (voir .github/workflows/appli-mac.yml). Une vérification qui échoue arrête l'essai.
const faits = [];
// Un essai qui n'avance plus (cinq minutes sans une vérification de plus) dit où il en est, avant que l'appli ne l'arrête (essaie.sh : 1500 secondes) sans
// rien savoir. L'essai entier prend de huit à treize minutes sur le Mac de GitHub, selon la machine, et s'allonge à chaque nouveauté : c'est son immobilité qui
// compte, pas sa durée. Les vérifications les plus lentes sont dans le bilan (lentes).
const marques = [Date.now()];
return Promise.race([essai(), new Promise((oui, non) => { const t0 = Date.now(), v = setInterval(() => { if (Date.now() - marques[marques.length - 1] < 300000 && Date.now() - t0 < 1440000) return; clearInterval(v); non(new Error("bloqué après : " + (faits[faits.length - 1] || "rien") + " (" + faits.length + " vérifications, " + Math.round((Date.now() - t0) / 1000) + " s)")); }, 2000); })]);
async function essai() {
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  let vus = 0, avant = debut, trou = 0;
  (function voir() {
    let r = false, ou = "";
    vus++; trou = Math.max(trou, Date.now() - avant); avant = Date.now();
    try { r = ok(); } catch (e) {}
    if (r) return oui(r);
    if (Date.now() - debut <= (limite || 40000)) return void setTimeout(voir, 100);
    // un Mac figé (peu de regards, un long trou) ne se distingue pas autrement d'une page qui ne finit pas de se charger
    try { ou = " ; regardé " + vus + " fois, le plus long trou " + (trou / 1000).toFixed(1) + " s ; " + ouEnEst(); } catch (e) {}
    non(new Error("trop long : " + quoi + ou + " (après : " + (faits[faits.length - 1] || "rien") + ")"));
  })();
});
const verifie = (ok, quoi) => { if (!ok) throw new Error("raté : " + quoi + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi.replace(/ \(.*$/, "")); marques.push(Date.now()); };
const souris = (type, x, y, cible, plus) => cible.dispatchEvent(new win.MouseEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, view: win }, plus || {})));
const pose = (k, v) => { const i = panneau.querySelector(`input[type=number][data-k="${k}"], select[data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };

// Le Mac de GitHub met parfois plus de 40 s à charger la page (deux fois le 26.12.2026, la même page y réussissant juste avant) : la première attente est
// plus longue que les autres. Une attente qui dépasse dit ce qu'elle voit : sans cela, un Mac trop lent ou coupé du réseau ne se distingue pas d'un défaut de l'appli.
const erreursJs = [];
window.addEventListener("error", e => erreursJs.push((e.message || "erreur") + " (" + String(e.filename || "").split("/").pop() + ":" + e.lineno + ")"));
window.addEventListener("unhandledrejection", e => erreursJs.push("promesse refusée : " + ((e.reason && e.reason.message) || e.reason)));
const ouEnEst = () => {
  const vu = [], f = document.querySelector("#frame");
  let d = null;
  try { d = f && f.contentDocument; } catch (e) { vu.push("cadre illisible : " + e.message); }
  vu.push("appli " + (typeof site !== "undefined" && site ? "démarrée" : "pas démarrée") + ", état « " + ((document.querySelector("#etat") || {}).textContent || "") + " »");
  vu.push("cadre " + (f ? f.getAttribute("src") || "sans adresse" : "absent") + (d ? ", page " + d.readyState + (d.location ? " à " + d.location.href : "") : ""));
  if (d && d.readyState !== "complete") {
    const lent = [].concat([].filter.call(d.querySelectorAll('link[rel~="stylesheet"]'), l => !l.sheet).map(l => l.href),
      [].filter.call(d.images, i => !i.complete && i.loading !== "lazy").map(i => i.currentSrc || i.src), [].map.call(d.querySelectorAll("iframe[src],script[src]"), x => x.src),
      [].filter.call(d.querySelectorAll("video,audio"), m => m.networkState === 2 && m.readyState < 2).map(m => "film " + (m.currentSrc || m.src) + " (" + m.readyState + ")"),
      d.fonts && d.fonts.status === "loading" ? ["des polices"] : []);
    vu.push("peut-être encore en chargement : " + (lent.slice(0, 6).join(", ") || "rien de visible") + (lent.length > 6 ? " et " + (lent.length - 6) + " autres" : ""));
  }
  if (erreursJs.length) vu.push("erreurs : " + erreursJs.slice(0, 4).join(" ; "));
  return vu.join(" ; ");
};
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre", 120000);
const bilan = { moteur: navigator.userAgent, page: win.location.pathname };
// Les barres de défilement qui prennent de la place (Mac avec une souris, Windows) : [verticale, horizontale], en pixels ; et ce qui dépasse à droite de la page.
const barres = () => [win.innerWidth - doc.documentElement.clientWidth, win.innerHeight - doc.documentElement.clientHeight];
const depasse = () => [...doc.querySelectorAll("body *")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > doc.documentElement.clientWidth + 0.5 && win.getComputedStyle(e).position !== "fixed"; })
  .slice(0, 5).map(e => e.tagName.toLowerCase() + (e.classList[0] ? "." + e.classList[0] : "") + (e.getAttribute("data-type") ? "[" + e.getAttribute("data-type") + "]" : "") + ":" + Math.round(e.getBoundingClientRect().right));
const barres0 = barres();
bilan.barres = barres0.join("×") + " px, page large de " + doc.documentElement.scrollWidth + " pour " + doc.documentElement.clientWidth + (depasse().length ? ", dépassent : " + depasse() : "");

// Dans l'appli, « Pages », « Fichiers »… sont de vraies fenêtres du Mac, et l'historique est aussi celui de l'ordinateur : essai-mac.js s'en charge. Ici, elles
// restent dans la page : ce qu'il y a dedans est le même partout, et c'est cela qu'on essaie.
const MAC = window.ATELIER_MAC;
bilan.ou = MAC ? "dans l'ordinateur" : "comme en ligne";
if (MAC) { window.ATELIER_FENETRE = window.ATELIER_FENETRE.panneaux(); verifie(location.protocol !== "https:" && synchro.mot()[0], "le site s'ouvre depuis l'ordinateur"); }

// 0. la page garde toute la largeur du cadre : elle n'a pas de barre de défilement à elle, l'appli dessine la sienne (l'ascenseur)
const lPage = () => doc.documentElement.getBoundingClientRect().width;
verifie(barres0[0] === 0 && Math.abs(lPage() - parseFloat(cadre.style.width)) < 0.5 && win.matchMedia("(min-width:1280px)").matches, "la page prend toute la largeur du cadre, sans barre de défilement à elle (barres " + barres0 + ", page de " + lPage() + " px dans un cadre de " + cadre.style.width + ")");
await attends(() => !ascenseur.hidden && cabine.offsetHeight >= 32 && !win.scrollY, "l'ascenseur de l'appli, la page en haut");      // à l'ouverture, la page descend d'un pixel le temps de voir ce que ses scripts font au défilement (elements-site.js)
const tire = (type, y) => cabine.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, clientX: 0, clientY: y, button: 0, pointerId: 1 }));
tire("pointerdown", 100); tire("pointermove", 160);
const descendu = Math.round(win.scrollY);
tire("pointermove", 100); tire("pointerup", 100);
verifie(descendu > 100 && win.scrollY === 0 && !ascenseur.classList.contains("tenu"), "tirer l'ascenseur de l'appli fait défiler la page (" + descendu + " px pour 60 px de cabine)");

// 1. les trois volets : calques à gauche, catalogue d'ajouts, réglages à droite
bilan.calques = document.querySelectorAll("#calques .lg").length;
verifie(bilan.calques > 20, "les calques de la page sont listés (" + bilan.calques + ")");
verifie(document.querySelectorAll("#ajouter [data-n]").length > 20, "le catalogue d'ajouts est rempli");

// 2. choisir un titre, le tourner par le volet de droite
const titre = doc.querySelector("h1");
titre.scrollIntoView({ block: "center" });
souris("mousedown", titre.getBoundingClientRect().left + 5, titre.getBoundingClientRect().top + 5, titre);
souris("mouseup", titre.getBoundingClientRect().left + 5, titre.getBoundingClientRect().top + 5, titre);
verifie(sel === selecteur(titre) && sels.length === 1, "le clic choisit le titre");
verifie(document.querySelector("#calques .lg.on"), "le calque du titre est marqué dans la liste");
pose("g.rot", "-5");
verifie(win.getComputedStyle(titre).rotate === "-5deg", "la rotation s'applique (" + win.getComputedStyle(titre).rotate + ")");

// 3. glisser un paragraphe à la souris : librement (touche ⌘), puis avec les repères automatiques
const para = doc.querySelector("main p");
para.scrollIntoView({ block: "center" });
let r = para.getBoundingClientRect();
souris("mousedown", r.left + 10, r.top + 5, para);
souris("mousemove", r.left + 40, r.top + 25, para, { metaKey: true });
souris("mousemove", r.left + 70, r.top + 45, para, { metaKey: true });
souris("mouseup", r.left + 70, r.top + 45, para);
const reglage = P.el[selecteur(para)];
verifie(reglage && reglage.d.x === 60 && reglage.d.y === 40, "le glisser déplace de 60 × 40 (" + JSON.stringify(reglage && reglage.d) + ")");
verifie(win.getComputedStyle(para).translate === "60px 40px", "le déplacement s'applique (" + win.getComputedStyle(para).translate + ")");
r = para.getBoundingClientRect();
souris("mousedown", r.left + 10, r.top + 5, para);
souris("mousemove", r.left - 20, r.top - 10, para);
souris("mousemove", r.left - 48, r.top - 33, para);          // presque revenu à sa place : le bord doit se coller à celui de ses voisins
const bords = (() => { const b = para.getBoundingClientRect(); return [b.left + win.scrollX, b.left + b.width / 2 + win.scrollX, b.right + win.scrollX]; })();
const traits = guides.filter(g => g.x != null && !g.ecart).map(g => g.x);
bilan.reperes = guides.length;
verifie(traits.some(x => bords.some(b => Math.abs(x - b) < 0.8)), "un repère automatique paraît et le paragraphe s'y colle (" + JSON.stringify({ traits, bords }) + ")");
calqueAJour();
verifie(document.querySelectorAll("#calque .guide").length > 0, "le repère est dessiné");
souris("mouseup", r.left - 48, r.top - 33, para);
verifie(guides.length === 0, "les repères s'effacent au lâcher");

// 4. tordre le bas d'une section
const zone = doc.querySelector("main section");
choisit(zone); cote = "bas"; ecrire("b.type", "main"); ecrire("b.amp", 50); rendu(); valide();
bilan.decoupe = win.getComputedStyle(zone).clipPath.slice(0, 60);
verifie(/^polygon/.test(win.getComputedStyle(zone).clipPath), "le bord tordu s'applique (" + bilan.decoupe + ")");

// 5. les calques : atteindre un fond (au besoin en dépliant sa section avec sa flèche), le masquer, le faire revenir
if (!lignes.some(e => e !== doc.body && estFond(e))) document.querySelector(`#calques .lg[data-i="${lignes.indexOf(tetes().find(s => enfants(s).some(estFond)))}"] [data-plie]`).click();
const rangFond = lignes.findIndex(e => e !== doc.body && estFond(e));
verifie(rangFond > 0, "un fond est dans la liste des calques");
const fond = lignes[rangFond];
document.querySelector(`#calques .lg[data-i="${rangFond}"] .lb`).click();
verifie(sel === selecteur(fond), "le clic sur le calque choisit le fond");
const montre0 = win.getComputedStyle(fond).display;
document.querySelector("#calques .lg.on [data-oeil]").click();
verifie(win.getComputedStyle(fond).display === "none", "l'œil masque le fond");
document.querySelector("#calques .lg.on [data-oeil]").click();
verifie(win.getComputedStyle(fond).display === montre0, "l'œil le fait revenir");

// 6. ajouter une ligne tordue, une bande, un bouton
const avantAjouts = doc.querySelectorAll("mep-a").length;
NOUVEAUX.ligne(); NOUVEAUX.forme(); NOUVEAUX.bouton();
verifie(doc.querySelectorAll("mep-a").length === avantAjouts + 3, "trois ajouts dans la page");
const ligne = doc.querySelector('mep-a[data-type="ligne"]'), bouton = doc.querySelector('mep-a[data-type="bouton"]'), bande = doc.querySelector('mep-a[data-type="forme"]');
verifie(ligne.parentElement.tagName === "MEP-C", "la ligne est dans le calque posé sur la page");
const ancre = trouve(P.el[selecteur(ligne)].d.ancre).getBoundingClientRect(), rl = ligne.getBoundingClientRect();
verifie(Math.abs(rl.left - ancre.left - lire("g.x", selecteur(ligne))) < 1.5 && Math.abs(rl.top - ancre.top - lire("g.y", selecteur(ligne))) < 1.5, "la ligne est posée par rapport à sa section, et le volet donne sa place depuis le coin de cette section (" + [rl.left, ancre.left, rl.top, ancre.top].map(Math.round) + ")");
verifie(win.getComputedStyle(ligne).visibility === "visible", "la ligne est visible");
verifie(doc.querySelector('mep-a[data-type="ligne"] path').getBoundingClientRect().width > 300, "la ligne est dessinée");
verifie(win.getComputedStyle(bande).backgroundColor === "rgb(151, 129, 255)", "la bande a sa couleur");

// 7. plusieurs objets : choisir, aligner, grouper, copier-coller
choisit(bande); choisit(bouton, true); calqueAJour();
verifie(sels.length === 2 && document.querySelectorAll("#calque .boite").length >= 2, "deux objets choisis, deux cadres");
aligne("g");
verifie(Math.abs(bande.getBoundingClientRect().left - bouton.getBoundingClientRect().left) < 1.5, "aligner à gauche met les deux bords au même endroit");
grouper(); choisit(null); choisit(bande);
verifie(sels.length === 2, "un objet groupé emmène son groupe");
degrouper(); choisit(bouton); copier(); coller();
verifie(doc.querySelectorAll('mep-a[data-type="bouton"]').length === 2 && sel !== selecteur(bouton), "copier puis coller donne un deuxième bouton, choisi");
supprimer();
verifie(doc.querySelectorAll('mep-a[data-type="bouton"]').length === 1, "supprimer retire le bouton collé");

// 8. le clic droit ouvre le menu de l'objet
titre.scrollIntoView({ block: "center" });
souris("contextmenu", titre.getBoundingClientRect().left + 5, titre.getBoundingClientRect().top + 5, titre, { button: 2 });
verifie(!menu.hidden && menu.querySelectorAll("button").length > 8, "le clic droit ouvre le menu (" + menu.querySelectorAll("button").length + " lignes)");
fermeMenu();

// 9. changer l'ordre des sections : la section descend vraiment, ses réglages la suivent
const sections = tetes().filter(e => e.tagName === "SECTION");
const s2 = sections[1];
choisit(s2); ecrire("c.op", 0.5); rendu(); valide();
const haut0 = s2.getBoundingClientRect().top + win.scrollY;
ordre(1);
verifie(trouve(sel) === s2 && Object.keys(P.ord).length === 1 && win.getComputedStyle(s2).opacity === "0.5" && s2.previousElementSibling === sections[2], "descendre une section : elle passe sous la suivante avec son réglage (" + JSON.stringify(P.ord).slice(0, 50) + ")");
ordre(-1);
verifie(!Object.keys(P.ord).length && Math.abs(s2.getBoundingClientRect().top + win.scrollY - haut0) < 1.5 && win.getComputedStyle(s2).opacity === "0.5", "la remonter : retour à l'ordre d'origine");

// 10. annuler puis rétablir, comme le font les menus de l'appli
const avant = JSON.stringify(P);
verifie(typeof window.enregistre === "function" && typeof window.publie === "function" && window.atelier, "les menus de l'appli trouvent l'éditeur");
atelier.annuler(); verifie(Object.keys(P.ord).length === 1 && s2.previousElementSibling === sections[2], "annuler revient d'un pas (la section redescend)");
atelier.retablir(); verifie(JSON.stringify(P) === avant && s2.nextElementSibling === sections[2], "rétablir le remet");

// 11. la fenêtre « Relier l'appli au site » s'ouvre et se ferme
relier(false); verifie(dlg.hasAttribute("open"), "la fenêtre de réglage s'ouvre");
dlg.querySelector("[data-x]").click(); verifie(!dlg.hasAttribute("open"), "elle se ferme");

// 12. les éléments tout faits : dessinés par leur feuille de style, sages pendant qu'on édite, vivants en promenade
const clique = el => { const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; souris("mousedown", x, y, el); souris("mouseup", x, y, el); el.click(); };
const hote = id => doc.querySelector(`mep-a[data-id="${id}"]`);
const style = (e, q) => win.getComputedStyle(q ? e.querySelector(q) : e);
const grandes = site.photos.filter(n => /-1800\.webp$/.test(n)).slice(0, 4).map(n => "../photos/" + n);
verifie(grandes.length === 4, "le site donne ses photos à l'appli");
ajoute("galerie", { items: grandes.map((src, i) => ({ src, legende: "Légende " + (i + 1) })), mode: "grille", cols: 3, colsm: 2, gap: 8, ratio: "1/1", clic: "agrandir" }, 640, 430);
const idGalerie = ajout().id, colonnes = () => style(hote(idGalerie), ".mepw-piste").gridTemplateColumns.split(" ").length;
r = hote(idGalerie).querySelector(".mepw-cadre").getBoundingClientRect();
verifie(colonnes() === 3 && r.width > 150 && Math.abs(r.width - r.height) < 1.5, "la galerie range des images carrées sur 3 colonnes (" + [colonnes(), Math.round(r.width), Math.round(r.height)] + ")");
pose("a.cols", "4");
verifie(colonnes() === 4 && ajout().data.cols === 4, "le réglage « Colonnes » du volet de droite en fait 4 (" + colonnes() + ")");
NOUVEAUX.onglets();
const idOnglets = ajout().id;
clique(hote(idOnglets).querySelectorAll(".mepw-ong-t button")[1]);
verifie(sel === selecteur(hote(idOnglets)) && hote(idOnglets).querySelectorAll(".mepw-ong-c")[1].classList.contains("on") && style(hote(idOnglets).querySelectorAll(".mepw-ong-c")[0]).display === "none", "un clic sur le deuxième onglet d'un objet choisi montre son texte");
choisit(null); NOUVEAUX.accordeon();      // rien de choisi : sur la page, et pas dans l'onglet où l'on vient de cliquer (500)
const idAccordeon = ajout().id, volets = () => [...hote(idAccordeon).querySelectorAll("details")];
clique(volets()[1].querySelector("summary"));
await attends(() => volets()[1].open && !volets()[0].open && String((trouve(sel).__mwEtat || {}).o) === "1", "le deuxième volet de l'accordéon s'ouvre, le premier se referme");
verifie(volets()[1].querySelector(".mepw-acc-c").getBoundingClientRect().height > 10, "un clic sur un titre de l'accordéon ouvre son volet et referme l'autre");
choisit(null); NOUVEAUX.menu();
const idMenu = ajout().id, parent = ajout().data.items.findIndex(x => x.sous && x.sous.length);
verifie(hote(idMenu).parentElement.tagName === "MEP-C" && ajout().data.items.length >= 3 && parent >= 0, "le menu reprend les liens du site et leurs sous-menus (" + ajout().data.items.map(x => x.l + (x.sous ? " (" + x.sous.length + ")" : "")).join(", ") + ")");
verifie(style(hote(idMenu), ".mepw-sous").display === "none" && hote(idMenu).offsetHeight < 70, "le menu tient sur une ligne, sous-menus repliés (" + hote(idMenu).offsetHeight + " px)");
ouverts[sel + "|items"] = parent; peint();
verifie(style(hote(idMenu), ".mepw-ouvert > .mepw-sous").display === "block", "déplier un lien dans le volet de droite montre son sous-menu sur la page");
NOUVEAUX.rebours();
const idRebours = ajout().id, cases = [...hote(idRebours).querySelectorAll("[data-u]")].map(c => c.textContent);
verifie(cases.length === 4 && cases.every(c => /^\d+$/.test(c)) && hote(idRebours).offsetHeight < 140, "le compte à rebours affiche ses chiffres sur une ligne (" + cases.join(" : ") + ")");
NOUVEAUX.formulaire();
const idForm = ajout().id, champs = hote(idForm).querySelectorAll("input:not([type=hidden]):not([name=_miel]), textarea").length;
verifie(champs === 3 && hote(idForm).offsetHeight > 250 && !/@/.test(hote(idForm).innerHTML.replace(/placeholder="[^"]*"/g, "")), "le formulaire a ses trois champs, sans adresse en clair (" + champs + ", " + hote(idForm).offsetHeight + " px)");
NOUVEAUX.defilant();
const idDefilant = ajout().id;
verifie(hote(idDefilant).querySelectorAll(".mepw-def-p > *").length >= 4, "le bandeau défilant répète son texte sur toute sa largeur");
choisit(hote(idGalerie)); clique(hote(idGalerie).querySelectorAll(".mepw-cadre")[1]);
verifie(!doc.querySelector("mep-o") && sel === selecteur(hote(idGalerie)), "pendant qu'on édite, un clic sur une photo la choisit sans l'ouvrir en grand");
document.querySelector('#mode [data-v="nav"]').click();
verifie(mode === "nav" && !doc.documentElement.classList.contains("mep-edit"), "le mode « Naviguer » se met en route");
verifie(win.matchMedia("(prefers-reduced-motion: reduce)").matches || (style(hote(idDefilant), ".mepw-def-p").animationName === "mepw-def" && style(hote(idDefilant), ".mepw-def-p").animationPlayState === "running"), "le bandeau défile (" + style(hote(idDefilant), ".mepw-def-p").animationName + ")");
hote(idGalerie).querySelectorAll(".mepw-cadre")[1].click();
const grand = doc.querySelector("mep-o.mepw-vis");
verifie(grand && /-1800\.webp$/.test(grand.querySelector("img").src) && grand.querySelector("p").textContent === "Légende 2" && grand.querySelector(".n").textContent === "2 / 4" && style(grand).position === "fixed", "un clic sur une photo de la galerie l'ouvre en grand, avec sa légende");
doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
verifie(grand.querySelector(".n").textContent === "3 / 4", "la flèche du clavier passe à la photo suivante");
doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
verifie(!doc.querySelector("mep-o") && doc.documentElement.style.overflow === "", "Échap referme la photo");
document.querySelector('#mode [data-v="edit"]').click();
verifie(mode === "edit" && doc.documentElement.classList.contains("mep-edit"), "retour au mode « Éditer »");

// 13. les animations : rien ne bouge pendant qu'on édite, tout joue en promenade
const calme = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pageHaut = e => e.getBoundingClientRect().top + win.scrollY;
titre.scrollIntoView({ block: "center" });
choisit(titre); plisG.anim = true; peint();
verifie(panneau.querySelectorAll('[data-g="anim"] select[data-k="c.an.e.t"] option').length === 15 && panneau.querySelectorAll('[data-g="anim"] select[data-k="c.an.b.t"] option').length === 10, "le volet de droite propose les apparitions et les mouvements en boucle");
pose("c.an.e.t", "tourne"); pose("c.an.e.dur", "0.5");
verifie(P.el[sel].c.an.e.dur === 0.5 && panneau.querySelector('input[type=number][data-k="c.an.e.a"]').placeholder === "-20", "choisir l'apparition « Tourne » montre ses réglages, avec les valeurs du modèle");
verifie(style(titre).rotate === "-5deg" && style(titre).opacity === "1" && !doc.documentElement.classList.contains("mep-anim"), "pendant qu'on édite, le titre animé reste à sa place, visible");
choisit(bouton); peint(); pose("c.an.b.t", "pulse"); pose("c.an.b.dur", "1");
verifie(P.el[sel].c.an.b.t === "pulse" && !/^mepb/.test(style(bouton).animationName), "un mouvement en boucle ne joue pas pendant qu'on édite");
choisit(bande); peint(); pose("c.an.s.py", "200");
const chezElle = pageHaut(bande), hautBande = (() => { let y = 0; for (let x = bande; x; x = x.offsetParent) y += x.offsetTop + (x === bande ? 0 : x.clientTop || 0); return y; })();
NOUVEAUX.retourHaut();
const idPin = ajout().id;
plisG.affichage = true; peint();
panneau.querySelector('.grille9 button[data-v="bd"]').click();
const r2 = hote(idPin).getBoundingClientRect(), coin = [doc.documentElement.clientWidth - 24, doc.documentElement.clientHeight - 24];      // le coin de ce qu'on voit de la page, barres de défilement déduites
verifie(style(hote(idPin)).position === "fixed" && Math.abs(r2.right - coin[0]) < 1.5 && Math.abs(r2.bottom - coin[1]) < 1.5 && panneau.querySelector('.grille9 button.on[data-v="bd"]'), "épingler un objet en bas à droite de l'écran : il va s'y ranger (" + [r2.right, coin[0], r2.bottom, coin[1]].map(Math.round) + " ; barres " + barres() + ")");
verifie(barres()[1] <= barres0[1], "les objets ajoutés ne font pas apparaître de barre de défilement horizontale (barres au départ " + barres0 + ", maintenant " + barres() + " ; page large de " + doc.documentElement.scrollWidth + " pour " + doc.documentElement.clientWidth + " ; dépassent : " + depasse() + ")");
win.scrollBy(0, 120);
verifie(Math.abs(hote(idPin).getBoundingClientRect().top - r2.top) < 1.5, "la page défile, l'objet épinglé reste au même endroit de l'écran");
titre.scrollIntoView({ block: "center" });
const chezLui = pageHaut(titre);
document.querySelector('#mode [data-v="nav"]').click();
if (calme) {
  verifie(!doc.documentElement.classList.contains("mep-anim") && style(titre).opacity === "1", "ce Mac demande moins de mouvement : rien ne s'anime, tout reste visible");
  bilan.animations = "non jouées : ce Mac demande moins de mouvement";
} else {
  verifie(doc.documentElement.classList.contains("mep-anim") && style(titre).opacity === "0", "en promenade, le titre attend d'abord dans son état de départ (" + style(titre).opacity + ")");
  await attends(() => titre.classList.contains("mepe-fait"), "l'apparition du titre se joue jusqu'au bout (fenêtre : " + document.visibilityState + ")");
  verifie(style(titre).rotate === "-5deg" && style(titre).opacity === "1" && Math.abs(pageHaut(titre) - chezLui) < 1.5, "le titre apparaît en tournant, puis reste à sa place, penché comme réglé (" + style(titre).rotate + ")");
  const largeurs = new Set();
  await attends(() => { largeurs.add(Math.round(bouton.getBoundingClientRect().width)); return largeurs.size >= 3; }, "le bouton change de taille en boucle");
  verifie(/^mepb/.test(style(bouton).animationName) && style(bouton).rotate === "-2deg", "le bouton bat en boucle sans perdre son inclinaison (" + style(bouton).animationName + ")");
  // la bande, sortie par le haut de l'écran : sa traversée est finie, elle a glissé d'autant par rapport à la page
  const H = win.innerHeight, hB = bande.offsetHeight, p0 = hautBande < H ? (H - hautBande) / (H + hB) : 0.5, attendu = Math.min(1, 1.5 - p0);
  win.scrollTo(0, hautBande + hB + 5);
  await attends(() => Math.abs(+bande.style.getPropertyValue("--mw-p") - attendu) < 0.02, "le défilement règle la traversée de la bande (" + bande.style.getPropertyValue("--mw-p") + " pour " + attendu.toFixed(2) + ")");
  verifie(Math.abs(pageHaut(bande) - chezElle - (attendu - 0.5) * 200) < 2, "au défilement, la bande glisse par rapport à la page (" + Math.round(pageHaut(bande) - chezElle) + " px)");
  bilan.animations = "jouées";
}
document.querySelector('#mode [data-v="edit"]').click();
verifie(!doc.documentElement.classList.contains("mep-anim") && !/mepe/.test(titre.className) && !/^mepb/.test(style(bouton).animationName) && bande.style.getPropertyValue("--mw-p") === "" && style(titre).opacity === "1" && Math.abs(pageHaut(bande) - chezElle) < 1.5, "retour au mode « Éditer » : plus rien ne bouge, tout a repris sa place");
titre.scrollIntoView({ block: "center" });
choisit(titre); peint();
panneau.querySelector('[data-act="anVoir"]').click();
verifie(titre.getAnimations().length >= 1 && mode === "edit", "« Voir » joue l'apparition sans quitter le mode « Éditer »");
await attends(() => !titre.getAnimations().length, "l'aperçu de l'animation se termine");
verifie(style(titre).rotate === "-5deg" && style(titre).opacity === "1", "après l'aperçu, le titre est de nouveau à sa place");

// 14. l'accroche des objets ajoutés : ce qu'ils suivent quand l'écran du visiteur est plus large (ici, on élargit le cadre de la page)
win.scrollTo(0, 0);
const cadre0 = cadre.style.width, large0 = doc.documentElement.clientWidth, sondage = sondeSite(doc.body);
verifie(sondage && sondage.large.W - sondage.ici.W > 30 && sondage.haut.H !== sondage.ici.H && cadre.style.width === cadre0 && doc.documentElement.clientWidth === large0, "la sonde mesure la page sur un écran plus large, puis remet le cadre à sa taille (" + (sondage ? [sondage.ici.W, sondage.large.W, sondage.ici.H, sondage.haut.H] : "pas de sonde") + ")");
NOUVEAUX.bouton();
const sAcc = sel, zAcc = () => trouve(geoDe(sAcc).ancre || ajoutDe(sAcc).dans).getBoundingClientRect(), bAcc = () => trouve(sAcc).getBoundingClientRect();
verifie(/^[gcd]$/.test(geoDe(sAcc).acc) && Math.abs(lire("g.x", sAcc) - (bAcc().left - zAcc().left)) <= 1.5, "un nouvel objet a son accroche, et le volet montre sa distance au bord gauche de sa section (" + geoDe(sAcc).acc + ")");
bilan.accroche = geoDe(sAcc).acc + (geoDe(sAcc).accy || "h");
const place0 = bAcc(), enPlace = () => Math.abs(bAcc().left - place0.left) <= 1 && Math.abs(bAcc().top - place0.top) <= 1;
const elargit = n => { cadre.style.width = parseFloat(cadre0) + n + "px"; previentPage(); rendu(); }, accrocheA = v => panneau.querySelector('[data-act="accx"][data-v="' + v + '"]').click();
accrocheA("d");
verifie(geoDe(sAcc).acc === "d" && geoDe(sAcc).accf === "x" && enPlace() && panneau.querySelector('[data-act="accx"][data-v="d"]').classList.contains("on"), "accroche au bord droit choisie dans le volet : l'objet ne bouge pas");
const aDroite = zAcc().right - bAcc().right;
elargit(200);
verifie(doc.documentElement.clientWidth === large0 + 200 && Math.abs(zAcc().right - bAcc().right - aDroite) <= 1, "sur un écran plus large de 200 px, il garde sa distance au bord droit (" + Math.round(zAcc().right - bAcc().right) + " pour " + Math.round(aDroite) + ")");
elargit(0); accrocheA("c");
const auMilieu = bAcc().left - zAcc().left - zAcc().width / 2;
elargit(200);
verifie(enPlace() === false && Math.abs(bAcc().left - zAcc().left - zAcc().width / 2 - auMilieu) <= 1, "accroché au milieu, il garde sa distance au milieu de sa section");
elargit(0); accrocheA("e");
const marges = [bAcc().left - zAcc().left, zAcc().right - bAcc().right];
verifie(enPlace() && geoDe(sAcc).wl === trouve(geoDe(sAcc).ancre || ajoutDe(sAcc).dans).clientWidth, "étiré : il ne bouge pas, sa largeur est notée pour la largeur de sa section");
elargit(200);
verifie(Math.abs(bAcc().left - zAcc().left - marges[0]) <= 1 && Math.abs(zAcc().right - bAcc().right - marges[1]) <= 1 && trouve(sAcc).style.getPropertyValue("--mw-l") !== "", "étiré, il garde ses deux marges sur un écran plus large : sa largeur suit celle de la page");
elargit(0); accrocheA("");
verifie(!geoDe(sAcc).accf && geoDe(sAcc).wl == null && enPlace(), "« Auto » reprend la main : l'objet est toujours à sa place, à sa largeur");
{ const g = geoDe(sAcc, true), z = zAcc(), b = bAcc(); delete g.acc; delete g.accy; g.x = Math.round(b.left - z.left); g.y = Math.round(b.top - z.top); rendu(); }
{ const o = compile(P.el, P.aj, P.ord).ajouts.find(x => cleAjout(x) === sAcc); verifie(!o.acc || o.acc.d === "gh", "un objet d'avant, sans accroche notée, reste compté depuis le coin haut gauche de sa section"); }
accrocheAnciens();
verifie(/^[gcd]$/.test(geoDe(sAcc).acc || "") && cadre.style.width === cadre0, "à l'ouverture d'une page, les objets d'avant reçoivent leur accroche (" + geoDe(sAcc).acc + ")");
sels = [sAcc]; sel = sAcc; supprimer();

// 15. le fichier à enregistrer est complet
range();
const fiche = store.pages[cle()];
verifie(fiche && fiche.out && fiche.out.ajouts.length === 11 && /@media \(min-width:761px\)/.test(fiche.out.css), "la mise en page est prête à enregistrer (" + (fiche && fiche.out && fiche.out.ajouts.length) + " ajouts)");
verifie(fiche.out.anim.length === 2 && /@media \(prefers-reduced-motion:no-preference\)\{/.test(fiche.out.css) && /@keyframes mepe/.test(fiche.out.css) && /@keyframes mepb/.test(fiche.out.css), "elle emporte les animations, réservées aux visiteurs qui n'ont pas demandé moins de mouvement (" + fiche.out.anim.length + ")");
verifie(/mep-a \.mepw-gal/.test(fiche.out.css) && /mep-a \.mepw-menu/.test(fiche.out.css) && !/mep-a \.mepw-tab/.test(fiche.out.css) && fiche.out.ajouts.some(x => /class="mepw mepw-gal/.test(x.html)), "elle emporte le dessin des éléments utilisés, et seulement ceux-là");

// 16. une section ajoutée parmi celles de la page, et un objet posé dedans
const dansZone = (e, z) => { const b = e.getBoundingClientRect(), r = z.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.left >= r.left - 2 && b.right <= r.right + 2 && b.top >= r.top - 2 && b.bottom <= r.bottom + 2; };
const aLEcran = e => { const b = e.getBoundingClientRect(); return b.bottom > 80 && b.top < win.innerHeight - 80; };
const objetsDe = s => enfantsSection(s).map(a => trouve(cleAjout(a)));
doc.querySelector("main p").scrollIntoView({ block: "center" });
sel = null; sels = [];
const sNeuve = ajouteSection(), SN = sNeuve && trouve(sNeuve);
verifie(SN && SN.tagName === "MEP-S" && P.sec.length === 1 && sel === sNeuve && Math.abs(SN.getBoundingClientRect().width - doc.documentElement.clientWidth) < 1.5 && Math.abs(SN.getBoundingClientRect().height - 520) < 1.5, "« ＋ Section » pose une section vide dans la page, sur toute la largeur (" + (SN ? [SN.getBoundingClientRect().width, SN.getBoundingClientRect().height].map(Math.round) : "pas de section") + ")");
await attends(() => aLEcran(SN), "la nouvelle section vient sous les yeux");
NOUVEAUX.bouton();
const sDans = sel;
verifie(sDans !== sNeuve && ajoutDe(sDans).dans === sNeuve && trouve(sDans).parentElement === SN && dansZone(trouve(sDans), SN), "un objet ajouté quand la section est choisie se pose dedans");

// 17. sur une tablette, le site montre une section ajoutée réduite pour qu'elle tienne dans l'écran (règle « zoom » de mep.py) : la même règle, posée ici à la main.
//     Tout se mesure depuis ce qui n'est pas réduit : la section d'avant, la longueur de la page, et ce qu'on trouve à un point donné de l'écran.
{
  const g = geoDe(sDans, true); Object.assign(g, { acc: "c", x: 100, y: 100, w: 160 }); delete g.accy; delete g.accf; delete g.wl; rendu();
  win.scrollTo(0, pageHaut(SN) - 30);
  const W = doc.documentElement.clientWidth, B = trouve(sDans), avant = SN.previousElementSibling, ecart = SN.getBoundingClientRect().top - avant.getBoundingClientRect().bottom, longue = doc.documentElement.scrollHeight;
  const haut = () => avant.getBoundingClientRect().bottom + ecart, touche = (x, y, e) => doc.elementsFromPoint(x, y).some(n => n === e || e.contains(n));
  const vu = z => ({ objet: touche(W / 2 + 180 * z, haut() + 110 * z, B), bord: touche(W - 4, haut() + 10, SN), dedans: touche(W / 2 - 200, haut() + 520 * z - 6, SN), dessous: touche(W / 2 - 200, haut() + 520 * z + 6, SN), page: longue - doc.documentElement.scrollHeight, large: doc.documentElement.scrollWidth - W });
  const v1 = vu(1);
  verifie(v1.objet && v1.bord && v1.dedans && !v1.dessous, "les points de mesure sont bons : l'objet, le bord droit et le bas de la section sont où on les attend (" + JSON.stringify(v1) + ")");
  const regle = doc.createElement("style"); regle.textContent = "mep-s{zoom:.5;--mep-z:.5}"; doc.head.appendChild(regle);
  const v2 = vu(0.5), parti = !touche(W / 2 + 180, haut() + 110, B);
  bilan.reduction = JSON.stringify(v2);
  verifie(v2.objet && parti && v2.bord && v2.dedans && !v2.dessous && Math.abs(v2.page - 260) < 2 && v2.large <= 1, "réduite de moitié, la section garde toute la largeur, perd la moitié de sa hauteur, et son contenu la suit (" + JSON.stringify(v2) + ")");
  P.el[sNeuve].d.hv = 40; rendu();
  const part = Math.round(win.innerHeight * 0.4), v3 = [touche(W / 2 - 200, haut() + part - 6, SN), touche(W / 2 - 200, haut() + part + 6, SN)];
  verifie(v3[0] && !v3[1], "réduite, une section réglée à 40 % de la hauteur de l'écran fait toujours 40 % de l'écran (" + v3 + " ; écran de " + win.innerHeight + " px)");
  delete P.el[sNeuve].d.hv; regle.remove(); rendu();
  verifie(Math.abs(SN.getBoundingClientRect().height - 520) < 1.5 && vu(1).objet, "la règle retirée, la section et son contenu reprennent leur taille");
}

// 18. une section toute faite ; puis, sur téléphone, « Empiler ses objets » les range dans l'ordre où on les lit sur ordinateur
win.scrollTo(0, pageHaut(SN) - 30);
sel = sNeuve; sels = [sNeuve];
sectionFaite("contact");
const sContact = sel, SC = trouve(sContact);
verifie(sContact !== sNeuve && (P.el[sContact] || {}).alias === "Contact" && SC.previousElementSibling === SN && objetsDe(sContact).length === 4 && objetsDe(sContact).every(e => dansZone(e, SC)), "la section toute faite « Contact » arrive sous la section choisie, ses quatre objets dedans (" + objetsDe(sContact).length + ")");
const places = () => objetsDe(sContact).map(e => { const b = e.getBoundingClientRect(), z = SC.getBoundingClientRect(); return [b.left - z.left, b.top - z.top, b.width, b.height].map(Math.round).join(); }).join(" ");
const surOrdi = places(), largeOrdi = doc.documentElement.clientWidth;
document.querySelector('#appareil [data-v="m"]').click();
await attends(() => doc.documentElement.clientWidth <= 400 && Math.abs(SC.getBoundingClientRect().height - 780) < 2, "le cadre prend la largeur d'un téléphone");
await new Promise(f => setTimeout(f, 500));
verifie(objetsDe(sContact).every(e => dansZone(e, SC)), "sur téléphone, les objets de la section toute faite tiennent dedans (" + places() + ")");
enfantsSection(sContact).forEach((a, i) => { const g = P.el[cleAjout(a)].m; g.x = -165 + i * 5; g.y = 300 - i * 70; });      // en tas, à l'envers : le formulaire en haut, le titre en bas
rendu(); choisit(SC); peint();
const largeTel = cadre.style.width;
panneau.querySelector('[data-act="empile"]').click();
{
  const z = SC.getBoundingClientRect(), pile = enfantsSection(sContact).map(a => ({ t: a.type, b: trouve(cleAjout(a)).getBoundingClientRect() })).sort((p, q) => p.b.top - q.b.top);
  verifie(pile.map(x => x.t).join() === "texte,texte,reseaux,formulaire" && pile.every((x, i) => !i || x.b.top >= pile[i - 1].b.bottom + 10) && pile.every(x => Math.abs(x.b.left + x.b.width / 2 - z.left - z.width / 2) <= 1.5) && pile[3].b.bottom <= z.bottom && cadre.style.width === largeTel,
    "« Empiler ses objets » : l'un sous l'autre, centrés, la colonne de gauche puis celle de droite, et la section prend leur hauteur (" + pile.map(x => x.t + " " + Math.round(x.b.top - z.top)).join(", ") + ")");
}
document.querySelector('#appareil [data-v="d"]').click();
await attends(() => doc.documentElement.clientWidth === largeOrdi && Math.abs(SC.getBoundingClientRect().height - 620) < 2, "le cadre reprend la largeur d'un ordinateur");
await new Promise(f => setTimeout(f, 500));
verifie(places() === surOrdi, "de retour sur ordinateur, rien n'a bougé : chaque appareil a sa mise en page (" + places() + " pour " + surOrdi + ")");
range();
{
  const f = store.pages[cle()];
  verifie(f.sec.length === 2 && f.out.sections.length === 2 && f.out.ajouts.length === 16 && /mep-s\[data-id=/.test(f.out.css) && f.out.ordre, "la mise en page emporte les deux sections ajoutées, leur place dans la page et leurs objets (" + [f.sec.length, f.out.ajouts.length] + ")");
}

// 19. la fenêtre « Pages » : une page vierge créée ici, puis une section toute faite posée dedans
await fenetrePages();
{
  const R = window.ATELIER_FENETRE.ouverte("pages"), n = R.querySelectorAll(".pgs-liste .pgs-l").length;
  verifie(R === racinePages && !dlg.hasAttribute("open") && n >= 10 && R.querySelector("[data-polices]"), "la fenêtre « Pages », qu'on garde de côté, liste les pages du site et ouvre les polices (" + n + " lignes)");
  R.querySelector("[data-neuve]").click();
}
{ const n = dlg.querySelector("[data-nom]"); n.value = "Essai d'atelier"; n.dispatchEvent(new Event("input", { bubbles: true })); }
verifie(dlg.querySelector("[data-adresse]").textContent === "essai-d-atelier.html", "le nom d'une nouvelle page donne son adresse (" + dlg.querySelector("[data-adresse]").textContent + ")");
dlg.querySelector("[data-ok]").click();
await attends(() => page === "essai-d-atelier.html" && doc && doc.readyState === "complete" && doc.querySelector("#mep-page") && doc.querySelector("#mep-css") && !dlg.hasAttribute("open"), "la page vierge s'ouvre dans le cadre");
await new Promise(f => setTimeout(f, 400));
verifie(!P.aj.length && !P.sec.length && fichePage(page).cree === "vide" && !doc.querySelector("mep-s, mep-a"), "la nouvelle page est vide, et notée comme créée ici");
verifie(racinePages && racinePages.querySelector('.pgs-l.on').dataset.f === page && planSite().some(x => x.f === page && !x.hors), "la fenêtre « Pages » est restée ouverte : la nouvelle page y est, dans le menu");
window.ATELIER_FENETRE.ferme("pages");
verifie(!racinePages && !document.querySelector(".flot"), "elle se ferme");
sectionFaite("bandeau");
const sBandeau = sel, SB = trouve(sBandeau);
verifie(SB && SB.parentElement.id === "mep-page" && objetsDe(sBandeau).length === 3 && objetsDe(sBandeau).every(e => dansZone(e, SB)) && Math.abs(SB.getBoundingClientRect().width - doc.documentElement.clientWidth) < 1.5, "sur la page vierge, la section toute faite « Bandeau » se pose dans la page, ses trois objets dedans");
range();
{
  const f = store.pages[version + "/" + page];
  verifie(f && f.page.cree === "vide" && f.page.nom === "Essai d'atelier" && f.out.sections.length === 1 && f.out.ajouts.length === 3 && sales.has(version + "/" + page), "la page créée est prête à enregistrer, avec sa section et ses objets");
}

// 20. le thème du site : la section toute faite l'a créé et s'en sert ; le changer change la page sans la retoucher
{
  const allure = (e, k) => win.getComputedStyle(e)[k], T = objetsDe(sBandeau).filter(e => e.getAttribute("data-type") === "texte"), B = objetsDe(sBandeau).find(e => e.getAttribute("data-type") === "bouton");
  const tape = (i, v) => { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  verifie(themeSite() && doc.querySelectorAll("style[data-mep-theme]").length === 1 && sales.has(version + "/*") && P.el[selecteur(T[0])].c.st === "t1" && P.el[selecteur(B)].c.bg === "var(--mep-c3,#9781ff)" && P.el[sBandeau].c.bg === "var(--mep-c4,#281467)",
    "le site a son thème depuis la première section toute faite ; le bandeau porte le style « Titre 1 », la lavande et le violet du thème");
  verifie(allure(T[0], "fontSize") === "76px" && allure(T[0], "fontWeight") === "700" && allure(T[1], "fontSize") === "22px" && allure(B, "backgroundColor") === "rgb(151, 129, 255)" && allure(SB, "backgroundColor") === "rgb(40, 20, 103)",
    "les variables du thème donnent la taille des textes et les couleurs (" + [allure(T[0], "fontSize"), allure(T[1], "fontSize"), allure(B, "backgroundColor"), allure(SB, "backgroundColor")].join(" ; ") + ")");
  const avant = JSON.stringify(P);
  fenetreTheme("t1");
  verifie(dlg.hasAttribute("open") && dlg.querySelectorAll(".tc").length === 5 && dlg.querySelectorAll(".ts").length === 5 && dlg.querySelector('.ts[data-id="t1"]').open, "la fenêtre « Thème » montre les cinq couleurs et les cinq styles du site");
  tape(dlg.querySelector('.ts[data-id="t1"] [data-s="fs"]'), "60");
  tape(dlg.querySelector('.tc[data-id="c4"] input[type=color]'), "#1f7a6d");
  verifie(allure(T[0], "fontSize") === "60px" && allure(SB, "backgroundColor") === "rgb(31, 122, 109)" && JSON.stringify(P) === avant && dlg.hasAttribute("open"),
    "« Titre 1 » à 60 px et le violet changé dans le thème : le titre et la bande suivent, la page n'est pas retouchée (" + [allure(T[0], "fontSize"), allure(SB, "backgroundColor")].join(" ; ") + ")");
  dlg.querySelector("[data-x]").click();
  choisit(B); plisG.fond = true; peint();
  panneau.querySelectorAll('.pastilles i.liee[data-k="c.bg"]')[3].click();
  tape(panneau.querySelector('[data-alpha="c.bg"]'), "50");
  const fond = allure(B, "backgroundColor"), opaque = /^rgb\(31, 122, 109\)$/.test(fond);
  verifie(P.el[sel].c.bg === "color-mix(in srgb,var(--mep-c4,#1f7a6d) 50%,transparent)" && !opaque && /0\.5\)$/.test(fond) && panneau.querySelectorAll('.pastilles i.liee.on[data-k="c.bg"]').length === 1,
    "une couleur du thème à 50 % d'opacité pour le fond du bouton : elle reste liée au thème (" + fond + ")");
  texteDuTheme("t2");
  verifie(P.el[sel].c.st === "t2" && allure(trouve(sel), "fontSize") === "44px" && dansZone(trouve(sel), trouve(ajout().dans)), "le catalogue pose un texte qui porte le style « Titre 2 » (" + allure(trouve(sel), "fontSize") + ")");
  range();
  const t = store.pages[version + "/*"].page.theme;
  verifie(/^:root\{--mep-c1:#[0-9a-f]{6};/.test(t.css) && /--mep-t1-s:60px/.test(t.css) && /@media \(max-width:760px\)\{:root\{--mep-t1-s:40px/.test(t.css) && /font-size:var\(--mep-t1-s\)!important/.test(store.pages[version + "/" + page].out.css),
    "à enregistrer : le thème dans la fiche du site (rien que des variables), et des variables dans la page");
}
// 21. une fenêtre surgissante : composée comme une section dans son voile, ouverte par un lien ou à l'arrivée, fermée par sa croix ou par Échap
{
  const allure = (e, k) => win.getComputedStyle(e)[k], pres = (a, b) => Math.abs(a - b) < 1.5;
  const BP = objetsDe(sBandeau).find(e => e.getAttribute("data-type") === "bouton");      // le bouton du bandeau, sur la page
  fenFaite("annonce");
  const sF = sel, BF = trouve(sF), VF = BF && BF.parentElement, xF = fenDe(sF), W = () => doc.documentElement.clientWidth, H = () => doc.documentElement.clientHeight;
  verifie(xF && fenId === xF.id && VF.tagName === "MEP-F" && VF.parentElement === doc.body && VF.hasAttribute("data-ouvert") && allure(VF, "display") === "flex" && allure(VF, "position") === "fixed" && !barreFen.hidden && (P.el[sF].c.fen || {}).ouv === "arrivee",
    "la fenêtre toute faite « Annonce » est posée dans un voile au bout de la page, et ouverte pour être composée");
  {
    const b = BF.getBoundingClientRect(), v = VF.getBoundingClientRect(), x = VF.querySelector(".mepf-x").getBoundingClientRect();
    verifie(pres(v.left, 0) && pres(v.top, 0) && pres(v.width, W()) && pres(v.height, H()) && /^rgba\(11, 10, 16, 0\.72\d*\)$/.test(allure(VF, "backgroundColor")), "son voile couvre tout l'écran (" + [v.left, v.top, v.width, v.height].map(Math.round) + " pour " + [W(), H()] + " ; " + allure(VF, "backgroundColor") + ")");
    verifie(pres(b.width, 560) && pres(b.height, 380) && pres(b.left + b.width / 2, W() / 2) && pres(b.top + b.height / 2, H() / 2) && objetsDe(sF).length === 3 && objetsDe(sF).every(e => dansZone(e, BF)), "la fenêtre (560 × 380) est au milieu de l'écran, ses trois objets dedans (" + [b.left, b.top, b.width, b.height].map(Math.round) + ")");
    verifie(pres(b.right - x.right, 8) && pres(x.top - b.top, 8) && pres(x.width, 36) && pres(x.height, 36), "sa croix est dans le coin, en haut à droite (" + [b.right - x.right, x.top - b.top, x.width, x.height].map(Math.round) + ")");
  }
  verifie(document.querySelector("#calques .titre-calques") && panneau.querySelector('[data-g="fenouv"]') && panneau.querySelector('[data-g="fenferme"]') && !panneau.querySelector('[data-g="section"]') && !panneau.querySelector('[data-g="anim"]'), "les calques la rangent sous « Fenêtres surgissantes » ; le volet de droite montre ses réglages d'ouverture et de fermeture");
  NOUVEAUX.bouton();
  const sBF = sel;
  verifie(ajout().dans === sF && dansZone(trouve(sBF), BF) && fenId === xF.id, "un bouton ajouté pendant qu'elle est ouverte arrive dans la fenêtre");
  P.aj.splice(P.aj.indexOf(ajout()), 1); delete P.el[sBF]; choisit(BF); rendu(); peint();
  panneau.querySelector('[data-act="fenPlace"][data-v="bd"]').click();
  { const b = BF.getBoundingClientRect(), v = VF.getBoundingClientRect(); verifie(P.el[sF].d.fp === "bd" && pres(v.right - b.right, 16) && pres(v.bottom - b.bottom, 16), "la grille de place la range en bas à droite de l'écran, à 16 px des bords (" + [v.right - b.right, v.bottom - b.bottom].map(Math.round) + ")"); }
  panneau.querySelector('[data-act="fenPlace"][data-v="mc"]').click();
  verifie(P.el[sF].d.fp == null && pres(BF.getBoundingClientRect().left + 280, W() / 2), "puis de nouveau au milieu");
  // sur téléphone : sa largeur de téléphone ; réglée plus large que l'écran, elle s'arrête à l'écran moins ses marges
  const largeOrdi2 = W();
  document.querySelector('#appareil [data-v="m"]').click();
  await attends(() => W() <= 400 && fenBoite() && pres(BF.getBoundingClientRect().width, 340), "le cadre prend la largeur d'un téléphone, la fenêtre sa largeur de téléphone");
  await new Promise(f => setTimeout(f, 400));
  verifie(objetsDe(sF).every(e => dansZone(e, BF)) && pres(BF.getBoundingClientRect().left + 170, W() / 2), "sur téléphone, la fenêtre fait 340 px, au milieu, ses objets dedans");
  P.el[sF].m.w = 500; rendu();
  { const b = BF.getBoundingClientRect(); verifie(pres(b.width, 358) && pres(b.left + b.width / 2, W() / 2) && objetsDe(sF).every(e => dansZone(e, BF)), "réglée à 500 px sur un écran de " + W() + " px, elle s'arrête à l'écran moins ses marges (" + Math.round(b.width) + " px), au milieu, ses objets dedans"); }
  P.el[sF].m.w = 340; rendu();
  document.querySelector('#appareil [data-v="d"]').click();
  await attends(() => W() === largeOrdi2 && pres(BF.getBoundingClientRect().width, 560), "le cadre reprend la largeur d'un ordinateur");
  await new Promise(f => setTimeout(f, 400));
  // un lien de la page l'ouvre
  fermeFen();
  verifie(fenId === null && !VF.hasAttribute("data-ouvert") && allure(VF, "display") === "none" && barreFen.hidden, "« Revenir à la page » la referme : elle reste dans les calques, cachée dans la page");
  choisit(BP); plisG.lien = true; peint();
  { const c = panneau.querySelector('[data-fen-lien="a.href"]'); verifie(c && [...c.options].some(o => o.value === lienFen(xF) && /Annonce/.test(o.textContent)), "le groupe « Lien » d'un bouton de la page propose d'ouvrir la fenêtre"); c.value = lienFen(xF); c.dispatchEvent(new Event("change", { bubbles: true })); }
  verifie(ajoutDe(selecteur(BP)).data.href === "#mep-fen-" + xF.id && trouve(selecteur(BP)).querySelector("a").getAttribute("href") === "#mep-fen-" + xF.id && fenId === null, "le choisir écrit l'adresse de la fenêtre dans le lien du bouton");
  choisit(null);
  document.querySelector('#mode [data-v="nav"]').click();
  verifie(mode === "nav" && !VF.hasAttribute("data-ouvert"), "en mode « Naviguer », la fenêtre attend");
  await attends(() => VF.hasAttribute("data-ouvert"), "la fenêtre s'ouvre toute seule une seconde après l'arrivée");
  verifie(allure(VF, "display") === "flex" && doc.documentElement.style.overflow === "hidden" && VF.contains(doc.activeElement) && pres(VF.getBoundingClientRect().width, W()), "ouverte comme chez le visiteur : la page ne défile plus derrière, le clavier est dans la fenêtre");
  const largeVoile = Math.round(VF.getBoundingClientRect().width);
  VF.querySelector(".mepf-x").click();
  await attends(() => !VF.hasAttribute("data-ouvert") && !VF.hasAttribute("data-ferme"), "la croix ferme la fenêtre");
  verifie(doc.documentElement.style.overflow === "" && allure(VF, "display") === "none", "fermée, elle rend la page");
  trouve(selecteur(BP)).querySelector("a").click();
  verifie(VF.hasAttribute("data-ouvert") && doc.documentElement.style.overflow === "hidden", "un clic sur le bouton de la page la rouvre");
  doc.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await attends(() => !VF.hasAttribute("data-ouvert"), "Échap ferme la fenêtre");
  { const cles = []; for (let i = 0; i < win.localStorage.length; i++) cles.push(win.localStorage.key(i)); for (let i = 0; i < win.sessionStorage.length; i++) cles.push(win.sessionStorage.key(i)); verifie(!cles.some(k => /^mep-fen:/.test(k)), "dans l'appli, rien n'est retenu de ces essais (la fréquence ne compte que chez les visiteurs)"); }
  document.querySelector('#mode [data-v="edit"]').click();
  verifie(mode === "edit" && !VF.hasAttribute("data-ouvert") && doc.documentElement.style.overflow === "", "de retour en « Éditer », rien ne reste ouvert");
  range();
  const f = store.pages[version + "/" + page], o = f.out.sections.find(x => x.fen);
  verifie(f.sec.some(x => x.id === xF.id && x.fen === 1 && x.dans === "body") && o && o.fen.n === "Annonce" && o.fen.o === "a" && o.fen.t === 1 && /mep-f\{position:fixed!important/.test(f.out.css) && f.out.css.includes('mep-f[data-id="' + xF.id + '"]{padding:16px!important'),
    "à enregistrer : la fenêtre parmi les sections de la page, ce que le script doit en savoir, et ses règles dans la feuille de style");
  bilan.fenetre = "voile de " + largeVoile + " px, " + objetsDe(sF).length + " objets";
}
// 22. l'historique des enregistrements : la liste lue chez GitHub (ici un faux GitHub, dans la page), nommer une version, voir un enregistrement d'avant sans rien modifier, le reprendre, annuler la reprise
{
  const pleine = () => doc && doc.querySelector("#mep-css") && doc.readyState === "complete";
  choisit(null);
  NOUVEAUX.texte();
  const sT = sel; range();
  const hier = new Date(); hier.setDate(hier.getDate() - 1); hier.setHours(9, 15, 0, 0);
  const commits = [{ sha: "2".repeat(40), contenu: JSON.stringify({ pages: store.pages }), msg: "Mise en page : " + cle(), quand: hier.toISOString(), qui: "Sévane" },      // hier : la page d'aujourd'hui, avec un texte de plus
    { sha: "1".repeat(40), contenu: JSON.stringify({ pages: {} }), msg: "Premier fichier", quand: new Date(hier.getTime() - 2 * 864e5).toISOString(), qui: "Claude" }];
  P.aj.splice(P.aj.indexOf(ajoutDe(sT)), 1); delete P.el[sT]; choisit(null); rendu(); valide(); peint();
  const brouillon0 = localStorage.getItem("mep-brouillon"), sales0 = [...sales].sort().join(), demandes = [];
  const vraiFetch = window.fetch, vraiConfirm = window.confirm, racine = "https://api.github.com/repos/" + site.depot, noms0 = localStorage.getItem("mep-versions");
  window.confirm = () => true;
  window.fetch = async (u, o) => {
    u = String(u); if (u.indexOf(racine) !== 0) return vraiFetch(u, o);
    const url = new URL(u), chemin = url.pathname.slice(new URL(racine).pathname.length), q = url.searchParams, m = (o && o.method) || "GET";
    const rep = (code, corps) => new Response(JSON.stringify(corps), { status: code, headers: { "Content-Type": "application/json" } });
    demandes.push(m + " " + chemin + (((o || {}).headers || {}).Authorization ? " (clé)" : ""));
    if (m === "GET" && chemin === "/commits") return rep(200, q.get("path") === "PUBLIE" ? [] : commits.map(c => ({ sha: c.sha, commit: { message: c.msg, author: { name: c.qui, date: c.quand }, committer: { name: c.qui, date: c.quand } } })));
    const c = commits.find(x => x.sha === q.get("ref"));
    if (m === "GET" && chemin === "/contents/mise-en-page.json" && c) return rep(200, { sha: "b" + c.sha.slice(1), content: b64(c.contenu), encoding: "base64" });
    return rep(404, { message: "Not Found" });
  };
  const ligne = i => dlg.querySelectorAll(".hv")[i], ici22 = MAC && synchro.histoire;
  if (MAC) synchro.histoire = async () => [];
  try {
    document.querySelector("#historique").click();
    await attends(() => dlg.querySelectorAll(".hv").length === 2, "la liste des enregistrements");
    verifie(dlg.hasAttribute("open") && ligne(0).querySelector("b").textContent === "hier à 09:15" && ligne(0).querySelector("small").textContent === nomCle(cle()) && ligne(0).querySelector(".pst").textContent === "dernier enregistrement" && /^hors de l'appli, par Claude : Premier fichier$/.test(ligne(1).querySelector("small").textContent),
      "la fenêtre « Historique » liste les enregistrements : leur date, les pages touchées (" + ligne(0).querySelector("b").textContent + " · " + ligne(0).querySelector("small").textContent + ")");
    verifie(demandes.length >= 3 && demandes.every(d => /^GET /.test(d) && !/clé/.test(d)), "sans clé, l'historique se lit chez GitHub comme le ferait un visiteur du dépôt (" + demandes.length + " lectures)");
    ligne(0).querySelector('[data-a="nommer"]').click();
    const fermer = dlg.querySelector("[data-x]"), entree = () => new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }), nomsLus = () => JSON.parse(localStorage.getItem("mep-versions") || "{}");
    let champ = ligne(0).querySelector("b input");
    champ.value = "Version d'essai"; champ.dispatchEvent(entree());
    verifie(ligne(0).querySelector("b").textContent === "Version d'essai" && ligne(0).querySelector("small").textContent === "hier à 09:15 · " + nomCle(cle()) && nomsLus()[commits[0].sha] === "Version d'essai" && dlg.querySelector("[data-x]") === fermer,
      "le crayon ✎ donne un nom à une version : la date passe dessous, et la fenêtre n'est pas repeinte (un clic sur « Fermer » ne se perdrait pas)");
    ligne(0).querySelector('[data-a="nommer"]').click();
    champ = ligne(0).querySelector("b input"); champ.value = ""; champ.dispatchEvent(entree());
    verifie(ligne(0).querySelector("b").textContent === "hier à 09:15" && ligne(0).querySelector("small").textContent === nomCle(cle()) && !(commits[0].sha in nomsLus()), "un nom vidé : la version redevient sa date");
    ligne(0).querySelector('[data-a="voir"]').click();
    await attends(() => jadis && !dlg.hasAttribute("open") && pleine() && trouve(sT), "l'enregistrement d'hier dans la page");
    const pastille = document.querySelector("#hist-barre"), rp = pastille.getBoundingClientRect(), rs = scene.getBoundingClientRect();
    verifie(mode === "nav" && document.body.classList.contains("jadis") && !pastille.hidden && /Enregistrement d'hier à 09:15$/.test(pastille.firstElementChild.textContent) && rp.width > 200 && rp.left >= rs.left && rp.right <= rs.right && rp.bottom <= rs.bottom && rp.top > rs.top + rs.height / 2,
      "« Voir » montre l'enregistrement d'hier, avec son texte en plus ; une pastille le dit, au bas de la page (" + pastille.firstElementChild.textContent + ")");
    verifie(["#pages", "#theme", "#reglages", "#enregistrer", "#publier", "#annuler"].every(s => document.querySelector(s).disabled) && [...document.querySelectorAll("#mode button")].every(b => b.disabled) && !doc.documentElement.classList.contains("mep-edit") && !calque.firstChild
      && win.getComputedStyle(document.querySelector("#gauche")).pointerEvents === "none", "pendant la visite, ce qui modifie est éteint : les calques, Pages, Thème, Enregistrer, Publier, le mode « Éditer »");
    verifie((await enregistre()) === false && localStorage.getItem("mep-brouillon") === brouillon0 && [...sales].sort().join() === sales0 && !demandes.some(d => !/^GET /.test(d)), "rien ne s'écrit : ni le brouillon, ni les pages à enregistrer, ni le fichier chez GitHub");
    verifie(/hier à 09:15/.test(panneau.querySelector(".entete").textContent) && panneau.querySelector('.fil [data-page="' + page + '"].on') && !panneau.querySelector('[data-h="reprendre"]').disabled && panneau.querySelector('[data-h="apres"]').disabled && !panneau.querySelector('[data-h="avant"]').disabled,
      "le volet de droite dit ce qui diffère de maintenant, et propose de reprendre ou de revenir");
    pastille.querySelector('[data-h="retour"]').click();
    await attends(() => !jadis && pleine() && doc.documentElement.classList.contains("mep-edit"), "le retour à maintenant");
    verifie(mode === "edit" && !trouve(sT) && !document.body.classList.contains("jadis") && pastille.hidden && !document.querySelector("#enregistrer").disabled && !document.querySelector('#mode [data-v="edit"]').disabled && localStorage.getItem("mep-brouillon") === brouillon0 && [...sales].sort().join() === sales0,
      "« Revenir à maintenant » : la page d'aujourd'hui, sans le texte d'hier, et l'appli se rallume");
    document.querySelector("#historique").click();
    await attends(() => dlg.querySelectorAll(".hv").length === 2, "la liste, une deuxième fois");
    ligne(0).querySelector('[data-a="voir"]').click();
    await attends(() => jadis && pleine() && trouve(sT), "l'enregistrement d'hier, une deuxième fois");
    panneau.querySelector('[data-h="reprendre"]').click();
    verifie(dlg.hasAttribute("open") && dlg.querySelector('.choix-reprise [data-g="ici"]').checked && !dlg.querySelector("[data-ok]").disabled && /Que faut-il reprendre/.test(dlg.textContent), "« Reprendre… » demande quoi reprendre : la page ouverte est cochée");
    dlg.querySelector("[data-ok]").click();
    await attends(() => !jadis && pleine() && trouve(sT) && doc.documentElement.classList.contains("mep-edit"), "la page reprise");
    const mot = document.querySelector("#mot"), rm = mot.getBoundingClientRect();
    verifie(reprises.length === 1 && P.aj.some(a => cleAjout(a) === sT) && sales.has(cle()) && mode === "edit" && !mot.hidden && /reprise : la page « .* »\. « Enregistrer » la garde/.test(mot.textContent) && rm.width > 200 && rm.left >= rs.left && rm.right <= rs.right && rm.bottom <= rs.bottom,
      "la page reprend son état d'hier, comme une modification à enregistrer ; un mot le dit au bas de la page (" + Math.round(rm.width) + " px)");
    document.querySelector("#historique").click();
    await attends(() => dlg.querySelector(".avis [data-sans-reprise]"), "la fenêtre rappelle la reprise");
    dlg.querySelector(".avis [data-sans-reprise]").click();
    await attends(() => !reprises.length && pleine() && !trouve(sT), "la reprise annulée");
    verifie(!dlg.hasAttribute("open") && !P.aj.some(a => cleAjout(a) === sT) && localStorage.getItem("mep-brouillon") === brouillon0 && [...sales].sort().join() === sales0, "« Annuler la reprise » : tout redevient comme juste avant, au brouillon près");
    bilan.historique = commits.length + " enregistrements, " + demandes.length + " lectures";
  } finally { window.fetch = vraiFetch; window.confirm = vraiConfirm; if (MAC) { synchro.histoire = ici22; histoire = null; } if (noms0 === null) localStorage.removeItem("mep-versions"); else localStorage.setItem("mep-versions", noms0); }
}
// 23. les règles, les repères posés à la main et la grille de colonnes : des aides de travail gardées sur cet ordinateur, jamais dans le site
{
  const rg0 = localStorage.getItem("mep-regles"), etat0 = JSON.stringify(RG), vraiConfirm = window.confirm, sales0 = [...sales].sort().join();
  const clavier = (key, plus) => window.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key, bubbles: true, cancelable: true }, plus || {})));
  const appli = (type, x, y, cible, plus) => cible.dispatchEvent(new MouseEvent(type, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, view: window }, plus || {})));
  const dpr = window.devicePixelRatio || 1, pixel = (cv, x, y) => [...cv.getContext("2d").getImageData(Math.round(x * dpr), Math.round(y * dpr), 1, 1).data].slice(0, 3).join();
  const dessine = () => { reglesAJour(); jalonsAJour(); };
  try {
    window.confirm = () => true;
    choisit(null); fermeMenu(); win.scrollTo(0, 0);
    if (RG.on) basculeRegles("on");
    const large0 = vue.clientWidth;
    clavier("R", { shiftKey: true }); dessine();
    let f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect();
    const zero = f.left - s.left - 20 - win.scrollX * zoom;
    verifie(RG.on && document.body.classList.contains("regles") && vue.offsetLeft === 20 && vue.offsetTop === 20 && vue.clientWidth === large0 - 20 && Math.abs(f.left - s.left - 20) < 0.5 && Math.abs(f.top - s.top - 20) < 0.5 && document.querySelector("#regles").classList.contains("on"),
      "Maj+R montre les règles : la page leur laisse 20 px en haut et à gauche (" + [vue.offsetLeft, vue.offsetTop, vue.clientWidth, large0] + ")");
    verifie(getComputedStyle(regleX).display === "block" && regleX.width === Math.round((scene.clientWidth - 20) * dpr) && regleX.height === Math.round(20 * dpr) && /^0 /.test(regleX.dataset.vus) && /^0 /.test(regleY.dataset.vus)
      && pixel(regleX, Math.round(zero), 5) === "87,82,122" && pixel(regleX, Math.round(zero + 100 * zoom) - 3, 5) === "18,16,26",
      "les règles sont dessinées à la finesse de l'écran et graduées depuis le coin de la page (" + JSON.stringify({ dpr, l: [regleX.width, regleX.height], vus: regleX.dataset.vus, pas: regleX.dataset.pas, zero: pixel(regleX, Math.round(zero), 5), fond: pixel(regleX, Math.round(zero + 100 * zoom) - 3, 5) }) + ")");
    // tirer un repère de la règle de gauche
    const n0 = jalons().length, xv = Math.round(f.left + 300 * zoom), yv = Math.round(s.top + 200);
    appli("mousedown", s.left + 8, yv, regleY);
    appli("mousemove", s.left + 60, yv, window); appli("mousemove", xv, yv, window);
    const attendu = Math.round((xv - f.left) / zoom + win.scrollX);
    verifie(jalons().length === n0 + 1 && !bouclier.hidden && bulle && bulle.t === attendu + " px", "tirer de la règle de gauche : un repère vertical naît sous la souris, sa place s'affiche (" + JSON.stringify({ n: jalons().length, bulle, attendu }) + ")");
    appli("mouseup", xv, yv, window); dessine();
    const q = jalonChoisi(), trait = document.querySelector("#jalons .jalon.v.on");
    verifie(q && q.axe === "v" && q.x === attendu && bouclier.hidden && !bulle && panneau.querySelector(".entete b").textContent === "Repère vertical" && +panneau.querySelector('[data-rgj="sel"]').value === attendu,
      "lâché : le repère est à cette place, choisi, et le volet de droite la donne (" + JSON.stringify(q && { x: q.x, p: q.j.p, a: q.j.a }) + ")");
    verifie(trait && Math.abs(trait.getBoundingClientRect().left + 3 - (f.left + attendu * zoom)) < 0.6 && document.elementFromPoint(Math.round(f.left + attendu * zoom), yv) === trait && JSON.parse(localStorage.getItem("mep-regles")).pages[cle()][appareil].v.length === 1,
      "son trait est dessiné sur la page, la souris peut le prendre, il est gardé sur cet ordinateur (" + (trait && trait.getBoundingClientRect().left) + ")");
    clavier("ArrowRight", { shiftKey: true }); clavier("ArrowRight");
    verifie(jalonChoisi().x === attendu + 11 && +panneau.querySelector('[data-rgj="sel"]').value === attendu + 11, "les flèches du clavier le déplacent (Maj : de 10 en 10)");
    atelier.annuler(); atelier.annuler();
    verifie(jalons().length === n0 + 1 && jalons()[n0].x === attendu, "« Annuler » de l'appli défait un geste sur un repère");
    atelier.annuler(); const parti = jalons().length; atelier.retablir();
    verifie(parti === n0 && jalons().length === n0 + 1 && jalons()[n0].x === attendu, "encore un : le repère s'en va ; « Rétablir » le ramène");
    // un objet glissé près du repère s'y aimante
    choisit(null); NOUVEAUX.rectangle();
    const sR = sel, eR = trouve(sR), rp0 = rectPage(eR), GX = Math.round(rp0.l) + 150, objets = RG.obj;
    if (RG.obj) basculeRegles("obj");            // seuls les repères attirent : le résultat ne dépend pas de ce que la page a autour
    choisit(null); poseJalon("v", GX); jalonSel = null; peint();
    const glisseRect = dx => { const r = eR.getBoundingClientRect(); souris("mousedown", r.left + 40, r.top + 30, eR); souris("mousemove", r.left + 40 + dx / 2, r.top + 30, eR); souris("mousemove", r.left + 40 + dx, r.top + 30, eR); const t = guides.map(g => g.x); souris("mouseup", r.left + 40 + dx, r.top + 30, eR); return t; };
    const t1 = glisseRect(146), colle = rectPage(eR).l;
    verifie(Math.abs(colle - GX) < 0.6 && t1.includes(GX), "un objet glissé à 4 px du repère s'y aimante, un trait rose le montre (" + JSON.stringify({ colle, GX, t1 }) + ")");
    atelier.annuler(); basculeRegles("rep");
    const t2 = glisseRect(146), libre = rectPage(eR).l;
    verifie(Math.abs(libre - (rp0.l + 146)) < 0.6 && !t2.length, "aimant aux repères coupé : l'objet reste où la souris le pose (" + JSON.stringify({ libre, depart: rp0.l }) + ")");
    atelier.annuler(); basculeRegles("rep"); if (objets) basculeRegles("obj");
    // la grille de colonnes
    clavier("G", { shiftKey: true }); dessine();
    const cols = window.colonnes(), bandes = document.querySelectorAll("#jalons .colonne");      // window. : plus haut, cet essai a déjà un « colonnes » à lui
    f = frame.getBoundingClientRect();
    verifie(grille().on && cols.length === grille().n && bandes.length === cols.length && Math.abs(bandes[0].getBoundingClientRect().left - (f.left + (cols[0].l - win.scrollX) * zoom)) < 0.6 && Math.abs(bandes[0].getBoundingClientRect().width - (cols[0].r - cols[0].l) * zoom) < 0.6,
      "Maj+G montre la grille de colonnes par-dessus la page (" + cols.length + " colonnes, la première à " + Math.round(cols[0].l) + " px)");
    clavier("G", { shiftKey: true }); dessine();
    verifie(!grille().on && !document.querySelector("#jalons .colonne"), "Maj+G la cache");
    // prendre un repère à la souris, le sortir de la page
    const tr2 = [...document.querySelectorAll("#jalons .jalon.v")].find(d => +d.dataset.x === GX), xg = Math.round(f.left + GX * zoom);
    appli("mousedown", xg, yv, tr2);
    appli("mousemove", xg - 30, yv, window); appli("mousemove", s.left + 6, yv, window);
    verifie(bulle && /retire le repère/.test(bulle.t), "glissé sur la règle : l'appli annonce qu'il sera retiré");
    appli("mouseup", s.left + 6, yv, window); dessine();
    verifie(!jalons().some(j => j.x === GX) && jalons().length === n0 + 1, "lâché hors de la page : il est retiré");
    effaceJalons(); dessine();
    verifie(!listeJalons(cle()).v.length && !listeJalons(cle()).h.length && !document.querySelector("#jalons .jalon"), "« Effacer les repères de cette page » les retire tous");
    // rien de tout cela dans le site
    P.aj.splice(P.aj.indexOf(ajoutDe(sR)), 1); delete P.el[sR]; choisit(null); rendu(); valide(); peint();
    verifie(!/jalon|regle/.test(JSON.stringify(store.pages)) && !doc.querySelector(".jalon,.colonne") && [...sales].sort().join() === sales0, "rien des règles ni des repères n'entre dans la page ni dans ce qui s'enregistre");
    // la barre du haut tient dans la fenêtre
    const elems = [...document.querySelector("#barre").children].filter(e => getComputedStyle(e).display !== "none").map(e => e.getBoundingClientRect());
    const pictos = [...document.querySelectorAll("#appareil button, #etat-survol button")].every(b => b.querySelector("svg").getBoundingClientRect().width === 18 && !b.textContent.trim() && b.title.startsWith(b.getAttribute("aria-label")));
    verifie(elems.every((r, i) => !i || r.left >= elems[i - 1].right - 0.5) && elems[elems.length - 1].right <= innerWidth && pictos && document.querySelector("#zoom").getBoundingClientRect().width === 80,
      "la barre du haut tient sur une ligne dans la fenêtre de l'appli (" + innerWidth + " px, " + (pictos ? "pictogrammes" : "mots") + ")");
    clavier("R", { shiftKey: true }); dessine();
    verifie(!RG.on && !document.body.classList.contains("regles") && vue.offsetLeft === 0 && vue.clientWidth === large0 && getComputedStyle(regleX).display === "none", "Maj+R cache les règles : la page reprend toute sa place");
    bilan.regles = regleX.dataset.vus.split(" ").length + " graduations (" + regleX.dataset.pas + "), écran ×" + dpr + ", repère à " + attendu + " px, " + cols.length + " colonnes";
  } finally {
    window.confirm = vraiConfirm;
    Object.keys(RG).forEach(k => delete RG[k]); Object.assign(RG, JSON.parse(etat0));
    if (rg0 === null) localStorage.removeItem("mep-regles"); else localStorage.setItem("mep-regles", rg0);
    jalonSel = null; pileJ = []; avenirJ = []; dernierJ = photoJalons(); habilleRegles(); peint();
  }
}
// 24. les volets et les fonds : calques qui se replient, réglages rangés sous des icônes, catalogue dépliant, images et vidéos de fond
{
  const opt0 = localStorage.getItem("mep-options"), OPT0 = JSON.stringify(OPT);
  try {
    if (page !== "index.html") {        // de retour sur l'accueil
      const sp = document.querySelector("#page"); sp.value = "index.html"; sp.dispatchEvent(new Event("change", { bubbles: true }));
      await attends(() => page === "index.html" && doc && doc.readyState === "complete" && doc.querySelector("#mep-css") && !doc.querySelector("#mep-page") && doc.querySelector("h1"), "l'accueil rouvert dans le cadre");
      await new Promise(f => setTimeout(f, 500));
    }
    regleOption("repli", 1); regleOption("volet", ""); regleOption("familles", {}); peintAjouter(); choisit(null);
    const sales24 = [...sales].sort().join();
    // les calques
    const ouvertes = () => [...document.querySelectorAll('#calques .lg.tete[data-o="1"]')].map(l => lignes[+l.dataset.i]);
    const teteDe = e => tetes().find(s => s.contains(e));
    const clicPage = (e, plus) => { e.scrollIntoView({ block: "center" }); const q = e.getBoundingClientRect(); souris("mousedown", q.left + 5, q.top + 5, e, plus); souris("mouseup", q.left + 5, q.top + 5, e, plus); };
    document.querySelector("#calques [data-replie-tout]").click();
    const nTetes = document.querySelectorAll("#calques .lg.tete").length;
    verifie(!ouvertes().length && nTetes > 5 && !document.querySelector("#calques .lg:not(.tete)"), "« Tout replier » ne laisse dans les calques que la liste des sections (" + nTetes + ")");
    const T1 = doc.querySelector("h1"), T2 = [...doc.querySelectorAll("main h2")].find(e => teteDe(e) && teteDe(e) !== teteDe(T1) && estObjet(e) && texteDirect(e) && e.getBoundingClientRect().width > 40);
    clicPage(T1);
    verifie(sel === selecteur(T1) && ouvertes().length === 1 && ouvertes()[0] === teteDe(T1) && document.querySelector("#calques .lg.on"), "un titre choisi sur la page ouvre sa section dans les calques, et elle seule");
    clicPage(T2);
    verifie(sel === selecteur(T2) && ouvertes().length === 1 && ouvertes()[0] === teteDe(T2), "un titre choisi dans une autre section : la première se replie, la nouvelle s'ouvre");
    clicPage(T1, { shiftKey: true });
    verifie(sels.length === 2 && ouvertes().length === 2, "Maj-clic sur le premier titre : les deux sections restent ouvertes");
    verifie(genreVu === "plusieurs" && panneau.querySelector(".rubriques button.on").dataset.rub === "place" && panneau.querySelector('[data-act="aligne"]').offsetParent, "plusieurs objets choisis : le volet de droite s'ouvre sur « Place », où l'on range ensemble");
    choisit(null);
    const S3 = tetes().find(s => s !== teteDe(T1) && s !== teteDe(T2) && enfants(s).length && lignes.includes(s));
    document.querySelector(`#calques .lg[data-i="${lignes.indexOf(S3)}"] [data-plie]`).click();
    verifie(ouvertes().includes(S3) && ouvertes().length === 3, "rien de choisi : la liste ne bouge pas ; la flèche d'une section l'ouvre");
    clicPage(T2);
    verifie(ouvertes().length === 2 && ouvertes().includes(S3) && ouvertes().includes(teteDe(T2)), "la sélection suivante replie ce que la précédente avait ouvert ; la section ouverte à la main reste");
    // les rubriques du volet de droite
    const rubOn = () => [...panneau.querySelectorAll(".rubriques button.on")].map(b => b.dataset.rub).join();
    const vus = () => [...panneau.querySelectorAll(".grp[data-r]")].filter(g => g.offsetParent).map(g => g.dataset.g).join();
    const rub = r => panneau.querySelector(`.rubriques [data-rub="${r}"]`).click();
    verifie(panneau.classList.contains("par-rubrique") && rubOn() === "texte" && vus() === "texte" && panneau.querySelectorAll(".rubriques button").length >= 8, "un titre choisi : ses réglages sont rangés sous des icônes, « Texte » ouverte et seule affichée (" + vus() + ")");
    rub("place");
    verifie(rubOn() === "place" && vus() === "place" && panneau.querySelector('input[type=number][data-k="g.rot"]').offsetParent && !panneau.querySelector('[data-k="c.font"]').offsetParent, "l'icône « Place » montre la place et la taille, et range le reste (" + vus() + ")");
    texte(T2);
    verifie(enTexte === T2 && rubOn() === "texte" && panneau.querySelector(".riche") && panneau.querySelector(".riche").offsetParent, "quand on se met à écrire, « Texte » s'ouvre, avec la mise en forme du passage");
    finTexte();
    verifie(!enTexte && rubOn() === "place" && vus() === "place", "l'écriture finie, le volet revient à la rubrique d'avant (" + rubOn() + ")");
    rub("tout");
    verifie(OPT.volet === "tout" && rubOn() === "tout" && !panneau.classList.contains("par-rubrique") && [...panneau.querySelectorAll(".grp[data-r]")].every(g => g.offsetParent), "« Tout » remet la liste entière des réglages");
    panneau.scrollTop = 400;
    {
      const b = panneau.querySelector(".rubriques").getBoundingClientRect(), q = panneau.getBoundingClientRect();
      verifie(panneau.scrollTop > 100 && Math.abs(b.top - q.top) < 2, "les icônes restent en haut du volet quand on le fait défiler (" + Math.round(b.top - q.top) + " px)");
    }
    rub("texte");
    verifie(!OPT.volet && panneau.classList.contains("par-rubrique") && rubOn() === "texte" && vus() === "texte", "une icône de rubrique fait revenir au rangement par rubrique");
    // le catalogue « Ajouter »
    document.querySelector('#onglets [data-v="ajouter"]').click();
    const fam = n => voletAjouter.querySelector(`section[data-fam="${n}"]`), familles = [...voletAjouter.querySelectorAll("section:not([hidden])")];
    verifie(familles.length >= 15 && familles.every(s => s.classList.contains("plie")) && ![...voletAjouter.querySelectorAll("[data-n]")].some(b => b.offsetParent), "le catalogue « Ajouter » s'ouvre sur ses familles, repliées (" + familles.length + ")");
    fam("Formes").querySelector("h2").click();
    verifie(!fam("Formes").classList.contains("plie") && fam("Formes").querySelector("[data-n]").offsetParent && OPT.familles.Formes === 1 && !fam("Texte").querySelector("[data-n]").offsetParent, "un clic sur un titre déplie sa famille, et elle seule");
    const cherche = q => { const c = document.querySelector("#cherche"); c.value = q; c.dispatchEvent(new Event("input", { bubbles: true })); };
    cherche("galer");
    verifie(voletAjouter.querySelector('[data-n="galerie"]').offsetParent && !voletAjouter.querySelector('[data-n="rectangle"]').offsetParent, "chercher montre ce qui correspond, même dans une famille repliée");
    cherche("");
    fam("Formes").querySelector("h2").click();
    verifie(fam("Formes").classList.contains("plie") && !fam("Formes").querySelector("[data-n]").offsetParent && !OPT.familles.Formes, "la recherche vidée, un second clic replie la famille");
    document.querySelector('#onglets [data-v="calques"]').click();
    // les images et vidéos de fond (celles de la version « wix »)
    const imF = doc.querySelector("section.h-wide img"), hero = doc.querySelector("section.h-hero");
    if (imF && hero && hero.querySelector("video")) {
      await attends(() => imF.naturalWidth > 0, "l'image de fond chargée");
      const B = imF.closest("section");
      B.scrollIntoView({ block: "center" });
      await new Promise(f => setTimeout(f, 300));
      let b = B.getBoundingClientRect();
      const x0 = b.left + b.width * 0.3, y0 = b.top + b.height / 2;
      souris("mousedown", x0, y0, imF); souris("mouseup", x0, y0, imF);
      calqueAJour();
      const k = document.querySelector("#calque .boite:not(.survol)"), q = k.getBoundingClientRect(), f = frame.getBoundingClientRect();
      b = B.getBoundingClientRect();
      verifie(sel === selecteur(imF) && mediaDeFond(imF) && nomDe(imF) === "Image de fond" && k.classList.contains("coupe") && k.querySelectorAll(".poignee").length === 1
        && Math.abs(q.left - (f.left + b.left * zoom)) < 2.5 && Math.abs(q.top - (f.top + b.top * zoom)) < 2.5 && Math.abs(q.width - b.width * zoom) < 2.5 && Math.abs(q.height - b.height * zoom) < 2.5,
        "une image fixée à l'écran se choisit d'un clic : son cadre, en tirets, entoure la bande où on la voit et n'a qu'une poignée, celle de la hauteur de la bande (" + [q.left - f.left, q.top - f.top, q.width, q.height].map(Math.round) + " pour " + [b.left * zoom, b.top * zoom, b.width * zoom, b.height * zoom].map(Math.round) + ")");
      verifie(rubOn() === "contenu" && vus() === "image" && panneau.querySelector('[data-act="photo"]').offsetParent, "le volet s'ouvre sur « Image » : changer l'image, la cadrer");
      const geo0 = JSON.stringify(geoDe(sel) || {});
      souris("mousedown", x0, y0, imF); souris("mousemove", x0 + 20, y0 + 15, imF); souris("mousemove", x0 + 40, y0 + 30, imF); souris("mouseup", x0 + 40, y0 + 30, imF);
      const c24 = (P.el[sel] || {}).c || {};
      verifie(c24.posx <= 50 && c24.posy <= 50 && c24.posx + c24.posy < 100 && win.getComputedStyle(imF).objectPosition === c24.posx + "% " + c24.posy + "%" && JSON.stringify(geoDe(sel) || {}) === geo0 && win.getComputedStyle(imF).translate === "none",
        "la glisser la recadre dans sa bande, sans la déplacer (" + win.getComputedStyle(imF).objectPosition + ")");
      recule(pile, avenir);
      verifie(win.getComputedStyle(imF).objectPosition === "50% 50%", "annuler rend le cadrage d'avant");
      choisit(hero);
      const bf = panneau.querySelector("[data-fond]");
      verifie(bf && /Vidéo de fond/.test(bf.textContent), "la section du haut de la page choisie : le volet propose son fond, « Vidéo de fond »");
      bf.click();
      verifie(trouve(sel).tagName === "VIDEO" && rubOn() === "contenu" && vus() === "video" && panneau.querySelector('[data-act="video"]').offsetParent, "un clic dessus choisit la vidéo de fond : « Changer la vidéo… » est sous les yeux");
      bilan.fonds = "cadre de l'image de fond " + Math.round(q.width) + "×" + Math.round(q.height) + ", cadrage essayé " + c24.posx + " % ; " + c24.posy + " %";
    }
    choisit(null);
    verifie([...sales].sort().join() === sales24, "rien de plus à enregistrer après ces essais des volets");
    bilan.volets = nTetes + " sections dans les calques, " + familles.length + " familles dans « Ajouter »";
  } finally {
    Object.keys(OPT).forEach(k => delete OPT[k]); Object.assign(OPT, JSON.parse(OPT0));
    if (opt0 === null) localStorage.removeItem("mep-options"); else localStorage.setItem("mep-options", opt0);
    peintAjouter(); choisit(null); peint();
  }
}
// 25. les séparateurs de forme (ceux du site et ceux qu'on pose) et la hauteur des bandes d'image
{
  if (page !== "index.html") {          // de retour sur l'accueil
    const sp = document.querySelector("#page"); sp.value = "index.html"; sp.dispatchEvent(new Event("change", { bubbles: true }));
    await attends(() => page === "index.html" && doc && doc.readyState === "complete" && doc.querySelector("#mep-css") && !doc.querySelector("#mep-page") && doc.querySelector("h1"), "l'accueil rouvert pour les séparateurs");
    await new Promise(f => setTimeout(f, 500));
  }
  choisit(null);
  const n25 = pile.length, sales25 = [...sales].sort().join(), aj25 = P.aj.length, pres25 = (a, b, t) => Math.abs(a - b) <= (t == null ? 1 : t);
  try {
    const hero25 = doc.querySelector("section.h-hero"), S3 = doc.querySelector("main.home>section:nth-of-type(3)"), S4 = doc.querySelector("main.home>section:nth-of-type(4)");
    const u25 = (() => { const i = doc.createElement("i"); i.style.cssText = "position:absolute;visibility:hidden;height:0;width:calc(1000 * var(--u))"; doc.body.appendChild(i); const u = i.getBoundingClientRect().width / 1000; i.remove(); return u; })();
    const css25 = () => doc.querySelector("#mep-css").textContent;
    const amene25 = e => { const q = e.getBoundingClientRect(); win.scrollTo({ top: Math.max(0, win.scrollY + q.top + q.height / 2 - win.innerHeight / 2), behavior: "instant" }); };
    // les séparateurs du site : repérés, réglables, retournés d'un coin à l'autre
    const site25 = sepsDe(hero25).filter(x => estSepSite(x.e));
    verifie(u25 > 0.5 && site25.length === 2 && site25.every(x => cadreSep(x.e)) && site25.some(x => x.bas) && site25.some(x => !x.bas), "la section du haut a ses deux séparateurs du site, un en haut, un en bas");
    const bas25 = site25.find(x => x.bas).e, haut25 = site25.find(x => !x.bas).e, h25 = couchesDe(bas25)[0].getBoundingClientRect().height;
    choisit(bas25, false, true);
    verifie(sel === selecteur(bas25) && ["s.coin", "s.h", "s.couleur", "s.op"].every(k => panneau.querySelector(`[data-k="${k}"]`)), "choisi, un séparateur du site a sa rubrique : coin, hauteur, couleur, opacité");
    ecritSep("h", 300); rendu(); valide();
    verifie(pres25(couchesDe(bas25)[0].getBoundingClientRect().height, 300), "sa hauteur réglée à 300 px se voit sur la page (" + couchesDe(bas25)[0].getBoundingClientRect().height.toFixed(1) + " px, unité du gabarit " + u25.toFixed(3) + ")");
    choisit(haut25, false, true); const coin25 = coinSep(haut25), autre25 = coin25[0] + (coin25[1] === "g" ? "d" : "g");
    ecritSep("coin", autre25); rendu(); valide();
    const ech25 = win.getComputedStyle(couchesDe(haut25)[0]).scale.split(" ").map(Number);
    verifie(coinSep(haut25) === autre25 && ech25[0] === -1 && (ech25.length < 2 || ech25[1] === 1), "changé de coin, il est retourné de gauche à droite (" + coin25 + " puis " + coinSep(haut25) + ", échelle " + ech25.join(" ") + ")");
    // un séparateur posé : place, niveau, tracé, poignée
    ajouteSeparateur("vague", { bord: "b", hote: S3 });
    const s25 = sel, e25 = () => trouve(s25);
    await new Promise(f => setTimeout(f, 250));
    amene25(e25());
    const q25 = e25().getBoundingClientRect(), z25 = S3.getBoundingClientRect();
    verifie(P.aj.length === aj25 + 1 && e25().parentElement === S3 && e25().querySelectorAll("path").length === 1 && pres25(q25.left, z25.left + S3.clientLeft) && pres25(q25.width, S3.clientWidth) && pres25(q25.bottom, z25.bottom) && pres25(q25.height, Math.min(150, Math.max(24, Math.round(z25.height * 0.3)))),
      "un séparateur « Vagues » posé en bas d'une section : d'un bord à l'autre, collé en bas (" + [q25.left, q25.width, q25.height].map(Math.round).join(", ") + ")");
    const st25 = sondeStructure(S3);
    verifie(geo().z === 2 && win.getComputedStyle(e25()).zIndex === "2" && !css25().includes("isolation:isolate") && st25[2].vus > 0 && st25[2].dessous === 0 && !S3.style.isolation && !doc.querySelector("mep-t"),
      "l'appli lui choisit le niveau 2 : aucun contenu de la section ne passe derrière (" + st25[2].vus + " contenus sondés), et la sonde ne laisse rien dans la page");
    let peint25 = 0, vide25 = 0;
    for (let j = 1; j < 10; j++) for (let i = 1; i < 12; i++) { const x = q25.left + q25.width * i / 12, y = q25.top + q25.height * j / 10; if (y < 2 || y > win.innerHeight - 2) continue; if (doc.elementsFromPoint(x, y).some(t => e25().contains(t))) peint25++; else vide25++; }
    verifie(peint25 > 5 && vide25 > 5 && win.getComputedStyle(e25()).pointerEvents === "none", "seul son tracé prend la souris, pas le vide de son cadre (" + peint25 + " points sur le tracé, " + vide25 + " à côté)");
    verifie(document.querySelectorAll("#calque i.poignee").length === 1, "son cadre n'a qu'une poignée, celle de sa hauteur");
    const traces25 = Object.keys(SEPARATEURS).map(f => { ajout().data.forme = f; rendu(); return e25().querySelector("path").getAttribute("d") || ""; });
    verifie(traces25.length === 14 && traces25.every(d => d.length > 20) && new Set(traces25).size === 14, "ses 14 formes se tracent, toutes différentes");
    ajout().data.forme = "vague"; rendu(); valide();
    ecrire("g.z", -1); rendu(); valide();
    verifie(win.getComputedStyle(e25()).zIndex === "-1" && win.getComputedStyle(S3).isolation === "isolate", "niveau −1 à la main : la section garde son empilement pour elle, le séparateur passe derrière tout son contenu");
    ecrire("g.z", undefined); rendu(); valide();
    verifie(geo().z === 2 && win.getComputedStyle(S3).isolation !== "isolate", "la case « Niveau » vidée, l'appli lui rend le niveau 2");
    FAITS_SEP.sepAutre();
    await new Promise(f => setTimeout(f, 250));
    const d25 = trouve(sel), qd25 = d25.getBoundingClientRect(), zd25 = S3.getBoundingClientRect();
    verifie(P.aj.length === aj25 + 2 && sel !== s25 && !ajout().data.bord && pres25(qd25.top, zd25.top + S3.clientTop) && pres25(qd25.width, S3.clientWidth), "« Le même sur l'autre bord » en pose un second, collé en haut de la même section");
    // la hauteur d'une bande d'image
    let apres25 = S4.nextElementSibling; while (apres25 && (apres25.tagName === "MEP-A" || !apres25.offsetHeight)) apres25 = apres25.nextElementSibling;      // la section visible qui suit la bande
    const hautPage25 = e => e.getBoundingClientRect().top + win.scrollY, hb25 = S4.getBoundingClientRect().height, suite25 = hautPage25(apres25);
    poseHauteurBande(S4, 520); rendu(); valide();
    const hb26 = S4.getBoundingClientRect().height;
    verifie(pres25(hb26, 520, 1.5) && pres25(hautPage25(apres25) - suite25, hb26 - hb25, 1.5), "la bande d'image réglée à 520 : elle prend cette hauteur et la suite de la page se décale d'autant (" + hb25.toFixed(0) + " puis " + hb26.toFixed(0) + " px, suite décalée de " + (hautPage25(apres25) - suite25).toFixed(0) + ")");
    bilan.separateurs = "du site : " + coin25 + " retourné en " + autre25 + ", hauteur 300 ; posé : niveau 2, " + peint25 + " points sur le tracé ; bande d'image " + hb25.toFixed(0) + " puis " + hb26.toFixed(0) + " px";
    while (pile.length > n25) recule(pile, avenir);
    choisit(null);
    verifie(P.aj.length === aj25 && pres25(couchesDe(bas25)[0].getBoundingClientRect().height, h25) && coinSep(haut25) === coin25 && pres25(S4.getBoundingClientRect().height, hb25) && [...sales].sort().join() === sales25, "tout annulé : la page est comme avant, rien de plus à enregistrer");
  } finally {
    while (pile.length > n25) recule(pile, avenir);
    choisit(null); peint();
  }
}
// Les gestes sur les cases de valeur (cases.js) : glisser sur une case à chiffre vers le haut ou le bas, double-clic pour la valeur de départ.
{
  const n26 = pile.length, sales26 = [...sales].sort().join();
  try {
    choisit(doc.querySelector("main h2, main h1"));
    await new Promise(f => setTimeout(f, 200));
    const rub26 = panneau.querySelector('.rubriques [data-rub="effets"]'); if (rub26) rub26.click();
    const c26 = () => panneau.querySelector('input[type=number][data-k="c.fil.lum"]'), r26 = () => panneau.querySelector('input[type=range][data-k="c.fil.lum"]');
    verifie(c26() && r26() && c26().getBoundingClientRect().width > 20 && c26().value === "" && r26().value === "100", "la case « Luminosité » et son curseur, au départ : case vide, curseur à 100");
    const x26 = c26().getBoundingClientRect().left + 12, y26 = c26().getBoundingClientRect().top + 8;
    const pt26 = (type, y, plus) => c26().dispatchEvent(new PointerEvent(type, Object.assign({ bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "mouse", button: 0, buttons: type === "pointerup" ? 0 : 1, clientX: x26, clientY: y }, plus || {})));
    pt26("pointerdown", y26); for (let k = 1; k <= 10; k++) pt26("pointermove", y26 - 4 * k);
    const pendant26 = document.documentElement.classList.contains("glisse-case");
    pt26("pointerup", y26 - 40);
    verifie(c26().value === "120" && lire("c.fil.lum") === 120 && r26().value === "120" && pendant26 && !document.documentElement.classList.contains("glisse-case") && pile.length === n26 + 1, "glisser de 40 px vers le haut sur la case : 120, le curseur suit, un seul pas dans « Annuler » (case " + c26().value + ", réglage " + lire("c.fil.lum") + ", curseur " + r26().value + ", pas " + (pile.length - n26) + ")");
    verifie(/brightness\(/.test(win.getComputedStyle(trouve(sel)).filter), "la page montre la luminosité réglée (" + win.getComputedStyle(trouve(sel)).filter + ")");
    pt26("pointerdown", y26); for (let k = 1; k <= 5; k++) pt26("pointermove", y26 + 4 * k, { shiftKey: true }); pt26("pointerup", y26 + 20);
    verifie(lire("c.fil.lum") === 20 && r26().value === "20", "vers le bas avec ⇧ : dix fois plus vite (" + lire("c.fil.lum") + ")");
    pt26("pointerdown", y26); pt26("pointermove", y26 - 3); pt26("pointerup", y26 - 3);
    verifie(lire("c.fil.lum") === 20 && pile.length === n26 + 2, "3 px de tremblement ne sont pas un glissé");
    c26().dispatchEvent(new MouseEvent("dblclick", { bubbles: true, cancelable: true, button: 0, detail: 2, clientX: x26, clientY: y26 }));
    verifie(c26().value === "" && lire("c.fil.lum") === undefined && r26().value === "100" && win.getComputedStyle(trouve(sel)).filter === "none", "double-clic sur la case : la valeur revient au départ, la page n'a plus de filtre");
    pose("c.fil.lum", 150);
    verifie(lire("c.fil.lum") === 150 && r26().value === "150", "une valeur tapée (150)");
    r26().dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0, detail: 2, clientX: r26().getBoundingClientRect().left + 20, clientY: r26().getBoundingClientRect().top + 4 }));
    verifie(c26().value === "" && lire("c.fil.lum") === undefined && r26().value === "100", "double-clic sur le curseur : valeur de départ aussi");
    bilan.cases = "glissé : 120 puis 20, double-clic : départ";
    while (pile.length > n26) recule(pile, avenir);
    choisit(null);
    verifie([...sales].sort().join() === sales26, "tout annulé : rien de plus à enregistrer");
  } finally {
    while (pile.length > n26) recule(pile, avenir);
    choisit(null); peint();
  }
}
// 27. l'explorateur de fichiers : la bibliothèque du site, la recherche, une image posée sur la page, un choix pour un réglage, puis un import complet (ici un faux GitHub, dans la page)
{
  choisit(null);
  const n27 = pile.length, sales27 = [...sales].sort().join(), aj27 = P.aj.length, jeton27 = jeton, gardes27 = ["mep-rangement", "mep-recents", "mep-explorateur"].map(k => [k, localStorage.getItem(k)]);
  const vraiFetch = window.fetch, VraiXhr = window.XMLHttpRequest, racine = "https://api.github.com/repos/" + site.depot, envois = [], arbres = [];
  const X = s => document.querySelector(".xp" + (s ? " " + s : "")), tuiles = () => [...document.querySelectorAll(".xp .xp-t")], arrive = (i, quoi) => attends(() => i().complete && i().naturalWidth > 0, quoi), suppose = n => new Promise(f => setTimeout(f, n));
  window.fetch = async (u, o) => {
    u = String(u); if (u.indexOf(racine) !== 0) return vraiFetch(u, o);
    const chemin = u.slice(racine.length).split("?")[0], rep = (code, corps) => new Response(JSON.stringify(corps), { status: code, headers: { "Content-Type": "application/json" } });
    if (/^\/git\/ref\//.test(chemin)) return rep(200, { object: { sha: "t".repeat(40) } });
    if (chemin === "/git/trees") { arbres.push(JSON.parse(o.body)); return rep(201, { sha: "a".repeat(40) }); }
    if (chemin === "/git/commits" || /^\/git\/(commits|refs)\//.test(chemin)) return rep(200, { sha: "c".repeat(40), tree: { sha: "a".repeat(40) } });
    return rep(404, { message: "Not Found" });
  };
  window.XMLHttpRequest = function () {      // l'envoi d'un fichier, avec sa progression
    const x = { upload: {}, open() {}, setRequestHeader() {}, getResponseHeader: () => null, send(corps) { envois.push(corps.length); setTimeout(() => { if (x.upload.onprogress) x.upload.onprogress({ lengthComputable: true, loaded: 1, total: 1 }); x.status = 201; x.responseText = JSON.stringify({ sha: "b".repeat(39) + envois.length }); x.onload(); }, 5); } };
    return x;
  };
  try {
    document.querySelector("#rail-fichiers").click();
    await attends(() => tuiles().length > 60, "les fichiers du site dans l'explorateur");
    const f27 = document.querySelector('[role="dialog"][aria-label="Fichiers"]').getBoundingClientRect();
    await arrive(() => X(".xp-t img"), "la vignette de la première image").catch(e => { throw new Error(e.message + " (" + (X(".xp-t .xp-v") || {}).outerHTML + ")"); });
    verifie(f27.width > 470 && f27.left >= 0 && f27.right <= innerWidth && getComputedStyle(X()).display === "grid", "« Fichiers » ouvre l'explorateur dans sa fenêtre, avec les vignettes (" + tuiles().length + " fichiers, " + Math.round(f27.width) + "×" + Math.round(f27.height) + ")");
    const cherche = X(".xp-cherche input"); cherche.value = "VOUIVRE"; cherche.dispatchEvent(new Event("input", { bubbles: true }));
    await attends(() => tuiles().length && tuiles().length < 40, "la recherche");
    verifie(tuiles().every(t => xpMedias.media(t.dataset.cl.slice(2)).cherche.includes("vouivre")), "chercher un mot, sans souci de majuscules, ne garde que ce qui s'y rapporte (" + tuiles().length + ")");
    tuiles().find(t => xpMedias.media(t.dataset.cl.slice(2)).sorte === "image").click();
    await arrive(() => X(".xp-fiche img"), "l'aperçu de l'image choisie");
    const r27 = X(".xp-fiche img").naturalWidth / X(".xp-fiche img").naturalHeight;
    // la fenêtre rétrécie, un fichier choisi : la liste garde sa place à côté de la fiche, et la croix de la fiche rend toute la largeur
    const fen27 = document.querySelector('[role="dialog"][aria-label="Fichiers"]'), large27 = fen27.style.width; fen27.style.width = "557px";
    await attends(() => X().classList.contains("etroit"), "la fenêtre étroite");
    const bL = X(".xp-liste").getBoundingClientRect(), bF = X(".xp-fiche").getBoundingClientRect(), bX = X().getBoundingClientRect();
    verifie(bL.width > 300 && bL.height > 120 && Math.abs(bL.left - bX.left) < 2 && Math.abs(bL.right - bF.left) < 2 && Math.abs(bF.right - bX.right) < 2, "dans une fenêtre étroite, la liste et la fiche se partagent toute la largeur (" + Math.round(bL.width) + " + " + Math.round(bF.width) + " px)");
    fen27.style.width = large27; await attends(() => !X().classList.contains("etroit"), "la fenêtre large");
    // deux doigts écartés sur le trackpad : ici, les événements que le moteur de Safari envoie pour ce geste
    const doigts = (e, echelles, fx, fy) => { const r = e.getBoundingClientRect(), dis = (t, k) => { const ev = new Event(t, { bubbles: true, cancelable: true }); Object.defineProperties(ev, { scale: { value: k }, clientX: { value: r.left + r.width * (fx || 0.5) }, clientY: { value: r.top + r.height * (fy || 0.5) } }); e.dispatchEvent(ev); return ev.defaultPrevented; }; dis("gesturestart", 1); const p = echelles.map(k => dis("gesturechange", k)); dis("gestureend", echelles[echelles.length - 1]); return p.every(Boolean); };
    const grossi = e => new DOMMatrix(getComputedStyle(e).transform).a, im27 = X(".xp-grand img");
    const pris = doigts(im27, [1.4, 2, 2.6], 0.3, 0.4), g27 = grossi(im27); doigts(X(".xp-grand img"), [0.5, 0.2]);
    verifie((/Chrome/.test(navigator.userAgent) || "GestureEvent" in window) && pris && Math.abs(g27 - 2.6) < 0.01 && grossi(X(".xp-grand img")) === 1, "écarter deux doigts sur l'aperçu le grossit (" + g27.toFixed(1) + " fois), les rapprocher le remet");
    X(".xp-grand").click(); await arrive(() => X(".xp-scene img"), "l'image en grand");
    const vise = X(".xp-scene img").getBoundingClientRect(), px27 = vise.left + vise.width * 0.7; doigts(X(".xp-scene img"), [1.5, 2.2], 0.7, 0.3); const loin27 = X(".xp-scene img").getBoundingClientRect();
    verifie(Math.abs(loin27.left + loin27.width * 0.7 - px27) < 2 && Math.abs(loin27.width / vise.width - 2.2) < 0.02, "en grand aussi, et ce qui est sous les doigts ne bouge pas");
    X().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    const cote27 = tuiles()[0].getBoundingClientRect().width; doigts(tuiles()[0], [1.3, 1.9]); const cote28 = tuiles()[0].getBoundingClientRect().width; doigts(tuiles()[0], [0.6]);
    verifie(cote28 > cote27 * 1.3, "sur la liste, les vignettes grandissent (de " + Math.round(cote27) + " à " + Math.round(cote28) + " px)");
    X('.xp-fiche [data-f="poser"]').click();
    await attends(() => P.aj.length === aj27 + 1 && trouve(sel).querySelector("img").naturalWidth > 0, "l'image de l'explorateur sur la page");
    verifie(ajout().type === "image" && /^\.\.\/photos\//.test(ajout().data.src) && Math.abs(geo().w / geo().h - r27) < 0.03 && pile.length === n27 + 1, "« Ajouter à la page » pose l'image à ses proportions, en un seul geste (" + Math.round(geo().w) + "×" + Math.round(geo().h) + ")");
    let choix27 = null; choisirVideo(s => { choix27 = s; });
    await attends(() => X() && X().classList.contains("choisir") && tuiles().length, "le choix d'une vidéo");
    verifie(document.querySelector(".xp-voile") && tuiles().every(t => xpMedias.media(t.dataset.cl.slice(2)).sorte === "video"), "un réglage qui demande une vidéo n'en montre que des vidéos, la page attend sous un voile (" + tuiles().length + ")");
    tuiles()[0].click(); await suppose(60); X('[data-f="choisit"]').click();
    await attends(() => choix27, "l'adresse de la vidéo choisie");
    verifie(/^\.\.\/videos\/.+\.(mp4|m4v|mov|webm)$/.test(choix27) && !document.querySelector(".xp-voile") && !X().classList.contains("choisir"), "le choix rend l'adresse, puis la fenêtre redevient l'explorateur");
    // l'aperçu de la fiche se manie comme une vignette : double-clic et barre d'espace l'ouvrent en grand
    const prend27 = async s => { xpOuvre.instance().va(s); await attends(() => tuiles().length && tuiles().every(t => (xpMedias.media(t.dataset.cl.slice(2)) || {}).sorte === s), "les fichiers de la sorte « " + s + " »"); tuiles()[0].click(); await attends(() => X(".xp-fiche .xp-grand"), "l'aperçu, dans la fiche"); };
    const touche27 = (e, k) => { e.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true })); return grand27(); }, clic27 = (e, t, n) => { e.dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, detail: n, view: window })); return grand27(); };
    const grand27 = () => (document.querySelector(".xp .xp-scene video, .xp .xp-scene iframe") || { tagName: X(".xp-vis") ? "RIEN" : "-" }).tagName, sous27 = e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); };
    await prend27("video"); const v27 = X(".xp-fiche video"), suite27 = [clic27(v27, "click", 1)], main27 = document.activeElement === X(".xp-liste");
    suite27.push(touche27(document.activeElement, " "), touche27(X(), " "), touche27(v27, " "), touche27(X(), "Escape"), clic27(v27, "dblclick", 2), touche27(X(), "Escape"));
    X(".xp-agrandir").click(); suite27.push(grand27(), touche27(X(), "Escape"));
    verifie(main27 && suite27.join(" ") === "- VIDEO - VIDEO - VIDEO - VIDEO -", "sur l'aperçu d'une vidéo, la barre d'espace, un double-clic et son bouton l'ouvrent en grand (" + suite27.join(" ") + ")");
    fen27.style.width = "557px"; await attends(() => X().classList.contains("etroit"), "la fenêtre étroite, une vidéo choisie");
    verifie(sous27(X(".xp-agrandir")).closest(".xp-agrandir") && sous27(X('[data-f="refermeFiche"]')).closest('[data-f="refermeFiche"]'), "dans une fenêtre étroite, ce bouton et la croix de la fiche ne se cachent pas");
    fen27.style.width = large27; await attends(() => !X().classList.contains("etroit"), "la fenêtre large, une vidéo choisie");
    await prend27("doc"); X(".xp-fiche .xp-grand").click(); const pdf27 = [grand27()], cadre27 = X(".xp-scene iframe"); clic27(X(".xp-scene"), "click", 2); pdf27.push(grand27(), cadre27 && sous27(cadre27) !== cadre27); await suppose(1000); pdf27.push(cadre27 && sous27(cadre27) === cadre27, touche27(X(), "Escape"));
    verifie(pdf27.join() === "IFRAME,IFRAME,true,true,-", "un pdf s'ouvre en grand, le second clic d'un double-clic ne lui donne pas le clavier, Échap le referme (" + pdf27 + ")");
    xpOuvre.instance().va("tous"); await attends(() => tuiles().length > 60, "tous les fichiers");
    // importer : une grande photo, une image à trous, une vidéo, un fichier refusé
    jeton = "essai";
    const dessine = async (w, h, type, trous) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.fillStyle = "#9781ff"; g.fillRect(trous ? w / 4 : 0, 0, w / 2, h); if (!trous) { g.fillStyle = "#0b0a10"; g.fillRect(w / 2, 0, w / 2, h); } return new Promise(f => c.toBlob(f, type, 0.9)); };
    const film = await (await vraiFetch(choix27)).blob(), i27 = xpOuvre.instance();
    const faux = [new File([await dessine(2400, 1600, "image/jpeg")], "Été à la Bâtie.jpg", { type: "image/jpeg" }), new File([await dessine(640, 640, "image/png", true)], "Découpe.png", { type: "image/png" }), new File([film], "Extrait." + choix27.split(".").pop(), { type: film.type || "video/mp4" }), new File(["<script>alert(1)</script>"], "page.html", { type: "text/html" })];
    const ms = await i27.convertit(faux.map(f => i27.duFichier(f)), "");
    await attends(() => X(".xp-dial"), "le mot sur le fichier refusé");
    const refus27 = X(".xp-dial").textContent; X(".xp-dial .fort").click();
    verifie(ms && ms.length === 3 && /page\.html/.test(refus27) && /\.html ne peuvent pas aller/.test(refus27), "importer quatre fichiers : trois arrivent, la page web est refusée avec sa raison");
    const [photo, trous, video] = ms;
    verifie(["500", "900", "1800"].every(l => photo.tailles[l]) && /^\.\.\/photos\/ajout-ete-a-la-batie-\w+-1800\.jpg$/.test(photo.src) && photo.f.dim.join("×") === "1800×1200" && photo.titre === "Été à la Bâtie", "une photo part en trois tailles, au nom propre, sans perdre son vrai nom (" + photo.nomf + ")");
    const pixel = async m => { const i = new Image(); i.src = m.url; await i.decode(); const c = document.createElement("canvas"); c.width = i.naturalWidth; c.height = i.naturalHeight; c.getContext("2d").drawImage(i, 0, 0); return [...c.getContext("2d").getImageData(2, 2, 1, 1).data]; };
    const p27 = await pixel(trous);
    verifie(/\.(png|webp)$/.test(trous.src) && p27[3] === 0, "une image à trous garde sa transparence (en ." + trous.ext + ")");
    const attente = new Image(); if (video.affiche) { attente.src = video.mini; await attente.decode(); }
    verifie(video.affiche && attente.naturalWidth > 60 && video.f.duree > 0, "une vidéo reçoit son image d'attente et sa durée (" + (video.f.dim || []).join("×") + ", " + video.f.duree + " s)");
    if (MAC) {
      const D = window.ATELIER_DISQUE, photos = (await D.liste("photos")).map(f => f.nom), films = (await D.liste("videos")).map(f => f.nom), arrives = ms.map(m => m.fichiers.every(n => (m.d === "photos" ? photos : films).includes(n)));
      verifie(arrives.every(Boolean) && /Été à la Bâtie/.test(await D.texte("mediatheque.json")), "tout est dans le dossier du site, avec son rangement (" + arrives + ")");
    } else verifie(arbres.length === 1 && envois.length === arbres[0].tree.length - 1 && arbres[0].tree.some(x => x.path === "mediatheque.json" && /Été à la Bâtie/.test(x.content)), "tout part en un seul enregistrement, avec son rangement (" + envois.length + " fichiers envoyés)");
    const posees = P.aj.length; cherche.value = "bâtie"; cherche.dispatchEvent(new Event("input", { bubbles: true }));
    await attends(() => tuiles().length === 1, "la photo importée dans la liste"); tuiles()[0].click(); await suppose(80); X('.xp-fiche [data-f="poser"]').click();
    await attends(() => P.aj.length === posees + 1 && trouve(sel).querySelector("img").naturalWidth > 0, "la photo importée sur la page");
    verifie((MAC ? /\/photos\/ajout-ete/ : /^blob:/).test(trouve(sel).querySelector("img").src) && /^\.\.\/photos\/ajout-ete/.test(ajout().data.src) && !/blob:/.test(JSON.stringify(P)), "une photo importée se voit sur la page avant la mise en ligne, et s'enregistre avec sa vraie adresse");
    X().dispatchEvent(new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    await attends(() => X(".xp-vis img") && X(".xp-vis img").naturalWidth > 0, "la grande vue");
    X().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    verifie(!X(".xp-vis"), "la barre d'espace montre l'image en grand, Échap la referme");
    // la NASA ne laisse copier qu'une adresse écrite autrement (~ en %7E) : le moteur doit garder cette écriture ; et un film trop lourd vient dans la taille d'en dessous. Le reste (le rangement de l'explorateur, enregistré au même moment) passe à côté
    const demandees = [], faux27 = window.fetch;
    window.fetch = async (u, o) => { const adresse = new Request(u).url; if (!/nasa\.gov/.test(adresse)) return faux27(u, o); demandees.push(adresse); return new Response(new Blob([new Uint8Array(60)], { type: /mp4$/.test(u) ? "video/mp4" : "image/jpeg" }), { headers: /medium/.test(u) ? { "Content-Length": "90000000" } : {} }); };
    const nasa = (sorte, titre, fichiers) => xpBanques.rapatrie({ banque: "nasa", sorte, titre, page: "https://images.nasa.gov/details/a", fichiers: fichiers.map(f => "https://images-assets.nasa.gov/" + f) });
    const lune = await nasa("image", "Lune", ["image/a/a~orig.jpg"]), fusee = await nasa("video", "Fusée", ["video/a/a~medium.mp4", "video/a/a~small.mp4"]);
    window.fetch = faux27;
    verifie(demandees.map(u => u.split("/").pop()).join() === "a%7Eorig.jpg,a%7Emedium.mp4,a%7Esmall.mp4" && lune.fichier.name === "Lune.jpg" && fusee.fichier.name === "Fusée.mp4" && fusee.fichier.size === 60 && lune.fiche.credit.banque === "NASA", "une image et un film de la NASA se copient, le film dans la taille qui passe (" + demandees.map(u => u.split("/").pop()).join(", ") + ")");
    document.querySelector('[role="dialog"][aria-label="Fichiers"] > header button').click();
    verifie(!X() && !document.querySelector('[role="dialog"][aria-label="Fichiers"]'), "la croix ferme la fenêtre");
    while (pile.length > n27) recule(pile, avenir);
    choisit(null);
    verifie(P.aj.length === aj27 && [...sales].sort().join() === sales27, "tout annulé : rien de plus à enregistrer sur la page");
  } finally {
    window.fetch = vraiFetch; window.XMLHttpRequest = VraiXhr; jeton = jeton27; xpOuvre.ferme();
    gardes27.forEach(([k, v]) => { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); });
    while (pile.length > n27) recule(pile, avenir);
    choisit(null); peint();
  }
}
// 28. les images de fond : zoom, « Quand la page défile » (reste fixe, suit la page, parallaxe), couleur derrière.
{
  const B28 = doc.querySelector(".h-wide-img"), n28 = pile.length, sales28 = [...sales].sort().join();
  if (B28 && B28.querySelector("img,video")) {
    try {
      const e28 = B28.querySelector("img,video"), S28 = B28.parentElement, pres28 = (a, b, t) => Math.abs(a - b) <= (t || 1.5), r28 = () => [B28.getBoundingClientRect(), S28.getBoundingClientRect()];
      choisit(e28);
      await new Promise(f => setTimeout(f, 200));
      verifie(mediaDeFond(e28) && lire("s.defil") === "fixe" && win.getComputedStyle(B28).position === "fixed" && panneau.querySelector('select[data-k="s.defil"]') && panneau.querySelector('input[type=number][data-k="c.zoom"]'), "une image de fond fixée par le gabarit : le volet propose « Zoom » et « Quand la page défile », réglé sur « Reste fixe »");
      ecrire("c.zoom", 150); rendu(); valide();
      verifie(/^matrix\(1\.5, 0, 0, 1\.5, 0, 0\)$/.test(win.getComputedStyle(e28).transform), "zoom 150 % : l'image est grossie une fois et demie (" + win.getComputedStyle(e28).transform + ")");
      ecrire("s.defil", "suit"); rendu(); valide();
      let [b28, s28] = r28();
      verifie(win.getComputedStyle(B28).position === "absolute" && pres28(b28.top, s28.top) && pres28(b28.height, s28.height) && pres28(b28.width, s28.width) && mediaDeFond(e28), "« Suit la page » : la boîte du fond n'est plus fixée, elle couvre sa bande et l'image reste une image de fond");
      ecrire("s.defil", "para"); rendu(); valide(); peint();
      [b28, s28] = r28();
      verifie(panneau.querySelector('input[data-k="s.defilf"]') && pres28(b28.top - s28.top, -0.2 * s28.height, 2) && pres28(b28.height, 1.4 * s28.height, 2.5), "« Parallaxe » : la case « Force » paraît, le fond dépasse de 20 % en haut et en bas (" + (b28.top - s28.top).toFixed(0) + " px, " + b28.height.toFixed(0) + " pour " + s28.height.toFixed(0) + ")");
      B28.style.setProperty("--mw-p", "1");
      const bas28 = B28.getBoundingClientRect();
      B28.style.removeProperty("--mw-p");
      verifie(pres28(bas28.top - s28.top, 0, 2.5) && pres28(bas28.bottom - s28.bottom, 0.4 * s28.height, 3), "au bout du défilement, le fond est descendu de 20 % de la bande et la couvre encore (" + (bas28.top - s28.top).toFixed(1) + " px du haut)");
      verifie((compile(P.el, P.aj, P.ord, P.sec).anim || []).some(a => a.s === selecteur(B28) && a.d), "le script du site est prévenu qu'il doit suivre le défilement de cette bande");
      // les autres façons de bouger, et les effets qui s'y ajoutent, lus aux deux bouts de la traversée
      const bout28 = p => { B28.style.setProperty("--mw-p", p); const c = win.getComputedStyle(B28), r = { op: +c.opacity, k: parseFloat(c.scale), rot: c.rotate, f: c.filter || c.webkitFilter, tr: c.translate.split(" ").map(parseFloat) }; B28.style.removeProperty("--mw-p"); return r; };
      ecrire("s.defil", "cote"); ecrire("s.defilv", "bg"); rendu(); valide();
      let d28 = bout28("0"), f28 = bout28("1");
      verifie(d28.tr[0] > 0 && d28.tr[1] < 0 && f28.tr[0] < 0 && f28.tr[1] > 0, "« Glisse », en descendant vers la gauche : le fond va de l'un à l'autre (" + d28.tr + " puis " + f28.tr + ")");
      ecrire("s.defil", "vite"); ["zoom:approche", "tourne:droite", "op:arrive", "flou:part", "sat:arrive"].forEach(x => ecrire("s.ef_" + x.split(":")[0] + "_t", x.split(":")[1])); rendu(); valide(); peint();
      d28 = bout28("0"); f28 = bout28("1");
      verifie(d28.tr[1] > 0 && f28.tr[1] < 0 && d28.op === 0 && f28.op === 1 && d28.rot === "-6deg" && f28.rot === "6deg" && d28.k > 1 && f28.k > 1.3 && /saturate\(0\)/.test(d28.f) && /blur\(14px\)/.test(f28.f), "parallaxe inversée, zoom, rotation, fondu, flou et couleurs ensemble (" + JSON.stringify([d28, f28]) + ")");
      verifie(panneau.querySelectorAll('input[type=number][data-k^="s.ef_"]').length === 20 && panneau.querySelector('[data-act="fondVoir"]'), "chaque effet choisi montre ses quatre valeurs, et « Voir » paraît");
      panneau.querySelector('[data-act="fondSansEffet"]').click();
      verifie(win.getComputedStyle(B28).rotate === "none" && lire("s.defil") === "vite", "« Retirer les effets » : le mode reste, les effets s'en vont");
      ecrire("s.defil", "fixe"); rendu(); valide(); peint();
      verifie(win.getComputedStyle(B28).position === "fixed" && !P.el[selecteur(B28)], "« Reste fixe » : comme dans le gabarit, plus rien de noté sur la boîte du fond");
      ecrire("s.derriere", "#112233"); ecrire("c.op", 0.5); rendu(); valide();
      verifie(win.getComputedStyle(S28).backgroundColor === "rgb(17, 34, 51)" && win.getComputedStyle(e28).opacity === "0.5" && lire("s.derriere") === "#112233", "la couleur derrière le fond et son opacité");
      bilan.fondsDefile = "zoom 150 %, suit la page, parallaxe 20 %, glisse, parallaxe inversée, cinq effets ensemble, couleur derrière";
      while (pile.length > n28) recule(pile, avenir);
      choisit(null);
      verifie(win.getComputedStyle(B28).position === "fixed" && win.getComputedStyle(e28).transform === "none" && [...sales].sort().join() === sales28, "tout annulé : la bande est comme avant, rien de plus à enregistrer");
    } finally {
      while (pile.length > n28) recule(pile, avenir);
      choisit(null); peint();
    }
  }
}
// 29. ce que le gabarit dessine : le volet montre ses valeurs, les change en partant d'elles, et les enlève vraiment.
{
  const F29 = doc.querySelector(".h-frame.f2"), n29 = pile.length, sales29 = [...sales].sort().join(), P29 = JSON.stringify(P);
  if (F29) {
    try {
      const case29 = k => panneau.querySelector('input[type=number][data-k="' + k + '"]'), cs29 = (e, q) => win.getComputedStyle(e, q || null);
      const traits29 = e => ["Top", "Right", "Bottom", "Left"].map(N => cs29(e)["border" + N + "Width"]).join(" ");
      choisit(F29);
      const s29 = sel, css29 = doc.querySelector("#mep-css").textContent;
      verifie(traits29(F29) === "1px 1px 1px 1px" && case29("c.bd.e") && case29("c.bd.e").value === "" && case29("c.bd.e").placeholder === "1" && lire("c.bd.e") == null && !P.el[s29], "le cadre de « Nos projets » vient du gabarit : la case « Épaisseur » montre 1 en gris, sans réglage (" + traits29(F29) + ", « " + (case29("c.bd.e") || {}).placeholder + " »)");
      verifie(JSON.stringify(P) === P29 && pile.length === n29 && doc.querySelector("#mep-css").textContent === css29, "lire les valeurs du gabarit ne change ni les réglages, ni la page, ni « Annuler »");
      ecrire("c.bd.e", 0); rendu(); valide();
      verifie(traits29(F29) === "0px 0px 0px 0px" && lire("c.bd.e") === 0 && /^#ffffff/i.test(lire("c.bd.c") || ""), "épaisseur 0 : le cadre du gabarit disparaît, sa couleur est gardée dans le réglage (" + traits29(F29) + ")");
      ecrire("c.bd.e", 3); rendu(); valide();
      verifie(traits29(F29) === "3px 3px 3px 3px" && cs29(F29).borderTopStyle === "solid" && /rgba\(255, 255, 255, 0\.72\d*\)/.test(cs29(F29).borderTopColor), "épaisseur 3 : le même cadre, plus épais (" + cs29(F29).borderTopColor + ")");
      ecrire("c.bd.e", undefined); rendu(); valide(); peint();
      verifie(traits29(F29) === "1px 1px 1px 1px" && lire("c.bd.e") === 1 && case29("c.bd.e").value === "1", "case vidée : retour à l'épaisseur du gabarit, montrée dans la case");
      const b29 = panneau.querySelector('[data-act="dorigine"][data-v="bd"]');
      verifie(b29 && !b29.disabled, "« ↺ Bordure du gabarit » est proposé");
      b29.click();
      verifie(!(P.el[s29] && P.el[s29].c && P.el[s29].c.bd) && traits29(F29) === "1px 1px 1px 1px" && case29("c.bd.e").value === "" && case29("c.bd.e").placeholder === "1", "« ↺ Bordure du gabarit » : plus de réglage, le cadre du gabarit est là");
      const t29 = doc.querySelector(".h-hero h1, main h1, h1");
      if (t29) {
        choisit(t29);
        const fs29 = Math.round(parseFloat(cs29(t29).fontSize)), c29 = panneau.querySelector('input[type=color][data-k="c.color"]');
        verifie(case29("g.fs") && case29("g.fs").placeholder === String(fs29) && c29 && (c29.dataset.or || "").slice(0, 7).toLowerCase() === enHex(cs29(t29).color).slice(0, 7).toLowerCase() && !panneau.querySelector('.grp[data-g="decors"]'), "un titre : sa taille et sa couleur d'origine dans le volet, pas de décor inventé (" + fs29 + " px, « " + (case29("g.fs") || {}).placeholder + " »)");
      }
      const i29 = [...doc.querySelectorAll("main img")].find(e => /saturate\(0\.9\)/.test(cs29(e).filter));
      if (i29) {
        choisit(i29);
        verifie(case29("c.fil.sat") && case29("c.fil.sat").placeholder === "90", "une image que le gabarit désature : « Saturation » montre 90 en gris");
        ecrire("c.fil.sat", 100); rendu(); valide();
        verifie(cs29(i29).filter === "none", "saturation remise à 100 : le filtre du gabarit s'en va (" + cs29(i29).filter + ")");
      }
      const p29 = [...doc.querySelectorAll(".h-bullets a")].find(e => { const q = cs29(e, "::before"); return q.display !== "none" && !/^(none|normal|)$/.test(q.content || ""); });
      if (p29) {
        choisit(p29);
        verifie(panneau.querySelector('.grp[data-g="decors"]') && panneau.querySelector('input[data-k="c.av.hide"]'), "un lien à puce : le volet propose « Décors du gabarit »");
        ecrire("c.av.hide", true); rendu(); valide();
        verifie(cs29(p29, "::before").display === "none", "« Masquer ce décor » : la puce du gabarit n'est plus dessinée");
      }
      const h29 = doc.querySelector("section.h-hero");
      if (h29 && enHex(cs29(h29).backgroundColor) && !/00$/.test(enHex(cs29(h29).backgroundColor).slice(7) || "ff")) {
        choisit(h29);
        const f29 = panneau.querySelector('[data-act="sansfond"]');
        verifie(!!f29, "une section à fond de couleur : « Retirer le fond du gabarit » est proposé");
        f29.click();
        verifie(/^rgba\(0, 0, 0, 0\)$|^transparent$/.test(cs29(h29).backgroundColor), "« Retirer le fond du gabarit » : la section n'a plus de fond (" + cs29(h29).backgroundColor + ")");
      }
      const e29 = doc.querySelector(".h-star-svg"), joue29 = e29 && e29.getAnimations && e29.getAnimations().some(a => a.playState === "running");
      if (joue29) {                   // seulement là où les animations jouent (pas sur un Mac qui demande moins de mouvement)
        choisit(e29);
        verifie(origineDe(sel) && origineDe(sel).anim === "twinkle" && !origineDe(sel).fil && panneau.querySelector('input[data-k="c.sansanim"]'), "une étoile que le gabarit fait scintiller : aucune valeur de départ pour son filtre, qui varie sans cesse, et « Arrêter l'animation du gabarit » est proposé");
        ecrire("c.sansanim", true); rendu(); valide();
        verifie(cs29(e29).animationName === "none", "« Arrêter l'animation du gabarit » : l'étoile ne scintille plus");
      }
      if (t29) {                      // la page bouge juste après le choix (un bloc qui se révèle) : le volet suit de lui-même
        choisit(null); choisit(t29);
        const avant29 = JSON.stringify(P), pas29 = pile.length;
        t29.style.opacity = "0.4";
        await new Promise(f => setTimeout(f, 800));
        const o29 = case29("c.op") && case29("c.op").placeholder;
        t29.style.opacity = "";
        verifie(o29 === "0.4" && JSON.stringify(P) === avant29 && pile.length === pas29, "la page change juste après le choix : la case « Opacité » se met à jour toute seule, sans réglage ni pas dans « Annuler » (« " + o29 + " »)");
      }
      bilan.origine = "cadre " + traits29(F29).split(" ")[0] + (i29 ? ", filtre" : "") + (p29 ? ", décor" : "") + (h29 ? ", fond" : "") + (joue29 ? ", animation" : "") + (t29 ? ", relecture" : "");
      while (pile.length > n29) recule(pile, avenir);
      choisit(null);
      verifie(JSON.stringify(P) === P29 && traits29(F29) === "1px 1px 1px 1px" && [...sales].sort().join() === sales29, "tout annulé : le gabarit dessine comme avant, rien de plus à enregistrer");
    } finally {
      while (pile.length > n29) recule(pile, avenir);
      choisit(null); peint();
    }
  }
}
// 30. le plan du site et ses menus ; les fenêtres surgissantes dupliquées, supprimées, avec un voile en dégradé ou en image, des jours et un départ.
{
  const pages30 = JSON.stringify(store.pages), sales30 = new Set(sales), n30 = pile.length, lit30 = q => [].map.call(doc.querySelectorAll(q), a => a.getAttribute("href"));
  const tape30 = (i, v) => { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  const glisse30 = (e, x0, y0, pas) => {      // un geste à la souris, comme WebKit l'envoie : appui, mouvements, relâchement
    const dis = (t, x, y, c) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: t === "pointerup" ? 0 : 1, pointerId: 1, isPrimary: true, pointerType: "mouse" }));
    dis("pointerdown", x0, y0, e); pas.forEach(([x, y]) => dis("pointermove", x, y, document.elementFromPoint(x, y) || document.body)); const [x, y] = pas[pas.length - 1]; dis("pointerup", x, y, document.elementFromPoint(x, y) || document.body);
  };
  try {
    if (doc.querySelector("nav.nav-box")) {
      await fenetrePages();
      const R30 = racinePages, l30 = f => [...R30.querySelectorAll(".pgs-liste .pgs-l")].find(l => l.dataset.f === f), F30 = R30.closest(".flot"), menu30 = () => lit30("nav.nav-box a");
      verifie(l30("contact.html") && R30.querySelectorAll(".pgs-l.n1").length >= 5 && l30("contact.html").getBoundingClientRect().left < R30.querySelector(".pgs-l.n1").getBoundingClientRect().left - 15, "« Pages » : les sous-pages sont en décalé sous leur page (" + R30.querySelectorAll(".pgs-l.n1").length + ")");
      const b30 = F30.getBoundingClientRect(), barre30 = F30.querySelector(".flot-barre");
      glisse30(barre30, b30.left + 80, b30.top + 14, [[b30.left - 20, b30.top + 60], [b30.left - 120, b30.top + 74]]);
      const c30 = F30.getBoundingClientRect();
      verifie(Math.abs(c30.left - b30.left + 200) < 2 && Math.abs(c30.top - b30.top - 60) < 2 && !document.querySelector(".flot-ecran"), "la fenêtre se déplace par sa barre, par-dessus la page (" + Math.round(c30.left - b30.left) + ", " + Math.round(c30.top - b30.top) + ")");
      const m0 = menu30();
      l30("contact.html").querySelector('[data-a="oeil"]').click();
      verifie(m0.includes("contact.html") && !menu30().includes("contact.html") && l30("contact.html").classList.contains("hors"), "l'œil d'une ligne : la page quitte le menu du site et reste dans la liste");
      l30("contact.html").querySelector('[data-a="oeil"]').click();
      const p30 = l30("contact.html").querySelector(".pgs-prise").getBoundingClientRect(), v30 = l30("quisommesnous.html");
      verifie(menu30().join() === m0.join() && !!v30, "l'œil encore : le menu est comme avant");
      const q30 = v30.getBoundingClientRect();
      glisse30(l30("contact.html").querySelector(".pgs-prise"), p30.left + 5, p30.top + 8, [[p30.left + 8, p30.top - 4], [q30.left + 90, q30.bottom - 6], [q30.left + 92, q30.bottom - 5]]);
      const pl30 = planSite().find(x => x.f === "quisommesnous.html");
      verifie(pl30.sous && pl30.sous[0].f === "contact.html" && doc.querySelector('nav.nav-box a[href="contact.html"]').closest("ul").closest("li").querySelector("a").getAttribute("href") === "quisommesnous.html", "« Contact » glissée sous « Qui sommes nous », vers la droite : elle en devient une sous-page, dans la liste et dans le menu du site");
      agitPage("retirer", planSite().findIndex(x => x.f === "collabs.html"));      // (la question de confirmation ne se pose que pour une page créée ici)
      verifie(!menu30().includes("collabs.html") && !pagesVersion().includes("collabs.html") && [...R30.querySelectorAll("h4")].some(h => h.textContent === "Pages retirées") && (store.pages[clePartout()].out.menu.otees || []).includes("collabs.html"), "une page du gabarit retirée du site : plus de menu n'y mène, elle attend sous « Pages retirées »");
      R30.querySelector('[data-a="retablir"]').click();
      verifie(menu30().includes("collabs.html") && pagesVersion().includes("collabs.html"), "« Rétablir » : elle revient à sa place");
      window.ATELIER_FENETRE.ferme("pages");
      bilan.plan = R30.querySelectorAll(".pgs-liste .pgs-l").length + " lignes, « Contact » sous « Qui sommes nous »";
    }
    // les fenêtres surgissantes
    fenFaite("annonce");
    const f30 = fenId; dupliquer();
    verifie(fensPage().length >= 2 && fenId !== f30 && enfantsSection(cleSection({ id: fenId })).length === 3, "« Dupliquer la fenêtre » : la même, avec ses trois objets");
    supprimer();
    verifie(!fensPage().some(x => x.id !== f30 && nomFen(x) === "Annonce (copie)") && !fenId, "« Supprimer la fenêtre » : la copie s'en va, la page revient");
    ouvreFen(f30); const v31 = () => win.getComputedStyle(doc.querySelector('mep-f[data-id="' + f30 + '"]'));
    ecrire("c.fen.vdeg", "#ff4fd8"); ecrire("c.fen.vang", 90); rendu();
    verifie(/^linear-gradient\(90deg, rgba\(11, 10, 16, 0\.72\d*\)/.test(v31().backgroundImage), "un voile en dégradé (" + v31().backgroundImage + ")");
    ecrire("c.fen.vdeg", undefined); ecrire("c.fen.vang", undefined); ecrire("c.fen.vimg", (doc.querySelector("main img") || doc.images[0]).currentSrc); rendu();
    verifie(/url\(/.test(v31().backgroundImage) && /cover/.test(v31().backgroundSize), "un voile en image, teintée par sa couleur");
    ecrire("c.fen.ouv", "arrivee"); ecrire("c.fen.anim", "bas"); ecrire("c.fen.part", "retour"); rendu(); valide(); plisG.fenouv = true; peint();
    const d30 = panneau.querySelector('input[type=date][data-k="c.fen.du"]');
    tape30(d30, "2027-01-10");
    const s30 = compile(P.el, P.aj, P.ord, P.sec).sections.find(x => x.id === f30);
    verifie(s30.fen.du === "2027-01-10" && /mepf-bas-p/.test(compile(P.el, P.aj, P.ord, P.sec).css), "des jours d'ouverture (" + s30.fen.du + ") et un départ par où elle est arrivée");
    bilan.fenetres2 = "copie, voile en dégradé et en image, jours, départ";
  } finally {
    window.ATELIER_FENETRE.ferme("pages"); localStorage.removeItem("mep-fenetres");
    while (pile.length > n30) recule(pile, avenir);
    fermeFen(); choisit(null);
    store.pages = JSON.parse(pages30); sales = sales30; noteBrouillon(); ouvre();
  }
  await attends(() => doc && doc.readyState === "complete" && doc.querySelector("#mep-css"), "la page rouverte");
  await new Promise(f => setTimeout(f, 400));
  verifie(JSON.stringify(store.pages) === pages30 && lit30("nav.nav-box a").includes("contact.html"), "tout remis : le plan et les menus sont ceux d'avant");
}
// 31. les lignes (cadre, prise, points, tremblé, sortes de trait), une image ronde, une mosaïque pendant qu'on la règle, un survol montré, une liste rangée à la souris.
{
  const P31 = JSON.stringify(P), sales31 = [...sales].sort().join(), n31 = pile.length, photo31 = choisirPhoto;
  const clic31 = (x, y) => { const t = doc.elementFromPoint(x, y); ["mousedown", "mouseup", "click"].forEach(k => souris(k, x, y, t, { detail: 1 })); return t; };
  const pointeur31 = (t, x, y, c) => c.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, buttons: t === "pointerup" ? 0 : 1, pointerId: 1, isPrimary: true, pointerType: "mouse" }));
  const fenetre31 = (t, x, y, n, c) => (c || window).dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, detail: n || 0, view: window }));
  try {
    const photos31 = [...new Set([].map.call(doc.querySelectorAll("main img"), i => i.getAttribute("src")).filter(s => /photos\//.test(s || "")))].slice(0, 5);
    choisirPhoto = (suite, plusieurs) => plusieurs ? suite(photos31, photos31.map(() => null)) : suite(photos31[0], null);
    choisit(null); win.scrollTo({ top: 0, behavior: "instant" });
    // une ligne : son cadre suit sa courbe, elle s'attrape sur son tracé
    NOUVEAUX.ligneCourbe();
    const L31 = sel, data31 = () => ajoutDe(L31).data;
    data31().pts[1][1] = -50; data31().pts[3][1] = 170; recadreLigne(L31); rendu(); valide();
    const point31 = u => { const p = trouve(L31).querySelector("path[d]:not(.mep-prise)"), b = trouve(L31).getBoundingClientRect(), q = p.getPointAtLength(p.getTotalLength() * u); return [b.left + q.x / 100 * b.width, b.top + q.y / 100 * b.height]; };
    const tour31 = () => { const b = trouve(L31).getBoundingClientRect(), q = Array.from({ length: 400 }, (_, i) => point31(i / 399)), x = q.map(z => z[0]), y = q.map(z => z[1]); return [Math.min(...x) - b.left, Math.min(...y) - b.top, Math.max(...x) - b.right, Math.max(...y) - b.bottom].map(v => +v.toFixed(1)); };
    verifie(tour31().every(v => Math.abs(v) <= 1), "le cadre d'une ligne suit sa courbe (" + tour31() + ")");
    const [x31, y31] = point31(0.37), dessus31 = doc.elementFromPoint(x31, y31), vide31 = (() => { const b = trouve(L31).getBoundingClientRect(); return doc.elementFromPoint(b.left + 3, b.top + 3); })();
    verifie(dessus31 && dessus31.classList.contains("mep-prise") && !(vide31 && trouve(L31).contains(vide31)), "elle s'attrape sur son tracé, pas dans le vide de son cadre (" + (dessus31 && dessus31.tagName) + ", " + (vide31 && vide31.tagName) + ")");
    const n0 = data31().pts.length; clic31(x31, y31);
    verifie(sel === L31 && data31().pts.length === n0 + 1, "un clic sur la ligne choisie y pose un point (" + n0 + " puis " + data31().pts.length + ")");
    calqueAJour();
    const f31 = frame.getBoundingClientRect(), X31 = f31.left + x31 * zoom, Y31 = f31.top + y31 * zoom, poignee31 = () => [...document.querySelectorAll("#calque .point:not(.futur)")].find(e => { const b = e.getBoundingClientRect(); return Math.hypot(b.left + b.width / 2 - X31, b.top + b.height / 2 - Y31) < 6; });
    verifie(!!poignee31(), "ce point a sa poignée jaune là où l'on a cliqué");
    fenetre31("mousedown", X31, Y31, 1, poignee31()); fenetre31("mouseup", X31, Y31, 1); calqueAJour();
    fenetre31("mousedown", X31, Y31, 2, poignee31()); fenetre31("mouseup", X31, Y31, 2);
    verifie(data31().pts.length === n0, "un double-clic dessus le retire (" + data31().pts.length + ")");
    ecrire("a.tremble", 5); rendu();
    const d31 = trouve(L31).querySelector("path[d]:not(.mep-prise)").getAttribute("d");
    verifie(/C/.test(d31) && !/L/.test(d31), "tremblée, la ligne garde ses arrondis (" + d31.slice(0, 40) + ")");
    ecrire("a.tremble", undefined); ecrire("a.trait", "points"); rendu(); valide();
    const t31 = win.getComputedStyle(trouve(L31).querySelector("path[d]:not(.mep-prise)"));
    verifie(/^0\.01\d*(px)?,? /.test(t31.strokeDasharray) && t31.strokeLinecap === "round", "« Points ronds » : de vrais points (" + t31.strokeDasharray + ", bouts " + t31.strokeLinecap + ")");
    // une image ronde
    NOUVEAUX.imageRonde();
    const i31 = trouve(sel), b31 = i31.getBoundingClientRect(), c31 = win.getComputedStyle(i31), im31 = i31.querySelector("img"), m31 = im31.getBoundingClientRect(), centre31 = doc.elementFromPoint(b31.left + b31.width / 2, b31.top + b31.height / 2), coin31 = doc.elementFromPoint(b31.left + 5, b31.top + 5);
    const safari31 = !/Chrome/.test(navigator.userAgent);      // Safari découpe bien l'image à l'écran, mais dit encore « l'image » quand on lui demande ce qu'il y a dans le coin arrondi (il ne compte l'arrondi que pour la boîte, pas pour ce qu'elle contient)
    verifie(c31.borderTopLeftRadius === "50%" && c31.overflowX === "hidden" && c31.isolation === "isolate" && Math.abs(m31.width - b31.width) < 1 && Math.abs(m31.height - b31.height) < 1 && i31.contains(centre31) && (!i31.contains(coin31) || (safari31 && coin31 === im31)), "une image ronde : ses coins sont vides (" + [c31.borderTopLeftRadius, c31.overflowX, c31.isolation, Math.round(m31.width) + "×" + Math.round(m31.height), "au milieu " + (centre31 && centre31.tagName), "dans le coin " + (coin31 && coin31.tagName)].join(", ") + ")");
    verifie((panneau.querySelector('[data-act="formeImage"].on') || { dataset: {} }).dataset.v === "ronde", "ses réglages le disent : « Ronde »");
    panneau.querySelector('[data-act="formeImage"][data-v="arrondie"]').click();
    verifie(win.getComputedStyle(trouve(sel)).borderTopLeftRadius === "24px" && panneau.querySelector('.grp[data-g="image"] input[data-k="c.rayon"]'), "« Coins arrondis », avec son réglage juste dessous");
    // « Autre forme » : la grille des formes tient dans le volet, en carrés, au-dessus de la ligne suivante
    panneau.querySelector('[data-act="formeImage"][data-v="autre"]').click();
    const fc31 = panneau.querySelector(".formes-choix"), vc31 = [...fc31.children].map(b => b.getBoundingClientRect()), sc31 = fc31.nextElementSibling.getBoundingClientRect(), bc31 = Math.max(...vc31.map(r => r.bottom));
    verifie(vc31.length > 15 && vc31.every(r => r.width > 25 && Math.abs(r.width - r.height) < 1.5) && bc31 <= sc31.top && panneau.scrollWidth <= panneau.clientWidth, "« Autre forme » : des vignettes carrées, rien ne déborde (" + Math.round(vc31[0].width) + "×" + Math.round(vc31[0].height) + ", volet " + panneau.scrollWidth + "/" + panneau.clientWidth + ")");
    // une mosaïque : ses images restent là, à chaque cran d'un curseur
    NOUVEAUX.galerie(); ajout().data.mode = "mosaique"; rendu(); valide(); peint();
    const G31 = sel, imgs31 = () => [...trouve(G31).querySelectorAll("img")];
    trouve(G31).scrollIntoView({ block: "center", behavior: "instant" });
    await attends(() => imgs31().length === photos31.length && imgs31().every(i => i.complete && i.naturalWidth && i.offsetHeight > 20), "les images de la mosaïque");
    const avant31 = imgs31(); let pire31 = Infinity, refaites31 = 0;
    const voit31 = () => { const l = imgs31(); pire31 = Math.min(pire31, ...l.map(i => i.offsetHeight)); refaites31 += l.filter(i => !avant31.includes(i)).length; };
    for (const [k, v] of [["a.cols", 4], ["a.cols", 2], ["a.gap", 20], ["a.gap", 3], ["a.rayon", 12], ["a.cols", 3]]) { pose(k, v); voit31(); await new Promise(f => setTimeout(f, 30)); voit31(); }
    verifie(pire31 > 10 && !refaites31, "une mosaïque qu'on règle : aucune image ne se ferme ni n'est refaite (la plus basse : " + pire31 + " px, " + refaites31 + " refaites)");
    const reste31 = pire31; pose("a.clic", ajout().data.clic === "agrandir" ? "" : "agrandir"); const refaite31 = Math.min(...imgs31().map(i => i.offsetHeight)); await new Promise(f => setTimeout(f, 60)); const apres31 = Math.min(...imgs31().map(i => i.offsetHeight));      // ce réglage-là refait le contenu : ses images y passent telles quelles
    verifie(imgs31().every(i => avant31.includes(i)) && apres31 > 10, "un réglage qui refait la mosaïque garde ses images (la plus basse : " + reste31 + " px, puis " + refaite31 + ", puis " + apres31 + ")");
    calqueAJour();
    const e31 = document.querySelector("#calque .boite .poignee.e"), h31 = e31.getBoundingClientRect(), w31 = trouve(G31).offsetWidth; pire31 = Infinity;
    fenetre31("mousedown", h31.left + 3, h31.top + 3, 1, e31);
    for (let i = 1; i <= 8; i++) { fenetre31("mousemove", h31.left + 3 - i * 12, h31.top + 3); voit31(); if (i % 3 === 0) await new Promise(f => setTimeout(f, 20)); }
    fenetre31("mouseup", h31.left - 93, h31.top + 3);
    verifie(trouve(G31).offsetWidth < w31 - 40 && pire31 > 10 && !refaites31, "sa poignée de droite : elle rétrécit, ses images restent (" + w31 + " puis " + trouve(G31).offsetWidth + " px, la plus basse : " + pire31 + ")");
    // sa liste d'images, rangée à la souris
    const lignes31 = () => [...panneau.querySelectorAll('[data-liste="items"]>.item>.tete')], ordre31 = () => ajout().data.items.map(x => x.src).join();
    choisit(trouve(G31)); panneau.querySelector('.rubriques [data-rub="contenu"]') && panneau.querySelector('.rubriques [data-rub="contenu"]').click();
    const o31 = ajout().data.items.map(x => x.src), l31 = lignes31().map(e => e.getBoundingClientRect());
    pointeur31("pointerdown", l31[0].left + 8, l31[0].top + 10, lignes31()[0]);
    [[0, 8], [0, 20]].forEach(([, y]) => pointeur31("pointermove", l31[0].left + 8, l31[0].top + 10 + y, document.body)); pointeur31("pointermove", l31[1].left + 8, l31[1].bottom - 4, document.body);
    const vol31 = !!document.querySelector(".item-vol") && !!document.querySelector(".item-trait"); pointeur31("pointerup", l31[1].left + 8, l31[1].bottom - 4, document.body);
    verifie(vol31 && ordre31() === [o31[1], o31[0], ...o31.slice(2)].join() && !document.querySelector(".item-vol,.item-trait"), "la première image glissée sous la deuxième, dans la liste du volet");
    // le survol, montré pendant qu'on édite
    NOUVEAUX.bouton(); ecrire("c.sv.bg", "#12ab34"); rendu(); valide(); peint();
    const fond31 = () => win.getComputedStyle(trouve(sel)).backgroundColor, f0 = fond31(), bouton31 = v => document.querySelector('#etat-survol [data-v="' + v + '"]');      // le bouton « Normal / Survol » de la barre (survol.js)
    bouton31("sv").click(); await new Promise(f => setTimeout(f, 1350)); const f1 = fond31(); calqueAJour();
    verifie(f1 === "rgb(18, 171, 52)" && f0 !== f1 && document.querySelector("#calque .boite.survole .poignee"), "« Survol » : le bouton a son allure de survol, ses poignées règlent la version survolée (" + f0 + " puis " + f1 + ")");
    bouton31("").click(); await new Promise(f => setTimeout(f, 1350));
    verifie(fond31() === f0 && !doc.getElementById("mep-survol") && !doc.querySelector("[data-mep-survol]"), "« Normal » : il n'en reste rien");
    bilan.lignes = "cadre, prise, points, tremblé, pointillés ; mosaïque : la plus basse image à " + pire31 + " px, refaite à " + refaite31 + " puis " + apres31;
  } finally {
    choisirPhoto = photo31; passeSurvol(false); cacheSurvol(); choisit(null);
    while (pile.length > n31) recule(pile, avenir);
    choisit(null); peint();
  }
  verifie(JSON.stringify(P) === P31 && [...sales].sort().join() === sales31, "tout annulé : la page est comme avant");
}
// 32. recadrer une image à la souris : une image ajoutée, une image du site grossie dans son cadre, une image d'une galerie et son affichage en grand.
{
  const P32 = JSON.stringify(P), sales32 = [...sales].sort().join(), n32 = pile.length, photo32 = choisirPhoto, y32 = win.scrollY;
  const souris32 = (t, x, y, c) => (c || window).dispatchEvent(new MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, detail: 1, view: window }));
  const tire32 = (x, y, dx, dy, c) => { souris32("mousedown", x, y, c || document.querySelector("#recadre")); for (let i = 1; i <= 4; i++) souris32("mousemove", x + dx * i / 4, y + dy * i / 4); souris32("mouseup", x + dx, y + dy); };
  const milieu32 = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const pale32 = () => { const r = document.querySelector(".rec-hors").getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, cadre32 = () => { const r = document.querySelector(".rec-cadre").getBoundingClientRect(); return [r.left + 2, r.top + 2, r.width - 4, r.height - 4]; };
  const dessin32 = i => {              // l'image telle que la page la dessine, lue dans ses styles, en pixels de la fenêtre
    const F = frame.getBoundingClientRect(), cs = win.getComputedStyle(i), g = i.closest(".mepw-gal"); let r = i.getBoundingClientRect();
    if (g) {      // dans une galerie, l'image remplit sa case puis grossit autour de son point ; dans les colonnes d'une mosaïque, WebKit donne à une image grossie le contour de deux colonnes : on part de la case
      const c = i.parentElement.getBoundingClientRect(), z = parseFloat(cs.scale) || 1, [ox, oy] = cs.transformOrigin.split(" ").map(parseFloat), k = c.width / i.offsetWidth;
      r = { left: c.left + ox * k * (1 - z), top: c.top + oy * k * (1 - z), width: c.width * z, height: c.height * z };
    }
    const u = (cs.objectFit === "contain" ? Math.min : Math.max)(r.width / i.naturalWidth, r.height / i.naturalHeight), w = i.naturalWidth * u, h = i.naturalHeight * u, p = cs.objectPosition.split(" ").map(parseFloat);
    return [F.left + (r.left + (r.width - w) * p[0] / 100) * zoom, F.top + (r.top + (r.height - h) * p[1] / 100) * zoom, w * zoom, h * zoom];
  };
  const pres32 = (a, b, t) => a.every((v, i) => Math.abs(v - b[i]) <= (t || 1.6)), dit32 = a => a.map(Math.round).join(" "), ouvert32 = () => attends(() => rec && rec.v, "le recadrage ouvert");
  try {
    const photos32 = [...new Set([].map.call(doc.querySelectorAll("main img"), i => i.getAttribute("src")).filter(s => /photos\//.test(s || "")))].slice(0, 4);
    choisirPhoto = (suite, plusieurs) => plusieurs ? suite(photos32, photos32.map(() => null)) : suite(photos32[0], null);
    choisit(null); win.scrollTo({ top: 0, behavior: "instant" });
    // une image ajoutée : zoom, glissé, bord rogné
    ajoute("image", { src: photos32[0], alt: "" }, 420, 300); const I32 = sel, img32 = () => trouve(I32).querySelector("img");
    await attends(() => img32().complete && img32().naturalWidth, "l'image"); const b32 = img32().getBoundingClientRect(), f32 = frame.getBoundingClientRect(), n0 = pile.length;
    img32().dispatchEvent(new (win.MouseEvent)("dblclick", { bubbles: true, cancelable: true, clientX: b32.left + 50, clientY: b32.top + 50, view: win })); await ouvert32();
    verifie(pres32(cadre32(), [f32.left + b32.left * zoom, f32.top + b32.top * zoom, b32.width * zoom, b32.height * zoom]) && pres32(pale32(), dessin32(img32())), "double-clic : l'image entière paraît autour de son cadre (" + dit32(cadre32()) + " ; " + dit32(pale32()) + ")");
    const c32 = milieu32(".rec-coin.se"), a32 = pale32(); tire32(c32[0], c32[1], 90, 90, document.querySelector(".rec-coin.se"));
    verifie(pale32()[2] > a32[2] + 40 && Math.abs(pale32()[0] - a32[0]) < 1.6 && pres32(pale32(), dessin32(img32())), "son coin tiré : elle grossit, la page suit (" + dit32(a32) + " puis " + dit32(pale32()) + ", page " + dit32(dessin32(img32())) + ")");
    const m32 = milieu32(".rec-cadre"), a33 = pale32(); tire32(m32[0], m32[1], -25, -20);
    verifie(pres32(pale32(), [a33[0] - 25, a33[1] - 20, a33[2], a33[3]]) && pres32(pale32(), dessin32(img32())), "glissée : elle se promène dans son cadre (" + dit32(pale32()) + ")");
    const d32 = milieu32(".rec-bord.e"), a34 = pale32(), k34 = cadre32(); tire32(d32[0], d32[1], -50, 0, document.querySelector(".rec-bord.e"));
    verifie(Math.abs(cadre32()[2] - k34[2] + 50) < 1.6 && Math.abs(cadre32()[0] - k34[0]) < 1.6 && pres32(pale32(), a34) && pres32(dessin32(img32()), a34), "son bord droit tiré : elle est rognée sans bouger (" + dit32(k34) + " puis " + dit32(cadre32()) + ")");
    document.querySelector('.rec-barre [data-rec="ok"]').click();
    verifie(!rec && !document.querySelector("#recadre") && pile.length === n0 + 1, "« Terminé » : un seul pas pour annuler (" + (pile.length - n0) + ")");
    // une image du site : elle grossit sans sortir de son cadre
    const S32 = [...doc.querySelectorAll("main img")].find(e => { const r = e.getBoundingClientRect(); return r.width > 150 && r.height > 120 && !e.closest("mep-a") && !mediaDeFond(e) && recadrable(selecteur(e)); });
    S32.loading = "eager"; S32.scrollIntoView({ block: "center", behavior: "instant" }); await attends(() => S32.complete && S32.naturalWidth, "l'image du site"); choisit(S32); recadre(sel); await ouvert32();
    const k35 = cadre32(); ["plus", "plus", "plus", "plus"].forEach(b => document.querySelector(`.rec-barre [data-rec="${b}"]`).click()); recadreAJour();
    verifie(pres32(cadre32(), k35) && pres32(pale32(), dessin32(S32)) && /^inset\(/.test(win.getComputedStyle(S32).clipPath) && S32.getBoundingClientRect().width > k35[2] / zoom * 1.3, "une image du site grossit dans son cadre, qui ne bouge pas (" + dit32(k35) + " ; " + win.getComputedStyle(S32).clipPath + ")");
    document.querySelector('.rec-barre [data-rec="annule"]').click();
    verifie(!rec && win.getComputedStyle(S32).clipPath === "none" && !zoomImage((P.el[selecteur(S32)] || {}).c), "« Annuler » : elle est comme avant");
    // une galerie : une image, puis la même en grand
    choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); NOUVEAUX.galerie(); ajout().data.mode = "mosaique"; ajout().data.clic = "agrandir"; finListe(); const G32 = sel, im36 = i => trouve(G32).querySelectorAll(".mepw-cadre img")[i];
    await attends(() => [...trouve(G32).querySelectorAll("img")].every(i => i.complete && i.naturalWidth), "les images de la galerie"); trouve(G32).scrollIntoView({ block: "center", behavior: "instant" });
    recadre(G32, 1); await ouvert32(); document.querySelector('.rec-barre [data-rec="plus"]').click(); document.querySelector('.rec-barre [data-rec="plus"]').click(); recadreAJour();
    const h36 = im36(1).parentElement.offsetHeight, s36 = milieu32(".rec-bord.s"); tire32(s36[0], s36[1], 0, -20, document.querySelector(".rec-bord.s"));
    verifie(pres32(pale32(), dessin32(im36(1)), 2) && im36(1).parentElement.offsetHeight < h36 - 10 && !ajoutDe(G32).data.items[0].cad, "une image d'une mosaïque : zoomée, et moins haute (" + h36 + " puis " + im36(1).parentElement.offsetHeight + " px ; " + dit32(pale32()) + " ; page " + dit32(dessin32(im36(1))) + ")");
    document.querySelector('.rec-barre [data-rec="vue"][data-v="grand"]').click(); await ouvert32();
    const s37 = document.querySelector(".rec-barre select"); s37.value = "1"; s37.dispatchEvent(new Event("change", { bubbles: true })); recadreAJour(); const k37 = cadre32();
    verifie(Math.abs(k37[2] / k37[3] - 1) < 0.02 && ajoutDe(G32).data.items[1].cag.r === 1, "la même, ouverte en grand : un cadrage à part, au carré (" + dit32(k37) + ")");
    document.querySelector('.rec-barre [data-rec="ok"]').click();
    const it37 = ajoutDe(G32).data.items[1]; mode = "nav"; doc.documentElement.classList.remove("mep-edit");
    try {
      im36(1).parentElement.click(); await attends(() => { const c = doc.querySelector(".mepw-vis .c"); return c && c.querySelector("img").naturalWidth && c.getBoundingClientRect().width > 50; }, "l'image en grand");
      const v37 = doc.querySelector(".mepw-vis .c").getBoundingClientRect(); verifie(Math.abs(v37.width / v37.height - 1) < 0.02, "un visiteur la voit au carré (" + Math.round(v37.width) + " × " + Math.round(v37.height) + ")"); doc.querySelector(".mepw-vis .f").click();
    } finally { mode = "edit"; doc.documentElement.classList.add("mep-edit"); doc.querySelectorAll(".mepw-vis").forEach(e => e.remove()); }
    bilan.recadrage = "image ajoutée, image du site, mosaïque (" + JSON.stringify(it37.cad) + "), en grand";
  } finally {
    if (rec) finRec(false);
    choisirPhoto = photo32; choisit(null);
    while (pile.length > n32) recule(pile, avenir);
    choisit(null); peint(); win.scrollTo({ top: y32, behavior: "instant" });
  }
  verifie(JSON.stringify(P) === P32 && [...sales].sort().join() === sales32, "tout annulé : la page est comme avant");
}
// 40. PhotoCraft et FilmCraft : la grande fenêtre (« Retoucher » ouvre le Studio photo, « Monter » le Studio vidéo : sections 140 et 141). Ce Mac n'a pas toujours de carte graphique, dont ils ont besoin : l'appli doit alors le dire et se refermer (leur vrai travail s'essaie dans ateliers/essai.js)
{
  choisit(null);
  const A40 = s => document.querySelector(".at" + (s ? " " + s : "")), X40 = s => document.querySelector(".xp " + s), doux40 = localStorage.getItem("mep-ateliers-doux"), prefs40 = localStorage.getItem("photocraft.preferences");
  try {
    await xpOuvre({ lieu: "tous" }); await attends(() => document.querySelectorAll(".xp .xp-t").length > 60, "les fichiers du site");
    const im40 = xpMedias.medias().find(m => m.sorte === "image" && m.tailles[1800]), vi40 = xpMedias.medias().find(m => m.sorte === "video");
    xpOuvre.instance().montre(vi40.k); await attends(() => X40('.xp-fiche [data-f="video"]'), "le bouton « Monter »");
    verifie(!X40('.xp-fiche [data-f="photo"]'), "une vidéo de « Fichiers » se monte, elle ne se retouche pas");
    xpOuvre.instance().montre(im40.k); atelierOuvre("retouche", [atelierOuvre.deMedia(im40)]);
    await attends(() => A40("iframe"), "la grande fenêtre"); const b40 = A40().getBoundingClientRect(), e40 = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    verifie(b40.width === innerWidth && b40.height === innerHeight && e40 && e40.closest(".at"), "PhotoCraft s'ouvre dans une grande fenêtre, par-dessus « Fichiers »");
    const S40 = atelierOuvre.seance(); await attends(() => S40.ouvert || A40(".at-dial"), "PhotoCraft, ou sa raison de ne pas s'ouvrir");
    if (S40.ouvert && !S40.mort) { const r40 = await S40.rend(); verifie(r40.b.size > 1000, "PhotoCraft ouvre l'image du site et la rend (" + Math.round(r40.b.size / 1024) + " Ko)"); await S40.demandeFerme(); }
    else { const t40 = A40(".at-dial").textContent; verifie(/ne démarre pas/.test(t40) && /carte graphique/.test(t40) && !/stopped|failed/.test(t40), "sur ce Mac sans carte graphique, l'appli dit pourquoi PhotoCraft ne démarre pas (« " + t40.slice(0, 60) + "… »)"); A40('.at-dial [data-r=""]').click(); }
    await attends(() => !A40(), "la grande fenêtre refermée"); verifie(!atelierOuvre.seance() && X40('.xp-fiche [data-f="photo"]'), "elle se referme sur « Fichiers », tel qu'il était");
    bilan.ateliers = S40.ouvert ? "ouverts" : "sans carte graphique";
    // depuis la page : le bouton du volet, sur une image et sur une vidéo
    xpOuvre.ferme(); const n40 = pile.length, p40 = JSON.stringify(P);
    try {
      ajoute("film", { source: "fichier", src: vi40.src, commandes: true }, 320, 180, { libre: true }); const f40 = [...panneau.querySelectorAll('[data-act="atelier"]')].map(b => b.dataset.genre).join();
      choisit(null); ajoute("image", { src: im40.src }, 320, 220, { libre: true }); const b41 = panneau.querySelector('[data-act="atelier"]'); verifie(/^video/.test(f40) && b41 && b41.dataset.genre === "photo", "dans le volet, « Monter… » sur une vidéo de la page et « Retoucher… » sur une image");
    } finally { choisit(null); while (pile.length > n40) recule(pile, avenir); choisit(null); peint(); }
    verifie(JSON.stringify(P) === p40, "tout annulé : la page est comme avant");
  } finally {
    xpOuvre.ferme(); [["mep-ateliers-doux", doux40], ["photocraft.preferences", prefs40]].forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
  }
}
// 41. les symboles : la collection livrée avec l'appli se lit (fichiers compressés), se cherche en français, se pose, se recolore ; les banques en ligne se taisent, comme sans connexion
{
  choisit(null);
  const S41 = s => document.querySelector(".sy" + (s ? " " + s : "")), gouts41 = localStorage.getItem("mep-symboles"), P41 = JSON.stringify(P), sales41 = [...sales].sort().join(), n41 = pile.length, fetch41 = window.fetch, dehors41 = [];
  const peints41 = () => { const l = [...document.querySelectorAll(".sy-t img")].slice(0, 20); return l.length === 20 && l.every(i => i.complete && i.naturalWidth); };
  const cherche41 = t => { const c = S41("input[type=search]"); c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); };
  window.fetch = (u, o) => /iconify|wikimedia/.test(u && u.url || u) ? (dehors41.push(u), Promise.reject(new TypeError("Load failed"))) : fetch41(u, o);
  try {
    const t41 = performance.now(); symbolesOuvre(); await attends(() => S41() && peints41(), "la fenêtre « Symboles » et ses premiers dessins"); const ouvre41 = Math.round(performance.now() - t41);
    verifie(document.querySelectorAll(".sy-t").length > 60, "la fenêtre « Symboles » s'ouvre sur « Cirque et scène », " + document.querySelectorAll(".sy-t").length + " dessins peints, en " + ouvre41 + " ms");
    const b41 = S41(".sy-liste").getBoundingClientRect(), v41 = S41(".sy-t").getBoundingClientRect(); verifie(b41.height > 200 && v41.width > 50 && v41.height > 50 && S41(".sy-pied").getBoundingClientRect().bottom <= S41().getBoundingClientRect().bottom + 1, "la liste, ses cases et le pied tiennent dans la fenêtre");
    cherche41("chapitau"); await attends(() => /Compris : « chapiteau »/.test(S41(".sy-pied").textContent) && document.querySelectorAll(".sy-t").length > 5, "« chapitau », compris « chapiteau »");
    cherche41("jongleuse"); await attends(() => /jugg/i.test((S41(".sy-t") || {}).title || ""), "« jongleuse », en français"); verifie(true, "la recherche en français répond, même avec une faute");
    await attends(() => dehors41.length && [...document.querySelectorAll('.sy-ou [data-ou="iconify"] i,.sy-ou [data-ou="commons"] i')].map(i => i.textContent).join("") === "!!", "les banques en ligne muettes"); verifie(document.querySelectorAll(".sy-t").length > 0, "les deux banques en ligne sont cherchées en même temps ; quand elles ne répondent pas, leur onglet le montre et le reste marche");
    const muet41 = window.fetch, wiki41 = []; Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });      // cet essai se joue aussi sans connexion
    window.fetch = (u, o) => /wikimedia|wikipedia/.test(u) ? (wiki41.push(u), Promise.resolve(wiki41.length < 2 ? new Response("", { status: 429, headers: { "Retry-After": "2" } }) : new Response('{"batchcomplete":true}'))) : muet41(u, o);
    S41('[data-ou="commons"]').click(); for (const t of ["m", "mo", "mou", "mous", "mouse"]) { cherche41(t); await new Promise(f => setTimeout(f, 260)); } await attends(() => /part toute seule dans \d+ seconde/.test(S41(".sy-liste").textContent), "Wikimedia demande une pause : le temps qui reste");
    await attends(() => /Rien pour « mouse »/.test(S41(".sy-liste").textContent), "la recherche repartie toute seule"); verifie(wiki41.length === 2 && wiki41.every(u => /mouse/.test(u)), "un mot tapé ne fait qu'une demande à Wikimedia ; s'il demande une pause, l'écran dit quand la recherche repart, et elle repart une fois (" + wiki41.length + ")");
    window.fetch = muet41; delete navigator.onLine; S41('[data-ou="appli"]').click(); cherche41("jongleuse"); await attends(() => /jugg/i.test((S41(".sy-t") || {}).title || ""), "« jongleuse », de nouveau");
    const j41 = await symboles.dataDe("game-icons:juggler"), c41 = await symboles.dataDe("fluent-emoji-flat:circus-tent"); verifie(/currentColor/.test(j41.corps) && j41.credit && !/currentColor/.test(c41.corps), "un dessin d'une couleur, avec son auteur, et un en couleurs");
    S41(".sy-t").click(); await attends(() => S41('.sy-fiche [data-fait="poser"]'), "la fiche du symbole"); S41('.sy-fiche [data-fait="poser"]').click();
    await attends(() => sel && ajout() && ajout().type === "symbole" && trouve(sel) && trouve(sel).querySelector("svg"), "le symbole posé"); const e41 = trouve(sel).querySelector("svg"), r41 = e41.getBoundingClientRect(), f41 = e41.querySelector("path,circle,rect");
    verifie(r41.width > 40 && r41.height > 40 && f41.getBBox().width > 0, "le symbole est posé sur la page, dessiné en vectoriel (" + Math.round(r41.width) + " × " + Math.round(r41.height) + ")");
    ecrire("c.color", "#12ab34"); rendu(); verifie(win.getComputedStyle(trouve(sel).querySelector("svg")).color === "rgb(18, 171, 52)", "sa couleur se règle");
    symbolesOuvre({ change: true }); cherche41("chapiteau"); await attends(() => [...document.querySelectorAll(".sy-t")].some(t => /circus-tent|circus tent/i.test(t.title)) && peints41(), "les chapiteaux"); [...document.querySelectorAll(".sy-t")].find(t => /circus-tent|circus tent/i.test(t.title)).dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    await attends(() => P.aj.filter(a => a.type === "symbole").length === 1 && /tent/i.test(ajout().data.nom), "le symbole changé"); verifie(true, "« Changer de symbole… » remplace le dessin, sans en poser un deuxième");
    bilan.symboles = (await symboles.base()).de.length + " symboles, première ouverture en " + ouvre41 + " ms";
  } finally {
    window.fetch = fetch41; delete navigator.onLine; ATELIER_FENETRE.ferme("symboles"); gouts41 == null ? localStorage.removeItem("mep-symboles") : localStorage.setItem("mep-symboles", gouts41); choisit(null);
    while (pile.length > n41) recule(pile, avenir);
    choisit(null); peint();
  }
  verifie(JSON.stringify(P) === P41 && [...sales].sort().join() === sales41, "tout annulé : la page est comme avant");
}
// 50. les polices du logiciel : la fenêtre « Polices », une police donnée à un texte puis reprise, la lecture d'un fichier de police
{
  choisit(null); const P50 = JSON.stringify(P), n50 = pile.length, sales50 = [...sales].sort().join(), site50 = JSON.stringify(policesSite());
  const Q50 = s => document.querySelector(".flot-corps.pol " + s), cherche50 = async t => { const c = Q50("[data-cherche]"); c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); await new Promise(f => setTimeout(f, 150)); };
  try {
    NOUVEAUX.titre(); await new Promise(f => setTimeout(f, 200)); panneau.querySelector('[data-act="polices"]').click(); await attends(() => Q50(".pol-l"), "la fenêtre « Polices »");
    const l50 = document.querySelectorAll(".pol-l").length; await cherche50("caveat brush"); verifie(l50 > 880 && document.querySelectorAll(".pol-l").length === 1, "la fenêtre « Polices » liste les polices du logiciel (" + l50 + ") et les cherche");
    Q50(".pol-l [data-donne]").click(); await attends(() => [...doc.fonts].some(f => /Caveat Brush/.test(f.family) && f.status === "loaded"), "la police dans la page");
    verifie(/Caveat Brush/.test(win.getComputedStyle(trouve(sel)).fontFamily) && policesSite().some(p => p.n === "Caveat Brush"), "un clic la donne au texte choisi et l'ajoute au site");
    await cherche50("bungee shade"); Q50(".pol-l [data-donne]").click(); await attends(() => [...doc.fonts].some(f => /Bungee Shade/.test(f.family) && f.status === "loaded"), "la police suivante");
    verifie(!policesSite().some(p => p.n === "Caveat Brush"), "une police seulement essayée ne reste pas dans le site");
    const b50 = await (await fetch("polices/lobster/latin-400.woff2")).arrayBuffer(); await new FontFace("mep-essai", b50.slice(0)).load(); const d50 = await Polices.lisPolice(b50, "MaTypo-BoldItalic.woff2");
    verifie(d50.n === "Ma Typo" && d50.w === "700" && d50.i === 1, "un fichier de police se lit : nom, graisse, italique");
    bilan.logiciel = l50 + " polices";
  } finally {
    ATELIER_FENETRE.ferme("polices"); choisit(null); while (pile.length > n50) recule(pile, avenir); choisit(null);
    policeSite(l => { l.length = 0; JSON.parse(site50).forEach(x => l.push(x)); }); peint();
  }
  verifie(JSON.stringify(P) === P50 && [...sales].sort().join() === sales50, "polices : tout annulé, la page est comme avant");
}
// 51. la fenêtre « Dégradé » : la direction et les couleurs à la souris, une quatrième couleur, « Annuler »
{
  choisit(null); const P51 = JSON.stringify(P), n51 = pile.length, D51 = s => document.querySelector(".flot-corps.deg " + s), fond51 = () => win.getComputedStyle(trouve(sel)).backgroundImage;
  const geste51 = async (el, x0, y0, x1, y1) => { const e = (t, x, y, sur) => sur.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, pointerId: 1 })); e("pointerdown", x0, y0, el); e("pointermove", (x0 + x1) / 2, (y0 + y1) / 2, document.body); await new Promise(f => setTimeout(f, 60)); e("pointermove", x1, y1, document.body); e("pointerup", x1, y1, document.body); await new Promise(f => setTimeout(f, 60)); };
  try {
    NOUVEAUX.rectangle(); await new Promise(f => setTimeout(f, 200)); panneau.querySelector('[data-act="degrade"]').click(); await attends(() => D51(".deg-vue"), "la fenêtre « Dégradé »");
    const f51 = D51(".deg-vue").closest(".flot"), o51 = trouve(sel).getBoundingClientRect(), c51 = frame.getBoundingClientRect(), g51 = c51.left + o51.left * zoom, d51 = c51.left + o51.right * zoom, w51 = f51 && f51.getBoundingClientRect(), s51b = $("#scene").getBoundingClientRect();
    if (f51 && Math.max(g51 - s51b.left, s51b.right - d51) > w51.width + 30) verifie(w51.right <= g51 || w51.left >= d51, "la fenêtre « Dégradé » s'ouvre à côté de l'objet, pas dessus");
    ecrire("c.deg.c2", "#ed11ff00"); rendu(); verifie(win.getComputedStyle(trouve(sel)).backgroundColor === "rgba(0, 0, 0, 0)" && P.el[sel].c.bg, "dégradé transparent : la couleur de l'objet ne le bouche plus"); ecrire("c.deg.c2", "#ed11ff"); rendu(); valide();
    const v51 = D51(".deg-vue").getBoundingClientRect(); await geste51(D51(".deg-vue"), v51.left + v51.width / 2, v51.bottom - 20, v51.right - 15, v51.top + v51.height / 2);
    verifie(lire("c.deg.a") === 90 && /90deg/.test(fond51()), "dégradé : la direction se tire à la souris, la page suit (" + lire("c.deg.a") + "°)");
    const q51 = D51(".deg-bande").getBoundingClientRect(), y51 = q51.top + 5; for (const k of [0.3, 0.7]) await geste51(D51(".deg-bande"), q51.left + q51.width * k, y51, q51.left + q51.width * k, y51);
    const s51 = lire("c.deg").s; verifie(s51 && s51.length === 4 && fond51().match(/rgb/g).length === 4, "deux clics sur la bande : quatre couleurs");
    const b51 = document.querySelectorAll(".deg-arrets b")[1], r51 = b51.getBoundingClientRect(); await geste51(b51, r51.left + 10, r51.top + 12, r51.left + 10, r51.top + 110);
    verifie(!lire("c.deg").s && lire("c.deg.c3"), "une couleur tirée hors de la bande s'en va");
    D51('[data-t="con"]').click(); verifie(/conic-gradient/.test(fond51()), "dégradé en éventail");
    D51('[data-t="lib"]').click(); await new Promise(f => setTimeout(f, 60)); const p51 = lire("c.deg").pts.length, w51b = D51(".deg-vue").getBoundingClientRect(), x51 = w51b.left + w51b.width * 0.5, z51 = w51b.top + w51b.height * 0.25; await geste51(D51(".deg-vue"), x51, z51, x51, z51);
    const l51 = lire("c.deg").pts; verifie(l51.length === p51 + 1 && Math.abs(l51[p51].x - 50) < 2 && Math.abs(l51[p51].y - 25) < 2 && fond51().match(/radial-gradient/g).length === p51 + 1, "dégradé libre : un clic pose un point de couleur (" + l51.length + " points)");
    D51('[data-volet="def"]').click(); await geste51(D51(".deg-vue"), x51, z51, x51 + w51b.width * 0.2, z51 + w51b.height * 0.4);
    const e51 = fond51(), m51 = new Image(); m51.src = e51.replace(/^url\("?|"?\)$/g, ""); await m51.decode(); const t51 = document.createElement("canvas"); t51.width = m51.naturalWidth; t51.height = m51.naturalHeight; const u51 = t51.getContext("2d"); u51.drawImage(m51, 0, 0);
    const i51 = u51.getImageData(0, 0, t51.width, t51.height).data, n51b = new Set(); for (let k = 0; k < i51.length; k += 400) n51b.add(i51[k] + "," + i51[k + 1] + "," + i51[k + 2]);
    verifie(lire("c.deg.def").p.length === 1 && /^url\("?data:image\/png/.test(e51) && n51b.size > 20, "dégradé étiré à la souris : une image peinte (" + t51.width + " × " + t51.height + ", " + n51b.size + " couleurs, " + Math.round(e51.length / 1024) + " Ko)");
    D51('[data-t=""]').click(); D51('[data-f="lisse"]').click(); verifie(/^linear-gradient/.test(fond51()), "sans déformation, le dégradé redevient du CSS (" + fond51().slice(0, 60) + ")");
  } finally { ATELIER_FENETRE.ferme("degrade"); choisit(null); while (pile.length > n51) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P51, "dégradé : tout annulé, la page est comme avant");
}
// 52. une vidéo du site se choisit d'un clic comme une image ; sa zone la propose à part du fond de toute la section ; le cadre d'un fond zoomé ne grandit pas
{
  choisit(null); const P52 = JSON.stringify(P), n52 = pile.length, y52 = win.scrollY, V52 = [].find.call(doc.querySelectorAll("video"), v => !v.closest("mep-a") && !mediaDeFond(v) && v.offsetWidth);
  if (V52) try {
    V52.scrollIntoView({ block: "center", behavior: "instant" }); await new Promise(f => setTimeout(f, 250));
    const r52 = V52.getBoundingClientRect(), x52 = r52.left + r52.width / 2, h52 = Math.min(win.innerHeight, r52.bottom) - 40, vise52 = doc.elementFromPoint(x52, h52), clic52 = t => vise52.dispatchEvent(new win.MouseEvent(t, { bubbles: true, cancelable: true, clientX: x52, clientY: h52, button: 0, detail: 1 }));
    clic52("mousemove"); verifie(survol === V52, "la vidéo survolée s'encadre"); clic52("mousedown"); clic52("mouseup"); clic52("click");
    verifie(sel && trouve(sel) === V52, "un clic sur une vidéo du site la choisit, pas sa zone (" + (sel && nomDe(trouve(sel))) + ")");
    choisit(V52.parentElement); await attends(() => panneau.querySelector("[data-danszone]"), "« Dans cette zone »");
    const fond52 = panneau.querySelector("[data-fond]"); verifie(!fond52 || /toute la section/.test(fond52.parentElement.textContent), "le fond de la section se nomme à part");
    if (fond52) {
      fond52.click(); await new Promise(f => setTimeout(f, 300)); const c52 = repere(trouve(sel)); ecrire("c.zoom", 130); rendu(); await new Promise(f => setTimeout(f, 200)); const d52 = repere(trouve(sel));
      verifie(mediaDeFond(trouve(sel)) && Math.abs(c52.w * c52.ech - d52.w * d52.ech) < 3 && Math.abs(c52.h * c52.ech - d52.h * d52.ech) < 3, "le fond zoomé à 130 % garde le cadre de sa bande (" + Math.round(d52.h * d52.ech) + " px)");
      valide();
    }
  } finally { choisit(null); while (pile.length > n52) recule(pile, avenir); choisit(null); peint(); win.scrollTo(0, y52); }
  verifie(JSON.stringify(P) === P52, "vidéo : tout annulé, la page est comme avant");
}
// 53. l'ombre d'une image dont les bords sont penchés, puis remis à 0
{
  choisit(null); const P53 = JSON.stringify(P), n53 = pile.length, clip53 = e => win.getComputedStyle(e).clipPath, style53 = () => win.getComputedStyle(trouve(sel));
  try {
    ajoute("image", { src: [].map.call(doc.querySelectorAll("img"), i => i.getAttribute("src")).find(s => /photos\//.test(s || "")) }, 380, 270, { g: { bords: { haut: { type: "penche", inc: 14 }, bas: { type: "penche", inc: -18 } } }, c: { omb: { x: 8, y: 25, c: "#ffffff" }, bd: { e: 1, c: "#ffffff" }, rayon: 40 } });
    await new Promise(f => setTimeout(f, 200)); const e53 = trouve(sel);
    verifie(clip53(e53) === "none" && /polygon/.test(clip53(e53.firstElementChild)) && /drop-shadow/.test(style53().filter) && style53().boxShadow === "none" && style53().borderTopWidth === "0px" && win.getComputedStyle(e53.firstElementChild).borderTopWidth === "1px", "une image penchée : son ombre suit la découpe, rien ne la rogne (" + style53().filter + ")");
    const b53 = geo(true).bords; b53.haut.inc = 0; b53.bas.inc = 0; rendu(); valide(); peint();
    verifie(clip53(trouve(sel)) === "none" && clip53(trouve(sel).firstElementChild) === "none" && /25px/.test(style53().boxShadow) && geo().bords.haut.type === "penche", "ses bords remis à 0 : plus de découpe, l'ombre est entière (" + style53().boxShadow + ")");
  } finally { choisit(null); while (pile.length > n53) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P53, "ombre : tout annulé, la page est comme avant");
}
// 54. L'animation que le gabarit donne à un objet : le volet en montre les vraies valeurs, et les règle.
{
  const n54 = pile.length, P54 = JSON.stringify(P), e54 = doc.querySelector(".h-star-svg"), cs54 = () => win.getComputedStyle(e54), case54 = k => panneau.querySelector(`input[type=number][data-k="${k}"]`);
  try {
    verifie(forceImages("0%{transform: translate3d(-4%, 2px, 0px) rotate(10deg) scale(1.08); opacity: 0.5;}", 0.5) === "0%{transform: translate3d(-2%, 1px, 0px) rotate(5deg) scale(1.04); opacity: 0.75;}", "force d'une animation : déplacement, rotation, taille et opacité vont à mi-chemin");
    const cadre54 = "0%{transform: translate(3px, 0px); background-position: 0% 50%;}";
    verifie(forceImages(cadre54, 1) === cadre54 && forceImages(cadre54, 0) === "0%{transform: translate(0px, 0px); background-position: 50% 50%;}", "force d'une animation : à 100 % rien ne change, à 0 plus rien ne bouge");
    if (e54 && cs54().animationName === "twinkle") {
      choisit(e54);
      const O54 = origineDe(sel);
      verifie(O54 && O54.ga && O54.ga.dur === 3.5 && O54.ga.fois === 0 && O54.ga.force === 100, "l'étoile qui scintille : sa durée, sa force et ses passages sont lus sur la page (" + JSON.stringify(O54 && O54.ga) + ")");
      verifie(case54("c.ga.dur") && case54("c.ga.dur").placeholder === "3.5" && case54("c.ga.force") && case54("c.ga.force").placeholder === "100", "le volet montre les valeurs de l'animation du gabarit, pas des zéros");
      verifie(/lente, vive, lente/.test(panneau.querySelector('select[data-k="c.ga.ease"]').options[0].textContent), "l'allure d'origine est nommée");
      ecrire("c.ga.dur", 8); ecrire("c.ga.force", 50); ecrire("c.ga.dir", "alternate"); rendu(); valide(); peint();
      verifie(cs54().animationDuration === "8s" && cs54().animationDirection === "alternate", "durée et sens changés sur la page (" + cs54().animationDuration + ", " + cs54().animationDirection + ")");
      const regle54 = compile(P.el, P.aj, P.ord, P.sec).css;
      verifie(/@media \(prefers-reduced-motion:no-preference\)\{@keyframes mepg[^}]*\{/.test(regle54) && /5px/.test(imagesDe(/@keyframes (mepg\w+)/.exec(regle54)[1])), "force à 50 % : le halo de l'étoile est deux fois plus petit, et seulement chez qui accepte le mouvement");
      ecrire("c.ga.force", 100);
      verifie(!P.el[sel].c.ga.im && P.el[sel].c.ga.force === undefined, "force remise à 100 % : rien n'est gardé");
      panneau.querySelector('[data-act="gaOublie"]').click();
      verifie(cs54().animationDuration === "3.5s" && !(P.el[sel] && P.el[sel].c.ga), "« Animation du gabarit » : l'animation d'origine revient");
      bilan.animationGabarit = "réglable";
    }
    choisit(null);
  } finally { choisit(null); while (pile.length > n54) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P54, "animation du gabarit : tout annulé, la page est comme avant");
}
// 55. « Réglages du site » : le nom qu'on tape finit le titre des pages, l'icône en lettres se dessine, l'adresse de contact change partout, une ancienne adresse collée
{
  choisit(null); range(); const P55 = JSON.stringify(P), sales55 = [...sales].sort().join(), site55 = JSON.stringify(store.pages["*/*"] || null), n55 = pile.length;
  try {
    await fenetreSite("site"); const R55 = ATELIER_FENETRE.ouverte("site"), D55 = s => R55.querySelector(s), va55 = r => D55('[data-rub="' + r + '"]').click();
    const met55 = (s, v) => { const i = D55(s); i.focus(); i.value = v; ["input", "change"].forEach(t => i.dispatchEvent(new Event(t, { bubbles: true }))); return new Promise(f => setTimeout(f, 60)); };
    await attends(() => D55(".rgs-onglet [data-titre]").textContent !== "Sans titre", "les titres du gabarit");
    await met55('[data-c="nom"]', "Cirque d'essai"); const t55 = [...R55.querySelectorAll(".rgs-onglet [data-titre]")].map(e => e.textContent);
    verifie(reglagesSite().nom === "Cirque d'essai" && t55.some(t => /Cirque d'essai$/.test(t)), "le nom du site finit le titre des pages (" + t55.join(" / ") + ")");
    va55("icone"); D55('[data-sorte="lettres"]').click();
    const vu55 = () => { const c = D55("[data-scene]"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let fond = 0, encre = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 200) d[i] < 60 && d[i + 2] < 80 ? encre++ : fond++; } return d[3] === 0 && fond > 60000 && encre > 3000; };
    await attends(vu55, "l'icône en lettres"); verifie(reglagesSite().icone.l === "C" || reglagesSite().icone.l === "D", "l'icône : l'initiale du nom, dessinée, ses coins arrondis (" + reglagesSite().icone.l + ")");
    const avant55 = mailSite(); va55("contact"); await met55('[data-c="mail"]', "essai@exemple.ch");
    verifie(mailSite() === "essai@exemple.ch" && doc.querySelector("script[data-formulaires]").getAttribute("data-mail") === "essai@exemple.ch" && (!avant55 || !doc.body.innerHTML.includes(avant55)), "l'adresse de contact change dans la page ouverte");
    va55("anciennes"); const k55 = anciennesSite().length; D55('[data-a="plus"]').click(); await met55('[data-i="' + k55 + '"] [data-de]', "https://www.exemple.ch/Vieille Page/"); await met55('[data-i="' + k55 + '"] [data-vers]', "contact.html");
    verifie(JSON.stringify(anciennesSite()[k55]) === '{"de":"/Vieille%20Page","vers":"contact.html"}', "une ancienne adresse collée entière mène à une page (" + JSON.stringify(anciennesSite()[k55]) + ")");
  } finally { ATELIER_FENETRE.ferme("site"); changeMail(""); regleSite(s => { for (const c in s) delete s[c]; Object.assign(s, ((JSON.parse(site55) || {}).page || {}).site); }); }
  verifie(JSON.stringify(P) === P55 && pile.length === n55 && [...sales].sort().join() === sales55 && JSON.stringify(store.pages["*/*"] || null) === site55, "réglages du site : tout remis, la page est comme avant (" + [...sales].join() + ")");
}
// 86. « Recevoir les messages par mail » (Réglages du site › Contact) : le guide pas à pas, le code à coller chez Google, l'adresse du script vérifiée, le mail d'essai, la mise à jour, face à un faux script Google
{
  choisit(null); range(); const P86 = JSON.stringify(P), sales86 = [...sales].sort().join(), site86 = JSON.stringify(store.pages["*/*"] || null), fetch86 = window.fetch, postes86 = [];
  const U86 = "https://script.google.com/macros/s/AKfycbESSAIESSAIESSAIESSAI12345/exec";
  let rep86 = { ok: true, service: "atelier-formulaires", version: EnvoiFormulaires.VERSION, sites: [] };
  window.fetch = function (u, o) {      // le faux script : rien ne part chez Google pendant l'essai
    if (!/^https:\/\/script\.google\.com\//.test(String(u))) return fetch86.apply(this, arguments);
    if (o && o.method === "POST") { postes86.push(JSON.parse(o.body)); return Promise.resolve(new Response('{"ok":true,"vers":"demandee"}')); }
    return Promise.resolve(new Response(JSON.stringify(rep86)));
  };
  try {
    await fenetreSite("contact"); const R86 = ATELIER_FENETRE.ouverte("site"), D86 = s => R86.querySelector(s), texte86 = () => R86.querySelector(".rgs-corps").textContent;
    const clic86 = async s => { D86(s).click(); await new Promise(f => setTimeout(f, 60)); };
    verifie(!envoiSite() && !!D86('[data-a="envoi-guide"]'), "Contact, sans envoi direct : le guide est proposé");
    await clic86('[data-a="envoi-guide"]'); verifie(/étape 1 sur 5/.test(texte86()), "le guide s'ouvre à la première de ses cinq étapes");
    await clic86('[data-a="envoi-apres"]'); const code86 = D86(".rgs-code textarea").value, ici86 = (fabriqueSite().adresse || reglagesSite().adresse || "").replace(/\/+$/, "");
    verifie(/function doPost/.test(code86) && /var VERSION = \d+;/.test(code86) && (!ici86 || code86.includes(JSON.stringify(ici86))), "le code à coller chez Google porte l'adresse du site (" + ici86 + ")");
    rep86.sites = JSON.parse(/var SITES = (\[.*\]);/.exec(code86)[1]);
    await clic86('[data-a="envoi-apres"]'); const a86 = D86(".rgs-va a");
    verifie(a86 && a86.target === "_blank" && /^https:\/\/script\.google\.com\//.test(a86.href), "un lien ouvre Google Apps Script dans le navigateur");
    await clic86('[data-a="envoi-apres"]'); await clic86('[data-a="envoi-apres"]');
    const c86 = D86('[data-c="envoi-colle"]'); c86.focus(); c86.value = U86; ["input", "change"].forEach(t => c86.dispatchEvent(new Event(t, { bubbles: true })));
    await clic86('[data-a="envoi-verifie"]'); await attends(() => /Le script répond/.test(texte86()), "la réponse du script");
    verifie(envoiSite() === U86 && doc.querySelector("script[data-formulaires]").getAttribute("data-envoi") === U86, "il répond : son adresse est gardée, la page ouverte s'en sert");
    await clic86('[data-a="envoi-essai"]'); await attends(() => /Mail d'essai parti/.test(texte86()), "le mail d'essai");
    verifie(postes86.length === 1 && postes86[0].formulaire === "essai" && postes86[0].a === mailSite(), "le mail d'essai part par le script, à l'adresse de contact du site");
    await clic86('[data-a="envoi-ferme"]'); rep86 = { ok: true, service: "atelier-formulaires", version: 0, sites: rep86.sites };
    await clic86('[data-a="envoi-verifie"]'); await attends(() => /version plus ancienne/.test(texte86()), "un script d'avant");
    await clic86('.rgs-etat [data-a="envoi-maj"]'); verifie(/étape 1 sur 4/.test(texte86()), "un script d'avant : sa mise à jour est guidée");
    await clic86('[data-a="envoi-ferme"]');
    const f86 = D86('[data-c="envoi"]'); f86.focus(); f86.value = ""; ["input", "change"].forEach(t => f86.dispatchEvent(new Event(t, { bubbles: true })));
    await attends(() => !!D86('[data-a="envoi-guide"]'), "le guide, de nouveau");
    verifie(!envoiSite() && !doc.querySelector("script[data-formulaires]").hasAttribute("data-envoi"), "adresse effacée : les formulaires ouvrent de nouveau la messagerie du visiteur");
  } finally { window.fetch = fetch86; ATELIER_FENETRE.ferme("site"); regleSite(s => { for (const c in s) delete s[c]; Object.assign(s, ((JSON.parse(site86) || {}).page || {}).site); }); poseMail(); }
  verifie(JSON.stringify(P) === P86 && [...sales].sort().join() === sales86 && JSON.stringify(store.pages["*/*"] || null) === site86, "envoi direct : tout remis, la page est comme avant (" + [...sales].join() + ")");
}
// 56. L'alignement du texte dans un bouton, que sa boîte tient au milieu.
{
  const n56 = pile.length, P56 = JSON.stringify(P), marges56 = e => { const g = doc.createRange(); g.selectNodeContents(e.firstElementChild || e); const b = g.getBoundingClientRect(), q = e.getBoundingClientRect(); return [b.left - q.left, q.right - b.right].map(Math.round); };
  try {
    for (const [nom56, genre56] of [["bouton", "plein"], ["boutonContour", "contour"], ["boutonRond", "arrondi"], ["boutonTexte", "lien"]]) {
      NOUVEAUX[nom56](); ecrire("g.w", 420); ecrire("g.rot", 0); rendu(); peint();
      const e56 = trouve(sel), vu56 = {};
      ["left", "center", "right", "justify"].forEach(v => { panneau.querySelector(`[data-k="c.align"][data-v="${v}"]`).click(); vu56[v] = marges56(trouve(sel)); });
      const nu56 = nom56 === "boutonTexte" ? 0 : 4;
      verifie(vu56.left[0] >= nu56 && vu56.left[0] < 30 && vu56.left[1] > 150 && vu56.right[1] >= nu56 && vu56.right[1] < 30 && vu56.right[0] > 150 && Math.abs(vu56.center[0] - vu56.center[1]) <= 2 && vu56.justify[0] < 30, "bouton " + genre56 + " : le texte va à gauche, au milieu, à droite (" + JSON.stringify(vu56) + ")");
      if (e56) { ecrire("g.pad", 0); ecrire("c.align", "right"); rendu(); verifie(marges56(trouve(sel))[1] <= 3, "bouton " + genre56 + " : une marge choisie à la main remplace celle de l'alignement"); }
    }
    NOUVEAUX.menu(); peint();
    verifie(!panneau.querySelector('[data-k="c.align"]') && panneau.querySelectorAll('[data-k="a.al"][data-v="d"]').length === 2, "un menu : l'alignement de la rubrique « Texte » est celui du menu");
    choisit(null);
  } finally { choisit(null); while (pile.length > n56) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P56, "alignement : tout annulé, la page est comme avant");
}
// 57. Au survol, un dégradé se fond dans la couleur choisie : la couleur posée sous lui ne paraît pas le temps du passage.
{
  const n57 = pile.length, P57 = JSON.stringify(P);
  try {
    NOUVEAUX.bouton(); const c57 = itemDe(sel, true).c;
    c57.deg = { t: "lin", a: 90, c1: "#101040", c2: "#400040" }; c57.sv = { bg: "#000000", duree: 300 }; rendu(); peint();
    const e57 = trouve(sel), cs57 = () => win.getComputedStyle(e57), attend57 = async (f, ms) => { for (let t = 0; t < ms && !f(); t += 100) await new Promise(r => setTimeout(r, 100)); return f(); };
    verifie(/rgb\(16, 16, 64\).*rgb\(64, 0, 64\)/.test(cs57().backgroundImage) && !/151, 129, 255/.test(cs57().backgroundColor), "bouton en dégradé : ses couleurs, et rien de plus clair dessous (" + cs57().backgroundImage + ", " + cs57().backgroundColor + ")");
    montreSurvol(sel);
    verifie(/--mep-f0/.test(cs57().transitionProperty) && /--mep-f1/.test(cs57().transitionProperty), "ses couleurs passent peu à peu (" + cs57().transitionProperty + ")");
    verifie(await attend57(() => /rgb\(0, 0, 0\).*rgb\(0, 0, 0\)/.test(cs57().backgroundImage), 3000), "survolé : le dégradé est devenu la couleur du survol (" + cs57().backgroundImage + ")");
    montreSurvol(null);
    verifie(await attend57(() => /rgb\(16, 16, 64\).*rgb\(64, 0, 64\)/.test(cs57().backgroundImage), 3000), "la souris repart : le dégradé revient");
  } finally { montreSurvol(null); choisit(null); while (pile.length > n57) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P57, "survol d'un dégradé : tout annulé, la page est comme avant");
}
// 70. Un réglage en pixels va plus loin que son curseur : l'arrondi des coins au-delà de 200 px.
{
  const n70 = pile.length, P70 = JSON.stringify(P), curseur70 = k => panneau.querySelector(`input[type=range][data-k="${k}"]`), case70 = k => panneau.querySelector(`input[type=number][data-k="${k}"]`);
  const met70 = (i, v) => { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  try {
    NOUVEAUX.bouton(); ecrire("g.w", 1200); ecrire("g.h", 1000); rendu(); peint();
    met70(curseur70("c.rayon"), 200);
    verifie(+curseur70("c.rayon").max === 300, "arrondi : lâché au bout, le curseur s'allonge (" + curseur70("c.rayon").max + ")");
    met70(curseur70("c.rayon"), 300);
    verifie(win.getComputedStyle(trouve(sel)).borderTopLeftRadius === "300px" && +case70("c.rayon").value === 300, "arrondi de 300 px au curseur");
    met70(case70("c.rayon"), 480);
    verifie(win.getComputedStyle(trouve(sel)).borderTopLeftRadius === "480px" && +curseur70("c.rayon").value === 480, "arrondi de 480 px tapé dans la case, le curseur suit");
    peint();
    verifie(+curseur70("c.rayon").value === 480 && +curseur70("c.rayon").max > 480, "le volet redessiné garde la valeur");
    met70(case70("c.rayon"), "");
    verifie(+curseur70("c.rayon").max === 200, "case vidée : le curseur reprend sa longueur");
    met70(case70("c.rayons.0"), 700);
    verifie(win.getComputedStyle(trouve(sel)).borderTopLeftRadius === "700px", "un coin seul, à 700 px");
    verifie(+curseur70("c.op").max === 1 && !curseur70("c.op").dataset.etend, "l'opacité garde ses bornes");
  } finally { choisit(null); while (pile.length > n70) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P70, "curseurs : tout annulé, la page est comme avant");
}
// 71. Une section raccourcie par le bas : pendant le geste la page ne défile pas sous la souris, et rien ne bouge au-dessus ; au lâcher, elle reprend sa hauteur.
{
  choisit(null); const P71 = JSON.stringify(P), n71 = pile.length, dort71 = ms => new Promise(f => setTimeout(f, ms)), html71 = doc.documentElement;
  try {
    win.scrollTo({ top: 1e6, behavior: "instant" }); await dort71(80); NOUVEAUX.section(); await dort71(80);
    const S71 = trouve(sel), haut71 = () => Math.round(S71.getBoundingClientRect().top + win.scrollY), h71 = html71.scrollHeight, t71 = haut71(); win.scrollTo({ top: 1e6, behavior: "instant" }); peint(); await dort71(80); calqueAJour();      // le cadre se redessine d'habitude à l'image suivante, qui tarde parfois de plus de deux secondes sur le Mac de GitHub : ici tout de suite, comme dans les autres sections
    const y71 = win.scrollY, p71 = document.querySelector("#calque .poignee.s"); verifie(p71, "la section ajoutée a sa poignée du bas (" + sel + ")");
    const r71 = p71.getBoundingClientRect(), va71 = (type, dy, c) => c.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, clientX: r71.left + 4, clientY: r71.top + 3 + dy, button: 0, view: window }));
    va71("mousedown", 0, p71); for (let i = 1; i <= 8; i++) { va71("mousemove", -15 * i, window); await dort71(16); }
    verifie(S71.offsetHeight < 500 && Math.abs(win.scrollY - y71) < 1 && haut71() === t71, "section raccourcie sous la souris : la page ne défile pas (" + [S71.offsetHeight, y71, win.scrollY] + ")");
    va71("mouseup", -120, window); await dort71(200);
    verifie(!html71.style.minHeight && html71.scrollHeight < h71 && haut71() === t71, "au lâcher, la page reprend sa hauteur (" + h71 + " puis " + html71.scrollHeight + ")");
  } finally { choisit(null); while (pile.length > n71) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P71, "section raccourcie : tout annulé, la page est comme avant");
}
// 72. « Pousser » : un objet que la ligne traverse part en entier avec ce qui est dessous, et se montre avant qu'on tire ; ⌥ le laisse en place.
{
  choisit(null); const P72 = JSON.stringify(P), n72 = pile.length, haut72 = s => Math.round(rectPage(trouve(s)).t);
  try {
    NOUVEAUX.section(); const S72 = sel; ajoute("bouton", { html: "Au-dessus", href: "#" }, 200, 40); const b72 = sel; ajoute("forme", { forme: "rect" }, 200, 200); const f72 = sel;
    [[b72, 300, 40], [f72, -300, 60]].forEach(([s, x, y]) => { const g = P.el[s][appareil]; g.x = x - 100; g.y = y; g.acc = "c"; delete g.accy; }); rendu(); valide(); choisit(null); prendOutil("pousser");
    win.scrollTo({ top: Math.max(0, haut72(S72) - 200), behavior: "instant" }); const r72 = rectPage(trouve(S72)), x72 = (r72.l + r72.r) / 2, y72 = r72.t + 160 - win.scrollY, A72 = [haut72(b72), haut72(f72), trouve(S72).offsetHeight];
    const tire72 = plus => { const e = doc.elementFromPoint(x72, y72); souris("mousemove", x72, y72, e, plus); calqueAJour(); const n = document.querySelectorAll("#calque .pousse-part.traverse").length; souris("mousedown", x72, y72, e, plus); souris("mousemove", x72, y72 + 30, e, plus); souris("mousemove", x72, y72 + 60, e, plus); souris("mouseup", x72, y72 + 60, e, plus); return [n, haut72(b72) - A72[0], haut72(f72) - A72[1], trouve(S72).offsetHeight - A72[2]].join(); };
    const un72 = tire72(); verifie(un72 === "1,0,60,60", "« Pousser » : l'objet traversé par la ligne est entouré et descend en entier, ce qui est au-dessus reste (" + un72 + ")"); recule(pile, avenir);
    const deux72 = tire72({ altKey: true }); verifie(deux72 === "0,0,0,60", "⌥ : il reste en place, la section s'allonge (" + deux72 + ")");
  } finally { prendOutil("edit"); choisit(null); while (pile.length > n72) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P72, "« Pousser » : tout annulé, la page est comme avant");
}
// 73. Les sections ajoutées : glissée, une section se range parmi les autres ; ⌘ la décale ; une voisine supprimée, elles se recollent.
{
  choisit(null); const P73 = JSON.stringify(P), n73 = pile.length, T73 = [];
  const la73 = () => T73.map(s => trouve(s)).filter(Boolean).map(rectPage).sort((a, b) => a.t - b.t), colle73 = () => la73().every((r, i, l) => !i || Math.abs(r.t - l[i - 1].b) < 2), rang73 = () => T73.filter(trouve).sort((a, b) => rectPage(trouve(a)).t - rectPage(trouve(b)).t).map(s => T73.indexOf(s)).join("");
  const tire73 = (s, dy, plus) => { choisit(trouve(s)); win.scrollTo({ top: Math.max(0, rectPage(trouve(s)).t - 300), behavior: "instant" }); const r = trouve(s).getBoundingClientRect(), x = r.left + 30, y = r.top + 14, e = doc.elementFromPoint(x, y); souris("mousedown", x, y, e, plus); souris("mousemove", x, y + dy / 2, e, plus); souris("mousemove", x, y + dy, e, plus); souris("mouseup", x, y + dy, e, plus); };
  try {
    win.scrollTo({ top: 1e6, behavior: "instant" }); for (let i = 0; i < 3; i++) { NOUVEAUX.section(); T73.push(sel); ecrire("g.h", 300); rendu(); valide(); }
    verifie(colle73() && rang73() === "012", "trois sections posées, collées (" + rang73() + ")");
    tire73(T73[0], 380); verifie(colle73() && rang73() === "102", "une section glissée se range après sa voisine (" + rang73() + ")");
    tire73(T73[2], -70, { metaKey: true }); verifie(!colle73() && decalage(trouve(T73[2])) === -70 && !!panneau.querySelector('[data-act="recolle"]'), "⌘ : elle se pose par-dessus, le volet propose « Recoller »");
    { const r = rang73(), y = geoDe(T73[1]).y; choisit(trouve(T73[1])); passeSurvol(true); tire73(T73[1], 380); passeSurvol(false); verifie(rang73() === r && geoDe(T73[1]).y === y, "en mode Survol, glisser ne range pas la section"); }
    choisit(trouve(T73[0])); supprimer(); verifie(colle73() && rang73() === "12", "la voisine supprimée, les deux autres se touchent (" + rang73() + ")");
  } finally { choisit(null); while (pile.length > n73) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P73, "sections : tout annulé, la page est comme avant");
}
// 74. « Mettre au premier plan » passe aussi devant ce qui déborde de la section voisine, même quand un séparateur est glissé derrière le contenu.
{
  choisit(null); const P74 = JSON.stringify(P), n74 = pile.length;
  try {
    win.scrollTo({ top: 1e6, behavior: "instant" }); const S = [], O = [];
    for (let i = 0; i < 2; i++) { NOUVEAUX.section(); S.push(sel); ecrire("g.h", 300); NOUVEAUX.bouton(); O.push(sel); const g = geoDe(sel, true); Object.assign(g, { ancre: S[i], x: 100, y: i ? -60 : 200, w: 300, h: 200 }); delete g.acc; delete g.accy; if (!i) g.z = 9; rendu(); valide(); }
    choisit(trouve(S[1])); NOUVEAUX["sep:vague"](); const v = sel; geoDe(v, true).z = -1; rendu(); valide();
    const dessus74 = () => { const r = trouve(O[1]).getBoundingClientRect(); win.scrollBy({ top: r.top - 300, behavior: "instant" }); const q = trouve(O[1]).getBoundingClientRect(), e = doc.elementsFromPoint(q.left + 150, q.top + 30).map(x => x.closest("mep-a")).find(Boolean); return e ? O.indexOf(selecteur(e)) : -1; }, z74 = s => parseInt(win.getComputedStyle(trouve(s)).zIndex);
    verifie(dessus74() === 0, "l'objet du dessus déborde sur celui du dessous (" + dessus74() + ")");
    choisit(trouve(O[1])); plan("avant"); verifie(dessus74() === 1 && geoDe(S[1]).z == null, "au premier plan, il passe devant la section voisine (" + dessus74() + ", " + z74(O[1]) + ")");
    verifie(z74(v) > 0 && z74(v) < z74(O[1]), "le séparateur glissé derrière reste entre le fond et le contenu (" + z74(v) + ")");
  } finally { choisit(null); while (pile.length > n74) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P74, "premier plan : tout annulé, la page est comme avant");
}
// 75. La zone qui contient toutes les sections ne se supprime pas et ne se masque pas.
{
  const Z75 = doc.querySelector("#mep-page") || doc.querySelector("main"), P75 = JSON.stringify(P);
  if (Z75) { const h = Z75.offsetHeight; choisit(Z75); supprimer(); masque(); verifie(JSON.stringify(P) === P75 && Z75.offsetHeight === h && h > 0, "« Page » choisie, Supprimer et Masquer ne font rien disparaître"); choisit(null); }
}
// 76. « D'un cran » passe un objet à la fois, les calques montrent l'ordre dessiné, et un séparateur vu devant un rectangle se choisit d'un clic.
{
  choisit(null); const P76 = JSON.stringify(P), n76 = pile.length;
  try {
    win.scrollTo({ top: 1e6, behavior: "instant" });
    NOUVEAUX.section(); const S = sel; ecrire("g.h", 500); NOUVEAUX["sep:pointe"](); const V = sel; choisit(trouve(S)); NOUVEAUX.rectangle(); const R = sel, g = geoDe(R, true); delete g.acc; delete g.accy; Object.assign(g, { x: 0, y: 0, w: 1200, h: 500 }); rendu(); valide();
    const ordre76 = () => { peintCalques(); return lignes.map(selecteur).filter(s => s === V || s === R).map(s => s === V ? "séparateur" : "rectangle").join(" > "); };
    verifie(ordre76() === "rectangle > séparateur", "calques : le rectangle ajouté est au-dessus (" + ordre76() + ")");
    choisit(trouve(R)); plan("derriere"); verifie(ordre76() === "séparateur > rectangle", "un seul cran le passe derrière le séparateur, et les calques suivent (" + ordre76() + ")");
    { const z = geoDe(R).z; plan("derriere"); verifie(geoDe(R).z === z, "derrière tout ce qu'il touche, un cran de plus ne change rien (" + z + ", " + geoDe(R).z + ")"); }
    choisit(null); peint(); trouve(V).scrollIntoView({ block: "center", behavior: "instant" }); const r = trouve(V).getBoundingClientRect(), x = r.left + r.width / 2, e = [0.15, 0.85].map(k => doc.elementFromPoint(x, r.top + r.height * k)).map(q => q && q.closest("mep-a")).map(q => q && selecteur(q));
    verifie(e.includes(V), "sous la souris, le tracé du séparateur est devant le rectangle");
    deplaceCalque(trouve(R), trouve(V), true); verifie(ordre76() === "rectangle > séparateur", "glissé au-dessus dans la liste, il y reste (" + ordre76() + ")");
  } finally { choisit(null); while (pile.length > n76) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P76, "ordre des calques : tout annulé, la page est comme avant");
}
// 58. la barre d'outils : ses lettres, « Découper » (points, côté, courbe, forme de départ), « Main », « Texte » qui pose un texte et le reprend s'il reste tel quel
{
  choisit(null); range(); const P58 = JSON.stringify(P), n58 = pile.length, dort58 = async n => { await new Promise(f => setTimeout(f, n)); calqueAJour(); };      // le contour se redessine à l'image suivante, et ce Mac peut en espacer deux de plus que l'attente
  const touche58 = (k, type) => document.body.dispatchEvent(new KeyboardEvent(type || "keydown", { key: k, bubbles: true, cancelable: true })), enMain58 = () => document.querySelector("#mode .on").dataset.v;
  const appli58 = (t, x, y, c, plus) => (c || window).dispatchEvent(new MouseEvent(t, Object.assign({ bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, detail: 1, view: window }, plus || {})));
  const la58 = p => { const o = scene.getBoundingClientRect(), z = vueForme(trouve(sel)).vers(p); return [o.left + z[0], o.top + z[1]]; }, forme58 = () => formeDepart(sel), clip58 = () => win.getComputedStyle(trouve(sel)).clipPath;
  const glisse58 = async (sur, a, b, plus) => { appli58("mousedown", a[0], a[1], sur, plus); if (b) { appli58("mousemove", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, null, plus); appli58("mousemove", b[0], b[1], null, plus); } appli58("mouseup", (b || a)[0], (b || a)[1], null, plus); await dort58(60); };
  const points58 = () => [...document.querySelectorAll("#calque .point:not(.futur)")];
  try {
    const lettres58 = ["p", "t", "c", "h", "n", "v"].map(k => { touche58(k); return enMain58(); }).join();
    verifie(lettres58 === "pousser,texte,decouper,main,nav,edit" && mode === "edit" && document.querySelectorAll("#mode button").length === 6, "la barre d'outils et ses lettres (" + lettres58 + ")");
    const image58 = [...doc.querySelectorAll("main img")].find(e => !mediaDeFond(e) && !e.closest("mep-a") && e.offsetWidth > 150 && e.offsetHeight > 120); amene(image58, "center"); await dort58(120);
    touche58("c"); const r58 = image58.getBoundingClientRect(), x58 = r58.left + r58.width / 2, y58 = r58.top + r58.height / 2, sur58 = doc.elementFromPoint(x58, y58); souris("mousedown", x58, y58, sur58, { detail: 1 }); souris("mouseup", x58, y58, sur58, { detail: 1 }); await dort58(80);
    verifie(!!sel && points58().length === 4 && !document.querySelector("#dec-barre").hidden && JSON.stringify(P) === P58, "« Découper » : un clic sur une image montre son contour et quatre points, sans rien changer (" + [points58().length, outil, sel, refusForme()].join(" ; ") + ")");
    const p58 = la58([0, 0]); await glisse58(points58()[0], p58, [p58[0] + 40, p58[1] + 30], { metaKey: true });
    const v58 = la58(forme58().p[0]); verifie(Math.hypot(v58[0] - p58[0] - 40, v58[1] - p58[1] - 30) < 2 && /^polygon/.test(clip58()) && JSON.stringify(P.el[sel].m.tr) === JSON.stringify(P.el[sel].d.tr), "un point suit la souris, la découpe aussi, et le téléphone suit l'ordinateur");
    const c58 = la58([50, 100]); await glisse58(document.querySelectorAll("#calque .cote")[2], c58);
    verifie(forme58().p.length === 5 && points58().length === 5, "un clic sur le contour pose un point"); document.querySelector('#dec-barre [data-dt="c"]').click(); await dort58(60);
    verifie(forme58().p[3][2] === "c" && document.querySelectorAll("#calque .tige").length === 2, "ce point devient une courbe, avec ses deux tiges");
    const b58 = forme58().p[3], u58 = la58([b58[0], b58[1]]); await glisse58(points58()[3], u58); await glisse58(points58()[3], u58, null, { detail: 2 }); verifie(forme58().p.length === 4, "un double-clic sur le point le retire");
    document.querySelector('#dec-barre [data-d="formes"]').click(); document.querySelector('#dec-barre [data-df="ellipse"]').click(); await dort58(60);
    verifie(forme58().p.length === 4 && forme58().p.every(p => p[2] === "c") && clip58().split(",").length > 30, "partir d'une forme : un ovale, en quatre courbes (" + clip58().split(",").length + " points à l'écran)");
    document.querySelector('#dec-barre [data-d="sans"]').click(); await dort58(60); verifie(clip58() === "none" && points58().length === 4, "« Retirer la découpe » rend l'image entière");
    document.querySelector('#dec-barre [data-d="ok"]').click(); verifie(enMain58() === "edit" && !!sel && document.querySelector("#dec-barre").hidden, "« Terminé » revient à « Libre »");
    choisit(null); const y0_58 = win.scrollY; touche58(" "); const main58 = enMain58(); souris("mousedown", 300, 400, doc.body); souris("mousemove", 300, 300, doc.body); await dort58(60); const y1_58 = win.scrollY; souris("mouseup", 300, 300, doc.body); touche58(" ", "keyup");
    verifie(main58 === "main" && enMain58() === "edit" && Math.abs(y1_58 - y0_58 - 100) < 2, "la barre d'espace tenue : la main tire la page (" + (y1_58 - y0_58) + " px)");
    win.scrollTo({ top: 0, behavior: "instant" }); await dort58(80); const nb58 = P.aj.length; let vide58 = null; for (let y = 90; y < win.innerHeight - 60 && !vide58; y += 17) for (let x = 40; x < win.innerWidth - 400 && !vide58; x += 37) { const e = doc.elementFromPoint(x, y); if (e && e.closest("main") && !texteDirect(e) && !MEDIA.test(e.tagName) && !e.closest("a,button,nav,mep-a,svg")) vide58 = [x, y, e]; }
    touche58("t"); souris("mousedown", ...vide58); souris("mouseup", ...vide58); await dort58(80);
    const neuf58 = P.aj.length === nb58 + 1 && !!enTexte, pose58 = trouve(sel).getBoundingClientRect(); if (enTexte) enTexte.innerHTML = "Bonjour"; finTexte();
    verifie(neuf58 && Math.abs(pose58.left - vide58[0]) < 3 && P.aj[nb58].data.html === "Bonjour" && enMain58() === "edit", "« Texte » : un clic dans le vide pose un texte là, et une fois écrit on revient à « Libre »");
    touche58("t"); souris("mousedown", ...vide58); souris("mouseup", ...vide58); finTexte(); touche58("v");
    verifie(P.aj.length <= nb58 + 1, "un texte neuf laissé tel quel ne reste pas");
  } finally { outilTenu = null; prendOutil("edit"); choisit(null); while (pile.length > n58) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P58 && outil === "libre", "barre d'outils : tout annulé, la page est comme avant");
}
// 59. « Pousser » (dans le vide, par un objet, la section seule, en remontant, Échap) et « Options » (écritures et cadre, cadres montrés)
{
  choisit(null); range(); const P59 = JSON.stringify(P), n59 = pile.length, opt59 = Object.assign({}, OPT), haut59 = e => rectPage(e).t, avant59 = () => { while (pile.length > n59) recule(pile, avenir); };
  const H59 = [...doc.querySelectorAll("main p")].find(e => { const p = e.previousElementSibling, S = sectionDe(e); return texteDirect(e) && p && texteDirect(p) && win.getComputedStyle(p).position === "static" && S && S.nextElementSibling && e.offsetHeight > 20 && !e.closest("mep-a"); });
  const s59 = selecteur(H59), S59 = sectionDe(H59), t59 = () => trouve(s59), apres59 = S59.nextElementSibling, bas59 = () => rectPage(S59).b, mesure59 = () => [haut59(t59()), haut59(t59().previousElementSibling), bas59(), haut59(apres59)].map(v => Math.round(v * 10) / 10);
  const tire59 = (y, dy, plus) => { const x = rectPage(t59()).l + 20, e = doc.elementFromPoint(x, y - win.scrollY); souris("mousemove", x, y - win.scrollY, e); souris("mousedown", x, y - win.scrollY, e); souris("mousemove", x, y - win.scrollY + dy / 2, e, plus); souris("mousemove", x, y - win.scrollY + dy, e, plus); };
  const lache59 = () => souris("mouseup", 10, 10, doc.body), pres59 = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1.2);
  try {
    win.scrollTo({ top: Math.max(0, haut59(H59) - 300), behavior: "instant" }); prendOutil("pousser"); const A59 = mesure59();
    tire59(A59[0] + 8, 60); lache59(); const B59 = mesure59();
    verifie(pres59(B59, [A59[0] + 60, A59[1], A59[2] + 60, A59[3] + 60]), "« Pousser » : pris par un texte, il descend avec tout ce qui est dessous, la section s'allonge (" + A59 + " ; " + B59 + ")");
    tire59(B59[0] + 8, -400); const libre59 = poussee.K.libre, dy59 = poussee.dy; lache59(); const C59 = mesure59();
    verifie(dy59 === -libre59 && libre59 > 0 && libre59 < 400 && Math.abs(C59[0] - B59[0] + libre59) < 1.2 && Math.abs(C59[1] - A59[1]) < 1.2, "en remontant, il s'arrête sous ce qui est au-dessus (" + libre59 + " px ; " + C59 + ")"); avant59();
    tire59(A59[0] + 8, 80); document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); lache59();
    verifie(pres59(mesure59(), A59) && pile.length === n59 && outil === "pousser", "Échap pendant le geste : tout revient");
    win.scrollTo({ top: Math.max(0, A59[2] - 400), behavior: "instant" }); tire59(A59[2] - 3, 50); lache59(); const D59 = mesure59();
    verifie(pres59(D59, [A59[0], A59[1], A59[2] + 50, A59[3] + 50]), "près du bas : la section s'étire, son contenu ne bouge pas (" + D59 + ")"); avant59(); prendOutil("edit");
    await Options.ouvre(); const F59 = window.ATELIER_FENETRE.ouverte("options"), clic59 = q => F59.querySelector(q).click();
    const taille59 = (cl, dx, dy, plus) => { win.scrollTo({ top: Math.max(0, haut59(t59()) - 300), behavior: "instant" }); choisit(t59()); calqueAJour(); const h = document.querySelector("#calque .poignee." + cl), r = h.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, ev = (t, c, X, Y) => c.dispatchEvent(new MouseEvent(t, Object.assign({ bubbles: true, cancelable: true, clientX: X, clientY: Y, button: 0, view: window }, plus || {}))); ev("mousedown", h, x, y); ev("mousemove", window, x + dx, y + dy); ev("mouseup", window, x + dx, y + dy); const f = parseFloat(win.getComputedStyle(t59()).fontSize); avant59(); return f; };
    const f59 = parseFloat(win.getComputedStyle(t59()).fontSize), un59 = [taille59("se", 40, 10), taille59("e", 40, 0), taille59("e", 40, 0, { shiftKey: true })]; clic59('[data-oc="txt"][data-v="bords"]'); const deux59 = taille59("e", 40, 0); clic59('[data-oc="txt"][data-v="non"]'); const trois59 = taille59("se", 40, 10);
    verifie(un59[0] > f59 && un59[1] === f59 && un59[2] > f59 && deux59 > f59 && trois59 === f59, "« Options » : les écritures grandissent par les coins, par tous les bords, ou jamais (" + [f59, un59, deux59, trois59] + ")");
    clic59('[data-ob="cadres"]'); verifie(win.getComputedStyle(t59()).outlineStyle === "dashed", "« Options » : les cadres de tous les objets se montrent"); clic59("[data-od]");
    verifie(OPT.txt === "coins" && !OPT.cadres && win.getComputedStyle(t59()).outlineStyle !== "dashed", "« Remettre comme au départ »");
  } finally { window.ATELIER_FENETRE.ferme("options"); Object.keys(OPT).forEach(k => regleOption(k, opt59[k])); montreCadres(); prendOutil("edit"); avant59(); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P59 && outil === "libre", "« Pousser » et « Options » : tout annulé, la page est comme avant");
}
// 60. le mode « Survol » : le bouton de la barre, tout le volet règle la version survolée, les points, ce qui est grisé, le retour en Normal
{
  choisit(null); const P60 = JSON.stringify(P), n60 = pile.length, cs60 = () => win.getComputedStyle(trouve(sel)), dort60 = ms => new Promise(f => setTimeout(f, ms));
  const met60 = (k, v) => { const i = panneau.querySelector(`input[data-k="${k}"]:not([type=range])`); i.value = v; ["input", "change"].forEach(t => i.dispatchEvent(new Event(t))); };
  try {
    ajoute("bouton", { html: "Essai du survol", href: "#" }, 300, 60, { c: { color: "#ffffff", bg: "#9781ff", sv: { bdc: "#ff0000", duree: 0 } } });
    await dort60(150); const s60 = sel;
    document.querySelector('#etat-survol [data-v="sv"]').click(); await dort60(900);
    verifie(enSurvol && document.body.classList.contains("en-survol") && survolMontre === sel && !!panneau.querySelector(".sv-bandeau"), "bouton « Survol » : le mode, l'objet montré survolé, le bandeau");
    verifie(lire("c.bd.c") === "#ff0000", "la couleur de bordure d'un survol d'avant se lit dans « Bordure »");
    met60("c.color", "#00ff00"); met60("g.fs", 33); await dort60(100);
    const c60 = P.el[sel].c;
    verifie(c60.color === "#ffffff" && c60.sv.color === "#00ff00" && c60.sv.fs === 33 && !((P.el[sel].d || {}).fs), "couleur et taille réglées en Survol : dans c.sv, l'allure normale intacte");
    verifie(cs60().color === "rgb(0, 255, 0)" && cs60().fontSize === "33px", "la page montre la version survolée (" + cs60().color + ", " + cs60().fontSize + ")");
    const pt60 = panneau.querySelector('[data-k="c.color"]').closest(".rang").querySelector(".sv-pt");
    verifie(pt60 && !pt60.hidden, "un point sur la couleur réglée au survol");
    calqueAJour(); verifie(!!document.querySelector("#calque .boite.survole .poignee.se") && win.getComputedStyle(document.querySelector("#calque .boite.survole")).outlineStyle === "dashed", "en Survol : les poignées sont là, le cadre jaune est un trait écarté");
    const w60 = (P.el[sel].d || {}).w; met60("g.w", w60 + 60); await dort60(100);
    verifie(P.el[sel].c.sv.dw === 60 && P.el[sel].d.w === w60 && Math.round(trouve(sel).offsetWidth) === w60 + 60, "« Largeur » en Survol : la largeur survolée, la normale intacte (" + [w60, P.el[sel].c.sv.dw, trouve(sel).offsetWidth] + ")");
    verifie(!!panneau.querySelector('.sv-bandeau input[data-k="c.sv.duree"]'), "la durée du passage dans le bandeau jaune");
    pt60.click(); await dort60(100);
    verifie(P.el[sel].c.sv.color == null && cs60().color === "rgb(255, 255, 255)", "clic sur le point : la couleur de survol annulée");
    const css60 = compile(P.el, P.aj, P.ord, P.sec).css;
    verifie(/:hover\{[^}]*font-size:33px/.test(css60) && /:hover\{[^}]*border-color:#ff0000/.test(css60) && /:hover\{[^}]*width:\d+px/.test(css60), "la page fabriquée : taille du texte, bordure et largeur au survol");
    choisit(null); choisit(trouve(s60)); verifie(enSurvol && survolMontre === sel, "choisi de nouveau : toujours montré survolé");
    NOUVEAUX.texte(); await dort60(200); const r60 = sel, vu60 = () => win.getComputedStyle(trouve(r60)).visibility;
    verifie(r60 !== s60 && P.el[r60].svpar === s60 && /body:has\([^)]*:hover\)/.test(compile(P.el, P.aj, P.ord, P.sec).css), "un texte ajouté en mode Survol n'apparaît qu'au survol du bouton");
    choisit(trouve(s60)); passeSurvol(false); choisit(null); await dort60(1100); const cache60 = vu60(); choisit(trouve(s60)); passeSurvol(true); await dort60(900);
    verifie(cache60 === "hidden" && vu60() === "visible", "caché d'ordinaire, montré quand le bouton est montré survolé (" + cache60 + ", " + vu60() + ")");
    choisit(trouve(r60)); peint(); await dort60(300); const x60 = (P.el[r60].d || {}).x || 0;
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })); await dort60(300);
    verifie(enSurvol && survolMontre === s60 && vu60() === "visible" && ((P.el[r60].d || {}).x || 0) === x60 + 1 && !((P.el[r60].c || {}).sv || {}).dx, "le texte qui apparaît, choisi en Survol : son bouton montré survolé, la flèche le déplace pour de vrai (" + [survolMontre === s60, vu60(), x60, (P.el[r60].d || {}).x] + ")");
    P.el[r60].c.sv = Object.assign({}, P.el[r60].c.sv, { ap: "bas", duree: 300 }); rendu(); const L60 = liensSurvol();
    verifie(compile(P.el, P.aj, P.ord, P.sec).css.includes(`${r60}:not([data-mep-vu]){transform:translateY(40px)!important}`) && L60 && L60.traits.some(t => t.sorte === "apparait"), "le texte qui apparaît : il monte en apparaissant, un trait pointillé le relie au bouton");
    passeSurvol(false); choisit(null); NOUVEAUX.rectangle(); await dort60(200); const b60 = sel, bx60 = () => trouve(b60).getBoundingClientRect().left, x0b60 = bx60();
    choisit(trouve(s60)); passeSurvol(true); await dort60(600); choisit(trouve(b60)); peint(); await dort60(200);
    verifie(enSurvol && svPin === s60 && survolMontre === s60 && sel === b60 && /Survol de «/.test(panneau.querySelector(".sv-bandeau").textContent), "un autre objet choisi en Survol : le bouton reste épinglé, le bandeau dit « Survol de »");
    met60("g.x", lireIci("g.x") + 80); await dort60(400);
    const L60b = liensSurvol(), css60b = compile(P.el, P.aj, P.ord, P.sec).css;
    verifie(P.el[b60].svx === s60 && (P.el[b60].c.svx || {}).dx > 0 && bx60() > x0b60 + 20 && css60b.includes(`body:has(${s60}:hover) ${b60}`) && L60b.traits.some(t => t.sorte === "change" && t.coul !== "#ffd84a"), "le rectangle déplacé au survol du bouton : sa place survolée à lui, vue dans la page, une ligne de couleur (" + [JSON.stringify(P.el[b60].c.svx), x0b60, bx60()] + ")");
    panneau.querySelector('.sv-bandeau [data-sv="lui"]').click(); await dort60(200);
    verifie(svPin === b60 && survolMontre === b60, "« Son survol à lui » : le rectangle devient l'objet survolé");
    choisit(trouve(s60));
    passeSurvol(false); await dort60(700);
    verifie(!enSurvol && !survolMontre && cs60().fontSize !== "33px", "retour en Normal : l'allure normale");
    bilan.survol = "mode complet";
  } finally { passeSurvol(false); choisit(null); while (pile.length > n60) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P60, "mode Survol : tout annulé, la page est comme avant");
}
// 61. les tablettes : tout seul, réglé à part, retour à l'automatique
{
  choisit(null); range(); const P61 = JSON.stringify(P), n61 = pile.length, vue61 = async v => { document.querySelector(`#appareil [data-v="${v}"]`).click(); await dort61(350); }, dort61 = ms => new Promise(f => setTimeout(f, ms));
  const boite61 = s => { const r = rectPage(trouve(s)); return { l: r.l, t: r.t, w: r.r - r.l }; }, dit61 = () => (document.querySelector(".tab-etat") || {}).textContent || "";
  try {
    ajouteSection(); const S61 = sel, pose61 = (x, y, acc) => { choisit(trouve(S61)); ajoute("forme", { forme: "rect" }, 300, 160, { c: { bg: "#9781ff" } }); const s = sel, g = P.el[s].d; Object.assign(g, { x, y, acc }); delete g.accy; return s; };
    trouve(S61).scrollIntoView({ behavior: "instant" }); const a61 = pose61(-600, 60, "c"), b61 = pose61(-340, 60, "d"); rendu(); valide(); choisit(null);
    const dans61 = () => { const S = boite61(S61), A = boite61(a61), B = boite61(b61); return A.l >= S.l - 1 && B.l + B.w <= S.l + S.w + 1 && A.l + A.w <= B.l; }, large61 = boite61(a61).w;
    await vue61("t"); const auto61 = boite61(a61);
    verifie(win.innerWidth === 820 && dans61() && auto61.w < large61 - 20 && !P.el[a61].t, "« Tablette » : à 820 px, la section se réduit juste assez, rien n'est réglé à part (" + Math.round(auto61.w) + " px au lieu de " + Math.round(large61) + ")");
    choisit(trouve(a61)); peint(); const avant61 = dit61(); geoDe(a61, true).y += 50; rendu(); valide(); peint(); const la61 = boite61(a61);
    verifie(/Automatique/.test(avant61) && /à part/.test(dit61()) && P.el[a61].t && la61.t > auto61.t + 20 && Math.abs(la61.l - auto61.l) < 1.5, "déplacé là, il garde sa place à lui sur tablette (" + Math.round(la61.t - auto61.t) + " px plus bas)");
    await vue61("d"); const ordi61 = P.el[a61].d.y === 60 && P.el[a61].m.y !== undefined; await vue61("t"); choisit(trouve(a61)); peint(); document.querySelector('[data-act="tabAuto"]').click(); await dort61(60); const fin61 = boite61(a61);
    verifie(ordi61 && !P.el[a61].t && Math.abs(fin61.t - auto61.t) < 1.5 && Math.abs(fin61.l - auto61.l) < 1.5, "l'ordinateur n'a pas bougé, et « Revenir à l'automatique » le remet à sa place");
  } finally { choisit(null); await vue61("d"); while (pile.length > n61) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P61 && appareil === "d", "tablettes : tout annulé, la page est comme avant");
}
// 62. un séparateur rempli d'un dégradé (libre, étiré), avec une texture : ses couches le portent, pas sa boîte
{
  choisit(null); const P62 = JSON.stringify(P), n62 = pile.length, dort62 = ms => new Promise(f => setTimeout(f, ms)), couches62 = () => [...trouve(sel).querySelectorAll("mep-i,.dv")].map(e => win.getComputedStyle(e));
  try {
    NOUVEAUX["sep:vague"](); await dort62(200); ecrire("a.couches", 2); rendu(); valide(); peint(); panneau.querySelector('[data-act="degrade"]').click(); await dort62(200);
    let l62 = couches62(); verifie(l62.length === 2 && l62.every(c => /^linear-gradient/.test(c.backgroundImage) && /^polygon/.test(c.clipPath || c.webkitClipPath)) && win.getComputedStyle(trouve(sel)).backgroundImage === "none", "séparateur : le dégradé remplit la forme de chaque couche");
    document.querySelector('.flot-corps.deg [data-t="lib"]').click(); await dort62(100); verifie(couches62().every(c => c.backgroundImage.match(/radial-gradient/g).length >= 2), "séparateur : dégradé libre");
    ecrire("c.tex", [{ t: "grain", f: 40 }]); rendu(); valide(); peint(); l62 = couches62(); verifie(l62.every(c => /^url\(.*radial-gradient/.test(c.backgroundImage)), "séparateur : une texture par-dessus le dégradé");
    choisit(null); const g62 = [...doc.querySelectorAll(".dvg")].find(x => estGroupeSep(x) && cadreSep(x));
    if (g62) { choisit(g62); panneau.querySelector('[data-act="degrade"]').click(); await dort62(200); const d62 = lire("c.deg"); verifie(couches62().every(c => /^linear-gradient/.test(c.backgroundImage)) && d62.c1 !== d62.c2, "séparateur du site : le dégradé va à ses couches"); }
  } finally { ATELIER_FENETRE.ferme("degrade"); choisit(null); while (pile.length > n62) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P62, "séparateur : tout annulé, la page est comme avant");
}
// 64. les boîtes conteneurs : ce qu'on y ajoute y reste, la suit et s'y coupe ; entrer, sortir, encadrer, défaire ; dans une boîte tournée, comme sur téléphone et tablette
{
  choisit(null); range(); const P64 = JSON.stringify(P), n64 = pile.length, dort64 = ms => new Promise(f => setTimeout(f, ms)), vue64 = async v => { document.querySelector(`#appareil [data-v="${v}"]`).click(); await dort64(350); };
  const r64 = s => { const r = rectPage(trouve(s)); return [r.l, r.t, r.r, r.b]; }, ici64 = (a, b, t) => a.every((v, i) => Math.abs(v - b[i]) <= (t || 1.5)), dans64 = (s, B) => { const p = placeEnBoite(trouve(s)), b = trouve(B); return boiteDe(s) === B && p.l >= -1.5 && p.r <= b.clientWidth + 1.5 && p.t >= -1.5 && p.b <= b.clientHeight + 1.5; };
  try {
    ajouteSection(); const S = sel; P.el[S].d.h = 900; rendu(); trouve(S).scrollIntoView({ behavior: "instant" });
    choisit(null); NOUVEAUX.boiteFond(); const B = sel; Object.assign(geoDe(B, true), { x: -400, y: 60, w: 520, h: 340 }); rendu(); NOUVEAUX.titre(); const T = sel; choisit(trouve(B)); NOUVEAUX.bouton(); const L = sel; valide(); peint();
    verifie(dans64(T, B) && dans64(L, B) && trouve(T).parentElement === trouve(B), "boîte choisie : ce qu'on ajoute y entre, à sa taille");
    const c64 = win.getComputedStyle(trouve(B)); verifie(/hidden|clip/.test(c64.overflowX) && c64.backgroundColor !== "rgba(0, 0, 0, 0)", "la boîte a son fond, et coupe ce qui dépasse (" + c64.overflowX + ", " + c64.backgroundColor + ")");
    choisit(trouve(B)); peint(); verifie(!!panneau.querySelector('.grp[data-g="boite"]') && panneau.querySelectorAll("[data-enboite]").length === 2, "le volet dit ce que contient la boîte");
    let a = r64(T); Object.assign(geoDe(B, true), { x: -340, y: 100 }); rendu(); verifie(ici64(r64(T), [a[0] + 60, a[1] + 40, a[2] + 60, a[3] + 40]), "la boîte déplacée emmène son contenu");
    Object.assign(geoDe(B, true), { rot: 25, sc: 1.1 }); rendu(); valide(); a = r64(T); const p64 = repere(trouve(T)); verifie(Math.abs(p64.ang * 180 / Math.PI - 25) < 0.2, "boîte tournée : le cadre d'un objet dedans tourne avec elle");
    changeBoite([T], null); const dehors = r64(T), hors = !boiteDe(T); changeBoite([T], B); verifie(hors && ici64(dehors, a, 2) && ici64(r64(T), a, 2) && boiteDe(T) === B, "sortir de la boîte tournée, y rentrer : l'objet ne bouge pas à l'écran");
    ["rot", "sc"].forEach(k => { delete geoDe(B, true)[k]; }); rendu(); valide();
    await vue64("m"); verifie(dans64(T, B) && dans64(L, B), "sur téléphone, il est dans sa boîte"); await vue64("t"); verifie(dans64(T, B) && dans64(L, B), "sur tablette aussi"); await vue64("d");
    choisit(null); NOUVEAUX.texte(); const X = sel; Object.assign(geoDe(X, true), { x: 60, y: 560, rot: 8, acc: "c" }); delete geoDe(X, true).accy; choisit(null); NOUVEAUX.titre(); const Y = sel; Object.assign(geoDe(Y, true), { x: 40, y: 640, acc: "c" }); delete geoDe(Y, true).accy; rendu(); accroches([X, Y]); rendu(); valide();
    const deux = [r64(X), r64(Y)]; sels = [X, Y]; sel = Y; encadre(); const E = sel; verifie(estBoite(E) && boiteDe(X) === E && boiteDe(Y) === E && ici64(r64(X), deux[0], 2) && ici64(r64(Y), deux[1], 2), "« Mettre dans une boîte » : une boîte autour, rien ne bouge");
    defaitBoite(); verifie(!P.aj.some(x => cleAjout(x) === E) && !boiteDe(X) && ici64(r64(X), deux[0], 2) && ici64(r64(Y), deux[1], 2), "« Défaire la boîte » : elle disparaît, eux restent");
    const n = P.aj.length; choisit(trouve(B)); dupliquer(); const C = sel; verifie(P.aj.length === n + 3 && enfantsBoite(C).length === 2, "dupliquer la boîte copie son contenu"); supprimer(); verifie(P.aj.length === n, "la supprimer retire son contenu");
    choisit(trouve(T)); peint(); const i64 = lignes.indexOf(trouve(T)), g64 = volet.querySelector(`.lg[data-i="${i64}"]`); verifie(!!g64 && lignes.indexOf(trouve(B)) < i64, "dans les calques, il est rangé sous sa boîte");
  } finally { await vue64("d"); choisit(null); while (pile.length > n64) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P64, "boîtes : tout annulé, la page est comme avant");
}
// 80. la banque de formes et « Dessiner une forme » : chercher, poser, donner à une image une forme trouée, la redessiner à la souris pendant que la page suit, défaire, garder
{
  choisit(null); range(); const P80 = JSON.stringify(P), n80 = pile.length, y80 = win.scrollY, memo80 = ["mep-formes", "mep-formes-edit", "mep-formes-dessin"].map(k => [k, localStorage.getItem(k)]);
  const B80 = s => document.querySelector(".fo" + (s ? " " + s : "")), D80 = s => document.querySelector(".fe" + (s ? " " + s : "")), clip80 = () => win.getComputedStyle(trouve(sel)).clipPath, tr80 = () => (geoDe(sel) || {}).tr || { p: [] }, etat80 = () => FormesEdit.ici().etat(), tuile80 = nom => [...document.querySelectorAll(".fo-t")].find(b => b.title === nom);
  const vrai80 = async (ok, quoi, dire) => { await attends(ok, quoi, 15000).catch(e => { throw new Error(e.message + (dire ? " (" + JSON.stringify(dire()) + ")" : "")); }); verifie(true, quoi); };      // la fenêtre et la page se redessinent à l'image suivante, et ce Mac peut les espacer beaucoup
  const cherche80 = async (t, nom) => { const c = B80("input[type=search]"); c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); await attends(() => tuile80(nom), "« " + nom + " » dans la banque"); tuile80(nom).click(); await attends(() => B80(".fo-nom") && B80(".fo-nom").textContent.includes(nom) || B80(".fo-nom input") && B80(".fo-nom input").value === nom, "la fiche de « " + nom + " »"); };
  const la80 = (x, y) => { const e = etat80(), r = D80(".fe-scene").getBoundingClientRect(); return [r.left + e.vue.x + x / 100 * e.T.l * e.vue.z, r.top + e.vue.y + y / 100 * e.T.h * e.vue.z]; };
  const geste80 = async (l, pendant) => { l = l.map(p => la80(...p)); const ev = (t, p, b) => D80(".fe-scene > svg").dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "mouse", isPrimary: true, button: 0, buttons: b, clientX: p[0], clientY: p[1] })); ev("pointermove", l[0], 0); ev("pointerdown", l[0], 1);
    for (let i = 1; i < l.length; i++) { ev("pointermove", [(l[i - 1][0] + l[i][0]) / 2, (l[i - 1][1] + l[i][1]) / 2], 1); ev("pointermove", l[i], 1); } if (pendant) await pendant(); ev("pointerup", l[l.length - 1], 0); };
  const dessus80 = (x, y) => { const e = trouve(sel), r = e.getBoundingClientRect(); return doc.elementsFromPoint(r.left + x / 100 * r.width, r.top + y / 100 * r.height).some(t => t === e || e.contains(t)); };      // l'objet est-il là (même sous un autre), ou y a-t-il un trou ?
  const outil80 = k => D80(`[data-outil="${k}"]`).click(), fait80 = k => D80(`[data-fe="${k}"]`).click();
  try {
    ajouteSection(); trouve(sel).scrollIntoView({ block: "center", behavior: "instant" }); const aj80 = P.aj.length, nb80 = Object.keys(FormesBanque.CLES).length;
    await Formes.ouvre({ pour: "page", fam: "toutes" }); await vrai80(() => nb80 > 300 && document.querySelectorAll(".fo-t svg path").length === nb80, "la banque montre toutes ses formes", () => [nb80, document.querySelectorAll(".fo-t svg path").length]);
    const c80 = B80(".fo-t").getBoundingClientRect(); verifie(c80.width > 60 && c80.height > 60 && B80(".sy-pied").getBoundingClientRect().bottom <= B80().getBoundingClientRect().bottom + 1, "ses cases et son pied tiennent dans la fenêtre");
    await cherche80("engrenage", "Roue dentée"); B80('[data-fo="pose"]').click();
    await vrai80(() => P.aj.length === aj80 + 1 && geoDe(sel).forme === "perso" && /^polygon/.test(clip80()) && dessus80(50, 20) && !dessus80(1, 1), "une forme cherchée par son nom se pose sur la page, découpée", () => [P.aj.length - aj80, clip80().slice(0, 60)]);
    const avant80 = clip80(), dents80 = B80('.fo-reg input[type="range"]'); dents80.value = +dents80.value + 3; dents80.dispatchEvent(new Event("input", { bubbles: true })); dents80.dispatchEvent(new Event("change", { bubbles: true })); await vrai80(() => clip80() !== avant80, "ses curseurs la changent sur la page");
    const image80 = [...doc.querySelectorAll("main img")].find(e => !mediaDeFond(e) && !e.closest("mep-a") && e.offsetWidth > 150 && e.offsetHeight > 120); choisit(image80); amene(image80, "center"); await attends(() => dessus80(50, 50), "l'image, à l'écran");
    B80('[data-pour="objet"]').click(); await cherche80("anneau", "Anneau"); B80('[data-fo="donne"]').click();
    await vrai80(() => tr80().m && tr80().m.length === 1 && !dessus80(50, 50) && dessus80(50, 6), "l'image choisie prend un anneau : on voit au travers de son trou", () => [tr80(), dessus80(50, 50), dessus80(50, 6)]);
    ATELIER_FENETRE.ferme("formes"); await FormesEdit.ouvre({ objet: true });
    await vrai80(() => !etat80().non && document.querySelectorAll(".fe-scene .fe-pt").length === tousPoints(tr80()).length && D80(".fe-image .net img"), "« Dessiner une forme » montre ses points sur l'image", () => [etat80().non, document.querySelectorAll(".fe-scene .fe-pt").length, tousPoints(tr80()).length]);
    fait80("sans"); await vrai80(() => etat80().T.p.length === 4 && !(geoDe(sel) || {}).forme && dessus80(50, 50), "« Retirer la découpe » rend l'image entière, prête à redécouper"); const pas80 = pile.length;
    await geste80([[0, 0], [22, 16]], () => vrai80(() => Math.abs(tr80().p[0][0] - 22) < 2 && !dessus80(6, 4), "un coin tiré : la page suit pendant le geste", () => [tr80().p, etat80().ch])); await vrai80(() => pile.length === pas80 + 1 && Math.abs(tr80().p[0][0] - 22) < 2, "et le geste ne fait qu'une étape", () => [pile.length - pas80, tr80().p]);
    outil80("ovale"); await geste80([[40, 40], [70, 70]]); await vrai80(() => tr80().m && tr80().m.length === 1 && !dessus80(55, 55) && dessus80(30, 80), "un ovale dessiné dedans fait un trou", () => tr80()); outil80("choix");
    fait80("annule"); await attends(() => !tr80().m, "le trou défait"); fait80("annule"); await vrai80(() => pile.length === pas80 && !(geoDe(sel) || {}).forme && etat80().T.p[0][0] === 0 && dessus80(6, 4), "« Annuler » dans la fenêtre défait un geste à la fois, dans la page", () => [pile.length - pas80, etat80().T.p[0]]);
    await FormesEdit.ouvre({ neuve: true }); await attends(() => etat80().pour !== "objet" && !etat80().T.p.length, "une page blanche"); outil80("rect"); await geste80([[10, 10], [60, 60]]); outil80("ovale"); await geste80([[40, 40], [90, 90]]); await vrai80(() => morceauxForme(etat80().T).length === 1 && etat80().T.p.length > 4, "deux formes qui se touchent se réunissent", () => etat80().T);
    outil80("crayon"); await geste80([[12, 88], [20, 78], [30, 86], [24, 96], [13, 90]]); await vrai80(() => morceauxForme(etat80().T).length === 2, "un tracé au crayon, à côté, fait un morceau de plus", () => etat80().T); outil80("choix");
    const nom80 = "Essai " + Date.now(); D80('[data-f="nom"]').value = nom80; ["input", "change"].forEach(t => D80('[data-f="nom"]').dispatchEvent(new Event(t, { bubbles: true }))); fait80("garde"); await attends(() => Formes.miennes().some(f => f.nom === nom80), "la forme gardée dans « Mes formes »");
    const k80 = P.aj.length; fait80("pose"); await vrai80(() => P.aj.length === k80 + 1 && tr80().m && tr80().m.length === 1 && /^polygon/.test(clip80()), "la forme dessinée se pose sur la page, avec ses deux morceaux", () => [P.aj.length - k80, tr80()]);
    await Formes.ouvre({ pour: "page", q: nom80 }); await attends(() => tuile80(nom80), "elle se retrouve dans la banque"); tuile80(nom80).click(); await attends(() => B80('[data-fo="supprime"]'), "sa fiche"); B80('[data-fo="supprime"]').click(); await vrai80(() => !Formes.miennes().some(f => f.nom === nom80), "« Mes formes » garde une forme, la montre et la retire");
  } finally {
    ["formes", "formes-edit"].forEach(f => ATELIER_FENETRE.ferme(f)); memo80.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
    choisit(null); while (pile.length > n80) recule(pile, avenir); choisit(null); win.scrollTo({ top: y80, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P80, "formes : tout annulé, la page est comme avant");
}
// 81. les dessins du site (la roue, une étoile) : ses couleurs, une pièce à part, le survol, un autre dessin à la place, une pièce redessinée à la souris, une de plus, défaire
{
  choisit(null); range(); const P81 = JSON.stringify(P), n81 = pile.length, y81 = win.scrollY, memo81 = ["mep-formes-edit", "mep-formes-dessin"].map(k => [k, localStorage.getItem(k)]);
  const vrai81 = async (ok, quoi, dire) => { await attends(ok, quoi, 15000).catch(e => { throw new Error(e.message + (dire ? " (" + JSON.stringify(dire()) + ")" : "")); }); verifie(true, quoi); };
  const S81 = [...doc.querySelectorAll("svg")].find(e => Dessins.estDessin(e) && !Dessins.estVif(e) && e.getBoundingClientRect().width > 40 && Dessins.rangsGeo(Dessins.lis(e)).length > 4), L81 = () => Dessins.elementsDe(trouve(sel)), css81 = (i, k) => win.getComputedStyle(L81()[i]).getPropertyValue(k), des81 = () => ((P.el[sel] || {}).c || {}).des || {};
  const D81 = s => document.querySelector(".fe" + (s ? " " + s : "")), etat81 = () => FormesEdit.ici().etat(), fait81 = async k => { await attends(() => D81(`[data-fe="${k}"]`) && !D81(`[data-fe="${k}"]`).disabled, "le bouton " + k, 10000); D81(`[data-fe="${k}"]`).click(); }, regle81 = (k, v) => { const c = panneau.querySelector(`input[data-k="${k}"]:not([type="range"])`); c.value = v; ["input", "change"].forEach(t => c.dispatchEvent(new Event(t, { bubbles: true }))); };
  const geste81 = async (l, pendant) => { const e = etat81(), r = D81(".fe-scene").getBoundingClientRect(); l = l.map(([x, y]) => [r.left + e.vue.x + x / 100 * e.T.l * e.vue.z, r.top + e.vue.y + y / 100 * e.T.h * e.vue.z]); const ev = (t, p, b) => D81(".fe-scene > svg").dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "mouse", isPrimary: true, button: 0, buttons: b, clientX: p[0], clientY: p[1] })); ev("pointermove", l[0], 0); ev("pointerdown", l[0], 1);
    for (let i = 1; i < l.length; i++) { ev("pointermove", [(l[i - 1][0] + l[i][0]) / 2, (l[i - 1][1] + l[i][1]) / 2], 1); ev("pointermove", l[i], 1); } if (pendant) await pendant(); ev("pointerup", l[l.length - 1], 0); };
  try {
    verifie(!!S81, "la page a un dessin à plusieurs pièces"); choisit(S81); amene(S81, "center"); const N81 = L81().length, h81 = S81.innerHTML;
    await vrai81(() => panneau.querySelectorAll("[data-ds] svg [data-i]").length === Dessins.rangsGeo(Dessins.nues(sel)).length, "« " + nomDe(S81) + " » : le volet en montre une copie, pièce par pièce", () => [panneau.querySelectorAll("[data-ds] [data-i]").length, N81]);
    const T81 = Dessins.teintes(Dessins.nues(sel))[0], ou81 = Dessins.nues(sel).q.map((x, i) => x[1] === T81.v ? [i, "fill"] : x[2] === T81.v ? [i, "stroke"] : null).filter(Boolean); regle81("c.des.coul." + T81.k, "#ff0000");
    await vrai81(() => ou81.length === 0 ? false : ou81.every(([i, k]) => css81(i, k) === "rgb(255, 0, 0)"), "une de ses couleurs, remplacée partout où elle sert (" + ou81.length + " pièces)", () => ou81.map(([i, k]) => css81(i, k)));
    const i81 = Dessins.rangsGeo(Dessins.nues(sel))[3]; panneau.querySelector(`[data-ds] [data-i="${i81}"]`).dispatchEvent(new MouseEvent("click", { bubbles: true })); await vrai81(() => Dessins.piece() === i81, "un clic sur une pièce de la copie la règle toute seule");
    regle81(`c.des.p.${i81}.s`, "#00ff00"); regle81(`c.des.p.${i81}.e`, "8"); const px81 = () => { const m = L81()[i81].getCTM(); return parseFloat(css81(i81, "stroke-width")) * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }; await vrai81(() => css81(i81, "stroke") === "rgb(0, 255, 0)" && Math.abs(px81() - 8) < 0.3, "son trait : la couleur et 8 pixels, quelle que soit la taille du dessin", () => [css81(i81, "stroke"), px81()]);
    passeSurvol(true); regle81(`c.des.p.${i81}.s`, "#0000ff"); await vrai81(() => (((P.el[sel].c.sv || {}).des || {}).p || {})[i81] && css81(i81, "stroke") === "rgb(0, 0, 255)", "en mode Survol, la couleur qu'elle prend sous la souris", () => [P.el[sel].c.sv, css81(i81, "stroke")]); passeSurvol(false); await vrai81(() => css81(i81, "stroke") === "rgb(0, 255, 0)", "et sa couleur ordinaire ne change pas", () => css81(i81, "stroke"));
    Dessins.choisitPiece(-1); const pas81 = pile.length; Dessins.depuisTexte('<svg viewBox="0 0 10 10"><g fill="#00f"><rect width="4" height="10"/><path fill="red" d="M5 0h5v10z"/></g><script>alert(1)</script></svg>', "Essai de dessin"); await vrai81(() => trouve(sel).getAttribute("viewBox") === "0 0 10 10" && css81(0, "fill") === "rgb(0, 0, 255)" && css81(1, "fill") === "rgb(255, 0, 0)" && !trouve(sel).querySelector("script") && nomDe(trouve(sel)) === "Essai de dessin", "un fichier SVG à la place, sans son script, avec son nom", () => trouve(sel).outerHTML.slice(0, 200));
    recule(pile, avenir); await vrai81(() => pile.length === pas81 && L81().length === N81 && css81(i81, "stroke") === "rgb(0, 255, 0)", "« Annuler » rend le dessin du site avec ses réglages"); Dessins.FAITS.dessinZero(); await vrai81(() => !P.el[sel] && trouve(sel).innerHTML === h81, "« Tout comme à l'origine »");
    Dessins.choisitPiece(i81); panneau.querySelector('[data-act="dessinPoints"]').click(); await attends(() => FormesEdit.ici() && etat81().pour === "piece" && etat81().T.p.length > 1, "la fenêtre, sur cette pièce"); await vrai81(() => trouve(sel).innerHTML === h81 && D81(".fe-image .fe-dessin [data-i].on"), "« Redessiner » ouvre la pièce dans la fenêtre des formes, sans rien changer à la page");
    const p81 = etat81().T.p[0], v81 = L81()[i81], autre81 = L81()[i81 + 1]; await geste81([p81.slice(0, 2), [p81[0] - 14, p81[1] + 9]], () => vrai81(() => L81()[i81] !== v81 && L81()[i81].localName === "path" && Math.abs(etat81().T.p[0][0] - p81[0] + 14) < 2, "un point tiré : la pièce de la page suit pendant le geste", () => [L81()[i81].outerHTML.slice(0, 160), etat81().T.p[0]]));
    verifie(L81()[i81 + 1] === autre81 && des81().pc && Object.keys(des81().pc).join() === String(i81), "les autres pièces restent celles du site"); await fait81("annule"); await vrai81(() => L81()[i81] === v81 && !P.el[sel], "« Annuler » remet la pièce du site");
    await fait81("pieceNeuve"); await fait81("neuveTrait"); D81('[data-outil="crayon"]').click(); await geste81([[20, 20], [40, 60], [60, 30], [85, 75]]); await vrai81(() => L81().length === N81 + 1 && L81()[N81].localName === "path" && !/z/i.test(L81()[N81].getAttribute("d")) && css81(N81, "fill") === "none" && Dessins.changee(N81) === "neuve", "une pièce de plus, au crayon : un trait qui reste ouvert", () => L81().slice(N81).map(e => e.outerHTML.slice(0, 160)));
    await fait81("origineP"); await vrai81(() => L81().length === N81 && trouve(sel).innerHTML === h81, "« Retirer cette pièce »");
  } finally {
    ATELIER_FENETRE.ferme("formes-edit"); if (enSurvol) passeSurvol(false); memo81.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
    choisit(null); while (pile.length > n81) recule(pile, avenir); choisit(null); win.scrollTo({ top: y81, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P81, "dessins du site : tout annulé, la page est comme avant");
}
// 82. les groupes : un clic les prend tous, un second entre ; agrandir par un coin, tourner, en miroir ; un seul calque ; une copie ; un groupe dans une boîte
{
  choisit(null); range(); const P82 = JSON.stringify(P), n82 = pile.length, opt82 = Object.assign({}, OPT), dort82 = ms => new Promise(f => setTimeout(f, ms));
  const r82 = l => l.map(s => { const r = rectPage(trouve(s)); return [r.l, r.t, r.r, r.b].map(v => Math.round(v * 10) / 10); }), pres82 = (a, b, t) => a.every((r, i) => r.every((v, k) => Math.abs(v - b[i][k]) <= (t || 1.6)));
  const clic82 = s => { const r = trouve(s).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, e = doc.elementFromPoint(x, y); souris("mousemove", x, y, e); souris("mousedown", x, y, e); souris("mouseup", x, y, e); };
  const tire82 = (c, dx, dy, plus) => { calqueAJour(); const h = document.querySelector("#calque .gr-ens .poignee." + c), r = h.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, ev = (t, n, X, Y) => n.dispatchEvent(new MouseEvent(t, Object.assign({ bubbles: true, cancelable: true, clientX: X, clientY: Y, button: 0, view: window, metaKey: true }, plus || {}))); ev("mousedown", h, x, y); ev("mousemove", window, x + dx / 2, y + dy / 2); ev("mousemove", window, x + dx, y + dy); ev("mouseup", window, x + dx, y + dy); };
  const cadre82 = () => { const G = Groupes.cadreDe(sels, Groupes.exact()), o = versScene(0, 0); return { l: (G.p.cx - o.x) / zoom - G.p.w / 2, t: (G.p.cy - o.y) / zoom - G.p.h / 2, w: G.p.w, h: G.p.h, a: G.p.ang * 180 / Math.PI }; }, fs82 = s => parseFloat(win.getComputedStyle(trouve(s)).fontSize), lg82 = () => [...volet.querySelectorAll(".lg.gr")];
  try {
    prendOutil("edit"); regleOption("txt", "coins"); ajouteSection(); const S = sel; P.el[S].d.h = 1000; rendu(); trouve(S).scrollIntoView({ behavior: "instant" });
    const pose82 = (k, x, y, plus) => { choisit(null); NOUVEAUX[k](); const s = sel, g = geoDe(s, true); delete g.accy; Object.assign(g, { acc: "c", x, y }, plus); delete g.rot; rendu(); return s; };
    const A = pose82("rectangle", -500, 60, { w: 200, h: 120 }), B = pose82("titre", -280, 80, { w: 260 }), C = pose82("rectangle", -500, 200, { w: 140, h: 90 }), T = [A, B, C]; accroches(T); rendu(); valide(); peint();
    sels = T.slice(); sel = A; grouper(); const id = Groupes.exact(); choisit(null); await dort82(30); clic82(A); verifie(!!id && sels.length === 3 && Groupes.exact() === id, "groupe : un clic prend les trois objets");
    await dort82(450); clic82(B); verifie(sels.length === 1 && sel === B, "un second clic entre dans le groupe"); document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); verifie(sels.length === 3, "Échap en ressort");
    const l = lg82(); verifie(l.length === 1 && l[0].classList.contains("on") && l[0].dataset.o === "0" && !T.some(s => lignes.includes(trouve(s))), "dans les calques : une seule ligne, repliée"); l[0].querySelector("[data-plie]").click(); verifie(T.every(s => lignes.includes(trouve(s))), "elle se déplie sur ses objets"); lg82()[0].querySelector("[data-plie]").click();
    const a = r82(T), k = cadre82(), f = fs82(B); tire82("se", k.w * 0.4 * zoom, k.h * 0.4 * zoom); const k1 = cadre82(), F = k1.w / k.w, b = r82(T);
    verifie(Math.abs(F - 1.4) < 0.02 && Math.abs(fs82(B) / f - F) < 0.02 && [0, 2].every(i => Math.abs(b[i][0] - (k.l + (a[i][0] - k.l) * F)) < 2 && Math.abs(b[i][3] - (k.t + (a[i][3] - k.t) * F)) < 2), "tiré par un coin : tout grandit du même pas, les écritures aussi (" + [F.toFixed(3), f, fs82(B)] + ")");
    recule(pile, avenir); verifie(pres82(r82(T), a, 0.2), "annulé d'un coup");
    sels = T.slice(); sel = A; peint(); ecrire("ens.rot", 30); rendu(); Groupes.pose(); valide(); peint(); const k2 = cadre82(); verifie(Math.abs(k2.a - 30) < 0.3 && Math.abs(k2.w - k.w) < 1.5 && Math.abs(k2.h - k.h) < 1.5 && T.every(s => Math.abs(repere(trouve(s)).ang * 180 / Math.PI - 30) < 0.3), "tourné de 30° dans le volet : tout tourne d'un bloc (" + [k2.a, k2.w, k.w, k2.h, k.h].map(v => v.toFixed(1)) + ")"); recule(pile, avenir);
    sels = T.slice(); sel = A; peint(); Groupes.retourne("x"); const m = r82(T); verifie(m.every((r, i) => Math.abs(r[0] + a[i][2] - 2 * k.l - k.w) < 1.6 && Math.abs(r[1] - a[i][1]) < 1.6), "« Retourner » : en miroir, chacun de l'autre côté"); recule(pile, avenir);
    sels = T.slice(); sel = A; peint(); const n = P.aj.length; dupliquer(); const D = sels.slice(); verifie(P.aj.length === n + 3 && Groupes.exact() && Groupes.exact() !== id && Groupes.index().g.size === 2, "dupliqué : un groupe de plus, à lui"); supprimer(); verifie(P.aj.length === n && Groupes.index().g.size === 1 && !D.some(s => P.el[s]), "supprimé d'un bloc");
    choisit(null); NOUVEAUX.boiteFond(); const X = sel; Object.assign(geoDe(X, true), { acc: "c", x: 40, y: 60, w: 560, h: 420 }); delete geoDe(X, true).accy; rendu(); accroches([X]); rendu(); valide(); sels = T.slice(); sel = A; copier(); choisit(trouve(X)); coller(); const V = sels.slice(), v = r82(V), o = v.map((r, i) => [r[0] - v[0][0], r[1] - v[0][1]]), q = a.map(r => [r[0] - a[0][0], r[1] - a[0][1]]);
    verifie(V.length === 3 && V.every(s => boiteDe(s) === X) && !!Groupes.exact() && pres82(o, q), "collé dans une boîte : un groupe, dans la même disposition (" + JSON.stringify([o, q]) + ")");
    sels = T.slice(); sel = A; peint(); degrouper(); choisit(null); clic82(A); verifie(sels.length === 1 && Groupes.index().g.size === 1, "dégroupés : chacun se choisit seul");
  } finally { Object.keys(OPT).forEach(k => regleOption(k, opt82[k])); choisit(null); while (pile.length > n82) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P82, "groupes : tout annulé, la page est comme avant");
}

// 83. sur tablette, à part : les colonnes d'une galerie et d'un texte, le bouton ☰, la taille d'un style du thème ; vides, ils suivent l'ordinateur
{
  choisit(null); range(); const P83 = JSON.stringify(P), n83 = pile.length, dort83 = ms => new Promise(f => setTimeout(f, ms)), vue83 = async v => { document.querySelector(`#appareil [data-v="${v}"]`).click(); await dort83(350); };
  const cols83 = s => { const c = win.getComputedStyle(trouve(s).querySelector(".mepw-piste")); return c.gridTemplateColumns.split(" ").length; }, vu83 = (s, q) => { const e = trouve(s).querySelector(q); return !!e && e.getClientRects().length > 0; }, case83 = k => panneau.querySelector(`input[type=number][data-k="${k}"]`), dit83 = () => (document.querySelector(".tab-etat") || {}).textContent || "";
  const partout83 = async f => { const r = []; for (const v of ["d", "t", "m"]) { await vue83(v); r.push(f()); } return r.join(" / "); };
  try {
    const imgs83 = [...doc.images].map(i => i.getAttribute("src")).filter(x => x && !/^data:/.test(x)).slice(0, 4); ajouteSection(); const S83 = sel; P.el[S83].d.h = 1200; rendu(); trouve(S83).scrollIntoView({ behavior: "instant" });
    ajoute("galerie", { items: imgs83.map(src => ({ src })), mode: "grille", cols: 4, colsm: 1, gap: 8, ratio: "1/1" }, 640, 300); const G83 = sel; peint();
    verifie(case83("a.colst").value === "" && case83("a.colst").placeholder === "4", "« Colonnes, tablette » : vide, elle montre celles de l'ordinateur"); pose("a.cols", "3"); verifie(case83("a.colst").placeholder === "3", "et les suit");
    const avant83 = await partout83(() => cols83(G83)); choisit(trouve(G83)); peint(); pose("a.colst", "2"); const apres83 = await partout83(() => cols83(G83)); verifie(avant83 === "3 / 3 / 1" && apres83 === "3 / 2 / 1", "deux colonnes sur tablette seulement (" + avant83 + ", puis " + apres83 + ")");
    await vue83("t"); choisit(trouve(G83)); peint(); const mot83 = dit83(); document.querySelector('[data-act="tabAuto"]').click(); await dort83(60); verifie(/sauf : colonnes/.test(mot83) && cols83(G83) === 3 && ajoutDe(G83).data.colst === undefined, "« Revenir à l'automatique » : de nouveau trois"); await vue83("d");
    choisit(trouve(S83)); ajoute("menu", { items: ["Un", "Deux"].map(l => ({ l, href: "#" })), sens: "h", gap: 20, burger: "m" }, 300, 40); const M83 = sel, bur83 = () => (vu83(M83, ".mepw-burger") ? "☰" : "") + (vu83(M83, ".mepw-liens") ? "liens" : ""), m83 = await partout83(bur83); choisit(trouve(M83)); peint(); pose("a.burger", "t"); const t83 = await partout83(bur83);
    verifie(m83 === "liens / liens / ☰" && t83 === "liens / ☰ / ☰", "le bouton ☰ remplace les liens sur téléphone, ou aussi sur tablette (" + m83 + ", puis " + t83 + ")"); await vue83("d");
    choisit(trouve(S83)); ajoute("texte", { html: "Un texte assez long pour deux colonnes. ".repeat(12) }, 600, 0); const T83 = sel; peint(); pose("c.cols", "3"); pose("c.colst", "2"); pose("c.colsm", "1"); const x83 = await partout83(() => win.getComputedStyle(trouve(T83)).columnCount); verifie(x83 === "3 / 2 / 1", "un texte : trois, deux, une colonne (" + x83 + ")");
    const th83 = cssTheme({ couleurs: [], textes: [{ id: "t1", fs: 60, fst: 44, fsm: 30 }] }), ts83 = cssTheme({ couleurs: [], textes: [{ id: "t1", fs: 60, fsm: 30 }] }); verifie(/@media \(min-width:761px\) and \(max-width:1100px\)\{:root\{--mep-t1-s:44px\}\}@media \(max-width:760px\)\{:root\{--mep-t1-s:30px\}\}$/.test(th83) && !/761px/.test(ts83), "thème : une taille à part sur tablette, seulement si on la donne");
  } finally { choisit(null); await vue83("d"); while (pile.length > n83) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P83 && appareil === "d", "réglages de tablette : tout annulé, la page est comme avant");
}

// 78. l'image de fond d'une section : zoom, et « Reste en place » (un calque tenu à l'écran, même dans un objet déplacé ou à côté d'un dégradé)
{
  choisit(null); const P78 = JSON.stringify(P), n78 = pile.length, y78 = win.scrollY, dort78 = ms => new Promise(f => setTimeout(f, ms));
  const im78 = [...doc.images].map(i => i.currentSrc || i.src).find(x => /\.(webp|jpe?g|png)/i.test(x));
  try {
    ajouteSection({ d: { h: 900 }, m: { h: 700 }, c: { bgi: im78, deg: { t: "droit", a: 180, c1: "#000000", c2: "#221166" } } }); const S78 = sel; ajouteSection({ d: { h: 1400 }, m: { h: 1400 }, c: {} }); const T78 = sel;
    choisit(trouve(S78)); peint();
    const case78 = panneau.querySelector('input[type="number"][data-k="c.bgz"]'); case78.value = "150"; case78.dispatchEvent(new Event("input", { bubbles: true })); case78.dispatchEvent(new Event("change", { bubbles: true }));
    for (let i = 0; i < 40 && !lire("c.bgn"); i++) await dort78(100);
    verifie(lire("c.bgz") === 150 && lire("c.bgn.w") > 0 && /calc|max/.test(win.getComputedStyle(trouve(S78)).backgroundSize), "image de fond d'une section : « Zoom » (" + win.getComputedStyle(trouve(S78)).backgroundSize + ")");
    const liste78 = panneau.querySelector('select[data-k="c.bga"]'); liste78.value = "fixed"; liste78.dispatchEvent(new Event("change", { bubbles: true })); await dort78(100);
    choisit(trouve(T78)); ajoute("forme", { forme: "rect" }, 500, 700, { c: { bgi: im78, bga: "fixed" } }); const R78 = sel; choisit(null);
    const haut78 = trouve(S78).getBoundingClientRect().top + win.scrollY, tenue78 = s => { const r = trouve(s).querySelector(":scope>mep-b>i").getBoundingClientRect(); return Math.abs(r.left) < 1 && Math.abs(r.top) < 1 && Math.abs(r.width - doc.documentElement.clientWidth) < 1 && Math.abs(r.height - win.innerHeight) < 2; };
    const suite78 = []; for (const v of [0, 130, 260, 900]) { const y = win.scrollY, dit78 = new Promise(f => win.addEventListener("scroll", f, { once: true })); win.scrollTo({ top: haut78 + v, behavior: "instant" }); if (win.scrollY !== y) await Promise.race([dit78, dort78(15000)]);      // Safari n'annonce le défilement qu'avec l'image suivante : plus de deux secondes, parfois, sur le Mac de GitHub
      await dort78(120); for (let i = 0; i < 40 && !tenue78(R78); i++) await dort78(50); suite78.push([Math.round(win.scrollY - haut78), tenue78(S78), tenue78(R78)]); }
    verifie(suite78.every(x => x[1]) && suite78[1][0] > suite78[0][0], "« Reste en place » : l'image tient à l'écran pendant que la page défile (" + JSON.stringify(suite78) + ")");
    verifie(suite78.every(x => x[2]), "« Reste en place » dans un rectangle déplacé (" + JSON.stringify(suite78) + " " + (b => b.className + " " + b.innerHTML + " " + JSON.stringify(b.firstChild.getBoundingClientRect()) + " " + [doc.documentElement.clientWidth, win.innerWidth, win.innerHeight])(trouve(R78).querySelector("mep-b")) + ")");
    choisit(trouve(S78)); const l78 = panneau.querySelector('select[data-k="c.bga"]'); l78.value = ""; l78.dispatchEvent(new Event("change", { bubbles: true })); await dort78(50);
    verifie(!trouve(S78).querySelector("mep-b") && !trouve(S78).hasAttribute("data-mepb"), "« Suit la page » : le calque s'en va");
  } finally { choisit(null); while (pile.length > n78) recule(pile, avenir); choisit(null); win.scrollTo({ top: y78, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P78 && !doc.querySelector("mep-b"), "image de fond : tout annulé, la page est comme avant");
}
// 97. « Fond de toutes les pages » : un fond commun, une page qui a le sien, « Suivre le fond commun », la fenêtre « Fond des pages » (portee.js)
{
  choisit(null); const page97 = page, autre97 = pagesVersion().find(f => f !== page && f !== ERREUR && !estCreee(f)), fond97 = () => win.getComputedStyle(doc.body).backgroundColor;
  const garde97 = () => { range(); return JSON.stringify(["*", page97, autre97].map(f => { const e = copie(store.pages[version + "/" + f] || null); if (e) delete e.out; return e; })) + [...sales].sort(); }, avant97 = garde97(), origine97 = fond97();
  const va97 = async f => { ouvrePage(f); await attends(() => doc && doc.readyState === "complete" && srcPage && doc.querySelector("#mep-css") && doc.location.pathname.endsWith("/" + (coquePage(f) || f)), "la page " + f, 120000); };
  const clic97 = q => { choisit(doc.body); peint(); const b = panneau.querySelector('.portee[data-de="fond"] ' + q); if (!b || b.hidden) throw new Error("pas de bouton " + q); b.click(); };
  const couleur97 = v => { choisit(doc.body); peint(); const i = panneau.querySelector('input[type=color][data-k="c.bg"]'); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  const ligne97 = f => dlg.querySelector(f ? `.fpg[data-f="${f}"]` : ".fpg.commun");
  try {
    couleur97("#aa0000"); verifie(fond97() === "rgb(170, 0, 0)" && !porteeSait("body", "fond").commun, "le fond d'une page : une couleur, pour elle seule (" + fond97() + ")");
    clic97('[data-v="tous"]'); verifie(porteeSait("body", "fond").commun && /toutes les pages/.test(panneau.querySelector('.portee[data-de="fond"] p').textContent), "« Vaut pour : Toutes les pages » : il devient commun");
    if (aZones()) verifie([...doc.querySelectorAll("body *")].some(e => win.getComputedStyle(e).backgroundColor === "rgb(170, 0, 0)"), "ce que le gabarit peint de la couleur de la page suit son fond");
    await fenetrePages();
    {
      const L = racinePages.querySelector(`.pgs-liste .pgs-l[data-f="${autre97}"]`); L.querySelector('[data-a="plus"]').click();
      const m = racinePages.querySelector(".pgs-menu"), a = m.getBoundingClientRect(), couvre = [...L.querySelectorAll("button:not(.pgs-nom)")].filter(b => { const r = b.getBoundingClientRect(); return r.left < a.right && a.left < r.right && r.top < a.bottom && a.top < r.bottom; });
      verifie(a.height > 60 && !couvre.length, "fenêtre « Pages » : le menu « ⋯ » d'une page ne couvre pas les boutons de sa ligne (" + couvre.map(b => b.dataset.a) + ")"); m.querySelector('[data-a="fond"]').click();
    }
    await attends(() => page === autre97 && doc && doc.readyState === "complete" && sel === "body" && panneau.querySelector('.portee[data-de="fond"]'), "« Fond de cette page… » ouvre l'autre page, le réglage sous la main");
    verifie(fond97() === "rgb(170, 0, 0)", "cette autre page a ce fond (" + fond97() + ")");
    clic97('[data-v="ici"]'); couleur97("#0000aa"); verifie(fond97() === "rgb(0, 0, 170)" && porteeSait("body", "fond").cache, "« Cette page » : elle a le sien, le commun reste");
    fenetreFonds(); verifie(/à elle/.test(ligne97(autre97).textContent) && /suit le fond commun/.test(ligne97(page97).textContent) && /sauf une page/.test(ligne97("").textContent), "la fenêtre « Fond des pages » dit laquelle a le sien (" + ligne97("").textContent.trim().slice(0, 80) + ")"); fermeDlg();
    await va97(page97); verifie(fond97() === "rgb(170, 0, 0)", "la première page garde le fond commun"); await va97(autre97); verifie(fond97() === "rgb(0, 0, 170)", "l'autre garde le sien");
    clic97('[data-act="porteeSuit"]'); verifie(fond97() === "rgb(170, 0, 0)", "« Suivre le fond commun » le lui rend"); recule(pile, avenir); verifie(fond97() === "rgb(0, 0, 170)", "⌘Z lui redonne le sien"); recule(avenir, pile);
    fenetreFonds(); ligne97("").querySelector("[data-sans]").click(); fermeDlg(); await va97(page97);
  } finally { if (dlg.hasAttribute("open")) fermeDlg(); if (page !== page97) await va97(page97); choisit(null); peint(); }
  verifie(fond97() === origine97 && garde97() === avant97, "fond commun retiré : tout est comme avant (" + fond97() + ")");
}
// 101. « Couleurs du site » : une couleur du gabarit changée partout, ses nuances avec elle, ⌘Z, ⌘⇧Z, une police, « Tout remettre d'origine » (teintes.py, teintes.js)
if (Teintes.la()) {
  choisit(null); peint(); const theme99 = JSON.stringify(themeSite() || null), n99 = pile.length + pileJ.length, sales99 = [...sales].sort().join();
  const F99 = Teintes.familles(), gab99 = () => (themeSite() || {}).gab || {}, var99 = (e, n) => win.getComputedStyle(e).getPropertyValue(n).trim();
  const vu99 = () => { for (const f of F99) for (const x of f.l) { if (/^(000000|ffffff)$/.test(x.h)) continue; const v = "rgb(" + [0, 2, 4].map(i => parseInt(x.h.slice(i, i + 2), 16)).join(", ") + ")", e = [...doc.querySelectorAll("main *, footer *, header *")].find(e => !e.closest("mep-a,mep-s") && !e.matches("[style*='--mep']") && !P.el[selecteur(e)] && win.getComputedStyle(e).color === v); if (e) return { f, x, e, v }; } return null; }, V = vu99();
  verifie(F99.length > 3 && F99.every((f, i) => !i || F99[i - 1].n >= f.n), "les couleurs du site se rangent par familles, la plus employée d'abord (" + F99.length + ")");
  await Teintes.ouvre(); const R99 = window.ATELIER_FENETRE.ouverte("teintes"); await attends(() => R99.querySelector(".tei"), "la fenêtre « Couleurs du site »");
  verifie(R99.querySelectorAll(".tei[data-h]").length === F99.length && R99.querySelectorAll(".tei[data-p]").length > 0, "la fenêtre « Couleurs du site » les montre, et les polices (" + R99.querySelectorAll(".tei").length + ")");
  if (V) {
    const i = R99.querySelector('.tei[data-h="' + V.f.h + '"] [data-hexa]'); i.value = "#118844"; i.dispatchEvent(new Event("change", { bubbles: true })); await new Promise(f => setTimeout(f, 700));
    verifie(gab99().c[V.f.h] === "#118844" && var99(doc.documentElement, "--g-" + V.f.h) === "#118844" && var99(doc.documentElement, "--g-" + V.f.h + "-v") === "17,136,68", "une couleur changée par son code : la feuille du thème la dit");
    const vert99 = win.getComputedStyle(V.e).color; verifie(vert99 !== V.v && Teintes.quelle(hexRgb(vert99)) === V.x.h, "ce qui la portait dans la page a changé (" + V.v + " → " + vert99 + ")");
    verifie(V.f.l.every(x => gab99().c[x.h] || x.h === V.f.h), "ses nuances ont suivi (" + V.f.l.length + ")");
    recule(pile, avenir); await new Promise(f => setTimeout(f, 700)); verifie(!gab99().c && win.getComputedStyle(V.e).color === V.v, "⌘Z la rend (" + win.getComputedStyle(V.e).color + ")");
    recule(avenir, pile); await new Promise(f => setTimeout(f, 700)); verifie(gab99().c && gab99().c[V.f.h] === "#118844" && win.getComputedStyle(V.e).color === vert99, "⌘⇧Z la remet");
  }
  R99.querySelector("[data-tout]").click(); await new Promise(f => setTimeout(f, 700)); verifie(!gab99().c && !gab99().p && (!V || win.getComputedStyle(V.e).color === V.v) && !/--g-/.test((doc.querySelector("style[data-mep-theme]") || {}).textContent || ""), "« Tout remettre d'origine » : le site a ses couleurs");
  while (pile.length + pileJ.length > n99) recule(pile, avenir); window.ATELIER_FENETRE.ferme("teintes");
  verifie(JSON.stringify(themeSite() || null) === theme99, "couleurs du site : tout annulé, le thème est comme avant"); if (!sales99.split(",").includes(version + "/*")) sales.delete(version + "/*"); choisit(null); peint();
}
// 103. « Tous les pareils » (pareils.js) : un titre du site, puis tous ceux que le site dessine comme lui, sur toutes les pages ; un titre réglé à part garde ses réglages
{
  choisit(null); range(); const n103 = pile.length, avant103 = JSON.stringify(P), px103 = l => [...new Set([].map.call(l, x => win.getComputedStyle(x).fontSize))].join();
  const T103 = [].filter.call(doc.querySelectorAll("main h2, main h3, main a, main p"), e => e.getClientRects().length && !e.closest("mep-a") && e.textContent.trim()).map(e => ({ e, k: Pareils.cle(e) })).filter(x => x.k).map(x => Object.assign(x, { l: Pareils.tous(x.k) })).filter(x => x.l.length > 2 && !x.l.some(y => P.el[selecteur(y)]))[0];
  verifie(!!T103, "un élément du site qui a des pareils");
  if (T103) {
    const seul103 = T103.l.find(x => x !== T103.e), avait103 = px103([T103.e]);
    choisit(T103.e); peint(); const b = panneau.querySelector('[data-act="pareils"]'); verifie(b && b.textContent.includes(T103.l.length), "« " + (b && b.textContent) + " » dans son volet");
    b.click(); verifie(Pareils.la() && sel === T103.k && !panneau.querySelector('[data-rub="place"]') && !!panneau.querySelector('[data-act="pareilsSort"]'), "le volet règle tous les pareils : leur allure, pas leur place");
    ecrire("g.fs", 33); rendu(); valide(); peint(); verifie(px103(T103.l) === "33px", "leur taille change d'un coup (" + T103.l.length + " : " + px103(T103.l) + ")");
    panneau.querySelector('[data-act="pareilsSort"]').click(); verifie(!Pareils.la() && trouve(sel) === T103.e, "« Celui-ci seulement » : de retour à l'élément");
    choisit(seul103); ecrire("g.fs", 21); rendu(); valide(); peint(); verifie(px103([seul103]) === "21px" && px103(T103.l.filter(x => x !== seul103)) === "33px", "un élément réglé à part garde sa taille (" + px103([seul103]) + ")");
    range(); const E103 = store.pages[version + "/*"], O103 = E103 && E103.out ? E103.out.css : ""; verifie(E103 && E103.el[T103.k] && O103.includes(T103.k + "{"), "rangés pour toutes les pages, et écrits pour le site");
    while (pile.length > n103) recule(pile, avenir); range(); choisit(null); peint();
    verifie(px103([T103.e]) === avait103 && JSON.stringify(P) === avant103, "tout annulé : la page est comme avant (" + px103([T103.e]) + ")");
  }
}
// 104. dans une rangée ou une colonne du gabarit (« flex »), une largeur ou une hauteur réglée prend, même si la rangée partageait la place autrement (noteRangee, editeur.js)
{
  choisit(null); range(); const n104 = pile.length, avant104 = JSON.stringify(P);
  const sens104 = e => { const c = win.getComputedStyle(e.parentElement); return !/flex$/.test(c.display) || win.getComputedStyle(e).position === "absolute" ? "" : /^column/.test(c.flexDirection) ? "h" : "w"; };
  const tenu104 = (e, k, d) => { const s = selecteur(e); if (!s || P.el[s] || e.closest("mep-a,mep-s,mep-f,svg")) return false; const n = k === "w" ? "offsetWidth" : "offsetHeight", v = e[n], st = e.getAttribute("style"); if (v < 60) return false; e.style.setProperty(k === "w" ? "width" : "height", v + d + "px", "important"); const r = Math.abs(e[n] - v) < 1; st == null ? e.removeAttribute("style") : e.setAttribute("style", st); return r; };      // la rangée y décide : la règle toute simple n'y fait rien
  let E104 = null, d104 = 0; for (const e of doc.querySelectorAll("body *")) { if (!/^(DIV|UL|LI|SPAN|A|P|BUTTON|NAV|H2)$/.test(e.tagName) || !e.getClientRects().length || !sens104(e)) continue; d104 = [-24, 40].find(d => tenu104(e, sens104(e), d)); if (d104) { E104 = e; break; } }
  verifie(!!E104, "un élément du site dont le gabarit décide la taille");
  if (E104) {
    const k = sens104(E104), n = k === "w" ? "offsetWidth" : "offsetHeight", v = E104[n]; choisit(E104); ecrire("g." + k, v + d104); rendu(); valide(); peint();
    verifie(Math.abs(trouve(sel)[n] - (v + d104)) <= 1, "il prend la " + (k === "w" ? "largeur" : "hauteur") + " réglée (" + E104.tagName.toLowerCase() + ", " + v + " → " + trouve(sel)[n] + ")");
    while (pile.length > n104) recule(pile, avenir); range(); choisit(null); peint(); verifie(E104[n] === v && JSON.stringify(P) === avant104, "annulé : sa taille d'avant (" + E104[n] + ")");
  }
}
// 102. une ambiance (modeles-ambiances.js) emmène le fond de toutes les pages quand c'est une couleur choisie à la main ; « Annuler » remet le fond et le thème, même après une deuxième
{
  const theme102 = () => JSON.stringify(themeSite() || null), fond102 = () => win.getComputedStyle(doc.body).backgroundColor, id102 = ["amb-kraft", "amb-mer"];
  choisit(null); range(); const avant102 = theme102(), n102 = pile.length, sales102 = [...sales].sort().join(), origine102 = fond102();
  porteeRegleCommun(c => { c.bg = "#aa0000"; }); rendu(); valide(); peint(); verifie(fond102() === "rgb(170, 0, 0)", "un fond commun rouge (" + fond102() + ")"); const rouge102 = theme102();
  poseModele(id102[0]); const un102 = fond102(); verifie(couleurLiee(fondCommun().bg) && un102 !== "rgb(170, 0, 0)" && theme102() !== rouge102, "une ambiance : le fond de toutes les pages prend sa couleur (" + un102 + ")");
  poseModele(id102[1]); verifie(fond102() !== un102, "une autre ambiance : il suit encore (" + fond102() + ")");
  recule(pile, avenir); verifie(fond102() === un102, "« Annuler » : la première ambiance et son fond (" + fond102() + ")"); recule(pile, avenir);
  verifie(fond102() === "rgb(170, 0, 0)" && theme102() === rouge102, "encore : le rouge et le thème d'avant (" + fond102() + ")");
  while (pile.length > n102) recule(pile, avenir); range();
  verifie(fond102() === origine102 && theme102() === avant102, "ambiances annulées : le fond et le thème du début (" + fond102() + ")");
  { const l = doc.createElement("link"); l.rel = "stylesheet"; l.href = new URL("polices/barlow/police.css?attend", location.href).href; doc.head.appendChild(l);      // Safari retient une feuille réécrite tant qu'une autre se charge : ecritFeuille (editeur.js) la lui fait prendre
    porteeRegleCommun(c => { c.bg = "#00aa00"; }); rendu(); verifie(fond102() === "rgb(0, 170, 0)", "un réglage se voit tout de suite, même pendant qu'une police arrive (" + fond102() + ")"); valide(); recule(pile, avenir); l.remove(); range(); verifie(fond102() === origine102, "et s'annule (" + fond102() + ")"); }
  if (!sales102) [...sales].forEach(k => { if (!sales102.split(",").includes(k)) sales.delete(k); });
}
// 100. « Toute la page », rubrique « Navigation » : la fenêtre des passages (essayée en 201), les liens dans les textes, la barre de défilement, le menu du haut en ☰, et une page sans son en-tête (navigation.js)
{
  choisit(null); range(); const P100 = JSON.stringify(P), n100 = pile.length, dort100 = ms => new Promise(f => setTimeout(f, ms)), css100 = () => doc.querySelector("#mep-css").textContent, vu100 = s => trouve(s).getClientRects().length > 0;
  try {
    choisit(doc.body); peint(); panneau.querySelector('.rubriques [data-rub="nav"]').click(); await dort100(60);
    verifie(!!panneau.querySelector('[data-g="passage"] [data-act="passageFenetre"]') && porteeSait("body", "nav").commun, "« Navigation » : les passages d'une page à l'autre ont leur fenêtre, et les autres réglages valent d'office pour toutes les pages");
    verifie([...doc.querySelectorAll("style")].some(x => /@view-transition\{navigation:none\}/.test(x.textContent)), "dans l'appli, le navigateur ne joue pas de passage de lui-même");
    ecrire("c.lns.c", "#ffd400"); ecrire("c.lns.u", "non"); ecrire("c.barr.l", "fine"); ecrire("c.barr.c", "#ed1566"); ecrire("c.selt.bg", "#ed1566"); rendu(); valide(); peint();
    ajoute("texte", { html: 'Un <a href="contact.html">lien</a> dans un texte' }, 300, 60); const l100 = win.getComputedStyle(trouve(sel).querySelector("a")), t100 = [l100.color, l100.textDecorationLine || l100.webkitTextDecorationLine || l100.textDecoration].join(" ");
    verifie(/^rgb\(255, 212, 0\) none/.test(t100), "un lien dans un texte : sa couleur, sans trait dessous (" + t100 + ")");
    verifie(/::selection\{[^}]*#ed1566/.test(css100()) && /scrollbar-width:thin/.test(css100()), "le texte sélectionné et la barre de défilement sont écrits pour le site");
    choisit(doc.body); peint(); const M100 = menuBascule();
    if (M100) {
      const cache100 = x => /display: ?none/.test(x[1]), liens100 = M100.r.find(cache100)[0], rond100 = M100.r.find(x => !cache100(x))[0], montre100 = s => [...doc.querySelectorAll("header " + s)].some(e => e.getClientRects().length > 0);
      ecrire("c.mnu.q", "toujours"); rendu(); valide(); peint(); verifie(!montre100(liens100) && montre100(rond100), "le menu du haut, toujours en ☰ : le bouton remplace les liens (" + M100.de + " px d'origine)");
      ecrire("c.mnu.q", undefined); rendu(); valide(); peint(); verifie(!P.el.body.c.mnu && montre100(liens100) === win.matchMedia("(min-width:" + (M100.de + 1) + "px)").matches, "remis comme d'origine : les liens reviennent");
    }
    const Z100 = zonesDePage(); verifie(Z100.length > 1, "ce qui entoure la page (" + Z100.map(z => z.nom).join(", ") + ")");
    const s100 = Z100[0].s, case100 = () => [...panneau.querySelectorAll('[data-act="zonePage"]')].find(x => x.dataset.v === s100), avant100 = JSON.stringify(P.el[s100] || null); case100().click(); await dort100(60);
    verifie(!vu100(s100) && !P.el[s100].partout, "« " + Z100[0].nom + " » décoché : caché sur cette page seulement"); case100().click(); await dort100(60); verifie(vu100(s100) && JSON.stringify(P.el[s100] || null) === avant100, "recoché : revenu, sans rien laisser");
  } finally { const x = doc.getElementById("mep-passage"); if (x) x.remove(); choisit(null); while (pile.length > n100) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P100, "navigation : tout annulé, la page est comme avant");
}
// 90. ce que le site cache tant qu'on ne clique pas (sous-menu, visionneuse) s'ouvre pour être réglé, et les états « page en cours » et « après défilement » se règlent (etats.js)
{
  choisit(null); const P90 = JSON.stringify(P), n90 = pile.length, vu90 = e => !!e && e.getClientRects().length > 0 && win.getComputedStyle(e).display !== "none";
  const sub90 = doc.querySelector(".sub"), lb90 = doc.querySelector(".lightbox"), autre90 = doc.querySelector("main h1, main h2"), lien90 = doc.querySelector('nav.nav-box a[href="contact.html"]'), tete90 = doc.querySelector("header.site-head");
  try {
    if (sub90) {
      choisit(sub90.querySelector("a")); verifie(vu90(sub90), "un lien du sous-menu choisi : le sous-menu s'ouvre dans l'éditeur");
      choisit(autre90); verifie(!vu90(sub90), "choisir autre chose le referme");
      choisit(sub90.closest("li")); peint(); const b = panneau.querySelector('[data-act="cacheBascule"]'); if (b) b.click();
      verifie(b && vu90(sub90), "« Ouvrir » sur le lien du sous-menu");
    }
    if (lb90) { choisit(lb90); verifie(vu90(lb90) && !!lb90.querySelector("img").getAttribute("src"), "la visionneuse choisie s'ouvre, avec une image");
      peint(); const g90 = panneau.querySelector('[data-g="caches"]'); verifie(g90 && /visionneuse/.test(g90.textContent) && !/au survol/.test(g90.textContent), "le volet l'appelle par son nom, ouverte aussi"); choisit(autre90); verifie(!vu90(lb90) && !lb90.querySelector("img").getAttribute("src"), "et se referme"); }
    if (lien90) {
      choisit(lien90); peint(); panneau.querySelector('[data-act="etatIci"]').click();
      verifie(enSurvol && etatEdite === "ici" && lien90.getAttribute("aria-current") === "page" && panneau.querySelector(".sv-bandeau.sv-etat"), "« Page en cours » : le volet règle l'état du lien");
      const rub90 = () => OPT.volet === "tout" ? "tout" : (panneau.querySelector(".rubriques .on") || { dataset: {} }).dataset.rub; verifie(/^(texte|tout)$/.test(rub90()), "et s'ouvre sur « Texte », pas sur une rubrique grisée (" + rub90() + ")");
      ecrire("c.color", "#ff0000"); rendu(); valide(); peint();
      verifie(P.el[sel].c.ici && P.el[sel].c.ici.color === "#ff0000" && !P.el[sel].c.color && win.getComputedStyle(lien90).color === "rgb(255, 0, 0)", "sa couleur va dans c.ici et se voit (" + win.getComputedStyle(lien90).color + ")");
      passeSurvol(false); verifie(win.getComputedStyle(lien90).color !== "rgb(255, 0, 0)" && !lien90.hasAttribute("aria-current"), "en « Normal », le lien reprend son allure ordinaire");
    }
    if (tete90) {
      choisit(tete90); peint(); const b = panneau.querySelector('[data-act="etatDfl"]'), r90 = panneau.querySelector('.rubriques [data-rub="contenu"]'); verifie(!!b, "l'en-tête propose « après défilement »");
      verifie(r90 && !/Lien/.test(r90.textContent), "sous une icône qui ne s'appelle pas « Lien » (" + (r90 || {}).textContent + ")");
      if (b) { b.click(); ecrire("c.bg", "#203040"); rendu(); valide(); peint();
        verifie(tete90.classList.contains("scrolled") && win.getComputedStyle(tete90).backgroundColor === "rgb(32, 48, 64)" && P.el[sel].c.dfl.bg === "#203040", "« Après défilement » : le fond se voit et va dans c.dfl");
        passeSurvol(false); verifie(win.getComputedStyle(tete90).backgroundColor !== "rgb(32, 48, 64)" && !tete90.hasAttribute("data-mep-dfl"), "en « Normal », l'en-tête reprend son allure"); }
    }
  } finally { passeSurvol(false); choisit(null); while (pile.length > n90) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P90 && !doc.querySelector("[data-mep-ouvre],[data-mep-ici],[data-mep-dfl]"), "caché et états : tout annulé, la page est comme avant");
}
// 91. ce que les éléments du site règlent encore : une vidéo, une image cliquable, un formulaire, une animation faite par le script du gabarit (elements-site.js)
{
  choisit(null); const P91 = JSON.stringify(P), n91 = pile.length, y91 = win.scrollY;
  const du91 = q => [...doc.querySelectorAll(q)].find(e => !e.closest("mep-a")), film91 = du91("main video"), img91 = [...doc.querySelectorAll("main img")].find(i => !i.closest("a,button,mep-a") && i.getBoundingClientRect().width > 60), logo91 = doc.querySelector(".pin-logo"), form91 = du91("main form,footer form");      // ceux du gabarit : les essais d'avant ont pu en laisser d'ajoutés
  const regle91 = (k, v) => { ecrire(k, v); rendu(); valide(); peint(); }, grp91 = g => panneau.querySelector('[data-g="' + g + '"]'), pose91 = e => ["loop", "controls", "data-mep-lien", "role", "data-mep-dest", "data-mep-merci"].map(a => e.getAttribute(a)).join("|");
  const avant91 = [film91, img91, form91].map(e => e && pose91(e));
  try {
    if (film91) {
      choisit(film91); peint(); const l = film91.hasAttribute("loop"); regle91("c.vid.boucle", l ? "0" : "1"); regle91("c.vid.cmd", "1");
      verifie(/Lecture automatique/.test(grp91("video").textContent) && film91.hasAttribute("loop") !== l && film91.hasAttribute("controls"), "une vidéo du site : sa boucle et ses commandes se règlent");
    }
    if (img91) {
      choisit(img91); peint(); verifie(!!grp91("lienclic") && !!panneau.querySelector('[data-act="lienFichier"]'), "une image du site propose un lien au clic, et de choisir un fichier");
      regle91("c.lien", "contact.html"); verifie(img91.getAttribute("data-mep-lien") === "contact.html" && img91.getAttribute("role") === "link", "elle devient cliquable");
    }
    if (form91) {
      choisit(form91); peint(); verifie(!!grp91("formsite"), "un formulaire du site a ses réglages"); regle91("c.form.dest", "essai@exemple.ch"); regle91("c.form.merci", "Merci !");
      verifie(form91.getAttribute("data-mep-dest") === "essai@exemple.ch" && form91.getAttribute("data-mep-merci") === "Merci !", "son destinataire et son mot après l'envoi");
    }
    if (logo91 && /fixed|sticky/.test(win.getComputedStyle(logo91).position)) {
      choisit(logo91); peint(); const g = grp91("scriptanim"), c = panneau.querySelector('[data-act="figeBascule"]'); verifie(g && /se cache/.test(g.textContent) && c, "le logo qui se retire quand la page descend : le volet le dit et propose de le couper");
      c.click(); verifie((P.el[sel].c || {}).fige === true && JSON.stringify(compile(P.el, P.aj, P.ord, P.sec).fige || []).includes(sel), "coupé : noté pour la page");
      win.scrollTo({ top: 700, behavior: "instant" }); await new Promise(f => setTimeout(f, 250)); win.scrollTo({ top: 900, behavior: "instant" }); await new Promise(f => setTimeout(f, 500));
      verifie(+win.getComputedStyle(logo91).opacity > 0.9, "page défilée : il reste visible (" + win.getComputedStyle(logo91).opacity + ")");
    }
  } finally { win.scrollTo({ top: y91, behavior: "instant" }); choisit(null); while (pile.length > n91) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P91 && [film91, img91, form91].every((e, i) => !e || pose91(e) === avant91[i]), "éléments du site : tout annulé, leurs attributs sont ceux du gabarit");
}
// 92. un morceau du site se duplique, se colle sur une autre page avec son allure, s'ajoute et se retire dans sa liste ; une date ajoutée se range à son jour (copies.js, allure.js, listes.js)
{
  choisit(null); const P92 = JSON.stringify(P), n92 = pile.length, page92 = page, presse92 = presse, vu92 = e => !!e && e.getClientRects().length > 0;
  const act92 = a => { peint(); const b = panneau.querySelector('[data-act="' + a + '"]'); if (!b || b.disabled) throw new Error("pas de bouton « " + a + " » (" + sel + ")"); b.click(); };
  const va92 = async f => { ouvrePage(f); await attends(() => doc && doc.readyState === "complete" && srcPage && doc.querySelector("#mep-css") && doc.location.pathname.endsWith("/" + f), "la page " + f, 120000); };
  const S92 = [...doc.querySelectorAll("main > section")].filter(vu92), un92 = S92[1], haut92 = un92.offsetHeight, fond92 = win.getComputedStyle(un92).backgroundColor;
  try {
    choisit(un92); dupliquer(); const c = trouve(sel); verifie(estCopie(c) && c.previousElementSibling === un92 && Math.abs(c.offsetHeight - haut92) < 2, "une section du site se duplique, juste après elle, pareille (" + c.offsetHeight + " pour " + haut92 + ")");
    ecrire("c.bg", "#203040"); rendu(); valide(); verifie(win.getComputedStyle(c).backgroundColor === "rgb(32, 48, 64)" && win.getComputedStyle(un92).backgroundColor === fond92, "la copie a ses réglages à elle"); recule(pile, avenir); recule(pile, avenir); verifie(!P.cop.length && !doc.querySelector("[data-mep-c]"), "⌘Z la retire");
    const li92 = [...doc.querySelectorAll("main li")].find(e => vu92(e) && entreeListe(e) === e && pareillesDe(e).length > 2);
    if (li92) {
      const n = pareillesDe(li92).length; choisit(li92); act92("listePlus"); const e = trouve(sel); verifie(estCopie(e) && e.previousElementSibling === li92 && pareillesDe(li92).length === n + 1, "« Ajouter » dans une liste du site : une entrée de plus");
      act92("listeMonte"); verifie(li92.previousElementSibling === trouve(sel), "▲ la fait passer avant la précédente");
      choisit(li92); act92("listeOte"); verifie(!vu92(li92) && P.el[selecteur(li92)].c.ote === 1, "« Retirer » : l'entrée du gabarit n'est plus dans la page"); choisit(trouve(P.cop[0] && cleCopie(P.cop[0]))); act92("listeRemet"); verifie(vu92(li92) && trouve(sel) === li92, "« ↺ » la remet");
      choisit(null); while (pile.length > n92) recule(pile, avenir); verifie(JSON.stringify(P) === P92, "la liste est comme avant");
    }
    choisit(un92); const pos92 = win.getComputedStyle(un92).position; copier();
    if (site.versions.find(x => x.nom === version).pages.includes("agenda.html")) {
      await va92("agenda.html"); const a = JSON.stringify(P), n = pile.length, l = [...doc.querySelectorAll("main > *")].filter(vu92); choisit(l[l.length - 1]); coller(); const k = trouve(sel);
      verifie(estCopie(k) && k.parentElement.tagName === "MAIN" && Math.abs(k.offsetHeight - haut92) < 2 && win.getComputedStyle(k).position === pos92, "collée sur une autre page, elle garde son allure (" + [k.offsetHeight, haut92, win.getComputedStyle(k).position, pos92] + ")");
      choisit(null); while (pile.length > n) recule(pile, avenir);
      const d = doc.querySelector("main li[data-mep-j]"), hier = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
      if (d) {
        const avenir92 = jourVu(d) > hier; choisit(d); act92("listePlus"); verifie(estCopie(trouve(sel)) && trouve(sel).previousElementSibling === d && !!panneau.querySelector("[data-jour]"), "une date de plus à l'agenda, avec son jour à choisir"); verifie(nomCalque(d, null, 3).includes(d.querySelector("time").textContent.trim().slice(-4)), "dans les calques, une date se reconnaît à son jour (" + nomCalque(d, null, 3) + ")");
        const j = panneau.querySelector("[data-jour]"); j.value = hier; j.onchange(); const e = trouve(sel), t = e.querySelector("time");
        verifie(t.getAttribute("datetime").slice(0, 10) === hier && t.textContent.includes(hier.slice(0, 4)), "son jour changé, son texte le dit (" + t.textContent + ")");
        if (avenir92 && !e.hasAttribute("data-iso")) verifie(e.parentElement !== d.parentElement && memeSorte(e.parentElement, "li").every(x => jourVu(x) < aujourdhui()), "un jour passé : elle rejoint les dates passées");
      }
      choisit(null); while (pile.length > n) recule(pile, avenir); verifie(JSON.stringify(P) === a && !doc.querySelector("[data-mep-c]"), "l'agenda est comme avant"); await va92(page92);
    }
  } finally { presse = presse92; if (page !== page92) await va92(page92); choisit(null); while (pile.length > n92) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P92, "copies : tout annulé, la page est comme avant");
}
// 96. Les modèles : un modèle inscrit par ajouteModeles arrive dans « Ajouter », son aperçu au survol se pose puis se défait sans rien laisser,
// la sélection se garde dans « Mes modèles » (commun/modeles.json dans l'appli), se repose, et le gestionnaire « Modèles » s'ouvre dans sa fenêtre.
{
  choisit(null); range(); const P96 = JSON.stringify(P), n96 = pile.length, vrais96 = { prompt: window.prompt, confirm: window.confirm }, avant96 = MesModeles.liste().length;
  const dort96 = n => new Promise(f => setTimeout(f, n));
  try {
    ajouteModeles("Boutons et liens", [{ id: "essai-mac-duo", nom: "Essai duo", fait: () => ({ sorte: "objets", w: 260, h: 60, objets: [["bouton", { html: "Duo", href: "#" }, secG(0, 0, 200, { h: 60 }), secG(0, 0, 200, { h: 60 }), { bg: "#9781ff" }, "Bouton"], ["texte", { html: "→" }, secG(220, 10, 40), secG(220, 10, 40), {}, "Flèche"]] }) }]);
    verifie(!!voletAjouter.querySelector('[data-n="mod:essai-mac-duo"]'), "un modèle inscrit arrive dans sa famille du catalogue");
    const s96 = doc.querySelectorAll("mep-s").length; apercuDebut("sec:bandeau"); await dort96(60);
    verifie(doc.querySelectorAll("mep-s").length === s96 + 1 && pile.length === n96, "aperçu : la section se pose dans la page, rien dans « Annuler »");
    apercuFin(); await dort96(60); verifie(JSON.stringify(P) === P96 && doc.querySelectorAll("mep-s").length === s96, "la souris s'en va : la page est comme avant");
    const a96 = doc.querySelectorAll("mep-a").length; NOUVEAUX["mod:essai-mac-duo"](); verifie(doc.querySelectorAll("mep-a").length === a96 + 3 && pile.length === n96 + 1, "le modèle posé : une boîte et ses deux objets, un seul pas");
    window.prompt = () => "Duo de l'essai"; window.confirm = () => true;
    const m96 = await MesModeles.garde(); verifie(!!m96 && MesModeles.liste().length === avant96 + 1, "la sélection est gardée dans « Mes modèles »");
    const D96 = window.ATELIER_DISQUE, t96 = D96 ? await D96.texte("commun/modeles.json") : localStorage.getItem("mep-mes-modeles");      // comme en ligne (ATELIER_ESSAI_WEB) : pas de disque, le navigateur les garde
    verifie(!!t96 && t96.includes(m96.id), D96 ? "dans commun/modeles.json, pour tous les sites" : "gardé dans ce navigateur (comme en ligne)");
    NOUVEAUX["moi:" + m96.id](); await attends(() => doc.querySelectorAll("mep-a").length === a96 + 6, "le modèle gardé se repose", 8000);
    verifie(true, "le modèle gardé se repose");
    await GestionModeles.ouvre(); const R96 = window.ATELIER_FENETRE.ouverte("modeles"); const r96 = R96 && (R96.then ? await R96 : R96);
    await attends(() => r96 && r96.querySelector(".mm .mm-t"), "le gestionnaire « Modèles » s'ouvre", 15000);
    const mm96 = r96.querySelector(".mm"); verifie(mm96.ownerDocument.defaultView.getComputedStyle(mm96).display === "grid" && r96.querySelectorAll(".mm-t").length > 60, "le gestionnaire montre tous les modèles, habillé (" + r96.querySelectorAll(".mm-t").length + ")");
    const sans96 = [...r96.querySelectorAll(".mm-t")].filter(t => { const s = t.lastElementChild, d = t.firstElementChild; return !s || s === d || !s.textContent.trim() || !d.firstElementChild && !d.textContent.trim(); }).map(t => t.dataset.k), amb96 = r96.querySelector(".amb-mini");
    verifie(!sans96.length && amb96 && mm96.ownerDocument.defaultView.getComputedStyle(amb96).display === "flex" && amb96.closest(".mm-t").textContent.includes("Galerie blanche"), "chaque modèle du gestionnaire a son dessin et son nom (sans : " + sans96.slice(0, 6).join(", ") + ")");
    window.ATELIER_FENETRE.ferme("modeles");
    verifie(await MesModeles.retire(m96.id) && MesModeles.liste().length === avant96, "le modèle gardé se supprime");
  } finally {
    window.prompt = vrais96.prompt; window.confirm = vrais96.confirm; apercuFin();
    delete MODELES["essai-mac-duo"]; delete NOUVEAUX["mod:essai-mac-duo"]; FAMILLES_MODELES.forEach(f => { const i = f[1].indexOf("essai-mac-duo"); if (i >= 0) f[1].splice(i, 1); }); peintAjouter();
    choisit(null); while (pile.length > n96) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P96, "modèles : tout annulé, la page est comme avant");
}
// 93. les composants libres et les widgets : posés, leur volet et leur licence, leurs fichiers pris dans le logiciel, au repos dans l'appli, vivants en « Naviguer », tout annulé (composants.js, widgets.js, vivant.js)
{
  choisit(null); const P93 = JSON.stringify(P), n93 = pile.length, calme93 = win.matchMedia("(prefers-reduced-motion: reduce)").matches, b93 = id => doc.querySelector("mep-a .mepw-cp-" + id);
  const ph93 = [...new Set([].map.call(doc.querySelectorAll("main img"), i => i.getAttribute("src")).filter(s => /photos\//.test(s || "")))].slice(0, 3), grp93 = () => [...panneau.querySelectorAll("[data-g]")].map(g => g.dataset.g);
  try {
    verifie(ph93.length === 3, "trois photos de la page pour les composants (" + ph93.length + ")");
    const pose93 = (id, f) => { choisit(null); f(); rendu(); peint(); const g = grp93(); verifie(g.includes("w-cp-" + id) && g.includes("w-cp-merci") && /licence/i.test(panneau.textContent), "« " + COMPOSANTS[id].nom + " » posé, avec son volet et sa licence (" + g.join(" ") + ")"); };
    pose93("glitch", () => cpPose("glitch", { src: ph93[0], quand: "auto", duree: 2, de: 0, a: 100, secoue: 20, tranches: 6, haut: 15 }, 420, 300));
    pose93("avantapres", () => cpPose("avantapres", { a: ph93[0], b: ph93[1], la: "Avant", lb: "Après", pos: 50, trait: "#ffffff", ep: 2 }, 640, 420));
    pose93("panorama", () => cpPose("panorama", { src: ph93[2], tourne: 2, champ: 100 }, 720, 400));
    pose93("annote", () => NOUVEAUX["cp:entoure"]());
    pose93("machine", () => NOUVEAUX["cp:machine"]());
    pose93("compteur", () => cpPose("compteur", { de: 0, a: 350, dec: 0, apres: "", legende: "représentations", duree: 1, quand: "auto" }, 260, 130));
    pose93("confettis", () => NOUVEAUX["cp:confettis"]());
    pose93("penche", () => cpPose("penche", { src: ph93[1], max: 12, echelle: 1.04, persp: 900, vitesse: 400, reflet: true, refletMax: 0.35 }, 360, 460));
    pose93("livre", () => cpPose("livre", { items: ph93.map(src => ({ src })), couverture: true, ombre: 0.5, vitesse: 300, ratio: 0.71 }, 760, 540));
    pose93("brouille", () => NOUVEAUX["cp:brouille"]());
    pose93("qrcode", () => NOUVEAUX["cp:qrcode"]());
    choisit(null); ajoute("widget", { service: "spotify", lien: "https://open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy", auclic: true }, 480, 352, { nom: "Spotify" }); rendu(); peint();
    verifie(["w-widget", "w-widget-clic", "w-widget-demande"].every(g => grp93().includes(g)) && /Internet/.test(panneau.textContent), "un widget Spotify : son volet dit ce qu'il demande");
    await attends(() => win.PowerGlitch && win.pannellum && win.RoughNotation && win.Typed && win.countUp && win.confetti && win.VanillaTilt && win.St && win.baffle && win.customElements.get("img-comparison-slider"), "les fichiers des composants", 30000);
    const fic93 = [...doc.querySelectorAll("script[data-mep-cp],link[data-mep-cp]")].map(s => s.src || s.href);
    verifie(fic93.length >= 10 && fic93.every(s => /\/editeur\/composants\/[a-z0-9]+\//.test(s)), "leurs fichiers viennent du logiciel, sans Internet (" + fic93.length + " : " + fic93[0] + ")");
    await attends(() => b93("panorama").querySelector(".pnlm-container") && doc.querySelectorAll("mep-a .mepw-cp-annote svg.rough-annotation").length && b93("qrcode").querySelector("svg path"), "l'image fixe des composants", 15000);
    verifie(!b93("glitch").querySelector("[data-glitched]") && !b93("livre").querySelector(".stf__parent") && !(b93("penche").querySelector(".mepw-cp-carte") || {}).vanillaTilt && b93("machine").querySelector(".mepw-cp-tape").textContent === "du cirque" && !/<span/.test(b93("brouille").querySelector(".mepw-cp-t").innerHTML),
      "dans l'appli, rien ne bouge : glitch, livre, carte, machine, texte brouillé au repos");
    document.querySelector('#mode [data-v="nav"]').click();
    await attends(() => b93("livre").querySelector(".stf__parent") && b93("compteur").querySelector(".mepw-cp-n").textContent === "350", "en « Naviguer », le livre et le compteur", 15000);
    verifie(b93("livre").querySelector(".mepw-cp-pages").offsetWidth <= b93("livre").offsetWidth + 1, "en « Naviguer » : le livre s'ouvre dans son cadre (" + b93("livre").querySelector(".mepw-cp-pages").offsetWidth + " pour " + b93("livre").offsetWidth + ")");
    const pg93 = b93("livre").__mepCpPage || 0; b93("livre").querySelector(".mepw-cp-suiv").click();
    await attends(() => (b93("livre").__mepCpPage || 0) > pg93, "la page du livre tourne", 8000);
    if (!calme93) await attends(() => b93("glitch").querySelector("[data-glitched]") && (b93("penche").querySelector(".mepw-cp-carte") || {}).vanillaTilt, "le glitch et la carte qui penche", 8000);
    verifie(true, calme93 ? "le Mac demande moins de mouvement : glitch, carte et machine restent calmes" : "le glitch se joue, la carte penche");
    b93("confettis").querySelector(".mepw-cp-bout").click(); await new Promise(f => setTimeout(f, 300));      // canvas-confetti ne lance rien chez qui demande moins de mouvement (disableForReducedMotion)
    if (!calme93) verifie([...doc.querySelectorAll("body > canvas")].some(c => win.getComputedStyle(c).position === "fixed"), "le bouton lance les confettis");
    doc.querySelector("mep-a .mepw-wid .mepw-wid-f").click();
    verifie(/^https:\/\/open\.spotify\.com\/embed\/album\/4aawyAB9vmqN3uQ7FjRGTy/.test((doc.querySelector("mep-a .mepw-wid iframe") || {}).src || ""), "le widget se charge au clic");
    document.querySelector('#mode [data-v="edit"]').click();
    await attends(() => !b93("livre").querySelector(".stf__parent") && !b93("glitch").querySelector("[data-glitched]") && !(b93("penche").querySelector(".mepw-cp-carte") || {}).vanillaTilt, "revenu dans l'appli, tout au repos", 8000);
    verifie(!!b93("panorama").querySelector(".pnlm-container") && b93("machine").querySelector(".mepw-cp-tape").textContent === "du cirque", "revenu dans l'appli : la photo 360° reste, la machine est remise à sa première phrase");
  } finally { if (mode !== "edit") document.querySelector('#mode [data-v="edit"]').click(); choisit(null); while (pile.length > n93) recule(pile, avenir); choisit(null); rendu(); peint(); }
  verifie(JSON.stringify(P) === P93 && !doc.querySelector("mep-a .mepw-cp, mep-a .mepw-wid"), "composants et widgets : tout annulé, la page est comme avant");
}
// 350. L'agenda du site (agenda.js, agenda-fenetre.js) : une date écrite en une ligne, la fiche, le mois, annuler, un fichier d'agenda relu tel qu'écrit,
// les dates que les gabarits montrent déjà, et l'adresse de contact qui suit. L'agenda du site est remis comme il était.
{
  choisit(null); range(); const P350 = JSON.stringify(P), e350 = JSON.stringify(store.pages[CLE_AGD] || null), sales350 = [...sales], vue350 = localStorage.getItem("mep-agenda-vue"), dort350 = ms => new Promise(f => setTimeout(f, ms));
  const annee = new Date().getFullYear() + 1, R350 = () => ATELIER_FENETRE.ouverte("agenda"), q = s => R350().querySelector(s), lignes = () => [...R350().querySelectorAll(".agd-corps .agd-l[data-id]")].map(e => e.textContent.replace(/\s+/g, " ").trim());
  const appuie = (e, k, o) => e.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, o || {}))), ecris = (c, v) => { c.focus(); c.value = v; c.dispatchEvent(new Event("input", { bubbles: true })); };
  const clic = e => { ["pointerdown", "mousedown"].forEach(t => e.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, button: 0 }))); ["pointerup", "mouseup"].forEach(t => e.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, button: 0 }))); e.click(); };
  try {
    delete store.pages[CLE_AGD]; Agd.relit(); localStorage.removeItem("mep-agenda-vue"); document.querySelector("#rail-agenda").click(); await attends(() => R350() && q(".agd-tout") && q("[data-champ=vite]"), "la fenêtre « Agenda »", 8000); await dort350(60);
    const nb = Agd.duSite().length; bilan.agenda = nb + " dates dans les pages du site"; verifie(!!q(".agd-accueil") && nb >= 20 && new RegExp("Reprendre les " + nb + " dates").test(q(".agd-accueil").textContent), "un agenda vide propose de reprendre les dates des pages (" + nb + ")");

    /* ce que le moteur comprend d'une ligne : les mêmes réponses partout */
    const lu350 = t => { const r = Agd.litLigne(t), l = Agd.etale(r); return [l.map(x => x.d.slice(5) + (x.h ? " " + x.h : "") + (x.h2 ? "-" + x.h2 : "") + (x.d2 ? " > " + x.d2.slice(5) : "")).join(", "), r.t, r.lieu, r.ville].join(" | "); };
    const rates = [[`12 mars ${annee} 20h Des pâtes au seum, Théâtricul, Chêne-Bourg`, "03-12 20:00 | Des pâtes au seum | Théâtricul | Chêne-Bourg"], [`sam. 5 juin ${annee} à 19h30 : Ginkgo, Parc Bertrand, Genève`, "06-05 19:30 | Ginkgo | Parc Bertrand | Genève"],
      [`du 3 au 5 avril ${annee} Stage d'équilibre, La Julienne`, "04-03 > 04-05 | Stage d'équilibre | La Julienne | "], [`05.10.${annee} 20:15 Cabaret, Salle du Lignon`, "10-05 20:15 | Cabaret | Salle du Lignon | "], [`3, 4 et 5 mai ${annee} 20h Ronde, Le Galpon`, "05-03 20:00, 05-04 20:00, 05-05 20:00 | Ronde | Le Galpon | "]]
      .map(([t, v]) => [t, lu350(t), v]).filter(x => x[1] !== x[2]);
    verifie(!rates.length, "une date se lit comme on la dirait (" + (rates.slice(0, 2).map(x => x.join(" => ")).join(" ; ") || "cinq façons") + ")");

    /* la ligne d'ajout, la fiche, l'état, annuler */
    const v = q("[data-champ=vite]"); ecris(v, `12 mars ${annee} 20h Des pâtes au seum, Théâtricul, Chêne-Bourg`); await dort350(40); const lu = q(".agd-lu").textContent; appuie(v, "Enter"); await dort350(60);
    verifie(/20h/.test(lu) && /Théâtricul/.test(lu) && lignes().length === 1 && /12.*20h.*Des pâtes au seum.*Théâtricul/.test(lignes()[0]), "une date ajoutée en une ligne, montrée avant d'être ajoutée (" + lu + " ; " + lignes() + ")");
    ecris(q("[data-champ=vite]"), `13 mars ${annee} 20h Des pâtes au seum, Théâtricul`); appuie(q("[data-champ=vite]"), "Enter"); await dort350(60); verifie(lignes().length === 2 && Agd.lis().evs.length === 1 && Agd.lis().lieux.length === 1, "la deuxième date rejoint le même événement et le même lieu");
    clic(q(".agd-corps .agd-l")); await dort350(50); const h = q('.agd-fiche [data-k="x.h"]'); ecris(h, "19h30"); h.dispatchEvent(new Event("change", { bubbles: true })); h.blur(); await dort350(60); verifie(agendaDates()[0].h === "19:30" && /19h30/.test(lignes()[0]), "l'heure se change dans la fiche (" + lignes()[0] + ")");
    clic(q('.agd-fiche [data-a="etat"][data-e="complet"]')); await dort350(60); verifie(agendaDates()[0].etat === "complet" && /Complet/.test(lignes()[0]) && (agendaBouton(agendaDates()[0]) || {}).off === true, "complet d'un clic : le bouton « Complet » ne mène nulle part (" + agendaDates()[0].etat + ", " + lignes()[0] + ")");
    clic(q('[data-a="annule"]')); await dort350(40); clic(q('[data-a="annule"]')); await dort350(60); verifie(agendaDates()[0].etat === "" && agendaDates()[0].h === "20:00", "annulé deux fois, l'état puis l'heure"); clic(q('[data-a="refait"]')); await dort350(50); verifie(agendaDates()[0].h === "19:30", "et rétabli");

    /* le mois, le fichier d'agenda, les événements pour Google */
    clic(q('[data-vue="mois"]')); await dort350(60); const case350 = q(`.agd-case[data-j="${annee}-03-12"]`); verifie(!!case350 && /19h30/.test(case350.textContent) && R350().querySelectorAll(".agd-case").length % 7 === 0, "le mois montre la date dans sa case");
    Agd.change(a => { a.tz = "Europe/Zurich"; const l = a.lieux[0]; l.adr = "Rue de Genève 64, 1225 Chêne-Bourg"; a.evs[0].duree = 60; }); const f = Agd.ics(Agd.tout()), relu = Agd.litIcs(f); bilan.ics = f.split("\r\n").length + " lignes, fuseau " + Agd.lis().tz;
    verifie(/BEGIN:VTIMEZONE/.test(f) && f.split("\r\n").every(l => new TextEncoder().encode(l).length <= 75) && relu.length === 2 && relu.every((x, i) => { const y = Agd.tout()[i]; return x.d === y.d && x.h === y.h && x.t === y.t && x.lieu === "Théâtricul"; }), "un fichier d'agenda écrit puis relu rend les mêmes dates (" + JSON.stringify(relu.map(x => [x.d, x.h, x.t, x.lieu])) + ")");

    /* l'adresse de contact, les pages des gabarits */
    const mail350 = mailSite(); Agd.change(a => { a.evs[0].resa = { m: "mail", u: mail350 }; }); changeMail("essai@exemple.ch"); await dort350(40); verifie(Agd.lis().evs[0].resa.u === "essai@exemple.ch" && !("out" in store.pages[CLE_AGD]), "l'adresse de contact changée suit dans l'agenda"); changeMail(mail350);
    Agd.reprendSite(); await dort350(60); verifie(agendaDates().length === nb + 2 && !!Agd.lis().gab, "les dates des pages entrent dans l'agenda (" + agendaDates().length + " pour " + nb + " + 2)");
  } finally {
    ATELIER_FENETRE.ferme("agenda"); if (e350 === "null") delete store.pages[CLE_AGD]; else store.pages[CLE_AGD] = JSON.parse(e350); Agd.relit(); Fil.dehors([CLE_AGD]); sales = new Set(sales350); vue350 == null ? localStorage.removeItem("mep-agenda-vue") : localStorage.setItem("mep-agenda-vue", vue350); await dort350(400); sales = new Set(sales350); peint();
  }
  verifie(JSON.stringify(P) === P350 && JSON.stringify(store.pages[CLE_AGD] || null) === e350, "l'agenda du site est comme avant");
}
// 351. Les réservations (resa-coeur.js, resa-liens.js, resa-fenetre.js) : une personne écrite en une ligne, la jauge, la liste d'attente, un jour dit dans la phrase,
// un tableau collé, annuler, la liste à imprimer ; les noms ne vont jamais dans le site. L'agenda et les réservations sont remis comme ils étaient.
{
  choisit(null); range(); const P351 = JSON.stringify(P), e351 = JSON.stringify(store.pages[CLE_AGD] || null), sales351 = [...sales], vue351 = localStorage.getItem("mep-resa-vue"), dort351 = ms => new Promise(f => setTimeout(f, ms));
  await ResaLiens.prete(); let avant351 = null; Resa.branche({ garde: o => { avant351 = JSON.stringify(o); } }); Resa.garde(); Resa.branche({ garde: () => {} });      // rien de l'essai ne va sur le disque
  const an = new Date().getFullYear() + 1, R351 = () => ATELIER_FENETRE.ouverte("resa"), q = s => R351().querySelector(s), gens = () => [...R351().querySelectorAll(".rs-corps .rs-l")].map(e => e.querySelector(".rs-t b").textContent + " " + e.querySelector(".rs-q b").textContent + (e.classList.contains("att") ? " attend" : "")).join(", ");
  const appuie = (e, k, o) => e.dispatchEvent(new KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, o || {}))), ecris = (c, v) => { c.focus(); c.value = v; c.dispatchEvent(new Event("input", { bubbles: true })); };
  const clic = e => { ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach(t => e.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, button: 0 }))); e.click(); }, ajoute = async (t, o) => { const c = q("[data-champ=vite]"); ecris(c, t); await dort351(30); const lu = q(".rs-lu").textContent; appuie(c, "Enter", o); await dort351(60); return lu; };
  try {
    localStorage.removeItem("mep-resa-vue"); Resa.charge(null);
    Agd.change(a => { a.tz = "Europe/Zurich"; a.ags = [{ id: "a1", nom: "Essai", c: "#9781ff" }]; a.lieux = [{ id: "l1", nom: "Théâtricul", ville: "Chêne-Bourg", cap: 10 }]; a.evs = [{ id: "e1", ag: "a1", t: "Des pâtes au seum", prix: "25 / 15 CHF", dates: [{ id: "d1", d: an + "-03-12", h: "20:00", l: "l1" }, { id: "d2", d: an + "-03-13", h: "20:00", l: "l1" }] }]; });
    document.querySelector("#rail-resa").click(); await attends(() => R351() && q(".rs-tout") && q("[data-champ=vite]") && q(".rs-j.on"), "la fenêtre « Réservations »", 8000); await dort351(60);
    verifie(/12 mars/.test(q(".rs-tete").textContent) && R351().querySelectorAll(".rs-j").length === 2, "les dates de l'agenda sont à gauche, la prochaine est ouverte (" + q(".rs-tete").textContent.replace(/\s+/g, " ").trim().slice(0, 90) + ")");
    const lu = await ajoute("Marie Dupont 3 places marie@exemple.ch 079 123 45 67"); verifie(/Marie Dupont3 placesmarie@exemple.ch079 123 45 67/.test(lu) && gens() === "Dupont Marie 3" && /3 \/ 10/.test(q(".rs-dates").textContent), "une réservation écrite en une ligne, lue avant d'être ajoutée, et la jauge du lieu suit (" + lu + " ; " + gens() + ")");
    await ajoute("Zoé Curtat 6"); await ajoute("famille Roux 4", { altKey: true }); verifie(gens() === "Curtat Zoé 6, Dupont Marie 3, famille Roux 4 attend" && /4 en attente/.test(q(".rs-tete").textContent), "⌥↩ met sur la liste d'attente (" + gens() + ")");
    const lus = ["DUPONT Marie x2", "Jean-Luc de la Tour 2 places samedi", "Théâtre du Loup 8", `Paul Martin 2 13 mars`, "Marie et Paul Roux 2"].map(t => { const r = Resa.lit(t, Resa.date("d1")); return [r.p, r.n, r.q, r.d || ""].join("/"); }); const sam = new Date(an + "-03-12T12:00").getDay() === 6 ? "d1" : new Date(an + "-03-13T12:00").getDay() === 6 ? "d2" : "";
    verifie(lus[0] === "Marie/Dupont/2/" && (!sam || lus[1] === "Jean-Luc/de la Tour/2/" + sam) && lus[2] === "/Théâtre du Loup/8/" && lus[3] === "Paul/Martin/2/d2" && lus[4] === "Marie et Paul/Roux/2/", "une ligne se lit comme on la dirait, jour compris (" + lus.join(" ; ") + ")");
    clic([...R351().querySelectorAll(".rs-corps .rs-l")].find(e => /Curtat/.test(e.textContent)).querySelector("[data-a=annuleUn]")); await dort351(60); const b = q(".rs-annonce [data-a=confirme]"); verifie(!!b && /famille Roux/.test(b.textContent), "une annulation libère des places : la première qui attend est proposée"); if (b) clic(b); await dort351(60);
    verifie(gens() === "Dupont Marie 3, famille Roux 4" && /7 \/ 10/.test(q(".rs-dates").textContent), "un clic la confirme (" + gens() + ")"); clic(q(".rs-haut [data-a=annule]")); await dort351(40); clic(q(".rs-haut [data-a=annule]")); await dort351(60); verifie(gens() === "Curtat Zoé 6, Dupont Marie 3, famille Roux 4 attend", "annulé deux fois, tout est revenu (" + gens() + ")");
    const cap = (appuie(q(".rs-tout"), "Escape"), await dort351(50), q('[data-k="r.cap"]')); cap.focus(); cap.value = "20"; cap.dispatchEvent(new Event("change", { bubbles: true })); await dort351(60); verifie(Agd.lis().evs[0].resa.cap === 20 && /9 \/ 20/.test(q(".rs-dates").textContent), "la jauge se change à droite, pour toutes les dates (" + q(".rs-dates").textContent.replace(/\s+/g, " ").trim() + ")");
    await ajoute("Anna Keller 2"); Agd.change(a => { a.evs[0].t = "Autre titre"; }); const dit351 = []; dit351.push(Fil.annule()); dit351.push(Agd.lis().evs[0].t, Resa.toutes().length); dit351.push(Fil.annule(), Resa.toutes().length); await dort351(60); verifie(dit351[1] === "Des pâtes au seum" && dit351[2] === 4 && dit351[4] === 3 && !/Keller/.test(gens()), "⌘Z depuis la page défait le titre changé dans l'agenda, puis la réservation notée avant lui (" + dit351.join(" ; ") + ")");
    dit351.length = 0; dit351.push(Fil.retablit(), Resa.toutes().length, Fil.annule()); await dort351(60); verifie(dit351[1] === 4 && Resa.toutes().length === 3, "⇧⌘Z la remet (" + dit351.join(" ; ") + ")");
    const l = Resa.litListe(`Nom\tPrénom\tPlaces\tDate\nMartin\tPaul\t2\t13.03.${an}\nKeller\tAnna\t\t`, Resa.date("d1")); verifie(l.length === 2 && l[0].d === "d2" && l[0].q === 2 && l[1].n === "Keller" && l[1].q === 1, "un tableau collé se lit avec ses titres de colonnes");
    const f = ResaLiens.feuille(["d1"]), csv = Resa.csv(Resa.toutes()); verifie(/Dupont Marie/.test(f) && /Liste d'attente/.test(f) && Resa.litListe(csv, Resa.date("d1")).map(r => r.n + r.q).sort().join() === Resa.toutes().map(r => r.n + r.q).sort().join(), "la liste à imprimer, et un tableau qui se relit tel quel");
    verifie(!/exemple\.ch|Dupont/.test(JSON.stringify(store)) && resaDe("MARIE@exemple.ch")[0].places === 3, "les noms ne sont pas dans le site");
  } finally {
    ATELIER_FENETRE.ferme("resa"); await dort351(60); if (e351 === "null") delete store.pages[CLE_AGD]; else store.pages[CLE_AGD] = JSON.parse(e351); Agd.relit(); Fil.dehors([CLE_AGD]); Resa.charge(avant351 ? JSON.parse(avant351) : null); Resa.branche({ garde: ResaLiens.garde }); sales = new Set(sales351); vue351 == null ? localStorage.removeItem("mep-resa-vue") : localStorage.setItem("mep-resa-vue", vue351); await dort351(300); sales = new Set(sales351); peint();
  }
  verifie(JSON.stringify(P) === P351 && JSON.stringify(store.pages[CLE_AGD] || null) === e351, "l'agenda et les réservations sont comme avant");
}
// 352. Réserver sur le site (resa-site.js, resa-vit.js) : l'aperçu de la fenêtre des visiteurs suit les réglages, les mails se lisent, et en « Naviguer » un bouton
// de la page l'ouvre. Rien ne part. L'agenda, la page et les réservations sont remis comme ils étaient.
{
  choisit(null); range(); const P352 = JSON.stringify(P), n352 = pile.length, e352 = JSON.stringify(store.pages[CLE_AGD] || null), sales352 = [...sales], vue352 = localStorage.getItem("mep-resa-vue"), dort352 = ms => new Promise(f => setTimeout(f, ms));
  await ResaLiens.prete(); let avant352 = null; Resa.branche({ garde: o => { avant352 = JSON.stringify(o); } }); Resa.garde(); Resa.branche({ garde: () => {} });
  const an = new Date().getFullYear() + 1, q = s => { const r = ATELIER_FENETRE.ouverte("resa"); return r && r.querySelector(s); }, vu = () => { const f = q(".rs-ss iframe:not(.ml)"), h = f && f.contentDocument && f.contentDocument.querySelector("mep-resa"); return h && h.shadowRoot && h.shadowRoot.querySelector("dialog"); };
  const mots = b => b ? b.textContent.replace(/\s+/g, " ") : "", clic = e => { ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach(t => e.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, button: 0 }))); e.click(); }, page = () => { const h = doc.querySelector("mep-resa"); return h && h.shadowRoot.querySelector("dialog"); };
  try {
    localStorage.removeItem("mep-resa-vue"); Resa.charge(null);
    Agd.change(a => { a.tz = "Europe/Zurich"; a.ags = [{ id: "a1", nom: "Essai", c: "#9781ff" }]; a.lieux = [{ id: "l1", nom: "Théâtricul", ville: "Chêne-Bourg", cap: 10 }]; delete a.resa; a.evs = [{ id: "e1", ag: "a1", t: "Des pâtes au seum", resa: { m: "site", tf: [["Plein tarif", 25], ["Réduit", 15]] }, dates: [{ id: "d1", d: an + "-03-12", h: "20:00", l: "l1" }, { id: "d2", d: an + "-03-13", h: "20:00", l: "l1" }] }]; });
    document.querySelector("#rail-resa").click(); await attends(() => q("[data-a=vue][data-v=site]"), "la fenêtre « Réservations »", 8000); clic(q("[data-a=vue][data-v=site]"));
    await attends(() => /Plein tarif/.test(mots(vu())), "l'aperçu de la fenêtre des visiteurs", 15000); verifie(/Des pâtes au seum/.test(mots(vu())) && /25 CHF/.test(mots(vu())), "l'aperçu montre la vraie fenêtre, avec les tarifs de l'agenda (" + mots(vu()).slice(0, 90) + ")");
    clic(q("[data-a=s-allure][data-i='3']")); const allure = () => (Agd.lis().resa || {}).al || {}, teinte = () => vu() ? vu().style.getPropertyValue("--rv-f").trim() : "";
    await attends(() => allure().f && teinte() === allure().f, "l'aperçu dans l'allure choisie", 15000).catch(() => {});      // l'aperçu se redessine à l'image suivante de sa fenêtre : sur un Mac chargé, elle peut attendre
    const al = allure(), fond = teinte(); verifie(!!al.de && !!al.f && fond === al.f, "une allure toute faite se pose, et l'aperçu la prend (" + [al.de, al.f, fond].join(" ; ") + ")");
    clic(q("[data-a=s-onglet][data-v=mails]")); await attends(() => { const f = q(".rs-ss iframe.ml"); return f && !f.hidden && /pâtes au seum/i.test(f.srcdoc || ""); }, "l'aperçu du mail", 8000); verifie(/C'est réservé/.test(q(".rs-ss iframe.ml").srcdoc.replace(/&#39;|’/g, "'")), "le mail de confirmation se lit, écrit par le script lui-même");
    const code = EnvoiFormulaires.code(["https://exemple.ch"], "Essai"); verifie(/function resaPost_\(/.test(code) && /function autoriser\(/.test(code), "le script à coller chez Google tient les réservations (" + code.length + " signes)");
    ATELIER_FENETRE.ferme("resa"); await dort352(60);
    win.scrollTo({ top: 0, behavior: "instant" }); ajoute("bouton", { html: "Je réserve", href: "#resa-e1" }, 200, 50, { nom: "Réserver" }); rendu(); valide(); peint(); await dort352(60);
    const c = document.querySelector("#panneau [data-fen-lien]"); verifie([...document.querySelectorAll("#panneau [data-fen-lien]")].some(x => x.value === "#resa-e1" && /pâtes/.test(x.selectedOptions[0].textContent)), "le volet du bouton dit qu'il mène à cette réservation (" + (c && c.value) + ")");
    const b = doc.querySelector('mep-a a[href="#resa-e1"]'); clic(b); await dort352(150); verifie(!page(), "en « Éditer », le bouton n'ouvre rien");
    passeMode("nav"); clic(b); await attends(() => page() && page().open, "la fenêtre des visiteurs sur la page", 8000); verifie(/Des pâtes au seum/.test(mots(page())) && /Réduit/.test(mots(page())), "en « Naviguer », il ouvre la réservation comme chez le visiteur");
    passeMode("edit"); verifie(!doc.querySelector("mep-resa"), "revenir à « Éditer » la ferme");
  } finally {
    passeMode("edit"); ATELIER_FENETRE.ferme("resa"); choisit(null); while (pile.length > n352) Fil.recule(true); await dort352(60); if (e352 === "null") delete store.pages[CLE_AGD]; else store.pages[CLE_AGD] = JSON.parse(e352); Agd.relit(); Fil.dehors([CLE_AGD]); Resa.charge(avant352 ? JSON.parse(avant352) : null); Resa.branche({ garde: ResaLiens.garde }); sales = new Set(sales352); vue352 == null ? localStorage.removeItem("mep-resa-vue") : localStorage.setItem("mep-resa-vue", vue352); await dort352(300); sales = new Set(sales352); choisit(null); peint();
  }
  verifie(JSON.stringify(P) === P352 && JSON.stringify(store.pages[CLE_AGD] || null) === e352, "la page, l'agenda et les réservations sont comme avant");
}
// 353. La billetterie du soir (resa-porte.js) : un appui fait entrer, l'argent et la monnaie, une vente sur place, le bilan, et le panneau « Sur un téléphone » (resa-tel.js). Rien ne part
{
  choisit(null); range(); const P353 = JSON.stringify(P), e353 = JSON.stringify(store.pages[CLE_AGD] || null), sales353 = [...sales], vue353 = localStorage.getItem("mep-resa-vue"), dort353 = ms => new Promise(f => setTimeout(f, ms));
  await ResaLiens.prete(); let avant353 = null; Resa.branche({ garde: o => { avant353 = JSON.stringify(o); } }); Resa.garde(); Resa.branche({ garde: () => {} });
  const an = new Date().getFullYear() + 1, q = s => { const r = ATELIER_FENETRE.ouverte("resa"); return r && r.querySelector(s); }, mots = s => { const e = q(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : ""; }, clic = s => { const e = q(s); if (!e) throw new Error("pas de " + s); ["pointerdown", "mousedown", "pointerup", "mouseup"].forEach(t => e.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, { bubbles: true, cancelable: true, button: 0 }))); e.click(); return dort353(60); };
  try {
    localStorage.removeItem("mep-resa-vue"); Resa.charge(null);
    Agd.change(a => { a.tz = "Europe/Zurich"; a.ags = [{ id: "a1", nom: "Essai", c: "#9781ff" }]; a.lieux = [{ id: "l1", nom: "Théâtricul", ville: "Chêne-Bourg", cap: 6 }]; delete a.resa; a.evs = [{ id: "e1", ag: "a1", t: "Des pâtes au seum", resa: { m: "site", tf: [["Plein tarif", 25], ["Réduit", 15]] }, dates: [{ id: "d1", d: an + "-03-12", h: "20:00", l: "l1" }, { id: "d2", d: an + "-03-13", h: "20:00", l: "l1" }] }]; });
    Resa.fait("essai", t => { t.neuve({ id: "R-P1", n: "Dupont", p: "Marie", q: 3, d: "d1", pl: [["Plein tarif", 2, 25], ["Réduit", 1, 15]] }); t.neuve({ id: "R-P2", n: "Martin", p: "Paul", q: 2, d: "d1" }); });
    document.querySelector("#rail-resa").click(); await attends(() => q("[data-a=vue][data-v=porte]"), "la fenêtre « Réservations »", 8000); await clic("[data-a=vue][data-v=porte]"); await attends(() => q('[data-l="R-P1"]'), "la billetterie", 8000);
    verifie(q(".rp").offsetHeight > 200 && q('[data-l="R-P1"] .rp-p').offsetHeight >= 44 && /0 entrée 5 attendues 1 libre/.test(mots(".rp-compte").replace(/(\d)(?=[a-zé])/g, "$1 ").replace(/(ée|ues)(?=\d)/g, "$1 ").replace(/\s+/g, " ")), "la billetterie montre qui est attendu (" + mots(".rp-compte") + ")");
    await clic('[data-l="R-P1"] .rp-p'); verifie(Resa.une("R-P1").vu === 3 && /65 CHF à encaisser/.test(mots(".rs-pied")), "un appui : les trois sont entrées (" + mots(".rs-pied") + ")");
    await clic('[data-a=p-rendu][data-v="100"]'); verifie(/à rendre 35 CHF/.test(mots(".rp-liste")), "elle donne 100 : 35 à rendre"); await clic("[data-a=p-paye]"); verifie(Resa.une("R-P1").paye === 65, "la somme est notée");
    if (!q(".rp.large")) await clic(".rp-bas button"); await clic('.rp-tp[data-i="0"]'); await clic("[data-a=p-vend]"); const v353 = Resa.toutes().find(r => r.src === "porte"); verifie(v353 && v353.q === 1 && v353.vu === 1 && v353.paye === 25, "une place vendue sur place, entrée et payée"); await clic(".rs-pied [data-a=annule]"); verifie(!Resa.toutes().some(r => r.src === "porte"), "« Annuler » la reprend");
    await clic("[data-a=p-filtre][data-f=bilan]"); verifie(/Entrées ?3/.test(mots(".rp-bilan")) && /65 CHF/.test(mots(".rp-bilan")), "le bilan compte les entrées et la caisse (" + mots(".rp-bilan").slice(0, 80) + ")");
    await clic(".rp-titre [data-a=p-volet][data-v=plus]"); verifie(/Sur un téléphone/.test(mots(".rp-cote")) && !q(".rp-qr"), "« Sur un téléphone » s'ouvre, sans rien donner tant que le script n'est pas relié (" + mots(".rp-cote").slice(0, 60) + ")");
    const t353 = await (await fetch("billetterie.html")).text(); verifie(/resa-porte\.js/.test(t353) && /billetterie\.js/.test(t353), "la page du téléphone est à côté de l'éditeur");
  } finally {
    ATELIER_FENETRE.ferme("resa"); await dort353(60); if (e353 === "null") delete store.pages[CLE_AGD]; else store.pages[CLE_AGD] = JSON.parse(e353); Agd.relit(); Fil.dehors([CLE_AGD]); Resa.charge(avant353 ? JSON.parse(avant353) : null); Resa.branche({ garde: ResaLiens.garde }); sales = new Set(sales353); vue353 == null ? localStorage.removeItem("mep-resa-vue") : localStorage.setItem("mep-resa-vue", vue353); await dort353(300); sales = new Set(sales353); choisit(null); peint();
  }
  verifie(JSON.stringify(P) === P353 && JSON.stringify(store.pages[CLE_AGD] || null) === e353, "la page, l'agenda et les réservations sont comme avant");
}
// 360. Le fil des actions (fil.js) : ⌘Z et ⇧⌘Z d'une page à l'autre. Un en-tête commun supprimé revient depuis une autre page, sans en changer ; ce qui ne
// se voit que sur une page y ramène ; le thème, un nom de page et l'agenda suivent ; la liste ramène le site juste après une action ; rien n'en reste.
{
  const dort360 = ms => new Promise(f => setTimeout(f, ms)), va360 = async f => { ouvrePage(f); await la360(f); }, la360 = f => attends(() => page === f && doc && doc.readyState === "complete" && srcPage && doc.querySelector("#mep-css") && doc.location.pathname.endsWith("/" + (coquePage(f) || f)), "la page " + f, 120000).then(() => dort360(120));
  const mot360 = () => (document.querySelector("#mot").hidden ? "" : document.querySelector("#mot").textContent), nb360 = () => [...Fil.suite(true)].length, tout360 = () => { range(); return JSON.stringify(Object.keys(store.pages).sort().map(k => [k, store.pages[k]])); };
  if (page !== "index.html") await va360("index.html"); await va360("contact.html"); await va360("index.html"); choisit(null); if (!themeSite()) fixeTheme(); Fil.clos(); const P360 = JSON.stringify(P), n360 = nb360(), debut360 = tout360(), sales360 = [...sales].sort().join(), err360 = erreursJs.length, regles360 = localStorage.getItem("mep-regles");
  const fait360 = async fn => { const n = nb360(); await fn(); Fil.clos(); await dort360(30); return nb360() - n; }, couleur360 = (s, v) => { choisit(trouve(s)); ecrire("c.color", v); rendu(); valide(); peint(); };
  try {
    // un en-tête commun à toutes les pages : une section ajoutée, mise partout, puis supprimée d'un ⌫
    let s360; verifie(await fait360(() => { ajouteSection(); s360 = sel; }) === 1, "fil : une section ajoutée fait une action"); verifie(await fait360(() => { P.el[s360].alias = "En-tête"; secDe(s360).dans = "main"; partageSection(s360, true); }) === 1 && !!P.sec.find(x => cleSection(x) === s360).partout, "fil : mise sur toutes les pages");
    await va360("contact.html"); verifie(!!trouve(s360), "fil : elle est sur l'autre page"); await va360("index.html"); const n1 = nb360();
    choisit(trouve(s360), false, true); supprimer("toutes"); Fil.clos(); verifie(nb360() === n1 + 1 && !trouve(s360), "fil : supprimée, une action de plus"); await va360("contact.html"); verifie(!trouve(s360), "fil : elle manque aussi sur l'autre page");
    window.atelier.annuler(); await dort360(150); verifie(page === "contact.html" && !!trouve(s360) && /« En-tête » est de retour, sur toutes les pages/.test(mot360()), "fil : « Annuler » depuis l'autre page la ramène, sans changer de page, et le dit (" + mot360() + ")");
    document.querySelector("#mot button").click(); await dort360(150); verifie(!trouve(s360) && nb360() === n1 + 1, "fil : « Rétablir », au bout du mot, la retire de nouveau"); window.atelier.annuler(); await dort360(150); await va360("index.html"); verifie(!!trouve(s360), "fil : elle est revenue là d'où elle était partie");
    // ce qui ne se voit que sur une page : l'appli y va, et l'entoure
    let o360; await fait360(() => { NOUVEAUX.texte(); o360 = sel; }); await fait360(() => couleur360(o360, "#ff0000")); await va360("contact.html"); window.atelier.annuler(); await la360("index.html"); await attends(() => /outline/.test((doc.getElementById("mep-fil-css") || {}).textContent || ""), "le trait autour de ce qui a changé", 3000);
    verifie(trouve(o360) && P.el[o360].c.color !== "#ff0000" && /sur la page « Accueil »/.test(mot360()), "fil : un réglage d'une seule page, l'appli ouvre la page et l'entoure (" + mot360() + ")");
    // le thème, un nom de page, l'agenda : depuis n'importe où
    const c360 = themeSite().couleurs[2], v360 = c360.v; verifie(await fait360(() => { const t = copie(themeSite()); t.couleurs[2].v = "#12ab34"; changeTheme(x => { x.couleurs[2].v = "#12ab34"; }); }) === 1, "fil : une couleur du thème"); await va360("contact.html"); window.atelier.annuler(); await dort360(120); verifie(themeSite().couleurs[2].v === v360 && page === "contact.html", "fil : elle s'annule depuis une autre page, sans en changer");
    const nom360 = nomPage("contact.html"); verifie(await fait360(() => { nommePage("contact.html", "Nous écrire"); apresPlan(); }) === 1, "fil : une page renommée"); window.atelier.annuler(); await dort360(60); verifie(nomPage("contact.html") === nom360 && /renommée « Nous écrire »/.test(mot360()), "fil : son nom revient (" + mot360() + ")");
    const a360 = JSON.stringify(store.pages[CLE_AGD] || null); verifie(await fait360(() => Agd.change(a => { a.evs.push({ id: "e360", ag: Agd.agendaOffice(a), t: "La Vouivre", dates: [{ id: "d360", d: "2031-03-12", h: "20:00" }] }); })) === 1, "fil : un événement de l'agenda"); window.atelier.annuler(); await dort360(60); verifie(JSON.stringify(store.pages[CLE_AGD] || null) === a360 && /La Vouivre/.test(mot360()), "fil : il s'annule comme le reste (" + mot360() + ")");
    window.atelier.retablir(); await dort360(60); verifie(/La Vouivre » est de retour/.test(mot360()), "fil : et se rétablit"); window.atelier.annuler(); await dort360(60);
    // la main sur un curseur du volet : ⌘Z est pour le site ; dans une case qu'on remplit, pour les lettres
    await va360("index.html"); choisit(trouve(o360)); const cur360 = panneau.querySelector('input[type="range"][data-k]'), case360 = panneau.querySelector('input[type="number"][data-k]'); verifie(!enSaisie(cur360), "fil : un curseur n'est pas une case où l'on écrit"); case360.dispatchEvent(new Event("input", { bubbles: true })); verifie(enSaisie(case360), "fil : une case qu'on remplit en est une"); case360.dispatchEvent(new Event("change", { bubbles: true })); verifie(!enSaisie(case360), "fil : une fois validée, ⌘Z est de nouveau pour le site"); Fil.clos();
    // la liste des dernières actions
    const n2 = nb360(); await fait360(() => couleur360(o360, "#00ff00")); const apres1 = tout360(); await fait360(() => couleur360(o360, "#0000ff")); await va360("contact.html"); await fait360(() => NOUVEAUX.rectangle()); verifie(nb360() === n2 + 3, "fil : trois actions de plus, sur deux pages");
    document.querySelector("#fil-actions").click(); await dort360(60); const l360 = [...document.querySelectorAll("#fil-liste [data-va]")].map(b => b.textContent); verifie(/^Ajout de « Rectangle »/.test(l360[0]) && /^Couleur de .*Accueil/.test(l360[1]) && l360.length >= 4, "fil : la liste les montre, avec leur page (" + l360.slice(0, 3).join(" | ") + ")");
    document.querySelector('#fil-liste [data-va="2"]').click(); await la360("index.html"); verifie(nb360() === n2 + 1 && tout360() === apres1, "fil : un clic ramène le site juste après cette action (" + mot360() + ")"); document.querySelector("#mot button").click(); await la360("contact.html"); verifie(nb360() === n2 + 3, "fil : et « Rétablir » fait le chemin inverse");
    // un geste qui ne va pas dans le fichier du site
    let hors360 = 2; const ajoute360 = Fil.ajoute; ajoute360("Essai hors du fichier", { defait: () => { hors360 = 1; }, refait: () => { hors360 = 2; }, ou: "Ailleurs", retour: "L'essai est de retour" }); window.atelier.annuler(); verifie(hors360 === 1 && /L'essai est de retour/.test(mot360()), "fil : ce qui vit hors du fichier s'annule à son tour"); window.atelier.retablir(); verifie(hors360 === 2, "fil : et se refait"); window.atelier.annuler();
  } finally {
    let g = 0; while (nb360() > n360 && g++ < 60) Fil.recule(true); choisit(null); if (page !== "index.html") await va360("index.html"); if (regles360 === null) localStorage.removeItem("mep-regles"); else localStorage.setItem("mep-regles", regles360);
  }
  verifie(JSON.stringify(P) === P360 && tout360() === debut360 && [...sales].sort().join() === sales360 && erreursJs.length === err360, "fil : tout annulé, le site est comme avant, sans erreur (" + [...sales].join() + " ; " + erreursJs.slice(err360, err360 + 2).join(" ; ") + ")");
}
// 99. les modèles de sections (modeles-sections.js) : chacun se pose garni, rien ne dépasse de sa section (ou elle le coupe), et « Annuler » le retire en entier.
{
  choisit(null); const P99 = JSON.stringify(P), n99 = pile.length, photo99 = choisirPhoto;
  try {
    const photos99 = [...new Set([].map.call(doc.querySelectorAll("img"), i => i.getAttribute("src")).filter(s => /photos\//.test(s || "")))].slice(0, 4);
    choisirPhoto = (suite, plusieurs) => plusieurs ? suite(photos99, photos99.map(() => null)) : suite(photos99[0], null);
    const ids99 = (FAMILLES_MODELES.find(f => f[0] === "Sections") || [0, []])[1].filter(id => /^sec-/.test(id) && (photos99.length || !MODELES[id].photos));
    verifie(ids99.length >= (photos99.length ? 26 : 19), "les modèles de sections sont inscrits (" + ids99.length + ")");
    const fautes99 = [];
    for (const id of ids99) {
      const s0 = P.sec.length, a0 = P.aj.length, n = pile.length; NOUVEAUX["mod:" + id]();
      const q99 = dlg.open && dlg.querySelector('.bt-question [data-v="plus"]'); if (q99) { q99.click(); for (let i = 0; i < 40 && P.sec.length === s0; i++) await new Promise(f => setTimeout(f, 50)); }      // le site a déjà un en-tête : celui-ci s'ajoute en plus
      const e = estSection(sel) && trouve(sel), R = e && e.getBoundingClientRect(); let bas = 0;
      if (e) e.querySelectorAll(":scope > mep-a").forEach(x => { bas = Math.max(bas, x.getBoundingClientRect().bottom - R.top); });
      if (P.sec.length !== s0 + 1 || P.aj.length < a0 + 2 || !e || (bas > R.height + 1 && !/hidden|clip/.test(win.getComputedStyle(e).overflowY)) || e.querySelector(".mepw-vide")) fautes99.push(id + " " + [P.sec.length - s0, P.aj.length - a0, Math.round(bas), R && Math.round(R.height)].join("/"));
      choisit(null); while (pile.length > n) recule(pile, avenir);
      if (P.sec.length !== s0 || P.aj.length !== a0) fautes99.push(id + " : pas annulé");
    }
    verifie(!fautes99.length, "chaque modèle de section se pose garni, rien ne dépasse, et « Annuler » le retire (" + fautes99.join(" | ") + ")");
  } finally { choisirPhoto = photo99; choisit(null); while (pile.length > n99) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P99, "modèles de sections : tout annulé, la page est comme avant");
}
// 95. une bordure sur un objet découpé suit la découpe (bordSuitDecoupe, moteur.js)
{
  choisit(null); const P95 = JSON.stringify(P), n95 = pile.length;
  try {
    win.scrollTo({ top: 0, behavior: "instant" });
    ajoute("boite", {}, 300, 200, { nom: "Bordure découpée", g: { forme: "perso", tr: { p: [[0, 0], [100, 10], [80, 100], [0, 90]], l: 300, h: 200 } }, c: { bg: "#dd00ff", bd: { e: 6, c: "#ffd400" }, dep: "hidden" } }); rendu(); valide();
    const e = trouve(sel), cs = win.getComputedStyle(e), a = win.getComputedStyle(e, "::after"), m = a.webkitMaskImage || a.maskImage || "";
    verifie(a.content !== "none" && /svg/.test(m) && a.backgroundColor === "rgb(255, 212, 0)" && /gradient/.test(cs.borderImageSource) && cs.borderTopWidth === "6px" && cs.overflow === "visible", "la bordure d'une boîte découpée suit sa découpe (" + [a.content, m.slice(0, 40), a.backgroundColor, cs.borderImageSource.slice(0, 20), cs.overflow].join(" ; ") + ")");
    const im95 = [...doc.querySelectorAll("main img")].find(x => x.offsetWidth > 120 && x.getClientRects().length && !x.closest("mep-a") && !mediaDeFond(x));
    if (im95) {
      choisit(im95); const it = itemDe(sel, true); it.c.bd = { e: 6, c: "#ffd400" }; it.d.forme = "losange"; rendu(); valide();
      const f = win.getComputedStyle(im95).filter, id = (/#(mep-bd-[\w]+)/.exec(f) || [])[1];
      verifie(id && !!doc.getElementById(id) && doc.getElementById(id).querySelector("feImage") && /gradient/.test(win.getComputedStyle(im95).borderImageSource), "une image du site découpée : sa bordure suit la découpe, par un filtre (" + f + ")");
    }
  } finally { choisit(null); while (pile.length > n95) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P95, "bordure découpée : tout annulé");
}
// 200. Les textes animés, lettre par lettre (anime-texte.js, anime-textes.js) : les familles du catalogue, chaque effet joué un instant sans qu'aucune de ses
// animations soit refusée, le texte rendu à la balise près, ses lignes coupées aux mêmes endroits pendant qu'il bouge, « Naviguer », et « Annuler ».
{
  choisit(null); const P200 = JSON.stringify(P), n200 = pile.length, e200 = erreursJs.length, dort200 = ms => new Promise(f => setTimeout(f, ms));
  const A200 = win.Element.prototype.animate; let refus200 = [];
  try {
    win.scrollTo({ top: 0, behavior: "instant" });
    const fam200 = Object.fromEntries(["Textes animés", "Textes : à l'arrivée", "Textes : sans fin", "Textes : souris et défilement"].map(n => [n, (FAMILLES_MODELES.find(x => x[0] === n) || [0, []])[1].filter(k => voletAjouter.querySelector(`[data-n="mod:${k}"] .lt-mini`)).length]));
    verifie(fam200["Textes animés"] >= 30 && fam200["Textes : à l'arrivée"] === Object.keys(EFFETS_TX.e).length && fam200["Textes : sans fin"] === Object.keys(EFFETS_TX.b).length, "les textes animés sont au catalogue, chacun avec sa case (" + Object.values(fam200).join(", ") + ")");
    poseModele("lt-ivre"); const T = sel, a200 = ajout(); await dort200(200); MepTextes.rends(doc);      // posé, il joue une fois de lui-même
    verifie(a200 && a200.type === "texte" && P.el[T].c.an.l.e.t === "tombe" && P.el[T].c.an.l.d.t === "bourre", "un texte animé arrive dans la page (" + (a200 && a200.data.html) + ")");
    const c200 = compile(P.el, P.aj, P.ord, P.sec, P.cop), x200 = (c200.anim || []).find(x => x.s === T);
    verifie(x200 && x200.l.e.t === "tombe" && x200.l.d.t === "bourre" && c200.css.includes("html.mep-let " + T), "ce que le site en recevra est dans la page (" + JSON.stringify(x200 && x200.l).slice(0, 90) + ")");
    win.Element.prototype.animate = function () { try { return A200.apply(this, arguments); } catch (e) { refus200.push(e.message); throw e; } };
    const rates200 = []; let joues200 = 0;
    for (const q of ["e", "b", "s", "d"]) for (const t of Object.keys(EFFETS_TX[q])) {
      const e = trouve(T).firstElementChild || trouve(T), avant = trouve(T).innerHTML, n = refus200.length, R = MepTextes.essai(e, lettresCompile({ [q]: { t } })), k = doc.querySelectorAll("mep-tx").length; await dort200(12); R.arrete(); joues200++;
      if (!k || refus200.length > n || trouve(T).innerHTML !== avant) rates200.push(q + " " + t + " : " + (refus200[n] || (k ? "le texte n'est pas revenu tel quel" : "pas découpé")));
    }
    verifie(!rates200.length, "chaque effet se joue et rend le texte tel quel (" + (rates200.slice(0, 3).join(" ; ") || joues200 + " effets") + ")");
    const lus200 = [...doc.querySelectorAll("main h1,main h2,main h3,main p,main li,main a,mep-a")].filter(e => e.textContent.trim().length > 12 && !e.querySelector("p,li,h1,h2,h3,div,img,video,svg") && e.offsetHeight).slice(0, 60), bouge200 = [];
    for (const e of lus200) {
      const r = () => { const b = e.getBoundingClientRect(); return [b.width, b.height]; }, a = r(), R = MepTextes.essai(e, lettresCompile({ e: { t: "fondu" } })), b = r(); R.arrete(); const c = r();
      if (Math.abs(a[0] - b[0]) > 1 || Math.abs(a[1] - b[1]) > 1 || Math.abs(a[1] - c[1]) > 0.1) bouge200.push(e.textContent.trim().slice(0, 24) + " : " + a.map(Math.round).join("×") + " puis " + b.map(Math.round).join("×"));
    }
    verifie(lus200.length > 5 && !bouge200.length, "pendant qu'ils bougent, les textes gardent leurs lignes et leur taille (" + (bouge200.slice(0, 3).join(" ; ") || lus200.length + " textes") + ")");
    choisit(trouve(T), false, true); rubVoulue = "anim"; peint(); await dort200(60);
    verifie(panneau.querySelectorAll('[data-g="lettres"] select[data-k$=".t"]').length === 4, "le groupe « Lettre par lettre » a ses quatre listes");
    passeMode("navigue"); trouve(T).scrollIntoView({ block: "center", behavior: "instant" }); await attends(() => win.matchMedia("(prefers-reduced-motion: reduce)").matches || trouve(T).querySelector("mep-tx"), "le texte animé en « Naviguer »", 15000);      // il attend que le logo d'ouverture s'en aille
    const nav200 = [win.matchMedia("(prefers-reduced-motion: reduce)").matches, trouve(T).querySelectorAll("mep-tx").length, doc.documentElement.classList.contains("mep-let"), win.getComputedStyle(trouve(T)).webkitTextFillColor]; bilan.textes = nav200.join(" ");
    verifie(nav200[0] ? !nav200[1] && !nav200[2] : nav200[1] > 0, "« Naviguer » : le texte bouge comme sur le site, ou reste là, immobile, pour qui demande moins de mouvement (" + bilan.textes + ")");
    passeMode("edit"); await dort200(200); verifie(!doc.querySelector("mep-tx") && !doc.documentElement.classList.contains("mep-let"), "de retour à « Éditer », plus rien ne bouge");
    // l'encre qui sort d'une lettre (la barre d'un grand T, un f, dans une police manuscrite) : Safari la couperait dès que la lettre bouge
    const pl200 = doc.createElement("link"); pl200.rel = "stylesheet"; pl200.href = new URL("polices/playball/police.css", location.href).href; doc.head.appendChild(pl200); await new Promise(f => { pl200.onload = pl200.onerror = f; setTimeout(f, 15000); }); await doc.fonts.load("80px Playball", "Touche fort");
    const en200 = doc.createElement("div"); en200.style.cssText = "position:absolute;left:0;top:0;font:400 80px/1.2 Playball;letter-spacing:0;white-space:nowrap"; en200.textContent = "Touche fort"; doc.body.appendChild(en200); const wk200 = /Apple/.test(win.navigator.vendor);
    const de200 = MepTextes.decoupe(en200, true), le200 = de200.lettres.filter(p => !p.blanc), ctx200 = doc.createElement("canvas").getContext("2d"); ctx200.font = "400 80px Playball";
    const lt200 = le200.map(p => p.el.getBoundingClientRect()), ec200 = [0, 1, 2, 3].map(j => { const m = "Touche"; return Math.abs((lt200[j + 1].left - lt200[0].left) - (ctx200.measureText(m.slice(0, j + 2)).width - ctx200.measureText(m[j + 1]).width) * (lt200[0].width / le200[0].el.offsetWidth)); });
    verifie(le200[0].enc > 0.05 && (!wk200 || win.getComputedStyle(le200[0].el).outlineStyle === "solid" && parseFloat(win.getComputedStyle(le200[0].el).outlineWidth) >= le200[0].enc * 80 - 2), "l'encre qui sort d'une lettre se voit pendant qu'elle bouge (T : " + (le200[0].enc * 80).toFixed(1) + " px)");
    verifie(Math.max(...ec200) < 1.6, "chaque lettre est à la place qu'elle a dans le mot d'un seul tenant (" + ec200.map(x => x.toFixed(1)).join(", ") + ")"); MepTextes.recolle(de200);
    const fe200 = mepEncre(doc, en200); verifie(!wk200 || fe200 && win.getComputedStyle(en200).outlineStyle === "solid", "l'encre qui sort d'un objet entier aussi"); if (fe200) fe200(); verifie(!en200.style.outline, "et il n'en reste rien"); en200.remove(); pl200.remove();
  } finally { win.Element.prototype.animate = A200; if (mode !== "edit") passeMode("edit"); MepTextes.rends(doc); choisit(null); while (pile.length > n200) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P200 && erreursJs.length === e200, "textes animés : tout annulé, sans erreur (" + erreursJs.slice(e200).join(" ; ") + ")");
}
// 201. Les passages d'une page à l'autre (passage.js, passages.js) : leur fenêtre, tout le site et page par page, chacun joué un instant sur ses deux vignettes, « Voir en grand », et un réglage d'avant repris
{
  choisit(null); range(); const C201 = clePartout(), dort201 = ms => new Promise(f => setTimeout(f, ms)), f201 = pagesVersion().find(f => f !== page && f !== ERREUR), K201 = version + "/" + f201, avant201 = JSON.stringify([store.pages[C201] || null, store.pages[K201] || null]), q201 = s => Passages.racine.querySelector(s), fiche201 = k => ((store.pages[k] || {}).page || {}).passage;
  const remet201 = () => { const [c, k] = JSON.parse(avant201); [[C201, c], [K201, k]].forEach(([x, v]) => { if (v) store.pages[x] = v; else delete store.pages[x]; marque(x); }); };
  await Passages.fenetre(); await attends(() => Passages.racine && !Passages.racine.querySelector(".psg-grille>button:not(:has(.psg-mini))"), "les vignettes des passages", 20000);
  verifie(Passages.racine.querySelectorAll(".psg-grille>button").length === Object.keys(PASSAGES).length + 2 && Object.keys(PASSAGES).every(t => MepPassage.effets[t]) && Object.keys(MepPassage.effets).every(t => PASSAGES[t]), "la fenêtre « Passages » montre chaque passage (" + Object.keys(PASSAGES).length + ")");
  verifie(Passages.racine.querySelectorAll(".psg-pages [data-f]").length === pagesVersion().length + 1, "tout le site, puis page par page");
  q201('[data-t="tordu"]').click(); verifie((fiche201(C201) || {}).t === "tordu" && sales.has(C201), "« Volet tordu » choisi pour tout le site, à enregistrer"); verifie(!!Passages.joue, "il se joue dans l'aperçu de la fenêtre");
  const d201 = q201('input[type=number][data-v="d"]'); d201.value = "300"; d201.dispatchEvent(new Event("change", { bubbles: true })); verifie(fiche201(C201).d === 300, "sa durée");
  q201('.psg-pages [data-f="' + f201 + '"]').click(); q201('[data-pour="sien"]').click(); q201('[data-t="cercle"]').click(); verifie((fiche201(K201) || {}).t === "cercle" && fiche201(C201).t === "tordu" && Passages.de(page).t === "tordu" && Passages.de(f201).t === "cercle", "une page a le sien, les autres suivent le site");
  const mal201 = [], h201 = document.createElement("div"); h201.style.cssText = "position:fixed;left:0;top:0;width:200px;height:125px;overflow:hidden;z-index:-1"; h201.innerHTML = '<div style="position:absolute;inset:0;background:#fff"></div><div style="position:absolute;inset:0;background:#9781ff"></div><canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas>'; document.body.appendChild(h201);
  for (const t of Object.keys(PASSAGES)) for (const s of ["", "h"]) { try { const j = MepPassage.joue({ a: h201.children[0], n: h201.children[1], c: h201.children[2], w: 200, h: 125 }, { t, s }, { fixe: 0, nom: "Page", police: "serif", x: 30, y: 60 }), A = h201.children[0], N = h201.children[1]; for (const k of [0.02, 0.3, 0.5, 0.7, 0.98]) { j.image(k); const cs = [A, N].map(e => e.getAttribute("style")).join(); if (/NaN|undefined|Infinity/.test(cs)) mal201.push(t + " " + k); } j.image(1); if (N.style.visibility === "hidden") mal201.push(t + " n'arrive pas"); j.arrete(); if (A.style.transform || N.style.clipPath || N.style.opacity) mal201.push(t + " laisse quelque chose"); } catch (e) { mal201.push(t + " : " + e.message); } }
  h201.remove(); verifie(!mal201.length, "chaque passage va de la première à la dernière image et ne laisse rien" + (mal201.length ? " (" + mal201.slice(0, 5).join(", ") + ")" : ""));
  ATELIER_FENETRE.ferme("passages"); await dort201(60); verifie(!Passages.racine, "la fenêtre se ferme");
  const grand201 = Passages.montre(f201, { p: { t: "couvre", d: 200 } }); verifie(document.body.classList.contains("psg-joue") && await grand201 === true && !document.body.classList.contains("psg-joue") && !document.querySelector(".psg-arrive") && !frame.style.transform, "« Voir en grand » : l'autre page arrive à la place de celle-ci, puis tout revient");
  remet201(); const e201 = store.pages[C201] = store.pages[C201] || { el: {}, aj: [] }, b201 = e201.el.body = e201.el.body || {}; b201.c = Object.assign(b201.c || {}, { pas: { t: "couleur", c: "#ff0066", d: 700 } });
  verifie(Passages.duSite().t === "couleur", "un passage réglé avant cette fenêtre est encore là"); Passages.change("*", Object.assign({}, Passages.duSite(), { d: 900 })); verifie(!((store.pages[C201].el || {}).body || { c: {} }).c.pas && fiche201(C201).cs[0] === "#ff0066" && fiche201(C201).d === 900, "au premier changement, il passe dans la fiche du site, avec sa couleur");
  remet201(); peint(); verifie(JSON.stringify([store.pages[C201] || null, store.pages[K201] || null]) === avant201, "passages : tout remis comme avant");
}
// 202. Les décors animés (anime-decor.js, anime-scenes.js, anime-decors.js) : chacun se dessine, le volet en pose un et le règle, une section, une boîte, toute la page, puis « Naviguer »
{
  choisit(null); const P202 = JSON.stringify(P), n202 = pile.length, e202 = erreursJs.length, dort202 = ms => new Promise(f => setTimeout(f, ms)), calme202 = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const lit202 = c => { const t = document.createElement("canvas"); t.width = 80; t.height = 45; const x = t.getContext("2d"); if (c && c.width) x.drawImage(c, 0, 0, 80, 45); return [...x.getImageData(0, 0, 80, 45).data]; }, plein202 = p => p.filter((v, i) => i % 4 === 3 && v > 8).length, ecart202 = (a, b) => a.filter((v, i) => Math.abs(v - b[i]) > 6).length;
  const calque202 = e => e && e.querySelector(":scope>mep-d"), toile202 = e => (calque202(e) || e).querySelector("canvas");
  try {
    const vides = [], c202 = document.createElement("canvas"); c202.width = 320; c202.height = 180; const fluide202 = t => /Peintre\(/.test(String(MepDecors.scenes[t])), peint202 = () => !!(MepDecors.outils.peint && MepDecors.outils.peint()); let simples = 0;      // sans carte graphique (les Mac de GitHub), un simple dégradé immobile remplace les décors fluides
    const noms202 = Object.keys(DECORS).filter(t => !estDessin(t)); for (const t of noms202) { try { const f = MepDecors.vignette(c202, decorNeutre({ t }), 1280, 720), q = MepDecors.quand({ t }, "t0", 12); f(q); const a = lit202(c202); let vif = false; for (const k of [0.7, 1.9, 3.3]) { f(q + k); if (ecart202(a, lit202(c202))) { vif = true; break; } } if (!vif && fluide202(t) && !peint202()) { vif = true; simples++; } if (plein202(a) < 6 || !vif) vides.push(t); } catch (e) { vides.push(t + " : " + e.message); } await dort202(0); }
    verifie(!vides.length, "les décors se dessinent et bougent (" + (vides.slice(0, 6).join(", ") || noms202.length + (simples ? ", dont " + simples + " en simple dégradé, sans carte graphique" : "")) + ")"); bilan.decorsSimples = simples;
    verifie(FAMILLES_MODELES.find(x => x[0] === "Décors animés")[1].every(k => k === "dec-aucun" || VIGNETTES[k]), "chaque décor du catalogue a son image");
    win.scrollTo({ top: 0, behavior: "instant" }); NOUVEAUX.section(); const S = sel, s202 = trouve(S); s202.scrollIntoView({ block: "center", behavior: "instant" }); rubVoulue = "fond"; peint(); await dort202(60);
    const g202 = () => panneau.querySelector('.grp[data-g="decoranime"]'); verifie(!!g202() && g202().querySelectorAll(".dec-fams button").length === FAMILLES_DECORS.length + FAMILLES_DESSINS.length, "« Fond » a son groupe « Décor animé », rangé par familles");
    g202().querySelector('[data-act="decFamille"][data-v="nature"]').click(); g202().querySelector('[data-act="decChoisit"][data-v="vagues"]').click(); verifie(P.el[S].c.dec.t === "vagues" && !!calque202(s202), "un clic pose « vagues »");
    await attends(() => plein202(lit202(toile202(s202))) > 200, "le décor posé", 20000); const r202 = calque202(s202).getBoundingClientRect(), q202 = s202.getBoundingClientRect(); verifie(Math.abs(r202.width - q202.width) < 2 && Math.abs(r202.height - q202.height) < 2, "il couvre la section");
    const i202 = g202().querySelector('input[type=number][data-k="c.dec.op"]'); i202.value = "60"; i202.dispatchEvent(new Event("input", { bubbles: true })); i202.dispatchEvent(new Event("change", { bubbles: true })); verifie(P.el[S].c.dec.op == 60 && win.getComputedStyle(calque202(s202)).opacity === "0.6", "son opacité se règle");
    verifie(win.getComputedStyle(calque202(s202)).pointerEvents === "none" && calque202(s202).getAttribute("aria-hidden") === "true", "il laisse passer la souris et se tait pour les lecteurs d'écran");
    const d202 = (compile(P.el, P.aj, P.ord, P.sec, P.cop).decors || []).find(x => x.d.t === "vagues"); verifie(!!d202 && !/undefined|NaN/.test(JSON.stringify(d202)), "le site recevra ce décor");
    g202().querySelector('[data-act="decRetire"]').click(); verifie(!P.el[S].c.dec && !calque202(s202), "« Retirer »"); recule(pile, avenir); verifie(!!P.el[S].c.dec && !!calque202(trouve(S)), "« Annuler » le rend");
    ajoute("boite", {}, 320, 220, {}); const B = sel; poseDecorPret({ t: "miura" }); rendu(); valide(); await attends(() => plein202(lit202(toile202(trouve(B)))) > 200, "le décor d'une boîte", 20000); verifie(true, "une boîte a le sien");
    choisit(doc.body, false, true); chaqueDecor(c => poseDecor(c, { t: "etoiles" })); const m202 = calque202(doc.body); verifie(!!m202 && win.getComputedStyle(m202).position === "fixed", "toute la page : le décor reste à l'écran, derrière");
    await attends(() => plein202(lit202(toile202(doc.body))) > 0, "le décor de la page", 20000);
    passeMode("navigue"); await dort202(300); trouve(S).scrollIntoView({ block: "center", behavior: "instant" }); const a202 = lit202(toile202(trouve(S))), bouge202 = () => ecart202(a202, lit202(toile202(trouve(S)))) > 0;
    if (calme202) { await dort202(600); const b202 = lit202(toile202(trouve(S))); await dort202(600); verifie(!ecart202(b202, lit202(toile202(trouve(S)))) && plein202(b202) > 200, "« Naviguer » : le décor est une image fixe pour qui demande moins de mouvement"); }
    else { await attends(bouge202, "le décor vivant en « Naviguer »", 20000); verifie(true, "« Naviguer » : le décor vit comme sur le site"); } bilan.decors = calme202 ? "image fixe" : "vivant";
    passeMode("edit"); MepDecors.arrete(doc); await dort202(150);
  } finally { if (mode !== "edit") passeMode("edit"); MepDecors.arrete(doc); choisit(null); while (pile.length > n202) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P202 && !doc.querySelector("mep-d,[data-mepd]") && erreursJs.length === e202, "décors animés : tout annulé, sans erreur (" + erreursJs.slice(e202).join(" ; ") + ")");
}
// 203. Souris et lumière (anime-souris.js, anime-souris-volet.js) : chaque geste, lumière, curseur, traînée et clic joué un instant sous une souris imaginaire, le volet qui en pose et les règle,
// une section, un texte, toute la page, puis « Naviguer » avec une souris
{
  choisit(null); const P203 = JSON.stringify(P), n203 = pile.length, e203 = erreursJs.length, dort203 = ms => new Promise(f => setTimeout(f, ms)), calme203 = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const b203 = document.createElement("div"); b203.style.cssText = "position:fixed;left:0;top:0;width:300px;height:200px;overflow:hidden;z-index:-1;opacity:.01"; document.body.appendChild(b203);
  const pleine203 = x => [...x.querySelectorAll("canvas")].some(c => { if (c.width < 2) return false; const t = document.createElement("canvas"); t.width = 90; t.height = 60; const k = t.getContext("2d"); k.drawImage(c, 0, 0, 90, 60); return k.getImageData(0, 0, 90, 60).data.some((v, i) => i % 4 === 3 && v > 8); });
  const souris203 = (x, y, t) => { const e = doc.elementFromPoint(x, y) || doc.body; ["pointerover", "pointermove"].forEach(n => e.dispatchEvent(new win.PointerEvent(n, { bubbles: true, clientX: x, clientY: y, pointerType: "mouse", pointerId: 1 }))); if (t) ["pointerdown", "pointerup"].forEach(n => e.dispatchEvent(new win.PointerEvent(n, { bubbles: true, clientX: x, clientY: y, pointerType: "mouse", pointerId: 1, button: 0 }))); };
  const lum203 = e => e && e.querySelector(":scope>mep-lum"), groupe203 = g => panneau.querySelector(`.grp[data-g="${g}"]`), change203 = (i, v) => { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  try {
    const muets = []; let combien = 0;
    for (const q of Object.keys(CATALOGUE_SOURIS)) for (const t of Object.keys(CATALOGUE_SOURIS[q])) {
      combien++; try {
        const S = MiniSouris.scene(b203, { q, t, v: { t } }), o = S.x.querySelector(".sou-objet"), l = S.x.querySelector("mep-lum"); let vif = false;
        for (let i = 0; i < 90 && !vif; i++) { S.y.avance(0.033); if (i % 3) continue; vif = q === "m" ? o.getAnimations().length > 0 : q === "l" ? !!l && parseFloat(l.style.getPropertyValue("--p")) > 0.5 && (!l.querySelector("canvas") || pleine203(l)) : pleine203(S.x); }
        if (!vif) muets.push(q + "-" + t); S.y.arrete(); S.x.remove();
      } catch (e) { muets.push(q + "-" + t + " : " + e.message); b203.textContent = ""; }
      if (!(combien % 6)) await dort203(0);
    }
    verifie(!muets.length && combien > 100, "chaque effet de souris se voit (" + (muets.slice(0, 6).join(", ") || combien) + ")");
    verifie(FAMILLES_MODELES.find(x => x[0] === "Souris et lumière")[1].every(k => /aucun$/.test(k) || VIGNETTES[k]), "chaque effet du catalogue a son image");
    win.scrollTo({ top: 0, behavior: "instant" }); NOUVEAUX.section(); const S = sel; trouve(S).scrollIntoView({ block: "center", behavior: "instant" }); rubVoulue = "anim"; peint(); await dort203(60);
    verifie(!!groupe203("lumsouris") && !!groupe203("cursouris") && !groupe203("gestes"), "une section : « Lumière sous la souris » et le curseur, pas de geste");
    groupe203("lumsouris").querySelector('[data-act="souFamille"][data-v="lumiere"]').click(); groupe203("lumsouris").querySelector('[data-act="souChoisit"][data-v="halo"]').click(); verifie(P.el[S].c.lum.t === "halo" && !!lum203(trouve(S)), "un clic pose la lumière");
    await attends(() => parseFloat(lum203(trouve(S)).style.getPropertyValue("--p")) > 0.3, "la lumière montrée par une souris imaginaire", 20000); change203(groupe203("lumsouris").querySelector('input[type=number][data-k="c.lum.k"]'), "150"); verifie(P.el[S].c.lum.k == 150, "sa taille se règle");
    const s203 = (compile(P.el, P.aj, P.ord, P.sec, P.cop).souris || []).find(x => x.l && x.l.t === "halo"); verifie(!!s203 && s203.l.k == 150 && !/undefined|NaN/.test(JSON.stringify(s203)), "le site la recevra");
    groupe203("lumsouris").querySelector('[data-act="souRetire"]').click(); verifie(!P.el[S].c.lum && !doc.querySelector("mep-lum"), "« Retirer »"); recule(pile, avenir); verifie(!!P.el[S].c.lum && !!lum203(trouve(S)), "« Annuler » la rend");
    ajoute("bouton", { html: "Un bouton" }, 200, 60, {}); const B = sel; rubVoulue = "anim"; peint(); groupe203("gestes").querySelector('[data-act="souFamille"][data-v="penche"]').click(); groupe203("gestes").querySelector('[data-act="souChoisit"][data-v="penche"]').click(); verifie(P.el[B].c.an.m.t === "penche", "un bouton se penche sous la souris");
    const anime203 = () => trouve(B).getAnimations().some(a => a.effect.getKeyframes().some(k => /rotate/.test(k.transform || ""))); if (!calme203) { await attends(anime203, "le geste montré", 20000); verifie(true, "« Voir » le montre tout de suite"); }
    MepSouris.arrete(doc); choisit(doc.body, false, true); rubVoulue = "anim"; peint(); verifie(!!groupe203("cursouris") && !!groupe203("cursouris").querySelector(".portee"), "toute la page : son curseur, et « Vaut pour »");
    chaqueSouris(c => { poseSouris(c, "f", { t: "anneau" }); poseSouris(c, "q", { t: "ruban" }); poseSouris(c, "k", { t: "confettis" }); }); MepSouris.arrete(doc); verifie(!!sel && !!itemDe("body", false).c.cur.k, "un curseur, sa traînée, son clic");
    passeMode("navigue"); await dort203(200); trouve(B).scrollIntoView({ block: "center", behavior: "instant" }); await dort203(100); let r = trouve(B).getBoundingClientRect(), i203 = 0; const passe203 = () => { i203++; souris203(r.left + r.width * (0.3 + 0.5 * Math.abs(Math.sin(i203 * 0.7))), r.top + r.height * (0.3 + 0.4 * Math.abs(Math.cos(i203 * 0.9))), !(i203 % 5)); };
    await attends(() => { passe203(); return parseFloat(lum203(trouve(S)).style.getPropertyValue("--p")) > 0.3; }, "la lumière sous la souris, en « Naviguer »", 20000); verifie(true, "« Naviguer » : la lumière suit la souris");
    if (calme203) { verifie(!anime203() && !doc.querySelector("mep-cur"), "« Naviguer » : ni geste ni curseur pour qui demande moins de mouvement"); }
    else { await attends(() => { passe203(); return anime203() && !!doc.querySelector("mep-cur") && pleine203(doc.querySelector("mep-cur")); }, "le geste et le curseur, en « Naviguer »", 20000); verifie(true, "« Naviguer » : le bouton répond, le curseur se dessine"); } bilan.souris = combien + (calme203 ? " (moins de mouvement)" : "");
    win.dispatchEvent(new win.Event("blur")); passeMode("edit"); await dort203(150);
  } finally { b203.remove(); if (mode !== "edit") passeMode("edit"); MepSouris.arrete(doc); choisit(null); while (pile.length > n203) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  await dort203(100); verifie(JSON.stringify(P) === P203 && !doc.querySelector("mep-lum,mep-cur,[data-mepu]") && erreursJs.length === e203, "souris et lumière : tout annulé, sans erreur (" + erreursJs.slice(e203).join(" ; ") + ")");
}
// 204. Les concepts visuels (anime-concepts.js) : chaque scène du catalogue posée, prête pour le site, annulée ; l'aperçu d'une case la fait jouer et n'en laisse rien ; un texte animé à l'envers garde ses lignes
{
  choisit(null); const P204 = JSON.stringify(P), n204 = pile.length, e204 = erreursJs.length, dort204 = ms => new Promise(f => setTimeout(f, ms)), calme204 = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const l204 = Object.keys(MODELES).filter(k => /^con-/.test(k)), reste204 = () => doc.querySelectorAll("mep-lum,mep-cur,mep-tx").length;
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); const rates = []; verifie(l204.length >= 32 && l204.every(k => VIGNETTES[k]), "les concepts visuels sont au catalogue, chacun avec son image (" + l204.length + ")");
    for (const k of l204) {
      try {
        const J = JSON.stringify(P), N = P.sec.length, H = pile.length; NOUVEAUX["mod:" + k](); await dort204(0); const S = P.sec[P.sec.length - 1], e = P.sec.length === N + 1 && trouve(cleSection(S)), out = e && JSON.stringify(compile(P.el, P.aj, P.ord, P.sec, P.cop));
        if (!e || e.getBoundingClientRect().height < 200 || e.querySelectorAll("mep-a").length < 2) rates.push(k + " : pas posée"); else if (/undefined|NaN|\[object/.test(out)) rates.push(k + " : un réglage vide");
        while (pile.length > H) recule(pile, avenir); if (JSON.stringify(P) !== J) rates.push(k + " : pas annulée");
      } catch (e) { rates.push(k + " : " + e.message); }
    }
    verifie(!rates.length, "chaque concept visuel se pose et s'annule (" + (rates.slice(0, 5).join(", ") || l204.length) + ")");
    apercuDebut("mod:con-poursuite"); verifie(!!apercuEnCours, "l'aperçu d'un concept s'ouvre"); const lum204 = () => doc.querySelector("mep-lum");
    if (calme204) { await dort204(600); verifie(!!lum204() && !apercuEnCours.clot, "l'aperçu reste calme pour qui demande moins de mouvement"); }
    else { await attends(() => apercuEnCours.clot && lum204() && parseFloat(lum204().style.getPropertyValue("--p")) > 0.3, "la scène qui joue pendant l'aperçu", 20000); verifie(true, "pendant l'aperçu, la scène joue : sa lampe se promène"); }
    apercuFin(); verifie(JSON.stringify(P) === P204, "l'aperçu fini, la page est comme avant"); await attends(() => !reste204(), "la scène de l'aperçu qui s'efface", 20000);
    NOUVEAUX["mod:con-envers"](); await dort204(200); const t204 = [...trouve(cleSection(P.sec[P.sec.length - 1])).querySelectorAll("mep-a")].filter(x => x.textContent.trim().length > 3), lignes204 = [];
    for (const e of t204) { const h = e.innerHTML, droit = e.style.rotate, D0 = (e.style.setProperty("rotate", "none", "important"), MepTextes.decoupe(e, true)), a = D0 && D0.lignes.length; if (D0) MepTextes.recolle(D0); e.style.rotate = "180deg"; const D1 = MepTextes.decoupe(e, true), b = D1 && D1.lignes.length; if (D1) MepTextes.recolle(D1); if (droit) e.style.rotate = droit; else e.style.removeProperty("rotate"); if (!e.getAttribute("style")) e.removeAttribute("style"); lignes204.push(a + "/" + b + (e.innerHTML === h ? "" : " pas rendu")); }
    verifie(lignes204.length > 1 && lignes204.every(x => /^(\d+)\/\1$/.test(x)), "un texte à l'envers se découpe ligne par ligne comme à l'endroit (" + lignes204.join(", ") + ")"); bilan.concepts = l204.length;
  } finally { apercuFin(); choisit(null); while (pile.length > n204) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  await dort204(80); verifie(JSON.stringify(P) === P204 && !reste204() && erreursJs.length === e204, "concepts visuels : tout annulé, sans erreur (" + erreursJs.slice(e204).join(" ; ") + ")");
}
// 205. L'ouverture du site (ouverture.js, ouvertures.js) : chaque scène se dessine à tout moment, sans erreur ; la fenêtre, page par page et tout le site ; l'aperçu d'une case du catalogue ; « Voir en grand » ; « Annuler »
{
  choisit(null); const J205 = () => JSON.stringify(store.pages), avant205 = J205(), e205 = erreursJs.length, dort205 = ms => new Promise(f => setTimeout(f, ms)), h205 = () => pile.length + pileJ.length, n205 = h205(), f205 = Ouvertures.accueil(), R205 = () => Ouvertures.racine;
  try {
    const l205 = Object.keys(OUVERTURES), rates = []; verifie(l205.length >= 21 && l205.every(k => MepOuverture.scenes[k]) && Object.keys(MODELES).filter(k => MODELES[k].ouv).every(k => VIGNETTES[k]), "les ouvertures du site ont chacune leur dessin, et leur image au catalogue (" + l205.length + ")");
    for (const k of l205) {
      try {
        const D = await Ouvertures.pret({ t: k, x: "Origami", i: OUVERTURES[k][2].i ? photosPourApercu(2, "", 0) : undefined }, 480, 300, 0.5), c = document.createElement("canvas"), vus = new Set(); if (!D || !(D.fin > 0.5 && D.fin < 9)) { rates.push(k + " : durée " + (D && D.fin)); continue; }
        for (const q of [0, 0.25, 0.5, 0.75, 1]) { D.peint(c, D.fin * q); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let t = 0; for (let i = 0; i < d.length; i += 400) { t = (t * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1e9; if (d[i + 3] !== 255) { rates.push(k + " : un trou"); break; } } vus.add(t); } if (vus.size < 3) rates.push(k + " : ne bouge pas");
      } catch (e) { rates.push(k + " : " + e.message); }
    }
    verifie(!rates.length, "chaque ouverture se dessine du début à la fin (" + (rates.slice(0, 5).join(", ") || l205.length) + ")");
    await Ouvertures.fenetre(f205); await attends(() => R205() && R205().querySelectorAll(".ouv-mini").length > 5, "les petites images des ouvertures", 20000); const clic = q => R205().querySelector(q).click();
    clic('[data-faite="montage"]'); await dort205(0); const a205 = Ouvertures.note(f205); verifie(a205 && a205.t === "chapiteau" && a205.p.t === "triangle" && h205() === n205 + 1 && R205().querySelector('[data-v="v"]'), "une ouverture toute faite se pose d'un clic, avec ses réglages (" + JSON.stringify(a205) + ")");
    const v205 = R205().querySelector('input[type=number][data-v="v"]'); v205.value = "150"; v205.dispatchEvent(new Event("change", { bubbles: true })); await dort205(0); verifie(Ouvertures.note(f205).v === 150, "un réglage s'écrit");
    clic('[data-f="*"]'); clic('[data-pour="sien"]'); await dort205(0); const g205 = pagesVersion().find(f => f !== f205 && !Ouvertures.note(f)); verifie(Ouvertures.note("*") && (!g205 || Ouvertures.de(g205).t === Ouvertures.note("*").t) && Ouvertures.de(f205).t === "chapiteau", "tout le site a la sienne, l'accueil garde la sienne");
    const stop = Ouvertures.montre(Ouvertures.note(f205)); await attends(() => { const c = document.querySelector("#cadre>.ouv-grand"); return c && c.width > 300; }, "l'ouverture en grand", 20000); stop(); verifie(!document.querySelector(".ouv-grand") && !document.body.classList.contains("psg-joue"), "« Voir en grand » la joue sur la page, et n'en laisse rien");
    while (h205() > n205) recule(pile, avenir); verifie(J205() === avant205, "les ouvertures s'annulent, une action à la fois");
    const q205 = J205(); apercuDebut("mod:ouv-balles"); await attends(() => document.querySelector(".ouv-grand"), "l'aperçu d'une ouverture", 20000); verifie(J205() === q205, "l'aperçu d'une ouverture ne pose rien"); apercuFin(); verifie(!document.querySelector(".ouv-grand") && J205() === q205, "l'aperçu fini, rien n'en reste"); bilan.ouvertures = l205.length;
  } finally { apercuFin(); if (Ouvertures.grand) Ouvertures.grand.arrete(); while (h205() > n205) recule(pile, avenir); ATELIER_FENETRE.ferme("ouvertures"); peint(); }
  await dort205(60); verifie(!R205() && J205() === avant205 && erreursJs.length === e205, "ouverture du site : tout annulé, sans erreur (" + erreursJs.slice(e205).join(" ; ") + ")");
}
// 206. Les dessins animés (anime-persos.js, anime-pliages.js, anime-objets.js, anime-signes.js, anime-dessins.js) : chacun se dessine et bouge, dans les six styles ; un dessin posé et réglé ; un signe autour
// d'un texte, caché sur téléphone, en une seule action ; « Quand il bouge » : sous la souris, puis plus
{
  choisit(null); const P206 = JSON.stringify(P), n206 = pile.length, e206 = erreursJs.length, dort206 = ms => new Promise(f => setTimeout(f, ms)), calme206 = win.matchMedia("(prefers-reduced-motion: reduce)").matches || !win.matchMedia("(hover: hover)").matches;
  const lit206 = c => { const t = document.createElement("canvas"); t.width = t.height = 60; const x = t.getContext("2d"); if (c && c.width) x.drawImage(c, 0, 0, 60, 60); return [...x.getImageData(0, 0, 60, 60).data]; }, encre206 = p => p.filter((v, i) => i % 4 === 3 && v > 8).length, ecart206 = (a, b) => a.filter((v, i) => Math.abs(v - b[i]) > 6).length;
  const toile206 = s => trouve(s) && trouve(s).querySelector(":scope>mep-d canvas"), g206 = () => panneau.querySelector('.grp[data-g="dessinanime"]'), regle206 = (q, v) => { const i = g206().querySelector(q); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  try {
    const noms = Object.keys(DECORS).filter(estDessin), rates = [], c = document.createElement("canvas"); c.width = c.height = 120; let i = 0;
    for (const t of noms) {
      try {
        const st = STYLES_DESSIN[i++ % STYLES_DESSIN.length][0], d = decorNeutre(Object.assign({ t }, st ? { st } : {})), f = MepDecors.vignette(c, d, 300, 300), q = MepDecors.quand(d, "t0", 12); f(q); const a = lit206(c); if (encre206(a) < 12) rates.push(t + " : vide");
        let vif = false; for (const k of [0.4, 1.3, 2.9, 4.7, 7.1]) { f(q + k); if (ecart206(a, lit206(c))) { vif = true; break; } } if (!vif) rates.push(t + " : ne bouge pas");
      } catch (e) { rates.push(t + " : " + e.message); }
      if (!(i % 8)) await dort206(0);
    }
    verifie(noms.length >= 85 && !rates.length, "les dessins animés se dessinent et bougent (" + (rates.slice(0, 6).join(", ") || noms.length) + ")"); bilan.dessins = noms.length;
    const famille = FAMILLES_MODELES.find(x => x[0] === "Dessins animés")[1]; verifie(famille.length > 150 && famille.every(k => VIGNETTES[k]), "chaque dessin du catalogue a son image (" + famille.length + ")");
    win.scrollTo({ top: 0, behavior: "instant" }); NOUVEAUX.section(); const S = sel; trouve(S).scrollIntoView({ block: "center", behavior: "instant" }); await dort206(60);
    poseModele("dec-pe-jongleur-torches"); const J = sel; await dort206(60); verifie(P.el[J] && P.el[J].c.dec.t === "pe-jongleur" && !!g206() && !g206().hidden, "un dessin se pose d'un clic, et ses réglages s'ouvrent sous « Dessin »"); await attends(() => encre206(lit206(toile206(J))) > 20, "le dessin posé", 20000);
    regle206('select[data-k="c.dec.st"]', "bd"); regle206('select[data-k="c.dec.qd"]', "survol"); const x = (compile(P.el, P.aj, P.ord, P.sec, P.cop).decors || []).find(x => x.d.t === "pe-jongleur"); verifie(!!x && x.d.st === "bd" && x.d.qd === "survol" && !/undefined|NaN/.test(JSON.stringify(x)), "son style et « Quand il bouge » partent sur le site");
    choisit(trouve(S)); ajoute("texte", { html: "Un grand titre" }, 560, 90, { nom: "Titre", g: { fs: 56 } }); const T = sel; rendu(); valide(); P.el[T].d.y = (P.el[T].d.y || 0) + 190; rendu(); valide(); choisit(trouve(T)); const avant = pile.length; poseModele("dec-si-entoure"); const E = sel, a = trouve(T).getBoundingClientRect(), b = trouve(E).getBoundingClientRect();
    verifie(E !== T && pile.length === avant + 1 && b.top < a.top + 8 && b.bottom > a.bottom - 40 && Math.abs(b.left - a.left) < 200 && P.el[E][appareil === "m" ? "d" : "m"].hide === true, "« Entouré » se pose autour du texte choisi, en une action, caché sur l'autre appareil (" + [b.left - a.left, b.top - a.top, b.right - a.right, b.bottom - a.bottom].map(Math.round).join(", ") + ")");
    choisit(null); passeMode("navigue"); await dort206(300); trouve(J).scrollIntoView({ block: "center", behavior: "instant" }); await dort206(500); const r = trouve(J).getBoundingClientRect(), va = (x, y) => (doc.elementFromPoint(x, y) || doc.body).dispatchEvent(new win.PointerEvent("pointermove", { bubbles: true, clientX: x, clientY: y, pointerType: "mouse", pointerId: 1 })); va(1, 1); await dort206(1500); const p0 = lit206(toile206(J)); await dort206(500);      // la souris imaginaire d'une section d'avant a pu rester là
    if (calme206) { const p1 = lit206(toile206(J)); verifie(encre206(p1) > 20, "« Naviguer » : le dessin est là pour qui demande moins de mouvement"); }
    else {
      verifie(!ecart206(p0, lit206(toile206(J))), "« Naviguer » : il attend la souris"); const h = setInterval(() => va(r.left + r.width / 2 + Math.random() * 4, r.top + r.height / 2), 60); try { await attends(() => ecart206(p0, lit206(toile206(J))) > 0, "le dessin sous la souris", 20000); } finally { clearInterval(h); } va(1, 1); await dort206(1800); const p2 = lit206(toile206(J)); await dort206(500); verifie(!ecart206(p2, lit206(toile206(J))), "il bouge sous la souris, et s'arrête quand elle part");
    }
    passeMode("edit"); MepDecors.arrete(doc); await dort206(150);
  } finally { if (mode !== "edit") passeMode("edit"); MepDecors.arrete(doc); choisit(null); while (pile.length > n206) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P206 && !doc.querySelector("mep-d,[data-mepd]") && erreursJs.length === e206, "dessins animés : tout annulé, sans erreur (" + erreursJs.slice(e206).join(" ; ") + ")");
}
// 207. Les photos vivantes (anime-photo.js, anime-photos.js) : chaque effet se dessine, change la photo et la laisse intacte quand il n'agit pas ; un effet posé du catalogue sur une image,
// réglé, parti pour le site ; l'image cachée retrouve sa place ; une galerie ; « Naviguer » : sous la souris, puis plus. Sans carte graphique : la photo reste.
{
  choisit(null); const P207 = JSON.stringify(P), n207 = pile.length, e207 = erreursJs.length, dort207 = ms => new Promise(f => setTimeout(f, ms)), calme207 = win.matchMedia("(prefers-reduced-motion: reduce)").matches || !win.matchMedia("(hover: hover)").matches;
  const lit207 = c => { const t = document.createElement("canvas"); t.width = t.height = 48; const x = t.getContext("2d"); if (c && c.width) x.drawImage(c, 0, 0, 48, 48); return [...x.getImageData(0, 0, 48, 48).data]; }, encre207 = p => p.filter((v, i) => i % 4 === 3 && v > 20).length, ecart207 = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length;
  const image207 = s => trouve(s).querySelector("img"), toile207 = s => { const m = trouve(s) && trouve(s).querySelector("mep-ph"); return m && +getComputedStyle(m).opacity ? m.querySelector("canvas") : null; }, g207 = () => panneau.querySelector('.grp[data-g="photovive"]'), regle207 = (k, v) => { const i = g207().querySelector(`[data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  try {
    const noms = Object.keys(PHOTOS), rates = [], c = document.createElement("canvas"), va = MepPhotos.va(), photo = await MiniPhotos.exemple(); c.width = 150; c.height = 100;
    if (va) for (const t of noms) {
      try { const f = MepPhotos.vignette(c, photoNeutre({ t }), photo, 420), T = MepPhotos.effets[t].t0 || 6.3; if (f(T, 0) === false) { if (!MepPhotos.va()) break; rates.push(t + " : rien"); continue; } const a = lit207(c); f(T, 1, [180, 120, 1], [200, 130]); const b = lit207(c); f.jette(); if (encre207(a) < 900) rates.push(t + " : la photo n'est pas intacte"); if (encre207(b) < 150 || ecart207(a, b) < 1) rates.push(t + " : ne change rien (" + ecart207(a, b).toFixed(1) + ")"); }
      catch (e) { rates.push(t + " : " + e.message); } if (!(noms.indexOf(t) % 8)) await dort207(0);
    }
    verifie(noms.length >= 53 && !rates.length, "les photos vivantes se dessinent (" + (rates.slice(0, 6).join(", ") || noms.length + (va ? "" : ", sans carte graphique")) + ")"); bilan.photos = noms.length + (va ? "" : " (sans carte graphique)");
    const famille = FAMILLES_MODELES.find(x => x[0] === "Photos vivantes")[1]; verifie(famille.length >= 70 && famille.every(k => k === "pho-aucun" || VIGNETTES[k]), "chaque effet du catalogue a son image (" + famille.length + ")");
    win.scrollTo({ top: 0, behavior: "instant" }); NOUVEAUX.section(); const S = sel; trouve(S).scrollIntoView({ block: "center", behavior: "instant" }); const src = "../photos/" + site.photos.filter(n => /-900\.webp$/.test(n))[2];
    ajoute("image", { src, alt: "" }, 420, 280, { nom: "Photo" }); const I = sel; await attends(() => image207(I).complete && image207(I).naturalWidth, "la photo", 20000); const pos = win.getComputedStyle(image207(I)).objectPosition, avant = pile.length;
    poseModele("pho-miura"); await dort207(150); verifie(sel === I && pile.length === avant + 1 && P.el[I].c.pho.t === "miura" && !!g207() && !g207().hidden, "un effet se pose d'un clic sur l'image choisie, et ses réglages s'ouvrent sous « Photo vivante »");
    if (va) { await attends(() => !MepPhotos.va() || toile207(I) && encre207(lit207(toile207(I))) > 800, "la photo pliée", 20000); if (MepPhotos.va()) verifie(/99999/.test(image207(I).style.objectPosition) && posImage(image207(I)) === pos && image207(I).getBoundingClientRect().width > 300, "la photo s'efface sous ses plis, et garde sa place (" + posImage(image207(I)) + ")"); }
    regle207("c.pho.n", "60"); regle207("c.pho.q", "survol"); const x = (compile(P.el, P.aj, P.ord, P.sec, P.cop).photos || []).find(x => x.d.t === "miura"); verifie(!!x && x.d.n === 60 && x.d.q === "survol" && !/undefined|NaN|null/.test(JSON.stringify(x)), "ses réglages et « Quand » partent sur le site");
    await dort207(200); MepPhotos.arrete(doc); await dort207(100); verifie(!toile207(I) && !/99999/.test(image207(I).getAttribute("style") || ""), "« Quand la souris est dessus » : en édition, la photo telle quelle");
    ajoute("galerie", { items: [0, 3, 6].map(i => ({ src: "../photos/" + site.photos.filter(n => /-500\.webp$/.test(n))[i] })), mode: "grille", cols: 3, colsm: 3, gap: 8, ratio: "1/1" }, 420, 150, { nom: "Galerie" }); const G = sel; await attends(() => trouve(G).querySelectorAll("img").length === 3, "la galerie", 20000); poseModele("pho-trame"); await attends(() => trouve(G).querySelectorAll("mep-ph").length === 3, "les trois photos de la galerie", 20000); verifie(true, "une galerie : chacune de ses photos");
    choisit(null); passeMode("navigue"); await dort207(300); trouve(I).scrollIntoView({ block: "center", behavior: "instant" }); await dort207(400);
    if (va && !calme207 && MepPhotos.va()) {
      const r = trouve(I).getBoundingClientRect(), bouge = (x, y) => (doc.elementFromPoint(x, y) || doc.body).dispatchEvent(new win.PointerEvent("pointermove", { bubbles: true, clientX: x, clientY: y, pointerType: "mouse", pointerId: 1 })); bouge(1, 1); await attends(() => !toile207(I), "la photo telle quelle", 20000);
      const h = setInterval(() => bouge(r.left + r.width / 2 + Math.random() * 4, r.top + r.height / 2), 60); try { await attends(() => !MepPhotos.va() || toile207(I), "les plis sous la souris", 20000); } finally { clearInterval(h); } bouge(1, 1); await attends(() => !toile207(I) && !/99999/.test(image207(I).getAttribute("style") || ""), "la photo revenue", 20000); verifie(true, "« Naviguer » : elle se plie sous la souris, et redevient elle-même");
    }
    passeMode("edit"); await dort207(150);
  } finally { if (mode !== "edit") passeMode("edit"); MepPhotos.arrete(doc); choisit(null); while (pile.length > n207) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  await dort207(60); verifie(JSON.stringify(P) === P207 && !doc.querySelector("mep-ph") && ![...doc.images].some(i => /99999/.test(i.style.objectPosition)) && erreursJs.length === e207, "photos vivantes : tout annulé, sans erreur (" + erreursJs.slice(e207).join(" ; ") + ")");
}
// 208. Le fil de la page (anime-fil.js, anime-fils.js) et l'arrivée des sections (anime-suite.js, anime-suites.js) : chaque trait, chaque compagnon, chaque passage se dessine ; un fil posé
// du catalogue, réglé, parti pour le site ; une section qui arrive : « Voir » la montre et la rend comme elle était ; ce qui l'empêche est dit. « Moins de mouvement » : rien ne bouge.
{
  choisit(null); const P208 = JSON.stringify(P), n208 = pile.length, e208 = erreursJs.length, dort208 = ms => new Promise(f => setTimeout(f, ms)), calme208 = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const encre208 = c => { if (!c || !c.width) return 0; const t = document.createElement("canvas"); t.width = t.height = 64; const x = t.getContext("2d"); x.drawImage(c, 0, 0, 64, 64); return [...x.getImageData(0, 0, 64, 64).data].filter((v, i) => i % 4 === 3 && v > 8).length; }, g208 = n => panneau.querySelector(`.grp[data-g="${n}"]`);
  const regle208 = (n, k, v) => { const i = g208(n).querySelector(`[data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); }, sortie208 = () => compile(P.el, P.aj, P.ord, P.sec, P.cop);
  try {
    const rates = [], c = document.createElement("canvas"); c.width = 300; c.height = 200; let n = 0;
    for (const k of Object.keys(TRACES_FIL).map(k => "t-" + k).concat(Object.keys(TRAITS_FIL).map(k => "s-" + k), Object.keys(COMPAGNONS_FIL).map(k => "b-" + k))) { try { const D = filCompile(filMini(k), true), f = MepFil.vignette(c, D, D.cs, D.cb); f(f.quand(300)); n++; if (encre208(c) < 20) rates.push(k + " : rien"); } catch (e) { rates.push(k + " : " + e.message); } if (!(n % 8)) await dort208(0); }
    verifie(n >= 29 && !rates.length, "les fils de la page se dessinent (" + (rates.slice(0, 6).join(", ") || n) + ")"); const fams = FAMILLES_MODELES.find(x => x[0] === "Scènes au défilement")[1]; verifie(fams.length >= 44 && fams.every(k => /-aucune?$/.test(k) || VIGNETTES[k]), "chaque scène au défilement a son image (" + fams.length + ")");
    poseModele("fil-funambule"); await attends(() => sel === "body" && P.el.body && P.el.body.c.filp, "le fil posé", 20000); if (filCourse) filCourse(); await attends(() => encre208(doc.querySelector("body>mep-fil>canvas")) > 5, "le fil tendu dans la page", 20000); verifie(!!g208("filpage") && pile.length === n208 + 1, "un fil se pose d'un clic sur la page, et ses réglages s'ouvrent");
    regle208("filpage", "c.filp.e", "250"); await dort208(120); const x = (sortie208().corps || sortie208()).filp; verifie(x && x.b === "funambule" && +x.e === 250 && !/undefined|NaN/.test(JSON.stringify(x)), "l'épaisseur du fil part sur le site (" + JSON.stringify(x) + ")"); if (filCourse) filCourse();
    while (pile.length > n208) recule(pile, avenir); await attends(() => !doc.querySelector("mep-fil"), "le fil retiré", 20000);
    /* les sections */
    const S = { a: document.createElement("div"), n: document.createElement("div"), c: document.createElement("canvas"), w: 300, h: 200 }, boites = [S.a, S.n].map(e => { const b = document.createElement("div"); b.appendChild(e); return b; }), ratesS = []; S.c.width = 300; S.c.height = 200; boites.forEach(b => document.body.appendChild(b)); n = 0;
    for (const t of Object.keys(SUITES)) { try { const d = suiteCompile({ t }); S.J = null; MepSuite.scene(S, d, 0.4); const un = [S.a, S.n].map(e => e.getAttribute("style") || "").join("|") + encre208(S.c); MepSuite.scene(S, d, 0.62); const deux = [S.a, S.n].map(e => e.getAttribute("style") || "").join("|") + encre208(S.c); n++; if (un === "|0" && deux === "|0") ratesS.push(t + " : rien"); if (/NaN|undefined/.test(un + deux)) ratesS.push(t + " : NaN"); } catch (e) { ratesS.push(t + " : " + e.message); } if (!(n % 8)) await dort208(0); }
    boites.forEach(b => b.remove()); verifie(n >= 58 && !ratesS.length, "les arrivées de section se dessinent (" + (ratesS.slice(0, 6).join(", ") || n) + ")"); bilan.defilement = fams.length + " scènes, " + n + " arrivées";
    const secs = [...doc.querySelectorAll("section,mep-s")].filter(e => e.offsetHeight > 200 && suiteVa(e, genre(e, ajoutDe(selecteur(e))))).map(e => [selecteur(e), e.getBoundingClientRect().top + win.scrollY]), cible = (secs.find(s => s[1] > win.innerHeight * 1.1) || secs[secs.length - 1] || [])[0]; verifie(!!cible, "une section plus bas dans la page");
    const style208 = () => trouve(cible).style.cssText.split(/;\s*/).filter(Boolean).sort().join(";"); choisit(trouve(cible), false, true); await dort208(60); const s0 = style208(), H = doc.documentElement.scrollHeight; poseModele("suite-r-deplie"); await attends(() => P.el[cible] && P.el[cible].c.arr && g208("arrivee"), "l'arrivée posée", 20000); verifie(P.el[cible].c.arr.t === "deplie" && pile.length === n208 + 1, "une arrivée se pose d'un clic sur la section choisie");
    if (!calme208) { await attends(() => suiteCourse, "« Voir » part", 20000); await attends(() => /rotateX/.test(trouve(cible).style.transform) || !suiteCourse, "la section se déplie", 20000); } if (suiteCourse) suiteCourse(); await dort208(120); verifie(style208() === s0 && doc.documentElement.scrollHeight === H && !doc.querySelector("mep-suite"), "après « Voir », la section est comme avant (" + style208().slice(0, 120) + ")");
    regle208("arrivee", "c.arr.z", "45"); await dort208(120); if (suiteCourse) suiteCourse(); const y = (sortie208().suites || []).find(y => y.s === cible); verifie(y && y.d.t === "deplie" && y.d.z === 45 && /mep-suite/.test(sortie208().css), "ses réglages partent sur le site (" + JSON.stringify(y) + ")");
    const haut = secs.find(s => s[1] < 300); if (haut) verifie(/déjà à l'écran/.test(suiteGene(haut[0], { t: "deplie" })), "la première section : il est dit que rien ne se joue"); g208("arrivee").querySelector('[data-act="suiCache"]').click(); await dort208(60); verifie(!sortie208().suites, "cachée, elle ne part plus sur le site");
  } finally { if (filCourse) filCourse(); if (suiteCourse) suiteCourse(); choisit(null); while (pile.length > n208) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  await dort208(60); verifie(JSON.stringify(P) === P208 && !doc.querySelector("mep-fil,mep-suite") && erreursJs.length === e208, "scènes au défilement : tout annulé, sans erreur (" + erreursJs.slice(e208).join(" ; ") + ")");
}
// 300. Les lettres et les lignes d'un texte (plus-lettres.js, plus-texte.js) : les vignettes d'effets, au survol aussi, la lettrine, les lignes montrées,
// le texte de côté et un passage mis en forme pendant qu'on écrit.
{
  choisit(null); const P300 = JSON.stringify(P), n300 = pile.length, dort300 = ms => new Promise(f => setTimeout(f, ms));
  const vu300 = (e, q) => win.getComputedStyle(e, q), bloc300 = id => { const d = panneau.querySelector(`[data-repli="${id}"]`); if (d && !d.open) d.open = true; return d; };
  const volet300 = async () => { rubVoulue = "texte"; peint(); await dort300(60); };
  try {
    win.scrollTo({ top: 0, behavior: "instant" });
    NOUVEAUX.titre(); const T = sel; ajout().data.html = "Origami gyp"; rendu(); valide(); await volet300();
    const noms = Object.keys(LETTRES), rates = [], dessins = new Set();
    verifie(panneau.querySelectorAll(".lt-choix button").length === noms.length + 2, "les effets de lettres ont chacun leur vignette (" + noms.length + ")");
    for (const k of noms) {
      panneau.querySelector(`.lt-choix [data-v="${k}"]`).click(); const s = vu300(trouve(T)), d = [s.textShadow, s.webkitTextStrokeWidth, s.webkitTextFillColor, s.webkitTextDecorationLine || s.textDecorationLine, s.textDecorationThickness].join(" ");
      if (((P.el[T].c || {}).lt || {}).t !== k || /^none 0px rgb\([^)]*\) none/.test(d) || !panneau.querySelector(`.lt-choix .on[data-v="${k}"]`)) rates.push(k + " : " + d); dessins.add(d);
    }
    verifie(!rates.length && dessins.size === noms.length, "chaque effet de lettres se dessine, et aucun ne ressemble à un autre (" + (rates.slice(0, 3).join(" ; ") || dessins.size + " dessins") + ")");
    if (P.el[T].c.lt.t !== "flou") panneau.querySelector('.lt-choix [data-v="flou"]').click(); passeSurvol(true); await volet300(); panneau.querySelector('.lt-choix [data-v="non"]').click();
    const css300 = compile(P.el, P.aj, P.ord, P.sec, P.cop).css, i300 = css300.indexOf(`html:not(.mep-edit) ${T}:hover{`);
    verifie(i300 >= 0 && /text-shadow:none/.test(css300.slice(i300, css300.indexOf("}", i300))) && P.el[T].c.lt.t === "flou", "flou d'ordinaire, net sous la souris"); passeSurvol(false);
    choisit(null); NOUVEAUX.texte(); const L = sel; geoDe(L, true).w = 300;
    ajout().data.html = "Le chapiteau se lève, page après page, et la fanfare répète encore sous les lampions de la grande place du village."; rendu(); valide(); await volet300();
    const corps = () => trouve(L).firstElementChild, h300 = trouve(L).offsetHeight; bloc300("lettrine"); pose("c.lett.n", 3); await dort300(60);
    const r300 = doc.createRange(), n = doc.createTreeWalker(corps(), 4).nextNode(); r300.setStart(n, 1); r300.setEnd(n, 2);
    const x300 = r300.getBoundingClientRect().left - corps().getBoundingClientRect().left, il = vu300(corps(), "::first-letter"); bilan.lettrine = (il.webkitInitialLetter || il.initialLetter || "?") + ", la suite commence à " + Math.round(x300) + " px";
    verifie(x300 > 20, "la lettrine prend trois lignes, le texte la contourne (" + bilan.lettrine + ")"); pose("c.lett.n", ""); await dort300(60);
    bloc300("lignes"); pose("c.lmax", 2); await dort300(60); const h2 = trouve(L).offsetHeight; verifie(h2 < h300 * 0.75, "deux lignes montrées, pas plus (" + h300 + " puis " + h2 + " px)"); pose("c.lmax", "");
    const sens = {}; for (const k of Object.keys(SENS_TEXTE)) { pose("c.sensx", k); await dort300(80); const e = trouve(L), q = doc.createRange(); q.selectNodeContents(corps()); sens[k] = [vu300(e).writingMode, e.offsetWidth, e.offsetHeight, Math.round(q.getBoundingClientRect().width)]; bloc300("lignes"); }
    const gtk300 = /Linux/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);      // le moteur de Safari pour Linux (essais d'avant l'envoi) serre les lettres droites les unes sur les autres
    bilan.sens = Object.keys(sens).map(k => k + " " + sens[k].join("/")).join(", ");
    verifie(sens.bas[0] === "vertical-rl" && sens.bas[2] === 300 && /^(sideways-lr|vertical-lr)$/.test(sens.haut[0]) && (sens.droit[1] > sens.bas[1] || gtk300), "un texte de côté : sa largeur devient sa hauteur, et lettre sous lettre il prend plus de colonnes (" + bilan.sens + ")");
    pose("c.sensx", ""); await dort300(80); verifie(vu300(trouve(L)).writingMode === "horizontal-tb" && trouve(L).offsetWidth === 300, "de nouveau à l'horizontale, à sa largeur");
    texte(trouve(L)); await dort300(150); const m = doc.createTreeWalker(enTexte, 4).nextNode(), s300 = win.getSelection(), q300 = doc.createRange(); q300.setStart(m, 3); q300.setEnd(m, 12); enTexte.focus(); s300.removeAllRanges(); s300.addRange(q300); doc.dispatchEvent(new win.Event("selectionchange"));
    const t300 = panneau.querySelector('[data-pa="taille"]'); t300.dispatchEvent(new Event("mousedown")); t300.value = 150; t300.dispatchEvent(new Event("change"));
    const mot = [...enTexte.querySelectorAll("[style]")].find(x => /chapiteau/.test(x.textContent)), k300 = mot ? parseFloat(vu300(mot).fontSize) / parseFloat(vu300(enTexte).fontSize) : 0;
    verifie(Math.abs(k300 - 1.5) < 0.02, "un passage à une fois et demie la taille du texte (" + k300.toFixed(2) + ", " + enTexte.innerHTML.slice(0, 90) + ")"); finTexte(); await dort300(100);
  } finally { if (enTexte) finTexte(); passeSurvol(false); choisit(null); while (pile.length > n300) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P300, "lettres et lignes : tout annulé, la page est comme avant");
}
// 301. Les ombres et les bordures d'un objet (plus-allure.js, plus-volet.js) : les vignettes, la lumière, d'autres ombres, le dégradé de la bordure, les
// cadres décorés, le second contour, le reflet, et ce qui change au survol.
{
  choisit(null); const P301 = JSON.stringify(P), n301 = pile.length, dort301 = ms => new Promise(f => setTimeout(f, ms)), vu301 = (s, q) => win.getComputedStyle(trouve(s), q);
  const ombres301 = s => { const t = vu301(s).boxShadow; return t === "none" ? [] : t.split(/,(?![^(]*\))/).map(x => x.trim()); }, volet301 = async r => { rubVoulue = r; peint(); await dort301(50); };
  const clic301 = (act, v) => { const b = panneau.querySelector(`[data-act="${act}"]${v != null ? `[data-v="${v}"]` : ""}`); b.click(); }, mis301 = (act, v) => !!panneau.querySelector(`.on[data-act="${act}"][data-v="${v}"]`);
  const coche301 = k => panneau.querySelector(`input[type=checkbox][data-k="${k}"]`).click(), teinte301 = (k, v) => { const i = panneau.querySelector(`input[type=color][data-k="${k}"]`); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  const objet301 = (type, data, c, x) => { choisit(null); ajoute(type, data, 200, 130, { c }); const q = geo(true); delete q.rot; Object.assign(q, { x, y: 40 }); rendu(); valide(); return sel; };
  const chacune301 = async (s, r, l, f) => { const n = pile.length, avant = JSON.stringify(P); for (const k of l) f(k); while (pile.length > n) recule(pile, avenir); verifie(JSON.stringify(P) === avant, l.length + " essais annulés un à un"); if (sel !== s) choisit(trouve(s)); await volet301(r); };      // « Annuler » ne garde que 80 gestes
  try {
    win.scrollTo({ top: 0, behavior: "instant" });
    const F = objet301("forme", {}, { bg: "#281467" }, 20); await volet301("effets");
    const no = Object.keys(Allure.OMBRES).filter(k => k !== "non"), rates = [];
    await chacune301(F, "effets", no, k => { clic301("ombreFaite", k); const l = ombres301(F); if (l.length !== Allure.OMBRES[k][1].length || !mis301("ombreFaite", k)) rates.push(k + " : " + l.join(" | ")); });
    verifie(no.length > 20 && !rates.length, "chaque ombre toute faite se pose et sa vignette se marque (" + (rates.slice(0, 2).join(" ; ") || no.length + " ombres") + ")");
    clic301("ombreFaite", "relief"); clic301("ombreLumiere", 2); const lu = P.el[F].c; verifie(lu.omb.x > 0 && lu.omb.y < 0 && lu.ombs[0].x < 0 && lu.ombs[0].y > 0, "la lumière passe en haut à droite : le côté clair du relief la suit, le sombre s'en va en bas à gauche (" + JSON.stringify([lu.omb.x, lu.omb.y, lu.ombs[0].x, lu.ombs[0].y]) + ")");
    clic301("ombreFaite", "double"); coche301("c.omb.forme"); await dort301(50); verifie(vu301(F).boxShadow === "none" && (vu301(F).filter.match(/drop-shadow/g) || []).length === 2, "deux ombres qui suivent la découpe (" + vu301(F).filter + ")"); coche301("c.omb.forme");
    clic301("ombreAjoute"); verifie(ombres301(F).length === 3 && panneau.querySelectorAll('[data-act="ombreRetire"]').length === 3, "une ombre de plus");
    passeSurvol(true); await volet301("effets"); clic301("ombreFaite", "non"); await dort301(700); const css301 = compile(P.el, P.aj, P.ord, P.sec, P.cop).css, i301 = css301.indexOf(`html:not(.mep-edit) ${F}:hover{`), r301 = i301 < 0 ? "" : css301.slice(i301, css301.indexOf("}", i301));
    verifie(/box-shadow:/.test(r301) && !/[1-9]px/.test((/box-shadow:([^!]*)/.exec(r301) || ["", ""])[1]) && ombres301(F).every(x => /0px 0px 0px 0px/.test(x)), "plus d'ombre sous la souris (" + r301.slice(-160) + ")"); passeSurvol(false); await dort301(700); verifie(ombres301(F).some(x => /[1-9]/.test(x.replace(/rgba?\([^)]*\)/, ""))), "les trois reviennent d'ordinaire");
    await volet301("effets"); { const d = panneau.querySelector('[data-repli="reflet"]'); d.open = true; } pose("c.refl.f", 60); await dort301(40); verifie(/^below/.test(vu301(F).webkitBoxReflect), "un reflet sous l'objet (" + String(vu301(F).webkitBoxReflect).slice(0, 60) + ")"); pose("c.refl.f", "");
    // les bordures
    clic301("ombreFaite", "non"); await volet301("bordure"); const nb = Object.keys(Allure.BORDS).filter(k => k !== "non"), ratesB = [];
    await chacune301(F, "bordure", nb, k => { clic301("bordFait", k); const s = vu301(F), L = ["Top", "Right", "Bottom", "Left"].map(c => parseFloat(s["border" + c + "Width"])); if (!L.some(v => v > 0) || !mis301("bordFait", k)) ratesB.push(k + " : " + L.join(" ")); });
    verifie(nb.length > 18 && !ratesB.length, "chaque bordure toute faite se pose et sa vignette se marque (" + (ratesB.slice(0, 2).join(" ; ") || nb.length + " bordures") + ")");
    { const K = clePartout(), s0 = store.pages[K], th = copie(themeSite() || themeDefaut()), n = pile.length; th.couleurs.find(x => x.id === "c3").v = "#2fa36b"; store.pages[K] = Object.assign({}, s0, { page: Object.assign({}, (s0 || {}).page, { theme: th }) });
      clic301("bordFait", "degrade"); const c1 = P.el[F].c.bd.deg.c1, mise = mis301("bordFait", "degrade"); if (s0) store.pages[K] = s0; else delete store.pages[K]; while (pile.length > n) recule(pile, avenir); if (sel !== F) choisit(trouve(F)); await volet301("bordure");
      verifie(mise && c1 === "var(--mep-c3,#2fa36b)", "sur un site qui a ses couleurs à lui, le dégradé les prend et sa vignette se marque (" + c1 + ", " + mise + ")"); }
    clic301("bordFait", "degrade"); pose("c.rayon", 24); await dort301(50); const a301 = vu301(F, "::after"); bilan.anneau = [a301.backgroundImage.slice(0, 50), a301.paddingTop, a301.webkitMaskComposite || a301.maskComposite, a301.borderTopLeftRadius].join(" / ");
    verifie(/gradient/.test(a301.backgroundImage) && a301.paddingTop === "5px" && a301.borderTopLeftRadius === "24px" && /xor|exclude|source-out/.test((a301.webkitMaskComposite || "") + (a301.maskComposite || "")), "une bordure en dégradé, aux coins ronds : un calque en fait le tour (" + bilan.anneau + ")");
    pose("c.bd.tour", 4); await dort301(40); verifie(/animation:mep-bt 4s/.test(compile(P.el, P.aj, P.ord, P.sec, P.cop).css), "et il peut tourner"); pose("c.bd.tour", "");
    passeSurvol(true); await volet301("bordure"); teinte301("c.bd.c", "#00ff00"); await dort301(700); const s301 = vu301(F, "::after"); verifie(s301.backgroundImage === "none" && s301.backgroundColor === "rgb(0, 255, 0)", "une couleur au survol prend la place du dégradé (" + s301.backgroundImage.slice(0, 40) + " " + s301.backgroundColor + ")"); passeSurvol(false);
    const B = objet301("boite", {}, { bg: "#281467", rayon: 30 }, 240); await volet301("bordure"); clic301("bordFait", "degrade"); let b301 = vu301(B); verifie(b301.overflowX === "visible" && /^inset\(0(px|%)? round 30px\)$/.test(b301.clipPath || b301.webkitClipPath), "une boîte aux coins ronds coupe encore ce qui dépasse, par une découpe (" + [b301.overflowX, b301.clipPath || b301.webkitClipPath].join(", ") + ")");
    await volet301("effets"); clic301("ombreFaite", "portee"); b301 = vu301(B); verifie(b301.overflowX === "hidden" && /svg/.test(b301.borderImageSource), "avec une ombre, le tour est un dessin (" + b301.borderImageSource.slice(0, 30) + ")");
    const img = [...doc.querySelectorAll("img")].map(i => i.getAttribute("src")).find(s => /\.(webp|jpe?g|png)/.test(s)), I3 = objet301("image", { src: img }, { rayon: 20, bd: { e: 5, c: "#ffffff" } }, 460); await volet301("bordure");
    verifie(vu301(I3).overflowX === "hidden" || win.getComputedStyle(trouve(I3).firstElementChild).borderTopLeftRadius === "15px", "une image aux coins ronds garde ses coins dans sa bordure");
    const cadres = Object.keys(CADRES), ratesC = []; clic301("bordFait", "non"); { const d = panneau.querySelector('[data-repli="cadre"]'); d.open = true; }
    await chacune301(I3, "bordure", cadres, k => { clic301("cadreChoisi", k); const q = vu301(I3, "::after"); if (!/svg/.test(q.webkitMaskBoxImageSource || q.webkitMaskBoxImage || "") || q.content === "none") ratesC.push(k + " : " + q.content + " " + String(q.webkitMaskBoxImageSource || q.webkitMaskBoxImage).slice(0, 30)); });
    verifie(cadres.length === 24 && !ratesC.length, "les 24 cadres décorés se dessinent autour d'une image (" + (ratesC.slice(0, 2).join(" ; ") || "tous") + ")");
    { const d = panneau.querySelector('[data-repli="filet"]'); d.open = true; } pose("c.filet.e", 3); await dort301(40); const f301 = vu301(I3); verifie(f301.outlineWidth === "3px" && f301.outlineStyle === "solid", "un second contour (" + [f301.outlineWidth, f301.outlineStyle, f301.outlineOffset].join(" ") + ")");
  } finally { passeSurvol(false); choisit(null); while (pile.length > n301) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P301, "ombres et bordures : tout annulé, la page est comme avant");
}
// 302. Les marges du site, en option (plus-marges.js), et les sections « pleine largeur, avec marge » (plus-place.js) : les deux lignes, ce qui en sort,
// « Ramener », « C'est voulu » ; une section en carte sur ordinateur et sur téléphone ; une section du gabarit dont le contenu rétrécit avec elle.
{
  choisit(null); range(); const P302 = JSON.stringify(P), n302 = pile.length, RG302 = JSON.stringify(RG), dort302 = ms => new Promise(f => setTimeout(f, ms)), vue302 = async v => { document.querySelector(`#appareil [data-v="${v}"]`).click(); await dort302(350); };
  const lignes302 = () => [...voileJalons.querySelectorAll(".marge")].map(m => { const r = m.getBoundingClientRect(); return (r.left + r.width / 2 - frame.getBoundingClientRect().left) / zoom; }), mot302 = () => document.getElementById("mg-note");
  const ton302 = k => panneau.querySelector(`[data-act="${k}"]`).click(), large302 = k => panneau.querySelector(`[data-act="secMarge"][data-v="${k}"]`).click(), cadre302 = e => { const r = e.getBoundingClientRect(); return [r.left, largePage() - r.right].map(v => Math.round(v * 10) / 10); };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); RG.marges = false; RG.avert = true; delete RG.margesQ[version]; gardeRegles(); habilleRegles(); peint(); await dort302(60);
    verifie(!lignes302().length && !Marges.aimants().length, "éteintes, les marges du site ne montrent rien et n'aimantent rien");
    basculeRegles("marges"); await attends(() => lignes302().length === 2, "les deux lignes des marges du site"); const b302 = Marges.bornes(), l302 = lignes302();
    verifie(Math.abs(b302.l - 980) < 0.1 && Math.abs(l302[0] - b302.g) < 1.5 && Math.abs(l302[1] - b302.d) < 1.5 && Marges.aimants().length === 2, "allumées : deux lignes à 980 px l'une de l'autre, qui aimantent (" + l302.map(Math.round) + ")");
    ajoute("texte", { html: "Un texte à poser" }, 300, 40, { c: {} }); const s302 = sel; { const g = geo(true); g.x = Math.round((g.x || 0) + b302.g - 40 - Marges.lecture(trouve(s302)).l); rendu(); valide(); peint(); }
    await attends(() => mot302() && !mot302().hidden, "le mot sur la marge, dans le volet"); verifie(/Dépasse la marge de gauche de (39|40|41) px/.test(mot302().textContent) && voileJalons.querySelectorAll(".marge-sort.g.ici").length === 1, "un texte qui en sort : un trait, et la mesure dans son volet (" + mot302().textContent + ", " + [...voileJalons.querySelectorAll(".marge-sort")].map(m => m.className) + ")");
    { const f302 = doc.createElement("form"); f302.innerHTML = '<input name="nom" style="width:90px"><input class="mepw-miel" style="position:absolute;left:-9999px;width:40px">'; trouve(s302).appendChild(f302); const g302 = Marges.lecture(trouve(s302)).l; f302.remove(); verifie(g302 > -200, "la case cachée d'un formulaire, loin à gauche, ne compte pas (" + Math.round(g302) + ")"); }
    const p302 = pile.length; ton302("margeRamene"); await attends(() => mot302().hidden, "le mot s'en va"); verifie(Math.abs(Marges.lecture(trouve(s302)).l - b302.g) < 1.2 && pile.length === p302 + 1, "« Ramener » le pose sur la ligne, en un geste");
    recule(pile, avenir); if (sel !== s302) choisit(trouve(s302)); await attends(() => mot302() && !mot302().hidden, "le mot revient"); ton302("margeVoulu"); await attends(() => !voileJalons.querySelector(".marge-sort.ici"), "plus de trait pour lui"); verifie(P.el[s302].hm === 1 && /c'est voulu/.test(mot302().textContent), "« C'est voulu » fait taire l'avertissement pour lui");
    basculeRegles("marges"); await attends(() => !lignes302().length, "les lignes s'en vont");
    // une section ajoutée, en carte
    choisit(null); const S302 = ajouteSection(); rubVoulue = "place"; peint(); large302("carte"); const e302 = trouve(S302), c302 = win.getComputedStyle(e302);
    verifie(cadre302(e302).every(v => Math.abs(v - 24) < 0.6) && c302.borderTopLeftRadius === "28px" && c302.marginTop === "24px" && /clip|hidden/.test(c302.overflowX), "une section en carte : 24 px de chaque côté, des coins ronds (" + cadre302(e302) + ", " + c302.borderTopLeftRadius + ", " + c302.overflowX + ")");
    await vue302("m"); await attends(() => appareil === "m" && largePage() < 500, "la vue téléphone"); const m302 = cadre302(trouve(S302)); verifie(m302.every(v => Math.abs(v - 12) < 0.8) && +win.getComputedStyle(trouve(S302)).getPropertyValue("--mep-z") < 1, "sur téléphone, 12 px, et ses objets rétrécissent avec elle (" + m302 + ")"); await vue302("d"); await attends(() => appareil === "d" && largePage() > 1000, "la vue ordinateur");
    // une section du gabarit (sans le texte de tout à l'heure, qui en dépasserait)
    choisit(null); while (pile.length > n302) recule(pile, avenir); await dort302(60); const T302 = [...doc.querySelectorAll("main section")].find(e => sectionDe(e) === e && genre(e, null) === "section" && e.querySelector("h1,h2") && e.offsetWidth > largePage() * 0.9), taille302 = () => parseFloat(win.getComputedStyle(T302.querySelector("h1,h2")).fontSize); choisit(T302); rubVoulue = "place"; peint(); const t302 = taille302();
    large302("milieu"); verifie(T302.offsetWidth === 980 && !Marges.coupe(T302), "une section du site, à la largeur du milieu : rien n'y est coupé (" + T302.offsetWidth + " px, " + JSON.stringify(Marges.coupe(T302)) + ")");
    if (Marges.unite()) { verifie(Math.abs(taille302() / t302 - 980 / Marges.unite()) < 0.01, "ses textes rétrécissent avec elle (" + [t302, taille302()] + ")"); ton302("margeUnite"); verifie(Math.abs(taille302() - t302) < 0.1, "ou gardent leur taille, décoché"); }
    large302("toute"); verifie(Math.abs(T302.offsetWidth - largePage()) < 1.5 && Math.abs(taille302() - t302) < 0.1, "« Toute la largeur » la remet comme avant");
  } finally { Object.assign(RG, JSON.parse(RG302)); gardeRegles(); habilleRegles(); if (appareil !== "d") await vue302("d"); choisit(null); while (pile.length > n302) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P302, "marges du site : tout annulé, la page est comme avant");
}
// 303. Les motifs d'un fond (plus-motifs.js, plus-fonds.js) : la galerie, chaque dessin posé et vraiment peint, un symbole semé, l'inclinaison, les couleurs
// du thème, et les textures posées par-dessus une image, ou devant la vidéo qui couvre une section.
{
  choisit(null); range(); const P303 = JSON.stringify(P), n303 = pile.length, dort303 = ms => new Promise(f => setTimeout(f, ms)), fond303 = (s, q) => win.getComputedStyle(trouve(s), q), replis303 = REPLIS.motifs;
  const clic303 = (act, v) => { const b = panneau.querySelector(`[data-act="${act}"]${v != null ? `[data-v="${v}"]` : ""}`); if (!b) throw new Error("pas de bouton « " + act + " " + v + " » pour " + sel); b.click(); }, rang303 = nom => Fonds.PLAT.findIndex(x => x[0] === nom), volet303 = async () => { rubVoulue = "fond"; peint(); await dort303(60); };
  const objet303 = (type, data, w, h, x) => { choisit(null); ajoute(type, data, w, h, { c: {} }); const q = geo(true); delete q.rot; Object.assign(q, { x, y: 40 }); rendu(); valide(); return sel; };
  // le dessin d'une couche, peint pour de vrai : combien de teintes différentes y trouve-t-on ?
  const peint303 = async css => { const u = /url\("(data:image\/svg[^"]+)"\)/.exec(css); if (!u) return 0; const im = new Image(); im.src = u[1]; await im.decode(); const T = document.createElement("canvas"); T.width = 160; T.height = 110; const x = T.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0, im.naturalWidth || 160, im.naturalHeight || 110);
    const d = x.getImageData(0, 0, Math.min(160, im.naturalWidth || 160), Math.min(110, im.naturalHeight || 110)).data, t = new Set(); for (let i = 0; i < d.length; i += 4) t.add([d[i] >> 4, d[i + 1] >> 4, d[i + 2] >> 4, d[i + 3] >> 4].join()); return t.size; };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); REPLIS.motifs = false;
    const F = objet303("forme", {}, 200, 130, 20); await volet303(); const g303 = () => panneau.querySelector('[data-galerie="motifs"]');
    verifie(g303() && !g303().firstElementChild, "repliée, la galerie des motifs ne dessine rien"); g303().closest("details").querySelector("summary").click(); await attends(() => g303() && g303().querySelectorAll("button").length === Fonds.PLAT.length, "la galerie des motifs se remplit");
    verifie(Fonds.PLAT.length > 80 && [...g303().querySelectorAll("button b")].every(b => /url\(/.test(b.style.background || b.style.backgroundImage)), "dépliée, ses " + Fonds.PLAT.length + " vignettes sont dessinées");
    const rates = []; for (let i = 0; i < Fonds.PLAT.length; i++) { const n = pile.length; clic303("motifPose", i); const t = P.el[F].c.tex; let k = 0; try { k = await peint303(fond303(F).backgroundImage); } catch (e) { k = -1; } if (t.length !== 1 || k < 2) rates.push(Fonds.PLAT[i][0] + " : " + k); while (pile.length > n) recule(pile, avenir); if (sel !== F) choisit(trouve(F)); if (!panneau.querySelector('[data-act="motifPose"]')) await volet303(); }
    verifie(!rates.length, "chaque motif se pose, et se peint pour de vrai (" + (rates.slice(0, 4).join(" ; ") || Fonds.PLAT.length + " motifs") + ")");
    clic303("motifPose", rang303("Pois")); clic303("motifForme", "symbole"); P.el[F].c.tex[0].sy = "maison"; rendu(); valide(); peint(); await dort303(40); verifie(/stroke-width/.test(decodeURIComponent(fond303(F).backgroundImage)) && await peint303(fond303(F).backgroundImage) > 1, "un symbole de l'appli, semé");
    clic303("texTout"); clic303("motifPose", rang303("Losanges")); pose("c.tex.0.a", 30); await dort303(40); verifie(fond303(F).backgroundSize === "100% 100%" && /rotate\(30\)/.test(decodeURIComponent(fond303(F).backgroundImage)) && await peint303(fond303(F).backgroundImage) > 1, "incliné de 30°");
    panneau.querySelector('.texture i.liee[data-k="c.tex.0.c"]').click(); await dort303(40); const c303 = String(P.el[F].c.tex[0].c), id303 = (/^var\(--mep-(c\d+)/.exec(c303) || [])[1];
    if (id303) { const K = clePartout(), s0 = store.pages[K] && copie(store.pages[K]); changeTheme(t => { t.couleurs.find(x => x.id === id303).v = "#12ab34"; }); await dort303(80); const vu = decodeURIComponent(fond303(F).backgroundImage); if (s0) store.pages[K] = s0; else delete store.pages[K]; rendu(); verifie(/12ab34/i.test(vu), "une couleur du thème : le motif change avec elle"); } else verifie(false, "la pastille lie le motif au thème (" + c303 + ")");
    clic303("motifInverse"); await dort303(40); verifie(P.el[F].c.tex[0].cf === c303 || P.el[F].c.tex[0].cf === P.el[F].c.tex[0].c2 || !!P.el[F].c.tex[0].cf, "le motif et son fond, inversés (" + P.el[F].c.tex[0].cf + ")");
    // par-dessus une image
    const im303 = [...doc.querySelectorAll("img")].map(i => i.getAttribute("src")).find(s => /\.(webp|jpe?g|png)/.test(s)), I = objet303("image", { src: im303 }, 240, 160, 260); await volet303(); clic303("motifPose", rang303("Filet"));
    const a303 = fond303(I, "::before"); verifie(P.el[I].c.texd && /svg/.test(a303.backgroundImage) && a303.pointerEvents === "none" && a303.position === "absolute", "sur une image, le motif se pose par-dessus elle (" + [P.el[I].c.texd, a303.position, a303.backgroundImage.slice(0, 20)].join(", ") + ")");
    clic303("texTout"); await dort303(30); verifie(!P.el[I] || !(P.el[I].c || {}).texd, "retiré, il n'en reste rien");
    // une section que couvre une vidéo ou une image du gabarit
    const S = [...doc.querySelectorAll("main section")].find(e => { if (sectionDe(e) !== e) return false; choisit(e); const k = Fonds.couvert(); return k && k[1]; });
    if (S) { await volet303(); const s = sel; verifie(/couvre toute cette section/.test(panneau.textContent), "une section couverte par une vidéo le dit"); clic303("texFond"); await dort303(60); const q = P.el[sel].c.texq === "b" ? "::before" : "::after"; verifie(sel !== s && /svg/.test(fond303(sel, P.el[sel].c.texd ? q : null).backgroundImage), "un motif devant la vidéo, derrière les textes (" + sel + ")"); }
  } finally { REPLIS.motifs = replis303; choisit(null); while (pile.length > n303) recule(pile, avenir); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P303, "motifs : tout annulé, la page est comme avant");
}
// 304. Les filtres et les retouches (plus-effets.js, plus-filtres.js) : chacun peint vraiment quelque chose, les vignettes se montrent sur l'image de
// l'objet, un filtre prend la place du précédent sans toucher au reste, la force de l'ensemble, le survol, « Avant ».
{
  choisit(null); range(); const P304 = JSON.stringify(P), n304 = pile.length, dort304 = ms => new Promise(f => setTimeout(f, ms)), replis304 = [REPLIS.filtres, REPLIS.retouches], defile304 = win.scrollY;
  const q304 = s => panneau.querySelector(s), tous304 = s => [...panneau.querySelectorAll(s)], clic304 = (act, v) => { const b = q304(`[data-act="${act}"]${v != null ? `[data-v="${v}"]` : ""}`); if (!b) throw new Error("pas de bouton « " + act + " " + v + " » pour " + sel); b.click(); }, rang304 = nom => Filtres.PLAT.findIndex(x => x[0] === nom);
  const famille304 = (g, f) => { const b = q304(`[data-gal="${g}"][data-fam="${f}"]`); if (!b) throw new Error("pas de famille « " + f + " »"); b.click(); }, volet304 = async () => { rubVoulue = "effets"; peint(); await dort304(80); }, filtre304 = s => { const c = win.getComputedStyle(trouve(s || sel)); return c.filter || c.webkitFilter; }, chaine304 = () => ((P.el[sel] || {}).c || {}).fx || [];
  const objet304 = (type, data, w, h, x) => { choisit(null); ajoute(type, data, w, h, { c: {} }); const q = geo(true); delete q.rot; Object.assign(q, { x, y: 40 }); rendu(); valide(); return sel; };
  // un filtre, peint pour de vrai sur une petite scène (un ciel, un rond, un mot, du vide autour) : combien de points de l'image change-t-il ?
  const peint304 = async f => { const W = 150, H = 100, im = new Image(), dessin = `<linearGradient id="a" x2="1" y2="1"><stop stop-color="#27408b"/><stop offset=".6" stop-color="#e0707a"/><stop offset="1" stop-color="#ffe08a"/></linearGradient>`;
    im.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${dessin}${f ? f.svg : ""}</defs><g${f ? ` filter="url(#${f.id})"` : ""}><rect x="20" y="15" width="110" height="70" fill="url(#a)"/><circle cx="50" cy="45" r="16" fill="#e8f0d0"/><rect x="80" y="30" width="34" height="8" fill="#101018"/></g></svg>`);
    await im.decode(); const T = document.createElement("canvas"); T.width = W; T.height = H; const x = T.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); return x.getImageData(0, 0, W, H).data; };
  const change304 = (a, b) => { let n = 0, plein = 0; for (let i = 0; i < a.length; i += 4) { if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 12) n++; if (b[i + 3] > 20) plein++; } return [n, plein]; };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); const nu304 = await peint304(null), rates = [], fxr304 = [110, 70]; let N = 0;
    const essaie304 = async (nom, fx) => { N++; let n = -1, p = 0; try { const f = filtreChaine({ fx, fxr: fxr304 }); [n, p] = change304(nu304, await peint304(f)); } catch (e) { n = e.message; } if (!(n > 150 && p > 1500)) rates.push(nom + " : " + n + ", " + p); };
    for (const [nom, fx] of Filtres.PLAT) await essaie304(nom, couleursPret(fx, false)); verifie(N > 70 && !rates.length, "chaque filtre tout fait se voit (" + (rates.slice(0, 4).join(" ; ") || N + " filtres") + ")");
    rates.length = N = 0; for (const t of Object.keys(EFFETS)) { const x = { t, deb: !!(EFFETS[t].texte || {}).deb }; (EFFETS[t].coul || []).forEach(c => { if (c[2]) x[c[0]] = couleursPret({ c: c[2] }, false).c; }); if (t === "chaleur") x.te = 60; if (t === "tons") x.no = 40; await essaie304(t, [x]); }
    verifie(N > 24 && !rates.length, "chaque retouche nouvelle aussi (" + (rates.slice(0, 4).join(" ; ") || N + " retouches") + ")");
    // sur une image
    REPLIS.filtres = false; REPLIS.retouches = false; const im304 = [...doc.querySelectorAll("img")].map(i => i.getAttribute("src")).find(s => /\.(webp|jpe?g|png)/.test(s)), I = objet304("image", { src: im304 }, 240, 160, 20); await volet304();
    verifie(q304('[data-galerie="fx-fx"]') && !q304('[data-galerie="fx-fx"]').firstElementChild, "repliée, la galerie des filtres ne dessine rien"); q304('[data-repli="filtres"] summary').click(); q304('[data-repli="retouches"] summary').click();
    await attends(() => tous304('[data-act="fxPreset"]').length > 5 && tous304('[data-act="fxAjoute"]').length > 5, "les deux galeries se remplissent"); await attends(() => /data:image\/(jpeg|png)/.test(q304('[data-galerie="fx-fx"]').style.getPropertyValue("--vue")), "les vignettes montrent l'image de l'objet");
    const sans304 = []; for (const f of Object.keys(Filtres.LISTE)) { famille304("fx", f); await dort304(10); if (tous304('[data-act="fxPreset"]').length !== Filtres.LISTE[f].length + 1 || tous304('[data-act="fxPreset"]:not([data-v="non"]) .fx-v').some(i => !/url\(/.test(getComputedStyle(i).filter || getComputedStyle(i).webkitFilter))) sans304.push(f); } verifie(!sans304.length, "chaque famille montre ses filtres (" + (sans304.join(", ") || Object.keys(Filtres.LISTE).length + " familles") + ")");
    famille304("plus", "Simples"); clic304("fxAjoute", "grain"); famille304("fx", "Noir et blanc"); let n = pile.length; clic304("fxPreset", rang304("Noir et blanc granuleux")); verifie(chaine304().map(x => x.t).join() === "grain,gris,con,argentique" && /url\(/.test(filtre304()) && pile.length === n + 1, "un filtre se pose d'un clic, à côté de ce qui était ajouté à la main (" + chaine304().map(x => x.t).join() + ")");
    famille304("fx", "Deux couleurs"); clic304("fxPreset", rang304("Lavande")); verifie(chaine304().map(x => x.t).join() === "grain,duo" && q304(`[data-act="fxPreset"][data-v="${rang304("Lavande")}"]`).classList.contains("on"), "un autre prend sa place, et se marque");
    const defs304 = () => { const m = /#(mep-fx[\w-]+)/.exec(filtre304()), e = m && doc.getElementById(m[1]); return e ? e.outerHTML : ""; }; pose("c.fxf", 40); await dort304(40); verifie(/k2="0\.4"/.test(defs304()), "la force de l'ensemble, à 40 %");
    const avec304 = filtre304(), a304 = q304('[data-act="fxAvant"]'), j304 = JSON.stringify(P); a304.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); const sous304 = filtre304(); a304.dispatchEvent(new PointerEvent("pointerup", { bubbles: true })); verifie(!/url/.test(sous304) && filtre304() === avec304 && JSON.stringify(P) === j304, "« Avant » montre l'objet sans ses retouches, puis les rend (" + sous304 + ")");
    pose("c.sv.fxs", "avec"); await dort304(40); const css304 = compile(P.el, P.aj, P.ord, P.sec, P.cop).css; verifie(!/url/.test(filtre304()) && /:hover\{[^}]*filter:url\(#mep-fx/.test(css304), "« elles n'arrivent qu'au survol »"); pose("c.sv.fxs", "sans"); await dort304(40); verifie(/url/.test(filtre304()) && /:hover\{[^}]*filter:none/.test(compile(P.el, P.aj, P.ord, P.sec, P.cop).css), "« elles s'enlèvent au survol »");
    clic304("fxTout"); famille304("plus", "Dessin et imprimerie"); clic304("fxAjoute", "trame"); const t304 = Object.assign({}, chaine304()[0]); clic304("fxEchange"); verifie(chaine304()[0].c === t304.c2 && chaine304()[0].c2 === t304.c, "les deux couleurs d'une trame s'échangent"); verifie(Math.abs((P.el[I].c.fxr || [])[0] - trouve(I).offsetWidth) < 3, "la taille de l'objet est notée pour ses points"); geo(true).w = 150; rendu(); valide(); await dort304(40); verifie(Math.abs(P.el[I].c.fxr[0] - 150) < 3, "et suit quand il rapetisse (" + P.el[I].c.fxr + ")");
    clic304("fxTout"); verifie(!["fx", "fxf", "fxr", "fxau"].some(k => k in ((P.el[I] || {}).c || {})) && !(((P.el[I] || {}).c || {}).sv || {}).fxs, "« Retirer toute la chaîne » n'en laisse rien");
    // sur des lettres, et une couleur du thème
    const T304 = objet304("texte", { html: "Un cirque" }, 260, 60, 300); await volet304(); await attends(() => tous304('[data-act="fxPreset"] .fx-aa').length > 5, "sur un texte, les vignettes montrent ses lettres"); famille304("fx", "Lettres et formes"); clic304("fxPreset", rang304("Lettres qui sautent")); verifie(chaine304().length === 2 && chaine304().every(x => x.deb), "sur des lettres, l'effet déborde d'emblée");
    clic304("fxPreset", rang304("Halo")); const p304 = q304('.texture i.liee[data-k="c.fx.0.c"]'); if (p304) p304.click(); await dort304(40); const c304 = String(chaine304()[0].c), id304 = (/^var\(--mep-(c\d+)/.exec(c304) || [])[1];
    if (id304) { const K = clePartout(), s0 = store.pages[K] && copie(store.pages[K]), teinte = () => (((doc.getElementById((/#(mep-fx[\w-]+)/.exec(filtre304()) || [])[1]) || {}).innerHTML || "").match(/0 0 0 0 0\.071\s+0 0 0 0 0\.671\s+0 0 0 0 0\.204/) || [])[0]; changeTheme(t => { t.couleurs.find(x => x.id === id304).v = "#12ab34"; }); await dort304(80); const vu = teinte(); if (s0) store.pages[K] = s0; else delete store.pages[K]; rendu(); verifie(!!vu, "le halo suit la couleur du thème (" + vu + ")"); } else verifie(false, "le halo prend la couleur 3 du thème (" + c304 + ")");
    clic304("fxPreset", "non"); verifie(!chaine304().length, "« Aucun » retire le filtre");
    // une section : son fond seul
    const S = [...doc.querySelectorAll("main section")].find(e => sectionDe(e) === e && e.textContent.trim()); if (S) { choisit(S); await volet304(); await attends(() => tous304('[data-act="fxPreset"]').length > 5, "sur une section aussi"); famille304("fx", "Photo"); clic304("fxPreset", rang304("Projecteurs")); verifie(chaine304().length === 3 && (P.el[sel].c.fxo === "fond" || !cibleFx().boite || cibleFx().q == null), "sur une section, le filtre se pose sur son fond, pas sur ses textes"); }
  } finally { [REPLIS.filtres, REPLIS.retouches] = replis304; Filtres.avant(false); choisit(null); while (pile.length > n304) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile304, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P304, "filtres : tout annulé, la page est comme avant");
}
// 305. Images, vidéos, boutons et liens, de plus (plus-medias.js, plus-vivant.js, plus-medias-volet.js) : les allures d'image, la légende, la seconde
// image, le mouvement dans le cadre, le symbole d'un bouton, la couleur qui arrive d'un côté, ce qu'un clic fait, les boutons d'une vidéo.
{
  choisit(null); range(); const P305 = JSON.stringify(P), n305 = pile.length, dort305 = ms => new Promise(f => setTimeout(f, ms)), K305 = ["im-allures", "im-survol", "im-mouv", "im-leg", "im-tel", "vd-temps", "vd-quand", "vd-boutons", "bt-sym", "bt-clic", "bt-remp"], replis305 = K305.map(k => REPLIS[k]), defile305 = win.scrollY;
  const q305 = s => panneau.querySelector(s), un305 = s => { const b = q305(s); if (!b) throw new Error("introuvable dans le volet : " + s + " (" + sel + ")"); return b; }, clic305 = (act, v) => un305(`[data-act="${act}"]${v != null ? `[data-v="${v}"]` : ""}`).click(), met305 = (s, v) => { const b = un305(s); b.value = v; b.dispatchEvent(new Event("input", { bubbles: true })); b.dispatchEvent(new Event("change", { bubbles: true })); };
  const objet305 = async (type, data, w, h, x, c) => { choisit(null); ajoute(type, data, w, h, { c: c || {} }); const q = geo(true); delete q.rot; Object.assign(q, { x, y: 40 }); rendu(); valide(); rubVoulue = "contenu"; peint(); await dort305(60); return sel; }, regle305 = (k, v) => { ecrire(k, v); rendu(); valide(); peint(); }, css305 = () => compile(P.el, P.aj, P.ord, P.sec, P.cop).css, st305 = (s, p) => win.getComputedStyle(typeof s === "string" ? trouve(sel).querySelector(s) : s, p || null);
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); K305.forEach(k => { REPLIS[k] = true; }); const im305 = [...new Set([...doc.querySelectorAll("img")].map(i => i.getAttribute("src")).filter(s => /\.(webp|jpe?g|png)/.test(s)))];
    // une image
    const I = await objet305("image", { src: im305[0] }, 260, 180, 20), al305 = [...panneau.querySelectorAll('[data-act="allureImage"]')].map(b => b.dataset.v), rates305 = []; for (const k of al305) { clic305("allureImage", k); await dort305(5); const on = [...panneau.querySelectorAll('[data-act="allureImage"].on')].map(b => b.dataset.v).join(); if (on !== (k === "non" ? "" : k)) rates305.push(k + " → " + on); } verifie(al305.length > 20 && !rates305.length, "chaque allure d'image se pose et se reconnaît (" + (rates305.join(", ") || al305.length + " allures") + ")");
    clic305("allureImage", "polaroid"); verifie(P.el[I].c.bd.eb === 46 && geo(true).rot === -3, "un polaroid : son bord, son angle"); clic305("allureImage", "non"); verifie(!P.el[I].c.bd && !P.el[I].c.omb && !geo(true).rot, "« Simple » l'enlève");
    met305('[data-k="a.lgt"]', "Photo : <une amie>"); await dort305(40); const leg305 = () => trouve(sel).querySelector(".mepp-leg"), boite305 = e => e.getBoundingClientRect(); verifie(leg305() && leg305().textContent === "Photo : <une amie>", "la légende s'écrit telle quelle"); const bas305 = boite305(leg305()).bottom - boite305(trouve(sel)).bottom; met305('[data-k="c.lg.ou"]', "sous"); await dort305(40); verifie(Math.abs(bas305) < 2 && Math.abs(boite305(leg305()).top - boite305(trouve(sel)).bottom) < 2, "sur le bas de l'image, puis dessous (" + Math.round(bas305) + ")");
    ecrire("c.im2.src", im305[1] || im305[0]); rendu(); valide(); peint(); await dort305(40); const deux305 = trouve(sel).querySelector(".mepp-2"); verifie(!!deux305 && st305(deux305).opacity === "0", "la seconde image attend, invisible"); met305('[data-k="c.im2.t"]', "rond"); await dort305(30); verifie(/circle\(0/.test(st305(trouve(sel).querySelector(".mepp-2")).clipPath), "elle s'ouvrira en rond"); pose("c.sv.zo", 115); verifie(/:hover img:not\(\.mepp-2\)\{scale:1\.15/.test(css305()), "l'image grossit dans son cadre au survol");
    met305('[data-k="c.kb.t"]', "derive"); await dort305(30); verifie(/@keyframes mep-kb-/.test(css305()) && !/:hover img:not\(\.mepp-2\)\{scale/.test(css305()), "elle dérive toute seule, et ne grossit plus en plus"); clic305("imBouge"); await dort305(60); const bouge305 = trouve(sel).querySelector("img").getAnimations().length, calme305 = win.matchMedia("(prefers-reduced-motion:reduce)").matches; clic305("imBouge"); verifie(calme305 || bouge305 === 1, "« Voir ici » la fait bouger dans l'éditeur (" + bouge305 + (calme305 ? ", moins de mouvement demandé" : "") + ")");
    // une image du site
    const E305 = [...doc.querySelectorAll("main img")].find(e => e.offsetWidth > 150 && e.complete && e.naturalWidth && !e.closest("mep-a") && !mediaDeFond(e) && trouve(selecteur(e)) === e); if (E305) { choisit(E305); rubVoulue = "contenu"; peint(); ecrire("c.im2.src", im305[0]); rendu(); valide(); peint(); await dort305(80); const x = E305.nextElementSibling, a = boite305(E305), b = x && boite305(x); verifie(x && x.tagName === "MEP-I2" && Math.abs(a.left - b.left) < 2 && Math.abs(a.top - b.top) < 2 && Math.abs(a.width - b.width) < 3, "sur une image du site, la seconde se pose juste dessus"); ecrire("c.im2", undefined); rendu(); valide(); peint(); await dort305(40); verifie(!doc.querySelector("mep-i2"), "et s'en va avec son réglage"); }
    // un bouton
    const B = await objet305("bouton", { html: "Réserver", href: "#" }, 220, 56, 320, { bg: "#9781ff", color: "#0b0a10" }); regle305("c.ic.n", "billet"); await dort305(30); const av305 = st305("a", "::before"); verifie(parseFloat(av305.width) > 10 && /url\(/.test(av305.maskImage || av305.webkitMaskImage), "un symbole dans le bouton, avant le texte (" + av305.width + ")"); clic305("icOu", "d"); await dort305(30); verifie(parseFloat(st305("a", "::after").width) > 10 && !(parseFloat(st305("a", "::before").width) > 10), "puis après"); clic305("icOu", "seul"); await dort305(30); verifie(P.el[B].c.ic.px > 5 && trouve(B).textContent.trim() === "Réserver", "seul : le mot reste dans la page pour qui ne voit pas l'écran"); clic305("icOu", "g");
    regle305("c.sv.bg", "#281467"); met305('[data-k="c.sv.bgt"]', "gauche"); await dort305(30); verifie(st305(trouve(B)).backgroundSize === "0% 100%" && /:hover\{background-size:100% 100%/.test(css305()), "la couleur du survol arrive de la gauche (" + st305(trouve(B)).backgroundSize + ")"); met305("[data-enfonce]", "2,98,"); verifie(/:active\{transform:translateY\(2px\) scale\(0\.98\)/.test(css305()), "il s'enfonce pendant le clic");
    met305("[data-lk-t]", "mail"); await dort305(20); met305('[data-lk="a"]', "contact@exemple.ch"); met305('[data-lk="o"]', "Une question & deux"); verifie(ajout().data.href === "mailto:contact@exemple.ch?subject=Une%20question%20%26%20deux", "un clic écrit un mail (" + ajout().data.href + ")"); const faux305 = Medias.ACTES.filter(([t]) => t !== "adresse" && Medias.lisLien(Medias.ecritLien({ t, n: "079 123 45 67", v: "a b", a: "a@b.ch" })).t !== t).map(x => x[0]); verifie(!faux305.length, "les 15 gestes s'écrivent et se relisent (" + (faux305.join() || Medias.ACTES.length) + ")");
    met305("[data-lk-t]", "copie"); await dort305(20); met305('[data-lk="v"]', "IBAN « é »"); let copie305 = ""; const H = doc.documentElement, avait = H.classList.contains("mep-edit"); Object.defineProperty(win.navigator, "clipboard", { configurable: true, value: { writeText: t => { copie305 = t; return Promise.resolve(); } } }); H.classList.remove("mep-edit"); try { trouve(B).querySelector("a").click(); await dort305(60); } finally { if (avait) H.classList.add("mep-edit"); delete win.navigator.clipboard; } const bulle305 = doc.querySelector('mep-p[role="status"]'); verifie(copie305 === "IBAN « é »" && bulle305 && bulle305.textContent === "Copié", "sur le site, le clic copie le texte et le dit (" + copie305 + ")"); if (bulle305) bulle305.remove();
    // une vidéo
    const src305 = [...doc.querySelectorAll("video")].map(v => v.getAttribute("src") || (v.querySelector("source") || { getAttribute: () => "" }).getAttribute("src")).find(Boolean) || "../videos/11062b_9031f0ce7e144b5594038c613aebc40c.mp4"; { const V = await objet305("film", { source: "fichier", src: src305, commandes: false, fit: "cover" }, 320, 200, 620); pose("c.vd.vit", 150); met305('[data-k="c.vd.q"]', "clic"); met305('[data-k="c.vd.bj.f"]', "rond"); met305('[data-k="c.vd.bs.ou"]', "bd"); await dort305(80); const v = trouve(V).querySelector("video"); verifie(v.playbackRate === 1.5 && v.paused, "une vidéo une fois et demie plus vite, qui attend dans l'éditeur (" + v.playbackRate + ")"); verifie(st305(".mepp-jouer").borderRadius !== "0px" && Math.round(boite305(trouve(V).querySelector(".mepp-son")).right) < boite305(trouve(V)).right, "ses boutons de lecture et du son sont posés dessus"); }
  } finally { K305.forEach((k, i) => { REPLIS[k] = replis305[i]; }); Medias.bouge(false); choisit(null); while (pile.length > n305) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile305, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P305 && !doc.querySelector("mep-i2,.mepp-cadre,.mepp-jouer"), "images, boutons, vidéos : tout annulé, la page est comme avant");
}

// 306. Place et affichage, de plus (plus-espace.js, plus-vivant.js) : en volume, les proportions, les tailles limites, quand un objet se montre
// (jugé à l'heure de Genève), le curseur dessiné ; ce que le visiteur voit ou non.
{
  choisit(null); range(); const P306 = JSON.stringify(P), n306 = pile.length, dort306 = ms => new Promise(f => setTimeout(f, ms)), K306 = ["esp-3d", "esp-taille", "esp-quand"], replis306 = K306.map(k => REPLIS[k]), defile306 = win.scrollY;
  const un306 = s => { const b = panneau.querySelector(s); if (!b) throw new Error("introuvable dans le volet : " + s + " (" + sel + ")"); return b; }, clic306 = (act, v) => un306(`[data-act="${act}"]${v != null ? `[data-v="${v}"]` : ""}`).click(), met306 = (s, v) => { const b = un306(s); b.value = v; b.dispatchEvent(new Event("input", { bubbles: true })); b.dispatchEvent(new Event("change", { bubbles: true })); };
  const css306 = () => compile(P.el, P.aj, P.ord, P.sec, P.cop).css, st306 = e => win.getComputedStyle(e);
  const objet306 = async (type, data, w, h, x, rub) => { choisit(null); ajoute(type, data, w, h, { c: {} }); const q = geo(true); delete q.rot; Object.assign(q, { x, y: 40 }); rendu(); valide(); rubVoulue = rub; peint(); await dort306(60); return sel; };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); K306.forEach(k => { REPLIS[k] = true; }); const im306 = [...doc.querySelectorAll("img")].map(i => i.getAttribute("src")).find(s => /\.(webp|jpe?g|png)/.test(s));
    // en volume
    const I = await objet306("image", { src: im306 }, 260, 180, 20, "place"), po306 = [...panneau.querySelectorAll('[data-act="pose3d"]')].map(b => b.dataset.v), rates306 = [];
    for (const k of po306) { clic306("pose3d", k); await dort306(5); const on = [...panneau.querySelectorAll('[data-act="pose3d"].on')].map(b => b.dataset.v).join(), t = st306(trouve(I)).transform; if (on !== (k === "non" ? "" : k) || (t === "none") !== (k === "non")) rates306.push(k + " " + on + " " + t.slice(0, 20)); }
    verifie(po306.length === 12 && !rates306.length, "12 poses en 3D, chacune se pose et se reconnaît (ratées : " + rates306.join(", ") + ")");
    clic306("pose3d", "livreg"); await dort306(30); const l306 = trouve(I).getBoundingClientRect(); verifie(l306.width < 250 && /matrix3d/.test(st306(trouve(I)).transform), "tourné, il paraît plus étroit (" + Math.round(l306.width) + ")"); verifie((P.el[I].m || { r3y: 42 }).r3y === 42, "le téléphone suit");
    met306('[data-k="c.sv.r3"]', "droit"); await dort306(30); verifie(/:hover,[^{]*\.mepp-tenu\{transform:perspective\(700px\)[^}]*rotateY\(0deg\)/.test(css306()), "au survol, il se redresse"); clic306("pose3d", "non");
    for (const [v, r] of [["1", 1], ["1.7778", 16 / 9], ["0.5625", 9 / 16]]) { clic306("rapport", v); await dort306(20); const e = trouve(I); verifie(e.offsetWidth === 260 && Math.abs(e.offsetWidth / e.offsetHeight - r) < 0.01, "proportions " + v + " (" + e.offsetWidth + " × " + e.offsetHeight + ")"); }
    // quand il se montre
    const T = await objet306("texte", { html: "Complet ce soir" }, 260, 40, 300, "affichage"); met306("[data-qd=de]", "2090-03-01T18:00"); await dort306(20); verifie((P.el[T].c.qd || {}).de === "2090-03-01T18:00" && !!P.el[T].c.qd.tz && /ne le voit pas/.test(un306(".esp-etat").textContent), "à partir d'une date : noté, et le volet le dit (" + un306(".esp-etat").textContent + ")");
    clic306("qdJour", "5"); await dort306(20); met306("[data-qd=h1]", "20:00"); met306("[data-qd=lg]", "français, Deutsch"); verifie(JSON.stringify([P.el[T].c.qd.j, P.el[T].c.qd.h1, P.el[T].c.qd.lg]) === '["5","20:00","fr de"]', "un jour, une heure, des langues (" + JSON.stringify(P.el[T].c.qd) + ")");
    const Z = { tz: "Europe/Zurich" }, juge306 = (q, d) => mepPlusQuand(Object.assign({}, Z, q), new Date(d), {}); verifie(!juge306({ de: "2027-03-01T18:00" }, "2027-03-01T16:59:00Z") && juge306({ de: "2027-03-01T18:00" }, "2027-03-01T17:00:00Z") && juge306({ de: "2027-07-01T18:00" }, "2027-07-01T16:00:00Z") && juge306({ h1: "22:00", h2: "02:00", j: "5" }, "2027-03-06T00:30:00Z") && !juge306({ h1: "22:00", h2: "02:00", j: "5" }, "2027-03-05T00:30:00Z"), "les dates se jugent à l'heure de Genève, hiver comme été, et une nuit passe minuit");
    clic306("qdVide"); await dort306(20); verifie(!P.el[T].c.qd, "« Toujours le montrer »"); ecrire("c.qd.de", "2090-01-01T00:00"); rendu(); valide();
    const V = await objet306("texte", { html: "Bienvenue" }, 200, 40, 600, "affichage"); ecrire("c.qd.de", "2020-01-01T00:00"); rendu(); valide(); await dort306(30);
    verifie([T, V].every(s => !trouve(s).classList.contains("mepp-cache")), "dans l'éditeur, tout se voit"); { const H = doc.documentElement, avait = H.classList.contains("mep-edit"); H.classList.remove("mep-edit"); rendu(); await dort306(40); const r = [T, V].map(s => st306(trouve(s)).display); if (avait) H.classList.add("mep-edit"); rendu(); await dort306(30); verifie(r[0] === "none" && r[1] !== "none", "le visiteur voit l'un, pas l'autre (" + r + ")"); verifie(st306(trouve(T)).display !== "none", "de retour dans l'éditeur, les deux"); }
    // le curseur
    choisit(trouve(V)); ecrire("c.dcur.n", "etoile"); rendu(); valide(); const cu306 = curseurDessine(P.el[V].c.dcur), im = new Image(); im.src = /url\("([^"]*)"\)/.exec(cu306)[1]; await im.decode().catch(() => 0); verifie(im.width === 32 && css306().includes("cursor:url("), "un curseur dessiné (" + im.width + ")");
  } finally { K306.forEach((k, i) => { REPLIS[k] = replis306[i]; }); choisit(null); while (pile.length > n306) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile306, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P306, "place et affichage : tout annulé, la page est comme avant");
}

// 307. Les lettres posées une à une (plus-courbe.js, plus-courbe-volet.js) : les courbes, les lettres un peu folles, chaque lettre à la main
{
  choisit(null); range(); const P307 = JSON.stringify(P), n307 = pile.length, dort307 = ms => new Promise(f => setTimeout(f, ms)), K307 = ["courbe", "folles", "lettre1"], replis307 = K307.map(k => REPLIS[k]), defile307 = win.scrollY;
  const un307 = s => { const b = panneau.querySelector(s); if (!b) throw new Error("introuvable dans le volet : " + s + " (" + sel + ")"); return b; }, clic307 = (act, v, plus) => un307(`[data-act="${act}"]${v != null ? `[data-v="${v}"]` : ""}`).dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, shiftKey: !!plus })), met307 = (k, v) => { const b = un307(`[data-k="${k}"][type=number]`); b.value = v; b.dispatchEvent(new Event("input", { bubbles: true })); b.dispatchEvent(new Event("change", { bubbles: true })); };
  const ll307 = () => [...trouve(sel).querySelectorAll("mep-ll[data-i]")], boites307 = () => ll307().map(n => { const r = n.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); K307.forEach(k => { REPLIS[k] = true; }); ajoute("texte", { html: "Compagnie <b>Origami</b>" }, 560, 60, { c: { align: "center" } }); const q307 = geo(true); delete q307.rot; Object.assign(q307, { x: 0, y: 200, fs: 44 }); rendu(); valide(); rubVoulue = "contenu"; peint(); await dort307(80);
    const html307 = trouve(sel).innerHTML, haut307 = trouve(sel).offsetHeight, ids307 = [...panneau.querySelectorAll('[data-act="courbe"]')].map(b => b.dataset.v), rates307 = [];
    for (const k of ids307) { clic307("courbe", k); await dort307(10); const on = [...panneau.querySelectorAll('[data-act="courbe"].on')].map(b => b.dataset.v).join(), n = ll307(); if (k === "non" ? n.length || (P.el[sel].c || {}).cb : on !== k || n.length !== 16 || n.filter(x => x.style.transform).length < 10 || trouve(sel).offsetHeight !== haut307) rates307.push(k + " " + on + " " + n.length + " " + trouve(sel).offsetHeight); }
    verifie(ids307.length === 16 && !rates307.length, "15 courbes, chacune se pose, se reconnaît et laisse sa place au texte (ratées : " + rates307.join(", ") + ")");
    clic307("courbe", "non"); await dort307(20); verifie(trouve(sel).innerHTML === html307, "« Droit » : le vrai texte revient, à l'identique");
    clic307("courbe", "arc"); await dort307(20); met307("c.cb.k", 120); await dort307(30); const a307 = boites307(); verifie(a307[0][1] > a307[8][1] + 20 && a307[15][1] > a307[8][1] + 20 && /rotate\(-/.test(ll307()[0].style.transform), "un arc : les bouts descendent et penchent (" + a307.filter((x, i) => i % 5 === 0).map(x => x.map(Math.round)).join(" ; ") + ")");
    verifie(trouve(sel).textContent.replace(/\s+/g, " ").trim() === "Compagnie Origami", "le texte reste un texte, pour les moteurs de recherche et les lecteurs d'écran (" + trouve(sel).textContent + ")");
    ecrire("c.deg.c1", "#ffd84a"); ecrire("c.deg.c2", "#ed11ff"); ecrire("c.bgtexte", true); rendu(); valide(); await dort307(40); verifie(/gradient/.test(win.getComputedStyle(ll307()[3]).backgroundImage) && win.getComputedStyle(trouve(sel)).backgroundImage === "none", "le dégradé passe dans les lettres"); ecrire("c.deg", undefined); ecrire("c.bgtexte", undefined); rendu(); valide(); await dort307(30); verifie(!/background/.test(trouve(sel).getAttribute("style") || ""), "sans dégradé, il n'en reste rien");
    clic307("courbe", "non"); await dort307(20); clic307("folie", "tres"); await dort307(30); const f307 = ll307().map(n => n.style.transform).join(); clic307("tirage"); await dort307(30); verifie(f307.length > 200 && ll307().map(n => n.style.transform).join() !== f307, "un peu folles, puis un autre tirage"); clic307("sages"); await dort307(20); verifie(!(P.el[sel].c || {}).cb && !ll307().length, "« Toutes sages »");
    clic307("lettrePrise", 9); clic307("lettrePrise", 10, true); met307("c.cb.l.9.y", -40); await dort307(40); verifie(JSON.stringify(P.el[sel].c.cb) === '{"l":{"9":{"y":-40},"10":{"y":-40}}}', "deux lettres réglées ensemble (" + JSON.stringify(P.el[sel].c.cb) + ")"); const m307 = boites307(); verifie(m307[9][1] < m307[12][1] - 10 && m307[10][1] < m307[12][1] - 10, "elles seules montent (" + m307.slice(8, 13).map(x => Math.round(x[1])).join(", ") + ")"); clic307("lettresRemet"); await dort307(20); verifie(!(P.el[sel].c || {}).cb, "« Remettre ces lettres »");
    // sur la page : prendre une lettre, la glisser
    clic307("lettresMain"); await dort307(60); const d307 = ll307()[3], r307 = d307.getBoundingClientRect(), x307 = r307.left + r307.width / 2, y307 = r307.top + r307.height / 2, ev307 = (t, x, y) => (t === "mousedown" ? d307 : doc.body).dispatchEvent(new win.MouseEvent(t, { bubbles: true, cancelable: true, button: 0, clientX: x, clientY: y, view: win })); ev307("mousedown", x307, y307); ev307("mousemove", x307 + 10, y307 - 10); ev307("mousemove", x307 + 20, y307 - 30); ev307("mouseup", x307 + 20, y307 - 30); await dort307(60);
    const e307 = boites307()[3]; verifie(Object.keys(((P.el[sel].c || {}).cb || {}).l || {}).join() === "3" && Math.abs(e307[0] - x307 - 20) < 3 && Math.abs(e307[1] - y307 + 30) < 3, "une lettre glissée sur la page suit la souris (" + [e307[0] - x307, e307[1] - y307].map(v => v.toFixed(1)) + ")"); clic307("lettresMain"); await dort307(30);
    // réécrire le texte : on écrit dans le vrai, la courbe revient avec les mots en plus
    clic307("courbe", "vague"); await dort307(30); texte(trouve(sel)); await dort307(60); verifie(!!enTexte && !trouve(sel).querySelector("mep-lx"), "on écrit dans le vrai texte"); const z307 = enTexte; z307.appendChild(doc.createTextNode(" !")); z307.dispatchEvent(new win.Event("input", { bubbles: true })); finTexte(); await dort307(60); verifie(!/mep-l/.test(ajout().data.html) && /!/.test(ajout().data.html) && ll307().length === 17, "les mots en plus prennent la courbe, rien de la découpe n'est enregistré (" + ll307().length + ", " + ajout().data.html + ")");
  } finally { Courbe.lache(); K307.forEach((k, i) => { REPLIS[k] = replis307[i]; }); choisit(null); while (pile.length > n307) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile307, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P307 && !doc.querySelector("mep-lx"), "lettres une à une : tout annulé, la page est comme avant");
}

// 308. « Trouver un réglage… » (plus-trouve.js) : par son nom, par un mot proche, avec une faute ; ce qu'on trouve sert tout de suite ; Échap rend le volet
{
  choisit(null); range(); const P308 = JSON.stringify(P), n308 = pile.length, dort308 = ms => new Promise(f => setTimeout(f, ms)), volet308 = OPT.volet, defile308 = win.scrollY, ch308 = () => panneau.querySelector("#trouve");
  const vu308 = x => !!x && x.getClientRects().length > 0 && !!x.offsetParent, tape308 = async t => { const c = ch308(); c.focus(); c.value = t; c.dispatchEvent(new Event("input", { bubbles: true })); await dort308(120); }, grp308 = () => [...panneau.querySelectorAll(".grp")].filter(vu308).map(g => g.dataset.g), lig308 = () => [...panneau.querySelectorAll(".grp .rang>label:first-child")].filter(vu308).map(l => l.textContent.trim()), tui308 = () => [...panneau.querySelectorAll(".al-choix button,.lt-choix button,.tex-choix button")].filter(vu308).map(b => b.textContent.trim());
  try {
    regleOption("volet", ""); win.scrollTo({ top: 0, behavior: "instant" }); ajoute("texte", { html: "Un texte" }, 300, 60, { c: {} }); const T308 = sel; rubVoulue = "place"; peint(); await dort308(60); verifie(vu308(ch308()) && grp308().join() === "place", "le champ est en tête du volet, une rubrique à la fois (" + grp308() + ")");
    const R308 = []; for (const [t, f] of [["interligne", () => lig308().join() === "Interligne"], ["line-height", () => lig308().join() === "Interligne"], ["transparence", () => lig308().includes("Opacité")], ["opactié", () => lig308().includes("Opacité")], ["comment mettre une ombre", () => grp308().includes("ombre") && !grp308().includes("place")], ["hover", () => grp308().includes("survol")], ["padding", () => grp308().join() === "marges"], ["arc", () => tui308().some(x => /Arc$/.test(x))], ["pois", () => tui308().some(x => /Pois/.test(x))], ["sépia", () => tui308().some(x => /Sépia$/.test(x)) && lig308().includes("Sépia")], ["css", () => grp308().join() === "avance"]]) { await tape308(t); if (!f()) R308.push(t + " → " + grp308() + " / " + lig308().slice(0, 6) + " / " + tui308().slice(0, 6)); }
    verifie(!R308.length, "chaque mot mène à son réglage, synonyme ou faute compris (ratés : " + R308.join(" ; ") + ")");
    await tape308("xyzabc"); verifie(!grp308().length && /Aucun réglage/.test(panneau.querySelector(".tr-rien").textContent), "rien sous ce nom : le volet le dit"); await tape308("google"); verifie([...panneau.querySelectorAll(".tr-ailleurs button")].some(b => /Réglages du site/.test(b.textContent)), "ce qui est ailleurs dans l'appli se propose");
    await tape308("vague"); const o308 = [...panneau.querySelectorAll('.grp[data-g="lettres"] .tr-listes button')].find(b => b.textContent === "Vague"); verifie(!!o308, "une ligne d'une liste se propose"); o308.click(); await dort308(40); verifie(/vague/i.test(JSON.stringify(P.el[T308].c.an || {})) && ch308().value === "vague", "un clic la choisit, la recherche reste (" + JSON.stringify(P.el[T308].c.an) + ")");
    await tape308("opacité"); const i308 = panneau.querySelector('.grp[data-g="effets"] [data-k="c.op"][type=number]'); i308.value = "0.5"; i308.dispatchEvent(new Event("input", { bubbles: true })); i308.dispatchEvent(new Event("change", { bubbles: true })); await dort308(30); verifie(P.el[T308].c.op === 0.5, "le réglage trouvé règle");
    ch308().focus(); ch308().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })); await dort308(40); verifie(sel === T308 && ch308().value === "" && grp308().includes("effets") && !grp308().includes("texte") && !panneau.querySelector(".tr-non,.tr-listes,.tr-ailleurs"), "Échap : tout le volet revient, ouvert là où on vient de régler (" + grp308() + ")");
    await tape308("courbe"); ch308().blur(); await dort308(20); choisit(doc.querySelector("main h1,main h2")); await dort308(60); verifie(ch308().value === "" && grp308().length > 0, "un autre objet : la recherche s'efface"); await tape308("passage"); const g308 = [...panneau.querySelectorAll(".tr-ailleurs button")].find(b => /Toute la page/.test(b.textContent)); verifie(!!g308, "« Toute la page » se propose"); g308.click(); await dort308(80); verifie(sel === "body" && grp308().some(g => /passage/.test(g)), "et garde la recherche (" + grp308() + ")"); await tape308("");
    document.activeElement.blur(); window.dispatchEvent(new KeyboardEvent("keydown", { key: "f", metaKey: true, bubbles: true, cancelable: true })); verifie(document.activeElement === ch308(), "⌘F mène au champ"); ch308().blur();
  } finally { if (ch308()) Trouve.vide(true); regleOption("volet", volet308 || ""); choisit(null); while (pile.length > n308) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile308, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P308, "trouver un réglage : tout annulé, la page est comme avant");
}

// 309. Les coins travaillés et les bords fondus (plus-bords.js, plus-bords-volet.js) : chaque dessin coupe l'objet, la bordure le suit ; les bords s'effacent, et se rouvrent au survol
{
  choisit(null); range(); const P309 = JSON.stringify(P), n309 = pile.length, dort309 = ms => new Promise(f => setTimeout(f, ms)), st309 = e => win.getComputedStyle(e), defile309 = win.scrollY, css309 = () => doc.querySelector("#mep-css").textContent;
  const clic309 = (act, v) => { const b = [...panneau.querySelectorAll(`[data-act="${act}"]`)].find(b => v == null || b.dataset.v === v); verifie(!!b, `le bouton ${act} ${v == null ? "" : v}`); b.click(); }, coupe309 = e => st309(e).clipPath || st309(e).webkitClipPath || "", masque309 = e => st309(e).webkitMaskImage || st309(e).maskImage || "";
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); ajoute("texte", { html: "Un billet" }, 260, 120, { c: { bg: "#9781ff", bd: { e: 4, c: "#ffd84a" } } }); const T309 = sel; rubVoulue = "bordure"; peint(); await dort309(40); const R309 = []; let avant309 = "";
    for (const v of Object.keys(COINS).filter(v => v !== "rond")) { clic309("coinsFaits", v); await dort309(5); const x = coupe309(trouve(T309)); if (!/polygon|path|inset/.test(x) || x === avant309 || geoDe(T309).cn.t !== v) R309.push(v); avant309 = x; }
    verifie(!R309.length, Object.keys(COINS).length - 1 + " coins travaillés, chacun coupe l'objet à sa façon (ratés : " + R309.join(" ") + ")"); verifie(/polygon\(evenodd/.test(css309()), "la bordure suit la découpe");
    clic309("coinsFaits", "non"); await dort309(10); verifie(!geoDe(T309).cn && !/polygon|path/.test(coupe309(trouve(T309))), "« Simples » les retire");
    const f309 = Object.keys(Bords.FONDUS || {}).filter(v => v !== "non"), R309b = []; for (const v of f309) { const b = [...panneau.querySelectorAll('[data-g="fondus"] .al-choix button')].find(b => b.dataset.v === v); if (!b) { R309b.push(v + " absent"); continue; } b.click(); await dort309(5); if (!/gradient/.test(masque309(trouve(T309)))) R309b.push(v); }
    verifie(f309.length >= 11 && !R309b.length, f309.length + " bords fondus tout faits (ratés : " + R309b.join(" ") + ")");
    { // une partie d'un module (mod-parties.js) les prend aussi, et vider son dernier réglage reste un pas comme un autre
      choisit(null); NOUVEAUX.section(); NOUVEAUX.onglets(); rendu(); valide(); const M = sel, K = Parties.cle(M, Parties.listeDe(ajoutDe(M)).find(p => p.k === "tous"), 0), B = [...doc.querySelectorAll(M + ">.mepw>.mepw-ong-t>button")]; rubVoulue = "bordure"; Parties.entre(K); await dort309(30); clic309("coinsFaits", "biseau"); await dort309(20);
      verifie(sel === K && B.length > 1 && B.every(b => /polygon/.test(coupe309(b))), "tous les onglets d'un module prennent des coins travaillés (" + B.map(b => coupe309(b).slice(0, 12)).join(" ") + ")"); const n = pile.length; clic309("coinsFaits", "non"); await dort309(20); verifie(pile.length === n + 1 && B.every(b => !/polygon/.test(coupe309(b))), "et les perdent, en un pas"); }
  } finally { choisit(null); while (pile.length > n309) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile309, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P309, "coins et bords : tout annulé, la page est comme avant");
}

// 310. Un clic qui montre, cache ou mène à un objet (plus-clics.js, plus-vivant.js) : il se règle dans le volet, et marche en « Naviguer »
{
  choisit(null); range(); const P310 = JSON.stringify(P), n310 = pile.length, dort310 = ms => new Promise(f => setTimeout(f, ms)), defile310 = win.scrollY, vu310 = s => { const e = trouve(s); return !!e && win.getComputedStyle(e).display !== "none"; };
  const choix310 = (q, v) => { const i = panneau.querySelector(q); verifie(!!i, "la case " + q); i.value = v; i.dispatchEvent(new Event("change", { bubbles: true })); };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); ajoute("texte", { html: "Caché au départ" }, 260, 50, { c: {} }); const T310 = sel; ajoute("bouton", { html: "Ouvrir", href: "" }, 180, 46, { c: {} }); const B310 = sel; rubVoulue = "contenu"; peint(); await dort310(40);
    choix310("[data-lk-t]", "montre"); await dort310(30); choix310("[data-cl=montre]", T310); await dort310(30); const h310 = decodeURIComponent(ajoutDe(B310).data.href); verifie(h310 === "#mep-montre=;b " + T310 && P.el[T310].c.qd.cl === true, "le bouton montre l'objet, caché au départ (" + h310 + ")"); verifie(vu310(T310), "dans l'éditeur, il se voit");
    choisit(null); passeMode("navigue"); await attends(() => !vu310(T310), "caché, en « Naviguer »", 6000); const b310 = () => trouve(B310).querySelector("a") || trouve(B310); b310().click(); await attends(() => vu310(T310), "un clic le montre", 6000); verifie(b310().getAttribute("aria-expanded") === "true", "et le dit aux lecteurs d'écran"); await dort310(700); b310().click(); await attends(() => !vu310(T310), "un autre clic le cache", 6000); verifie(true, "un clic montre, un autre cache");
    passeMode("edit"); await attends(() => vu310(T310), "de retour dans l'éditeur, il se voit", 6000); verifie(true, "de retour dans l'éditeur, il se voit");
  } finally { if (mode !== "edit") passeMode("edit"); choisit(null); while (pile.length > n310) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile310, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P310, "clics : tout annulé, la page est comme avant");
}

// 311. La bulle au survol, « Lire la suite », le texte à la largeur de son cadre (plus-objets.js), et coller une partie du style (plus-style.js)
{
  choisit(null); range(); const P311 = JSON.stringify(P), n311 = pile.length, dort311 = ms => new Promise(f => setTimeout(f, ms)), defile311 = win.scrollY, presse311 = presse;
  const met311 = (q, v) => { const i = panneau.querySelector(q); verifie(!!i, "la case " + q); if (i.type === "checkbox") i.checked = v; else i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); };
  const large311 = e => { const r = doc.createRange(), t = e.querySelector(":scope>div"), W = t.getBoundingClientRect().width; return [...(t.children.length ? t.children : [t])].map(b => { r.selectNodeContents(b); return Math.round(r.getBoundingClientRect().width / W * 100) / 100; }); };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); ajoute("texte", { html: "Une phrase assez longue pour remplir plusieurs lignes du cadre, encore et encore. ".repeat(6) }, 300, 60, { c: { color: "#ffffff" } }); const T311 = sel; rubVoulue = "anim"; peint(); await dort311(40);
    met311('[data-k="c.inf.t"]', "Une bulle"); await attends(() => [...doc.querySelectorAll("[role=tooltip]")].some(n => n.textContent === "Une bulle"), "la bulle se montre pendant qu'on l'écrit", 4000); const B311 = doc.getElementById("mepp-bulle").getBoundingClientRect(), O311 = trouve(T311).getBoundingClientRect(); verifie(B311.bottom <= O311.top + 2 || B311.top >= O311.bottom - 2, "à côté de l'objet, pas dessus"); doc.__meppO.oteBulle();
    rubVoulue = "texte"; peint(); met311('[data-k="c.lmax"][type=number]', "3"); await dort311(40); met311('[data-k="c.sui.on"]', true); await dort311(60); const s311 = trouve(T311).querySelector(".mepp-suite"); verifie(!!s311 && s311.textContent === "Lire la suite" && win.getComputedStyle(s311).display !== "none" && !/mepp-suite/.test(JSON.stringify(P)), "« Lire la suite » sous le texte, hors de ce qui s'enregistre");
    ajoute("texte", { html: "UN<br>CIRQUE DE PAPIER" }, 320, 120, { c: {} }); const L311 = sel; rubVoulue = "texte"; peint(); met311('[data-k="c.lgr.m"]', "l"); await dort311(200); const l311 = large311(trouve(L311)); verifie(l311.length === 2 && l311.every(x => x > 0.94 && x < 1.02), "chaque ligne à la largeur du cadre (" + l311 + ")");
    choisit(trouve(T311)); Object.assign(P.el[T311].c, { bg: "#ed11ff", bd: { e: 3, c: "#00ff00" }, gras: "700" }); rendu(); valide(); copierStyle(); choisit(trouve(L311)); StylePart.ouvre(); const b311 = [...menu.querySelectorAll("button")].find(b => /Bordure/.test(b.textContent)); verifie(!!b311 && !menu.hidden, "les parties du style se proposent"); b311.click(); await dort311(40); fermeMenu(); const c311 = P.el[L311].c; verifie(c311.bd && c311.bd.e === 3 && !c311.bg && !c311.gras, "la bordure seule se colle");
  } finally { fermeMenu(); if (doc.__meppO) doc.__meppO.oteBulle(); choisit(null); while (pile.length > n311) recule(pile, avenir); presse = presse311; choisit(null); peint(); win.scrollTo({ top: defile311, behavior: "instant" }); }
  await dort311(300); verifie(JSON.stringify(P) === P311 && !doc.querySelector(".mepp-suite,[role=tooltip]"), "bulle, suite, largeur et style : tout annulé, la page est comme avant");
}

// 110. Les modèles de boutons et de fenêtres surgissantes (modeles-boutons.js, modeles-fenetres.js) : leurs cases montrent le vrai bouton,
// chacun se pose avec son survol et sa police du logiciel, chaque fenêtre s'ouvre avec ses objets, tout s'annule.
{
  choisit(null); range(); const P110 = JSON.stringify(P), n110 = pile.length, b110 = Object.keys(MODELES_BOUTONS).map(mbId), f110 = Object.keys(MODELES).filter(k => /^fen-/.test(k) && MODELES_FENETRES[k.slice(4).replace(/-(\w)/g, (x, c) => c.toUpperCase())]);      // ceux de ces deux fichiers, pas les autres de leurs familles
  const k110 = clePartout(), e110 = JSON.stringify(store.pages[k110] || null), sales110 = [...sales];      // les polices ajoutées au site par les modèles sont rendues à la fin
  const css110 = () => [...doc.querySelectorAll("style")].map(x => x.textContent).join("\n");
  try {
    verifie(b110.length >= 30 && f110.length >= 15, "les modèles de boutons et de fenêtres sont inscrits (" + b110.length + " boutons, " + f110.length + " fenêtres)");
    const c110 = b110.map(k => voletAjouter.querySelector(`[data-n="mod:${k}"] .pv img`));
    verifie(c110.every((i, n) => i && i.getAttribute("src").includes("/" + b110[n] + ".webp")), "chaque case montre la vraie image de son bouton (sans : " + b110.filter((k, n) => !c110[n]).join(", ") + ")");
    win.scrollTo({ top: 0, behavior: "instant" });
    const ratesB = [], polices110 = new Set(); let neon110 = "";
    for (const k of b110) {
      choisit(null); const a = doc.querySelectorAll('mep-a[data-type="bouton"]').length; NOUVEAUX["mod:" + k](); const s = sel, c = (P.el[s] || {}).c || {}, an = c.an || {};
      if (doc.querySelectorAll('mep-a[data-type="bouton"]').length !== a + 1 || !(c.sv ? css110().includes(s + ":hover") : an.m || (an.l || {}).s)) ratesB.push(k);      // son survol est une règle de la page, ou un geste de la souris (anime-souris.js, anime-texte.js)
      if (k === "bout-neon") neon110 = win.getComputedStyle(trouve(s)).color;
      policesSite().forEach(p => polices110.add(p.n)); choisit(null); recule(pile, avenir);      // la page ne garde pas cent boutons : chaque geste la relit en entier
    }
    verifie(!ratesB.length, "les " + b110.length + " boutons se posent, chacun avec son effet sous la souris (ratés : " + ratesB.join(", ") + ")");
    verifie(/57, 255, 20/.test(neon110), "le bouton « Néon » a sa couleur (" + neon110 + ")");
    verifie(["Press Start 2P", "Caveat", "Bebas Neue", "Anton"].every(n => polices110.has(n)), "leurs polices du logiciel rejoignent le site (" + [...polices110].join(", ") + ")");
    choisit(null); NOUVEAUX["mod:bout-verre"](); const v110 = win.getComputedStyle(trouve(sel)), r110 = css110().split("}").find(x => x.includes(sel + "{")) || "";
    bilan.verre = "règle : " + (/backdrop-filter:blur\(12px\)/.test(r110) ? "flou 12 px" : "sans flou") + " ; lu : " + v110.webkitBackdropFilter + " / " + v110.backdropFilter + " ; transparence réduite : " + win.matchMedia("(prefers-reduced-transparency: reduce)").matches;
    verifie(/-webkit-backdrop-filter:blur\(12px\)/.test(r110) && /[;{]backdrop-filter:blur\(12px\)/.test(r110), "le bouton « Verre » floute ce qui est derrière : la règle est dans la page (" + bilan.verre + ")");
    const ph110 = ([...doc.querySelectorAll("main img")].map(i => i.getAttribute("src")).find(x => /photos\//.test(x || ""))) || "";
    const ratesF = [];
    for (const k of f110) {
      choisit(null); const n = doc.querySelectorAll("mep-f").length, attendu = MODELES[k].fait(ph110).objets.length;
      if (MODELES[k].photos) poseModele(k, ph110); else NOUVEAUX["mod:" + k]();
      const f = [...doc.querySelectorAll("mep-f")].pop();
      if (doc.querySelectorAll("mep-f").length !== n + 1 || !f || f.querySelectorAll("mep-a").length !== attendu) ratesF.push(k + " (" + (f ? f.querySelectorAll("mep-a").length : 0) + "/" + attendu + ")");
      choisit(null); recule(pile, avenir);
    }
    verifie(!ratesF.length, "les " + f110.length + " fenêtres se posent avec tous leurs objets (ratés : " + ratesF.join(", ") + ")");
  } finally { choisit(null); while (pile.length > n110) recule(pile, avenir); fenId = null; fenAJour(); choisit(null);
    if (e110 === "null") delete store.pages[k110]; else store.pages[k110] = JSON.parse(e110); sales = new Set(sales110); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  verifie(JSON.stringify(P) === P110, "modèles de boutons et de fenêtres : tout annulé, la page est comme avant");
}
// 98. Les modèles de menus et des autres éléments (modeles-menus.js, modeles-elements.js) : chacun se pose d'un seul pas et sans erreur,
// en-têtes et pieds de page communs compris, puis « Annuler » remet la page comme avant.
{
  choisit(null); range(); const P98 = JSON.stringify(P), n98 = pile.length, e98 = erreursJs.length;
  const fam98 = ["Menus et repères", "En-têtes et pieds de page", "Formulaires", "Texte", "Cartes et listes", "Galeries et images", "Vidéo et son", "Contenus", "Contact et partage", "Animé"];      // les familles de ces deux fichiers : d'autres ont aussi des « anim-… » (Animations, modeles-ambiances.js), qui ne posent pas d'objet
  const ids98 = Object.keys(MODELES).filter(k => fam98.includes(MODELES[k].famille) && /^(menu|tete|pied|form|txt|carte|gal|film|son|cont|res|partage|anim)-/.test(k)), rates98 = [];
  try {
    verifie(ids98.length >= 80, "les modèles de menus et des autres éléments sont dans « Ajouter » (" + ids98.length + ")");
    for (const id of ids98) {
      const m = MODELES[id], a = P.aj.length, n = pile.length;
      try { poseModele(id, m.photos ? photosPourApercu(m.photos === "plusieurs" ? 5 : 1) : undefined); } catch (e) { rates98.push(id + " : " + e.message); }
      const q98 = dlg.open && dlg.querySelector('.bt-question [data-v="plus"]'); if (q98) { q98.click(); for (let i = 0; i < 40 && pile.length === n; i++) await new Promise(f => setTimeout(f, 50)); }      // le site a déjà un en-tête, un pied de page : celui-ci s'ajoute en plus
      if (!rates98.length && !(P.aj.length > a && pile.length === n + 1)) rates98.push(id + " : " + (P.aj.length - a) + " objet(s), " + (pile.length - n) + " pas");
      choisit(null); while (pile.length > n) recule(pile, avenir);
    }
    verifie(!rates98.length && erreursJs.length === e98, "chaque modèle se pose d'un seul pas, sans erreur (" + (rates98.concat(erreursJs.slice(e98)).slice(0, 3).join(" ; ") || ids98.length + " modèles") + ")");
  } finally { choisit(null); while (pile.length > n98) recule(pile, avenir); choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint(); }
  if (appareil !== "d") { document.querySelector('#appareil [data-v="d"]').click(); await attends(() => appareil === "d" && doc.documentElement.clientWidth > 900, "retour à la vue ordinateur", 8000); }      // un modèle fait pour le téléphone (« Barre en bas ») y a fait passer
  verifie(JSON.stringify(P) === P98, "modèles de menus et d'éléments : tout annulé, la page est comme avant");
}
// 140. Le Studio photo (studio-*.js) : « Retoucher », dans « Fichiers » et sur la page. Une image y prend un filtre, un recadrage, des réglages, un effet, une zone, un bord ; un morceau s'efface, un texte et une image se posent dessus ; elle sort à sa taille ; tout s'annule,
// et rien ne touche à la page tant qu'on n'enregistre pas. Sans carte graphique, il dit pourquoi et propose PhotoCraft.
{
  choisit(null); const A140 = s => document.querySelector(".at" + (s ? " " + s : "")), V140 = s => A140(".st-volet " + s), P140 = JSON.stringify(P), n140 = pile.length, cles140 = ["mep-studio-brouillons", "mep-studio-ouverts", "mep-studio-outil"], avant140 = cles140.map(k => localStorage.getItem(k));
  const clic140 = async s => { await attends(() => V140(s), "dans le volet : " + s, 8000); V140(s).click(); }, case140 = (k, v) => { const i = V140(`input[type=number][data-k="${k}"]`); i.focus(); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); i.dispatchEvent(new Event("change", { bubbles: true })); i.blur(); };
  cles140.forEach(k => localStorage.removeItem(k));
  try {
    await xpOuvre({ lieu: "tous" }); await attends(() => document.querySelectorAll(".xp .xp-t").length > 60, "les fichiers du site");
    const im140 = xpMedias.medias().find(m => m.k.includes("146138bea4f6")) || xpMedias.medias().find(m => m.sorte === "image" && m.tailles[1800]); xpOuvre.instance().montre(im140.k); await attends(() => document.querySelector('.xp .xp-fiche [data-f="photo"]'), "le bouton « Retoucher »"); document.querySelector('.xp .xp-fiche [data-f="photo"]').click();
    await attends(() => A140(), "le Studio photo"); const S140 = atelierOuvre.seance(); await attends(() => S140.ouvert && S140.photos && S140.photos[0] && S140.photos[0].img || A140(".at-dial"), "l'image dans le Studio, ou sa raison de ne pas s'ouvrir");
    const perdu140 = S => S && S.E && S.E.m && S.E.m.g.isContextLost(), adieu140 = async mot => { await attends(() => A140(".at-dial"), "la raison de s'arrêter", 15000); const t = A140(".at-dial").textContent; verifie(/ne démarre pas|s'est arrêté/.test(t) && /carte graphique/.test(t), mot + " (« " + t.slice(0, 80) + "… »)"); A140('.at-dial [data-r=""]').click(); await attends(() => !A140(), "le Studio refermé"); };      // la carte graphique d'un Mac de GitHub peut s'en aller à tout moment
    bilan.studio = S140.ouvert && S140.photos && !A140(".at-dial") ? "ouvert" : "sans carte graphique";
    if (bilan.studio !== "ouvert") await adieu140("sur ce Mac sans carte graphique, le Studio photo dit pourquoi il s'arrête");
    else try {
      const r140 = () => S140.E.r(), pt140 = (u, v) => { S140.V.force(); return S140.V.couleur(u, v).map(Math.round); }, gris140 = c => Math.max(...c) - Math.min(...c), b140 = A140().getBoundingClientRect(), x140 = S140.photos[0], milieu140 = pt140(.5, .5);
      verifie(b140.width === innerWidth && b140.height === innerHeight && !A140("iframe") && A140(".st-rail") && x140.l > 300, "« Retoucher » ouvre le Studio photo par-dessus « Fichiers », sans autre programme (" + x140.l + " × " + x140.h + ")");
      const neutre140 = await createImageBitmap(await (await fetch(im140.url)).blob()), k140 = document.createElement("canvas"); k140.width = x140.l; k140.height = x140.h; const g140 = k140.getContext("2d", { willReadFrequently: true }); g140.drawImage(neutre140, 0, 0, x140.l, x140.h); const o140 = [[.5, .5], [.2, .3], [.8, .7]].map(([u, v]) => [pt140(u, v), [...g140.getImageData(Math.floor(u * x140.l), Math.floor(v * x140.h), 1, 1).data].slice(0, 3)]);
      verifie(o140.every(([a, b]) => a.every((c, i) => Math.abs(c - b[i]) < 40)), "sans réglage, l'image est celle du site (" + JSON.stringify(o140) + ")");
      A140('[data-outil="filtres"]').click(); const nb140 = StudioFiltres.LISTE.find(f => f.fam === "nb").id; await clic140(`[data-filtre="${nb140}"]`); verifie(r140().filtre.id === nb140 && gris140(pt140(.5, .5)) < 8 && gris140(pt140(.2, .3)) < 8, "un filtre noir et blanc : plus de couleur (" + pt140(.5, .5) + ", avant " + milieu140 + ")");
      await clic140('[data-filtre=""]'); verifie(!r140().filtre, "« Aucun » rend la couleur");
      A140('[data-outil="recadrer"]').click(); await clic140('[data-forme="1"]'); const c140 = r140().cadre; verifie(Math.abs(c140.l * x140.l - c140.h * x140.h) < 2, "recadrée en carré"); case140("cadre.a", "6"); verifie(r140().cadre.a === 6 && StudioGeo.dedans(x140.l, x140.h, StudioGeo.complet(r140().cadre)), "redressée de 6°, le cadre reste dans l'image");
      A140('[data-outil="regler"]').click(); const cl140 = () => { const n = S140.E.m.compte(S140.E.img(), r140()); let a = 0, b = 0; n.l.forEach((c, i) => { a += c * i; b += c; }); return a / b; }, c0140 = cl140(); await attends(() => V140('input[type=number][data-k="expo"]'), "les réglages"); case140("expo", "0.8"); verifie(r140().expo === .8 && cl140() > c0140 + 8, "l'exposition éclaire (" + c0140.toFixed(1) + " → " + cl140().toFixed(1) + ")");
      A140('[data-outil="effets"]').click(); await clic140('[data-effet="vignette"]'); verifie(r140().fx.length === 1 && r140().fx[0].t === "vignette", "un effet"); A140('[data-outil="local"]').click(); await clic140('[data-zone="rond"]'); verifie(r140().loc.length === 1, "une zone à part");
      A140('[data-outil="bords"]').click(); await clic140('[data-bord="blanc"]'); verifie(r140().bord && r140().bord.marge > 0, "un cadre blanc");
      const gl140 = S140.E.m.g.getError(), f140 = await S140.sors(x140, { max: 600, type: "image/png" }), i140 = await createImageBitmap(f140); k140.width = i140.width; k140.height = i140.height; g140.drawImage(i140, 0, 0); const coin140 = [...g140.getImageData(3, 3, 1, 1).data];
      verifie(!gl140 && i140.width === 600 && i140.height === 600 && coin140.join() === "255,255,255,255", "l'image sort en png, carrée, son cadre blanc compris (" + i140.width + " × " + i140.height + ", coin " + coin140 + ", " + Math.round(f140.size / 1024) + " Ko, gl " + gl140 + ")");
      // le pinceau, « Réparer », ce qui se pose dessus
      const trait140 = async (...pts) => { const h = S140.V.hote, r = h.getBoundingClientRect(), R = S140.V.R, t = h.querySelector(".st-toile"), dis = (n, [u, v]) => t.dispatchEvent(new PointerEvent(n, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "mouse", button: n === "pointermove" ? -1 : 0, buttons: n === "pointerup" ? 0 : 1, clientX: r.left + R.ix + R.il * u, clientY: r.top + R.iy + R.ih * v })); dis("pointerdown", pts[0]); for (const p of pts.slice(1)) dis("pointermove", p); dis("pointerup", pts[pts.length - 1]); await new Promise(f => setTimeout(f, 60)); };
      const lu140 = (u, v) => { S140.V.force(); const t = S140.V.toile, d = t.getContext("2d").getImageData(Math.round(u * t.width) - 2, Math.round(v * t.height) - 2, 5, 5).data, s = [0, 0, 0]; for (let i = 0; i < 100; i += 4) for (let k = 0; k < 3; k++) s[k] += d[i + k] / 25; return s.map(Math.round); }, loin140 = (a, b) => a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0);
      A140('[data-outil="local"]').click(); await clic140('[data-zone="pinceau"]'); await trait140([.3, .5], [.5, .5], [.7, .52]); const p140 = r140().loc[1]; verifie(p140 && p140.z.t && p140.z.t.length === 1 && p140.z.t[0].p.length >= 18, "une zone se peint au pinceau");
      A140('[data-outil="reparer"]').click(); await clic140('[data-repmode="efface"]'); const h140 = lu140(.5, .6); await trait140([.48, .6], [.52, .6]); const q140 = r140().rep; verifie(q140 && q140.length === 1 && q140[0].g === "efface", "« Réparer » : un trait sur ce qui doit disparaître"); await attends(() => !x140.img.chantier && !StudioRepare.manque(S140.E.m, x140.img, r140().rep).length, "le morceau refait", 30000); verifie(!S140.E.m.g.getError(), "… il est refait avec ce qu'il y a autour (" + h140 + " puis " + lu140(.5, .6) + ")");
      A140('[data-outil="textes"]').click(); await attends(() => V140('[data-modele="titre"]'), "les textes tout faits"); verifie(!V140('[data-o="posevideo"],[data-modele="generique"]'), "« Textes », sur une photo, ne parle pas du temps"); await clic140('[data-modele="tordu"]'); const u140 = r140().sur; verifie(u140 && u140.length === 1 && u140[0].g === "texte" && !u140[0].in && !u140[0].d, "un texte se pose sur la photo"); const s140a = await S140.sors(x140, { max: 400 }), d140 = c => [...c.getContext("2d").getImageData(0, 0, c.width, c.height).data], avec140 = d140(s140a); S140.annule(); const sans140 = d140(await S140.sors(x140, { max: 400 })); S140.refait(); verifie(avec140.length === sans140.length && avec140.reduce((n, v, i) => n + (Math.abs(v - sans140[i]) > 30 ? 1 : 0), 0) > 800, "… et il est dans l'image qui sort");
      const autre140 = xpMedias.medias().find(m => m.sorte === "image" && m.k !== im140.k && m.tailles[1800]); await S140.TT.poseImages([atelierOuvre.deMedia(autre140)]); const i140b = (r140().sur || [])[1]; verifie(i140b && i140b.g === "image" && i140b.s === "m:" + autre140.k, "une image du site se pose dessus"); await attends(() => A140(".st-boite.on"), "son cadre, prêt à glisser", 10000); const w140 = lu140(i140b.x, i140b.y); await clic140('[data-o="retouche"]'); verifie(!A140(".st-dedans").hidden && S140.E.img() !== x140.img, "elle se retouche à part"); S140.E.change(r => { r.expo = -2; }, "Exposition"); A140(".st-dedans button").click(); verifie(A140(".st-dedans").hidden && r140().sur[1].r.expo === -2 && loin140(w140, lu140(i140b.x, i140b.y)) > 15, "… et revient sur la photo avec ses réglages (" + w140 + " puis " + lu140(i140b.x, i140b.y) + ")");
      // « Détourer » : un clic sur la personne, puis plus rien autour ; le texte posé passe derrière elle
      const pile140 = x140.i; S140.E.change(r => { for (const k in r) delete r[k]; }, "essai"); A140('[data-outil="sujet"]').click(); await attends(() => V140('[data-suj="trouve"]'), "« Détourer »"); const tsj140 = performance.now(); await trait140([.4414, .5195]); await attends(() => (r140().suj || {}).p, "la personne montrée d'un clic", 30000); const dsj140 = Math.round(performance.now() - tsj140); await clic140('[data-tenue="rien"]');
      const f2_140 = await S140.sors(x140, { max: 600, type: "image/png" }), i2_140 = await createImageBitmap(f2_140); k140.width = i2_140.width; k140.height = i2_140.height; g140.clearRect(0, 0, 9999, 9999); g140.drawImage(i2_140, 0, 0); const o2_140 = [[.44, .45], [.43, .6], [.05, .05], [.7, .5], [.44, .95]].map(([u, v]) => g140.getImageData(Math.round(u * k140.width), Math.round(v * k140.height), 1, 1).data[3]);
      verifie(im140.k.includes("146138bea4f6") ? o2_140.join() === "255,255,0,0,0" : o2_140.includes(255), "« Détourer » : un clic garde la personne, le reste est transparent (" + o2_140 + ", en " + dsj140 + " ms)"); await clic140('[data-suj="texte"]'); await attends(() => (r140().sur || []).length === 1, "un texte derrière"); verifie(r140().sur[0].der === 1, "un texte passe derrière elle"); while (x140.i > pile140) S140.annule();
      const rates140 = []; Object.keys(StudioEffets.EFFETS).forEach(k => { S140.E.change(r => { r.fx = [StudioEffets.neuf(k)]; }, "essai"); try { S140.V.force(); } catch (e) { rates140.push(k + " " + e.message); } const e = S140.E.m.g.getError(); if (e) rates140.push(k + " gl " + e); S140.annule(); }); verifie(!rates140.length, "les " + Object.keys(StudioEffets.EFFETS).length + " effets se dessinent (" + rates140.slice(0, 3).join(" ; ") + ")");
      verifie(S140.change(), "la retouche se sait pas enregistrée"); S140.demandeFerme(); await attends(() => A140(".at-dial"), "la question avant de fermer"); A140('.at-dial [data-r=""]').click(); verifie(A140(), "« Rester » : le Studio reste ouvert");
      let pas140 = 0; while (x140.i && pas140++ < 60) S140.annule(); verifie(!Object.keys(r140()).length && !S140.change() && pt140(.5, .5).every((c, i) => Math.abs(c - milieu140[i]) < 2), "tout annulé, pas à pas : l'image d'origine (" + pas140 + " pas)"); await S140.demandeFerme();
    } catch (e) { if (!perdu140(S140)) throw e; bilan.studio = "carte graphique perdue en route"; await adieu140("la carte graphique s'en va : le Studio le dit"); }
    await attends(() => !A140(), "le Studio refermé"); verifie(!atelierOuvre.seance() && document.querySelector('.xp .xp-fiche [data-f="photo"]'), "il se referme sur « Fichiers »");
    // depuis la page : « Retoucher… » dans le volet ; fermé sans enregistrer, l'image de la page ne bouge pas
    xpOuvre.ferme(); ajoute("image", { src: im140.src }, 320, 220, { libre: true }); panneau.querySelector('[data-act="atelier"]').click(); await attends(() => A140(), "le Studio, depuis la page"); const T140 = atelierOuvre.seance(); await attends(() => T140.ouvert && T140.photos && T140.photos[0] && T140.photos[0].img || A140(".at-dial"), "l'image de la page dans le Studio");
    if (A140(".at-dial") || perdu140(T140)) await adieu140("sans carte graphique, depuis la page : le Studio le dit"); else { T140.E.change(r => { r.expo = 1; }, "Exposition"); T140.demandeFerme(); await attends(() => A140(".at-dial"), "la question avant de fermer"); A140('.at-dial [data-r="jette"], .at-dial [data-r=""]').click(); }
    await attends(() => !A140(), "le Studio refermé"); verifie(ajout().data.src === im140.src, "fermé sans enregistrer : l'image de la page ne bouge pas");
  } finally {
    const s140 = atelierOuvre.seance(); if (s140) { if (s140.oublie) s140.oublie(); s140.ferme(); }
    xpOuvre.ferme(); choisit(null); while (pile.length > n140) recule(pile, avenir); choisit(null); peint(); await new Promise(f => setTimeout(f, 700)); cles140.forEach((k, i) => avant140[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, avant140[i]));
  }
  verifie(JSON.stringify(P) === P140, "Studio photo : tout annulé, la page est comme avant");
}
// 141. Le Studio vidéo (studio-video.js et la suite) : « Monter », dans « Fichiers ». Une vidéo du site se coupe, prend une photo à sa suite, un passage, un texte, un filtre, sort en mp4 et en gif, prend un sous-titre, se garde en montage et se reprend.
// Sans carte graphique, il dit pourquoi ; là où le moteur ne lit pas les vidéos (WebKit sous Linux), le film se fait avec des photos.
{
  choisit(null); const A141 = s => document.querySelector(".at" + (s ? " " + s : "")), P141 = JSON.stringify(P), avant141 = localStorage.getItem("mep-film-brouillon"); localStorage.removeItem("mep-film-brouillon");
  const clic141 = async s => { await attends(() => A141(s), "dans le Studio vidéo : " + s, 8000); A141(s).click(); }, calme141 = async S => { await S.pret(); await attends(() => S.fini || !S.occupe && !S.etat().joue && !S.etat().enMarche && !S.etat().capture, "le Studio vidéo a fini de dessiner", 20000); };
  const perdu141 = S => S && S.E && S.E.m && S.E.m.g.isContextLost(), adieu141 = async mot => { await attends(() => A141(".at-dial"), "la raison de s'arrêter", 15000); const t = A141(".at-dial").textContent; verifie(/ne démarre pas|s'est arrêté/.test(t) && /carte graphique/.test(t), mot + " (« " + t.slice(0, 80) + "… »)"); A141('.at-dial [data-r=""]').click(); await attends(() => !A141(), "le Studio vidéo refermé"); };
  let S141 = null;
  try {
    await xpOuvre({ lieu: "tous" }); await attends(() => document.querySelectorAll(".xp .xp-t").length > 60, "les fichiers du site");
    const vi141 = xpMedias.medias().find(m => m.sorte === "video" && /9031f0ce/.test(m.k)) || xpMedias.medias().find(m => m.sorte === "video"), im141 = xpMedias.medias().filter(m => m.sorte === "image" && m.tailles[1800]).slice(0, 2); xpOuvre.instance().montre(vi141.k); await attends(() => document.querySelector('.xp .xp-fiche [data-f="video"]'), "le bouton « Monter »"); document.querySelector('.xp .xp-fiche [data-f="video"]').click();
    await attends(() => A141(), "le Studio vidéo"); S141 = atelierOuvre.seance(); await attends(() => A141(".at-dial") || S141.ouvert && !S141.occupe && (S141.projet().c.length || /ne s'ouvre/.test(A141(".at-dit").textContent)), "la vidéo dans le Studio, ou sa raison de ne pas s'ouvrir", 30000);
    bilan.studioVideo = A141(".at-dial") ? "sans carte graphique" : S141.projet().c.length ? "ouvert" : "ouvert, sans lire les vidéos";
    if (A141(".at-dial")) await adieu141("sur ce Mac sans carte graphique, le Studio vidéo dit pourquoi il s'arrête");
    else try {
      const S = S141, lit141 = S.projet().c.length > 0, D141 = () => S.plan().duree, pas141 = (a, b, t) => Math.abs(a - b) <= (t || .05), pt141 = async t => { await S.va(t); await calme141(S); const [L, H] = S.E.taille(), f = S.E.film({ l: L, h: H }), c = document.createElement("canvas"); c.width = 64; c.height = 36; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(f, 0, 0, 64, 36); return [...g.getImageData(0, 0, 64, 36).data]; }, ecart141 = (a, b) => a.reduce((n, x, i) => n + Math.abs(x - b[i]), 0) / a.length, b141 = A141().getBoundingClientRect();
      verifie(b141.width === innerWidth && b141.height === innerHeight && !A141("iframe") && A141(".st-rail") && A141(".tp-barre"), "« Monter » ouvre le Studio vidéo par-dessus « Fichiers », sans autre programme");
      if (lit141) {
        const d = D141(), e = vi141.duree || d; verifie(pas141(d, e, .2) && document.querySelectorAll(".at .tp-c").length === 1, "la vidéo du site est entière sur la ligne de temps (" + d.toFixed(2) + " s)");
        await S.va(2); await calme141(S); await clic141('[data-t="coupe"]'); await calme141(S); verifie(S.projet().c.length === 2 && pas141(S.projet().c[0].b, 2), "« Couper ici » en fait deux morceaux"); await S.va(1); S.choisit({ g: "c", id: S.projet().c[0].id }); await clic141('[data-t="retire"]'); await calme141(S); verifie(S.projet().c.length === 1 && pas141(D141(), d - 2), "« Retirer » enlève le premier"); S.annule(); S.annule(); await calme141(S); verifie(S.projet().c.length === 1 && pas141(D141(), d), "annulé deux fois : entière");
        await S.va(2); await calme141(S); await clic141('[data-t="coupe"]'); await calme141(S); S.choisit({ g: "c", id: S.projet().c[1].id }); await clic141('[data-t="retire"]'); await calme141(S);
      } else { verifie(/ne s'ouvre/.test(A141(".at-dit").textContent), "un moteur qui ne lit pas les vidéos : le Studio le dit (« " + A141(".at-dit").textContent.slice(0, 70) + "… »)"); await S.ajoute([atelierOuvre.deMedia(im141[0])]); await calme141(S); }
      await S.ajoute([atelierOuvre.deMedia(im141[1])]); await calme141(S); const n = S.projet().c.length; verifie(n === 2 && document.querySelectorAll(".at .tp-c").length === 2, "une photo se met à la suite");
      const a141 = await pt141(.5), z141 = await pt141(D141() - .5); verifie(ecart141(a141, z141) > 3, "chaque moment du film a son image (écart " + ecart141(a141, z141).toFixed(1) + ")");
      const d0 = D141(); await clic141(".tp-joint"); await clic141('[data-passage="fondu"]'); await calme141(S); const pc = S.projet().c[0].p; verifie(pc && pc.t === "fondu" && D141() < d0, "un fondu entre les deux (" + d0.toFixed(2) + " puis " + D141().toFixed(2) + " s)"); const j = S.plan().l[1].de, m141 = await pt141(j + S.plan().l[0].ts / 2); verifie(ecart141(m141, a141) > 1 && ecart141(m141, z141) > 1, "au milieu du fondu, les deux images se mélangent (" + [ecart141(m141, a141), ecart141(m141, z141), S.temps(), j, S.plan().l[0].ts].map(x => x.toFixed(2)).join(", ") + ")");
      const nu = await pt141(.5); await clic141('[data-outil="textes"]'); await clic141('[data-modele="titre"]'); await calme141(S); const t = S.projet().t[0]; verifie(S.projet().t.length === 1 && document.querySelectorAll(".at .tp-t").length === 1, "un titre se pose sur le film"); const te = await pt141(t.de + t.d / 2); verifie(ecart141(te, await (async () => { S.annule(); await calme141(S); const x = await pt141(t.de + t.d / 2); S.refait(); await calme141(S); return x; })()) > .3, "… et se voit dans l'image");
      await S.va(.5); await calme141(S); S.choisit({ g: "c", id: S.projet().c[0].id }); await clic141('[data-outil="filtres"]'); await clic141(`[data-filtre="${StudioFiltres.LISTE.find(f => f.fam === "nb").id}"]`); await calme141(S); const gr = await pt141(.1); let g = 0; for (let i = 0; i < gr.length; i += 4) g = Math.max(g, Math.max(gr[i], gr[i + 1], gr[i + 2]) - Math.min(gr[i], gr[i + 1], gr[i + 2])); verifie(S.projet().c[0].r.filtre && !(S.projet().c[1].r || {}).filtre && ecart141(nu, await pt141(.5)) > .2, "un filtre sur le premier morceau seulement (écart entre les couleurs : " + g + ")");
      const rates141 = []; Object.keys(StudioPassages.PASSAGES).forEach(k => { try { const m = S.E.m, a = m.cible(64, 36), b = m.cible(64, 36), x = StudioPassages.pose(m, a, b, Object.assign(StudioPassages.neuf(k), { d: .6 }), .5, .3); new Set([a, b, x]).forEach(m.rends); const e = S.E.m.g.getError(); if (e) throw new Error("gl " + e); } catch (e) { rates141.push(k + " " + e.message); } }); verifie(!rates141.length, Object.keys(StudioPassages.PASSAGES).length + " passages se dessinent" + (rates141.length ? " RATÉS " + rates141.slice(0, 3).join(" ; ") : ""));
      const gl = S.E.m.g.getError(); verifie(!gl, "la carte graphique n'a rien refusé (gl " + gl + ")");
      // la sortie
      const fab141 = typeof VideoEncoder !== "undefined" && (await VideoEncoder.isConfigSupported({ codec: "avc1.640028", width: 640, height: 360, bitrate: 1e6, framerate: 10 }).catch(() => ({}))).supported; if (fab141) { const b = await S.sors({ taille: .5, qualite: "legere", ips: 10, son: true }), p = mp4Lis(new Uint8Array(await b.arrayBuffer())), v = p.find(x => x.sorte === "video"), att = Math.round(D141() * 10); verifie(v && Math.abs(v.echantillons.length - att) <= 1, "le film sort en mp4, toutes ses images comptées (" + v.echantillons.length + " pour " + D141().toFixed(2) + " s, " + Math.round(b.size / 1024) + " Ko" + (p.length > 1 ? ", avec le son" : "") + ")"); }
      { const gif141 = await S.sors({ format: "gif", gtaille: .25, gips: 8, couleurs: 63, passage: "main", de: 0, a: 1 }), o141 = new Uint8Array(await gif141.arrayBuffer()); let p141 = 13 + (o141[10] & 128 ? 3 << (o141[10] & 7) + 1 : 0), n141 = 0, cs141 = 0; for (;;) { const b = o141[p141++]; if (b === 0x21) { const e = o141[p141++]; if (e === 0xf9) cs141 += o141[p141 + 2] | o141[p141 + 3] << 8; while (o141[p141]) p141 += o141[p141] + 1; p141++; } else if (b === 0x2c) { n141++; p141 += 10; while (o141[p141]) p141 += o141[p141] + 1; p141++; } else break; }
        verifie(String.fromCharCode(...o141.subarray(0, 6)) === "GIF89a" && n141 >= 1 && n141 <= 8 && cs141 === 100 && o141[p141 - 1] === 0x3b && p141 === o141.length, "une seconde du film sort en image animée (gif : " + n141 + " images, " + cs141 / 100 + " s, " + Math.round(gif141.size / 1024) + " Ko)"); }
      { const nt141 = S.projet().t.length; await S.va(.5); await calme141(S); S.E.gestes.sousTitre("ici"); await calme141(S); verifie(S.projet().t.length === nt141 + 1 && S.projet().t.some(i => i.st) && !!A141(".tp-t.sous"), "un sous-titre se pose au curseur, sur sa ligne à lui"); S.annule(); await calme141(S); verifie(S.projet().t.length === nt141, "… et s'annule d'un pas"); }
      // le montage, gardé puis repris
      verifie(S.change(), "le film se sait pas gardé"); S.demandeFerme(); await attends(() => A141(".at-dial"), "la question avant de fermer"); A141('.at-dial [data-r=""]').click(); verifie(A141(), "« Rester » : le Studio reste ouvert"); const fait141 = JSON.stringify(S.projet());
      if (lit141) {
        verifie(await S.gardeMontage() && !S.change(), "le montage se garde" + (S.rate ? " (" + S.rate + ")" : "")); await S.demandeFerme(); await attends(() => !A141(), "fermé sans question"); await attends(() => atelierMontage(vi141.k) && document.querySelector('.xp .xp-fiche [data-f="reprise"]'), "« Reprendre le montage » sur la fiche de la vidéo", 8000); document.querySelector('.xp .xp-fiche [data-f="reprise"]').click();
        await attends(() => A141() && atelierOuvre.seance() !== S && (A141(".at-dial") || atelierOuvre.seance().projet && atelierOuvre.seance().projet().c.length), "le montage rouvert", 30000); S141 = atelierOuvre.seance(); await calme141(S141); verifie(JSON.stringify(S141.projet()) === fait141, "le montage revient tel qu'il était");
        await clic141('.at-gestes [data-a="menu"]'); await clic141('.st-menu [data-m="montages"]'); await attends(() => A141(".at-montages [data-j]"), "la liste des montages"); const q = () => [...document.querySelectorAll(".at .at-montages li")].find(l => l.textContent.includes(vi141.titre)) || A141(".at-montages li"), ou = atelierMontage(vi141.k); q().querySelector("[data-j]").click(); await new Promise(f => setTimeout(f, 200)); q().querySelector("[data-j]").click(); await attends(() => !atelierMontage(vi141.k), "oublié (" + ou + ")", 8000); const c = A141(".at-dial [data-r=\"\"]"); if (c) c.click();
      }
    } catch (e) { if (!perdu141(S141) || S141.fini) throw e; bilan.studioVideo = "carte graphique perdue en route"; await adieu141("la carte graphique s'en va : le Studio vidéo le dit"); }
  } finally {
    const s = atelierOuvre.seance(); if (s) { if (s.oublie) s.oublie(); s.ferme(); } xpOuvre.ferme(); await new Promise(f => setTimeout(f, 1100)); if (avant141 == null) localStorage.removeItem("mep-film-brouillon"); else localStorage.setItem("mep-film-brouillon", avant141);
  }
  verifie(JSON.stringify(P) === P141 && !atelierOuvre.seance(), "Studio vidéo : la page n'a pas bougé");
}
// 250. Les menus qui savent tout faire (elements-menu.js, modeles-menus-plus.js) : leurs genres et leurs vraies images dans « Ajouter », l'effet au survol, les sous-menus à côté
// d'une colonne, le volet ☰, une barre tenue en bas du téléphone sur toutes les pages, les repères de la page, les images d'exemple dessinées par le logiciel.
{
  choisit(null); range(); const P250 = JSON.stringify(P), n250 = pile.length, k250 = clePartout(), e250 = JSON.stringify(store.pages[k250] || null), sales250 = [...sales], err250 = erreursJs.length;
  const dort250 = n => new Promise(f => setTimeout(f, n)), pose250 = id => { choisit(null); NOUVEAUX["mod:" + id](); return sel; }, css250 = (e, q) => win.getComputedStyle(e, q);
  try {
    const f250 = voletAjouter.querySelector('section[data-fam="Menus et repères"]'), g250 = [...f250.querySelectorAll("h3[data-gr]")], im250 = [...f250.querySelectorAll('[data-n^="mod:menu-"] img')];
    verifie(g250.length >= 8 && im250.length >= 100, "les menus sont rangés par genres, avec leur vraie image (" + g250.length + " genres, " + im250.length + " images)");
    const i250 = new Image(); i250.src = im250[0].src; await i250.decode().catch(() => {}); verifie(i250.naturalWidth > 20, "l'image d'un modèle se lit (" + i250.naturalWidth + " × " + i250.naturalHeight + ")");
    const x250 = new Image(); x250.src = exemple(3); await x250.decode().catch(() => {}); verifie(x250.naturalWidth > 20, "une image d'exemple, dessinée par le logiciel, se lit (" + x250.naturalWidth + " × " + x250.naturalHeight + ")");
    const c250 = pose250("menu-centre"), l250 = trouve(c250).querySelector(".mepw-liens>li:last-child>a"); passe(4000); const avant = css250(l250, "::after").transform; l250.classList.add("mepw-sur"); const plein250 = () => /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(css250(l250, "::after").transform);
    for (let k = 0; k < 50 && !plein250(); k++) await dort250(100);      // une machine chargée montre ses images en retard
    verifie(avant === "matrix(0, 0, 0, 1, 0, 0)" && plein250(), "l'effet au survol se montre dans l'appli (" + avant + " puis " + css250(l250, "::after").transform + ")");
    const s250 = doc.querySelectorAll("mep-s").length, r250 = trouve(pose250("menu-rail-symboles")); ajout().data.items[1].sous = [{ l: "Un", href: "#" }, { l: "Deux", href: "#" }]; finListe(); const r2 = trouve(sel), li = r2.querySelector(".mepw-parent");
    verifie(/^(BODY|MEP-C)$/.test(r2.parentElement.tagName) && ajout().dans === "body" && doc.querySelectorAll("mep-s").length === s250 && css250(r2).position === "fixed", "la colonne de symboles se tient à l'écran, sur toutes les pages, sans ajouter de section");
    const so = li.querySelector(".mepw-sous"), ferme = css250(so).display; li.classList.add("mepw-ouvert"); const q = so.getBoundingClientRect(), qr = r2.getBoundingClientRect();
    verifie(ferme === "none" && q.width > 100 && q.left >= qr.right - 30 && q.right < win.innerWidth, "son sous-menu s'ouvre à côté d'elle (" + Math.round(qr.right) + " puis " + Math.round(q.left) + " px)");
    for (const id of ["menu-cercle", "menu-rideaux", "menu-carte"]) {
      const n = trouve(pose250(id)).querySelector(".mepw-menu"); passe(3000); const f = n.__mwVolet(true); await dort250(900); const o = doc.querySelector("mep-o.mepw-volet"), d = o && o.firstElementChild.getBoundingClientRect(), a = o && o.querySelector("ul a");
      verifie(!!a && a.getClientRects().length > 0 && d.left > -2 && d.right < win.innerWidth + 2 && d.height > 120, "le volet « " + id.slice(5) + " » s'ouvre dans l'écran (" + (d && [d.left, d.top, d.right, d.bottom].map(Math.round).join(" ")) + ")"); f(); doc.querySelectorAll("mep-o.mepw-volet").forEach(x => x.remove()); doc.documentElement.style.overflow = "";
    }
    const p250 = trouve(pose250("menu-points")), pt = p250.querySelectorAll("li").length; verifie(pt > 1 && css250(p250).position === "fixed", "les repères trouvent les parties de la page (" + pt + ")");
    choisit(null); document.querySelector('#appareil [data-v="m"]').click(); await attends(() => appareil === "m" && doc.documentElement.clientWidth < 500, "vue téléphone", 8000);
    const b250 = trouve(pose250("menu-barre-tel")), qb = b250.getBoundingClientRect(); verifie(css250(b250).position === "fixed" && Math.abs(qb.bottom - win.innerHeight) < 2 && qb.width > doc.documentElement.clientWidth - 3, "au téléphone, la barre de symboles tient en bas de l'écran (" + Math.round(qb.bottom) + " sur " + win.innerHeight + " px)");
    document.querySelector('#appareil [data-v="d"]').click(); await attends(() => appareil === "d" && doc.documentElement.clientWidth > 900, "vue ordinateur", 8000);
    const b2 = doc.querySelector('mep-a[data-id="' + b250.dataset.id + '"]'); verifie(!!b2 && css250(b2).display === "none", "sur ordinateur, elle ne se montre pas");
  } finally {
    if (appareil !== "d") { document.querySelector('#appareil [data-v="d"]').click(); await dort250(900); }
    doc.querySelectorAll("mep-o.mepw-volet").forEach(x => x.remove()); doc.documentElement.classList.remove("mep-passe"); choisit(null); while (pile.length > n250) recule(pile, avenir); choisit(null);
    if (e250 === "null") delete store.pages[k250]; else store.pages[k250] = JSON.parse(e250); sales = new Set(sales250); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P250 && erreursJs.length === err250, "menus : tout annulé, la page est comme avant, sans erreur (" + erreursJs.slice(err250).slice(0, 2).join(" ; ") + ")");
}
// 312. Les textes qui se mettent à jour seuls et les signes à insérer (plus-vif.js, plus-vif-volet.js)
{
  choisit(null); range(); const P312 = JSON.stringify(P), n312 = pile.length, dort312 = ms => new Promise(f => setTimeout(f, ms)), defile312 = win.scrollY, an312 = new Date().getFullYear();
  const met312 = (q, v) => { const i = panneau.querySelector(q); verifie(!!i, "la case " + q); i.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })); i.focus(); i.value = v; i.dispatchEvent(new Event("change", { bubbles: true })); };
  try {
    win.scrollTo({ top: 0, behavior: "instant" }); ajoute("texte", { html: "© {année} Compagnie" }, 360, 50, { c: {} }); const s312 = sel; rubVoulue = "texte"; peint();
    verifie(trouve(s312).textContent === `© ${an312} Compagnie`, "l'année se voit sur la page (" + trouve(s312).textContent + ")"); verifie(ajoutDe(s312).data.html === "© {année} Compagnie", "le texte enregistré garde ses accolades"); verifie(new RegExp("année \\(" + an312).test((panneau.querySelector(".vif-note") || {}).textContent || ""), "le volet dit ce qui se met à jour seul");
    texte(trouve(s312)); await dort312(60); verifie(enTexte && enTexte.textContent === "© {année} Compagnie", "quand on écrit, le mot entre accolades revient"); { const r = doc.createRange(), q = win.getSelection(); r.selectNodeContents(enTexte); r.collapse(false); q.removeAllRanges(); q.addRange(r); }
    met312('[data-vif="jour"]', "saison"); verifie(/Compagnie\{saison\}$/.test(enTexte ? enTexte.textContent : ""), "la saison s'insère à la fin (" + (enTexte && enTexte.textContent) + ")"); met312('[data-vif="signe"]', "★"); verifie(/\{saison\}★$/.test(enTexte ? enTexte.textContent : ""), "un signe aussi");
    met312('[data-vif="jour"]', "délai"); const b312 = panneau.querySelector(".vif-date"); verifie(b312 && !b312.hidden, "un délai demande son jour"); { const d = new Date(), i = b312.querySelector("input"); d.setDate(d.getDate() + 5); i.value = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); i.dispatchEvent(new Event("input", { bubbles: true })); }
    verifie(/dans 5 jours/.test(b312.textContent), "et dit ce que cela donne (" + b312.querySelector("p").textContent + ")"); b312.querySelector("button").click(); verifie(/\{délai [\d.]+\}$/.test(enTexte ? enTexte.textContent : ""), "il s'insère"); finTexte(); tientTexte = false; await dort312(40);
    verifie(new RegExp(`^© ${an312} Compagnie\\d{4}-\\d{4}★dans 5 jours$`).test(trouve(s312).textContent), "le texte fini montre ses valeurs (" + trouve(s312).textContent + ")"); verifie(out312().includes(s312), "et la page du site reçoit son repère");
    function out312() { return compile(P.el, P.aj, P.ord, P.sec, P.cop).vifs || []; }
  } finally { if (enTexte) finTexte(); tientTexte = false; choisit(null); while (pile.length > n312) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile312, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P312, "textes vivants : tout annulé, la page est comme avant");
}

// 313. Un fond fait de plusieurs images qui se suivent (plus-diapo.js, plus-diapo-vit.js) : il se règle dans le volet, tourne en « Naviguer », s'arrête dans l'éditeur
{
  choisit(null); range(); const P313 = JSON.stringify(P), n313 = pile.length, dort313 = ms => new Promise(f => setTimeout(f, ms)), defile313 = win.scrollY, choisir313 = choisirPhoto, clic313 = q => { const b = panneau.querySelector(q); verifie(!!b, "le bouton " + q); b.click(); };
  const teinte313 = c => { const k = document.createElement("canvas"); k.width = k.height = 8; const x = k.getContext("2d"); x.fillStyle = c; x.fillRect(0, 0, 8, 8); return k.toDataURL(); }, L313 = ["#c8102e", "#14387f", "#f5b82e"].map(teinte313);
  try {
    choisirPhoto = (suite, plusieurs) => plusieurs ? suite(L313, [null, null, null]) : suite(L313[0], null);
    NOUVEAUX.section(); await dort313(60); const s313 = sel; rubVoulue = "fond"; peint(); clic313("[data-act=diaPlus]"); await dort313(60); const b313 = () => [...trouve(s313).querySelectorAll("mep-b>i.dia>b")], op313 = () => b313().map(x => win.getComputedStyle(x).opacity).join("");
    verifie(b313().length === 3 && op313() === "100" && P.el[s313].c.dia.l.length === 2, "trois images, la première se voit (" + op313() + ")"); clic313('[data-act=diaVue][data-v="1"]'); await dort313(30); verifie(op313() === "110", "choisie dans le volet, la deuxième se voit (" + op313() + ")"); clic313('[data-act=diaVue][data-v="1"]');
    Object.assign(P.el[s313].c.dia, { d: 1, f: 0.3, t: "biais", m: "tour" }); rendu(); valide(); peint(); choisit(null); trouve(s313).scrollIntoView({ behavior: "instant", block: "center" });
    const calme313 = win.matchMedia("(prefers-reduced-motion:reduce)").matches, dessus313 = () => { let m = -1, z = -1; b313().forEach((x, i) => { const c = win.getComputedStyle(x), q = +c.zIndex || 0; if (+c.opacity > 0.9 && q > z) { m = i; z = q; } }); return m; };
    passeMode("nav"); if (!calme313) { await attends(() => dessus313() === 1, "la deuxième image arrive", 20000); verifie(/polygon/.test(win.getComputedStyle(b313()[1]).clipPath), "en biais"); await attends(() => dessus313() === 2, "puis la troisième", 20000); await attends(() => dessus313() === 0, "et la première revient", 20000); } verifie(true, "en « Naviguer », les images se suivent");
    passeMode("edit"); await dort313(40); verifie(op313() === "100", "de retour dans l'éditeur, la première (" + op313() + ")");
  } finally { choisirPhoto = choisir313; if (mode !== "edit") passeMode("edit"); choisit(null); while (pile.length > n313) recule(pile, avenir); choisit(null); peint(); win.scrollTo({ top: defile313, behavior: "instant" }); }
  verifie(JSON.stringify(P) === P313 && !doc.querySelector("mep-b>i.dia"), "diaporama de fond : tout annulé, la page est comme avant");
}

// 314. Ce que la fiche d'une page règle en plus (plus-page.js), et les arrêts sur les sections, la copie des images gênée, le lien qui enregistre (navigation.js, plus-medias-volet.js)
{
  choisit(null); range(); const P314 = JSON.stringify(P), n314 = pile.length, dort314 = ms => new Promise(f => setTimeout(f, ms)), f314 = pagesVersion().find(f => !/^(index|404)/.test(f)), avant314 = JSON.stringify(fichePage(f314) || {});
  const met314 = (k, v) => { const e = dlg.querySelector(`[data-c="${k}"]`); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
  try {
    fenetreReglages(f314); await dort314(120); met314("titre", "Un titre d'essai"); met314("ptitre", "Pour un partage"); met314("langue", "de");
    verifie(dlg.querySelector("[data-pg-titre]").textContent === "Un titre d'essai" && dlg.querySelector("[data-pg-ptitre]").textContent === "Pour un partage", "l'aperçu de Google et du partage suit ce qu'on écrit");
    met314("renvoi", f314); dlg.querySelector("[data-ok]").click(); verifie(dlg.open, "une page n'envoie pas vers elle-même"); met314("renvoi", "index.html"); dlg.querySelector("[data-ok]").click(); await dort314(60);
    const p314 = fichePage(f314); verifie(!dlg.open && p314.ptitre === "Pour un partage" && p314.langue === "de" && p314.renvoi === "index.html" && !("teinte" in p314), "la fiche garde le partage, la langue et le renvoi (" + JSON.stringify(p314) + ")");
    rubVoulue = "nav"; choisit(doc.body); const snap314 = panneau.querySelector('[data-k="c.snap"][data-v="ferme"]'); verifie(!!snap314, "« S'arrêter sur les sections » est dans « Navigation »"); snap314.click(); await dort314(40); panneau.querySelector('[data-k="c.prot"]').click(); await dort314(40);
    const type314 = () => win.getComputedStyle(doc.documentElement).scrollSnapType; verifie(!/mandatory/.test(type314()), "rien ne s'aimante pendant qu'on édite (" + type314() + ")"); passeMode("nav"); await dort314(60); verifie(/mandatory/.test(type314()), "en « Naviguer », la page s'arrête sur les sections (" + type314() + ")");
    const i314 = doc.querySelector("main img"), droit314 = e => { const x = new win.MouseEvent("contextmenu", { bubbles: true, cancelable: true }); e.dispatchEvent(x); return x.defaultPrevented; }; if (i314) verifie(droit314(i314), "le clic droit sur une image ne propose plus de l'enregistrer"); passeMode("edit"); choisit(null);
    NOUVEAUX.section(); await dort314(60); ajoute("bouton", { html: "Le dossier", href: "../fichiers/dossier.pdf" }, 100, 60); await dort314(40); const b314 = sel; rubVoulue = "lien"; peint(); const dl314 = panneau.querySelector('[data-k="a.dl"]'); verifie(!!dl314, "un fichier du site peut s'enregistrer au lieu de s'ouvrir"); dl314.click(); await dort314(40); verifie(trouve(b314).querySelector("a").hasAttribute("download"), "le lien enregistre le fichier");
  } finally { if (dlg.open) dlg.querySelector("[data-x]").click(); if (mode !== "edit") passeMode("edit"); choisit(null); while (pile.length > n314) recule(pile, avenir); for (let i = 0; i < 4 && JSON.stringify(fichePage(f314) || {}) !== avant314; i++) recule(pile, avenir);      /* ce qui ne touche pas la page ouverte (une fiche) est dans le même fil, mais pas dans « pile » */
    await dort314(60); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P314 && JSON.stringify(fichePage(f314) || {}) === avant314, "réglages de page : tout annulé, comme avant");
}

// 315. « Vérifier le site » (plus-verifie.js) : des défauts posés exprès sont trouvés, la fenêtre mène à l'objet, règle ce qui se règle d'un mot, et suit ce qu'on corrige ; le rôle d'un texte
{
  choisit(null); range(); const P315 = JSON.stringify(P), n315 = pile.length, dort315 = ms => new Promise(f => setTimeout(f, ms)), m315 = appareil; let l315, r315;
  const pose315 = (type, data, y, c, hm) => { ajoute(type, data, 240, 60, { g: { fs: 18 }, c }); const it = P.el[sel]; Object.assign(it.d, { acc: "c", x: -300, y }); Object.assign(it.m, { acc: "c", x: -120, y, w: 240, fs: 18 }, hm); return sel; };
  const la315 = (k, s) => Verifie.resultat().L.some(x => x.r === k && x.s === s), attend315 = async (f, n) => { for (let i = 0; i < (n || 100); i++) { if (f()) return true; await dort315(100); } return false; };
  try {
    NOUVEAUX.section(); await dort315(40); const S315 = sel, i315 = itemDe(S315, true); i315.c.bg = "#101010"; i315.d.h = i315.m.h = 900; rendu();
    const vide315 = pose315("bouton", { html: "Par ici", href: "#" }, 20), mort315 = pose315("bouton", { html: "Par là", href: "nulle-part.html" }, 110), bon315 = pose315("bouton", { html: "Accueil", href: "index.html" }, 200);
    const noir315 = pose315("texte", { html: "Écrit presque noir sur noir" }, 290, { color: "#1b1b1b" }), clair315 = pose315("texte", { html: "Écrit en blanc" }, 380, { color: "#ffffff" }), sort315 = pose315("texte", { html: "Une phrase qui sort" }, 470, { color: "#ffffff" }, { x: 90 });
    const src315 = ([...doc.images].map(i => i.getAttribute("src")).find(x => /\.(webp|jpe?g|png)$/.test(x || ""))) || "../photos/essai.webp", im315 = pose315("image", { src: src315 }, 560); rendu(); valide(); choisit(null);
    l315 = await Verifie.ouvre(); r315 = Verifie.racine(); verifie(!!r315 && !document.querySelector(".vrf-cadre"), "« Vérifier le site » passe la page en revue, sans laisser de cadre derrière lui");
    verifie(la315("vide", vide315) && la315("mort", mort315), "un lien vide et un lien vers une page qui n'existe pas sont trouvés (" + l315.map(x => x.r).join(",") + ")"); verifie(la315("lit", noir315) && !la315("lit", clair315), "un texte noir sur noir est trouvé, le blanc passe");
    verifie(la315("dehors", sort315) && l315.find(x => x.s === sort315 && x.r === "dehors").qs.join() === "m", "un texte qui sort de l'écran au téléphone est trouvé, et seulement là"); verifie(!l315.some(x => x.s === bon315), "rien à dire d'un bouton qui marche");
    verifie(la315("alt", im315) || la315("absente", im315), "une image sans description est trouvée");
    const ligne315 = k => r315.querySelector(`[data-i="${Verifie.resultat().L.findIndex(x => x.r === k[0] && x.s === k[1])}"]`), e315 = ligne315(["alt", im315]);
    if (e315) { e315.querySelector("[data-dire]").value = "Un fil tendu"; e315.querySelector('[data-a="garde"]').click(); await dort315(60); verifie(ajoutDe(im315).data.alt === "Un fil tendu" && !la315("alt", im315), "la description s'écrit dans la fenêtre"); }
    ligne315(["dehors", sort315]).querySelector('[data-a="va"]').click(); verifie(await attend315(() => appareil === "m" && sel === sort315), "« Voir » passe au téléphone et choisit l'objet"); await attend315(() => !Verifie.resultat().occupe);
    P.el[sort315].m.x = -120; rendu(); valide(); verifie(await attend315(() => !la315("dehors", sort315)), "l'objet remis en place, la ligne s'en va toute seule");
    choisit(trouve(clair315)); rubVoulue = "texte"; peint(); const ro315 = panneau.querySelector('[data-k="a.niv"]'); ro315.value = "2"; ro315.dispatchEvent(new Event("change", { bubbles: true })); await dort315(40);
    verifie(!!trouve(clair315).querySelector('[role="heading"][aria-level="2"]') && win.getComputedStyle(trouve(clair315).firstElementChild).fontSize === "18px", "un texte peut dire qu'il est un titre, sans changer d'allure");
  } finally { ATELIER_FENETRE.ferme("verifie"); if (appareil !== m315) document.querySelector(`#appareil [data-v="${m315}"]`).click(); await dort315(300); choisit(null); while (pile.length > n315) recule(pile, avenir); await dort315(60); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P315, "« Vérifier le site » : tout annulé, la page est comme avant");
}

// 316. Les sous-titres d'une vidéo (plus-soustitres.js, plus-soustitres-volet.js) : les fichiers .srt et .vtt, la fenêtre où on les tape, deux langues, le bouton du visiteur
{
  choisit(null); range(); const P316 = JSON.stringify(P), n316 = pile.length, dort316 = ms => new Promise(f => setTimeout(f, ms)); let w316;
  const srt316 = "1\r\n00:00:01,000 --> 00:00:03,500\r\n<i>Bonjour</i> à tous\r\nsuite\r\n\r\n2\r\n00:01:03,250 --> 00:01:05,000\r\nAu revoir &amp; merci\r\n", lu316 = SousTitres.depuis(srt316), dit316 = (e, v) => { e.value = v; e.dispatchEvent(new (e.ownerDocument.defaultView.Event)("change", { bubbles: true })); };
  verifie(JSON.stringify(lu316) === '[[1,3.5,"Bonjour à tous\\nsuite"],[63.25,65,"Au revoir & merci"]]' && JSON.stringify(SousTitres.depuis(SousTitres.enVtt(lu316))) === JSON.stringify(lu316) && SousTitres.depuis("Une recette") === null, "un fichier .srt se lit, s'écrit en .vtt et revient pareil");
  try {
    ajoute("film", { source: "fichier", src: "../videos/essai-316.mp4", commandes: true }, 480, 270); const s316 = sel, l316 = () => P.el[s316].c.vd.st.l; await dort316(60); await SousTitres.ouvre();
    for (let i = 0; i < 50 && !(w316 = SousTitres.fenetre()); i++) await dort316(60); verifie(!!w316 && !!w316.querySelector(".st-ecran video"), "« Écrire, corriger… » ouvre la fenêtre, avec la vidéo"); await dort316(60);
    w316.querySelector("[data-st=ici]").click(); await dort316(40); dit316(w316.querySelector(".st-liste textarea"), "Première phrase"); dit316(w316.querySelector('.st-liste [data-k="1"]'), "0:02,5");
    verifie(l316().length === 1 && JSON.stringify(l316()[0].c) === '[[0,2.5,"Première phrase"]]', "une phrase tapée est gardée avec ses temps (" + JSON.stringify(l316()) + ")"); const o316 = trouve(s316).querySelector("mep-st");
    verifie(!!o316 && o316.textContent === "Première phrase" && o316.getBoundingClientRect().bottom <= trouve(s316).getBoundingClientRect().bottom + 1, "elle se voit sur la vidéo, dans la page"); verifie(etiquette(trouve(s316)) === "Vidéo", "le calque s'appelle toujours « Vidéo »");
    dit316(w316.querySelector("[data-st-lg]"), "+"); dit316(w316.querySelector("[data-st-nl]"), "en"); await dort316(60); verifie(l316().length === 2 && l316()[1].g === "en" && l316()[1].c[0][1] === 2.5, "une deuxième langue reprend les temps"); dit316(w316.querySelector(".st-liste textarea"), "First line"); await dort316(60);
    passeMode("nav"); await dort316(400); const b316 = trouve(s316).querySelector('[aria-label="Sous-titres"]'); if (b316) b316.click(); const m316 = [...trouve(s316).querySelectorAll("[role=menuitemradio]")]; verifie(m316.map(x => x.textContent).join() === "Français,English,Sans sous-titres", "le visiteur choisit sa langue, ou aucune (" + m316.map(x => x.textContent) + ")");
    if (m316[1]) m316[1].click(); await dort316(60); verifie(trouve(s316).querySelector("mep-st").textContent === "First line", "et la voit aussitôt"); try { win.localStorage.removeItem("mep-sous-titres"); } catch (e) {}
  } finally { ATELIER_FENETRE.ferme("soustitres"); passeMode("edit"); await dort316(300); choisit(null); while (pile.length > n316) recule(pile, avenir); await dort316(60); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P316 && !doc.querySelector("mep-st"), "les sous-titres : tout annulé, la page est comme avant");
}

// 317. Un texte écrit dans une forme, une image que le texte contourne (plus-contour.js, plus-contour-volet.js)
{
  choisit(null); range(); const P317 = JSON.stringify(P), n317 = pile.length, dort317 = ms => new Promise(f => setTimeout(f, ms));
  const mots317 = "Sur le fil tendu entre deux platanes, une personne avance à pas comptés. En bas, la place s'est tue. Il y a le bruit d'une fontaine, un vélo qu'on pose contre un mur, et cette corde qui chante un peu quand le vent la prend. Elle s'arrête au milieu, plie les genoux, regarde la ville par-dessus les toits, puis repart sans se presser.";
  const lignes317 = s => { const e = trouve(s), o = e.getBoundingClientRect(), r = doc.createRange(), L = new Map(); r.selectNodeContents(e.querySelector(":scope>div") || e); [...r.getClientRects()].forEach(q => { if (q.width < 2) return; const k = Math.round(q.top - o.top), a = L.get(k) || [1e9, 0]; L.set(k, [Math.min(a[0], q.left - o.left), Math.max(a[1], q.right - o.left)]); }); return [...L].sort((a, b) => a[0] - b[0]).map(x => x[1]); };
  try {
    NOUVEAUX.section(); await dort317(40); itemDe(sel, true).d.h = 900; rendu(); ajoute("texte", { html: mots317 }, 400, 60, { g: { fs: 17, lh: 1.5 } }); const s317 = sel, e317 = () => trouve(s317); rubVoulue = "texte"; peint(); await dort317(60);
    const clic317 = k => { panneau.querySelector(`[data-act="tfForme"][data-v="${k}"]`).click(); return dort317(80); }; await clic317("rond"); let l317 = lignes317(s317), m317 = l317[Math.floor(l317.length / 2)];
    verifie(l317.length > 6 && m317[1] - m317[0] > (l317[0][1] - l317[0][0]) * 1.5 && Math.abs(e317().offsetWidth / e317().offsetHeight - 1) < 0.12, "un texte s'écrit dans un rond, aussi haut que large (" + [l317.length, e317().offsetWidth, e317().offsetHeight] + ")");
    const h317 = e317().offsetHeight; ajoutDe(s317).data.html = mots317.slice(0, 170); rendu(); await dort317(60); verifie(e317().offsetHeight < h317 * 0.85, "moins de texte : le rond se fait plus petit"); ajoutDe(s317).data.html = mots317;
    await clic317("penche"); l317 = lignes317(s317); verifie(l317[0][0] > l317[l317.length - 1][0] + 30 && l317[0][1] > 0, "ses bords peuvent pencher (" + Math.round(l317[0][0]) + " puis " + Math.round(l317[l317.length - 1][0]) + " px)"); await clic317(""); verifie(!P.el[s317].c.tf && !e317().style.getPropertyValue("--mep-cfh"), "« Aucune » n'en laisse rien");
    P.el[s317].d.w = 400; P.el[s317].c = { imt: { s: "../photos/essai-317.webp", k: 90, l: 40, t: "Un fil" } }; rendu(); valide(); peint(); await dort317(60); l317 = lignes317(s317); verifie(l317[0][0] >= 170 && l317[l317.length - 1][0] < 6, "un texte passe à côté d'une image, puis dessous (" + [l317[0][0], l317[l317.length - 1][0]].map(Math.round) + ")");
    P.el[s317].c.imt.co = "d"; P.el[s317].c.imt.y = 60; rendu(); await dort317(60); l317 = lignes317(s317); verifie(l317[0][1] > 300 && l317[4][1] < 250, "de l'autre côté, et commencée plus bas");
    const t317 = document.createElement("canvas"); t317.width = 100; t317.height = 50; const g317 = t317.getContext("2d"); g317.beginPath(); g317.moveTo(0, 0); g317.lineTo(100, 0); g317.lineTo(0, 50); g317.fill(); const c317 = await Contour.mesure(t317.toDataURL()); verifie(c317.k === 50 && c317.f === "image" && c317.pts[0][0] > 90 && c317.pts[c317.pts.length - 1][0] < 12, "une image au fond transparent donne son contour");
  } finally { choisit(null); while (pile.length > n317) recule(pile, avenir); await dort317(60); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P317, "formes et contours : tout annulé, la page est comme avant");
}

// 318. Le geste d'un bouton quand la souris arrive (plus-gestes.js) : les vignettes, le calque qu'il prend, ce qu'il devient sous la souris (montré par le mode « Survol »), tout seul
{
  choisit(null); range(); const P318 = JSON.stringify(P), n318 = pile.length, dort318 = ms => new Promise(f => setTimeout(f, ms)), calme318 = win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  try {
    NOUVEAUX.section(); await dort318(40); itemDe(sel, true).d.h = 300; rendu(); ajoute("bouton", { html: "Réserver", href: "contact.html" }, 180, 52, { c: { bg: "#9781ff", color: "#0b0a10" } }); const s318 = sel; rubVoulue = "bouton"; peint(); await dort318(40);
    const clic318 = k => { panneau.querySelector(`[data-act="gsChoisit"][data-v="${k}"]`).click(); return dort318(40); }, q318 = () => win.getComputedStyle(trouve(s318), "::after"), cale318 = async f => { await dort318(60); q318().transform; trouve(s318).getAnimations({ subtree: true }).forEach(a => { if (a.transitionProperty) a.finish(); }); return f(q318()); }, sous318 = async f => { const a = await cale318(f); montreSurvol(s318); let b = await cale318(f); for (let i = 0; i < 30 && b === a; i++) { await dort318(100); b = await cale318(f); } montreSurvol(null); await cale318(f); return [a, b]; };      // une machine chargée fait avancer les passages en retard, ou les fige : on les mène au bout
    verifie(panneau.querySelectorAll('[data-act="gsChoisit"]').length === Object.keys(GESTES_SURVOL).length + 1, "les gestes ont chacun leur vignette"); verifie(q318().content === "none", "un bouton neuf n'en a pas");
    await clic318("trait"); let r318 = await sous318(x => x.transform); verifie(q318().content === '""' && /matrix\(0,/.test(r318[0]) && /matrix\(1,|none/.test(r318[1]), "un trait se tire dessous (" + r318 + ")"); await clic318("coins"); r318 = await sous318(x => +x.opacity); verifie(r318[0] === 0 && r318[1] > 0.9, "des coins s'écartent (" + r318 + ")");
    await clic318("mots"); P.el[s318].c.gs.x = 'Oui ; "allons"'; rendu(); r318 = await sous318(x => +x.opacity); verifie(/Oui ; \\?"allons/.test(q318().content) && r318[0] === 0 && r318[1] > 0.9, "un autre texte vient, avec ses guillemets"); await clic318("reflet"); P.el[s318].c.gs.r = 2; rendu(); passeMode("nav"); await dort318(300); verifie(calme318 || q318().animationName === "mep-gs-reflet", "un reflet passe tout seul, toutes les deux secondes"); passeMode("edit"); await dort318(200);
    choisit(trouve(s318)); rubVoulue = "bouton"; peint(); P.el[s318].c.bd = { e: 3, s: "solid", deg: { c1: "#ff0000", c2: "#0000ff" } }; rendu(); verifie((calme318 && q318().content === "none") || q318().backgroundImage.includes("105deg") || win.getComputedStyle(trouve(s318), "::before").backgroundImage.includes("105deg"), "une bordure en dégradé lui laisse son calque"); await clic318(""); verifie(!P.el[s318].c.gs, "« Aucun » l'enlève");
  } finally { passeMode("edit"); await dort318(100); choisit(null); while (pile.length > n318) recule(pile, avenir); await dort318(60); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P318, "les gestes : tout annulé, la page est comme avant");
}

// 319. Ranger en figure, et répéter (plus-ranger.js, plus-ranger-volet.js) : une vignette par figure, le cercle est rond, il se règle, il se retrouve ; un bouton en huit exemplaires
// groupés, sur l'ordinateur et le téléphone, puis douze, puis plus un seul ; tout s'annule.
{
  choisit(null); range(); const P319 = JSON.stringify(P), n319 = pile.length, dort319 = ms => new Promise(f => setTimeout(f, ms)), moy319 = (l, j) => l.reduce((n, v) => n + v[j], 0) / l.length;
  const ou319 = l => l.map(s => { const r = rectPage(trouve(s)); return [(r.l + r.r) / 2, (r.t + r.b) / 2]; }), rayons319 = l => { const q = ou319(l), c = [moy319(q, 0), moy319(q, 1)]; return q.map(v => Math.hypot(v[0] - c[0], v[1] - c[1])); }, rond319 = (l, r) => rayons319(l).every(v => Math.abs(v - r) < 1.5);
  const case319 = (k, v) => { rubVoulue = "place"; peint(); const i = panneau.querySelector(`input[type=number][data-k="ens.rg.${k}"]`); i.value = v; i.dispatchEvent(new Event("input")); i.dispatchEvent(new Event("change")); return dort319(40); };
  try {
    NOUVEAUX.section(); await dort319(40); const S319 = sel; itemDe(S319, true).d.h = P.el[S319].m.h = 700; rendu(); const l319 = [];
    for (let i = 0; i < 6; i++) { choisit(trouve(S319)); ajoute("forme", { forme: "rect" }, 80, 50); l319.push(sel); const g = P.el[sel].d; delete g.acc; g.x = 20 + i * 90; g.y = 200; } rendu(); valide(); await dort319(40);
    Groupes.prends(l319, trouve(l319[0])); rubVoulue = "place"; peint(); await dort319(40);
    verifie(panneau.querySelectorAll("[data-act=rgFigure] svg").length === Object.keys(FIGURES_RANG).length, "une vignette par figure"); panneau.querySelector('[data-act=rgFigure][data-v="cercle"]').click(); await dort319(40);
    verifie(Ranger.figure().f === "cercle" && rond319(l319, Ranger.lis("r")), "six objets rangés en cercle (" + rayons319(l319).map(Math.round) + ")"); await case319("r", 150); verifie(rond319(l319, 150), "son rayon se règle (" + rayons319(l319).map(Math.round) + ")");
    await case319("pk", 50); verifie(P.el[l319[5]].d.sc === 0.5 && !P.el[l319[0]].d.sc, "le dernier deux fois plus petit"); panneau.querySelector('[data-act=rgFigure][data-v="grille"]').click(); await dort319(40); verifie(Ranger.figure().f === "grille" && P.el[l319[5]].d.sc === 0.5, "une autre figure garde le reste");
    choisit(trouve(S319)); ajoute("bouton", { html: "Encore", href: "#" }, 90, 40); const b319 = sel, k319 = P.aj.length, pas319 = pile.length; rubVoulue = "place"; peint(); panneau.querySelector('[data-act=rgRepete][data-v="cercle"]').click(); await dort319(60);
    verifie(sels.length === 8 && sel === b319 && P.aj.length === k319 + 7 && pile.length === pas319 + 1 && !!Groupes.exact(sels), "un bouton en huit exemplaires, groupés, en un seul pas"); verifie(new Set(sels.map(s => [P.el[s].m.x, P.el[s].m.y].join())).size === 8, "au téléphone aussi, chacun a sa place");
    await case319("n", 12); verifie(sels.length === 12 && rond319(sels, Ranger.lis("r")), "douze, toujours en cercle"); await case319("n", 3); verifie(sels.length === 3 && P.aj.length === k319 + 2, "puis trois"); for (let i = 0; i < 3; i++) Fil.agit(true); await dort319(40); verifie(P.aj.length === k319 && !P.el[b319].grp && !P.el[b319].d.rg, "« Annuler » ne laisse que lui");
  } finally { choisit(null); while (pile.length > n319) recule(pile, avenir); await dort319(60); choisit(null); peint(); }
  verifie(JSON.stringify(P) === P319, "ranger et répéter : tout annulé, la page est comme avant");
}

// 321. Ce que mep.py lit dans editeur/ pour écrire une page suit aussi dans l'appli (DU_SITE, fabrique/ouvrier.mjs) : sans cela, « Voir le site » et « Exporter » s'arrêtent dès qu'une page s'en sert
{
  const t321 = async u => { const r = await fetch(u); return r.ok ? r.text() : ""; }, [m321, o321] = await Promise.all([t321("fabrique/mep.py"), t321("fabrique/ouvrier.mjs")]), suit321 = new Set([...o321.slice(o321.indexOf("const DU_SITE")).split("];")[0].matchAll(/"([\w-]+\.js)"/g)].map(x => x[1]));
  const lus321 = [...new Set([...m321.matchAll(/HERE, "editeur", "([\w-]+\.js)"/g)].map(x => x[1]))], sans321 = lus321.filter(f => !suit321.has(f)); verifie(lus321.length > 15 && !sans321.length, "les fichiers des pages suivent dans l'appli (" + lus321.length + " ; oubliés : " + sans321.join(" ") + ")");
}

// 320. La molette sur la page (molette, editeur.js) : c'est l'appli qui fait défiler la page, et le cadre de sélection a bougé avec elle au même
// moment, sans attendre l'image suivante (dans Safari, le cadre traînait derrière la page puis la rattrapait). Une boîte qui défile elle-même garde sa molette.
{
  win.scrollTo({ top: 0, behavior: "instant" }); const z320 = doc.querySelector("main section");
  choisit(z320); calqueAJour();
  const ecart320 = () => { const f = frame.getBoundingClientRect(), r = z320.getBoundingClientRect(), q = document.querySelector("#calque .boite:not(.survol)").getBoundingClientRect(); return Math.round(q.top - (f.top + r.top * zoom)); };
  const e0 = ecart320(), tourne320 = (cible, dy) => { const w = new win.WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true, view: win }); cible.dispatchEvent(w); return w.defaultPrevented; };
  const pris320 = tourne320(z320, 300), y320 = win.scrollY, e1 = ecart320();
  verifie(pris320 && y320 > 250 && Math.abs(e1 - e0) <= 1, "la molette fait défiler la page, et le cadre de sélection bouge avec elle au même moment (" + [pris320, y320, e0, e1] + ")");
  const b320 = doc.createElement("div"); b320.style.cssText = "position:fixed;left:0;top:0;width:200px;height:120px;overflow:auto;z-index:9"; b320.innerHTML = '<div style="height:600px"></div>'; doc.body.appendChild(b320);
  const libre320 = !tourne320(b320.firstChild, 100); b320.remove();
  verifie(libre320 && win.scrollY === y320, "au-dessus d'une boîte qui défile elle-même, la molette lui est laissée");
  choisit(null); win.scrollTo({ top: 0, behavior: "instant" }); peint();
}
// 251. Les agendas (elements-agenda.js, modeles-agendas.js) : leurs genres et leurs vraies images, la section qui suit la hauteur de son agenda (hauteurs.js), changer de modèle sans perdre
// ses dates, moins de dates au téléphone, l'écriture qui se lit sur toutes les couleurs, et un modèle posé sur un site à fond clair (lisibles.js).
{
  choisit(null); range(); const P251 = JSON.stringify(P), n251 = pile.length, k251 = clePartout(), e251 = JSON.stringify(store.pages[k251] || null), sales251 = [...sales], err251 = erreursJs.length;
  const dort251 = n => new Promise(f => setTimeout(f, n)), css251 = e => win.getComputedStyle(e), pose251 = id => { const a = new Set(P.aj.map(x => x.id)); choisit(null); NOUVEAUX["mod:" + id](); return cleAjout(P.aj.find(x => !a.has(x.id) && x.type === "agenda")); };
  const aj251 = k => P.aj.find(a => cleAjout(a) === k), sec251 = k => trouve(aj251(k).dans), vues251 = k => [...trouve(k).querySelectorAll(".mepw-ev")].filter(e => e.getClientRects().length).length;
  const jusque251 = async f => { for (let k = 0; k < 40 && !f(); k++) await dort251(100); return f(); };      // une machine chargée mesure en retard
  const lum251 = v => { const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); c.fillStyle = v; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3).reduce((s, x, i) => { x /= 255; return s + [.2126, .7152, .0722][i] * (x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4)); }, .05); };
  const lu251 = (a, b) => { const x = lum251(a), y = lum251(b); return Math.round(Math.max(x, y) / Math.min(x, y) * 10) / 10; };
  try {
    const f = voletAjouter.querySelector('section[data-fam="Agenda"]'), g = [...f.querySelectorAll("h3[data-gr]")], im = [...f.querySelectorAll('[data-n^="mod:agenda-"] img')];
    verifie(g.length >= 6 && im.length >= 50, "les agendas sont rangés par genres, avec leur vraie image (" + g.length + " genres, " + im.length + " images)");
    const a1 = pose251("agenda-cartes"), tient = k => { const q = trouve(k); return q.offsetTop + q.offsetHeight <= sec251(k).offsetHeight + 1; }; await jusque251(() => tient(a1)); const h1 = sec251(a1).offsetHeight, v1 = vues251(a1);
    verifie(v1 >= 4 && tient(a1), "la section contient son agenda (" + v1 + " dates, " + trouve(a1).offsetHeight + " px dans " + h1 + ")");
    choisit(trouve(a1)); aj251(a1).data.n = 2; finListe(); await jusque251(() => sec251(a1).offsetHeight < h1 - 40);
    verifie(vues251(a1) === 2 && sec251(a1).offsetHeight < h1 - 40 && tient(a1), "avec deux dates, la section raccourcit toute seule (" + h1 + " puis " + sec251(a1).offsetHeight + " px)");
    recule(pile, avenir); await jusque251(() => Math.abs(sec251(a1).offsetHeight - h1) < 3); verifie(vues251(a1) === v1 && Math.abs(sec251(a1).offsetHeight - h1) < 3, "« Annuler » rend ses dates et sa hauteur (" + sec251(a1).offsetHeight + " px)");
    choisit(trouve(a1)); const it1 = JSON.stringify(aj251(a1).data.items), rate251 = [];
    for (const id of ["agenda-tampons", "agenda-departs", "agenda-affiches", "agenda-calendrier", "agenda-chemin", "agenda-billets"]) { agendaPrend(id); await jusque251(() => tient(a1)); if (JSON.stringify(aj251(a1).data.items) !== it1 || !tient(a1) || !vues251(a1)) rate251.push(id); }
    verifie(!rate251.length, "six modèles pris l'un après l'autre gardent les dates et tiennent dans la section (" + rate251.join(" ") + ")");
    agendaPrend("agenda-affiches"); await dort251(200); const v2 = trouve(a1).querySelector(".mepw-ev"), voile = [...v2.querySelectorAll("*")].some(e => ["", "::before", "::after"].some(q => /gradient/.test((win.getComputedStyle(e, q || null).maskImage || win.getComputedStyle(e, q || null).webkitMaskImage || "")))) || ["::before", "::after"].some(q => /gradient/.test(win.getComputedStyle(v2, q).maskImage || win.getComputedStyle(v2, q).webkitMaskImage || ""));
    verifie(voile, "le voile des affiches se fond dans la photo");
    // l'écriture des boutons suit la couleur d'accent, claire ou sombre
    const c251 = []; agendaPrend("agenda-cartes"); for (const c of ["#141414", "#ffe08a", "#1f7a9e", "#f4f4f4"]) { choisit(trouve(a1)); aj251(a1).data.ca = c; delete aj251(a1).data.bco; delete aj251(a1).data.bf; finListe(); await dort251(350); const b = trouve(a1).querySelector(".mepw-ev-b"); c251.push(b ? lu251(css251(b).color, css251(b).backgroundColor) : 0); }
    verifie(c251.every(x => x >= 3.5), "le texte des boutons se lit sur quatre couleurs (" + c251.join(" ") + ")");
    // au téléphone : moins de dates, et la section qui suit
    const a2 = pose251("agenda-chemin"); const d2 = vues251(a2); aj251(a2).data.nm = 2; finListe(); document.querySelector('#appareil [data-v="m"]').click(); await attends(() => appareil === "m" && doc.documentElement.clientWidth < 500, "vue téléphone", 8000); await jusque251(() => vues251(a2) === 2 && tient(a2));
    verifie(vues251(a2) === 2 && d2 > 2 && tient(a2), "au téléphone, deux dates au lieu de " + d2 + ", et la section les contient"); document.querySelector('#appareil [data-v="d"]').click(); await attends(() => appareil === "d" && doc.documentElement.clientWidth > 900, "vue ordinateur", 8000); await jusque251(() => vues251(a2) === d2); verifie(vues251(a2) === d2, "sur ordinateur, elles y sont toutes (" + vues251(a2) + ")");
    // un site à fond clair
    poseAmbiance(AMBIANCES.find(a => a.id === "amb-galerie")); await dort251(600); choisit(null); const av = new Set(P.sec.map(x => x.id)); NOUVEAUX["mod:sec-appel"](); const s3 = P.sec.find(x => !av.has(x.id)), t3 = trouve(cleSection(s3)).querySelector("mep-a h2,mep-a p,mep-a .mep-t") || trouve(cleSection(s3)).querySelector("mep-a"), l3 = lu251(css251(t3).color, css251(trouve(cleSection(s3))).backgroundColor);
    verifie(l3 >= 3, "une section toute faite se lit avec les couleurs d'un autre site (" + l3 + ")");
  } finally {
    if (appareil !== "d") { document.querySelector('#appareil [data-v="d"]').click(); await dort251(900); }
    choisit(null); while (pile.length > n251) recule(pile, avenir); choisit(null);
    if (e251 === "null") delete store.pages[k251]; else store.pages[k251] = JSON.parse(e251); sales = new Set(sales251); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P251 && erreursJs.length === err251, "agendas : tout annulé, la page est comme avant, sans erreur (" + erreursJs.slice(err251).slice(0, 2).join(" ; ") + ")");
}
// 252. Les sections toutes faites (modeles-sections-*.js) : leurs groupes et leurs vraies images, des objets qui se suivent sans se chevaucher une fois la police arrivée (lisibles.js),
// une section qui s'allonge quand on ouvre une question, un formulaire à l'allure du créateur, un pied de page commun. Tout s'annule.
{
  choisit(null); range(); const P252 = JSON.stringify(P), n252 = pile.length, k252 = clePartout(), e252 = JSON.stringify(store.pages[k252] || null), sales252 = [...sales], err252 = erreursJs.length, dort252 = n => new Promise(f => setTimeout(f, n));
  const jusque252 = async f => { for (let k = 0; k < 60 && !f(); k++) await dort252(100); return f(); };
  const pose252 = async id => { const a = new Set(P.sec.map(x => x.id)); choisit(null); NOUVEAUX["mod:sec-" + id](); if (dlg.hasAttribute("open")) { dlg.querySelector('[data-v="plus"]').click(); await dort252(80); } const n = P.sec.find(x => !a.has(x.id)); await dort252(60); await jusque252(() => !hautAttend); await dort252(160); return n && cleSection(n); };
  const objets252 = s => P.aj.filter(a => a.dans === s).map(a => [(P.el[cleAjout(a)] || {}).alias || a.type, trouve(cleAjout(a)), a]), nomme252 = (s, n) => (objets252(s).find(x => x[0] === n) || [])[1];
  try {
    const f = voletAjouter.querySelector('section[data-fam="Sections"]'), g = [...f.querySelectorAll("h3[data-gr] span")].map(x => x.textContent), im = [...f.querySelectorAll("[data-n] img")];
    verifie(g.length === ORDRE_GROUPES.Sections.length && g.every((x, i) => x === ORDRE_GROUPES.Sections[i]) && im.length >= 150, "les sections sont rangées en groupes, avec leur vraie image (" + g.length + " groupes, " + im.length + " images)");
    const rates = []; for (const id of ["marches", "grand-texte", "accrochage", "cassette", "equipe-liste", "revue-de-presse", "chiffres-barres", "chemin-tordu", "fiche-technique", "trois-billets", "questions-fiches", "coup-de-pouce", "carte-postale", "partenaires-mur"]) {
      const s = await pose252(id), e = s && trouve(s); if (!e) { rates.push(id + " : pas posée"); continue; } const b = e.getBoundingClientRect().bottom, trop = objets252(s).filter(x => /^(texte|bouton|formulaire|accordeon)$/.test(x[2].type) && x[1].getClientRects().length && x[1].getBoundingClientRect().bottom > b + 2);
      if (trop.length) rates.push(id + " : " + trop[0][0] + " dépasse"); recule(pile, avenir);
    }
    verifie(!rates.length && JSON.stringify(P.sec) === JSON.stringify(JSON.parse(P252).sec), "quatorze sections posées puis annulées d'un seul pas, rien n'en dépasse (" + rates.join(" ; ") + ")");
    const s1 = await pose252("note-d-intention"), t1 = nomme252(s1, "Texte"), g1 = nomme252(s1, "Signature"); const q1 = t1 && t1.getBoundingClientRect(), r1 = g1 && g1.getBoundingClientRect(), d1 = q1 && r1 && Math.round((r1.top + r1.bottom) / 2 - q1.bottom); verifie(d1 > 10, "la signature est sous le texte, une fois ses polices arrivées (" + d1 + " px)"); recule(pile, avenir);
    const s2 = await pose252("questions-fiches"), a2 = objets252(s2).find(x => x[2].type === "accordeon"), h2 = trouve(s2).offsetHeight; choisit(a2[1]); a2[2].data.items[0].texte = Array(6).fill(a2[2].data.items[0].texte).join(" "); finListe(); await jusque252(() => trouve(s2).offsetHeight > h2 + 60);
    verifie(trouve(s2).offsetHeight > h2 + 60, "une réponse six fois plus longue : la section s'allonge toute seule (" + h2 + " puis " + trouve(s2).offsetHeight + " px)"); recule(pile, avenir); await dort252(200); recule(pile, avenir);
    const s3 = await pose252("contact-bancal"), f3 = objets252(s3).find(x => x[2].type === "formulaire"); verifie(f3 && f3[2].data.fx && f3[1].querySelectorAll("input,textarea").length >= 3, "le formulaire bancal est un vrai formulaire du créateur"); recule(pile, avenir);
    const s4 = await pose252("pied-village"); verifie(s4 && P.sec.find(x => cleSection(x) === s4).partout && trouve(s4).querySelectorAll(".mepw-menu a").length >= 1, "le pied de page du village est commun à toutes les pages, avec le menu du site"); recule(pile, avenir);
  } finally {
    choisit(null); while (pile.length > n252) recule(pile, avenir); choisit(null);
    if (e252 === "null") delete store.pages[k252]; else store.pages[k252] = JSON.parse(e252); sales = new Set(sales252); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P252 && erreursJs.length === err252, "sections : tout annulé, la page est comme avant, sans erreur (" + erreursJs.slice(err252).slice(0, 2).join(" ; ") + ")");
}
// 253. Les pages toutes faites (modeles-pages.js) : leurs groupes et leurs images, chacune se décrit sans rien chercher en vain, « Nouvelle page » (chercher, choisir, le nom qui se
// remplit), la page qui vient de s'ouvrir se garnit, ses sections se suivent dans l'ordre et un seul « Annuler » les retire toutes.
{
  choisit(null); range(); const P253 = JSON.stringify(P), n253 = pile.length, sales253 = [...sales], err253 = erreursJs.length, dort253 = n => new Promise(f => setTimeout(f, n)), dit253 = console.warn, mots253 = [];
  const jusque253 = async f => { for (let k = 0; k < 60 && !f(); k++) await dort253(100); return f(); };
  try {
    const l = PagesModeles.liste(), f = voletAjouter.querySelector('section[data-fam="Pages entières"]'), g = [...f.querySelectorAll("h3[data-gr] span")].map(x => x.textContent);
    verifie(l.length >= 52 && g.length === ORDRE_GROUPES["Pages entières"].length && f.querySelectorAll("[data-n] img").length === l.length, "les pages entières sont dans « Ajouter », en groupes, avec leur image (" + l.length + " pages, " + g.length + " groupes)");
    console.warn = (...a) => { mots253.push(a.join(" ")); }; const vides = l.filter(m => { const d = m.fait(); return d.sorte !== "page" || !d.sections.length || d.sections.some(x => !PagesModeles.decrit(x)); }).map(m => m.id); console.warn = dit253;
    verifie(!vides.length && !mots253.length, "chaque page connaît toutes ses sections et tous leurs objets (" + vides.concat(mots253).slice(0, 3).join(" ; ") + ")");
    fenetreNouvelle(); const b = dlg.querySelector("[data-ms]"); await jusque253(() => b.querySelectorAll(".ms-carte[data-v]").length === l.length); dlg.querySelector('input[name="modele"][value="modele"]').click();
    const q = b.querySelector(".ms-cherche"); q.value = "ecole"; q.oninput({ target: q }); const vues = [...b.querySelectorAll(".ms-carte")].filter(x => !x.hidden); verifie(!b.hidden && vues.length && vues.length < 12 && vues.some(x => x.dataset.v === "page-pour-les-ecoles"), "« Nouvelle page » : chercher « ecole » garde les pages pour les écoles (" + vues.length + ")");
    b.querySelector('[data-v="page-tarifs"]').click(); verifie(dlg.querySelector("[data-nom]").value === MODELES["page-tarifs"].nom && !/^page\.html$/.test(dlg.querySelector("[data-adresse]").textContent), "choisir une page remplit son nom et son adresse (" + dlg.querySelector("[data-adresse]").textContent + ")"); dlg.querySelector("[data-x]").click();
    for (const id of ["page-tarifs", "page-un-article", "page-contact"]) {
      const a = P.sec.length, aj = P.aj.length, veut = MODELES[id].fait().sections.length; PagesModeles.attend(page, id); PagesModeles.arrive(); await jusque253(() => !hautAttend); await dort253(150);
      const R = P.sec.slice(-veut).map(x => trouve(cleSection(x))).map(e => e && e.getBoundingClientRect()), suit = R.every((r, i) => r && r.height > 40 && (!i || Math.abs(r.top - R[i - 1].bottom) < 2)), pas = pile.length - n253;
      recule(pile, avenir); verifie(P.sec.length === a && P.aj.length === aj && suit && pas === 1, `« ${MODELES[id].nom} » : ${veut} sections à la suite, d'un seul pas, puis annulées (` + [suit, pas, P.sec.length - a].join(", ") + ")");
    }
  } finally {
    console.warn = dit253; if (dlg.open) fermeDlg(); ModelesSites.cache(); choisit(null); while (pile.length > n253) recule(pile, avenir); choisit(null); sales = new Set(sales253); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P253 && erreursJs.length === err253, "pages entières : la page est comme avant, sans erreur (" + erreursJs.slice(err253).slice(0, 2).join(" ; ") + ")");
}
// 254. Les modèles de sites (modeles-sites.js) : la liste et toutes leurs pages, avec leurs vues et leurs images ; « Nouveau site… » (chercher, voir les pages d'un modèle avant de
// choisir) ; une page d'un modèle posée dans ce site ; l'écart entre les lettres d'un style, à part sur téléphone (theme.js). Tout est remis.
{
  choisit(null); range(); const P254 = JSON.stringify(P), S254 = JSON.stringify(store.pages), n254 = pile.length, sales254 = [...sales], err254 = erreursJs.length, dort254 = n => new Promise(f => setTimeout(f, n));
  try {
    const l = (await ModelesSites.charge()).filter(m => !m.special), B = "modeles/sites/", manque = [], charge254 = u => new Promise(f => { const i = new Image(); i.onload = () => f(i.naturalWidth > 0); i.onerror = () => f(false); i.src = u; });
    for (const m of l) {
      const r = await fetch(B + m.id + "/mise-en-page.json"), t = r.ok ? await r.text() : "", d = t ? JSON.parse(t).pages : {}, im = new Set(); t.replace(/photos\/([a-z0-9-]+\.webp)/g, (x, n) => im.add(n));
      if (!m.nom || !m.idee || !m.pages.length || m.pages.some(p => !d["vierge/" + p.f])) manque.push(m.id + " (pages)"); [...im].filter(n => !m.photos.includes(n)).forEach(n => manque.push(m.id + "/" + n));
      if (/aujourd|"q":"avenir"/.test(t)) manque.push(m.id + " (dépend du jour)"); if (!await charge254(B + m.id + "/apercus/index.webp") || !await charge254(B + m.id + "/apercus/" + m.pages[m.pages.length - 1].f.replace(/\.html$/, "-long.webp"))) manque.push(m.id + " (vues)");
    }
    verifie(l.length >= 22 && !manque.length, "chaque modèle de site a ses pages, leurs vues et leurs images (" + l.length + " modèles" + (manque.length ? " ; " + manque.slice(0, 4).join(", ") : "") + ")");
    await atelierNouveauSite(); const q = dlg.querySelector(".ms-cherche"), vus = () => [...dlg.querySelectorAll(".ms-sites .ms-carte")].filter(x => !x.hidden); const tous254 = vus().length; q.value = "étoiles"; q.oninput({ target: q });
    const trouves = vus().map(x => x.dataset.m); verifie(tous254 === l.length + 1 && trouves.includes("ciel") && trouves.length < 8, "« Nouveau site… » : chercher « étoiles » garde la carte du ciel (" + trouves.join(", ") + ")"); q.value = "zzz"; q.oninput({ target: q }); const rien = !dlg.querySelector(".ms-rien").hidden; q.value = ""; q.oninput({ target: q });
    dlg.querySelector('.ms-carte[data-m="cirque"]').click(); const v254 = [...dlg.querySelectorAll(".ms-vue")], c254 = l.find(m => m.id === "cirque"); verifie(rien && v254.length === c254.pages.length && dlg.querySelector("[data-idee]").textContent.includes(c254.nom), "choisir un modèle montre toutes ses pages (" + v254.map(x => x.textContent.trim()).join(", ") + ")");
    dlg.querySelector('.ms-carte[data-m=""]').click(); verifie(dlg.querySelector("[data-vues]").hidden, "la page vierge n'en montre pas"); dlg.querySelector("[data-x]").click();
    const k = version + "/essai-modele.html", brut = l.find(m => m.id === "brut"); await ModelesSites.pose(k, brut, brut.pages[0]); const e = store.pages[k]; verifie(e && e.aj.length > 10 && e.out && /mep-/.test(JSON.stringify(e.out)) && !/vierge\//.test(JSON.stringify(e.aj)), "une page d'un modèle se pose dans ce site (" + (e && e.aj.length) + " objets)");
    const css = cssTheme({ couleurs: [], textes: [{ id: "t1", font: "serif", fs: 200, fsm: 70, ls: -8, lsm: -3 }, { id: "t2", font: "serif", fs: 60, ls: -2 }] }), tel = css.slice(css.indexOf("(max-width:760px)")); verifie(/--mep-t1-e:-8px/.test(css) && /--mep-t1-e:-3px/.test(tel) && !/--mep-t2-e/.test(tel), "l'écart entre les lettres se règle à part sur téléphone");
  } finally {
    ModelesSites.cache(); if (dlg.open) fermeDlg(); choisit(null); while (pile.length > n254) recule(pile, avenir); choisit(null); range(); const S = JSON.parse(S254), cles = new Set(Object.keys(S).concat(Object.keys(store.pages))); store.pages = S; Fil.dehors([...cles]); sales = new Set(sales254); await dort254(50); posePolices(); peint();
  }
  verifie(JSON.stringify(P) === P254 && JSON.stringify(store.pages) === S254 && erreursJs.length === err254, "modèles de sites : tout est remis, sans erreur (" + erreursJs.slice(err254).slice(0, 2).join(" ; ") + ")");
}
// 255. Les boutons, les cartes, les en-têtes et pieds de page tout faits (modeles-boutons-plus.js, modeles-cartes.js, modeles-entetes.js) et « Changer l'allure… » (modeles-habille.js) : chacun rangé avec sa vraie
// image, l'allure d'un bouton ou d'un menu changée sans toucher à ses mots ni à ses liens, le vrai nom du site écrit dans ce qu'on pose, même très long, et tout lisible dans un site clair (lisibles.js). Tout s'annule.
{
  choisit(null); range(); const P255 = JSON.stringify(P), n255 = pile.length, k255 = clePartout(), e255 = JSON.stringify(store.pages[k255] || null), site255 = JSON.stringify(store.pages[CLE_SITE] || null), sales255 = [...sales], err255 = erreursJs.length, dort255 = n => new Promise(f => setTimeout(f, n));
  const jusque255 = async f => { for (let k = 0; k < 60 && !f(); k++) await dort255(100); return f(); }, css255 = (e, q) => win.getComputedStyle(e, q);
  const pose255 = async id => { const a = new Set(P.sec.map(x => x.id)); choisit(null); NOUVEAUX["mod:" + id](); if (dlg.hasAttribute("open")) { dlg.querySelector('[data-v="plus"]').click(); await dort255(80); } const n = P.sec.find(x => !a.has(x.id)); await dort255(60); await jusque255(() => !hautAttend); await dort255(200); return n && cleSection(n); };
  const dans255 = (s, n) => { const a = P.aj.find(a => a.dans === s && (P.el[cleAjout(a)] || {}).alias === n); return a && trouve(cleAjout(a)); }, pas255 = n => { while (pile.length > n) recule(pile, avenir); };
  const nomme255 = n => { const r = store.pages[CLE_SITE] = store.pages[CLE_SITE] || { page: {} }; r.page = Object.assign({}, r.page, { site: Object.assign({}, (r.page || {}).site, { nom: n }) }); };
  const lum255 = t => { const c = (/^rgba?\(([^)]+)\)/.exec(t) || [, "0,0,0"])[1].split(",").slice(0, 3).map(v => { v = +v / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }, lisible255 = (a, b) => { const x = lum255(a) + .05, y = lum255(b) + .05; return x > y ? x / y : y / x; };
  try {
    const fam255 = (n, mini) => { const f = voletAjouter.querySelector(`section[data-fam="${n}"]`), g = [...f.querySelectorAll("h3[data-gr] span")].map(x => x.textContent), nus = [...f.querySelectorAll('[data-n^="mod:"]')].filter(b => !b.querySelector("img")).length, l = f.querySelectorAll("[data-n] img").length; verifie(g.join() === ORDRE_GROUPES[n].join() && !nus && l >= mini, "« " + n + " » : rangés par genres, chacun avec sa vraie image (" + g.length + " genres, " + l + " images, " + nus + " sans)"); };
    fam255("En-têtes et pieds de page", 70); fam255("Cartes et listes", 62);
    verifie(!MODELES_DOUBLES.length, "aucun modèle écrit deux fois sous le même nom (" + MODELES_DOUBLES.join(", ") + ")");
    // l'allure d'un bouton : montrée quand la souris passe, gardée d'un clic ; ses mots et son adresse restent
    NOUVEAUX["mod:bout-pilule"](); const b255 = sel, d255 = ajoutDe(b255).data; d255.html = "Voir toutes les dates"; d255.href = "https://exemple.ch/dates"; rendu(); valide(); peint(); const vu255 = () => JSON.stringify([P.el[b255], ajoutDe(b255).data]), a0 = vu255(), p0 = pile.length;
    panneau.querySelector('[data-act="habille"]').click(); const h255 = document.getElementById("habille"), cases = [...h255.querySelectorAll("[data-hab]")], c1 = cases.find(b => b.dataset.hab !== "bout-pilule" && /billet/i.test(b.textContent)) || cases[20]; verifie(cases.length >= 130, "« Changer l'allure… » montre tous les boutons (" + cases.length + ")");
    c1.dispatchEvent(new PointerEvent("pointerover", { bubbles: true })); await jusque255(() => vu255() !== a0); const a1 = vu255(); c1.dispatchEvent(new PointerEvent("pointerout", { bubbles: true })); await dort255(60); verifie(a1 !== a0 && vu255() === a0 && pile.length === p0, "la souris sur une case montre l'allure sur le bouton, puis il revient comme il était");
    c1.click(); await dort255(60); const d1 = ajoutDe(b255).data; verifie(vu255() !== a0 && d1.html === "Voir toutes les dates" && d1.href === "https://exemple.ch/dates" && pile.length === p0 + 1, "un clic la garde : ses mots et son adresse restent (« " + c1.textContent + " »)"); recule(pile, avenir); verifie(vu255() === a0, "« Annuler » lui rend son allure d'avant"); pas255(n255); choisit(null);
    NOUVEAUX["mod:menu-centre"](); const m255 = sel, l255 = () => JSON.stringify(ajoutDe(m255).data.items.map(x => [x.l, x.href])), l0 = l255(), ef0 = JSON.stringify(ajoutDe(m255).data); Habille.habille(m255, "menu-bandes-penchees"); verifie(l255() === l0 && JSON.stringify(ajoutDe(m255).data) !== ef0 && trouve(m255).getBoundingClientRect().width > 100, "un menu change d'allure en gardant ses liens"); pas255(n255); choisit(null);
    // une carte, et son effet au passage de la souris
    const v255 = photosPourApercu(1); poseModele("cl-vinyle", MODELES["cl-vinyle"].photos ? (MODELES["cl-vinyle"].photos === "plusieurs" ? photosPourApercu(3) : v255[0] || v255) : undefined); const q255 = sel, tenus = P.aj.filter(a => a.dans === q255).length; verifie(q255 && tenus >= 3 && /:hover/.test(doc.getElementById("mep-css").textContent.split(q255).slice(1).join(" ")), "une carte se pose d'un bloc, avec son effet au survol (" + tenus + " pièces)"); pas255(n255); choisit(null);
    // le vrai nom du site, à sa place même s'il est très long
    nomme255("Le Cirque"); const s1 = await pose255("tete-journal"), t1 = dans255(s1, "Nom du site"), r1 = P.sec.find(x => cleSection(x) === s1); verifie(t1 && t1.textContent.trim() === "Le Cirque" && r1.partout === true && trouve(s1).querySelectorAll(".mepw-menu a").length >= 1, "l'en-tête de journal porte le vrai nom du site, sur toutes les pages, avec son menu (« " + (t1 && t1.textContent.trim()) + " »)"); pas255(n255);
    const long255 = "Association des Amis du Théâtre de Poche"; nomme255(long255); const deb255 = []; for (const id of ["tete-deux-menus", "tete-gare", "tete-bd", "pied-grille", "pied-lettre"]) { const s = await pose255(id), e = trouve(s), t = dans255(s, "Nom du site"), q = t && t.getBoundingClientRect(), b = e.getBoundingClientRect(); if (!t || !t.textContent.includes("Amis") || t.scrollWidth > t.clientWidth + 3 || q.bottom > b.bottom + 3 || q.right > b.right + 3) deb255.push(id + (t ? " (" + [t.scrollWidth, t.clientWidth, Math.round(q.bottom - b.bottom)] + ")" : " : sans nom")); pas255(n255); }
    verifie(!deb255.length, "un nom de quarante lettres tient dans cinq modèles, sans déborder (" + deb255.join(" ; ") + ")");
    // un site clair : le menu et le ☰ se lisent
    poseModele("amb-galerie"); await dort255(200); const n1 = pile.length, s3 = await pose255("tete-onglets"), e3 = trouve(s3), on3 = [...e3.querySelectorAll(".mepw-liens>li>a")].map(a => lisible255(css255(a).color, css255(a).backgroundColor)); verifie(on3.length >= 1 && Math.min(...on3) >= 3, "dans un site clair, les onglets du menu se lisent (" + on3.map(x => x.toFixed(1)).join(", ") + ")");
    const bu255 = e3.querySelector(".mepw-burger"), g3 = lisible255(css255(bu255).color, css255(e3).backgroundColor); verifie(g3 >= 3, "… et son ☰ aussi, au téléphone (" + g3.toFixed(1) + ")"); pas255(n1);
    // … ses boutons tout seuls, et la croix d'une fenêtre, blancs d'office
    NOUVEAUX["mod:bout-serif"](); const b4 = trouve(sel).querySelector("a"), g4 = lisible255(css255(b4).color, css255(doc.body).backgroundColor), p4 = pile.length; verifie(g4 >= 4 && p4 === n1 + 1, "… un bouton sans fond, posé d'un seul pas (" + g4.toFixed(1) + ")"); pas255(n1); choisit(null);
    poseModele("fen-formules"); await dort255(120); const w5 = trouve(cleSection({ id: fenId })), g5 = lisible255(css255(w5.querySelector(".mepf-x")).color, css255(w5).backgroundColor); verifie(g5 >= 3, "… et la croix d'une fenêtre (" + g5.toFixed(1) + ")"); pas255(n1); choisit(null); pas255(n255);
  } finally {
    Habille.ferme(); choisit(null); pas255(n255); choisit(null); if (site255 === "null") delete store.pages[CLE_SITE]; else store.pages[CLE_SITE] = JSON.parse(site255);
    if (e255 === "null") delete store.pages[k255]; else store.pages[k255] = JSON.parse(e255); sales = new Set(sales255); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P255 && erreursJs.length === err255, "boutons, cartes, en-têtes : tout annulé, la page est comme avant" + (erreursJs.length > err255 ? " (" + erreursJs.slice(err255, err255 + 2).join(" ; ") + ")" : ""));
}
// 256. Les fenêtres surgissantes toutes faites (modeles-fenetres*.js) : rangées par genres avec leurs vraies images, chacune se décrit et connaît son arrivée ; les dix-huit arrivées (FEN_ANIMS, moteur.js) se
// jouent et ne laissent rien derrière elles ; une fenêtre qui suit son contenu en prend la hauteur, dans l'aperçu au passage de la souris aussi ; un bandeau au bord de l'écran, un tiroir sur toute sa hauteur.
{
  choisit(null); range(); const P256 = JSON.stringify(P), n256 = pile.length, k256 = clePartout(), e256 = JSON.stringify(store.pages[k256] || null), sales256 = [...sales], err256 = erreursJs.length, dort256 = n => new Promise(f => setTimeout(f, n));
  const jusque256 = async f => { for (let k = 0; k < 60 && !f(); k++) await dort256(100); return f(); }, pas256 = n => { while (pile.length > n) recule(pile, avenir); }, boite256 = () => { const x = fenId && P.sec.find(z => z.id === fenId); return x ? trouve(cleSection(x)) : null; };
  const calme256 = async () => { await dort256(60); await jusque256(() => !hautAttend); await dort256(150); }, pose256 = async id => { choisit(null); poseModele(id); await calme256(); return boite256(); };
  const cadre256 = n => { const s = fenId && cleSection({ id: fenId }), a = P.aj.find(x => x.dans === s && (P.el[cleAjout(x)] || {}).alias === n); return a && trouve(cleAjout(a)).getBoundingClientRect(); };
  try {
    const FAM256 = "Fenêtres surgissantes", f256 = voletAjouter.querySelector(`section[data-fam="${FAM256}"]`), g256 = [...f256.querySelectorAll("h3[data-gr] span")].map(x => x.textContent), nus256 = [...f256.querySelectorAll('[data-n^="mod:"]')].filter(b => !b.querySelector("img")).length, l256 = Object.keys(MODELES).filter(k => MODELES[k].famille === FAM256);
    verifie(g256.join() === ORDRE_GROUPES[FAM256].join() && !nus256 && l256.length >= 83, "les fenêtres surgissantes : rangées par genres, chacune avec sa vraie image (" + g256.length + " genres, " + l256.length + " modèles, " + nus256 + " sans image)");
    const rates256 = l256.map(k => { try { const f = MODELES[k].fait(), a = (f.fen || {}).anim; return f.sorte !== "fenetre" || !f.objets.length ? k + " vide" : a && a !== "aucune" && !(a in FEN_ANIMS) ? k + " arrive par « " + a + " »" : f.objets.some(o => !ELEMENTS[o[0]] && !/^(texte|bouton|image|forme|ligne)$/.test(o[0])) ? k + " : objet inconnu" : ""; } catch (e) { return k + " : " + e.message; } }).filter(Boolean);
    verifie(!rates256.length, "chacune se décrit, avec des objets et une arrivée que l'appli connaît (" + rates256.slice(0, 4).join(" ; ") + ")");
    // elle suit son contenu : la feuille du pense-bête est la fenêtre entière
    const b1 = await pose256("fen-pense-bete"), h1 = b1 && b1.offsetHeight, s1 = P.aj.find(x => x.dans === cleSection({ id: fenId }) && P.el[cleAjout(x)].alias === "Feuille"), h2 = s1 && trouve(cleAjout(s1)).offsetHeight; verifie(b1 && Math.abs(h1 - h2) <= 2 && h1 > 250, "une fenêtre qui suit son contenu prend sa hauteur (" + h1 + ", sa feuille " + h2 + ")"); pas256(n256);
    // l'aperçu au passage de la souris, une fois les polices arrivées
    choisit(null); const q0 = JSON.stringify(P); apercuDebut("mod:fen-avis"); clearTimeout(apercuDemo); await calme256(); const t2 = cadre256("Titre"), r2 = cadre256("Formulaire"), vu256 = !!boite256(); apercuFin(); verifie(vu256 && t2 && r2 && t2.bottom <= r2.top + 4 && JSON.stringify(P) === q0, "l'aperçu d'une fenêtre : son titre ne passe pas sur ses champs, et la page revient comme elle était (" + [t2 && Math.round(t2.bottom), r2 && Math.round(r2.top)] + ")");
    // au bord de l'écran
    const b3 = await pose256("fen-bandeau-defile"), c3 = b3 && b3.getBoundingClientRect(), W3 = doc.documentElement.clientWidth, H3 = win.innerHeight; verifie(c3 && c3.left <= 1 && c3.right >= W3 - 1 && Math.abs(c3.bottom - H3) <= 2, "le bandeau défilant tient toute la largeur, en bas de l'écran (" + (c3 && [c3.left, c3.right, c3.bottom].map(Math.round)) + " ; écran " + W3 + " × " + H3 + ")"); pas256(n256);
    const b4 = await pose256("fen-tiroir-gauche"), c4 = b4 && b4.getBoundingClientRect(); verifie(c4 && c4.left <= 1 && c4.top <= 1 && Math.abs(c4.bottom - H3) <= 2 && b4.querySelectorAll(".mepw-menu a").length >= 1, "le tiroir prend toute la hauteur, contre le bord gauche, avec le menu du site (" + (c4 && [c4.left, c4.top, c4.bottom].map(Math.round)) + ")"); pas256(n256);
    // les arrivées : chacune se joue, puis la fenêtre est là, entière
    const b5 = await pose256("fen-promo"), noms256 = Object.keys(FEN_ANIMS), muettes = [], restes = [], m256 = (e, k) => win.getComputedStyle(e)[k] || "none";
    if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) console.log("  (cet ordinateur demande moins de mouvement : les arrivées ne sont pas jouées)");
    else for (const a of noms256) { P.el[sel].c.fen.anim = a; delete P.el[sel].c.fen.dur; rendu(); voirFen(); await dort256(30); const e = boite256(), j = doc.getAnimations().filter(x => x.animationName === "mepf-" + a); if (!j.length) muettes.push(a); j.forEach(x => x.finish()); await dort256(20); const r = e.getBoundingClientRect(); if (m256(e, "transform") !== "none" || +m256(e, "opacity") !== 1 || r.width < 200 || m256(e, "webkitMaskImage") !== "none") restes.push(a + " " + [m256(e, "transform"), m256(e, "opacity"), m256(e, "webkitMaskImage")].join(" ").slice(0, 60)); }
    verifie(noms256.length >= 18 && !muettes.length && !restes.length, "les " + noms256.length + " arrivées d'une fenêtre se jouent, puis elle est là tout entière (" + [...muettes.map(x => x + " muette"), ...restes].slice(0, 4).join(" ; ") + ")"); clearTimeout(voirFen.m); doc.documentElement.classList.remove("mep-voirf"); pas256(n256);
  } finally {
    apercuFin(); choisit(null); pas256(n256); choisit(null); if (e256 === "null") delete store.pages[k256]; else store.pages[k256] = JSON.parse(e256); sales = new Set(sales256); posePolices(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  verifie(JSON.stringify(P) === P256 && erreursJs.length === err256, "fenêtres surgissantes : tout annulé, la page est comme avant" + (erreursJs.length > err256 ? " (" + erreursJs.slice(err256, err256 + 2).join(" ; ") + ")" : ""));
}
// 330. L'en-tête et le pied de page, page par page (entetes.js) : « Celui du site », « Le sien » ou « Aucun », depuis « Toute la page », depuis la fenêtre « Pages » pour une page
//      fermée et depuis la liste de toutes les pages ; la question avant de supprimer celui du site ; tout est remis.
{
  choisit(null); range(); const P330 = JSON.stringify(P), S330 = JSON.stringify(store.pages), n330 = pile.length, sales330 = [...sales], dort330 = ms => new Promise(f => setTimeout(f, ms));
  const vu330 = b => Entetes.zones(b).some(z => trouve(z.s) && trouve(z.s).getClientRects().length > 0), etat330 = (f, b) => Entetes.etat(f, b).v, phrase330 = b => Entetes.resume(b).replace(/<[^>]+>/g, ""), sans330 = b => Entetes.choix(b).filter(x => x[1] !== "site").map(x => nomPage(x[0])), deja330 = sans330("bas");      // une page vierge, créée plus haut, n'en a pas
  const autre330 = pagesVersion().find(f => f !== page && f !== "404.html" && !store.pages[version + "/" + f]), clic330 = async s => { const b = panneau.querySelector(s); if (!b) throw new Error("raté : " + s + " manque dans le volet"); b.click(); await dort330(60); };
  try {
    verifie(Entetes.BOUTS.every(b => Entetes.zones(b).length && etat330(page, b) === "site" && vu330(b)) && (deja330.length ? /^Épinglé sur toutes les pages, sauf ./ : /^Épinglé sur toutes les pages\.$/).test(phrase330("bas")), "l'en-tête et le pied du site sont épinglés sur toutes les pages (" + phrase330("bas") + ")");
    choisit(doc.body); peint(); await clic330('.rubriques [data-rub="bouts"]'); verifie(panneau.querySelector('[data-act="bout"][data-b="bas"][data-v="aucun"]').getClientRects().length > 0, "« Toute la page », rubrique « Haut et bas » : les trois choix");
    await clic330('[data-act="bout"][data-b="bas"][data-v="aucun"]'); verifie(etat330(page, "bas") === "aucun" && !vu330("bas") && vu330("haut") && etat330(autre330, "bas") === "site", "« Aucun » : plus de pied, sur cette page seulement");
    verifie(phrase330("bas").startsWith("Épinglé sur toutes les pages, sauf " + nomPage(page)) && sans330("bas").length === deja330.length + 1 && pile.length === n330 + 1, "la phrase le dit, et c'est une seule action (" + phrase330("bas") + ")"); recule(pile, avenir); verifie(vu330("bas") && etat330(page, "bas") === "site", "« Annuler » le remet");
    choisit(doc.body); peint(); await clic330('[data-act="bout"][data-b="haut"][data-v="propre"]');
    const s330 = Entetes.etat(page, "haut").vues.find(s => !/pin-logo/.test(s)), com330 = () => JSON.stringify(((store.pages[clePartout()] || {}).el || {})[s330] || null), c330 = (range(), com330()); choisit(trouve(s330), false, true); ecrire("c.bg", "#123456"); rendu(); valide(); range();
    verifie(etat330(page, "haut") === "propre" && win.getComputedStyle(trouve(s330)).backgroundColor === "rgb(18, 52, 86)" && com330() === c330 && !P.el[s330].partout, "« Le sien » : ce qu'on y change ne va pas à celui du site");
    while (pile.length > n330) recule(pile, avenir); verifie(etat330(page, "haut") === "site", "annulé");
    await fenetrePages(); const L330 = () => racinePages.querySelector(`.pgs-liste .pgs-l[data-f="${autre330}"]`), ouvre330 = async () => { L330().querySelector('[data-a="bout"]').click(); await dort330(80); return racinePages.querySelector(".pgs-menu"); };
    verifie(racinePages.querySelectorAll('.pgs-l [data-a="bout"] .bt-vue').length === pagesVersion().length && L330().querySelector('.bt-vue u').getBoundingClientRect().height > 2, "fenêtre « Pages » : une petite page par ligne");
    let m = await ouvre330(); const r330 = m.getBoundingClientRect(), w330 = racinePages.ownerDocument.defaultView; verifie(r330.height > 120 && r330.top >= 0 && r330.bottom <= w330.innerHeight + 1, "son menu tient dans la fenêtre (" + [r330.top, r330.bottom, w330.innerHeight].map(Math.round) + ")");
    m.querySelector('[data-bout="bas"][data-v="aucun"]').click(); await dort330(80); verifie(etat330(autre330, "bas") === "aucun" && L330().querySelector(".bt-vue u:last-child").className === "aucun" && page !== autre330, "une page fermée perd son pied, sans s'ouvrir, et sa petite page le montre");
    verifie([...racinePages.querySelectorAll(".pgs-bout")].some(x => x.textContent.split("sauf ").pop().includes(nomPage(autre330))), "le bilan, sous la liste, la nomme"); racinePages.querySelector('.pgs-menu [data-bout="bas"][data-v="site"]').click(); await dort330(80); verifie(!store.pages[version + "/" + autre330], "remis : rien ne reste noté pour elle");
    window.ATELIER_FENETRE.ferme("pages"); await dort330(200);
    choisit(trouve(Entetes.zones("bas")[0].s), false, true); supprimer(); await dort330(80); verifie(dlg.hasAttribute("open") && /^Supprimer le pied de page/.test(dlg.textContent) && dlg.querySelectorAll("[data-v]").length === 2, "supprimer le pied du site demande : de toutes les pages, ou de celle-ci"); dlg.querySelector('[data-v="ici"]').click(); await dort330(120);
    verifie(!dlg.hasAttribute("open") && etat330(page, "bas") === "aucun" && etat330(autre330, "bas") === "site" && !vu330("bas"), "« De cette page seulement »"); recule(pile, avenir); verifie(vu330("bas"), "« Annuler » le remet aussi");
    Entetes.fenetre(); await dort330(60); const l330 = dlg.querySelector(`[data-f="${autre330}"] select[data-bout="haut"]`); verifie(dlg.querySelectorAll(".bt-page").length === pagesVersion().length && l330.value === "site", "« Page par page… » : toutes les pages dans une liste");
    l330.value = "aucun"; l330.dispatchEvent(new Event("change", { bubbles: true })); await dort330(60); verifie(etat330(autre330, "haut") === "aucun" && !dlg.querySelector('[data-commun="haut"] [data-partout]').hidden, "on y change une autre page, et « Épingler partout » paraît"); dlg.querySelector('[data-commun="haut"] [data-partout]').click(); await dort330(60); verifie(etat330(autre330, "haut") === "site", "« Épingler partout » la rend au site"); fermeDlg();
  } finally {
    if (dlg.hasAttribute("open")) fermeDlg(); if (racinePages) window.ATELIER_FENETRE.ferme("pages"); choisit(null); while (pile.length > n330) recule(pile, avenir); choisit(null);
    range(); store.pages = JSON.parse(S330); sales = new Set(sales330); peint();
  }
  verifie(JSON.stringify(P) === P330, "en-tête et pied : tout remis, la page est comme avant");
}
// 400. Les mails (mails*.js) : la bibliothèque montre les vrais mails, le créateur écrit dans le mail lui-même, met un bloc, change d'allure et défait tout ;
// un modèle du site s'enregistre prêt à remplir, et un mail s'envoie à plusieurs personnes par celui qui ouvre la fenêtre.
{
  const e400 = JSON.stringify(store.pages[CLE_SITE] || null), sales400 = [...sales], err400 = erreursJs.length, g400 = ["mep-mails", "mep-mes-mails"].map(k => [k, localStorage.getItem(k)]), dort400 = ms => new Promise(f => setTimeout(f, ms)), vus400 = [];
  const note400 = e => vus400.push(e.detail.id); window.addEventListener("mails-change", note400);
  try {
    await Mails.ouvre({ biblio: 1 }); const R = () => Mails.racine(), q = s => R().querySelector(s), tous = s => [...R().querySelectorAll(s)], va = l => q('[data-lieu="' + l + '"]').click();
    const pleines = () => { const z = q(".ml-liste").getBoundingClientRect(), l = tous(".ml-c").filter(c => { const r = c.getBoundingClientRect(); return r.top < z.bottom && r.bottom > z.top; }); return l.length > 2 && l.every(c => { const f = c.querySelector("iframe"); return f && f.contentDocument && f.contentDocument.body && f.contentDocument.body.textContent.trim().length > 10; }); };
    va("auto"); await attends(pleines, "les mails automatiques se dessinent", 20000); verifie(tous('.ml-c[data-cle="dep:resa-confirmation"],.ml-c[data-cle="site:resa-confirmation"]').length === 1, "la bibliothèque des mails montre les mails automatiques (" + tous(".ml-c").length + ")");
    va("dep"); await attends(pleines, "les modèles de départ se dessinent", 20000); va("fam:annonce"); await attends(pleines, "une famille se dessine", 20000); va("dep"); await attends(pleines, "les vignettes reviennent", 20000); verifie(tous(".ml-c").length >= 20, "les modèles de départ sont là (" + tous(".ml-c").length + ")");
    const maux = []; for (const d of MailsModeles.DEPARTS.filter(d => d.id !== "vide")) for (const tu of [0, 1]) { const m = MailsModeles.neuf(d.id, { tu, photos: 1 }), c = mailsRemplir_(MailsModeles.compile(m, { but: "voir" }), MailsModeles.exemple(m.pour)); if (!c.html || /\{\{/.test(c.objet + c.html + c.texte) || !c.texte.trim()) maux.push(d.id + (tu ? " (tu)" : "")); }
    verifie(!maux.length, "chaque modèle de départ donne un mail entier, en vous et en tu (" + maux.join(", ") + ")");

    verifie(mailsPrend("resa-confirmation") === "resa-confirmation" && mailsModeles("resa").some(m => m.id === "resa-confirmation") && vus400.includes("resa-confirmation"), "les réservations prennent leur mail, et l'éditeur le dit");
    await Mails.ouvre({ id: "resa-confirmation" }); const C = Mails.ecran().createur, W = C.W, f = W.querySelector(".ml-f"); await attends(() => W.classList.contains("la") && f.contentDocument && f.contentDocument.querySelectorAll("[data-b]").length > 4, "le mail s'ouvre dans le créateur", 15000);
    const D = f.contentDocument, Fw = D.defaultView, txt = [...D.querySelectorAll('[data-e][data-r="2"]')][0], idb = txt.closest("[data-b]").dataset.b, depart = JSON.stringify(C.modele().b), ou = txt.getBoundingClientRect();
    const appui = (e, x, y) => { for (const t of ["mousedown", "mouseup", "click"]) e.dispatchEvent(new Fw.MouseEvent(t, { bubbles: true, cancelable: true, view: Fw, clientX: x, clientY: y, button: 0, detail: 1 })); };
    appui(txt.querySelector("p") || txt, ou.left + 20, ou.top + 6); verifie(C.choisi() === idb && C.dansTexte() && txt.isContentEditable, "un clic choisit le bloc et ouvre son texte");
    const s = Fw.getSelection(), r = D.createRange(); Fw.focus(); txt.focus(); r.selectNodeContents(txt); r.collapse(false); s.removeAllRanges(); s.addRange(r); D.execCommand("insertText", false, " Écrit ici même."); await dort400(300);
    verifie(JSON.stringify(C.modele().b).includes("Écrit ici même."), "ce qui est écrit dans le mail va dans le modèle"); C.annule(); await dort400(200); verifie(JSON.stringify(C.modele().b) === depart, "« Annuler » le défait");
    const n = C.modele().b.length; W.querySelector('[data-onglet="blocs"]').click(); const bt = W.querySelector('.ml-gc [data-bloc="bouton"]') || [...W.querySelectorAll(".ml-gc button")].find(b => b.textContent.trim() === "Bouton"); verifie(!!bt, "les blocs à ajouter sont là");
    C.annule(true); await dort400(150); C.annule(); await dort400(150); verifie(JSON.stringify(C.modele().b) === depart && C.modele().b.length === n, "« Rétablir » puis « Annuler » reviennent au même point");
    W.querySelector(".ml-scn").dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true })); await dort400(100); verifie(!C.choisi(), "un clic à côté du mail ne choisit plus rien");
    const fond = () => Fw.getComputedStyle(D.body).backgroundColor, f0 = fond(), al = [...W.querySelectorAll(".ml-droite [data-allure]")].find(b => b.dataset.allure === "papier"); verifie(!!al, "les allures sont à droite"); al.click(); await dort400(300); verifie(fond() !== f0, "une allure habille tout le mail (" + f0 + " puis " + fond() + ")"); C.annule(); await dort400(200); verifie(fond() === f0, "et se défait");
    W.querySelector('[data-vue="tel"]').click(); await dort400(400); verifie(Fw.innerWidth <= 420, "le mail se montre comme au téléphone (" + Fw.innerWidth + " px)"); W.querySelector('[data-vue="ordi"]').click(); await dort400(200);

    await MailsModeles.avantSortie(); const pret = MailsModeles.duSite()["resa-confirmation"].fait; verifie(!!pret && /\{\{prenom\}\}/.test(pret.html) && pret.texte.length > 80 && /\{\{titre\}\}/.test(pret.objet), "le mail du site s'enregistre prêt à remplir");
    const r400 = mailsRempli("resa-confirmation", { prenom: "Zoé <i>", places: 3 }); verifie(/Zoé &lt;i&gt;/.test(r400.html) && /Zoé <i>/.test(r400.texte), "les valeurs se posent, protégées dans la page du mail");
    const avec = MailsModeles.neuf("presentation", { photos: 1 }), j = await MailsModeles.compileJoint(avec); verifie(j.images.length > 0 && j.images.every(i => i.b.size > 400) && /cid:/.test(j.html), "les images d'un mail se préparent pour voyager avec lui (" + j.images.map(i => Math.round(i.b.size / 1e3) + " Ko").join(", ") + ")");

    const recus = []; await Mails.ouvre({ ecrire: { a: [{ email: "camille@exemple.ch", prenom: "Camille", valeurs: { places: 2 } }, { email: "sam@exemple.ch", prenom: "Sam" }, { email: "pas une adresse", prenom: "Zoé" }], modele: "resa-annule", valeurs: { titre: "Le Bal", date: "samedi 12 décembre", heure: "20 h", lieu: "Théâtre" }, envoie: async l => { recus.push(...l); return l.map(x => ({ a: x.a, ok: x.a !== "sam@exemple.ch", erreur: "Boîte pleine" })); } } });
    await attends(() => q(".ml-en.la"), "l'écran d'envoi", 10000); const lettre = () => q(".ml-en .ml-f").contentDocument.body.textContent; await attends(() => /Camille/.test(lettre()), "le mail de la première personne", 8000); tous(".ml-g")[1].click(); await attends(() => /Sam/.test(lettre()) && !/Camille/.test(lettre()), "le mail de la deuxième", 8000); verifie(/à 2 personnes/.test(q('.ml-en [data-a="envoie"]').textContent), "chacun voit son mail, une adresse fausse ne compte pas");
    q('.ml-en [data-a="envoie"]').click(); await attends(() => q(".ml-boite"), "la question avant d'envoyer", 15000); verifie(!recus.length, "rien ne part avant la réponse"); q(".ml-boite button[type=submit]").click(); await attends(() => /à refaire/.test(q(".ml-en .ml-etat").textContent), "les mails partent", 8000);
    verifie(recus.length === 2 && recus[0].a === "camille@exemple.ch" && /Camille/.test(recus[0].html) && !/\{\{/.test(recus[0].html + recus[1].texte) && /Boîte pleine/.test(q(".ml-qui-liste").textContent), "chacun reçoit le sien, et celui qui n'est pas parti dit pourquoi");

    const choix = mailsChoisit({ pour: "form" }); await attends(() => q(".ml-bi.choix .ml-c"), "choisir un modèle pour un formulaire", 10000); tous(".ml-c")[0].click(); await attends(() => q('.ml-fiche [data-a="prend"]'), "sa fiche", 5000); q('.ml-fiche [data-a="prend"]').click(); const pris = await choix; verifie(/^(form|infolettre)-/.test(pris) && !!MailsModeles.duSite()[pris] && !ATELIER_FENETRE.ouverte("mails"), "un formulaire choisit son mail (" + pris + ")");
  } finally {
    window.removeEventListener("mails-change", note400); ATELIER_FENETRE.ferme("mails"); if (e400 === "null") delete store.pages[CLE_SITE]; else store.pages[CLE_SITE] = JSON.parse(e400); Fil.dehors([CLE_SITE]); sales = new Set(sales400); g400.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v)); peint();
  }
  verifie(erreursJs.length === err400, "les mails ne font aucune erreur (" + erreursJs.slice(err400).slice(0, 3).join(" ; ") + ")");
}
// 401. La boîte de réception (mails-boite.js, mails-ecrire.js, mails-lecture.js), reliée à un faux script : lire, un mail piégé, archiver puis annuler, répondre, envoyer puis se raviser,
// envoyer pour de bon, chercher, et tout relire sans connexion. Aucun vrai compte n'est touché : les adresses finissent par .exemple.
{
  const err401 = erreursJs.length, vraiFetch401 = window.fetch, cles401 = ["mep-boites", "mep-boite", "mep-boites-attente", "mep-mails"].map(k => [k, localStorage.getItem(k)]), dort401 = ms => new Promise(f => setTimeout(f, ms)), URL401 = "https://script.google.com/macros/s/" + "ESSAI".repeat(9) + "/exec", H401 = 36e5, t401 = Date.now();
  const G = { n: 0, h: 1, mails: [], coupe: 0, envois: [] }, met401 = (fil, de, objet, html, age, lab, o) => G.mails.push(Object.assign({ id: "m" + ++G.n, fil, de, objet, html, date: t401 - age * H401, lab: lab || ["INBOX"] }, o));
  met401("f1", "Camille Dupont <camille@theatre.exemple>", "Deux dates en mai", "<p>Bonjour,</p><p>Le 14 et le 15 vous iraient ?</p>", 50); met401("f1", "Moi <moi@compagnie.exemple>", "Re: Deux dates en mai", "<p>Oui, avec plaisir.</p>", 40, ["SENT"]); met401("f1", "Camille Dupont <camille@theatre.exemple>", "Re: Deux dates en mai", "<p>Parfait ! Voici le plan de la salle.</p>" + "<p>Une ligne de plus.</p>".repeat(8), 2, ["INBOX", "UNREAD"]);
  met401("f2", "Zoé Ballester · formulaire du site <moi@compagnie.exemple>", "Message depuis le site : Zoé Ballester", "<p>Message : le spectacle est-il accessible en fauteuil ?</p>", 1, ["INBOX", "UNREAD"], { site: 1, rep: "zoe@visite.exemple" });
  met401("f3", "piege@mechant.exemple", "Ta facture", '<p id="p" onclick="top.PIEGE401=1">Clique ici</p><script>top.PIEGE401=1<\/script><img src="x" onerror="top.PIEGE401=1"><a href="javascript:top.PIEGE401=1">lien</a><style>body{background:rgb(255,0,0)}</style>', 30); met401("f4", "Marc Oberson <marc@transport.exemple>", "Transport du décor", "<p>Le camion est réservé.</p>", 28);
  const nomDe401 = s => s.replace(/\s*<.*/, "").replace(/ · formulaire.*/, ""), mailDe401 = s => (/<(.*)>/.exec(s) || [0, s])[1], moi401 = m => /moi@compagnie/.test(m.de) && !m.site, a401 = (l, x) => l.some(m => m.lab.includes(x)) ? 1 : 0, du401 = id => G.mails.filter(m => m.fil === id);
  const fil401 = id => { const l = du401(id), autre = l.find(m => !moi401(m)) || l[0]; return { id, h: String(G.h), objet: l[0].objet, email: autre.rep || mailDe401(autre.de), nonLu: a401(l, "UNREAD"), suivi: a401(l, "STARRED"), recu: a401(l, "INBOX"), spam: 0, corbeille: a401(l, "TRASH"), lib: [] }; };
  const ouvre401 = id => Object.assign(fil401(id), { mails: du401(id).map(m => ({ id: m.id, de: m.de, nom: nomDe401(m.de), email: m.rep || mailDe401(m.de), a: moi401(m) ? "Camille Dupont <camille@theatre.exemple>" : "Moi <moi@compagnie.exemple>", cc: "", cci: "", repondre: m.rep || "", objet: m.objet, date: m.date, html: m.html, texte: "", extrait: m.html.replace(/<[^>]*>/g, " ").trim().slice(0, 90), pieces: m.id === "m3" ? [{ nom: "plan.pdf", type: "application/pdf", taille: 4, id: "p1", part: "1", cid: "", dedans: 0 }] : [], moi: moi401(m) ? 1 : 0, site: m.site || 0, nonLu: m.lab.includes("UNREAD") ? 1 : 0, brouillon: m.lab.includes("DRAFT") ? 1 : 0, bid: "", auto: 0, mid: "<" + m.id + "@exemple>", refs: "<" + m.id + "@exemple>", stop: "" })) });
  const resume401 = id => { const l = du401(id), fin = l[l.length - 1]; return Object.assign(fil401(id), { date: fin.date, nb: l.length, qui: [...new Set(l.map(m => moi401(m) ? "Moi" : nomDe401(m.de)))], vers: "", autres: 0, extrait: fin.html.replace(/<[^>]*>/g, " ").trim().slice(0, 90), brouillon: a401(l, "DRAFT"), fb: "", pieces: 0, auto: 0, site: l.some(m => m.site) ? 1 : 0 }); };
  const change401 = { archive: ["", "INBOX"], reception: ["INBOX", ""], lu: ["", "UNREAD"], nonLu: ["UNREAD", ""], corbeille: ["TRASH", "INBOX"], restaure: ["INBOX", "TRASH"], suit: ["STARRED", ""], neSuitPlus: ["", "STARRED"] };
  const F401 = {
    bonjour: () => ({ version: MailsScript.VERSION, email: "moi@compagnie.exemple", envoi: [{ email: "moi@compagnie.exemple", nom: "La Compagnie", signature: "<b>La Compagnie</b>", defaut: true }], h: "1", mails: G.mails.length }), dossiers: () => ({ reception: new Set(G.mails.filter(m => m.lab.includes("INBOX") && m.lab.includes("UNREAD")).map(m => m.fil)).size, brouillons: 0, spam: 0, programmes: 0, libelles: [] }),
    liste: o => { const d = { reception: "INBOX", envoyes: "SENT", brouillons: "DRAFT", corbeille: "TRASH", suivis: "STARRED" }[o.dossier], q = String(o.q || "").toLowerCase(); return { fils: [...new Set(G.mails.filter(m => d ? m.lab.includes(d) : o.dossier === "tous" && (m.objet + m.html).toLowerCase().includes(q)).map(m => m.fil))].map(resume401).sort((x, y) => y.date - x.date), suite: "" }; },
    ouvre: (id, o) => { if (o && o.lu) du401(id).forEach(m => { m.lab = m.lab.filter(x => x !== "UNREAD"); }); return ouvre401(id); }, ouvreTous: l => l.map(ouvre401), agit: (l, quoi) => { const [plus, moins] = change401[quoi]; G.h++; l.forEach(id => du401(id).forEach(m => { m.lab = m.lab.filter(x => x !== moins); if (plus && !m.lab.includes(plus)) m.lab.push(plus); })); return true; }, agitMail: () => true,
    neuf: () => ({ h: String(G.h), fils: [], nb: 0, arrives: [] }), adresses: () => [["camille@theatre.exemple", "Camille Dupont", 3]], programmes: () => [], brouillon: () => ({ brouillon: "b1", mail: "mb1", fil: "fb1" }), brouillonRetire: () => true, piece: () => ({ base64: btoa("%PDF") }),
    envoie: m => { const b = atob(m.raw.replace(/-/g, "+").replace(/_/g, "/")), fil = m.fil || "f" + (90 + G.envois.length); G.envois.push({ b, fil: m.fil }); G.h++; met401(fil, "Moi <moi@compagnie.exemple>", "Re: envoyé", "<p>envoyé</p>", 0, ["SENT"]); return { mail: "m" + G.n, fil }; },
  };
  F401.lot = l => l.map(([f, a]) => ({ ok: true, r: F401[f](...a) }));
  window.fetch = async (u, o) => { if (!String(u.url || u).startsWith(URL401)) return vraiFetch401.call(window, u, o); await dort401(20); if (G.coupe) throw new TypeError("Load failed"); const d = JSON.parse(o.body); if (!F401[d.f]) return new Response(JSON.stringify({ ok: false, erreur: "inconnue" })); return new Response(JSON.stringify({ ok: true, r: JSON.parse(JSON.stringify(F401[d.f](...d.args))) })); };
  let c401 = null;
  Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });      // un Mac d'essai sans réseau se croit hors connexion : ici, c'est le faux script qui coupe
  try {
    MailsPorte.comptes().length && verifie(false, "aucune boîte n'est reliée avant l'essai"); const R = () => Mails.racine(), q = s => R().querySelector(s), tous = s => [...R().querySelectorAll(s)], rang = t => tous(".ml-fl").find(e => e.textContent.includes(t)), K = () => R().ownerDocument.defaultView;
    c401 = await MailsPorte.relie({ url: URL401, cle: "essai" }); await Mails.ouvre({ boite: 1 }); await attends(() => R() && tous(".ml-fl").length === 4, "la réception se remplit", 15000); verifie(/Zoé/.test(tous(".ml-fl")[0].textContent) && /Camille, moi/.test(rang("Deux dates").textContent) && tous(".ml-fl.neuf").length === 2, "la réception montre les conversations, la plus récente en haut, les non lues en gras"); verifie(/2/.test((document.querySelector("#rail-mails") || {}).textContent || ""), "le rail dit combien attendent");
    const cadre = () => { const f = tous(".ml-carte:not(.plie) .ml-cz iframe").pop(); return f && f.contentDocument && f.contentDocument.body && f.contentDocument.body.textContent.trim() ? f : null; };
    rang("Deux dates").click(); await attends(() => cadre() && /Parfait/.test(cadre().contentDocument.body.textContent), "le mail s'ouvre", 15000); await attends(() => cadre().getBoundingClientRect().height > 180, "et prend sa hauteur", 8000); verifie(tous(".ml-carte").length === 3 && tous(".ml-carte.plie").length === 2, "les mails d'avant sont repliés"); await attends(() => !rang("Deux dates").classList.contains("neuf") && !du401("f1").some(m => m.lab.includes("UNREAD")), "ouvrir marque comme lu", 8000);
    rang("Ta facture").click(); await attends(() => cadre() && /Clique ici/.test(cadre().contentDocument.body.textContent), "le mail piégé s'ouvre", 15000); await dort401(500); const X = cadre().contentDocument; X.getElementById("p") && X.getElementById("p").click(); [...X.querySelectorAll("a")].forEach(a => a.click()); await dort401(300);
    verifie(window.PIEGE401 === undefined && K().PIEGE401 === undefined && !X.querySelector("script,[onclick],[onerror]"), "un mail piégé ne fait rien, même en cliquant dedans"); verifie(getComputedStyle(R().querySelector(".ml")).backgroundColor !== "rgb(255, 0, 0)", "et ne peint pas l'appli");
    rang("Transport").querySelector('[data-g="archive"]').click(); await attends(() => !rang("Transport") && !du401("f4")[0].lab.includes("INBOX"), "archiver", 8000); q(".ml-bo>.ml-mot button").click(); await attends(() => rang("Transport") && du401("f4")[0].lab.includes("INBOX"), "« Annuler » la ramène", 8000); verifie(true, "une conversation s'archive, et « Annuler » la ramène");

    rang("Zoé").click(); await attends(() => cadre() && /fauteuil/.test(cadre().contentDocument.body.textContent) && q(".ml-rep [data-a]"), "le message du site", 15000); q('.ml-rep [data-a="repond"]').click(); await attends(() => q(".ml-ec .ml-feuille"), "la réponse", 8000); verifie(/zoe@visite\.exemple/.test(q('.ml-ec [data-gens="a"]').outerHTML), "répondre à un message du site écrit au visiteur");
    const feuille = q(".ml-ec .ml-feuille"), ecrit = t => { const Fw = K(), d = feuille.ownerDocument, s = Fw.getSelection(), r = d.createRange(); feuille.focus(); r.setStart(feuille.firstChild, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); d.execCommand("insertText", false, t); }; ecrit("Oui, l'entrée est de plain-pied."); await dort401(150); verifie(/plain-pied/.test(feuille.textContent) && /La Compagnie/.test(feuille.textContent), "on écrit au-dessus de la signature");
    q('.ml-ec [data-e="envoie"]').click(); await attends(() => q(".ml-bo>.ml-mot button") && MailsPorte.sortie().length === 1, "le mail attend quelques secondes", 10000); verifie(!G.envois.length, "rien ne part tout de suite"); q(".ml-bo>.ml-mot button").click(); await attends(() => q(".ml-ec .ml-feuille") && /plain-pied/.test(q(".ml-ec .ml-feuille").textContent), "se raviser rouvre le mail", 8000); verifie(!G.envois.length && !MailsPorte.sortie().length, "« Annuler » reprend le mail entier, rien n'est parti");
    q('.ml-ec [data-e="envoie"]').click(); await attends(() => G.envois.length === 1, "le mail part", 20000); const env = G.envois[0], txt = env.b.split(/\r\n\r\n/).slice(1).map(p => { try { return decodeURIComponent(escape(atob(p.split("\r\n--")[0].replace(/\s+/g, "")))); } catch (e) { return p; } }).join(" "); verifie(env.fil === "f2" && /^To: .*zoe@visite\.exemple/m.test(env.b) && /^In-Reply-To: <m4@exemple>/m.test(env.b) && /plain-pied/.test(txt), "il part dans la même conversation, à la bonne personne (" + env.b.slice(0, 160) + ")");

    const ch = q("[data-q]"); ch.value = "camion"; ch.dispatchEvent(new (K().Event)("input", { bubbles: true })); await attends(() => tous(".ml-fl").length === 1 && /Transport/.test(tous(".ml-fl")[0].textContent), "chercher", 10000); q('[data-a="finCherche"]').click(); await attends(() => tous(".ml-fl").length >= 3, "revenir", 8000); verifie(true, "chercher trouve dans le texte des mails");
    await attends(async () => !!await MailsPorte.filCopie(c401.id, "f1"), "les conversations se gardent ici", 20000); G.coupe = 1; q('[data-a="relis"]').click(); rang("Ta facture").click(); await dort401(300); rang("Deux dates").click(); await attends(() => cadre() && /Parfait/.test(cadre().contentDocument.body.textContent), "sans connexion, le mail s'ouvre", 10000); await attends(() => /Hors connexion/.test(q(".ml-etat").textContent), "l'appli dit qu'elle est hors connexion", 8000); verifie(true, "sans connexion, tout ce qui est gardé se lit"); G.coupe = 0;
  } finally {
    G.coupe = 0; ATELIER_FENETRE.ferme("mails"); if (c401) await MailsPorte.oublie(c401.id); window.fetch = vraiFetch401; delete navigator.onLine; for (const x of await MailsPorte.ecrits.lis()) await MailsPorte.ecrits.ote(x.id); cles401.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
  }
  verifie(!MailsPorte.comptes().length && erreursJs.length === err401, "la boîte se retire, sans erreur (" + erreursJs.slice(err401).slice(0, 3).join(" ; ") + ")");
}
// 402. Écrire à plusieurs depuis la boîte (mails-envois.js, mails-suivi.js), et les phrases toutes faites (mails-phrases.js) : programmer pour trois personnes, voir qui a répondu, relancer
// les autres dans leur conversation ; taper « ;dates » dans un mail. Le faux script ne fait que noter.
{
  const err402 = erreursJs.length, vraiFetch402 = window.fetch, cles402 = ["mep-boites", "mep-boite", "mep-boites-attente", "mep-mails"].map(k => [k, localStorage.getItem(k)]), dort402 = ms => new Promise(f => setTimeout(f, ms)), URL402 = "https://script.google.com/macros/s/" + "DEUXX".repeat(9) + "/exec", N = { prog: [], n: 0, rep: [] };
  const clair402 = raw => { const b = atob(raw.replace(/-/g, "+").replace(/_/g, "/")), x = /^Subject: (.*(?:\r\n[ \t].*)*)/m.exec(b); return { b, objet: x ? x[1] : "" }; }, garde402 = x => Object.assign({ id: "e" + ++N.n, etat: "attend", fil: x.fil || "g" + N.n, lot: x.lot, a: x.a, objet: x.objet, quand: x.quand, sauf: x.sauf || 0, cree: Date.now(), raison: "", parti: 0 }, clair402(x.raw));
  const F402 = {
    bonjour: () => ({ version: MailsScript.VERSION, email: "moi@compagnie.exemple", envoi: [{ email: "moi@compagnie.exemple", nom: "La Compagnie", signature: "", defaut: true }], h: "1", mails: 0 }), dossiers: () => ({ reception: 0, brouillons: 0, spam: 0, programmes: N.prog.filter(x => x.etat === "attend").length, libelles: [] }), liste: () => ({ fils: [], suite: "" }), neuf: () => ({ h: "1", fils: [], nb: 0, arrives: [] }), adresses: () => [], ouvreTous: () => [], brouillon: () => ({ brouillon: "b1", mail: "mb1", fil: "fb1" }), brouillonRetire: () => true,
    programmes: () => N.prog.map(x => Object.assign({}, x, { b: "" })), programmeTous: l => l.map(x => { const e = garde402(x); N.prog.push(e); return { ok: true, envoi: Object.assign({}, e, { b: "" }) }; }), reponses: ids => ids.map(f => ({ fil: f, mid: "<" + f + "@exemple>", objet: "Un mot", l: N.rep.filter(r => r.fil === f) })),
  };
  F402.lot = l => l.map(([f, a]) => ({ ok: true, r: F402[f](...a) }));
  window.fetch = async (u, o) => { if (!String(u.url || u).startsWith(URL402)) return vraiFetch402.call(window, u, o); await dort402(20); const d = JSON.parse(o.body); return new Response(JSON.stringify(F402[d.f] ? { ok: true, r: JSON.parse(JSON.stringify(F402[d.f](...d.args))) } : { ok: false, erreur: "inconnue" })); };
  let c402 = null; Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });
  try {
    const R = () => Mails.racine(), q = s => R().querySelector(s), tous = s => [...R().querySelectorAll(s)], bouton = (s, t) => tous(s).find(b => b.textContent.includes(t)); c402 = await MailsPorte.relie({ url: URL402, cle: "essai" });
    {                                                     // les gens d'une date : trois réservations, dont une sans adresse et une annulée, posées par-dessus la fenêtre « Réservations » (ou à sa place)
      const pose402 = (n, vrai, k) => { const neuf = vrai === null, X = neuf ? (window[n] = {}) : vrai, av = Object.fromEntries(Object.keys(k).map(c => [c, X[c]])); Object.assign(X, k); return () => neuf ? void delete window[n] : void Object.assign(X, av); }, l402 = [{ d: "d1", p: "Zoé", n: "Curtat", m: "zoe@visite.exemple", s: "ok" }, { d: "d1", p: "Sans", n: "Adresse", m: "", s: "ok" }, { d: "d1", p: "Paul", n: "Roux", m: "paul@visite.exemple", s: "annule" }, { d: "d1", p: "Léa", n: "Noir", m: "lea@visite.exemple", s: "attente" }];
      const r1 = pose402("Resa", typeof Resa !== "undefined" ? Resa : null, { deDate: d => l402.filter(r => r.d === d) }), r2 = pose402("ResaLiens", typeof ResaLiens !== "undefined" ? ResaLiens : null, { prete: async () => {}, dates: () => [{ i: "d1", t: "Une date d'essai" }], passee: () => false, nomDate: x => x.t, valeurs: r => ({ titre: "Une date d'essai" }) });
      try {
        await mailsOuvre({ ecrire: { a: [], modele: "mot", valeurs: {} } }); await attends(() => R() && q('.ml-gens [data-a="fichier"]'), "l'envoi à plusieurs, vide", 15000); q('.ml-gens [data-a="fichier"]').click(); await attends(() => bouton(".ml-menu button", "Les gens d'une date"), "le menu", 8000); bouton(".ml-menu button", "Les gens d'une date").click();
        await attends(() => q(".ml-dates [data-d]"), "les dates", 8000); const t402 = q(".ml-dates [data-d]").textContent; q('.ml-dates [data-s="tous"]').click(); const u402 = q(".ml-dates [data-d]").textContent; q(".ml-dates [data-d]").click(); await attends(() => tous(".ml-g").length === 2, "les gens de la date", 8000);
        verifie(/essai1$/.test(t402) && /essai2$/.test(u402) && /Zoé[\s\S]*Léa/.test(q(".ml-qui-liste").textContent), "les gens d'une date s'ajoutent, sans les annulées ni ceux qui n'ont pas d'adresse (" + t402 + ", " + u402 + ")");
      } finally { r1(); r2(); }
    }
    await mailsOuvre({ ecrire: { a: [["ines@visite.exemple", "Inès"], ["theo@visite.exemple", "Théo"], ["nour@visite.exemple", "Nour"]].map(([email, prenom]) => ({ email, prenom })), modele: "mot", valeurs: {} } }); await attends(() => R() && tous(".ml-g").length === 3 && /3 personnes/.test(q('[data-a="envoie"]').textContent), "l'envoi à plusieurs s'ouvre", 15000);
    q('.ml-en [data-a="heures"]').click(); await attends(() => tous(".ml-menu button").length >= 3, "les heures", 8000); tous(".ml-menu button")[0].click(); await attends(() => q(".ml-boite button[type=submit]"), "on demande avant", 15000); verifie(!N.prog.length && /Programmer ce mail à 3 personnes/.test(q(".ml-boite").textContent), "rien n'est programmé sans accord"); q(".ml-boite button[type=submit]").click();
    await attends(() => bouton(".ml-mot button", "Suivre"), "c'est programmé", 20000); verifie(N.prog.length === 3 && new Set(N.prog.map(x => x.a)).size === 3 && N.prog.every(x => x.lot === N.prog[0].lot && x.quand > Date.now() && !/^(Cc|Bcc):/m.test(x.b)), "trois mails programmés ensemble, chacun le sien");
    bouton(".ml-mot button", "Suivre").click(); await attends(() => tous(".ml-eu").length === 3, "le suivi s'ouvre dans la boîte", 15000); verifie(/Annuler les 3 envois/.test(q(".ml-faire").textContent), "tant qu'ils attendent, ils s'annulent");
    N.prog.forEach(x => { x.etat = "parti"; x.parti = Date.now() - 1000; }); N.rep.push({ fil: N.prog[0].fil, de: "Inès", email: "ines@visite.exemple", date: Date.now(), extrait: "Avec plaisir !", auto: 0, refus: 0 }); q('[data-a="envoiRegarde"]').click(); await attends(() => q(".ml-eu.ok") && /Avec plaisir/.test(q(".ml-eu.ok").textContent), "la réponse se voit", 15000); verifie(/Relancer les 2 sans réponse/.test(q(".ml-faire").textContent), "on voit qui a répondu, et qui relancer");
    q('[data-a="envoiRelance"]').click(); await attends(() => q(".ml-en") && tous(".ml-g").length === 2 && /^Re: Un mot/.test(q(".ml-objet").textContent), "la relance", 15000); verifie(!/Inès/.test(q(".ml-qui-liste").textContent), "la relance va aux deux autres, dans leur conversation"); q('.ml-en [data-a="retour"]').click(); await attends(() => tous(".ml-eu").length === 3, "retour au suivi", 15000);

    q('.ml-haut [data-a="ecris"]').click(); await attends(() => q(".ml-ec .ml-feuille"), "un mail neuf", 8000); const f = q(".ml-ec .ml-feuille"), D402 = f.ownerDocument, K402 = D402.defaultView, s = K402.getSelection(), r = D402.createRange(); f.focus(); r.setStart(f.firstChild, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); D402.execCommand("insertText", false, "Bonjour. ;dat"); await attends(() => q(".ml-phs button"), "« ;dat » propose une phrase", 8000);
    (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).dispatchEvent(new K402.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })); await attends(() => /en tête/.test(f.textContent), "elle se pose", 8000); verifie(!/;dat/.test(f.textContent) && /^\[.*\]$/.test(String(s)), "« ;dat » puis Entrée pose la phrase, sa case à remplir choisie (" + s + ")"); D402.execCommand("insertText", false, "le mois de mai"); verifie(/le mois de mai/.test(f.textContent) && !/\[/.test(f.textContent), "taper remplit la case"); q('.ml-ec [data-e="jette"]').click(); await dort402(300);
  } finally {
    ATELIER_FENETRE.ferme("mails"); if (c402) await MailsPorte.oublie(c402.id); window.fetch = vraiFetch402; delete navigator.onLine; for (const x of await MailsPorte.ecrits.lis()) await MailsPorte.ecrits.ote(x.id); cles402.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
  }
  verifie(!MailsPorte.comptes().length && !MailsSuivi.liste().length && erreursJs.length === err402, "boîte retirée, suivi oublié, sans erreur (" + erreursJs.slice(err402).slice(0, 3).join(" ; ") + ")");
}
// 403. Une boîte installée par l'appli Boîte mail (mails-ancien.js) se relie avec son code, et ses modèles, ses phrases et ses pieds de page se reprennent (mails-reprise.js) :
// même allure, blocs qu'on peut changer, images mises dans le site. Le faux moteur répond comme le vrai ; rien ne reste après.
{
  const err403 = erreursJs.length, vraiFetch403 = window.fetch, cles403 = ["mep-boites", "mep-boite", "mep-boites-attente", "mep-mails"].map(k => [k, localStorage.getItem(k)]), URL403 = "https://script.google.com/macros/s/" + "TROIS".repeat(9) + "/exec", DQ = window.ATELIER_DISQUE, avant403 = [MailsModeles.miens(), MailsModeles.blocs(), MailsModeles.phrases()].map(l => l.length), b64_403 = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const png403 = (() => { const c = document.createElement("canvas"); c.width = 60; c.height = 30; const x = c.getContext("2d"); x.fillStyle = "#c8432b"; x.fillRect(0, 0, 60, 30); return c.toDataURL("image/png"); })(), bloc403 = (id, R, h) => `<table data-bloc="${id}" data-reglages="${JSON.stringify(Object.assign({ plugin: id, fond: "aucun", bordure: "aucune", alignement: "gauche" }, R)).replace(/"/g, "&quot;")}" width="100%"><tbody><tr><td style="padding:0">${h || ""}</td></tr></tbody></table>`;
  const T403 = { version: "essai", moteur: { version: 53, peut: [] }, compte: "moi@compagnie.exemple", adresses: { liste: [{ email: "moi@compagnie.exemple", nom: "La Compagnie" }], defaut: "moi@compagnie.exemple", reglages: { par: {} } }, expediteurs: { liste: ["La Compagnie"], defaut: "La Compagnie", campagnes: "La Compagnie" }, contacts: [], groupes: [], campagnes: [],
    piedsPage: [{ id: "p1", nom: "Pied d'essai", contenu: '<table><tbody><tr><td><img src="cid:logoEssai403" width="60" alt="Logo"></td><td><b>La Compagnie</b><br>Genève</td></tr></tbody></table>' }],
    modeles: [{ id: "m1", nom: "Tournée d'essai", objet: "{{prenom}}, trois dates", corps: bloc403("titre", { texte: "En route", soulignement: "trait", alignement: "centre" }) + bloc403("dates", { style: "tableau", elements: [{ date: "14 nov. 2027", lieu: "Salle du Lac", ville: "Vevey" }] }) + bloc403("boutons", { elements: [{ texte: "Réserver", lien: "https://visite.exemple/r", style: "plein" }] }), pied_de_page: "Pied d'essai", theme: "neon|#ff3fb4" }, { id: "m2", nom: "Mot d'essai", objet: "Bonjour", corps: "Bonjour {{prenom}},\n\nÀ bientôt !", pied_de_page: "", theme: "" }] };
  const F403 = { donneesTableauDeBord: () => T403, mesPhrases: () => [{ id: "ph1", nom: "Merci d'essai", raccourci: ";mercessai", html: "<p>Merci pour votre <b>retour</b></p>" }], mesBlocs: () => [], lireImages: ids => Object.fromEntries(ids.filter(i => i === "logoEssai403").map(i => [i, png403])), dossiersGmail: () => ({ comptes: {}, libelles: [] }), listerFils: () => ({ fils: [], suite: "" }), adressesConnues: () => [], envoisProgrammes: () => [], changementsDepuis: () => ({ version: 1, historyId: "1", fils: [] }) };
  window.fetch = async (u, o) => { if (!String(u.url || u).startsWith(URL403)) return vraiFetch403.call(window, u, o); const d = JSON.parse(o.body); return new Response(JSON.stringify(d.jeton !== "essai403" ? { ok: false, erreur: "Jeton refusé" } : F403[d.f] ? { ok: true, r: JSON.parse(JSON.stringify(F403[d.f](...(d.args || [])))) } : { ok: true, r: [] })); };
  Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true });
  try {
    await Mails.ouvre({ biblio: 1 }); const R = () => Mails.racine(), q = s => R().querySelector(s), tous = s => [...R().querySelectorAll(s)], bouton = (s, t) => tous(s).find(b => b.textContent.includes(t)); await attends(() => R() && q(".ml-c"), "les modèles", 15000);
    bouton(".ml-onglets button", "Boîte").click(); await attends(() => q('[data-c="codeBm"]'), "l'étape « déjà dans Boîte mail »", 8000); q(".ml-deja").open = true; q('[data-c="codeBm"]').value = "boitemail://relier?c=" + b64_403(JSON.stringify({ u: URL403, j: "essai403", e: "moi@compagnie.exemple" })); q('[data-a="codeBm"]').click(); await attends(() => q('[data-a="reprend"]'), "la boîte de Boîte mail se relie", 15000);
    q('[data-a="reprend"]').click(); await attends(() => q(".ml-rep-bm") && tous(".ml-rbg label").length === 3, "ce que garde Boîte mail", 15000); q('[data-tous="pieds"]').click(); verifie(/\(4\)/.test(q(".ml-rep-bm button[type=submit]").textContent) && /;mercessai/.test(q(".ml-rbp").textContent), "deux modèles, un pied de page et une phrase à reprendre (" + q(".ml-rep-bm button[type=submit]").textContent + ")");
    q(".ml-rep-bm button[type=submit]").click(); await attends(() => bouton(".ml-mot button", "Les voir"), "ils arrivent", 20000); bouton(".ml-mot button", "Les voir").click(); await attends(() => q(".ml-dossier") && tous(".ml-c").length === 2, "dans leur dossier", 15000);
    const m = MailsModeles.miens().find(x => x.nom === "Tournée d'essai"), types403 = m.b.map(b => b.t).join(), c403 = MailsModeles.compile(m, {}); verifie(m.a.pr === "bm-neon" && types403 === "titre,ligne,agenda,bouton,colonnes" && /background-color:#17142b/.test(c403.html) && /#ff3fb4/.test(c403.html), "un modèle repris garde son allure, et ses blocs se changent ici (" + m.a.pr + " : " + types403 + ")");
    const im403 = m.b[4].c[0].b[0].im.src; verifie(MailsModeles.peutImages() ? im403 === "../photos/bm-logoEssai403.png" && site.photos.includes("bm-logoEssai403.png") && (!DQ || !!await DQ.lit("photos/bm-logoEssai403.png")) : im403 === "", "son logo est dans le site, ou sa place est vide si l'Atelier n'y est pas relié (" + im403 + ")");
    verifie(MailsModeles.phrases().some(p => p.rac === "mercessai") && MailsModeles.blocs()[0].nom === "Pied d'essai", "la phrase et le pied de page sont là");
  } finally {
    ATELIER_FENETRE.ferme("mails"); for (const c of MailsPorte.comptes()) await MailsPorte.oublie(c.id); for (const m of MailsModeles.miens().filter(x => /^m[12]$/.test(x.bm || ""))) await MailsModeles.retire(m.id); for (const b of MailsModeles.blocs().filter(x => x.bm === "pied:Pied d'essai")) await MailsModeles.retireBloc(b.id); await MailsModeles.retirePhrase("bm-ph1"); await MailsModeles.dossierRetire(MailsReprise.DOSSIER);
    site.photos = site.photos.filter(x => x !== "bm-logoEssai403.png"); delete imports["bm-logoEssai403.png"]; if (DQ) await DQ.retire("photos/bm-logoEssai403.png"); window.fetch = vraiFetch403; delete navigator.onLine; cles403.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v));
  }
  verifie(!MailsPorte.comptes().length && [MailsModeles.miens(), MailsModeles.blocs(), MailsModeles.phrases()].every((l, i) => l.length === avant403[i]) && erreursJs.length === err403, "tout est retiré, sans erreur (" + erreursJs.slice(err403).slice(0, 3).join(" ; ") + ")");
}
// 450. Le créateur de formulaires (formulaires-*.js) : un formulaire de départ, un champ de plus, son intitulé, ses réglages, un style, « Essayer » jusqu'au mail,
// les façons de choisir une date, l'ancien formulaire laissé tel quel. Tout s'annule.
{
  choisit(null); range(); const P450 = JSON.stringify(P), n450 = pile.length, err450 = erreursJs.length, k450 = clePartout(), e450 = JSON.stringify(store.pages[k450] || null), sales450 = [...sales], cles450 = ["mep-form-studio", "mep-fenetres"], avant450 = cles450.map(k => localStorage.getItem(k));
  const dort450 = n => new Promise(f => setTimeout(f, n)), R450 = () => ATELIER_FENETRE.ouverte("formstudio"), q450 = s => R450().querySelector(s), I450 = () => { const d = q450(".fs-toile iframe").contentDocument; return d && d.querySelector(".mepw-form"); };
  const ecrit450 = (i, v) => { const K = i.ownerDocument.defaultView; i.focus(); i.value = v; i.dispatchEvent(new K.Event("input", { bubbles: true })); i.dispatchEvent(new K.Event("change", { bubbles: true })); }, groupe450 = async g => { const b = q450(`.fs-corps [data-ouvre="${g}"]`); if (b && b.getAttribute("aria-expanded") !== "true") b.click(); await dort450(120); };
  cles450.forEach(k => localStorage.removeItem(k));
  try {
    const S = await FormStudio.ouvre({ neuf: true }); await attends(() => R450() && q450(".fs-tiroir"), "les formulaires de départ"); const t450 = [...R450().querySelectorAll(".fs-tiroir *")].map(e => e.shadowRoot).filter(Boolean)[0], tf450 = t450 ? [...t450.querySelectorAll(".mepw-form")] : []; verifie(tf450.length >= 10 && tf450.every(f => f.getBoundingClientRect().height > 20), "les formulaires de départ se montrent pour de vrai (" + tf450.length + ")");
    S.nouveau("inscription"); if (q450(".fs-tiroir [data-ferme]")) q450(".fs-tiroir [data-ferme]").click(); const D450 = () => P.aj.find(a => a.id === S.etat().id).data; await attends(() => I450() && I450().querySelectorAll(".mepw-ch").length >= 7, "l'aperçu du formulaire d'inscription");
    const f450 = trouve(cleAjout(P.aj.find(a => a.id === S.etat().id))), nb450 = D450().champs.length; verifie(f450 && f450.querySelector(".mepw-form.mepw-fx") && f450.offsetHeight > 300, "il est aussi dans la page (" + (f450 && f450.offsetHeight) + " px)");
    const l450 = I450().querySelectorAll(".mepw-dl select"); verifie(l450.length === 3 && l450[2].options.length > 90, "une date de naissance se choisit dans trois listes (" + (l450[2] && l450[2].options.length) + " années)");
    const fo450 = I450().querySelector(".mepw-cx>.mepw-fo"), st450 = fo450 && I450().ownerDocument.defaultView.getComputedStyle(fo450, "::after"), m450 = st450 && (st450.maskImage || st450.webkitMaskImage || "") + st450.backgroundImage + st450.borderImageSource; verifie(fo450 && /url\(|gradient/.test(m450), "le trait « Croquis » des champs est dessiné (" + String(m450).slice(0, 40) + ")");
    S.ajouteChamp("note"); await dort450(250); verifie(D450().champs.length === nb450 + 1 && I450().querySelectorAll(".mepw-et").length >= 5, "un champ « Étoiles » de plus"); ecrit450(q450('.fs-corps [data-p="c.l"]'), "Votre humeur"); await dort450(250); verifie(/Votre humeur/.test(I450().textContent) && /Votre humeur/.test(trouve(cleAjout(P.aj.find(a => a.id === S.etat().id))).textContent), "son intitulé s'écrit, dans l'aperçu et dans la page");
    S.ajouteChamp("date"); await dort450(250); for (const [k, s] of [["molettes", ".mepw-mos"], ["calo", ".mepw-cal-o"], ["jours", ".mepw-jos"], ["cal", ".mepw-dj"]]) { q450(`.fs-corps [data-segs="c.sd"] [data-v="${k}"]`).click(); await dort450(250); verifie(I450().querySelector(s), "une date, autrement : " + k); }
    S.onglet("allure"); await dort450(150); await groupe450("a-da"); await attends(() => { const c = I450().querySelector(".mepw-cal:not([hidden])"); return c && c.offsetHeight > 150; }, "le calendrier ouvert dans l'aperçu", 8000); verifie(true, "« Calendrier », dans l'allure, le montre ouvert"); S.onglet("champ");
    S.style("bonbon"); await dort450(300); verifie(D450().cr >= 20 || /pilule|souple/.test((D450().s || {}).f || ""), "un style tout fait change l'allure (" + [D450().cr, (D450().s || {}).f] + ")"); verifie(/Votre humeur/.test(I450().textContent), "et garde les champs");
    S.nouveau("rappel"); if (q450(".fs-tiroir [data-ferme]")) q450(".fs-tiroir [data-ferme]").click(); await attends(() => I450() && I450().querySelectorAll(".mepw-ch").length === D450().champs.length && D450().champs.length < 6, "« Être rappelé »"); D450().mail = "essai@exemple.ch"; q450('[data-fait="essai"]').click(); await dort450(500);
    I450().querySelector("[type=submit]").click(); await dort450(300); verifie(I450().querySelectorAll(".mepw-faux").length >= 2, "« Essayer » : vide, il dit ce qui manque"); [...I450().querySelectorAll("input[type=text]:not(.mepw-miel),input[type=tel]")].filter(i => !i.hidden).forEach(i => ecrit450(i, i.type === "tel" ? "079 123 45 67" : "Camille")); I450().querySelector("[type=submit]").click();
    await attends(() => /essai@exemple\.ch/.test(R450().textContent) && /Camille/.test(R450().textContent), "le mail que reçoit la compagnie", 9000); verifie(true, "rempli, il montre le mail qui arriverait");
    { const e451 = JSON.stringify(store.pages[CLE_SITE] || null), s451 = [...sales];        // le même, avec un modèle de mail : sa mise en page, et le nom écrit une seule fois
      try {
        regleSite(r => { r.envoi = "https://script.google.com/macros/s/essai/exec"; }); D450().b = Object.assign(D450().b || {}, { rem: mailsPrend("form-recu") }); q450('[data-fait="rejoue"]').click(); await dort450(400);
        [...I450().querySelectorAll("input[type=text]:not(.mepw-miel),input[type=tel]")].filter(i => !i.hidden).forEach(i => ecrit450(i, i.type === "tel" ? "079 123 45 67" : "Camille")); I450().querySelector("[type=submit]").click();
        const mail451 = () => { const f = q450(".fs-mail-vrai"); return f && f.contentDocument && f.contentDocument.body ? f.contentDocument.body.textContent.replace(/\s+/g, " ") : ""; }; await attends(() => /a écrit/.test(mail451()), "le modèle de mail dans « Essayer »", 9000);
        verifie(/Camille a écrit/.test(mail451()) && !/Camille Camille|\{\{/.test(mail451()) && q450(".fs-mail-vrai").offsetHeight > 100, "avec un modèle de mail, « Essayer » montre le vrai mail");
      } finally { delete D450().b.rem; if (e451 === "null") delete store.pages[CLE_SITE]; else store.pages[CLE_SITE] = JSON.parse(e451); Fil.dehors([CLE_SITE]); sales = new Set(s451); peint(); } }
    ATELIER_FENETRE.ferme("formstudio"); verifie(!R450(), "la fenêtre se referme");
    // vivant, dans la page : « Naviguer »
    choisit(null); ajoute("formulaire", accentsTheme({ fx: 1, s: {}, b: {}, cf: "#ffffff", cc: "#111111", cb: "#111111", champs: [{ id: "a", type: "date", l: "Date de naissance", sd: "cal", req: 1 }, { id: "b", type: "date", l: "Né le", sd: "molettes" }, { id: "c", type: "texte", l: "Parent", si: { r: [["a", "a<", "18"]] } }] }), 420, 420, { nom: "Dates" });
    const c450 = P.aj[P.aj.length - 1], v450 = s => trouve(cleAjout(c450)).querySelector(s), dv450 = k => v450(`[data-c="${k}"] .mepw-dv`).value, montre450 = () => trouve(cleAjout(c450)).scrollIntoView({ block: "center", behavior: "instant" });
    verifie(v450('[data-c="c"]').getClientRects().length > 0, "en modification, un champ soumis à une condition se voit"); document.querySelector('#mode [data-v="nav"]').click(); await dort450(400); montre450();
    verifie(!v450('[data-c="c"]').getClientRects().length, "en « Naviguer », le parent n'est pas demandé d'avance");
    v450('[data-c="a"] .mepw-dj').click(); await dort450(300); const cal450 = [...doc.querySelectorAll(".mepw-cal")].find(c => !c.hidden), r450 = cal450 && cal450.getBoundingClientRect(); verifie(cal450 && cal450.querySelector(".mepw-cal-a") && r450.width > 200 && r450.left >= -1 && r450.right <= win.innerWidth + 1, "le calendrier d'une naissance s'ouvre sur les années, dans l'écran (" + (r450 && [r450.left, r450.top, r450.right, r450.bottom].map(Math.round)) + ")");
    const an450 = new Date().getFullYear() - 10; cal450.querySelector(`[data-a="${an450}"]`).click(); await dort450(80); cal450.querySelector('[data-m="1"]').click(); await dort450(80); cal450.querySelector(`[data-j="${an450}-01-24"]`).click(); await dort450(150); verifie(dv450("a") === an450 + "-01-24" && cal450.hidden && v450('[data-c="a"] .mepw-i').value === "24/01/" + an450, "trois clics : 24 janvier " + an450 + " (" + dv450("a") + ")");
    verifie(v450('[data-c="c"]').getClientRects().length > 0, "moins de dix-huit ans : le parent est demandé");
    const mo450 = [...trouve(cleAjout(c450)).querySelectorAll('[data-c="b"] .mepw-mo')]; verifie(mo450.length === 3 && !dv450("b"), "trois molettes, et rien de répondu tant qu'on n'y touche pas"); mo450[2].focus(); mo450[2].dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true })); await dort450(900);
    const l450b = mo450.map(c => { const b = c.getBoundingClientRect(), m = b.top + b.height / 2, x = [...c.children].find(e => { const z = e.getBoundingClientRect(); return z.top <= m && z.bottom >= m; }); return x ? x.textContent.trim() : ""; }); verifie(/^\d{4}-\d\d-\d\d$/.test(dv450("b")) && l450b[2] === dv450("b").slice(0, 4), "une molette tourne, et s'arrête sur l'année répondue (" + l450b.join(" ") + ", " + dv450("b") + ")");
    document.querySelector('#mode [data-v="edit"]').click(); await dort450(300);
    // un ancien formulaire : ouvrir le créateur ne le change pas
    choisit(null); ajoute("formulaire", { champs: [{ type: "texte", l: "Nom", req: true }, { type: "date", l: "Date de naissance" }], bouton: "Envoyer" }, 400, 300, { nom: "Ancien" }); const a450 = P.aj[P.aj.length - 1], j450 = JSON.stringify(a450); await FormStudio.ouvre({ id: a450.id }); await attends(() => I450() && I450().querySelectorAll(".mepw-dl select").length === 3, "l'ancien formulaire dans le créateur"); ATELIER_FENETRE.ferme("formstudio"); verifie(JSON.stringify(a450) === j450 && trouve(cleAjout(a450)).querySelector('input[type="date"]'), "un ancien formulaire, ouvert puis refermé : il n'a pas bougé");
    choisit(trouve(cleAjout(a450))); FAITS_ELEMENTS.formDates(); await dort450(200); verifie(trouve(cleAjout(a450)).querySelectorAll(".mepw-dl select").length === 3, "« Des dates plus pratiques » : un clic, et il a ses trois listes");
  } finally {
    if (mode !== "edit") document.querySelector('#mode [data-v="edit"]').click(); ATELIER_FENETRE.ferme("formstudio"); choisit(null); while (pile.length > n450) recule(pile, avenir); choisit(null); if (e450 === "null") delete store.pages[k450]; else store.pages[k450] = JSON.parse(e450); Fil.dehors([k450]); sales = new Set(sales450); posePolices(); peint(); cles450.forEach((k, i) => avant450[i] == null ? localStorage.removeItem(k) : localStorage.setItem(k, avant450[i]));
  }
  verifie(JSON.stringify(P) === P450 && erreursJs.length === err450, "créateur de formulaires : tout annulé, la page est comme avant, sans erreur (" + erreursJs.slice(err450).slice(0, 2).join(" ; ") + ")");
}
// 500. Tout mettre dans un onglet, un volet d'accordéon, un bloc (zones.js, vivant.js) : un formulaire ajouté par le volet de droite, un composant, un bouton
// glissé à la souris, un accordéon garni dans un onglet ; les hauteurs suivent, un onglet fermé se cache, un volet pousse ce qui est dessous en « Naviguer », tout s'annule.
{
  choisit(null); range(); const P500 = JSON.stringify(P), n500 = pile.length, err500 = erreursJs.length, dort500 = n => new Promise(f => setTimeout(f, n)), vus500 = l => l.every(e => e.getClientRects().length && win.getComputedStyle(e).visibility === "visible");
  const contenu500 = Z => enfantsBoite(Z).map(a => trouve(cleAjout(a))), tient500 = Z => { const z = trouve(Z), b = z.getBoundingClientRect(); return contenu500(Z).every(e => { const r = e.getBoundingClientRect(); return r.bottom <= b.bottom + 3 && r.right <= b.right + 3 && r.left >= b.left - 3; }); };
  try {
    NOUVEAUX.section(); NOUVEAUX.onglets(); const M = sel, h0 = trouve(M).offsetHeight; amene(trouve(M), "center"); await dort500(200);
    ouverts[M + "|items"] = 0; peint(); const b0 = document.querySelector('#panneau [data-act="zoneAjoute"][data-n="formulaire"]'); verifie(!!b0, "le volet des onglets propose d'ajouter dans l'onglet"); b0.click(); await dort500(400);
    const Z0 = ajoutDe(sel).dans; verifie(Zones.est(Z0) && Zones.entreeDe(Z0).M === M && ajoutDe(sel).type === "formulaire" && trouve(M).offsetHeight > h0 + 150 && tient500(Z0), "un formulaire entre dans l'onglet, qui prend sa hauteur (" + h0 + " puis " + trouve(M).offsetHeight + " px)");
    choisit(trouve(M)); Zones.ouvre(M, 1); Zones.vise(M, 1, true); NOUVEAUX["cp:glitchTexte"](); await dort500(300); const Z1 = ajoutDe(sel).dans; choisit(trouve(M)); Zones.vise(M, 1, true); NOUVEAUX.bouton(); const B = sel;
    verifie(Zones.entreeDe(Z1).i === 1 && contenu500(Z1).length === 2 && tient500(Z1) && vus500(contenu500(Z1)), "un composant animé et un bouton tiennent dans le deuxième onglet");
    verifie(!vus500(contenu500(Z0)), "le premier onglet, fermé, cache son formulaire");
    choisit(trouve(M)); Zones.vise(M, 2, true); Zones.ouvre(M, 2); NOUVEAUX.accordeon(); const A = sel; choisit(trouve(A)); Zones.ouvre(A, 1); Zones.vise(A, 1, true); NOUVEAUX.bouton(); await dort500(200); const ZA = ajoutDe(sel).dans;
    verifie(Zones.entreeDe(ZA).M === A && Zones.autourDe(porteurDe(A)) === ajoutDe(A).dans && tient500(ZA) && trouve(ajoutDe(A).dans).offsetHeight >= trouve(A).offsetHeight - 1, "un accordéon garni tient dans le troisième onglet");
    { // à la souris : le bouton du deuxième onglet en sort, puis y revient
      choisit(trouve(M)); Zones.ouvre(M, 1); await dort500(150); choisit(trouve(B)); const ev = (t, x, y) => { const e = doc.elementFromPoint(x, y) || doc.body; e.dispatchEvent(new win.MouseEvent(t, { bubbles: true, cancelable: true, view: win, clientX: x, clientY: y, button: 0, buttons: t === "mouseup" ? 0 : 1, detail: 1 })); };
      const va = async (dx, dy) => { const r = trouve(B).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; ev("mousedown", x, y); for (let i = 1; i <= 10; i++) { ev("mousemove", x + dx * i / 10, y + dy * i / 10); await dort500(16); } ev("mouseup", x + dx, y + dy); await dort500(250); };
      const pan = trouve(M).getBoundingClientRect(), r0 = trouve(B).getBoundingClientRect(), dx = pan.right + 160 - r0.left - r0.width / 2; await va(dx, 0); const dehors = !Zones.est(ajoutDe(B).dans);
      const r1 = trouve(B).getBoundingClientRect(), p1 = Zones.panneau(M, 1).getBoundingClientRect(); await va(p1.left + p1.width / 2 - r1.left - r1.width / 2, p1.top + p1.height / 2 - r1.top - r1.height / 2);
      verifie(dehors && ajoutDe(B).dans === Z1, "à la souris, un bouton sort de l'onglet et y revient (" + dehors + ", " + (ajoutDe(B).dans === Z1) + ")"); }
    { // un volet qui s'ouvre pousse ce qui est dessous
      choisit(null); NOUVEAUX.section(); NOUVEAUX.accordeon(); const K = sel; Zones.entrees(ajoutDe(K)).forEach(x => { x.ouvert = false; }); rendu(); choisit(trouve(K)); Zones.ouvre(K, 1); Zones.vise(K, 1, true); NOUVEAUX.formulaire(); rendu(); Zones.miens(trouve(K), "details").forEach(d => { d.open = false; }); Zones.mesure();
      choisit(null); NOUVEAUX.texte(); const T = sel; ajoutDe(T).dans = ajoutDe(K).dans; Object.assign(P.el[T].d, { y: P.el[K].d.y + trouve(K).offsetHeight + 20, x: P.el[K].d.x, acc: P.el[K].d.acc || "g" }); rendu(); valide(); peint(); amene(trouve(K), "center"); await dort500(200);
      const y0 = rectPage(trouve(T)).t; document.querySelector('[data-v="nav"]').click(); await dort500(300); const s = Zones.miens(trouve(K), "summary")[1]; s.click(); await dort500(500); const y1 = rectPage(trouve(T)).t, k1 = rectPage(trouve(K)).b; s.click(); await dort500(500); const y2 = rectPage(trouve(T)).t; document.querySelector('[data-v="edit"]').click(); await dort500(300);
      verifie(y1 > y0 + 150 && y1 >= k1 - 1 && Math.abs(y2 - y0) < 1.5, "un volet qui s'ouvre pousse le texte d'en dessous, et le rend en se fermant (" + [y0, y1, y2].map(Math.round).join(", ") + " px)"); }
    { // des photos qui prennent leur taille après coup : le module, puis la section, s'allongent, sans pas de plus dans « Annuler »
      choisit(null); NOUVEAUX.section(); NOUVEAUX.onglets(); const G = sel, S = ajoutDe(G).dans, garde = choisirPhoto, PH = (site.photos || []).filter(p => /-900\./.test(p)).slice(-6).map(p => "../photos/" + p); choisirPhoto = f => f(PH, PH.map(() => ({ f: {} })));
      Zones.vise(G, 1, true); Zones.ouvre(G, 1); const n = pile.length; try { NOUVEAUX.galerieMosaique(); } finally { choisirPhoto = garde; }
      for (let i = 0; i < 30 && [...trouve(G).querySelectorAll("img")].some(i => !i.complete); i++) await dort500(100); await dort500(500); const g = rectPage(trouve(G)), b = rectPage(trouve(S));
      verifie(PH.length > 2 && g.b - g.t > 250 && b.b >= g.b - 1 && pile.length === n + 1 && dernier === JSON.stringify(P), "des photos arrivent dans un onglet : la section s'allonge avec lui (" + [g.b - g.t, b.b - g.b].map(Math.round).join(", ") + " px)"); }
    verifie(erreursJs.length === err500, "aucune erreur pendant qu'on garnit les modules" + (erreursJs[err500] ? " : " + erreursJs[err500] : ""));
  } finally {
    if (mode !== "edit") document.querySelector('[data-v="edit"]').click(); choisit(null); while (pile.length > n500) recule(pile, avenir); choisit(null); range(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  const j500 = x => { const o = JSON.parse(x); delete o.out; return JSON.stringify([o.aj, o.el, o.sec]); }; verifie(j500(JSON.stringify(P)) === j500(P500), "tout s'annule : la page est comme avant");
}

// 501. Dessiner un module (mod-parties.js, mod-styles*.js, mod-*.js) : une partie choisie, une seule entrée, le survol, une partie cliquée à la souris ; un style tout fait pour
// chaque module sans toucher à ce qu'il dit ; un tableau trié, une galerie qui se déplie, un texte qui défile en « Naviguer » ; tout s'annule.
{
  choisit(null); range(); const P501 = JSON.stringify(P), n501 = pile.length, err501 = erreursJs.length, dort501 = n => new Promise(f => setTimeout(f, n)), garde501 = choisirPhoto, PH501 = (site.photos || []).filter(p => /-900\./.test(p)).slice(0, 7).map(p => "../photos/" + p);
  const st501 = (q, k) => [...doc.querySelectorAll(q)].map(e => win.getComputedStyle(e)[k]), part501 = (M, k, i) => Parties.entre(Parties.cle(M, Parties.listeDe(ajoutDe(M)).find(p => p.k === k), i)), pose501 = () => { rendu(); valide(); peint(); };
  choisirPhoto = (f, pl) => pl ? f(PH501, PH501.map(() => ({ f: {} }))) : f(PH501[0], { f: {} });
  const annule501 = n => { while (pile.length > n) recule(pile, avenir); choisit(null); };
  try {
    NOUVEAUX.section(); NOUVEAUX.onglets(); pose501(); const M = sel, B = M + ">.mepw>.mepw-ong-t>button"; amene(trouve(M), "center"); await dort501(200);
    document.querySelector('#panneau [data-rub="dessin"]').click(); await dort501(600); const puce = [...document.querySelectorAll("#panneau .parties button")].find(b => /Tous les onglets/.test(b.textContent)); verifie(!!puce && document.querySelectorAll("#panneau .mst-v").length >= 12, "le volet « Dessin » montre les parties et les styles d'un module (" + document.querySelectorAll("#panneau .mst-v").length + " styles)");
    puce.click(); await dort501(150); ecrire("c.bg", "#112233"); ecrire("c.rayon", 18); pose501(); part501(M, "un", 2); ecrire("c.bg", "#00aa00"); pose501();
    verifie(st501(B, "backgroundColor").join() === "rgb(17, 34, 51),rgb(17, 34, 51),rgb(0, 170, 0)" && st501(B, "borderTopLeftRadius").every(x => x === "18px"), "tous les onglets, puis un seul, prennent leur couleur (" + st501(B, "backgroundColor").join(" ") + ")");
    verifie(!!ajoutDe(M).data.parts.tous && !!ajoutDe(M).data.items[2].parts && !Object.keys(P.el).some(k => k.startsWith(":is(")), "le dessin se range dans le module");
    { const r = doc.querySelectorAll(B)[1].getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; for (const t of ["mousedown", "mouseup", "click"]) { const e = doc.elementFromPoint(x, y); e.dispatchEvent(new win.MouseEvent(t, { bubbles: true, cancelable: true, view: win, clientX: x, clientY: y, button: 0, detail: 1 })); } await dort501(200); verifie(/^Onglet « /.test(Parties.nom(sel)) && doc.querySelectorAll(B)[1].classList.contains("on"), "pendant qu'on dessine, un clic sur un autre onglet le prend (" + Parties.nom(sel) + ")"); }
    { // le clavier remonte, l'annulation rend l'onglet à ses voisins
      const n = pile.length; part501(M, "un", 0); ecrire("g.rot", -6); pose501(); recule(pile, avenir); verifie(pile.length === n && !/-6/.test(JSON.stringify(ajoutDe(M).data.items[0].parts || 0)), "« Annuler » retire le réglage d'une partie"); }
    { // au clic droit, la partie sous la souris
      choisit(trouve(M)); Parties.droit(doc.querySelectorAll(B)[1]); menuObjet(200, 200, []); const b = [...document.querySelectorAll("#menu button")].find(x => /Onglet « Deuxième »/.test(x.textContent)); if (b) b.click(); await dort501(150); verifie(!!b && Parties.nom(sel) === "Onglet « Deuxième »", "au clic droit, « Dessiner » prend l'onglet sous la souris (" + (b ? Parties.nom(sel) : "absent du menu") + ")"); }
    annule501(n501);
    { // un réglage mis puis effacé, sur chaque partie : l'étape se range, rien ne reste, tout s'annule
      const rate = []; for (const type of ["onglets", "accordeon", "blocs", "galerie", "rebours"]) { const n = pile.length; choisit(null); NOUVEAUX.section(); NOUVEAUX[type](); pose501(); const E = sel, d0 = JSON.stringify(ajoutDe(E).data);
        for (const p of Parties.listeDe(ajoutDe(E))) { const k = Parties.cle(E, p, 0, ajoutDe(E)), h = pile.length; try { Parties.entre(k); ecrire("c.bg", "#112233"); pose501(); ecrire("c.bg", null); pose501(); if (JSON.stringify(ajoutDe(E).data) !== d0 || pile.length !== h + 2) rate.push(type + " " + p.k); } catch (e) { rate.push(type + " " + p.k + " : " + e.message); } while (pile.length > h) recule(pile, avenir); }
        annule501(n); }
      verifie(!rate.length, "effacer le dernier réglage d'une partie la rend d'origine, sans erreur" + (rate.length ? " : " + rate.slice(0, 6).join(" ; ") : "")); }
    const faits = [];
    for (const [type, T] of [["onglets"], ["accordeon"], ["blocs"], ["galerie"], ["tableau"], ["rebours"], ["son"], ["plan"], ["defilant"], ["reseaux"], ["partage"]]) {
      if (!(window.STYLES_MODULES || STYLES_MODULES)[type]) { faits.push(type + " sans style"); continue; }
      const n = pile.length; choisit(null); NOUVEAUX.section(); const e0 = P.aj.length; NOUVEAUX[type](); if (type === "son") Object.assign(ajoutDe(sel).data, { src: "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=", titre: "Un air" }); pose501(); const K = ajoutDe(sel) && sel; if (!K || ajoutDe(K).type !== type) { faits.push(type + " pas posé"); annule501(n); continue; }
      const dit = () => { const d = ajoutDe(K).data; return JSON.stringify(type === "tableau" ? TableauPlus.grille(d).map(l => l.map(x => x.texte)) : type === "son" ? [Array.isArray(d.items) ? d.items.length : 1, (d.items || [{ src: d.src }])[0].src, (d.items || [{ t: d.titre }])[0].t] : Array.isArray(d.items) ? d.items.map(x => typeof x === "string" ? x : [x.t, x.texte, x.src, x.titre, x.url, x.u]) : [d.texte, d.adresse, d.date, d.src]); }, avant = dit(), L = STYLES_MODULES[type];
      const allures = new Set(); for (const s of [L[1], L[Math.floor(L.length / 2)], L[L.length - 1]]) { choisit(trouve(K)); Styles.applique(s.id); await dort501(60); if (dit() !== avant) faits.push(type + " « " + s.id + " » change le contenu"); const e = trouve(K); if (!e || e.offsetHeight < 8 || e.offsetWidth < 8) faits.push(type + " « " + s.id + " » vide"); allures.add(JSON.stringify(ajoutDe(K).data.parts || {}) + e.firstElementChild.cloneNode(false).outerHTML); }
      if (allures.size < 3) faits.push(type + " : styles pareils"); annule501(n); }
    verifie(!faits.length, "trois styles sur chacun des onze modules : le contenu reste, l'allure change" + (faits.length ? " : " + faits.join(" ; ") : ""));
    { // l'agenda, morceau par morceau : toutes les dates, puis une seule
      const n = pile.length; choisit(null); NOUVEAUX.section(); NOUVEAUX.agenda(); ajoutDe(sel).data.vue = "cartes"; pose501(); const A = sel, E = A + " .mepw-ev"; part501(A, "ev", 0); ecrire("c.bg", "#2a1b5a"); pose501(); part501(A, "un", 1); ecrire("c.bg", "#f4c542"); pose501(); const f = st501(E, "backgroundColor"); choisit(trouve(A)); await dort501(100);
      verifie(f.length > 2 && f.filter(x => x === "rgb(244, 197, 66)").length === 1 && f.filter(x => x === "rgb(42, 27, 90)").length === f.length - 1, "les dates d'un agenda se dessinent, toutes ou une seule (" + [...new Set(f)].join(" ") + ")"); annule501(n); }
    { // en « Naviguer » : tri d'un tableau, galerie qui se déplie, texte qui défile sur deux lignes
      choisit(null); NOUVEAUX.section(); NOUVEAUX.tableau(); const T = sel; Object.assign(ajoutDe(T).data, { lignes: "Ville | Places\nGenève | 40\nAnnecy | 9\nLyon | 120", tete: true, tri: true }); TableauPlus.cases(ajoutDe(T)); pose501(); choisit(null); NOUVEAUX.section(); NOUVEAUX.galerie(); const G = sel; Object.assign(ajoutDe(G).data, { max: 3 }); pose501(); choisit(null); NOUVEAUX.section(); NOUVEAUX.defilant(); const D = sel; Object.assign(ajoutDe(D).data, { lg: 2 }); pose501(); choisit(null);
      document.querySelector('[data-v="nav"]').click(); await dort501(400);
      amene(trouve(T), "center"); const col = () => [...trouve(T).querySelectorAll("tbody tr")].map(l => l.cells[1].textContent.trim()), c0 = col(), t = trouve(T).querySelectorAll("thead th")[1]; t.click(); await dort501(150); const c1 = col(); t.click(); await dort501(150); const c2 = col();
      verifie(c0.join() === "40,9,120" && c1.join() === "9,40,120" && c2.join() === "120,40,9", "un clic sur l'en-tête trie le tableau, un autre le retourne (" + [c0, c1, c2].map(x => x.join(" ")).join(" ; ") + ")");
      amene(trouve(G), "center"); await dort501(300); const im = () => [...trouve(G).querySelectorAll("img")].filter(i => i.getClientRects().length).length, i0 = im(), plus = trouve(G).querySelector(".mepw-plus button"); for (let i = 0; i < 4 && plus && plus.getClientRects().length; i++) { plus.click(); await dort501(300); } verifie(i0 === 3 && im() === PH501.length, "« Voir plus » montre le reste de la galerie (" + i0 + " puis " + im() + ")");
      amene(trouve(D), "center"); await dort501(500); const ou = () => [...trouve(D).querySelectorAll("*")].map(e => e.getBoundingClientRect().left).join(), d0 = ou(); await dort501(400); const calme501 = win.matchMedia("(prefers-reduced-motion: reduce)").matches; verifie((ou() !== d0) !== calme501, calme501 ? "le texte en deux lignes reste immobile, comme ce Mac le demande" : "le texte défile sur ses deux lignes");
      document.querySelector('[data-v="edit"]').click(); await dort501(300); verifie(col().join() === c0.join(), "de retour en « Modifier », le tableau a ses lignes dans leur ordre (" + col().join(" ") + ")"); }
    verifie(erreursJs.length === err501, "aucune erreur pendant qu'on dessine les modules" + (erreursJs[err501] ? " : " + erreursJs[err501] : ""));
  } finally {
    choisirPhoto = garde501; if (mode !== "edit") document.querySelector('[data-v="edit"]').click(); annule501(n501); range(); win.scrollTo({ top: 0, behavior: "instant" }); peint();
  }
  const j501 = x => { const o = JSON.parse(x); delete o.out; return JSON.stringify([o.aj, o.el, o.sec]); }; verifie(j501(JSON.stringify(P)) === j501(P501), "les modules dessinés s'annulent jusqu'au bout");
}

bilan.theme = themeSite().couleurs.length + " couleurs, " + themeSite().textes.length + " styles";
bilan.polices = [...new Set([...doc.fonts].map(f => f.family))].length;
bilan.erreurs = window.__erreurs || [];
verifie(!bilan.erreurs.length, "aucune erreur dans la page (" + bilan.erreurs.join(" | ") + ")");
bilan.verifications = faits.length;
bilan.lentes = faits.map((f, i) => [Math.round((marques[i + 1] - marques[i]) / 1000), f]).sort((a, b) => b[0] - a[0]).slice(0, 8).map(x => x[0] + " s : " + x[1].slice(0, 60)).join(" ; ");
await new Promise(f => setTimeout(f, 600));
return JSON.stringify(bilan);
}
