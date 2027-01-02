/* Sous la toile : une petite compagnie de cirque. Toute la page est un chapiteau : lambrequins, guirlandes, rayons, billets, affiches qui se balancent. */
recette("cirque", K => {
  const { C, M, G, D, E, Em, T, B, F, I, L, X, c, entre, sansfin, lettres, CACHE, st, menu, ombre } = K, mil = { align: "center" }, HV = p => ({ sv: Object.assign({ duree: 350 }, p) });
  const k = K.couleurs([["c1", "Crème", "#fff3dc"], ["c2", "Nuit", "#1b1240"], ["c3", "Rouge", "#e0262b"], ["c4", "Jaune", "#ffc22e"], ["c5", "Bleu", "#1f6fd6"]]);
  const BUN = '"Bungee",sans-serif', TX = '"Signika",sans-serif', sur = (co, al) => c({ color: co }, al ? { align: al } : {});
  const bt = (bg, co) => ({ bg, color: co, gras: "700", rayon: 60, font: TX, sv: { dy: -4, rot: -2, duree: 250 } });
  const toile = (bg, ombree, h) => [F("", E((h || 0) + 14, Object.assign({ h: 64 }, K.festons(16))), Em((h || 0) + 8, Object.assign({ h: 42 }, K.festons(8))), { bg: ombree }, "Lambrequin, derrière"), F("", E(h || 0, Object.assign({ h: 64 }, K.festons(16))), Em(h || 0, Object.assign({ h: 42 }, K.festons(8))), { bg }, "Lambrequin")];
  const fanions = (y, my, co) => F(["guirlande", { n: 22, P: 30 }], E(y, { h: 74 }), Em(my, { h: 44, fb: ["guirlande", { n: 10, P: 30 }] }), { bg: co }, "Fanions");
  const ampoules = (y, my, co) => F(["ampoules", { n: 16 }], E(y, { h: 60 }), Em(my, { h: 40, fb: ["ampoules", { n: 8 }] }), c({ bg: co }, sansfin("clignote", { amp: 35, dur: 2.4 })), "Ampoules");
  const rayons = (h, hm, co, op) => F(["rayonsbas", { n: 15 }], E(0, { h }), Em(0, { h: hm }), { bg: co, op: op || .5 }, "Rayons");
  const MENU = [["Le spectacle", "spectacle.html"], ["La troupe", "troupe.html"], ["Tournée", "tournee.html"], ["Nous inviter", "inviter.html"]];
  const titre = (t, y, my, co, al, w) => T(t, al === "left" ? C(-560, y, w || 900) : C(-560, y, 1120), M(my), "t2", sur(co, al === "left" ? "" : "center"), "Titre");
  const billet = (i, j, mois, ville, lieu, n, y, my) => { const x = i % 2 ? 20 : -560, co = [k.c3, k.c5, k.c4, k.c2][n % 4], clair = n % 4 === 2, r = i % 2 ? 1.5 : -1.5, q = K.incline(x + 270, y + 84, r), m = K.incline(0, my + 75, r * .7), hv = HV({ sc: 1.02, rot: 0 }), t = clair ? k.c2 : k.c1; return [
    F(["ticket", {}], q(x, y, 158, 168), m(-165, my, 96, 150), c({ bg: co }, ombre(10, 22, "#1b124033"), hv), "Talon " + (n + 1)), F(["ticket", {}], q(x + 162, y, 378, 168), m(-66, my, 231, 150), c({ bg: co }, ombre(10, 22, "#1b124033"), hv), "Billet " + (n + 1)),
    T(j, q(x + 14, y + 28, 130, 74, { fs: 72, lh: 1 }), m(-157, my + 30, 80, 46, { fs: 44, lh: 1 }), "t1", sur(t, "center"), "Jour " + (n + 1)), T(mois, q(x + 14, y + 106, 130, 24), m(-157, my + 84, 80, 20), "t3", sur(clair ? k.c2 : k.c4, "center"), "Mois " + (n + 1)),
    T(ville, q(x + 204, y + 40, 300, 38, { fs: 33, lh: 1.15 }), m(-38, my + 34, 178, 28, { fs: 21, lh: 1.2 }), "t2", sur(t), "Ville " + (n + 1)), T(lieu, q(x + 204, y + 88, 300, 30), m(-38, my + 68, 178, 46, { fs: 15.5, lh: 1.4 }), "t5", sur(t), "Lieu " + (n + 1))]; };
  return {
    nom: "Sous la toile", pour: "Cirque, arts de la rue, fête",
    idee: "Un petit cirque qui ouvre sa toile : des lambrequins en haut de chaque section, des guirlandes, des affiches qui se balancent, et la tournée en billets.",
    theme: { polices: ["Bungee", "Signika"], couleurs: k.liste, textes: [st("t1", "Grand titre", BUN, 112, 50, 400, 1), st("t2", "Titre", BUN, 58, 34, 400, 1.08), st("t3", "Étiquette", TX, 17, 14, 700, 1.3, { maj: "uppercase", ls: 2 }), st("t4", "Chapô", TX, 27, 20, 500, 1.4), st("t5", "Paragraphe", TX, 19, 17, 400, 1.55)] },
    passage: { t: "rideau", cs: ["#e0262b", "#ffc22e"] },
    fond: () => ({ bg: k.c1, cur: { k: { t: "confettis", cs: [k.c3, k.c4, k.c5, k.c2] } } }),
    entete: () => ({ alias: "En-tête", partout: true, place: "haut", h: 88, hm: 70, c: { bg: k.c2 }, objets: [
      F("chapiteau", G(36, -26, 56, { accy: "m", h: 52 }), G(16, -19, 40, { accy: "m", h: 38 }), c({ bg: k.c3 }, sansfin("balance", { amp: 4, dur: 4 })), "Petit chapiteau"),
      T('<a href="index.html" style="color:inherit;text-decoration:none">Cirque Patachon</a>', G(106, -17, 320, { accy: "m", fs: 24, lh: 1.4 }), G(66, -14, 220, { accy: "m", fs: 17, lh: 1.6 }), "t2", sur(k.c1), "Nom du cirque"),
      X("menu", menu(MENU, { gap: 12, px: 20, py: 11, lf: k.c4, c: k.c2, cs: k.c1, fs: k.c3, dc: "ticket", tw: 2, ef: "souleve", bt: 46, volet: "haut", vd: "rangs", vt: 26, vr: 0, vf: k.c3, vc: k.c1, bf: k.c4, bc: k.c2, br: 30 }), D(32, -25, 760, { accy: "m", fs: 16 }), D(12, -23, 46, { accy: "m", fs: 17 }), { gras: "700", font: TX }, "Menu"),
    ] }),
    pied: () => ({ alias: "Pied de page", partout: true, place: "bas", h: 470, hm: 450, c: { bg: k.c2, dep: "hidden" }, objets: [
      F(["rideau", { n: 7 }], G(-20, 0, 360, { h: 470 }), CACHE, { bg: k.c3 }, "Rideau de gauche"), F(["rideau", { n: 7 }], D(-20, 0, 360, { h: 470 }), CACHE, { bg: k.c3, mirx: 1 }, "Rideau de droite"), ampoules(6, 6, k.c4),
      T("À tout de suite !", C(-400, 110, 800, { fs: 66 }), M(80, { fs: 34 }), "t2", c(mil, { color: k.c1 }, lettres({ b: { t: "vague" } })), "Au revoir"),
      T("Pour une place, une question ou un emplacement de caravane : <b>bonjour@exemple.ch</b>", C(-300, 212, 600), M(146), "t5", sur(k.c1, "center"), "Contact"),
      K.X("reseaux", K.reseaux(["instagram", "facebook", "youtube", "mail"], { fond: k.c4, couleur: k.c2, taille: 46, al: "c" }), C(-150, 300, 300), M(256), {}, "Réseaux"),
      T("© 2027 Cirque Patachon · Dessins et textes d'exemple", C(-300, 396, 600, { fs: 15 }), M(350, { fs: 14 }), "t5", sur(k.a("c1", 75), "center"), "Mentions"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "L'ouverture sous les rayons avec une affiche qui se balance, trois numéros, la piste et ses chiffres, les prochains billets.", sections: () => [
        { alias: "Ouverture", h: 800, hm: 0, hbm: 90, c: { bg: k.c3, dep: "hidden" }, bords: { bas: { type: "vague", amp: 26, n: 9 } }, objets: [
          rayons(800, 1000, "#b9151b", .55), ...toile(k.c4, k.c2), ampoules(60, 40, k.c1),
          T("Le plus<br>petit<br>chapiteau<br>du monde", C(-600, 156, 720, { fs: 96, lh: .98 }), M(104, { fs: 50, lh: 1 }), "t1", c({ color: k.c1 }, lettres({ e: { t: "rebond" } })), "Grand titre"),
          T("Quarante-cinq places, sept artistes et un orgue à qui il manque deux dents.", C(-596, "+22", 520), M("+18"), "t4", sur(k.c1), "Chapô"),
          B("Prendre place", "tournee.html", C(-596, "+28", 220, { h: 60 }), M("+24", { w: 190, h: 54 }), bt(k.c4, k.c2)), B("Le spectacle", "spectacle.html", C(-360, "+28", 200, { h: 60, sous: "Chapô" }), C(34, "+24", 131, { h: 54, sous: "Chapô", fs: 15 }), c(bt("#00000000", k.c1), { bd: { e: 3, c: k.c1 } })),
          I("trapeze", C(150, 88, 430, { h: 590, fb: ["arche", {}], rot: 2 }), C(-130, "+40", 260, { h: 350, rot: 2, fb: ["arche", {}], sous: "Bouton" }), c({ bd: { e: 12, c: k.c4 }, orig: "50% 0%" }, sansfin("balance", { amp: 2.5, dur: 5 })), "Affiche", "Une trapéziste suspendue par les genoux, dans le faisceau d'un projecteur"),
          F(["sceau", { n: 14 }], C(480, 520, 170, { h: 170 }), C(62, "-120", 108, { h: 108, sous: "Affiche" }), c({ bg: k.c2 }, sansfin("tourne", { dur: 22 })), "Pastille"), T("45<br>places", C(480, 562, 170, { fs: 34, lh: 1.02, rot: -8 }), C(62, "+28", 108, { fs: 21, lh: 1.05, rot: -8, dans: "Pastille" }), "t2", sur(k.c4, "center"), "Mot sur la pastille"),
        ] },
        { alias: "Annonce", h: 92, hm: 66, c: { bg: k.c1 }, objets: [X("defilant", { texte: "Mesdames et messieurs\nLes enfants et leurs grands-mères\nÇa va commencer\nÉteignez vos soucis", sep: "★", vitesse: 50, gap: 34, sc: k.c3 }, E(8, { h: 80, fs: 30, lh: 2.6 }), Em(6, { h: 54, fs: 19, lh: 2.8 }), { st: "t2", color: k.c2 }, "Annonce qui défile")] },
        { alias: "Au programme", h: 860, hm: 0, hbm: 60, c: { bg: k.c1 }, objets: [
          titre("Ce soir, en piste", 50, 40, k.c2), ...[["jonglage", "Sept balles et pas de mains", "Nina lance, le public compte, personne n'est d'accord sur le total.", k.c4], ["portes", "L'homme qui porte tout", "Une pile d'assiettes, une armoire, puis Ada, debout sur la tête.", k.c5], ["boule", "La grosse boule rouge", "Elle roule depuis 1987. Zoé court dessus sans regarder en bas.", k.c3]].flatMap(([im, t, x, co], i) => { const px = -560 + i * 386, s = i % 2 ? 40 : 0; return [
            I(im, C(px, 170 + s, 348, { h: 400, rot: [-2, 1.5, -1][i], fb: ["arche", {}] }), C(-130, i ? "+44" : "+30", 260, { h: 300, rot: [-2, 1.5, -1][i], fb: ["arche", {}], sous: i ? "Texte " + i : "Titre" }), c({ bd: { e: 10, c: co } }, entre("porte", { del: i * .12 }), HV({ rot: 0, sc: 1.03 })), "Numéro " + (i + 1)),
            F("etoile", C(px - 22, 142 + s, 104, { h: 104, rot: -12 }), C(-164, "-24", 78, { h: 78, rot: -12, dans: "Numéro " + (i + 1) }), c({ bg: k.c2 }, sansfin("balance", { amp: 9, dur: 3 + i })), "Étoile " + (i + 1)), T(String(i + 1), C(px - 22, 174 + s, 104, { fs: 36, lh: 1.1 }), C(-164, "+24", 78, { fs: 27, lh: 1.1, dans: "Étoile " + (i + 1) }), "t1", sur(k.c4, "center"), "Chiffre " + (i + 1)),
            T(t, C(px, 596 + s, 348, { fs: 30, lh: 1.12 }), M("+18", { fs: 27, sous: "Numéro " + (i + 1) }), "t2", sur(k.c2, "center"), "Nom " + (i + 1)), T(x, C(px + 14, "+10", 320), M("+8"), "t5", sur(k.c2, "center"), "Texte " + (i + 1))]; }),
        ] },
        { alias: "La piste", h: 820, hm: 720, c: { bg: k.c2, dep: "hidden" }, bords: { haut: { type: "penche", inc: -40 } }, objets: [
          F("ellipse", C(-540, 110, 1080, { h: 620 }), C(-200, 90, 400, { h: 560 }), { bg: k.c4 }, "Bord de piste"), F("ellipse", C(-490, 138, 980, { h: 564 }), C(-184, 106, 368, { h: 528 }), { bg: k.c3 }, "Piste"), F(["rayonspiste", { n: 16 }], C(-490, 138, 980, { h: 564, forme: "ellipse", fb: null }), CACHE, { bg: "#00000000" }, "Vide"),
          T("Une piste de huit mètres", C(-360, 220, 720, { fs: 54 }), C(-130, 168, 260, { fs: 29 }), "t2", sur(k.c1, "center"), "Titre"), T("Assez grande pour un salto, assez petite pour qu'on entende respirer. Au premier rang, vos genoux touchent la sciure.", C(-300, "+16", 600), C(-140, "+14", 280), "t4", sur(k.c1, "center"), "Texte"),
          ...[["45", "places"], ["7", "artistes"], ["1 h 10", "sans entracte"]].flatMap(([n, t], i) => [T(n, C(-330 + i * 220, 480, 220, { fs: 56, lh: 1 }), C(-170 + i * 114, 428, 112, { fs: 26, lh: 1 }), "t1", sur(k.c4, "center"), "Nombre " + (i + 1)), T(t, C(-330 + i * 220, 544, 220), C(-170 + i * 114, 460, 112, { fs: 11.5, ls: 1 }), "t3", sur(k.c1, "center"), "Mot " + (i + 1))]),
          ...[[-610, 120, 46], [560, 190, 60], [-640, 560, 34], [600, 640, 40]].map(([x, y, t], i) => F("etoile", C(x, y, t, { h: t }), i < 2 ? C(i ? 130 : -180, i ? 40 : 60, t * .7, { h: t * .7 }) : CACHE, c({ bg: k.c1 }, sansfin("clignote", { amp: 70, dur: 2 + i * .7 })), "Étoile")),
        ].filter(o => o[5] !== "Vide") },
        { alias: "Prochains billets", h: 700, hm: 0, hbm: 60, c: { bg: k.c1 }, objets: [
          titre("Où planter la toile ?", 60, 50, k.c2, "left"), B("Toute la tournée", "tournee.html", C(330, 72, 230, { h: 54 }), CACHE, bt(k.c3, k.c1)),
          ...[["12", "avril", "Villeneuve", "Le pré derrière l'école"], ["26", "avril", "Rochebelle", "Place du Marché"], ["9", "mai", "Saint-Loup", "Au bord du lac"], ["30", "mai", "Grandval", "Parking du stade"]].flatMap(([j, mo, v, l], i) => billet(i % 2, j, mo, v, l, i, 190 + Math.floor(i / 2) * 216, 150 + i * 172)),
          B("Toute la tournée", "tournee.html", CACHE, M(856, { h: 54 }), bt(k.c3, k.c1)),
        ] },
        { alias: "Ce qu'on en dit", h: 620, hm: 0, hbm: 90, c: { bg: k.c5, dep: "hidden" }, bords: { haut: { type: "zigzag", amp: 24, n: 26 } }, objets: [
          rayons(620, 900, "#1559b0", .6), I("fil", C(20, 110, 560, { h: 374, rot: 2.5 }), M(70, { h: 220, rot: 2 }), c({ bd: { e: 12, c: k.c1 } }, ombre(18, 40)), "Image", "Un équilibriste en monocycle sur un fil"),
          F("guillemets", C(-580, 120, 90, { h: 70 }), M("+30", { w: 60, h: 46 }), { bg: k.c4 }, "Guillemets"), T("On en sort avec de la sciure dans les poches et un air d'orgue dans la tête.", C(-580, 212, 540, { fs: 42, lh: 1.12 }), M("+14", { fs: 28, lh: 1.15, sous: "Guillemets" }), "t2", sur(k.c1), "Citation"), T("Le Journal du Canton", C(-580, "+20", 500), M("+14"), "t3", sur(k.c4), "Source"),
        ] },
      ] },
      { f: "spectacle.html", nom: "Le spectacle", idee: "La grande image, la fiche, les numéros le long d'une corde, les photos.", sections: () => [
        { alias: "Ouverture du spectacle", h: 720, hm: 620, c: { bg: k.c4, dep: "hidden" }, objets: [
          I("fil", E(0, { h: 720 }), Em(200, { h: 420 }), { pos: "62% 50%" }, "Grande image", "Un équilibriste en monocycle sur un fil tendu entre les sapins"), ...toile(k.c3, k.c2),
          T("Tenir<br>debout", C(-600, 120, 640, { fs: 108 }), M(70, { fs: 56 }), "t1", c({ color: k.c2 }, entre("monte")), "Titre du spectacle"), T("Cirque sous toile · dès 4 ans · 1 h 10", C(-596, 352, 420), M(192), "t3", sur(k.c2), "Genre"),
        ] },
        { alias: "De quoi ça parle", h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: k.c1 }, objets: [
          T("Un fil, une roue, et toute une famille qui regarde en l'air.", C(-560, 90, 620), M(60), "t2", sur(k.c3), "Accroche"), T("Le grand-père ne veut plus monter. La petite-fille ne veut plus descendre. Entre les deux, il y a onze mètres de câble, un parapluie, et une dispute qui dure depuis trois générations. « Tenir debout » est un spectacle sur l'équilibre, c'est-à-dire sur les chutes.", C(-560, "+26", 600), M("+18"), "t5", sur(k.c2), "Texte"),
          F(["ticketdents", { n: 12 }], C(150, 96, 410, { h: 440, rot: 2, jusqua: "Fiche", pad: 40 }), M("+40", { h: 400, sous: "Texte", jusqua: "Fiche", pad: 34 }), c({ bg: k.c4 }, ombre(14, 30, "#1b124033")), "Carton"), T("La fiche", C(190, 136, 330, { fs: 32, rot: 2 }), M("+34", { w: 280, x: -140, fs: 26, dans: "Carton" }), "t2", sur(k.c2), "Titre de la fiche"),
          X("tableau", { lignes: "Durée | 1 h 10\nÂge | dès 4 ans\nJauge | 45 places\nPiste | 8 mètres\nÉquipe | 7 artistes, 2 régisseurs", entete: false, col1: true, traits: "h", be: 2, bc: k.a("c2", 30), tc: k.c2, px: 2, py: 11 }, C(190, "+14", 330, { rot: 2, fs: 18, he: 250 }), C(-140, "+10", 280, { fs: 16, he: 230 }), { st: "t5", color: k.c2 }, "Fiche"),
        ] },
        { alias: "Les numéros, le long de la corde", h: 1060, hm: 0, hbm: 80, c: { bg: k.c2, dep: "hidden" }, bords: { haut: { type: "vague", amp: 24, n: 7 } }, objets: [
          titre("Dans l'ordre, ou presque", 100, 90, k.c1), L(C(-420, 200, 860, { h: 800 }), C(-162, "+30", 30, { h: 900, sous: "Titre", jusqua: "Détail 5", pad: 0 }), { pts: [[56, 0], [46.3, 6], [59, 25.7], [46.3, 45.5], [59, 65.2], [46.3, 85], [60, 100]], courbe: true, couleur: k.c4, ep: 6, trait: "tirets" }, "Corde"),
          ...[["L'entrée en fanfare", "Tout le monde joue, y compris ceux qui ne savent pas."], ["Le fil", "Onze mètres, sans filet, avec parapluie."], ["La dispute", "Une jonglerie de vaisselle. On remplace les assiettes chaque soir."], ["Le main à main", "Ils ne se parlent plus, mais ils se tiennent."], ["La descente", "Et puis quelqu'un allume la dernière lampe."]].flatMap(([t, x], i) => { const g = i % 2, px = g ? 130 : -560, y = 210 + i * 158; return [
            F(["sceau", { n: 12 }], C(g ? 40 : -60 - 10, y, 76, { h: 76 }), C(-165, i ? "+34" : "+36", 56, { h: 56, sous: i ? "Détail " + i : "Titre" }), c({ bg: [k.c3, k.c5, k.c4][i % 3] }, entre("rebond")), "Pastille " + (i + 1)), T(String(i + 1), C(g ? 40 : -70, y + 18, 76, { fs: 34, lh: 1.15 }), C(-165, "+12", 56, { fs: 26, lh: 1.2, dans: "Pastille " + (i + 1) }), "t1", sur(i % 3 === 2 ? k.c2 : k.c1, "center"), "Numéro " + (i + 1)),
            T(t, C(px + (g ? 0 : 10), y + 2, 450, { fs: 32, lh: 1.1 }), C(-92, "+2", 257, { fs: 23, lh: 1.15, dans: "Pastille " + (i + 1) }), "t2", c({ color: k.c4 }, g ? {} : { align: "right" }), "Nom " + (i + 1)), T(x, C(px + (g ? 0 : 60), "+6", 400), C(-92, "+4", 257), "t5", c({ color: k.c1 }, g ? {} : { align: "right" }), "Détail " + (i + 1))]; }),
        ].map(o => { if (o[0] === "texte" && o[4].align === "right") o[3].al = "left"; return o; }) },
        { alias: "Photos", h: 820, hm: 0, hbm: 60, c: { bg: k.c1 }, objets: [
          titre("Vu d'en bas", 60, 50, k.c2), ...[["jonglage", -560, 180, 330, 440, -2.5, 180, 300], ["boule", -190, 160, 400, 400, 1.5, 0, 0], ["portes", 250, 190, 310, 430, 3, 0, 0]].map(([im, x, y, w, h, r], i) => I(im, C(x, y, w, { h, rot: r }), C([-165, -40, -150][i], i ? "-20" : "+26", [200, 205, 230][i], { h: [260, 220, 300][i], rot: r, sous: i ? "Photo " + i : "Titre" }), c({ bd: { e: 12, c: "#ffffff" } }, ombre(14, 30, "#1b124040"), entre("tombe", { del: i * .12 }), HV({ rot: 0, sc: 1.04, z: 5 })), "Photo " + (i + 1))),
          B("Voir les dates", "tournee.html", C(-120, 700, 240, { h: 60 }), M("+40", { h: 56 }), bt(k.c3, k.c1)),
        ] },
      ] },
      { f: "troupe.html", nom: "La troupe", idee: "L'équipe lancée en l'air comme des balles, et la maison qui roule.", sections: () => [
        { alias: "L'équipe en l'air", h: 900, hm: 0, hbm: 70, c: { bg: k.c3, dep: "hidden" }, objets: [
          rayons(900, 1500, "#b9151b", .5), ...toile(k.c4, k.c2), T("Sept personnes, zéro filet", C(-560, 110, 1120, { fs: 64 }), M(70), "t2", sur(k.c1, "center"), "Titre"),
          ...[["Nina", "jongle, et compte mal", "jonglage", "20% 62%"], ["Ada", "voltige, clés de 12", "portes", "50% 8%"], ["Léon", "porte tout le reste", "portes", "50% 52%"], ["Zoé", "boule, caisse, soupe", "boule", "50% 20%"], ["Mirko", "fil et réparations", "fil", "44% 30%"], ["Lise", "trapèze et trésorerie", "trapeze", "50% 76%"]].flatMap(([n, r, im, pos], i) => { const x = [-590, -395, -200, 0, 200, 395][i], y = [440, 290, 220, 220, 290, 440][i], mx = i % 2 ? 6 : -168, my = 150 + Math.floor(i / 2) * 262; return [
            I(im, C(x, y, 190, { h: 190, forme: "ellipse" }), C(mx + 10, my, 142, { h: 142, forme: "ellipse" }), c({ bd: { e: 8, c: [k.c4, k.c1, k.c5][i % 3] }, pos }, sansfin("flotte", { amp: 12, dur: 3 + i * .4 })), "Portrait " + (i + 1)), T(n, C(x - 6, y + 202, 202, { fs: 30, lh: 1.1 }), C(mx, my + 152, 162, { fs: 22, lh: 1.15 }), "t2", sur(k.c4, "center"), "Prénom " + (i + 1)), T(r, C(x - 6, "+2", 202, { fs: 17 }), C(mx, my + 180, 162, { fs: 15 }), "t5", sur(k.c1, "center"), "Rôle " + (i + 1))]; }),
        ] },
        { alias: "La maison roule", h: 0, hb: 100, hm: 0, hbm: 70, c: { bg: k.c1 }, objets: [
          I("chapiteau", C(-560, 90, 620, { h: 413, rot: -1.5 }), M(50, { h: 220, rot: -1.5 }), c({ bd: { e: 12, c: k.c4 } }, ombre(16, 34, "#1b124033")), "Image", "Le chapiteau la nuit, sous les guirlandes"), T("La maison roule", C(110, 110, 450, { fs: 46 }), M("+30"), "t2", sur(k.c3), "Titre"),
          T("Trois caravanes, un camion qui chauffe dans les montées, et une remorque pour la toile. On monte en quatre heures, on démonte en deux, et on laisse l'herbe comme on l'a trouvée, en un peu plus rond.", C(110, "+18", 450), M("+12"), "t5", sur(k.c2), "Texte"), B("Nous inviter", "inviter.html", C(110, "+28", 210, { h: 58 }), M("+24", { w: 200, h: 54 }), bt(k.c2, k.c4)),
        ] },
      ] },
      { f: "tournee.html", nom: "Tournée", idee: "Chaque date est un billet à détacher, avec ce qu'il faut savoir pour venir.", sections: () => [
        { alias: "La tournée en billets", h: 0, hb: 90, hm: 0, hbm: 70, c: { bg: k.c1 }, objets: [
          ...toile(k.c3, k.c4), T("La tournée", C(-560, 110, 1120, { fs: 96 }), M(70, { fs: 46 }), "t1", sur(k.c2, "center"), "Grand titre"), T("On ne réserve pas : on vient une demi-heure avant, et on se serre.", C(-400, "+10", 800), M("+8"), "t4", sur(k.c3, "center"), "Chapô"),
          ...[["12", "avril", "Villeneuve", "Le pré derrière l'école, 19 h"], ["13", "avril", "Villeneuve", "Le pré derrière l'école, 15 h"], ["26", "avril", "Rochebelle", "Place du Marché, 20 h"], ["9", "mai", "Saint-Loup", "Au bord du lac, 20 h 30"], ["10", "mai", "Saint-Loup", "Au bord du lac, 17 h"], ["30", "mai", "Grandval", "Parking du stade, 20 h"], ["14", "juin", "Les Ormeaux", "Festival des Petits Pas, 16 h"], ["21", "juin", "Villeneuve", "Fête de la musique, minuit"]].flatMap(([j, mo, v, l], i) => billet(i % 2, j, mo, v, l, i, 340 + Math.floor(i / 2) * 200, 240 + i * 168)),
          F("", C(0, 1110, 10, { h: 1 }), C(0, 1570, 10, { h: 1 }), { bg: "#00000000" }, "Bas des billets"), T("Il pleut ? On joue. Il vente ? On attend que ça passe, et on fait du thé.", C(-400, 1160, 800), M(1610), "t4", sur(k.c2, "center"), "Mot de la fin"),
        ] },
        { alias: "Venir", h: 520, hm: 0, hbm: 80, c: { bg: k.c2 }, bords: { haut: { type: "zigzag", amp: 22, n: 30 } }, objets: [
          ...[["Combien ?", "Au chapeau, à la sortie. Un adulte donne en moyenne le prix de deux pizzas."], ["Avec des petits ?", "Dès 4 ans. Plus jeunes, prenez une place près de l'entrée : on ne dit rien si vous sortez."], ["En fauteuil ?", "Oui. Un mot avant, et Léon garde la meilleure place."]].flatMap(([t, x], i) => [T(t, C(-560 + i * 386, 130, 348, { fs: 32, lh: 1.1 }), M(i ? "+34" : 90, { fs: 27 }), "t2", sur(k.c4), "Question " + (i + 1)), T(x, C(-560 + i * 386, 210, 330), M("+8"), "t5", sur(k.c1), "Réponse " + (i + 1))]),
        ] },
      ] },
      { f: "inviter.html", nom: "Nous inviter", idee: "Ce qu'il faut pour planter la toile, le dossier à télécharger et un formulaire.", sections: () => [
        { alias: "Ce qu'il nous faut", h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: k.c5, dep: "hidden" }, objets: [
          ...toile(k.c4, k.c2), T("Il nous faut un pré", C(-560, 110, 1120, { fs: 76 }), M(70), "t1", sur(k.c1, "center"), "Grand titre"),
          F("ellipse", C(-540, "+50", 480, { h: 480 }), M("+30", { h: 330 }), { bd: { e: 5, c: k.c4 }, bg: k.a("c2", 35) }, "Terrain"), F(["rayonspiste", { n: 12 }], C(-420, "+120", 240, { h: 240, forme: "ellipse", dans: "Terrain" }), C(-83, "+82", 166, { h: 166, forme: "ellipse", dans: "Terrain" }), { bg: k.c3, bd: { e: 8, c: k.c1 } }, "La toile"),
          T("la toile<br>Ø 14 m", C(-420, "+196", 240, { fs: 24, lh: 1.15, dans: "Terrain" }), C(-83, "+136", 166, { fs: 19, lh: 1.15, dans: "Terrain" }), "t2", sur(k.c1, "center"), "Mesure"), T("22 mètres, piquets compris", C(-540, "+500", 480, { dans: "Terrain" }), M("+342", { dans: "Terrain" }), "t3", sur(k.c4, "center"), "Terrain, mesure"),
          X("tableau", { lignes: "Terrain | plat, 22 × 22 m\nÉlectricité | 32 A à moins de 50 m\nEau | un robinet, même lent\nMontage | 4 heures, à 9\nDémontage | 2 heures\nRepas | 9 personnes, dont 3 enfants", entete: false, col1: true, traits: "h", be: 2, bc: k.a("c1", 35), tc: k.c1, px: 2, py: 15 }, C(40, "+30", 520, { dans: "Terrain", he: 380 }), M("+24", { he: 340, sous: "Terrain, mesure" }), { st: "t5", color: k.c1 }, "Conditions"),
          B("Dossier (PDF)", "#", C(40, "+28", 200, { h: 58, sous: "Conditions" }), M("+24", { w: 160, h: 54 }), bt(k.c4, k.c2)), B("Plan de la toile", "#", C(260, "+28", 210, { h: 58, sous: "Conditions" }), C(4, "+24", 161, { h: 54, sous: "Conditions" }), c(bt("#00000000", k.c1), { bd: { e: 3, c: k.c1 } })),
        ] },
        { alias: "Nous écrire", h: 0, hb: 110, hm: 0, hbm: 80, c: { bg: k.c1 }, bords: { haut: { type: "vague", amp: 20, n: 9 } }, objets: [
          T("Dites-nous où planter", C(-560, 120, 480), M(80), "t2", sur(k.c3), "Titre"), T("Une ville, une date, la taille du pré. On répond dans la semaine, sauf les jours de montage.", C(-560, "+18", 430), M("+12"), "t5", sur(k.c2), "Texte"),
          I("boule", C(-540, "+30", 300, { h: 300, forme: "ellipse" }), CACHE, {}, "Image", "Une équilibriste sur une grosse boule rouge"),
          X("formulaire", { champs: [{ l: "Votre nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "La ville, le pré", type: "texte" }, { l: "Quand ?", type: "texte" }, { l: "Votre message", type: "zone", req: true, rows: 5 }], objet: "Invitation du cirque", bouton: "Envoyer l'invitation", cols: 1, gap: 18, cf: "#ffffff", ce: 3, cb: k.c2, cr: 14, bf: k.c3, bc: k.c1, br: 40 }, C(0, 120, 560, { he: 560 }), M("+26", { he: 560, sous: "Texte" }), { color: k.c2, st: "t5" }, "Formulaire"),
        ] },
      ] },
    ],
  };
});
