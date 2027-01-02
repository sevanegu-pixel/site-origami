/* Origami Atelier : règles, repères posés à la main et grille de colonnes.
   Les règles (en haut et à gauche de la page) comptent en pixels de la page, depuis son coin haut gauche. Un repère se tire d'une règle
   vers la page (de la règle du haut : un trait horizontal ; de celle de gauche : un trait vertical), ou se pose d'un clic sur une règle,
   à cette graduation. Il se déplace en le glissant, se retire en le lâchant hors de la page. Les objets s'y aimantent quand on les déplace
   ou qu'on les redimensionne, comme aux colonnes de la grille (guides.js).
   Rien de tout cela ne va sur le site : ce sont des aides de travail, gardées sur cet ordinateur (localStorage "mep-regles"). Les repères
   se gardent par page (ou pour toutes les pages d'une version) et par appareil ; la grille, par version du site et par appareil.
   Un repère vertical suit le milieu de la page (ou son bord gauche, ou son bord droit) : sur un écran où la page est plus large que 1280 px,
   il reste sur le contenu qu'il borde.
   Dans le code, un repère posé s'appelle « jalon » : « guides » et « repere » ont déjà un sens dans editeur.js. */
"use strict";
const CLE_REGLES = "mep-regles", EP_REGLE = 20;
const GRILLE0 = { d: { on: false, n: 12, e: 20, m: 40, l: 1200 }, t: { on: false, n: 8, e: 16, m: 24, l: 0 }, m: { on: false, n: 4, e: 12, m: 16, l: 0 } };
const RG = (() => {                   // on : règles et repères montrés · verrou : repères qu'on ne peut plus prendre · obj, rep : à quoi les objets s'aimantent · marges, avert, margesQ : les marges du site (plus-marges.js)
  let r = null;
  try { r = JSON.parse(localStorage.getItem(CLE_REGLES) || "{}"); } catch (e) {}
  r = Object.assign({ on: false, verrou: false, obj: true, rep: true, marges: false, avert: true }, r && typeof r === "object" && !Array.isArray(r) ? r : {});
  ["grille", "pages", "margesQ"].forEach(k => { if (!r[k] || typeof r[k] !== "object" || Array.isArray(r[k])) r[k] = {}; });
  return r;
})();
// jalonSel (déclaré dans editeur.js) : le repère choisi, { k, axe, i }
const regleX = $("#regle-x"), regleY = $("#regle-y"), coinRegles = $("#regle-coin"), voileJalons = $("#jalons");
// Les deux signatures disent ce qui est dessiné ; "?" : à redessiner (jamais égal à ce qu'on calcule, même quand il n'y a plus rien à montrer).
let sigRegles = "", sigJalons = "", sourisPage = null, allumeRegles = null;
function photoJalons() {              // les repères tels qu'on les voit, sans les listes vides : deux états pareils à l'œil se valent
  const o = {};
  for (const k in RG.pages) for (const a in RG.pages[k] || {}) { const l = RG.pages[k][a] || {}, v = Array.isArray(l.v) ? l.v : [], h = Array.isArray(l.h) ? l.h : []; if (v.length || h.length) (o[k] = o[k] || {})[a] = { v, h }; }
  return JSON.stringify(o);
}
let dernierJ = photoJalons(), tientJ = false;      // les repères tels qu'ils étaient au dernier geste fini ; tientJ : un geste est en cours, il ne comptera qu'une fois

function ecritRegles() { try { localStorage.setItem(CLE_REGLES, JSON.stringify(RG)); } catch (e) {} sigRegles = sigJalons = "?"; }
function gardeRegles() {              // garde les réglages sur cet ordinateur ; si les repères ont changé, le geste se range pour « Annuler » (pileJ, dans editeur.js), à son tour parmi les gestes sur la page
  ecritRegles();
  const j = photoJalons();
  if (tientJ || j === dernierJ) return;
  pileJ.push({ n: pile.length, r: dernierJ }); if (pileJ.length > 80) pileJ.shift();      // n : la hauteur de la pile de la page à ce moment-là
  dernierJ = j; avenirJ = []; avenir = [];
  etat();
}
function reculeJalons(arriere) {      // ⌘Z (arriere) ou ⌘⇧Z : si le dernier geste portait sur un repère, c'est lui qu'on défait ou qu'on refait ; rend vrai dans ce cas
  if (jadis) return false;
  const de = arriere ? pileJ : avenirJ, vers = arriere ? avenirJ : pileJ, x = de[de.length - 1];
  if (!x || x.n < (arriere ? pile : avenir).length) return false;      // un geste sur la page est venu après : c'est son tour
  de.pop();
  if (x.tei != null) {                // le dernier geste portait sur une couleur ou une police du site (teintes.js)
    vers.push({ n: (arriere ? avenir : pile).length, tei: Teintes.remet(x.tei, arriere) });
    dit(arriere ? "Couleurs du site : le dernier geste est annulé" : "Couleurs du site : le geste est rétabli"); peint(); return true;
  }
  vers.push({ n: (arriere ? avenir : pile).length, r: dernierJ });
  RG.pages = JSON.parse(x.r); dernierJ = x.r; jalonSel = null;
  if (!RG.on) RG.on = true;           // qu'on voie ce qui revient
  ecritRegles(); habilleRegles();
  dit(arriere ? "Repères : le dernier geste est annulé" : "Repères : le geste est rétabli"); peint();
  return true;
}
const hautPage = () => doc.documentElement.scrollHeight;      // largePage() (editeur.js) : la largeur où la page se met en page

