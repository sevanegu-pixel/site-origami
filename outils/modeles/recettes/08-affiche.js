/* Grande affiche : un théâtre, une salle. L'affiche suisse : noir, blanc, rouge, lettres énormes coupées par le bord, tout penche du même angle. Pas une image : que des formes. */
recette("affiche", K => {
  const { C, M, G, D, E, Em, T, B, F, L, X, c, entre, sansfin, lettres, CACHE, st, menu } = K, P = -12;
  const k = K.couleurs([["c1", "Blanc", "#ffffff"], ["c2", "Noir", "#0a0a0a"], ["c3", "Rouge", "#ff2a1a"], ["c4", "Papier", "#f1ede4"], ["c5", "Bleu", "#0b3bff"]]);
  const AB = '"Archivo Black",sans-serif', AR = '"Archivo",sans-serif', N = { color: k.c2 }, W = { color: k.c1 }, R = { color: k.c3 }, mil = { align: "center" };
  const bt = (bg, co, plus) => Object.assign({ bg, color: co, gras: "800", font: AR, rayon: 0, sv: { bg: co, color: bg, duree: 120 } }, plus);
  const MENU = [["Saison", "saison.html"], ["À l'affiche", "affiche.html"], ["Le lieu", "lieu.html"], ["Pratique", "pratique.html"]];
  const regle = (y, my, co, h) => F("", C(-600, y, 1200, { h: h || 4 }), my == null ? CACHE : M(my, { h: h || 4 }), { bg: co || k.c2 }, "Filet");
  const net = (t, d, m, plus, nom) => T(t, d, m, "t1", c({ blanc: "nowrap" }, plus), nom || "Lettres géantes");
  /* Une petite affiche faite de formes : fond, et un motif parmi cinq */
  const affiche = (n, t, s, x, y, w, h, mx, my, mw, mh, lien) => {
    const z = mw / w, q = (fb, a, b, l, e, co, plus, nom, m) => F(fb, C(x + a, y + b, l, Object.assign({ h: e }, plus)), C(Math.round(mx + a * z), Math.round(my + b * z), Math.round(l * z), Object.assign({ h: Math.round(e * z) }, plus)), c({ bg: co }, m), nom || "Motif"), F0 = [k.c3, k.c2, k.c4, k.c5, k.c1][n % 5], clair = n % 5 > 1 && n % 5 !== 3, co = clair ? k.c2 : k.c1;
    const mot = [
      () => [q("ellipse", w * .18, h * .2, w * .64, w * .64, k.c1), q("", w * .47, h * .06, w * .06, h * .68, k.c2, { rot: 30 })],
      () => [0, 1, 2, 3, 4].map(i => q("", w * .1, h * (.1 + i * .115), w * (.8 - i * .13), h * .065, i === 2 ? k.c3 : k.c1)),
      () => [q("triangle", w * .1, h * .16, w * .8, h * .5, k.c3), q("ellipse", w * .36, h * .36, w * .28, w * .28, k.c2)],
      () => [q(["quart", {}], w * .08, h * .1, w * .42, w * .42, k.c1), q(["quart", {}], w * .5, h * .1, w * .42, w * .42, k.c3, { rot: 90 }), q(["quart", {}], w * .5, h * .1 + w * .42, w * .42, w * .42, k.c1, { rot: 180 }), q(["quart", {}], w * .08, h * .1 + w * .42, w * .42, w * .42, k.c2, { rot: 270 })],
      () => [q(["damier", { c: 4, k: 4 }], w * .1, h * .1, w * .8, w * .8, k.c2), q("ellipse", w * .3, h * .1 + w * .2, w * .4, w * .4, k.c3)],
    ][n % 5]();
    return [F("", C(x, y, w, { h }), C(mx, my, mw, { h: mh }), c({ bg: F0 }, n % 5 === 4 ? { bd: { e: 4, c: k.c2 } } : {}), "Affiche " + (n + 1)), ...mot,
      T(t, C(x + w * .08, y + h * .78, w * .84, { fs: Math.round(w * .1), lh: 1 }), C(Math.round(mx + mw * .08), Math.round(my + mh * .78), Math.round(mw * .84), { fs: Math.round(mw * .1), lh: 1 }), "t2", { color: co }, "Titre d'affiche " + (n + 1)), T(s, C(x + w * .08, y + h * .915, w * .84, { fs: 15, lh: 1.2 }), C(Math.round(mx + mw * .08), Math.round(my + mh * .91), Math.round(mw * .84), { fs: 13, lh: 1.2 }), "t3", { color: co }, "Dates " + (n + 1))];
  };
  const SAISON = [["12 — 15 sept.", "Les Grands Fonds", "Danse"], ["3 — 5 oct.", "Mille kilos", "Cirque"], ["17 oct.", "Presque rien", "Musique"], ["7 — 10 nov.", "La Ville d'à côté", "Théâtre"], ["28 nov.", "Oui mais non", "Théâtre"], ["9 — 12 janv.", "Le Poids des portes", "Danse"], ["6 févr.", "Bruit blanc", "Musique"], ["3 — 8 mars", "Tout droit", "Cirque"]];
  const ligne = (i, y, my, [d, t, g]) => [regle(y, my, k.c2), B(t, "affiche.html", C(-600, y + 4, 1200, { h: 124, fs: 74, lh: 1.1, pl: 300 }), M(my + 4, { h: 104, fs: 29, lh: 1.05, pt: 34, pl: 0 }), { bg: "#ffffff00", color: k.c2, font: AB, align: "left", rayon: 0, ls: -2, sv: { bg: k.c3, color: k.c1, dx: 0, duree: 120 } }, "Spectacle " + (i + 1)), T(d, C(-600, y + 26, 260, { fs: 22 }), C(-165, my + 14, 180, { fs: 15 }), "t3", N, "Date " + (i + 1)), T(g, C(-600, y + 56, 260, { fs: 17, lh: 1.5 }), C(40, my + 14, 117, { fs: 15, lh: 1.4 }), "t5", c(N, { align: "left" }), "Genre " + (i + 1))];
  return {
    nom: "Grande affiche", pour: "Théâtre, salle, centre culturel",
    idee: "Le site est une affiche suisse : rouge, noir, blanc, des lettres si grandes que le bord les coupe, et tout penche du même angle. Aucune photo : que des formes à changer.",
    theme: { polices: ["Archivo Black", "Archivo"], couleurs: k.liste, textes: [st("t1", "Grand titre", AB, 132, 60, 400, .9, { ls: -4, lsm: -1.5 }), st("t2", "Titre", AB, 62, 36, 400, 1, { ls: -1.5, lsm: -.5 }), st("t3", "Étiquette", AR, 18, 15, 800, 1.3), st("t4", "Chapô", AR, 30, 22, 600, 1.25), st("t5", "Paragraphe", AR, 19, 17, 400, 1.5)] },
    passage: { t: "bandes", cs: ["#ff2a1a", "#0a0a0a", "#ffffff"], n: 5 },
    fond: () => ({ bg: k.c1 }),
    entete: () => ({ alias: "En-tête", partout: true, place: "haut", h: 84, hm: 68, c: { bg: k.c1 }, objets: [
      F("", G(0, 0, 84, { h: 84 }), G(0, 0, 68, { h: 68 }), { bg: k.c3 }, "Carré"), T('<a href="index.html" style="color:inherit;text-decoration:none">9</a>', G(0, 10, 84, { fs: 58, lh: 1.1 }), G(0, 9, 68, { fs: 46, lh: 1.1 }), "t1", c(W, mil), "Chiffre"),
      T("Hangar", G(100, -15, 200, { accy: "m", fs: 24, lh: 1.25 }), G(82, -13, 180, { accy: "m", fs: 20, lh: 1.3 }), "t2", N, "Nom du lieu"),
      X("menu", menu(MENU, { gap: 36, ef: "barre", ec: k.c3, ee: 5, bt: 46, volet: "ecran", vt: 44, vf: k.c3, vc: k.c1, bf: k.c2, bc: k.c1, br: 0 }), D(32, -14, 720, { accy: "m", fs: 18 }), D(12, -23, 46, { accy: "m", fs: 17 }), c(N, { gras: "800", font: AR }), "Menu"),
    ] }),
    pied: () => ({ alias: "Pied de page", partout: true, place: "bas", h: 560, hm: 470, c: { bg: k.c3, dep: "hidden" }, objets: [
      T("Quai des Forges 9<br>1000 Ville", C(-600, 70, 360), M(50), "t4", W, "Adresse"), T("Billetterie du mardi au samedi, de 14 h à 18 h<br><b>billets@exemple.ch</b>", C(-180, 72, 440), M(130), "t5", W, "Billetterie"), X("reseaux", K.reseaux(["instagram", "facebook", "mail"], { fond: k.c2, couleur: k.c1, taille: 50, forme: "carre", al: "d" }), C(380, 72, 220), C(-165, 216, 330), {}, "Réseaux"),
      net("Hangar 9", C(-650, 232, 1320, { fs: 262, lh: 1, rot: -3 }), C(-186, 330, 400, { fs: 82, lh: 1, rot: -3 }), c({ color: k.c2 }, sansfin("balance", { amp: .6, dur: 7 })), "Nom géant"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Le chiffre de la saison, énorme et de travers, la liste des spectacles en très grand, trois affiches, l'abonnement.", sections: () => [
        { alias: "L'affiche de la saison", h: 860, hm: 720, c: { bg: k.c1, dep: "hidden" }, objets: [
          F("", C(-900, 560, 1900, { h: 420, rot: P }), C(-320, 500, 680, { h: 330, rot: P }), { bg: k.c2 }, "Bande noire"),
          net("27", C(-290, -10, 940, { fs: 780, lh: .8, rot: P }), C(-150, 170, 360, { fs: 310, lh: .8, rot: P }), c(R, { ls: -28 }, entre("bascule", { dur: .9 })), "27"),
          net("Saison", C(-640, 606, 700, { fs: 170, rot: P }), C(-205, 560, 360, { fs: 84, rot: P }), c(W, entre("versDroite", { del: .2, dx: -300 })), "Saison"),
          T("Théâtre<br>Danse<br>Cirque<br>Musique", C(-600, 60, 300, { fs: 40, lh: 1.08 }), M(34, { fs: 25, lh: 1.1 }), "t2", N, "Genres"), T("Du 12 septembre<br>au 27 juin", C(-600, 262, 300, { fs: 22 }), M(150, { fs: 17 }), "t3", R, "Période"),
          B("Toute la saison", "saison.html", C(330, 748, 260, { h: 68, fs: 21 }), C(-15, 640, 180, { h: 54, fs: 17 }), bt(k.c3, k.c1)),
        ] },
        { alias: "Bientôt", h: 0, hb: 80, hm: 0, hbm: 60, c: { bg: k.c4 }, objets: [
          T("Bientôt", C(-600, 90, 700, { fs: 110 }), M(60), "t1", N, "Titre"), ...SAISON.slice(0, 4).flatMap((s, i) => ligne(i, 240 + i * 132, 150 + i * 112, s)), regle(768, 598), B("Les huit spectacles", "saison.html", C(-600, 810, 290, { h: 66, fs: 20 }), M(630, { h: 58 }), bt(k.c2, k.c1)),
        ] },
        { alias: "Trois affiches", h: 920, hm: 0, hbm: 60, c: { bg: k.c1, dep: "hidden" }, objets: [
          ...affiche(0, "Les Grands<br>Fonds", "12 — 15 sept.", -600, 90, 380, 560, -165, 50, 330, 486), ...affiche(1, "Mille<br>kilos", "3 — 5 oct.", -190, 190, 380, 560, -165, 560, 330, 486), ...affiche(3, "La Ville<br>d'à côté", "7 — 10 nov.", 220, 290, 380, 560, -165, 1070, 330, 486), F("", C(-10, 1556, 10, { h: 0 }), C(0, 1556, 10, { h: 1, jusqua: "Affiche 4" }), { bg: "#ffffff00" }, "Bas"),
        ] },
        { alias: "L'abonnement", h: 720, hm: 660, c: { bg: k.c2, dep: "hidden" }, objets: [
          net("3=45", C(-620, 40, 1300, { fs: 430, lh: 1, rot: P / 3 }), C(-180, 70, 400, { fs: 136, lh: 1, rot: P / 3 }), c(R, { ls: -6 }), "Trois spectacles, 45 francs"), T("Trois spectacles pour quarante-cinq francs. On choisit en septembre, on change d'avis jusqu'en juin.", C(-600, 510, 620), M(250), "t4", W, "Texte"), B("Je m'abonne", "pratique.html", C(330, 520, 270, { h: 76, fs: 23 }), M(430, { h: 62, fs: 19 }), bt(k.c1, k.c2)),
        ] },
      ] },
      { f: "saison.html", nom: "Saison", idee: "Les huit spectacles de l'année, l'un sous l'autre, en lettres énormes.", sections: () => [
        { alias: "La liste", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c1 }, objets: [
          net("Huit fois", C(-610, 60, 1200, { fs: 210, lh: 1 }), M(44, { fs: 68, lh: 1 }), N, "Grand titre"), T("Huit spectacles entre septembre et juin. Une seule salle, aucune mauvaise place, et le bar reste ouvert après.", C(-600, "+10", 760), M("+10"), "t4", R, "Chapô"),
          ...SAISON.flatMap((s, i) => ligne(i, 420 + i * 132, 270 + i * 112, s)), regle(420 + 8 * 132, 270 + 8 * 112), F("", C(0, 1480, 10, { h: 1, jusqua: "Spectacle 8" }), C(0, 1170, 10, { h: 1, jusqua: "Spectacle 8" }), { bg: "#ffffff00" }, "Bas"),
        ] },
        { alias: "Les affiches", h: 760, hm: 0, hbm: 60, c: { bg: k.c4, dep: "hidden" }, objets: [
          ...affiche(2, "Presque<br>rien", "17 oct.", -600, 90, 360, 540, -165, 50, 330, 486), ...affiche(4, "Bruit<br>blanc", "6 févr.", -180, 90, 360, 540, -165, 560, 330, 486), ...affiche(0, "Tout<br>droit", "3 — 8 mars", 240, 90, 360, 540, -165, 1070, 330, 486), F("", CACHE, C(0, 1556, 10, { h: 1, jusqua: "Affiche 1" }), { bg: "#ffffff00" }, "Bas"),
        ] },
      ] },
      { f: "affiche.html", nom: "À l'affiche", idee: "Un spectacle : son affiche en géant, le texte, la distribution, les horaires.", sections: () => [
        { alias: "Ouverture", h: 820, hm: 700, c: { bg: k.c3, dep: "hidden" }, objets: [
          F("ellipse", C(-80, 60, 760, { h: 760 }), C(-60, 180, 270, { h: 270 }), c({ bg: k.c1 }, entre("grandit")), "Disque"), F("", C(262, -120, 74, { h: 1120, rot: 30 }), C(80, 60, 30, { h: 410, rot: 30 }), c({ bg: k.c2 }, entre("tombe", { del: .3 })), "Barre"),
          T("Les<br>Grands<br>Fonds", C(-606, 90, 760, { fs: 168 }), M(40, { fs: 76 }), "t1", N, "Titre"), T("Danse, pour six interprètes et trois tonnes d'eau", C(-600, "+34", 440), M(470, { fs: 21 }), "t4", W, "Sous-titre"), B("Réserver", "pratique.html", C(-600, "+34", 220, { h: 70, fs: 21 }), M(590, { w: 190, h: 58, fs: 18 }), bt(k.c2, k.c1)),
        ] },
        { alias: "Le texte et les horaires", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c1 }, objets: [
          T("Six personnes marchent au fond d'une piscine vide. Puis l'eau arrive.", C(-600, 100, 680, { fs: 52 }), M(60, { fs: 32 }), "t2", N, "Accroche"), T("On ne saura pas qui a ouvert la vanne. Ce qui compte, c'est ce que fait un corps quand le sol devient lent : il ralentit, il s'accroche, il invente. « Les Grands Fonds » dure le temps qu'il faut pour remplir le plateau, ni plus ni moins.", C(-600, "+30", 600), M("+18"), "t5", N, "Texte"),
          F("", C(180, 104, 420, { h: 460, jusqua: "Horaires", pad: 34 }), M("+40", { h: 400, sous: "Texte", jusqua: "Horaires", pad: 28 }), { bg: k.c2 }, "Carré noir"), T("Quand", C(214, 130, 340, { fs: 46 }), C(-137, "+26", 274, { dans: "Carré noir" }), "t2", R, "Quand"),
          X("tableau", { lignes: "Je 12 sept. | 20 h 00\nVe 13 sept. | 20 h 00\nSa 14 sept. | 19 h 00\nDi 15 sept. | 17 h 00", entete: false, col1: true, traits: "h", be: 3, bc: k.c3, tc: k.c1, px: 0, py: 15 }, C(214, "+16", 352, { fs: 20, he: 260 }), C(-137, "+12", 274, { fs: 17, he: 240 }), { st: "t5", color: k.c1 }, "Horaires"),
        ] },
        { alias: "Distribution", h: 0, hb: 100, hm: 0, hbm: 70, c: { bg: k.c4 }, objets: [
          ...[["Chorégraphie", "Ines Farro"], ["Danse", "Six interprètes"], ["Eau", "Paul Brosse"], ["Lumière", "Mei Lan"]].flatMap(([a, b], i) => [regle(90 + i * 104, 60 + i * 96), T(a, C(-600, 118 + i * 104, 380, { fs: 20 }), M(74 + i * 96), "t3", R, "Rôle " + (i + 1)), T(b, C(-200, 100 + i * 104, 800, { fs: 58 }), M(98 + i * 96, { fs: 30 }), "t2", N, "Nom " + (i + 1))]), regle(506, 444),
        ] },
      ] },
      { f: "lieu.html", nom: "Le lieu", idee: "L'histoire du bâtiment, ses mesures en géant, et une grande flèche pour venir.", sections: () => [
        { alias: "Le hangar", h: 780, hm: 720, c: { bg: k.c5, dep: "hidden" }, objets: [
          net("900 m²", C(-630, 40, 1300, { fs: 330, lh: 1, rot: P / 4 }), C(-184, 60, 420, { fs: 104, lh: 1, rot: P / 4 }), W, "Surface"), F("", C(-900, 480, 1900, { h: 500, rot: P / 2 }), C(-320, 300, 680, { h: 560, rot: P / 2 }), { bg: k.c2 }, "Sol"),
          T("On y réparait des locomotives. On y répare autre chose.", C(-600, 500, 620, { fs: 48 }), M(330, { fs: 30 }), "t2", W, "Accroche"), T("Le Hangar 9 a été bâti en 1911 et sauvé de justesse en 1994. Les rails sont restés au sol : on joue dessus.", C(120, 530, 460), M(520), "t5", W, "Texte"),
        ] },
        { alias: "Les mesures", h: 560, hm: 0, hbm: 70, c: { bg: k.c1 }, objets: [
          ...[["22", "mètres d'ouverture"], ["14", "mètres de haut"], ["380", "places, toutes au même prix"]].flatMap(([n, t], i) => [net(n, C(-600 + i * 410, 90, 400, { fs: 210, lh: 1 }), M(i ? "+30" : 50, { fs: 130, lh: 1, sous: "Mot " + i }), i === 2 ? R : N, "Nombre " + (i + 1)), T(t, C(-594 + i * 410, 320, 330), M("+4"), "t4", N, "Mot " + (i + 1))]),
        ] },
        { alias: "Venir", h: 620, hm: 600, c: { bg: k.c3, dep: "hidden" }, objets: [
          F("fleche", C(-200, 40, 860, { h: 540, rot: P }), C(-120, 290, 360, { h: 230, rot: P }), c({ bg: k.c1 }, sansfin("balance", { amp: 10 })), "Grande flèche"), T("C'est<br>par là", C(-600, 90, 460, { fs: 104 }), M(50), "t1", N, "Titre"), T("Gare, sortie sud, puis sept minutes le long des voies. Le soir, suivez la lumière rouge.", C(-600, "+28", 400), M("+14"), "t5", W, "Texte"),
        ] },
      ] },
      { f: "pratique.html", nom: "Pratique", idee: "Les tarifs en grands chiffres, les questions, un formulaire de réservation.", sections: () => [
        { alias: "Les tarifs", h: 640, hm: 0, hbm: 60, c: { bg: k.c1 }, objets: [
          ...[["25.–", "Plein tarif", k.c2, k.c1], ["15.–", "Moins de 30 ans, chômage, AVS", k.c3, k.c1], ["5.–", "Le dernier rang, le soir même", k.c4, k.c2]].flatMap(([n, t, bg, co], i) => [F("", C(-600 + i * 400, 70, 400, { h: 480 }), M(40 + i * 230, { h: 220 }), { bg }, "Carré " + (i + 1)), net(n, C(-580 + i * 400, 170, 370, { fs: 150, lh: 1, rot: P }), C(-150, 74 + i * 230, 300, { fs: 96, lh: 1, rot: P / 2 }), { color: co }, "Prix " + (i + 1)), T(t, C(-570 + i * 400, 440, 330), C(-145, 200 + i * 230, 290), "t3", { color: co }, "Tarif " + (i + 1))]), F("", CACHE, C(0, 729, 10, { h: 1, jusqua: "Carré 3" }), { bg: "#ffffff00" }, "Bas"),
        ] },
        { alias: "Questions et réservation", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c2 }, objets: [
          T("Questions", C(-600, 100, 540), M(60), "t2", R, "Titre des questions"),
          X("accordeon", { items: [{ t: "Peut-on arriver en retard ?", texte: "Non. Mais on peut attendre au bar, il y a un écran.", ouvert: true }, { t: "Les enfants ?", texte: "Dès 8 ans, sauf « Mille kilos », pour tout le monde." }, { t: "Le fauteuil roulant ?", texte: "Entrée de plain-pied, quatre places au premier rang, et un ascenseur pour le bar." }, { t: "Échanger un billet ?", texte: "Jusqu'à la veille, sans frais, par mail." }], signe: "plus", traits: true, un: true, gap: 0, px: 0, py: 20, tt: 22, be: 3, bc: k.c1, sc: k.c3, ct: 17, tc: k.c1, cc: k.c1 }, C(-600, "+24", 540, { he: 420 }), M("+16", { he: 380 }), c(W, { st: "t3" }), "Questions"),
          T("Réserver", C(60, 100, 540), M("+50"), "t2", R, "Titre du formulaire"), X("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Spectacle", type: "choix", opts: SAISON.map(s => s[1]).join("\n") }, { l: "Nombre de places", type: "nombre" }], objet: "Réservation", bouton: "Réserver", cols: 1, gap: 18, cf: k.c2, ce: 3, cb: k.c1, cr: 0, bf: k.c3, bc: k.c1, br: 0 }, C(60, "+24", 540, { he: 460, sous: "Titre du formulaire" }), M("+16", { he: 440 }), c(W, { st: "t5" }), "Formulaire"),
        ] },
      ] },
    ],
  };
});
