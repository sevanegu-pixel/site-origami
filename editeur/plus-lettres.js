/* Origami Atelier : les lettres, les traits et les lignes d'un texte, au-delà de la police et de la couleur. Ici, leur traduction en CSS :
   declCommun, declSurvol et compile (moteur.js) passent par ces fonctions ; les cases du volet sont dans plus-texte.js.
   Dans l'allure d'un objet (c) :
     lt { t, … }                l'effet des lettres (LETTRES) et ses réglages ; t : "non" au survol, pour enlever l'effet de tous les jours
     dt { s, e, d, c, i }       le dessin du trait choisi dans c.deco : sorte, épaisseur et distance en px, couleur ; i : faux, il traverse les jambages
     cap, chif, lig             petites capitales, dessin des chiffres, ligatures
     mots, equi                 la coupe des mots en bout de ligne, des lignes de longueur égale
     sensx                      le sens d'écriture (SENS_TEXTE)
     lmax, lmaxt, lmaxm         combien de lignes se montrent (ordinateur, tablette, téléphone ; 0 : toutes), la suite devient « … »
     lett { n, h, m, c, f, g }  la lettrine : hauteur en lignes, h : elle dépasse en haut, écart, couleur, police, graisse
     pl { v, t, c, g }          la première ligne : casse, taille en %, couleur, graisse
     puce { t, n, c, e, r }     les listes : puce, numéros, leur couleur, écart entre les lignes, retrait
     lnt { c, u, sv }           les liens dans ce texte : couleur, souligné ou non, couleur au survol
     par                        l'écart entre les paragraphes, en px
   Les longueurs d'un effet se comptent en centièmes de la taille des lettres : le même réglage va à un grand titre et à un petit, à l'ordinateur et au téléphone. */
"use strict";
const voileLettre = (c, k) => k >= 1 ? c : `color-mix(in srgb,${c} ${Math.max(0, Math.round(k * 100))}%,transparent)`;
const versLettre = (a, d) => [Math.sin(a * Math.PI / 180) * d, -Math.cos(a * Math.PI / 180) * d];      // comme l'angle d'un dégradé : 0 vers le haut, 90 vers la droite, 180 vers le bas
const suiteLettre = (n, f) => Array.from({ length: Math.max(0, Math.round(n)) }, (x, i) => f(i));
function traineeLettre(a, de, au, c) {  // des copies serrées, de la distance « de » à « au » : une épaisseur pleine
  const n = Math.min(120, Math.max(1, Math.ceil(au - de))), pas = (au - de) / n;
  return suiteLettre(n, i => { const [x, y] = versLettre(a, de + pas * (i + 1)); return [x, y, 0, c]; });
}
function tourLettre(r, c) {             // des copies tout autour : un bord rond, sans les pointes d'un contour
  const rond = (q, n) => suiteLettre(n, i => { const t = i * 2 * Math.PI / n; return [Math.cos(t) * q, Math.sin(t) * q, 0, c]; });
  return rond(r, r > 10 ? 32 : 24).concat(r > 5 ? rond(r / 2, 12) : []);
}
/* Chaque effet : son nom, ses réglages { clé : [libellé, min, max, pas, départ, unité] }, ses couleurs { clé : [libellé, départ, départ sous des lettres
   foncées s'il en faut un autre] } (vide : celle des lettres), et ce qu'il dessine d'après eux : { o : les ombres [→, ↓, flou, couleur], e : l'épaisseur du contour, ec : sa couleur, creux : lettres
   vidées, l : un trait de surligneur [épaisseur, ce qui descend sous la ligne, couleur] }. */
