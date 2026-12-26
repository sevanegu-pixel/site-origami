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
  const l = couchesTextures({ tex: [x] }), fond = "linear-gradient(135deg,#9781ff,#2a1d55 60%,#ed11ff)";
  if (!l.length) return `background:${fond}`;
  return `background-image:${l.map(k => k.i).join(",")},${fond};background-size:${l.map(k => k.s).join(",")},auto;background-position:${l.map(k => k.p).join(",")},0 0;background-repeat:${l.map(k => k.r).join(",")},no-repeat;background-blend-mode:${l.map(k => k.m).join(",")},normal`;
}
function reglagesTexture(x, i) {
  const T = TEXTURES[x.t], k = `c.tex.${i}.`, R = T[2];
  let h = Object.keys(R).map(n => { const d = R[n]; return num(d[0], k + n, { min: d[1], max: d[2], pas: d[3], u: d[5], ph: d[4] }); }).join("");
  if (x.t === "grain") h += coche(k + "coul", "En couleurs (bruit numérique)");
  if (x.t === "argentique") h += choix("Ton", k + "ton", [["", "Neutre"], ["chaud", "Chaud"], ["froid", "Froid"]]);
  if (x.t === "fibres") h += choix("Sens", k + "sens", [["", "Horizontal"], ["v", "Vertical"], ["x", "Croisé (toile)"]]);
  if (x.t === "poussiere") h += choix("Couleur", k + "ton", [["", "Claire (poussière sur le tirage)"], ["sombre", "Sombre (poussière sur le négatif)"]]);
  if (x.t === "trame") h += coche(k + "dec", "Points en quinconce");
  if (x.t === "vignette") h += coche(k + "rond", "Rond (sinon : suit la forme de l'objet)");
  if (/^(trame|lignes|vignette)$/.test(x.t)) h += couleur("Couleur", k + "c");
  if (x.t !== "flou") h += choix("Mélange", k + "m", [["", `Par défaut (${(MELANGES_TEX.find(m => m[0] === T[1]) || ["", "Normal"])[1]})`]].concat(MELANGES_TEX));
  if (!/^(vignette|flou)$/.test(x.t)) h += coche(k + "fixe", "Reste fixe à l'écran quand la page défile");
  return h;
}
function groupeTextures(c, O) {        // le bloc « Textures » du groupe « Fond »
  const l = Array.isArray(c.tex) ? c.tex : [];
  const gabarit = O && O.bgi && !c.bgi && !(c.deg && c.deg.c1) && l.some(x => x.t !== "flou");
  return sous("Textures") + `<p class="petit">Par-dessus la couleur, le dégradé et l'image de fond, sous le contenu. La première est la plus haute.</p>`
    + (gabarit ? `<p class="petit avert">Le gabarit pose ici ${O.bgi === "img" ? "une image" : "un dégradé"} de fond : la texture en prend la place. Pour le garder, choisir ce fond ici (dégradé ou image), ou mettre la texture sur la section.</p>` : "")
    + l.map((x, i) => TEXTURES[x.t] ? `<div class="texture${x.cache ? " cachee" : ""}"><div class="tex-tete"><i class="tex-vue" style="${esc(styleApercuTex(Object.assign({}, x, { cache: 0 })))}"></i><b>${esc(TEXTURES[x.t][0])}</b>`
      + `<span class="tex-actes">${bouton("texCache", x.cache ? "◌" : "◉", ` data-v="${i}" title="${x.cache ? "Montrer" : "Cacher"} cette texture"`)}${i ? bouton("texMonte", "↑", ` data-v="${i}" title="Monter (passer au-dessus)"`) : ""}${i < l.length - 1 ? bouton("texDescend", "↓", ` data-v="${i}" title="Descendre"`) : ""}`
      + `${x.t !== "flou" && !/^(trame|lignes|vignette)$/.test(x.t) ? bouton("texTirage", "⟳", ` data-v="${i}" title="Un autre tirage du hasard (le même réglage, d'autres grains)"`) : ""}${bouton("texRetire", "✕", ` data-v="${i}" title="Retirer cette texture"`)}</span></div>`
      + `<p class="petit">${TEX_AIDES[x.t]}</p>${reglagesTexture(x, i)}</div>` : "").join("")
    + `<div class="tex-choix" title="Ajouter une texture par-dessus les autres">${TEX_ORDRE.map(t => `<button data-act="texAjoute" data-v="${t}"><i class="tex-vue" style="${esc(styleApercuTex({ t }))}"></i>${esc(TEXTURES[t][0])}</button>`).join("")}</div>`
    + `<div class="tex-choix tout-fait"><span class="petit">Tout faits :</span>${TEX_TOUTES_FAITES.map((p, n) => `<button data-act="texPreset" data-v="${n}"><i class="tex-vue" style="${esc(styleApercuTex(p[1][0]))}"></i>${esc(p[0])}</button>`).join("")}</div>`
    + (l.length ? `<div class="outils">${bouton("texTout", "Retirer toutes les textures")}</div>` : "");
}
const FAITS_TEXTURES = (() => {
  const chaque = fn => { (sels.length ? sels : [sel]).forEach(s => { if (!s) return; const it = itemDe(s, true); if (!it) return; const l = Array.isArray(it.c.tex) ? it.c.tex : []; fn(l, it.c); if (l.length) it.c.tex = l; else delete it.c.tex; }); rendu(); valide(); peint(); };
  const i = ev => +ev.currentTarget.dataset.v;
  return {
    texAjoute: ev => chaque(l => l.unshift({ t: ev.currentTarget.dataset.v })),
    texPreset: ev => chaque(l => l.unshift(...TEX_TOUTES_FAITES[i(ev)][1].map(x => Object.assign({}, x)))),
    texRetire: ev => chaque(l => l.splice(i(ev), 1)),
    texTout: () => chaque(l => l.splice(0)),
    texCache: ev => chaque(l => { const x = l[i(ev)]; if (x) { if (x.cache) delete x.cache; else x.cache = 1; } }),
    texMonte: ev => chaque(l => { const n = i(ev); if (n > 0 && l[n]) l.splice(n - 1, 0, l.splice(n, 1)[0]); }),
    texDescend: ev => chaque(l => { const n = i(ev); if (n < l.length - 1) l.splice(n + 1, 0, l.splice(n, 1)[0]); }),
    texTirage: ev => chaque(l => { const x = l[i(ev)]; if (x) x.g = 1 + Math.floor(Math.random() * 9999); }),
  };
})();
