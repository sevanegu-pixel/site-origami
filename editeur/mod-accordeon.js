/* Origami Atelier : ce que l'accordéon sait faire en plus. Comme pour les onglets (mod-onglets.js), rien ne s'écrit dans la page tant qu'on ne s'en sert pas.
     num, x.ic, x.p, icp, ict, ig   numéros, symbole et petite phrase de chaque titre, comme dans les onglets        al  l'alignement des titres (center, right)
     signe  en plus de chevron, fleche, aucun : ceux d'ACC_SIGNES, ou « perso » (s0 fermé, s1 ouvert, sr de combien il tourne)
     ouv  comment un volet s'ouvre : deroule (il se déroule, et se referme, peu à peu), aucun     od  sa durée (ms)     tr  ce que fait son contenu (ACC_PASSAGES)
     sens h : les volets côte à côte, leurs titres debout (hh leur hauteur, lt la largeur d'un titre) ; au téléphone, l'un sous l'autre
     cols  sur plusieurs colonnes         liens  chaque volet a son adresse (#son-titre)
   Le script (vivant.js, accordeon) déroule les volets et suit les adresses. */
"use strict";
const ACC_SIGNES = { croix: ["+ qui tourne en ×", "+", "+", 45], va: ["Flèche →", "→", "→", 90], plein: ["Triangle ▸", "▸", "▸", 90], rond: ["Rond ○ ●", "○", "●", 0], carre: ["Carré □ ■", "□", "■", 0], etoile: ["Étoile ☆ ★", "☆", "★", 72], losange: ["Losange ◇ ◆", "◇", "◆", 90], main: ["Main ☞", "☞", "☞", 90], crochets: ["[+] [−]", "[+]", "[−]", 0], mots: ["Lire, Fermer", "Lire", "Fermer", 0] };
const ACC_PASSAGES = ["", "aucun", "glisse", "monte", "tombe", "zoom", "flou", "store", "biais", "rond", "page"];

