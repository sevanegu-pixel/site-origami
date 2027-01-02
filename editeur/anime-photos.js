/* Origami Atelier : les photos vivantes, dans l'appli : leurs noms, leur groupe de réglages (rubrique « Animation » d'une image ou d'une vidéo), leurs familles dans « Ajouter ».
   Un effet se note dans l'allure de l'image : c.pho = { t, f, n, k, a, c, v, sk, sac, cs: [couleurs], g, q, cache }
     t l'effet · f force, n nombre, k taille, v vitesse, sk jeu de la souris (%, 100 : comme il est dessiné) · a direction (degrés) · c sa variante (0, 1, 2…)
     sac images par seconde · g le tirage · cache gardé sans se montrer
     q quand : rien toujours, survol, sauf (sauf sous la souris), une et chaque (à l'arrivée à l'écran : l'effet s'en va, la photo reste), defil (en entrant et en sortant), clic
   photoCompile, appelée par moteur.js, en fait ce que lit le site (out.photos) : anime-photo.js le joue, une toile posée par-dessus l'image, qui ne change pas. */
"use strict";
const FAMILLES_PHOTOS = [["papier", "Papier"], ["signal", "Glitch"], ["imprime", "Imprimé"], ["eau", "Eau et verre"], ["lumiere", "Lumière et cinéma"]];
/* [nom, famille, réglages de départ (cs : ses couleurs, « @c3 » : celle du thème), ce que veulent dire ses réglages (seuls ceux qui sont là se montrent ;
   c : ses variantes ; cs : ses couleurs ; m : ce que fait la souris), mots pour le trouver] */
