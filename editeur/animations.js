/* Origami Atelier : les animations d'un objet.
   - apparition : l'objet arrive (fondu, glissement, taille, rotation, flou, bascule, rideau) quand il entre à l'écran ;
   - boucle : il bouge sans fin (pulsation, flottement, balancement…) ;
   - défilement : il glisse, tourne, grandit ou s'éclaire à mesure qu'on fait défiler la page ;
   - épinglé : il reste à l'écran (réglage de place, par appareil) ;
   - lettre par lettre : les lettres d'un texte bougent une à une (c.an.l : anime-textes.js et anime-texte.js).
   Réglages dans c.an = { e, b, s, l } ; le CSS part dans « out.css », ce que le script du site doit savoir dans « out.anim » (lu par vivant.js).
   Les valeurs animées (opacité, place, taille, rotation, filtre) perdent leur « !important » pour l'objet animé :
   une animation ne passe jamais devant une déclaration « !important ».
   Les mouvements écrits en « transform » (boucles, bascule) s'ajoutent à la transformation que l'objet a déjà
   (animation-composition:add) : un objet centré ou penché par son gabarit le reste. */
"use strict";
const COURBES = {
  doux: ["Douce", "cubic-bezier(.22,1,.36,1)"], lineaire: ["Régulière", "linear"], vif: ["Lente, vive, lente", "cubic-bezier(.65,0,.35,1)"], lent: ["Démarre lentement", "cubic-bezier(.5,0,.75,0)"],
  elastique: ["Dépasse et revient", "cubic-bezier(.34,1.56,.64,1)"],
  rebond: ["Rebondit", "linear(0,.004,.016,.035,.063,.098,.141 13.6%,.25,.391,.563,.765,1,.891 40.9%,.848,.813,.785,.766,.754,.75,.754,.766,.785,.813,.848,.891 68.2%,1 72.7%,.973,.953,.941,.938,.941,.953,.973,1,.988,.984,.988,1)"],
};
// modèles d'apparition : l'état de départ (ce qui n'est pas dit vaut : opacité 0, pas de décalage, taille 100 %, pas de rotation, pas de flou)
const ENTREES = {
  fondu: ["Fondu", {}],
  monte: ["Glisse depuis le bas", { dy: 60 }], descend: ["Glisse depuis le haut", { dy: -60 }], versDroite: ["Glisse depuis la gauche", { dx: -80 }], versGauche: ["Glisse depuis la droite", { dx: 80 }],
  grandit: ["Grandit", { k: 80 }], retrecit: ["Rétrécit", { k: 130 }], tourne: ["Tourne", { a: -20, k: 90 }], flou: ["Sort du flou", { flou: 14 }],
  bascule: ["Bascule", { bx: 80 }], porte: ["S'ouvre comme une porte", { by: -80 }], rideau: ["Rideau", { rid: "g", op: 1 }],
  rebond: ["Rebond", { k: 40, ease: "elastique" }], tombe: ["Tombe", { dy: -160, ease: "rebond", dur: 1 }],
};
const ENTREE0 = { op: 0, dx: 0, dy: 0, k: 100, a: 0, flou: 0, bx: 0, by: 0, rid: "", dur: 0.8, del: 0, ease: "doux", fois: "une", seuil: 15 };
// boucles : [nom, ampleur d'origine, unité, durée d'un tour, courbe, images (ampleur) → [[%, transformation, facteur d'opacité]]]
const BOUCLES = {
  pulse: ["Pulsation", 6, "%", 2.4, "vif", a => [[0, "scale(1)"], [50, `scale(${+(1 + a / 100).toFixed(4)})`], [100, "scale(1)"]]],
  flotte: ["Flottement", 12, "px", 4, "vif", a => [[0, "translateY(0px)"], [50, `translateY(${-a}px)`], [100, "translateY(0px)"]]],
  balance: ["Balancement", 4, "°", 3, "vif", a => [[0, "rotate(0deg)"], [25, `rotate(${a}deg)`], [75, `rotate(${-a}deg)`], [100, "rotate(0deg)"]]],
  tourne: ["Rotation continue", 1, "tour", 12, "lineaire", a => [[0, "rotate(0deg)"], [100, `rotate(${360 * a}deg)`]]],
  clignote: ["Clignotement", 70, "%", 1.6, "vif", a => [[0, "", 1], [50, "", +(1 - Math.min(100, a) / 100).toFixed(3)], [100, "", 1]]],
  tremble: ["Tremblement", 5, "px", 0.6, "lineaire", a => [0, -1, 1, -1, 1, -0.6, 0.6, -0.3, 0.3, 0, 0].map((k, i) => [i * 10, `translateX(${+(k * a).toFixed(2)}px)`])],
  rebond: ["Petits sauts", 18, "px", 1.4, "doux", a => [[0, 0], [30, -1], [50, 0], [65, -0.4], [80, 0], [100, 0]].map(x => [x[0], `translateY(${+(x[1] * a).toFixed(2)}px)`])],
  coeur: ["Battement de cœur", 12, "%", 1.4, "vif", a => [[0, 0], [14, 1], [28, 0], [42, 0.7], [70, 0], [100, 0]].map(x => [x[0], `scale(${+(1 + x[1] * a / 100).toFixed(4)})`])],
  glitch: ["Glitch", 6, "px", 3, "lineaire", a => [[0, "translate(0px,0px) skewX(0deg)", 1], [2, `translate(${-a}px,${+(a / 2).toFixed(1)}px) skewX(-8deg)`, 0.8], [4, `translate(${a}px,${+(-a / 2).toFixed(1)}px) skewX(6deg)`, 1], [6, `translate(${+(-a / 2).toFixed(1)}px,0px) skewX(0deg)`, 0.85], [8, "translate(0px,0px) skewX(0deg)", 1], [100, "translate(0px,0px) skewX(0deg)", 1]]],
};
const ANIMABLES = /^(opacity|translate|rotate|scale|transform|filter|-webkit-filter)$/;
const cleAnim = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); };
const valE = e => Object.assign({}, ENTREE0, (ENTREES[e.t] || [0, {}])[1], Object.fromEntries(Object.entries(e).filter(x => x[1] != null && x[1] !== "")));
const valB = b => { const B = BOUCLES[b.t]; return { t: b.t, amp: b.amp == null ? B[1] : b.amp, dur: b.dur || B[3], ease: b.ease || B[4], repos: Math.max(0, Math.min(90, b.repos || 0)), del: b.del || 0, survol: !!b.survol, fois: b.fois > 0 ? b.fois : 0 }; };
const aEntree = an => !!(an && an.e && ENTREES[an.e.t]);
const aBoucle = an => !!(an && an.b && BOUCLES[an.b.t]);
const aDefile = an => !!(an && an.s && ["py", "px", "rot", "k", "op", "flou"].some(k => an.s[k] != null && an.s[k] !== "" && an.s[k] !== (k === "k" ? 100 : k === "op" ? 1 : 0)));
const nb = v => +(+v).toFixed(4);

