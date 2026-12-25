/* Origami Atelier : édition visuelle de la mise en page du site.
   Les réglages vivent dans mise-en-page.json (voir mep.py) ; rien d'autre du site n'est touché. */
"use strict";
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const copie = o => JSON.parse(JSON.stringify(o || {}));
const frame = $("#frame"), cadre = $("#cadre"), calque = $("#calque"), panneau = $("#panneau"), bouclier = $("#bouclier"), dlg = $("#dlg"), scene = $("#scene");
const BROUILLON = "mep-brouillon", JETON = "mep-jeton";
const COULEURS = ["#000000", "#ffffff", "#9781ff", "#ed11ff", "#041354", "#ffe0d9", "#d8436f", "#e9a91e", "#1f7a6d", "#3257a8", "#e0662b", "#7b4fa0"];
const NOMS = { H1: "Titre", H2: "Titre", H3: "Titre", H4: "Titre", P: "Texte", IMG: "Image", A: "Lien", BUTTON: "Bouton", SECTION: "Section", HEADER: "En-tête", FOOTER: "Pied de page",
  NAV: "Menu", UL: "Liste", OL: "Liste", LI: "Ligne", VIDEO: "Vidéo", FIGURE: "Cadre d'image", SPAN: "Morceau", DIV: "Zone", MAIN: "Page", svg: "Dessin", FORM: "Formulaire", BODY: "Toute la page" };
const TYPES = { texte: "Texte ajouté", bouton: "Bouton ajouté", image: "Image ajoutée", forme: "Bande ajoutée", ligne: "Ligne tordue" };
const COTES = ["haut", "droite", "bas", "gauche"];
const SECTIONS = /^(SECTION|HEADER|FOOTER|MAIN|ARTICLE)$/;
const estAjout = s => /^mep-a/.test(s);
const cleAjout = a => `mep-a[data-id="${a.id}"]`;

let site, store = { pages: {} }, sales = new Set();
let version, page, appareil = "d", mode = "edit", zoom = 1;
let P = { el: {}, aj: [] };          // réglages de la page ouverte (ceux de « toutes les pages » portent partout:true)
let sel = null, cote = "haut", doc = null, win = null, enTexte = null, survol = null, depart = null;
let pile = [], avenir = [], dernier = "", signature = "", compteur = 0;
let jeton = localStorage.getItem(JETON) || "";
const imports = {};                   // photos importées, visibles tout de suite avant la mise en ligne
const ouvreDlg = () => { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", ""); };
const fermeDlg = () => { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); };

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

/* ---------- des réglages au CSS ---------- */
function declGeo(g, it) {
  if (!g) return "";
  if (g.hide) return "display:none!important;";
  let r = "";
  const bouge = g.x || g.y || g.rot || (g.sc != null && g.sc !== 1) || g.w != null || g.h != null;
  if (bouge && it.ib) r += "display:inline-block!important;";
  if (g.x || g.y) r += `translate:${g.x || 0}px ${g.y || 0}px!important;`;
  if (g.rot) r += `rotate:${g.rot}deg!important;`;
  if (g.sc != null && g.sc !== 1) r += `scale:${g.sc}!important;`;
  if (g.w != null) r += `width:${g.w}px!important;max-width:none!important;`;
  if (g.h != null) r += `height:${g.h}px!important;max-height:none!important;`;
  if (g.z != null) r += `z-index:${g.z}!important;` + (it.zp ? "position:relative!important;" : "");
  if (g.fs != null) r += `font-size:${g.fs}px!important;`;
  if (g.lh != null) r += `line-height:${g.lh}!important;`;
  if (g.mt != null) r += `margin-top:${g.mt}px!important;`;
  if (g.pad != null) r += `padding:${g.pad}px!important;`;
  const cp = decoupe(g.bords);
  if (cp) r += `-webkit-clip-path:${cp}!important;clip-path:${cp}!important;`;
  return r;
}
function declCommun(c) {
  if (!c) return "";
  let r = "";
  if (c.color) r += `color:${c.color}!important;`;
  if (c.bg) r += `background:${c.bg}!important;`;
  if (c.font) r += `font-family:${c.font}!important;`;
  if (c.gras) r += `font-weight:${c.gras}!important;`;
  if (c.align) r += `text-align:${c.align}!important;`;
  if (c.op != null && c.op !== 1) r += `opacity:${c.op}!important;`;
  if (c.rayon != null) r += `border-radius:${c.rayon}px!important;`;
  return r;
}
function declImage(c) {
  if (!c) return "";
  let r = "";
  if (c.fit) r += `object-fit:${c.fit}!important;`;
  if (c.posx != null || c.posy != null) r += `object-position:${c.posx == null ? 50 : c.posx}% ${c.posy == null ? 50 : c.posy}%!important;`;
  return r;
}
function htmlAjout(a) {
  const d = a.data || {};
  if (a.type === "texte") return `<div>${d.html || ""}</div>`;
  if (a.type === "bouton") return `<a href="${esc(d.href || "#")}">${d.html || ""}</a>`;
  if (a.type === "image") return `<img src="${esc(d.src || "")}" alt="${esc(d.alt || "")}">`;
  if (a.type === "ligne") return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${traceLigne(d)}" fill="none" stroke="${esc(d.couleur || "#9781ff")}" stroke-width="${d.ep || 4}"${d.tirets ? ` stroke-dasharray="${d.tirets * 1} ${d.tirets * 1.4}"` : ""} vector-effect="non-scaling-stroke" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return "<div></div>";
}
function compile(el, aj) {
  let commun = "", grand = "", petit = "";
  const out = { textes: {}, attrs: {} };
  out.ajouts = aj.map(a => {
    const o = { id: a.id, dans: a.dans, type: a.type, html: htmlAjout(a) }, it = el[cleAjout(a)] || {};
    if (a.libre) { o.libre = 1; o.ancre = { d: (it.d && it.d.ancre) || a.dans, m: (it.m && it.m.ancre) || a.dans }; }
    return o;
  });
  for (const s in el) {
    const it = el[s], c = it.c || {}, img = declImage(c);
    const a = declCommun(c) + (estAjout(s) ? "" : img), g = declGeo(it.d, it), p = declGeo(it.m, it);
    if (a) commun += `${s}{${a}}`;
    if (img && estAjout(s)) commun += `${s} img{${img}}`;
    if (g) grand += `${s}{${g}}`;
    if (p) petit += `${s}{${p}}`;
    if (estAjout(s)) continue;
    if (c.html != null) out.textes[s] = c.html;
    if (c.src) (out.attrs[s] = out.attrs[s] || {}).src = c.src;
    if (c.href != null) (out.attrs[s] = out.attrs[s] || {}).href = c.href;
  }
  out.css = commun + (grand ? `@media (min-width:761px){${grand}}` : "") + (petit ? `@media (max-width:760px){${petit}}` : "");
  return out;
}

