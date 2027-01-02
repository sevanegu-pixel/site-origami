/* Origami Atelier : ce que les blocs savent faire en plus. Rien ne s'écrit dans la page tant qu'on ne s'en sert pas.
     num, x.ic, x.p, ict     numéro, symbole et petite phrase (au-dessus du titre) de chaque bloc
     dispo  dessus (le texte sur l'image), survol (il paraît quand la souris passe), retourne (la carte se retourne), frise (une ligne du temps), frise2 (des deux côtés de la ligne)
     bh     leur hauteur au moins (px)      vd   le voile sous le texte (0 à 100), vc sa couleur
     x.l, x.r  la place d'un bloc : sur combien de colonnes, de rangées (mosaïque)
     def    oui : les blocs sur une seule ligne qui défile, avec flèches (fl) et points (pts) ; auto : avance toute seule (s) ; tel « defile » : au téléphone seulement
   Le script : vivant.js, blocs. Pendant qu'on édite, « Montrer le dos » (html.mep-dos) laisse voir et régler l'autre face des cartes qui se retournent. */
"use strict";
const BLOC_DISPOS = [["", "L'image, puis le texte"], ["dessus", "Le texte sur l'image"], ["survol", "Le texte paraît au passage de la souris"], ["retourne", "La carte se retourne"], ["frise", "Ligne du temps"], ["frise2", "Ligne du temps, des deux côtés"]];
const BLOC_FLECHES = [["", "‹ ›"], ["fl", "← →"], ["tr", "◂ ▸"], ["non", "Aucune"]];

