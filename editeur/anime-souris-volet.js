/* Origami Atelier : la souris, dans l'appli. Les noms des effets, leurs groupes de réglages (rubrique « Animation »), leurs familles dans « Ajouter ».
   Trois réglages, dans l'allure de l'objet (ou de « Toute la page », pour les deux derniers) :
     c.an.m { t, f la force, s la souplesse (%), ray la portée (px), a tourné de (degrés), inv dans l'autre sens, cs }     l'objet répond à la souris
     c.lum  { t, cs, k la taille, f la force, b le flou du bord, s le retard (%), rep sans la souris (part, reste, promene), mel, der derrière le contenu, rev ce qui revient (%) }     une lumière la suit dans l'objet
     c.cur  { f { t, cs, k, s le retard, x un mot, nat la flèche ordinaire reste, li sur un lien (grandit, entoure, mot, rien), mot, mel }, q { t, cs, n, k, d la durée, x } sa traînée, k { t, cs, n, k, d, x } un clic }     le curseur
   sourisCompile, appelée par moteur.js, en fait ce que lit le site (out.souris), et cssLum la place du calque : anime-souris.js les joue. */
"use strict";
/* [nom, famille, ce qui se règle (f s ray a inv), mots pour le trouver] */
const FAMILLES_GESTES = [["suit", "Il suit"], ["penche", "Il se penche"], ["evite", "Il réagit"], ["joue", "Il joue"]];
const GESTES_SOURIS = {
  attire: ["Attiré de loin", "suit", "f s ray", "aimant approche"], aimant: ["Aimanté", "suit", "f s ray", "bouton magnétique colle"], accompagne: ["Accompagne la souris", "suit", "f s", "suit promène partout"], pupille: ["Pupille", "suit", "f s", "oeil regarde yeux"],
  regard: ["Se tourne vers elle", "suit", "s a", "flèche regarde oriente"], profondeur: ["Profondeur", "suit", "f s inv", "parallaxe plan"],
  penche: ["Carte qui penche", "penche", "f s inv", "3d tilt relief perspective"], horizon: ["Penche de loin", "penche", "f s inv", "3d perspective page"], coin: ["Coin soulevé", "penche", "f s inv", "papier feuille"], battant: ["Porte battante", "penche", "f s", "saloon ouvre porte"], ombre: ["Ombre portée", "penche", "f inv c", "lampe lumière soleil"], ecrase: ["S'écrase au clic", "penche", "f s", "bouton appuie mou"],
  fuit: ["S'enfuit", "evite", "f s ray", "évite timide"], peur: ["A peur", "evite", "f ray", "tremble frissonne"], gonfle: ["Gonfle", "evite", "f s ray", "grossit ballon"], rapetisse: ["Se fait tout petit", "evite", "f s ray", "rétrécit timide"], vent: ["Coup de vent", "evite", "f s ray inv", "souffle feuille"], gelee: ["Gelée", "evite", "f s inv", "mou élastique déforme"],
  bouscule: ["Bousculé", "joue", "f s", "pousse cogne"], pendule: ["Enseigne au bout d'un fil", "joue", "f s", "balance suspendu pendule trapèze"], toupie: ["Toupie", "joue", "f s", "tourne roue"], saute: ["Sursaute", "joue", "f s", "saut bond"], vrille: ["Vrille", "joue", "s", "tour complet cirque"], pirouette: ["Pirouette", "joue", "s", "retourne carte tour"], loupe: ["Loupe", "joue", "f", "zoom grossit détail image"],
};
/* [nom, famille, ses couleurs de départ, le nom de ses couleurs, ce qui se règle (k f b s der rev), mots] */
const FAMILLES_LUMIERES = [["lumiere", "Lumières"], ["image", "Image et couleurs"], ["matiere", "Matières"]];
const LUMIERES_SOURIS = {
  halo: ["Halo", "lumiere", ["@c3"], ["Halo"], "k f s der", "lueur douce"], duo: ["Deux halos", "lumiere", ["@c3", "@c5"], ["Sous la souris", "À l'opposé"], "k f s der", "lueur miroir"], projecteur: ["Poursuite", "lumiere", ["#07060c"], ["La nuit autour"], "k f b s", "projecteur théâtre noir spot"],
  lampe: ["Lampe de poche", "lumiere", ["#ffd9a0", "#07060c"], ["Lumière", "La nuit autour"], "k f b s", "noir torche grenier"], eclat: ["Éclaircie", "lumiere", [], [], "k f b s", "lumineux vif couleurs"], reflet: ["Reflet de vitre", "lumiere", ["#ffffff"], ["Reflet"], "f s", "brillant verre papier glacé"],
  bord: ["Bord qui s'allume", "lumiere", ["@c3", "@c5"], ["Lumière", "Autour"], "k f s", "bordure contour lueur cadre"], holo: ["Carte holographique", "lumiere", [], [], "k f s", "arc-en-ciel brillant hologramme"],
  couleur: ["La couleur sous la souris", "image", [], [], "k f b s", "noir et blanc révèle"], noirblanc: ["Noir et blanc sous la souris", "image", [], [], "k f b s", "gris désature"], net: ["Net sous la souris", "image", [], [], "k f b s", "flou révèle mise au point"], floute: ["Flou sous la souris", "image", [], [], "k f b s", "brouille"],
  negatif: ["Négatif", "image", [], [], "k f b s", "inverse photo disque"], tourneteinte: ["Couleurs décalées", "image", [], [], "k f b s", "psychédélique teinte"], teinte: ["Une seule couleur", "image", ["@c3"], ["Couleur"], "k f b s", "monochrome encre"], trame: ["Trame d'imprimerie", "image", ["@c3"], ["Points"], "k f b s der", "points journal sérigraphie"],
  points: ["Points qui gonflent", "matiere", ["@c3", "@c5"], ["Points", "Sous la souris"], "k f s der", "grille pois"], aiguilles: ["Champ d'aiguilles", "matiere", ["@c3", "@c5"], ["Aiguilles", "Sous la souris"], "k f s der", "boussole traits magnétique"], plis: ["Papier froissé", "matiere", ["@c3", "@c4"], ["Éclairé", "Dans l'ombre"], "k f s der", "origami facettes relief"],
  creuse: ["Filet qui se creuse", "matiere", ["@c3"], ["Filet"], "k f s der", "grille toile trampoline"], ondes: ["Ronds dans l'eau", "matiere", ["@c3", "#ffffff"], ["Rond", "Écume"], "k f der", "onde goutte eau"], gratte: ["À gratter", "matiere", ["@c3", "#ffffff"], ["Ce qui se gratte", "Rayures"], "k f rev", "carte grattage découvre cache"], buee: ["Buée", "matiere", ["#dfe6f5"], ["Buée"], "k f", "vitre doigt dessine"],
};
/* Le curseur. [nom, ses couleurs, leurs noms, ce qui se règle, mots ; x : le mot écrit d'origine] */
const FORMES_SOURIS = {
  anneau: ["Anneau", ["@c3"], ["Trait"], "", "cercle rond"], cible: ["Anneau et point", ["@c2", "@c3"], ["Anneau", "Point"], "", "cercle rond"], inverse: ["Disque inversé", [], [], "", "négatif différence rond"], goutte: ["Goutte", ["@c3", "#ffffff"], ["Goutte", "Reflet"], "", "encre eau liquide"],
  crayonnee: ["Flèche au crayon", ["#ffffff", "#16131f"], ["Dedans", "Trait"], "", "dessinée main tremble"], pliee: ["Flèche en papier plié", ["@c3"], ["Papier"], "", "origami"], avion: ["Avion en papier", ["#ffffff"], ["Papier"], "", "vol origami"], grue: ["Grue qui la suit", ["#ffffff"], ["Papier"], "", "oiseau origami"],
  losange: ["Losange à facettes", ["@c3"], ["Papier"], "", "origami diamant"], papillon: ["Papillon de papier", ["@c3", "@c5"], ["Ailes du haut", "Ailes du bas"], "", "vole"], nez: ["Nez rouge", ["#e3182d"], ["Nez"], "", "clown"], gant: ["Gant de clown", ["#ffffff", "#16131f"], ["Gant", "Trait"], "", "main doigt"],
  balles: ["Trois balles", ["@c3", "@c5", "#ffd23f"], ["Balle 1", "Balle 2", "Balle 3"], "", "jongle jonglage"], baguette: ["Baguette magique", ["#ffd23f", "@c3"], ["Étoile", "Baguette"], "", "magie étoile"], roue: ["Monocycle", ["@c2", "@c3"], ["Roue", "Selle"], "", "vélo roule"], ballon: ["Ballon au bout d'un fil", ["#e3182d", "@c2"], ["Ballon", "Fil"], "", "baudruche"],
  yoyo: ["Yo-yo", ["@c3", "@c2"], ["Yo-yo", "Fil"], "", "ficelle"], oeil: ["Œil", ["#ffffff", "@c3", "#16131f"], ["Blanc", "Iris", "Trait"], "", "regard cligne"], etoile: ["Étoile", ["#ffd23f"], ["Étoile"], "", "tourne"], croix: ["Croix tordue", ["@c2"], ["Trait"], "", "viseur"],
  mine: ["Crayon", ["#ffd23f", "@c5", "#2b2533"], ["Crayon", "Gomme", "Mine"], "", "dessin écrire"], plume: ["Plume", ["#ffffff"], ["Plume"], "", "oiseau écrire"], ciseaux: ["Ciseaux", ["#efeaff", "@c5"], ["Lames", "Anneaux"], "", "découpe papier"], ampoule: ["Ampoule", ["#ffd88a", "@c3"], ["Lumière", "Culot"], "", "lampe idée"],
  rondmot: ["Mot en rond", ["@c2"], ["Lettres"], "x", "texte tourne", "Compagnie Origami"], etiquette: ["Étiquette", ["@c3", "#0b0a10"], ["Papier", "Lettres"], "x", "texte mot bulle", "Bonjour !"],
};
const TRAINEES_SOURIS = {
  ruban: ["Ruban", ["@c3", "@c5"], ["Endroit", "Envers"], "k d", "gymnastique"], pinceau: ["Coup de pinceau", ["@c3"], ["Peinture"], "k d", "trait"], encre: ["Encre qui coule", ["@c3"], ["Encre"], "k d", "coulure graffiti"], craie: ["Craie", ["#ffffff"], ["Craie"], "n k d", "tableau poudre"], neon: ["Néon", ["@c5"], ["Lumière"], "k d", "lumière tube"],
  arcenciel: ["Arc-en-ciel", ["#ff4f6d", "#ffb33a", "#ffe94a", "#4ddb8a", "#4aa8ff", "#9781ff"], ["Bande 1", "Bande 2", "Bande 3", "Bande 4", "Bande 5", "Bande 6"], "k d", "couleurs"], couture: ["Fil cousu", ["@c3"], ["Fil"], "k d", "pointillés couture aiguille"], serpentin: ["Serpentin", ["@c5"], ["Papier"], "k d", "fête boucle"], eclair: ["Éclair", ["@c3"], ["Foudre"], "k d", "électricité"], toile: ["Toile d'araignée", ["@c3", "@c2"], ["Fils", "Nœuds"], "n k d", "réseau points"],
  etincelles: ["Étincelles", ["#ffd23f", "#ff8a3c", "#ffffff"], ["Étincelle 1", "Étincelle 2", "Étincelle 3"], "n k d", "cierge feu"], etoiles: ["Poussière d'étoiles", ["#ffffff", "#ffd23f", "@c3"], ["Étoile 1", "Étoile 2", "Étoile 3"], "n k d", "magie brille"], paillettes: ["Paillettes", ["@c3", "@c5", "#ffffff", "#ffd23f"], ["Paillette 1", "Paillette 2", "Paillette 3", "Paillette 4"], "n k d", "brille strass"], confettis: ["Confettis", ["@c3", "@c5", "#ffffff", "#ffd23f"], ["Confetti 1", "Confetti 2", "Confetti 3", "Confetti 4"], "n k d", "fête papier"],
  papiers: ["Papiers pliés", ["@c3", "@c5", "#ffffff"], ["Papier 1", "Papier 2", "Papier 3"], "n k d", "origami"], bulles: ["Bulles", ["#9fe8ff", "@c3", "@c5"], ["Bulle 1", "Bulle 2", "Bulle 3"], "n k d", "savon"], flocons: ["Flocons", ["#ffffff", "#cfe3ff"], ["Flocon 1", "Flocon 2"], "n k d", "neige hiver"], plumes: ["Plumes", ["#ffffff", "@c3"], ["Plume 1", "Plume 2"], "n k d", "oiseau"], petales: ["Pétales", ["#ffb7cf", "#ffffff", "#ff8fb3"], ["Pétale 1", "Pétale 2", "Pétale 3"], "n k d", "fleurs cerisier"],
  coeurs: ["Cœurs", ["#ff3f6e", "@c5"], ["Cœur 1", "Cœur 2"], "n k d", "amour"], notes: ["Notes de musique", ["@c3", "@c5", "#ffffff"], ["Note 1", "Note 2", "Note 3"], "n k d", "musique"], lettres: ["Lettres", ["@c2", "@c3"], ["Lettre 1", "Lettre 2"], "x n k d", "mot texte alphabet", "ORIGAMI"], taches: ["Taches de peinture", ["@c3", "@c5", "#ffd23f"], ["Tache 1", "Tache 2", "Tache 3"], "n k d", "éclaboussures"],
  fumee: ["Fumée", ["#cfc8e6"], ["Fumée"], "n k d", "brume vapeur"], feu: ["Flammes", ["#fff2c0", "#ffb33a", "#ff5a1f", "#8a1c1c"], ["Cœur", "Flamme", "Bout", "Fumée"], "n k d", "feu torche"], pas: ["Traces de pas", ["@c3"], ["Semelles"], "n k d", "chaussures marche"], echos: ["Flèches fantômes", ["@c3", "@c5", "#6fe0ff"], ["Flèche 1", "Flèche 2", "Flèche 3"], "n k d", "glitch windows ancien"],
  chenille: ["Chenille", ["@c3", "@c5"], ["Anneau 1", "Anneau 2"], "n k d", "serpent boules"], motsuit: ["Mot à la traîne", ["@c2"], ["Lettres"], "x k d", "texte suit", "Origami"], volee: ["Volée de grues", ["#ffffff", "@c3", "@c5"], ["Grue 1", "Grue 2", "Grue 3"], "n k d", "oiseaux origami"], corde: ["Corde", ["@c2", "@c3"], ["Corde", "Brin et nœud"], "n k", "trapèze pend"],
};
const CLICS_SOURIS = {
  onde: ["Onde", ["@c3"], ["Cercle"], "k d", "rond"], anneaux: ["Trois anneaux", ["@c3", "@c5", "@c2"], ["Anneau 1", "Anneau 2", "Anneau 3"], "n k d", "ronds"], rayons: ["Rayons", ["@c3"], ["Traits"], "n k d", "éclat"], plop: ["Plop", ["@c3", "@c5", "#ffd23f"], ["Anneau et gouttes", "Gouttes 2", "Gouttes 3"], "n k d", "goutte"],
  confettis: ["Confettis", ["@c3", "@c5", "#ffffff", "#ffd23f"], ["Confetti 1", "Confetti 2", "Confetti 3", "Confetti 4"], "n k d", "fête"], papiers: ["Papiers pliés", ["@c3", "@c5", "#ffffff"], ["Papier 1", "Papier 2", "Papier 3"], "n k d", "origami"], etoiles: ["Étoiles", ["#ffd23f", "#ffffff"], ["Étoile 1", "Étoile 2"], "n k d", "magie"], artifice: ["Feu d'artifice", ["@c3", "@c5", "#ffd23f", "#ffffff"], ["Gerbe 1", "Gerbe 2", "Gerbe 3", "Gerbe 4"], "n k d", "explosion fête"],
  encre: ["Tache d'encre", ["@c3"], ["Encre"], "n k d", "éclaboussure peinture"], bulles: ["Bulles", ["#9fe8ff", "@c3"], ["Bulle 1", "Bulle 2"], "n k d", "savon"], plumes: ["Plumes", ["#ffffff", "@c3"], ["Plume 1", "Plume 2"], "n k d", "oreiller"], coeurs: ["Cœurs", ["#ff3f6e", "@c5"], ["Cœur 1", "Cœur 2"], "n k d", "amour"],
  fleur: ["Fleur", ["@c3", "@c5", "#ffd23f"], ["Pétales 1", "Pétales 2", "Cœur"], "n k d", "éclot pétales"], verre: ["Verre brisé", ["@c3", "#ffffff"], ["Éclat 1", "Éclat 2"], "n k d", "casse éclats"], boum: ["Boum !", ["#ffd23f", "#16131f"], ["Bulle", "Lettres"], "x k d", "bd bande dessinée mot", "Boum !"], glitch: ["Glitch", ["@c3", "@c5", "#6fe0ff"], ["Bande 1", "Bande 2", "Bande 3"], "n k d", "parasite bug"],
};
const PARTS_CUR = { f: ["Ce qui suit la souris", FORMES_SOURIS], q: ["Sa traînée", TRAINEES_SOURIS], k: ["Au clic", CLICS_SOURIS] };
const CATALOGUE_SOURIS = { m: GESTES_SOURIS, l: LUMIERES_SOURIS, f: FORMES_SOURIS, q: TRAINEES_SOURIS, k: CLICS_SOURIS };
const couleursSouris = (q, t) => q === "m" ? [] : q === "l" ? LUMIERES_SOURIS[t][2] : CATALOGUE_SOURIS[q][t][1];
/* Des curseurs entiers, et des lumières pour toute la page. [id, nom, { cur, lum }, mots] */
const RECETTES_SOURIS = [
  ["clown", "Nez de clown", { cur: { f: { t: "nez" }, q: { t: "confettis", n: 60 }, k: { t: "confettis" } } }, "cirque rouge"], ["magie", "Coup de baguette", { cur: { f: { t: "baguette" }, q: { t: "etoiles" }, k: { t: "etoiles" } } }, "magicien étoiles"], ["origami", "Papier plié", { cur: { f: { t: "pliee" }, q: { t: "papiers", n: 70 }, k: { t: "papiers" } } }, "origami compagnie"],
  ["grues", "Volée de grues", { cur: { q: { t: "volee" }, k: { t: "plumes" } } }, "origami oiseaux"], ["jongleur", "Jongleur", { cur: { f: { t: "balles" }, k: { t: "plop" } } }, "balles cirque"], ["cordelisse", "Corde lisse", { cur: { q: { t: "corde" }, k: { t: "onde" } } }, "trapèze cirque aérien"], ["encre", "Encre", { cur: { f: { t: "goutte" }, q: { t: "encre" }, k: { t: "encre" } } }, "peinture coulure"],
  ["ecolier", "Tableau noir", { cur: { f: { t: "mine", cs: ["#ffffff", "#cfcad8", "#ffffff"] }, q: { t: "craie" }, k: { t: "plop", cs: ["#ffffff"] } } }, "craie école"], ["couture", "Fil et aiguille", { cur: { f: { t: "croix" }, q: { t: "couture" } } }, "costume couture"], ["neon", "Enseigne au néon", { cur: { f: { t: "anneau", cs: ["@c5"] }, q: { t: "neon" }, k: { t: "anneaux" } } }, "lumière cabaret"],
  ["glitch", "Glitch", { cur: { f: { t: "inverse" }, q: { t: "echos" }, k: { t: "glitch" } } }, "bug parasite"], ["cracheur", "Cracheur de feu", { cur: { q: { t: "feu" }, k: { t: "artifice", cs: ["#ffd23f", "#ff8a3c", "#ff5a1f", "#ffffff"] } } }, "flammes torche"], ["savon", "Bulles de savon", { cur: { f: { t: "anneau", cs: ["#9fe8ff"] }, q: { t: "bulles" }, k: { t: "bulles" } } }, "léger"],
  ["printemps", "Printemps", { cur: { f: { t: "papillon" }, q: { t: "petales", n: 70 }, k: { t: "fleur" } } }, "fleurs papillon"], ["bal", "Petit bal", { cur: { q: { t: "notes" }, k: { t: "coeurs" } } }, "musique danse"], ["polar", "Œil du mentaliste", { cur: { f: { t: "oeil" }, k: { t: "onde" } } }, "regard magie"], ["bd", "Bande dessinée", { cur: { f: { t: "gant" }, k: { t: "boum" } } }, "comique boum"],
  ["discret", "Anneau discret", { cur: { f: { t: "cible", li: "entoure" } } }, "sobre élégant"], ["sobre", "Disque inversé", { cur: { f: { t: "inverse", k: 80 } } }, "sobre noir blanc"], ["fantome", "Mot en rond", { cur: { f: { t: "rondmot" }, k: { t: "rayons" } } }, "texte compagnie"],
  ["halo", "Halo sur toute la page", { lum: { t: "halo", der: 1 } }, "lumière douce page"], ["poursuite", "Poursuite dans le noir", { lum: { t: "projecteur", k: 130 } }, "théâtre nuit projecteur page"], ["lampe", "Lampe de poche", { lum: { t: "lampe", k: 120 } }, "nuit grenier page"],
];

