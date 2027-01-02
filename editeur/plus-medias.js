/* Origami Atelier, partie moteur : ce que les images, les vidéos et les boutons savent faire de plus (compile, moteur.js, les appelle ; le volet de droite est dans
   plus-medias-volet.js, ce qui demande un script sur le site dans plus-vivant.js).
   Une image, du site (IMG) ou ajoutée :
     c.sv.zo          au survol, elle grossit dans son cadre (en % : 112), en c.sv.zd ms
     c.kb             elle bouge toute seule dans son cadre : { t : le mouvement (MOUVEMENTS), f : son ampleur en %, d : sa durée en s }
     c.im2            une seconde image au survol : { src, t : son arrivée (ARRIVEES), d : en ms }
     c.imph           une autre image sur téléphone
     c.loupe          une loupe suit la souris : { z : grossissement en %, d : diamètre en px, c : sa bordure }
     a.data.lgt, c.lg une légende (image ajoutée) : le texte ; { ou : bas, haut, centre, plein, sous · sv : parait, monte · c, f, fs, al, pad, ital, maj, gras }
   Une vidéo (fichier) : c.vd = { vit, de, a, vol, q : quand elle joue, rev, fin, bj : bouton ▶ { f : forme, t, c, cf, tx }, bs : bouton du son { ou, c, cf } }
   Un bouton, un lien : c.ic = { n : symbole, ou : g, d, h, b ou seul, t, e, c, sv : son mouvement au survol }, et sur n'importe quel objet :
     c.cl             enfoncé, pendant le clic : { dy, sc, lum }                     c.sv.bgt   la couleur du survol arrive d'un côté (REMPLIS) */
"use strict";
const HORS_EDITION = "html:not(.mep-edit) ", CALME = r => r ? `@media (prefers-reduced-motion:no-preference){${r}}` : "";
const adresseCss = u => `url("${String(u || "").replace(/["\\\n\r]/g, c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))}")`;
const empreinteCourte = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };

