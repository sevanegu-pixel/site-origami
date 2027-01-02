/* Origami Atelier : les boîtes conteneurs.
   Une boîte est un ajout de type « boite » qui en porte d'autres : leur « dans » est son repère (mep-a[data-id="…"]) et leur balise vit dans la
   sienne. Elle les emmène quand elle bouge, tourne, grandit, se cache ou réagit au survol, et elle coupe ce qui dépasse d'elle (à changer dans
   « Boîte »). Son allure se règle comme celle d'une forme : fond, bordure, coins, bords tordus, forme dessinée, effets, survol, animation. Une
   boîte peut en contenir une autre.
     a.data      href, cible (toute la boîte est un lien), nomLien ; tient (ses objets n'en sortent pas à la souris) ; marge (celle d'« Ajuster »)
     la place    celle d'un objet se compte dans sa boîte, comme si elle était droite et à l'échelle 1 : un geste de la souris passe donc par
                 versPlace, qui défait la rotation, l'échelle et l'inclinaison de toutes les boîtes qui le contiennent
     l'accroche  comme dans une section, mais sans la sonde : contre un bord, au milieu, d'un bord à l'autre ; ailleurs, le coin haut gauche
   Changer un objet de boîte vaut pour tous les appareils ; sa place y est reprise un par un (accordeAppareils). */
"use strict";
const DECOR_BOITE = /^(forme|ligne|separateur)$/;      // ce qui se pose derrière ou autour du reste, et ne compte pas dans une pile
let boiteVisee = null;                // la boîte où va entrer ce qu'on glisse : elle s'encadre

/* ---------- qui est dans quoi ---------- */
const estBoite = s => { const a = ajoutDe(s); return !!a && a.type === "boite"; };
const boiteDe = s => { const a = ajoutDe(s); return a && estBoite(a.dans) ? a.dans : null; };      // la boîte qui contient cet objet, ou rien
const enfantsBoite = B => P.aj.filter(a => a.dans === B);
const contenuDe = B => [].concat(...enfantsBoite(B).map(a => [a].concat(contenuDe(cleAjout(a)))));      // avec ce que contiennent les boîtes qu'elle contient
const dansBoite = (s, B) => { for (let b = boiteDe(s); b; b = boiteDe(b)) if (b === B) return true; return false; };
const ajoutRacine = a => { for (let b; a && estAjout(a.dans) && (b = ajoutDe(a.dans));) a = b; return a; };      // l'ajout posé sur la page : lui-même, ou la plus grande des boîtes où il est
const cleHote = a => (ajoutRacine(a) || {}).dans;
const hoteDe = s => { const a = ajoutRacine(ajoutDe(s)); return a ? trouve(geoVu(cleAjout(a)).ancre || a.dans) : null; };      // la section d'un ajout, seul ou dans une boîte
const sansContenu = ss => ss.filter(s => !ss.some(B => B !== s && dansBoite(s, B)));      // une boîte choisie emmène déjà ce qu'elle contient
const nomBoite = B => (P.el[B] || {}).alias || "Boîte";
const nettoieBoites = () => { let n = 0; for (let l; (l = P.aj.filter(a => estAjout(a.dans) && !ajoutDe(a.dans))).length; n += l.length) l.forEach(a => { P.aj.splice(P.aj.indexOf(a), 1); delete P.el[cleAjout(a)]; }); return n; };      // une boîte est partie : ses objets aussi

/* ---------- mesurer dans une boîte qui tourne ---------- */
const fois = (M, N) => [M[0] * N[0] + M[2] * N[1], M[1] * N[0] + M[3] * N[1], M[0] * N[2] + M[2] * N[3], M[1] * N[2] + M[3] * N[3]];
function matDe(e) {                   // ce qu'un objet fait à ce qu'il contient : rotation, échelle, miroir, inclinaison
  const cs = win.getComputedStyle(e); if (cs.transform === "none" && cs.rotate === "none" && cs.scale === "none") return [1, 0, 0, 1];
  const m = cs.transform && cs.transform !== "none" ? new DOMMatrix(cs.transform) : null, a = angleDe(cs.rotate), sc = cs.scale && cs.scale !== "none" ? cs.scale.split(" ").map(parseFloat) : [1];
  return fois([Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a)], fois([sc[0], 0, 0, sc[1] == null ? sc[0] : sc[1]], m ? [m.a, m.b, m.c, m.d] : [1, 0, 0, 1]));
}
const enBoite = e => e.tagName === "MEP-A" && e.parentElement.tagName === "MEP-A";
function matBoites(e) {               // tout ce qui porte un objet ajouté, ensemble : ses boîtes, et sa section quand elle est penchée ou agrandie
  let M = [1, 0, 0, 1]; if (e.tagName !== "MEP-A") return M;
  for (let p = e.parentElement; p && p !== doc.body && p.nodeType === 1; p = p.parentElement) M = fois(matDe(p), M);
  return M;
}
const portee = e => enBoite(e) || (e.tagName === "MEP-A" && matBoites(e).some((v, i) => Math.abs(v - (i % 3 ? 0 : 1)) > 1e-4));      // faut-il en tenir compte ?
const vaMat = (M, x, y) => [M[0] * x + M[2] * y, M[1] * x + M[3] * y];
const defaitMat = (M, x, y) => { const D = M[0] * M[3] - M[1] * M[2] || 1; return [(M[3] * x - M[2] * y) / D, (M[0] * y - M[1] * x) / D]; };
const versPlace = (e, dx, dy) => { const z = zoomDe(e); return portee(e) ? defaitMat(matBoites(e), dx / z, dy / z) : [dx / z, dy / z]; };      // un déplacement vu dans la page, compté comme la place de l'objet (g.x, g.y)
function tourBoites(e) {              // de combien ce qui porte cet objet le tourne (a, en radians) et l'agrandissent (k) ; sens : -1 quand il est vu en miroir
  const M = matBoites(e), sens = M[0] * M[3] - M[1] * M[2] < 0 ? -1 : 1; let a = Math.atan2(M[1], M[0]);
  if (sens < 0 && Math.abs(a) > Math.PI / 2) a += a > 0 ? -Math.PI : Math.PI;
  return { a, k: Math.hypot(M[0], M[1]) || 1, sens };
}
const angleMat = M => Math.atan2(M[1], M[0]) * 180 / Math.PI, echelleMat = M => Math.hypot(M[0], M[1]) || 1;
function placeEnBoite(e) {            // l'objet dans sa boîte, compté depuis son bord intérieur : son milieu, et le cadre droit qui l'entoure
  const t = win.getComputedStyle(e).translate, [tx, ty] = t && t !== "none" ? t.split(" ").map(parseFloat) : [0, 0], M = matDe(e), w = e.offsetWidth, h = e.offsetHeight;
  const L = Math.abs(M[0]) * w + Math.abs(M[2]) * h, H = Math.abs(M[1]) * w + Math.abs(M[3]) * h, x = e.offsetLeft + w / 2 + tx, y = e.offsetTop + h / 2 + (ty || 0);
  return { x, y, l: x - L / 2, r: x + L / 2, t: y - H / 2, b: y + H / 2 };
}
function partDans(r, B) {             // quelle part d'un cadre de la page (l, t, r, b) tombe dans la boîte : de 0 à 1
  const e = trouve(B), W = e ? e.offsetWidth : 0, H = W ? e.offsetHeight : 0; if (!W || !H) return 0;
  const b = rectPage(e), M = fois(matBoites(e), matDe(e)), z = zoomDe(e), p = [[r.l, r.t], [r.r, r.t], [r.r, r.b], [r.l, r.b]].map(q => defaitMat(M, (q[0] - (b.l + b.r) / 2) / z, (q[1] - (b.t + b.b) / 2) / z));
  const l = Math.min(...p.map(q => q[0])), d = Math.max(...p.map(q => q[0]), l + 1), t = Math.min(...p.map(q => q[1])), f = Math.max(...p.map(q => q[1]), t + 1);
  return Math.max(0, Math.min(d, W / 2) - Math.max(l, -W / 2)) * Math.max(0, Math.min(f, H / 2) - Math.max(t, -H / 2)) / ((d - l) * (f - t));
}
function boiteDevant(a, b) {          // positif : la boîte a est au-dessus de b (ou dedans)
  const chaine = s => { const r = []; for (let e = trouve(s); e && e.tagName === "MEP-A"; e = e.parentElement) r.unshift(e); return r; }, A = chaine(a), B = chaine(b);
  let i = 0; while (A[i] && A[i] === B[i]) i++;
  if (!A[i] || !B[i]) return A.length - B.length;
  return plusHaut(A[i], B[i]);
}
/* La boîte où va un objet : celle, la plus au-dessus, où tombe plus de la moitié de lui. Un peu plus pour y entrer que pour y rester : sur le bord,
   il n'hésite pas entre les deux. Une image plus grande que la boîte n'y entre donc pas en passant dessus. */
