/* Origami Atelier : des réglages au CSS et au HTML posés sur le site.
   Tout ce qui est écrit ici finit dans mise-en-page.json (« out ») : rester compatible avec ce qui est déjà enregistré. */
"use strict";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const copie = o => JSON.parse(JSON.stringify(o || {}));
const COTES = ["haut", "droite", "bas", "gauche"];
const estAjout = s => /^mep-a/.test(s);
const cleAjout = a => `mep-a[data-id="${a.id}"]`;
const estSection = s => /^mep-s\[/.test(s || "");      // une section ajoutée dans l'éditeur
const cleSection = x => `mep-s[data-id="${x.id}"]`;
// une valeur compte-t-elle comme un réglage ? (vide, faux, objet sans rien dedans : non)
const plein = v => v != null && v !== "" && v !== false && (typeof v !== "object" || (Array.isArray(v) ? v.some(x => plein(x)) : Object.keys(v).some(k => plein(v[k]))));

/* ---------- géométrie des bords tordus ---------- */
function alea(g) { let a = (g >>> 0) || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function decalages(b) {               // [[t de 0 à 1, retrait en px], …] le long d'un côté
  if (!b || !b.type || b.type === "droit") return null;
  const inc = b.inc || 0, amp = b.amp == null ? 30 : b.amp, n = Math.max(1, b.n || 6), base = t => inc > 0 ? inc * t : -inc * (1 - t), r = [];
  if (b.type === "penche") return [[0, base(0)], [1, base(1)]];
  if (b.type === "vague") for (let i = 0; i <= 40; i++) { const t = i / 40; r.push([t, base(t) + amp * (0.5 - 0.5 * Math.cos(2 * Math.PI * n * t))]); }
  if (b.type === "zigzag") for (let i = 0; i <= 2 * n; i++) { const t = i / (2 * n); r.push([t, base(t) + (i % 2 ? amp : 0)]); }
  if (b.type === "main") { const h = alea(b.graine || 7); for (let i = 0; i <= n; i++) { const t = i === 0 ? 0 : i === n ? 1 : (i + (h() - 0.5) * 0.7) / n; r.push([t, base(t) + amp * h()]); } }
  if (b.type === "libre") {           // les points se placent à la main : pas de pente en plus
    const pts = (b.pts || []).slice().sort((p, q) => p[0] - q[0]);
    if (!pts.length || pts[0][0] > 0) pts.unshift([0, pts.length ? pts[0][1] : 0]);
    if (pts[pts.length - 1][0] < 1) pts.push([1, pts[pts.length - 1][1]]);
    pts.forEach(p => r.push([p[0], p[1]]));
  }
  return r.map(p => [p[0], Math.max(0, p[1])]);
}
function decoupe(bords) {             // le clip-path d'un élément d'après ses quatre bords
  if (!bords) return "";
  const o = {}; let rien = true;
  COTES.forEach(c => { o[c] = decalages(bords[c]); if (o[c]) rien = false; else o[c] = [[0, 0], [1, 0]]; });
  if (rien) return "";
  const f = v => +v.toFixed(1), pc = t => f(t * 100) + "%", fin = v => v ? `calc(100% - ${f(v)}px)` : "100%", deb = v => f(v) + "px";
  const bout = (a, i) => a[i ? a.length - 1 : 0][1], dedans = a => a.filter(p => p[0] > 0 && p[0] < 1), pts = [];
  pts.push(`${deb(bout(o.gauche, 0))} ${deb(bout(o.haut, 0))}`);
  dedans(o.haut).forEach(p => pts.push(`${pc(p[0])} ${deb(p[1])}`));
  pts.push(`${fin(bout(o.droite, 0))} ${deb(bout(o.haut, 1))}`);
  dedans(o.droite).forEach(p => pts.push(`${fin(p[1])} ${pc(p[0])}`));
  pts.push(`${fin(bout(o.droite, 1))} ${fin(bout(o.bas, 1))}`);
  dedans(o.bas).reverse().forEach(p => pts.push(`${pc(p[0])} ${fin(p[1])}`));
  pts.push(`${deb(bout(o.gauche, 1))} ${fin(bout(o.bas, 0))}`);
  dedans(o.gauche).reverse().forEach(p => pts.push(`${deb(p[1])} ${pc(p[0])}`));
  return `polygon(${pts.join(",")})`;
}
function traceLigne(d) {              // le dessin d'une ligne tordue (repère 0 à 100)
  let pts = (d.pts || []).map(p => p.slice());
  if (d.tremble > 0 && pts.length > 1) {
    const h = alea(d.graine || 3), r = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], k = 5;
      for (let j = 1; j < k; j++) r.push([a[0] + (b[0] - a[0]) * j / k + (h() - 0.5) * d.tremble * 0.3, a[1] + (b[1] - a[1]) * j / k + (h() - 0.5) * d.tremble * 2]);
      r.push(b);
    }
    pts = r;
  }
  const f = v => +v.toFixed(2);
  if (!pts.length) return "";
  let s = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    if (d.courbe) {
      const p0 = pts[i - 2] || pts[i - 1], p1 = pts[i - 1], p2 = pts[i], p3 = pts[i + 1] || p2;
      s += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
    } else s += `L${f(pts[i][0])} ${f(pts[i][1])}`;
  }
  return s;
}
/* Les formes de découpe toutes faites (en plus des bords tordus). */
const etoile = (n, creux) => { const p = []; for (let i = 0; i < 2 * n; i++) { const a = Math.PI * i / n - Math.PI / 2, r = i % 2 ? creux : 50; p.push(`${+(50 + r * Math.cos(a)).toFixed(1)}% ${+(50 + r * Math.sin(a)).toFixed(1)}%`); } return `polygon(${p.join(",")})`; };
const FORMES = {
  ellipse: ["Ovale", "ellipse(50% 50% at 50% 50%)"],
  triangle: ["Triangle", "polygon(50% 0,100% 100%,0 100%)"],
  triangleBas: ["Triangle vers le bas", "polygon(0 0,100% 0,50% 100%)"],
  triangleDroit: ["Triangle rectangle", "polygon(0 0,100% 100%,0 100%)"],
  losange: ["Losange", "polygon(50% 0,100% 50%,50% 100%,0 50%)"],
  pentagone: ["Pentagone", "polygon(50% 0,100% 38%,81% 100%,19% 100%,0 38%)"],
  hexagone: ["Hexagone", "polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)"],
  octogone: ["Octogone", "polygon(30% 0,70% 0,100% 30%,100% 70%,70% 100%,30% 100%,0 70%,0 30%)"],
  etoile: ["Étoile", etoile(5, 20)],
  etoile4: ["Étoile à 4 branches", etoile(4, 17)],
  soleil: ["Soleil", etoile(12, 36)],
  eclat: ["Éclat", etoile(16, 41)],
  croix: ["Croix", "polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)"],
  fleche: ["Flèche à droite", "polygon(0 25%,60% 25%,60% 0,100% 50%,60% 100%,60% 75%,0 75%)"],
  flecheGauche: ["Flèche à gauche", "polygon(100% 25%,40% 25%,40% 0,0 50%,40% 100%,40% 75%,100% 75%)"],
  chevron: ["Chevron", "polygon(0 0,75% 0,100% 50%,75% 100%,0 100%,25% 50%)"],
  parallelogramme: ["Parallélogramme", "polygon(18% 0,100% 0,82% 100%,0 100%)"],
  trapeze: ["Trapèze", "polygon(18% 0,82% 0,100% 100%,0 100%)"],
  bulle: ["Bulle", "polygon(0 0,100% 0,100% 76%,42% 76%,22% 100%,26% 76%,0 76%)"],
  drapeau: ["Fanion", "polygon(0 0,100% 0,100% 100%,50% 78%,0 100%)"],
  dechire: ["Papier déchiré", "polygon(0 4%,9% 0,21% 5%,33% 1%,47% 6%,58% 2%,71% 6%,84% 1%,100% 5%,98% 30%,100% 55%,97% 78%,100% 96%,87% 100%,74% 95%,61% 100%,49% 94%,36% 99%,22% 95%,10% 100%,0 95%,3% 70%,0 48%,2% 24%)"],
};

