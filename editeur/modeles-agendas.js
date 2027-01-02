/* Origami Atelier : les modèles — les agendas. Famille « Agenda » du catalogue, rangée par groupes.
   Presque tous sont des sections : un titre, l'agenda (elements-agenda.js), et ce qui l'accompagne. Quand le site a son agenda, ses dates
   arrivent tout de suite dans le modèle ; sinon, des dates d'exemple, toujours à venir. La section prend la hauteur de ses dates (hauteurs.js).
   Un modèle : { nom, mots, d (le dessin de l'agenda, rien que lui : « Un autre modèle, pour ces mêmes dates » s'en sert aussi), n (combien
   de dates d'exemple), img (leurs images : "scene", "debout"), ex (le reste pour AGENDA.exemples), c (allure de l'agenda), s (celle de la
   section), bords, t (le titre), ts, tc, tg, tgm (son style, son allure, ses réglages sur ordinateur et sur téléphone), td, tm (sa place :
   [x, y, l]), a, am (celle de l'agenda), e (étiré d'un bord à l'autre), b, bm (ce qui reste dessous), plus (d'autres objets, derrière),
   o (un objet seul : [l, h, place]) }. */
"use strict";
const MOA = (() => {
  const A = "#9781ff", V = "#281467", R = "#ed11ff", N = "#0b0a10", B = "#ffffff", P = "#f5efe2", f = n => `"${n}"`;
  const milieu = { align: "center" }, noir = { color: N }, blanc = { color: B };
  const sur = (html, x, y, w, ym, c) => mdSurtitre(html, secC(x, y, w), secC(-165, ym, 330), c);
  const G = {
    "Listes": {
      lignes: { nom: "Lignes", mots: "liste simple programme dates sobre", n: 5, t: "Prochaines dates", d: { vue: "lignes", sv: "fond" } },
      images: { nom: "Lignes et images", mots: "photos miniatures liste", n: 5, img: "scene", t: "À l'affiche", tc: milieu, d: { vue: "lignes", nm: 4, m: { img: 1, prix: 0 }, rayon: 14, il: 14, sv: "image", bst: "fleche", dt: 50 } },
      couleurs: { nom: "Lignes de couleur", mots: "coloré vif arrondi pastilles", n: 4, t: "Où nous voir", ts: "t1", d: { vue: "lignes", cs: [A, R, B, V], rayon: 22, gap: 12, pad: 20, ls: "non", bst: "contour", sv: "glisse" } },
      ombre: { nom: "Blocs à l'ombre dure", mots: "brutaliste cadre noir épais net", n: 4, s: { bg: A }, t: "Agenda", ts: "t1", tg: { fs: 96 }, tgm: { fs: 52 }, tc: { color: N, font: f("Archivo Black"), gras: "400", ls: -3 }, td: [-560, 70, 1120], a: [-560, 200, 1120],
        d: { vue: "lignes", fond: B, couleur: N, be: 2, bc: N, om: "noire", gap: 20, pad: 20, ls: "non", tfo: f("Archivo"), tg: "800", dfo: f("Archivo Black"), ca: N, bf: N, bco: B, ef: R, ec: B, sv: "creux" } },
      tableau: { nom: "Tableau", mots: "colonnes heures lieux villes net", n: 7, t: "Toutes<br>les dates", td: [-560, 92, 230], a: [-310, 90, 870], d: { vue: "table", sv: "remplit", bst: "suite", pad: 16, m: { prix: 0 } } },
      machine: { nom: "Tapé à la machine", mots: "machine à écrire typewriter papier archive dossier", n: 6, s: { bg: P }, c: { color: N, font: f("Special Elite") }, bords: { haut: { type: "main", amp: 10, n: 14, graine: 4 }, bas: { type: "main", amp: 12, n: 12, graine: 9 } },
        t: "Feuille de route", tc: { color: N, font: f("Special Elite"), gras: "400" }, td: [-500, 100, 1000], a: [-500, 190, 1000], b: 110, d: { vue: "table", tfo: f("Special Elite"), tg: "400", dfo: f("Special Elite"), ca: "#b3261e", ls: "points", dz: 1, dm: "num", da: "oui", dj: "non", bst: "lien", tete: false, pad: 14 } },
      gros: { nom: "Grands titres", mots: "immense typographie image au passage souris", n: 5, img: "scene", plus: () => [sur("Agenda", -560, 90, 400, 56)], a: [-560, 140, 1120], am: [-165, 90, 330], d: { vue: "gros", tfo: "titres", tt: 96, ttm: 42, sv: "estompe" } },
      plis: { nom: "Dates à déplier", mots: "accordéon détails ouvrir texte image", n: 5, img: "scene", s: { bg: B }, c: noir, t: "Le programme", tc: noir, d: { vue: "plis", ax: 260, rayon: 12, bf: N, bco: B, ef: V, ec: B, pad: 24 } },
      tournee: { nom: "Affiche de tournée", mots: "rock concert villes grand condensé", n: 7, s: { bg: R }, c: noir, bords: { bas: { type: "zigzag", amp: 14, n: 40 } }, t: "En tournée", ts: "t1", tg: { fs: 190, lh: 1 }, tgm: { fs: 66, lh: 1 }, tc: { color: N, font: f("Anton"), gras: "400", maj: "uppercase", align: "center" },
        td: [-560, 60, 1120], a: [-460, 290, 920], am: [-165, 142, 330], b: 120, d: { vue: "tournee", al: "c", tfo: f("Anton"), tg: "400", tm: "uppercase", dfo: f("Anton"), tt: 56, ttm: 30, ca: N, bst: "contour", bco: N, bb: N, ef: N, ec: B, ls: "non" } },
      departs: { nom: "Tableau des départs", mots: "gare aéroport clapets lettres qui tournent voyage", n: 6, s: { bg: "#050507" }, t: "Départs", tg: { fs: 64 }, tgm: { fs: 40 }, tc: { color: B, font: f("Barlow Condensed"), gras: "600", maj: "uppercase", ls: 6 }, d: { vue: "departs" } },
      phrase: { nom: "Une seule phrase", mots: "texte suivi typographie minimal centré", n: 8, a: [-540, 110, 1080], am: [-165, 60, 330], b: 110, d: { vue: "texte", al: "c", tfo: "titres", tt: 62, ttm: 32, deco: "etoiles", sv: "titre" } },
      carnet: { nom: "Carnet", mots: "manuscrit écrit à la main cahier feutre stylo", n: 5, s: { bg: "#fbf7ec" }, c: { color: "#1f2b5c", font: f("Caveat") }, bords: { haut: { type: "main", amp: 8, n: 9, graine: 2 }, bas: { type: "main", amp: 10, n: 10, graine: 6 } }, t: "À ne pas oublier", tg: { fs: 72, rot: -1.5 }, tgm: { fs: 46, rot: -1.5 }, tc: { color: "#1f2b5c", font: f("Caveat"), gras: "700" },
        td: [-460, 80, 920], a: [-460, 190, 920], d: { vue: "lignes", nm: 4, tfo: f("Caveat"), dfo: f("Caveat"), tt: 42, ttm: 34, dt: 58, xt: 24, ls: "vague", lt: 2, lc: "#1f2b5c", ca: "#c8324a", bst: "suite", sv: "penche", m: { cat: 0 } } },
    },
    "Billets et cartes": {
      billets: { nom: "Billets", mots: "ticket spectacle entrée code-barres dentelé", n: 4, s: { deg: { a: 165, c1: V, c2: N } }, c: blanc, t: "À vos billets", ts: "t1", tc: { color: B, align: "center" }, a: [-440, 200, 880], d: { vue: "billets", fond: B, couleur: N, deco: "codebarres dents", so: 170, gap: 20, ca: R, bf: N, bco: B, sv: "glisse" } },
      cirque: { nom: "Billets de cirque", mots: "chapiteau fête foraine western couleur penché", n: 4, s: { bg: P }, c: noir, t: "Entrez, entrez !", ts: "t1", tg: { fs: 84, rot: -2 }, tgm: { fs: 36, rot: -2 }, tc: { color: V, font: f("Rye"), gras: "400", align: "center" }, a: [-560, 220, 1120],
        d: { vue: "billets", mil: 1, cols: 2, cs: [R, V, A], tfo: f("Rye"), tg: "400", dfo: f("Rye"), dg: "400", tt: 25, deco: "numero dents cadre", so: 156, pen: 1.4, gap: 28, sv: "redresse", m: { st: 0, cat: 0 } } },
      cartes: { nom: "Cartes", mots: "grille photos colonnes classique", n: 6, img: "scene", t: "En ce moment", d: { vue: "cartes", nm: 4, cols: 3, rayon: 18, dp: "coin", df: B, dc: N, dr: 12, sv: "souleve", m: { txt: 0 } } },
      photos: { nom: "Photos scotchées", mots: "polaroid album collage manuscrit", n: 6, img: "scene", s: { bg: V }, c: blanc, t: "L'album des dates", tg: { fs: 68, rot: -2 }, tgm: { fs: 42, rot: -2 }, tc: { color: B, font: f("Caveat"), gras: "700", align: "center" }, a: [-540, 210, 1080],
        d: { vue: "cartes", mil: 1, nm: 4, cols: 3, deco: "photo", fond: B, couleur: N, tfo: f("Caveat"), tt: 34, pen: 2.5, gap: 40, m: { txt: 0, prix: 0, cat: 0, bt: 0 }, tout: 1, sv: "redresse" } },
      defilent: { nom: "Cartes qui défilent", mots: "carrousel glisser flèches horizontal", n: 7, img: "scene", t: "Les prochaines", td: [-560, 90, 800], a: [-560, 130, 1120], am: [-165, 74, 330], d: { vue: "cartes", defil: 1, cols: 3, rayon: 0, gap: 24, m: { txt: 0 }, sv: "image" } },
      premiere: { nom: "La première en grand", mots: "mosaïque une magazine", n: 5, img: "scene", t: "À la une", d: { vue: "cartes", nm: 4, prem: 1, cols: 4, colst: 2, ratio: "4/3", rayon: 8, gap: 20, sv: "image", m: { txt: 0, prix: 0, bt: 0 }, tout: 1 } },
      couchees: { nom: "Cartes couchées", mots: "horizontales image à gauche deux colonnes", n: 4, img: "scene", t: "Bientôt", d: { vue: "cartes", img: "g", cols: 2, il: 42, be: 1, fond: "transparent", gap: 20, m: { txt: 0 }, bst: "suite", sv: "image" } },
      affiches: { nom: "Mur d'affiches", mots: "plein écran images bord à bord posters", n: 4, img: "debout", ex: { i: 1 }, e: 1, a: [0, 0, 1280], am: [0, 0, 390], b: 0, bm: 0, d: { vue: "affiches", mil: 1, cols: 4, colst: 2, gap: 0, ratio: "2/3", pad: 26, sv: "image", vc: V, tout: 1, m: { st: 0 } } },
      collees: { nom: "Affiches collées", mots: "de travers bancal bande mur rue", n: 6, img: "debout", ex: { i: 2 }, s: { bg: A }, c: blanc, t: "Ça se passe<br>par ici", ts: "t1", tg: { lh: 1 }, tc: { color: N }, a: [-540, 280, 1080], am: [-165, 170, 330], b: 120, d: { vue: "affiches", mil: 1, nm: 4, cols: 3, pen: 2, gap: 34, ratio: "3/4", deco: "bande", ca: N, coupe: "bancal", vc: V, sv: "redresse", m: { st: 0, prix: 0 } } },
      immenses: { nom: "Dates immenses", mots: "chiffres géants numéro énorme", n: 4, img: "scene", ex: { i: 1 }, a: [-600, 60, 1200], am: [-180, 30, 360], b: 60, bm: 30, d: { vue: "affiches", mil: 1, cols: 2, gap: 16, ratio: "4/3", dp: "geante", dc: R, rayon: 0, tfo: f("Anton"), dfo: f("Anton"), tg: "400", dg: "400", tm: "uppercase", tt: 40, fim: "nb", vc: V, vo: .86, sv: "image" } },
      ephemeride: { nom: "Éphéméride", mots: "feuilles de calendrier bloc jour arracher", n: 8, s: { bg: A }, c: noir, t: "On y est presque", tc: { color: N, align: "center" }, a: [-520, 190, 1040], d: { vue: "feuilles", mil: 1, cols: 4, pen: 2.5, gap: 34, fond: B, couleur: N, ca: R, sv: "redresse", m: { h: 1, prix: 0, bt: 0 }, tout: 1 } },
      tampons: { nom: "Coups de tampon", mots: "passeport encre cachet voyage visa", n: 8, s: { bg: P }, c: noir, t: "Carnet de voyage", tc: { color: V, align: "center", font: f("Special Elite"), gras: "400" }, a: [-500, 180, 1000], d: { vue: "tampons", mil: 1, cols: 4, gap: 26, couleur: V, sv: "redresse" } },
      pastilles: { nom: "Pastilles", mots: "étiquettes ronds couleur nuage compact", n: 8, t: "Dates à venir", tc: milieu, a: [-460, 180, 920], d: { vue: "pastilles", al: "c", cs: [A, R, B, V], rayon: 60, gap: 14, tt: 24, ttm: 19, pad: 18, sv: "penche" } },
    },
    "Frises": {
      frise: { nom: "Frise", mots: "ligne du temps chronologie verticale", n: 5, t: "La saison", td: [-420, 90, 840], a: [-420, 180, 840], d: { vue: "frise", sv: "glisse", fond: "transparent" } },
      zigzag: { nom: "Frise en zigzag", mots: "alternée gauche droite images vague", n: 4, img: "scene", t: "Le fil des dates", tc: milieu, a: [-520, 190, 1040], d: { vue: "frise", alt: 1, m: { img: 1, txt: 0 }, ratio: "3/2", rayon: 16, ls: "vague", lc: R, lt: 4, ca: R, sv: "image" } },
      horizon: { nom: "À l'horizontale", mots: "ligne du temps défile images flèches", n: 7, img: "scene", t: "La suite", a: [-560, 130, 1120], am: [-165, 76, 330], d: { vue: "horizon", cols: 4, m: { img: 1, txt: 0, prix: 0 }, ratio: "4/3", rayon: 6, lt: 2 } },
      escalier: { nom: "En décalé", mots: "horizontale alternée ligne du temps", n: 8, s: { bg: V }, c: blanc, t: "Chaque étape", tc: blanc, a: [-560, 130, 1120], am: [-165, 76, 330], d: { vue: "horizon", cols: 4, alt: 1, lt: 4, ca: B, kc: A, m: { txt: 0, prix: 0, st: 0 } } },
      chemin: { nom: "Le chemin", mots: "route serpent parcours jeu de l'oie virages", n: 7, t: "Notre route", tc: milieu, a: [-480, 180, 960], d: { vue: "serpent", lt: 5, ls: "points" } },
    },
    "Calendriers": {
      calendrier: { nom: "Calendrier et dates", mots: "mois jours cliquer liste à côté", n: 6, t: "Choisir un jour", d: { vue: "lignes", cal: "cote", kw: 400, kr: 30, m: { prix: 0, st: 0 }, sv: "fond", bst: "fleche" } },
      calimages: { nom: "Calendrier en images", mots: "mois grille photos jours", n: 7, img: "scene", a: [-560, 90, 1120], am: [-165, 50, 330], d: { vue: "pastilles", cal: "haut", cc: "images", kr: 0, al: "c", tt: 18, fond: "transparent", be: 1 } },
      caltitres: { nom: "Grand calendrier", mots: "mois titres dans les jours planning", n: 8, s: { bg: B }, c: noir, a: [-560, 90, 1120], am: [-165, 50, 330], d: { vue: "table", cal: "haut", cc: "titres", tete: false, ca: V, bst: "suite" } },
      annee: { nom: "Toute l'année", mots: "douze mois vue d'ensemble", n: 8, ex: { pas: [20, 34, 16, 41, 27, 33, 48] }, t: "Une année avec nous", tc: milieu, d: { vue: "pastilles", al: "c", cal: "haut", cf: "annee", tt: 18, rayon: 30 } },
      semaine: { nom: "La semaine", mots: "sept jours planning horaires", n: 7, ex: { pas: [1, 1, 2, 1, 2, 3, 2], court: 1 }, t: "Cette semaine", d: { vue: "lignes", nm: 5, cal: "haut", cf: "semaine", cc: "titres", sv: "fond", bst: "suite", m: { prix: 0 } } },
      bande: { nom: "Jour après jour", mots: "bande de jours festival choisir", n: 6, img: "scene", ex: { pas: [1, 2, 1, 1, 2, 1], court: 1 }, t: "Jour après jour", d: { vue: "cartes", nm: 4, cols: 3, cal: "haut", cf: "bande", rayon: 14, m: { txt: 0, prix: 0 }, sv: "souleve" } },
    },
    "Prochaine date": {
      prochaine: { nom: "Prochaine date", mots: "compte à rebours image suivante", n: 1, img: "scene", s: { bg: V }, c: blanc, bords: { haut: { type: "penche", inc: 30 }, bas: { type: "penche", inc: -30 } }, a: [-560, 110, 1120], am: [-165, 70, 330], b: 110, d: { vue: "une", tt: 58, ttm: 36, rayon: 18, fond: "transparent", bf: B, bco: N, ca: A } },
      soir: { nom: "Ce soir en grand", mots: "plein écran affiche image de fond compte à rebours hero ouverture", n: 1, img: "scene", ex: { i: 2 }, e: 1, a: [0, 0, 1280], am: [0, 0, 390], b: 0, bm: 0, c: blanc, d: { vue: "une", deco: "affiche", al: "c", hm: 720, vc: V, ca: B, tt: 110, ttm: 46, rayon: 0, bst: "contour", bco: B, bb: B } },
      bandeau: { nom: "Bandeau de la prochaine date", mots: "bande fine annonce accueil", n: 1, s: { bg: A }, c: noir, bords: { haut: { type: "penche", inc: 20 }, bas: { type: "penche", inc: -20 } }, a: [-560, 50, 1120], am: [-165, 40, 330], b: 50, bm: 40, d: { vue: "lignes", q: "une", ls: "non", pad: 0, tt: 34, ca: N, bf: N, bco: B, ef: N, ec: B, m: { prix: 0, cat: 0 } } },
      billet: { nom: "Un grand billet", mots: "ticket prochaine date objet à poser", n: 1, o: [680, 200, { rot: -2 }], d: { vue: "billets", q: "une", fond: B, couleur: N, deco: "codebarres dents", so: 170, ca: R, bf: N, bco: B } },
      tampon: { nom: "Un coup de tampon", mots: "cachet rond prochaine date objet à poser", n: 1, o: [230, 230, { rot: -12 }], d: { vue: "tampons", q: "une", cols: 1, colsm: 1, couleur: R } },
      feuille: { nom: "Une feuille de calendrier", mots: "éphéméride prochaine date objet à poser", n: 1, o: [260, 330, { rot: 3 }], d: { vue: "feuilles", q: "une", cols: 1, colsm: 1, fond: B, couleur: N, ca: R, m: { prix: 0, bt: 0, etat: 0 }, tout: 1 } },
      defile: { nom: "Dates qui défilent", mots: "bandeau annonce marquee ruban", n: 6, e: 1, s: { bg: A }, c: noir, a: [0, 16, 1280], am: [0, 12, 390], b: 16, bm: 12, d: { vue: "defile", tt: 26, ttm: 19, vit: 70, ca: N } },
      geantes: { nom: "Dates géantes qui défilent", mots: "bandeau énorme typographie marquee", n: 6, e: 1, a: [0, 60, 1280], am: [0, 40, 390], b: 60, bm: 40, d: { vue: "defile", tt: 170, ttm: 76, dt: 170, dtm: 76, xt: 60, vit: 120, deco: "barre", tfo: f("Anton"), dfo: f("Anton"), tg: "400", tm: "uppercase", sv: "" } },
    },
    "Par mois, par ville": {
      mois: { nom: "Mois par mois", mots: "groupes titre à côté", n: 8, t: "La saison", d: { vue: "lignes", nm: 5, grp: "mois", gs: "cote", gt: 40, gcc: A, sv: "fond", m: { st: 0 } } },
      bandes: { nom: "Bandes de mois", mots: "groupes barre couleur tableau", n: 8, t: "Calendrier", a: [-500, 180, 1000], d: { vue: "table", grp: "mois", gs: "bande", tete: false, sv: "glisse", bst: "suite" } },
      debout: { nom: "Le mois debout", mots: "vertical groupes grand titre tourné", n: 7, s: { bg: B }, c: noir, t: "Saison", ts: "t1", tc: noir, a: [-560, 190, 1120], d: { vue: "lignes", nm: 4, grp: "mois", gs: "debout", gt: 84, gcc: V, ca: V, bco: V, sv: "glisse", bst: "suite", m: { prix: 0 } } },
      festival: { nom: "Festival, jour par jour", mots: "programme horaires jours scènes", n: 9, img: "scene", ex: { pas: [0, 0, 1, 0, 0, 1], court: 1 }, t: "Le programme", ts: "t1", a: [-560, 210, 1120], am: [-165, 130, 330], d: { vue: "cartes", nm: 4, grp: "jour", gs: "grand", gt: 64, gcc: R, cols: 3, rayon: 0, fond: "transparent", fd: "ligne", m: { txt: 0 }, sv: "image" } },
      villes: { nom: "Ville par ville", mots: "lieux groupes tournée", n: 8, ex: { de: 0 }, t: "Près de chez vous", d: { vue: "table", nm: 6, grp: "ville", gs: "ligne", gt: 34, tete: false, sv: "titre", m: { ville: 0 }, bst: "suite" } },
      titres: { nom: "Un titre, toutes ses dates", mots: "spectacle séries représentations compact", n: 9, series: 1, t: "Spectacles en tournée", d: { vue: "pastilles", grp: "t", gs: "ligne", gt: 38, m: { t: 0, ville: 1, h: 1, etat: 1 }, tt: 17, gap: 10, rayon: 8, sv: "fond" } },
    },
    "À trier, archives": {
      trier: { nom: "Dates à trier", mots: "filtres catégories villes mois boutons", n: 6, img: "scene", t: "Tout l'agenda", d: { vue: "cartes", nm: 4, cols: 3, rayon: 12, fl: { cat: 1, ville: 1, mois: 1 }, m: { txt: 0 }, sv: "souleve" } },
      chercher: { nom: "Chercher une date", mots: "recherche filtres listes tableau", n: 8, t: "Trouver une date", a: [-500, 180, 1000], d: { vue: "table", nm: 6, fl: { q: 1, ville: 1, mois: 1 }, fls: "listes", n: 12, tete: false, bst: "suite", sv: "fond" } },
      archives: { nom: "Déjà joué", mots: "archives passées années historique", n: 8, ex: { pas: [40, 60, 75, 50] }, t: "Déjà joué", d: { vue: "table", q: "passees", tri: "desc", grp: "annee", gs: "cote", gt: 52, gcc: A, tete: false, m: { h: 0, bt: 0, prix: 0, etat: 0 }, sv: "estompe", vide: "Pas encore de date passée." } },
      lieux: { nom: "On y était", mots: "archives villes lieux texte suivi", n: 8, ex: { pas: [40, 60, 75, 50] }, s: { bg: V }, c: blanc, t: "On y était", tc: { color: A, align: "center" }, a: [-520, 180, 1040], b: 110, d: { vue: "texte", q: "passees", tri: "desc", al: "c", tt: 44, ttm: 26, da: "oui", dm: "num", m: { t: 0, ville: 1 }, vide: "Pas encore de date passée." } },
    },
  };
  /* La hauteur de chaque agenda avec ses dates d'exemple (ordinateur, téléphone), mesurée par outils/modeles/agendas.js : la section naît à la
     bonne taille, même sur l'appareil qu'on ne regarde pas. */
  const HAUTS = {
    lignes: [665, 1366], images: [796, 1968], couleurs: [562, 1228], ombre: [602, 1567], tableau: [567, 1119], machine: [487, 1045], gros: [1122, 1287], plis: [641, 921], tournee: [647, 910],
    departs: [286, 592], phrase: [752, 708], carnet: [897, 1428], billets: [698, 1213], cirque: [374, 976], cartes: [1018, 2066], photos: [1078, 2173], defilent: [691, 690], premiere: [1134, 2272],
    couchees: [725, 2141], affiches: [480, 2340], collees: [933, 1944], immenses: [904, 1747], ephemeride: [743, 1499], tampons: [487, 686], pastilles: [306, 625], frise: [1634, 2260], zigzag: [2100, 1889],
    horizon: [542, 531], escalier: [342, 318], chemin: [1355, 1496], calendrier: [819, 1705], calimages: [904, 792], caltitres: [1202, 1571], annee: [602, 1621], semaine: [1352, 1710], bande: [1349, 2587],
    prochaine: [538, 748], soir: [720, 720], bandeau: [91, 217], billet: [160, 282], tampon: [230, 230], feuille: [257, 257], defile: [31, 23], geantes: [204, 91], mois: [1180, 1466],
    bandes: [807, 1536], debout: [1408, 1639], festival: [1928, 2541], villes: [1263, 1480], titres: [443, 859], trier: [1313, 2735], chercher: [553, 1187], archives: [477, 1010], lieux: [232, 275] };

  const voulues = passe => agendaVivantes().filter(x => agendaPasse(x) === passe);
  function dates(M) {                  // celles du site, s'il en a ; sinon des exemples
    const passe = M.d.q === "passees", l = voulues(passe); if (l.length) return Object.assign({ source: "site" }, l.length > 12 && !M.d.n && !M.d.defil && !M.d.cal && !M.d.grp && !/^(une|defile|texte|horizon|departs)$/.test(M.d.vue) ? { n: 9 } : {});
    const items = AGENDA.exemples(M.n, Object.assign({ images: !!M.img, genre: M.img, passe }, M.ex));
    if (M.series) { const T = items.slice(0, 3); items.forEach((x, i) => { const q = T[Math.floor(i / 3)], v = AGENDA.exemples(1, { de: i })[0]; x.t = ["Soirée d'ouverture", "La grande traversée", "Sous le chapiteau"][Math.floor(i / 3)]; delete x.st; x.ville = v.ville; x.lieu = v.lieu; if (i % 4 === 2) x.etat = "complet"; else delete x.etat; void q; }); }
    return { items };
  }
  const dessin = M => { const d = copie(M.d); ["tfo", "dfo"].forEach(k => { if (d[k] === "titres") d[k] = policeDe("h1,h2"); }); return d; };      // « titres » : la police des titres du site
  const allure = M => Object.assign(texteSec(), copie(M.c || {}));
  function fait(k, M) {
    const d = Object.assign(dessin(M), dates(M)), [h, hm] = HAUTS[k] || [420, 700]; d.mod = "agenda-" + k;
    const polices = l => mbPolicesDe([{ font: d.tfo }, { font: d.dfo }, M.c || {}, M.tc || {}].concat(l || []));
    if (M.o) { polices(); return { sorte: "objet", type: "agenda", data: d, w: M.o[0], h: M.o[1], g: copie(M.o[2]), c: allure(M), nom: M.nom }; }
    const [x, y, w] = M.a || [-560, 180, 1120], [xm, ym, wm] = M.am || [-165, 124, 330], o = M.plus ? M.plus() : [];
    if (M.t) o.push(mdTexte(M.t, secC(...(M.td || [-560, 84, 1120]), copie(M.tg || {})), secC(...(M.tm || [-165, 50, 330]), copie(M.tgm || {})), M.ts || "t2", copie(M.tc || {}), "Titre"));
    o.push(["agenda", d, M.e ? secE(y, { ha: h }) : secC(x, y, w, { ha: h }), M.e ? secEm(ym, { ha: hm }) : secC(xm, ym, wm, { ha: hm }), allure(M), M.nom]); polices();
    return { sorte: "section", h: y + h + (M.b == null ? 90 : M.b), hm: ym + hm + (M.bm == null ? 60 : M.bm), alias: M.nom, c: copie(M.s || {}), bords: M.bords && copie(M.bords), objets: o };
  }
  Object.keys(G).forEach(g => ajouteModeles("Agenda", Object.keys(G[g]).map((k, i) => { const M = G[g][k]; return { id: "agenda-" + k, nom: M.nom, mots: "agenda dates calendrier programme " + M.mots, ex: i, agenda: () => dessin(M), fait: () => fait(k, M) }; }), g));
  return { G, HAUTS };
})();