/* ---------- la page ouverte ---------- */
const cle = () => `${version}/${page}`, clePartout = () => `${version}/*`;
function ouvre() {
  const a = store.pages[cle()] || {}, b = store.pages[clePartout()] || {};
  P = { el: {}, aj: [] };
  for (const s in b.el || {}) P.el[s] = Object.assign(copie(b.el[s]), { partout: true });
  for (const s in a.el || {}) P.el[s] = copie(a.el[s]);
  (b.aj || []).forEach(x => P.aj.push(Object.assign(copie(x), { partout: true })));
  (a.aj || []).forEach(x => P.aj.push(copie(x)));
  sel = null; doc = null; pile = []; avenir = []; dernier = JSON.stringify(P);
  frame.src = `../${version}/${page}?edition=1`;
}
function vide(it) {
  const v = o => !o || !Object.keys(o).some(k => k === "ancre" ? false : k === "bords" ? decoupe(o.bords) || COTES.some(c => o.bords[c] && o.bords[c].type === "libre") : o[k] != null && o[k] !== "" && o[k] !== false);
  return v(it.d) && v(it.m) && v(it.c);
}
function range() {                    // de la page ouverte vers le fichier (et le brouillon)
  const moi = { el: {}, aj: [] }, tous = { el: {}, aj: [] };
  for (const s in P.el) {
    const it = P.el[s];
    if (!estAjout(s) && vide(it)) continue;
    const c = copie(it); delete c.partout;
    (it.partout ? tous : moi).el[s] = c;
  }
  P.aj.forEach(a => { const c = copie(a); delete c.partout; (a.partout ? tous : moi).aj.push(c); });
  [[cle(), moi], [clePartout(), tous]].forEach(([k, v]) => {
    const avant = JSON.stringify(store.pages[k] || null);
    if (Object.keys(v.el).length || v.aj.length) { v.out = compile(v.el, v.aj); store.pages[k] = v; } else delete store.pages[k];
    if (JSON.stringify(store.pages[k] || null) !== avant) sales.add(k);
  });
  const b = {}; sales.forEach(k => b[k] = store.pages[k] || null);
  try { sales.size ? localStorage.setItem(BROUILLON, JSON.stringify(b)) : localStorage.removeItem(BROUILLON); } catch (e) {}
  etat();
}
function etat(msg) {
  $("#etat").textContent = msg || (sales.size ? "Modifications pas encore enregistrées" : "Tout est enregistré");
  $("#enregistrer").classList.toggle("fort", sales.size > 0);
  $("#annuler").disabled = !pile.length; $("#retablir").disabled = !avenir.length;
}
function rendu() {                    // repose toute la mise en page sur la page affichée
  if (!doc) return;
  const out = compile(P.el, P.aj);
  $("#mep-css", doc).textContent = site.css + out.css;
  doc.querySelectorAll("*").forEach(e => {   // ce qui n'est plus réglé reprend son texte, son image, son lien d'origine
    if (e.__mepOrig !== undefined && e !== enTexte && !(e.__mepSel in out.textes)) { e.innerHTML = e.__mepOrig; delete e.__mepOrig; }
    if (e.__mepAttrs) { const v = out.attrs[e.__mepSel] || {}; for (const a in e.__mepAttrs) if (!(a in v)) { e.__mepAttrs[a] == null ? e.removeAttribute(a) : e.setAttribute(a, e.__mepAttrs[a]); delete e.__mepAttrs[a]; } }
  });
  for (const s in out.textes) { const e = trouve(s); if (e) e.__mepSel = s; }
  for (const s in out.attrs) { const e = trouve(s); if (e) e.__mepSel = s; }
  mepApplique(doc, out, enTexte);
  doc.querySelectorAll("img").forEach(i => { const n = (i.getAttribute("src") || "").split("/").pop(); if (imports[n] && i.src !== imports[n]) i.src = imports[n]; });
}
function valide() {                   // une modification est finie : on la garde pour « Annuler » et on range
  const j = JSON.stringify(P);
  if (j === dernier) return;
  pile.push(dernier); if (pile.length > 80) pile.shift();
  avenir = []; dernier = j; range();
}
function recule(de, vers) {
  if (!de.length) return;
  finTexte();
  vers.push(dernier); dernier = de.pop(); P = JSON.parse(dernier);
  if (sel && !P.el[sel] && estAjout(sel)) sel = null;
  rendu(); range(); peint();
}

/* ---------- repérer les éléments ---------- */
function trouve(s) { try { return s && doc ? doc.querySelector(s) : null; } catch (e) { return null; } }
function selecteur(el) {
  if (el.tagName === "MEP-A") return `mep-a[data-id="${el.getAttribute("data-id")}"]`;
  const parts = [];
  while (el && el !== doc.body && el.nodeType === 1) {
    const tag = el.tagName.toLowerCase();
    if (el.id && doc.querySelectorAll("#" + CSS.escape(el.id)).length === 1) { parts.unshift("#" + CSS.escape(el.id)); return parts.join(">"); }
    const c = el.classList && el.classList[0];
    if (c && !/^(is-|on$|in$|vu$|visible|active|open|mep-)/.test(c)) { const s = tag + "." + CSS.escape(c); if (doc.querySelectorAll(s).length === 1) { parts.unshift(s); return parts.join(">"); } }
    let i = 1, f = el; while ((f = f.previousElementSibling)) if (f.tagName === el.tagName) i++;
    parts.unshift(`${tag}:nth-of-type(${i})`);
    el = el.parentElement;
  }
  parts.unshift("body");
  return parts.join(">");
}
function nomDe(el) {
  if (el.tagName === "MEP-A") return TYPES[el.getAttribute("data-type")] || "Ajout";
  let n = NOMS[el.tagName] || el.tagName.toLowerCase();
  if (el.tagName === "A" && /btn|bouton|button|cta/i.test(el.className)) n = "Bouton";
  return n;
}
function etiquette(el) {              // un nom lisible, gardé avec les réglages (pour les retrouver si la page change)
  const t = (el.tagName === "IMG" ? el.getAttribute("alt") || "" : el.textContent || "").replace(/\s+/g, " ").trim();
  return nomDe(el) + (t ? " · " + (t.length > 36 ? t.slice(0, 36) + "…" : t) : "");
}
function drapeaux(it, e) {            // ce qu'il faut savoir de l'élément pour que les réglages prennent
  const cs = e ? win.getComputedStyle(e) : null;
  delete it.ib; delete it.zp;
  if (cs && cs.display === "inline") it.ib = 1;
  if (cs && cs.position === "static") it.zp = 1;
  if (e) it.nom = etiquette(e);
}
function item(creer) {
  if (!sel) return null;
  if (!P.el[sel] && creer) { P.el[sel] = { d: {}, m: {}, c: {} }; drapeaux(P.el[sel], trouve(sel)); }
  const it = P.el[sel];
  if (it) { it.d = it.d || {}; it.m = it.m || {}; it.c = it.c || {}; }
  return it;
}
const ajout = () => sel && estAjout(sel) ? P.aj.find(a => sel === cleAjout(a)) : null;
const geo = creer => { const it = item(creer); return it ? it[appareil] : {}; };
function choisit(el) {
  finTexte();
  sel = el && el !== doc.documentElement ? selecteur(el) : null;
  cote = "haut";
  peint();
}

