/* Origami Atelier : les styles tout faits du compte à rebours, du son, de la carte, du bandeau défilant, des réseaux et du partage (mod-styles.js dit comment un style s'écrit).
   En plus ici : « o », ce que le style donne à l'objet entier (fond, couleur, lettres, taille : d, m, c), pour un bandeau dont c'est l'essentiel de l'allure. d reçoit aussi les données d'avant (d0). */
"use strict";
STYLES_MODULES.rebours = [
  { id: "sobre", n: "Grands chiffres fins", d: C => ({ ct: 76, cg: "300", gap: 30, cc: C.t(), lc: C.t(60), lt: 12, an: "glisse" }) },
  { id: "cases", n: "Cases pleines", d: C => ({ ct: 46, gap: 12, cf: C.a(), cc: C.sa, lc: C.sa, cp: 16, cl: 92, rayon: 12 }), p: C => ({ fin: { c: { color: C.t() } } }) },
  { id: "volets", n: "Volets qui tournent", d: C => ({ an: "volets", ct: 56, gap: 20, chf: "#1d1b27", chc: "#ffffff", chr: 8, chp: 6, lc: C.t(70) }), p: () => ({ un: { c: { omb: { x: 0, y: 5, f: 12, e: 0, c: "#00000066" } } } }) },
  { id: "gare", n: "Panneau de gare", d: () => ({ an: "tombe", un: true, ct: 52, gap: 16, chf: "#16161a", chc: "#ffd23c", chr: 4, chp: 5, lt: 12 }), p: () => ({ ch: { c: { font: MONO } }, mots: { c: { font: MONO, ls: 1 } } }) },
  { id: "anneaux", n: "Anneaux", d: C => ({ jauge: "anneau", ge: 6, gc: C.a(), gf: C.t(16), gr: true, cl: 118, ct: 36, gap: 18, an: "fondu", lt: 11, lc: C.t(65) }) },
  { id: "fils", n: "Anneaux fins", d: C => ({ jauge: "anneau", ge: 1.5, gc: C.t(), gf: C.t(22), cl: 116, ct: 40, cg: "300", gap: 22, lt: 10, lc: C.t(60) }) },
  { id: "barres", n: "Barres", d: C => ({ jauge: "barre", ge: 5, gc: C.a(), gf: C.t(16), cf: C.t(7), cp: 18, cl: 96, rayon: 10, ct: 42, gap: 12, lc: C.t(60), an: "glisse" }) },
  { id: "chemin", n: "Le chemin parcouru", d: (C, d) => ({ jauge: "total", deb: d.deb || new Date().toISOString().slice(0, 10) + "T00:00", ge: 10, gc: C.a(), gf: C.t(15), ct: 44, gap: 24, lc: C.t(60) }) },
  { id: "phrase", n: "Comme une phrase", d: C => ({ lp: "d", ct: 30, lt: 18, lm: "none", sz: true, gap: 16, lc: C.t(), cc: C.a() }) },
  { id: "affiche", n: "Affiche", d: C => ({ dis: "grille", ct: 110, cg: "900", gap: 30, lt: 15, lc: C.a(), cc: C.t(), an: "roule" }), p: () => ({ ch: { d: { lh: .9 }, c: { ls: -4 } } }) },
  { id: "colonne", n: "L'un sous l'autre", d: C => ({ dis: "v", lp: "d", al: "g", ct: 60, gap: 4, lt: 20, lm: "none", cg: "800", lc: C.t(55), cc: C.t(), an: "glisse" }) },
  { id: "verre", n: "Verre dépoli", d: C => ({ cf: C.t(10), cp: 18, cl: 100, rayon: 22, ct: 44, gap: 12, lc: C.t(70), an: "flou" }), p: C => ({ case: { c: { bflou: 14, bd: { e: 1, s: "solid", c: C.t(24) } } } }) },
  { id: "neon", n: "Néon", d: C => ({ ct: 58, gap: 20, sep: ":", cc: C.a(), lc: C.a(70), cg: "400", an: "fondu" }), p: C => ({ ch: { c: { ombt: { x: 0, y: 0, f: 18, c: C.a() } } } }) },
  { id: "reveil", n: "Réveil", d: () => ({ sep: ":", ct: 62, gap: 10, cc: "#ff4438", lc: "#ff4438aa", lt: 11 }), p: () => ({ ch: { c: { font: MONO, ombt: { x: 0, y: 0, f: 14, c: "#ff443899" } } }, sep: { c: { color: "#ff4438" } } }) },
  { id: "brut", n: "Brut", d: C => ({ cf: C.blanc, cc: C.noir, lc: C.noir, cp: 14, cl: 92, rayon: 0, ct: 50, cg: "900", gap: 16, an: "saute" }), p: C => ({ fin: { c: { color: C.t() } }, case: { c: { bd: { e: 3, s: "solid", c: C.noir }, omb: { x: 6, y: 6, f: 0, e: 0, c: C.a() } } } }) },
  { id: "contours", n: "Contours", d: C => ({ cp: 16, cl: 96, rayon: 99, ct: 38, gap: 14, lc: C.t(65), an: "glisse" }), p: C => ({ case: { c: { bd: { e: 2, s: "solid", c: C.a() } } } }) },
];

