/* Origami Atelier : les styles tout faits d'un tableau (mod-styles.js dit comment un style s'écrit ; les données « a. » sont celles d'elements.js et de mod-tableau.js). */
"use strict";
STYLES_MODULES.tableau = [
  { id: "lignes", n: "Lignes nettes", d: C => ({ traits: "h", be: 1, bc: C.t(22), px: 6, py: 15 }), p: C => ({ tete: { d: { fs: 13 }, c: { maj: "uppercase", ls: 1, color: C.a() } } }) },
  { id: "quadrillage", n: "Quadrillage", d: C => ({ be: 1, bc: C.t(32), px: 14, py: 10, tf: C.t(12) }) },
  { id: "zebre", n: "Une ligne sur deux", d: C => ({ traits: "aucun", rayon: 12, raies: true, rf: C.t(9), tf: C.a(), tc: C.sa, px: 18, py: 13 }) },
  { id: "entete", n: "En-tête en couleur", d: C => ({ traits: "h", be: 1, bc: C.a(45), tf: C.a(), tc: C.sa, px: 16, py: 13, col1: true }) },
  { id: "detachees", n: "Lignes détachées", d: C => ({ traits: "aucun", esp: 10, lf: C.t(8), lr: 12, sl: C.a(28), px: 18, py: 15 }), p: () => ({ tete: { d: { fs: 13 }, c: { op: .6, opf: true } } }) },
  { id: "programme", n: "Programme", d: C => ({ traits: "h", be: 2, bc: C.a(), px: 4, py: 16, va: "m" }), p: C => ({ cel: { d: { fs: 22 }, m: { fs: 18 }, c: {} }, col1: { c: { color: C.a(), gras: "800" } }, tete: { d: { fs: 12 }, c: { maj: "uppercase", ls: 2 } } }) },
  { id: "billets", n: "Billets", d: C => ({ traits: "aucun", esp: 12, lf: C.a(20), lr: 16, px: 20, py: 18, va: "m" }), p: C => ({ tete: { d: { fs: 12 }, c: { op: .6, opf: true } }, coln: { c: { bg: C.a(), color: C.sa, gras: "800", bd: { e: 0, eg: 3, s: "dashed", c: C.f() } } } }) },
  { id: "prix", n: "Dernière colonne en avant", d: C => ({ traits: "h", be: 1, bc: C.t(18), px: 18, py: 15, va: "m" }), x: (C, x, i, n, r, c, N) => N > 1 && !r && c === N - 1 ? { parts: { col: { c: { bg: C.a(), color: C.sa, gras: "800" } } } } : null },
  { id: "pastilles", n: "Première colonne en pastille", d: C => ({ traits: "aucun", esp: 8, lf: C.t(6), lr: 40, px: 22, py: 12, va: "m" }), p: C => ({ col1: { c: { bg: C.a(), color: C.sa, gras: "700" } }, tete: { d: { fs: 13 }, c: { op: .6, opf: true } } }) },
  { id: "minimal", n: "Presque rien", d: () => ({ traits: "aucun", px: 0, py: 6 }), p: () => ({ tete: { d: { fs: 12 }, c: { op: .5, opf: true, gras: "400" } } }) },
  { id: "deuxtons", n: "Deux tons", d: C => ({ traits: "aucun", rayon: 18, px: 20, py: 16, tf: C.t(14) }), p: C => ({ cel: { c: { bg: C.t(5) } }, pair: { c: { bg: C.a(), color: C.sa } } }) },
  { id: "brut", n: "Brut", d: C => ({ be: 3, bc: C.noir, tf: C.a(), tc: C.noir, px: 14, py: 12 }), p: C => ({ tete: { c: { maj: "uppercase", gras: "800" } }, cel: { c: { bg: C.blanc, color: C.noir, gras: "600" } } }) },
  { id: "verre", n: "Verre dépoli", d: C => ({ traits: "h", be: 1, bc: C.t(18), rayon: 20, px: 20, py: 14, tf: C.t(14) }), p: C => ({ cel: { c: { bg: C.t(7), bflou: 14 } } }) },
  { id: "neon", n: "Néon", d: C => ({ be: 1, bc: C.a(55), rayon: 14, px: 16, py: 13, sl: C.a(25) }), p: C => ({ tete: { c: { color: C.a(), ombt: { x: 0, y: 0, f: 12, c: C.a() } } } }) },
  { id: "machine", n: "Machine à écrire", d: () => ({ traits: "aucun", px: 8, py: 9 }), p: () => ({ tete: { c: { font: MONO, bd: { e: 0, eb: 2, s: "dashed", c: "currentColor" } } }, cel: { c: { font: MONO, bd: { e: 0, eb: 1, s: "dashed", c: "currentColor" } } } }) },
  { id: "gare", n: "Panneau de gare", d: () => ({ traits: "aucun", esp: 4, lf: "#16161a", lr: 4, px: 14, py: 11, tc: "#9a9aa5" }), p: () => ({ tete: { d: { fs: 12 }, c: { maj: "uppercase", ls: 1 } }, cel: { c: { font: MONO, maj: "uppercase", gras: "700", ls: 1, color: "#ffd23c" } } }) },
];
