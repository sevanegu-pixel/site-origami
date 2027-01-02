/* Origami Atelier : les modèles de sections, « Contact et infolettre », « Appels et bandeaux », « Partenaires », « Pieds de page ».
   Écrites avec MSX (modeles-sections.js), comme les grandes ouvertures. Les formulaires prennent l'allure d'un style du créateur (formulaires-modeles.js)
   et partent à l'adresse du site ; les menus et les réseaux des pieds de page sont ceux du site. */
"use strict";
(() => {
  const { C, M, G, D, E, Em, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, defile, lettres, c, section } = MSX, V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC;
  const annee = new Date().getFullYear();
  const PAPIER = "#f3ead7", JAUNE = "#ffd23f", GRAIN = { t: "papier", f: 26, tl: 60, rel: 5, fin: 90 }, im = (n, i, genre) => imagesModele(n, { i, genre });
  const NOIR = { color: N }, CL = { color: W }, mil = { align: "center" }, BT_NOIR = { bg: N, color: W, gras: "600" };
  const ombre = (y, f, a) => ({ omb: { x: 0, y: y || 14, f: f || 34, c: a || "#0000004d" } }), HV = (...l) => ({ sv: Object.assign({ duree: 350 }, ...l) });
  const adresse = () => mailDuSite() || "contact@exemple.ch", lienMail = t => `<a href="mailto:${esc(adresse())}">${esc(t || adresse())}</a>`;
  const K = (hex, sombre, acc) => ({ fond: hex, hex, sombre: !!sombre, coul: sombre ? W : N, acc: acc || P3 });
  const NOM = { type: "texte", l: "Nom", req: true }, MAIL = { type: "email", l: "E-mail", req: true }, MOT = { type: "zone", l: "Message", req: true, rows: 5 };
  const form = (style, k, champs, bouton, plus) => Object.assign({ fx: 1, champs: champs.map(x => Object.assign({}, x)), mail: mailDuSite(), objet: "Message depuis le site", bouton }, FormuModeles.style(style, k), plus);
  const lettre = (style, k, plus) => form(style, k, [{ type: "email", l: "E-mail", ph: "ton@adresse.ch", req: true }], "M'inscrire", Object.assign({ objet: "Inscription aux nouvelles" }, plus));
  const reseaux = (t, fond, couleur, plus) => Object.assign({ items: reseauxDuSite(), taille: t, gap: 10, fond, couleur }, plus), large = t => { const n = reseauxDuSite().length; return n * t + (n - 1) * 10; };
  const liens = () => liensModele().map(x => ({ l: x.l, href: x.href })), mention = plus => `© ${annee} Nom du site · <a href="#">Mentions légales</a>${plus || ""}`;
  const poche = (w, h) => FormesBanque.forme({ fait: () => [[[0, 0], [w / 2, h * .46], [w, 0], [w, h], [0, h]]], v: {}, reg: [], t: w }, {}, [w, h]);      // le devant d'une enveloppe, ouvert en V
  const bande = (texte, plus) => Object.assign({ texte, sep: "✦", vitesse: 60, gap: 26 }, plus);

  /* ---------- Contact et infolettre ---------- */
  ajouteModeles("Sections", [
    section("contact-geant", "Une adresse en très grand", "contact mail téléphone géant typographie lien simple", () => ({ h: 0, hb: 100, hm: 0, hbm: 60, c: { bg: R }, objets: [
      S("Un seul bouton à presser", C(-580, 90, 700), M(54), CL), T(lienMail("Écris-nous").replace(/<a /, "<a style=\"white-space:nowrap\" "), C(-588, "+34", 1180, { fs: 210, lh: 1 }), M("+10", { fs: 66, lh: 1.05 }), "t1", c(CL, HV({ dx: 14, color: N })), "Grand lien"),
      L(C(-580, "+4", 960, { h: 40 }), M("+2", { w: 300, h: 22 }), { pts: [[0, 50], [12, 10], [25, 90], [37, 10], [50, 90], [62, 10], [75, 90], [87, 10], [100, 50]], courbe: true, couleur: N, ep: 7 }, "Vague"),
      T(lienMail(), C(-580, "+72", 560, { fs: 24, sous: "Grand lien" }), M("+48", { fs: 19, sous: "Grand lien" }), "t4", CL, "Adresse"), T("<a href=\"tel:+41000000000\">+41 00 000 00 00</a>", C(0, "+0", 300, { fs: 24, dans: "Adresse" }), M("+6", { fs: 19 }), "t4", CL, "Téléphone"), X("reseaux", reseaux(44, N, W), C(580 - large(44), "-4", large(44), { dans: "Adresse" }), M("+22", { w: large(44) }), {}, "Réseaux"),
    ] })),

    section("carte-postale", "Carte postale", "contact carte postale timbre vacances écrire papier adresse", () => { const [a] = im(1, 1); return { h: 700, hm: 0, hbm: 50, c: { bg: P3 }, objets: [
      F("", C(-500, 80, 1000, { h: 540, rot: -1.2 }), C(-178, 40, 356, { h: 300, jusqua: "Pays", pad: 40 }), c({ bg: "#fffdf4", tex: [GRAIN] }, ombre(22, 50)), "Carte"), F("", C(10, 130, 2, { h: 440, rot: -1.2 }), CACHE, { bg: "#0b0a1033" }, "Milieu"),
      T("Bons baisers<br>du plateau", C(-450, 130, 420, { fs: 62, lh: 1, rot: -1.2 }), C(-150, 70, 220, { fs: 40, lh: 1 }), "t1", { color: R, font: pol("Caveat"), gras: "700" }, "Titre"),
      T("Il fait beau, on répète dehors. Écris-nous, on répond toujours, parfois même avec un timbre. À bientôt !", C(-450, 276, 410, { fs: 31, lh: 1.25, rot: -1.2 }), C(-150, "+14", 300, { fs: 25, lh: 1.2, sous: "Titre" }), "t5", { color: "#24408e", font: pol("Caveat") }, "Message"), T("La compagnie", C(-320, 490, 280, { fs: 36, lh: 1.2, rot: -5 }), C(-20, "+10", 170, { fs: 29, lh: 1.2, rot: -5 }), "t5", { color: "#24408e", font: pol("Caveat"), gras: "700", align: "right" }, "Signature"),
      F("timbre", C(330, 112, 132, { h: 156, rot: 2 }), C(86, 62, 76, { h: 90, rot: 3 }), c({ bg: W }, ombre(3, 8, "#00000040")), "Timbre"), I(a, C(344, 127, 104, { h: 126, rot: 2 }), C(94, 71, 60, { h: 72, rot: 3 }), {}, "Image du timbre"), F("sceau", C(250, 130, 120, { h: 120, rot: -14 }), CACHE, { bd: { e: 3, c: N }, op: .45 }, "Cachet"),
      ...[["À", adresse()], ["Tél.", "+41 00 000 00 00"], ["Rue", "Rue et numéro"], ["Ville", "Code postal, ville"]].flatMap(([k, v], i) => [T(i ? v : lienMail(), C(60, 318 + i * 62, 390, { fs: 27, lh: 1.3, rot: -1.2 }), C(-150, i ? "+10" : "+22", 300, { fs: 21, lh: 1.3, sous: i ? "Ligne " + i : "Signature" }), "t5", { color: N, font: pol("Caveat"), gras: "600" }, i === 3 ? "Pays" : "Ligne " + (i + 1)), F("", C(56, 358 + i * 62, 396, { h: 2, rot: -1.2 }), C(-152, "+0", 304, { h: 1, sous: i === 3 ? "Pays" : "Ligne " + (i + 1) }), { bg: "#0b0a1040" }, "Trait " + (i + 1))]),
    ] }; }),

    section("contact-bancal", "Formulaire bancal", "contact formulaire message écrire bancal couleurs", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, objets: [
      F("bancal", C(-620, 70, 560, { h: 300, jusqua: "Réseaux", pad: 60 }), Em(0, { h: 300, jusqua: "Réseaux", pad: 40, bords: { bas: { type: "penche", inc: 30 } } }), { bg: V }, "Fond"),
      T("Dis-nous tout", C(-560, 130, 440, { fs: 76, lh: 1 }), M(54, { fs: 50, lh: 1.02 }), "t1", CL, "Titre"), T("Une date à proposer, une question, une envie de passer voir une répétition ? On répond en deux jours.", C(-556, "+20", 400), C(-165, "+14", 290), "t5", CL, "Texte"), T(lienMail(), C(-556, "+22", 400), M("+14"), "t4", { color: JAUNE }, "Adresse"), X("reseaux", reseaux(42, W, V), C(-556, "+24", large(42)), M("+18", { w: large(42) }), {}, "Réseaux"),
      X("formulaire", form("bancal", K(N, 1), [NOM, MAIL, MOT], "Envoyer"), C(10, 84, 550), M("+92", { sous: "Réseaux" }), { st: "t5" }, "Formulaire"),
    ] })),

    section("contact-papier", "Lettre tapée à la machine", "contact formulaire machine à écrire lettre papier feuille", () => ({ h: 0, hb: 70, hm: 0, hbm: 44, c: { bg: "#1d6b45" }, objets: [
      F("", C(-360, 70, 720, { h: 300, rot: -1, jusqua: "Formulaire", pad: 60 }), C(-182, 36, 364, { h: 300, jusqua: "Formulaire", pad: 36 }), c({ bg: "#fffef8", tex: [GRAIN] }, ombre(20, 50)), "Feuille"), F("scotch", C(-90, 48, 180, { h: 46, rot: 3 }), C(-50, 22, 100, { h: 28, rot: 3 }), { bg: JAUNE, op: .8 }, "Scotch"),
      T("Chère compagnie,", C(-290, 130, 580, { fs: 40, lh: 1.2 }), C(-150, 74, 300, { fs: 29, lh: 1.2 }), "t5", c(NOIR, { font: pol("Special Elite") }), "Titre"), X("formulaire", form("machine", K("#fffef8"), [NOM, MAIL, Object.assign({}, MOT, { l: "Je vous écris parce que" })], "Poster la lettre"), C(-290, "+24", 580), C(-150, "+18", 300), c(NOIR, { st: "t5" }), "Formulaire"), F("", C(-10, "+110", 20, { h: 1, sous: "Formulaire" }), C(-10, "+70", 20, { h: 1, sous: "Formulaire" }), { bg: "#00000000" }, "Bas"),
    ] })),

    section("plan-de-travers", "Plan de travers", "contact adresse plan carte accès lieu venir horaires", () => ({ h: 620, hm: 0, hbm: 60, c: { bg: PAPIER }, objets: [
      X("plan", { adresse: "", lat: 46.2044, lon: 6.1432, zoom: 14 }, C(-620, 50, 700, { h: 520, forme: "perso", fb: ["bancal", { f: 12, z: 3 }] }), C(-178, 36, 356, { h: 300, forme: "perso", fb: ["bancal", { f: 8, z: 3 }] }), {}, "Plan"),
      F("repere", C(-310, 190, 90, { h: 120 }), C(-28, 110, 56, { h: 76 }), c({ bg: R }, sansfin("rebond", { amp: 14, dur: 1.6 })), "Repère"),
      T("C'est ici", C(130, 90, 440, { fs: 84, lh: 1 }), M(362, { fs: 52, lh: 1 }), "t1", NOIR, "Titre"), T("Rue et numéro<br>Code postal, ville", C(134, "+18", 400, { fs: 24, lh: 1.35 }), M("+12", { fs: 20, lh: 1.35 }), "t4", NOIR, "Adresse"), T("Bus 12, arrêt Place du Marché. Le portail bleu, au fond de la cour. Sonner fort.", C(134, "+18", 380), M("+12"), "t5", NOIR, "Accès"), B("Ouvrir l'itinéraire", C(134, "+28", 220, { h: 56 }), M("+22", { w: 220, h: 54 }), BT_NOIR),
    ] })),

    section("sonnettes", "Sonnettes d'immeuble", "contact personnes bureaux boutons sonnette interphone mail qui", () => { const l = [["Programmation", "Camille"], ["Presse", "Sacha"], ["Technique", "Alix"], ["Ateliers", "Noa"], ["Juste bonjour", "Tout le monde"]]; return { h: 0, hb: 90, hm: 0, hbm: 60, c: { dep: "hidden", bg: "#cf8f72" }, objets: [
      F("briques", E(0, { h: 900 }), Em(0, { h: 900 }), { bg: "#a5402a" }, "Mur"), F("", C(-80, 70, 560, { h: 300, jusqua: "Bouton 5", pad: 40 }), C(-172, 250, 344, { h: 300, jusqua: "Bouton 5", pad: 28 }), c({ deg: { a: 120, c1: "#f0c869", c2: "#b9852f" }, rayon: 14 }, ombre(10, 26, "#00000080")), "Plaque"),
      F("", C(-600, 120, 460, { h: 260, jusqua: "Texte", pad: 36 }), C(-172, 36, 344, { h: 180, jusqua: "Texte", pad: 22 }), { bg: N }, "Panneau"), T("Sonne chez la bonne personne", C(-560, 152, 390, { fs: 52, lh: 1.05 }), C(-150, 58, 300, { fs: 31, lh: 1.08 }), "t2", CL, "Titre"), T("Chaque bouton ouvre un mail.", C(-558, "+14", 380), C(-150, "+8", 300), "t5", CL, "Texte"),
      ...l.flatMap(([t, q], i) => [F("", C(-44, 104 + i * 92, 380, { h: 66 }), C(-150, 276 + i * 76, 222, { h: 56 }), { bg: "#fffbe9", rayon: 4 }, "Étiquette " + (i + 1)), T(`<b>${t}</b>`, C(-24, 112 + i * 92, 340, { fs: 20, lh: 1.25 }), C(-138, 282 + i * 76, 200, { fs: 16.5, lh: 1.25 }), "t5", NOIR, "Nom " + (i + 1)), T(q, C(-24, 138 + i * 92, 340, { fs: 16, lh: 1.25 }), C(-138, 304 + i * 76, 200, { fs: 14, lh: 1.25 }), "t5", NOIR, "Personne " + (i + 1)), B("", C(372, 106 + i * 92, 62, { h: 62 }), C(92, 276 + i * 76, 56, { h: 56 }), c({ bg: i === 4 ? R : N, rond: true, bd: { e: 5, c: "#fff3cf" } }, HV({ sc: .9, bg: R })), "Bouton " + (i + 1))]),
    ] }; }),

    section("infolettre-enveloppe", "Enveloppe ouverte", "infolettre newsletter enveloppe lettre inscription mail nouvelles", () => ({ h: 640, hm: 640, c: { bg: R }, objets: [
      F("", C(-330, 250, 660, { h: 330 }), C(-172, 250, 344, { h: 310 }), { bg: V }, "Dos"), F("triangle", C(-330, 90, 660, { h: 162 }), C(-172, 130, 344, { h: 122 }), { bg: V }, "Rabat"),
      F("", C(-280, 60, 560, { h: 400 }), C(-150, 46, 300, { h: 400 }), c({ bg: "#fffdf4" }, entre("monte", { dy: 160, dur: 1.1 }), ombre(6, 20)), "Lettre"),
      T("Une lettre par mois", C(-240, 96, 480, { fs: 46, lh: 1.05 }), C(-130, 76, 260, { fs: 34, lh: 1.06 }), "t2", c(NOIR, mil), "Titre"), T("Les dates, une photo ratée, une recette. Rien d'autre.", C(-200, "+10", 400), C(-130, "+8", 260), "t5", c(NOIR, mil), "Texte"), X("formulaire", lettre("simple", K("#fffdf4")), C(-200, "+18", 400), C(-130, "+14", 260), c(NOIR, { st: "t5" }), "Inscription"),
      F("", C(-330, 330, 660, { h: 250, forme: "perso", tr: poche(660, 250) }), C(-172, 384, 344, { h: 176, forme: "perso", tr: poche(344, 176) }), { bg: P3 }, "Devant"), F("coeur", C(-26, 452, 52, { h: 48 }), C(-20, 474, 40, { h: 37 }), { bg: R }, "Cachet"),
    ] })),

    section("avion-en-papier", "Avion en papier", "infolettre newsletter avion papier voyage inscription trajectoire", () => ({ h: 560, hm: 0, hbm: 60, c: { deg: { a: 180, c1: P3, c2: "#d9d0ff" } }, objets: [
      L(C(-60, 60, 560, { h: 340 }), C(-150, 50, 240, { h: 130 }), { pts: [[0, 95], [22, 60], [44, 82], [52, 40], [34, 30], [40, 64], [70, 40], [100, 5]], courbe: true, couleur: N, ep: 3, trait: "tirets" }, "Trajectoire"), F("avion", C(430, 30, 170, { h: 130, rot: -8 }), C(70, 30, 96, { h: 74, rot: -8 }), c({ bg: W, omb: { x: 0, y: 14, f: 18, c: "#28146755", forme: true } }, sansfin("flotte", { amp: 14, dur: 3.5 })), "Avion"),
      T("On t'envoie<br>des nouvelles ?", C(-560, 110, 640, { fs: 78, lh: 1 }), M(200, { fs: 44, lh: 1.04 }), "t1", NOIR, "Titre"), T("Une fois par mois, et ça se plie très bien.", C(-556, "+18", 460), M("+12"), "t5", NOIR, "Texte"), X("formulaire", lettre("affiche", K(P3, 0, R)), C(-556, "+24", 460), M("+18"), c(NOIR, { st: "t5" }), "Inscription"),
    ] })),

    section("infolettre-fine", "Une ligne, un champ", "infolettre newsletter bande fine simple inscription minimal", () => ({ h: 0, hb: 70, hm: 0, hbm: 50, c: { bg: N, bords: 0 }, objets: [
      L(E(40, { h: 24 }), Em(24, { h: 20 }), { pts: [[0, 50], [100, 50]], couleur: P3, ep: 2, tremble: 12, trn: 30 }, "Ligne"), T("Les prochaines dates, avant tout le monde.", C(-560, 110, 520, { fs: 40, lh: 1.12 }), M(66, { fs: 31, lh: 1.12 }), "t2", CL, "Titre"), X("formulaire", lettre("fil", K(N, 1), { bouton: "Je m'inscris" }), C(20, 104, 540), M("+20"), c(CL, { st: "t5" }), "Inscription"),
    ] })),

    section("infolettre-neon", "Inscription au néon", "infolettre newsletter néon nuit lumière club inscription", () => ({ h: 0, hb: 100, hm: 0, hbm: 64, c: { bg: "#120a24", deg: { t: "rad", x: 50, y: 30, c1: "#3a1670", c2: "#0b0a10", p1: 0, p2: 70 } }, objets: [
      T("Reste allumé", C(-600, 90, 1200, { fs: 120, lh: 1.05 }), M(60, { fs: 54, lh: 1.05 }), "t1", c(mil, { color: "#ffd9fb", font: pol("Pacifico"), gras: "400", lt: { t: "neon", c: R } }), "Enseigne"), T("Les concerts d'après-spectacle, les soirées de dernière minute, les invitations.", C(-260, "+26", 520), M("+18"), "t5", c(mil, CL), "Texte"), X("formulaire", lettre("neon", K("#0b0a10", 1)), C(-220, "+28", 440), M("+20"), c(CL, { st: "t5" }), "Inscription"),
    ] })),
  ], "Contact et infolettre");

  /* ---------- Appels et bandeaux ---------- */
  ajouteModeles("Sections", [
    section("grande-fleche", "Grande flèche", "appel action bouton flèche pointer réserver", () => ({ h: 460, hm: 540, c: { bg: JAUNE }, objets: [
      F("flechetordue", C(-620, 70, 860, { h: 320 }), C(-180, 250, 250, { h: 130, rot: 42 }), c({ bg: R }, sansfin("pulse", { amp: 5, dur: 1.2 })), "Flèche"), T("C'est par ici", C(-530, 172, 560, { fs: 84, lh: 1.05, rot: -2 }), M(46, { fs: 78, lh: 1 }), "t1", { color: N }, "Titre"), B("Réserver", C(290, 160, 280, { h: 140, fs: 34 }), C(-60, 400, 220, { h: 90, fs: 26 }), c({ bg: N, color: W, gras: "700", rot: 0 }, HV({ sc: 1.05, rot: -2 }))),
    ] })),

    section("bouton-enorme", "Un bouton, et rien d'autre", "appel action bouton géant rond unique", () => ({ h: 660, hm: 480, c: { bg: N }, objets: [
      ...[620, 520].map((t, i) => F("ellipse", C(-t / 2, 330 - t / 2, t, { h: t }), C(-t * .31, 240 - t * .31, t * .62, { h: t * .62 }), c({ bg: i ? V : "#281467", op: i ? 1 : .55 }, sansfin("pulse", { amp: 5, dur: 3, del: i * .4 })), "Onde " + (i + 1))), B("Appuie", C(-205, 125, 410, { h: 410, fs: 92 }), C(-128, 112, 256, { h: 256, fs: 56 }), c({ bg: R, color: W, st: "t1", rond: true, gras: "700" }, ombre(20, 40, "#00000066"), HV({ sc: .94, bg: P3, color: N }))),
    ] })),

    section("bandes-croisees", "Bandes croisées", "bandeau défilant croisé ruban chantier annonce animé", () => ({ h: 420, hm: 320, c: { bg: W }, objets: [
      X("defilant", bande("Ce week-end seulement", { sens: "d" }), E(210, { h: 84, fs: 42, lh: 2, rot: 7 }), Em(150, { h: 56, fs: 25, lh: 2.2, rot: 12 }), c({ bg: V, color: W, st: "t2" }), "Bande du fond"), X("defilant", bande("Entrée libre"), E(150, { h: 96, fs: 50, lh: 1.9, rot: -5 }), Em(110, { h: 62, fs: 29, lh: 2.1, rot: -9 }), c({ bg: R, color: W, st: "t2" }, ombre(8, 20, "#00000040")), "Bande du dessus"),
    ] })),

    section("deux-chemins", "Deux chemins", "appel choix deux boutons moitié public professionnels orientation", () => ({ h: 520, hm: 640, c: { bg: R }, objets: [
      F("", { acc: "g", x: 0, y: 0, w: 640, h: 520, bords: { droite: { type: "penche", inc: 90 } } }, Em(0, { h: 330, bords: { bas: { type: "penche", inc: 40 } } }), { bg: V }, "Moitié"),
      T("Je viens voir", C(-560, 150, 440, { fs: 66, lh: 1.02 }), M(70, { fs: 48, lh: 1.02 }), "t1", CL, "Titre 1"), T("Les dates, les billets, le bar.", C(-556, "+14", 380), M("+10"), "t5", CL, "Texte 1"), B("Voir l'agenda", C(-556, "+26", 190, { h: 56 }), M("+18", { w: 180, h: 52 }), BT_BLANC()),
      T("Je programme", C(110, 150, 470, { fs: 66, lh: 1.02 }), M(390, { fs: 48, lh: 1.02 }), "t1", CL, "Titre 2"), T("Le dossier, la fiche technique, les prix.", C(114, "+14", 380), M("+10"), "t5", CL, "Texte 2"), B("Espace pro", C(114, "+26", 180, { h: 56 }), M("+18", { w: 170, h: 52 }), BT_NOIR),
    ] })),

    section("dernieres-places", "Dernières places", "appel compte à rebours urgence places billet date", () => ({ h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: V }, objets: [
      T("Plus que quelques places", C(-600, 80, 1200, { fs: 64, lh: 1.05 }), M(54, { fs: 42, lh: 1.05 }), "t1", c(mil, CL), "Titre"), X("rebours", { date: dansUnMois(), ct: 96, ctm: 31, gap: 16, gapm: 6, sep: "", cf: JAUNE, cp: 10, cl: 46, rayon: 0, lt: 11, lc: N }, C(-440, "+30", 880), M("+22", { he: 72 }), { color: N, st: "t1" }, "Compte à rebours"), B("Prendre la mienne", C(-130, "+34", 260, { h: 62 }), C(-120, "+26", 240, { h: 56 }), { bg: R, color: W, gras: "700" }),
    ] })),

    section("petits-mots", "Petits mots collés", "appel post-it mots collés notes couleurs inviter main", () => { const l = [["Viens essayer, c'est gratuit le mardi", JAUNE, -4], ["Prends un pull, il fait froid sous la toile", "#ffb3e6", 3], ["Amène quelqu'un", "#b9f0d0", -2]]; return { h: 560, hm: 850, c: { bg: "#c99a63", tex: [{ t: "poussiere", f: 50 }] }, objets: [
      ...l.flatMap(([t, bg, r], i) => { const x = -540 + i * 372, my = 40 + i * 236, mx = [-160, -90, -150][i]; return [F("", C(x, 70 + (i % 2) * 40, 320, { h: 310, rot: r }), C(mx, my, 236, { h: 220, rot: r }), c({ bg }, ombre(14, 22, "#00000055"), HV({ rot: 0, dy: -8 })), "Papier " + (i + 1)), T(t, C(x + 28, 130 + (i % 2) * 40, 264, { fs: 44, lh: 1.1, rot: r }), C(mx + 20, my + 42, 196, { fs: 32, lh: 1.1, rot: r }), "t5", c(NOIR, mil, { font: pol("Gochi Hand") }), "Mot " + (i + 1)), F("ellipse", C(x + 148, 84 + (i % 2) * 40, 24, { h: 24 }), C(mx + 108, my + 10, 18, { h: 18 }), c({ bg: R }, ombre(4, 5, "#00000080")), "Punaise " + (i + 1))]; }),
      B("Je m'inscris", C(-110, 462, 220, { h: 60 }), C(-105, 764, 210, { h: 56 }), BT_NOIR),
    ] }; }),

    section("petite-annonce", "Petite annonce en haut", "bandeau info annonce fin haut page nouveau fermer", () => ({ h: 64, hm: 92, c: { bg: JAUNE, bords: { bas: { type: "main", amp: 6, n: 26, graine: 4 } } }, objets: [
      F("etoilebancale", C(-560, -20, 40, { h: 40, accy: "m" }), C(-178, -17, 34, { h: 34, accy: "m" }), c({ bg: R }, sansfin("tourne", { dur: 9 })), "Étoile"), T("<b>Date ajoutée :</b> samedi 21 mars à 17 h. <a href=\"#\">Réserver</a>", C(-500, -13, 1000, { fs: 18, lh: 1.4, accy: "m" }), C(-134, -10, 300, { fs: 15, lh: 1.35, accy: "m" }), "t5", NOIR, "Annonce"),
    ] })),

    section("coup-de-pouce", "Coup de pouce", "appel dons soutien montant adhésion aider mécénat", () => { const l = [["20", "un rouleau de gaffer"], ["50", "un repas d'équipe"], ["120", "une nuit de résidence"]]; return { h: 0, hb: 90, hm: 0, hbm: 60, c: { bg: PAPIER }, objets: [
      F("coeurtordu", C(150, 50, 430, { h: 400, rot: 8 }), C(78, 30, 104, { h: 98, rot: 10 }), c({ bg: R }, sansfin("coeur", { amp: 6, dur: 1.4 })), "Cœur"), T("Un coup<br>de pouce ?", C(-560, 90, 680, { fs: 96, lh: .98 }), M(60, { w: 270, fs: 50, lh: 1 }), "t1", NOIR, "Titre"), T("On ne vit pas que d'applaudissements. Chaque don part dans le prochain spectacle.", C(-556, "+20", 520), M("+14"), "t5", NOIR, "Texte"),
      ...l.map(([n, t], i) => B(`<span><b>${n} CHF</b><br>${t}</span>`, C(-560 + i * 380, "+48", 360, { h: 110, fs: 20, lh: 1.4, sous: "Texte" }), M(i ? "+12" : "+24", { h: 84, fs: 17, lh: 1.4, sous: i ? "Don " + i : "Texte" }), c({ bg: [V, N, R][i], color: W }, HV({ dy: -8, rot: i % 2 ? 1.5 : -1.5 })), "Don " + (i + 1))),
    ] }; }),
  ], "Appels et bandeaux");

  /* ---------- Partenaires ---------- */
  const PART = [["La Fabrique", "Anton"], ["théâtre du quai", "Fredoka"], ["Fonds Nord", "Space Mono"], ["Ville & Canton", "Playfair Display"], ["L'Usine à gaz", "Permanent Marker"], ["Fondation M.", "Abril Fatface"]];
  ajouteModeles("Sections", [
    section("partenaires-mur", "Mur de partenaires", "partenaires soutiens logos noms grille cases", () => ({ h: 520, hm: 0, hbm: 116, c: { bg: W }, objets: [
      T("Avec l'aide de", C(-560, 60, 700, { fs: 46, lh: 1.1 }), M(44, { fs: 34, lh: 1.1 }), "t2", NOIR, "Titre"),
      ...PART.flatMap(([t, f], i) => { const x = -560 + (i % 3) * 374, y = 150 + Math.floor(i / 3) * 156, mx = -165 + (i % 2) * 166, k = i + 1; return [F("", C(x, y, 372, { h: 154 }), C(mx, i < 2 ? "+20" : "+2", 164, { h: 154, sous: i < 2 ? "Titre" : "Case " + (i - 1) }), c({ bg: i % 2 === (i > 2 ? 0 : 1) ? "#efeaff" : "#f7f4ff" }, HV({ bg: JAUNE })), "Case " + (i + 1)), T(t, C(x + 16, y + 54, 340, { fs: 34, lh: 1.3 }), C(mx + 8, "+54", 148, { fs: 20, lh: 1.3, dans: "Case " + k }), "t5", c(NOIR, mil, { font: pol(f) }), "Nom " + (i + 1))]; }),
    ] })),

    section("partenaires-badges", "Badges de partenaires", "partenaires soutiens logos badges pin's ronds autocollants", () => ({ h: 560, hm: 690, c: { bg: V }, objets: [
      T("Merci à", C(-400, 60, 800, { fs: 64, lh: 1.05 }), M(44, { fs: 44, lh: 1.05 }), "t1", c(mil, CL), "Titre"),
      ...PART.flatMap(([t, f], i) => { const co = [R, JAUNE, P3, W, R, JAUNE][i], tc = co === R ? W : N, r = [-8, 5, -4, 7, 4, -6][i], x = -575 + i * 192, y = 190 + (i % 2) * 96, mx = -160 + (i % 2) * 168, my = 110 + Math.floor(i / 2) * 184; return [F([["sceau", { n: 16 }], ["cercle", {}], ["hexagone", {}]][i % 3], C(x, y, 200, { h: 200, rot: r }), C(mx, my, 160, { h: 160, rot: r }), c({ bg: co, omb: { x: 0, y: 8, f: 14, c: "#00000059", forme: true } }, HV({ rot: 0, sc: 1.08 })), "Badge " + (i + 1)), T(t, C(x + 30, y + 66, 140, { fs: 26, lh: 1.15, rot: r }), C(mx + 22, my + 54, 116, { fs: 21, lh: 1.15, rot: r }), "t5", c(mil, { color: tc, font: pol(f) }), "Nom " + (i + 1))]; }),
    ] })),

    section("partenaires-defilent", "Partenaires qui défilent", "partenaires soutiens logos défilant bande animé noms", () => ({ h: 330, hm: 260, objets: [
      S("Sans qui rien", C(-560, 50, 600), M(36)), X("defilant", bande(PART.slice(0, 3).map(x => x[0]).join(" ✦ "), { sep: "✦" }), E(96, { h: 90, fs: 58, lh: 1.5 }), Em(76, { h: 64, fs: 36, lh: 1.6 }), { st: "t1" }, "Bande 1"), X("defilant", bande(PART.slice(3).map(x => x[0]).join(" ✦ "), { sep: "✦", sens: "d", vitesse: 44 }), E(196, { h: 90, fs: 58, lh: 1.5 }), Em(146, { h: 64, fs: 36, lh: 1.6 }), { st: "t1", color: P3 }, "Bande 2"),
    ] })),
  ], "Partenaires");

  /* ---------- Pieds de page ---------- */
  const pied = f => () => Object.assign({ partout: true, place: "bas" }, f());
  ajouteModeles("Sections", [
    section("pied-nom-geant", "Pied : le nom en énorme", "footer pied de page nom géant coupé typographie menu", pied(() => ({ h: 440, hb: 30, hm: 0, hbm: 24, c: { bg: R }, objets: [
      X("reseaux", reseaux(42, W, R), C(560 - large(42), 50, large(42)), M(40, { w: large(42) }), {}, "Réseaux"), X("menu", { items: liens(), sens: "h", gap: 30 }, C(-560, 60, 860, { fs: 18, lh: 1.4 }), M("+24", { fs: 18, lh: 1.5, sous: "Réseaux" }), CL, "Menu"), T(mention(), C(-560, "+20", 700, { fs: 14, sous: "Menu" }), M("+18", { fs: 13 }), "t5", CL, "Mentions"),
      T("Nom du site", C(-620, "+26", 1240, { fs: 236, lh: 1 }), C(-185, "+20", 370, { fs: 74, lh: 1.05 }), "t1", c(mil, CL, { blanc: "nowrap" }), "Nom"),
    ] }))),

    section("pied-rideau", "Pied : rideau, fin", "footer pied de page rideau théâtre fin scène", pied(() => ({ h: 440, hb: 0, hm: 0, hbm: 0, c: { bg: N }, objets: [
      F(["rideau", { n: 4 }], G(0, 0, 300, { h: 400, jusqua: "Mentions", pad: 44 }), G(0, 0, 60, { h: 500, jusqua: "Mentions", pad: 44 }), { deg: { a: 90, c1: "#c1123a", c2: "#6d0a22" } }, "Rideau gauche"), F(["rideau", { n: 4 }], D(0, 0, 300, { h: 400, jusqua: "Mentions", pad: 44 }), D(0, 0, 60, { h: 500, jusqua: "Mentions", pad: 44 }), { deg: { a: 90, c1: "#6d0a22", c2: "#c1123a" } }, "Rideau droit"),
      T("Fin", C(-240, 50, 480, { fs: 150, lh: 1 }), C(-130, 50, 260, { fs: 96, lh: 1 }), "t1", c(mil, CL), "Fin"), T("(ou presque : on rejoue bientôt)", C(-240, "+6", 480), C(-120, "+6", 240), "t5", c(mil, CL), "Texte"), X("menu", { items: liens(), sens: "h", al: "c", gap: 26 }, C(-310, "+26", 620, { fs: 17, lh: 1.4 }), C(-125, "+22", 250, { fs: 18, lh: 1.5 }), CL, "Menu"), X("reseaux", reseaux(40, W, N), C(-large(40) / 2, "+26", large(40)), C(-large(40) / 2, "+24", large(40)), {}, "Réseaux"), T(mention(), C(-280, "+26", 560, { fs: 13.5 }), C(-120, "+24", 240, { fs: 12.5 }), "t5", c(mil, CL), "Mentions"),
    ] }))),

    section("pied-village", "Pied : village de toiles", "footer pied de page chapiteau paysage nuit lune dessin", pied(() => ({ h: 520, hm: 0, hbm: 0, c: { deg: { a: 180, c1: "#0b0a10", c2: V } }, objets: [
      F("croissant", C(440, 40, 84, { h: 110, rot: -20 }), C(104, 40, 54, { h: 70, rot: -20 }), c({ bg: JAUNE }, sansfin("flotte", { amp: 6, dur: 6 })), "Lune"), T("On démonte à minuit", C(-560, 60, 700, { fs: 52, lh: 1.05 }), M(50, { w: 250, fs: 38, lh: 1.06 }), "t2", CL, "Titre"), X("menu", { items: liens(), sens: "h", gap: 28 }, C(-560, "+24", 860, { fs: 17, lh: 1.4 }), M("+18", { fs: 18, lh: 1.5 }), CL, "Menu"),
      F("collines", E(310, { h: 210 }), Em("+40", { h: 190, sous: "Menu" }), { bg: "#1a0c47" }, "Collines"), ...[[-520, 262, 260, P3], [-120, 232, 320, R], [330, 282, 220, JAUNE]].map(([x, y, w, co], i) => F(["chapiteau", {}], C(x, y, w, { h: w * .62 }), i < 2 ? C([-170, -20][i], ["+40", "+20"][i], [150, 190][i], { h: [94, 118][i], sous: "Menu" }) : CACHE, { bg: co }, "Toile " + (i + 1))),
      F("", E(426, { h: 94, bords: { haut: { type: "main", amp: 10, n: 10, graine: 3 } } }), Em("-12", { h: 150, sous: "Toile 2", jusqua: "Mentions", pad: 34, bords: { haut: { type: "main", amp: 8, n: 6, graine: 3 } } }), { bg: N }, "Sol"), X("reseaux", reseaux(38, P3, N), C(560 - large(38), 460, large(38)), M("+30", { w: large(38), dans: "Sol" }), {}, "Réseaux"), T(mention(), C(-560, 470, 700, { fs: 14 }), M("+20", { fs: 12.5 }), "t5", CL, "Mentions"),
    ] }))),

    section("pied-bancal", "Pied : colonnes de travers", "footer pied de page bancal biais colonnes contact menu", pied(() => ({ h: 0, hb: 30, hm: 0, hbm: 30, c: { bg: V, bords: { haut: { type: "penche", inc: 60 } } }, objets: [
      F("bancal", C(-600, 110, 380, { h: 290 }), C(-180, 80, 360, { h: 210 }), { bg: JAUNE }, "Carte 1"), T("Passe nous voir", C(-565, 145, 310, { fs: 36, lh: 1.1 }), C(-150, 108, 280, { fs: 30, lh: 1.1 }), "t2", NOIR, "Titre 1"), T("Rue et numéro<br>Code postal, ville<br>" + lienMail(), C(-565, "+18", 310), C(-150, "+10", 280), "t5", NOIR, "Adresse"),
      F(["bancal", { f: 5, z: 4 }], C(-190, 90, 360, { h: 300, jusqua: "Menu", pad: 46 }), C(-180, "+16", 360, { h: 200, sous: "Carte 1", jusqua: "Menu", pad: 30 }), { bg: N }, "Carte 2"), X("menu", { items: liens(), sens: "v", gap: 10 }, C(-146, 136, 280, { fs: 23, lh: 1.35 }), C(-146, "+28", 290, { fs: 20, lh: 1.35, dans: "Carte 2" }), c(CL, { st: "t3" }), "Menu"),
      F(["bancal", { f: 7, z: 7 }], C(200, 120, 400, { h: 260 }), C(-180, "+16", 360, { h: 156, sous: "Carte 2" }), { bg: R }, "Carte 3"), T("Reste en contact", C(236, 156, 330, { fs: 36, lh: 1.1 }), C(-150, "+28", 300, { fs: 28, lh: 1.1, dans: "Carte 3" }), "t2", CL, "Titre 3"), X("reseaux", reseaux(46, W, R), C(236, "+22", large(46)), C(-150, "+14", large(46)), {}, "Réseaux"), T(mention(), C(-560, "+36", 1120, { fs: 14, sous: ["Carte 1", "Carte 2"] }), M("+26", { fs: 12.5, sous: "Carte 3" }), "t5", c(CL, mil), "Mentions"),
    ] }))),

    section("pied-billet", "Pied : talon de billet", "footer pied de page billet ticket talon contact", pied(() => ({ h: 400, hm: 0, hbm: 34, c: { bg: N }, objets: [
      F("ticket", C(-580, 50, 850, { h: 250 }), CACHE, { bg: P3 }, "Billet"), F("ticket", C(276, 50, 304, { h: 250 }), CACHE, { bg: P3 }, "Talon"), F("ticketdents", CACHE, C(-178, 36, 356, { h: 400, jusqua: "Réseaux", pad: 40 }), { bg: P3 }, "Billet, au téléphone"), T("Gardez ce talon", C(-510, 92, 620, { fs: 58, lh: 1.05 }), C(-140, 76, 280, { fs: 38, lh: 1.05 }), "t1", NOIR, "Titre"), T("Il donne droit à un café et à nos nouvelles.", C(-508, "+10", 560), C(-140, "+10", 280), "t5", NOIR, "Texte"), X("menu", { items: liens(), sens: "h", gap: 24 }, C(-508, "+22", 680, { fs: 17, lh: 1.4 }), C(-140, "+16", 280, { fs: 18, lh: 1.5 }), NOIR, "Menu"),
      T("N° 000" + annee, C(300, 104, 256, { fs: 24, lh: 1.2 }), CACHE, "t5", c(NOIR, { font: pol("Space Mono") }, mil), "Numéro"), X("reseaux", reseaux(44, N, P3), C(428 - large(44) / 2, 176, large(44)), C(-140, "+22", large(44), { sous: "Menu" }), {}, "Réseaux"), T(mention(), C(-560, 336, 1120, { fs: 14 }), M("+66", { fs: 12.5, sous: "Réseaux" }), "t5", c(CL, mil), "Mentions"),
    ] }))),

    section("pied-vague", "Pied : vagues qui bougent", "footer pied de page vagues mer eau animé bleu", pied(() => ({ h: 440, hm: 0, hbm: 0, c: { dep: "hidden", bg: "#d9d0ff" }, objets: [
      F("bateau", C(200, 52, 150, { h: 110 }), C(30, 40, 104, { h: 78 }), c({ bg: N }, sansfin("balance", { amp: 7, dur: 3.5 })), "Bateau"), ...[[130, P3, 18, 5], [170, R, 14, 6], [214, V, 20, 4]].map(([y, co, amp, n], i) => F("", C(-900, y, 1800, { h: 460 - y, bords: { haut: { type: "vague", amp, n } } }), C(-280, y - 20, 560, { h: 300, jusqua: "Mentions", pad: 60, bords: { haut: { type: "vague", amp: amp * .6, n: Math.ceil(n / 2) } } }), c({ bg: co }, sansfin("flotte", { amp: 10, dur: 4 + i * 1.3 })), "Vague " + (i + 1))),
      T("À la prochaine", C(-560, 262, 600, { fs: 54, lh: 1.05 }), M(246, { fs: 40, lh: 1.05 }), "t1", CL, "Titre"), X("menu", { items: liens(), sens: "h", gap: 26 }, C(-560, "+18", 760, { fs: 17, lh: 1.4 }), M("+14", { fs: 18, lh: 1.5 }), CL, "Menu"), X("reseaux", reseaux(44, W, V), C(560 - large(44), 284, large(44)), M("+20", { w: large(44) }), {}, "Réseaux"), T(mention(), C(-560, 396, 1120, { fs: 14 }), M("+22", { fs: 12.5 }), "t5", CL, "Mentions"),
    ] }))),
  ], "Pieds de page");

  /* ---------- les groupes de la famille : leur ordre, et les sections d'avant rangées avec les autres ---------- */
  ORDRE_GROUPES.Sections = ["Grandes ouvertures", "Titres de page", "Textes et images", "Galeries", "Vidéo et son", "Équipe", "Presse et témoignages", "Chiffres", "Étapes et frises", "Autour du spectacle", "Tournée", "Tarifs et billetterie", "Ateliers et stages", "Espace pro", "Journal et articles", "Boutique", "Fêtes et invitations", "Questions", "Appels et bandeaux", "Contact et infolettre", "Liens et réseaux", "Partenaires", "En-têtes", "Pieds de page"];
  const range = (groupe, modeles, cases) => rangeCases(groupe, modeles.map(k => "mod:sec-" + k).concat((cases || []).map(k => "sec:" + k)));
  range("Grandes ouvertures", ["bandeau-degrade", "bandeau-photo", "bandeau-typo", "bandeau-moitie"], ["bandeau"]); range("Textes et images", ["citation", "colonnes", "cartes-images"], ["texte", "texteImage", "imageTexte", "blocs"]);
  range("Galeries", ["diaporama", "bande-photos"], ["galerie"]); range("Équipe", ["equipe"]); range("Presse et témoignages", ["temoignages"]); range("Chiffres", ["chiffres"]); range("Étapes et frises", ["etapes"]);
  range("Tarifs et billetterie", ["tarifs", "agenda"]); range("Questions", ["questions", "onglets-infos"]); range("Appels et bandeaux", ["appel", "rebours", "bandeau-defilant"]); range("Contact et infolettre", ["infolettre", "contact-centre"], ["contact"]);
  range("Partenaires", ["partenaires"]); range("En-têtes", ["entete-centre", "entete-bouton"], ["entete"]); range("Pieds de page", ["pied-colonnes"], ["pied"]);
})();
