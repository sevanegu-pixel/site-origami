/* Origami Atelier : les sections toutes faites (en-tête, bandeau, texte et image, galerie, contact, pied de page…).
   Chacune est une section ajoutée (<mep-s>, voir editeur.js) garnie d'objets ordinaires : une fois posée, tout s'y déplace, s'y règle
   et s'en retire comme ailleurs. La place de chaque objet est donnée pour l'ordinateur et pour le téléphone, comptée depuis un point
   d'accroche de la section (son milieu, son bord gauche ou son bord droit) : la section se tient donc à toutes les largeurs d'écran. */
"use strict";
/* x, y, largeur : depuis le milieu de la section (C), son bord gauche (G) ou son bord droit (D, x étant alors la marge laissée à droite). */
const secC = (x, y, w, plus) => Object.assign({ acc: "c", x, y, w }, plus);
const secG = (x, y, w, plus) => Object.assign({ acc: "g", x, y, w }, plus);
const secD = (x, y, w, plus) => Object.assign({ acc: "d", x: -(w + x), y, w }, plus);
const BLANC = "#ffffff", LAVANDE = "#9781ff", NUIT = "#0b0a10";
/* Les sections toutes faites suivent le thème du site (theme.js), qui existe dès la première : leurs textes portent un de ses styles
   (t1 grand titre, t2 titre, t3 petit titre, t4 chapô, t5 texte courant ; la taille n'est écrite ici que là où elle s'en écarte), leur
   lavande et leur violet sont ses couleurs 3 et 4 (accentsTheme), et le texte des éléments tout faits prend sa couleur « Texte ».
   Un texte posé sur une bande de couleur garde son blanc : il dépend de la bande, pas de la page. */
const styleSec = (st, plus) => Object.assign({ st }, plus);
const coulTexte = a => { const c = themeSite() && couleursTheme().find(x => x.id === "c2"); return c ? ecritLiee("c2", c.v.slice(0, 7), a) : avecAlpha(BLANC, a == null ? 100 : a); };
const texteSec = () => ({ color: coulTexte(), font: policeDe("main p,p") });
const boutonSec = () => ({ bg: LAVANDE, color: NUIT, gras: "600" });
const EXEMPLE = "Quelques lignes pour dire l'essentiel : qui vous êtes, ce que vous proposez, ce qui vous tient à cœur. Double-clic sur ce texte pour l'écrire.";