/* ---------- les repères ---------- */
function listeJalons(k, creer) {      // les repères d'une entrée (une page, ou "<version>/*" : toutes les pages), pour l'appareil en cours : { v: [{ p, a }], h: [{ p }] }
  let p = RG.pages[k];
  if (!p || typeof p !== "object") { if (!creer) return { v: [], h: [] }; p = RG.pages[k] = {}; }
  let l = p[appareil];
  if (!l || typeof l !== "object") { if (!creer) return { v: [], h: [] }; l = p[appareil] = {}; }
  ["v", "h"].forEach(a => { if (!Array.isArray(l[a])) l[a] = []; l[a] = l[a].filter(j => j && typeof j === "object" && isFinite(j.p)); });
  return l;
}
const placeJalon = (axe, j) => axe === "h" || j.a === "g" ? j.p : j.a === "d" ? largePage() - j.p : largePage() / 2 + j.p;      // où il est dans la page, telle qu'elle est large aujourd'hui
const versJalon = (axe, a, x) => Math.round((axe === "h" || a === "g" ? x : a === "d" ? largePage() - x : x - largePage() / 2) * 2) / 2;      // l'inverse : de la page à ce qu'on garde (au demi-pixel : le milieu d'une page de largeur impaire tombe entre deux pixels)
const borneJalon = (axe, x) => Math.max(0, Math.min(axe === "v" ? largePage() : hautPage(), Math.round(x)));
function jalons() {                   // tous les repères à montrer : ceux de la page, puis ceux de toutes les pages de la version
  const L = [];
  if (!doc) return L;
  [cle(), clePartout()].forEach((k, t) => { const l = listeJalons(k); ["v", "h"].forEach(axe => l[axe].forEach((j, i) => L.push({ k, axe, i, j, tous: !!t, x: placeJalon(axe, j) }))); });
  return L;
}
const jalonChoisi = () => jalonSel && !sel ? jalons().find(q => q.k === jalonSel.k && q.axe === jalonSel.axe && q.i === jalonSel.i) || null : null;      // un objet choisi passe avant : le clavier est pour lui
function poseJalon(axe, x, partout) { // un repère de plus, choisi d'office ; les règles se montrent s'il le faut
  if (!doc) return null;
  if (sel || sels.length) choisit(null);
  const k = partout ? clePartout() : cle(), l = listeJalons(k, true);
  l[axe].push(axe === "v" ? { p: versJalon("v", "c", borneJalon("v", x)), a: "c" } : { p: borneJalon("h", x) });
  jalonSel = { k, axe, i: l[axe].length - 1 };
  if (!RG.on) { RG.on = true; habilleRegles(); }
  gardeRegles();
  return jalonChoisi();
}
function retireJalon(q) {
  q = q || jalonChoisi(); if (!q) return;
  listeJalons(q.k, true)[q.axe].splice(q.i, 1);
  jalonSel = null; gardeRegles();
}
function bougeJalon(q, x) { q.j.p = versJalon(q.axe, q.j.a, borneJalon(q.axe, x)); q.x = placeJalon(q.axe, q.j); sigJalons = "?"; }
function partoutJalon(q, oui) {       // le même repère sur toutes les pages de la version, ou sur cette page seulement
  const k = oui ? clePartout() : cle(); if (k === q.k) return;
  listeJalons(q.k, true)[q.axe].splice(q.i, 1);
  const l = listeJalons(k, true); l[q.axe].push(q.j);
  jalonSel = { k, axe: q.axe, i: l[q.axe].length - 1 }; gardeRegles();
}
function ancreJalon(q, a) {           // un repère vertical se compte depuis le milieu, le bord gauche ou le bord droit de la page ; sa place d'aujourd'hui ne change pas
  const x = placeJalon("v", q.j); q.j.a = a; q.j.p = versJalon("v", a, x); gardeRegles();
}
function effaceJalons() {             // ceux de cette page, pour cet appareil ; ceux de toutes les pages restent
  const l = listeJalons(cle()), n = l.v.length + l.h.length;
  if (!n) { dit("Cette page n'a pas de repère à elle"); return; }
  if (!confirm(`Effacer ${n > 1 ? "les " + n + " repères" : "le repère"} de cette page (${NOMS_APPAREIL[appareil]}) ?`)) return;
  l.v.length = 0; l.h.length = 0; jalonSel = null; gardeRegles(); peint();
}