/* ---------- une image : ce qu'il lui faut ---------- */
const MOUVEMENTS = {                  // [nom, les étapes : zoom (0 : ajusté, 1 : au plus fort), décalage ↔, ↕ (de -1 à 1)], aller et retour sauf « tour »
  avant: ["S'approche", [[0, 0, 0], [1, 0, 0]]], arriere: ["S'éloigne", [[1, 0, 0], [0, 0, 0]]],
  gauche: ["Glisse vers la gauche", [[1, 1, 0], [1, -1, 0]]], droite: ["Glisse vers la droite", [[1, -1, 0], [1, 1, 0]]], haut: ["Glisse vers le haut", [[1, 0, 1], [1, 0, -1]]], bas: ["Glisse vers le bas", [[1, 0, -1], [1, 0, 1]]],
  diagonale: ["Part en diagonale", [[0.15, -0.15, -0.15], [1, 1, 1]]], derive: ["Dérive en rond", [[1, 0, -0.9], [1, 0.64, -0.64], [1, 0.9, 0], [1, 0.64, 0.64], [1, 0, 0.9], [1, -0.64, 0.64], [1, -0.9, 0], [1, -0.64, -0.64], [1, 0, -0.9]]],
  souffle: ["Respire", [[0, 0, 0], [0.4, 0, 0], [0, 0, 0]]], tremble: ["Caméra à l'épaule", [[1, 0, 0], [1, 0.5, -0.3], [1, -0.2, 0.4], [1, -0.6, -0.2], [1, 0.1, -0.6], [1, 0.6, 0.3], [1, -0.3, 0.6], [1, 0.2, 0.1], [1, 0, 0]]],
};
const ARRIVEES = { fondu: "En fondu", net: "D'un coup", droite: "Glisse depuis la droite", gauche: "Glisse depuis la gauche", haut: "Descend", bas: "Monte", volet: "Se découvre, de gauche à droite", voletv: "Se découvre, de haut en bas", rond: "S'ouvre en rond", losange: "S'ouvre en losange", zoom: "Grandit", retourne: "Se retourne comme une carte" };
const aKb = c => !!(c && c.kb && MOUVEMENTS[c.kb.t]), aIm2 = c => !!(c && c.im2 && c.im2.src), aLoupe = c => !!(c && c.loupe && +c.loupe.z > 0), zoSurvol = c => c && c.sv && +c.sv.zo > 0 && +c.sv.zo !== 100 ? +c.sv.zo / 100 : 0;
const aLegende = a => !!(a && a.data && String(a.data.lgt || "").trim());
const cadreImage = (a, c) => aLegende(a) || aKb(c) || aIm2(c) || !!zoSurvol(c);      // une image ajoutée : il lui faut alors un cadre à elle, qui rogne ce qui bouge dedans
const attrTexte = v => esc(String(v)).replace(/'/g, "&#39;");

/* ---------- une vidéo ---------- */
const QUAND_VIDEO = { ecran: 1, survol: 1, clic: 1, defile: 1 };
function donneesVideo(c, d) {         // ce que plus-vivant.js doit savoir ; d : les données d'une vidéo ajoutée ; rien quand elle se lit comme d'habitude
  const v = (c || {}).vd || {}, r = {}, n = x => x != null && x !== "" && isFinite(+x) ? +(+x).toFixed(2) : null, de = n(d ? d.debut : v.de);
  if (n(v.vit) && n(v.vit) !== 100) r.v = n(v.vit); if (n(v.a)) r.a = n(v.a); if (de && (r.a || !d || d.boucle || de % 1)) r.d = de; if (n(v.vol) != null && n(v.vol) !== 100) r.o = n(v.vol);
  if (QUAND_VIDEO[v.q]) { r.q = v.q; if (v.q === "survol" && v.rev) r.r = 1; } if (v.fin) r.f = v.fin; if (v.bj && v.bj.f) r.j = 1; if (v.bs && v.bs.ou) { r.s = v.bs.ou; if (!d) { if (v.bs.c) r.sc = v.bs.c; if (v.bs.cf) r.sf = v.bs.cf; } }
  return Object.keys(r).length ? r : null;
}
const SVG_JOUER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z" fill="currentColor"/></svg>';
const SVG_SON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z" fill="currentColor"/><path class="on" d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/><path class="off" d="M16 9.5l5 5m0-5l-5 5"/></svg>';

/* ---------- le HTML d'un ajout, avec ce qui s'y ajoute (htmlAjout, moteur.js) ---------- */
function htmlMedias(a, it, h) {
  const c = (it || {}).c || {}, d = a.data || {};
  if (a.type === "image") {
    if (aLoupe(c)) h = h.replace("<img ", `<img data-mepp-loupe="${attrTexte(JSON.stringify(c.loupe))}" `);
    if (!cadreImage(a, c)) return h;
    const img = /<img [^>]*>/.exec(h); if (!img) return h;
    return h.replace(img[0], `<span class="mepp-cadre">${img[0]}${aIm2(c) ? `<img class="mepp-2" src="${esc(c.im2.src)}" alt="" aria-hidden="true">` : ""}${aLegende(a) && (c.lg || {}).ou !== "sous" ? legendeHtml(d) : ""}</span>${aLegende(a) && (c.lg || {}).ou === "sous" ? legendeHtml(d) : ""}`);
  }
  if (a.type === "film" && (d.source || "fichier") === "fichier" && d.src) {
    const t = SousTitres.donnees(c, d, (((c.vd || {}).bs) || {}).ou); if (t) h = h.replace("<video ", `<video data-mepst="${attrTexte(JSON.stringify(t))}" `);      // plus-soustitres.js
    const v = donneesVideo(c, d); if (!v) return h; const x = c.vd;
    h = h.replace("<video ", `<video data-mepp-v="${attrTexte(JSON.stringify(v))}" `); if (v.q) { h = h.replace(" autoplay muted", d.muet ? " muted" : ""); if (v.q !== "clic" && !/ muted/.test(h)) h = h.replace(" playsinline", " muted playsinline"); }
    const plus = (v.j ? `<button type="button" class="mepp-jouer" data-f="${esc(x.bj.f)}" aria-label="Lire la vidéo">${SVG_JOUER}${x.bj.tx ? `<span>${esc(x.bj.tx)}</span>` : ""}</button>` : "") + (v.s ? `<button type="button" class="mepp-son" data-ou="${esc(v.s)}" aria-label="Mettre ou couper le son">${SVG_SON}</button>` : "");
    return plus ? h.replace("</video>", "</video>" + plus) : h;
  }
  return h;
}
const legendeHtml = d => `<span class="mepp-leg">${esc(d.lgt).replace(/\n/g, "<br>")}</span>`;

/* ---------- le CSS ---------- */
function mouvementImage(c, lie) {     // les étapes du mouvement dans le cadre : ce que l'image devient à chacune ; lie : une image du site se rogne elle-même
  const k = c.kb, M = MOUVEMENTS[k.t][1], A = Math.max(1, +k.f || 12) / 100, z = zoomImage(c) || 1, [px, py] = pointCadre(c), n = v => +v.toFixed(3), N = lie ? Math.max(8, M.length * 2) : 0, L = [];
  const etape = (e, t) => { const K = 1 + A * e[0], kk = z * K, tx = (1 - kk) * (px - 50) + e[1] * (K - 1) * 50, ty = (1 - kk) * (py - 50) + e[2] * (K - 1) * 50, T = `transform:translate(${n(tx)}%,${n(ty)}%) scale(${n(kk)})`; L.push([t, T + (lie ? ";" + lie(kk, tx, ty) : "")]); };
  if (!N) M.forEach((e, i) => etape(e, n(100 * i / (M.length - 1)))); else for (let i = 0; i <= N; i++) { const q = i / N * (M.length - 1), j = Math.min(M.length - 2, Math.floor(q)), r = q - j; etape([0, 1, 2].map(o => M[j][o] + (M[j + 1][o] - M[j][o]) * r), n(100 * i / N)); }
  return L.map(([t, x]) => `${t}%{${x}}`).join("");
}
/* La forme d'une image du site qui grossit d'elle-même dans son cadre : chaque point du cadre, ramené là où il tombe dans l'image grossie. */
function rogneImage(c, it, cp) {
  const coins = z => c.rond ? "50%" : c.rayons && c.rayons.some(v => v != null) ? [0, 1, 2, 3].map(i => +((c.rayons[i] == null ? c.rayon || 0 : c.rayons[i]) / z).toFixed(2) + "px").join(" ") : c.rayon != null ? +(c.rayon / z).toFixed(2) + "px" : it.rz ? +(it.rz / z).toFixed(2) + "px" : "";
  const m = cp && /^(polygon|ellipse)\((.*)\)$/.exec(cp), z0 = m ? zoomImage(c) || 1 : 1, p0 = pointCadre(c), n = v => +v.toFixed(3);
  return (k, tx, ty) => {
    const la = (v, i) => 50 + (v - 50 - (i ? ty : tx)) / k, vrai = (v, i) => p0[i] + (v - p0[i]) * z0;      // « vrai » : la forme était déjà ramenée par le zoom ordinaire (formeZoom)
    let r;
    if (m) { const pt = (t, i) => { const q = /^-?[\d.]+%?$/.test(t) && (/%$/.test(t) || +t === 0) ? parseFloat(t) : null; return q == null ? `calc(${n(la(vrai(0, i), i))}% + (${t})*${n(z0 / k)})` : n(la(vrai(q, i), i)) + "%"; };
      if (m[1] === "polygon") { const l = coupeHaut(m[2], /,/), g = /^(evenodd|nonzero)$/.test(l[0]) ? [l.shift()] : []; r = `polygon(${g.concat(l.map(q => coupeHaut(q, /\s/).map(pt).join(" "))).join(",")})`; }
      else { const e = coupeHaut(m[2], /\s/), at = e.indexOf("at"); r = `ellipse(${e.slice(0, at).map(t => n(parseFloat(t) * z0 / k) + "%").join(" ")} at ${e.slice(at + 1).map(pt).join(" ")})`; } }
    else { const co = coins(k); r = `inset(${n(la(0, 1))}% ${n(100 - la(100, 0))}% ${n(100 - la(100, 1))}% ${n(la(0, 0))}%${co ? " round " + co : ""})`; }
    return `-webkit-clip-path:${r};clip-path:${r}`;
  };
}
const PLACES_LG = { bas: "top:auto;bottom:0", haut: "top:0;bottom:auto", centre: "top:50%;bottom:auto;translate:0 -50%", plein: "top:0;bottom:0;display:flex!important;flex-direction:column;justify-content:center", sous: "top:100%;bottom:auto" };
function cssLegende(s, c) {
  const l = c.lg || {}, ou = PLACES_LG[l.ou] ? l.ou : "bas", plat = ou === "sous", L = `${s} .mepp-leg`, cache = !plat && (l.sv === "parait" || l.sv === "monte"), dep = ou === "haut" ? "-100%" : ou === "centre" ? "60%" : "100%";
  let r = `${L}{position:absolute;left:0;right:0;${PLACES_LG[ou]};width:auto;height:auto;z-index:2;box-sizing:border-box;pointer-events:none;padding:${l.pad != null ? +l.pad : plat ? 8 : 12}px;color:${l.c || (plat ? "inherit" : "#ffffff")};background:${l.f || (plat ? "none" : ou === "bas" ? "linear-gradient(transparent,#000000b3)" : ou === "haut" ? "linear-gradient(#000000b3,transparent)" : "#00000080")};font-size:${l.fs || 15}px;line-height:1.35;text-align:${l.al || (ou === "centre" || ou === "plein" ? "center" : "left")}${l.ital ? ";font-style:italic" : ""}${l.gras ? ";font-weight:700" : ""}${l.maj ? ";text-transform:uppercase;letter-spacing:.06em" : ""}${l.font ? `;font-family:${l.font}` : ""}}`;
  if (cache) r += `@media (hover:hover){${L}{transition:opacity .35s ease,transform .35s ease}${HORS_EDITION}${s}:not(:hover):not(:focus-within) .mepp-leg{opacity:0${l.sv === "monte" ? `;transform:translateY(${dep})` : ""}}}`;
  return r;
}
function cssImage(s, c, it, a, sur, L, ajout) {
  const im = ajout ? `${s} img:not(.mepp-2)` : s, hors = `${HORS_EDITION}${s}:hover`, zo = zoSurvol(c), kb = aKb(c), leg = ajout && aLegende(a); let r = "";
  if (ajout && cadreImage(a, c)) {
    r += `${s} .mepp-cadre{position:relative;display:block;width:100%;height:100%;overflow:hidden;border-radius:inherit}${s} .mepp-cadre>img{display:block;width:100%;height:100%}`;
    if (leg) { r += cssLegende(s, c); if ((c.lg || {}).ou === "sous") r += `${s}{overflow:visible${I}}`; }
    if (leg && (c.lg || {}).ou === "sous") L.forEach(x => {      // une découpe sur l'objet couperait aussi la légende : elle passe à son cadre
      const m = /(?:^|;)clip-path:([^;]*)!important;/.exec(x.r); if (m && m[1] !== "none") { x.r = x.r.replace(/(?:-webkit-)?clip-path:[^;]*;/g, ""); sur[x.ou] += `${s} .mepp-cadre{-webkit-clip-path:${m[1]};clip-path:${m[1]}}`; } });
  }
  if (c.imph) sur.petit += `${im}{content:${adresseCss(c.imph)}${I}}`;
  if (kb) {
    const d = Math.max(1, +c.kb.d || 16), rond = /^(derive|tremble|souffle)$/.test(c.kb.t), pose = (q, cp, ou) => { const lie = ajout ? null : rogneImage(c, it, cp), e = mouvementImage(c, lie), n = "mep-kb-" + empreinteCourte(e);      // l'animation l'emporte sur le zoom et la découpe ordinaires : écrits « !important », ils gagneraient
      const regle = `@keyframes ${n}{${e}}html:not(#_):not(#_):not(.mep-edit) ${q}{animation:${n} ${d}s ${rond ? "linear" : "ease-in-out"} infinite${rond ? "" : " alternate"}${I}}`; if (ou) sur[ou] += CALME(regle); else r += CALME(regle); };
    if (ajout) pose(im, "", ""); else L.forEach(x => { const m = /(?:^|;)clip-path:([^;]*)!important;/.exec(x.r); pose(s + x.sel, m ? m[1] : "", x.ou); });
  } else if (zo) {
    const u = `${c.sv.zd != null ? +c.sv.zd : 450}ms ${c.sv.courbe || "ease"}`, [px, py] = pointCadre(c);
    if (ajout) r += `${im}{transition:scale ${u},translate ${u}}${hors} img:not(.mepp-2){scale:${zo}${px === 50 && py === 50 ? "" : `;translate:${+((1 - zo) * (px - 50)).toFixed(3)}% ${+((1 - zo) * (py - 50)).toFixed(3)}%`}}`;
    else { const z = zoomImage(c) || 1, k = z * zo, cz = Object.assign({}, c, { zoom: k * 100 }); r += `${s}{transition:transform ${u},clip-path ${u},-webkit-clip-path ${u}${I}}`;
      L.forEach(x => { const m = /(?:^|;)clip-path:([^;]*)!important;/.exec(x.r), cp = m ? m[1] : "", R = rogneImage(c, it, cp), [tx, ty] = [(1 - k) * (px - 50), (1 - k) * (py - 50)], avant = R(z, (1 - z) * (px - 50), (1 - z) * (py - 50)); if (!m) sur[x.ou] += `${s}${x.sel}{${avant}}`; sur[x.ou] += `${HORS_EDITION}${s}${x.sel}:hover{transform:${transfoZoom(cz)}${I}${R(k, tx, ty).replace(/;/g, I) + I}}`; }); }
  }
  if (aIm2(c)) {
    const deux = ajout ? `${s} .mepp-2` : `${s}+mep-i2`, dh = ajout ? `${hors} .mepp-2` : `${hors}+mep-i2`, t = ARRIVEES[c.im2.t] ? c.im2.t : "fondu", u = `${c.im2.d != null ? +c.im2.d : 400}ms ease`, E = {
      fondu: ["opacity:0", "opacity:1", "opacity"], net: ["visibility:hidden", "visibility:visible", ""], droite: ["translate:100% 0", "translate:0 0", "translate"], gauche: ["translate:-100% 0", "translate:0 0", "translate"], haut: ["translate:0 -100%", "translate:0 0", "translate"], bas: ["translate:0 100%", "translate:0 0", "translate"],
      volet: ["clip-path:inset(0 100% 0 0)", "clip-path:inset(0 0 0 0)", "clip-path"], voletv: ["clip-path:inset(0 0 100% 0)", "clip-path:inset(0 0 0 0)", "clip-path"], rond: ["clip-path:circle(0% at 50% 50%)", "clip-path:circle(75% at 50% 50%)", "clip-path"], losange: ["clip-path:polygon(50% 50%,50% 50%,50% 50%,50% 50%)", "clip-path:polygon(50% -50%,150% 50%,50% 150%,-50% 50%)", "clip-path"],
      zoom: ["opacity:0;scale:.6", "opacity:1;scale:1", "opacity,scale"], retourne: ["rotate:y -180deg;backface-visibility:hidden;-webkit-backface-visibility:hidden", "rotate:y 0deg", "rotate"] }[t], glisse = /^(droite|gauche|haut|bas)$/.test(t);
    const tr = E[2] ? `;transition:${E[2].split(",").map(x => `${x} ${u}`).join(",")}` : "";
    r += (ajout ? `${s} .mepp-cadre>img.mepp-2{position:absolute;left:0;top:0;z-index:1;pointer-events:none}` : "") + (ajout || !glisse ? `${deux}{${E[0]}${tr}}${dh}{${E[1]}}` : `${s}+mep-i2>i{${E[0]}${tr}}${dh}>i{${E[1]}}`);      // sur le site, ce qui glisse le fait dans un cadre (mep-i2), qui le rogne
    if (t === "retourne") r += ajout ? `${s} .mepp-cadre{perspective:1200px}${im}{backface-visibility:hidden;-webkit-backface-visibility:hidden;transition:rotate ${u}}${hors} img:not(.mepp-2){rotate:y 180deg}` : "";
  }
  return r;
}
function cssVideo(s, c, d) {          // les boutons posés sur une vidéo ajoutée
  const v = donneesVideo(c, d); if (!v || !(v.j || v.s)) return ""; const j = c.vd.bj || {}, b = c.vd.bs || {}, T = +j.t || 74, B = `${s} .mepw-film`; let r = "";
  const nu = `all:unset;box-sizing:border-box;cursor:pointer;z-index:3`;
  if (v.j) r += `${B}{position:relative}${B}>.mepp-jouer{${nu};position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;justify-content:center;gap:.5em;min-width:${T}px;height:${T}px;${j.tx ? `padding:0 ${Math.round(T * 0.4)}px 0 ${Math.round(T * 0.3)}px;` : ""}color:${j.c || "#ffffff"};background:${j.f === "nu" ? "none" : j.cf || "#000000a6"};border-radius:${j.f === "rond" ? 999 : j.f === "doux" ? Math.round(T * 0.22) : 0}px;${j.f === "contour" ? `background:none;border:${Math.max(2, Math.round(T / 26))}px solid currentColor;border-radius:999px;` : ""}font:600 ${Math.round(T * 0.26)}px/1 inherit;font-family:inherit;transition:opacity .3s ease,scale .25s ease}`
    + `${B}>.mepp-jouer svg{width:${Math.round(T * (j.f === "nu" ? 0.9 : 0.46))}px;height:${Math.round(T * (j.f === "nu" ? 0.9 : 0.46))}px;flex:none}${HORS_EDITION}${B}>.mepp-jouer:hover{scale:1.08}${B}>.mepp-jouer:focus-visible,${B}>.mepp-son:focus-visible{outline:3px solid currentColor;outline-offset:3px}${HORS_EDITION}${B}[data-joue]>.mepp-jouer{opacity:0;pointer-events:none}`;
  if (v.s) r += `${B}{position:relative}${B}>.mepp-son{${nu};position:absolute;${/h/.test(v.s) ? "top" : "bottom"}:12px;${/g/.test(v.s) ? "left" : "right"}:12px;width:42px;height:42px;display:flex;align-items:center;justify-content:center;border-radius:50%;color:${b.c || "#ffffff"};background:${b.cf || "#00000080"}}${B}>.mepp-son svg{width:22px;height:22px}${B}:not([data-son])>.mepp-son .on,${B}[data-son]>.mepp-son .off{display:none}`;
  return r;
}

/* ---------- un symbole dans un bouton ou un lien ---------- */
const MOUV_SYMBOLE = { glisse: "Glisse", part: "Part et revient", monte: "Saute", tourne: "Fait un tour", penche: "Penche", grandit: "Grossit", bat: "Bat", tremble: "Tremble", parait: "N'apparaît qu'au survol" };
const aSymbole = c => !!(c && c.ic && c.ic.n);
function masqueSymbole(n) {           // le dessin d'un symbole, en masque : il prend la couleur qu'on veut ; "" pour un signe tapé au clavier
  const h = typeof n === "string" && !PICTOS[n] ? "" : picto(n, "x"); if (!h) return "";
  const t = h.replace(/^<svg [^>]*?viewBox="([^"]*)"/, (x, v) => { const q = v.trim().split(/\s+/).map(Number), w = q[2] > 0 ? q[2] : 24, k = q[3] > 0 ? q[3] : 24; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${v}" width="${w}" height="${k}"`; }).replace(/ class="x"| aria-hidden="true"/g, "").replace(/currentColor/g, "#000");
  return adresseCss("data:image/svg+xml," + encodeURIComponent(t).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29"));
}
function cssSymbole(s, c, ajout) {
  const x = c.ic, ou = /^(g|d|h|b|seul)$/.test(x.ou) ? x.ou : "g", A = ajout ? `${s}>a` : s, q = ou === "d" || ou === "b" ? "::after" : "::before", m = masqueSymbole(x.n), t = (+x.t || (ou === "seul" ? 160 : 115)) / 100, e = (x.e == null ? 45 : +x.e) / 100, hors = `${HORS_EDITION}${s}:hover${ajout ? ">a" : ""}${q}`, n = v => +v.toFixed(3);
  const marge = ou === "g" ? `0 ${e}em 0 0` : ou === "d" ? `0 0 0 ${e}em` : ou === "h" ? `0 auto ${e}em` : ou === "b" ? `${e}em auto 0` : "0", bloc = ou === "h" || ou === "b";
  let r = `${ajout ? "" : `:is(${A})`}${ajout ? A : ""}${q}{content:"${m ? "" : String(x.n).replace(/["\\]/g, "\\$&")}"!important;position:static!important;inset:auto!important;display:${bloc ? "block" : "inline-block"}!important;flex:none;${m ? `width:${n(t)}em!important;height:${n(t)}em!important;background:${x.c || "currentColor"}!important;-webkit-mask:${m} center/contain no-repeat!important;mask:${m} center/contain no-repeat!important;vertical-align:${n(-(t - 0.7) / 2)}em;` : `width:auto!important;height:auto!important;background:none!important;color:${x.c || "inherit"}!important;font-size:${n(t)}em!important;line-height:1!important;`}margin:${marge}!important;padding:0!important;border:0!important;opacity:1!important;transform:none;box-shadow:none!important;pointer-events:none;text-decoration:none;visibility:visible!important;transition:translate .3s ease,rotate .45s ease,scale .3s ease,opacity .3s ease,margin .3s ease,width .3s ease!important}`;
  if (ajout && bloc) r += `${A}{flex-direction:column}`;
  if (ou === "seul") r += `${A}{font-size:0${I}}${ajout ? A : `:is(${A})`}${q}{${m ? `width:var(--mepp-ic)!important;height:var(--mepp-ic)!important` : "font-size:var(--mepp-ic)!important"}}`;      // le mot reste, pour les lecteurs d'écran
  const d = ou === "g" ? -1 : 1, E = { glisse: bloc ? `translate:0 ${d * 0.22}em` : `translate:${d * 0.3}em 0`, tourne: "rotate:360deg", penche: "rotate:-18deg", grandit: "scale:1.3" }[x.sv];
  if (E) r += `${hors}{${E}}`;
  const K = { part: [`40%{translate:${d * 1.1}em 0;opacity:0}41%{translate:${-d * 1.1}em 0;opacity:0}100%{translate:0 0;opacity:1}`, ".5s ease"], monte: ["30%{translate:0 -.35em}55%{translate:0 0}72%{translate:0 -.14em}100%{translate:0 0}", ".6s ease"], bat: ["50%{scale:1.28}", ".7s ease infinite"], tremble: ["20%{rotate:-14deg}40%{rotate:12deg}60%{rotate:-8deg}80%{rotate:5deg}", ".5s ease"] }[x.sv];
  if (K) r += CALME(`@keyframes mepp-ic-${x.sv}${x.sv === "part" ? d : ""}{${K[0]}}${hors}{animation:mepp-ic-${x.sv}${x.sv === "part" ? d : ""} ${K[1]}!important}`);
  if (x.sv === "parait" && ou !== "seul") r += `@media (hover:hover){${HORS_EDITION}${s}:not(:hover):not(:focus-visible):not(:focus-within)${ajout ? ">a" : ""}${q}{opacity:0!important;${bloc ? "" : "width:0!important;margin:0!important"}}}`;
  return r;
}