/* La place d'un objet, avec ce qu'on y ajoute (départ d'une apparition) et ce qui dépend du défilement. */
function placeAnim(g, s, dx, dy) {   // → translate, ou "" s'il n'y a rien à dire
  g = g || {}; s = s || {};
  const axe = (base, plus, defile, centre) => {
    const v = (base || 0) + (plus || 0), t = [];
    if (centre) t.push("-50%");
    if (v || !centre) t.push(v + "px");
    if (defile) t.push(`(var(--mw-p,.5) - .5)*${nb(defile)}px`);
    return t.length > 1 || defile ? `calc(${t.join(" + ")})` : t[0];
  };
  const f = FIXES[g.fixe], tl = f && g.tl, th = f && g.th, x = tl ? 0 : g.x, y = th ? 0 : g.y, cx = f && f[1] === "c" && !tl, cy = f && f[0] === "m" && !th;
  if (!(x || y || dx || dy || s.px || s.py || cx || cy)) return "";
  return `${axe(x, dx, s.px, cx)} ${axe(y, dy, s.py, cy)}`;
}
const FIXES = { hg: "hg", hc: "hc", hd: "hd", mg: "mg", mc: "mc", md: "md", bg: "bg", bc: "bc", bd: "bd" };
function declFixe(g) {               // épinglé à l'écran : un coin, un bord ou le centre, puis le décalage habituel
  const f = FIXES[g.fixe]; if (!f) return "";
  const M = (g.tl || g.th) && +g.tm ? +g.tm + "px" : "0";      // g.tl, g.th : sur toute la largeur, toute la hauteur de l'écran (une barre en bas du téléphone, une colonne sur le côté), à g.tm px de ses bords
  const v = g.th ? `top:${M};bottom:${M};height:auto` : f[0] === "h" ? `top:${M};bottom:auto` : f[0] === "b" ? `top:auto;bottom:${M}` : "top:50%;bottom:auto";
  const h = g.tl ? `left:${M};right:${M};width:auto` : f[1] === "g" ? `left:${M};right:auto` : f[1] === "d" ? `left:auto;right:${M}` : "left:50%;right:auto";
  return `position:fixed;${v};${h};margin:0;`.replace(/;/g, I) + (g.z == null ? "z-index:900" + I : "");
}
function detendFixe(s, x, y) {        // on change à la main la largeur (x) ou la hauteur (y) d'un objet qui prend tout l'écran : il garde celle qu'il a maintenant
  const g = geoDe(s), e = g && FIXES[g.fixe] && (x && g.tl || y && g.th) ? trouve(s) : null; if (!e) return;
  const avant = milieuEcran(s), w = e.offsetWidth, h = e.offsetHeight;
  if (x && g.tl) { delete g.tl; g.w = w; } if (y && g.th) { delete g.th; g.h = h; }
  if (!g.tl && !g.th) delete g.tm;
  rattrape(s, g, avant);
}
/* Ce que le défilement change, écrit par-dessus la place et l'allure de l'objet (mêmes propriétés, déclarées après). */
function declDefile(g, c, s) {
  g = g || {}; let r = "";
  const [sx, sy] = echelles(g), k = s.k == null || s.k === "" ? 100 : s.k, op = s.op == null || s.op === "" ? 1 : s.op, q = "var(--mw-q,1)";
  if (s.px || s.py) r += `translate:${placeAnim(g, s)}` + I;
  if (s.rot) r += `rotate:calc(${g.rot || 0}deg + (var(--mw-p,.5) - .5)*${nb(s.rot)}deg)` + I;
  if (k !== 100) r += `scale:calc(${nb(sx)}*(${nb(k / 100)} + ${nb(1 - k / 100)}*${q})) calc(${nb(sy)}*(${nb(k / 100)} + ${nb(1 - k / 100)}*${q}))` + I;
  if (op !== 1) r += `opacity:calc(${c.op == null ? 1 : c.op}*(${nb(op)} + ${nb(1 - op)}*${q}))` + I;
  if (s.flou) { const f = [`blur(calc(${nb(s.flou)}px*(1 - ${q})))`].concat(listeFiltres(c)).join(" "); r += `-webkit-filter:${f}!important;filter:${f}` + I; }
  return r;
}
/* L'état de départ d'une apparition sur un appareil (et, pour le rideau, l'état d'arrivée). */
function imagesEntree(v, g, c, s) {
  g = g || {}; const de = {}, a = {}, [sx, sy] = echelles(g);
  if (v.op !== 1) de.opacity = String(Math.max(0, Math.min(1, v.op)));
  if (v.dx || v.dy) de.translate = placeAnim(g, s, v.dx, v.dy);
  if (v.k !== 100) de.scale = `${nb(sx * v.k / 100)} ${nb(sy * v.k / 100)}`;
  if (v.a) de.rotate = `${nb((g.rot || 0) + v.a)}deg`;
  if (v.flou) de.filter = [`blur(${nb(v.flou)}px)`].concat(listeFiltres(c)).join(" ");
  if (v.bx || v.by) de.transform = `perspective(900px) rotateX(${nb(v.bx)}deg) rotateY(${nb(v.by)}deg)`;
  if (v.rid && v.rid !== "0") {
    const cote = { g: "left", d: "right", h: "top", b: "bottom" }[v.rid] || "left", large = v.rid === "h" || v.rid === "b";
    de.mask = `linear-gradient(#000 0 0) ${cote}/${large ? "100% 0%" : "0% 100%"} no-repeat`;
    a.mask = `linear-gradient(#000 0 0) ${cote}/100% 100% no-repeat`;
  }
  return [de, a];
}
function imagesBoucle(v, c) {        // [[%, { transform, opacity }]], le repos compris
  const op = c.op == null ? 1 : c.op, f = (100 - v.repos) / 100;
  const L = BOUCLES[v.t][5](v.amp).map(x => { const o = {}; if (x[1] !== "") o.transform = x[1]; if (x[2] != null) o.opacity = String(nb(op * x[2])); return [nb(x[0] * f), o]; });
  if (f < 1) L.push([100, L[L.length - 1][1]]);
  return L;
}
const seul = (o, k) => (k in o ? { [k]: o[k] } : null);      // une seule propriété d'une image : la transformation s'ajoute, le reste remplace
const texteImage = o => Object.keys(o).map(k => (k === "mask" ? `-webkit-mask:${o[k]};` : k === "filter" ? `-webkit-filter:${o[k]};` : "") + `${k}:${o[k]};`).join("");
const duree = (v, k) => `${nb(v)}${k || "s"}`;
// les déclarations qu'une animation doit pouvoir dépasser quittent leur « !important »
function separeAnim(decl) {
  let fixe = "", libre = "", debut = 0, creux = 0, guillemet = "";
  const range = d => { if (!d.trim()) return; const p = d.slice(0, d.indexOf(":")).trim(); if (ANIMABLES.test(p)) libre += d.replace(/\s*!important\s*$/, "") + ";"; else fixe += d + ";"; };
  for (let i = 0; i < decl.length; i++) {      // un « ; » dans une adresse ou entre guillemets ne coupe pas
    const ch = decl[i];
    if (guillemet) { if (ch === guillemet && decl[i - 1] !== "\\") guillemet = ""; }
    else if (ch === '"' || ch === "'") guillemet = ch;
    else if (ch === "(") creux++;
    else if (ch === ")") creux = Math.max(0, creux - 1);
    else if (ch === ";" && !creux) { range(decl.slice(debut, i)); debut = i + 1; }
  }
  range(decl.slice(debut));
  return [fixe, libre];
}
/* Le CSS d'animation d'un objet. → { commun, grand, petit, donnee } ; grand et petit : { decl (s'ajoute à la place de l'objet), anim }.
   « commun » et « anim » ne valent que si le visiteur n'a pas demandé moins de mouvement. */
