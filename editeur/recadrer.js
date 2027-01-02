/* Origami Atelier : recadrer une image à la souris (double-clic sur l'image, ou « Recadrer… » dans le volet).
   L'image entière paraît autour de son cadre, en plus pâle : on la glisse, on tire ses coins ou on la pince pour zoomer, et, quand l'objet s'y
   prête, on tire les bords du cadre pour la rogner. La page, dessous, montre le résultat à mesure.
   Ce qu'on recadre (rec.vue) :
   - "objet"  : une image ou une vidéo, ajoutée ou du site. Réglages : c.fit, c.posx, c.posy, c.zoom ;
   - "cad"    : une image d'une galerie ou d'un bloc, là où elle se montre sur la page. Réglages : x.cad = { x, y, z, f, r } (elements.js, styleCad) ;
   - "cav"    : sa vignette, sous un diaporama. Réglages : x.cav, de la même façon ;
   - "grand"  : l'image ouverte en grand par un clic. Réglages : cag = { x, y, z, r }, r étant le format gardé (vivant.js, cadrage).
   Partout, l'image dessinée va de la place à gauche = (cadre - image) × x %, et son échelle « e » se compte depuis celle qui remplit
   tout juste le cadre (1). En dessous de 1, l'image se voit plus entière, avec du vide autour. */
"use strict";
let rec = null;
const REC_MAX = 4, REC_FORMATS = [["", "Libre"], ["o", "Image entière"], ["1", "Carré"], ["1.3333", "Paysage 4:3"], ["1.5", "Paysage 3:2"], ["1.7778", "Large 16:9"], ["0.75", "Portrait 3:4"], ["0.6667", "Portrait 2:3"], ["0.5625", "Haut 9:16"]];
const entre = (v, a, b) => Math.max(a, Math.min(b, v));
const mediaDe = e => !e ? null : /^(IMG|VIDEO)$/.test(e.tagName) ? e : e.tagName === "MEP-A" && /^(image|film)$/.test(e.getAttribute("data-type")) ? e.querySelector("img,video") : null;
const grandeDuSite = e => e && e.tagName === "IMG" && !e.closest("mep-a") ? e.closest("[data-full]") : null;      // la vignette d'une galerie du site, qui ouvre son image en grand

/* ---------- que peut-on recadrer ? ---------- */
function vuesDe(s, i) {               // les vues d'une image, dans l'ordre où elles se proposent ; i : son rang dans une galerie ou des blocs
  const a = ajoutDe(s), e = trouve(s);
  if (i != null) {
    const d = (a || {}).data || {}, x = (d.items || [])[i]; if (!x || !(x.src || x.img)) return [];
    if (a.type === "agenda") return [["cad", "Dans l'agenda"]];
    if (a.type === "blocs") return [["cad", "Dans le bloc"]];
    return [["cad", d.mode === "diapo" ? "Dans le diaporama" : d.mode === "bande" ? "Dans la bande" : "Miniature"]].concat(d.mode === "diapo" && /^[bhgd]$/.test(d.vig) && d.items.length > 1 ? [["cav", "Vignette"]] : [], d.clic === "agrandir" ? [["grand", "En grand"]] : []);
  }
  if (!mediaDe(e)) return [];
  const g = a ? a.type === "image" && a.data.clic === "agrandir" : !!grandeDuSite(e);
  return [["objet", g ? "Miniature" : "Sur la page"]].concat(g ? [["grand", "En grand"]] : []);
}
const recadrable = s => { const e = s && trouve(s), m = mediaDe(e); return !!m && !verrou(s) && !!(m.currentSrc || m.getAttribute("src") || m.querySelector("source[src]")) && !(m.tagName === "IMG" && /\.svg(\?|$)/i.test(m.getAttribute("src") || "") && !m.naturalWidth); };
function viseImage(e, vise) {         // le rang de l'image d'une galerie ou d'un bloc qu'on a visée
  if (!e || e.tagName !== "MEP-A" || !vise || !vise.closest) return null;
  const ev = vise.closest(".mepw-ev-i") && vise.closest(".mepw-ev"); if (ev) { const a = ajoutDe(selecteur(e)), i = +ev.dataset.i; return a && a.type === "agenda" && a.data.source !== "site" && (a.data.items || [])[i] ? { i, vue: "cad" } : null; }      // une date d'agenda dit elle-même son rang
  const v = vise.closest(".mepw-vigs button"), c = vise.closest(".mepw-im,.mepw-bloc-i"); if ((!v && !c) || (v || c).closest("mep-a") !== e) return null;
  const a = ajoutDe(selecteur(e)), k = v ? [].indexOf.call(v.parentNode.children, v) : Zones.miens(e, c.classList.contains("mepw-im") ? ".mepw-im" : ".mepw-bloc-i").indexOf(c); if (!a || k < 0) return null;
  const pleins = (a.data.items || []).map((x, i) => [x, i]).filter(([x]) => x && (a.type === "blocs" ? x.img : x.src));      // les entrées sans image ne sont pas dessinées
  return pleins[k] ? { i: pleins[k][1], vue: v ? "cav" : "cad" } : null;
}

