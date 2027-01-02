/* Origami Atelier : les modèles — les sections toutes faites en plus de celles de sections.js. Famille du catalogue : Sections.
   Le format est décrit en tête de modeles.js : ajouteModeles(famille, [{ id, nom, mots, mini, photos, fait }, …]).
   Bandeaux, chiffres, étapes, équipe, tarifs, agenda, questions, infolettre, en-têtes et pieds de page… Chacune est garnie d'objets
   ordinaires (textes, boutons, formes, lignes, éléments tout faits) : une fois posée, tout s'y écrit, s'y déplace et s'y règle comme ailleurs.
   Les textes d'exemple ne parlent d'aucun site en particulier ; rien ne vient d'Internet : elles se posent hors connexion.
   Leurs couleurs passent par le thème du site (lavande, violet, rose : ses couleurs 3, 4 et 5) ; le blanc et le noir restent tels quels là où
   le texte dépend d'une bande de couleur posée dessous. Largeurs de référence : 1280 px sur ordinateur, 390 px sur téléphone (contenu de 330 px). */
"use strict";
const ROSE = "#ed11ff", VIOLET = "#281467";
/* Un objet étiré d'un bord à l'autre de la section (acc « e ») : sa largeur vaut pour une section de 1280 px (ordinateur) ou de 390 px (téléphone). */
const secE = (y, plus) => Object.assign({ acc: "e", x: 0, y, w: 1280, wl: 1280 }, plus);
const secEm = (y, plus) => Object.assign({ acc: "e", x: 0, y, w: 390, wl: 390 }, plus);
/* Les pièces : [sorte, données, place sur ordinateur, place sur téléphone, allure, nom dans les calques] (voir poseDans). */
const mdTexte = (html, d, m, st, plus, nom) => ["texte", { html }, d, m, styleSec(st, plus), nom || "Texte"];
const mdBouton = (html, d, m, c, nom) => ["bouton", { html, href: "#" }, d, m, c, nom || null];
const mdForme = (d, m, c, nom) => ["forme", {}, d, m, c, nom || "Forme"];
const mdLigne = (d, m, data, nom) => ["ligne", Object.assign({ pts: [[0, 50], [100, 50]], couleur: LAVANDE, ep: 2 }, data), d, m, {}, nom || "Ligne"];
const mdSurtitre = (html, d, m, plus) => mdTexte(html, Object.assign({ fs: 14, lh: 1.4 }, d), Object.assign({ fs: 12, lh: 1.4 }, m), "t5", Object.assign({ maj: "uppercase", ls: 3, gras: "600", color: LAVANDE }, plus), "Surtitre");
const BT_PLEIN = () => ({ bg: LAVANDE, color: NUIT, gras: "600" });
const BT_BLANC = () => ({ bg: BLANC, color: NUIT, gras: "600", rayon: 40 });
const BT_CONTOUR = (c) => ({ color: c || BLANC, gras: "600", rayon: 40, bd: { e: 2, c: c || BLANC } });
const BT_LIEN = () => ({ color: LAVANDE, gras: "600", deco: "underline" });
/* La largeur à peu près d'un menu posé en ligne (px : la largeur moyenne d'une lettre) : un en-tête se fait plus haut, ou passe au bouton ☰,
   quand le site a beaucoup de pages. */
const largeurMenu = (items, px, gap) => items.reduce((t, x) => t + String(x.l || "").length * px, 0) + gap * Math.max(0, items.length - 1);
const COURT = "Quelques lignes pour présenter l'idée. Double-clic sur ce texte pour l'écrire.";

