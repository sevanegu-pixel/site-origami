/* Origami Atelier : l'outil « Découper » (outils.js). Le contour de l'objet choisi se dessine par-dessus la page, avec des points, comme une ligne :
     un clic sur le contour pose un point, et le même geste, en glissant, le tire aussitôt ; ⌥ en glissant un côté droit le déplace en entier ;
     un double-clic sur un point le retire, glisser un point le déplace ; Maj + clic sur des points en choisit plusieurs (⌘A : tous), que les
     boutons de la barre, les flèches, ⌫ et un glissé prennent ensemble ;
     un point est un angle, un angle arrondi ou une courbe (deux tiges à tirer ; ⌥ : une seule à la fois).
   Une forme peut avoir plusieurs morceaux (des trous, des îlots) : leurs points se comptent à la suite (ouPoint, dans moteur.js).
   Il part de la forme que l'objet a déjà : une forme toute faite, des bords tordus, des coins arrondis, la découpe du gabarit, ou son cadre.
   Rien ne change tant qu'on n'y touche pas ; ensuite la forme est rangée dans g.tr (g.forme = "perso"), et moteur.js en fait la découpe.
   L'image, elle, reste entière : ce qui est coupé se voit en transparence, et revient si l'on tire un point ou si l'on retire la découpe.
   Dessinée sur ordinateur, elle vaut aussi pour la tablette et le téléphone tant qu'ils avaient la même forme. */
"use strict";
let ptForme = null;                   // le point choisi : { s, i }, et l, les points choisis ensemble (Maj + clic), i compris
const ptsChoisis = () => ptForme && ptForme.s === sel ? (ptForme.l || [ptForme.i]) : [];
let futurForme = null;                // l'endroit du contour où un clic poserait un point : { j, t, x, y }
let poseForme = 0;                     // le rang, dans une suite de clics, de celui qui vient de poser un point : le double-clic qui l'a posé ne le retire pas
let fantome = null;                   // l'image entière, montrée en transparence : { m, src, n }
const ROND = 0.5523;                  // la tige d'un quart de cercle, pour un rayon de 1
const centieme = v => +v.toFixed(2);
const ovale = (x, y, a, b) => { const u = a * ROND, v = b * ROND; return [[x, y - b, "c", x - u, y - b, x + u, y - b], [x + a, y, "c", x + a, y - v, x + a, y + v], [x, y + b, "c", x + u, y + b, x - u, y + b], [x - a, y, "c", x - a, y + v, x - a, y - v]].map(p => p.map(n => typeof n === "number" ? centieme(n) : n)); };

/* ---------- d'une découpe CSS à des points ---------- */
function morceaux(t, sep) {           // coupe un texte à chaque sep qui n'est pas entre parenthèses
  const r = [""]; let n = 0;
  for (const c of t) { if (c === "(") n++; if (c === ")") n--; if (c === sep && !n) r.push(""); else r[r.length - 1] += c; }
  return r.map(x => x.trim()).filter(Boolean);
}
const longueurCss = (t, base) => { let r = 0; String(t).replace(/calc|[()]/g, "").replace(/([+-]?)\s*(\d*\.?\d+(?:e[+-]?\d+)?)(%|px)?/gi, (x, s, n, u) => { r += (s === "-" ? -1 : 1) * n * (u === "%" ? base / 100 : 1); return ""; }); return r; };
function allegeForme(p, w, h) {       // un contour échantillonné (vague, bord à la main) : les points qui ne le dévient pas d'un demi-pixel s'en vont
  if (p.length < 13) return p;
  const garde = new Set([0]), X = p.map(q => [q[0] * w / 100, q[1] * h / 100]); let loin = 0, m = -1;
  X.forEach((q, i) => { const d = Math.hypot(q[0] - X[0][0], q[1] - X[0][1]); if (d > m) { m = d; loin = i; } }); garde.add(loin);
  const coupe = (a, b) => {
    const A = X[a % X.length], B = X[b % X.length], l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; let k = -1, d = 0.5;
    for (let i = a + 1; i < b; i++) { const q = X[i % X.length], e = Math.abs((B[0] - A[0]) * (A[1] - q[1]) - (A[0] - q[0]) * (B[1] - A[1])) / l; if (e > d) { d = e; k = i; } }
    if (k > 0) { garde.add(k % X.length); coupe(a, k); coupe(k, b); }
  };
  coupe(0, loin); coupe(loin, X.length);
  return p.filter((q, i) => garde.has(i));
}
function pointsDe(css, w, h) {        // une découpe CSS (forme toute faite, bords tordus, gabarit) en points ; rien si elle ne s'y prête pas
  const m = /^(polygon|ellipse|circle|inset)\((.*)\)\s*[\w-]*$/.exec(String(css || "").trim()); if (!m) return null;
  const pc = (x, y) => [centieme(x / w * 100), centieme(y / h * 100)];
  if (m[1] === "polygon") {
    const p = morceaux(m[2], ",").filter(x => !/^(nonzero|evenodd)$/.test(x)).map(x => { const [a, b] = morceaux(x, " "); return pc(longueurCss(a, w), longueurCss(b, h)); }).filter((q, i, l) => { const z = l[(i || l.length) - 1]; return l.length < 4 || Math.hypot((q[0] - z[0]) * w, (q[1] - z[1]) * h) > 30; });      // deux points au même endroit n'en font qu'un
    return p.length > 2 ? allegeForme(p, w, h) : null;
  }
  if (m[1] === "inset") { const [t, r = t, b = t, l = r] = morceaux(m[2].split(" round ")[0], " "), x0 = longueurCss(l, w), y0 = longueurCss(t, h), x1 = w - longueurCss(r, w), y1 = h - longueurCss(b, h); return [pc(x0, y0), pc(x1, y0), pc(x1, y1), pc(x0, y1)]; }
  const [ray, au] = m[2].split(/\s*\bat\s+/), c = morceaux(au || "50% 50%", " "), cx = longueurCss(c[0], w), cy = longueurCss(c[1], h), r = morceaux(ray, " "), pres = Math.min(cx, w - cx), haut = Math.min(cy, h - cy);
  const a = m[1] === "circle" ? /\d/.test(r[0] || "") ? longueurCss(r[0], Math.hypot(w, h) / Math.SQRT2) : Math.min(pres, haut) : /\d/.test(r[0] || "") ? longueurCss(r[0], w) : pres, b = m[1] === "circle" ? a : /\d/.test(r[1] || "") ? longueurCss(r[1], h) : haut;
  return ovale(cx / w * 100, cy / h * 100, a / w * 100, b / h * 100);
}
const CADRE_FORME = () => [[0, 0], [100, 0], [100, 100], [0, 100]];
const tailleForme = e => { const r = e.getBoundingClientRect(), k = repere(e).ech || 1; return e.offsetWidth ? [e.offsetWidth, e.offsetHeight] : [r.width / k || 1, r.height / k || 1]; };
function rayonsForme(e) {             // les coins arrondis d'un objet, en pixels : [haut gauche, haut droite, bas droite, bas gauche] ; « ovale » quand ils en font le tour
  const [w, h] = tailleForme(e), lit = x => { const cs = win.getComputedStyle(x); return ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(k => { const v = cs[`border${k}Radius`].split(" "); return [longueurCss(v[0], w), longueurCss(v[1] || v[0], v[1] ? h : /%/.test(v[0]) ? h : w)]; }); };
  let r = lit(e); if (!r.some(x => x[0] > 0) && mediaDe(e)) r = lit(mediaDe(e));
  if (r.every(x => x[0] >= w / 2 - 1 && x[1] >= h / 2 - 1)) return "ovale";
  return r.map(x => Math.min(x[0], x[1], w / 2, h / 2));
}
function formeDepart(s) {             // la forme que l'objet a en ce moment, en points
  const e = trouve(s), g = geoDe(s) || {}, [w, h] = tailleForme(e);
  if (g.forme === "perso" && g.tr && (g.tr.p || []).length > 2) return copie(g.tr);
  const p = pointsDe(coupeDe(g) || win.getComputedStyle(e).clipPath, w, h); if (p) return { p, l: Math.round(w), h: Math.round(h) };
  const r = rayonsForme(e); if (r === "ovale") return { p: ovale(50, 50, 50, 50), l: Math.round(w), h: Math.round(h) };
  const part = r.map(v => Math.min(100, Math.round(v / (Math.min(w, h) / 2 || 1) * 100))), tr = { p: CADRE_FORME(), l: Math.round(w), h: Math.round(h) };
  if (part.every(v => v === part[0])) { if (part[0]) tr.r = part[0]; } else tr.p.forEach((q, i) => q.push(part[i]));
  return tr;
}

