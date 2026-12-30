/* Origami Atelier : l'outil « Pousser ». La page se coupe à la hauteur de la souris, et tout ce qui est dessous descend (ou remonte) d'un bloc :
     dans le vide d'une section   la coupure est sous la souris ; la section s'allonge d'autant, et les sections suivantes descendent avec
     sur un objet                 la coupure passe juste au-dessus de lui : il part avec ce qui est dessous
     près du bas d'une section    la section s'étire, sans que son contenu bouge
     la poignée du bas d'un objet choisi l'agrandit, et pousse ce qui est dessous
     un groupe                    part ou reste d'un bloc, comme un seul objet (sauf quand on y est entré)
   Un objet que la coupure traverse (une image qui commence plus haut) part en entier avec ce qui est dessous ; ⌥, ou son verrou, le laisse en place.
   Ce qui va partir est entouré avant qu'on tire. Ce qui est au-dessus de la coupure ne bouge pas. En remontant, on s'arrête avant de recouvrir quelque chose (⌘ passe outre ; Maj : par dizaines).
   Chaque objet garde son réglage ordinaire : une marge du haut quand la page le pose à la suite d'un autre (il poussera donc aussi sur les autres
   largeurs d'écran), une place quand il est posé librement ; la section, une hauteur minimale. Tout se relit et se corrige dans le volet. */
"use strict";
let ligneP = null;                    // la coupure que la souris montre : { S, y, bord, el }
let poussee = null;                   // le geste en cours : { K, y0 (la souris), sy, dy, max }

/* ---------- où couper ---------- */
const sectionsLa = () => [...doc.querySelectorAll("mep-s,section,header,footer,main > *,body > *")].filter(e => sectionDe(e) === e && !bruit(e) && !tientEcran(e) && e.offsetWidth > 1 && e.offsetHeight > 1);
const sectionAuDessus = S => { const t = S.getBoundingClientRect().top; return sectionsLa().filter(e => e !== S && !e.contains(S) && !S.contains(e) && Math.abs(e.getBoundingClientRect().bottom - t) < 3).pop(); };      // la section qui finit là où celle-ci commence
function sectionLa(x, y, S) {         // la section à cette place, même là où sa découpe (un bord tordu) laisse passer la souris jusqu'à ce qui la contient
  const l = sectionsLa().filter(e => { const r = e.getBoundingClientRect(); return e !== S && (!S || S.contains(e)) && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; });
  return l.sort((a, b) => a.offsetHeight - b.offsetHeight)[0] || S;
}
function ouPousser(e) {               // rend { S, y, bord, el }, ou { non: pourquoi }
  const vise = e.target.nodeType === 1 ? e.target : e.target.parentElement, F = fenBoite();
  if (!vise || !vise.closest) return null;
  const m = vise.closest("mep-a"), t = cible(e), dessous = dessousDe(e.clientX, e.clientY);
  let S = F || (m && zoneAccroche(selecteur(m))) || (dessous !== doc.body ? sectionDe(dessous) : null);
  if (!F && !m) S = sectionLa(e.clientX, e.clientY, S);
  if (m ? FIXES[geoDe(selecteur(m)).fixe] : tientEcran(vise) && !F && !mediaDeFond(vise)) return { non: "Ceci tient à l'écran, pas à la page : rien à pousser ici" };
  if (!S || S === doc.body) return null;
  const r = S.getBoundingClientRect(), pres = 8 / zoom;
  if (r.bottom - e.clientY <= pres) return { S, y: r.bottom + win.scrollY, bord: true };
  if (!F && e.clientY - r.top <= pres * 0.75) { const A = sectionAuDessus(S); if (A) return { S: A, y: r.top + win.scrollY, bord: true }; }
  const choisi = sels.length === 1 && trouve(sel), sien = choisi && choisi !== S && choisi !== doc.body && S.contains(choisi) && choisi.contains(vise) && !mediaDeFond(choisi) && !estSep(choisi);      // un objet ou une zone déjà choisis : c'est eux qu'on pousse
  const el = sien ? choisi : t && t !== S && t !== doc.body && estFeuille(t) && !mediaDeFond(t) && !estSep(t) && !estFond(t) ? t : null;
  const g = el && Groupes.bloc(el); return { S, el, y: g ? union(Groupes.membres(g).map(s => rectPage(trouve(s)))).t : el ? rectPage(el).t : e.clientY + win.scrollY };
}

