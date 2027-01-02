// Les petites images de l'arrivée d'une section (editeur/vignettes/suite-*.webp, annoncées dans editeur/modeles-vignettes.js) : les arrivées toutes faites (suite-r-…) et chaque passage
// (suite-…), un instant de la petite scène du volet (MiniSuites, editeur/anime-suites.js).
// Usage : node outils/modeles/vignettes-suites.js [id…] [--planche /tmp/x.png] (toutes sur une planche, pour relire) [--dossier /tmp/x] (ailleurs, sans toucher à la liste)
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { sert, DEPOT } = require('./fabrique.js');
const args = process.argv.slice(2), prend = n => { const i = args.indexOf(n); return i < 0 ? null : args.splice(i, 2)[1]; }, PLANCHE = prend('--planche'), DOS = prend('--dossier'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vig-suites-'));
const SORTIE = DOS || path.join(DEPOT, 'editeur/vignettes'), LISTE = path.join(DEPOT, 'editeur/modeles-vignettes.js'), W = 300, H = 200, Q = 0.74;
/* L'instant montré (de 0 à 1), quand ce n'est pas la moitié. */
const INSTANTS = { iris: 0.64, couleur: 0.3, paupiere: 0.62, bascule: 0.36, encre: 0.68, "r-encre": 0.5, gribouille: 0.66, tele: 0.24, neige: 0.64, plonge: 0.62, cartes: 0.68, "r-rideau": 0.5, rideau: 0.68, flash: 0.4, pliage: 0.73, "r-pliage": 0.5, helice: 0.62 };
(async () => {
  fs.mkdirSync(SORTIE, { recursive: true }); fs.writeFileSync(TMP + '/vide.json', '{"pages": {}}');
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
  await p.goto(`http://127.0.0.1:${serveur.address().port}/apercu/editeur/?version=vierge`);
  await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.readyState === 'complete' && typeof MiniSuites !== 'undefined', null, { timeout: 40000 });
  const ids = (args.length ? args : await p.evaluate(() => RECETTES_SUITES.map(r => 'r-' + r[0]).concat(Object.keys(SUITES)))).map(k => /^suite-/.test(k) ? k : 'suite-' + k), faits = {}; await p.evaluate(() => document.fonts.ready);
  for (const id of ids) {
    const k = id.slice(6), t = await p.evaluate(({ k, W, H, v }) => {
      const x = suiteMini(k), i = document.createElement('i'); i.id = 'vig-suite'; i.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:2147483647;display:block;overflow:hidden;background:#000`; const vieux = document.getElementById('vig-suite'); if (vieux) vieux.remove(); document.body.appendChild(i);
      const S = MiniSuites.scene(i, x), m = v[k] != null ? v[k] : v[x.t] != null ? v[x.t] : 0.5; S.f(m); return m; }, { k, W, H, v: INSTANTS });
    await p.waitForTimeout(30); const png = (await p.screenshot({ clip: { x: 0, y: 0, width: W, height: H } })).toString('base64');
    const u = await p.evaluate(async ({ png, W, H, Q }) => { const i = new Image(); i.src = 'data:image/png;base64,' + png; await i.decode(); const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').drawImage(i, 0, 0); return o.toDataURL('image/webp', Q); }, { png, W, H, Q });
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