/* ---------- la scène : cadre, zoom, calque de sélection ---------- */
function taille() {
  const W = scene.clientWidth, H = scene.clientHeight;
  const large = appareil === "m" ? 390 : Math.max(W, 1200);
  zoom = appareil === "m" ? 1 : Math.min(1, W / large);
  cadre.style.width = large + "px"; cadre.style.height = H / zoom + "px";
  cadre.style.transform = `scale(${zoom})`; cadre.style.left = appareil === "m" ? Math.max(0, (W - 390) / 2) + "px" : "0";
}
function angleDe(v) {
  const m = /(-?[\d.]+(?:e-?\d+)?)(deg|rad|turn|grad)\s*$/.exec(v || "");
  if (!m) return 0;
  const n = parseFloat(m[1]);
  return m[2] === "deg" ? n * Math.PI / 180 : m[2] === "rad" ? n : m[2] === "turn" ? n * 2 * Math.PI : n * Math.PI / 200;
}
function repere(el) {                 // centre, taille, angle et échelle d'un élément, dans la scène
  const r = el.getBoundingClientRect(), f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect();
  const cs = win.getComputedStyle(el), m = cs.transform && cs.transform !== "none" ? new DOMMatrix(cs.transform) : null;
  const ang = (m ? Math.atan2(m.b, m.a) : 0) + angleDe(cs.rotate), ech = (m ? Math.hypot(m.a, m.b) : 1) * (parseFloat(cs.scale) || 1);
  let w = el.offsetWidth, h = el.offsetHeight;
  if (!w && !h) { w = r.width / ech; h = r.height / ech; }
  return { cx: f.left - s.left + (r.left + r.width / 2) * zoom, cy: f.top - s.top + (r.top + r.height / 2) * zoom, w, h, ang, ech, rien: !r.width && !r.height };
}
function boite(p, classe, nom) {
  const b = document.createElement("div"), k = p.ech * zoom;
  b.className = "boite " + classe;
  b.style.cssText = `left:${p.cx - p.w * k / 2}px;top:${p.cy - p.h * k / 2}px;width:${p.w * k}px;height:${p.h * k}px;transform:rotate(${p.ang}rad)`;
  if (nom) b.innerHTML = `<span class="nom">${esc(nom)}</span>`;
  calque.appendChild(b);
  return b;
}
function calqueAJour() {              // redessine le cadre de sélection quand quelque chose a bougé
  if (!doc || mode !== "edit") { if (signature) { calque.textContent = ""; signature = ""; } return; }
  const e = sel && trouve(sel), a = ajout(), g = geo();
  const ps = survol && survol !== e && survol.isConnected ? repere(survol) : null, p = e ? repere(e) : null;
  const bd = e && g.bords && g.bords[cote] && g.bords[cote].type === "libre" ? g.bords[cote] : null;
  const sig = JSON.stringify([ps, p, sel, cote, appareil, zoom, !!enTexte, a && a.type === "ligne" ? a.data.pts : 0, bd ? bd.pts : 0]);
  if (sig === signature) return;
  signature = sig; calque.textContent = "";
  if (ps && !ps.rien) boite(ps, "survol");
  if (!p || p.rien) return;
  const b = boite(p, "", nomDe(e)), k = p.ech * zoom;
  if (enTexte) return;
  [["e", tire("w")], ["s", tire("h")], ["se", tire("wh")], ["rot", tourne]].forEach(([c, fn]) => {
    const h = document.createElement("i"); h.className = "poignee " + c; h.addEventListener("mousedown", ev => fn(ev, e, p)); b.appendChild(h);
  });
  const pose = (x, y, fn) => { const h = document.createElement("i"); h.className = "point"; h.title = "Glisser. Double-clic : retirer ce point"; h.style.left = x * k + "px"; h.style.top = y * k + "px"; h.addEventListener("mousedown", ev => fn(ev)); b.appendChild(h); };
  if (a && a.type === "ligne") a.data.pts.forEach((pt, i) => pose(pt[0] / 100 * p.w, pt[1] / 100 * p.h, ev => glissePoint(ev, p,
    (lx, ly) => { pt[0] = +(lx / p.w * 100).toFixed(1); pt[1] = +(ly / p.h * 100).toFixed(1); }, () => { if (a.data.pts.length > 2) a.data.pts.splice(i, 1); })));
  if (bd) (bd.pts || []).forEach((pt, i) => {
    const [x, y] = { haut: [pt[0] * p.w, pt[1]], bas: [pt[0] * p.w, p.h - pt[1]], gauche: [pt[1], pt[0] * p.h], droite: [p.w - pt[1], pt[0] * p.h] }[cote];
    pose(x, y, ev => glissePoint(ev, p, (lx, ly) => {
      const t = cote === "haut" || cote === "bas" ? lx / p.w : ly / p.h, o = { haut: ly, bas: p.h - ly, gauche: lx, droite: p.w - lx }[cote];
      pt[0] = +Math.min(1, Math.max(0, t)).toFixed(3); pt[1] = Math.round(Math.max(0, o));
    }, () => { bd.pts.splice(i, 1); }));
  });
}
(function boucle() { try { calqueAJour(); } catch (e) {} requestAnimationFrame(boucle); })();