/* ---------- ce qui est de part et d'autre ---------- */
function boiteVisible(x) {            // une boîte qu'on voit (un cadre, un fond) : elle s'étire avec ce qu'elle contient
  const c = win.getComputedStyle(x);
  return !/^rgba\(.*, 0\)$|^transparent$/.test(c.backgroundColor) || c.backgroundImage !== "none" || c.boxShadow !== "none" || c.clipPath !== "none" || c.overflowY !== "visible" || ["Top", "Bottom", "Left", "Right"].some(k => parseFloat(c["border" + k + "Width"]) > 0);
}
function decorPlein(x, S, cs) {       // un calque posé sur toute la section, sans rien dedans qu'on puisse choisir : il suit la section de lui-même
  if (cs.position !== "absolute") return false;
  const r = x.getBoundingClientRect(), s = S.getBoundingClientRect(); if (r.width < s.width * 0.95 || r.height < s.height * 0.95) return false;
  return ![x, ...x.querySelectorAll("*")].some(e => (texteDirect(e) || MEDIA.test(e.tagName)) && !mediaDeFond(e) && !bruit(e));
}
function partage(S, y, grandit, laisse) {     // les objets qui partent (sous la coupure, ou traversés par elle), ceux qui restent, et les boîtes qu'elle traverse ; laisse (⌥) : ce qui est traversé reste
  const dessous = [], restent = [], boites = [], coupes = [], tenues = [];
  const range_ = (x, r, dedans) => {
    if (x === grandit) restent.push(x);
    else if (grandit && x.contains(grandit)) { entre(x); if (boiteVisible(x)) boites.push(x); }
    else if (r.t >= y - 1) dessous.push(x); else if (r.b <= y + 1) restent.push(x);
    else if (dedans) dedans();
    else if (grandit || laisse || verrou(selecteur(x)) || (x.tagName !== "MEP-A" && x.offsetHeight >= S.offsetHeight * 0.9)) restent.push(x);      // une image en colonne, aussi haute que sa section, s'étire avec elle
    else coupes.push(x);
  };
  const entre = p => [...p.children].forEach(x => {
    if (bruit(x) || estSep(x) || estFond(x) || mediaDeFond(x)) return;
    const cs = win.getComputedStyle(x); if (cs.display === "none" || cs.position === "fixed" || decorPlein(x, S, cs)) return;
    const r = rectPage(x); if (r.r - r.l < 1 || r.b - r.t < 1) { if (x.children.length && x.tagName !== "MEP-A") entre(x); return; }
    range_(x, r, x.tagName === "MEP-A" || x.ownerSVGElement || estFeuille(x) ? null : () => { const n = dessous.length, m = coupes.length, k = restent.length; entre(x); if (!boiteVisible(x)) return; if (dessous.length > n) boites.push(x); else tenues.push([x, coupes.slice(m).concat(restent.slice(k))]); });
  });
  entre(S);
  P.aj.forEach(a => { if (!a.libre || a.type === "separateur") return; const s = cleAjout(a), x = trouve(s); if (!x || S.contains(x) || zoneAccroche(s) !== S || FIXES[geoDe(s).fixe]) return; const r = rectPage(x); if (r.r - r.l > 0) range_(x, r); });
  const siens = new Map(), avec = x => siens.get(x) || [x], passe = (l, de, vers) => l.forEach(x => { const i = de.indexOf(x); if (i >= 0) vers.push(...de.splice(i, 1)); });      // siens : ce qui bouge d'un bloc avec un objet, son groupe
  const parGroupe = new Map(); [...dessous, ...coupes, ...restent].forEach(x => { const id = Groupes.bloc(x); if (id && !(grandit && Groupes.bloc(grandit) === id)) parGroupe.set(id, (parGroupe.get(id) || []).concat(x)); });
  parGroupe.forEach(l => {            // un groupe que la coupure traverse
    l.forEach(x => siens.set(x, l)); if (!l.some(x => restent.includes(x)) || l.every(x => restent.includes(x))) return;
    if (grandit || laisse || l.some(x => verrou(selecteur(x)))) { passe(l, dessous, restent); passe(l, coupes, restent); } else { passe(l, dessous, coupes); passe(l, restent, coupes); }
  });
  const traverses = coupes.slice(), entoure = (x, z) => { const a = rectPage(x), b = rectPage(z); return x !== z && a.l <= b.l + 2 && a.r >= b.r - 2 && a.t <= b.t + 2 && a.b >= b.b - 2; };
  for (let x; (x = traverses.find(x => restent.some(z => entoure(x, z))));) { const l = avec(x).slice(); passe(l, traverses, restent); passe(l, dessous, restent); }      // un cadre, un fond posé derrière quelque chose qui reste : il reste aussi, avec son groupe
  if (traverses.length) {
    dessous.push(...traverses); dessous.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1);
    tenues.forEach(([b, l]) => { if (l.some(x => traverses.includes(x))) boites.push(b); }); boites.sort((a, b) => a.contains(b) ? 1 : b.contains(a) ? -1 : 0);
  }
  return { dessous, restent, boites, traverses };
}
function placeLibre(S, C, grandit, suivent) { // de combien on peut remonter : libre, ce qui est dessous, sans rien recouvrir ; boites, chaque boîte et la section, sans rien laisser dépasser
  const bas = rectPage(S), R = new Map([...C.dessous, ...C.restent, ...C.boites].map(x => [x, rectPage(x)])), boites = new Map(); let l = bas.b - bas.t - 20;
  C.dessous.forEach(x => { const a = R.get(x); l = Math.min(l, a.t - bas.t);
    C.boites.forEach(b => { if (b.contains(x)) l = Math.min(l, a.t - R.get(b).t); });
    C.restent.forEach(z => { const b = R.get(z); if (z !== grandit && b.b <= a.t + 1 && Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1) l = Math.min(l, a.t - b.b); }); });
  if (grandit) l = Math.min(l, (grandit.offsetHeight - 8) * zoomDe(grandit));
  [...C.boites, S].forEach(b => { const q = b === S ? bas : R.get(b); let m = q.b - q.t - 8;
    C.restent.forEach(z => { const k = R.get(z); if (z === grandit || !(b === S || b.contains(z)) || k.b > q.b + 1) return; m = Math.min(m, suivent.has(z) ? k.b - k.t - suivent.get(z) : q.b - k.b); });
    boites.set(b, Math.max(0, Math.floor(m))); });
  if (!C.dessous.length && !grandit) l = Math.min(l, boites.get(S));
  return { libre: Math.max(0, Math.floor(l)), boites };
}

