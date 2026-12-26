/* Origami Atelier : les séparateurs de forme, au bord d'une section, et la hauteur des bandes d'image.
   Deux sortes de séparateurs :
   - ceux du site, écrits par le gabarit : une boîte « dvg », qui couvre sa section, porte une ou plusieurs couches « dv » (des triangles
     de plus en plus légers). Ici on les nomme, on les choisit d'un clic là où ils sont peints, et on règle leur coin, leur hauteur, leur
     couleur, leur opacité, l'écart entre leurs couches. Leur hauteur s'écrit dans l'unité du gabarit (--h), pour garder son échelle ;
   - ceux qu'on ajoute : un ajout de type « separateur », dessiné par moteur.js (traceSeparateur), collé au haut ou au bas de sa section,
     d'un bord à l'autre, glissé sous le contenu (niveau 2). Sa hauteur suit sa largeur (g.hp, g.hl) : il garde sa pente.
   Une bande d'image : une section dont le fond est une image ou une vidéo qu'elle découpe ; sa hauteur se tire par le bas de son cadre. */
"use strict";
let sepsVus = null;                   // les séparateurs de la section choisie, proposés en tête du volet de droite
const estSepAjout = e => !!e && e.tagName === "MEP-A" && e.getAttribute("data-type") === "separateur";
const estGroupeSep = e => !!e && e.nodeType === 1 && !!e.classList && e.classList.contains("dvg") && !e.closest("mep-a");
const estCoucheSep = e => !!e && e.nodeType === 1 && !!e.classList && e.classList.contains("dv") && estGroupeSep(e.parentElement);
const estSepSite = e => estGroupeSep(e) || estCoucheSep(e);
const estSep = e => estSepAjout(e) || estSepSite(e);
const couchesDe = e => estGroupeSep(e) ? [].filter.call(e.children, estCoucheSep) : estCoucheSep(e) ? [e] : [];
const piecesDe = e => estGroupeSep(e) ? [].filter.call(e.children, x => x.nodeType === 1 && !bruit(x)) : estCoucheSep(e) ? [e] : [];      // les couches, et ce que le gabarit dessine avec elles (un trait le long du biais, par exemple)
/* Pendant l'édition, un séparateur se clique là où il est peint, pas dans le vide de sa boîte. */
const CSS_EDITION_SEP = 'html.mep-edit mep-a[data-type="separateur"]{pointer-events:none!important}html.mep-edit mep-a[data-type="separateur"] path{pointer-events:auto!important}html.mep-edit .dvg>.dv{pointer-events:auto!important}';
const COINS_GABARIT = { tl: "hg", tr: "hd", bl: "bg", br: "bd" };      // les classes du gabarit : le coin où tient le triangle

