/* Origami Atelier : les parties d'un module. Un onglet, l'onglet choisi, la barre qui les tient, le titre d'un volet, la légende d'une galerie, l'en-tête
   d'un tableau : chacune se choisit et se règle avec les mêmes rubriques qu'un objet posé sur la page (texte, fond, bordure, ombre, effets, survol,
   découpe, marges, place), au lieu des quelques cases que son module lui donnait.

   Une partie a une clé, comme tout ce qui se règle : « :is(mep-a[data-id="…"])>.mepw>.mepw-ong-t>button ». Ses réglages ont la forme de ceux d'un objet
   ({ d, t, m, c }), mais ils sont rangés dans les données de son module (a.data.parts.tous), ou dans celles de son entrée quand ils ne visent qu'elle
   (a.data.items[2].parts.un) : copier, dupliquer, ranger dans les modèles, partager entre les pages, déplacer un onglet, annuler, tout les emmène sans rien
   en savoir. P.el les montre comme les autres par son prototype (pose) : P.el[clé] les lit, P.el[clé] = … les écrit, et ni la liste de ses clés ni le
   fichier ne les voient deux fois.

   Le plus précis l'emporte : tous les onglets < un onglet < l'onglet choisi < cet onglet-là choisi. Le poids des sélecteurs s'en charge (ON).
   Ce qui est réglé pour l'ordinateur vaut aussi sur le téléphone tant qu'on ne l'y change pas.

   Pour donner des parties à un module : une ligne par partie dans MODULES.
     k     son nom dans les données ; n : comment on l'appelle ; q : son sélecteur depuis le module (par : une fonction du rang de l'entrée)
     f     sa famille : cliquer sur une autre partie de la même famille garde la sorte de réglage en cours
     etat  elle ne se voit que dans un état (l'onglet choisi, le volet ouvert) ; si : seulement quand le module en a (selon ses données)
     vu    seulement quand il y en a dans la page (l'agenda, dont chaque mise en page montre d'autres morceaux) ; zero : la fonction du rang compte depuis 0 */