function boiteSous(r, exclue, ici) {
  const l = P.aj.filter(a => a.type === "boite").map(cleAjout).filter(B => !exclue(B) && !(verrou(B) && B !== ici) && partDans(r, B) >= (B === ici ? 0.4 : 0.6));
  return l.filter(B => !boiteDe(B) || l.includes(boiteDe(B))).sort(boiteDevant).pop() || null;
}

/* ---------- entrer, sortir ---------- */
function metDans(s, B) {              // les réglages seulement : s passe dans la boîte B ; sans B, sur la page, là où est posée la boîte qu'il quitte
  const a = ajoutDe(s), it = itemDe(s, true), R = B ? null : ajoutRacine(a), ir = R ? P.el[cleAjout(R)] || {} : {};
  if (B) { a.dans = B; delete a.libre; } else { a.dans = R.dans; if (R.libre) a.libre = true; else delete a.libre; }
  chaqueGeo(it, (g, q) => { delete g.ancre; if (a.libre) g.ancre = (ir[q] || ir.d || {}).ancre || a.dans; if (B) { delete g.fixe; delete g.apres; } });      // épinglé à l'écran, il ne serait pas dans la boîte
  delete it.zl; P.aj.splice(P.aj.indexOf(a), 1); P.aj.push(a);      // le dernier arrivé est devant, dans la page comme dans le fichier
  suitPartage(s);
}
function cadreDroit(e) {              // le cadre droit qui entoure un objet, compté dans ce qui le porte : dans une section penchée, il penche avec elle
  const z = zoomDe(e), r = rectPage(e), [x, y] = defaitMat(matBoites(e), (r.l + r.r) / 2 / z, (r.t + r.b) / 2 / z), M = matDe(e), w = e.offsetWidth, h = e.offsetHeight;
  const L = (Math.abs(M[0]) * w + Math.abs(M[2]) * h) / 2, H = (Math.abs(M[1]) * w + Math.abs(M[3]) * h) / 2; return { l: x - L, r: x + L, t: y - H, b: y + H };
}
function photo(s) {                   // où est un objet dans la page, et comment les boîtes qui le portent le tournent
  const e = trouve(s), r = rectPage(e), M = matBoites(e);
  return { vu: !!e.offsetWidth && r.r > r.l, r, x: (r.l + r.r) / 2, y: (r.t + r.b) / 2, w: e.offsetWidth, a: angleMat(M), k: echelleMat(M) };
}
function remet(s, p) {                // changé de boîte, il revient où il était dans la page, avec son angle et sa taille
  const g = geoDe(s, true), M = matBoites(trouve(s)), da = p.a - angleMat(M), k = p.k / echelleMat(M);
  if (g.acc === "e") { g.w = p.w; g.acc = "c"; } delete g.wl; delete g.accf;
  if (Math.abs(da) > 0.05) { g.rot = +(((g.rot || 0) + da + 540) % 360 - 180).toFixed(1); if (!g.rot) delete g.rot; }
  if (Math.abs(k - 1) > 0.002) { g.sc = +((g.sc == null ? 1 : g.sc) * k).toFixed(3); if (g.sc === 1) delete g.sc; }
  rattrape(s, g, [p.x - win.scrollX, p.y - win.scrollY]); rendu();
}
function loge(s, ou, suite) {         // sa place dans sa boîte quand elle n'est pas sous lui. ou : [x, y] de 0 à 1 ; suite : après les autres objets, s'il y a la place. Sur téléphone, toujours à la suite, et la boîte s'allonge
  const B = boiteDe(s), b = trouve(B), a = ajoutDe(s), g = geoDe(s, true), W = b.clientWidth, H = b.clientHeight, decor = DECOR_BOITE.test(a.type);
  ["accy", "accf", "wl"].forEach(k => delete g[k]); g.acc = "c";
  if (!W) { g.x = -Math.round((g.w || 200) / 2); g.y = 20; return; }
  rendu();
  const mg = Math.round(Math.min(16, W * 0.06)), w0 = trouve(s).offsetWidth, h0 = trouve(s).offsetHeight, fixe = g.h != null && !hautAuto(a);
  const k = Math.min(1, (W - 2 * mg) / w0, appareil === "m" || !fixe ? 1 : (H - 2 * mg) / h0);
  if (k < 1) {
    g.w = Math.max(8, Math.round(w0 * k)); if (fixe) g.h = Math.max(8, Math.round(h0 * k)); if (g.fs) g.fs = Math.max(Math.min(14, g.fs), Math.round(g.fs * Math.max(0.55, k)));
    if (a.type === "boite") contenuDe(s).forEach(x => { const o = P.el[cleAjout(x)][appareil]; if (o) ["x", "y", "w", "h", "fs", "wl", "hl"].forEach(n => { if (o[n] != null) o[n] = Math.round(o[n] * k); }); });      // une boîte plus petite : ce qu'elle contient rapetisse avec elle
    rendu();
  }
  const w = trouve(s).offsetWidth, h = trouve(s).offsetHeight, bas = enfantsBoite(B).filter(x => x !== a && !DECOR_BOITE.test(x.type)).map(x => trouve(cleAjout(x))).filter(e => e && e.offsetWidth).map(e => placeEnBoite(e).b);
  const milieu = (v, L, l) => l > L ? L / 2 : Math.max(l / 2, Math.min(L - l / 2, v * L));
  g.x = Math.round(milieu(ou[0], W, w) - W / 2 - w / 2); g.y = Math.round(milieu(ou[1], H, h) - h / 2);
  if (!decor && bas.length && (suite || appareil === "m")) {
    const y = Math.round(Math.max(...bas) + 14), dep = y + h + mg - H;
    if (dep <= 0) g.y = y;
    else if (appareil === "m") { const gb = geoDe(B, true); g.y = y; if (gb.h != null) gb.h = Math.round(gb.h + dep); }
  } else if (appareil === "m" && h + 2 * mg > H && !decor) { const gb = geoDe(B, true); g.y = mg; if (gb.h != null) gb.h = Math.round(gb.h + h + 2 * mg - H); }
  if (!g.x) delete g.x; if (!g.y) delete g.y;
  rendu();
}
/* Le temps d'une mesure, la page prend la largeur d'un autre appareil, et l'éditeur règle celui-là. Tout se passe dans la même foulée : rien ne s'affiche. */
function surAppareil(q, f) {
  if (q === appareil) return f();
  const etait = appareil, w0 = cadre.style.width, h0 = cadre.style.height, sx = win.scrollX, sy = win.scrollY, calme = doc.createElement("style");
  calme.textContent = "*,*::before,*::after{transition:none!important}"; doc.head.appendChild(calme);
  try { appareil = q; const c = cadrage(); cadre.style.width = c.l; cadre.style.height = c.h; previentPage(); rendu(); return f(); }
  finally {
    appareil = etait; cadre.style.width = w0; cadre.style.height = h0; previentPage(); rendu(); calme.remove();
    if (win.scrollX !== sx || win.scrollY !== sy) win.scrollTo({ left: sx, top: sy, behavior: "instant" });
  }
}
const etatDe = ss => ss.map(s => ({ s, a: copie(ajoutDe(s)), it: copie(P.el[s]) }));
const metEtat = l => l.forEach(x => { const a = ajoutDe(x.s); Object.keys(a).forEach(k => delete a[k]); Object.assign(a, copie(x.a)); P.el[x.s] = copie(x.it); });
function accordeAppareils(avant) {    // des objets ont changé de boîte sur l'appareil regardé (avant : etatDe, tels qu'ils étaient) : leur place sur les autres
  const ss = avant.map(x => x.s), autres = APPAREILS.filter(q => q !== appareil && (q !== "t" || avant.some(x => x.it.t))), ou = {}, M = {};
  ss.forEach(s => { const B = boiteDe(s), b = B && trouve(B); if (b && b.clientWidth) { const p = placeEnBoite(trouve(s)); ou[s] = [p.x / b.clientWidth, p.y / b.clientHeight]; } });
  const neuf = etatDe(ss); metEtat(avant);
  autres.forEach(q => surAppareil(q, () => { M[q] = {}; ss.forEach(s => { M[q][s] = photo(s); }); }));
  metEtat(neuf);
  autres.forEach(q => surAppareil(q, () => {
    ss.forEach(s => {
      if (q === "t" && !P.el[s].t) return;      // automatique sur tablette : il suit l'ordinateur
      const g = geoDe(s, true), p = M[q][s], cache = g.hide, B = boiteDe(s);
      delete g.hide; rendu();
      if (p.vu) remet(s, p);
      if (B && (!p.vu || partDans(rectPage(trouve(s)), B) < 0.5)) loge(s, ou[s] || [0.5, 0.5]);
      const S = B ? null : zoneAccroche(s); if (S && S.tagName === "MEP-S" && !ajoutDe(s).libre) { const e = trouve(s), r = rectPage(e), z = rectPage(S), y = (r.t + r.b) / 2; if (y < z.t || y > z.b) { delete g.accy; g.y = Math.round(Math.max(0, Math.min(y < z.t ? 20 : Infinity, S.clientHeight - e.offsetHeight - 20))); rendu(); } }      // il reste dans la hauteur de sa section
      if (cache) g.hide = true;
    });
    accroches(ss); rendu();
  }));
}
function changeBoite(ss, B) {         // des objets entrent dans une boîte, ou en sortent (B vide), sur tous les appareils, sans bouger dans la page quand c'est possible. Rend leur nombre
  ss = sansContenu(ss).filter(s => { const a = ajoutDe(s); return a && trouve(s) && a.type !== "separateur" && s !== B && !(B && dansBoite(B, s)) && boiteDe(s) !== (B || null); });
  if (!ss.length) return 0;
  const avant = etatDe(ss), p = ss.map(photo);
  ss.forEach(s => metDans(s, B)); rendu();
  ss.forEach((s, i) => { if (p[i].vu) remet(s, p[i]); if (B && (!p[i].vu || partDans(rectPage(trouve(s)), B) < 0.5)) loge(s, [0.5, 0.5], true); });
  if (accroches(ss)) rendu();
  accordeAppareils(avant); Groupes.quitte(ss);
  return ss.length;
}
function rangeParPlace(s) {           // posé quelque part dans la page (lâché depuis « Fichiers » ou « Symboles ») : dans la boîte qui est dessous, s'il y en a une
  rendu(); const B = boiteSous(rectPage(trouve(s)), b => b === s || dansBoite(b, s), boiteDe(s));
  if (B !== boiteDe(s)) changeBoite([s], B);
}