/* ---------- de la mise en page au site ---------- */
const aGeste = an => !!(an && an.m && GESTES_SOURIS[an.m.t]), aLumiere = c => !!(c && c.lum && LUMIERES_SOURIS[c.lum.t]), aCurseur = c => !!(c && c.cur && ["f", "q", "k"].some(q => c.cur[q] && PARTS_CUR[q][1][c.cur[q].t]));
const aSouris = c => !!c && (aGeste(c.an) || aLumiere(c) || aCurseur(c));
function reglesSouris(q, x) {          // un effet tel qu'il est réglé → rien de plus que ce qui change quelque chose
  const D = x && CATALOGUE_SOURIS[q][x.t]; if (!D) return null;
  const d = { t: x.t }, B = couleursSouris(q, x.t), va = (k, neutre) => { const v = x[k]; if (plein(v) && isFinite(v) && +v !== neutre) d[k] = +v; };
  va("k", 100); va("s", 100); va("n", 100); va("d", 100); va("f", 100); va("ray"); va("a", 0); va("b"); va("rev", 100); ["inv", "der"].forEach(k => { if (x[k]) d[k] = 1; });
  if (q === "m" ? x.cs && plein(x.cs) : B.length) d.cs = q === "m" ? x.cs : B.map((c, i) => (x.cs && x.cs[i]) || couleurPret(c));
  if (/^(part|reste|promene)$/.test(x.rep || "")) d.rep = x.rep; if (/^[a-z-]+$/.test(x.mel || "")) d.mel = x.mel; if (/^(entoure|mot|rien)$/.test(x.li || "")) d.li = x.li; if (x.nat != null) d.nat = x.nat ? 1 : 0;
  if (/x/.test(D[3]) && q !== "m" && q !== "l") d.x = String(x.x || D[5]).slice(0, 60); if (d.li === "mot") d.mot = String(x.mot || "Voir").slice(0, 30);
  return d;
}
function sourisCompile(s, c) {
  const o = { s }; if (s !== "body" && aGeste(c.an)) o.m = reglesSouris("m", c.an.m); if (aLumiere(c)) o.l = reglesSouris("l", c.lum);
  if (aCurseur(c)) { o.c = {}; ["f", "q", "k"].forEach(q => { const v = reglesSouris(q, c.cur[q]); if (v) o.c[q] = v; }); }
  return o;
}
/* La place d'une lumière : devant ce que l'objet contient, qu'elle n'éclaire que lui ; ou derrière, devant son fond (voir cssDecor). Sur une image du site, qui ne
   peut rien contenir, le moteur pose le calque à côté d'elle, par-dessus. */
