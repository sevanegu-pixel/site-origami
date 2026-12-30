/* Origami Atelier : les lignes ajoutées.
   Leur cadre suit leur dessin : dès qu'un point bouge, s'ajoute ou s'en va, que la courbe change, il est ajusté autour d'elles, sans
   qu'elles bougent à l'écran (recadreLigne). Leurs points restent notés de 0 à 100 dans ce cadre, qui a sa taille sur chaque appareil.
   Sur la page, une ligne s'attrape sur son tracé, élargi par un trait invisible que seul l'éditeur pose (prisesLignes) : le vide de son
   cadre laisse atteindre ce qui est dessous. Une fois choisie, un clic sur son tracé y pose un point ; un double-clic sur un point le retire.
   Le dessin (courbe, tremblé, sortes de trait) : moteur.js. */
"use strict";
const LIGNE_MINCE = 8;                // l'épaisseur du cadre d'une ligne toute droite, en pixels
const PRISE = 24;                     // la largeur où une ligne s'attrape, en pixels de l'écran
const CSS_EDITION_LIGNE = `html:not(.mep-edit) .mep-prise{display:none}html.mep-edit mep-a[data-type="ligne"]{pointer-events:none!important}`
  + `html.mep-edit .mep-prise{fill:none!important;stroke:transparent!important;stroke-width:max(calc(${PRISE}px / var(--mep-zoom,1)),calc(var(--ep,4px) + 14px))!important;pointer-events:stroke!important}`;
const estLigne = s => (ajoutDe(s) || {}).type === "ligne";