/* ---------- à la souris ---------- */
function glisseBoites(d, dx, dy, e) { // pendant qu'on glisse : l'objet entre dans la boîte qu'il recouvre, ou sort de la sienne, tout de suite. Rend vrai si la page a changé
  boiteVisee = null; if (d.sv || !d.items.length) return false;
  if (!d.bo) {
    const ss = d.items.map(i => i.s), ajoutes = ss.every(s => { const a = ajoutDe(s); return a && a.type !== "separateur" && !FIXES[i_fixe(s)]; }), C = ajoutes ? boiteDe(ss[0]) : null;
    d.bo = { ss, ici: C, depuis: C, libre: ajoutes && ss.every(s => boiteDe(s) === C), avant: ajoutes ? etatDe(ss) : null };
  }
  const o = d.bo, tenus = o.ici && ajoutDe(o.ici).data.tient;
  if (tenus) { let n = 0; d.items.forEach(i => { if (tientDedans(i.s, i.g)) n++; }); return n > 0; }
  if (!o.libre || !OPT.boites || e.metaKey || e.ctrlKey) return false;
  const r = { l: d.r0.l + dx, t: d.r0.t + dy, r: d.r0.r + dx, b: d.r0.b + dy };
  const B = boiteVisee = boiteSous(r, b => o.ss.includes(b) || o.ss.some(s => dansBoite(b, s)), o.ici);
  if (B === o.ici) return false;
  const p = o.ss.map(photo);
  o.ss.forEach(s => metDans(s, B)); rendu();
  d.items.forEach((i, n) => { i.g = geoDe(i.s, true); remet(i.s, p[n]); i.x = i.g.x || 0; i.y = i.g.y || 0; i.dx = dx; i.dy = dy; });      // le reste du geste se compte à partir d'ici
  o.ici = B; prepareAimants(o.ss.map(trouve));
  return true;
}
const i_fixe = s => geoVu(s).fixe;
function tientDedans(s, g) {          // une boîte dont les objets ne sortent pas : ce qui dépasse y revient
  const e = trouve(s), b = e.parentElement, p = placeEnBoite(e), W = b.clientWidth, H = b.clientHeight, ecart = (a, z, L) => z - a > L ? L / 2 - (a + z) / 2 : a < 0 ? -a : z > L ? L - z : 0;
  const dx = Math.round(ecart(p.l, p.r, W)), dy = Math.round(ecart(p.t, p.b, H)); if (!dx && !dy) return false;
  g.x = (g.x || 0) + dx; g.y = (g.y || 0) + dy; if (!g.x) delete g.x; if (!g.y) delete g.y; return true;
}
const motBoites = d => !d.bo ? "" : d.bo.ici ? ` · dans « ${nomBoite(d.bo.ici)} »` : d.bo.depuis ? ` · hors de « ${nomBoite(d.bo.depuis)} »` : "";      // ce que dit l'étiquette, sous la souris
function lacheBoites(d) {             // la souris se relève
  const o = d.bo; boiteVisee = null; if (!d.bouge || !o) return;
  if (o.ici !== o.depuis) { accordeAppareils(o.avant); Groupes.quitte(o.ss); dit(o.ici ? `Dans la boîte « ${nomBoite(o.ici)} » : ${o.ss.length > 1 ? "ils la suivent" : "il la suit"} maintenant` : `Sorti${o.ss.length > 1 ? "s" : ""} de la boîte « ${nomBoite(o.depuis)} »`); return; }
  if (o.avant || !OPT.boites) return;
  const s = d.items.map(i => i.s).find(x => !ajoutDe(x)), e = s && trouve(s); if (e && boiteSous(rectPage(e), () => false, null)) dit("Un objet du site reste à sa place dans la page. Pour le mettre dans une boîte : le dupliquer (⌘D), puis glisser la copie.", 7000);
}