/* ---------- gestes ---------- */
function geste(ev, bouge, fin) {      // suit la souris jusqu'au relâchement, où qu'elle aille
  ev.preventDefault(); ev.stopPropagation();
  bouclier.hidden = false; bouclier.style.cursor = getComputedStyle(ev.target).cursor;
  const x0 = ev.clientX, y0 = ev.clientY;
  const mv = e => bouge(e.clientX - x0, e.clientY - y0, e), up = () => {
    bouclier.hidden = true; window.removeEventListener("mousemove", mv, true); window.removeEventListener("mouseup", up, true);
    if (fin) fin(); valide(); peint();
  };
  window.addEventListener("mousemove", mv, true); window.addEventListener("mouseup", up, true);
}
const tire = quoi => (ev, el, p) => {
  const g = geo(true), a = ajout(), w0 = p.w, h0 = p.h, c = Math.cos(-p.ang), s = Math.sin(-p.ang), k = p.ech * zoom, ratio = h0 / (w0 || 1);
  geste(ev, (dx, dy) => {
    const lx = (dx * c - dy * s) / k, ly = (dx * s + dy * c) / k;
    if (quoi !== "h") g.w = Math.max(10, Math.round(w0 + lx));
    if (quoi === "h") g.h = Math.max(10, Math.round(h0 + ly));
    if (quoi === "wh" && (g.h != null || (a && a.type !== "texte"))) g.h = Math.max(10, Math.round(g.w * ratio));
    rendu(); champs();
  });
};
function tourne(ev, el, p) {
  const g = geo(true), s = scene.getBoundingClientRect(), r0 = g.rot || 0, a0 = Math.atan2(ev.clientY - s.top - p.cy, ev.clientX - s.left - p.cx);
  geste(ev, (dx, dy, e) => {
    let a = r0 + (Math.atan2(e.clientY - s.top - p.cy, e.clientX - s.left - p.cx) - a0) * 180 / Math.PI;
    if (e.shiftKey) a = Math.round(a / 15) * 15;
    g.rot = +(((a + 540) % 360) - 180).toFixed(1); rendu(); champs();
  });
}
function glissePoint(ev, p, pose, retire) {
  if (ev.detail === 2) { ev.preventDefault(); retire(); rendu(); valide(); peint(); return; }
  const s = scene.getBoundingClientRect(), c = Math.cos(-p.ang), n = Math.sin(-p.ang), k = p.ech * zoom;
  geste(ev, (dx, dy, e) => {
    const x = e.clientX - s.left - p.cx, y = e.clientY - s.top - p.cy;
    pose((x * c - y * n) / k + p.w / 2, (x * n + y * c) / k + p.h / 2); rendu();
  });
}
function reancre() {                  // un ajout libre s'accroche à la section sur laquelle on le lâche
  const a = ajout(), n = sel && trouve(sel);
  if (!a || !a.libre || !n) return;
  const r = n.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (cx < 0 || cy < 0 || cx > win.innerWidth || cy > win.innerHeight) return;
  const dessous = doc.elementsFromPoint(cx, cy).find(e => !e.closest("mep-a") && e.tagName !== "MEP-C" && e !== doc.documentElement);
  const g = geo(true), vieux = trouve(g.ancre || a.dans), cible = dessous ? sectionDe(dessous) : null;
  if (!vieux || !cible || cible === vieux || cible === doc.body) return;
  const o = vieux.getBoundingClientRect(), c = cible.getBoundingClientRect();
  g.x = Math.round((g.x || 0) + o.left + vieux.clientLeft - c.left - cible.clientLeft);
  g.y = Math.round((g.y || 0) + o.top + vieux.clientTop - c.top - cible.clientTop);
  g.ancre = selecteur(cible);
}
function finTexte() {
  if (!enTexte) return;
  const e = enTexte, a = e.closest("mep-a");
  e.removeAttribute("contenteditable"); enTexte = null;
  if (a) { const x = P.aj.find(q => q.id === a.getAttribute("data-id")); if (x) { x.data.html = e.innerHTML; a.__mepHtml = htmlAjout(x); } }
  else {
    const s = selecteur(e); sel = s; const it = item(true);
    if (e.__mepOrig === undefined) e.__mepOrig = e.__mepAvant;
    e.__mepSel = s;
    if (e.innerHTML !== e.__mepOrig) it.c.html = e.innerHTML; else delete it.c.html;
    it.nom = etiquette(e);
  }
  rendu(); valide(); peint();
}
function texte(el) {
  if (el.tagName === "MEP-A") { if (!/texte|bouton/.test(el.getAttribute("data-type"))) return; el = el.firstElementChild; }
  else if (![].some.call(el.childNodes, n => n.nodeType === 3 && n.textContent.trim())) return;
  finTexte();
  enTexte = el; if (el.__mepOrig === undefined) el.__mepAvant = el.innerHTML;
  el.setAttribute("contenteditable", "true"); el.focus();
  el.addEventListener("blur", finTexte, { once: true });
}
function lache() {
  if (!depart) return;
  const d = depart; depart = null;
  if (d.bouge) { reancre(); rendu(); valide(); peint(); } else if (d.t !== d.cible) choisit(d.t);
}
window.addEventListener("mouseup", lache);
function brancheCadre() {
  let d = null;
  try { d = frame.contentDocument; } catch (e) {}
  if (!d || !d.body || !frame.contentWindow.location.host) { doc = null; survol = null; peint(); if (d === null) etat("Cette page ne peut pas s'afficher ici : choisir une page dans la liste."); return; }
  win = frame.contentWindow; survol = null; enTexte = null; depart = null;
  const chemin = win.location.pathname, seg = chemin.split("/").filter(Boolean), pg = chemin.endsWith("/") ? "index.html" : seg.pop(), v = seg.pop();
  if (!/[?&]edition/.test(win.location.search) || v !== version || pg !== page) {   // on a suivi un lien en mode « Naviguer »
    doc = null;
    if (site.versions.some(x => x.nom === v)) { version = v; page = /\.html$/.test(pg) ? pg : "index.html"; listes(); ouvre(); }
    return;
  }
  doc = d;
  const vieux = $("#mep-css", doc); if (vieux) vieux.remove();
  const st = doc.createElement("style"); st.id = "mep-css"; doc.head.appendChild(st);
  const ed = doc.createElement("style");
  ed.textContent = "html.mep-edit iframe,html.mep-edit video{pointer-events:none}html.mep-edit mep-a{pointer-events:auto!important}html.mep-edit *{cursor:default!important}"
    + "html.mep-edit [contenteditable]{outline:2px dashed #ffd84a;outline-offset:3px;cursor:text!important;-webkit-user-select:text;user-select:text}.vbar{display:none!important}";
  doc.head.appendChild(ed);
  doc.documentElement.classList.toggle("mep-edit", mode === "edit");
  rendu();
  doc.addEventListener("mousedown", e => {
    if (mode !== "edit" || e.button) return;
    if (enTexte && enTexte.contains(e.target)) return;
    e.preventDefault(); finTexte();
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();   // valide la case en cours du panneau
    const t = e.target.closest("mep-a") || e.target;
    if (t === doc.documentElement || t === doc.body) { choisit(null); return; }
    const courant = sel && trouve(sel), dedans = courant && courant.contains(t);
    if (!dedans) choisit(t);
    const g = geo(true);
    depart = { x: e.clientX, y: e.clientY, gx: g.x || 0, gy: g.y || 0, g, t, cible: dedans ? courant : t, bouge: false };
  }, true);
  doc.addEventListener("mousemove", e => {
    if (mode !== "edit") return;
    if (!depart) { survol = e.target.closest("mep-a") || e.target; if (survol === doc.body || survol === doc.documentElement) survol = null; return; }
    const dx = e.clientX - depart.x, dy = e.clientY - depart.y;
    if (!depart.bouge && Math.hypot(dx, dy) < 4) return;
    depart.bouge = true; depart.g.x = Math.round(depart.gx + dx); depart.g.y = Math.round(depart.gy + dy);
    rendu(); champs();
  }, true);
  doc.addEventListener("mouseup", lache, true);
  doc.addEventListener("mouseleave", () => { survol = null; });
  doc.addEventListener("click", e => {
    if (mode === "edit") { if (!(enTexte && enTexte.contains(e.target))) { e.preventDefault(); e.stopPropagation(); } return; }
    const a = e.target.closest ? e.target.closest("a[href]") : null;   // en promenade, un lien vers l'extérieur s'ouvre à part
    if (a && /^https?:$/.test(a.protocol) && (a.origin !== win.location.origin || a.target === "_blank")) { e.preventDefault(); window.open(a.href, "_blank", "noopener"); }
  }, true);
  doc.addEventListener("dblclick", e => { if (mode !== "edit") return; e.preventDefault(); const t = e.target.closest("mep-a") || e.target; choisit(t); texte(t); }, true);
  doc.addEventListener("submit", e => { if (mode === "edit") e.preventDefault(); }, true);
  doc.addEventListener("keydown", touche, true);
  peint();
}
frame.addEventListener("load", brancheCadre);
// Les menus Annuler et Rétablir de l'appli Mac (appli-mac/Atelier.swift) : même effet que les raccourcis clavier.
function defaire(refaire) {
  const d = enTexte ? doc : document, actif = d.activeElement;
  if (enTexte || (actif && /INPUT|TEXTAREA/.test(actif.tagName))) d.execCommand(refaire ? "redo" : "undo");
  else if (!dlg.hasAttribute("open")) refaire ? recule(avenir, pile) : recule(pile, avenir);
}
window.atelier = { annuler: () => defaire(false), retablir: () => defaire(true) };

function touche(e) {
  if (enTexte) { if (e.key === "Escape") enTexte.blur(); return; }
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || dlg.hasAttribute("open")) return;
  const cmd = e.metaKey || e.ctrlKey, k = (e.key || "").toLowerCase();
  if (cmd && k === "z") { e.preventDefault(); e.shiftKey ? recule(avenir, pile) : recule(pile, avenir); return; }
  if (cmd && k === "s") { e.preventDefault(); enregistre(); return; }
  if (mode !== "edit" || !sel || !doc || cmd) return;
  const pas = e.shiftKey ? 10 : 1, f = { ArrowLeft: [-pas, 0], ArrowRight: [pas, 0], ArrowUp: [0, -pas], ArrowDown: [0, pas] }[e.key];
  if (f) { e.preventDefault(); const g = geo(true); g.x = (g.x || 0) + f[0]; g.y = (g.y || 0) + f[1]; rendu(); valide(); champs(); }
  else if (e.key === "Escape") { const el = trouve(sel); choisit(el && el.parentElement !== doc.body ? el.parentElement : null); }
  else if ((e.key === "Backspace" || e.key === "Delete") && ajout()) { e.preventDefault(); retireAjout(); }
}
window.addEventListener("keydown", touche);
window.addEventListener("resize", taille);