/* ---------- le cadre suit le dessin ---------- */
function penteDe(g) {                 // ce que la rotation, l'échelle, le miroir et l'inclinaison d'un objet font d'un écart (x, y) compté dans son cadre : [a, b, c, d], pour (a x + c y ; b x + d y)
  const [sx, sy] = echelles(g || {}), r = v => (v || 0) * Math.PI / 180, c = Math.cos(r(g.rot)), n = Math.sin(r(g.rot)), kx = Math.tan(r(g.incx)), ky = Math.tan(r(g.incy));
  return [c * sx - n * sy * ky, n * sx + c * sy * ky, c * sx * kx - n * sy, n * sx * kx + c * sy];
}
function tenuDe(g) {                  // le côté du cadre depuis lequel sa place est comptée : -0,5 à gauche (en haut), 0 au milieu, 0,5 à droite (en bas)
  const f = FIXES[g.fixe], de = v => v === "g" || v === "h" ? -0.5 : v === "d" || v === "b" ? 0.5 : 0;
  return f ? [de(f[1]), de(f[0])] : [-0.5, g.pied ? 0.5 : -0.5];
}
function cadreLigne(g, F) {           // la place et la taille du nouveau cadre F (en % de l'ancien : gauche, haut, droite, bas) sur un appareil, pour que rien ne bouge
  const w = (F[2] - F[0]) / 100 * g.w, h = (F[3] - F[1]) / 100 * g.h, u = ((F[0] + F[2]) / 2 - 50) / 100 * g.w, v = ((F[1] + F[3]) / 2 - 50) / 100 * g.h;
  const [a, b, c, d] = penteDe(g), [tx, ty] = tenuDe(g);
  return { w, h, x: (g.x || 0) + a * u + c * v + tx * (w - g.w), y: (g.y || 0) + b * u + d * v + ty * (h - g.h) };
}
const etatLigne = s => ({ d: copie(P.el[s].d), t: P.el[s].t && copie(P.el[s].t), m: copie(P.el[s].m), pts: ajoutDe(s).data.pts.map(p => p.slice()) });
function recadreLigne(s, depuis, pts) {      // depuis : l'état (etatLigne) où pts est compté ; d'office, celui d'aujourd'hui. Rend vrai si le cadre a changé
  const a = ajoutDe(s), it = P.el[s]; if (!a || a.type !== "ligne" || !it) return false;
  const B = depuis || etatLigne(s), qs = placesDe(it).filter(q => B[q] && B[q].w > 0 && B[q].h > 0); pts = pts || B.pts;
  if (!qs.length || pts.length < 2) { a.data.pts = pts; return false; }
  const moi = qs.includes(appareil) ? appareil : qs[0], G = B[moi];
  const [x0, y0, x1, y1] = boiteLigne(Object.assign({}, a.data, { pts }));
  const etendue = (u0, u1, k) => Math.max(u1 - u0, ...qs.map(q => LIGNE_MINCE / B[q][k] * 100));      // une ligne toute droite garde un peu d'épaisseur, sur tous les appareils
  const W = Math.max(1, Math.round(etendue(x0, x1, "w") / 100 * G.w)), H = Math.max(1, Math.round(etendue(y0, y1, "h") / 100 * G.h));
  const F = (cx, cy) => { const l = W / G.w * 50, t = H / G.h * 50; return [cx - l, cy - t, cx + l, cy + t]; };
  let cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, r = cadreLigne(G, F(cx, cy));
  const ex = Math.round(r.x) - r.x, ey = Math.round(r.y) - r.y, [m0, m1, m2, m3] = penteDe(G), D = m0 * m3 - m1 * m2;      // des pixels entiers sur l'appareil en cours : le cadre se décale d'un rien, le dessin reste en place
  if (Math.abs(D) > 1e-6) { cx += (m3 * ex - m2 * ey) / D / G.w * 100; cy += (m0 * ey - m1 * ex) / D / G.h * 100; }
  const f = F(cx, cy), juste = Math.abs(f[0]) * G.w < 50 && Math.abs(f[1]) * G.h < 50 && W === G.w && H === G.h;
  if (juste && !depuis) return false;      // à moins d'un demi-pixel : le cadre suit déjà le dessin
  qs.forEach(q => {
    const c = cadreLigne(B[q], f), n = q === moi ? v => Math.round(v) : v => +v.toFixed(1), g = it[q];
    g.w = Math.max(1, n(c.w)); g.h = Math.max(1, n(c.h)); if (g.hp) g.hl = g.w;
    [["x", c.x], ["y", c.y]].forEach(([k, v]) => { if (n(v)) g[k] = n(v); else delete g[k]; });
  });
  a.data.pts = pts.map(p => [+((p[0] - f[0]) / (f[2] - f[0]) * 100).toFixed(3), +((p[1] - f[1]) / (f[3] - f[1]) * 100).toFixed(3)]);
  return true;
}
function recadreAnciennes() {         // les lignes posées avant que le cadre suive le dessin : il est ajusté à l'ouverture de la page, rien ne bouge
  let n = 0; P.aj.forEach(a => { const s = cleAjout(a); if (a.type === "ligne" && P.el[s] && trouve(s) && recadreLigne(s)) n++; });
  if (n) { rendu(); valide(); peint(); }
}
function regleLigne(s, a, k) {        // un réglage de la ligne vient de changer dans le volet
  const d = a.data;
  if (/^(trait|tl|te|suite)$/.test(k) && d.tirets > 0) {      // les pointillés d'avant ces sortes de trait : des tirets, aux mêmes mesures
    const dep = d.bouts === "butt" ? 0 : +d.ep || 4;
    if (k !== "trait") { d.trait = "tirets"; if (k !== "tl") d.tl = d.tirets + dep; if (k !== "te") d.te = Math.max(0, +(d.tirets * (d.vides == null ? 1.4 : d.vides) - dep).toFixed(1)); }
    delete d.tirets; delete d.vides;
  }
  if (k === "trait") { delete d.tirets; delete d.vides; if (!/^(tirets|longs|mixte|mixte2)$/.test(d.trait)) delete d.tl; if (!d.trait || d.trait === "perso") delete d.te; if (d.trait === "perso" && !d.suite) d.suite = "12 6 2 6"; }
  if (k === "courbe" || k === "arr") recadreLigne(s);
}

