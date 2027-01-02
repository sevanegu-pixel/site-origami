/* Origami Atelier : les textes animés, dans l'appli. Le moteur est anime-texte.js (MepTextes), que le site emporte aussi ; ici : le nom des effets, leurs
   valeurs de départ, le groupe « Lettre par lettre » du volet de droite, « Voir », et les familles « Textes animés » du catalogue.

   Réglages d'un texte : c.an.l = { e, b, s, d } (à l'arrivée, sans fin, sous la souris, au défilement). Chacun porte t (l'effet) et ce qu'on a changé :
     par ("" la lettre, "m" le mot, "g" la ligne), k (la force, %), g (le tirage au hasard), et selon la famille dur (s), ecart ou pas (ms d'un morceau au
     suivant), ord (l'ordre des départs), del (s), ease (COURBES, animations.js), fois, seuil (%), sac (images par seconde, 0 : fluide), repos (%), ray (%),
     survol, c, c1 à c4 (les couleurs).
   lettresCompile en fait ce que lit le moteur, toutes les valeurs dites. Posé sur « Tous les pareils » (pareils.js), l'effet vaut pour chacun d'eux. */
"use strict";
// l'effet → [son nom, ses valeurs de départ]. m, g : ce que ces valeurs deviennent mot par mot, ligne par ligne
const LETTRES_E = {
  fondu: ["Paraît, l'une après l'autre", {}], monte: ["Monte de sous la ligne", {}], descend: ["Descend de derrière la ligne", {}], flou: ["Sort du flou", {}], vague: ["Arrive en vague", { ease: "elastique" }],
  resserre: ["Se resserre", { dur: 1.2, ecart: 0 }], glisse: ["Glisse et freine", {}], loin: ["Vient de loin", {}], pres: ["Vient de tout près", {}], grossit: ["Grossit", { dur: 0.6, ease: "elastique" }],
  ecrit: ["S'écrit à la machine", { dur: 0.05, ecart: 90, ease: "lineaire", m: { ecart: 260 }, g: { ecart: 700 } }], plume: ["S'écrit à la plume", { dur: 0.16, ecart: 130, ease: "lineaire", m: { dur: 0.5, ecart: 430 }, g: { dur: 1.6, ecart: 1450 } }],
  tampon: ["Coups de tampon", { dur: 0.45, ecart: 70, ease: "lineaire", m: { ecart: 190 }, g: { ecart: 320 } }], dechiffre: ["Se déchiffre", {}], rouleaux: ["Machine à sous", { dur: 1.5, ecart: 80 }], neon: ["Néon qui s'allume", { dur: 1.4, ecart: 60, ease: "lineaire", ord: "hasard" }], bloc: ["Bande de couleur", { dur: 1.1, ecart: 140, ease: "lineaire", par: "g" }],
  deplie: ["Se déplie", { dur: 0.9, ease: "elastique" }], accordeon: ["Plié en accordéon", { dur: 0.9 }], eventail: ["S'ouvre en éventail", {}], volte: ["Volte-face", {}],
  tombe: ["Tombe et rebondit", { dur: 1.1, ease: "rebond" }], lancees: ["Lancée en l'air", { dur: 1.1, ease: "lineaire" }], pirouette: ["Pirouette", { dur: 1, ecart: 70, ease: "lineaire" }], pendule: ["Suspendue, se balance", { dur: 1.8, ease: "lineaire" }], domino: ["Se relève", { dur: 0.9, ecart: 60, ease: "rebond" }],
  tourbillon: ["Tourbillon", { dur: 1.2, ease: "lineaire" }], rassemble: ["Se rassemble", { dur: 1.2, ecart: 15, ord: "hasard" }], tourne: ["Arrive en tournant", {}],
  ressort: ["Se détend comme un ressort", { dur: 1.2, ecart: 10, ease: "elastique" }], pousse: ["Pousse du sol", { dur: 0.7, ease: "elastique" }], gelee: ["Gelée", { dur: 0.9, ease: "lineaire" }], zigzag: ["En zigzag", {}],
};
const LETTRES_B = {
  tremble: ["Tremble", { dur: 0.9 }], frisson: ["Frissonne", { dur: 1.2 }], bancal: ["Bancal", { dur: 4 }], bourre: ["Titube", { dur: 4.5 }], encre: ["Encre qui s'épaissit", {}],
  vague: ["Vague", { dur: 2.2 }], tangue: ["Tangue", { dur: 3 }], fil: ["Sur un fil", { dur: 3.2 }], flotte: ["Flotte", { dur: 7 }], respire: ["Respire", { dur: 3.6 }], etire: ["S'étire", {}], accordeon: ["Accordéon", {}],
  sautille: ["Sautille", { dur: 2.6 }], balle: ["Rebondit comme une balle", { dur: 0.9 }], jongle: ["Jongle", { dur: 4 }], manege: ["Manège", {}], pendule: ["Pendules", {}], domino: ["Dominos", { dur: 5 }], volte: ["Tourne sur soi", { dur: 5 }],
  couleurs: ["Couleurs qui passent", { dur: 5 }], reflet: ["Reflet", { dur: 3 }], neon: ["Néon fatigué", { dur: 4 }], efface: ["S'efface et revient", { dur: 6 }], glitch: ["Glitch", { dur: 2.6 }],
};
const LETTRES_S = { fuit: ["Fuit la souris", {}], attire: ["Attirée par la souris", {}], loupe: ["Loupe", {}], etire: ["S'étire", {}], penche: ["S'écarte comme l'herbe", {}], souleve: ["Se soulève", {}], allume: ["S'allume", {}], tremble: ["Prend peur", {}], brouille: ["Se brouille", {}], saute: ["Saute", {}], pirouette: ["Pirouette", {}], volte: ["Se retourne", {}], disperse: ["S'éparpille", {}], ondule: ["Ondule", {}] };
const LETTRES_D = { bourre: ["Titube", {}], penche: ["Penche avec la vitesse", {}], etire: ["S'étire avec la vitesse", {}], ondule: ["Ondule", {}], ecarte: ["S'écarte", {}], roule: ["Roule", {}], allume: ["S'allume en avançant", {}], leve: ["Se lève", {}], assemble: ["S'assemble", {}], disperse: ["S'éparpille en partant", {}] };
const EFFETS_TX = { e: LETTRES_E, b: LETTRES_B, s: LETTRES_S, d: LETTRES_D };
const GROUPES_LETTRES = {              // l'ordre et les titres des listes du volet
  e: [["Douces", "fondu monte descend flou vague resserre glisse loin pres grossit"], ["Écriture", "ecrit plume tampon dechiffre rouleaux neon bloc"], ["Pliage", "deplie accordeon eventail volte"], ["Cirque", "tombe lancees pirouette pendule domino tourbillon rassemble tourne"], ["Ressort", "ressort pousse gelee zigzag"]],
  b: [["À la main", "tremble frisson bancal bourre encre"], ["Ondes", "vague tangue fil flotte respire etire accordeon"], ["Cirque", "sautille balle jongle manege pendule domino volte"], ["Lumière et couleur", "couleurs reflet neon efface glitch"]],
};
const PARTS_LETTRES = { e: "À l'arrivée, quand le texte paraît à l'écran", b: "Sans fin", s: "Sous la souris", d: "Quand la page défile" };
const ROSE_LT = "var(--mep-c5,#ed11ff)", ACCENT_LT = "var(--mep-c3,#9781ff)";
const aPartLettres = (l, q) => !!(l && l[q] && EFFETS_TX[q][l[q].t]);
const aLettres = an => !!(an && an.l && ["e", "b", "s", "d"].some(q => aPartLettres(an.l, q)));
function valLettres(q, x) {            // les valeurs d'un effet, celles de départ comprises
  const M = EFFETS_TX[q][x.t][1], dit = Object.fromEntries(Object.entries(x).filter(y => y[1] != null && y[1] !== "")), par = dit.par || (dit.par === undefined && M.par) || "";
  const base = q === "e" ? { dur: 0.8, ecart: par === "g" ? 180 : par === "m" ? 110 : 45, ease: "doux" } : q === "b" ? { dur: 2.4 } : {}, v = Object.assign(base, M, M[par], dit);
  v.par = par === "l" ? "" : par; delete v.m; if (typeof v.g === "object") delete v.g;
  return v;
}
/* Ce que lit le moteur (anime-texte.js) : { e, b, s, d }, ou rien. Ce qui vaut la valeur ordinaire du moteur n'est pas écrit. */
function lettresCompile(l) {
  const r = {};
  ["e", "b", "s", "d"].forEach(q => {
    if (!aPartLettres(l, q)) return;
    const v = valLettres(q, l[q]), o = r[q] = { t: v.t }, met = (k, x) => { if (x != null && x !== "" && x !== 0 && x !== false) o[k] = x; };
    met("par", v.par); if (v.k != null && v.k !== 100) o.k = v.k; met("g", v.g);
    const cs = [v.c1, v.c2, v.c3, v.c4].filter(Boolean);
    if (q === "e") {
      o.dur = v.dur; o.ecart = v.ecart; o.ease = (COURBES[v.ease] || COURBES.doux)[1]; if (l.e.ecart != null && l.e.ecart !== "") o.fixe = 1;
      met("ord", v.ord === "debut" ? "" : v.ord); met("del", v.del); met("fois", v.fois); if (v.seuil != null && v.seuil !== 20) o.seuil = v.seuil; met("sac", v.sac); met("c", v.c);
    } else if (q === "b") { o.dur = v.dur; if (v.pas != null) o.pas = v.pas; met("repos", v.repos); met("sac", v.sac); if (v.survol) o.survol = 1; met("c", v.c); if (cs.length) o.cs = cs; }
    else if (q === "s") { if (v.ray != null && v.ray !== 100) o.ray = v.ray; met("c", v.c); }
  });
  return Object.keys(r).length ? r : null;
}
// tant qu'un texte attend son arrivée, ses lettres sont là sans se voir (ce qui l'entoure, lui, se voit) ; en dehors de l'écran (papier) et sans script, il est là
const cssLettres = s => `@media screen{html.mep-let ${s}:not(.mepl-pret){-webkit-text-fill-color:transparent!important;-webkit-text-stroke-color:transparent!important;text-shadow:none!important}}`;