/* ---------- l'accroche, dans une boîte ---------- */
function accrocheBoite(s, S, e, g, force) {      // la même règle que dans une section, en plus simple : rien ne bouge dans une boîte quand l'écran change, sauf si elle s'étire
  const f = g.accf || "", W = S.clientWidth, H = S.clientHeight; if (!W || !H || !e.offsetWidth) return false;
  const q = Groupes.cadreCommun(s, S, placeEnBoite(e), placeEnBoite, x => x.l <= 1 && x.r >= W - 1), p = Object.assign({}, q, { x: (q.l + q.r) / 2, y: (q.t + q.b) / 2 });      // un groupe : la même accroche pour tous
  const plat = Math.abs(Math.sin((g.rot || 0) * Math.PI / 180)) < 0.5 && (g.sc == null || g.sc === 1), large = (geoDe(boiteDe(s)) || {}).acc === "e";
  const gauche = p.l <= 1, droite = p.r >= W - 1, milieu = Math.abs(p.x - W / 2) <= 2;
  const h = (force && force.h) || (f.includes("x") ? g.acc || "g" : gauche && droite ? (plat ? "e" : "c") : milieu ? "c" : gauche ? "g" : droite ? "d" : !large ? "g" : p.l <= 60 && p.l <= W - p.r ? "g" : W - p.r <= 60 ? "d" : "c");
  const v = (force && force.v) || (f.includes("y") ? g.accy || "h" : p.t <= 1 ? "h" : p.b >= H - 1 ? "b" : Math.abs(p.y - H / 2) <= 2 ? "m" : "h");
  const w = Math.round(e.offsetWidth);
  if (g.acc === h && (g.accy || "h") === v && (h !== "e" || (g.wl === W && g.w === w))) return false;
  const avant = milieuEcran(s);
  if (h === "e") { g.w = w; g.wl = W; } else { if (g.acc === "e") g.w = w; delete g.wl; }
  g.acc = h; if (v === "h") delete g.accy; else g.accy = v;
  rattrape(s, g, avant); return true;
}

