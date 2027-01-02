/* Origami Atelier : des objets rangés en figure (en grille, en cercle, en éventail, en spirale, le long d'un trait…). Ici, le calcul des places, sans rien toucher à la
   page ; les objets et les cases du volet : plus-ranger-volet.js. La page, elle, n'en sait rien : chaque objet garde sa place, son angle et sa taille, comme à la main.
     it.d.rg, it.t.rg, it.m.rg   sur chacun des objets rangés, et sur chaque appareil à part :
          i : son rang ; r, k : son angle et son échelle avant d'être rangé ; rr, kk : ce que la figure en a fait (bougés à la main depuis, c'est le nouvel avant) ;
          o, c : son opacité et sa couleur d'avant, quand la figure les change ; p : la figure, sur le premier seulement
     p { f : la figure (FIGURES_RANG), ses réglages, puis ce qu'elles ont toutes : z (la taille de tout, %), gr (toute la figure penchée de), t (tourner avec la figure),
         o (l'ordre : inv, mel), pr, pk, po, pc (ce que devient le dernier : tourné de tant, taille, opacité, couleur), dp, da, dk, g (du désordre : px, degrés, %, tirage),
         n : le nombre, quand ce sont les copies d'un même objet (« Répéter ») } */
"use strict";
const SOUS_RANG = Math.PI / 180;
/* Chaque figure : nom, ce qu'elle fait, ses réglages [clé, étiquette, min, max, unité, mot d'aide] ou [clé, étiquette, { liste }], dep(u, L) : ses réglages de départ pour ces
   objets (u : leurs boîtes, L : la largeur offerte), pose(u, p) : leurs milieux [{ x, y, a }], a : l'angle qu'ils prennent en tournant avec elle */
