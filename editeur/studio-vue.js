/* Origami Atelier : la vue des studios photo et vidéo. L'image au milieu, et ce qui se règle dessus à la souris : le cadre à tirer, les zones, les points, la pipette, l'avant/après, le zoom.
   StudioVue(E, hote) → V. E, « l'établi », vient du studio :
     E.m  le moteur (studio-moteur.js) ; E.img()  l'image chez la carte graphique, ou rien ; E.r()  la recette ; E.change(geste, nom, suite)  la change, avec un pas dans « Annuler »
     E.temps()  l'instant (vidéo), en secondes ; E.bouge(vrai ou faux)  un geste commence ou finit
     Dans un film : E.film(o) dessine le film entier à cet instant ({ l, h, essai, nu, alerte }) et rend la toile, E.taille() sa taille, E.pret() s'il y a quelque chose à voir, E.cadreImage(l, h) où y est l'image qu'on règle, si c'en est une posée par-dessus ; E.img() est alors l'image du morceau sous le curseur, E.r() sa recette.
       E.boites()  ce qui est posé sur le film, ou sur la photo, à cet instant : [{ id, x, y (milieu), l, h (en parts du film), a, on (choisi), cotes: 1 (se tire aussi par les côtés), haut: 1 (et par le haut et le bas) }] ; E.prendBoite(id), E.poseBoite(id, { x, y, k, l, h, a }, suite), E.ouvreBoite(id)
   V.essai = une recette montrée à la place, le temps d'un survol ; V.peint() redessine ; V.outil(o) choisit ce qu'on règle sur l'image :
     { cadre: 1 }  recadrer ; { zone: () => z, pose: (z, suite) => …, voile: () => la montrer en rouge ? }  une zone ; pinceau: () => rien, ou { r, d, f, e, c, trait(t, suite) }, pour peindre sur l'image (voir studio-masque.js) ; attend: () => ce rouge est-il un travail en cours ? ;
       clicSur() : un clic sur l'image compte-t-il ? clique([x, y], ⌥), survole([x, y] ou rien, ⌥) ; nue(r) : la recette à montrer pendant ce temps ; voile: une zone qui a son propre dessin (voir studio-sujet.js) ;
       prend, vise, montre([x, y]), depuis([x, y]) : l'outil prend ailleurs dans l'image (⌥ clic montre où ; un second rond suit le pinceau, là où il prend) ; reperes() : des ronds à reprendre, [{ i, x, y, on, g, off, nom, de, t }], reprend(i), tire(i, quoi, dx, dy, suite) ; { point: () => [x, y], pose }  un point ; rien : on regarde. V.pipette(suite) : prendre une couleur sur l'image.
   Les dessins par-dessus l'image sont en SVG ; tout se compte en parts de l'image, jamais en points de l'écran. */
