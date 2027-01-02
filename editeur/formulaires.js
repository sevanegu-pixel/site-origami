/* Origami Atelier : les formulaires faits dans le créateur de formulaires. Ce fichier dit comment ils s'écrivent dans la page (html, css) ;
   la fenêtre est dans formulaires-studio.js, ses modèles et ses styles tout faits dans formulaires-modeles.js, et ce qui les fait vivre sur
   le site dans formulaires-vit.js (et formulaires-dates.js, pour les dates).

   C'est le même élément « formulaire » que celui d'elements.js, avec des réglages en plus. Un formulaire qui n'en a aucun s'écrit comme avant,
   à l'octet près : les pages enregistrées ne changent pas. Le premier réglage du créateur pose data.fx = 1 (prepare) ; il s'écrit alors
   avec la classe « mepw-fx » et ses propres règles, qui pèsent toujours plus que celles d'elements.js.
   Ce qu'il garde en plus de champs, mail, objet, merci, bouton, et des couleurs du groupe « Présentation » (cf, cc, cb, ce, cr, cp, cx, lt, lc, ob, bf, bc, br, bp, bt, bal) :
     champs[] : id (jamais repris), type, l, ph, req, opts, rows, et : aide, val, nomm (nom dans le mail), w, wt, wm (largeur en douzièmes : ordinateur,
       tablette, téléphone), ic (icône), av, ap (mots devant, derrière), min, max, pas, u (unité), mn, mx (caractères), cmin, cmax (réponses), cpt (compteur),
       fmt, re (forme), err (mot en cas d'erreur), autre, ox { choix : { p prix, i image, a aide } }, dispo, st (style des choix), g, d (mots aux deux bouts),
       pl (plusieurs), ext, mo, tr [{ c, p, x }], base, dec, de, cle, rep, a (allure à lui) et si { m : "un" | "tous", x, r : [[champ, signe, valeur]] } ;
       pour une date : sd (la façon de la choisir, DATES ; rien : d'après l'usage), ud (usage : naissance, venir, passe, libre), pr (m : mois et année, a : année), fd (ce qui
       sépare), mo (mois courts ou en chiffres), js (jours de la semaine possibles), df (dates fermées), mm (deux mois), rac (raccourcis), dim, tn, jn, ja, agn, agx, age ;
       pour une heure : sh (liste, puces), hd, hf, hp
     s : l'allure ; b : le comportement (voir les réglages du créateur, qui les nomment tous). */