const BlocsPlus = (() => {
  const dans = (l, v) => l.includes(v) ? v : "", dispo = d => dans(["dessus", "survol", "retourne", "frise", "frise2"], d.dispo), sur_ = d => /^(dessus|survol)$/.test(dispo(d)), ligne = d => !!d.def, tel = d => !d.def && d.tel === "defile";
  const garni = d => !!MN_COMPTE[d.num] || (d.items || []).some(x => x && (x.ic || String(x.p || "").trim())), grands = d => !ligne(d) && !/^frise/.test(dispo(d)) && (d.items || []).some(x => x && (x.l > 1 || x.r > 1));
  const attrs = d => attr("data-dispo", dispo(d)) + (ligne(d) ? " data-def" : "") + (grands(d) ? " data-pave" : "") + (tel(d) ? ' data-tel="defile"' : "") + (ligne(d) && d.auto > 0 ? attr("data-auto", bornes(d.auto, 1, 120, 5)) : "");
  const vars = d => ({ "--mw-bh": px(d.bh), "--mw-vo": sur_(d) && d.vd != null ? bornes(d.vd, 0, 100, 70) + "%" : null, "--mw-vc": sur_(d) ? d.vc : null, "--mw-it": garni(d) ? px(d.ict) : null, "--mw-fc": /^frise/.test(dispo(d)) ? d.fc : null, "--mw-rd": dispo(d) === "retourne" && d.rd ? d.rd + "ms" : null });
  const taille = x => st({ "--mw-sl": x.l > 1 ? bornes(x.l, 2, 6, 2) : null, "--mw-sr": x.r > 1 ? bornes(x.r, 2, 6, 2) : null });
  const numero = (d, i) => MN_COMPTE[d.num] ? `<em class="mepw-n" aria-hidden="true">${OngletsPlus.numero(d.num, i)}</em>` : "";
  const tete = (x, i, d) => { const p = String(x.p || "").trim(), dos = dispo(d) === "retourne"; return `${dos ? "" : numero(d, i) + (x.ic ? signeMenu(x.ic) : "")}${p ? `<small class="mepw-p">${esc(p)}</small>` : ""}`; };
  const devant = (x, i, d) => dispo(d) === "retourne" ? `<div class="mepw-bloc-av">${numero(d, i)}${x.ic ? signeMenu(x.ic) : ""}${x.t ? `<strong>${esc(x.t)}</strong>` : ""}</div>` : "";
  function suite(d, items) {          // les flèches et les points, à côté de la ligne qui défile
    if (!ligne(d) || items.length < 2) return ""; const f = { "": ["‹", "›"], fl: ["←", "→"], tr: ["◂", "▸"] }[d.fl];
    return `<div class="mepw-bn">${f ? `<button type="button" class="mepw-bf mepw-prec" data-mepw-nav aria-label="Blocs précédents">${f[0]}</button><button type="button" class="mepw-bf mepw-suiv" data-mepw-nav aria-label="Blocs suivants">${f[1]}</button>` : ""}${d.pts ? `<div class="mepw-bp">${items.map((x, i) => `<button type="button" data-mepw-nav${i ? "" : ' class="on"'} aria-label="Bloc ${i + 1}"></button>`).join("")}</div>` : ""}</div>`;
  }

  const R = "mep-a .mepw-blocs", B = ">.mepw-bloc", I = B + ">.mepw-bloc-i", C = B + ">.mepw-bloc-c", TEL = "@media (max-width:760px)", CALME = "@media (prefers-reduced-motion:reduce)", OUV = "html:not(.mep-edit) ";
  const q = (a, l, avant) => l.map(([x, r]) => `${avant || ""}${R}${a}${x}{${r}}`).join("");
  const rangee = a => q(a, [["", "grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:calc((100% - var(--mw-gap,20px)*(var(--mw-cols) - 1))/var(--mw-cols));overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain"], ["::-webkit-scrollbar", "display:none"], [B, "scroll-snap-align:start"]]);
  const SUR = '[data-dispo="dessus"],[data-dispo="survol"]';
  [
    [d => d.bh, `${R}${B}{min-height:var(--mw-bh)}`],
    [garni, q("", [[C + ">.mepw-ic", "display:block;flex:none;width:var(--mw-it,2.4em);height:var(--mw-it,2.4em)"], [C + ">.mepw-ic.g", "width:auto;height:auto;font-size:var(--mw-it,2.2em);line-height:1;font-style:normal"], [C + ">.mepw-n", "font-size:2em;font-style:normal;font-weight:700;line-height:1;font-variant-numeric:tabular-nums;opacity:.6"], [C + ">.mepw-p", "display:block;font-size:.78em;line-height:1.3;opacity:.7"]])
      + `${R}[style*="--mw-al:center"]${C}>.mepw-ic{align-self:center}${R}[style*="--mw-al:right"]${C}>.mepw-ic{align-self:flex-end}`],
    [d => grands(d), `${R}[data-pave]${B}{grid-column:span var(--mw-sl,1);grid-row:span var(--mw-sr,1)}${R}[data-pave]{grid-auto-flow:dense}${TEL}{${R}[data-pave]${B}{grid-column:auto;grid-row:auto}}`],
    [d => grands(d), `${R}${B}[style*="--mw-sr"]>.mepw-bloc-i{flex:1 1 auto;aspect-ratio:auto;min-height:0}`],
    [sur_, `${R}:is(${SUR})${B}{min-height:var(--mw-bh,300px);justify-content:flex-end}${R}:is(${SUR})${I}{position:absolute;left:0;top:0;width:100%;height:100%;aspect-ratio:auto}`
      + `${R}:is(${SUR})${C}{position:relative;z-index:1;flex:none;padding-top:calc(var(--mw-p,18px)*2.5);background:linear-gradient(transparent,color-mix(in srgb,var(--mw-vc,#000) var(--mw-vo,70%),transparent) 60%)}`],
    [d => dispo(d) === "survol", `${R}[data-dispo="survol"]${C}{box-sizing:border-box;position:absolute;left:0;top:0;width:100%;height:100%;justify-content:flex-end;background:color-mix(in srgb,var(--mw-vc,#000) var(--mw-vo,70%),transparent)}`
      + `@media (hover:hover){${q('[data-dispo="survol"]', [[C, "opacity:0;transform:translateY(14px);transition:opacity .35s,transform .35s"], [B + ":is(:hover,:focus-within)>.mepw-bloc-c", "opacity:1;transform:none"]], OUV)}}`],
    [d => dispo(d) === "retourne", q('[data-dispo="retourne"]', [[B, "min-height:var(--mw-bh,300px);overflow:visible;perspective:1200px;background:none;border:0"], [I + "," + R + '[data-dispo="retourne"]' + B + ">.mepw-bloc-av," + R + '[data-dispo="retourne"]' + C, "box-sizing:border-box;position:absolute;left:0;top:0;width:100%;height:100%;aspect-ratio:auto;overflow:hidden;border-radius:var(--mw-r,0px);-webkit-backface-visibility:hidden;backface-visibility:hidden;transition:transform var(--mw-rd,.7s) cubic-bezier(.3,.7,.2,1)"],
      [C, "justify-content:center;background:var(--mw-f,#80808033);border:var(--mw-be,0px) solid var(--mw-bc,currentColor);transform:rotateY(180deg)"], [B + ">.mepw-bloc-av", "display:flex;flex-direction:column;gap:.5em;align-items:center;justify-content:center;padding:var(--mw-p,18px);text-align:center;border:var(--mw-be,0px) solid var(--mw-bc,currentColor);color:var(--mw-tc,inherit)"],
      [B + ">.mepw-bloc-av:first-child", "background:var(--mw-f,#80808033)"], [B + ">.mepw-bloc-i+.mepw-bloc-av", "justify-content:flex-end;color:#fff;background:linear-gradient(transparent 45%,#000000b3)"], [B + ">.mepw-bloc-av>strong", "font-size:var(--mw-tt,1.25em);line-height:1.2"], [B + ">.mepw-bloc-av>.mepw-ic", "flex:none;display:block;width:var(--mw-it,2.8em);height:var(--mw-it,2.8em)"], [B + ">.mepw-bloc-av>.mepw-ic.g", "width:auto;height:auto;font-size:var(--mw-it,2.6em);line-height:1;font-style:normal"], [B + ">.mepw-bloc-av>.mepw-n", "font-size:2.2em;font-weight:700;font-style:normal;line-height:1"]])
      + [OUV + R + '[data-dispo="retourne"]>.mepw-bloc:is(:hover,:focus-within,.mepw-dos)', "html.mep-dos " + R + '[data-dispo="retourne"]>.mepw-bloc'].map(x => `${x}>.mepw-bloc-i,${x}>.mepw-bloc-av{transform:rotateY(-180deg)}${x}>.mepw-bloc-c{transform:none}`).join("") + `${CALME}{${R}[data-dispo="retourne"]${B}>*{transition:none!important}}`],
    [d => /^frise/.test(dispo(d)), q('[data-dispo^="frise"]', [["", "display:block;position:relative;padding-left:34px"], ["::before", "content:\"\";position:absolute;left:8px;top:6px;bottom:6px;width:2px;background:var(--mw-fc,var(--mep-c3,#9781ff));opacity:.5"], [B, "position:relative;overflow:visible;margin-bottom:var(--mw-gap,20px)"], [B + ":last-of-type", "margin-bottom:0"], [B + "::before", "content:\"\";position:absolute;left:-33px;top:22px;width:16px;height:16px;border-radius:50%;background:var(--mw-fc,var(--mep-c3,#9781ff))"], [I, "overflow:hidden;border-radius:var(--mw-r,0px)"]])],
    [d => dispo(d) === "frise2", `@media (min-width:761px){${q('[data-dispo="frise2"]', [["", "padding-left:0"], ["::before", "left:calc(50% - 1px)"], [B, "width:calc(50% - 34px);box-sizing:border-box;overflow-wrap:anywhere"], [B + ":nth-of-type(even)", "margin-left:auto"], [B + "::before", "left:auto;right:-42px"], [B + ":nth-of-type(even)::before", "right:auto;left:-42px"]])}}`],
    [ligne, rangee("[data-def]") + `mep-a .mepw-bn .mepw-bf{position:absolute;z-index:2;top:calc(50% - 21px);display:flex;align-items:center;justify-content:center;width:42px;height:42px;padding:0;border:0;border-radius:50%;background:#000000a0;color:#fff;font:400 22px/1 system-ui,sans-serif;cursor:pointer}mep-a .mepw-bn .mepw-prec{left:-8px}mep-a .mepw-bn .mepw-suiv{right:-8px}mep-a .mepw-bn .mepw-bf:disabled{opacity:.25;cursor:default}`
      + `mep-a .mepw-bn .mepw-bp{display:flex;justify-content:center;gap:8px;padding-top:16px}mep-a .mepw-bn .mepw-bp>button{width:10px;height:10px;padding:0;border:0;border-radius:50%;color:inherit;background:currentColor;opacity:.35;cursor:pointer}mep-a .mepw-bn .mepw-bp>button.on{opacity:1}`],
    [tel, `${TEL}{${rangee('[data-tel="defile"]')}${R}[data-tel="defile"]{grid-auto-columns:84%}}`],
  ].forEach(x => CSS_SELON.push(["blocs", x[0], x[1]]));

  /* ---------- le volet de droite ---------- */
  const entree = (b, x, d) => champSymbole("Symbole", b + ".ic", x.ic) + champ("Petite phrase", b + ".p", "au-dessus du titre", null, true) + (ligne(d) || /^frise/.test(dispo(d)) ? "" : num("Large de", b + ".l", { min: 1, max: 6, ph: 1, u: "col.", aide: "Sur combien de colonnes : pour une mosaïque" }) + num("Haut de", b + ".r", { min: 1, max: 6, ph: 1, u: "rang.", aide: "Sur combien de rangées" }));
  const FAITS = {
    blocSymboles: () => OngletsPlus.FAITS.ongSymboles(),
    blocDos: ev => { doc.documentElement.classList.toggle("mep-dos", ev.currentTarget.checked); },
  };
  function presentation(d) {
    const D = dispo(d), fr = /^frise/.test(D), def = ligne(d), items = (d.items || []).filter(Boolean);
    return groupe("w-blocs", "Présentation", `${choix("Disposition", "a.dispo", BLOC_DISPOS, true)}${fr ? couleur("Ligne et points", "a.fc") : ""}${D === "retourne" ? num("Durée du tour", "a.rd", { min: 100, max: 3000, pas: 20, u: "ms", ph: 700 }) + `<div class="rang seul"><label><input type="checkbox" data-act="blocDos"${doc.documentElement.classList.contains("mep-dos") ? " checked" : ""}> Montrer le dos pendant que je règle</label></div>` : ""}
      ${sur_(d) ? num("Voile sous le texte", "a.vd", { min: 0, max: 100, u: "%", ph: 70 }) + couleur("Couleur du voile", "a.vc") : ""}${fr ? "" : num("Hauteur au moins", "a.bh", { min: 0, max: 900, u: "px", ph: sur_(d) || D === "retourne" ? 300 : "" })}
      ${fr ? "" : num(def ? "Blocs visibles" : "Colonnes", "a.cols", { min: 1, max: 6, ph: 3 }) + numTab(def ? "Blocs visibles" : "Colonnes", "a.colst", ["a.cols", 3], { min: 1, max: 6 }) + (tel(d) ? "" : num(def ? "Blocs visibles, téléphone" : "Colonnes, téléphone", "a.colsm", { min: 1, max: 3, ph: 1 }))}${num("Écart", "a.gap", { min: 0, max: 80, u: "px" })}
      ${fr ? "" : coche("a.def", "Sur une seule ligne, qui défile", false, true) + (def ? segs("Flèches", "a.fl", BLOC_FLECHES, true) + coche("a.pts", "Des points dessous", false, true) + num("Avance toute seule après", "a.auto", { min: 0, max: 60, u: "s", ph: "jamais" }) : `<div class="rang seul"><label><input type="checkbox" data-act="blocTel"${d.tel === "defile" ? " checked" : ""}> Au téléphone, une ligne qui défile au doigt</label></div>`)}
      ${segs("Texte", "a.al", TEXTE3)}${num("Marge intérieure", "a.pad", { min: 0, max: 100, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 60, u: "px" })}
      ${couleur("Fond des blocs", "a.fond")}${couleur("Couleur du texte", "a.couleur")}${num("Contour", "a.be", { min: 0, max: 10, u: "px" })}${couleur("Couleur du contour", "a.bc")}`)
    + groupe("w-blocst", "Images, titres et boutons", `${sous("Images")}${D ? "" : segs("Place", "a.img", [["h", "En haut"], ["g", "À gauche"]], true)}${d.img === "g" && !D ? num("Largeur", "a.il", { min: 10, max: 80, u: "%" }) : D && !fr ? "" : choix("Format", "a.ratio", [["", "Paysage 4:3"], ["1/1", "Carré"], ["3/2", "Paysage 3:2"], ["16/9", "Large 16:9"], ["3/4", "Portrait 3:4"]])}
      ${choix("Remplissage", "a.fit", [["", "Remplir (rogne)"], ["contain", "Image entière"]])}${coche("a.zoom", "Léger zoom au survol")}${boutonSurvol()}
      ${sous("Symboles et numéros")}${choix("Numéros", "a.num", MN_NUMEROS, true)}${items.some(x => x.ic) ? num("Taille du symbole", "a.ict", { min: 8, max: 240, u: "px" }) : ""}<div class="outils">${bouton("blocSymboles", items.some(x => x.ic) ? "Retirer les symboles" : "Un symbole dans chacun")}</div>
      ${sous("Titres")}${num("Taille", "a.tt", { min: 10, max: 120, u: "px" })}${couleur("Couleur", "a.tc")}${sous("Textes")}${num("Taille", "a.xt", { min: 9, max: 40, u: "px" })}
      ${sous("Boutons")}${couleur("Fond", "a.bf")}${couleur("Texte", "a.bco")}${num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" })}${num("Marge intérieure", "a.bp", { min: 2, max: 30, u: "px" })}${num("Taille du texte", "a.bt", { min: 9, max: 40, u: "px" })}
      ${segs("Place", "a.bal", TROIS.concat([["e", "⇹", "Toute la largeur"]]))}${coche("a.tout", "Tout le bloc est cliquable")}`);
  }
  FAITS.blocTel = ev => { ecrire("a.tel", ev.currentTarget.checked ? "defile" : ""); rendu(); valide(); peint(); };
  return { attrs, vars, taille, tete, devant, suite, entree, presentation, dispo, FAITS };
})();