/* ---------- le volet de droite ---------- */
const lettresVa = (e, a, G) => /^(texte|bouton|lien)$/.test(G) && !!e && !!e.textContent.trim();      // sur quoi un texte animé a un sens
function choixLettres(q) {
  const t = k => `<option value="${k}">${esc(EFFETS_TX[q][k][0])}</option>`, g = GROUPES_LETTRES[q];
  return rang("Effet", `<select data-k="c.an.l.${q}.t" data-re="1"><option value="">Aucun</option>${g ? g.map(x => `<optgroup label="${esc(x[0])}">${x[1].split(" ").map(t).join("")}</optgroup>`).join("") : Object.keys(EFFETS_TX[q]).map(t).join("")}</select>`);
}
function groupeLettres(it, e) {
  const l = ((it.c || {}).an || {}).l || {}, la = q => aPartLettres(l, q) ? valLettres(q, l[q]) : null, E = la("e"), B = la("b"), S = la("s"), D = la("d"), k = (q, x) => `c.an.l.${q}.${x}`, mots = { "": "une lettre", m: "un mot", g: "une ligne" };
  const courbes = Object.keys(COURBES).map(x => [x, COURBES[x][0]]), pareille = !Pareils.la() && e && !aLettres((it.c || {}).an) && Object.keys(P.el).some(s => { try { return Pareils.est(s) && aLettres(((P.el[s] || {}).c || {}).an) && e.matches(s); } catch (x) { return false; } });
  const par = (q, v) => choix("Bouge par", k(q, "par"), EFFETS_TX[q][v.t][1].par === "g" ? [["", "Ligne"], ["m", "Mot"], ["l", "Lettre"]] : [["", "Lettre"], ["m", "Mot"], ["g", "Ligne"]], true);
  const force = q => num("Force", k(q, "k"), { min: 0, max: 300, pas: 5, u: "%", ph: 100 }), sac = q => num("Image par image", k(q, "sac"), { min: 0, max: 24, pas: 1, u: "/s", ph: 0, aide: "0 : fluide. 4 à 12 images par seconde : saccadé, comme un dessin animé fait à la main" });
  const oui = E || B || S || D;
  let h = `<p class="petit">Les lettres bougent une à une. Rien ne bouge pendant qu'on écrit ou qu'on règle : chaque changement se joue une fois ici, et le mode « Naviguer » montre tout comme sur le site.</p>`;
  if (pareille) h += `<p class="petit">Ce texte suit déjà l'effet donné à « tous les pareils ». Un effet choisi ici le remplace.</p>`;
  if (oui) h += `<div class="outils">${bouton("ltVoir", "▶ Voir")}${bouton("ltHasard", "Autre tirage", ' title="Un autre tirage au hasard : les lettres penchent, partent ou tremblent autrement"')}${bouton("ltRetire", "Retirer")}</div>`;
  h += sous(PARTS_LETTRES.e) + choixLettres("e");
  if (E) h += par("e", E) + choix("Dans l'ordre", k("e", "ord"), [["", LETTRES_E[E.t][1].ord ? "Celui de l'effet" : "Du début à la fin"]].concat(LETTRES_E[E.t][1].ord ? [["debut", "Du début à la fin"]] : [], [["fin", "De la fin au début"], ["centre", "Du milieu vers les bords"], ["bords", "Des bords vers le milieu"], ["hasard", "Au hasard"]]))
    + num("Durée", k("e", "dur"), { min: 0.05, max: 5, pas: 0.05, u: "s", ph: E.dur, aide: `Le temps que met ${mots[E.par]} à arriver` }) + num("De l'une à l'autre", k("e", "ecart"), { min: 0, max: 600, pas: 5, u: "ms", ph: E.ecart, aide: "Le temps entre deux départs. Laissé vide, il se raccourcit pour un long texte" }) + num("Retard", k("e", "del"), { min: 0, max: 10, pas: 0.1, u: "s", ph: 0 })
    + force("e") + choix("Allure", k("e", "ease"), [["", "Celle de l'effet"]].concat(courbes)) + sac("e") + (E.t === "bloc" ? couleur("Couleur de la bande", k("e", "c")) : "")
    + choix("Rejouer", k("e", "fois"), [["", "Une seule fois"], ["toujours", "À chaque passage à l'écran"], ["survol", "Au passage de la souris"]]) + num("Se lance à", k("e", "seuil"), { min: 0, max: 100, pas: 5, u: "%", ph: 20, aide: "La part du texte qui doit se voir pour que l'effet commence" });
  h += sous(PARTS_LETTRES.b) + choixLettres("b");
  if (B) { const M = MepTextes.sansfin[B.t], dec = M.seq ? Math.round(M.seq * 1000) : M.h ? "" : Math.round((M.ph || 0) * B.dur * 1000);
    h += par("b", B) + num(M.seq || M.h ? "Durée d'un tour" : "Durée d'une vague", k("b", "dur"), { min: 0.2, max: 30, pas: 0.1, u: "s", ph: B.dur }) + num("De l'une à l'autre", k("b", "pas"), { min: 0, max: 1000, pas: 10, u: "ms", ph: dec === "" ? "hasard" : dec, aide: "Le retard de chaque lettre sur celle d'avant. 0 : toutes ensemble" }) + force("b")
      + num("Repos entre deux", k("b", "repos"), { min: 0, max: 90, pas: 5, u: "%", ph: 0, aide: "La part du tour pendant laquelle rien ne bouge" }) + sac("b")
      + (B.t === "couleurs" ? ["c1", "c2", "c3", "c4"].map((c, i) => couleur("Couleur " + (i + 1), k("b", c))).join("") : B.t === "reflet" ? couleur("Couleur du reflet", k("b", "c")) : B.t === "glitch" ? couleur("Couleur à droite", k("b", "c1")) + couleur("Couleur à gauche", k("b", "c2")) : "")
      + coche(k("b", "survol"), "Seulement quand la souris passe dessus"); }
  h += sous(PARTS_LETTRES.s) + choixLettres("s");
  if (S) h += (MepTextes.souris[S.t].js ? "" : par("s", S)) + force("s") + (MepTextes.souris[S.t].tout || MepTextes.souris[S.t].coup || MepTextes.souris[S.t].js ? "" : num("Portée", k("s", "ray"), { min: 30, max: 500, pas: 10, u: "%", ph: 100, aide: "Jusqu'où les lettres sentent la souris" })) + (S.t === "allume" ? couleur("Couleur", k("s", "c")) : "") + `<p class="petit">Au doigt, sur un téléphone, l'effet suit le doigt posé sur le texte.</p>`;
  h += sous(PARTS_LETTRES.d) + choixLettres("d");
  if (D) h += par("d", D) + force("d");
  return h;
}
function cadresLettres() {             // les textes que le volet règle en ce moment (tous les pareils qu'on voit, quand c'est eux qu'on règle)
  return (Pareils.la() ? Pareils.tous(sel).slice(0, 24).map(e => [e, sel]) : (sels.length ? sels : [sel]).map(s => [s && trouve(s), s])).filter(x => x[0]);
}
function voirLettres(seule) {          // joue les effets une fois dans la page, sans quitter « Éditer » ; seule : une famille à la fois (celle qu'on vient de régler)
  if (!doc || enTexte) return;
  cadresLettres().forEach(([e, s]) => {
    const v = lettresCompile((((P.el[s] || {}).c || {}).an || {}).l); if (!v) return;
    MepTextes.essai(e, seule && v[seule] ? { [seule]: v[seule] } : v);
  });
}
const FAITS_LETTRES = {
  ltVoir: () => voirLettres(),
  ltHasard: () => { sels.forEach(s => { const l = (((P.el[s] || {}).c || {}).an || {}).l; if (l) ["e", "b", "s", "d"].forEach(q => { if (aPartLettres(l, q)) l[q].g = Math.floor(Math.random() * 9999) + 1; }); }); rendu(); valide(); voirLettres(); },
  ltRetire: () => { sels.forEach(s => { const c = (P.el[s] || {}).c; if (c && c.an) { delete c.an.l; if (!plein(c.an)) delete c.an; } }); rendu(); valide(); peint(); },
};
panneau.addEventListener("change", ev => {      // un réglage changé se voit tout de suite (après que le volet l'a écrit)
  const k = ev.target && ev.target.dataset && (ev.target.dataset.k || ev.target.dataset.alpha), m = /^c\.an\.l\.([ebsd])\./.exec(k || ""); if (m) setTimeout(() => voirLettres(m[1]), 40);
});
panneau.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("button[data-k],i[data-k]"), m = b && /^c\.an\.l\.([ebsd])\./.exec(b.dataset.k); if (m) setTimeout(() => voirLettres(m[1]), 40);
});