const SENS_PHOTO = [["", "Debout"], ["1", "Couché"]];
const PHOTOS = {
  accordeon: ["Accordéon", "papier", {}, { f: "Profondeur des plis", n: "Nombre de plis", c: SENS_PHOTO, m: "Sous la souris, il s'ouvre." }, "plis paravent papier plié"],
  miura: ["Pli d'origami", "papier", {}, { f: "Profondeur des plis", n: "Nombre de plis", k: "Hauteur des plis", m: "Sous la souris, il se déplie." }, "miura chevrons papier plié"],
  froisse: ["Papier froissé", "papier", {}, { f: "Froissage", n: "Facettes", k: "Taille des facettes", m: "La lumière vient de la souris." }, "facettes chiffonné boule"],
  corne: ["Coin qui se soulève", "papier", { cs: ["#f4efe3"] }, { f: "Jusqu'où", al: "Coin", c: [["", "En bas à droite"], ["1", "En bas à gauche"], ["2", "En haut à droite"], ["3", "En haut à gauche"]], cs: ["Verso"], m: "Près du coin, la souris le tire." }, "page tourne corné verso"],
  dechire: ["Bandes déchirées", "papier", { cs: ["#f6f1e6"] }, { f: "Écart", n: "Nombre de bandes", k: "Déchirure", c: [["", "Couché"], ["1", "Debout"]], cs: ["Papier"], m: "La souris les écarte un peu." }, "déchirure arraché affiche"],
  bandes: ["Lamelles qui glissent", "papier", {}, { f: "Glissement", n: "Nombre de lamelles", c: SENS_PHOTO, m: "Elles s'écartent à son passage." }, "bandes coupées découpé"],
  tuiles: ["Carreaux qui se retournent", "papier", { cs: ["#281467", "@c3", "#16131f"] }, { n: "Nombre de carreaux", c: [["", "Le fond se voit entre eux"], ["1", "Une couleur entre eux"]], al: "Entre les carreaux", cs: ["Verso, le sombre", "Verso, le clair", "Entre les carreaux"], m: "Ils se retournent près de la souris." }, "mosaïque carrés retourne panneau"],
  collage: ["Collage", "papier", { cs: ["#f6f1e6", "#281467", "@c3"] }, { f: "De travers", n: "Nombre de morceaux", k: "Taille", cs: ["Bord du papier", "Morceaux teints, le sombre", "Morceaux teints, le clair"] }, "découpes morceaux ciseaux dada"],
  lames: ["Store", "papier", {}, { f: "Ouverture", n: "Nombre de lames", c: [["", "Couché"], ["1", "Debout"]], m: "Il se ferme sous la souris." }, "lames persienne jalousie"],
  couches: ["Papiers découpés", "papier", { cs: ["#281467", "@c3", "@c5", "#f6f1e6"] }, { f: "Décalage", n: "Nombre de couches", k: "Détails", cs: ["Au fond", "Couche 1", "Couche 2", "Devant"], m: "Les couches glissent avec la souris." }, "couches profondeur silhouette"],

  glitch: ["Glitch", "signal", { cs: ["@c3", "#281467"] }, { f: "Force", n: "Fréquence", k: "Hauteur des bandes", cs: ["Éclats, le clair", "Éclats, le sombre"], m: "Il s'affole sous la souris." }, "bug parasite numérique jobin"],
  mosh: ["Pixels qui fondent", "signal", {}, { f: "Force", n: "Étendue", k: "Taille des blocs", m: "Il s'accélère sous la souris." }, "datamosh compression vidéo"],
  vhs: ["Cassette VHS", "signal", {}, { f: "Force", n: "Grain", k: "Épaisseur des lignes", m: "L'image saute à hauteur de la souris." }, "télé vidéo bande magnétoscope"],
  rvb: ["Couleurs décalées", "signal", {}, { f: "Écart", m: "L'écart suit la souris." }, "rvb rouge vert bleu aberration"],
  etire: ["Pixels étirés", "signal", {}, { f: "Ondulation", al: "Vers", c: [["", "La droite"], ["1", "Le bas"], ["2", "La gauche"], ["3", "Le haut"]], m: "Le bord suit la souris." }, "étirement traînée scan"],
  pixels: ["Pixels qui respirent", "signal", {}, { f: "Force", k: "Taille", al: "Couleurs", c: [["", "Toutes"], ["1", "Peu, comme un vieux jeu"]], m: "L'image redevient nette sous la souris." }, "carrés mosaïque jeu vidéo censure"],
  coulure: ["Pixels qui coulent", "signal", {}, { n: "Longueur", k: "Largeur des coulures", m: "Ça coule plus haut près de la souris." }, "tri pixel sorting coule goutte"],
  entrelace: ["Deux trames", "signal", {}, { f: "Écart", k: "Épaisseur des lignes", c: [["", "Couché"], ["1", "Debout"]], m: "La souris les écarte." }, "lignes entrelacé télé"],
  abyme: ["Mise en abyme", "signal", {}, { f: "Torsion", n: "Nombre d'images", m: "Le fond du puits suit la souris." }, "infini droste répétition tunnel"],

  trame: ["Trame d'imprimerie", "imprime", { cs: ["#16131f", "#f6f1e6"] }, { f: "Respiration", k: "Taille des points", a: "Tournée de", al: "Encres", c: [["", "Une seule"], ["1", "Quatre couleurs"]], cs: ["Encre", "Papier"], m: "Les points gonflent sous la souris." }, "points journal halftone similigravure"],
  gravure: ["Gravure", "imprime", { cs: ["#16131f", "#f6f1e6"] }, { f: "Ondulation", k: "Écart des lignes", a: "Tournée de", cs: ["Encre", "Papier"], m: "Les lignes ondulent sous la souris." }, "lignes billet burin estampe"],
  serigraphie: ["Sérigraphie", "imprime", { cs: ["#16131f", "#f6f1e6", "#ffd23f", "#ff5f8f"] }, { f: "Décalage des passages", cs: ["Dernière encre", "Papier", "Première encre", "Deuxième encre"], m: "Les encres se décalent avec la souris." }, "affiche riso risographie encre"],
  photocopie: ["Photocopie", "imprime", { cs: ["#141218", "#f3f1ea"] }, { f: "Bougé", n: "Grain", cs: ["Encre", "Papier"], m: "La feuille bouge à hauteur de la souris." }, "xerox punk fanzine noir blanc"],
  couleurs: ["Nappes de couleur", "imprime", { cs: ["#1b0b3b", "@c3", "@c5", "#ffe9b8"] }, { f: "Mouvement des nappes", k: "Taille des nappes", cs: ["Les noirs", "Les ombres", "Les clairs", "Les blancs"], m: "Ça s'éclaircit sous la souris." }, "duotone bichromie dégradé teinte"],
  points: ["Perles", "imprime", { cs: ["#0b0a10"] }, { f: "Ondes", k: "Taille", cs: ["Entre les perles"], m: "Elles grossissent sous la souris." }, "points ronds mosaïque pointillisme led"],
  signes: ["Signes", "imprime", { cs: ["@c3", "#0b0a10"] }, { f: "Agitation", k: "Taille", al: "Couleur des signes", c: [["", "Une seule"], ["1", "Celles de la photo"]], cs: ["Signes", "Fond"], m: "Ils se remplissent sous la souris." }, "ascii lettres machine écrire ordinateur"],
  dessin: ["Dessin au trait", "imprime", { cs: ["#16131f", "#f6f1e6"] }, { f: "Main qui tremble", n: "Détails", k: "Épaisseur", al: "Papier", c: [["", "Une couleur"], ["1", "Aucun : le trait seul"]], cs: ["Trait", "Papier"] }, "crayon croquis contour main"],
  hachures: ["Hachures", "imprime", { cs: ["#281467", "#f6f1e6"] }, { f: "Main qui tremble", k: "Écart des traits", a: "Tournées de", cs: ["Encre", "Papier"], m: "Elles se resserrent sous la souris." }, "stylo plume traits croquis"],
  aquarelle: ["Aquarelle", "imprime", { cs: ["#faf6ec"] }, { f: "Eau", k: "Taille des taches", al: "Papier", c: [["", "Une couleur"], ["1", "Aucun : les taches seules"]], cs: ["Papier"], m: "La souris pousse la couleur." }, "peinture eau encre pinceau"],

  reflet: ["Reflet dans l'eau", "eau", { cs: ["#12324a"] }, { f: "Vagues", k: "Taille des vagues", cs: ["Couleur de l'eau"], m: "La souris trouble l'eau." }, "lac miroir eau vagues"],
  noye: ["Sous l'eau", "eau", { cs: ["#3fb6d6", "#e8fbff"] }, { f: "Houle", n: "Lumière qui danse", k: "Taille", cs: ["Couleur de l'eau", "Lumière"], m: "La souris fait des ronds." }, "piscine mer noyé vagues hurler"],
  pluie: ["Pluie sur la vitre", "eau", {}, { f: "Loupe des gouttes", n: "Nombre de gouttes", k: "Taille", m: "La souris essuie la buée." }, "gouttes fenêtre buée mouillé"],
  drapeau: ["Au vent", "eau", {}, { f: "Vent", k: "Taille des plis", m: "Le vent forcit sous la souris." }, "drapeau tissu rideau flotte"],
  cannele: ["Verre cannelé", "eau", {}, { f: "Force", k: "Largeur des cannelures", a: "Tourné de", m: "Les cannelures glissent avec la souris." }, "verre strié vitre salle de bain"],
  brise: ["Verre brisé", "eau", {}, { f: "Écart des éclats", n: "Nombre d'éclats", m: "La souris les repousse." }, "éclats cassé miroir fêlé"],
  kaleido: ["Kaléidoscope", "eau", {}, { f: "Rotation", n: "Nombre de branches", k: "Zoom", m: "Le centre suit la souris." }, "symétrie mandala étoile"],
  gelee: ["Gelée", "eau", {}, { f: "Force", k: "Étendue", m: "Elle colle à la souris et ballotte." }, "élastique mou caoutchouc wobble"],
  tourbillon: ["Tourbillon", "eau", {}, { f: "Force", k: "Étendue", m: "Il se creuse sous la souris." }, "spirale vortex tourne"],
  bulles: ["Bulles de savon", "eau", {}, { f: "Loupe", n: "Nombre", k: "Taille", m: "La souris en tient une." }, "savon loupe lentille ronds"],
  ondes: ["Ronds dans l'eau", "eau", {}, { f: "Force", n: "Nombre", k: "Taille", m: "Elle ride l'eau, et un clic y jette un caillou." }, "goutte onde vague caillou"],
  chaleur: ["Air brûlant", "eau", { cs: ["#ff8a3c"] }, { f: "Force", k: "Taille", cs: ["Lueur"], m: "Ça chauffe sous la souris." }, "feu chaud mirage flammes désert"],
  evapore: ["S'évapore", "eau", {}, { f: "Force", n: "Déchiqueté", k: "Taille des volutes", m: "La souris la dissipe." }, "fumée nuage brouillard disparaît"],
  miroirs: ["Miroirs", "eau", {}, { f: "Glissement", k: "Largeur", a: "Tournés de", m: "Ils glissent avec la souris." }, "reflets répétition symétrie"],

  pellicule: ["Vieille pellicule", "lumiere", {}, { f: "Tremblement", n: "Poussières et rayures", al: "Couleur", c: [["", "Noir et blanc"], ["1", "Sépia"], ["2", "Passée"]], m: "Un peu plus clair sous la souris." }, "film cinéma muet super 8"],
  relief: ["Photo en relief", "lumiere", {}, { f: "Profondeur", al: "Devant", c: [["", "Ce qui est clair"], ["1", "Ce qui est sombre"]], m: "On se penche avec la souris." }, "parallaxe 3d profondeur"],
  travelling: ["Travelling", "lumiere", {}, { f: "Zoom", m: "Le cadre suit la souris." }, "ken burns caméra zoom lent"],
  double: ["Double exposition", "lumiere", { cs: ["#281467", "#ff8fb8", "#3a2a7a"] }, { f: "Seconde image", k: "Zoom de la seconde", c: [["", "Claire"], ["1", "Sombre"]], al: "Allure", cs: ["Seconde, le sombre", "Seconde, le clair", "Ombres"], m: "La seconde image suit la souris." }, "surimpression superposition fantôme"],
  rasante: ["Lumière rasante", "lumiere", { cs: ["#fff0d0"] }, { f: "Relief", k: "Finesse", cs: ["Lumière"], m: "La lampe suit la souris." }, "lampe bas-relief projecteur nuit"],
  prisme: ["Prisme", "lumiere", {}, { f: "Force", m: "Les couleurs fuient la souris." }, "arc-en-ciel spectre aberration"],
  marey: ["Mouvement décomposé", "lumiere", {}, { f: "Écart", n: "Nombre d'images", a: "Vers", al: "Photo", c: [["", "Sombre : les clairs s'ajoutent"], ["1", "Claire : les sombres s'ajoutent"]], m: "Les images s'écartent vers la souris." }, "chronophotographie échos danse marey"],
  negatif: ["Négatif", "lumiere", { cs: ["#281467", "@c3"] }, { f: "Ondulation", n: "Nombre de bandes", k: "Largeur", al: "Dans les bandes", c: [["", "Le négatif"], ["1", "Deux couleurs"]], cs: ["Le clair devient", "Le sombre devient"], m: "Un négatif suit la souris." }, "inverse radio rayon x"],
  solaire: ["Couleurs fantômes", "lumiere", {}, { f: "Force", n: "Nombre de couleurs", k: "Taille des nappes", m: "Les couleurs tournent sous la souris." }, "solarisation psychédélique arc-en-ciel thermique"],
  anaglyphe: ["Lunettes 3D", "lumiere", {}, { f: "Écart", m: "L'écart suit la souris." }, "anaglyphe rouge cyan relief"],
};
/* Des effets réglés pour un moment. [id, nom, c.pho, mots, ce qui change dans sa petite image] */
const RECETTES_PHOTOS = [
  ["deplie", "Se déplie en arrivant", { t: "miura", q: "une", f: 130 }, "origami entrée papier"], ["paravent", "S'ouvre comme un paravent", { t: "accordeon", q: "chaque", f: 140 }, "entrée accordéon"], ["glitch-survol", "Glitch sous la souris", { t: "glitch", q: "survol", f: 120 }, "bug"],
  ["glitch-arrive", "Arrive en glitch", { t: "glitch", q: "une", f: 180, n: 160 }, "entrée bug"], ["dessin-photo", "Du dessin à la photo", { t: "dessin", q: "une" }, "croquis entrée crayon"], ["photo-dessin", "Devient un dessin sous la souris", { t: "dessin", q: "survol" }, "croquis crayon"],
  ["pixels-net", "Devient nette sous la souris", { t: "pixels", q: "sauf", f: 160 }, "pixels révèle mystère"], ["journal", "Journal, puis photo sous la souris", { t: "trame", q: "sauf" }, "trame points noir blanc"], ["evapore-defile", "S'évapore en quittant l'écran", { t: "evapore", q: "defil", f: 190 }, "fumée défilement"],
  ["verre-clic", "Se brise au clic", { t: "brise", q: "clic", f: 240, n: 150 }, "éclats verre cassé"], ["store", "Un store qui s'ouvre", { t: "lames", q: "chaque", f: 120 }, "persienne entrée"], ["carreaux", "Carreau par carreau", { t: "tuiles", q: "chaque" }, "mosaïque entrée"],
  ["plouf", "Ronds dans l'eau au clic", { t: "ondes", n: 10 }, "caillou", { n: 100 }], ["coule", "Coule en défilant", { t: "coulure", q: "defil", n: 180 }, "pixels défilement"], ["aquarelle-arrive", "Se peint à l'aquarelle", { t: "aquarelle", q: "une", f: 160 }, "peinture entrée"], ["serie-survol", "Sérigraphie sous la souris", { t: "serigraphie", q: "survol" }, "affiche riso"],
];
const PALETTES_PHOTO = [["Le thème", ["@c4", "@c3", "@c5", "@c2"]], ["Encre et papier", ["#16131f", "#f6f1e6", "#d8cfbc", "#8a7f6a"]], ["Nuit violette", ["#160a33", "#9781ff", "#ff5fc8", "#fff1d6"]], ["Affiche", ["#16131f", "#f6f1e6", "#ffd23f", "#ff4f5e"]], ["Riso", ["#1d3fa8", "#fff4e0", "#ff6f91", "#ffc83d"]], ["Forêt", ["#0f2a22", "#f1ecd8", "#7bb661", "#e0a44a"]], ["Braise", ["#1b0b08", "#ffe3b0", "#ff7a3c", "#c4281c"]], ["Négatif", ["#f6f1e6", "#16131f", "#3a3550", "#9781ff"]]];
/* Ce qui change dans les petites images, pour qu'on comprenne en petit. */
const PHOTO_MINI = { accordeon: { n: 75 }, miura: { n: 70 }, trame: { k: 150 }, gravure: { k: 150 }, points: { k: 135 }, signes: { k: 108, c: 1 }, hachures: { k: 105 }, marey: { c: 1 }, kaleido: { k: 75 }, dessin: { k: 150 }, glitch: { f: 170, n: 150 }, vhs: { f: 150, k: 180 }, rvb: { f: 130 }, pluie: { k: 170 }, travelling: { f: 130 }, pixels: { k: 130 }, rasante: { k: 150 }, anaglyphe: { f: 140 }, coulure: { n: 130 } };
const photoMini = x => Object.assign({}, PHOTO_MINI[x.t], x);

