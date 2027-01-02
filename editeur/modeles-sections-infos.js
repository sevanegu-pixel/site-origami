/* Origami Atelier : les modèles de sections, « Chiffres », « Étapes et frises », « Questions », « Tarifs et billetterie », « Autour du spectacle ».
   Écrites avec MSX (modeles-sections.js), comme les grandes ouvertures. Un accordéon ou un tableau y allonge sa section quand il grandit (hauteurs.js). */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, defile, lettres, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const PAPIER = "#f3ead7", JAUNE = "#ffd23f", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 }, im = (n, i, genre) => imagesModele(n, { i, genre });
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" }, BT_NOIR = { bg: N, color: W, gras: "600" };
  const ombre = (y, f, a) => ({ omb: { x: 0, y: y || 14, f: f || 34, c: a || "#0000004d" } }), HV = (...l) => ({ sv: Object.assign({ duree: 350 }, ...l) });
  const compte = (a, plus, d, m, al, nom) => X("cp-compteur", Object.assign({ de: 0, a, duree: 2.2, quand: "ecran" }, plus), d, m, c({ st: "t1" }, al), nom);

  /* ---------- Chiffres ---------- */
  ajouteModeles("Sections", [
    section("chiffre-geant", "Un seul chiffre, énorme", "chiffres statistique compteur géant animé", () => ({ h: 680, hm: 480, c: { bg: P3 }, objets: [
      compte(1247, {}, C(-620, 50, 1240, { fs: 420, lh: 1, he: 420 }), C(-195, 60, 390, { fs: 142, lh: 1, he: 142 }), c(mil, NOIR), "Chiffre"),
      T("spectatrices et spectateurs ont traversé la cour depuis septembre.", C(-360, 480, 720, { fs: 34, lh: 1.25 }), M(224, { fs: 26, lh: 1.3 }), "t2", c(mil, NOIR), "Texte"), B("Devenir le suivant", C(-120, "+26", 240, { h: 56 }), C(-115, "+22", 230, { h: 54 }), BT_NOIR),
    ] })),

    section("chiffres-ballons", "Ballons et chiffres", "chiffres ballons fête couleurs flottants joyeux", () => { const l = [[12, "ans", R, 90], [47, "villes", P3, 30], [8, "spectacles", JAUNE, 110], [3, "camions", W, 50]]; return { h: 680, hm: 730, c: { bg: V }, objets: [
      ...l.flatMap(([n, t, co, y], i) => { const x = -520 + i * 275, mx = -155 + (i % 2) * 168, my = 40 + Math.floor(i / 2) * 300 + (i % 2) * 30, b = sansfin("flotte", { amp: 12, dur: 4 + i * .6 }); return [L(C(x + 107, y + 262, 4, { h: 190 }), C(mx + 70, my + 168, 4, { h: 100 }), { pts: [[0, 0], [100, 30], [0, 65], [60, 100]], courbe: true, couleur: "#ffffff99", ep: 2 }, "Ficelle " + (i + 1)), F("ballon", C(x, y, 218, { h: 270 }), C(mx, my, 144, { h: 176 }), c({ bg: co }, b), "Ballon " + (i + 1)),
        T(String(n), C(x, y + 52, 218, { fs: 92, lh: 1 }), C(mx, my + 36, 144, { fs: 58, lh: 1 }), "t1", c(mil, { color: co === R ? W : N }, b), "Chiffre " + (i + 1)), T(t, C(x, y + 146, 218), C(mx, my + 94, 144), "t5", c(mil, { color: co === R ? W : N }, b), "Mot " + (i + 1))]; }),
      T("Ça fait beaucoup d'air chaud", C(-400, 584, 800), M(654, { fs: 24 }), "t2", c(mil, CL), "Titre"),
    ] }; }),

    section("chiffres-barres", "Barres tordues", "chiffres graphique barres statistiques bilan rapport", () => { const l = [["Répéter", 78, P3], ["Chercher les clés", 46, R], ["Boire du café", 92, JAUNE], ["Jouer", 64, W]]; return { h: 620, hm: 0, hbm: 56, objets: [
      T("Notre emploi du temps", C(-560, 70, 420, { fs: 58, lh: 1.05 }), M(50, { fs: 42, lh: 1.06 }), "t1", {}, "Titre"), T("Chiffres parfaitement scientifiques, relevés à la louche sur une saison.", C(-558, "+20", 360), M("+12"), "t5", {}, "Texte"),
      ...l.flatMap(([t, n, co], i) => [T(t, C(-60, 80 + i * 124, 480, { fs: 22, lh: 1.3 }), M(i ? "+14" : "+28", { w: 240, fs: 20, lh: 1.3, sous: i ? "Barre " + i : "Texte" }), "t3", {}, "Nom " + (i + 1)), T(n + " %", C(460, 80 + i * 124, 100, { fs: 22, lh: 1.3 }), C(85, i ? "+14" : "+28", 80, { fs: 20, lh: 1.3, sous: i ? "Barre " + i : "Texte" }), "t3", { align: "right", color: co }, "Part " + (i + 1)),
        F(["bancal", { f: 12, z: i + 2 }], C(-60, 116 + i * 124, 6.2 * n, { h: 46 }), M("+6", { w: 3.3 * n, h: 34, sous: "Nom " + (i + 1) }), c({ bg: co }, entre("versDroite", { dx: -200, del: i * .12 })), "Barre " + (i + 1))]),
    ] }; }),

    section("chiffres-cadrans", "Trois cadrans", "chiffres cadrans compteurs ronds voiture tableau de bord", () => { const l = [[84, "décibels", 30], [140, "battements par minute", 70], [9, "chutes évitées", -40]]; return { h: 560, hm: 900, c: { bg: N }, objets: [
      T("Pendant le numéro", C(-400, 50, 800), M(44), "t2", c(mil, CL), "Titre"),
      ...l.flatMap(([n, t, r], i) => { const x = -550 + i * 384, my = 110 + i * 258; return [F("ellipse", C(x, 130, 330, { h: 330 }), C(-115, my, 230, { h: 230 }), { bd: { e: 10, c: [P3, R, JAUNE][i] }, bg: "#17141f" }, "Cadran " + (i + 1)), F(["soleiltraits", {}], C(x + 24, 154, 282, { h: 282 }), C(-98, my + 17, 196, { h: 196 }), { bg: W, op: .22 }, "Graduations " + (i + 1)),
        F("", C(x + 162, 172, 6, { h: 124, rot: r }), C(-2, my + 30, 4, { h: 86, rot: r }), c({ bg: R, orig: "50% 100%" }, sansfin("tremble", { amp: 3, dur: .5 })), "Aiguille " + (i + 1)), compte(n, {}, C(x + 45, 268, 240, { fs: 84, lh: 1, he: 84 }), C(-85, my + 92, 170, { fs: 56, lh: 1, he: 56 }), c(mil, CL), "Chiffre " + (i + 1)), T(t, C(x + 55, 356, 220, { fs: 15.5, lh: 1.25 }), C(-75, my + 152, 150, { fs: 13, lh: 1.25 }), "t5", c(mil, CL), "Mot " + (i + 1))]; }),
    ] }; }),

    section("chiffres-bande", "Chiffres en bande penchée", "chiffres compteurs bande biais diagonale quatre", () => { const l = [[320, "représentations"], [14, "pays"], [96000, "kilomètres"], [1, "chien"]]; return { h: 460, hm: 620, objets: [
      F("", E(70, { h: 320, bords: { haut: { type: "penche", inc: 40 }, bas: { type: "penche", inc: -30 } } }), Em(40, { h: 540, bords: { haut: { type: "penche", inc: 26 }, bas: { type: "penche", inc: -20 } } }), { deg: { a: 90, c1: R, c2: V } }, "Bande"),
      ...l.map(([n, t], i) => compte(n, { legende: t }, C(-580 + i * 290, 150, 280, { fs: 84, lh: 1, he: 130 }), C(-175 + (i % 2) * 180, 140 + Math.floor(i / 2) * 200, 170, { fs: 50, lh: 1, he: 90 }), c(mil, CL), "Chiffre " + (i + 1))),
    ] }; }),

    section("chiffres-recette", "Recette maison", "chiffres recette ingrédients liste humour carte cuisine", () => ({ h: 720, hm: 720, c: { bg: R }, objets: [
      F("", C(-440, 60, 880, { h: 590, rot: 1.5 }), C(-170, 40, 340, { h: 640, rot: 1 }), c({ bg: "#fffdf4", tex: [{ t: "lignes", a: 0, tl: 48, ep: 1, f: 26, c: "#6a8fd8" }] }, ombre(20, 44)), "Fiche"),
      T("Recette d'un spectacle", C(-390, 86, 780, { fs: 58, lh: 1.1, rot: 1.5 }), C(-148, 60, 296, { fs: 34, lh: 1.1, rot: 1 }), "t1", c(NOIR, { font: pol("Caveat"), gras: "700" }), "Titre"),
      ...[["2", "kilos de patience"], ["37", "litres de thé"], ["1", "idée, tiède"], ["400", "heures de répétition"], ["1", "pincée de trac"]].flatMap(([n, t], i) => [T(n, C(-390, 196 + i * 72, 150, { fs: 62, lh: 1, rot: 1.5 }), C(-148, 120 + i * 76, 96, { fs: 44, lh: 1, rot: 1 }), "t1", { color: [R, "#24408e", "#1d6b45", R, "#24408e"][i], font: pol("Caveat"), gras: "700", align: "right" }, "Quantité " + (i + 1)), T(t, C(-216, 204 + i * 72, 560, { fs: 40, lh: 1.1, rot: 1.5 }), C(-38, 128 + i * 76, 190, { fs: 26, lh: 1, rot: 1 }), "t5", c(NOIR, { font: pol("Caveat"), gras: "500" }), "Ingrédient " + (i + 1))]),
      T("Laisser reposer une nuit, servir devant 200 personnes.", C(-390, 572, 700, { fs: 30, lh: 1.15, rot: 1.5 }), C(-148, 530, 296, { fs: 25, lh: 1.15, rot: 1 }), "t5", c(NOIR, { font: pol("Caveat"), ital: "italic" }), "Conseil"),
      F("cocotte", C(290, 420, 150, { h: 130, rot: 8 }), C(60, 600, 90, { h: 78, rot: 8 }), c({ bg: V }, sansfin("balance", { amp: 6, dur: 3 })), "Cocotte"),
    ] })),
  ], "Chiffres");

  /* ---------- Étapes et frises ---------- */
  ajouteModeles("Sections", [
    section("chemin-tordu", "Chemin tordu", "étapes chemin route zigzag parcours processus", () => { const l = [["On se rencontre", "Un café, deux chaises, une idée encore floue."], ["On essaie", "Trois jours dans la salle, sans public, avec du scotch."], ["On recommence", "Parce que la première version est toujours la mauvaise."], ["On joue", "Devant des gens, avec la peur et la lumière."]]; return { h: 780, hm: 0, hbm: 60, objets: [
      T("Comment ça se passe", C(-400, 50, 800), M(50), "t2", mil, "Titre"),
      L(C(-430, 190, 880, { h: 420 }), CACHE, { pts: [[0, 7], [13, 2], [22, 40], [22, 66], [33, 89], [46, 78], [53, 30], [64, 4], [78, 2], [88, 30], [88, 62], [99, 88]], courbe: true, couleur: P3, ep: 5, tremble: 4, trn: 9, trait: "tirets" }, "Chemin"),
      ...l.flatMap(([t, x], i) => { const px = -560 + i * 290, py = i % 2 ? 520 : 180; return [F(["sceau", { n: 12 }], C(px + 96, py, 76, { h: 76 }), M(i ? "+26" : "+28", { w: 60, h: 60, sous: i ? "Texte " + i : "Titre" }), c({ bg: [R, P3, JAUNE, R][i] }, entre("rebond", { del: i * .15 })), "Pastille " + (i + 1)), T(String(i + 1), C(px + 96, py + 17, 76, { fs: 34, lh: 1.2 }), M("+12", { w: 60, fs: 28, lh: 1.25, dans: "Pastille " + (i + 1), hors: 1 }), "t1", c(mil, { color: i % 3 ? N : W }), "Numéro " + (i + 1)), T(t, C(px, py + 90, 270, { fs: 28, lh: 1.15 }), C(-88, "+4", 250, { fs: 26, lh: 1.15, al: "left", dans: "Pastille " + (i + 1) }), "t3", mil, "Étape " + (i + 1)), T(x, C(px + 10, "+6", 250), C(-88, "+4", 250, { al: "left" }), "t5", mil, "Texte " + (i + 1))]; }),
    ] }; }),

    section("frise-annees", "Frise des années", "frise chronologie histoire dates ligne du temps", () => { const l = [["2012", "Le garage"], ["2015", "Le premier camion"], ["2019", "Cent dates d'un coup"], ["2023", "Le chapiteau"], ["2027", "Vous êtes ici"]], a = im(5, 2); return { h: 640, hm: 0, hbm: 60, objets: [
      T("Quinze ans en cinq images", C(-560, 60, 900, { fs: 54, lh: 1.06 }), M(50, { fs: 38, lh: 1.08 }), "t2", {}, "Titre"), L(E(372, { h: 30 }), CACHE, { pts: [[0, 50], [100, 50]], couleur: P3, ep: 4, tremble: 10, trn: 14 }, "Ligne"), L(CACHE, C(-161, "+46", 20, { h: 1020, sous: "Titre", jusqua: "Année 5", pad: -14 }), { pts: [[50, 0], [50, 100]], couleur: P3, ep: 4, tremble: 6, trn: 24 }, "Ligne, au téléphone"),
      ...l.flatMap(([n, t], i) => { const x = -560 + i * 230, h = i % 2; return [I(a[i], C(x, h ? 420 : 180, 200, { h: 150, rot: h ? 2 : -2 }), C(-100, i ? "+20" : "+36", 250, { h: 130, sous: i ? "Texte " + i : "Titre" }), HV({ rot: 0, sc: 1.05 }), "Image " + (i + 1)), F("ellipse", C(x + 86, 372, 28, { h: 28 }), C(-165, "+10", 28, { h: 28, dans: "Image " + (i + 1) }), { bg: i === 4 ? R : W, bd: { e: 5, c: P3 } }, "Point " + (i + 1)), T(n, C(x, h ? 322 : 412, 200, { fs: 36, lh: 1.1 }), C(-100, "+8", 250, { fs: 30, lh: 1.1, al: "left", sous: "Image " + (i + 1) }), "t1", { align: "center", color: i === 4 ? R : P3 }, "Année " + (i + 1)), T(t, C(x - 10, h ? 578 : 456, 220), C(-100, "+2", 250, { al: "left" }), "t5", mil, "Texte " + (i + 1))]; }),
    ] }; }),

    section("mode-d-emploi", "Mode d'emploi en images", "étapes notice montage dessins mode d'emploi pictogrammes", () => { const l = [["chaise", "podium", "Arriver dix minutes avant."], ["", "oeil", "Regarder en haut."], ["", "coeur", "Respirer."], ["", "galets", "Applaudir des mains et des pieds."]]; return { h: 640, hm: 860, c: { bg: PAPIER }, objets: [
      T("Notice du public", C(-560, 50, 700, { fs: 46, lh: 1.1 }), M(40, { fs: 34, lh: 1.1 }), "t2", NOIR, "Titre"), T("Conserver ce document. Ne convient pas aux personnes pressées.", C(160, 62, 400), M(84, { fs: 14.5, al: "left" }), "t5", c(NOIR, { align: "right" }), "Mention"),
      ...l.flatMap(([, f, t], i) => { const x = -560 + i * 284, mx = -165 + (i % 2) * 169, my = 156 + Math.floor(i / 2) * 340; return [F("", C(x, 140, 268, { h: 300 }), C(mx, my, 161, { h: 190 }), { bd: { e: 3, c: N }, bg: W }, "Case " + (i + 1)), T(String(i + 1), C(x + 16, 148, 60, { fs: 46, lh: 1.1 }), C(mx + 10, my + 6, 40, { fs: 32, lh: 1.1 }), "t1", NOIR, "Numéro " + (i + 1)), F(f, C(x + 64, 214, 140, { h: 150 }), C(mx + 38, my + 56, 86, { h: 96 }), c({ bg: [V, P3, R, N][i] }, sansfin(["rebond", "clignote", "coeur", "tremble"][i], { amp: [10, 30, 10, 3][i], dur: 2 })), "Dessin " + (i + 1)), T(t, C(x, 458, 262), C(mx, my + 200, 161), "t5", NOIR, "Texte " + (i + 1))]; }),
    ] }; }),

    section("escalier-etapes", "Escalier", "étapes marches escalier progression niveaux montée", () => { const l = [["Curieux", "On vient voir."], ["Habitué", "On vient avec les copains."], ["Complice", "On donne un coup de main."], ["Pilier", "On a les clés."]]; return { h: 660, hm: 0, hbm: 50, objets: [
      T("Monter les marches", C(-560, 60, 520, { fs: 60, lh: 1.04 }), M(50, { fs: 42, lh: 1.06 }), "t1", {}, "Titre"),
      ...l.flatMap(([t, x], i) => [F("", C(-560 + i * 280, 440 - i * 90, 280, { h: 220 + i * 90 }), C(-195 + i * 30, i ? "+14" : "+26", 390 - i * 30, { h: 96, sous: i ? "Marche " + i : "Titre" }), c({ bg: [V, P3, R, JAUNE][i] }, entre("monte", { del: i * .15 })), "Marche " + (i + 1)), T(t, C(-534 + i * 280, 462 - i * 90, 230, { fs: 32, lh: 1.15 }), C(-172 + i * 30, "+16", 300 - i * 30, { fs: 27, lh: 1.15, dans: "Marche " + (i + 1) }), "t2", i % 2 ? i === 1 ? NOIR : NOIR : CL, "Nom " + (i + 1)), T(x, C(-534 + i * 280, "+6", 230), C(-172 + i * 30, "+2", 300 - i * 30), "t5", i % 2 ? NOIR : CL, "Texte " + (i + 1))]),
    ] }; }),

    section("journee-type", "Une journée, heure par heure", "étapes horaires journée programme planning déroulé", () => { const l = [["07:10", "Café. Silence. Café."], ["09:00", "Échauffement, et premières plaintes du dos."], ["12:30", "Soupe pour quinze, servie à vingt."], ["14:00", "Montage. On cherche la clé de 13."], ["20:30", "Lumière. Noir. Lumière."]]; return { h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: N }, objets: [
      S("Un jour de représentation", C(-560, 80, 600), M(52)),
      ...l.flatMap(([h, t], i) => [T(h, C(-564, i ? "+18" : "+18", 420, { fs: 92, lh: 1.05, sous: i ? "Heure " + i : "Surtitre" }), M(i ? "+20" : "+14", { fs: 58, lh: 1.05, sous: i ? "Texte " + i : "Surtitre" }), "t1", c({ font: pol("Space Mono"), color: [P3, W, JAUNE, W, R][i], ls: -4 }, HV({ dx: 10 })), "Heure " + (i + 1)), T(t, C(-60, "+32", 620, { fs: 30, lh: 1.3, dans: "Heure " + (i + 1), hors: 1 }), M("+2", { fs: 21, lh: 1.35 }), "t4", CL, "Texte " + (i + 1))]),
    ] }; }),
  ], "Étapes et frises");

  /* ---------- Questions ---------- */
  const Q = l => l.map(([t, texte], i) => ({ t, texte, ouvert: !i }));
  const QR = [["Faut-il réserver ?", "C'est conseillé : la salle compte 90 places. Il en reste toujours quelques-unes sur place, une heure avant."], ["Combien de temps dure le spectacle ?", "1 h 10, sans entracte. Le bar reste ouvert après."], ["Les enfants peuvent-ils venir ?", "Oui, dès 8 ans. Les plus petits aussi, au premier rang, sur les coussins."], ["Et s'il pleut ?", "On joue. C'est un chapiteau, il en a vu d'autres."]];
  ajouteModeles("Sections", [
    section("questions-geantes", "Questions en grand", "questions faq accordéon grand typographie traits", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      S("On nous demande souvent", C(-560, 80, 600), M(52)), X("accordeon", { items: Q(QR), signe: "plus", traits: true, un: true, gap: 0, px: 0, py: 24, tt: 44, be: 1, bc: "#ffffff40", sc: R, ct: 19 }, C(-560, "+20", 1120, { fs: 18 }), CACHE, { st: "t2" }, "Questions"), X("accordeon", { items: Q(QR), signe: "plus", traits: true, un: true, gap: 0, px: 0, py: 18, tt: 25, be: 1, bc: "#ffffff40", sc: R, ct: 16 }, CACHE, M("+14", { he: 420 }), { st: "t2" }, "Questions, au téléphone"),
    ] })),

    section("questions-bulles", "Questions et réponses en bulles", "questions faq dialogue bulles conversation messagerie", () => ({ h: 0, hb: 80, hm: 0, hbm: 56, c: { bg: P3 }, objets: [
      T("On vous répond", C(-560, 70, 800, { fs: 60, lh: 1.06 }), M(50, { fs: 42, lh: 1.06 }), "t1", NOIR, "Titre"),
      ...QR.slice(0, 3).flatMap(([q, r], i) => [T(q, C(-560, i ? "+22" : "+34", 520, { pt: 20, pb: 20, pl: 28, pr: 28, fs: 24, lh: 1.25 }), M(i ? "+18" : "+22", { w: 280, pt: 15, pb: 15, pl: 20, pr: 20, fs: 20, lh: 1.25 }), "t3", c({ bg: W, color: N, rayon: 28 }, entre("versDroite")), "Question " + (i + 1)), T(r, C(-100, "+12", 660, { pt: 22, pb: 22, pl: 30, pr: 30 }), C(-135, "+10", 300, { pt: 16, pb: 16, pl: 22, pr: 22 }), "t5", c({ bg: N, color: W, rayon: 28 }, entre("versGauche", { del: .15 })), "Réponse " + (i + 1))]),
      B("Poser la mienne", C(-560, "+34", 210, { h: 56 }), M("+24", { w: 210, h: 52 }), { bg: R, color: W, gras: "700", rayon: 40 }),
    ] })),

    section("questions-fiches", "Fiches de bibliothèque", "questions faq accordéon fiches cartes papier couleurs", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: PAPIER, tex: [GRAIN] }, objets: [
      F("interrogation", C(-540, 110, 260, { h: 400, rot: -8 }), C(70, 40, 80, { h: 120, rot: 10 }), c({ bg: R }, sansfin("balance", { amp: 5, dur: 5 })), "Point d'interrogation"),
      T("Tout ce que vous n'osiez pas demander", C(-180, 76, 740, { fs: 52, lh: 1.06 }), M(50, { w: 240, fs: 34, lh: 1.08 }), "t2", NOIR, "Titre"), X("accordeon", { items: Q(QR), signe: "chevron", un: true, gap: 12, px: 26, py: 18, tt: 21, rayon: 4, tf: W, ts: JAUNE, tc: N, cf: W, cc: N, sc: R }, C(-180, "+28", 740), M("+26", { he: 400 }), NOIR, "Questions"),
    ] })),

    section("questions-onglets", "Infos par onglets", "questions informations pratiques onglets accès horaires", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: V }, objets: [
      T("Bon à savoir", C(-560, 70, 800, { fs: 64, lh: 1.05 }), M(50, { fs: 44, lh: 1.05 }), "t1", CL, "Titre"),
      X("onglets", { items: [["Venir", "<b>Bus 12 ou 7</b>, arrêt Place du Marché, puis deux minutes à pied.<br>À vélo, il y a un garage couvert dans la cour. En voiture, mieux vaut pas."], ["Manger", "La cuisine ouvre à 18 h 30 : une soupe, un plat, un gâteau. <b>Tout est végétarien</b>, et tout se paie au chapeau."], ["Accessibilité", "La salle est de plain-pied. Prévenez-nous et on garde la meilleure place. Les chiens-guides sont les bienvenus."], ["Retards", "On attend cinq minutes. Après, on vous fait entrer au premier noir, sur la pointe des pieds."]].map(([t, texte]) => ({ t, texte })), al: "g", gap: 6, px: 24, py: 14, rayon: 0, tf: "#ffffff14", tc: W, af: JAUNE, ac: N, cp: 34, ct: 20, cf: "#ffffff1f" }, C(-560, "+32", 1120), M("+22", { he: 380 }), CL, "Onglets"),
    ] })),
  ], "Questions");

  /* ---------- Tarifs et billetterie ---------- */
  ajouteModeles("Sections", [
    section("trois-billets", "Trois billets", "tarifs prix billets tickets billetterie réservation entrée", () => { const l = [["Plein tarif", "25", P3, N, "Pour celles et ceux qui peuvent."], ["Tarif réduit", "15", R, W, "Étudiants, AVS, chômage, intermittence."], ["Enfants", "8", JAUNE, N, "Jusqu'à 12 ans, et les très grands enfants."]]; return { h: 620, hm: 870, objets: [
      T("Choisis ton billet", C(-400, 50, 800), M(44), "t2", mil, "Titre"),
      ...l.flatMap(([t, p, bg, co, x], i) => { const r = [-3, 1, 3][i], gx = -556 + i * 380, my = 108 + i * 246, mr = [-1.5, 1, -1][i]; return [F("ticketdents", C(gx, 140, 352, { h: 400, rot: r }), C(-165, my, 330, { h: 230, rot: mr }), c({ bg, omb: { x: 0, y: 12, f: 26, c: "#0000004d", forme: true } }, HV({ dy: -14, rot: 0 })), "Billet " + (i + 1)), T(t, C(gx + 40, 186, 272, { fs: 27, lh: 1.2, rot: r }), C(-130, my + 28, 260, { fs: 22, lh: 1.2, rot: mr }), "t3", c(mil, { color: co }), "Nom " + (i + 1)), T(p + "<span style=\"font-size:.36em\"> CHF</span>", C(gx + 20, 222, 312, { fs: 132, lh: 1, rot: r }), C(-130, my + 54, 260, { fs: 78, lh: 1, rot: mr }), "t1", c(mil, { color: co }), "Prix " + (i + 1)), T(x, C(gx + 50, 364, 252, { fs: 16, rot: r }), C(-130, my + 134, 260, { fs: 14, lh: 1.35, rot: mr }), "t5", c(mil, { color: co }), "Texte " + (i + 1)), B("Réserver", C(gx + 96, 446, 160, { h: 48, rot: r }), C(-65, my + 176, 130, { h: 36, rot: mr, fs: 14 }), { bg: co, color: bg, gras: "700", rayon: 40 })]; }),
    ] }; }),

    section("prix-libre", "Prix libre", "tarifs prix libre chapeau solidaire curseur conscient", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: JAUNE }, objets: [
      F("chapeau", C(200, 130, 350, { h: 260, rot: 188 }), C(-75, 46, 150, { h: 112, rot: 186 }), c({ bg: N }, sansfin("flotte", { amp: 12, dur: 4 })), "Chapeau"), ...[[290, 26, 46], [376, -6, 36], [440, 34, 52]].map(([x, y, t], i) => F("ellipse", C(x, y + 30, t, { h: t }), CACHE, c({ bg: R }, sansfin("rebond", { amp: 26, dur: 1.6, del: i * .3 })), "Pièce " + (i + 1))),
      T("Tu paies ce que tu veux", C(-560, 90, 740, { fs: 96, lh: .98 }), M(184, { fs: 52, lh: 1 }), "t1", NOIR, "Titre"), T("On passe le chapeau à la fin. Voici ce que ça change pour nous, pour t'aider à choisir.", C(-556, "+20", 560), M("+14"), "t5", NOIR, "Texte"),
      ...[["10", "paie le café et le gaffer."], ["20", "paie une heure de répétition."], ["35", "paie le billet de quelqu'un d'autre."]].flatMap(([n, t], i) => [F(["bancal", { f: 7, z: i + 1 }], C(-560 + i * 380, "+40", 360, { h: 150, sous: "Texte" }), M(i ? "+12" : "+24", { h: 92, sous: i ? "Carte " + i : "Texte" }), { bg: W }, "Carte " + (i + 1)), T(n, C(-540 + i * 380, "+30", 130, { fs: 74, lh: 1.15, dans: "Carte " + (i + 1) }), M("+14", { w: 110, fs: 50, lh: 1.25, dans: "Carte " + (i + 1) }), "t1", c(mil, { color: R }), "Somme " + (i + 1)), T(t, C(-400 + i * 380, "+46", 180, { dans: "Carte " + (i + 1) }), C(-50, "+20", 200, { dans: "Carte " + (i + 1), jusq: 1 }), "t5", NOIR, "Effet " + (i + 1))]),
    ] })),

    section("ardoise-tarifs", "Ardoise du bistrot", "tarifs prix liste ardoise craie menu bar carte", () => ({ h: 0, hb: 60, hm: 0, hbm: 34, c: { bg: "#5a3a22", tex: [{ t: "fibres", f: 40 }] }, objets: [
      F("", C(-460, 60, 920, { h: 300, jusqua: "Mention", pad: 50 }), C(-178, 30, 356, { h: 300, jusqua: "Mention", pad: 36 }), c({ bg: "#1d2420", bd: { e: 14, c: "#a9744a" }, tex: [{ t: "poussiere", f: 50 }] }, ombre(16, 40, "#00000080")), "Ardoise"),
      T("À la carte ce soir", C(-400, 104, 800, { fs: 64, lh: 1.1 }), C(-150, 60, 300, { fs: 42, lh: 1.05 }), "t1", c(mil, CL, { font: pol("Cabin Sketch"), gras: "700" }), "Titre"),
      ...[["Une place assise", "25.–"], ["Une place sur les coussins", "15.–"], ["Un enfant", "8.–"], ["La soupe après", "6.–"]].flatMap(([t, p], i) => [T(t, C(-380, i ? "+16" : "+26", 560, { fs: 32, lh: 1.25, sous: i ? "Plat " + i : "Titre" }), C(-146, i ? "+12" : "+18", 210, { fs: 23, lh: 1.2, sous: i ? "Plat " + i : "Titre" }), "t4", c({ color: ["#ffffff", "#ffd9ec", "#fff3b0", "#cfe8ff"][i], font: pol("Cabin Sketch") }), "Plat " + (i + 1)), T(p, C(220, "+0", 160, { fs: 32, lh: 1.25, dans: "Plat " + (i + 1), hors: 1 }), C(66, "+0", 80, { fs: 23, lh: 1.2, dans: "Plat " + (i + 1), hors: 1 }), "t4", c({ color: W, align: "right", font: pol("Cabin Sketch"), gras: "700" }), "Prix " + (i + 1))]),
      T("Espèces, carte et Twint. Le sourire est offert.", C(-380, "+30", 760), C(-146, "+20", 292), "t5", c(mil, CL), "Mention"),
    ] })),

    section("billetterie-dates", "Billetterie : date, places, bouton", "billetterie réservation dates liste places restantes complet", () => { const l = [["Jeu. 12", "20 h 30", "Il reste 34 places", 1], ["Ven. 13", "20 h 30", "Dernières places", 1], ["Sam. 14", "17 h", "Complet", 0], ["Sam. 14", "20 h 30", "Il reste 12 places", 1]]; return { h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      S("Mars 2027, Théâtre municipal", C(-560, 76, 700), M(50)), T("Prendre sa place", C(-562, "+8", 900, { fs: 70, lh: 1.05 }), M("+6", { fs: 44, lh: 1.06 }), "t1", {}, "Titre"),
      ...l.flatMap(([d, h, p, ok], i) => [F(["bancal", { f: 3, z: i + 2 }], C(-560, i ? "+14" : "+34", 1120, { h: 96, sous: i ? "Fond " + i : "Titre" }), M(i ? "+12" : "+24", { h: 124, sous: i ? "Fond " + i : "Titre" }), { bg: ok ? V : "#28146780" }, "Fond " + (i + 1)), T(d, C(-530, "+24", 260, { fs: 40, lh: 1.2, dans: "Fond " + (i + 1) }), C(-145, "+14", 170, { fs: 32, lh: 1.2, dans: "Fond " + (i + 1) }), "t1", c(CL, ok ? {} : { op: .55 }), "Date " + (i + 1)), T(h, C(-250, "+34", 140, { dans: "Fond " + (i + 1) }), C(40, "+22", 105, { al: "right", dans: "Fond " + (i + 1) }), "t4", c(CL, ok ? {} : { op: .55 }), "Heure " + (i + 1)), T(p, C(-60, "+34", 320, { dans: "Fond " + (i + 1) }), C(-145, "+76", 150, { fs: 14.5, dans: "Fond " + (i + 1) }), "t5", { color: ok ? i === 1 ? JAUNE : W : R }, "Places " + (i + 1)),
        B(ok ? "Réserver" : "Liste d'attente", C(350, "+22", 184, { h: 52, dans: "Fond " + (i + 1) }), C(15, "+68", 130, { h: 42, fs: 14.5, dans: "Fond " + (i + 1) }), ok ? BT_PLEIN({ rayon: 40 }) : BT_CONTOUR({ rayon: 40 }))]),
      T("Ouverture des portes et du bar une heure avant.", C(-560, "+26", 800, { sous: "Fond 4" }), M("+18", { sous: "Fond 4" }), "t5", {}, "Mention"), 
    ] }; }),

    section("tableau-des-prix", "Tableau des prix", "tarifs grille tableau comparatif formules ateliers", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      T("Tous les tarifs", C(-560, 76, 700, { fs: 60, lh: 1.05 }), M(50, { fs: 42, lh: 1.06 }), "t1", {}, "Titre"),
      X("tableau", { lignes: "Cours | À la fois | Carte de 10 | À l'année\nAcrobatie | 25.– | 210.– | 680.–\nAérien | 30.– | 250.– | 790.–\nJonglage | 20.– | 170.– | 540.–\nParent-enfant | 35.– | 290.– | 900.–", entete: true, col1: true, traits: "h", be: 1, bc: "#9781ff66", tf: P3, tc: N, px: 22, py: 18, raies: true, rf: "#9781ff14" }, C(-560, "+30", 1120, { fs: 19 }), M("+22", { fs: 13.5, he: 320 }), { st: "t5" }, "Tableau"),
      T("Le premier cours est offert, et on prête le matériel.", C(-560, "+22", 700), M("+16"), "t5", {}, "Mention"), B("M'inscrire", C(380, "-28", 180, { h: 54, sous: "Mention" }), M("+20", { w: 180, h: 52 }), BT_PLEIN()),
    ] })),
  ], "Tarifs et billetterie");

  /* ---------- Autour du spectacle ---------- */
  ajouteModeles("Sections", [
    section("fiche-technique", "Fiche technique", "spectacle fiche technique plateau montage durée jauge équipe", () => { const l = [["Durée", "1 h 10, sans entracte"], ["Plateau", "8 m d'ouverture, 7 m de profondeur, 6 m sous perches"], ["Montage", "1 service de 4 h, démontage 1 h 30"], ["Jauge", "400 personnes, dès 8 ans"], ["En tournée", "4 personnes et un camion de 12 m³"]]; return { h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: "#16306b", tex: [{ t: "lignes", a: 0, tl: 40, ep: 1, f: 14, c: W }, { t: "lignes", a: 90, tl: 40, ep: 1, f: 14, c: W }] }, objets: [
      T("FICHE TECHNIQUE", C(-560, 70, 500, { fs: 42, lh: 1.15 }), M(50, { fs: 31, lh: 1.15 }), "t1", c(CL, { font: pol("Space Mono"), gras: "700" }), "Titre"),
      F("", C(-560, 170, 480, { h: 340 }), M(112, { h: 220 }), { bd: { e: 2, c: W } }, "Plateau"), F(["arc", {}], C(-420, 330, 200, { h: 180 }), C(-70, 212, 140, { h: 120 }), { bg: W, op: .25 }, "Aire de jeu"), L(C(-560, 534, 480, { h: 12 }), M(346, { h: 12 }), { couleur: W, ep: 2, debut: "fleche", fin: "fleche" }, "Cote"), T("8,00 m", C(-400, 544, 160, { fs: 15 }), C(-60, 356, 120, { fs: 13 }), "t5", c(mil, CL, { font: pol("Space Mono") }), "Mesure"),
      ...l.flatMap(([k, v], i) => [T(k, C(0, i ? "+20" : 168, 170, i ? { fs: 15, sous: "Valeur " + i } : { fs: 15 }), M(i ? "+16" : 404, { fs: 13 }), "t5", { color: JAUNE, font: pol("Space Mono") }, "Rubrique " + (i + 1)), T(v, C(180, "+0", 380, { fs: 18, dans: "Rubrique " + (i + 1) }), M("+2", { fs: 17 }), "t5", CL, "Valeur " + (i + 1))]),
      B("Télécharger le PDF", C(0, "+34", 220, { h: 54 }), M("+26", { w: 220, h: 52 }), { bg: JAUNE, color: N, gras: "700" }),
    ] }; }),

    section("distribution", "Distribution", "spectacle distribution générique noms crédits film équipe artistique", () => { const l = [["Écriture et mise en scène", "Camille Roy"], ["Au plateau", "Sacha Blanc, Alix Morel, Noa Favre"], ["Musique", "Charlie Perrin"], ["Lumière", "Lou Girard"], ["Costumes", "Andrea Conti"], ["Regard extérieur", "Maé Dubois"]]; return { h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: N }, objets: [
      T("Avec, par et malgré", C(-500, 90, 1000, { fs: 56, lh: 1.1 }), M(56, { fs: 38, lh: 1.1 }), "t1", c(mil, CL), "Titre"),
      ...l.flatMap(([r, n], i) => [T(r, C(-560, i ? "+16" : "+40", 540, { sous: i ? "Nom " + i : "Titre", hors: 1 }), M(i ? "+18" : "+28", { fs: 14, al: "center", sous: i ? "Nom " + i : "Titre" }), "t5", { align: "right", color: P3 }, "Rôle " + (i + 1)), T(n, C(20, "-3", 540, { fs: 24, lh: 1.3, dans: "Rôle " + (i + 1) }), M("+0", { fs: 23, lh: 1.25, al: "center" }), "t3", CL, "Nom " + (i + 1))]),
      T("Coproduction : Théâtre municipal, La Fabrique. Avec le soutien de la Ville, du Canton et de ma tante.", C(-360, "+50", 720, { fs: 15 }), M("+34", { fs: 14 }), "t5", c(mil, CL), "Coproductions"),
    ] }; }),

    section("note-d-intention", "Note d'intention", "spectacle intention texte tapé machine à écrire page dramaturgie", () => ({ h: 0, hb: 60, hm: 0, hbm: 40, c: { bg: P3 }, objets: [
      F("", C(-390, 70, 780, { h: 300, rot: -.8, jusqua: "Signature", pad: 60 }), C(-178, 36, 356, { h: 300, jusqua: "Signature", pad: 36 }), c({ bg: "#fffef8", tex: [GRAIN] }, ombre(20, 50)), "Feuille"),
      T("Note d'intention", C(-310, 130, 620, { fs: 30, lh: 1.3 }), C(-150, 66, 300, { fs: 23, lh: 1.3 }), "t5", c(NOIR, { font: pol("Special Elite"), soul: 1 }), "Titre"),
      T("Je voulais parler de la chute. Pas celle qui fait mal, l'autre : celle qu'on apprend. Au cirque, on passe dix ans à tomber avant de tenir debout.<br><br>Alors j'ai réuni trois personnes qui savent tomber mieux que moi, et on a cherché ce qui se passe juste avant. Une demi-seconde, à peine. C'est là que se tient la pièce.", C(-310, "+18", 620, { fs: 18, lh: 1.75 }), C(-150, "+12", 300, { fs: 15.5, lh: 1.65 }), "t5", c(NOIR, { font: pol("Special Elite") }), "Texte"),
      T("Camille Roy", C(-10, "+18", 330, { fs: 46, lh: 1.1, rot: -4 }), C(-90, "+12", 240, { fs: 32, lh: 1.1, rot: -4 }), "t5", { color: "#24408e", font: pol("Homemade Apple") }, "Signature"),
      F("", C(-10, "+120", 20, { h: 1, sous: "Signature" }), C(-10, "+70", 20, { h: 1, sous: "Signature" }), { bg: "#00000000" }, "Bas"),
    ] })),

    section("autres-spectacles", "À voir aussi", "spectacle répertoire affiches autres créations catalogue", () => { const a = im(3, 3, "debout"), t = ["Grand écart", "La Lune est lourde", "Tenir"], co = [R, JAUNE, P3]; return { h: 760, hm: 0, hbm: 60, objets: [
      T("Aussi au répertoire", C(-560, 60, 900, { fs: 60, lh: 1.05 }), M(50, { fs: 40, lh: 1.06 }), "t1", {}, "Titre"),
      ...a.flatMap((src, i) => { const x = -560 + i * 387; return [F("", C(x, 170, 346, { h: 480 }), M(i ? "+30" : "+24", { h: 400, sous: i ? "Détail " + i : "Titre" }), { bg: co[i] }, "Affiche " + (i + 1)), I(src, C(x + 22, 262, 302, { h: 366 }), C(-145, "+84", 290, { h: 296, dans: "Affiche " + (i + 1) }), c({ fil: { gris: 100, con: 118 }, mel: "multiply" }, HV({ sc: 1.02 })), "Image " + (i + 1)), T(t[i], C(x + 22, 190, 302, { fs: 42, lh: 1.1 }), C(-145, "+18", 290, { fs: 36, lh: 1.15, dans: "Affiche " + (i + 1) }), "t1", c(i ? NOIR : CL, { font: pol("Anton"), gras: "400", maj: "uppercase" }), "Nom " + (i + 1)), T(["Duo, 55 min, dès 6 ans", "Trio, 1 h 05, tout public", "Solo, 40 min, en rue"][i], C(x, 662, 346), M("+8", { sous: "Affiche " + (i + 1) }), "t5", {}, "Détail " + (i + 1))]; }),
    ] }; }),

    section("dossier-a-telecharger", "Dossier à télécharger", "spectacle dossier pdf presse diffusion téléchargement professionnels pochette", () => { const [a] = im(1, 2); return { h: 620, hm: 0, hbm: 60, c: { bg: R }, objets: [
      F("", C(-500, 100, 330, { h: 440, rot: -10 }), C(-130, 60, 190, { h: 250, rot: -9 }), c({ bg: V }, ombre(16, 30)), "Dos"), F("", C(-460, 90, 330, { h: 440, rot: -3 }), C(-105, 54, 190, { h: 250, rot: -3 }), c({ bg: W }, ombre(10, 24)), "Page"), I(a, C(-420, 80, 330, { h: 440, rot: 4 }), C(-80, 50, 190, { h: 250, rot: 4 }), ombre(16, 34), "Couverture"), T("Dossier", C(-424, 120, 250, { fs: 50, lh: 1, rot: 4, pt: 12, pb: 14, pl: 20 }), C(-82, 72, 146, { fs: 31, lh: 1, rot: 4, pt: 8, pb: 9, pl: 12 }), "t1", { bg: N, color: W }, "Mot sur la couverture"),
      T("Tout est dedans", C(40, 130, 520, { fs: 68, lh: 1.02 }), M(346, { fs: 44, lh: 1.05 }), "t1", CL, "Titre"), T("Présentation, distribution, presse, photos en haute définition et conditions de tournée. 14 pages, 4 Mo.", C(42, "+18", 440), M("+12"), "t5", CL, "Texte"), B("Télécharger le dossier ↓", C(42, "+30", 290, { h: 60 }), M("+22", { h: 56 }), BT_BLANC()), B("Recevoir le dossier par mail", C(42, "+12", 290, { h: 40 }), M("+8", { h: 40 }), c(BT_LIEN(), CL), "Autre lien"),
    ] }; }),

    section("calendrier-creation", "Calendrier de création", "spectacle création résidences étapes calendrier saison projet", () => { const l = [["Sept.", "Écriture", 0, 2, P3], ["Nov.", "Résidence 1", 2, 1.6, R], ["Déc.", "Musique", 3.2, 1.8, JAUNE], ["Févr.", "Résidence 2", 5, 1.4, P3], ["Mars", "Lumière", 6, 1.3, W], ["Avr.", "Première", 7, 1, R]], u = 140; return { h: 640, hm: 0, hbm: 60, objets: [
      T("De l'idée à la première", C(-560, 60, 1000, { fs: 54, lh: 1.06 }), M(50, { fs: 38, lh: 1.08 }), "t2", {}, "Titre"),
      ...["Sept.", "Oct.", "Nov.", "Déc.", "Janv.", "Févr.", "Mars", "Avr."].map((m, i) => T(m, C(-560 + i * u, 160, u, { fs: 15 }), CACHE, "t5", { color: P3 }, "Mois " + (i + 1))), ...Array.from({ length: 9 }, (_, i) => L(C(-561 + i * u, 190, 2, { h: 380 }), CACHE, { pts: [[50, 0], [50, 100]], couleur: "#ffffff26", ep: 1 }, "Repère")),
      ...l.flatMap(([m, t, d, n, co], i) => [F(["bancal", { f: 10, z: i + 2 }], C(-560 + d * u, 206 + i * 60, n * u, { h: 48 }), M(i ? "+10" : "+26", { h: 50, sous: i ? "Barre " + i : "Titre" }), c({ bg: co }, entre("versDroite", { dx: -120, del: i * .1 })), "Barre " + (i + 1)), T(t, C(-544 + d * u, 217 + i * 60, n * u + 40, { fs: 18, lh: 1.4 }), M("+13", { w: 200, fs: 17, lh: 1.4, pl: 16, dans: "Barre " + (i + 1) }), "t4", c({ color: co === R ? W : N, gras: "700", blanc: "nowrap" }), "Étape " + (i + 1)), T(m, CACHE, C(70, "+13", 80, { fs: 17, lh: 1.4, dans: "Barre " + (i + 1) }), "t4", { color: co === R ? W : N, align: "right" }, "Quand " + (i + 1))]),
    ] }; }),
  ], "Autour du spectacle");
})();