/* ---------- ajouts ---------- */
function sectionDe(e) {               // la grande zone (section, en-tête, pied…) qui contient un élément
  if (!e || e === doc.documentElement) return doc.body;
  while (e !== doc.body && !SECTIONS.test(e.tagName) && e.parentElement && e.parentElement !== doc.body && e.parentElement.tagName !== "MAIN") e = e.parentElement;
  return e;
}
function section() {                  // celle de la sélection, sinon celle du milieu de l'écran
  let e = sel && trouve(sel);
  if (e && e.tagName === "MEP-A") e = trouve(geo().ancre || (ajout() || {}).dans);
  if (!e) e = doc.elementsFromPoint(win.innerWidth / 2, win.innerHeight / 2).find(x => !x.closest("mep-a") && x.tagName !== "MEP-C");
  return sectionDe(e);
}
const nouvelId = () => "a" + Date.now().toString(36) + (compteur++).toString(36);
function ajoute(type, data, w, h, plus) {
  plus = plus || {};
  const hote = section(), r = hote.getBoundingClientRect(), id = nouvelId(), s = `mep-a[data-id="${id}"]`, petit = Math.min(w, 300), hp = Math.round(h * petit / w);
  const milieu = l => Math.round(win.innerWidth / 2 - r.left - hote.clientLeft - l / 2);
  const y = Math.round(Math.min(Math.max(win.innerHeight / 2 - r.top - h / 2, 0), Math.max(0, r.height - h)));
  const a = { id, dans: selecteur(hote), type, data };
  const grand = Object.assign({ x: appareil === "d" ? milieu(w) : 40, y, w, h }, copie(plus.g));
  const mobile = Object.assign({ x: appareil === "m" ? milieu(petit) : 20, y, w: petit, h: hp }, copie(plus.g));
  if (type === "texte") { delete grand.h; delete mobile.h; }
  if (plus.libre) { a.libre = true; grand.ancre = mobile.ancre = a.dans; }
  P.aj.push(a);
  P.el[s] = { d: grand, m: mobile, c: copie(plus.c), nom: TYPES[type] };
  sel = s; rendu(); valide(); peint();
}
function retireAjout() {
  const a = ajout(); if (!a) return;
  P.aj.splice(P.aj.indexOf(a), 1); delete P.el[sel]; sel = null; rendu(); valide(); peint();
}
const NOUVEAUX = {
  texte: () => ajoute("texte", { html: "Nouveau texte" }, 320, 60, { g: { fs: 28 }, c: { color: "#ffffff" } }),
  bouton: () => ajoute("bouton", { html: "Nouveau bouton", href: "#" }, 220, 54, { g: { rot: -2 }, c: { bg: "#9781ff", color: "#0b0a10", gras: "600" } }),
  image: () => choisirPhoto(src => ajoute("image", { src }, 380, 270, { g: { rot: 2, bords: { haut: { type: "penche", inc: 14 }, bas: { type: "penche", inc: -18 } } } })),
  forme: () => ajoute("forme", {}, 700, 110, { libre: true, g: { rot: -3, bords: { haut: { type: "main", amp: 18, n: 7, graine: 11 }, bas: { type: "main", amp: 22, n: 6, graine: 4 } } }, c: { bg: "#9781ff" } }),
  ligne: () => ajoute("ligne", { pts: [[0, 55], [22, 20], [48, 78], [74, 30], [100, 60]], couleur: "#9781ff", ep: 4, tremble: 3, graine: 5 }, 640, 90, { libre: true }),
};