STYLES_MODULES.son = [
  { id: "fine", n: "Une ligne", d: C => ({ lect: "barre", lh: 3, bt: 40, lc: C.a(), lf: C.t(25) }) },
  { id: "ondes", n: "La forme du son", d: C => ({ lect: "barre", av: "ondes", lh: 46, bt: 50, lc: C.a(), lf: C.t(30) }) },
  { id: "cadre", n: "Dans une pilule", d: C => ({ lect: "barre", lh: 4, bt: 44, lc: C.a(), lf: C.t(22), vol: true }), p: C => ({ so: { d: { pt: 8, pb: 8, pl: 8, pr: 20 }, c: { bg: C.t(9), rayon: 99 } } }) },
  { id: "pochette", n: "La pochette", d: C => ({ lect: "carte", pt: 300, pr: 14, lc: C.a(), lf: C.t(22), bt: 58, tt: 22 }), p: C => ({ so: { d: { pad: 20 }, c: { bg: C.t(7), rayon: 20 } }, po: { c: { omb: { x: 0, y: 10, f: 26, e: 0, c: "#00000066" } } } }) },
  { id: "vinyle", n: "Le disque tourne", d: C => ({ lect: "carte", tourne: true, pt: 260, lc: C.a(), lf: C.t(22), bt: 56, tt: 21 }) },
  { id: "disque", n: "Petit disque", d: C => ({ lect: "barre", tourne: true, pt: 62, bt: 42, lc: C.a(), lf: C.t(25) }) },
  { id: "bouton", n: "Un seul bouton", d: C => ({ lect: "rond", bt: 78, lh: 5, lc: C.a(), lf: C.t(18), bf: C.t(10), bco: C.t() }) },
  { id: "grand", n: "Grand lecteur", d: C => ({ lect: "carte", av: "ondes", lh: 84, bt: 64, saut: true, vol: true, vit: true, lc: C.a(), lf: C.t(25), tt: 26, al: "left", pt: 300, pr: 10 }) },
  { id: "playlist", n: "Liste d'écoute", d: C => ({ lect: "barre", eg: true, lh: 4, bt: 48, lc: C.a(), lf: C.t(22) }), p: C => ({ so: { d: { pad: 14 }, c: { bg: C.a(16), rayon: 14 } }, pon: { c: { color: C.a(), gras: "700" } } }) },
  { id: "nuit", n: "Nuit", d: C => ({ lect: "carte", av: "ondes", lh: 54, bt: 54, pt: 240, pr: 12, lc: C.a(), lf: "#ffffff33", tc: "#ffffff", bf: "#ffffff", bco: "#0b0a10" }), p: () => ({ so: { d: { pad: 24 }, c: { bg: "#0b0a10", color: "#ffffff", rayon: 22 } } }) },
  { id: "contour", n: "Au trait", d: C => ({ lect: "barre", lh: 2, bt: 46, bf: "transparent", bco: C.t(), lc: C.t(), lf: C.t(30) }), p: C => ({ jeu: { c: { bd: { e: 2, s: "solid", c: C.t() } } } }) },
  { id: "brut", n: "Brut", d: C => ({ lect: "barre", lh: 10, bt: 52, br: 0, bf: C.a(), bco: C.noir, lc: C.noir, lf: "#00000033", tc: C.noir }), p: C => ({ so: { d: { pad: 12 }, c: { bg: C.blanc, color: C.noir, gras: "700", bd: { e: 3, s: "solid", c: C.noir }, omb: { x: 6, y: 6, f: 0, e: 0, c: C.a() } } } }) },
  { id: "radio", n: "Vieille radio", d: () => ({ lect: "barre", eg: true, lh: 6, bt: 50, bf: "#c8542b", bco: "#fff6e5", lc: "#c8542b", lf: "#3b2a1f33", tc: "#3b2a1f", vol: true }), p: () => ({ so: { d: { pt: 14, pb: 14, pl: 16, pr: 18 }, c: { bg: "#f3e3c3", color: "#3b2a1f", rayon: 16, bd: { e: 4, s: "solid", c: "#7a4a2b" } } }, ti: { c: { font: MONO } } }) },
];

