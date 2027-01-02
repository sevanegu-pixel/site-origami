/* Origami Atelier : repères automatiques. Quand on déplace ou redimensionne un objet, il s'aimante
   aux bords et au milieu des autres objets et des zones qui le contiennent, et aux écarts égaux ;
   et aux repères posés à la main et aux colonnes de la grille (regles.js), qui ne comptent que sur un axe (axe : "x" ou "y"). */
"use strict";
let aimants = null;
function prepareAimants(exclus) {     // relève, au début d'un geste, ce à quoi l'objet pourra s'aligner
  const rects = [], H = win.innerHeight, vus = new Set();
  const dedans = e => exclus.some(x => x === e || x.contains(e));
  const prend = (e, zone) => {
    const r = rectNet(e);
    if (r.width < 6 || r.height < 6 || r.bottom < -H || r.top > 2 * H) return;
    rects.push({ l: r.left + win.scrollX, t: r.top + win.scrollY, r: r.right + win.scrollX, b: r.bottom + win.scrollY, zone });
  };
  const F = fenBoite();               // une fenêtre surgissante est ouverte : on ne s'aligne qu'à ce qu'elle contient, pas à la page qui est derrière
  if (RG.obj) {                       // l'aimantation aux objets se coupe dans le menu des règles
    (F || doc.body).querySelectorAll("*").forEach(e => { if (!dedans(e) && estObjet(e)) prend(e, false); });
    exclus.forEach(x => {             // les zones qui contiennent l'objet : leurs bords et leur milieu
      for (let p = zoneDe(x); p && p !== doc.documentElement && !(F && p === doc.body); p = p.parentElement) if (!vus.has(p) && p.tagName !== "MEP-C") { vus.add(p); prend(p, true); }
    });
  }
  if (RG.obj) Zones.aimants(exclus).forEach(r => rects.push(r));      // les bords des onglets, des volets, des blocs où l'on peut le poser (zones.js)
  aimantsRegles().forEach(r => rects.push(r));      // les repères posés et la grille de colonnes
  aimants = { rects };
}
function aimante(m, quoi) {           // m : le cadre de l'objet tel que la souris le place ; rend le rattrapage et les traits à montrer
  const res = { dx: 0, dy: 0, lignes: [] };
  if (!aimants || !doc) return res;
  const seuil = 5 / zoom, X = quoi ? quoi.x : ["l", "c", "r"], Y = quoi ? quoi.y : ["t", "m", "b"];
  const val = (r, k) => k === "l" ? r.l : k === "r" ? r.r : k === "c" ? (r.l + r.r) / 2 : k === "t" ? r.t : k === "b" ? r.b : (r.t + r.b) / 2;
  let bx = null, by = null;
  aimants.rects.forEach(c => {
    const avance = c.fort ? seuil + 1 : 0;      // un repère posé à la main, à portée, passe avant tout autre alignement
    if (c.axe !== "y") X.forEach(k => (c.bords ? k === "c" ? [] : ["l", "r"] : ["l", "c", "r"]).forEach(j => { const d = val(c, j) - val(m, k), p = Math.abs(d) + (k === j ? 0 : 0.7) - avance; if (Math.abs(d) <= seuil && (!bx || p < bx.p)) bx = { d, p, v: val(c, j) }; }));      // une colonne de la grille : ses bords, pour les bords de l'objet
    if (c.axe !== "x") Y.forEach(k => ["t", "m", "b"].forEach(j => { const d = val(c, j) - val(m, k), p = Math.abs(d) + (k === j ? 0 : 0.7) - avance; if (Math.abs(d) <= seuil && (!by || p < by.p)) by = { d, p, v: val(c, j) }; }));
  });
  const w = m.r - m.l, h = m.b - m.t;
  if (!quoi) {                        // écarts égaux avec les voisins, quand aucun bord ne s'aligne
    const ecart = (a1, a2, b1, b2, taille, pos) => {      // a1/a2 : début et fin sur l'axe du déplacement ; b1/b2 : sur l'autre axe
      const rang = aimants.rects.filter(c => !c.zone && !c.axe && c[b2] > m[b1] + 2 && c[b1] < m[b2] - 2);
      const avant = rang.filter(c => c[a2] <= pos + seuil).sort((p, q) => q[a2] - p[a2]), apres = rang.filter(c => c[a1] >= pos + taille - seuil).sort((p, q) => p[a1] - q[a1]);
      const G = avant[0], D = apres[0], traits = [];
      const milieu = (p, q) => (Math.max(p[b1], q[b1]) + Math.min(p[b2], q[b2])) / 2;
      let cible = null;
      if (G && D && Math.abs((G[a2] + D[a1] - taille) / 2 - pos) <= seuil) { cible = (G[a2] + D[a1] - taille) / 2; const e = Math.round(cible - G[a2]); traits.push([G[a2], cible, milieu(G, m), e], [cible + taille, D[a1], milieu(D, m), e]); }
      else if (G && avant[1] && avant[1][a2] < G[a1]) { const e = G[a1] - avant[1][a2]; if (Math.abs(G[a2] + e - pos) <= seuil) { cible = G[a2] + e; traits.push([avant[1][a2], G[a1], milieu(avant[1], G), Math.round(e)], [G[a2], cible, milieu(G, m), Math.round(e)]); } }
      else if (D && apres[1] && apres[1][a1] > D[a2]) { const e = apres[1][a1] - D[a2]; if (Math.abs(D[a1] - e - taille - pos) <= seuil) { cible = D[a1] - e - taille; traits.push([D[a2], apres[1][a1], milieu(apres[1], D), Math.round(e)], [cible + taille, D[a1], milieu(D, m), Math.round(e)]); } }
      return cible == null ? null : { d: cible - pos, traits };
    };
    if (!bx) { const e = ecart("l", "r", "t", "b", w, m.l); if (e) { res.dx = e.d; e.traits.forEach(t => res.lignes.push({ y: t[2], a: t[0], b: t[1], ecart: t[3] })); } }
    if (!by) { const e = ecart("t", "b", "l", "r", h, m.t); if (e) { res.dy = e.d; e.traits.forEach(t => res.lignes.push({ x: t[2], a: t[0], b: t[1], ecart: t[3] })); } }
  }
  if (bx) res.dx = bx.d;
  if (by) res.dy = by.d;
  const f = { l: m.l + res.dx, r: m.r + res.dx, t: m.t + res.dy, b: m.b + res.dy }, haut = win.scrollY, bas = win.scrollY + win.innerHeight;
  if (bx) {                           // le trait va d'un bout à l'autre de tout ce qui est aligné dessus
    let a = f.t, b = f.b;
    aimants.rects.forEach(c => { if (!c.axe && ["l", "c", "r"].some(j => Math.abs(val(c, j) - bx.v) < 0.6)) { a = Math.min(a, c.t); b = Math.max(b, c.b); } });
    res.lignes.push({ x: bx.v, a: Math.max(a, haut), b: Math.min(b, bas) });
  }
  if (by) {
    let a = f.l, b = f.r;
    aimants.rects.forEach(c => { if (!c.axe && ["t", "m", "b"].some(j => Math.abs(val(c, j) - by.v) < 0.6)) { a = Math.min(a, c.l); b = Math.max(b, c.r); } });
    res.lignes.push({ y: by.v, a, b });
  }
  return res;
}