/* ---------- la grille de colonnes ---------- */
function grille(creer) {              // les réglages de la grille pour la version et l'appareil en cours
  let v = RG.grille[version];
  if (!v || typeof v !== "object") { if (!creer) return GRILLE0[appareil]; v = RG.grille[version] = {}; }
  if (!v[appareil] || typeof v[appareil] !== "object") { if (!creer) return GRILLE0[appareil]; v[appareil] = copie(GRILLE0[appareil]); }
  return v[appareil];
}
function colonnes() {                 // les colonnes dans la page d'aujourd'hui : [{ l, r }], au milieu de la page
  const g = grille(), W = largePage(), n = Math.max(1, Math.min(24, Math.round(+g.n) || 1)), m = Math.max(0, +g.m || 0), e = Math.max(0, +g.e || 0);
  const large = Math.min(W - 2 * m, +g.l > 0 ? +g.l : Infinity), c = (large - (n - 1) * e) / n, x0 = (W - large) / 2;
  if (!W || c < 1) return [];
  return Array.from({ length: n }, (x, i) => ({ l: x0 + i * (c + e), r: x0 + i * (c + e) + c }));
}
function aimantsRegles() {            // ce à quoi un objet s'aimante en plus des autres objets : les repères montrés, les colonnes de la grille
  const R = [];
  if (!RG.rep || !doc || fenId) return R;
  if (RG.on) jalons().forEach(q => R.push(q.axe === "v" ? { l: q.x, r: q.x, t: 0, b: 0, axe: "x", fort: true } : { l: 0, r: 0, t: q.x, b: q.x, axe: "y", fort: true }));      // fort : un repère posé passe avant un objet voisin
  if (grille().on) colonnes().forEach(c => R.push({ l: c.l, r: c.r, t: 0, b: 0, axe: "x", bords: true }));      // bords : une colonne attire par ses deux bords, pas par son milieu
  return R.concat(Marges.aimants());
}

