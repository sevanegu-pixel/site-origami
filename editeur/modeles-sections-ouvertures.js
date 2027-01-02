/* Origami Atelier : les modèles de sections, « Grandes ouvertures » : ce qu'on voit en arrivant sur une page. Chacune a son idée à elle (un rideau, une
   affiche, un fil de funambule, une une de journal…). Écrites avec MSX (modeles-sections.js) ; les formes viennent de la banque (formes-banque.js), les
   images sont celles du site, ou des dessins d'exemple (images-exemple.js). Tout s'y déplace et s'y réécrit comme ailleurs. */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, lettres, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const PAPIER = "#f3ead7", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 }, JAUNE = "#ffd23f", im = (n, i, genre) => imagesModele(n, { i, genre }), COURT2 = "Deux ou trois lignes pour dire ce qui attend le visiteur, et lui donner envie d'aller voir plus loin.";
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" };
  const BT_NOIR = plus => Object.assign({ bg: N, color: W, gras: "600" }, plus), BT_ROND = (bg, color) => ({ bg, color, gras: "700", rayon: 40 });

  ajouteModeles("Sections", [
    section("lever-de-rideau", "Lever de rideau", "hero accueil théâtre scène rideau spectacle cirque", () => ({ h: 740, hm: 660, c: { dep: "hidden", bg: N }, objets: [
      F(["faisceau", { a: 56, s: 14 }], C(-430, -30, 860, { h: 790 }), C(-260, -20, 520, { h: 690 }), { deg: { a: 180, c1: "#ffffff73", c2: "#ffffff05" } }, "Lumière"),
      S("Ce soir, 20 h 30", C(-300, 214, 600), M(170), c(mil, CL)),
      T("Trois coups,<br>et le noir.", C(-430, 250, 860, { fs: 104, lh: 1 }), M(200, { fs: 44, lh: 1.04 }), "t1", c(mil, CL), "Grand titre"),
      T(COURT2, C(-250, "+26", 500), M("+18"), "t5", c(mil, CL), "Texte"),
      B("Prendre sa place", C(-120, "+30", 240, { h: 58 }), C(-115, "+26", 230, { h: 54 }), BT_BLANC()),
      F("", G(-20, -10, 300, { h: 780, bords: { droite: { type: "vague", amp: 34, n: 2 }, bas: { type: "vague", amp: 20, n: 5 } } }), G(-14, -10, 62, { h: 700, bords: { droite: { type: "vague", amp: 14, n: 3 } } }), c({ deg: { a: 90, c1: V, c2: R }, tex: [{ t: "lignes", a: 90, tl: 44, ep: 17, f: 34 }] }, entre("versGauche", { dx: 340, op: 1, dur: 2.2, ease: "vif" })), "Rideau gauche"),
      F("", D(-20, -10, 300, { h: 780, bords: { gauche: { type: "vague", amp: 34, n: 2 }, bas: { type: "vague", amp: 20, n: 5 } } }), D(-14, -10, 62, { h: 700, bords: { gauche: { type: "vague", amp: 14, n: 3 } } }), c({ deg: { a: 270, c1: V, c2: R }, tex: [{ t: "lignes", a: 90, tl: 44, ep: 17, f: 34 }] }, entre("versDroite", { dx: -340, op: 1, dur: 2.2, ease: "vif" })), "Rideau droit"),
    ] })),

    section("projecteurs", "Deux projecteurs", "hero accueil lumière scène poursuite spectacle nuit", () => ({ h: 760, hm: 700, c: { dep: "hidden", bg: N }, objets: [
      F(["faisceau", { a: 40, s: 8 }], C(-760, -90, 760, { h: 900, rot: -24 }), C(-330, -60, 420, { h: 760, rot: -18 }), { deg: { a: 180, c1: P3, c2: "#9781ff00" }, op: .75, mel: "screen" }, "Projecteur gauche"),
      F(["faisceau", { a: 40, s: 8 }], C(0, -90, 760, { h: 900, rot: 24 }), C(-90, -60, 420, { h: 760, rot: 18 }), { deg: { a: 180, c1: R, c2: "#ed11ff00" }, op: .6, mel: "screen" }, "Projecteur droit"),
      F("ellipse", C(-320, 640, 640, { h: 90 }), C(-160, 610, 320, { h: 60 }), { deg: { t: "rad", x: 50, y: 50, c1: "#ffffffd9", c2: "#ffffff00", p1: 0, p2: 70 } }, "Rond de lumière"),
      F("monocycle", C(-70, 448, 140, { h: 226 }), C(-48, 480, 96, { h: 156 }), c({ bg: W }, sansfin("balance", { amp: 5, dur: 3.4 })), "Monocycle"),
      T("En piste", C(-560, 150, 1120, { fs: 168, lh: .95 }), M(130, { fs: 72, lh: 1 }), "t1", c(mil, CL, lettres({ e: { t: "monte" } })), "Grand titre"),
      T("Une phrase courte, comme un coup de projecteur.", C(-280, "+16", 560), M("+14"), "t4", c(mil, CL), "Sous-titre"),
      B("Voir le programme", G(56, 660, 240, { h: 56 }), C(-120, 400, 240, { h: 52 }), BT_CONTOUR()),
    ] })),

    section("grand-chapiteau", "Grand chapiteau", "hero accueil cirque fête foraine tente étoiles guirlande", () => ({ h: 800, hm: 720, c: { dep: "hidden", bg: V }, bords: { bas: { type: "vague", amp: 30, n: 3 } }, objets: [
      F(["rayonsbas", { n: 18 }], C(-900, -120, 1800, { h: 920 }), C(-460, -40, 920, { h: 760 }), { bg: P3, op: .2 }, "Rayons"),
      F(["ampoules", { n: 16, c: 13 }], E(-4, { h: 130 }), Em(-4, { h: 70 }), { bg: JAUNE }, "Guirlande d'ampoules"),
      S("Du 3 au 21 mars, place du Marché", C(-400, 176, 800), M(110), c(mil, { color: JAUNE })),
      T("Sous la grande toile", C(-520, 208, 1040, { fs: 96, lh: 1.02 }), M(140, { fs: 50, lh: 1.04 }), "t1", c(mil, CL), "Grand titre"),
      T(COURT2, C(-280, "+16", 560), M("+14"), "t5", c(mil, CL), "Texte"),
      F("chapiteaux", C(-380, 432, 760, { h: 400 }), C(-170, 480, 340, { h: 260 }), { bg: R, tex: [{ t: "lignes", a: 90, tl: 58, ep: 29, f: 30 }] }, "Chapiteau"),
      B("Réserver", C(-100, 704, 200, { h: 54 }), C(-90, 630, 180, { h: 50 }), BT_ROND(JAUNE, N)),
    ] })),

    section("affiche-geante", "Affiche géante", "hero accueil affiche typographie énorme papier spectacle", () => { const [a] = im(1, 3); return { h: 980, hm: 830, c: { bg: PAPIER, tex: [Object.assign({}, GRAIN)] }, objets: [
      T("Grand<br>écart", C(-566, 34, 1168, { fs: 350, lh: 1.09 }), M(64, { fs: 128, lh: 1.1 }), "t1", c(NOIR, { font: pol("Anton"), maj: "uppercase", gras: "400" }), "Grand titre"),
      I(a, C(110, 330, 440, { h: 440, rot: 4, fb: ["mainrect", { f: 7 }] }), C(-40, 262, 215, { h: 240, rot: 4, fb: ["mainrect", { f: 5 }] }), { fil: { gris: 100, con: 115 }, mel: "multiply" }, "Image"),
      F(["sceau", { n: 18 }], C(400, 96, 170, { h: 170, rot: 12 }), C(78, 30, 92, { h: 92, rot: 12 }), c({ bg: R }, sansfin("balance", { amp: 6, dur: 5 })), "Pastille"),
      T("Dès<br>8 ans", C(400, 146, 170, { fs: 30, lh: 1.1, rot: 12 }), C(78, 55, 92, { fs: 17, lh: 1.1, rot: 12 }), "t5", { align: "center", color: W, gras: "800" }, "Âge"),
      L(C(-560, 836, 1120, { h: 8 }), M(562, { h: 6 }), { couleur: N, ep: 4, tremble: 3 }),
      T("<strong>12, 13, 14 mars</strong><br>20 h 30", C(-560, 862, 300), M(586), "t4", NOIR, "Dates"), T("Théâtre municipal<br>1, rue du Lieu", C(-180, 862, 340), M("+12"), "t4", NOIR, "Lieu"),
      B("Réserver", C(360, 866, 200, { h: 58 }), M(736, { h: 54 }), BT_NOIR()),
    ] }; }),

    section("papier-dechire", "Papier déchiré", "hero accueil collage papier image à gauche manuscrit", () => { const [a] = im(1, 8); return { h: 760, hm: 860, c: { dep: "hidden", bg: "#e9dcc1", tex: [Object.assign({}, GRAIN)] }, objets: [
      F(["dechire", { f: 12, n: 12, z: 4 }], G(-50, -40, 730, { h: 850, rot: -2 }), C(-215, -40, 430, { h: 440, rot: -2 }), { bg: W, omb: { x: 6, y: 10, f: 26, c: "#00000040", forme: true } }, "Papier"),
      I(a, G(-40, -40, 690, { h: 830, rot: -2, fb: ["dechire", { f: 13, n: 14, z: 2 }] }), C(-215, -40, 420, { h: 424, rot: -2, fb: ["dechire", { f: 11, n: 12, z: 2 }] }), {}, "Image"),
      T("Et si on<br>recommençait<br>tout ?", C(96, 130, 500, { fs: 92, lh: .96 }), M(420, { fs: 58, lh: .98 }), "t1", c(NOIR, { font: pol("Caveat"), gras: "700" }), "Grand titre"),
      T(COURT2, C(100, "+24", 420), M("+16"), "t5", NOIR, "Texte"),
      F("flechetordue", C(100, "+34", 110, { h: 78, sous: "Texte" }), CACHE, { bg: R }, "Flèche"),
      B("C'est par là", C(232, "+44", 200, { h: 56, rot: -2, sous: "Texte" }), M("+22", { w: 200, h: 54 }), BT_NOIR()),
    ] }; }),

    section("grande-diagonale", "Grande diagonale", "hero accueil biais penché image à droite ligne tordue", () => { const [a] = im(1, 5); return { h: 780, hm: 820, c: { dep: "hidden" }, objets: [
      I(a, D(0, 0, 760, { h: 780, bords: { gauche: { type: "penche", inc: -250 } } }), C(-195, 0, 390, { h: 380, bords: { bas: { type: "penche", inc: -70 } } }), {}, "Image"),
      L(D(470, -10, 290, { h: 800 }), C(-195, 300, 390, { h: 90 }), { pts: [[100, 0], [0, 100]], couleur: P3, ep: 6, tremble: 14, trn: 7 }, "Ligne tordue"),
      S("Compagnie, atelier, maison", C(-560, 180, 460), M(420)),
      T("Pencher<br>sans<br>tomber", C(-562, 214, 560, { fs: 112, lh: .98 }), M(448, { fs: 60, lh: 1 }), "t1", lettres({ s: { t: "penche" } }), "Grand titre"),
      T(COURT2, C(-556, "+26", 400), M("+16"), "t5", {}, "Texte"), B("Entrer", C(-556, "+28", 180, { h: 56 }), M("+22", { w: 180, h: 52 }), BT_PLEIN()),
    ] }; }),

    section("trois-biais", "Trois images en biais", "hero accueil trois photos penchées bande parallélogramme", () => { const a = im(3, 1); return { h: 800, hm: 760, objets: [
      ...[0, 1, 2].map(i => I(a[i], C(-700 + i * 434, 0, 540, { h: 430, fb: ["parallelo", { p: 34 }] }), C(-232 + i * 142, 0, 180, { h: 250, fb: ["parallelo", { p: 28 }] }), c(entre("monte", { del: i * .15 })), "Image " + (i + 1))),
      T("Trois façons d'entrer dans la danse", C(-560, 476, 760, { fs: 78, lh: 1.02 }), M(284, { fs: 46, lh: 1.04 }), "t1", {}, "Grand titre"),
      T(COURT2, C(240, 496, 320), M("+18"), "t5", {}, "Texte"), B("Choisir la sienne", C(240, "+24", 230, { h: 56 }), M("+22", { w: 230, h: 52 }), BT_PLEIN()),
    ] }; }),

    section("phrase-en-images", "Une phrase et ses images", "hero accueil typographie photos dans le texte pilule gélule", () => { const a = im(3, 2), t = (html, x, y, w, my, plus) => T(html, C(x, y, w, { fs: 122, lh: 1 }), M(my, { fs: 58, lh: 1 }), "t1", plus || {}, html); return { h: 720, hm: 700, objets: [
      t("On court", -560, 90, 560, 60), I(a[0], C(40, 96, 520, { h: 116 }), C(-165, 128, 330, { h: 84 }), { rayon: 80 }, "Image 1"),
      I(a[1], C(-560, 246, 330, { h: 116 }), C(-165, 300, 150, { h: 62 }), { rayon: 80 }, "Image 2"), t("on tombe", -200, 240, 760, 226),
      t("on rit", -560, 390, 420, 372), I(a[2], C(-120, 396, 430, { h: 116 }), C(0, 300, 165, { h: 62 }), { rayon: 80 }, "Image 3"), F("etoile4", C(350, 384, 130, { h: 130 }), C(70, 372, 70, { h: 70 }), c({ bg: R }, sansfin("tourne", { dur: 14 })), "Étoile"),
      T(COURT2, C(-556, 566, 480), M(460), "t5", {}, "Texte"), B("Et après ?", C(360, 572, 200, { h: 56 }), M("+22", { w: 200, h: 52 }), BT_PLEIN()),
    ] }; }),

    section("plein-cadre", "Plein cadre", "hero accueil photo plein écran titre en bas cinéma", () => { const [a] = im(1, 6); return { h: 820, hm: 720, c: { bgi: a, bgs: "cover", voile: "#0b0a1059" }, objets: [
      F("", E(380, { h: 440 }), Em(260, { h: 460 }), { deg: { a: 180, c1: "#0b0a1000", c2: "#0b0a10f2" } }, "Ombre"),
      T("La nuit<br>nous appartient", C(-562, 400, 1000, { fs: 124, lh: .96 }), M(330, { fs: 54, lh: 1 }), "t1", CL, "Grand titre"),
      L(C(-560, 690, 1120, { h: 2 }), M(486, { h: 2 }), { couleur: "#ffffff80", ep: 1.5 }),
      T("Création 2027", C(-560, 714, 300), M(504, { w: 160 }), "t5", CL, "Info 1"), T("Cirque et musique", C(-240, 714, 300), C(5, 504, 160), "t5", CL, "Info 2"), T("1 h 10, dès 8 ans", C(80, 714, 300), M(534, { w: 160 }), "t5", CL, "Info 3"),
      B("Voir la vidéo", C(360, 704, 200, { h: 52 }), M(590, { h: 54 }), BT_BLANC()),
    ] }; }),

    section("cadre-debordant", "Titre qui déborde du cadre", "hero accueil photo encadrée grand titre superposé élégant", () => { const [a] = im(1, 9); return { h: 820, hm: 640, objets: [
      I(a, C(-430, 70, 860, { h: 560 }), C(-165, 60, 330, { h: 400 }), {}, "Image"),
      F("", C(-404, 96, 808, { h: 508 }), C(-151, 74, 302, { h: 372 }), { bd: { e: 1.5, c: W } }, "Cadre"),
      T("Éblouissements", C(-640, 528, 1280, { fs: 176, lh: 1 }), C(-195, 410, 390, { fs: 52, lh: 1 }), "t1", c(mil, { ital: "italic", color: W, mel: "difference" }), "Grand titre"),
      S("Photographies, 2019 à 2027", C(-430, 722, 430), M(488), {}), T(COURT2, C(20, 716, 410), M("+10"), "t5", {}, "Texte"),
    ] }; }),

    section("signal-glitch", "Signal brouillé", "hero accueil glitch vidéo écran bug numérique noir", () => { const [a] = im(1, 11), m = (t, d, tel, plus) => T(t, Object.assign(d, { fs: 15, lh: 1.4 }), tel && Object.assign(tel, { fs: 12, lh: 1.4 }) || CACHE, "t5", c(CL, { font: pol("Space Mono") }, plus), t.slice(0, 12)); return { h: 780, hm: 680, c: { bg: N }, objets: [
      I(a, C(-470, 150, 940, { h: 480 }), C(-165, 130, 330, { h: 400 }), { fil: { gris: 100, con: 140, lum: 70 }, tex: [] }, "Image"),
      F("", C(-470, 150, 940, { h: 480 }), C(-165, 130, 330, { h: 400 }), { bg: "#9781ff40", mel: "screen", tex: [{ t: "lignes", f: 46, tl: 4, ep: 1.5 }] }, "Écran"),
      F("", C(-520, 236, 620, { h: 34 }), C(-195, 210, 220, { h: 18 }), { bg: R, mel: "screen" }, "Bande rose"), F("", C(-60, 508, 560, { h: 20 }), C(-20, 440, 215, { h: 12 }), { bg: "#22e6ff", mel: "screen" }, "Bande bleue"),
      T("Interférences", C(-640, 308, 1280, { fs: 150, lh: 1 }), C(-195, 296, 390, { fs: 54, lh: 1 }), "t1", c(mil, CL, { maj: "uppercase", lt: { t: "glitch", d: 3.5 } }, lettres({ b: { t: "glitch" } })), "Grand titre"),
      m("● REC", G(40, 34, 200), G(24, 28, 120), { color: "#ff4d5e" }), m("00:12:27:04", D(40, 34, 200), D(24, 28, 140), { align: "right" }), m("CAM 02 / PLATEAU", G(40, 714, 300)), m("SIGNAL PERDU, NE PAS QUITTER", D(40, 714, 400), null, { align: "right" }),
      B("Rétablir la liaison", C(-125, 664, 250, { h: 54 }), C(-125, 570, 250, { h: 52 }), { color: W, bd: { e: 1.5, c: W }, font: pol("Space Mono"), sv: { bg: W, color: N } }),
    ] }; }),

    section("titre-qui-defile", "Titre géant qui défile", "hero accueil marquee bandeau défilant énorme animé", () => { const [a] = im(1, 0, "debout"), d = (t, v, plus) => ({ texte: t, sep: "✳", vitesse: v, gap: 50, sens: plus }); return { h: 800, hm: 660, objets: [
      X("defilant", d("Grand spectacle", 90), E(120, { h: 230, fs: 210, lh: 1.05 }), Em(110, { h: 110, fs: 96, lh: 1.05 }), { st: "t1" }, "Titre qui défile"),
      I(a, C(-180, 90, 360, { h: 500, rot: -3 }), C(-88, 96, 176, { h: 250, rot: -3 }), {}, "Image"),
      X("defilant", d("Petits moyens", 70, "d"), E(360, { h: 230, fs: 210, lh: 1.05 }), Em(230, { h: 110, fs: 96, lh: 1.05 }), { st: "t1", lt: { t: "creux", e: 1.2 } }, "Titre en creux"),
      T(COURT2, C(-560, 660, 460), M(440), "t5", {}, "Texte"), B("Découvrir", C(360, 664, 200, { h: 56 }), M("+20", { w: 200, h: 52 }), BT_PLEIN()),
    ] }; }),

    section("collage-photos", "Collage de photos", "hero accueil polaroid scotch collage carnet manuscrit", () => { const a = im(3, 4), pola = (i, d, m, r) => [F("", C(d[0], d[1], d[2], { h: d[2] * 1.18, rot: r }), C(m[0], m[1], m[2], { h: m[2] * 1.18, rot: r }), { bg: W, omb: { x: 0, y: 10, f: 30, c: "#00000038" } }, "Papier " + (i + 1)), I(a[i], C(d[0] + d[2] * .05, d[1] + d[2] * .05, d[2] * .9, { h: d[2] * .9, rot: r }), C(m[0] + m[2] * .05, m[1] + m[2] * .05, m[2] * .9, { h: m[2] * .9, rot: r }), {}, "Photo " + (i + 1)), F("scotch", C(d[0] + d[2] / 2 - 60, d[1] - 18, 120, { h: 36, rot: r - 5 }), C(m[0] + m[2] / 2 - 36, m[1] - 10, 72, { h: 22, rot: r - 5 }), { bg: "#ffd23fb3" }, "Scotch " + (i + 1))]; return { h: 800, hm: 860, c: { bg: PAPIER, tex: [Object.assign({}, GRAIN)] }, objets: [
      ...pola(0, [60, 60, 300], [-160, 50, 170], -7), ...pola(1, [300, 210, 320], [0, 110, 170], 6), ...pola(2, [20, 400, 280], [-130, 262, 160], 3),
      T("Un peu de nous, <mark>beaucoup</mark> de vous".replace(/<\/?mark>/g, ""), C(-560, 150, 520, { fs: 88, lh: 1.02 }), M(500, { fs: 50, lh: 1.02 }), "t1", NOIR, "Grand titre"),
      T("Les coulisses, les copains, les fous rires et le reste. À feuilleter sans ordre.", C(-556, "+22", 420, { fs: 30, lh: 1.25 }), M("+14", { fs: 25, lh: 1.25 }), "t4", c(NOIR, { font: pol("Caveat"), gras: "600" }), "Mot écrit à la main"),
      B("Ouvrir l'album", C(-556, "+28", 210, { h: 56 }), M("+20", { w: 210, h: 52 }), BT_NOIR()),
    ] }; }),

    section("date-geante", "La date en géant", "hero accueil date événement chiffre énorme billetterie", () => { const [a] = im(1, 7); return { h: 740, hm: 800, objets: [
      F("", G(0, 0, 700, { h: 740, bords: { droite: { type: "penche", inc: 110 } } }), C(-195, 0, 390, { h: 400, bords: { bas: { type: "penche", inc: 46 } } }), { bg: P3 }, "Fond"),
      I(a, D(0, 0, 690, { h: 740, bords: { gauche: { type: "penche", inc: -110 } } }), C(-195, 352, 390, { h: 210, bords: { haut: { type: "penche", inc: 46 } } }), {}, "Image"),
      T("21", C(-580, 40, 600, { fs: 470, lh: .9 }), M(20, { fs: 270, lh: .9 }), "t1", c(NOIR, { ls: -12, gras: "800" }), "Jour"),
      T("mars, 20 h 30", C(-556, 482, 520, { fs: 62, lh: 1 }), M(270, { fs: 42, lh: 1 }), "t1", NOIR, "Mois"),
      T("Théâtre municipal, entrée libre", C(-554, 566, 500), M(322), "t4", NOIR, "Lieu"),
      F("bancal", C(170, 560, 420, { h: 150 }), C(-180, 590, 360, { h: 176 }), { bg: N }, "Carton"), T("Une seule fois", C(210, 588, 340, { fs: 34, lh: 1.1 }), C(-150, 616, 300, { fs: 29, lh: 1.1 }), "t2", CL, "Titre"), B("Je viens", C(210, 636, 150, { h: 48 }), C(-150, "+16", 150, { h: 48 }), BT_PLEIN()),
    ] }; }),

    section("jonglage", "Lettres et balles", "hero accueil jonglage balles couleurs animé joyeux enfants", () => { const b = (x, y, t, col, del, mx, my, mt) => F("ellipse", C(x, y, t, { h: t }), C(mx, my, mt, { h: mt }), c({ bg: col }, sansfin("rebond", { amp: 46, dur: 1.9, del })), "Balle"); return { h: 700, hm: 620, c: { bg: V }, bords: { bas: { type: "main", amp: 34, n: 11, graine: 4 } }, objets: [
      L(C(-440, 60, 880, { h: 260 }), C(-150, 50, 300, { h: 130 }), { pts: [[0, 100], [50, 0], [100, 100]], courbe: true, couleur: "#ffffff73", ep: 3, trait: "points" }, "Trajectoire"),
      b(-470, 300, 64, R, 0, -165, 160, 34), b(-262, 150, 64, JAUNE, .25, -98, 88, 34), b(-32, 64, 64, W, .5, -17, 44, 34), b(198, 150, 64, P3, .75, 64, 88, 34), b(406, 300, 64, R, 1, 131, 160, 34),
      T("Hop !", C(-560, 230, 1120, { fs: 220, lh: 1 }), M(190, { fs: 120, lh: 1 }), "t1", c(mil, CL, lettres({ e: { t: "tombe" }, b: { t: "jongle", k: 40 } })), "Grand titre"),
      T("Le rendez-vous de celles et ceux qui ne tiennent pas en place.", C(-320, 478, 640), M(336), "t4", c(mil, CL), "Sous-titre"), B("Attraper une place", C(-130, 566, 260, { h: 58 }), C(-125, "+24", 250, { h: 54 }), BT_ROND(JAUNE, N)),
    ] }; }),

    section("presque-rien", "Presque rien", "hero accueil minimal vide épuré silence coins", () => { const t = (html, d, m, plus) => T(html, d, m, "t5", plus || {}, html); return { h: 780, hm: 620, objets: [
      t("Nom du lieu", G(40, 36, 260), G(24, 28, 160)), t("46° 12′ nord<br>6° 08′ est", D(40, 36, 260), D(24, 28, 150), { align: "right" }),
      T("silence", C(-400, 300, 800, { fs: 132, lh: 1 }), M(230, { fs: 76, lh: 1 }), "t1", c(mil, { gras: "300", ls: 14 }, lettres({ e: { t: "fondu", dur: 1.6, ecart: 160 } })), "Mot"),
      L(C(-1, 470, 2, { h: 130 }), C(-1, 340, 2, { h: 90 }), { pts: [[50, 0], [50, 100]], couleur: P3, ep: 2 }, "Trait"),
      t("Ouvert du mercredi<br>au dimanche", G(40, 700, 300), G(24, 540, 170)), B("Entrer ↓", D(40, 712, 120, { h: 32 }), D(24, 548, 120, { h: 32 }), BT_LIEN()),
    ] }; }),

    section("marches", "Photos en escalier", "hero accueil quatre photos colonnes marches escalier", () => { const a = im(4, 3, "debout"); return { h: 780, hm: 800, c: {}, objets: [
      ...[0, 1, 2, 3].map(i => I(a[i], C(-640 + i * 320, 560 - i * 140, 320, { h: 220 + i * 140 }), C(-195 + i * 97.5, 560 - i * 62, 98, { h: 240 + i * 62 }), c(entre("monte", { del: i * .12, dy: 120 })), "Image " + (i + 1))),
      T("Une marche<br>après l'autre", C(-562, 60, 760, { fs: 84, lh: 1 }), M(60, { fs: 48, lh: 1.02 }), "t1", {}, "Grand titre"), T(COURT2, C(-556, "+16", 520), M("+14"), "t5", {}, "Texte"), B("Monter", C(-556, "+20", 150, { h: 50 }), M("+18", { w: 150, h: 50 }), BT_PLEIN()),
    ] }; }),

    section("image-ronde", "Grand rond", "hero accueil cercle rond image titre par-dessus pastille qui tourne", () => { const [a] = im(1, 10); return { h: 800, hm: 640, objets: [
      I(a, C(-290, 90, 620, { h: 620 }), C(-140, 70, 290, { h: 290 }), { rond: true }, "Image"),
      T("Tourner", C(-600, 190, 900, { fs: 190, lh: 1 }), M(120, { fs: 84, lh: 1 }), "t1", c({ color: W, mel: "difference" }), "Mot 1"), T("en rond", C(-180, 400, 800, { fs: 190, lh: 1 }), M(236, { fs: 84, lh: 1 }), "t1", c({ color: W, mel: "difference", align: "right" }), "Mot 2"),
      F(["soleil", { n: 20 }], C(330, 560, 160, { h: 160 }), C(70, 330, 92, { h: 92 }), c({ bg: R }, sansfin("tourne", { dur: 18 })), "Pastille"), T("Entrée<br>libre", C(330, 612, 160, { fs: 24, lh: 1.15 }), C(70, 358, 92, { fs: 15, lh: 1.15 }), "t5", c(mil, CL, { gras: "800" }), "Mot sur la pastille"),
      T(COURT2, C(-600, 620, 300), M(440), "t5", {}, "Texte"),
    ] }; }),

    section("jour-et-nuit", "Jour et nuit", "hero accueil deux couleurs coupé en deux contraste biais", () => ({ h: 760, hm: 760, c: { bg: P3 }, objets: [
      F("", D(0, 0, 760, { h: 760, bords: { gauche: { type: "penche", inc: -240 } } }), C(-195, 340, 390, { h: 420, bords: { haut: { type: "penche", inc: -80 } } }), { bg: V }, "Nuit"),
      F(["soleiltraits", {}], C(-560, 90, 170, { h: 170 }), C(-165, 50, 90, { h: 90 }), c({ bg: N }, sansfin("tourne", { dur: 30 })), "Soleil"), F("croissant", C(440, 90, 120, { h: 150 }), C(100, 420, 62, { h: 78 }), c({ bg: JAUNE }, sansfin("balance", { amp: 7, dur: 6 })), "Lune"),
      T("Le jour", C(-564, 300, 520, { fs: 118, lh: 1 }), M(158, { fs: 72, lh: 1 }), "t1", NOIR, "Mot 1"), T("Les ateliers, les enfants, le café du coin.", C(-560, "+22", 320), M("+14", { w: 250 }), "t5", NOIR, "Texte 1"), B("Voir les ateliers", C(-560, "+22", 210, { h: 52 }), M("+14", { w: 200, h: 48 }), BT_NOIR()),
      T("La nuit", C(90, 300, 470, { fs: 118, lh: 1 }), M(508, { fs: 72, lh: 1 }), "t1", c(CL, { align: "right" }), "Mot 2"), T("Les spectacles, la musique, le bar qui ne ferme pas.", C(260, "+22", 300), C(-85, "+14", 250), "t5", c(CL, { align: "right" }), "Texte 2"), B("Voir les spectacles", C(340, "+22", 220, { h: 52 }), C(-45, "+14", 210, { h: 48 }), BT_BLANC()),
    ] })),

    section("une-de-journal", "Une de journal", "hero accueil presse gazette journal colonnes noir et blanc actualité", () => { const [a] = im(1, 2), SF = pol("Playfair Display"), t = (html, d, m, plus, nom) => T(html, d, m, "t5", c(NOIR, { font: pol("Libre Baskerville") }, plus), nom); return { h: 0, hb: 80, hm: 0, hbm: 50, c: { bg: "#f6f1e6", tex: [Object.assign({}, GRAIN)] }, objets: [
      t("Samedi 21 mars 2027", C(-560, 46, 300, { fs: 14 }), CACHE, {}, "Date"), t("Numéro 12", C(260, 46, 300, { fs: 14 }), CACHE, { align: "right" }, "Numéro"),
      T("La Gazette du quartier", C(-560, 70, 1120, { fs: 92, lh: 1.1 }), M(34, { fs: 40, lh: 1.05 }), "t1", c(mil, NOIR, { font: SF, gras: "900" }), "Nom du journal"),
      L(C(-560, "+10", 1120, { h: 8, sous: "Nom du journal" }), M("+10", { h: 6, sous: "Nom du journal" }), { couleur: N, ep: 4 }, "Filet 1"), L(C(-560, "+18", 1120, { h: 2, sous: "Nom du journal" }), M("+18", { h: 2, sous: "Nom du journal" }), { couleur: N, ep: 1.2 }, "Filet 2"),
      T("Ils montent un théâtre dans un garage", C(-560, "+48", 660, { fs: 62, lh: 1.05, sous: "Nom du journal" }), M("+36", { fs: 36, lh: 1.08, sous: "Nom du journal" }), "t1", c(NOIR, { font: SF, gras: "700" }), "Gros titre"),
      t("On voulait juste ranger les vélos. Six mois plus tard, la salle affiche complet trois soirs par semaine, et la rue entière s'y retrouve. Reportage dans le garage le plus bruyant du canton, entre une perceuse, deux accordéons et une soupe qui n'attend personne. L'histoire commence un dimanche de pluie, comme souvent.", C(-560, "+24", 660, { fs: 18.5, lh: 1.6, sous: "Gros titre" }), M("+16", { fs: 15, lh: 1.6 }), { cols: 2, colg: 32, colsm: 1, lett: { n: 3, m: 8 } }, "Article"),
      I(a, C(150, "+54", 410, { h: 330, sous: "Nom du journal" }), M("+20", { h: 230 }), { fil: { gris: 100, con: 120 }, tex: [] }, "Photo"), t("La troupe au complet, un soir de générale.", C(150, "+10", 410, { fs: 13, sous: "Photo" }), M("+6", { fs: 12 }), { ital: "italic" }, "Légende"),
      B("Lire la suite, page 3", C(150, "+20", 240, { h: 50, sous: "Légende" }), M("+20", { w: 240, h: 50 }), { color: N, bd: { e: 1.5, c: N }, font: pol("Libre Baskerville") }),
    ] }; }),

    section("grand-billet", "Grand billet", "hero accueil billet ticket entrée réservation cirque", () => ({ h: 720, hm: 720, c: { deg: { a: 120, c1: R, c2: V } }, objets: [
      F("tickettalon", C(-540, 130, 1080, { h: 460, rot: -3 }), C(-170, 50, 340, { h: 610, rot: -1.5, fb: ["arrondi", {}] }), { bg: PAPIER, tex: [Object.assign({}, GRAIN)], omb: { x: 0, y: 24, f: 50, c: "#00000066", forme: true } }, "Billet"),
      S("Entrée, placement libre", C(-470, 210, 500, { rot: -3 }), C(-140, 96, 280), { color: R }),
      T("Bon pour<br>une soirée", C(-474, 236, 700, { fs: 104, lh: .98, rot: -3 }), C(-140, 122, 280, { fs: 50, lh: 1 }), "t1", NOIR, "Grand titre"),
      T("À présenter à l'entrée, plié, froissé, mais avec le sourire.", C(-456, 470, 480, { rot: -3 }), C(-140, "+16", 280), "t5", NOIR, "Texte"),
      F(["bandesvert", { c: 18, e: 3 }], C(322, 222, 166, { h: 70, rot: -3 }), C(-140, 410, 280, { h: 50 }), { bg: N }, "Code-barres"), T("N° 00427", C(326, 314, 166, { fs: 24, rot: -3 }), C(-140, 474, 280, { fs: 20 }), "t5", c(NOIR, { font: pol("Space Mono"), align: "center" }), "Numéro"),
      B("Composter", C(332, 396, 160, { h: 58, rot: -3 }), C(-140, 540, 280, { h: 54 }), BT_NOIR()),
    ] })),

    section("enseigne-neon", "Enseigne au néon", "hero accueil néon bar nuit mur de briques lumière", () => ({ h: 740, hm: 620, c: { dep: "hidden", bg: "#150c22" }, objets: [
      F(["briques", { c: 11, k: 13, e: 2 }], E(-6, { h: 752 }), Em(-6, { h: 632, fb: ["briques", { c: 4, k: 12, e: 2 }] }), { bg: "#241536" }, "Mur de briques"),
      F("ellipse", C(-620, 40, 1240, { h: 640 }), C(-260, 40, 520, { h: 480 }), { deg: { t: "rad", x: 50, y: 50, c1: "#ed11ff4d", c2: "#ed11ff00", p1: 0, p2: 68 } }, "Lueur"),
      T("Chez Lulu", C(-600, 214, 1200, { fs: 200, lh: 1.05 }), M(160, { fs: 84, lh: 1.05 }), "t1", c(mil, { color: W, font: pol("Pacifico"), gras: "400", lt: { t: "tube", e: 2, f: 130 } }, lettres({ e: { t: "neon" } })), "Enseigne"),
      F("flechecourbe", C(330, 100, 150, { h: 130, rot: 20 }), C(90, 90, 70, { h: 62, rot: 20 }), c({ bg: P3 }, sansfin("clignote", { amp: 80, dur: 1.8 })), "Flèche"),
      T("Ouvert jusqu'à tard", C(-300, 470, 600, { fs: 40, lh: 1.2 }), M(290, { fs: 27, lh: 1.2 }), "t4", c(mil, { color: W, lt: { t: "neon", f: 70 } }), "Sous-titre"),
      B("La carte et les concerts", C(-145, 578, 290, { h: 56 }), C(-140, 420, 280, { h: 54 }), { color: W, rayon: 40, bd: { e: 2, c: P3 }, omb: { x: 0, y: 0, f: 26, c: P3 } }),
    ] })),

    section("sur-un-fil", "Sur un fil", "hero accueil funambule équilibre corde cirque ligne", () => ({ h: 740, hm: 640, c: { deg: { a: 180, c1: P3, c2: "#fff3e0" } }, objets: [
      F("ellipse", C(250, 90, 190, { h: 190 }), C(74, 26, 84, { h: 84 }), { bg: "#fff7e6" }, "Soleil"),
      T("Tenir<br>à un fil", C(-560, 110, 760, { fs: 130, lh: .96 }), M(80, { fs: 72, lh: .98 }), "t1", c(NOIR, lettres({ b: { t: "fil", k: 60 } })), "Grand titre"),
      L(E(404, { h: 120 }), Em(330, { h: 80 }), { pts: [[0, 0], [50, 70], [100, 10]], courbe: true, couleur: N, ep: 4, tremble: 3, trn: 9 }, "Fil"),
      F("monocycle", C(190, 276, 118, { h: 190 }), C(30, 262, 72, { h: 116 }), c({ bg: N }, sansfin("balance", { amp: 7, dur: 2.8 })), "Monocycle"),
      F("mouette", C(-60, 300, 70, { h: 34 }), CACHE, c({ bg: N }, sansfin("flotte", { amp: 10 })), "Oiseau"), F("mouette", C(470, 220, 46, { h: 24 }), C(120, 200, 34, { h: 18 }), c({ bg: N }, sansfin("flotte", { amp: 14, dur: 5 })), "Oiseau"),
      T(COURT2, C(-556, 560, 480), M(432), "t5", NOIR, "Texte"), B("Traverser", C(380, 568, 180, { h: 56 }), M("+18", { w: 180, h: 52 }), BT_NOIR()),
    ] })),

    section("mots-empiles", "Mots empilés", "hero accueil bandes de couleur tordues typographie manifeste", () => { const l = [["Jouer", P3, N, -2, 560, 0], ["Rater", N, W, 1.5, 620, 90], ["Rire", R, W, -1, 430, 30], ["Recommencer", JAUNE, N, 2, 1060, 60]]; return { h: 800, hm: 640, objets: [
      ...l.flatMap(([mot, bg, co, r, w, x], i) => [F(["bancal", { f: 16, z: i + 2 }], C(-570 + x, 70 + i * 146, w, { h: 150, rot: r }), C(-180 + x / 4, 50 + i * 92, Math.min(350, w * .5), { h: 92, rot: r }), c({ bg }, entre(i % 2 ? "versGauche" : "versDroite", { del: i * .12 })), "Bande " + (i + 1)), T(mot, C(-534 + x, 76 + i * 146, Math.min(w + 60, 1090 - x), { fs: 122, lh: 1.08, rot: r }), C(-164 + x / 4, 58 + i * 92, 340 - x / 4, { fs: i === 3 ? 47 : 62, lh: 1.15, rot: r }), "t1", c({ color: co, blanc: "nowrap" }, entre(i % 2 ? "versGauche" : "versDroite", { del: i * .12 })), "Mot " + (i + 1))]),
      T(COURT2, C(-560, 690, 480), M(452), "t5", {}, "Texte"), B("Par ici", C(400, 694, 160, { h: 56 }), M("+18", { w: 160, h: 52 }), BT_PLEIN()),
    ] }; }),
  ], "Grandes ouvertures");
})();
