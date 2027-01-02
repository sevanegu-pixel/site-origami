/* Origami Atelier : la suite des fenêtres surgissantes : « Offres et lettre d'information », « Réserver et répondre », « Images, vidéos et son »,
   « Volets et menus », « Bandeaux et coins », « Accueil et choix ». Écrites avec MSX et MFX (modeles-fenetres-plus.js). Les menus, les réseaux, l'adresse et
   les dates sont ceux du site. Les vingt plus anciennes (fenetres.js, modeles-fenetres.js) sont rangées ici dans les mêmes groupes. */
"use strict";
(() => {
  const { C, G, T, S, B, F, I, L, X, pol, CACHE, entre, sansfin, lettres, c } = MSX, { M, fen, GRAIN, mil, NOIR, CL, ombre, HV, bouton, im, ferme, JAUNE, ROUGE, CREME, OR } = MFX;
  const V = VIOLET, R = ROSE, P3 = LAVANDE, N = NUIT, W = BLANC, FAM = "Fenêtres surgissantes", ft = (n, plus) => Object.assign({ font: pol(n) }, plus), t5 = plus => Object.assign({ st: "t5" }, plus);
  const K = (hex, sombre, acc) => ({ fond: hex, hex, sombre: !!sombre, coul: sombre ? W : N, acc: acc || P3 });
  const form = (style, k, champs, bouton, plus, rep) => { const d = Object.assign({ fx: 1, champs: champs.map(x => Object.assign({}, x)), mail: mailDuSite(), objet: "Message depuis le site", bouton }, FormuModeles.style(style, k), plus); if (rep) d.s = Object.assign({}, d.s, { o: Object.assign({}, (d.s || {}).o, rep) }); return d; };      // rep : l'allure des réponses à cocher
  const lettre = (style, k, plus) => form(style, k, [{ type: "email", l: "E-mail", ph: "ton@adresse.ch", req: true }], "M'inscrire", Object.assign({ objet: "Inscription aux nouvelles" }, plus));
  const NOM = { type: "texte", l: "Nom", req: true }, MAIL = { type: "email", l: "E-mail", req: true };
  const poche = (w, h) => FormesBanque.forme({ fait: () => [[[0, 0], [w / 2, h * .46], [w, 0], [w, h], [0, h]]], v: {}, reg: [], t: w }, {}, [w, h]);      // le devant d'une enveloppe, ouvert en V
  const film = (poster, plus) => Object.assign({ source: "youtube", url: "", commandes: true, auclic: true, poster, fit: "cover", pt: 78, pf: P3, pc: N }, plus);
  const reseaux = (t, fond, couleur, plus) => Object.assign({ items: reseauxDuSite(), taille: t, gap: 10, fond, couleur }, plus), large = t => { const n = reseauxDuSite().length; return n * t + (n - 1) * 10; };
  const dates = (modele, n, plus) => { const a = MODELES["agenda-" + modele].fait(), d = copie(a.objets ? a.objets.find(o => o[0] === "agenda")[1] : a.data); if (d.items) d.items = d.items.slice(0, n); return Object.assign(d, { n }, plus); };      // l'agenda d'un modèle, avec les dates du site s'il en a
  const ECRAN = { lp: true, hv: 100 }, PLEIN = { d: ECRAN, m: ECRAN }, mi = p => Object.assign({ accy: "m" }, p);      // tout l'écran ; placé depuis son milieu

  ajouteModeles(FAM, [
    fen("lettre-enveloppe", "Enveloppe ouverte", "infolettre newsletter lettre enveloppe inscription mail courrier", () => { const e = entre("monte", { dy: 170, dur: 1 }); return { w: 520, h: 450, wm: 320, hm: 450, c: {}, fen: { anim: "bas", xp: "dehors", ouv: "defile", pct: 60, freq: "semaine" }, objets: [
      F("", C(-260, 180, 520, { h: 270 }), C(-160, 210, 320, { h: 240 }), { bg: V }, "Dos"), F("triangle", C(-260, 50, 520, { h: 132 }), C(-160, 100, 320, { h: 112 }), { bg: V }, "Rabat"), F("", C(-220, 0, 440, { h: 400 }), C(-142, 0, 284, { h: 410 }), c({ bg: "#fffdf4" }, e, ombre(6, 20)), "Lettre"),
      T("Une lettre par mois", C(-200, 36, 400, { fs: 38, lh: 1.04 }), C(-124, 34, 248, { fs: 32, lh: 1.05 }), "t2", c(NOIR, mil, e), "Titre"), T("Les dates, une photo ratée, une recette. Rien d'autre.", C(-180, "+8", 360, { fs: 17, lh: 1.42 }), C(-120, "+8", 240, { fs: 16, lh: 1.4 }), "t5", c(NOIR, mil, { equi: "balance" }, e), "Texte"), X("formulaire", lettre("simple", K("#fffdf4")), C(-170, "+14", 340), C(-120, "+12", 240), c(NOIR, t5(), e), "Inscription"),
      F("", C(-260, 312, 520, { h: 138, forme: "perso", tr: poche(520, 138) }), C(-160, 334, 320, { h: 116, forme: "perso", tr: poche(320, 116) }), { bg: P3 }, "Devant"), F("coeur", C(-22, 396, 44, { h: 40 }), C(-18, 402, 36, { h: 33 }), { bg: R }, "Cachet"),
    ] }; }),

    fen("lettre-photo", "Photo et inscription", "infolettre newsletter photo biais inscription mail deux colonnes", () => { const [a] = im(1, 7); return { w: 800, h: 440, wm: 334, hm: 0, hbm: 34, c: { bg: CREME }, fen: { anim: "zoom", xc: N, xf: CREME, ouv: "defile", pct: 50, freq: "semaine" }, objets: [
      I(a, C(-400, 0, 400, { h: 440, bords: { droite: { type: "penche", inc: 60 } } }), C(-167, 0, 334, { h: 180, bords: { bas: { type: "penche", inc: 26 } } }), {}, "Photo"), T("Reste dans les parages", C(36, 62, 330, { fs: 46, lh: 1.04 }), M(204, { fs: 36, lh: 1.05 }), "t2", NOIR, "Titre"),
      T("Une lettre quand il se passe quelque chose. Si rien ne se passe, silence.", C(36, "+12", 320, { fs: 17, lh: 1.45 }), M("+10", { fs: 16.5, lh: 1.42 }), "t5", NOIR, "Texte"), X("formulaire", lettre("fil", K(CREME)), C(36, "+14", 320), M("+12"), c(NOIR, t5()), "Inscription"),
    ] }; }),

    fen("lettre-ronde", "Toute ronde", "infolettre newsletter cercle rond tourne inscription mail pastille", () => ({ w: 500, h: 500, wm: 334, hm: 334, c: {}, fen: { anim: "tourbillon", xp: "coin", xc: N, xf: JAUNE, ouv: "defile", pct: 60, freq: "semaine" }, objets: [
      F("ellipse", C(-250, 0, 500, { h: 500 }), C(-167, 0, 334, { h: 334 }), { bg: P3 }, "Rond"), T("LES NOUVELLES · UNE FOIS PAR MOIS · PAS PLUS · ".repeat(3), C(-226, 238, 452, { fs: 19, lh: 1.25, hors: 1 }), C(-155, 160, 310, { fs: 12, lh: 1.25, hors: 1 }), "t5", c(mil, NOIR, ft("Barlow", { gras: "700", ls: 1, cb: { t: "cercle", u: true } }), sansfin("tourne", { dur: 40 })), "Texte en rond"),
      T("On t'écrit ?", C(-160, 128, 320, { fs: 56, lh: 1.02 }), C(-110, 74, 220, { fs: 38, lh: 1.02 }), "t1", c(NOIR, mil), "Titre"), X("formulaire", lettre("affiche", K(P3, 0, R), { bouton: "D'accord" }), C(-140, "+14", 280), C(-100, "+4", 200), c(NOIR, t5()), "Inscription"),
    ] })),

    fen("bon-cadeau", "Bon cadeau", "bon cadeau offrir noël anniversaire ruban noeud offre", () => ({ w: 680, h: 330, wm: 334, hm: 430, c: {}, fen: { anim: "deplie", xp: "dehors" }, objets: [
      F("ticketdents", C(-340, 0, 680, { h: 330 }), C(-167, 0, 334, { h: 430, forme: "sans" }), c({ bg: R, tex: [GRAIN] }, ombre(16, 40)), "Bon"), F("", C(-236, 0, 54, { h: 330 }), C(-27, 0, 54, { h: 132 }), { bg: JAUNE }, "Ruban"), F("noeud", C(-290, 96, 162, { h: 126 }), C(-70, 60, 140, { h: 110 }), c({ bg: JAUNE }, ombre(6, 10, "#00000044"), sansfin("balance", { amp: 2, dur: 3 })), "Nœud"), F("arrondi", C(-231, 136, 44, { h: 46 }), C(-20, 92, 40, { h: 44 }), { bg: "#e0ae1e" }, "Milieu du nœud"),
      T("Bon pour un spectacle", C(-96, 50, 390, { fs: 52, lh: 1.02 }), M(188, { fs: 38, lh: 1.04 }), "t1", c(CL, ft("Lobster")), "Titre"), T("À offrir à quelqu'un qui ne sort jamais, ou à quelqu'un qui ne fait que ça. Valable un an.", C(-94, "+12", 370, { fs: 17.5, lh: 1.45 }), M("+10", { fs: 16.5, lh: 1.42 }), "t5", CL, "Texte"), B("Offrir ce bon", C(-94, "+18", 190, { h: 52 }), M("+18", { w: 190, h: 52 }), bouton(W, N, { rayon: 999 }), "Bouton"),
    ] })),

    fen("etiquette-prix", "Étiquette de prix", "offre promotion soldes réduction étiquette prix rabais pourcent", () => ({ w: 600, h: 320, wm: 334, hm: 330, c: {}, d: { rot: -4 }, m: { rot: -3 }, fen: { anim: "enseigne", xp: "dehors", ouv: "sortie" }, objets: [
      L(C(-330, -240, 110, { h: 390 }), C(-172, -200, 54, { h: 362 }), { pts: [[60, 0], [40, 60], [95, 100]], courbe: true, couleur: W, ep: 3 }, "Ficelle"), F("etiquette", C(-300, 0, 600, { h: 310 }), C(-167, 0, 334, { h: 320 }), c({ bg: JAUNE }, ombre(18, 40)), "Étiquette"),
      T("−30 %", C(-180, 34, 440, { fs: 132, lh: 1 }), C(-84, 56, 240, { fs: 70, lh: 1 }), "t1", c(NOIR, ft("Anton")), "Chiffre"), T("sur tous les abonnements, jusqu'à dimanche soir", C(-176, "+4", 400, { fs: 19, lh: 1.4 }), C(-48, "+4", 200, { fs: 16.5, lh: 1.34 }), "t5", c(NOIR, { gras: "600", equi: "balance" }), "Texte"), B("J'en profite", C(-176, "+16", 180, { h: 52 }), C(-48, "+14", 170, { h: 48 }), bouton(N, JAUNE), "Bouton"),
    ] })),

    fen("dernieres-places", "Dernières places", "urgent dernières places compte à rebours bandes chantier jaune noir", () => ({ w: 640, h: 0, hb: 84, wm: 334, hm: 0, hbm: 66, c: { bg: JAUNE, dep: "hidden" }, fen: { anim: "glitch", xc: N, xf: JAUNE }, objets: [
      F(["biaisbandes", { n: 24, a: 35, e: 25 }], C(-320, 0, 640, { h: 36 }), C(-167, 0, 334, { h: 28, fb: ["biaisbandes", { n: 16, a: 35, e: 25 }] }), { bg: N }, "Bandes du haut"), T("Dernières places", C(-280, 64, 560, { fs: 84, lh: 1 }), M(52, { fs: 52, lh: 1 }), "t1", c(NOIR, mil, ft("Anton", { maj: "uppercase" })), "Titre"),
      X("rebours", { date: dansUnMois(), ct: 46, ctm: 27, gap: 12, gapm: 6, sep: "", cf: N, cc: JAUNE, cp: 9, cl: 50, rayon: 0, lt: 11, lc: JAUNE }, C(-260, "+22", 520, { he: 100 }), M("+18", { he: 72 }), t5(NOIR), "Compte à rebours"), B("Attraper la mienne", C(-125, "+24", 250, { h: 56 }), C(-120, "+20", 240, { h: 54 }), bouton(N, JAUNE), "Bouton"),
      F(["biaisbandes", { n: 24, a: 35, e: 25 }], C(-320, "+48", 640, { h: 36, sous: "Bouton" }), C(-167, "+38", 334, { h: 28, sous: "Bouton", fb: ["biaisbandes", { n: 16, a: 35, e: 25 }] }), { bg: N }, "Bandes du bas"),
    ] })),

    fen("formules", "Trois formules", "soutien adhésion abonnement prix formules mécène membre comparer", () => { const l = [["Coup de main", "30.–", "Ton nom au générique, en tout petit.", W], ["Bonne fée", "80.–", "Le même nom, en plus gros, et deux places.", P3], ["Mécène", "200.–", "On écrit ton nom sur le camion.", JAUNE]]; return { w: 860, h: 0, hb: 44, wm: 334, hm: 0, hbm: 24, c: { bg: V, rayon: 18 }, fen: { anim: "bas", dur: 450 }, objets: [
      T("Soutenir la suite", C(-390, 40, 780, { fs: 48, lh: 1.05 }), M(46, { fs: 33, lh: 1.05 }), "t2", c(CL, mil), "Titre"),
      ...l.flatMap(([t, p, d, bg], i) => { const s = i ? "Carte " + i : "Titre", k = i + 1, x = -390 + i * 266; return [F("", C(x, "+28", 248, { h: 250, sous: "Titre", jusqua: "Bouton " + k, pad: 24 }), C(-153, "+" + (i ? 10 : 18), 306, { h: 120, sous: s, jusqua: "Détail " + k, pad: 14 }), c({ bg, rayon: 12 }, HV({ dy: -6 })), "Carte " + k),
        T(t, C(x + 22, "+22", 204, { fs: 19, lh: 1.3, dans: "Carte " + k }), C(-136, "+12", 176, { fs: 18, lh: 1.3, dans: "Carte " + k }), "t5", c(NOIR, { gras: "700" }), "Nom " + k), T(p, C(x + 22, "+54", 204, { fs: 48, lh: 1.05, dans: "Carte " + k }), C(36, "+10", 104, { fs: 28, lh: 1.1, dans: "Carte " + k }), "t2", c(NOIR), "Prix " + k),
        T(d, C(x + 22, "+6", 204, { fs: 16, lh: 1.42, sous: "Prix " + k, h: 70 }), C(-136, "+4", 270, { fs: 15, lh: 1.38, sous: "Prix " + k }), "t5", NOIR, "Détail " + k), B("Choisir", C(x + 22, "+200", 130, { h: 44, dans: "Carte " + k }), { hide: true, acc: "c", x: -136, y: 0, w: 130, h: 40 }, bouton(N, W, { rayon: 999 }), "Bouton " + k)]; }),
      B("Choisir ma formule", CACHE, M("+18", { h: 50, sous: "Carte 3" }), bouton(W, N, { rayon: 999 }), "Bouton du téléphone"),
    ] }; }),

    fen("coup-de-pouce", "Un coup de pouce", "don soutenir cœur montant dons argent aide", () => ({ w: 540, h: 0, hb: 44, wm: 330, hm: 0, hbm: 34, c: { bg: "#ffe3ef", rayon: 30 }, fen: { anim: "ressort", xc: N }, objets: [
      F("coeur", C(-45, 40, 90, { h: 82 }), C(-36, 32, 72, { h: 66 }), c({ bg: "#e5202e" }, sansfin("coeur")), "Cœur"), T("Un coup de pouce ?", C(-230, 142, 460, { fs: 46, lh: 1.04 }), M(114, { fs: 34, lh: 1.05 }), "t2", c(NOIR, mil), "Titre"), T("Chaque franc paie du bois, du tissu, de l'essence et beaucoup de café.", C(-190, "+10", 380, { fs: 17.5, lh: 1.42 }), C(-135, "+8", 270, { fs: 16.5, lh: 1.42 }), "t5", c(NOIR, mil), "Texte"),
      ...["10.–", "20.–", "50.–", "100.–"].map((t, i) => B(t, C(-210 + i * 108, "+26", 96, { h: 54, sous: "Texte" }), C(-150 + (i % 2) * 154, "+" + (i < 2 ? 20 : 82), 146, { h: 52, sous: "Texte" }), c({ bg: W, color: N, gras: "700", rayon: 14, bd: { e: 2, c: N } }, HV({ bg: N, color: W })), "Montant " + (i + 1))), B("Un autre montant", C(-110, "+18", 220, { h: 30, sous: "Montant 1" }), C(-110, "+14", 220, { h: 30, sous: "Montant 4" }), c({ color: N, gras: "600", deco: "underline" }, HV({ color: "#e5202e" })), "Autre"),
    ] })),
  ], "Offres et lettre d'information");

  ajouteModeles(FAM, [
    fen("invitation", "Carton d'invitation", "rsvp invitation réponse mariage fête présence anniversaire vernissage", () => ({ w: 540, h: 0, hb: 14, wm: 334, hm: 0, hbm: 7, c: { bg: "#fffdf4", tex: [GRAIN] }, fen: { anim: "deplie", xc: N }, objets: [
      F(["cadrebancal", { e: 12 }], C(-256, 14, 512, { h: 300, jusqua: "Formulaire", pad: 34 }), C(-160, 7, 320, { h: 300, jusqua: "Formulaire", pad: 31 }), { bg: P3 }, "Cadre"), T("Tu viens ?", C(-200, 62, 400, { fs: 78, lh: 1 }), C(-130, 46, 260, { fs: 58, lh: 1 }), "t1", c(mil, ft("Caveat", { color: R, gras: "700" })), "Titre"), T("Samedi dès 18 h, il y aura de la soupe, des amis et un film sur le mur du voisin.", C(-190, "+6", 380, { fs: 18, lh: 1.45 }), C(-126, "+4", 252, { fs: 16.5, lh: 1.42 }), "t5", c(NOIR, mil), "Texte"),
      X("formulaire", form("minimal", K("#fffdf4", 0, R), [{ type: "radio", l: "Ta réponse", opts: "Oui, évidemment\nNon, je boude", req: true, st: "carte" }, { type: "compteur", l: "On sera", min: 1, max: 12, val: "2", w: 6 }, { type: "texte", l: "Prénom", req: true, w: 6 }], "Répondre", { objet: "Réponse à l'invitation", cf: R + "1f" }, { pf: R + "1f", cf: W, cb: R }), C(-190, "+22", 380), C(-126, "+18", 252), c(NOIR, t5()), "Formulaire"),
    ] })),

    fen("rappel", "On t'appelle ?", "téléphone rappel appel numéro contact parler moment", () => ({ w: 700, h: 340, hb: 46, wm: 334, hm: 0, hbm: 34, c: { bg: V, dep: "hidden" }, fen: { anim: "droite", dur: 450 }, objets: [
      F("bullecri", C(-340, 40, 290, { h: 250, rot: -8 }), C(-150, 26, 124, { h: 108, rot: -8 }), c({ bg: JAUNE }, sansfin("tremble", { dur: 1.4, repos: 60 })), "Bulle"), T("dring", C(-320, 124, 250, { fs: 60, lh: 1, rot: -8 }), C(-142, 64, 106, { fs: 27, lh: 1, rot: -8 }), "t1", c(mil, NOIR, ft("Bangers"), sansfin("tremble", { dur: 1.4, repos: 60 })), "Sonnerie"),
      T("On t'appelle ?", C(0, 50, 310, { fs: 46, lh: 1.02 }), C(-10, 44, 160, { fs: 32, lh: 1.02 }), "t2", CL, "Titre"), X("formulaire", form("bancal", K(V, 1, JAUNE), [Object.assign({ w: 12 }, { type: "tel", l: "Ton numéro", req: true }), { type: "radio", l: "Plutôt", opts: "Matin\nMidi\nSoir", st: "seg", val: "Midi" }], "Rappelez-moi", { objet: "À rappeler" }), C(0, "+18", 300), M(156), c(CL, t5()), "Formulaire"),
    ] })),

    fen("avis", "Ton avis", "avis note étoiles commentaire retour public satisfaction", () => ({ w: 520, h: 0, hb: 44, wm: 334, hm: 0, hbm: 34, c: { bg: "#fff3c4" }, bords: { bas: { type: "vague", amp: 10, n: 7 } }, fen: { anim: "tombe", xc: N, ouv: "sortie" }, objets: [
      T("Alors,<br>c'était comment ?", C(-210, 44, 420, { fs: 50, lh: 1.02 }), M(38, { fs: 36, lh: 1.03 }), "t2", c(NOIR, ft("Shrikhand")), "Titre"), X("formulaire", form("cirque", K("#fff3c4", 0, R), [{ type: "note", l: "Ta note", req: true }, { type: "zone", l: "Un mot pour la troupe", rows: 3 }], "Envoyer mon avis", { objet: "Un avis" }), C(-210, "+18", 420), M("+14"), c(NOIR, t5()), "Formulaire"),
    ] })),

    fen("sondage", "Petit vote", "sondage vote question choix réponses jury public", () => ({ w: 520, h: 0, hb: 44, wm: 334, hm: 0, hbm: 34, c: { bg: N, bd: { e: 2, c: R } }, fen: { anim: "retourne" }, objets: [
      S("Petit vote", C(-210, 42, 300), M(36), { color: R }), T("Quel spectacle<br>veux-tu revoir ?", C(-210, "+10", 420, { fs: 40, lh: 1.05 }), M("+8", { fs: 31, lh: 1.06 }), "t2", CL, "Question"), X("formulaire", form("neon", K(N, 1, R), [{ type: "radio", l: "", nomm: "Spectacle", opts: "Celui avec la baignoire\nCelui dans la forêt\nLe tout premier\nLe prochain, tant qu'à faire", st: "carte", req: true }], "Voter", { objet: "Vote" }), C(-210, "+16", 420), M("+14"), c(CL, t5()), "Formulaire"),
    ] })),

    fen("rendez-vous", "Prendre rendez-vous", "rendez-vous date heure calendrier réserver créneau visite", () => ({ w: 560, h: 0, hb: 44, wm: 334, hm: 0, hbm: 34, c: { bg: W, rayon: 20 }, fen: { anim: "bas", xc: N }, objets: [
      F("arrondi", C(-236, 44, 78, { h: 78 }), C(-150, 36, 58, { h: 58 }), { bg: R }, "Feuille de calendrier"), T(String(new Date(Date.now() + 2 * 864e5).getDate()), C(-236, 60, 78, { fs: 42, lh: 1.1, hors: 1 }), C(-150, 48, 58, { fs: 30, lh: 1.1, hors: 1 }), "t2", c(CL, mil), "Jour"), T("On se voit quand ?", C(-138, 50, 360, { fs: 38, lh: 1.05 }), C(-78, 38, 230, { fs: 28, lh: 1.05 }), "t2", NOIR, "Titre"), T("Une demi-heure, autour d'un café.", C(-138, "+4", 360, { fs: 17, lh: 1.4 }), C(-78, "+2", 210, { fs: 15.5, lh: 1.35 }), "t5", NOIR, "Texte"),
      X("formulaire", form("galet", K(W, 0, R), [{ type: "date", l: "Le jour", min: "auj", req: true, w: 6 }, { type: "choix", l: "L'heure", opts: "9 h\n11 h\n14 h\n16 h", req: true, w: 6 }, Object.assign({}, NOM, { w: 6 }), Object.assign({}, MAIL, { w: 6 })], "Bloquer ce moment", { objet: "Rendez-vous", cf: R + "1a", cb: R }), C(-236, "+28", 472), M("+24"), c(NOIR, t5()), "Formulaire"),
    ] })),

    fen("prochaines-dates", "Les prochaines dates", "agenda dates calendrier tournée programme billets liste", () => ({ w: 720, h: 0, hb: 44, wm: 340, hm: 0, hbm: 34, c: { bg: N, bd: { e: 1, c: P3 + "66" } }, fen: { anim: "store" }, objets: [
      T("Prochaines dates", C(-310, 40, 620, { fs: 46, lh: 1.05 }), M(34, { fs: 33, lh: 1.05 }), "t2", CL, "Titre"), X("agenda", dates("lignes", 3, { suit: true, m: { prix: 0, st: 0, cat: 0, txt: 0 }, tt: 23, ttm: 20, pad: 16 }), C(-310, "+20", 620), M("+14", { he: 510 }), c(CL, t5()), "Dates"), B("Toutes les dates →", C(-310, "+18", 220, { h: 34 }), M("+14", { w: 200, h: 34 }), c({ color: P3, gras: "600", align: "left" }, HV({ dx: 6, color: W })), "Toutes les dates"),
    ] })),

    fen("reserver", "Réserver des places", "réservation places billets tarif nombre spectacle formulaire cirque", () => ({ w: 540, h: 0, hb: 46, wm: 334, hm: 0, hbm: 36, c: { bg: CREME }, bords: { haut: { type: "zigzag", amp: 9, n: 26 }, bas: { type: "zigzag", amp: 9, n: 26 } }, fen: { anim: "bas", dur: 450, xc: N }, objets: [
      F("chapiteau", C(-40, 42, 80, { h: 60 }), C(-32, 34, 64, { h: 48 }), { bg: ROUGE }, "Chapiteau"), T("Combien vous êtes ?", C(-220, 112, 440, { fs: 42, lh: 1.05 }), M(90, { fs: 32, lh: 1.05 }), "t2", c(mil, ft("Rye", { color: ROUGE })), "Titre"),
      X("formulaire", form("cirque", K(CREME, 0, ROUGE), [{ type: "choix", l: "Représentation", opts: "Vendredi, 20 h\nSamedi, 20 h\nDimanche, 17 h", req: true }, { id: "a", type: "compteur", l: "Adultes", min: 0, max: 10, val: "2", w: 6 }, { id: "b", type: "compteur", l: "Enfants", min: 0, max: 10, val: "0", w: 6 }, MAIL], "Réserver", { objet: "Réservation" }), C(-210, "+20", 420), M("+16"), c(NOIR, t5()), "Formulaire"),
    ] })),

    fen("stage", "Page de cahier", "stage atelier cours école cahier inscription enfants été", () => ({ w: 540, h: 0, hb: 0, wm: 334, hm: 0, hbm: 0, c: {}, d: { rot: -1 }, fen: { anim: "feuille", xc: N }, objets: [
      F("", C(-270, 0, 540, { h: 400, jusqua: "Formulaire", pad: 50 }), C(-167, 0, 334, { h: 400, jusqua: "Formulaire", pad: 40 }), c({ bg: "#fdfcf3", tex: [{ t: "lignes", a: 0, tl: 30, ep: 2, f: 13 }] }, ombre(14, 36)), "Page"), F("", C(-206, 0, 2, { h: 400, jusqua: "Formulaire", pad: 50 }), C(-140, 0, 2, { h: 400, jusqua: "Formulaire", pad: 40 }), { bg: "#ff6b81" }, "Marge"),
      T("Stage d'été", C(-186, 36, 400, { fs: 58, lh: 1 }), C(-126, 30, 270, { fs: 43, lh: 1 }), "t1", c(ft("Patrick Hand", { color: "#24408e" })), "Titre"), T("Cinq jours pour apprendre à tomber proprement. Dès 7 ans, goûter compris.", C(-186, "+6", 390, { fs: 21, lh: 1.4 }), C(-126, "+6", 262, { fs: 19, lh: 1.35 }), "t5", c(ft("Patrick Hand", { color: N })), "Texte"),
      X("formulaire", form("croquis", K("#fdfcf3", 0, "#24408e"), [{ type: "texte", l: "Prénom de l'enfant", req: true, w: 7 }, { type: "nombre", l: "Âge", min: 4, max: 99, w: 5 }, { type: "tel", l: "Téléphone d'un adulte", req: true }], "Inscrire", { objet: "Inscription au stage" }), C(-186, "+14", 400), C(-126, "+12", 268), c(NOIR, t5()), "Formulaire"),
    ] })),
  ], "Réserver et répondre");

  ajouteModeles(FAM, [
    fen("cinema", "Au cinéma", "vidéo film bande-annonce teaser plein écran noir projection", () => { const [a] = im(1, 6); return Object.assign({ c: { bg: "#050308" }, fen: { marge: 0, anim: "tele", xt: 46 }, objets: [
      F("ellipse", C(-700, -420, 1400, mi({ h: 840 })), C(-260, -240, 520, mi({ h: 480 })), { deg: { t: "rad", x: 50, y: 50, c1: "#9781ff40", p1: 5, c2: "#9781ff00", p2: 50 } }, "Lueur"), X("film", film(a), C(-440, -290, 880, mi({ h: 496 })), C(-180, -130, 360, mi({ h: 204 })), {}, "Vidéo"), T("La bande-annonce", C(-440, 226, 560, mi({ fs: 30, lh: 1.2 })), C(-180, 96, 360, mi({ fs: 24, lh: 1.2 })), "t2", CL, "Titre"), B("Réserver →", C(260, 224, 180, mi({ h: 46 })), C(-180, 142, 160, mi({ h: 46 })), c({ color: W, gras: "600", bd: { e: 2, c: W } }, HV({ bg: W, color: N })), "Bouton"),
    ] }, PLEIN); }),

    fen("video-debout", "Vidéo debout", "vidéo verticale story téléphone reel tiktok instagram portrait", () => { const [a] = im(1, 2, "debout"); return { w: 320, h: 590, wm: 300, hm: 550, c: { bg: N, rayon: 40, bd: { e: 8, c: "#26222f" } }, fen: { anim: "bas", dur: 500, xp: "dehors" }, objets: [
      X("film", film(a, { pt: 64 }), C(-152, 0, 304, { h: 574 }), C(-142, 0, 284, { h: 534 }), { rayon: 32 }, "Vidéo"), F("gelule", C(-40, 12, 80, { h: 22 }), C(-38, 11, 76, { h: 20 }), { bg: N }, "Encoche"), F("", C(-152, 400, 304, { h: 174 }), C(-142, 370, 284, { h: 164 }), { deg: { a: 180, c1: "#0b0a1000", c2: "#0b0a10e6" }, rayons: [0, 0, 32, 32] }, "Ombre"),
      T("En coulisses", C(-130, 462, 230, { fs: 25, lh: 1.15 }), C(-122, 428, 220, { fs: 23, lh: 1.15 }), "t3", CL, "Titre"), T("Trente secondes avant d'entrer en piste", C(-130, "+4", 220, { fs: 15, lh: 1.35 }), C(-122, "+4", 210, { fs: 14.5, lh: 1.35 }), "t5", CL, "Texte"), F("coeur", C(100, 478, 32, { h: 30 }), C(92, 442, 30, { h: 28 }), c({ bg: R }, sansfin("coeur")), "Cœur"),
    ] }; }),

    fen("diaporama", "Diaporama plein écran", "galerie photos diaporama plein écran album images visionneuse", () => Object.assign({ c: { bg: N }, fen: { marge: 0, anim: "zoom", xt: 46, xc: N, xf: W }, objets: [
      X("galerie", { items: im(6, 6).map((src, i) => ({ src, t: ["La montée", "Le filage", "Dix minutes avant", "Ce soir-là", "Le salut", "Le démontage"][i] })), mode: "diapo", fit: "cover", fleches: true, points: true, clic: "rien" }, C(-620, -350, 1240, mi({ h: 620 })), C(-195, -270, 390, mi({ h: 480 })), {}, "Diaporama"), T("Une saison en six images", C(-620, 292, 800, mi({ fs: 24, lh: 1.25 })), C(-175, 236, 350, mi({ fs: 20, lh: 1.25 })), "t4", CL, "Légende"),
    ] }, PLEIN)),

    fen("avant-apres", "Avant, après", "avant après comparer curseur glisser travaux transformation", () => { const a = im(2, 6); return { w: 860, h: 0, hb: 34, wm: 340, hm: 0, hbm: 28, c: { bg: W }, fen: { anim: "retourne", xp: "coin", xc: W, xf: R }, objets: [
      X("cp-avantapres", { a: a[0], b: a[1], altA: "Avant", altB: "Après", pos: 50, la: "Avant", lb: "Après", trait: W, ep: 3, ef: R, ec: W }, C(-430, 0, 860, { h: 470 }), C(-170, 0, 340, { h: 260 }), {}, "Avant et après"), T("Trois semaines de travaux", C(-390, "+22", 480, { fs: 34, lh: 1.1 }), M("+18", { fs: 27, lh: 1.1 }), "t2", NOIR, "Titre"), T("Tire la poignée : le plancher a changé, pas le courant d'air.", C(90, "+2", 300, { fs: 17, lh: 1.4, dans: "Titre" }), M("+6", { fs: 16, lh: 1.4 }), "t5", NOIR, "Texte"),
    ] }; }),

    fen("portrait", "Portrait", "portrait artiste biographie équipe personne rôle réseaux", () => { const [a] = im(1, 1, "portrait"); return { w: 760, h: 440, wm: 334, hm: 0, hbm: 34, c: { bg: P3 }, fen: { anim: "porte", xc: N, xf: P3 }, objets: [
      I(a, C(-380, 0, 320, { h: 440 }), C(-167, 0, 334, { h: 260 }), {}, "Portrait"), F("", C(-84, 60, 250, { h: 42, rot: -3 }), C(-150, 240, 210, { h: 38, rot: -3 }), { bg: JAUNE }, "Étiquette"), T("Acrobate, autrice", C(-68, 68, 220, { fs: 18, lh: 1.4, rot: -3 }), C(-138, 247, 190, { fs: 16, lh: 1.4, rot: -3 }), "t5", c(NOIR, { gras: "700" }), "Rôle"),
      T("Camille Roy", C(-24, 124, 370, { fs: 56, lh: 1.02 }), M(296, { fs: 42, lh: 1.02 }), "t2", NOIR, "Nom"), T("Elle a appris à marcher sur les mains avant d'apprendre à lire. Depuis, elle fait les deux, parfois en même temps.", C(-24, "+12", 350, { fs: 18, lh: 1.45 }), M("+10", { fs: 16.5, lh: 1.42 }), "t5", NOIR, "Texte"), X("reseaux", reseaux(40, N, P3), C(-24, "+20", large(40)), M("+16", { w: large(40) }), {}, "Réseaux"),
    ] }; }),

    fen("polaroids", "Polaroïds éparpillés", "polaroid photos instantanées souvenirs album table éparpillé", () => { const l = im(3, 5), q = [[-370, 40, 260, -7, -150, 20, 178, -7, "le matin"], [-120, 0, 270, 3, -22, 150, 180, 6, "le filage"], [130, 54, 250, 8, -156, 296, 176, -3, "le soir"]]; return { w: 780, h: 440, wm: 334, hm: 540, c: {}, fen: { anim: "aucune", xp: "dehors", xf: "#0b0a10cc" }, objets: q.flatMap(([x, y, w, r, xm, ym, wm, rm, t], i) => { const e = entre("tombe", { dy: -260, dur: .7, del: .15 + i * .25 }), h = Math.round(w * 1.2), hm = Math.round(wm * 1.2); return [
      F("", C(x, y, w, { h, rot: r }), C(xm, ym, wm, { h: hm, rot: rm }), c({ bg: "#fbfaf5" }, ombre(12, 26, "#00000066"), e), "Cadre " + (i + 1)), I(l[i], C(x + w * .065, y + w * .065 + 4, w * .87, { h: w * .87, rot: r }), C(xm + wm * .065, ym + wm * .065 + 3, wm * .87, { h: wm * .87, rot: rm }), e, "Photo " + (i + 1)), T(t, C(x, y + w * .99, w, { fs: 30, lh: 1.2, rot: r }), C(xm, ym + wm * .985, wm, { fs: 22, lh: 1.2, rot: rm }), "t5", c(NOIR, mil, ft("Caveat", { gras: "700" }), e), "Légende " + (i + 1))]; }) }; }),

    fen("vinyle", "Écouter le disque", "musique vinyle disque album son écouter lecteur bande-son", () => { const [a] = im(1, 10); return { w: 700, h: 320, wm: 334, hm: 0, hbm: 34, c: { bg: "#241a12", dep: "hidden" }, fen: { anim: "droite", dur: 600 }, objets: [
      F(["cible", { n: 10 }], C(-250, 30, 260, { h: 260 }), C(-50, 30, 180, { h: 180 }), c({ bg: "#0b0a10" }, sansfin("tourne", { dur: 6 })), "Disque"), F("ellipse", C(-250, 30, 260, { h: 260 }), C(-50, 30, 180, { h: 180 }), { bg: "#0b0a10e6" }, "Vinyle"), F("ellipse", C(-162, 118, 84, { h: 84 }), C(11, 91, 58, { h: 58 }), { bg: "#ff7a3d" }, "Étiquette du disque"), F("ellipse", C(-126, 154, 12, { h: 12 }), C(36, 116, 8, { h: 8 }), { bg: "#241a12" }, "Trou"),
      I(a, C(-330, 30, 200, { h: 260 }), C(-147, 30, 180, { h: 180 }), ombre(6, 20, "#00000088"), "Pochette"), T("La bande-son", C(40, 46, 290, { fs: 42, lh: 1.05 }), M(232, { fs: 34, lh: 1.05 }), "t2", c({ color: "#ffe3c2" }, ft("DM Serif Display")), "Titre"), T("Douze titres, dont un enregistré sous la pluie.", C(40, "+8", 280, { fs: 17, lh: 1.42 }), M("+8", { fs: 16.5, lh: 1.42 }), "t5", { color: "#ffe3c2" }, "Texte"), X("son", { src: "", titre: "Premier morceau", tt: 16, tc: "#ff7a3d" }, C(40, "+18", 280, { he: 76 }), M("+14", { he: 76 }), t5({ color: "#ffe3c2" }), "Lecteur"),
    ] }; }),

    fen("planche-contact", "Planche contact", "photos planche contact argentique pellicule choix noir blanc tirage", () => { const l = im(8, 2); return { w: 760, h: 0, hb: 34, wm: 334, hm: 0, hbm: 30, c: { bg: "#0e0d12" }, fen: { anim: "zoom", dur: 400 }, objets: [
      ...l.map((x, i) => I(x, C(-340 + (i % 4) * 172, 40 + Math.floor(i / 4) * 132, 164, { h: 116 }), C(-150 + (i % 2) * 154, 40 + Math.floor(i / 2) * 104, 146, { h: 94 }), c({ fil: { gris: 100, con: 112 } }, HV({ fil: { gris: 0 } })), "Vue " + (i + 1))),
      F("ellipse", C(-10, 28, 188, { h: 138, rot: -6 }), C(-8, 134, 168, { h: 112, rot: -6 }), { bd: { e: 5, c: "#ff3b30" } }, "Rond rouge"), F("croix", C(-302, 200, 84, { h: 84, rot: 6 }), C(-112, 262, 70, { h: 70, rot: 6 }), { bg: "#ff3b30" }, "Croix rouge"), T("celle-là !", C(120, "+14", 220, { fs: 38, lh: 1.1, rot: -4, sous: "Vue 8" }), C(-150, "+12", 230, { fs: 31, lh: 1.1, rot: -4, sous: "Vue 8" }), "t5", ft("Permanent Marker", { color: "#ff3b30" }), "Mot"), B("Toute la série", C(-340, "+18", 180, { h: 48, sous: "Vue 8" }), C(-150, "+14", 170, { h: 48 }), bouton(W, N), "Bouton"),
    ] }; }),

    fen("citation", "Une phrase, c'est tout", "citation phrase presse critique guillemets typographie grand", () => ({ w: 820, h: 0, hb: 62, wm: 334, hm: 0, hbm: 46, c: { bg: R, dep: "hidden" }, fen: { anim: "iris", dur: 800 }, objets: [
      F("guillemets", C(-380, 30, 250, { h: 200 }), C(-154, 26, 130, { h: 104 }), { bg: "#ffffff2e" }, "Guillemets"), T("On est entrés en retard, on est ressortis en larmes, et il neigeait.", C(-330, 100, 660, { fs: 48, lh: 1.14 }), M(96, { fs: 32, lh: 1.16 }), "t2", c(CL, ft("DM Serif Display", { ital: "italic", equi: "balance" }), lettres({ e: { t: "fondu", ecart: 18, dur: .6 }, par: "mots" })), "Phrase"), T("Une spectatrice, dans le bus du retour", C(-330, "+26", 500, { fs: 18, lh: 1.4 }), M("+18", { fs: 16, lh: 1.4 }), "t5", c(CL, { gras: "600" }), "Signature"),
    ] })),
  ], "Images, vidéos et son");

  ajouteModeles(FAM, [
    fen("tiroir-gauche", "Tiroir de travers", "menu tiroir volet gauche navigation latéral liens réseaux penché", () => ({ w: 400, wm: 318, d: { fp: "mg", hv: 100 }, m: { fp: "mg", hv: 100 }, c: { bg: P3 }, bords: { droite: { type: "penche", inc: 60 } }, fen: { anim: "gauche", dur: 400, part: "retour", marge: 0, xp: "g", xc: N }, objets: [
      T("Nom du site", G(40, 76, 290, { fs: 36, lh: 1.08 }), G(30, 64, 230, { fs: 29, lh: 1.1 }), "t1", NOIR, "Nom du site"), X("menu", { items: menuDuSite(), sens: "v", gap: 2, py: 9, px: 12, ef: "glisse", ec: V, cs: W }, G(28, "+24", 280, { fs: 23, lh: 1.3 }), G(18, "+18", 236, { fs: 20, lh: 1.3 }), c(NOIR, { gras: "600" }), "Menu"),
      X("reseaux", reseaux(42, N, P3), G(40, "+30", large(42)), G(30, "+24", large(42)), {}, "Réseaux"),
    ] })),

    fen("menu-plein", "Menu en grand", "menu navigation plein écran grand géant liens étoile", () => Object.assign({ c: { bg: R, dep: "hidden" }, fen: { marge: 0, anim: "store", dur: 700, part: "retour", xt: 52, xc: N, xf: JAUNE }, objets: [
      F("etoilebancale", C(60, -380, 760, mi({ h: 760 })), C(-60, -60, 420, mi({ h: 420 })), c({ bg: "#ffffff26" }, sansfin("tourne", { dur: 70 })), "Étoile"), T("Nom du site", C(-560, 30, 700, { fs: 22, lh: 1.3 }), C(-165, 26, 260, { fs: 19, lh: 1.3 }), "t5", c(CL, { gras: "700" }), "Nom du site"),
      X("menu", { items: menuDuSite(), sens: "v", gap: 0, py: 3, ef: "barre", ec: N, ee: 7 }, C(-560, "+14", 800, { fs: 56, lh: 1.14 }), C(-165, "+14", 330, { fs: 35, lh: 1.2 }), { st: "t1", color: W }, "Menu"), X("reseaux", reseaux(46, N, W), C(560 - large(46), -76, large(46), { accy: "b" }), C(-165, -66, large(46), { accy: "b" }), {}, "Réseaux"),
    ] }, PLEIN)),

    fen("feuille-bas", "Feuille qui monte", "panneau bas feuille actions réserver partager écrire choisir téléphone", () => { const l = [["ticket", 46, 30, "Réserver", "Choisir sa date et ses places", JAUNE], ["avion", 42, 36, "Partager", "L'envoyer à quelqu'un", P3], ["enveloppe", 42, 30, "Nous écrire", "On répond même le dimanche", "#ffb3e6"]]; return { w: 760, h: 0, hb: 40, wm: 390, hm: 0, hbm: 30, d: { fp: "bc" }, m: { lp: true, fp: "bc" }, c: { bg: "#fffdf8", rayons: [30, 30, 0, 0] }, fen: { anim: "bas", dur: 400, part: "retour", marge: 0, xc: N }, objets: [
      F("gelule", C(-32, 12, 64, { h: 6 }), C(-28, 10, 56, { h: 5 }), { bg: P3 }, "Poignée"), T("On fait quoi ?", C(-330, 40, 600, { fs: 42, lh: 1.05 }), C(-165, 32, 290, { fs: 32, lh: 1.05 }), "t2", NOIR, "Titre"),
      ...l.flatMap(([f, w, h, t, d, bg], i) => { const k = i + 1, x = -330 + i * 226, e = entre("monte", { dy: 40, dur: .5, del: .15 + i * .1 }); return [F("arrondi", C(x, "+24", 208, { h: 190, sous: "Titre", jusqua: ["Mots 1", "Mots 2", "Mots 3"], pad: 20 }), C(-165, "+" + (i ? 10 : 16), 330, { h: 84, sous: i ? "Carte " + i : "Titre", jusqua: "Mots " + k, pad: 14 }), c({ bg }, e), "Carte " + k),
        F(f, C(x + 20, "+22", w, { h, dans: "Carte " + k }), C(-147, "+24", w, { h, dans: "Carte " + k }), c({ bg: N }, e), "Dessin " + k), B(t, C(x + 20, "+70", 176, { h: 32, fs: 22, dans: "Carte " + k }), C(-85, "+13", 240, { h: 28, fs: 20, dans: "Carte " + k }), c({ color: N, gras: "700", align: "left" }, e, HV({ dx: 5 })), t), T(d, C(x + 20, "+104", 172, { fs: 15.5, lh: 1.35, dans: "Carte " + k }), C(-85, "+42", 236, { fs: 15, lh: 1.35, dans: "Carte " + k }), "t5", c(NOIR, e), "Mots " + k)]; }),
    ] }; }),

    fen("volet-infos", "Volet des infos pratiques", "infos pratiques volet droite accès horaires tram parking questions accordéon", () => ({ w: 470, wm: 340, d: { fp: "md", hv: 100 }, m: { fp: "md", hv: 100 }, c: { bg: CREME }, bords: { gauche: { type: "vague", amp: 12, n: 9 } }, fen: { anim: "droite", dur: 400, part: "retour", marge: 0, xc: N }, objets: [
      F("repere", C(-176, 58, 42, { h: 56 }), C(-132, 52, 34, { h: 45 }), c({ bg: R }, entre("tombe", { dy: -120, del: .35, dur: .7 })), "Repère"), T("Venir nous voir", C(-118, 62, 290, { fs: 38, lh: 1.05 }), C(-86, 58, 216, { fs: 27, lh: 1.06 }), "t2", NOIR, "Titre"), T("Place du Marché 1, au fond de la cour.<br>Ouverture des portes une heure avant.", C(-176, "+14", 360, { fs: 17, lh: 1.45 }), C(-132, "+12", 270, { fs: 16, lh: 1.42 }), "t5", NOIR, "Adresse"),
      X("accordeon", { items: [["En tram ou en bus", "Arrêt Marché, puis deux minutes à pied. Le dernier tram repart à minuit vingt."], ["En voiture", "Le parking de la gare est à cinq minutes. Devant la salle, c'est réservé aux vélos et aux camions de cirque."], ["En fauteuil roulant", "Tout est de plain-pied. Écris-nous avant, on te garde une place au bon endroit."], ["Avec des enfants", "Oui ! Il y a des coussins, un coin calme et des casques anti-bruit."]].map(([t, texte], i) => ({ t, texte, ouvert: !i })), un: true, signe: "plus", traits: true, gap: 0, px: 0, py: 15, tt: 20, be: 1, bc: "#0b0a1040", sc: R, ct: 16.5 }, C(-176, "+18", 370), C(-132, "+14", 274, { he: 300 }), c(NOIR, { st: "t4" }), "Questions"),
      B("Voir l'itinéraire", C(-176, "+24", 190, { h: 50 }), C(-132, "+20", 180, { h: 48 }), bouton(N, CREME, { rayon: 999 }), "Bouton"),
    ] })),

    fen("plan-acces", "Plan d'accès", "plan carte accès adresse itinéraire lieu venir salle", () => ({ w: 860, h: 480, wm: 340, hm: 0, hbm: 14, c: { bg: P3 }, fen: { anim: "zoom", xc: N, xf: JAUNE, xp: "coin" }, objets: [
      X("plan", { adresse: "", lat: 46.2044, lon: 6.1432, zoom: 14 }, C(-430, 0, 860, { h: 480 }), C(-170, 0, 340, { h: 260 }), {}, "Plan"), F("bancal", C(-400, 40, 320, { h: 260, jusqua: "Bouton", pad: 66 }), C(-170, 226, 340, { h: 220, jusqua: "Bouton", pad: 54 }), c({ bg: JAUNE }, ombre(10, 30)), "Étiquette"),
      T("C'est là", C(-364, 76, 250, { fs: 48, lh: 1 }), C(-140, 258, 270, { fs: 39, lh: 1 }), "t2", NOIR, "Titre"), T("Place du Marché 1, au fond de la cour, derrière la porte bleue qui grince.", C(-364, "+10", 240, { fs: 17, lh: 1.42 }), C(-140, "+8", 270, { fs: 16.5, lh: 1.42 }), "t5", NOIR, "Adresse"), B("M'y emmener", C(-364, "+16", 170, { h: 48 }), C(-140, "+14", 170, { h: 48 }), bouton(N, JAUNE), "Bouton"),
    ] })),
  ], "Volets et menus");

  const biscuit = (w, trous) => { const c0 = w / 2, pts = Array.from({ length: 180 }, (_, i) => { const a = i * Math.PI / 90; let r = c0 * (.965 + .02 * Math.sin(a * 9) + .012 * Math.sin(a * 17 + 1)); trous.forEach(([deg, d, b]) => { const f = a - deg * Math.PI / 180, D = d * c0, u = (b * c0) ** 2 - (D * Math.sin(f)) ** 2; if (Math.cos(f) > 0 && u > 0) r = Math.min(r, D * Math.cos(f) - Math.sqrt(u)); }); return [c0 + Math.cos(a) * r, c0 + Math.sin(a) * r]; }); return FormesBanque.forme({ fait: () => [pts], v: {}, reg: [], t: w }, {}, [w, w]); };      // un rond pas très rond, croqué : chaque coup de dents, son angle, sa distance, sa taille
  const MORDU = [[-62, .98, .2], [-38, .96, .24], [-14, 1, .19]], BANDE = { d: { lp: true, fp: "bc" }, m: { lp: true, fp: "bc" } };
  ajouteModeles(FAM, [
    fen("bandeau-defile", "Bandeau qui défile", "bandeau bas défilant texte annonce nouvelle barre", () => Object.assign({ h: 58, wm: 390, hm: 50, c: { bg: JAUNE }, bords: { haut: { type: "penche", inc: 12 } }, fen: { ouv: "arrivee", freq: "ferme", libre: true, anim: "bas", dur: 500, marge: 0, xc: JAUNE, xf: N, xt: 32 }, objets: [
      X("defilant", { texte: "Nouvelle date, samedi à 17 h\nIl reste des places au premier rang\nAmène quelqu'un", sep: "✺", vitesse: 60, gap: 34 }, MSX.E(18, { fs: 21, lh: 1.4 }), MSX.Em(15, { fs: 17, lh: 1.4 }), c(NOIR, ft("Anton", { ls: .5 })), "Texte qui défile"),
    ] }, BANDE)),

    fen("bandeau-rebours", "Bandeau et compte à rebours", "bandeau bas compte à rebours ouverture billetterie bientôt", () => Object.assign({ h: 104, wm: 390, hm: 0, hbm: 20, c: { bg: V }, bords: { haut: { type: "penche", inc: -16 } }, fen: { ouv: "arrivee", delai: 2, freq: "jour", libre: true, anim: "bas", dur: 500, marge: 0 }, objets: [
      T("La billetterie ouvre dans", C(-560, -12, 330, mi({ fs: 26, lh: 1.15 })), C(-165, 26, 280, { fs: 21, lh: 1.15 }), "t2", CL, "Titre"), X("rebours", { date: dansUnMois(), ct: 32, ctm: 27, gap: 10, gapm: 8, sep: "", cf: "#ffffff1f", cc: W, cp: 6, cl: 62, rayon: 6, lt: 11, lc: W, al: "g" }, C(-190, -24, 360, mi({ he: 66 })), C(-165, "+12", 330, { he: 62 }), t5(CL), "Compte à rebours"),
      B("Me prévenir", C(350, -18, 170, mi({ h: 48 })), C(-165, "+14", 170, { h: 46 }), bouton(JAUNE, N, { rayon: 999 }), "Bouton"),
    ] }, BANDE)),

    fen("notification", "Notification", "notification téléphone message alerte coin discret arrive repart", () => ({ w: 390, h: 0, hb: 18, wm: 358, hm: 0, hbm: 16, d: { fp: "hd" }, m: { fp: "hc" }, c: { bg: W, rayon: 26, omb: { x: 0, y: 12, f: 40, c: "#00000059" } }, fen: { ouv: "arrivee", delai: 3, freq: "jour", auto: 9, libre: true, anim: "haut", dur: 500, part: "retour", xc: N, xt: 30 }, objets: [
      F("carrond", C(-177, 18, 54, { h: 54 }), C(-163, 16, 50, { h: 50 }), { bg: R }, "Icône"), F("etoilebancale", C(-166, 28, 32, { h: 32 }), C(-153, 26, 30, { h: 30 }), c({ bg: W }, entre("tourne", { dur: 1.2, del: .4 })), "Étoile"), T("Nom du site", C(-108, 16, 230, { fs: 15, lh: 1.35 }), C(-100, 14, 210, { fs: 14.5, lh: 1.35 }), "t5", c(NOIR, { gras: "700" }), "Nom du site"),
      T("Il reste trois places pour ce soir. Tu viens ?", C(-108, "+1", 270, { fs: 16.5, lh: 1.35 }), C(-100, "+1", 250, { fs: 16, lh: 1.35 }), "t5", NOIR, "Message"), B("Je prends →", C(-108, "+6", 130, { h: 26, fs: 16 }), C(-100, "+6", 130, { h: 26, fs: 15.5 }), c({ color: "#6a45ff", gras: "700", align: "left" }, HV({ dx: 4 })), "Lien"),
    ] })),

    fen("discussion", "Petite discussion", "bulles discussion chat message aide question coin portrait", () => { const [a] = im(1, 1, "portrait"), e = del => entre("grandit", { dur: .4, del }); return { w: 340, h: 196, wm: 320, hm: 190, d: { fp: "bd" }, m: { fp: "bd" }, c: {}, fen: { ouv: "repos", delai: 12, freq: "jour", libre: true, anim: "bas", xp: "dehors", xc: N, xf: W, xt: 30 }, objets: [
      I(a, C(-168, 84, 56, { h: 56, forme: "ellipse" }), C(-158, 82, 52, { h: 52, forme: "ellipse" }), e(.1), "Portrait"), F("arrondi", C(-104, 0, 270, { h: 84 }), C(-98, 0, 256, { h: 82 }), c({ bg: W }, ombre(6, 20), e(.5)), "Bulle 1"), T("Salut ! Tu cherches une date près de chez toi ?", C(-86, 15, 236, { fs: 17, lh: 1.4 }), C(-82, 14, 226, { fs: 16.5, lh: 1.4 }), "t5", c(NOIR, e(.5)), "Message 1"),
      F("arrondi", C(-104, 94, 206, { h: 48 }), C(-98, 92, 200, { h: 46 }), c({ bg: W }, ombre(6, 20), e(1.5)), "Bulle 2"), T("On sait tout par cœur.", C(-88, 106, 184, { fs: 15.5, lh: 1.5 }), C(-84, 103, 178, { fs: 15, lh: 1.5 }), "t5", c(NOIR, e(1.5)), "Message 2"), B("Oui, dis-moi tout", C(-26, 152, 192, { h: 44 }), C(-32, 148, 190, { h: 42 }), c(bouton(R, W, { rayon: 999 }), e(2.3)), "Réponse"),
    ] }; }),

    fen("etiquette-bord", "Languette sur le bord", "onglet languette côté droite vertical réserver bord écran fixe", () => ({ w: 58, h: 210, wm: 46, hm: 176, d: { fp: "md" }, m: { fp: "md" }, c: { bg: R, rayons: [16, 0, 0, 16] }, fen: { ouv: "arrivee", freq: "toujours", libre: true, croix: false, echap: false, anim: "droite", marge: 0 }, objets: [
      B("Réserver", C(-105, 76, 210, { h: 58, rot: -90, fs: 20 }), C(-88, 65, 176, { h: 46, rot: -90, fs: 17.5 }), c({ color: W, gras: "700", ls: .5 }, HV({ color: JAUNE })), "Réserver"),
    ] })),

    fen("cookies-fins", "Cookies sur une ligne", "cookies consentement bandeau bas vie privée accepter refuser", () => Object.assign({ h: 88, wm: 390, hm: 0, hbm: 20, c: { bg: N }, bords: { haut: { type: "penche", inc: 14 } }, fen: { ouv: "arrivee", delai: 1, freq: "ferme", libre: true, croix: false, anim: "bas", dur: 450, marge: 0 }, objets: [
      T("Ce site retient tes réglages, et rien d'autre. Promis.", C(-560, -7, 640, mi({ fs: 18, lh: 1.4 })), C(-165, 28, 330, { fs: 16.5, lh: 1.4 }), "t5", CL, "Texte"), ferme("D'accord", C(210, -16, 150, mi({ h: 44 })), C(-165, "+14", 156, { h: 44 }), bouton(P3, N), "D'accord"), ferme("Non merci", C(376, -16, 150, mi({ h: 44 })), C(9, "+14", 156, { h: 44, sous: "Texte" }), c({ color: W, gras: "600", bd: { e: 2, c: W } }, HV({ bg: W, color: N })), "Non merci"),
    ] }, BANDE)),

    fen("biscuit", "Biscuit croqué", "cookie biscuit gâteau rond croqué consentement vie privée drôle", () => { const p = [[-98, 46, 26, 20, 20], [-36, 15, 20, 17, -30], [-126, 150, 19, 23, 10], [-72, 236, 24, 18, -20], [14, 240, 21, 18, 35], [99, 178, 18, 22, 15], [112, 136, 14, 13, 0], [14, 34, 15, 13, 0]]; return { w: 280, h: 280, wm: 256, hm: 256, d: { fp: "bg" }, m: { fp: "bc" }, c: {}, fen: { ouv: "arrivee", delai: 1, freq: "ferme", libre: true, croix: false, anim: "tourbillon", dur: 900 }, objets: [
      F("", C(-140, 0, 280, { h: 280, forme: "perso", tr: biscuit(280, MORDU) }), C(-128, 0, 256, { h: 256, forme: "perso", tr: biscuit(256, MORDU) }), c({ bg: "#dd9a4c", tex: [{ t: "papier", f: 40, tl: 40, rel: 8, fin: 70 }] }, ombre(10, 26, "#00000066")), "Biscuit"), ...p.map(([x, y, w, h, rot], i) => F("mainrond", C(x, y, w, { h, rot }), C(Math.round(x * .914), Math.round(y * .914), Math.round(w * .9), { h: Math.round(h * .9), rot }), { bg: "#4a230f" }, "Pépite " + (i + 1))),
      T("Un<br>biscuit ?", C(-104, 60, 208, { fs: 31, lh: 1.08 }), C(-96, 54, 192, { fs: 28, lh: 1.08 }), "t2", c({ color: "#3a1a08" }, mil, ft("Chango")), "Titre"), T("Celui-ci retient juste tes réglages.", C(-76, "+2", 152, { fs: 14.5, lh: 1.3 }), C(-70, "+2", 140, { fs: 13.5, lh: 1.3 }), "t5", c({ color: "#3a1a08", gras: "600" }, mil), "Texte"),
      ferme("Miam", C(-82, 182, 76, { h: 40, fs: 16 }), C(-76, 166, 70, { h: 38, fs: 15 }), bouton("#4a230f", "#ffe6c2", { rayon: 999 }), "Miam"), ferme("Non merci", C(4, 182, 88, { h: 40, fs: 14.5 }), C(2, 166, 82, { h: 38, fs: 14 }), c({ color: "#3a1a08", gras: "700", deco: "underline" }, HV({ dy: -2 })), "Non merci"),
    ] }; }),

    fen("ruban-chantier", "Ruban en travers", "ruban bande haut urgent reporté changement dernière minute chantier jaune noir", () => ({ h: 108, wm: 390, hm: 92, d: { lp: true, fp: "hc" }, m: { lp: true, fp: "hc" }, c: { dep: "hidden" }, fen: { ouv: "arrivee", freq: "ferme", libre: true, anim: "gauche", dur: 500, marge: 0, xc: JAUNE, xf: N, xt: 30 }, objets: [
      F("", C(-1500, 26, 3000, { h: 56, rot: -1.3 }), C(-800, 20, 1600, { h: 50, rot: -2 }), c({ bg: JAUNE }, ombre(6, 14, "#00000059")), "Ruban"), F(["biaisbandes", { n: 24, a: 35, e: 25 }], C(-1120, 42.5, 730, { h: 56, rot: -1.3 }), CACHE, { bg: N }, "Bandes de gauche"), F(["biaisbandes", { n: 24, a: 35, e: 25 }], C(390, 9.5, 730, { h: 56, rot: -1.3 }), CACHE, { bg: N }, "Bandes de droite"),
      B("Il pleut : le spectacle passe à dimanche, 17 h", C(-370, 26, 740, { h: 56, fs: 25, rot: -1.3 }), C(-165, 20, 290, { h: 50, fs: 15.5, lh: 1.2, rot: -2 }), c(NOIR, ft("Anton"), HV({ color: "#c41f35" })), "Annonce"),
    ] })),
  ], "Bandeaux et coins");

  const SEUIL = { ouv: "arrivee", freq: "une", croix: false, dehors: false, echap: false };      // ce qu'on voit avant d'entrer : il faut répondre
  ajouteModeles(FAM, [
    fen("age", "Dix-huit ans", "âge majeur 18 ans adulte interdit confirmer avertissement", () => Object.assign({ c: { bg: N, dep: "hidden" }, fen: Object.assign({ marge: 0, anim: "glitch" }, SEUIL), objets: [
      F("cercle", C(-130, -300, 260, mi({ h: 260, rot: -6 })), C(-95, -260, 190, mi({ h: 190, rot: -6 })), { bd: { e: 18, c: R } }, "Panneau"), T("18+", C(-130, -232, 260, mi({ fs: 110, lh: 1.1, rot: -6 })), C(-95, -212, 190, mi({ fs: 82, lh: 1.1, rot: -6 })), "t1", c(mil, CL, ft("Anton")), "Chiffre"),
      T("As-tu l'âge ?", C(-400, 0, 800, mi({ fs: 62, lh: 1.05 })), C(-165, -40, 330, mi({ fs: 42, lh: 1.05 })), "t2", c(mil, CL), "Titre"), T("Ce spectacle mord un peu. Il se regarde à partir de dix-huit ans.", C(-260, 80, 520, mi({ fs: 19, lh: 1.45 })), C(-150, 16, 300, mi({ fs: 17, lh: 1.42 })), "t5", c(mil, CL), "Texte"),
      ferme("Oui, j'entre", C(-190, 166, 180, mi({ h: 56 })), C(-150, 112, 300, mi({ h: 54 })), bouton(R, W), "Oui"), B("Pas encore", C(10, 166, 180, mi({ h: 56 })), C(-150, 178, 300, mi({ h: 54 })), c({ color: W, gras: "600", bd: { e: 2, c: W } }, HV({ bg: W, color: N })), "Pas encore"),
    ] }, PLEIN)),

    fen("langues", "Choisir sa langue", "langue français anglais traduction choisir bienvenue moitié", () => Object.assign({ c: { bg: V, dep: "hidden" }, fen: Object.assign({ marge: 0, anim: "porte" }, SEUIL), objets: [
      F("", C(-190, -1200, 2000, mi({ h: 2400, bords: { gauche: { type: "penche", inc: 380 } } })), C(-320, -24, 640, mi({ h: 1000, bords: { haut: { type: "penche", inc: 70 } } })), { bg: P3 }, "L'autre moitié"),
      T("Bonjour", C(-560, -110, 440, mi({ fs: 96, lh: 1.05 })), C(-165, -250, 330, mi({ fs: 62, lh: 1.05 })), "t1", c(CL, mil), "Bonjour"), ferme("Entrer en français", C(-450, 20, 220, mi({ h: 56 })), C(-110, -160, 220, mi({ h: 54 })), bouton(W, N, { rayon: 999 }), "Français"),
      T("Hello", C(120, -110, 440, mi({ fs: 96, lh: 1.05 })), C(-165, 90, 330, mi({ fs: 62, lh: 1.05 })), "t1", c(NOIR, mil), "Hello"), B("Enter in English", C(230, 20, 220, mi({ h: 56 })), C(-110, 180, 220, mi({ h: 54 })), bouton(N, W, { rayon: 999 }), "English"),
    ] }, PLEIN)),

    fen("entree", "Page d'entrée", "entrée accueil intro bienvenue projecteurs scène seuil nom", () => Object.assign({ c: { bg: N, dec: { t: "projecteurs", cs: [P3, R, W], n: 100 }, dep: "hidden" }, fen: Object.assign({ marge: 0, anim: "aucune" }, SEUIL, { freq: "", echap: true }), objets: [
      T("Nom du site", C(-560, -150, 1120, mi({ fs: 120, lh: 1.05 })), C(-165, -130, 330, mi({ fs: 54, lh: 1.05 })), "t1", c(CL, mil, lettres({ e: { t: "flou", ecart: 60, dur: .9 } })), "Nom du site"), T("Baisse la lumière, monte le son.", C(-300, 6, 600, mi({ fs: 22, lh: 1.4 })), C(-150, -46, 300, mi({ fs: 18, lh: 1.4 })), "t5", c(CL, mil, entre("fondu", { del: 1, dur: .9 })), "Texte"),
      ferme("Entrer", C(-66, 76, 132, mi({ h: 132 })), C(-58, 20, 116, mi({ h: 116 })), c({ bg: JAUNE, color: N, gras: "700", rond: true }, sansfin("pulse", { amp: 6, dur: 2.4 }), HV({ sc: 1.08 })), "Entrer"),
    ] }, PLEIN)),

    fen("deux-portes", "Deux portes", "deux choix portes photos aiguillage orientation spectacles ateliers", () => { const l = im(2, 3, "debout"); return { w: 840, h: 0, hb: 44, wm: 334, hm: 0, hbm: 30, c: { bg: JAUNE }, bords: { haut: { type: "penche", inc: 18 } }, fen: { anim: "porte", xc: N }, objets: [
      T("Par où tu commences ?", C(-370, 54, 740, { fs: 50, lh: 1.05 }), C(-150, 42, 270, { fs: 34, lh: 1.05 }), "t2", c(NOIR, mil), "Titre"),
      ...[["Les spectacles", "archebancale", R, W], ["Les ateliers", "arche", V, W]].flatMap(([t, f, bg, coul], i) => { const x = i ? 16 : -376, xm = i ? 6 : -150; return [F("", C(x + 30, "+30", 300, { h: 340, sous: "Titre", fb: [f, {}] }), C(xm, "+18", 144, { h: 190, sous: "Titre", fb: [f, {}] }), { bg: N }, "Chambranle " + (i + 1)), I(l[i], C(x + 44, "+14", 272, { h: 326, dans: "Chambranle " + (i + 1), fb: [f, {}] }), C(xm + 7, "+7", 130, { h: 183, dans: "Chambranle " + (i + 1), fb: [f, {}] }), HV({ sc: 1.03 }), "Porte " + (i + 1)),
        B(t, C(x + 70, "+312", 220, { h: 54, rot: i ? 2 : -2, dans: "Chambranle " + (i + 1) }), C(xm, "+168", 144, { h: 46, fs: 15.5, rot: i ? 2 : -2, dans: "Chambranle " + (i + 1) }), bouton(bg, coul), t)]; }),
    ] }; }),

    fen("vous-partez", "Sortie de secours", "sortie partir quitter retenir panneau vert secours avant de partir", () => ({ w: 660, h: 0, hb: 42, wm: 334, hm: 0, hbm: 32, c: { bg: "#0b7a3e", rayon: 14, bd: { e: 7, c: W } }, fen: { anim: "haut", dur: 450, ouv: "sortie", freq: "jour" }, objets: [
      T("Sortie", C(-290, 44, 330, { fs: 108, lh: 1 }), C(-138, 36, 200, { fs: 66, lh: 1 }), "t1", c(CL, ft("Anton", { maj: "uppercase" })), "Sortie"), F("fleche", C(70, 74, 120, { h: 64 }), C(66, 50, 66, { h: 38 }), c({ bg: W }, sansfin("flotte", { amp: 8, dur: 1.6 })), "Flèche"), F("", C(214, 46, 76, { h: 110 }), CACHE, { bg: W }, "Porte"), F("ellipse", C(224, 98, 9, { h: 9 }), CACHE, { bg: "#0b7a3e" }, "Poignée"),
      T("Tu pars déjà ? La meilleure scène est un peu plus bas, et la prochaine date est samedi.", C(-290, "+20", 560, { fs: 21, lh: 1.42, sous: "Sortie" }), C(-138, "+14", 276, { fs: 17.5, lh: 1.42, sous: "Sortie" }), "t5", CL, "Texte"), ferme("Je reste encore", C(-290, "+22", 190, { h: 54 }), C(-138, "+18", 276, { h: 52 }), bouton(W, N), "Je reste"), B("Voir la date", C(-84, "+22", 170, { h: 54, sous: "Texte" }), C(-138, "+10", 276, { h: 52, sous: "Je reste" }), c({ color: W, gras: "600", bd: { e: 2, c: W } }, HV({ bg: W, color: N })), "Voir la date"),
    ] })),

    fen("travaux", "En travaux", "travaux chantier maintenance bientôt panneau attention réparation", () => ({ w: 600, h: 0, hb: 46, wm: 334, hm: 0, hbm: 36, c: { bg: "#ff8a1f" }, bords: { bas: { type: "main", amp: 8, n: 6, graine: 4 } }, fen: { anim: "tombe", xc: N, ouv: "arrivee", freq: "jour" }, objets: [
      F("trianglerond", C(-260, 48, 150, { h: 132, rot: -5 }), C(-52, 34, 104, { h: 92, rot: -5 }), { bg: W, bd: { e: 12, c: "#d8202f" } }, "Panneau"), F("exclamation", C(-197, 92, 24, { h: 62, rot: -5 }), C(-9, 64, 17, { h: 43, rot: -5 }), { bg: N }, "Point d'exclamation"),
      T("On refait la peinture", C(-80, 46, 330, { fs: 46, lh: 1.03 }), C(-145, 144, 290, { fs: 36, lh: 1.04 }), "t2", c(NOIR), "Titre"), T("Le site change de peau jusqu'à lundi. Il manque peut-être une marche : tiens bien la rampe.", C(-80, "+12", 320, { fs: 18, lh: 1.42 }), C(-145, "+10", 290, { fs: 17, lh: 1.42 }), "t5", NOIR, "Texte"), ferme("J'ai mis mon casque", C(-80, "+18", 220, { h: 52 }), C(-145, "+16", 220, { h: 50 }), bouton(N, W), "Bouton qui ferme"),
    ] })),
  ], "Accueil et choix");

  /* Les fenêtres d'avant, dans les mêmes groupes. */
  ORDRE_GROUPES[FAM] = ["Annonces et affiches", "Offres et lettre d'information", "Réserver et répondre", "Images, vidéos et son", "Volets et menus", "Bandeaux et coins", "Accueil et choix"];
  rangeCases("Annonces et affiches", ["fen", "fen:annonce", "mod:fen-carte", "mod:fen-soiree", "mod:fen-rebours"]);
  rangeCases("Offres et lettre d'information", ["fen:inscription", "mod:fen-promo", "mod:fen-lettre"]);
  rangeCases("Réserver et répondre", ["mod:fen-contact", "mod:fen-merci"]);
  rangeCases("Images, vidéos et son", ["fen:image", "mod:fen-photo"]);
  rangeCases("Volets et menus", ["mod:fen-volet", "mod:fen-reseaux", "mod:fen-faq"]);
  rangeCases("Bandeaux et coins", ["fen:bandeau", "mod:fen-bandeau-haut", "mod:fen-cookies", "mod:fen-bulle"]);
  rangeCases("Accueil et choix", ["fen:plein", "mod:fen-question"]);
})();
