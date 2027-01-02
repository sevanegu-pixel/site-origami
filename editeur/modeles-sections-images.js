/* Origami Atelier : les modèles de sections, « Textes et images » et « Galeries ». Écrites avec MSX (modeles-sections.js), comme les grandes ouvertures
   (modeles-sections-ouvertures.js) : les images sont celles du site, ou des dessins d'exemple, et chaque chose se place d'après la hauteur vraie des textes. */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, defile, lettres, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const PAPIER = "#f3ead7", JAUNE = "#ffd23f", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 }, im = (n, i, genre) => imagesModele(n, { i, genre });
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" }, BT_NOIR = { bg: N, color: W, gras: "600" };
  const PHR = "Quelques lignes pour présenter ce qui compte : ce que vous faites, pour qui, et pourquoi. Double-clic pour écrire.";
  const LONG = "Tout a commencé avec une salle vide, trois chaises et une envie de faire ensemble. On a essayé, raté, recommencé, et un soir des gens sont venus. Ils sont restés après, pour parler, pour ranger, pour proposer autre chose. Depuis, la porte est restée ouverte.<br><br>On ne sait toujours pas très bien comment nommer ce qu'on fait. Un peu de cirque, un peu de théâtre, beaucoup de patience, et des mains qui savent porter. Ce qui compte, c'est ce qui se passe entre les gens quand la lumière baisse.";
  const ombre = (y, f, a) => ({ omb: { x: 0, y: y || 14, f: f || 34, c: a || "#0000004d" } }), HV = (...l) => ({ sv: Object.assign({ duree: 350 }, ...l) });

  ajouteModeles("Sections", [
    section("texte-trois-images", "Texte et trois images", "texte photos mosaïque présentation à propos", () => { const a = im(3, 5); return { h: 700, hm: 0, hbm: 60, objets: [
      I(a[0], C(-560, 80, 330, { h: 400 }), M(60, { h: 240 }), {}, "Image 1"), I(a[1], C(-210, 80, 250, { h: 220 }), C(-165, 310, 160, { h: 150 }), {}, "Image 2"), I(a[2], C(-210, 320, 250, { h: 300 }), C(5, 310, 160, { h: 150 }), {}, "Image 3"),
      F("", C(-560, 500, 330, { h: 120 }), CACHE, { bg: P3 }, "Aplat"), T("Depuis 2012", C(-534, 540, 280, { fs: 32, lh: 1.2 }), CACHE, "t2", NOIR, "Année"),
      S("Qui nous sommes", C(110, 110, 440), M(496)), T("Une maison pour essayer", C(108, "+10", 450, { fs: 56, lh: 1.06 }), M("+8", { fs: 38, lh: 1.08 }), "t2", {}, "Titre"), T(PHR, C(110, "+22", 430), M("+16"), "t5", {}, "Texte"), T(PHR, C(110, "+16", 430), CACHE, "t5", {}, "Texte 2"),
      B("Nous connaître", C(110, "+28", 200, { h: 54 }), M("+22", { w: 200, h: 52 }), BT_PLEIN()),
    ] }; }),

    section("grand-texte", "Grand texte à lettrine", "texte long article deux colonnes lettrine histoire édito", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      S("Notre histoire", C(-560, 84, 300), M(56)), T("Trois chaises et une salle vide", C(-562, "+10", 400, { fs: 54, lh: 1.06 }), M("+8", { fs: 38, lh: 1.08 }), "t2", {}, "Titre"),
      L(C(-560, "+26", 120, { h: 10, sous: "Titre" }), M("+14", { w: 110, h: 10, sous: "Titre" }), { couleur: R, ep: 5, tremble: 8, trn: 5 }, "Trait tordu"),
      T(LONG, C(-100, 88, 660, { fs: 18, lh: 1.7 }), M("+46", { fs: 16.5, lh: 1.65, sous: "Titre" }), "t5", { cols: 2, colg: 36, colsm: 1, lett: { n: 3, m: 10, c: P3 } }, "Texte"),
    ] })),

    section("phrase-surlignee", "Phrase surlignée", "texte grand manifeste surligné marqueur animé conviction", () => ({ h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: PAPIER }, objets: [
      X("cp-annote", { texte: "On croit aux *mains sales*, aux idées qui débordent et aux soirées *qui finissent tard*.", forme: "highlight", couleur: JAUNE, ep: 2, passes: 1, duree: .9, marge: 4, quand: "ecran" }, C(-500, 110, 1000, { fs: 66, lh: 1.22 }), M(70, { fs: 34, lh: 1.28 }), c(mil, NOIR, { st: "t2" }), "Phrase"),
      T("Prénom Nom, qui a la clé", C(-300, "+34", 600), M("+22"), "t5", c(mil, NOIR), "Signature"),
    ] })),

    section("image-qui-depasse", "Image qui dépasse", "texte image panneau couleur débordement superposition", () => { const [a] = im(1, 7); return { h: 660, hm: 0, hbm: 40, objets: [
      F("", C(-560, 130, 1120, { h: 440, bords: { haut: { type: "penche", inc: 26 }, bas: { type: "penche", inc: -20 } } }), Em(240, { h: 560, jusqua: "Lien", pad: 46, bords: { haut: { type: "penche", inc: 22 } } }), { bg: V }, "Panneau"),
      I(a, C(-490, 60, 420, { h: 540, rot: -2 }), C(-145, 56, 290, { h: 330, rot: -2 }), ombre(20, 50, "#00000066"), "Image"),
      S("En ce moment", C(0, 210, 480), M(424), { color: JAUNE }), T("Ça déborde, et c'est très bien", C(-2, "+10", 500, { fs: 52, lh: 1.06 }), M("+8", { fs: 36, lh: 1.08 }), "t2", CL, "Titre"), T(PHR, C(0, "+20", 470), M("+14"), "t5", CL, "Texte"), B("Lire la suite", C(0, "+26", 180, { h: 52 }), M("+20", { w: 180, h: 50 }), BT_BLANC(), "Lien"),
    ] }; }),

    section("images-decalees", "Deux images décalées", "texte image superposées parallaxe défilement décalé", () => { const a = im(2, 9); return { h: 760, hm: 0, hbm: 60, objets: [
      I(a[0], C(40, 70, 430, { h: 500 }), C(-165, 60, 250, { h: 290 }), defile({ py: 40 }), "Image 1"), I(a[1], C(330, 380, 250, { h: 300 }), C(25, 240, 140, { h: 170 }), c(defile({ py: -60 }), { bd: { e: 8, c: "var(--mep-c1,#0b0a10)" } }), "Image 2"),
      S("Sur la route", C(-560, 190, 460), M(440)), T("Deux valises, un camion, et le reste suit", C(-562, "+12", 520, { fs: 58, lh: 1.05 }), M("+8", { fs: 38, lh: 1.08 }), "t2", {}, "Titre"), T(PHR, C(-560, "+22", 440), M("+16"), "t5", {}, "Texte"), B("Voir la tournée →", C(-560, "+26", 240, { h: 40 }), M("+18", { w: 240, h: 40 }), c(BT_LIEN(), { align: "left" })),
    ] }; }),

    section("mots-de-travers", "Mots de travers", "texte manifeste typographie tordue penchée grand valeurs", () => { const l = [["On aime", 64, -520, 90, -3, {}], ["ce qui tremble", 104, -330, 150, 2, { color: P3 }], ["ce qui dépasse", 84, -420, 282, -1.5, {}], ["et surtout", 50, 90, 392, 4, { color: R }], ["ce qui n'était pas prévu.", 80, -500, 446, -2, {}]]; return { h: 730, hm: 520, objets: [
      ...l.map(([t, fs, x, y, rot, co], i) => T(t, C(x, y, 600 - x, { fs, lh: 1.15, rot }), C(-172 + [0, 14, 4, 90, 0][i], [56, 104, 176, 250, 300][i], 345 - [0, 14, 4, 90, 0][i], { fs: [34, 47, 43, 30, 28][i], lh: 1.15, rot }), "t1", c(co, { blanc: "nowrap" }, entre(i % 2 ? "versGauche" : "versDroite", { del: i * .15 })), "Ligne " + (i + 1))),
      T(PHR, C(100, 592, 440), M(396), "t5", {}, "Texte"),
    ] }; }),

    section("page-de-carnet", "Page de carnet", "texte cahier manuscrit notes carnet de bord journal intime", () => { const [a] = im(1, 4); return { h: 760, hm: 830, c: { bg: P3 }, objets: [
      F("", C(-480, 70, 960, { h: 620, rot: -1 }), C(-172, 40, 344, { h: 740, rot: -1 }), c({ bg: "#fffdf4", tex: [{ t: "lignes", a: 0, tl: 38, ep: 1, f: 30, c: "#6a8fd8" }] }, ombre(18, 44)), "Page"), F("", C(-392, 70, 2, { h: 620, rot: -1 }), C(-136, 40, 2, { h: 740, rot: -1 }), { bg: "#ff6b6b" }, "Marge"),
      T("Lundi, premier jour", C(-366, 96, 520, { fs: 56, lh: 1.1, rot: -1 }), C(-122, 62, 284, { fs: 38, lh: 1.1, rot: -1 }), "t2", c(NOIR, { font: pol("Caveat"), gras: "700" }), "Titre"),
      T("Il pleut. La salle est froide mais la lumière est belle. On a passé la matinée à pousser des caisses, l'après-midi à les remettre à leur place.<br>À 17 h, quelqu'un a ri, et on a compris de quoi parlerait la pièce.", C(-366, "+10", 470, { fs: 29, lh: 1.31, rot: -1 }), C(-122, "+6", 284, { fs: 24, lh: 1.4, rot: -1 }), "t5", c({ color: "#24408e", font: pol("Caveat"), gras: "500" }), "Texte"),
      F("", C(150, 150, 280, { h: 330, rot: 5 }), C(-70, 480, 210, { h: 248, rot: 4 }), c({ bg: W }, ombre(10, 26)), "Papier photo"), I(a, C(164, 164, 252, { h: 252, rot: 5 }), C(-59, 491, 188, { h: 188, rot: 4 }), {}, "Photo"), F("scotch", C(226, 128, 130, { h: 38, rot: -2 }), C(-6, 468, 90, { h: 26, rot: -2 }), { bg: "#ffd23fbf" }, "Scotch"),
      T("la salle, avant", C(176, 424, 230, { fs: 28, lh: 1.1, rot: 5 }), C(-58, 684, 186, { fs: 23, lh: 1.1, rot: 4 }), "t5", c(mil, NOIR, { font: pol("Caveat") }), "Légende"),
      F("flecheboucle", C(60, 520, 110, { h: 90, rot: -20 }), CACHE, { bg: R }, "Flèche"),
    ] }; }),

    section("avant-apres", "Avant et après", "comparaison avant après curseur transformation rénovation", () => { const a = im(2, 2); return { h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      T("Avant, après", C(-400, 76, 800), M(52), "t2", mil, "Titre"), T("Glisse le trait pour voir la différence.", C(-300, "+8", 600), M("+6"), "t5", mil, "Sous-titre"),
      X("cp-avantapres", { a: a[0], b: a[1], altA: "Avant", altB: "Après", pos: 50, la: "Avant", lb: "Après", trait: W, ep: 3, ef: N, ec: W }, C(-480, "+34", 960, { h: 520 }), M("+24", { h: 260 }), {}, "Avant et après"),
    ] }; }),

    section("carte-qui-penche", "Image qui suit la souris", "texte image 3D relief penche carte interactive", () => { const [a] = im(1, 0, "debout"); return { h: 680, hm: 0, hbm: 60, objets: [
      F("tache", C(-570, 70, 560, { h: 540 }), C(-180, 50, 360, { h: 360 }), c({ bg: V }, sansfin("tourne", { dur: 60 })), "Tache"),
      X("cp-penche", { src: a, max: 16, echelle: 1.05, persp: 800, vitesse: 400, reflet: true, refletMax: .4 }, C(-450, 90, 340, { h: 480 }), C(-115, 70, 230, { h: 320 }), {}, "Carte qui penche"),
      S("À toucher", C(70, 180, 460), M(430)), T("Passe la souris, ça bouge", C(68, "+10", 480, { fs: 58, lh: 1.05 }), M("+8", { fs: 38, lh: 1.08 }), "t2", {}, "Titre"), T(PHR, C(70, "+20", 430), M("+14"), "t5", {}, "Texte"), B("Essayer", C(70, "+26", 160, { h: 54 }), M("+20", { w: 160, h: 52 }), BT_PLEIN()),
    ] }; }),

    section("portrait-et-bulle", "Portrait et bulle", "texte portrait bulle bd parole mot de équipe direction", () => { const [a] = im(1, 2, "portrait"); return { h: 600, hm: 0, hbm: 60, c: { bg: JAUNE }, objets: [
      F("bulle", C(-170, 80, 700, { h: 400 }), C(-170, 50, 340, { h: 330 }), { bg: W }, "Bulle"), T("« Si personne ne s'est trompé, c'est qu'on n'a pas vraiment essayé. »", C(-110, 128, 580, { fs: 46, lh: 1.15, jusqua: "Bulle" }), C(-142, 84, 284, { fs: 31, lh: 1.18 }), "t2", NOIR, "Parole"),
      I(a, C(-540, 210, 300, { h: 300 }), C(-165, 404, 130, { h: 130 }), { rond: true, bd: { e: 6, c: N } }, "Portrait"), T("<strong>Prénom Nom</strong><br>direction artistique", C(-110, 508, 400), C(-15, 440, 180), "t5", NOIR, "Nom"),
    ] }; }),

    section("image-en-arche", "Image en arche", "texte image arche arrondie porte élégant doux", () => { const [a] = im(1, 1, "debout"); return { h: 760, hm: 0, hbm: 60, objets: [
      F("arche", C(-560, 60, 470, { h: 640 }), C(-150, 46, 300, { h: 390 }), { bd: { e: 2, c: P3 }, bg: "#9781ff26" }, "Arche du fond"), I(a, C(-530, 100, 410, { h: 600, fb: ["arche", {}] }), C(-130, 70, 260, { h: 366, fb: ["arche", {}] }), {}, "Image"),
      F("fleur", C(-170, 560, 130, { h: 130 }), C(80, 370, 78, { h: 78 }), c({ bg: R }, sansfin("tourne", { dur: 26 })), "Fleur"),
      S("Le lieu", C(30, 210, 480), M(474)), T("Pousse la porte, il y a du thé", C(28, "+12", 530, { fs: 60, lh: 1.05 }), M("+8", { fs: 39, lh: 1.08 }), "t2", {}, "Titre"), T(PHR, C(30, "+22", 460), M("+14"), "t5", {}, "Texte"), B("Venir nous voir", C(30, "+28", 200, { h: 54 }), M("+20", { w: 200, h: 52 }), BT_PLEIN({ rayon: 40 })),
    ] }; }),

    section("trois-idees", "Trois idées et leurs signes", "texte trois colonnes valeurs symboles formes atouts engagements", () => { const l = [["etoile4", "Porter", "Des corps, des idées, des chaises. On porte tout, et on se relaie.", P3], ["tache", "Mélanger", "Les âges, les métiers, les langues. Le mélange fait partie du travail.", R], ["spirale", "Recommencer", "Autant de fois qu'il faut. La première idée est rarement la bonne.", JAUNE]]; return { h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      T("Ce qui nous tient debout", C(-560, 80, 900, { fs: 60, lh: 1.05 }), M(54, { fs: 40, lh: 1.08 }), "t2", {}, "Titre"),
      ...l.flatMap(([f, t, x, co], i) => [F(f, C(-560 + i * 390, 200, 120, { h: 120 }), M(i ? "+38" : "+30", { w: 84, h: 84, decor: 0, sous: i ? "Texte " + i : "Titre" }), c({ bg: co }, sansfin("tourne", { dur: 30 + i * 8 })), "Signe " + (i + 1)), T(t, C(-560 + i * 390, 346, 340, { fs: 34, lh: 1.15 }), M("+16", { fs: 29, lh: 1.15, sous: "Signe " + (i + 1) }), "t3", {}, "Idée " + (i + 1)), T(x, C(-560 + i * 390, "+10", 330, { sous: "Idée " + (i + 1) }), M("+6", { sous: "Idée " + (i + 1) }), "t5", {}, "Texte " + (i + 1))]),
    ] }; }),

    section("carte-sur-photo", "Carte posée sur une photo", "texte image de fond carte papier superposé lieu", () => { const [a] = im(1, 8); return { h: 720, hm: 660, c: { bgi: a, bgs: "cover", voile: "#0b0a1033" }, objets: [
      F(["bancal", { f: 5, z: 4 }], D(80, 110, 480, { h: 500 }), C(-170, 250, 340, { h: 366 }), c({ bg: PAPIER, tex: [GRAIN] }, ombre(20, 50, "#00000080"), entre("versGauche")), "Carte"),
      S("Le quartier", D(130, 170, 380), C(-135, 290, 270), { color: R }), T("Au fond de la cour, à gauche", D(130, "+10", 380, { fs: 46, lh: 1.08 }), C(-136, "+8", 272, { fs: 34, lh: 1.1 }), "t2", NOIR, "Titre"), T(PHR, D(130, "+18", 380), C(-135, "+12", 270), "t5", NOIR, "Texte"), B("Y aller", D(360, "+24", 150, { h: 50 }), C(-135, "+18", 150, { h: 48 }), BT_NOIR),
    ] }; }),
  ], "Textes et images");

  const gal = (srcs, d) => Object.assign({ items: srcs.map(src => ({ src })), fit: "cover", clic: "agrandir", survol: "zoom" }, d);
  ajouteModeles("Sections", [
    section("galerie-mosaique", "Mosaïque", "galerie photos hauteurs libres masonry maçonnerie", () => ({ h: 0, hb: 80, hm: 0, hbm: 56, objets: [
      T("En images", C(-560, 70, 600), M(50), "t2", {}, "Titre"), T("Clique sur une photo pour l'agrandir.", C(160, 88, 400), M(104, { al: "left" }), "t5", { align: "right" }, "Aide"),
      X("galerie", gal(im(9, 0), { mode: "mosaique", cols: 3, colsm: 2, gap: 14, rayon: 6 }), C(-560, 160, 1120, { he: 1100 }), M(150, { he: 1000 }), {}, "Galerie"),
    ] })),

    section("photos-sur-un-fil", "Photos sur un fil", "galerie polaroid corde à linge pinces guirlande souvenirs", () => { const a = im(5, 3), P = [[-570, 148, -5], [-345, 186, 3], [-115, 200, -2], [115, 184, 4], [342, 146, -4]], Q = [[-172, 120, -5], [0, 138, 4], [-172, 400, 3], [0, 410, -4], null]; return { h: 530, hm: 680, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      T("Ça sèche encore", C(-400, 44, 800, { fs: 56, lh: 1.1 }), M(36, { fs: 40, lh: 1.1 }), "t2", c(mil, NOIR), "Titre"),
      L(E(112, { h: 110 }), Em(100, { h: 50 }), { pts: [[0, 0], [50, 90], [100, 0]], courbe: true, couleur: N, ep: 3 }, "Fil"), L(CACHE, Em(376, { h: 50 }), { pts: [[0, 0], [50, 90], [100, 0]], courbe: true, couleur: N, ep: 3 }, "Fil 2"),
      ...a.flatMap((src, i) => { const [x, y, r] = P[i], q = Q[i], w = 220, k = 164, pl = (dx, dy, l, h, mx, my, ml, mh) => [C(x + dx, y + dy, l, { h, rot: r }), q ? C(q[0] + mx, q[1] + my, ml, { h: mh, rot: q[2] }) : CACHE]; const bal = sansfin("balance", { amp: 2, dur: 4 + i * .4 });
        return [F("", ...pl(0, 0, w, 262, 0, 0, k, 196), c({ bg: W }, ombre(8, 20, "#00000033"), bal), "Papier " + (i + 1)), I(src, ...pl(12, 12, w - 24, w - 24, 9, 9, k - 18, k - 18), bal, "Photo " + (i + 1)), F(["bancal", { f: 8, z: i }], ...pl(w / 2 - 8, -24, 16, 44, k / 2 - 6, -18, 12, 32), { bg: [R, P3, JAUNE, V, R][i] }, "Pince " + (i + 1))]; }),
    ] }; }),

    section("photos-decoupees", "Photos découpées", "galerie formes cercle étoile hexagone découpe ludique couleurs", () => { const a = im(6, 1), fo = ["ellipse", ["tache", {}], "hexagone", ["fleur", {}], ["arche", {}], ["sceau", { n: 12 }]], co = [P3, R, JAUNE, V, R, P3]; return { h: 800, hm: 820, objets: [
      T("De toutes les formes", C(-560, 64, 1120), M(46), "t2", mil, "Titre"),
      ...a.flatMap((src, i) => { const x = -540 + (i % 3) * 380, y = 160 + Math.floor(i / 3) * 310, mx = -165 + (i % 2) * 170, my = 116 + Math.floor(i / 2) * 226, f = fo[i], p = (q, h) => Object.assign(q, typeof f === "string" ? { forme: f } : { fb: f }, { h }); return [
        F("", p(C(x + 16, y + 14, 300), 280), p(C(mx + 8, my + 8, 156), 200), { bg: co[i] }, "Ombre " + (i + 1)), I(src, p(C(x, y, 300), 280), p(C(mx, my, 156), 200), HV({ rot: i % 2 ? 4 : -4, sc: 1.04 }), "Photo " + (i + 1))]; }),
    ] }; }),

    section("pellicule", "Pellicule", "galerie film cinéma argentique négatif bande", () => { const a = im(8, 2), PE = p => Object.assign(p, { fb: ["bandesvert", { c: 1, e: 0 }] }); return { h: 760, hm: 660, c: { bg: PAPIER }, objets: [
      T("36 poses", C(-560, 60, 600, { fs: 72, lh: 1 }), M(44, { fs: 46, lh: 1 }), "t1", NOIR, "Titre"), T("Pellicule noir et blanc, 400 ISO, mars.", C(200, 92, 360), M(98, { al: "left" }), "t5", c(NOIR, { align: "right" }), "Légende"),
      ...[0, 1].flatMap(r => { const y = 180 + r * 270, my = 150 + r * 240, rot = r ? 1.5 : -2; return [F("", C(-1400, y, 2800, { h: 230, rot }), C(-500, my, 1000, { h: 204, rot }), { bg: "#14110f" }, "Bande " + (r + 1)),
        ...[14, 200].map((dy, k) => L(C(-1400, y + dy, 2800, { h: 16, rot }), C(-500, my + [8, 180][k], 1000, { h: 14, rot }), { couleur: PAPIER, ep: 14, trait: "tirets" }, "Perforations")),
        ...[0, 1, 2, 3].map(i => I(a[r * 4 + i], C(-630 + i * 320, y + 38, 300, { h: 154, rot }), i < 3 ? C(-215 + i * 146, my + 30, 136, { h: 142, rot }) : CACHE, c({ fil: { gris: 100, con: 115 } }, HV({ fil: {} })), "Photo " + (r * 4 + i + 1)))]; }),
    ] }; }),

    section("une-grande-quatre", "Une grande et quatre petites", "galerie grille asymétrique une à la une", () => { const a = im(5, 4); return { h: 720, hm: 700, objets: [
      I(a[0], C(-560, 70, 640, { h: 580 }), M(56, { h: 300 }), HV({ sc: 1.015 }), "Grande photo"), ...[1, 2, 3, 4].map((n, i) => I(a[n], C(96 + (i % 2) * 240, 70 + Math.floor(i / 2) * 298, 224, { h: 282 }), C(-165 + (i % 2) * 170, 366 + Math.floor(i / 2) * 146, 160, { h: 136 }), HV({ sc: 1.03 }), "Photo " + n)),
      F("bancal", C(-600, 540, 340, { h: 84, rot: -3 }), C(-180, 300, 230, { h: 62, rot: -3 }), { bg: R }, "Étiquette"), T("Côté coulisses", C(-580, 556, 300, { fs: 36, lh: 1.3, rot: -3 }), C(-168, 310, 210, { fs: 26, lh: 1.5, rot: -3 }), "t2", CL, "Titre"),
    ] }; }),

    section("photos-en-biais", "Bandes penchées", "galerie diagonale penchée parallélogrammes dynamique pleine largeur", () => { const a = im(5, 6); return { h: 620, hm: 640, objets: [
      ...a.map((src, i) => I(src, C(-760 + i * 300, 60, 380, { h: 480, fb: ["parallelo", { p: 32 }] }), i < 4 ? Em(40 + i * 140, { h: 178, bords: { haut: { type: "penche", inc: i % 2 ? 30 : -30 }, bas: { type: "penche", inc: i % 2 ? -30 : 30 } } }) : CACHE, c(HV({ dy: -14 }), entre("monte", { del: i * .1 })), "Photo " + (i + 1))),
      F("bancal", C(-250, 440, 500, { h: 130, rot: -2 }), C(-150, 270, 300, { h: 96, rot: -2 }), { bg: JAUNE }, "Carton"), T("Toutes les photos", C(-230, 474, 460, { fs: 44, lh: 1.3, rot: -2 }), C(-140, 292, 280, { fs: 31, lh: 1.5, rot: -2 }), "t2", c(mil, NOIR), "Titre"),
    ] }; }),

    section("livre-photo", "Livre à feuilleter", "galerie livre album pages tourner feuilleter", () => ({ h: 800, hm: 560, c: { bg: V }, objets: [
      T("L'album de la saison", C(-400, 60, 800), M(44), "t2", c(mil, CL), "Titre"), T("Attrape un coin de page et tourne.", C(-300, 122, 600), M(94), "t5", c(mil, CL), "Aide"),
      X("cp-livre", { items: im(6, 2, "debout").map(src => ({ src })), couverture: true, ombre: .5, vitesse: 900, ratio: .74 }, C(-400, 180, 800, { h: 540 }), C(-165, 140, 330, { h: 360 }), {}, "Livre"),
    ] })),

    section("planche-contact", "Planche contact", "galerie petites photos grille numéros argentique choix entouré", () => { const a = im(12, 0), mono = pol("Space Mono"); return { h: 820, hm: 700, c: { bg: "#111013" }, objets: [
      T("PLANCHE 04", C(-560, 60, 600, { fs: 15 }), M(44, { fs: 13 }), "t5", c(CL, { font: mono }), "Titre"), T("à garder !", C(330, 40, 240, { fs: 40, lh: 1, rot: -5 }), C(20, 34, 150, { fs: 30, lh: 1, rot: -5 }), "t5", { color: "#ff4d5e", font: pol("Caveat"), gras: "700", align: "right" }, "Note"),
      ...a.flatMap((src, i) => { const x = -560 + (i % 4) * 284, y = 110 + Math.floor(i / 4) * 222, q = i < 9 ? C(-165 + (i % 3) * 112, 86 + Math.floor(i / 3) * 190, 106, { h: 150 }) : CACHE; return [I(src, C(x, y, 268, { h: 178 }), q, c({ fil: { gris: 100, con: 112 } }, HV({ sc: 1.06 })), "Vue " + (i + 1)), T((i + 11) + "A", C(x, y + 182, 100, { fs: 12 }), i < 9 ? C(-165 + (i % 3) * 112, 238 + Math.floor(i / 3) * 190, 90, { fs: 11 }) : CACHE, "t5", { color: "#ffb35c", font: mono }, "N° " + (i + 1))]; }),
      F(["cercle", {}], C(-10, 322, 300, { h: 204, rot: -4 }), C(-62, 268, 124, { h: 166, rot: -4 }), { bd: { e: 5, c: "#ff4d5e" } }, "Entouré"), 
    ] }; }),

    section("timbres", "Timbres", "galerie timbres poste collection cartes postales voyage", () => { const a = im(6, 5), co = [P3, R, JAUNE, JAUNE, P3, R]; return { h: 840, hm: 860, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      T("Bons baisers de tournée", C(-560, 56, 1120), M(40), "t2", c(mil, NOIR), "Titre"),
      ...a.flatMap((src, i) => { const r = [-4, 3, -2, 3, -3, 4][i], x = -500 + (i % 3) * 350, y = 150 + Math.floor(i / 3) * 330, mx = -168 + (i % 2) * 172, my = 130 + Math.floor(i / 2) * 234; return [F("timbre", C(x, y, 290, { h: 300, rot: r }), C(mx, my, 162, { h: 216, rot: r }), { bg: W, omb: { x: 0, y: 6, f: 16, c: "#00000033", forme: true } }, "Timbre " + (i + 1)), F("", C(x + 22, y + 22, 246, { h: 256, rot: r }), C(mx + 13, my + 13, 136, { h: 190, rot: r }), { bg: co[i] }, "Couleur " + (i + 1)), I(src, C(x + 34, y + 34, 222, { h: 196, rot: r }), C(mx + 20, my + 20, 122, { h: 138, rot: r }), { fil: { gris: 100, con: 115 }, mel: "multiply" }, "Photo " + (i + 1)), T("0,90", C(x + 34, y + 236, 222, { fs: 26, lh: 1.2, rot: r }), C(mx + 20, my + 166, 122, { fs: 21, lh: 1.2, rot: r }), "t2", c(NOIR, { align: "right" }), "Prix " + (i + 1))]; }),
      F(["ondes", {}], C(330, 560, 240, { h: 150, rot: -14 }), CACHE, { bg: N, op: .55 }, "Cachet"),
    ] }; }),

    section("hublots", "Hublots", "galerie ronds cercles tailles différentes bulles", () => { const a = im(6, 7), q = [[-560, 90, 330, -165, 110, 200], [-190, 60, 210, 50, 90, 116], [60, 130, 300, -10, 226, 176], [400, 80, 170, -165, 330, 130], [-250, 320, 250, -50, 420, 200], [300, 400, 250, -165, 560, 110]]; return { h: 720, hm: 740, objets: [
      ...a.map((src, i) => { const [x, y, t, mx, my, mt] = q[i]; return I(src, C(x, y, t, { h: t }), C(mx, my, mt, { h: mt }), c({ rond: true }, HV({ sc: 1.06 }), sansfin("flotte", { amp: 8, dur: 5 + i })), "Photo " + (i + 1)); }),
      T("Un œil par hublot", C(-560, 500, 320, { fs: 48, lh: 1.05 }), M(40, { fs: 38, lh: 1.08 }), "t2", {}, "Titre"), T("Regarde, mais ne touche pas.", C(30, 590, 240), C(-30, 640, 190), "t5", {}, "Texte"),
    ] }; }),

    section("accrochage", "Accrochage au mur", "galerie exposition cadres musée cartels tableaux peinture", () => { const a = im(5, 3), q = [[-560, 110, 300, 380, -165, 100, 200, 250], [-210, 90, 220, 170, 55, 100, 110, 110], [-210, 320, 220, 220, 55, 240, 110, 110], [60, 150, 260, 320, -165, 420, 150, 190], [370, 100, 190, 250, 10, 420, 155, 130]]; return { h: 690, hm: 760, c: { bg: "#efe7da" }, objets: [
      ...a.flatMap((src, i) => { const [x, y, w, h, mx, my, mw, mh] = q[i]; return [I(src, C(x, y, w, { h }), C(mx, my, mw, { h: mh }), c({ bd: { e: i % 2 ? 8 : 12, c: i % 3 === 1 ? "#b98a3c" : N } }, ombre(10, 22, "#0000004d")), "Tableau " + (i + 1)), T("Sans titre n° " + (i + 1), C(x, y + h + 12, w, { fs: 12.5, lh: 1.3 }), C(mx, my + mh + 6, mw, { fs: 11, lh: 1.3 }), "t5", c(NOIR, { ital: "italic" }), "Cartel " + (i + 1))]; }),
      F("", E(620, { h: 70 }), Em(690, { h: 70 }), { bg: "#8a5f3b", tex: [{ t: "fibres", f: 40 }] }, "Parquet"), T("Exposition", C(370, 420, 260, { fs: 46, lh: 1.05 }), M(36, { fs: 40, lh: 1.1 }), "t1", NOIR, "Titre"), T("Jusqu'au 30 avril, entrée libre", C(372, "+8", 200), C(10, 604, 155), "t5", NOIR, "Dates"),
    ] }; }),

    section("pile-de-photos", "Pile de photos", "galerie pile tas éventail cartes étalées survol", () => { const a = im(5, 9); return { h: 680, hm: 620, c: { bg: V }, objets: [
      ...a.flatMap((src, i) => { const r = -16 + i * 8, x = -330 + i * 92, y = 150 + Math.abs(i - 2) * 22; return [I(src, C(x, y, 290, { h: 370, rot: r }), C(-130 + i * 22, 170 + Math.abs(i - 2) * 8, 180, { h: 240, rot: r }), c({ bd: { e: 9, c: W } }, ombre(10, 26, "#00000066"), HV({ dy: -46, sc: 1.05 }), entre("tourne", { del: i * .09 })), "Photo " + (i + 1))]; }),
      T("Pioche une carte", C(-400, 48, 800), M(50), "t2", c(mil, CL), "Titre"), T("Chacune a une histoire.", C(-300, 600, 600), M(486), "t5", c(mil, CL), "Texte"),
    ] }; }),

    section("diaporama-plein", "Diaporama plein écran", "galerie diaporama fondu plein écran titre automatique slider", () => ({ h: 760, hm: 600, c: { bg: N }, objets: [
      X("galerie", gal(im(5, 5), { mode: "diapo", effet: "fondu", fd: 1.4, auto: true, duree: 5, clic: "", survol: "", points: true, fleches: false }), E(0, { h: 760 }), Em(0, { h: 600 }), {}, "Diaporama"),
      F("", E(340, { h: 420 }), Em(240, { h: 360 }), { deg: { a: 180, c1: "#0b0a1000", c2: "#0b0a10e6" } }, "Ombre"), T("Saison 2027", C(-560, 510, 900, { fs: 110, lh: 1 }), M(400, { fs: 56, lh: 1 }), "t1", CL, "Titre"), T("Douze spectacles, quatre pays, un seul camion.", C(-554, 634, 600), M(470), "t4", CL, "Texte"),
    ] })),
  ], "Galeries");
})();