/* ---------- pousser ---------- */
function preparePousse(S, y, o) {     // o : { bord (étirer la section seule), grandit (l'objet qui s'agrandit) }. Rend { va(dy), fin(), renonce(), libre }
  o = o || {}; const C = partage(S, o.bord ? Infinity : y, o.grandit, o.laisse), avant = new Map(), depuis = new Map(), recettes = {};
  let apres = S.nextElementSibling; while (apres && (bruit(apres) || !apres.offsetHeight || /^(absolute|fixed)$/.test(win.getComputedStyle(apres).position))) apres = apres.nextElementSibling;      // la section suivante
  const tous = new Set([...C.dessous, ...C.restent, ...C.boites, S, ...(o.grandit ? [o.grandit] : []), ...(apres ? [apres] : [])]);
  const h0 = new Map([S, ...C.boites, ...(o.grandit ? [o.grandit] : [])].map(x => [x, x.offsetHeight])), marge = new Map(C.dessous.map(x => [x, parseFloat(win.getComputedStyle(x).marginTop) || 0]));
  const garde_ = s => { if (!avant.has(s)) avant.set(s, P.el[s] ? JSON.stringify(P.el[s]) : null); return geoDe(s, true); };
  const remet = () => avant.forEach((v, s) => { if (v == null) delete P.el[s]; else P.el[s] = JSON.parse(v); });
  const cale = () => { remet(); rendu(); tous.forEach(x => depuis.set(x, rectPage(x))); };      // la place de départ, relue à chaque mouvement : ce que la page anime d'elle-même ne se prend pas pour un déplacement
  const bouge = x => rectPage(x).t - depuis.get(x).t - (x === apres ? 0 : rectPage(S).t - depuis.get(S).t),      // compté depuis le haut de la section : une fenêtre surgissante, au milieu de l'écran, remonte en grandissant
    allonge = x => { const a = rectPage(x), b = depuis.get(x); return a.b - a.t - (b.b - b.t); };
  const vide = S.tagName !== "MEP-S" && !C.dessous.length && !C.restent.length && fondsDe(S).length > 0;      // une bande d'image : sa hauteur se note comme avec sa poignée
  const pose = (U, dy) => {
    remet();
    U.forEach(u => {
      const g = garde_(u.s), d = pour(u.x, dy), z = zoomDe(u.x);      // z : réduit pour la tablette, il se règle dans son échelle à lui
      if (u.k === "y") { g.y = Math.round((g.y || 0) + dy / z); if (!g.y) delete g.y; }
      else if (u.k === "mt") g.mt = Math.round(marge.get(u.x) + u.c + dy);
      else if (u.k === "bande") poseHauteurBande(S, h0.get(S) + d);
      else if (u.k === "pb") g.pb = Math.max(0, Math.round(u.pb + d));
      else { const H = Math.max(8, Math.round(h0.get(u.x) + (u.c + d) / z)); if (u.k === "minh") g.minh = H; else { g.h = H; delete g.hv; if (g.hp) g.hl = u.x.offsetWidth; if (g.minh != null || u.min > H) g.minh = H; } }
    });
    rendu();
  };
  let L = { libre: 1e6, boites: new Map() }; const pour = (x, dy) => L.boites.has(x) ? Math.max(dy, -L.boites.get(x)) : dy;      // une boîte que son contenu retient remonte moins que ce qui est dessous
  const juste = (v, dy) => Math.abs(v - dy) <= 0.6;
  function apprend(dy) {              // comment pousser d'ici : le plus souvent un seul réglage déplace toute la suite
    cale(); const U = [], unite = (x, k, plus) => Object.assign({ x, s: selecteur(x), k, c: 0 }, plus);
    if (o.grandit && !hautAuto(ajoutDe(selecteur(o.grandit)))) U.push(unite(o.grandit, "h", { min: parseFloat(win.getComputedStyle(o.grandit).minHeight) || 0 }));
    const flux = [];
    C.dessous.forEach(x => { const c = win.getComputedStyle(x); if (x.tagName === "MEP-A" || /^(absolute|fixed)$/.test(c.position)) U.push(unite(x, "y")); else flux.push([x, c.display !== "inline"]); });
    flux.forEach(([x, marges]) => {
      pose(U, dy); const v = bouge(x); if (juste(v, dy)) return;      // déjà poussé par celui d'avant
      if (marges) {
        const u = unite(x, "mt"); U.push(u); pose(U, dy); let w = bouge(x);
        for (let i = 0; i < 2 && !juste(w, dy); i++) { u.c += dy - w; pose(U, dy); w = bouge(x); }      // la marge du dessus en cachait une part
        if (juste(w, dy)) return; U.pop();
      }
      U.push(unite(x, "y"));
    });
    [...C.boites, S].forEach(x => {
      const d = pour(x, dy); pose(U, dy); if (juste(allonge(x), d)) return;
      const cs = win.getComputedStyle(x), g = geoDe(selecteur(x)), min = parseFloat(cs.minHeight) || 0, pb = parseFloat(cs.paddingBottom) || 0;
      const essais = x === S && vide ? ["bande"] : x.tagName === "MEP-S" || g.h != null ? ["h"] : dy > 0 ? ["minh", "h"] : ["minh", "pb", "h"];
      for (const k of essais) {
        const u = unite(x, k, { min, pb }); if (k === "pb" && pb < 1) continue;
        U.push(u); pose(U, dy); const w = allonge(x); if (juste(w, d)) return;
        if (k !== "pb" && k === essais[essais.length - 1]) { u.c = d - w; return; }
        if (!(k === "minh" && dy < 0 && min > 0)) U.pop();      // une hauteur minimale du gabarit : elle a cédé, le reste se prend ailleurs
      }
    });
    return U;
  }
  const suivent = new Map(), recette = dy => { const k = dy > 0 ? "p" : "n"; return recettes[k] || (recettes[k] = apprend(dy > 0 ? 24 : Math.min(-1, Math.max(-24, -Math.max(L.libre, 4))))); };
  if (!vide && C.restent.length) {    // ce qui prend de lui-même la hauteur de la section (une image en colonne) ne la retient pas
    pose(recette(1), 24); C.restent.forEach(x => { if (x !== o.grandit && allonge(x) > 1) suivent.set(x, Math.max(40, parseFloat(win.getComputedStyle(x).minHeight) || 0)); });
    remet(); rendu();
  }
  L = placeLibre(S, C, o.grandit, suivent); const libre = L.libre;
  let sens = "";
  const K = {
    S, y, libre, suite: dy => pour(S, dy), bord: !!o.bord, haut: h0.get(S) * zoomDe(S), n: C.dessous.length,
    va(dy) {
      if (!dy) { remet(); rendu(); sens = ""; return; }
      sens = dy > 0 ? "p" : "n"; const U = recette(dy); cale(); pose(U, dy);
      ["minh", "h"].forEach(k => { let n = 0; [...C.boites, S].forEach(x => { const d = pour(x, dy) - allonge(x); if (Math.abs(d) <= 0.6 || (x === S && vide)) return; const g = garde_(selecteur(x)), H = Math.max(8, Math.round(h0.get(x) + pour(x, dy) / zoomDe(x))); g.minh = H; if (k === "h" || g.h != null) { g.h = H; delete g.hv; } n++; }); if (n) rendu(); });      // une hauteur minimale du gabarit, atteinte en route
      const suit = o.grandit && o.grandit !== S ? [o.grandit] : []; let n = 0;      // ce qui s'écarte encore (un objet calé au milieu ou en bas de sa section) est remis à sa place
      [[C.dessous, dy], [[...C.restent.filter(x => x !== o.grandit), ...suit], 0]].forEach(([l, v]) => l.forEach(x => { const d = Math.round(v - bouge(x)); if (!d) return; const g = garde_(selecteur(x)); g.y = Math.round((g.y || 0) + d / zoomDe(x)); if (!g.y) delete g.y; n++; }));
      if (n) rendu();
      const e = apres ? pour(S, dy) - bouge(apres) : 0; if (Math.abs(e) > 0.6) { const g = garde_(selecteur(S)); g.mb = Math.round(Math.max(parseFloat(win.getComputedStyle(S).marginBottom) || 0, parseFloat(win.getComputedStyle(apres).marginTop) || 0) + e); rendu(); }      // une marge du bas que la hauteur fixée retient à l'intérieur
    },
    fin() { const l = [...avant.keys()].filter(s => estAjout(s) && trouve(s)); if (sens && accroches(l)) rendu(); valide(); peint(); },
    renonce() { remet(); rendu(); peint(); },
  };
  return K;
}
const borneP = (K, dy, e) => { if (e.shiftKey) dy = Math.round(dy / 10) * 10; return Math.round(Math.max(e.metaKey || e.ctrlKey ? 20 - K.haut : -K.libre, dy)); };
const motP = (K, dy) => `${dy > 0 ? "+" : dy < 0 ? "−" : ""}${Math.abs(dy)} px · section ${Math.round(K.S.offsetHeight)} px${dy < 0 && dy === -K.libre ? " · au plus haut (⌘ : encore)" : ""}`;

