/* Origami Atelier : les modèles — les menus, suite : ceux qui se servent de tout ce qu'un menu sait faire (elements-menu.js) : effets au survol,
   symboles, découpes, grands panneaux, images, volets ☰, barres épinglées à l'écran. Rangés par groupes dans « Menus et repères ».
   Un modèle : { nom, mots, w, h, d (ses réglages), l (ce qu'on fait de ses liens), g, c, gd, gm, gt (ses places), type, vue, commun, sansBurger }.
   Ses liens sont ceux du menu du site (liensModele) ; les images, celles du site, sinon des exemples (imagesModele). */
"use strict";
const MNM = (() => {
  const A = "#9781ff", V = "#281467", R = "#ed11ff", N = "#0b0a10", B = "#ffffff";
  const syms = l => { const pris = new Set(); return l.map((x, i) => { let s = x.ic || symbolePour(x.l, i); if (!x.ic && pris.has(s)) s = symbolePour("", i); pris.add(s); return Object.assign(x, { ic: s }); }); };      // jamais deux fois le même
  const bout = n => l => { l.slice(-n).forEach((x, i) => { x.bt = 1; if (!i) x.dr = 1; }); return l; };
  const images = l => { const s = imagesModele(l.length); return l.map((x, i) => Object.assign(x, { img: x.img || s[i] })); };
  const PHRASES = [[/accueil|home/i, "Retour au début"], [/propos|qui |compagnie|équipe/i, "Notre histoire, nos envies"], [/projet|spectacle|création/i, "Ce que nous faisons"], [/agenda|date|tourn/i, "Les prochaines dates"], [/contact|écri/i, "Écrivez-nous"], [/atelier|stage/i, "Venir essayer"], [/presse|pro/i, "Dossier et photos"], [/billet|réserv/i, "Prendre sa place"]];
  const phrases = l => l.map(x => Object.assign(x, { p: x.p || (PHRASES.find(p => p[0].test(x.l || "")) || [0, "Quelques mots en plus"])[1] }));
  const court = n => l => l.length > n ? l.slice(0, n) : l;      // une barre étroite : les premiers liens seulement
  /* Un lien qui ouvre un grand panneau : celui du site qui a le plus de sous-liens, sinon un exemple à remplir. */
  const panneau_ = (genre, n) => l => {
    let x = l.slice().sort((a, b) => (b.sous || []).length - (a.sous || []).length)[0];
    if (!x || (x.sous || []).length < 3) {
      x = { l: "Découvrir", href: "#", sous: genre === "images" ? ["Premier projet", "Deuxième projet", "Troisième projet"].slice(0, n || 3).map(t => ({ l: t, href: "#" }))
        : [{ l: "La maison", tt: 1 }, { l: "Notre histoire", href: "#" }, { l: "L'équipe", href: "#" }, { l: "Les partenaires", href: "#" }, { l: "À voir", tt: 1 }, { l: "Spectacles", href: "#" }, { l: "Photos", href: "#" }, { l: "Vidéos", href: "#" }, { l: "Venir", tt: 1 }, { l: "Les dates", href: "#" }, { l: "Billetterie", href: "#" }, { l: "Accès", href: "#" }] };
      l = [l[0], x, ...l.slice(1, 4)];
    }
    if (genre === "images") { const s = imagesModele(x.sous.length, { i: 1 }); x.sous.forEach((y, i) => { if (!y.tt) y.img = y.img || s[i]; }); }
    if (genre === "symboles") x.sous = x.sous.filter(y => !y.tt).slice(0, 6).map((y, i) => Object.assign(y, { ic: y.ic || symbolePour(y.l, i), p: y.p || "Une petite phrase pour dire ce qu'on y trouve" }));
    return l;
  };
  /* Un volet en colonnes : des sous-liens d'exemple pour les liens qui n'en ont pas, quand le site n'a pas de sous-menus. */
  const SOUS = [[/accueil|home/i, ["Actualités", "Infolettre"]], [/propos|qui |compagnie|équipe/i, ["Notre histoire", "L'équipe", "Les partenaires"]], [/projet|spectacle|création/i, ["En tournée", "En création", "Archives"]], [/agenda|date|tourn/i, ["Ce mois-ci", "Toutes les dates"]], [/contact|écri/i, ["Nous écrire", "Accès", "Presse"]]];
  const etoffe = l => l.some(x => (x.sous || []).length) ? l : l.slice(0, 4).map((x, i) => Object.assign(x, { sous: (SOUS.find(s => s[0].test(x.l || "")) || SOUS[i % SOUS.length])[1].map(t => ({ l: t, href: "#" })) }));
  const suite = (...f) => l => f.reduce((x, g) => g(x), l);
  /* Le ☰ du téléphone, quand le menu a sa place en ligne sur ordinateur : un volet assorti. */
  const tel = { burger: "m", bt: 46, volet: "haut", vd: "rangs", vt: 26, vr: 0 };
  const vif = { burger: "toujours", bt: 50, be: 2 }, rond = { bf: B, bc: N, br: 30 };
  const mail = () => mailDuSite() || "bonjour@exemple.ch";

  const G = {
    "En ligne": {
      bouton: { nom: "Dernier lien en bouton", mots: "appel action réserver contact bouton à droite", w: 980, h: 52, l: bout(1), d: { ...tel, gap: 30, ef: "centre", ec: A, lkr: 99 }, g: { fs: 16 } },
      deuxBoutons: { nom: "Deux boutons au bout", mots: "contour appel action", w: 1000, h: 52, l: l => bout(2)(l.length < 5 ? l.concat([{ l: "Billetterie", href: "#" }]) : l), d: { ...tel, gap: 26, lkf: "#ffffff00", lkc: B, lke: 2, lkb: A, lkfs: A, lkcs: N, lkr: 6, ef: "fleche", ec: A }, g: { fs: 16 } },
      numeros: { nom: "Numéroté", mots: "chiffres 01 02 éditorial architecte", w: 860, h: 44, d: { ...tel, num: "01", nc: A, gap: 44, ef: "centre" }, g: { fs: 14 }, c: { maj: "uppercase", ls: 1.5, gras: "600" } },
      symboles: { nom: "Symbole et mot", mots: "icônes pictogrammes", w: 820, h: 46, l: syms, d: { ...tel, gap: 32, ef: "symbole", ec: A, icc: A, ict: 20 }, g: { fs: 16 } },
      dessus: { nom: "Symbole dessus", mots: "icônes pictogrammes application", w: 640, h: 78, l: syms, d: { ...tel, gap: 34, icp: "h", ict: 27, ef: "symbole", ec: A, px: 6, py: 4, al: "c" }, g: { fs: 13 } },
      seuls: { nom: "Symboles seuls", mots: "icônes sans mots bulle nom au passage minimal", w: 380, h: 58, l: syms, d: { gap: 6, icp: "seul", icb: "b", ict: 22, px: 14, py: 12, rayon: 40, fs: A, cs: N, al: "c", sf: V }, g: { fs: 16 }, c: { bg: "#ffffff12", rayon: 60 } },
      contour: { nom: "Cases au trait", mots: "contour bordure carré net", w: 820, h: 50, d: { ...tel, gap: 10, px: 20, py: 10, lbe: 1, lbc: "#ffffff80", fs: B, cs: N, fa: B, ca: N }, g: { fs: 15 } },
      egales: { nom: "Cases égales", mots: "toute la largeur barre grille répartis", w: 1120, h: 62, d: { ...tel, gap: 0, eg: 1, py: 18, lbe: 1, lbc: "#ffffff4d", ef: "monte", cs: N }, g: { fs: 14 }, c: { maj: "uppercase", ls: 2 } },
      verre: { nom: "Barre de verre", mots: "givre flou transparent dépoli glass", w: 760, h: 64, l: bout(1), d: { ...tel, gap: 6, px: 16, py: 9, rayon: 40, fs: "#ffffff26", lkf: B, lkc: N, lkfs: A }, g: { fs: 15, pad: 8 }, c: { bg: "#ffffff1f", bflou: 14, rayon: 60, bd: { e: 1, c: "#ffffff45" } } },
      neon: { nom: "Enseigne au néon", mots: "lumineux brillant nuit lueur", w: 760, h: 56, d: { ...tel, gap: 20, px: 18, py: 9, rayon: 8, lbe: 2, lbc: R, lom: "douce", lomc: R + "99", c: B, ef: "lueur", ec: R, al: "c" }, g: { fs: 17 }, c: { ls: 1 } },
      tickets: { nom: "Tickets", mots: "billets théâtre cirque de travers", w: 840, h: 64, d: { ...tel, gap: 16, px: 24, py: 13, lf: A, c: N, cs: N, fs: B, dc: "ticket", tw: 2, ef: "souleve" }, g: { fs: 16 }, c: { gras: "700" } },
      papier: { nom: "Papier découpé", mots: "collage bancal de travers tordu", w: 840, h: 74, d: { ...tel, gap: 12, px: 22, py: 12, lf: B, c: N, cs: N, fs: A, dc: "dechire", tw: 2.5, twd: 8 }, g: { fs: 17 }, c: { gras: "700" } },
      biseaux: { nom: "Biseaux", mots: "trapèzes diagonale angle", w: 860, h: 50, d: { ...tel, gap: 2, px: 30, py: 12, lf: V, c: B, fs: A, cs: N, fa: A, ca: N, dc: "biseaux" }, g: { fs: 15 }, c: { gras: "600" } },
      fleches: { nom: "Étapes", mots: "flèches chemin étapes parcours", w: 860, h: 50, d: { ...tel, gap: 0, px: 32, py: 13, lf: "#ffffff1f", fs: A, cs: N, fa: A, ca: N, dc: "fleche" }, g: { fs: 15 } },
      rubans: { nom: "Rubans", mots: "fanion banderole fête", w: 860, h: 54, d: { ...tel, gap: 14, px: 34, py: 11, lf: R, c: B, fs: V, cs: B, dc: "ruban", tw: 1.5 }, g: { fs: 16 }, c: { gras: "700", maj: "uppercase", ls: 1 } },
      touches: { nom: "Touches", mots: "relief bouton clavier brutaliste ombre dure", w: 800, h: 58, d: { ...tel, gap: 16, px: 20, py: 10, rayon: 10, lf: B, c: N, cs: N, fs: A, ef: "enfonce", ec: A }, g: { fs: 15 }, c: { gras: "700" } },
      crochets: { nom: "Entre crochets", mots: "machine à écrire mono code typewriter", w: 860, h: 42, d: { ...tel, gap: 30, pre: "[", suf: "]", ef: "ecrit", cs: A }, g: { fs: 15 }, c: { font: '"Space Mono"' } },
      terminal: { nom: "Terminal", mots: "code ordinateur pixel vert mono", w: 860, h: 46, d: { ...tel, gap: 28, pre: "~/", c: "#39ff14", cs: N, fs: "#39ff14", px: 6, py: 3 }, g: { fs: 15 }, c: { font: '"JetBrains Mono"', bg: "#050805" } },
      phrases: { nom: "Mot et petite phrase", mots: "sous-titre description deux lignes", w: 1060, h: 70, l: phrases, d: { ...tel, gap: 46, pt: 74, ef: "centre", ec: A, py: 8 }, g: { fs: 18 }, c: { gras: "600" } },
      affiche: { nom: "Affiche", mots: "grand condensé gras display titre", w: 1000, h: 70, d: { ...tel, gap: 36, sep: "/", ef: "penche", cs: A }, g: { fs: 42 }, c: { font: '"Bebas Neue"', ls: 1 } },
      manuscrit: { nom: "Écrit à la main", mots: "manuscrit feutre carnet dessiné", w: 820, h: 56, d: { ...tel, gap: 38, ef: "vague", ec: R, ee: 3, tw: 1.5 }, g: { fs: 30 }, c: { font: '"Caveat"', gras: "700" } },
      ariane: { nom: "Fil d'Ariane", mots: "chemin de page breadcrumb où suis-je retour", w: 420, h: 30, l: l => [l[0] && Object.assign({}, l[0], { sous: undefined }) || { l: "Accueil", href: "index.html" }, { l: "Spectacles", href: "#" }, { l: "Cette page", href: "#" }], d: { gap: 30, sep: "›", c: "#ffffffb3", cs: A, icp: "", ef: "" }, g: { fs: 14 } },
    },
    "Animés au survol": {
      centre: { nom: "Trait du milieu", mots: "souligné animation", d: { ef: "centre", ec: A, ee: 3, gap: 38 } },
      double: { nom: "Deux traits", mots: "dessus dessous lignes", d: { ef: "double", ec: A, gap: 38, py: 8 } },
      cadre: { nom: "Cadre qui se dessine", mots: "bordure rectangle", d: { ef: "cadre", ec: A, gap: 10, px: 18, py: 10 } },
      crochetsA: { nom: "Crochets", mots: "parenthèses viseur", d: { ef: "crochets", ec: A, gap: 40 } },
      point: { nom: "Point", mots: "rond dessous", d: { ef: "point", ec: A, gap: 38, py: 10 } },
      fleche: { nom: "Flèche", mots: "aller lien", d: { ef: "fleche", ec: A, gap: 46 } },
      surligneur: { nom: "Surligneur", mots: "fluo marqueur feutre", d: { ef: "epais", ec: R, gap: 36 }, c: { gras: "700" } },
      vague: { nom: "Vague", mots: "ondulé souligné", d: { ef: "vague", ec: A, ee: 3, gap: 38 } },
      monte: { nom: "Fond qui monte", mots: "remplir couleur", d: { ef: "monte", ec: A, cs: N, gap: 6, px: 18, py: 10 } },
      glisse: { nom: "Fond qui glisse", mots: "remplir couleur gauche", d: { ef: "glisse", ec: A, cs: N, gap: 6, px: 18, py: 10 } },
      pastilleA: { nom: "Pastille qui gonfle", mots: "rond capsule", d: { ef: "pastille", ec: A, cs: N, gap: 10, px: 16, py: 8 } },
      roule: { nom: "Mots qui roulent", vig: { temps: 190 }, mots: "défiler vertical lettres", d: { ef: "roule", ec: A, gap: 38 }, c: { gras: "600" } },
      rideau: { nom: "Couleur qui passe", vig: { temps: 150 }, mots: "remplir lettres balayage", d: { ef: "rideau", ec: A, gap: 38 }, c: { gras: "700" } },
      creuses: { nom: "Lettres creuses", mots: "contour vide outline grand", w: 980, h: 64, d: { ef: "contour", ec: A, gap: 40 }, g: { fs: 40 }, c: { font: '"Anton"', maj: "uppercase", ls: 1 } },
      ombre: { nom: "Ombre dure", mots: "relief rétro décalé", w: 900, h: 58, d: { ef: "ombre", ec: A, gap: 40 }, g: { fs: 32 }, c: { font: '"Anton"', maj: "uppercase" } },
      lueurA: { nom: "Lueur", mots: "néon lumière", d: { ef: "lueur", ec: R, gap: 38 } },
      glitch: { nom: "Glitch", vig: { temps: 90 }, mots: "bug décalage écran", d: { ef: "glitch", ec: R, gap: 40 }, c: { gras: "700", maj: "uppercase" } },
      tourne: { nom: "Mots qui se retournent", vig: { temps: 80 }, mots: "pirouette rotation 3d", d: { ef: "tourne", cs: A, gap: 38 }, c: { gras: "600" } },
      tremble: { nom: "Tremblement", vig: { temps: 64 }, mots: "secoue vibre", d: { ef: "tremble", cs: A, gap: 38 }, c: { gras: "700" } },
      saute: { nom: "Petit saut", vig: { temps: 180 }, mots: "rebond joyeux", d: { ef: "saute", cs: A, gap: 36 }, c: { gras: "700" } },
      espace: { nom: "Lettres qui s'écartent", mots: "espacement capitales", d: { ef: "espace", cs: A, gap: 44 }, c: { maj: "uppercase", ls: 1 }, g: { fs: 15 } },
      efface: { nom: "Les autres s'effacent", mots: "focus discret", d: { ef: "efface", gap: 38 } },
      floute: { nom: "Les autres se floutent", mots: "flou focus", d: { ef: "floute", gap: 38 } },
      dock: { nom: "Symboles qui grossissent", mots: "dock mac icônes", w: 420, h: 66, l: syms, d: { ef: "dock", icp: "seul", icb: "h", ict: 30, gap: 4, px: 11, py: 11, al: "c", sf: V }, g: { fs: 16 }, c: { bg: "#ffffff1f", bflou: 12, rayon: 22 } },
    },
    "Panneaux et images": {
      colonnes: { nom: "Panneau en colonnes", mots: "méga menu grand sous-menu titres", w: 760, h: 46, l: panneau_("colonnes"), d: { ...tel, vd: "", vs: 1, gap: 34, ef: "centre", ec: A, sd: "colonnes", sl: 640, sn: 3, sp: 28, sg: 20, sr: 12, sf: V, sc: B, sq: "descend", fl: "chevron" }, g: { fs: 16 } },
      panneauImages: { nom: "Panneau d'images", mots: "méga menu grand sous-menu photos", w: 760, h: 46, l: panneau_("images"), d: { ...tel, vd: "", vs: 1, gap: 34, ef: "centre", ec: A, sd: "cartes", sl: 720, sn: 3, sp: 20, sg: 14, sr: 14, sf: B, sc: N, sq: "zoom", fl: "chevron" }, g: { fs: 16 } },
      panneauSymboles: { nom: "Panneau à symboles", mots: "méga menu icônes phrases services", w: 760, h: 46, l: panneau_("symboles"), d: { ...tel, vd: "", vs: 1, gap: 34, ef: "point", ec: A, sd: "colonnes", sl: 620, sn: 2, sp: 20, sg: 6, sr: 16, sf: N, sc: B, sbe: 1, sbc: "#ffffff33", sq: "fondu", fl: "plus", icc: A, ict: 24 }, g: { fs: 16 } },
      cartes: { nom: "Cartes", mots: "images photos tuiles grille accueil", w: 1120, h: 250, l: l => images(court(4)(l)), d: { pr: "cartes", pn: 4, pnm: 2, gap: 16, px: 18, py: 14, rayon: 14, prv: "#0b0a10cc" }, g: { fs: 22 }, c: { gras: "700" } },
      cartesDebout: { nom: "Grandes affiches", mots: "images photos debout portrait accueil", w: 1120, h: 380, l: l => images(court(4)(l)), d: { pr: "cartes", pn: 4, pnm: 2, prr: "3/4", gap: 6, px: 20, py: 18, prv: "#0b0a10cc", num: "01", nc: B }, g: { fs: 30 }, c: () => ({ font: policeDe("h1,h2") }) },
      tuiles: { nom: "Tuiles à symboles", mots: "cases couleurs pictogrammes application boutons", w: 760, h: 170, l: l => syms(court(4)(l)), d: { pr: "cartes", pn: 4, pnm: 2, gap: 12, px: 18, py: 18, rayon: 18, lf: V, c: B, fs: A, cs: N, ict: 34, pri: "dessous", icc: "" }, g: { fs: 18 }, c: { gras: "700" } },
      bandes: { nom: "Bandes qui s'ouvrent", mots: "accordéon images photos colonnes", w: 1120, h: 440, l: l => phrases(images(court(5)(l))), d: { pr: "bandes", gap: 6, px: 24, py: 24, prv: "#0b0a10cc" }, g: { fs: 28, h: 440 }, c: { gras: "700" } },
      bandesPenchees: { nom: "Bandes penchées", mots: "diagonale accordéon images photos tordu", w: 1180, h: 440, l: l => phrases(images(court(5)(l))), d: { pr: "bandes", pra: 9, gap: 8, px: 26, py: 26, prv: "#0b0a10cc" }, g: { fs: 28, h: 440 }, c: { gras: "700" } },
      listeImages: { nom: "Liste à image", mots: "éditorial grands titres photo au passage", w: 1040, h: 430, l: l => phrases(images(court(5)(l))), d: { pr: "rangs", num: "01", nc: A, cs: A, lbc: "#ffffff40", py: 16, prl: 260 }, g: { fs: 44 }, c: () => ({ font: policeDe("h1,h2") }) },
    },
    "☰ et son volet": {
      cercle: { nom: "Cercle", mots: "burger plein écran rond s'ouvre", d: { ...rond, volet: "cercle", vf: A, vc: N, va: B, vt: 60, vg: 14, vj: "c", vv: "m", vq: "cascade", vh: "efface" } },
      rideaux: { nom: "Deux rideaux", mots: "burger plein écran théâtre scène", d: { bl: "Menu", volet: "rideau", vf: V, vc: B, va: A, vt: 62, vg: 14, vj: "c", vv: "m", vh: "penche" } },
      bandesV: { nom: "Bandes", mots: "burger plein écran stores colonnes", d: { bs: "deux", volet: "bandes", vf: R, vc: B, va: N, vt: 64, vg: 12, vj: "g", vv: "b", vh: "roule", vm: 80 }, c: { gras: "700" } },
      diagonale: { nom: "En diagonale", mots: "burger plein écran biais tordu", d: { bs: "bancal", volet: "diagonale", vf: A, vc: N, va: B, vt: 74, vg: 4, vj: "g", vv: "m", vq: "tombe", vh: "italique" }, c: () => ({ font: policeDe("h1,h2") }) },
      titres: { nom: "Grands titres numérotés", mots: "burger plein écran éditorial sommaire", d: { bl: "Menu", blg: 1, bs: "court", volet: "plein", vf: N, vc: B, va: A, vt: 66, vg: 10, vj: "g", vv: "m", vd: "rangs", num: "01", nc: A, vq: "masque", vm: 72 }, c: () => ({ font: policeDe("h1,h2") }) },
      image: { nom: "Liste et image", mots: "burger plein écran photo au passage", l: images, d: { ...rond, volet: "fondu", vf: N, vc: B, va: A, vt: 54, vg: 8, vj: "g", vd: "images", vq: "cote", vh: "efface", vm: 64 }, c: { gras: "600" } },
      cartesV: { nom: "Cartes", mots: "burger plein écran images grille", l: images, d: { bs: "grille", bt: 50, volet: "fondu", vf: N, vc: B, va: A, vt: 24, vg: 22, vj: "g", vd: "cartes", vq: "cascade", vm: 72 } },
      haut: { nom: "Du haut, en colonnes", mots: "burger tiroir infos adresse", l: etoffe, d: { bl: "Menu", volet: "haut", vf: V, vc: B, va: A, vt: 28, vg: 16, vj: "g", vd: "colonnes", vq: "flou", vh: "centre", vm: 56 } },
      flou: { nom: "Fondu flou", mots: "burger verre givre plein écran transparent", d: { bs: "points", volet: "fondu", vfl: 18, vf: N + "b3", vc: B, va: A, vt: 52, vg: 18, vj: "c", vv: "m", vq: "flou", vh: "lueur", vec: A } },
      infos: { nom: "Menu et coordonnées", mots: "burger côté adresse téléphone mail contact", d: { bl: "Menu", bs: "deux", vl: 460, vf: B, vc: N, va: "#5b3df0", vt: 36, vg: 12, vj: "g", vv: "h", vtl: "Où aller ?", vq: "cote", vh: "fleche", vm: 46 }, avec: d => { d.vp = `${mail()}\n+41 22 000 00 00\nRue de l'Exemple 1, 1200 Genève`; } },
      symbolesV: { nom: "Volet à symboles", mots: "burger application icônes liste", l: suite(syms, phrases), d: { bf: A, bc: N, br: 14, vl: 400, volet: "gauche", vf: N, vc: B, va: A, icc: A, vt: 24, vg: 20, vj: "g", vq: "cascade" } },
      carte: { nom: "Petite carte", mots: "burger menu déroulant bulle coin", d: { ...rond, volet: "coin", vf: B, vc: N, va: "#5b3df0", vt: 21, vg: 10, vr: 20, vl: 280, vj: "g", vh: "glisse", vec: A } },
      mot: { nom: "Le mot MENU", mots: "burger texte sans traits", w: 120, d: { bs: "mot", bl: "Menu", volet: "cercle", vf: R, vc: B, va: N, vt: 72, vg: 6, vj: "c", vv: "m", vq: "masque", vh: "contour" }, g: { fs: 17 }, c: { maj: "uppercase", ls: 4, gras: "700" } },
      plus: { nom: "Un plus qui tourne", mots: "burger croix rond", d: { bs: "plus", bf: R, bc: B, br: 60, bt: 56, volet: "bas", vf: N, vc: B, va: A, vt: 30, vg: 10, vr: 28, vj: "c", vh: "souleve", vq: "cascade" } },
    },
    "Sur le côté de l'écran": {
      railSymboles: { nom: "Rail de symboles", mots: "barre latérale gauche icônes application fixe", l: suite(court(7), syms), w: 72, h: 360, d: { sens: "v", th: 1, icp: "seul", icb: "d", ict: 23, gap: 4, px: 14, py: 14, rayon: 14, fs: A, cs: N, fa: A, ca: N, al: "c", sf: V }, g: { fs: 16, pad: 8 }, c: { bg: "#15131dcc", bflou: 12, rayon: 24 }, gd: { fixe: "mg", x: 16, w: 72 }, gm: { fixe: "bc", tl: true, tm: 12, h: 60, pad: 6 }, commun: 1 },
      colonne: { nom: "Colonne sur toute la hauteur", mots: "barre latérale gauche sidebar tableau de bord application", l: suite(syms, bout(1)), w: 240, h: 500, d: { sens: "v", ict: 21, gap: 4, px: 16, py: 12, rayon: 10, fs: "#ffffff1f", fa: A, ca: N, eg: 0, burger: "m", bt: 48, bf: V, br: 12, volet: "gauche", vf: V, vt: 26, lkr: 10, al: "" }, g: { fs: 16, pad: 18 }, c: { bg: V, gras: "500" }, gd: { fixe: "mg", th: true, w: 240 }, gm: { fixe: "hg", x: 14, y: 14, w: 64, pad: 0 }, commun: 1 },
      ongletsDebout: { nom: "Onglets debout", mots: "intercalaires classeur bord droit vertical", l: court(5), w: 44, h: 460, d: { sens: "v", tv: "g", gap: 6, px: 12, py: 18, lf: A, c: N, cs: B, fs: V, rayon: 0, ef: "", sa: "d", burger: "m", bt: 50, bf: A, bc: N, volet: "droite", vf: A, vc: N, va: B, vt: 30, vg: 12, vq: "cote" }, g: { fs: 14 }, c: { gras: "700", maj: "uppercase", ls: 1.5 }, gd: { fixe: "md", w: 44 }, gm: { fixe: "md", w: 50, h: 50 }, commun: 1 },
      debout: { nom: "Mots debout à gauche", mots: "vertical bord discret marge", l: court(5), w: 34, h: 480, d: { sens: "v", tv: "g", gap: 26, px: 6, py: 4, c: B, cs: A, ca: A, ef: "efface", burger: "m", bt: 50, bf: N, bc: B, br: 30, volet: "gauche", vf: N, vc: B, va: A, vt: 26, vg: 14, vq: "cascade" }, g: { fs: 13 }, c: { maj: "uppercase", ls: 3, gras: "600" }, gd: { fixe: "mg", x: 18, w: 34 }, gm: { fixe: "bg", x: 16, y: -16, w: 50, h: 50 }, commun: 1 },
      menuDebout: { nom: "MENU debout", mots: "burger vertical bord languette", w: 130, h: 44, d: { burger: "toujours", bs: "mot", bl: "Menu", bt: 44, bf: A, bc: N, volet: "droite", vl: 420, vf: A, vc: N, va: B, vt: 38, vg: 10, vq: "cote", vh: "italique", vj: "g", vv: "m" }, g: { fs: 14 }, c: { maj: "uppercase", ls: 3, gras: "700" }, gd: { fixe: "md", rot: -90, x: 43, w: 130 }, gm: { fixe: "md", rot: -90, x: 43, w: 130 }, commun: 1 },
      coin: { nom: "Petit coin de menu", mots: "carte flottante bas droite", l: suite(court(6)), w: 150, h: 52, d: { burger: "toujours", bl: "Menu", bt: 50, bf: N, bc: B, br: 30, volet: "coin", vf: N, vc: B, va: A, vt: 22, vg: 10, vr: 22, vl: 300, vh: "point", vec: A, vj: "g" }, g: { fs: 15 }, c: { gras: "600", rayon: 30, omb: { x: 0, y: 8, f: 26, c: "#00000080" } }, gd: { fixe: "bd", x: -24, y: -24, w: 150 }, gm: { fixe: "bd", x: -16, y: -16, w: 130 }, commun: 1 },
    },
    "En bas du téléphone": {
      barreTel: { nom: "Barre de symboles", mots: "téléphone application onglets bas icônes", vue: "m", l: suite(court(5), syms), w: 390, h: 66, d: { icp: "h", ict: 23, eg: 1, gap: 0, py: 9, fa: "#00000000", ca: A, ef: "symbole", ec: A }, g: { fs: 11 }, c: { bg: N, bd: { e: 1, c: "#ffffff26", b: false, g: false, d: false } }, gd: { hide: true }, gt: "m", gm: { fixe: "bc", tl: true, fs: 11 }, commun: 1 },
      capsuleTel: { nom: "Capsule flottante", mots: "téléphone pilule bas arrondi verre", vue: "m", l: suite(court(4), syms), w: 320, h: 60, d: { icp: "seul", icb: "h", ict: 23, eg: 1, gap: 2, px: 4, py: 13, rayon: 40, fa: A, ca: N, fs: "#ffffff26", sf: V }, g: { fs: 14, pad: 6 }, c: { bg: "#15131de6", bflou: 14, rayon: 60, omb: { x: 0, y: 8, f: 26, c: "#00000080" } }, gd: { hide: true }, gt: "m", gm: { fixe: "bc", tl: true, fs: 14, tm: 14 }, commun: 1 },
      centreTel: { nom: "Bouton relevé au milieu", mots: "téléphone application action ajouter réserver", vue: "m", l: l => { l = syms(l.slice(0, 4)); l.splice(2, 0, { l: "Réserver", href: "#", ic: "billet", bt: 1 }); return l; }, w: 390, h: 68, d: { icp: "h", ict: 22, eg: 1, gap: 0, py: 9, ca: A, lkr: 99, lkh: 20, lkf: R, lkc: B }, g: { fs: 11 }, c: { bg: V }, gd: { hide: true }, gt: "m", gm: { fixe: "bc", tl: true, fs: 11 }, commun: 1, serre: 1 },
      textesTel: { nom: "Barre de mots", mots: "téléphone défiler du doigt sobre", vue: "m", w: 390, h: 52, d: { def: true, gap: 6, px: 14, py: 9, rayon: 30, fa: A, ca: N }, g: { fs: 15, pad: 8 }, c: { bg: N, gras: "600" }, gd: { hide: true }, gt: "m", gm: { fixe: "bc", tl: true, fs: 15 }, commun: 1 },
      tiroirTel: { nom: "☰ rond et son tiroir", mots: "téléphone burger pouce bas droite", vue: "m", l: syms, w: 62, h: 62, d: { burger: "toujours", bs: "deux", bt: 60, be: 3, bf: A, bc: N, br: 60, volet: "bas", vf: N, vc: B, va: A, icc: A, vt: 24, vg: 6, vr: 26, vd: "rangs", vq: "cascade" }, g: { fs: 16 }, c: { rayon: 60, omb: { x: 0, y: 8, f: 24, c: "#00000080" } }, gd: { hide: true }, gt: "m", gm: { fixe: "bd", x: -16, y: -18, w: 60 }, commun: 1 },
      appelTel: { nom: "Deux grands boutons", mots: "téléphone appeler réserver action contact bas", vue: "m", l: () => [{ l: "Appeler", href: "tel:+41220000000", ic: "telephone" }, { l: "Réserver", href: "#", ic: "billet" }], w: 390, h: 60, d: { eg: 1, gap: 8, px: 10, py: 15, rayon: 14, lf: A, c: N, ict: 20 }, g: { fs: 16, pad: 8 }, c: { bg: N, gras: "700" }, gd: { hide: true }, gt: "m", gm: { fixe: "bc", tl: true, fs: 16 }, commun: 1 },
    },
    "Repères de la page": {
      points: { nom: "Points", mots: "défilement sections côté ronds navigation latérale dots", type: "reperes", w: 30, h: 160, d: { sorte: "", t: 11, gap: 6, ca: A }, gd: { fixe: "md", x: -24 }, gm: { fixe: "md", x: -6 } },
      traits: { nom: "Traits", mots: "défilement sections côté lignes", type: "reperes", w: 40, h: 160, d: { sorte: "traits", t: 18, gap: 4, ca: A }, gd: { fixe: "md", x: -18 }, gm: { fixe: "md", x: -6 } },
      chiffres: { nom: "Numéros", mots: "défilement sections côté chiffres", type: "reperes", w: 44, h: 200, d: { sorte: "numeros", gap: 10, ca: A }, g: { fs: 15 }, gd: { fixe: "mg", x: 20 }, gm: { hide: true } },
      titresPage: { nom: "Sommaire de la page", mots: "titres parties table des matières", type: "reperes", w: 220, h: 220, d: { sorte: "titres", gap: 8, ca: A, cote: "g" }, g: { fs: 15 }, gd: { fixe: "mg", x: 28 }, gm: { hide: true } },
      barreLecture: { nom: "Barre de lecture", mots: "progression défilement haut progress", type: "reperes", w: 1280, h: 6, d: { sorte: "barre", ca: A }, gd: { fixe: "hg", tl: true, h: 6 }, gm: { fixe: "hg", tl: true, h: 5 }, commun: 1 },
      barreBas: { nom: "Barre de lecture, en bas", mots: "progression défilement bas épaisse", type: "reperes", w: 1280, h: 10, d: { sorte: "barre", ca: R, c: "#ffffff1f" }, gd: { fixe: "bg", tl: true, h: 10 }, gm: { fixe: "bg", tl: true, h: 7 }, commun: 1 },
    },
  };
  function fait(M, gr) {
    const volet = gr === "☰ et son volet", anime = gr === "Animés au survol", fixe = !!(M.gd || M.gm), data = Object.assign(M.type ? {} : { items: (M.l || (x => x))(liensModele()), sens: "h" }, anime ? { ...tel, al: "g" } : volet ? vif : {}, copie(M.d));
    if (M.avec) M.avec(data);
    const c = typeof M.c === "function" ? M.c() : copie(M.c || {}); mbPolicesDe([c]);
    return { sorte: "objet", type: M.type || "menu", data, w: M.w || (volet ? (data.bl ? 140 : 56) : 760), h: M.h || (volet ? 56 : 48), libre: true, nom: (M.type ? "" : "Menu : ") + M.nom, g: Object.assign({ lh: 1.3 }, volet ? { fs: 15 } : { fs: 18 }, copie(M.g || {})), c,
      gd: copie(M.gd), gm: copie(M.gm), gt: copie(M.gt), vue: M.vue, commun: !!M.commun };
  }
  Object.keys(G).forEach(gr => ajouteModeles("Menus et repères", Object.keys(G[gr]).map(k => {
    const M = G[gr][k], id = "menu-" + k.replace(/[A-Z]/g, x => "-" + x.toLowerCase());
    return { id, nom: M.nom, mots: (M.type ? "repères navigation " : "menu navigation liens ") + M.mots, mini: M.type ? pg(k.startsWith("barre") ? "▔▔" : "⋮") : miniMenu({ d: Object.assign({}, gr === "☰ et son volet" ? vif : { sens: "h" }, M.d), g: M.g, c: M.c }), vig: M.vig, fait: () => fait(M, gr) };
  }), gr));
  rangeCases("Classiques", Object.keys(MODELES_MENUS).map(k => "mod:menu-" + k.replace(/[A-Z]/g, x => "-" + x.toLowerCase())));
  return G;
})();
