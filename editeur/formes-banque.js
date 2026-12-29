/* Origami Atelier : les formes de la banque (la fenêtre est dans formes.js). Chacune est un petit calcul, pas un fichier : elle marche sans
   connexion, et ses réglages (nombre de branches, creux, hasard…) la redessinent.
   Une forme : [clé, nom, mots pour la chercher, dessin(v), réglages, plus]
     dessin(v)   rend ses morceaux (formes-geo.js), dans l'unité qu'on veut : la forme est ensuite calée dans son cadre. Ou un objet { M : ses morceaux,
                 r : l'arrondi de tous ses angles, cadre : { x, y, l, h } si elle ne doit pas le remplir, trm et trn : une main qui hésite }.
     réglages    [[clé, nom, min, max, départ, pas]…] ; min « coche » : une case à cocher, max étant son départ ; min « graine » : le tirage au hasard.
     plus        t : la longueur de son grand côté en pixels, quand on la pose (240 d'office).
   VARIANTES : d'autres départs pour le même dessin, chacun avec sa tuile. */
"use strict";
const FormesBanque = (() => {
  const G = FormesGeo, RAD = Math.PI / 180, { rondSvg: rond, trace: T, lisse, change, changeTout } = G;
  const rect = (x, y, l, h) => [[x, y], [x + l, y], [x + l, y + h], [x, y + h]], pol = (r, a, cx, cy) => [(cx || 0) + r * Math.cos(a * RAD), (cy || 0) + r * Math.sin(a * RAD)];      // a : en degrés, 0 à droite, dans le sens des aiguilles
  const suite = (n, f) => Array.from({ length: n }, (x, i) => f(i)), n1 = v => +(+v).toFixed(2), pt = q => n1(q[0]) + " " + n1(q[1]), miroir = (P, x) => G.rebours(change(P, (a, b) => [2 * x - a, b]));
  const regulier = (n, r, a, cx, cy) => suite(n, i => pol(r, (a == null ? -90 : a) + 360 * i / n, cx, cy)), etoileR = (n, r, k, a, tors, cx, cy) => [].concat(...suite(n, i => [pol(r, (a == null ? -90 : a) + 360 * i / n, cx, cy), pol(r * k, (a == null ? -90 : a) + 360 * (i + 0.5) / n + (tors || 0), cx, cy)]));
  const N = ["n", "Côtés", 3, 24, 6], ARR = d => ["r", "Arrondi", 0, 100, d || 0], GR = g => ["g", "", "graine", g || 1], tirage = (g, plus) => alea((g || 1) * 7919 + (plus || 0));
  function coupe(P, a, b, c) {         // un polygone coupé par une droite : la part où a·x + b·y ≤ c
    const r = [], d = q => a * q[0] + b * q[1] - c; P.forEach((p, i) => { const q = P[(i + 1) % P.length], u = d(p), v = d(q); if (u <= 0) r.push([p[0], p[1]]); if ((u < 0 && v > 0) || (u > 0 && v < 0)) { const t = u / (u - v); r.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return r;
  }
  const dansCadre = (P, l, h) => coupe(coupe(coupe(coupe(P, -1, 0, 0), 1, 0, l), 0, -1, 0), 0, 1, h);
  function rentre(P, e) {              // un polygone sans creux, chaque côté reculé de e vers l'intérieur : de quoi laisser un jour entre deux morceaux
    let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; s += p[0] * q[1] - q[0] * p[1]; }); let R = P.map(p => [p[0], p[1]]);
    P.forEach((p, i) => { const q = P[(i + 1) % P.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 1e-6) return; const k = s > 0 ? 1 : -1, a = (q[1] - p[1]) / l * k, b = -(q[0] - p[0]) / l * k; R = coupe(R, a, b, a * p[0] + b * p[1] - e); }); return R;
  }
  const facettes = (l, e) => l.map(P => rentre(P, e == null ? 0.9 : e)).filter(P => P.length > 2), deuxCotes = (l, x) => l.concat(l.map(P => miroir(P, x)));
  const secteur = (r0, r1, a, b, cx, cy) => { const g = Math.abs(b - a) > 180 ? 1 : 0, s = b > a ? 1 : 0, p = (r, v) => pt(pol(r, v, cx, cy)); return r0 > 0.01 ? T(`M${p(r1, a)}A${r1} ${r1} 0 ${g} ${s} ${p(r1, b)}L${p(r0, b)}A${r0} ${r0} 0 ${g} ${1 - s} ${p(r0, a)}Z`)[0] : T(`M${p(r1, a)}A${r1} ${r1} 0 ${g} ${s} ${p(r1, b)}L${pt([cx || 0, cy || 0])}Z`)[0]; };      // une part d'anneau, ou de disque
  const uni = (...M) => G.reunit(M.map(P => ({ l: Array.isArray(P[0][0]) ? P : [P], regle: "nonzero" })));      // plusieurs dessins qui se recouvrent n'en font qu'un
  const festons = (Q, k) => T("M" + pt(Q[0]) + Q.map((q, i) => { const z = Q[(i + 1) % Q.length], r = Math.hypot(z[0] - q[0], z[1] - q[1]) / 2 * k; return `A${n1(r)} ${n1(r)} 0 0 1 ${pt(z)}`; }).join("") + "Z")[0];      // des bosses rondes d'un point au suivant
  const tache = (n, irr, g, ex, ey) => { const h = tirage(g, n), d = h() * 360; return lisse(suite(n, i => { const q = pol(50 * (1 - irr / 100 * h()), d + 360 * (i + (h() - 0.5) * irr / 160) / n); return [q[0] * (ex || 1), q[1] * (ey || 1)]; }), 1.12); };
  /* Un rectangle dont chaque côté choisi (h, d, b, g) est fait d'une suite de points : fait(côté, longueur) rend [[place de 0 à 1, combien il rentre]…] */
  function bordsFaits(l, h, cotes, fait) {
    const C = [["h", l, (t, e) => [t * l, e]], ["d", h, (t, e) => [l - e, t * h]], ["b", l, (t, e) => [l - t * l, h - e]], ["g", h, (t, e) => [e, h - t * h]]], r = [];
    C.forEach(([k, L, f]) => { r.push(f(0, 0)); if (cotes[k]) fait(k, L).forEach(p => r.push(f(p[0], p[1]))); });
    return r;
  }
  const COTES4 = (h, d, b, g) => [["h", "En haut", "coche", h], ["d", "À droite", "coche", d], ["b", "En bas", "coche", b], ["g", "À gauche", "coche", g]];

  /* ---------- les dessins qui servent à plusieurs formes ---------- */
  const D = {
    polygone: v => ({ M: [regulier(v.n, 50, -90 + (v.a || 0))], r: v.r }),
    etoile: v => ({ M: [etoileR(v.n, 50, v.k / 100, -90, v.t)], r: v.r }),
    anneau: v => [rond(0, 0, 50, 50), rond(0, 0, 50 - v.e / 2, 50 - v.e / 2)],
    arc: v => [secteur(50 - v.e / 2, 50, -90 - v.a / 2, -90 + v.a / 2)],
    part: v => [secteur(0, 50, -90 + (360 - v.a) / 2, 270 - (360 - v.a) / 2)],
    fleche: v => { const L = 100 + v.l, t = v.t / 2, h = v.h; return { M: [[[0, 50 - t], [L - h, 50 - t], [L - h, 0], [L, 50], [L - h, 100], [L - h, 50 + t], [0, 50 + t]]], r: v.r }; },
    flecheTournee: a => v => { const f = D.fleche(v); return { M: G.tourne(f.M, a, 0, 0), r: f.r }; },
    bulle: v => { const r = v.r / 2, e = 11, x = Math.max(r + e, Math.min(160 - r - e, 14 + v.x * 1.32)), b = r > 0.5 ? (X, Y) => `A${n1(r)} ${n1(r)} 0 0 1 ${n1(X)} ${n1(Y)}` : (X, Y) => ""; return T(`M${n1(r)} 0H${n1(160 - r)}${b(160, r)}V${n1(100 - r)}${b(160 - r, 100)}H${n1(x + e)}L${n1(x + v.p)} ${100 + v.q}L${n1(x - e)} 100H${n1(r)}${b(0, 100 - r)}V${n1(r)}${b(r, 0)}Z`); },
    tache: v => [tache(v.n, v.i, v.g, 1 + v.e / 100, 1)],
    dechire: v => {                    // un bord de papier déchiré : de grands écarts, et de petits par-dessus
      const h = tirage(v.g), L = v.l || 150, H = v.hh || 100;
      return [bordsFaits(L, H, v, (k, c) => { const n = Math.max(4, Math.round(c / 100 * v.n)), r = []; let e = v.f * h(); for (let i = 0; i <= n; i++) { e = Math.max(0, Math.min(v.f, e + (h() - 0.5) * v.f * 1.1)); r.push([(i + (i && i < n ? (h() - 0.5) * 0.7 : 0)) / n, e * (0.55 + 0.45 * h())]); } return r.slice(1, -1); })];
    },
    crans: v => { const L = v.l || 150, H = v.hh || 100; return [bordsFaits(L, H, v, (k, c) => { const n = Math.max(2, Math.round(c / 150 * v.n)); return [].concat(...suite(n, i => [[(i + 0.5) / n, v.p], [(i + 1) / n, 0]])).slice(0, -1); })]; },
    dentelle: v => {                   // des demi-ronds tout le long des côtés, qui dépassent (sens 1) ou qui mordent (sens 0)
      const L = v.l || 150, H = v.hh || 100, s = v.s ? 1 : 0; let d = "M0 0"; const C = [["h", L, t => [t * L, 0]], ["d", H, t => [L, t * H]], ["b", L, t => [L - t * L, H]], ["g", H, t => [0, H - t * H]]];
      C.forEach(([k, c, f]) => { if (!v[k]) { d += "L" + pt(f(1)); return; } const n = Math.max(2, Math.round(c / 150 * v.n)), r = c / n / 2, jeu = s ? 0 : r * 0.35; for (let i = 0; i < n; i++) { if (jeu) d += "L" + pt(f((i * 2 * r + jeu) / c)); d += `A${n1(r - jeu)} ${n1(r - jeu)} 0 0 ${s} ` + pt(f(((i + 1) * 2 * r - jeu) / c)); } if (jeu) d += "L" + pt(f(1)); });
      return T(d + "Z");
    },
    roue: v => {                       // une roue dentée : dents, profondeur, largeur, dents pointues ou droites, trou, rayons
      const R = 50, r = R * (1 - v.p / 100), pas = 360 / v.n, h = v.i ? tirage(v.g || 3) : null, P = [].concat(...suite(v.n, i => { const k = h ? 1 - v.i / 100 * h() : 1, w = pas * v.w / 100 * (h ? 1 + v.i / 160 * (h() - 0.5) : 1), a = -90 + i * pas, u = w / 2, o = u * (1 - v.q / 100), Q = r + (R - r) * k; return [pol(r, a - u), pol(Q, a - o), pol(Q, a + o), pol(r, a + u)]; })).filter((q, i, l) => { const z = l[(i || l.length) - 1]; return Math.hypot(q[0] - z[0], q[1] - z[1]) > 0.05; });
      const M = [P], t = R * v.t / 100; if (v.b > 0) { const e = r * 0.82, z = Math.max(t + 5, r * 0.34), c = 7; if (t > 0) M.push(rond(0, 0, t, t)); for (let i = 0; i < v.b; i++) { const a = -90 + 360 * i / v.b, da = Math.asin(Math.min(0.99, c / 2 / e)) / RAD, db = Math.asin(Math.min(0.99, c / 2 / z)) / RAD, w = 360 / v.b; if (w > 2 * db + 3) M.push(T(`M${pt(pol(e, a + da))}A${n1(e)} ${n1(e)} 0 0 1 ${pt(pol(e, a + w - da))}L${pt(pol(z, a + w - db))}A${n1(z)} ${n1(z)} 0 0 0 ${pt(pol(z, a + db))}Z`)[0]); } } else if (t > 0) M.push(rond(0, 0, t, t));
      return { M, r: v.r };
    },
    carreaux: v => { const L = 150, H = 100, w = (L - v.e * (v.c - 1)) / v.c, k = (H - v.e * (v.k - 1)) / v.k; return { M: [].concat(...suite(v.k, j => suite(v.c, i => rect(i * (w + v.e), j * (k + v.e), w, k)))), r: v.r }; },
    ronds: v => ({ M: [].concat(...suite(v.k, j => suite(v.c, i => rond(i * 40, j * 40, v.t / 5, v.t / 5)))) }),
    bandesBiais: v => { const L = 150, H = 100, s = Math.tan(v.a * RAD) * H, W = (L + Math.abs(s)) / v.n, e = v.e / Math.cos(v.a * RAD) / 2, o = s > 0 ? -s : 0; return { M: suite(v.n, i => dansCadre([[o + i * W + e + s, 0], [o + (i + 1) * W - e + s, 0], [o + (i + 1) * W - e, H], [o + i * W + e, H]], L, H)).filter(P => P.length > 2 && Math.abs(G.aire(P)) > 1), cadre: { x: 0, y: 0, l: L, h: H } }; },
    verre: v => {                      // des éclats : chacun est ce qui est plus près de son point que de tous les autres
      const h = tirage(v.g), L = 150, H = 100, e = v.e / 2, C = rect(-e, -e, L + v.e, H + v.e), S = suite(v.n, () => [h() * L, h() * H]); for (let t = 0; t < 2; t++) S.forEach((s, i) => { const P = S.reduce((Q, o, j) => j === i ? Q : coupe(Q, o[0] - s[0], o[1] - s[1], (o[0] * o[0] + o[1] * o[1] - s[0] * s[0] - s[1] * s[1]) / 2), C); if (P.length > 2 && t < 1) { const m = P.reduce((a, q) => [a[0] + q[0] / P.length, a[1] + q[1] / P.length], [0, 0]); s[0] += (m[0] - s[0]) * 0.6; s[1] += (m[1] - s[1]) * 0.6; } });
      return { M: S.map((s, i) => rentre(S.reduce((Q, o, j) => j === i ? Q : coupe(Q, o[0] - s[0], o[1] - s[1], (o[0] * o[0] + o[1] * o[1] - s[0] * s[0] - s[1] * s[1]) / 2), C), e)).filter(P => P.length > 2 && Math.abs(G.aire(P)) > 6), cadre: { x: 0, y: 0, l: L, h: H } };
    },
    rayons: v => { const L = 150, H = 100, X = L * v.x / 100, Y = H * v.y / 100, w = 180 / v.n; return { M: suite(v.n, i => { const a = v.a + i * 2 * w, n = Math.ceil(w / 60), Q = [[X, Y]].concat(suite(n + 1, k => pol(400, a + w * k / n, X, Y))); return dansCadre(Q, L, H); }).filter(P => P.length > 2 && Math.abs(G.aire(P)) > 1), cadre: { x: 0, y: 0, l: L, h: H } }; },
    vagues: v => {                     // une bande dont le haut et le bas ondulent ensemble ; f : le bas reste plat
      const L = 240, H = 70, n = v.n * 2, w = L / n, a = v.a / 2, o = v.d ? -1 : 1, P = suite(n + 1, i => { const y = o * a * Math.cos(i * Math.PI); return [i * w, y, "c", i * w - (i ? w * 0.3642 : 0), y, i * w + (i < n ? w * 0.3642 : 0), y]; });
      return [P.concat(v.f ? [[L, H + a], [0, H + a]] : G.rebours(change(P, (x, y) => [x, y + H])))];
    },
    nuage: v => { const h = tirage(v.g), n = v.n, C = suite(n, i => { const t = i / (n - 1), s = Math.sin(Math.PI * t), r = (17 + 70 / n * s + 6 * s) * (0.86 + 0.28 * h()); return [24 + 116 * t, 84 - r - 26 * s * (0.8 + 0.4 * h()), r]; }); return uni(...C.map(c => rond(c[0], c[1], c[2], c[2])), [[C[0][0], 84]].concat(C.map(c => [c[0], c[1]]), [[C[n - 1][0], 84]])); },
    brise: v => { const h = tirage(v.g), L = 240, H = 70, b = (y, s) => suite(v.n + 1, i => [L * (i + (i && i < v.n ? (h() - 0.5) * 0.6 : 0)) / v.n, y + s * v.f * h()]); return { M: [b(0, 1).concat(b(H + v.f, -1).reverse())], r: v.r }; },
    fleur: v => { const n = v.n, r = 30, a = Math.PI / n, k = v.k / 50 - 1, o = k > 0 ? k * r * Math.sin(a) * Math.tan(a) : k * r * 1.3, R = n1(Math.hypot(r * Math.sin(a), o)), Q = suite(n, i => pol(r, -90 + 360 * (i + 0.5) / n)), M = T("M" + pt(Q[0]) + Q.map((q, i) => `A${R} ${R} 0 ${k > 0 ? 1 : 0} 1 ${pt(Q[(i + 1) % n])}`).join("") + "Z"); if (v.c > 0) M.push(rond(0, 0, r * v.c / 100, r * v.c / 100)); return M; },
    tresses: v => { const h = tirage(v.g), e = v.e, L = 150, H = 100, c = suite(v.k + 1, j => suite(v.c + 1, i => [(L + e) * (i + (i && i < v.c ? (h() - 0.5) * v.f / 60 : 0)) / v.c - e / 2, (H + e) * (j + (j && j < v.k ? (h() - 0.5) * v.f / 60 : 0)) / v.k - e / 2])); return { M: [].concat(...suite(v.k, j => suite(v.c, i => rentre([c[j][i], c[j][i + 1], c[j + 1][i + 1], c[j + 1][i]], v.e / 2)))).filter(P => P.length > 2), cadre: { x: 0, y: 0, l: L, h: H } }; },
  };
  const ET = (n, k, r, t) => [["n", "Branches", 3, 40, n], ["k", "Creux", 5, 98, k], ["r", "Arrondi", 0, 100, r || 0], ["t", "Torsion", -40, 40, t || 0]];
  const FL = (l, h, t, r) => [["l", "Longueur", 0, 300, l], ["h", "Tête", 10, 100, h], ["t", "Épaisseur", 5, 95, t], ["r", "Arrondi", 0, 100, r || 0]];
  const BU = (x, p, q, r) => [["x", "Place de la pointe", 0, 100, x], ["p", "Penche", -60, 60, p], ["q", "Longueur", 5, 80, q], ["r", "Arrondi", 0, 100, r]];
  const TA = (n, i, e, g) => [["n", "Bosses", 3, 18, n], ["i", "Irrégulière", 0, 90, i], ["e", "Étirée", 0, 200, e], GR(g)];
  const DE = (h, d, b, g, f, n, s) => COTES4(h, d, b, g).concat([["f", "Force", 1, 30, f], ["n", "Finesse", 4, 60, n], ["g_", "", "graine", s]]);
  const dech = v => D.dechire(Object.assign({}, v, { g: v.g })), decoupeDe = f => v => f(Object.assign({}, v));
  const CA = (c, k, e, r) => [["c", "Colonnes", 1, 12, c], ["k", "Rangées", 1, 12, k], ["e", "Écart", 0, 25, e], ["r", "Arrondi", 0, 100, r || 0]];
  const RO = (n, p, w, q, t, b, r, i, g) => [["n", "Dents", 4, 60, n], ["p", "Profondeur", 4, 50, p], ["w", "Largeur des dents", 15, 100, w], ["q", "Dents pointues", 0, 100, q], ["t", "Trou", 0, 85, t], ["b", "Rayons", 0, 12, b || 0], ["r", "Arrondi", 0, 100, r || 0], ["i", "Bancale", 0, 80, i || 0], GR(g)];

  /* ---------- les familles ---------- */
  const FAMILLES = [
    ["simples", "Simples", [
      ["carre", "Carré", "rectangle", () => [rect(0, 0, 100, 100)]],
      ["rectangle", "Rectangle", "boite", () => [rect(0, 0, 160, 100)]],
      ["bandeau", "Bandeau", "bande longue trait", () => [rect(0, 0, 400, 56)], null, { t: 560 }],
      ["arrondi", "Rectangle arrondi", "coins ronds bouton", v => ({ M: [rect(0, 0, 160, 100)], r: v.r }), [ARR(40)]],
      ["carrond", "Carré arrondi", "coins ronds application icone", v => ({ M: [rect(0, 0, 100, 100)], r: v.r }), [ARR(45)]],
      ["gelule", "Gélule", "pilule bouton capsule", () => ({ M: [rect(0, 0, 220, 80)], r: 100 })],
      ["cercle", "Rond", "cercle disque balle", () => [rond(0, 0, 50, 50)]],
      ["ovale", "Ovale", "ellipse", () => [rond(0, 0, 80, 50)]],
      ["bombe", "Carré bombé", "squircle galet", v => { const k = 27.6 + v.b * 0.224; return [[[50, 0, "c", 50 - k, 0, 50 + k, 0], [100, 50, "c", 100, 50 - k, 100, 50 + k], [50, 100, "c", 50 + k, 100, 50 - k, 100], [0, 50, "c", 0, 50 + k, 0, 50 - k]]]; }, [["b", "Bombé", 0, 100, 65]]],
      ["demi", "Demi-rond", "demi cercle dome", () => T("M0 50A50 50 0 0 1 100 50Z")],
      ["quart", "Quart de rond", "quart de cercle coin", () => T("M0 0H100A100 100 0 0 1 0 100Z")],
      ["part", "Part de tarte", "camembert secteur pacman portion", D.part, [["a", "Ouverture", 10, 350, 290]]],
      ["anneau", "Anneau", "cercle rond vide bague donut cyr cerceau", D.anneau, [["e", "Épaisseur", 4, 96, 38]]],
      ["arc", "Arc", "arche demi anneau pont arc en ciel", D.arc, [["a", "Ouverture", 20, 340, 180], ["e", "Épaisseur", 4, 96, 40]]],
      ["arche", "Arche", "porte fenetre voute", v => T(`M0 ${50 + v.j}V50A50 50 0 0 1 100 50V${50 + v.j}Z`), [["j", "Hauteur", 0, 200, 80]]],
      ["ogive", "Ogive", "gothique fenetre eglise porte", v => T(`M0 ${60 + v.j}V60A100 100 0 0 1 50 -26.6A100 100 0 0 1 100 60V${60 + v.j}Z`), [["j", "Hauteur", 0, 200, 70]]],
      ["goutte", "Goutte", "eau larme pluie", () => T("M50 0C58 28 88 48 88 78A38 38 0 0 1 12 78C12 48 42 28 50 0Z")],
      ["ecusson", "Écusson", "blason bouclier ecu", () => T("M0 0H100V55C100 85 75 108 50 120C25 108 0 85 0 55Z")],
      ["petale", "Pétale", "feuille deux coins ronds", v => [[[0, 0], [100, 0, v.r], [100, 100], [0, 100, v.r]]], [["r", "Arrondi", 0, 100, 100]]],
      ["uncoin", "Un coin rond", "quart page", v => [[[0, 0], [100, 0, v.r], [100, 100], [0, 100]]], [["r", "Arrondi", 0, 100, 100]]],
      ["lentille", "Lentille", "amande oeil mandorle", v => { const r = 50 / Math.sin(Math.min(89, v.o) * RAD); return T(`M0 0A${n1(r)} ${n1(r)} 0 0 1 100 0A${n1(r)} ${n1(r)} 0 0 1 0 0Z`); }, [["o", "Ouverture", 15, 88, 52]]],
      ["croissant", "Croissant", "lune nuit", v => { const d = 8 + v.e * 0.5, r = 42, x = (d * d + 2500 - r * r) / (2 * d), y = Math.sqrt(Math.max(0, 2500 - x * x)); return T(`M${n1(x)} ${n1(-y)}A50 50 0 ${x > 0 ? 1 : 0} 0 ${n1(x)} ${n1(y)}A${r} ${r} 0 ${x > d ? 1 : 0} 1 ${n1(x)} ${n1(-y)}Z`); }, [["e", "Épaisseur", 1, 100, 30]]],
    ]],
    ["polygones", "Polygones", [
      ["polygone", "Polygone à régler", "cotes regulier", D.polygone, [N, ARR(), ["a", "Tourner", 0, 90, 0]]],
      ["triangle", "Triangle", "", () => [[[50, 0], [100, 88], [0, 88]]]],
      ["trianglerond", "Triangle arrondi", "mediator", v => ({ M: [[[50, 0], [100, 88], [0, 88]]], r: v.r }), [ARR(45)]],
      ["trianglebas", "Triangle vers le bas", "", () => [[[0, 0], [100, 0], [50, 88]]]],
      ["trianglerect", "Triangle rectangle", "equerre", () => [[[0, 0], [100, 100], [0, 100]]]],
      ["losange", "Losange", "carreau diamant", () => [[[50, 0], [100, 50], [50, 100], [0, 50]]]],
      ["losangelarge", "Losange large", "carreau arlequin", () => [[[80, 0], [160, 50], [80, 100], [0, 50]]]],
      ["hexalong", "Hexagone étiré", "plaque etiquette", v => [[[v.p, 0], [180 - v.p, 0], [180, 50], [180 - v.p, 100], [v.p, 100], [0, 50]]], [["p", "Pointe", 5, 85, 28]]],
      ["parallelo", "Parallélogramme", "penche", v => { const d = v.p; return [d >= 0 ? [[d, 0], [160, 0], [160 - d, 100], [0, 100]] : [[0, 0], [160 + d, 0], [160, 100], [-d, 100]]]; }, [["p", "Pente", -120, 120, 34]]],
      ["trapeze", "Trapèze", "", v => { const d = v.p; return [d >= 0 ? [[d, 0], [160 - d, 0], [160, 100], [0, 100]] : [[0, 0], [160, 0], [160 + d, 100], [-d, 100]]]; }, [["p", "Pente", -76, 76, 30]]],
      ["trapezerect", "Trapèze rectangle", "coin penche", () => [[[0, 0], [105, 0], [160, 100], [0, 100]]]],
      ["plus", "Plus", "croix addition medical", v => { const a = 50 - v.e / 2, b = 50 + v.e / 2; return { M: [[[a, 0], [b, 0], [b, a], [100, a], [100, b], [b, b], [b, 100], [a, 100], [a, b], [0, b], [0, a], [a, a]]], r: v.r }; }, [["e", "Épaisseur", 6, 90, 34], ARR()]],
      ["croixx", "Croix", "fermer x multiplier saint andre", v => { const a = 50 - v.e / 2, b = 50 + v.e / 2; return { M: G.tourne([[[a, -20], [b, -20], [b, a], [120, a], [120, b], [b, b], [b, 120], [a, 120], [a, b], [-20, b], [-20, a], [a, a]]], 45, 50, 50), r: v.r }; }, [["e", "Épaisseur", 4, 90, 26], ARR()]],
      ["formel", "En L", "equerre lettre", v => [[[0, 0], [v.e, 0], [v.e, 100 - v.e], [100, 100 - v.e], [100, 100], [0, 100]]], [["e", "Épaisseur", 8, 85, 36]]],
      ["formet", "En T", "lettre", v => [[[0, 0], [100, 0], [100, v.e], [50 + v.e / 2, v.e], [50 + v.e / 2, 100], [50 - v.e / 2, 100], [50 - v.e / 2, v.e], [0, v.e]]], [["e", "Épaisseur", 8, 85, 34]]],
      ["formeu", "En U", "lettre", v => { const e = v.e / 2; return [[[0, 0], [e, 0], [e, 100 - e], [100 - e, 100 - e], [100 - e, 0], [100, 0], [100, 100], [0, 100]]]; }, [["e", "Épaisseur", 10, 85, 56]]],
      ["formez", "En Z", "lettre marche", v => { const e = v.e; return [[[0, 0], [50 + e / 2, 0], [50 + e / 2, 100 - e], [100, 100 - e], [100, 100], [50 - e / 2, 100], [50 - e / 2, e], [0, e]]]; }, [["e", "Épaisseur", 8, 85, 34]]],
      ["escalier", "Escalier", "marches gradins", v => [[[0, 100]].concat([].concat(...suite(v.n, i => [[i * 150 / v.n, 100 - (i + 1) * 100 / v.n], [(i + 1) * 150 / v.n, 100 - (i + 1) * 100 / v.n]])), [[150, 100]])], [["n", "Marches", 2, 14, 5]]],
      ["maison", "Maison", "toit accueil", () => [[[50, 0], [100, 42], [100, 100], [0, 100], [0, 42]]]],
      ["sablier", "Sablier", "temps", () => [[[0, 0], [90, 0], [56, 60], [90, 120], [0, 120], [34, 60]]]],
      ["irregulier", "Polygone irrégulier", "bancal tordu hasard caillou", v => { const h = tirage(v.g, v.n); return { M: [suite(v.n, i => pol(50 * (1 - v.i / 100 * h()), 360 * (i + (h() - 0.5) * v.i / 90) / v.n))], r: v.r }; }, [["n", "Côtés", 3, 20, 7], ["i", "Irrégulier", 0, 80, 40], ARR(), GR(4)]],
    ]],
    ["etoiles", "Étoiles et éclats", [
      ["etoile", "Étoile à régler", "branches", D.etoile, ET(5, 42)],
      ["etincelle", "Étincelle", "brillant magie paillette eclat", v => { const n = v.n; return T("M" + pt(pol(50, -90)) + suite(n, i => { const a = -90 + 360 * i / n; return `Q${pt(pol(v.k / 2, a + 180 / n))} ${pt(pol(50, a + 360 / n))}`; }).join("") + "Z"); }, [["n", "Branches", 3, 16, 4], ["k", "Creux", 0, 90, 16]]],
      ["nova", "Nova", "etoile longue courte boussole rose des vents", v => [[].concat(...suite(v.n, i => { const a = -90 + 360 * i / v.n, p = 90 / v.n; return [pol(50, a), pol(v.k / 2, a + p), pol(v.c / 2, a + 2 * p), pol(v.k / 2, a + 3 * p)]; }))], [["n", "Branches", 3, 16, 4], ["c", "Petites branches", 10, 100, 56], ["k", "Creux", 4, 90, 20]]],
      ["soleil", "Soleil à rayons", "lumiere ete rayons", v => [rond(0, 0, 24, 24)].concat(suite(v.n, i => { const a = 360 * i / v.n, w = 180 / v.n * 0.72; return [pol(30, a - w), pol(50, a), pol(30, a + w)]; })), [["n", "Rayons", 5, 32, 12]]],
      ["soleiltraits", "Soleil à traits", "lumiere rayons batons", v => [rond(0, 0, 23, 23)].concat(suite(v.n, i => { const a = 360 * i / v.n, w = Math.min(4, 60 / v.n); return change(rect(31, -w, 19, 2 * w), (x, y) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c - y * s, x * s + y * c]; }); })), [["n", "Rayons", 5, 32, 12]]],
      ["soleiltourne", "Soleil tournant", "tourbillon helice spirale scie", v => T("M" + pt(pol(30, 0)) + suite(v.n, i => { const a = 360 * i / v.n, w = 360 / v.n; return `Q${pt(pol(44, a + w * 0.25))} ${pt(pol(50, a + w * (0.5 + v.t / 100)))}Q${pt(pol(38, a + w * (0.8 + v.t / 250)))} ${pt(pol(30, a + w))}`; }).join("") + "Z"), [["n", "Rayons", 4, 28, 12], ["t", "Torsion", 0, 120, 60]]],
      ["boum", "Boum", "explosion eclat bande dessinee choc", v => { const h = tirage(v.g, v.n); return [[].concat(...suite(v.n, i => { const a = 360 * i / v.n, w = 360 / v.n; return [pol(50 * (1 - v.i / 100 * h()), a + (h() - 0.5) * w * 0.5), pol(26 + 6 * h(), a + w / 2)]; }))]; }, [["n", "Pointes", 5, 32, 13], ["i", "Irrégulier", 0, 70, 36], GR(5)]],
      ["sceau", "Sceau", "badge cachet macaron feston tampon", v => [festons(suite(v.n, i => pol(50, 360 * i / v.n)), 1.05)], [["n", "Festons", 6, 48, 16]]],
      ["rosace", "Rosace", "fleur entrelacs cercles motif", v => suite(v.n, i => { const q = pol(25, 360 * i / v.n); return rond(q[0], q[1], 25, 25); }), [["n", "Cercles", 2, 12, 6]]],
      ["etoilevide", "Étoile évidée", "contour creuse cadre", v => [etoileR(v.n, 50, v.k / 100), etoileR(v.n, 50 - v.e * 0.42, v.k / 100)], [["n", "Branches", 3, 24, 5], ["k", "Creux", 20, 95, 45], ["e", "Épaisseur", 5, 95, 34]]],
      ["asterisque", "Astérisque", "etoile batons croix", v => { const n = v.n, w = v.e / 2, m = w / Math.sin(Math.PI / n); return { M: [[].concat(...suite(n, i => { const a = -90 + 360 * i / n, c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [[50 * c + w * s, 50 * s - w * c], [50 * c - w * s, 50 * s + w * c], pol(m, a + 180 / n)]; }))], r: v.r }; }, [["n", "Branches", 3, 16, 6], ["e", "Épaisseur", 4, 40, 17], ARR()]],
      ["flocon", "Flocon", "neige hiver cristal", v => { const n = v.n, bras = []; suite(n, i => { const a = 360 * i / n - 90, tourne = P => change(P, (x, y) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD); return [x * c - y * s, x * s + y * c]; }); bras.push(tourne(rect(0, -2.6, 50, 5.2))); [[20, 15], [32, 13]].forEach(([d, l]) => [48, -48].forEach(b => bras.push(tourne(change(rect(0, -2.2, l, 4.4), (x, y) => { const c = Math.cos(b * RAD), s = Math.sin(b * RAD); return [d + x * c - y * s, x * s + y * c]; }))))); }); return uni(...bras); }, [["n", "Branches", 4, 10, 6]]],
      ["filante", "Étoile filante", "comete voeu", () => [etoileR(5, 26, 0.45, -100, 0, 116, 34), [[0, 66], [86, 30], [84, 36]], [[14, 84], [92, 46], [92, 53]], [[36, 98], [102, 60], [104, 66]]]],
      ["etoilebancale", "Étoile bancale", "tordue main levee", v => { const h = tirage(v.g, 9); return { M: [etoileR(v.n, 50, v.k / 100).map(q => [q[0] + (h() - 0.5) * v.i, q[1] + (h() - 0.5) * v.i])], r: v.r }; }, [["n", "Branches", 3, 16, 5], ["k", "Creux", 10, 90, 42], ["i", "Bancale", 0, 60, 13], ARR(), GR(8)]],
      ["etoilerond", "Étoile dans un rond", "piste shérif sherif badge", v => [rond(0, 0, 50, 50), etoileR(v.n, 42, v.k / 100)], [["n", "Branches", 3, 16, 5], ["k", "Creux", 10, 90, 40]]],
    ]],
    ["fleches", "Flèches", [
      ["fleche", "Flèche à droite", "direction suivant", D.fleche, FL(50, 55, 44)],
      ["flecheg", "Flèche à gauche", "direction retour precedent", D.flecheTournee(180), FL(50, 55, 44)],
      ["flecheh", "Flèche vers le haut", "direction monter", D.flecheTournee(-90), FL(50, 55, 44)],
      ["flecheb", "Flèche vers le bas", "direction descendre defiler", D.flecheTournee(90), FL(50, 55, 44)],
      ["flechedouble", "Flèche double", "deux sens largeur", v => { const t = v.t / 2, h = v.h, L = 200; return [[[0, 50], [h, 0], [h, 50 - t], [L - h, 50 - t], [L - h, 0], [L, 50], [L - h, 100], [L - h, 50 + t], [h, 50 + t], [h, 100]]]; }, [["h", "Têtes", 10, 95, 55], ["t", "Épaisseur", 5, 95, 40]]],
      ["quatresens", "Quatre sens", "deplacer fleche croix", () => { const r = []; suite(4, k => { const a = k * 90 * RAD, t = p => { const x = p[0] - 50, y = p[1] - 50; return [50 + x * Math.cos(a) - y * Math.sin(a), 50 + x * Math.sin(a) + y * Math.cos(a)]; }; [[43, 43], [43, 22], [32, 22], [50, 0], [68, 22], [57, 22]].forEach(p => r.push(t(p))); }); return [r]; }],
      ["flechefine", "Flèche fine", "trait lien", () => T("M0 44H122L92 14L100 6L144 50L100 94L92 86L122 56H0Z")],
      ["flechequeue", "Flèche à queue", "empennage", () => [[[0, 18], [95, 18], [95, 0], [150, 50], [95, 100], [95, 82], [0, 82], [20, 50]]]],
      ["flechecourbe", "Flèche courbe", "tourner virage", () => T("M0 100C0 45 35 22 72 22V0L116 36L72 72V50C46 50 26 64 26 100Z")],
      ["demitour", "Demi-tour", "retour revenir u", () => T("M0 104V44A44 44 0 0 1 88 44V56H108L75 98L42 56H62V44A18 18 0 0 0 26 44V104Z")],
      ["flecheronde", "Flèche ronde", "tourner recharger recommencer boucle", v => { const r1 = 44, r0 = 29, a = -80, b = a + v.a, m = (r0 + r1) / 2, p = (r, x) => pt(pol(r, x)), g = v.a > 180 ? 1 : 0; return T(`M${p(r1, a)}A${r1} ${r1} 0 ${g} 1 ${p(r1, b)}L${p(r1 + 11, b)}L${pt([m * Math.cos(b * RAD) - 27 * Math.sin(b * RAD), m * Math.sin(b * RAD) + 27 * Math.cos(b * RAD)])}L${p(r0 - 11, b)}L${p(r0, b)}A${r0} ${r0} 0 ${g} 0 ${p(r0, a)}Z`); }, [["a", "Tour", 60, 310, 285]]],
      ["flechecoude", "Flèche coudée", "virage angle droit", () => T("M0 110V34H72V8L118 48L72 88V62H28V110Z")],
      ["chevron", "Chevron", "ruban suite etape", v => [[[0, 0], [100, 0], [100 + v.p, 50], [100, 100], [0, 100], [v.p, 50]]], [["p", "Pointe", 5, 95, 42]]],
      ["pancarte", "Pancarte", "etape direction panneau", v => [[[0, 0], [130, 0], [130 + v.p, 50], [130, 100], [0, 100]]], [["p", "Pointe", 5, 95, 38]]],
      ["chevronfin", "Chevron fin", "suivant angle superieur", v => [[[0, 0], [v.e, 0], [50 + v.e, 50], [v.e, 100], [0, 100], [50, 50]]], [["e", "Épaisseur", 6, 90, 26]]],
      ["chevrons", "Chevrons", "avance rapide suivant virage", v => suite(v.n, i => change([[0, 0], [22, 0], [62, 50], [22, 100], [0, 100], [40, 50]], (x, y) => [x + i * 36, y])), [["n", "Nombre", 2, 8, 3]]],
      ["lecture", "Lecture", "play video triangle", v => ({ M: [[[0, 0], [88, 50], [0, 100]]], r: v.r }), [ARR(24)]],
      ["curseur", "Curseur", "souris pointeur clic", () => [[[0, 0], [0, 86], [21, 67], [35, 99], [50, 92], [36, 61], [63, 60]]]],
      ["flechetordue", "Flèche tordue", "main levee bancale", () => ({ M: [[[0, 36], [40, 26], [84, 34], [78, 4], [132, 46], [90, 100], [88, 66], [42, 60], [6, 72]]], r: 14 })],
      ["flecheeclair", "Flèche éclair", "zigzag hausse courbe", () => [[[0, 74], [36, 30], [56, 54], [88, 20], [74, 10], [122, 0], [116, 44], [102, 32], [58, 80], [38, 56], [12, 88]]]],
      ["flecheboucle", "Flèche en boucle", "looping tourbillon", () => uni(T("M0 78C26 84 44 76 52 56C60 34 50 14 34 16C18 18 18 42 34 52C56 66 86 56 108 34L116 42C90 70 58 80 30 64C6 48 6 10 32 4C60 0 76 28 64 62C54 86 28 98 0 92Z"), [[96, 18], [138, 12], [126, 54]])],
    ]],
    ["bulles", "Bulles", [
      ["bulle", "Bulle", "parole dialogue discussion message", D.bulle, BU(18, -14, 32, 45)],
      ["bulleovale", "Bulle ovale", "parole dialogue bande dessinee", v => { const a = 100 + v.x * 0.45, p = x => [80 + 80 * Math.cos(x * RAD), 50 + 50 * Math.sin(x * RAD)], q = p(a), z = p(a + 24); return T(`M${pt(z)}A80 50 0 1 1 ${pt(q)}L${pt([z[0] + v.p, 100 + v.q])}Z`); }, [["x", "Place de la pointe", 0, 100, 40], ["p", "Penche", -60, 60, -12], ["q", "Longueur", 0, 80, 26]]],
      ["bullepensee", "Bulle de pensée", "reve nuage idee", v => [festons(suite(11, i => { const h = tirage(v.g, i), a = 360 * i / 11; return [80 + (70 - 8 * h()) * Math.cos(a * RAD), 46 + (38 - 6 * h()) * Math.sin(a * RAD)]; }), 1.06), rond(34, 104, 10, 8), rond(14, 122, 6, 5)], [GR(3)]],
      ["bullecri", "Bulle de cri", "crier explosion colere eclat", v => { const h = tirage(v.g, 5), n = v.n; return [[].concat(...suite(n, i => { const a = 360 * i / n, w = 360 / n, k = 1 - 0.22 * h(), t = i === Math.round(n * 0.33); return [t ? [34, 138] : [80 + 80 * k * Math.cos(a * RAD), 52 + 52 * k * Math.sin(a * RAD)], [80 + 55 * Math.cos((a + w / 2) * RAD), 52 + 32 * Math.sin((a + w / 2) * RAD)]]; }))]; }, [["n", "Pointes", 9, 30, 18], GR(2)]],
      ["bulletordue", "Bulle tordue", "bancale parole", () => ({ M: [[[4, 8], [156, 0], [148, 92], [60, 86], [26, 126], [34, 88], [0, 96]]], r: 0 })],
      ["bulledeux", "Bulle double", "deux paroles", () => G.combine(uni(rond(56, 38, 56, 38), [[24, 62], [48, 70], [16, 104]]), [rond(114, 78, 51.5, 35.5)], "moins").concat(uni(rond(114, 78, 48, 32), [[128, 102], [148, 92], [156, 122]]))],
      ["bullenote", "Commentaire", "message avis point carre", v => D.bulle({ x: 50, p: 0, q: 26, r: v.r }), [ARR(16)]],
    ]],
    ["rubans", "Rubans et étiquettes", [
      ["ruban", "Ruban", "banniere titre", v => [[[0, 0], [320, 0], [320 - v.p, 35], [320, 70], [0, 70], [v.p, 35]]], [["p", "Entaille", 0, 80, 24]], { t: 420 }],
      ["rubanplie", "Ruban plié", "banniere titre noeud", () => [rect(56, 0, 248, 64), [[0, 22], [52, 22], [52, 68], [92, 68], [92, 90], [0, 90], [20, 56]], miroir([[0, 22], [52, 22], [52, 68], [92, 68], [92, 90], [0, 90], [20, 56]], 180)], null, { t: 440 }],
      ["banderole", "Banderole au vent", "drapeau vague tissu", D.vagues, [["n", "Vagues", 1, 8, 2], ["a", "Creux", 2, 60, 22], ["d", "Commencer en bas", "coche", 0]], { t: 420 }],
      ["ruanarc", "Banderole en arc", "arrondi titre banniere", v => { const R = 100, e = v.e, a = v.a / 2, p = (r, x) => pt(pol(r, x)), i = R - e / 2; return T(`M${p(R, -90 - a)}A${R} ${R} 0 ${v.a > 180 ? 1 : 0} 1 ${p(R, -90 + a)}L${p(i, -90 + a - 7)}L${p(R - e, -90 + a)}A${R - e} ${R - e} 0 ${v.a > 180 ? 1 : 0} 0 ${p(R - e, -90 - a)}L${p(i, -90 - a + 7)}Z`); }, [["a", "Ouverture", 40, 300, 120], ["e", "Largeur", 10, 80, 30]], { t: 380 }],
      ["fanion", "Fanion", "drapeau triangle", () => [[[0, 0], [130, 42], [0, 84]]]],
      ["flammev", "Marque-page", "oriflamme banniere signet", v => [[[0, 0], [62, 0], [62, 130], [31, 130 - v.p], [0, 130]]], [["p", "Entaille", 0, 90, 24]]],
      ["pennon", "Bannière pointue", "oriflamme drapeau", () => [[[0, 0], [70, 0], [70, 96], [35, 132], [0, 96]]]],
      ["etiquette", "Étiquette", "prix tag trou", () => [[[24, 0], [150, 0], [150, 80], [24, 80], [0, 58], [0, 22]], rond(21, 40, 6.5, 6.5)]],
      ["etiquettepointe", "Étiquette pointue", "prix tag trou bagage", () => [[[34, 0], [160, 0], [160, 80], [34, 80], [0, 40]], rond(36, 40, 7, 7)]],
      ["ticket", "Ticket", "billet entree spectacle", v => T(`M0 0H170V${40 - v.r}A${v.r} ${v.r} 0 0 0 170 ${40 + v.r}V80H0V${40 + v.r}A${v.r} ${v.r} 0 0 0 0 ${40 - v.r}Z`), [["r", "Encoches", 3, 32, 12]]],
      ["tickettalon", "Ticket à talon", "billet souche entree", () => T("M0 0H116A8 8 0 0 0 124 8V72A8 8 0 0 0 116 80H0V52A12 12 0 0 0 0 28Z").concat(T("M170 0H136A8 8 0 0 1 128 8V72A8 8 0 0 1 136 80H170V52A12 12 0 0 1 170 28Z"))],
      ["ticketdents", "Billet dentelé", "ticket perfore", v => D.dentelle({ l: 170, hh: 80, h: 0, b: 0, d: 1, g: 1, n: v.n, s: 0 }), [["n", "Dents", 4, 40, 15]]],
      ["timbre", "Timbre", "poste lettre dentele", v => D.dentelle({ l: 90, hh: 112, h: 1, b: 1, d: 1, g: 1, n: v.n, s: 0 }), [["n", "Dents", 6, 40, 16]]],
      ["plaque", "Plaque", "coins creux cartouche", v => T(`M${v.r} 0H${170 - v.r}A${v.r} ${v.r} 0 0 0 170 ${v.r}V${90 - v.r}A${v.r} ${v.r} 0 0 0 ${170 - v.r} 90H${v.r}A${v.r} ${v.r} 0 0 0 0 ${90 - v.r}V${v.r}A${v.r} ${v.r} 0 0 0 ${v.r} 0Z`), [["r", "Creux", 3, 43, 18]]],
      ["plaquecran", "Plaque à crans", "coins marches art deco", v => { const c = v.c, L = 170, H = 90; return [[[c, 0], [L - c, 0], [L - c, c], [L, c], [L, H - c], [L - c, H - c], [L - c, H], [c, H], [c, H - c], [0, H - c], [0, c], [c, c]]]; }, [["c", "Crans", 3, 42, 13]]],
      ["cartouche", "Cartouche", "accolade titre cadre", () => T("M10 0H160C160 30 162 40 172 45C162 50 160 60 160 90H10C10 60 8 50 -2 45C8 40 10 30 10 0Z")],
      ["parchemin", "Parchemin", "rouleau carte ancien", () => [T("M8 0H152A8 8 0 0 1 152 16H8A8 8 0 0 1 8 0Z")[0], rect(12, 19, 136, 72), T("M8 94H152A8 8 0 0 1 152 110H8A8 8 0 0 1 8 94Z")[0]]],
      ["onglet", "Onglet", "dossier languette", () => T("M0 60C16 60 14 0 32 0H138C156 0 154 60 170 60Z")],
      ["cocarde", "Cocarde", "medaille prix rosette", () => { const l = [[26, 78], [46, 88], [36, 134], [24, 119], [7, 127]]; return [festons(suite(14, i => pol(40, 360 * i / 14, 50, 46)), 1.05), rond(50, 46, 24, 24)].concat(G.combine([l, miroir(l, 50)], [festons(suite(14, i => pol(43.5, 360 * i / 14, 50, 46)), 1.05)], "moins")); }],
    ]],
    ["tordues", "Tordues", [
      ["bancal", "Rectangle bancal", "quadrilatere penche tordu", v => { const h = tirage(v.g), L = 160, H = 100, f = v.f; return [[[f * h(), f * h()], [L - f * h(), f * h()], [L - f * h(), H - f * h()], [f * h(), H - f * h()]]]; }, [["f", "Force", 2, 48, 26], GR(3)]],
      ["biais", "Bande en biais", "penchee diagonale section", v => { const p = v.p, a = Math.max(0, p), b = Math.max(0, -p), H = 90; return [[[0, a], [320, b], [320, b + H], [0, a + H]]]; }, [["p", "Pente", -120, 120, 44]], { t: 520 }],
      ["biaisdeux", "Bande évasée", "penchee trapeze section", v => [[[0, v.a], [320, 0], [320, 130], [0, 130 - v.b]]], [["a", "Haut", 0, 60, 34], ["b", "Bas", 0, 60, 26]], { t: 520 }],
      ["bandev", "Bande en V", "chevron pli pointe", v => { const p = v.p, a = Math.max(0, -p), b = Math.max(0, p), x = v.x * 3.2; return [[[0, a], [x, b], [320, a], [320, a + 80], [x, b + 80], [0, a + 80]]]; }, [["p", "Creux", -90, 90, 38], ["x", "Place du pli", 5, 95, 50]], { t: 520 }],
      ["brisee", "Bande brisée", "tordue zigzag cassee separation", D.brise, [["n", "Cassures", 2, 14, 5], ["f", "Force", 4, 60, 26], ARR(), GR(6)], { t: 520 }],
      ["zigzag", "Bande zigzag", "eclair dents", v => { const n = v.n * 2, L = 320, H = 60, h = suite(n + 1, i => [L * i / n, i % 2 ? v.a : 0]); return { M: [h.concat(h.slice().reverse().map(q => [q[0], q[1] + H]))], r: v.r }; }, [["n", "Dents", 1, 20, 5], ["a", "Creux", 4, 90, 34], ARR()], { t: 520 }],
      ["bandes", "Bande en S", "courbe vague virage", v => T(`M0 0C140 0 180 ${v.p} 320 ${v.p}V${v.p + 80}C180 ${v.p + 80} 140 80 0 80Z`), [["p", "Dénivelé", 5, 160, 60]], { t: 520 }],
      ["toile", "Toile tendue", "voile tissu concave chapiteau", v => { const c = v.c * 0.6, L = 160, H = 110; return T(`M0 0Q${L / 2} ${n1(c)} ${L} 0Q${n1(L - c)} ${H / 2} ${L} ${H}Q${L / 2} ${n1(H - c)} 0 ${H}Q${n1(c)} ${H / 2} 0 0Z`); }, [["c", "Tension", -60, 90, 42]]],
      ["coupes", "Coins coupés", "angle biseau octogone", v => { const c = v.t, L = 160, H = 100, r = []; r.push(...(v.a ? [[0, c], [c, 0]] : [[0, 0]]), ...(v.b ? [[L - c, 0], [L, c]] : [[L, 0]]), ...(v.c ? [[L, H - c], [L - c, H]] : [[L, H]]), ...(v.d ? [[c, H], [0, H - c]] : [[0, H]])); return [r]; }, [["t", "Taille", 3, 50, 26], ["a", "En haut à gauche", "coche", 0], ["b", "En haut à droite", "coche", 1], ["c", "En bas à droite", "coche", 0], ["d", "En bas à gauche", "coche", 1]]],
      ["bastordu", "Bas tordu", "bord section casse irregulier separation", v => { const h = tirage(v.g), n = v.n, L = 160, H = 100; return { M: [[[0, 0], [L, 0]].concat(suite(n + 1, i => [L * (1 - (i + (i && i < n ? (h() - 0.5) * 0.6 : 0)) / n), H - v.f * h()]))], r: v.r }; }, [["n", "Cassures", 1, 16, 4], ["f", "Force", 3, 70, 24], ARR(), GR(6)]],
      ["hauttordu", "Haut tordu", "bord section casse irregulier separation", v => { const h = tirage(v.g), n = v.n, L = 160, H = 100; return { M: [suite(n + 1, i => [L * (i + (i && i < n ? (h() - 0.5) * 0.6 : 0)) / n, v.f * h()]).concat([[L, H], [0, H]])], r: v.r }; }, [["n", "Cassures", 1, 16, 4], ["f", "Force", 3, 70, 26], ARR(), GR(6)]],
      ["basbiais", "Bas en biais", "bord section penche diagonale", v => { const p = v.p; return [[[0, 0], [160, 0], [160, p > 0 ? 100 - p : 100], [0, p > 0 ? 100 : 100 + p]]]; }, [["p", "Pente", -90, 90, 24]]],
      ["losangebancal", "Losange bancal", "tordu carreau", v => { const h = tirage(v.g, 4), f = v.f; return { M: [[[50 + f * (h() - 0.5), 0], [100, 50 + f * (h() - 0.5)], [50 + f * (h() - 0.5), 100], [0, 50 + f * (h() - 0.5)]]], r: v.r }; }, [["f", "Force", 0, 96, 60], ARR(), GR(7)]],
      ["maisonbancale", "Maison bancale", "tordue toit", v => { const h = tirage(v.g, 6), f = v.f / 100, e = k => (h() - 0.5) * k * f; return { M: [[[56 + e(60), 0], [104 + e(20), 40 + e(24)], [96 + e(26), 110 + e(12)], [10 + e(26), 110 + e(12)], [2 + e(20), 44 + e(24)]]], r: v.r }; }, [["f", "Force", 0, 100, 60], ARR(), GR(12)]],
      ["archebancale", "Arche bancale", "tordue porte fenetre", v => { const h = tirage(v.g, 7), f = v.f, a = [h() * f * 0.3, 60 + (h() - 0.5) * f * 0.6], b = [100 - h() * f * 0.3, 60 + (h() - 0.5) * f * 0.6], s = [50 + (h() - 0.5) * f * 0.8, 4]; return [[[a[0], a[1], "c", a[0], a[1], a[0] - 2, a[1] - 34], [s[0], s[1], "c", s[0] - 28, s[1] - 2, s[0] + 28, s[1] + 3], [b[0], b[1], "c", b[0] + 1, b[1] - 34, b[0], b[1]], [100, 130], [0, 130 - h() * f * 0.12]]]; }, [["f", "Force", 0, 100, 44], GR(8)]],
      ["entaille", "Entaille", "coupe encoche v", v => [[[0, 0], [v.x * 1.6 - v.w / 2, 0], [v.x * 1.6 + v.w * 0.15, v.p], [v.x * 1.6 + v.w / 2, 0], [160, 0], [160, 100], [0, 100]]], [["x", "Place", 12, 88, 62], ["w", "Largeur", 6, 60, 30], ["p", "Profondeur", 5, 95, 46]]],
      ["trianglebancal", "Triangle bancal", "tordu", v => { const h = tirage(v.g, 1); return { M: [[[20 + 60 * h(), 0], [100, 60 + 40 * h()], [0, 70 + 30 * h()]]], r: v.r }; }, [ARR(), GR(12)]],
      ["eclatverre", "Éclat", "morceau verre pointu tesson", v => { const h = tirage(v.g, 2); return [suite(v.n, i => { const a = 360 * i / v.n; return [70 + 70 * (0.45 + 0.55 * h()) * Math.cos(a * RAD), 45 + 45 * (0.4 + 0.6 * h()) * Math.sin(a * RAD)]; })]; }, [["n", "Côtés", 4, 14, 6], GR(8)]],
      ["mainrect", "Rectangle à main levée", "tremble dessine crayon", v => ({ M: [rect(0, 0, 160, 100)], trm: v.f, trn: 9, gr: v.g }), [["f", "Hésitation", 1, 20, 6], GR(5)]],
      ["mainrond", "Rond à main levée", "tremble dessine crayon cercle", v => { const h = tirage(v.g, 3); return [lisse(suite(9, i => { const q = pol(50 - v.f * h() * 0.5, 40 * i); return [q[0], q[1]]; }), 1.05)]; }, [["f", "Hésitation", 1, 40, 14], GR(5)]],
      ["fente", "Fente tordue", "coupe en deux cassure separation morceaux", v => { const h = tirage(v.g), L = 160, H = 100, n = v.n, e = v.e / 2, l = suite(n + 1, i => [L * v.x / 100 + (h() - 0.5) * v.f, H * i / n]); return { M: [[[0, 0]].concat(l.map(q => [q[0] - e, q[1]]), [[0, H]]), l.map(q => [q[0] + e, q[1]]).concat([[L, H], [L, 0]])], cadre: { x: 0, y: 0, l: L, h: H } }; }, [["x", "Place", 10, 90, 50], ["n", "Cassures", 1, 16, 5], ["f", "Force", 0, 70, 30], ["e", "Écart", 1, 30, 7], GR(2)]],
      ["fentebiais", "Coupé en biais", "deux morceaux diagonale separation", v => { const L = 160, H = 100, e = v.e / 2, a = L * v.x / 100 + v.p / 2, b = L * v.x / 100 - v.p / 2; return { M: [dansCadre([[-200, 0], [a - e, 0], [b - e, H], [-200, H]], L, H), dansCadre([[a + e, 0], [400, 0], [400, H], [b + e, H]], L, H)].filter(P => P.length > 2), cadre: { x: 0, y: 0, l: L, h: H } }; }, [["x", "Place", 10, 90, 50], ["p", "Pente", -140, 140, 46], ["e", "Écart", 1, 30, 7]]],
    ]],
    ["papier", "Papier et ciseaux", [
      ["dechire", "Papier déchiré", "arrache bord irregulier", D.dechire, [].concat(COTES4(1, 1, 1, 1), [["f", "Force", 1, 30, 7], ["n", "Finesse", 4, 60, 16]])],
      ["cranter", "Ciseaux à cranter", "zigzag dents bord", D.crans, [].concat(COTES4(1, 1, 1, 1), [["n", "Dents", 4, 60, 20], ["p", "Profondeur", 1, 20, 5]])],
      ["dentelle", "Dentelle", "festons bord rond napperon", D.dentelle, [].concat(COTES4(1, 1, 1, 1), [["n", "Festons", 3, 50, 14], ["s", "Vers l'extérieur", "coche", 1]])],
      ["corne", "Coin corné", "page pliee document", v => { const c = v.c, L = 100, H = 130, e = 2.4; return [[[0, 0], [L - c, 0], [L - c, c], [L, c], [L, H], [0, H]].map((q, i) => i === 2 ? [L - c - 0, c] : q), [[L - c + e, 0], [L, c - e], [L - c + e, c - e]]]; }, [["c", "Coin", 8, 70, 30]]],
      ["coinarrache", "Coin arraché", "dechire page", v => { const h = tirage(v.g), c = v.c, r = suite(10, i => [150 - c + c * i / 9 + (h() - 0.5) * 7, c * i / 9 + (h() - 0.5) * 9]); r[0] = [150 - c, 0]; r[9] = [150, c]; return [[[0, 0]].concat(r, [[150, 100], [0, 100]])]; }, [["c", "Coin", 10, 90, 42], GR(3)]],
      ["scotch", "Ruban adhésif", "scotch masking tape collage", v => D.crans({ l: 150, hh: 44, h: 0, b: 0, d: 1, g: 1, n: v.n, p: 5 }), [["n", "Dents", 8, 50, 26]]],
      ["polaroid", "Photo instantanée", "polaroid cadre photo", () => [rect(0, 0, 88, 106), rect(6, 6, 76, 78)]],
      ["pellicule", "Pellicule", "film cinema bande trous", v => [rect(0, 0, 220, 80)].concat([].concat(...suite(v.n, i => { const w = 220 / v.n; return [rect((i + 0.25) * w, 5, w / 2, 8), rect((i + 0.25) * w, 67, w / 2, 8)]; }))), [["n", "Trous", 4, 24, 13]], { t: 360 }],
      ["cahier", "Page de cahier", "spirale trous carnet", v => [rect(0, 0, 100, 130)].concat(suite(v.n, i => rond(9, 130 * (i + 0.5) / v.n, 2.8, 2.8))), [["n", "Trous", 3, 24, 11]]],
      ["note", "Note repliée", "post-it pense bete coin", v => { const c = v.c; return [[[0, 0], [100, 0], [100, 100 - c], [100 - c, 100], [0, 100]], [[100, 100 - c + 2.6], [100 - c + 2.6, 100], [100 - c + 5, 100 - c + 5]]]; }, [["c", "Coin", 10, 60, 28]]],
      ["enveloppe", "Enveloppe", "lettre courrier mail contact", () => [[[3, 0], [147, 0], [75, 54]], T("M0 4L71 58.5Q75 61.5 79 58.5L150 4V100H0Z")[0]]],
      ["accordeon", "Papier plié", "accordeon plis paravent leporello", v => suite(v.n, i => { const w = 40, a = i % 2 ? 0 : v.p, b = i % 2 ? v.p : 0; return rentre([[i * w, a], [(i + 1) * w, b], [(i + 1) * w, b + 100], [i * w, a + 100]], 0.9); }), [["n", "Plis", 2, 12, 5], ["p", "Pente", 0, 50, 14]], { t: 320 }],
      ["eventail", "Éventail", "plis papier", v => suite(v.n, i => { const a = v.a / v.n, b = -90 - v.a / 2 + i * a, r = i % 2 ? 50 : 47; return rentre([pol(9, b), pol(r, b), pol(i % 2 ? 47 : 50, b + a), pol(9, b + a)], 0.35); }), [["n", "Plis", 3, 40, 14], ["a", "Ouverture", 40, 340, 165]]],
      ["confettis", "Confettis", "fete papier petits morceaux", v => { const h = tirage(v.g, v.n), r = []; for (let i = 0; i < v.n; i++) { const x = 160 * h(), y = 100 * h(), t = v.t * (0.5 + h()), a = h() * 360, s = h(); if (r.some(q => Math.hypot(q.x - x, q.y - y) < (q.t + t) * 0.75)) continue; r.push({ x, y, t, P: s < 0.3 ? rond(x, y, t * 0.42, t * 0.42) : G.tourne([s < 0.75 ? rect(x - t / 2, y - t / 4, t, t / 2) : [[x, y - t / 2], [x + t / 2, y + t / 2], [x - t / 2, y + t / 2]]], a, x, y)[0] }); } return r.map(q => q.P); }, [["n", "Nombre", 5, 90, 44], ["t", "Taille", 3, 24, 9], GR(2)], { t: 340 }],
    ]],
    ["origami", "Origami", [
      ["cocotte", "Cocotte", "poule oiseau pliage papier", () => facettes([[[30, 0], [30, 30], [0, 30]], [[30, 0], [60, 30], [60, 60], [30, 30]], [[30, 30], [60, 60], [30, 90], [0, 120], [0, 90], [30, 60]].slice(0, 3), [[30, 60], [30, 90], [0, 90]].map(q => [q[0], q[1]]), [[60, 60], [90, 30], [120, 0], [120, 60]].filter((q, i) => i !== 1), [[60, 60], [120, 60], [90, 90]], [[60, 60], [90, 90], [60, 120], [30, 90]]].filter((P, i) => i !== 3), 0.9).concat(facettes([[[30, 93], [30, 120], [3, 120]], [[90, 93], [117, 120], [90, 120]]], 0.4))],
      ["bateau", "Bateau", "mer papier plie", () => facettes([[[60, 0], [60, 54], [34, 54]], [[60, 0], [86, 54], [60, 54]], [[0, 54], [60, 54], [26, 96]], [[60, 54], [94, 96], [26, 96]], [[60, 54], [120, 54], [94, 96]]])],
      ["avion", "Avion", "papier voler envoyer message", () => facettes([[[0, 46], [130, 0], [42, 64]], [[42, 64], [130, 0], [62, 78]], [[42, 64], [62, 78], [46, 112]], [[62, 78], [130, 0], [100, 104]]])],
      ["grue", "Grue", "oiseau tsuru paix", () => facettes([[[62, 66], [44, 0], [92, 56]], [[92, 56], [128, 4], [116, 68]], [[62, 66], [92, 56], [92, 110]], [[92, 56], [116, 68], [92, 110]], [[62, 66], [92, 110], [14, 24]], [[14, 24], [28, 40], [0, 46]], [[116, 68], [92, 110], [178, 18]]], 0.9)],
      ["papillonpapier", "Papillon plié", "insecte pliage", () => facettes(deuxCotes([[[58, 48], [0, 0], [8, 52], [38, 64]], [[58, 54], [36, 68], [16, 104], [56, 80]]], 60), 0.8)],
      ["renard", "Renard", "animal tete pliage", () => facettes([[[0, 0], [32, 30], [4, 56]], [[120, 0], [116, 56], [88, 30]], [[32, 30], [88, 30], [60, 66]], [[4, 56], [32, 30], [60, 66], [60, 112]], [[116, 56], [60, 112], [60, 66], [88, 30]]])],
      ["poissonpapier", "Poisson plié", "animal mer pliage", () => facettes([[[0, 44], [46, 8], [46, 80]], [[46, 8], [102, 44], [46, 44]], [[46, 44], [102, 44], [46, 80]], [[102, 44], [146, 10], [132, 44]], [[102, 44], [132, 44], [146, 78]]])],
      ["coeurpapier", "Cœur plié", "amour pliage", () => facettes(deuxCotes([[[60, 24], [38, 0], [16, 0], [0, 20], [30, 54]], [[0, 20], [30, 54], [0, 46]], [[60, 24], [60, 104], [0, 46], [30, 54]].filter((q, i) => i !== 3)].map((P, i) => i === 2 ? [[60, 24], [60, 104], [2, 47]] : i === 0 ? [[60, 24], [38, 0], [16, 0], [0, 20], [2, 47]] : P).filter((P, i) => i !== 1), 60))],
      ["moulin", "Moulin à vent", "helice tourner vent", v => [].concat(...suite(v.n, i => { const a = -90 + 360 * i / v.n, w = 360 / v.n; return facettes([[[0, 0], pol(50, a), pol(50 * Math.cos(w / 2 * RAD) * 0.98, a + w / 2)], [[0, 0], pol(50 * Math.cos(w / 2 * RAD) * 0.98, a + w / 2), pol(23, a + w * 0.86)]], 0.7); })), [["n", "Ailes", 3, 10, 4]]],
      ["etoilemodule", "Étoile modulaire", "anneau modules pliage", v => suite(v.n, i => { const w = 360 / v.n, a = -90 + i * w; return rentre([pol(50, a), pol(34, a + w * 0.9), pol(16, a + w * 1.3), pol(30, a + w * 0.2)], 0.7); }), [["n", "Modules", 5, 16, 8]]],
      ["couronnepapier", "Couronne pliée", "roi reine galette", () => facettes([[[0, 12], [30, 50], [10, 96]], [[30, 50], [60, 0], [60, 96], [10, 96]], [[60, 0], [90, 50], [110, 96], [60, 96]], [[90, 50], [120, 12], [110, 96]]])],
      ["chat", "Chat plié", "animal tete pliage", () => facettes([[[0, 0], [36, 24], [8, 56]], [[110, 0], [102, 56], [74, 24]], [[36, 24], [74, 24], [55, 58]], [[8, 56], [36, 24], [55, 58], [34, 92]], [[102, 56], [76, 92], [55, 58], [74, 24]], [[34, 92], [55, 58], [76, 92]]])],
      ["cygne", "Cygne plié", "oiseau lac pliage", () => facettes([[[0, 26], [26, 8], [30, 26]], [[26, 8], [44, 22], [36, 60], [30, 26]], [[36, 60], [44, 22], [66, 92], [30, 96]].map((q, i) => i === 1 ? [52, 60] : q), [[52, 60], [150, 30], [66, 92]], [[66, 92], [150, 30], [122, 96]], [[30, 96], [66, 92], [122, 96], [80, 116]]], 0.9)],
      ["lapin", "Lapin plié", "animal tete oreilles pliage", () => facettes([[[18, 0], [44, 52], [20, 62]], [[82, 0], [80, 62], [56, 52]], [[20, 62], [44, 52], [50, 84]], [[80, 62], [50, 84], [56, 52]], [[44, 52], [56, 52], [50, 84]], [[20, 62], [50, 84], [50, 124], [16, 92]], [[80, 62], [84, 92], [50, 124], [50, 84]]])],
      ["baleine", "Baleine pliée", "animal mer pliage", () => facettes([[[0, 58], [40, 26], [40, 84], [12, 84]], [[40, 26], [92, 26], [112, 58], [40, 58]].map((q, i) => q), [[40, 58], [112, 58], [90, 84], [40, 84]], [[112, 58], [138, 34], [146, 58]], [[138, 34], [128, 6], [150, 22]], [[138, 34], [150, 22], [172, 28]]], 0.9)],
      ["chemise", "Chemise pliée", "vetement cadeau pliage", () => facettes([[[24, 0], [50, 22], [36, 36], [16, 8]], [[76, 0], [84, 8], [64, 36], [50, 22]], [[16, 8], [36, 36], [50, 22], [50, 112], [16, 112]], [[84, 8], [84, 112], [50, 112], [50, 22], [64, 36]].slice(0, 5), [[16, 8], [16, 50], [0, 46], [0, 22]], [[84, 8], [100, 22], [100, 46], [84, 50]]].filter((P, i) => i !== 2 && i !== 3)).concat([[[17, 11], [36, 38], [49, 25], [49, 111], [17, 111]], [[83, 11], [83, 111], [51, 111], [51, 25], [64, 38]]])],
      ["fusee", "Fusée pliée", "espace pliage", () => facettes([[[40, 0], [40, 46], [18, 46]], [[40, 0], [62, 46], [40, 46]], [[18, 46], [40, 46], [40, 100], [18, 100]], [[40, 46], [62, 46], [62, 100], [40, 100]], [[18, 62], [18, 100], [0, 116]], [[62, 62], [80, 116], [62, 100]], [[24, 104], [56, 104], [40, 128]]], 0.8)],
      ["boite3d", "Cube", "boite volume pliage", () => facettes([[[50, 0], [100, 27], [50, 54], [0, 27]], [[0, 27], [50, 54], [50, 112], [0, 85]], [[50, 54], [100, 27], [100, 85], [50, 112]]], 1.2)],
      ["diamant", "Diamant", "bijou pierre facettes", () => facettes([[[24, 0], [48, 0], [36, 28], [0, 28]].map((q, i) => i === 3 ? [0, 28] : q), [[48, 0], [72, 0], [84, 28], [36, 28]].filter(Boolean), [[72, 0], [96, 0], [120, 28], [84, 28]], [[0, 28], [36, 28], [60, 100]], [[36, 28], [84, 28], [60, 100]], [[84, 28], [120, 28], [60, 100]]])],
    ]],
    ["cirque", "Cirque et scène", [
      ["chapiteau", "Chapiteau", "tente cirque toile", () => [T("M66 0L92 7L66 14V22C74 42 100 56 132 62V70H0V62C32 56 58 42 64 22V0Z")[0], T("M10 74H122V120H82V98A16 16 0 0 0 50 98V120H10Z")[0]]],
      ["chapiteaux", "Grand chapiteau", "tente cirque mats toile", () => [T("M44 0L62 5L44 10V16C50 30 62 36 78 38C94 36 106 30 112 16V0L130 5L114 10V16C120 38 140 48 158 52V60H0V52C18 48 38 38 42 16V0Z")[0], T("M8 64H150V104H94V88A15 15 0 0 0 64 88V104H8Z")[0]]],
      ["guirlande", "Guirlande", "fanions fete drapeaux", v => { const L = 260, y = t => 4 * v.c * t * (1 - t), n = v.n; return [suite(17, i => [L * i / 16, y(i / 16)]).concat(suite(17, i => [L * (16 - i) / 16, y((16 - i) / 16) + 3]))].concat(suite(n, i => { const a = (i + 0.14) / n, b = (i + 0.86) / n, m = (a + b) / 2; return [[a * L, y(a) + 5.5], [b * L, y(b) + 5.5], [m * L + (y(b) - y(a)) * -0.3, y(m) + 5.5 + v.h]]; })); }, [["n", "Fanions", 2, 20, 8], ["c", "Pend", 0, 90, 30], ["h", "Hauteur", 8, 60, 30]], { t: 460 }],
      ["ampoules", "Guirlande d'ampoules", "lumieres guinguette fete", v => { const L = 260, y = t => 4 * v.c * t * (1 - t), n = v.n; return [suite(17, i => [L * i / 16, y(i / 16)]).concat(suite(17, i => [L * (16 - i) / 16, y((16 - i) / 16) + 2.4]))].concat([].concat(...suite(n, i => { const t = (i + 0.5) / n, x = t * L, z = y(t); return [rect(x - 2.6, z + 4, 5.2, 5), rond(x, z + 17, 6.4, 7)]; }))); }, [["n", "Ampoules", 2, 24, 10], ["c", "Pend", 0, 90, 26]], { t: 460 }],
      ["massue", "Massue", "jonglage quille club", () => T("M50 0C59 0 63 7 60 14C58 22 59 32 64 46C72 66 76 84 72 104C69 118 60 124 50 124S31 118 28 104C24 84 28 66 36 46C41 32 42 22 40 14C37 7 41 0 50 0Z")],
      ["diabolo", "Diabolo", "jonglage", () => T("M0 0H100C100 28 70 42 58 52C70 62 100 76 100 104H0C0 76 30 62 42 52C30 42 0 28 0 0Z")],
      ["balles", "Balles", "jonglage trois ronds", v => suite(v.n, i => { const a = -90 + 360 * i / v.n; return rond(50 * Math.cos(a * RAD), 50 * Math.sin(a * RAD), Math.min(24, 118 / v.n), Math.min(24, 118 / v.n)); }), [["n", "Nombre", 3, 12, 5]]],
      ["chapeau", "Haut-de-forme", "chapeau magicien monsieur loyal", () => [[[20, 0], [84, 0], [82, 48], [22, 48]], [[22.4, 52], [81.6, 52], [81, 64], [23, 64]], T("M0 68H104V74A10 10 0 0 1 94 84H10A10 10 0 0 1 0 74Z")[0]]],
      ["chapeauclown", "Chapeau pointu", "clown fete cone pompon", () => [[[45, 22], [57, 22], [92, 118], [10, 118]], rond(51, 11, 11, 11)]],
      ["noeud", "Nœud papillon", "cravate costume", () => [T("M0 0C20 6 40 22 50 26V46C40 50 20 66 0 72C6 48 6 24 0 0Z")[0], T("M54 24H66V48H54Z")[0], T("M120 0C100 6 80 22 70 26V46C80 50 100 66 120 72C114 48 114 24 120 0Z")[0]]],
      ["loup", "Loup", "masque carnaval venise bal", () => T("M0 20C22 0 44 4 65 16C86 4 108 0 130 20C134 52 114 72 92 68C78 66 72 52 65 46C58 52 52 66 38 68C16 72 -4 52 0 20Z").concat(T("M20 30C32 18 46 24 52 36C42 46 26 46 20 30Z"), T("M110 30C98 18 84 24 78 36C88 46 104 46 110 30Z"))],
      ["faisceau", "Faisceau", "projecteur lumiere poursuite spot", v => { const a = v.a; return T(`M${60 - v.s / 2} 0H${60 + v.s / 2}L${60 + a} 120A${a} ${n1(a * 0.26)} 0 0 1 ${60 - a} 120Z`); }, [["a", "Ouverture", 15, 100, 52], ["s", "Source", 0, 60, 18]]],
      ["rideau", "Rideau", "scene theatre ouverture", () => [T("M0 0H78C74 40 52 78 18 96C22 104 24 112 24 124H0Z")[0], T("M164 0H86C90 40 112 78 146 96C142 104 140 112 140 124H164Z")[0]]],
      ["trapezevolant", "Trapèze volant", "balancoire barre cordes agres", v => { const e = v.e; return [[[0, 0], [e, 0], [e, 110], [110 - e, 110], [110 - e, 0], [110, 0], [110, 110], [118, 110], [118, 110 + e * 1.6], [-8, 110 + e * 1.6], [-8, 110], [0, 110]]]; }, [["e", "Épaisseur", 2, 20, 5]]],
      ["cerceau", "Cerceau aérien", "anneau corde agres", () => [rond(50, 92, 50, 50), rond(50, 92, 44.5, 44.5), T("M47.6 0H52.4V38H47.6Z")[0]]],
      ["monocycle", "Monocycle", "velo roue equilibre", () => [rond(46, 116, 40, 40), rond(46, 116, 33, 33), rond(46, 116, 6, 6)].concat([rect(42.5, 24, 7, 48)], [T("M18 4C34 12 58 12 74 4C78 14 70 21 46 21S14 14 18 4Z")[0]], [rect(42.5, 87, 7, 20), rect(56, 112.5, 13, 7), rect(23, 112.5, 13, 7)])],
      ["bascule", "Bascule", "planche coreenne saut tremplin", () => [[[0, 74], [2, 82], [170, 22], [167, 14]], [[86, 58], [112, 96], [60, 96]]]],
      ["podium", "Podium", "marches gagnant scene", () => [[[0, 46], [48, 46], [48, 14], [96, 14], [96, 62], [144, 62], [144, 104], [0, 104]]]],
      ["tabouret", "Tabouret de piste", "equilibre socle dompteur", () => [T("M6 0H114A6 6 0 0 1 114 12H6A6 6 0 0 1 6 0Z")[0], [[12, 16], [60, 16], [46, 76], [4, 76]].map((q, i) => i === 1 ? [40, 16] : i === 2 ? [36, 76] : q), [[44, 16], [76, 16], [80, 76], [40, 76]], [[80, 16], [108, 16], [116, 76], [84, 76]]]],
      ["ballon", "Ballon", "baudruche fete", () => [T("M46 0C74 0 92 20 92 46C92 76 66 100 50 106H42C26 100 0 76 0 46C0 20 18 0 46 0Z")[0], [[46, 108], [56, 120], [36, 120]]]],
      ["echelle", "Échelle", "barreaux libre monter", v => [rect(0, 0, 54, 170)].concat(suite(v.n + 1, i => { const h = 170 / (v.n + 1); return rect(8, i ? i * h + 3.5 : -0, 38, h - (i && i < v.n ? 7 : 3.5)); }).map((P, i, l) => i === 0 ? rect(8, -1, 38, 170 / (v.n + 1) - 2.5) : i === l.length - 1 ? rect(8, P[0][1], 38, 171 - P[0][1]) : P)), [["n", "Barreaux", 2, 14, 6]]],
      ["roue", "Roue Cyr", "cerceau anneau agres", () => [rond(0, 0, 50, 50), rond(0, 0, 46, 46)]],
      ["fil", "Fil de funambule", "corde equilibre ligne", v => { const L = 300, y = t => 4 * v.c * t * (1 - t); return [[[0, 0]].concat(suite(15, i => [10 + 280 * i / 14, 14 + y(i / 14)]), [[L, 0], [L, 90], [L - 10, 90], [L - 10, 20]], suite(15, i => [290 - 280 * i / 14, 18 + y((14 - i) / 14)]), [[10, 90], [0, 90]])]; }, [["c", "Creux", 0, 50, 14]], { t: 460 }],
      ["couronne", "Couronne", "roi reine", () => [T("M0 20L30 56L60 0L90 56L120 20L110 84H10Z")[0], rect(10, 89, 100, 13)]],
      ["notes", "Note de musique", "son orchestre chanson", () => uni(T("M30 14L92 0V72A17 13 0 1 1 82 60V30L40 40V86A17 13 0 1 1 30 74Z"))],
    ]],
    ["engrenages", "Engrenages", [
      ["roue12", "Roue dentée", "pignon rouage mecanique", D.roue, RO(12, 20, 52, 24, 32)],
      ["demiroue", "Demi-roue", "engrenage quart lever", v => { const n = v.n, r = 50 * (1 - v.p / 100), p = 180 / n; return [[].concat(...suite(n, i => { const a = 180 + (i + 0.5) * p, u = p * 0.27, o = u * 0.74; return [pol(r, a - u), pol(50, a - o), pol(50, a + o), pol(r, a + u)]; }), [[r, 0], ...(v.t ? [[r * 0.36, 0]] : []), ...(v.t ? T(`M${n1(r * 0.36)} 0A${n1(r * 0.36)} ${n1(r * 0.36)} 0 0 0 ${n1(-r * 0.36)} 0Z`)[0].slice(1) : []), [-r, 0]])]; }, [["n", "Dents", 3, 30, 8], ["p", "Profondeur", 4, 50, 18], ["t", "Trou", "coche", 1]]],
      ["cremaillere", "Crémaillère", "dents bande engrenage rail", v => { const L = 300, w = L / v.n; return [[[0, 60]].concat([].concat(...suite(v.n, i => [[i * w + w * 0.12, v.p], [i * w + w * 0.3, 0], [i * w + w * 0.62, 0], [i * w + w * 0.8, v.p]])), [[L, v.p], [L, 60]]).map((q, i) => q)].map(P => { P.splice(1, 0, [0, v.p]); return P; }); }, [["n", "Dents", 3, 40, 12], ["p", "Profondeur", 3, 45, 18]], { t: 460 }],
      ["scie", "Lame de scie", "dents pointues couper roue", v => [[].concat(...suite(v.n, i => { const a = 360 * i / v.n, w = 360 / v.n; return [pol(50 - v.p / 2, a), pol(50, a + w * 0.86)]; })), rond(0, 0, v.t / 2, v.t / 2)].filter((P, i) => !i || v.t > 0), [["n", "Dents", 6, 60, 22], ["p", "Profondeur", 4, 50, 18], ["t", "Trou", 0, 70, 18]]],
      ["ecrou", "Écrou", "vis boulon hexagone", v => [regulier(6, 50, 0), rond(0, 0, v.t / 2, v.t / 2)], [["t", "Trou", 5, 80, 44]]],
      ["vis", "Tête de vis", "cruciforme boulon", () => [rond(0, 0, 50, 50), [[-7, -28], [7, -28], [7, -7], [28, -7], [28, 7], [7, 7], [7, 28], [-7, 28], [-7, 7], [-28, 7], [-28, -7], [-7, -7]]]],
      ["roues", "Deux roues", "engrenages rouages mecanique", () => { const a = D.roue({ n: 14, p: 17, w: 50, q: 26, t: 26, b: 0, i: 0 }).M, b = G.etire(D.roue({ n: 9, p: 25, w: 50, q: 26, t: 30, b: 0, i: 0 }).M, 0.66, 0.66, 0, 0); return G.tourne(a, -2, 0, 0).concat(G.deplace(G.tourne(b, 6.57, 0, 0), 63.5, 47.1)); }],
      ["malte", "Croix de Malte", "mecanisme geneve montre horloge", v => { const n = v.n, d = 50 / Math.cos(Math.PI / n), e = []; suite(n, i => { const a = -90 + 360 * i / n; e.push(G.tourne([rect(16, -3.6, 60, 7.2)], a, 0, 0)[0]); const c = pol(d, a + 180 / n), r = 50 * Math.tan(Math.PI / n) * 0.8; e.push(rond(c[0], c[1], r, r)); }); return G.combine([rond(0, 0, 50, 50)], uni(...e), "moins").concat([rond(0, 0, 7, 7)]); }, [["n", "Fentes", 4, 10, 6]]],
      ["came", "Came", "oeuf mecanique excentrique", () => T("M40 0C54 0 62 16 68 34C80 66 76 104 40 104S0 66 12 34C18 16 26 0 40 0Z").concat([rond(40, 68, 11, 11)])],
      ["helice", "Hélice", "ventilateur tourner pales", v => suite(v.n, i => { const a = 360 * i / v.n - 90, P = T("M7 -3C16 -20 40 -22 50 -6C44 4 24 10 8 5Z")[0]; return G.tourne([P], a, 0, 0)[0]; }).concat([rond(0, 0, 5.5, 5.5)]), [["n", "Pales", 2, 9, 3]]],
    ]],
    ["organiques", "Organiques", [
      ["tache", "Tache", "blob encre goutte peinture", D.tache, TA(8, 42, 20, 3)],
      ["nuage", "Nuage", "ciel meteo pluie", D.nuage, [["n", "Bosses", 3, 12, 5], GR(2)]],
      ["nuagerond", "Nuage rond", "fumee mouton mousse", v => { const h = tirage(v.g, v.n); return [festons(suite(v.n, i => { const a = 360 * i / v.n, k = 1 - 0.2 * h(); return [70 * k * Math.cos(a * RAD), 46 * k * Math.sin(a * RAD)]; }), 1.04)]; }, [["n", "Bosses", 5, 22, 10], GR(4)]],
      ["collines", "Collines", "vague bas paysage dunes section", v => { const h = tirage(v.g, v.n), n = v.n, L = 320, P = suite(n + 1, i => [L * i / n, v.a * h()]), k = L / n * 0.4; return [P.map((q, i) => [q[0], q[1], "c", q[0] - (i ? k : 0), q[1], q[0] + (i < n ? k : 0), q[1]]).concat([[L, 110], [0, 110]])]; }, [["n", "Bosses", 2, 16, 5], ["a", "Hauteur", 5, 90, 56], GR(5)], { t: 520 }],
      ["mer", "Mer", "vagues eau bas section", v => D.vagues(Object.assign({ f: 1 }, v)), [["n", "Vagues", 1, 16, 4], ["a", "Creux", 2, 60, 18], ["d", "Commencer en bas", "coche", 0]], { t: 520 }],
      ["haricot", "Haricot", "rein courbe", () => T("M22 8C48 -8 72 16 86 38C102 64 92 98 66 98C44 98 46 78 34 66C20 52 -6 28 22 8Z")],
      ["oeuf", "Œuf", "poule paques", () => T("M46 0C74 0 92 42 92 74C92 102 72 118 46 118S0 102 0 74C0 42 18 0 46 0Z")],
      ["flamme", "Flamme", "feu bougie brule", () => T("M46 0C56 30 86 46 86 82C86 110 66 128 43 128C18 128 0 110 0 86C0 66 10 58 14 42C24 50 28 58 30 66C42 50 50 28 46 0Z")],
      ["eclaboussure", "Éclaboussure", "splash peinture encre gouttes", v => { const h = tirage(v.g, v.n), n = v.n, P = [].concat(...suite(n, i => { const a = 360 * i / n, w = 360 / n, R = 34 + 16 * h(); return [pol(20 + 5 * h(), a), pol(R, a + w * 0.42), pol(R + 1, a + w * 0.58)]; })), M = [lisse(P, 0.9)]; const L = G.enLigne(M[0], 3), D_ = []; for (let i = 0; i < v.k * 4 && D_.length < v.k; i++) { const a = h() * 360, d = 40 + 20 * h(), r = 1.6 + 3.6 * h(), q = pol(d, a); if (!G.dedans([M[0]], q[0], q[1]) && L.every(z => Math.hypot(z[0] - q[0], z[1] - q[1]) > r + 1.5) && D_.every(z => Math.hypot(z[0] - q[0], z[1] - q[1]) > r + z[2] + 1.5)) D_.push([q[0], q[1], r]); } return M.concat(D_.map(q => rond(q[0], q[1], q[2], q[2]))); }, [["n", "Jets", 5, 20, 10], ["k", "Gouttes", 0, 20, 9], GR(6)]],
      ["fantome", "Fantôme", "halloween peur drap", () => T("M0 116V50A50 50 0 0 1 100 50V116L83 100L67 116L50 100L33 116L17 100Z").concat([rond(34, 48, 7, 10), rond(66, 48, 7, 10)])],
      ["galets", "Galets", "cailloux pierres taches", v => { const h = tirage(v.g, 1); return suite(v.n, i => G.deplace([G.etire([tache(7, 24, v.g * 10 + i, 1.25, 0.8)], 0.7 - 0.18 * h(), 0.7 - 0.18 * h(), 0, 0)[0]], i * 92, 12 * h())[0]); }, [["n", "Nombre", 2, 8, 3], GR(4)], { t: 380 }],
      ["fumee", "Volute", "fumee vapeur tourbillon", () => T("M34 130C10 108 6 84 26 68C44 54 44 42 34 34C26 28 16 34 18 44C6 36 10 14 30 14C54 14 62 42 46 62C32 78 26 92 46 112C54 120 58 126 34 130Z")],
    ]],
    ["nature", "Nature", [
      ["coeur", "Cœur", "amour aimer", () => T("M50 92C20 68 0 50 0 28C0 10 13 0 27 0C37 0 45 5 50 14C55 5 63 0 73 0C87 0 100 10 100 28C100 50 80 68 50 92Z")],
      ["coeurtordu", "Cœur tordu", "amour bancal main levee", () => T("M44 102C22 72 0 58 2 30C4 6 34 2 46 24C56 -4 98 -6 104 24C108 54 72 70 44 102Z")],
      ["feuille", "Feuille", "arbre plante", () => T("M40 0C78 26 90 66 40 120C-10 66 2 26 40 0Z")],
      ["feuillenervure", "Feuille à nervure", "arbre plante", () => [T("M46 0C84 28 94 66 46 118Z")[0], T("M42 0C4 28 -6 66 42 118V140H46V122H42Z")[0]].map((P, i) => i ? T("M42 0C4 28 -6 66 42 118Z")[0] : P).concat([rect(41, 122, 6, 24)])],
      ["feuilledent", "Feuille dentelée", "arbre orme ortie", v => { const n = v.n, W = t => 36 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.85)), 0.85), r = []; for (let i = 1; i < n; i++) { const t = i / n; r.push([W(t) * 0.9, 128 * t], [W(t) + 26 / n + 2, 128 * t - 40 / n]); } r.push([2.2, 128], [2.2, 146]); return [[[0, 0]].concat(r, r.slice().reverse().map(q => [-q[0], q[1]]))]; }, [["n", "Dents", 4, 16, 8]]],
      ["trefle", "Trèfle", "chance feuille", v => { const n = v.n, l = suite(n, i => { const q = pol(24, -90 + 360 * i / n + (n % 2 ? 0 : 45)); return rond(q[0], q[1], n > 3 ? 19 : 21, n > 3 ? 19 : 21); }); return uni(...l, regulier(n, 14, -90 + (n % 2 ? 180 : 0)), T("M-3 0H3C4 26 8 44 18 56H8C-1 44 -4 26 -3 0Z")[0]); }, [["n", "Feuilles", 3, 5, 3]]],
      ["fleur", "Fleur", "petales marguerite printemps", D.fleur, [["n", "Pétales", 3, 20, 6], ["k", "Creux", 0, 100, 72], ["c", "Cœur", 0, 90, 0]]],
      ["marguerite", "Marguerite", "fleur petales paquerette", v => suite(v.n, i => { const P = change(rond(0, -33, Math.min(9, 88 / v.n), 17), (x, y) => [x, y]); return G.tourne([P], 360 * i / v.n, 0, 0)[0]; }).concat([rond(0, 0, 12.5, 12.5)]), [["n", "Pétales", 5, 24, 11]]],
      ["tulipe", "Tulipe", "fleur printemps", () => uni(T("M0 0C10 4 18 10 22 18C26 8 32 2 38 0C44 2 50 8 54 18C58 10 66 4 76 0C82 34 72 62 41 64V84C52 66 66 62 80 64C74 84 60 94 41 94V132H35V94C16 94 2 84 -4 64C10 62 24 66 35 84V64C4 62 -6 34 0 0Z"))],
      ["arbre", "Arbre", "foret chene feuillage", () => uni(festons(suite(9, i => { const a = 360 * i / 9; return [54 + 44 * Math.cos(a * RAD), 44 + 38 * Math.sin(a * RAD)]; }), 1.06), T("M46 70H62C61 100 64 118 72 128H36C44 118 47 100 46 70Z")[0])],
      ["sapin", "Sapin", "arbre noel foret", v => { const n = v.n, r = [], H = 104 / n; for (let i = 0; i < n; i++) { const a = 8 + i * 11, b = 24 + i * 32 / n * 2; if (i) r.push([a * 0.9, i * H]); r.push([b * 0.92, (i + 1) * H]); } const d = r.concat([[8, 104], [8, 124]]); return [[[0, 0]].concat(d, d.slice().reverse().map(q => [-q[0], q[1]]))]; }, [["n", "Étages", 2, 7, 3]]],
      ["montagnes", "Montagnes", "alpes sommet paysage neige", () => [[[0, 100], [46, 26], [66, 56], [100, 0], [170, 100]]]],
      ["poisson", "Poisson", "mer animal", () => T("M0 36C22 6 66 0 96 30L130 6C124 26 124 46 130 66L96 42C66 72 22 66 0 36Z").concat([rond(26, 31, 4.5, 4.5)])],
      ["papillon", "Papillon", "insecte ailes", () => [T("M56 42C48 8 8 -8 2 16C-4 42 26 58 56 54Z")[0], T("M56 57C28 57 12 78 22 94C34 110 54 88 56 62Z")[0], T("M64 42C72 8 112 -8 118 16C124 42 94 58 64 54Z")[0], T("M64 57C92 57 108 78 98 94C86 110 66 88 64 62Z")[0], rond(60, 56, 2.2, 28)]],
      ["mouette", "Oiseau", "mouette vol ailes", () => T("M0 18C22 -4 46 4 60 32C74 4 98 -4 120 18C98 12 76 24 60 54C44 24 22 12 0 18Z")],
      ["patte", "Patte", "animal chien chat empreinte", () => [rond(16, 40, 10, 14), rond(40, 16, 11, 16), rond(70, 16, 11, 16), rond(94, 40, 10, 14), T("M55 44C70 44 78 60 88 72C98 86 86 100 72 96C62 93 48 93 38 96C24 100 12 86 22 72C32 60 40 44 55 44Z")[0]]],
      ["champignon", "Champignon", "foret", () => T("M0 54C0 22 24 0 55 0S110 22 110 54C96 60 80 62 70 62C70 82 72 98 80 112H30C38 98 40 82 40 62C30 62 14 60 0 54Z")],
      ["pomme", "Pomme", "fruit", () => [T("M46 26C58 12 92 16 92 56C92 88 68 112 54 108C49 106 43 106 38 108C24 112 0 88 0 56C0 16 34 12 46 26Z")[0], T("M48 18C48 6 58 -4 72 -4C72 10 62 18 48 18Z")[0]]],
      ["cactus", "Cactus", "desert plante", () => T("M36 124V84H24C8 84 0 74 0 60V44A8 8 0 0 1 16 44V58C16 65 19 68 26 68H36V16A15 15 0 0 1 66 16V52H76C83 52 86 49 86 42V28A8 8 0 0 1 102 28V44C102 58 94 68 78 68H66V124Z")],
      ["eclair", "Éclair", "orage foudre energie", () => [[[56, 0], [0, 66], [34, 66], [18, 120], [84, 44], [46, 44], [72, 0]]]],
      ["etoilemer", "Étoile de mer", "plage animal", () => ({ M: [etoileR(5, 50, 0.44)], r: 100 })],
      ["grandevague", "Grande vague", "mer hokusai surf eau", () => T("M0 104C34 104 48 76 56 48C66 14 98 -2 132 14C108 16 98 32 102 48C106 62 124 66 138 56C134 84 150 104 186 104Z")],
      ["plume", "Plume", "oiseau ecrire legere", () => [T("M12 126C4 92 14 36 74 0C88 40 72 86 28 98L18 128Z")[0]]],
      ["lunenuage", "Soleil couchant", "horizon demi soleil matin", v => [T("M22 60A38 38 0 0 1 98 60Z")[0]].concat(suite(v.n, i => { const a = 180 + 180 * (i + 0.5) / v.n, w = 60 / v.n; return [pol(44, a - w, 60, 60), pol(60, a, 60, 60), pol(44, a + w, 60, 60)]; }), [rect(0, 66, 120, 6)]), [["n", "Rayons", 3, 20, 9]]],
      ["arcenciel", "Arc-en-ciel", "couleurs pluie bandes", v => suite(v.n, i => { const e = 34 / v.n; return secteur(50 - (i + 0.72) * e, 50 - i * e, 180, 360); }), [["n", "Bandes", 2, 8, 4]]],
    ]],
    ["cadres", "Cadres et morceaux", [
      ["cadre", "Cadre", "bordure trou rectangle", v => { const e = v.e * 0.45; return [rect(0, 0, 150, 100).map(q => [q[0], q[1], v.r]), rect(e, e, 150 - 2 * e, 100 - 2 * e).map(q => [q[0], q[1], v.r])]; }, [["e", "Épaisseur", 2, 98, 28], ARR()]],
      ["passepartout", "Passe-partout ovale", "cadre portrait medaillon trou", v => [rect(0, 0, 100, 125), rond(50, 62.5, 50 - v.e * 0.4, 62.5 - v.e * 0.4)], [["e", "Marge", 2, 98, 24]]],
      ["cadrebancal", "Cadre bancal", "tordu penche trou", v => { const h = tirage(v.g), e = v.e * 0.4, f = () => e * (0.45 + 1.1 * h()); return [rect(0, 0, 150, 100), [[f(), f()], [150 - f(), f()], [150 - f(), 100 - f()], [f(), 100 - f()]]]; }, [["e", "Épaisseur", 4, 90, 36], GR(4)]],
      ["carreaux", "Carreaux", "grille fenetre mosaique", D.carreaux, CA(3, 2, 5)],
      ["biaisbandes", "Bandes penchées", "stores diagonales rayures", D.bandesBiais, [["n", "Bandes", 2, 24, 5], ["a", "Pente", -60, 60, 18], ["e", "Écart", 0, 25, 6]]],
      ["mosaique", "Mosaïque tordue", "carreaux bancals grille", D.tresses, [["c", "Colonnes", 1, 10, 3], ["k", "Rangées", 1, 10, 2], ["f", "Force", 0, 60, 34], ["e", "Écart", 0, 16, 4.5, 0.5], GR(3)]],
      ["verre", "Éclats de verre", "brise vitrail casse morceaux mosaique", D.verre, [["n", "Éclats", 3, 40, 11], ["e", "Écart", 0, 16, 3, 0.5], GR(3)]],
      ["damier", "Damier", "echecs carreaux", v => { const w = 150 / v.c, h = 100 / v.k, r = []; for (let j = 0; j < v.k; j++) for (let i = 0; i < v.c; i++) if ((i + j) % 2 === 0) r.push(rect(i * w + 0.01, j * h + 0.01, w - 0.02, h - 0.02)); return { M: r, cadre: { x: 0, y: 0, l: 150, h: 100 } }; }, [["c", "Colonnes", 2, 16, 6], ["k", "Rangées", 1, 12, 4]]],
      ["hublots", "Hublots", "ronds cercles points", D.ronds, [["c", "Colonnes", 1, 12, 3], ["k", "Rangées", 1, 12, 1], ["t", "Taille", 10, 99, 92]]],
      ["rayonspiste", "Rayons de piste", "soleil affiche cirque retro eventail", D.rayons, [["n", "Rayons", 3, 36, 12], ["x", "Centre →", 0, 100, 50], ["y", "Centre ↓", 0, 100, 50], ["a", "Tourner", 0, 90, 5]]],
      ["cible", "Cible", "cercles concentriques onde", v => suite(v.n * 2 - 1, i => { const r = 50 * (1 - i / (v.n * 2 - 1 + 0.4)); return rond(0, 0, r, r); }), [["n", "Cercles", 2, 12, 3]]],
      ["ondes", "Bandes ondulées", "vagues eau rayures", v => { const L = 150, H = 100, p = (H + v.e) / v.n, n = 6, w = L / n, a = v.a / 2; return { M: suite(v.n, j => { const y0 = j * p, P = suite(n + 1, i => { const y = y0 + a * Math.cos(i * Math.PI); return [i * w, y, "c", i * w - (i ? w * 0.3642 : 0), y, i * w + (i < n ? w * 0.3642 : 0), y]; }); return P.concat(G.rebours(change(P, (x, y) => [x, y + p - v.e]))); }) }; }, [["n", "Bandes", 2, 16, 5], ["a", "Creux", 0, 40, 10], ["e", "Écart", 1, 20, 6]]],
      ["ruche", "Nid d'abeille", "hexagones ruche alveoles", v => { const r = 20, w = r * Math.sqrt(3), M = []; for (let j = 0; j < v.k; j++) for (let i = 0; i < v.c - (j % 2); i++) M.push(rentre(regulier(6, r, -90, i * w + (j % 2) * w / 2, j * r * 1.5), v.e / 2)); return M; }, [["c", "Colonnes", 1, 9, 4], ["k", "Rangées", 1, 9, 3], ["e", "Écart", 0, 14, 4]]],
      ["briques", "Briques", "mur", v => { const L = 150, H = 100, h = (H - v.e * (v.k - 1)) / v.k, w = (L - v.e * (v.c - 1)) / v.c, M = []; for (let j = 0; j < v.k; j++) { const y = j * (h + v.e); if (j % 2 === 0) for (let i = 0; i < v.c; i++) M.push(rect(i * (w + v.e), y, w, h)); else for (let i = 0; i <= v.c; i++) { const x0 = Math.max(0, (i - 0.5) * (w + v.e)), x1 = Math.min(L, (i - 0.5) * (w + v.e) + w); if (x1 > x0 + 0.5) M.push(rect(x0, y, x1 - x0, h)); } } return M; }, [["c", "Colonnes", 1, 10, 3], ["k", "Rangées", 2, 16, 5], ["e", "Écart", 0, 14, 4]]],
      ["dechiredeux", "Déchiré en deux", "papier coupe morceaux separation", v => { const h = tirage(v.g), n = 22, L = 150, H = 100, l = suite(n + 1, i => [L * i / n, H * v.y / 100 + v.p * (0.5 - i / n) + (h() - 0.5) * v.f]), m = l.map(q => [q[0], q[1] + v.e + (h() - 0.5) * v.f * 0.35]); return { M: [[[0, 0], [L, 0]].concat(l.slice().reverse()), m.concat([[L, H], [0, H]])], cadre: { x: 0, y: 0, l: L, h: H } }; }, [["y", "Place", 15, 85, 48], ["p", "Pente", -60, 60, 16], ["f", "Force", 0, 30, 9], ["e", "Écart", 1, 25, 7], GR(3)]],
      ["puzzle", "Pièce de puzzle", "jeu assembler", () => T("M0 24H36C44 24 44 18 40 13C33 5 40 -4 50 -4S67 5 60 13C56 18 56 24 64 24H100V60C100 68 106 68 111 64C119 57 128 64 128 74S119 91 111 84C106 80 100 80 100 88V124H64C56 124 56 118 60 113C67 105 60 96 50 96S33 105 40 113C44 118 44 124 36 124H0V88C0 80 6 80 11 84C19 91 28 84 28 74S19 57 11 64C6 68 0 68 0 60Z")],
    ]],
    ["signes", "Signes", [
      ["coche", "Coche", "valider ok oui", () => [[[0, 54], [16, 38], [40, 62], [88, 10], [104, 26], [40, 94]]]],
      ["oeil", "Œil", "voir regard vision", v => T("M0 44C26 10 50 0 76 0S126 10 152 44C126 78 102 88 76 88S26 78 0 44Z").concat([rond(76, 44, v.i * 0.36, v.i * 0.36), rond(76, 44, v.p * 0.36, v.p * 0.36)]), [["i", "Iris", 20, 100, 82], ["p", "Pupille", 5, 80, 40]]],
      ["infini", "Infini", "boucle huit", v => { const w = v.e * 0.36, n = w * 0.72, i = 30 - w; return T(`M30 0C48 0 58 ${n1(20 - n * 0.9)} 70 ${n1(30 - n)}C82 ${n1(20 - n * 0.9)} 92 0 110 0A30 30 0 0 1 110 60C92 60 82 ${n1(40 + n * 0.9)} 70 ${n1(30 + n)}C58 ${n1(40 + n * 0.9)} 48 60 30 60A30 30 0 0 1 30 0ZM30 ${n1(w)}A${n1(i)} ${n1(i)} 0 0 0 30 ${n1(60 - w)}C${n1(30 + i * 0.7)} ${n1(60 - w)} ${n1(58 - n)} 41 ${n1(70 - n)} 30C${n1(58 - n)} 19 ${n1(30 + i * 0.7)} ${n1(w)} 30 ${n1(w)}ZM110 ${n1(w)}A${n1(i)} ${n1(i)} 0 0 1 110 ${n1(60 - w)}C${n1(110 - i * 0.7)} ${n1(60 - w)} ${n1(82 + n)} 41 ${n1(70 + n)} 30C${n1(82 + n)} 19 ${n1(110 - i * 0.7)} ${n1(w)} 110 ${n1(w)}Z`); }, [["e", "Épaisseur", 4, 60, 32]]],
      ["anneaux", "Anneaux liés", "union alliance olympique chaine", v => G.reunit(suite(v.n, i => ({ l: [rond(i * 58, 0, 42, 42), rond(i * 58, 0, 32, 32)], regle: "evenodd" }))), [["n", "Nombre", 2, 6, 3]], { t: 320 }],
      ["exclamation", "Point d'exclamation", "attention", () => [[[0, 0], [30, 0], [23, 78], [7, 78]], rond(15, 98, 13, 13)]],
      ["interrogation", "Point d'interrogation", "question aide", () => T("M0 32C0 12 16 0 36 0C58 0 74 13 74 33C74 58 46 58 46 82H26C26 48 52 50 52 33C52 24 46 19 36 19C27 19 21 24 21 32Z").concat([rond(36, 102, 13, 13)])],
      ["guillemets", "Guillemets", "citation parole", () => [[[38, 0], [54, 0], [22, 40], [54, 80], [38, 80], [6, 40]], [[80, 0], [96, 0], [64, 40], [96, 80], [80, 80], [48, 40]]]],
      ["guillemetsronds", "Guillemets ronds", "citation virgules", () => ["M22 44A20 20 0 1 0 0 24C0 50 10 66 28 74L34 64C24 58 20 52 22 44Z", "M76 44A20 20 0 1 0 54 24C54 50 64 66 82 74L88 64C78 58 74 52 76 44Z"].map(d => T(d)[0])],
      ["diese", "Dièse", "mot cle hashtag", () => uni([[28, 0], [42, 0], [28, 110], [14, 110]], [[72, 0], [86, 0], [72, 110], [58, 110]], [[8, 30], [104, 30], [102, 43], [6, 43]], [[-2, 67], [94, 67], [92, 80], [-4, 80]])],
      ["loupe", "Loupe", "chercher agrandir", () => uni(rond(40, 40, 40, 40), G.tourne([rect(74, 33, 52, 14)], 45, 40, 40)[0]).concat([rond(40, 40, 28, 28)])],
      ["cle", "Clé", "ouvrir secret", () => uni(rond(28, 28, 28, 28), rect(50, 21, 92, 14), rect(112, 30, 12, 22), rect(130, 30, 12, 28)).concat([rond(28, 28, 15, 15)])],
      ["cadenas", "Cadenas", "ferme securite prive", () => [rect(0, 52, 96, 78)].concat([T("M16 48V32A32 32 0 0 1 80 32V48H66V32A18 18 0 0 0 30 32V48Z")[0], T("M48 78A9 9 0 0 1 53 94.5L56 112H40L43 94.5A9 9 0 0 1 48 78Z")[0]])],
      ["ampoule", "Ampoule", "idee lumiere", () => [T("M42 0C66 0 84 18 84 42C84 58 74 66 68 78C66 84 64 90 64 94H20C20 90 18 84 16 78C10 66 0 58 0 42C0 18 18 0 42 0Z")[0], rect(20, 98, 44, 9), T("M24 111H60C58 122 50 128 42 128S26 122 24 111Z")[0]]],
      ["spirale", "Spirale", "tourbillon hypnose escargot", v => { const k = v.n * 12, pas = 30, a = 50 / k, e = v.e / 100 * 50 / v.n / 2, p = (i, s) => pol(Math.max(0.4, a * i + s * e * Math.min(1, i / 8)), i * pas), h = s => suite(k + 1, i => { const q = p(i, s), d = 0.01, u = p(i - d, s), z = p(i + d, s), L = 1 / 3 / (2 * d); return [q[0], q[1], "c", q[0] - (i ? (z[0] - u[0]) * L : 0), q[1] - (i ? (z[1] - u[1]) * L : 0), q[0] + (i < k ? (z[0] - u[0]) * L : 0), q[1] + (i < k ? (z[1] - u[1]) * L : 0)]; }).slice(2); return [h(1).concat(G.rebours(h(-1)))]; }, [["n", "Tours", 1, 7, 3], ["e", "Épaisseur", 10, 90, 48]]],
      ["accolade", "Accolade", "parenthese crochet", () => T("M56 0V14C40 14 38 20 38 32C38 52 40 58 20 62C40 66 38 72 38 92C38 104 40 110 56 110V124C32 124 22 116 22 96C22 76 24 70 0 69V55C24 54 22 48 22 28C22 8 32 0 56 0Z")],
      ["repere", "Repère de carte", "lieu adresse plan epingle pin", () => T("M44 0C68 0 88 19 88 43C88 74 58 96 44 124C30 96 0 74 0 43C0 19 20 0 44 0Z").concat([rond(44, 43, 17, 17)])],
      ["bulles3", "Trois points", "suite plus menu", () => suite(3, i => rond(i * 36, 0, 12, 12))],
      ["pause", "Pause", "video arret", () => [rect(0, 0, 30, 100), rect(52, 0, 30, 100)]],
    ]],
  ];
  /* D'autres départs pour un même dessin : [après quelle forme, clé, nom, mots, valeurs, plus] */
  const VARIANTES = [
    ["polygone", "pentagone", "Pentagone", "cinq", { n: 5 }], ["polygone", "hexagone", "Hexagone", "six ruche", { n: 6, a: 30 }], ["polygone", "hexadebout", "Hexagone debout", "six ruche", { n: 6 }], ["polygone", "heptagone", "Heptagone", "sept", { n: 7 }], ["polygone", "octogone", "Octogone", "huit stop", { n: 8, a: 22.5 }], ["polygone", "decagone", "Décagone", "dix", { n: 10 }], ["polygone", "dodecagone", "Dodécagone", "douze", { n: 12 }],
    ["trapeze", "trapezebas", "Trapèze retourné", "", { p: -30 }], ["parallelo", "parallelog", "Parallélogramme à gauche", "penche", { p: -34 }],
    ["etoile", "etoile3", "Étoile à 3 branches", "", { n: 3, k: 24 }], ["etoile", "etoile4", "Étoile à 4 branches", "", { n: 4, k: 34 }], ["etoile", "etoile6", "Étoile à 6 branches", "", { n: 6, k: 57.7 }], ["etoile", "etoile8", "Étoile à 8 branches", "", { n: 8, k: 58 }], ["etoile", "etoile12", "Étoile à 12 branches", "soleil", { n: 12, k: 70 }], ["etoile", "eclat24", "Pastille", "badge prix macaron", { n: 24, k: 88 }], ["etoile", "etoileronde", "Étoile ronde", "arrondie douce", { n: 5, k: 52, r: 70 }], ["etoile", "etoiletourne", "Étoile qui tourne", "helice shuriken scie", { n: 6, k: 46, t: 26 }],
    ["etincelle", "etincelle8", "Scintillement", "brillant", { n: 8, k: 34 }], ["nova", "nova8", "Rose des vents", "boussole", { n: 4, c: 72, k: 26 }], ["rosace", "rosace12", "Rosace serrée", "entrelacs", { n: 12 }],
    ["fleche", "flechelongue", "Flèche longue", "direction", { l: 220, h: 60, t: 30 }], ["fleche", "flecheronde2", "Flèche douce", "arrondie", { l: 40, h: 60, t: 46, r: 40 }],
    ["bulle", "bullecarree", "Bulle carrée", "parole dialogue", { x: 14, p: -10, q: 30, r: 0 }], ["bulle", "bulleronde", "Bulle ronde", "parole dialogue sms", { x: 80, p: 18, q: 26, r: 100 }],
    ["dechire", "dechirebas", "Déchiré en bas", "papier arrache", { h: 0, d: 0, b: 1, g: 0, f: 12 }], ["dechire", "dechirehaut", "Déchiré en haut", "papier arrache", { h: 1, d: 0, b: 0, g: 0, f: 12 }], ["dechire", "dechirebande", "Bande déchirée", "papier arrache haut bas", { h: 1, d: 0, b: 1, g: 0, f: 14, n: 13 }], ["dechire", "dechiredroite", "Déchiré à droite", "papier arrache", { h: 0, d: 1, b: 0, g: 0, f: 11 }],
    ["cranter", "cranterbas", "Dents en bas", "zigzag bord section", { h: 0, d: 0, b: 1, g: 0, n: 14, p: 10 }], ["dentelle", "store", "Store", "auvent marquise festons bas", { h: 0, d: 0, b: 1, g: 0, n: 7, s: 1 }], ["dentelle", "mordu", "Bord mordu", "perfore creux", { h: 1, d: 1, b: 1, g: 1, n: 12, s: 0 }],
    ["roue12", "roue8", "Petite roue", "pignon rouage", { n: 8, p: 26, t: 36 }], ["roue12", "roue24", "Grande roue", "pignon rouage", { n: 24, p: 13, t: 40, w: 50 }], ["roue12", "rouerayons", "Roue à rayons", "pignon horloge", { n: 20, p: 13, t: 12, b: 5 }], ["roue12", "rouepleine", "Roue pleine", "pignon rouage", { n: 12, t: 0 }], ["roue12", "roueronde", "Roue douce", "pignon arrondie", { n: 10, p: 24, t: 34, r: 80 }], ["roue12", "rouebancale", "Roue bancale", "pignon tordue", { n: 11, p: 26, t: 30, i: 46 }], ["roue12", "rouepointue", "Roue pointue", "pignon scie", { n: 16, p: 24, w: 100, q: 100, t: 30 }],
    ["tache", "galet", "Galet", "caillou pierre", { n: 6, i: 20, e: 45, g: 2 }], ["tache", "flaque", "Flaque", "eau", { n: 11, i: 46, e: 110, g: 5 }], ["tache", "amibe", "Amibe", "cellule", { n: 13, i: 62, e: 0, g: 9 }], ["tache", "patate", "Patate", "ronde bancale", { n: 5, i: 34, e: 10, g: 7 }],
    ["fleur", "fleur5", "Fleur à 5 pétales", "cerisier", { n: 5, k: 84, c: 34 }], ["fleur", "fleur12", "Fleur serrée", "petales", { n: 12, k: 100, c: 46 }], ["trefle", "trefle4", "Trèfle à 4 feuilles", "chance", { n: 4 }],
    ["carreaux", "triptyque", "Triptyque", "trois panneaux verticales", { c: 3, k: 1, e: 6 }], ["carreaux", "bandesvert", "Bandes verticales", "rayures lamelles", { c: 7, k: 1, e: 5 }], ["carreaux", "persienne", "Persienne", "store bandes horizontales", { c: 1, k: 8, e: 4 }], ["carreaux", "fenetre", "Fenêtre", "quatre carreaux", { c: 2, k: 2, e: 6 }], ["hublots", "pointsgrille", "Points", "trame ronds grille", { c: 9, k: 6, t: 62 }],
    ["rayonspiste", "rayonscoin", "Rayons du coin", "soleil affiche", { n: 14, x: 0, y: 100, a: 0 }], ["rayonspiste", "rayonsbas", "Rayons du bas", "soleil affiche levant", { n: 16, x: 50, y: 100, a: 0 }],
    ["arc", "arcfin", "Arc fin", "demi cercle", { a: 220, e: 14 }], ["anneau", "anneaufin", "Anneau fin", "cercle cyr", { e: 10 }], ["coupes", "biseaux", "Quatre biseaux", "coins coupes octogone plaque", { t: 18, a: 1, b: 1, c: 1, d: 1 }],
  ];
  const CLES = {}, nu = s => String(s || "").toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  FAMILLES.forEach(([fam, nomFam, l]) => {
    const r = []; l.forEach(([k, nom, mots, fait, reg, plus]) => {
      const f = { k, nom, fam, mots: nu([nom, mots, nomFam].join(" ")), fait, reg: reg || [], t: (plus || {}).t || 240, v: {} }; f.reg.forEach(x => { f.v[x[0]] = /^(coche|graine)$/.test(x[2]) ? x[3] : x[4]; }); r.push(CLES[k] = f);
      VARIANTES.filter(x => x[0] === k).forEach(([, c, n, m, v, p]) => r.push(CLES[c] = Object.assign({}, f, { k: c, nom: n, mots: nu([n, m, mots, nomFam].join(" ")), v: Object.assign({}, f.v, v) }, p)));
    });
    FAMILLES.find(x => x[0] === fam)[2] = r;
  });
  function forme(f, v) {               // une forme de la banque, avec ses réglages, prête à découper : { p, m, r, l, h… }
    const F = typeof f === "string" ? CLES[f] : f; let x = F.fait(Object.assign({}, F.v, v)); if (Array.isArray(x)) x = { M: x };
    const tr = G.enCadre(x.M, x.cadre), k = F.t / Math.max(tr.l, tr.h); tr.l = Math.max(1, Math.round(tr.l * k)); tr.h = Math.max(1, Math.round(tr.h * k));
    if (x.r > 0) tr.r = x.r; if (x.trm > 0) Object.assign(tr, { trm: x.trm, trn: x.trn || 5, gr: x.gr || 5 }); return tr;
  }
  function cherche(q) {                // tous les mots, dans n'importe quel ordre ; un mot peut n'être que commencé
    const m = nu(q).split(" ").filter(Boolean); if (!m.length) return [];
    const t = Object.values(CLES).map(f => { const l = " " + f.mots, n = " " + nu(f.nom); if (!m.every(x => l.includes(" " + x) || (x.length > 3 && l.includes(" " + x.replace(/s$/, ""))))) return null; return [f, m.reduce((s, x) => s + (n.includes(" " + x) ? 0 : 1), 0)]; }).filter(Boolean);
    return t.sort((a, b) => a[1] - b[1]).map(x => x[0]);
  }
  return { FAMILLES, CLES, forme, cherche, nu };
})();
