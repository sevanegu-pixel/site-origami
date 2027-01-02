/* Origami Atelier : la place suit les objets dont la hauteur change toute seule (ELEMENTS.<type>.suit, ou une fonction de ses données ; un agenda, par exemple). Les dates
   passent, d'autres arrivent, le visiteur trie ou demande la suite, un téléphone est plus étroit : la section qui tient l'agenda s'allonge ou
   raccourcit avec lui, ce qui est dessous descend ou remonte, une forme ou une boîte posée autour de lui s'étire.
   - Dans l'éditeur (hauteursAJour, à la fin de rendu()), la hauteur vue est notée dans la place de l'objet, une par appareil : ha. Quand elle
     change, les places alentour changent d'autant, pour de bon. hs : la hauteur qu'a la section quand c'est lui qui la décide ; hf : celle
     qu'elle garde au moins, pour ce qui est posé à côté de lui (une photo, un texte dans une autre colonne).
   - Chez le visiteur, la page sait pour quelle hauteur elle est faite (--mw-ha) : vivant.js (suitHauteur) écrit la différence dans la section
     (--mw-hd-<id>), et les règles écrites ici par cssHauteurs, que compile() appelle, font suivre le reste. Sans script, rien ne bouge.
   Réglage data.suit === false : la section garde la hauteur qu'on lui donne. data.suit === true : la même chose pour un élément qui prend la hauteur de son contenu
   sans que ce soit d'office (un accordéon, une mosaïque, des blocs…) ; les modèles de sections s'en servent, et la case est dans « Place et taille ». */
"use strict";
const HAUT_ECRANS = [["d", "vaste"], ["t", "tab"], ["m", "petit"]];      // l'appareil, et les règles de compile() où il s'écrit
const hauteurVive = a => { const E = a && ELEMENTS[a.type], d = (a && a.data) || {}; return !!E && d.suit !== false && !a.libre && !!((typeof E.suit === "function" ? E.suit(d) : E.suit) || (d.suit === true && hautAuto(a))); };
const hautCharge = e => ![...e.querySelectorAll("img")].some(i => !i.complete && i.getClientRects().length && i.offsetHeight < 30);      // tant qu'une photo sans hauteur à elle arrive, celle de l'objet ne veut rien dire
const hautChoix = a => { const E = a && ELEMENTS[a.type], d = (a && a.data) || {}; return !!E && !a.libre && !!a.dans && estSection(a.dans) && hautAuto(a) && !(typeof E.suit === "function" ? E.suit(d) : E.suit); };      // la case se propose : rien ne la suit d'office
const hautPlace = (el, s, q) => { const it = el[s] || {}; return (q === "t" ? it.t || it.d : it[q]) || null; };
const hautTenu = g => !g || g.hide || !!FIXES[g.fixe] || g.pied || (g.accy && g.accy !== "h");      // accroché au milieu ou au bas de sa section, il la suit déjà ; épinglé à l'écran, il n'en dépend pas
/* Ce qui suit l'objet a sur l'appareil q, de proche en proche jusqu'à sa section : [[repère, "bas" (il descend) ou "haut" (il s'étire), sa place, niveau]] */
function hautSuites(el, aj, a, q) {
  const r = []; let s = cleAjout(a), g = hautPlace(el, s, q), H = g && +g.ha;
  for (let tour = 0; tour < 12 && !hautTenu(g) && H > 0; tour++) {
    const moi = aj.find(x => cleAjout(x) === s), hote = moi && !moi.libre && moi.dans; if (!hote || !(estSection(hote) || estAjout(hote))) break;
    const G = hautPlace(el, hote, q), W = estSection(hote) ? (q === "m" ? 390 : 1280) : (G && +G.w) || 600, bord = p => etire(p) ? [0, W] : [(p.acc === "c" ? W / 2 : p.acc === "d" ? W : 0) + (+p.x || 0), (+p.w || 0)];
    const y = +g.y || 0, [x0, w0] = bord(g);
    aj.forEach(b => {
      if (b === moi || b.dans !== hote || b.libre) return;
      const k = cleAjout(b), p = hautPlace(el, k, q); if (hautTenu(p)) return;
      const py = +p.y || 0, ph = +p.h || 0, [x1, w1] = bord(p), couvre = Math.min(x0 + w0, x1 + w1) - Math.max(x0, x1);
      if (py >= y + H - 8) { if (couvre > 0) r.push([k, "bas", p, tour]); } else if (ph && !p.hp && py <= y + 8 && py + ph >= y + H - 8 && couvre >= w0 / 2) r.push([k, "haut", p, tour]);
    });
    if (!G || G.h == null || G.hv != null) break;      // une section haute comme l'écran le reste
    r.push([hote, "haut", G, tour]); if (estSection(hote)) break;
    s = hote; g = G; H = +G.h;
  }
  return r;
}
/* Pour compile() : ce qui suit, écrit en CSS. sur : ses règles par écran ; garde : ne traduire que ces objets-là. */
function cssHauteurs(el, aj, sur, garde) {
  const L = aj.filter(a => hauteurVive(a) && (!garde || garde(cleAjout(a)))); if (!L.length) return;
  HAUT_ECRANS.forEach(([q, ou]) => {
    const bas = {}, haut = {}, mets = (o, k, v) => (o[k] = o[k] || []).push(v);
    L.forEach(a => {
      const s = cleAjout(a), g = hautPlace(el, s, q), suite = hautSuites(el, aj, a, q); if (!suite.length) return;
      sur[ou] += `${s}{--mw-ha:${+g.ha}}`;
      suite.forEach(([k, quoi, p, tour]) => mets(quoi === "bas" ? bas : haut, k, { v: `var(--mw-hd-${a.id},0px)`, p, h: tour || k !== a.dans ? +p.h : +g.hs || +p.h, f: tour || k !== a.dans ? 20 : Math.max(40, +g.hf || (+g.y || 0) + 60) }));
    });
    for (const k in bas) sur[ou] += `${k}{margin-top:calc(${+bas[k][0].p.mt || 0}px + ${bas[k].map(x => x.v).join(" + ")})${I}}`;
    for (const k in haut) { const l = haut[k], de = l.map(x => x.v).join(" + "); sur[ou] += `${k}{height:max(${Math.max(...l.map(x => x.f))}px,${[...new Set(l.map(x => x.h))].map(h => `calc(${h}px + ${de})`).join(",")})${I}}`; }
  });
}

