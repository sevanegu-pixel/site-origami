// Les petites images du fil de la page (editeur/vignettes/fil-*.webp, annoncées dans editeur/modeles-vignettes.js) : les fils tout faits (fil-funambule…), les tracés (fil-t-…), les traits
// (fil-s-…) et les compagnons (fil-b-…), dessinés par leur propre code (MepFil.vignette, editeur/anime-fil.js), aux couleurs d'origine du thème.
// Usage : node outils/modeles/vignettes-fils.js [id…] [--planche /tmp/x.png] (toutes sur une planche, pour relire) [--dossier /tmp/x] (ailleurs, sans toucher à la liste)
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { sert, DEPOT } = require('./fabrique.js');
const args = process.argv.slice(2), prend = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; }, PLANCHE = prend('--planche'), DOS = prend('--dossier'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vig-fils-'));
const SORTIE = DOS || path.join(DEPOT, 'editeur/vignettes'), LISTE = path.join(DEPOT, 'editeur/modeles-vignettes.js'), W = 300, H = 200, Q = 0.74;
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(TMP + '/vide.json', '{"pages": {}}');
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
  await p.goto(`http://127.0.0.1:${serveur.address().port}/apercu/editeur/?version=vierge`);
  await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.readyState === 'complete' && typeof MiniFils !== 'undefined', null, { timeout: 40000 });
  const ids = (args.length ? args : await p.evaluate(() => RECETTES_FIL.map(r => r[0]).concat(Object.keys(TRACES_FIL).map(k => 't-' + k), Object.keys(TRAITS_FIL).map(k => 's-' + k), Object.keys(COMPAGNONS_FIL).map(k => 'b-' + k)))).map(k => /^fil-/.test(k) ? k : 'fil-' + k), faits = {};
  for (const id of ids) {
    const u = await p.evaluate(({ id, W, H, Q }) => {
      const k = id.slice(4), D = filCompile(filMini(k), true), c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2; const f = MepFil.vignette(c, D, D.cs, D.cb), L = f.S.filter(s => s.y > 0 && s.y < f.h), bout = L[L.length - 1].l;
      const milieu = k[1] === '-' && k[0] === 'b' ? L.filter(s => Math.abs(s.x - 225) < 12).map(s => s.l)[0] : D.b && k[1] !== '-' ? (L.filter(s => s.y > f.h * 0.35 && s.y < f.h * 0.86 && s.x > 110 && s.x < 340 && Math.abs(Math.sin(s.a)) < 0.5).pop() || { l: bout * 0.6 }).l : bout; let t = f.quand(milieu || bout * 0.5);
      if (D.s === 'glitch') { let mieux = -1, t0 = t; for (let i = 0; i < 14; i++) { f(t0 + i / 9); const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let j = 0; j < d.length; j += 4) if (d[j + 3] > 99 && Math.abs(d[j] - d[j + 2]) > 90) n++; if (n > mieux) { mieux = n; t = t0 + i / 9; } } }      // l'instant où il bugue le plus
      f(t);
      const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = W; o.height = H; y.fillStyle = '#0b0a10'; y.fillRect(0, 0, W, H); y.imageSmoothingQuality = 'high'; y.drawImage(c, 0, 0, W, H); return o.toDataURL('image/webp', Q);
    }, { id, W, H, Q });
    const o = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(SORTIE, id + '.webp'), o); faits[id] = [W, H, crypto.createHash('sha1').update(o).digest('hex').slice(0, 6)];
  }
  if (!DOS) {
    const t = fs.readFileSync(LISTE, 'utf8'), r = {}; for (const m of t.matchAll(/^  "([^"]+)": \[(\d+), (\d+), "(\w+)"\]/gm)) r[m[1]] = [+m[2], +m[3], m[4]];
    Object.assign(r, faits); const tete = t.slice(0, t.indexOf('Object.assign(VIGNETTES, {\n')) + 'Object.assign(VIGNETTES, {\n';
    fs.writeFileSync(LISTE, tete + Object.keys(r).sort().map(k => `  "${k}": [${r[k][0]}, ${r[k][1]}, "${r[k][2]}"],\n`).join('') + '});\n');
  }
  const noms = await p.evaluate(() => Object.fromEntries(Object.keys(MODELES).map(k => [k, MODELES[k].nom])));
  if (PLANCHE) { const q = await b.newPage({ viewport: { width: 1800, height: 900 } }); await q.setContent('<body style="margin:8px;background:#16131f;color:#fff;font:12px sans-serif;display:grid;grid-template-columns:repeat(8,1fr);gap:8px">' + ids.map(k => `<div><img style="width:100%;display:block" src="data:image/webp;base64,${fs.readFileSync(path.join(SORTIE, k + '.webp'), 'base64')}">${noms[k] || k}</div>`).join('')); await q.screenshot({ path: PLANCHE, fullPage: true }); }
  console.log(ids.length + ' images, ' + Math.round(ids.reduce((s, k) => s + fs.statSync(path.join(SORTIE, k + '.webp')).size, 0) / 1024) + ' Ko'); await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