"use strict";
const Formu = (() => {
  /* ---------- les sortes de champs : [nom, icône (tracé 20 × 20), ce qu'en contient un nouveau] ---------- */
  const SORTES = {
    texte: ["Texte court", "M2.5 6.5h15v7h-15zM5.5 8.8v2.4", { l: "Nom" }],
    zone: ["Texte long", "M2.5 3.5h15v13h-15zM5.5 7h9M5.5 10h9M5.5 13h5", { l: "Message", rows: 5 }],
    email: ["Adresse e-mail", "M2.5 5h15v10.5h-15zM3 5.5l7 5.5 7-5.5", { l: "E-mail", req: true }],
    tel: ["Téléphone", "M5 2.5h2.6l1.3 4-1.8 1.3a10 10 0 0 0 5 5l1.3-1.8 4 1.3V15a2.5 2.5 0 0 1-2.8 2.5A13.5 13.5 0 0 1 2.5 5.3 2.5 2.5 0 0 1 5 2.5z", { l: "Téléphone" }],
    nombre: ["Nombre", "M7 3L5.5 17M14 3l-1.5 14M3 7.5h14M2.5 12.5h14", { l: "Nombre" }],
    url: ["Adresse web", "M8.3 11.7a3.3 3.3 0 0 0 4.7 0l2.6-2.6a3.3 3.3 0 0 0-4.7-4.7l-.9.9M11.7 8.3a3.3 3.3 0 0 0-4.7 0l-2.6 2.6a3.3 3.3 0 0 0 4.7 4.7l.9-.9", { l: "Site web", ph: "https://…" }],
    choix: ["Liste déroulante", "M2.5 6h15v8h-15zM11.5 9l2 2 2-2", { l: "Choisir", opts: "Premier choix\nDeuxième choix\nTroisième choix" }],
    radio: ["Un seul choix", "M6 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 16.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM11.5 6h6M11.5 14h6", { l: "Un seul choix", opts: "Premier choix\nDeuxième choix\nTroisième choix" }],
    cases: ["Plusieurs choix", "M3.5 3.5h5v5h-5zM3.5 11.5h5v5h-5zM4.8 6l1.2 1.2L8.5 4M11.5 6h6M11.5 14h6", { l: "Plusieurs choix", opts: "Premier choix\nDeuxième choix\nTroisième choix" }],
    images: ["Choix en images", "M2.5 4h6.5v8H2.5zM11 4h6.5v8H11zM2.5 15h6.5M11 15h6.5M3.5 10.5l2-2.5 2 2.5", { l: "Choisir une image", opts: "Premier choix\nDeuxième choix\nTroisième choix", dispo: "3" }],
    coche: ["Case à cocher", "M4 4h12v12H4zM6.8 10.2l2.4 2.4 4.6-5", { l: "J'accepte que mes réponses servent à me recontacter" }],
    inter: ["Interrupteur", "M6.5 5.5h7a4.5 4.5 0 0 1 0 9h-7a4.5 4.5 0 0 1 0-9zM13.5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z", { l: "Recevoir les nouvelles" }],
    note: ["Étoiles", "M10 2.8l2.2 4.7 5.1.6-3.8 3.5 1 5.1L10 14.2l-4.5 2.5 1-5.1L2.7 8.1l5.1-.6z", { l: "Votre note" }],
    echelle: ["Échelle", "M2.5 7.5h15v5h-15zM6.3 7.5v5M10 7.5v5M13.7 7.5v5", { l: "De 0 à 10", min: 0, max: 10, g: "Pas du tout", d: "Tout à fait" }],
    curseur: ["Curseur", "M2.5 10h6M13 10h4.5M10.7 12.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z", { l: "Curseur", min: 0, max: 100, val: "50" }],
    compteur: ["Compteur", "M2.5 5.5h15v9h-15zM7 5.5v9M13 5.5v9M4 10h1.6M14.5 10h1.6M15.3 9.2v1.6", { l: "Nombre de places", min: 1, max: 10, val: "1" }],
    date: ["Date", "M3 4.5h14V17H3zM3 8.3h14M6.7 2.5v3.5M13.3 2.5v3.5", { l: "Date" }],
    heure: ["Heure", "M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM10 5.8V10l2.8 1.8", { l: "Heure" }],
    dateheure: ["Date et heure", "M3 4.5h14v5M3 4.5V17h6M3 8.3h14M6.7 2.5v3.5M13.3 2.5v3.5M14 18a3.8 3.8 0 1 0 0-7.6 3.8 3.8 0 0 0 0 7.6zM14 12.3v2l1.3.8", { l: "Date et heure" }],
    periode: ["Période", "M2.5 5h6v10h-6zM11.5 5h6v10h-6zM2.5 8h6M11.5 8h6M8.5 11.5h3", { l: "Dates souhaitées" }],
    fichier: ["Fichier à joindre", "M14.5 9.5l-5 5a3 3 0 0 1-4.3-4.3l6-6a2 2 0 0 1 2.9 2.9l-5.8 5.8a1 1 0 0 1-1.4-1.4l4.8-4.9", { l: "Joindre un fichier" }],
    titre: ["Titre", "M4 4.5h12M10 4.5V16M7.5 16h5", { l: "Vos coordonnées" }],
    par: ["Paragraphe", "M3 5h14M3 8.5h14M3 12h14M3 15.5h8", { l: "Quelques mots pour expliquer la suite." }],
    trait: ["Séparation", "M2.5 10c2-2 3.5-2 5 0s3 2 5 0 3.5-2 5 0", {}],
    espace: ["Espace", "M3 4h14M3 16h14M10 6.5v7M7.8 8.5L10 6.3l2.2 2.2M7.8 11.5l2.2 2.2 2.2-2.2", { h: 24 }],
    etape: ["Nouvelle étape", "M3 5h8v10H3zM13.5 7l3 3-3 3", { l: "Étape suivante" }],
    total: ["Total calculé", "M14.5 4H5l5 6-5 6h9.5", { l: "Total", u: "CHF" }],
    cache: ["Valeur cachée", "M2.5 10S5.3 5 10 5s7.5 5 7.5 5-2.8 5-7.5 5-7.5-5-7.5-5zM4 16.5l12-13", { l: "Page", de: "page" }],
    robot: ["Question anti-robot", "M5 7.5h10v8H5zM10 7.5V4.5M10 4.5h.01M8 11h.01M12 11h.01M2.8 10v3M17.2 10v3", { l: "Combien font trois et quatre ?", rep: "7", req: true }],
  };
  const NEUVES = ["images", "inter", "note", "echelle", "curseur", "compteur", "dateheure", "periode", "fichier", "par", "trait", "espace", "etape", "total", "cache", "robot"];      // celles que le formulaire simple ne connaît pas
  NEUVES.forEach(k => { CHAMPS[k] = { images: "Choix en images", note: "Étoiles", echelle: "Échelle (0 à 10)", compteur: "Compteur (− 1 +)", etape: "Nouvelle étape (pas un champ)", par: "Paragraphe (pas un champ)", trait: "Séparation (pas un champ)", espace: "Espace (pas un champ)" }[k] || SORTES[k][0]; });
  const ENVOIS = {};                 // d'autres façons de recevoir les réponses que le mail, ajoutées par d'autres modules : clé → { nom, aide, reglages : d => html } ; les cases de « reglages » portent data-p="d.<clé>.…" (formulaires-studio.js), et le site les lit par window.mepEnvois[clé] (formulaires-vit.js)
  const MUETS = /^(titre|par|trait|espace|etape)$/, BOITES = /^(texte|zone|email|tel|nombre|url|choix|date|heure|dateheure|robot)$/, CHOIX = /^(choix|radio|cases|images)$/;
  const est = d => !!(d && (d.fx || (d.champs || []).some(c => c && NEUVES.includes(c.type))));

  /* ---------- les dessins : icônes (24 × 24), signes des cases (20 × 20), étoiles (24 × 24), flèches (12 × 12) ---------- */
  const ICONES = {
    pers: ["Personne", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c.6-4 3.8-6 8-6s7.4 2 8 6"], groupe: ["Groupe", "M9 11a3.2 3.2 0 1 0 0-6.4A3.2 3.2 0 0 0 9 11zM2.5 19c.5-3.4 3-5.2 6.5-5.2s6 1.8 6.5 5.2M16 5a3 3 0 0 1 0 5.8M18 14.2c2 .7 3.2 2.3 3.5 4.8"],
    mail: ["Enveloppe", "M3 6h18v12.5H3zM3.5 6.5L12 13.5l8.5-7"], tel: ["Téléphone", "M6 3h3l1.6 5-2.2 1.6a12 12 0 0 0 6 6l1.6-2.2 5 1.6v3a3 3 0 0 1-3.3 3A16.4 16.4 0 0 1 3 6.3 3 3 0 0 1 6 3z"],
    lieu: ["Lieu", "M12 21s7-6.3 7-11.6A7 7 0 0 0 5 9.4C5 14.7 12 21 12 21zM12 12a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z"], maison: ["Maison", "M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-6h4v6"],
    date: ["Calendrier", "M4 5.5h16V20H4zM4 10h16M8 3v4M16 3v4"], heure: ["Horloge", "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5.2l3.4 2"], billet: ["Billet", "M3 8.5V6h18v2.5a3.5 3.5 0 0 0 0 7V18H3v-2.5a3.5 3.5 0 0 0 0-7zM14.5 6v12"],
    bulle: ["Bulle", "M4 5h16v11h-8l-5 4v-4H4z"], crayon: ["Crayon", "M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"], loupe: ["Loupe", "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.4 15.4L21 21"], lien: ["Lien", "M10 14a4 4 0 0 0 5.7 0l3.1-3.1a4 4 0 0 0-5.7-5.7L12 6.3M14 10a4 4 0 0 0-5.7 0l-3.1 3.1a4 4 0 0 0 5.7 5.7l1.1-1.1"],
    coeur: ["Cœur", "M12 20S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3C20 15 12 20 12 20z"], etoile: ["Étoile", "M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"], cadeau: ["Cadeau", "M4 9h16v4H4zM5.5 13v7h13v-7M12 9v11M12 9S7 9 7 6.2C7 3.6 11 4 12 9zM12 9s5 0 5-2.8C17 3.6 13 4 12 9z"],
    argent: ["Argent", "M3 6.5h18v11H3zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 12h.01M18 12h.01"], cadenas: ["Cadenas", "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"], musique: ["Musique", "M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z"],
    avion: ["Avion en papier", "M3 11.5L21 4l-5 16-4.5-6.5zM11.5 13.5L21 4"], fleche: ["Flèche", "M4 12h15M13 6l6 6-6 6"], coche: ["Coche", "M4.5 12.5l5 5 10-11"], soleil: ["Soleil", "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"],
  };
  const SIGNES = {
    coche: ["Coche", "M4 10.5l4 4 8-9"], cochem: ["Coche à la main", "M3.4 11.2c1.7 1 3 2.6 3.9 4.6C9.3 10.7 12.6 6.2 17.6 3"], croix: ["Croix", "M5 5l10 10M15 5L5 15"], croixm: ["Croix à la main", "M4.2 5.3c3.5 2.4 7 6 10.8 10.2M15.8 4C12 7.3 8 11.5 4.6 16.2"],
    gribouillis: ["Gribouillis", "M3 6l13-2L4 11l13-1L5 16l11-1"], trait: ["Trait", "M4 10h12"], point: ["Point", "M10 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z", 1], carre: ["Carré", "M5 5h10v10H5z", 1], losange: ["Losange", "M10 3.5l6.5 6.5-6.5 6.5L3.5 10z", 1],
    coeur: ["Cœur", "M10 16.8S2.8 12.5 2.8 7.7A3.8 3.8 0 0 1 10 5.7a3.8 3.8 0 0 1 7.2 2c0 4.8-7.2 9.1-7.2 9.1z", 1], etoile: ["Étoile", "M10 2.3l2.4 5 5.5.7-4 3.8 1 5.4-4.9-2.6-4.9 2.6 1-5.4-4-3.8 5.5-.7z", 1], plein: ["Rien (la case se remplit)", ""],
  };
  const ETOILES = {
    etoile: ["Étoile", "M12 1.8l3.1 6.4 7 .9-5.1 4.9 1.2 7L12 17.6 5.8 21 7 14 1.9 9.1l7-.9z"], etoilem: ["Étoile tordue", "M12.6 1.3l2.4 7.2 7.7-.5-6 5.3 3 7.6-7.1-3.8-6.6 4.7 1.7-7.7L1.3 9.5l7.4-1.2z"], coeur: ["Cœur", "M12 21S2.3 15.2 2.3 8.7A5.2 5.2 0 0 1 12 5.9a5.2 5.2 0 0 1 9.7 2.8C21.7 15.2 12 21 12 21z"],
    rond: ["Rond", "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z"], carre: ["Carré tordu", "M3.5 4.5l16-1.5 1.3 16.5-17.8 1z"], flamme: ["Flamme", "M12 1.5c.6 4.5 6.5 6.8 6.5 13A6.5 6.5 0 0 1 12 22a6.5 6.5 0 0 1-6.5-7.5c0-3 2-4.5 2.6-7 1.3.8 2 2 2.2 3.4C12 8.5 12.8 5 12 1.5z"], eclair: ["Éclair", "M13.5 1.5L4 13.5h6.5L9 22.5l10.5-13H13z"], masque: ["Sourire", "M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zM8.5 7.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM15.5 7.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM6.7 13.3h10.6c-.7 3-2.7 4.8-5.3 4.8s-4.6-1.8-5.3-4.8z"],
  };
  const FLECHES_L = { "": ["Chevron", "M2 4.2l4 4 4-4"], triangle: ["Triangle", "M1.5 3.5h9L6 9.5z", 1], plus: ["Plus", "M6 1.5v9M1.5 6h9"], main: ["À la main", "M1.6 3.8c1.8 1 3.3 2.6 4.2 4.7C6.8 6.3 8.3 4.5 10.6 3.3"], double: ["Haut et bas", "M3 4.8l3-3 3 3M3 7.2l3 3 3-3"], aucune: ["Aucune", ""] };
  const dessin = (boite, x, plus) => `<svg viewBox="0 0 ${boite} ${boite}"${plus || ""}>${x && x[1] ? `<path d="${x[1]}"${x[2] ? ' class="p"' : ' pathLength="1"'}/>` : ""}</svg>`;

  /* ---------- de petits outils ---------- */
  const mots = t => esc(t == null ? "" : t).replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, x, u) => { const v = adresse(u.replace(/&amp;/g, "&")); return `<a href="${esc(v)}"${/^https?:/i.test(v) ? ' target="_blank" rel="noopener"' : ""}>${x}</a>`; })
    .replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>").replace(/\r?\n/g, "<br>");      // dans un intitulé, une aide ou un paragraphe : [mots](adresse) fait un lien, **mots** du gras
  const nuM = t => String(t == null ? "" : t).replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, "$1").replace(/\*\*/g, "");      // les mêmes, sans ces signes
  const n_ = (v, x) => v == null || v === "" || isNaN(v) ? x : +v;
  const lignes = t => String(t || "").split("\n").map(x => x.trim()).filter(Boolean);
  const alea = g => { g = Math.abs(Math.round(g * 7919 + 101)) % 2147483646 + 1; const r = () => (g = g * 16807 % 2147483647, g / 2147483647); r(); r(); return r; };      // un tirage qui rend toujours les mêmes nombres pour la même graine
  const d1 = v => +v.toFixed(1);
  const clarte = v => { const h = hexCouleur(v); if (!h) return null; const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return 0.299 * r + 0.587 * g + 0.114 * b; };      // 0 noir, 1 blanc ; null : on ne sait pas
  const surCouleur = v => { const c = clarte(v); return c == null ? null : c > 0.56 ? "#0b0a10" : "#ffffff"; };      // de quoi écrire sur cette couleur
  const idNeuf = L => { const pris = new Set((L || []).map(c => c && c.id)); let i = 1; while (pris.has("c" + i)) i++; return "c" + i; };
  const ident = (c, i) => String(c.id || "r" + i).replace(/[^\w-]/g, "");
  function prepare(d) {               // un formulaire d'avant entre dans le créateur : mêmes champs, mêmes couleurs, et de quoi les régler plus loin
    if (d.fx) { (d.champs || []).forEach(c => { if (c && !c.id) c.id = idNeuf(d.champs); if (c && !SORTES[c.type]) c.type = "texte"; }); d.s = d.s || {}; d.b = d.b || {}; if (d.b.fete === 1 || d.b.fete === true) d.b.fete = "papier"; return d; }
    d.fx = 1; d.champs = (d.champs || []).filter(Boolean); d.s = d.s || {}; d.b = d.b || {};
    const cols = bornes(d.cols, 1, 3, 1), colst = aPartTab(d.colst, 1, 3), colsm = aPartTab(d.colsm, 1, 3);
    d.champs.forEach(c => {
      if (!c.id) c.id = idNeuf(d.champs);
      if (!SORTES[c.type]) c.type = "texte";
      if (c.type === "titre") return;      // un titre prend toute la largeur
      const part = n => !n || n === 1 || c.large ? 12 : 12 / n;
      if (part(cols) !== 12) c.w = part(cols); if (colst && part(colst) !== part(cols)) c.wt = part(colst); if (colsm && part(colsm) !== 12) c.wm = part(colsm);
      delete c.large;
    });
    ["cols", "colst", "colsm"].forEach(k => delete d[k]);
    return d;
  }
  const COMPLETE = [[/^pr[ée]nom/i, "given-name"], [/^nom de famille/i, "family-name"], [/^(nom|votre nom)/i, "name"], [/organisation|compagnie|structure|soci[ée]t[ée]|entreprise|association/i, "organization"], [/^(npa|code postal)/i, "postal-code"], [/^(ville|localit[ée]|commune)/i, "address-level2"], [/^(adresse|rue)/i, "street-address"], [/^pays/i, "country-name"]];
  const FORMES_TEXTE = { npa: ["Code postal suisse", "[1-9]\\d{3}", "numeric"], chiffres: ["Des chiffres seulement", "[\\d\\s]+", "numeric"], lettres: ["Des lettres seulement", "[^\\d]+", ""], iban: ["IBAN", "[A-Z]{2}\\d{2}(?:\\s?[A-Z\\d]{2,4}){3,8}", ""], plaque: ["Plaque suisse", "[A-Z]{2}\\s?\\d{1,6}", ""] };

  /* ---------- les dates ----------
     Chacune a sa façon d'être choisie (sd). Sans choix, l'usage décide : trois listes pour une naissance (1997 est à un clic), un calendrier sinon. */
  const DATES = {
    cal: ["Calendrier", "Il s'ouvre sous le champ. Un clic sur le mois ou l'année, et l'on y va tout droit ; la date peut aussi s'écrire."], listes: ["Trois listes", "Jour, mois, année : le plus simple pour une date de naissance."],
    saisie: ["À écrire", "24/01/1997 : les barres se mettent toutes seules. « 24 janvier 1997 » marche aussi."], molettes: ["Molettes", "Trois colonnes à faire défiler, comme sur un téléphone."],
    calo: ["Calendrier posé", "Toujours ouvert, dans le formulaire."], jours: ["Prochains jours", "Des étiquettes : aujourd'hui, demain, après-demain…"], natif: ["Du navigateur", "Chaque navigateur a le sien, avec son allure à lui."],
  };
  const USAGES = { naissance: "Une naissance", venir: "Une date à venir", passe: "Une date passée", libre: "N'importe laquelle" }, EST_DATE = /^(date|dateheure|periode)$/, NAISSANCE = /naissance|\bn[ée](?:\(e\)|[·.]e|e)? le\b|anniversaire/i;
  const usage = c => USAGES[c.ud] ? c.ud : NAISSANCE.test(nuM(c.l || c.ph || "")) ? "naissance" : "";
  const faconsDe = c => Object.keys(DATES).filter(k => c.type === "periode" ? /^(cal|listes|saisie|calo|natif)$/.test(k) : !(k === "jours" && c.pr));
  const selecteur = c => faconsDe(c).includes(c.sd) ? c.sd : usage(c) === "naissance" ? "listes" : "cal";
  function fermees(t) {               // « 25.12 » (chaque année), « 24.12 au 2.1 », « 1.7.2027 - 20.7.2027 » → ce que lit mepDates.possible
    const une = x => { x = x.trim(); const v = mepDates.lit(x, { u: "venir" }); if (v) return v; const w = /\d{4}/.test(x) ? "" : mepDates.lit(x.replace(/[.\/\s-]+$/, "") + (/[a-zé]/i.test(x) ? " 2000" : ".2000"), {}); return w ? "-" + w.slice(4) : ""; };
    return String(t || "").split(/[\n;,]+/).map(l => {
      const p = l.split(/\s+(?:au|à|-|–|—|→)\s+|\s*(?:–|—|→)\s*/).filter(x => x.trim()), a = p[0] ? une(p[0]) : "", b = p[1] ? une(p[1]) : ""; if (!a || (p[1] && !b)) return "";
      if (!b) return a; if ((a[0] === "-") === (b[0] === "-")) return a + "/" + b; return a[0] === "-" ? "" : a + "/" + (a.slice(0, 4) + b.slice(1) < a ? +a.slice(0, 4) + 1 : a.slice(0, 4)) + b.slice(1);
    }).filter(Boolean);
  }
  function heures(c) {                // de 9 h à 18 h, toutes les demi-heures
    const m = (t, x) => { const q = /^(\d{1,2})(?:[:hH.](\d{2}))?/.exec(String(t || "")); return q ? +q[1] * 60 + (+q[2] || 0) : x; }, a = m(c.hd, 540), b = m(c.hf, 1080), p = Math.max(5, n_(c.hp, 30)), l = [];
    for (let x = a; x <= b && l.length < 97; x += p) l.push(("0" + Math.floor(x / 60) % 24).slice(-2) + ":" + ("0" + x % 60).slice(-2)); return l;
  }

  /* La forme de chaque pièce : cx un champ, oc une case, or un rond, xo une étiquette ou une carte, sg une barre à segments, ca le calendrier, bt le bouton. Une forme tordue ou dessinée
     (TORDUES) se peint dans un <i class="mepw-fo"> glissé derrière le contenu : son ombre et ses tremblements ne touchent pas au texte. */
  const TORDUES = /^(vague|souligne|crochets|coins|bancal|penche|biseau|main|croquis|feutre)$/, SUIVIES = /^(main|croquis|bancal|feutre|biseau|penche)$/, BARRES = /^(pilule|souple|galet)$/;
  function formes(d) {
    const s = d.s || {}, o = s.o || {}, f = s.f || "", suit = SUIVIES.test(f) ? f : "";      // une case prend d'elle-même la forme des champs, quand elle est tordue
    return { cx: f, oc: o.f == null ? suit : o.f, or: o.fr || "", xo: o.fo == null ? suit : o.fo, sg: o.fo == null ? suit || (BARRES.test(f) ? f : "") : o.fo, ca: (s.d || {}).fo == null ? suit : s.d.fo, bt: (s.b || {}).f === "comme" ? f : (s.b || {}).f || "" };
  }

  function bornesDate(c, t, S, R, Q) { // ce que le site doit savoir d'une date : ses limites, et d, les réglages de sa façon (formulaires-dates.js les nomme)
    const u = usage(c), D = {}, met = (k, v) => { if (v) D[k] = v; }, a = /^(cal|calo)$/.test(S) || (S === "jours" && c.ja !== false);
    if (u === "venir" && !R.min) R.min = "auj"; if (/^(naissance|passe)$/.test(u) && !R.max) R.max = "auj";
    if (t === "date") { if (n_(c.agn, 0)) R.agn = +c.agn; if (n_(c.agx, 0)) R.agx = +c.agx; if (c.age) R.age = 1; }
    if (!c.pr) { const js = String(c.js || "").replace(/[^1-7]/g, ""); met("j", js.length < 7 && js); const z = fermees(c.df); if (z.length) D.z = z; }
    if (S === "natif") { if (D.j || D.z || R.agn || R.agx || R.age) R.d = D; return; }
    met("u", u === "libre" ? "" : u); met("p", c.pr); if (/^(cal|saisie|jours)$/.test(S)) { met("f", c.fd); if (S !== "jours") met("t", c.tn ? 1 : 0); } if (/^(listes|molettes)$/.test(S)) met("m", c.mo);
    if (S === "jours") met("n", n_(c.jn, 0)); if (a) { met("w", c.mm ? 1 : 0); met("r", c.rac === false ? 0 : 1); met("l", c.dim ? 1 : 0); met("o", TORDUES.test(Q.ca) ? 1 : 0); met("i", n_(c.ji, 0)); }
    R.d = D;
  }
  function dates(c, t, S, o) {        // le champ d'une date, d'après sa façon ; o : ce que html() sait déjà de ce champ. La réponse est dans .mepw-dv, caché ; ce qu'on touche est à côté
    const { n, id, lab, aide, dit, fo, fle, devant } = o, M = k => esc(o.tx[k] || mepDates.MOTS[k]), per = t === "periode", P = c.pr || "", F = c.fd || "/", mots_ = [c.g || "du", c.d || "au"], J = o.s.d || {}, bis = o.oblig ? ' aria-required="true"' : "", nais = usage(c) === "naissance";
    const ini = per ? "" : String(c.val || ""), jour1 = ini.split("T")[0], dv = plus => `<input type="text" class="mepw-dv" name="${esc(n + (plus ? " (" + plus + ")" : ""))}"${attr("value", ini)} hidden>`, V = per ? mots_.map(dv).join("") : dv(""), groupe_ = `role="group"${c.l ? ` aria-labelledby="${id}-l"` : attr("aria-label", n)}${dit}`;
    const modele = P === "a" ? "aaaa" : P === "m" ? `mm${F}aaaa` : `jj${F}mm${F}aaaa`, bouton = J.bo === "aucun" ? "" : `<button type="button" class="mepw-dj" aria-label="${M("dcal")}" aria-haspopup="dialog" aria-expanded="false">${J.bo === "fleche" ? `<i>${dessin(12, FLECHES_L[((o.s.l || {}).fl) || ""] || FLECHES_L[""])}</i>` : dessin(24, ICONES.date)}</button>`;
    const ecrire = (i, mot, cal) => { const k = id + (i ? "-2" : ""); return `<label class="mepw-cx" for="${k}">${fo("cx")}${i ? "" : devant}${mot ? `<span class="mepw-av">${esc(mot)}</span>` : ""}<input type="text" id="${k}" class="mepw-i" data-ds inputmode="numeric" autocomplete="${nais && !P ? "bday" : "off"}" placeholder="${esc(o.ph || modele)}"${mot ? ` aria-label="${esc((nuM(c.l || "") + " " + mot).trim())}"` : c.l ? "" : attr("aria-label", n)}${/^\d{4}-/.test(jour1) ? attr("value", mepDates.ecrit(jour1, { f: F })) : ""}${i ? bis : dit}>${cal ? bouton : ""}</label>`; };
    const fini = (lb, h) => ({ h: lb + V + h + aide, cl: " mepw-dt" }), avecHeure = h => t === "dateheure" ? `<div class="mepw-per mepw-dhs">${h}${o.heure_(1, "Heure")}</div>` : h;
    if (S === "cal" || S === "saisie") return fini(lab(), per ? `<div class="mepw-per">${mots_.map((m, i) => ecrire(i, m, S === "cal")).join("")}</div>` : avecHeure(ecrire(0, "", S === "cal")));
    if (S === "listes") {
      const une = (q, nom, auto) => `<label class="mepw-cx mepw-cx-s mepw-d-${q}">${fo("cx")}<select class="mepw-i" data-q="${q}" aria-label="${nom}"${nais ? ` autocomplete="${auto}"` : ""}${bis}><option value="">${nom}</option></select>${fle}</label>`;
      const trois = mot => `<div class="mepw-dl">${mot ? `<span class="mepw-dm">${esc(mot)}</span>` : ""}${P ? "" : une("j", M("dj"), "bday-day")}${P === "a" ? "" : une("m", M("dm"), "bday-month")}${une("a", M("da"), "bday-year")}</div>`;
      return fini(lab(1), `<div class="mepw-dg" ${groupe_}>${per ? mots_.map(trois).join("") : avecHeure(trois(""))}</div>`);
    }
    if (S === "molettes") {           // l'exemple écrit dans la page : le site le remplace par les vrais jours, mois et années
      const col = (q, nom, l) => `<div class="mepw-mo" data-q="${q}" tabindex="0" role="spinbutton" aria-label="${nom}">${l.map((x, i) => `<span${i === 1 ? ' class="on"' : ""}>${x}</span>`).join("")}</div>`, N = c.mo === "n" ? ["12", "01", "02"] : [11, 0, 1].map(x => (c.mo === "c" ? mepDates.BREFS : mepDates.MOIS)[x]);
      return fini(lab(1), avecHeure(`<div class="mepw-cx mepw-mos" ${groupe_}>${fo("cx")}${P ? "" : col("j", M("dj"), [23, 24, 25])}${P === "a" ? "" : col("m", M("dm"), N)}${col("a", M("da"), [1996, 1997, 1998])}</div>`));
    }
    if (S === "calo") {
      const ex = mepDates.calendrier({ v: P || "j", a: 2027, m: 6, de: "", au: "", sur: "" }, { a1: 2022, a2: 2033, d: { p: P, l: c.dim ? 1 : 0, i: n_(c.ji, 0) }, rac: c.rac !== false, fo: TORDUES.test(o.Q.ca), nu: 1 });
      return fini(lab(1), avecHeure(`<div class="mepw-cal mepw-cal-o" ${groupe_}>${ex}</div>`));
    }
    const sept = Array.from({ length: Math.min(14, n_(c.jn, 0) || 7) }, (_, i) => `<label class="mepw-xo mepw-jo"><input type="radio" class="mepw-xi" name="${esc(n)} (jour)" value="">${fo("xo")}<span class="mepw-xt"><small data-jr>${mepDates.JOURS[i % 7].slice(0, 3)}.</small><b data-jr>${14 + i}</b><small data-jr>juin</small></span></label>`).join("");
    return fini(lab(1), `<div class="mepw-xs mepw-jos" data-st="puce" data-d="lig" ${groupe_.replace('"group"', '"radiogroup"')}>${sept}${c.ja === false ? "" : `<label class="mepw-xo mepw-jo" data-dautre><input type="radio" class="mepw-xi" name="${esc(n)} (jour)" value="">${fo("xo")}<span class="mepw-xt">${M("dautre")}</span></label>`}</div>${c.ja === false ? "" : `<div class="mepw-dsu" data-dsuite hidden>${ecrire(0, "", true)}</div>`}${t === "dateheure" ? o.heure_(1, "Heure") : ""}`);
  }

  /* ---------- le formulaire, tel qu'il s'écrit dans la page ---------- */
  function html(d, a) {
    const s = d.s || {}, b = d.b || {}, o = s.o || {}, et = b.et || {}, fid = String((a && a.id) || "x").replace(/[^\w-]/g, ""), noms = {}, X = { id: fid, c: {} }, L = (d.champs || []).filter(Boolean), connus = new Set(L.map(ident));
    const fl = FLECHES_L[(s.l || {}).fl || ""] || FLECHES_L[""], fle = fl[1] ? `<i class="mepw-fle" aria-hidden="true">${dessin(12, fl)}</i>` : "";
    const prenom = L.some(c => /^pr[ée]nom/i.test(c.l || "")), Q = formes(d), fo = k => TORDUES.test(Q[k]) ? `<i class="mepw-fo" aria-hidden="true"></i>` : "";
    const signe = (radio) => { const k = radio ? o.osr || "point" : o.os || "coche"; return `<i class="mepw-oc${radio ? " mepw-or" : ""}" aria-hidden="true">${fo(radio ? "or" : "oc")}${dessin(20, SIGNES[k] || SIGNES.coche)}</i>`; };
    const condition = si => { const r = ((si || {}).r || []).filter(x => x && connus.has(x[0]) && x[1]); return r.length ? Object.assign({ r }, si.m === "un" ? { m: "un" } : {}, si.x ? { x: 1 } : {}) : null; };
    const champ = (c, i) => {
      const t = SORTES[c.type] ? c.type : "texte", k = ident(c, i), id = `mw-${fid}-${k}`, R = { t }, muet = MUETS.test(t), si = condition(c.si);
      let n = nuM(c.nomm || c.l || c.ph || SORTES[t][0]).replace(/[\[\]"<>{}]/g, "").replace(/\s+/g, " ").trim() || "Champ " + (i + 1);
      if (!muet && t !== "total") { if (noms[n]) n += " " + (i + 1); noms[n] = 1; }
      if (!muet) R.n = n;
      if (si) R.si = si;
      ["min", "max"].forEach(x => { if (c[x] != null && c[x] !== "" && /^(nombre|curseur|compteur|date|dateheure|periode)$/.test(t)) R[x] = c[x]; });
      if (c.err) R.err = c.err;
      const Sd = EST_DATE.test(t) ? selecteur(c) : "", plusieurs = Sd ? t === "periode" || (Sd !== "natif" && (t === "dateheure" || !/^(cal|saisie)$/.test(Sd))) : t === "heure" && c.sh === "puces";      // plusieurs boîtes dans un même champ : son intitulé reste dessus
      const lp = BOITES.test(t) && !plusieurs ? s.lp || "" : s.lp === "g" && !muet ? "g" : "", oblig = c.req && !muet, mq = s.obm == null ? "*" : s.obm;
      const marque = oblig ? (mq === "aucune" || mq === "fac" ? "" : ` <b class="mepw-ob"${mq === "mot" ? "" : ' aria-hidden="true"'}>${mq === "mot" ? "(obligatoire)" : esc(mq)}</b>`) : mq === "fac" && !muet && !/^(coche|inter|total|cache)$/.test(t) ? ` <em class="mepw-fac">(facultatif)</em>` : "";
      const aide = c.aide ? `<small class="mepw-aide" id="${id}-a">${mots(c.aide)}</small>` : "", dit = (c.aide ? ` aria-describedby="${id}-a"` : "") + (oblig ? ' aria-required="true"' : "");
      const lab = groupe => c.l ? groupe ? `<div class="mepw-lab" id="${id}-l">${mots(c.l)}${marque}</div>` : `<label class="mepw-lab${lp === "cache" ? " mepw-nv" : ""}" for="${id}">${mots(c.l)}${marque}</label>` : "";
      const ph = c.ph || (lp === "cache" && c.l ? nuM(c.l) + (oblig && mq !== "aucune" && mq !== "fac" && mq !== "mot" ? " " + mq : "") : ""), nomme = c.l ? "" : attr("aria-label", nuM(c.ph) || n), com = ` id="${id}" name="${esc(n)}" class="mepw-i"${nomme}${dit}`;
      const devant = (c.ic && ICONES[c.ic] ? `<i class="mepw-ic" aria-hidden="true">${dessin(24, ICONES[c.ic])}</i>` : "") + (c.av ? `<span class="mepw-av">${esc(c.av)}</span>` : ""), derriere = c.ap || (t === "nombre" && c.u) ? `<span class="mepw-ap">${esc(c.ap || c.u)}</span>` : "";
      const boite = (dans, plus) => `<label class="mepw-cx${plus || ""}" for="${id}">${fo("cx")}${devant}${dans}${derriere}</label>`;
      const opts = lignes(c.opts), ox = c.ox || {}, val = new Set(lignes(c.val)), st = c.st === "~" ? "" : c.st || (t === "images" ? (o.st === "carte" ? "carte" : "") : o.st) || "", dispo = c.dispo || (t === "images" ? "3" : st === "seg" ? "lig" : o.dispo || (st === "puce" ? "lig" : ""));
      const prix = opts.filter(x => ox[x] && n_(ox[x].p, null) != null); if (prix.length) { R.px = {}; prix.forEach(x => { R.px[nuM(x)] = +ox[x].p; }); }
      const option = (v, genre, plus) => { const x = ox[v] || {}, nom = st === "puce" || st === "seg" ? (o.mq ? signe(genre === "radio") : "") : st === "inter" ? `<i class="mepw-sw" aria-hidden="true"></i>` : st === "trait" ? "" : signe(genre === "radio");
        return `<label class="mepw-xo"><input type="${genre}" class="mepw-xi" name="${esc(n)}" value="${esc(nuM(v))}"${val.has(v) ? " checked" : ""}>${st === "puce" || st === "carte" ? fo("xo") : ""}${t === "images" ? `<span class="mepw-xv">${x.i ? img(x.i, "", [420, 200]) : ""}</span>` : ""}${nom}<span class="mepw-xt">${mots(v)}${x.p != null && x.p !== "" && c.pv !== false ? ` <em class="mepw-xp">${esc(String(x.p) + " " + (c.u || "CHF"))}</em>` : ""}${x.a ? `<small>${mots(x.a)}</small>` : ""}</span>${plus || ""}</label>`; };
      const autre = genre => c.autre ? `<label class="mepw-xo mepw-xa"><input type="${genre}" class="mepw-xi" name="${esc(n)}" value="${esc(c.autre)}" data-autre>${st === "puce" || st === "carte" ? fo("xo") : ""}${st === "puce" || st === "seg" ? (o.mq ? signe(genre === "radio") : "") : st === "inter" ? `<i class="mepw-sw" aria-hidden="true"></i>` : st === "trait" ? "" : signe(genre === "radio")}<span class="mepw-xt">${esc(c.autre)}</span><input type="text" class="mepw-ai" aria-label="${esc(c.autre)}" placeholder="…"></label>` : "";
      const groupeChoix = (genre, l) => { if (genre === "checkbox") { if (c.cmin) R.cmin = +c.cmin; if (c.cmax) R.cmax = +c.cmax; } return lab(1) + `<div class="mepw-xs${t === "images" ? " mepw-xs-im" : ""}" role="${genre === "radio" ? "radiogroup" : "group"}"${attr("data-st", st)}${attr("data-d", dispo)}${c.l ? ` aria-labelledby="${id}-l"` : ""}${dit}>${st === "seg" ? `${fo("sg")}<span class="mepw-sg">` : ""}${l.map(v => option(v, genre)).join("")}${autre(genre)}${st === "seg" ? "</span>" : ""}</div>`; };
      const heure_ = (at, nom) => { const l = heures(c), v = c.val || ""; return c.sh === "puces" ? `<div class="mepw-xs mepw-xs-h" data-st="puce" data-d="lig" role="radiogroup"${nom ? ` aria-label="${nom}"` : c.l ? ` aria-labelledby="${id}-l"` : ""}${at ? "" : dit}${at ? " data-dh" : ""}>${l.map(x => `<label class="mepw-xo"><input type="radio" class="mepw-xi" name="${esc(n + (at ? " (heure)" : ""))}" value="${x}"${v === x ? " checked" : ""}>${fo("xo")}<span class="mepw-xt">${x}</span></label>`).join("")}</div>`
        : c.sh === "liste" ? `<label class="mepw-cx mepw-cx-s">${fo("cx")}${at ? "" : devant}<select${at ? ` class="mepw-i" data-dh aria-label="${nom}"` : com}><option value="">${at ? nom : esc(ph || (lp === "flot" || lp === "bord" ? "" : "Choisir…"))}</option>${l.map(x => `<option${v === x ? " selected" : ""}>${x}</option>`).join("")}</select>${fle}</label>` : `<label class="mepw-cx">${fo("cx")}<input type="time" class="mepw-i" data-dh aria-label="${nom}"></label>`; };
      let h = "", cl = lp ? ` mepw-lp-${lp}` : "", plusCh = "";
      if (c.ic && ICONES[c.ic]) cl += " mepw-a-ic"; if (c.av) cl += " mepw-haut";
      if (t === "titre") h = `<div class="mepw-ti" role="heading" aria-level="${n_(c.niv, 2) + 1}" data-n="${n_(c.niv, 2)}">${mots(c.l)}</div>${aide}`;
      else if (t === "par") h = `<div class="mepw-pa">${mots(c.l)}</div>`;
      else if (t === "trait") h = `<div class="mepw-tr" role="separator"${attr("data-f", c.f)}></div>`;
      else if (t === "espace") h = `<div style="height:${n_(c.h, 24)}px"></div>`;
      else if (t === "zone") { if (c.mn) R.mn = +c.mn; if (c.mx) R.mx = +c.mx; if (c.gr) R.gr = 1; h = lab() + boite(`<textarea${com} rows="${bornes(c.rows, 1, 30, 5)}"${attr("placeholder", ph)}${attr("maxlength", c.mx)}>${esc(c.val || "")}</textarea>`, " mepw-cx-z") + (c.cpt ? `<small class="mepw-cpt"></small>` : "") + aide; }
      else if (t === "choix") {
        let ouvert = false; const li = opts.map(v => v[0] === "#" ? (ouvert ? "</optgroup>" : "") + ((ouvert = true), `<optgroup label="${esc(v.slice(1).trim())}">`) : `<option${val.has(v) ? " selected" : ""}>${esc(nuM(v))}</option>`).join("") + (ouvert ? "</optgroup>" : "");
        h = lab() + boite(`<select${com}><option value="">${esc(ph || (lp === "flot" || lp === "bord" ? "" : "Choisir…"))}</option>${li}</select>${fle}`, " mepw-cx-s") + aide;
      } else if (t === "radio" || t === "cases") h = groupeChoix(t === "radio" ? "radio" : "checkbox", opts.filter(v => v[0] !== "#")) + aide;
      else if (t === "images") { if (c.pl) R.pl = 1; h = groupeChoix(c.pl ? "checkbox" : "radio", opts) + aide; }
      else if (t === "coche" || t === "inter") h = `<label class="mepw-xo mepw-xseul"><input type="checkbox" class="mepw-xi" id="${id}" name="${esc(n)}" value="oui"${/^(1|oui|true)$/.test(String(c.val || "")) ? " checked" : ""}${dit}>${t === "inter" ? `<i class="mepw-sw" aria-hidden="true"></i>` : signe()}<span class="mepw-xt">${mots(c.l)}${marque}</span></label>${aide}`;
      else if (t === "note") { const m = bornes(c.mx, 2, 10, 5), e = ETOILES[(s.n || {}).sg] || ETOILES.etoile; R.mx = m; h = lab(1) + `<div class="mepw-note" role="radiogroup"${c.l ? ` aria-labelledby="${id}-l"` : ""}${dit}>${Array.from({ length: m }, (_, j) => `<label class="mepw-et${+c.val > j ? " on" : ""}"><input type="radio" class="mepw-xi" name="${esc(n)}" value="${j + 1}"${+c.val === j + 1 ? " checked" : ""} aria-label="${j + 1} sur ${m}">${dessin(24, [0, e[1], 1], ' aria-hidden="true"')}</label>`).join("")}</div>` + aide; }
      else if (t === "echelle") { const p = Math.round(n_(c.min, 0)), q = Math.min(p + 20, Math.round(n_(c.max, 10))); h = lab(1) + `<div class="mepw-ech"><div class="mepw-xs" data-st="${st === "puce" ? "puce" : "seg"}" role="radiogroup"${c.l ? ` aria-labelledby="${id}-l"` : ""}${dit}>${st === "puce" ? "" : `${fo("sg")}<span class="mepw-sg">`}${Array.from({ length: Math.max(0, q - p + 1) }, (_, j) => `<label class="mepw-xo"><input type="radio" class="mepw-xi" name="${esc(n)}" value="${p + j}"${String(c.val || "") === String(p + j) ? " checked" : ""}>${st === "puce" ? fo("xo") : ""}<span class="mepw-xt">${p + j}</span></label>`).join("")}${st === "puce" ? "" : "</span>"}</div>${c.g || c.d ? `<div class="mepw-ech-l"><span>${esc(c.g || "")}</span><span>${esc(c.d || "")}</span></div>` : ""}</div>` + aide; }
      else if (t === "curseur") { const p = n_(c.min, 0), q = Math.max(p + 1, n_(c.max, 100)), v = bornes(n_(c.val, (p + q) / 2), p, q, p); if (c.u) R.u = c.u; h = lab() + `<div class="mepw-cur"${attr("data-v", c.vv === "~" ? "" : c.vv || (s.r || {}).v)}><div class="mepw-ra"><input type="range" class="mepw-ri" id="${id}" name="${esc(n)}" min="${p}" max="${q}" step="${n_(c.pas, 1)}" value="${v}"${nomme}${dit}></div><output for="${id}" style="min-width:${Math.max(String(p).length, String(q).length) + (c.u ? String(c.u).length + 1 : 0)}ch">${v}${c.u ? " " + esc(c.u) : ""}</output></div>${c.g || c.d ? `<div class="mepw-ech-l"><span>${esc(c.g || "")}</span><span>${esc(c.d || "")}</span></div>` : ""}` + aide; }
      else if (t === "compteur") { if (c.u) R.u = c.u; h = lab() + `<div class="mepw-cx mepw-cx-n">${fo("cx")}<button type="button" data-n="-1" aria-label="Moins">−</button><input type="number"${com}${attr("min", c.min)}${attr("max", c.max)} step="${n_(c.pas, 1)}"${attr("value", c.val)} inputmode="numeric"><button type="button" data-n="1" aria-label="Plus">+</button></div>` + aide; }
      else if (Sd && Sd !== "natif") { const D_ = dates(c, t, Sd, { n, id, R, lab, aide, dit, fo, fle, devant, ph: lp === "flot" || lp === "bord" ? c.ph : ph, heure_, oblig, tx: b.tx || {}, s, Q }); h = D_.h; cl += D_.cl; plusCh = ` data-dt="${Sd}"`; }
      else if (t === "periode") { const un = (k2, mot) => `<label class="mepw-cx">${fo("cx")}<span class="mepw-av">${esc(mot)}</span><input type="date" class="mepw-i" name="${esc(n + " (" + mot + ")")}"${k2 ? "" : ` id="${id}"`} aria-label="${esc(nuM(c.l || "") + " " + mot)}"${dit}></label>`; h = lab() + `<div class="mepw-per">${un(0, c.g || "du")}${un(1, c.d || "au")}</div>` + aide; }
      else if (t === "fichier") { if (c.pl) R.pl = 1; if (c.ext) R.ext = c.ext; if (c.mo) R.mo = +c.mo; const ext = String(c.ext || "").split(/[\s,;]+/).filter(Boolean).map(x => (x.includes("/") || x[0] === "." ? "" : ".") + x).join(","); h = lab() + `<div class="mepw-cx mepw-fic">${fo("cx")}<input type="file" class="mepw-fi" id="${id}" name="${esc(n)}"${c.pl ? " multiple" : ""}${attr("accept", ext)}${nomme}${dit}><i class="mepw-fic-i" aria-hidden="true">${dessin(24, ["", "M12 16V4.5M7 9l5-5 5 5M4 15v5h16v-5"])}</i><span class="mepw-fic-t">${mots(c.ph || (c.pl ? "Choisir des fichiers, ou les glisser ici" : "Choisir un fichier, ou le glisser ici"))}</span></div><ul class="mepw-fic-l"></ul>` + aide; }
      else if (t === "total") { Object.assign(R, { l: (c.tr || []).filter(x => x && (!x.c || connus.has(x.c)) && (!x.x || connus.has(x.x))).map(x => Object.assign({}, x.c ? { c: x.c } : {}, n_(x.p, null) == null ? {} : { p: +x.p }, x.x ? { x: x.x } : {})) }, c.u === "" ? {} : { u: c.u || "CHF" }, n_(c.base, 0) ? { base: +c.base } : {}, c.dec == null || c.dec === "" ? {} : { dec: +c.dec }); h = `<div class="mepw-tot"><span>${mots(c.l || "Total")}</span><output>${n_(c.base, 0)}${R.u ? " " + esc(R.u) : ""}</output></div>` + aide; }
      else if (t === "cache") { ["de", "cle"].forEach(x => { if (c[x]) R[x] = c[x]; }); h = `<input type="hidden" id="${id}" name="${esc(n)}" value="${esc(c.val || "")}">`; }
      else if (t === "heure" && c.sh) { h = (c.sh === "puces" ? lab(1) : lab()) + heure_("", "") + aide; if (ph) cl += " mepw-haut"; }
      else {                          // un champ à écrire : texte, e-mail, téléphone, nombre, date…
        const type = { email: "email", tel: "tel", nombre: "number", date: "date", heure: "time", dateheure: "datetime-local", url: "url" }[t] || "text", F = FORMES_TEXTE[c.fmt], num = t === "nombre";
        const auto = t === "robot" ? "off" : { email: "email", tel: "tel", url: "url" }[t] || (t === "texte" ? (COMPLETE.find(x => x[0].test(nuM(c.l || c.ph || ""))) || [])[1] : "");
        if (t === "robot") R.rep = b64(String(c.rep || "")); if (t === "texte") { if (c.mn) R.mn = +c.mn; if (c.mx) R.mx = +c.mx; if (F) R.re = F[1]; else if (c.fmt === "perso" && c.re) R.re = c.re; } if (num && c.u) R.u = c.u;
        h = lab() + boite(`<input type="${type}"${com}${attr("placeholder", ph)}${attr("autocomplete", auto === "name" && prenom ? "family-name" : auto)}${t === "robot" ? "" : attr("value", c.val)}${num ? `${attr("min", c.min)}${attr("max", c.max)} step="${n_(c.pas, 0) || "any"}" inputmode="decimal"` : ""}${F && F[2] ? attr("inputmode", F[2]) : ""}${t === "texte" ? attr("maxlength", c.mx) : ""}>`) + (c.cpt && t === "texte" ? `<small class="mepw-cpt"></small>` : "") + aide;
        if (/^(date|heure|dateheure)$/.test(t)) cl += " mepw-haut";
      }
      if (t === "choix") cl += ph ? " mepw-haut" : "";
      if (Sd) { bornesDate(c, t, Sd, R, Q); if (Sd === "natif" && R.d) { cl += " mepw-dt"; plusCh = ' data-dt="natif"'; } }
      if (Object.keys(R).length > 1 || t !== "texte") X.c[k] = R;
      const larg = (q, v) => v == null || v === "" ? null : d1(bornes(+v, 1, 12, 12) / 12 * 1e4) / 1e4;
      return `<div class="mepw-ch${cl}" data-c="${k}" data-t="${t}"${plusCh}${oblig ? " data-oblig" : ""}${st_(Object.assign({ "--w": larg("w", c.w), "--wt": larg("wt", c.wt), "--wm": larg("wm", c.wm) }, t === "curseur" ? { "--p": d1(100 * (bornes(n_(c.val, 50), n_(c.min, 0), n_(c.max, 100), 0) - n_(c.min, 0)) / Math.max(1, n_(c.max, 100) - n_(c.min, 0))) / 100 } : {}))}>${h}</div>`;
    };
    const st_ = x => st(Object.fromEntries(Object.entries(x).filter(([, v]) => v != null)));

    /* les étapes : chacune commence à un champ « Nouvelle étape » */
    const pas = []; let ici = null;
    L.forEach((c, i) => { if (c.type === "etape") { pas.push(ici = { c, k: ident(c, i), l: [] }); return; } if (!ici) pas.push(ici = { c: {}, l: [] }); ici.l.push(champ(c, i)); });
    const enPas = pas.length > 1 || (pas.length === 1 && et.recap && L.length > 0);
    const icone = (k, cote) => { const B = s.b || {}; return B.ic && ICONES[B.ic] && (B.icp === "g") === (cote === "g") ? `<i class="mepw-bic" aria-hidden="true">${dessin(24, ICONES[B.ic])}</i>` : ""; };
    const envoyer = `<button type="submit" class="mepw-bt"${enPas ? " hidden" : ""}>${fo("bt")}${icone(0, "g")}<span>${esc(d.bouton || "Envoyer")}</span>${icone(0, "d")}</button>`;
    const pied = enPas ? `<button type="button" class="mepw-bt2" data-va="-1" hidden>${esc(et.prec || "Retour")}</button><button type="button" class="mepw-bt" data-va="1">${fo("bt")}<span>${esc(et.suiv || "Suivant")}</span></button>${envoyer}` : envoyer + (b.raz ? `<button type="button" class="mepw-bt2" data-raz>${esc(b.raz)}</button>` : "");
    const miel = `<input type="text" name="_miel" class="mepw-miel" tabindex="-1" autocomplete="off" aria-hidden="true">`, etat = `<p class="mepw-form-etat" role="status" aria-live="polite"></p>`, enLigne = !enPas && (s.b || {}).pl === "ligne";
    let corps = "";
    if (enPas) {
      if (et.recap) pas.push({ c: { l: et.recapt || "Vérifier avant d'envoyer" }, recap: 1, l: [] });
      const f = (s.et || {}).f || "points", ti = (p, k) => nuM(p.c.court || p.c.l || "Étape " + (k + 1));
      const tete = f === "aucune" ? "" : `<div class="mepw-pas-h" data-f="${esc(f)}">${/^(points|nums|titres)$/.test(f) ? `<ol>${pas.map((p, k) => `<li${k ? "" : ' class="ici"'}><i>${k + 1}</i>${f === "points" ? "" : `<span>${esc(ti(p, k))}</span>`}</li>`).join("")}</ol>` : f === "barre" ? `<div class="mepw-pas-b"><i></i></div>` : ""}${f === "barre" || f === "frac" ? `<span class="mepw-pas-n"></span>` : ""}</div>`;
      corps = tete + pas.map((p, k) => `<section class="mepw-pas${p.recap ? " mepw-recap" : ""}"${k ? " hidden" : ""}>${p.c.l ? `<div class="mepw-pas-t" role="heading" aria-level="3">${mots(p.c.l)}</div>` : ""}${p.c.aide ? `<div class="mepw-pas-d">${mots(p.c.aide)}</div>` : ""}${p.recap ? "<dl></dl>" : `<div class="mepw-champs">${p.l.join("")}</div>`}</section>`).join("");
      const sis = pas.map(p => condition(p.c.si)); if (sis.some(Boolean)) X.e = sis.map(x => x || 0);
    } else corps = `<div class="mepw-champs">${pas.map(p => p.l.join("")).join("")}${enLigne ? `<div class="mepw-form-pied mepw-pied-l">${pied}</div>` : ""}</div>`;
    corps += miel + (enLigne ? "" : `<div class="mepw-form-pied">${pied}</div>`) + etat;

    /* ce qui vient après l'envoi, et le comportement que lit formulaires-vit.js */
    const B = X.b = {}, ap = b.ap || "", pose = (k, v) => { if (v != null && v !== "" && v !== false) B[k] = v === true ? 1 : v; };
    if (ap === "page" && b.apu) { B.ap = "page"; B.url = adresse(b.apu); } else if (ap === "fen" && b.apf) { B.ap = "fen"; B.fen = String(b.apf); } else if (ap === "place") B.ap = "place";
    ["qd", "blo", "ent", "un", "bro", "pre", "gh", "deja", "avant", "apres", "de", "au"].forEach(k => pose(k, b[k]));
    if (b.ar && L.some(c => c.type === "email")) { B.ar = 1; if (b.rep && connus.has(b.rep)) B.rep = b.rep; }
    if (b.rem) B.fi = 1;
    if (d.nom) X.n = String(d.nom).slice(0, 80);
    if (b.vide === false) B.vide = 0; if (b.cur === false) B.cur = 0; if (b.rob) B.del = 3;
    if (b.fete && b.fete !== "papier" && b.fete !== 1 && b.fete !== true) B.fs = String(b.fete);
    if (b.fete) B.fete = [(s.ex || {}).cb || d.cx, d.bf, "#ffd23f", "#ff5a5f", "#2ec4b6"].map(v => hexCouleur(v)).filter(Boolean).slice(0, 5).join(",") || "#9781ff,#ed11ff,#ffd23f";
    const rt = b.rte || {}, lr = (rt.r || []).filter(x => x && x.v && /^[^\s@]+@[^\s@]+\.\S+$/.test(String(x.a || "").trim())); if (rt.c && connus.has(rt.c) && lr.length) B.rt = { c: rt.c, l: lr.map(x => [nuM(x.v), b64(String(x.a).trim())]) };
    if (enPas) { pose("lib", et.libre); pose("ptx", et.ptx); }
    const ailleurs = /^[a-z]{2,20}$/.test(d.envoi || "") && !/^(mail|service)$/.test(d.envoi) ? d.envoi : ""; if (ailleurs && d[ailleurs] && Object.keys(d[ailleurs]).length) B.env = d[ailleurs];      // un autre module prend l'envoi à son compte (ENVOIS)
    const tx = {}; Object.keys(b.tx || {}).forEach(k => { if (b.tx[k]) tx[k] = b.tx[k]; }); if (Object.keys(tx).length) X.t = tx;
    if (s.ev && Object.keys(s.ev).length) X.ju = 1;
    if (!Object.keys(B).length) delete X.b;
    const ok = ap === "place" ? `<div class="mepw-ok" role="status" hidden>${b.api === "aucune" ? "" : `<i class="mepw-ok-i" aria-hidden="true">${dessin(24, ICONES[b.api] || ICONES.coche)}</i>`}<div class="mepw-ok-t" data-mot="${esc(b.apt || "Merci !")}">${esc(b.apt || "Merci !")}</div><div class="mepw-ok-x" data-mot="${esc(b.apx || d.merci || "Votre message est bien parti.")}">${esc(b.apx || d.merci || "Votre message est bien parti.")}</div>${b.encore ? `<button type="button" class="mepw-bt2" data-encore>${esc(b.encore)}</button>` : ""}</div>` : "";
    const service = d.envoi === "service" && /^https:\/\//i.test(String(d.service || "").trim());
    return `<form class="mepw mepw-form mepw-fx" method="post" data-envoi="${ailleurs || (service ? "service" : "mail")}"${service ? attr("action", String(d.service).trim()) : attr("data-m", b64(String(d.mail || "").trim()))}${attr("data-objet", d.objet)}${attr("data-merci", d.merci)}${attr("data-erreur", d.erreur)}${attr("data-attente", b.att)} data-fx='${esc(JSON.stringify(X)).replace(/&quot;/g, '"').replace(/'/g, "&#39;")}'>`
      + `<div class="mepw-corps">${corps}</div>${ok}</form>`;
  }

  return { SORTES, NEUVES, ENVOIS, TORDUES, DATES, USAGES, EST_DATE, usage, faconsDe, selecteur, fermees, heures, formes, ICONES, SIGNES, ETOILES, FLECHES_L, FORMES_TEXTE, MUETS, BOITES, CHOIX, est, prepare, html, dessin, idNeuf, ident, lignes, nuM, alea, clarte, surCouleur };
})();