{
  const ici = d => ({ et: d.et && (d.et.t || d.et.ad || d.et.h) ? d.et : { t: "Nous trouver", ad: d.adresse || "Votre adresse" }, iti: d.iti || "google" });
  STYLES_MODULES.plan = [
    { id: "simple", n: "Comme elle est", d: () => ({}) },
    { id: "gris", n: "Noir et blanc", d: () => ({ tn: "gris" }) },
    { id: "nuit", n: "De nuit", d: () => ({ tn: "nuit" }) },
    { id: "couleur", n: "À la couleur du site", d: C => ({ tn: "couleur", tc: C.a() }) },
    { id: "nuitc", n: "Nuit en couleur", d: C => ({ tn: "nuitc", tc: C.a() }) },
    { id: "pale", n: "Pâle", d: () => ({ tn: "pale" }), p: () => ({ carte: { c: { rayon: 18 } } }) },
    { id: "ancienne", n: "Carte ancienne", d: () => ({ tn: "sepia" }), p: () => ({ carte: { c: { bd: { e: 10, s: "double", c: "#8a6a3b" } } } }) },
    { id: "etiquette", n: "Étiquette en coin", d: (C, d) => Object.assign({ tn: "gris", etp: "bg", er: 12, ef: C.f(), ec: C.t(), eb: C.a(), ebc: C.sa }, ici(d)) },
    { id: "bandeau", n: "Bandeau de couleur", d: (C, d) => Object.assign({ tn: "gris", etp: "dessous", er: 0, epad: 22, ef: C.a(), ec: C.sa, eb: C.sa, ebc: C.a() }, ici(d)) },
    { id: "epingle", n: "Grande épingle", d: C => ({ tn: "gris", bouge: "fixe", ep: "etoile", ept: 64, epc: C.a(), eps: C.sa }), p: () => ({ carte: { c: { rayon: 14 } } }) },
    { id: "chapiteau", n: "Chapiteau dans la nuit", d: (C, d) => Object.assign({ tn: "nuit", bouge: "fixe", ep: "chapiteau", ept: 58, epc: C.a(), eps: C.sa, etp: "b", er: 0, ef: "#0b0a10d9", ec: "#ffffff", eb: C.a(), ebc: C.sa }, ici(d)) },
    { id: "ronde", n: "Ronde", d: C => ({ tn: "couleur", tc: C.a(), bouge: "fixe", ep: "coeur", ept: 50, epc: C.noir, eps: C.blanc, etp: "dessous", ef: "transparent", ec: C.t(), eb: C.a(), ebc: C.sa }), p: () => ({ carte: { c: { css: "clip-path:ellipse(50% 50%)" } }, et: { c: { align: "center" } } }) },
    { id: "cadre", n: "Photo encadrée", d: () => ({ tn: "gris" }), p: C => ({ carte: { c: { bd: { e: 12, s: "solid", c: C.blanc }, omb: { x: 0, y: 12, f: 30, e: 0, c: "#00000070" } } } }) },
    { id: "brut", n: "Brut", d: (C, d) => Object.assign({ tn: "gris", etp: "hg", er: 0, ef: C.a(), ec: C.noir, eb: C.noir, ebc: C.blanc }, ici(d)), p: C => ({ carte: { c: { bd: { e: 3, s: "solid", c: C.noir }, omb: { x: 8, y: 8, f: 0, e: 0, c: C.a() } } }, et: { c: { bd: { e: 3, s: "solid", c: C.noir } } } }) },
  ];
}