const SECTIONS_FAITES = {
  entete: { nom: "En-tête", mots: "header menu logo haut", fait: () => ({
    h: 90, hm: 70, alias: "En-tête", partout: true, place: "haut",
    objets: [
      ["texte", { html: "Nom du site" }, secG(40, -19, 340, { accy: "m", lh: 1.4 }), secG(18, -15, 230, { accy: "m", lh: 1.4 }), styleSec("t3"), "Nom du site"],
      ["menu", { items: menuDuSite(), sens: "h", gap: 28, trait: true, burger: "m", al: "d" }, secD(40, -17, 640, { accy: "m", fs: 17, lh: 1.3 }), secD(12, -24, 56, { accy: "m", fs: 17, lh: 1.3 }), { color: coulTexte() }, null],
    ] }) },
  bandeau: { nom: "Bandeau titre", mots: "hero accueil grand titre bienvenue", fait: () => ({
    h: 620, hm: 540, alias: "Bandeau", c: { bg: "#281467" }, bords: { bas: { type: "penche", inc: -16 } },
    objets: [
      ["texte", { html: "Un grand titre" }, secC(-450, -150, 900, { accy: "m" }), secC(-165, -150, 330, { accy: "m" }), styleSec("t1", { align: "center", color: BLANC }), "Grand titre"],
      ["texte", { html: "Une phrase qui dit l'essentiel, en une ou deux lignes." }, secC(-320, -22, 640, { accy: "m" }), secC(-155, -40, 310, { accy: "m" }), styleSec("t4", { align: "center", color: BLANC }), "Sous-titre"],
      ["bouton", { html: "En savoir plus", href: "#" }, secC(-110, 66, 220, { accy: "m", h: 54, rot: -2 }), secC(-110, 60, 220, { accy: "m", h: 54, rot: -2 }), boutonSec(), null],
    ] }) },
  texte: { nom: "Titre et texte", mots: "paragraphe présentation à propos", fait: () => ({
    h: 380, hm: 470, alias: "Titre et texte",
    objets: [
      ["texte", { html: "Un titre" }, secC(-380, 80, 760), secC(-165, 56, 330), styleSec("t2"), "Titre"],
      ["texte", { html: EXEMPLE + " " + EXEMPLE }, secC(-380, 160, 760), secC(-165, 116, 330), styleSec("t5"), "Texte"],
    ] }) },
  texteImage: { nom: "Texte et image", mots: "photo présentation à propos", photos: "une", fait: src => secTexteImage(src, false) },
  imageTexte: { nom: "Image et texte", mots: "photo présentation à propos", photos: "une", fait: src => secTexteImage(src, true) },
  galerie: { nom: "Galerie", mots: "photos images grille", photos: "plusieurs", fait: srcs => {
    const n = srcs.length, cols = n <= 4 ? Math.max(2, n) : n <= 6 ? 3 : 4, L = 1040, rangs = Math.ceil(n / cols), haut = Math.round(rangs * (L - (cols - 1) * 10) / cols + (rangs - 1) * 10);
    const rm = Math.ceil(n / 2), hm = Math.round(rm * (330 - 10) / 2 + (rm - 1) * 10);
    return { h: 170 + haut + 90, hm: 120 + hm + 60, alias: "Galerie",
      objets: [
        ["texte", { html: "Galerie" }, secC(-380, 70, 760), secC(-165, 44, 330), styleSec("t2", { align: "center" }), "Titre"],
        ["galerie", { items: srcs.map(src => ({ src })), mode: "grille", cols, colsm: 2, gap: 10, ratio: "1/1", fit: "cover", clic: "agrandir", survol: "zoom" }, secC(-L / 2, 170, L), secC(-165, 110, 330), {}, null],
      ] };
  } },
  blocs: { nom: "Trois blocs", mots: "colonnes services cartes", fait: () => ({
    h: 440, hm: 720, alias: "Trois blocs",
    objets: [
      ["texte", { html: "Ce que nous proposons" }, secC(-380, 70, 760), secC(-165, 44, 330), styleSec("t2", { align: "center" }), "Titre"],
      ["blocs", { items: [1, 2, 3].map(i => ({ t: "Titre " + i, texte: "Quelques lignes de présentation.", bl: "En savoir plus", href: "#" })), cols: 3, colsm: 1, gap: 20, pad: 22, fond: coulTexte(8) }, secC(-520, 180, 1040), secC(-165, 130, 330), texteSec(), null],
    ] }) },
  contact: { nom: "Contact", mots: "formulaire écrire message adresse", fait: () => {
    const mail = mailDuSite();
    return { h: 620, hm: 780, alias: "Contact",
      objets: [
        ["texte", { html: "Contact" }, secC(-520, 90, 440), secC(-165, 44, 330), styleSec("t2"), "Titre"],
        ["texte", { html: "Une question, une envie de travailler ensemble ? Écrivez-nous." + (mail ? `<br><br><a href="mailto:${esc(mail)}">${esc(mail)}</a>` : "") }, secC(-520, 170, 420), secC(-165, 100, 330), styleSec("t5"), "Texte"],
        ["reseaux", { items: reseauxDuSite(), taille: 44, gap: 10, fond: LAVANDE, couleur: NUIT }, secC(-520, 300, 220), secC(-165, 190, 220), {}, null],
        ["formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Message", type: "zone", req: true, large: true }], mail, objet: "Message depuis le site", bouton: "Envoyer", cols: 1, gap: 14 }, secC(40, 96, 480), secC(-165, 270, 330), texteSec(), null],
      ] };
  } },
  pied: { nom: "Pied de page", mots: "footer bas réseaux copyright", fait: () => {
    const items = reseauxDuSite(), l = items.length * 40 + (items.length - 1) * 10;      // la largeur exacte des pastilles : elles touchent la marge de droite
    return { h: 130, hm: 180, alias: "Pied de page", partout: true, place: "bas",
      objets: [
        ["texte", { html: "© " + new Date().getFullYear() + " Nom du site" }, secG(40, -12, 420, { accy: "m", fs: 15, lh: 1.5 }), secC(-165, 34, 330, { fs: 14, lh: 1.5 }), styleSec("t5"), "Mention"],
        ["reseaux", { items, taille: 40, gap: 10, fond: LAVANDE, couleur: NUIT }, secD(40, -20, l, { accy: "m" }), secC(-165, 90, l), {}, null],
      ] };
  } },
};
function secTexteImage(src, aGauche) { // le texte d'un côté, l'image de l'autre ; sur téléphone, l'image puis le texte
  const xt = aGauche ? 50 : -550, xi = aGauche ? -550 : 50;
  return { h: 560, hm: 700, alias: aGauche ? "Image et texte" : "Texte et image",
    objets: [
      ["image", { src }, secC(xi, 100, 500, { h: 380 }), secC(-165, 40, 330, { h: 250 }), {}, null],
      ["texte", { html: "Un titre" }, secC(xt, 110, 500), secC(-165, 320, 330), styleSec("t2"), "Titre"],
      ["texte", { html: EXEMPLE }, secC(xt, 190, 500), secC(-165, 380, 330), styleSec("t5"), "Texte"],
      ["bouton", { html: "En savoir plus", href: "#" }, secC(xt, 340, 220, { h: 54, rot: -2 }), secC(-165, 570, 220, { h: 54, rot: -2 }), boutonSec(), null],
    ] };
}
function poseDans(s, type, data, d, m, c, nom) {      // un objet tout prêt dans la section s : sa place est donnée pour l'ordinateur (d) et pour le téléphone (m)
  const id = nouvelId(), k = `mep-a[data-id="${id}"]`, a = { id, dans: s, type, data };
  if (c && c.st && !stylesTheme().some(x => x.id === c.st)) {      // ce style a été retiré du thème : le texte en reçoit les réglages d'origine
    const o = themeDefaut().textes.find(x => x.id === c.st); c = Object.assign({ color: coulTexte(), font: o.font, gras: o.gras }, c); delete c.st;
    d = Object.assign({ fs: o.fs, lh: o.lh }, d); m = Object.assign({ fs: o.fsm, lh: o.lh }, m);
  }
  accentsTheme(data); accentsTheme(c);
  if (type === "texte" || hautAuto(a)) { delete d.h; delete m.h; }
  P.aj.push(a);
  P.el[k] = { d, m, c: c || {}, nom: nom || TYPES[type] };
  if (nom) P.el[k].alias = nom;
  for (const q in P.el[k].c) if (P.el[k].c[q] === undefined) delete P.el[k].c[q];
  suitPartage(k);
  return k;
}
function sectionFaite(nom) {           // pose une section toute faite après celle qu'on a sous les yeux (tout en haut ou tout en bas pour un en-tête ou un pied de page)
  const F = SECTIONS_FAITES[nom]; if (!F || !doc) return;
  const lance = choix => { fixeTheme(); poseSectionFaite(F.fait(choix)); };      // le thème du site existe dès la première section toute faite : elle en prend les styles et les couleurs
  if (F.photos) choisirPhoto(x => lance(x), F.photos === "plusieurs"); else lance();
}
function poseNue(brut, ref, partage) { // la section décrite par « brut », posée après ref (celle qu'on a sous les yeux, d'office) : { s : son repère, faits : ceux de ses objets }, sans rien valider
  const f = Lisible.section(Lisible.place(brut)), d = { h: f.h }, m = { h: f.hm };             // ses textes se lisent aussi avec les couleurs de ce site-ci (lisibles.js)
  if (f.bords) { d.bords = copie(f.bords); m.bords = copie(f.bords); }
  const s = creeSection({ d, m, c: accentsTheme(copie(f.c || {})), alias: f.alias }, ref, partage); if (!trouve(s)) return null;
  return { s, faits: f.objets.map(o => poseDans(s, o[0], copie(o[1]), copie(o[2]), copie(o[3]), copie(o[4]), o[5])) };
}
function poseSectionFaite(f, su) {    // f : ce que rend fait() d'une section toute faite, ou d'un modèle de section (modeles.js). su : où va un en-tête, un pied de page quand le site en a déjà un (Entetes.place)
  const b = f.place, vieux = f.partout && b && !enApercu && su !== "fait" ? Entetes.dejaLa(b) : [], avant = vieux.length ? Entetes.choix(b) : [];
  if (vieux.length && !su) { Entetes.place(b, f.alias).then(v => { if (v) Fil.geste("", () => poseSectionFaite(f, v)); }); return; }      // une seule action : la section, et ce que deviennent celles du site
  fixeTheme();
  const tous = f.partout && su !== "ici", partage = tous ? { partout: true, place: b } : b ? { place: b } : null;
  const r = poseNue(f, null, partage), s = r && r.s;
  if (!s) { dit("La section n'a pas pu être posée sur cette page"); return; }
  if (tous) P.el[s].partout = true;
  sel = s; sels = [s]; rendu();
  if (su === "remplace") Entetes.remplace(b, s, vieux, avant); else if (su === "ici") Entetes.seule(b, s); else { valide(); peint(); }
  montre(trouve(s)); Lisible.replace(f, r.faits, s);
  dit(`Section « ${f.alias} » ajoutée${tous ? su === "remplace" ? " sur toutes les pages, à la place de celle d'avant" : ", commune à toutes les pages" : b ? " sur cette page seulement" : ""}. Tout s'y déplace et s'y règle comme ailleurs.`);
}
Object.keys(SECTIONS_FAITES).forEach(k => { NOUVEAUX["sec:" + k] = () => sectionFaite(k); });
/* Les petits dessins du catalogue : des traits et des blocs, rien d'autre. */
const ps = x => `<i class="ps">${x.map(([l, t, w, h, plus]) => `<b style="left:${l}px;top:${t}px;width:${w}px;height:${h}px;${plus || ""}"></b>`).join("")}</i>`;
const MINIS_SECTIONS = {
  "sec:entete": ps([[5, 5, 16, 5], [40, 6, 8, 3], [51, 6, 8, 3], [62, 6, 8, 3], [0, 15, 74, 1, "opacity:.5"]]),
  "sec:bandeau": ps([[14, 7, 46, 6], [22, 16, 30, 2, "opacity:.7"], [29, 22, 16, 5, "border-radius:3px"]]),
  "sec:texte": ps([[10, 6, 30, 5], [10, 15, 54, 2, "opacity:.7"], [10, 20, 54, 2, "opacity:.7"], [10, 25, 38, 2, "opacity:.7"]]),
  "sec:texteImage": ps([[6, 6, 24, 4], [6, 14, 28, 2, "opacity:.7"], [6, 19, 28, 2, "opacity:.7"], [6, 24, 18, 2, "opacity:.7"], [42, 5, 26, 22, "opacity:.85"]]),
  "sec:imageTexte": ps([[6, 5, 26, 22, "opacity:.85"], [40, 6, 24, 4], [40, 14, 28, 2, "opacity:.7"], [40, 19, 28, 2, "opacity:.7"], [40, 24, 18, 2, "opacity:.7"]]),
  "sec:galerie": ps([[9, 4, 17, 11], [29, 4, 17, 11], [49, 4, 17, 11], [9, 17, 17, 11], [29, 17, 17, 11], [49, 17, 17, 11]].map(b => b.concat("opacity:.85"))),
  "sec:blocs": ps([[6, 7, 18, 18, "opacity:.55"], [28, 7, 18, 18, "opacity:.55"], [50, 7, 18, 18, "opacity:.55"], [9, 10, 10, 2], [31, 10, 10, 2], [53, 10, 10, 2]]),
  "sec:contact": ps([[6, 6, 22, 4], [6, 14, 26, 2, "opacity:.7"], [6, 19, 20, 2, "opacity:.7"], [40, 5, 28, 5, "opacity:.5"], [40, 12, 28, 5, "opacity:.5"], [40, 19, 28, 8, "opacity:.5"]]),
  "sec:pied": ps([[0, 15, 74, 1, "opacity:.5"], [5, 21, 24, 3, "opacity:.7"], [50, 19, 6, 6, "border-radius:50%"], [58, 19, 6, 6, "border-radius:50%"], [66, 19, 6, 6, "border-radius:50%"]]),
};
