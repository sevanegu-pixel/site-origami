/* Origami Atelier : ce que les onglets savent faire en plus. Leur base (le html, le css, les variables) est dans elements.js ; ici, ce qui ne s'écrit dans la
   page que si on s'en sert : des onglets simples restent exactement les mêmes.
     pos  h (au-dessus), g, d (à côté), b (en dessous)          alv  à côté : h, m, b, r (en haut, au milieu, en bas, répartis)
     ind  ce qui glisse d'un onglet à l'autre : trait, fond, cadre, point    idu, ie  sa durée (ms), son allure
     icp  où va le symbole d'un onglet (x.ic) : g, h, d, seul     ict, ig  sa taille, son écart          num  des numéros (MN_NUMEROS)    x.p  une petite phrase
     tr   le passage d'un panneau à l'autre (ONG_PASSAGES)        td   sa durée (ms)
     haut fixe : une hauteur choisie (hp, hpm au téléphone), le reste défile
     rt   les quatre coins arrondis (sinon ceux du côté libre)
     nw   tous sur une ligne, qui défile au doigt                 tel  au téléphone : defile, pile (l'un sous l'autre), accordeon
     x.dep l'onglet ouvert à l'arrivée     auto  secondes avant de passer au suivant     surv  s'ouvre au passage de la souris     liens  chaque onglet a son adresse (#son-titre)
   Le script (vivant.js, onglets) pose la place de ce qui glisse (--mw-ix, -iy, -iw, -ih) et le sens du passage (--mw-sens). */
"use strict";
const ONG_IND = [["", "Rien : chacun a le sien"], ["trait", "Un trait qui glisse"], ["fond", "Un fond qui glisse"], ["cadre", "Un cadre qui glisse"], ["point", "Un point qui glisse"]];
const ONG_PASSAGES = {
  "": ["Fondu", ""], aucun: ["Aucun, d'un coup", ""],
  glisse: ["Glisse, dans le sens du clic", "from{opacity:0;transform:translateX(calc(60px*var(--mw-sens,1)))}"],
  cote: ["Arrive du bord", "from{transform:translateX(calc(100%*var(--mw-sens,1)))}"],
  monte: ["Monte", "from{opacity:0;transform:translateY(36px)}"], tombe: ["Tombe", "from{opacity:0;transform:translateY(-36px)}"],
  zoom: ["S'approche", "from{opacity:0;transform:scale(.88)}"], recule: ["S'éloigne", "from{opacity:0;transform:scale(1.12)}"],
  flou: ["Sort du flou", "from{opacity:0;filter:blur(18px)}"],
  rideau: ["Rideau de côté", "from{clip-path:inset(0 calc(50% + 50%*var(--mw-sens,1)) 0 calc(50% - 50%*var(--mw-sens,1)))}to{clip-path:inset(0 0 0 0)}"],
  store: ["Store qui descend", "from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0 0 0 0)}"],
  biais: ["Coupe en biais", "from{clip-path:polygon(0 0,0 0,-40% 100%,-40% 100%)}to{clip-path:polygon(0 0,140% 0,100% 100%,0 100%)}"],
  rond: ["Cercle qui s'ouvre", "from{clip-path:circle(0 at 50% 0)}to{clip-path:circle(150% at 50% 0)}"],
  porte: ["Porte qui tourne", "from{opacity:0;transform:perspective(1100px) rotateY(calc(-50deg*var(--mw-sens,1)));transform-origin:calc(50% + 50%*var(--mw-sens,1)) 50%}to{transform-origin:calc(50% + 50%*var(--mw-sens,1)) 50%}"],
  page: ["Page qui se lève", "from{opacity:0;transform:perspective(1100px) rotateX(38deg);transform-origin:50% 0}to{transform-origin:50% 0}"],
  secousse: ["Secousse", "from{opacity:0;transform:translateX(0)}20%{opacity:1;transform:translateX(-12px)}40%{transform:translateX(10px)}60%{transform:translateX(-7px)}80%{transform:translateX(4px)}"],
};
const ONG_COURBES = [["", "Douce"], ["cubic-bezier(.34,1.56,.64,1)", "Avec rebond"], ["cubic-bezier(.68,-.6,.32,1.6)", "Élastique"], ["linear", "Régulière"], ["steps(5)", "Saccadée"]];

