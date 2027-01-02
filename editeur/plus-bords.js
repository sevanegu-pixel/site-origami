/* Origami Atelier : le bord d'un objet, en plus de ses bords tordus et de ses formes. Ici, ce que ces réglages deviennent sur la page ; leurs cases, dans le
   volet de droite : plus-bords-volet.js.
     g.forme = "coins", g.cn   des coins travaillés, en pixels : ils gardent leur taille quand l'objet change de la sienne.
              { t (voir COINS), r (taille), rh (hauteur, si elle diffère), n (marches, dents), q (les coins : "1" haut gauche, "2" haut droite, "3" bas droite,
                "4" bas gauche ; rien : les quatre), ti (à chacun son dessin : ["", "creux", "non", ""]), m (une entaille au milieu des côtés : { t, r, p, q }) }
     c.fd     des bords fondus : { t ("" : côté par côté ; "ov" : en ovale ; "dir" : dans une direction), h, d, b, g (la part fondue de chaque côté),
                o (ovale : la part fondue), x, y (son milieu), a, a1, a2 (direction : l'angle, le début, la fin), r (ce qui reste visible au bord), al (l'allure),
                u ("px" : en pixels plutôt qu'en part de l'objet) }. Au survol, seuls les nombres changent : le fondu s'y ouvre ou s'y ferme peu à peu. */
"use strict";