/* ---------- de la mise en page au site ---------- */
const aPhoto = c => !!(c && c.pho && PHOTOS[c.pho.t] && !c.pho.cache);
function photoCompile(x) {             // c.pho → ce que lit le script du site : rien de plus que ce qui change quelque chose
  const D = x && PHOTOS[x.t]; if (!D) return null; const p = D[2], d = { t: x.t }, neutre = { f: 100, n: 100, k: 100, v: 100, sk: 100, a: 0, sac: 0, c: 0 };
  Object.keys(neutre).forEach(k => { const v = plein(x[k]) ? +x[k] : p[k]; if (v != null && isFinite(v) && v !== neutre[k]) d[k] = v; });
  if (p.cs) d.cs = p.cs.map((c, i) => (x.cs && x.cs[i]) || couleurPret(c)); if (+x.g > 0) d.g = +x.g; if (/^(survol|sauf|une|chaque|defil|clic)$/.test(x.q || "")) d.q = x.q;
  return d;
}
const CSS_PHOTO = "mep-ph{display:block!important;position:absolute!important;box-sizing:border-box!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;right:auto!important;bottom:auto!important;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;pointer-events:none!important;overflow:hidden!important;animation:none!important;transition:none!important;contain:style}"
  + "mep-ph>canvas{position:absolute!important;left:0!important;top:0!important;width:100%!important;height:100%!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;display:block!important;opacity:1!important;filter:none!important;transform:none!important;object-fit:fill!important;animation:none!important;transition:none!important}";

