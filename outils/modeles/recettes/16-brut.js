/* Brut : une page web des débuts, grossie à l'extrême. Des cadres noirs, des liens bleus, un surligneur, des textes qui défilent, aucune image. */
recette("brut", K => {
  const { C, M, G, D, E, Em, T, B, F, I, L, X, c, entre, sansfin, CACHE, st, menu } = K, mil = { align: "center" };
  const k = K.couleurs([["c1", "Blanc", "#ffffff"], ["c2", "Noir", "#000000"], ["c3", "Bleu lien", "#0000ee"], ["c4", "Surligneur", "#f6ff00"], ["c5", "Rouge erreur", "#ff2200"]]);
  const OS = '"Old Standard TT",serif', SM = '"Space Mono",monospace', N = { color: k.c2 }, W = { color: k.c1 }, BL = { color: k.c3 }, bord = (e, co) => ({ bd: { e: e || 2, c: co || k.c2 } });
  const case_ = (d, m, bg, sv, nom) => F("", d, m, c({ bg: bg || k.c1 }, bord(), sv ? { sv: { bg: sv, duree: 1 } } : {}), nom || "Case");
  const defile = (t, y, h, my, hm, bg, co, v, fs, fsm) => [F("", E(y, { h }), Em(my, { h: hm }), c({ bg }, {}), "Bande"), F("", E(y, { h: 2 }), Em(my, { h: 2 }), { bg: k.c2 }, "Trait du haut"), F("", E(y + h - 2, { h: 2 }), Em(my + hm - 2, { h: 2 }), { bg: k.c2 }, "Trait du bas"), X("defilant", { texte: t, sep: "●", vitesse: v || 70, gap: 30, sc: k.c5 }, E(y + 2, { h: h - 4, fs: fs || 24, lh: (h - 4) / (fs || 24) }), Em(my + 2, { h: hm - 4, fs: fsm || 18, lh: (hm - 4) / (fsm || 18) }), { st: "t5", color: co }, "Texte qui défile")];
  const MENU = [["travaux", "travaux.html"], ["textes", "textes.html"], ["personne", "personne.html"], ["contact", "contact.html"]];
  const TR = [["2026", "Une table qui dit non", "objet, bois, voix", 3], ["2026", "Huit heures de pluie enregistrée", "son", 1], ["2025", "Le banc le plus long du canton", "espace public", 5], ["2025", "Sans titre (elle insiste)", "peinture", 0], ["2024", "Un escalier pour le rez-de-chaussée", "architecture", 2], ["2023", "Affiches refusées, 1 à 40", "imprimé", 4], ["2022", "Dormir ici", "performance, 9 nuits", 9], ["2021", "Index", "liste de listes", 11]];
  return {
    nom: "Brut", pour: "Artiste, architecte, recherche, portfolio sans image",
    idee: "Une page web des débuts, grossie à l'extrême : cadres noirs, liens bleus, surligneur, textes qui défilent, et pas une seule image.",
    theme: { polices: ["Old Standard TT", "Space Mono"], couleurs: k.liste, textes: [st("t1", "Énorme", OS, 220, 78, 400, .86, { ls: -8, lsm: -3 }), st("t2", "Titre", OS, 64, 38, 400, 1.02, { ls: -1 }), st("t3", "Étiquette", SM, 16, 14, 700, 1.4), st("t4", "Chapô", OS, 36, 26, 400, 1.22), st("t5", "Paragraphe", SM, 17, 15.5, 400, 1.55)] },
    passage: { t: "damier", cs: ["#000000"] },
    fond: () => ({ bg: k.c1 }),
    entete: () => ({ alias: "En-tête", partout: true, place: "haut", h: 54, hm: 54, c: { bg: k.c1 }, objets: [
      F("", E(52, { h: 2 }), Em(52, { h: 2 }), { bg: k.c2 }, "Trait"), T('<a href="index.html" style="color:inherit;text-decoration:none">ANTOINE_BERG.html</a>', G(16, -12, 300, { accy: "m", fs: 17, lh: 1.4 }), G(14, -11, 230, { accy: "m", fs: 15, lh: 1.45 }), "t3", N, "Nom"),
      X("menu", menu(MENU, { gap: 26, px: 0, py: 4, cs: k.c5, ca: k.c2, bt: 40, volet: "haut", vd: "rangs", vt: 30, vf: k.c4, vc: k.c2, bf: k.c4, bc: k.c2, br: 0, al: "d" }), D(16, -16, 640, { accy: "m", fs: 17 }), D(6, -20, 40, { accy: "m", fs: 16 }), { color: k.c3, font: SM, sl: "underline", deco: "underline" }, "Menu"),
    ] }),
    pied: () => ({ alias: "Pied de page", partout: true, place: "bas", h: 210, hm: 230, c: { bg: k.c2, dep: "hidden" }, objets: [
      T("© 1998—2027", G(16, 30, 400), G(14, 26, 300), "t3", { color: k.c4 }, "Mentions"), T("Dernière mise à jour : ce matin. Meilleure résolution : la vôtre.", G(16, "+8", 700), G(14, "+8", 340), "t5", W, "Note"), X("reseaux", K.reseaux(["instagram", "mail"], { fond: k.c4, couleur: k.c2, taille: 46, forme: "carre", al: "g", gap: 10 }), G(16, 130, 200), G(14, 160, 200), {}, "Réseaux"), T("↑", D(16, 10, 200, { fs: 210, lh: .9 }), D(10, 60, 130, { fs: 140, lh: .9 }), "t1", c(W, { align: "right" }), "Flèche"),
    ] }),
    pages: [
      { f: "index.html", nom: "index", idee: "Un nom énorme, des cases qui se surlignent et un texte qui défile sans fin.", sections: () => [
        { alias: "index", h: 900, hm: 730, c: { bg: k.c1, dep: "hidden" }, objets: [
          T("Antoine<br>Berg", G(4, 20, 1270, { fs: 340, lh: .78 }), G(8, 22, 380, { fs: 108, lh: .84 }), "t1", N, "Nom énorme"), T("fait des objets, des bruits et des listes.", C(-620, 636, 680), G(14, 240, 340), "t4", N, "Phrase"), T("<a href=\"travaux.html\" style=\"color:inherit\">Voir les travaux (38)</a><br><a href=\"textes.html\" style=\"color:inherit\">Lire un texte</a><br><a href=\"contact.html\" style=\"color:inherit\">Écrire un mail</a>", C(-620, "+20", 500), G(14, "+18", 340), "t5", BL, "Liens"),
          F("", C(130, 556, 490, { h: 236 }), G(14, 470, 362, { h: 170 }), c({ bg: k.c4 }, bord(), { sv: { bg: k.c5, duree: 1 } }), "Avis"), T("AVIS", C(150, 572, 200), G(28, 482, 200), "t3", N, "Étiquette"), T("Ce site ne contient aucune image. Elles sont au mur, chez des gens.", C(150, 606, 450, { fs: 38, lh: 1.15 }), G(28, 510, 334, { fs: 27, lh: 1.15 }), "t2", N, "Texte de l'avis"), ...defile("prochaine exposition : 12 mars, Halle 3\nentrée libre, sortie aussi\nil y aura des chaises", 838, 60, 672, 56, k.c1, k.c2),
        ] },
        { alias: "Trois cases", h: 620, hm: 1000, c: { bg: k.c1 }, objets: [
          ...[["A", "Objets", "Ils servent à quelque chose, mais pas à ce qu'on croit."], ["B", "Bruits", "À écouter au casque, ou par la fenêtre du voisin."], ["C", "Listes", "Tout ce qui précède, et tout ce qui manque."]].flatMap(([l, t, x], i) => { const y = 16 + i * 318; return [case_(C(-624 + i * 416, 40, 418, { h: 540 }), G(14, y, 362, { h: 320 }), k.c1, k.c4, "Case " + l), T(l, C(-612 + i * 416, 40, 300, { fs: 300, lh: 1 }), G(26, y + 2, 200, { fs: 170, lh: 1 }), "t1", N, "Lettre " + l), T(t, C(-600 + i * 416, 370, 370), G(28, y + 180, 330), "t2", N, "Titre " + l), T(x, C(-600 + i * 416, 450, 360), G(28, y + 236, 330), "t5", N, "Texte " + l)]; }),
        ] },
        { alias: "Citation", h: 520, hm: 370, c: { bg: k.c3 }, objets: [T("« Un bon site s'ouvre, un grand site se ferme. »", C(-620, 80, 1240, { fs: 130, lh: .95 }), G(14, 46, 362, { fs: 60, lh: .98 }), "t1", W, "Citation"), T("quelqu'un, sur un forum, 2003", C(-612, "+30", 600), G(14, "+18", 340), "t3", { color: k.c4 }, "Source")] },
      ] },
      { f: "travaux.html", nom: "travaux", idee: "Une seule grande table : l'année, le titre, la matière. Chaque ligne se surligne.", sections: () => [
        { alias: "Les travaux", h: 1230, hm: 1240, c: { bg: k.c1, dep: "hidden" }, objets: [
          T("Travaux", G(4, 20, 1200, { fs: 260, lh: .86 }), G(8, 20, 380, { fs: 104, lh: .9 }), "t1", N, "Grand titre"), T("(38)", D(20, 40, 200, { fs: 64 }), CACHE, "t2", c(BL, { align: "right" }), "Nombre"),
          ...TR.flatMap(([a, t, m, n], i) => { const y = 280 + i * 104, my = 140 + i * 130; return [case_(C(-624, y, 1248, { h: 106 }), G(14, my, 362, { h: 132 }), k.c1, k.c4, "Ligne " + (i + 1)), T(a, C(-604, y + 40, 90), G(26, my + 12, 100), "t3", N, "Année " + (i + 1)), T(t, C(-490, y + 22, 800, { fs: 50 }), G(26, my + 36, 340, { fs: 28, lh: 1.05 }), "t2", BL, "Titre " + (i + 1)), T(m, C(320, y + 40, 290), G(26, my + 98, 330), "t3", c(N, {}), "Matière " + (i + 1))]; }),
        ] },
        { alias: "Bande", h: 130, hm: 110, c: { bg: k.c1, dep: "hidden" }, objets: defile("30 autres travaux existent mais ne veulent pas être vus\non ne les force pas", 20, 80, 16, 64, k.c4, k.c2, 90, 32, 22) },
      ] },
      { f: "textes.html", nom: "textes", idee: "Un texte long, sur deux colonnes, avec ses notes dans la marge et ses ratures.", sections: () => [
        { alias: "Un texte", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c1, dep: "hidden" }, objets: [
          T("Contre la<br>chaise longue", C(-624, 30, 1240, { fs: 180, lh: .86 }), G(12, 26, 366, { fs: 70, lh: .94 }), "t1", N, "Titre du texte"), T("4 minutes de lecture,<br>7 si vous vous asseyez.", C(-618, "+34", 300), G(14, "+18", 340), "t3", { color: k.c5 }, "Durée"),
          T("La chaise longue promet le repos et donne un mal de dos. C'est une promesse <s>politique</s> pliante. On la déplie devant la mer, et c'est elle qui décide de l'angle.<br><br>J'en ai mesuré trente-deux, sur quatre plages. Aucune ne permet de lire. Toutes permettent de faire semblant.", C(-240, "-44", 420), G(14, "+22", 362), "t5", N, "Colonne 1"), T("Un banc, lui, ne promet rien. Il est là, droit, un peu froid. On s'y assoit à côté de quelqu'un, et il se passe <mark style=\"background:#f6ff00\">quelque chose ou rien</mark>.<br><br>Je propose donc de remplacer les chaises longues par des bancs, et les bancs par des murets. Les murets peuvent rester.", C(204, "+0", 420, { dans: "Colonne 1" }), G(14, "+18", 362), "t5", N, "Colonne 2"),
          F("", C(-624, "+60", 1248, { h: 2, sous: "Colonne 2" }), G(14, "+34", 362, { h: 2, sous: "Colonne 2" }), { bg: k.c2 }, "Trait"), T("* Le mot « politique » a été barré à la demande d'une chaise.", C(-624, "+20", 800, { sous: "Trait" }), G(14, "+14", 362, { sous: "Trait" }), "t3", N, "Note"),
        ] },
      ] },
      { f: "personne.html", nom: "personne", idee: "Une biographie en tableau, et une liste de choses qui n'ont rien donné.", sections: () => [
        { alias: "Personne", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c4, dep: "hidden" }, objets: [
          T("Personne", G(4, 20, 1270, { fs: 250, lh: .86 }), G(8, 20, 380, { fs: 94, lh: .9 }), "t1", N, "Grand titre"), X("tableau", { lignes: "Né | oui\nVit | au troisième, sans ascenseur\nTravaille | dans la cuisine, puis dans l'atelier, puis dans la cuisine\nA étudié | l'horlogerie, deux semaines\nA reçu | une amende, un prix, une autre amende\nA raté | le train de 7 h 42, souvent", entete: false, col1: true, traits: "tout", be: 2, bc: k.c2, tc: k.c2, px: 16, py: 14 }, C(-624, 290, 1248, { he: 380, fs: 22 }), G(14, 150, 362, { he: 480, fs: 15.5 }), { st: "t5", color: k.c2 }, "Biographie"), B("Télécharger le CV (.txt, 2 Ko)", "#", C(-624, "+40", 420, { h: 62, fs: 18 }), G(14, "+28", 362, { h: 58, fs: 15 }), c({ bg: k.c1, color: k.c3, font: SM, gras: "700", rayon: 0, sv: { bg: k.c2, color: k.c4, duree: 1 } }, bord()), "CV"),
        ] },
      ] },
      { f: "contact.html", nom: "contact", idee: "Un formulaire tout nu, et une adresse en énorme.", sections: () => [
        { alias: "contact", h: 0, hb: 110, hm: 0, hbm: 70, c: { bg: k.c1, dep: "hidden" }, objets: [
          T("mailto:", G(6, 20, 1250, { fs: 280, lh: .86 }), G(8, 20, 380, { fs: 116, lh: .9 }), "t1", BL, "Grand titre"), T("bonjour@exemple.ch", C(-624, 300, 500), G(14, 148, 360), "t4", N, "Adresse"), T("Réponse sous trois jours. Sous quatre, c'est que la réponse est non.", C(-624, "+20", 420), G(14, "+10", 360), "t5", N, "Délai"), case_(C(0, 290, 624, { h: 560, jusqua: "Formulaire", pad: 34 }), G(14, "+28", 362, { h: 560, jusqua: "Formulaire", pad: 22, sous: "Délai" }), k.c1, null, "Cadre"),
          X("formulaire", { champs: [{ l: "nom", type: "texte", req: true }, { l: "e-mail", type: "email", req: true }, { l: "message", type: "zone", req: true, rows: 7 }], objet: "Depuis le site", bouton: "[ envoyer ]", cols: 1, gap: 18, cf: "#ffffff", ce: 2, cb: k.c2, cr: 0, bf: k.c4, bc: k.c2, br: 0 }, C(30, 322, 564, { he: 470 }), G(34, "+22", 322, { he: 460, dans: "Cadre" }), { color: k.c2, st: "t5" }, "Formulaire"),
        ] },
      ] },
    ],
  };
});
