/* Origami Atelier : d'autres retouches pour la chaîne d'un objet (rubrique « Effets », « Filtres et retouches » ; voir FX et filtreChaine, moteur.js) :
   deux couleurs, une seule couleur gardée, netteté, tons, lueur, dessin au trait, trame de journal, pixels, ondulation, glitch, liseré… Elles vont sur une
   image, une vidéo, un texte, un bouton, une section, sans toucher au fichier.
   Chacune est notée dans c.fx = [{ t, … }] comme les autres, et s'écrit en primitives SVG (fe…), au même rendu dans Chromium et dans Safari :
     metEffet(type, famille, nom, { clé : [libellé, min, max, pas, défaut, unité] }, k => primitives, { … })
   k : ce que filtreChaine prête à l'effet
     in, out    ce qu'il retouche, et le nom que doit porter son résultat            v(clé)   un réglage ; x : la retouche telle qu'elle est notée
     t(n)       un nom à lui, pour un résultat intermédiaire                          c(v, d)  « flood-color » d'une couleur (celles du thème le suivent d'elles-mêmes)
     lg(px)     une longueur, pour stdDeviation ou radius (les deux sens)             lx, ly   la même, dans un seul sens
     fq(px)     une période, pour baseFrequency                                       deborde(px)  la zone du filtre s'agrandit d'autant
     flou(in, px, out)  un flou dont les bords ne fondent pas                         fin(in, { masque, f })  mêle le résultat à l'image d'avant, dans sa forme
     R          la taille de l'objet, pour les effets faits de carreaux (bb : 1)
   Le dernier argument, pour le volet (plus-filtres.js) : coul [[clé, libellé, couleur de départ]], echange (les deux couleurs s'échangent), choix, coches,
   aide, g (un tirage au hasard), texte (ce qui change quand on le pose sur des lettres ou une image détourée) ; pour le filtre : bb, large.
   Les effets faits de carreaux (pixels, trame, lignes) et le vignettage se placent en parts de l'objet (primitiveUnits='objectBoundingBox') : Safari ne
   place rien en pixels par rapport à l'objet. c.fxr = [largeur, hauteur] note sa taille, pour que les carreaux soient carrés ; ils suivent ensuite sa taille. */
"use strict";
const EFFETS = {};
const EFFETS_FAMILLES = [["couleur", "Couleurs"], ["lumiere", "Lumière et netteté"], ["dessin", "Dessin et imprimerie"], ["matiere", "Matière"], ["deforme", "Déformation"], ["forme", "Autour de la forme"]];
const LUM_ALPHA = "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .2126 .7152 .0722 0 0";      // la clarté d'un point devient son opacité : de quoi le teinter ou le découper
function metEffet(t, fam, nom, r, h, plus) { FX[t] = [nom, r]; EFFETS[t] = Object.assign({ fam, h }, plus); }
const pente = (in_, a, b, out) => `<feComponentTransfer in='${in_}' result='${out}'><feFuncA type='linear' slope='${n3(a)}' intercept='${n3(b)}'/></feComponentTransfer>`;      // l'opacité : a × elle + b
const matrice = (in_, v, out) => `<feColorMatrix in='${in_}' type='matrix' values='${v}' result='${out}'/>`;
const canauxRVB = (in_, f, out) => `<feComponentTransfer in='${in_}' result='${out}'>${["R", "G", "B"].map(c => `<feFunc${c} ${f}/>`).join("")}</feComponentTransfer>`;
const compose = (a, b, op, out, k) => `<feComposite in='${a}' in2='${b}' operator='${op}'${k ? k.map((v, i) => v ? ` k${i + 1}='${n3(v)}'` : "").join("") : ""} result='${out}'/>`;
const aplat = (coul, out, place) => `<feFlood${place ? ` x='${n5(place[0])}' y='${n5(place[1])}' width='${n5(place[2])}' height='${n5(place[3])}'` : ""} ${coul} result='${out}'/>`;
const teinteFixe = (in_, v, a, out) => { const q = teinteNue(v), l = [1, 3, 5].map(i => n3(parseInt((q.c || "#000000").slice(i, i + 2), 16) / 255)); return matrice(in_, `0 0 0 0 ${l[0]}  0 0 0 0 ${l[1]}  0 0 0 0 ${l[2]}  0 0 0 ${n3(a * (q.a == null ? 1 : q.a))} 0`, out); };      // la même chose sans aplat : Safari n'a pas la place d'en peindre un quand l'effet déborde de l'objet (sa zone fait alors 100 000 px) ; la couleur du thème y est écrite en dur, voir Degrades.themeChange
const plonge = (coul, masque, k, n) => aplat(coul, k.t(n + "0")) + compose(k.t(n + "0"), masque, "in", k.t(n));      // une couleur, avec l'opacité d'un masque
const cosD = a => Math.cos(a * Math.PI / 180), sinD = a => Math.sin(a * Math.PI / 180);

