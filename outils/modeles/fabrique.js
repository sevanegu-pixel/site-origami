// Fabrique les modèles de sites (modeles/sites/<id>/mise-en-page.json) : chaque recette de recettes.js est composée dans l'éditeur même,
// ouvert dans Chromium sur la version « vierge » d'un aperçu fabriqué pour l'occasion. Les images viennent d'images.js (à lancer avant).
// Usage : node outils/modeles/fabrique.js [modèle…]   (puis apercus.js pour les vues)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process'), http = require('http');
const DEPOT = path.resolve(__dirname, '../..'), RACINE = path.join(DEPOT, 'modeles/sites'), TMP = '/tmp/modeles-fab';
const RECETTES = require('./recettes.js'), DOS = path.join(__dirname, 'recettes');      // recettes.js : les premiers modèles ; recettes/<numéro>-<id>.js : un modèle par fichier, écrit avec cle.js
const FICHIERS = fs.existsSync(DOS) ? fs.readdirSync(DOS).filter(f => /^\d+-[a-z0-9-]+\.js$/.test(f)).sort() : [], TOUS = Object.keys(RECETTES).concat(FICHIERS.map(f => f.replace(/^\d+-|\.js$/g, '')));
function sert(dossier) {
  const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2' };
  const s = http.createServer((q, r) => { let u = path.join(dossier, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (fs.existsSync(u) && fs.statSync(u).isDirectory()) u = path.join(u, 'index.html'); if (!fs.existsSync(u)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(u).slice(1)] || 'application/octet-stream' }); fs.createReadStream(u).pipe(r); });
  return new Promise(ok => s.listen(0, '127.0.0.1', () => ok(s)));
}
module.exports = { sert, TMP, DEPOT, RACINE, TOUS };
if (require.main === module) (async () => {
  const quels = process.argv.slice(2).length ? process.argv.slice(2) : TOUS;
  cp.execSync(`rm -rf ${TMP} && mkdir -p ${TMP} && echo '{"pages": {}}' > ${TMP}/vide.json`);
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const photos = [];
  for (const id of quels) { const d = path.join(RACINE, id, 'photos'); fs.mkdirSync(path.join(RACINE, id), { recursive: true }); if (fs.existsSync(d)) fs.readdirSync(d).forEach(f => { fs.copyFileSync(path.join(d, f), path.join(TMP, 'apercu/photos', f)); photos.push(f); }); }
  const serveur = await sert(TMP), port = serveur.address().port, b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await p.addInitScript(() => { window.MODELES_NEUTRES = true; });      // les recettes donnent elles-mêmes son nom au site
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message)); p.on('console', m => { if (/police absente|pas de «/.test(m.text())) console.log('!', m.text()); }); p.on('dialog', d => d.accept());
  await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
  await p.goto(`http://127.0.0.1:${port}/apercu/editeur/?version=vierge`);
  await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.querySelector('#mep-css') && doc.readyState === 'complete', null, { timeout: 30000 });
  await p.addScriptTag({ path: path.join(__dirname, 'poser.js') });
  await p.addScriptTag({ path: path.join(__dirname, 'recettes.js') });
  await p.addScriptTag({ path: path.join(__dirname, 'cle.js') });
  for (const f of FICHIERS) await p.addScriptTag({ path: path.join(DOS, f) });
  await p.evaluate(l => { site.photos.push(...l); }, photos);
  for (const id of quels) {
    const r = await p.evaluate(id => MODELE.compose(RECETTES[id]), id);
    const net = {}; for (const k in r) net[k.replace(/^vierge\//, 'vierge/')] = r[k];
    fs.writeFileSync(path.join(RACINE, id, 'mise-en-page.json'), JSON.stringify({ pages: net }) + '\n');
    const fiche = await p.evaluate(id => { const R = RECETTES[id]; return { id, ordre: Object.keys(RECETTES).indexOf(id), special: !!R.special, nom: R.nom, idee: R.idee, pour: R.pour, couleurs: R.theme.couleurs.map(c => c.v), polices: R.theme.polices, pages: R.pages.concat(R.autres || []).map(x => ({ f: x.f, nom: x.nom, idee: x.idee || "", ...(x.erreur ? { erreur: true } : {}) })) }; }, id);
    fs.writeFileSync(path.join(RACINE, id, 'modele.json'), JSON.stringify(fiche, null, 1) + '\n');
    console.log(id, Object.keys(r).length, 'entrées', (JSON.stringify(r).length / 1024).toFixed(0) + ' Ko');
  }
  if (erreurs.length) console.log('ERREURS', erreurs.slice(0, 5));
  await b.close(); serveur.close();
})().catch(e => { console.error(e); process.exit(1); });