const DIRECTION_LETTRE = ["Direction", 0, 360, 5, 135, "°"];
const LETTRES = {
  souleve: ["Soulevé", { d: ["Hauteur", 1, 60, 1, 10, "%"], f: ["Flou", 0, 80, 1, 18, "%"] }, { c: ["Ombre", "#0000008c"] }, v => ({ o: [[0, v.d * 0.35, v.f * 0.35, v.c], [0, v.d, v.f, v.c]] })],
  creux: ["Creux", { e: ["Trait", 0.5, 15, 0.5, 2.5, "%"] }, { c: ["Trait", ""] }, v => ({ e: v.e, ec: v.c, creux: 1 })],
  decale: ["Décalé", { d: ["Écart", 1, 30, 0.5, 6, "%"], a: DIRECTION_LETTRE, e: ["Trait", 0.5, 12, 0.5, 2, "%"] }, { c: ["Copie", "#9781ff"], c2: ["Trait", ""] }, v => ({ o: [[...versLettre(v.a, v.d), 0, v.c]], e: v.e, ec: v.c2, creux: 1 })],
  echo: ["Écho", { d: ["Écart", 1, 40, 0.5, 6, "%"], n: ["Copies", 1, 10, 1, 4, ""], a: DIRECTION_LETTRE }, { c: ["Copies", "#9781ff"] }, v => ({ o: suiteLettre(v.n, i => [...versLettre(v.a, v.d * (i + 1)), 0, voileLettre(v.c, 1 - i / (v.n + 0.5))]) })],
  bloc: ["Bloc 3D", { d: ["Profondeur", 1, 60, 1, 12, "%"], a: DIRECTION_LETTRE }, { c: ["Côtés", "#9781ff"] }, v => ({ o: traineeLettre(v.a, 0, v.d, v.c) })],
  longue: ["Ombre longue", { d: ["Longueur", 20, 400, 5, 100, "%"], a: DIRECTION_LETTRE }, { c: ["Ombre", "#281467", "#9781ff"] }, v => ({ o: traineeLettre(v.a, 0, v.d, v.c) })],
  retro: ["Rétro", { d: ["Bandes", 1, 20, 0.5, 5, "%"], a: DIRECTION_LETTRE }, { c: ["Bande 1", "#ffd84a"], c2: ["Bande 2", "#ff7a3d"], c3: ["Bande 3", "#d8436f"] }, v => ({ o: [v.c, v.c2, v.c3].flatMap((c, i) => traineeLettre(v.a, v.d * i, v.d * (i + 1), c)) })],
  neon: ["Néon", { f: ["Force", 10, 250, 5, 100, "%"] }, { c: ["Lueur", "#9781ff"] }, v => ({ o: [[3, 0.55], [9, 1], [22, 1], [48, 1], [90, 0.8]].map(([r, k], i) => [0, 0, r * v.f / 100, i ? voileLettre(v.c, k) : `color-mix(in srgb,${v.c} 55%,#fff)`]) })],
  tube: ["Tube de néon", { e: ["Trait", 1, 12, 0.5, 3.5, "%"], f: ["Force", 10, 250, 5, 100, "%"] }, { c: ["Lueur", "#ed11ff"], c2: ["Tube", ""] }, v => ({ o: [[6, 1], [18, 0.9], [45, 0.8]].map(([r, k]) => [0, 0, r * v.f / 100, voileLettre(v.c, k)]), e: v.e, ec: v.c2, creux: 1 })],
  feu: ["Feu", { f: ["Force", 20, 250, 5, 100, "%"] }, { c: ["Cœur", "#ffe066"], c2: ["Flammes", "#ff6a1f"], c3: ["Fumée", "#a3200d"] }, v => ({ o: [[0, -2, 5, v.c], [2, -8, 9, v.c], [-3, -15, 14, v.c2], [4, -27, 20, v.c2], [-3, -42, 28, v.c3], [2, -60, 38, voileLettre(v.c3, 0.8)]].map(([x, y, f, c]) => [x * v.f / 100, y * v.f / 100, f * v.f / 100, c]) })],
  glitch: ["Glitch", { d: ["Écart", 0.5, 25, 0.5, 4, "%"], a: ["Direction", 0, 360, 5, 90, "°"] }, { c: ["Un côté", "#ff2bd6"], c2: ["L'autre", "#22e6ff"] }, v => ({ o: [[...versLettre(v.a + 180, v.d), 0, v.c], [...versLettre(v.a, v.d), 0, v.c2]] })],
  relief: ["Relief", { d: ["Épaisseur", 0.5, 12, 0.5, 3, "%"], f: ["Flou", 0, 20, 0.5, 2, "%"], a: ["Ombre vers", 0, 360, 5, 135, "°"] }, { c: ["Lumière", "#ffffffb3"], c2: ["Ombre", "#000000b3"] }, v => ({ o: [[...versLettre(v.a, v.d), v.f, v.c2], [...versLettre(v.a + 180, v.d), v.f, v.c]] })],
  grave: ["Gravé", { d: ["Profondeur", 0.5, 10, 0.5, 3, "%"], f: ["Flou", 0, 20, 0.5, 1, "%"] }, { c: ["Ombre", "#000000cc"], c2: ["Reflet", "#ffffff66"] }, v => ({ o: [[0, -v.d, v.f, v.c], [0, v.d, v.f, v.c2]] })],
  double: ["Double contour", { e: ["Premier", 1, 20, 0.5, 5, "%"], g: ["Second", 1, 20, 0.5, 5, "%"] }, { c: ["Premier", "#0b0a10", "#ffffff"], c2: ["Second", "#9781ff"] }, v => ({ o: tourLettre(v.e, v.c).concat(tourLettre(v.e + v.g, v.c2)) })],
  autocollant: ["Autocollant", { e: ["Bord", 1, 25, 0.5, 8, "%"], d: ["Ombre ↓", 0, 40, 1, 6, "%"], f: ["Flou", 0, 60, 1, 10, "%"] }, { c: ["Bord", "#9781ff", "#ffffff"], c2: ["Ombre", "#00000099"] }, v => ({ o: tourLettre(v.e, v.c).concat([[0, v.d + v.e * 0.7, v.f, v.c2]]) })],
  surligne: ["Surligné", { e: ["Épaisseur", 10, 200, 1, 104, "%"], b: ["Descend de", -40, 80, 1, 24, "%"] }, { c: ["Surligneur", "#9781ff"] }, v => ({ l: [v.e, v.b, v.c] })],
  marqueur: ["Marqueur", { e: ["Épaisseur", 4, 200, 1, 36, "%"], b: ["Descend de", -40, 80, 1, 8, "%"] }, { c: ["Marqueur", "#9781ff"] }, v => ({ l: [v.e, v.b, v.c] })],
  flou: ["Flou", { f: ["Flou", 1, 80, 1, 8, "%"] }, { c: ["Couleur", ""] }, v => ({ o: [[0, 0, v.f, v.c]], creux: 1 })],
};
function effetLettres(lt, grossi) {     // ce que dessine l'effet lt, en CSS : { o : text-shadow, e : -webkit-text-stroke, creux, deco } ; grossi : pour une petite vignette
  const E = lt && LETTRES[lt.t]; if (!E) return null;
  const v = {}, k = grossi || 1, em = n => `${+(n * k / 100).toFixed(4)}em`;
  for (const q in E[1]) { const [, min, max, , d] = E[1][q], x = lt[q] == null || lt[q] === "" || isNaN(+lt[q]) ? d : +lt[q]; v[q] = Math.max(min, Math.min(max, x)); }
  for (const q in E[2]) v[q] = lt[q] || E[2][q][1] || "currentColor";
  const D = E[3](v), r = { creux: !!D.creux };
  if (D.o) r.o = D.o.map(([x, y, f, c]) => `${em(x)} ${em(y)} ${em(f)} ${c}`).join(",");
  if (D.e) r.e = `max(.5px,${em(D.e)}) ${D.ec}`;
  if (D.l) r.deco = `text-decoration:underline${I}text-decoration-style:solid${I}text-decoration-color:${D.l[2]}${I}text-decoration-thickness:${+(D.l[0] / 100).toFixed(4)}em${I}text-underline-offset:${+((D.l[1] - D.l[0]) / 100).toFixed(4)}em${I}text-decoration-skip-ink:none${I}`;
  return r;
}
function declLettres(c) {               // l'ombre des lettres, leur contour et leur effet, ensemble : ils se partagent les mêmes propriétés
  const E = effetLettres(c.lt), non = !!c.lt && c.lt.t === "non", o = [E && E.o, c.ombt && (c.ombt.x || c.ombt.y || c.ombt.f) && ombre(c.ombt, true)].filter(Boolean).join(",");
  let r = "";
  if (o) r += `text-shadow:${o}` + I; else if (non || (E && !E.o) || sansRien(c.ombt, "xyf")) r += "text-shadow:none" + I;
  if (c.contour && c.contour.e) r += `-webkit-text-stroke:${c.contour.e}px ${c.contour.c || "currentColor"}!important;paint-order:stroke fill` + I;
  else if (E && E.e) r += `-webkit-text-stroke:${E.e}` + I;
  else if (non || (c.contour && c.contour.e === 0)) r += "-webkit-text-stroke:0" + I;
  if (E && E.creux) r += "-webkit-text-fill-color:transparent" + I; else if (non && !c.bgtexte) r += "-webkit-text-fill-color:currentcolor" + I;
  return r;
}
function declTrait(c) {                 // le trait sous, sur ou à travers les lettres, et son dessin ; un effet de surligneur prend sa place
  const E = effetLettres(c.lt); if (E && E.deco) return E.deco;
  const d = c.dt || {}; let r = c.deco ? `text-decoration:${c.deco}` + I : "";
  if (d.s) r += `text-decoration-style:${d.s}` + I;
  if (d.c) r += `text-decoration-color:${d.c}` + I;
  if (d.e != null) r += `text-decoration-thickness:${d.e}px` + I;
  if (d.d != null) r += `text-underline-offset:${d.d}px` + I;
  if (d.i === false) r += "text-decoration-skip-ink:none" + I;
  return r;
}
/* Au survol (declSurvol, moteur.js) : m est l'allure survolée déjà mêlée à celle de tous les jours (c), groupe par groupe. L'ombre, le contour et l'effet
   s'écrivent dans les mêmes propriétés : changer l'un au survol ne doit pas effacer les autres. */
