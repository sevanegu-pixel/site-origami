// Les vues des modèles (modeles/sites/<id>/apercus/) : le site du modèle fabriqué pour de vrai (build.py, avec sa mise-en-page.json),
// photographié page par page à l'ordinateur (1280 px). <page>.webp : le haut de la page (vignette) ; <page>-long.webp : toute la page,
// réduite (ce que montre l'aperçu au survol). Usage : node outils/modeles/apercus.js [modèle…] [--tel] (--tel : des vues au téléphone, pour relire)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { sert, DEPOT, RACINE } = require('./fabrique.js');
const args = process.argv.slice(2), tel = args.includes('--tel'), quels = args.filter(a => !a.startsWith('--'));
(async () => {
  const ids = quels.length ? quels : fs.readdirSync(RACINE).filter(d => fs.existsSync(path.join(RACINE, d, 'mise-en-page.json')));
  const b = await chromium.launch();
  for (const id of ids) {
    const tmp = '/tmp/modeles-ap/' + id + (tel ? '-tel' : ''), fiche = JSON.parse(fs.readFileSync(path.join(RACINE, id, 'modele.json'), 'utf8'));
    cp.execSync(`rm -rf ${tmp} && mkdir -p ${tmp}`);
    cp.execSync(`python3 -c "import mep; mep.FICHIER='${path.join(RACINE, id, 'mise-en-page.json')}'; import build; build.build_apercu('${tmp}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
    const ph = path.join(RACINE, id, 'photos'); if (fs.existsSync(ph)) fs.readdirSync(ph).forEach(f => fs.copyFileSync(path.join(ph, f), path.join(tmp, 'apercu/photos', f)));
    const s = await sert(tmp), port = s.address().port, out = path.join(RACINE, id, tel ? '/tmp/tel-' + id : 'apercus');
    const dest = tel ? '/tmp/apercus-tel/' + id : path.join(RACINE, id, 'apercus'); fs.mkdirSync(dest, { recursive: true });
    const ctx = await b.newContext(tel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 800 } }), p = await ctx.newPage();
    const err = []; p.on('pageerror', e => err.push(e.message));
    await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
    await p.emulateMedia({ reducedMotion: 'reduce' });      // tout à sa place, sans attendre les apparitions
    for (const pg of fiche.pages) {
      await p.goto(`http://127.0.0.1:${port}/apercu/vierge/${pg.f}`, { waitUntil: 'load' });
      await p.evaluate(async () => { await document.fonts.ready; for (const i of document.images) { i.loading = 'eager'; if (!i.complete) await new Promise(r => { i.onload = i.onerror = r; }); } });
      await p.addStyleTag({ content: '.vbar{display:none!important}' }); await p.waitForTimeout(400);
      await p.evaluate(async () => { for (const d of document.querySelectorAll('mep-d')) { d.scrollIntoView({ block: 'center', behavior: 'instant' }); await new Promise(r => setTimeout(r, 350)); } window.scrollTo(0, 0); });      // un décor animé ne se dessine que s'il est à l'écran
      const png = `/tmp/ap-${id}${tel ? '-tel' : ''}.png`, nom = pg.f.replace(/\.html$/, '');
      await p.screenshot({ path: png, fullPage: true });
      const py = tel ? `from PIL import Image\ni=Image.open('${png}').convert('RGB')\ni.save('${dest}/${nom}.png')`
        : `from PIL import Image\ni=Image.open('${png}').convert('RGB')\nh=i.crop((0,0,1280,min(i.height,800))).resize((640,400),Image.LANCZOS)\nh.save('${dest}/${nom}.webp',quality=80)\nl=i.resize((480,round(i.height*480/1280)),Image.LANCZOS)\nl=l.crop((0,0,480,min(l.height,2400)))\nl.save('${dest}/${nom}-long.webp',quality=76)`;
      cp.execFileSync('python3', ['-c', py]);
    }
    if (err.length) console.log(id, 'erreurs', err.slice(0, 3));
    console.log(id, fiche.pages.length, 'vues');
    await ctx.close(); s.close();
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