"use strict";
const Parties = (() => {
  const ON = ".on.on.on.on", OUV = "[open][open][open][open]", ICI = ".mepw-ici.mepw-ici.mepw-ici.mepw-ici";
  const O = ">.mepw>.mepw-ong-t>button", D = ">.mepw>details", BL = ">.mepw>.mepw-bloc", BC = BL + ">.mepw-bloc-c>", G = ">.mepw>", TB = ">.mepw>table>", ME = ">.mepw>.mepw-liens>li", SO = ">.mepw>.mepw-so>", PE = ">.mepw .mepw-plan-e";
  const des = d => /^(diapo|bande)$/.test(d.mode);      // une galerie qui défile
  const avec = k => d => (d.items || []).some(x => x && x[k]);      // au moins une entrée en a
  const MODULES = {
    onglets: { un: "cet onglet", l: [
      { k: "tous", f: "o", n: "Tous les onglets", q: O },
      { k: "on", f: "o", n: "L'onglet choisi", q: O + ON, etat: 1 },
      { k: "barre", f: "b", n: "La barre", q: ">.mepw>.mepw-ong-t" },
      { k: "gl", f: "g", n: "Ce qui glisse", q: ">.mepw>.mepw-ong-t>i", si: d => !!OngletsPlus.ind(d) },
      { k: "sym", f: "y", n: "Les symboles", q: O + ">.mepw-ic", si: avec("ic") },
      { k: "symon", f: "y", n: "Le symbole de l'onglet choisi", q: O + ON + ">.mepw-ic", etat: 1, si: avec("ic") },
      { k: "num", f: "n", n: "Les numéros", q: O + ">.mepw-x>.mepw-n", si: d => !!d.num },
      { k: "numon", f: "n", n: "Le numéro de l'onglet choisi", q: O + ON + ">.mepw-x>.mepw-n", etat: 1, si: d => !!d.num },
      { k: "phr", f: "h", n: "Les petites phrases", q: O + ">.mepw-x>.mepw-p", si: avec("p") },
      { k: "pan", f: "p", n: "Le panneau", q: ">.mepw>.mepw-ong-p" },
      { k: "un", f: "o", n: "Onglet", q: i => `${O}:nth-of-type(${i})`, par: 1 },
      { k: "unon", f: "o", n: "Onglet, une fois choisi", q: i => `${O}:nth-of-type(${i})${ON}`, par: 1, etat: 1 },
      { k: "panun", f: "p", n: "Panneau", q: i => `>.mepw>.mepw-ong-p>.mepw-ong-c:nth-of-type(${i})`, par: 1 }] },
    accordeon: { un: "ce volet", l: [
      { k: "titres", f: "t", n: "Tous les titres", q: D + ">summary" },
      { k: "ouvert", f: "t", n: "Le titre d'un volet ouvert", q: D + OUV + ">summary", etat: 1 },
      { k: "volets", f: "v", n: "Tous les volets", q: D },
      { k: "vouvert", f: "v", n: "Un volet ouvert", q: D + OUV, etat: 1 },
      { k: "textes", f: "c", n: "Ce qu'ils contiennent", q: D + ">.mepw-acc-c" },
      { k: "signe", f: "s", n: "Le signe", q: D + ">summary>i", si: d => d.signe !== "aucun" },
      { k: "signeo", f: "s", n: "Le signe, volet ouvert", q: D + OUV + ">summary>i", etat: 1, si: d => d.signe !== "aucun" },
      { k: "sym", f: "y", n: "Les symboles", q: D + ">summary>span>.mepw-ic", si: avec("ic") },
      { k: "num", f: "n", n: "Les numéros", q: D + ">summary>span>.mepw-x>.mepw-n", si: d => !!d.num },
      { k: "phr", f: "h", n: "Les petites phrases", q: D + ">summary>span>.mepw-x>.mepw-p", si: avec("p") },
      { k: "un", f: "t", n: "Titre", q: i => `${D}:nth-of-type(${i})>summary`, par: 1 },
      { k: "vun", f: "v", n: "Volet", q: i => `${D}:nth-of-type(${i})`, par: 1 }] },
    blocs: { un: "ce bloc", l: [
      { k: "blocs", f: "b", n: "Tous les blocs", q: BL },
      { k: "im", f: "i", n: "Les images", q: BL + ">.mepw-bloc-i", si: d => (d.items || []).some(x => x && x.img) },
      { k: "cont", f: "c", n: "Sous l'image", q: BL + ">.mepw-bloc-c" },
      { k: "titres", f: "t", n: "Les titres", q: BC + "h3" },
      { k: "textes", f: "x", n: "Les textes", q: BC + ".mepw-bloc-x" },
      { k: "bt", f: "a", n: "Les boutons", q: BC + ".mepw-bt", si: d => (d.items || []).some(x => x && x.bl) },
      { k: "sym", f: "y", n: "Les symboles", q: BC + ".mepw-ic", si: d => avec("ic")(d) && d.dispo !== "retourne" },
      { k: "num", f: "n", n: "Les numéros", q: BC + ".mepw-n", si: d => !!d.num && d.dispo !== "retourne" },
      { k: "phr", f: "h", n: "Les petites phrases", q: BC + ".mepw-p", si: avec("p") },
      { k: "av", f: "d", n: "Le devant des cartes", q: BL + ">.mepw-bloc-av", si: d => d.dispo === "retourne" },
      { k: "symav", f: "y", n: "Les symboles", q: BL + ">.mepw-bloc-av>.mepw-ic", si: d => avec("ic")(d) && d.dispo === "retourne" },
      { k: "numav", f: "n", n: "Les numéros", q: BL + ">.mepw-bloc-av>.mepw-n", si: d => !!d.num && d.dispo === "retourne" },
      { k: "titav", f: "t", n: "Les titres du devant", q: BL + ">.mepw-bloc-av>strong", si: d => d.dispo === "retourne" },
      { k: "fl", f: "f", n: "Les flèches", q: ">.mepw-bn>.mepw-bf", si: d => !!d.def && d.fl !== "non" },
      { k: "pts", f: "p", n: "Les points", q: ">.mepw-bn>.mepw-bp>button", si: d => !!d.def && !!d.pts },
      { k: "pon", f: "p", n: "Le point où l'on est", q: ">.mepw-bn>.mepw-bp>button" + ON, etat: 1, si: d => !!d.def && !!d.pts },
      { k: "un", f: "b", n: "Bloc", q: i => `${BL}:nth-of-type(${i})`, par: 1 },
      { k: "unt", f: "t", n: "Titre", q: i => `${BL}:nth-of-type(${i})>.mepw-bloc-c>h3`, par: 1 },
      { k: "unbt", f: "a", n: "Bouton", q: i => `${BL}:nth-of-type(${i})>.mepw-bloc-c>.mepw-bt`, par: 1 }] },
    galerie: { l: [
      { k: "im", f: "i", n: "Les images", q: G + ".mepw-piste>.mepw-im>.mepw-cadre" },
      { k: "leg", f: "l", n: "Les légendes", q: G + ".mepw-piste>.mepw-im .mepw-leg", si: d => !!d.legendes },
      { k: "fig", f: "g", n: "Chaque image et sa légende", q: G + ".mepw-piste>.mepw-im", si: d => !des(d) },
      { k: "tri", f: "t", n: "Les boutons de tri", q: G + ".mepw-tri>button", si: d => GaleriePlus.toutes(d).length > 0 },
      { k: "trion", f: "t", n: "Le bouton de tri choisi", q: G + ".mepw-tri>button" + ON, etat: 1, si: d => GaleriePlus.toutes(d).length > 0 },
      { k: "plus", f: "b", n: "Le bouton « Voir plus »", q: G + ".mepw-plus>button", si: d => GaleriePlus.limite(d, 1e9) > 0 },
      { k: "fl", f: "f", n: "Les flèches", q: G + ".mepw-fl", si: d => des(d) && d.fleches !== false },
      { k: "flg", f: "f", n: "La flèche de gauche", q: G + ".mepw-fl.mepw-prec", si: d => des(d) && d.fleches !== false },
      { k: "fld", f: "f", n: "La flèche de droite", q: G + ".mepw-fl.mepw-suiv", si: d => des(d) && d.fleches !== false },
      { k: "points", f: "p", n: "Les points", q: G + ".mepw-points>button", si: d => des(d) && d.points !== false },
      { k: "pon", f: "p", n: "Le point de l'image montrée", q: G + ".mepw-points>button" + ON, etat: 1, si: d => des(d) && d.points !== false },
      { k: "vig", f: "v", n: "Les vignettes", q: G + ".mepw-vigs>button", si: d => d.mode === "diapo" && !!d.vig },
      { k: "von", f: "v", n: "La vignette montrée", q: G + ".mepw-vigs>button" + ON, etat: 1, si: d => d.mode === "diapo" && !!d.vig },
      { k: "cpt", f: "c", n: "Le compteur", q: G + ".mepw-cpt", si: d => des(d) && !!d.compteur }] },
    tableau: { un: "cette case, sa ligne ou sa colonne", l: [
      { k: "tete", f: "t", n: "L'en-tête", q: TB + "thead>tr>th", si: d => d.entete !== false },
      { k: "cel", f: "c", n: "Toutes les cases", q: TB + "tbody>tr>td" },
      { k: "pair", f: "c", n: "Une ligne sur deux", q: TB + "tbody>tr:nth-child(even)>td" },
      { k: "col1", f: "c", n: "La première colonne", q: TB + "tbody>tr>td:first-child:first-child" },
      { k: "coln", f: "c", n: "La dernière colonne", q: TB + "tbody>tr>td:last-child:last-child" },
      { k: "lign", f: "c", n: "La dernière ligne", q: TB + "tbody>tr:last-child:last-child:last-child>td" },
      { k: "pied", f: "c", n: "Le total", q: TB + "tfoot>tr>td", si: d => !!d.cases && !!d.pied },
      { k: "cher", f: "q", n: "La case de recherche", q: G + ".mepw-tab-q", si: d => !!d.cases && !!d.cher },
      { k: "plus", f: "b", n: "Le bouton « Voir plus »", q: G + ".mepw-plus>button", si: d => !!d.cases && d.max > 0 }].concat(TableauPlus.PARTS) },
    rebours: { l: [
      { k: "case", f: "u", n: "Les cases", q: G + ".mepw-reb-u" },
      { k: "ch", f: "b", n: "Les chiffres", q: G + ".mepw-reb-u>b" },
      { k: "un", f: "d", n: "Le carton de chaque chiffre", q: G + ".mepw-reb-u>b>.mepw-ch", si: d => ReboursPlus.cases(d) },
      { k: "mots", f: "m", n: "Les mots", q: G + ".mepw-reb-u>span", si: d => !d.sansLibelles },
      { k: "sep", f: "s", n: "Ce qui sépare", q: G + "i", si: d => !!d.sep },
      { k: "av", f: "h", n: "La phrase au-dessus", q: G + ".mepw-reb-a", si: d => !!String(d.avant || "").trim() },
      { k: "ap", f: "h", n: "La phrase en dessous", q: G + ".mepw-reb-z", si: d => !!String(d.apres || "").trim() },
      { k: "tot", f: "j", n: "La barre", q: G + ".mepw-reb-t", si: d => ReboursPlus.jauge(d) === "total" },
      { k: "fin", f: "f", n: "Le texte de la fin", q: G + ".mepw-reb-fin", etat: 1, si: d => d.fin === "texte" || d.pd > 0 }] },
    reseaux: { un: "celui-ci", l: [
      { k: "tous", f: "p", n: "Toutes les pastilles", q: ">.mepw>li>a" },
      { k: "un", f: "p", n: "Pastille", q: i => `>.mepw>li:nth-of-type(${i})>a`, par: 1 }, { k: "sig", f: "i", n: "Les symboles", q: ">.mepw>li>a>.mepw-ic", si: d => !!PastillesPlus.aff(d) || (d.items || []).some(x => x && x.ic) }, { k: "nom", f: "m", n: "Les noms", q: ">.mepw>li>a>span" , si: d => PastillesPlus.aff(d) !== "symbole" }, { k: "av", f: "h", n: "Le mot devant", q: ">.mepw>.mepw-res-av", si: d => !!String(d.av || "").trim() }] },
    partage: { l: [{ k: "tous", f: "p", n: "Toutes les pastilles", q: ">.mepw>li>:is(a,button)" }, { k: "sig", f: "i", n: "Les symboles", q: ">.mepw>li>:is(a,button)>.mepw-ic", si: d => !!PastillesPlus.aff(d) }, { k: "nom", f: "m", n: "Les noms", q: ">.mepw>li>:is(a,button)>span", si: d => PastillesPlus.aff(d) !== "symbole" }, { k: "av", f: "h", n: "Le mot devant", q: ">.mepw>.mepw-res-av", si: d => !!String(d.av || "").trim() }] },
    menu: { un: "ce lien", l: [
      { k: "liens", f: "a", n: "Tous les liens", q: ME + ">a" },
      { k: "ici", f: "a", n: "Le lien de la page ouverte", q: ME + ">a" + ICI, etat: 1 },
      { k: "sous", f: "s", n: "Le sous-menu", q: ME + ">.mepw-sous", si: d => (d.items || []).some(x => x && (x.sous || []).length), etat: 1 },
      { k: "ss", f: "ss", n: "Les liens du sous-menu", q: ME + ">.mepw-sous>li>a", si: d => (d.items || []).some(x => x && (x.sous || []).length), etat: 1 },
      { k: "bur", f: "b", n: "Le bouton ☰", q: G + ".mepw-burger", si: d => !!d.burger, etat: 1 },
      { k: "un", f: "a", n: "Lien", q: i => `${ME}:nth-of-type(${i})>a`, par: 1 }] },
    defilant: { l: [
      { k: "mots", f: "m", n: "Les mots", q: G + ".mepw-def-p>span>em" },
      { k: "sep", f: "s", n: "Ce qui sépare", q: G + ".mepw-def-p>span>i", si: d => !!d.sep },
      { k: "pairs", f: "m", n: "Un mot sur deux", q: G + ".mepw-def-p>span>em:nth-of-type(even)", si: d => (d.items || String(d.texte || "").split("\n")).filter(Boolean).length > 1 }, { k: "rangs", f: "r", n: "Chaque ligne", q: G + ".mepw-def-p", si: d => d.lg > 1 }, { k: "lpair", f: "m", n: "Une ligne sur deux", q: G + ".mepw-def-p:nth-child(even)>span>em", si: d => d.lg > 1 },
      { k: "im", f: "i", n: "Les images", q: G + ".mepw-def-p>span>em>:is(img,a>img)", si: d => (d.items || []).some(x => x && x.im) }, { k: "sym", f: "i", n: "Les symboles", q: G + ".mepw-def-p>span>em :is(.mepw-ic)", si: d => (d.items || []).some(x => x && x.ic) }] },
    son: { l: [
      { k: "titre", f: "t", n: "Le titre", q: G + ".mepw-son-t", si: d => !SonPlus.lect(d) && !!d.titre }, { k: "lec", f: "l", n: "Le lecteur", q: G + "audio", si: d => !SonPlus.lect(d) },
      { k: "so", f: "l", n: "Le lecteur", q: G + ".mepw-so", si: d => !!SonPlus.lect(d) },
      { k: "jeu", f: "b", n: "Le bouton", q: SO + ".mepw-so-b>.mepw-so-j", si: d => !!SonPlus.lect(d) },
      { k: "aut", f: "b", n: "Les autres boutons", q: SO + ".mepw-so-b>button:not(.mepw-so-j)", si: d => !!SonPlus.lect(d) && (!!d.saut || SonPlus.pistes(d).length > 1) },
      { k: "ti", f: "t", n: "Le titre", q: SO + ".mepw-so-x>.mepw-son-t", si: d => !!SonPlus.lect(d) && SonPlus.pistes(d).some(x => x.t) },
      { k: "ar", f: "t", n: "Sous le titre", q: SO + ".mepw-so-x>.mepw-so-a", si: d => !!SonPlus.lect(d) && SonPlus.pistes(d).some(x => x.a) },
      { k: "po", f: "i", n: "La pochette", q: SO + ".mepw-so-i", si: d => !!SonPlus.lect(d) && d.lect !== "rond" && (!!d.tourne || SonPlus.pistes(d).some(x => x.im)) },
      { k: "tps", f: "h", n: "Le temps", q: SO + ".mepw-so-h", si: d => !!SonPlus.lect(d) && d.tps !== false },
      { k: "pis", f: "p", n: "Les pistes", q: G + ".mepw-so-p>li>button", si: d => !!SonPlus.lect(d) && d.liste !== false && SonPlus.pistes(d).length > 1 },
      { k: "pon", f: "p", n: "La piste en cours", q: G + ".mepw-so-p>li>button" + ON, etat: 1, si: d => !!SonPlus.lect(d) && d.liste !== false && SonPlus.pistes(d).length > 1 }] },
    film: { l: [{ k: "lec", f: "l", n: "Le bouton de lecture", q: G + ".mepw-film-f>i", si: d => !!d.auclic && !d.auto && /^(youtube|vimeo)$/.test(d.source) }] },
    plan: { l: [{ k: "carte", f: "c", n: "La carte", q: G + ":is(iframe,.mepw-plan-c)" }, { k: "et", f: "e", n: "L'étiquette", q: PE, si: d => PlanPlus.etiq(d) }, { k: "ett", f: "t", n: "Le titre de l'étiquette", q: PE + ">strong", si: d => PlanPlus.etiq(d) && !!(d.et || {}).t },
      { k: "etx", f: "t", n: "Ses textes", q: PE + ">p", si: d => PlanPlus.etiq(d) && !!((d.et || {}).ad || (d.et || {}).h) }, { k: "eta", f: "a", n: "Le bouton « Y aller »", q: PE + ">a", si: d => !!d.iti }, { k: "ep", f: "y", n: "L'épingle", q: G + ".mepw-plan-c>.mepw-plan-p", si: d => PlanPlus.epingle(d) },
      { k: "gar", f: "g", n: "En attendant le clic", q: G + ".mepw-plan-c>.mepw-plan-g", si: d => !!d.auclic }, { k: "gab", f: "a", n: "Le bouton « Voir la carte »", q: G + ".mepw-plan-c>.mepw-plan-g>span", si: d => !!d.auclic }, { k: "lien", f: "l", n: "Le lien dessous", q: G + "a", si: d => !!d.lien && d.source !== "google" }] },
    formulaire: { l: [
      { k: "lib", f: "l", n: "Les intitulés", q: G + ".mepw-champs>.mepw-ch>:is(span,legend)" },
      { k: "champs", f: "c", n: "Les champs", q: G + ".mepw-champs>.mepw-ch>:is(input,textarea,select)" },
      { k: "bt", f: "b", n: "Le bouton", q: G + ".mepw-form-pied>.mepw-bt" },
      { k: "etat", f: "e", n: "Le message de réponse", q: G + ".mepw-form-etat", etat: 1 }], si: d => !(d.fx || d.studio) },
  };
  { // l'agenda : tous ses morceaux ont la même écriture dans chaque mise en page (uneDate, elements-agenda.js) ; on ne montre que ceux qui sont dans la page (vu)
    const A = ">.mepw.mepw-agd.mepw-agd.mepw-agd", E = A + " .mepw-ev", m = (k, f, n, c, x) => Object.assign({ k, f, n, q: E + " .mepw-ev-" + c, vu: 1 }, x), g = (k, f, n, q, x) => Object.assign({ k, f, n, q: A + " " + q, vu: 1 }, x);
    MODULES.agenda = { un: "cette date", l: [
      { k: "ev", f: "e", n: "Toutes les dates", q: E }, { k: "evp", f: "e", n: "Une date sur deux", q: E + '[data-p="p"]', vu: 1 },
      m("d", "d", "Jour et mois", "d"), m("n", "d", "Le numéro du jour", "n"), m("j", "d", "Le jour de la semaine", "j"), m("m", "d", "Le mois", "m"),
      m("im", "i", "Les images", "i"), m("cat", "c", "Les catégories", "k"), m("tt", "t", "Les titres", "tt"), m("st", "s", "Les sous-titres", "st"), m("h", "o", "L'heure", "h"), m("l", "o", "Le lieu", "l"), m("v", "o", "La ville", "v"),
      m("x", "x", "Le texte", "x"), m("y", "x", "Durée et âge", "y"), m("p", "p", "Le prix", "p"), m("e", "p", "« Complet », « Entrée libre »…", "e"), m("bt", "b", "Les boutons", "bt"),
      g("gt", "g", "Les titres des mois", ".mepw-agd-gt"), g("fi", "f", "Les boutons de tri", ".mepw-agd-f button"), g("plus", "v", "Le bouton « Voir plus de dates »", "button.mepw-agd-p"), g("fl", "n", "Les flèches", ".mepw-agd-n>button"), g("th", "h", "L'en-tête du tableau", ".mepw-agd-th"), g("cl", "a", "Les clapets", ".mepw-dp>.mepw-cl>i"), g("tp", "a", "Le tampon", ".mepw-ev>svg"), g("cal", "k", "Le calendrier", ".mepw-cal"),
      { k: "un", f: "e", n: "Date", q: i => `${E}[data-i="${i}"]`, par: 1, zero: 1 }, { k: "untt", f: "t", n: "Titre", q: i => `${E}[data-i="${i}"] .mepw-ev-tt`, par: 1, zero: 1 }, { k: "unbt", f: "b", n: "Bouton", q: i => `${E}[data-i="${i}"] .mepw-ev-bt`, par: 1, zero: 1 }] };
  }
  MODULES.reperes = { l: [      // ses repères s'écrivent chez le visiteur (vivant.js)
    { k: "b", f: "b", n: "Tous les repères", q: G + "ul>li>a>b", si: d => !/^(titres|barre)$/.test(d.sorte) }, { k: "bon", f: "b", n: "Le repère où l'on est", q: G + "ul>li>a" + ON + ">b", etat: 1, si: d => !/^(titres|barre)$/.test(d.sorte) },
    { k: "a", f: "a", n: "Chaque ligne", q: G + "ul>li>a", si: d => d.sorte === "titres" }, { k: "aon", f: "a", n: "La ligne où l'on est", q: G + "ul>li>a" + ON, etat: 1, si: d => d.sorte === "titres" },
    { k: "nom", f: "n", n: "Les noms", q: G + "ul>li>a>span", si: d => d.sorte !== "barre" && d.etiq !== "non" }, { k: "nomon", f: "n", n: "Le nom de la partie où l'on est", q: G + "ul>li>a" + ON + ">span", etat: 1, si: d => d.sorte === "titres" }, { k: "barre", f: "j", n: "Ce qui avance", q: G + ".mepw-rep-b", si: d => d.sorte === "barre" }] };
  { // les composants : ce qu'ils ont autour de leur effet
    const c = (t, l) => { MODULES["cp-" + t] = { l: l.map(([k, n, q, f]) => ({ k, f: f || k, n, q: ">.mepw.mepw-cp " + q, vu: 1 })) }; };
    c("compteur", [["n", "Le chiffre", ".mepw-cp-n"], ["leg", "La légende", ".mepw-cp-leg"]]); c("annote", [["m", "Les mots soulignés", ".mepw-cp-m"]]); c("machine", [["tape", "Ce qui s'écrit", ".mepw-cp-tape"]]); c("penche", [["carte", "La carte", ".mepw-cp-carte"], ["leg", "La légende", ".mepw-cp-leg"]]);
    c("avantapres", [["etq", "Les étiquettes", ".mepw-cp-etq"]]); c("livre", [["fl", "Les flèches", ".mepw-cp-fl"]]); c("onde", [["st", "Le titre", ".mepw-cp-st"], ["lire", "Le bouton", ".mepw-cp-lire"], ["tps", "Le temps", ".mepw-cp-tps"]]); c("confettis", [["bout", "Le bouton", ".mepw-cp-bout"]]);
  }
  const RUBS = /^(texte|fond|bordure|coins|fondus|ombre|effets|survol|bords|marges|affichage|avance|partie)$/;

  /* ---------- une clé, sa partie ---------- */
  const TETE = ':is(mep-a[data-id="', FORME = /^:is\((mep-a\[data-id="[^"]+"\])\)(>.*)$/, vues = {};
  const est = s => !!s && s.indexOf(TETE) === 0, la = () => est(sel);
  const listeDe = a => { const m = a && MODULES.hasOwnProperty(a.type) ? MODULES[a.type] : null; return m && !(m.si && !m.si(a.data || {})) ? m.l : []; };
  const PLAT = ">.mepw>table>", CASES = ">.mepw>.mepw-tab-d>table>";      // un tableau dont on travaille les cases a une boîte de plus (mod-tableau.js)
  const cle = (M, p, i, a) => `:is(${M})${p.cle ? p.cle(a || ajoutDe(M), i) : p.par ? p.q(p.zero ? i : i + 1) : p.q.indexOf(PLAT) === 0 && ((a || ajoutDe(M) || {}).data || {}).cases ? p.q.replace(PLAT, CASES) : p.q}`;
  const moduleDe = s => { const m = FORME.exec(s || ""); return m ? m[1] : null; };
  function motifs(type) {             // de quoi reconnaître une partie à son sélecteur, une fois par sorte de module
    const sur = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return vues[type] = vues[type] || MODULES[type].l.map(p => p.lit ? [p] : [p, new RegExp("^" + (p.par ? sur(p.q("§")).replace("§", "(\\d+)") : sur(p.q)) + "$")]);
  }
  function lis(s) {                   // { M, a, p, i } : le module, son ajout, la partie, le rang de l'entrée
    const m = FORME.exec(s || ""), a = m && ajoutDe(m[1]); if (!a || !MODULES.hasOwnProperty(a.type)) return null;
    const t = m[2].replace(CASES, PLAT); for (const [p, re] of motifs(a.type)) { if (p.lit) { const f = p.lit(m[2]); if (f) return { M: m[1], a, p, i: f(TableauPlus.nc(a)) }; continue; } const r = re.exec(t); if (r) return { M: m[1], a, p, i: p.par ? +r[1] - (p.zero ? 0 : 1) : 0 }; }
    return null;
  }
  const entrees = a => a && a.type === "tableau" ? TableauPlus.entrees(a) : (((a || {}).data || {}).items || []).filter(Boolean);
  const coffre = q => q.p.par ? entrees(q.a)[q.i] : q.a.data;
  const tenus = s => { const q = lis(s), o = q && coffre(q); return o && o.parts ? o.parts[q.p.k] : undefined; };
  function tient(s, it) {             // range les réglages d'une partie dans son module ; rien : les oublier
    const q = lis(s), o = q && (q.p.par ? entrees(q.a)[q.i] : q.a.data = q.a.data || {}); if (!o) return;
    if (it) (o.parts = o.parts || {})[q.p.k] = it; else if (o.parts) { delete o.parts[q.p.k]; if (!Object.keys(o.parts).length) delete o.parts; }
  }
  const dessous = new Proxy({}, {     // sous P.el : il répond pour les clés des parties, et laisse tout le reste comme un objet ordinaire
    get: (t, k) => typeof k === "string" && est(k) ? tenus(k) : t[k],
    has: (t, k) => typeof k === "string" && est(k) ? !!tenus(k) : k in t,
    set: (t, k, v, r) => { if (typeof k === "string" && est(k)) { tient(k, v); return true; } return Reflect.defineProperty(r, k, { value: v, writable: true, enumerable: true, configurable: true }); },
  });
  const pose = () => { if (P && P.el && Object.getPrototypeOf(P.el) !== dessous) Object.setPrototypeOf(P.el, dessous); };
  function chaque(a, f) {             // f(partie, rang, réglages) pour toutes celles qui en ont
    if (!a || !a.data || !MODULES.hasOwnProperty(a.type)) return; const l = MODULES[a.type].l;
    const t = a.data.parts; if (t) l.forEach(p => { if (!p.par && t[p.k]) f(p, 0, t[p.k]); });      // f peut retirer la dernière partie, et sa liste avec (menage) : on garde celle du départ
    entrees(a).forEach((x, i) => { const u = x.parts; if (u) l.forEach(p => { if (p.par && u[p.k]) f(p, i, u[p.k]); }); });
  }
  function menage() {                 // les parties remises d'origine ne laissent rien derrière elles. Rend vrai si la liste a changé
    let n = 0; pose();
    Object.keys(P.el).filter(est).forEach(k => { const it = P.el[k]; delete P.el[k]; tient(k, it); n++; });      // un réglage écrit avant que P.el les connaisse
    P.aj.forEach(a => chaque(a, (p, i, it) => { if (vide(it)) { tient(cle(cleAjout(a), p, i, a), null); n++; } })); return n > 0;
  }

  /* ---------- vers la page ---------- */
  function etend(el, aj) {            // pour compile (moteur.js) : les réglages des éléments, et ceux des parties à leur clé. Sans partie réglée, la liste telle quelle
    let r = el;
    (aj || []).forEach(a => chaque(a, (p, i, it) => {
      if (r === el) r = Object.assign({}, el);
      const m = Object.assign({}, it.d, it.m); if (!(it.m || {}).hide) delete m.hide;      // le téléphone suit l'ordinateur, sauf pour ce qu'on y a changé, et ce qu'on y cache
      r[cle(cleAjout(a), p, i, a)] = Object.assign({}, it, { m });
    }));
    return r;
  }

  /* ---------- choisir une partie ---------- */
  let vu = null;                      // l'élément de la page d'où l'on est parti, celui que le volet lit
  const visibles = s => { try { return [...doc.querySelectorAll(s)].filter(x => x.getClientRects().length); } catch (e) { return []; } };
  function tenu(s) {                  // l'élément qui représente cette partie : de préférence dans son état ordinaire (« tous les onglets » se lit sur un onglet qui n'est pas celui qu'on a choisi)
    if (!doc) return null; if (s === sel && vu && vu.isConnected && vu.ownerDocument === doc && vu.matches(s)) return vu;
    const l = visibles(s), q = lis(s); return (q && !q.p.etat && l.find(x => !x.classList.contains("on") && !x.classList.contains("mepw-ici") && !x.closest("details[open]>summary"))) || l[0] || doc.querySelector(s);
  }
  function entre(s, e) {
    pose(); const q = lis(s); if (!q) return; finTexte();
    if (q.p.etat || q.p.par) montre_(q); vu = e && e.matches(s) ? e : null;
    sel = s; sels = [s]; jalonSel = null; cote = "haut"; oublieOrigines(); suitSurvol(); peint(); surveilleOrigine();
  }
  function montre_(q) {               // une partie d'une entrée, ou dans un état, se voit pour se régler : son onglet s'ouvre, un volet se déplie
    if (!/^(onglets|accordeon)$/.test(q.a.type)) return; if (q.a.type === "onglets") { if (q.p.par && q.p.k !== "un") Zones.ouvre(q.M, q.i); return; }
    const l = visibles(`:is(${q.M})>.mepw>details`), d = q.p.par ? l[q.i] : l.find(x => x.open) || l[0]; if (d && !d.open) { d.open = true; Zones.mesure(); }
  }
  function sort() { if (!la()) return false; const m = trouve(moduleDe(sel)); vu = null; oublieOrigines(); choisit(m || null, false, true); return true; }

  function sous(x, M) {               // les parties de ce module sous cet élément de la page, de la plus petite à la plus grande : [{ s, p, i, e }]
    const a = ajoutDe(M), m = trouve(M), r = []; if (!a || !m) return r;
    for (let e = x && x.nodeType === 1 ? x : x && x.parentElement; e && e !== m; e = e.parentElement) {
      if (e.tagName === "MEP-A") return [];      // un objet posé dans le module : c'est lui qu'on vise
      listeDe(a).forEach(p => { if (p.si && !p.si(a.data || {})) return; if (!p.par) { const s = cle(M, p); if (e.matches(s)) r.push({ s, p, i: 0, e }); return; } const i = entrees(a).findIndex((y, k) => e.matches(cle(M, p, k))); if (i >= 0) r.push({ s: cle(M, p, i), p, i, e }); });
    }
    return r;
  }
  function vise(x, M, encore) {       // la partie qu'un clic choisit : celle de la sorte qu'on règle déjà, sinon la plus générale ; encore : un second clic au même endroit, la sienne seule
    const l = sous(x, M), q = la() ? lis(sel) : null; if (!l.length) return null; const e = l[0].e, ici = l.filter(o => o.e === e), f = ici[0].p.f;
    if (q && q.M === M && q.p.f === f) {
      const meme = ici.find(o => o.p.k === q.p.k); if (encore && meme && !q.p.par) { const un = ici.find(o => o.p.par && !o.p.etat); if (un) return un; }
      if (meme) return meme; if (q.p.etat && !q.p.par) return { s: sel, e: null };      // l'état (« l'onglet choisi ») qu'on est en train de régler : on y reste, c'est un autre onglet qui le montre
    }
    return ici.find(o => !o.p.par && !o.p.etat) || ici[0];
  }
  let sousDroit = null;
  function menu() {                   // au clic droit sur un module : dessiner la partie qui est sous la souris, toutes ou celle-là seule
    const x = sousDroit, M = la() ? moduleDe(sel) : sel, a = ajoutDe(M); sousDroit = null; if (!x || !x.isConnected || !a || !listeDe(a).length) return [];
    const l = sous(x.nodeType === 1 ? x : x.parentElement, M).filter(o => o.s !== sel).slice(0, 5); return l.length ? ["-", { t: "Dessiner" }, ...l.map(o => ({ l: nomPartie(o.p.par ? { p: o.p, a, i: o.i } : { p: o.p }, true), f: () => entre(o.s, o.e) })), "-"] : [];
  }
  let dernierClic = null;
  function presse(ev) {               // la souris s'enfonce pendant qu'on règle une partie : une autre partie du même module se choisit d'un clic. Rend vrai si le geste est pris
    if (!la() || ev.shiftKey || ev.metaKey || ev.ctrlKey) return false; const M = moduleDe(sel), m = trouve(M), x = ev.target.nodeType === 1 ? ev.target : ev.target.parentElement; if (!m || !x || !m.contains(x)) return false;
    const o = vise(x, M, dernierClic === x); if (!o) return false; dernierClic = x; const nav = x.closest("[data-mepw-nav]");
    setTimeout(() => { if (o.s !== sel) entre(o.s, o.e); else { vu = o.e; peint(); } }, nav ? 30 : 0);      // un onglet, un titre de volet : il s'ouvre d'abord
    return true;
  }

  /* ---------- le volet de droite ---------- */
  const nomPartie = (q, court) => q.p.par ? `${q.p.n} « ${titre(q.a, q.i)} »` : court ? q.p.n.replace(/^(La |Le |Les |L')/, "").replace(/^./, c => c.toUpperCase()) : q.p.n;
  function titre(a, i) { const x = entrees(a)[i] || {}, t = String(x.t || x.l || x.nom || (x.r && RESEAUX[x.r] && RESEAUX[x.r][0]) || "").trim() || (x.texte ? brut(x.texte).trim() : ""); return !t ? `n° ${i + 1}` : t.length > 24 ? t.slice(0, 23).trim() + "…" : t; }
  const nom = s => { const q = lis(s); return q ? nomPartie(q) : "Partie"; };
  const regle = s => { const it = tenus(s); return !!it && !vide(it); };
  const seVoit = (a, M, p) => !doc || (p.par ? entrees(a).map((x, i) => cle(M, p, i)) : [cle(M, p)]).some(s => s === sel || visibles(s).some(e => !e.closest(".mepw-lu")));      // .mepw-lu : seulement pour les lecteurs d'écran
  function puces(a) {                 // toutes les parties du module : un clic en choisit une ; un point sur celles qui ont des réglages
    const M = cleAjout(a), d = a.data || {}, l = listeDe(a).filter(p => (!p.si || p.si(d)) && (!p.vu || seVoit(a, M, p))), ici = la() ? lis(sel) : null, n = entrees(a).length;
    const puce = (s, t, on, aide) => `<button data-act="partie" data-v="${esc(s)}" class="${on ? "on" : ""}"${aide ? ` title="${esc(aide)}"` : ""}>${esc(t)}${regle(s) ? " <b>•</b>" : ""}</button>`;
    let h = `<div class="fil parties">${l.filter(p => !p.par).map(p => puce(cle(M, p), nomPartie({ p }, true), sel === cle(M, p), p.etat ? "Seulement dans cet état : le reste ne change pas" : "")).join("")}</div>`;
    const par = l.filter(p => p.par); if (par.length && n) {
      const k = ici && ici.p.par ? ici.i : ouverts[M + "|items"] != null && ouverts[M + "|items"] < n && ouverts[M + "|items"] >= 0 ? ouverts[M + "|items"] : 0;
      h += `<div class="rang"><label>Seulement</label><select data-partie-i title="Ce qui se règle ici ne change que ${esc(MODULES[a.type].un || "celui-là")}">${entrees(a).map((x, i) => `<option value="${i}"${i === k ? " selected" : ""}>${esc(titre(a, i))}</option>`).join("")}</select></div>
        <div class="fil parties">${par.map(p => puce(cle(M, p, k), p.n, sel === cle(M, p, k))).join("")}</div>`;
    }
    return h;
  }
  function volet(a) {                 // dans le volet d'un module : la rubrique « Dessin »
    if (!listeDe(a).length) return "";
    return groupe("parties", "Dessiner chaque partie", `<p class="petit">Choisir une partie : elle se règle alors comme un objet à elle seule, avec toutes les rubriques (texte, fond, bordure, ombre, effets, survol, découpe, marges).</p>${puces(a)}`, true);
  }
  function entete(e, ou) {            // le haut du volet quand une partie est choisie
    const q = lis(sel), E = ELEMENTS[q.a.type], it = P.el[q.M] || {}, n = visibles(sel).length;
    return `<div class="entete"><span class="ic">✎</span><div><b>${esc(nomPartie(q))}</b><small>${esc(it.alias || E.nom)} · ${q.p.par || n < 2 ? "" : n + " dans la page · "}réglages pour ${ou}</small></div></div>${voletTablette([])}
    <div class="bloc"><div class="outils">${bouton("partieSort", `← ${esc(it.alias || E.nom)}`, ' title="Revenir au module entier (Échap)"')}${bouton("partieZero", "↺ D'origine", ` title="Oublier les réglages de cette partie"${regle(sel) ? "" : " disabled"}`)}</div>${puces(q.a)}
    ${q.p.etat ? `<p class="petit">Ce qui se règle ici ne vaut que dans cet état : le passage de l'un à l'autre se fond tout seul.</p>` : ""}${appareil === "m" ? `<p class="petit">Le téléphone reprend l'ordinateur ; ce qu'on change ici ne vaut que pour lui.</p>` : ""}</div><!--rubriques-->`;
  }
  function place(e, g) {              // sa taille et sa place : sous « Place »
    const q = lis(sel);
    return groupe("partie", "Place et taille", `${num("Largeur", "g.w", { min: 0, u: "px", ph: Math.round(e.offsetWidth || 0) })}${num("Hauteur", "g.h", { min: 0, u: "px", ph: Math.round(e.offsetHeight || 0) })}
      ${num("Décalage →", "g.x", { u: "px" })}${num("Décalage ↓", "g.y", { u: "px" })}${num("Rotation", "g.rot", { min: -180, max: 180, pas: 0.5, u: "°" })}${num("Échelle", "g.sc", { min: 0.1, max: 4, pas: 0.01 })}
      ${num("Inclinaison ↔", "g.incx", { min: -60, max: 60, u: "°" })}${num("Inclinaison ↕", "g.incy", { min: -60, max: 60, u: "°" })}
      <p class="petit">Un décalage, une rotation ou une inclinaison ne déplacent pas ${q.p.par ? "ses voisins" : "les autres parties"}.</p>`, true);
  }
  function refuse(quoi) { const q = lis(sel); if (!q) return false; dit(`« ${quoi} » vaut pour tout le module. Revenir d'abord à lui : « ← ${(P.el[q.M] || {}).alias || ELEMENTS[q.a.type].nom} », ou Échap.`, 6000); return true; }
  const FAITS = {
    partie: ev => entre(ev.currentTarget.dataset.v),
    partieSort: () => sort(),
    partieZero: () => { tient(sel, null); oublieOrigines(); rendu(); valide(); peint(); dit(`${nom(sel)} : comme à l'origine`); },
  };
  function branche() {                // l'entrée dont on règle une partie : la liste déroulante du volet
    const c = panneau.querySelector("[data-partie-i]"); if (!c) return;
    c.addEventListener("change", () => { const i = +c.value, q = la() ? lis(sel) : null, M = q ? q.M : sel; if (!M) return; if (q && q.p.par) { entre(cle(M, q.p, i)); return; } ouverts[M + "|items"] = i; if (/^(onglets|accordeon)$/.test(ajoutDe(M).type)) Zones.ouvre(M, i); peint(); });
  }
  return { MODULES, RUBS, est, la, lis, cle, moduleDe, listeDe, entre, sort, tenu, tient, tenus, pose, menage, etend, chaque, presse, sous, menu, droit: x => { sousDroit = x; }, volet, entete, place, nom, refuse, branche, visibles, FAITS };
})();
