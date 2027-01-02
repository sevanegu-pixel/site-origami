/* Origami Atelier : le fil de la page, côté appli : ses noms, ses réglages, ses tout faits (rubrique « Animation » de « Toute la page », famille « Scènes au défilement » du
   catalogue). Le dessin est dans anime-fil.js.

     c.filp = { t le tracé · s le trait · b le compagnon (rien : aucun) · cs ses couleurs · cb celles du compagnon · e épaisseur, f ampleur, n quantité, k taille du compagnon, v vivacité (%)
                g le tirage · q "tout" : le fil est déjà là en entier · der derrière la page · mel mélange · op opacité · sm pas sur téléphone · y0 d'où il part (px) · cache }            */
"use strict";
/* nom, ce que font l'ampleur et la quantité, mots */
const TRACES_FIL = {
  marge: ["D'un bord à l'autre", { f: "Ampleur" }, "Il descend le long d'un bord, puis traverse entre deux sections, tendu comme une corde de funambule."],
  vague: ["En grandes vagues", { f: "Largeur", n: "Vagues" }, "Il serpente d'un côté à l'autre."],
  boucles: ["En boucles", { f: "Largeur", n: "Boucles" }, "Il descend en faisant des loopings."],
  zigzag: ["En lignes brisées", { f: "Largeur", n: "Plis" }, "Il part d'un côté, de l'autre, sans prévenir."],
  cables: ["Câbles tendus", { f: "Pente", n: "Câbles" }, "Des câbles passent devant la page, l'un après l'autre."],
  bord: ["Dans la marge", { f: "Ampleur", n: "Ondulations" }, "Il reste le long d'un bord, sans passer devant les textes."],
};
/* nom, noms de ses couleurs, couleurs de départ, mots */
const TRAITS_FIL = {
  fil: ["Fil", ["Fil"], ["@c2"], "trait simple"], corde: ["Corde", ["Corde", "Torsade"], ["#e8d3a8", "#7a5a34"], "chanvre cirque"], couture: ["Couture", ["Fil", "Trous"], ["@c2", "@c3"], "point piqué pointillé découper"],
  crayon: ["Crayon", ["Crayon"], ["@c2"], "croquis main tremblée"], pinceau: ["Pinceau", ["Peinture"], ["@c3"], "encre calligraphie"], neon: ["Néon", ["Néon", "Cœur"], ["@c5", "#ffffff"], "lumière enseigne"],
  ruban: ["Ruban", ["Endroit", "Envers"], ["@c3", "@c2"], "papier gymnastique"], fanions: ["Fanions", ["Corde", "Fanions 1", "Fanions 2", "Fanions 3"], ["@c2", "@c3", "@c5", "#ffd23f"], "guirlande fête chapiteau"],
  ampoules: ["Guinguette", ["Câble", "Ampoules 1", "Ampoules 2", "Ampoules 3"], ["@c2", "#ffd23f", "#ffb35c", "#fff1c9"], "ampoules guirlande lumière fête"], pas: ["Pas nus", ["Pas"], ["@c3"], "traces empreintes pieds"],
  points: ["Points", ["Points", "Un sur cinq"], ["@c2", "@c3"], "pointillés poussière"], glitch: ["Fil qui bugue", ["Fil", "Fantôme 1", "Fantôme 2"], ["@c2", "#ff2f6d", "#22e0ff"], "glitch bug erreur décalé"],
};
const COMPAGNONS_FIL = {
  funambule: ["Funambule", ["Personnage", "Balancier"], ["#ffd23f", "@c2"], "équilibre corde marche cirque"], monocycle: ["Monocycle", ["Personnage", "Roue"], ["#ffd23f", "@c2"], "vélo roue cirque"], balle: ["Balle", ["Balle", "Rayures"], ["@c2", "@c5"], "roule ballon jonglage"],
  avion: ["Avion en papier", ["Papier"], ["@c2"], "origami vol", 0.5], grue: ["Grue en papier", ["Papier", "Bec"], ["@c2", "#ffd23f"], "origami oiseau vol"], oiseau: ["Oiseau", ["Oiseau", "Bec et œil"], ["@c3", "#ffd23f"], "vol"],
  aiguille: ["Aiguille", ["Aiguille", "Fil du chas"], ["#e9e6f2", "@c5"], "couture coud", 0.5], ciseaux: ["Ciseaux", ["Lames", "Poignées"], ["#e9e6f2", "@c5"], "découpe coupe", 0.5], crayonb: ["Crayon", ["Crayon", "Gomme"], ["#ffd23f", "#ff8fb8"], "dessine écrit"],
  meche: ["Étincelle", ["Flamme", "Étincelles"], ["#ff9a3c", "#ffe9a8"], "mèche feu artifice brûle", 0.5], lueur: ["Lueur", ["Halo", "Cœur"], ["@c3", "#ffffff"], "luciole lumière point", 0.5],
};
/* Des fils tout faits. [id, nom, c.filp, mots] */
const RECETTES_FIL = [
  ["funambule", "Le funambule", { t: "marge", s: "fil", b: "funambule" }, "équilibre corde cirque marche"], ["monocycle", "Monocycle sur les fanions", { t: "cables", s: "fanions", b: "monocycle" }, "guirlande cirque roue"], ["avion", "L'avion en papier", { t: "boucles", s: "points", b: "avion", e: 70 }, "origami vol looping"],
  ["aiguille", "L'aiguille qui coud la page", { t: "vague", s: "couture", b: "aiguille" }, "couture fil"], ["guinguette", "Guinguette", { t: "cables", s: "ampoules", q: "tout" }, "ampoules guirlande lumière fête"], ["meche", "La mèche allumée", { t: "marge", s: "corde", b: "meche" }, "feu corde étincelle brûle"],
  ["ruban", "Ruban de papier", { t: "vague", s: "ruban" }, "gymnastique serpentin"], ["grue", "La grue s'envole", { t: "boucles", s: "crayon", b: "grue", n: 70 }, "origami oiseau"], ["crayon", "Le crayon dessine", { t: "boucles", s: "crayon", b: "crayonb", cs: ["@c3"] }, "croquis"],
  ["pas", "Des pas nus", { t: "vague", s: "pas", f: 70 }, "traces pieds danse"], ["ciseaux", "À découper", { t: "marge", s: "couture", b: "ciseaux" }, "papier ciseaux pointillés"], ["balle", "La balle roule", { t: "cables", s: "fil", b: "balle", e: 130 }, "jonglage ballon pente"],
  ["glitch", "Le fil bugue", { t: "zigzag", s: "glitch" }, "glitch erreur brisé"], ["neon", "Néon cassé", { t: "zigzag", s: "neon", b: "lueur", cb: ["@c5", "#ffffff"] }, "lumière éclair enseigne"], ["pinceau", "Un coup de pinceau", { t: "vague", s: "pinceau", e: 160 }, "encre peinture calligraphie"],
  ["fanions", "Fanions de chapiteau", { t: "marge", s: "fanions" }, "guirlande fête cirque"], ["oiseau", "L'oiseau dans la marge", { t: "bord", s: "fil", b: "oiseau" }, "vol discret"], ["discret", "Une lueur dans la marge", { t: "bord", s: "fil", b: "lueur", e: 60, f: 60, op: 75 }, "discret sobre calme progression lecture"],
];
const PALETTES_FIL = [["Le thème", ["@c2", "@c3", "@c5", "#ffd23f"]], ["Chapiteau", ["#f6f1e6", "#e2364a", "#ffd23f", "#f6f1e6"]], ["Nuit violette", ["#9781ff", "#ff5fc8", "#4dffb0", "#fff1d6"]], ["Encre", ["#16131f", "#3a3550", "#9781ff", "#16131f"]], ["Papier", ["#f6f1e6", "#d8cfbc", "#e0a44a", "#c8232c"]], ["Mer", ["#e6f4f1", "#22c7c7", "#1d3fa8", "#ffb45e"]], ["Braise", ["#ffe3b0", "#ff7a3c", "#c4281c", "#ffd23f"]], ["Signal", ["#22e0ff", "#ff2f6d", "#f8ff3a", "#ffffff"]]];

