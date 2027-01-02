/* Sous la toile : des numéros de cirque en aplats, comme des affiches peintes. */
const { perso } = require("./_perso.js");
const C = { creme: "#fff3dc", nuit: "#1b1240", rouge: "#e0262b", jaune: "#ffc22e", bleu: "#1f6fd6", rose: "#ff8fa3" };
const rayons = (x, y, r, n, a, b, d = 0) => { let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/>`; for (let i = 0; i < n; i++) { const q = (i * 2 * Math.PI) / n + d, w = Math.PI / n; s += `<path d="M${x} ${y}L${x + Math.cos(q) * r} ${y + Math.sin(q) * r}L${x + Math.cos(q + w) * r} ${y + Math.sin(q + w) * r}Z" fill="${b}"/>`; } return s; };
const etoile = (x, y, r, c, n = 5, k = .45) => { let d = ""; for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r * k : r; d += (i ? "L" : "M") + (x + Math.cos(a) * q).toFixed(1) + " " + (y + Math.sin(a) * q).toFixed(1); } return `<path d="${d}Z" fill="${c}"/>`; };
const piste = (W, H, y, a, b) => { let s = `<ellipse cx="${W / 2}" cy="${y + H * .16}" rx="${W * .62}" ry="${H * .2}" fill="${a}"/>`; for (let i = 0; i < 16; i++) { const q = Math.PI * (i / 16), q2 = Math.PI * ((i + .5) / 16); const P = (t, r) => `${W / 2 + Math.cos(Math.PI - t) * W * .62 * r} ${y + H * .16 + Math.sin(t) * H * .2 * r}`; s += `<path d="M${P(q, 1)} L${P(q2, 1)} L${P(q2, 1)} l0 ${H * .07} L${P(q, 1).split(" ")[0]} ${+P(q, 1).split(" ")[1] + H * .07}Z" fill="${i % 2 ? a : b}"/>`; } return s; };
module.exports = o => {
  const { svg, grain, voileGrain, entre, seme } = o, fait = (nom, W, H, fond, corps, defs) => [nom, W, H, svg(W, H, grain(.16) + (defs || ""), corps + voileGrain(W, H), fond)], l = [];
  {  // le trapèze, dans le faisceau
    const W = 1500, H = 1800; let s = `<path d="M${W * .5} -80 L${W * .02} ${H} H${W * .98}Z" fill="${C.jaune}" opacity=".22"/><path d="M${W * .5} -80 L${W * .2} ${H} H${W * .8}Z" fill="${C.jaune}" opacity=".3"/>`;
    for (let i = 0; i < 9; i++) s += `<path d="M${W / 2} -260 L${i * W / 4.5 - W * .4} ${H * .33} L${(i + .5) * W / 4.5 - W * .4} ${H * .33}Z" fill="${C.rouge}"/>`;
    s += `<path d="M470 -20 L560 690 M1030 -20 L940 690" stroke="${C.creme}" stroke-width="9"/><path d="M530 690 H970" stroke="${C.creme}" stroke-width="26" stroke-linecap="round"/>`;
    s += perso({ p: "pendu", x: 742, y: 900, k: 7.4, haut: C.rouge, raye: C.creme, bas: C.nuit, chausses: C.creme, coiffe: "chignon", cheveux: "#5a2410" });
    [[210, 1180, 34], [1290, 1320, 48], [330, 1560, 26], [1180, 1000, 22]].forEach(([x, y, r]) => { s += etoile(x, y, r, C.creme); }); l.push(fait("trapeze", W, H, C.nuit, s));
  }
  {  // la jongleuse
    const W = 1500, H = 1800; let s = rayons(W / 2, H * .52, 1500, 18, C.rouge, "#c81a22", .08); s += piste(W, H, H * .78, C.jaune, C.creme);
    const b = [C.jaune, C.creme, C.bleu, C.jaune, C.creme, C.bleu, C.jaune]; b.forEach((c, i) => { const q = Math.PI * (.06 + i * .147), x = W / 2 - Math.cos(q) * 500, y = H * .46 - Math.sin(q) * 620; s += `<circle cx="${x}" cy="${y}" r="62" fill="${c}"/><path d="M${x - 34} ${y - 22} A42 42 0 0 1 ${x + 4} ${y - 44}" stroke="#fff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".7"/>`; });
    s += perso({ p: "jongle", x: W / 2, y: 1180, k: 8, haut: C.nuit, bas: C.creme, raye: "#3a2a86", chausses: C.nuit, peau: "#b9774a", coiffe: "boucles", cheveux: "#160d22" }); l.push(fait("jonglage", W, H, C.rouge, s));
  }
  {  // sur le fil, en monocycle
    const W = 1800, H = 1200; let s = `<circle cx="1600" cy="220" r="190" fill="${C.creme}"/>`; for (let i = 0; i < 7; i++) s += `<path d="M${-60 + i * 300} ${H} L${90 + i * 300} ${760 - (i % 3) * 90} L${240 + i * 300} ${H}Z" fill="${i % 2 ? "#f5a800" : "#ff9d2e"}"/>`;
    s += `<path d="M-20 930 Q900 1010 1820 900" stroke="${C.nuit}" stroke-width="10" fill="none"/><g transform="translate(290 6)"><circle cx="800" cy="836" r="120" fill="none" stroke="${C.nuit}" stroke-width="20"/>`; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s += `<path d="M800 836 L${800 + Math.cos(a) * 118} ${836 + Math.sin(a) * 118}" stroke="${C.nuit}" stroke-width="5"/>`; }
    s += `<path d="M800 836 V640" stroke="${C.nuit}" stroke-width="18"/><path d="M745 634 H862" stroke="${C.nuit}" stroke-width="26" stroke-linecap="round"/>` + perso({ p: [[3, -61], [1, -46], [0, 0], [-22, -48], [-48, -50], [22, -46], [50, -42], [16, 20], [6, 42], [-8, 22], [-4, 46]], x: 800, y: 618, k: 5.2, haut: C.bleu, raye: C.creme, bas: C.rouge, chausses: C.nuit, coiffe: "chapeau", cheveux: C.nuit, peau: "#f2c6a0" });
    s += `<path d="M1058 395 q40 -150 150 -130 q100 20 92 150 Z" fill="${C.rouge}"/><path d="M1060 396 L1298 414" stroke="${C.nuit}" stroke-width="6"/><path d="M1178 405 V560" stroke="${C.nuit}" stroke-width="8"/>`; s += "</g>"; l.push(fait("fil", W, H, C.jaune, s));
  }
  {  // le main à main
    const W = 1500, H = 1800; let s = ""; for (let i = 0; i < 12; i++) s += `<rect x="${i * 125}" width="62" height="${H}" fill="#2b7be4"/>`; s += `<ellipse cx="750" cy="1660" rx="560" ry="84" fill="${C.nuit}" opacity=".35"/>`;
    s += perso({ p: "porte", x: 750, y: 1280, k: 7, haut: C.rouge, bas: C.creme, chausses: C.rouge, coiffe: "court", cheveux: "#2a1a12", peau: "#e2a878" }) + perso({ p: "appui", x: 750, y: 50 + 0, k: 0.01 }) + perso({ p: "appui", x: 750, y: 78 + 0, k: 0.01 });
    s += perso({ p: [[0, 60], [0, 46], [0, 0], [-10, 64], [-9, 90], [10, 64], [9, 90], [-14, -22], [-34, -40], [14, -22], [34, -40]], x: 750, y: 120, k: 6.1, haut: C.jaune, bas: C.nuit, chausses: C.jaune, coiffe: "chignon", cheveux: "#7a2a12", peau: "#f2c6a0", pointe: 1 });
    l.push(fait("portes", W, H, C.bleu, s));
  }
  {  // l'équilibriste sur la boule
    const W = 1500, H = 1500; let s = rayons(W / 2, 1180, 1500, 22, C.creme, "#ffe2b0", .05); s += `<circle cx="750" cy="1120" r="300" fill="${C.rouge}"/>` + etoile(750, 1120, 190, C.creme) + `<path d="M540 960 A270 270 0 0 1 690 860" stroke="#fff" stroke-width="22" stroke-linecap="round" fill="none" opacity=".6"/>`;
    s += perso({ p: [[-4, -62], [-1, -46], [0, 0], [-22, -50], [-46, -56], [22, -52], [44, -66], [3, 24], [0, 48], [26, 10], [50, -4]], x: 750, y: 555, k: 5.5, haut: C.nuit, robe: 1, bas: C.rose, chausses: C.nuit, coiffe: "chignon", cheveux: "#2a1a12", peau: "#f2c6a0", pointe: 0 });
    [[250, 330, C.bleu], [1260, 300, C.rouge], [1180, 620, C.jaune], [300, 700, C.jaune]].forEach(([x, y, c]) => { s += etoile(x, y, 52, c); }); l.push(fait("boule", W, H, C.creme, s));
  }
  {  // le chapiteau, la nuit
    seme(77); const W = 1800, H = 1200; let s = ""; for (let i = 0; i < 90; i++) s += `<circle cx="${entre(0, W)}" cy="${entre(0, H * .6)}" r="${entre(1.5, 5)}" fill="${C.creme}" opacity="${entre(.4, 1)}"/>`;
    s += `<circle cx="1450" cy="230" r="92" fill="${C.creme}"/><circle cx="1414" cy="206" r="82" fill="${C.nuit}"/><path d="M0 930 Q480 860 900 900 T1800 880 V1200 H0Z" fill="#2b1d66"/>`;
    const toit = (x0, x1, y, h, n) => { let t = ""; const m = (x0 + x1) / 2; for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; t += `<path d="M${m} ${y - h} Q${(m + a) / 2} ${y - h * .3} ${a} ${y} L${b} ${y} Q${(m + b) / 2} ${y - h * .3} ${m} ${y - h}Z" fill="${i % 2 ? C.creme : C.rouge}"/><path d="M${a} ${y - 2} h${b - a} v22 q${-(b - a) / 2} 50 ${-(b - a)} 0Z" fill="${i % 2 ? C.rouge : C.creme}"/><rect x="${a}" y="${y}" width="${b - a + 1}" height="210" fill="${i % 2 ? "#f4e2c0" : "#b81a22"}"/>`; } t += ""; return t; };
    const murs = toit(440, 1360, 790, 420, 11); s += murs.replace(/<path d="M[\d.]+ [\d.]+ h[^>]+>/g, "") + (murs.match(/<path d="M[\d.]+ [\d.]+ h[^>]+>/g) || []).join("");
    s += `<path d="M900 372 V250" stroke="${C.creme}" stroke-width="8"/><path d="M904 252 L1010 282 L904 314Z" fill="${C.jaune}"/><path d="M820 1000 V900 Q900 790 980 900 V1000Z" fill="${C.jaune}"/><path d="M842 1000 V908 Q900 826 958 908 V1000Z" fill="#fff0b8"/>`;
    for (const [x0, y0, x1, y1] of [[900, 262, 120, 800], [900, 262, 1690, 800]]) for (let i = 1; i < 16; i++) { const t = i / 16, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 120; s += `<circle cx="${x}" cy="${y}" r="11" fill="${C.jaune}"/><circle cx="${x}" cy="${y}" r="26" fill="${C.jaune}" opacity=".2"/>`; }
    s += `<g transform="translate(120 850)"><rect width="250" height="130" rx="26" fill="${C.bleu}"/><rect x="26" y="28" width="70" height="48" rx="8" fill="#fff0b8"/><rect x="140" y="28" width="56" height="102" fill="${C.creme}"/><circle cx="60" cy="136" r="24" fill="#0e0826"/></g><g transform="translate(1440 870)"><rect width="230" height="120" rx="26" fill="${C.rouge}"/><rect x="26" y="26" width="64" height="44" rx="8" fill="#fff0b8"/><circle cx="150" cy="126" r="24" fill="#0e0826"/></g>`; l.push(fait("chapiteau", W, H, C.nuit, s));
  }
  return l;
};
