/* Bobine : le site d'un film. Des plans larges avec leurs sous-titres, un générique qui déroule, une page de scénario, des séances sur pellicule. */
recette("film", K => {
  const { C, M, G, D, E, Em, T, B, F, I, L, X, c, entre, sansfin, CACHE, st, menu } = K, mil = { align: "center" };
  const k = K.couleurs([["c1", "Blanc écran", "#f5eee0"], ["c2", "Noir salle", "#0b0a0f"], ["c3", "Rouge", "#e5202b"], ["c4", "Ambre", "#ffb454"], ["c5", "Nuit", "#1c1a33"]]);
  const SC = '"Six Caps",sans-serif', AN = '"Antonio",sans-serif', CP = '"Courier Prime",monospace', W = { color: k.c1 }, N = { color: k.c2 }, A = { color: k.c4 };
  const bt = (bg, co) => ({ bg, color: co, font: AN, gras: "500", ls: 2, maj: "uppercase", rayon: 0, sv: { bg: k.c4, color: k.c2, duree: 200 } });
  /* Un plan large : l'image, deux bandes noires, le sous-titre en bas. */
  const plan = (nom, im, sous, tc, o) => { o = o || {}; const h = o.h || 620, hm = o.hm || 330; return { alias: nom, h: h + 150, hm: hm + 118, c: { bg: k.c2, dep: "hidden" }, objets: [I(im, E(34, { h }), Em(26, { h: hm }), entre("fondu", { dur: 1.6 }), "Plan " + im), T(sous, C(-560, h - 62, 1120, { fs: 33, lh: 1.25 }), C(-172, hm - 50, 344, { fs: 18, lh: 1.25, he: 46 }), "t4", c(mil, { color: k.c1, contour: { e: 4, c: "#0b0a0f" } }, entre("fondu", { del: .9 })), "Sous-titre"), T(tc, G(40, h + 62, 500), G(20, hm + 52, 340), "t3", W, "Indication"), ...(o.plus || [])] }; };
  const rec = (y, my) => [F("cercle", D(40, y, 18, { h: 18 }), D(20, my, 13, { h: 13 }), c({ bg: k.c3 }, sansfin("clignote", { amp: 95, dur: 1.2 })), "Point rouge"), T("REC", D(70, y - 7, 90, { fs: 22, lh: 1.4 }), D(40, my - 6, 70, { fs: 17, lh: 1.45 }), "t3", c(W, { align: "right" }), "REC")];
  const MENU = [["Générique", "generique.html"], ["Scénario", "scenario.html"], ["Séances", "seances.html"], ["Production", "production.html"]];
  const role = (r, l) => [r, l];
  return {
    nom: "Bobine", pour: "Film, court-métrage, documentaire, vidéo",
    idee: "Le site d'un film, comme un film : des plans larges avec leurs sous-titres, un générique qui déroule, une page de scénario et des séances sur pellicule.",
    theme: { polices: ["Six Caps", "Antonio", "Courier Prime", "Permanent Marker"], couleurs: k.liste, textes: [st("t1", "Grand titre", SC, 300, 150, 400, .95, { maj: "uppercase", ls: 4, lsm: 2 }), st("t2", "Titre", AN, 62, 38, 700, 1.1, { maj: "uppercase" }), st("t3", "Étiquette", AN, 18, 15, 500, 1.4, { maj: "uppercase", ls: 3, lsm: 2 }), st("t4", "Sous-titre", CP, 27, 20, 700, 1.4), st("t5", "Paragraphe", CP, 20, 17, 400, 1.55)] },
    passage: { t: "iris", cs: ["#0b0a0f"] },
    fond: () => ({ bg: k.c2 }),
    entete: () => ({ alias: "En-tête", partout: true, place: "haut", h: 84, hm: 66, c: { bg: k.c2 }, objets: [
      T('<a href="index.html" style="color:inherit;text-decoration:none">La Dernière Cabine</a>', G(40, -17, 420, { accy: "m", fs: 24, lh: 1.4 }), G(20, -14, 260, { accy: "m", fs: 19, lh: 1.5 }), "t2", W, "Titre du film"),
      X("menu", menu(MENU, { gap: 34, px: 0, py: 8, cs: k.c4, ca: k.c4, ef: "centre", bt: 44, volet: "haut", vd: "rangs", vt: 34, vf: k.c2, vc: k.c1, bf: k.c3, bc: k.c1, br: 0, al: "d" }), D(40, -20, 700, { accy: "m", fs: 18 }), D(12, -22, 44, { accy: "m", fs: 18 }), { color: k.c1, font: AN, maj: "uppercase", ls: 2 }, "Menu"),
    ] }),
    pied: () => ({ alias: "Pied de page", partout: true, place: "bas", h: 400, hm: 400, c: { bg: k.c2, dep: "hidden" }, objets: [
      T("Fin", C(-400, 20, 800, { fs: 240 }), M(20, { fs: 150 }), "t1", c(mil, W, entre("fondu", { dur: 2 })), "Fin"), T("La Dernière Cabine, un film de 84 minutes et d'une seule nuit.<br>production@exemple.ch", C(-400, 270, 800), M(186), "t5", c(mil, W), "Adresse"), X("reseaux", K.reseaux(["instagram", "vimeo", "mail"], { couleur: k.c4, taille: 44, al: "c" }), C(-120, 340, 240), C(-110, 300, 220), {}, "Réseaux"),
    ] }),
    pages: [
      { f: "index.html", nom: "Le film", idee: "L'affiche en plan large, puis trois plans sous-titrés et la bande-annonce.", sections: () => [
        { alias: "Ouverture", h: 860, hm: 680, c: { bg: k.c2, dep: "hidden" }, objets: [
          I("cabine", E(0, { h: 800 }), Em(0, { h: 560, pos: 1 }), c({ posx: 66 }, entre("fondu", { dur: 2 })), "La cabine, la nuit"), ...rec(30, 24), T("La Dernière<br>Cabine", G(40, 150, 820, { fs: 330, lh: .86 }), M(54, { fs: 168, lh: .88 }), "t1", c(W, entre("flou", { dur: 1.4 })), "Grand titre"), T("Un film de Solène Arquint", G(44, 736, 600), M(516), "t3", A, "Autrice"),
          T("« Allô ? Il pleut aussi chez toi ? »", C(-500, 806, 1000, { fs: 30 }), M(584, { fs: 20 }), "t4", c(mil, A), "Sous-titre"),
        ] },
        plan("La route", "route", "« J'ai roulé jusqu'à ce que la radio se taise. »", "Plan 12, extérieur nuit"),
        { alias: "Synopsis", h: 0, hb: 120, hm: 0, hbm: 80, c: { bg: k.c1 }, objets: [T("Synopsis", C(-580, 110, 300), M(66), "t3", { color: k.c3 }, "Étiquette"), T("La commune va retirer sa dernière cabine téléphonique. La nuit d'avant, elle se met à sonner.", C(-240, 96, 820), M("+8"), "t2", N, "Résumé"), T("Nora travaille de nuit à la voirie. Elle décroche, par réflexe. Au bout du fil, quelqu'un demande à parler à son grand-père. Jusqu'au matin, les appels se suivent, et tous connaissent son nom.", C(-240, "+26", 700), M("+18"), "t5", N, "Suite"), B("Voir la bande-annonce", "#annonce", C(-240, "+34", 300, { h: 58, fs: 18 }), M("+24", { w: 260, h: 54, fs: 16 }), bt(k.c3, k.c1))] },
        plan("Le visage", "visage", "« Vous vous trompez de numéro. Vous vous trompez de siècle. »", "Plan 31, intérieur cabine"),
        { alias: "Bande-annonce", ancre: "annonce", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c5 }, objets: [T("Bande-annonce", C(-500, 80, 1000), M(56), "t2", c(mil, W), "Titre"), X("film", { source: "fichier", src: "", poster: K.P("couloir", 1800), commandes: true }, C(-520, "+34", 1040, { h: 436 }), C(-195, "+20", 390, { h: 164 }), {}, "Vidéo"), T("1 min 48, à regarder avec le son, et dans le noir si possible.", C(-500, "+24", 1000), M("+16"), "t5", c(mil, A), "Légende")] },
      ] },
      { f: "generique.html", nom: "Générique", idee: "Le générique de fin, centré, qui défile comme au cinéma.", sections: () => [
        { alias: "Générique", h: 0, hb: 140, hm: 0, hbm: 90, c: { bg: k.c2, dep: "hidden", dec: { t: "poussiere" } }, objets: [
          T("Générique", C(-500, 84, 1000), M(54), "t1", c(mil, W), "Grand titre"),
          ...[["Avec", [["Nora", "Ilona Kessler"], ["La voix", "Bastien Roch"], ["Le chef de la voirie", "Jo Maret"], ["Le renard", "Biscotte"]]], ["Équipe", [["Scénario et réalisation", "Solène Arquint"], ["Image", "Tomas Vida"], ["Son", "Inès Calame"], ["Montage", "Paul Oberson"], ["Pluie", "Le ciel, trois nuits sur quatre"], ["Café", "Tout le monde"]]], ["Remerciements", [["La commune", "de ne pas avoir coupé la ligne"], ["Les voisins", "de ne pas avoir appelé la police"]]]].flatMap(([t, l], i) => [T(t, C(-500, i ? "+70" : "+40", 1000), M(i ? "+46" : "+24"), "t3", c(mil, { color: k.c3 }), "Partie " + t), ...l.flatMap(([r, n], j) => [T(r, C(-520, j ? "+12" : "+22", 490, { he: 40, al: "right" }), M("+14", { al: "center" }), "t5", c(W), "Rôle " + r), T(n, C(0, "+0", 560, { fs: 31, lh: 1.2, dans: "Rôle " + r, y: "+-4" }), M("+0", { fs: 25, lh: 1.25, al: "center" }), "t2", A, "Nom " + n)])]),
        ] },
        plan("La fenêtre", "fenetre", "« Quatrième étage. Toujours allumé. Toujours quelqu'un. »", "Plan 47, extérieur nuit"),
      ] },
      { f: "scenario.html", nom: "Scénario", idee: "Deux pages du scénario, tapées à la machine, posées sur la table.", sections: () => [
        { alias: "Deux pages", h: 1120, hm: 1680, c: { bg: k.c5, dep: "hidden" }, objets: [
          F("", C(-590, 70, 570, { h: 960, rot: -1.5 }), C(-176, 30, 352, { h: 800, rot: -1 }), c({ bg: k.c1 }, K.ombre(20, 50, "#00000080")), "Page 1"), F("", C(20, 100, 570, { h: 960, rot: 1.2 }), C(-176, 850, 352, { h: 790, rot: .8 }), c({ bg: k.c1 }, K.ombre(20, 50, "#00000080")), "Page 2"),
          T("12.", C(-80, 110, 30), CACHE, "t5", N, "Folio"), T("<strong>12. EXT. ROUTE DE LA VALLÉE. NUIT</strong><br><br>La pluie. Une voiture de la voirie roule au milieu, parce qu'il n'y a personne.<br><br>NORA, la trentaine, gilet orange, chante faux sur la radio. La radio s'arrête. Elle continue de chanter.<br><br>Au bout de la ligne droite : une lumière jaune.", C(-530, 150, 450), C(-150, 76, 300, { fs: 16 }), "t5", N, "Scène 12"), T("NORA<br>(elle freine)<br>Mais elle est débranchée, celle-là.", C(-440, 640, 300), C(-100, 500, 230, { fs: 16 }), "t5", N, "Réplique"), T("La cabine sonne.", C(-530, 780, 450), C(-150, 640, 300, { fs: 16 }), "t5", N, "Didascalie"), T("Couper ici ?", C(-330, 850, 260, { fs: 34, rot: -8 }), C(-20, 700, 180, { fs: 26, rot: -8 }), "t4", { color: k.c3, font: '"Permanent Marker",cursive', gras: "400" }, "Note au feutre"),
          T("<strong>13. INT. CABINE. NUIT</strong><br><br>Nora décroche. Elle écoute. Son visage change, mais pas comme on croit : elle sourit.", C(80, 180, 450), C(-150, 896, 300, { fs: 16 }), "t5", N, "Scène 13"), T("LA VOIX<br>Allô ? Il pleut aussi chez toi ?", C(170, 400, 320), C(-100, 1090, 230, { fs: 16 }), "t5", N, "Réplique"), T("NORA<br>Oui.<br>(un temps)<br>Qui est à l'appareil ?", C(170, 510, 320), C(-100, 1180, 230, { fs: 16 }), "t5", N, "Réplique"), T("LA VOIX<br>Toi, dans quarante ans. Ne t'inquiète pas. Ça va.", C(170, 680, 320), C(-100, 1300, 230, { fs: 16 }), "t5", N, "Réplique"), T("Non, trop tôt", C(290, 850, 260, { fs: 34, rot: 5 }), C(-40, 1470, 200, { fs: 26, rot: 5 }), "t4", { color: k.c3, font: '"Permanent Marker",cursive', gras: "400" }, "Note au feutre"),
        ] },
      ] },
      { f: "seances.html", nom: "Séances", idee: "Les projections, image par image, sur un morceau de pellicule.", sections: () => [
        { alias: "Les séances", h: 1010, hm: 1560, c: { bg: k.c3, dep: "hidden" }, objets: [
          T("En salle", C(-580, 30, 1000), M(30), "t1", N, "Grand titre"), F("", C(-1000, 380, 2000, { h: 420, rot: -2 }), CACHE, { bg: k.c2 }, "Pellicule"), ...[398, 754].map(y => L(C(-1000, y + 2, 2000, { h: 26, rot: -2 }), CACHE, { pts: [[0, 50], [100, 50]], couleur: k.c1, ep: 24, trait: "tirets", tl: 20, te: 24, bouts: "butt" }, "Perforations")), F("", CACHE, C(-176, 200, 352, { h: 1310 }), { bg: k.c2 }, "Pellicule, au téléphone"), ...[-160, 140].map(x => L(CACHE, C(x, 200, 20, { h: 1310 }), { pts: [[50, 0], [50, 100]], couleur: k.c1, ep: 16, trait: "tirets", tl: 14, te: 18, bouts: "butt" }, "Perforations, au téléphone")),
          ...[["cabine", "ve 9 janvier, 20 h 30", "Cinéma Le Rio"], ["plage", "sa 17 janvier, 18 h", "Ciné-club de la gare"], ["couloir", "je 5 février, 21 h", "Salle des fêtes"], ["route", "di 15 mars, 17 h", "Festival du court"]].flatMap(([im, d, l], i) => { const x = -608 + i * 312, q = K.incline(0, 590, -2), my = 226 + i * 318; return [I(im, q(x, 446, 292, 222), C(-116, my, 232, { h: 168 }), { posx: im === "cabine" ? 66 : im === "plage" ? 32 : 50 }, "Image " + (i + 1)), T(d, q(x + 4, 680, 290, 30), C(-116, my + 178, 232), "t3", A, "Date " + (i + 1)), T(l, q(x + 4, 710, 290, 30), C(-116, my + 206, 232), "t5", W, "Salle " + (i + 1))]; }),
          B("Organiser une séance", "production.html", C(-580, 880, 290, { h: 58, fs: 18 }), CACHE, bt(k.c2, k.c1)),
        ] },
      ] },
      { f: "production.html", nom: "Production", idee: "Un clap à remplir pour écrire à la production.", sections: () => [
        { alias: "Le clap", h: 0, hb: 130, hm: 0, hbm: 80, c: { bg: k.c4, dep: "hidden" }, objets: [
          F("", C(-420, 200, 840, { h: 600, jusqua: "Formulaire", pad: 60 }), C(-176, 130, 352, { h: 600, jusqua: "Formulaire", pad: 34 }), c({ bg: k.c2, rayon: 10 }, K.ombre(16, 40, "#00000055")), "Ardoise"),
          ...[[136, 0, 66], [70, -5, 32]].flatMap(([y, r, my], i) => { const q = K.incline(0, y + 31, r), m = K.incline(0, my + 38, r), P_ = { forme: "perso", tr: { p: i ? [[0, 0], [60, 0], [100, 100], [40, 100]] : [[40, 0], [100, 0], [60, 100], [0, 100]] } }; return [F("", q(-420, y, 840, 62), m(-176, my + 20, 352, 36), { bg: k.c1 }, "Bande du clap " + (i + 1)), ...Array.from({ length: 6 }, (_, j) => F("", q(-400 + j * 140, y, 100, 62, P_), m(-168 + j * 58, my + 20, 46, 36, P_), { bg: k.c2 }, "Rayure"))]; }), ...[[136, 0, 66], [70, -5, 32]].map(([y, r, my], i) => F("", C(-420, y, 840, { h: 62, rot: r }), C(-176, my + 20, 352, { h: 36, rot: r }), { bg: k.a("c2", 0), bd: { e: 5, c: k.c2 } }, "Bord du clap " + (i + 1))),
          T("Production", C(-370, 240, 420), C(-152, 156, 300), "t2", W, "Titre"), T("Scène 1<br>Prise 7", C(120, 244, 250), CACHE, "t3", c(A, { align: "right" }), "Scène et prise"), T("Pour une projection, un entretien, ou si vous avez encore une cabine chez vous.", C(-370, 326, 740), C(-152, "+8", 304), "t5", W, "Texte"),
          X("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Message", type: "zone", req: true, rows: 5 }], objet: "La Dernière Cabine", bouton: "Action", cols: 1, gap: 18, cf: "#00000000", ce: 2, cb: k.c1, cr: 0, bf: k.c3, bc: k.c1, br: 0 }, C(-370, "+26", 740, { he: 430 }), C(-152, "+20", 304, { he: 420 }), { color: k.c1, st: "t5" }, "Formulaire"),
        ] },
      ] },
    ],
  };
});