/* ---------- le panneau ---------- */
function lire(chemin) {
  const [ou, k] = chemin.split("."), a = ajout();
  if (ou === "b") return ((geo().bords || {})[cote] || {})[k];
  return (ou === "g" ? geo() : ou === "c" ? (item() || {}).c || {} : a ? a.data : {})[k];
}
function ecrire(chemin, v) {
  const [ou, k] = chemin.split(".");
  if (v === "" || v == null || (typeof v === "number" && isNaN(v))) v = undefined;
  if (ou === "b") {
    const g = geo(true); g.bords = g.bords || {}; const b = g.bords[cote] = g.bords[cote] || {};
    if (v === undefined) delete b[k]; else b[k] = v;
    if (k === "type" && v === "libre" && !(b.pts && b.pts.length)) b.pts = [[0, 0], [0.3, 30], [0.65, 8], [1, 40]];
    return;
  }
  const cible = ou === "g" ? geo(true) : ou === "c" ? item(true).c : ajout().data;
  if (v === undefined) delete cible[k]; else cible[k] = v;
}
function rang(label, corps) { return `<div class="rang"><label>${label}</label><div class="duo">${corps}</div></div>`; }
const num = (label, k, o) => { o = o || {}; return rang(label, (o.min != null ? `<input type="range" data-k="${k}" data-n="1" min="${o.min}" max="${o.max}" step="${o.pas || 1}">` : "") + `<input type="number" data-k="${k}" data-n="1" step="${o.pas || 1}"${o.ph != null ? ` placeholder="${o.ph}"` : ""}>` + (o.u ? `<span class="petit">${o.u}</span>` : "")); };
const couleur = (label, k) => rang(label, `<input type="color" data-k="${k}"><div class="pastilles">${COULEURS.map(c => `<i style="background:${c}" data-k="${k}" data-c="${c}" title="${c}"></i>`).join("")}<i data-k="${k}" data-c="" title="D'origine" style="background:none;border-style:dashed"></i></div>`);
const choix = (label, k, opts) => rang(label, `<select data-k="${k}">${opts.map(o => `<option value="${esc(o[0])}">${esc(o[1])}</option>`).join("")}</select>`);
const coche = (attr, texte) => `<div class="rang seul"><label><input type="checkbox" ${attr}> ${texte}</label></div>`;
let perdus = [], masques = [];
function peint() {
  etat(); signature = "";
  if (!doc) { panneau.innerHTML = ""; return; }
  const e = sel && trouve(sel), a = ajout(), ou = appareil === "d" ? "ordinateur" : "téléphone";
  const outils = `<h2>Ajouter dans la page</h2><div class="bloc"><div class="outils trois">
    <button data-n="texte">Texte</button><button data-n="bouton">Bouton</button><button data-n="image">Image</button>
    <button data-n="forme">Bande</button><button data-n="ligne" style="grid-column:span 2">Ligne tordue</button></div></div>`;
  masques = Object.keys(P.el).filter(s => (P.el[s][appareil] || {}).hide && trouve(s));
  perdus = Object.keys(P.el).filter(s => !estAjout(s) && !P.el[s].partout && !vide(P.el[s]) && !trouve(s));
  const caches = masques.length ? `<h2>Masqués sur ${ou}</h2><div class="bloc"><div class="fil">${masques.map((s, i) => `<button data-masque="${i}">${esc(P.el[s].nom || nomDe(trouve(s)))}</button>`).join("")}</div><p class="petit">Cliquer pour retrouver l'élément et le faire réapparaître.</p></div>` : "";
  const alerte = perdus.length ? `<h2>Réglages perdus</h2><div class="bloc"><p>La page a changé : ces réglages ne retrouvent plus leur élément.</p>${perdus.map((s, i) => `<div class="perdu"><span title="${esc(s)}">${esc(P.el[s].nom || s)}</span><button data-rattache="${i}"${e && !a ? "" : " disabled"} title="Donner ces réglages à l'élément choisi">Rattacher</button><button data-oublie="${i}">Retirer</button></div>`).join("")}</div>` : "";
  if (!e) {
    panneau.innerHTML = `<h2>Mode d'emploi</h2><div class="bloc"><p>Cliquer sur un élément de la page pour le choisir, le glisser pour le déplacer.</p><p>Double-clic sur un texte pour le réécrire.</p><p>Poignées blanches : taille. Poignée ronde : rotation. Flèches du clavier : déplacer finement.</p><p>« Zone parente » remonte vers la section entière, pour en tordre les bords.</p></div>` + outils + caches + alerte;
    branchePanneau(); return;
  }
  const cs = win.getComputedStyle(e), it = P.el[sel] || {}, fil = [];
  for (let x = e; x && x !== doc.documentElement && x.tagName !== "MEP-C"; x = x.parentElement) fil.unshift(x);
  const estImg = e.tagName === "IMG" || (a && a.type === "image"), estLien = e.tagName === "A" || (a && a.type === "bouton");
  const polices = [...new Set([...doc.fonts].map(f => f.family.replace(/["']/g, "")))].sort();
  const bords = geo().bords || {}, b = bords[cote] || {};
  let h = `<h2>${esc(nomDe(e))} · ${ou}</h2><div class="bloc">
    <div class="fil">${fil.slice(-5).map(x => `<button data-fil="${fil.indexOf(x)}" class="${x === e ? "on" : ""}">${esc(nomDe(x))}</button>`).join("›")}</div>
    <div class="outils">${a ? `<button data-act="suppr">Supprimer</button><button data-act="double">Dupliquer</button>` : `<button data-act="parent">Zone parente</button><button data-act="zero">Remettre d'origine</button>`}</div>
    ${coche('data-k="g.hide"', "Masquer sur " + ou)}
    ${a ? coche(`data-act="libre"${a.libre ? " checked" : ""}`, "Peut dépasser de sa section et passer par-dessus") : ""}
    ${coche(`data-act="partout"${it.partout ? " checked" : ""}`, "Valable sur toutes les pages (menu, pied de page…)")}</div>
  <h2>Place et taille</h2><div class="bloc">
    ${num("Décalage →", "g.x", { u: "px" })}${num("Décalage ↓", "g.y", { u: "px" })}
    ${num("Largeur", "g.w", { u: "px", ph: Math.round(e.offsetWidth || 0) })}${num("Hauteur", "g.h", { u: "px", ph: Math.round(e.offsetHeight || 0) })}
    ${num("Rotation", "g.rot", { min: -45, max: 45, pas: 0.5, u: "°" })}${num("Échelle", "g.sc", { min: 0.2, max: 3, pas: 0.01 })}
    ${num("Devant / derrière", "g.z", { ph: cs.zIndex === "auto" ? "auto" : cs.zIndex })}${a ? "" : num("Espace au-dessus", "g.mt", { u: "px", ph: parseInt(cs.marginTop) || 0 })}
    ${num("Marge intérieure", "g.pad", { u: "px" })}</div>
  <h2>Bords tordus</h2><div class="bloc">
    <div class="cotes">${COTES.map(c => `<button data-cote="${c}" class="${c === cote ? "on" : ""} ${bords[c] && bords[c].type && bords[c].type !== "droit" ? "plein" : ""}">${c[0].toUpperCase() + c.slice(1)}</button>`).join("")}</div>
    ${choix("Tracé", "b.type", [["", "Droit"], ["penche", "Penché"], ["main", "À la main"], ["zigzag", "Zigzag"], ["vague", "Vague"], ["libre", "Libre (points à glisser)"]])}
    ${b.type && b.type !== "libre" ? num("Pente", "b.inc", { min: -200, max: 200, u: "px" }) : ""}
    ${/main|zigzag|vague/.test(b.type) ? num("Creux", "b.amp", { min: 0, max: 150, u: "px" }) + num("Nombre", "b.n", { min: 1, max: 30 }) : ""}
    ${b.type === "main" ? `<button data-act="graine">Autre tracé au hasard</button>` : ""}
    ${b.type === "libre" ? `<button data-act="point">Ajouter un point</button><p class="petit">Glisser les points jaunes sur la page. Double-clic sur un point pour le retirer.</p>` : ""}</div>`;
  if (a && a.type === "ligne") h += `<h2>Ligne</h2><div class="bloc">${couleur("Couleur", "a.couleur")}${num("Épaisseur", "a.ep", { min: 1, max: 40 })}${num("Tremblé", "a.tremble", { min: 0, max: 20, pas: 0.5 })}${num("Pointillés", "a.tirets", { min: 0, max: 40 })}
    ${coche('data-k="a.courbe"', "Arrondir les angles")}
    <div class="outils"><button data-act="pointLigne">Ajouter un point</button><button data-act="graineLigne">Autre tremblé</button></div></div>`;
  if (estImg) h += `<h2>Image</h2><div class="bloc"><button data-act="photo">Changer l'image…</button>
    ${choix("Remplissage", "c.fit", [["", "D'origine"], ["cover", "Remplir le cadre"], ["contain", "Entière dans le cadre"]])}
    ${num("Cadrage ↔", "c.posx", { min: 0, max: 100, u: "%" })}${num("Cadrage ↕", "c.posy", { min: 0, max: 100, u: "%" })}</div>`;
  if (estLien) h += `<h2>Lien</h2><div class="bloc">${rang("Adresse", `<input type="text" data-k="${a ? "a.href" : "c.href"}" placeholder="${esc(e.getAttribute("href") || "")}">`)}<p class="petit">Une page du site (contact.html) ou une adresse complète.</p></div>`;
  if (!(a && /ligne|image|forme/.test(a.type)) && e.tagName !== "IMG") h += `<h2>Texte</h2><div class="bloc">
    ${num("Taille", "g.fs", { u: "px", ph: Math.round(parseFloat(cs.fontSize)) })}${num("Interligne", "g.lh", { pas: 0.05 })}${couleur("Couleur", "c.color")}
    ${choix("Police", "c.font", [["", "D'origine"]].concat(polices.map(p => [`"${p}"`, p])))}
    ${choix("Graisse", "c.gras", [["", "D'origine"], ["200", "Très fin"], ["300", "Fin"], ["400", "Normal"], ["600", "Demi-gras"], ["700", "Gras"]])}
    ${choix("Alignement", "c.align", [["", "D'origine"], ["left", "Gauche"], ["center", "Centre"], ["right", "Droite"]])}</div>`;
  h += `<h2>Fond</h2><div class="bloc">${couleur("Couleur de fond", "c.bg")}${num("Opacité", "c.op", { min: 0, max: 1, pas: 0.05 })}${num("Coins arrondis", "c.rayon", { u: "px" })}</div>` + outils + caches + alerte;
  const haut = panneau.scrollTop; panneau.innerHTML = h; panneau.scrollTop = haut;
  branchePanneau(); champs();
}
function champs() {                   // remet les valeurs dans les cases sans reconstruire le panneau
  const defaut = { "g.sc": 1, "c.op": 1, "c.posx": 50, "c.posy": 50 };
  panneau.querySelectorAll("[data-k]").forEach(i => {
    if (i.tagName === "I" || i === document.activeElement) return;
    const v = lire(i.dataset.k);
    if (i.type === "checkbox") i.checked = !!v;
    else if (i.type === "color") i.value = /^#[0-9a-f]{6}$/i.test(v || "") ? v : "#9781ff";
    else if (i.type === "range") i.value = v == null ? defaut[i.dataset.k] || 0 : v;
    else i.value = v == null ? "" : v;
  });
}
function branchePanneau() {
  panneau.querySelectorAll("[data-k]").forEach(i => {
    const k = i.dataset.k;
    if (i.tagName === "I") { i.onclick = () => { ecrire(k, i.dataset.c); rendu(); valide(); champs(); }; return; }
    const pose = () => { ecrire(k, i.type === "checkbox" ? i.checked || undefined : i.dataset.n ? (i.value === "" ? undefined : parseFloat(i.value)) : i.value); rendu(); };
    i.oninput = () => { pose(); const j = panneau.querySelector(`[data-k="${k}"]:not([type=${i.type}])`); if (j && j.tagName !== "I") j.value = i.value; };
    i.onchange = () => { pose(); valide(); if (k === "b.type" || k === "g.hide") peint(); };
  });
  panneau.querySelectorAll("[data-n]:not([data-k])").forEach(b => b.onclick = () => NOUVEAUX[b.dataset.n]());
  panneau.querySelectorAll("[data-fil]").forEach(b => b.onclick = () => { const f = []; for (let x = trouve(sel); x && x !== doc.documentElement && x.tagName !== "MEP-C"; x = x.parentElement) f.unshift(x); choisit(f[+b.dataset.fil]); });
  panneau.querySelectorAll("[data-cote]").forEach(b => b.onclick = () => { cote = b.dataset.cote; peint(); });
  panneau.querySelectorAll("[data-masque]").forEach(b => b.onclick = () => { finTexte(); sel = masques[+b.dataset.masque]; cote = "haut"; peint(); });
  panneau.querySelectorAll("[data-oublie]").forEach(b => b.onclick = () => { delete P.el[perdus[+b.dataset.oublie]]; valide(); peint(); });
  panneau.querySelectorAll("[data-rattache]").forEach(b => b.onclick = () => {   // les réglages perdus passent à l'élément choisi
    const vieux = perdus[+b.dataset.rattache], it = P.el[vieux], e = trouve(sel);
    if (!it || !e) return;
    delete P.el[vieux]; delete P.el[sel]; rendu();          // l'élément retrouve d'abord son état d'origine, pour le mesurer
    drapeaux(it, e); P.el[sel] = it; rendu(); valide(); peint();
  });
  const actes = {
    parent: () => { const e = trouve(sel); if (e && e.parentElement && e.parentElement !== doc.documentElement) choisit(e.parentElement); },
    zero: () => { delete P.el[sel]; rendu(); valide(); peint(); },
    suppr: retireAjout,
    double: () => { const a = ajout(), id = nouvelId(), s = `mep-a[data-id="${id}"]`; P.aj.push(Object.assign(copie(a), { id })); P.el[s] = copie(P.el[sel]); ["d", "m"].forEach(q => { P.el[s][q].x = (P.el[s][q].x || 0) + 30; P.el[s][q].y = (P.el[s][q].y || 0) + 30; }); sel = s; rendu(); valide(); peint(); },
    partout: ev => { const it = item(true), a = ajout(); if (ev.target.checked) { it.partout = true; if (a) a.partout = true; } else { delete it.partout; if (a) delete a.partout; } valide(); },
    libre: ev => {                      // passer du calque de la page à l'intérieur de la section, sans bouger
      const a = ajout(), it = item(true);
      if (ev.target.checked) { a.libre = true; it.d.ancre = it.d.ancre || a.dans; it.m.ancre = it.m.ancre || a.dans; }
      else { a.dans = it[appareil].ancre || a.dans; delete a.libre; delete it.d.ancre; delete it.m.ancre; }
      rendu(); valide(); peint();
    },
    graine: () => { ecrire("b.graine", 1 + Math.floor(Math.random() * 9999)); rendu(); valide(); },
    point: () => { const b = geo(true).bords[cote], p = (b.pts = b.pts || []).slice().sort((x, y) => x[0] - y[0]); let m = 0, t = 0.5; for (let i = 1; i < p.length; i++) if (p[i][0] - p[i - 1][0] > m) { m = p[i][0] - p[i - 1][0]; t = (p[i][0] + p[i - 1][0]) / 2; } b.pts.push([+t.toFixed(3), 25]); rendu(); valide(); },
    pointLigne: () => { const p = ajout().data.pts; let m = -1, k = 1; for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d > m) { m = d; k = i; } } p.splice(k, 0, [+((p[k][0] + p[k - 1][0]) / 2).toFixed(1), +((p[k][1] + p[k - 1][1]) / 2 + 12).toFixed(1)]); rendu(); valide(); },
    graineLigne: () => { ajout().data.graine = 1 + Math.floor(Math.random() * 9999); rendu(); valide(); },
    photo: () => choisirPhoto(src => { const a = ajout(); if (a) a.data.src = src; else item(true).c.src = src; rendu(); valide(); }),
  };
  panneau.querySelectorAll("[data-act]").forEach(b => b[b.type === "checkbox" ? "onchange" : "onclick"] = ev => actes[b.dataset.act](ev));
}

/* ---------- photos ---------- */
async function reduit(f) {            // une photo de l'ordinateur, ramenée à 1800 px au plus
  let img;
  try { img = await createImageBitmap(f, { imageOrientation: "from-image" }); } catch (e) { img = await createImageBitmap(f); }
  const k = Math.min(1, 1800 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.86);
}
function choisirPhoto(suite) {
  const vignettes = site.photos.filter(n => /-500\.webp$/.test(n)), autres = site.photos.filter(n => !/-(500|900|1800)\.webp$/.test(n));
  dlg.innerHTML = `<h3>Choisir une image</h3><div class="photos">${autres.map(n => `<img loading="lazy" src="${imports[n] || "../photos/" + esc(n)}" data-src="../photos/${esc(n)}">`).join("")}${vignettes.map(n => `<img loading="lazy" src="../photos/${esc(n)}" data-src="../photos/${esc(n.replace("-500.", "-1800."))}">`).join("")}</div>
    <div class="pied"><label class="petit" style="margin-right:auto">Importer depuis l'ordinateur : <input type="file" accept="image/*"></label><button data-x>Fermer</button></div>`;
  dlg.querySelectorAll(".photos img").forEach(i => i.onclick = () => { fermeDlg(); suite(i.dataset.src); });
  $("[data-x]", dlg).onclick = fermeDlg;
  $("input[type=file]", dlg).onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    if (!jeton) { alert("Pour importer une image, il faut d'abord relier l'appli au site (bouton ⚙)."); return; }
    try {
      const url = await reduit(f), nom = "ajout-" + f.name.replace(/\.[^.]+$/, "").normalize("NFD").replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase().slice(0, 40) + "-" + Date.now().toString(36) + ".jpg";
      etat("Envoi de l'image…");
      await gh("/contents/photos/" + nom, { method: "PUT", body: JSON.stringify({ message: "Image ajoutée depuis l'éditeur", content: url.split(",")[1], branch: site.branche }) });
      imports[nom] = url; site.photos.push(nom); fermeDlg(); suite("../photos/" + nom); etat();
    } catch (e) { alert("L'image n'a pas pu être envoyée : " + e.message); etat(); }
  };
  ouvreDlg();
}

/* ---------- enregistrer, publier ---------- */
const b64 = s => { const o = new TextEncoder().encode(s); let r = ""; for (let i = 0; i < o.length; i += 0x8000) r += String.fromCharCode.apply(null, o.subarray(i, i + 0x8000)); return btoa(r); };
const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, "")), c => c.charCodeAt(0)));
async function gh(chemin, o) {
  const r = await fetch("https://api.github.com/repos/" + site.depot + chemin, Object.assign({}, o, { headers: { Authorization: "Bearer " + jeton, Accept: "application/vnd.github+json" }, cache: "no-store" }));
  if (!r.ok) throw new Error(r.status === 401 ? "la clé n'est plus valable" : r.status === 403 || r.status === 404 ? "la clé n'a pas le droit d'écrire dans le site" : r.status === 409 ? "le fichier vient de changer, réessayer" : "erreur " + r.status);
  return r.json();
}
async function distant() {
  let j = await gh("/contents/mise-en-page.json?ref=" + site.branche);
  const sha = j.sha;
  if (!j.content) j = await gh("/git/blobs/" + sha);   // au-delà d'1 Mo, GitHub donne le contenu à part
  const d = JSON.parse(deb64(j.content)); d.pages = d.pages || {};
  return { sha, d };
}
async function enregistre() {
  finTexte(); if (doc) range();
  if (!sales.size) { etat("Tout est déjà enregistré"); return true; }
  if (!jeton) { relier(true); return false; }
  try {
    etat("Enregistrement…");
    const r = await distant();
    sales.forEach(k => { if (store.pages[k]) r.d.pages[k] = store.pages[k]; else delete r.d.pages[k]; });
    await gh("/contents/mise-en-page.json", { method: "PUT", body: JSON.stringify({ message: "Mise en page : " + [...sales].join(", "), content: b64(JSON.stringify(r.d, null, 1) + "\n"), sha: r.sha, branch: site.branche }) });
    sales.clear(); localStorage.removeItem(BROUILLON); etat("Enregistré. L'aperçu en ligne se met à jour d'ici deux minutes.");
    return true;
  } catch (e) { etat(); alert("Pas enregistré : " + e.message + ". Vos modifications restent gardées sur cet ordinateur."); return false; }
}
function relier(pourEnregistrer) {
  const [proprio, depot] = site.depot.split("/");   // la page de GitHub arrive préremplie : nom, compte, durée d'un an, permission d'écrire les fichiers
  const lien = "https://github.com/settings/personal-access-tokens/new?name=Origami+Atelier&description=" + encodeURIComponent("Enregistrer la mise en page du site depuis l'appli Origami Atelier")
    + "&target_name=" + encodeURIComponent(proprio) + "&expires_in=366&contents=write";
  dlg.innerHTML = `<h3>Relier l'appli au site</h3>
    <p>Pour enregistrer dans le site, l'appli a besoin d'une clé GitHub, à créer une fois par an. Elle reste sur cet ordinateur.</p>
    <ol><li>Ouvrir <a href="${esc(lien)}" target="_blank" rel="noopener">la page de création de clé</a>, connectée au compte GitHub du site (<b>${esc(proprio)}</b>). Le nom, la durée et la permission (« Contents » en écriture) y sont déjà remplis.</li>
    <li>Sous « Repository access », choisir <b>Only select repositories</b>, puis <b>${esc(depot)}</b>.</li>
    <li>Tout en bas, « Generate token », puis copier la clé (elle commence par github_pat_) et la coller ici.</li></ol>
    <input type="password" placeholder="github_pat_…" value="${esc(jeton)}" autocomplete="off">
    <div class="pied">${pourEnregistrer ? `<button data-f style="margin-right:auto">Plutôt télécharger le fichier</button>` : ""}${jeton ? `<button data-o>Oublier la clé</button>` : ""}<button data-x>Annuler</button><button class="fort" data-ok>Relier</button></div>`;
  $("[data-x]", dlg).onclick = fermeDlg;
  if ($("[data-o]", dlg)) $("[data-o]", dlg).onclick = () => { jeton = ""; localStorage.removeItem(JETON); fermeDlg(); };
  if ($("[data-f]", dlg)) $("[data-f]", dlg).onclick = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(store, null, 1)], { type: "application/json" })); a.download = "mise-en-page.json"; document.body.appendChild(a); a.click(); a.remove(); fermeDlg(); };
  $("[data-ok]", dlg).onclick = async () => {
    const v = $("input", dlg).value.trim(), ancien = jeton; jeton = v;
    try { await distant(); localStorage.setItem(JETON, v); fermeDlg(); if (pourEnregistrer) enregistre(); else etat("Appli reliée au site"); }
    catch (e) { jeton = ancien; alert("Cette clé ne marche pas : " + e.message + "."); }
  };
  ouvreDlg();
}
async function publie() {
  if (!jeton) { relier(false); return; }
  if (sales.size && !confirm("Des modifications ne sont pas enregistrées. Les enregistrer puis publier ?")) return;
  if (sales.size && !(await enregistre())) return;
  if (!confirm("Publier ? Le vrai site prendra l'état actuel de l'aperçu, toutes pages confondues, y compris les travaux en cours qui s'y trouvent.")) return;
  try {
    etat("Publication…");
    const tete = (await gh("/git/ref/heads/" + site.branche)).object.sha, f = await gh("/contents/PUBLIE?ref=" + site.branche);
    await gh("/contents/PUBLIE", { method: "PUT", body: JSON.stringify({ message: "Publie le site", content: btoa(tete + "\n"), sha: f.sha, branch: site.branche }) });
    etat("Publié. Le vrai site se met à jour d'ici deux minutes.");
  } catch (e) { etat(); alert("Pas publié : " + e.message + "."); }
}