/* ---------- ce qui se découpe ---------- */
function objetForme(e) {              // l'objet à découper quand on vise e : une image de fond se découpe par la bande de page qui la montre
  while (e && e !== doc.body && /^(IMG|VIDEO|PICTURE|DIV|SPAN)$/.test(e.tagName) && mediaDeFond(e)) e = bandeFond(e);
  return e && e !== doc.body && e !== doc.documentElement ? e : null;
}
function choisitForme(t) {
  const e = t && objetForme(t); ptForme = null; futurForme = null;
  rubVoulue = "forme"; choisit(e, false, true);
}
function refusForme() {               // pourquoi l'objet choisi ne se découpe pas ; rien quand il se découpe
  const e = sel && trouve(sel), a = ajout();
  if (!e || e === doc.body) return "Cliquer sur une image, une vidéo, un texte ou une zone : son contour apparaît, avec des points à tirer.";
  if (sels.length > 1) return "Un seul objet à la fois : cliquer sur celui à découper.";
  if (verrou(sel)) return "Cet objet est verrouillé. ⌘L le déverrouille.";
  if (estSepSite(e) || (a && a.type === "separateur")) return "Un séparateur a déjà sa forme : elle se règle dans le volet de droite.";
  if (a && a.type === "ligne") return "Une ligne se dessine avec ses propres points : cliquer dessus en ajoute un.";
  return "";
}
const formeEnMain = () => outil === "decouper" && mode === "edit" && !!doc && !refusForme();

