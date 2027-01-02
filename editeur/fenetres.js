/* Origami Atelier : les fenêtres surgissantes (les « lightbox » de Wix), à ne pas confondre avec les fenêtres de l'appli elle-même
   (« Pages… », « Thème… »). Une fenêtre surgissante est une section ajoutée marquée « fen » (P.sec) : sa boîte <mep-s> vit dans un
   voile <mep-f> posé sur l'écran (applique.js), caché tant qu'elle n'est pas ouverte. On la compose comme une section : on l'ouvre dans
   la page (un clic sur son calque), on y pose des objets ordinaires, on la referme (« Revenir à la page »). Ses réglages et leur
   traduction sont décrits dans moteur.js (bloc « fenêtres surgissantes ») ; ce qui l'ouvre et la ferme chez le visiteur est dans vivant.js. */
"use strict";
const barreFen = $("#fen-barre");
const fenDe = s => { const x = secDe(s); return x && x.fen ? x : null; };      // la fenêtre surgissante dont s est la boîte (rien pour une section du fil de la page)
const fenDans = a => fenDe(cleHote(a));      // la fenêtre où vit un ajout, seul ou dans une boîte (boites.js)
const fensPage = () => (P.sec || []).filter(x => x.fen);
const fenBoite = () => fenId && doc ? trouve(cleSection({ id: fenId })) : null;      // la boîte de la fenêtre ouverte dans la page
const nomFen = x => (P.el[cleSection(x)] || {}).alias || "Fenêtre";
const lienFen = x => "#mep-fen-" + x.id;      // l'adresse qui l'ouvre, à mettre dans n'importe quel lien
const LIEN_FERME = "#mep-ferme";              // l'adresse qui ferme la fenêtre ouverte
const largeMaxFen = s => Math.max(40, FEN_ECRAN[appareil] - 2 * margeFen(P.el[s]));      // la largeur qu'une fenêtre ne dépasse pas sur l'appareil en cours : son écran, moins les marges (moteur.js, largeFen)
const CSS_EDITION_FEN = "html.mep-edit mep-f{pointer-events:auto!important}"      // pendant qu'on compose : un clic sur le voile choisit la fenêtre, rien ne s'anime (sauf « Voir »)
  + "html.mep-edit:not(.mep-voirf) mep-f,html.mep-edit:not(.mep-voirf) mep-f>mep-s{animation:none!important}"
  + "html.mep-edit mep-f[data-libre]{background:rgba(11,10,16,.4)!important}"      // une fenêtre sans voile : la page s'assombrit un peu le temps de la composer
  + "html.mep-edit mep-f>mep-s:empty::before{content:'Fenêtre vide : y ajouter des objets (volet « Ajouter »)'}"
  + "html.mep-edit mep-f>mep-s:not(:has(mep-a))::before{content:'Fenêtre vide : y ajouter des objets (volet « Ajouter »)';position:absolute;left:0;right:0;top:50%;translate:0 -50%;text-align:center;font:400 15px/1.4 system-ui,sans-serif;color:#fff;opacity:.75;pointer-events:none}";

