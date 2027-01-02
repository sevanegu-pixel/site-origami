// Les images des modèles de sites (modeles/sites/<id>/photos/) : toutes dessinées ici par du code (SVG rendu par Chromium),
// sans photo de personne ni image prise ailleurs : libres de droit, et elles marchent sans connexion. Chaque image sort en trois
// largeurs (-1800, -900, -500 .webp), comme celles que l'appli importe ; un dessin au fond « none » garde sa transparence. Usage : node outils/modeles/images.js [modèle…]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process');
const RACINE = path.resolve(__dirname, '../../modeles/sites');
let graine = 1; const hasard = () => { graine = (graine * 16807) % 2147483647; return (graine - 1) / 2147483646; };
const entre = (a, b) => a + hasard() * (b - a), un = l => l[Math.floor(hasard() * l.length)];
const grain = (o = 0.18, f = 0.9) => `<filter id="g"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="3" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 ${o} 0"/></filter>`;
const voileGrain = (W, H) => `<rect width="${W}" height="${H}" filter="url(#g)" style="mix-blend-mode:overlay"/>`;
const svg = (W, H, defs, corps, fond) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs><rect width="${W}" height="${H}" fill="${fond}"/>${corps}</svg>`;

/* ---------- Galerie blanche : des peintures abstraites, taches douces et gestes sur papier ---------- */
function peinture(W, H, pal, n) {
  const flous = `<filter id="f"><feGaussianBlur stdDeviation="${W / 30}"/></filter><filter id="b"><feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="${n}"/><feDisplacementMap in="SourceGraphic" scale="${W / 14}"/></filter>`;
  let c = '';
  for (let i = 0; i < 5; i++) c += `<ellipse cx="${entre(.1, .9) * W}" cy="${entre(.1, .9) * H}" rx="${entre(.15, .38) * W}" ry="${entre(.12, .3) * H}" fill="${un(pal)}" opacity="${entre(.55, .9)}" filter="url(#f)"/>`;
  for (let i = 0; i < 3; i++) { const x = entre(.1, .7) * W, y = entre(.2, .8) * H; c += `<path d="M${x} ${y} C ${x + entre(.1, .3) * W} ${y - entre(.1, .3) * H}, ${x + entre(.2, .5) * W} ${y + entre(-.2, .2) * H}, ${x + entre(.3, .6) * W} ${y + entre(-.1, .2) * H}" stroke="${un(pal)}" stroke-width="${entre(.02, .06) * W}" fill="none" stroke-linecap="round" opacity=".85" filter="url(#b)"/>`; }
  c += `<circle cx="${entre(.2, .8) * W}" cy="${entre(.2, .8) * H}" r="${entre(.04, .09) * W}" fill="${pal[0]}" opacity=".9" filter="url(#b)"/>`;
  return svg(W, H, flous + grain(.22), c + voileGrain(W, H), '#f3efe6');
}
/* ---------- Table du marché : des tables vues de haut, assiettes et légumes en aplats ---------- */
function table(W, H, fond, n) {
  const d = `<filter id="o"><feDropShadow dx="0" dy="${W / 160}" stdDeviation="${W / 120}" flood-opacity=".28"/></filter><filter id="t"><feTurbulence type="fractalNoise" baseFrequency=".004 .08" numOctaves="3" seed="${n}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .22 0"/></filter>` + grain(.12);
  let c = `<rect width="${W}" height="${H}" filter="url(#t)"/>`;
  const plats = [['#d9442b', '#f2a03d', '#7a9a3a'], ['#f4d35e', '#ee964b', '#2f5233'], ['#a63d40', '#e9b872', '#90a959'], ['#5c3d2e', '#e8c07d', '#c05746']];
  const places = [[.3, .42, .2], [.72, .58, .17], [.5, .85, .1], [.88, .2, .08], [.12, .8, .09]];
  places.forEach(([x, y, r], i) => {
    const R = r * W, cx = x * W, cy = y * H, p = un(plats);
    if (i < 2) {
      c += `<g filter="url(#o)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="#f6f2ea"/></g><circle cx="${cx}" cy="${cy}" r="${R * .78}" fill="none" stroke="#e6dfd2" stroke-width="${R * .04}"/>`;
      for (let k = 0; k < 14; k++) { const a = entre(0, 6.28), dd = entre(0, R * .55), cc = un(p); c += k % 3 ? `<circle cx="${cx + Math.cos(a) * dd}" cy="${cy + Math.sin(a) * dd}" r="${entre(.08, .16) * R}" fill="${cc}"/>` : `<ellipse cx="${cx + Math.cos(a) * dd}" cy="${cy + Math.sin(a) * dd}" rx="${R * .16}" ry="${R * .06}" fill="${p[2]}" transform="rotate(${entre(0, 180)} ${cx + Math.cos(a) * dd} ${cy + Math.sin(a) * dd})"/>`; }
    } else if (i === 2) c += `<g filter="url(#o)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="#ffffff" fill-opacity=".55" stroke="#ffffff" stroke-opacity=".8" stroke-width="${R * .08}"/></g><circle cx="${cx}" cy="${cy}" r="${R * .6}" fill="#8c1c13" opacity=".55"/>`;
    else c += `<g filter="url(#o)"><circle cx="${cx}" cy="${cy}" r="${R}" fill="${un(p)}"/></g><path d="M${cx} ${cy - R} q ${R * .4} -${R * .5} ${R * .7} -${R * .3}" stroke="#3e6b2f" stroke-width="${R * .12}" fill="none" stroke-linecap="round"/>`;
  });
  c += `<rect x="${W * .04}" y="${H * .06}" width="${W * .05}" height="${H * .55}" rx="${W * .01}" fill="#c9b79c" filter="url(#o)" transform="rotate(-8 ${W * .06} ${H * .3})"/>`;
  return svg(W, H, d, c + voileGrain(W, H), fond);
}
function salle(W, H) {      // une salle aux lampes suspendues, en aplats
  let c = `<rect y="${H * .72}" width="${W}" height="${H * .28}" fill="#2b2118"/>`;
  for (let i = 0; i < 5; i++) { const x = (i + .5) * W / 5, y = entre(.3, .45) * H; c += `<line x1="${x}" y1="0" x2="${x}" y2="${y}" stroke="#1a1410" stroke-width="${W / 600}"/><path d="M${x - W * .05} ${y + H * .07} A ${W * .05} ${H * .07} 0 0 1 ${x + W * .05} ${y + H * .07} Z" fill="#1f3b2d"/><ellipse cx="${x}" cy="${y + H * .075}" rx="${W * .03}" ry="${H * .012}" fill="#ffd27a"/><ellipse cx="${x}" cy="${H * .73}" rx="${W * .08}" ry="${H * .02}" fill="#ffd27a" opacity=".18"/>`; }
  for (let i = 0; i < 3; i++) { const x = (i + .7) * W / 3.4; c += `<rect x="${x}" y="${H * .62}" width="${W * .16}" height="${H * .02}" fill="#6b4a2e"/><rect x="${x + W * .01}" y="${H * .64}" width="${W * .012}" height="${H * .1}" fill="#4a3220"/><rect x="${x + W * .138}" y="${H * .64}" width="${W * .012}" height="${H * .1}" fill="#4a3220"/>`; }
  return svg(W, H, `<radialGradient id="l" cx=".5" cy=".35" r=".8"><stop offset="0" stop-color="#e9b872"/><stop offset="1" stop-color="#7a4b25"/></radialGradient>` + grain(.2), `<rect width="${W}" height="${H}" fill="url(#l)"/>` + c + voileGrain(W, H), '#7a4b25');
}
/* ---------- Nuit électrique : lumières, grilles et halos ---------- */
function nuit(W, H, a, b, n) {
  const d = `<filter id="f"><feGaussianBlur stdDeviation="${W / 22}"/></filter><linearGradient id="h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#07060b"/><stop offset="1" stop-color="#1a0b2e"/></linearGradient>` + grain(.35, 1.2);
  let c = `<rect width="${W}" height="${H}" fill="url(#h)"/>`;
  c += `<circle cx="${entre(.2, .5) * W}" cy="${entre(.25, .5) * H}" r="${W * .22}" fill="${a}" opacity=".75" filter="url(#f)"/><circle cx="${entre(.55, .85) * W}" cy="${entre(.3, .6) * H}" r="${W * .18}" fill="${b}" opacity=".7" filter="url(#f)"/>`;
  const hz = H * .62; let g = '';
  for (let i = -12; i <= 12; i++) g += `<line x1="${W / 2 + i * W * .02}" y1="${hz}" x2="${W / 2 + i * W * .16}" y2="${H}" />`;
  for (let k = 1; k < 9; k++) { const y = hz + (H - hz) * Math.pow(k / 8, 1.8); g += `<line x1="0" y1="${y}" x2="${W}" y2="${y}"/>`; }
  c += `<rect y="${hz}" width="${W}" height="${H - hz}" fill="#07060b" opacity=".75"/><g stroke="${a}" stroke-width="${W / 900}" opacity=".7">${g}</g>`;
  if (n % 2) for (let i = 0; i < 6; i++) c += `<rect x="${entre(0, 1) * W}" y="${entre(0, .55) * H}" width="${W * entre(.002, .004)}" height="${H * entre(.2, .6)}" fill="${un([a, b, '#ffffff'])}" opacity=".6" transform="rotate(${entre(-30, 30)} ${W / 2} ${H / 2})"/>`;
  return svg(W, H, d, c + voileGrain(W, H), '#07060b');
}
/* ---------- Studio Ligne : des volumes géométriques en aplats ---------- */
function volumes(W, H, pal, n) {
  let c = '';
  const iso = (x, y, s, h, cs) => { const dx = s * .866, dy = s * .5; return `<path d="M${x} ${y} l${dx} ${-dy} l${dx} ${dy} l${-dx} ${dy}Z" fill="${cs[0]}"/><path d="M${x} ${y} l${dx} ${dy} v${h} l${-dx} ${-dy}Z" fill="${cs[1]}"/><path d="M${x + dx} ${y + dy} l${dx} ${-dy} v${h} l${-dx} ${dy}Z" fill="${cs[2]}"/>`; };
  const blocs = [];
  for (let i = 0; i < 7; i++) blocs.push([entre(.05, .75) * W, entre(.25, .7) * H, entre(.08, .2) * W, entre(.05, .3) * H]);
  blocs.sort((p, q) => p[1] - q[1]).forEach(([x, y, s, h]) => { const k = un(pal); c += iso(x, y, s, h, k); });
  c += `<circle cx="${entre(.6, .9) * W}" cy="${entre(.12, .3) * H}" r="${W * .06}" fill="${pal[0][2]}"/>`;
  return svg(W, H, grain(.08), c + voileGrain(W, H), '#eef0f6');
}
/* ---------- Carnet : deux encres en trame, façon risographie ---------- */
function riso(W, H, a, b, n) {
  const pas = W / 110;
  const d = `<pattern id="pa" width="${pas}" height="${pas}" patternUnits="userSpaceOnUse" patternTransform="rotate(15)"><circle cx="${pas / 2}" cy="${pas / 2}" r="${pas * .34}" fill="${a}"/></pattern><pattern id="pb" width="${pas}" height="${pas}" patternUnits="userSpaceOnUse" patternTransform="rotate(75)"><circle cx="${pas / 2}" cy="${pas / 2}" r="${pas * .3}" fill="${b}"/></pattern>` + grain(.25);
  let c = '';
  const forme = (fill, dx) => { const t = un(['rond', 'arc', 'carre', 'vague']), x = entre(.2, .8) * W + dx, y = entre(.25, .75) * H, r = entre(.18, .32) * W;
    if (t === 'rond') return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
    if (t === 'arc') return `<path d="M${x - r} ${y + r * .5} A ${r} ${r} 0 0 1 ${x + r} ${y + r * .5} Z" fill="${fill}"/>`;
    if (t === 'carre') return `<rect x="${x - r * .8}" y="${y - r * .8}" width="${r * 1.6}" height="${r * 1.6}" fill="${fill}" transform="rotate(${entre(-20, 20)} ${x} ${y})"/>`;
    return `<path d="M0 ${y} Q ${W * .25} ${y - r} ${W * .5} ${y} T ${W} ${y} V ${H} H 0 Z" fill="${fill}"/>`; };
  c += forme('url(#pa)', 0) + `<g style="mix-blend-mode:multiply">${forme('url(#pb)', W * .01)}${forme(a, 0).replace('fill="' + a + '"', `fill="${a}" opacity=".85"`)}</g>`;
  return svg(W, H, d, c + voileGrain(W, H), '#fbf7ef');
}
/* ---------- Onde : des lignes de crête, comme un son qu'on regarde ---------- */
function ondes(W, H, a, n) {
  let c = ''; const L = 42;
  for (let i = 0; i < L; i++) {
    const y0 = H * .18 + i * (H * .7 / L); let d = `M0 ${y0}`;
    for (let x = 0; x <= W; x += W / 120) { const m = Math.exp(-Math.pow((x - W / 2) / (W * .16), 2)); d += ` L${x} ${y0 - m * (Math.sin(x * .02 + i * 1.7 + n) * .5 + .5) * H * .09 * (1 + Math.sin(i * .7 + n))}`; }
    c += `<path d="${d} L${W} ${H} L0 ${H}Z" fill="#0c1022"/><path d="${d}" fill="none" stroke="${a}" stroke-width="${W / 700}" opacity="${.35 + .65 * i / L}"/>`;
  }
  return svg(W, H, `<radialGradient id="h" cx=".5" cy=".3" r=".9"><stop offset="0" stop-color="#1d2550"/><stop offset="1" stop-color="#0c1022"/></radialGradient>` + grain(.3, 1.1), `<rect width="${W}" height="${H}" fill="url(#h)"/>` + c + voileGrain(W, H), '#0c1022');
}
function disque(W, H, a, b) {
  let c = `<circle cx="${W / 2}" cy="${H / 2}" r="${H * .42}" fill="#0a0a0f"/>`;
  for (let r = H * .14; r < H * .41; r += H * .006) c += `<circle cx="${W / 2}" cy="${H / 2}" r="${r}" fill="none" stroke="#ffffff" stroke-opacity="${entre(.02, .08)}" stroke-width="${H * .002}"/>`;
  c += `<circle cx="${W / 2}" cy="${H / 2}" r="${H * .13}" fill="${a}"/><circle cx="${W / 2}" cy="${H / 2}" r="${H * .012}" fill="#0a0a0f"/><path d="M${W / 2 - H * .3} ${H / 2 - H * .2} A ${H * .36} ${H * .36} 0 0 1 ${W / 2 + H * .05} ${H / 2 - H * .36}" stroke="#ffffff" stroke-opacity=".18" stroke-width="${H * .05}" fill="none"/>`;
  return svg(W, H, grain(.25), `<rect width="${W}" height="${H}" fill="${b}"/>` + c + voileGrain(W, H), b);
}