/* ---------- de la mise en page au site ---------- */
const aFil = c => !!(c && c.filp && TRACES_FIL[c.filp.t] && TRAITS_FIL[c.filp.s] && !c.filp.cache);
function filCompile(x, neutre) {       // c.filp → ce que lit le script du site ; neutre : aux couleurs d'origine du thème, pour les petites images
  const d = { t: x.t, s: x.s }, B = COMPAGNONS_FIL[x.b], de = (l, mien) => l.map((c, i) => neutre ? couleurPret((mien || [])[i] || c, true) : (mien && mien[i]) || couleurPret(c)); if (B) d.b = x.b;
  ["e", "f", "n", "k", "v"].forEach(k => { if (plein(x[k]) && isFinite(x[k]) && +x[k] !== 100) d[k] = +x[k]; }); d.cs = de(TRAITS_FIL[x.s][2], x.cs); if (B) d.cb = de(B[2], x.cb);
  if (+x.g > 0) d.g = +x.g; if (neutre && x.seul) d.seul = x.seul; if (x.q === "tout") d.q = "tout"; if (x.der) d.der = 1; if (x.mel && x.mel !== "normal") d.mel = x.mel; if (plein(x.op) && +x.op < 100) d.op = +x.op; if (x.sm) d.sm = 1; if (plein(x.y0)) d.y0 = +x.y0; return d;
}
const CSS_FIL = "mep-fil{display:block!important;position:absolute!important;left:0!important;top:0!important;right:auto!important;bottom:auto!important;width:100%!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:none!important;pointer-events:none!important;overflow:hidden!important;contain:strict;transform:none!important;animation:none!important;transition:none!important}"
  + "mep-fil>canvas{position:absolute!important;left:0!important;top:0;width:100%!important;min-width:0!important;max-width:none!important;min-height:0!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:none!important;display:block!important;filter:none!important;transform:none!important;animation:none!important;transition:none!important}body[data-mepfil=\"d\"]{isolation:isolate}@media print{mep-fil{display:none!important}}";