const AccordeonPlus = (() => {
  const dans = (l, v) => l.includes(v) ? v : "";
  const libre = d => ACC_SIGNES.hasOwnProperty(d.signe) ? ACC_SIGNES[d.signe].slice(1) : d.signe === "perso" ? [d.s0 || "+", d.s1 || d.s0 || "−", +d.sr || 0] : null;
  const signes = d => { const s = libre(d); return s ? attr("data-s0", s[0]) + attr("data-s1", s[1]) : ""; };
  const signe = d => libre(d) ? "libre" : /^(chevron|fleche|aucun)$/.test(d.signe) ? d.signe : "plus";
  const garni = d => OngletsPlus.garni(d);
  const attrs = d => (d.sens === "h" ? ' data-sens="h"' : d.cols > 1 ? " data-cols" : "") + attr("data-ouv", dans(["deroule", "aucun"], d.ouv)) + (d.ouv === "deroule" && d.od ? attr("data-od", bornes(d.od, 60, 3000, 380)) : "") + attr("data-tr", dans(ACC_PASSAGES, d.tr)) + (garni(d) ? attr("data-icp", dans(["h", "d"], d.icp) || "g") : "") + attr("data-al", dans(["center", "right"], d.al));
  const vars = d => { const s = libre(d); return { "--mw-sr": s && s[2] ? s[2] + "deg" : null, "--mw-st": px(d.st), "--mw-it": garni(d) ? px(d.ict) : null, "--mw-ig": garni(d) ? px(d.ig) : null, "--mw-hh": d.sens === "h" ? px(d.hh) : null, "--mw-lt": d.sens === "h" ? px(d.lt) : null, "--mw-cn": d.sens !== "h" && d.cols > 1 ? bornes(d.cols, 2, 4, 2) : null }; };

  const R = "mep-a .mepw-acc", D = ">details", S = D + ">summary", X = S + ">span", I = S + ">i", C = D + ">.mepw-acc-c", TEL = "@media (max-width:760px)", CALME = "@media (prefers-reduced-motion:reduce)";
  const q = (a, l) => l.map(([x, r]) => `${R}${a}${x}{${r}}`).join("");
  [
    [d => !!libre(d), q('[data-signe="libre"]', [[I, "width:auto;min-width:1em;transform:none"], [I + "::before", "content:attr(data-s0)"], [D + "[open]>summary>i::before", "content:attr(data-s1)"], [D + "[open]>summary>i", "transform:rotate(var(--mw-sr,0deg))"]])],
    [d => d.st, `${R}${I}{font-size:var(--mw-st)}`],
    [d => dans(["center", "right"], d.al), q("[data-al]", [[X, "flex:1 1 auto"]]) + q('[data-al="center"]', [[X, "text-align:center"]]) + q('[data-al="right"]', [[X, "text-align:right"]])],
    [garni, q("[data-icp]", [[X, "display:flex;align-items:center;gap:var(--mw-ig,.7em);flex:1 1 auto;min-width:0"], [X + ">.mepw-x", "display:block;min-width:0"], [X + ">.mepw-ic", "flex:none;display:block;width:var(--mw-it,1.4em);height:var(--mw-it,1.4em)"], [X + ">.mepw-ic.g", "width:auto;height:auto;font-size:var(--mw-it,1.3em);line-height:1;font-style:normal"],
      [X + " .mepw-n", "margin-right:.7em;font-style:normal;font-variant-numeric:tabular-nums;opacity:.6"], [X + " .mepw-p", "display:block;margin-top:.2em;font-size:.76em;font-weight:400;line-height:1.35;opacity:.7"]])
      + q('[data-icp="h"]', [[X, "flex-direction:column;align-items:flex-start"]]) + q('[data-icp="h"][data-al="center"]', [[X, "align-items:center"]]) + q('[data-icp="d"]', [[X, "flex-direction:row-reverse;justify-content:space-between"]]) + q('[data-al="center"]:not([data-icp="h"])', [[X, "justify-content:center"]])],
    [d => d.ouv === "aucun", `${R}[data-ouv="aucun"]${D}[open]>.mepw-acc-c{animation:none}`],
    [d => d.ouv === "deroule", (F => `${R}[data-signe="plus"]${F}>i::before{content:"+"}${R}[data-signe="chevron"]${F}>i{transform:rotate(90deg)}${R}[data-signe="fleche"]${F}>i{transform:none}${R}[data-signe="libre"]${F}>i{transform:none}${R}[data-signe="libre"]${F}>i::before{content:attr(data-s0)}`)(D + "[open].mepw-ferme>summary")],
    [d => d.sens !== "h" && d.cols > 1, q("[data-cols]", [["", "display:grid;grid-template-columns:repeat(var(--mw-cn,2),minmax(0,1fr));align-items:start"]]) + `${TEL}{${R}[data-cols]{grid-template-columns:minmax(0,1fr)}}`],
    [d => d.sens === "h", `@media (min-width:761px){${q('[data-sens="h"]', [["", "flex-direction:row;align-items:stretch;height:var(--mw-hh,360px)"], [D, "position:relative;box-sizing:border-box;flex:0 0 var(--mw-lt,64px);min-width:0"], [D + "[open]", "flex:1 1 0"],
      [S, "position:absolute;left:0;top:0;bottom:0;width:var(--mw-lt,64px);box-sizing:border-box;padding:var(--mw-px,16px) 0;writing-mode:vertical-rl;justify-content:space-between"], [X, "transform:rotate(180deg)"], [C, "box-sizing:border-box;height:100%;margin-left:var(--mw-lt,64px);padding:var(--mw-px,16px);overflow:auto"]])}}`],
  ].forEach(x => CSS_SELON.push(["accordeon", x[0], x[1]]));
  ACC_PASSAGES.forEach(k => { if (!k) return; CSS_SELON.push(["accordeon", d => d.tr === k, k === "aucun" ? `${R}[data-tr="aucun"]${D}[open]>.mepw-acc-c{animation:none}` : `${R}[data-tr="${k}"]${D}[open]>.mepw-acc-c{animation:mepw-acc-${k} .5s cubic-bezier(.2,.8,.25,1) backwards}@keyframes mepw-acc-${k}{${ONG_PASSAGES[k][1]}}${CALME}{${R}[data-tr="${k}"]${D}[open]>.mepw-acc-c{animation:none}}`]); });

  const FAITS = { accSymboles: () => OngletsPlus.FAITS.ongSymboles() };
  function presentation(d) {
    const items = (d.items || []).filter(Boolean), h = d.sens === "h";
    return groupe("w-acc", "Présentation", `${segs("Volets", "a.sens", [["", "L'un sous l'autre"], ["h", "Côte à côte"]], true)}${h ? num("Hauteur", "a.hh", { min: 120, max: 900, u: "px", ph: 360 }) + num("Largeur d'un titre", "a.lt", { min: 30, max: 200, u: "px", ph: 64 }) + `<p class="petit">Au téléphone, ils passent l'un sous l'autre.</p>` : num("Colonnes", "a.cols", { min: 1, max: 4, ph: 1 })}
      ${coche("a.un", "Un seul volet ouvert à la fois")}${h || d.suit === true ? "" : coche("a.pousse", "Un volet qui s'ouvre pousse ce qui est dessous")}${num("Écart entre les volets", "a.gap", { min: 0, max: 60, u: "px" })}
      ${num("Marge ↔", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕", "a.py", { min: 0, max: 60, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 60, u: "px" })}
      ${sous("Signe")}${choix("Dessin", "a.signe", [["", "+ et −"], ["chevron", "Chevron ›"], ["fleche", "Triangle ▾"]].concat(Object.keys(ACC_SIGNES).map(k => [k, ACC_SIGNES[k][0]]), [["perso", "À moi…"], ["aucun", "Aucun"]]), true)}${d.signe === "perso" ? champ("Volet fermé", "a.s0", "+") + champ("Volet ouvert", "a.s1", "−") + num("Tourne de", "a.sr", { min: -360, max: 360, u: "°" }) : ""}${d.signe === "aucun" ? "" : segs("Côté", "a.cote", [["g", "⇤ À gauche"], ["d", "À droite ⇥"]]) + num("Taille", "a.st", { min: 8, max: 80, u: "px" }, true) + couleur("Couleur", "a.sc")}
      ${sous("Ouverture")}${choix("Le volet", "a.ouv", [["", "S'ouvre d'un coup, son contenu paraît en fondu"], ["deroule", "Se déroule, et se referme peu à peu"], ["aucun", "D'un coup, sans rien"]], true)}${d.ouv === "deroule" ? num("Durée", "a.od", { min: 60, max: 3000, pas: 20, u: "ms", ph: 380 }) : ""}${d.ouv === "aucun" ? "" : choix("Son contenu", "a.tr", ACC_PASSAGES.map(k => [k, k ? ONG_PASSAGES[k][0] : "Fondu"]), true)}
      ${coche("a.liens", "Chaque volet a son adresse, pour un bouton ou un lien", false, true)}${d.liens ? `<p class="petit">À donner à un bouton, un lien ou un menu : ${items.map((x, i) => `<b>#${esc(slug(x.t) || "volet-" + (i + 1))}</b>`).join(", ")}.</p>` : ""}`)
    + groupe("w-acct", "Titres, textes et traits", `${choix("Numéros", "a.num", MN_NUMEROS, true)}${items.some(x => x.ic) ? segs("Symbole", "a.icp", [["", "⇤", "Devant le titre"], ["h", "⤒", "Au-dessus du titre"], ["d", "⇥", "Après le titre"]], true) + num("Taille du symbole", "a.ict", { min: 8, max: 160, u: "px" }) + num("Écart du symbole", "a.ig", { min: 0, max: 60, u: "px" }) : ""}
      <div class="outils">${bouton("accSymboles", items.some(x => x.ic) ? "Retirer les symboles" : "Un symbole dans chacun")}</div>
      ${sous("Titres")}${segs("Alignement", "a.al", TEXTE3, true)}${num("Taille", "a.tt", { min: 9, max: 90, u: "px" })}${choix("Graisse", "a.tg", GRAISSES)}${couleur("Couleur", "a.tc")}${couleur("Fond", "a.tf")}${couleur("Fond au survol", "a.ts")}
      ${sous("Textes")}${num("Taille", "a.ct", { min: 9, max: 40, u: "px" })}${couleur("Couleur", "a.cc")}${couleur("Fond des volets", "a.cf")}
      ${sous("Traits")}${num("Épaisseur", "a.be", { min: 0, max: 10, u: "px" })}${couleur("Couleur", "a.bc")}${coche("a.traits", "Seulement un trait sous chaque volet")}`);
  }
  const adresse_ = (x, i, d) => d.liens ? attr("data-h", slug(x.t) || "volet-" + (i + 1)) : "";
  return { signe, signes, attrs, vars, titre: OngletsPlus.titre, adresse: adresse_, presentation, FAITS };
})();
