/* Origami Atelier — ce que le gabarit dessine déjà.
   Un gabarit donne à ses éléments une bordure, des coins, une ombre, un fond, une opacité, des filtres, une police, des décors…
   Ici, l'appli lit ces valeurs de départ sur la page, sans les réglages de l'objet. Le volet les montre dans ses cases tant
   qu'on n'y a pas touché ; un réglage qui se décide à plusieurs cases (bordure, ombre, filtres…) part d'elles dès qu'on en
   change une ; et une case mise à zéro enlève vraiment ce que le gabarit dessinait (voir declCommun, moteur.js). */
let origines = {}, adopte = false;    // par appareil et par objet ; adopte : un réglage vient de reprendre les valeurs du gabarit, les cases voisines sont à relire
const oublieOrigines = () => { origines = {}; };
const OMBRE_LUE = /^(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px(?:\s+(-?[\d.]+)px)?(\s+inset)?/i;
const FILTRES_LUS = { brightness: ["lum", 100], contrast: ["con", 100], saturate: ["sat", 100], grayscale: ["gris", 0], sepia: ["sep", 0], invert: ["inv", 0], "hue-rotate": ["teinte", 0], blur: ["flou", 0] };

function animeesDe(e) {               // ce qu'une animation en cours du gabarit fait varier sur l'élément : la valeur du moment n'est pas une valeur de départ
  const A = new Set();
  try {
    (e.getAnimations ? e.getAnimations({ subtree: true }) : []).forEach(a => {
      const f = a.effect;
      if (!f || f.target !== e || f.pseudoElement || !f.getKeyframes || a.playState !== "running") return;
      f.getKeyframes().forEach(k => Object.keys(k).forEach(p => A.add(p)));
      if (isFinite(f.getComputedTiming().endTime)) A.enCours = 1;      // elle va finir : la page est à relire ensuite
    });
  } catch (x) {}
  return A;
}
const texteEnBoite = (cs, e) => /^(inline-)?flex$/.test(cs.display) && !/^column/.test(cs.flexDirection) && !e.closest("mep-a") && [].some.call(e.childNodes, n => (n.nodeType === 3 || n.nodeName === "MEP-V") && n.textContent.trim());      // un élément du site dont la boîte place elle-même le texte (un bouton)
function imagesDe(nom) {               // les images d'une animation (@keyframes) de la page, en texte ; la dernière écrite l'emporte
  let r = "";
  const lit = L => [].forEach.call(L || [], x => { if (x.name === nom && x.cssRules && /^@(-webkit-)?keyframes/.test(x.cssText)) r = [].map.call(x.cssRules, i => `${i.keyText}{${i.style.cssText}}`).join(""); else if (x.cssRules && !x.selectorText) lit(x.cssRules); });
  [].forEach.call(doc.styleSheets, f => { try { lit(f.cssRules); } catch (x) {} });      // une feuille venue d'ailleurs ne se laisse pas lire
  return r;
}
function litAnimation(cs) {            // l'animation que le gabarit donne à un élément ou à un décor (voir reglagesGabarit, animations.js)
  if (!cs.animationName || cs.animationName === "none") return undefined;
  const un = v => String(v || "").split(/,(?![^(]*\))/)[0].trim(), s = v => Math.round((/ms$/.test(v) ? parseFloat(v) / 1000 : parseFloat(v) || 0) * 100) / 100, nom = un(cs.animationName);
  if (cs.animationName.includes(",")) return { nom, plusieurs: 1 };      // plusieurs à la fois : on peut seulement les arrêter
  const im = imagesDe(nom), a = forceImages(im, 0.5), g = { nom, dur: s(un(cs.animationDuration)), del: s(un(cs.animationDelay)), ease: un(cs.animationTimingFunction), dir: un(cs.animationDirection), fois: un(cs.animationIterationCount) === "infinite" ? 0 : parseFloat(cs.animationIterationCount) || 1 };
  if (a !== forceImages(im, 1)) { g.force = 100; g.im = im; g.max = forceImages(im, 2) === forceImages(im, 1) ? 100 : 300; }      // sa force ne se règle que si elle déplace, grossit, tourne, éclaire ou floute
  return g;
}
function litOrigine(e) {              // ce que la page dessine pour cet élément, dans les mots des réglages (c.bd, c.omb, c.fil…)
  const cs = win.getComputedStyle(e), n = v => Math.round((parseFloat(v) || 0) * 100) / 100, o = {}, A = animeesDe(e);
  const fixe = (...ps) => !ps.some(p => A.has(p)), L = p => A.has(p) ? "" : cs[p] || "", animee = re => [...A].some(p => re.test(p));      // L : la valeur d'une propriété, ou rien si une animation la fait varier
  if (A.enCours) o.enCours = 1;
  const coul = v => { const h = enHex(v); return /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h || "") && !/^#[0-9a-f]{6}00$/i.test(h) ? h : null; };      // rien pour une couleur tout à fait transparente
  const cotes = animee(/^border(Top|Right|Bottom|Left)(Width|Style|Color)$/) ? [] : [["h", "Top"], ["d", "Right"], ["b", "Bottom"], ["g", "Left"]].map(([k, N]) => ({ k, s: cs[`border${N}Style`], c: coul(cs[`border${N}Color`]), e: n(cs[`border${N}Width`]) }));
  cotes.forEach(x => { if (/^(none|hidden)$/.test(x.s) || !x.c) x.e = 0; });      // un trait transparent ne dessine rien
  const trait = cotes.filter(x => x.e > 0).sort((a, b) => b.e - a.e)[0];
  if (trait) { o.bd = { e: trait.e, c: trait.c }; if (trait.s !== "solid") o.bd.s = trait.s; cotes.forEach(x => { if (!x.e) o.bd[x.k] = false; }); }
  const coins = animee(/Radius$/) ? [] : ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(N => cs[`border${N}Radius`] || "");
  if (coins.some(v => parseFloat(v) > 0)) {
    if (coins.every(v => /%/.test(v) && parseFloat(v) >= 50)) o.rond = 1;
    else if (coins.every(v => /^[\d.]+px$/.test(v))) { o.rayons = coins.map(n); if (o.rayons.every(v => v === o.rayons[0])) o.rayon = o.rayons[0]; }
  }
  let m = OMBRE_LUE.exec(L("boxShadow")), c = m && coul(m[1]);
  if (c) { o.omb = { x: n(m[2]), y: n(m[3]), f: n(m[4]), e: n(m[5]), c }; if (m[6]) o.omb.int = true; }
  o.bg = coul(L("backgroundColor")) || undefined;
  if (cs.backgroundImage && cs.backgroundImage !== "none") o.bgi = /url\(/.test(cs.backgroundImage) ? "img" : "deg";
  if (fixe("opacity") && +cs.opacity < 1) o.op = n(cs.opacity);
  if (L("mixBlendMode") && cs.mixBlendMode !== "normal") o.mel = cs.mixBlendMode;
  const fil = {};
  L("filter").replace(/([a-z-]+)\(([^()]*)\)/g, (t, f, v) => {
    const F = FILTRES_LUS[f]; if (!F) return t;
    let x = f === "blur" ? n(v) : f === "hue-rotate" ? ((Math.round(parseFloat(v) || 0) % 360) + 360) % 360 : Math.round(/%$/.test(v) ? parseFloat(v) : parseFloat(v) * 100);
    if (x !== F[1]) fil[F[0]] = x;
    return t;
  });
  if (Object.keys(fil).length) o.fil = fil;
  m = /blur\(([\d.]+)px\)/.exec(fixe("backdropFilter", "webkitBackdropFilter") ? cs.backdropFilter || cs.webkitBackdropFilter || "" : "");
  if (m && +m[1] > 0) o.bflou = n(m[1]);
  o.font = (cs.fontFamily || "").split(",")[0].replace(/["']/g, "").trim() || undefined;
  o.fs = fixe("fontSize") ? Math.round(parseFloat(cs.fontSize)) || undefined : undefined;
  o.gras = cs.fontWeight;
  o.ital = /^(italic|oblique)/.test(cs.fontStyle) ? "italic" : "normal";
  o.deco = ["underline", "line-through", "overline"].find(x => (cs.textDecorationLine || cs.textDecoration || "").includes(x)) || "none";
  o.maj = cs.textTransform || "none";
  o.align = texteEnBoite(cs, e) ? { center: "center", "flex-end": "right", end: "right", right: "right" }[cs.justifyContent] || "left" : { start: "left", end: "right", "-webkit-center": "center", "-webkit-left": "left", "-webkit-right": "right", "-webkit-auto": "left" }[cs.textAlign] || cs.textAlign;
  if (fixe("lineHeight", "fontSize") && /px$/.test(cs.lineHeight) && parseFloat(cs.fontSize)) o.lh = Math.round(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) * 100) / 100;
  o.ls = n(L("letterSpacing")); o.ws = n(L("wordSpacing")); o.retrait = n(L("textIndent"));
  o.color = coul(L("color")) || undefined;
  m = OMBRE_LUE.exec(L("textShadow")); c = m && coul(m[1]);
  if (c) o.ombt = { x: n(m[2]), y: n(m[3]), f: n(m[4]), c };
  const ct = n(L("webkitTextStrokeWidth"));
  if (ct > 0) o.contour = { e: ct, c: coul(cs.webkitTextStrokeColor) || undefined };
  if (+cs.columnCount > 1) { o.cols = +cs.columnCount; o.colg = n(cs.columnGap); }
  o.blanc = cs.whiteSpace;
  const im = e.tagName === "PICTURE" ? e.querySelector("img") : /^(IMG|VIDEO)$/.test(e.tagName) ? e : null;
  if (im) { const ci = win.getComputedStyle(im), p = /^([\d.]+)% ([\d.]+)%$/.exec(ci.objectPosition || ""); o.fit = ci.objectFit; if (p) { o.posx = n(p[1]); o.posy = n(p[2]); } }
  if (cs.overflowX === cs.overflowY) o.dep = cs.overflowX;
  if (L("clipPath") && cs.clipPath !== "none") o.decoupe = cs.clipPath;
  if (((cs.maskImage || cs.webkitMaskImage || "none") + "") !== "none") o.masque = 1;
  o.ga = litAnimation(cs); if (o.ga) o.anim = o.ga.nom; else delete o.ga;
  [["av", "::before"], ["ap", "::after"]].forEach(([k, q]) => {      // les décors : ce que le gabarit dessine avant ou après le contenu de l'élément, sans en faire un objet
    const p = win.getComputedStyle(e, q);
    if (!p || /^(none|normal|)$/.test(p.content || "") || p.display === "none") return;
    const d = { l: Math.round(parseFloat(p.width)) || 0, h: Math.round(parseFloat(p.height)) || 0 }, bg = coul(p.backgroundColor), texte = p.content.replace(/^["']|["']$/g, "");
    const bord = ["Top", "Right", "Bottom", "Left"].map(N => !/^(none|hidden)$/.test(p[`border${N}Style`]) && parseFloat(p[`border${N}Width`]) > 0 ? coul(p[`border${N}Color`]) : null).find(x => x);
    if (bg) d.bg = bg;
    if (p.backgroundImage && p.backgroundImage !== "none") d.img = 1;
    if (bord) d.bdc = bord;
    if (texte && !/^(counter|attr|url)\(/.test(texte)) d.texte = texte.slice(0, 16);
    if (+p.opacity < 1) d.op = n(p.opacity);
    if (p.animationName && p.animationName !== "none") { d.anim = 1; d.ga = litAnimation(p); }
    if (d.bg || d.img || d.bdc || d.texte) o[k] = d;      // un décor qui ne dessine rien (une zone de survol, par exemple) ne se montre pas
  });
  return o;
}
function origineDe(s) {               // les valeurs de départ d'un élément du gabarit ; rien pour ce qui a été ajouté ici
  if (!doc || !s || estAjout(s) || estSection(s)) return null;
  const cle = appareil + "|" + s;
  if (cle in origines) return origines[cle];
  const e = trouve(s), it = P.el[s], st = $("#mep-css", doc);
  if (!e || !st || (e.closest("mep-a,mep-s,mep-f") && !Parties.est(s))) return null;      // une partie d'un module part de ce que le module dessine (mod-parties.js)
  let o = null;
  if (it && !vide(it)) {              // l'objet a déjà des réglages : la page est lue un instant sans eux
    const css = st.textContent;
    P.el[s] = { d: {}, m: {}, c: {} };      // à la même place dans la liste : « Annuler » n'y voit aucun changement
    try { ecritFeuille(st, site.css + compile(P.el, P.aj, P.ord, P.sec, P.cop).css); o = litOrigine(e); } catch (x) { o = null; } finally { P.el[s] = it; ecritFeuille(st, css); }
  } else o = litOrigine(e);
  if (o && o.enCours) return o;       // une animation d'entrée joue encore : rien n'est retenu, la page sera relue
  return origines[cle] = o;
}
let veilleOrigine = 0;
function surveilleOrigine() {         // après un choix, la page peut encore bouger (un bloc qui se révèle au défilement, une animation d'entrée) : le volet est relu
  clearTimeout(veilleOrigine);
  if (sels.length !== 1 || !sel) return;
  const s = sel, cle = appareil + "|" + s;
  let n = 0, vu = JSON.stringify(origineDe(s) || null), O = null;      // vu : ce que le volet montre
  const tour = () => {
    if (sel !== s || sels.length !== 1 || !doc) return;
    if (mode === "edit" && !depart && !enTexte && !jadis) {      // jamais pendant un geste, une saisie de texte, l'aperçu ou la visite d'un enregistrement
      delete origines[cle];
      O = origineDe(s);
      const lu = JSON.stringify(O || null);
      if (lu !== vu && !panneau.contains(document.activeElement) && !panneau.matches(":active")) { vu = lu; peint(); }      // ni sous une saisie, ni sous un clic en cours
    }
    if (++n < 3 || (O && O.enCours && n < 14)) veilleOrigine = setTimeout(tour, n < 3 ? 800 : 1500);
  };
  veilleOrigine = setTimeout(tour, 450);
}
function valeurOrigine(O, k) {        // la valeur de départ d'un réglage (« c.bd.e », « g.fs »…), ou rien
  const m = /^a\.coul\.x([0-9a-f]{6})$/.exec(k); if (m) return "#" + m[1];      // une couleur du dessin d'un symbole : son réglage porte son nom (symboles.js)
  if (/^c\.des\./.test(k)) return Dessins.valeur(k);      // un dessin du site (dessins.js)
  { const d = Ecriture.depart(k); if (d !== undefined) return d; }      // un effet de lettres : ses réglages de départ (plus-texte.js)
  if (!O) return undefined;
  const p = k.split(".");
  if (p[0] === "g") return p.length === 2 && (p[1] === "fs" || p[1] === "lh") ? O[p[1]] : undefined;
  if (p[0] !== "c") return undefined;
  if (p.length === 2) return /^(av|ap|bd|omb|ombt|fil|contour|rayons)$/.test(p[1]) ? undefined : O[p[1]];
  if (p[1] === "rayons") return O.rayons ? O.rayons[+p[2]] : undefined;
  if (p[p.length - 2] === "ga") { const a = p.length === 4 ? (O[p[1]] || {}).ga : O.ga, x = p[p.length - 1]; return !a || x === "fois" ? undefined : a[x]; }      // l'animation du gabarit, sur l'objet ou sur un décor
  const d = O[p[1]];
  return d && typeof d === "object" && p.length === 3 ? d[p[2]] : undefined;
}

/* Les réglages qui se décident à plusieurs cases. Une bordure, c'est une épaisseur, un trait et une couleur : en changer une seule
   ne doit pas effacer les deux autres. À la première case touchée, le groupe reprend donc tout ce que le gabarit dessinait. */
const PRIS = { bd: /^[ec][hdbg]?$/, omb: /^[xyfec]$/, ombt: /^[xyfc]$/, fil: /./, contour: /^[ec]$/ };      // leurs cases à chiffre ou à couleur : vidées, elles reviennent à la valeur du gabarit
function ecritPris(s, p, v) {         // écrit c.<groupe>.<case> pour l'élément s (appelée par ecrire, panneau.js)
  const O = origineDe(s), d = O && O[p[1]], c = itemDe(s, true).c, k = p[2];
  if (v === undefined && d && c[p[1]] && PRIS[p[1]].test(k) && d[k] != null) { v = d[k]; adopte = true; }      // une case vidée revient à la valeur du gabarit, pas à zéro
  if (v !== undefined && d && !c[p[1]]) { c[p[1]] = {}; Object.keys(d).forEach(x => { if (d[x] != null) c[p[1]][x] = d[x]; }); adopte = true; }
  const g = c[p[1]] = c[p[1]] || {};
  if (v === undefined) delete g[k]; else g[k] = v;
  if (!plein(g)) delete c[p[1]];      // un groupe vidé disparaît
}

/* ---------- dans le volet ---------- */
const DIT_ORIGINE = {
  "c.ga.ease": { ease: "douce", linear: "régulière", "ease-in": "démarre lentement", "ease-out": "finit lentement", "ease-in-out": "lente, vive, lente", autre: "propre au gabarit" },
  "c.ga.dir": { normal: "recommence du début", reverse: "à l'envers", alternate: "aller-retour", "alternate-reverse": "aller-retour" },
  "c.bd.s": { dashed: "tirets", dotted: "points", double: "double", groove: "en creux", ridge: "en relief", inset: "en creux", outset: "en relief" },
  "c.fit": { cover: "remplit le cadre", contain: "entière dans le cadre", fill: "étirée", none: "taille réelle", "scale-down": "entière dans le cadre" },
  "c.dep": { visible: "reste visible", hidden: "coupé", clip: "coupé", auto: "défile dans le cadre", scroll: "défile dans le cadre" },
  "c.blanc": { normal: "automatique", nowrap: "tout sur une ligne", "pre-line": "retours gardés", "pre-wrap": "retours gardés", pre: "tel qu'écrit" },
  "c.gras": { 100: "ultra-fin", 200: "très fin", 300: "fin", 400: "normal", 500: "moyen", 600: "demi-gras", 700: "gras", 800: "très gras", 900: "noir" },
  "c.mel": { multiply: "produit", screen: "écran", overlay: "incrustation", darken: "obscurcir", lighten: "éclaircir", "color-dodge": "densité −", "color-burn": "densité +", "hard-light": "lumière crue", "soft-light": "lumière douce", difference: "différence", exclusion: "exclusion", hue: "teinte", saturation: "saturation", color: "couleur", luminosity: "luminosité" },
};
function poseOrigines() {             // les valeurs du gabarit dans le volet, avant que champs() (panneau.js) n'y mette les réglages
  const O = sels.length === 1 && sel ? origineDe(sel) : null, c = O ? (P.el[sel] || {}).c || {} : {};
  panneau.querySelectorAll("[data-k]").forEach(i => {
    const k = i.dataset.k, v0 = valeurOrigine(O, k), p = k.split("."), pris = p.length === 3 && PRIS[p[1]] && c[p[1]];      // pris : le groupe a déjà repris les valeurs du gabarit, ses cases disent tout
    if (i.tagName === "I") return;
    if (i.tagName === "BUTTON") { const oui = v0 != null && lire(k) == null && String(v0) === i.dataset.v; i.classList.toggle("dorigine", oui); if (oui && !/d'origine/.test(i.title)) i.title = (i.title ? i.title + " : " : "") + "valeur d'origine"; return; }
    if (i.type === "checkbox") { if (/^c\.bd\.[hdbg]$/.test(k) && O && O.bd && !c.bd) i.dataset.or = O.bd[p[2]] === false ? "0" : "1"; else delete i.dataset.or; return; }
    if (i.type === "color") { if (typeof v0 === "string" && /^#[0-9a-f]{6}/i.test(v0) && !pris) i.dataset.or = v0; else delete i.dataset.or; return; }
    if (i.tagName === "SELECT") {
      const dit = DIT_ORIGINE[k.replace(/^c\.a[vp]\.ga/, "c.ga")] || (k === "c.font" ? {} : null), o0 = i.options[0];
      if (!dit || !o0 || o0.value !== "") return;
      if (o0.dataset.t == null) o0.dataset.t = o0.textContent;
      const mot = v0 == null || pris ? "" : k === "c.font" ? String(v0) : dit[v0] || dit.autre || "";
      o0.textContent = mot ? `D'origine (${mot})` : o0.dataset.t;
      return;
    }
    if (i.type !== "number") return;
    if (typeof v0 === "number" && !pris) { i.dataset.or = v0; i.placeholder = v0; }
    else if (k === "c.rayon" && O && O.rond) i.placeholder = "rond";
    else if (i.dataset.or != null) { delete i.dataset.or; i.placeholder = ""; }
  });
  panneau.querySelectorAll('[data-act="dorigine"]').forEach(b => { b.disabled = !c[b.dataset.v]; });      // rien à oublier tant que le groupe n'a pas de réglage
  panneau.querySelectorAll("[data-alpha]").forEach(i => { const v0 = valeurOrigine(O, i.dataset.alpha), a = typeof v0 === "string" ? alphaCouleur(v0) : ""; i.placeholder = a === "" ? "100" : a; });
  return O;
}
const ditDecor = d => (d.texte ? `« ${d.texte} »` : d.img ? "un dégradé ou une image" : d.bdc && !d.bg ? "un contour" : "un aplat de couleur") + (d.l && d.h ? `, ${d.l} × ${d.h} px` : "") + (d.anim ? ", animé" : "");
function groupeDecors(O) {            // les décors que le gabarit ajoute à l'objet choisi : les masquer, les recolorer
  if (!O || (!O.av && !O.ap)) return "";
  const un = (k, d, ou) => !d ? "" : sous(`Décor ${ou} : ${esc(ditDecor(d))}`) + coche(`c.${k}.hide`, "Masquer ce décor")
    + (d.texte ? couleur("Couleur", `c.${k}.color`) : couleur("Couleur", `c.${k}.bg`)) + (d.bdc ? couleur("Trait", `c.${k}.bdc`) : "") + num("Opacité", `c.${k}.op`, { min: 0, max: 1, pas: 0.05 }) + reglagesGabarit(d.ga, "c." + k, ((P.el[sel] || {}).c || {})[k]);
  return groupe("decors", "Décors du gabarit", un("av", O.av, "derrière le contenu") + un("ap", O.ap, "devant le contenu")
    + `<p class="petit">Un décor est un dessin que le gabarit ajoute à cet objet (puce, trait, voile, reflet) sans en faire un objet à part. Choisir une couleur remplace son dessin d'origine.</p>`);
}