const FIGURES_RANG = (() => {
  const max = (u, k) => Math.max(...u.map(b => b[k])), somme = (u, k) => u.reduce((n, b) => n + b[k], 0), moy = (u, k) => somme(u, k) / u.length, r0 = Math.round;
  const ECART = ["e", "Écart →", -400, 400, "px", "Négatif : ils se chevauchent"], ECARTV = ["v", "Écart ↓", -400, 400, "px", "Négatif : ils se chevauchent"];
  const rangees = (u, p, larg) => {   // des rangées l'une sous l'autre : larg(rang) → combien d'objets elle prend
    const l = [], W = max(u, "w") + p.e, H = max(u, "h") + p.v; let i = 0, k = 0;
    while (i < u.length) { const plein = larg(k), m = Math.min(plein, u.length - i); for (let j = 0; j < m; j++) l.push({ x: j * W, y: k * H, a: 0, k, m, plein }); i += m; k++; }
    return { l, W, H, n: k };
  };
  const suite = (u, e, co, si) => {   // l'un après l'autre dans une direction : chacun touche presque le précédent, quel que soit l'angle
    const ext = b => Math.min(Math.abs(co) > 1e-6 ? b.w / Math.abs(co) : Infinity, Math.abs(si) > 1e-6 ? b.h / Math.abs(si) : Infinity); let d = 0;
    return u.map((b, i) => { if (i) d += (ext(u[i - 1]) + ext(b)) / 2 + e; return d; });
  };
  const tour = (u, L) => Math.max(40, r0(Math.min(Math.max(somme(u, "w") * 1.12 / (2 * Math.PI), max(u, "w") * 0.75, max(u, "h") * 0.75), Math.max(60, L * 0.47 - max(u, "w") / 2))));
  return {
    grille: { nom: "Grille", r: [["c", "Colonnes", 1, 12, ""], ECART, ECARTV, ["q", "Une rangée sur deux", { "": "droite", 1: "décalée" }], ["al", "Dernière rangée", { g: "à gauche", "": "au milieu", d: "à droite" }]],
      dep: (u, L) => { const w = max(u, "w"), e = Math.min(24, r0(w * 0.25) + 4); let c = Math.max(1, Math.round(Math.sqrt(u.length * 1.6 * Math.max(0.4, Math.min(2.5, max(u, "h") / w))))); c = [c, c + 1, c - 1].find(x => x > 1 && u.length % x === 0) || c; while (c > 1 && c * w + (c - 1) * e > L * 0.94) c--; return { c: Math.min(12, c, u.length), e, v: e }; },
      pose: (u, p) => { const R = rangees(u, p, () => Math.max(1, p.c)); return R.l.map(o => ({ x: o.x + (p.al === "g" ? 0 : (o.plein - o.m) * R.W / (p.al === "d" ? 1 : 2)) + (p.q && o.k % 2 ? R.W / 2 : 0), y: o.y, a: 0 })); } },
    mur: { nom: "Mur", aide: "En colonnes, sans trou : des images de toutes les hauteurs", r: [["c", "Colonnes", 1, 12, ""], ECART, ECARTV],
      dep: (u, L) => FIGURES_RANG.grille.dep(u, L),
      pose: (u, p) => { const W = max(u, "w") + p.e, H = Array(Math.max(1, Math.min(p.c, u.length))).fill(0); return u.map(b => { const j = H.indexOf(Math.min(...H)), y = H[j] + b.h / 2; H[j] += b.h + p.v; return { x: j * W, y, a: 0 }; }); } },
    ligne: { nom: "Ligne", r: [["a", "Pente", -90, 90, "°"], ["e", "Écart", -400, 400, "px", "Négatif : ils se chevauchent"]],
      dep: (u, L) => { const w = somme(u, "w"), n = Math.max(1, u.length - 1), e = Math.min(24, Math.floor((L * 0.94 - w) / n)); return { a: 0, e: Math.max(-max(u, "w") * 0.8, e) | 0 }; },
      pose: (u, p) => { const co = Math.cos(p.a * SOUS_RANG), si = Math.sin(p.a * SOUS_RANG); return suite(u, p.e, co, si).map(d => ({ x: d * co, y: d * si, a: p.a })); } },
    escalier: { nom: "Escalier", r: [["e", "Marche →", -400, 400, "px"], ["v", "Marche ↓", -400, 400, "px", "Négatif : il monte"]],
      dep: (u, L) => { const n = Math.max(1, u.length - 1); return { e: r0(Math.min(moy(u, "w") * 0.7, (L * 0.94 - max(u, "w")) / n)), v: r0(moy(u, "h") * 0.6) }; },
      pose: (u, p) => u.map((b, i) => ({ x: i * p.e, y: i * p.v, a: Math.atan2(p.v, p.e || 1) / SOUS_RANG })) },
    zigzag: { nom: "Zigzag", r: [["e", "Écart →", -400, 400, "px", "Négatif : ils se chevauchent"], ["v", "Hauteur", 0, 600, "px"]],
      dep: (u, L) => Object.assign(FIGURES_RANG.ligne.dep(u, L), { a: undefined, v: r0(moy(u, "h") * 0.7) }),
      pose: (u, p) => suite(u, p.e, 1, 0).map((d, i) => ({ x: d, y: i % 2 ? p.v : 0, a: i % 2 ? 8 : -8 })) },
    vague: { nom: "Vague", r: [["e", "Écart →", -400, 400, "px", "Négatif : ils se chevauchent"], ["v", "Hauteur", 0, 800, "px"], ["b", "Bosses", 0.5, 8, ""]],
      dep: (u, L) => Object.assign(FIGURES_RANG.ligne.dep(u, L), { a: undefined, v: r0(Math.max(60, moy(u, "h"))), b: 1 }),
      pose: (u, p) => { const d = suite(u, p.e, 1, 0), D = d[d.length - 1] || 1, w = 2 * Math.PI * p.b / D; return d.map(x => ({ x, y: -Math.sin(x * w) * p.v / 2, a: Math.atan(-Math.cos(x * w) * w * p.v / 2) / SOUS_RANG })); } },
    cercle: { nom: "Cercle", r: [["r", "Rayon", 10, 1200, "px"], ["ap", "Hauteur", 10, 200, "%", "100 % : rond. Moins : aplati"], ["a", "Départ", -180, 180, "°"]],
      dep: (u, L) => ({ r: tour(u, L), ap: 100, a: 0 }),
      pose: (u, p) => u.map((b, i) => { const a = (p.a - 90 + i * 360 / u.length) * SOUS_RANG; return { x: Math.cos(a) * p.r, y: Math.sin(a) * p.r * p.ap / 100, a: p.a + i * 360 / u.length }; }) },
    arche: { nom: "Arche", tourne: 1, r: [["r", "Rayon", 10, 3000, "px"], ["b", "Ouverture", 5, 350, "°"], ["cr", "Creux", { "": "en bas", 1: "en haut" }]],
      dep: (u, L) => { const l = somme(u, "w") * 1.08, b = 140, r = Math.min(l / (b * SOUS_RANG), (L * 0.94 - moy(u, "w")) / (2 * Math.sin(b / 2 * SOUS_RANG))); return { r: Math.max(40, r0(r)), b }; },
      pose: (u, p) => u.map((b, i) => { const t = u.length > 1 ? i / (u.length - 1) - 0.5 : 0, s = p.cr ? -1 : 1, d = t * p.b * s, a = (d - 90 * s) * SOUS_RANG; return { x: Math.cos(a) * p.r, y: Math.sin(a) * p.r, a: d }; }) },
    eventail: { nom: "Éventail", tourne: 2, aide: "Comme des cartes tenues en main", r: [["b", "Ouverture", 2, 350, "°"], ["r", "Manche", 0, 2000, "px", "Court : les objets se chevauchent"]],
      dep: (u, L) => ({ b: Math.min(110, 14 * (u.length - 1) + 10), r: r0(max(u, "h") * 1.15) }),
      pose: (u, p) => u.map((b, i) => { const d = (u.length > 1 ? i / (u.length - 1) - 0.5 : 0) * p.b, a = (d - 90) * SOUS_RANG; return { x: Math.cos(a) * p.r, y: Math.sin(a) * p.r, a: d }; }) },
    spirale: { nom: "Spirale", r: [["r", "Rayon", 20, 1500, "px"], ["b", "Tours", 0.5, 8, ""]],
      dep: (u, L) => ({ r: r0(Math.min(tour(u, L) * 1.25, Math.max(60, L * 0.47 - max(u, "w") / 2))), b: Math.max(1, Math.min(4, Math.round(u.length / 4) / 2)) }),
      pose: (u, p) => u.map((b, i) => { const t = Math.sqrt((i + 0.35) / (u.length - 0.65 || 1)), d = t * p.b * 360, a = (d - 90) * SOUS_RANG; return { x: Math.cos(a) * p.r * t, y: Math.sin(a) * p.r * t, a: d }; }) },
    tournesol: { nom: "Tournesol", aide: "Comme les graines d'un tournesol : beau dès qu'ils sont nombreux", r: [["e", "Écart", 4, 600, "px"]],
      dep: (u, L) => ({ e: r0(Math.min(Math.max(moy(u, "w"), moy(u, "h")) * 0.68, (L * 0.47 - max(u, "w") / 2) / Math.sqrt(u.length))) }),
      pose: (u, p) => u.map((b, i) => { const d = i * 137.508, a = (d - 90) * SOUS_RANG, r = p.e * Math.sqrt(i); return { x: Math.cos(a) * r, y: Math.sin(a) * r, a: d % 360 }; }) },
    pyramide: { nom: "Pyramide", r: [ECART, ECARTV, ["cr", "Pointe", { "": "en haut", 1: "en bas" }]],
      dep: (u, L) => { const w = max(u, "w"), c = Math.ceil((Math.sqrt(8 * u.length + 1) - 1) / 2), e = Math.min(16, Math.floor((L * 0.94 - c * w) / Math.max(1, c - 1))); return { e: Math.max(-w * 0.8 | 0, e), v: 16 }; },
      pose: (u, p) => { const R = rangees(u, p, k => k + 1); return R.l.map(o => ({ x: o.x - (o.m - 1) * R.W / 2, y: p.cr ? -o.y : o.y, a: 0 })); } },
    tas: { nom: "En vrac", aide: "Jetés au hasard ; « Un autre tirage » recommence", hasard: 1, r: [["w", "Largeur", 20, 2000, "px"], ["h", "Hauteur", 20, 2000, "px"]],
      dep: (u, L) => { const s = Math.sqrt(u.reduce((n, b) => n + b.w * b.h, 0) * 1.5), w = Math.min(s * 1.5, L * 0.9 - max(u, "w")); return { w: Math.max(40, r0(w)), h: Math.max(40, r0(s * 0.8)), da: 24 }; },
      pose: (u, p) => {               // chacun à l'endroit le plus loin des autres, parmi quelques-uns tirés au hasard : un vrac sans paquets ni trous
        const D = hasardRang(p.g, 7), l = [], k = Math.max(1, p.w / Math.max(1, p.h));
        u.forEach(() => { let m = null, loin = -1; for (let j = 0; j < 14; j++) { const q = { x: D() * p.w, y: D() * p.h }, d = Math.min(1e9, ...l.map(o => Math.hypot((o.x - q.x) / k, o.y - q.y))); if (d > loin) { loin = d; m = q; } } l.push(m); });
        return l.map(o => ({ x: o.x, y: o.y, a: 0 })); } },
    trait: { nom: "Sur un trait", tourne: 1, fixe: 1, r: [["a", "Du", 0, 100, "%"], ["b", "Au", 0, 100, "%"], ["v", "À côté du trait", -400, 400, "px"]],
      dep: () => ({ a: 0, b: 100, v: 0 }),
      pose: (u, p, G) => u.map((b, i) => { const ferme = G.ferme && p.b - p.a >= 100, t = ferme ? i / u.length : u.length > 1 ? i / (u.length - 1) : 0.5, o = G.en((p.a + (p.b - p.a) * t) / 100); return { x: o.x - Math.sin(o.a) * -p.v, y: o.y + Math.cos(o.a) * -p.v, a: o.a / SOUS_RANG }; }) },
  };
})();
function hasardRang(g, sel) {         // toujours les mêmes nombres pour un même tirage
  let x = ((+g || 1) * 2654435761 + sel * 40503) >>> 0;
  return () => { x = (x + 0x6D2B79F5) >>> 0; let t = x; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const cadreTourne = (w, h, a) => { const c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)); return [w * c + h * s, w * s + h * c]; };      // la place que prend une boîte penchée (radians)
