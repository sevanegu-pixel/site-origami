/* Origami Atelier : les styles tout faits d'une galerie (mod-styles.js dit comment un style s'écrit ; les données « a. » sont celles d'elements.js et de mod-galerie.js). */
"use strict";
STYLES_MODULES.galerie = [
  { id: "nette", n: "Grille nette", d: () => ({ mode: "grille", cols: 3, gap: 8, ratio: "1/1", rayon: 0, survol: "zoom" }) },
  { id: "rangs", n: "Rangées remplies", d: () => ({ mode: "rangs", rh: 200, gap: 8, rayon: 4, survol: "sombre" }) },
  { id: "mosaique", n: "Mosaïque arrondie", d: () => ({ mode: "mosaique", cols: 3, gap: 14, rayon: 18, survol: "zoom" }) },
  { id: "pave", n: "Pavage", d: () => ({ mode: "grille", cols: 4, gap: 8, ratio: "1/1", rayon: 8, survol: "teinte" }), x: (C, x, i) => ({ l: i % 6 === 0 ? 2 : null, r: i % 6 === 0 ? 2 : i % 6 === 3 ? 2 : null }) },
  { id: "punaisees", n: "Photos punaisées", d: () => ({ mode: "grille", cols: 3, gap: 26, ratio: "1/1", rayon: 0, trav: 5, survol: "droit", lc: "#2a2733" }), p: () => ({ fig: { d: { pt: 10, pr: 10, pl: 10, pb: 34 }, c: { bg: "#fbfaf6", omb: { x: 0, y: 6, f: 18, e: 0, c: "#00000066" } } } }) },
  { id: "rondes", n: "Rondes", d: () => ({ mode: "grille", cols: 4, gap: 20, ratio: "1/1", rayon: 0, survol: "leve", la: "center" }), p: () => ({ im: { c: { rond: true } } }) },
  { id: "gris", n: "Noir et blanc, puis couleur", d: () => ({ mode: "grille", cols: 3, gap: 2, ratio: "3/4", rayon: 0, survol: "couleur" }) },
  { id: "brut", n: "Brut", d: C => ({ mode: "grille", cols: 3, gap: 22, ratio: "4/3", rayon: 0, survol: "autres" }), p: C => ({ im: { c: { bd: { e: 3, s: "solid", c: C.sombre ? C.blanc : C.noir }, omb: { x: 7, y: 7, f: 0, e: 0, c: C.a() } } } }) },
  { id: "eventail", n: "Éventail", d: () => ({ mode: "eventail", gap: 8, rayon: 14, oe: 5, survol: "" }) },
  { id: "sansfin", n: "Bande sans fin", d: () => ({ mode: "sansfin", gap: 14, rayon: 10, vit: 45, survol: "" }) },
  { id: "cinema", n: "Diaporama plein cadre", d: () => ({ mode: "diapo", effet: "zoom", fd: 1.4, rayon: 0, fleches: true, points: true, auto: true, ft: 46 }) },
  { id: "vignettes", n: "Diaporama et vignettes", d: C => ({ mode: "diapo", effet: "fondu", vig: "b", vigt: 62, vigr: "4/3", vigc: C.a(), vign: 4, rayon: 6, fleches: true, points: false, auto: false }) },
  { id: "pile", n: "Pile de cartes", d: () => ({ mode: "diapo", effet: "pile", fd: 0.6, rayon: 14, points: false, fleches: true, auto: false }), p: () => ({ im: { c: { omb: { x: 0, y: 10, f: 26, e: 0, c: "#00000073" } } } }) },
  { id: "relief", n: "Carrousel en relief", d: () => ({ mode: "diapo", effet: "cover", fd: 0.6, rayon: 10, points: true, fleches: true, auto: false }) },
  { id: "volets", n: "Diaporama à volets", d: () => ({ mode: "diapo", effet: "volet", fd: 0.9, rayon: 0, points: false, compteur: true, fl: "fleche", fleches: true, auto: true }) },
  { id: "bande", n: "Trois à la fois", d: () => ({ mode: "bande", vis: 3, vism: 1, gap: 14, rayon: 12, points: true, fleches: true, auto: false, survol: "zoom" }) },
];