/* ---------- barre du haut et démarrage ---------- */
function listes() {
  $("#version").innerHTML = site.versions.map(v => `<option value="${v.nom}"${v.nom === version ? " selected" : ""}>${esc(v.titre)}${v.nom === site.public ? " (vrai site)" : ""}</option>`).join("");
  const v = site.versions.find(x => x.nom === version);
  $("#page").innerHTML = v.pages.filter(p => p !== "404.html").map(p => `<option value="${p}"${p === page ? " selected" : ""}>${p === "index.html" ? "Accueil" : p.replace(".html", "")}</option>`).join("");
}
function groupe(id, fn) { $(id).querySelectorAll("button").forEach(b => b.onclick = () => { $(id).querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); fn(b.dataset.v); }); }
async function demarre() {
  try {
    site = await (await fetch("site.json", { cache: "no-store" })).json();
    store = await (await fetch("mise-en-page.json", { cache: "no-store" })).json(); store.pages = store.pages || {};
  } catch (e) { $("#etat").textContent = "L'éditeur n'a pas pu se charger : vérifier la connexion, puis recharger."; return; }
  if (jeton) try { store = (await distant()).d; } catch (e) {}
  try { const b = JSON.parse(localStorage.getItem(BROUILLON) || "{}"); for (const k in b) { if (b[k]) store.pages[k] = b[k]; else delete store.pages[k]; sales.add(k); } } catch (e) {}
  const q = new URLSearchParams(location.search);
  version = q.get("version") || localStorage.getItem("mep-version") || site.public; if (!site.versions.some(v => v.nom === version)) version = site.public;
  page = q.get("page") || "index.html";
  listes(); taille(); ouvre();
  $("#version").onchange = e => { finTexte(); if (doc) range(); version = e.target.value; page = "index.html"; localStorage.setItem("mep-version", version); listes(); ouvre(); };
  $("#page").onchange = e => { finTexte(); if (doc) range(); page = e.target.value; ouvre(); };
  groupe("#appareil", v => { finTexte(); appareil = v; taille(); setTimeout(() => { if (doc) rendu(); peint(); }, 80); });
  groupe("#mode", v => { finTexte(); mode = v; survol = null; if (doc) doc.documentElement.classList.toggle("mep-edit", v === "edit"); peint(); });
  $("#annuler").onclick = () => recule(pile, avenir); $("#retablir").onclick = () => recule(avenir, pile);
  $("#enregistrer").onclick = enregistre; $("#publier").onclick = publie; $("#reglages").onclick = () => relier(false);
  window.addEventListener("beforeunload", () => { finTexte(); if (doc) range(); });
}
demarre();
