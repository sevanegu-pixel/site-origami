/* Origami Atelier : les textures, par-dessus le fond (groupe « Fond » du volet de droite). Grain, grain argentique, papier, fibres,
   poussière et rayures, trame de points, lignes, vignettage, flou : autant qu'on veut, chacune avec ses propres réglages, rangées de la
   plus haute à la plus basse. Elles sont notées dans c.tex = [{ t, … }] et traduites par moteur.js (TEXTURES, couchesTextures). */
"use strict";
const TEX_ORDRE = ["grain", "argentique", "papier", "fibres", "poussiere", "trame", "lignes", "vignette", "flou"];
const TEX_TOUTES_FAITES = [      // des mélanges tout prêts, pour partir de quelque chose
  ["Pellicule", [{ t: "argentique" }, { t: "poussiere", f: 55, q: 30, ray: 25 }, { t: "vignette", f: 45 }]],
  ["Photocopie", [{ t: "grain", f: 60, k: 95, tl: 140 }]],
  ["Vieux papier", [{ t: "papier", f: 60 }, { t: "vignette", f: 35, c: "#5a3b1a" }]],
  ["Écran ancien", [{ t: "lignes", f: 25, tl: 3 }, { t: "vignette", f: 40 }]],
  ["Risographie", [{ t: "trame", f: 30, tl: 5 }, { t: "grain", f: 25 }]],
];
const TEX_AIDES = {
  grain: "Un grain fin, comme une photo prise à haute sensibilité. En couleurs : le bruit des appareils numériques.",
  argentique: "Le grain d'un film : des grains qui se groupent en amas, plus ou moins gros. Le ton réchauffe ou refroidit le grain.",
  papier: "Le relief d'une feuille : la lumière vient d'en haut à gauche.",
  fibres: "Des fibres tirées dans un sens, comme un papier brossé ou une toile.",
  poussiere: "Des poussières et des rayures, comme sur une vieille pellicule.",
  trame: "Des points réguliers, comme une impression en trame.",
  lignes: "Des lignes régulières, comme un écran ancien ou une gravure.",
  vignette: "Les bords s'assombrissent (ou prennent la couleur choisie) autour d'un centre.",
  flou: "Floute ce qui se trouve derrière l'objet : il faut que son fond soit en partie transparent pour le voir (verre dépoli). Le même réglage que « Flou de ce qui est derrière », dans Effets, qui passe devant s'il est réglé.",
};
function styleApercuTex(x) {           // le petit aperçu d'une texture, posée sur un dégradé
  if (estMotif(x)) return Fonds.style(x, 40);
  const l = couchesTextures({ tex: [x] }), fond = "linear-gradient(135deg,#9781ff,#2a1d55 60%,#ed11ff)";
  if (!l.length) return `background:${fond}`;
  return `background-image:${l.map(k => k.i).join(",")},${fond};background-size:${l.map(k => k.s).join(",")},auto;background-position:${l.map(k => k.p).join(",")},0 0;background-repeat:${l.map(k => k.r).join(",")},no-repeat;background-blend-mode:${l.map(k => k.m).join(",")},normal`;
}
function reglagesTexture(x, i, racine) {
  const T = racine === "fx" ? defFx(x.t) : TEXTURES[x.t], k = `c.${racine || "tex"}.${i}.`, R = T[2];
  let h = Object.keys(R).map(n => { const d = R[n]; return num(d[0], k + n, { min: d[1], max: d[2], pas: d[3], u: d[5], ph: d[4] }); }).join("");
  if (x.t === "grain") h += coche(k + "coul", "En couleurs (bruit numérique)");
  if (racine === "fx" && x.t === "flou" && (lire("c.fxo") || "") !== "fond") h += coche(k + "doux", "Bords fondus (pour un texte ou une image détourée)") + `<p class="petit">Sinon, les bords restent nets : ce qu'il faut pour une photo, une vidéo, un fond.</p>`;
  if (x.t === "argentique") h += choix("Ton", k + "ton", [["", "Neutre"], ["chaud", "Chaud"], ["froid", "Froid"]]);
  if (x.t === "fibres") h += choix("Sens", k + "sens", [["", "Horizontal"], ["v", "Vertical"], ["x", "Croisé (toile)"]]);
  if (x.t === "poussiere") h += choix("Couleur", k + "ton", [["", "Claire (poussière sur le tirage)"], ["sombre", "Sombre (poussière sur le négatif)"]]);
  if (x.t === "trame") h += coche(k + "dec", "Points en quinconce");
  if (x.t === "vignette") h += coche(k + "rond", "Rond (sinon : suit la forme de l'objet)");
  if (/^(trame|lignes|vignette)$/.test(x.t)) h += couleur("Couleur", k + "c");
  if (T[1]) h += choix("Mélange", k + "m", [["", `Par défaut (${(MELANGES_TEX.find(m => m[0] === T[1]) || ["", "Normal"])[1]})`]].concat(MELANGES_TEX));
  if (racine !== "fx" && !/^(vignette|flou)$/.test(x.t)) h += coche(k + "fixe", "Reste fixe à l'écran quand la page défile");
  return h;
}
function carteTexture(x, i, n, racine) {      // une texture ou une retouche de la liste, avec ses boutons et ses réglages
  const T = racine === "fx" ? defFx(x.t) : TEXTURES[x.t], A = racine === "fx" ? "fx" : "tex", motif = estMotif(x), bruitee = motif ? MOTIFS[x.t].g && (x.t !== "m-semis" || x.al > 0 || x.ta > 0 || x.rt || x.fo === "eclat") : !FX[x.t] && !/^(trame|lignes|vignette|flou)$/.test(x.t);
  if (!T) return "";
  return `<div class="texture${x.cache ? " cachee" : ""}"><div class="tex-tete">${racine === "fx" ? `<i class="tex-n">${i + 1}</i>` : `<i class="tex-vue" style="${esc(styleApercuTex(Object.assign({}, x, { cache: 0 })))}"></i>`}<b>${esc(motif ? Fonds.nom(x) : T[0])}</b>`
    + `<span class="tex-actes">${bouton(A + "Cache", x.cache ? "◌" : "◉", ` data-v="${i}" title="${x.cache ? "Montrer" : "Cacher"}"`)}${i ? bouton(A + "Monte", "↑", ` data-v="${i}" title="${racine === "fx" ? "Plus tôt dans la chaîne" : "Monter (passer au-dessus)"}"`) : ""}${i < n - 1 ? bouton(A + "Descend", "↓", ` data-v="${i}" title="${racine === "fx" ? "Plus tard dans la chaîne" : "Descendre"}"`) : ""}`
    + `${bruitee ? bouton(A + "Tirage", "⟳", ` data-v="${i}" title="Un autre tirage du hasard${motif ? "" : " (le même réglage, d'autres grains)"}"`) : ""}${bouton(A + "Retire", "✕", ` data-v="${i}" title="Retirer"`)}</span></div>`
    + `${TEX_AIDES[x.t] && !(racine === "fx" && x.t === "flou") ? `<p class="petit">${TEX_AIDES[x.t]}</p>` : ""}${motif ? Fonds.reglages(x, i) : reglagesTexture(x, i, racine)}</div>`;
}
function groupeTextures(c, O) {        // le bloc « Textures » du groupe « Fond »
  const l = Array.isArray(c.tex) ? c.tex : [];
  const gabarit = O && O.bgi && !c.bgi && !(c.deg && c.deg.c1) && l.some(x => x.t !== "flou");
  return sous("Textures et motifs") + `<p class="petit">Par-dessus la couleur, le dégradé et l'image de fond, sous le contenu. Autant qu'on veut ; la première est la plus haute.</p>`
    + (gabarit ? `<p class="petit avert">Le gabarit pose ici ${O.bgi === "img" ? "une image" : "un dégradé"} de fond : la texture en prend la place. Pour le garder, choisir ce fond ici (dégradé ou image), ou mettre la texture sur la section.</p>` : "")
    + Fonds.ou(c) + l.map((x, i) => carteTexture(x, i, l.length, "tex")).join("")
    + `<div class="tex-choix" title="Ajouter une texture par-dessus les autres">${TEX_ORDRE.map(t => `<button data-act="texAjoute" data-v="${t}"><i class="tex-vue" style="${esc(styleApercuTex({ t }))}"></i>${esc(TEXTURES[t][0])}</button>`).join("")}</div>`
    + `<div class="tex-choix tout-fait"><span class="petit">Tout faits :</span>${TEX_TOUTES_FAITES.map((p, n) => `<button data-act="texPreset" data-v="${n}"><i class="tex-vue" style="${esc(styleApercuTex(p[1][0]))}"></i>${esc(p[0])}</button>`).join("")}</div>`
    + Fonds.bloc() + (l.length ? `<div class="outils">${bouton("texTout", "Retirer les textures et les motifs")}</div>` : "");
}
const FX_ORDRE = ["flou", "grain", "argentique", "papier", "fibres", "poussiere", "lum", "con", "sat", "gris", "sep", "teinte", "inv"];
const FX_TOUTES_FAITES = [
  ["Vidéo adoucie", [{ t: "flou", f: 8 }, { t: "grain", f: 35 }]],
  ["Vieux film", [{ t: "sep", f: 45 }, { t: "argentique", f: 55 }, { t: "poussiere", f: 50 }]],
  ["Noir et blanc granuleux", [{ t: "gris" }, { t: "con", f: 125 }, { t: "argentique", f: 50 }]],
  ["Rêve", [{ t: "flou", f: 3 }, { t: "lum", f: 115 }, { t: "sat", f: 140 }, { t: "grain", f: 25 }]],
];
/* Sur une boîte qui contient d'autres choses (section, zone, bouton…), la chaîne peut ne retoucher que le fond : une copie du fond (::before, ou ::after
   si le gabarit dessine déjà avant), glissée sous le contenu. Possible si le gabarit laisse libre l'un des deux ; une boîte qui n'est pas placée
   le devient (position:relative, c.fxpos). c.fxo = "fond" ; c.fxq = "a" pour ::after. Une section ou une zone part sur le fond seul. */
function cibleFx(s) {                 // → { boite, q ("" ::before, "a" ::after, null : aucun libre), pos }
  const e = trouve(s || sel), O = origineDe(s || sel) || {};
  if (!e || !doc || !e.firstElementChild || estSep(e) || /^(IMG|VIDEO|IFRAME|CANVAS|svg|SVG|PICTURE)$/.test(e.tagName)) return { boite: false };
  return { boite: true, q: !O.av ? "" : !O.ap ? "a" : null, pos: win.getComputedStyle(e).position === "static" };
}
function regleCibleFx(c, s, v) {
  const C = cibleFx(s);
  if (v === "fond" && C.boite && C.q != null) { c.fxo = "fond"; if (C.q) c.fxq = C.q; else delete c.fxq; if (C.pos) c.fxpos = 1; else delete c.fxpos; }
  else { delete c.fxo; delete c.fxq; delete c.fxpos; }
}
function groupeRetouches(c) {         // la chaîne des retouches de tout l'objet, dans « Effets »
  const l = Array.isArray(c.fx) ? c.fx : [], C = cibleFx(), fond = c.fxo === "fond";
  return sous("Retouches en chaîne") + `<p class="petit">Dans l'ordre : chacune retouche ce que donnent celles d'avant. Un flou, puis un grain : le grain reste net. Elles s'appliquent après les filtres ci-dessus.</p>`
    + (C.boite ? (C.q != null ? actes("Retoucher", "fxCible", [["fond", "Le fond seul", "Le contenu (textes, images, boutons) reste net"], ["tout", "Tout", "Le fond et tout ce qu'il y a dedans"]]).replace(`data-v="${fond ? "fond" : "tout"}"`, `data-v="${fond ? "fond" : "tout"}" class="on"`)
      + `<p class="petit">${fond ? "Seul le fond de cette boîte est retouché : ce qu'elle contient reste net." : "Tout ce que contient la boîte est retouché avec elle, textes compris."}</p>`
      : `<p class="petit">Le gabarit dessine déjà par-dessus le fond de cette boîte : la chaîne retouche tout ce qu'elle contient.</p>`) : "")
    + l.map((x, i) => carteTexture(x, i, l.length, "fx")).join("")
    + `<div class="tex-choix fx-choix" title="Ajouter une retouche au bout de la chaîne">${FX_ORDRE.map(t => `<button data-act="fxAjoute" data-v="${t}">${esc(defFx(t)[0])}</button>`).join("")}</div>`
    + `<div class="tex-choix tout-fait"><span class="petit">Tout faites :</span>${FX_TOUTES_FAITES.map((p, n) => `<button data-act="fxPreset" data-v="${n}">${esc(p[0])}</button>`).join("")}</div>`
    + (l.length ? `<div class="outils">${bouton("fxTout", "Retirer toute la chaîne")}</div>` : "")
    + sous("Flèche d'effet") + reglagesFxAu(c, l);
}
/* La flèche d'effet des retouches (c.fxau, voir rampeAu dans moteur.js) : comme celle de la découpe. Chaque retouche cochée (x.au) y est
   entière au départ et s'éteint jusqu'à l'arrivée ; les autres restent entières. Elle se tire sur la page tant que la rubrique « Effets » est ouverte. */
function reglagesFxAu(c, l) {
  const u = fxAu(c);
  if (!u) return `<p class="petit">Une flèche à tracer sur l'objet : les retouches y sont entières au départ et s'éteignent jusqu'à l'arrivée, à la vitesse que dit une courbe. Un flou qui gagne peu à peu une photo, un grain qui monte d'un coin…</p><div class="outils">${bouton("poseFxAu", "↘ Tracer une flèche")}</div>`;
  const cc = Array.isArray(u.c) ? u.c.join() : COURBES_AU.lin.join(), nom = Object.keys(COURBES_AU).find(k => COURBES_AU[k].join() === cc);
  return `<p class="petit">Sur la page, tirer ses deux bouts (100 : la retouche entière, 0 : éteinte) ou le trait entier.</p>`
    + (l.length ? `<div class="rang haut"><label>Elle commande</label><div class="duo au-fx">${l.map((x, i) => defFx(x.t) ? `<label><input type="checkbox" data-k="c.fx.${i}.au"> ${i + 1}. ${esc(defFx(x.t)[0])}</label>` : "").join("")}</div></div>` : `<p class="petit">Ajouter une retouche ci-dessus : elle suivra la flèche si elle est cochée ici.</p>`)
    + `<div class="rang haut"><label>Elle s'éteint</label><div class="segs">${[["lin", "Égal", "Elle s'éteint régulièrement"], ["doux", "Doux", "En douceur, au début comme à la fin"], ["vite", "Vite", "Vite, dès le départ"], ["tient", "Tard", "Elle tient longtemps, puis tombe vers l'arrivée"]].map(x => `<button data-act="courbeFxAu" data-v="${x[0]}" title="${esc(x[2])}" class="${x[0] === nom ? "on" : ""}">${x[1]}</button>`).join("")}</div></div>`
    + `<div class="rang haut au-boite"><label>Courbe</label><div>${courbeAuHtml(u.c, "fx")}</div></div>`
    + `<p class="petit">Sur un flou, la force du flou suit la taille de l'objet d'un écran à l'autre.</p>`
    + `<div class="outils">${bouton("inverseFxAu", "⇄ Inverser")}${bouton("retireFxAu", "Retirer la flèche")}</div>`;
}
const fxAuVisible = () => !!panneau.querySelector('.grp[data-r="effets"]:not([hidden]) .au-courbe[data-cible="fx"], .grp[data-g="effets"]:not([hidden]) .au-courbe[data-cible="fx"]');
function peintFxAu() {                // la flèche des retouches de l'objet choisi, sur la page (calqueAJour, editeur.js)
  const e = sel && trouve(sel), u = e && fxAu((itemDe(sel) || {}).c);
  if (u && fxAuVisible()) dessineFleche(u, vueForme(e), tireFxAu);
}
function signeFxAu() { const u = sel && fxAu((itemDe(sel) || {}).c); return u && fxAuVisible() ? [u.a, u.b] : 0; }
function tailleFxAu(s) { const e = trouve(s); if (!e) return null; const V = vueForme(e); return [Math.round(V.w), Math.round(V.h)]; }      // la taille de l'objet, en px, quand la flèche est tirée : elle convertit la force du flou
function tireFxAu(ev, quoi) {          // tirer un bout (a, b) ou toute la flèche (ab) ; Maj : tout droit
  if (ev.button) return;
  const s = sel, it = itemDe(s, true), u0 = it && fxAu(it.c); if (!u0) return;
  const V = vueForme(trouve(s)), za = V.vers(u0.a), zb = V.vers(u0.b), a0 = u0.a.slice(), b0 = u0.b.slice(), borne = v => Math.min(200, Math.max(-100, Math.round(v * 100) / 100));
  geste(ev, (dx, dy, e) => {
    if (e.shiftKey) { if (Math.abs(dx) > Math.abs(dy)) dy = 0; else dx = 0; }
    it.c.fxau.a = quoi.includes("a") ? V.depuis(za[0] + dx, za[1] + dy).map(borne) : a0;
    it.c.fxau.b = quoi.includes("b") ? V.depuis(zb[0] + dx, zb[1] + dy).map(borne) : b0;
    rendu();
  }, () => { const r = tailleFxAu(s); if (r) it.c.fxau.r = r; rendu(); });
}
function poseFxAu() {                  // une flèche toute neuve : du coin en haut à droite vers le milieu ; elle commande les retouches de la chaîne (un flou, s'il n'y en a pas)
  (sels.length ? sels : [sel]).forEach(s => {
    const it = s && itemDe(s, true); if (!it) return;
    const l = Array.isArray(it.c.fx) ? it.c.fx : [];
    if (!l.length) { l.push({ t: "flou", f: 8 }); if (!it.c.fxo && /^(section|zone)$/.test(genre(trouve(s), ajoutDe(s)))) regleCibleFx(it.c, s, "fond"); }
    if (!l.some(x => x.au)) l.forEach(x => { x.au = true; });
    it.c.fx = l; it.c.fxau = { a: [92, 8], b: [50, 50] }; const r = tailleFxAu(s); if (r) it.c.fxau.r = r;
  });
  rendu(); valide(); peint();
}
function poseFiltres(d, svg) {         // les filtres de la chaîne des retouches, dans la page ouverte (comme mep.py les écrit : <mep-x> à la fin de <body>)
  if (!d || !d.body) return;
  let x = d.querySelector("mep-x");
  if (!svg) { if (x) x.remove(); return; }
  if (!x) { x = d.createElement("mep-x"); x.setAttribute("aria-hidden", "true"); x.style.cssText = "position:absolute;width:0;height:0;overflow:hidden"; d.body.appendChild(x); }
  const h = `<svg width="0" height="0" style="position:absolute">${svg}</svg>`;
  if (x.__mepSvg !== h) { x.innerHTML = h; x.__mepSvg = h; }
}
function faitsListe(A, prendre, presets) {      // les boutons d'une liste (textures du fond, ou chaîne des retouches)
  const chaque = fn => { (sels.length ? sels : [sel]).forEach(s => { if (!s) return; const it = itemDe(s, true); if (!it) return; const l = Array.isArray(it.c[A]) ? it.c[A] : [], vide = !l.length; fn(l, it.c, s);
    if (A === "fx" && vide && l.length && !it.c.fxo && /^(section|zone)$/.test(genre(trouve(s), ajoutDe(s)))) regleCibleFx(it.c, s, "fond");      // une section ou une zone : le fond seul, d'emblée
    if (l.length) { it.c[A] = l; if (A === "tex" && vide) Fonds.poseDoffice(it.c, s); } else { delete it.c[A]; if (A === "fx") { regleCibleFx(it.c, s, "tout"); delete it.c.fxau; } else Fonds.place(it.c, s, false); } }); rendu(); valide(); peint(); };
  const i = ev => +ev.currentTarget.dataset.v, o = {};
  o[A + "Ajoute"] = ev => chaque(l => prendre(l, { t: ev.currentTarget.dataset.v }, 0));
  o[A + "Preset"] = ev => chaque(l => presets[i(ev)][1].forEach((x, n) => prendre(l, Object.assign({}, x), n)));
  o[A + "Retire"] = ev => chaque(l => l.splice(i(ev), 1));
  o[A + "Tout"] = () => chaque(l => l.splice(0));
  o[A + "Cache"] = ev => chaque(l => { const x = l[i(ev)]; if (x) { if (x.cache) delete x.cache; else x.cache = 1; } });
  o[A + "Monte"] = ev => chaque(l => { const n = i(ev); if (n > 0 && l[n]) l.splice(n - 1, 0, l.splice(n, 1)[0]); });
  o[A + "Descend"] = ev => chaque(l => { const n = i(ev); if (n < l.length - 1) l.splice(n + 1, 0, l.splice(n, 1)[0]); });
  o[A + "Tirage"] = ev => chaque(l => { const x = l[i(ev)]; if (x) x.g = 1 + Math.floor(Math.random() * 9999); });
  return o;
}
const FAITS_TEXTURES = Object.assign(      // une texture se pose en tête (la plus haute), une retouche au bout de la chaîne
  faitsListe("tex", (l, x, n) => l.splice(n, 0, x), TEX_TOUTES_FAITES),
  faitsListe("fx", (l, x) => l.push(x), FX_TOUTES_FAITES),
  {
    poseFxAu: () => poseFxAu(),
    retireFxAu: () => { (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s); if (!it || !it.c) return; delete it.c.fxau; (Array.isArray(it.c.fx) ? it.c.fx : []).forEach(x => { delete x.au; }); }); rendu(); valide(); peint(); },
    inverseFxAu: () => { (sels.length ? sels : [sel]).forEach(s => { const u = s && fxAu((itemDe(s) || {}).c); if (u) [u.a, u.b] = [u.b, u.a]; }); rendu(); valide(); peint(); },
    courbeFxAu: ev => { const q = COURBES_AU[ev.currentTarget.dataset.v]; (sels.length ? sels : [sel]).forEach(s => { const u = s && fxAu((itemDe(s) || {}).c); if (u && q) u.c = q.slice(); }); rendu(); valide(); peint(); },
    fxCible: ev => { const v = ev.currentTarget.dataset.v; (sels.length ? sels : [sel]).forEach(s => { const it = s && itemDe(s, true); if (it) regleCibleFx(it.c, s, v); }); rendu(); valide(); peint(); } });
