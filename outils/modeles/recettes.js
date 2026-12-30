/* Les recettes des modèles de sites d'Origami Atelier. Chacune dit un thème (couleurs, styles de texte, polices du logiciel),
   un en-tête et un pied de page communs à toutes les pages, et les sections de chaque page. Elles se jouent dans l'éditeur
   (poser.js) : les fonctions secC, secG, secD viennent de sections.js. col("c3") écrit une couleur liée au thème du site, si bien
   qu'une page posée dans un autre site prend les couleurs de celui-ci. Textes et noms : des exemples à remplacer, qui ne parlent de
   personne de réel ; images : celles d'images.js, dessinées par du code.
   Place des objets : x depuis le milieu de la section (C), son bord gauche (G) ou droit (D) ; ordinateur puis téléphone. */
"use strict";
const RECETTES = (() => {
  const C = (x, y, w, p) => secC(x, y, w, p), G = (x, y, w, p) => secG(x, y, w, p), D = (x, y, w, p) => secD(x, y, w, p);
  const P = n => `../photos/${n}-900.webp`;
  const T = (html, st, d, m, c, nom) => ["texte", { html }, d, m, Object.assign({ st }, c || {}), nom || null];
  const B = (l, href, d, m, c, nom) => ["bouton", { html: l, href }, d, m, c || {}, nom || null];
  const I = (src, d, m, c, nom, alt) => ["image", { src: P(src), alt: alt || "" }, d, m, c || {}, nom || null];
  const F = (d, m, c, nom) => ["forme", {}, d, m, c || {}, nom || "Forme"];
  const L = (data, d, m, nom) => ["ligne", data, d, m, {}, nom || "Ligne"];
  const E = (type, data, d, m, c, nom) => [type, data, d, m, c || {}, nom || null];
  const an = (t, del, plus) => ({ an: { e: Object.assign({ t }, del ? { del } : {}, plus || {}) } });
  const menu = (items, col, plus) => Object.assign({ items: items.map(([l, href]) => ({ l, href })), sens: "h", gap: 30, burger: "m", al: "d" }, plus || {});
  const st = (id, nom, font, fs, fsm, gras, lh, plus) => Object.assign({ id, nom, font, fs, fsm, gras, lh }, plus || {});

  /* =================================================================================================================
     1. Galerie blanche : portfolio d'artiste, de photographe, d'illustratrice. Papier crème, encre, une touche de terre cuite.
     ================================================================================================================= */
  const SERIF = '"Cormorant Garamond",serif', SANS = '"Inter",sans-serif';
  const portfolio = {
    nom: "Galerie blanche", pour: "Artiste, photographe, illustration",
    idee: "Un portfolio calme comme un mur blanc : de grandes images, des titres en italique, beaucoup d'air. Les œuvres passent avant tout le reste.",
    theme: {
      polices: ["Cormorant Garamond", "Inter"],
      couleurs: [{ id: "c1", nom: "Papier", v: "#f4f1ea" }, { id: "c2", nom: "Encre", v: "#1a1a1a" }, { id: "c3", nom: "Terre cuite", v: "#c4532d" }, { id: "c4", nom: "Ardoise", v: "#2f3e46" }, { id: "c5", nom: "Lin", v: "#e7e1d4" }],
      textes: [st("t1", "Grand titre", SERIF, 104, 52, "500", 1.0), st("t2", "Titre", SERIF, 56, 36, "500", 1.1), st("t3", "Étiquette", SANS, 13, 12, "600", 1.4, { maj: "uppercase", ls: 3 }),
        st("t4", "Chapô", SERIF, 30, 22, "400", 1.35, { ital: "italic" }), st("t5", "Paragraphe", SANS, 17, 16, "400", 1.7)],
    },
    fond: col => ({ bg: col("c1") }),
    entete: col => ({ alias: "En-tête", partout: true, place: "haut", h: 96, hm: 72, c: { bg: col("c1") }, objets: [
      T("Camille Arnaud", "t4", G(48, -20, 360, { accy: "m", fs: 28 }), G(18, -16, 240, { accy: "m", fs: 22 }), { ital: "normal", gras: "600" }, "Nom"),
      E("menu", menu([["Travaux", "travaux.html"], ["À propos", "a-propos.html"], ["Contact", "contact.html"]], col, { gap: 36 }), D(48, -12, 460, { accy: "m", fs: 14 }), D(12, -24, 48, { accy: "m", fs: 16 }), { color: col("c2"), font: SANS, maj: "uppercase", ls: 2 }, "Menu"),
    ] }),
    pied: col => ({ alias: "Pied de page", partout: true, place: "bas", h: 200, hm: 260, c: { bg: col("c5") }, objets: [
      T("Camille Arnaud", "t2", G(48, 48, 420, { fs: 40 }), C(-165, 36, 330, { fs: 30 }), {}, "Nom"),
      T("Atelier ouvert sur rendez-vous · Tirages et œuvres originales disponibles", "t5", G(48, 112, 520, { fs: 15 }), C(-165, 90, 330, { fs: 14 }), { color: col("c2", 70) }, "Mention"),
      E("reseaux", { items: [{ r: "instagram", href: "https://www.instagram.com/" }, { r: "mail", href: "mailto:bonjour@exemple.fr" }], taille: 40, gap: 10, fond: "transparent", couleur: col("c2"), be: 1, bc: col("c2") }, D(48, 52, 110), C(-165, 160, 110), {}, "Réseaux"),
      T("© 2027 · Mentions légales", "t3", D(48, 128, 300, { fs: 11 }), C(-165, 216, 330, { fs: 11 }), { align: "right" }, "Droits"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Une grande œuvre, une sélection en quinconce, une citation, l'atelier.", sections: col => [
        { alias: "Ouverture", h: 780, hm: 980, objets: [
          T("Peinture · Dessin · Installation", "t3", G(96, 120, 500), C(-165, 40, 330), {}, "Étiquette"),
          T("Peindre<br>la lumière<br><em>du matin</em>", "t1", G(92, 170, 640), C(-165, 80, 330), an("monte"), "Grand titre"),
          T("Des toiles lentes, faites de couches fines et de couleurs trouvées en marchant. Une centaine d'œuvres, des carnets, et un atelier ouvert sur rendez-vous.", "t5", G(98, 530, 430), C(-165, 290, 330), an("fondu", 0.2), "Texte"),
          B("Voir les travaux", "travaux.html", G(98, 660, 220, { h: 52 }), C(-165, 450, 220, { h: 50 }), { color: col("c2"), bd: { e: 1.5, c: col("c2") }, gras: "500", font: SANS }, "Bouton"),
          I("oeuvre-1", D(110, 80, 470, { h: 590 }), C(-165, 540, 330, { h: 410 }), an("flou", 0.1), "Œuvre principale"),
          F(D(70, 600, 120, { h: 120, forme: "ellipse" }), C(110, 900, 70, { h: 70, forme: "ellipse" }), { bg: col("c3") }, "Pastille"),
        ] },
        { alias: "Sélection", h: 1060, hm: 1500, objets: [
          T("Sélection récente", "t3", C(-520, 90, 400), C(-165, 50, 330), {}, "Étiquette"),
          T("Trois séries, une même attention aux couleurs du jour.", "t2", C(-520, 130, 900), C(-165, 84, 330), {}, "Titre"),
          I("oeuvre-2", C(-520, 320, 560, { h: 374 }), C(-165, 230, 330, { h: 220 }), an("monte"), "Œuvre"),
          T("<em>Ressac</em>, 2026 · huile sur toile, 120 × 80 cm", "t5", C(-520, 708, 560, { fs: 15 }), C(-165, 460, 330, { fs: 14 }), { color: col("c2", 70) }, "Légende"),
          I("oeuvre-3", C(120, 240, 400, { h: 400 }), C(-165, 520, 330, { h: 330 }), an("monte", 0.15), "Œuvre"),
          T("<em>Jardin bas</em>, 2026 · technique mixte, 90 × 90 cm", "t5", C(120, 652, 400, { fs: 15 }), C(-165, 862, 330, { fs: 14 }), { color: col("c2", 70) }, "Légende"),
          I("oeuvre-5", C(-200, 780, 380, { h: 253 }), C(-165, 920, 330, { h: 220 }), an("monte", 0.25), "Œuvre"),
          T("<em>Fin d'été</em>, 2025 · aquarelle, 60 × 40 cm", "t5", C(196, 860, 300, { fs: 15 }), C(-165, 1150, 330, { fs: 14 }), { color: col("c2", 70) }, "Légende"),
          B("Toutes les œuvres →", "travaux.html", C(196, 920, 220, { h: 44 }), C(-165, 1210, 220, { h: 44 }), { color: col("c3"), gras: "600", font: SANS, deco: "underline" }, "Lien"),
        ] },
        { alias: "Citation", h: 520, hm: 520, c: { bg: col("c4") }, objets: [
          F(C(330, 60, 260, { h: 260, forme: "ellipse" }), C(60, 30, 140, { h: 140, forme: "ellipse" }), { bg: col("c3", 85) }, "Disque"),
          T("« Je cherche la couleur exacte d'une heure précise. Quand je la trouve, le tableau peut s'arrêter. »", "t4", C(-420, 150, 840, { fs: 40, lh: 1.3 }), C(-165, 120, 330, { fs: 26 }), { color: col("c1"), align: "center" }, "Citation"),
          T("Carnet d'atelier, 2026", "t3", C(-200, 380, 400), C(-165, 420, 330), { color: col("c5"), align: "center" }, "Source"),
        ] },
        { alias: "L'atelier", h: 680, hm: 900, objets: [
          I("oeuvre-4", C(-520, 100, 400, { h: 500, rot: -2 }), C(-165, 50, 330, { h: 400, rot: -2 }), {}, "Image"),
          T("L'atelier", "t3", C(0, 160, 480), C(-165, 500, 330), {}, "Étiquette"),
          T("Venir voir les toiles de près", "t2", C(0, 200, 480), C(-165, 540, 330), {}, "Titre"),
          T("L'atelier ouvre ses portes le premier samedi du mois, et sur rendez-vous le reste du temps. On y voit les séries en cours, les carnets, et les tirages disponibles.", "t5", C(0, 340, 460), C(-165, 650, 330), {}, "Texte"),
          B("Prendre rendez-vous", "contact.html", C(0, 500, 240, { h: 52 }), C(-165, 820, 240, { h: 50 }), { bg: col("c2"), color: col("c1"), gras: "500", font: SANS }, "Bouton"),
        ] },
      ] },
      { f: "travaux.html", nom: "Travaux", idee: "Toutes les œuvres en grille, qui s'agrandissent au clic, puis la liste des expositions.", sections: col => [
        { alias: "Titre", h: 380, hm: 330, objets: [
          T("Travaux", "t1", C(-520, 110, 600), C(-165, 50, 330), an("monte"), "Grand titre"),
          T("Peintures, dessins et études, de la plus récente à la plus ancienne. Cliquer sur une image pour la voir en grand.", "t5", C(100, 160, 420), C(-165, 150, 330), {}, "Texte"),
        ] },
        { alias: "Grille d'œuvres", h: 1560, hm: 1240, objets: [
          E("galerie", { items: [1, 2, 3, 4, 5, 6, 7, 8].map((n, i) => ({ src: P("oeuvre-" + n), legende: ["Lumière basse", "Ressac", "Jardin bas", "Le seuil", "Fin d'été", "Étude bleue", "Pierre chaude", "Marée"][i] + ", " + (2026 - (i >> 1)) })), mode: "grille", cols: 3, colsm: 2, gap: 22, ratio: "4/5", fit: "cover", clic: "agrandir", survol: "zoom", legendes: "dessous", lt: 15 }, C(-520, 20, 1040), C(-165, 10, 330), { color: col("c2"), font: SANS }, "Galerie"),
        ] },
        { alias: "Expositions", h: 620, hm: 720, c: { bg: col("c5") }, objets: [
          T("Expositions", "t2", C(-520, 90, 400), C(-165, 50, 330), {}, "Titre"),
          E("tableau", { lignes: "Année | Exposition | Lieu\n2026 | Lumière basse | Galerie du Quai, Ville\n2025 | Jardins | Centre d'art, Ville\n2024 | Petits formats | Librairie des Arts, Ville\n2023 | Première série | Atelier ouvert, Ville", traits: "h", px: 14, py: 14, bc: col("c2", 25), tc: col("c2") }, C(-520, 190, 1040), C(-165, 130, 330), { color: col("c2"), font: SANS }, "Tableau"),
        ] },
      ] },
      { f: "a-propos.html", nom: "À propos", idee: "Une présentation à la première personne, le parcours en trois blocs, deux mots de la presse.", sections: col => [
        { alias: "Présentation", h: 760, hm: 1000, objets: [
          I("oeuvre-6", C(80, 90, 440, { h: 560 }), C(-165, 40, 330, { h: 330 }), an("flou"), "Image"),
          T("À propos", "t3", C(-520, 130, 400), C(-165, 400, 330), {}, "Étiquette"),
          T("Bonjour, je peins depuis vingt ans.", "t2", C(-520, 170, 520), C(-165, 440, 330), {}, "Titre"),
          T("Je travaille entre l'atelier et le dehors : des carnets remplis en marchant, puis de grandes toiles qui prennent des mois. Ce qui m'intéresse, c'est le moment où une couleur bascule.<br><br>Mes œuvres sont dans des collections privées et publiques. J'anime aussi des ateliers de dessin pour adultes.", "t5", C(-520, 320, 520), C(-165, 560, 330), {}, "Texte"),
        ] },
        { alias: "Parcours", h: 560, hm: 980, c: { bg: col("c5") }, objets: [
          T("Parcours", "t2", C(-520, 80, 400), C(-165, 50, 330), {}, "Titre"),
          E("blocs", { items: [{ t: "Formation", texte: "École d'art, puis deux ans d'assistanat dans un atelier de gravure." }, { t: "Résidences", texte: "Trois résidences en bord de mer et à la montagne, de 2019 à 2025." }, { t: "Transmission", texte: "Ateliers de dessin chaque semaine, stages d'été, interventions en école." }], cols: 3, colsm: 1, gap: 24, pad: 28, fond: col("c1"), rayon: 0, tt: 30, tc: col("c2") }, C(-520, 180, 1040), C(-165, 130, 330), { color: col("c2"), font: SANS }, "Blocs"),
        ] },
        { alias: "Presse", h: 520, hm: 720, objets: [
          T("« Une peinture qui prend son temps et nous le rend. »", "t4", C(-520, 120, 480, { fs: 34 }), C(-165, 60, 330), {}, "Citation"),
          T("Revue des arts, 2026", "t3", C(-520, 300, 480), C(-165, 230, 330), { color: col("c3") }, "Source"),
          T("« Des couleurs qu'on croit reconnaître, et qu'on n'avait jamais vues. »", "t4", C(40, 200, 480, { fs: 34 }), C(-165, 340, 330), {}, "Citation"),
          T("Journal du dimanche des arts, 2025", "t3", C(40, 380, 480), C(-165, 510, 330), { color: col("c3") }, "Source"),
        ] },
      ] },
      { f: "contact.html", nom: "Contact", idee: "Un formulaire avec le motif du message, l'adresse de l'atelier et les réseaux.", sections: col => [
        { alias: "Écrire", h: 860, hm: 1240, objets: [
          T("Écrire", "t1", C(-520, 110, 440), C(-165, 50, 330), an("monte"), "Grand titre"),
          T("Pour une œuvre, une commande, une exposition ou une visite d'atelier. Je réponds en général sous trois jours.", "t5", C(-520, 270, 400), C(-165, 160, 330), {}, "Texte"),
          T("bonjour@exemple.fr<br>Atelier : 12 rue des Lilas, Ville", "t5", C(-520, 400, 400), C(-165, 290, 330), { color: col("c3"), gras: "600" }, "Coordonnées"),
          E("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Motif", type: "choix", opts: "Acheter une œuvre\nUne commande\nUne exposition\nVisiter l'atelier\nAutre chose" }, { l: "Message", type: "zone", req: true, rows: 6 }], objet: "Message depuis le site", bouton: "Envoyer", cols: 1, gap: 16, cf: "transparent", ce: 1, cb: col("c2", 40), cr: 0, bf: col("c2"), bc: col("c1"), br: 0 }, C(40, 120, 480), C(-165, 400, 330), { color: col("c2"), font: SANS }, "Formulaire"),
        ] },
      ] },
    ],
  };

  /* =================================================================================================================
     2. Table du marché : restaurant, café, épicerie fine. Vert sapin, crème, moutarde ; des bords penchés.
     ================================================================================================================= */
  const FR = '"Fraunces",serif', WS = '"Work Sans",sans-serif';
  const restaurant = {
    nom: "Table du marché", pour: "Restaurant, café, épicerie",
    idee: "Chaleureux et appétissant : des bandes vertes penchées, une carte en onglets, les horaires bien visibles et la réservation à un clic.",
    theme: {
      polices: ["Fraunces", "Work Sans"],
      couleurs: [{ id: "c1", nom: "Crème", v: "#fbf5ea" }, { id: "c2", nom: "Brun", v: "#2a2118" }, { id: "c3", nom: "Moutarde", v: "#e3a72f" }, { id: "c4", nom: "Sapin", v: "#1f3b2d" }, { id: "c5", nom: "Tomate", v: "#d9442b" }],
      textes: [st("t1", "Grand titre", FR, 92, 48, "700", 1.0, { ls: -1 }), st("t2", "Titre", FR, 50, 34, "700", 1.1), st("t3", "Petit titre", FR, 26, 21, "600", 1.25, { ital: "italic" }),
        st("t4", "Chapô", WS, 22, 18, "400", 1.5), st("t5", "Paragraphe", WS, 17, 16, "400", 1.65)],
    },
    fond: col => ({ bg: col("c1") }),
    entete: col => ({ alias: "En-tête", partout: true, place: "haut", h: 92, hm: 70, c: { bg: col("c4") }, objets: [
      T("La Table du marché", "t3", G(44, -18, 360, { accy: "m", fs: 26 }), G(18, -15, 250, { accy: "m", fs: 20 }), { color: col("c1"), ital: "normal", gras: "700" }, "Nom"),
      E("menu", menu([["La carte", "carte.html"], ["Le lieu", "lieu.html"], ["Réserver", "reserver.html"]], col, { gap: 32 }), D(240, -12, 380, { accy: "m", fs: 16 }), D(12, -24, 48, { accy: "m", fs: 16 }), { color: col("c1"), font: WS, gras: "500" }, "Menu"),
      B("Réserver une table", "reserver.html", D(44, -24, 180, { accy: "m", h: 48, fs: 15 }), D(80, -20, 130, { accy: "m", h: 40, fs: 13 }), { bg: col("c3"), color: col("c2"), gras: "600", font: WS, rayon: 40 }, "Bouton"),
    ] }),
    pied: col => ({ alias: "Pied de page", partout: true, place: "bas", h: 300, hm: 520, c: { bg: col("c4") }, bords: { haut: { type: "penche", inc: 30 } }, objets: [
      T("La Table du marché", "t2", C(-520, 80, 420, { fs: 38 }), C(-165, 60, 330, { fs: 30 }), { color: col("c1") }, "Nom"),
      T("8 place du Marché, Ville<br>01 23 45 67 89", "t5", C(-520, 150, 360), C(-165, 120, 330), { color: col("c1", 80) }, "Adresse"),
      T("<b>Mardi – samedi</b><br>12 h – 14 h 30 · 19 h – 22 h 30<br><b>Dimanche</b> : marché et brunch, 10 h – 15 h", "t5", C(-60, 120, 360), C(-165, 220, 330), { color: col("c1", 80) }, "Horaires"),
      E("reseaux", { items: [{ r: "instagram", href: "https://www.instagram.com/" }, { r: "facebook", href: "https://www.facebook.com/" }, { r: "tel", href: "tel:+33123456789" }], taille: 44, gap: 10, fond: col("c3"), couleur: col("c2") }, C(380, 120, 160), C(-165, 380, 160), {}, "Réseaux"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Un grand bandeau penché, les trois plats du moment, les horaires et une citation de client.", sections: col => [
        { alias: "Bandeau", h: 780, hm: 900, c: { bg: col("c4") }, bords: { bas: { type: "penche", inc: -60 } }, mbords: { bas: { type: "penche", inc: -30 } }, objets: [
          T("Cuisine du marché · depuis 2019", "t3", C(-520, 120, 460), C(-165, 50, 330), { color: col("c3") }, "Accroche"),
          T("Ce qui pousse cette semaine, cuisiné ce soir.", "t1", C(-520, 160, 600, { fs: 74 }), C(-165, 100, 330), { color: col("c1") }, "Grand titre"),
          T("Une petite carte qui change chaque mardi, des producteurs à moins de cinquante kilomètres, et du pain qui sort du four à midi.", "t4", C(-520, 470, 460), C(-165, 330, 330), { color: col("c1", 85) }, "Texte"),
          B("Voir la carte", "carte.html", C(-520, 610, 200, { h: 56 }), C(-165, 480, 200, { h: 52 }), { bg: col("c3"), color: col("c2"), gras: "600", font: WS, rayon: 40 }, "Bouton"),
          B("Réserver", "reserver.html", C(-300, 610, 160, { h: 56 }), C(45, 480, 120, { h: 52 }), { color: col("c1"), gras: "600", font: WS, rayon: 40, bd: { e: 2, c: col("c1") } }, "Bouton"),
          I("table-1", C(90, 90, 480, { h: 520, rot: 3 }), C(-150, 570, 300, { h: 290, rot: 3 }), Object.assign({ rond: false }, an("grandit")), "Photo"),
          F(C(470, 470, 140, { h: 140, forme: "soleil", rot: 12 }), C(100, 520, 90, { h: 90, forme: "soleil" }), Object.assign({ bg: col("c5") }, { an: { b: { t: "tourne" } } }), "Étoile"),
          T("Fait<br>maison", "t3", C(480, 520, 120, { fs: 20 }), C(105, 548, 80, { fs: 14 }), { color: col("c1"), align: "center", rot: 12 }, "Étoile texte"),
        ] },
        { alias: "Plats du moment", h: 820, hm: 1500, objets: [
          T("En ce moment", "t3", C(-300, 110, 600), C(-165, 80, 330), { align: "center", color: col("c5") }, "Accroche"),
          T("Trois assiettes qu'on aime", "t2", C(-400, 150, 800), C(-165, 120, 330), { align: "center" }, "Titre"),
          E("blocs", { items: [{ img: P("table-2"), t: "Tomates anciennes", texte: "Burrata, huile verte, pain grillé. <b>14 €</b>" }, { img: P("table-3"), t: "Risotto d'épeautre", texte: "Courge rôtie, sauge, noisettes. <b>21 €</b>" }, { img: P("table-4"), t: "Tarte aux prunes", texte: "Crème crue, amandes torréfiées. <b>9 €</b>" }], cols: 3, colsm: 1, gap: 28, pad: 22, fond: "#ffffff", rayon: 18, ratio: "4/3", fit: "cover", tt: 24, tc: col("c4"), zoom: true }, C(-520, 280, 1040), C(-165, 220, 330), { color: col("c2"), font: WS }, "Plats"),
        ] },
        { alias: "Horaires", h: 460, hm: 640, c: { bg: col("c3") }, bords: { haut: { type: "vague", amp: 18, n: 5 }, bas: { type: "vague", amp: 18, n: 5 } }, objets: [
          T("On vous attend", "t2", C(-520, 120, 420), C(-165, 70, 330), {}, "Titre"),
          T("Midi et soir du mardi au samedi. Le dimanche, brunch et marché de producteurs sur la terrasse.", "t4", C(-520, 210, 420), C(-165, 140, 330), {}, "Texte"),
          E("tableau", { lignes: "Jour | Midi | Soir\nMardi – vendredi | 12 h – 14 h 30 | 19 h – 22 h 30\nSamedi | 12 h – 15 h | 19 h – 23 h\nDimanche | Brunch 10 h – 15 h | Fermé", traits: "h", px: 12, py: 12, bc: col("c2", 30) }, C(20, 110, 500), C(-165, 300, 330), { color: col("c2"), font: WS }, "Horaires"),
        ] },
        { alias: "Avis", h: 480, hm: 600, objets: [
          F(C(-60, 90, 120, { h: 80, forme: "bulle" }), C(-40, 50, 80, { h: 55, forme: "bulle" }), { bg: col("c5") }, "Bulle"),
          T("« Le genre d'endroit où l'on revient le mardi suivant, juste pour voir ce qui a changé. »", "t2", C(-430, 200, 860, { fs: 40 }), C(-165, 140, 330, { fs: 28 }), { align: "center", ital: "italic", gras: "500" }, "Citation"),
          T("Une cliente du quartier", "t5", C(-200, 380, 400), C(-165, 480, 330), { align: "center", color: col("c2", 70) }, "Source"),
        ] },
      ] },
      { f: "carte.html", nom: "La carte", idee: "La carte en onglets (entrées, plats, desserts, boissons) et une bande de formules.", sections: col => [
        { alias: "Titre", h: 440, hm: 420, c: { bg: col("c4") }, bords: { bas: { type: "penche", inc: 40 } }, objets: [
          T("La carte", "t1", C(-400, 130, 800), C(-165, 80, 330), { color: col("c1"), align: "center" }, "Grand titre"),
          T("Elle change chaque mardi, au gré du marché. Allergies : il suffit de le dire, on adapte.", "t4", C(-330, 260, 660), C(-165, 190, 330), { color: col("c1", 85), align: "center" }, "Texte"),
        ] },
        { alias: "Carte en onglets", h: 760, hm: 1000, objets: [
          E("onglets", { items: [{ t: "Entrées", texte: "<p><b>Tomates anciennes</b>, burrata, huile verte — 14 €</p><p><b>Velouté de céleri</b>, pommes, noisettes — 9 €</p><p><b>Terrine du moment</b>, pickles maison — 11 €</p>" }, { t: "Plats", texte: "<p><b>Risotto d'épeautre</b>, courge, sauge — 21 €</p><p><b>Poisson du jour</b>, fenouil, beurre blanc — 26 €</p><p><b>Volaille fermière</b>, jus corsé, purée fumée — 24 €</p>" }, { t: "Desserts", texte: "<p><b>Tarte aux prunes</b>, crème crue — 9 €</p><p><b>Mousse au chocolat</b>, sel fumé — 8 €</p><p><b>Fromages affinés</b> — 10 €</p>" }, { t: "Boissons", texte: "<p><b>Vins nature</b> au verre — dès 6 €</p><p><b>Jus de pomme</b> du verger voisin — 4 €</p><p><b>Café et thés</b> — dès 2,50 €</p>" }], gap: 10, px: 22, py: 12, rayon: 30, af: col("c4"), ac: col("c1"), tt: 17, cp: 30, ct: 19, tf: WS }, C(-400, 90, 800), C(-165, 50, 330), { color: col("c2"), font: WS }, "Carte"),
        ] },
        { alias: "Formules", h: 360, hm: 560, c: { bg: col("c5") }, bords: { haut: { type: "main", amp: 16, n: 8, graine: 5 }, bas: { type: "main", amp: 16, n: 8, graine: 9 } }, objets: [
          T("Formule midi : entrée + plat ou plat + dessert, <b>24 €</b>", "t2", C(-500, 120, 640, { fs: 38 }), C(-165, 80, 330, { fs: 28 }), { color: col("c1") }, "Formule"),
          B("Réserver pour ce midi", "reserver.html", C(240, 150, 260, { h: 58 }), C(-165, 380, 260, { h: 54 }), { bg: col("c1"), color: col("c5"), gras: "700", font: WS, rayon: 40 }, "Bouton"),
        ] },
      ] },
      { f: "lieu.html", nom: "Le lieu", idee: "L'histoire du lieu, une galerie en diaporama, les producteurs en accordéon.", sections: col => [
        { alias: "Histoire", h: 700, hm: 980, objets: [
          I("salle", C(-520, 100, 560, { h: 420, bords: { haut: { type: "penche", inc: 20 }, bas: { type: "penche", inc: -20 } } }), C(-165, 50, 330, { h: 250 }), an("versDroite"), "Photo de la salle"),
          T("Le lieu", "t3", C(90, 120, 430), C(-165, 340, 330), { color: col("c5") }, "Accroche"),
          T("Une ancienne quincaillerie, trente couverts", "t2", C(90, 160, 430), C(-165, 380, 330), {}, "Titre"),
          T("On a gardé le comptoir en chêne et les grandes vitrines. La cuisine est ouverte : on voit tout, on sent tout. L'été, la terrasse donne sur la place du marché.", "t5", C(90, 330, 430), C(-165, 540, 330), {}, "Texte"),
        ] },
        { alias: "Diaporama", h: 720, hm: 420, c: { bg: col("c4") }, objets: [
          E("galerie", { items: ["table-1", "table-2", "salle", "table-3", "table-4"].map(n => ({ src: P(n) })), mode: "diapo", effet: "fondu", auto: true, duree: 5, fit: "cover", fl: "fleche", pc: col("c3") }, C(-480, 80, 960, { h: 560 }), C(-165, 50, 330, { h: 300 }), {}, "Diaporama"),
        ] },
        { alias: "Producteurs", h: 660, hm: 880, objets: [
          T("Nos producteurs", "t2", C(-520, 100, 420), C(-165, 60, 330), {}, "Titre"),
          T("Tous à moins de cinquante kilomètres. On les connaît par leur prénom.", "t5", C(-520, 190, 380), C(-165, 130, 330), {}, "Texte"),
          E("accordeon", { items: [{ t: "Légumes · la ferme des Grands Prés", texte: "Maraîchage bio, livré deux fois par semaine.", ouvert: true }, { t: "Fromages · la fromagerie du Col", texte: "Lait cru, affinage en cave naturelle." }, { t: "Pain · le fournil de la Gare", texte: "Levain, farines anciennes, cuit au bois." }, { t: "Vins · trois vignerons voisins", texte: "Des vins nature, à découvrir au verre." }], signe: "plus", traits: true, px: 4, py: 18, tt: 20, bc: col("c2", 25), tf: FR }, C(-20, 100, 540), C(-165, 230, 330), { color: col("c2"), font: WS }, "Producteurs"),
        ] },
      ] },
      { f: "reserver.html", nom: "Réserver", idee: "Un formulaire de réservation (date, heure, couverts), le téléphone et la carte d'accès.", sections: col => [
        { alias: "Réservation", h: 980, hm: 1480, c: { bg: col("c4") }, bords: { bas: { type: "penche", inc: -40 } }, objets: [
          T("Réserver une table", "t1", C(-520, 110, 480, { fs: 72 }), C(-165, 60, 330), { color: col("c1") }, "Grand titre"),
          T("En ligne, ou par téléphone au <b>01 23 45 67 89</b> du mardi au samedi. Pour plus de huit personnes, appelez-nous.", "t4", C(-520, 300, 440), C(-165, 220, 330), { color: col("c1", 85) }, "Texte"),
          T("Une table se garde quinze minutes. Merci de prévenir si vous ne venez pas.", "t5", C(-520, 460, 440), C(-165, 400, 330), { color: col("c3") }, "Note"),
          E("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "Téléphone", type: "tel", req: true }, { l: "Date", type: "date", req: true }, { l: "Heure", type: "choix", req: true, opts: "12 h\n12 h 30\n13 h\n19 h\n19 h 30\n20 h\n20 h 30\n21 h" }, { l: "Couverts", type: "nombre", req: true }, { l: "Un mot pour la cuisine (allergies, occasion…)", type: "zone", rows: 3, large: true }], objet: "Réservation", bouton: "Demander la table", merci: "Merci ! On vous confirme par téléphone.", cols: 2, gap: 16, cf: col("c1"), cc: col("c2"), cr: 12, ce: 0, bf: col("c3"), bc: col("c2"), br: 40, lc: col("c1") }, C(20, 110, 520), C(-165, 500, 330), { color: col("c1"), font: WS }, "Formulaire"),
        ] },
        { alias: "Accès", h: 560, hm: 760, objets: [
          T("Venir", "t2", C(-520, 110, 360), C(-165, 60, 330), {}, "Titre"),
          T("8 place du Marché, Ville<br>Bus 4 et 12 : arrêt Marché<br>Vélos : arceaux devant la porte", "t5", C(-520, 200, 360), C(-165, 130, 330), {}, "Accès"),
          E("plan", { lat: 48.8566, lon: 2.3522, zoom: 16, titre: "Plan d'accès", lien: true }, C(-80, 100, 600, { h: 380 }), C(-165, 300, 330, { h: 300 }), {}, "Plan"),
        ] },
      ] },
    ],
  };

  /* =================================================================================================================
     3. Nuit électrique : festival, concert, soirée. Noir profond, deux néons, un bandeau qui défile, un compte à rebours.
     ================================================================================================================= */
  const AN = '"Anton",sans-serif', SG = '"Space Grotesk",sans-serif';
  const festival = {
    nom: "Nuit électrique", pour: "Festival, concert, événement",
    idee: "Une affiche qui bouge : lettres immenses, néons, bandeau défilant, compte à rebours jusqu'à l'ouverture, programme jour par jour.",
    theme: {
      polices: ["Anton", "Space Grotesk"],
      couleurs: [{ id: "c1", nom: "Nuit", v: "#09080d" }, { id: "c2", nom: "Blanc", v: "#f5f3ff" }, { id: "c3", nom: "Néon", v: "#c6ff00" }, { id: "c4", nom: "Violet nuit", v: "#1a0b2e" }, { id: "c5", nom: "Rose", v: "#ff2e88" }],
      textes: [st("t1", "Affiche", AN, 150, 68, "400", 0.92, { maj: "uppercase" }), st("t2", "Titre", AN, 64, 40, "400", 1.0, { maj: "uppercase", ls: 1 }), st("t3", "Étiquette", SG, 16, 13, "700", 1.3, { maj: "uppercase", ls: 3 }),
        st("t4", "Chapô", SG, 24, 18, "500", 1.4), st("t5", "Paragraphe", SG, 17, 16, "400", 1.6)],
    },
    fond: col => ({ bg: col("c1") }),
    entete: col => ({ alias: "En-tête", partout: true, place: "haut", h: 84, hm: 66, c: { bg: col("c1") }, objets: [
      T("NUIT/27", "t2", G(40, -22, 260, { accy: "m", fs: 38 }), G(16, -18, 200, { accy: "m", fs: 28 }), { color: col("c3") }, "Nom"),
      E("menu", menu([["Programme", "programme.html"], ["Infos", "infos.html"], ["Billets", "billetterie.html"]], col, { gap: 34 }), D(220, -12, 420, { accy: "m", fs: 15 }), D(12, -24, 48, { accy: "m", fs: 16 }), { color: col("c2"), font: SG, gras: "700", maj: "uppercase", ls: 2 }, "Menu"),
      B("Billets", "billetterie.html", D(40, -22, 150, { accy: "m", h: 44, fs: 15 }), D(76, -18, 100, { accy: "m", h: 36, fs: 13 }), { bg: col("c3"), color: col("c1"), gras: "700", font: SG, maj: "uppercase" }, "Bouton"),
    ] }),
    pied: col => ({ alias: "Pied de page", partout: true, place: "bas", h: 320, hm: 460, c: { bg: col("c4") }, bords: { haut: { type: "zigzag", amp: 16, n: 30 } }, objets: [
      T("NUIT/27", "t1", C(-520, 70, 640, { fs: 120 }), C(-165, 50, 330, { fs: 64 }), { color: col("c3") }, "Nom"),
      T("12 → 14 juin · Parc des Forges, Ville<br>Une organisation de l'association Nuits ouvertes", "t5", C(-520, 220, 520), C(-165, 140, 330), { color: col("c2", 75) }, "Mention"),
      E("reseaux", { items: [{ r: "instagram", href: "https://www.instagram.com/" }, { r: "tiktok", href: "https://www.tiktok.com/" }, { r: "youtube", href: "https://www.youtube.com/" }, { r: "mail", href: "mailto:contact@exemple.fr" }], taille: 48, gap: 10, fond: col("c5"), couleur: col("c1"), forme: "carre" }, C(300, 100, 230), C(-165, 260, 230), {}, "Réseaux"),
      T("Infolettre : une lettre par mois, rien d'autre.", "t3", C(300, 190, 240, { fs: 12 }), C(-165, 340, 330, { fs: 12 }), { color: col("c2", 70) }, "Infolettre"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Une affiche en lettres géantes, un bandeau qui défile, le compte à rebours, les têtes d'affiche.", sections: col => [
        { alias: "Affiche", h: 820, hm: 840, c: { bgi: P("nuit-1"), bgs: "cover", bgx: 50, bgy: 50 }, objets: [
          T("12 → 14 juin · Parc des Forges", "t3", C(-520, 110, 600), C(-165, 50, 330), { color: col("c3") }, "Dates"),
          T("Trois nuits<br>pour ne<br>pas dormir", "t1", C(-524, 150, 900), C(-165, 90, 330), an("monte", 0, { dur: 1 }), "Affiche"),
          T("Musiques électroniques, concerts, installations lumineuses. 40 artistes, 3 scènes, un lac.", "t4", C(-520, 610, 480), C(-165, 420, 330), {}, "Texte"),
          B("Prendre un billet", "billetterie.html", C(-520, 720, 240, { h: 58 }), C(-165, 560, 240, { h: 54 }), Object.assign({ bg: col("c3"), color: col("c1"), gras: "700", font: SG, maj: "uppercase" }, { an: { b: { t: "pulse" } } }), "Bouton"),
          F(C(300, 140, 220, { h: 220, forme: "eclat" }), C(70, 640, 110, { h: 110, forme: "eclat" }), Object.assign({ bg: col("c5") }, { an: { b: { t: "tourne" } } }), "Éclat"),
          T("40<br>artistes", "t2", C(340, 205, 140, { fs: 36 }), C(90, 668, 70, { fs: 18 }), { color: col("c1"), align: "center" }, "Éclat texte"),
        ] },
        { alias: "Bandeau défilant", h: 110, hm: 80, c: { bg: col("c3") }, objets: [
          E("defilant", { texte: "Trois nuits\nTrois scènes\nUn lac\nQuarante artistes\nEntrée libre avant 20 h", sep: "✺", vitesse: 70, gap: 40 }, G(0, -26, 1280, { accy: "m", fs: 40, wl: 1 }), G(0, -18, 390, { accy: "m", fs: 26 }), { color: col("c1"), font: AN, maj: "uppercase" }, "Défilant"),
        ] },
        { alias: "Compte à rebours", h: 520, hm: 620, objets: [
          T("Ouverture des portes dans", "t3", C(-300, 110, 600), C(-165, 70, 330), { align: "center", color: col("c5") }, "Étiquette"),
          E("rebours", { date: "2027-06-12T18:00:00", al: "c", gap: 18, gapm: 10, ct: 80, ctm: 40, cc: col("c3"), cf: AN, lc: col("c2", 70), lt: 14, sep: ":", fin: "texte", finTexte: "C'est parti !" }, C(-460, 170, 920), C(-165, 130, 330), { color: col("c2"), font: SG }, "Compte à rebours"),
          L({ pts: [[0, 60], [20, 30], [45, 70], [70, 25], [100, 55]], couleur: col("c5"), ep: 4, tremble: 2, graine: 3 }, C(-520, 380, 1040, { h: 80 }), C(-165, 420, 330, { h: 60 }), "Ligne tordue"),
        ] },
        { alias: "Têtes d'affiche", h: 900, hm: 1640, c: { bg: col("c4") }, bords: { haut: { type: "penche", inc: 50 }, bas: { type: "penche", inc: -50 } }, mbords: { haut: { type: "penche", inc: 24 }, bas: { type: "penche", inc: -24 } }, objets: [
          T("À l'affiche", "t2", C(-520, 120, 600), C(-165, 70, 330), { color: col("c3") }, "Titre"),
          E("blocs", { items: [{ img: P("nuit-2"), t: "Lunes Basses", texte: "Vendredi · grande scène · live électronique" }, { img: P("nuit-3"), t: "Orchestre Sodium", texte: "Samedi · scène du lac · fanfare techno" }, { img: P("nuit-4"), t: "Mira K.", texte: "Dimanche · le hangar · DJ set au lever du jour" }], cols: 3, colsm: 1, gap: 26, pad: 20, fond: col("c1"), rayon: 0, ratio: "4/5", fit: "cover", tt: 30, tc: col("c2"), zoom: true, bc: col("c5") }, C(-520, 240, 1040), C(-165, 160, 330), { color: col("c2", 80), font: SG }, "Artistes"),
        ] },
      ] },
      { f: "programme.html", nom: "Programme", idee: "Le programme jour par jour en accordéon, avec horaires et scènes.", sections: col => [
        { alias: "Titre", h: 480, hm: 420, c: { deg: { t: "lin", a: 160, s: [[col("c4"), 0], [col("c1"), 100]] } }, objets: [
          T("Programme", "t1", C(-524, 120, 1000), C(-165, 70, 330), { color: col("c2") }, "Affiche"),
          T("Horaires définitifs un mois avant. Les scènes ferment à 4 h, le hangar au lever du soleil.", "t4", C(-520, 320, 560), C(-165, 200, 330), { color: col("c2", 80) }, "Texte"),
        ] },
        { alias: "Jours", h: 620, hm: 900, objets: [
          E("accordeon", { items: [{ t: "Vendredi 12 juin", texte: "<p><b>19 h</b> · Ouverture · scène du lac</p><p><b>21 h</b> · Lunes Basses · grande scène</p><p><b>23 h 30</b> · Corps Céleste · le hangar</p>", ouvert: true }, { t: "Samedi 13 juin", texte: "<p><b>16 h</b> · Ateliers lumière · le parc</p><p><b>20 h</b> · Orchestre Sodium · scène du lac</p><p><b>1 h</b> · Nuit Blanche Collective · le hangar</p>" }, { t: "Dimanche 14 juin", texte: "<p><b>5 h</b> · Mira K. au lever du jour · le hangar</p><p><b>12 h</b> · Brunch sonore · scène du lac</p><p><b>17 h</b> · Clôture · grande scène</p>" }], signe: "plus", un: true, traits: true, px: 8, py: 26, tt: 40, tf: AN, sc: col("c3"), bc: col("c2", 25), ct: 18 }, C(-520, 80, 1040), C(-165, 50, 330), { color: col("c2"), font: SG }, "Programme"),
        ] },
      ] },
      { f: "infos.html", nom: "Infos pratiques", idee: "Venir, dormir, manger : trois blocs, une foire aux questions, la carte.", sections: col => [
        { alias: "Titre", h: 420, hm: 380, c: { bgi: P("nuit-5"), bgs: "cover" }, objets: [
          T("Infos pratiques", "t1", C(-524, 130, 1000, { fs: 120 }), C(-165, 80, 330, { fs: 56 }), {}, "Affiche"),
        ] },
        { alias: "Venir, dormir, manger", h: 440, hm: 1100, objets: [
          E("blocs", { items: [{ t: "Venir", texte: "Navettes gratuites depuis la gare toutes les 20 minutes, de 17 h à 5 h. Parking vélo surveillé." }, { t: "Dormir", texte: "Camping sur place avec le pass trois jours. Hôtels partenaires à prix doux." }, { t: "Manger", texte: "Quinze cuisines de rue, des options végétariennes partout, eau gratuite." }], cols: 3, colsm: 1, gap: 24, pad: 30, fond: "transparent", be: 2, bc: col("c3"), tt: 34, tc: col("c3"), tf: AN }, C(-520, 100, 1040), C(-165, 60, 330), { color: col("c2"), font: SG }, "Infos"),
        ] },
        { alias: "Questions", h: 700, hm: 920, c: { bg: col("c4") }, objets: [
          T("Questions fréquentes", "t2", C(-520, 100, 440), C(-165, 60, 330), {}, "Titre"),
          E("accordeon", { items: [{ t: "Les enfants peuvent-ils venir ?", texte: "Oui, gratuitement jusqu'à 12 ans, accompagnés. Casques prêtés à l'accueil." }, { t: "Peut-on sortir et revenir ?", texte: "Oui, avec le bracelet, autant de fois que vous voulez." }, { t: "Le site est-il accessible ?", texte: "Plateformes surélevées devant chaque scène, toilettes adaptées, accueil dédié." }, { t: "Remboursement ?", texte: "Jusqu'à quinze jours avant, sans justificatif." }], signe: "chevron", traits: true, py: 20, tt: 19, sc: col("c5"), bc: col("c2", 25) }, C(-20, 100, 540), C(-165, 140, 330), { color: col("c2"), font: SG }, "Questions"),
        ] },
      ] },
      { f: "billetterie.html", nom: "Billetterie", idee: "Les tarifs en trois cartes, une vraie mise en avant pour le pass, un formulaire d'inscription.", sections: col => [
        { alias: "Tarifs", h: 700, hm: 1600, objets: [
          T("Billets", "t1", C(-524, 100, 800), C(-165, 60, 330), { color: col("c3") }, "Affiche"),
          E("blocs", { items: [{ t: "Une nuit", texte: "<p style='font-size:48px;margin:.2em 0'><b>29 €</b></p>Accès à toutes les scènes un soir, jusqu'au matin.", bl: "Choisir", href: "#" }, { t: "Pass 3 nuits", texte: "<p style='font-size:48px;margin:.2em 0'><b>69 €</b></p>Les trois nuits, le camping et les navettes.", bl: "Choisir", href: "#" }, { t: "Tarif solidaire", texte: "<p style='font-size:48px;margin:.2em 0'><b>12 €</b></p>Étudiants, demandeurs d'emploi, sur simple déclaration.", bl: "Choisir", href: "#" }], cols: 3, colsm: 1, gap: 22, pad: 32, fond: col("c4"), rayon: 0, tt: 34, tc: col("c2"), tf: AN, bf: col("c3"), bco: col("c1"), br: 0, bal: "e" }, C(-520, 320, 1040), C(-165, 200, 330), { color: col("c2", 85), font: SG }, "Tarifs"),
          F(C(150, 280, 190, { h: 64, forme: "drapeau", rot: -6 }), C(30, 175, 140, { h: 46, forme: "drapeau", rot: -6 }), { bg: col("c5") }, "Fanion"),
          T("Le plus pris", "t3", C(160, 298, 170), C(40, 188, 120, { fs: 11 }), { color: col("c1"), align: "center", rot: -6 }, "Fanion texte"),
        ] },
        { alias: "Infolettre", h: 520, hm: 720, c: { bg: col("c5") }, bords: { haut: { type: "zigzag", amp: 14, n: 40 } }, objets: [
          T("Être prévenu de la prochaine vente", "t2", C(-520, 120, 520), C(-165, 70, 330), { color: col("c1") }, "Titre"),
          T("Les billets à prix doux partent en quelques heures. Laissez votre adresse, on vous écrit la veille.", "t4", C(-520, 300, 480), C(-165, 260, 330), { color: col("c1") }, "Texte"),
          E("formulaire", { champs: [{ l: "Prénom", type: "texte" }, { l: "E-mail", type: "email", req: true }, { l: "J'accepte de recevoir la lettre du festival", type: "coche", req: true }], objet: "Inscription à l'infolettre", bouton: "M'inscrire", merci: "C'est noté !", cols: 1, gap: 14, cf: col("c1"), cc: col("c2"), cr: 0, ce: 0, bf: col("c1"), bc: col("c3"), br: 0, lc: col("c1") }, C(80, 120, 440), C(-165, 420, 330), { color: col("c1"), font: SG }, "Formulaire"),
        ] },
      ] },
    ],
  };

  /* =================================================================================================================
     4. Studio Ligne : agence, indépendant·e, petite entreprise de services. Blanc net, bleu électrique, corail.
     ================================================================================================================= */
  const SY = '"Syne",sans-serif', DM = '"DM Sans",sans-serif';
  const studio = {
    nom: "Studio Ligne", pour: "Agence, indépendant, petite entreprise",
    idee: "Net et sûr de lui : une grille claire, des chiffres clés, des services en cartes, des projets qui grandissent au survol.",
    theme: {
      polices: ["Syne", "DM Sans"],
      couleurs: [{ id: "c1", nom: "Blanc", v: "#ffffff" }, { id: "c2", nom: "Noir", v: "#111116" }, { id: "c3", nom: "Bleu", v: "#1c2bd6" }, { id: "c4", nom: "Brume", v: "#eef0f6" }, { id: "c5", nom: "Corail", v: "#ff6b4a" }],
      textes: [st("t1", "Grand titre", SY, 68, 38, "700", 1.04, { ls: -1 }), st("t2", "Titre", SY, 38, 27, "700", 1.12), st("t3", "Petit titre", SY, 22, 19, "700", 1.25),
        st("t4", "Chapô", DM, 22, 18, "400", 1.5), st("t5", "Paragraphe", DM, 17, 16, "400", 1.65)],
    },
    fond: col => ({ bg: col("c1") }),
    entete: col => ({ alias: "En-tête", partout: true, place: "haut", h: 88, hm: 68, c: { bg: col("c1") }, objets: [
      T("studio<span style='color:var(--mep-c3,#1c2bd6)'>/</span>ligne", "t3", G(44, -16, 300, { accy: "m", fs: 26 }), G(18, -14, 220, { accy: "m", fs: 21 }), {}, "Nom"),
      E("menu", menu([["Services", "services.html"], ["Projets", "projets.html"], ["Contact", "contact.html"]], col, { gap: 8, px: 16, py: 8, rayon: 40, fa: col("c4") }), D(210, -20, 400, { accy: "m", fs: 16 }), D(12, -24, 48, { accy: "m", fs: 16 }), { color: col("c2"), font: DM, gras: "500" }, "Menu"),
      B("Parlons projet", "contact.html", D(44, -24, 170, { accy: "m", h: 48, fs: 15 }), D(76, -18, 120, { accy: "m", h: 36, fs: 13 }), { bg: col("c3"), color: col("c1"), gras: "600", font: DM, rayon: 40 }, "Bouton"),
    ] }),
    pied: col => ({ alias: "Pied de page", partout: true, place: "bas", h: 360, hm: 620, c: { bg: col("c2") }, objets: [
      T("Une idée ? <span style='color:var(--mep-c5,#ff6b4a)'>Écrivez-nous.</span>", "t2", C(-520, 80, 560, { fs: 54 }), C(-165, 60, 330, { fs: 34 }), { color: col("c1") }, "Appel"),
      B("bonjour@exemple.fr", "mailto:bonjour@exemple.fr", C(-520, 220, 260, { h: 54 }), C(-165, 220, 260, { h: 50 }), { color: col("c1"), bd: { e: 1.5, c: col("c1") }, rayon: 40, gras: "500", font: DM }, "Bouton"),
      E("menu", menu([["Services", "services.html"], ["Projets", "projets.html"], ["Contact", "contact.html"], ["Mentions légales", "#"]], col, { sens: "v", gapv: 10, burger: "", al: "g" }), C(200, 90, 200, { fs: 16 }), C(-165, 310, 200, { fs: 15 }), { color: col("c1", 80), font: DM }, "Menu du bas"),
      E("reseaux", { items: [{ r: "linkedin", href: "https://www.linkedin.com/" }, { r: "instagram", href: "https://www.instagram.com/" }], taille: 44, gap: 10, fond: col("c3"), couleur: col("c1") }, C(420, 90, 100), C(-165, 520, 100), {}, "Réseaux"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Une promesse en grand, des chiffres clés, trois services, un projet mis en avant.", sections: col => [
        { alias: "Promesse", h: 760, hm: 940, objets: [
          T("Design, sites et identités pour les structures qui ont quelque chose à dire.", "t1", C(-520, 110, 760), C(-165, 50, 330), an("monte"), "Grand titre"),
          T("Petit studio, grandes oreilles : on écoute, on dessine, on livre à l'heure.", "t4", C(-520, 470, 440), C(-165, 360, 330), an("fondu", 0.2), "Texte"),
          B("Voir les projets", "projets.html", C(-520, 590, 200, { h: 56 }), C(-165, 480, 200, { h: 52 }), { bg: col("c2"), color: col("c1"), gras: "600", font: DM, rayon: 40 }, "Bouton"),
          B("Nos services →", "services.html", C(-300, 598, 180, { h: 40 }), C(45, 486, 140, { h: 40 }), { color: col("c3"), gras: "600", font: DM, deco: "underline" }, "Lien"),
          I("volume-1", C(260, 420, 300, { h: 200 }), C(-165, 570, 330, { h: 220 }), Object.assign({ rond: false, rayon: 24 }, an("grandit", 0.3)), "Image"),
          F(C(420, 120, 120, { h: 120, forme: "ellipse" }), C(100, 820, 60, { h: 60, forme: "ellipse" }), Object.assign({ bg: col("c5") }, { an: { b: { t: "flotte" } } }), "Pastille"),
        ] },
        { alias: "Chiffres clés", h: 300, hm: 560, c: { bg: col("c3") }, objets: [
          T("12<br><span style='font-size:17px;font-family:DM Sans;font-weight:400'>années d'expérience</span>", "t1", C(-520, 70, 300, { fs: 64 }), C(-165, 40, 300, { fs: 48 }), { color: col("c1") }, "Chiffre"),
          T("140<br><span style='font-size:17px;font-family:DM Sans;font-weight:400'>projets livrés</span>", "t1", C(-160, 70, 300, { fs: 64 }), C(-165, 210, 300, { fs: 48 }), { color: col("c1") }, "Chiffre"),
          T("98 %<br><span style='font-size:17px;font-family:DM Sans;font-weight:400'>de clients qui reviennent</span>", "t1", C(200, 70, 320, { fs: 64 }), C(-165, 380, 300, { fs: 48 }), { color: col("c1") }, "Chiffre"),
        ] },
        { alias: "Services", h: 720, hm: 1360, objets: [
          T("Ce qu'on fait", "t2", C(-520, 100, 500), C(-165, 60, 330), {}, "Titre"),
          E("blocs", { items: [{ t: "Identité", texte: "Nom, logo, couleurs, typographies : un système qui tient sur une carte et sur un camion.", bl: "En savoir plus", href: "services.html" }, { t: "Sites web", texte: "Des sites rapides, faciles à mettre à jour, pensés pour être lus sur téléphone.", bl: "En savoir plus", href: "services.html" }, { t: "Édition", texte: "Rapports, catalogues, affiches : du fichier à l'imprimeur, on s'occupe de tout.", bl: "En savoir plus", href: "services.html" }], cols: 3, colsm: 1, gap: 20, pad: 32, fond: col("c4"), rayon: 24, tt: 28, tc: col("c2"), tf: SY, bf: "transparent", bco: col("c3"), bal: "g" }, C(-520, 210, 1040), C(-165, 140, 330), { color: col("c2", 80), font: DM }, "Services"),
        ] },
        { alias: "Projet mis en avant", h: 760, hm: 940, c: { bg: col("c4") }, objets: [
          I("volume-2", C(-520, 100, 560, { h: 560 }), C(-165, 50, 330, { h: 330 }), { rayon: 24 }, "Image"),
          T("Projet récent", "t3", C(110, 160, 400), C(-165, 420, 330), { color: col("c5") }, "Étiquette"),
          T("Une nouvelle identité pour une coopérative de quartier", "t2", C(110, 200, 410), C(-165, 460, 330), {}, "Titre"),
          T("Logo modulaire, signalétique, site et kit pour les réseaux. Livré en six semaines, prise en main par l'équipe en une après-midi.", "t5", C(110, 420, 400), C(-165, 640, 330), {}, "Texte"),
          B("Voir le projet", "projets.html", C(110, 570, 180, { h: 52 }), C(-165, 800, 180, { h: 50 }), { bg: col("c3"), color: col("c1"), gras: "600", font: DM, rayon: 40 }, "Bouton"),
        ] },
      ] },
      { f: "services.html", nom: "Services", idee: "Les services en détail, la méthode en quatre étapes, les tarifs indicatifs.", sections: col => [
        { alias: "Titre", h: 440, hm: 420, objets: [
          T("Services", "t1", C(-520, 110, 700), C(-165, 60, 330), {}, "Grand titre"),
          T("Trois métiers, une seule équipe. On peut tout faire, ou seulement une partie.", "t4", C(-520, 250, 520), C(-165, 160, 330), {}, "Texte"),
          I("volume-3", C(250, 70, 270, { h: 270 }), C(60, 290, 110, { h: 110 }), { rayon: 200 }, "Image"),
        ] },
        { alias: "Méthode", h: 620, hm: 1160, c: { bg: col("c2") }, objets: [
          T("Comment on travaille", "t2", C(-520, 90, 600), C(-165, 60, 330), { color: col("c1") }, "Titre"),
          E("blocs", { items: [{ t: "01 · Écouter", texte: "Un premier rendez-vous, gratuit, pour comprendre ce qui compte." }, { t: "02 · Proposer", texte: "Deux pistes visuelles, argumentées, sous dix jours." }, { t: "03 · Construire", texte: "On affine ensemble, par petites étapes, sans surprise." }, { t: "04 · Transmettre", texte: "Fichiers rangés, guide d'usage, et un appel trois mois après." }], cols: 4, colsm: 1, gap: 18, pad: 26, fond: "transparent", be: 1, bc: col("c1", 30), rayon: 18, tt: 22, tc: col("c5"), tf: SY }, C(-520, 200, 1040), C(-165, 140, 330), { color: col("c1", 80), font: DM }, "Étapes"),
        ] },
        { alias: "Tarifs", h: 640, hm: 860, objets: [
          T("Tarifs indicatifs", "t2", C(-520, 100, 500), C(-165, 60, 330), {}, "Titre"),
          E("tableau", { lignes: "Prestation | Délai | À partir de\nIdentité visuelle | 4 à 6 semaines | 3 500 €\nSite vitrine | 6 à 8 semaines | 4 800 €\nAffiche ou dépliant | 1 à 2 semaines | 900 €\nAccompagnement mensuel | — | 450 € / mois", traits: "h", px: 16, py: 16, bc: col("c2", 15), col1: true, raies: true, rf: col("c4") }, C(-520, 200, 1040), C(-165, 140, 330), { color: col("c2"), font: DM }, "Tableau"),
        ] },
      ] },
      { f: "projets.html", nom: "Projets", idee: "Les projets en mosaïque de cartes qui grandissent au survol, puis des avis de clients.", sections: col => [
        { alias: "Titre", h: 360, hm: 320, objets: [
          T("Projets", "t1", C(-520, 110, 700), C(-165, 60, 330), {}, "Grand titre"),
          T("Une sélection. On en montre plus de vive voix.", "t4", C(120, 150, 400), C(-165, 160, 330), {}, "Texte"),
        ] },
        { alias: "Cartes de projets", h: 1260, hm: 2080, objets: [
          E("blocs", { items: [{ img: P("volume-1"), t: "Coopérative du Pont", texte: "Identité et site" }, { img: P("volume-4"), t: "Théâtre des Halles", texte: "Saison, affiches et programme" }, { img: P("volume-5"), t: "Maison des sciences", texte: "Signalétique" }, { img: P("volume-3"), t: "Atelier Nord", texte: "Site et réservation en ligne" }], cols: 2, colsm: 1, gap: 30, pad: 18, fond: "transparent", rayon: 24, ratio: "4/3", fit: "cover", tt: 26, tc: col("c2"), tf: SY, zoom: true }, C(-520, 20, 1040), C(-165, 10, 330), { color: col("c2", 70), font: DM }, "Projets"),
        ] },
        { alias: "Avis", h: 520, hm: 760, c: { bg: col("c5") }, objets: [
          T("« Ils ont compris en une heure ce qu'on n'arrivait pas à dire depuis deux ans. »", "t2", C(-460, 120, 920, { fs: 42 }), C(-165, 70, 330, { fs: 28 }), { color: col("c2"), align: "center" }, "Citation"),
          T("Directrice d'une association culturelle", "t5", C(-250, 330, 500), C(-165, 420, 330), { align: "center" }, "Source"),
        ] },
      ] },
      { f: "contact.html", nom: "Contact", idee: "Un formulaire de devis (type de projet, budget, délai) et les coordonnées.", sections: col => [
        { alias: "Devis", h: 1000, hm: 1500, objets: [
          T("Parlons de votre projet", "t1", C(-520, 110, 440, { fs: 54 }), C(-165, 60, 330), {}, "Grand titre"),
          T("Quelques questions pour bien commencer. Réponse sous deux jours ouvrés, avec une première estimation.", "t4", C(-520, 300, 420), C(-165, 260, 330), {}, "Texte"),
          T("bonjour@exemple.fr<br>01 23 45 67 89<br>3 rue de l'Atelier, Ville", "t5", C(-520, 470, 420), C(-165, 420, 330), { color: col("c3"), gras: "600" }, "Coordonnées"),
          E("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "Structure", type: "texte" }, { l: "E-mail", type: "email", req: true }, { l: "Téléphone", type: "tel" }, { l: "Type de projet", type: "cases", opts: "Identité\nSite web\nÉdition\nAutre", large: true }, { l: "Budget", type: "radio", opts: "Moins de 2 000 €\n2 000 – 5 000 €\nPlus de 5 000 €", large: true }, { l: "Pour quand ?", type: "date" }, { l: "Votre projet en quelques lignes", type: "zone", rows: 5, req: true, large: true }], objet: "Demande de devis", bouton: "Envoyer la demande", cols: 2, gap: 16, cf: col("c4"), ce: 0, cr: 14, bf: col("c3"), bc: col("c1"), br: 40 }, C(-20, 110, 540), C(-165, 560, 330), { color: col("c2"), font: DM }, "Formulaire"),
        ] },
      ] },
    ],
  };

  /* =================================================================================================================
     5. Carnet commun : association, collectif, revue. Papier, rouge et bleu d'imprimerie, colonnes de journal.
     ================================================================================================================= */
  const PF = '"Playfair Display",serif', SS = '"Source Serif 4",serif', MO = '"IBM Plex Mono",monospace';
  const journal = {
    nom: "Carnet commun", pour: "Association, collectif, revue",
    idee: "Une une de journal : titres serrés, filets, deux encres d'imprimerie, des actualités en colonnes et un agenda clair.",
    theme: {
      polices: ["Playfair Display", "Source Serif 4", "IBM Plex Mono"],
      couleurs: [{ id: "c1", nom: "Papier", v: "#fbf7ef" }, { id: "c2", nom: "Encre", v: "#1b1a17" }, { id: "c3", nom: "Rouge", v: "#d6402b" }, { id: "c4", nom: "Bleu", v: "#1d4e89" }, { id: "c5", nom: "Jaune", v: "#e8b23a" }],
      textes: [st("t1", "Une", PF, 88, 46, "900", 1.0, { ls: -1 }), st("t2", "Titre", PF, 44, 30, "800", 1.1), st("t3", "Rubrique", MO, 14, 12, "500", 1.4, { maj: "uppercase", ls: 2 }),
        st("t4", "Chapô", SS, 24, 19, "400", 1.45, { ital: "italic" }), st("t5", "Paragraphe", SS, 18, 17, "400", 1.65)],
    },
    fond: col => ({ bg: col("c1") }),
    entete: col => ({ alias: "En-tête", partout: true, place: "haut", h: 170, hm: 120, c: { bg: col("c1") }, objets: [
      T("Le Carnet commun", "t1", C(-400, 30, 800, { fs: 64 }), C(-165, 18, 330, { fs: 34 }), { align: "center" }, "Nom"),
      T("Association de quartier · lettre ouverte depuis 2012", "t3", C(-300, 108, 600, { fs: 12 }), C(-165, 66, 260, { fs: 10 }), { align: "center", color: col("c3") }, "Devise"),
      L({ pts: [[0, 50], [100, 50]], couleur: col("c2"), ep: 2 }, C(-620, 134, 1240, { h: 10 }), C(-180, 92, 360, { h: 8 }), "Filet"),
      E("menu", menu([["Accueil", "index.html"], ["Actualités", "actualites.html"], ["Agenda", "agenda.html"], ["Nous rejoindre", "nous-rejoindre.html"]], col, { gap: 40, al: "c", burger: "m" }), C(-320, 138, 640, { fs: 14 }), D(10, -26, 44, { accy: "b", fs: 14 }), { color: col("c2"), font: MO, maj: "uppercase", ls: 2 }, "Menu"),
    ] }),
    pied: col => ({ alias: "Pied de page", partout: true, place: "bas", h: 280, hm: 440, c: { bg: col("c2") }, objets: [
      T("Le Carnet commun", "t2", C(-520, 70, 420), C(-165, 50, 330), { color: col("c1") }, "Nom"),
      T("Maison des associations, 4 rue du Four, Ville<br>Permanence le mercredi de 17 h à 19 h", "t5", C(-520, 140, 460, { fs: 16 }), C(-165, 110, 330, { fs: 15 }), { color: col("c1", 75) }, "Adresse"),
      B("Faire un don", "nous-rejoindre.html", C(260, 80, 200, { h: 52 }), C(-165, 250, 200, { h: 50 }), { bg: col("c3"), color: col("c1"), gras: "700", font: MO, maj: "uppercase" }, "Bouton"),
      E("reseaux", { items: [{ r: "facebook", href: "https://www.facebook.com/" }, { r: "instagram", href: "https://www.instagram.com/" }, { r: "mail", href: "mailto:contact@exemple.org" }], taille: 40, gap: 8, fond: col("c3"), couleur: col("c1"), forme: "carre" }, C(260, 160, 150), C(-165, 330, 150), {}, "Réseaux"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Une à la manière d'un journal : grand titre, chapô, trois articles en colonnes, un appel à bénévoles.", sections: col => [
        { alias: "La une", h: 760, hm: 1120, objets: [
          T("Ce mois-ci", "t3", C(-520, 60, 300), C(-165, 40, 330), { color: col("c3") }, "Rubrique"),
          T("Le jardin partagé ouvre une deuxième parcelle, et cherche des mains vertes.", "t1", C(-520, 90, 600, { fs: 58 }), C(-165, 70, 330), an("fondu"), "Une"),
          T("Après deux ans de démarches, la mairie nous confie le terrain de la rue des Écoles. Première journée de plantation le samedi 18, ouverte à toutes et tous.", "t4", C(-520, 400, 600), C(-165, 420, 330), {}, "Chapô"),
          I("trame-1", C(140, 90, 380, { h: 253 }), C(-165, 640, 330, { h: 220 }), {}, "Image"),
          T("Le jardin en dessin, par un membre de l'atelier de gravure.", "t5", C(140, 356, 380, { fs: 14 }), C(-165, 870, 330, { fs: 14 }), { ital: "italic", color: col("c2", 70) }, "Légende"),
          B("Lire l'article", "actualites.html", C(-520, 580, 190, { h: 50 }), C(-165, 960, 190, { h: 50 }), { color: col("c1"), bg: col("c2"), gras: "600", font: MO, maj: "uppercase" }, "Bouton"),
          L({ pts: [[50, 0], [50, 100]], couleur: col("c2"), ep: 1 }, C(110, 90, 10, { h: 560 }), C(-200, 0, 4, { h: 4 }), "Filet vertical"),
          T("Brève · La bibliothèque de rue a fêté son millième livre prêté. Merci à toutes les lectrices et tous les lecteurs.", "t5", C(140, 420, 380, { fs: 16 }), C(-165, 1040, 330, { fs: 15 }), {}, "Brève"),
        ] },
        { alias: "Articles", h: 720, hm: 1420, c: { bg: col("c1") }, objets: [
          L({ pts: [[0, 50], [100, 50]], couleur: col("c2"), ep: 2 }, C(-520, 40, 1040, { h: 10 }), C(-165, 20, 330, { h: 8 }), "Filet"),
          T("Actualités", "t3", C(-520, 70, 300), C(-165, 50, 330), {}, "Rubrique"),
          E("blocs", { items: [{ img: P("trame-2"), t: "Repair café : 42 objets sauvés", texte: "Grille-pain, vélos, radios : bilan d'une matinée bien remplie.", bl: "Lire", href: "actualites.html" }, { img: P("trame-3"), t: "Une fresque pour l'école", texte: "Les enfants du quartier ont choisi les couleurs. Inauguration en mai.", bl: "Lire", href: "actualites.html" }, { img: P("trame-4"), t: "Assemblée générale", texte: "Compte rendu, nouveau bureau et projets pour l'année.", bl: "Lire", href: "actualites.html" }], cols: 3, colsm: 1, gap: 28, pad: 0, fond: "transparent", ratio: "3/2", fit: "cover", tt: 24, tc: col("c2"), tf: PF, bf: "transparent", bco: col("c3"), bal: "g" }, C(-520, 120, 1040), C(-165, 90, 330), { color: col("c2", 80), font: SS }, "Articles"),
        ] },
        { alias: "Appel", h: 440, hm: 600, c: { bg: col("c4") }, bords: { haut: { type: "main", amp: 12, n: 14, graine: 3 } }, objets: [
          T("On a besoin de vous", "t2", C(-520, 110, 520, { fs: 56 }), C(-165, 70, 330), { color: col("c1") }, "Titre"),
          T("Deux heures par mois suffisent. Jardin, bibliothèque, repair café, fête de quartier : il y a forcément une place qui vous ressemble.", "t4", C(-520, 220, 520), C(-165, 200, 330), { color: col("c1", 85) }, "Texte"),
          B("Devenir bénévole", "nous-rejoindre.html", C(240, 170, 240, { h: 60 }), C(-165, 470, 240, { h: 56 }), { bg: col("c5"), color: col("c2"), gras: "700", font: MO, maj: "uppercase", rot: -2 }, "Bouton"),
        ] },
      ] },
      { f: "actualites.html", nom: "Actualités", idee: "Les articles en liste, avec rubrique, date, résumé et image en trame.", sections: col => [
        { alias: "Titre", h: 340, hm: 300, objets: [
          T("Actualités", "t1", C(-520, 90, 700), C(-165, 50, 330), {}, "Une"),
          T("Tout ce qui se passe, se construit et se discute dans le quartier.", "t4", C(-520, 220, 600), C(-165, 140, 330), {}, "Chapô"),
        ] },
        { alias: "Liste d'articles", h: 1560, hm: 1100, objets: [
          E("blocs", { items: [["trame-2", "Vie de quartier · 12 mars", "Repair café : 42 objets sauvés"], ["trame-3", "Enfance · 2 mars", "Une fresque pour l'école"], ["trame-4", "Association · 20 février", "Assemblée générale : le compte rendu"], ["trame-5", "Jardin · 8 février", "Les semis sont lancés"]].map(([i, r, t]) => ({ img: P(i), t, texte: `<p style="font-family:IBM Plex Mono;font-size:12px;text-transform:uppercase;letter-spacing:2px;color:var(--mep-c3,#d6402b)">${r}</p>Un résumé de deux ou trois lignes, qui donne envie de lire la suite sans tout dévoiler.`, bl: "Lire la suite", href: "#" })), cols: 1, colsm: 1, gap: 34, pad: 0, img: "g", il: 36, fond: "transparent", ratio: "3/2", fit: "cover", tt: 30, tc: col("c2"), tf: PF, bf: "transparent", bco: col("c3"), bal: "g" }, C(-520, 20, 1040), C(-165, 10, 330), { color: col("c2", 80), font: SS }, "Articles"),
        ] },
      ] },
      { f: "agenda.html", nom: "Agenda", idee: "Les rendez-vous du mois dans un tableau lisible, et les rendez-vous réguliers.", sections: col => [
        { alias: "Titre", h: 340, hm: 300, c: { bg: col("c5") }, objets: [
          T("Agenda", "t1", C(-520, 90, 700), C(-165, 50, 330), {}, "Une"),
          T("Tous les rendez-vous sont gratuits et ouverts, sauf mention contraire.", "t4", C(-520, 220, 600), C(-165, 140, 330), {}, "Chapô"),
        ] },
        { alias: "Rendez-vous du mois", h: 700, hm: 900, objets: [
          E("tableau", { lignes: "Date | Rendez-vous | Lieu\nSam. 18 | Journée de plantation | Jardin, rue des Écoles\nMer. 22 | Permanence et café | Maison des associations\nSam. 25 | Repair café | Salle polyvalente\nVen. 31 | Lecture à voix haute | Bibliothèque de rue", traits: "h", px: 14, py: 18, bc: col("c2", 30), tf: MO, tc: col("c3") }, C(-520, 80, 1040), C(-165, 50, 330), { color: col("c2"), font: SS, fs: 18 }, "Agenda"),
        ] },
        { alias: "Réguliers", h: 520, hm: 660, c: { bg: col("c2") }, objets: [
          T("Chaque semaine", "t2", C(-520, 90, 500), C(-165, 60, 330), { color: col("c1") }, "Titre"),
          E("blocs", { items: [{ t: "Mercredi", texte: "Permanence 17 h – 19 h" }, { t: "Samedi", texte: "Jardin ouvert 10 h – 13 h" }, { t: "Dimanche", texte: "Bibliothèque de rue, l'après-midi" }], cols: 3, colsm: 1, gap: 20, pad: 26, fond: "transparent", be: 1, bc: col("c1", 40), tt: 26, tc: col("c5"), tf: PF }, C(-520, 200, 1040), C(-165, 140, 330), { color: col("c1", 85), font: SS }, "Réguliers"),
        ] },
      ] },
      { f: "nous-rejoindre.html", nom: "Nous rejoindre", idee: "Adhérer ou devenir bénévole : les manières d'aider, un formulaire d'inscription.", sections: col => [
        { alias: "Pourquoi", h: 640, hm: 900, objets: [
          T("Nous rejoindre", "t1", C(-520, 90, 640, { fs: 76 }), C(-165, 50, 330), {}, "Une"),
          T("Adhérer, c'est 10 € par an (ou ce que vous pouvez). C'est surtout une voix de plus pour décider ensemble.", "t4", C(-520, 220, 520), C(-165, 160, 330), {}, "Chapô"),
          I("trame-6", C(120, 110, 400, { h: 400, rot: 2 }), C(-150, 400, 300, { h: 300, rot: 2 }), {}, "Image"),
          F(C(60, 440, 160, { h: 160, forme: "etoile" }), C(80, 640, 90, { h: 90, forme: "etoile" }), Object.assign({ bg: col("c3") }, { an: { b: { t: "balance" } } }), "Étoile"),
        ] },
        { alias: "Inscription", h: 900, hm: 1300, c: { bg: col("c4") }, bords: { haut: { type: "penche", inc: 30 } }, objets: [
          T("Je m'inscris", "t2", C(-520, 120, 400), C(-165, 70, 330), { color: col("c1") }, "Titre"),
          T("On vous recontacte pour un café de bienvenue. Aucune compétence requise, juste l'envie.", "t5", C(-520, 210, 380), C(-165, 140, 330), { color: col("c1", 85) }, "Texte"),
          E("formulaire", { champs: [{ l: "Prénom et nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Téléphone", type: "tel" }, { l: "Je souhaite", type: "radio", opts: "Adhérer\nDevenir bénévole\nLes deux", req: true }, { l: "Ce qui m'intéresse", type: "cases", opts: "Jardin\nBibliothèque\nRepair café\nFête de quartier\nCommunication" }, { l: "Un mot", type: "zone", rows: 3 }], objet: "Adhésion ou bénévolat", bouton: "Envoyer", merci: "Bienvenue ! On vous écrit très vite.", cols: 1, gap: 14, cf: col("c1"), cc: col("c2"), ce: 0, cr: 0, bf: col("c5"), bc: col("c2"), br: 0, lc: col("c1") }, C(-20, 120, 540), C(-165, 260, 330), { color: col("c1"), font: SS }, "Formulaire"),
        ] },
      ] },
    ],
  };

  /* =================================================================================================================
     6. Onde : musicien·ne, groupe, label. Bleu nuit, menthe et pêche, du grain, des sons et des dates.
     ================================================================================================================= */
  const UB = '"Unbounded",sans-serif', MR = '"Manrope",sans-serif';
  const musique = {
    nom: "Onde", pour: "Musicien, groupe, label",
    idee: "Nocturne et doux : un fond qui a du grain, le dernier disque en grand, des extraits à écouter, les concerts à venir.",
    theme: {
      polices: ["Unbounded", "Manrope"],
      couleurs: [{ id: "c1", nom: "Nuit", v: "#0c1022" }, { id: "c2", nom: "Lune", v: "#eef1ff" }, { id: "c3", nom: "Menthe", v: "#7cf2d4" }, { id: "c4", nom: "Bleu profond", v: "#1d2550" }, { id: "c5", nom: "Pêche", v: "#ffb86b" }],
      textes: [st("t1", "Grand titre", UB, 84, 42, "700", 1.0, { ls: -2 }), st("t2", "Titre", UB, 42, 28, "600", 1.1, { ls: -1 }), st("t3", "Étiquette", MR, 14, 12, "700", 1.3, { maj: "uppercase", ls: 3 }),
        st("t4", "Chapô", MR, 22, 18, "400", 1.5), st("t5", "Paragraphe", MR, 17, 16, "400", 1.65)],
    },
    fond: col => ({ bg: col("c1") }),
    entete: col => ({ alias: "En-tête", partout: true, place: "haut", h: 90, hm: 70, c: { bg: col("c1", 85), tex: [{ t: "flou", f: 10 }] }, d: { colle: true }, objets: [
      T("léa&nbsp;ondine", "t2", G(44, -16, 300, { accy: "m", fs: 26 }), G(18, -14, 220, { accy: "m", fs: 20 }), { color: col("c3") }, "Nom"),
      E("menu", menu([["Musique", "musique.html"], ["Concerts", "concerts.html"], ["Contact", "contact.html"]], col, { gap: 34 }), D(44, -12, 420, { accy: "m", fs: 15 }), D(12, -24, 48, { accy: "m", fs: 16 }), { color: col("c2"), font: MR, gras: "600", maj: "uppercase", ls: 2 }, "Menu"),
    ] }),
    pied: col => ({ alias: "Pied de page", partout: true, place: "bas", h: 260, hm: 420, c: { bg: col("c4") }, bords: { haut: { type: "vague", amp: 22, n: 3 } }, objets: [
      T("léa ondine", "t1", C(-520, 70, 560, { fs: 64 }), C(-165, 60, 330, { fs: 40 }), { color: col("c3") }, "Nom"),
      T("Booking et presse : contact@exemple.fr", "t5", C(-520, 170, 460), C(-165, 140, 330), { color: col("c2", 75) }, "Contact"),
      E("reseaux", { items: [{ r: "spotify", href: "https://open.spotify.com/" }, { r: "bandcamp", href: "https://bandcamp.com/" }, { r: "instagram", href: "https://www.instagram.com/" }, { r: "youtube", href: "https://www.youtube.com/" }], taille: 46, gap: 10, fond: col("c3"), couleur: col("c1") }, C(300, 90, 220), C(-165, 230, 220), {}, "Réseaux"),
    ] }),
    pages: [
      { f: "index.html", nom: "Accueil", idee: "Le nouveau disque en grand sur un fond qui ondule, un extrait à écouter, les prochaines dates.", sections: col => [
        { alias: "Nouveau disque", h: 820, hm: 1060, c: { bgi: P("onde-1"), voile: col("c1", 55), tex: [{ t: "grain", f: 30 }] }, objets: [
          T("Nouvel album · sortie le 3 avril", "t3", C(-520, 130, 500), C(-165, 50, 330), { color: col("c5") }, "Étiquette"),
          T("Marées<br>lentes", "t1", C(-524, 170, 600, { fs: 128 }), C(-165, 90, 330, { fs: 64 }), an("flou", 0, { dur: 1.2 }), "Grand titre"),
          T("Neuf chansons enregistrées la nuit, au bord de l'eau. Des synthés anciens, une voix, et le bruit du vent laissé dans les micros.", "t4", C(-520, 470, 460), C(-165, 260, 330), {}, "Texte"),
          B("Écouter", "musique.html", C(-520, 630, 170, { h: 56 }), C(-165, 420, 170, { h: 52 }), { bg: col("c3"), color: col("c1"), gras: "700", font: MR, rayon: 40 }, "Bouton"),
          B("Les concerts →", "concerts.html", C(-330, 638, 180, { h: 40 }), C(20, 426, 150, { h: 40 }), { color: col("c2"), gras: "600", font: MR, deco: "underline" }, "Lien"),
          I("disque-1", C(110, 130, 440, { h: 440 }), C(-150, 520, 300, { h: 300 }), Object.assign({ rond: true }, { an: { b: { t: "tourne", dur: 30 } } }), "Pochette"),
        ] },
        { alias: "Bandeau défilant", h: 90, hm: 70, c: { bg: col("c5") }, objets: [
          E("defilant", { texte: "Marées lentes\nEn tournée au printemps\nNouveau clip en ligne", sep: "◐", vitesse: 50, gap: 36 }, G(0, -20, 1280, { accy: "m", fs: 28 }), G(0, -14, 390, { accy: "m", fs: 18 }), { color: col("c1"), font: UB }, "Défilant"),
        ] },
        { alias: "Prochaines dates", h: 640, hm: 900, objets: [
          T("Prochaines dates", "t2", C(-520, 100, 500), C(-165, 60, 330), {}, "Titre"),
          E("tableau", { lignes: "Date | Ville | Salle\n12 avril | Ville A | Le Club des Docks\n19 avril | Ville B | La Coupole\n3 mai | Ville C | Festival des Rives\n17 mai | Ville D | Le Petit Théâtre", traits: "h", px: 10, py: 20, bc: col("c2", 20), col1: true }, C(-520, 200, 760), C(-165, 140, 330), { color: col("c2"), font: MR, fs: 19 }, "Dates"),
          B("Toutes les dates", "concerts.html", C(300, 210, 220, { h: 54 }), C(-165, 640, 220, { h: 52 }), { color: col("c3"), bd: { e: 2, c: col("c3") }, gras: "700", font: MR, rayon: 40 }, "Bouton"),
        ] },
      ] },
      { f: "musique.html", nom: "Musique", idee: "La discographie en cartes, un clip à regarder, les plateformes d'écoute.", sections: col => [
        { alias: "Titre", h: 440, hm: 400, c: { bgi: P("onde-2"), voile: col("c1", 55) }, objets: [
          T("Musique", "t1", C(-520, 130, 700), C(-165, 70, 330), {}, "Grand titre"),
          T("Trois disques, des remix, des chansons qui traînent.", "t4", C(-520, 260, 500), C(-165, 180, 330), {}, "Texte"),
        ] },
        { alias: "Discographie", h: 760, hm: 1500, objets: [
          E("blocs", { items: [{ img: P("disque-1"), t: "Marées lentes", texte: "Album · 2027", bl: "Écouter", href: "#" }, { img: P("disque-2"), t: "Phosphore", texte: "EP · 2025", bl: "Écouter", href: "#" }, { img: P("onde-3"), t: "Premières vagues", texte: "Album · 2023", bl: "Écouter", href: "#" }], cols: 3, colsm: 1, gap: 30, pad: 18, fond: col("c4"), rayon: 22, ratio: "1/1", fit: "cover", tt: 24, tc: col("c2"), tf: UB, zoom: true, bf: col("c3"), bco: col("c1"), br: 40 }, C(-520, 80, 1040), C(-165, 50, 330), { color: col("c2", 75), font: MR }, "Disques"),
        ] },
        { alias: "Clip", h: 640, hm: 640, c: { bg: col("c4") }, objets: [
          I("onde-3", C(-520, 90, 620, { h: 413 }), C(-165, 50, 330, { h: 220 }), { rayon: 22 }, "Image du clip"),
          T("Le clip", "t3", C(160, 130, 360), C(-165, 300, 330), { color: col("c5") }, "Étiquette"),
          T("« Marées lentes », tourné en une nuit", "t2", C(160, 170, 360), C(-165, 340, 330), {}, "Titre"),
          T("Tourné au bord du lac, entre minuit et l'aube, avec une seule lampe et beaucoup de patience.", "t5", C(160, 330, 360), C(-165, 450, 330), { color: col("c2", 70) }, "Texte"),
          B("Voir sur YouTube", "https://www.youtube.com/", C(160, 440, 220, { h: 54 }), C(-165, 560, 220, { h: 50 }), { bg: col("c5"), color: col("c1"), gras: "700", font: MR, rayon: 40 }, "Bouton"),
        ] },
      ] },
      { f: "concerts.html", nom: "Concerts", idee: "Les dates à venir en accordéon par mois, un compte à rebours et l'espace programmateurs.", sections: col => [
        { alias: "Titre", h: 420, hm: 380, objets: [
          T("Concerts", "t1", C(-520, 120, 700), C(-165, 70, 330), {}, "Grand titre"),
          T("Prochain concert dans", "t3", C(140, 150, 380), C(-165, 180, 330), { color: col("c5") }, "Étiquette"),
          E("rebours", { date: "2027-04-12T20:30:00", al: "g", gap: 14, ct: 44, ctm: 30, cc: col("c3"), cf: UB, lc: col("c2", 70), lt: 12, u: { s: false } }, C(140, 190, 380), C(-165, 220, 330), { color: col("c2"), font: MR }, "Compte à rebours"),
        ] },
        { alias: "Dates", h: 720, hm: 960, c: { bg: col("c4") }, bords: { haut: { type: "vague", amp: 20, n: 4 }, bas: { type: "vague", amp: 20, n: 4 } }, objets: [
          E("accordeon", { items: [{ t: "Avril", texte: "<p><b>12</b> · Ville A · Le Club des Docks · <a href='#'>billets</a></p><p><b>19</b> · Ville B · La Coupole · <a href='#'>billets</a></p>", ouvert: true }, { t: "Mai", texte: "<p><b>3</b> · Ville C · Festival des Rives</p><p><b>17</b> · Ville D · Le Petit Théâtre · complet</p>" }, { t: "Juin", texte: "<p><b>6</b> · Ville E · Nuits d'été</p><p><b>21</b> · Fête de la musique · scène ouverte</p>" }], signe: "chevron", traits: true, px: 6, py: 22, tt: 30, tf: UB, sc: col("c3"), bc: col("c2", 20) }, C(-520, 100, 1040), C(-165, 80, 330), { color: col("c2"), font: MR }, "Dates"),
        ] },
        { alias: "Programmateurs", h: 440, hm: 600, objets: [
          T("Programmer un concert", "t2", C(-520, 110, 520), C(-165, 60, 330), {}, "Titre"),
          T("Formules solo ou trio, fiche technique et dossier de presse sur demande.", "t4", C(-520, 220, 480), C(-165, 180, 330), {}, "Texte"),
          B("Écrire au booking", "contact.html", C(240, 160, 240, { h: 58 }), C(-165, 380, 240, { h: 54 }), { bg: col("c5"), color: col("c1"), gras: "700", font: MR, rayon: 40 }, "Bouton"),
        ] },
      ] },
      { f: "contact.html", nom: "Contact", idee: "Booking, presse ou simple mot : un formulaire qui oriente, et les réseaux.", sections: col => [
        { alias: "Contact", h: 880, hm: 1300, c: { bgi: P("onde-3"), voile: col("c1", 60), tex: [{ t: "grain", f: 25 }] }, objets: [
          T("Contact", "t1", C(-520, 120, 500), C(-165, 60, 330), {}, "Grand titre"),
          T("Booking, presse, synchro, ou juste un mot après un concert : tout arrive ici.", "t4", C(-520, 250, 420), C(-165, 160, 330), {}, "Texte"),
          E("reseaux", { items: [{ r: "spotify", href: "https://open.spotify.com/" }, { r: "bandcamp", href: "https://bandcamp.com/" }, { r: "instagram", href: "https://www.instagram.com/" }], taille: 52, gap: 12, fond: col("c3"), couleur: col("c1"), aff: "nom" }, C(-520, 400, 420), C(-165, 300, 330), {}, "Réseaux"),
          E("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "C'est pour", type: "choix", opts: "Un concert\nLa presse\nUne synchro\nAutre chose" }, { l: "Message", type: "zone", rows: 5, req: true }], objet: "Message depuis le site", bouton: "Envoyer", cols: 1, gap: 14, cf: col("c1", 70), cc: col("c2"), ce: 1, cb: col("c3", 50), cr: 14, bf: col("c3"), bc: col("c1"), br: 40, lc: col("c2") }, C(40, 120, 480), C(-165, 460, 330), { color: col("c2"), font: MR }, "Formulaire"),
        ] },
      ] },
    ],
  };

  /* =================================================================================================================
     Pages spéciales : elles ne font partie d'aucun site, et prennent les couleurs et les styles de celui où on les pose.
     ================================================================================================================= */
  const speciales = {
    nom: "Pages spéciales", pour: "Tous les sites", special: true,
    idee: "Des pages qu'on oublie souvent : en construction, merci après un formulaire, mentions légales à remplir, page introuvable.",
    theme: portfolio.theme,
    fond: col => ({ bg: col("c1") }),
    pages: [
      { f: "index.html", nom: "En construction", idee: "Le site arrive bientôt : un mot, un compte à rebours, une adresse pour être prévenu.", sections: col => [
        { alias: "En construction", h: 900, hm: 900, objets: [
          F(C(-150, 120, 300, { h: 300, forme: "ellipse" }), C(-100, 60, 200, { h: 200, forme: "ellipse" }), Object.assign({ bg: col("c3") }, { an: { b: { t: "pulse" } } }), "Disque"),
          T("Bientôt", "t3", C(-200, 240, 400), C(-165, 140, 330), { align: "center", color: col("c1") }, "Étiquette"),
          T("Le site se prépare", "t1", C(-500, 460, 1000), C(-165, 300, 330), { align: "center" }, "Titre"),
          T("Encore un peu de patience : on peaufine les derniers détails. En attendant, laissez votre adresse et on vous prévient.", "t4", C(-330, 600, 660), C(-165, 460, 330), { align: "center" }, "Texte"),
          E("formulaire", { champs: [{ l: "E-mail", type: "email", req: true, ph: "votre@adresse.fr" }], objet: "Me prévenir de l'ouverture", bouton: "Me prévenir", merci: "Merci, à très vite !", cols: 1, gap: 10, bal: "e" }, C(-200, 740, 400), C(-165, 640, 330), { color: col("c2") }, "Formulaire"),
        ] },
      ] },
      { f: "merci.html", nom: "Merci", idee: "La page où arrive un visiteur après un formulaire : merci, la suite, et un retour à l'accueil.", sections: col => [
        { alias: "Merci", h: 720, hm: 760, objets: [
          F(C(-60, 130, 120, { h: 120, forme: "etoile4" }), C(-45, 70, 90, { h: 90, forme: "etoile4" }), Object.assign({ bg: col("c3") }, an("grandit", 0, { ease: "elastique" })), "Étoile"),
          T("Merci !", "t1", C(-500, 300, 1000), C(-165, 200, 330), { align: "center" }, "Titre"),
          T("Votre message est bien parti. On vous répond en général sous deux ou trois jours.", "t4", C(-320, 430, 640), C(-165, 320, 330), { align: "center" }, "Texte"),
          B("Revenir à l'accueil", "index.html", C(-120, 560, 240, { h: 54 }), C(-120, 500, 240, { h: 52 }), { bg: col("c2"), color: col("c1"), gras: "600", rayon: 40 }, "Bouton"),
        ] },
      ] },
      { f: "mentions-legales.html", nom: "Mentions légales", idee: "Un canevas à remplir : éditeur, hébergeur, données personnelles. Les crochets sont à compléter.", sections: col => [
        { alias: "Mentions légales", h: 1700, hm: 2500, objets: [
          T("Mentions légales", "t2", C(-400, 100, 800), C(-165, 50, 330), {}, "Titre"),
          T("Canevas à compléter : remplacer chaque [texte entre crochets]. Les obligations changent selon le pays et le type de structure : vérifier ce qui s'applique à la vôtre.", "t5", C(-400, 190, 800, { fs: 15 }), C(-165, 120, 330, { fs: 14 }), { ital: "italic", color: col("c3") }, "Avertissement"),
          T("Éditeur du site", "t3", C(-400, 320, 800), C(-165, 300, 330), {}, "Rubrique"),
          T("[Nom de la structure ou de la personne]<br>[Forme : association, entreprise, indépendant…] · [numéro d'immatriculation s'il y en a un]<br>[Adresse postale]<br>[Adresse e-mail] · [téléphone]<br>Responsable de la publication : [nom]", "t5", C(-400, 360, 800), C(-165, 340, 330), {}, "Éditeur"),
          T("Hébergement", "t3", C(-400, 600, 800), C(-165, 720, 330), {}, "Rubrique"),
          T("[Nom de l'hébergeur]<br>[Adresse de l'hébergeur]<br>[Site ou téléphone de l'hébergeur]", "t5", C(-400, 640, 800), C(-165, 760, 330), {}, "Hébergeur"),
          T("Données personnelles", "t3", C(-400, 820, 800), C(-165, 980, 330), {}, "Rubrique"),
          T("Les informations envoyées par les formulaires servent seulement à répondre à [la demande, la réservation…]. Elles ne sont ni vendues ni transmises. Elles sont gardées [durée], puis effacées.<br><br>Vous pouvez demander à les voir, les corriger ou les effacer en écrivant à [adresse e-mail].", "t5", C(-400, 860, 800), C(-165, 1020, 330), {}, "Données"),
          T("Cookies et mesure d'audience", "t3", C(-400, 1180, 800), C(-165, 1560, 330), {}, "Rubrique"),
          T("[Ce site ne dépose aucun cookie de suivi.] ou [Ce site utilise (outil) pour compter les visites ; vous pouvez le refuser ici : (lien)].", "t5", C(-400, 1220, 800), C(-165, 1600, 330), {}, "Cookies"),
          T("Crédits", "t3", C(-400, 1400, 800), C(-165, 1880, 330), {}, "Rubrique"),
          T("Textes et images : [noms, et licences s'il y a lieu]. Site fait avec Origami Atelier.", "t5", C(-400, 1440, 800), C(-165, 1920, 330), {}, "Crédits"),
        ] },
      ] },
      { f: "introuvable.html", erreur: true, nom: "Page introuvable", idee: "Pour la page d'erreur du site : un grand 404 qui se balance, une phrase, des liens utiles.", sections: col => [
        { alias: "Introuvable", h: 760, hm: 760, objets: [
          T("404", "t1", C(-400, 120, 800, { fs: 220 }), C(-165, 80, 330, { fs: 120 }), Object.assign({ align: "center", color: col("c3") }, { an: { b: { t: "balance" } } }), "Grand chiffre"),
          T("Cette page s'est perdue en route.", "t2", C(-400, 400, 800), C(-165, 290, 330), { align: "center" }, "Titre"),
          T("L'adresse a peut-être changé, ou la page n'existe plus. Le mieux : repartir de l'accueil.", "t4", C(-320, 490, 640), C(-165, 420, 330), { align: "center" }, "Texte"),
          B("Revenir à l'accueil", "index.html", C(-120, 610, 240, { h: 54 }), C(-120, 580, 240, { h: 52 }), { bg: col("c2"), color: col("c1"), gras: "600", rayon: 40 }, "Bouton"),
        ] },
      ] },
    ],
  };
  return { portfolio, restaurant, festival, studio, journal, musique, speciales };
})();
if (typeof module !== "undefined") module.exports = RECETTES;
