// Les petites images des effets de souris (editeur/vignettes/sou-*.webp, annoncées dans editeur/modeles-vignettes.js) : chaque effet joue dans sa petite
// scène (MiniSouris.scene, editeur/anime-souris-volet.js), aux couleurs d'origine du thème, sous une souris imaginaire, et s'arrête à un moment qui le montre (QUAND).
// Usage : node outils/modeles/vignettes-souris.js [id…] [--planche /tmp/x.png] (toutes sur une planche, pour relire) [--dossier /tmp/x] (ailleurs, sans toucher à la liste)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { sert, DEPOT } = require('./fabrique.js');
const args = process.argv.slice(2), prend = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; }, PLANCHE = prend('--planche'), DOS = prend('--dossier'), TMP = '/tmp/vig-souris-' + process.pid;
const SORTIE = DOS || path.join(DEPOT, 'editeur/vignettes'), LISTE = path.join(DEPOT, 'editeur/modeles-vignettes.js'), W = 300, H = 200, Q = 0.74;
const QUAND = { m: 1.35, l: 1.9, f: 2.15, q: 1.62, k: 1.14, r: 2.74 };      // secondes, par sorte
const PLUTOT = { 'm-ecrase': 1.03, 'm-saute': 1.3, 'm-battant': 1.6, 'm-bouscule': 1.5, 'm-vent': 0.5, 'l-bord': 2.2, 'q-volee': 3.2, 'q-chenille': 1.7, 'k-artifice': 1.06, 'k-rayons': 1.06, 'k-plop': 1.05, 'k-onde': 1.08, 'k-glitch': 1.05, 'k-boum': 1.3, 'k-fleur': 1.5, 'k-etoiles': 1.2, 'k-encre': 1.3, 'k-bulles': 1.3, 'k-plumes': 1.3, 'r-polar': 2.5, 'f-ampoule': 2.72 };
(async () => {
  cp.execSync(`rm -rf ${TMP} && mkdir -p ${TMP} ${SORTIE} && echo '{"pages": {}}' > ${TMP}/vide.json`);
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 2 });
  await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
  await p.goto(`http://127.0.0.1:${serveur.address().port}/apercu/editeur/?version=vierge`);
  await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.readyState === 'complete' && typeof MiniSouris !== 'undefined', null, { timeout: 40000 });
  const ids = (args.length ? args : await p.evaluate(() => Object.keys(MODELES).filter(k => /^sou-.-/.test(k) && !/-aucun$/.test(k)))).map(k => /^sou-/.test(k) ? k : 'sou-' + k), faits = {};
  await p.evaluate(({ W, H }) => { const f = document.createElement('div'); f.id = 'cadrevig'; f.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:2147483647;overflow:hidden;background:#0b0a10`; document.body.appendChild(f); return document.fonts.load('700 40px Barlow').catch(() => 0); }, { W, H });
  for (const id of ids) {
    const t = PLUTOT[id.slice(4)] || QUAND[id[4]];
    await p.evaluate(({ id, t }) => { const f = document.getElementById('cadrevig'); if (window.SV) { SV.y.arrete(); SV.x.remove(); } f.textContent = ''; window.SV = MiniSouris.scene(f, MiniSouris.de({ dataset: { sou: id.slice(4) } })); SV.y.avance(t); return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); }, { id, t });
    const png = await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } });
    const u = await p.evaluate(async ({ u, W, H, Q }) => { const i = new Image(); i.src = u; await i.decode(); const o = document.createElement('canvas'), y = o.getContext('2d'); o.width = W; o.height = H; y.imageSmoothingQuality = 'high'; y.drawImage(i, 0, 0, W, H); return o.toDataURL('image/webp', Q); }, { u: 'data:image/png;base64,' + png.toString('base64'), W, H, Q });
    const o = Buffer.from(u.split(',')[1], 'base64'); fs.writeFileSync(path.join(SORTIE, id + '.webp'), o); faits[id] = [W, H, crypto.createHash('sha1').update(o).digest('hex').slice(0, 6)];
  }
  if (!DOS) {
    const t = fs.readFileSync(LISTE, 'utf8'), r = {}; for (const m of t.matchAll(/^  "([^"]+)": \[(\d+), (\d+), "(\w+)"\]/gm)) r[m[1]] = [+m[2], +m[3], m[4]];
    Object.assign(r, faits); const tete = t.slice(0, t.indexOf('Object.assign(VIGNETTES, {\n')) + 'Object.assign(VIGNETTES, {\n';
    fs.writeFileSync(LISTE, tete + Object.keys(r).sort().map(k => `  "${k}": [${r[k][0]}, ${r[k][1]}, "${r[k][2]}"],\n`).join('') + '});\n');
  }
  const noms = await p.evaluate(() => Object.fromEntries(Object.keys(MODELES).map(k => [k, MODELES[k].nom])));
  if (PLANCHE) { const q = await b.newPage({ viewport: { width: 1800, height: 900 } }); await q.setContent('<body style="margin:8px;background:#16131f;color:#fff;font:11px sans-serif;display:grid;grid-template-columns:repeat(10,1fr);gap:6px">' + ids.map(k => `<div><img style="width:100%;display:block" src="data:image/webp;base64,${fs.readFileSync(path.join(SORTIE, k + '.webp'), 'base64')}">${noms[k]} <small style="opacity:.6">${k.slice(4)}</small></div>`).join('')); await q.screenshot({ path: PLANCHE, fullPage: true }); }
  console.log(ids.length + ' images, ' + Math.round(ids.reduce((s, k) => s + fs.statSync(path.join(SORTIE, k + '.webp')).size, 0) / 1024) + ' Ko'); await b.close(); serveur.close(); cp.execSync('rm -rf ' + TMP);
})().catch(e => { console.error(e); process.exit(1); });
