// Les vraies images des modèles du catalogue (editeur/vignettes/<id>.webp, annoncées dans editeur/modeles-vignettes.js) : chaque modèle est posé
// dans l'éditeur, sur la version « vierge » d'un aperçu sans photos (ses images sont donc les dessins d'images-exemple.js), et photographié.
//   une section                    son image entière          un menu en ligne     serré autour de ses liens, trois liens courts, l'effet au survol montré
//   une fenêtre surgissante        entière, avec un peu d'air (sa croix peut dépasser) ; un bandeau : comme au téléphone, à sa place au bord d'une page en traits clairs
//   une page entière          ses sections l'une sous l'autre (--famille "Pages entières" ; --tel, avec --dossier : comme au téléphone, pour relire)
//   un menu ☰                      son volet ouvert            épinglé à l'écran     l'écran (ou le bas du téléphone), devant une page en traits clairs
// Un modèle peut en décider autrement : vig: { clip: [x, y, w, h] (dans l'écran), l: largeur de l'image, sur: 2 (le lien survolé), attend: ms, temps: ms (l'effet arrêté en
// plein mouvement), n: 4 (combien de liens), tel: 1, vit: 1 (sa démonstration joue) }.
// Usage : node outils/modeles/vignettes.js [id…] [--famille "Menus et repères"] [--groupe "Animés au survol"] [--tout] [--manquantes]
//         [--dossier /tmp/x] (ailleurs que dans le dépôt, sans toucher à la liste) [--planche /tmp/x.png] (toutes sur une planche, pour relire)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), cp = require('child_process'), crypto = require('crypto');
const { sert, DEPOT } = require('./fabrique.js');
const args = process.argv.slice(2), prend = n => { const i = args.indexOf(n); if (i < 0) return null; return args.splice(i, 2)[1]; }, drapeau = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
const FAM = prend('--famille'), GR = prend('--groupe'), DOS = prend('--dossier'), PLANCHE = prend('--planche'), NP = +(prend('--pages') || 6), TOUT = drapeau('--tout'), MANQUE = drapeau('--manquantes'), TEL = !!DOS && drapeau('--tel'), TMP = '/tmp/modeles-vig-' + process.pid;
const SORTIE = DOS || path.join(DEPOT, 'editeur/vignettes'), LISTE = path.join(DEPOT, 'editeur/modeles-vignettes.js');
const PLAN = (() => {      // un plan dessiné, à la place de celui d'OpenStreetMap qu'on ne va pas chercher
  const rue = (d, l) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${l}" stroke-linejoin="round"/>`;
  return `<!doctype html><style>html,body{margin:0;height:100%;background:#e9e3d6}svg{display:block;width:100%;height:100%}</style><svg viewBox="0 0 700 520" preserveAspectRatio="xMidYMid slice"><path d="M-10 330C120 300 190 420 330 400S560 300 720 340V430C560 390 480 480 330 490S110 410-10 420Z" fill="#a9cbe8"/><path d="M420 40L610 20L640 150L450 190Z" fill="#bcd9a5"/><path d="M60 60L180 40L200 130L80 160Z" fill="#bcd9a5"/>${rue("M-10 220L720 130", 20)}${rue("M250-10L330 540", 20)}${rue("M-10 90L720 250", 11)}${rue("M90-10L150 540", 11)}${rue("M420-10L400 540", 9)}${rue("M560-10L600 540", 13)}${rue("M-10 290L720 300", 9)}${rue("M180-10L-10 190", 7)}${rue("M720 20L330 200", 7)}</svg>`;
})();
const TETE = `/* Origami Atelier : les vraies images des modèles (dossier vignettes/). Fichier écrit par node outils/modeles/vignettes.js : ne pas le changer à la main. */\n"use strict";\nObject.assign(VIGNETTES, {\n`;
const lit = () => { const r = {}; for (const m of fs.readFileSync(LISTE, 'utf8').matchAll(/^  "([^"]+)": \[(\d+), (\d+), "(\w+)"\]/gm)) r[m[1]] = [+m[2], +m[3], m[4]]; return r; };
(async () => {
  cp.execSync(`rm -rf ${TMP} && mkdir -p ${TMP}/png ${SORTIE} && echo '{"pages": {}}' > ${TMP}/vide.json`);
  cp.execSync(`python3 -c "import mep; mep.FICHIER='${TMP}/vide.json'; import build; build.build_apercu('${TMP}/apercu')"`, { cwd: DEPOT, stdio: ['ignore', 'ignore', 'inherit'] });
  const serveur = await sert(TMP), port = serveur.address().port, b = await chromium.launch();
  const ouvre = async h => {
    const p = await b.newPage({ viewport: { width: 1960, height: h || 846 } }); p.erreurs = []; await p.addInitScript(() => { window.MODELES_NEUTRES = true; });      // « Nom du site », et non celui du site d'essai
    p.on('pageerror', e => p.erreurs.push(e.message)); p.on('dialog', d => d.accept());
    await p.route(u => !/^(127\.0\.0\.1|localhost)$/.test(u.hostname) && /^https?:/.test(u.protocol), r => /openstreetmap/.test(r.request().url()) ? r.fulfill({ contentType: 'text/html', body: PLAN }) : r.abort());
    await p.goto(`http://127.0.0.1:${port}/apercu/editeur/?version=vierge`);
    await p.waitForFunction(() => typeof doc !== 'undefined' && doc && doc.querySelector('#mep-css') && doc.readyState === 'complete' && typeof Polices !== 'undefined' && Polices.catalogue(), null, { timeout: 40000 });
    await p.evaluate(TEL => {
      site.photos = []; site.fabrique = Object.assign({}, site.fabrique, { mail: 'bonjour@exemple.ch' }); window.dit = () => {}; window.VIG = { tel: TEL };
      const st = document.createElement('style'); st.textContent = '#calque,#bulle,.dit,#dit,#mot,#regles,#guides,#ascenseur,#fen-barre{display:none!important}'; document.head.appendChild(st);
      zoomVoulu = 1; taille();
      const courts = ['Accueil', 'Spectacles', 'Agenda', 'Contact', 'Presse']; VIG.n = 3;
      window.liensModele = () => courts.slice(0, VIG.n).map(l => ({ l, href: '#' })); window.menuDuSite = () => courts.slice(0, 5).map(l => ({ l, href: '#' }));
      VIG.decor = (tel, haut) => {      // une page en traits clairs, derrière ce qui s'épingle à l'écran ; haut : en haut du téléphone
        const d = doc.createElement('div'); d.id = 'vig-decor'; d.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;color:var(--mep-c2,#fff)';
        const r = (x, y, w, h, o) => `<i style="position:absolute;left:${x};top:${y}px;width:${w};height:${h}px;background:currentColor;opacity:${o || .13}"></i>`;
        const H = haut ? 540 : win.innerHeight; d.innerHTML = tel ? r('24px', H - 400, '62%', 26, .3) + r('24px', H - 358, '40%', 26, .3) + r('24px', H - 308, 'calc(100% - 48px)', 130) + r('24px', H - 160, '86%', 8) + r('24px', H - 142, '78%', 8) + r('24px', H - 124, '52%', 8)
          : r('30%', 170, '38%', 44, .3) + r('30%', 232, '26%', 44, .3) + r('30%', 312, '34%', 12) + r('30%', 338, '31%', 12) + r('30%', 364, '22%', 12) + r('30%', 430, '14%', 46, .3) + r('30%', 540, '18%', 200) + r('50%', 540, '18%', 200) + r('70%', 540, '18%', 200);
        doc.body.appendChild(d); return d;
      };
      const sc = doc.createElement('style'); sc.textContent = 'html.mep-edit mep-a[data-type="boite"]{outline:none!important}html.mep-edit mep-s,html.mep-edit #mep-page{outline:none!important}html.mep-edit mep-s:empty::before,html.mep-edit #mep-page:empty::before{display:none!important}'; doc.head.appendChild(sc);
      NOUVEAUX.section(); choisit(null);      // un objet seul se pose dans cette section, sans en créer une
    }, TEL);
    await p.waitForTimeout(500); return p;
  };
  const HP = FAM === 'Pages entières' || args.some(a => /^page-/.test(a)) ? 2300 : 0, p0 = await ouvre(HP), deja = lit();
  let ids = await p0.evaluate(({ args, FAM, GR, TOUT }) => {
    const sec = Object.keys(SECTIONS_FAITES).map(k => 'sec:' + k).concat(Object.keys(FENS_FAITES).map(k => 'fen:' + k)), tous = Object.keys(MODELES).concat(sec);
    if (args.length) return args.filter(a => tous.includes(a) || (console.warn('inconnu', a), false));
    return tous.filter(k => { const m = MODELES[k], f = m ? m.famille : /^sec:(entete|pied)$/.test(k) ? 'En-têtes et pieds de page' : /^sec:/.test(k) ? 'Sections' : 'Fenêtres surgissantes', g = GROUPES_CASES[m ? 'mod:' + k : k] || ''; return TOUT ? /^(Sections|Menus et repères|Fenêtres surgissantes|En-têtes et pieds de page|Cartes et listes|Galeries et images|Agendas?|Pages entières)$/.test(f) : (FAM || GR) && (!FAM || f === FAM) && (!GR || g === GR); });
  }, { args, FAM, GR, TOUT });
  if (MANQUE) ids = ids.filter(k => !deja[k]);
  if (!ids.length) { console.log('aucun modèle'); process.exit(1); }
  const pages = [p0]; while (pages.length < Math.min(NP, Math.ceil(ids.length / 3))) pages.push(null);
  const file = ids.slice(), faits = {}, vus = {}, soucis = [];
  await Promise.all(pages.map(async (p, i) => {
    p = p || await ouvre(HP); const fr = () => p.frames().find(f => f !== p.mainFrame());
    while (file.length) {
      const id = file.shift(), cle = id.replace(/:/g, '_');
      try {
        if (/^page-/.test(id)) {       // une page entière : chaque section, puis toutes ensemble
          const n = await p.evaluate(async ([id, dv]) => {
            const attend = ms => new Promise(f => setTimeout(f, ms)), P0 = window.VIG.P0 = window.VIG.P0 || JSON.stringify(P); P = JSON.parse(P0); sel = null; sels = []; if (appareil !== dv) { appareil = dv; taille(); await attend(500); } rendu();
            const l = PagesModeles.pose(MODELES[id].fait()); choisit(null); await attend(60); for (let i = 0; i < 80 && hautAttend; i++) await attend(50);
            await doc.fonts.ready; doc.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); await Promise.all([...doc.images].filter(i => !i.complete).map(i => new Promise(f => { i.onload = i.onerror = f; setTimeout(f, 2500); })));
            doc.documentElement.classList.add('mep-passe'); await attend(250); l.forEach((s, i) => trouve(s).setAttribute('data-vig', 'p' + i)); return l.length;
          }, [id, TEL ? 'm' : 'd']), vues = [];
          for (let i = 0; i < n; i++) { const f = `${TMP}/png/${cle}-${i}.png`; await fr().locator(`[data-vig=p${i}]`).screenshot({ path: f, timeout: 9000, animations: 'disabled' }); vues.push(f); }
          await p.evaluate(() => { doc.documentElement.classList.remove('mep-passe'); P = JSON.parse(VIG.P0); sel = null; sels = []; rendu(); }); faits[id] = vues; vus[id] = 1; continue;
        }
        const r = await p.evaluate(async id => {
          const k = MODELES[id] ? 'mod:' + id : id, M = MODELES[id], v = (M && M.vig) || {}, attend = ms => new Promise(f => setTimeout(f, ms));
          apercuFin(); doc.querySelectorAll('#vig-decor,mep-o').forEach(e => e.remove()); let veut = v.tel || VIG.tel ? 'm' : 'd', f = null;
          VIG.n = 3; if (M && M.famille === 'Menus et repères') { f = M.fait(); if (f.vue === 'm') veut = 'm'; VIG.n = f.vue === 'm' || f.commun || (f.gd && f.gd.fixe) ? 5 : (f.data.burger === 'toujours' || f.data.pr) ? 4 : 3; }
          if (v.n) VIG.n = v.n; if (appareil !== veut) { appareil = veut; taille(); await attend(500); rendu(); }
          const bande = () => { const x = fenId && P.sec.find(z => z.id === fenId), r = x && trouve(cleSection(x)).getBoundingClientRect(); return !!r && r.width >= doc.documentElement.clientWidth - 2 && r.height < 200; };
          apercuDebut(k); if (bande() && veut === 'd' && !v.clip) { apercuFin(); veut = 'm'; appareil = 'm'; taille(); await attend(500); rendu(); apercuDebut(k); }      // un bandeau large comme l'écran ne se lirait pas
          if (!v.vit) clearTimeout(apercuDemo); const st = doc.getElementById('mep-apercu-css'); if (st) st.textContent = '';
          if (!apercuEnCours) return { rate: 'rien posé' };
          const ids0 = JSON.parse(apercuEnCours.avant.P), vus = new Set(ids0.aj.map(a => a.id)), secs = new Set(ids0.sec.map(x => x.id)), ns = P.sec.find(x => !secs.has(x.id)), na = P.aj.filter(a => !vus.has(a.id)), s = ns ? cleSection(ns) : na.length ? cleAjout(na[0]) : null;
          const e = s && trouve(s); if (!e) return { rate: 'introuvable' };
          await attend(60); for (let i = 0; i < 60 && hautAttend; i++) await attend(50);      // ses polices arrivées, le modèle se replace (Lisible.replace)
          const pol = new Set(); JSON.stringify(na.map(cleAjout).concat(P.sec.filter(x => !secs.has(x.id)).map(cleSection)).map(k => P.el[k])).replace(/"font":"\\"([^"\\]+)\\"/g, (_, n) => pol.add(n));
          for (let i = 0; i < 80 && [...pol].some(n => ![...doc.fonts].some(f => f.family.replace(/["']/g, '') === n && f.status === 'loaded')); i++) { [...pol].forEach(n => doc.fonts.load(`20px "${n}"`).catch(() => {})); await attend(50); }      // fonts.ready dit oui tant que la feuille d'une police n'est pas arrivée
          await doc.fonts.ready; await Promise.all([...doc.images].filter(i => !i.complete).map(i => new Promise(f => { i.onload = i.onerror = f; setTimeout(f, 2500); })));
          doc.documentElement.classList.add('mep-passe'); await attend(v.attend || 120);
          const cadre_ = () => { const q = frame.getBoundingClientRect(); return [q.left, q.top]; }, [X, Y] = cadre_(), W = doc.documentElement.clientWidth, H = win.innerHeight, a = ns ? null : na[0], it = P.el[s], g = it && it[appareil] || {};
          const ecran = (x, y, w, h) => ({ x: X + x, y: Y + y, w, h });
          if (v.clip) { if (FIXES[g.fixe]) VIG.decor(veut === 'm'); return ecran(...v.clip); }
          if (fenId) {
            const q = e.getBoundingClientRect(); if (veut === 'm' && !VIG.tel && q.width >= W - 2 && q.height < 260) { const haut = q.top < H / 2; VIG.decor(true, haut); return ecran(0, haut ? 0 : H - 270, W, 270); }
            const c = e.querySelector('.mepf-x'), r = c && c.getBoundingClientRect(), y0 = Math.max(0, Math.min(q.top - 26, r ? r.top - 10 : 1e9)), y1 = Math.min(H, q.bottom + 26); let x0 = Math.max(0, q.left - 26), x1 = Math.min(W - 2, Math.max(q.right, r ? r.right - 12 : 0) + 26);
            const air = (y1 - y0) / .9 - (x1 - x0) + 1; if (air > 0) { if (q.left < 4) x1 += air; else if (q.right > W - 4) x0 -= air; else { x0 -= air / 2; x1 += air / 2; } }      // une fenêtre debout se montre entière, à sa place dans l'écran
            x0 = Math.max(0, x0); return ecran(x0, y0, Math.min(W - 2, x1) - x0, y1 - y0);
          }
          if (ns) { e.scrollIntoView({ block: 'start', behavior: 'instant' }); await attend(120); const q = e.getBoundingClientRect(); return { el: 1, w: q.width, h: q.height, vu: Math.min(1, (H - Math.max(0, q.top)) / q.height) }; }
          if (a.type === 'menu') {
            if (!FIXES[g.fixe] && !a.data.pr && !a.data.sd && (a.data.eg || a.data.al === 'e' || it.c.bg && !a.data.icp || a.data.items.some(x => x.dr))) { g.w = Math.min(g.w, a.data.items.filter(x => x.bt).length > 1 ? 620 : 520); rendu(); await attend(60); }      // un menu étalé sur toute sa largeur : resserré, pour qu'on lise ses mots
            const n = e.querySelector('.mepw-menu'), b = n.querySelector('.mepw-burger'), ouvert = b && b.getClientRects().length;
            if (ouvert) { VIG.decor(veut === 'm'); n.__mwVolet(true); await attend(1500); doc.querySelectorAll('mep-o .x').forEach(x => x.style.outline = 'none'); return veut === 'm' ? ecran(0, H - 340, W, 340) : ecran(0, 0, 1280, 800); }
            if (it.c && it.c.bg && a.data.icp === 'seul' && !FIXES[g.fixe]) { const q = [...n.querySelectorAll('.mepw-liens>li>a')].map(l => l.getBoundingClientRect()); g.w = Math.round(q[q.length - 1].right - q[0].left + 2 * (g.pad || 0) + 24); rendu(); await attend(60); }
            const lis = [...trouve(s).querySelectorAll('.mepw-liens>li>a')], x = lis[v.sur != null ? v.sur : Math.min(1, lis.length - 1)];
            if (a.data.sd) { const p_ = n.querySelector('.mepw-parent'); p_.classList.add('mepw-ouvert'); n.__mwPlace && n.__mwPlace(); await attend(500); const r1 = p_.querySelector('.mepw-sous').getBoundingClientRect(), r0 = n.getBoundingClientRect(); return ecran(Math.min(r0.left, r1.left) - 24, r0.top - 20, Math.max(r0.right, r1.right) - Math.min(r0.left, r1.left) + 48 > 860 ? 860 : Math.max(r1.width + 48, 560), r1.bottom - r0.top + 44); }
            if (MN_EFFETS[a.data.ef] || a.data.pr || a.data.icp === 'seul') { x.classList.add('mepw-sur'); if (v.temps) { await attend(40); x.getAnimations({ subtree: true }).forEach(z => { z.pause(); z.currentTime = v.temps; }); await attend(60); } else await attend(a.data.pr ? 900 : 620); } else if (a.data.fs || a.data.cs) { x.classList.add('mepw-ici'); await attend(350); }
            if (FIXES[g.fixe]) { VIG.decor(veut === 'm'); const q = e.getBoundingClientRect(); if (veut === 'm') return ecran(0, H - 260, W, 260); const h_ = Math.max(440, Math.min(H, q.height + 60)), w_ = Math.round(h_ * 1.5); return g.th ? ecran(0, 0, 1060, H) : ecran(q.left < W / 2 ? 0 : W - w_, Math.max(0, Math.min(H - h_, q.top + q.height / 2 - h_ / 2)), w_, h_); }
            if (a.data.pr) { const q = e.getBoundingClientRect(); return ecran(q.left - 14, q.top - 14, q.width + 28, q.height + 28); }
            const qs = lis.map(l => l.getBoundingClientRect()).concat([...n.querySelectorAll('.mepw-sur>.mepw-x')].map(l => l.getBoundingClientRect())); let fond = e.getBoundingClientRect(); const peint_ = !!(it.c && it.c.bg);
            const x0 = Math.min(...qs.map(q => q.left), peint_ ? fond.left : 1e9), x1 = Math.max(...qs.map(q => q.right), peint_ ? fond.right : 0), y0 = Math.min(...qs.map(q => q.top), peint_ ? fond.top : 1e9), y1 = Math.max(...qs.map(q => q.bottom), peint_ ? fond.bottom : 0);
            let px_ = 26, w = x1 - x0 + 2 * px_, h = Math.max(54, y1 - y0 + 24); return ecran(x0 - px_, (y0 + y1) / 2 - h / 2, w, h);
          }
          if (a.type === 'reperes') { if (a.data.sorte !== 'barre') for (let i = 0; i < 4; i++) {} VIG.decor(false); const q = e.getBoundingClientRect(), i = e.querySelector('.mepw-rep-b'); if (i) { i.style.width = '62%'; i.style.transform = 'none'; const bas = q.top > H / 2; return ecran(0, bas ? H - 240 : 0, 720, 240); }
            const u = e.querySelector('ul'), t = a.data.sorte; u.innerHTML = ['Ouverture', 'Le spectacle', "L'équipe", 'Les dates', 'Contact'].map((n_, k_) => `<li><a class="${k_ === 1 ? 'on' : ''}" href="#"><b>${t === 'numeros' ? '0' + (k_ + 1) : ''}</b><span>${n_}</span></a></li>`).join(''); await attend(400); const q2 = e.getBoundingClientRect(); return ecran(q2.left < W / 2 ? 0 : W - 560, Math.max(0, q2.top + q2.height / 2 - 187), 560, 374); }
          if (e.getBoundingClientRect().height > H - 60) { e.scrollIntoView({ block: 'start', behavior: 'instant' }); win.scrollBy({ top: -20, behavior: 'instant' }); await attend(150); }
          else if (e.getBoundingClientRect().bottom > H - 20) { e.scrollIntoView({ block: 'center', behavior: 'instant' }); await attend(150); }
          const q = e.getBoundingClientRect(), haut = Math.max(0, q.top - 20), bas = Math.min(H, q.bottom + 20), marge = a.type === 'bouton' ? Math.max(20, ((bas - haut) * 1.3 - q.width) / 2) : a.type === 'boite' && !VIG.tel ? Math.max(20, ((bas - haut) / .9 - q.width) / 2 + 1) : 20; return Object.assign(ecran(q.left - marge, haut, q.width + 2 * marge, bas - haut), { entier: a.type === 'boite' });      // un bouton haut ou rond, une carte debout gardent de l'air sur leurs côtés
        }, id);
        if (r.rate) { soucis.push(id + ' : ' + r.rate); continue; }
        const png = `${TMP}/png/${cle}.png`;
        if (r.el) { const s = await p.evaluate(() => { const ids0 = JSON.parse(apercuEnCours.avant.P), secs = new Set(ids0.sec.map(x => x.id)); const e = trouve(cleSection(P.sec.find(x => !secs.has(x.id)))); e.setAttribute('data-vig', '1'); return 1; }); await fr().locator('[data-vig]').first().screenshot({ path: png, timeout: 9000, animations: 'disabled' }); }
        else await p.screenshot({ path: png, clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.w, height: r.h } });
        faits[id] = png; vus[id] = r.entier ? 9 : r.vu || 1;      // une section plus haute que l'écran : le bas de sa photo serait vide
        await p.evaluate(() => { doc.documentElement.classList.remove('mep-passe'); apercuFin(); doc.querySelectorAll('#vig-decor,mep-o').forEach(e => e.remove()); });
      } catch (e) { soucis.push(id + ' : ' + e.message.slice(0, 200)); await p.evaluate(() => { try { apercuFin(); } catch (x) {} }).catch(() => {}); }
    }
    if (p.erreurs.length) soucis.push('page ' + i + ' : ' + [...new Set(p.erreurs)].slice(0, 4).join(' | '));
  }));
  await b.close(); serveur.close(); process.on('exit', () => fs.rmSync(TMP, { recursive: true, force: true }));
  const ok = ids.filter(k => faits[k]);
  const r = JSON.parse(cp.execFileSync('python3', ['-c', `
import json,sys
from PIL import Image
out={}
for k,f,d,vu in json.load(sys.stdin):
    if isinstance(f,list):
        l=[Image.open(x).convert('RGB') for x in f]; L=min(480,l[0].width); l=[x.resize((L,max(1,round(x.height*L/x.width))),Image.LANCZOS) for x in l]; i=Image.new('RGB',(L,sum(x.height for x in l))); y=0
        for x in l: i.paste(x,(0,y)); y+=x.height
        i.save(d,quality=70,method=6); out[k]=list(i.size); continue
    i=Image.open(f).convert('RGB'); w,h=i.size
    if vu<1: i=i.crop((0,0,w,int(h*vu))); w,h=i.size
    if vu==9 and h>w*.9:      # une carte debout se montre entière, avec de l'air sur ses côtés
        W=round(h/.9); n=Image.new('RGB',(W,h),i.getpixel((2,2))); n.paste(i,((W-w)//2,0)); i=n; w=W
    if h>w*.9: i=i.crop((0,0,w,round(w*.9))); w,h=i.size
    l=min(480,w); i=i.resize((l,max(1,round(h*l/w))),Image.LANCZOS); i.save(d,quality=76,method=6); out[k]=list(i.size)
print(json.dumps(out))`], { input: JSON.stringify(ok.map(k => [k, faits[k], path.join(SORTIE, k.replace(/:/g, '_') + '.webp'), vus[k]])), maxBuffer: 1e8 }).toString());
  if (!DOS) {
    for (const k of ok) deja[k] = [...r[k], crypto.createHash('sha1').update(fs.readFileSync(path.join(SORTIE, k.replace(/:/g, '_') + '.webp'))).digest('hex').slice(0, 6)];
    for (const k in deja) if (!fs.existsSync(path.join(SORTIE, k.replace(/:/g, '_') + '.webp'))) delete deja[k];
    fs.writeFileSync(LISTE, TETE + Object.keys(deja).sort().map(k => `  "${k}": [${deja[k][0]}, ${deja[k][1]}, "${deja[k][2]}"],\n`).join('') + '});\n');
  }
  const poids = ok.reduce((s, k) => s + fs.statSync(path.join(SORTIE, k.replace(/:/g, '_') + '.webp')).size, 0);
  console.log(`${ok.length} images sur ${ids.length}, ${Math.round(poids / 1024)} Ko`); soucis.forEach(s => console.log('souci', s));
  if (PLANCHE) cp.execFileSync('python3', ['-c', `
import json,sys
from PIL import Image,ImageDraw
l=json.load(sys.stdin); C=${+(process.env.COLS || 4)}; W=480; y=[8]*C; pos=[]
ims=[(k,Image.open(f)) for k,f in l]
for k,i in ims:
    c=min(range(C),key=lambda j:y[j]); pos.append((c*(W+12)+8,y[c])); y[c]+=i.height+30
S=Image.new('RGB',(C*(W+12)+8,max(y)+8),'#3a3846'); d=ImageDraw.Draw(S)
for (k,i),(x,t) in zip(ims,pos): S.paste(i,(x,t+16)); d.text((x,t+2),k,fill='#fff')
S.save('${PLANCHE}'); print('planche',S.size)`], { input: JSON.stringify(ok.map(k => [k, path.join(SORTIE, k.replace(/:/g, '_') + '.webp')])), stdio: ['pipe', 'inherit', 'inherit'] });
})().catch(e => { console.error(e); process.exit(1); });