/* ---------- le volet de droite, quand « Toute la page » est choisie ---------- */
const filImage = k => { const v = VIGNETTES["fil-" + k]; return v ? `<img src="${esc(new URL(`vignettes/fil-${k}.webp${v[2] ? "?v=" + v[2] : ""}`, location.href).href)}" alt="" loading="lazy" decoding="async" draggable="false">` : ""; };
const choixFil = (q, C, pris, rien) => `<div class="dec-grille">${(rien ? [["", rien]] : []).concat(Object.keys(C).map(k => [k, C[k][0]])).map(([k, n]) => `<button data-act="filChoisit" data-q="${q}" data-v="${k}"${k ? ` data-fil="${q}-${k}"` : ""}${k === (pris || "") ? ' class="on"' : ""} title="${esc(n)}"><i>${k ? filImage(q + "-" + k) : ""}</i><span>${esc(n)}</span></button>`).join("")}</div>`;
const choixFilFait = () => `<div class="dec-grille">${RECETTES_FIL.map(([id, n]) => `<button data-act="filFait" data-v="${id}" data-fil="${id}" title="${esc(n)}"><i>${filImage(id)}</i><span>${esc(n)}</span></button>`).join("")}</div>`;
function groupeFil(c) {
  const x = c.filp, k = q => "c.filp." + q;
  if (!x || !TRACES_FIL[x.t] || !TRAITS_FIL[x.s]) return `<p class="petit">Un fil se tend du haut en bas de la page à mesure qu'on la fait défiler. Au bout, un funambule, un avion en papier, une aiguille… ou personne.</p>${choixFilFait()}`;
  const T = TRACES_FIL[x.t], S = TRAITS_FIL[x.s], B = COMPAGNONS_FIL[x.b], pc = (nom, q, max, min, aide) => num(nom, k(q), { min: min == null ? 10 : min, max, pas: 5, u: "%", ph: 100, aide: aide || "" });
  return `<div class="dec-tete"><i data-fil="s-${x.s}">${filImage("s-" + x.s)}</i><div><b>${esc(S[0] + (B ? " et " + B[0].toLowerCase() : ""))}</b><small>${esc(T[0])}</small></div></div>
    <div class="outils">${bouton("filVoir", "▶ Voir")}${bouton("filHasard", "Autre tirage", ' title="Le même fil, qui passe autrement"')}${bouton("filCache", x.cache ? "Montrer" : "Cacher", ' title="Le garder, avec ses réglages, sans le montrer"')}${bouton("filRetire", "Retirer")}</div>
    <p class="petit">${x.cache ? "Ce fil est caché : la page se montre sans lui." : "Il avance quand on fait défiler la page, ici comme sur le site."}</p>
    ${repli("filtrace", "Par où il passe : " + T[0].toLowerCase(), choixFil("t", TRACES_FIL, x.t) + `<p class="petit">${esc(T[2])}</p>`, false)}
    ${T[1].f ? pc(T[1].f, "f", 250, 0) : ""}${T[1].n ? pc(T[1].n, "n", 300, 20) : ""}${num("Commence à", k("y0"), { min: 0, max: 4000, pas: 10, u: "px", ph: "auto", aide: "Depuis le haut de la page. Vide : juste sous l'en-tête" })}
    ${repli("filtrait", "Le trait : " + S[0].toLowerCase(), choixFil("s", TRAITS_FIL, x.s), false)}
    ${pc("Épaisseur", "e", 500)}${S[1].map((n, i) => couleur(n, k("cs." + i))).join("")}<div class="dec-palettes" title="Un jeu de couleurs d'un clic">${PALETTES_FIL.map((p, i) => `<button data-act="filPalette" data-v="${i}" title="${esc(p[0])}">${pastillesDecor(p[1])}</button>`).join("")}</div>
    ${repli("filcompagnon", "Au bout : " + (B ? B[0].toLowerCase() : "personne"), choixFil("b", COMPAGNONS_FIL, x.b, "Personne"), false)}
    ${B ? pc("Sa taille", "k", 400, 30) + B[1].map((n, i) => couleur(n, k("cb." + i))).join("") : ""}
    ${sous("Mouvement")}${choix("Le fil", k("q"), [["", "Se tend en défilant"], ["tout", "Est déjà là en entier"]])}${pc("Vivacité", "v", 300, 0, "Ce qui bouge tout seul : il se balance, les ampoules scintillent, le fil tremble. 0 : rien ne bouge sans le défilement")}
    ${sous("Dans la page")}${num("Opacité", k("op"), { min: 5, max: 100, pas: 5, u: "%", ph: 100 })}${choix("Mélange", k("mel"), MELANGES_SOURIS.map((m, i) => i ? m : ["", m[1]]))}${coche(k("der"), "Derrière ce que la page contient")}${x.der ? `<p class="petit">Il ne se voit alors qu'aux endroits où les sections n'ont pas de fond.</p>` : ""}${coche(k("sm"), "Pas sur les téléphones")}
    ${repli("filfaits", "Un autre tout fait", choixFilFait(), false)}`;
}
let filCourse = null;
function voirFil() {                   // la page défile toute seule un moment, puis revient : le fil se tend. Rend de quoi l'arrêter
  if (filCourse) filCourse(); if (!doc || enTexte) return () => {}; const w = win, H = () => Math.max(0, doc.documentElement.scrollHeight - w.innerHeight), y0 = w.scrollY; if (H() < 60) return () => {};
  if (w.matchMedia("(prefers-reduced-motion: reduce)").matches) { dit("Cet ordinateur demande « moins de mouvement » : le fil est ici tendu d'un coup, sans compagnon. Il avancera chez les visiteurs qui ne l'ont pas demandé", 7000); return () => {}; }
  const de = y0 > H() - w.innerHeight * 0.6 ? 0 : y0, va = Math.min(H(), de + w.innerHeight * 1.9), T = 5200, t0 = w.performance.now(), gestes = ["wheel", "pointerdown", "keydown", "touchstart"]; let h = 0;
  const fin = revient => { if (filCourse !== arrete) return; filCourse = null; w.cancelAnimationFrame(h); gestes.forEach(n => w.removeEventListener(n, laisse, true)); if (revient) w.scrollTo({ top: y0, behavior: "instant" }); }, laisse = () => fin(false), arrete = () => fin(true);
  const pas = n => { const k = Math.min(1, (n - t0) / T), a = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; w.scrollTo({ top: de + (va - de) * a, behavior: "instant" }); if (k < 1) h = w.requestAnimationFrame(pas); else h = w.setTimeout(arrete, 1300); };
  gestes.forEach(n => w.addEventListener(n, laisse, true)); filCourse = arrete; h = w.requestAnimationFrame(pas); return arrete;
}
function poseFil(c, d) {               // d : un fil tout fait ; le tirage reste quand on en change
  const a = c.filp || {}, g = a.g; c.filp = copie(d); if (g) c.filp.g = g; filCouleurs(c.filp, d.cs, d.cb);
}
function filCouleurs(x, cs, cb) { const S = TRAITS_FIL[x.s], B = COMPAGNONS_FIL[x.b]; x.cs = couleursPret(S[2].map((v, i) => (cs || [])[i] || v)); if (B) x.cb = couleursPret(B[2].map((v, i) => (cb || [])[i] || v)); else { delete x.b; delete x.cb; } }
const chaqueFil = fn => { const it = itemDe("body", true); if (it) fn(it.c); rendu(); valide(); peint(); };
const FAITS_FIL = {
  filFait: ev => { const R = RECETTES_FIL.find(r => r[0] === ev.currentTarget.dataset.v); chaqueFil(c => poseFil(c, R[2])); voirFil(); },
  filChoisit: ev => { const { q, v } = ev.currentTarget.dataset; chaqueFil(c => { const x = c.filp; if (!x) return; if (v) x[q] = v; else delete x[q]; if (q !== "t") filCouleurs(x, q === "s" ? null : x.cs, q === "b" ? null : x.cb); }); },
  filPalette: ev => { const p = PALETTES_FIL[+ev.currentTarget.dataset.v][1]; chaqueFil(c => { const x = c.filp; if (x) filCouleurs(x, TRAITS_FIL[x.s][2].map((v, i) => p[i]), x.b && COMPAGNONS_FIL[x.b][2].map((v, i) => p[i ? 0 : 3])); }); },
  filHasard: () => chaqueFil(c => { if (c.filp) c.filp.g = Math.floor(Math.random() * 9999) + 1; }),
  filCache: () => chaqueFil(c => { if (c.filp) { if (c.filp.cache) delete c.filp.cache; else c.filp.cache = 1; } }),
  filRetire: () => { if (filCourse) filCourse(); chaqueFil(c => { delete c.filp; }); },
  filVoir: () => voirFil(),
};