/* ---------- des réglages au CSS ---------- */
const I = "!important;";
function echelles(g) { const s = g.sc == null ? 1 : g.sc; return [s * (g.mh ? -1 : 1), s * (g.mv ? -1 : 1)]; }
const etire = g => g.acc === "e" && g.w != null && g.wl != null && !FIXES[g.fixe];      // un ajout étiré d'un bord à l'autre de sa section : g.w vaut pour une section large de g.wl
function declGeo(g, it) {             // ce qui dépend de l'appareil : place, taille, marges, découpe
  if (!g) return "";
  if (g.hide) return "display:none!important;";
  let r = "";
  const [sx, sy] = echelles(g);
  const bouge = g.x || g.y || g.rot || sx !== 1 || sy !== 1 || g.w != null || g.h != null || g.incx || g.incy;
  if (bouge && it.ib) r += "display:inline-block" + I;
  const place = placeAnim(g);          // animations.js : tient compte d'un objet épinglé au milieu de l'écran
  if (place) r += `translate:${place}` + I;
  if (g.rot) r += `rotate:${g.rot}deg` + I;
  if (sx !== 1 || sy !== 1) r += (sx === sy ? `scale:${sx}` : `scale:${sx} ${sy}`) + I;
  if (g.incx || g.incy) r += `transform:skew(${g.incx || 0}deg,${g.incy || 0}deg)` + I;
  if (etire(g)) r += `width:calc(var(--mw-l,100vw) ${g.wl > g.w ? "-" : "+"} ${Math.abs(g.wl - g.w)}px)!important;max-width:none` + I;      // étiré : il garde ses marges quand sa section change de largeur (applique.js donne cette largeur, --mw-l)
  else if (g.w != null) r += `width:${g.w}px!important;max-width:none` + I;
  if (g.h != null) r += `height:${g.h}px!important;max-height:none` + I;
  if (g.hv != null) r += `height:auto!important;min-height:calc(${g.hv}vh / var(--mep-z,1))!important;min-height:calc(${g.hv}svh / var(--mep-z,1))` + I;      // une section haute comme l'écran (ou une part de l'écran) ; --mep-z : sa réduction sur tablette (voir mep.py)
  if (g.minh != null) r += `min-height:${g.minh}px` + I;
  if (g.z != null) r += `z-index:${g.z}` + I + (it.zp && !FIXES[g.fixe] ? "position:relative" + I : "");
  r += declFixe(g);
  if (g.fs != null) r += `font-size:${g.fs}px` + I;
  if (g.lh != null) r += `line-height:${g.lh}` + I;
  if (g.al) r += `text-align:${g.al}` + I;
  [["mt", "margin-top"], ["mb", "margin-bottom"], ["ml", "margin-left"], ["mr", "margin-right"]].forEach(([k, p]) => { if (g[k] != null) r += `${p}:${g[k]}px` + I; });
  if (g.pad != null) r += `padding:${g.pad}px` + I;
  [["pt", "padding-top"], ["pr", "padding-right"], ["pb", "padding-bottom"], ["pl", "padding-left"]].forEach(([k, p]) => { if (g[k] != null) r += `${p}:${g[k]}px` + I; });
  const cp = g.forme && FORMES[g.forme] ? FORMES[g.forme][1] : decoupe(g.bords);
  if (cp) r += `-webkit-clip-path:${cp}!important;clip-path:${cp}` + I;
  return r;
}
function degrade(d) {
  const arrets = (d.c3 ? [[d.c1, d.p1 == null ? 0 : d.p1], [d.c2, d.p2 == null ? 50 : d.p2], [d.c3, d.p3 == null ? 100 : d.p3]] : [[d.c1, d.p1 == null ? 0 : d.p1], [d.c2, d.p2 == null ? 100 : d.p2]]).map(x => `${x[0]} ${x[1]}%`).join(",");
  if (d.t === "rad") return `radial-gradient(circle at ${d.x == null ? 50 : d.x}% ${d.y == null ? 50 : d.y}%,${arrets})`;
  if (d.t === "con") return `conic-gradient(from ${d.a || 0}deg at ${d.x == null ? 50 : d.x}% ${d.y == null ? 50 : d.y}%,${arrets})`;
  return `linear-gradient(${d.a == null ? 180 : d.a}deg,${arrets})`;
}
const ombre = (o, px) => `${o.x || 0}px ${o.y || 0}px ${o.f || 0}px${px ? "" : ` ${o.e || 0}px`} ${o.c || "#00000080"}`;
const aOmbre = o => o && (o.x || o.y || o.f || o.e);
function declFond(c) {
  const im = [], ta = [], po = [], re = [], at = [];
  const couche = (i, t, p, r, a) => { im.push(i); ta.push(t); po.push(p); re.push(r); at.push(a); };
  if (c.bgi) {
    if (c.voile) couche(`linear-gradient(${c.voile},${c.voile})`, "auto", "0 0", "repeat", "scroll");
    const t = c.bgs === "taille" ? `${c.bgsv == null ? 100 : c.bgsv}% auto` : c.bgs || "cover";
    couche(`url("${String(c.bgi).replace(/["\\\n]/g, "")}")`, t, `${c.bgx == null ? 50 : c.bgx}% ${c.bgy == null ? 50 : c.bgy}%`, c.bgr || "no-repeat", c.bga || "scroll");
  }
  if (c.deg && c.deg.c1 && c.deg.c2) couche(degrade(c.deg), "auto", "0 0", "no-repeat", "scroll");
  let r = "";
  if (!im.length) { if (c.bg) r += `background:${c.bg}` + I; }
  else r += (c.bg ? `background-color:${c.bg}` + I : "") + `background-image:${im.join(",")}!important;background-size:${ta.join(",")}!important;background-position:${po.join(",")}!important;background-repeat:${re.join(",")}!important;background-attachment:${at.join(",")}` + I;
  if (c.bgtexte && (im.length || c.bg)) r += "-webkit-background-clip:text!important;background-clip:text!important;-webkit-text-fill-color:transparent" + I;
  return r;
}
function listeFiltres(c) {
  const f = c.fil || {}, r = [];
  [["lum", "brightness", "%", 100], ["con", "contrast", "%", 100], ["sat", "saturate", "%", 100], ["gris", "grayscale", "%", 0], ["sep", "sepia", "%", 0], ["inv", "invert", "%", 0], ["teinte", "hue-rotate", "deg", 0], ["flou", "blur", "px", 0]]
    .forEach(([k, n, u, d]) => { if (f[k] != null && f[k] !== d) r.push(`${n}(${f[k]}${u})`); });
  if (c.omb && c.omb.forme && aOmbre(c.omb)) r.push(`drop-shadow(${ombre(c.omb, true)})`);
  return r;
}
function declFiltre(c) {
  const r = listeFiltres(c);
  return r.length ? `-webkit-filter:${r.join(" ")}!important;filter:${r.join(" ")}` + I : "";
}
const declStyle = id => [["font-family", "f"], ["font-size", "s"], ["font-weight", "g"], ["font-style", "i"], ["text-transform", "m"], ["letter-spacing", "e"], ["line-height", "l"], ["color", "c"]].map(x => `${x[0]}:var(--mep-${id}-${x[1]})` + I).join("");
function declCommun(c) {              // l'allure, la même sur tous les appareils
  if (!c) return "";
  let r = "";
  if (/^t\d+$/.test(c.st || "")) r += declStyle(c.st);      // un style de texte du thème du site (theme.js) : des variables que chaque page reçoit ; un réglage fait à la main, écrit plus loin, passe devant
  if (c.color) r += `color:${c.color}` + I;
  r += declFond(c);
  if (c.font) r += `font-family:${c.font}` + I;
  if (c.gras) r += `font-weight:${c.gras}` + I;
  if (c.ital) r += `font-style:${c.ital}` + I;
  if (c.deco) r += `text-decoration:${c.deco}` + I;
  if (c.maj) r += `text-transform:${c.maj}` + I;
  if (c.align) r += `text-align:${c.align}` + I;
  if (c.ls != null) r += `letter-spacing:${c.ls}px` + I;
  if (c.ws != null) r += `word-spacing:${c.ws}px` + I;
  if (c.retrait != null) r += `text-indent:${c.retrait}px` + I;
  if (c.blanc) r += `white-space:${c.blanc}` + I;
  if (c.cols) r += `column-count:${c.cols}` + I + (c.colg != null ? `column-gap:${c.colg}px` + I : "");
  if (c.ombt && (c.ombt.x || c.ombt.y || c.ombt.f)) r += `text-shadow:${ombre(c.ombt, true)}` + I;
  if (c.contour && c.contour.e) r += `-webkit-text-stroke:${c.contour.e}px ${c.contour.c || "currentColor"}!important;paint-order:stroke fill` + I;
  if (c.op != null && c.op !== 1) r += `opacity:${c.op}` + I;
  if (c.rond) r += "border-radius:50%" + I;
  else if (c.rayons && c.rayons.some(v => v != null)) r += `border-radius:${[0, 1, 2, 3].map(i => (c.rayons[i] == null ? c.rayon || 0 : c.rayons[i]) + "px").join(" ")}` + I;
  else if (c.rayon != null) r += `border-radius:${c.rayon}px` + I;
  if (c.bd && c.bd.e) {
    const b = c.bd, v = `${b.e}px ${b.s || "solid"} ${b.c || "currentColor"}`, k = [["h", "top"], ["d", "right"], ["b", "bottom"], ["g", "left"]];
    r += k.every(x => b[x[0]] !== false) ? `border:${v}` + I : k.map(x => `border-${x[1]}:${b[x[0]] === false ? "0 none" : v}` + I).join("");
  }
  if (aOmbre(c.omb) && !c.omb.forme) r += `box-shadow:${c.omb.int ? "inset " : ""}${ombre(c.omb)}` + I;
  r += declFiltre(c);
  if (c.bflou) r += `-webkit-backdrop-filter:blur(${c.bflou}px)!important;backdrop-filter:blur(${c.bflou}px)` + I;
  if (c.mel) r += `mix-blend-mode:${c.mel}` + I;
  if (c.dep) r += `overflow:${c.dep}` + I;
  if (c.curseur) r += `cursor:${c.curseur}` + I;
  if (c.sv && plein(c.sv)) r += `transition:all ${c.sv.duree == null ? 200 : c.sv.duree}ms ${c.sv.courbe || "ease"}` + I;
  if (c.css) r += String(c.css).replace(/[{}<>]/g, "").trim().replace(/;?$/, ";");
  return r;
}
function declSurvol(v) {              // l'allure quand la souris passe dessus
  let r = "";
  if (v.color) r += `color:${v.color}` + I;
  if (v.bg) r += `background:${v.bg}` + I;
  if (v.bdc) r += `border-color:${v.bdc}` + I;
  if (v.op != null) r += `opacity:${v.op}` + I;
  if (v.deco) r += `text-decoration:${v.deco}` + I;
  if (aOmbre(v.omb)) r += `box-shadow:${ombre(v.omb)}` + I;
  if (v.lum != null && v.lum !== 100) r += `-webkit-filter:brightness(${v.lum}%)!important;filter:brightness(${v.lum}%)` + I;
  return r;
}
function declSurvolGeo(g, v) {        // déplacement, taille, rotation au survol : s'ajoutent à la place de l'appareil
  if (!(v.dx || v.dy || v.rot || (v.sc != null && v.sc !== 1))) return "";
  const [sx, sy] = echelles(g || {}), k = v.sc == null ? 1 : v.sc; g = g || {};
  return `translate:${(g.x || 0) + (v.dx || 0)}px ${(g.y || 0) + (v.dy || 0)}px!important;rotate:${(g.rot || 0) + (v.rot || 0)}deg!important;scale:${+(sx * k).toFixed(4)} ${+(sy * k).toFixed(4)}` + I;
}
function declImage(c) {
  if (!c) return "";
  let r = "";
  if (c.fit) r += `object-fit:${c.fit}` + I;
  if (c.posx != null || c.posy != null) r += `object-position:${c.posx == null ? 50 : c.posx}% ${c.posy == null ? 50 : c.posy}%` + I;
  return r;
}

