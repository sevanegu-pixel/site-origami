// Les petites images des ouvertures du site toutes faites (editeur/vignettes/ouv-*.webp, annoncées dans editeur/modeles-vignettes.js) : chaque scène est dessinée
// par son propre code (Ouvertures.pret), et arrêtée au moment dit par « v » dans OUVERTURES (editeur/ouvertures.js).
// Usage : node outils/modeles/vignettes-ouvertures.js [id…] [--planche /tmp/x.png] (toutes sur une planche, pour relire) [--dossier /tmp/x] (ailleurs, sans toucher à la liste)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { sert, DEPOT } = require('./fabrique.js');
const args = process.argv.slice(2), prend = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; }, PLANCHE = prend('--planche'), DOS = prend('--dossier'), TMP = '/tmp/vig-ouvertures-' + process.pid;
const SORTIE = DOS || path.join(DEPOT, 'editeur/vignettes'), LISTE = path.join(DEPOT, 'editeur/modeles-vignettes.js'), W = 300, H = 200, Q = 0.74;
(async () => {
  cp.execSync(`rm -rf ${TMP} && mkdir -p ${TMP} ${SORTIE} && echo '{"pages": {}}' > ${TMP}/vide.json`);
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
  await p.goto(`http://127.0.0.1:${serveur.address().port}/apercu/editeur/?version=vierge`);
  await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.readyState === 'complete' && typeof Ouvertures !== 'undefined' && Polices.catalogue(), null, { timeout: 40000 });
  const ids = (args.length ? args : await p.evaluate(() => Object.keys(MODELES).filter(k => MODELES[k].ouv))).map(k => /^ouv-/.test(k) ? k : 'ouv-' + k), faits = {};
  for (const id of ids) {
    const u = await p.evaluate(async ({ id, W, H, Q }) => {
      const LOGO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300"><path fill="#9781ff" d="M20 250 210 20 250 190z"/><path fill="#ed11ff" d="M210 20 380 230 250 190z"/><path fill="#fffdf7" d="M20 250 250 190 380 230 190 285z"/></svg>');
      const o = MODELES[id].ouv, d = OUVERTURES[o.t][2], D = await Ouvertures.pret(Object.assign({ x: 'Ton nom' }, o, { at: 0 }, d.i ? { i: d.i === 1 ? [LOGO] : imagesModele(8, { i: 3 }) } : {}), 620, 413, 1), c = document.createElement('canvas'); D.peint(c, D.fin * (o.vig || d.v || 0.9));
      const k = document.createElement('canvas'), y = k.getContext('2d'); k.width = W; k.height = H; y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, W, H); return k.toDataURL('image/webp', Q);
    }, { id, W, H, Q });
    const o = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(SORTIE, id + '.webp'), o); faits[id] = [W, H, crypto.createHash('sha1').update(o).digest('hex').slice(0, 6)];
  }
  if (!DOS) {
    const t = fs.readFileSync(LISTE, 'utf8'), r = {}; for (const m of t.matchAll(/^  "([^"]+)": \[(\d+), (\d+), "(\w+)"\]/gm)) r[m[1]] = [+m[2], +m[3], m[4]];
    Object.assign(r, faits); const tete = t.slice(0, t.indexOf('Object.assign(VIGNETTES, {\n')) + 'Object.assign(VIGNETTES, {\n';
    fs.writeFileSync(LISTE, tete + Object.keys(r).sort().map(k => `  "${k}": [${r[k][0]}, ${r[k][1]}, "${r[k][2]}"],\n`).join('') + '});\n');
  }
  const noms = await p.evaluate(() => Object.fromEntries(Object.keys(MODELES).map(k => [k, MODELES[k].nom])));
  if (PLANCHE) { const q = await b.newPage({ viewport: { width: 1600, height: 900 } }); await q.setContent('<body style="margin:8px;background:#16131f;color:#fff;font:11px sans-serif;display:grid;grid-template-columns:repeat(10,1fr);gap:6px">' + ids.map(k => `<div><img style="width:100%;display:block" src="data:image/webp;base64,${fs.readFileSync(path.join(SORTIE, k + '.webp'), 'base64')}">${noms[k]}</div>`).join('')); await q.screenshot({ path: PLANCHE, fullPage: true }); }
  console.log(ids.length + ' images, ' + Math.round(ids.reduce((s, k) => s + fs.statSync(path.join(SORTIE, k + '.webp')).size, 0) / 1024) + ' Ko'); await b.close(); serveur.close(); cp.execSync('rm -rf ' + TMP);
})().catch(e => { console.error(e); process.exit(1); });
