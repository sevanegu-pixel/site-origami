/* Origami Atelier : les modèles de sections, « Titres de page », « Journal et articles », « Boutique ». Celles dont une page intérieure a besoin : un titre qui ne
   prend pas tout l'écran, un article à lire, des choses à vendre. Écrites avec MSX (modeles-sections.js) ; modeles-pages.js en fait des pages entières. */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, lettres, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const PAPIER = "#f3ead7", JAUNE = "#ffd23f", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 }, im = (n, i, genre) => imagesModele(n, { i, genre });
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" }, BT_NOIR = { bg: N, color: W, gras: "600" };
  const ombre = (y, f, a) => ({ omb: { x: 0, y: y || 14, f: f || 34, c: a || "#0000004d" } }), HV = (...l) => ({ sv: Object.assign({ duree: 350 }, ...l) });
  const A = (t, h) => `<a href="${h || "#"}">${t}</a>`;      // un lien dans un texte
  const LONG = "On est partis avec trois valises et une idée floue. Au bout d'une semaine, l'idée avait changé de forme quatre fois, et l'une des valises était devenue un personnage.", LONG2 = "Ce qui devait être une entrée est devenu une sortie. Ce qui devait faire rire a fait taire tout le monde, et c'était mieux. On a gardé les deux, l'une après l'autre, et le silence entre les deux.";

  /* ---------- Titres de page ---------- */
  ajouteModeles("Sections", [
    section("titre-fil-tordu", "Titre et fil tordu", "titre de page en-tête simple sobre intérieur ligne", () => ({ h: 0, hb: 118, hm: 0, hbm: 86, objets: [
      S("La rubrique", C(-560, 110, 500), M(70)), T("Le titre de la page", C(-560, "+10", 760, { fs: 84, lh: 1.02 }), M("+6", { fs: 46, lh: 1.04 }), "t1", {}, "Titre"),
      T("Une phrase pour dire ce qu'on trouve ici, et à qui ça s'adresse.", C(250, "+16", 310, { sous: "Surtitre", hors: 1 }), M("+14"), "t5", {}, "Texte"),
      L(C(-560, "+34", 1120, { h: 34, sous: ["Titre", "Texte"] }), M("+26", { h: 24 }), { pts: [[0, 50], [22, 18], [45, 74], [70, 30], [100, 56]], couleur: P3, ep: 3, courbe: true }, "Fil"),
    ] })),

    section("titre-en-biais", "Titre en biais", "titre de page en-tête bande penchée couleur oblique", () => ({ h: 400, hm: 300, c: { bg: R }, bords: { bas: { type: "penche", inc: -64 } }, objets: [
      T("Les ateliers", C(-580, 126, 1000, { fs: 118, lh: 1, rot: -3.2 }), M(92, { fs: 62, lh: 1, rot: -3.2 }), "t1", c(CL, { blanc: "nowrap" }, entre("versDroite", { dx: -90 })), "Titre"), T("Pour tous les âges, toute l'année", C(-540, 274, 640, { rot: -3.2 }), M(174, { rot: -3.2 }), "t4", CL, "Texte"),
      F("etoilebancale", C(420, 70, 190, { h: 190 }), C(70, 24, 96, { h: 96 }), c({ bg: JAUNE }, sansfin("tourne", { dur: 24 })), "Étoile"),
    ] })),

    section("titre-sur-photo", "Titre sur photo", "titre de page en-tête photo large bandeau image", () => { const [a] = im(1, 4); return { h: 460, hm: 380, c: { bgi: a, bgs: "cover", voile: "#0b0a1066" }, objets: [
      F("", E(200, { h: 260 }), Em(150, { h: 230 }), { deg: { a: 180, c1: "#0b0a1000", c2: "#0b0a10d9" } }, "Ombre"), S("La rubrique", C(-560, 268, 600), M(216), CL), T("Le titre de la page", C(-564, 294, 1100, { fs: 92, lh: 1.05 }), M(240, { fs: 46, lh: 1.05 }), "t1", CL, "Titre"),
    ] }; }),

    section("titre-geant-coupe", "Mot géant coupé", "titre de page en-tête typographie énorme mot coupé bas", () => ({ h: 360, hm: 0, hbm: 16, c: { bg: V, dep: "hidden" }, objets: [
      T("Une phrase, tout en haut, pour accueillir.", C(-560, 54, 460), M(34), "t5", CL, "Texte"), T("Agenda", C(-600, 104, 1200, { fs: 380, lh: .92 }), C(-185, "+6", 370, { fs: 124, lh: .95 }), "t1", c(mil, { color: P3, blanc: "nowrap" }, lettres({ e: { t: "monte" } })), "Titre"),
    ] })),

    section("titre-tamponne", "Titre tamponné", "titre de page en-tête tampon encre papier administratif", () => ({ h: 400, hm: 330, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      F(["mainrect", { f: 6 }], C(-470, 92, 720, { h: 190, rot: -4 }), C(-160, 66, 320, { h: 112, rot: -4 }), { bg: "#00000000", bd: { e: 6, c: R } }, "Cadre"), T("Dossier", C(-450, 104, 680, { fs: 150, lh: 1.1, rot: -4 }), C(-150, 70, 300, { fs: 76, lh: 1.36, rot: -4 }), "t1", c(mil, { color: R, maj: "uppercase", ls: 6, blanc: "nowrap" }), "Titre"),
      T("Reçu le 12 mars<br>Visa de la direction", C(310, 118, 260, { rot: 3 }), C(-60, 214, 210, { rot: 3 }), "t5", c({ color: V, font: pol("Space Mono") }), "Mention"), T("N° 027", C(310, 214, 260, { fs: 44, rot: 3 }), C(-60, 262, 200, { fs: 30, rot: 3 }), "t3", { color: V, font: pol("Space Mono"), gras: "700" }, "Numéro"),
    ] })),

    section("titre-au-pinceau", "Titre au pinceau", "titre de page en-tête surligné pinceau peinture trace", () => ({ h: 360, hm: 290, objets: [
      F("dechirebande", C(-420, 110, 840, { h: 150, rot: -1.5 }), C(-172, 84, 344, { h: 100, rot: -2 }), c({ bg: JAUNE }, entre("rideau", { dur: .8 })), "Coup de pinceau"), T("La compagnie", C(-420, 122, 840, { fs: 104, lh: 1.15, rot: -1.5 }), C(-165, 92, 330, { fs: 50, lh: 1.6, rot: -2 }), "t1", c(mil, NOIR, { blanc: "nowrap" }), "Titre"), T("Qui on est, d'où on vient, et pourquoi on tombe.", C(-300, 284, 600), M(208), "t5", mil, "Texte"),
    ] })),

    section("titre-et-ronds", "Titre et trois ronds", "titre de page en-tête photos rondes médaillons", () => { const l = im(3, 6); return { h: 420, hm: 400, objets: [
      ...[[-580, 60, 190, 30, 30, 92], [350, 30, 150, 118, 54, 74], [440, 190, 210, 190, 24, 110]].map(([x, y, t, mx, my, mt], i) => I(l[i], C(x, y, t, { h: t, forme: "ellipse" }), G(mx, my, mt, { h: mt, forme: "ellipse" }), HV({ sc: 1.06 }), "Photo " + (i + 1))),
      T("Le titre<br>de la page", C(-340, 92, 680, { fs: 96, lh: 1 }), M(172, { fs: 52, lh: 1.02 }), "t1", mil, "Titre"), T("Une phrase courte pour entrer dans le sujet.", C(-240, 304, 480), M(302), "t5", mil, "Texte"),
    ] }; }),

    section("titre-fil-d-ariane", "Titre et fil d'Ariane", "titre de page en-tête chemin accueil rubrique navigation précis", () => ({ h: 0, hb: 92, hm: 0, hbm: 66, c: { bg: N }, objets: [
      T(`${A("Accueil", "index.html")} &nbsp;/&nbsp; ${A("Spectacles")} &nbsp;/&nbsp; Ici`, C(-560, 84, 800), M(52, { fs: 14 }), "t5", CL, "Chemin"), T("Le titre de la page", C(-562, "+18", 900, { fs: 72, lh: 1.05 }), M("+12", { fs: 42, lh: 1.05 }), "t1", CL, "Titre"),
      T("12", C(400, 84, 160, { fs: 120, lh: 1, hors: 1 }), CACHE, "t1", { color: P3, align: "right" }, "Nombre"), L(C(-560, "+40", 1120, { h: 10, sous: "Titre" }), M("+26", { h: 10 }), { pts: [[0, 50], [100, 50]], couleur: W, ep: 1 }, "Filet"),
    ] })),

    section("titre-en-etiquettes", "Titre en étiquettes", "titre de page en-tête mots étiquettes autocollants prix", () => ({ h: 380, hm: 330, c: { bg: P3 }, objets: [
      ...[["La", -470, 92, 170, -6, W, -165, 60, 96, -5], ["petite", -290, 110, 340, 3, JAUNE, -60, 66, 190, 3], ["boutique", 70, 84, 430, -3, R, -150, 156, 290, -2]].flatMap(([t, x, y, w, r, bg, mx, my, mw, mr], i) => [T(t, C(x, y, w, { fs: 88, lh: 1.5, rot: r }), C(mx, my, mw, { fs: 52, lh: 1.45, rot: mr }), "t1", c(mil, { bg, color: i === 2 ? W : N, rayon: 6, blanc: "nowrap" }, ombre(8, 18), HV({ rot: 0, sc: 1.04 })), "Mot " + (i + 1))]),
      T("Des choses faites à la main, en petit nombre.", C(-300, 276, 600), M(258), "t5", c(mil, NOIR), "Texte"),
    ] })),

    section("titre-qui-court", "Titre qui court", "titre de page en-tête défilant ruban mouvement", () => ({ h: 272, hm: 212, c: { bg: JAUNE }, bords: { bas: { type: "main", amp: 12, n: 9, graine: 4 } }, objets: [
      S("Du nord au sud, et retour", C(-560, 42, 700), M(36), { color: N }), X("defilant", { texte: "En tournée", sep: "✺", vitesse: 90, gap: 40 }, E(76, { fs: 120, lh: 1.15 }), Em(70, { fs: 68, lh: 1.2 }), c({ st: "t1", color: N }), "Titre qui défile"),
    ] })),
  ], "Titres de page");

  /* ---------- Journal et articles ---------- */
  ajouteModeles("Sections", [
    section("article-a-la-une", "Article à la une", "journal blog actualités une grand article photo", () => { const [a] = im(1, 2); return { h: 640, hm: 0, hbm: 60, objets: [
      I(a, C(-600, 70, 760, { h: 500, bords: { droite: { type: "penche", inc: 70 } } }), M(50, { h: 240, bords: { bas: { type: "penche", inc: -24 } } }), HV({ sc: 1.02 }), "Photo"), F("", C(60, 210, 540, { h: 320 }), CACHE, { bg: N }, "Panneau"),
      S("À la une · 14 février", C(110, 250, 440), M("+22")), T("Le décor est arrivé en pièces détachées", C(110, 280, 440, { fs: 42, lh: 1.1 }), M("+6", { fs: 34, lh: 1.1 }), "t2", CL, "Titre"), T("Quarante-deux morceaux, aucune notice. On a ri, puis on a monté autre chose.", C(110, 388, 430), M("+12"), "t5", CL, "Texte"), B("Lire l'article", C(110, 464, 170, { h: 46 }), C(-165, "+18", 170, { h: 46 }), c(BT_LIEN(), { align: "left" })),
    ] }; }),

    section("articles-trois", "Trois articles", "journal blog actualités cartes articles grille", () => { const l = im(3, 7), t = [["Répétitions", "Deux heures pour une chute", "Le temps qu'il faut pour tomber juste."], ["Tournée", "La route, le camion, le fromage", "Ce qu'on mange entre deux villes."], ["Atelier", "Ils ont sept ans et pas le vertige", "Une semaine avec la classe de Madame Rose."]]; return { h: 0, hb: 90, hm: 0, hbm: 56, objets: [
      T("Le journal", C(-560, 80, 700), M(48), "t2", {}, "Titre"), B("Tout lire", C(400, 96, 160, { h: 44 }), CACHE, c(BT_LIEN(), { align: "right" })),
      ...t.flatMap(([s, n, x], i) => { const gx = -560 + i * 390, k = i + 1, av = i ? "Texte " + i : "Titre"; return [I(l[i], C(gx, "+36", 340, { h: 240, sous: "Titre", bords: { bas: { type: "penche", inc: [22, -22, 14][i] } } }), M(i ? "+38" : "+22", { h: 210, sous: av, bords: { bas: { type: "penche", inc: [18, -18, 12][i] } } }), HV({ sc: 1.03, rot: i % 2 ? 1 : -1 }), "Photo " + k),
        T(s, C(gx, "+18", 340, { fs: 14, sous: "Photo " + k }), M("+12", { fs: 13 }), "t5", { maj: "uppercase", ls: 2, gras: "600", color: P3 }, "Rubrique " + k), T(n, C(gx, "+4", 330, { fs: 28, lh: 1.18, sous: "Rubrique " + k }), M("+2", { fs: 26, lh: 1.15 }), "t3", {}, "Article " + k), T(x, C(gx, "+8", 320, { sous: "Article " + k }), M("+6"), "t5", {}, "Texte " + k)]; }),
    ] }; }),

    section("articles-en-liste", "Articles en liste", "journal blog actualités liste dates sobre", () => { const t = [["12 mars", "On a changé la fin", "Répétitions"], ["3 mars", "Le silence dure maintenant neuf secondes", "Répétitions"], ["21 février", "Carte postale de Brême", "Tournée"], ["8 février", "Comment on répare une roue avec du miel", "Atelier"], ["19 janvier", "Les vœux, en retard comme d'habitude", "La vie"]]; return { h: 0, hb: 80, hm: 0, hbm: 50, objets: [
      ...t.flatMap(([d, n, s], i) => { const k = i + 1, av = i ? "Article " + i : null; return [L(C(-560, i ? "+24" : 80, 1120, Object.assign({ h: 10 }, i ? { sous: av } : {})), M(i ? "+14" : 46, Object.assign({ h: 10 }, i ? { sous: "Rubrique " + i } : {})), { pts: [[0, 50], [100, 50]], couleur: P3, ep: 1, op: .5 }, "Filet " + k),
        T(d, C(-560, i ? "+50" : 106, 180, i ? { sous: av } : {}), M(i ? "+28" : 60, Object.assign({ fs: 14 }, i ? { sous: "Rubrique " + i } : {})), "t5", { color: P3, gras: "600" }, "Date " + k), T(A(n), C(-370, "-6", 700, { fs: 31, lh: 1.2, dans: "Date " + k }), M("+4", { fs: 25, lh: 1.18 }), "t3", HV({ dx: 14 }), "Article " + k), T(s, C(360, "+0", 200, { dans: "Date " + k, hors: 1 }), M("+2", { fs: 14, al: "left" }), "t5", { align: "right" }, "Rubrique " + k)]; }),
    ] }; }),

    section("articles-en-mosaique", "Articles en mosaïque", "journal blog actualités mosaïque couleurs cases magazine", () => { const l = im(2, 9); return { h: 760, hm: 1180, objets: [
      I(l[0], C(-580, 60, 560, { h: 400 }), M(40, { h: 220 }), { fil: { sat: 1.1 } }, "Photo 1"), F("", C(-580, 320, 400, { h: 140 }), C(-165, 200, 260, { h: 100 }), { bg: N }, "Carton 1"), T("Trois jours dans la neige avec le chapiteau", C(-556, 340, 350, { fs: 28, lh: 1.2 }), C(-149, 212, 230, { fs: 21, lh: 1.2 }), "t3", CL, "Article 1"),
      F(["bancal", { f: 4, z: 2 }], C(0, 60, 280, { h: 400 }), M(324, { h: 200 }), { bg: R }, "Case 2"), T("« Et si on commençait par la fin ? »", C(28, 100, 226, { fs: 32, lh: 1.15 }), C(-140, 352, 280, { fs: 28, lh: 1.15 }), "t3", CL, "Article 2"), T("Entretien, 6 min", C(28, 400, 226), C(-140, 476, 280), "t5", CL, "Détail 2"),
      F(["bancal", { f: 4, z: 5 }], C(300, 60, 280, { h: 250 }), M(540, { h: 170 }), { bg: JAUNE }, "Case 3"), T("La playlist du camion", C(326, 92, 230, { fs: 30, lh: 1.15 }), C(-140, 566, 280, { fs: 27, lh: 1.15 }), "t3", NOIR, "Article 3"), T("12 titres, 48 min", C(326, 254, 230), C(-140, 664, 280), "t5", NOIR, "Détail 3"),
      I(l[1], C(300, 330, 280, { h: 370 }), M(926, { h: 210 }), {}, "Photo 4"), F(["bancal", { f: 3, z: 8 }], C(-580, 480, 860, { h: 220 }), M(726, { h: 180 }), { bg: P3 }, "Case 4"), T("Ce qu'un clown garde dans ses poches : l'inventaire complet, avec la date de péremption", C(-544, 514, 780, { fs: 40, lh: 1.15 }), C(-145, 748, 290, { fs: 23, lh: 1.18 }), "t2", NOIR, "Article 4"),
    ] }; }),

    section("ouverture-d-article", "Ouverture d'article", "journal blog article titre chapô date auteur photo lire", () => { const [a] = im(1, 12); return { h: 0, hb: 0, hm: 0, hbm: 0, objets: [
      S("Carnet de tournée · 21 février", C(-400, 100, 800), M(62), mil), T("Carte postale de Brême, sous la pluie", C(-480, "+12", 960, { fs: 76, lh: 1.05 }), M("+8", { fs: 42, lh: 1.07 }), "t1", mil, "Titre"), T("Quatre jours, trois représentations, deux paires de chaussures foutues. On y retourne quand ils veulent.", C(-340, "+20", 680, { fs: 23, lh: 1.5 }), M("+14", { fs: 19, lh: 1.45 }), "t4", mil, "Chapô"),
      T("Par Noé Brun · 4 min de lecture", C(-300, "+20", 600), M("+14", { fs: 14 }), "t5", c(mil, { color: P3 }), "Auteur"), I(a, E("+50", { h: 520, bords: { haut: { type: "main", amp: 12, n: 8, graine: 3 } } }), Em("+34", { h: 260, bords: { haut: { type: "main", amp: 7, n: 5, graine: 3 } } }), {}, "Photo"),
    ] }; }),

    section("texte-d-article", "Texte d'article", "journal blog article texte lire colonne lettrine intertitre", () => ({ h: 0, hb: 80, hm: 0, hbm: 50, c: { bg: PAPIER }, objets: [
      T("O", C(-470, 62, 130, { fs: 190, lh: 1, hors: 1 }), CACHE, "t1", { color: R }, "Lettrine"), T(LONG.replace("On est", "n est") + " Le reste est venu en marchant.", C(-330, 84, 660, { fs: 21, lh: 1.65 }), CACHE, "t5", NOIR, "Début"), T(LONG + " Le reste est venu en marchant.", CACHE, M(54, { fs: 18, lh: 1.6 }), "t5", NOIR, "Début, au téléphone"),
      T("Ce qu'on n'avait pas prévu", C(-330, "+34", 660, { fs: 36, lh: 1.2, sous: "Début" }), M("+26", { fs: 28, lh: 1.2, sous: "Début, au téléphone" }), "t3", NOIR, "Intertitre"), T(LONG2 + `<br><br>Le public, lui, n'a rien su. Il a cru que tout était écrit, et c'est peut-être ${A("le plus beau compliment")} qu'on nous ait fait cette année-là.`, C(-330, "+14", 660, { fs: 21, lh: 1.65 }), M("+10", { fs: 18, lh: 1.6 }), "t5", NOIR, "Suite"),
    ] })),

    section("citation-d-article", "Phrase mise en avant", "journal blog article citation exergue grande phrase", () => ({ h: 0, hb: 80, hm: 0, hbm: 50, c: { bg: R }, bords: { haut: { type: "penche", inc: 30 }, bas: { type: "penche", inc: -30 } }, objets: [
      F("guillemetsronds", C(-560, 90, 130, { h: 110 }), C(-165, 60, 66, { h: 56 }), { bg: JAUNE }, "Guillemets"), T("Il a cru que tout était écrit, et c'est peut-être le plus beau compliment qu'on nous ait fait.", C(-390, 92, 900, { fs: 54, lh: 1.15 }), M(132, { fs: 32, lh: 1.16 }), "t2", CL, "Citation"),
    ] })),

    section("photos-d-article", "Deux photos légendées", "journal blog article photos légendes reportage", () => { const l = im(2, 15); return { h: 0, hb: 80, hm: 0, hbm: 50, objets: [
      I(l[0], C(-560, 80, 640, { h: 430 }), M(50, { h: 220 }), {}, "Photo 1"), T("Le montage, à six heures du matin. Personne ne parle encore.", C(-560, "+12", 500, { fs: 15, lh: 1.5 }), M("+8", { fs: 14 }), "t5", {}, "Légende 1"), I(l[1], C(140, 190, 420, { h: 540, rot: 1.5 }), M("+28", { h: 380, rot: 1.5 }), {}, "Photo 2"), T("Le même endroit, douze heures plus tard.", C(140, "+22", 420, { fs: 15, lh: 1.5 }), M("+18", { fs: 14 }), "t5", {}, "Légende 2"),
    ] }; }),

    section("article-suivant", "Article d'avant, article d'après", "journal blog article suivant précédent navigation", () => { const l = im(2, 18); return { h: 340, hm: 420, c: { dep: "hidden", bg: N }, objets: [
      I(l[0], G(0, 0, 0, { acc: "c", x: -640, w: 640, h: 340 }), Em(0, { h: 210 }), { op: .45, sv: { op: .75, duree: 400 } }, "Photo d'avant"), I(l[1], C(0, 0, 640, { h: 340 }), Em(210, { h: 210 }), { op: .45, sv: { op: .75, duree: 400 } }, "Photo d'après"),
      F("", C(-3, -10, 6, { h: 360, rot: 4 }), CACHE, { bg: W }, "Coupure"), S("← Avant", C(-560, 110, 420), M(58), CL), T(A("Le silence dure maintenant neuf secondes"), C(-560, 140, 430, { fs: 32, lh: 1.15 }), M(82, { fs: 25, lh: 1.15 }), "t3", CL, "Article d'avant"), S("Après →", C(130, 110, 430), M(268), c(CL, { align: "right" })), T(A("Comment on répare une roue avec du miel"), C(130, 140, 430, { fs: 32, lh: 1.15 }), M(292, { fs: 25, lh: 1.15 }), "t3", c(CL, { align: "right" }), "Article d'après"),
    ] }; }),

    section("signature-d-article", "Signature et partage", "journal blog article auteur portrait partager réseaux", () => { const [a] = im(1, 2, "portrait"); return { h: 260, hm: 0, hbm: 46, objets: [
      I(a, C(-330, 70, 120, { h: 120, forme: "ellipse" }), C(-165, 50, 84, { h: 84, forme: "ellipse" }), {}, "Portrait"), T("Noé Brun", C(-180, 78, 260, { fs: 28, lh: 1.2 }), C(-66, 58, 230, { fs: 24, lh: 1.2 }), "t3", {}, "Nom"), T("Écrit dans le camion, dessine sur les nappes. S'occupe du son et des virages.", C(-180, 116, 300, { fs: 16 }), C(-66, 90, 230, { fs: 14, lh: 1.4 }), "t5", {}, "Texte"),
      T("Faire passer", C(190, 84, 150, { fs: 15 }), M("+28", { sous: "Texte", fs: 14 }), "t5", { gras: "600" }, "Mention"), X("partage", { sur: { whatsapp: 1, facebook: 1, mail: 1, copier: 1 }, taille: 40, gap: 8, fond: P3, couleur: N }, C(190, 112, 190), C(-165, "+8", 190), {}, "Partage"),
    ] }; }),

    section("carnet-de-bord", "Carnet de bord", "journal blog création notes dates manuscrit jours", () => { const t = [["Lundi", "On a tout posé par terre et on a regardé. Personne n'a rien dit. C'était bon signe."], ["Mardi", "Essayé la scène sans la musique. Essayé la musique sans la scène. Gardé la deuxième."], ["Jeudi", "Jour de relâche. Tout le monde est venu quand même."], ["Samedi", "Ça tient. On ne sait pas pourquoi, alors on ne touche plus à rien."]]; return { h: 0, hb: 90, hm: 0, hbm: 56, c: { bg: "#fffdf4", tex: [{ t: "lignes", a: 0, tl: 32, ep: 1, c: "#6a8fd8", f: 34 }] }, objets: [
      F("", C(-400, 0, 2, { h: 100, jusqua: "Note 4", pad: 90 }), C(-146, 0, 2, { h: 100, jusqua: "Note 4", pad: 56 }), { bg: "#ff6b6b" }, "Marge"), T("Semaine 3", C(-360, 70, 700, { fs: 72, lh: 1.1 }), C(-130, 44, 290, { fs: 50, lh: 1.1 }), "t2", c(NOIR, { font: pol("Caveat"), gras: "700" }), "Titre"),
      ...t.flatMap(([j, x], i) => [T(j, C(-570, i ? "+36" : "+30", 150, Object.assign({ fs: 34, lh: 1.2 }, { sous: i ? "Note " + i : "Titre" })), C(-130, i ? "+22" : "+18", 290, { fs: 29, lh: 1.15, al: "left", sous: i ? "Note " + i : "Titre" }), "t4", { color: R, font: pol("Caveat"), gras: "700", align: "right", ital: "normal" }, "Jour " + (i + 1)), T(x, C(-360, "+0", 720, { fs: 34, lh: 1.25, dans: "Jour " + (i + 1) }), C(-130, "+0", 290, { fs: 25, lh: 1.25 }), "t4", { color: "#24408e", font: pol("Caveat"), ital: "normal" }, "Note " + (i + 1))]),
    ] }; }),
  ], "Journal et articles");

  /* ---------- Boutique ---------- */
  const CHOSES = [["L'affiche", "10.–"], ["Le livre", "25.–"], ["Le t-shirt", "30.–"], ["La tasse", "18.–"], ["Le disque", "20.–"], ["Le sac", "15.–"]];
  ajouteModeles("Sections", [
    section("boutique-six-objets", "Six objets", "boutique vente produits grille prix acheter panier", () => { const l = im(6, 3); return { h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      ...CHOSES.flatMap(([n, p], i) => { const col = i % 3, lig = Math.floor(i / 3), gx = -560 + col * 390, mx = i % 2 ? 7 : -165, k = i + 1, hv = HV({ sc: 1.03, rot: [-1, 1, -1.5][col] }); return [
        I(l[i], C(gx, lig ? "+56" : 90, 340, Object.assign({ h: 340 }, lig ? { sous: "Prix " + (i - 2) } : {})), C(mx, i > 1 ? "+26" : 50, 158, Object.assign({ h: 180 }, i > 1 ? { sous: "Acheter " + (i - 1) } : {})), c({ rayon: 4 }, hv), "Objet " + k),
        T(n, C(gx, "+14", 220, { fs: 25, lh: 1.25, sous: "Objet " + k }), C(mx, "+8", 158, { fs: 20, lh: 1.2, sous: "Objet " + k }), "t3", {}, "Nom " + k), T(p, C(gx + 220, "+14", 120, { fs: 25, lh: 1.25, sous: "Objet " + k }), C(mx, "+0", 66, { fs: 17, lh: 2, al: "left", sous: "Nom " + k }), "t3", { align: "right", color: P3 }, "Prix " + k),
        B("Acheter", C(gx, "+4", 120, { h: 34, sous: "Nom " + k, hors: 1 }), C(mx + 66, "+2", 92, { h: 32, fs: 14, sous: "Nom " + k }), c(BT_LIEN(), { align: "left" }), "Acheter " + k)]; }), F("", C(-10, "+40", 20, { h: 1, sous: "Prix 6" }), CACHE, { bg: "#00000000" }, "Bas"),
    ] }; }),

    section("boutique-etageres", "Les étagères", "boutique vente produits étagère dessin objets vitrine magasin", () => { const planche = (y, my, n) => F("", C(-580, y, 1160, { h: 22 }), C(-175, my, 350, { h: 12 }), { bg: "#8a4b22", tex: [{ t: "fibres", f: 46 }], omb: { x: 0, y: 14, f: 18, c: "#00000066" } }, "Planche " + n);
      const ob = (fb, x, y, w, h, tel, bg, nom) => F(fb, C(x, y, w, { h }), tel ? C(tel[0], tel[1], tel[2], { h: tel[3] }) : CACHE, c({ bg }, HV({ dy: -10, rot: -3 })), nom), et = ([t, p, x, y, mx, my, r]) => T(`${t}<br><b>${p}</b>`, C(x, y, 150, { fs: 17, lh: 1.25, rot: r }), mx == null ? CACHE : C(mx, my, 92, { fs: 12, lh: 1.25, rot: r }), "t5", c(mil, { bg: PAPIER, color: N, rayon: 3, pt: 6, pb: 6 }), "Étiquette " + t);
      return { h: 850, hm: 650, c: { bg: "#3b2230", tex: [{ t: "grain", f: 20 }] }, objets: [
        T("Servez-vous", C(-560, 46, 1120, { fs: 76, lh: 1.1 }), M(34, { fs: 46, lh: 1.1 }), "t1", c(mil, CL), "Titre"), planche(400, 284, 1), planche(730, 536, 2),
        ob("parchemin", -540, 200, 160, 200, [-165, 186, 76, 98], PAPIER, "Affiche"), ob("cahier", -250, 236, 130, 164, [-46, 200, 66, 84], P3, "Livre"), ob("chemise", 20, 220, 200, 180, [64, 196, 94, 88], R, "T-shirt"), ob("plume", 360, 216, 130, 184, null, JAUNE, "Plume"),
        ob("roue", -530, 550, 180, 180, [-170, 436, 100, 100], JAUNE, "Roue"), ob("cocotte", -230, 596, 170, 134, [-46, 462, 92, 74], W, "Cocotte"), ob("chapeau", 40, 570, 190, 160, [66, 452, 100, 84], P3, "Chapeau"), ob("massue", 390, 526, 90, 204, null, R, "Massue"),
        ...[["Affiche", "10.–", -534, 430, -172, 304, -3], ["Livre", "25.–", -260, 430, -58, 304, 2], ["T-shirt", "30.–", 46, 430, 66, 304, -2], ["Plume", "3.–", 352, 430, null, 0, 3], ["Roue", "90.–", -514, 760, -166, 556, 2], ["Cocotte", "5.–", -220, 760, -46, 556, -2], ["Chapeau", "45.–", 60, 760, 70, 556, 3]].map(et), B("Commander", C(340, 768, 200, { h: 50 }), C(-80, 608, 160, { h: 0, hide: true }), BT_BLANC()),
      ] }; }),

    section("boutique-fiche", "Fiche d'un objet", "boutique vente produit fiche détail acheter prix tailles photos", () => { const l = im(4, 11); return { h: 760, hm: 0, hbm: 60, objets: [
      I(l[0], C(-580, 80, 560, { h: 470 }), M(44, { h: 360 }), {}, "Photo"), ...[1, 2, 3].map(i => I(l[i], C(-580 + (i - 1) * 192, 564, 176, { h: 130 }), C(-165 + (i - 1) * 113, "+10", 104, { h: 80, sous: "Photo" }), HV({ sc: 1.05 }), "Détail " + i)),
      S("Série limitée", C(50, 110, 480), M("+24", { sous: "Détail 1" })), T("Le livre de bord", C(50, 138, 520, { fs: 56, lh: 1.05 }), M("+6", { fs: 40, lh: 1.05 }), "t2", {}, "Titre"), T("25.–", C(50, "+14", 300, { fs: 42, lh: 1.1 }), M("+8", { fs: 34, lh: 1.1 }), "t3", { color: P3 }, "Prix"), T("Cent vingt pages de croquis, de listes de courses et de mots volés en répétition. Imprimé à deux pas d'ici, cousu à la main.", C(50, "+14", 480), M("+10"), "t5", {}, "Texte"),
      X("accordeon", { items: [{ t: "Dimensions et papier", texte: "16 × 22 cm, 120 pages, papier recyclé 120 g.", ouvert: false }, { t: "Envoi", texte: "Posté le lundi et le jeudi. Comptez trois jours pour la Suisse, une semaine pour l'Europe.", ouvert: false }, { t: "Le prendre sur place", texte: "À la billetterie, les soirs de représentation.", ouvert: false }], un: true, signe: "plus", traits: true, gap: 0, px: 0, py: 14, sc: P3 }, C(50, "+22", 500, { he: 160 }), M("+18", { he: 170 }), { st: "t5" }, "Détails"), B("Commander", C(50, "+28", 240, { h: 58 }), C(-165, "+22", 330, { h: 56 }), BT_PLEIN()),
    ] }; }),

    section("boutique-vedette", "L'objet vedette", "boutique vente produit mise en avant nouveauté prix éclat", () => { const [a] = im(1, 14); return { h: 640, hm: 680, c: { bg: JAUNE }, objets: [
      F(["soleiltourne", { n: 20, t: 20 }], C(-560, 10, 620, { h: 620 }), C(-170, 10, 340, { h: 340 }), c({ bg: W, op: .7 }, sansfin("tourne", { dur: 50 })), "Rayons"), I(a, C(-430, 110, 360, { h: 420, rot: -5 }), C(-100, 56, 200, { h: 236, rot: -5 }), c(ombre(20, 40), HV({ rot: 0, sc: 1.04 })), "Photo"), F(["boum", { n: 14 }], C(-150, 70, 190, { h: 190 }), C(54, 34, 110, { h: 110 }), c({ bg: R }, sansfin("pulse", { amp: 6, dur: 1.6 })), "Éclat"), T("30.–", C(-150, 130, 190, { fs: 52, lh: 1.2, rot: 8 }), C(54, 68, 110, { fs: 30, lh: 1.3, rot: 8 }), "t1", c(mil, CL, { blanc: "nowrap" }), "Prix"),
      T("Le t-shirt<br>qui gratte pas", C(90, 170, 480, { fs: 66, lh: 1 }), M(338, { fs: 46, lh: 1.02 }), "t1", NOIR, "Titre"), T("Coton bio, encre à l'eau, coupe droite. Du XS au XXL, et un seul exemplaire en XXXL.", C(92, "+20", 420), M("+14"), "t5", NOIR, "Texte"), B("Je le veux", C(92, "+26", 220, { h: 58 }), C(-165, "+20", 200, { h: 54 }), BT_NOIR),
    ] }; }),

    section("boutique-affiches", "Affiches au mur", "boutique vente affiches mur cadres sérigraphie tirages", () => { const l = [...Array(3)].map((_, i) => exemple(i + 4, "debout")); return { h: 700, hm: 0, hbm: 56, c: { bg: "#e9e1d2" }, objets: [
      T("Les affiches, en vrai papier", C(-560, 54, 900), M(44), "t2", NOIR, "Titre"), ...l.flatMap((s, i) => { const gx = -520 + i * 370, k = i + 1; return [F("", C(gx, 150, 300, { h: 400 }), C(-120, i ? "+30" : "+22", 240, { h: 320, sous: i ? "Détail " + i : "Titre" }), c({ bg: W, bd: { e: 10, c: N } }, ombre(18, 30)), "Cadre " + k), I(s, C(gx + 28, 178, 244, { h: 344 }), C(-98, "+22", 196, { h: 276, dans: "Cadre " + k }), HV({ sc: 1.05 }), "Affiche " + k), T(["Le fil", "La chute", "Le retour"][i] + ` <b>${[10, 12, 10][i]}.–</b>`, C(gx, 572, 300, { fs: 24, lh: 1.25 }), C(-120, "+12", 240, { fs: 22, lh: 1.2, sous: "Cadre " + k }), "t3", c(mil, NOIR), "Nom " + k), T("50 × 70 cm, trois couleurs", C(gx, 606, 300, { fs: 15 }), C(-120, "+2", 240, { fs: 14 }), "t5", c(mil, NOIR), "Détail " + k)]; }),
    ] }; }),

    section("bon-cadeau", "Bon cadeau", "boutique bon cadeau offrir carte anniversaire noël", () => ({ h: 620, hm: 620, c: { deg: { a: 130, c1: R, c2: V } }, objets: [
      F("ticketdents", C(-500, 90, 760, { h: 400, rot: -4 }), C(-165, 60, 330, { h: 260, rot: -3 }), c({ bg: PAPIER, tex: [GRAIN], omb: { x: 0, y: 24, f: 40, c: "#00000066", forme: true } }, HV({ rot: 0, sc: 1.02 })), "Bon"), S("Bon pour", C(-420, 148, 500, { rot: -4 }), C(-130, 96, 260, { rot: -3 }), { color: R }), T("Deux places et un verre", C(-424, 176, 600, { fs: 68, lh: 1.02, rot: -4 }), C(-132, 118, 264, { fs: 34, lh: 1.05, rot: -3 }), "t1", NOIR, "Titre"),
      T("Offert par ……………………<br>à ……………………", C(-404, 356, 560, { fs: 27, lh: 1.5, rot: -4 }), C(-124, 212, 260, { fs: 18, lh: 1.6, rot: -3 }), "t4", { color: V, font: pol("Caveat"), ital: "normal" }, "À remplir"), F(["noeud", {}], C(128, 52, 190, { h: 130, rot: 14 }), C(70, 36, 96, { h: 66, rot: 14 }), { bg: JAUNE }, "Nœud"),
      T("Le cadeau qui ne prend pas la poussière", C(316, 214, 290, { fs: 38, lh: 1.12 }), M(366, { fs: 32, lh: 1.12 }), "t2", CL, "Phrase"), B("Offrir un bon", C(316, "+24", 220, { h: 56 }), C(-110, "+20", 220, { h: 54 }), { bg: JAUNE, color: N, gras: "700", rayon: 40 }),
    ] })),

    section("boutique-commande", "Bon de commande", "boutique commande formulaire total acheter payer livraison", () => { const K = { fond: PAPIER, hex: PAPIER, sombre: false, coul: N, acc: R }, d = FormuModeles.DEPARTS.find(x => x.id === "commande").fait(K); d.mail = mailDuSite(); return { h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      T("Ta commande", C(-560, 90, 460, { fs: 76, lh: 1 }), M(54, { fs: 48, lh: 1.05 }), "t1", NOIR, "Titre"), T("Coche, compte, envoie. On te répond avec les informations de paiement, et on poste le lundi et le jeudi.", C(-556, "+20", 380), M("+12"), "t5", NOIR, "Texte"), F("avion", C(-540, "+40", 200, { h: 130, rot: -10 }), CACHE, c({ bg: R }, sansfin("flotte", { amp: 10, dur: 4 })), "Avion"), X("formulaire", d, C(-20, 90, 580), M("+24", { sous: "Texte" }), c(NOIR, { st: "t5" }), "Commande"),
    ] }; }),

    section("boutique-rassure", "Envoi, retrait, retour", "boutique livraison envoi retrait échange informations pratiques", () => { const t = [["boutique", "À retirer sur place", "À la billetterie, les soirs de spectacle. On te le garde deux mois."], ["cadeau", "Envoyé chez toi", "Posté le lundi et le jeudi. 7.– pour la Suisse, 12.– pour l'Europe."], ["main", "Si ça ne va pas", "Trop petit, trop jaune ? Tu le renvoies dans les deux semaines, on échange."]]; return { h: 0, hb: 70, hm: 0, hbm: 50, c: { bg: N }, objets: [
      ...t.flatMap(([p, n, x], i) => { const gx = -560 + i * 390, k = i + 1; return [T(picto(p), C(gx, 74, 60, { fs: 44, lh: 1.2 }), M(i ? "+30" : 50, Object.assign({ w: 50, fs: 36, lh: 1.2 }, i ? { sous: "Texte " + i } : {})), "t3", { color: JAUNE }, "Signe " + k), T(n, C(gx, "+12", 330, { fs: 27, lh: 1.2, sous: "Signe " + k }), C(-100, "+2", 265, { fs: 24, lh: 1.2, dans: "Signe " + k }), "t3", CL, "Nom " + k), T(x, C(gx, "+8", 320, { sous: "Nom " + k }), C(-100, "+6", 265, { fs: 15, sous: "Nom " + k }), "t5", CL, "Texte " + k)]; }),
    ] }; }),
  ], "Boutique");
})();
