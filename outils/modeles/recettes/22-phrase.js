/* Une phrase : un écran, une phrase, et chacune fait ce qu'elle dit. Aucune image, aucune décoration ; que de la couleur, de la taille et du silence. */
recette("phrase", K => {
  const { C, M, G, D, E, Em, T, B, F, I, L, X, c, entre, sansfin, CACHE, st, menu } = K, mil = { align: "center" };
  const k = K.couleurs([["c1", "Craie", "#f6f1e7"], ["c2", "Encre", "#17120e"], ["c3", "Vermillon", "#ff4a26"], ["c4", "Bleu", "#2433d6"], ["c5", "Jaune", "#ffd633"], ["c6", "Rose", "#ffb5cd"]]);
  const SF = '"Instrument Serif",serif', SS = '"Instrument Sans",sans-serif', N = { color: k.c2 }, W = { color: k.c1 }, anime = l => ({ an: { l } });
  const MENU = [["La conversation", "index.html"], ["Toutes les phrases", "phrases.html"], ["Qui parle", "qui-parle.html"], ["Répondre", "repondre.html"]];
  /* Un écran entier pour une phrase. haut, hautm : la hauteur de la phrase, pour qu'elle soit au milieu */
  const ecran = (nom, bg, objets, plus) => c({ alias: nom, h: 760, hm: 700, d: { hv: 100 }, m: { hv: 100 }, c: { bg, dep: "hidden" }, objets }, plus);
  const phrase = (h, [x, w, fs, haut, dy, pd], [xm, wm, fsm, hautm, dym, pm], co, l, plus, lh) => T(h, C(x, -haut / 2 + (dy || 0), w, Object.assign({ accy: "m", fs, lh: lh || 1 }, pd)), C(xm, -hautm / 2 + (dym || 0), wm, Object.assign({ accy: "m", fs: fsm, lh: lh || 1 }, pm)), "t1", c({ color: co }, l ? anime(l) : {}, plus || {}), "Phrase");
  const ligne = t => `<span style="white-space:nowrap">${t}</span>`;      // une ligne qui ne se coupe pas
  const points = () => X("reperes", { t: 10, gap: 10, c: "#ffffff70", ca: "#ffffff", cote: "g" }, { fixe: "md", x: -22, y: 0, w: 30, h: 260 }, { fixe: "md", x: -8, y: 0, w: 24, h: 200 }, { mel: "difference" }, "Repères de la page");
  const P = [["Bonjour.", "c3"], ["Ici, une seule phrase par écran.", "c1"], ["Celle-ci est toute petite.", "c5"], ["Celle-ci crie.", "c2"], ["Celle-ci penche un peu.", "c6"], ["Celle-ci prend son temps.", "c4"], ["Celle-ci a peur de la souris.", "c1"], ["Celle-ci a la tête en bas.", "c5"], ["Celle-ci est restée coincée à la porte.", "c3"], ["Celle-ci tombe.", "c6"], ["Et vous, vous dites quoi ?", "c4"]];
  return {
    nom: "Une phrase", pour: "Autrice, poésie, conversation, page d'accueil",
    idee: "Une seule phrase par écran, et chacune fait ce qu'elle dit : elle crie, elle penche, elle tombe, elle a peur de la souris.",
    theme: { polices: ["Instrument Serif", "Instrument Sans"], couleurs: k.liste, textes: [st("t1", "Phrase", SF, 150, 64, 400, 1, { ls: -3, lsm: -1 }), st("t2", "Titre", SF, 60, 38, 400, 1.08, { ls: -1, lsm: 0 }), st("t3", "Étiquette", SS, 17, 15.5, 600, 1.4), st("t4", "Chapô", SF, 36, 27, 400, 1.25), st("t5", "Paragraphe", SS, 20, 18, 400, 1.55)] },
    passage: { t: "glisse", cs: ["#17120e"] },
    fond: () => ({ bg: k.c1, cur: { f: { t: "inverse", li: "grandit" } } }),
    entete: () => ({ alias: "En-tête", partout: true, place: "haut", h: 64, hm: 60, c: { bg: k.c2, colle: true }, objets: [
      T('<a href="index.html" style="color:inherit;text-decoration:none">une phrase.</a>', G(28, -19, 260, { accy: "m", fs: 30, lh: 1.25 }), G(18, -17, 220, { accy: "m", fs: 27, lh: 1.25 }), "t2", W, "Nom"),
      X("menu", menu(MENU, { gap: 30, px: 0, py: 8, cs: k.c5, ca: k.c5, ef: "ecrit", bt: 44, volet: "plein", vd: "", vt: 40, vf: k.c3, vc: k.c2, bf: k.c5, bc: k.c2, br: 99, al: "d" }), D(28, -20, 820, { accy: "m", fs: 17 }), D(10, -22, 44, { accy: "m", fs: 18 }), { color: k.c1, font: SS, gras: "600" }, "Menu"),
    ] }),
    pied: () => ({ alias: "Pied de page", partout: true, place: "bas", h: 250, hm: 260, c: { bg: k.c2 }, objets: [
      T("Point final.", C(-590, 62, 700), M(48), "t2", W, "Au revoir"), T("Une phrase, rue du Silence 1, 1200 Genève<br>bonjour@exemple.ch", C(-588, "+14", 620), M("+10"), "t5", W, "Adresse"), X("reseaux", K.reseaux(["instagram", "mail"], { fond: k.c5, couleur: k.c2, taille: 44, gap: 10 }), C(490, 72, 100), M("+16", { w: 120 }), {}, "Réseaux"),
    ] }),
    pages: [
      { f: "index.html", nom: "La conversation", idee: "Onze écrans, onze phrases : on descend comme on tourne les pages d'une conversation.", sections: () => [
        ecran("Bonjour", k.c3, [phrase("Bonjour.", [-600, 1200, 330, 330, -20], [-178, 340, 104, 104, -10], k.c2, { e: { t: "monte" } }, mil), points(), T("Descendez, je vous parle", C(-300, -64, 600, { accy: "b" }), C(-165, -60, 330, { accy: "b" }), "t3", c(mil, N), "Invitation")]),
        ecran("Une par écran", k.c1, [phrase("Ici, une seule phrase par écran.", [-560, 1120, 150, 300], [-165, 330, 66, 198], k.c2, { e: { t: "fondu", par: "m" } }, mil)]),
        ecran("Toute petite", k.c5, [phrase("Celle-ci est toute petite.", [-200, 400, 19, 24], [-165, 330, 16, 22], k.c2, null, c(mil, { ls: 0, font: SS }), 1.3)]),
        ecran("Elle crie", k.c2, [phrase(ligne("CELLE-CI") + "<br>" + ligne("CRIE !"), [-630, 1260, 262, 462], [-190, 380, 78, 138], k.c3, { b: { t: "tremble", dur: .5 } }, c(mil, { font: SS, gras: "700", ls: -4 }), .88)]),
        ecran("Elle penche", k.c6, [phrase("Celle-ci penche un peu.", [-450, 900, 168, 336, 0, { rot: -9 }], [-160, 320, 82, 246, 0, { rot: -9 }], k.c2, null, mil)]),
        ecran("Elle prend son temps", k.c4, [...["Celle-ci", "prend", "son", "temps."].map((m, i) => T(m, C([-580, -200, 120, 330][i], [-270, -120, 30, 180][i], 440, { accy: "m", fs: 110 }), C([-165, -100, -20, 20][i], [-210, -90, 30, 150][i], 240, { accy: "m", fs: 62 }), "t1", c(W, entre("fondu", { dur: 1.6, del: i * 1.1 })), "Mot " + (i + 1)))]),
        ecran("Elle a peur", k.c1, [phrase("Celle-ci a peur de la souris.", [-380, 760, 150, 300], [-165, 330, 66, 198], k.c4, { s: { t: "fuit" } }, mil)]),
        ecran("La tête en bas", k.c5, [phrase("Celle-ci a la tête en bas.", [-440, 880, 160, 320, 0, { rot: 180 }], [-165, 330, 72, 216, 0, { rot: 180 }], k.c2, null, mil)]),
        ecran("Coincée", k.c3, [T(ligne("Celle-ci est restée coincée à la porte"), G(150, -130, 2700, { accy: "m", fs: 190, lh: 1 }), G(30, -70, 1300, { accy: "m", fs: 88, lh: 1 }), "t1", N, "Phrase"), T("(on entend la fin dans le couloir)", G(160, 100, 500, { accy: "m" }), G(32, 60, 330, { accy: "m" }), "t3", N, "Note")]),
        ecran("Elle tombe", k.c6, [T("Celle-ci tombe.", C(-600, -190, 1200, { accy: "b", fs: 190, lh: 1 }), C(-170, -170, 340, { accy: "b", fs: 84, lh: .95 }), "t1", c(mil, N, anime({ e: { t: "tombe", ord: "hasard", ecart: 120, dur: 1.4 } })), "Phrase")]),
        ecran("Et vous ?", k.c4, [phrase("Et vous, vous dites quoi ?", [-560, 1120, 160, 320, -50], [-165, 330, 74, 222, -50], k.c1, { b: { t: "vague", k: 40 } }, mil), B("Répondre", "repondre.html", C(-110, 160, 220, { accy: "m", h: 64, fs: 21 }), C(-100, 120, 200, { accy: "m", h: 58, fs: 19 }), { bg: k.c5, color: k.c2, font: SS, gras: "600", rayon: 99, sv: { bg: k.c3, sc: 1.08, rot: -3, duree: 200 } })]),
      ] },
      { f: "phrases.html", nom: "Toutes les phrases", idee: "Les phrases à la suite, grandes, séparées d'un trait ; chaque ligne prend sa couleur sous la souris.", sections: () => [
        { alias: "La liste", h: 190 + P.length * 128, hm: 150 + P.length * 112, c: { bg: k.c1, dep: "hidden" }, objets: [
          T("Dans l'ordre où elles sont venues", C(-590, 70, 900), M(56), "t3", N, "Titre"), ...P.flatMap(([t, co], i) => { const y = 130 + i * 128, my = 100 + i * 112; return [F("", E(y, { h: 128 }), Em(my, { h: 112 }), { bg: k.a("c1", 0), sv: { bg: k[co === "c1" || co === "c2" ? "c5" : co], duree: 150 } }, "Ligne " + (i + 1)), F("", E(y, { h: 2 }), Em(my, { h: 2 }), { bg: k.c2 }, "Trait"), T(String(i + 1), C(-590, y + 48, 60), C(-165, my + 20, 40), "t3", N, "Numéro " + (i + 1)), T(t, C(-500, y + 26, 1080, { fs: 64, lh: 1.15 }), C(-125, my + 14, 290, { fs: 33, lh: 1.1 }), "t2", N, "Phrase " + (i + 1))]; }),
        ] },
      ] },
      { f: "qui-parle.html", nom: "Qui parle", idee: "Un portrait en une longue phrase, sans un seul point avant la fin.", sections: () => [
        { alias: "Le portrait", h: 0, hb: 130, hm: 0, hbm: 80, c: { bg: k.c6 }, objets: [
          T("Qui parle ?", C(-590, 90, 900), M(56), "t3", N, "Question"), T("Quelqu'un qui écrit des phrases depuis l'âge de six ans, d'abord sur les murs, ce qui a posé des problèmes, puis sur des cartes postales jamais envoyées, puis pour des scènes, des vitrines, une fois pour un gâteau, et qui cherche toujours la bonne, celle qui tiendrait toute seule au milieu d'un écran sans que personne ait envie d'y ajouter quoi que ce soit.", C(-590, "+26", 1160, { fs: 66, lh: 1.14 }), M("+18", { fs: 37, lh: 1.16 }), "t2", c(N, anime({ d: { t: "allume", par: "m" } })), "Portrait en une phrase"),
        ] },
        { alias: "Ce que je fais", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c2 }, objets: [["Des phrases pour les murs", "Une façade, une vitrine, un hall de gare. Visible de loin, comprise de près."], ["Des phrases pour la scène", "À dire, à chanter, à oublier au bon moment."], ["Des phrases pour plus tard", "On en parle maintenant, elles arrivent quand il faut."]].flatMap(([t, x], i) => [T(t, C(-590 + i * 400, 100, 350, { fs: 46 }), M(i ? "+44" : 60), "t2", { color: k["c" + (i ? 4 + i : 3)] }, "Métier " + (i + 1)), T(x, C(-590 + i * 400, "+16", 340, { sous: "Métier " + (i + 1) }), M("+8"), "t5", W, "Détail " + (i + 1))]) },
      ] },
      { f: "repondre.html", nom: "Répondre", idee: "Un formulaire d'une seule question, écrite en grand.", sections: () => [
        { alias: "À vous", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c5, dep: "hidden" }, objets: [
          T("À vous.", C(-590, 70, 800, { fs: 220 }), M(50, { fs: 104 }), "t1", c(N, anime({ e: { t: "ecrit" } })), "Grand titre"), T("Une seule phrase, s'il vous plaît. Les virgules sont admises.", C(-586, "+20", 520), M("+12"), "t4", N, "Chapô"), X("formulaire", { champs: [{ l: "Votre phrase", type: "zone", req: true, rows: 4 }, { l: "Signée", type: "texte", req: true }, { l: "E-mail, pour la suite", type: "email", req: true }], objet: "Une phrase", bouton: "Envoyer. Point.", cols: 1, gap: 22, cf: k.c1, ce: 2, cb: k.c2, cr: 18, bf: k.c2, bc: k.c1, br: 99 }, C(20, 100, 560, { he: 470, sous: null }), M("+34", { he: 450 }), { color: k.c2, st: "t5" }, "Formulaire"),
        ] },
      ] },
    ],
  };
});