const cssLum = (s, c, ouverte) => (s === "body" ? `body[data-mepu="i"]{isolation:isolate}` : ouverte ? "" : `${s}[data-mepu]{isolation:isolate!important}`) + `${s}>mep-lum{z-index:${c.lum.der ? (ouverte ? 0 : -9997) : ouverte ? 39 : 9001}${I}}`;
const CSS_SOURIS = "mep-lum,mep-cur{display:block!important;position:absolute!important;inset:0!important;width:auto!important;height:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0;border:0!important;transform:none;pointer-events:none!important;overflow:hidden!important;border-radius:inherit;animation:none!important;transition:none!important;contain:style}"
  + "body>mep-lum{position:fixed!important}html>mep-cur{position:fixed!important;z-index:2147483000!important;border-radius:0}mep-lum>canvas,mep-cur>canvas{position:absolute!important;left:0!important;top:0!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;display:block!important;opacity:1!important;filter:none!important;animation:none!important;transition:none!important}"
  + "mep-lum>canvas{width:100%!important;height:100%!important}html.mep-sans-fleche,html.mep-sans-fleche :not(input,textarea,select,iframe){cursor:none!important}";

/* ---------- le volet de droite ---------- */
const lumVa = (e, G) => !!e && (e.tagName === "MEP-A" ? !/^(texte|ligne|separateur)$/.test(G) : /^(IMG|VIDEO)$/.test(e.tagName) || decorVa(e, G)), gesteVa = (e, G) => !!e && !/^(page|section|separateur|sepsite|ligne)$/.test(G), SOU_FAM = { m: FAMILLES_GESTES, l: FAMILLES_LUMIERES };
const souFam = {};                     // la famille que montre chaque choix
const souImage = id => { const v = VIGNETTES["sou-" + id]; return v ? `<img src="${esc(new URL(`vignettes/sou-${id}.webp${v[2] ? "?v=" + v[2] : ""}`, location.href).href)}" alt="" loading="lazy" decoding="async" draggable="false">` : ""; };
function choixSouris(q, pris) {        // les petites images d'une sorte d'effet
  const C = CATALOGUE_SOURIS[q], F = SOU_FAM[q], f = F && (F.some(x => x[0] === souFam[q]) ? souFam[q] : pris ? C[pris][1] : F[0][0]);
  return (F ? `<div class="dec-fams">${F.map(x => `<button data-act="souFamille" data-q="${q}" data-v="${x[0]}"${x[0] === f ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div>` : "")
    + `<div class="dec-grille">${Object.keys(C).filter(k => !F || C[k][1] === f).map(k => `<button data-act="souChoisit" data-q="${q}" data-v="${k}" data-sou="${q}-${k}"${k === pris ? ' class="on"' : ""} title="${esc(C[k][0])}"><i>${souImage(q + "-" + k)}</i><span>${esc(C[k][0])}</span></button>`).join("")}</div>`;
}
const teteSouris = (q, t, mot) => `<div class="dec-tete"><i data-sou="${q}-${t}">${souImage(q + "-" + t)}</i><div><b>${esc(CATALOGUE_SOURIS[q][t][0])}</b><small>${esc(mot)}</small></div></div>`;
const coulSouris = (noms, k) => noms.length ? sous(noms.length > 1 ? "Couleurs" : "Couleur") + noms.map((n, i) => couleur(n, `${k}.cs.${i}`)).join("") : "";
const pcS = (nom, k, max, aide, min) => num(nom, k, { min: min == null ? 10 : min, max: max || 300, pas: 5, u: "%", ph: 100, aide: aide || "" });
const MELANGES_SOURIS = [["normal", "Normal"], ["screen", "Écran (éclaircit)"], ["multiply", "Produit (fonce)"], ["overlay", "Incrustation"], ["soft-light", "Lumière douce"], ["hard-light", "Lumière crue"], ["color-dodge", "Lumière brûlée"], ["difference", "Différence"], ["exclusion", "Exclusion"], ["hue", "Teinte"], ["color", "Couleur"], ["luminosity", "Luminosité"]];
function groupeGestes(c) {
  const x = (c.an || {}).m, D = x && GESTES_SOURIS[x.t], intro = `<p class="petit">L'objet répond à la souris, puis retrouve sa place. Ça s'ajoute à son apparition, à sa boucle et à ses réglages de survol.</p>`;
  if (!D) return intro + choixSouris("m", "");
  const L = D[2].split(" "), k = q => "c.an.m." + q, M = MepSouris.gestes[x.t];
  return teteSouris("m", x.t, FAMILLES_GESTES.find(f => f[0] === D[1])[1]) + `<div class="outils">${bouton("souVoir", "▶ Voir")}${bouton("souRetire", "Retirer", ' data-q="m"')}</div><p class="petit">Il ne bouge pas pendant qu'on édite : « Voir » passe une souris dessus, le mode « Naviguer » le montre comme sur le site.</p>`
    + (L.includes("f") ? pcS("Force", k("f"), 300) : "") + (L.includes("s") ? pcS("Souplesse", k("s"), 400, "Plus c'est haut, plus il est mou et lent à revenir") : "") + (L.includes("ray") ? num("Portée", k("ray"), { min: 0, max: 800, pas: 10, u: "px", ph: M.ray == null ? 160 : M.ray, aide: "Jusqu'où, autour de lui, il sent la souris" }) : "")
    + (L.includes("a") ? num("Tourné de", k("a"), { min: -180, max: 180, pas: 5, u: "°", ph: 0, aide: "Le côté qui regarde la souris. 0 : son côté droit" }) : "") + (L.includes("c") ? couleur("Couleur de l'ombre", k("cs.0")) : "") + (L.includes("inv") ? coche(k("inv"), "Dans l'autre sens") : "") + repli("gestes", "Changer de geste", choixSouris("m", x.t), false);
}
function groupeLumSouris(c, corps) {
  const x = c.lum, D = x && LUMIERES_SOURIS[x.t];
  if (!D) return `<p class="petit">Une lumière, un autre aspect de l'image ou une matière suivent la souris, seulement ${corps ? "dans la fenêtre du navigateur" : "à l'intérieur d'ici"}.</p>${choixSouris("l", "")}`;
  const L = D[4].split(" "), k = q => "c.lum." + q, M = MepSouris.lumieres[x.t], rep = M.rep || "part", R = { part: "L'effet s'en va", reste: "Il attend où elle était", promene: "Il se promène tout seul" };
  return teteSouris("l", x.t, FAMILLES_LUMIERES.find(f => f[0] === D[1])[1]) + `<div class="outils">${bouton("souVoir", "▶ Voir")}${bouton("souRetire", "Retirer", ' data-q="l"')}</div>${M.couvre ? `<p class="petit">Il cacherait ce qu'on règle : il ne se montre donc pas pendant qu'on édite.</p>` : ""}`
    + (L.includes("k") ? pcS("Taille", k("k"), 500) : "") + (L.includes("f") ? pcS("Force", k("f"), 200, "", 0) : "") + (L.includes("b") ? num("Flou du bord", k("b"), { min: 0, max: 100, pas: 5, u: "%", ph: Math.round((M.b == null ? 0.6 : M.b) * 100) }) : "") + (L.includes("s") ? pcS("Retard sur la souris", k("s"), 500, "Plus c'est haut, plus il traîne derrière elle") : "")
    + (L.includes("rev") ? num("Se recouvre", k("rev"), { min: 0, max: 600, pas: 10, u: "%", ph: 100, aide: "Plus c'est haut, plus c'est lent. 0 : ce qui est gratté reste découvert" }) : "") + coulSouris(D[3], "c.lum")
    + sous("Autrement") + choix("Sans la souris", k("rep"), [["", R[rep]]].concat(Object.keys(R).filter(q => q !== rep).map(q => [q, R[q]]))) + `<p class="petit">Sur un téléphone, il n'y a pas de souris : c'est aussi ce qu'on y voit, tant qu'un doigt ne touche pas l'endroit.</p>`
    + (D[1] === "image" && !/^(teinte|trame)$/.test(x.t) ? "" : choix("Mélange", k("mel"), [["", "Celui de l'effet"]].concat(MELANGES_SOURIS))) + (L.includes("der") && !/^(IMG|VIDEO)$/.test((trouve(sel) || {}).tagName) ? coche(k("der"), corps ? "Derrière ce que la page contient" : "Derrière le contenu") : "") + repli("lumsouris", "Changer de lumière", choixSouris("l", x.t), false);
}
function partCurseur(q, c) {           // une des trois parts du curseur
  const x = (c.cur || {})[q], [titre, C] = PARTS_CUR[q], D = x && C[x.t], k = y => `c.cur.${q}.${y}`; if (!D) return sous(titre) + repli("cur" + q, "Choisir…", choixSouris(q, ""), false);
  let h = sous(titre) + teteSouris(q, x.t, titre) + `<div class="outils">${bouton("souRetire", "Retirer", ` data-q="${q}"`)}</div>`;
  if (/x/.test(D[3])) h += champ("Le mot", k("x"), D[5]);
  if (q === "f") {
    const M = MepSouris.formes[x.t]; h += pcS("Taille", k("k"), 400) + pcS("Retard sur la souris", k("s"), 500, M.s ? "0 : elle y est collée" : "Au-delà de 100, elle traîne derrière la souris", 0);
    h += choix("Sur un lien", k("li"), [["", "Elle grandit"]].concat(M.cadre ? [["entoure", "Elle entoure le lien"]] : [], [["mot", "Un mot paraît à côté"], ["rien", "Rien ne change"]]), true) + (x.li === "mot" ? champ("Ce mot", k("mot"), "Voir") : "");
    h += cocheAct("souNat", x.nat != null ? !!x.nat : !!M.nat, "Garder aussi la flèche ordinaire") + choix("Mélange", k("mel"), [["", M.mel ? "Celui de l'effet" : "Normal"]].concat(MELANGES_SOURIS.filter(m => M.mel || m[0] !== "normal")));
  } else h += (/n/.test(D[3]) ? pcS("Quantité", k("n"), 400) : "") + (/k/.test(D[3]) ? pcS("Taille", k("k"), 400) : "") + (/d/.test(D[3]) ? pcS("Durée", k("d"), 400) : "");
  return h + (D[2].length ? D[2].map((n, i) => couleur(n, k("cs." + i))).join("") : "") + repli("cur" + q, "Changer…", choixSouris(q, x.t), false);
}
const groupeCurseur = (c, corps) => `<p class="petit">${corps ? "Ce qui suit la souris sur toute la page, ce qu'elle laisse derrière elle, ce que fait un clic. Des curseurs tout faits sont dans « Ajouter », famille « Souris et lumière »." : "Le curseur change seulement au-dessus d'ici, à la place de celui de la page."} Sur un téléphone, seuls la traînée et le clic se voient.</p>${aCurseur(c) ? `<div class="outils">${bouton("souVoir", "▶ Voir")}${bouton("souRetire", "Retirer tout", ' data-q="c"')}</div>` : ""}${["f", "q", "k"].map(q => partCurseur(q, c)).join("")}`;
function groupesSouris(c, corps, S) {
  const tous = (sels.length ? sels : [sel]).map(s => { const x = s && trouve(s); return [x, x && genre(x, ajoutDe(s))]; }), fen = S && S.fen;
  const curseur = fen ? "" : groupe("cursouris", corps ? "Curseur de la page" : "Curseur au-dessus d'ici", (corps ? porteeRang("body", "souris") : "") + groupeCurseur(c, corps), aCurseur(c));
  return (corps ? curseur : "") + (!corps && !fen && tous.every(([x, g]) => gesteVa(x, g) && !estSection(selecteur(x))) ? groupe("gestes", "Avec la souris", groupeGestes(c), aGeste(c.an)) : "") + (tous.every(([x, g]) => lumVa(x, g)) ? groupe("lumsouris", "Lumière sous la souris", groupeLumSouris(c, corps), aLumiere(c)) : "") + (corps ? "" : curseur);
}
const sousSouris = (c, q, creer) => {  // l'endroit où se range une sorte d'effet : [son contenant, sa clé]
  if (q === "m") return [creer ? c.an = c.an || {} : c.an || {}, "m"]; if (q === "l") return [c, "lum"]; if (q === "c") return [c, "cur"]; return [creer ? c.cur = c.cur || {} : c.cur || {}, q];
};
function retireSouris(c, q) { const [o, k] = sousSouris(c, q); delete o[k]; if (c.an && !plein(c.an)) delete c.an; if (c.cur && !Object.keys(c.cur).length) delete c.cur; }
function poseSouris(c, q, d) {         // d : { t, et ce qu'il change } ; les réglages qui gardent leur sens restent quand on change d'effet
  const [o, k] = sousSouris(c, q, true), a = o[k] || {}, garde = {}, D = CATALOGUE_SOURIS[q][d.t]; (q === "m" ? ["f", "s"] : q === "l" ? ["k", "s"] : ["k"]).forEach(x => { if (plein(a[x])) garde[x] = a[x]; });
  o[k] = Object.assign(garde, copie(d)); const B = couleursSouris(q, d.t); if (B.length && d.cs) o[k].cs = couleursPret(B.map((x, i) => d.cs[i] || x)); return D;
}
/* « Voir » : une souris imaginaire passe sur l'objet choisi (ou dans toute la page), et les effets lui répondent. */
function voirSouris(s, qui, fort) {
  if (!doc || enTexte) return; const e = qui || (Pareils.la() ? Pareils.tous(sel).find(x => { const r = x.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < win.innerHeight; }) : sel && trouve(sel)); if (!e || MepSouris.joue(doc, e === doc.body ? null : e, s || 7)) return;
  if ((fort || !souFam.dit) && win.matchMedia("(prefers-reduced-motion: reduce)").matches) { souFam.dit = true; dit("Cet ordinateur demande « moins de mouvement » : cet effet ne joue pas ici, il jouera chez les visiteurs qui ne l'ont pas demandé", 7000); }
}
const chaqueSouris = fn => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true); if (it) fn(it.c, s); }); rendu(); valide(); peint(); };
const FAITS_SOURIS = {
  souFamille: ev => { const d = ev.currentTarget.dataset; souFam[d.q] = d.v; const y = panneau.scrollTop; peint(); panneau.scrollTop = y; },
  souChoisit: ev => { const { q, v } = ev.currentTarget.dataset; if (SOU_FAM[q]) souFam[q] = CATALOGUE_SOURIS[q][v][1]; chaqueSouris(c => poseSouris(c, q, { t: v })); voirSouris(6); },
  souRetire: ev => { const q = ev.currentTarget.dataset.q; MepSouris.arrete(doc); chaqueSouris(c => retireSouris(c, q)); },
  souNat: ev => { const oui = ev.currentTarget.checked; chaqueSouris(c => { const f = (c.cur || {}).f; if (!f) return; if (oui === !!MepSouris.formes[f.t].nat) delete f.nat; else f.nat = oui ? 1 : 0; }); voirSouris(5); },
  souVoir: () => voirSouris(9, null, true),
};
["change", "input"].forEach(n => panneau.addEventListener(n, ev => { const d = ev.target && ev.target.dataset; if (d && /^c\.(an\.m|lum|cur)\./.test(d.k || d.alpha || "")) { clearTimeout(souFam.h); souFam.h = setTimeout(() => voirSouris(5), 60); } }));      // un réglage changé : on voit tout de suite ce que ça donne