const OngletsPlus = (() => {
  const mot = v => typeof v === "string" ? v : "", dans = (l, v) => l.includes(v) ? v : "";
  const numero = (k, i) => k === "01" ? String(i + 1).padStart(2, "0") : k === "A" ? String.fromCharCode(65 + i % 26) : k === "a" ? String.fromCharCode(97 + i % 26) : k === "I" || k === "i" ? (r => k === "i" ? r.toLowerCase() : r)([[10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]].reduce((s, [n, c]) => { while (s[1] >= n) { s[0] += c; s[1] -= n; } return s; }, ["", i + 1])[0]) : String(i + 1);
  const garni = d => !!MN_COMPTE[d.num] || (d.items || []).some(x => x && (x.ic || mot(x.p).trim()));      // ses onglets portent plus que leur titre
  const ind = d => dans(["trait", "fond", "cadre", "point"], d.ind);
  const pos = d => dans(["g", "d", "b"], d.pos) || "h";
  const arrivee = (d, items) => Math.max(0, items.findIndex(x => x.dep));
  const tel = d => dans(["defile", "pile", "accordeon"], d.tel);

  const attrs = (d, k) => (d.haut === "max" ? ' data-haut="max"' : d.haut === "fixe" ? ' data-haut="fixe"' : d.pousse ? ` data-pousse="${k}"` : "")
    + attr("data-ind", ind(d)) + (garni(d) ? attr("data-icp", dans(["h", "d", "seul"], d.icp) || "g") : "") + attr("data-tr", ONG_PASSAGES.hasOwnProperty(d.tr) ? d.tr : "") + attr("data-alv", dans(["m", "b", "r"], d.alv))
    + (d.nw ? " data-nw" : "") + (d.rt ? " data-rt" : "") + attr("data-tel", tel(d)) + (d.auto > 0 ? attr("data-auto", bornes(d.auto, 1, 120, 6)) : "") + (d.surv ? " data-surv" : "");
  const vars = d => ({ "--mw-hp": d.haut === "fixe" ? px(d.hp) : null, "--mw-hpm": d.haut === "fixe" ? px(d.hpm) : null, "--mw-id": ind(d) && d.idu != null ? d.idu + "ms" : null, "--mw-ie": ind(d) && d.ie ? d.ie : null, "--mw-td": d.tr && d.td ? d.td + "ms" : null, "--mw-it": garni(d) ? px(d.ict) : null, "--mw-ig": garni(d) ? px(d.ig) : null });
  const rang = (d, i) => tel(d) === "accordeon" ? ` style="--mw-i:${i}"` : "";
  function titre(x, i, d) {           // ce qu'il y a dans un onglet
    const t = esc(x.t || ""), n = MN_COMPTE[d.num] ? `<em class="mepw-n" aria-hidden="true">${numero(d.num, i)}</em>` : "", p = mot(x.p).trim(); if (!garni(d)) return t;
    return (x.ic ? signeMenu(x.ic) : "") + `<span class="mepw-x">${n}${n || p ? `<span>${t}</span>` : t}${p ? `<small class="mepw-p">${esc(p)}</small>` : ""}</span>`;
  }
  const adresse_ = (x, i, d) => d.liens ? attr("data-h", slug(x.t) || "onglet-" + (i + 1)) : "", bulle = (x, d) => d.icp === "seul" && x.ic ? attr("title", x.t) : "";
  const fin = d => ind(d) ? '<i class="mepw-ong-i" aria-hidden="true"></i>' : "";

  /* ---------- les règles, seulement celles dont la page se sert ---------- */
  const R = "mep-a .mepw-ong", T = ">.mepw-ong-t", B = T + ">button", K = ">.mepw-ong-p", C = K + ">.mepw-ong-c", TEL = "@media (max-width:760px)", CALME = "@media (prefers-reduced-motion:reduce)";
  const q = (a, l) => l.map(([x, r]) => `${R}${a}${x}{${r}}`).join("");
  const LE = "var(--mw-le,1px) solid var(--mw-lc,#80808066)", AE = "var(--mw-ae,3px)", AT = "var(--mw-at,var(--mep-c3,#9781ff))", r_ = "var(--mw-r,0px)";
  const defile = a => q(a, [[T, "flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;overscroll-behavior-x:contain"], [T + "::-webkit-scrollbar", "display:none"], [B, "flex:none;white-space:nowrap"]]) + q("[data-egal]" + a, [[B, "flex:1 0 auto"]])
    + q(a, [[T, "justify-content:flex-start"]]) + q(a + '[style*="--mw-al:center"]', [[B + ":first-child", "margin-left:auto"], [B + ":last-of-type", "margin-right:auto"]]) + q(a + '[style*="--mw-al:flex-end"]', [[B + ":first-child", "margin-left:auto"]]);      // centrés tant qu'ils tiennent, depuis le début sinon
  const SELON = [
    [d => pos(d) === "d" || (pos(d) === "g" && garni(d)), `@media (min-width:761px){${q(':is([data-pos="g"][data-icp],[data-pos="d"])', [[T, "max-width:60%;box-sizing:border-box"]])}}`],      // un module étroit garde de la place pour le contenu
    [d => pos(d) === "d", q('[data-pos="d"]', [["", "flex-direction:row-reverse"], [T, `flex:0 0 var(--mw-ll,180px);flex-direction:column;flex-wrap:nowrap;justify-content:flex-start;border-bottom:0;border-left:${LE}`],
      [B, `margin:0 0 0 calc(var(--mw-le,1px)*-1);border-radius:0 ${r_} ${r_} 0;border-bottom:0;border-left:${AE} solid transparent`], [B + ".on", `border-left-color:${AT}`]])
      + `${TEL}{${q('[data-pos="d"]', [["", "flex-direction:column"], [T, `flex:none;flex-direction:row;flex-wrap:wrap;border-left:0;border-bottom:${LE}`], [B, `margin:0 0 calc(var(--mw-le,1px)*-1);border-left:0;border-bottom:${AE} solid transparent;border-radius:${r_} ${r_} 0 0`], [B + ".on", `border-bottom-color:${AT}`]])}}`],
    [d => pos(d) === "b", q('[data-pos="b"]', [["", "flex-direction:column-reverse"], [T, `border-bottom:0;border-top:${LE}`], [B, `margin:calc(var(--mw-le,1px)*-1) 0 0;border-radius:0 0 ${r_} ${r_};border-bottom:0;border-top:${AE} solid transparent`], [B + ".on", `border-top-color:${AT}`]])],
    [d => /^[gd]$/.test(pos(d)) && dans(["m", "b", "r"], d.alv), `@media (min-width:761px){${[["m", "center"], ["b", "flex-end"], ["r", "space-between"]].map(x => q(`[data-alv="${x[0]}"]`, [[T, "justify-content:" + x[1]]])).join("")}}`],
    [d => ind(d), q("[data-ind]", [[T, "position:relative"], [B, "position:relative;z-index:1"], [B + ".on", "background:none;border-color:transparent"],
      [T + ">i", "position:absolute;z-index:0;left:0;top:0;width:var(--mw-iw,0px);height:var(--mw-ih,0px);transform:translate(var(--mw-ix,0px),var(--mw-iy,0px));pointer-events:none;transition:transform var(--mw-id,.38s) var(--mw-ie,cubic-bezier(.3,.9,.3,1)),width var(--mw-id,.38s) var(--mw-ie,cubic-bezier(.3,.9,.3,1)),height var(--mw-id,.38s) var(--mw-ie,cubic-bezier(.3,.9,.3,1))"]]) + `${CALME}{${R}[data-ind]${T}>i{transition:none}}`],
    [d => ind(d) === "fond", q('[data-ind="fond"]', [[T + ">i", `background:var(--mw-af,var(--mep-c3,#9781ff));border-radius:${r_}`]])],
    [d => ind(d) === "cadre", q('[data-ind="cadre"]', [[T + ">i", `box-sizing:border-box;border:${AE} solid ${AT};border-radius:${r_}`]])],
    [d => ind(d) === "point", q('[data-ind="point"]', [[T + ">i", `width:calc(${AE}*3);height:calc(${AE}*3);border-radius:50%;background:${AT};transform:translate(calc(var(--mw-ix,0px) + var(--mw-iw,0px)/2 - ${AE}*1.5),calc(var(--mw-iy,0px) + var(--mw-ih,0px) - ${AE}*3))`]])],
    [d => ind(d) === "trait", q('[data-ind="trait"]', [[T + ">i", `height:${AE};background:${AT};transform:translate(var(--mw-ix,0px),calc(var(--mw-iy,0px) + var(--mw-ih,0px) - ${AE}))`]]) + q('[data-ind="trait"][data-pos="b"]', [[T + ">i", "transform:translate(var(--mw-ix,0px),var(--mw-iy,0px))"]])
      + `@media (min-width:761px){${q('[data-ind="trait"][data-pos="g"]', [[T + ">i", `width:${AE};height:var(--mw-ih,0px);transform:translate(calc(var(--mw-ix,0px) + var(--mw-iw,0px) - ${AE}),var(--mw-iy,0px))`]])}${q('[data-ind="trait"][data-pos="d"]', [[T + ">i", `width:${AE};height:var(--mw-ih,0px);transform:translate(var(--mw-ix,0px),var(--mw-iy,0px))`]])}}`],
    [garni, q("[data-icp]", [[B, "display:flex;align-items:center;gap:var(--mw-ig,.55em)"], [B + ">.mepw-x", "display:block;min-width:0"], [B + ">.mepw-ic", "flex:none;display:block;width:var(--mw-it,1.3em);height:var(--mw-it,1.3em)"], [B + ">.mepw-ic.g", "width:auto;height:auto;font-size:var(--mw-it,1.2em);line-height:1;font-style:normal"],
      [B + " .mepw-n", "margin-right:.55em;font-style:normal;font-variant-numeric:tabular-nums;opacity:.6"], [B + " .mepw-p", "display:block;margin-top:.15em;font-size:.72em;font-weight:400;line-height:1.3;opacity:.7"]])
      + q("[data-egal][data-icp]", [[B, "justify-content:center"]]) + q('[data-icp="h"]', [[B, "flex-direction:column;justify-content:center;text-align:center"]]) + q('[data-icp="d"]', [[B, "flex-direction:row-reverse;justify-content:space-between"]])
      + `${R}[data-icp="seul"]${B}>.mepw-ic+.mepw-x{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}`],
    [d => d.tr === "aucun", q('[data-tr="aucun"]', [[C + ".on", "animation:none"]])],
    [d => d.tr === "cote", `${R}[data-tr="cote"]${K}{overflow:hidden}`],
    [d => d.haut === "fixe", q('[data-haut="fixe"]', [[K, "box-sizing:border-box;height:var(--mw-hp,320px);flex:none;overflow:auto"]]) + q('[data-haut="fixe"]:is([data-pos="g"],[data-pos="d"])', [[K, "flex:1 1 auto"]]) + `${TEL}{${q('[data-haut="fixe"]', [[K, "height:var(--mw-hpm,var(--mw-hp,320px))"]])}}`],
    [d => d.nw, defile("[data-nw]")],
    [d => d.rt, `${R}[data-rt][data-pos]${B}{border-radius:${r_}}`],
    [d => tel(d) === "defile", `${TEL}{${defile('[data-tel="defile"]')}}`],
    [d => tel(d) === "pile", `${TEL}{${q('[data-tel="pile"]', [[T, "flex-direction:column;flex-wrap:nowrap;align-items:stretch"], [B, "flex:none"]])}}`],
    [d => tel(d) === "accordeon", `${TEL}{${q('[data-tel="accordeon"]', [["", "flex-direction:column;gap:var(--mw-gap,4px)"], [T + "," + R + '[data-tel="accordeon"]' + K, "display:contents"], [T + ">i", "display:none"], [B, `order:calc(var(--mw-i)*2);flex:none;text-align:left;margin:0;border-bottom:${LE}`],
      [B + ".on", `background:var(--mw-af,transparent);border-bottom-color:${AT}`], [C, "order:calc(var(--mw-i)*2 + 1);padding:var(--mw-cp,18px)"]])}}`],
  ];
  SELON.forEach(x => CSS_SELON.push(["onglets", x[0], x[1]]));
  Object.keys(ONG_PASSAGES).forEach(k => { if (ONG_PASSAGES[k][1]) CSS_SELON.push(["onglets", d => d.tr === k, `${R}[data-tr="${k}"]${C}.on{animation:mepw-ong-${k} var(--mw-td,.45s) cubic-bezier(.2,.8,.25,1) backwards}@keyframes mepw-ong-${k}{${ONG_PASSAGES[k][1]}}${CALME}{${R}[data-tr="${k}"]${C}.on{animation:none}}`]); });

  function pose(r) {                  // place ce qui glisse, sans le script du site (vignettes des styles)
    const t = r && r.querySelector(".mepw-ong-t"), b = t && t.querySelector("button.on"), i = t && t.querySelector(".mepw-ong-i"); if (b && i) [["x", b.offsetLeft], ["y", b.offsetTop], ["w", b.offsetWidth], ["h", b.offsetHeight]].forEach(x => i.style.setProperty("--mw-i" + x[0], x[1] + "px"));
  }

  /* ---------- le volet de droite ---------- */
  function entree(b, x) { return champSymbole("Symbole", b + ".ic", x.ic) + champ("Petite phrase", b + ".p", "sous le titre", null, true); }
  function presentation(d) {
    const cote = /^[gd]$/.test(pos(d)), I = ind(d), items = (d.items || []).filter(Boolean), k = arrivee(d, items);
    return groupe("w-ong", "Présentation", `${segs("Onglets", "a.pos", [["h", "⤒", "Au-dessus"], ["b", "⤓", "En dessous"], ["g", "⇤", "À gauche"], ["d", "⇥", "À droite"]], true)}
      ${cote ? num("Largeur des onglets", "a.ll", { min: 60, max: 500, u: "px" }) + segs("Rangés", "a.alv", [["", "En haut"], ["m", "Au milieu"], ["b", "En bas"], ["r", "Répartis"]], true) : segs("Alignement", "a.al", TROIS) + coche("a.egal", "Onglets de même largeur, sur toute la ligne") + coche("a.nw", "Toujours sur une ligne, qui défile s'il le faut", false, true)}
      ${choix("Hauteur", "a.haut", [["", "Celle de l'onglet montré"], ["max", "La même pour tous, celle du plus haut"], ["fixe", "Choisie : ce qui dépasse défile"]], true)}${d.haut === "fixe" ? num("Hauteur", "a.hp", { min: 60, max: 1200, u: "px", ph: 320 }) + num("Hauteur, téléphone", "a.hpm", { min: 60, max: 1200, u: "px", suit: ["a.hp", 320], aide: "Vide : comme sur ordinateur" }) : d.haut === "max" || d.suit === true ? "" : coche("a.pousse", "Un onglet plus haut pousse ce qui est dessous")}
      ${choix("Au téléphone", "a.tel", [["", "Ils passent à la ligne"], ["defile", "Une ligne qui défile au doigt"], ["pile", "L'un sous l'autre"], ["accordeon", "En accordéon"]], true)}
      ${num("Écart", "a.gap", { min: -40, max: 80, u: "px" })}${num("Marge ↔", "a.px", { min: 0, max: 80, u: "px" })}${num("Marge ↕", "a.py", { min: 0, max: 60, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 60, u: "px" })}${d.rayon ? coche("a.rt", "Arrondir les quatre coins", false, true) : ""}`)
    + groupe("w-ongt", "Dans chaque onglet", `${choix("Numéros", "a.num", MN_NUMEROS, true)}${items.some(x => x.ic) ? segs("Symbole", "a.icp", [["", "⇤", "Devant le titre"], ["h", "⤒", "Au-dessus du titre"], ["d", "⇥", "Après le titre"], ["seul", "Seul", "Sans le titre, qui paraît en passant la souris"]], true) + num("Taille du symbole", "a.ict", { min: 8, max: 160, u: "px" }) + num("Écart du symbole", "a.ig", { min: 0, max: 60, u: "px" }) : ""}
      <div class="outils">${bouton("ongSymboles", items.some(x => x.ic) ? "Retirer les symboles" : "Un symbole dans chacun")}</div><p class="petit">Le symbole et la petite phrase de chaque onglet se choisissent dans la liste, plus haut.</p>
      ${sous("Texte")}${num("Taille", "a.tt", { min: 9, max: 80, u: "px" })}${choix("Graisse", "a.tg", GRAISSES)}${couleur("Couleur", "a.tc")}${couleur("Fond", "a.tf")}`)
    + groupe("w-ongc", "Onglet choisi", `${choix("Ce qui le montre", "a.ind", ONG_IND, true)}${couleur("Couleur", "a.ac")}${I && I !== "fond" ? "" : couleur("Fond", "a.af")}${I === "fond" ? "" : couleur(I === "point" ? "Point" : I === "cadre" ? "Cadre" : "Trait", "a.at") + num("Épaisseur", "a.ae", { min: 0, max: 20, u: "px" })}
      ${I ? num("Durée", "a.idu", { min: 0, max: 2000, pas: 20, u: "ms", ph: 380 }) + choix("Allure", "a.ie", ONG_COURBES) : ""}
      ${sous("Passage d'un onglet à l'autre")}${choix("Le contenu", "a.tr", Object.keys(ONG_PASSAGES).map(x => [x, ONG_PASSAGES[x][0]]), true)}${ONG_PASSAGES[d.tr] && ONG_PASSAGES[d.tr][1] ? num("Durée", "a.td", { min: 80, max: 2500, pas: 20, u: "ms", ph: 450 }) : ""}<div class="outils">${bouton("ongVoir", "▶ Voir")}</div>
      ${sous("Comportement")}${I || items.length ? rang_("Ouvert à l'arrivée", `<select data-ong-dep>${items.map((x, i) => `<option value="${i}"${i === k ? " selected" : ""}>${esc(x.t || "n° " + (i + 1))}</option>`).join("")}</select>`) : ""}
      ${num("Passe au suivant après", "a.auto", { min: 0, max: 60, u: "s", ph: "jamais", aide: "S'arrête dès qu'on clique sur un onglet, et tant que la souris est dessus" })}${coche("a.surv", "S'ouvre dès que la souris passe dessus")}${coche("a.liens", "Chaque onglet a son adresse, pour un bouton ou un lien", false, true)}
      ${d.liens ? `<p class="petit">À donner à un bouton, un lien ou un menu : ${items.map((x, i) => `<b>#${esc(slug(x.t) || "onglet-" + (i + 1))}</b>`).join(", ")}.</p>` : ""}`)
    + groupe("w-ongp", "Barre et panneau", `${sous("Ligne de séparation")}${num("Épaisseur", "a.le", { min: 0, max: 12, u: "px" })}${couleur("Couleur", "a.lc")}
      ${sous("Contenu")}${num("Taille du texte", "a.ct", { min: 9, max: 40, u: "px" })}${couleur("Couleur", "a.cc")}${couleur("Fond", "a.cf")}${num("Marge intérieure", "a.cp", { min: 0, max: 120, u: "px" })}`);
  }
  const rang_ = (l, c) => `<div class="rang"><label>${l}</label>${c}</div>`;
  const FAITS = {
    ongSymboles: () => { const l = Zones.entrees(ajout()), a = l.some(x => x.ic); l.forEach((x, i) => { if (a) delete x.ic; else x.ic = symbolePour(x.t, i); }); rendu(); valide(); peint(); },
    ongVoir: () => { const M = sel, n = Zones.entrees(ajoutDe(M)).length, r = Zones.coque(M), k = Math.max(0, Zones.ouverte(M)); if (!r || !r.__mwVa || n < 2) return; doc.documentElement.classList.add("mep-passe"); r.__mwVa((k + 1) % n); setTimeout(() => { if (r.isConnected) r.__mwVa(k); setTimeout(() => doc.documentElement.classList.remove("mep-passe"), 900); }, 1100); },
  };
  function branche() { const c = panneau.querySelector("[data-ong-dep]"); if (c) c.addEventListener("change", () => { Zones.entrees(ajout()).forEach((x, i) => { if (i === +c.value && i) x.dep = true; else delete x.dep; }); rendu(); valide(); peint(); }); }
  return { attrs, vars, rang, titre, numero, adresse: adresse_, bulle, fin, pos, arrivee, garni, ind, entree, presentation, branche, pose, FAITS };
})();