/* ---------- les séparateurs du site ---------- */
function cadreSep(e) {                // le cadre qui entoure les couches d'un séparateur du site (rien s'il ne se voit pas)
  let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity;
  couchesDe(e).forEach(x => { const q = x.getBoundingClientRect(); if (!q.width || !q.height) return; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); });
  return r > l && b > t ? { left: l, top: t, width: r - l, height: b - t } : null;
}
const coinGabarit = x => { const k = Object.keys(COINS_GABARIT).find(n => x.classList.contains(n)); return k ? COINS_GABARIT[k] : "hg"; };
function coinSep(e) {                 // hg, hd, bg ou bd : le coin du gabarit, retourné comme on l'a réglé ici (g.mh, g.mv : les miroirs de la pièce)
  const x = couchesDe(e)[0]; if (!x) return "hg";
  const o = coinGabarit(x), g = geoVu(selecteur(x));
  return ((o[0] === "h") !== !!g.mv ? "h" : "b") + ((o[1] === "g") !== !!g.mh ? "g" : "d");
}
function suitPieces(e, px, u) {       // ce que le gabarit dessine avec les couches (un trait le long du biais) prend la hauteur de la plus haute
  if (estGroupeSep(e)) piecesDe(e).forEach(x => { if (!estCoucheSep(x) && x.style.getPropertyValue("--h").trim() !== "") poseHautCouche(x, px, u); });
}
function uniteGabarit(dans) {         // la longueur de l'unité du gabarit (--u), en pixels, à cet endroit de la page ; 0 : le gabarit n'en a pas
  const i = doc.createElement("i");
  i.style.cssText = "position:absolute;visibility:hidden;pointer-events:none;height:0;width:calc(1000 * var(--u))";
  (dans || doc.body).appendChild(i);
  const w = i.getBoundingClientRect().width; i.remove();
  return w > 0 ? w / 1000 : 0;
}
const hautCouche = x => parseFloat(win.getComputedStyle(x).height) || 0;
function poseHautCouche(x, px, u) {   // la hauteur d'une couche : dans l'unité du gabarit quand il la note ainsi (elle garde son échelle sur un écran plus étroit), sinon en pixels
  const g = geoDe(selecteur(x), true), origine = x.style.getPropertyValue("--h").trim();
  px = Math.max(0, px);
  if (u > 0 && win.getComputedStyle(x).getPropertyValue("--h").trim() !== "") {
    const v = +(px / u).toFixed(1);
    delete g.h;
    if (origine !== "" && Math.abs(parseFloat(origine) - v) < 0.06) { if (g.vars) { delete g.vars["--h"]; if (!plein(g.vars)) delete g.vars; } }      // revenue à la hauteur du gabarit : plus rien à noter
    else (g.vars = g.vars || {})["--h"] = v;
  } else g.h = Math.round(px);
}
function lireSep(k, s) {              // les cases « s.… » du volet : un séparateur du site (toutes ses couches), ou la bande d'un fond
  const e = trouve(s || sel); if (!e) return undefined;
  if (k === "bande") { const S = bandeDe(e); return S ? Math.round(S.offsetHeight) : undefined; }
  if (k === "defil") return modeFond(e).t;
  if (k === "defilf") { const m = modeFond(e); return BOUGE_FOND[m.t] ? m.f : undefined; }
  if (k === "defilv") return modeFond(e).v || "d";
  if (k === "defiltel") return modeFond(e).tel;
  if (/^ef_/.test(k)) return lisEffetFond(modeFond(e), k);
  if (k === "derriere") { const S = bandeDe(e), it = S && P.el[selecteur(S)]; return S ? (it && it.c && it.c.bg) || enHex(win.getComputedStyle(S).backgroundColor) : undefined; }
  const xs = couchesDe(e); if (!xs.length) return undefined;
  const hs = xs.map(hautCouche);
  if (k === "h") return Math.round(Math.max(...hs));
  if (k === "ecart") return xs.length > 1 ? Math.round((Math.max(...hs) - Math.min(...hs)) / (xs.length - 1)) : undefined;
  if (k === "coin") return coinSep(e);
  if (k === "couleur") { const x = xs[hs.indexOf(Math.min(...hs))], it = P.el[selecteur(x)]; return (it && it.c && it.c.bg) || enHex(win.getComputedStyle(x).backgroundColor); }      // la couleur de la couche pleine
  if (k === "op") { const it = P.el[selecteur(e)]; return it && it.c && it.c.op != null ? it.c.op : +parseFloat(win.getComputedStyle(e).opacity).toFixed(2); }
  return undefined;
}
function ecritSep(k, v) {
  const e = trouve(sel); if (!e) return;
  if (k === "bande") { const S = bandeDe(e); if (S) poseHauteurBande(S, v); return; }
  if (/^defil/.test(k)) { regleFond(e, { [{ defil: "t", defilf: "f", defilv: "v", defiltel: "tel" }[k]]: v }); return; }
  if (/^ef_/.test(k)) { ecritEffetFond(e, k, v); return; }
  if (k === "derriere") { const S = bandeDe(e); if (S) { const s = selecteur(S), it = itemDe(s, true); if (v == null) delete it.c.bg; else it.c.bg = v; if (vide(it)) delete P.el[s]; } return; }
  const xs = couchesDe(e); if (!xs.length) return;
  const hs = xs.map(hautCouche), max = Math.max(...hs);
  if (k === "h") { if (v == null) return; const u = uniteGabarit(e.parentElement); xs.forEach((x, i) => poseHautCouche(x, hs[i] + v - max, u)); suitPieces(e, v, u); }      // toutes les couches montent ou descendent ensemble
  else if (k === "ecart") { if (v == null) return; const u = uniteGabarit(e.parentElement); hs.map((h, i) => [h, i]).sort((a, b) => b[0] - a[0]).forEach((r, j) => poseHautCouche(xs[r[1]], max - j * Math.max(0, v), u)); }      // la plus haute ne bouge pas, les autres se resserrent ou s'écartent
  else if (k === "coin") {              // changer de coin : chaque pièce est retournée (elle garde la forme que lui donne le gabarit) et, s'il le faut, passe sur l'autre bord ; pareil sur tous les appareils
    if (!/^[hb][gd]$/.test(v || "")) return;
    piecesDe(e).forEach(x => {
      const it = itemDe(selecteur(x), true), o = coinGabarit(x);
      placesDe(it).forEach(q => { const g = it[q] = it[q] || {}; if (v[1] !== o[1]) g.mh = true; else delete g.mh; if (v[0] !== o[0]) g.mv = true; else delete g.mv; });
      if (v[0] !== o[0]) it.c.bordv = v[0]; else delete it.c.bordv;
    });
  }
  else if (k === "couleur") xs.forEach(x => { const c = itemDe(selecteur(x), true).c; if (v) c.bg = v; else delete c.bg; });
  else if (k === "op") { const c = itemDe(selecteur(e), true).c; if (v == null) { delete c.op; delete c.opf; } else { c.op = Math.max(0, Math.min(1, v)); if (c.op === 1) c.opf = 1; else delete c.opf; } }      // opf : une opacité de 1 s'écrit quand même, le gabarit en donne une plus faible
}
function tireSep(ev, e, bas) {        // la poignée d'un séparateur du site ; bas : il tient au bas de sa section, sa poignée est en haut
  const xs = couchesDe(e), hs = xs.map(hautCouche), max = Math.max(...hs), u = uniteGabarit(e.parentElement);
  geste(ev, (dx, dy, m) => {
    const H = Math.max(4, Math.round(max + (bas ? -dy : dy) / zoom));
    xs.forEach((x, i) => poseHautCouche(x, hs[i] + H - max, u)); suitPieces(e, H, u);
    rendu(); champs();
    const p = sourisScene(m); bulle = { x: p.x, y: p.y, t: H + " px de haut" };
  });
}
/* Ce que vise la souris. Un séparateur ajouté dont on voit le tracé devant se choisit d'un clic, comme tout objet (⌘ : ce qui est derrière ; le vide autour
   du tracé laisse passer). Un séparateur du gabarit est un décor : sous lui, un texte, une image ou un bouton gardent le clic. Et il le prend
   là où il est peint sous une zone vide et transparente (dans le gabarit, le contenu d'une section passe devant ses séparateurs). */