/* ---------- les ajouts ---------- */
function htmlAjout(a, it) {          // it : les réglages de place de l'ajout (certains éléments s'en servent pour choisir la bonne taille de photo)
  const d = a.data || {}, lien = d.cible ? ' target="_blank" rel="noopener"' : "";
  if (ELEMENTS[a.type]) return ELEMENTS[a.type].html(d, a, it || {});      // les éléments tout faits : voir elements.js
  if (a.type === "texte") return `<div>${d.html || ""}</div>`;
  if (a.type === "bouton") return `<a href="${esc(d.href || "#")}"${lien}>${d.html || ""}</a>`;
  if (a.type === "image") {
    if (d.clic === "agrandir") { const s = tailles(d.src); return `<img class="mepw-zoom" src="${esc(d.src || "")}" alt="${esc(d.alt || "")}"${s ? ` data-grand="${esc(s.base)}-${s.t[s.t.length - 1]}.webp"` : ""}${d.legende ? ` data-leg="${esc(d.legende)}"` : ""}>`; }
    const i = `<img src="${esc(d.src || "")}" alt="${esc(d.alt || "")}">`; return d.href ? `<a href="${esc(d.href)}"${lien} style="display:block;width:100%;height:100%">${i}</a>` : i;
  }
  if (a.type === "ligne") {
    const c = esc(d.couleur || "#9781ff"), bout = d.bouts === "rond" || !d.bouts ? "round" : d.bouts;
    return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${traceLigne(d)}" fill="none" ${/^#[0-9a-f]{3,8}$/i.test(c) ? `stroke="${c}"` : `style="stroke:${c}"`} stroke-width="${d.ep || 4}"${d.tirets ? ` stroke-dasharray="${d.tirets * 1} ${d.tirets * (d.vides == null ? 1.4 : d.vides)}"` : ""} vector-effect="non-scaling-stroke" stroke-linecap="${bout}" stroke-linejoin="${bout === "round" ? "round" : "miter"}"/></svg>`;
  }
  return "<div></div>";
}
/* Un ajout posé dans une section ajoutée : sa place se dit en CSS (son point d'accroche en pourcentage de la section), sans script.
   C'est ce qui permet à mep.py d'écrire une page créée de zéro toute faite dans son fichier. */