/* ---------- ranger la forme ---------- */
const etatForme = g => JSON.stringify([(g || {}).forme || "", (g || {}).forme === "perso" ? g.tr : 0, (g || {}).forme ? 0 : (g || {}).bords || 0]);
function ecrisForme(s, tr, refaite) {      // refaite : elle vient d'être recalculée par la banque de formes (formes.js)
  const it = itemDe(s, true), g = geoDe(s, true), avant = etatForme(g), c = it.c, e = trouve(s), [w, h] = tailleForme(e);
  const autres = placesDe(it).filter(q => q !== appareil), suivent = appareil === "d" ? autres.filter(q => etatForme(it[q]) === avant) : [], r = g.forme === "perso" ? 0 : rayonsForme(e);
  if (r === "ovale" || (r && r.some(v => v > 0))) {      // ses coins arrondis passent dans la forme ; ils valaient pour tous les appareils : les autres les gardent ainsi
    autres.forEach(q => { if (!suivent.includes(q) && !(it[q] || {}).forme) Object.assign(it[q] = it[q] || {}, { forme: "perso", tr: formeDepart(s) }); });
    delete c.rond; delete c.rayons; c.rayon = 0;
  }
  if (tr.de && !refaite && !(g.tr && g.tr.de && JSON.stringify([g.tr.p, g.tr.m]) === JSON.stringify([tr.p, tr.m]))) delete tr.de;      // un point changé à la main : ce n'est plus une forme de la banque
  tr.l = Math.round(w); tr.h = Math.round(h); g.forme = "perso"; g.tr = tr;
  suivent.forEach(q => Object.assign(it[q] = it[q] || {}, { forme: "perso", tr: copie(tr) }));
}
function poseLaForme(s, tr) { ecrisForme(s, tr); rendu(); valide(); peint(); }      // un changement d'un coup (pas un glissé)
function regleTrace(s, k, v) {        // une case du volet : arrondi de tous les angles, tremblé…
  if (!trouve(s)) return;
  const tr = formeDepart(s);
  if (/^de\./.test(k)) { const n = tr.de && Formes.refait(tr, k.slice(3), v, tailleForme(trouve(s))); if (n) ecrisForme(s, n, true); return; }      // un réglage de la forme de la banque : elle se redessine
  if (/^au\./.test(k)) { if (!tr.au) return; const x = k.slice(3); if (v === undefined || v === false) delete tr.au[x]; else tr.au[x] = v; }      // la flèche d'effet : un effet qu'elle commande, sa courbe
  else if (v === undefined) delete tr[k]; else tr[k] = v;
  if (k === "r") { morceauxForme(tr).forEach(P => P.forEach((p, i) => { if (!estCourbe(p)) P[i] = p.slice(0, 2); })); if (tr.de && tr.de.v) tr.de.v.arr = v || 0; }
  ecrisForme(s, tr);
}
function retireForme() {              // l'objet entier, sans découpe (celle du gabarit comprise)
  const it = itemDe(sel, true), avant = etatForme(geoDe(sel, true)), qs = placesDe(it).filter(q => q === appareil || (appareil === "d" && etatForme(it[q]) === avant));
  ptForme = null; qs.forEach(q => { const g = it[q] = it[q] || {}; delete g.forme; delete g.tr; delete g.bords; }); rendu();
  const cp = win.getComputedStyle(trouve(sel)).clipPath; if (cp && cp !== "none") { qs.forEach(q => { it[q].forme = "sans"; }); rendu(); }
  valide(); peint();
}
const typePoint = (tr, i) => { const p = lePoint(tr, i); return estCourbe(p) ? "c" : (typeof p[2] === "number" ? p[2] : +tr.r || 0) > 0 ? "r" : "a"; };
function changePoint(t, v) {          // les points choisis deviennent des angles (a), des angles arrondis (r, de v %) ou des courbes (c)
  const tr = formeDepart(sel), [w, h] = tailleForme(trouve(sel));
  typeDesPoints(tr, ptsChoisis(), t, v, w, h); ecrisForme(sel, tr); rendu();
}
function typeDesPoints(tr, l, t, v, w, h) {      // dans une forme large de w et haute de h (pixels) ; l : les rangs des points
  l.map(i => ouPoint(tr, i)).filter(Boolean).forEach(({ P: P_, j: i, n }) => {
  const p = P_[i];
  if (t === "c") {
    if (estCourbe(p)) return;
    const a = P_[(i - 1 + n) % n], b = P_[(i + 1) % n], la = Math.hypot((p[0] - a[0]) * w, (p[1] - a[1]) * h), lb = Math.hypot((b[0] - p[0]) * w, (b[1] - p[1]) * h);      // les tiges suivent la direction de ses voisins, chacune d'un tiers de son côté
    const ux = (b[0] - a[0]) * w, uy = (b[1] - a[1]) * h, l = Math.hypot(ux, uy) || 1, tige = d => [centieme(p[0] + ux / l * d / 3 / w), centieme(p[1] + uy / l * d / 3 / h)];
    P_[i] = [p[0], p[1], "c", ...tige(-la), ...tige(lb)];
  } else P_[i] = t === "r" ? [p[0], p[1], v == null ? (!estCourbe(p) && p[2] > 0 ? p[2] : +tr.r > 0 ? +tr.r : 50) : v] : +tr.r > 0 ? [p[0], p[1], 0] : [p[0], p[1]];
  });
}
function retireDesPoints(tr, l) {     // l : leurs rangs ; un morceau qui n'a plus trois points s'en va avec eux ; faux si la forme entière y passait
  const M = morceauxForme(tr).map(P => P.slice()); let d = 0; const reste = M.map(P => { const r = P.filter((p, j) => !l.includes(d + j)); d += P.length; return r; }).filter(P => P.length > 2);
  if (!reste.length) return false;
  tr.p = reste[0]; if (reste.length > 1) tr.m = reste.slice(1); else delete tr.m; return true;
}
function retirePointForme(i) {        // i : ce point ; sans i : tous les points choisis
  const tr = formeDepart(sel), l = (i == null ? ptsChoisis() : [i]).filter(k => lePoint(tr, k));
  if (!l.length) return; if (!retireDesPoints(tr, l)) { dit("Une forme garde au moins trois points"); return; }
  ptForme = null; poseLaForme(sel, tr);
}
function deplacePoint(p, dx, dy) { p[0] = centieme(p[0] + dx); p[1] = centieme(p[1] + dy); if (estCourbe(p)) [3, 4, 5, 6].forEach(k => { p[k] = centieme(p[k] + (k % 2 ? dx : dy)); }); return p; }
function glisseUnPoint(tr, j, t) {    // un point de plus au milieu du côté j (rang dans tousCotes), sans changer le dessin ; rend son rang parmi les points
  const c = tousCotes(tr)[j], o = ouPoint(tr, c.i), i = o.j, P_ = o.P, q = P_[(i + 1) % P_.length];
  if (c.coin) return c.i;             // l'arrondi d'un angle : c'est déjà un point
  if (c.droit) { P_.splice(i + 1, 0, surCourbe(...c.k, t).map(centieme)); return c.i + 1; }
  const [[, ab, u, z], [, v, cd]] = coupeCourbe(c.k, t), f = x => x.map(centieme);
  if (estCourbe(P_[i])) P_[i].splice(5, 2, ...f(ab)); if (estCourbe(q)) q.splice(3, 2, ...f(cd));
  P_.splice(i + 1, 0, [...f(z), "c", ...f(u), ...f(v)]); return c.i + 1;
}