/* ---------- le volet de droite ---------- */
const posImage = img => MepPhotos.position(img);      // où l'image est cadrée, même pendant qu'un effet la cache
const photoVa = (e, G) => !!e && (/^(IMG|VIDEO)$/.test(e.tagName) || e.tagName === "MEP-A" && /^(image|film|galerie)$/.test(e.getAttribute("data-type")));
let photoFam = "", photoPour = "";     // la famille que montre le choix, et l'objet pour lequel on l'a ouverte
let photoDit = false;                  // « moins de mouvement » : dit une fois, pas à chaque réglage
const photoImage = k => { const v = VIGNETTES["pho-" + k]; return v ? `<img src="${esc(new URL(`vignettes/pho-${k}.webp${v[2] ? "?v=" + v[2] : ""}`, location.href).href)}" alt="" loading="lazy" decoding="async" draggable="false">` : ""; };
function choixPhoto(pris) {
  const f = photoFam && (!pris || photoPour === sel) ? photoFam : pris ? PHOTOS[pris][1] : "papier";
  return `<div class="dec-fams">${FAMILLES_PHOTOS.map(x => `<button data-act="phoFamille" data-v="${x[0]}"${x[0] === f ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div>
    <div class="dec-grille">${Object.keys(PHOTOS).filter(k => PHOTOS[k][1] === f).map(k => `<button data-act="phoChoisit" data-v="${k}" data-pho="${k}"${k === pris ? ' class="on"' : ""} title="${esc(PHOTOS[k][0])}"><i>${photoImage(k)}</i><span>${esc(PHOTOS[k][0])}</span></button>`).join("")}</div>`;
}
const QUAND_PHOTO = [["", "Toujours"], ["survol", "Quand la souris est dessus"], ["sauf", "Sauf quand la souris est dessus"], ["une", "Une fois, à l'arrivée : la photo se révèle"], ["chaque", "À chaque arrivée : la photo se révèle"], ["defil", "En entrant et en sortant de l'écran"], ["clic", "Un instant, quand on clique dessus"]];
const DIT_QUAND_PHOTO = { survol: "Sur un téléphone, où personne ne passe dessus, c'est quand la photo est au milieu de l'écran.", sauf: "Sur un téléphone, où personne ne passe dessus, la photo redevient elle-même au milieu de l'écran.", defil: "Au milieu de l'écran, c'est la photo telle quelle." };
function groupePhoto(c) {
  const x = c.pho, D = x && PHOTOS[x.t];
  if (!D) return `<p class="petit">La photo se plie, glitche, coule, devient un dessin… L'image elle-même ne change pas : l'effet se pose dessus et se retire quand on veut.</p>${choixPhoto("")}`;
  const L = D[3], k = q => "c.pho." + q, pc = (q, max, min) => L[q] ? num(L[q], k(q), { min: min == null ? 10 : min, max, pas: 5, u: "%", ph: D[2][q] || 100 }) : "";
  return `<div class="dec-tete"><i data-pho="${x.t}">${photoImage(x.t)}</i><div><b>${esc(D[0])}</b><small>${esc(FAMILLES_PHOTOS.find(f => f[0] === D[1])[1])}</small></div></div>
    <div class="outils">${bouton("phoVoir", "▶ Voir")}${bouton("phoHasard", "Autre tirage", ' title="Le même effet, tiré autrement au hasard"')}${bouton("phoCache", x.cache ? "Montrer" : "Cacher", ' title="Le garder, avec ses réglages, sans le montrer"')}${bouton("phoRetire", "Retirer")}</div>
    <p class="petit">${x.cache ? "Cet effet est caché : la photo se montre telle quelle." : "Il reste immobile pendant qu'on règle la page. « Voir » le lance, et le mode « Naviguer » le montre comme sur le site."}</p>
    ${choix("Quand", k("q"), QUAND_PHOTO, true)}${DIT_QUAND_PHOTO[x.q] ? `<p class="petit">${DIT_QUAND_PHOTO[x.q]}</p>` : ""}
    ${L.c ? choix(L.al || "Sens", k("c"), L.c) : ""}${pc("f", 300, 0)}${pc("n", 400)}${pc("k", 400)}${L.a ? num(L.a, k("a"), { min: -180, max: 180, pas: 5, u: "°", ph: 0 }) : ""}
    ${L.cs ? sous(L.cs.length > 1 ? "Couleurs" : "Couleur") + L.cs.map((n, i) => couleur(n, k("cs." + i))).join("") + (L.cs.length > 1 ? `<div class="dec-palettes" title="Un jeu de couleurs d'un clic">${PALETTES_PHOTO.map((p, i) => `<button data-act="phoPalette" data-v="${i}" title="${esc(p[0])}">${pastillesDecor(p[1])}</button>`).join("")}</div>` : "") : ""}
    ${sous("Mouvement")}${num("Vitesse", k("v"), { min: 0, max: 400, pas: 5, u: "%", ph: 100, aide: "0 : il ne bouge que sous la souris" })}${num("Image par image", k("sac"), { min: 0, max: 24, pas: 1, u: "/s", ph: 0, aide: "0 : fluide. 4 à 12 images par seconde : saccadé, comme un dessin animé fait à la main" })}
    ${L.m ? num("Jeu de la souris", k("sk"), { min: 0, max: 300, pas: 10, u: "%", ph: 100, aide: "0 : il ne sent pas la souris" }) + `<p class="petit">${esc(L.m)}</p>` : ""}
    ${repli("photovive", "Changer d'effet", choixPhoto(x.t), false)}`;
}
const cadresPhoto = () => (Pareils.la() ? Pareils.tous(sel).slice(0, 24) : (sels.length ? sels : [sel]).map(s => s && trouve(s))).filter(Boolean);
function voirPhoto(s, fort) {
  if (!doc || enTexte) return; let n = 0; cadresPhoto().forEach(e => { n += MepPhotos.joue(doc, e, s || 8); }); if (n && fort && !MepPhotos.va()) { dit("Cet ordinateur ne prête pas sa carte graphique à l'appli pour l'instant : la photo reste telle quelle.", 7000); return; }
  if (n && (fort || !photoDit) && win.matchMedia("(prefers-reduced-motion: reduce)").matches) { photoDit = true; dit("Cet ordinateur demande « moins de mouvement » : l'effet reste immobile ici, il bougera chez les visiteurs qui ne l'ont pas demandé", 7000); }
}
const chaquePhoto = fn => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true); if (it) fn(it.c, s); }); rendu(); valide(); peint(); };
function posePhoto(c, d) {             // d : { t, et ce qu'il change à ses réglages de départ } ; le moment et le rythme restent quand on change d'effet
  const a = c.pho || {}, garde = {}; ["q", "v", "sac", "sk"].forEach(k => { if (plein(a[k])) garde[k] = a[k]; }); c.pho = Object.assign(garde, copie(d)); delete c.pho.cs; const B = PHOTOS[d.t][2].cs; if (B) c.pho.cs = couleursPret(B.map((x, i) => (d.cs || [])[i] || x));
}
const FAITS_PHOTOS = {
  phoFamille: ev => { photoFam = ev.currentTarget.dataset.v; photoPour = sel; const y = panneau.scrollTop; peint(); panneau.scrollTop = y; },
  phoChoisit: ev => { const t = ev.currentTarget.dataset.v; photoFam = PHOTOS[t][1]; photoPour = sel; chaquePhoto(c => posePhoto(c, { t })); voirPhoto(); },
  phoPalette: ev => { const p = PALETTES_PHOTO[+ev.currentTarget.dataset.v][1]; chaquePhoto(c => { const B = c.pho && PHOTOS[c.pho.t] && PHOTOS[c.pho.t][2].cs; if (B) c.pho.cs = couleursPret(B.map((x, i) => p[i])); }); voirPhoto(5); },
  phoHasard: () => { chaquePhoto(c => { if (c.pho) c.pho.g = Math.floor(Math.random() * 9999) + 1; }); voirPhoto(5); },
  phoCache: () => chaquePhoto(c => { if (c.pho) { if (c.pho.cache) delete c.pho.cache; else c.pho.cache = 1; } }),
  phoRetire: () => { MepPhotos.arrete(doc); chaquePhoto(c => { delete c.pho; }); },
  phoVoir: () => voirPhoto(12, true),
};
["change", "input"].forEach(n => panneau.addEventListener(n, ev => { const d = ev.target && ev.target.dataset; if (d && /^c\.pho\./.test(d.k || d.alpha || "")) setTimeout(() => voirPhoto(5), 40); }));      // un réglage changé : la photo vit un instant, on voit ce que ça donne

/* ---------- les petites images s'animent sous la souris, dans le volet et dans le catalogue ---------- */
const photoNeutre = x => { const p = PHOTOS[x.t][2], d = Object.assign({}, p, x); if (p.cs) d.cs = p.cs.map((c, i) => couleurPret((x.cs || [])[i] || c, true)); return d; };      // un effet aux couleurs d'origine du thème, pour les petites images
const MiniPhotos = (() => {
  let J = null, photo = null; const LARGE = 420;
  const arrete = () => { if (!J) return; const j = J; J = null; j.w.cancelAnimationFrame(j.h); clearTimeout(j.a); if (j.f) j.f.jette(); j.c.remove(); };
  const exemple = () => photo || (photo = new Promise((oui, non) => { const i = new Image(); i.onload = () => oui(i); i.onerror = non; i.src = new URL("vignettes/photo-exemple.webp", location.href).href; }));
  /* Combien l'effet agit au fil de la petite démonstration : « Quand » s'y joue de lui-même. */
  const part = (q, t) => { const s = t % 5; return !q ? 1 : q === "defil" ? 0.5 + 0.5 * Math.cos(t * 1.3) : /^(une|chaque)$/.test(q) ? (s < 0.4 ? 1 : Math.max(0, 1 - (s - 0.4) / 2.2)) : q === "clic" ? (s < 0.8 ? 0 : s < 1.1 ? (s - 0.8) / 0.3 : Math.max(0, 1 - (s - 1.1) / 2)) : q === "sauf" ? 1 - Math.min(1, Math.max(0, Math.min(s - 1, 4 - s) * 2)) : Math.min(1, Math.max(0, Math.min(s - 0.6, 4 - s) * 3)); };
  function lance(i, x) {               // i : le cadre de l'image ; x : { t, … }
    if (J && J.i === i) return; arrete(); const d = i.ownerDocument, w = d.defaultView, l = i.clientWidth, h = i.clientHeight; if (!l || !h || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = d.createElement("canvas"), q = Math.min(2, w.devicePixelRatio || 1), j = J = { i, c, w, h: 0, a: 0 }; c.width = Math.round(l * q); c.height = Math.round(h * q); c.className = "dec-vif"; c.style.background = "#0b0a10";
    j.a = setTimeout(() => exemple().then(im => {
      if (J !== j) return; const D = photoNeutre(x), f = j.f = MepPhotos.vignette(c, D, im, LARGE), T = MepPhotos.effets[x.t].t0 || 6, V = plein(D.v) ? D.v / 100 : 1, t0 = w.performance.now(); let p = 0, M = [0, 0];
      const va = n => { if (J !== j) return; if (!c.isConnected) { arrete(); return; } const s = (n - t0) / 1000, m = [f.w * (0.5 + 0.34 * Math.sin(s * 1.4)), f.h * (0.5 + 0.3 * Math.sin(s * 2.1 + 0.7))]; p = Math.max(0, Math.min(1, s - 2.5)); M = M.map((v, k) => v + (m[k] - v) * 0.06); f(T + s * V, part(D.q, s), [m[0], m[1], p], M); j.h = w.requestAnimationFrame(va); };
      if (f(T, part(D.q, 0)) === false) { arrete(); return; } i.appendChild(c); j.h = w.requestAnimationFrame(va);
    }).catch(e => console.warn(e)), 130);
  }
  const de = b => { const k = b.dataset.pho || (b.dataset.n || "").replace(/^mod:pho-/, ""), M = MODELES["pho-" + k]; return M && M.pho ? M.pho : PHOTOS[k] ? photoMini({ t: k }) : null; };
  const suit = d => d.addEventListener("pointerover", ev => { const b = ev.target.closest && ev.target.closest("[data-pho],[data-n^='mod:pho-']"), r = b && de(b), i = r && (b.tagName === "I" ? b : b.querySelector("i")); if (i) lance(i, r); else if (!(J && J.i.contains(ev.target))) arrete(); });
  suit(document);
  return { lance, arrete, suit, exemple };
})();

/* ---------- le catalogue ---------- */
function ciblesPhoto() {               // les images choisies ; rien de choisi : la plus grande image à l'écran
  const l = (sels.length ? sels : [sel]).filter(s => { const e = s && trouve(s); return e && photoVa(e, genre(e, ajoutDe(s))); }); if (l.length) return l;
  const S = sel && trouve(sel), lieu = S && !/^(HTML|BODY)$/.test(S.tagName) && S.querySelector("img,video") ? S : doc, H = win.innerHeight;
  const vus = [...lieu.querySelectorAll("img,video")].map(e => { const r = e.getBoundingClientRect(), a = e.closest("mep-a"); return { e: a || e, a: Math.max(0, Math.min(r.right, win.innerWidth) - Math.max(0, r.left)) * Math.max(0, Math.min(r.bottom, H) - Math.max(0, r.top)) }; }).filter(x => x.a > 5000 && !x.e.closest("mep-o") && (x.e.tagName !== "MEP-A" || photoVa(x.e, genre(x.e, ajoutDe(selecteur(x.e)))))).sort((a, b) => b.a - a.a);
  return vus.length ? [selecteur(vus[0].e)] : [];
}
function posePhotoPrete(x) {
  const l = ciblesPhoto(); if (!l.length) { dit(x ? "Il n'y a pas d'image à l'écran : choisir d'abord l'image à animer." : "Choisir d'abord l'image.", 6000); return; }
  l.forEach(s => { const it = itemDe(s, true); if (!it) return; if (x) { delete it.c.pho; posePhoto(it.c, x); } else delete it.c.pho; }); if (enApercu || !x) return; const avant = sel;
  setTimeout(() => { const e = trouve(l[0]); if (!e || sel !== avant) return; rubVoulue = "anim"; if (!sels.includes(l[0])) choisit(e, false, true); else { signature = ""; peint(); } l.forEach(s => MepPhotos.joue(doc, trouve(s), 10)); }, 60);      // on la voit vivre, et ses réglages s'ouvrent
}
(() => {
  const st = document.createElement("style"); st.id = "css-anime-photos"; st.textContent = CSS_PHOTO; document.head.appendChild(st);
  const demo = () => { MepPhotos.joue(doc, null, 60); return () => MepPhotos.arrete(doc); }, mini = `<i class="pf" style="width:52px;height:34px"></i>`, sans = `<i class="pf" style="width:52px;height:34px;background:none;border:2px dashed #9781ff"></i>`, F = "Photos vivantes";
  const une = (id, nom, x, mots, mieux) => ({ id: "pho-" + id, nom, mots: "photo image vivante animée effet " + PHOTOS[x.t][0] + " " + PHOTOS[x.t][4] + " " + mots, mini, pho: Object.assign(photoMini(x), mieux), demo, fait: () => ({ sorte: "geste", fais: () => posePhotoPrete(x) }) });
  ajouteModeles(F, RECETTES_PHOTOS.map(r => une("r-" + r[0], r[1], r[2], r[3], r[4])).concat([{ id: "pho-aucun", nom: "La photo telle quelle", mots: "photo image retirer enlever aucun effet", mini: sans, fait: () => ({ sorte: "geste", fais: () => posePhotoPrete(null) }) }]), "Au bon moment");
  FAMILLES_PHOTOS.forEach(([f, titre]) => ajouteModeles(F, Object.keys(PHOTOS).filter(k => PHOTOS[k][1] === f).map(k => une(k, PHOTOS[k][0], { t: k }, "")), titre));
})();
