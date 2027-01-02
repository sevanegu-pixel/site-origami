/* Des bonshommes dessinés par code, faits de traits épais aux bouts ronds : on donne leurs articulations, ils prennent la pose.
   perso(o) rend du SVG ; l'unité : la hauteur du personnage debout fait 100. o.x, o.y : où tombe le milieu du bassin ; o.k : l'échelle ; o.rot : il tourne autour de lui.
   o.p : [tête, cou, bassin, coudeG, mainG, coudeD, mainD, genouG, piedG, genouD, piedD] ; o.peau, o.haut, o.bas, o.cheveux, o.chausses ; o.raye : un maillot rayé. */
const POSES = {
  debout: [[0, -62], [0, -46], [0, 0], [-15, -30], [-17, -10], [15, -30], [17, -10], [-7, 24], [-9, 48], [7, 24], [9, 48]],
  etoile: [[0, -62], [0, -46], [0, 0], [-20, -54], [-36, -72], [20, -54], [36, -72], [-18, 20], [-34, 40], [18, 20], [34, 40]],
  jongle: [[3, -62], [1, -46], [0, 0], [-19, -36], [-32, -50], [19, -36], [33, -48], [-9, 23], [-14, 48], [9, 22], [12, 48]],
  pendu: [[2, 62], [1, 46], [0, 0], [-10, 66], [-14, 90], [12, 66], [17, 89], [-9, -24], [8, -42], [9, -24], [22, -40]],      // tête en bas, par les genoux
  assis: [[-2, -60], [-1, -45], [0, 0], [-16, -58], [-15, -84], [16, -58], [17, -84], [26, 4], [30, 28], [20, 7], [22, 32]],
  appui: [[0, 62], [0, 46], [0, 0], [-10, 64], [-9, 88], [10, 64], [9, 88], [-9, -24], [-22, -46], [9, -24], [16, -50]],      // sur les mains
  porte: [[0, -60], [0, -46], [0, 0], [-15, -66], [-9, -90], [15, -66], [9, -90], [-12, 22], [-15, 48], [12, 22], [15, 48]],
  roule: [[3, -61], [1, -46], [0, 0], [-22, -48], [-44, -56], [22, -44], [45, -38], [13, 18], [4, 38], [-4, 24], [-4, 50]],
  saut: [[10, -58], [6, -44], [0, 0], [-10, -62], [-26, -80], [24, -56], [42, -66], [-22, 10], [-44, 16], [20, 12], [30, 36]],
  salut: [[20, -50], [13, -40], [0, 0], [-4, -50], [-22, -62], [26, -20], [34, 0], [-4, 25], [-6, 50], [8, 24], [10, 50]],
  plonge: [[-34, -46], [-24, -38], [0, 0], [-42, -60], [-58, -78], [-44, -44], [-66, -56], [18, 20], [34, 40], [24, 12], [46, 28]],
  lit: [[-6, -56], [-3, -44], [0, 0], [-20, -28], [-6, -18], [10, -26], [-2, -14], [24, -2], [28, 24], [20, 2], [24, 26]],
  marche: [[2, -62], [1, -46], [0, 0], [-14, -30], [-24, -14], [13, -28], [22, -14], [-10, 22], [-22, 42], [12, 20], [16, 47]],
};
const pt = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], j = l => l.map(p => p.map(v => v.toFixed(1)).join(" ")).join(" L");
function perso(o) {
  const p = (typeof o.p === "string" ? POSES[o.p] : o.p).map(a => o.miroir ? [-a[0], a[1]] : a), [T, N, B, cg, mg, cd, md, gg, pg, gd, pd] = p;
  const peau = o.peau || "#f2c6a0", haut = o.haut || "#e0262b", bas = o.bas || "#1b1240", ch = o.cheveux || "#2a1a12", sh = o.chausses || ch, e = o.e || 1, id = "r" + Math.round(Math.abs((o.x || 0) * 7 + (o.y || 0) * 13 + (o.k || 1) * 31)) + (o.n || "");
  const trait = (l, c, w, plus) => `<path d="M${j(l)}" fill="none" stroke="${c}" stroke-width="${w * e}" stroke-linecap="round" stroke-linejoin="round"${plus || ""}/>`, dx = T[0] - N[0], dy = T[1] - N[1], a = Math.atan2(dy, dx) * 180 / Math.PI + 90;
  const ep = [[N[0] + (N[1] - B[1]) * -.02, N[1] + 1]][0], torse = o.robe ? "" : trait([pt(N, B, .1), B], o.raye ? `url(#${id})` : haut, 17);
  const robe = o.robe ? (() => { const vx = B[0] - N[0], vy = B[1] - N[1], L = Math.hypot(vx, vy) || 1, ux = vx / L, uy = vy / L, nx = -uy, ny = ux, q = (d, w) => [N[0] + ux * d + nx * w, N[1] + uy * d + ny * w]; return `<path d="M${j([q(2, 7), q(L * .6, 7), q(L * 1.5, 23), q(L * 1.5, -23), q(L * .6, -7), q(2, -7)])}Z" fill="${haut}" stroke="${haut}" stroke-width="4" stroke-linejoin="round"/>`; })() : "";
  const main = m => `<circle cx="${m[0]}" cy="${m[1]}" r="${4.2 * e}" fill="${peau}"/>`, pied = (g, q) => { const L = Math.hypot(q[0] - g[0], q[1] - g[1]) || 1, ux = (q[0] - g[0]) / L, uy = (q[1] - g[1]) / L; return trait([q, [q[0] + (o.pointe ? ux * 7 : (o.miroir ? -6 : 6)), q[1] + (o.pointe ? uy * 7 : 1)]], sh, 7.5); };
  const coiffe = { chignon: `<circle r="9.6" cy="-1.4" fill="${ch}"/><circle cy="-12.5" r="5" fill="${ch}"/>`, court: `<path d="M-10 1 A10 10.4 0 0 1 10 1 L8 -2 Q0 -6 -8 -2Z" fill="${ch}"/>`, long: `<path d="M-10 14 Q-13 -11 0 -11 Q13 -11 10 14 L6 12 L6 -2 L-6 -2 L-6 12Z" fill="${ch}"/>`, boucles: [-8, -3, 3, 8].map((x, i) => `<circle cx="${x}" cy="${i % 3 ? -9 : -4}" r="5.4" fill="${ch}"/>`).join(""), chapeau: `<path d="M-15 -5 H15 L14 -2 H-14Z M-9 -5 L-8 -20 H8 L9 -5Z" fill="${ch}"/>`, bonnet: `<path d="M-10 -2 Q-9 -14 3 -15 Q13 -18 14 -25 Q17 -12 10 -2Z" fill="${ch}"/>`, rien: "" }[o.coiffe || "court"];
  const visage = o.visage === false ? "" : `<circle cx="-3.4" cy="1" r="1.1" fill="#1b1118"/><circle cx="3.4" cy="1" r="1.1" fill="#1b1118"/><path d="M-3 4.6 Q0 7 3 4.6" fill="none" stroke="#1b1118" stroke-width="1.1" stroke-linecap="round"/>`;
  return `<g transform="translate(${o.x || 0} ${o.y || 0}) rotate(${o.rot || 0}) scale(${o.k || 1})">${o.raye ? `<defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="${haut}"/><rect width="6" height="3" fill="${o.raye}"/></pattern></defs>` : ""}`
    + `<g opacity="${o.fond || 1}">${trait([N, cd, md], o.manches || (o.raye ? haut : haut), 7)}${main(md)}</g>${trait([B, gd, pd], bas, 9)}${pied(gd, pd)}${trait([B, gg, pg], bas, 9)}${pied(gg, pg)}${torse}${robe}${trait([pt(T, N, .3), N], peau, 6)}${trait([N, cg, mg], o.manches || haut, 7)}${main(mg)}`
    + `<g transform="translate(${T[0]} ${T[1]}) rotate(${a.toFixed(1)})"><circle r="9.4" fill="${peau}"/>${visage}${coiffe}</g></g>`;
}
module.exports = { perso, POSES };
