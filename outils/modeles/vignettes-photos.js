// Les petites images des photos vivantes (editeur/vignettes/pho-*.webp, annoncées dans editeur/modeles-vignettes.js) : chaque effet est dessiné par son propre
// code (MepPhotos.vignette, editeur/anime-photo.js) sur la photo d'exemple (editeur/vignettes/photo-exemple.webp), aux couleurs d'origine du thème, au moment qui le montre (t0).
// Usage : node outils/modeles/vignettes-photos.js [id…] [--planche /tmp/x.png] (toutes sur une planche, pour relire) [--dossier /tmp/x] (ailleurs, sans toucher à la liste)
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { sert, DEPOT } = require('./fabrique.js');
const args = process.argv.slice(2), prend = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; }, PLANCHE = prend('--planche'), DOS = prend('--dossier'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vig-photos-'));
const SORTIE = DOS || path.join(DEPOT, 'editeur/vignettes'), LISTE = path.join(DEPOT, 'editeur/modeles-vignettes.js'), W = 300, H = 200, Q = 0.74;
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(TMP + '/vide.json', '{"pages": {}}');
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
  await p.goto(`http://127.0.0.1:${serveur.address().port}/apercu/editeur/?version=vierge`);
  await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.readyState === 'complete' && typeof MiniPhotos !== 'undefined', null, { timeout: 40000 });
  const ids = (args.length ? args : await p.evaluate(() => Object.keys(MODELES).filter(k => MODELES[k].pho))).map(k => /^pho-/.test(k) ? k : 'pho-' + k), faits = {};
  for (const id of ids) {
    const u = await p.evaluate(async ({ id, W, H, Q }) => {
      const x = MODELES[id].pho, im = await MiniPhotos.exemple(), X = MepPhotos.effets[x.t], c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const f = MepPhotos.vignette(c, photoNeutre(x), im, 420), E = { une: 0.62, chaque: 0.62, defil: 0.7, clic: 0.8 }[x.q] || 1;
      if (f(X.t0 || 6.3, E, [f.w * 0.42, f.h * 0.45, x.t === 'gelee' ? 1 : 0], [f.w * 0.62, f.h * 0.6]) === false) throw new Error(id + ' ne se dessine pas');
      const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = W; o.height = H; y.fillStyle = '#0b0a10'; y.fillRect(0, 0, W, H); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, W, H); f.jette(); return o.toDataURL('image/webp', Q);
    }, { id, W, H, Q });
    const o = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(SORTIE, id + '.webp'), o); faits[id] = [W, H, crypto.createHash('sha1').update(o).digest('hex').slice(0, 6)];
  }
  if (!DOS) {
    const t = fs.readFileSync(LISTE, 'utf8'), r = {}; for (const m of t.matchAll(/^  "([^"]+)": \[(\d+), (\d+), "(\w+)"\]/gm)) r[m[1]] = [+m[2], +m[3], m[4]];
    Object.assign(r, faits); const tete = t.slice(0, t.indexOf('Object.assign(VIGNETTES, {\n')) + 'Object.assign(VIGNETTES, {\n';
    fs.writeFileSync(LISTE, tete + Object.keys(r).sort().map(k => `  "${k}": [${r[k][0]}, ${r[k][1]}, "${r[k][2]}"],\n`).join('') + '});\n');
  }
  const noms = await p.evaluate(() => Object.fromEntries(Object.keys(MODELES).map(k => [k, MODELES[k].nom])));
  if (PLANCHE) { const q = await b.newPage({ viewport: { width: 1800, height: 900 } }); await q.setContent('<body style="margin:8px;background:#16131f;color:#fff;font:12px sans-serif;display:grid;grid-template-columns:repeat(8,1fr);gap:8px">' + ids.map(k => `<div><img style="width:100%;display:block" src="data:image/webp;base64,${fs.readFileSync(path.join(SORTIE, k + '.webp'), 'base64')}">${noms[k]}</div>`).join('')); await q.screenshot({ path: PLANCHE, fullPage: true }); }
  console.log(ids.length + ' images, ' + Math.round(ids.reduce((s, k) => s + fs.statSync(path.join(SORTIE, k + '.webp')).size, 0) / 1024) + ' Ko'); await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