/* ---------- les petites images jouent quand la souris passe dessus, dans le volet et dans le catalogue ---------- */
const MiniSouris = (() => {
  let J = null;
  /* La scène d'une sorte d'effet : sa largeur (px, réduite à celle de l'image), le chemin de la souris (voir simule, anime-souris.js), les réglages un peu forcés pour qu'on
     comprenne en petit ; puis, pour quelques effets, ce qui leur va mieux. */
  const SCENES = { m: { l: 330, ax: 0.3, ay: 0.22, pas: 1.9, v: { f: 160 } }, l: { l: 360, v: { k: 62 } }, f: { l: 170, ax: 0.2, ay: 0.1, a0: 1.98 }, q: { l: 250 }, k: { l: 190, ax: 0.1, ay: 0.08 }, r: { l: 250, a0: 0.84, ay: 0.14 } };
  const MIEUX = { "m-penche": { v: { f: 230 } }, "m-horizon": { v: { f: 260 } }, "m-coin": { v: { f: 220 } }, "m-gelee": { v: { f: 260 } }, "m-ombre": { fond: "#e6defc", v: { f: 170 } }, "m-ecrase": { a0: 1.28, v: { f: 150 } }, "m-loupe": { objet: "photo", v: {} }, "m-pupille": { objet: "oeil", v: { f: 150 } }, "m-regard": { objet: "fleche", v: {} }, "m-vent": { v: { f: 260 } }, "m-saute": { v: { f: 130 } },
    "l-bord": { ax: 0.47, ay: 0.44, v: { k: 90, f: 160 } }, "l-reflet": { v: { f: 130 } }, "f-rondmot": { l: 200 }, "f-etiquette": { l: 220 }, "f-ballon": { l: 210, ay: -0.18 }, "f-grue": { l: 200 }, "q-motsuit": { l: 270 }, "q-echos": { l: 200 }, "q-chenille": { l: 190 }, "q-feu": { l: 190, ay: -0.1 }, "q-corde": { l: 210 }, "q-volee": { l: 260 }, "q-eclair": { l: 200 }, "k-confettis": { l: 230 }, "k-artifice": { l: 230 }, "k-glitch": { l: 260 }, "k-verre": { l: 230 }, "k-anneaux": { l: 160 }, "r-halo": { l: 360 }, "r-poursuite": { l: 360 }, "r-lampe": { l: 360 }, "r-bd": { l: 240 }, "r-discret": { l: 130 }, "r-sobre": { l: 120 }, "r-polar": { l: 160 }, "m-fuit": { v: { f: 90 } }, "r-glitch": { l: 300 }, "r-fantome": { l: 210 } };
  const svg = (v, d, plus) => `<svg viewBox="0 0 ${v}"${plus || ""}>${d}</svg>`, PHOTO = svg("360 240", `<defs><linearGradient id="souc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1a66"/><stop offset=".55" stop-color="#e0557a"/><stop offset="1" stop-color="#ffb45e"/></linearGradient></defs><path fill="url(#souc)" d="M0 0H360V240H0Z"/><circle cx="262" cy="150" r="34" fill="#ffe7b0"/><path d="M0 196 70 150 132 190 214 138 300 186 360 160V240H0Z" fill="#4a2470"/><path d="M0 226 90 198 190 220 360 200V240H0Z" fill="#1c0f33"/><path d="M84 198V96L150 64 216 96V204Z" fill="#c8232c"/><path d="M106 199V86L128 75V201ZM150 202V64L172 75V203ZM194 204V86L216 96V204Z" fill="#f6e7c8"/><path d="M78 98 150 60 222 98 212 108 150 74 88 108Z" fill="#ffd23f"/><path d="M150 62V36l26 9-26 9" fill="#ffd23f" stroke="#ffd23f" stroke-width="2"/>`, ' preserveAspectRatio="xMidYMid slice"');
  const OBJETS = { papier: svg("150 110", '<path d="M0 6 88 0 62 58Z" fill="#b6a6ff"/><path d="M88 0 150 10 62 58Z" fill="#9781ff"/><path d="M150 10 144 110 62 58Z" fill="#6a4fd0"/><path d="M144 110 4 104 62 58Z" fill="#4a2fa0"/><path d="M4 104 0 6 62 58Z" fill="#8068e8"/>', ' preserveAspectRatio="none"'),
    photo: PHOTO, oeil: svg("150 110", '<circle cx="75" cy="55" r="25" fill="#9781ff"/><circle cx="75" cy="55" r="12" fill="#16131f"/><circle cx="83" cy="46" r="5" fill="#fff"/>'), fleche: svg("150 110", '<path d="M0 34 86 38 84 8 150 55 84 102 86 72 0 76 14 55Z" fill="#9781ff"/><path d="M0 34 86 38 150 55 14 55Z" fill="#b6a6ff"/>') };
  const fond = q => q === "oeil" ? '<div class="sou-blanc"></div>' : "";
  /* Une petite scène dans la boîte b : ce qu'il faut pour voir l'effet. o : { q sa sorte (m l f q k, r : un curseur entier), v ses réglages } */
  function scene(b, o) {
    const S = Object.assign({}, SCENES[o.q], MIEUX[o.q + "-" + o.t]), plus = (MIEUX[o.q + "-" + o.t] || {}).v || SCENES[o.q].v || {}, L = S.l;
    const d = b.ownerDocument, h = Math.round(L * b.clientHeight / (b.clientWidth || 1)) || L * 2 / 3, z = b.clientWidth / L, x = d.createElement("div"), q = o.q, V = {}; x.className = "sou-scene"; x.style.cssText = `width:${L}px;height:${h}px;transform:scale(${z});${S.fond ? "background:" + S.fond : ""}`;
    const neutre = (q, v) => Object.assign({}, v, { cs: couleursSouris(q, v.t).map((c, i) => couleurPret((v.cs || [])[i] || c, true)) });
    x.innerHTML = q === "m" ? `${fond(S.objet)}<div class="sou-objet">${OBJETS[S.objet || "papier"]}</div>` : q === "l" || o.v.lum ? `<div class="sou-photo">${PHOTO}</div>` : "";
    b.appendChild(x);
    if (q === "m") V.m = Object.assign({}, plus, o.v); else if (q === "l") V.l = Object.assign({}, plus, neutre("l", o.v));
    else if (q === "r") { if (o.v.cur) { V.c = {}; ["f", "q", "k"].forEach(p => { if (o.v.cur[p]) V.c[p] = neutre(p, o.v.cur[p]); }); } if (o.v.lum) V.l = Object.assign({}, neutre("l", o.v.lum), { k: 55, der: 0 }); }
    else V.c = { [q]: Object.assign({}, plus, neutre(q, o.v)) };
    ["f", "q", "k"].forEach(p => { const v = V.c && V.c[p], D = v && PARTS_CUR[p][1][v.t]; if (D && /x/.test(D[3])) v.x = v.x || D[5]; });
    const y = MepSouris.maquette(x, V, z, { cible: q === "m" ? x.lastChild : null, a0: S.a0, pas: S.pas, ax: S.ax, ay: S.ay, fl: L / 250 }); return { y, x };
  }
  const arrete = () => { if (!J) return; const j = J; J = null; clearTimeout(j.a); j.w.cancelAnimationFrame(j.h); if (j.S) { j.S.y.arrete(); j.S.x.remove(); } };
  function lance(i, o) {
    if (J && J.i === i) return; arrete(); const w = i.ownerDocument.defaultView; if (!i.clientWidth || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return; const j = J = { i, w, h: 0, a: 0, S: null };
    j.a = setTimeout(() => { try { j.S = scene(i, o); } catch (e) { console.warn(e); return; } j.S.y.avance(0.7); let av = 0; const va = t => { if (J !== j) return; if (!i.isConnected) { arrete(); return; } j.S.y.avance(av ? Math.min(0.05, (t - av) / 1000) : 0.016); av = t; j.h = w.requestAnimationFrame(va); }; j.h = w.requestAnimationFrame(va); }, 130);
  }
  const de = b => { const k = b.dataset.sou || (b.dataset.n || "").replace(/^mod:sou-/, ""), q = k[0], t = k.slice(2), R = q === "r" && RECETTES_SOURIS.find(x => x[0] === t); return R ? { q, t, v: R[2] } : CATALOGUE_SOURIS[q] && CATALOGUE_SOURIS[q][t] ? { q, t, v: { t } } : null; };
  const suit = d => d.addEventListener("pointerover", ev => { const b = ev.target.closest && ev.target.closest("[data-sou],[data-n^='mod:sou-']"), o = b && de(b), i = o && (b.tagName === "I" ? b : b.querySelector("i")); if (i) lance(i, o); else if (!(J && J.i.contains(ev.target))) arrete(); });
  suit(document);
  return { scene, arrete, suit, de };
})();

/* ---------- le catalogue ---------- */
function poseGestePret(v) {
  const l = (sels.length ? sels : [sel]).filter(s => { const e = s && trouve(s); return e && gesteVa(e, genre(e, ajoutDe(s))) && !fenDe(s); }); if (!l.length) { dit("Choisir d'abord un objet de la page : c'est lui qui répondra à la souris.", 6000); return; }
  l.forEach(s => { const it = itemDe(s, true); if (it) { if (v) poseSouris(it.c, "m", v); else retireSouris(it.c, "m"); } }); ouvreSouris(l[0], v);
}
function poseLumPrete(v) {             // ce qui est choisi, s'il peut porter une lumière ; sinon la section où il est, ou celle qu'on regarde
  const c = (sels.length ? sels : [sel]).filter(s => { const e = s && trouve(s); return e && lumVa(e, genre(e, ajoutDe(s))); }), l = c.length ? c : ciblesDecor();
  l.forEach(s => { const it = itemDe(s, true); if (it) { if (v) poseSouris(it.c, "l", v); else retireSouris(it.c, "l"); } }); if (l.length) ouvreSouris(l[0], v);
}
function poseCurseurPret(fn, oui) { const it = itemDe("body", true); if (!it) return; fn(it.c); ouvreSouris("body", oui); }
function ouvreSouris(s, joue) {        // l'effet se voit aussitôt, et ses réglages s'ouvrent
  if (enApercu || !joue) return;
  setTimeout(() => { const e = s === "body" ? doc.body : trouve(s); if (!e) return; rubVoulue = "anim"; if (!sels.includes(s)) choisit(e, false, true); else { signature = ""; peint(); } voirSouris(9, e); }, 60);
}
(() => {
  const st = document.createElement("style"); st.id = "css-anime-souris";
  st.textContent = CSS_SOURIS + ".sou-scene{position:absolute!important;left:0;top:0;transform-origin:0 0;overflow:hidden;background:#0b0a10;pointer-events:none}.sou-scene>mep-cur{z-index:3}.sou-objet{position:absolute;left:calc(50% - 75px);top:calc(50% - 55px);width:150px;height:110px}.sou-blanc{position:absolute;left:calc(50% - 72px);top:calc(50% - 58px);width:144px;height:116px;background:#fff;border-radius:50%/58%}.sou-objet svg,.sou-photo svg{display:block;width:100%;height:100%}.sou-photo{position:absolute;inset:0}.dec-grille i>.sou-scene,.dec-tete i>.sou-scene{display:block}";
  document.head.appendChild(st);
  const demo = qui => () => { const s = qui(); voirSouris(60, s === "body" ? doc.body : s && trouve(s)); return () => MepSouris.arrete(doc); }, mini = `<i class="pf" style="width:52px;height:34px"></i>`, sans = `<i class="pf" style="width:52px;height:34px;background:none;border:2px dashed #9781ff"></i>`;
  const page = () => "body", choisi = () => (sels.length ? sels : [sel]).find(s => s && trouve(s)), lumiere = () => { const s = choisi(), e = s && trouve(s); return e && lumVa(e, genre(e, ajoutDe(s))) ? s : ciblesDecor()[0]; };
  const cases = (q, qui, pose, mots) => Object.keys(CATALOGUE_SOURIS[q]).map(t => { const D = CATALOGUE_SOURIS[q][t]; return { id: `sou-${q}-${t}`, nom: D[0], mots: "souris curseur " + mots + " " + D[q === "m" ? 3 : q === "l" ? 5 : 4], mini, demo: demo(qui), fait: () => ({ sorte: "geste", fais: () => pose({ t }) }) }; });
  const rien = (id, nom, pose) => [{ id, nom, mots: "souris retirer enlever aucun", mini: sans, fait: () => ({ sorte: "geste", fais: pose }) }], F = "Souris et lumière";
  ajouteModeles(F, RECETTES_SOURIS.map(([id, nom, v, mots]) => ({ id: "sou-r-" + id, nom, mots: "souris curseur page " + mots, mini, demo: demo(page), fait: () => ({ sorte: "geste", fais: () => poseCurseurPret(c => { if (v.cur) c.cur = Object.fromEntries(Object.entries(v.cur).map(([q, x]) => [q, Object.assign(copie(x), x.cs ? { cs: couleursPret(x.cs) } : {})])); if (v.lum) poseSouris(c, "l", v.lum); }, true) }) }))
    .concat(rien("sou-aucun", "Souris ordinaire", () => poseCurseurPret(c => { retireSouris(c, "c"); retireSouris(c, "l"); }))), "Curseurs tout faits, pour la page");
  ajouteModeles(F, cases("m", choisi, poseGestePret, "objet bouge").concat(rien("sou-m-aucun", "Sans geste", () => poseGestePret(null))), "L'objet choisi répond");
  ajouteModeles(F, cases("l", lumiere, poseLumPrete, "lumière effet").concat(rien("sou-l-aucun", "Sans lumière", () => poseLumPrete(null))), "Une lumière la suit");
  ajouteModeles(F, cases("f", page, v => poseCurseurPret(c => poseSouris(c, "f", v), true), "forme pointeur"), "Ce qui suit la souris");
  ajouteModeles(F, cases("q", page, v => poseCurseurPret(c => poseSouris(c, "q", v), true), "traînée trace"), "Sa traînée");
  ajouteModeles(F, cases("k", page, v => poseCurseurPret(c => poseSouris(c, "k", v), true), "clic éclat"), "Au clic");
})();