const IMAGES = {
  portfolio: () => {
    const pals = [['#c4532d', '#e7b75f', '#2f3e46', '#a8b89b'], ['#1f3a5f', '#d98e73', '#f0d9a8', '#6b7f5e'], ['#7d2e2e', '#e0a96d', '#203340', '#c9c2b2'], ['#2d4a3e', '#e9c46a', '#d06a4c', '#92a8b0']];
    const l = []; [[1800, 2250], [1800, 1200], [1800, 1800], [1800, 2250], [1800, 1200], [1800, 1800], [1800, 2250], [1800, 1200]].forEach(([w, h], i) => { graine = 101 + i * 37; l.push(['oeuvre-' + (i + 1), w, h, peinture(w, h, pals[i % 4], i + 1)]); });
    return l;
  },
  restaurant: () => { const l = []; ['#e9dfcf', '#c9d3c0', '#ead2c1', '#d8d2c6'].forEach((f, i) => { graine = 300 + i * 11; l.push(['table-' + (i + 1), 1800, i % 2 ? 1800 : 1200, table(1800, i % 2 ? 1800 : 1200, f, i + 1)]); }); graine = 351; l.push(['salle', 1800, 1200, salle(1800, 1200)]); return l; },
  festival: () => { const c = [['#c6ff00', '#ff2e88'], ['#ff2e88', '#3ad7ff'], ['#3ad7ff', '#c6ff00'], ['#ff7a1a', '#8b5cff'], ['#8b5cff', '#ff2e88']]; return c.map(([a, b], i) => { graine = 500 + i * 13; return ['nuit-' + (i + 1), 1800, i === 0 ? 1200 : 1500, nuit(1800, i === 0 ? 1200 : 1500, a, b, i)]; }); },
  studio: () => { const p = [[['#ffffff', '#c9cff0', '#1c2bd6'], ['#ff6b4a', '#e2502f', '#b83a1d'], ['#1c2bd6', '#1522a8', '#0d1670']], [['#fdfdfd', '#d7dbe8', '#a9b0c7'], ['#1c2bd6', '#1522a8', '#0d1670'], ['#ffcf3f', '#e5b322', '#b98d0c']], [['#ff6b4a', '#e2502f', '#b83a1d'], ['#ffffff', '#c9cff0', '#9aa3d6'], ['#1b1b22', '#111116', '#000000']]]; const l = []; for (let i = 0; i < 5; i++) { graine = 700 + i * 17; l.push(['volume-' + (i + 1), 1800, i % 2 ? 1800 : 1200, volumes(1800, i % 2 ? 1800 : 1200, p[i % 3], i)]); } return l; },
  journal: () => { const c = [['#d6402b', '#1d4e89'], ['#1d4e89', '#e8b23a'], ['#e8b23a', '#d6402b'], ['#2a7f62', '#d6402b'], ['#d6402b', '#2a7f62'], ['#1d4e89', '#d6402b']]; return c.map(([a, b], i) => { graine = 900 + i * 19; return ['trame-' + (i + 1), 1800, i % 3 === 1 ? 1800 : 1200, riso(1800, i % 3 === 1 ? 1800 : 1200, a, b, i)]; }); },
  musique: () => { const l = []; ['#7cf2d4', '#ffb86b', '#ff6f91'].forEach((a, i) => { graine = 1100 + i; l.push(['onde-' + (i + 1), 1800, 1200, ondes(1800, 1200, a, i * 2.1)]); }); graine = 1150; l.push(['disque-1', 1800, 1800, disque(1800, 1800, '#ffb86b', '#1d2550')]); l.push(['disque-2', 1800, 1800, disque(1800, 1800, '#7cf2d4', '#3a1d50')]); return l; },
};