function viseSep(e, t) {
  const monte = x => estCoucheSep(x) ? x.parentElement : x;      // une couche : c'est son séparateur entier qu'on choisit
  if (!doc.elementsFromPoint || e.clientX == null || !doc.querySelector('.dvg>.dv,mep-a[data-type="separateur"]')) return monte(t);
  const duSep = x => estSep(x) || !!(x.closest && x.closest('mep-a[data-type="separateur"]'));
  if (t.tagName === "MEP-A") { if (estSep(t)) return t; }
  else if (estSep(t)) {
    for (const x of doc.elementsFromPoint(e.clientX, e.clientY)) {
      if (duSep(x)) continue;
      const o = x.closest("mep-a") || x.ownerSVGElement || x;
      return o !== doc.body && o !== doc.documentElement && estFeuille(o) && !estFond(o) && !mediaDeFond(o) ? o : monte(t);
    }
    return monte(t);
  }
  if (t === doc.body || t === doc.documentElement || estFeuille(t)) return t;
  for (const x of doc.elementsFromPoint(e.clientX, e.clientY)) {
    if (duSep(x)) return monte(x.closest('mep-a[data-type="separateur"]') || x);
    if (x !== t && estFeuille(x)) return t;
    const cs = win.getComputedStyle(x), c = cs.backgroundColor;
    if (cs.backgroundImage !== "none" || !(c === "transparent" || /[,/]\s*0\s*\)$/.test(c))) return t;      // un fond visible cache le séparateur : c'est bien la zone qu'on vise
  }
  return t;
}
function ficheSepSite(e) {            // un séparateur du site, ou une de ses couches : son pareil en séparateur ajouté ({ a, it }, voir fiche)
  const W = estGroupeSep(e) ? e : e.parentElement, xs = couchesDe(e), S = sectionDe(W), hs = xs.map(hautCouche), H = Math.max(0, ...hs);
  if (!xs.length || !S || S === doc.body || H < 1) return null;
  const coin = coinSep(e), bas = coin[0] === "b", L = Math.min(8, xs.length), mini = Math.min(...hs), noyau = xs[hs.indexOf(mini)], itN = P.el[selecteur(noyau)];
  const teinte = x => { const c = enHex(x); return /^#[0-9a-f]{6}$/i.test(c) || (/^#[0-9a-f]{8}$/i.test(c) && !/00$/.test(c)) ? c : ""; };      // une vraie couleur, pas un fond transparent
  const data = { forme: "angle", couleur: (itN && itN.c && itN.c.bg) || teinte(win.getComputedStyle(noyau).backgroundColor) || teinte(win.getComputedStyle(noyau).color) || "#9781ff" };      // un biseau en hachures (pas de couleur de fond) : la couleur du trait
  if (bas) data.bord = "b";
  if (coin[1] === "d") data.miroir = true;
  if (L > 1) { data.couches = L; data.ecart = +((H - mini) / (L - 1) / H * 100).toFixed(1); }
  const cw = win.getComputedStyle(W), op = +(parseFloat(cw.opacity) * (xs.length === 1 ? parseFloat(win.getComputedStyle(noyau).opacity) : 1)).toFixed(3), z = parseInt(cw.zIndex);
  const l = S.clientWidth || Math.round(S.getBoundingClientRect().width), hh = Math.round(H), niv = z > 0 ? z : 2;
  const ici = geoSep(l, hh, bas, appareil === "m" ? "t" : "r", niv), autre = appareil === "m" ? geoSep(LARGE, Math.round(hh / 0.31), bas, "r", niv) : geoSep(390, Math.max(8, Math.round(hh * 0.31)), bas, "t", niv);
  return { a: { id: "", dans: selecteur(S), type: "separateur", data }, it: { d: appareil === "m" ? autre : ici, m: appareil === "m" ? ici : autre, c: Object.assign(op < 1 ? { op } : {}, copie(separeFond(aFondSep((P.el[selecteur(W)] || {}).c) ? P.el[selecteur(W)].c : (itN || {}).c)[0])), nom: TYPES.separateur } };
}

/* ---------- les séparateurs ajoutés ---------- */
function geoSep(large, haut, bas, suit, niveau) {      // la place d'un séparateur ajouté : étiré d'un bord à l'autre, collé en haut ou en bas, sous le contenu
  const g = { w: large, wl: large, h: haut, hl: large, hp: suit, acc: "e", accf: "xy", z: niveau == null ? 2 : niveau };
  if (bas) { g.accy = "b"; g.pied = 1; }
  return g;
}
const sepTendu = s => { const a = ajoutDe(s), g = a && a.type === "separateur" && P.el[s] ? geoVu(s) : null; return !!g && g.acc === "e" && !g.rot; };      // tendu d'un bord à l'autre de sa section, pas tourné
function sepsDe(S) {                  // les séparateurs d'une section, ceux du site puis ceux qu'on a ajoutés : [{ e, bas }]
  const r = [];
  S.querySelectorAll(".dvg").forEach(x => { if (estGroupeSep(x) && sectionDe(x) === S && cadreSep(x)) r.push({ e: x, bas: coinSep(x)[0] === "b" }); });
  P.aj.forEach(a => {
    if (a.type !== "separateur") return;
    const s = cleAjout(a), n = trouve(s), g = geoVu(s);
    if (n && trouve(g.ancre || a.dans) === S) r.push({ e: n, bas: a.data.bord === "b" });
  });
  return r;
}
function ajouteSeparateur(forme, plus) {      // plus : { bord ("h" ou "b"), hote (la section), data, c }
  plus = plus || {};
  let hote = plus.hote || section();
  if (doc.querySelector("#mep-page") && (hote === doc.body || hote.id === "mep-page")) hote = [...doc.querySelectorAll("#mep-page > mep-s")].filter(x => x.offsetHeight && x.getBoundingClientRect().top < win.innerHeight).pop() || trouve(creeSection()) || hote;      // page composée ici : le vide sous la dernière section, c'est encore elle ; une page sans section reçoit la sienne
  const r = hote.getBoundingClientRect(), l = hote.clientWidth || Math.round(r.width) || Math.round(largePage()), deja = sepsDe(hote);
  const bas = plus.bord ? plus.bord === "b" : !(deja.some(x => x.bas) && !deja.some(x => !x.bas));      // en bas, sauf si le bas est déjà pris et le haut libre
  const h = Math.round(Math.max(appareil === "m" ? 14 : 24, Math.min(appareil === "m" ? 60 : 150, (r.height || 400) * 0.3)));
  const id = nouvelId(), s = `mep-a[data-id="${id}"]`, data = Object.assign({ forme: SEPARATEURS[forme] ? forme : "angle", couleur: "#9781ff" }, copie(plus.data));
  if (bas) data.bord = "b"; else delete data.bord;
  const ici = geoSep(l, h, bas, appareil === "m" ? "t" : "r"), autre = appareil === "m" ? geoSep(LARGE, Math.round(h / 0.34), bas, "r") : geoSep(390, Math.max(12, Math.round(h * 0.34)), bas, "t");
  P.aj.push({ id, dans: selecteur(hote), type: "separateur", data });
  P.el[s] = { d: appareil === "m" ? autre : ici, m: appareil === "m" ? ici : autre, c: copie(plus.c), nom: TYPES.separateur };
  if (doc.querySelector("#mep-page")) fixeTheme();
  accentsTheme(data); accentsTheme(P.el[s].c);
  suitPartage(s);
  sel = s; sels = [s]; rubVoulue = "contenu"; rendu();
  regleNiveauSep(s);
  valide(); peint();
  const n = trouve(s); if (n) montre(n);
  dit(`Séparateur posé en ${bas ? "bas" : "haut"} de la section. Sa forme, sa hauteur et sa couleur se règlent à droite.`);
}
/* Le niveau d'un séparateur posé. D'abord la structure de sa section : le plus haut niveau où aucun contenu de la section ne passerait derrière une
   feuille tendue sur toute la section à ce niveau. C'est alors vrai à toutes les largeurs d'écran, où qu'aillent les textes. Au niveau 2, le
   séparateur passe devant les fonds d'un gabarit qui élève son contenu (les copies du Wix : fonds au niveau 0, contenu au niveau 3). Dans un gabarit
   dont le contenu est simplement dans le fil de la page, tout niveau positif couvrirait les textes : il prend le niveau −1, derrière tout le contenu
   de sa section et devant son fond (compile garde alors l'empilement dans la section). Si, à ce niveau, un bloc de la section le cache presque en
   entier (une image qui remplit la section), on compare niveau par niveau ce qu'on voit du séparateur et ce qu'il couvre, là où il est tracé. */
const NIVEAUX_SEP = [2, 1, 0, -1];
function contenuSep(t, Z) {           // un contenu de la section Z : ni un fond, ni un séparateur, ni un objet ajouté (ceux-là ont leur propre niveau)
  if (t === Z || !Z.contains(t) || !estFeuille(t) || mediaDeFond(t)) return false;
  for (let x = t; x && x !== Z; x = x.parentElement) if (x.tagName === "MEP-A" || estFond(x) || estSep(x)) return false;
  return true;
}
function sondeSep(e, Z) {             // aux points où le séparateur est peint : combien couvrent du contenu de sa section, combien sont cachés par un fond ou une image
  const q = e.getBoundingClientRect(), r = { peints: 0, couvre: 0, cache: 0 };
  const dedans = t => t !== Z && Z.contains(t) && !t.closest("mep-a") && !estSep(t);
  const opaque = t => { if (!dedans(t)) return false; if (MEDIA.test(t.tagName)) return true; const cs = win.getComputedStyle(t), c = cs.backgroundColor; return cs.backgroundImage !== "none" || !(c === "transparent" || /[,/]\s*0\s*\)$/.test(c)); };
  for (let j = 1; j < 8; j++) for (let i = 1; i < 24; i++) {
    const x = q.left + q.width * i / 24, y = q.top + q.height * j / 8;
    if (x < 1 || y < 1 || x > win.innerWidth - 1 || y > win.innerHeight - 1) continue;
    const pile = doc.elementsFromPoint(x, y), k = pile.findIndex(t => e.contains(t));
    if (k < 0) continue;
    r.peints++;
    if (pile.slice(k + 1).some(t => contenuSep(t, Z))) r.couvre++;
    if (pile.slice(0, k).some(opaque)) r.cache++;
  }
  return r;
}
function sondeStructure(Z) {          // niveau par niveau : parmi les contenus de la section qu'on a sous les yeux, combien passeraient derrière une feuille tendue sur toute la section
  const t = doc.createElement("mep-t"), iso = Z.style.isolation, res = {};      // une balise à part : les règles du gabarit pour ses « div » ne la touchent pas
  t.style.cssText = "position:absolute;left:0;top:0;width:10px;height:10px;margin:0;pointer-events:auto;visibility:visible";
  Z.appendChild(t);                   // là où se posent les objets ajoutés : après tout le contenu du gabarit
  const z = Z.getBoundingClientRect(), q = t.getBoundingClientRect();
  t.style.left = (z.left - q.left) + "px"; t.style.top = (z.top - q.top) + "px"; t.style.width = z.width + "px"; t.style.height = z.height + "px";
  const points = [], rang = (f, pile) => pile.findIndex(x => x === f.c || f.c.contains(x));
  t.style.zIndex = NIVEAUX_SEP[0];
  [].some.call(Z.querySelectorAll("*"), c => {      // les contenus qu'on peut sonder : sous les yeux, et que la souris atteint (un dessin se compte en entier, pas trait par trait)
    if (c.ownerSVGElement || !contenuSep(c, Z)) return false;
    const r = c.getBoundingClientRect(), f = { c, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    if (r.width < 4 || r.height < 4 || f.x < 1 || f.y < 1 || f.x > win.innerWidth - 1 || f.y > win.innerHeight - 1) return false;
    const pile = doc.elementsFromPoint(f.x, f.y);
    if (pile.indexOf(t) >= 0 && rang(f, pile) >= 0) points.push(f);
    return points.length >= 60;
  });
  NIVEAUX_SEP.forEach(n => {
    t.style.zIndex = n; Z.style.isolation = n < 0 ? "isolate" : iso;
    let vus = 0, dessous = 0;
    points.forEach(f => { const pile = doc.elementsFromPoint(f.x, f.y), kt = pile.indexOf(t), kc = rang(f, pile); if (kt < 0 || kc < 0) return; vus++; if (kt < kc) dessous++; });
    res[n] = { vus, dessous };
  });
  t.remove(); Z.style.isolation = iso;
  return res;
}
function regleNiveauSep(s, seul) {    // seul : pour l'écran regardé seulement (la case « Niveau » qu'on vide)
  const a = ajoutDe(s), it = P.el[s], e0 = trouve(s); if (!e0 || !a || a.libre || !it || !doc.elementsFromPoint) return;
  const hote = () => trouve(geoVu(s).ancre || a.dans), Z0 = hote(); if (!Z0 || Z0 === doc.body) return;
  const places = seul ? [geoDe(s, true)] : placesDe(it).map(q => it[q]).filter(Boolean), niveau = z => { places.forEach(g => { g.z = z; }); rendu(); };
  if (Z0.tagName === "MEP-S") { if (places.some(g => g.z !== 2)) niveau(2); return; }      // dans une section ajoutée, tout le contenu est fait d'objets ajoutés, au-dessus du niveau 2
  const y0 = win.scrollY, q0 = e0.getBoundingClientRect(), bilan = { vus: [] };
  win.scrollTo({ top: Math.max(0, y0 + q0.top + q0.height / 2 - win.innerHeight / 2), behavior: "instant" });      // l'ordre d'empilement ne se lit qu'à l'écran
  const st = bilan.structure = sondeStructure(Z0), net = NIVEAUX_SEP.find(n => st[n].vus && !st[n].dessous);
  let z = 2, fait = false;
  if (net != null) {
    if (geoVu(s).z !== net) niveau(net);
    const e = trouve(s), Z = hote(), r = e && Z ? sondeSep(e, Z) : null;
    if (r) bilan.vus.push(Object.assign({ z: net }, r));
    if (!r || !r.peints || r.cache < r.peints * 0.9) { z = net; fait = true; }
  } else if (!NIVEAUX_SEP.some(n => st[n].vus)) fait = true;      // aucun contenu sous les yeux dans cette section : le niveau courant des séparateurs
  if (!fait) {
    let choix = null;
    for (const n of NIVEAUX_SEP) {    // plus le niveau baisse, moins le séparateur couvre de contenu, et plus il est caché
      if (geoVu(s).z !== n) niveau(n);
      const e = trouve(s), Z = hote(), r = e && Z ? sondeSep(e, Z) : null;
      if (!r || !r.peints) break;     // rien à sonder (séparateur hors de l'écran, tracé vide)
      const note = r.peints - r.cache - 3 * r.couvre;      // ce qu'on en voit, moins trois fois ce qu'il couvre : couvrir un texte est pire que passer derrière un bloc
      bilan.vus.push(Object.assign({ z: n }, r));
      if (r.cache < r.peints * 0.9 && (!choix || note > choix.note)) choix = { z: n, note };      // caché presque en entier : ce niveau ne sert à rien
      if (!r.couvre) break;
    }
    z = choix ? choix.z : 2;
  }
  if (geoVu(s).z !== z) niveau(z);
  win.scrollTo({ top: y0, behavior: "instant" });
  return bilan;                       // ce qui a été mesuré (pour les essais)
}
Object.keys(SEPARATEURS).forEach(k => { NOUVEAUX["sep:" + k] = () => ajouteSeparateur(k); });
function sectionChoisie() {           // la section de ce qui est choisi (rien si c'est toute la page, ou rien du tout)
  let e = sel && trouve(sel);
  if (e && e.tagName === "MEP-A") { const a = ajout(); e = a ? trouve(geo().ancre || a.dans) : null; }
  const z = e && e !== doc.body ? sectionDe(e) : null;
  return z && z !== doc.body ? z : null;
}
function autreBordSep(a, it) {        // le même séparateur, sur l'autre bord de sa section (a : l'ajout, it : ses réglages)
  const bas = a.data.bord !== "b";
  if (bas) a.data.bord = "b"; else delete a.data.bord;
  chaqueGeo(it, g => { delete g.y; if (bas) { g.accy = "b"; g.pied = 1; } else { delete g.accy; delete g.pied; } });
}
function couleurVoisine(S, bas) {     // la couleur de fond de la section d'avant (ou d'après) : celle qu'un séparateur prolonge d'habitude
  const pleine = x => { const c = enHex(win.getComputedStyle(x).backgroundColor); return /^#\w{6}$/.test(c) || (/^#\w{8}$/.test(c) && !/00$/.test(c)) ? c : ""; };
  let x = S;
  do { x = bas ? x.nextElementSibling : x.previousElementSibling; } while (x && (bruit(x) || x.tagName === "MEP-A" || win.getComputedStyle(x).display === "none"));
  return (x && pleine(x)) || pleine(doc.body) || pleine(doc.documentElement);
}

/* ---------- la hauteur d'une bande d'image ---------- */
function bandeDe(e) {                 // la section dont cet élément est l'image ou la vidéo de fond
  if (!e || e.tagName === "MEP-A" || !mediaDeFond(e)) return null;
  const S = sectionDe(e);
  return S && S !== doc.body && S !== e ? S : null;
}
function poseHauteurBande(S, H) {     // dans l'unité du gabarit quand la section note ainsi sa hauteur (--sh : elle garde son échelle), sinon en pixels
  const s = selecteur(S), g = geoDe(s, true);
  if (H == null || isNaN(H)) { delete g.h; delete g.minh; if (g.vars) { delete g.vars["--sh"]; if (!plein(g.vars)) delete g.vars; } return; }      // case vidée : la hauteur d'origine
  H = Math.max(40, Math.round(H));
  if (estSection(s)) { g.h = H; delete g.hv; return; }
  const cs = win.getComputedStyle(S), u = uniteGabarit(S), sh = parseFloat(cs.getPropertyValue("--sh"));
  if (u > 0 && sh > 0 && g.h == null && ((g.vars && g.vars["--sh"] != null) || Math.abs(parseFloat(cs.height) - sh * u) < 1.5)) (g.vars = g.vars || {})["--sh"] = +(H / u).toFixed(1);
  else g.h = H;
  if (g.minh != null || parseFloat(cs.minHeight) > H) g.minh = H;      // le gabarit lui donne une hauteur minimale : elle cède
}
/* ---------- un fond et le défilement de la page (le CSS : declFondDefile, dans moteur.js) ---------- */
function porteurFond(e) {             // la boîte qui porte une image ou une vidéo de fond : celle que le gabarit fixe à l'écran ou étale derrière le contenu, sinon l'image elle-même
  const S = sectionDe(e); let p = null;
  for (let x = e; x && x !== S && x !== doc.body; x = x.parentElement) {
    const it = P.el[selecteur(x)];
    if (it && it.c && it.c.defil) return x;      // déjà réglée ici
    const pos = win.getComputedStyle(x).position;
    if (pos === "fixed") return x;
    if (!p && (pos === "absolute" || (x !== e && estFond(x)))) p = x;
  }
  return p || e;
}
function modeFond(e) {                // ce que fait ce fond quand la page défile : { t, f, de } (de : ce que fait le gabarit)
  const x = porteurFond(e), it = P.el[selecteur(x)], d = it && it.c && it.c.defil;
  if (d) return Object.assign({}, d);
  const de = win.getComputedStyle(x).position === "fixed" ? "fixe" : "suit";
  return { t: de, de };
}
function regleFond(e, plus) {         // plus : ce qui change, { t } le mode, { f } la force, { v } le sens, { ef } les effets, { tel } le téléphone aussi
  const x = porteurFond(e), s = selecteur(x), m = Object.assign(modeFond(e), plus), it = itemDe(s, true), avant = it.c.defil || {}, ks = effetsFond(m);
  if (!m.t) m.t = m.de;
  if (m.t === m.de && !ks.length) { delete it.c.defil; if (vide(it)) delete P.el[s]; return; }      // comme dans le gabarit : plus rien à noter
  const autour = x.parentElement, cs = autour ? win.getComputedStyle(autour) : null, d = { t: m.t, de: m.de }, bouge = BOUGE_FOND[m.t], change = m.t !== m.de;
  if (bouge) d.f = Math.max(5, Math.min(60, Math.round(+m.f || 20)));
  if (m.t === "cote") d.v = SENS_FOND[m.v] ? m.v : "d";
  if (change && m.t !== "fixe" && (avant.rel || (cs && cs.position === "static"))) d.rel = 1;      // la boîte autour devient le repère du fond
  if (((change && m.t === "fixe") || bouge || (m.t === "suit" && ks.some(k => /^(zoom|tourne|flou)$/.test(k)))) && (avant.clip || (cs && cs.clipPath === "none" && (m.t === "fixe" || cs.overflowY === "visible")))) d.clip = 1;      // et le découpe : un fond fixé à l'écran ne se voit que dans sa bande, un fond qui bouge ou grossit dépasse d'elle
  if (ks.length) { d.ef = {}; ks.forEach(k => { d.ef[k] = m.ef[k]; }); }
  if (m.tel === false) d.tel = false;
  it.c.defil = d;
}
function lisEffetFond(m, k) {         // « ef_zoom_t » : le modèle de l'effet ; « ef_zoom_a » : une de ses valeurs, vide si c'est celle du modèle
  const [, n, q] = k.split("_"), x = m.ef && m.ef[n]; return x ? x[q] : undefined;
}
function ecritEffetFond(e, k, v) {
  const [, n, q] = k.split("_"), E = EFFETS_FOND[n], ef = copie(modeFond(e).ef || {}), rien = v == null || v === "";
  if (q === "t") { if (E[7][v]) ef[n] = { t: v }; else delete ef[n]; }      // un autre modèle : il arrive avec ses valeurs à lui
  else if (!ef[n]) return;
  else if (rien || isNaN(v)) delete ef[n][q];
  else ef[n][q] = q === "z" ? Math.max(5, Math.min(50, +v)) : Math.max(E[3], Math.min(E[4], +v));
  regleFond(e, { ef });
}
function voirFond() {                 // « Voir » : la bande traverse l'écran en 3 s, sans quitter le mode « Éditer »
  const e = trouve(sel); if (!e) return;
  const x = porteurFond(e), tour = x.__mepVoirN = (x.__mepVoirN || 0) + 1, debut = performance.now(), w = x.offsetWidth, h = x.offsetHeight, rend = () => { x.style.removeProperty("--mw-p"); x.style.removeProperty("--mw-r"); };
  if (w && h) x.style.setProperty("--mw-r", Math.max(w / h, h / w).toFixed(2));
  const pas = t => {
    if (x.__mepVoirN !== tour || mode !== "edit") return;      // un autre « Voir », ou le mode « Naviguer » : c'est lui qui règle la traversée
    if (!x.isConnected || trouve(sel) !== e || t - debut >= 3400) return rend();
    x.style.setProperty("--mw-p", Math.max(0, Math.min(1, (t - debut) / 3000)).toFixed(4));
    requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}
function voirFondFixe() {             // « Voir » pour une image de fond qui reste en place : la page défile sous nos yeux puis revient, même si elle est trop courte pour défiler
  const e = trouve(sel); if (!e) return;
  if (voirFondFixe.fin) voirFondFixe.fin();
  const w = win, R = doc.documentElement, r = e.getBoundingClientRect(), y0 = w.scrollY, haut = r.top + y0, avant = R.style.minHeight, debut = performance.now(), pour = sel;
  const de = Math.max(0, Math.min(y0, haut)), a = haut + r.height * 0.8, va = y => w.scrollTo({ left: w.scrollX, top: y, behavior: "instant" });
  R.style.minHeight = Math.ceil(a + w.innerHeight) + "px";
  let fini = false;
  const fin = voirFondFixe.fin = () => { if (fini) return; fini = true; voirFondFixe.fin = null; va(y0); R.style.minHeight = avant; };
  const pas = t => {
    if (fini) return;
    const p = (t - debut) / 3600;
    if (p >= 1 || mode !== "edit" || win !== w || sel !== pour) return fin();
    va(de + (a - de) * (0.5 - 0.5 * Math.cos(2 * Math.PI * Math.max(0, p))));      // aller, puis retour
    requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
}
function tireBande(ev, e) {           // la poignée du bas d'une bande d'image
  const S = bandeDe(e); if (!S) return;
  const h0 = S.offsetHeight, kz = zoom * zoomDe(S);
  geste(ev, (dx, dy, m) => {
    poseHauteurBande(S, h0 + dy / kz);
    rendu(); champs();
    const p = sourisScene(m); bulle = { x: p.x, y: p.y, t: Math.round(S.offsetHeight) + " px de haut" };
  });
}

/* ---------- le volet de droite ---------- */
function rangSeps() {                 // en tête du volet d'une section : ses séparateurs à choisir d'un clic, et de quoi en poser un
  if (!sepsVus) return "";
  return `<div class="fil seps" title="Les séparateurs de forme de cette section : un clic pour en choisir un et le régler ; ＋ pour en poser un nouveau"><span>Séparateurs</span>${sepsVus.map((x, i) => `<button data-sepv="${i}">◣ ${x.bas ? "en bas" : "en haut"}</button>`).join("")}`
    + `<button data-act="sepPlus" data-v="h" title="Poser un séparateur en haut de cette section">＋ en haut</button><button data-act="sepPlus" data-v="b" title="Poser un séparateur en bas de cette section">＋ en bas</button></div>`;
}
const couleurSep = () => { const a = ajout(), v = a ? a.data.couleur : lireSep("couleur"); return /^#[0-9a-f]{6}$/i.test(v || "") || /^var\(/.test(v || "") ? v : ""; };      // la couleur du séparateur choisi : le premier bout de son dégradé
const fondDe = a => (P.el[a ? cleAjout(a) : sel] || {}).c || {};      // un séparateur laisse passer la souris : rien n'y change au survol
function marqueSeps() {               // un séparateur du site qui a un dégradé, une image ou des textures : ils vont à ses couches, pas à sa boîte, qui couvre toute la section (compile, moteur.js)
  for (const s in P.el) { const c = P.el[s].c; if (!c || !(c.dv || aFondSep(c))) continue; const e = trouve(s); if (!aFondSep(c) || (e && !estGroupeSep(e))) delete c.dv; else if (e) c.dv = 1; }
}
function groupeSepAjout(a) {          // un séparateur ajouté : tous ses réglages
  const d = a.data, k = SEPARATEURS[d.forme] ? d.forme : "angle", F = SEPARATEURS[k], seul = !!F[3], L = Math.round(d.couches || 1);
  const compte = { escalier: "Marches", nuages: "Nuages", montagnes: "Sommets", main: "Ondulations", dechire: "Dents" }[k];
  const hasard = /^(nuages|montagnes|main|dechire)$/.test(k) || d.amp > 0;
  return groupe("separateur", "Séparateur", `${rang("Bord", `<div class="segs">${[["h", "⤒ Haut", "Collé en haut de sa section"], ["b", "⤓ Bas", "Collé en bas de sa section"]].map(o => `<button data-act="sepBord" data-v="${o[0]}" class="${(d.bord === "b") === (o[0] === "b") ? "on" : ""}" title="${o[2]}">${o[1]}</button>`).join("")}</div>`)}
    ${choix("Forme", "a.forme", Object.keys(SEPARATEURS).map(x => [x, SEPARATEURS[x][0]]), true)}
    ${num("Hauteur", "g.h", { min: 4, max: 600, u: "px", aide: "Se règle aussi avec les poignées du séparateur, sur la page" })}
    ${choix("Sur un autre écran", "g.hp", [["", "Garde sa hauteur"], ["r", "Rétrécit sur un écran plus étroit"], ["t", "Garde sa pente (suit la largeur)"]])}
    ${(fondDe(a).deg || {}).c1 ? "" : `${couleur("Couleur", "a.couleur")}
    <div class="outils">${bouton("sepPipette", "Couleur de la section voisine", ' title="Prend la couleur de fond de la section d\'à côté : le séparateur la prolonge"')}</div>`}
    ${enSurvol ? "" : blocDegrade(fondDe(a), "Il remplace la couleur, dans toutes les couches ; elle revient si on le retire.")}
    ${num("Opacité", "c.op", { min: 0, max: 1, pas: 0.05 })}
    <div class="rang"><label>Retourner</label><div class="duo"><label><input type="checkbox" data-k="a.miroir"> ↔ miroir</label><label><input type="checkbox" data-k="a.inverse"> ↕ inversé</label></div></div>
    ${seul ? (compte ? num(compte, "a.n", { min: k === "montagnes" ? 1 : 2, max: 24, ph: F[2] }) : "") : num("Répétitions", "a.n", { min: 1, max: 60, ph: F[2] }) + num("Décalage ↔", "a.dx", { min: 0, max: 100, u: "%", ph: 0, aide: "Fait glisser le motif le long du bord" })}
    ${/^(pointe|courbe|fleche)$/.test(k) ? num("Sommet", "a.pos", { min: 0, max: 100, u: "%", ph: 50, aide: "Où se trouve la pointe, de gauche à droite" }) : ""}
    ${k === "fleche" ? num("Largeur de la flèche", "a.large", { min: 1, max: 100, u: "%", ph: 12 }) : ""}
    ${num("Tremblé", "a.amp", { min: 0, max: 100, ph: 0, re: 1, aide: "Le tracé tremble, comme dessiné à la main" })}
    ${hasard ? `<div class="outils">${bouton("sepGraine", "Autre tracé au hasard")}</div>` : ""}
    ${sous("Couches")}${num("Nombre", "a.couches", { min: 1, max: 8, ph: 1, re: 1, aide: "Plusieurs couches de plus en plus légères : un bord fondu" })}
    ${L > 1 ? num("Écart", "a.ecart", { min: 0, max: 45, u: "%", ph: 12, aide: "De combien chaque couche dépasse de la suivante, en part de la hauteur" }) + num("Glissement ↔", "a.decal", { min: -50, max: 50, u: "%", ph: 0, aide: "Chaque couche glisse un peu plus que la précédente" })
      + coche("a.para", "Couches parallèles (sinon en éventail)") + coche("a.leger", "Toutes les couches aussi légères") : ""}
    ${sous("Dans la page")}${num("Niveau", "g.z", { ph: "auto", aide: "Plus le nombre est grand, plus le séparateur passe devant. Négatif : derrière tout le contenu de sa section, devant son fond. Case vide : l'appli choisit le niveau qui laisse le contenu de la section devant le séparateur" })}
    <div class="outils">${bouton("sepAutre", "Le même sur l'autre bord")}</div>
    <p class="petit">Le séparateur tient au bord de sa section, d'un bord à l'autre de la page, et se glisse sous son contenu. Ombre, flou, animation : dans les autres rubriques.</p>`, true);
}
function groupeSepSite(e, ou) {       // un séparateur du site (toutes ses couches) ou une de ses couches
  const n = couchesDe(e).length, tout = estGroupeSep(e);
  return groupe("sepsite", tout ? "Séparateur" : "Couche de séparateur", `${segs("Coin", "s.coin", [["hg", "◤", "En haut, le plein à gauche"], ["hd", "◥", "En haut, le plein à droite"], ["bg", "◣", "En bas, le plein à gauche"], ["bd", "◢", "En bas, le plein à droite"]], true)}
    ${num("Hauteur", "s.h", { min: 4, max: 900, u: "px", aide: "Se règle aussi en tirant la poignée du séparateur, sur la page" })}
    ${n > 1 ? num("Écart des couches", "s.ecart", { min: 0, max: 200, u: "px", aide: "De combien chaque couche dépasse de la suivante" }) : ""}
    ${(fondDe(null).deg || {}).c1 ? "" : couleur("Couleur", "s.couleur")}
    ${enSurvol ? "" : blocDegrade(fondDe(null), "Il remplace la couleur" + (tout && n > 1 ? ", dans toutes les couches." : "."))}
    ${num("Opacité", "s.op", { min: 0, max: 1, pas: 0.05 })}
    <div class="outils">${bouton("sepLibere", "Changer de forme…", ' title="Le remplace par un séparateur libre, d\'abord pareil, dont la forme se choisit : vagues, pointe, nuages, déchiré…"')}${bouton("sepOrigine", "↺ D'origine", ' title="Oublier les réglages de ce séparateur"')}</div>
    <p class="petit">${tout && n > 1 ? `Ce séparateur est fait de ${n} couches de plus en plus légères : elles se règlent ensemble ici, ou une à une depuis les calques.` : tout ? "Un séparateur du site : un biais posé dans un coin de sa section." : "Une des couches d'un séparateur du site."} Sa hauteur se règle à part pour ${ou === "ordinateur" ? "le téléphone" : "l'ordinateur"}.</p>`, true);
}
const FAITS_SEP = {
  fondVoir: voirFond, fondFixeVoir: voirFondFixe,
  fondSansEffet: () => { const e = trouve(sel); if (!e) return; regleFond(e, { ef: null }); rendu(); valide(); peint(); },
  sepPlus: ev => { const e = trouve(sel); if (e) ajouteSeparateur("angle", { bord: ev.currentTarget.dataset.v, hote: sectionDe(e) }); },
  sepBord: ev => { const a = ajout(); if (!a || (a.data.bord === "b") === (ev.currentTarget.dataset.v === "b")) return; autreBordSep(a, item(true)); rendu(); regleNiveauSep(sel); valide(); peint(); },      // autre bord, autre voisinage : le niveau se choisit de nouveau
  sepGraine: () => { const a = ajout(); if (!a) return; a.data.graine = 1 + Math.floor(Math.random() * 9999); rendu(); valide(); },
  sepPipette: () => {
    const a = ajout(); if (!a) return;
    const S = trouve(geo().ancre || a.dans), c = S && couleurVoisine(S, a.data.bord === "b");
    if (!c) { dit("La section voisine n'a pas de couleur de fond à prendre."); return; }
    a.data.couleur = c; rendu(); valide(); champs(); dit("Couleur prise à la section voisine : " + c);
  },
  sepAutre: () => dupliquer(),          // un séparateur dupliqué arrive sur l'autre bord (voir pose)
  sepOrigine: () => { const e = trouve(sel); if (!e) return; piecesDe(e).concat([e]).forEach(x => { delete P.el[selecteur(x)]; }); rendu(); valide(); peint(); },
  sepLibere: () => {                    // le séparateur du site laisse la place à son pareil, ajouté : sa forme se choisit alors librement
    const e = trouve(sel), f = e && ficheSepSite(e); if (!f) return;
    const id = nouvelId(), s = `mep-a[data-id="${id}"]`, vieux = itemDe(sel, true);
    f.a.id = id; P.aj.push(f.a); P.el[s] = f.it;
    chaqueGeo(vieux, g => { g.hide = true; });
    suitPartage(s);
    sel = s; sels = [s]; rubVoulue = "contenu"; rendu(); valide(); peint();
    dit("Séparateur libéré : sa forme se choisit à droite. Celui du site est masqué ; l'œil, dans les calques, le fait revenir.", 8000);
  },
};
function brancheSep() {               // les boutons « Séparateurs » en tête du volet d'une section
  panneau.querySelectorAll("[data-sepv]").forEach(b => b.onclick = () => { const x = sepsVus && sepsVus[+b.dataset.sepv]; if (x && x.e.isConnected) { choisit(x.e, false, true); montre(x.e); } });
}