function lettresSurvol(m, c) {
  const a = effetLettres(c.lt), quoi = ["lt", "ombt", "contour"];
  if ((a || m.lt) && quoi.concat("deco", "dt").some(k => m[k] != null)) quoi.forEach(k => { if (m[k] == null && c[k] != null) m[k] = c[k]; });
  const b = effetLettres(m.lt);
  if (a && a.deco && m.lt && !(b && b.deco) && !m.deco) m.deco = c.deco || "none";      // le surligneur s'en va : le trait d'avant revient
  if (m.deco && c.dt && !m.dt) m.dt = c.dt;      // « text-decoration » remet le dessin du trait à zéro
}
const COUPE_MOTS = { cesure: "-webkit-hyphens:auto!important;hyphens:auto!important;overflow-wrap:break-word", coupe: "-webkit-hyphens:none!important;hyphens:none!important;word-break:break-all", jamais: "-webkit-hyphens:none!important;hyphens:none!important;word-break:normal!important;overflow-wrap:normal" };
const SENS_TEXTE = {      // le texte de côté ; « de bas en haut » : là où le navigateur ne sait pas (avant Chrome 132 et Safari 18.4), il se lit de haut en bas
  bas: ["De haut en bas", "writing-mode:vertical-rl" + I + "text-orientation:mixed"],
  haut: ["De bas en haut", "writing-mode:vertical-lr" + I + "writing-mode:sideways-lr"],
  droit: ["Lettre sous lettre", "writing-mode:vertical-rl" + I + "text-orientation:upright"],
};
function declEcriture(c) {              // ce que la police et le navigateur savent faire d'eux-mêmes
  let r = "";
  if (c.cap) r += `font-variant-caps:${c.cap}` + I;
  if (c.chif) r += `font-variant-numeric:${c.chif}` + I;
  if (c.lig) r += `font-variant-ligatures:${c.lig}` + I;
  if (COUPE_MOTS[c.mots]) r += COUPE_MOTS[c.mots] + I;
  if (c.equi && c.blanc !== "nowrap") r += `text-wrap:${c.equi}` + I;
  if (SENS_TEXTE[c.sensx]) r += SENS_TEXTE[c.sensx][1] + I;
  return r;
}
const PUCES = { disc: ["Point", "•"], circle: ["Rond", "◦"], square: ["Carré", "▪"], '"–  "': ["Tiret", "–"], '"→  "': ["Flèche", "→"], '"›  "': ["Chevron", "›"], '"✓  "': ["Coche", "✓"], '"★  "': ["Étoile", "★"], '"✦  "': ["Éclat", "✦"], '"△  "': ["Triangle", "△"], '"✕  "': ["Croix", "✕"], none: ["Aucune", "∅"] };
const NUMEROS = { decimal: "1, 2, 3", "decimal-leading-zero": "01, 02, 03", "upper-alpha": "A, B, C", "lower-alpha": "a, b, c", "upper-roman": "I, II, III", "lower-roman": "i, ii, iii", "lower-greek": "α, β, γ", none: "Aucun" };
const PARAGRAPHES = ":is(div,p,ul,ol,blockquote,h1,h2,h3,h4,h5,h6)";
/* Ce qui vise une partie du texte (première lettre, listes, liens…) a ses propres règles. s : l'objet ; type, d : d'un objet ajouté ; sur : les règles de
   chaque taille d'écran (compile). Un texte ajouté a ses lignes dans une boîte à lui (<mep-a><div>). */
