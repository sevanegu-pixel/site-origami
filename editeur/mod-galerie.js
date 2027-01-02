/* Origami Atelier : ce que la galerie sait faire en plus. Rien ne s'écrit dans la page tant qu'on ne s'en sert pas.
     mode   rangs (des rangées bien remplies, aucune image coupée : rh, rhm leur hauteur), eventail (des bandes qui s'ouvrent sous la souris), sansfin (une bande qui tourne sans s'arrêter : vit, sfs)
     effet  (diaporama) en plus de fondu : ceux de GAL_EFFETS
     survol en plus de zoom, sombre, clair, couleur : ceux de GAL_SURVOLS        trav  les images de travers (degrés)        x.l, x.r  sur combien de colonnes, de rangées (grille)
     max    combien d'images avant « Voir plus » (maxt : ses mots)       filtres  des boutons pour trier, d'après les catégories de chaque image (x.cat)       hasard  un autre ordre à chaque visite
     vx     le plein écran : { cpt: false, leg: false, vig: true, flou: true }
   Le script : vivant.js, galerie et visionneuse. */
"use strict";
const GAL_MODES = [["grille", "Grille régulière"], ["mosaique", "Mosaïque (hauteurs libres)"], ["rangs", "Rangées bien remplies (rien n'est coupé)"], ["diapo", "Diaporama (une image à la fois)"], ["bande", "Bande qui défile"], ["sansfin", "Bande sans fin"], ["eventail", "Éventail (s'ouvre sous la souris)"]];
const GAL_EFFETS = [["", "Glissement"], ["fondu", "Fondu"], ["zoom", "Fondu et lent zoom"], ["volet", "Volet"], ["rond", "Cercle qui s'ouvre"], ["monte", "Monte par-dessus"], ["flou", "Flou"], ["tourne", "Se retourne"], ["pile", "Pile de cartes"], ["cover", "Carrousel en relief"]];
const GAL_SURVOLS = [["", "Rien"], ["zoom", "Léger zoom"], ["sombre", "Assombrir"], ["clair", "Éclaircir"], ["couleur", "Noir et blanc, puis couleur"], ["gris", "Couleur, puis noir et blanc"], ["leve", "Se lève"], ["penche", "Se penche"], ["droit", "Se redresse"], ["flou", "Flou"], ["net", "Flou, puis net"], ["teinte", "Se teinte"], ["autres", "Les autres s'effacent"]];