/* ---------- l'image et son cadre ---------- */
const xRec = () => { const a = ajoutDe(rec.s); return rec.i != null ? ((a || {}).data || {}).items[rec.i] : null; };
function elRec() {                    // l'image de la page dont le cadre est celui qu'on règle (elle est refaite à chaque réglage d'une galerie)
  const e = trouve(rec.s); if (!e) return null;
  if (rec.i == null) return mediaDe(e);
  const a = ajoutDe(rec.s); if (a.type === "agenda") return e.querySelector(`.mepw-ev[data-i="${rec.i}"] .mepw-ev-i img`);
  const rang = a.data.items.slice(0, rec.i).filter(x => x && (a.type === "blocs" ? x.img : x.src)).length;
  return Zones.miens(e, rec.vue === "cav" ? ".mepw-vigs img" : a.type === "blocs" ? ".mepw-bloc-i img" : ".mepw-cadre img")[rang] || null;
}
const filmRec = () => { const a = ajoutDe(rec.s); return a && a.type === "film" ? a.data : null; };      // une vidéo ajoutée range son remplissage avec ses autres réglages (« Remplissage » de sa rubrique)
const donneeRec = () => rec.vue === "objet" ? itemDe(rec.s) ? (c => [(filmRec() || c).fit, c.posx, c.posy, c.zoom])(itemDe(rec.s).c) : null : rec.vue === "grand" ? cagDe() : xRec()[rec.vue];
const cagDe = () => { const a = ajoutDe(rec.s); return rec.i != null ? xRec().cag : a ? a.data.cag : ((P.el[rec.s] || {}).c || {}).cag; };
function cadreRec() {                 // le cadre, en pixels de la scène : son milieu, sa taille (celle de la page, à multiplier par k), son angle
  if (rec.gele) return rec.gele;
  if (rec.vue === "grand") {
    const W = scene.clientWidth, H = scene.clientHeight, r = rec.v.r, l = Math.min(W * 0.86, (H - 150) * r);
    return { cx: W / 2, cy: 34 + (H - 150) / 2, w: l, h: l / r, ang: 0, k: 1 };
  }
  const m = elRec(); if (!m) return null;
  if (rec.i != null) {
    const c = m.parentElement, p = repere(trouve(rec.s)), r = c.getBoundingClientRect(), q = versScene(r.left + r.width / 2 + win.scrollX, r.top + r.height / 2 + win.scrollY);
    return { cx: q.x, cy: q.y, w: c.offsetWidth, h: c.offsetHeight, ang: p.ang, k: p.ech * zoom };
  }
  const e = trouve(rec.s);
  if (e !== m) { const p = repere(e); return { cx: p.cx, cy: p.cy, w: m.offsetWidth, h: m.offsetHeight, ang: p.ang, k: p.ech * zoom }; }      // l'image d'un ajout remplit son objet
  if (!rec.fond) { const p = repere(e); return { cx: p.cx, cy: p.cy, w: e.offsetWidth, h: e.offsetHeight, ang: p.ang, k: p.ech * zoom }; }
  const r = rectSansZoom(e, itemDe(rec.s)), q = versScene(r.left + r.width / 2 + win.scrollX, r.top + r.height / 2 + win.scrollY), v = partVue(e, r);
  const o = { cx: q.x, cy: q.y, w: r.width, h: r.height, ang: 0, k: zoom };
  if (v) o.vu = [v.left - r.left, v.top - r.top, v.width, v.height];      // un fond dont on ne voit qu'une bande : c'est elle qu'on laisse nette
  return o;
}
const RATIOS = f => [f.w / rec.nw, f.h / rec.nh], pleinRec = f => Math.max(...RATIOS(f)), minRec = f => rec.vue === "grand" ? 1 : Math.min(...RATIOS(f)) / pleinRec(f);
function bandeFond(e) {                 // la bande de page qui montre un fond : le premier de ses parents qui n'est pas fixé à l'écran
  let p = e.parentElement; for (let q = e; q && q !== doc.body; q = q.parentElement) if (win.getComputedStyle(q).position === "fixed") p = q.parentElement; return p;
}
function lisRec() {                   // l'état de départ, lu dans la page ; ensuite, dans les réglages s'ils ont changé ailleurs (volet, annuler)
  if (rec.vue === "grand") {
    const c = cagDe(), r = rec.nw / rec.nh; return c ? { x: sinon(c.x, 50), y: sinon(c.y, 50), e: sinon(c.z, 1), r: c.r } : { x: 50, y: 50, e: 1, r };
  }
  const m = elRec(), f = cadreRec(), cs = win.getComputedStyle(m), p = (cs.objectPosition || "").split(" "), pc = (t, i) => /%$/.test(t || "") ? parseFloat(t) : 50;
  const z = rec.i != null ? parseFloat(cs.scale) || 1 : zoomImage((itemDe(rec.s) || {}).c) || 1, plein = pleinRec(f), fit = cs.objectFit;
  const k = fit === "contain" ? Math.min(...RATIOS(f)) : fit === "none" ? 1 : fit === "scale-down" ? Math.min(1, ...RATIOS(f)) : plein;
  return { x: pc(p[0], 0), y: pc(p[1], 1), e: k * z / plein };
}
function placeRec(f) {                // l'image dessinée, en pixels de la scène, depuis le coin du cadre
  const u = pleinRec(f) * rec.v.e * f.k, w = rec.nw * u, h = rec.nh * u;
  return { w, h, l: (f.w * f.k - w) * rec.v.x / 100, t: (f.h * f.k - h) * rec.v.y / 100 };
}
function situe(l, t, f, w, h) {       // l'inverse : l'image posée là (jamais de vide d'un côté quand elle peut remplir le cadre)
  const u = (jeu, d, avant) => Math.abs(jeu) < 0.5 ? avant : entre(d / jeu * 100, 0, 100);
  rec.v.x = +u(f.w * f.k - w, l, rec.v.x).toFixed(2); rec.v.y = +u(f.h * f.k - h, t, rec.v.y).toFixed(2);
}
function zoomeRec(e, ax, ay) {        // nouvelle échelle ; (ax, ay), depuis le coin du cadre, ne bouge pas (le milieu du cadre par défaut)
  const f = cadreRec(); if (!f) return;
  const q = placeRec(f), W = f.w * f.k, H = f.h * f.k; if (ax == null) { ax = W / 2; ay = H / 2; }
  let v = entre(e, minRec(f), Math.max(REC_MAX, rec.v.e)); if (Math.abs(v - 1) < 0.012) v = 1;
  const n = v / rec.v.e; rec.v.e = v; situe(ax - (ax - q.l) * n, ay - (ay - q.t) * n, f, q.w * n, q.h * n);
}
function ecrisRec() {                 // range l'état dans les réglages, et repose la page
  const f = cadreRec(), v = rec.v, r2 = n => +n.toFixed(2);
  if (rec.vue === "objet") {
    const c = itemDe(rec.s, true).c, plein = v.e > 0.999, z = plein ? v.e : v.e / minRec(f);
    (filmRec() || c).fit = plein ? "cover" : "contain"; c.posx = r2(v.x); c.posy = r2(v.y);
    if (z > 1.002) c.zoom = +(z * 100).toFixed(1); else delete c.zoom;
    if (trouve(rec.s).tagName !== "MEP-A") drapeaux(P.el[rec.s], trouve(rec.s));
  } else if (rec.vue === "grand") {
    const g = Math.abs(v.r / (rec.nw / rec.nh) - 1) < 0.004 && v.e < 1.002 ? undefined : { x: r2(v.x), y: r2(v.y), z: +v.e.toFixed(4), r: +v.r.toFixed(4) }, a = ajoutDe(rec.s), o = rec.i != null ? xRec() : a ? a.data : itemDe(rec.s, true).c;
    if (g) o.cag = g; else delete o.cag;
  } else {
    const x = xRec(), plein = v.e > 0.999, z = plein ? v.e : v.e / minRec(f), o = { x: r2(v.x), y: r2(v.y) };
    if (z > 1.002) o.z = +z.toFixed(4); if (!plein) o.f = "contain"; if (v.r) o.r = +v.r.toFixed(4);
    x[rec.vue] = o;
  }
  rec.ecrit = JSON.stringify(donneeRec());
  if (rec.vue !== "grand") rendu();
}