/* ---------- ouvrir et refermer dans la page ---------- */
function fenAJour() {                 // en mode « Éditer », montre dans la page la fenêtre qu'on compose (en mode « Naviguer », c'est le script de la page qui ouvre et ferme)
  if (!doc) { barreFen.hidden = true; return; }
  if (mode === "edit") doc.querySelectorAll("mep-f").forEach(f => {
    const oui = f.getAttribute("data-id") === fenId;
    if (oui !== f.hasAttribute("data-ouvert")) { if (oui) f.setAttribute("data-ouvert", ""); else f.removeAttribute("data-ouvert"); }
    if (f.hasAttribute("data-ferme")) f.removeAttribute("data-ferme");
  });
  const x = mode === "edit" && fenId ? fensPage().find(y => y.id === fenId) : null, t = x ? `Fenêtre surgissante « ${nomFen(x)} »` : "";
  if (barreFen.hidden !== !x) barreFen.hidden = !x;
  if (x) barreFen.classList.toggle("bas", (FIXES[geoVu(cleSection(x)).fp] || "mc")[0] === "h");      // une fenêtre rangée en haut de l'écran : la barre passe en bas, pour ne pas la couvrir
  if (x && barreFen.firstElementChild.textContent !== t) barreFen.firstElementChild.textContent = t;
}
function suitFen() {                  // la fenêtre ouverte est celle de l'objet choisi ; rien de choisi : elle reste ouverte
  if (doc) {
    const a = sel ? ajoutDe(sel) : null, x = sel ? (a ? fenDans(a) : fenDe(sel)) : null;
    if (sel) fenId = x ? x.id : null;
    if (fenId && !fensPage().some(y => y.id === fenId)) fenId = null;
  }
  fenAJour();
}
function ouvreFen(id) {               // ouvre une fenêtre dans la page et choisit sa boîte
  if (mode !== "edit") { dit("Repasser sur « Éditer » pour composer une fenêtre"); return; }
  const s = cleSection({ id });
  if (!trouve(s)) return;
  finTexte(); fenId = id; sel = s; sels = [s]; cote = "haut"; peint();
}
function fermeFen() {                 // « Revenir à la page »
  finTexte();
  const a = sel ? ajoutDe(sel) : null;
  if (sel && (a ? fenDans(a) : fenDe(sel))) { sel = null; sels = []; }
  fenId = null; peint();
}
barreFen.querySelector("button").onclick = fermeFen;
function voirFen() {                  // rejoue dans la page l'apparition de la fenêtre qu'on compose
  const B = fenBoite(), v = B && B.parentElement, x = fensPage().find(y => y.id === fenId); if (!v || !x) return;
  const f = ((P.el[cleSection(x)] || {}).c || {}).fen || {}, H = doc.documentElement;
  if (f.anim === "aucune") { dit("Cette fenêtre paraît d'un coup : choisir une apparition dans le volet de droite"); return; }
  if (win.matchMedia("(prefers-reduced-motion: reduce)").matches) { dit("Cet ordinateur demande « moins de mouvement » : l'apparition ne joue pas ici, elle jouera chez les visiteurs qui ne l'ont pas demandé"); return; }
  v.removeAttribute("data-ouvert"); void v.offsetWidth;
  H.classList.add("mep-voirf"); v.setAttribute("data-ouvert", "");
  clearTimeout(voirFen.m); voirFen.m = setTimeout(() => H.classList.remove("mep-voirf"), dureeFen(f) + 400);
}

/* ---------- créer ---------- */
function nomLibreFen(voulu) {         // deux fenêtres ne portent pas le même nom : on les choisit par leur nom dans la liste « Ouvre la fenêtre »
  const pris = fensPage().map(nomFen);
  if (!voulu) { let n = pris.length + 1; while (pris.includes("Fenêtre " + n)) n++; return "Fenêtre " + n; }
  if (!pris.includes(voulu)) return voulu;
  const base = voulu.replace(/ \(copie(?: \d+)?\)$/, "");
  let n = 1, nom = base + " (copie)";
  while (pris.includes(nom)) nom = `${base} (copie ${++n})`;
  return nom;
}
function creeFen(it, plus) {          // crée une fenêtre surgissante, l'ouvre dans la page et rend le repère de sa boîte
  const id = "s" + nouvelId(), s = cleSection({ id }), nom = nomLibreFen(it && it.alias);
  P.sec.push(Object.assign({ id, dans: "body", fen: 1 }, plus || {}));
  const o = P.el[s] = Object.assign({ d: {}, m: {}, c: {}, nom: "Fenêtre surgissante" }, copie(it));
  o.d = Object.assign({ w: FEN_L.d, h: 380 }, o.d); o.m = Object.assign({ w: FEN_L.m, h: 380 }, o.m);
  chaqueGeo(o, g => { if (g.lp) delete g.w; if (g.hv != null) delete g.h; });
  o.c.fen = Object.assign({ fond: FEN_VOILE }, o.c.fen);
  o.alias = nom;
  if (plus && plus.partout) o.partout = true;
  fenId = id;
  rendu();
  return s;
}
function ajouteFen() {                // une fenêtre vide, à composer
  if (!doc) return null;
  if (mode !== "edit") { dit("Repasser sur « Éditer » pour ajouter une fenêtre"); return null; }
  finTexte();
  const s = creeFen({ c: accentsTheme({ bg: "#281467" }) });
  sel = s; sels = [s]; cote = "haut"; valide(); peint();
  dit("Fenêtre surgissante créée : elle se compose comme une section. « Revenir à la page » la referme ; elle reste dans les calques.");
  return s;
}
function partageFen(s, oui) {         // une fenêtre commune à toutes les pages : elle s'ouvre partout (par un lien du menu, par exemple, ou à l'arrivée sur n'importe quelle page)
  const x = fenDe(s); if (!x) return;
  if (oui) { x.partout = true; P.el[s].partout = true; } else { delete x.partout; delete P.el[s].partout; }
  enfantsSection(s).forEach(a => suitPartage(cleAjout(a)));
  rendu(); valide(); peint();
}
function entreFen(a, it, cle) {       // un objet entre dans une fenêtre (collé pendant qu'elle est ouverte, glissé sur elle dans les calques) : pour de bon et sur tous les appareils
  const B = P.el[cle] || {};          // (un objet « qui peut dépasser » vivrait dans la page, accroché à une fenêtre cachée), au milieu de sa largeur (elle coupe ce qui dépasse sur les côtés)
  a.dans = cle; delete a.libre;
  placesDe(it).forEach(q => {
    const g = it[q] = it[q] || {}, hs = (B[q] || (q === "t" && B.d) || {}).h;
    delete g.ancre; delete g.wl; g.acc = "c"; g.x = -Math.round((g.w || 200) / 2);
    if (g.accf) { g.accf = g.accf.replace("x", ""); if (!g.accf) delete g.accf; }
    if (FIXES[g.fixe]) delete g.fixe;
    if (q !== appareil && hs && !g.accy) { g.y = Math.max(0, Math.min(g.y || 0, hs - (g.h || 60))); if (!g.y) delete g.y; }      // sur les autres appareils, il reste dans la hauteur de la fenêtre
  });
}
function tireFen(ev, el, axe) {       // les poignées d'une fenêtre : sa largeur, sa hauteur. Rangée au milieu de l'écran, elle grandit des deux côtés à la fois
  const g = geo(true), p = FIXES[g.fp] || "mc", w0 = el.offsetWidth, h0 = el.offsetHeight, max = largeMaxFen(sel), kz = zoom * zoomDe(el);
  const kx = p[1] === "c" ? 2 : p[1] === "d" ? -1 : 1, ky = p[0] === "m" ? 2 : p[0] === "b" ? -1 : 1;
  geste(ev, (dx, dy, e) => {
    if (axe === "w") g.w = Math.min(max, Math.max(Math.min(120, max), Math.round(w0 + kx * dx / kz))); else { g.h = Math.max(40, Math.round(h0 + ky * dy / kz)); delete g.hv; }
    rendu(); champs();
    const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: axe === "w" ? g.w + " px de large" : g.h + " px de haut" };
  });
}