/* ---------- les petites images s'animent sous la souris, dans le volet et dans le catalogue ---------- */
const filMini = k => { const R = RECETTES_FIL.find(r => r[0] === k), q = k[0], t = k.slice(2); return R ? R[2] : q === "t" && TRACES_FIL[t] ? { t, s: "fil", e: 130 } : q === "s" && TRAITS_FIL[t] ? { t: "vague", s: t, e: 150, n: 80 } : q === "b" && COMPAGNONS_FIL[t] ? { t: "cables", s: "fil", b: t, k: 200, seul: COMPAGNONS_FIL[t][4] || 0.78 } : null; };
const MiniFils = (() => {
  let J = null;
  const arrete = () => { if (!J) return; const j = J; J = null; j.w.cancelAnimationFrame(j.h); clearTimeout(j.a); j.c.remove(); };
  function lance(i, x) {
    if (J && J.i === i) return; arrete(); const d = i.ownerDocument, w = d.defaultView, l = i.clientWidth, h = i.clientHeight; if (!l || !h || w.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = d.createElement("canvas"), q = Math.min(2, w.devicePixelRatio || 1), j = J = { i, c, w, h: 0, a: 0 }; c.width = Math.round(l * q); c.height = Math.round(h * q); c.className = "dec-vif"; c.style.background = "#0b0a10";
    j.a = setTimeout(() => { if (J !== j) return; const D = filCompile(x, true), f = MepFil.vignette(c, D, D.cs, D.cb), t0 = w.performance.now(), va = n => { if (J !== j) return; if (!c.isConnected) { arrete(); return; } f((n - t0) / 1000 + 0.3); j.h = w.requestAnimationFrame(va); }; f(0.3); i.appendChild(c); j.h = w.requestAnimationFrame(va); }, 130);
  }
  const de = b => filMini(b.dataset.fil || (b.dataset.n || "").replace(/^mod:fil-/, ""));
  const suit = d => d.addEventListener("pointerover", ev => { const b = ev.target.closest && ev.target.closest("[data-fil],[data-n^='mod:fil-']"), r = b && de(b), i = r && (b.tagName === "I" ? b : b.querySelector("i")); if (i) lance(i, r); else if (!(J && J.i.contains(ev.target))) arrete(); });
  suit(document);
  return { lance, arrete, suit };
})();

/* ---------- le catalogue ---------- */
function poseFilPret(d) {
  const it = itemDe("body", true); if (!it) return; if (d) poseFil(it.c, d); else delete it.c.filp; if (enApercu || !d) return;
  setTimeout(() => { rubVoulue = "anim"; plisG.filpage = true; if (!sels.includes("body")) choisit(doc.body, false, true); else { signature = ""; peint(); } voirFil(); }, 60);
}
(() => {
  const st = document.createElement("style"); st.id = "css-anime-fils"; st.textContent = CSS_FIL; document.head.appendChild(st); const mini = `<i class="pf" style="width:52px;height:34px"></i>`, sans = `<i class="pf" style="width:52px;height:34px;background:none;border:2px dashed #9781ff"></i>`;
  ajouteModeles("Scènes au défilement", RECETTES_FIL.map(([id, nom, d, mots]) => ({ id: "fil-" + id, nom, mots: "fil page défilement scroll ligne " + TRAITS_FIL[d.s][0] + " " + TRAITS_FIL[d.s][3] + " " + (d.b ? COMPAGNONS_FIL[d.b][0] + " " + COMPAGNONS_FIL[d.b][3] + " " : "") + mots, mini, demo: voirFil, fait: () => ({ sorte: "geste", fais: () => poseFilPret(d) }) }))
    .concat([{ id: "fil-aucun", nom: "Pas de fil", mots: "fil page retirer enlever aucun", mini: sans, fait: () => ({ sorte: "geste", fais: () => poseFilPret(null) }) }]), "Un fil le long de la page");
})();