/* ---------- les règles ---------- */
function pasRegle(z) {                // l'écart (en px de la page) entre deux graduations chiffrées, à 56 px d'écran au moins, et entre deux petits traits
  const grand = [10, 20, 50, 100, 200, 500, 1000, 2000].find(p => p * z >= 56) || 5000, un = String(grand)[0];
  let petit = grand / (un === "2" ? 4 : un === "5" ? 5 : 10);
  if (petit * z < 4) petit = grand / 2;
  return { grand, petit };
}
function dessineRegle(cv, horiz, o, z, long, bande, souris, bout) {      // o : où est le zéro de la page le long de la règle (px d'écran) ; bande : ce que couvre l'objet choisi ; bout : la largeur ou la hauteur de la page
  const dpr = window.devicePixelRatio || 1, W = horiz ? long : EP_REGLE, H = horiz ? EP_REGLE : long, vus = [];
  if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext("2d");
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = "#12101a"; c.fillRect(0, 0, W, H);
  if (bande) { c.fillStyle = "rgba(151,129,255,.3)"; const a = o + bande[0] * z, b = o + bande[1] * z; if (horiz) c.fillRect(a, 0, b - a, H); else c.fillRect(0, a, W, b - a); }
  const { grand, petit } = pasRegle(z), debut = Math.max(0, Math.floor(-o / z / petit) * petit), fin = Math.min(bout, (long - o) / z);      // la règle ne compte que sur la page
  c.fillStyle = "#0b0a10"; const a0 = o, b0 = o + bout * z;      // hors de la page : plus sombre
  if (horiz) { if (a0 > 0) c.fillRect(0, 0, a0, H); if (b0 < W) c.fillRect(b0, 0, W - b0, H); } else { if (a0 > 0) c.fillRect(0, 0, W, a0); if (b0 < H) c.fillRect(0, b0, W, H - b0); }
  c.strokeStyle = "#57527a"; c.lineWidth = 1; c.beginPath();
  for (let v = debut; v <= fin; v += petit) {
    const p = Math.round(o + v * z) + 0.5, r = Math.round(v), t = r % grand === 0 ? EP_REGLE : r % (grand / 2) === 0 ? 9 : 5;
    if (horiz) { c.moveTo(p, EP_REGLE); c.lineTo(p, EP_REGLE - t); } else { c.moveTo(EP_REGLE, p); c.lineTo(EP_REGLE - t, p); }
  }
  c.stroke();
  c.fillStyle = "#b4afd0"; c.font = "9px -apple-system,BlinkMacSystemFont,'Helvetica Neue',Arial,sans-serif"; c.textBaseline = "top";
  for (let v = Math.max(0, Math.ceil(-o / z / grand) * grand); v <= fin; v += grand) {
    const p = Math.round(o + v * z), s = String(Math.round(v));
    vus.push(s);
    if (horiz) c.fillText(s, p + 3, 2);
    else { c.save(); c.translate(2, p + 3 + c.measureText(s).width); c.rotate(-Math.PI / 2); c.fillText(s, 0, 0); c.restore(); }      // de bas en haut, sous son trait
  }
  if (souris != null) { c.fillStyle = "#ff4fd8"; const p = Math.round(o + souris * z); if (horiz) c.fillRect(p, 0, 1, H); else c.fillRect(0, p, W, 1); }
  c.fillStyle = "#2c2840"; if (horiz) c.fillRect(0, H - 1, W, 1); else c.fillRect(W - 1, 0, 1, H);
  cv.dataset.vus = vus.join(" "); cv.dataset.pas = grand + " " + petit;      // ce qui est écrit sur la règle, pour qui veut le lire (les essais)
}
function reglesAJour() {
  if (!RG.on || !doc) return;
  const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(), W = scene.clientWidth - EP_REGLE, H = scene.clientHeight - EP_REGLE;
  const ox = f.left - s.left - EP_REGLE - win.scrollX * zoom, oy = f.top - s.top - EP_REGLE - win.scrollY * zoom;
  const es = mode === "edit" && !jadis ? sels.map(trouve).filter(Boolean) : [], r = es.length ? union(es.map(rectPage)) : null;
  const q = jalonChoisi(), m = sourisPage && mode === "edit" ? sourisPage : null;
  const lp = largePage(), hp = hautPage();
  const sig = [zoom, ox, oy, W, H, lp, hp, r ? [r.l, r.r, r.t, r.b] : 0, m ? [m.x, m.y] : 0, window.devicePixelRatio, q ? q.axe + q.x : 0].join();
  if (sig === sigRegles) return;
  sigRegles = sig;
  dessineRegle(regleX, true, ox, zoom, W, r ? [r.l, r.r] : null, q && q.axe === "v" ? q.x : m ? m.x : null, lp);
  dessineRegle(regleY, false, oy, zoom, H, r ? [r.t, r.b] : null, q && q.axe === "h" ? q.x : m ? m.y : null, hp);
}
function jalonsAJour() {              // les repères et la grille, par-dessus la page
  const montre = !!doc && mode === "edit" && !jadis && !fenId, G = montre && grille().on ? grille() : null, L = montre && RG.on ? jalons() : [], M = montre ? Marges.aMontrer() : null;      // pas pendant qu'on compose une fenêtre surgissante : elle tient à l'écran, pas à la page
  const allume = !!RG.on || !!grille().on || !!RG.marges;      // le bouton 📏 dit si quelque chose est montré (la grille dépend de la version et de l'appareil)
  if (allume !== allumeRegles) { allumeRegles = allume; $("#regles").classList.toggle("on", allume); }
  let sig = "";
  if (montre && (G || M || L.length)) {
    const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect();
    sig = JSON.stringify([zoom, f.left - s.left, f.top - s.top, f.width, f.height, win.scrollX, win.scrollY, largePage(), G, L.map(q => [q.k, q.axe, q.i, q.x]), sel ? 0 : jalonSel, RG.verrou, M]);
  }
  if (sig === sigJalons) return;
  sigJalons = sig; voileJalons.textContent = "";
  if (!sig) return;
  const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(), ox = f.left - s.left - win.scrollX * zoom, oy = f.top - s.top - win.scrollY * zoom;
  if (G) colonnes().forEach(c => { const d = document.createElement("i"); d.className = "colonne"; d.style.cssText = `left:${ox + c.l * zoom}px;width:${(c.r - c.l) * zoom}px;top:${f.top - s.top}px;height:${f.height}px`; voileJalons.appendChild(d); });
  if (M) Marges.dessine(M, ox, oy, f.top - s.top, f.height);
  L.forEach((q, n) => {
    const d = document.createElement("i"), ici = !sel && jalonSel && jalonSel.k === q.k && jalonSel.axe === q.axe && jalonSel.i === q.i;
    d.className = "jalon " + q.axe + (q.tous ? " tous" : "") + (ici ? " on" : "") + (RG.verrou ? " fixe" : "");
    d.dataset.axe = q.axe; d.dataset.x = q.x; d.dataset.n = n;
    d.title = `Repère ${q.axe === "v" ? "vertical" : "horizontal"} à ${Math.round(q.x)} px${q.tous ? ", sur toutes les pages" : ""}${RG.verrou ? " (repères verrouillés)" : " : glisser pour le déplacer, hors de la page pour le retirer"}`;
    const p = (q.axe === "v" ? ox : oy) + q.x * zoom, a = q.axe === "v" ? f.left - s.left : f.top - s.top, b = q.axe === "v" ? f.right - s.left : f.bottom - s.top;
    if (p < a - 1 || p > b + 1) return;      // hors de ce qu'on voit de la page : rien à montrer
    if (q.axe === "v") d.style.cssText = `left:${p}px;top:${f.top - s.top}px;bottom:auto;height:${f.height}px`;      // le trait s'arrête aux bords de la page affichée
    else d.style.cssText = `top:${p}px;left:${f.left - s.left}px;right:auto;width:${f.width}px`;
    d.addEventListener("mousedown", ev => { if (ev.button || RG.verrou) return; if (sel || sels.length) choisit(null); jalonSel = { k: q.k, axe: q.axe, i: q.i }; gesteJalon(ev); });
    voileJalons.appendChild(d);
  });
}
(function boucleRegles() {
  try { reglesAJour(); jalonsAJour(); } catch (e) {}
  requestAnimationFrame(boucleRegles);
})();