function reglesTexte(s, type, d, c, sur) {
  let r = ""; const corps = type === "texte" ? `${s}>div` : s, S = `:is(${s})`;
  const coupe = n => `${corps}{${n > 0 ? `display:-webkit-box${I}-webkit-box-orient:vertical${I}-webkit-line-clamp:${n}${I}line-clamp:${n}${I}overflow:hidden${I}height:auto${I}` : `display:block${I}-webkit-line-clamp:none${I}line-clamp:none${I}overflow:visible${I}`}}`;
  if (+c.lmax > 0) r += coupe(Math.round(+c.lmax));
  [["tab", c.lmaxt], ["petit", c.lmaxm]].forEach(([q, n]) => { if (n != null && n !== "" && (+n > 0 || +c.lmax > 0)) sur[q] += coupe(Math.round(+n)); });
  const l = c.lett, n = l && Math.round(+l.n);
  if (n > 1) {
    const allure = (l.c ? `color:${l.c}${I}-webkit-text-fill-color:${l.c}${I}` : "") + (l.f ? `font-family:${l.f}${I}` : "") + (l.g ? `font-weight:${l.g}${I}` : "") + `margin-right:${+((l.m == null ? 10 : +l.m) / 100).toFixed(3)}em${I}`, v = n + (l.h ? " 1" : "");
    r += `${corps}::first-letter{-webkit-initial-letter:${v}${I}initial-letter:${v}${I}${allure}}`
      + `@supports not ((initial-letter:2) or (-webkit-initial-letter:2)){${corps}::first-letter{${l.h ? `font-size:${n * 1.5}em` : `float:left${I}font-size:${+(((n - 1) * 1.4 + 0.72) / 0.72).toFixed(2)}em${I}line-height:.76${I}padding-top:.06em`}${I}${allure}}}`;      // Firefox ne sait pas encore : une lettre flottante, à la taille de ces lignes
  }
  const p = c.pl;
  if (p && plein(p)) r += `${corps}::first-line{${p.v === "pc" ? "font-variant-caps:small-caps" + I : p.v === "maj" ? "text-transform:uppercase" + I : ""}${p.t ? `font-size:${+(p.t / 100).toFixed(2)}em` + I : ""}${p.c ? `color:${p.c}${I}-webkit-text-fill-color:${p.c}${I}` : ""}${p.g ? `font-weight:${p.g}` + I : ""}}`;
  const u = c.puce;
  if (u && plein(u)) {
    const liste = t => `${S} ${t},${S}:is(${t}),${t}>${S}:is(li)`, lignes = `${S} li,${S}:is(li)`, retrait = u.r != null ? `padding-left:${u.r}px${I}` : "";
    if (u.t) r += `${liste("ul")}{list-style-type:${u.t}${I}}`;
    if (u.n) r += `${liste("ol")}{list-style-type:${u.n}${I}}`;
    if (retrait) r += `${S} :is(ul,ol),${S}:is(ul,ol){${retrait}}`;
    if (u.c) r += lignes.split(",").map(x => `${x}::marker`).join(",") + `{color:${u.c}${I}}`;
    if (u.e != null) r += `${S} li+li,li+${S}:is(li){margin-top:${u.e}px${I}}`;
  }
  const k = c.lnt;
  if (k && plein(k)) {
    const A = `${S} a:not([class])`, site_ = "html:not(.mep-edit) ";
    if (k.c || k.u) r += `${A}{${k.c ? `color:${k.c}` + I : ""}${k.u ? `text-decoration:${k.u === "oui" ? "underline" : "none"}` + I : ""}}`;
    if (k.sv || k.u === "sv") r += `${site_}${A}:hover,${site_}${A}:focus-visible{${k.sv ? `color:${k.sv}` + I : ""}${k.u === "sv" ? "text-decoration:underline" + I : ""}}`;
  }
  if (c.par != null && c.par !== "") r += type === "texte" ? `${s}>div>${PARAGRAPHES}${/^\s*<(div|p|ul|ol|blockquote|h[1-6])\b/i.test((d || {}).html || "") ? "+*" : ""}{margin-top:${+c.par}px${I}}` : `${S} p:has(+p){margin-bottom:0${I}}${S} p+p{margin-top:${+c.par}px${I}}`;      // un texte tapé ici commence souvent hors de tout paragraphe : le premier qu'on y trouve est alors déjà le deuxième
  return r;
}