/* ---------- sur la page ---------- */
function vueForme(e) {                // d'un point de la forme (0 à 100) à la scène, et l'inverse, avec la rotation, l'échelle, le miroir et l'inclinaison de l'objet
  const cs = win.getComputedStyle(e), loupe = e.__mepLoupe && !mediaDeFond(e) ? zoomImage(e.__mepLoupe.c) : 0, [w, h] = tailleForme(e), r = e.getBoundingClientRect();
  let m = new DOMMatrix(); if (cs.rotate && cs.rotate !== "none") m = m.rotate(angleDe(cs.rotate) * 180 / Math.PI);
  if (cs.scale && cs.scale !== "none") { const s = cs.scale.split(" ").map(Number); m = m.scale(s[0], s[1] == null ? s[0] : s[1]); }
  if (cs.transform && cs.transform !== "none") m = m.multiply(new DOMMatrix(cs.transform));
  const k = loupe ? 1 / loupe : 1, M = [m.a, m.b, m.c, m.d], [a, b, c, d] = (portee(e) ? fois(matBoites(e), M) : M).map(v => v * k).map(v => v * zoom * zoomDe(e)), D = a * d - b * c || 1, p = loupe ? repere(e) : null, o = p ? { x: p.cx, y: p.cy } : versScene(r.left + r.width / 2 + win.scrollX, r.top + r.height / 2 + win.scrollY);      // une image grossie dans son cadre : son cadre
  return { w, h, cx: o.x, cy: o.y, m: [a, b, c, d], droit: Math.abs(b) < 1e-4 && Math.abs(c) < 1e-4, ux: Math.hypot(a, b) * w / 100 || 1, uy: Math.hypot(c, d) * h / 100 || 1,
    vers: q => { const x = (q[0] - 50) / 100 * w, y = (q[1] - 50) / 100 * h; return [o.x + a * x + c * y, o.y + b * x + d * y]; },
    depuis: (X, Y) => { const u = X - o.x, v = Y - o.y; return [(d * u - c * v) / D / w * 100 + 50, (a * v - b * u) / D / h * 100 + 50]; } };
}
function fantomeForme(e, V, bord) {   // l'image entière en transparence, hors de la forme
  const m = mediaDe(e); if (!m) { fantome = null; return null; }
  const src = m.tagName === "IMG" ? m.currentSrc || m.src : "video";
  if (!fantome || fantome.m !== m || fantome.src !== src) {
    const n = document.createElement(m.tagName === "IMG" ? "img" : "canvas"), H = document.createElement("div"); H.className = "dec-fantome"; H.appendChild(n); fantome = { m, src, H, n };
    if (m.tagName === "IMG") { n.alt = ""; n.draggable = false; n.src = src; } else { n.width = Math.min(960, m.videoWidth || 1); n.height = Math.round(n.width * (m.videoHeight || 1) / (m.videoWidth || 1)); try { n.getContext("2d").drawImage(m, 0, 0, n.width, n.height); } catch (err) {} }
  }
  const { H, n } = fantome, cs = win.getComputedStyle(m), c = (itemDe(sel) || {}).c || {}, f = q => `${(q[0] / 100 * V.w).toFixed(1)} ${(q[1] / 100 * V.h).toFixed(1)}`;
  H.style.cssText = `left:${V.cx - V.w / 2}px;top:${V.cy - V.h / 2}px;width:${V.w}px;height:${V.h}px;transform:matrix(${V.m.map(v => +v.toFixed(5)).join(",")},0,0);clip-path:path(evenodd,"M0 0H${V.w}V${V.h}H0Z${bord.map(c => "M" + c.map(f).join("L") + "Z").join("")}")`;
  n.style.cssText = `object-fit:${cs.objectFit};object-position:${cs.objectPosition};` + (m !== e ? `scale:${cs.scale};transform:${cs.transform};transform-origin:${cs.transformOrigin}` : zoomImage(c) ? `transform:${transfoZoom(c)}` : "");
  return H;
}
function decoupeAJour() {             // appelée à chaque image par la boucle de l'éditeur ; rend faux quand le dessin ordinaire convient (une ligne, un séparateur)
  const non = refusForme(), e = sel && trouve(sel); if (non && e && e !== doc.body && !verrou(sel)) { peintBarreDec(); return false; }
  const ici = survol && survol !== e && survol.isConnected && bouclier.hidden ? repere(survol) : null, V = non ? null : vueForme(e), g = V ? geoDe(sel) || {} : {}, c = V ? (itemDe(sel) || {}).c || {} : {};
  const sig = JSON.stringify(["decoupe", ici, sel, appareil, zoom, non, V && [V.w, V.h, V.cx, V.cy, V.m], g.forme, g.tr, g.bords, c.rond, c.rayon, c.rayons, c.posx, c.posy, c.zoom, c.fit, ptForme, futurForme, guides, bulle, guides.length ? [win.scrollX, win.scrollY] : 0]);
  if (sig === signature) return true;
  signature = sig; calque.textContent = "";
  if (ici && !ici.rien) boite(ici, "survol", nomDe(survol));
  peintBarreDec();
  if (!V) return true;
  if (bouclier.hidden) {               // la barre se range là où elle cache le moins l'objet : au bas de la page, sinon en haut
    const B = $("#dec-barre"), b = B.offsetHeight + 24, z = [[0, 0], [100, 0], [100, 100], [0, 100]].map(q => V.vers(q)[1]), H = scene.clientHeight, cache = (h0, h1) => Math.max(0, Math.min(h1, Math.max(...z)) - Math.max(h0, Math.min(...z)));
    B.classList.toggle("haut", cache(0, b) + 40 < cache(H - b, H));
  }
  const tr = formeDepart(sel), T = Object.assign({}, tr, { l: V.w, h: V.h }), aff = tailleTrace(tr, g), cotes = tousCotes(aff), bord = contoursForme(aff), ch = ptsChoisis(), pt = ch.length === 1 && lePoint(tr, ch[0]) ? ch[0] : -1, P1 = pt < 0 ? null : lePoint(tr, pt), tous = tousPoints(tr);
  const f = q => V.vers(q).map(v => v.toFixed(1)).join(" "), trace = l => l.map(x => x.droit ? `L${f(x.k[3])}` : `C${f(x.k[1])} ${f(x.k[2])} ${f(x.k[3])}`).join("");
  const F = fantomeForme(e, V, bord); if (F) calque.appendChild(F);
  const S = document.createElement("div"); S.className = "dec-traits";
  S.innerHTML = `<svg><path class="cadre" d="M${CADRE_FORME().map(f).join("L")}Z"/>${["ombre", "trait"].map(x => `<path class="${x}" d="${bord.map(c => "M" + c.map(f).join("L") + "Z").join("")}"/>`).join("")}`
    + (P1 && estCourbe(P1) ? `<path class="tige-l" d="M${f([P1[3], P1[4]])}L${f(P1)}L${f([P1[5], P1[6]])}"/>` : "")
    + cotes.map((x, j) => `<path class="cote" data-j="${j}" d="M${f(x.k[0])}${trace([x])}"/>`).join("") + `</svg>`;
  calque.appendChild(S);
  S.querySelectorAll(".cote").forEach(x => { const j = +x.dataset.j;
    x.addEventListener("mousedown", ev => tireCote(ev, j)); x.addEventListener("mouseleave", () => { futurForme = null; });
    x.addEventListener("mousemove", ev => { const q = sourisScene(ev), r = presDuCote(cotes[j], V, q.x, q.y); futurForme = cotes[j].coin || tous.some(p => { const z = V.vers(p); return Math.hypot(z[0] - r.x, z[1] - r.y) < 12; }) ? null : { j, t: r.t, x: r.x, y: r.y }; }); });
  const rond = (cl, q, titre, fn) => { const n = document.createElement("i"), z = V.vers(q); n.className = cl; n.title = titre; n.style.left = z[0] + "px"; n.style.top = z[1] + "px"; if (fn) n.addEventListener("mousedown", fn); calque.appendChild(n); return n; };
  if (futurForme) { const n = rond("point futur", [0, 0], ""); n.style.left = futurForme.x + "px"; n.style.top = futurForme.y + "px"; }
  tous.forEach((p, i) => rond("point " + typePoint(tr, i) + (ch.includes(i) ? " choisi" : ""), p, "Glisser. Double-clic : retirer ce point. Maj + clic : en choisir plusieurs", ev => tirePointForme(ev, i)));
  if (P1 && estCourbe(P1)) [3, 5].forEach(k => rond("tige", [P1[k], P1[k + 1]], "Tirer la courbe (⌥ : cette tige seule)", ev => tireTige(ev, pt, k)));
  dessineAu(tr, V);
  peintGuides();
  return true;
}
/* ---------- la flèche d'effet (tr.au, voir forceAu dans moteur.js) ---------- */
const AU_EFFETS = [["trm", "Trembler"], ["fon", "Fondre"], ["ron", "Ronger"], ["ond", "Onduler"]];
function dessineAu(tr, V) { const u = auDe(tr); if (u) dessineFleche(u, V, tireAu); }
function dessineFleche(u, V, tire) {   // sur la page : le trait, sa pointe, et ses deux bouts à tirer (le trait lui-même se tire en entier) ; aussi pour les retouches (textures.js)
  const A = V.vers(u.a), Bz = V.vers(u.b), d = Math.hypot(Bz[0] - A[0], Bz[1] - A[1]) || 1, ux = (Bz[0] - A[0]) / d, uy = (Bz[1] - A[1]) / d, f = q => q.map(v => v.toFixed(1)).join(" ");
  const pointe = [[Bz[0] - ux * 14 - uy * 7, Bz[1] - uy * 14 + ux * 7], Bz, [Bz[0] - ux * 14 + uy * 7, Bz[1] - uy * 14 - ux * 7]];
  const S = document.createElement("div"); S.className = "dec-traits dec-au";
  S.innerHTML = `<svg><path class="au-o" d="M${f(A)}L${f(Bz)}M${pointe.map(f).join("L")}"/><path class="au-t" d="M${f(A)}L${f(Bz)}M${pointe.map(f).join("L")}"/><path class="au-l" d="M${f(A)}L${f(Bz)}"><title>La flèche d'effet : la tirer pour la déplacer</title></path></svg>`;
  calque.appendChild(S); S.querySelector(".au-l").addEventListener("mousedown", ev => tire(ev, "ab"));
  [["a", A, "Départ de la flèche : l'effet y est entier"], ["b", Bz, "Arrivée de la flèche : l'effet s'y éteint"]].forEach(([k, z, t]) => {
    const n = document.createElement("i"); n.className = "au-bout au-" + k; n.title = t; n.textContent = k === "a" ? "100" : "0"; n.style.left = z[0] + "px"; n.style.top = z[1] + "px";
    n.addEventListener("mousedown", ev => tire(ev, k)); calque.appendChild(n);
  });
}
function tireAu(ev, quoi) {            // tirer un bout (a, b) ou toute la flèche (ab) ; Maj : tout droit
  if (ev.button) return;
  const B = formeDepart(sel), V = vueForme(trouve(sel)), u0 = B.au, za = V.vers(u0.a), zb = V.vers(u0.b), borne = v => Math.min(200, Math.max(-100, centieme(v)));
  gesteForme(ev, (dx, dy, e) => {
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    const tr = copie(B);
    [["a", za], ["b", zb]].forEach(([k, z]) => { if (quoi.includes(k)) tr.au[k] = V.depuis(z[0] + dx, z[1] + dy).map(borne); });
    return tr;
  });
}
function poseAu() {                    // une flèche toute neuve : du coin en haut à droite vers le milieu ; elle commande les effets déjà réglés (tous, sinon)
  const tr = formeDepart(sel), ont = AU_EFFETS.map(x => x[0]).filter(k => +tr[k] > 0);
  tr.au = { a: [92, 8], b: [50, 50] }; (ont.length ? ont : AU_EFFETS.map(x => x[0])).forEach(k => { tr.au[k] = true; });
  if (!ont.length) { tr.fon = 40; }      // rien encore : un fondu, pour qu'on voie tout de suite ce qu'elle fait
  if (outil !== "decouper") { const s = sel; prendOutil("decouper"); rubVoulue = "forme"; choisitForme(trouve(s)); }
  poseLaForme(sel, tr);
}
function courbeAuHtml(c, cible) {      // la courbe, dans le volet : de la force entière (en haut) à rien (en bas), deux poignées à tirer ; cible « fx » : celle des retouches
  const e = courbeAu(c), q = Array.isArray(c) && c.length === 4 ? c : COURBES_AU.lin, X = v => (6 + v * 168).toFixed(1), Y = v => (6 + v * 68).toFixed(1);
  const pts = Array.from({ length: 41 }, (x, i) => `${X(i / 40)},${Y(e(i / 40))}`).join(" ");
  return `<svg class="au-courbe"${cible ? ` data-cible="${cible}"` : ""} viewBox="0 0 180 80" width="180" height="80" aria-label="Comment l'effet s'éteint le long de la flèche">
    <rect x="6" y="6" width="168" height="68" class="au-fond"/><line x1="${X(0)}" y1="${Y(0)}" x2="${X(q[0])}" y2="${Y(q[1])}" class="au-tige"/><line x1="${X(1)}" y1="${Y(1)}" x2="${X(q[2])}" y2="${Y(q[3])}" class="au-tige"/>
    <polyline points="${pts}" class="au-c"/><circle cx="${X(q[0])}" cy="${Y(q[1])}" r="6" data-au="0"><title>Tirer pour changer la courbe</title></circle><circle cx="${X(q[2])}" cy="${Y(q[3])}" r="6" data-au="2"><title>Tirer pour changer la courbe</title></circle></svg>`;
}
document.addEventListener("mousedown", ev => {      // les poignées de la courbe, dans le volet
  const c = ev.target.closest && ev.target.closest(".au-courbe circle"); if (!c || ev.button) return;
  const box = c.ownerSVGElement.parentNode, j = +c.dataset.au, s = sel, fx = c.ownerSVGElement.dataset.cible === "fx", u0 = fx ? fxAu((itemDe(s) || {}).c) : formeDepart(s).au; if (!u0) return;
  const q0 = (Array.isArray(u0.c) && u0.c.length === 4 ? u0.c : COURBES_AU.lin).slice();
  ev.preventDefault();
  const mv = e => { const r = box.querySelector("svg").getBoundingClientRect(), x = Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width * 180 - 6) / 168)), y = Math.min(1.5, Math.max(-0.5, ((e.clientY - r.top) / r.height * 80 - 6) / 68)), q = q0.slice(); q[j] = centieme(x); q[j + 1] = centieme(y);
    if (fx) { const it = itemDe(s, true); if (it && fxAu(it.c)) it.c.fxau.c = q; } else regleTrace(s, "au.c", q);
    rendu(); box.innerHTML = courbeAuHtml(q, fx ? "fx" : ""); };      // le volet n'est repeint qu'au relâchement : la courbe, elle, suit
  const up = () => { window.removeEventListener("mousemove", mv, true); window.removeEventListener("mouseup", up, true); valide(); peint(); };
  window.addEventListener("mousemove", mv, true); window.addEventListener("mouseup", up, true);
});
function presDuCote(c, V, X, Y) {     // le point d'un côté le plus proche de la souris
  let r = null; const voit = t => { const z = V.vers(surCourbe(...c.k, t)), d = Math.hypot(z[0] - X, z[1] - Y); if (!r || d < r.d) r = { d, t, x: z[0], y: z[1] }; };
  for (let k = 0; k <= 48; k++) voit(k / 48);
  for (let pas = 1 / 96; pas > 1 / 8192; pas /= 2) { const t = r.t; if (t - pas > 0) voit(t - pas); if (t + pas < 1) voit(t + pas); }
  r.t = Math.min(0.98, Math.max(0.02, r.t)); return r;
}
const limitesForme = e => mediaDe(e) ? [0, 100] : [-60, 160], borneForme = e => { const [a, b] = limitesForme(e); return v => Math.min(b, Math.max(a, v)); };      // hors d'une image il n'y a rien à montrer ; une zone peut laisser dépasser ce qu'elle contient
function colleForme(q, V, aussi, e) { // un point qu'on tire s'arrête sur le cadre, son milieu, ses voisins, puis sur les autres objets de la page (⌘ : non)
  guides = []; if (e.metaKey || e.ctrlKey) return q;
  const r = q.slice(), pris = [0, 1].map(k => { const u = k ? V.uy : V.ux, l = [0, 50, 100, ...aussi.map(p => p[k])].map(v => [v, Math.abs(v - q[k]) * u]).filter(x => x[1] <= 6).sort((x, y) => x[1] - y[1])[0]; if (l) r[k] = l[0]; return !!l; });
  if (!V.droit) return r;
  const o = versScene(0, 0), dansPage = p => { const z = V.vers(p); return [(z[0] - o.x) / zoom, (z[1] - o.y) / zoom]; }, a = dansPage([0, 0]), b = dansPage([100, 100]), z = dansPage(r);
  if (pris[0]) guides.push({ x: z[0], a: Math.min(a[1], b[1], z[1]), b: Math.max(a[1], b[1], z[1]) }); if (pris[1]) guides.push({ y: z[1], a: Math.min(a[0], b[0], z[0]), b: Math.max(a[0], b[0], z[0]) });
  if (pris[0] && pris[1]) return r;
  const m = aimante({ l: z[0], r: z[0], t: z[1], b: z[1] }, { x: pris[0] ? [] : ["l"], y: pris[1] ? [] : ["t"] }), n = V.depuis((z[0] + m.dx) * zoom + o.x, (z[1] + m.dy) * zoom + o.y);
  guides.push(...m.lignes); if (!pris[0]) r[0] = n[0]; if (!pris[1]) r[1] = n[1];
  return r;
}
function gesteForme(ev, bouge, fin) { // un geste sur la forme : bouge(dx, dy, e) rend la forme à poser ; fin(a bougé)
  const s = sel; let parti = false; futurForme = null; prepareAimants([trouve(s)]);
  geste(ev, (dx, dy, e) => {
    if (!parti && Math.hypot(dx, dy) < 3) return; parti = true;
    const tr = bouge(dx, dy, e); if (tr) { ecrisForme(s, tr); rendu(); }
  }, () => { if (fin) fin(parti); });
}
const mesurePoint = (e, V, q) => { const m = sourisScene(e); bulle = { x: m.x, y: m.y, t: `${Math.round(q[0] / 100 * V.w)} ; ${Math.round(q[1] / 100 * V.h)}` }; };
function tirePointForme(ev, i) {
  if (ev.button) return;
  if (ev.detail < 2) poseForme = 0;
  if (ev.detail > 1 && ev.detail === poseForme + 2) { ev.preventDefault(); ev.stopPropagation(); poseForme = 0; retirePointForme(i); return; }
  const deja = ptsChoisis();
  if (ev.shiftKey) {                   // Maj + clic : ce point entre dans le choix, ou en sort
    ev.preventDefault(); ev.stopPropagation(); poseForme = 0;
    const l = deja.includes(i) ? deja.filter(k => k !== i) : deja.concat(i);
    ptForme = l.length ? { s: sel, i: deja.includes(i) ? l[l.length - 1] : i, l } : null; if (ptForme && l.length === 1) delete ptForme.l;
    signature = ""; peint(); return;
  }
  const groupe = deja.length > 1 && deja.includes(i) ? deja : [i];      // un point d'un choix à plusieurs : tout le choix suit
  const B = formeDepart(sel), el = trouve(sel), V = vueForme(el), o = ouPoint(B, i), p0 = o.P[o.j], z0 = V.vers(p0), borne = borneForme(el); ptForme = groupe.length > 1 ? { s: sel, i, l: groupe } : { s: sel, i };
  gesteForme(ev, (dx, dy, e) => {
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }      // Maj : tout droit
    const q = colleForme(V.depuis(z0[0] + dx, z0[1] + dy), V, groupe.length > 1 ? [] : [o.P[(o.j - 1 + o.n) % o.n], o.P[(o.j + 1) % o.n]], e).map(borne), tr = copie(B);
    const ex = q[0] - p0[0], ey = q[1] - p0[1];
    groupe.forEach(k => { const a = lePoint(B, k); if (a) deplacePoint(lePoint(tr, k), borne(a[0] + ex) - a[0], borne(a[1] + ey) - a[1]); }); mesurePoint(e, V, q); return tr;      // un point du groupe arrivé au bord y glisse, les autres continuent
  });
}
function tireTige(ev, i, k) {         // une tige de courbe : l'autre reste dans son prolongement (⌥ : chacune la sienne)
  if (ev.button) return;
  const B = formeDepart(sel), V = vueForme(trouve(sel)), p = lePoint(B, i), z0 = V.vers([p[k], p[k + 1]]), a = 8 - k, px = (x, y) => [(x - p[0]) * V.w, (y - p[1]) * V.h], u = px(p[k], p[k + 1]), v = px(p[a], p[a + 1]), lu = Math.hypot(...u), lv = Math.hypot(...v), aligne_ = lu < 1 || lv < 1 || (u[0] * v[0] + u[1] * v[1]) / (lu * lv) < -0.995;
  gesteForme(ev, (dx, dy, e) => {
    const q = V.depuis(z0[0] + dx, z0[1] + dy).map(centieme), tr = copie(B), n = lePoint(tr, i); n[k] = q[0]; n[k + 1] = q[1];
    const w = px(q[0], q[1]), l = Math.hypot(...w); if (aligne_ && !e.altKey && l > 1) { n[a] = centieme(p[0] - w[0] / l * lv / V.w); n[a + 1] = centieme(p[1] - w[1] / l * lv / V.h); }
    return tr;
  });
}
function tireCote(ev, j) {            // un clic pose un point ; glisser un côté droit le déplace en entier, un côté courbe se tire depuis là
  if (ev.button) return;
  const el = trouve(sel), V = vueForme(el), B = formeDepart(sel), aff = tailleTrace(B, geoDe(sel)), c = tousCotes(aff)[j], q = sourisScene(ev), r = presDuCote(c, V, q.x, q.y), o = ouPoint(B, c.i), a = c.i, b = o.d + (o.j + 1) % o.n, borne = borneForme(el);
  if (c.coin) return tirePointForme(ev, c.i);
  const C = copie(B), k = c.droit && ev.altKey ? -1 : glisseUnPoint(C, rangCote(C, c), r.t); let z0 = null; if (k >= 0) z0 = V.vers(lePoint(C, k));      // le point posé suit la souris dans le même geste ; ⌥ : le côté droit se déplace en entier
  gesteForme(ev, (dx, dy, e) => {
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    if (k >= 0) { const tr = copie(C), z = colleForme(V.depuis(z0[0] + dx, z0[1] + dy), V, [], e).map(borne); const c0 = lePoint(C, k); deplacePoint(lePoint(tr, k), z[0] - c0[0], z[1] - c0[1]); mesurePoint(e, V, z); ptForme = { s: sel, i: k }; return tr; }
    const A = lePoint(B, a), D = lePoint(B, b), o = V.vers(A), droitH = Math.abs(A[1] - D[1]) * V.uy < 0.5, droitV = Math.abs(A[0] - D[0]) * V.ux < 0.5;      // un côté à plat ne se déplace que de haut en bas, un côté d'aplomb que de gauche à droite : c'est le bord de la zone
    let m = V.depuis(o[0] + dx, o[1] + dy); if (droitH) m[0] = A[0]; if (droitV) m[1] = A[1];
    m = colleForme(m, V, [], e); let x = droitH ? 0 : m[0] - A[0], y = droitV ? 0 : m[1] - A[1];
    const [bas, haut] = limitesForme(el), tient = (v, u, w) => Math.max(bas - Math.min(u, w), Math.min(haut - Math.max(u, w), v)); x = tient(x, A[0], D[0]); y = tient(y, A[1], D[1]);
    const tr = copie(B); deplacePoint(lePoint(tr, a), x, y); deplacePoint(lePoint(tr, b), x, y); mesurePoint(e, V, [A[0] + x, A[1] + y]); ptForme = null; return tr;
  }, parti => {
    if (parti || ev.detail > 1) return;      // le deuxième clic d'un double-clic n'en pose pas un autre
    const tr = copie(B), i = glisseUnPoint(tr, rangCote(tr, c), r.t); ptForme = { s: sel, i }; poseForme = ev.detail; ecrisForme(sel, tr); rendu();
  });
}
const rangCote = (tr, c) => tousCotes(tr).findIndex(x => x.i === c.i && !x.coin);      // le même côté, dans la forme telle qu'elle est rangée

