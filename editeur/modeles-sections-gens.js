/* Origami Atelier : les modèles de sections, « Vidéo et son », « Équipe », « Presse et témoignages ». Écrites avec MSX (modeles-sections.js), comme les
   grandes ouvertures. Les portraits d'exemple sont dessinés (images-exemple.js) : ils prennent les couleurs du site. */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, defile, lettres, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const PAPIER = "#f3ead7", JAUNE = "#ffd23f", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 }, im = (n, i, genre) => imagesModele(n, { i, genre }), gens = (n, i) => im(n, i || 0, "portrait");
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" }, BT_NOIR = { bg: N, color: W, gras: "600" };
  const ombre = (y, f, a) => ({ omb: { x: 0, y: y || 14, f: f || 34, c: a || "#0000004d" } }), HV = (...l) => ({ sv: Object.assign({ duree: 350 }, ...l) });
  const film = (poster, plus) => Object.assign({ source: "youtube", url: "", commandes: true, auclic: true, poster, fit: "cover", pt: 84, pf: P3, pc: N }, plus), NOMS = ["Camille Roy", "Sacha Blanc", "Alix Morel", "Noa Favre", "Charlie Perrin", "Lou Girard", "Andrea Conti", "Maé Dubois"], ROLES = ["Mise en scène", "Jeu, acrobatie", "Musique", "Lumière", "Costumes", "Production", "Régie", "Scénographie"];

  ajouteModeles("Sections", [
    section("cinema", "Salle de cinéma", "vidéo film bande annonce teaser rideau écran projection", () => { const [a] = im(1, 6); return { h: 800, hm: 560, c: { dep: "hidden", deg: { a: 180, c1: "#1a0710", c2: "#060305" } }, objets: [
      F("", G(0, 0, 130, { h: 800, bords: { droite: { type: "vague", amp: 16, n: 3 } } }), G(-26, 0, 50, { h: 560 }), { deg: { a: 90, c1: "#7a0f22", c2: "#c81e3c" }, tex: [{ t: "lignes", a: 90, tl: 34, ep: 13, f: 34 }] }, "Rideau gauche"), F("", D(0, 0, 130, { h: 800, bords: { gauche: { type: "vague", amp: 16, n: 3 } } }), D(-26, 0, 50, { h: 560 }), { deg: { a: 270, c1: "#7a0f22", c2: "#c81e3c" }, tex: [{ t: "lignes", a: 90, tl: 34, ep: 13, f: 34 }] }, "Rideau droit"),
      T("La bande-annonce", C(-400, 46, 800, { fs: 44 }), C(-150, 40, 300, { fs: 31 }), "t2", c(mil, CL), "Titre"),
      X("film", film(a), C(-430, 124, 860, { h: 484 }), C(-150, 100, 300, { h: 200 }), { omb: { x: 0, y: 0, f: 90, c: "#ffffff40" } }, "Vidéo"),
      ...[0, 1].flatMap(r => Array.from({ length: 9 }, (_, i) => F("", C(-540 + i * 122 + r * -40, 672 + r * 56, 104, { h: 150 }), i < 4 ? C(-190 + i * 98 - r * 22, 420 + r * 54, 84, { h: 130 }) : CACHE, { bg: r ? "#2a0a14" : "#4b1020", rayon: 34 }, "Fauteuil"))),
      T("3 minutes 12, avec le son bien fort.", C(-300, 624, 600), C(-150, 318, 300), "t5", c(mil, CL), "Texte"),
    ] }; }),

    section("vieille-tele", "Vieille télé", "vidéo télévision rétro écran antenne poste vintage", () => { const [a] = im(1, 4); return { h: 720, hm: 0, hbm: 56, c: { bg: JAUNE }, objets: [
      L(C(-420, 60, 130, { h: 110 }), C(-90, 46, 80, { h: 60 }), { pts: [[0, 0], [100, 100]], couleur: N, ep: 5 }, "Antenne 1"), L(C(-290, 40, 110, { h: 130 }), C(-10, 36, 70, { h: 70 }), { pts: [[100, 0], [0, 100]], couleur: N, ep: 5 }, "Antenne 2"),
      F("", C(-570, 165, 620, { h: 440 }), C(-172, 104, 344, { h: 264 }), c({ bg: "#8a4b22", rayon: 40, tex: [{ t: "fibres", f: 34 }] }, ombre(20, 40)), "Poste"), F("", C(-540, 196, 462, { h: 378 }), C(-156, 120, 250, { h: 232 }), { bg: N, rayon: 50 }, "Cadre"),
      X("film", film(a, { pt: 74, pf: W }), C(-524, 212, 430, { h: 346 }), C(-148, 128, 234, { h: 216 }), { rayon: 44 }, "Vidéo"), F("ellipse", C(-50, 230, 68, { h: 68 }), C(108, 140, 44, { h: 44 }), { bg: PAPIER }, "Bouton 1"), F("ellipse", C(-50, 320, 68, { h: 68 }), C(108, 196, 44, { h: 44 }), { bg: PAPIER }, "Bouton 2"), F(["bandesvert", { c: 7, e: 50 }], C(-50, 430, 68, { h: 120 }), C(108, 262, 44, { h: 76 }), { bg: N, op: .6 }, "Haut-parleur"),
      F("", C(-480, 605, 40, { h: 60 }), C(-130, 368, 24, { h: 24 }), { bg: N }, "Pied 1"), F("", C(-80, 605, 40, { h: 60 }), C(106, 368, 24, { h: 24 }), { bg: N }, "Pied 2"),
      T("Ne changez pas de chaîne", C(120, 220, 440, { fs: 60, lh: 1.04 }), M(420, { fs: 40, lh: 1.06 }), "t1", NOIR, "Titre"), T("Extraits, répétitions et ratés, diffusés sans interruption depuis le garage.", C(122, "+20", 400), M("+12"), "t5", NOIR, "Texte"), B("Toutes les vidéos", C(122, "+28", 220, { h: 54 }), M("+20", { w: 220, h: 52 }), BT_NOIR),
    ] }; }),

    section("video-et-liste", "Vidéo et programme", "vidéo chapitres liste épisodes série extraits", () => { const a = im(4, 2), l = ["Le montage", "La première", "La tournée"]; return { h: 660, hm: 0, hbm: 56, objets: [
      S("En vidéo", C(-560, 64, 400), M(50)), T("Trois films courts", C(-562, "+8", 700), M("+6"), "t2", {}, "Titre"),
      X("film", film(a[0]), C(-560, 176, 720, { h: 405 }), M("+20", { h: 190 }), { rayon: 6 }, "Vidéo"),
      ...l.flatMap((t, i) => [I(a[i + 1], C(200, 176 + i * 140, 170, { h: 124 }), M(i ? "+16" : "+22", { w: 110, h: 78, sous: i ? "Vignette " + i : "Vidéo" }), c({ rayon: 6 }, HV({ sc: 1.04 })), "Vignette " + (i + 1)), T("<strong>" + t + "</strong><br>" + [3, 7, 12][i] + " min", C(390, 208 + i * 140, 180), C(-38, "+14", 200, { dans: "Vignette " + (i + 1), hors: 1 }), "t5", {}, "Film " + (i + 1))]),
    ] }; }),

    section("video-fond-titre", "Vidéo et titre en travers", "vidéo grand titre diagonale ruban", () => { const [a] = im(1, 9); return { h: 760, hm: 480, c: { bg: V }, objets: [
      X("film", film(a, { pt: 96, pf: W }), C(-480, 110, 960, { h: 540 }), C(-165, 120, 330, { h: 240 }), ombre(24, 60, "#00000080"), "Vidéo"),
      X("defilant", { texte: "Regarder\nÉcouter\nRecommencer", sep: "✺", vitesse: 70, gap: 40 }, C(-900, 70, 1800, { fs: 44, lh: 1.2, pt: 12, pb: 12, rot: -3 }), C(-300, 66, 600, { fs: 26, lh: 1.2, pt: 8, pb: 8, rot: -3 }), { bg: R, color: W, gras: "800" }, "Ruban 1"), X("defilant", { texte: "Plein écran\nAvec le son", sep: "✺", vitesse: 60, gap: 40, sens: "d" }, C(-900, 612, 1800, { fs: 44, lh: 1.2, pt: 12, pb: 12, rot: 2 }), C(-300, 338, 600, { fs: 26, lh: 1.2, pt: 8, pb: 8, rot: 2 }), { bg: JAUNE, color: N, gras: "800" }, "Ruban 2"),
    ] }; }),

    section("cassette", "Cassette", "son musique album audio écouter podcast extraits rétro", () => ({ h: 620, hm: 0, hbm: 56, c: { bg: PAPIER }, objets: [
      F("", C(-560, 110, 580, { h: 370, rot: -4 }), C(-165, 50, 330, { h: 214, rot: -4 }), c({ bg: N, rayon: 18 }, ombre(18, 36)), "Cassette"), F("", C(-524, 136, 508, { h: 250, rot: -4 }), C(-146, 64, 290, { h: 146, rot: -4 }), { bg: P3, rayon: 10 }, "Étiquette"), F("", C(-524, 190, 508, { h: 20, rot: -4 }), C(-146, 94, 290, { h: 12, rot: -4 }), { bg: R }, "Bande 1"), F("", C(-524, 216, 508, { h: 20, rot: -4 }), C(-146, 110, 290, { h: 12, rot: -4 }), { bg: JAUNE }, "Bande 2"),
      T("Face A, les chansons", C(-506, 148, 470, { fs: 30, lh: 1.1, rot: -4 }), C(-136, 68, 270, { fs: 18, lh: 1.1, rot: -4 }), "t5", c(NOIR, { font: pol("Permanent Marker") }), "Nom"),
      F("", C(-420, 262, 300, { h: 96, rot: -4 }), C(-86, 136, 172, { h: 58, rot: -4 }), { bg: N, rayon: 50 }, "Fenêtre"), F("asterisque", C(-400, 274, 72, { h: 72 }), C(-76, 144, 42, { h: 42 }), c({ bg: W }, sansfin("tourne", { dur: 6 })), "Bobine 1"), F("asterisque", C(-212, 262, 72, { h: 72 }), C(34, 136, 42, { h: 42 }), c({ bg: W }, sansfin("tourne", { dur: 6 })), "Bobine 2"),
      T("La bande-son", C(90, 130, 470, { fs: 62, lh: 1.05 }), M(300, { fs: 44, lh: 1.05 }), "t1", NOIR, "Titre"), T("Douze morceaux enregistrés dans la cuisine, avec les vraies casseroles. Choisis un son dans le volet de droite et il se lira ici.", C(92, "+18", 440), M("+12"), "t5", NOIR, "Texte"),
      X("son", { src: "", titre: "Premier extrait", tt: 17, tc: R }, C(92, "+22", 440, { he: 80 }), M("+18", { he: 80 }), NOIR, "Lecteur"), B("Tout l'album", C(92, "+26", 180, { h: 54 }), M("+20", { w: 180, h: 52 }), BT_NOIR),
    ] })),
  ], "Vidéo et son");

  ajouteModeles("Sections", [
    section("equipe-formes", "Portraits en couleurs", "équipe portraits noir et blanc aplats couleurs formes artistes", () => { const a = gens(4), co = [P3, R, JAUNE, P3], fo = ["ellipse", ["tache", {}], ["arche", {}], ["sceau", { n: 14 }]]; return { h: 0, hb: 80, hm: 0, hbm: 56, objets: [
      T("Les gens", C(-560, 64, 600, { fs: 78, lh: 1 }), M(48, { fs: 54, lh: 1 }), "t1", {}, "Titre"),
      ...a.flatMap((src, i) => { const p = q => Object.assign(q, typeof fo[i] === "string" ? { forme: fo[i] } : { fb: fo[i] }), x = -560 + i * 287, mx = -165 + (i % 2) * 172, my = 130 + Math.floor(i / 2) * 260; return [F("", p(C(x, 190 + (i % 2) * 40, 258, { h: 258 })), p(C(mx, my, 158, { h: 158 })), { bg: co[i] }, "Forme " + (i + 1)), I(src, p(C(x + 10, 200 + (i % 2) * 40, 238, { h: 238 })), p(C(mx + 6, my + 6, 146, { h: 146 })), HV({ rot: 4, sc: 1.05 }), "Portrait " + (i + 1)),
        T(NOMS[i], C(x, 462 + (i % 2) * 40, 258, { fs: 25, lh: 1.2 }), C(mx, my + 166, 158, { fs: 20, lh: 1.2 }), "t3", mil, "Nom " + (i + 1)), T(ROLES[i], C(x, 496 + (i % 2) * 40, 258), C(mx, my + 194, 158, { fs: 14.5 }), "t5", mil, "Rôle " + (i + 1))]; }),
    ] }; }),

    section("equipe-trombinoscope", "Trombinoscope", "équipe école photo de classe petites photos grille passeport", () => { const a = gens(8); return { h: 760, hm: 940, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      T("Photo de classe", C(-560, 54, 700, { fs: 66, lh: 1.05 }), M(40, { fs: 42, lh: 1.05 }), "t1", NOIR, "Titre"), T("promotion 2027", C(280, 78, 280, { fs: 34, lh: 1, rot: -3 }), C(-20, 88, 190, { fs: 26, lh: 1, rot: -3 }), "t5", { color: R, font: pol("Caveat"), gras: "700", align: "right" }, "Note"),
      ...a.flatMap((src, i) => { const r = [-2, 1, 2, -1, 2, -2, 1, -1][i], x = -560 + (i % 4) * 286, y = 160 + Math.floor(i / 4) * 290, mx = -165 + (i % 2) * 172, my = 136 + Math.floor(i / 2) * 194; return [F("", C(x, y, 262, { h: 262, rot: r }), C(mx, my, 158, { h: 178, rot: r }), c({ bg: W }, ombre(6, 16, "#0000002e")), "Carte " + (i + 1)), I(src, C(x + 12, y + 12, 238, { h: 190, rot: r }), C(mx + 8, my + 8, 142, { h: 118, rot: r }), { fil: { sat: 80 } }, "Portrait " + (i + 1)), T(NOMS[i] + "<br>" + ROLES[i], C(x + 12, y + 208, 238, { fs: 23, lh: 1, rot: r }), C(mx + 8, my + 132, 142, { fs: 19, lh: 1, rot: r }), "t5", c(NOIR, mil, { font: pol("Caveat"), gras: "600" }), "Nom " + (i + 1))]; }),
    ] }; }),

    section("equipe-liste", "Noms géants et visages au survol", "équipe liste typographie grands noms survol image minimal", () => { const a = gens(5); return { h: 660, hm: 0, hbm: 60, objets: [
      S("Sur scène et derrière", C(-560, 70, 500), M(50)),
      ...[0, 1, 2, 3, 4].flatMap(i => [L(C(-560, 110 + i * 100, 1120, { h: 2 }), M(i ? "+14" : "+16", { h: 2, sous: i ? "Nom " + i : "Surtitre" }), { couleur: "#ffffff40", ep: 1 }, "Trait " + (i + 1)), T(NOMS[i], C(-562, 126 + i * 100, 760, { fs: 64, lh: 1.1 }), M(i ? "+26" : "+28", { w: 250, fs: 32, lh: 1.15, sous: i ? "Nom " + i : "Surtitre" }), "t1", HV({ color: P3, dx: 24 }), "Nom " + (i + 1)), T(ROLES[i], C(200, 148 + i * 100, 220), CACHE, "t5", {}, "Rôle " + (i + 1)), I(a[i], C(470, 118 + i * 100, 84, { h: 84 }), C(109, "-4", 52, { h: 52, dans: "Nom " + (i + 1), hors: 1 }), c({ rond: true }, HV({ sc: 1.6, rot: 8 })), "Portrait " + (i + 1))]),
    ] }; }),

    section("equipe-cartes-tarot", "Cartes de tarot", "équipe cartes tarot arcane mystique cirque dessin", () => { const a = gens(4, 2), n = ["I", "VII", "XII", "XXI"], t = ["La Porteuse", "Le Jongleur", "Le Pendu", "La Lune"], f = ["soleiltraits", "balles", "trapezevolant", "croissant"]; return { h: 740, hm: 920, c: { bg: V, tex: [{ t: "grain", f: 12 }] }, objets: [
      T("Tire une carte", C(-500, 48, 1000, { fs: 64, lh: 1.05 }), M(40, { fs: 46, lh: 1.05 }), "t1", c(mil, CL), "Titre"),
      ...[0, 1, 2, 3].flatMap(i => { const r = [-5, -1.5, 2, 5.5][i], x = -556 + i * 283, y = 168 + [22, 0, 4, 28][i], mx = -168 + (i % 2) * 172, my = 130 + Math.floor(i / 2) * 372, mr = i % 2 ? 2 : -2, k = (dx, dy, w, h, plus) => [C(x + dx, y + dy, w, Object.assign({ rot: r }, h && { h }, plus && plus[0])), C(mx + dx * .62, my + dy * .76, w * .62, Object.assign({ rot: mr }, h && { h: h * .76 }, plus && plus[1]))]; return [
        F("", ...k(0, 0, 264, 470), c({ bg: PAPIER, rayon: 16 }, ombre(14, 30, "#00000059")), "Carte " + (i + 1)), F("", ...k(12, 12, 240, 446), { bd: { e: 2, c: "#b98a3c" }, rayon: 10 }, "Filet " + (i + 1)), T(n[i], ...k(20, 24, 224, 0, [{ fs: 22 }, { fs: 16 }]), "t2", c(mil, NOIR), "Numéro " + (i + 1)),
        I(a[i], ...k(36, 66, 192, 250, [{ fb: ["arche", {}] }, { fb: ["arche", {}] }]), { fil: { sep: 40 } }, "Portrait " + (i + 1)), F(f[i], ...k(104, 332, 56, 48), { bg: "#b98a3c" }, "Signe " + (i + 1)), T(t[i], ...k(16, 388, 232, 0, [{ fs: 25, lh: 1.1 }, { fs: 18, lh: 1.1 }]), "t2", c(mil, NOIR), "Arcane " + (i + 1)), T(NOMS[i], ...k(16, 422, 232, 0, [{ fs: 14.5 }, { fs: 12.5 }]), "t5", c(mil, NOIR), "Nom " + (i + 1))]; }),
    ] }; }),

    section("equipe-deux", "Duo", "équipe deux personnes fondatrices fondateurs face à face", () => { const a = gens(2, 3); return { h: 700, hm: 0, hbm: 0, objets: [
      F("", G(0, 0, 640, { h: 700 }), Em(0, { h: 420 }), { bg: P3 }, "Fond 1"), I(a[0], C(-470, 90, 300, { h: 300 }), C(-75, 46, 150, { h: 150 }), { rond: true, bd: { e: 6, c: N } }, "Portrait 1"), T(NOMS[0], C(-560, 414, 480, { fs: 50, lh: 1.05 }), M(210, { fs: 36, lh: 1.1 }), "t1", c(mil, NOIR), "Nom 1"), T("Parle beaucoup, dort peu, connaît tous les boulons par leur prénom. A fondé la compagnie un jour de grève des trains.", C(-520, "+14", 400), C(-150, "+10", 300), "t5", c(mil, NOIR), "Texte 1"),
      F("", D(0, 0, 640, { h: 700 }), Em(420, { h: 440, jusqua: "Texte 2", pad: 60 }), { bg: V }, "Fond 2"), I(a[1], C(170, 90, 300, { h: 300 }), C(-75, 462, 150, { h: 150 }), { rond: true, bd: { e: 6, c: W } }, "Portrait 2"), T(NOMS[1], C(80, 414, 480, { fs: 50, lh: 1.05 }), M(626, { fs: 36, lh: 1.1 }), "t1", c(mil, CL), "Nom 2"), T("Écoute beaucoup, tombe rarement, a toujours un plan B et un thermos. Garde les comptes et les secrets.", C(120, "+14", 400), C(-150, "+10", 300), "t5", c(mil, CL), "Texte 2"),
      F(["plus", {}], C(-50, 200, 100, { h: 100 }), C(-28, 392, 56, { h: 56 }), { bg: R }, "Plus"),
    ] }; }),

    section("equipe-bd", "Case de bande dessinée", "équipe bd comics cases bulles humour dialogue", () => { const a = gens(3, 1), b = ["On part à quelle heure ?", "On est déjà en retard.", "J'ai pris des sandwichs."]; return { h: 560, hm: 1020, c: { bg: PAPIER }, objets: [
      ...[0, 1, 2].flatMap(i => { const x = -576 + i * 388, my = 30 + i * 326, co = [P3, JAUNE, R][i]; return [F("", C(x, 60, 376, { h: 400, bords: { droite: i < 2 ? { type: "penche", inc: i ? 30 : -30 } : null, gauche: i ? { type: "penche", inc: i > 1 ? 30 : -30 } : null } }), C(-165, my, 330, { h: 312 }), { bg: co, bd: { e: 5, c: N }, tex: [{ t: "trame", f: 22, tl: 12, c: N }] }, "Case " + (i + 1)), I(a[i], C(x + 90, 236, 210, { h: 220 }), C(-90, my + 124, 180, { h: 184 }), { forme: "" }, "Portrait " + (i + 1)), F("bulle", C(x + 50, 84, 276, { h: 138 }), C(-145, my + 16, 290, { h: 112 }), { bg: W }, "Bulle " + (i + 1)), T(b[i], C(x + 66, 100, 244, { fs: 27, lh: 1.15 }), C(-132, my + 26, 264, { fs: 28, lh: 1.15 }), "t5", c(mil, NOIR, { font: pol("Bangers"), ls: 1 }), "Dialogue " + (i + 1))]; }),
      T("Camille, Sacha et Alix, avant chaque départ.", C(-570, 482, 900), CACHE, "t4", NOIR, "Légende"),
    ] }; }),

    section("equipe-orbite", "L'équipe en orbite", "équipe ronds planètes système cercle autour portrait central", () => { const a = gens(6), q = [[-120, 250, 240], [-430, 130, 160], [250, 70, 190], [-500, 440, 200], [300, 430, 160], [-60, 590, 130]], m = [[-65, 250, 130], [-165, 120, 100], [60, 110, 105], [-160, 400, 110], [66, 410, 95], [-46, 520, 90]]; return { h: 780, hm: 700, c: { dep: "hidden", bg: N }, objets: [
      ...[620, 940].map((t, i) => F("ellipse", C(-t / 2, 370 - t / 2, t, { h: t }), C(-t * .2, 315 - t * .2, t * .4, { h: t * .4 }), { bd: { e: 1.5, c: "#9781ff66" } }, "Orbite " + (i + 1))),
      ...a.flatMap((src, i) => [I(src, C(q[i][0], q[i][1], q[i][2], { h: q[i][2] }), C(m[i][0], m[i][1], m[i][2], { h: m[i][2] }), c({ rond: true, bd: { e: 4, c: [W, R, P3, JAUNE, R, P3][i] } }, sansfin("flotte", { amp: 7, dur: 5 + i * .7 })), "Portrait " + (i + 1)), T(NOMS[i], C(q[i][0] - 40, q[i][1] + q[i][2] + 8, q[i][2] + 80), C(m[i][0] - 20, m[i][1] + m[i][2] + 4, m[i][2] + 40, { fs: 14 }), "t5", c(mil, CL), "Nom " + (i + 1))]),
      T("Tout tourne", C(-620, 24, 340, { fs: 50, lh: 1.05 }), M(38, { fs: 42, lh: 1.05 }), "t1", CL, "Titre"),
    ] }; }),
  ], "Équipe");

  ajouteModeles("Sections", [
    section("presse-geante", "Citation géante", "presse citation critique journal grand guillemet", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: R }, objets: [
      F("guillemets", C(-570, 70, 180, { h: 140 }), M(50, { w: 90, h: 70 }), { bg: W, op: .35 }, "Guillemets"), T("Un spectacle qui vous attrape par la manche et ne vous lâche plus.", C(-470, 120, 1000, { fs: 84, lh: 1.04 }), M(92, { fs: 44, lh: 1.08 }), "t1", c(CL, lettres({ s: { t: "bourre" } })), "Citation"),
      T("<strong>Le Journal</strong>, 12 mars 2027", C(-464, "+28", 500), M("+20"), "t4", CL, "Source"), B("Lire l'article", C(360, "+20", 170, { h: 50, sous: "Citation" }), M("+20", { w: 170, h: 50 }), BT_BLANC()),
    ] })),

    section("coupures-de-presse", "Coupures de presse", "presse articles découpés journaux collage papier déchiré", () => { const l = [["Le Journal", "« Une heure de grâce, et autant de bleus. »", -560, 120, 380, -3], ["La Gazette", "« On sort de là avec l'envie de grimper aux rideaux. »", -190, 180, 420, 2], ["Radio Quartier", "« Drôle, tendre, et très bien huilé. »", 220, 110, 360, -1.5], ["Le Courrier", "« Il faut le voir pour y croire. »", -450, 420, 350, 2.5], ["L'Écho", "« Cinq étoiles, et c'est peu. »", 60, 440, 400, -2]]; return { h: 740, hm: 1030, c: { bg: P3 }, objets: [
      T("On en parle", C(-560, 36, 700, { fs: 60, lh: 1.1 }), M(34, { fs: 46, lh: 1.1 }), "t1", NOIR, "Titre"),
      ...l.flatMap(([n, t, x, y, w, r], i) => { const my = 110 + i * 178, mx = i % 2 ? -140 : -172; return [F(["dechire", { f: 8, n: 16, z: i + 3 }], C(x, y, w, { h: 230, rot: r }), C(mx, my, 312, { h: 166, rot: r * .7 }), { bg: "#fbf7ec", tex: [GRAIN], omb: { x: 0, y: 8, f: 18, c: "#00000040", forme: true } }, "Papier " + (i + 1)), T(n, C(x + 34, y + 36, w - 68, { fs: 17, rot: r }), C(mx + 24, my + 22, 264, { fs: 14, rot: r * .7 }), "t5", c(NOIR, { font: pol("UnifrakturCook"), gras: "700" }), "Journal " + (i + 1)), T(t, C(x + 34, y + 68, w - 68, { fs: 29, lh: 1.15, rot: r }), C(mx + 24, my + 46, 264, { fs: 22, lh: 1.15, rot: r * .7 }), "t2", c(NOIR, { font: pol("Playfair Display"), gras: "700" }), "Citation " + (i + 1))]; }),
    ] }; }),

    section("etoiles", "Cinq étoiles", "presse avis notes étoiles critiques public", () => ({ h: 0, hb: 80, hm: 0, hbm: 60, c: { bg: N }, objets: [
      ...[0, 1, 2, 3, 4].map(i => F("etoile", C(-330 + i * 136, 80 + Math.abs(2 - i) * 14, 116, { h: 116, rot: (i - 2) * 8 }), C(-155 + i * 64, 54 + Math.abs(2 - i) * 8, 54, { h: 54, rot: (i - 2) * 8 }), c({ bg: JAUNE }, entre("rebond", { del: i * .12 })), "Étoile " + (i + 1))),
      T("« On a ri, pleuré, puis racheté des billets. »", C(-480, 250, 960, { fs: 66, lh: 1.08 }), M(150, { fs: 39, lh: 1.1 }), "t1", c(mil, CL), "Citation"), T("Une spectatrice, rang F, place 12", C(-300, "+22", 600), M("+16"), "t4", c(mil, CL), "Source"),
      L(C(-90, "+36", 180, { h: 12 }), C(-60, "+24", 120, { h: 10 }), { couleur: P3, ep: 4, tremble: 9, trn: 6 }, "Trait"), T("<strong>4,9 sur 5</strong>, 312 avis", C(-200, "+70", 400, { sous: "Source" }), M("+52", { sous: "Source" }), "t5", c(mil, CL), "Note"),
    ] })),

    section("bulles-du-public", "Bulles du public", "témoignages avis public bulles messages conversation sms", () => { const l = [["Vous rejouez quand ?", P3, N, 0], ["Ma fille fait le poirier dans le salon depuis hier.", "#ffffff", N, 1], ["Merci. Vraiment.", R, W, 0], ["J'ai raté mon train et je ne regrette rien.", JAUNE, N, 1], ["On revient avec les voisins samedi !", P3, N, 0]]; return { h: 0, hb: 80, hm: 0, hbm: 56, objets: [
      T("Après le spectacle", C(-560, 70, 420, { fs: 62, lh: 1.04 }), M(50, { fs: 42, lh: 1.06 }), "t1", {}, "Titre"), T("Ce que le public nous écrit, tel quel, fautes comprises.", C(-558, "+18", 360), M("+10"), "t5", {}, "Texte"),
      ...l.flatMap(([t, bg, co, d], i) => [T(t, C(d ? 120 : -60, i ? "+14" : 80, d ? 440 : 420, i ? { sous: "Bulle " + i, pt: 18, pb: 18, pl: 24, pr: 24 } : { pt: 18, pb: 18, pl: 24, pr: 24 }), d ? C(-105, "+10", 270, { pt: 14, pb: 14, pl: 20, pr: 20, sous: i ? "Bulle " + i : "Texte" }) : M(i ? "+10" : "+26", { w: 262, pt: 14, pb: 14, pl: 20, pr: 20, sous: i ? "Bulle " + i : "Texte" }), "t4", c({ bg, color: co, rayon: 26 }, entre(d ? "versGauche" : "versDroite", { del: i * .15 })), "Bulle " + (i + 1))]),
    ] }; }),

    section("revue-de-presse", "Revue de presse", "presse liste articles liens dates journaux pdf", () => { const l = [["12.03.2027", "Le Journal", "Un cirque qui pense avec les pieds"], ["28.02.2027", "La Gazette", "Trois chaises, et tout commence"], ["15.02.2027", "Radio Quartier", "L'invitée du matin : Camille Roy"], ["03.02.2027", "Le Courrier", "La compagnie qui répète dans un garage"]]; return { h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      T("Revue de presse", C(-562, 76, 760, { fs: 64, lh: 1.05 }), M(50, { fs: 42, lh: 1.06 }), "t1", {}, "Titre"),
      ...l.flatMap(([d, j, t], i) => [L(C(-560, i ? "+24" : "+30", 1120, { h: 2, sous: i ? "Article " + i : "Titre" }), M(i ? "+18" : "+22", { h: 2, sous: i ? "Lire " + i : "Titre" }), { couleur: "#9781ff80", ep: 1 }, "Trait " + (i + 1)), T(d, C(-560, "+54", 130, { sous: i ? "Article " + i : "Titre", hors: 1 }), M(i ? "+34" : "+38", { w: 120, fs: 14.5, sous: i ? "Lire " + i : "Titre" }), "t5", { color: P3 }, "Date " + (i + 1)), T("<strong>" + j + "</strong>", C(-420, "+54", 190, { sous: i ? "Article " + i : "Titre", hors: 1 }), C(-30, i ? "+34" : "+38", 195, { fs: 14.5, sous: i ? "Lire " + i : "Titre" }), "t5", { align: "left" }, "Journal " + (i + 1)), T(t, C(-220, "+46", 600, { fs: 30, lh: 1.2, sous: i ? "Article " + i : "Titre" }), M("+6", { fs: 25, lh: 1.2, sous: "Date " + (i + 1) }), "t2", HV({ color: P3, dx: 10 }), "Article " + (i + 1)), B("Lire ↗", C(460, "-38", 100, { h: 34, sous: "Article " + (i + 1) }), M("+4", { w: 90, h: 34 }), c(BT_LIEN(), { align: "left" }), "Lire " + (i + 1))]),
      B("Dossier de presse (PDF)", C(-560, "+46", 290, { h: 56, sous: "Article 4" }), M("+26", { h: 54, sous: "Lire 4" }), BT_PLEIN()),
    ] }; }),

    section("livre-d-or", "Livre d'or", "témoignages avis livre ouvert signatures manuscrit mariage", () => ({ h: 760, hm: 860, c: { bg: V }, objets: [
      T("Le livre d'or", C(-400, 44, 800, { fs: 58, lh: 1.1 }), M(36, { fs: 42, lh: 1.1 }), "t1", c(mil, CL), "Titre"),
      F("", C(-520, 140, 520, { h: 540, bords: { bas: { type: "vague", amp: 8, n: 1 } } }), C(-172, 104, 344, { h: 356 }), c({ deg: { a: 90, c1: "#fffaf0", c2: "#e8dcc4" } }, ombre(20, 44, "#00000073")), "Page de gauche"), F("", C(0, 140, 520, { h: 540, bords: { bas: { type: "vague", amp: 8, n: 1 } } }), C(-172, 462, 344, { h: 356 }), c({ deg: { a: 270, c1: "#fffaf0", c2: "#e8dcc4" } }, ombre(20, 44, "#00000073")), "Page de droite"),
      ...[["J'avais oublié qu'on pouvait retenir son souffle aussi longtemps.", "Inès", -470, 190, 420, -2, "Caveat", -145, 130], ["Encore !!!", "Tom, 6 ans", -400, 420, 320, 4, "Gochi Hand", -120, 300], ["Une soirée simple et belle. Merci pour la soupe.", "Famille Meyer", 60, 180, 400, 1.5, "Homemade Apple", -145, 490], ["Je signe pour dix ans de plus.", "Ali", 90, 440, 380, -3, "Caveat", -130, 680]].flatMap(([t, s, x, y, w, r, f, mx, my], i) => [T(t, C(x, y, w, { fs: [37, 52, 26, 40][i], lh: 1.25, rot: r }), C(mx, my, 290, { fs: [29, 42, 20, 30][i], lh: 1.25, rot: r }), "t5", c({ color: ["#24408e", "#c0392b", "#222222", "#1d6b45"][i], font: pol(f) }), "Mot " + (i + 1)), T(s, C(x + w - 190, y + [150, 90, 140, 120][i], 190, { fs: 24, rot: r }), C(mx + 92, my + [118, 66, 106, 88][i], 180, { fs: 20, rot: r }), "t5", c({ color: N, font: pol("Caveat"), align: "right" }), "Signature " + (i + 1))]),
    ] })),

    section("presse-defilante", "Critiques qui défilent", "presse bandeau défilant citations animé trois lignes", () => { const d = (texte, v, sens) => ({ texte, sep: "★", vitesse: v, gap: 56, sens, sc: R }); return { h: 560, hm: 420, objets: [
      X("defilant", d("« Magistral. »\n« À voir d'urgence. »\n« Quel culot ! »", 60), E(70, { fs: 92, lh: 1.2 }), Em(56, { fs: 48, lh: 1.2 }), { st: "t1" }, "Ligne 1"), X("defilant", d("Le Journal\nLa Gazette\nRadio Quartier\nLe Courrier", 44, "d"), E(214, { fs: 92, lh: 1.2 }), Em(138, { fs: 48, lh: 1.2 }), { st: "t1", color: P3, lt: { t: "creux", e: 1.3 } }, "Ligne 2"), X("defilant", d("« Une claque. »\n« On en redemande. »\n« Poétique et fou. »", 70), E(358, { fs: 92, lh: 1.2 }), Em(220, { fs: 48, lh: 1.2 }), { st: "t1" }, "Ligne 3"),
      B("Toute la presse", C(-110, 486, 220, { h: 44 }), C(-110, 330, 220, { h: 50 }), BT_CONTOUR()),
    ] }; }),
  ], "Presse et témoignages");
})();
