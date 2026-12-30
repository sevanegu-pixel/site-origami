/* Origami Atelier : les modèles — les fenêtres surgissantes. Famille du catalogue : Fenêtres surgissantes, après les cinq de fenetres.js.
   Le format est décrit en tête de modeles.js : ajouteModeles(famille, [{ id, nom, mots, mini, photos, fait }, …]) ; fait() rend
   { sorte: "fenetre", w, h, wm, hm, d, m, alias, c, bords, fen, objets }, comme une fenêtre toute faite (fenetres.js, poseFenFaite).
   Ici, chaque fenêtre est d'abord écrite { nom, mots, photos, fait } (MODELES_FENETRES), puis inscrite avec son petit dessin.
   Rien n'y est propre à un site : textes d'exemple, couleurs du thème (#9781ff, #281467, #ed11ff deviennent les couleurs 3, 4 et 5
   du thème, accentsTheme), boutons pris parmi les modèles de boutons (modeles-boutons.js). Tout se change ensuite comme dans une fenêtre vide. */
"use strict";
const mfBouton = (k, plus) => Object.assign(copie(MODELES_BOUTONS[k].c), plus);      // l'allure d'un modèle de bouton, survol compris
const mfFs = k => ((MODELES_BOUTONS[k].g || {}).fs ? { fs: MODELES_BOUTONS[k].g.fs } : {});
const mfFonce = (st, plus) => styleSec(st, Object.assign({ color: MB_N }, plus));      // un texte foncé, sur une fenêtre claire
const mfBlanc = (st, plus) => styleSec(st, Object.assign({ color: BLANC }, plus));
const MODELES_FENETRES = {
  carte: { nom: "Carte claire", mots: "popup lightbox pop-up clair blanc papier annonce sobre", fait: () => ({
    w: 520, h: 360, wm: 340, hm: 380, alias: "Carte claire", c: { bg: "#f4efe6", rayon: 6 }, fen: { anim: "zoom", xc: MB_N, fond: "#0b0a10cc" },
    objets: [
      ["texte", { html: "Bonne nouvelle" }, secC(-220, 56, 440), secC(-150, 56, 300), mfFonce("t2", { align: "center" }), "Titre"],
      ["texte", { html: "Une phrase ou deux pour annoncer quelque chose. Double-clic sur ce texte pour l'écrire." }, secC(-200, 134, 400), secC(-150, 128, 300), mfFonce("t5", { align: "center" }), "Texte"],
      ["bouton", { html: "Voir", href: "#" }, secC(-95, 250, 190, { h: 54 }), secC(-95, 280, 190, { h: 54 }), mfBouton("pilule", { bg: MB_N, color: "#f4efe6", sv: { dy: -3, bg: MB_A, color: MB_N, duree: 220 } }), null],
    ] }) },
  cookies: { nom: "Avis en coin", mots: "popup cookies avis coin bas gauche discret information vie privee", fait: () => ({
    w: 380, h: 190, wm: 340, hm: 200, d: { fp: "bg" }, m: { fp: "bc" }, alias: "Avis en coin", c: { bg: "#1c1a24", rayon: 14, bd: { e: 1, c: "#ffffff22" } },
    fen: { ouv: "arrivee", delai: 1, freq: "ferme", libre: true, croix: false, anim: "bas" },
    objets: [
      ["texte", { html: "Ce site garde quelques réglages dans votre navigateur pour fonctionner. Rien n'est vendu ni partagé." }, secG(24, 24, 332, { fs: 15, lh: 1.5 }), secG(20, 22, 300, { fs: 15, lh: 1.5 }), mfBlanc("t5"), "Texte"],
      ["bouton", { html: "D'accord", href: LIEN_FERME }, secG(24, 122, 150, { h: 44 }), secG(20, 132, 145, { h: 44 }), mfBouton("pilule"), "Bouton qui ferme"],
      ["bouton", { html: "En savoir plus", href: "#" }, secG(186, 122, 170, { h: 44 }), secG(175, 132, 145, { h: 44, fs: 14 }), mfBouton("fantome"), null],
    ] }) },
  promo: { nom: "Offre spéciale", mots: "popup promotion reduction code rabais offre vente soldes", fait: () => ({
    w: 540, h: 420, wm: 340, hm: 440, alias: "Offre spéciale", c: { deg: { a: 135, c1: MB_V, c2: MB_R }, rayon: 22 }, fen: { anim: "zoom", ouv: "sortie" },
    objets: [
      ["texte", { html: "Offre du moment" }, secC(-230, 46, 460), secC(-150, 40, 300), mfBlanc("t4", { align: "center", maj: "uppercase", ls: 3 }), "Petit titre"],
      ["texte", { html: "−20 %" }, secC(-230, 86, 460, { fs: 96, lh: 1.05 }), secC(-150, 80, 300, { fs: 72, lh: 1.05 }), mfBlanc("t1", { align: "center" }), "Grand chiffre"],
      ["texte", { html: "Sur tout, avec le code :" }, secC(-210, 210, 420), secC(-150, 186, 300), mfBlanc("t5", { align: "center" }), "Texte"],
      ["texte", { html: "BIENVENUE" }, secC(-120, 262, 240, { fs: 22, lh: 2 }), secC(-110, 252, 220, { fs: 20, lh: 2 }), { color: BLANC, font: '"Space Mono"', gras: "700", align: "center", ls: 4, bd: { e: 2, s: "dashed", c: "#ffffffaa" }, rayon: 8 }, "Code"],
      ["bouton", { html: "J'en profite", href: "#" }, secC(-105, 340, 210, { h: 54 }), secC(-105, 350, 210, { h: 54 }), mfBouton("net"), null],
    ] }) },
  merci: { nom: "Merci", mots: "popup confirmation remerciement envoye valide succes", fait: () => ({
    w: 460, h: 360, wm: 340, hm: 370, alias: "Merci", c: { bg: MB_N, rayon: 20, bd: { e: 1, c: MB_A + "66" } }, fen: { anim: "bas" },
    objets: [
      ["texte", { html: "✓\uFE0E" }, secC(-40, 40, 80, { h: 80, fs: 44, lh: 80 / 44 }), secC(-40, 36, 80, { h: 80, fs: 44, lh: 80 / 44 }), { color: MB_N, bg: MB_A, rond: true, align: "center", gras: "700" }, "Coche"],
      ["texte", { html: "Merci !" }, secC(-200, 140, 400), secC(-150, 134, 300), mfBlanc("t2", { align: "center" }), "Titre"],
      ["texte", { html: "Votre message est bien arrivé. Nous vous répondons au plus vite." }, secC(-180, 204, 360), secC(-150, 196, 300), mfBlanc("t5", { align: "center" }), "Texte"],
      ["bouton", { html: "Fermer", href: LIEN_FERME }, secC(-75, 282, 150, { h: 48 }), secC(-75, 290, 150, { h: 48 }), mfBouton("piluleContour"), "Bouton qui ferme"],
    ] }) },
  rebours: { nom: "Compte à rebours", mots: "popup date evenement bientot ouverture lancement attente", fait: () => ({
    w: 620, h: 380, wm: 340, hm: 400, alias: "Compte à rebours", c: { bg: MB_V }, bords: { haut: { type: "penche", inc: 8 }, bas: { type: "penche", inc: -8 } }, fen: { anim: "zoom", ouv: "arrivee", delai: 2 },
    objets: [
      ["texte", { html: "Plus que…" }, secC(-260, 50, 520), secC(-150, 44, 300), mfBlanc("t2", { align: "center" }), "Titre"],
      ["rebours", { date: dansUnMois(), ct: 44, gap: 14, sep: ":" }, secC(-260, 130, 520, { h: 100 }), secC(-150, 120, 300, { h: 80 }), { color: BLANC }, null],
      ["bouton", { html: "Me le rappeler", href: "#" }, secC(-110, 280, 220, { h: 54, rot: -2 }), secC(-110, 290, 220, { h: 54, rot: -2 }), boutonSec(), null],
    ] }) },
  volet: { nom: "Volet de côté", mots: "popup tiroir menu lateral droite cote panneau navigation", fait: () => ({
    w: 380, wm: 300, d: { fp: "md", hv: 100 }, m: { fp: "md", hv: 100 }, alias: "Volet de côté", c: { bg: "#15131d" }, fen: { anim: "droite", part: "retour", marge: 0, fond: "#0b0a1088" },
    objets: [
      ["texte", { html: "Menu" }, secG(36, 70, 300), secG(28, 64, 240), mfBlanc("t3", { maj: "uppercase", ls: 3 }), "Titre"],
      ["menu", { items: menuDuSite(), sens: "v", gap: 18 }, secG(36, 130, 300, { h: 280, fs: 24, lh: 1.3 }), secG(28, 120, 240, { h: 260, fs: 21, lh: 1.3 }), { color: BLANC }, null],
      ["reseaux", { items: reseauxDuSite(), taille: 40, gap: 10, fond: "#ffffff14", couleur: BLANC }, secG(36, 460, 220), secG(28, 420, 220), {}, null],
    ] }) },
  bandeauHaut: { nom: "Bandeau en haut", mots: "popup barre haut annonce information message en tete", fait: () => ({
    h: 56, hm: 90, d: { lp: true, fp: "hc" }, m: { lp: true, fp: "hc" }, alias: "Bandeau en haut", c: { bg: MB_A },
    fen: { ouv: "arrivee", freq: "ferme", libre: true, anim: "haut", marge: 0, xc: MB_N },
    objets: [
      ["texte", { html: "Nouveau : une phrase courte pour tout le monde." }, secC(-380, -12, 560, { accy: "m", fs: 16, lh: 1.5 }), secC(-150, 14, 260, { fs: 15, lh: 1.4 }), { color: MB_N, gras: "600" }, "Texte"],
      ["bouton", { html: "Voir →", href: "#" }, secC(200, -18, 120, { accy: "m", h: 36 }), secC(-150, 56, 120, { h: 28 }), mfBouton("fleche", { color: MB_N, deco: "underline" }), null],
    ] }) },
  question: { nom: "Deux choix", mots: "popup question oui non confirmer age choix demande", fait: () => ({
    w: 480, h: 300, wm: 340, hm: 330, alias: "Deux choix", c: { bg: "#1c1a24", rayon: 16 }, fen: { anim: "zoom", croix: false, dehors: false, echap: false, fond: "#0b0a10ee", ouv: "arrivee" },
    objets: [
      ["texte", { html: "Avant d'entrer" }, secC(-210, 48, 420), secC(-150, 44, 300), mfBlanc("t2", { align: "center" }), "Titre"],
      ["texte", { html: "Une question à poser avant de montrer la suite ?" }, secC(-200, 118, 400), secC(-150, 110, 300), mfBlanc("t5", { align: "center" }), "Texte"],
      ["bouton", { html: "Oui", href: LIEN_FERME }, secC(-170, 206, 160, { h: 52 }), secC(-150, 210, 140, { h: 52 }), mfBouton("pilule"), "Bouton oui"],
      ["bouton", { html: "Non", href: "#" }, secC(10, 206, 160, { h: 52 }), secC(10, 210, 140, { h: 52 }), mfBouton("piluleContour"), "Bouton non"],
    ] }) },
  contact: { nom: "Écrire un message", mots: "popup contact formulaire message ecrire question", fait: () => ({
    w: 520, h: 560, wm: 340, hm: 580, alias: "Écrire un message", c: { bg: "#f4efe6", rayon: 10 }, fen: { anim: "bas", xc: MB_N },
    objets: [
      ["texte", { html: "Écrivez-nous" }, secC(-220, 44, 440), secC(-150, 44, 300), mfFonce("t2"), "Titre"],
      ["formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Message", type: "zone", req: true, large: true }], mail: mailDuSite(), objet: "Message depuis le site", bouton: "Envoyer", cols: 1, gap: 12 }, secC(-220, 118, 440), secC(-150, 110, 300), { color: MB_N, font: policeDe("main p,p") }, null],
    ] }) },
  reseaux: { nom: "Suivez-nous", mots: "popup reseaux sociaux instagram facebook suivre abonner", fait: () => ({
    w: 440, h: 300, wm: 340, hm: 310, alias: "Suivez-nous", c: { bg: MB_N, rayon: 24, bd: { e: 2, c: MB_A } }, fen: { anim: "zoom", ouv: "defile", pct: 70 },
    objets: [
      ["texte", { html: "Suivez-nous" }, secC(-190, 50, 380), secC(-150, 46, 300), mfBlanc("t2", { align: "center" }), "Titre"],
      ["texte", { html: "Les coulisses, les nouvelles, les prochaines dates." }, secC(-180, 118, 360), secC(-150, 112, 300), mfBlanc("t5", { align: "center" }), "Texte"],
      ["reseaux", { items: reseauxDuSite(), taille: 48, gap: 12, fond: LAVANDE, couleur: NUIT }, secC(-90, 200, 180), secC(-90, 206, 180), {}, null],
    ] }) },
  photo: { nom: "Photo en grand", mots: "popup image photo agrandie legende visionneuse", photos: "une", fait: src => ({
    w: 820, h: 560, wm: 340, hm: 300, alias: "Photo en grand", c: { bg: "#000000" }, fen: { anim: "zoom", fond: "#000000e6", xf: "#0b0a10cc", xp: "dehors" },
    objets: [
      ["image", { src }, secG(0, 0, 820, { h: 500 }), secG(0, 0, 340, { h: 240 }), {}, null],
      ["texte", { html: "Une légende, un crédit photo." }, secG(16, 514, 788, { fs: 15, lh: 1.5 }), secG(12, 252, 316, { fs: 14, lh: 1.4 }), { color: "#ffffffb3", font: policeDe("main p,p") }, "Légende"],
    ] }) },
  bulle: { nom: "Petite bulle", mots: "popup coin bas droite aide bulle discret message chat", fait: () => ({
    w: 300, h: 170, wm: 300, hm: 170, d: { fp: "bd" }, m: { fp: "bd" }, alias: "Petite bulle", c: { bg: MB_A, rayons: [20, 20, 4, 20] },
    fen: { ouv: "repos", delai: 15, libre: true, anim: "bas", xc: MB_N },
    objets: [
      ["texte", { html: "Une question ?" }, secG(22, 22, 240), secG(22, 22, 240), mfFonce("t3"), "Titre"],
      ["texte", { html: "On vous répond volontiers." }, secG(22, 62, 250, { fs: 15, lh: 1.4 }), secG(22, 62, 250, { fs: 15, lh: 1.4 }), { color: MB_N, font: policeDe("main p,p") }, "Texte"],
      ["bouton", { html: "Écrire →", href: "#" }, secG(22, 108, 130, { h: 40 }), secG(22, 108, 130, { h: 40 }), mfBouton("pilule", { bg: MB_N, color: BLANC, sv: { dy: -2, duree: 200 } }), null],
    ] }) },
  faq: { nom: "Questions fréquentes", mots: "popup faq questions reponses aide accordeon", fait: () => ({
    w: 600, h: 440, wm: 340, hm: 510, alias: "Questions fréquentes", c: { bg: "#1c1a24", rayon: 12 }, fen: { anim: "haut" },
    objets: [
      ["texte", { html: "Questions fréquentes" }, secC(-260, 40, 520), secC(-150, 40, 300), mfBlanc("t2"), "Titre"],
      ["accordeon", { items: [{ t: "Première question", texte: "La réponse s'écrit ici : double-clic sur ce texte.", ouvert: true }, { t: "Deuxième question", texte: "Une autre réponse." }, { t: "Troisième question", texte: "Encore une réponse." }], un: true, gap: 0, be: 1, traits: true }, secC(-260, 110, 520, { h: 280 }), secC(-150, 140, 300, { h: 340 }), { color: BLANC }, null],
    ] }) },
  soiree: { nom: "Affiche", mots: "popup evenement soiree affiche spectacle concert date lieu", fait: () => ({
    w: 480, h: 560, wm: 330, hm: 520, alias: "Affiche", c: { deg: { a: 160, c1: MB_R, c2: MB_V } }, bords: { haut: { type: "main", amp: 10, n: 6, graine: 2 }, bas: { type: "main", amp: 12, n: 5, graine: 9 } },
    fen: { anim: "zoom", xc: BLANC },
    objets: [
      ["texte", { html: "Samedi" }, secC(-200, 50, 400, { fs: 30 }), secC(-140, 44, 280, { fs: 24 }), { color: BLANC, font: '"Caveat"', gras: "700", align: "center" }, "Jour"],
      ["texte", { html: "La grande soirée" }, secC(-210, 100, 420, { fs: 76, lh: 0.95 }), secC(-145, 86, 290, { fs: 54, lh: 0.95 }), { color: BLANC, font: '"Bebas Neue"', align: "center" }, "Titre"],
      ["texte", { html: "20 h · Salle des fêtes<br>Entrée libre" }, secC(-180, 300, 360, { fs: 20, lh: 1.5 }), secC(-140, 260, 280, { fs: 18, lh: 1.5 }), mfBlanc("t5", { align: "center" }), "Infos"],
      ["bouton", { html: "Réserver", href: "#" }, secC(-100, 420, 200, { h: 56, rot: -3 }), secC(-100, 390, 200, { h: 56, rot: -3 }), mfBouton("brutal"), null],
    ] }) },
  lettre: { nom: "Lettre d'information", mots: "popup newsletter inscription mail abonnement clair sobre", fait: () => ({
    w: 680, h: 340, wm: 340, hm: 470, alias: "Lettre d'information", c: { bg: BLANC, bd: { e: 1, c: MB_N } }, fen: { anim: "bas", xc: MB_N, ouv: "defile", pct: 60, freq: "semaine" },
    objets: [
      ["texte", { html: "✉\uFE0E" }, secG(40, 60, 120, { fs: 96, lh: 1.2 }), secC(-150, 30, 300, { fs: 56, lh: 1.2 }), { color: MB_A, align: "center" }, "Symbole"],
      ["texte", { html: "La lettre" }, secG(200, 50, 440), secC(-150, 110, 300), mfFonce("t2"), "Titre"],
      ["texte", { html: "Une fois par mois, les nouvelles et les dates. Désinscription d'un clic." }, secG(200, 116, 440), secC(-150, 170, 300), mfFonce("t5"), "Texte"],
      ["formulaire", { champs: [{ l: "", ph: "Votre adresse e-mail", type: "email", req: true }], mail: mailDuSite(), objet: "Inscription à la newsletter", bouton: "S'inscrire", cols: 1, gap: 10 }, secG(200, 200, 440), secC(-150, 270, 300), { color: MB_N, font: policeDe("main p,p") }, "Inscription newsletter"],
    ] }) },
};
const MINIS_MF = {
  "fen:carte": ps([[15, 3, 44, 26, "background:#f4efe6;border-radius:2px"], [26, 8, 22, 4, "background:#0b0a10"], [22, 15, 30, 2, "background:#0b0a10;opacity:.6"], [30, 21, 14, 5, "background:#0b0a10;border-radius:3px"]]),
  "fen:cookies": ps([[2, 2, 70, 28, "background:none;border:1px dashed #9781ff;opacity:.5"], [4, 16, 32, 13, "background:#1c1a24;border:1px solid #9781ff;border-radius:2px"], [7, 19, 24, 2, "opacity:.7"], [7, 24, 10, 3, "border-radius:2px"]]),
  "fen:promo": ps([[15, 3, 44, 26, "background:linear-gradient(135deg,#281467,#ed11ff);border-radius:3px"], [27, 7, 20, 9, "background:#fff"], [26, 19, 22, 4, "background:none;border:1px dashed #fff"]]),
  "fen:merci": ps([[15, 3, 44, 26, cadreMini], [33, 6, 8, 8, "border-radius:50%"], [26, 17, 22, 3], [31, 22, 12, 4, "background:none;border:1px solid #9781ff;border-radius:3px"]]),
  "fen:rebours": ps([[12, 3, 50, 26, cadreMini], [17, 11, 8, 8], [27, 11, 8, 8], [37, 11, 8, 8], [47, 11, 8, 8]]),
  "fen:volet": ps([[2, 2, 70, 28, "opacity:.25"], [46, 2, 26, 28, "background:#15131d;border:1px solid #9781ff"], [50, 7, 14, 2], [50, 12, 18, 2], [50, 17, 12, 2]]),
  "fen:bandeauHaut": ps([[2, 2, 70, 28, "background:none;border:1px dashed #9781ff;opacity:.5"], [2, 2, 70, 7], [12, 5, 34, 1.5, "background:#0b0a10"]]),
  "fen:question": ps([[15, 3, 44, 26, cadreMini], [26, 8, 22, 4], [20, 19, 15, 6, "border-radius:3px"], [39, 19, 15, 6, "background:none;border:1px solid #9781ff;border-radius:3px"]]),
  "fen:contact": ps([[17, 1, 40, 30, "background:#f4efe6;border-radius:2px"], [21, 4, 16, 3, "background:#0b0a10"], [21, 10, 32, 4, "background:#fff;border:1px solid #0b0a1044"], [21, 16, 32, 9, "background:#fff;border:1px solid #0b0a1044"], [21, 27, 10, 2, "background:#0b0a10"]]),
  "fen:reseaux": ps([[15, 3, 44, 26, cadreMini + ";border-radius:5px"], [26, 8, 22, 4], [24, 18, 7, 7, "border-radius:50%"], [34, 18, 7, 7, "border-radius:50%"], [44, 18, 7, 7, "border-radius:50%"]]),
  "fen:photo": ps([[6, 1, 62, 30, "background:#000"], [7, 2, 60, 24, "background:linear-gradient(135deg,#3257a8,#ed11ff 60%,#ffe0d9)"], [8, 27.5, 30, 1.5, "background:#fff;opacity:.5"]]),
  "fen:bulle": ps([[2, 2, 70, 28, "background:none;border:1px dashed #9781ff;opacity:.5"], [44, 12, 25, 16, "border-radius:6px 6px 1px 6px"], [47, 16, 14, 2, "background:#0b0a10"], [47, 22, 9, 3, "background:#0b0a10;border-radius:2px"]]),
  "fen:faq": ps([[12, 2, 50, 28, cadreMini], [16, 6, 22, 3], [16, 12, 42, 4, "opacity:.6"], [16, 18, 42, 4, "opacity:.45"], [16, 24, 42, 4, "opacity:.3"]]),
  "fen:soiree": ps([[24, 1, 26, 30, "background:linear-gradient(160deg,#ed11ff,#281467);border-radius:2px"], [28, 7, 18, 6, "background:#fff"], [30, 16, 14, 2, "background:#fff;opacity:.7"], [31, 23, 12, 4, "background:#ffe14d;border-radius:1px"]]),
  "fen:lettre": ps([[8, 4, 58, 24, "background:#fff;border-radius:1px"], [12, 9, 10, 10, "background:none;color:#9781ff;border:1.5px solid #9781ff"], [26, 9, 18, 3, "background:#0b0a10"], [26, 15, 34, 2, "background:#0b0a10;opacity:.5"], [26, 20, 34, 4, "background:#fff;border:1px solid #0b0a10"]]),
};
ajouteModeles("Fenêtres surgissantes", Object.keys(MODELES_FENETRES).map(k => {
  const F = MODELES_FENETRES[k];
  return { id: "fen-" + k.replace(/[A-Z]/g, x => "-" + x.toLowerCase()), nom: F.nom, mots: F.mots, photos: F.photos, mini: MINIS_MF["fen:" + k],
    fait: p => { const f = F.fait(p); mbPolicesDe(f.objets.map(o => o[4])); return Object.assign({ sorte: "fenetre" }, f); } };
}));
