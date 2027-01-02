/* Origami Atelier : le geste d'un bouton, d'un lien ou d'une image quand la souris arrive (c.gs) : un reflet passe, un contour se dessine, une onde part, un autre
   texte vient… Un seul calque, en CSS, sans script. Le choix est dans le volet (Gestes, plus bas).
     gs { t : le geste (GESTES_SURVOL), c : sa couleur, e : son épaisseur (px), o : son écart avec le bord (px), d : sa durée (ms), s : d'où il part, r : toutes les
          r secondes, même sans la souris, x : l'autre texte, v : à rebours ou non } */
"use strict";
const COINS_GS = (e, l) => ["0 0", "100% 0", "0 100%", "100% 100%"].flatMap(p => [`linear-gradient(var(--gs-c),var(--gs-c)) ${p}/${l}px ${e}px no-repeat`, `linear-gradient(var(--gs-c),var(--gs-c)) ${p}/${e}px ${l}px no-repeat`]).join(",");
const CSS_GESTES = `@property --mep-gs{syntax:"<percentage>";inherits:false;initial-value:0%}@keyframes mep-gs-reflet{0%{background-position:118% 0}60%,100%{background-position:-8% 0}}@keyframes mep-gs-onde{0%{inset:0;opacity:.9}70%,100%{inset:calc(-1*var(--gs-o));opacity:0}}`;
/* Chaque geste : [nom, réglages qu'il a { clé : [départ, min, max] }, couleur de départ, f(x) → { a : au repos, s : quand la souris est là, b : sans cesse, t : ce que devient le texte }] */
const GESTES_SURVOL = {
  reflet: ["Un reflet passe", { d: [700, 200, 3000] }, "#ffffff8c", x => ({ a: `background:linear-gradient(105deg,transparent 42%,var(--gs-c) 50%,transparent 58%) 118% 0/250% 100% no-repeat`, s: `background-position:-8% 0;transition:background-position ${x.d}ms ease`, b: `animation:mep-gs-reflet ${x.T}s ease infinite` })],
  reflets: ["Deux reflets", { d: [900, 200, 3000] }, "#ffffff8c", x => ({ a: `background:linear-gradient(105deg,transparent 40%,var(--gs-c) 41%,var(--gs-c) 45%,transparent 46%,transparent 50%,var(--gs-c) 51%,var(--gs-c) 52.5%,transparent 53.5%) 118% 0/250% 100% no-repeat`, s: `background-position:-8% 0;transition:background-position ${x.d}ms ease`, b: `animation:mep-gs-reflet ${x.T}s ease infinite` })],
  trace: ["Un contour se dessine", { d: [600, 150, 3000], e: [2, 1, 12], o: [4, -12, 30] }, "currentColor", x => ({ a: `inset:${-(x.o + x.e)}px;padding:${x.e}px;--mep-gs:0%;background:conic-gradient(from -90deg,var(--gs-c) var(--mep-gs),transparent 0);-webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0);transition:--mep-gs ${x.d}ms ease`, s: "--mep-gs:100%" })],
  coins: ["Des coins s'écartent", { d: [250, 80, 1500], e: [2, 1, 10], o: [8, 0, 40] }, "currentColor", x => ({ a: `border-radius:0;background:${COINS_GS(x.e, 12 + x.e * 2)};opacity:0;transition:inset ${x.d}ms ease,opacity ${x.d}ms ease`, s: `opacity:1;inset:-${x.o}px` })],
  onde: ["Une onde part", { d: [700, 200, 3000], e: [2, 1, 12], o: [16, 4, 60] }, "currentColor", x => ({ a: `border:${x.e}px solid var(--gs-c);opacity:0;--gs-o:${x.o}px`, s: `animation:mep-gs-onde ${n3(x.d / 700)}s ease-out`, b: `animation:mep-gs-onde ${x.T}s ease-out infinite` })],
  trait: ["Un trait se tire dessous", { d: [350, 80, 2000], e: [3, 1, 20], o: [4, -30, 30] }, "currentColor", x => ({ a: `inset:auto 0 ${-(x.o + x.e)}px;height:${x.e}px;border-radius:0;background:var(--gs-c);transform:scaleX(0);transform-origin:${x.s === "m" ? "center" : x.s === "d" ? "left" : "right"};transition:transform ${x.d}ms ease`, s: `transform:scaleX(1);transform-origin:${x.s === "m" ? "center" : x.s === "d" ? "right" : "left"}` })],
  traits: ["Un trait dessus, un dessous", { d: [350, 80, 2000], e: [2, 1, 20], o: [4, -30, 30] }, "currentColor", x => ({ a: `inset:${-(x.o + x.e)}px 0;border-radius:0;background:linear-gradient(var(--gs-c),var(--gs-c)) 0 0/0% ${x.e}px no-repeat,linear-gradient(var(--gs-c),var(--gs-c)) 100% 100%/0% ${x.e}px no-repeat;transition:background-size ${x.d}ms ease`, s: `background-size:100% ${x.e}px,100% ${x.e}px` })],
  feutre: ["Un coup de surligneur", { d: [350, 80, 2000], e: [45, 8, 120] }, "#9781ff99", x => ({ der: 1, a: `inset:auto -4% 8%;height:${x.e}%;border-radius:0;background:var(--gs-c);transform:rotate(-1.2deg) scaleX(0);transform-origin:left;transition:transform ${x.d}ms ease`, s: "transform:rotate(-1.2deg) scaleX(1)" })],
  plaque: ["Une plaque penchée", { d: [300, 80, 2000], o: [6, 0, 40] }, "#9781ff", x => ({ der: 1, a: `border-radius:0;background:var(--gs-c);transform:rotate(0);opacity:0;transition:transform ${x.d}ms ease,opacity ${Math.round(x.d / 2)}ms ease,inset ${x.d}ms ease`, s: `opacity:1;transform:rotate(-3deg);inset:-${x.o}px` })],
  voile: ["Un voile monte", { d: [350, 80, 2000] }, "#00000059", x => ({ a: `background:var(--gs-c);-webkit-clip-path:inset(100% 0 0 0);clip-path:inset(100% 0 0 0);transition:clip-path ${x.d}ms ease,-webkit-clip-path ${x.d}ms ease`, s: "-webkit-clip-path:inset(0);clip-path:inset(0)" })],
  mots: ["Un autre texte vient", { d: [250, 80, 2000] }, "", x => ({ k: String(x.x || "").replace(/\s+/g, " ").replace(/["\\]/g, "\\$&"), a: `display:flex;align-items:center;justify-content:center;text-align:center;white-space:nowrap;${x.c ? `color:${x.c};-webkit-text-fill-color:${x.c};` : ""}opacity:0;transform:translateY(${x.s === "d" ? "-" : ""}.8em);transition:transform ${x.d}ms ease,opacity ${x.d}ms ease`, s: "opacity:1;transform:none", t: `color:transparent${I}-webkit-text-fill-color:transparent${I}transition:color ${Math.round(x.d / 2)}ms ease${I}` })],
};
const aGesteSv = c => !!(c && c.gs && GESTES_SURVOL[c.gs.t] && (c.gs.t !== "mots" || String(c.gs.x || "").trim()));
function valeursGeste(g) { const G = GESTES_SURVOL[g.t], x = { x: g.x, s: g.s, c: g.c }; for (const k in G[1]) { const [d, a, b] = G[1][k]; x[k] = Math.max(a, Math.min(b, g[k] == null || g[k] === "" ? d : +g[k])); } x.T = Math.max(1, +g.r || 0) + (x.d || 0) / 1000; return x; }
/* Les règles d'un geste. S : l'objet ; H : l'objet quand la souris est dessus ; q : son calque ; corps : ce qui porte son texte, sous S et sous H */
function reglesGeste(S, H, q, g, corps) {
  const G = GESTES_SURVOL[g.t], x = valeursGeste(g), R = G[3](x), fort = d => d.replace(/([^;{}]+:[^;]+)(;|$)/g, (m, a) => (/!important/.test(a) || /^--/.test(a) ? a : a + "!important") + ";");
  let r = `${S}${q}{content:"${R.k || ""}"!important;${fort(`position:absolute;inset:0;display:block;margin:0;padding:0;border:0;width:auto;height:auto;box-sizing:border-box;border-radius:inherit;background:none;box-shadow:none;opacity:1;pointer-events:none;z-index:${R.der ? -1 : 2}`)}--mep-q:1;--gs-c:${g.c || G[2] || "currentColor"};${fort(R.a)}}`;
  r += `${H}${q}{${fort(R.s)}}`; if (R.der) r += `${S}{isolation:isolate${I}}`; if (R.t) r += `${H}${corps || ""}{${R.t}}`;
  if (+g.r > 0 && R.b) r += `${HORS_EDITION}${S}${q}{${fort(R.b)}}`;
  return r;
}
function calqueGeste(s, c, it, pris) {  // → { q, bit } : le calque libre qu'il prend ; rien s'il n'y en a pas
  if (!aGesteSv(c)) return null; const ajout = estAjout(s); if (!ajout && aSymbole(c)) pris |= /^(d|b)$/.test(c.ic.ou) ? 1 : 2; const l = (ajout ? 3 : (it.pa || 0) & 3) & ~pris;
  return l & 1 ? { q: "::after", bit: 1 } : l & 2 ? { q: "::before", bit: 2 } : null;
}
function cssGeste(s, c, it, C, type) {
  const S = estAjout(s) ? s : `:is(${s})`, r = reglesGeste(S, `${HORS_EDITION}${S}:is(:hover,:focus-visible,:has(:focus-visible))`, C.q, c.gs, type === "bouton" ? ">a" : "");
  return (!estAjout(s) && it.pa & 4 ? `${S}{position:relative${I}}` : "") + (c.gs.r > 0 || c.gs.t === "onde" ? CALME(r) : r);
}

const Gestes = (() => {
  const petit = t => `<p class="petit">${t}</p>`;
  let feuille = "";
  function css() { if (!feuille) feuille = CSS_GESTES + Object.keys(GESTES_SURVOL).map(k => { const b = `.gs-choix button[data-v="${k}"]`; return reglesGeste(`${b} i`, `${b}:is(:hover,:focus-visible) i`, "::after", { t: k, x: "Oui !" }).replace(/html:not\(\.mep-edit\) /g, ""); }).join(""); return feuille; }
  const COURT = { reflet: "Reflet", reflets: "2 reflets", trace: "Contour", coins: "Coins", onde: "Onde", trait: "Trait", traits: "2 traits", feutre: "Feutre", plaque: "Plaque", voile: "Voile", mots: "Mots" };
  const D_ = { trait: [["", "De la gauche"], ["d", "De la droite"], ["m", "Du milieu"]], mots: [["", "D'en bas"], ["d", "D'en haut"]] };
  function volet(e, a, c, image) {
    const g = c.gs || {}, G = GESTES_SURVOL[g.t], q = "c.gs."; if (!a && !G && !(calquesLibres(e) & 3)) return ""; if (!a && win.getComputedStyle(e).display === "inline" && !e.textContent.trim()) return "";
    const pour = Object.keys(GESTES_SURVOL).filter(k => !image || !/^(feutre|plaque|mots|trait)$/.test(k)), R = G ? G[3](valeursGeste(g)) : {}, n = (k, t, u, pas) => G[1][k] ? num(t, q + k, { min: G[1][k][1], max: G[1][k][2], pas, u, ph: G[1][k][0] }) : "";
    if (!document.getElementById("gs-vues")) { const s = document.createElement("style"); s.id = "gs-vues"; s.textContent = css(); document.head.appendChild(s); }
    return repli("geste", "Un geste quand la souris arrive", `<div class="gs-choix">${Allure.tuiles("gsChoisit", [["", "Aucun", "<b><i>Aa</i></b>"]].concat(pour.map(k => [k, COURT[k], "<b><i>Aa</i></b>", GESTES_SURVOL[k][0]])), G ? g.t : "")}</div>` + (!G ? petit("Passer la souris sur une vignette le montre.") : (g.t === "mots" ? champ("Il dit", q + "x", "C'est parti !") : "") + couleur("Couleur", q + "c") + n("d", "Durée", "ms", 10) + n("e", "Épaisseur", g.t === "feutre" ? "%" : "px") + n("o", "Écart", "px")
      + (D_[g.t] ? choix("Il vient", q + "s", D_[g.t]) : "") + (R.b ? num("Aussi tout seul, toutes les", q + "r", { min: 0, max: 60, u: "s", ph: 0, aide: "0 ou vide : seulement quand la souris arrive" }) : "") + (g.t === "mots" ? petit("Le premier texte reste dans la page, pour les lecteurs d'écran et Google.") : "")), !!G);
  }
  const FAITS = {
    gsChoisit: ev => { const k = ev.currentTarget.dataset.v; (sels.length ? sels : [sel]).forEach(s => { const c = itemDe(s, true).c, avant = c.gs || {}; if (!k) { delete c.gs; return; } c.gs = Object.assign({ t: k }, k === "mots" ? { x: avant.x || "C'est parti !" } : {}, avant.r && /^(reflets?|onde)$/.test(k) ? { r: avant.r } : {}); const d = GESTES_SURVOL[k][2]; if (/^#9781ff/.test(d)) { const x = accentsTheme({ x: "#9781ff" }).x; if (x !== "#9781ff") c.gs.c = x + d.slice(7); } }); rendu(); valide(); peint(); },
  };
  return { volet, FAITS, css };
})();