function animCompile(s, it, L) {        // L : ses places par appareil (voir compile)
  const c = it.c || {}, an = c.an || {}, h = cleAnim(s), r = { commun: "", par: {}, donnee: null }, hors = "html:not(.mep-edit) ";
  const E = aEntree(an) ? valE(an.e) : null, B = aBoucle(an) ? valB(an.b) : null, S = aDefile(an) ? an.s : null, d = { s };
  const images = (nom, L) => `@keyframes ${nom}{${L.map(x => `${x[0]}%{${texteImage(x[1])}}`).join("")}}`;
  const boucle = [];                   // [nom et réglages, composition]
  if (B) {
    const L = imagesBoucle(B, c), fin = `${duree(B.dur)} ${(COURBES[B.ease] || COURBES.vif)[1]} ${duree(B.del)} ${B.fois || "infinite"}`;
    [["transform", "t", "add"], ["opacity", "o", "replace"]].forEach(([k, lettre, compo]) => {
      const K = L.map(x => [x[0], seul(x[1], k)]).filter(x => x[1]);
      if (!K.length) return;
      r.commun += images(`mepb${h}${lettre}`, K); boucle.push([`mepb${h}${lettre} ${fin}`, compo]);
    });
  }
  const regle = (cible, liste) => `${cible}{animation:${liste.map(x => x[0]).join(",")};animation-composition:${liste.map(x => x[1]).join(",")}}`;
  L.forEach(x => {
    const q = x.q, g = x.g || {}, o = r.par[q] = { decl: "", anim: "" };
    if (g.hide) return;
    if (S) o.decl += declDefile(g, c, S);
    if (boucle.length) o.anim += regle(`${hors}${s}${B.survol ? ":hover" : ""}`, boucle);
    else if (E) o.anim += `${hors}${s}{animation:none}`;      // une animation du gabarit ne repart pas quand la nôtre finit
    if (E) {
      // l'objet attend dans son état de départ (animation en pause) dès que la page s'affiche, joue (.mepe-j), puis rend la main (.mepe-fait)
      const [de, a] = imagesEntree(E, g, c, S), courbe = (COURBES[E.ease] || COURBES.doux)[1], cible = `html.mep-anim ${s}:not(.mepe-fait)`, tourne = seul(de, "transform");
      const reste = Object.assign({}, de); delete reste.transform;
      const liste = k => (B && !B.survol ? boucle.map(x => [x[0] + " paused", x[1]]) : []).concat([[`mepe${h}${q} ${duree(E.dur)} ${k} ${duree(E.del)} backwards paused`, "replace"]], tourne ? [[`mepe${h}${q}t ${duree(E.dur)} ${k} ${duree(E.del)} backwards paused`, "add"]] : []);
      o.anim += `@keyframes mepe${h}${q}{from{${texteImage(reste)}}${Object.keys(a).length ? `to{${texteImage(a)}}` : ""}}` + (tourne ? `@keyframes mepe${h}${q}t{from{${texteImage(tourne)}}}` : "");
      o.anim += (/^linear\(/.test(courbe) ? regle(cible, liste(COURBES.elastique[1])) : "") + regle(cible, liste(courbe));      // « rebondit » : les anciens navigateurs gardent la courbe d'avant
    }
  });
  if (E) { d.e = { seuil: Math.max(0, Math.min(100, E.seuil)) / 100, fois: E.fois === "toujours" ? 1 : 0 }; if (E.dx) d.e.dx = E.dx; if (E.dy) d.e.dy = E.dy; }      // le décalage de départ : le script du site compte l'objet à sa place d'arrivée
  if (S) d.d = { py: S.py || 0, zone: Math.max(0, Math.min(100, S.zone == null || S.zone === "" ? 35 : S.zone)) / 100, sortie: S.sortie ? 1 : 0, q: (S.k != null && S.k !== "" && S.k !== 100) || (S.op != null && S.op !== "" && S.op !== 1) || S.flou ? 1 : 0 };
  const apres = q => (it[q] && FIXES[it[q].fixe] && it[q].apres > 0 ? it[q].apres : 0);
  if (apres("d") || apres("m") || apres("t")) { d.f = { d: apres("d"), m: apres("m") }; if (it.t) d.f.t = apres("t"); }
  const l = lettresCompile(an.l); if (l) { d.l = l; if (estPareils(s)) d.tous = 1; if (l.e) r.commun += cssLettres(s); }      // ses lettres, une à une
  if (d.e || d.d || d.f || d.l) r.donnee = d;
  return r;
}
const animeObjet = it => { const c = it.c || {}; return aEntree(c.an) || aBoucle(c.an) || aDefile(c.an) || aGeste(c.an) || ["d", "m", "t"].some(q => it[q] && FIXES[it[q].fixe] && it[q].apres > 0); };
const CSS_ANIM = "html.mep-anim .mepe-j{animation-play-state:running!important}.mepe-pin{transition:opacity .35s ease}html:not(.mep-edit) .mepe-attend{opacity:0!important;pointer-events:none!important}";

/* ---------- les animations que le gabarit donne lui-même ----------
   origine.js en lit les valeurs (O.ga, et O.av.ga ou O.ap.ga pour un décor) ; ce qu'on y change est rangé dans c.ga :
   { force (%), dur, del (s), ease, dir, fois, im (les images d'origine, gardées dès que la force change) }. */
const NOMS_GAB = { drift: "dérive de la lumière", beam: "faisceau de lumière", changing_background: "fond qui glisse", blockGlow: "fond qui glisse", kenburns: "zoom lent", twinkle: "scintillement", blurIn: "sort du flou", heroVideo: "fond qui ondule", sweep: "reflet qui passe", qdraw: "cadre qui se dessine", qin: "apparition", qline: "trait qui se dessine", lpwrite: "titre qui s'écrit", hach: "hachures qui défilent" };
const NOMBRE = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g;
/* Les images d'une animation, plus ou moins fortes : à 1 elles ne changent pas, à 0 plus rien ne bouge. */
function forceImages(im, k) {
  const fois = t => t.replace(NOMBRE, n => nb(n * k)), autour = t => t.replace(/(-?[\d.]+(?:e-?\d+)?)(%?)/g, (x, n, u) => { const un = u ? 100 : 1; return nb(Math.max(0, un + (n - un) * k)) + u; });
  return im
    .replace(/\b(translate(?:3d|X|Y|Z)?|rotate[XYZ]?|skew[XY]?|hue-rotate|blur)\(([^()]*)\)/g, (x, f, v) => `${f}(${fois(v)})`)
    .replace(/\b(scale(?:3d|X|Y|Z)?|brightness|contrast|saturate|opacity)\(([^()]*)\)/g, (x, f, v) => `${f}(${autour(v)})`)
    .replace(/drop-shadow\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g, x => x.replace(/(-?[\d.]+)px/g, (y, n) => nb(n * k) + "px"))
    .replace(/([{;]\s*)(translate|rotate):([^;}]*)/g, (x, d, p, v) => /none/.test(v) ? x : `${d}${p}:${fois(v)}`)
    .replace(/([{;]\s*)scale:([^;}]*)/g, (x, d, v) => /none/.test(v) ? x : `${d}scale:${autour(v)}`)
    .replace(/([{;]\s*)opacity:([^;}]*)/g, (x, d, v) => `${d}opacity:${autour(v).replace(NOMBRE, n => Math.min(1, n))}`)
    .replace(/([{;]\s*)(background-position(?:-[xy])?):([^;}]*)/g, (x, d, p, v) => `${d}${p}:${v.replace(/(-?[\d.]+)%/g, (y, n) => nb(Math.max(0, Math.min(100, 50 + (n - 50) * k))) + "%")}`);
}
function animGabarit(g, s) {           // → { decl, images, nom } : « images » et « nom » ne valent que si le visiteur n'a pas demandé moins de mouvement
  let decl = "", images = "", nom = "";
  if (g.dur > 0) decl += `animation-duration:${duree(g.dur)}` + I;
  if (g.del != null) decl += `animation-delay:${duree(g.del)}` + I;
  if (COURBES[g.ease]) decl += `animation-timing-function:${COURBES[g.ease][1]}` + I;
  if (/^(normal|reverse|alternate)$/.test(g.dir || "")) decl += `animation-direction:${g.dir}` + I;
  if (g.fois > 0) decl += `animation-iteration-count:${g.fois}!important;animation-fill-mode:forwards` + I;      // elle s'arrête où elle en est, sans saut
  if (g.im && g.force != null && g.force !== 100) { const n = "mepg" + cleAnim(s); images = `@keyframes ${n}{${forceImages(g.im, Math.max(0, g.force) / 100)}}`; nom = `animation-name:${n}` + I; }
  return { decl, images, nom };
}

/* ---------- le volet de droite ---------- */
function reglagesGabarit(ga, k, r) {   // les cases de l'animation du gabarit ; k : « c » pour l'objet, « c.av » ou « c.ap » pour un décor ; r : ses réglages
  if (!ga) return "";
  const infinie = ga.fois === 0, courbes = Object.keys(COURBES).filter(x => x !== "rebond").map(x => [x, COURBES[x][0]]);
  let h = sous(`Animation du gabarit : ${esc(NOMS_GAB[ga.nom] || "« " + ga.nom + " »")}`);
  if (!(r || {}).sansanim && !ga.plusieurs) h += `<p class="petit">${infinie ? "Le gabarit fait bouger cet objet sans fin, aussi pendant qu'on édite." : "Le gabarit la joue une fois, à l'ouverture de la page."} En gris : ses valeurs d'origine.</p>`
    + (ga.max ? num("Force", `${k}.ga.force`, { min: 0, max: ga.max, pas: 5, u: "%", ph: 100, aide: "100 % : comme dans le gabarit. Plus bas, le mouvement est plus discret ; à 0, plus rien ne bouge." }) : "")
    + num(infinie ? "Durée d'un passage" : "Durée", `${k}.ga.dur`, { min: 0.1, max: infinie ? 60 : 10, pas: 0.1, u: "s", ph: ga.dur })
    + (infinie ? "" : num("Retard", `${k}.ga.del`, { min: 0, max: 10, pas: 0.05, u: "s", ph: ga.del }))
    + choix("Allure", `${k}.ga.ease`, [["", "D'origine"]].concat(courbes))
    + (infinie ? choix("Sens", `${k}.ga.dir`, [["", "D'origine"], ["alternate", "Aller-retour"], ["normal", "Recommence du début"], ["reverse", "À l'envers"]]) + num("Nombre de passages", `${k}.ga.fois`, { ph: "∞", aide: "Vide : sans fin." }) : "")
    + `<div class="outils">${bouton("gaVoir", "▶ Voir", ` data-v="${k}"`)}${bouton("gaOublie", "↺ Animation du gabarit", ` data-v="${k}" title="Oublier ces réglages : retrouver l'animation d'origine"`)}</div>`;
  return h + coche(`${k}.sansanim`, `Arrêter l'animation du gabarit (« ${esc(ga.nom)} »)`, false, true);
}
function groupeAnim(it, O) {
  const an = (it.c && it.c.an) || {}, E = aEntree(an) ? valE(an.e) : null, B = aBoucle(an) ? valB(an.b) : null, courbes = Object.keys(COURBES).map(k => [k, COURBES[k][0]]);
  const ga = O && O.ga;
  let h = ga ? (E || (B && !B.survol) ? `<p class="petit">L'animation que le gabarit donnait à cet objet est remplacée par celle choisie ci-dessous.</p>` : reglagesGabarit(ga, "c", it.c)) + sous("Animations à ajouter") : "";
  h += `<p class="petit">${ga ? "Celles-ci s'ajoutent à l'objet : tant qu'elles sont sur « Aucune » ou à zéro, elles ne font rien. " : ""}${ga ? "Elles ne bougent pas" : "Rien ne bouge"} pendant qu'on édite : « Voir » joue l'animation ici, le mode « Naviguer » la montre comme sur le site.</p>`;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) h += `<p class="petit">Cet ordinateur est réglé sur « Réduire les animations » : pour lui, le mode « Naviguer » et le site restent immobiles (c'est voulu, par égard pour les visiteurs que le mouvement gêne). Les autres visiteurs verront les animations, et « Voir » les joue ici.</p>`;
  h += sous("Apparition, quand l'objet arrive à l'écran") + choix("Modèle", "c.an.e.t", [["", "Aucune"]].concat(Object.keys(ENTREES).map(k => [k, ENTREES[k][0]])), true);
  if (E) h += num("Durée", "c.an.e.dur", { min: 0.1, max: 5, pas: 0.05, u: "s", ph: E.dur }) + num("Retard", "c.an.e.del", { min: 0, max: 5, pas: 0.05, u: "s", ph: 0 })
    + choix("Allure", "c.an.e.ease", [["", "Celle du modèle"]].concat(courbes)) + choix("Rejouer", "c.an.e.fois", [["", "Une seule fois"], ["toujours", "À chaque passage à l'écran"]])
    + num("Se lance à", "c.an.e.seuil", { min: 0, max: 100, pas: 5, u: "%", ph: 15, aide: "Part de l'objet qui doit être visible pour que l'apparition commence." })
    + sous("D'où part l'objet") + num("Opacité", "c.an.e.op", { min: 0, max: 1, pas: 0.05, ph: E.op }) + num("Décalage →", "c.an.e.dx", { min: -600, max: 600, pas: 5, u: "px", ph: E.dx }) + num("Décalage ↓", "c.an.e.dy", { min: -600, max: 600, pas: 5, u: "px", ph: E.dy })
    + num("Taille", "c.an.e.k", { min: 10, max: 300, pas: 5, u: "%", ph: E.k }) + num("Rotation", "c.an.e.a", { min: -180, max: 180, u: "°", ph: E.a }) + num("Flou", "c.an.e.flou", { min: 0, max: 40, u: "px", ph: E.flou })
    + num("Bascule ↕", "c.an.e.bx", { min: -180, max: 180, pas: 5, u: "°", ph: E.bx }) + num("Bascule ↔", "c.an.e.by", { min: -180, max: 180, pas: 5, u: "°", ph: E.by })
    + choix("Rideau", "c.an.e.rid", [["", "Comme le modèle"], ["0", "Aucun"], ["g", "S'ouvre depuis la gauche"], ["d", "Depuis la droite"], ["h", "Depuis le haut"], ["b", "Depuis le bas"]]);
  h += sous("En boucle") + choix("Modèle", "c.an.b.t", [["", "Aucune"]].concat(Object.keys(BOUCLES).map(k => [k, BOUCLES[k][0]])), true);
  if (B) { const M = BOUCLES[B.t];
    h += num("Durée d'un tour", "c.an.b.dur", { min: 0.2, max: 60, pas: 0.1, u: "s", ph: M[3] }) + num("Ampleur", "c.an.b.amp", { min: M[2] === "tour" ? -5 : 0, max: M[2] === "px" ? 200 : M[2] === "°" ? 180 : M[2] === "tour" ? 5 : 100, pas: M[2] === "tour" ? 1 : 0.5, u: M[2], ph: M[1], aide: M[2] === "tour" ? "Nombre de tours par durée ; négatif : dans l'autre sens." : "" })
      + num("Repos entre deux", "c.an.b.repos", { min: 0, max: 90, pas: 5, u: "%", ph: 0, aide: "Part du tour pendant laquelle l'objet ne bouge pas." }) + num("Retard", "c.an.b.del", { min: 0, max: 10, pas: 0.1, u: "s", ph: 0 })
      + choix("Allure", "c.an.b.ease", [["", "Celle du modèle"]].concat(courbes.filter(x => x[0] !== "rebond"))) + num("Nombre de tours", "c.an.b.fois", { ph: "∞", aide: "Vide : sans fin." }) + coche("c.an.b.survol", "Seulement quand la souris passe dessus");
  }
  h += sous("Au défilement de la page") + num("Décalage ↓", "c.an.s.py", { min: -600, max: 600, pas: 10, u: "px", ph: 0, aide: "Chemin parcouru pendant que l'objet traverse l'écran. Positif : il traîne derrière la page ; négatif : il monte plus vite qu'elle." })
    + num("Décalage →", "c.an.s.px", { min: -600, max: 600, pas: 10, u: "px", ph: 0 }) + num("Rotation", "c.an.s.rot", { min: -720, max: 720, pas: 5, u: "°", ph: 0 })
    + num("Taille à l'arrivée", "c.an.s.k", { min: 10, max: 300, pas: 5, u: "%", ph: 100 }) + num("Opacité à l'arrivée", "c.an.s.op", { min: 0, max: 1, pas: 0.05, ph: 1 }) + num("Flou à l'arrivée", "c.an.s.flou", { min: 0, max: 40, u: "px", ph: 0 })
    + num("Arrivée sur", "c.an.s.zone", { min: 5, max: 100, pas: 5, u: "%", ph: 35, aide: "Part de la traversée de l'écran pendant laquelle l'objet prend sa taille, son opacité et sa netteté." })
    + coche("c.an.s.sortie", "Repart de la même façon en quittant l'écran");
  if (E || B || aDefile(an)) h += `<div class="outils">${bouton("anVoir", "▶ Voir")}${bouton("anRetire", "Retirer les animations")}</div>`;
  return h;
}
/* Un objet épinglé peut l'être sur toutes les pages du site : il ne dépend alors d'aucune section (dans : "body"), et s'enregistre avec ce qui est commun (suitPartage, editeur.js). */
const estEpingle = it => APPAREILS.some(q => it && it[q] && FIXES[it[q].fixe]);
const epingleAuSite = s => { const a = ajoutDe(s); return !!(a && a.partout && a.dans === "body" && estEpingle(P.el[s])); };
function epinglePartout(s, oui) {
  const a = ajoutDe(s), it = P.el[s]; if (!a || !it || !!oui === epingleAuSite(s)) return;
  if (oui) { a.dans = "body"; a.partout = it.partout = true; } else { sel = null; a.dans = selecteur(section()); sel = s; delete a.partout; delete it.partout; }
  a.libre = true; chaqueGeo(it, g => { g.ancre = a.dans; }); if (a.type === "boite") enfantsBoite(s).forEach(y => suitPartage(cleAjout(y)));
}
const NOMS_FIXES = { hg: "en haut à gauche", hc: "en haut au milieu", hd: "en haut à droite", mg: "à gauche", mc: "au centre", md: "à droite", bg: "en bas à gauche", bc: "en bas au milieu", bd: "en bas à droite" };
function reglagesFixe(g, ou) {        // dans le groupe « Affichage » : épingler l'objet à l'écran
  return `<div class="rang seul"><label>Épingler à l'écran, sur ${ou}</label></div><div class="grille9">${Object.keys(NOMS_FIXES).map(k => `<button data-act="fixe" data-v="${k}" class="${g.fixe === k ? "on" : ""}" title="Reste ${NOMS_FIXES[k]} de l'écran quand la page défile"></button>`).join("")}</div>`
    + (FIXES[g.fixe] ? (ajout() ? cocheAct("fixePartout", epingleAuSite(sel), "Sur toutes les pages du site") : "") + coche("g.tl", "Sur toute la largeur de l'écran", false, true) + coche("g.th", "Sur toute la hauteur de l'écran", false, true) + (g.tl || g.th ? num("Marge aux bords", "g.tm", { min: 0, max: 200, u: "px", ph: 0 }) : "") + num("Paraît après", "g.apres", { min: 0, max: 3000, pas: 50, u: "px", ph: 0, aide: "L'objet épinglé ne se montre qu'une fois la page descendue d'autant (bouton de retour en haut, par exemple)." }) + `<p class="petit">Épinglé ${NOMS_FIXES[g.fixe]} de l'écran. Il se glisse comme les autres objets et s'accroche tout seul à l'endroit de l'écran le plus proche. Cliquer la même case pour le détacher.</p>` : `<p class="petit">Choisir un endroit de l'écran : l'objet va s'y ranger, et y reste quand la page défile.</p>`);
}
/* L'écran en neuf endroits : celui où se trouve un point. */
const zoneEcran = (x, y) => { const W = doc.documentElement.clientWidth, H = win.innerHeight; return (y < H / 3 ? "h" : y > 2 * H / 3 ? "b" : "m") + (x < W / 3 ? "g" : x > 2 * W / 3 ? "d" : "c"); };
/* Épingler à un endroit de l'écran : l'objet va s'y ranger (s'il y est déjà, il ne bouge pas). La même case le détache : il reste où il est dans la page. */
function epingle(v) {
  if (boiteDe(sel) && trouve(sel)) changeBoite([sel], null);      // épinglé à l'écran, il ne peut pas rester dans une boîte (boites.js)
  const g = geo(true); if (!trouve(sel)) return;
  const avant = milieuEcran(sel), a = ajout(), it = item(true);
  if (g.fixe === v || !FIXES[v]) {
    const site_ = epingleAuSite(sel); delete g.fixe; delete g.apres; delete g.tl; delete g.th; delete g.tm;
    if (site_ && !estEpingle(it)) { delete a.partout; delete it.partout; a.dans = selecteur(section()); chaqueGeo(it, x => { x.ancre = a.dans; }); }      // plus épinglé nulle part : il redevient un objet de cette page
    if (a) { rattrape(sel, g, avant); rendu(); accroche(sel); } else { delete g.x; delete g.y; }      // un objet du site retrouve sa place dans le fil de la page
  } else {
    rebase(sel);                         // épinglé, il ne s'étire plus avec sa section : il garde sa largeur de maintenant
    const W = doc.documentElement.clientWidth, H = win.innerHeight, visible = avant[0] >= 0 && avant[0] <= W && avant[1] >= 0 && avant[1] <= H;
    g.fixe = v;
    if (a && !a.libre) { a.libre = true; chaqueGeo(it, x => { x.ancre = x.ancre || a.dans; }); }      // dans le calque de la page : une section découpée ou tordue ne le coupe pas
    if (visible && zoneEcran(avant[0], avant[1]) === v) rattrape(sel, g, avant);
    else { g.x = v[1] === "g" ? 24 : v[1] === "d" ? -24 : 0; g.y = v[0] === "h" ? 24 : v[0] === "b" ? -24 : 0; if (!g.x) delete g.x; if (!g.y) delete g.y; }
  }
  rendu(); valide(); peint();
}
/* Un objet épinglé qu'on vient de glisser s'accroche à l'endroit de l'écran le plus proche : sa place tient sur tous les écrans, grands ou petits. */
function ancreFixes(liste) {
  liste.forEach(s => {
    const g = geoDe(s);
    if (!g || !FIXES[g.fixe] || !trouve(s)) return;
    const ici = milieuEcran(s), z = zoneEcran(ici[0], ici[1]);
    if (z !== g.fixe) { g.fixe = z; rattrape(s, g, ici); }
  });
}
/* « Voir » : joue l'apparition, puis la boucle et l'effet de défilement de l'objet choisi, sans quitter le mode « Éditer ». */
function voirAnim() {
  const e = trouve(sel), it = P.el[sel], an = it && it.c && it.c.an; if (!e || !an || !e.animate) return;
  (e.__mepVoir || []).forEach(x => { try { x.cancel(); } catch (err) {} }); e.__mepVoir = [];
  const tour = e.__mepVoirN = (e.__mepVoirN || 0) + 1;      // un deuxième « Voir » arrête la traversée du premier
  const g = geoDe(selecteur(e)), c = it.c, S = aDefile(an) ? an.s : null, joue = (images, o) => { try { e.__mepVoir.push(e.animate(images, o)); } catch (err) { try { e.__mepVoir.push(e.animate(images, Object.assign({}, o, { easing: "ease-out" }))); } catch (err2) {} } };
  let attente = 150;
  if (aEntree(an)) {
    const v = valE(an.e), [de, a] = imagesEntree(v, g, c, S), courbe = (COURBES[v.ease] || COURBES.doux)[1], o = { duration: v.dur * 1000, delay: attente + v.del * 1000, easing: courbe, fill: "backwards" };
    const tourne = seul(de, "transform"), reste = Object.assign({}, de); delete reste.transform;
    if (reste.mask) { reste.webkitMask = reste.mask; a.webkitMask = a.mask; }
    joue([reste, a], o); if (tourne) joue([tourne, {}], Object.assign({ composite: "add" }, o));
    attente += (v.del + v.dur) * 1000 + 200;
  }
  if (aBoucle(an)) {
    const v = valB(an.b), L = imagesBoucle(v, c), tours = v.fois || Math.max(1, Math.min(3, Math.round(6 / v.dur)));
    [["transform", "add"], ["opacity", "replace"]].forEach(([k, compo]) => {
      const K = L.map(x => seul(x[1], k) && Object.assign({ offset: x[0] / 100 }, seul(x[1], k))).filter(Boolean);
      if (K.length) joue(K, { duration: v.dur * 1000, delay: attente, iterations: tours, easing: (COURBES[v.ease] || COURBES.vif)[1], composite: compo });
    });
    attente += v.dur * 1000 * tours + 200;
  }
  if (S) {                             // le défilement : la traversée de l'écran, jouée en 2,5 s
    const debut = performance.now() + attente, zone = Math.max(0.05, (S.zone == null || S.zone === "" ? 35 : S.zone) / 100);
    const rend = () => { e.style.removeProperty("--mw-p"); e.style.removeProperty("--mw-q"); };
    const pas = t => {
      if (e.__mepVoirN !== tour || mode !== "edit") return;      // un autre « Voir », ou le mode « Naviguer » : c'est lui qui règle la traversée
      if (!e.isConnected || trouve(sel) !== e || t - debut >= 2900) return rend();      // fini, ou un autre objet est choisi : celui-ci reprend sa place
      const p = Math.max(0, Math.min(1, (t - debut) / 2500));
      e.style.setProperty("--mw-p", p.toFixed(4)); e.style.setProperty("--mw-q", Math.min(Math.min(1, p / zone), S.sortie ? Math.min(1, (1 - p) / zone) : 1).toFixed(4));
      requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }
}
const FAITS_ANIM = {
  anVoir: voirAnim,
  gaVoir: ev => {                       // rejoue l'animation du gabarit depuis son début
    const b = ev.currentTarget, e = trouve(sel), q = { "c.av": "::before", "c.ap": "::after" }[b.dataset.v] || null; if (!e || !e.getAnimations) return;
    const L = e.getAnimations({ subtree: true }).filter(x => x.animationName && x.effect && x.effect.target === e && (x.effect.pseudoElement || null) === q);
    if (L.length) L.forEach(x => { x.currentTime = 0; x.play(); }); else dit("Cet ordinateur demande moins de mouvement, ou l'animation ne joue qu'à un autre moment (au survol, par exemple)");
  },
  gaOublie: ev => { const k = ev.currentTarget.dataset.v.split(".")[1], c = (P.el[sel] || {}).c || {}, o = k ? c[k] : c; if (!o || !o.ga) return; delete o.ga; if (k && !plein(o)) delete c[k]; rendu(); valide(); peint(); },
  anRetire: () => { sels.forEach(s => { const it = P.el[s], l = it && it.c && it.c.an && it.c.an.l; if (it && it.c) { if (l) it.c.an = { l }; else delete it.c.an; } }); rendu(); valide(); peint(); },      // celles de l'objet ; ses lettres gardent les leurs
  fixe: ev => epingle(ev.currentTarget.dataset.v),
  fixePartout: ev => { epinglePartout(sel, ev.currentTarget.checked); rendu(); valide(); peint(); },
};