"use strict";
function StudioVue(E, hote) {
  const D = hote.ownerDocument, F = D.defaultView || window, m = E.m, NS = "http://www.w3.org/2000/svg", borne = (v, a, b) => Math.max(a, Math.min(b, v)), rad = d => d * Math.PI / 180;
  hote.classList.add("st-vue"); hote.tabIndex = -1;
  hote.innerHTML = `<canvas class="st-toile"></canvas><canvas class="st-voile" hidden></canvas><canvas class="st-avant" hidden></canvas><div class="st-suivis" hidden></div><div class="st-dessus"></div><div class="st-pinceau" hidden><i></i></div><div class="st-source" hidden></div><div class="st-cherche" hidden></div><div class="st-fente" hidden><i></i><b>Avant</b><b>Après</b></div><div class="st-loupe" hidden><canvas width="110" height="110"></canvas><b></b></div>`;
  const q = s => hote.querySelector(s), toile = q(".st-toile"), avant = q(".st-avant"), dessus = q(".st-dessus"), fente = q(".st-fente"), loupe = q(".st-loupe"), voile = q(".st-voile"), suivis = q(".st-suivis"), rond = q(".st-pinceau"), ailleurs = q(".st-source"), X = toile.getContext("2d"), XA = avant.getContext("2d"), XV = voile.getContext("2d");
  const V = { essai: null, hote, toile, R: { x: 0, y: 0, l: 1, h: 1, k: 1 }, qualite: 1, apres: null };
  let z = 0, cx = .5, cy = .5, outil = null, pip = null, tient = false, partage = false, part = .5, prevu = 0, fini = false, calme = 0, cleAvant = "", geste = false, rythme = [], dernier = 0, alerte = false;

  /* ---------- où est l'image ---------- */
  const cadreDe = r => StudioGeo.complet(r && r.cadre), enCadre = () => !!(outil && outil.cadre) && !V.essai && !(E.film && (V.joue || !E.img())), pret = () => E.film ? E.pret() : !!E.img(), enFilm = () => !!E.film && !enCadre();
  const etendue = r => { const i = E.img(); return StudioGeo.etendue(i.l, i.h, cadreDe(r)); };
  function dims(r) {                  // la taille de ce qu'on montre, en points de l'image d'origine ; x, y : l'image dans sa marge
    if (enFilm()) { const [l, h] = E.taille(), j = E.img(), p = E.cadreImage && E.cadreImage(l, h) || (j ? m.dansFilm(cadreDe(r), j, r.bord || null, [l, h]) : { x: 0, y: 0, l, h }); return { l, h, x: p.x, y: p.y, il: p.l, ih: p.h }; }
    const i = E.img(); if (enCadre()) { const [W, K] = StudioGeo.tourne(i.l, i.h, cadreDe(r)), e = etendue(r); return { l: e.l * W, h: e.h * K, x: 0, y: 0, il: e.l * W, ih: e.h * K }; }
    const [l, h] = StudioGeo.taille(i.l, i.h, cadreDe(r)), d = m.dims(l, h, r.bord || null); return Object.assign(d, { il: l, ih: h });
  }
  const ajustee = d => { const g = enCadre() ? 44 : 22; return Math.min((hote.clientWidth - 2 * g) / d.l, (hote.clientHeight - 2 * g) / d.h, 2.5); };
  function place(r) {
    const d = dims(r), vl = hote.clientWidth, vh = hote.clientHeight, k = Math.max(.002, z && !enCadre() ? z : ajustee(d)), l = d.l * k, h = d.h * k, g = 22;
    const pose = (v, t, c) => t <= v - 2 * g ? (v - t) / 2 : borne(v / 2 - c * t, v - g - t, g);
    const x = pose(vl, l, cx), y = pose(vh, h, cy); if (l > vl - 2 * g) cx = (vl / 2 - x) / l; if (h > vh - 2 * g) cy = (vh / 2 - y) / h;
    V.R = { x, y, l, h, k, ix: x + d.x * k, iy: y + d.y * k, il: d.il * k, ih: d.ih * k }; return d;      // i… : l'image elle-même, sans sa marge
  }

  /* ---------- dessiner ---------- */
  const PLEIN = 2800;
  function dessine() {
    prevu = 0; toile.hidden = !pret(); if (fini || !pret() || m.perdu || hote.clientWidth < 20) { if (!pret()) avant.hidden = fente.hidden = dessus.hidden = true; return; } const film = enFilm(); hote.classList.toggle("cadre", enCadre());
    const r = V.essai || (outil && outil.nue ? outil.nue(E.r()) : E.r()), d = place(r), dpr = Math.min(2, F.devicePixelRatio || 1), plafond = (geste || V.joue ? PLEIN * V.qualite : PLEIN) / Math.max(d.l, d.h), k = Math.min(V.R.k * dpr, 1, plafond), L = Math.max(1, Math.round((film ? d.l : d.il) * k)), i = E.img();
    const o = { l: L, t: E.temps ? E.temps() : 0, alerte }; if (enCadre()) { o.cadre = etendue(r); o.simple = 1; o.h = Math.max(1, Math.round(d.ih * k)); }
    const nu = tient && !enCadre(), t = film ? E.film({ l: L, h: Math.max(1, Math.round(d.h * k)), essai: V.essai || (outil && outil.nue && !nu ? r : null), seul: !V.essai && !!(outil && outil.nue), nu, alerte }) : m.rendre(i, nu ? { cadre: r.cadre } : r, nu ? Object.assign({ nu: 1 }, o) : o); if (!t) return;
    if (toile.width !== t.width || toile.height !== t.height) { toile.width = t.width; toile.height = t.height; } else X.clearRect(0, 0, t.width, t.height); X.drawImage(t, 0, 0);
    const R = nu && !film ? { x: V.R.ix, y: V.R.iy, l: V.R.il, h: V.R.ih } : V.R; for (const [n, v] of [["left", R.x], ["top", R.y], ["width", R.l], ["height", R.h]]) toile.style[n] = v + "px"; toile.classList.toggle("gros", V.R.k * dpr > 2.5);
    if (partage && !enCadre()) {
      const cle = JSON.stringify([r.cadre, L, E.cle ? E.cle() : 0, o.t]); if (cle !== cleAvant) { cleAvant = cle; const a = film ? E.film({ l: L, h: Math.max(1, Math.round(d.h * k)), nu: 1 }) : m.rendre(i, { cadre: r.cadre }, { l: L, nu: 1, t: o.t }); avant.width = a.width; avant.height = a.height; XA.drawImage(a, 0, 0); }
      const q = film ? V.R : { x: V.R.ix, y: V.R.iy, l: V.R.il, h: V.R.ih }; for (const [n, v] of [["left", q.x], ["top", q.y], ["width", q.l], ["height", q.h]]) avant.style[n] = v + "px"; avant.style.clipPath = `inset(0 ${(1 - part) * 100}% 0 0)`; fente.style.left = q.x + q.l * part + "px"; fente.style.top = q.y + "px"; fente.style.height = q.h + "px";
    }
    const z_ = !nu && !V.essai && !enCadre() && i && !(E.film && V.joue) && outil && outil.zone && outil.voile && outil.voile() && outil.zone(); voile.hidden = !z_;
    if (z_) { const a = m.voile(i, r, z_, { l: Math.min(1400, V.R.il * dpr * (geste ? .5 : 1)) }); if (voile.width !== a.width || voile.height !== a.height) { voile.width = a.width; voile.height = a.height; } else XV.clearRect(0, 0, a.width, a.height); XV.drawImage(a, 0, 0); for (const [n, v] of [["left", V.R.ix], ["top", V.R.iy], ["width", V.R.il], ["height", V.R.ih]]) voile.style[n] = v + "px"; voile.classList.toggle("attend", !!(outil.attend && outil.attend())); }
    avant.hidden = fente.hidden = !partage || enCadre(); marques(r); marqueSuivis(r); if (!rond.hidden) cercle();
    if (geste || V.joue) { const n = performance.now(); if (dernier && n - dernier < 400) { rythme.push(n - dernier); if (rythme.length > 5) rythme.shift(); const moy = rythme.reduce((a, b) => a + b, 0) / rythme.length; if (rythme.length > 4 && moy > 42 && V.qualite > .3) { V.qualite *= .8; rythme = []; } } dernier = n; }      // une image trop lourde pour suivre la souris se dessine plus petite le temps du geste
    clearTimeout(calme); calme = setTimeout(() => { if (!fini && V.apres && !V.essai) V.apres(); }, 90);
  }
  V.peint = () => { if (!prevu && !fini) prevu = F.requestAnimationFrame(dessine); };
  V.force = () => { if (prevu) F.cancelAnimationFrame(prevu); dessine(); };      // tout de suite
  V.geste = oui => { if (geste === !!oui) return; geste = !!oui; dernier = 0; rythme = []; if (oui) V.qualite = Math.min(1, V.qualite * 1.2); else V.peint(); };
  V.alerte = oui => { if (oui == null) return alerte; alerte = !!oui; V.peint(); };

  /* ---------- zoom ---------- */
  const ditZoom = () => { if (V.surZoom) V.surZoom(V.zoom()); };
  V.zoom = () => { if (!pret()) return 1; const d = dims(E.r()); return z && !enCadre() ? z : ajustee(d); };
  V.ajuste = () => { z = 0; cx = cy = .5; V.peint(); F.requestAnimationFrame(ditZoom); };
  V.zoome = (k, px, py) => {          // à l'échelle k, sans que bouge le point sous la souris
    if (!pret() || enCadre()) return; const d = dims(E.r()), r = hote.getBoundingClientRect(), a = ajustee(d); px = px == null ? hote.clientWidth / 2 : px - r.left; py = py == null ? hote.clientHeight / 2 : py - r.top;
    const u = (px - V.R.x) / V.R.l, v = (py - V.R.y) / V.R.h; k = borne(k, Math.min(a, .05), 16); if (Math.abs(k / a - 1) < .02) { V.ajuste(); return; }
    z = k; cx = u - (px - hote.clientWidth / 2) / (d.l * k); cy = v - (py - hote.clientHeight / 2) / (d.h * k); V.peint(); ditZoom();
  };
  const deplace = (dx, dy) => { cx -= dx / V.R.l; cy -= dy / V.R.h; V.peint(); }, deborde = () => V.R.l > hote.clientWidth - 40 || V.R.h > hote.clientHeight - 40;
  hote.addEventListener("wheel", ev => { ev.preventDefault(); const f = ev.deltaMode === 1 ? 16 : 1; if (ev.altKey && pinceau()) { pinceau().grossit(Math.exp(-borne((ev.deltaY || ev.deltaX) * f, -60, 60) * .008)); return; } if (ev.ctrlKey || ev.metaKey) V.zoome(V.zoom() * Math.exp(-borne(ev.deltaY * f, -60, 60) * .012), ev.clientX, ev.clientY); else if (deborde()) deplace(-ev.deltaX * f, -ev.deltaY * f); }, { passive: false });
  let pince = 1; ["gesturestart", "gesturechange", "gestureend"].forEach(n => hote.addEventListener(n, ev => { ev.preventDefault(); if (n === "gesturestart") pince = V.zoom(); else if (n === "gesturechange") V.zoome(pince * ev.scale, ev.clientX, ev.clientY); }));      // Safari : deux doigts sur le pavé
  hote.addEventListener("dblclick", ev => { const bo = ev.target.closest && ev.target.closest(".st-boite"); if (bo && E.ouvreBoite) { E.ouvreBoite(bo.dataset.id); return; } if (pip || pinceau() || ev.target.closest(".st-dessus>*, .st-fente")) return; if (enCadre()) return; if (z) V.ajuste(); else V.zoome(V.zoom() < .99 ? 1 : 2, ev.clientX, ev.clientY); });

  /* ---------- l'image sous la souris ---------- */
  V.ou = ev => { const r = hote.getBoundingClientRect(); return [(ev.clientX - r.left - V.R.ix) / V.R.il, (ev.clientY - r.top - V.R.iy) / V.R.ih]; };      // en parts de l'image montrée
  V.source = (u, v) => { const i = E.img(), p = StudioGeo.vers(StudioGeo.carte(i.l, i.h, cadreDe(E.r())), u, v); return [(p[0] + 1) / 2, (p[1] + 1) / 2]; };      // en parts de l'image d'origine
  const versEcran = (x, y) => { const i = E.img(), p = StudioGeo.ou(i.l, i.h, cadreDe(V.essai || E.r()), x * 2 - 1, y * 2 - 1); return [V.R.ix + p[0] * V.R.il, V.R.iy + p[1] * V.R.ih]; };
  function glisse(ev, sur, fin) {     // un geste à la souris, du bouton appuyé au bouton lâché
    const id = ev.pointerId, t = ev.target; ev.preventDefault(); hote.focus({ preventScroll: true }); try { t.setPointerCapture(id); } catch (e) {}
    const va = e => { if (e.pointerId === id) sur(e); }, bout = e => { if (e.pointerId !== id) return; t.removeEventListener("pointermove", va); t.removeEventListener("pointerup", bout); t.removeEventListener("pointercancel", bout); if (fin) fin(e); };
    t.addEventListener("pointermove", va); t.addEventListener("pointerup", bout); t.addEventListener("pointercancel", bout);
  }
  const regle = (ev, sur, fin) => { V.geste(true); E.bouge && E.bouge(true); glisse(ev, sur, e => { V.geste(false); E.bouge && E.bouge(false); if (fin) fin(e); }); };
  hote.addEventListener("dragstart", ev => ev.preventDefault());
  let espace = false; V.espace = oui => { espace = oui; hote.classList.toggle("main", oui); cercle(); };
  hote.addEventListener("pointerdown", ev => {
    if (ev.button > 1 || !pret()) return; const libre = ev.target === hote || ev.target === toile || ev.target === avant || ev.target === dessus;
    if (pip && !espace) { prend(ev); return; }
    if (espace || ev.button === 1) { let x = ev.clientX, y = ev.clientY; glisse(ev, e => { deplace(e.clientX - x, e.clientY - y); x = e.clientX; y = e.clientY; }); return; }
    if (enCadre()) { if (libre) tourneLibre(ev); return; }
    if (!ev.button && pinceau()) { if (!libre && ev.target !== voile) return; if (outil.prend && outil.prend() && (ev.altKey || outil.vise())) { ev.preventDefault(); hote.focus({ preventScroll: true }); const p = V.source(...V.ou(ev)); if (p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1) outil.montre(p); cercle(); } else peintTrait(ev); return; }
    if (!ev.button && outil && outil.clicSur && outil.clicSur() && (libre || ev.target === voile)) { let x = ev.clientX, y = ev.clientY, loin = false; const x0 = x, y0 = y; glisse(ev, e => { if (!loin && Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return; loin = true; if (deborde()) { deplace(e.clientX - x, e.clientY - y); hote.classList.add("tire"); } x = e.clientX; y = e.clientY; }, e => { hote.classList.remove("tire"); if (!loin && e.type === "pointerup") { const p = surImage(ev); if (p) outil.clique(p, ev.altKey); } }); return; }
    if (!libre) return; if (!ev.button && boitesLa() && !V.joue) { const b = boiteSous(ev); if (b) { E.prendBoite(b.id); tireBoite(ev, b, ""); return; } if (E.prendBoite) E.prendBoite(null); }
    let x = ev.clientX, y = ev.clientY, loin = false; const x0 = x, y0 = y, sur = ev.target === toile || ev.target === avant, t = sur && setTimeout(() => { if (!loin && !partage) { tient = true; V.peint(); if (V.surTient) V.surTient(true); } }, 200);      // garder le doigt sur l'image : l'original
    glisse(ev, e => { if (!loin && Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return; if (!tient) { loin = true; if (deborde()) { deplace(e.clientX - x, e.clientY - y); hote.classList.add("tire"); } } x = e.clientX; y = e.clientY; }, () => { clearTimeout(t); hote.classList.remove("tire"); V.tient(false); });
  });
  const surImage = ev => { if (!E.img()) return null; const u = V.ou(ev); if (u.some(v => v < 0 || v > 1)) return null; const p = V.source(...u); return p.some(v => v < 0 || v > 1) ? null : p; };      // en parts de l'image d'origine ; rien à côté
  hote.addEventListener("pointermove", ev => { if (outil && outil.survole && !ev.buttons && !pip && !espace && !V.essai) { const p = outil.clicSur() && ev.pointerType !== "touch" ? surImage(ev) : null; hote.classList.toggle("vise", !!p); outil.survole(p, ev.altKey); } else if (hote.classList.contains("vise") && !(outil && outil.survole)) hote.classList.remove("vise"); }); hote.addEventListener("pointerleave", () => { if (outil && outil.survole) outil.survole(null); });
  V.attend = p => { const e = q(".st-cherche"); e.hidden = !p; if (p) { const [x, y] = versEcran(...p); e.style.left = x + "px"; e.style.top = y + "px"; } };      // là où l'on vient de cliquer, le temps d'un calcul
  V.tient = oui => { if (tient === oui) return; tient = oui; V.peint(); if (V.surTient) V.surTient(oui); };
  V.partage = oui => { if (oui == null) return partage; partage = !!oui; cleAvant = ""; V.peint(); };
  fente.addEventListener("pointerdown", ev => glisse(ev, e => { part = borne(E.film ? ouFilm(e)[0] : V.ou(e)[0], 0, 1); V.peint(); }));

  /* ---------- la pipette ---------- */
  function couleur(u, v, nu) {        // la couleur moyenne autour d'un point ; nu : avant tout réglage
    const i = E.img(), r = E.r(), c = document.createElement("canvas"); c.width = c.height = 5; const x = c.getContext("2d", { willReadFrequently: true }), L = 700, t = m.rendre(i, nu ? { cadre: r.cadre } : r, { l: L, nu: nu ? 1 : 0, simple: 1 });
    x.drawImage(t, Math.round(2 - u * t.width), Math.round(2 - v * t.height)); const d = x.getImageData(0, 0, 5, 5).data, s = [0, 0, 0]; let n = 0; for (let j = 0; j < 100; j += 4) if (d[j + 3] > 200) { s[0] += d[j]; s[1] += d[j + 1]; s[2] += d[j + 2]; n++; } return n ? s.map(a => a / n) : null;
  }
  const hexa = c => "#" + c.map(v => Math.round(borne(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  V.pipette = (suite, o) => { pip = suite ? Object.assign({ suite }, o) : null; hote.classList.toggle("pipe", !!pip); loupe.hidden = true; marques(E.r()); };
  V.enPipette = () => !!pip;
  function montreLoupe(ev) {
    const [u, v] = V.ou(ev), ici = u >= 0 && u <= 1 && v >= 0 && v <= 1; loupe.hidden = !ici; if (!ici) return; const r = hote.getBoundingClientRect(), c = loupe.firstChild, x = c.getContext("2d"), k = toile.width / V.R.l, px = (ev.clientX - r.left - V.R.x) * k, py = (ev.clientY - r.top - V.R.y) * k;
    x.imageSmoothingEnabled = false; x.clearRect(0, 0, 110, 110); x.drawImage(toile, px - 5.5, py - 5.5, 11, 11, 0, 0, 110, 110); loupe.style.left = borne(ev.clientX - r.left + 18, 0, hote.clientWidth - 130) + "px"; loupe.style.top = borne(ev.clientY - r.top + 18, 0, hote.clientHeight - 130) + "px";
  }
  hote.addEventListener("pointermove", ev => { if (pip) montreLoupe(ev); }); hote.addEventListener("pointerleave", () => { loupe.hidden = true; });
  function prend(ev) { ev.preventDefault(); const [u, v] = V.ou(ev); if (u < 0 || u > 1 || v < 0 || v > 1) return; const p = pip, c = couleur(u, v, p.nu); if (!c) return; if (!p.reste) V.pipette(null); p.suite({ c, hex: hexa(c), u, v, source: V.source(u, v) }); V.peint(); }

  /* ---------- le pinceau ---------- */
  const pinceau = () => outil && outil.pinceau && !pip && !V.essai && !enCadre() && E.img() && !(E.film && V.joue) ? outil.pinceau() : null;
  const parPoint = () => { const i = E.img(), c = cadreDe(E.r()); return V.R.il / (c.l * StudioGeo.tourne(i.l, i.h, c)[0]); };      // un point de l'image d'origine, à l'écran
  let souris = null, dernierP = null;
  function cercle() {                 // le rond du pinceau suit la souris : sa taille, et où le bord commence à fondre
    const p = pinceau(); rond.hidden = !p || !souris || espace; hote.classList.toggle("peint", !!p && !espace); if (rond.hidden) { ailleurs.hidden = true; return; } const i = E.img(), r = Math.max(2, p.r * Math.max(i.l, i.h) * parPoint()), h = hote.getBoundingClientRect(), ailleurs_ = outil.prend && outil.prend(), vise = !!ailleurs_ && (souris.alt || outil.vise()), e = !ailleurs_ && !!p.e !== !!souris.alt, d_ = ailleurs_ && !vise && outil.depuis(V.source(...V.ou({ clientX: souris.x, clientY: souris.y })));
    rond.classList.toggle("vise", vise); ailleurs.hidden = !d_; if (d_) { const [x, y] = versEcran(...d_); Object.assign(ailleurs.style, { left: x + "px", top: y + "px", width: 2 * r + "px", height: 2 * r + "px" }); }
    Object.assign(rond.style, { left: souris.x - h.left + "px", top: souris.y - h.top + "px", width: 2 * r + "px", height: 2 * r + "px" }); rond.classList.toggle("moins", e); const d = 1 - (p.d == null ? 50 : p.d) / 100; rond.firstChild.style.inset = (1 - d) * 50 + "%"; rond.firstChild.hidden = d > .97 || d * r < 3;
  }
  hote.addEventListener("pointermove", ev => { souris = { x: ev.clientX, y: ev.clientY, alt: ev.altKey }; if (!rond.hidden || pinceau()) cercle(); }); hote.addEventListener("pointerleave", () => { if (!geste) { souris = null; rond.hidden = ailleurs.hidden = true; } });
  V.grossit = k => { const p = pinceau(); if (p) { p.grossit(k); cercle(); } return !!p; };
  V.alt = oui => { if (souris && souris.alt !== oui) { souris.alt = oui; cercle(); } };
  function peintTrait(ev) {
    const P = pinceau(), i = E.img(), R = Math.max(i.l, i.h), suite = "trait" + ev.timeStamp, t = { r: P.r, d: P.d, f: P.f }, pas = Math.max(.7 / parPoint(), P.r * R * .05); if (!outil.prend && !!P.e !== ev.altKey) t.e = 1; if (P.c) t.c = 1;
    const ou = e => { const [x, y] = V.source(...V.ou(e)); return [x * i.l, y * i.h]; }; let d = ou(ev), p = ""; const met = ([x, y]) => { p += StudioMasque.code(x / i.l, y / i.h); d = [x, y]; }; if (ev.shiftKey && dernierP) met(dernierP); met(ou(ev)); P.trait(Object.assign({ p }, t), suite);
    V.geste(true); E.bouge && E.bouge(true); glisse(ev, e => { const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; let n = 0; souris = { x: e.clientX, y: e.clientY, alt: e.altKey }; for (const c of l.length ? l : [e]) { const q = ou(c); if (Math.hypot(q[0] - d[0], q[1] - d[1]) >= pas) { met(q); n++; } } cercle(); if (n) P.trait(Object.assign({ p }, t), suite); },
      () => { dernierP = d; const a = StudioMasque.allege(p, i.l, i.h, Math.max(.35 / parPoint(), P.r * R * .02)); P.trait(Object.assign({ p: a }, t), suite); V.geste(false); E.bouge && E.bouge(false); if (P.fini) P.fini(); });
  }

  /* ---------- recadrer ---------- */
  const POIGNEES = ["hg", "h", "hd", "d", "bd", "b", "bg", "g"]; let rogne = null;
  const GRILLES = { tiers: "M33.33 0V100M66.67 0V100M0 33.33H100M0 66.67H100", or: "M38.2 0V100M61.8 0V100M0 38.2H100M0 61.8H100", croix: "M50 0V100M0 50H100", diago: "M0 0L100 100M100 0L0 100", fine: Array.from({ length: 9 }, (_, i) => `M${(i + 1) * 10} 0V100M0 ${(i + 1) * 10}H100`).join(""), rien: "" };
  V.grille = "tiers";
  function marqueCadre(r) {
    if (!rogne) { rogne = D.createElement("div"); rogne.className = "st-rogne"; rogne.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path/></svg>${POIGNEES.map(p => `<i data-p="${p}"></i>`).join("")}<b></b>`; rogne.addEventListener("pointerdown", tireCadre); dessus.replaceChildren(rogne); }
    const c = cadreDe(r), e = etendue(r), i = E.img(), x = (c.x - c.l / 2 - (e.x - e.l / 2)) / e.l, y = (c.y - c.h / 2 - (e.y - e.h / 2)) / e.h; Object.assign(rogne.style, { left: V.R.x + x * V.R.l + "px", top: V.R.y + y * V.R.h + "px", width: c.l / e.l * V.R.l + "px", height: c.h / e.h * V.R.h + "px" });
    rogne.querySelector("path").setAttribute("d", GRILLES[geste && V.penche ? "fine" : V.grille] || ""); const [a, b] = StudioGeo.taille(i.l, i.h, c); rogne.querySelector("b").textContent = `${a} × ${b}`;
  }
  const ouCadre = ev => { const e = etendue(E.r()), r = hote.getBoundingClientRect(); return [(ev.clientX - r.left - V.R.x) / V.R.l * e.l + e.x - e.l / 2, (ev.clientY - r.top - V.R.y) / V.R.h * e.h + e.y - e.h / 2]; };      // en parts de l'image tournée, depuis son milieu
  function borneCadre(a, b, cles) {   // de a (bon) vers b : aussi loin que le cadre tient dans l'image, puis en glissant le long du bord
    const i = E.img(), tient_ = c => c.vide || StudioGeo.dedans(i.l, i.h, c), va = (a, b) => { if (tient_(b)) return b; let n = 0, o = 1; const mi = t => { const c = Object.assign({}, a); for (const k of ["x", "y", "l", "h"]) c[k] = a[k] + (b[k] - a[k]) * t; return c; }; for (let j = 0; j < 18; j++) { const t = (n + o) / 2; if (tient_(mi(t))) n = t; else o = t; } return mi(n); };
    let c = va(a, b); for (const l of cles) { const d = Object.assign({}, c); for (const k of l) d[k] = b[k]; c = va(c, d); } return c;
  }
  const noteCadre = (c, suite) => E.change(r => { r.cadre = Object.assign({}, c, { auto: 0 }); delete r.cadre.v; }, "Recadrer", suite);
  function tireCadre(ev) {
    if (ev.button || espace || pip) return; ev.stopPropagation(); const c0 = cadreDe(E.r()), p = ev.target.dataset.p || "", [x0, y0] = ouCadre(ev), i = E.img(), [W, K] = StudioGeo.tourne(i.l, i.h, c0), suite = "cadre" + ev.timeStamp, mini = Math.max(16 / W, .02), minh = Math.max(16 / K, .02);
    let avant_ = c0;
    regle(ev, e => {
      const [x, y] = ouCadre(e), dx = x - x0, dy = y - y0; let c;
      if (!p) c = borneCadre(avant_, Object.assign({}, c0, { x: c0.x + dx, y: c0.y + dy }), [["x"], ["y"]]);
      else {
        let g = c0.x - c0.l / 2, d = c0.x + c0.l / 2, h = c0.y - c0.h / 2, b = c0.y + c0.h / 2; const s = e.altKey ? 1 : 0;
        if (/g/.test(p)) { g = Math.min(g + dx, d - mini); if (s) d -= dx; } if (/d/.test(p)) { d = Math.max(d + dx, g + mini); if (s) g -= dx; } if (/h/.test(p)) { h = Math.min(h + dy, b - minh); if (s) b -= dy; } if (/b/.test(p)) { b = Math.max(b + dy, h + minh); if (s) h -= dy; }
        if (d - g < mini) { const t = (g + d) / 2; g = t - mini / 2; d = t + mini / 2; } if (b - h < minh) { const t = (h + b) / 2; h = t - minh / 2; b = t + minh / 2; }
        const f = e.shiftKey && !c0.r ? c0.l * W / (c0.h * K) : +c0.r || 0;
        if (f) {                      // une forme tenue : le coin d'en face, ou le milieu du bord d'en face, ne bouge pas
          let l = (d - g) * W, t = (b - h) * K; if (/^[gd]$/.test(p)) t = l / f; else if (/^[hb]$/.test(p)) l = t * f; else if (l / t > f) t = l / f; else l = t * f;
          l /= W; t /= K; if (s || /^[hb]$/.test(p)) { const o = c0.x; g = o - l / 2; d = o + l / 2; } else if (/g/.test(p)) g = d - l; else d = g + l; if (s || /^[gd]$/.test(p)) { const o = c0.y; h = o - t / 2; b = o + t / 2; } else if (/h/.test(p)) h = b - t; else b = h + t;
        }
        c = borneCadre(f ? c0 : avant_, Object.assign({}, c0, { x: (g + d) / 2, y: (h + b) / 2, l: d - g, h: b - h }), f ? [] : [["x", "l"], ["y", "h"]]);
      }
      avant_ = c; noteCadre(c, suite);
    });
  }
  function tourneLibre(ev) {          // tirer hors du cadre : l'image penche
    const c0 = cadreDe(E.r()), r = rogne.getBoundingClientRect(), ox = r.left + r.width / 2, oy = r.top + r.height / 2, t0 = Math.atan2(ev.clientY - oy, ev.clientX - ox), suite = "penche" + ev.timeStamp; V.penche = true;
    regle(ev, e => { let d = (Math.atan2(e.clientY - oy, e.clientX - ox) - t0) * 180 / Math.PI; d = ((d + 540) % 360) - 180; let a = borne(c0.a + d, -45, 45); if (Math.abs(a) < .4) a = 0; V.pose({ a: Math.round(a * 10) / 10 }, suite, c0); }, () => { V.penche = false; V.peint(); });
  }
  V.pose = (plus, suite, de, nom) => {      // change l'angle, la perspective… : le cadre suit, aussi grand que possible, sans coin vide
    const i = E.img(), c0 = de || cadreDe(E.r()), c = Object.assign({}, c0, plus), w = c0.auto ? null : c0.v || { x: c0.x, y: c0.y, l: c0.l, h: c0.h };      // v : le cadre voulu ; redressée, l'image le retrouve
    const n = c.vide ? c : c.auto ? StudioGeo.plusGrand(i.l, i.h, c, +c.r || 0) : StudioGeo.rentre(i.l, i.h, Object.assign({}, c, w)); if (w && !c.vide) n.v = w;
    E.change(r => { r.cadre = Object.assign({}, n); }, nom || "Redresser", suite);
  };
  V.forme = (rapport, nom) => {       // une forme : le plus grand cadre de cette forme ; rien : libre
    const i = E.img(), c = cadreDe(E.r()), f = +rapport || 0; E.change(r => { r.cadre = f ? Object.assign({}, StudioGeo.plusGrand(i.l, i.h, Object.assign({}, c, { r: f }), f), { auto: 1 }) : Object.assign({}, c, { r: 0 }); if (!f) delete r.cadre.r; delete r.cadre.v; }, nom || "Forme du cadre");
  };
  V.quart = sens => {                 // un quart de tour : le cadre tourne avec l'image
    const i = E.img(), c = cadreDe(E.r()), [W, K] = StudioGeo.tourne(i.l, i.h, c), n = Object.assign({}, c, { q: (c.q + (sens > 0 ? 1 : 3)) % 4, x: sens > 0 ? -c.y : c.y, y: sens > 0 ? c.x : -c.x, l: c.h, h: c.l, pv: sens > 0 ? c.ph : -c.ph, ph: sens > 0 ? -c.pv : c.pv }); if (n.r) n.r = 1 / n.r; delete n.v; void W; void K;
    E.change(r => { r.cadre = StudioGeo.rentre(i.l, i.h, n); }, "Tourner");
  };
  V.miroir = axe => {                 // l'image se retourne telle qu'on la voit : l'angle et la perspective se retournent avec elle
    const c = cadreDe(E.r()), h = axe === "h", cote = h !== !!(c.q & 1); E.change(r => { const n = r.cadre = Object.assign({}, c, { a: -c.a, x: h ? -c.x : c.x, y: h ? c.y : -c.y, ph: h ? -c.ph : c.ph, pv: h ? c.pv : -c.pv }); n[cote ? "mx" : "my"] = c[cote ? "mx" : "my"] ? 0 : 1; delete n.v; }, "Miroir");
  };
  V.trace = suite => {                // tracer une ligne sur ce qui devrait être droit : rend de combien elle penche
    hote.classList.add("pipe"); dessus.replaceChildren(); const s = svg("svg", { class: "st-zone" }), l = svg("path", { class: "l" }); s.append(l); hote.append(s); outil = Object.assign({}, outil, { trace: 1 });
    const fin = () => { s.remove(); hote.classList.remove("pipe"); hote.removeEventListener("pointerdown", bas, true); if (outil) delete outil.trace; V.finTrace = null; V.peint(); }, bas = ev => {
      if (ev.button) return; ev.stopPropagation(); const r = hote.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let dx = 0, dy = 0;
      glisse(ev, e => { dx = e.clientX - r.left - x; dy = e.clientY - r.top - y; l.setAttribute("d", `M${x} ${y}l${dx} ${dy}`); }, () => { fin(); if (Math.hypot(dx, dy) > 12) { let t = Math.atan2(dy, dx) * 180 / Math.PI; t = ((t % 90) + 90) % 90; if (t > 45) t -= 90; suite(t); } });
    }; hote.addEventListener("pointerdown", bas, true); V.finTrace = fin;
  };
  V.decale = (dx, dy) => { const i = E.img(), c = cadreDe(E.r()), [W, K] = StudioGeo.tourne(i.l, i.h, c); noteCadre(borneCadre(c, Object.assign({}, c, { x: c.x + dx / W, y: c.y + dy / K }), [["x"], ["y"]]), "fleche"); };

  /* ---------- les zones et les points, par-dessus l'image ---------- */
  const svg = (n, a) => { const e = D.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  function marqueZone() {
    const i = E.img(), z0 = StudioEffets.zone(outil.zone() || {}), R0 = Math.max(i.l, i.h), Z = StudioGeo.zone(i.l, i.h, cadreDe(E.r()), z0), x = V.R.ix + Z.x * V.R.il, y = V.R.iy + Z.y * V.R.ih, k = Math.max(V.R.il, V.R.ih), a = Z.l * k, b = Z.h * k, doux = 1 - z0.d / 100, loin = hote.clientWidth + hote.clientHeight;
    let s = dessus.querySelector("svg.st-zone"); if (!s || s.dataset.g !== z0.g) { s = svg("svg", { class: "st-zone" }); s.dataset.g = z0.g; dessus.replaceChildren(s); s.addEventListener("pointerdown", tireZone); s.innerHTML = z0.g === "rond" ? `<g><ellipse class="l"/><ellipse class="f"/><circle class="p" data-p="l" r="6"/><circle class="p" data-p="L" r="6"/><circle class="p" data-p="h" r="6"/><circle class="p" data-p="H" r="6"/><path class="t"/><circle class="p" data-p="a" r="5"/><circle class="c" data-p="c" r="9"/></g>` : `<g><path class="l"/><path class="f"/><circle class="p" data-p="h" r="6"/><circle class="p" data-p="H" r="6"/><path class="t"/><circle class="p" data-p="a" r="5"/><circle class="c" data-p="c" r="9"/></g>`; }
    const g = s.firstChild, e = n => g.querySelector(n), met = (n, o) => { const c = e(n); for (const j in o) c.setAttribute(j, o[j]); }; g.setAttribute("transform", `translate(${x} ${y}) rotate(${Z.a})`);
    if (z0.g === "rond") { met(".l", { rx: a, ry: b }); met(".f", { rx: a * doux, ry: b * doux }); met("[data-p=l]", { cx: a }); met("[data-p=L]", { cx: -a }); met("[data-p=a]", { cx: a + 26 }); met(".t", { d: `M${a} 0H${a + 26}` }); }
    else { met(".l", { d: `M${-loin} ${-b}H${loin}M${-loin} ${b}H${loin}` }); met(".f", { d: z0.g === "bande" ? `M${-loin} ${-b * doux}H${loin}M${-loin} ${b * doux}H${loin}` : `M${-loin} 0H${loin}` }); met("[data-p=a]", { cx: 90 }); met(".t", { d: "M0 0H90" }); }
    met("[data-p=h]", { cy: b }); met("[data-p=H]", { cy: -b }); void R0;
  }
  function tireZone(ev) {
    const p = ev.target.dataset && ev.target.dataset.p; if (!p || ev.button || espace || pip) return; ev.stopPropagation(); const i = E.img(), R = Math.max(i.l, i.h), z0 = StudioEffets.zone(outil.zone() || {}), de = V.source(...V.ou(ev)), suite = "zone" + ev.timeStamp;
    regle(ev, e => {
      const [x, y] = V.source(...V.ou(e)), n = Object.assign({}, z0), c = Math.cos(rad(z0.a)), s = Math.sin(rad(z0.a)), vx = (x - z0.x) * i.l, vy = (y - z0.y) * i.h;
      if (p === "c") { n.x = z0.x + x - de[0]; n.y = z0.y + y - de[1]; } else if (p === "a") { let t = Math.atan2(vy, vx) * 180 / Math.PI; if (e.shiftKey) t = Math.round(t / 15) * 15; n.a = Math.round(t); }
      else { const u = Math.max(.01, Math.abs(c * vx + s * vy) / R), v = Math.max(.01, Math.abs(c * vy - s * vx) / R); if (/l/i.test(p)) { if (e.shiftKey) n.h = z0.h * u / z0.l; n.l = u; } else { if (e.shiftKey && z0.g === "rond") n.l = z0.l * v / z0.h; n.h = v; } }
      ["x", "y", "l", "h"].forEach(k => { n[k] = +n[k].toFixed(4); }); outil.pose(n, suite);
    });
  }
  function marquePoint() {
    let b = dessus.querySelector(".st-point"); if (!b) { b = D.createElement("button"); b.className = "st-point"; b.title = "À tirer"; dessus.replaceChildren(b); b.addEventListener("pointerdown", ev => { if (ev.button || espace) return; ev.stopPropagation(); const suite = "point" + ev.timeStamp; regle(ev, e => { const p = V.source(...V.ou(e)); outil.pose(p.map(n => +borne(n, -.5, 1.5).toFixed(4)), suite); }); }); }
    const p = outil.point(), [x, y] = p ? versEcran(p[0], p[1]) : [V.R.ix + outil.depart[0] * V.R.il, V.R.iy + outil.depart[1] * V.R.ih]; b.style.left = x + "px"; b.style.top = y + "px";
  }

  function marqueReperes() {          // les ronds de ce qui est réparé, et pour celui qu'on reprend, l'endroit d'où il vient
    const l = outil.reperes(), la = new Map([...dessus.querySelectorAll(".st-repere")].map(e => [e.dataset.n, e])); let s = dessus.querySelector("svg.st-liens"); [...dessus.children].forEach(e => { if (!e.matches(".st-repere,.st-liens")) e.remove(); }); if (!s) { s = svg("svg", { class: "st-liens" }); dessus.prepend(s); }
    const un = (n, e, x, y, plus) => { let b = la.get(n); la.delete(n); if (!b) { b = D.createElement("button"); b.dataset.n = n; b.addEventListener("pointerdown", tireRepere); dessus.append(b); } b.className = "st-repere" + plus; b.tabIndex = -1; b.title = n.endsWith("d") ? "D'où vient ce morceau : à tirer ailleurs" : e.nom + (e.on ? " : à tirer pour le déplacer, ⌫ pour l'ôter" : ""); b.style.left = x + "px"; b.style.top = y + "px"; }; let d = "";
    for (const e of l) { const [x, y] = versEcran(e.x, e.y); un(e.i + "t", e, x, y, (e.on ? " on" : "") + (e.off ? " off" : "")); if (e.de) { const [u, v] = versEcran(...e.de); un(e.i + "d", e, u, v, " de"); const n = Math.hypot(x - u, y - v) || 1; d += `M${u} ${v}L${x + (u - x) / n * 10} ${y + (v - y) / n * 10}`; } } la.forEach(b => b.remove());
    let t = ""; const a = tire_ && l.find(e => e.i === tire_.i); if (a) { const q = StudioMasque.points(a.t.p), w = 2 * a.t.r * Math.max(E.img().l, E.img().h) * parPoint(), ch = (dx, dy) => { let p = ""; for (let k = 0; k < q.length; k += 2) p += (k ? "L" : "M") + versEcran(q[k] + dx, q[k + 1] + dy).join(" "); return q.length === 2 ? p + "l.01 0" : p; }; t = `<path class="o" stroke-width="${w}" d="${ch(0, 0)}"/>` + (a.de ? `<path class="o" stroke-width="${w}" d="${ch(a.de[0] - a.x, a.de[1] - a.y)}"/>` : ""); }
    s.innerHTML = t + (d ? `<path class="n" d="${d}"/><path class="b" d="${d}"/>` : "");
  }
  let tire_ = null;
  function tireRepere(ev) {
    if (ev.button || espace || pip) return; ev.stopPropagation(); const n = ev.currentTarget.dataset.n, i = parseInt(n), quoi = n.endsWith("d") ? "de" : "t", a = V.source(...V.ou(ev)), x0 = ev.clientX, y0 = ev.clientY, suite = "repere" + ev.timeStamp; let loin = false; if (quoi === "t") outil.reprend(i);
    regle(ev, e => { if (!loin && Math.hypot(e.clientX - x0, e.clientY - y0) < 3) return; loin = true; tire_ = { i }; const b = V.source(...V.ou(e)); outil.tire(i, quoi, b[0] - a[0], b[1] - a[1], suite); }, () => { tire_ = null; V.peint(); });
  }

  /* ---------- ce qui est posé sur un film, sur une photo : à prendre, glisser, agrandir, tourner ---------- */
  const ouFilm = ev => { const r = hote.getBoundingClientRect(); return [(ev.clientX - r.left - V.R.x) / V.R.l, (ev.clientY - r.top - V.R.y) / V.R.h]; }, boitesLa = () => !!E.boites && !enCadre() && !tient && pret() && !(outil && (outil.zone || outil.point || outil.reperes));
  const tourne2 = (x, y, a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [x * c - y * s, x * s + y * c]; };
  function boiteSous(ev) { const [u, v] = ouFilm(ev), l = E.boites(), j = 8; for (let n = l.length; n--;) { const b = l[n], [x, y] = tourne2((u - b.x) * V.R.l, (v - b.y) * V.R.h, -b.a); if (Math.abs(x) <= b.l * V.R.l / 2 + j && Math.abs(y) <= b.h * V.R.h / 2 + j) return b; } return null; }      // celle du dessus d'abord
  const AIMANT = 7; let guides = null;
  function tireBoite(ev, b, p) {
    const tete = !!ev.target.closest(".st-boite.tete");
    const [u0, v0] = ouFilm(ev), suite = "boite" + ev.timeStamp, L = V.R.l, H = V.R.h, l0 = b.l * L, h0 = b.h * H, cx0 = b.x * L, cy0 = b.y * H; let loin = false;
    regle(ev, e => {
      const [u, v] = ouFilm(e), dx = (u - u0) * L, dy = (v - v0) * H; if (!loin && Math.hypot(dx, dy) < 3) return; loin = true; guides = null;
      if (!p) {                       // glisser : les bords et le milieu s'aimantent au film et aux autres objets
        let x = cx0 + dx, y = cy0 + dy; if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) y = cy0; else x = cx0; }
        if (!e.altKey) { const co = Math.abs(Math.cos(rad(b.a))), si = Math.abs(Math.sin(rad(b.a))), bl = (l0 * co + h0 * si) / 2, bh = (l0 * si + h0 * co) / 2, autres = E.boites().filter(o => o.id !== b.id && !o.a), X = [0, L / 2, L, L * .05, L * .95], Y = [0, H / 2, H, H * .05, H * .95]; autres.forEach(o => { X.push(o.x * L, (o.x - o.l / 2) * L, (o.x + o.l / 2) * L); Y.push(o.y * H, (o.y - o.h / 2) * H, (o.y + o.h / 2) * H); });
          const colle = (c, d, l) => { let m = null; for (const t of l) for (const k of [0, -d, d]) { const q = Math.abs(c + k - t); if (q < AIMANT && (!m || q < m.q - .01)) m = { q, c: t - k, t }; } return m; }, a = colle(x, bl, X), c = colle(y, bh, Y); if (a) x = a.c; if (c) y = c.c; guides = [a ? a.t : null, c ? c.t : null]; }
        E.poseBoite(b.id, { x: x / L, y: y / H }, suite); return;
      }
      if (p === "a") { let a = Math.atan2(v * H - cy0, u * L - cx0) * 180 / Math.PI - (tete ? -90 : 90); a = ((a + 900) % 360) - 180; const q = Math.round(a / 45) * 45; if (e.shiftKey) a = Math.round(a / 15) * 15; else if (Math.abs(a - q) < 3) a = q; E.poseBoite(b.id, { a: Math.round(a === -180 ? 180 : a) }, suite); return; }
      const [qx, qy] = tourne2(dx, dy, -b.a), sx = /d/.test(p) ? 1 : /g/.test(p) ? -1 : 0, sy = /b/.test(p) ? 1 : /h/.test(p) ? -1 : 0, centre = e.altKey ? 2 : 1;      // ⌥ : autour du milieu
      if (sx && sy) { const d = Math.hypot(l0, h0), k = Math.max(.04, 1 + (qx * sx * l0 + qy * sy * h0) / d / d * centre), [mx, my] = tourne2(sx * l0 * (k - 1) / 2, sy * h0 * (k - 1) / 2, b.a); E.poseBoite(b.id, centre === 2 ? { k, x: b.x, y: b.y } : { k, x: b.x + mx / L, y: b.y + my / H }, suite); }
      else { const l = Math.max(12, l0 + qx * sx * centre), h = Math.max(8, h0 + qy * sy * centre), [mx, my] = tourne2(sx * (l - l0) / 2, sy * (h - h0) / 2, b.a); E.poseBoite(b.id, Object.assign(sx ? { l: l / L } : { h: h / H }, centre === 2 ? null : { x: b.x + mx / L, y: b.y + my / H }), suite); }
    }, () => { guides = null; V.peint(); });
  }
  let survol = null; hote.addEventListener("pointermove", ev => { if (ev.buttons || !boitesLa() || V.joue) return; const b = ev.target === toile || ev.target === hote || ev.target === dessus || ev.target.closest(".st-boite") ? boiteSous(ev) : null, n = b ? b.id : null; if (n !== survol) { survol = n; hote.classList.toggle("sur", !!n); marques(E.r()); } });
  function marqueBoites() {
    const l = boitesLa() && !V.joue && !V.essai && !V.essaiFilm ? E.boites().filter(b => b.on || b.id === survol) : []; if (!l.length && !guides) { dessus.querySelectorAll(".st-boite,.st-guide").forEach(e => e.remove()); return false; }
    const la = new Map([...dessus.querySelectorAll(".st-boite")].map(e => [e.dataset.id, e])); [...dessus.children].forEach(e => { if (!e.matches(".st-boite,.st-guide")) e.remove(); });
    for (const b of l) {
      const sorte = b.on ? (b.cotes ? "cotes" : "") + (b.haut ? " haut" : "") : "non"; let e = la.get(b.id); la.delete(b.id); if (!e || e.dataset.sorte !== sorte) { const n = D.createElement("div"); n.className = "st-boite" + (b.on ? " on" : ""); n.dataset.id = b.id; n.dataset.sorte = sorte; if (b.on) n.innerHTML = ["hg", "hd", "bd", "bg"].concat(b.cotes ? ["g", "d"] : [], b.haut ? ["h", "b"] : [], ["a"]).map(p => `<i data-p="${p}"></i>`).join(""); n.addEventListener("pointerdown", ev => { if (ev.button || espace || pip) return; const c = E.boites().find(x => x.id === n.dataset.id); if (!c) return; ev.stopPropagation(); if (!c.on) E.prendBoite(c.id); tireBoite(ev, c, ev.target.dataset.p || ""); }); if (e) e.replaceWith(n); else dessus.append(n); e = n; }
      Object.assign(e.style, { left: V.R.x + b.x * V.R.l + "px", top: V.R.y + b.y * V.R.h + "px", width: Math.max(10, b.l * V.R.l) + "px", height: Math.max(10, b.h * V.R.h) + "px", transform: `translate(-50%,-50%) rotate(${b.a}deg)` });
      if (b.on && !geste) { const R = b.h * V.R.h / 2, a = rad(b.a), la_ = d => { const x = V.R.x + b.x * V.R.l - Math.sin(a) * d, y = V.R.y + b.y * V.R.h + Math.cos(a) * d; return x > 12 && y > 12 && x < hote.clientWidth - 12 && y < hote.clientHeight - 12; }, bas = la_(R + 28), haut = !bas && la_(-R - 28); e.classList.toggle("tete", haut); e.classList.toggle("dedans", !bas && !haut); }      // la poignée qui tourne reste à portée : dessous, sinon dessus, sinon dedans
    }
    la.forEach(e => e.remove()); dessus.querySelectorAll(".st-guide").forEach(e => e.remove()); if (guides) guides.forEach((g, i) => { if (g == null) return; const e = D.createElement("i"); e.className = "st-guide"; Object.assign(e.style, i ? { left: V.R.x + "px", top: V.R.y + g + "px", width: V.R.l + "px", height: "1px" } : { left: V.R.x + g + "px", top: V.R.y + "px", width: "1px", height: V.R.h + "px" }); dessus.append(e); }); return true;
  }
  function marques(r) {
    if (boitesLa() && !pip && pret()) { dessus.hidden = false; if (marqueBoites()) return; }
    if (pip || !outil || !E.img() || V.essai && !outil.cadre || E.film && V.joue) { dessus.hidden = true; return; } dessus.hidden = tient || (V.essai && !!outil.cadre) || false;
    if (outil.cadre) marqueCadre(r); else if (outil.reperes) marqueReperes(); else if (outil.zone && outil.zone()) { if (/^(rond|bande|degrade)$/.test(outil.zone().g) && !pinceau()) marqueZone(); else dessus.replaceChildren(); } else if (outil.point) marquePoint(); else dessus.replaceChildren();
  }
  function marqueSuivis(r) {          // qui l'on suit, encadré ; et, pendant qu'on recadre, où est le cadre qui le suit
    const i = E.img(), voit = E.suivis && i && pret() && !V.essai && !V.essaiFilm && !tient, l = voit ? E.suivis() : [], k = voit && enCadre() ? E.enRoute() : null; suivis.hidden = !l.length && !k; if (suivis.hidden) return; const c = enCadre() ? etendue(r) : cadreDe(r), b = (x0, y0, x1, y1, s) => `<i class="${s}" style="left:${V.R.ix + x0 * V.R.il}px;top:${V.R.iy + y0 * V.R.ih}px;width:${(x1 - x0) * V.R.il}px;height:${(y1 - y0) * V.R.ih}px"></i>`;
    suivis.innerHTML = l.map(e => { const p = [[e[0], e[1]], [e[2], e[1]], [e[0], e[3]], [e[2], e[3]]].map(([x, y]) => StudioGeo.ou(i.l, i.h, c, x * 2 - 1, y * 2 - 1)), x = p.map(z => z[0]), y = p.map(z => z[1]); return b(Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y), "qui"); }).join("") + (k ? b((k.x - k.l / 2 - c.x + c.l / 2) / c.l, (k.y - k.h / 2 - c.y + c.h / 2) / c.h, (k.x + k.l / 2 - c.x + c.l / 2) / c.l, (k.y + k.h / 2 - c.y + c.h / 2) / c.h, "ou") : "");
  }
  V.outil = o => { const c0 = enCadre(); outil = o || null; rogne = null; dessus.replaceChildren(); hote.classList.toggle("cadre", enCadre()); if (c0 !== enCadre()) ditZoom(); else if (c0 && V.R && V.R.l) marqueCadre(E.r()); cercle(); V.peint(); };      // le cadre reste là d'une image à l'autre, sans clignoter
  V.enCadre = enCadre; V.couleur = couleur;

  const veille = new F.ResizeObserver(() => { V.peint(); if (!z) F.requestAnimationFrame(ditZoom); }); veille.observe(hote);
  V.ferme = () => { fini = true; veille.disconnect(); clearTimeout(calme); if (prevu) F.cancelAnimationFrame(prevu); };
  return V;
}