/* ---------- les gestes ---------- */
function gesteJalon(ev, regle) {      // regle : "x" (on part de la règle du haut), "y" (de celle de gauche) ; sans elle, on tient le repère choisi
  ev.preventDefault(); ev.stopPropagation();
  let J = regle ? null : jalonChoisi(), bouge = false;
  const x0 = ev.clientX, y0 = ev.clientY, axeTire = regle === "x" ? "h" : "v";
  const lieu = (axe, e) => { const f = frame.getBoundingClientRect(); return axe === "v" ? (e.clientX - f.left) / zoom + win.scrollX : (e.clientY - f.top) / zoom + win.scrollY; };
  const dehors = (axe, e) => { const f = frame.getBoundingClientRect(); return axe === "v" ? e.clientX < f.left || e.clientX > f.right : e.clientY < f.top || e.clientY > f.bottom; };
  bouclier.hidden = false; bouclier.style.cursor = (J ? J.axe : axeTire) === "v" ? "col-resize" : "row-resize";
  tientJ = true;                      // poser puis glisser : un seul geste à annuler
  const mv = e => {
    if (!bouge && Math.hypot(e.clientX - x0, e.clientY - y0) < 3) return;
    bouge = true;
    if (!J) { if (dehors(axeTire, e)) return; J = poseJalon(axeTire, lieu(axeTire, e)); if (!J) return; }      // sorti de la règle : le repère naît sous la souris
    let x = lieu(J.axe, e); if (e.shiftKey) x = Math.round(x / 10) * 10;      // Maj : de 10 en 10
    bougeJalon(J, x);
    const p = sourisScene(e);
    bulle = { x: p.x, y: p.y, t: dehors(J.axe, e) ? "Lâcher ici retire le repère" : Math.round(J.x) + " px" };
  };
  const up = e => {
    window.removeEventListener("mousemove", mv, true); window.removeEventListener("mouseup", up, true);
    bouclier.hidden = true; bulle = null; tientJ = false;
    if (J && bouge && dehors(J.axe, e)) retireJalon(J);
    else if (!J && regle && !bouge) { const axe = regle === "x" ? "v" : "h"; if (!dehors(axe, e)) poseJalon(axe, lieu(axe, e)); }      // un clic sur une règle : un repère à cette graduation
    gardeRegles(); peint();
  };
  window.addEventListener("mousemove", mv, true); window.addEventListener("mouseup", up, true);
}
function toucheJalon(e) {             // le clavier, quand un repère est choisi ; rend vrai si la touche était pour lui
  const q = jalonChoisi(); if (!q) return false;
  if (e.key === "Escape") { fermeMenu(); jalonSel = null; sigJalons = "?"; peint(); return true; }
  if (RG.verrou) return false;
  if (e.key === "Backspace" || e.key === "Delete") { retireJalon(q); peint(); return true; }
  const d = { v: { ArrowLeft: -1, ArrowRight: 1 }, h: { ArrowUp: -1, ArrowDown: 1 } }[q.axe][e.key];
  if (!d || e.metaKey || e.ctrlKey) return false;
  bougeJalon(q, q.x + d * (e.shiftKey ? 10 : 1)); gardeRegles(); champsJalon();
  return true;
}
function habilleRegles() {            // les règles se montrent ou se cachent : la page leur laisse la place
  document.body.classList.toggle("regles", !!RG.on);
  taille(); signature = ""; sigRegles = sigJalons = "?";
}
function basculeRegles(quoi) {        // "on" (Maj+R), "grille" (Maj+G), "marges" (Maj+M), "verrou", "obj", "rep", "avert"
  if (quoi === "grille") { const g = grille(true); g.on = !g.on; dit(g.on ? "Grille de colonnes montrée : les objets s'y aimantent" : "Grille de colonnes cachée"); }
  else { RG[quoi] = !RG[quoi]; if (quoi === "on") { if (!RG.on) jalonSel = null; dit(RG.on ? "Règles et repères montrés (Maj+R les cache)" : "Règles et repères cachés : vos repères sont gardés"); }
    if (quoi === "marges") dit(RG.marges ? "Marges du site montrées (Maj+M les cache)" : "Marges du site cachées"); }
  gardeRegles(); habilleRegles(); peint();
}
function milieuVu() {                 // le milieu de ce qu'on voit de la page, pour y poser un repère
  return { x: Math.round(win.scrollX + largePage() / 2), y: Math.round(win.scrollY + Math.min(win.innerHeight, scene.clientHeight / zoom) / 2) };
}
function menuRegles(x, y, ici) {      // le menu « Affichage » (bouton 📏, coin des règles) ; ici : un point de la page où poser un repère
  const ok = v => (v ? "✓ " : "\u2003 "), edit = jalonsPermis(), m = doc ? ici || milieuVu() : { x: 0, y: 0 };
  ouvreMenu(x, y, [{ l: ok(RG.on) + "Règles et repères", k: "Maj+R", f: () => basculeRegles("on") }, { l: ok(grille().on) + "Grille de colonnes", k: "Maj+G", f: () => basculeRegles("grille") }, { l: ok(RG.marges) + "Marges du site", k: "Maj+M", f: () => basculeRegles("marges") },
    { l: ok(RG.verrou) + "Verrouiller les repères", f: () => basculeRegles("verrou") }, "-",
    { l: ok(RG.obj) + "S'aimanter aux objets", f: () => basculeRegles("obj") }, { l: ok(RG.rep) + "S'aimanter aux repères, aux marges et à la grille", f: () => basculeRegles("rep") }, "-",
    { l: "Poser un repère vertical" + (ici ? " ici" : ""), off: !edit, f: () => { poseJalon("v", m.x); peint(); } }, { l: "Poser un repère horizontal" + (ici ? " ici" : ""), off: !edit, f: () => { poseJalon("h", m.y); peint(); } },
    { l: "Effacer les repères de cette page", off: !edit, f: effaceJalons }, { l: "Régler les marges, la grille et les repères…", off: !edit, f: () => { if (sel || sels.length) choisit(null); jalonSel = null; plisG.regles = plisG.sitemarges = true; peint(); const g = $('[data-g="sitemarges"]', panneau); if (g) g.scrollIntoView({ block: "nearest" }); } }]);
}