/* ---------- ajouter dans une boîte ---------- */
function boitePour(type) {            // une boîte est choisie, ou un objet dedans : ce qu'on ajoute y arrive (une autre boîte se pose à côté)
  const B = sels.length !== 1 || /^(separateur|boite)$/.test(type) ? null : estBoite(sel) ? sel : boiteDe(sel), e = B && trouve(B); if (!e) return null;
  const r = e.getBoundingClientRect(); return r.width && r.bottom > 40 && r.top < win.innerHeight - 40 ? B : null;
}
function logeNeuf(s, ici) {           // un objet qu'on vient d'ajouter dans une boîte : sa place, sur chaque appareil ; ici : là où on a cliqué (l'outil « Texte »)
  if (ici) { const e = trouve(s), M = fois(matBoites(e), matDe(e)), z = zoomDe(e), w = e.offsetWidth / 2 * z, h = e.offsetHeight / 2 * z; rattrape(s, geoDe(s, true), [ici.x + M[0] * w + M[2] * h, ici.y + M[1] * w + M[3] * h]); rendu(); }
  ["d", "m"].forEach(q => { if (!(ici && q === appareil)) surAppareil(q, () => loge(s, [0.5, 0.5], true)); });
}

function logeBloc(ss, dispo) {        // plusieurs objets collés dans une boîte : ensemble, au milieu, plus petits s'ils n'y tiennent pas. dispo : leur disposition, par appareil (editeur.js). Sur téléphone : à la suite des autres, et la boîte s'allonge
  const B = boiteDe(ss[0]);
  ["d", "m"].forEach(q => surAppareil(q, () => {
    const b = trouve(B), W = b.clientWidth, H = b.clientHeight, D = dispo[q]; if (!D || !W) { ss.forEach(s => loge(s, [0.5, 0.5], true)); return; }
    const gs = ss.map(s => geoDe(s, true)), pas = (dx, dy) => { gs.forEach(g => { g.x += Math.round(dx); g.y += Math.round(dy); }); rendu(); };
    gs.forEach((g, i) => { ["accy", "accf", "wl"].forEach(c => delete g[c]); g.acc = "g"; g.x = Math.round(D.l[i].x); g.y = Math.round(D.l[i].y); }); rendu();
    const u = union(ss.map(s => placeEnBoite(trouve(s)))), w = u.r - u.l, h = u.b - u.t, mg = Math.round(Math.min(16, W * 0.06)), k = Math.min(1, (W - 2 * mg) / w, q === "m" ? 1 : (H - 2 * mg) / h);
    const bas = q === "m" ? enfantsBoite(B).map(cleAjout).filter(s => !ss.includes(s) && !DECOR_BOITE.test(ajoutDe(s).type)).map(trouve).filter(e => e && e.offsetWidth).map(e => placeEnBoite(e).b) : [], y = bas.length ? Math.round(Math.max(...bas) + 14) : q === "m" ? Math.max(mg, (H - h * k) / 2) : (H - h * k) / 2;
    if (q === "m" && y + h * k + mg > H) { const gb = geoDe(B, true); if (gb.h != null) gb.h = Math.round(gb.h + y + h * k + mg - H); }
    pas(W / 2 - (u.l + u.r) / 2, y + h * k / 2 - (u.t + u.b) / 2); if (k === 1) return;
    const v = union(ss.map(s => rectPage(trouve(s)))); Groupes.applique(Groupes.prise(ss, [(v.l + v.r) / 2, (v.t + v.b) / 2], 0), k, k, OPT.txt !== "non");
  }));
}

/* ---------- les commandes ---------- */
const FORMES_BOITE = { bg: "#281467" };      // plus sombre que les boutons et les formes : ce qu'on y pose s'y voit
Object.assign(NOUVEAUX, {
  boite: () => ajoute("boite", {}, 420, 280),
  boiteCadre: () => ajoute("boite", {}, 420, 280, { nom: "Boîte encadrée", c: { bd: { e: 2, c: "#9781ff" } } }),
  boiteFond: () => ajoute("boite", {}, 420, 280, { nom: "Boîte pleine", c: copie(FORMES_BOITE) }),
  boiteRonde: () => ajoute("boite", {}, 420, 280, { nom: "Boîte arrondie", c: Object.assign({ rayon: 28 }, FORMES_BOITE) }),
  boiteTordue: () => ajoute("boite", {}, 460, 300, { nom: "Boîte tordue", g: { bords: { haut: { type: "penche", inc: 26 }, bas: { type: "penche", inc: -30 }, gauche: { type: "main", amp: 10, n: 5, graine: 3 }, droite: { type: "main", amp: 12, n: 5, graine: 8 } } }, c: copie(FORMES_BOITE) }),
  boiteBiais: () => ajoute("boite", {}, 460, 260, { nom: "Boîte en biais", g: { forme: "parallelogramme" }, c: copie(FORMES_BOITE) }),
  boiteVerre: () => ajoute("boite", {}, 420, 280, { nom: "Boîte en verre dépoli", c: { bg: "#ffffff22", bflou: 12, rayon: 18, bd: { e: 1, c: "#ffffff55" } } }),
  boiteImage: () => choisirPhoto(src => ajoute("boite", {}, 460, 300, { nom: "Boîte sur image", c: { bgi: src, voile: "#0b0a1066" } })),
  boiteSurvol: () => ajoute("boite", {}, 420, 280, { nom: "Boîte qui réagit", c: { bg: "#1b1530", bd: { e: 2, c: "#9781ff" }, sv: { bg: "#3d2596", sc: 1.03, duree: 250 } } }),
});
const CATALOGUE_BOITES = [["boite", "Invisible", "conteneur zone container groupe transparente"], ["boiteCadre", "Encadrée", "conteneur zone cadre contour"], ["boiteFond", "Pleine", "conteneur zone fond couleur"], ["boiteRonde", "Arrondie", "conteneur zone carte coins"], ["boiteTordue", "Tordue", "conteneur zone bords tremblés penchés"],
  ["boiteBiais", "En biais", "conteneur zone parallelogramme penchee"], ["boiteVerre", "Verre dépoli", "conteneur zone flou transparent"], ["boiteImage", "Sur image", "conteneur zone photo fond"], ["boiteSurvol", "Réagit au survol", "conteneur zone hover survol"]];
