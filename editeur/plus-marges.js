/* Origami Atelier : les marges du site, en option (rien ne s'en montre tant qu'on ne les allume pas : Maj+M, le bouton 📏, « Options », ou le groupe
   « Marges du site » du volet quand rien n'est choisi).
   Deux lignes en pointillés, à gauche et à droite du milieu de la page, à la largeur qu'on choisit. Les objets s'y aimantent quand on les déplace ou
   qu'on les redimensionne (aimantsRegles, regles.js), et un trait orange, sur la ligne, signale le texte ou le bouton qui en sort. Un objet se pose
   quand même où l'on veut : « C'est voulu » fait taire l'avertissement pour lui (P.el[s].hm).
   Comme les repères, les lignes sont des aides de travail, gardées sur cet ordinateur (RG), par version du site et par appareil.
   Dans ce fichier aussi, le volet des sections « pleine largeur, avec marge » ; leur CSS est dans plus-place.js. */
"use strict";
const MARGES0 = { d: { l: 980, m: 20 }, t: { l: 0, m: 24 }, m: { l: 0, m: 16 } };      // l : la largeur du milieu (0 : toute la page, moins les marges) ; m : ce qui reste au moins de chaque côté
const Marges = (() => {
  const LUS = /^(texte|bouton|formulaire|accordeon|onglets|rebours|reseaux|partage|blocs|tableau|son|cp-(glitch|annote|machine|compteur|brouille|penche))$/;      // ce qui se lit ou se clique ; une image, une galerie, un bandeau vont souvent d'un bord à l'autre
  const ZONES = /^(HEADER|FOOTER|MAIN|NAV|SECTION|ARTICLE|BODY|MEP-S|MEP-F)$/, JEU = 1.5;
  let vues = [], cleVues = "", refVues = null, attend = 0, choisis = [], sigChoisis = "", attendC = 0;

  /* ---------- les deux lignes ---------- */
  function reglage(creer) {            // pour la version et l'appareil en cours
    let v = RG.margesQ[version];
    if (!v || typeof v !== "object") { if (!creer) return MARGES0[appareil]; v = RG.margesQ[version] = {}; }
    if (!v[appareil] || typeof v[appareil] !== "object") { if (!creer) return MARGES0[appareil]; v[appareil] = copie(MARGES0[appareil]); }
    return v[appareil];
  }
  function bornes() {                  // dans la page d'aujourd'hui : { g, d, l }
    const r = reglage(), W = largePage(), m = Math.min(W / 2 - 20, Math.max(0, +r.m || 0)), l = Math.min(W - 2 * m, +r.l > 0 ? Math.max(40, +r.l) : Infinity);
    return { g: (W - l) / 2, d: (W + l) / 2, l };
  }
  const la = () => !!RG.marges && !!doc && !!doc.body && mode === "edit" && !jadis && !fenId;      // une fenêtre surgissante tient à l'écran, pas à la page
  const aimants = () => la() ? [bornes()].flatMap(b => [b.g, b.d]).map(x => ({ l: x, r: x, t: 0, b: 0, axe: "x", fort: true })) : [];

  /* ---------- ce qui en sort ---------- */
  function lecture(e, garde) {         // le cadre de ce qui se lit et se clique dans e, dans la page : ses lettres, ses boutons, ses cases. Un titre centré dans un bloc large n'en occupe que le milieu. garde : ne compter que ce qu'elle accepte
    let r = null; const prend = q => { if (q.width > 1 && q.height > 1 && q.left > -5000) r = r ? { l: Math.min(r.l, q.left), r: Math.max(r.r, q.right), t: Math.min(r.t, q.top), b: Math.max(r.b, q.bottom) } : { l: q.left, r: q.right, t: q.top, b: q.bottom }; };
    // (à des milliers de pixels à gauche : ce que la page tient caché, comme la case anti-robots d'un formulaire)
    const type = e.tagName === "MEP-A" ? e.getAttribute("data-type") : "", peint = x => { const c = win.getComputedStyle(x); return parseFloat(c.borderLeftWidth) > 0 || c.backgroundImage !== "none" || !/^(transparent|rgba\(\d+, \d+, \d+, 0\))$/.test(c.backgroundColor); };
    if (type === "bouton" || (/^(A|BUTTON)$/.test(e.tagName) && peint(e))) prend(rectNet(e));
    const w = doc.createTreeWalker(e, 4), p = doc.createRange();
    for (let n; (n = w.nextNode());) {
      if (!n.data.trim()) continue; const h = n.parentElement, d = h.closest("details:not([open])");
      if (garde && !garde(h)) continue;
      if ((d && e.contains(d) && !h.closest("summary")) || h.closest("style,script,template,option,mep-c") || win.getComputedStyle(h).visibility === "hidden") continue;      // ce qui est replié garde parfois des rectangles
      p.selectNodeContents(n); for (const q of p.getClientRects()) prend(q);
    }
    e.querySelectorAll("button,input:not([type=hidden]),select,textarea,audio" + (/^(reseaux|partage)$/.test(type) ? ",a" : "")).forEach(x => { if (win.getComputedStyle(x).visibility !== "hidden" && (!garde || garde(x))) prend(x.getBoundingClientRect()); });
    return r && { l: r.l + win.scrollX, r: r.r + win.scrollX, t: r.t + win.scrollY, b: r.b + win.scrollY };
  }
  const bouge = s => { const it = P.el[s], g = it ? geoVu(s) : {}; return !!it && (["x", "w", "sc", "rot", "fs", "ml", "mr", "pl", "pr"].some(k => g[k]) || (it.c && it.c.html != null)); };      // un élément du gabarit auquel on a touché ; les autres sont où le gabarit les a voulus
  function concerne(s, e) {
    const a = ajoutDe(s); if (Pareils.est(s) || geoVu(s).hide) return false;
    if (a ? !LUS.test(a.type) : ZONES.test(e.tagName) || e === sectionDe(e) || !bouge(s) || estSepSite(e)) return false;
    for (let p = e; p && p !== doc.body; p = p.parentElement) { const c = win.getComputedStyle(p); if (c.position === "fixed" || c.display === "none" || p.tagName === "MEP-F") return false; }
    return true;
  }
  function sortie(s, B) {              // { s, r, g, d } : de combien il passe à gauche (g) et à droite (d) ; rien quand il tient entre les lignes
    const e = trouve(s); if (!e || !concerne(s, e)) return null; const r = lecture(e); if (!r) return null;
    const g = B.g - r.l, d = r.r - B.d; return g <= JEU && d <= JEU ? null : { s, r, g: g > JEU ? Math.round(g) : 0, d: d > JEU ? Math.round(d) : 0 };
  }
  const voulu = s => !!(P.el[s] && P.el[s].hm);
  function releve() {                  // toute la page
    const B = bornes(), R = [];
    P.aj.map(cleAjout).concat(Object.keys(P.el).filter(s => !estAjout(s) && !estSection(s) && s !== "body" && bouge(s))).forEach(s => { const x = voulu(s) ? null : sortie(s, B); if (x) R.push(x); });
    return R.sort((x, y) => x.r.t - y.r.t);
  }
  function suit() {                    // à chaque image, tant que les lignes se montrent : ce qui est choisi se mesure tout de suite, le reste un instant après le dernier geste
    const B = bornes(), cle_ = [version, page, appareil, B.g, B.d, hautPage(), RG.avert].join();
    if (!RG.avert) { if (vues.length || choisis.length) { vues = []; choisis = []; } cleVues = sigChoisis = ""; refVues = null; return; }
    if (cle_ !== cleVues || refVues !== dernier) { cleVues = cle_; refVues = dernier; clearTimeout(attend); attend = setTimeout(() => { if (!la() || !RG.avert) return; vues = releve(); montreListe(); }, 160); }
    const es = sels.slice(0, 20).map(s => [s, trouve(s)]).filter(x => x[1]);
    const sg = JSON.stringify([cle_, es.map(([s, e]) => { const r = e.getBoundingClientRect(); return [s, Math.round((r.left + win.scrollX) * 2), Math.round((r.top + win.scrollY) * 2), Math.round(r.width * 2), Math.round(r.height * 2), voulu(s), enTexte ? e.textContent.length : 0]; })]);
    if (sg !== sigChoisis) { sigChoisis = sg; choisis = es.map(([s]) => sortie(s, B)).filter(Boolean); montreNote(); }
  }
  function signale() {                 // les traits à montrer : ceux des objets choisis, tels qu'ils sont à l'instant, et ceux des autres
    const dedans = depart ? sels.map(trouve).filter(Boolean) : [];      // pendant un geste, ce que contient la boîte ou la zone qu'on tient n'est plus où on l'a mesuré
    return choisis.filter(x => !voulu(x.s)).concat(vues.filter(x => !sels.includes(x.s) && !voulu(x.s) && !dedans.some(e => e.contains(trouve(x.s)))));
  }
  function aMontrer() {                // pour jalonsAJour (regles.js) : { B, L }, ou rien
    if (!la()) { if (vues.length || choisis.length) { vues = []; choisis = []; cleVues = sigChoisis = ""; refVues = null; } return null; }
    suit(); return { B: bornes(), L: signale().map(x => ({ t: x.r.t, b: x.r.b, g: x.g, d: x.d, ici: sels.includes(x.s) })) };
  }
  function dessine(M, ox, oy, haut, h) {      // ox, oy : où est le coin de la page dans la scène ; haut, h : ce qu'on voit de la page
    const plus = (classe, css) => { const d = document.createElement("i"); d.className = classe; d.style.cssText = css; voileJalons.appendChild(d); };
    [["g", M.B.g], ["d", M.B.d]].forEach(([c, x]) => plus("marge " + c, `left:${ox + x * zoom}px;top:${haut}px;height:${h}px`));
    M.L.forEach(y => [["g", M.B.g], ["d", M.B.d]].forEach(([c, x]) => {
      if (!y[c]) return; const a = Math.max(haut, oy + y.t * zoom), b = Math.min(haut + h, oy + y.b * zoom); if (b - a < 1) return;
      plus("marge-sort " + c + (y.ici ? " ici" : ""), `left:${ox + x * zoom}px;top:${a}px;height:${Math.max(6, b - a)}px`);
    }));
  }

  /* ---------- le mot dans le volet de l'objet ---------- */
  const combien = x => [x.g ? `la marge de gauche de ${x.g} px` : "", x.d ? `la marge de droite de ${x.d} px` : ""].filter(Boolean).join(" et ");
  function corpsNote() {
    if (!la() || !RG.avert || !choisis.length) return "";
    const x = choisis.reduce((m, y) => ({ g: Math.max(m.g, y.g), d: Math.max(m.d, y.d) }), { g: 0, d: 0 }), n = choisis.length, tous = choisis.every(y => voulu(y.s));
    if (tous) return `<p>Hors des marges du site : c'est voulu.</p><div class="outils">${bouton("margeVoulu", "Le signaler de nouveau")}</div>`;
    return `<p><b>${n > 1 ? "Ils dépassent" : "Dépasse"}</b> ${combien(x)}.</p><div class="outils">${bouton("margeRamene", "Ramener")}${bouton("margeVoulu", "C'est voulu", ' title="Ne plus le signaler. L\'objet reste où il est"')}</div>`;
  }
  const note = () => { const c = corpsNote(); return `<div id="mg-note"${c ? "" : " hidden"}${/c'est voulu\./.test(c) ? ' class="calme"' : ""}>${c}</div>`; };      // dans le volet d'un objet (peint, panneau.js)
  function montreNote() {              // le mot suit l'objet pendant qu'on le glisse, sans repeindre le volet
    const d = document.getElementById("mg-note"); if (!d) return; const c = corpsNote(); if (d.dataset.vu === c) return;
    d.dataset.vu = c; d.hidden = !c; d.classList.toggle("calme", /c'est voulu\./.test(c)); d.innerHTML = c; d.querySelectorAll("[data-act]").forEach(b => { b.onclick = ev => FAITS[b.dataset.act](ev); });
  }

  /* ---------- le volet, quand rien n'est choisi ---------- */
  const nomVu = s => (P.el[s] && P.el[s].alias) || etiquette(trouve(s));
  const ligne = (x, i) => `<button data-mgv="${i}" title="Le choisir"><span>${esc(String(nomVu(x.s)).slice(0, 34))}</span><small>${[x.g ? "◂ " + x.g : "", x.d ? x.d + " ▸" : ""].filter(Boolean).join(" · ")} px</small></button>`;
  function corpsListe() {
    if (!RG.avert) return ""; const n = vues.length;
    return n ? `<h3>${n > 1 ? n + " objets en sortent" : "Un objet en sort"}</h3><div class="mg-liste">${vues.slice(0, 12).map(ligne).join("")}</div>${n > 12 ? `<p class="petit">Et ${n - 12} autre${n > 13 ? "s" : ""}, plus bas dans la page.</p>` : ""}` : `<p class="petit">Tous les textes et les boutons posés ici tiennent entre les lignes.</p>`;
  }
  function montreListe() { sigJalons = "?"; const d = document.getElementById("mg-vues"); if (!d) return; const c = corpsListe(); if (d.dataset.vu === c) return; d.dataset.vu = c; d.innerHTML = c; brancheListe(d); }
  const brancheListe = d => d.querySelectorAll("[data-mgv]").forEach(b => { b.onclick = () => { const x = vues[+b.dataset.mgv], e = x && trouve(x.s); if (!e) return; choisit(e, false, true); montre(e); }; });
  function groupe_() {
    const r = reglage(), ou = NOMS_APPAREIL[appareil], oui = !!RG.marges;
    const coche = (k, t, v, aide) => `<div class="rang seul"${aide ? ` title="${esc(aide)}"` : ""}><label><input type="checkbox" data-rg="${k}"${v ? " checked" : ""}> ${t}</label></div>`;
    const nb = (k, t, v, ph, aide) => `<div class="rang" title="${esc(aide)}"><label>${t}</label><div class="duo"><input type="number" data-mgq="${k}" value="${v}" min="0" placeholder="${ph}"><span class="petit">px</span></div></div>`;
    const faits = appareil === "d" ? [["980", "980", "La largeur du milieu, dans Wix"], ["1080", "1080", ""], ["1200", "1200", ""]] : appareil === "t" ? [["-16", "16", "16 px de chaque côté"], ["-24", "24", "24 px de chaque côté"], ["-40", "40", "40 px de chaque côté"]] : [["-12", "12", "12 px de chaque côté"], ["-16", "16", "16 px de chaque côté"], ["-24", "24", "24 px de chaque côté"]];
    const choisi = x => (x > 0 ? +r.l === x : !+r.l && +r.m === -x);
    return groupe("sitemarges", "Marges du site", `${coche("marges", 'Montrer les marges <span class="petit">(Maj+M)</span>', oui)}
      <p class="petit">Deux lignes en pointillés, de chaque côté du milieu de la page. Elles ne paraissent jamais sur le site, et un objet se pose toujours où l'on veut, même en dehors.</p>
      ${oui ? `${nb("l", "Largeur du milieu", r.l || "", "toute", "Ce qui sépare les deux lignes. Vide : toute la page, moins les marges ci-dessous")}${nb("m", "De chaque côté, au moins", r.m, "0", "Sur un écran plus étroit que le milieu, ce qui reste à gauche et à droite")}
      <div class="rang"><label>Toutes faites</label><div class="segs">${faits.map(x => `<button data-mgp="${x[0]}" title="${esc(x[2] || `Un milieu de ${x[1]} px`)}"${choisi(+x[0]) ? ' class="on"' : ""}>${x[1]}</button>`).join("")}<button data-mgp="page" title="La largeur où se tiennent déjà les textes de cette page">Comme la page</button></div></div>
      <p class="petit">Ces mesures valent pour toutes les pages de cette version du site, sur ${ou}.</p>
      ${coche("rep", "Les objets s'y aimantent", RG.rep, "Comme aux repères et à la grille. ⌘ enfoncé pendant qu'on glisse : sans aucun aimant")}
      ${coche("avert", "Signaler un texte ou un bouton qui en sort", RG.avert, "Un trait orange sur la ligne, à la hauteur de l'objet")}
      <div id="mg-vues">${corpsListe()}</div>` : ""}`, oui);
  }
  function branche() {                 // avec brancheRegles (regles.js), qui branche les cases communes (data-rg)
    const q = s => panneau.querySelectorAll(s), fini = () => { gardeRegles(); habilleRegles(); };
    q("[data-mgq]").forEach(i => { i.onchange = () => { const r = reglage(true), k = i.dataset.mgq; r[k] = Math.max(0, Math.round(+i.value) || 0); fini(); i.value = k === "l" && !r.l ? "" : r[k]; q("[data-mgp]").forEach(b => { const x = +b.dataset.mgp; b.classList.toggle("on", x > 0 ? +r.l === x : x < 0 && !+r.l && +r.m === -x); }); }; });
    q("[data-mgp]").forEach(b => { b.onclick = () => {
      const r = reglage(true), v = b.dataset.mgp;
      if (v === "page") { const l = commeLaPage(); if (!l) { dit("Cette page n'a pas encore de texte où prendre ses marges"); return; } r.l = l; r.m = Math.min(+r.m || 0, Math.max(0, Math.floor((largePage() - l) / 2))); dit(`Marges du site : ${l} px, la largeur des textes de cette page`); }
      else if (+v > 0) { r.l = +v; r.m = MARGES0[appareil].m; } else { r.l = 0; r.m = -v; }
      fini(); peint();
    }; });
    const d = document.getElementById("mg-vues"); if (d) { d.dataset.vu = corpsListe(); brancheListe(d); }
  }
  function commeLaPage() {             // la largeur où se tiennent les textes de la plupart des sections de la page
    const W = largePage(), L = [...doc.querySelectorAll("section,footer,mep-s,main>*")].filter(z => !z.closest("mep-f") && z.getBoundingClientRect().height > 30).map(z => lecture(z)).filter(Boolean).map(r => 2 * Math.max(W / 2 - r.l, r.r - W / 2)).filter(l => l > W * 0.15 && l <= W - 4).sort((a, b) => a - b);
    return L.length ? Math.min(Math.floor(W), Math.ceil(L[Math.floor(L.length / 2)] / 2) * 2) : 0;
  }

  /* ---------- ramener entre les lignes ---------- */
  function ramene() {
    const l = cibles(), B = bornes(), lit = () => union(l.map(s => lecture(trouve(s))).filter(Boolean)), r0 = l.length ? lit() : null; if (!r0) return;
    quitteSurvol("déplacer l'objet"); let r = r0;
    if (r.r - r.l > B.l + 1 && l.length === 1) {      // plus large que le milieu : son cadre prend cette largeur, et le texte s'y range autrement
      const s = l[0], e = trouve(s), R = rectPage(e), g = geoDe(s, true); rebase(s); g.w = Math.max(20, Math.floor(e.offsetWidth * B.l / Math.max(1, R.r - R.l))); rendu(); r = lit() || r;
    }
    const dx = r.r - r.l > B.l + 1 ? (B.g + B.d - r.l - r.r) / 2 : r.l < B.g ? B.g - r.l : r.r > B.d ? B.d - r.r : 0;
    l.forEach(s => { const g = geoDe(s, true), [x, y] = versPlace(trouve(s), dx, 0), n = v => Math.round(v * 10) / 10; g.x = n((g.x || 0) + x); if (y) g.y = n((g.y || 0) + y); });
    rendu(); if (accroches(l)) rendu(); valide(); peint();
    dit(r.r - r.l > B.l + 1 ? "Plus large que le milieu du site : au centre, il dépasse des deux côtés" : "Ramené entre les marges du site");
  }
  function laisse() {                  // « C'est voulu », ou l'inverse
    const l = choisis.map(x => x.s), tous = l.every(voulu); l.forEach(s => { const it = itemDe(s, true); if (tous) delete it.hm; else it.hm = 1; });
    valide(); sigChoisis = ""; sigJalons = "?"; peint();
  }

  /* ---------- une section « pleine largeur, avec marge » ---------- */
  const MODELES = {                    // [nom, réglages, coins, titre]
    toute: ["Toute la largeur", null, 0, "Elle va d'un bord à l'autre de l'écran"],
    petite: ["Petite marge", { x: 20 }, 0, "20 px de chaque côté, quel que soit l'écran"],
    grande: ["Grande marge", { x: 72 }, 0, "72 px de chaque côté"],
    milieu: ["Au milieu", { x: 20, l: "B" }, 0, "La largeur du milieu du site (« Marges du site »)"],
    carte: ["Carte", { x: 24, h: 24, b: 24 }, 28, "Détachée des bords et de ses voisines, aux coins arrondis"],
    bulle: ["Carte au milieu", { x: 20, l: "B", h: 24, b: 24 }, 36, "Une carte à la largeur du milieu du site"],
    barre: ["Barre flottante", { x: 24, l: 1200, h: 14, b: 14 }, 60, "Pour un en-tête : une barre aux bouts ronds, qui ne touche pas les bords"],
    haute: ["Collée en haut", { x: 24, b: 24 }, [0, 0, 32, 32], "Elle pend du haut de la page, arrondie en bas"],
  };
  const DESSIN = { toute: "0 0", petite: "0 4px", grande: "0 10px", milieu: "0 13px", carte: "5px 4px;border-radius:5px", bulle: "5px 12px;border-radius:7px", barre: "13px 5px;border-radius:9px", haute: "0 5px 8px;border-radius:0 0 7px 7px" };
  const faite = k => { const m = MODELES[k][1]; if (!m) return null; const o = Object.assign({}, m); if (o.l === "B") o.l = Math.round((RG.margesQ[version] && RG.margesQ[version].d && +RG.margesQ[version].d.l) || MARGES0.d.l); return o; };
  const coinsDits = c => JSON.stringify(c.rayons && c.rayons.some(v => v != null) ? c.rayons.map(v => v || 0) : +c.rayon || 0);
  const memes = (a, b) => ["x", "xt", "xm", "l", "h", "b"].every(k => (+((a || {})[k]) || 0) === (+((b || {})[k]) || 0));
  const choisieSection = c => Object.keys(MODELES).find(k => memes(mgsDe(c), faite(k)) && (k === "toute" || k === "petite" || k === "grande" || k === "milieu" || coinsDits(c) === JSON.stringify(MODELES[k][2]))) || "";
  /* Un texte ou un bouton que le bord de la section coupe : de combien, à gauche et à droite. Ce qu'une boîte de la section cache déjà d'elle-même
     (un bandeau qui défile, un diaporama) n'y compte pas. */
  function coupe(e) {
    const c = (P.el[sel] || {}).c; if (!e || !mgsDe(c) || (c.dep && c.dep !== "hidden")) return null;
    let entre = false; const nu = h => { for (let p = h; p && p !== e; p = p.parentElement) { const s = win.getComputedStyle(p); if (s.overflowX !== "visible" || s.position === "fixed" || +s.opacity === 0) return false; if (p.getAnimations().some(a => a.playState === "running")) { entre = true; return false; } } return true; };
    const r = lecture(e, nu), R = e.getBoundingClientRect(); if (entre) { clearTimeout(attendC); attendC = setTimeout(montreCoupe, 900); } if (!r) return null;      // ce qui est en train d'entrer dans la page se mesure une fois arrivé
    const g = Math.round(R.left + win.scrollX - r.l), d = Math.round(r.r - R.right - win.scrollX); return g > 2 || d > 2 ? { g: Math.max(0, g), d: Math.max(0, d) } : null;
  }
  const corpsCoupe = e => { const x = coupe(e); return x ? `<p><b>Du texte est coupé</b> au bord ${[x.g > 2 ? `gauche, de ${x.g} px` : "", x.d > 2 ? `droit, de ${x.d} px` : ""].filter(Boolean).join(", et au bord ")}.</p><div class="outils">${bouton("margeElargit", "Élargir la section", ' title="Juste de quoi tout montrer"')}${bouton("margeDepasse", "Le laisser dépasser")}</div>` : ""; };
  function montreCoupe() {             // pendant qu'un réglage de la section bouge
    const d = document.getElementById("mg-coupe"), e = d && trouve(sel); if (!e) return; const c = corpsCoupe(e); if (d.dataset.vu === c) return;
    d.dataset.vu = c; d.hidden = !c; d.innerHTML = c; d.querySelectorAll("[data-act]").forEach(b => { b.onclick = ev => FAITS[b.dataset.act](ev); });
  }
  panneau.addEventListener("input", ev => { if (/^c\.(mgs\.|rayon|dep)/.test((ev.target.dataset || {}).k || "")) requestAnimationFrame(montreCoupe); });
  function elargit() {                 // sa largeur maximum grandit, puis sa marge diminue, jusqu'à ce que rien ne soit plus coupé
    const c = itemDe(sel, true).c, m = c.mgs, W = largePage();
    for (let i = 0; i < 8; i++) {
      const e = trouve(sel), x = coupe(e); if (!x || !mgsDe(c)) break; const plus = x.g + x.d + 4;
      if (appareil === "m") { const v = mesuresMgs(m, "m").x; if (!v) break; m.xm = Math.max(0, Math.floor(v - Math.max(x.g, x.d) - 2)); }
      else { const v = mesuresMgs(m, appareil), k = appareil === "t" && m.xt != null ? "xt" : "x", large = v.l && v.l < W - 2 * v.x; if (large) { m.l = Math.ceil((v.l + plus) / 10) * 10; if (m.l >= W - 2 * v.x) delete m.l; } else if (v.x > 0) m[k] = Math.max(0, Math.floor(v.x - plus / 2)); else break; }
      rendu();
    }
    valide(); peint(); dit(coupe(trouve(sel)) ? "Même sur toute la largeur, ce texte passe le bord : il est à déplacer" : "La section s'est élargie juste assez pour tout montrer");
  }

  /* L'unité du gabarit : les copies du Wix mesurent tout en --u, un millième de la page (calc(min(var(--vw), 1265px) / 1265)). Une section étroite peut s'en
     donner une plus petite : tout ce qu'elle contient rétrécit d'autant, comme sur un écran plus étroit. */
  function unite() { const v = doc ? win.getComputedStyle(doc.documentElement).getPropertyValue("--u") : "", m = /min\([^,]+,\s*(\d+)px\s*\)\s*\/\s*(\d+)/.exec(v); return m && m[1] === m[2] ? +m[1] : 0; }
  function noteUnites() { let u; for (const s in P.el) { const m = (P.el[s].c || {}).mgs; if (m && m.u === undefined && !estSection(s) && (u = u === undefined ? unite() : u)) m.u = u; } }      // avant chaque rendu : d'office, tant qu'on n'a pas dit le contraire
  const peutMarge = (e, G) => !!e && (estSection(sel) ? !fenDe(sel) : G === "section" && e !== doc.body);
  function section(e, G, c) {          // le groupe « Largeur de la section », dans le volet d'une section
    if (!peutMarge(e, G)) return "";
    const m = c.mgs || {}, x = +m.x || 0, k = choisieSection(c);
    const coupee = corpsCoupe(e), suit = !estSection(sel) && mgsDe(c) && unite();
    return groupe("seclarge", "Largeur de la section", `<div class="al-choix mg-sec">${Object.keys(MODELES).map(q => `<button data-act="secMarge" data-v="${q}"${q === k ? ' class="on"' : ""} title="${esc(MODELES[q][3])}"><b><i style="inset:${DESSIN[q]}"></i></b><span>${MODELES[q][0]}</span></button>`).join("")}</div>
      <div id="mg-coupe" class="mg-mot"${coupee ? "" : " hidden"}>${coupee}</div>
      ${num("Marge de chaque côté", "c.mgs.x", { min: 0, max: 200, u: "px", ph: 0 })}${numTab("Marge", "c.mgs.xt", ["c.mgs.x", 0], { min: 0, max: 120, u: "px" })}${num("Marge, téléphone", "c.mgs.xm", { min: 0, max: 60, u: "px", ph: Math.min(MARGE_TEL, x), aide: "Vide : comme sur ordinateur, 12 px au plus" })}
      ${num("Largeur maximum", "c.mgs.l", { min: 320, max: 1900, pas: 10, u: "px", ph: "toute", aide: "Sur un écran plus large, elle ne grandit plus : elle reste au milieu" })}
      ${num("Écart au-dessus", "c.mgs.h", { min: 0, max: 200, u: "px" })}${num("Écart au-dessous", "c.mgs.b", { min: 0, max: 200, u: "px" })}${num("Coins arrondis", "c.rayon", { min: 0, max: 200, u: "px" })}
      ${suit ? cocheAct("margeUnite", +m.u > 0, "Réduire aussi son contenu, pour qu'il y tienne") : ""}
      <p class="petit">Autour, on voit le fond de la page. Ses ombres, sa bordure et ses coins suivent sa nouvelle largeur${estSection(sel) ? " ; sur téléphone, ses objets rétrécissent un peu avec elle" : ""}.</p>`, !!mgsDe(c));
  }
  const FAITS = {
    margeRamene: ramene, margeVoulu: laisse,
    margeElargit: elargit, margeDepasse: () => { ecrire("c.dep", "visible"); rendu(); valide(); peint(); },
    margeUnite: ev => { const oui = ev.currentTarget.checked; (sels.length ? sels : [sel]).forEach(s => { const m = itemDe(s, true).c.mgs; if (m) m.u = oui ? unite() : 0; }); rendu(); valide(); peint(); },
    secMarge: ev => {
      const k = ev.currentTarget.dataset.v, r = MODELES[k][2], n = faite(k);
      (sels.length ? sels : [sel]).forEach(s => {
        const c = itemDe(s, true).c, avant = choisieSection(c), nu = MODELES[avant] && MODELES[avant][2];      // les coins que le modèle d'avant avait posés s'en vont avec lui ; ceux qu'on a choisis soi-même restent
        if (nu && coinsDits(c) === JSON.stringify(nu)) { delete c.rayon; delete c.rayons; }
        const u = (c.mgs || {}).u; if (n) { c.mgs = n; if (u !== undefined) n.u = u; } else delete c.mgs;
        if (Array.isArray(r)) { c.rayons = r.slice(); delete c.rayon; } else if (r) { c.rayon = r; delete c.rayons; }
      });
      rendu(); valide(); peint();
    },
  };
  return { aimants, aMontrer, dessine, note, groupe: groupe_, branche, section, FAITS, bornes, lecture, releve, reglage, la, vues: () => vues, choisis: () => choisis, commeLaPage, noteUnites, unite, coupe };
})();