/* ---------- la souris ---------- */
function poussePresse(e) {            // un appui dans la page, l'outil « Pousser » en main
  const L = ouPousser(e); if (!L) { choisit(null); return; }
  if (L.non) { dit(L.non); return; }
  L.laisse = e.altKey; poussee = { L, t: cible(e), y0: e.clientY, sy: win.scrollY, dy: 0, K: null };
}
function pousseBouge(e) {
  if (!poussee) { const L = ouPousser(e); ligneP = L && !L.non ? L : null; if (ligneP) { L.laisse = e.altKey; L.part = L.bord ? null : partage(L.S, L.y, null, L.laisse); } survol = ligneP && ligneP.el && ligneP.el !== trouve(sel) ? ligneP.el : null; return; }
  const p = poussee, d = e.clientY - p.y0 + win.scrollY - p.sy;
  if (!p.K) { if (Math.abs(d) < 3) return; survol = null; tientPage(); p.K = preparePousse(p.L.S, p.L.y, p.L); }
  const dy = borneP(p.K, d, e); if (dy !== p.dy) { p.dy = dy; p.K.va(dy); champs(); }
  const f = frame.getBoundingClientRect(), s = scene.getBoundingClientRect(); bulle = { x: f.left - s.left + e.clientX * zoom, y: f.top - s.top + e.clientY * zoom, t: motP(p.K, dy) };
}
function pousseLache() {
  const p = poussee; if (!p) return; poussee = null; bulle = null; ligneP = null;
  if (p.K) { p.K.fin(); rendPage(); } else choisit(p.L.bord ? p.L.S : p.t === doc.body || p.t === doc.documentElement ? null : p.t, false, true);      // un simple clic choisit, comme « Libre »
}
function pousseRenonce() { const p = poussee; if (!p) return false; poussee = null; bulle = null; if (p.K) { p.K.renonce(); rendPage(); } return true; }
function tirePousse(ev, e) {          // la poignée du bas de l'objet choisi
  if (ev.button) return;
  const S = e.tagName === "MEP-S" ? e : e.tagName === "MEP-A" ? zoneAccroche(sel) : bandeDe(e) || sectionDe(e); if (!S || S === doc.body) return;
  const seule = S === e || bandeDe(e) === S, K = preparePousse(S, seule ? rectPage(S).b : rectPage(e).b, seule ? { bord: true } : { grandit: e }); let dy = 0;
  geste(ev, (dx, d, m) => { dy = borneP(K, d / zoom, m); K.va(dy); champs(); const q = sourisScene(m); bulle = { x: q.x, y: q.y, t: motP(K, dy) }; }, () => K.fin());
}