STYLES_MODULES.defilant = [
  { id: "bande", n: "Bande de couleur", d: () => ({ sep: "✦", gap: 40 }), o: C => ({ d: { fs: 28 }, c: { bg: C.a(), color: C.sa, gras: "700" } }) },
  { id: "contour", n: "Grand contour", d: () => ({ ct: "tout", ce: 2, sep: "", gap: 60 }), o: C => ({ d: { fs: 110, lh: 1.1 }, m: { fs: 54 }, c: { color: C.t(), gras: "900", maj: "uppercase" } }) },
  { id: "alterne", n: "Un plein, un vide", d: () => ({ ct: "un", ce: 2, sep: "", gap: 36 }), o: C => ({ d: { fs: 78, lh: 1.1 }, m: { fs: 42 }, c: { color: C.a(), gras: "900", maj: "uppercase" } }) },
  { id: "mur", n: "Mur de mots", d: () => ({ lg: 4, dv: true, ct: "ligne", ce: 1.5, lgap: 2, sep: "", gap: 30 }), o: C => ({ d: { fs: 64, lh: 1.05 }, m: { fs: 34 }, c: { color: C.t(), gras: "900", maj: "uppercase" } }) },
  { id: "deux", n: "Deux sens", d: () => ({ lg: 2, lgap: 0, sep: "●", gap: 28 }), o: C => ({ d: { fs: 24 }, c: { gras: "700", color: C.sa, bg: C.a() } }), p: C => ({ rangs: { d: { pt: 10, pb: 10 }, c: {} }, lpair: { c: { op: .55, opf: true } } }) },
  { id: "enorme", n: "Énorme", d: () => ({ sep: "", gap: 80, bf: 6 }), o: C => ({ d: { fs: 190, lh: 1 }, m: { fs: 84 }, c: { color: C.t(), gras: "900", maj: "uppercase", ls: -4 } }) },
  { id: "fil", n: "Fil discret", d: C => ({ sep: "·", sc: C.a(), gap: 26 }), o: C => ({ d: { fs: 14 }, c: { color: C.t(80), maj: "uppercase", ls: 3, bd: { e: 0, eh: 1, eb: 1, s: "solid", c: C.t(28) } } }) },
  { id: "fondu", n: "Bords fondus", d: C => ({ bf: 24, sep: "—", sc: C.t(40), gap: 34 }), o: C => ({ d: { fs: 38 }, m: { fs: 24 }, c: { color: C.t(), gras: "300" } }) },
  { id: "pastilles", n: "Pastilles", d: () => ({ sep: "", gap: 14, bf: 5 }), o: C => ({ d: { fs: 18 }, c: { color: C.t() } }), p: C => ({ mots: { d: { pt: 8, pb: 8, pl: 20, pr: 20 }, c: { bg: C.t(10), rayon: 99, css: "display:inline-block" } }, pairs: { c: { bg: C.a(), color: C.sa } } }) },
  { id: "gare", n: "Panneau lumineux", d: () => ({ sep: "***", sc: "#ff8a1e", gap: 40, bf: 4 }), o: () => ({ d: { fs: 26 }, c: { bg: "#111114", color: "#ffb02e", font: MONO, gras: "700", maj: "uppercase", ls: 3, ombt: { x: 0, y: 0, f: 10, c: "#ff8a1eaa" } } }) },
  { id: "neon", n: "Néon", d: C => ({ sep: "✦", sc: C.t(), gap: 44, bf: 10 }), o: C => ({ d: { fs: 54, lh: 1.3 }, m: { fs: 32 }, c: { color: C.a(), gras: "400", ombt: { x: 0, y: 0, f: 20, c: C.a() } } }) },
  { id: "brut", n: "Brut", d: C => ({ sep: "✱", sc: C.a(), gap: 26 }), o: C => ({ d: { fs: 34 }, m: { fs: 24 }, c: { bg: C.blanc, color: C.noir, gras: "900", maj: "uppercase", bd: { e: 0, eh: 4, eb: 4, s: "solid", c: C.noir } } }) },
  { id: "logos", n: "Logos ou images", d: () => ({ sep: "", gap: 70, bf: 12, ih: 64 }), o: C => ({ d: { fs: 30 }, c: { color: C.t(70), gras: "600" } }) },
  { id: "elan", n: "Il suit le défilement", d: () => ({ mv: "elan", lg: 2, dv: true, ct: "ligne", sep: "", gap: 40, lgap: 0 }), o: C => ({ d: { fs: 88, lh: 1.05 }, m: { fs: 44 }, c: { color: C.a(), gras: "800", ital: "italic" } }) },
];

