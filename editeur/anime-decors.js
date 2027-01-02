/* Origami Atelier : les décors animés, dans l'appli : leurs noms, leur groupe de réglages (rubrique « Fond »), leurs familles dans « Ajouter ».
   Un décor se note dans l'allure de son objet : c.dec = { t, v, n, k, e, h, a, cs: [couleurs], g, x, sac, sk, sd, df, fixe, dev, op, mel, bo, bf, cache }
     t le décor · v vitesse, n nombre, k taille, e épaisseur, h tremblement (%, 100 : comme il est dessiné) · a direction (degrés) · g le tirage · x un mot
     sac images par seconde · sk la souris (%) · sd ce que fait le défilement (avance, seul, loin), df sa force · fixe tenu à l'écran · dev devant le contenu · lis combien il s'efface sous les textes (%)
     qd quand il bouge (survol, une, chaque, clic ; rien : toujours) · pour un dessin : st son style, co sa coiffe, mi en miroir, ss sans la ligne du sol
     op opacité (%) · mel mélange avec le dessous · bo les bords qui s'estompent, bf sur quelle part (%) · cache gardé sans se montrer
   decorCompile et cssDecor, appelées par moteur.js, en font ce que lit le site (out.decors et du CSS) : anime-decor.js le joue, anime-scenes.js le dessine. */
"use strict";
const FAMILLES_DECORS = [["ciel", "Ciel et lumière"], ["cirque", "Cirque"], ["papier", "Papier"], ["trait", "Traits"], ["matiere", "Matières"], ["illusion", "Illusions"], ["ecran", "Écrans"], ["nature", "Nature"]];
const FAMILLES_DESSINS = [["perso", "Personnages"], ["pli", "Papier plié"], ["objet", "Objets"], ["signe", "Signes"]];      // des dessins animés, posés comme des objets (anime-dessins.js)
const estDessin = t => !!(DECORS[t] && DECORS[t][2].dessin), famillesDecor = t => estDessin(t) ? FAMILLES_DESSINS.concat(FAMILLES_DECORS) : FAMILLES_DECORS.concat(FAMILLES_DESSINS);
/* [nom, famille, réglages de départ (cs : ses couleurs, « @c3 » : celle du thème), ce que veulent dire ses réglages (seuls ceux qui sont là se montrent ;
   une liste : un choix au lieu d'un curseur ; c : ses couleurs ; m : ce que fait la souris), mots pour le trouver] */