/* ---------- ouvrir, changer de vue, finir ---------- */
function recadre(s, i, vue) {
  const vues = vuesDe(s, i); if (!vues.length || verrou(s)) return false;
  finTexte(); cacheSurvol(); fermeMenu();
  rec = { s, i: i == null ? null : i, avant: JSON.stringify(P), vue: vues.some(x => x[0] === vue) ? vue : vues[0][0] };
  if (i != null) ouvreItem();
  monteRec(); return entreRec();
}
function ouvreItem() {                // l'image d'une galerie : amenée si elle ne se voit pas (diaporama, bande), et dépliée dans le volet
  const L = ajoutDe(rec.s).data.items, m = elRec(), a = m && m.parentElement.getBoundingClientRect(), b = trouve(rec.s).getBoundingClientRect();
  if (ajoutDe(rec.s).type === "galerie" && (!a || a.right > b.right + 2 || a.left < b.left - 2 || win.getComputedStyle(m.closest(".mepw-im") || m).opacity === "0")) montreItem(rec.i, L.length);
  if (sel === rec.s) { ouverts[rec.s + "|items"] = rec.i; peint(); }
}
const quiRec = () => rec.i != null ? xRec() && (xRec().src || xRec().img) : elRec() && elRec().getAttribute("src");      // l'image qu'on recadre : si elle change (rangée ailleurs, remplacée), le recadrage est fini
function entreRec() {                 // la vue choisie : son image chargée, son état lu
  const e = trouve(rec.s), m0 = elRec(), moi = rec; if (!m0) { finRec(false); return false; }
  rec.v = null; rec.gele = null; rec.qui = quiRec(); rec.fond = rec.i == null && rec.vue === "objet" && e.tagName !== "MEP-A" && mediaDeFond(e);
  const autre = rec.i != null ? xRec().full : ajoutDe(rec.s) ? ajoutDe(rec.s).data.full : ((P.el[rec.s] || {}).c || {}).full, btn = grandeDuSite(e);
  const src = rec.vue === "grand" ? autre ? imports[String(autre).split("/").pop()] || adresse(autre) : btn ? new URL(btn.getAttribute("data-full"), win.location.href).href : m0.dataset.grand ? new URL(m0.dataset.grand, win.location.href).href : m0.currentSrc || m0.src : null;
  const pret = (im, w, h) => {
    if (rec !== moi || !w || !h) return;
    rec.nw = w; rec.nh = h; rec.hors.replaceChildren(im);
    if (rec.vue === "grand") { const d = im.cloneNode(); rec.dans.replaceChildren(d); } else rec.dans.replaceChildren();
    if (rec.vue !== "grand") {          // une image hors de l'écran : on y va (pour un fond, c'est sa bande qu'on amène, l'image tient parfois à l'écran)
      const x = rec.fond ? bandeFond(elRec()) : elRec(), r = x.getBoundingClientRect(); if (r.bottom < 80 || r.top > win.innerHeight - 80) amene(x, "center");
    }
    rec.v = lisRec(); if (rec.vue === "cad" && (xRec().cad || {}).r) rec.v.r = xRec().cad.r;
    rec.ecrit = JSON.stringify(donneeRec()); rec.sig = ""; recadreAJour();
  };
  if (m0.tagName === "VIDEO" && rec.vue === "objet") {      // une vidéo : l'image qu'elle montre en ce moment
    const c = document.createElement("canvas"), va = () => { c.width = m0.videoWidth; c.height = m0.videoHeight; try { c.getContext("2d").drawImage(m0, 0, 0); } catch (err) {} pret(c, c.width, c.height); };
    if (m0.readyState >= 2) va(); else { m0.addEventListener("loadeddata", va, { once: true }); m0.load(); }
  } else {
    const im = new Image(); im.alt = ""; im.draggable = false; im.onload = () => pret(im, im.naturalWidth, im.naturalHeight);
    im.onerror = () => { if (rec === moi) { finRec(false); dit("Cette image n'a pas pu être chargée : impossible de la recadrer pour le moment"); } };
    im.src = src || m0.currentSrc || m0.src;
  }
  return true;
}
function vueRec(vue) { if (!rec || rec.vue === vue) return; if (rec.vue === "grand") rendu(); rec.vue = vue; monteRec(); entreRec(); }
function voisinRec(d) {               // l'image suivante ou précédente de la galerie, dans la même vue
  const L = ajoutDe(rec.s).data.items, n = L.length; let j = rec.i; do j = (j + d + n) % n; while (j !== rec.i && !(L[j] && (L[j].src || L[j].img)));
  if (j === rec.i) return;
  if (rec.vue === "grand") rendu(); rec.i = j; ouvreItem(); monteRec(); entreRec();
}
function finRec(garde) {
  if (!rec) return;
  const r = rec; rec = null; r.hote.remove(); signature = "";
  if (!garde) { P = JSON.parse(r.avant); P.ord = P.ord || {}; P.sec = P.sec || []; P.cop = P.cop || []; oublieOrigines(); }
  rendu(); if (garde && r.bouge && accroches([r.s])) rendu();
  valide(); peint();
  const a = ajoutDe(r.s); if (garde && r.vue === "objet" && a && a.type === "film" && a.data.commandes !== false && zoomImage(itemDe(r.s).c)) dit("Zoomée, cette vidéo sort une partie de ses commandes du cadre : elles se coupent dans sa rubrique « Vidéo »", 9000);
}