function outilsEffet(x, i, cur, ech, bb, R, note) {      // le « k » d'un effet (voir en tête)
  const t = n => `t${i}${n}`, v = c => valFx(x, c), k = {
    x, in: cur, out: `s${i}`, t, v, R, bb,
    c: (w, d) => { const q = propreCss(w || d).replace(/['"<>]/g, ""); return `flood-color='${q}'`; },
    lg: p => bb ? `${n5(p / R[0])} ${n5(p / R[1])}` : n3(p * ech), lx: p => bb ? n5(p / R[0]) : n3(p * ech), ly: p => bb ? n5(p / R[1]) : n3(p * ech),
    net: () => note.net(), fq: p => +(1 / Math.max(0.5, p * ech)).toFixed(5), deborde: p => note.marge(p * ech),
    flou: (a, p, out) => { note.net(); return `<feGaussianBlur in='${a}' stdDeviation='${typeof p === "string" ? p : k.lg(p)}' edgeMode='duplicate'/><feComponentTransfer result='${out}'><feFuncA type='linear' slope='0' intercept='1'/></feComponentTransfer>`; },
    fin: (a, o) => { o = o || {}; const f = o.f == null ? (FX[x.t][1].f && !o.entier ? v("f") / 100 : 1) : o.f, r = f >= 1 ? "" : t("z");
      return (o.masque ? compose(a, cur, "in", r || k.out) : r ? "" : `<feMerge result='${k.out}'><feMergeNode in='${a}'/></feMerge>`) + (r ? compose(o.masque ? r : a, cur, "arithmetic", k.out, [0, f, 1 - f, 0]) : ""); },
  };
  return k;
}

/* ---------- les couleurs ---------- */
metEffet("duo", "couleur", "Deux ou trois couleurs", { con: ["Contraste", 50, 300, 5, 115, "%"], f: ["Force", 0, 100, 1, 100, "%"] }, k => {
  const s = k.v("con") / 100, b = 0.5 - s / 2, c3 = k.x.c3;
  return matrice(k.in, LUM_ALPHA, k.t("a")) + aplat(k.c(k.x.c, "#281467"), k.t("b"))
    + (c3 ? pente(k.t("a"), 2 * s, 2 * b, k.t("m")) + plonge(k.c(c3), k.t("m"), k, "c") + compose(k.t("c"), k.t("b"), "over", k.t("d")) + pente(k.t("a"), 2 * s, 2 * b - 1, k.t("n")) + plonge(k.c(k.x.c2, "#ffe0d9"), k.t("n"), k, "e") + compose(k.t("e"), k.t("d"), "over", k.t("r"))
      : pente(k.t("a"), s, b, k.t("m")) + plonge(k.c(k.x.c2, "#ffe0d9"), k.t("m"), k, "c") + compose(k.t("c"), k.t("b"), "over", k.t("r"))) + k.fin(k.t("r"), { masque: 1 });
}, { coul: [["c", "Les sombres", "#281467"], ["c3", "Les milieux (au choix)"], ["c2", "Les clairs", "#ffe0d9"]], echange: 1, aide: "Les sombres prennent une couleur, les clairs une autre : une photo entre dans la palette du site. Les couleurs du thème suivent le thème." });
metEffet("voile", "couleur", "Voile de couleur", { f: ["Force", 0, 100, 1, 45, "%"] }, k => aplat(k.c(k.x.c, "#9781ff"), k.t("a")) + `<feBlend in='${k.t("a")}' in2='${k.in}' mode='${/^[a-z-]+$/.test(k.x.m || "") ? k.x.m : "color"}' result='${k.t("b")}'/>` + k.fin(k.t("b"), { masque: 1 }),
  { coul: [["c", "Couleur", "@c3"]], choix: [["m", "Mélange", [["", "Teinter (la lumière reste)"], ["multiply", "Foncer"], ["screen", "Éclaircir"], ["overlay", "Contraster"], ["soft-light", "Doucement"], ["hard-light", "Fort"], ["color-dodge", "Brûler les clairs"], ["color-burn", "Brûler les sombres"], ["difference", "Différence"], ["normal", "Recouvrir"]]]] });
metEffet("chaleur", "couleur", "Chaud, froid", { te: ["Froid, chaud", -100, 100, 1, 35, ""], ti: ["Vert, magenta", -100, 100, 1, 0, ""] }, k => { const a = k.v("te") / 100, b = k.v("ti") / 100;
  return matrice(k.in, `${n3(1 + 0.24 * a + 0.1 * b)} 0 0 0 0  0 ${n3(1 + 0.04 * a - 0.2 * b)} 0 0 0  0 0 ${n3(1 - 0.34 * a + 0.1 * b)} 0 0  0 0 0 1 0`, k.out); });
metEffet("nbc", "couleur", "Noir et blanc choisi", { r: ["Rouges", -100, 200, 1, 50, "%"], v: ["Verts", -100, 200, 1, 40, "%"], b: ["Bleus", -100, 200, 1, 10, "%"], f: ["Force", 0, 100, 1, 100, "%"] }, k => { const l = ["r", "v", "b"].map(c => n3(k.v(c) / 100)).join(" ") + " 0 0  ";
  return matrice(k.in, l + l + l + "0 0 0 1 0", k.t("a")) + k.fin(k.t("a")); }, { aide: "Comme un filtre de couleur devant l'objectif : monter les rouges éclaircit la peau, descendre les bleus assombrit le ciel." });
metEffet("garde", "couleur", "Une seule couleur gardée", { te: ["Teinte gardée", 0, 360, 1, 0, "°"], l: ["Tolérance", 0, 100, 1, 55, "%"], f: ["Force", 0, 100, 1, 100, "%"] }, k => {
  const h = k.v("te"), d = [h, h - 120, h + 120].map(a => cosD(a) * 1), g = 5, s = 0.62 - 0.55 * k.v("l") / 100;      // la part d'une couleur qui va dans la direction de la teinte : 1 pour la teinte pure, 0 pour un gris
  return matrice(k.in, `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ${d.map(v => n3(v * g)).join(" ")} 0 ${n3(-g * s + 0.5)}`, k.t("m")) + `<feColorMatrix in='${k.in}' type='saturate' values='0' result='${k.t("g")}'/>` + compose(k.in, k.t("m"), "in", k.t("c")) + compose(k.t("c"), k.t("g"), "over", k.t("r")) + k.fin(k.t("r"), { masque: 1 }); },
  { aide: "Le reste passe en noir et blanc. 0 : rouge, 60 : jaune, 120 : vert, 200 : bleu ciel, 240 : bleu, 300 : rose." });
metEffet("canaux", "couleur", "Couleurs échangées", { f: ["Force", 0, 100, 1, 100, "%"] }, k => { const m = { "": "0 0 1 0 0  0 1 0 0 0  1 0 0 0 0", v: "0 1 0 0 0  1 0 0 0 0  0 0 1 0 0", b: "1 0 0 0 0  0 0 1 0 0  0 1 0 0 0", t: "0 1 0 0 0  0 0 1 0 0  1 0 0 0 0", u: "0 0 1 0 0  1 0 0 0 0  0 1 0 0 0", i: "-.25 1.5 -.25 0 0  .75 .25 0 0 0  .05 .3 .65 0 0" }[k.x.p || ""] || "1 0 0 0 0  0 1 0 0 0  0 0 1 0 0";
  return matrice(k.in, m + "  0 0 0 1 0", k.t("a")) + k.fin(k.t("a")); }, { choix: [["p", "Échange", [["", "Rouge et bleu"], ["v", "Rouge et vert"], ["b", "Vert et bleu"], ["t", "Tourner d'un cran"], ["u", "Tourner de deux crans"], ["i", "Infrarouge (les feuilles rougissent)"]]]] });
metEffet("solar", "couleur", "Solarisation", { n: ["Retournements", 1, 6, 1, 1, ""], f: ["Force", 0, 100, 1, 100, "%"] }, k => { const n = k.v("n"), l = []; for (let i = 0; i <= n + 1; i++) l.push(i % 2); return canauxRVB(k.in, `type='table' tableValues='${l.join(" ")}'`, k.t("a")) + k.fin(k.t("a")); },
  { aide: "Les tons se retournent en négatif au milieu, comme un tirage exposé à la lumière." });

/* ---------- la lumière et la netteté ---------- */
metEffet("tons", "lumiere", "Ombres et lumières", { om: ["Ombres", -100, 100, 1, 30, ""], hl: ["Hautes lumières", -100, 100, 1, -15, ""], no: ["Noirs délavés", 0, 100, 1, 0, "%"], bl: ["Blancs baissés", 0, 100, 1, 0, "%"] }, k => {
  const om = k.v("om") / 100, hl = k.v("hl") / 100, no = k.v("no") / 100 * 0.45, bl = k.v("bl") / 100 * 0.45, N = 20, l = []; let avant = -1;
  for (let i = 0; i <= N; i++) { const x = i / N, y = x + om * 0.28 * 9.48 * x * (1 - x) ** 3 + hl * 0.28 * 9.48 * x ** 3 * (1 - x); avant = Math.max(avant, Math.max(0, Math.min(1, y))); l.push(n3(no + avant * (1 - no - bl))); }
  return canauxRVB(k.in, `type='table' tableValues='${l.join(" ")}'`, k.out); });
metEffet("lueur", "lumiere", "Lueur", { f: ["Force", 0, 300, 5, 90, "%"], r: ["Étendue", 1, 150, 1, 18, "px"], s: ["Seulement les plus clairs", 0, 95, 1, 45, "%"] }, k => {
  const s = k.v("s") / 100, f = k.v("f") / 100, d = !!k.x.deb; if (d) k.deborde(3 * k.v("r"));
  return canauxRVB(k.in, `type='linear' slope='${n3(1 / (1 - s))}' intercept='${n3(-s / (1 - s))}'`, k.t("a")) + (k.x.c ? (q => matrice(k.t("a"), `${q[0]} 0 0 0 0  0 ${q[1]} 0 0 0  0 0 ${q[2]} 0 0  0 0 0 1 0`, k.t("a")))([1, 3, 5].map(i => n3(parseInt((teinteNue(k.x.c).c || "#ffffff").slice(i, i + 2), 16) / 255))) : "")
    + `<feGaussianBlur in='${k.t("a")}' stdDeviation='${k.lg(k.v("r"))}'${d && !k.bb ? "" : " edgeMode='duplicate'"} result='${k.t("b")}'/>` + (d ? `<feComponentTransfer in='${k.t("b")}' result='${k.t("b")}'>${["R", "G", "B", "A"].map(c => `<feFunc${c} type='linear' slope='${n3(c === "A" ? f : 1)}'/>`).join("")}</feComponentTransfer>` : canauxRVB(k.t("b"), `type='linear' slope='${n3(f)}'`, k.t("b")))
    + `<feBlend in='${k.t("b")}' in2='${k.in}' mode='screen' result='${k.t("r")}'/>` + k.fin(k.t("r"), { masque: !d, f: 1 }); },
  { coul: [["c", "Teinte (au choix)"]], coches: [["deb", "Elle déborde de l'objet (texte, image détourée)"]], texte: { deb: true }, aide: "Les parties claires rayonnent, comme un projecteur dans la fumée." });
metEffet("vignettage", "lumiere", "Vignettage", { f: ["Force", 0, 100, 1, 60, "%"], tl: ["Étendue", 5, 100, 1, 45, "%"] }, k => { const m = k.v("tl") / 100 * 0.36, f = k.v("f") / 100;
  return aplat("flood-color='#000000'", k.t("a"), [m, m, 1 - 2 * m, 1 - 2 * m]) + `<feOffset in='${k.t("a")}' dx='0' dy='0' x='0' y='0' width='1' height='1' result='${k.t("a1")}'/><feTile in='${k.t("a1")}' x='0' y='0' width='1' height='1' result='${k.t("a2")}'/><feGaussianBlur in='${k.t("a2")}' stdDeviation='${n5(m * 0.62)} ${n5(m * 0.62)}' edgeMode='duplicate' result='${k.t("b")}'/>` + (k.x.vide ? compose(k.in, k.t("b"), "in", k.t("r")) + k.fin(k.t("r"))
    : aplat(k.c(k.x.c, "#000000"), k.t("c"), [0, 0, 1, 1]) + compose(k.t("c"), k.t("b"), "out", k.t("d")) + pente(k.t("d"), f, 0, k.t("e")) + compose(k.t("e"), k.in, "over", k.t("r")) + k.fin(k.t("r"), { masque: 1, f: 1 })); },
  { bb: 1, coul: [["c", "Couleur des bords", "#000000"]], coches: [["vide", "Les bords deviennent transparents"]] });
metEffet("nettete", "lumiere", "Netteté et clarté", { f: ["Force", 0, 500, 5, 100, "%"], r: ["Finesse", 0.4, 80, 0.1, 1.5, "px"] }, k => { const f = k.v("f") / 100; return k.flou(k.in, k.v("r"), k.t("b")) + compose(k.in, k.t("b"), "arithmetic", k.out, [0, 1 + f, -f, 0]); },
  { aide: "Finesse petite : les détails. Grande (30 à 60) : du relief dans toute l'image." });
metEffet("file", "lumiere", "Flou filé", { f: ["Longueur", 0, 150, 1, 20, "px"] }, k => k.flou(k.in, k.x.sens === "v" ? (k.bb ? `0 ${k.ly(k.v("f"))}` : `0 ${k.lg(k.v("f"))}`) : (k.bb ? `${k.lx(k.v("f"))} 0` : `${k.lg(k.v("f"))} 0`), k.t("a")) + k.fin(k.t("a"), { masque: 1, f: 1 }),
  { choix: [["sens", "Sens", [["", "Horizontal"], ["v", "Vertical"]]]], aide: "Comme un objet qui passe vite devant l'appareil." });

/* ---------- dessiner, imprimer ---------- */
metEffet("contours", "dessin", "Dessin au trait", { e: ["Trait", 0.4, 12, 0.1, 1.4, "px"], s: ["Détails", 1, 100, 1, 50, "%"], f: ["Force", 0, 100, 1, 100, "%"] }, k => {
  const e = k.v("e"), g = 3 + k.v("s") / 100 * 26, fond = k.x.sur || ""; k.net();
  return matrice(k.in, LUM_ALPHA, k.t("a")) + (e < 2.4 ? "" : `<feGaussianBlur in='${k.t("a")}' stdDeviation='${k.lg(e * 0.5)}' edgeMode='duplicate' result='${k.t("b")}'/>`) + `<feGaussianBlur in='${k.t("a")}' stdDeviation='${k.lg(Math.max(1, e * 1.5))}' edgeMode='duplicate' result='${k.t("c")}'/>`      // (un flou de moins d'un pixel n'est pas le même d'un navigateur à l'autre)
    + compose(k.t("c"), k.t(e < 2.4 ? "a" : "b"), "arithmetic", k.t("d"), [0, g, -g, n3(-g * 0.018)]) + plonge(k.c(k.x.c, "#14121c"), k.t("d"), k, "e")
    + (fond === "seul" ? k.fin(k.t("e"), { masque: 1 }) : (fond === "img" ? compose(k.t("e"), k.in, "over", k.t("r")) : aplat(k.c(k.x.c2, "#ffffff"), k.t("p")) + compose(k.t("e"), k.t("p"), "over", k.t("r"))) + k.fin(k.t("r"), { masque: 1 })); },
  { coul: [["c", "Trait", "#14121c"], ["c2", "Papier", "#ffffff"]], echange: 1, choix: [["sur", "Dessiné", [["", "Sur du papier"], ["img", "Sur l'image même"], ["seul", "Seul (le reste transparent)"]]]] });
metEffet("aplats", "dessin", "Aplats (affiche)", { n: ["Tons", 2, 16, 1, 5, ""], ad: ["Lisser", 0, 20, 0.5, 2, "px"], f: ["Force", 0, 100, 1, 100, "%"] }, k => { const n = k.v("n"), ad = k.v("ad"), l = Array.from({ length: n }, (z, i) => n3(i / (n - 1))).join(" ");
  return (ad > 0 ? k.flou(k.in, ad, k.t("a")) : "") + canauxRVB(ad > 0 ? k.t("a") : k.in, `type='discrete' tableValues='${l}'`, k.t("b")) + k.fin(k.t("b"), { masque: ad > 0 }); });
metEffet("seuil", "dessin", "Noir ou blanc (pochoir)", { s: ["Seuil", 0, 100, 1, 45, "%"], d: ["Douceur", 0, 100, 1, 6, "%"], ad: ["Lisser", 0, 20, 0.5, 1, "px"], f: ["Force", 0, 100, 1, 100, "%"] }, k => {
  const p = 1 / (0.01 + k.v("d") / 100), ad = k.v("ad"), vi = k.x.vide || "";
  return (ad > 0 ? k.flou(k.in, ad, k.t("g")) : "") + matrice(ad > 0 ? k.t("g") : k.in, LUM_ALPHA, k.t("a")) + pente(k.t("a"), p, 0.5 - p * k.v("s") / 100, k.t("m"))
    + (vi === "c" ? aplat(k.c(k.x.c, "#0b0a10"), k.t("b")) + compose(k.t("b"), k.t("m"), "out", k.t("r")) : plonge(k.c(k.x.c2, "#ffffff"), k.t("m"), k, "c") + (vi === "s" ? `<feMerge result='${k.t("r")}'><feMergeNode in='${k.t("c")}'/></feMerge>` : aplat(k.c(k.x.c, "#0b0a10"), k.t("b")) + compose(k.t("c"), k.t("b"), "over", k.t("r")))) + k.fin(k.t("r"), { masque: 1 }); },
  { coul: [["c", "Sombres", "#0b0a10"], ["c2", "Clairs", "#ffffff"]], echange: 1, choix: [["vide", "Transparence", [["", "Aucune"], ["c", "Les clairs s'effacent"], ["s", "Les sombres s'effacent"]]]], aide: "Une photo devient un pochoir à deux couleurs. Avec les clairs effacés, l'encre se pose sur ce qui est derrière." });
metEffet("trame", "dessin", "Trame de journal", { tl: ["Points", 5, 60, 0.5, 8, "px"], con: ["Netteté des points", 1, 20, 0.5, 8, ""], lum: ["Lumière", -100, 100, 1, 0, ""], f: ["Force", 0, 100, 1, 100, "%"] }, k => {
  const q = k.x.dr ? 1 : 1.41421, t = Math.max(k.x.dr ? 5 : 7, k.v("tl") * q), w = 1 / Math.max(1, Math.round(k.R[0] / t)), h = 1 / Math.max(1, Math.round(k.R[1] / t)), c = k.v("con"), a = 0.3 / (k.x.dr ? 1 : 1.35);      // a : la moitié du côté d'un point, avant qu'il soit flouté en cône
  const pt = (x, y, n) => aplat("flood-color='#ffffff'", k.t("p" + n), [Math.max(0, (x - a) * w), Math.max(0, (y - a) * h), (Math.min(1, x + a) - Math.max(0, x - a)) * w, (Math.min(1, y + a) - Math.max(0, y - a)) * h]), L = k.x.dr ? [[0.5, 0.5]] : [[0.5, 0.5], [0, 0], [1, 0], [0, 1], [1, 1]];
  return L.map((p, n) => pt(p[0], p[1], n)).join("") + `<feMerge x='0' y='0' width='${n5(w)}' height='${n5(h)}' result='${k.t("q")}'>${L.map((p, n) => `<feMergeNode in='${k.t("p" + n)}'/>`).join("")}</feMerge><feTile in='${k.t("q")}' x='0' y='0' width='1' height='1' result='${k.t("u")}'/>`
    + `<feGaussianBlur in='${k.t("u")}' stdDeviation='${n5(w * 0.24 / (k.x.dr ? 1 : 1.35))} ${n5(h * 0.24 / (k.x.dr ? 1 : 1.35))}' edgeMode='duplicate' result='${k.t("g")}'/>` + matrice(k.in, LUM_ALPHA, k.t("l0")) + `<feComponentTransfer in='${k.t("l0")}' result='${k.t("l")}'><feFuncA type='table' tableValues='${Array.from({ length: 17 }, (z, i) => n3(1 - (i / 16) ** (0.6 / 2 ** (k.v("lum") / 50)))).join(" ")}'/></feComponentTransfer>`
    + compose(k.t("g"), k.t("l"), "arithmetic", k.t("m"), [0, 1.5, 1, -1]) + pente(k.t("m"), c, 0, k.t("n")) + (k.x.coul ? matrice(k.in, "1.15 0 0 0 0  0 1.15 0 0 0  0 0 1.15 0 0  0 0 0 0 1", k.t("i")) + compose(k.t("i"), k.t("n"), "in", k.t("e")) : plonge(k.c(k.x.c, "#14121c"), k.t("n"), k, "e"))
    + aplat(k.c(k.x.c2, "#f4f0e6"), k.t("o"), [0, 0, 1, 1]) + compose(k.t("e"), k.t("o"), "over", k.t("r")) + k.fin(k.t("r"), { masque: 1 }); },
  { bb: 1, coul: [["c", "Encre", "#14121c"], ["c2", "Papier", "#f4f0e6"]], echange: 1, coches: [["coul", "Les points gardent les couleurs de l'image"], ["dr", "Points droits (sinon : en biais)"]], aide: "Les points grossissent dans les sombres, comme dans un journal. Leur nombre ne change pas d'un écran à l'autre." });
metEffet("peinture", "dessin", "Peinture", { r: ["Pinceau", 0.5, 14, 0.5, 3, "px"], f: ["Force", 0, 100, 1, 100, "%"] }, k => { const r = k.v("r"), m = (op, a, p, out) => `<feMorphology in='${a}' operator='${op}' radius='${k.lg(p)}' result='${out}'/>`; k.net();
  return m("dilate", k.in, r, k.t("a")) + m("erode", k.t("a"), 2 * r, k.t("b")) + m("dilate", k.t("b"), r, k.t("c")) + `<feTurbulence type='fractalNoise' baseFrequency='${k.fq(r * 5)}' numOctaves='2' seed='7' result='${k.t("n")}'/>` + matrice(k.t("n"), "1 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 0 1", k.t("q")) + `<feDisplacementMap in='${k.t("c")}' in2='${k.t("q")}' scale='${k.lx(r * 5)}' xChannelSelector='R' yChannelSelector='G' result='${k.t("d")}'/>` + compose(k.t("d"), k.in, "over", k.t("r")) + k.fin(k.t("r"), { masque: 1 }); });
metEffet("relief", "dessin", "Relief", { e: ["Épaisseur", 0.5, 12, 0.5, 1.5, "px"], a: ["Lumière", 0, 360, 5, 315, "°"], f: ["Force", 0, 100, 1, 80, "%"] }, k => { const dx = cosD(k.v("a")) * k.v("e"), dy = sinD(k.v("a")) * k.v("e");
  return matrice(k.in, LUM_ALPHA, k.t("a")) + `<feOffset in='${k.t("a")}' dx='${k.lx(-dx)}' dy='${k.ly(-dy)}' result='${k.t("b")}'/><feOffset in='${k.t("a")}' dx='${k.lx(dx)}' dy='${k.ly(dy)}' result='${k.t("c")}'/>` + compose(k.t("b"), k.t("c"), "arithmetic", k.t("d"), [0, 1.6, -1.6, 0.5])
    + aplat("flood-color='#000000'", k.t("n")) + plonge("flood-color='#ffffff'", k.t("d"), k, "w") + compose(k.t("w"), k.t("n"), "over", k.t("g")) + (k.x.gris ? k.fin(k.t("g"), { masque: 1 }) : `<feBlend in='${k.t("g")}' in2='${k.in}' mode='hard-light' result='${k.t("r")}'/>` + k.fin(k.t("r"), { masque: 1 })); },
  { coches: [["gris", "Le relief seul, en gris"]] });

/* ---------- la matière ---------- */
metEffet("balayage", "matiere", "Lignes d'écran", { f: ["Force", 0, 100, 1, 35, "%"], tl: ["Écart", 2, 60, 0.5, 4, "px"], ep: ["Épaisseur", 10, 90, 1, 50, "%"] }, k => { const v = k.x.sens === "v", n = 1 / Math.max(1, Math.round(k.R[v ? 0 : 1] / k.v("tl"))), e = n * k.v("ep") / 100;
  return aplat(k.c(k.x.c, "#000000") + ` flood-opacity='${n3(k.v("f") / 100)}'`, k.t("a"), v ? [0, 0, e, 1] : [0, 0, 1, e]) + `<feOffset in='${k.t("a")}' dx='0' dy='0' x='0' y='0' width='${v ? n5(n) : 1}' height='${v ? 1 : n5(n)}' result='${k.t("b")}'/><feTile in='${k.t("b")}' x='0' y='0' width='1' height='1' result='${k.t("c")}'/>` + compose(k.t("c"), k.in, "over", k.t("r")) + k.fin(k.t("r"), { masque: 1, f: 1 }); },
  { bb: 1, coul: [["c", "Couleur", "#000000"]], choix: [["sens", "Sens", [["", "Horizontales"], ["v", "Verticales"]]]] });

/* ---------- déformer ---------- */
metEffet("rvb", "deforme", "Couleurs décalées", { f: ["Décalage", 0, 80, 0.5, 5, "px"], a: ["Direction", 0, 360, 5, 0, "°"] }, k => { const d = k.v("f"), dx = cosD(k.v("a")) * d, dy = sinD(k.v("a")) * d, p = k.x.p || "", A = "  0 0 0 1 0"; if (k.x.deb) k.deborde(d);
  const L = { "": ["1 0 0", "0 1 0", "0 0 1"], v: ["0 1 0", "", "1 0 1"], b: ["0 0 1", "", "1 1 0"] }[p] || ["1 0 0", "", "0 1 1"], part = (q, n) => { const w = q.split(" "); return matrice(k.in, `${w[0]} 0 0 0 0  0 ${w[1]} 0 0 0  0 0 ${w[2]} 0 0${A}`, k.t(n + "0")); };
  let h = part(L[0], "a") + `<feOffset in='${k.t("a0")}' dx='${k.lx(-dx)}' dy='${k.ly(-dy)}' result='${k.t("a")}'/>` + part(L[2], "c") + `<feOffset in='${k.t("c0")}' dx='${k.lx(dx)}' dy='${k.ly(dy)}' result='${k.t("c")}'/>`, fin = `<feBlend in='${k.t("a")}' in2='${k.t("c")}' mode='screen' result='${k.t("r")}'/>`;
  if (L[1]) { h += part(L[1], "b"); fin += `<feBlend in='${k.t("b0")}' in2='${k.t("r")}' mode='screen' result='${k.t("s")}'/>`; }
  return h + fin + k.fin(k.t(L[1] ? "s" : "r"), { masque: !k.x.deb, f: 1 }); },
  { choix: [["p", "Couleurs", [["", "Rouge, vert, bleu"], ["r", "Rouge et cyan (lunettes 3D)"], ["v", "Vert et magenta"], ["b", "Bleu et jaune"]]]], coches: [["deb", "Il déborde de l'objet (texte, image détourée)"]], texte: { deb: true } });
const SENS_ONDE = (sens, f) => sens === "h" ? `0.00001 ${f}` : sens === "v" ? `${f} 0.00001` : f;      // les ondes changent de haut en bas (et poussent de côté), de gauche à droite, ou partout
metEffet("ondule", "deforme", "Ondulation", { f: ["Force", 0, 200, 1, 18, "px"], tl: ["Longueur des ondes", 8, 800, 1, 120, "px"], n: ["Détails", 1, 5, 1, 1, ""] }, k => { const s = k.x.sens || "", d = !!k.x.deb; if (d) k.deborde(k.v("f") * 1.4);
  return `<feTurbulence type='fractalNoise' baseFrequency='${SENS_ONDE(s, k.fq(k.v("tl")))}' numOctaves='${k.v("n")}' seed='${1 + (+k.x.g || 3) % 997}' result='${k.t("a")}'/>` + matrice(k.t("a"), `${s === "v" ? "0 0 0 0 .5" : "1 0 0 0 0"}  ${s === "h" ? "0 0 0 0 .5" : "0 1 0 0 0"}  0 0 0 0 0  0 0 0 0 1`, k.t("b"))
    + `<feDisplacementMap in='${k.in}' in2='${k.t("b")}' scale='${k.lx(k.v("f") * 3)}' xChannelSelector='R' yChannelSelector='G' result='${k.t("c")}'/>` + (d ? k.fin(k.t("c"), { f: 1 }) : compose(k.t("c"), k.in, "over", k.t("r")) + k.fin(k.t("r"), { masque: 1, f: 1 })); },
  { g: 1, choix: [["sens", "Sens", [["", "Partout (eau, chaleur)"], ["h", "De côté (drapeau)"], ["v", "De haut en bas"]]]], coches: [["deb", "Elle déborde de l'objet (texte, image détourée)"]], texte: { deb: true } });
metEffet("tranches", "deforme", "Bandes décalées", { f: ["Décalage", 0, 300, 1, 28, "px"], tl: ["Hauteur des bandes", 4, 400, 1, 45, "px"], q: ["Quantité", 1, 100, 1, 45, "%"] }, k => { const d = !!k.x.deb, q = k.v("q") / 100, v = k.x.sens === "v"; if (d) k.deborde(k.v("f"));
  const r = hasardDe(7 + (+k.x.g || 0)), N = 24, l = Array.from({ length: N }, () => r() < q ? n3(r() < 0.5 ? 0.5 - 0.5 * (0.3 + 0.7 * r()) : 0.5 + 0.5 * (0.3 + 0.7 * r())) : 0.5);      // un bruit découpé en paliers : des bandes de hauteurs inégales, décalées d'un coup
  return `<feTurbulence type='fractalNoise' baseFrequency='${SENS_ONDE(v ? "v" : "h", k.fq(k.v("tl") * 2))}' numOctaves='2' seed='${1 + (+k.x.g || 3) % 997}' result='${k.t("a")}'/>` + matrice(k.t("a"), "2.2 0 0 0 -.6  2.2 0 0 0 -.6  0 0 0 0 0  0 0 0 0 1", k.t("b")) + `<feComponentTransfer in='${k.t("b")}' result='${k.t("c")}'><feFuncR type='discrete' tableValues='${v ? ".5" : l.join(" ")}'/><feFuncG type='discrete' tableValues='${v ? l.join(" ") : ".5"}'/></feComponentTransfer>`
    + `<feDisplacementMap in='${k.in}' in2='${k.t("c")}' scale='${k.lx(k.v("f") * 2)}' xChannelSelector='R' yChannelSelector='G' result='${k.t("d")}'/>` + (d ? k.fin(k.t("d"), { f: 1 }) : compose(k.t("d"), k.in, "over", k.t("r")) + k.fin(k.t("r"), { masque: 1, f: 1 })); },
  { g: 1, choix: [["sens", "Sens", [["", "Bandes couchées"], ["v", "Bandes debout"]]]], coches: [["deb", "Elles débordent de l'objet (texte, image détourée)"]], texte: { deb: true }, aide: "Des bandes glissent de côté, comme un signal qui saute. Avec « Couleurs décalées » : un vrai bug." });
metEffet("pixels", "deforme", "Gros pixels", { tl: ["Carreaux", 4, 120, 1, 14, "px"], f: ["Force", 0, 100, 1, 100, "%"] }, k => { const t = k.v("tl"), w = 1 / Math.max(1, Math.round(k.R[0] / t)), h = 1 / Math.max(1, Math.round(k.R[1] / t));
  return k.flou(k.in, t * 0.3, k.t("a")) + aplat("flood-color='#000000'", k.t("b"), [w * 0.42, h * 0.42, w * 0.16, h * 0.16]) + `<feOffset in='${k.t("b")}' dx='0' dy='0' x='0' y='0' width='${n5(w)}' height='${n5(h)}' result='${k.t("c")}'/><feTile in='${k.t("c")}' x='0' y='0' width='1' height='1' result='${k.t("d")}'/>`
    + compose(k.t("a"), k.t("d"), "in", k.t("e")) + `<feMorphology in='${k.t("e")}' operator='dilate' radius='${n5(w * 0.46)} ${n5(h * 0.46)}' result='${k.t("g")}'/>` + compose(k.t("g"), k.t("a"), "over", k.t("r")) + k.fin(k.t("r"), { masque: 1 }); },
  { bb: 1, aide: "Le nombre de carreaux ne change pas d'un écran à l'autre : ils suivent la taille de l'objet." });
metEffet("echo", "deforme", "Écho (copies décalées)", { d: ["Décalage", 0, 200, 1, 18, "px"], a: ["Direction", 0, 360, 5, 0, "°"], n: ["Copies", 1, 5, 1, 2, ""], f: ["Force", 0, 100, 1, 45, "%"] }, k => { const d = k.v("d"), dx = cosD(k.v("a")) * d, dy = sinD(k.v("a")) * d, n = k.v("n"), deb = !!k.x.deb, l = []; if (deb) k.deborde(d * n); let h = "";
  for (let i = n; i >= 1; i--) { h += `<feOffset in='${k.in}' dx='${k.lx(dx * i)}' dy='${k.ly(dy * i)}' result='${k.t("a" + i)}'/>` + pente(k.t("a" + i), (k.v("f") / 100) ** (deb ? i * 0.8 : 1) / (deb ? 1 : 1 + (n - i) * 0.4), 0, k.t("b" + i)); l.push(k.t("b" + i)); }
  if (deb) return h + `<feMerge result='${k.out}'>${l.concat(k.in).map(x => `<feMergeNode in='${x}'/>`).join("")}</feMerge>`;      // les copies derrière l'objet
  return h + `<feMerge result='${k.t("r")}'>${[k.in].concat(l).map(x => `<feMergeNode in='${x}'/>`).join("")}</feMerge>` + k.fin(k.t("r"), { masque: 1, f: 1 }); },
  { coches: [["deb", "Les copies débordent, derrière l'objet (texte, image détourée)"]], texte: { deb: true } });

/* ---------- autour de la forme : un texte, une image détourée, une découpe ---------- */
metEffet("lisere", "forme", "Liseré autour de la forme", { e: ["Épaisseur", 1, 60, 0.5, 6, "px"], d: ["Douceur", 0, 100, 1, 0, "%"], f: ["Opacité", 0, 100, 1, 100, "%"] }, k => { const e = k.v("e"), d = k.v("d") / 100, p = 1.6 + (1 - d) * 22, f = k.v("f") / 100; k.deborde(e * 2.4);      // l'opacité floutée, puis durcie : un tour rond et lisse, à toute épaisseur
  return matrice(k.in, "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", k.t("a")) + `<feGaussianBlur in='${k.t("a")}' stdDeviation='${k.lg(e * 0.72)}'${k.bb ? " edgeMode='duplicate'" : ""} result='${k.t("b")}'/>` + pente(k.t("b"), p, -p * 0.07 * (1 - d), k.t("m"))
    + teinteFixe(k.t("m"), k.x.c || "#ffffff", f, k.t("c")) + compose(k.in, k.t("c"), "over", k.out); },
  { coul: [["c", "Couleur", "#ffffff"]], aide: "Comme un autocollant découpé : pour une image détourée (PNG, WebP à fond transparent), un texte, une forme." });
metEffet("dedans", "forme", "Ombre à l'intérieur", { f: ["Force", 0, 100, 1, 65, "%"], d: ["Distance", 0, 60, 0.5, 6, "px"], r: ["Flou", 0, 80, 0.5, 8, "px"], a: ["Lumière", 0, 360, 5, 225, "°"] }, k => { const dx = -cosD(k.v("a")) * k.v("d"), dy = -sinD(k.v("a")) * k.v("d");
  return aplat("flood-color='#000000'", k.t("p")) + compose(k.t("p"), k.in, "out", k.t("i")) + `<feGaussianBlur in='${k.t("i")}' stdDeviation='${k.lg(k.v("r"))}' edgeMode='duplicate' result='${k.t("b")}'/><feOffset in='${k.t("b")}' dx='${k.lx(dx)}' dy='${k.ly(dy)}' result='${k.t("o")}'/>`
    + plonge(k.c(k.x.c, "#000000") + ` flood-opacity='${n3(k.v("f") / 100)}'`, k.t("o"), k, "c") + compose(k.t("c"), k.in, "atop", k.out); },
  { coul: [["c", "Couleur", "#000000"]], large: 1, aide: "L'objet paraît découpé dans la page, en creux. L'ombre suit sa vraie forme, même détourée." });
