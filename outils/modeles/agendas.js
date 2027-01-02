// La hauteur de chaque modèle d'agenda (const HAUTS, dans editeur/modeles-agendas.js) : chacun est posé dans l'éditeur, avec ses dates d'exemple,
// en vue ordinateur puis en vue téléphone. La section naît ainsi à la bonne taille, même sur l'appareil qu'on ne regarde pas.
// Usage : node outils/modeles/agendas.js      (à relancer quand le dessin d'un modèle change de taille)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process');
const { sert, DEPOT } = require('./fabrique.js'), FICHIER = path.join(DEPOT, 'editeur/modeles-agendas.js'), TMP = '/tmp/modeles-agd-' + process.pid;
(async () => {
  cp.execSync(`mkdir -p ${TMP} && echo '{"pages": {}}' > ${TMP}/vide.json`);
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), b = await chromium.launch(), soucis = [], faits = {};
  const ouvre = async dv => {
    const p = await b.newPage({ viewport: { width: 1960, height: 900 } }); p.on('pageerror', e => soucis.push(e.message)); p.on('dialog', d => d.accept());
    await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => r.abort());
    await p.goto(`http://127.0.0.1:${serveur.address().port}/apercu/editeur/?version=vierge`);
    await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.querySelector('#mep-css') && doc.readyState === 'complete' && typeof Polices !== 'undefined' && Polices.catalogue(), null, { timeout: 40000 });
    await p.evaluate(dv => { site.photos = []; window.dit = () => {}; document.querySelector(`#appareil [data-v="${dv}"]`).click(); window.__vide = JSON.stringify(P); }, dv); await p.waitForTimeout(700); return p;
  };
  const p0 = await ouvre('d'), ids = await p0.evaluate(() => Object.keys(MODELES).filter(k => /^agenda-/.test(k)));
  const files = { d: ids.slice(), m: ids.slice() }, suit = async (p, dv) => {
    while (files[dv].length) {
      const id = files[dv].shift(), h = await p.evaluate(async id => {
        const att = ms => new Promise(f => setTimeout(f, ms)); finTexte(); sel = null; sels = []; P = JSON.parse(window.__vide); rendu();
        NOUVEAUX['mod:' + id](); await att(250); const a = P.aj.find(x => x.type === 'agenda'), e = a && trouve(cleAjout(a)); if (!e) return 0;
        await doc.fonts.ready; await att(250); return e.offsetHeight;
      }, id);
      if (h) (faits[id] = faits[id] || {})[dv] = h; else soucis.push(id + ' : rien de posé');
    }
  };
  await Promise.all([suit(p0, 'd'), ouvre('d').then(p => suit(p, 'd')), ouvre('m').then(p => suit(p, 'm')), ouvre('m').then(p => suit(p, 'm'))]);
  await b.close(); serveur.close(); fs.rmSync(TMP, { recursive: true, force: true });
  const l = ids.filter(k => faits[k] && faits[k].d && faits[k].m), txt = l.map(k => `${k.slice(7)}: [${faits[k].d}, ${faits[k].m}]`), lignes = []; while (txt.length) lignes.push('    ' + txt.splice(0, 9).join(', '));
  const s = fs.readFileSync(FICHIER, 'utf8'), n = s.replace(/const HAUTS = \{[^}]*\};/, `const HAUTS = {\n${lignes.join(',\n')} };`); fs.writeFileSync(FICHIER, n);
  console.log(`${l.length} agendas mesurés sur ${ids.length}`); [...new Set(soucis)].forEach(x => console.log('souci', x));
})().catch(e => { console.error(e); process.exit(1); });