/* ---------- le clavier ---------- */
function tousLesPoints() {            // ⌘A dans la découpe : tous les points de la forme
  if (!formeEnMain()) return false;
  const n = tousPoints(formeDepart(sel)).length; ptForme = { s: sel, i: 0, l: [...Array(n).keys()] }; signature = ""; peint(); return true;
}
function toucheForme(e) {
  if (!formeEnMain()) return false;
  const l = ptsChoisis(), i = l.length ? l[0] : -1;
  if (e.key === "Escape") { if (i >= 0) { ptForme = null; peint(); } else choisit(null); return true; }
  if (e.key === "Backspace" || e.key === "Delete") { if (i >= 0) retirePointForme(); else dit("Choisir d'abord un point : ⌫ le retire. Pour retirer l'objet lui-même, reprendre l'outil « Libre » (V)."); return true; }
  const n = e.shiftKey ? 10 : 1, f = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] }[e.key]; if (!f) return false;
  if (i >= 0) { const tr = formeDepart(sel), V = vueForme(trouve(sel)); l.map(k => lePoint(tr, k)).filter(Boolean).forEach(p => deplacePoint(p, f[0] / V.w * 100, f[1] / V.h * 100)); poseLaForme(sel, tr); }
  return true;
}

/* ---------- la barre au bas de la page ---------- */
let formesOuvertes = false;           // la grille « Partir d'une forme »
function peintBarreDec() {            // la barre de l'outil : le point choisi, puis la forme entière
  const B = $("#dec-barre"), oui = outil === "decouper" && mode === "edit" && !jadis; B.hidden = !oui; if (!oui) { formesOuvertes = false; return; }
  if (!B.firstChild) {
    B.innerHTML = `<p class="dec-mot"></p>
      <div class="formes-choix dec-formes" hidden>${[["cadre", "Rectangle", "none"]].concat(Object.entries(FORMES).map(([k, v]) => [k, v[0], v[1]])).map(x => `<button data-df="${x[0]}" title="${esc(x[1])}" aria-label="${esc(x[1])}"><i style="clip-path:${x[2]}"></i></button>`).join("")}<button data-d="banque" class="dec-banque" title="Plus de 300 formes à régler, et les tiennes">Toutes les formes…</button></div>
      <div class="dec-l dec-pt"><span class="dec-ce">Ce point</span><div class="groupe"><button data-dt="a" title="Un angle vif">Angle</button><button data-dt="r" title="Un angle arrondi">Arrondi</button><button data-dt="c" title="Une courbe, avec deux tiges à tirer">Courbe</button></div>
        <input type="range" min="1" max="100" step="1" data-dr="pt" title="Arrondi de cet angle" aria-label="Arrondi de cet angle"><button data-d="retire" title="Retirer ce point (⌫, ou double-clic dessus)">Retirer le point</button></div>
      <div class="dec-l dec-tout"><button data-d="formes" title="Repartir d'une forme toute faite, puis tirer ses points">Partir d'une forme</button><label>Arrondir tout <input type="range" min="0" max="100" step="1" data-dr="r" title="Arrondir tous les angles"></label>
        <button data-d="fleche" title="Une flèche à tracer sur l'objet : les effets du bord y sont entiers au départ et s'éteignent à l'arrivée">Flèche d'effet</button><button data-d="sans" title="Montrer l'objet entier">Retirer la découpe</button><button data-d="ok" class="fort" title="Garder la forme et revenir à l'outil « Libre » (V)">Terminé</button></div>`;
    const q = s => B.querySelectorAll(s);
    q("[data-dt]").forEach(b => b.onclick = () => { if (!ptForme) return; changePoint(b.dataset.dt); valide(); peint(); });
    q("[data-df]").forEach(b => b.onclick = () => { const k = b.dataset.df, [w, h] = tailleForme(trouve(sel)); ptForme = null; formesOuvertes = false; poseLaForme(sel, { p: k === "cadre" ? CADRE_FORME() : pointsDe(FORMES[k][1], w, h) }); });
    q("[data-dr]").forEach(i => { i.oninput = () => { const v = +i.value; if (i.dataset.dr === "r") regleTrace(sel, "r", v || undefined); else if (ptForme) changePoint("r", v); rendu(); champs(); }; i.onchange = () => { valide(); peint(); }; });
    q("[data-d]").forEach(b => b.onclick = () => ({ retire: () => ptForme && retirePointForme(), formes: () => { formesOuvertes = !formesOuvertes; peintBarreDec(); }, banque: () => Formes.ouvre({ pour: "objet" }), sans: retireForme, fleche: () => { if (!auDe(formeDepart(sel))) poseAu(); }, ok: () => prendOutil("edit") })[b.dataset.d]());
  }
  const non = refusForme(), q = s => B.querySelector(s), tr = non ? null : formeDepart(sel), ch = tr ? ptsChoisis().filter(k => lePoint(tr, k)) : [], i = ch.length ? ch[0] : -1, ts = [...new Set(ch.map(k => typePoint(tr, k)))], t = ts.length === 1 ? ts[0] : "";
  q(".dec-mot").textContent = non || (i >= 0 ? "" : "Tirer un point, ou appuyer sur le contour et glisser : un point y naît et suit la souris. Double-clic : retirer un point. Maj + clic : en choisir plusieurs (⌘A : tous).");
  q(".dec-ce").textContent = ch.length > 1 ? `Ces ${ch.length} points` : "Ce point"; q('[data-d="retire"]').textContent = ch.length > 1 ? "Retirer ces points" : "Retirer le point"; q(".dec-mot").hidden = !q(".dec-mot").textContent;
  q(".dec-pt").hidden = i < 0; q(".dec-formes").hidden = !!non || !formesOuvertes; q(".dec-tout").hidden = !!non; q('[data-d="formes"]').classList.toggle("on", formesOuvertes);
  if (!tr) return;
  B.querySelectorAll("[data-dt]").forEach(b => b.classList.toggle("on", b.dataset.dt === t));
  const ar = q('[data-dr="pt"]'), tt = q('[data-dr="r"]'), g = geoDe(sel) || {}; ar.disabled = t !== "r"; if (i >= 0 && document.activeElement !== ar) ar.value = t === "r" ? (typeof lePoint(tr, i)[2] === "number" ? lePoint(tr, i)[2] : tr.r) : 1;      // plusieurs points : l'arrondi du premier
  if (document.activeElement !== tt) tt.value = +tr.r || 0;
  q('[data-d="sans"]').disabled = !coupeDe(g) || g.forme === "sans"; q('[data-d="fleche"]').classList.toggle("on", !!auDe(tr));
}