/* ---------- enfoncé pendant le clic ; la couleur du survol arrive d'un côté ---------- */
function cssEnfonce(s, c, it, type) {
  const x = c.cl, g = (it || {}).d || {}, l = []; if (!x) return ""; if (+x.dy) l.push(`translateY(${+x.dy}px)`); if (+x.sc > 0 && +x.sc !== 100) l.push(`scale(${+(x.sc / 100).toFixed(3)})`);
  const lum = +x.lum > 0 && +x.lum !== 100; if (!l.length && !lum) return ""; const pris = transfoGeo(g, it || {}, false);
  return `${HORS_EDITION}${s}:active{${l.length ? `transform:${l.join(" ")}${pris ? " " + pris : ""}${I}` : ""}${lum ? `-webkit-filter:${listeFiltres(c).concat(`brightness(${+(x.lum / 100).toFixed(2)})`).join(" ")}${I}filter:${listeFiltres(c).concat(`brightness(${+(x.lum / 100).toFixed(2)})`).join(" ")}${I}` : ""}transition-duration:.07s${I}}` + (type === "bouton" || !type ? `${s}{-webkit-tap-highlight-color:transparent}` : "");
}
const REMPLIS = {                     // [nom, image, taille au départ, à l'arrivée, place au départ, à l'arrivée]
  gauche: ["De la gauche", 0, "0% 100%", "100% 100%", "0 0"], droite: ["De la droite", 0, "0% 100%", "100% 100%", "100% 0"], bas: ["Du bas", 0, "100% 0%", "100% 100%", "0 100%"], haut: ["Du haut", 0, "100% 0%", "100% 100%", "0 0"],
  milieu: ["Du milieu, vers les côtés", 0, "0% 100%", "100% 100%", "50% 50%"], ligne: ["D'une ligne au milieu", 0, "100% 0%", "100% 100%", "50% 50%"],
  rond: ["En rond, du centre", 1, "0% 0%", "160% 160%", "50% 50%"], biais: ["En biais", 2, "260% 100%", "260% 100%", "100% 0", "0% 0"], cotes: ["Des deux côtés", 3, "0% 100%,0% 100%", "50.5% 100%,50.5% 100%", "0 0,100% 0"], volets: ["En quatre volets", 4, "100% 0%", "100% 100%", "0 0"],
};
const remplit = c => { const v = c && c.sv; return !!(v && v.bg && REMPLIS[v.bgt] && !v.deg && !c.deg && !c.bgi && !(c.tex && c.tex.length) && !(c.bgtexte)); };
function cssRemplit(s, c) {
  const v = c.sv, R = REMPLIS[v.bgt], k = v.bg, quatre = [0, 1, 2, 3], im = [`linear-gradient(${k},${k})`, `radial-gradient(closest-side,${k} 99%,transparent)`, `linear-gradient(115deg,${k} 50%,transparent 50.2%)`, `linear-gradient(${k},${k}),linear-gradient(${k},${k})`, quatre.map(() => `linear-gradient(${k},${k})`).join(",")][R[1]];
  const t0 = R[1] === 4 ? quatre.map(() => "25.3% 0%").join(",") : R[2], t1 = R[1] === 4 ? quatre.map(() => "25.3% 100%").join(",") : R[3], p0 = R[1] === 4 ? quatre.map(i => `${n3(i * 100 / 3)}% ${i % 2 ? 100 : 0}%`).join(",") : R[4];
  return `${s}{background-image:${im}${I}background-repeat:no-repeat${I}background-origin:border-box${I}background-size:${t0}${I}background-position:${p0}${I}}${HORS_EDITION}${s}:hover{background-size:${t1}${I}${R[5] ? `background-position:${R[5]}${I}` : ""}}`;
}