/* ---------- sur la page ---------- */
let futur = null;                     // l'endroit de la ligne choisie où un clic poserait un point : { i, q, x, y }
let dejaChoisi = false;               // le premier clic d'un double-clic visait un objet déjà choisi
function prisesLignes() {
  doc.documentElement.style.setProperty("--mep-zoom", zoom);
  doc.querySelectorAll('mep-a[data-type="ligne"]>svg').forEach(v => {
    const p = v.querySelector("path"); if (!p || v.querySelector(".mep-prise")) return;
    const q = doc.createElementNS("http://www.w3.org/2000/svg", "path");
    q.setAttribute("class", "mep-prise"); q.setAttribute("d", p.getAttribute("d")); q.setAttribute("vector-effect", "non-scaling-stroke"); q.setAttribute("stroke-linecap", "round");
    q.style.setProperty("--ep", (parseFloat(p.getAttribute("stroke-width")) || 4) + "px"); v.appendChild(q);
  });
}
function vueLigne(s) {                // les points d'une ligne sur la scène : vers([x, y] de 0 à 100) → [x, y] en pixels, et l'inverse
  const e = trouve(s), p = repere(e), k = zoomDe(e), M = penteDe(geoDe(s) || {}), [a, b, c, d] = (portee(e) ? fois(matBoites(e), M) : M).map(v => v * k), D = a * d - b * c || 1, w = p.w || 1, h = p.h || 1;
  return { p, vers: q => { const x = (q[0] - 50) / 100 * w * zoom, y = (q[1] - 50) / 100 * h * zoom; return [p.cx + a * x + c * y, p.cy + b * x + d * y]; },
    depuis: (X, Y) => { const u = (X - p.cx) / zoom, v = (Y - p.cy) / zoom; return [(d * u - c * v) / D / w * 100 + 50, (a * v - b * u) / D / h * 100 + 50]; } };
}
function presDeLigne(s, X, Y) {       // le point du tracé le plus proche d'un endroit de la scène : { d : à quelle distance, i : après quel point, q : où dans le cadre, x, y : où sur la scène }
  const V = vueLigne(s), dt = ajoutDe(s).data, S = segmentsLigne(dt); let r = null;
  const voit = (i, t) => { const q = surLigne(S[i], t, dt.courbe), z = V.vers(q), l = Math.hypot(z[0] - X, z[1] - Y); if (!r || l < r.d) r = { d: l, i, t, q, x: z[0], y: z[1] }; };
  S.forEach((_, i) => { for (let k = 0; k <= 32; k++) voit(i, k / 32); });
  for (let pas = 1 / 64; r && pas > 1 / 4096; pas /= 2) { const { i, t } = r; if (t - pas > 0) voit(i, t - pas); if (t + pas < 1) voit(i, t + pas); }
  return r;
}
const surScene = e => { const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(); return [f.left - s.left + e.clientX * zoom, f.top - s.top + e.clientY * zoom]; };      // d'une souris dans la page à la scène
const toucheLigne = (s, e) => { const r = presDeLigne(s, ...surScene(e)); return !!r && r.d <= Math.max(PRISE / 2, ((+ajoutDe(s).data.ep || 4) + 14) / 2 * zoom); };
const ligneLibre = () => sels.length === 1 && estLigne(sel) && !verrou(sel) && trouve(sel);
function viseLigne(e) {               // la souris passe sur la ligne choisie : montre où un clic poserait un point
  futur = null;
  const n = ligneLibre(); if (!n || survol !== n) return;
  const r = presDeLigne(sel, ...surScene(e)); if (!r) return;
  const V = vueLigne(sel); if (ajout().data.pts.some(p => { const z = V.vers(p); return Math.hypot(z[0] - r.x, z[1] - r.y) < 12; })) return;      // un point est déjà là
  futur = r;
}
function plantePoint(e) {             // un clic, sans glisser, sur la ligne déjà choisie
  if (!ligneLibre()) return false;
  const r = presDeLigne(sel, ...surScene(e)), pts = ajout().data.pts, V = vueLigne(sel); if (!r) return false;
  if (pts.some(p => { const z = V.vers(p); return Math.hypot(z[0] - r.x, z[1] - r.y) < 8; })) return false;
  poseDansLigne(r.i, r.q); return true;
}
function retireSous(e) {              // un double-clic sur la ligne choisie, là où elle a un point
  if (!ligneLibre() || !dejaChoisi) return false;
  const [X, Y] = surScene(e), V = vueLigne(sel), l = ajout().data.pts.map(p => { const z = V.vers(p); return Math.hypot(z[0] - X, z[1] - Y); }), i = l.indexOf(Math.min(...l));
  if (l[i] > PRISE / 2) return false;
  retirePoint(i); return true;
}
function poseDansLigne(i, q) {
  const B = etatLigne(sel); B.pts.splice(i + 1, 0, q);
  recadreLigne(sel, B, B.pts); futur = null; rendu(); valide(); peint();
}
function retirePoint(i) {
  const B = etatLigne(sel); if (B.pts.length < 3) { dit("Une ligne garde au moins deux points"); return; }
  B.pts.splice(i, 1); recadreLigne(sel, B, B.pts); rendu(); valide(); peint();
}
function pointEnPlus() {              // le bouton du volet : un point au milieu du plus long morceau, tiré un peu de côté pour qu'on le voie
  const pts = ajout().data.pts, V = vueLigne(sel), z = pts.map(V.vers); let m = -1, k = 0;
  for (let i = 1; i < z.length; i++) { const l = Math.hypot(z[i][0] - z[i - 1][0], z[i][1] - z[i - 1][1]); if (l > m) { m = l; k = i - 1; } }
  const [a, b] = [z[k], z[k + 1]], l = m || 1, pas = Math.min(24, l / 5);
  poseDansLigne(k, V.depuis((a[0] + b[0]) / 2 - (b[1] - a[1]) / l * pas, (a[1] + b[1]) / 2 + (b[0] - a[0]) / l * pas));
}
function tirePoint(ev, i) {           // glisser un point : il s'aligne sur ses voisins et sur les autres objets (⌘ : non) ; Maj : tout droit depuis son voisin
  if (ev.button) return;
  if (ev.detail === 2) { ev.preventDefault(); ev.stopPropagation(); if (dejaChoisi) retirePoint(i); return; }      // le premier clic de ce double-clic vient de choisir la ligne : on n'y retire rien
  dejaChoisi = true;
  const s = sel, el = trouve(s); rebase(s);
  const B = etatLigne(s), V = vueLigne(s), z0 = V.vers(B.pts[i]), voisins = [i - 1, i + 1].filter(k => B.pts[k]).map(k => V.vers(B.pts[k])); let bouge = false;
  prepareAimants([el]);
  geste(ev, (dx, dy, e) => {
    if (!bouge && Math.hypot(dx, dy) < 3) return;
    bouge = true; guides = [];
    let X = z0[0] + dx, Y = z0[1] + dy;
    if (e.shiftKey) {
      const v = voisins.map(q => [q, Math.min(Math.abs(X - q[0]), Math.abs(Y - q[1]))]).sort((p, q) => p[1] - q[1])[0][0];
      if (Math.abs(X - v[0]) < Math.abs(Y - v[1])) X = v[0]; else Y = v[1];
    } else if (!(e.metaKey || e.ctrlKey)) {
      const o = versScene(0, 0), x = (X - o.x) / zoom, y = (Y - o.y) / zoom, m = aimante({ l: x, r: x, t: y, b: y }, { x: ["l"], y: ["t"] });
      const pres = k => voisins.map(q => q[k] - (k ? Y : X)).filter(d => Math.abs(d) <= 5).sort((p, q) => Math.abs(p) - Math.abs(q))[0], vx = pres(0), vy = pres(1), lx = vx != null, ly = vy != null;      // d'aplomb ou à niveau avec le point d'à côté : cela passe avant les autres objets
      X += lx ? vx : m.dx * zoom; Y += ly ? vy : m.dy * zoom;
      guides = m.lignes.filter(l => l.x != null ? !lx : !ly);
      const G = (k, X, Y) => voisins.forEach(q => { if (Math.abs(q[k] - (k ? Y : X)) < 0.6) { const A = [(Math.min(q[0], X) - o.x) / zoom, (Math.min(q[1], Y) - o.y) / zoom], Z = [(Math.max(q[0], X) - o.x) / zoom, (Math.max(q[1], Y) - o.y) / zoom]; guides.push(k ? { y: A[1], a: A[0], b: Z[0] } : { x: A[0], a: A[1], b: Z[1] }); } });
      if (lx) G(0, X, Y); if (ly) G(1, X, Y);
    }
    const pts = B.pts.map(p => p.slice()); pts[i] = V.depuis(X, Y);
    recadreLigne(s, B, pts); rendu(); champs();
    const q = sourisScene(e), g = geoDe(s); bulle = { x: q.x, y: q.y, t: `${Math.round(g.w)} × ${Math.round(g.h)}` };
  }, () => { if (bouge && accroches([s])) rendu(); });
}
function deplacePoignee(ev) {         // la poignée ✥ : déplacer un objet trop petit ou trop fin pour bien s'attraper
  if (ev.button) return;
  const dans = e => { const f = frame.getBoundingClientRect(); return { clientX: (e.clientX - f.left) / zoom, clientY: (e.clientY - f.top) / zoom, shiftKey: e.shiftKey, metaKey: e.metaKey, ctrlKey: e.ctrlKey }; }, o = dans(ev), t = trouve(sel);
  depart = { x: o.clientX, y: o.clientY, sx: win.scrollX, sy: win.scrollY, t, cible: t, deja: true, poignee: true, bouge: false };
  geste(ev, (dx, dy, e) => { if (depart) glisse(dans(e)); }, lache);
}

