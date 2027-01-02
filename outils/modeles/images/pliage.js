/* Papier plié : des origamis à facettes, chaque face avec sa lumière, sur fond transparent ; et les six pas d'un bateau, avec leurs pointillés. */
module.exports = ({ svg, seme, entre }) => {
  const W = 1000, l = [], C = { r: "#f0452c", b: "#2747c7", j: "#ffc52e", v: "#1f9d76", o: "#ff9ec4", p: "#fbfaf5", e: "#1b1d2a" };
  const ton = (h, k) => "#" + [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16); return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)).toString(16).padStart(2, "0"); }).join("");
  const DEFS = `<filter id="o" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="26" stdDeviation="22" flood-color="#1b1d2a" flood-opacity=".28"/></filter><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="3" result="t"/><feColorMatrix in="t" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .1 0" result="u"/><feComposite in="u" in2="SourceGraphic" operator="in" result="v"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="v"/></feMerge></filter>`;
  let n = 0;
  /* Une face : ses points, son papier, sa lumière (-1 sombre, 1 clair) */
  const face = (p, c, k) => { const id = "d" + (++n), xs = p.map(q => q[0]), ys = p.map(q => q[1]), cl = ton(c, Math.min(.9, k + .12)), fo = ton(c, k - .08); return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${Math.min(...xs)}" y1="${Math.min(...ys)}" x2="${Math.max(...xs)}" y2="${Math.max(...ys)}"><stop offset="0" stop-color="${cl}"/><stop offset="1" stop-color="${fo}"/></linearGradient><path d="M${p.map(q => q.join(" ")).join("L")}Z" fill="url(#${id})" stroke="${ton(c, k + .18)}" stroke-width="2.5" stroke-linejoin="round"/>`; };
  const fin = (nom, corps, H) => l.push([nom, W, H || W, svg(W, H || W, DEFS, `<g filter="url(#o)"><g filter="url(#g)">${corps}</g></g>`, "none")]);
  const mir = p => p.map(([x, y]) => [W - x, y]);
  /* la grue */
  fin("grue", face([[470, 520], [690, 130], [600, 580]], C.r, -.38) + face([[560, 560], [690, 130], [640, 600]], C.r, -.24) + face([[600, 640], [930, 360], [560, 560]], C.r, -.1) + face([[600, 640], [930, 360], [650, 690]], C.r, -.34) + face([[420, 560], [120, 330], [370, 660]], C.r, .12) + face([[370, 660], [120, 330], [330, 610]], C.r, -.2) + face([[120, 330], [40, 440], [176, 388]], C.r, .22)
    + face([[340, 620], [500, 540], [500, 800]], C.r, .06) + face([[500, 540], [660, 620], [500, 800]], C.r, -.2) + face([[380, 590], [270, 90], [500, 520]], C.r, .26) + face([[500, 520], [270, 90], [620, 590]], C.r, .02) + face([[380, 590], [500, 520], [620, 590], [500, 660]], C.r, -.12));
  /* le bateau */
  fin("bateau", face([[500, 170], [500, 620], [300, 620]], C.b, .28) + face([[500, 170], [700, 620], [500, 620]], C.b, -.14) + face([[90, 500], [500, 620], [260, 800]], C.b, .12) + face([[910, 500], [740, 800], [500, 620]], C.b, -.3) + face([[260, 800], [500, 620], [740, 800]], C.b, -.06) + face([[90, 500], [300, 560], [500, 620], [330, 660]], C.p, -.04) + face([[910, 500], [700, 560], [500, 620], [670, 660]], C.p, -.16));
  /* le renard */
  { const g = [[[150, 110], [410, 330], [170, 470]], [[230, 220], [360, 340], [235, 410]], [[410, 330], [170, 470], [500, 890]], [[170, 470], [330, 560], [500, 890]]]; const J = "#ff7a2e";
    fin("renard", face(g[0], J, .1) + face(mir(g[0]), J, -.22) + face(g[1], C.e, .1) + face(mir(g[1]), C.e, .02) + face(g[2], J, -.02) + face(mir(g[2]), J, -.26) + face([[410, 330], [590, 330], [500, 890]], J, .24) + face(g[3], C.p, -.02) + face(mir(g[3]), C.p, -.14) + face([[452, 770], [548, 770], [500, 890]], C.e, .06) + face([[330, 520], [420, 545], [378, 585]], C.e, .05) + face(mir([[330, 520], [420, 545], [378, 585]]), C.e, .05)); }
  /* l'avion */
  fin("avion", face([[560, 640], [960, 150], [760, 800]], C.j, -.2) + face([[40, 430], [960, 150], [390, 580]], C.j, .3) + face([[390, 580], [960, 150], [430, 860]], C.j, -.34) + face([[430, 860], [960, 150], [560, 640]], C.j, -.08));
  /* le poisson */
  fin("poisson", face([[690, 500], [930, 260], [850, 500]], C.v, .12) + face([[690, 500], [930, 740], [850, 500]], C.v, -.28) + face([[330, 300], [520, 130], [560, 330]], C.v, -.12) + face([[90, 500], [400, 250], [400, 500]], C.v, .34) + face([[400, 250], [740, 500], [400, 500]], C.v, .1) + face([[90, 500], [400, 750], [400, 500]], C.v, -.08) + face([[400, 750], [740, 500], [400, 500]], C.v, -.3) + face([[400, 430], [560, 500], [400, 590]], C.j, .1) + `<circle cx="262" cy="446" r="24" fill="${C.p}"/><circle cx="258" cy="448" r="11" fill="${C.e}"/>`);
  /* le moulin */
  fin("moulin", [0, 1, 2, 3].map(i => `<g transform="rotate(${i * 90} 500 500)">${face([[500, 500], [500, 90], [800, 330]], [C.r, C.b, C.j, C.v][i], .14)}${face([[500, 500], [800, 330], [700, 500]], [C.r, C.b, C.j, C.v][i], -.26)}</g>`).join("") + `<circle cx="500" cy="500" r="26" fill="${C.p}" stroke="${C.e}" stroke-width="5"/>`);
  /* les six pas du bateau */
  const pli = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${C.e}" stroke-width="7" stroke-dasharray="26 18" fill="none"/>`;
  const fl = (d, x, y, a) => `<path d="${d}" stroke="${C.r}" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M-34 -24L4 0L-34 24" stroke="${C.r}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) rotate(${a})"/>`;
  const pas = (i, faces, traits) => l.push(["pas-" + i, W, W, svg(W, W, DEFS, `<g filter="url(#o)"><g filter="url(#g)">${faces}</g></g>${traits}`, "none")]), B = C.b, P = C.p;
  pas(1, face([[240, 120], [760, 120], [760, 880], [240, 880]], P, -.03), pli(240, 500, 760, 500) + fl("M850 260 C960 420 960 580 856 736", 856, 736, 128));
  pas(2, face([[180, 300], [820, 300], [820, 760], [180, 760]], B, .1), pli(500, 300, 180, 620).replace(C.e, P) + pli(500, 300, 820, 620).replace(C.e, P) + fl("M210 250 C300 170 400 190 452 330", 452, 330, 70) + fl("M790 250 C700 170 600 190 548 330", 548, 330, 110));
  pas(3, face([[500, 200], [500, 640], [160, 640]], B, .24) + face([[500, 200], [840, 640], [500, 640]], B, -.1) + face([[160, 640], [840, 640], [840, 780], [160, 780]], P, -.05), pli(160, 640, 840, 640) + fl("M900 770 C970 700 960 600 896 560", 896, 560, 215));
  pas(4, face([[500, 200], [500, 760], [120, 700]], B, .2) + face([[500, 200], [880, 700], [500, 760]], B, -.14) + face([[120, 700], [500, 560], [880, 700], [500, 780]], P, -.06), fl("M420 860 L150 860", 150, 860, 180) + fl("M580 860 L850 860", 850, 860, 0));
  pas(5, face([[500, 130], [870, 500], [500, 500]], B, .02) + face([[500, 130], [130, 500], [500, 500]], B, .26) + face([[130, 500], [500, 870], [500, 500]], B, -.06) + face([[870, 500], [500, 870], [500, 500]], B, -.28), pli(130, 500, 870, 500).replace(C.e, P) + fl("M620 900 C820 860 900 740 896 590", 896, 590, -92));
  pas(6, face([[500, 190], [500, 620], [310, 620]], B, .28) + face([[500, 190], [690, 620], [500, 620]], B, -.14) + face([[110, 500], [500, 620], [270, 790]], B, .12) + face([[890, 500], [730, 790], [500, 620]], B, -.3) + face([[270, 790], [500, 620], [730, 790]], B, -.06), fl("M90 800 L36 860", 36, 860, 132) + fl("M910 800 L964 860", 964, 860, 48));
  return l;
};