/* ---------- ce qu'on voit ---------- */
function peintLigneP() {              // la coupure, et l'espace qu'elle ouvre (ou reprend)
  const L = poussee ? poussee.L : ligneP; if (!L || !L.S.isConnected) return;
  const r = rectPage(L.S), dy = poussee ? poussee.dy : 0, a = versScene(r.l, L.y), b = versScene(r.r, L.y + dy), d = document.createElement("div");
  d.className = "pousse" + (L.bord ? " bord" : "") + (dy ? " va" : ""); d.style.cssText = `left:${a.x}px;top:${Math.min(a.y, b.y)}px;width:${b.x - a.x}px;height:${Math.abs(b.y - a.y)}px`;
  if (!poussee) {
    d.innerHTML = `<b>${L.bord ? "↕ Étirer cette section" : "↕ Pousser tout ce qui est dessous" + (L.laisse ? ", sans ce que la ligne traverse" : L.part && L.part.traverses.length ? " · ⌥ : laisser en place ce que la ligne traverse" : "")}</b>`;
    if (L.part) L.part.dessous.filter(x => x.isConnected).slice(0, 80).forEach(x => {      // ce qui va partir, entouré
      const q = rectPage(x), m = versScene(q.l, q.t), n = versScene(q.r, q.b), c = document.createElement("div");
      c.className = "pousse-part" + (L.part.traverses.includes(x) ? " traverse" : ""); c.style.cssText = `left:${m.x}px;top:${m.y}px;width:${n.x - m.x}px;height:${n.y - m.y}px`; calque.appendChild(c);
    });
  }
  if (dy < 0) d.classList.add("remonte");
  calque.appendChild(d);
}
const signeLigneP = () => outil !== "pousser" ? 0 : poussee ? [poussee.L.y, poussee.dy, win.scrollY] : ligneP ? [ligneP.y, !!ligneP.bord, !!ligneP.laisse, win.scrollY] : 0;

/* ---------- le clavier ---------- */
function pousseClavier(e) {
  if (e.key === "Escape" && pousseRenonce()) return true;
  const v = { ArrowUp: -1, ArrowDown: 1 }[e.key], g = v && Groupes.exact(), el = v && (g || sels.length === 1) && trouve(sel); if (!el || el === doc.body || estSep(el) || FIXES[geo().fixe]) return false;
  const S = el.tagName === "MEP-A" ? zoneAccroche(sel) : bandeDe(el) || sectionDe(el); if (!S || S === doc.body || tientEcran(S)) return false;
  const bord = !g && (S === el || bandeDe(el) === S), K = preparePousse(S, bord ? rectPage(S).b : g ? union(sels.map(s => rectPage(trouve(s)))).t : rectPage(el).t, { bord }), dy = Math.max(-K.libre, v * ((e.shiftKey ? OPT.pas10 : OPT.pas) || 1));
  if (dy) { K.va(dy); K.fin(); } else dit("Rien à reprendre au-dessus : l'objet touche déjà ce qui le précède");
  return true;
}