const DECORS = {
  etoiles: ["Nuit étoilée", "ciel", { cs: ["#ffffff", "@c3"] }, { n: "Nombre d'étoiles", k: "Taille", a: "Dérive vers", c: ["Étoiles", "Quelques autres"], m: "Elles brillent plus près de la souris." }, "nuit ciel espace galaxie"],
  constellation: ["Constellation", "ciel", { cs: ["@c3", "@c5", "@c2"] }, { n: "Nombre de points", k: "Portée des fils", e: "Épaisseur", c: ["Points", "Autres points", "Fils"], m: "Les points proches de la souris s'y relient." }, "points fils réseau étoiles lignes"],
  poussiere: ["Poussière de lumière", "ciel", { cs: ["#ffe4b8", "#fff6e0"] }, { n: "Poussières", k: "Largeur du rayon", e: "Taille des poussières", a: [["", "Depuis la gauche"], ["180", "Depuis la droite"]], c: ["Rayon", "Poussières"], m: "Le rayon se tourne vers la souris." }, "rayon soleil grenier théâtre projecteur"],
  lucioles: ["Lucioles", "ciel", { cs: ["#d9ff7a", "#ffd76a", "#ffffff"] }, { n: "Nombre", k: "Taille", c: ["Lucioles", "Autres lucioles", "Cœur"], m: "Elles s'approchent de la souris." }, "nuit été insectes lumière"],
  rayons: ["Soleil de papier", "ciel", { cs: ["@c3", "@c4", "@c2"], lis: 60 }, { n: "Rayons", k: "Taille du soleil", h: "Main qui tremble", a: "Tourné de", c: ["Rayons", "Entre les rayons", "Soleil"], m: "Le soleil suit la souris." }, "rayons soleil éclat affiche"],
  halos: ["Halos", "ciel", { cs: ["@c3", "@c5", "@c4", "@c3"] }, { n: "Nombre", k: "Taille", c: ["Halo 1", "Halo 2", "Halo 3", "Halo 4"], m: "Un halo sur trois suit la souris." }, "flou dégradé lumière doux bulles"],
  projecteurs: ["Projecteurs", "ciel", { cs: ["@c3", "@c5", "#ffffff"] }, { n: "Nombre", k: "Largeur", c: ["Lumière 1", "Lumière 2", "Lumière 3"], m: "Ils se tournent vers la souris." }, "scène spectacle théâtre lumière poursuite"],
  aurore: ["Aurore boréale", "ciel", { cs: ["#4dffb0", "@c3", "@c5"] }, { n: "Voiles", k: "Largeur", e: "Clarté", c: ["Au pied", "Au sommet", "Voiles du fond"], m: "La souris les écarte." }, "nord ciel polaire voile"],
  artifices: ["Feux d'artifice", "ciel", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", e: "Épaisseur", c: ["Gerbe 1", "Gerbe 2", "Gerbe 3", "Gerbe 4"], m: "Un clic en lance un." }, "fête nouvel an explosion 14 juillet"],

  chapiteau: ["Sous le chapiteau", "cirque", { cs: ["@c3", "@c4", "@c2"], lis: 60 }, { n: "Bandes", k: "Anneau du haut", h: "Toile qui ondule", a: "Tourné de", c: ["Bandes", "Autres bandes", "Anneau"], m: "On lève les yeux vers la souris." }, "tente toile bandes cirque plafond"],
  lambrequin: ["Lambrequin", "cirque", { cs: ["@c3", "@c4", "@c2"] }, { k: "Taille", e: "Galon", h: "Souffle", a: [["", "En haut"], ["180", "En bas"]], c: ["Festons", "Autres festons", "Galon"], m: "Elle souffle dans la toile." }, "festons auvent marquise bord rideau"],
  ampoules: ["Guirlande d'ampoules", "cirque", { cs: ["#ffd88a", "#ffb45e", "#fff1d0", "#7a6248"] }, { n: "Guirlandes", k: "Taille", e: "Épaisseur du fil", h: "Balancement", c: ["Ampoules 1", "Ampoules 2", "Ampoules 3", "Fil"], m: "En passant vite, elle les fait balancer." }, "guinguette bal lumières fête"],
  fanions: ["Fanions", "cirque", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Guirlandes", k: "Taille", e: "Épaisseur du fil", h: "Vent", c: ["Fanions 1", "Fanions 2", "Fanions 3", "Fil et fanions 4"], m: "En passant vite, elle les fait balancer." }, "kermesse fête drapeaux guirlande"],
  jonglage: ["Jonglage", "cirque", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Jongleurs", k: "Taille", c: ["Balles 1", "Balles 2", "Balles 3", "Balles 4"], m: "Les balles montent plus haut." }, "balles jongleur"],
  confettis: ["Confettis", "cirque", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", a: "Vent vers", c: ["Confettis 1", "Confettis 2", "Confettis 3", "Confettis 4"], m: "Elle les soulève." }, "fête serpentins papier"],
  trapezes: ["Trapézistes", "cirque", { cs: ["@c2", "@c3", "@c5"] }, { n: "Trapèzes", k: "Taille", e: "Épaisseur", c: ["Cordes", "Artistes 1", "Artistes 2"], m: "Elle les pousse." }, "trapèze voltige acrobate balançoire"],
  funambule: ["Funambule", "cirque", { cs: ["@c2", "@c3", "@c2"] }, { k: "Taille", e: "Épaisseur", h: "Main qui tremble", c: ["Corps", "Costume et balancier", "Fil"], m: "Elle fait bouger le fil." }, "fil équilibre acrobate"],
  cerceaux: ["Cerceaux", "cirque", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", e: "Épaisseur", h: "Main qui tremble", c: ["Cerceaux 1", "Cerceaux 2", "Rayures", "Piste"], m: "Ils rebondissent." }, "hula hoop roue piste"],
  tissus: ["Tissus aériens", "cirque", { cs: ["@c3", "@c5", "@c4", "@c3"] }, { n: "Nombre", k: "Largeur", h: "Torsion", c: ["Tissu 1", "Tissu 2", "Tissu 3", "Tissu 4"], m: "Elle les écarte." }, "drapés soie voltige rubans"],
  public: ["Public", "cirque", { cs: ["@c4", "@c3"] }, { n: "Spectateurs", k: "Taille", h: "Agitation", c: ["Au fond", "Devant"], m: "Il applaudit et la suit des yeux." }, "spectateurs foule salle silhouettes applaudir"],
  rideau: ["Rideau de scène", "cirque", { cs: ["#c41f35", "#3d0512", "#ff8f85", "#ffd23f"], lis: 60 }, { n: "Plis", k: "Largeur des plis", e: "Franges", h: "Mouvement", c: ["Velours", "Creux des plis", "Reflets", "Franges"], m: "Elle le fait bouger." }, "théâtre velours scène"],

  papier: ["Papier froissé", "papier", { cs: ["@c3", "@c4", "#ffffff"], lis: 60 }, { n: "Facettes", k: "Taille", e: "Relief", h: "Irrégularité", a: "Lumière depuis", c: ["Éclairé", "Dans l'ombre", "Quelques facettes"], m: "Elle creuse la feuille et l'éclaire." }, "origami facettes triangles polygones pli"],
  miura: ["Pli Miura", "papier", { cs: ["@c3", "@c4", "#ffffff"], lis: 60 }, { n: "Plis", k: "Taille", e: "Ouverture", h: "Irrégularité", a: "Tourné de", c: ["Éclairé", "Dans l'ombre", "Quelques facettes"], m: "Elle ouvre les plis." }, "origami chevrons pliage zigzag"],
  grues: ["Grues en origami", "papier", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", a: "Volent vers", c: ["Papier 1", "Papier 2", "Papier 3", "Papier 4"], m: "Elles s'écartent de la souris." }, "oiseaux grue pliage vol"],
  avions: ["Avions en papier", "papier", { cs: ["#ffffff", "@c3", "@c2", "@c5"] }, { n: "Nombre", k: "Taille", e: "Épaisseur du trait", a: "Volent vers", c: ["Papier 1", "Papier 2", "Traînée", "Papier 3"], m: "Ils font un détour." }, "avion vol pliage"],
  bateaux: ["Bateaux en papier", "papier", { cs: ["@c3", "@c4", "#ffffff"] }, { n: "Bateaux", k: "Taille", e: "Houle", a: [["", "Vers la droite"], ["180", "Vers la gauche"]], c: ["Vague du fond", "Vague de devant", "Papier et écume"], m: "Elle creuse la mer." }, "mer bateau vagues pliage"],
  moulinets: ["Moulins à vent", "papier", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", e: "Tiges", h: "Balancement", a: "Tournés de", c: ["Ailes 1", "Ailes 2", "Envers du papier", "Tiges"], m: "Elle souffle dessus." }, "moulinet vent jardin"],
  mobile: ["Mobile en origami", "papier", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", e: "Épaisseur du fil", h: "Balancement", c: ["Papier 1", "Papier 2", "Papier 3 et fils", "Papier 4"], m: "Elle les fait tourner." }, "suspendu pliages fil"],
  lampions: ["Lampions", "papier", { cs: ["#ffc46b", "#ff8f5c", "#ffe4a8", "#ff6f6f"] }, { n: "Nombre", k: "Taille", e: "Armature", c: ["Lampion 1", "Lampion 2", "Lampion 3", "Lampion 4"], m: "Ils s'écartent." }, "lanternes nuit montent lumière"],
  dechire: ["Papier déchiré", "papier", { cs: ["@c3", "@c4", "#ffffff", "@c5"], lis: 60 }, { n: "Bandes", e: "Déchirure", h: "Main qui tremble", a: "Tourné de", c: ["Papier 1", "Papier 2", "Papier 3", "Papier 4"], m: "Elle soulève les bords." }, "collage bandes déchirure"],
  decoupes: ["Papiers découpés", "papier", { cs: ["@c3", "@c5", "#ffffff", "#ffd23f"] }, { n: "Nombre", k: "Taille", h: "Main qui tremble", a: "Dérivent vers", c: ["Papier 1", "Papier 2", "Papier 3", "Papier 4"], m: "Elle les pousse." }, "matisse ciseaux collage formes algues"],

  lignes: ["Rubans de lignes", "trait", { cs: ["@c3", "@c5", "@c2"] }, { n: "Rubans", k: "Largeur", e: "Épaisseur", h: "Main qui tremble", a: "Tourné de", c: ["Ruban 1", "Au bord", "Ruban 2"], m: "Elle les écarte." }, "lignes tordues ondes courbes"],
  hachures: ["Hachures au crayon", "trait", { cs: ["@c3", "@c5", "@c2"] }, { n: "Nombre", k: "Longueur", e: "Épaisseur", h: "Main qui tremble", a: "Tournées de", c: ["Traits 1", "Traits 2", "Quelques traits"], m: "Elle les attire comme un aimant." }, "crayon traits champ vent"],
  gribouillis: ["Gribouillis", "trait", { cs: ["@c3", "@c5", "@c2"] }, { n: "Crayons", k: "Ampleur", e: "Épaisseur", h: "Main qui tremble", c: ["Crayon 1", "Crayon 2", "Crayon 3"], m: "Les crayons viennent vers elle." }, "crayon dessin griffonne"],
  courbes: ["Courbes de niveau", "trait", { cs: ["@c3", "@c5"] }, { n: "Courbes", k: "Taille", e: "Épaisseur", a: "Dérivent vers", c: ["En bas", "En haut"], m: "Une colline pousse sous elle." }, "carte relief montagne topographie"],
  fils: ["Cordes tendues", "trait", { cs: ["@c3", "@c5", "@c2"] }, { n: "Cordes", e: "Épaisseur", h: "Vibration", a: "Tournées de", c: ["Cordes 1", "Cordes 2", "Cordes 3"], m: "Elle les pince, comme une harpe." }, "harpe musique vibre lignes"],
  grille: ["Filet", "trait", { cs: ["@c3", "@c5"] }, { n: "Mailles", k: "Taille", e: "Épaisseur", h: "Torsion", a: "Tourné de", c: ["Mailles", "Une sur cinq"], m: "Elle enfonce le filet." }, "grille quadrillage élastique"],
  cercles: ["Ronds dans l'eau", "trait", { cs: ["@c3", "@c5", "@c2"] }, { n: "Nombre", k: "Taille", e: "Épaisseur", h: "Main qui tremble", c: ["Rond 1", "Rond 2", "Rond 3"], m: "Un clic en fait naître." }, "cercles ondes goutte"],
  yeux: ["Des yeux partout", "trait", { cs: ["@c3", "@c5", "#ffffff"], lis: 60 }, { n: "Nombre", k: "Taille", e: "Épaisseur", h: "Main qui tremble", c: ["Iris 1", "Iris 2", "Blanc"], m: "Ils la suivent du regard." }, "yeux regard surréaliste"],
  lettres: ["Un mot qui danse", "trait", { cs: ["@c3", "@c5", "@c2", "@c3"], lis: 60, x: "ORIGAMI" }, { k: "Taille", e: "Épaisseur du contour", h: "Danse", a: "Tourné de", x: "Le mot", c: ["Ligne 1", "Ligne 2", "Ligne 3", "Ligne 4"], m: "Elle grossit les lettres." }, "mot texte répété typographie lettres"],

  encre: ["Encre dans l'eau", "matiere", { cs: ["@c3", "@c4", "@c5"], lis: 60 }, { n: "Quantité", k: "Taille", e: "Douceur des bords", c: ["Encre 1", "Encre 2", "Encre 3"], m: "Elle la repousse." }, "fluide fumée liquide"],
  fumee: ["Fumée", "matiere", { cs: ["@c3", "@c4"] }, { n: "Quantité", k: "Taille", e: "Épaisseur", a: "Va vers", c: ["Claire", "Sombre"], m: "Elle la dissipe." }, "brouillard brume vapeur nuage"],
  marbre: ["Papier marbré", "matiere", { cs: ["@c3", "@c4", "#ffffff", "@c5"], lis: 60 }, { n: "Veines", k: "Taille", h: "Torsion", c: ["Couleur 1", "Couleur 2", "Couleur 3", "Couleur 4"], m: "Elle tire la matière." }, "marbrure psychédélique cuve ebru"],
  degrade: ["Dégradé vivant", "matiere", { cs: ["@c4", "@c3", "@c5", "@c1"], lis: 60 }, { k: "Taille", e: "Grain", c: ["Couleur 1", "Couleur 2", "Couleur 3", "Couleur 4"], m: "Les couleurs glissent vers elle." }, "gradient couleurs doux mesh"],
  caustiques: ["Sous l'eau", "matiere", { cs: ["#5fd0e6", "#0b4f78", "#eaffff"] }, { n: "Mailles", k: "Taille", e: "Clarté", c: ["Lumière", "Fond", "Éclats"], m: "Elle fait des ronds." }, "piscine eau mer reflets"],
  lave: ["Lampe à lave", "matiere", { cs: ["@c3", "@c5", "#ffb36b"], lis: 60 }, { n: "Bulles", k: "Taille", h: "Ondulation", c: ["Lave 1", "Lave 2", "Lave 3"], m: "Une bulle la suit." }, "gouttes liquide années 70 metaball"],
  flammes: ["Flammes", "matiere", { cs: ["#ff7a1a", "#a3122a", "#fff6d0", "#ffd23f"], lis: 60 }, { n: "Hauteur", k: "Taille", e: "Douceur des bords", h: "Vent", c: ["Flammes", "Bout des flammes", "Cœur", "Dedans"], m: "Elles montent sous elle." }, "feu incendie chaleur"],
  vitrail: ["Vitrail", "matiere", { cs: ["@c3", "@c5", "#ffd23f", "#3fb6d9"], lis: 60 }, { n: "Morceaux", k: "Taille", e: "Plomb", h: "Mouvement", c: ["Verre 1", "Verre 2", "Verre 3", "Verre 4"], m: "Elle allume les morceaux." }, "verre mosaïque église couleurs"],

  spirale: ["Spirale", "illusion", { cs: ["@c3", "@c4"], lis: 60 }, { n: "Bras", k: "Taille du centre", e: "Épaisseur", h: "Main qui tremble", c: ["Bras", "Fond"], m: "Le centre suit la souris." }, "hypnose tourbillon"],
  damier: ["Damier qui se tord", "illusion", { cs: ["@c2", "@c1"], lis: 60 }, { n: "Cases", k: "Taille", h: "Torsion", a: "Tourné de", c: ["Cases", "Autres cases"], m: "Elle gonfle le damier." }, "échecs carreaux op art vasarely"],
  rayures: ["Rayures qui ondulent", "illusion", { cs: ["@c3", "@c4", "@c2"], lis: 60 }, { n: "Rayures", k: "Taille", e: "Épaisseur", h: "Ondulation", a: "Tournées de", c: ["Rayures", "Fond", "Une sur trois"], m: "Elle les déforme." }, "zèbre lignes vagues"],
  moire: ["Moiré", "illusion", { cs: ["@c3", "@c5"], lis: 60 }, { n: "Finesse", k: "Taille", e: "Épaisseur", h: "Main qui tremble", c: ["Couleur 1", "Couleur 2"], m: "Un des deux centres la suit." }, "cercles interférences op art"],
  trame: ["Trame d'imprimerie", "illusion", { cs: ["@c3", "@c5"], lis: 60 }, { n: "Finesse", k: "Taille", e: "Grosseur des points", h: "Irrégularité", a: "Tournée de", c: ["Points 1", "Points 2"], m: "Les points grossissent sous elle." }, "points journal sérigraphie risographie halftone bd"],
  kaleidoscope: ["Kaléidoscope", "illusion", { cs: ["@c3", "@c4", "#ffffff", "@c5"], lis: 60 }, { n: "Branches", k: "Taille", h: "Torsion", a: "Tourné de", c: ["Couleur 1", "Couleur 2", "Couleur 3", "Couleur 4"], m: "Le centre va vers elle." }, "symétrie miroirs rosace mandala"],

  neigetele: ["Neige de télévision", "ecran", { cs: ["#ffffff", "#000000", "@c3", "@c5"], lis: 60 }, { k: "Grosseur", h: "Décrochages", c: ["Clair", "Sombre", "Parasites 1", "Parasites 2"], m: "Elle éclaire l'écran." }, "parasites vidéo vhs bruit"],
  cathodique: ["Écran cathodique", "ecran", { cs: ["#ffffff", "#000000"], dev: 1 }, { k: "Lignes", e: "Force", h: "Scintillement", c: ["Lueur", "Lignes et coins"], m: "Elle éclaire l'écran." }, "télé crt lignes balayage vieux"],
  glitch: ["Glitch", "ecran", { cs: ["@c3", "@c5", "#ffffff"], dev: 1 }, { n: "Fréquence", k: "Taille", e: "Épaisseur", c: ["Décalage 1", "Décalage 2", "Éclats"], m: "Il s'affole près d'elle." }, "bug parasite erreur numérique gilles jobin"],

  vagues: ["Mer de papier", "nature", { cs: ["@c3", "@c4", "#ffffff"] }, { n: "Vagues", k: "Longueur", e: "Hauteur", a: [["", "Vers la droite"], ["180", "Vers la gauche"]], c: ["Au fond", "Devant", "Écume"], m: "Elle creuse la mer." }, "mer océan houle eau"],
  ecailles: ["Vagues japonaises", "nature", { cs: ["@c3", "@c4", "#ffffff"], lis: 60 }, { n: "Nombre", k: "Taille", e: "Épaisseur", h: "Main qui tremble", c: ["Éventails", "Entre les traits", "Quelques-uns"], m: "Elle les soulève." }, "seigaiha éventail japon motif écailles"],
  bulles: ["Bulles de savon", "nature", { cs: ["@c3", "@c5", "#ffffff", "#9fe8ff"] }, { n: "Nombre", k: "Taille", c: ["Reflet 1", "Reflet 2", "Bord", "Éclat"], m: "Celle qu'elle touche éclate." }, "savon légères"],
  pluie: ["Pluie et parapluie", "nature", { cs: ["@c3", "@c2", "@c2", "@c5"] }, { n: "Gouttes", k: "Longueur", e: "Épaisseur", a: "Vent vers", c: ["Pluie 1", "Pluie 2 et parapluie", "Éclaboussures", "Parapluie"], m: "Elle tient un parapluie." }, "averse orage gouttes"],
  neige: ["Neige", "nature", { cs: ["#ffffff", "#cfe3ff"] }, { n: "Flocons", k: "Taille", a: "Vent vers", c: ["Flocons", "Autres flocons"], m: "Elle souffle dessus." }, "hiver flocons noël froid"],
  petales: ["Pétales et plumes", "nature", { cs: ["#ffb7cf", "#ffffff", "@c3", "#ff8fb3"] }, { n: "Nombre", k: "Taille", a: "Vent vers", c: ["Pétales 1", "Pétales 2", "Pétales 3", "Pétales 4"], m: "Elle souffle dessus." }, "fleurs cerisier printemps plumes"],
  braises: ["Braises", "nature", { cs: ["#ff9a3d", "#ff4d1f", "#fff2c2"] }, { n: "Nombre", k: "Taille", c: ["Braises 1", "Braises 2", "Cœur"], m: "Elle les attise." }, "feu étincelles cendres camp"],
  oiseaux: ["Nuée d'oiseaux", "nature", { cs: ["@c2", "@c3", "@c5"] }, { n: "Nombre", k: "Taille", a: "Partent vers", c: ["Oiseaux 1", "Oiseaux 2", "Oiseaux 3"], m: "Elle les fait s'envoler." }, "étourneaux vol murmuration"],
  herbes: ["Hautes herbes", "nature", { cs: ["@c3", "@c4", "#ffffff", "#ffd23f"] }, { n: "Brins", k: "Hauteur", e: "Épaisseur", h: "Vent", a: [["", "Vent vers la droite"], ["180", "Vent vers la gauche"]], c: ["Herbes 1", "Herbes 2 et cœurs", "Fleurs 1", "Fleurs 2"], m: "Elle les couche." }, "prairie champ fleurs vent jardin"],
};
/* Des jeux de couleurs à donner d'un clic à un décor, dans l'ordre de ses couleurs. */
const PALETTES_DECOR = [["Couleurs du thème", ["@c3", "@c5", "@c2", "@c4"]], ["Thème, plus sobre", ["@c3", "@c4", "@c2", "@c3"]], ["Noir et blanc", ["#ffffff", "#0b0a10", "#ffffff", "#0b0a10"]], ["Vieux cirque", ["#c8232c", "#f6e7c8", "#f2b632", "#2b1a1a"]], ["Feu", ["#ff7a1a", "#a3122a", "#ffd23f", "#3a0410"]],
  ["Or", ["#ffd88a", "#a86b1f", "#fff4d6", "#4a2b0a"]], ["Mer", ["#3fb6d9", "#0e4d7a", "#e8fbff", "#7fe0c3"]], ["Givre", ["#ffffff", "#a9d6ff", "#dff4ff", "#5a8fd6"]], ["Jardin", ["#6fae4e", "#2f6b3a", "#ffd23f", "#ff7fa8"]], ["Papiers", ["#f3ead6", "#d98c5f", "#7b3f3a", "#2f4858"]],
  ["Bonbons", ["#ff8fc1", "#8fe0ff", "#fff3a3", "#b79bff"]], ["Néons", ["#00e5ff", "#ff2bd6", "#faff00", "#7a2bff"]]];
/* Des fonds entiers : un décor réglé, et la couleur ou le dégradé qu'il y a derrière. [id, nom, le décor, le fond (rien : celui qui est là), mots] */
const FONDS_DECORES = [
  ["piste", "Piste aux étoiles", { t: "projecteurs", n: 125 }, { deg: { t: "", a: 180, c1: "#05030d", p1: 0, c2: "#1c1038", p2: 100 } }, "cirque scène nuit"],
  ["chapiteau-rouge", "Chapiteau rouge", { t: "chapiteau", cs: ["#c8232c", "#f6e7c8", "#f2b632"], v: 70 }, { bg: "#2b0a0c" }, "cirque ancien rouge crème"],
  ["guinguette", "Guinguette", { t: "ampoules", n: 110 }, { deg: { t: "", a: 180, c1: "#0d1030", p1: 0, c2: "#3b2350", p2: 70, c3: "#8b4a52", p3: 100 } }, "bal été soir ampoules"],
  ["kermesse", "Kermesse", { t: "fanions", cs: ["#e4572e", "#2e86ab", "#ffffff", "#f6ae2d"] }, { bg: "#f4ead7" }, "fête village fanions"],
  ["entracte", "Rideau rouge", { t: "rideau", v: 70 }, { bg: "#14020a" }, "théâtre velours scène"],
  ["nuit-claire", "Nuit claire", { t: "etoiles", v: 80 }, { deg: { t: "rad", x: 50, y: 0, c1: "#1b1f4a", p1: 0, c2: "#05060f", p2: 80 } }, "étoiles ciel bleu"],
  ["grand-nord", "Grand Nord", { t: "aurore", cs: ["#4dffb0", "#7a5cff", "#38c6ff"], v: 80 }, { deg: { t: "", a: 180, c1: "#02040f", p1: 0, c2: "#0a1f33", p2: 100 } }, "aurore boréale vert"],
  ["feu-de-camp", "Feu de camp", { t: "braises", n: 130 }, { deg: { t: "rad", x: 50, y: 100, c1: "#5a1a08", p1: 0, c2: "#0c0506", p2: 75 } }, "braises nuit étincelles"],
  ["ciel-de-lampions", "Ciel de lampions", { t: "lampions" }, { deg: { t: "", a: 180, c1: "#0a0c26", p1: 0, c2: "#4a2448", p2: 100 } }, "lanternes nuit"],
  ["neige-de-nuit", "Neige de nuit", { t: "neige", v: 80 }, { deg: { t: "", a: 180, c1: "#0b1430", p1: 0, c2: "#31456f", p2: 100 } }, "hiver bleu"],
  ["lagon", "Lagon", { t: "caustiques", v: 80 }, { bg: "#0b4f78" }, "eau piscine bleu"],
  ["grand-large", "Grand large", { t: "bateaux", cs: ["#6fc3df", "#135078", "#ffffff"] }, { deg: { t: "", a: 180, c1: "#ffd9b8", p1: 0, c2: "#ff9f8a", p2: 60, c3: "#c96a8b", p3: 100 } }, "mer coucher de soleil bateau papier"],
  ["prairie", "Prairie", { t: "herbes", cs: ["#5f9e4a", "#2f6b3a", "#ffffff", "#ffd23f"] }, { deg: { t: "", a: 180, c1: "#bfe6f5", p1: 0, c2: "#eef7dc", p2: 100 } }, "herbe jardin vert"],
  ["cerisiers", "Cerisiers", { t: "petales" }, { deg: { t: "", a: 160, c1: "#f7dfe8", p1: 0, c2: "#dcd3ff", p2: 100 } }, "pétales printemps rose"],
  ["tele-noire", "Chaîne coupée", { t: "neigetele", op: 55 }, { bg: "#0b0a10" }, "télé neige écran noir"],
  ["encre-noire", "Encre noire", { t: "encre", cs: ["#0b0a10", "#281467", "#0b0a10"] }, { bg: "#f6f3ec" }, "eau papier blanc noir"],
  ["art-optique", "Art optique", { t: "damier", cs: ["#ffffff", "#0b0a10"] }, { bg: "#0b0a10" }, "noir blanc vasarely"],
  ["hypnose", "Hypnose", { t: "spirale", cs: ["#ffffff", "#0b0a10"], v: 70 }, { bg: "#0b0a10" }, "noir blanc tourbillon"],
  ["disque-70", "Pochette 70", { t: "marbre", cs: ["#f2b632", "#d9572b", "#f6e7c8", "#7b2d3b"] }, { bg: "#d9572b" }, "psychédélique années 70 orange"],
  ["feuille-pliee", "Feuille dépliée", { t: "papier", cs: ["#ffffff", "#cfc8e8", "#ffffff"], v: 60 }, { bg: "#e9e5f5" }, "origami blanc clair"],
  ["carnet", "Page de carnet", { t: "gribouillis", cs: ["#22304f", "#22304f", "#c8232c"], sac: 10 }, { bg: "#f8f4e8" }, "crayon dessin papier"],
  ["cartes-marines", "Cartes marines", { t: "courbes", cs: ["#1f6f8b", "#0b2f4a"] }, { bg: "#e9f1ec" }, "relief carte bleu"],
  ["serigraphie", "Sérigraphie", { t: "trame", cs: ["#e4572e", "#2e5eaa"] }, { bg: "#f7efe0" }, "points journal affiche"],
  ["ombres-chinoises", "Ombres chinoises", { t: "public", cs: ["#1a0f2b", "#0b0712"] }, { deg: { t: "rad", x: 50, y: 30, c1: "#ffdf9e", p1: 0, c2: "#c4472f", p2: 90 } }, "public silhouettes théâtre"],
];
/* Ce qui change dans les petites images, où un décor clairsemé se verrait mal : plus de monde, plus gros ; et de quoi voir ceux qui passent devant. */
const DECOR_MINI = { etoiles: { n: 190, k: 170 }, constellation: { n: 170, e: 170 }, lucioles: { n: 260, k: 140 }, artifices: { n: 220, k: 130, e: 190 }, lambrequin: { k: 170 }, confettis: { n: 240, k: 160 }, trapezes: { n: 170, k: 130 }, funambule: { k: 130 }, grues: { n: 240, k: 130 },
  avions: { n: 320, k: 140 }, lampions: { n: 220, k: 130 }, cercles: { n: 180, e: 220 }, fils: { n: 160, e: 170 }, grille: { e: 160 }, courbes: { e: 170 }, lignes: { e: 130 }, hachures: { e: 150 }, gribouillis: { e: 140 }, yeux: { n: 240 }, fumee: { n: 190, e: 190 }, bulles: { n: 260, k: 150 }, pluie: { n: 190, e: 220 },
  neige: { n: 150, k: 150 }, petales: { n: 200, k: 130 }, braises: { n: 330, k: 190 }, oiseaux: { n: 260, k: 160 }, herbes: { k: 130, e: 140 }, jonglage: { n: 130, k: 130 }, decoupes: { n: 160 }, glitch: { n: 340, k: 130 }, cerceaux: { n: 150 } };
const DECOR_MINI_FOND = { glitch: "linear-gradient(120deg,#281467,#9781ff)", cathodique: "linear-gradient(120deg,#9781ff,#ed11ff)" };
const miniDecor = (d, fond) => ({ d: Object.assign({}, DECOR_MINI[d.t], d), fond: fond || DECOR_MINI_FOND[d.t] });
const decorVignette = k => `dec-${k}`;

/* ---------- de la mise en page au site ---------- */
const aDecor = c => !!(c && c.dec && DECORS[c.dec.t] && !c.dec.cache);
function decorCompile(x) {             // c.dec → ce que lit le script du site : rien de plus que ce qui change quelque chose
  const D = x && DECORS[x.t]; if (!D) return null;
  const p = D[2], d = { t: x.t }, neutre = { v: 100, n: 100, k: 100, e: 100, h: 100, a: 0, sac: 0, sk: 100, df: 100, lis: 0 };
  Object.keys(neutre).forEach(k => { const v = plein(x[k]) ? +x[k] : p[k]; if (v != null && isFinite(v) && v !== neutre[k]) d[k] = v; });
  d.cs = p.cs.map((c, i) => (x.cs && x.cs[i]) || couleurPret(c)); if (+x.g > 0) d.g = +x.g;
  if (p.x) d.x = String(x.x || p.x).slice(0, 60);
  if (/^(avance|seul|loin)$/.test(x.sd || "")) d.sd = x.sd;
  if (/^(survol|une|chaque|clic)$/.test(x.qd || "")) d.qd = x.qd;
  if (p.dessin) { if (/^(contour|crayon|serie|bd|papier)$/.test(x.st || "")) d.st = x.st; if (D[3].co && /^[a-z]+$/.test(x.co || "")) d.co = x.co; if (x.mi) d.mi = 1; if (x.ss) d.sol = 0; }
  if (x.fixe) d.fixe = 1; if (decorDevant(x)) d.dev = 1;
  return d;
}
const decorDevant = x => x.dev != null ? !!x.dev : !!DECORS[x.t][2].dev;
/* La place du calque : derrière le contenu de son objet, qui s'isole pour que le calque reste devant son fond ; ou devant lui. Une section ajoutée n'enferme pas
   ses objets (plansBas, moteur.js) : le calque y est le premier au plan 0. Toute la page : sous tout ce qu'elle montre, ou par-dessus. */
function cssDecor(s, c, ouverte) {
  const x = c.dec, dev = decorDevant(x), corps = s === "body", op = plein(x.op) ? Math.max(0, Math.min(100, +x.op)) / 100 : 1, f = plein(x.bf) ? Math.max(1, Math.min(50, +x.bf)) : 20;
  const l = a => `linear-gradient(${a},transparent,#000 ${f}%,#000 ${100 - f}%,transparent)`, M = { haut: `linear-gradient(180deg,transparent,#000 ${f * 2}%)`, bas: `linear-gradient(0deg,transparent,#000 ${f * 2}%)`, hb: l("180deg"), cotes: l("90deg"), tous: l("180deg") + "," + l("90deg"), rond: `radial-gradient(farthest-side,#000 ${100 - 2 * f}%,transparent)` }[x.bo];
  return (corps ? `body[data-mepd="i"]{isolation:isolate}` : ouverte ? "" : `${s}[data-mepd]{isolation:isolate!important}`)
    + `${s}>mep-d{z-index:${dev ? (ouverte ? 39 : 9000) : ouverte ? 0 : -9998}${I}${op < 1 ? `opacity:${+op.toFixed(2)}` + I : ""}${x.mel ? `mix-blend-mode:${x.mel}` + I : ""}${M ? `-webkit-mask-image:${M}${I}mask-image:${M}${I}${x.bo === "tous" ? `-webkit-mask-composite:source-in${I}mask-composite:intersect${I}` : ""}` : ""}}`;
}
const CSS_DECOR = "mep-d{display:block!important;position:absolute!important;inset:0!important;width:auto!important;height:auto!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:none!important;transform:none!important;z-index:-9998;pointer-events:none!important;overflow:hidden!important;border-radius:inherit;contain:style}"
  + "body>mep-d{position:fixed!important}mep-d>canvas{position:absolute!important;left:0!important;top:0;width:100%!important;height:100%;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;background:none!important;display:block!important;opacity:1!important;filter:none!important;animation:none!important;transition:none!important}"
  + "mep-d.f{clip-path:inset(0)}mep-d.f>canvas{position:fixed!important}mep-d.f.suit>canvas{position:absolute!important;transform-origin:0 0}";

/* ---------- le volet de droite ---------- */
const DECOR_TAGS = /^(IMG|VIDEO|AUDIO|IFRAME|CANVAS|SVG|INPUT|TEXTAREA|SELECT|BR|HR|P|H[1-6]|UL|OL|TABLE|TR|TD|TH|TBODY|THEAD|DL|SPAN|B|I|EM|STRONG|BUTTON|PICTURE|HTML)$/i;
const decorVa = (e, G) => !!e && /^(page|section|zone|boite|forme)$/.test(G) || !!e && estSection(selecteur(e)) ? G === "page" || !DECOR_TAGS.test(e.tagName) : false;
let decorFam = "";                     // la famille de décors que montre le choix
const decorImage = k => { const v = VIGNETTES[decorVignette(k)]; return v ? `<img src="${esc(new URL(`vignettes/${decorVignette(k)}.webp${v[2] ? "?v=" + v[2] : ""}`, location.href).href)}" alt="" loading="lazy" decoding="async" draggable="false">` : ""; };
function choixDecor(pris) {
  const F = famillesDecor(pris), f = F.some(x => x[0] === decorFam) ? decorFam : pris ? DECORS[pris][1] : "ciel";
  return `<div class="dec-fams">${F.map(x => `<button data-act="decFamille" data-v="${x[0]}"${x[0] === f ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div>
    <div class="dec-grille">${Object.keys(DECORS).filter(k => DECORS[k][1] === f).map(k => `<button data-act="decChoisit" data-v="${k}" data-dec="${k}"${k === pris ? ' class="on"' : ""} title="${esc(DECORS[k][0])}"><i>${decorImage(k)}</i><span>${esc(DECORS[k][0])}</span></button>`).join("")}</div>`;
}
const pastillesDecor = cs => `<span>${cs.map(c => `<i style="background:${couleurPret(c, true)}"></i>`).join("")}</span>`;
function groupeDecorAnime(c, corps, G) {
  const x = c.dec, D = x && DECORS[x.t];
  if (!D) return `<p class="petit">Un dessin qui bouge, derrière ${corps ? "toute la page" : "ce qu'il y a ici"}. La souris et le défilement peuvent jouer avec.</p>${choixDecor("")}`;
  const L = D[3], seul = !!D[2].dessin && G === "forme", k = q => "c.dec." + q, pc = (q, max, pas) => L[q] ? Array.isArray(L[q]) ? choix(L.al || "Sens", k(q), L[q]) : num(L[q], k(q), q === "a" ? { min: -180, max: 180, pas: 5, u: "°", ph: 0 } : { min: q === "h" ? 0 : 10, max, pas: pas || 5, u: "%", ph: D[2][q] || 100 }) : "";
  return `<div class="dec-tete"><i data-dec="${x.t}">${decorImage(x.t)}</i><div><b>${esc(D[0])}</b><small>${esc(famillesDecor().find(f => f[0] === D[1])[1])}</small></div></div>
    <div class="outils">${bouton("decVoir", "▶ Voir")}${bouton("decHasard", "Autre tirage", ' title="Le même décor, tiré autrement au hasard"')}${bouton("decCache", x.cache ? "Montrer" : "Cacher", ' title="Le garder, avec ses réglages, sans le montrer"')}${bouton("decRetire", "Retirer")}</div>
    ${x.cache ? `<p class="petit">${D[2].dessin ? "Ce dessin" : "Ce décor"} est caché : il ne se montre pas sur le site.</p>` : `<p class="petit">Il reste immobile pendant qu'on règle la page. « Voir » le lance, et le mode « Naviguer » le montre comme sur le site.</p>`}
    ${L.x ? champ(L.x, k("x"), D[2].x) + `<p class="petit">Sa police est celle ${corps ? "de la page" : "d'ici"} : rubrique « Texte ».</p>` : ""}
    ${D[2].dessin ? reglagesDessin(L, k) : ""}${pc("n", 400)}${pc("k", D[2].dessin ? 200 : 400)}${pc("e", 400)}${pc("h", 300)}${Array.isArray(L.a) && D[2].dessin ? "" : pc("a")}${D[2].dessin ? coche(k("mi"), "Retourné, comme dans un miroir") + (L.sol ? coche(k("ss"), "Sans la ligne du sol") : "") : ""}
    ${sous("Couleurs")}${L.c.map((n, i) => couleur(n, k("cs." + i))).join("")}
    <div class="dec-palettes" title="Un jeu de couleurs d'un clic">${PALETTES_DECOR.map((p, i) => `<button data-act="decPalette" data-v="${i}" title="${esc(p[0])}">${pastillesDecor(p[1])}</button>`).join("")}</div>
    ${sous("Mouvement")}${choix("Quand il bouge", k("qd"), [["", "Toujours"], ["survol", "Quand la souris est dessus"], ["une", "Une fois, quand il paraît à l'écran"], ["chaque", "Chaque fois qu'il paraît à l'écran"], ["clic", "Quand on clique dessus"]], true)}${x.qd === "survol" ? `<p class="petit">Sur un téléphone, où personne ne passe dessus, il bouge toujours.</p>` : ""}${num("Vitesse", k("v"), { min: 0, max: 400, pas: 5, u: "%", ph: 100, aide: "0 : il ne bouge que sous la souris et au défilement" })}${num("Image par image", k("sac"), { min: 0, max: 24, pas: 1, u: "/s", ph: 0, aide: "0 : fluide. 4 à 12 images par seconde : saccadé, comme un dessin animé fait à la main" })}
    ${choix("Quand la page défile", k("sd"), [["", "Rien de plus"], ["avance", "Il s'agite"], ["seul", "Il n'avance qu'alors"]].concat(corps ? [] : [["loin", "Il glisse moins vite (au loin)"]]), true)}${x.sd ? num("Force", k("df"), { min: 10, max: 300, pas: 10, u: "%", ph: 100 }) : ""}
    ${num("Jeu de la souris", k("sk"), { min: 0, max: 300, pas: 10, u: "%", ph: 100, aide: "0 : il ne sent pas la souris" })}<p class="petit">${esc(L.m)}</p>
    ${sous("Place")}${num("Opacité", k("op"), { min: 0, max: 100, pas: 5, u: "%", ph: 100, })}${seul ? "" : num("S'efface sous les textes", k("lis"), { min: 0, max: 100, pas: 5, u: "%", ph: D[2].lis || 0, aide: "Il pâlit autour de ce qui est écrit, qui se lit mieux" })}
    ${choix("Mélange", k("mel"), [["", "Normal"], ["screen", "Écran (éclaircit)"], ["multiply", "Produit (fonce)"], ["overlay", "Incrustation"], ["soft-light", "Lumière douce"], ["hard-light", "Lumière crue"], ["lighten", "Éclaircir"], ["darken", "Obscurcir"], ["difference", "Différence"], ["luminosity", "Luminosité"]])}
    ${choix("Bords qui s'estompent", k("bo"), [["", "Aucun"], ["haut", "En haut"], ["bas", "En bas"], ["hb", "En haut et en bas"], ["cotes", "À gauche et à droite"], ["tous", "Les quatre"], ["rond", "En ovale"]], true)}${x.bo ? num("Sur", k("bf"), { min: 2, max: 50, pas: 1, u: "%", ph: 20 }) : ""}
    ${seul ? "" : cocheAct("decDevant", decorDevant(x), corps ? "Devant toute la page" : "Devant le contenu")}${corps || seul ? "" : coche(k("fixe"), "Tenu à l'écran : " + (G === "section" ? "la section glisse" : "l'objet glisse") + " dessus, comme une fenêtre")}
    ${repli("decors", D[2].dessin ? "Changer de dessin" : "Changer de décor", choixDecor(x.t), false)}`;
}
const cadresDecor = () => (Pareils.la() ? Pareils.tous(sel).slice(0, 24) : (sels.length ? sels : [sel]).map(s => s && trouve(s))).filter(Boolean);
function voirDecor(s) { if (doc) cadresDecor().forEach(e => MepDecors.joue(doc, e, s || 8)); }
const chaqueDecor = fn => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true); if (it) fn(it.c, s); }); rendu(); valide(); peint(); };
function poseDecor(c, d) {             // d : { t, et ce qu'il change à ses réglages de départ } ; ce qui place le calque reste quand on change de décor
  const a = c.dec || {}, garde = {}; ["op", "mel", "bo", "bf", "sd", "df", "sac", "sk", "fixe", "v", "lis", "qd"].forEach(k => { if (plein(a[k])) garde[k] = a[k]; });
  const pareil = estDessin(a.t) && estDessin(d.t); if (pareil) ["st", "co", "mi", "ss", "e", "h"].forEach(k => { if (plein(a[k])) garde[k] = a[k]; });      // d'un dessin à l'autre, la main et les couleurs restent
  c.dec = Object.assign(garde, copie(d), { cs: couleursPret(DECORS[d.t][2].cs.map((x, i) => (d.cs || [])[i] || pareil && (a.cs || [])[i] || x)) });
}
const FAITS_DECORS = {
  decFamille: ev => { decorFam = ev.currentTarget.dataset.v; const y = panneau.scrollTop; peint(); panneau.scrollTop = y; },
  decChoisit: ev => { const t = ev.currentTarget.dataset.v; decorFam = DECORS[t][1]; chaqueDecor(c => poseDecor(c, { t })); voirDecor(); },
  decPalette: ev => { const p = PALETTES_DECOR[+ev.currentTarget.dataset.v][1]; chaqueDecor(c => { if (c.dec && DECORS[c.dec.t]) c.dec.cs = couleursPret(DECORS[c.dec.t][2].cs.map((x, i) => p[i])); }); voirDecor(5); },
  decHasard: () => { chaqueDecor(c => { if (c.dec) c.dec.g = Math.floor(Math.random() * 9999) + 1; }); voirDecor(5); },
  decDevant: ev => { const oui = ev.currentTarget.checked; chaqueDecor(c => { if (!c.dec || !DECORS[c.dec.t]) return; if (oui === !!DECORS[c.dec.t][2].dev) delete c.dec.dev; else c.dec.dev = oui ? 1 : 0; }); },
  decCache: () => chaqueDecor(c => { if (c.dec) { if (c.dec.cache) delete c.dec.cache; else c.dec.cache = 1; } }),
  decRetire: () => chaqueDecor(c => { delete c.dec; }),
  decVoir: () => voirDecor(12),
};
["change", "input"].forEach(n => panneau.addEventListener(n, ev => { const d = ev.target && ev.target.dataset; if (d && /^c\.dec\./.test(d.k || d.alpha || "")) setTimeout(() => voirDecor(5), 40); }));      // un réglage changé : le décor vit un instant, on voit ce que ça donne

/* ---------- les petites images s'animent sous la souris, dans le volet et dans le catalogue ---------- */
const MiniDecors = (() => {
  let J = null; const LARGE = 620;
  const arrete = () => { if (!J) return; const j = J; J = null; j.w.cancelAnimationFrame(j.h); clearTimeout(j.a); j.c.remove(); };
  function lance(i, r) {               // i : le cadre de l'image ; r : { d, fond }
    if (J && J.i === i) return; arrete(); const d = i.ownerDocument, w = d.defaultView, l = i.clientWidth, h = i.clientHeight; if (!l || !h || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = d.createElement("canvas"), q = Math.min(2, w.devicePixelRatio || 1), j = J = { i, c, w, h: 0, a: 0 }; c.width = Math.round(l * q); c.height = Math.round(h * q); c.className = "dec-vif"; c.style.background = r.fond || "#0b0a10";
    j.a = setTimeout(() => {
      let f; try { f = MepDecors.vignette(c, decorNeutre(r.d), LARGE, Math.round(LARGE * h / l)); } catch (e) { console.warn(e); return; }
      const t0 = w.performance.now(), T = MepDecors.scenes[r.d.t].t0 || 14, va = t => { if (J !== j || !c.isConnected) { if (J === j) J = null; return; } f(T + (t - t0) / 1000 * (plein(r.d.v) ? r.d.v / 100 : 1)); j.h = w.requestAnimationFrame(va); }; f(T); i.appendChild(c); j.h = w.requestAnimationFrame(va);
    }, 130);
  }
  const de = b => { const k = b.dataset.dec || (/^mod:dec-/.test(b.dataset.n || "") ? b.dataset.n.slice(4) : ""), M = MODELES[k]; return M && M.dec ? M.dec : DECORS[k] ? miniDecor({ t: k }) : null; };
  const suit = d => d.addEventListener("pointerover", ev => { const b = ev.target.closest && ev.target.closest("[data-dec],[data-n^='mod:dec-']"), r = b && de(b), i = r && (b.tagName === "I" ? b : b.querySelector("i")); if (i) lance(i, r); else arrete(); });
  suit(document);
  return { lance, arrete, suit };
})();
const decorNeutre = d => { const p = DECORS[d.t][2]; return Object.assign({}, p, d, { cs: p.cs.map((c, i) => couleurPret((d.cs || [])[i] || c, true)) }); };      // un décor aux couleurs d'origine du thème, pour les petites images

/* ---------- le catalogue ---------- */
function ciblesDecor() {               // ce qui est choisi, s'il peut tenir un décor ; sinon la section où il est ; rien de choisi : la section qu'on regarde
  const l = (sels.length ? sels : [sel]).filter(s => s && trouve(s)); if (!l.length) return ciblesFond();
  return [...new Set(l.map(s => { const e = trouve(s), a = ajoutDe(s); if (Pareils.est(s) || decorVa(e, genre(e, a))) return s; const S = a && a.libre ? hoteDe(s) : sectionDe(e); return S && S !== doc.documentElement ? selecteur(S) : null; }).filter(Boolean))];
}
function poseDecorPret(d, fond) {
  const l = ciblesDecor(); l.forEach(s => {
    const it = itemDe(s, true); if (!it) return; if (!d) { delete it.c.dec; return; }
    if (fond) { CLES_FOND.forEach(k => delete it.c[k]); Object.assign(it.c, couleursPret(fond)); }
    poseDecor(it.c, d);
  });
  if (enApercu || !l.length || !d) return;
  setTimeout(() => {                   // on le voit vivre, et ses réglages s'ouvrent
    const e = trouve(l[0]); if (!e) return; if (!sels.includes(l[0])) { rubVoulue = "fond"; choisit(e, false, true); } MepDecors.joue(doc, null, 10);
  }, 60);
}
(() => {
  const st = document.createElement("style"); st.id = "css-anime-decors";
  st.textContent = ".dec-fams{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}.dec-fams button{padding:3px 8px;font-size:11.5px;border-radius:20px}.dec-fams button.on{background:var(--lav);color:#0b0a10;border-color:var(--lav)}"
    + ".dec-grille{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:6px 0}.dec-grille button{display:flex;flex-direction:column;gap:0;padding:0;overflow:hidden;font-size:10.5px;line-height:1.15;color:var(--doux)}.dec-grille button.on{border-color:var(--lav);color:var(--txt)}.dec-grille button>span{display:flex;align-items:center;justify-content:center;min-height:2.6em;padding:2px 3px;text-align:center}"
    + ".dec-grille i,.dec-tete i{position:relative;display:block;width:100%;aspect-ratio:3/2;overflow:hidden;background:#0b0a10}.dec-grille img,.dec-tete img{display:block;width:100%;height:100%;object-fit:cover}.dec-vif{position:absolute;inset:0;width:100%;height:100%;display:block}#ajouter .cat button>.pv{position:relative}"
    + ".dec-tete{display:flex;align-items:center;gap:10px;margin:4px 0 8px}.dec-tete i{width:84px;flex:none;border-radius:6px}.dec-tete b{display:block}.dec-tete small{color:var(--doux)}"
    + ".dec-palettes{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:8px 0}.dec-palettes button{padding:3px}.dec-palettes span{display:flex;height:16px;border-radius:3px;overflow:hidden}.dec-palettes i{flex:1}";
  document.head.appendChild(st);
  const demo = () => { MepDecors.joue(doc, null, 60); return () => MepDecors.arrete(doc); }, vide = `<i class="pf" style="width:52px;height:34px;background:none;border:2px dashed #9781ff"></i>`;
  const cadre = (d, fond) => `<i class="pf" style="width:52px;height:34px;${fond && fond.bg ? `background:${fond.bg}` : ""}"></i>`;
  ajouteModeles("Décors animés", FONDS_DECORES.map(([id, nom, d, fond, mots]) => ({ id: "dec-" + id, nom, mots: "decor anime fond " + DECORS[d.t][0] + " " + DECORS[d.t][4] + " " + (mots || ""), mini: cadre(d, fond), dec: miniDecor(d, fond && (fond.bg || degrade(couleursPret(fond.deg, true)))), demo, fait: () => ({ sorte: "geste", fais: () => poseDecorPret(d, fond) }) }))
    .concat([{ id: "dec-aucun", nom: "Sans décor", mots: "decor anime retirer enlever", mini: vide, fait: () => ({ sorte: "geste", fais: () => poseDecorPret(null) }) }]), "Fonds entiers");
  FAMILLES_DECORS.forEach(([f, titre]) => ajouteModeles("Décors animés", Object.keys(DECORS).filter(k => DECORS[k][1] === f).map(k => ({ id: decorVignette(k), nom: DECORS[k][0], mots: "decor anime fond " + DECORS[k][4], mini: cadre(), dec: miniDecor({ t: k }), demo, fait: () => ({ sorte: "geste", fais: () => poseDecorPret({ t: k }) }) })), titre));
})();