/* ---------- ce qui se dessine par-dessus la page ---------- */
const COINS_REC = [["nw", 0, 0], ["ne", 1, 0], ["se", 1, 1], ["sw", 0, 1]];
function monteRec() {
  if (rec.hote) rec.hote.remove();
  const a = ajoutDe(rec.s), vues = vuesDe(rec.s, rec.i), grand = rec.vue === "grand", plusieurs = rec.i != null && a.data.items.length > 1;
  const cadreLibre = grand || (rec.vue === "objet" && !(trouve(rec.s).tagName !== "MEP-A" && mediaDeFond(trouve(rec.s)))), haut = rec.vue === "cad" && a.type === "galerie" && a.data.mode === "mosaique";      // les bords du cadre se tirent : un objet, l'image en grand, la hauteur d'une image de mosaïque
  rec.bords = cadreLibre ? POIGNEES : haut ? POIGNEES.filter(p => p[0] === "s") : [];
  const h = rec.hote = document.createElement("div"); h.id = "recadre"; h.className = grand ? "grand" : ""; h.tabIndex = -1;
  h.innerHTML = `<div class="rec-t"><div class="rec-hors"></div><div class="rec-dans"></div><div class="rec-cadre"><i></i><i></i><i></i><i></i></div>${COINS_REC.map(c => `<b class="rec-coin ${c[0]}" title="Tirer : zoomer l'image"></b>`).join("")}${rec.bords.map(p => `<b class="rec-bord ${p[0]}" title="Tirer : ${rec.vue === "objet" ? "rogner l'image" : "changer le format"}"></b>`).join("")}</div>
    <div class="rec-barre" role="toolbar" aria-label="Recadrer l'image">
      ${vues.length > 1 || plusieurs ? `<div class="rec-l">` : ""}${vues.length > 1 ? `<div class="groupe">${vues.map(v => `<button data-rec="vue" data-v="${v[0]}" class="${v[0] === rec.vue ? "on" : ""}">${v[1]}</button>`).join("")}</div>` : ""}
      ${plusieurs ? `<div class="groupe"><button data-rec="avant" title="Image précédente">‹</button><span class="rec-n">${rec.i + 1} / ${a.data.items.length}</span><button data-rec="apres" title="Image suivante">›</button></div>` : ""}${vues.length > 1 || plusieurs ? "</div>" : ""}
      <div class="rec-l"><button data-rec="moins" title="Dézoomer (-)">−</button><input type="range" min="0" max="1000" step="1" title="Zoom" aria-label="Zoom"><button data-rec="plus" title="Zoomer (+)">+</button><output></output>
      ${grand ? `<select title="Le format de l'image en grand" aria-label="Format">${REC_FORMATS.map(f => `<option value="${f[0]}">${f[1]}</option>`).join("")}</select>` : `<button data-rec="entiere" title="Voir l'image entière dans son cadre">Entière</button><button data-rec="plein" title="Remplir tout juste le cadre">Remplir</button>`}
      <button data-rec="zero" title="Revenir au cadrage de départ">↺</button><button data-rec="annule" title="Échap">Annuler</button><button data-rec="ok" class="fort" title="Entrée">Terminé</button></div>
    </div>${grand ? `<p class="rec-mot">Ce que voient les visiteurs quand ils cliquent sur l'image</p>` : ""}`;
  if (grand) h.style.background = a && a.data.vf || "rgba(0,0,0,.92)";
  const q = s => h.querySelector(s); rec.hors = q(".rec-hors"); rec.dans = q(".rec-dans"); rec.sig = "";
  calque.textContent = ""; signature = ""; scene.appendChild(h); h.focus({ preventScroll: true });
  h.addEventListener("mousedown", presseRec); h.addEventListener("contextmenu", ev => ev.preventDefault()); h.addEventListener("dragstart", ev => ev.preventDefault());
  h.addEventListener("wheel", ev => {   // deux doigts : promener l'image ; ⌘ ou ⌥ et la molette : zoomer (le pincement passe par xpPince)
    if (ev.target.closest(".rec-barre")) return; ev.preventDefault(); if (ev.ctrlKey || !rec.v) return;
    const u = ev.deltaMode ? 16 : 1, l = localRec(ev);
    if (ev.metaKey || ev.altKey) { zoomeRec(rec.v.e * Math.exp(-entre(ev.deltaY * u, -40, 40) / 200), l.x, l.y); ecrisRec(); } else pousseRec(-ev.deltaX * u, -ev.deltaY * u);
  }, { passive: false });
  xpPince(h, (k, x, y) => { if (!rec || !rec.v) return; const l = localRec({ clientX: x, clientY: y }); zoomeRec(rec.v.e * k, l.x, l.y); ecrisRec(); });
  const curseur = q("input[type=range]");
  curseur.addEventListener("input", () => { const f = cadreRec(), a0 = minRec(f), b = Math.max(REC_MAX, rec.v.e); zoomeRec(a0 * Math.pow(b / a0, curseur.value / 1000)); ecrisRec(); });
  curseur.addEventListener("change", () => { peint(); h.focus({ preventScroll: true }); });
  if (q("select")) q("select").addEventListener("change", ev => { const v = ev.target.value; if (v) formatRec(v === "o" ? rec.nw / rec.nh : +v); h.focus(); });
  h.querySelectorAll("[data-rec]").forEach(b => b.addEventListener("click", () => {
    h.focus({ preventScroll: true });   // Entrée, juste après un clic sur un bouton de la barre, termine au lieu de refaire ce bouton
    const f = { vue: () => vueRec(b.dataset.v), avant: () => voisinRec(-1), apres: () => voisinRec(1), annule: () => finRec(false), ok: () => finRec(true) }[b.dataset.rec]; if (f) return f();
    if (!rec.v) return;
    if (b.dataset.rec === "zero") return departRec();
    zoomeRec({ moins: rec.v.e / 1.1, plus: rec.v.e * 1.1, entiere: 0, plein: 1 }[b.dataset.rec]); ecrisRec(); peint();
  }));
}
function departRec() {                // « ↺ » : comme si l'image n'avait jamais été recadrée
  const c = (P.el[rec.s] || {}).c || {}, a = ajoutDe(rec.s);
  if (rec.vue === "objet") { ["fit", "posx", "posy", "zoom"].forEach(k => delete c[k]); if (filmRec()) delete a.data.fit; } else if (rec.vue !== "grand") delete xRec()[rec.vue]; else delete (rec.i != null ? xRec() : a ? a.data : c).cag;
  rendu(); rec.v = lisRec(); rec.ecrit = JSON.stringify(donneeRec()); peint();
}
function formatRec(r) {               // l'image en grand, dans un autre format : le même milieu, sans vide
  const f = cadreRec(), q = placeRec(f), mx = (f.w / 2 - q.l) / q.w, my = (f.h / 2 - q.t) / q.h, e = rec.v.e; rec.v.r = r; rec.v.e = r === rec.nw / rec.nh ? 1 : e;
  const g = cadreRec(), p = placeRec(g); situe(g.w / 2 - mx * p.w, g.h / 2 - my * p.h, g, p.w, p.h); ecrisRec();
}
function localRec(ev) {               // la souris, depuis le coin du cadre, dans son sens à lui
  const f = cadreRec(), m = sourisScene(ev), x = m.x - f.cx, y = m.y - f.cy, c = Math.cos(-f.ang), s = Math.sin(-f.ang);
  return { x: x * c - y * s + f.w * f.k / 2, y: x * s + y * c + f.h * f.k / 2 };
}
function pousseRec(dx, dy) { const f = cadreRec(), q = placeRec(f); situe(q.l + dx, q.t + dy, f, q.w, q.h); ecrisRec(); }
function recadreAJour() {             // appelée à chaque image par la boucle de l'éditeur : redessine si quelque chose a bougé
  if (!rec || !rec.v) return;
  if (!trouve(rec.s) || quiRec() !== rec.qui || !elRec()) { finRec(true); return; }
  if (JSON.stringify(donneeRec()) !== rec.ecrit) { rec.v = Object.assign(lisRec(), rec.vue === "cad" && (xRec().cad || {}).r ? { r: xRec().cad.r } : {}); rec.ecrit = JSON.stringify(donneeRec()); }      // réglé ailleurs, dans le volet
  const f = cadreRec(); if (!f || !f.w || !f.h) return;
  const p = placeRec(f), sig = [f.cx, f.cy, f.w, f.h, f.k, f.ang, p.l, p.t, p.w, p.h, f.vu, scene.clientWidth, scene.clientHeight].join(); if (sig === rec.sig) return; rec.sig = sig;
  const h = rec.hote, q = s => h.querySelector(s), W = f.w * f.k, H = f.h * f.k, boiteA = (e, l, t, w, hh) => { e.style.cssText = `left:${l}px;top:${t}px;width:${w}px;height:${hh}px`; };
  const T = q(".rec-t"); T.style.cssText = `left:${f.cx - W / 2}px;top:${f.cy - H / 2}px;width:${W}px;height:${H}px;transform:rotate(${f.ang}rad)`;
  const vu = f.vu ? f.vu.map(v => v * f.k) : [0, 0, W, H];
  boiteA(rec.hors, p.l, p.t, p.w, p.h);
  rec.hors.style.clipPath = `path(evenodd,"M0 0H${p.w}V${p.h}H0ZM${vu[0] - p.l} ${vu[1] - p.t}h${vu[2]}v${vu[3]}h${-vu[2]}Z")`;      // le cadre reste un trou : la page y montre le vrai résultat
  if (rec.vue === "grand") { boiteA(rec.dans, 0, 0, W, H); const d = rec.dans.firstChild; if (d) boiteA(d, p.l, p.t, p.w, p.h); }
  boiteA(q(".rec-cadre"), ...vu);
  COINS_REC.forEach(c => { const b = q(".rec-coin." + c[0]); b.style.left = p.l + c[1] * p.w + "px"; b.style.top = p.t + c[2] * p.h + "px"; });
  rec.bords.forEach(b => { const e = q(".rec-bord." + b[0]); e.style.left = (b[1] + 1) / 2 * W + "px"; e.style.top = (b[2] + 1) / 2 * H + "px"; });
  const a0 = minRec(f), m = Math.max(REC_MAX, rec.v.e), r = q("input[type=range]"); if (document.activeElement !== r || !r.matches(":active")) r.value = Math.round(Math.log(rec.v.e / a0) / Math.log(m / a0) * 1000);
  q("output").textContent = Math.round(rec.v.e * 100) + " %";
  const S = q("select"); if (S) { const o = REC_FORMATS.find(x => x[0] === "o" ? Math.abs(rec.v.r / (rec.nw / rec.nh) - 1) < 0.004 : x[0] && Math.abs(rec.v.r / x[0] - 1) < 0.004); S.value = o ? o[0] : ""; }
  // la barre : sous le cadre s'il y a la place, sinon en bas de la scène
  const B = q(".rec-barre"), c = Math.abs(Math.cos(f.ang)), s = Math.abs(Math.sin(f.ang)), bas = f.vu ? f.cy - H / 2 + vu[1] + vu[3] : f.cy + (W * s + H * c) / 2, bw = B.offsetWidth, bh = B.offsetHeight, SW = scene.clientWidth, SH = scene.clientHeight;
  B.style.left = entre(f.cx - bw / 2, 8, Math.max(8, SW - bw - 8)) + "px"; B.style.top = (rec.vue === "grand" ? SH - bh - 14 : entre(bas + 20, 8, SH - bh - 12)) + "px";
}

/* ---------- les gestes ---------- */
function tireRec(ev, bouge, fin) {    // comme geste() (editeur.js), sans pas d'annulation à chaque glissé : le recadrage entier n'en fait qu'un
  ev.preventDefault(); bouclier.hidden = false; bouclier.style.cursor = getComputedStyle(ev.target).cursor;
  rec.hote.classList.add("tire");
  const moi = rec, mv = e => { if (rec === moi) { bouge(e); ecrisRec(); recadreAJour(); } }, up = () => {
    bouclier.hidden = true; window.removeEventListener("mousemove", mv, true); window.removeEventListener("mouseup", up, true);
    if (rec === moi) { rec.hote.classList.remove("tire"); if (fin) fin(); rec.sig = ""; recadreAJour(); peint(); }
  };
  window.addEventListener("mousemove", mv, true); window.addEventListener("mouseup", up, true);
}
function presseRec(ev) {
  if (ev.button || ev.target.closest(".rec-barre")) return;
  ev.preventDefault(); rec.hote.focus({ preventScroll: true }); if (!rec.v) return;
  const f = cadreRec(), q = placeRec(f), l0 = localRec(ev), coin = ev.target.classList.contains("rec-coin") && COINS_REC.find(c => ev.target.classList.contains(c[0])), bord = ev.target.classList.contains("rec-bord") && rec.bords.find(p => ev.target.classList.contains(p[0]));
  if (coin) {                         // un coin de l'image : le coin d'en face ne bouge pas
    const ax = q.l + (1 - coin[1]) * q.w, ay = q.t + (1 - coin[2]) * q.h, ux = (coin[1] * 2 - 1) * q.w, uy = (coin[2] * 2 - 1) * q.h, e0 = rec.v.e, x0 = rec.v.x, y0 = rec.v.y;
    return tireRec(ev, e => { const l = localRec(e), n = ((l.x - ax) * ux + (l.y - ay) * uy) / (ux * ux + uy * uy); rec.v.e = e0; rec.v.x = x0; rec.v.y = y0; zoomeRec(e0 * Math.max(0.01, n), ax, ay); });
  }
  if (bord) return rogneRec(ev, f, q, l0, bord);
  const dans = l0.x >= Math.min(0, q.l) && l0.y >= Math.min(0, q.t) && l0.x <= Math.max(f.w * f.k, q.l + q.w) && l0.y <= Math.max(f.h * f.k, q.t + q.h);
  if (!dans) { if (rec.vue !== "grand") finRec(true); return; }      // un clic à côté de l'image : c'est fini
  tireRec(ev, e => { const l = localRec(e); let dx = l.x - l0.x, dy = l.y - l0.y; if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; } situe(q.l + dx, q.t + dy, f, q.w, q.h); });
}
function rogneRec(ev, f, q, l0, [, hx, hy]) {      // un bord du cadre : l'image reste où elle est, le cadre s'ouvre ou se ferme sur elle
  const W = f.w * f.k, H = f.h * f.k, g0 = [0, 0, W, H], lim = [Math.min(0, q.l), Math.min(0, q.t), Math.max(W, q.l + q.w), Math.max(H, q.t + q.h)], mini = 24;
  const ratio = rec.vue === "objet" ? null : W / H, e0 = rec.vue === "objet" ? trouve(rec.s) : null, o = e0 ? repere(e0) : null;
  if (e0) { rebase(rec.s); rec.bouge = true; }
  const g = e0 ? geoDe(rec.s, true) : null, x0 = g ? g.x || 0 : 0, y0 = g ? g.y || 0 : 0;
  tireRec(ev, e => {
    const l = localRec0(e, f), c = g0.slice();
    if (hx < 0) c[0] = entre(l.x - l0.x, lim[0], W - mini); if (hx > 0) c[2] = entre(W + l.x - l0.x, mini, lim[2]);
    if (hy < 0) c[1] = entre(l.y - l0.y, lim[1], H - mini); if (hy > 0) c[3] = entre(H + l.y - l0.y, mini, lim[3]);
    const w = c[2] - c[0], h = c[3] - c[1], n = { cx: 0, cy: 0, w: w / f.k, h: h / f.k, ang: f.ang, k: f.k };
    const mx = (c[0] + c[2] - W) / 2, my = (c[1] + c[3] - H) / 2, ca = Math.cos(f.ang), sa = Math.sin(f.ang); n.cx = f.cx + mx * ca - my * sa; n.cy = f.cy + mx * sa + my * ca;
    if (g) {                          // un objet : sa taille change, sa place suit le bord qu'on tire
      if (hx) g.w = Math.round(n.w); if (hy) g.h = Math.round(n.h);
      n.w = hx ? g.w : f.w; n.h = hy ? g.h : f.h;
    } else if (rec.vue === "grand") { rec.v.r = w / h; rec.gele = n; }
    else { rec.v.r = w / h; n.h = n.w / rec.v.r; }
    rec.v.e = q.w / (rec.nw * pleinRec(n) * f.k); situe(q.l - c[0], q.t - c[1], n, q.w, q.h);
    if (rec.v.e < 1 && rec.v.e > 0.985) rec.v.e = 1;
    if (g) {                          // le milieu voulu, mesuré après coup : quelle que soit l'accroche de l'objet, il tombe juste
      g.x = x0; g.y = y0; rec.gele = n; ecrisRec(); rec.gele = null;
      const p = repere(trouve(rec.s)), [ex, ey] = versPlace(trouve(rec.s), (n.cx - p.cx) / zoom, (n.cy - p.cy) / zoom); g.x = Math.round(x0 + ex); g.y = Math.round(y0 + ey); if (!g.x) delete g.x; if (!g.y) delete g.y;
      rec.gele = n;
    }
  }, () => { rec.gele = null; if (rec.vue === "grand") { ecrisRec(); } });
}
function localRec0(ev, f) { const g = rec.gele; rec.gele = f; const l = localRec(ev); rec.gele = g; return l; }      // la souris comptée depuis le cadre de départ du geste
function toucheRec(e) {               // le clavier pendant un recadrage ; vrai si la touche est prise
  if (e.target && e.target.closest && e.target.closest("#panneau,#dlg,.flot") && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return false;
  const cmd = e.metaKey || e.ctrlKey, k = (e.key || "").toLowerCase(), pas = e.shiftKey ? 10 : 1, f = { arrowleft: [-pas, 0], arrowright: [pas, 0], arrowup: [0, -pas], arrowdown: [0, pas] }[k];
  if (cmd && k === "z") finRec(false);
  else if (cmd) { finRec(true); return false; }
  else if (k === "escape") finRec(false);
  else if (k === "enter") { if (e.target && e.target.tagName === "BUTTON") return true; finRec(true); }
  else if (!rec.v) return true;
  else if (f && !(e.target && e.target.type === "range")) pousseRec(f[0], f[1]);
  else if (k === "+" || k === "=") { zoomeRec(rec.v.e * 1.1); ecrisRec(); }
  else if (k === "-") { zoomeRec(rec.v.e / 1.1); ecrisRec(); }
  else return !/^(tab|shift|alt| )$/.test(k) && !f;
  e.preventDefault(); return true;
}

/* ---------- dans le volet ---------- */
const recadreItem = (s, i) => vuesDe(s, i).map(([v, nom]) => { const x = (ajoutDe(s).data.items || [])[i] || {}, k = v === "grand" ? "cag" : v; return rang(nom, `<button data-act="recadreItem" data-i="${i}" data-v="${v}">Recadrer…</button>${x[k] ? `<button data-act="recadreZero" data-i="${i}" data-v="${k}" title="Revenir au cadrage de départ">↺</button>` : ""}`); }).join("");
function recadreGrand(e) {            // l'image ouverte en grand par une image seule ou par une vignette du site : son cadrage, et une autre image si on veut
  const s = sel, a = ajout(), o = a ? a.data : (P.el[s] || {}).c || {}; if (!vuesDe(s).some(v => v[0] === "grand")) return "";
  return sous("Ouverte en grand") + `<div class="outils">${bouton("recadreGrand", "Recadrer en grand…", ' title="L\'image que les visiteurs ouvrent en cliquant"')}${o.cag ? bouton("cagZero", "↺", ' title="Revenir à l\'image entière"') : ""}</div><div class="outils">${bouton("grandChange", o.full ? "Changer l'image…" : "Une autre image…", ' title="Ouvrir en grand une autre image que la miniature"')}${o.full ? bouton("grandRetire", "✕", ' title="Ouvrir la même image que la miniature"') : ""}</div>`;
}
const cibleGrand = () => { const a = ajout(); return a ? a.data : item(true).c; };
const FAITS_RECADRE = {
  recadre: () => recadre(sel), recadreGrand: () => recadre(sel, null, "grand"), cagZero: () => { delete cibleGrand().cag; finListe(); },
  recadreItem: ev => recadre(sel, +ev.currentTarget.dataset.i, ev.currentTarget.dataset.v), recadreZero: ev => { const d = ev.currentTarget.dataset; delete ajout().data.items[+d.i][d.v]; finListe(); },
  grandChange: () => choisirPhoto(src => { const o = cibleGrand(); o.full = grandFichier(src); delete o.cag; finListe(); }), grandRetire: () => { const o = cibleGrand(); delete o.full; delete o.cag; finListe(); },
};
const grandFichier = src => { const t = tailles(src); return t ? `${t.base}-${t.t[t.t.length - 1]}${t.ext}` : src; };      // la plus grande des tailles d'une photo du site