/* ---------- le volet de droite ---------- */
function groupeRegles() {             // le groupe « Règles, repères et grille », quand rien n'est choisi
  const g = grille(), L = jalons(), ou = NOMS_APPAREIL[appareil];
  const coche = (k, t, v, aide) => `<div class="rang seul"${aide ? ` title="${esc(aide)}"` : ""}><label><input type="checkbox" data-rg="${k}"${v ? " checked" : ""}> ${t}</label></div>`;
  const ligne = (q, i) => `<div class="rang jl"><label>${q.axe === "v" ? "Vertical" : "Horizontal"}${q.tous ? " ✱" : ""}</label><div class="duo"><input type="number" data-rgj="${i}" value="${Math.round(q.x)}" min="0" title="Sa place, en pixels depuis ${q.axe === "v" ? "le bord gauche" : "le haut"} de la page"><span class="petit">px</span><button data-rgc="${i}" title="Choisir ce repère">◎</button><button data-rgx="${i}" title="Retirer ce repère">✕</button></div></div>`;
  const nb = (k, t, v, plus) => `<div class="rang"><label>${t}</label><div class="duo"><input type="number" data-rgg="${k}" value="${v}" ${plus}><span class="petit">${k === "n" ? "" : "px"}</span></div></div>`;
  return groupe("regles", "Règles, repères et grille", `${coche("on", "Montrer les règles et les repères <span class=\"petit\">(Maj+R)</span>", RG.on)}
    <p class="petit">Tirer un repère depuis une règle, ou cliquer sur une règle. Le glisser le déplace, le lâcher hors de la page le retire. Rien de tout cela ne paraît sur le site.</p>
    <h3>Repères de cette page <span class="petit">(${ou})</span></h3>
    ${L.map(ligne).join("") || `<p class="petit">Aucun repère pour l'instant.</p>`}
    ${L.some(q => q.tous) ? `<p class="petit">✱ : sur toutes les pages.</p>` : ""}
    <div class="outils"><button data-rga="v">＋ Vertical</button><button data-rga="h">＋ Horizontal</button></div>
    ${coche("verrou", "Verrouiller les repères", RG.verrou, "Les repères ne se prennent plus à la souris : on ne les déplace pas par mégarde")}
    ${L.some(q => !q.tous) ? `<div class="outils"><button data-rga="efface">Effacer ceux de cette page</button></div>` : ""}
    <h3>Grille de colonnes <span class="petit">(${ou})</span></h3>
    ${coche("grille", "Montrer la grille <span class=\"petit\">(Maj+G)</span>", g.on)}
    ${nb("n", "Colonnes", g.n, 'min="1" max="24"')}${nb("e", "Écart", g.e, 'min="0"')}${nb("m", "Marges", g.m, 'min="0"')}${nb("l", "Largeur max.", g.l || "", 'min="0" placeholder="toute"')}
    <div class="rang"><label>Toutes faites</label><div class="segs">${(appareil === "d" ? [["12", "12 col."], ["6", "6"], ["3", "3"], ["2", "2"]] : appareil === "t" ? [["8", "8 col."], ["4", "4"], ["3", "3"], ["2", "2"]] : [["4", "4 col."], ["2", "2"], ["1", "1"]]).map(o => `<button data-rgp="${o[0]}">${o[1]}</button>`).join("")}</div></div>
    <p class="petit">La grille vaut pour toutes les pages de cette version du site.</p>
    <h3>Aimantation</h3>
    ${coche("obj", "Aux autres objets", RG.obj, "Bords, milieux et écarts égaux des objets et des zones voisines")}${coche("rep", "Aux repères, aux marges et à la grille", RG.rep)}
    <p class="petit">⌘ enfoncé pendant qu'on glisse : sans aucun aimant.</p>`);
}
function peintJalon() {               // le volet, quand un repère est choisi
  const q = jalonChoisi(); if (!q) return;
  const v = q.axe === "v";
  panneau.innerHTML = `<div class="entete"><span class="ic">${v ? "│" : "─"}</span><div><b>Repère ${v ? "vertical" : "horizontal"}</b><small>une aide de travail : il ne paraît pas sur le site</small></div></div>
    <div class="bloc"><div class="rang"><label>Place</label><div class="duo"><input type="number" data-rgj="sel" value="${Math.round(q.x)}" min="0"><span class="petit">px depuis ${v ? "le bord gauche" : "le haut"} de la page</span></div></div>
    ${v ? `<div class="rang" title="Sur un écran plus large que 1280 px, la page est plus large dans l'appli : le repère suit ce bord-là"><label>Il suit</label><div class="segs">${[["g", "⇤", "Le bord gauche de la page"], ["c", "↔", "Le milieu de la page, comme le contenu centré du site"], ["d", "⇥", "Le bord droit de la page"]].map(o => `<button data-rgn="${o[0]}" class="${(q.j.a || "c") === o[0] ? "on" : ""}" title="${o[2]}">${o[1]}</button>`).join("")}</div></div>` : ""}
    <div class="rang seul"><label><input type="checkbox" data-rgt${q.tous ? " checked" : ""}> Sur toutes les pages de cette version</label></div>
    <div class="outils"><button data-rga="retire"${RG.verrou ? " disabled" : ""}>Retirer ce repère (⌫)</button><button data-rga="lache">Tous les repères…</button></div>
    <p class="petit">Glisser le repère pour le déplacer (Maj : de 10 en 10), ou les flèches du clavier (Maj : par 10). Le lâcher hors de la page le retire.${RG.verrou ? " Les repères sont verrouillés : le cadenas se lève dans « Tous les repères… »." : ""}</p></div>`;
  brancheRegles();
}
function champsJalon() { const q = jalonChoisi(), i = $('[data-rgj="sel"]', panneau); if (q && i && document.activeElement !== i) i.value = Math.round(q.x); }
function brancheRegles() {            // les cases et les boutons des deux volets ci-dessus
  const q = s => panneau.querySelectorAll(s), L = jalons();
  q("[data-rg]").forEach(i => i.onchange = () => basculeRegles(i.dataset.rg));
  q("[data-rgj]").forEach(i => {
    const j = i.dataset.rgj === "sel" ? jalonChoisi() : L[+i.dataset.rgj];
    const pose = () => { if (j && i.value !== "" && isFinite(+i.value)) bougeJalon(j, +i.value); };
    i.oninput = pose; i.onchange = () => { pose(); gardeRegles(); if (j) i.value = Math.round(j.x); };
  });
  q("[data-rgc]").forEach(b => b.onclick = () => { const j = L[+b.dataset.rgc]; jalonSel = { k: j.k, axe: j.axe, i: j.i }; if (!RG.on) { RG.on = true; gardeRegles(); habilleRegles(); } voitJalon(j); peint(); });
  q("[data-rgx]").forEach(b => b.onclick = () => { retireJalon(L[+b.dataset.rgx]); peint(); });
  q("[data-rga]").forEach(b => b.onclick = () => {
    const a = b.dataset.rga, m = milieuVu();
    if (a === "v" || a === "h") { poseJalon(a, a === "v" ? m.x : m.y); peint(); }
    else if (a === "efface") effaceJalons();
    else if (a === "retire") { retireJalon(); peint(); }
    else if (a === "lache") { jalonSel = null; plisG.regles = true; sigJalons = "?"; peint(); }
  });
  q("[data-rgg]").forEach(i => i.onchange = () => {
    const g = grille(true), k = i.dataset.rgg, v = Math.round(+i.value) || 0;
    g[k] = k === "n" ? Math.max(1, Math.min(24, v || 1)) : Math.max(0, v);
    if (!g.on) g.on = true;             // on règle la grille : on veut la voir
    gardeRegles(); habilleRegles();
    i.value = k === "l" && !g.l ? "" : g[k];      // le volet n'est pas repeint : le clic qui a fait quitter la case (une autre case, un bouton) n'est pas perdu
    const c = $('[data-rg="grille"]', panneau); if (c) c.checked = true;
  });
  q("[data-rgp]").forEach(b => b.onclick = () => { const g = grille(true), n = +b.dataset.rgp; Object.assign(g, copie(GRILLE0[appareil]), { on: true, n, e: n === 1 ? 0 : GRILLE0[appareil].e }); gardeRegles(); habilleRegles(); peint(); });
  q("[data-rgn]").forEach(b => b.onclick = () => { const j = jalonChoisi(); if (j) { ancreJalon(j, b.dataset.rgn); peint(); } });
  q("[data-rgt]").forEach(i => i.onchange = () => { const j = jalonChoisi(); if (j) { partoutJalon(j, i.checked); peint(); } });
}
function voitJalon(q) {               // fait défiler la page jusqu'à un repère horizontal qu'on ne voit pas
  if (q.axe !== "h" || !win) return;
  if (q.x < win.scrollY || q.x > win.scrollY + win.innerHeight) win.scrollTo({ top: Math.max(0, q.x - win.innerHeight / 2), behavior: "instant" });
}

/* ---------- branchements ---------- */
const jalonsPermis = () => !!doc && mode === "edit" && !jadis && !fenId;      // là où les repères se montrent, on peut en poser
regleX.addEventListener("mousedown", ev => { if (!ev.button && jalonsPermis()) gesteJalon(ev, "x"); });
regleY.addEventListener("mousedown", ev => { if (!ev.button && jalonsPermis()) gesteJalon(ev, "y"); });
voileJalons.addEventListener("contextmenu", ev => {      // clic droit sur un repère : le retirer, le mettre sur toutes les pages
  const d = ev.target.closest ? ev.target.closest(".jalon") : null, q = d ? jalons()[+d.dataset.n] : null;
  if (!q) return;
  ev.preventDefault();
  if (sel || sels.length) choisit(null);
  jalonSel = { k: q.k, axe: q.axe, i: q.i }; sigJalons = "?"; peint();
  ouvreMenu(ev.clientX, ev.clientY, [{ l: "Retirer ce repère", k: "⌫", f: () => { retireJalon(); peint(); } },
    { l: (q.tous ? "✓ " : "\u2003 ") + "Sur toutes les pages de cette version", f: () => { const j = jalonChoisi(); if (j) { partoutJalon(j, !j.tous); peint(); } } }, "-",
    { l: "Verrouiller les repères", f: () => basculeRegles("verrou") }, { l: "Effacer les repères de cette page", f: effaceJalons }]);
});
[regleX, regleY].forEach(c => c.addEventListener("contextmenu", ev => { ev.preventDefault(); menuRegles(ev.clientX, ev.clientY); }));
coinRegles.onclick = () => { const r = coinRegles.getBoundingClientRect(); menuRegles(r.left, r.bottom + 4); };
$("#regles").onclick = () => { const r = $("#regles").getBoundingClientRect(); menuRegles(r.left, r.bottom + 6); };
frame.addEventListener("load", () => {     // où est la souris dans la page : les règles le montrent
  try {
    const d = frame.contentDocument, w = frame.contentWindow;
    d.addEventListener("mousemove", e => { sourisPage = { x: Math.round(e.clientX + w.scrollX), y: Math.round(e.clientY + w.scrollY) }; }, true);
    d.addEventListener("mouseleave", e => { if (e.target === d || e.target === d.documentElement) sourisPage = null; }, true);      // quitter la page, pas un dessin animé qui file sous la souris
  } catch (e) {}
  sigRegles = sigJalons = "?";
});
[regleX, regleY, voileJalons].forEach(c => c.addEventListener("wheel", ev => { if (doc) win.scrollBy({ top: ev.deltaY / zoom, left: ev.deltaX / zoom, behavior: "instant" }); }, { passive: true }));      // la molette au-dessus d'une règle ou d'un repère fait défiler la page, comme au-dessus de la page
document.body.classList.toggle("regles", !!RG.on);