/* ---------- tout ce que compile en demande, pour un objet ---------- */
function cssMedias(s, type, a, it, c, sur, L) {
  const ajout = estAjout(s); let r = "";
  if (!ajout && type === "IMG" && (aIm2(c) || aLoupe(c) || (c.sv && Object.keys(c.sv).length))) r += `${HORS_EDITION}${s}{pointer-events:auto${I}}`;      // certains gabarits rendent leurs images transparentes à la souris : elles ne sentiraient jamais le survol
  if (ajout ? type === "image" : c.kb || c.im2 || c.imph || zoSurvol(c)) r += cssImage(s, c, it, a, sur, L, ajout);
  if (type === "film") { r += cssVideo(s, c, (a || {}).data || {}); const zo = zoSurvol(c); if (zo) r += `${s} .mepw-film{overflow:hidden;border-radius:inherit}${s} video{transition:scale ${c.sv.zd != null ? +c.sv.zd : 450}ms ease}${HORS_EDITION}${s}:hover video{scale:${zo}}`; }
  if (aSymbole(c) && (ajout ? type === "bouton" : true)) { r += cssSymbole(s, c, ajout); if (c.ic.ou === "seul") L.forEach(x => { const fs = (x.g || {}).fs || (it.d || {}).fs || c.ic.px || 16; sur[x.ou] += `${s}${x.sel}{--mepp-ic:${+(fs * (+c.ic.t || 160) / 100).toFixed(1)}px}`; }); }
  if (remplit(c)) r += cssRemplit(s, c);
  return r + cssEnfonce(s, c, it, type);
}
function attrsMedias(s, c, attr) {    // un élément du site : ce que plus-vivant.js doit y lire
  const v = donneesVideo(c, null); if (v) { attr(s, "data-mepp-v", JSON.stringify(v)); if (v.q) { attr(s, "autoplay", null); if (v.q !== "clic") attr(s, "muted", ""); attr(s, "playsinline", ""); } }
  const t = SousTitres.donnees(c, null, (((c.vd || {}).bs) || {}).ou); if (t) attr(s, "data-mepst", JSON.stringify(t));
  if (aLoupe(c)) attr(s, "data-mepp-loupe", JSON.stringify(c.loupe)); if (aIm2(c)) attr(s, "data-mepp-2", JSON.stringify({ src: c.im2.src, g: /^(droite|gauche|haut|bas)$/.test(c.im2.t) ? 1 : 0, r: c.im2.t === "retourne" ? 1 : 0 }));
}