function declAccroche(g) {
  g = g || {};
  if (FIXES[g.fixe]) return "";
  const h = g.acc === "c" ? "50%" : g.acc === "d" ? "100%" : "0", v = g.accy === "m" ? "50%" : g.accy === "b" ? "100%" : "0";
  const au = (k, p) => `${k}:${p}` + I + (p === "50%" ? `${k}:round(50%,1px)` + I : "");      // sur un pixel entier quand le navigateur sait arrondir
  return au("left", h) + au("top", v) + (etire(g) ? `width:calc(100% ${g.wl > g.w ? "-" : "+"} ${Math.abs(g.wl - g.w)}px)` + I : "");
}
/* ---------- les fenêtres surgissantes ---------- */
/* Une fenêtre surgissante est une section ajoutée (sec[].fen) dont la boîte <mep-s> vit dans un voile <mep-f> posé sur l'écran
   (applique.js : mepFenetre) ; elle se garnit d'objets comme une section. Ses réglages sont ceux d'une zone (taille, fond, bords…),
   plus, par appareil : fp (le bord ou le coin de l'écran où elle se range : hg, hc… bd comme un objet épinglé ; rien : le centre),
   lp (toute la largeur), x et y (décalage) ; et, dans c.fen : ouv (ce qui l'ouvre : rien = un lien seulement, arrivee, defile, sortie,
   repos), delai, pct, freq (rien = une fois par session, toujours, jour, semaine, une, ferme), croix, xc, xf, xt, xp (la croix : faux pour
   s'en passer, sa couleur, sa pastille, sa taille, sa place), dehors et echap (faux : un clic à côté, la touche Échap ne la ferment pas),
   auto (elle se ferme seule, en secondes), fond et flou (le voile), libre (pas de voile : la page reste utilisable), marge (au bord de
   l'écran), anim et dur (son apparition). Un lien vers #mep-fen-<id> l'ouvre, un lien vers #mep-ferme la ferme (vivant.js). */