/* ---------- les fenêtres toutes faites ---------- */
/* Comme une section toute faite (sections.js) : { w, h, wm, hm (taille sur ordinateur et sur téléphone), d, m (le reste de sa place :
   fp, lp, hv…), alias, c, bords, fen (ses réglages : ouverture, fermeture, voile…), objets }. Les places des objets sont comptées
   depuis le milieu, le bord gauche ou le bord droit de la boîte (secC, secG, secD). */
const blancFen = () => ({ color: BLANC, font: policeDe("main p,p") });
const FENS_FAITES = {
  annonce: { nom: "Annonce", mots: "popup lightbox pop-up message information nouveauté date", fait: () => ({
    w: 560, h: 380, wm: 340, hm: 390, alias: "Annonce", c: { bg: "#281467" }, bords: { haut: { type: "penche", inc: -10 }, bas: { type: "main", amp: 12, n: 6, graine: 5 } },
    fen: { ouv: "arrivee", delai: 1 },
    objets: [
      ["texte", { html: "Une annonce" }, secC(-240, 62, 480), secC(-150, 60, 300), styleSec("t2", { align: "center", color: BLANC }), "Titre"],
      ["texte", { html: "Une nouvelle date, un spectacle à ne pas manquer, un mot à dire à tout le monde. Double-clic sur ce texte pour l'écrire." }, secC(-220, 138, 440), secC(-150, 116, 300), styleSec("t5", { align: "center", color: BLANC }), "Texte"],
      ["bouton", { html: "En savoir plus", href: "#" }, secC(-110, 262, 220, { h: 54, rot: -2 }), secC(-110, 270, 220, { h: 54, rot: -2 }), boutonSec(), null],
    ] }) },
  image: { nom: "Image et texte", mots: "popup lightbox pop-up photo affiche spectacle", photos: "une", fait: src => ({
    w: 760, h: 420, wm: 340, hm: 530, alias: "Image et texte", c: { bg: "#281467" }, fen: { xf: "#0b0a10cc" },      // la croix sur une pastille sombre : sur téléphone, elle est posée sur l'image
    objets: [
      ["image", { src }, secG(0, 0, 340, { h: 420 }), secC(-170, 0, 340, { h: 200 }), {}, null],
      ["texte", { html: "Un titre" }, secG(380, 64, 340), secC(-150, 222, 300), styleSec("t2", { color: BLANC }), "Titre"],
      ["texte", { html: "Quelques lignes pour dire l'essentiel. Double-clic sur ce texte pour l'écrire." }, secG(380, 146, 340), secC(-150, 276, 300), styleSec("t5", { color: BLANC }), "Texte"],
      ["bouton", { html: "En savoir plus", href: "#" }, secG(380, 300, 220, { h: 54, rot: -2 }), secC(-150, 430, 220, { h: 54, rot: -2 }), boutonSec(), null],
    ] }) },
  inscription: { nom: "Inscription", mots: "popup lightbox pop-up newsletter lettre e-mail mail abonnement formulaire", fait: () => ({
    w: 520, h: 400, wm: 340, hm: 410, alias: "Inscription", c: { bg: "#281467" }, fen: { ouv: "defile", pct: 50 },
    objets: [
      ["texte", { html: "Restons en contact" }, secC(-230, 60, 460), secC(-150, 58, 300), styleSec("t2", { align: "center", color: BLANC }), "Titre"],
      ["texte", { html: "Nos prochaines dates et nos nouvelles, de temps en temps, dans votre boîte aux lettres." }, secC(-200, 136, 400), secC(-150, 118, 300), styleSec("t5", { align: "center", color: BLANC }), "Texte"],
      ["formulaire", { champs: [{ l: "", ph: "Votre adresse e-mail", type: "email", req: true }], mail: mailDuSite(), objet: "Inscription à la newsletter", bouton: "S'inscrire", cols: 1, gap: 10, bal: "c" }, secC(-180, 236, 360), secC(-150, 240, 300), blancFen(), "Inscription newsletter"],
    ] }) },
  bandeau: { nom: "Bandeau en bas", mots: "popup barre bas information cookies annonce message", fait: () => ({
    h: 84, hm: 156, d: { lp: true, fp: "bc" }, m: { lp: true, fp: "bc" }, alias: "Bandeau en bas", c: { bg: "#281467" },
    fen: { ouv: "arrivee", freq: "ferme", libre: true, croix: false, anim: "bas", marge: 0 },
    objets: [
      ["texte", { html: "Un mot pour tout le monde : une date, une nouveauté, une information pratique." }, secC(-480, -15, 720, { accy: "m" }), secC(-165, 18, 330), styleSec("t5", { color: BLANC }), "Texte"],
      ["bouton", { html: "D'accord", href: LIEN_FERME }, secC(290, -23, 170, { accy: "m", h: 46 }), secC(-85, 96, 170, { h: 44 }), boutonSec(), "Bouton qui ferme"],
    ] }) },
  plein: { nom: "Plein écran", mots: "popup lightbox pop-up tout l'écran accueil entrée", fait: () => ({
    d: { lp: true, hv: 100 }, m: { lp: true, hv: 100 }, alias: "Plein écran", c: { bg: "#281467" }, fen: { marge: 0 },
    objets: [
      ["texte", { html: "Un grand titre" }, secC(-450, -150, 900, { accy: "m" }), secC(-165, -150, 330, { accy: "m" }), styleSec("t1", { align: "center", color: BLANC }), "Grand titre"],
      ["texte", { html: "Une phrase qui dit l'essentiel, en une ou deux lignes." }, secC(-320, -22, 640, { accy: "m" }), secC(-155, -40, 310, { accy: "m" }), styleSec("t4", { align: "center", color: BLANC }), "Sous-titre"],
      ["bouton", { html: "Entrer", href: LIEN_FERME }, secC(-110, 66, 220, { accy: "m", h: 54, rot: -2 }), secC(-110, 60, 220, { accy: "m", h: 54, rot: -2 }), boutonSec(), "Bouton qui ferme"],
    ] }) },
};
function fenFaite(nom) {              // pose une fenêtre toute faite et l'ouvre dans la page
  const F = FENS_FAITES[nom]; if (!F || !doc) return;
  const lance = choix => { finTexte(); fixeTheme(); poseFenFaite(F.fait(choix)); };      // comme une section toute faite : elle prend les styles et les couleurs du thème du site, qui existe dès lors
  if (F.photos) choisirPhoto(x => lance(x), F.photos === "plusieurs"); else lance();
}
function poseFenFaite(f) {            // f : ce que rend fait() d'une fenêtre toute faite, ou d'un modèle de fenêtre (modeles.js)
  fixeTheme();
  const brut = f; f = Lisible.section(Lisible.place(f));
  const d = Object.assign({ w: f.w, h: f.h }, f.d), m = Object.assign({ w: f.wm, h: f.hm }, f.m), c = accentsTheme(copie(f.c));
  if (f.bords) { d.bords = copie(f.bords); m.bords = copie(f.bords); }
  c.fen = copie(f.fen);
  const s = creeFen({ d, m, c, alias: f.alias });
  const faits = f.objets.map(o => poseDans(s, o[0], copie(o[1]), copie(o[2]), copie(o[3]), copie(o[4]), o[5]));
  sel = s; sels = [s]; cote = "haut"; rendu(); valide(); peint(); Lisible.replace(brut, faits, s);
  const ouv = ((P.el[s].c.fen || {}).ouv) || "";
  dit(`Fenêtre « ${nomFen(fenDe(s))} » ajoutée. ${ouv ? "Elle s'ouvrira toute seule (réglage « Ouverture », à droite)." : "Elle s'ouvre par un lien : groupe « Lien » d'un bouton, « Ouvre la fenêtre »."}`);
}
NOUVEAUX.fen = () => ajouteFen();
Object.keys(FENS_FAITES).forEach(k => { NOUVEAUX["fen:" + k] = () => fenFaite(k); });
const cadreMini = "border:1px solid #9781ff;background:none;border-radius:2px";
const MINIS_FENS = {
  fen: ps([[15, 3, 44, 26, cadreMini + ";border-style:dashed"]]),
  "fen:annonce": ps([[15, 3, 44, 26, cadreMini], [26, 8, 22, 4], [22, 15, 30, 2, "opacity:.7"], [30, 21, 14, 5, "border-radius:3px"]]),
  "fen:image": ps([[9, 3, 56, 26, cadreMini], [10, 4, 24, 24, "opacity:.85"], [38, 8, 18, 4], [38, 15, 22, 2, "opacity:.7"], [38, 21, 12, 4, "border-radius:2px"]]),
  "fen:inscription": ps([[15, 3, 44, 26, cadreMini], [26, 7, 22, 4], [22, 13, 30, 2, "opacity:.7"], [21, 19, 22, 6, "opacity:.5"], [45, 19, 9, 6, "border-radius:2px"]]),
  "fen:bandeau": ps([[2, 2, 70, 28, "background:none;border:1px dashed #9781ff;opacity:.5"], [2, 20, 70, 10, "opacity:.45"], [8, 24, 38, 2], [54, 22, 12, 6, "border-radius:2px"]]),
  "fen:plein": ps([[2, 2, 70, 28, "opacity:.3"], [18, 8, 38, 5], [24, 16, 26, 2, "opacity:.7"], [30, 22, 14, 5, "border-radius:3px"]]),
};

