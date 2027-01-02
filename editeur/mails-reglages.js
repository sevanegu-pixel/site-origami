/* Origami Atelier : les réglages du créateur de mails (le volet de droite). Chaque sorte de bloc y dit ses réglages en une liste ; dessine() en fait
   des cases, et chaque case porte dans data-k le chemin de ce qu'elle règle dans le bloc (« fs », « l.0.t », « cadre.bg »). Le créateur
   (mails-createur.js) écoute ces cases, change le modèle et redessine le mail.
   Une case à chiffre vide veut dire « d'origine », et montre en gris la valeur d'origine ; un double-clic dessus y revient (cases.js). */
"use strict";
const MailsReglages = (() => {
  const M = MailsMoteur, MM = MailsModeles, D = (s, k, l, x) => Object.assign({ s, k, l }, x);
  const num = (k, l, min, max, d, x) => D("num", k, l, Object.assign({ min, max, d }, x)), segs = (k, l, o, x) => D("segs", k, l, Object.assign({ o }, x)), choix = (k, l, o, x) => D("choix", k, l, Object.assign({ o }, x));
  const coul = (k, l, x) => D("coul", k, l, x), coche = (k, l, x) => D("coche", k, l, x), mot = (k, l, x) => D("mot", k, l, x), police = (k, l, x) => D("police", k, l, x), lien = (k, l) => D("lien", k, l), photo = (k, l, x) => D("image", k, l, x), note = t => ({ s: "note", l: t });
  const liste = (k, l, champs, neuf, x) => D("liste", k, l, Object.assign({ champs, neuf }, x));
  const GRAISSES = [["", "D'origine"]].concat(GRAISSES_TEXTE), ALIGNE = [["left", "⇤", "À gauche"], ["center", "⇹", "Au milieu"], ["right", "⇥", "À droite"]];
  const ecrit = (d, x) => [police("f", "Police"), num("fs", "Taille", 8, 120, d.fs, { u: "px" })].concat(d.fsm === undefined ? [] : [num("fsm", "Sur téléphone", 8, 90, d.fsm, { u: "px" })], [choix("g", "Graisse", GRAISSES), num("lh", "Interligne", 0.8, 2.6, d.lh, { pas: 0.05 }), num("ls", "Entre les lettres", -3, 16, d.ls || 0, { pas: 0.5, u: "px" }), segs("maj", "Lettres", [["", "D'origine"], [0, "Aa"], [1, "AA"]], { nul: 1 }), coche("it", "En italique")], x || [], [coul("c", "Couleur")]);
  const ombre = (p, d) => [num(p + "om", "Ombre franche", 0, 16, d || 0, { u: "px" }), coul(p + "omc", "Sa couleur", { vu: b => lis(b, p + "om") > 0 })];
  const fsDe = (b, a) => Math.round([0, 34, 25, 20, 16][b.n || 1] * (+a.kt || 1));

  /* ---------- ce que chaque bloc sait régler : [[titre, réglages], …], le premier groupe ouvert ---------- */
  const SIGNES = [["•", "•"], ["–", "–"], ["✓", "✓"], ["→", "→"], ["★", "★"], ["✦", "✦"], ["1", "1, 2, 3"]];
  const REGLAGES = {
    titre: [["Titre", [segs("n", "Niveau", [[1, "1"], [2, "2"], [3, "3"], [4, "4"]], { d: 1 })].concat(ecrit({ fs: fsDe, fsm: (b, a) => { const t = b.fs || fsDe(b, a); return t > 26 ? Math.round(22 + (t - 22) * 0.55) : t; }, lh: b => (b.n || 1) < 3 ? 1.15 : 1.3, ls: (b, a) => a.lst }))]],
    texte: [["Texte", ecrit({ fs: (b, a) => a.fs, fsm: (b, a) => b.fs || a.fs, lh: (b, a) => a.lh }, [num("par", "Entre paragraphes", 0, 40, (b, a) => a.par, { u: "px" }), coche("doux", "Plus discret"), coche("lnu", "Liens comme le texte, pas soulignés")])]],
    liste: [["Liste", [segs("m", "Signe", SIGNES, { libre: 3 }), coche("ms", "Dans un rond", { v: "rond", re: 1 }), num("mt", "Taille du signe", 8, 60, (b, a) => b.ms === "rond" ? Math.round((b.fs || a.fs) * 1.55) : b.fs || a.fs, { u: "px" }), coul("mc", "Couleur du signe"), num("e", "Entre les lignes", 0, 40, 8, { u: "px" })]], ["Lignes", [liste("l", "Ligne", [D("zone", "h", "Texte", { riche: 1 })], () => ({ h: "Un point de plus" }))]], ["Écriture", [police("f", "Police"), num("fs", "Taille", 8, 60, (b, a) => a.fs, { u: "px" }), num("lh", "Interligne", 1, 2.4, (b, a) => a.lh, { pas: 0.05 }), coul("c", "Couleur")]]],
    citation: [["Citation", [segs("s", "Forme", [["trait", "Trait"], ["guillemets", "«"], ["bulle", "Bulle"], ["nue", "Nue"]], { d: "trait" }), mot("qui", "Signée"), coul("ac", "Couleur du trait")]], ["Écriture", [police("f", "Police"), num("fs", "Taille", 12, 60, (b, a) => Math.round(a.fs * 1.3), { u: "px" }), segs("it", "Style", [["", "Italique"], [0, "Droit"]], { nul: 1 }), coul("c", "Couleur")]]],
    avis: [["Encadré", [choix("g", "Genre", [["info", "Information"], ["ok", "C'est bon"], ["attention", "Attention"], ["alerte", "Alerte"], ["accent", "Couleur du mail"]], { d: "info" }), segs("s", "Forme", [["bande", "Bande"], ["contour", "Contour"], ["plein", "Plein"]], { d: "bande" }), mot("ic", "Signe", { ph: "d'origine", court: 1 }), coche("ic", "Sans signe", { v: "", vide: 1 }), coul("ac", "Couleur"), coul("fo", "Fond"), num("ra2", "Coins", 0, 40, 6, { u: "px" }), num("fs", "Taille du texte", 10, 30, (b, a) => a.fs, { u: "px" })]]],
    image: [["Image", [photo("im", "Image"), num("w", "Largeur", 5, 100, 100, { u: "%" }), num("wm", "Sur téléphone", 5, 100, b => b.w || 100, { u: "%", vu: b => (b.w || 100) < 100 }), coche("bord", "Bord à bord, sans marge"), num("ra", "Coins arrondis", 0, 80, 0, { u: "px" }), mot("lg", "Légende")]]],
    galerie: [["Galerie", [segs("n", "Par rangée", [[1, "1"], [2, "2"], [3, "3"], [4, "4"], [5, "5"]], { d: 2 }), num("e", "Entre les images", 0, 40, 10, { u: "px" }), num("ra", "Coins arrondis", 0, 60, 0, { u: "px" }), coche("emp", "L'une sous l'autre sur téléphone")]], ["Images", [D("images", "l", "Images")]]],
    bouton: [["Boutons", [liste("l", "Bouton", [mot("t", "Texte"), lien("u", "Mène à"), segs("s", "Forme", [["", "Comme les autres"], ["plein", "Plein"], ["contour", "Contour"], ["lien", "Lien"]]), coul("bg", "Couleur")], () => ({ t: "Un autre bouton", u: "index.html", s: "contour" }), { max: 4 })]],
      ["Allure", [segs("s", "Forme", [["", "D'origine"], ["plein", "Plein"], ["contour", "Contour"], ["lien", "Lien"]]), coul("bg", "Couleur"), coul("c", "Texte"), coche("large", "Toute la largeur"), num("ra", "Coins", 0, 50, (b, a) => a.bra, { u: "px" }), num("px", "Marge de côté", 0, 80, (b, a) => a.bpx, { u: "px" }), num("py", "Marge en hauteur", 0, 40, (b, a) => a.bpy, { u: "px" }), num("bo", "Contour", 0, 10, (b, a) => (b.s || a.bst) === "contour" ? a.bbo : 0, { u: "px" }), coul("bc", "Couleur du contour")].concat(ombre("", 0), [num("e", "Entre les boutons", 0, 60, 12, { u: "px" }), coche("cote", "Restent côte à côte sur téléphone")])], ["Écriture", [police("f", "Police"), num("fs", "Taille", 10, 40, (b, a) => a.bfs || a.fs, { u: "px" }), choix("g", "Graisse", GRAISSES), segs("maj", "Lettres", [["", "D'origine"], [0, "Aa"], [1, "AA"]], { nul: 1 }), num("ls", "Entre les lettres", -2, 10, (b, a) => a.bls || 0, { pas: 0.5, u: "px" })]]],
    menu: [["Liens", [liste("l", "Lien", [mot("t", "Texte"), lien("u", "Mène à")], () => ({ t: "Un lien", u: "index.html" }), { max: 9 }), mot("sep", "Entre les liens", { court: 1 }), num("e", "Espace", 0, 40, 10, { u: "px" }), coche("sl", "Soulignés")]], ["Écriture", [police("f", "Police"), num("fs", "Taille", 10, 40, (b, a) => a.fs, { u: "px" }), choix("g", "Graisse", GRAISSES), segs("maj", "Lettres", [["", "D'origine"], [0, "Aa"], [1, "AA"]], { nul: 1 }), num("ls", "Entre les lettres", -2, 10, 0, { pas: 0.5, u: "px" }), coul("c", "Couleur")]]],
    reseaux: [["Réseaux", [liste("l", "Réseau", [choix("r", "Réseau", Object.keys(M.NOMS_RESEAUX).map(k => [k, M.NOMS_RESEAUX[k][0]])), lien("u", "Adresse"), mot("n", "Autre nom")], () => ({ r: "youtube", u: "https://" }), { max: 10 })]], ["Allure", [segs("s", "Forme", [["rond", "Rond"], ["carre", "Carré"], ["arrondi", "Arrondi"], ["noms", "Noms"]], { d: "rond" }), coche("s2", "Seulement le contour", { v: "contour" }), num("ta", "Taille", 20, 90, 38, { u: "px" }), num("e", "Espace", 0, 40, 10, { u: "px" }), coul("bg2", "Fond"), coul("c", "Lettres")]]],
    date: [["Date", [D("quand", "iso", "Quand", { libre: 1 }), mot("h", "Heure écrite", { ph: "d'après la date", vu: b => !!b.iso }), mot("tt", "Titre"), mot("ou", "Lieu")]], ["Allure", [segs("s", "Forme", [["feuillet", "Feuillet"], ["grand", "Grand"], ["ruban", "Ruban"], ["ligne", "Ligne"]], { d: "feuillet" }), coul("ac", "Couleur"), coul("pa", "Papier"), num("ta", "Taille du feuillet", 50, 160, 84, { u: "px", vu: b => (b.s || "feuillet") === "feuillet" }), num("ra", "Coins", 0, 40, 8, { u: "px", vu: b => (b.s || "feuillet") === "feuillet" })]]],
    agenda: [["Dates", [D("dates", "l", "Dates"), liste("l", "Date", [D("quand", "iso", "Quand"), mot("t", "Titre"), mot("ou", "Lieu"), lien("u", "Mène à")], () => ({ iso: new Date(Date.now() + 2592e6).toISOString().slice(0, 10) + "T20:00", t: "Titre du spectacle", ou: "Le lieu, la ville", u: "index.html" }), { max: 40 })]], ["Allure", [segs("s", "Forme", [["feuillets", "Feuillets"], ["lignes", "Lignes"], ["gros", "Gros chiffres"]], { d: "feuillets" }), mot("bt", "Texte du bouton", { ph: "aucun bouton" }), segs("bs", "Bouton", [["", "D'origine"], ["plein", "Plein"], ["contour", "Contour"], ["lien", "Lien"]]), coul("ac", "Couleur"), coul("pa", "Papier")]]],
    billet: [["Billet", [segs("s", "Forme", [["classique", "Classique"], ["souche", "Souche"], ["affiche", "Affiche"], ["compact", "Court"], ["minimal", "Nu"]], { d: "classique", deux: 1 }), mot("tag", "Petit mot"), mot("tt", "Titre"), mot("qd", "Quand"), mot("ou", "Où"), mot("no", "Note en bas"), photo("im", "Image", { vu: b => /^(classique|affiche|)$/.test(b.s || "") })]], ["Ce qu'il dit", [liste("l", "Ligne", [mot("k", "Nom"), mot("v", "Valeur")], () => ({ k: "Options", v: "{{options}}" }), { max: 6 }), note("Une ligne dont la variable est vide ne se montre pas.")]], ["Allure", [coul("ac", "Couleur"), coul("pa", "Papier"), coul("c", "Texte"), num("ra", "Coins", 0, 40, 12, { u: "px" })].concat(ombre("", 0))]],
    infos: [["Lignes", [liste("l", "Ligne", [mot("k", "Nom"), mot("v", "Valeur")], () => ({ k: "Nom", v: "Valeur" }), { max: 30 }), note("Une ligne dont la variable est vide ne se montre pas.")]], ["Allure", [segs("s", "Forme", [["lignes", "Lignes"], ["zebre", "Zébré"], ["dessus", "Dessus"], ["cases", "Cases"], ["nues", "Nues"]], { d: "lignes", deux: 1 }), num("cw", "Largeur des noms", 10, 70, 32, { u: "%", vu: b => b.s !== "dessus" }), num("fs", "Taille", 10, 30, (b, a) => a.fs, { u: "px" }), coul("fi", "Traits"), coche("gv", "Valeurs pas en gras")]]],
    numero: [["Chiffre", [mot("v", "Le chiffre"), mot("k", "Ce que c'est"), segs("s", "Forme", [["", "Pointillé"], ["plein", "Plein"], ["nu", "Nu"]]), coche("dd", "Légende sous le chiffre", { vu: b => b.s !== "nu" }), police("f", "Police"), num("fs", "Taille", 14, 140, b => b.s ? 44 : 30, { u: "px" }), num("ls", "Entre les chiffres", -3, 16, b => b.s ? 0 : 3, { u: "px" }), coul("ac", "Couleur"), num("ra", "Coins", 0, 40, b => b.s ? 0 : 10, { u: "px" })]]],
    reponses: [["Réponses", [segs("s", "Forme", [["dessus", "Nom au-dessus"], ["tableau", "Côte à côte"]], { d: "dessus" }), num("fs", "Taille", 10, 30, (b, a) => a.fs, { u: "px" }), note("Une ligne par champ rempli dans le formulaire.")]]],
    ligne: [["Ligne", [segs("s", "Trait", [["solid", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"], ["signes", "Signes"]], { d: "solid", deux: 1 }), mot("sg", "Signes", { ph: "✦ ✦ ✦", vu: b => b.s === "signes" }), num("w", "Longueur", 2, 100, 100, { u: "%", vu: b => b.s !== "signes" }), num("e", "Épaisseur", 1, 30, 1, { u: "px", vu: b => b.s !== "signes" }), num("fs", "Taille", 8, 60, 16, { u: "px", vu: b => b.s === "signes" }), coul("c", "Couleur")]]],
    decoupe: [["Découpe", [choix("f", "Forme", Object.entries(MailsImages.DECOUPES), { d: "penche" }), num("h", "Hauteur", 6, 200, 48, { u: "px" }), coul("c1", "Au-dessus"), coul("c2", "Au-dessous")]]],
    espace: [["Espace", [num("h", "Hauteur", 1, 200, 30, { u: "px" }), num("hm", "Sur téléphone", 1, 200, b => b.h || 30, { u: "px" })]]],
    colonnes: [["Colonnes", [D("ncol", "c", "Combien"), num("e", "Entre elles", 0, 80, 24, { u: "px" }), segs("va", "En hauteur", [["top", "En haut"], ["middle", "Au milieu"], ["bottom", "En bas"]], { d: "top" }), coche("em", "Restent côte à côte sur téléphone", { v: 0 }), num("em_", "Entre elles, empilées", 0, 60, b => Math.min(28, b.e != null ? b.e : 24), { u: "px", vu: b => b.em !== 0 }), coche("inv", "Ordre inversé sur téléphone", { vu: b => b.em !== 0 })]], ["Chaque colonne", [D("cols", "c", "")]]],
    boite: [],
    code: [["Code html", [D("code", "h", "")]]],
  };
  const SANS_PLACE = /^(espace|decoupe|code)$/;
  const CADRE = [["Fond et contour", [coul("cadre.bg", "Fond", { clair: 1 }), coul("cadre.c", "Texte dedans"), num("cadre.ra", "Coins", 0, 60, 0, { u: "px" }), num("cadre.px", "Marge de côté", 0, 80, 20, { u: "px" }), num("cadre.pxm", "Sur téléphone", 0, 60, b => Math.min((b.cadre || {}).px != null ? b.cadre.px : 20, 20), { u: "px" }), num("cadre.py", "Marge en hauteur", 0, 120, 16, { u: "px" }), num("cadre.bo", "Contour", 0, 16, 0, { u: "px" }), segs("cadre.bs", "Trait", [["solid", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"]], { d: "solid", vu: b => lis(b, "cadre.bo") > 0 }), coul("cadre.bc", "Sa couleur", { vu: b => lis(b, "cadre.bo") > 0 })].concat(ombre("cadre.", 0), [photo("cadre.im", "Photo derrière")])]];
  const communs = b => {
    const bloc = M.BLOCS[b.t] || {}, p = bloc.p || [10, 10], nu = bloc.nu || b.bord, r = [];
    if (b.t === "boite") r.push(...CADRE); else if (!SANS_PLACE.test(b.t)) r.push(["Encadré", b.cadre ? CADRE[0][1].concat([D("geste", "cadre", "Retirer l'encadré", { a: "sans-cadre" })]) : [D("geste", "cadre", "Mettre un encadré autour", { a: "cadre" })]]);
    r.push(["Place et espace", [].concat(SANS_PLACE.test(b.t) ? [] : [segs("al", "Alignement", ALIGNE, { retire: 1 }), segs("alm", "Sur téléphone", ALIGNE, { retire: 1 })], [num("pt", "Au-dessus", 0, 120, p[0], { u: "px" }), num("pb", "Au-dessous", 0, 120, p[1], { u: "px" }), num("pl", "À gauche", 0, 160, (x, a) => nu ? 0 : a.mx, { u: "px" }), num("pr", "À droite", 0, 160, (x, a) => nu ? 0 : a.mx, { u: "px" })], [{ s: "titre", l: "Sur téléphone" }, num("ptm", "Au-dessus", 0, 120, x => x.pt != null ? x.pt : p[0], { u: "px" }), num("pbm", "Au-dessous", 0, 120, x => x.pb != null ? x.pb : p[1], { u: "px" }), num("plm", "À gauche", 0, 80, (x, a) => nu ? 0 : a.mxm, { u: "px" }), num("prm", "À droite", 0, 80, (x, a) => nu ? 0 : a.mxm, { u: "px" })])]);
    r.push(["Fond de la rangée", [coul("bg", "Couleur", { clair: 1 }), coche("pleine", "Une bande sur toute la largeur de l'écran", { racine: 1 })]]);
    r.push(["Où et quand le montrer", [segs("__ou", "Sur", [["", "Partout"], ["d", "Ordinateur"], ["m", "Téléphone"]]), D("si", "si", "Seulement si")]]);
    return r;
  };
  /* le mail entier */
  const MAIL = [
    ["Allure", [D("allures", "pr", "")]],
    ["Couleurs", [coul("fond", "Autour du mail"), coul("carte", "La feuille", { clair: 1, sans: "Sans feuille" }), coul("txt", "Le texte"), coul("titre", "Les titres"), coul("doux", "Le texte discret"), coul("accent", "L'accent"), coul("lien", "Les liens"), coche("lsans", "Liens pas soulignés")]],
    ["Écriture", [police("pol", "Textes"), num("fs", "Taille", 12, 24, 16, { u: "px" }), num("lh", "Interligne", 1.1, 2.2, 1.55, { pas: 0.05 }), num("par", "Entre paragraphes", 0, 40, 14, { u: "px" }), police("polt", "Titres"), num("kt", "Taille des titres", 0.5, 2.4, 1, { pas: 0.05, u: "×" }), choix("gt", "Graisse", GRAISSES_TEXTE, { nombre: 1 }), num("lst", "Entre les lettres", -3, 12, 0, { pas: 0.5, u: "px" }), coche("majt", "Titres en capitales"), segs("al", "Alignement", ALIGNE, { d: "left" })]],
    ["Boutons", [segs("bst", "Forme", [["plein", "Plein"], ["contour", "Contour"], ["lien", "Lien"]], { d: "plein" }), coul("bbg", "Couleur"), coul("bc_", "Texte"), num("bra", "Coins", 0, 50, 4, { u: "px" }), num("bpx", "Marge de côté", 0, 80, 26, { u: "px" }), num("bpy", "Marge en hauteur", 0, 40, 14, { u: "px" }), num("bbo", "Contour", 1, 10, 2, { u: "px" }), num("bom", "Ombre franche", 0, 14, 0, { u: "px" }), coul("bomc", "Sa couleur", { vu: b => b.bom > 0 }), police("polb", "Police"), num("bfs", "Taille", 10, 30, (b, a) => a.fs, { u: "px" }), choix("bg_", "Graisse", GRAISSES), coche("bmaj", "En capitales"), num("bls", "Entre les lettres", -2, 10, 0, { pas: 0.5, u: "px" })]],
    ["La feuille", [num("larg", "Largeur", 400, 800, 600, { u: "px", pas: 10 }), num("mx", "Marges de côté", 0, 100, 34, { u: "px" }), num("mxm", "Sur téléphone", 0, 50, 20, { u: "px" }), num("haut", "Espace au-dessus", 0, 120, 28, { u: "px" }), num("bas", "Espace au-dessous", 0, 120, 28, { u: "px" }), num("hautc", "Dedans, en haut", 0, 80, 16, { u: "px" }), num("basc", "Dedans, en bas", 0, 80, 22, { u: "px" }), num("cotem", "Autour, sur téléphone", 0, 30, 0, { u: "px" }), num("ra", "Coins", 0, 50, 0, { u: "px" }), num("bo", "Contour", 0, 14, 0, { u: "px" }), coul("bc", "Sa couleur", { vu: b => b.bo > 0 }), segs("bs", "Son trait", [["", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"]], { vu: b => b.bo > 0, deux: 1 }), num("om", "Ombre franche", 0, 20, 0, { u: "px" }), coul("omc", "Sa couleur", { vu: b => b.om > 0 })]],
    ["La nuit", [segs("sombre", "En mode sombre", [["", "Laisser faire"], ["garde", "Ne rien changer"], ["adapte", "Mes couleurs"]], { re: 1 }), note("Beaucoup de téléphones assombrissent les mails le soir. « Laisser faire » : la messagerie s'en charge."), coul("sf", "Autour", { vu: b => b.sombre === "adapte" }), coul("sc", "La feuille", { vu: b => b.sombre === "adapte" }), coul("st", "Le texte", { vu: b => b.sombre === "adapte" }), coul("sa", "Les liens", { vu: b => b.sombre === "adapte" })]],
  ];

  /* ---------- lire et écrire par chemin ---------- */
  function lis(o, ch) { for (const k of String(ch).split(".")) { if (o == null) return undefined; o = o[k]; } return o; }
  function pose(o, ch, v) {           // une valeur vide s'en va ; un objet resté vide aussi
    const c = String(ch).split("."), f = c.pop(), pile = []; let x = o;
    for (const k of c) { if (x[k] == null || typeof x[k] !== "object") x[k] = {}; pile.push([x, k]); x = x[k]; }
    if (v === undefined || v === null || v === "") delete x[f]; else x[f] = v;
    for (let i = pile.length - 1; i >= 0; i--) { const [p, k] = pile[i]; if (!Array.isArray(p[k]) && !Object.keys(p[k]).length) delete p[k]; else break; }
  }

  /* ---------- dessiner ---------- */
  let X = null;                       // ce qu'on règle : { b (le bloc, ou l'allure), a (l'allure entière), m, mail }
  const rang = (l, h, c, x) => `<div class="rang${c ? " " + c : ""}"${x || ""}>${l ? `<label>${esc(l)}</label>` : ""}<div class="duo">${h}</div></div>`;
  const depart = r => typeof r.d === "function" ? r.d(X.b, X.a) : r.d;
  const teintes = () => { const vus = new Set(); return couleursTheme().map(c => ({ v: ecritLiee(c.id, c.v.slice(0, 7).toLowerCase()), h: c.v.slice(0, 7), nom: c.nom })).concat([{ v: "#ffffff", h: "#ffffff", nom: "Blanc" }, { v: "#111111", h: "#111111", nom: "Noir" }]).filter(c => !vus.has(c.h.toLowerCase()) && vus.add(c.h.toLowerCase())); };
  const vraie = v => v === "accent" ? X.a.accent : MM.couleur(v) || "";
  const nomPolice_ = f => M.famille(f);
  const variablesIci = () => MM.variables(X.m.pour);
  const CASE = {
    num(r, k) {
      const v = lis(X.b, k), d = depart(r), pas = r.pas || 1;
      return rang(r.l, `<input type="range" data-k="${k}" min="${r.min}" max="${Math.max(r.max, +v || 0)}" step="${pas}" value="${v != null && v !== "" ? v : d != null ? d : r.min}"><input type="number" data-k="${k}" data-s="num" step="${pas}" value="${v != null ? v : ""}" placeholder="${d != null ? Math.round(d * 100) / 100 : ""}">${r.u ? `<small>${r.u}</small>` : ""}`);
    },
    segs(r, k) {
      const v = k === "__ou" ? (X.b.sansm ? "d" : X.b.sansd ? "m" : "") : lis(X.b, k), cle = x => x === undefined || x === null ? "" : String(x), vu = cle(v) === "" && r.d !== undefined ? cle(depart(r)) : cle(v), libre = r.libre && !r.o.some(o => cle(o[0]) === vu);
      return rang(r.l, `<div class="segs${r.deux ? " ml-deux" : ""}">${r.o.map(o => `<button type="button" data-seg="${k}" data-v="${esc(cle(o[0]))}"${r.nul ? " data-nul" : ""}${r.retire ? " data-retire" : ""}${cle(o[0]) === vu ? ' class="on"' : ""}${o[2] ? ` title="${esc(o[2])}" aria-label="${esc(o[2])}"` : ""}>${esc(o[1])}</button>`).join("")}</div>${r.libre ? `<input type="text" class="ml-court" data-k="${k}" data-s="mot" maxlength="${r.libre}" value="${libre ? esc(v) : ""}" placeholder="autre" title="Un autre signe">` : ""}`, r.o.length > 3 || r.deux ? "haut" : "");
    },
    choix: (r, k) => { const v = lis(X.b, k), d = depart(r), cle = v != null ? String(v) : d != null ? String(d) : ""; return rang(r.l, `<select data-k="${k}" data-s="${r.nombre ? "choixn" : "choix"}">${r.o.map(o => `<option value="${esc(o[0])}"${String(o[0]) === cle ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`); },
    coul(r, k) {
      const v = lis(X.b, k), sans = v === "" || (r.sans && v === "-"), h = vraie(v), T = teintes(), liee = (couleurLiee(v) || {}).id;
      const auto = k.includes(".") ? "" : X.mail ? M.coul((X.a || {})[k], { couleur: vraie }) : "";
      return rang(r.l, `<input type="color" data-k="${k}" data-s="coul"${v ? "" : ' class="auto" title="Couleur d\'origine"'} value="${h || auto || "#888888"}"><div class="pastilles">${T.map(c => `<i data-teinte="${esc(c.v)}" data-pour="${k}" title="${esc(c.nom)}" style="background:${c.h}"${(liee && liee === (couleurLiee(c.v) || {}).id) || (v && !liee && h && h.toLowerCase() === c.h.toLowerCase()) ? ' class="on"' : ""}></i>`).join("")}</div>${v != null ? `<button type="button" class="ml-rien" data-vide="${k}" title="Revenir à la couleur d'origine">↺</button>` : ""}${r.sans ? `<button type="button" data-sans="${k}"${sans ? ' class="on"' : ""}>${esc(r.sans)}</button>` : ""}`);
    },
    coche(r, k) { const v = lis(X.b, k), plein_ = "v" in r ? v === r.v : !!v; if (r.racine && !X.racine) return ""; return `<label class="ml-coche"><input type="checkbox" data-k="${k}" data-s="coche"${"v" in r ? ` data-v="${esc(JSON.stringify(r.v))}"` : ""}${r.re ? " data-re" : ""}${plein_ ? " checked" : ""}> ${esc(r.l)}</label>`; },
    mot: (r, k) => rang(r.l, champ(k, lis(X.b, k), r.ph, r.court)),
    zone: (r, k) => rang(r.l, `<textarea data-k="${k}" data-s="${r.riche ? "riche" : "mot"}" rows="2">${esc(r.riche ? M.enTexte(lis(X.b, k) || "", {}) : lis(X.b, k) || "")}</textarea>`, "haut"),
    police(r, k) { const v = lis(X.b, k), n = nomPolice_(v || (k === "polt" || (k === "f" && /^(titre|citation)$/.test(X.b.t)) ? X.a.polt : X.b.t === "bouton" ? X.a.polb || X.a.pol : X.a.pol)); return rang(r.l, `<button type="button" class="ml-police" data-police="${k}" data-nom="${esc(r.l)}" title="Choisir une autre police"><b style="font-family:'${esc(n)}'">${esc(n || "Arial")}</b></button>${v && !(X.mail && v === (MM.allure(X.b.pr) || {})[k]) ? `<button type="button" class="ml-rien" data-vide="${k}" title="Revenir à la police d'origine">↺</button>` : ""}`); },
    lien: (r, k) => rang(r.l, champLien(k, lis(X.b, k)), "haut"),
    image: (r, k) => MailsPhoto.dessine(lis(X.b, k), k, r.l),
    images: (r, k) => `<div class="ml-photos">${(lis(X.b, k) || []).map((im, i) => `<div class="ml-it"><header><b>${i + 1}</b>${gestes(k, i, (lis(X.b, k) || []).length)}</header>${MailsPhoto.dessine(im, `${k}.${i}`, "")}</div>`).join("")}</div><div class="duo"><button type="button" data-plus-images="${k}">＋ Ajouter des images…</button></div>`,
    liste(r, k) {
      const L = lis(X.b, k) || [], tete = x => { const t = x.t || x.k || x.h || (x.r && (M.NOMS_RESEAUX[x.r] || [x.r])[0]) || ""; return esc(M.entites(String(t).replace(/<[^>]*>/g, " ")).trim().slice(0, 40)) || r.l; };
      return `<div class="ml-items">${L.map((x, i) => `<details class="ml-it"${ouverts.has(k + i) || L.length < 3 ? " open" : ""} data-it="${k}.${i}"><summary><b>${tete(x)}</b>${gestes(k, i, L.length)}</summary>${r.champs.map(c => dessineUn(Object.assign({}, c, { k: `${k}.${i}.${c.k}` }))).join("")}</details>`).join("")}</div>${L.length < (r.max || 99) ? `<button type="button" class="ml-plus" data-plus="${k}">＋ ${esc(r.l)}</button>` : ""}`;
    },
    quand(r, k) {
      const v = lis(X.b, k) || "", [j, h] = v.split("T");
      return rang(r.l, `<input type="date" data-jour="${k}" value="${esc(j || "")}"><input type="time" data-heure="${k}" value="${esc((h || "").slice(0, 5))}">`) + (r.libre ? `<label class="ml-coche"><input type="checkbox" data-variable-date="${k}"${v ? "" : " checked"}> La date de chaque personne ({{date}}…)</label>` : "");
    },
    dates: () => typeof agendaDates === "function" ? `<div class="duo"><button type="button" data-agenda>Prendre les prochaines dates du site…</button></div>` : "",
    ncol(r, k) { const n = (lis(X.b, k) || []).length; return rang(r.l, `<div class="segs">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-ncol="${i}"${i === n ? ' class="on"' : ""}>${i}</button>`).join("")}</div>`); },
    cols(r, k) {
      const L = lis(X.b, k) || [], w = L.map(x => +x.w || 1), s = w.reduce((a, b) => a + b, 0);
      return (L.length > 1 ? rang("Largeurs", `<div class="ml-largeurs">${[["1:1", [1, 1]], ["1:2", [1, 2]], ["2:1", [2, 1]], ["1:3", [1, 3]], ["3:1", [3, 1]]].filter(() => L.length === 2).map(([t, v]) => `<button type="button" data-larges="${v.join()}"${v[0] * w[1] === v[1] * w[0] ? ' class="on"' : ""}>${t}</button>`).join("")}${L.length > 2 ? `<button type="button" data-larges="${L.map(() => 1).join()}">Toutes pareilles</button>` : ""}</div>`, "haut") : "")
        + L.map((x, i) => `<details class="ml-it" data-it="${k}.${i}"${ouverts.has(k + i) ? " open" : ""}><summary><b>Colonne ${i + 1}</b><small>${Math.round(w[i] / s * 100)} %</small></summary>${[num("w", "Part de largeur", 0.2, 6, 1, { pas: 0.1 }), segs("al", "Alignement", ALIGNE, { retire: 1 }), coul("bg", "Fond", { clair: 1 }), num("px", "Marge de côté", 0, 60, () => x.bg || x.bo ? 16 : 0, { u: "px" }), num("py", "Marge en hauteur", 0, 60, () => x.bg || x.bo ? 16 : 0, { u: "px" }), num("ra", "Coins", 0, 40, 0, { u: "px" }), num("bo", "Contour", 0, 10, 0, { u: "px" }), coul("bc", "Sa couleur")].map(c => dessineUn(Object.assign({}, c, { k: `${k}.${i}.${c.k}` }))).join("")}</details>`).join("");
    },
    si(r, k) {
      const s = lis(X.b, k) || {}, op = s.non ? "!" : s.op || "", V = variablesIci();
      return rang(r.l, `<select data-k="si.v" data-s="choix" data-re><option value="">toujours</option>${V.map(v => `<option value="${v[0]}"${v[0] === s.v ? " selected" : ""}>${esc(v[1])}</option>`).join("")}${s.v && !V.some(v => v[0] === s.v) ? `<option value="${esc(s.v)}" selected>${esc(s.v)}</option>` : ""}</select>`) + (s.v ? rang("", `<select data-si-op><option value=""${op === "" ? " selected" : ""}>est rempli</option><option value="!"${op === "!" ? " selected" : ""}>est vide</option><option value="="${op === "=" ? " selected" : ""}>est égal à</option><option value="!="${op === "!=" ? " selected" : ""}>n'est pas</option></select>${/=/.test(op) ? `<input type="text" data-k="si.x" data-s="mot" value="${esc(s.x || "")}" placeholder="valeur">` : ""}`) : "");
    },
    allures() {
      const pr = X.b.pr || "site", perso = Object.keys(X.b).filter(k => k !== "pr").length;
      return `<div class="ml-allures">${MM.REPRISES.filter(x => x.id === pr).concat(MM.ALLURES).map(x => { const a = M.allureDe(MM.allure(x.id), { couleur: MM.couleur }), t = nomPolice_(a.polt); return `<button type="button" data-allure="${x.id}" data-polices="${esc(t)}"${x.id === pr ? ' class="on"' : ""} title="${esc(x.dit)}"><i style="background:${a.fond}"><em style="background:${a.dessous};color:${a.titre};font-family:'${esc(t)}',sans-serif;font-weight:${a.gt};${a.majt ? "text-transform:uppercase;" : ""}${a.bo ? `box-shadow:0 0 0 1.5px ${a.bc};` : ""}">Aa<u style="background:${a.bbg};border-radius:${Math.min(8, a.bra / 2)}px"></u></em></i><span>${esc(x.nom)}</span></button>`; }).join("")}</div>${perso ? `<div class="duo"><button type="button" data-geste="allure-nette">Oublier mes changements (${perso})</button></div>` : ""}`;
    },
    geste: r => `<div class="duo"><button type="button" data-geste="${r.a}">${esc(r.l)}</button></div>`,
    code: (r, k) => `<textarea class="ml-html" data-k="${k}" data-s="brut" rows="14" spellcheck="false">${esc(lis(X.b, k) || "")}</textarea><p class="petit">Du html de mail : des tableaux et des styles dans les balises. Les scripts sont retirés.</p>`,
    titre: r => `<h5>${esc(r.l)}</h5>`, note: r => `<p class="petit">${esc(r.l)}</p>`,
  };
  const gestes = (k, i, n) => `<span class="ml-g"><button type="button" data-monte="${k}.${i}" title="Monter"${i ? "" : " disabled"}>↑</button><button type="button" data-descend="${k}.${i}" title="Descendre"${i < n - 1 ? "" : " disabled"}>↓</button><button type="button" data-ote="${k}.${i}" title="Retirer">✕</button></span>`;
  const champ = (k, v, ph, court) => `<input type="text" data-k="${k}" data-s="mot"${court ? ' class="ml-court"' : ""} value="${esc(v == null ? "" : v)}" placeholder="${esc(ph || "")}">${court ? "" : `<button type="button" class="ml-rien" data-variable="${k}" title="Mettre une variable (prénom, date…)">{ }</button>`}`;
  const champLien = (k, v) => `<input type="text" data-k="${k}" data-s="mot" value="${esc(v || "")}" placeholder="une page, https://…, un e-mail"><select data-lien="${k}" title="Choisir où mène ce lien"><option value="">▾</option><optgroup label="Pages du site">${pagesIci().map(p => `<option value="${esc(p[0])}">${esc(p[1])}</option>`).join("")}</optgroup><optgroup label="Variables">${variablesIci().filter(x => /^lien_/.test(x[0])).map(x => `<option value="{{${x[0]}}}">${esc(x[1])}</option>`).join("")}</optgroup><option value="@fichier">Un fichier du site…</option></select>`;
  const pagesIci = () => { try { return ReglagesSite.pages(); } catch (e) { return [["index.html", "Accueil"]]; } };
  const dessineUn = r => r.vu && !r.vu(X.b) ? "" : (CASE[r.s] || (() => ""))(r, r.k);

  const ouverts = new Set(), replies = new Set(["Écriture", "Ce qu'il dit"]), deplies = new Set();      // les groupes que la personne a ouverts ou fermés gardent leur état d'un bloc à l'autre
  function groupe([titre, L], i, premier) {
    const h = L.map(dessineUn).join(""); if (!h) return "";
    const ouvert = deplies.has(titre) || (i < premier && !replies.has(titre + "!"));
    return `<details class="ml-grp" data-grp="${esc(titre)}"${ouvert ? " open" : ""}><summary>${esc(titre)}</summary>${h}</details>`;
  }
  /* dessine dans R les réglages du bloc b (ou ceux du mail entier, sans b) */
  function dessine(R, m, b, racine) {
    const a = M.allureDe(MM.entier(m).a, { couleur: MM.couleur }); X = { b: b || m.a || (m.a = {}), a, m, mail: !b, racine };
    const G = b ? (REGLAGES[b.t] || []).concat(communs(b)) : MAIL, premier = b ? Math.max(1, (REGLAGES[b.t] || []).length) : 1, y = R.scrollTop;
    R.innerHTML = G.map((g, i) => groupe(g, i, premier)).join("");
    R.scrollTop = y;
    const d = R.ownerDocument; R.querySelectorAll("[data-polices]").forEach(e => { const n = e.dataset.polices; if (n) Polices.dans(d, n); }); R.querySelectorAll(".ml-police b").forEach(e => { const n = e.textContent; if (n) Polices.dans(d, n); });
    MailsPhoto.anime(R, k => lis(X.b, k), X);
  }
  function retiens(el) {              // un groupe ouvert ou fermé à la main
    if (el.matches(".ml-grp")) { const t = el.dataset.grp; if (el.open) { deplies.add(t); replies.delete(t + "!"); } else { deplies.delete(t); replies.add(t + "!"); } }
    else if (el.matches(".ml-it")) { const k = (el.dataset.it || "").replace(/\.(\d+)$/, "$1"); if (el.open) ouverts.add(k); else ouverts.delete(k); }
  }
  return { REGLAGES, MAIL, lis, pose, dessine, retiens, champLien, pagesIci, teintes, ouverts, X: () => X };
})();

/* ---------- une image et ses retouches : la scène où on la cadre à la souris, et ses réglages ---------- */
const MailsPhoto = (() => {
  const RATIOS = [["", "D'origine"], ["16:9", "16:9"], ["3:2", "3:2"], ["4:3", "4:3"], ["1:1", "Carrée"], ["4:5", "4:5"], ["2:3", "2:3"], ["9:16", "9:16"], ["3:1", "Bandeau"]];
  const COUPES = [["0,0,0,0", "Droite"], ["0,14,0,0", "Penchée en haut"], ["0,0,14,0", "Penchée en bas"], ["0,14,0,14", "Losange"], ["12,0,12,0", "Losange inverse"], ["0,16,16,0", "Trapèze"], ["9,0,5,13", "De travers"]];
  const n_ = (v, d) => v == null || v === "" ? d : +v;
  const reg = (k, l, c, min, max, v, d, u) => `<div class="rang"><label>${l}</label><div class="duo"><input type="range" data-k="${k}.t.${c}" min="${min}" max="${max}" value="${v != null ? v : d}"><input type="number" data-k="${k}.t.${c}" data-s="num" value="${v != null ? v : ""}" placeholder="${d}"><small>${u || "%"}</small></div></div>`;
  let ouvert = false;
  function dessine(im, k, nom) {
    im = im || {}; const t = im.t || {};
    if (!im.src) return `<div class="ml-photo vide" data-photo="${k}">${nom ? `<label>${esc(nom)}</label>` : ""}<button type="button" class="ml-choisir" data-choisir="${k}">Choisir une image…</button><p class="petit">Ou glisser ici un fichier de l'ordinateur.</p></div>`;
    const c = Array.isArray(t.c) ? t.c : [0, 0, 0, 0], coul = (cle, l) => { const v = t[cle], h = MailsModeles.couleur(v); return `<div class="rang"><label>${l}</label><div class="duo"><input type="color" data-k="${k}.t.${cle}" data-s="coul"${v ? "" : ' class="auto"'} value="${h || "#9781ff"}"><div class="pastilles">${MailsReglages.teintes().map(x => `<i data-teinte="${esc(x.v)}" data-pour="${k}.t.${cle}" title="${esc(x.nom)}" style="background:${x.h}"></i>`).join("")}</div>${v ? `<button type="button" class="ml-rien" data-vide="${k}.t.${cle}" title="Sans">↺</button>` : ""}</div></div>`; };
    return `<div class="ml-photo" data-photo="${k}">${nom ? `<label>${esc(nom)}</label>` : ""}<div class="ml-scene" data-scene="${k}" title="Glisser pour choisir ce qu'on voit, tirer les points pour couper de travers"><img alt=""><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon/></svg>${[0, 1, 2, 3].map(i => `<i data-coin="${i}"></i>`).join("")}</div>
      ${im.auto ? `<p class="ml-auto">Photo prise dans le site pour remplir la place. <button type="button" data-garder="${k}">La garder</button></p>` : ""}
      <div class="duo"><button type="button" data-choisir="${k}">Changer…</button><button type="button" data-ote-image="${k}">Retirer</button></div>
      <div class="rang"><label>Description</label><div class="duo"><input type="text" data-k="${k}.alt" data-s="mot" value="${esc(im.alt || "")}" placeholder="ce qu'on voit, si l'image ne s'affiche pas"></div></div>
      <div class="rang haut"><label>Un clic mène à</label><div class="duo">${MailsReglages.champLien(k + ".u", im.u)}</div></div>
      <details class="ml-ret"${ouvert ? " open" : ""}><summary>Cadrage et retouches</summary>
        <div class="rang haut"><label>Proportions</label><div class="duo"><div class="segs ml-deux">${RATIOS.map(r => `<button type="button" data-seg="${k}.t.r" data-v="${r[0]}"${(t.r || "") === r[0] ? ' class="on"' : ""}>${r[1]}</button>`).join("")}</div></div></div>
        ${reg(k, "Zoom", "z", 100, 400, t.z, 100)}
        <div class="rang haut"><label>Coupée</label><div class="duo"><select data-coupe="${k}"><option value="">${c.some(Boolean) ? "À ma façon" : "Choisir…"}</option>${COUPES.map(x => `<option value="${x[0]}"${c.join() === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select></div></div>
        <label class="ml-coche"><input type="checkbox" data-k="${k}.t.rond" data-s="coche"${t.rond ? " checked" : ""}> Ronde</label>
        ${reg(k, "Noir et blanc", "nb", 0, 100, t.nb, 0)}${reg(k, "Lumière", "lum", -100, 100, t.lum, 0)}${reg(k, "Contraste", "con", -100, 100, t.con, 0)}${reg(k, "Couleurs", "sat", -100, 100, t.sat, 0)}
        ${coul("tc", "Teinte")}${t.tc ? reg(k, "Force de la teinte", "tk", 0, 100, t.tk, 60) : ""}${reg(k, "Trame de points", "tr", 0, 24, t.tr, 0, "px")}
        <label class="ml-coche"><input type="checkbox" data-k="${k}.t.play" data-s="coche" data-re${t.play ? " checked" : ""}> Un bouton de lecture dessus (vidéo)</label>${t.play ? coul("pc", "Sa couleur") : ""}${coul("fd", "Fond derrière")}
        <div class="duo"><button type="button" data-sans-retouche="${k}">Tout remettre d'origine</button></div>
      </details></div>`;
  }
  function anime(R, lis, X) {         // montre chaque image telle qu'elle partira, et de quoi la cadrer
    R.querySelectorAll("[data-scene]").forEach(s => { const im = lis(s.dataset.scene); if (im && im.src) rafraichit(s, im, X); });
    R.querySelectorAll(".ml-ret").forEach(d => d.addEventListener("toggle", () => { ouvert = d.open; }));
  }
  function rafraichit(s, im, X) {
    const t = im.t || {}, c = Array.isArray(t.c) ? t.c.map(v => n_(v, 0)) : [0, 0, 0, 0], P = [[0, c[0]], [100, c[1]], [100, 100 - c[2]], [0, 100 - c[3]]], i = s.querySelector("img");
    s.querySelector("polygon").setAttribute("points", P.map(p => p.join()).join(" ")); s.classList.toggle("ronde", !!t.rond);
    s.querySelectorAll("[data-coin]").forEach((e, j) => { e.style.left = P[j][0] + "%"; e.style.top = P[j][1] + "%"; });
    if (MailsImages.dehors(im.src) || MailsImages.anime(im.src)) { i.src = /^\{\{/.test(im.src) ? "" : MailsImages.ici(im.src); return; }
    const clef = JSON.stringify(t) + im.src; s.__clef = clef;
    MailsImages.image(im, 600, X.a.dessous, v => v === "accent" ? X.a.accent : MailsModeles.couleur(v)).then(x => { if (s.__clef === clef) { if (x.u) i.src = x.u; else { i.removeAttribute("src"); i.alt = "Image illisible : " + x.mal; } } });
  }
  return { dessine, anime, rafraichit, RATIOS, COUPES };
})();