const FEN_VOILE = "#0b0a10b8", FEN_L = { d: 560, m: 340 }, FEN_ANIMS = { zoom: 1, haut: 1, bas: 1, gauche: 1, droite: 1 };
const FEN_ECRAN = { d: 1280, m: 390 };      // l'écran pour lequel une fenêtre est dessinée dans l'éditeur : le plus étroit des ordinateurs, le téléphone
/* Le voile est posé au bout du corps de la page : ses règles de place sont « !important », pour qu'aucune règle du site
   (« body > * », par exemple) ne le déplace ni ne le montre. */
const CSS_FENETRE = "mep-f{position:fixed!important;left:0!important;top:0!important;right:0!important;bottom:0!important;z-index:2147483550!important;box-sizing:border-box!important;width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;min-width:0!important;min-height:0!important;margin:0!important;border:0!important;transform:none!important;float:none!important;overflow:auto!important;overscroll-behavior:contain;opacity:1;visibility:visible}"
  + "mep-f:not([data-ouvert]){display:none!important}mep-f[data-ouvert]{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:stretch!important;justify-content:flex-start!important}"
  + "mep-f>mep-s{flex:none!important;margin:auto;overflow:visible;float:none!important}mep-f>mep-s:focus{outline:none}"
  + "mep-f[data-libre]{pointer-events:none;z-index:2147483540!important}mep-f[data-libre]>mep-s{pointer-events:auto}"      // sans voile : sous les fenêtres qui prennent la main
  + "mep-f .mepf-x{all:unset;box-sizing:border-box;position:absolute;z-index:50;top:8px;right:8px;width:36px;height:36px;display:flex;align-items:center;justify-content:center;border-radius:50%;font:400 26px/1 system-ui,-apple-system,sans-serif;color:#fff;cursor:pointer;-webkit-tap-highlight-color:transparent}"
  + "mep-f .mepf-x:hover{opacity:.7}mep-f .mepf-x:focus-visible{outline:2px solid currentColor;outline-offset:2px}"
  + "@keyframes mepf-voile{from{opacity:0}}@keyframes mepf-part{to{opacity:0}}@keyframes mepf-zoom{from{transform:scale(.86)}}"
  + "@keyframes mepf-haut{from{transform:translateY(-60px)}}@keyframes mepf-bas{from{transform:translateY(60px)}}@keyframes mepf-gauche{from{transform:translateX(-80px)}}@keyframes mepf-droite{from{transform:translateX(80px)}}"
  + "@media (prefers-reduced-motion:no-preference){mep-f[data-ferme]{animation:mepf-part .18s ease forwards!important;pointer-events:none}}";