const miniBoite = plus => `<i class="pf" style="width:56px;height:36px;display:grid;place-items:center;${plus}"><i style="width:22px;height:4px;border-radius:2px;background:currentColor;box-shadow:0 8px currentColor"></i></i>`;
const MINIS_BOITES = { boite: miniBoite("background:none;border:1.5px dashed #9781ff;color:#9781ff"), boiteCadre: miniBoite("background:none;border:2px solid #9781ff;color:#9781ff"), boiteFond: miniBoite("background:#281467;color:#fff"), boiteRonde: miniBoite("background:#281467;color:#fff;border-radius:11px"),
  boiteTordue: miniBoite("background:#281467;color:#fff;clip-path:polygon(0 0,100% 16%,96% 50%,100% 82%,0 100%,4% 45%)"), boiteBiais: miniBoite("background:#281467;color:#fff;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)"), boiteVerre: miniBoite("background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.5);border-radius:8px;color:#fff"),
  boiteImage: miniBoite("background:linear-gradient(160deg,#3b2a8a,#ed11ff88);color:#fff"), boiteSurvol: miniBoite("background:linear-gradient(105deg,#1b1530 50%,#3d2596 50%);border:1.5px solid #9781ff;color:#fff") };
const niveauxDe = ss => ss.map(s => parseInt(win.getComputedStyle(trouve(s)).zIndex) || 0);
function encadre() {                  // « Mettre dans une boîte » : une boîte neuve, juste autour de ce qui est choisi, sur chaque appareil
  const tous = sansContenu(cibles()), ss = tous.filter(s => { const a = ajoutDe(s); return a && a.type !== "separateur" && cleHote(a) === cleHote(ajoutDe(tous.find(ajoutDe))); });
  if (!ss.length) { dit("Une boîte se met autour d'objets ajoutés. Un objet du site : le dupliquer (⌘D), puis mettre la copie dans une boîte.", 7000); return; }
  finTexte();
  const a0 = ajoutDe(ss[0]), id = nouvelId(), a = { id, dans: a0.dans, type: "boite", data: {} }, B = cleAjout(a), it = { d: {}, m: {}, c: {}, nom: "Boîte" }, qs = APPAREILS.filter(q => q !== "t" || ss.some(s => P.el[s].t)), M = {};
  qs.forEach(q => surAppareil(q, () => { const p = {}; ss.forEach(s => { p[s] = photo(s); }); M[q] = { p, u: union(ss.filter(s => p[s].vu).map(s => cadreDroit(trouve(s)))), z: Math.max(...niveauxDe(ss)) }; }));
  if (a0.libre) a.libre = true;
  qs.forEach(q => { it[q] = { w: 300, h: 200, acc: "c", x: -150, y: 20, z: M[q].z }; if (a.libre) it[q].ancre = ((P.el[ss[0]][q] || {}).ancre) || a.dans; });
  P.aj.push(a); P.el[B] = it; suitPartage(B); const sortent = Groupes.emboite(ss, B);
  ss.forEach(s => metDans(s, B)); rendu(); sortent();
  qs.forEach(q => surAppareil(q, () => {
    const u = M[q].u, g = geoDe(B, true), z = zoomDe(trouve(B)), L = largePage();
    if (!u) g.hide = true;              // rien de tout cela ne se voit sur cet appareil
    else { const mg = Math.max(0, Math.min(q === "m" ? 12 : 20, (L / z - u.r + u.l) / 2)); g.w = Math.round(u.r - u.l + 2 * mg); g.h = Math.round(u.b - u.t + 2 * mg); const [x, y] = vaMat(matBoites(trouve(B)), (u.l + u.r) / 2, (u.t + u.b) / 2); rattrape(B, g, [x * z - win.scrollX, y * z - win.scrollY]); rendu(); }
    ss.forEach(s => { if (M[q].p[s].vu) remet(s, M[q].p[s]); else { const o = geoDe(s, true), c = o.hide; if (u) { delete o.hide; loge(s, [0.5, 0.5]); } if (c) o.hide = true; } });
    if (u && accroches([B].concat(ss))) rendu();
  }));
  sel = B; sels = [B]; rendu(); valide(); peint();
  dit((ss.length > 1 ? `${ss.length} objets dans une boîte neuve` : "Dans une boîte neuve") + (tous.length > ss.length ? ". Les objets du site restent à leur place." : ". Son fond, ses bords et sa forme se règlent à droite."), 6000);
}
function sortBoite() {                // « Sortir de la boîte » : d'un cran, dans la boîte d'autour s'il y en a une
  const vers = new Map(); sansContenu(cibles()).filter(boiteDe).forEach(s => { const B = boiteDe(boiteDe(s)) || null; vers.set(B, (vers.get(B) || []).concat(s)); });      // ensemble : un groupe reste un groupe
  let n = 0; vers.forEach((ss, B) => { n += changeBoite(ss, B); }); if (!n) return; valide(); peint(); dit(n > 1 ? "Ces objets sont sortis de leur boîte" : "Sorti de sa boîte");
}
function defaitBoite() {              // « Défaire la boîte » : ses objets restent en place ; une boîte qu'on voyait reste, en simple forme
  const l = cibles().filter(estBoite); let pris = [];
  l.forEach(B => {
    const ss = enfantsBoite(B).map(cleAjout), groupes = P.el[B], z = ss.length ? niveauxDe(ss) : [], zB = parseInt(win.getComputedStyle(trouve(B)).zIndex) || 0, bas = Math.min(...z), c = P.el[B].c || {};
    changeBoite(ss, boiteDe(B)); Groupes.herite(ss, groupes);
    ss.forEach((s, i) => { chaqueGeo(P.el[s], g => { g.z = zB + z[i] - bas; }); });      // devant ce qui reste de la boîte, dans le même ordre
    const a = ajoutDe(B);
    if (fondPeint(c) || aBordure(c.bd) || aOmbres(c) || c.bflou || orneVu(c) || (c.filet && c.filet.e)) { a.type = "forme"; a.data = {}; if (P.el[B].nom === "Boîte") P.el[B].nom = TYPES.forme; pris.push(B); }
    else { P.aj.splice(P.aj.indexOf(a), 1); delete P.el[B]; }
    pris = pris.concat(ss);
  });
  if (!l.length) return;
  sels = pris; sel = pris[pris.length - 1] || null; rendu(); valide(); peint(); dit("Boîte défaite : ses objets sont restés à leur place");
}
function devientBoite() {             // « En faire une boîte » : une forme garde son allure, et prend ce qui est posé dessus
  const s = sel, a = ajoutDe(s); if (!a || a.type !== "forme") return;
  a.type = "boite"; a.data = {}; if (P.el[s].nom === TYPES.forme) P.el[s].nom = TYPES.boite; rendu();
  const n = changeBoite(P.aj.map(cleAjout).filter(x => { const o = ajoutDe(x), e = trouve(x); return x !== s && e && e.offsetWidth && o.dans !== s && boiteDe(x) === boiteDe(s) && !verrou(x) && !FIXES[i_fixe(x)] && boiteDevant(x, s) > 0 && partDans(rectPage(e), s) > 0.9; }), s);
  sel = s; sels = [s]; rendu(); valide(); peint(); dit(n ? `C'est maintenant une boîte, avec ${n > 1 ? `les ${n} objets posés` : "l'objet posé"} dessus` : "C'est maintenant une boîte : ce qu'on glisse dessus entre dedans");
}
function ajusteBoite() {              // « Ajuster au contenu » : la boîte prend juste la place de ses objets et une marge, sur cet appareil ; eux ne bougent pas
  const B = sel, b = trouve(B), a = ajoutDe(B); if (!b || !estBoite(B)) return;
  const ss = enfantsBoite(B).map(cleAjout).filter(s => { const e = trouve(s); return e && e.offsetWidth; }); if (!ss.length) { dit("Cette boîte est vide : rien à quoi l'ajuster"); return; }
  rebase(B); const mg = a.data.marge == null ? 20 : Math.max(0, +a.data.marge), ps = ss.map(s => placeEnBoite(trouve(s))), u = union(ps), p = ss.map(photo), r = rectPage(b), g = geoDe(B, true), M = fois(matBoites(b), matDe(b)), z = zoomDe(b);
  const x = ((u.l + u.r) / 2 + b.clientLeft - b.offsetWidth / 2) * z, y = ((u.t + u.b) / 2 + b.clientTop - b.offsetHeight / 2) * z;      // le milieu du contenu, compté depuis celui de la boîte
  g.w = Math.round(u.r - u.l + 2 * mg + b.offsetWidth - b.clientWidth); g.h = Math.round(u.b - u.t + 2 * mg + b.offsetHeight - b.clientHeight);
  ["hp", "hl", "minh"].forEach(k => delete g[k]);
  rattrape(B, g, [(r.l + r.r) / 2 + M[0] * x + M[2] * y - win.scrollX, (r.t + r.b) / 2 + M[1] * x + M[3] * y - win.scrollY]); rendu();
  ss.forEach((s, i) => remet(s, p[i])); accroches([B].concat(ss)); rendu(); valide(); peint();
}
function pileBoite(B) {               // sur téléphone : ses objets les uns sous les autres, dans l'ordre où ils se lisent sur ordinateur (un groupe d'un bloc), et la boîte à leur hauteur. Rend si elle en a
  const b = trouve(B), W = b.clientWidth, mg = Math.round(Math.min(20, W * 0.07)), l = enfantsBoite(B).filter(a => a.type !== "separateur").map(a => ({ a, k: cleAjout(a), px: 0, py: 0 })).filter(x => trouve(x.k) && P.el[x.k] && !(P.el[x.k].m || {}).hide);
  if (!l.length || !W) return false;
  const R = boitesOrdi(b, l, placeEnBoite), o = Groupes.empile(l.map((x, i) => ({ s: x.k, b: R[i] })), { W: W - 2 * mg, large: W, y: mg, trou: 14, mesure: placeEnBoite, boite: pileBoite }); if (!o) return false;
  const gb = P.el[B].m = P.el[B].m || {}; gb.h = o.bas + mg + b.offsetHeight - b.clientHeight; ["hp", "hl", "minh"].forEach(k => delete gb[k]);
  rendu(); return true;
}
function empileBoite() {
  const B = sel; if (!pileBoite(B)) { dit("Rien à empiler dans cette boîte (les formes et les lignes restent où elles sont)"); return; }
  accroches([B]); rendu(); valide(); peint(); dit("Objets empilés pour le téléphone, et la boîte à leur hauteur");
}