/* ---------- les coins travaillés ---------- */
/* Un dessin de coin va du côté gauche (0, 1) au côté du haut (1, 0), dans un carré de 1 : [nom, n => points, son nombre de marches ou de dents au départ]. */
const arcCoin = (cx, cy, r, a0, a1, k) => Array.from({ length: k + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / k) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
const COINS = {
  biseau: ["Biseau", () => [[0, 1], [1, 0]]],
  creux: ["Creux", () => arcCoin(0, 0, 1, 90, 0, 9)],
  encoche: ["Encoche", () => [[0, 1], [1, 1], [1, 0]]],
  escalier: ["Escalier", n => { const l = [[0, 1]]; for (let i = 1; i <= n; i++) l.push([i / n, 1 - (i - 1) / n], [i / n, 1 - i / n]); return l; }, 3],
  plaque: ["Plaque", () => [[0, 1]].concat(arcCoin(0.28, 0.28, 0.72, 90, 0, 8), [[1, 0]])],
  cartouche: ["Cartouche", () => arcCoin(0.3, 1, 0.3, 180, 270, 4).concat(arcCoin(0.3, 0.3, 0.4, 90, 0, 6).slice(1), arcCoin(1, 0.3, 0.3, 180, 270, 4).slice(1))],
  dents: ["Dentelé", n => { const l = [[0, 1]]; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n, k = 0.85 / n; l.push([a + k, 1 - a + k], [(i + 1) / n, 1 - (i + 1) / n]); } return l; }, 4],
  feston: ["Feston", n => { const l = []; for (let i = 0; i < n; i++) { const r = 0.5 / n, cx = (i + 0.5) / n, cy = 1 - cx; l.push(...arcCoin(cx, cy, r * Math.SQRT2, 135, -45, 6).slice(i ? 1 : 0)); } return l; }, 3],
  doux: ["Doux", () => Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 * i / 12, p = 2 / 4; return [1 - Math.pow(Math.cos(a), p), 1 - Math.pow(Math.sin(a), p)]; })],
  rond: ["Arrondi", () => arcCoin(1, 1, 1, 180, 270, 9)],
};
const ENTAILLES = {                   // au milieu d'un côté : de (-1, 0) à (1, 0), le creux vers le bas
  creux: ["Demi-rond", () => arcCoin(0, 0, 1, 180, 0, 12)],
  biseau: ["Pointe", () => [[-1, 0], [0, 1], [1, 0]]],
  encoche: ["Carrée", () => [[-1, 0], [-1, 1], [1, 1], [1, 0]]],
};
/* Le même tracé, rentré de e pixels : chaque côté recule d'autant, et deux côtés voisins se recoupent. av, ap : d'où vient le tracé, où il continue. */
function rentre(P, e, av, ap) {
  if (!(e > 0)) return P;
  const Q = [av].concat(P, [ap]), D = Q.slice(1).map((b, i) => { const a = Q[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { a: [a[0] - u[1] * e, a[1] + u[0] * e], u }; });
  return P.map((p, i) => {
    const s = D[i], t = D[i + 1], k = s.u[0] * t.u[1] - s.u[1] * t.u[0];
    if (Math.abs(k) < 1e-3) return [p[0] - s.u[1] * e, p[1] + s.u[0] * e];
    const v = ((t.a[0] - s.a[0]) * t.u[1] - (t.a[1] - s.a[1]) * t.u[0]) / k; return [s.a[0] + s.u[0] * v, s.a[1] + s.u[1] * v];
  });
}
/* Le tour complet, dans le sens des aiguilles d'une montre. Chaque point : [x, y], où x et y disent { d'où (0, 50, 100 %…), sens, px, au plus (en %) }. Un coin ne
   dépasse jamais la moitié de l'objet : sur un objet plus petit que lui, il rétrécit. e : rentré de e pixels (le dedans d'une bordure). */
function pointsCoins(cn, e) {
  cn = cn || {}; e = +e || 0;
  const r = Math.max(0, cn.r == null ? 24 : +cn.r || 0), rh = cn.rh > 0 ? +cn.rh : r, q = cn.q || "1234", loin = 1e5, l = [], n2 = v => +v.toFixed(2);
  const axe = (v, R, de, sens) => ({ de, s: sens, e, v: n2(Math.max(0, v - e)), p: n2(R > 0 ? Math.max(0, v - e) / R * 50 : 0) });
  const M = cn.m && ENTAILLES[cn.m.t] && cn.m.r > 0 ? cn.m : null;
  [["h", 1], ["d", 2], ["b", 3], ["g", 4]].forEach(([cote, i]) => {
    const ti = (cn.ti || [])[i - 1], t = ti ? (COINS[ti] ? ti : "") : q.includes(String(i)) ? (COINS[cn.t] ? cn.t : "") : "", n = Math.max(1, Math.min(12, Math.round(cn.n || (t && COINS[t][2]) || 1)));
    const P = t && r > 0 ? rentre(COINS[t][1](n).map(p => [p[0] * r, p[1] * rh]), e, [0, loin], [loin, 0]) : [[e, e]];
    const dr = i === 2 || i === 3, ba = i > 2, K = P.map(p => [axe(p[0], r, dr ? 100 : 0, dr ? -1 : 1), axe(p[1], rh, ba ? 100 : 0, ba ? -1 : 1)]); l.push(...(i % 2 ? K : K.reverse()));
    if (M && (M.q || "dg").includes(cote)) {
      const R = +M.r, pos = M.p == null ? 50 : Math.max(5, Math.min(95, +M.p)), N = rentre(ENTAILLES[M.t][1]().map(p => [p[0] * R, p[1] * R]), e, [-loin, 0], [loin, 0]), couche = cote === "h" || cote === "b", envers = cote === "b" || cote === "g";
      const long = v => { const s = v < 0 ? -1 : 1, x = Math.abs(v); return { de: pos, s, e: 0, v: n2(x), p: n2(x / R * Math.min(pos, 100 - pos) * 0.9) }; }, creux = v => axe(v, R, cote === "d" || cote === "b" ? 100 : 0, cote === "d" || cote === "b" ? -1 : 1);
      const Z = N.map(p => couche ? [long(p[0]), creux(p[1])] : [creux(p[1]), long(p[0])]); l.push(...(envers ? Z.reverse() : Z));
    }
  });
  return l;
}
function axeCss(a) {                  // « min(…) » : un coin qui ne dépasse pas la moitié de l'objet
  const m = a.v ? `min(${a.v}px,${a.p}%)` : "", s = a.s < 0 ? " - " : " + ";
  if (!a.de) return a.e ? (m ? `calc(${a.e}px + ${m})` : a.e + "px") : m || "0";
  return m || a.e ? `calc(${a.de}%${a.e ? s + a.e + "px" : ""}${m ? s + m : ""})` : a.de + "%";
}
const suiteCoins = (cn, e) => pointsCoins(cn, e).map(p => axeCss(p[0]) + " " + axeCss(p[1])).join(",");
const coupeCoins = cn => `polygon(${suiteCoins(cn)})`;
function traceCoins(cn, W, H) {       // les mêmes points, de 0 à 100, pour un objet de W × H pixels
  const v = (a, L) => a.de + a.s * ((a.e / L) * 100 + Math.min(a.v / L * 100, a.p)); return pointsCoins(cn).map(p => [v(p[0], W), v(p[1], H)]);
}
const anneauCoins = (cn, e) => { const a = suiteCoins(cn), b = suiteCoins(cn, e), un = t => t.slice(0, finPoint(t)); return `polygon(evenodd,${a},${un(a)},${b},${un(b)})`; };      // une bordure pleine, à l'épaisseur juste quelle que soit la taille de l'objet : le tour, moins le même tour rentré de e
const finPoint = t => { let n = 0; for (let i = 0; i < t.length; i++) { if (t[i] === "(") n++; else if (t[i] === ")") n--; else if (t[i] === "," && !n) return i; } return t.length; };

/* ---------- les bords fondus ---------- */
/* Un masque en dégradés, un par côté, dont on garde ce qu'ils ont en commun. Les nombres passent par des variables déclarées (CSS_FONDU), que le passage au
   survol fait glisser : un masque, lui, ne se fond pas dans un autre. */
const COTES_FD = [["h", "bottom"], ["d", "left"], ["b", "top"], ["g", "right"]], VARS_FD = ["h", "d", "b", "g", "o", "a1", "a2"];
const ALLURES_FD = { "": [[0, 0], [0.18, 0.08], [0.36, 0.28], [0.5, 0.5], [0.64, 0.72], [0.82, 0.92], [1, 1]], droit: [[0, 0], [1, 1]], lent: [[0, 0], [0.3, 0.03], [0.5, 0.12], [0.7, 0.32], [0.85, 0.6], [1, 1]], vif: [[0, 0], [0.15, 0.4], [0.3, 0.68], [0.5, 0.88], [0.7, 0.97], [1, 1]] };
const aFondu = f => !!f && (f.t === "dir" || (f.t === "ov" ? f.o == null || f.o > 0 : ["h", "d", "b", "g"].some(k => f[k] > 0)));
const fondusDe = c => ["sv", "svx", "ici", "dfl"].map(k => c[k] && c[k].fd).filter(Boolean);
function varsFondu(f) {
  const u = f.u === "px" ? "px" : "%", borne = v => Math.max(0, +v || 0);
  return (f.t === "ov" ? [["o", f.o == null ? 40 : f.o, "%"]] : f.t === "dir" ? [["a1", f.a1 == null ? 0 : f.a1, "%"], ["a2", f.a2 == null ? 100 : f.a2, "%"]] : COTES_FD.map(([k]) => [k, f[k] || 0, u])).map(([k, v, w]) => `--mep-fd${k}:${borne(v)}${w}${I}`).join("")
    + `--mep-fdr:${Math.min(1, borne(f.r) / 100)}${I}`;
}
function masquesFondu(f) {            // → les dégradés
  const A = ALLURES_FD[f.al] || ALLURES_FD[""], noir = k => k >= 1 ? "#000" : `rgb(0 0 0/calc(var(--mep-fdr) + (1 - var(--mep-fdr))*${k}))`;
  if (f.t === "ov") return [`radial-gradient(farthest-side at ${f.x == null ? 50 : +f.x}% ${f.y == null ? 50 : +f.y}%,${A.slice().reverse().map(([p, k]) => `${noir(k)} calc(100% - var(--mep-fdo)*${p})`).join(",")})`];
  if (f.t === "dir") return [`linear-gradient(${f.a == null ? 90 : +f.a}deg,${A.slice().reverse().map(([p, k]) => `${noir(k)} calc(var(--mep-fda1) + (var(--mep-fda2) - var(--mep-fda1))*${+(1 - p).toFixed(2)})`).join(",")})`];
  return COTES_FD.map(([k, vers]) => `linear-gradient(to ${vers},${A.map(([p, a]) => `${noir(a)} calc(var(--mep-fd${k})*${p})`).join(",")})`);
}
const melangeMasques = n => n > 1 ? `-webkit-mask-composite:source-in${I}mask-composite:intersect${I}` : "";
function declFondu(c) {
  const f = c.fd, U = fondusDe(c); if (!f && !U.length) return "";
  if (c.fdv) return varsFondu(f);      // au survol : les nombres seulement (fonduSurvol)
  const base = f || { t: U[0].t, a: U[0].a, al: U[0].al, x: U[0].x, y: U[0].y }; if (!aFondu(base) && !U.some(aFondu)) return "";
  const V = varsFondu(f || (base.t === "ov" ? { t: "ov", o: 0 } : base.t === "dir" ? { t: "dir", a1: 100, a2: 101 } : {}));
  const M = masquesFondu(base); return V + `-webkit-mask-image:${M.join(",")}!important;mask-image:${M.join(",")}${I}` + melangeMasques(M.length);
}
const glisseFondu = c => fondusDe(c).length ? VARS_FD.concat("r").map(k => "--mep-fd" + k) : [];      // ce que le passage fait glisser
function fonduSurvol(m, c) {          // m : l'allure au survol. Le même genre de fondu : ses nombres glissent ; un autre : son masque prend la place
  if (!m.fd) return; const b = c.fd || fondusDe(c)[0] || {}; if (["t", "a", "al", "x", "y"].every(k => (b[k] == null ? "" : b[k]) === (m.fd[k] == null ? "" : m.fd[k]))) m.fdv = 1;
}
function joinsFondu(decl, c) {        // la forme dessinée à la main a déjà un masque pour ses effets de bord (masqueBord) : le fondu s'y ajoute
  const f = c.fd || fondusDe(c)[0]; if (!f || !decl.includes("mask-image:url(") || !declFondu(c)) return decl;
  const M = masquesFondu(f); return decl.replace(/mask-image:(url\("[^"]*"\))!important;/g, (_, u) => `mask-image:${[u].concat(M).join(",")}!important;`) + melangeMasques(M.length + 1);
}
const CSS_FONDU = VARS_FD.map(k => `@property --mep-fd${k}{syntax:"<length-percentage>";inherits:false;initial-value:0px}`).join("") + `@property --mep-fdr{syntax:"<number>";inherits:false;initial-value:0}`;