const propreCss = v => String(v).replace(/[{}<>;\\]/g, "");
const margeFen = it => { const f = ((it || {}).c || {}).fen || {}; return Math.max(0, f.marge == null ? 16 : +f.marge || 0); };      // ce qu'une fenêtre laisse libre au bord de l'écran
/* Sa largeur : jamais plus que cet écran, marges comprises. Dans l'éditeur, une fenêtre n'est donc jamais réduite (voir ajusteFen) :
   ses mesures y restent celles qu'on règle, et le cadre de sélection, qui ne connaît pas « zoom », reste juste. */
const largeFen = (g, q, marge) => Math.max(40, Math.min((g || {}).w == null ? FEN_L[q] : +g.w || FEN_L[q], FEN_ECRAN[q] - 2 * marge));
function declFenGeo(g, q, marge) {    // la boîte d'une fenêtre dans l'écran, par appareil : le bord ou le coin où elle se range, et sa largeur
  g = g || {};
  const p = FIXES[g.fp] || "mc", m = libre => libre ? "auto" : "0";
  let r = `margin:${m(p[0] !== "h")} ${m(p[1] !== "d")} ${m(p[0] !== "b")} ${m(p[1] !== "g")}` + I;
  if (g.lp) r += "width:100%!important;max-width:none" + I;
  else r += `width:${largeFen(g, q, marge)}px` + I;      // écrite après la largeur réglée (declGeo) : c'est elle qui compte
  return r;
}
function ajusteFen(b, g, q, marge) {  // sur un écran plus étroit qu'elle (une tablette, un petit téléphone), une fenêtre est réduite pour y tenir, par paliers (zoom et --mep-z, comme une section ajoutée sur tablette) ; sinon elle garde sa taille
  g = g || {};
  if (g.lp) return "";                 // toute la largeur : elle suit la réduction des sections ajoutées (mep.py, _reduit)
  const w = largeFen(g, q, marge), W = w + 2 * marge, z = v => Math.max(0.2, Math.floor((v - 2 * marge) / w * 10000) / 10000);
  const regle = (de, a, v) => `@media ${de ? `(min-width:${de}px) and ` : ""}(max-width:${+a.toFixed(2)}px){${b}{zoom:${v};--mep-z:${v}}}`;
  let r = "";
  if (q === "d") {
    r += regle(761, 1279.98, 1);
    for (let v = 760; v < 1280 && v < W; v += 40) r += regle(Math.max(v, 761), Math.min(v + 40, W) - 0.02, z(Math.max(v, 761)));
  } else {
    r += regle(0, 359.98, 1);
    for (let v = 280; v <= 740 && v < W; v += 20) r += regle(v > 280 ? v : 0, Math.min(v + 20, W) - 0.02, z(v));
  }
  return r;
}
function cssFenetre(x, it) {          // le voile d'une fenêtre, sa croix, son apparition, sa réduction sur les petits écrans
  const f = (it.c || {}).fen || {}, k = `mep-f[data-id="${x.id}"]`, b = k + ">mep-s", marge = margeFen(it);
  let r = `${k}{padding:${marge}px!important;` + (f.libre ? "background:none!important;" : `background:${propreCss(f.fond || FEN_VOILE)}!important;` + (f.flou > 0 ? `-webkit-backdrop-filter:blur(${+f.flou}px);backdrop-filter:blur(${+f.flou}px);` : "")) + "}";
  if (f.croix !== false) {
    const t = Math.max(16, +f.xt || 36);
    let d = (f.xt ? `width:${t}px;height:${t}px;font-size:${Math.round(t * 0.72)}px;` : "") + (f.xc ? `color:${propreCss(f.xc)};` : "") + (f.xf ? `background:${propreCss(f.xf)};` : "");
    if (f.xp === "g") d += "right:auto;left:8px;";
    else if (f.xp === "coin") d += `top:${-Math.round(t / 2)}px;right:${-Math.round(t / 2)}px;`;      // à cheval sur le coin
    else if (f.xp === "dehors") d += `top:${-(t + 6)}px;right:0;`;      // au-dessus de la fenêtre
    if (d) r += `${k} .mepf-x{${d}}`;
  }
  const dur = f.dur == null ? 300 : Math.max(0, +f.dur || 0);
  if (f.anim !== "aucune" && dur) r += `@media (prefers-reduced-motion:no-preference){${k}[data-ouvert]{animation:mepf-voile ${dur}ms ease both}` + (FEN_ANIMS[f.anim] ? `${k}[data-ouvert]>mep-s{animation:mepf-${f.anim} ${dur}ms cubic-bezier(.2,.8,.2,1) both}` : "") + "}";
  return r + ajusteFen(b, it.d, "d", marge) + ajusteFen(b, it.m, "m", marge);
}
function donneesFen(it) {             // ce que le script de la page doit savoir d'une fenêtre (vivant.js) ; tout le reste est dans la feuille de style
  const f = (it.c || {}).fen || {}, o = { n: it.alias || "Fenêtre" }, ouv = { arrivee: "a", defile: "d", sortie: "s", repos: "r" }[f.ouv];
  if (ouv) {
    o.o = ouv;
    if (ouv === "a" && f.delai > 0) o.t = +f.delai;
    if (ouv === "r") o.t = f.delai > 0 ? +f.delai : 20;
    if (ouv === "d") o.p = f.pct == null ? 50 : Math.max(0, Math.min(100, +f.pct || 0));
    const fr = { toujours: "t", jour: "j", semaine: "s", une: "u", ferme: "f" }[f.freq];
    if (fr) o.f = fr;
  }
  if (f.croix === false) o.x = 0;
  if (f.dehors === false) o.v = 0;
  if (f.echap === false) o.e = 0;
  if (f.auto > 0) o.a = +f.auto;
  if (f.libre) o.l = 1;
  return o;
}
function compile(el, aj, ord, sec) {
  let commun = "", grand = "", petit = "", animC = "", animG = "", animP = "";
  const out = { textes: {}, attrs: {} }, anim = [], fort = "html:not(#_):not(#_) ";
  const attr = (s, k, v) => { (out.attrs[s] = out.attrs[s] || {})[k] = v; };
  out.ajouts = aj.map(a => {
    const it = el[cleAjout(a)] || {}, o = { id: a.id, dans: a.dans, type: a.type, html: htmlAjout(a, it) };
    if (a.libre) { o.libre = 1; o.ancre = { d: (it.d && it.d.ancre) || a.dans, m: (it.m && it.m.ancre) || a.dans }; }
    const acc = q => { const g = it[q] || {}; return FIXES[g.fixe] ? "gh" : (g.acc === "e" ? (etire(g) ? "e" : "g") : g.acc || "g") + (g.accy || "h"); };      // le point d'accroche de l'objet dans sa section (voir mepCale)
    if (acc("d") !== "gh" || acc("m") !== "gh") o.acc = { d: acc("d"), m: acc("m") };
    return o;
  });
  const hotes = {}; aj.forEach(a => { if (!a.libre && estSection(a.dans)) hotes[cleAjout(a)] = 1; });      // les ajouts tenus par une section ajoutée
  const fens = {}; (sec || []).forEach(x => { if (x.fen) fens[cleSection(x)] = x; });      // les fenêtres surgissantes
  for (const s in el) {
    const it = el[s], c = it.c || {}, img = declImage(c), sv = c.sv && plein(c.sv) ? c.sv : null, hors = `html:not(.mep-edit) ${s}:hover`;
    let a = declCommun(c) + (estAjout(s) ? "" : img), g = declGeo(it.d, it), p = declGeo(it.m, it);
    if (hotes[s]) { if (!(it.d || {}).hide) g += declAccroche(it.d); if (!(it.m || {}).hide) p += declAccroche(it.m); }
    if (fens[s]) { const mf = margeFen(it); g += declFenGeo(it.d, "d", mf); p += declFenGeo(it.m, "m", mf); }
    if (estSection(s) && c.colle) a += "position:sticky!important;top:0!important;z-index:40" + I;      // un en-tête qui reste en haut de l'écran (le « Niveau » choisi passe devant ce 40)
    if (animeObjet(it) && !fens[s]) {   // apparition, boucle, défilement, objet épinglé qui attend (animations.js) ; une fenêtre surgissante a sa propre apparition
      const A = animCompile(s, it);
      g += A.grand.decl; p += A.petit.decl; animC += A.commun; animG += A.grand.anim; animP += A.petit.anim;
      if (A.donnee) anim.push(A.donnee);
      if (aEntree(c.an) || aBoucle(c.an)) {      // ce qu'une animation fait bouger ne peut pas rester « !important »
        let libre;
        [a, libre] = separeAnim(a); if (libre) commun += `${fort}${s}{${libre}}`;
        [g, libre] = separeAnim(g); if (libre) grand += `${fort}${s}{${libre}}`;
        [p, libre] = separeAnim(p); if (libre) petit += `${fort}${s}{${libre}}`;
      }
    }
    if (a) commun += `${s}{${a}}`;
    if (img && estAjout(s)) commun += `${s} img{${img}}`;
    if (g) grand += `${s}{${g}}`;
    if (p) petit += `${s}{${p}}`;
    if (sv) {
      const v = declSurvol(sv), vg = declSurvolGeo(it.d, sv), vp = declSurvolGeo(it.m, sv);
      if (v) commun += `${hors}{${v}}`;
      if (vg) grand += `${hors}{${vg}}`;
      if (vp) petit += `${hors}{${vp}}`;
    }
    if (estAjout(s)) continue;
    if (c.html != null) out.textes[s] = c.html;
    if (c.src) attr(s, "src", c.src);
    if (c.href != null) attr(s, "href", c.href);
    if (c.alt != null) attr(s, "alt", c.alt);
    if (c.bulle != null) attr(s, "title", c.bulle);
    if (c.cible) { attr(s, "target", "_blank"); attr(s, "rel", "noopener"); }
  }
  if (sec && sec.length) out.sections = sec.map(x => { const o = { id: x.id, dans: x.dans }; if (x.place) o.place = x.place; if (x.fen) o.fen = donneesFen(el[cleSection(x)] || {}); return o; });      // les sections ajoutées (voir mepSections dans applique.js)
  if (ord && Object.keys(ord).length) out.ordre = ord;      // l'ordre des sections changé à la main (voir mepOrdonne dans applique.js)
  const cssF = Object.keys(fens).map(s => cssFenetre(fens[s], el[s] || {})).join("");
  out.css = (cssF ? CSS_FENETRE + cssF : "") + cssElements(aj) + commun + (grand ? `@media (min-width:761px){${grand}}` : "") + (petit ? `@media (max-width:760px){${petit}}` : "");
  if (anim.length) out.anim = anim;
  if (anim.length || animC || animG || animP) out.css += CSS_ANIM + `@media (prefers-reduced-motion:no-preference){${animC}@media (min-width:761px){${animG}}@media (max-width:760px){${animP}}}`;
  return out;
}