STYLES_MODULES.reseaux = STYLES_MODULES.partage = [
  { id: "traits", n: "Symboles au trait", d: C => ({ aff: "symbole", taille: 40, gap: 8, k: .66, couleur: C.t(), fonds: "transparent", couleurs: C.a(), sv: "grandit" }) },
  { id: "ronds", n: "Ronds pleins", d: C => ({ aff: "symbole", sy: "plein", taille: 46, gap: 10, fond: C.a(), couleur: C.sa, fonds: C.t(), couleurs: C.f() }) },
  { id: "cercles", n: "Cercles", d: C => ({ aff: "symbole", taille: 46, gap: 12, be: 1.5, bc: C.t(45), couleur: C.t(), fonds: C.a(), couleurs: C.sa, sv: "remplit" }) },
  { id: "marques", n: "Couleurs des réseaux", d: () => ({ aff: "symbole", sy: "plein", mq: "fond", taille: 46, gap: 10, forme: "arrondi" }) },
  { id: "dessins", n: "Dessins en couleur", d: () => ({ aff: "symbole", sy: "plein", mq: "texte", taille: 46, gap: 8, k: .7, fonds: "transparent", sv: "saute" }) },
  { id: "survol", n: "En couleur au survol", d: C => ({ aff: "symbole", sy: "plein", mq: "sur", sv: "remplit", taille: 46, gap: 10, fond: C.t(10), couleur: C.t() }) },
  { id: "carres", n: "Carrés collés", d: C => ({ aff: "symbole", taille: 54, gap: 1, forme: "carre", fond: C.t(12), couleur: C.t(), fonds: C.a(), couleurs: C.sa, sv: "aucun" }) },
  { id: "noms", n: "Avec leur nom", d: C => ({ aff: "symnom", taille: 42, gap: 10, be: 1, bc: C.t(35), couleur: C.t(), fonds: C.a(), couleurs: C.sa }) },
  { id: "mots", n: "Seulement leur nom", d: C => ({ aff: "nom", taille: 40, gap: 6, gras: "400", couleur: C.t(), fonds: "transparent", couleurs: C.a(), sv: "aucun" }), p: C => ({ tous: { c: { deco: "underline", dt: { e: 1, d: 5 } } } }) },
  { id: "liste", n: "En colonne", d: C => ({ aff: "symnom", sens: "v", al: "g", taille: 44, gap: 4, forme: "carre", couleur: C.t(), fonds: C.t(10), couleurs: C.a(), sv: "aucun" }) },
  { id: "verre", n: "Verre dépoli", d: C => ({ aff: "symbole", taille: 50, gap: 10, forme: "arrondi", fond: C.t(12), couleur: C.t(), fonds: C.t(24), couleurs: C.t(), be: 1, bc: C.t(25) }), p: () => ({ tous: { c: { bflou: 14 } } }) },
  { id: "neon", n: "Néon", d: C => ({ aff: "symbole", taille: 48, gap: 14, be: 1.5, bc: C.a(), couleur: C.a(), fonds: C.a(), couleurs: C.sa, sv: "lueur" }), p: C => ({ tous: { c: { omb: { x: 0, y: 0, f: 14, e: 0, c: C.a(60) } } } }) },
  { id: "brut", n: "Brut", d: C => ({ aff: "symbole", sy: "plein", taille: 50, gap: 14, forme: "carre", be: 3, bc: C.noir, fond: C.blanc, couleur: C.noir, fonds: C.a(), couleurs: C.noir, sv: "penche" }), p: C => ({ tous: { c: { omb: { x: 5, y: 5, f: 0, e: 0, c: C.a() } } } }) },
  { id: "bulles", n: "Le nom dans une bulle", d: C => ({ aff: "symbole", taille: 46, gap: 8, fond: C.t(10), couleur: C.t(), fonds: C.a(), couleurs: C.sa, bl: "h" }) },
  { id: "geants", n: "Très grands", d: C => ({ aff: "symbole", taille: 88, gap: 16, k: .74, couleur: C.t(), fonds: "transparent", couleurs: C.a(), sv: "tourne" }) },
  { id: "initiales", n: "Des initiales", d: C => ({ taille: 46, gap: 10, be: 2, bc: C.a(), couleur: C.a(), fonds: C.a(), couleurs: C.sa }) },
];