/* ---------- le volet de droite ---------- */
const NOMS_PLACES_FEN = { hg: "en haut à gauche", hc: "en haut", hd: "en haut à droite", mg: "à gauche", mc: "au milieu", md: "à droite", bg: "en bas à gauche", bc: "en bas", bd: "en bas à droite" };
function groupesFen(e, it, g, ou) {   // les groupes de réglages d'une fenêtre surgissante, à la place du groupe « Section »
  const x = fenDe(sel), f = (it.c || {}).fen || {}, place = FIXES[g.fp] || "mc", auto = !!f.ouv, max = largeMaxFen(sel);
  let h = groupe("fen", "Fenêtre surgissante", `${rang("Nom", `<input type="text" data-fen-nom value="${esc(it.alias || "")}" placeholder="Fenêtre">`, "Son nom dans les calques et dans la liste « Ouvre la fenêtre »")}
    <div class="outils">${bouton("fenVoir", "▶ Voir son ouverture")}${bouton("fenFerme", "Revenir à la page", ' title="Referme la fenêtre dans l\'appli (Échap, quand rien n\'est choisi). Elle reste dans les calques."')}</div>
    <div class="outils">${bouton("dupliquer", "⧉ Dupliquer la fenêtre", ' title="Une autre fenêtre, pareille, avec ce qu\'elle contient (⌘D)"')}${bouton("suppr", "🗑 Supprimer la fenêtre", ' title="Supprime la fenêtre et ce qu\'elle contient. ⌘Z la ramène."')}</div>
    <div class="rang seul"><label>Place dans l'écran, sur ${ou}</label></div>
    <div class="grille9">${Object.keys(NOMS_PLACES_FEN).map(k => `<button data-act="fenPlace" data-v="${k}" class="${place === k ? "on" : ""}" title="La fenêtre s'ouvre ${NOMS_PLACES_FEN[k]} de l'écran"></button>`).join("")}</div>
    ${num("Décalage →", "g.x", { u: "px", ph: 0, aide: "Depuis sa place dans l'écran" })}${num("Décalage ↓", "g.y", { u: "px", ph: 0, aide: "Depuis sa place dans l'écran" })}
    ${coche("g.lp", "Toute la largeur de l'écran", false, true)}
    ${g.lp ? "" : num("Largeur", "g.w", { u: "px", ph: Math.round(e.offsetWidth || FEN_L[appareil]), aide: `Se règle aussi en tirant la poignée du côté de la fenêtre. Au plus ${max} px : l'écran, moins les marges` })}
    ${!g.lp && g.w > max ? `<p class="petit" data-fen-large>Avec ses marges, elle s'arrête à ${max} px sur ${ou}.</p>` : ""}
    ${num("Hauteur", "g.h", { u: "px", ph: Math.round(e.offsetHeight || 0), re: 1, aide: "Se règle aussi en tirant la poignée du bas de la fenêtre" })}
    ${num("Part de l'écran", "g.hv", { min: 10, max: 100, pas: 5, u: "%", aide: "Vide : la hauteur en pixels ci-dessus. 100 : la fenêtre prend toute la hauteur de l'écran du visiteur" })}
    ${num("Rotation", "g.rot", { min: -20, max: 20, pas: 0.5, u: "°" })}
    ${num("Marge au bord de l'écran", "c.fen.marge", { min: 0, max: 80, u: "px", ph: 16, re: 1 })}
    ${cocheAct("fenPartout", it.partout, "Sur toutes les pages du site")}
    ${appareil === "m" ? `<div class="outils">${bouton("empile", "Empiler ses objets", ' title="Range les objets de la fenêtre les uns sous les autres, centrés, dans l\'ordre où ils se lisent sur ordinateur"')}</div>` : ""}
    <p class="petit">Elle se compose comme une section : les objets du volet « Ajouter » y arrivent tant qu'elle est ouverte. Sa taille et sa place se règlent à part ${ailleursQue(appareil)}. Sur un écran plus étroit qu'elle, elle est réduite pour tenir. Fond, bordure, coins, ombre, bords tordus : plus bas.</p>`, true);
  h += groupe("fenouv", "Ouverture", `${choix("S'ouvre", "c.fen.ouv", [["", "Par un lien ou un bouton"], ["arrivee", "À l'arrivée sur la page"], ["defile", "Quand la page a défilé"], ["sortie", "Quand la souris quitte la page"], ["repos", "Après un moment sans rien faire"]], true)}
    ${f.ouv === "arrivee" ? num("Après", "c.fen.delai", { min: 0, max: 60, pas: 0.5, u: "s", ph: 0 }) : ""}
    ${f.ouv === "defile" ? num("Défilement", "c.fen.pct", { min: 0, max: 100, pas: 5, u: "%", ph: 50, aide: "La part de la page que le visiteur a fait défiler" }) : ""}
    ${f.ouv === "repos" ? num("Au bout de", "c.fen.delai", { min: 1, max: 300, u: "s", ph: 20 }) : ""}
    ${f.ouv === "sortie" ? `<p class="petit">Quand la souris sort par le haut de la page, vers les onglets : sur ordinateur seulement.</p>` : ""}
    ${auto ? choix("Fréquence", "c.fen.freq", [["", "Une fois par visite du site"], ["toujours", "À chaque page ouverte"], ["jour", "Une fois par jour"], ["semaine", "Une fois par semaine"], ["une", "Une seule fois"], ["ferme", "Jusqu'à ce que le visiteur la ferme"]]) : ""}
    ${auto ? rang("À partir du", `<input type="date" data-k="c.fen.du" data-re="1">`, "Avant ce jour, elle ne s'ouvre pas toute seule. Vide : dès maintenant") + rang("Jusqu'au", `<input type="date" data-k="c.fen.au" data-re="1">`, "Après ce jour, elle ne s'ouvre plus toute seule. Vide : sans fin") + (f.du && f.au && f.au < f.du ? `<p class="petit" data-fen-dates>Le dernier jour est avant le premier : elle ne s'ouvrira pas toute seule.</p>` : "") + `<p class="petit">Pour une annonce qui a une date : hors de ces jours, seul un lien l'ouvre encore. Pour qu'elle ne s'ouvre que sur ordinateur ou que sur téléphone : rubrique « Affichage », « Ne s'ouvre pas sur… ».</p>` : ""}
    ${rang("Son adresse", `<input type="text" readonly data-fen-adresse value="${esc(lienFen(x))}">${bouton("fenCopie", "Copier")}`, "À mettre dans n'importe quel lien : il ouvrira cette fenêtre")}
    <p class="petit">${auto ? "Elle s'ouvre aussi par un lien. " : ""}Pour l'ouvrir d'un bouton, d'une image ou d'un lien : le choisir, groupe « Lien », « Ouvre la fenêtre ». Dans un menu ou un passage de texte : y coller son adresse. Elle s'essaie en mode « Naviguer »${auto ? ", où elle s'ouvre à chaque fois (la fréquence ne compte que chez les visiteurs)" : ""}.</p>`, true);
  h += groupe("fenferme", "Fermeture", `${coche("c.fen.croix", "Une croix dans le coin de la fenêtre", true, true)}
    ${f.croix === false ? "" : choix("Place de la croix", "c.fen.xp", [["", "Dedans, en haut à droite"], ["g", "Dedans, en haut à gauche"], ["coin", "À cheval sur le coin"], ["dehors", "Au-dessus de la fenêtre"]]) + num("Taille", "c.fen.xt", { min: 20, max: 80, u: "px", ph: 36 }) + couleur("Couleur", "c.fen.xc") + couleur("Pastille", "c.fen.xf")}
    ${f.libre ? "" : coche("c.fen.dehors", "Un clic à côté de la fenêtre la ferme", true)}
    ${coche("c.fen.echap", "La touche Échap la ferme", true)}
    ${num("Se ferme seule après", "c.fen.auto", { min: 0, max: 120, u: "s", aide: "Vide ou 0 : elle reste ouverte" })}
    <p class="petit">N'importe quel bouton ou lien posé dedans peut aussi la fermer : groupe « Lien », « Ferme la fenêtre ».</p>`);
  h += groupe("fenvoile", "Voile derrière la fenêtre", `${coche("c.fen.libre", "Sans voile : la page reste utilisable autour", false, true)}
    ${f.libre ? `<p class="petit">Pour un bandeau d'information qui ne gêne pas la lecture. Dans l'appli, la page s'assombrit un peu le temps de composer la fenêtre.</p>` : couleur("Couleur", "c.fen.fond") + `<p class="petit">L'opacité du voile : la petite case en %, à côté de la couleur.</p>` + num("Flou de la page", "c.fen.flou", { min: 0, max: 30, u: "px" })
      + sous("Dégradé") + couleur("Vers", "c.fen.vdeg") + num("Angle", "c.fen.vang", { min: 0, max: 360, pas: 5, u: "°", ph: 180 }) + (f.vdeg ? `<div class="outils">${bouton("fenVoileUni", "Sans dégradé")}</div>` : `<p class="petit">Choisir une seconde couleur : le voile passe de l'une à l'autre.</p>`)
      + sous("Image") + `<div class="outils">${bouton("fenVoileImage", f.vimg ? "Changer l'image…" : "Choisir une image…")}${f.vimg ? bouton("fenVoileSans", "Retirer") : ""}</div><p class="petit">L'image remplit l'écran derrière la fenêtre ; la couleur du voile la teinte (baisser son opacité pour mieux voir l'image).</p>`}`);
  h += groupe("fenanim", "Apparition", `${choix("Elle arrive", "c.fen.anim", [["", "En fondu"], ["zoom", "En grossissant"], ["haut", "Du haut"], ["bas", "Du bas"], ["gauche", "De la gauche"], ["droite", "De la droite"], ["deplie", "Se déplie, comme du papier"], ["retourne", "Se retourne"], ["porte", "S'ouvre comme une porte"], ["tombe", "Tombe et rebondit"], ["ressort", "Surgit, comme un ressort"], ["tourbillon", "Arrive en tourbillon"], ["enseigne", "Se balance, comme une enseigne"], ["feuille", "Tombe comme une feuille"], ["tele", "S'allume, comme un vieux téléviseur"], ["rideau", "S'ouvre comme un rideau"], ["store", "Se déroule comme un store"], ["iris", "S'ouvre en rond"], ["glitch", "Avec un glitch"], ["aucune", "D'un coup"]], true)}
    ${num("Durée", "c.fen.dur", { min: 0, max: 3000, pas: 50, u: "ms", ph: FEN_ANIMS[f.anim] || 300 })}
    <div class="outils">${bouton("fenVoir", "▶ Voir")}</div>
    ${choix("Elle repart", "c.fen.part", [["", "En fondu"], ["retour", "Par où elle est arrivée"], ["aucune", "D'un coup"]])}`);
  return h;
}
function choixLienFen(k) {            // dans un groupe « Lien » : ouvrir une fenêtre surgissante (ou fermer celle où l'objet se trouve), sans taper d'adresse
  const fs = fensPage(), a = ajout(), dedans = !!(a && fenDans(a)), v = lire(k) || "";
  const resa = typeof choixLienResa === "function" ? choixLienResa(k, v) : "";      // ou la fenêtre où l'on réserve (resa-site.js)
  if (!fs.length) return resa;
  const opts = [["", "Aucune"]].concat(fs.map(x => [lienFen(x), "Ouvre « " + nomFen(x) + " »"]), dedans || v === LIEN_FERME ? [[LIEN_FERME, "Ferme la fenêtre"]] : []);
  return rang("Fenêtre", `<select data-fen-lien="${k}">${opts.map(o => `<option value="${esc(o[0])}"${o[0] === v ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`, "Le clic ouvre une fenêtre surgissante de la page, ou ferme celle où se trouve l'objet") + resa;
}
const optionsLiensFen = () => fensPage().map(x => `<option value="${esc(lienFen(x))}" label="Fenêtre : ${esc(nomFen(x))}">`).concat((typeof ResaSite === "object" ? ResaSite.liens() : []).map(x => `<option value="${x[0]}" label="Réserver : ${esc(x[1])}">`)).join("");      // dans la liste des adresses proposées par les cases de lien
const estLienFen = v => /^#mep-fen-|^#mep-ferme$|^#resa(-|$)/.test(v || "");
const FAITS_FEN = {
  fenVoir: voirFen, fenFerme: fermeFen,
  fenPlace: ev => { const g = geo(true), v = ev.currentTarget.dataset.v; if (v === "mc") delete g.fp; else g.fp = v; delete g.x; delete g.y; rendu(); valide(); peint(); },      // une autre place : les décalages repartent de zéro
  fenPartout: ev => partageFen(sel, ev.target.checked),
  fenVoileImage: () => choisirPhoto(src => { ecrire("c.fen.vimg", src); rendu(); valide(); peint(); }),
  fenVoileSans: () => { ecrire("c.fen.vimg", undefined); rendu(); valide(); peint(); },
  fenVoileUni: () => { ecrire("c.fen.vdeg", undefined); ecrire("c.fen.vang", undefined); rendu(); valide(); peint(); },
  fenCopie: () => {
    const x = fenDe(sel); if (!x) return;
    const fait = () => dit("Adresse copiée : la coller dans un lien pour qu'il ouvre cette fenêtre"), champ = panneau.querySelector("[data-fen-adresse]");
    const vieux = () => { if (champ) { champ.select(); try { document.execCommand("copy"); fait(); } catch (e) { dit("L'adresse est sélectionnée : ⌘C pour la copier"); } } };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(lienFen(x)).then(fait, vieux); else vieux();
  },
};
["input", "change"].forEach(n => panneau.addEventListener(n, ev => {      // la case « Largeur » d'une fenêtre s'arrête à l'écran, avant que le volet n'écrive ce qu'on y tape
  const i = ev.target;
  if (!i || !i.matches || !i.matches('input[type=number][data-k="g.w"]') || !sel || !fenDe(sel)) return;
  const max = largeMaxFen(sel);
  if (parseFloat(i.value) > max) { i.value = max; i.dataset.borne = "1"; }
  if (i.dataset.borne) setTimeout(() => dit(`Une fenêtre ne dépasse pas l'écran : ${max} px au plus sur ${NOMS_APPAREIL[appareil]}, avec ses marges`), 0);      // après ce que le volet écrit lui-même dans la barre
  if (n === "change") delete i.dataset.borne;
}, true));
function brancheFen(pour) {           // les cases du volet qui ne passent pas par data-k : le nom de la fenêtre, la liste « Ouvre la fenêtre »
  panneau.querySelectorAll("[data-fen-nom]").forEach(i => {
    i.onchange = () => {
      if (sel !== pour || !fenDe(sel)) return;
      const it = itemDe(sel, true), v = i.value.trim(), pris = fensPage().filter(x => cleSection(x) !== sel).map(nomFen);
      if (!v) { dit("Une fenêtre garde un nom : c'est par lui qu'on la choisit dans « Ouvre la fenêtre »"); i.value = it.alias || ""; return; }
      if (pris.includes(v)) { dit("Une autre fenêtre porte déjà ce nom"); i.value = it.alias || ""; return; }
      if (v === it.alias) return;
      it.alias = v;
      rendu(); valide(); peint();
    };
    i.onkeydown = ev => { ev.stopPropagation(); if (ev.key === "Enter") i.blur(); };
  });
  panneau.querySelectorAll("[data-fen-lien]").forEach(x => {
    x.onchange = () => {
      if (sel !== pour) return;
      const k = x.dataset.fenLien;
      ecrire(k, x.value || (estLienFen(lire(k)) ? (k === "a.href" ? "#" : undefined) : lire(k)));      // « Aucune » : le lien ne mène plus à une fenêtre
      rendu(); valide(); peint();
    };
  });
}