/* ---------- copier ---------- */
const ficheContenu = s => contenuDe(s).map(a => ({ a: copie(a), it: copie(P.el[cleAjout(a)]) }));
function poseContenu(l, noms) {       // repose des ajouts copiés dont les hôtes ont changé de nom (noms : ancien repère → nouveau) ; les boîtes viennent avant ce qu'elles contiennent. Rend les nouveaux repères
  return l.map(f => {
    const id = nouvelId(), a = Object.assign(copie(f.a), { id }), s = cleAjout(a), it = copie(f.it), v = k => noms[k] || k;
    noms[cleAjout(f.a)] = s; a.dans = v(a.dans); delete a.partout; delete it.partout; Groupes.suis(it);
    chaqueGeo(it, g => { if (g.ancre) g.ancre = v(g.ancre); });
    P.aj.push(a); P.el[s] = it; return s;
  });
}
const ancreNoms = (ss, noms) => ss.forEach(s => { const it = P.el[s]; for (const k of ["svpar", "svx"]) if (it[k] && noms[it[k]]) it[k] = noms[it[k]]; Clics.suit(s, noms); });      // un objet qui apparaît (svpar) ou change (svx) au survol d'un autre copié avec lui suit la copie

/* ---------- le volet de droite, le menu ---------- */
let dansBoiteVus = [];
function groupeBoite(a) {
  dansBoiteVus = enfantsBoite(sel).map(x => trouve(cleAjout(x))).filter(Boolean).sort((x, y) => boiteDevant(selecteur(y), selecteur(x)));
  return groupe("boite", "Boîte", `${dansBoiteVus.length ? `<div class="fil fonds" title="Ce que la boîte contient, du dessus vers le fond : un clic pour choisir"><span>Dedans</span>${dansBoiteVus.map((x, i) => { const s = selecteur(x), it = P.el[s] || {}; return `<button data-enboite="${i}">${icone(x, 1)} ${esc(it.alias || nomDe(x))}</button>`; }).join("")}</div>`
      : `<p class="petit">Vide. Glisser des objets dessus, ou en ajouter (volet « Ajouter ») pendant qu'elle est choisie : ils y restent et bougent avec elle.</p>`}
    ${choix("Ce qui dépasse", "c.dep", [["", "Est coupé au bord"], ["visible", "Reste visible"], ["auto", "Défile dans la boîte"]])}
    ${coche("a.tient", "Ses objets n'en sortent pas quand on les glisse")}
    ${num("Marge autour", "a.marge", { min: 0, max: 200, u: "px", ph: 20, aide: "La place laissée autour du contenu par « Ajuster au contenu »" })}
    <div class="outils">${bouton("ajusteBoite", "Ajuster au contenu", ' title="La boîte prend juste la place de ses objets, plus la marge. Eux ne bougent pas."')}${appareil === "m" ? bouton("empileBoite", "Empiler ses objets", ' title="Les uns sous les autres, dans l\'ordre où ils se lisent sur ordinateur, et la boîte à leur hauteur"') : ""}${bouton("defaitBoite", "Défaire la boîte", ' title="Ses objets restent à leur place, sans elle"')}</div>
    ${sous("Toute la boîte est un lien")}${Medias.lien("a.href", a.data.href, champ("Lien au clic", "a.href", "contact.html ou https://…", "mep-pages"))}${choixLienFen("a.href")}${Medias.onglet("a", a.data.href, "Ouvrir le lien dans un nouvel onglet")}${a.data.href ? champ("Ce que dit le lien", "a.nomLien", "pour les personnes malvoyantes") : ""}
    <p class="petit">Couleur, dégradé, image : rubrique « Fond ». Contour et coins : « Bordure ». Bords tordus, formes, forme dessinée point par point : « Découpe ». Au survol, toute la boîte réagit, avec ce qu'elle contient.</p>`, true);
}
function rangDansBoite() {            // en tête de « Place et taille » : dans quelle boîte est l'objet, et de quoi l'en sortir ou l'y mettre
  const ss = sansContenu(sels), B = boiteDe(sel), a = ajout();
  if (B) return `<div class="rang"><label>Dans la boîte</label><span class="petit">« ${esc(nomBoite(B))} »</span></div><div class="outils">${bouton("parent", "Choisir la boîte")}${bouton("sortBoite", "Sortir de la boîte")}</div>`;
  if (!a || a.type === "separateur" || !ss.some(ajoutDe)) return "";
  return `<div class="outils">${a.type === "forme" && ss.length === 1 ? bouton("devientBoite", "En faire une boîte", ' class="long" title="La forme garde son allure ; ce qui est posé dessus entre dedans, et la suivra"') : ""}${bouton("encadre", "Mettre dans une boîte", ' class="long" title="Une boîte autour de ce qui est choisi : tout bougera ensemble (⌥⌘G)"')}</div>`;
}
const FAITS_BOITE = { ajusteBoite, empileBoite, defaitBoite, devientBoite, encadre, sortBoite,
  parBoite: () => { const B = boiteDe(sel); if (!B) return; attachePar(sel, B); rendu(); valide(); peint(); dit(`Il n'apparaît plus qu'au survol de « ${nomBoite(B)} ».`); },      // caché jusqu'à ce que la souris passe sur sa boîte (survol.js)
};
function brancheBoite() {
  panneau.querySelectorAll("[data-enboite]").forEach(b => {
    const x = dansBoiteVus[+b.dataset.enboite];
    b.onclick = () => { survol = null; if (x && x.isConnected) { choisit(x, false, true); montre(x); } };
    b.onmouseenter = () => { survol = x && x.isConnected && mode === "edit" ? x : null; }; b.onmouseleave = () => { survol = null; };
  });
}
function menuBoites() {               // les lignes du clic droit
  const a = ajout(), L = []; if (!a || a.type === "separateur") return L;
  if (boiteDe(sel)) L.push({ l: "Choisir sa boîte", k: "Échap", f: () => choisit(trouve(boiteDe(sel)), false, true) }, { l: "Sortir de la boîte", f: sortBoite });
  if (sels.length === 1 && a.type === "forme") L.push({ l: "En faire une boîte", f: devientBoite });
  if (sels.length === 1 && a.type === "boite") L.push({ l: "Ajuster la boîte à son contenu", f: ajusteBoite }, { l: "Défaire la boîte", f: defaitBoite });
  L.push({ l: "Mettre dans une boîte", k: "⌥⌘G", f: encadre });
  return L;
}
const CSS_EDITION_BOITES = 'html.mep-edit mep-a[data-type="boite"]{outline:1px dashed rgba(151,129,255,.6);outline-offset:-1px}'      // une boîte se voit même sans fond ni bordure
  + "html.mep-edit mep-a[data-type=\"boite\"]:not(:has(mep-a))::before{content:'Boîte vide : y glisser des objets';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:8px;box-sizing:border-box;text-align:center;font:400 13px/1.35 system-ui,sans-serif;letter-spacing:0;text-transform:none;color:#fff;text-shadow:0 0 5px #0b0a10,0 0 2px #0b0a10;opacity:.85;pointer-events:none}";