/* ---------- le volet ---------- */
const FAITS_DECOUPE = {
  dessineForme: () => { const s = sel; prendOutil("decouper"); rubVoulue = "forme"; choisitForme(trouve(s)); },
  retireForme: () => retireForme(),
  graineForme: () => { regleTrace(sel, "gr", 1 + Math.floor(Math.random() * 9999)); rendu(); valide(); peint(); },
  poseAu: () => poseAu(),
  retireAu: () => { regleTrace(sel, "au", undefined); rendu(); valide(); peint(); },
  inverseAu: () => { const u = auDe(formeDepart(sel)); if (!u) return; regleTrace(sel, "au.a", u.b); regleTrace(sel, "au.b", u.a); rendu(); valide(); peint(); },
  courbeAu: ev => { regleTrace(sel, "au.c", COURBES_AU[ev.currentTarget.dataset.v].slice()); rendu(); valide(); peint(); },
};
const reglagesTrace = tr => `${Formes.reglages(tr) || `<p class="petit">Dessinée à la main : ${tousPoints(tr).length} points${tr.m && tr.m.length ? `, en ${tr.m.length + 1} morceaux` : ""}.</p>`}
  ${Formes.deLaBanque(tr) && Formes.aSonArrondi(Formes.deLaBanque(tr)) ? "" : num("Arrondir les angles", "g.tr.r", { min: 0, max: 100, u: "%", ph: 0 })}
  ${sous("Effets du bord")}
  ${num("Trembler", "g.tr.trm", { min: 0, max: 60, u: "px", ph: 0, aide: "Un contour qui hésite, comme tracé à main levée" })}
  ${tr.trm > 0 ? num("Hésitations", "g.tr.trn", { min: 1, max: 40, ph: 5, aide: "Combien de fois d'un point au suivant" }) : ""}
  ${num("Fondre", "g.tr.fon", { min: 0, max: 200, u: "px", ph: 0, aide: "Le bord devient flou et se fond dans ce qui est derrière, sur cette largeur" })}
  ${num("Ronger", "g.tr.ron", { min: 0, max: 80, u: "px", ph: 0, aide: "Un bord effrité, grignoté, comme du papier rongé ou de la peinture sèche" })}
  ${num("Onduler", "g.tr.ond", { min: 0, max: 120, u: "px", ph: 0, aide: "Le bord ondule doucement, comme de l'eau ou une flamme" })}
  ${tr.ond > 0 ? num("Taille des ondes", "g.tr.ondt", { min: 10, max: 600, pas: 5, u: "px", ph: 120, aide: "Petites : un bord agité ; grandes : de longues vagues" }) : ""}
  ${tr.trm > 0 || tr.ron > 0 || tr.ond > 0 ? `<div class="outils">${bouton("graineForme", "Autre tracé au hasard")}</div>` : ""}
  ${tr.fon > 0 || tr.ron > 0 || tr.ond > 0 ? `<p class="petit">Seul le contour dessiné change : les côtés posés sur le cadre de l'objet restent nets.</p>` : ""}
  ${sous("Flèche d'effet")}${reglagesAu(tr)}`;
function reglagesAu(tr) {
  const u = auDe(tr); if (!u) return `<p class="petit">Une flèche à tracer sur l'objet : les effets du bord y sont entiers au départ et s'éteignent jusqu'à l'arrivée, à la vitesse que dit une courbe.</p><div class="outils">${bouton("poseAu", "↘ Tracer une flèche")}</div>`;
  const c = Array.isArray(u.c) ? u.c.join() : COURBES_AU.lin.join(), nom = Object.keys(COURBES_AU).find(k => COURBES_AU[k].join() === c);
  return `<p class="petit">Sur la page, tirer ses deux bouts (100 : l'effet entier, 0 : éteint) ou le trait entier, dans l'outil « Découper ».</p>
    <div class="rang haut"><label>Elle commande</label><div class="duo au-fx">${AU_EFFETS.map(([k, t]) => `<label><input type="checkbox" data-k="g.tr.au.${k}"> ${t}</label>`).join("")}</div></div>
    <div class="rang haut"><label>Il s'éteint</label><div class="segs">${[["lin", "Égal", "Il s'éteint régulièrement"], ["doux", "Doux", "Il s'éteint en douceur, au début comme à la fin"], ["vite", "Vite", "Il s'éteint vite, dès le départ"], ["tient", "Tard", "Il tient longtemps, puis tombe vers l'arrivée"]].map(x => `<button data-act="courbeAu" data-v="${x[0]}" title="${esc(x[2])}" class="${x[0] === nom ? "on" : ""}">${x[1]}</button>`).join("")}</div></div>
    <div class="rang haut au-boite"><label>Courbe</label><div>${courbeAuHtml(u.c)}</div></div>
    <div class="outils">${bouton("inverseAu", "⇄ Inverser")}${bouton("retireAu", "Retirer la flèche")}</div>`;
}