/* ---------- dans l'éditeur ---------- */
let hautEnCours = false, hautAttend = 0, hautCalme = null, hautVeille = null, hautVus = [];
function hauteursAJour() {            // à la fin de rendu() : la hauteur vue de chaque agenda, et ce qu'elle déplace
  if (!doc || !win || jadis || enTexte || hautEnCours || hautAttend || !doc.documentElement.classList.contains("mep-edit")) return;
  const q = appareil, L = P.aj.filter(hauteurVive); hautGuette(L); if (!L.length) return;
  const avant = JSON.stringify(P), calme = avant === dernier; let change = false;
  L.forEach(a => {
    const s = cleAjout(a), it = P.el[s], g = it && it[q], e = !hautTenu(g) && trouve(s); if (!e) return;
    e.querySelectorAll(".mepw").forEach(r => { if (r.__mwNet) r.__mwNet(); }); if (e.__mwHaut) e.__mwHaut();      // de retour de « Naviguer » : rien n'est plus trié, la différence du visiteur s'en va
    const H = e.offsetHeight; if (!H || !hautCharge(e)) return;
    const hote = P.el[a.dans] && estSection(a.dans) ? hautPlace(P.el, a.dans, q) : null, neuf = !(g.ha > 0), D = neuf ? 0 : H - g.ha, y = +g.y || 0;
    if (neuf) g.ha = H;
    const suite = hautSuites(P.el, P.aj, a, q), bouge = new Set(suite.filter(x => !x[3] && x[1] === "bas").map(x => x[0])), dedans = hote && hote.h != null && hote.hv == null;
    if (dedans) {                     // où finissent l'agenda et ce qui le suit (Bs), et le reste (Bf) : la marge sous le plus bas des deux se garde
      const bas = k => { const p = hautPlace(P.el, k, q), n = trouve(k); return (+p.y || 0) + (n ? n.offsetHeight : +p.h || 0); };
      let Bs = y + g.ha, Bf = 0;
      P.aj.forEach(b => { const k = cleAjout(b); if (b === a || b.dans !== a.dans || b.libre || /^(forme|ligne|separateur)$/.test(b.type) || hautTenu(hautPlace(P.el, k, q))) return; if (bouge.has(k)) Bs = Math.max(Bs, bas(k)); else if (bas(k) > y + 60) Bf = Math.max(Bf, Math.min(bas(k), hote.h)); });
      const M = Math.max(0, hote.h - Math.max(Bf, Bs)), h = neuf ? (Bs > hote.h ? Bs + 40 : hote.h) : D ? M + Math.max(Bf, Bs + D, y + 60) : hote.h;
      const hs = M + Bs + D, hf = Bf ? M + Bf : 0; if (h !== hote.h) { hote.h = Math.max(40, Math.round(h)); change = true; }
      [["hs", Math.abs(hs - hote.h) > 1 && hs < hote.h ? Math.round(hs) : 0], ["hf", Math.round(hf)]].forEach(([k, v]) => { if ((+g[k] || 0) !== v && Math.abs((+g[k] || 0) - v) > 1) { if (v) g[k] = v; else delete g[k]; change = true; } });
    }
    if (D) suite.forEach(([k, quoi, p]) => { if (k === a.dans && dedans) return; if (quoi === "bas") p.y = Math.round((+p.y || 0) + D); else p.h = Math.max(20, Math.round(p.h + D)); });
    if (D || neuf) { g.ha = H; change = true; }
  });
  if (!change) return;
  hautEnCours = true; try { rendu(); } finally { hautEnCours = false; }
  if (!calme) return;                 // un geste est en cours : tout cela en fait partie, « Annuler » reviendra d'un coup
  const k = cle(), propre = !sales.has(k) && !sales.has(clePartout()); dernier = JSON.stringify(P);      // sinon, personne n'a rien fait : rien à annuler, rien à enregistrer
  hautCalme = propre || (hautCalme && hautCalme.j === avant) ? { k, b: base[k] || null, c: base[clePartout()] || null, j: dernier } : null;
}
/* Rien n'a changé dans la page depuis l'enregistrement, que la hauteur de ses agendas (des dates ont passé) : il n'y a rien à ranger (range(), editeur.js). */
const hauteursSeules = () => { const c = hautCalme, k = cle(); return !!c && c.k === k && !sales.has(k) && !sales.has(clePartout()) && c.b === (base[k] || null) && c.c === (base[clePartout()] || null) && c.j === JSON.stringify(P); };
function hautGuette(L) {              // une police ou une image arrive après coup : la hauteur se relit
  const es = L.map(a => trouve(cleAjout(a))).filter(Boolean); if (!win.ResizeObserver || (es.length === hautVus.length && es.every((e, i) => e === hautVus[i]))) return;
  if (hautVeille) hautVeille.disconnect();
  let minute = 0; hautVeille = new win.ResizeObserver(() => { clearTimeout(minute); minute = setTimeout(() => { if (!enTexte && doc && hautVus.some(e => e.isConnected)) hauteursAJour(); }, 60); });
  hautVus = es; es.forEach(e => hautVeille.observe(e));
}
