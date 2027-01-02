/* Origami Atelier : les filtres tout faits du Studio photo et du Studio vidéo. Un filtre est une recette comme une autre (voir studio-moteur.js),
   posée par-dessus les réglages (r.filtre = { id, f: force }) : rien n'est caché, « Voir ses réglages » les rend modifiables un par un.
   eta : l'ambiance, [teinte en degrés, force, lumière] pour les ombres, les tons moyens, les hautes lumières et tout (25 rouge, 60 orange, 105 jaune, 145 vert, 195 turquoise, 255 bleu, 300 violet, 345 rose).
   Pour en ajouter un : une ligne dans LISTE. */
"use strict";
const StudioFiltres = (() => {
  const FAMILLES = [["scene", "Scène"], ["nb", "Noir et blanc"], ["argent", "Argentique"], ["cine", "Cinéma"], ["doux", "Lumière douce"], ["froid", "Froid"], ["duo", "Deux couleurs"], ["fou", "Expérimental"]];
  const g = (i, ta) => ({ t: "grain", i, ta: ta == null ? 25 : ta }), vi = (i, ta) => ({ t: "vignette", i, ta: ta == null ? 50 : ta, d: 75 });
  const LISTE = [
    /* ---------- des photos de spectacle ---------- */
    ["scene", "eclairer", "Éclairer la scène", { expo: .35, omb: 60, hl: -25, brul: 20, bruc: 35, vib: 8 }],
    ["scene", "led", "LED adoucies", { hl: -25, omb: 20, tsl: { bleu: [-6, -38, 30], violet: [0, -32, 22], rose: [0, -28, 8], rouge: [0, -18, 6], vert: [0, -25, 5], turq: [0, -25, 10] } }],
    ["scene", "noirprofond", "Noir profond", { noi: -45, contr: 16, clar: 14, vib: 8 }],
    ["scene", "projo", "Projecteurs", { contr: 12, noi: -10, fx: [{ t: "halo", ray: 45, seuil: 60, i: 45 }, vi(25)] }],
    ["scene", "peau", "Peau naturelle", { omb: 15, tsl: { rouge: [12, -30, 8], orange: [0, -12, 8], rose: [15, -45, 5] } }],
    ["scene", "franches", "Couleurs franches", { vib: 45, sat: 10, contr: 16, clar: 12 }],
    ["scene", "fumee", "Fumée de plateau", { contr: 10, voile: -18, fx: [{ t: "halo", ray: 70, seuil: 45, i: 45 }] }],
    ["scene", "velours", "Velours", { contr: 14, noi: -18, sat: -12, eta: { omb: [20, 26, 0], hau: [55, 18, 0] }, fx: [vi(35)] }],
    /* ---------- noir et blanc ---------- */
    ["nb", "nb", "Noir et blanc", { bn: { f: 100 } }],
    ["nb", "nbfort", "Contrasté", { bn: { f: 100, rouge: 10, orange: 10 }, contr: 42, clar: 22, noi: -18 }],
    ["nb", "nbdoux", "Velouté", { bn: { f: 100, orange: 15 }, contr: -12, noi: 26, lumi: 8, clar: -12, fx: [g(14, 15)] }],
    ["nb", "filmnoir", "Film noir", { bn: { f: 100 }, contr: 50, noi: -30, hl: -10, fx: [vi(55, 42), g(26)] }],
    ["nb", "reportage", "Reportage", { bn: { f: 100, rouge: 15, jaune: 10, bleu: -25 }, contr: 24, clar: 35, text: 15, fx: [g(38, 35)] }],
    ["nb", "portrait", "Portrait", { bn: { f: 100, rouge: 32, orange: 28, jaune: 15, bleu: -10 }, contr: 12, omb: 15 }],
    ["nb", "orage", "Ciel d'orage", { bn: { f: 100, bleu: -75, turq: -55, orange: 20, jaune: 25, vert: 10 }, voile: 25, clar: 28, contr: 18 }],
    ["nb", "argentnb", "Tirage argentique", { bn: { f: 100 }, contr: 18, noi: 8, eta: { omb: [265, 16, 0], hau: [75, 12, 0] }, fx: [g(20, 22)] }],
    ["nb", "sepia", "Sépia", { bn: { f: 100 }, noi: 12, contr: 8, eta: { tout: [72, 38, 0] } }],
    ["nb", "cyano", "Cyanotype", { bn: { f: 100 }, contr: 14, duo: { c: ["#06162f", "#2b5f9a", "#a9c8dd", "#f3f6ee"] } }],
    ["nb", "lavnb", "Gris lavande", { bn: { f: 100 }, contr: 14, eta: { omb: [290, 42, 0], moy: [290, 24, 0] } }],
    ["nb", "infra", "Infrarouge", { bn: { f: 100, vert: 100, jaune: 85, orange: 20, bleu: -80, turq: -70 }, contr: 15, fx: [{ t: "halo", ray: 30, seuil: 65, i: 45 }, g(22)] }],
    /* ---------- argentique ---------- */
    ["argent", "chaude", "Pellicule chaude", { temp: 12, contr: 10, noi: 16, sat: -6, eta: { omb: [200, 14, 0], hau: [68, 24, 0] }, fx: [g(16)] }],
    ["argent", "froide", "Pellicule froide", { temp: -10, contr: 8, noi: 16, sat: -12, eta: { omb: [245, 24, 0], hau: [170, 10, 0] }, fx: [g(16)] }],
    ["argent", "fane", "Fané au soleil", { contr: -14, noi: 42, bla: -14, sat: -28, eta: { hau: [80, 22, 0], omb: [330, 12, 0] } }],
    ["argent", "soixantedix", "Années 70", { temp: 20, tein: 6, noi: 28, sat: -10, eta: { omb: [45, 24, 0], hau: [78, 34, 0] }, fx: [g(26, 30), vi(28)] }],
    ["argent", "quatrevingt", "Années 80", { contr: 14, vib: 22, noi: 12, eta: { omb: [300, 26, 0], hau: [30, 14, 0] }, fx: [{ t: "halo", ray: 40, seuil: 60, i: 30 }, g(18)] }],
    ["argent", "instant", "Instantané", { noi: 34, bla: -8, temp: 8, contr: 6, sat: -8, eta: { omb: [225, 26, 0], hau: [85, 20, 0] }, fx: [vi(18)] }],
    ["argent", "croise", "Développement croisé", { courbe: { r: [[0, 0], [.25, .18], [.72, .83], [1, 1]], v: [[0, 0], [.28, .24], [.7, .78], [1, 1]], b: [[0, .14], [.5, .5], [1, .86]] }, vib: 14 }],
    ["argent", "diapo", "Diapositive", { vib: 28, sat: 10, contr: 22, noi: -10, hl: -10 }],
    ["argent", "blanchi", "Sans blanchiment", { sat: -55, contr: 42, clar: 24, hl: -12 }],
    ["argent", "fuites", "Vieil appareil", { noi: 22, temp: 10, sat: -8, eta: { omb: [200, 18, 0], hau: [70, 18, 0] }, fx: [{ t: "fuite", i: 55, tir: 3 }, g(24, 30), vi(30)] }],
    /* ---------- cinéma ---------- */
    ["cine", "orangebleu", "Orange et bleu", { contr: 14, vib: 8, eta: { omb: [232, 44, 0], hau: [62, 36, 0] } }],
    ["cine", "grandecran", "Grand écran", { contr: 16, clar: 12, noi: 6, eta: { omb: [215, 18, 0], hau: [68, 14, 0] }, fx: [vi(28)] }],
    ["cine", "thriller", "Thriller", { temp: -12, sat: -26, contr: 22, eta: { omb: [188, 32, -4], moy: [170, 12, 0] }, fx: [vi(30)] }],
    ["cine", "futur", "Science-fiction", { contr: 16, eta: { omb: [290, 44, 0], hau: [205, 30, 0] }, fx: [{ t: "halo", ray: 45, seuil: 55, i: 35 }] }],
    ["cine", "western", "Western", { temp: 26, sat: -14, contr: 20, eta: { hau: [72, 34, 0], omb: [45, 18, 0] }, fx: [g(14)] }],
    ["cine", "nuit", "Nuit américaine", { expo: -1.1, temp: -45, sat: -32, contr: 12, eta: { omb: [262, 26, 0] } }],
    ["cine", "emeraude", "Émeraude", { contr: 12, noi: 8, eta: { omb: [165, 36, 0], hau: [95, 20, 0] } }],
    ["cine", "rouge", "Chambre rouge", { bn: { f: 70 }, contr: 24, eta: { tout: [25, 80, 0] }, fx: [vi(35)] }],
    /* ---------- lumière douce ---------- */
    ["doux", "lumineux", "Lumineux", { expo: .45, omb: 25, hl: -15, vib: 15, noi: 6 }],
    ["doux", "dore", "Heure dorée", { temp: 26, hl: -10, omb: 12, eta: { hau: [78, 32, 0], omb: [40, 12, 0] }, fx: [{ t: "halo", ray: 60, seuil: 55, i: 28, coul: "#ffd9a0" }] }],
    ["doux", "pastel", "Pastel", { contr: -18, noi: 28, sat: -12, lumi: 18, eta: { hau: [350, 18, 0], omb: [280, 18, 0] } }],
    ["doux", "reveur", "Rêveur", { lumi: 6, temp: 6, fx: [{ t: "reve", ray: 45, i: 60 }] }],
    ["doux", "poudre", "Rose poudré", { contr: -6, noi: 16, eta: { hau: [15, 26, 0], omb: [345, 20, 0], moy: [5, 10, 0] } }],
    ["doux", "menthe", "Menthe", { contr: -4, noi: 18, eta: { omb: [175, 32, 0], hau: [110, 14, 0] } }],
    ["doux", "peche", "Pêche", { temp: 12, noi: 12, contr: -4, eta: { hau: [52, 28, 0], omb: [20, 14, 0] } }],
    /* ---------- froid ---------- */
    ["froid", "glace", "Glacé", { temp: -32, sat: -16, contr: 14, bla: 14 }],
    ["froid", "brume", "Brume du matin", { voile: -30, temp: -8, sat: -22, contr: 6 }],
    ["froid", "acier", "Acier", { temp: -16, sat: -48, contr: 28, clar: 26 }],
    ["froid", "bleulune", "Clair de lune", { expo: -.5, temp: -30, sat: -25, eta: { tout: [258, 26, 0] }, fx: [{ t: "halo", ray: 55, seuil: 50, i: 30, coul: "#cfe0ff" }] }],
    /* ---------- deux couleurs ---------- */
    ["duo", "lavande", "Lavande", { contr: 12, duo: { c: ["#0b0a10", "#5d45d6", "#a795ff", "#f6f3ff"] } }],
    ["duo", "encre", "Encre violette", { contr: 12, duo: { c: ["#1d0c4a", "#ffffff"] } }],
    ["duo", "sang", "Rouge vif", { contr: 12, duo: { c: ["#140003", "#e3122b", "#ffe7d6"] } }],
    ["duo", "feu", "Braise", { contr: 10, duo: { c: ["#12020a", "#b0172c", "#ff9d3c", "#fff4d2"] } }],
    ["duo", "ocean", "Océan", { contr: 10, duo: { c: ["#03132b", "#0b6f97", "#7fd9cf", "#f0fff6"] } }],
    ["duo", "acide", "Acide", { contr: 14, duo: { c: ["#1b0047", "#ff2e93", "#ffe600"] } }],
    ["duo", "foret", "Sous-bois", { contr: 10, duo: { c: ["#06150e", "#2c7048", "#b9d48a", "#fbfbe6"] } }],
    ["duo", "crepuscule", "Crépuscule", { contr: 10, duo: { c: ["#120833", "#7b2ad1", "#ff7a59", "#ffe9b8"] } }],
    ["duo", "craft", "Encre sur kraft", { contr: 20, duo: { c: ["#1c1613", "#c9a273", "#e7cda4"] } }],
    /* ---------- expérimental ---------- */
    ["fou", "affiche", "Affiche", { contr: 20, fx: [{ t: "trame", ta: 30, coul: "#1d0c4a", coul2: "#f4efff" }] }],
    ["fou", "journal", "Journal", { bn: { f: 100 }, contr: 25, clar: 20, fx: [{ t: "trame", ta: 10, a: 45, coul: "#1a1815", coul2: "#efe9dc" }, { t: "papier", i: 35, ta: 30, coul: "#ffffff" }] }],
    ["fou", "serigraphie", "Sérigraphie", { contr: 10, fx: [{ t: "trame", ta: 20, g: "cmjn" }] }],
    ["fou", "photocopie", "Photocopie", { clar: 50, fx: [{ t: "seuil", s: 42, d: 14, li: 6, coul: "#111114", coul2: "#f6f6f2" }, g(40, 10)] }],
    ["fou", "crayon", "Crayon", { omb: 30, fx: [{ t: "croquis", ray: 30, i: 50 }] }],
    ["fou", "craie", "Craie", { omb: 30, fx: [{ t: "croquis", ray: 30, i: 60, g: "craie" }] }],
    ["fou", "gravure", "Billet de banque", { clar: 30, omb: 20, fx: [{ t: "gravure", ta: 18 }] }],
    ["fou", "tableau", "Tableau", { vib: 20, clar: 10, fx: [{ t: "peinture", ray: 40, i: 35 }, { t: "papier", i: 22, ta: 20, coul: "#ffffff" }] }],
    ["fou", "bd", "Bande dessinée", { omb: 25, fx: [{ t: "bd" }] }],
    ["fou", "origami", "Papier plié", { fx: [{ t: "plis", n: 6, i: 45, dec: 18 }] }],
    ["fou", "neon", "Néon", { fx: [{ t: "contours", e: 22, i: 55 }, { t: "halo", ray: 45, seuil: 30, i: 55 }] }],
    ["fou", "cassette", "Cassette vidéo", { sat: -8, noi: 14, fx: [{ t: "vhs", i: 65, br: 35, on: 30 }] }],
    ["fou", "tele", "Vieille télé", { contr: 8, fx: [{ t: "tube", n: 200, i: 50, co: 40, ph: 25 }, { t: "halo", ray: 30, seuil: 50, i: 30 }] }],
    ["fou", "glitch", "Bug", { contr: 8, fx: [{ t: "aber", i: 28 }, { t: "glitch", i: 45, n: 35, co: 55, bl: 25 }] }],
    ["fou", "ancienne", "Photo retrouvée", { bn: { f: 100 }, contr: -6, noi: 26, bla: -10, eta: { tout: [75, 34, 0] }, fx: [{ t: "papier", i: 30, ta: 25, coul: "#fff8ea" }, { t: "poussiere", i: 60, n: 45, ray: 35 }, vi(38)] }],
    ["fou", "solaire", "Solarisation", { bn: { f: 100 }, contr: 20, fx: [{ t: "solar", i: 100, s: 55 }] }],
  ].map(([fam, id, nom, r]) => ({ fam, id, nom, r: r.fx ? Object.assign({}, r, { fx: r.fx.map(e => Object.assign({ tir: 1 }, e)) }) : r }));
  const PAR = new Map(LISTE.map(x => [x.id, x]));
  return { FAMILLES, LISTE, de: id => PAR.get(id) || null, recette: id => { const x = PAR.get(id); return x ? x.r : {}; } };
})();