function ligneDans(s, c) {            // le cadre de sélection tracé à la souris (l, t, r, b, dans la page) touche-t-il le tracé ?
  const V = vueLigne(s), o = versScene(0, 0), dt = ajoutDe(s).data;
  return segmentsLigne(dt).some(S => {
    for (let k = 0; k <= 48; k++) { const z = V.vers(surLigne(S, k / 48, dt.courbe)), x = (z[0] - o.x) / zoom, y = (z[1] - o.y) / zoom; if (x >= c.l && x <= c.r && y >= c.t && y <= c.b) return true; }
    return false;
  });
}

/* ---------- le volet ---------- */
function groupeLigne(a) {
  const d = a.data, k = tiretsLigne(d), ici = d.trait || (d.tirets > 0 ? "tirets" : ""), bouts = d.bouts === "butt" ? "butt" : d.bouts === "square" ? "square" : "round";
  const mini = t => { const r = tiretsLigne({ ep: 3, trait: t, bouts: d.bouts, suite: d.suite || "12 6 2 6", tl: t === "longs" ? 17 : 8, te: t === "points" ? 4 : t === "carres" ? 3 : 5 }); return `<svg viewBox="0 0 52 12" aria-hidden="true"><path d="M4 6H48" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="${r.bout || bouts}"${r.suite ? ` stroke-dasharray="${r.suite}"` : ""}/></svg>`; };
  return groupe("ligne", "Ligne", `${couleur("Couleur", "a.couleur")}${num("Épaisseur", "a.ep", { min: 1, max: 60, u: "px", ph: 4 })}
    <div class="rang haut"><label>Trait</label><div class="traits">${[["", "Plein"]].concat(Object.entries(TRAITS)).map(([v, nom]) => `<button data-act="traitLigne" data-v="${v}" class="${v === ici ? "on" : ""}" title="${esc(nom)}" aria-label="${esc(nom)}">${mini(v)}</button>`).join("")}</div></div>
    ${ici ? `<p class="petit">${esc(TRAITS[ici])}.</p>` : ""}
    ${/^(tirets|longs|mixte|mixte2)$/.test(ici) ? num("Longueur d'un tiret", "a.tl", { min: 1, max: 120, u: "px", ph: d.tirets > 0 && !d.trait ? d.tirets + (d.bouts === "butt" ? 0 : +d.ep || 4) : k.tl }) : ""}
    ${ici && ici !== "perso" ? num("Écart", "a.te", { min: 0, max: 120, u: "px", ph: d.tirets > 0 && !d.trait ? Math.max(0, Math.round(d.tirets * (d.vides == null ? 1.4 : d.vides) - (d.bouts === "butt" ? 0 : +d.ep || 4))) : k.te, aide: "Le vide entre deux signes" }) : ""}
    ${ici === "perso" ? champ("Suite", "a.suite", "12 6 2 6") + `<p class="petit">En pixels, chacun à son tour : un trait, un vide, un trait, un vide…</p>` : ""}
    ${/^(points|carres)$/.test(ici) ? "" : choix("Bouts", "a.bouts", [["", "Ronds"], ["butt", "Coupés net"], ["square", "Carrés"]], true)}
    ${sous("Tracé")}${coche("a.courbe", "Arrondir les angles", false, true)}${d.courbe ? num("Arrondi", "a.arr", { min: 0, max: 200, pas: 5, u: "%", ph: 100 }) : ""}
    ${num("Tremblé", "a.tremble", { min: 0, max: 20, pas: 0.5, u: "px", re: 1, aide: "Une main qui hésite : de combien le trait s'écarte" })}
    ${d.tremble > 0 ? num("Hésitations", "a.trn", { min: 2, max: 30, ph: 5, aide: "Combien d'un point au suivant" }) + `<div class="outils">${bouton("graineLigne", "Autre tremblé")}</div>` : ""}
    <div class="outils">${bouton("pointLigne", "Ajouter un point")}</div>
    <p class="petit">Sur la page : un clic sur la ligne choisie y pose un point, glisser un point jaune le déplace (il s'aligne sur ses voisins), un double-clic sur un point le retire.</p>`, true);
}
const FAITS_LIGNE = {
  traitLigne: ev => { ecrire("a.trait", ev.currentTarget.dataset.v || undefined); rendu(); valide(); peint(); },
  pointLigne: pointEnPlus,
  graineLigne: () => { ajout().data.graine = 1 + Math.floor(Math.random() * 9999); rendu(); valide(); },
};