/* Un fichier par modèle, comme les recettes : images/<id>.js rend, avec les outils d'ici, ses images [nom, largeur, hauteur, dessin SVG]. */
const DOS = path.join(__dirname, 'images'), OUTILS = { entre, un, grain, voileGrain, svg, hasard, seme: n => { graine = n; } };
if (fs.existsSync(DOS)) fs.readdirSync(DOS).filter(f => /^[a-z].*\.js$/.test(f)).sort().forEach(f => { IMAGES[f.slice(0, -3)] = () => require(path.join(DOS, f))(OUTILS); });

(async () => {
  const quels = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(IMAGES);
  const b = await chromium.launch(), p = await b.newPage();
  for (const m of quels) {
    const dos = path.join(RACINE, m, 'photos'); fs.mkdirSync(dos, { recursive: true });
    for (const [nom, W, H, s] of IMAGES[m]()) {
      await p.setViewportSize({ width: W, height: H });
      await p.setContent(`<html><body style="margin:0">${s}</body></html>`);
      const png = '/tmp/modele-image-' + process.pid + '.png'; await p.screenshot({ path: png, omitBackground: true });
      cp.execFileSync('python3', ['-c', `import sys\nfrom PIL import Image\ni=Image.open(sys.argv[1]).convert('${/<\/defs><rect [^>]*fill="none"\/>/.test(s) ? 'RGBA' : 'RGB'}')\nfor w in (1800,900,500):\n  i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save(sys.argv[2]+'-%d.webp'%w,quality=(80 if w==1800 else 82),alpha_quality=50,method=6)`, png, path.join(dos, nom)]);
      console.log(m, nom);
    }
  }
  await b.close();
})();