ajouteModeles("Sections", [
  /* ---------- bandeaux ---------- */
  { id: "sec-bandeau-degrade", nom: "Bandeau dégradé", mots: "hero accueil grand titre dégradé couleur boutons", mini: ps([[0, 0, 74, 30, "opacity:.35;background:linear-gradient(135deg,#9781ff,#ed11ff)"], [6, 7, 34, 5], [6, 15, 26, 2, "opacity:.7"], [6, 21, 12, 4, "border-radius:3px"], [20, 21, 12, 4, "border-radius:3px;opacity:.5"], [50, 4, 20, 20, "border-radius:50%;opacity:.3"]]), fait: () => ({ sorte: "section",
    h: 680, hm: 560, alias: "Bandeau dégradé", c: { deg: { a: 135, c1: VIOLET, c2: ROSE } }, bords: { bas: { type: "vague", amp: 26, n: 2 } },
    objets: [
      mdForme(secD(-90, 110, 460, { h: 460 }), secD(-70, -50, 220, { h: 220 }), { rond: true, bg: "#ffffff1a" }, "Cercle"),
      mdSurtitre("Bienvenue", secC(-520, 170, 500), secC(-165, 96, 330), { color: BLANC }),
      mdTexte("Une idée forte,<br>dite simplement.", secC(-520, 205, 820, { fs: 84, lh: 1.05 }), secC(-165, 126, 330, { fs: 38, lh: 1.08 }), "t1", { color: BLANC }, "Grand titre"),
      mdTexte("Une phrase pour en dire un peu plus : ce que vous faites, pour qui, et pourquoi cela compte.", secC(-520, 410, 560), secC(-165, 300, 330), "t4", { color: BLANC }, "Sous-titre"),
      mdBouton("Découvrir", secC(-520, 520, 200, { h: 56 }), secC(-165, 440, 158, { h: 52 }), BT_BLANC()),
      mdBouton("Nous écrire", secC(-300, 520, 200, { h: 56 }), secC(7, 440, 158, { h: 52 }), BT_CONTOUR()),
    ] }) },
  { id: "sec-bandeau-photo", ex: 6, nom: "Bandeau photo", mots: "hero accueil grand titre image de fond plein écran photo", photos: "une", mini: ps([[0, 0, 74, 30, "opacity:.3"], [20, 8, 34, 5], [26, 16, 22, 2, "opacity:.7"], [29, 21, 16, 4, "border-radius:3px;background:none;border:1px solid #9781ff"]]), fait: src => ({ sorte: "section",
    h: 720, hm: 560, alias: "Bandeau photo", c: { bgi: src, bgs: "cover", voile: "#0b0a10a6" },
    objets: [
      mdSurtitre("— Bienvenue —", secC(-300, 220, 600), secC(-165, 150, 330), { align: "center", color: BLANC, ls: 5 }),
      mdTexte("Un titre qui<br>donne envie", secC(-480, 262, 960, { fs: 92, lh: 1.05 }), secC(-165, 186, 330, { fs: 44, lh: 1.08 }), "t1", { align: "center", color: BLANC }, "Grand titre"),
      mdTexte("Une ou deux lignes pour accompagner l'image et dire ce qui attend le visiteur.", secC(-300, 480, 600), secC(-165, 300, 330), "t4", { align: "center", color: BLANC }, "Sous-titre"),
      mdBouton("En savoir plus", secC(-110, 580, 220, { h: 56 }), secC(-110, 430, 220, { h: 52 }), BT_CONTOUR()),
    ] }) },
  { id: "sec-bandeau-typo", nom: "Bandeau typographique", mots: "hero accueil grand titre texte énorme minimal", mini: ps([[6, 4, 46, 8], [6, 13, 34, 8], [6, 23, 62, 1, "opacity:.6"], [44, 25, 24, 2, "opacity:.6"]]), fait: () => ({ sorte: "section",
    h: 640, hm: 490, alias: "Bandeau typographique",
    objets: [
      mdSurtitre("(01) — Présentation", secC(-520, 110, 400), secC(-165, 60, 330)),
      mdTexte("Faire<br>autrement.", secC(-530, 150, 1060, { fs: 136, lh: 0.95 }), secC(-167, 96, 334, { fs: 60, lh: 0.95 }), "t1", {}, "Grand titre"),
      mdLigne(secC(-520, 440, 1040, { h: 20 }), secC(-165, 236, 330, { h: 20 })),
      mdTexte("Un court paragraphe à droite, pour dire en trois lignes ce qui vous distingue et donner envie d'aller plus loin.", secC(90, 486, 430), secC(-165, 280, 330), "t5", {}, "Texte"),
      mdBouton("Voir le projet →", secC(-520, 488, 190, { h: 40 }), secC(-165, 395, 190, { h: 40 }), Object.assign(BT_LIEN(), { align: "left" })),
    ] }) },
  { id: "sec-bandeau-moitie", nom: "Bandeau moitié image", mots: "hero accueil titre image à droite photo deux colonnes", photos: "une", mini: ps([[6, 7, 26, 5], [6, 15, 22, 2, "opacity:.7"], [6, 21, 12, 4], [40, 0, 34, 30, "opacity:.85"]]), fait: src => ({ sorte: "section",
    h: 640, hm: 700, alias: "Bandeau moitié image",
    objets: [
      ["image", { src }, secD(0, 0, 620, { h: 640 }), secC(-165, 30, 330, { h: 300 }), {}, "Image"],
      mdSurtitre("Nouveau", secC(-560, 170, 470), secC(-165, 360, 330)),
      mdTexte("Un titre clair,<br>une belle image", secC(-560, 205, 500, { fs: 62, lh: 1.08 }), secC(-165, 392, 330, { fs: 36, lh: 1.1 }), "t1", {}, "Grand titre"),
      mdTexte(COURT, secC(-560, 370, 440), secC(-165, 490, 330), "t5", {}, "Texte"),
      mdBouton("En savoir plus", secC(-560, 470, 220, { h: 54 }), secC(-165, 590, 220, { h: 52 }), BT_PLEIN()),
    ] }) },
  { id: "sec-bandeau-defilant", nom: "Bandeau et texte défilant", mots: "hero accueil titre bandeau défilant annonce marquee", mini: ps([[18, 4, 38, 6], [24, 13, 26, 2, "opacity:.7"], [0, 22, 74, 6, "opacity:.8"]]), fait: () => ({ sorte: "section",
    h: 600, hm: 470, alias: "Bandeau défilant",
    objets: [
      mdTexte("Un titre court", secC(-500, 150, 1000, { fs: 100, lh: 1.05 }), secC(-165, 100, 330, { fs: 48, lh: 1.05 }), "t1", { align: "center" }, "Grand titre"),
      mdTexte("Une phrase qui donne le ton, et une annonce qui défile juste en dessous.", secC(-300, 290, 600), secC(-165, 180, 330), "t4", { align: "center" }, "Sous-titre"),
      mdBouton("Réserver", secC(-100, 380, 200, { h: 56 }), secC(-100, 290, 200, { h: 52 }), Object.assign(BT_PLEIN(), { rayon: 40 })),
      ["defilant", { texte: "Une annonce qui défile\nUne deuxième nouvelle\nEt une troisième", sep: "✦", vitesse: 70, gap: 40 }, secE(520, { fs: 22, lh: 1.2 }), secEm(400, { fs: 17, lh: 1.2 }), { bg: LAVANDE, color: NUIT, gras: "600", font: policeDe("main p,p") }, "Texte défilant"],
    ] }) },

  /* ---------- présenter ---------- */
  { id: "sec-citation", nom: "Citation", mots: "phrase citation témoignage parole exergue", mini: ps([[33, 2, 8, 6, "opacity:.8;border-radius:50% 50% 0 50%"], [10, 11, 54, 3], [16, 17, 42, 3], [27, 24, 20, 2, "opacity:.6"]]), fait: () => ({ sorte: "section",
    h: 430, hm: 400, alias: "Citation",
    objets: [
      mdTexte("“", secC(-60, 40, 120, { fs: 160, lh: 1 }), secC(-40, 30, 80, { fs: 110, lh: 1 }), "t1", { align: "center", color: LAVANDE }, "Guillemet"),
      mdTexte("<em>Une phrase qui compte, dite par quelqu'un qui compte, mise en valeur au milieu de la page.</em>", secC(-400, 160, 800), secC(-165, 130, 330), "t2", { align: "center" }, "Citation"),
      mdTexte("Prénom Nom — rôle", secC(-300, 330, 600, { fs: 15 }), secC(-165, 300, 330, { fs: 13 }), "t5", { align: "center", maj: "uppercase", ls: 3 }, "Auteur"),
    ] }) },
  { id: "sec-chiffres", nom: "Chiffres clés", mots: "nombres statistiques chiffres résultats compteur", mini: ps([[5, 7, 12, 9], [23, 7, 12, 9], [41, 7, 12, 9], [59, 7, 12, 9], [5, 20, 12, 2, "opacity:.6"], [23, 20, 12, 2, "opacity:.6"], [41, 20, 12, 2, "opacity:.6"], [59, 20, 12, 2, "opacity:.6"]]), fait: () => {
    const L = [["12", "années d'existence"], ["240", "projets menés"], ["18", "personnes"], ["5", "pays"]];
    const o = [mdTexte("En quelques chiffres", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre")];
    L.forEach(([n, l], i) => {
      const xd = -520 + i * 270, xm = i % 2 ? 10 : -165, ym = 130 + Math.floor(i / 2) * 150;
      o.push(mdTexte(n, secC(xd, 180, 230, { fs: 88, lh: 1 }), secC(xm, ym, 155, { fs: 54, lh: 1 }), "t1", { align: "center", color: LAVANDE }, "Chiffre " + (i + 1)));
      o.push(mdTexte(l, secC(xd, 285, 230, { fs: 16 }), secC(xm, ym + 66, 155, { fs: 14 }), "t5", { align: "center", maj: "uppercase", ls: 2 }, "Légende " + (i + 1)));
    });
    return { sorte: "section", h: 380, hm: 430, alias: "Chiffres clés", objets: o };
  } },
  { id: "sec-etapes", nom: "Étapes", mots: "étapes processus comment ça marche numéros 1 2 3 déroulé", mini: ps([[12, 9, 50, 1, "opacity:.5"], [8, 4, 10, 10, "border-radius:50%"], [32, 4, 10, 10, "border-radius:50%"], [56, 4, 10, 10, "border-radius:50%"], [5, 19, 16, 2, "opacity:.7"], [29, 19, 16, 2, "opacity:.7"], [53, 19, 16, 2, "opacity:.7"]]), fait: () => {
    const o = [
      mdTexte("Comment ça se passe", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre"),
      mdForme(secC(-480, 209, 720, { h: 2 }), secC(-148, 160, 2, { h: 400 }), { bg: "#9781ff66" }, "Trait"),
    ];
    ["Se rencontrer", "Imaginer ensemble", "Réaliser"].forEach((t, i) => {
      const xd = -520 + i * 360, ym = 150 + i * 190;
      o.push(mdForme(secC(xd, 170, 80, { h: 80 }), secC(-182, ym, 70, { h: 70 }), { rond: true, bg: LAVANDE }, "Pastille " + (i + 1)));
      o.push(mdTexte(String(i + 1), secC(xd, 182, 80, { fs: 40, lh: 1.4 }), secC(-182, ym + 10, 70, { fs: 34, lh: 1.5 }), "t1", { align: "center", color: NUIT }, "Numéro " + (i + 1)));
      o.push(mdTexte(t, secC(xd, 280, 310), secC(-95, ym + 2, 260), "t3", {}, "Étape " + (i + 1)));
      o.push(mdTexte("Deux ou trois lignes pour expliquer ce moment et ce qu'il apporte.", secC(xd, 330, 300), secC(-95, ym + 40, 260), "t5", {}, "Texte " + (i + 1)));
    });
    return { sorte: "section", h: 470, hm: 690, alias: "Étapes", objets: o };
  } },
  { id: "sec-colonnes", nom: "Texte en deux colonnes", mots: "manifeste long texte colonnes à propos présentation", mini: ps([[5, 6, 16, 4], [5, 12, 12, 4], [28, 6, 18, 2, "opacity:.7"], [28, 11, 18, 2, "opacity:.7"], [28, 16, 18, 2, "opacity:.7"], [28, 21, 14, 2, "opacity:.7"], [50, 6, 18, 2, "opacity:.7"], [50, 11, 18, 2, "opacity:.7"], [50, 16, 12, 2, "opacity:.7"]]), fait: () => ({ sorte: "section",
    h: 400, hm: 590, alias: "Texte en deux colonnes",
    objets: [
      mdSurtitre("À propos", secC(-520, 100, 300), secC(-165, 50, 330)),
      mdTexte("Ce qui<br>nous anime", secC(-520, 135, 320), secC(-165, 80, 330), "t2", {}, "Titre"),
      mdTexte(EXEMPLE + " " + EXEMPLE, secC(-140, 110, 310), secC(-165, 190, 330), "t5", {}, "Texte 1"),
      mdTexte(EXEMPLE + " " + COURT, secC(210, 110, 310), secC(-165, 380, 330), "t5", {}, "Texte 2"),
    ] }) },
  { id: "sec-cartes-images", nom: "Cartes avec images", mots: "cartes services offres projets photos colonnes", photos: "plusieurs", mini: ps([[6, 4, 18, 12, "opacity:.85"], [28, 4, 18, 12, "opacity:.85"], [50, 4, 18, 12, "opacity:.85"], [6, 19, 14, 2], [28, 19, 14, 2], [50, 19, 14, 2], [6, 24, 10, 2, "opacity:.6"], [28, 24, 10, 2, "opacity:.6"], [50, 24, 10, 2, "opacity:.6"]]), fait: srcs => {
    const l = (srcs.length ? srcs : [""]).slice(0, 3); while (l.length < 3) l.push(l[l.length - 1]);
    return { sorte: "section", h: 660, hm: 1420, alias: "Cartes avec images",
      objets: [
        mdTexte("Ce que nous faisons", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre"),
        ["blocs", { items: l.map((img, i) => ({ img, t: ["Premier projet", "Deuxième projet", "Troisième projet"][i], texte: "Quelques lignes pour le présenter.", bl: "Découvrir →", href: "#" })), cols: 3, colsm: 1, gap: 28, pad: 22, ratio: "4/3", fit: "cover", rayon: 14, fond: coulTexte(6), zoom: true, bf: "transparent", bco: LAVANDE, bp: 0 }, secC(-520, 180, 1040), secC(-165, 130, 330), texteSec(), null],
      ] };
  } },
  { id: "sec-equipe", nom: "Équipe", mots: "équipe portraits personnes membres qui sommes-nous photos", photos: "plusieurs", mini: ps([[9, 3, 14, 14, "border-radius:50%;opacity:.85"], [30, 3, 14, 14, "border-radius:50%;opacity:.85"], [51, 3, 14, 14, "border-radius:50%;opacity:.85"], [8, 21, 16, 2], [29, 21, 16, 2], [50, 21, 16, 2]]), fait: srcs => {
    const l = (srcs.length ? srcs : [""]).slice(0, 3); while (l.length < 3) l.push(l[l.length - 1]);
    const o = [mdTexte("L'équipe", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre")];
    l.forEach((src, i) => {
      const xd = -480 + i * 340, ym = 130 + i * 340;
      o.push(["image", { src }, secC(xd + 40, 180, 220, { h: 220 }), secC(-100, ym, 200, { h: 200 }), { rond: true }, "Portrait " + (i + 1)]);
      o.push(mdTexte("Prénom Nom", secC(xd, 425, 300), secC(-165, ym + 215, 330), "t3", { align: "center" }, "Nom " + (i + 1)));
      o.push(mdTexte("Rôle", secC(xd, 465, 300, { fs: 14 }), secC(-165, ym + 250, 330, { fs: 13 }), "t5", { align: "center", maj: "uppercase", ls: 3, color: LAVANDE }, "Rôle " + (i + 1)));
    });
    return { sorte: "section", h: 570, hm: 1140, alias: "Équipe", objets: o };
  } },
  { id: "sec-temoignages", nom: "Témoignages", mots: "avis témoignages clients retours citations cartes", mini: ps([[5, 5, 20, 20, "opacity:.3;border-radius:3px"], [27, 5, 20, 20, "opacity:.3;border-radius:3px"], [49, 5, 20, 20, "opacity:.3;border-radius:3px"], [8, 8, 4, 4], [30, 8, 4, 4], [52, 8, 4, 4], [8, 15, 14, 2, "opacity:.7"], [30, 15, 14, 2, "opacity:.7"], [52, 15, 14, 2, "opacity:.7"]]), fait: () => ({ sorte: "section",
    h: 540, hm: 1080, alias: "Témoignages",
    objets: [
      mdTexte("Ils en parlent", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre"),
      ["blocs", { items: [1, 2, 3].map(i => ({ t: "“", texte: "<em>Un avis sincère, en deux ou trois phrases, qui dit ce que la personne a vécu.</em><br><br><b>Prénom N.</b>" })), cols: 3, colsm: 1, gap: 24, pad: 30, rayon: 18, fond: "#9781ff1f", tt: 64, tc: LAVANDE, al: "left" }, secC(-520, 180, 1040), secC(-165, 130, 330), texteSec(), null],
    ] }) },
  { id: "sec-questions", nom: "Questions fréquentes", mots: "faq questions réponses accordéon aide", mini: ps([[5, 6, 20, 4], [5, 12, 16, 4], [34, 5, 36, 1, "opacity:.5"], [34, 8, 26, 2], [34, 13, 36, 1, "opacity:.5"], [34, 16, 22, 2], [34, 21, 36, 1, "opacity:.5"], [34, 24, 28, 2]]), fait: () => ({ sorte: "section",
    h: 520, hm: 720, alias: "Questions fréquentes",
    objets: [
      mdSurtitre("Questions", secC(-520, 100, 340), secC(-165, 50, 330)),
      mdTexte("Vos questions,<br>nos réponses", secC(-520, 135, 400), secC(-165, 80, 330), "t2", {}, "Titre"),
      mdTexte("Une autre question ? <a href=\"#\">Écrivez-nous.</a>", secC(-520, 290, 340), secC(-165, 640, 330), "t5", {}, "Texte"),
      ["accordeon", { items: ["Comment cela se passe-t-il ?", "Combien de temps faut-il ?", "Quel est le prix ?", "Peut-on venir à plusieurs ?"].map((t, i) => ({ t, texte: "Une réponse courte et claire, en deux ou trois lignes.", ouvert: !i })), signe: "plus", traits: true, un: true, gap: 0, py: 20, tt: 20, sc: LAVANDE }, secC(-60, 100, 580), secC(-165, 200, 330), texteSec(), null],
    ] }) },
  { id: "sec-onglets-infos", nom: "Onglets d'informations", mots: "onglets infos pratiques horaires accès tarifs", mini: ps([[14, 5, 14, 5, "border-radius:3px"], [30, 5, 14, 5, "border-radius:3px;opacity:.4"], [46, 5, 14, 5, "border-radius:3px;opacity:.4"], [14, 15, 46, 2, "opacity:.7"], [14, 20, 36, 2, "opacity:.7"]]), fait: () => ({ sorte: "section",
    h: 420, hm: 380, alias: "Onglets",
    objets: [
      mdTexte("Infos pratiques", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre"),
      ["onglets", { items: [["Horaires", "Du mardi au samedi, de 10 h à 18 h.<br>Le dimanche sur rendez-vous."], ["Accès", "Adresse, transports en commun les plus proches, parking."], ["Tarifs", "Plein tarif, tarif réduit, gratuit pour les moins de 12 ans."]].map(([t, texte]) => ({ t, texte })), al: "c", gap: 8, px: 22, py: 10, rayon: 30, af: LAVANDE, ac: NUIT, cp: 30, ct: 18 }, secC(-400, 180, 800), secC(-165, 130, 330), texteSec(), null],
    ] }) },

  /* ---------- proposer, annoncer ---------- */
  { id: "sec-tarifs", nom: "Tarifs", mots: "prix tarifs formules abonnement offres cartes", mini: ps([[5, 6, 19, 22, "background:none;border:1px solid #9781ff;border-radius:3px"], [27, 3, 20, 26, "border-radius:3px"], [50, 6, 19, 22, "background:none;border:1px solid #9781ff;border-radius:3px"], [9, 12, 10, 4], [54, 12, 10, 4]]), fait: () => {
    const F = [["Découverte", "20", ["Une séance", "Accès libre", "Sans engagement"]], ["Régulier", "60", ["Quatre séances", "Accès libre", "Suivi personnel"]], ["Complet", "150", ["Dix séances", "Accès libre", "Suivi personnel"]]];
    const o = [mdTexte("Nos formules", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", { align: "center" }, "Titre")];
    F.forEach(([nom, prix, l], i) => {
      const fort = i === 1, xd = -510 + i * 350, ym = 130 + i * 440, tc = fort ? NUIT : undefined;
      o.push(mdForme(secC(xd, fort ? 165 : 180, 320, { h: fort ? 440 : 410 }), secC(-165, ym, 330, { h: 400 }), fort ? { bg: LAVANDE, rayon: 20 } : { bd: { e: 2, c: "#9781ff66" }, rayon: 20 }, "Carte " + (i + 1)));
      if (fort) o.push(mdTexte("Le plus choisi", secC(xd + 95, 185, 130, { fs: 12 }), secC(-70, ym + 18, 140, { fs: 11 }), "t5", { align: "center", maj: "uppercase", ls: 2, gras: "700", color: NUIT, bg: "#ffffff", rayon: 20 }, "Étiquette"));
      o.push(mdTexte(nom, secC(xd + 30, 225, 260), secC(-135, ym + 50, 270), "t3", { color: tc }, "Formule " + (i + 1)));
      o.push(mdTexte(prix + " <small style=\"font-size:.35em\">€</small>", secC(xd + 30, 270, 260, { fs: 64, lh: 1.1 }), secC(-135, ym + 90, 270, { fs: 54, lh: 1.1 }), "t1", { color: tc }, "Prix " + (i + 1)));
      o.push(mdTexte(l.map(x => "✓ " + x).join("<br>"), secC(xd + 30, 365, 260), secC(-135, ym + 175, 270), "t5", { color: tc }, "Contenu " + (i + 1)));
      o.push(mdBouton("Choisir", secC(xd + 30, fort ? 515 : 500, 260, { h: 52 }), secC(-135, ym + 315, 270, { h: 50 }), fort ? { bg: NUIT, color: BLANC, gras: "600", rayon: 40 } : BT_CONTOUR(LAVANDE)));
    });
    return { sorte: "section", h: 680, hm: 1480, alias: "Tarifs", objets: o };
  } },
  { id: "sec-agenda", nom: "Agenda", mots: "dates événements agenda calendrier programme réserver liste", mini: ps([[5, 4, 64, 1, "opacity:.5"], [5, 7, 6, 5], [15, 8, 30, 2], [56, 7, 13, 4, "background:none;border:1px solid #9781ff"], [5, 15, 64, 1, "opacity:.5"], [5, 18, 6, 5], [15, 19, 26, 2], [56, 18, 13, 4, "background:none;border:1px solid #9781ff"], [5, 26, 64, 1, "opacity:.5"]]), fait: () => {
    const L = [["12", "MARS", "Titre de l'événement", "Lieu · 20 h"], ["28", "MARS", "Un autre rendez-vous", "Lieu · 19 h 30"], ["09", "AVR.", "Encore une date", "Lieu · 18 h"]];
    const o = [mdTexte("Prochaines dates", secC(-520, 80, 1040), secC(-165, 50, 330), "t2", {}, "Titre")];
    L.forEach(([j, m, t, lieu], i) => {
      const yd = 180 + i * 120, ym = 130 + i * 150;
      o.push(mdLigne(secC(-520, yd - 10, 1040, { h: 20 }), secC(-165, ym - 10, 330, { h: 20 }), { couleur: "#9781ff55", ep: 1 }, "Trait " + (i + 1)));
      o.push(mdTexte(j, secC(-520, yd + 18, 90, { fs: 52, lh: 1 }), secC(-165, ym + 20, 70, { fs: 40, lh: 1 }), "t1", { color: LAVANDE }, "Jour " + (i + 1)));
      o.push(mdTexte(m, secC(-520, yd + 74, 90, { fs: 13 }), secC(-165, ym + 64, 70, { fs: 12 }), "t5", { maj: "uppercase", ls: 3 }, "Mois " + (i + 1)));
      o.push(mdTexte(t, secC(-390, yd + 22, 520), secC(-85, ym + 20, 250), "t3", {}, "Événement " + (i + 1)));
      o.push(mdTexte(lieu, secC(-390, yd + 62, 520), secC(-85, ym + 54, 250), "t5", {}, "Lieu " + (i + 1)));
      o.push(mdBouton("Réserver", secC(340, yd + 28, 180, { h: 48 }), secC(-85, ym + 88, 160, { h: 42 }), BT_CONTOUR(LAVANDE)));
    });
    o.push(mdLigne(secC(-520, 530, 1040, { h: 20 }), secC(-165, 570, 330, { h: 20 }), { couleur: "#9781ff55", ep: 1 }, "Trait 4"));
    return { sorte: "section", h: 620, hm: 640, alias: "Agenda", objets: o };
  } },
  { id: "sec-appel", nom: "Appel à l'action", mots: "cta bande couleur bouton inscription rejoindre", mini: ps([[0, 4, 74, 22, "opacity:.9;clip-path:polygon(0 15%,100% 0,100% 85%,0 100%)"], [6, 11, 30, 4, "background:#0b0a10"], [52, 11, 16, 6, "background:#0b0a10;border-radius:3px"]]), fait: () => ({ sorte: "section",
    h: 360, hm: 400, alias: "Appel à l'action", c: { bg: LAVANDE }, bords: { haut: { type: "penche", inc: 30 }, bas: { type: "penche", inc: -30 } },
    objets: [
      mdTexte("Envie de nous rejoindre ?", secC(-520, 120, 640), secC(-165, 80, 330), "t2", { color: NUIT }, "Titre"),
      mdTexte("Une phrase pour dire ce qui se passe quand on clique.", secC(-520, 190, 600), secC(-165, 190, 330), "t4", { color: NUIT }, "Texte"),
      mdBouton("C'est parti", secC(300, 150, 220, { h: 60 }), secC(-165, 280, 220, { h: 56 }), { bg: NUIT, color: BLANC, gras: "600", rayon: 40 }),
    ] }) },
  { id: "sec-infolettre", nom: "Infolettre", mots: "newsletter inscription e-mail lettre d'information abonnement", mini: ps([[8, 2, 58, 26, "opacity:.25;border-radius:4px"], [22, 6, 30, 4], [18, 13, 38, 2, "opacity:.7"], [16, 19, 28, 5, "background:none;border:1px solid #9781ff;border-radius:3px"], [45, 19, 13, 5, "border-radius:3px"]]), fait: () => {
    const mail = mailDuSite();
    return { sorte: "section", h: 460, hm: 440, alias: "Infolettre",
      objets: [
        mdForme(secC(-460, 60, 920, { h: 340 }), secC(-180, 30, 360, { h: 370 }), { bg: "#9781ff1f", rayon: 28 }, "Fond"),
        mdTexte("Restons en contact", secC(-400, 110, 800), secC(-150, 70, 300), "t2", { align: "center" }, "Titre"),
        mdTexte("Une lettre de temps en temps, avec les nouvelles et les prochaines dates. Jamais plus.", secC(-300, 180, 600), secC(-150, 130, 300), "t5", { align: "center" }, "Texte"),
        ["formulaire", { champs: [{ l: "", ph: "Votre adresse e-mail", type: "email", req: true }], mail, objet: "Inscription à l'infolettre", bouton: "Je m'inscris", merci: "Merci, c'est noté !", cols: 1, gap: 12, bal: "e", br: 40, cr: 40 }, secC(-220, 270, 440), secC(-150, 250, 300), texteSec(), null],
      ] };
  } },
  { id: "sec-rebours", nom: "Compte à rebours", mots: "compte à rebours date événement lancement bientôt ouverture", mini: ps([[17, 3, 40, 4], [10, 11, 12, 11, "opacity:.4;border-radius:2px"], [24, 11, 12, 11, "opacity:.4;border-radius:2px"], [38, 11, 12, 11, "opacity:.4;border-radius:2px"], [52, 11, 12, 11, "opacity:.4;border-radius:2px"], [29, 25, 16, 4, "border-radius:3px"]]), fait: () => ({ sorte: "section",
    h: 500, hm: 420, alias: "Compte à rebours",
    objets: [
      mdSurtitre("Bientôt", secC(-300, 90, 600), secC(-165, 60, 330), { align: "center" }),
      mdTexte("Le grand jour approche", secC(-500, 125, 1000), secC(-165, 90, 330), "t2", { align: "center" }, "Titre"),
      ["rebours", { date: dansUnMois(), gap: 18, gapm: 6, ct: 64, ctm: 28, cc: BLANC, cf: "#9781ff26", cp: 12, rayon: 16, lm: "none", lc: LAVANDE, sep: "", fin: "texte", finTexte: "C'est aujourd'hui !" }, secC(-360, 230, 720), secC(-165, 210, 330), texteSec(), null],
      mdBouton("Réserver sa place", secC(-120, 400, 240, { h: 54 }), secC(-120, 320, 240, { h: 52 }), Object.assign(BT_PLEIN(), { rayon: 40 })),
    ] }) },

  /* ---------- images ---------- */
  { id: "sec-diaporama", nom: "Diaporama", mots: "diaporama carrousel slider photos images vignettes", photos: "plusieurs", mini: ps([[12, 2, 50, 19, "opacity:.85"], [14, 23, 9, 6, "opacity:.6"], [25, 23, 9, 6, "opacity:.6"], [36, 23, 9, 6, "opacity:.6"], [47, 23, 9, 6, "opacity:.6"], [5, 10, 4, 4, "border-radius:50%"], [65, 10, 4, 4, "border-radius:50%"]]), fait: srcs => ({ sorte: "section",
    h: 760, hm: 480, alias: "Diaporama",
    objets: [
      mdTexte("En images", secC(-520, 70, 1040), secC(-165, 44, 330), "t2", { align: "center" }, "Titre"),
      ["galerie", { items: srcs.map(src => ({ src })), mode: "diapo", effet: "fondu", vig: "b", vigt: 64, fit: "cover", clic: "agrandir", duree: 5 }, secC(-460, 160, 920, { h: 540 }), secC(-165, 110, 330, { h: 300 }), {}, null],
    ] }) },
  { id: "sec-bande-photos", nom: "Bande de photos", mots: "bande photos défilement galerie horizontale images", photos: "plusieurs", mini: ps([[-4, 8, 18, 16, "opacity:.85"], [16, 8, 18, 16, "opacity:.85"], [36, 8, 18, 16, "opacity:.85"], [56, 8, 18, 16, "opacity:.85"], [27, 3, 20, 2, "opacity:.6"]]), fait: srcs => ({ sorte: "section",
    h: 420, hm: 340, alias: "Bande de photos",
    objets: [
      mdSurtitre("Galerie", secC(-520, 60, 1040), secC(-165, 40, 330), { align: "center" }),
      ["galerie", { items: srcs.map(src => ({ src })), mode: "bande", vis: 4, vism: 1, gap: 12, fit: "cover", clic: "agrandir", survol: "zoom", points: false }, secE(110, { h: 260 }), secEm(80, { h: 220 }), {}, null],
    ] }) },
  { id: "sec-partenaires", nom: "Partenaires", mots: "logos partenaires soutiens mécènes sponsors", photos: "plusieurs", mini: ps([[22, 4, 30, 2, "opacity:.6"], [6, 12, 14, 8, "opacity:.45;border-radius:2px"], [23, 12, 14, 8, "opacity:.45;border-radius:2px"], [40, 12, 14, 8, "opacity:.45;border-radius:2px"], [57, 12, 14, 8, "opacity:.45;border-radius:2px"]]), fait: srcs => {
    const n = srcs.length, cols = Math.min(6, Math.max(3, n)), rangs = Math.ceil(n / cols), rm = Math.ceil(n / 3);
    return { sorte: "section", h: 160 + rangs * 120 + 60, hm: 110 + rm * 80 + 40, alias: "Partenaires",
      objets: [
        mdSurtitre("Avec le soutien de", secC(-520, 70, 1040), secC(-165, 40, 330), { align: "center" }),
        ["galerie", { items: srcs.map(src => ({ src })), mode: "grille", cols, colsm: 3, gap: 30, ratio: "3/2", fit: "contain" }, secC(-460, 140, 920), secC(-165, 90, 330), { fil: { gris: 100 }, op: 0.8 }, null],
      ] };
  } },

  /* ---------- en-têtes, contact, pieds de page ---------- */
  { id: "sec-contact-centre", nom: "Contact centré", mots: "contact écrire e-mail adresse réseaux grand lien", mini: ps([[22, 3, 30, 6], [17, 12, 40, 3, "opacity:.85"], [24, 18, 26, 2, "opacity:.6"], [26, 23, 5, 5, "border-radius:50%;background:none;border:1px solid #9781ff"], [35, 23, 5, 5, "border-radius:50%;background:none;border:1px solid #9781ff"], [44, 23, 5, 5, "border-radius:50%;background:none;border:1px solid #9781ff"]]), fait: () => {
    const mail = mailDuSite() || "bonjour@exemple.com";
    return { sorte: "section", h: 480, hm: 430, alias: "Contact centré",
      objets: [
        mdSurtitre("Contact", secC(-300, 100, 600), secC(-165, 60, 330), { align: "center" }),
        mdTexte("Parlons-en", secC(-500, 135, 1000), secC(-165, 90, 330), "t1", { align: "center" }, "Titre"),
        mdTexte(`<a href="mailto:${esc(mail)}">${esc(mail)}</a>`, secC(-400, 260, 800), secC(-165, 180, 330), "t3", { align: "center", color: LAVANDE }, "Adresse"),
        mdTexte("Rue et numéro · Code postal Ville", secC(-300, 315, 600), secC(-165, 240, 330), "t5", { align: "center" }, "Adresse postale"),
        ["reseaux", { items: reseauxDuSite(), taille: 44, gap: 12, al: "c", bc: LAVANDE, be: 2, couleur: LAVANDE, fond: "transparent" }, secC(-200, 370, 400), secC(-165, 320, 330), {}, null],
      ] };
  } },
]);

/* Les en-têtes et les pieds de page ont leur famille (modeles-entetes.js, qui les range en groupes). */
ajouteModeles("En-têtes et pieds de page", [
  { id: "sec-entete-centre", nom: "En-tête centré", mots: "header menu logo centré haut", mini: ps([[25, 3, 24, 5], [5, 11, 64, 1, "opacity:.5"], [17, 15, 8, 2], [29, 15, 8, 2], [41, 15, 8, 2], [53, 15, 8, 2]]), fait: () => {
    const items = menuDuSite(), lignes = Math.max(1, Math.ceil(largeurMenu(items, 12, 34) / 1000));      // en majuscules espacées, 15 px : environ 12 px par lettre
    return { sorte: "section", h: 150 + 30 * (lignes - 1), hm: 70, alias: "En-tête", partout: true, place: "haut",
    objets: [
      mdTexte("Nom du site", secC(-300, 30, 600), secG(18, -15, 230, { accy: "m", lh: 1.4 }), "t2", { align: "center" }, "Nom du site"),
      mdLigne(secC(-520, 92, 1040, { h: 20 }), secC(-165, 60, 330, { h: 2 }), { couleur: "#9781ff44", ep: 1 }, "Trait"),
      ["menu", { items, sens: "h", gap: 34, trait: true, burger: "m", al: "c" }, secC(-520, 112, 1040, { fs: 15, lh: 1.3 }), secD(12, -24, 56, { accy: "m", fs: 17, lh: 1.3 }), { color: coulTexte(), maj: "uppercase", ls: 2 }, null],
    ] };
  } },
  { id: "sec-entete-bouton", nom: "En-tête avec bouton", mots: "header menu logo bouton réserver haut", mini: ps([[4, 6, 14, 4], [30, 7, 7, 2], [39, 7, 7, 2], [48, 7, 7, 2], [58, 5, 13, 6, "border-radius:3px"], [0, 15, 74, 1, "opacity:.5"]]), fait: () => {
    const items = menuDuSite(), long = largeurMenu(items, 9, 26) > 640;      // trop de pages pour une ligne : le bouton ☰ aussi sur ordinateur
    return { sorte: "section", h: 90, hm: 70, alias: "En-tête", partout: true, place: "haut",
    objets: [
      mdTexte("Nom du site", secG(40, -19, 300, { accy: "m", lh: 1.4 }), secG(18, -15, 200, { accy: "m", lh: 1.4 }), "t3", {}, "Nom du site"),
      ["menu", { items, sens: "h", gap: 26, burger: long ? "toujours" : "m", al: "d" }, long ? secD(240, -24, 56, { accy: "m", fs: 17, lh: 1.3 }) : secD(240, -17, 680, { accy: "m", fs: 16, lh: 1.3 }), secD(12, -24, 56, { accy: "m", fs: 17, lh: 1.3 }), { color: coulTexte() }, null],
      mdBouton("Réserver", secD(40, -23, 170, { accy: "m", h: 46 }), secD(80, -20, 110, { accy: "m", h: 40, fs: 14 }), Object.assign(BT_PLEIN(), { rayon: 40 })),
    ] };
  } },
  { id: "sec-pied-colonnes", nom: "Pied de page en colonnes", mots: "footer bas colonnes liens contact réseaux mentions", mini: ps([[0, 0, 74, 30, "opacity:.12"], [5, 5, 16, 4], [5, 12, 18, 2, "opacity:.6"], [30, 5, 10, 2, "opacity:.8"], [30, 9, 12, 2, "opacity:.5"], [30, 13, 10, 2, "opacity:.5"], [52, 5, 12, 2, "opacity:.8"], [52, 10, 4, 4, "border-radius:50%"], [58, 10, 4, 4, "border-radius:50%"], [5, 22, 64, 1, "opacity:.5"], [5, 25, 24, 2, "opacity:.5"]]), fait: () => {
    const mail = mailDuSite() || "bonjour@exemple.com", items = reseauxDuSite(), liens = menuDuSite().map(x => ({ l: x.l, href: x.href }));
    const hm_ = liens.length * 44, dd = Math.max(0, 95 + hm_ + 24 - 262), dm = Math.max(0, hm_ - 150);      // un long plan du site pousse le bas du pied de page (44 px par lien : certains gabarits espacent leurs menus)
    return { sorte: "section", h: 340 + dd, hm: 700 + dm, alias: "Pied de page", partout: true, place: "bas", c: { bg: "#9781ff14" },
      objets: [
        mdTexte("Nom du site", secC(-520, 60, 360), secC(-165, 50, 330), "t3", {}, "Nom du site"),
        mdTexte("Une phrase pour dire qui vous êtes, en une ligne ou deux.", secC(-520, 105, 320), secC(-165, 95, 330), "t5", {}, "Phrase"),
        mdSurtitre("Plan du site", secC(-100, 62, 220), secC(-165, 190, 330)),
        ["menu", { items: liens, sens: "v", gapv: 8, al: "g" }, secC(-100, 95, 220, { fs: 16, lh: 1.5 }), secC(-165, 222, 330, { fs: 16, lh: 1.5 }), {}, null],
        mdSurtitre("Nous écrire", secC(240, 62, 280), secC(-165, 400 + dm, 330)),
        mdTexte(`<a href="mailto:${esc(mail)}">${esc(mail)}</a><br>Rue et numéro<br>Code postal Ville`, secC(240, 95, 280), secC(-165, 432 + dm, 330), "t5", {}, "Contact"),
        ["reseaux", { items, taille: 38, gap: 10, fond: LAVANDE, couleur: NUIT }, secC(240, 205, 280), secC(-165, 540 + dm, 330), {}, null],
        mdLigne(secC(-520, 262 + dd, 1040, { h: 20 }), secC(-165, 610 + dm, 330, { h: 20 }), { couleur: "#9781ff44", ep: 1 }, "Trait"),
        mdTexte("© " + new Date().getFullYear() + " Nom du site · Mentions légales", secC(-520, 290 + dd, 700, { fs: 13 }), secC(-165, 640 + dm, 330, { fs: 12 }), "t5", { op: 0.7 }, "Mention"),
      ] };
  } },
]);

/* De quoi décrire une section en peu de mots : modeles-sections-*.js s'en servent. Une place : C (depuis le milieu), G (le bord gauche), D (le bord droit),
   E et Em (d'un bord à l'autre, ordinateur et téléphone), M(y) (la colonne de 330 px du téléphone) ; y peut se dire d'après l'objet d'avant ("+24", voir lisibles.js).
   Une place qui porte fb: ["rideau", { n: 5 }] prend cette forme de la banque (formes-banque.js). */
const MSX = (() => {
  const C = (x, y, w, p) => secC(x, y, w, p), M = (y, p) => secC(-165, y, 330, p);
  const F = (fb, d, m, c, nom) => { const met = p => p && (p.fb || p.forme || p.hide) ? p : p && Object.assign(p, fb ? Array.isArray(fb) ? { fb } : FORMES[fb] ? { forme: fb } : { fb: [fb] } : {}); return ["forme", {}, met(d), met(m), c || {}, nom || "Forme"]; };
  const I = (src, d, m, c, nom) => ["image", { src }, d, m, c || {}, nom || "Image"];
  const SUIT = /^(galerie|accordeon|onglets|blocs|tableau|formulaire|cp-annote)$/;      // leur section suit leur hauteur (hauteurs.js)
  const X = (type, data, d, m, c, nom) => [type, SUIT.test(type) && hautAuto({ type, data }) ? Object.assign({ suit: true }, data) : data, d, m, c || {}, nom || null];
  const pol = n => `"${n}"`;
  const CACHE = { hide: true }, cache = (x, y, w, p) => Object.assign({ hide: true }, secC(x || -165, y || 0, w || 330, p));
  const entre = (t, plus) => ({ an: { e: Object.assign({ t }, plus) } }), sansfin = (t, plus) => ({ an: { b: Object.assign({ t }, plus) } }), defile = plus => ({ an: { s: plus } }), lettres = l => ({ an: { l } });
  const c = (...l) => { const r = {}; l.forEach(x => { for (const k in x) r[k] = k === "an" && r.an ? Object.assign({}, r.an, x.an) : x[k]; }); return r; };      // des allures ensemble, leurs animations comprises
  function section(id, nom, mots, f, plus) {
    return Object.assign({ id: "sec-" + id, nom, mots, fait: () => { const r = f(); mbPolicesDe(r.objets.flatMap(o => [o[4] || {}].concat(o[0] === "formulaire" ? FormuModeles.polices(o[1]).map(n => ({ font: `"${n}"` })) : []))); return Object.assign({ sorte: "section", alias: nom }, r); } }, plus);
  }
  const insec = h => String(h).replace(/ (?=[:;?!»](?:[ <.,)]|$))/g, "\u00a0").replace(/« /g, "«\u00a0").replace(/(\d) (?=(?:m|h|km|Mo|A|ans|CHF|min|minutes|kg|%)(?![\wà-ÿ]))/g, "$1\u00a0");      // « 8 m », « Quoi ? » : jamais coupés en bout de ligne
  const T = (h, ...r) => mdTexte(insec(h), ...r);
  return { C, M, G: secG, D: secD, E: secE, Em: secEm, T, S: mdSurtitre, B: mdBouton, F, I, L: mdLigne, X, pol, CACHE, cache, entre, sansfin, defile, lettres, c, section, insec };
})();