/* u : [{ w, h }], dans leur ordre ; p : la figure et ses réglages ; G : le trait, s'il y en a un. Rend { l : [{ x, y, a, k, t, rang }] (milieu, angle en degrés, échelle, sa part du
   chemin du premier au dernier), w, h : la place qu'elle prend }, le tout centré sur 0 (sauf le long d'un trait) */
function figureRang(u, p, G) {
  const F = FIGURES_RANG[p.f] || FIGURES_RANG.grille, n = u.length, z = (p.z || 100) / 100, ordre = u.map((b, i) => i), N = n - 1 || 1;
  if (p.o === "mel") { const D = hasardRang(p.g, 3); for (let i = n - 1; i > 0; i--) { const j = Math.floor(D() * (i + 1)); [ordre[i], ordre[j]] = [ordre[j], ordre[i]]; } } else if (p.o === "inv") ordre.reverse();
  const k = ordre.map((_, i) => z * (1 + ((p.pk == null ? 100 : p.pk) / 100 - 1) * i / N)), b = ordre.map((x, i) => ({ w: u[x].w * k[i], h: u[x].h * k[i] })), q = {};
  F.r.forEach(r => { q[r[0]] = p[r[0]] == null ? (typeof r[2] === "object" ? "" : 0) : p[r[0]]; }); q.g = p.g;
  const D = hasardRang(p.g, 11), au = v => (D() * 2 - 1) * (v || 0), tourne = p.t == null ? F.tourne : p.t;
  const gr = F.fixe ? 0 : p.gr || 0, gc = Math.cos(gr * SOUS_RANG), gs = Math.sin(gr * SOUS_RANG), l = F.pose(b, q, G).map((o, i) => { const dx = au(p.dp), dy = au(p.dp), da = au(p.da), dk = 1 + au(p.dk) / 100, a = (tourne ? o.a : 0) + (p.pr || 0) * i / N + da + gr, x = o.x + dx, y = o.y + dy; return { x: x * gc - y * gs, y: x * gs + y * gc, a, k: k[i] * dk, t: i / N, rang: ordre[i], b: u[ordre[i]] }; });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  l.forEach(o => { const [w, h] = cadreTourne(o.b.w * o.k, o.b.h * o.k, o.a * SOUS_RANG); x0 = Math.min(x0, o.x - w / 2); x1 = Math.max(x1, o.x + w / 2); y0 = Math.min(y0, o.y - h / 2); y1 = Math.max(y1, o.y + h / 2); });
  if (!F.fixe) l.forEach(o => { o.x -= (x0 + x1) / 2; o.y -= (y0 + y1) / 2; });
  return { l, w: x1 - x0, h: y1 - y0 };
}
function departRang(f, u, L, g) {     // ses réglages de départ, pour tenir dans la largeur L : trop large, tout rétrécit du même pas
  const F = FIGURES_RANG[f], p = { f }, d = F.dep(u, L); for (const k in d) if (d[k] !== undefined) p[k] = d[k]; if (g) p.g = g; if (F.fixe) return p;
  for (let i = 0; i < 4; i++) { const w = figureRang(u, p).w; if (w <= L * 0.96 || w < 1) break; const k = L * 0.94 / w; p.z = Math.max(5, Math.floor((p.z || 100) * k)); F.r.forEach(r => { if (r[4] === "px" && p[r[0]]) p[r[0]] = Math.round(p[r[0]] * k); }); }
  return p;
}