const GaleriePlus = (() => {
  const FONDUS = ["zoom", "volet", "rond", "monte", "flou", "tourne", "pile", "cover"], dans = (l, v) => l.includes(v) ? v : "";
  const mode = d => dans(["mosaique", "diapo", "bande", "rangs", "eventail", "sansfin"], d.mode) || "grille", fx = d => mode(d) === "diapo" ? dans(FONDUS, d.effet) : "", cadre = d => /^(diapo|bande|eventail|sansfin)$/.test(mode(d));
  const suite = d => /^(grille|mosaique|rangs)$/.test(mode(d)), cats = x => String(x.cat || "").split(",").map(t => t.trim()).filter(Boolean);
  const toutes = d => d.filtres && suite(d) ? [...new Set([].concat(...(d.items || []).filter(x => x && x.src).map(cats)))] : [];
  const limite = (d, n) => suite(d) && d.max > 0 && d.max < n ? Math.round(d.max) : 0, grands = d => mode(d) === "grille" && (d.items || []).some(x => x && (x.l > 1 || x.r > 1));
  const angle = (i, a) => Math.round(Math.sin(i * 12.9898 + 4.1) * a * 10) / 10;

  const attrs = (d, n) => attr("data-fx", fx(d)) + (limite(d, n) ? attr("data-max", limite(d, n)) : "") + (limite(d, n) || toutes(d).length ? ' data-pousse=""' : "") + (d.hasard ? " data-hasard" : "") + (d.trav ? " data-trav" : "") + (grands(d) ? " data-pave" : "") + (toutes(d).length ? " data-tri" : "")
    + (mode(d) === "sansfin" ? attr("data-v", bornes(d.vit, 5, 400, 50)) + (d.sfs === "d" ? ' data-sens="d"' : "") + (d.pause === false ? "" : " data-pause") : "")
    + (d.clic === "agrandir" && d.vx ? attr("data-vx", [d.vx.cpt === false && "sc", d.vx.leg === false && "sl", d.vx.vig && "vig", d.vx.flou && "flou"].filter(Boolean).join(" ")) : "");
  const vars = d => ({ "--mw-rh": mode(d) === "rangs" ? px(d.rh) : null, "--mw-rhm": mode(d) === "rangs" ? px(d.rhm) : null, "--mw-oe": mode(d) === "eventail" ? d.oe : null, "--mw-su": d.survol === "teinte" ? d.sut : null });
  const image = (d, x, i) => (limite(d, 1e9) && i >= d.max ? " mepw-sup" : ""), fig = (d, x, i) => (toutes(d).length ? attr("data-cat", cats(x).map(c => slug(c)).join(" ")) : "") + st({ "--mw-sl": mode(d) === "grille" && x.l > 1 ? bornes(x.l, 2, 6, 2) : null, "--mw-sr": mode(d) === "grille" && x.r > 1 ? bornes(x.r, 2, 6, 2) : null, "--mw-rt": d.trav ? angle(i, bornes(d.trav, 0, 30, 4)) + "deg" : null, "--mw-q": mode(d) === "rangs" && x.cad && x.cad.r > 0 ? x.cad.r : null });
  function doubles(d, cases, n) {     // la bande sans fin : les mêmes images, assez de fois pour qu'on n'en voie jamais le bout
    if (mode(d) !== "sansfin") return ""; const fois = Math.max(1, Math.ceil(10 / n)) * 2 - 1, c = cases.replace(/<figure class="mepw-im/g, '<figure aria-hidden="true" class="mepw-im mepw-dbl').replace(/ tabindex="0"/g, ""); return c.repeat(fois);
  }
  const tri = d => { const l = toutes(d); return l.length ? `<div class="mepw-tri"><button type="button" class="on" data-c="" data-mepw-nav>${esc(d.tout || "Tout")}</button>${l.map(c => `<button type="button" data-c="${esc(slug(c))}" data-mepw-nav>${esc(c)}</button>`).join("")}</div>` : ""; };
  const plus = (d, n) => limite(d, n) ? `<div class="mepw-plus"><button type="button" data-mepw-nav>${esc(d.maxt || "Voir plus")}</button></div>` : "";

  const R = "mep-a .mepw-gal", P_ = ">.mepw-piste", I = P_ + ">.mepw-im", C = I + ">.mepw-cadre", TEL = "@media (max-width:760px)", CALME = "@media (prefers-reduced-motion:reduce)", SV = "html:not(.mep-edit) " + R;
  const q = (a, l) => l.map(([x, r]) => `${R}${a}${x}{${r}}`).join("");
  const ABS = "max(var(--mw-k,0),-1*var(--mw-k,0))", F = (k, l) => q(`[data-fx="${k}"]`, l);
  [
    [d => mode(d) === "rangs", q("-rangs", [[P_, "display:flex;flex-wrap:wrap"], [I, "flex:var(--mw-q,1.5) 1 calc(var(--mw-rh,220px)*var(--mw-q,1.5));max-width:calc(var(--mw-rh,220px)*var(--mw-q,1.5)*1.8)"], [C, "aspect-ratio:var(--mw-q,1.5)"], [P_ + "::after", "content:\"\";flex:1000 0 0px"]]) + `${TEL}{${q("-rangs", [[I, "flex-basis:calc(var(--mw-rhm,130px)*var(--mw-q,1.5));max-width:none"]])}}`],
    [d => mode(d) === "eventail", q("-eventail", [[P_, "display:flex;height:100%"], [I, "flex:1 1 0;height:100%;transition:flex-grow .55s cubic-bezier(.3,.8,.3,1)"], [C, "height:100%;aspect-ratio:auto"], [P_ + ":not(:hover)>.mepw-im:first-child," + R + "-eventail" + I + ":hover", "flex-grow:var(--mw-oe,5)"]]) + `${TEL}{${q("-eventail", [[P_, "flex-direction:column"], [I, "height:auto;min-height:0"]])}}`],
    [d => mode(d) === "sansfin", q("-sansfin", [["", "overflow:hidden"], [P_, "display:flex;width:max-content;height:100%;gap:0;animation:mepw-sf var(--mw-d,40s) linear infinite"], [I, "flex:none;height:100%;margin-right:var(--mw-gap,8px)"], [C, "height:100%;aspect-ratio:auto"], [C + " img", "width:auto;max-width:none"]])
      + `${R}-sansfin[data-sens="d"]${P_}{animation-direction:reverse}html:not(.mep-edit) ${R}-sansfin[data-pause]:hover${P_}{animation-play-state:paused}@keyframes mepw-sf{to{transform:translateX(-50%)}}${CALME}{${R}-sansfin{overflow-x:auto}${R}-sansfin${P_}{animation:none}}`],
    [grands, `${R}[data-pave]{container-type:inline-size}${R}[data-pave]${P_}{grid-auto-flow:dense;grid-auto-rows:minmax(calc((100cqw - (var(--mw-cols) - 1)*var(--mw-gap,8px))/var(--mw-cols)/(var(--mw-ratio,1/1))),auto)}${R}[data-pave]${I}{display:flex;flex-direction:column;grid-column:span min(var(--mw-sl,1),var(--mw-cols));grid-row:span var(--mw-sr,1)}${R}[data-pave]${C}{flex:1 1 auto;aspect-ratio:auto;min-height:0}${R}[data-pave]${C} img{position:absolute;left:0;top:0;width:100%;height:100%}`],      // une rangée a la hauteur d'une petite image ; une grande en prend plusieurs
    [d => d.trav, `${R}[data-trav]${I}{rotate:var(--mw-rt,0deg)}`],
    [d => limite(d, 1e9), `${R}:not(.mepw-tout)${I}.mepw-sup{display:none}${R}>.mepw-plus{display:flex;justify-content:center;padding-top:20px}${R}>.mepw-plus>button{padding:.7em 1.6em;border:1px solid currentColor;border-radius:40px;background:none;color:inherit;font-weight:600;cursor:pointer}${R}.mepw-tout>.mepw-plus{display:none}`],
    [d => toutes(d).length, `${R}>.mepw-tri{display:flex;flex-wrap:wrap;gap:8px;padding-bottom:18px}${R}>.mepw-tri>button{padding:.45em 1.1em;border:1px solid currentColor;border-radius:40px;background:none;color:inherit;font-weight:600;opacity:.6;cursor:pointer}${R}>.mepw-tri>button.on{opacity:1;background:var(--mep-c3,#9781ff);border-color:transparent;color:#0b0a10}${R}${I}.mepw-hors{display:none!important}${R}[data-tri]${I}{animation:mepw-fondu .35s}`],
    /* les passages du diaporama : les images sont l'une sur l'autre ; « on » : celle qu'on montre ; --mw-k : à combien d'images d'elle (pile, relief) */
    [d => /^(volet|rond|monte)$/.test(fx(d)), q(':is([data-fx="volet"],[data-fx="rond"],[data-fx="monte"])', [[I, "transition:none"], [I + ".on", "z-index:1"], [I + ".mepw-parti", "opacity:1"]])],
    [d => fx(d) === "volet", F("volet", [[I + ".on", "animation:mepw-gv var(--mw-fd,.8s) cubic-bezier(.6,0,.2,1)"]]) + "@keyframes mepw-gv{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0 0 0 0)}}"],
    [d => fx(d) === "rond", F("rond", [[I + ".on", "animation:mepw-gr var(--mw-fd,.8s) ease-out"]]) + "@keyframes mepw-gr{from{clip-path:circle(0)}to{clip-path:circle(75%)}}"],
    [d => fx(d) === "monte", F("monte", [[I + ".on", "animation:mepw-gm var(--mw-fd,.8s) cubic-bezier(.2,.8,.2,1)"]]) + "@keyframes mepw-gm{from{transform:translateY(100%)}to{transform:none}}"],
    [d => fx(d) === "zoom", F("zoom", [[I + ".on>.mepw-cadre", "animation:mepw-gz calc(var(--mw-dz,5s) + var(--mw-fd,.8s)) ease-out forwards"]]) + "@keyframes mepw-gz{from{scale:1}to{scale:1.12}}"],
    [d => fx(d) === "flou", F("flou", [[I, "filter:blur(24px);transition:opacity var(--mw-fd,.8s) ease,filter var(--mw-fd,.8s) ease"], [I + ".on", "filter:none"]])],
    [d => fx(d) === "tourne", F("tourne", [[P_, "perspective:1400px"], [I, "backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(-180deg);transition:transform var(--mw-fd,.8s) ease,opacity 0s calc(var(--mw-fd,.8s)/2)"], [I + ".on", "transform:none"]])],
    [d => fx(d) === "pile", F("pile", [[P_, "overflow:visible"], [I, `opacity:1;box-sizing:border-box;padding:0 12% 8% 0;z-index:calc(50 - var(--mw-k,0));transform:translate(calc(var(--mw-k,0)*4%),calc(var(--mw-k,0)*3%)) rotate(calc(var(--mw-k,0)*1.6deg));transition:transform var(--mw-fd,.6s) cubic-bezier(.3,.8,.3,1),opacity var(--mw-fd,.6s)`]]) + `${R}-fondu[data-fx="pile"].mepw-js${I}:not(.on){opacity:clamp(0,calc(3.5 - var(--mw-k,0)),1)}${R}-fondu[data-fx="pile"].mepw-js${I}.mepw-parti{opacity:0;transform:translate(-70%,-6%) rotate(-14deg);z-index:60}`],
    [d => fx(d) === "cover", F("cover", [[P_, "perspective:1100px;overflow:hidden;scroll-snap-type:none"], [I, `opacity:1;left:22%;width:56%;z-index:calc(50 - ${ABS});transform:translateX(calc(var(--mw-k,0)*52%)) translateZ(calc(${ABS}*-150px)) rotateY(calc(clamp(-1,var(--mw-k,0),1)*-42deg));transition:transform var(--mw-fd,.6s) cubic-bezier(.3,.8,.3,1),opacity var(--mw-fd,.6s)`]]) + `${R}-fondu[data-fx="cover"].mepw-js${I}:not(.on){pointer-events:auto;opacity:clamp(0,calc(3.2 - ${ABS}),1)}`],
    [d => fx(d), `${CALME}{${R}[data-fx]${I},${R}[data-fx]${C}{animation:none!important;transition:none!important}}`],
    /* le survol */
    [d => d.survol === "gris", `${SV}[data-survol="gris"]${C}:hover img{filter:grayscale(1)}`],
    [d => d.survol === "leve", `${R}[data-survol="leve"]${C}{transition:transform .3s,box-shadow .3s}${SV}[data-survol="leve"]${C}:hover{transform:translateY(-8px);box-shadow:0 18px 34px #00000073}`],
    [d => d.survol === "penche", `${R}[data-survol="penche"]${I}{transition:transform .35s}${SV}[data-survol="penche"]${I}:hover{transform:rotate(-3deg) scale(1.04);z-index:2}`],
    [d => d.survol === "droit", `${R}[data-survol="droit"]${I}{transition:rotate .35s,scale .35s}${SV}[data-survol="droit"]${I}:hover{rotate:0deg;scale:1.06;z-index:2}`],
    [d => d.survol === "flou", `${SV}[data-survol="flou"]${C}:hover img{filter:blur(6px)}`],
    [d => d.survol === "net", `${SV}[data-survol="net"]${C} img{filter:blur(6px)}${SV}[data-survol="net"]${C}:hover img{filter:none}`],
    [d => d.survol === "teinte", `${R}[data-survol="teinte"]${C}::after{content:"";position:absolute;inset:0;background:var(--mw-su,var(--mep-c3,#9781ff));mix-blend-mode:multiply;opacity:0;transition:opacity .35s;pointer-events:none}${SV}[data-survol="teinte"]${C}:hover::after{opacity:1}`],
    [d => d.survol === "autres", `${R}[data-survol="autres"]${I}{transition:opacity .3s}${SV}[data-survol="autres"]${P_}:hover>.mepw-im:not(:hover){opacity:.3}`],
    /* le plein écran */
    [d => d.clic === "agrandir" && d.vx, 'mep-o.mepw-vis[data-vx~="sc"] .n,mep-o.mepw-vis[data-vx~="sl"] p{display:none!important}mep-o.mepw-vis[data-vx~="flou"]{-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);background:color-mix(in srgb,var(--mw-vf,#000) 60%,transparent)}mep-o.mepw-vis[data-vx~="vig"] img{max-height:74vh}mep-o.mepw-vis .v{position:absolute;left:0;right:0;bottom:12px;display:flex;justify-content:safe center;gap:8px;overflow-x:auto;padding:0 12px;scrollbar-width:none}mep-o.mepw-vis .v button{position:static;flex:none;width:52px;height:52px;margin:0;opacity:.5;overflow:hidden;border-radius:4px}mep-o.mepw-vis .v button.on{opacity:1}mep-o.mepw-vis .v img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover}'],
  ].forEach(x => CSS_SELON.push(["galerie", x[0], x[1]]));

  const pousse = d => { const n = (d.items || []).filter(x => x && x.src).length; return !!limite(d, n) || toutes(d).length > 0; };      // elle change de hauteur sur le site : ce qui est dessous suit
  function pose(r) {                  // ce que fait le script du site, pour une vignette
    const l = r ? [...r.querySelectorAll(".mepw-im:not(.mepw-dbl)")] : [], n = l.length; r && r.classList.add("mepw-js");
    l.forEach((f, j) => { const im = f.querySelector("img"), met = () => { if (im.naturalWidth) f.style.setProperty("--mw-q", im.naturalWidth / im.naturalHeight); }; im.loading = "eager"; if (r.classList.contains("mepw-gal-rangs")) { met(); im.addEventListener("load", met); } f.classList.toggle("on", !j); f.style.setProperty("--mw-k", r.dataset.fx === "cover" && j > n / 2 ? j - n : j); });
  }

  /* ---------- le volet de droite ---------- */
  const entree = (b, x, d) => (mode(d) === "grille" ? num("Large de", b + ".l", { min: 1, max: 6, ph: 1, u: "col.", aide: "Sur combien de colonnes" }) + num("Haute de", b + ".r", { min: 1, max: 6, ph: 1, u: "rang.", aide: "Sur combien de rangées" }) : "") + (d.filtres && suite(d) ? champ("Catégories", b + ".cat", "Cirque, Rue", null, true) : "");
  function presentation(d, n) {       // les réglages en plus, à la suite de « Présentation »
    const m = mode(d);
    return `${m === "rangs" ? num("Hauteur des rangées", "a.rh", { min: 60, max: 700, u: "px", ph: 220 }) + num("Hauteur, téléphone", "a.rhm", { min: 40, max: 500, u: "px", ph: 130 }) : ""}${m === "eventail" ? num("L'image ouverte prend", "a.oe", { min: 2, max: 14, ph: 5, u: "fois" }) : ""}
      ${m === "sansfin" ? num("Vitesse", "a.vit", { min: 5, max: 400, u: "px/s", ph: 50 }) + segs("Sens", "a.sfs", [["", "⇠"], ["d", "⇢"]], true) + coche("a.pause", "S'arrête quand la souris est dessus", true) : ""}
      ${num("De travers", "a.trav", { min: 0, max: 20, u: "°", aide: "Chaque image un peu penchée, à sa façon" })}${coche("a.hasard", "Dans un autre ordre à chaque visite")}
      ${suite(d) ? sous("Beaucoup d'images") + num("En montrer d'abord", "a.max", { min: 0, max: 60, ph: "toutes" }) + (limite(d, n) ? champ("Le bouton dit", "a.maxt", "Voir plus") : "") + coche("a.filtres", "Des boutons pour trier par catégorie", false, true) + (d.filtres ? champ("Le premier bouton dit", "a.tout", "Tout") + `<p class="petit">Les catégories de chaque image s'écrivent dans la liste des images, séparées par des virgules. ${toutes(d).length ? "En ce moment : " + toutes(d).map(esc).join(", ") + "." : "Il n'y en a pas encore."}</p>` : "") : ""}`;
  }
  const pleinEcran = d => coche("a.vx.leg", "Légende en plein écran", true) + coche("a.vx.cpt", "Compteur (3 / 12)", true) + coche("a.vx.vig", "Toutes les images en petit, en bas") + coche("a.vx.flou", "La page floue derrière");
  const libre = () => `<div class="outils"><button type="button" data-mtr="blocs">En faire des blocs, où tout peut entrer</button></div><p class="petit">Chaque image devient un bloc, avec sa légende pour titre : texte, boutons, formulaires et animations s'y posent, et la ligne défile comme un diaporama.</p>`;
  return { mode, fx, cadre, pousse, pose, suite, attrs, vars, image, fig, doubles, tri, plus, entree, presentation, pleinEcran, libre, toutes, limite };
})();