/* ---------- le catalogue ---------- */
const RECETTES_LETTRES = [             // [id, nom, mot écrit sur la case et sur le texte ajouté, réglages, allure du texte ajouté, mots pour le trouver]
  ["tremble-crayon", "Tremblé au crayon", "Trait tremblé", { b: { t: "tremble" } }, null, "dessin main crayon croquis"],
  ["ivre", "Ivre au défilement", "Un peu ivre", { e: { t: "tombe", ord: "hasard" }, d: { t: "bourre" } }, null, "bourré titube scroll"],
  ["bancal", "Bancal", "Tout penche", { b: { t: "bancal" }, d: { t: "bourre", k: 60 } }, null, "penché de travers"],
  ["funambule", "Funambule", "Sur le fil", { e: { t: "monte" }, b: { t: "fil" } }, null, "fil équilibre cirque"],
  ["jongleur", "Jongleur", "Jongler", { e: { t: "lancees" }, b: { t: "jongle" }, s: { t: "saute" } }, null, "balles cirque"],
  ["trapeze", "Trapèze", "Trapèze", { e: { t: "pendule" }, b: { t: "pendule", k: 60 } }, null, "balance cirque suspendu"],
  ["pliage", "Origami", "Origami", { e: { t: "accordeon" }, s: { t: "volte" } }, null, "pli papier pliage"],
  ["magicien", "Magicien", "Abracadabra", { e: { t: "rassemble" }, s: { t: "disperse" } }, null, "magie éparpille"],
  ["mentaliste", "Mentaliste", "Devinez", { e: { t: "dechiffre" }, s: { t: "brouille" } }, null, "code déchiffre mystère"],
  ["pirouettes", "Pirouettes", "Pirouette", { e: { t: "pirouette" }, s: { t: "pirouette" } }, null, "saut acrobate cirque"],
  ["machine", "Machine à écrire", "Il était une fois", { e: { t: "ecrit" } }, { font: "'Courier New',monospace", gras: "400" }, "écrit frappe"],
  ["muet", "Cinéma muet", "Fin du film", { e: { t: "flou", par: "m", dur: 1.4, sac: 8 }, b: { t: "frisson", k: 60, sac: 8 } }, null, "film vieux saccadé"],
  ["neon", "Enseigne au néon", "Ce soir", { e: { t: "neon" }, b: { t: "neon", k: 80 } }, { ombt: { x: 0, y: 0, f: 22, c: ROSE_LT } }, "lumière enseigne cabaret"],
  ["fantome", "Fantôme", "Qui est là", { e: { t: "flou", dur: 1.6 }, b: { t: "efface" } }, null, "disparaît flou"],
  ["herbe", "Hautes herbes", "Dans l'herbe", { b: { t: "tangue", k: 50 }, s: { t: "penche" } }, null, "vent nature souris"],
  ["vent", "Coup de vent", "Grand vent", { b: { t: "vague", k: 60 }, d: { t: "penche" } }, null, "souffle scroll"],
  ["timide", "Timide", "Laissez-moi", { e: { t: "fondu" }, s: { t: "fuit" } }, null, "fuit souris"],
  ["aimant", "Aimantée", "Approchez", { s: { t: "attire" } }, null, "souris attire"],
  ["peur", "Prend peur", "Chut", { s: { t: "tremble" } }, null, "souris tremble"],
  ["reveil", "Réveil", "Debout", { e: { t: "domino" }, s: { t: "souleve" } }, null, "lève dominos"],
  ["gelee", "Gelée", "Gelée", { e: { t: "gelee" }, s: { t: "etire" } }, null, "élastique mou"],
  ["modeler", "Pâte à modeler", "Pâte molle", { e: { t: "gelee", sac: 10 }, b: { t: "bancal", sac: 6 } }, null, "image par image stop motion"],
  ["manege", "Manège", "En piste", { e: { t: "tourne" }, b: { t: "manege" } }, null, "tourne ronde cirque"],
  ["bulles", "Bulles de savon", "Légère", { e: { t: "grossit", ord: "hasard" }, b: { t: "flotte" } }, null, "flotte douceur"],
  ["arcenciel", "Arc-en-ciel", "Couleurs", { b: { t: "couleurs", c1: "#9781ff", c2: "#ed11ff", c3: "#ffd84a", c4: "#00e5ff" } }, null, "couleurs psychédélique"],
  ["soufflet", "Soufflet", "Accordéon", { e: { t: "ressort" }, b: { t: "accordeon" } }, null, "respire musique"],
  ["parasite", "Parasité", "Signal perdu", { e: { t: "dechiffre" }, b: { t: "glitch" } }, null, "glitch numérique télé"],
  ["jackpot", "Machine à sous", "Jackpot", { e: { t: "rouleaux" }, s: { t: "volte" } }, null, "casino hasard rouleau"],
  ["tampons", "Coups de tampon", "Complet", { e: { t: "tampon" } }, null, "encre cachet"],
  ["bandeau", "Bande de couleur", "Première mondiale", { e: { t: "bloc" } }, null, "bloc rideau ligne"],
  ["generique", "Générique", "Mise en scène", { e: { t: "monte", par: "m" } }, null, "cinéma mots"],
  ["lecture", "Lecture éclairée", "Chaque mot s'allume quand on descend dans la page, l'un après l'autre.", { d: { t: "allume", par: "m" } }, null, "scroll paragraphe mots lumière"],
  ["puzzle", "Puzzle", "Remettre en ordre", { d: { t: "assemble" } }, null, "scroll assemble"],
  ["confettis", "Confettis", "Bravo", { e: { t: "lancees", ord: "hasard" }, d: { t: "disperse" } }, null, "fête éparpille scroll"],
];
const ciblesLettres = () => (sels.length ? sels : [sel]).filter(s => { const e = s && !Pareils.est(s) && trouve(s), a = ajoutDe(s); return e && lettresVa(e, a, genre(e, a)); });
function poseLettres(l) {              // sur le texte choisi : ce qu'il avait d'une autre famille reste (une arrivée se marie avec un effet de souris)
  ciblesLettres().forEach(s => {
    const it = itemDe(s, true); if (!it) return;
    if (!l) { if (it.c.an) { delete it.c.an.l; if (!plein(it.c.an)) delete it.c.an; } return; }
    const a = it.c.an = it.c.an || {}, x = a.l = a.l || {}; ["e", "b", "s", "d"].forEach(q => { if (l[q]) x[q] = copie(l[q]); });
  });
  if (l) setTimeout(() => voirLettres(), 40);      // on le voit tout de suite, aussi pendant l'aperçu
}
function modeleLettres(nom, mot, l, c) {      // un texte est choisi : l'effet se pose sur lui ; sinon, un texte animé de plus arrive dans la page
  if (ciblesLettres().length || !l) return { sorte: "geste", fais: () => { if (!ciblesLettres().length) dit("Choisir d'abord un texte sur la page : l'effet se retire de lui.", 6000); else poseLettres(l); } };
  setTimeout(() => voirLettres(), 90);
  const long = mot.length > 30;
  return { sorte: "objet", type: "texte", data: { html: esc(mot) }, w: long ? 620 : 760, h: long ? 150 : 110, nom, g: long ? null : { fs: 76, lh: 1.15 }, c: styleSec(long ? "t3" : "t1", Object.assign({ an: { l: copie(l) } }, c ? copie(c) : {})) };
}
const MiniLettres = (() => {           // les petits textes des cases : ils jouent quand la souris passe sur leur case
  const L = {}; let joue = null;
  const html = (id, mot, l) => {       // le mot tient dans sa case : sur deux lignes s'il a plusieurs mots, plus petit s'il est long
    L[id] = l; const n = mot.length, large = Math.max(...mot.split(" ").map(x => x.length)), t = n > 30 ? 7.5 : Math.min(n > 9 && large < n ? 14.5 : 19, 112 / (n > 9 ? large : n));
    return `<span class="lt-mini" data-lt="${id}"><b style="font-size:${+t.toFixed(1)}px">${esc(mot)}</b></span>`;
  };
  const arrete = () => { if (joue) { const j = joue; joue = null; clearInterval(j.h); j.R.forEach(r => r && r.arrete()); } };
  const lance = m => {
    const b = m.querySelector("b"), l = L[m.dataset.lt]; if (!b || !l || (joue && joue.m === m)) return; arrete();
    const v = lettresCompile(l), va = () => { j.R = [MepTextes.essai(b, v, { fini: () => { if (joue === j) j.h = setTimeout(va, 500); } })]; }, j = joue = { m, R: [], h: 0 }; va();
  };
  const branche = d => {               // d : le document où sont les cases (le gestionnaire de modèles peut avoir sa fenêtre)
    d.addEventListener("pointerover", ev => { const c = ev.target.closest && ev.target.closest("[data-n],[data-k],.mm-case"), m = c && c.querySelector(".lt-mini"); if (m) lance(m); else if (joue && joue.m.ownerDocument === d) arrete(); });
    d.addEventListener("pointerleave", arrete);
  };
  branche(document);
  return { html, arrete };
})();
(() => {
  const st = document.createElement("style"); st.id = "css-anime-textes";
  st.textContent = ".lt-mini{display:flex;align-items:center;justify-content:center;width:82px;height:38px;overflow:hidden}.lt-mini>b{font:700 19px/1.1 'Bodoni Moda',Georgia,serif;color:var(--txt,#fff);width:68px;text-align:center}";
  document.head.appendChild(st);
  if (typeof Polices !== "undefined") voletAjouter.addEventListener("pointerover", () => Polices.charge().then(() => Polices.dans(document, "Bodoni Moda")).catch(() => {}), { once: true });      // la police des cases, quand la souris entre dans « Ajouter »
  const mod = (id, nom, mot, l, c, mots) => ({ id, nom, mots: "texte anime lettre animation " + (mots || ""), mini: l ? MiniLettres.html(id, mot, l) : `<span class="lt-mini"><b style="opacity:.4">Abc</b></span>`, fait: () => modeleLettres(nom, mot, l, c) });
  ajouteModeles("Textes animés", RECETTES_LETTRES.map(x => mod("lt-" + x[0], x[1], x[2], x[3], x[4], x[5])).concat([mod("lt-aucun", "Sans effet de lettres", "", null, null, "retirer enlever")]));
  const MOTS = { e: ["Arrive", "Bonsoir", "Salut", "Entrée", "Magie", "Voilà"], b: ["Encore", "Toujours", "Danse", "Cirque", "Ronde"], s: ["Touche", "Viens", "Souris", "Coucou"], d: ["Descends", "Suite", "Plus bas"] };
  const un = (q, plus) => Object.keys(EFFETS_TX[q]).map((t, i) => mod(`lt-${q}-${t}`, EFFETS_TX[q][t][0], MOTS[q][i % MOTS[q].length], { [q]: { t } }, null, plus));
  const ordre = q => { const o = GROUPES_LETTRES[q].map(x => x[1]).join(" ").split(" "); return (a, b) => o.indexOf(a.id.split("-")[2]) - o.indexOf(b.id.split("-")[2]); };
  ajouteModeles("Textes : à l'arrivée", un("e", "arrivee apparition entree").sort(ordre("e")));
  ajouteModeles("Textes : sans fin", un("b", "boucle sans fin").sort(ordre("b")));
  ajouteModeles("Textes : souris et défilement", un("s", "souris survol").concat(un("d", "defilement scroll")));
})();
