/* Origami Atelier : l'allure des formulaires du créateur (formulaires.js) : leurs règles CSS.
   Deux feuilles : CSS_ELEMENTS.formulairefx, la même pour tous, qui ne connaît que des variables, avec ses morceaux (formulairefxc les choix,
   fxn les nombres et les notes, fxd le fichier et les textes, fxe les étapes), pris seulement par les formulaires qui en ont (morceaux) ; et celle
   que chaque formulaire ajoute (css), qui leur donne ses valeurs et dessine ses formes. Un champ, une case, une étiquette, un bouton se peignent tous de la même façon :
   --xf le fond, --xb le contour, --xe son épaisseur, --xr l'arrondi, --xt le texte. Un état (souris dessus, en cours, rempli, à corriger, juste)
   ne fait que changer ces variables : une forme se dessine donc une fois, et ses couleurs suivent.
   Une forme tordue ou dessinée à la main se peint dans le <i class="mepw-fo"> que formulaires.js glisse derrière le contenu : ::before le
   fond, ::after le contour. */
"use strict";
const FormuAllure = (() => {
  const F = "mep-a .mepw-form.mepw-fx", HF = "html:not(.mep-edit) " + F, { alea, surCouleur, clarte } = Formu;
  const svgUri = (w, h, dedans, plus) => `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'${plus == null ? " preserveAspectRatio='none'" : plus}>${dedans}</svg>`.replace(/%/g, "%25").replace(/#/g, "%23").replace(/</g, "%3C").replace(/>/g, "%3E")}")`;
  const d1 = v => +v.toFixed(1), masque = v => `--xmq:${v};-webkit-mask:var(--xmq);mask:var(--xmq)`;      // le dessin, une fois ; les deux écritures de « mask » le reprennent

  /* ---------- les formes : [nom, réglages qu'elle a : a amplitude, g tirage, t sorte de trait, r arrondi, d fond décalé] ---------- */
  const FORMES = {
    "": ["Boîte", "tr"], pilule: ["Pilule", "t"], dessous: ["Trait dessous", "tr"], gauche: ["Trait à gauche", "t"], hb: ["Traits haut et bas", "t"], vague: ["Trait ondulé", "a"], souligne: ["Trait à la main", "ag"],
    crochets: ["Crochets", "a"], coins: ["Coins", "a"], bancal: ["Bancal", "agd"], penche: ["Penché", "ad"], biseau: ["Coins coupés", "ad"], souple: ["Souple", "tag"], galet: ["Galet", "tag"],
    main: ["Dessiné à la main", "agd"], croquis: ["Croquis", "agd"], feutre: ["Surligné au feutre", "ag"], aucune: ["Fond seul", "r"],
  };
  const TRAITS = [["", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"]];
  const NB = 4;                       // quatre dessins différents, à tour de rôle : deux champs voisins ne sont pas des copies

  function ruban(r, T, e, a, n, libre) {      // un trait de plume dans une bande de 100 × T, étirée à la largeur voulue : deux bords qui ondulent, donc une épaisseur qui vit
    const P = Array.from({ length: n + 1 }, (_, i) => { const x = i / n * 100, bout = i === 0 || i === n; return [d1(bout ? x : x + (r() - 0.5) * 60 / n), T / 2 + (r() - 0.5) * 2 * a, e / 2 * (bout && libre ? 0.35 : 0.72 + r() * 0.6)]; });
    const bord = (L, s) => { let t = ""; for (let i = 1; i < L.length; i++) { const A = L[i], m = i < L.length - 1 ? [(A[0] + L[i + 1][0]) / 2, (A[1] + s * A[2] + L[i + 1][1] + s * L[i + 1][2]) / 2] : null; t += m ? `Q${A[0]} ${d1(A[1] + s * A[2])} ${d1(m[0])} ${d1(m[1])}` : `L${A[0]} ${d1(A[1] + s * A[2])}`; } return t; };
    const R = P.slice().reverse();
    return `M${P[0][0]} ${d1(P[0][1] - P[0][2])}${bord(P, -1)}L${R[0][0]} ${d1(R[0][1] + R[0][2])}${bord(R, 1)}z`;
  }
  const tourne = p => p.replace(/(-?[\d.]+) (-?[\d.]+)/g, "$2 $1");      // le même trait, debout
  function bandes(r, o) {             // les quatre traits d'un cadre, en couches de masque ; o.p : ce qu'ils dépassent aux coins, o.m : la marge laissée autour pour cela
    const { T, e, a, n, p, m } = o, d = d1(T / 2 + m - p), L = d1(2 * d), q = Math.max(2, Math.round(n / 3)), loin = m ? `calc(100% - ${m}px)` : "100%", trait = k => ruban(r, T, e, a, k, true);
    const couche = debout => svgUri(debout ? T : 100, debout ? 100 : T, `<path d='${debout ? tourne(trait(q)) : trait(n)}'/>`), h = y => `${couche()} ${d}px ${y}/calc(100% - ${L}px) ${T}px no-repeat`, v = x => `${couche(1)} ${x} ${d}px/${T}px calc(100% - ${L}px) no-repeat`;
    return [h(m + "px"), v(loin), h(loin), v(m + "px")];
  }
  /* forme(sel, f, o) : les règles qui donnent cette forme ; sel(k) : le sélecteur (k = 0 : tous, 1 à 4 : chaque dessin), o : { a amplitude, g tirage,
     t sorte de trait, e épaisseur du contour, petit : une case à cocher, seul : un objet seul (le bouton), dx, dy : le fond décalé } */
  function forme(sel, f, o) {
    const S = sel(0), A = o.a == null || o.a === "" ? null : +o.a, e = o.e == null ? 1 : +o.e, B = o.t || "solid", vs = o.seul ? [0] : Array.from({ length: NB }, (_, k) => k + 1), g = +o.g || 1, petit = o.petit;
    const bord = (w, r) => `${S}{border:0 ${B} var(--xb);border-width:${w};border-radius:${r}}`, tout = "var(--xe)";
    if (!f) return o.t ? `${S}{border-style:${B}}` : "";
    if (f === "aucune") return `${S}{border-width:0}`;
    if (f === "pilule") return `${S}{border-style:${B};border-radius:${petit ? "999px" : "calc(.65em + var(--xpy,10px) + var(--xe))"}}`;
    if (f === "rond") return `${S}{border-style:${B};border-radius:50%}`;
    if (f === "dessous") return bord(`0 0 ${tout}`, "var(--xr) var(--xr) 0 0");
    if (f === "gauche") return bord(`0 0 0 ${tout}`, "0");
    if (f === "hb") return bord(`${tout} 0`, "0");
    if (f === "souple" || f === "galet") {
      const a = (A == null ? 6 : A) / 6, k = petit ? 0.28 : 1;
      return `${S}{border-style:${B}}` + vs.map(v => { const r = alea(g * 31 + v * 7), x = (m, p) => Math.round((m + r() * p) * (f === "souple" ? 1 : a) * k) + "px", court = () => Math.round((6 + r() * 12) * a * k) + "px", long = () => Math.round((150 + r() * 110) * k) + "px";
        return `${sel(v)}{border-radius:${f === "souple" ? (v % 2 ? `${long()} ${court()} ${long()} ${court()}/${court()} ${long()} ${court()} ${long()}` : `${court()} ${long()} ${court()} ${long()}/${long()} ${court()} ${long()} ${court()}`) : `${x(14, 20)} ${x(8, 22)} ${x(16, 20)} ${x(8, 24)}/${x(10, 20)} ${x(16, 20)} ${x(8, 22)} ${x(14, 20)}`}}`; }).join("");
    }
    /* le reste se dessine dans .mepw-fo : ::before le fond, ::after le contour */
    const av = k => `${sel(k)}>.mepw-fo::before`, ap = k => `${sel(k)}>.mepw-fo::after`, dec = o.dx || o.dy ? `transform:translate(${+o.dx || 0}px,${+o.dy || 0}px);` : "";
    const socle = `${S}{--xod:0px;background:none;border:0;border-radius:0}${av(0)},${ap(0)}{content:"";position:absolute;inset:0;transition:background-color .2s,transform .2s}${av(0)}{${dec}background-color:var(--xf)}${ap(0)}{background-color:var(--xb)}`;
    if (f === "vague") {
      const a = A == null ? 3 : A, T = d1(a * 2 + e + 1), l = Math.max(10, a * 7), m = T / 2;
      return socle + `${ap(0)}{inset:auto 0 0;height:${T}px;${masque(`${svgUri(l, T, `<path d='M-${l / 4} ${m}Q0 ${d1(m - 2 * a)} ${l / 4} ${m}T${l * 0.75} ${m}T${l * 1.25} ${m}' fill='none' stroke='#000' stroke-width='${Math.max(0.5, e)}'/>`, ` width='${l}' height='${T}'`)} 0 0/${l}px ${T}px repeat-x`)}}`;
    }
    if (f === "souligne") {
      const a = A == null ? 1.5 : A / 2, T = Math.ceil(a * 2 + e * 1.4 + 1);
      return socle + `${ap(0)}{inset:auto 0 0;height:${T}px}` + vs.map(v => `${ap(v)}{${masque(`${svgUri(100, T, `<path d='${ruban(alea(g * 53 + v * 17), T, e, a, petit ? 3 : 7, true)}'/>`)} 0 0/100% 100% no-repeat`)}}`).join("");
    }
    if (f === "feutre") {             // une bande de feutre : deux bords longs à peine ondulés, deux bouts déchirés
      const a = (A == null ? 4 : A) / (petit ? 2 : 1);
      return socle + `${ap(0)}{display:none}` + vs.map(v => { const r = alea(g * 71 + v * 29), h = (y, s) => Array.from({ length: 6 }, (_, i) => [s > 0 ? i * 19.5 + 1 : 98.5 - i * 19.5, d1(y + (r() - 0.5) * a * 1.6)]), bout = (x, s) => Array.from({ length: 5 }, (_, i) => [d1(x + (i % 2 ? -1 : 1) * r() * 0.9 * s), (s > 0 ? 12 : 88) + (s > 0 ? 1 : -1) * i * 19]);
        return `${av(v)}{${masque(`${svgUri(100, 100, `<path d='M${h(3 + a / 2, 1).concat(bout(98.9, 1), h(97 - a / 2, -1), bout(1.1, -1)).map(p => p.join(" ")).join("L")}z'/>`)} 0 0/100% 100% no-repeat`)}}`; }).join("");
    }
    if (f === "crochets" || f === "coins") {
      const l = Math.max(2, A == null ? (petit ? 5 : 9) : A * (petit ? 0.8 : 2)) + "px", c = "linear-gradient(var(--xb),var(--xb))", u = [], coin = (x, y) => u.push(`${c} ${x} ${y}/${l} var(--xe) no-repeat`, `${c} ${x} ${y}/var(--xe) ${f === "coins" ? l : "100%"} no-repeat`);
      coin("0", "0"); coin("100%", "100%"); coin("0", "100%"); coin("100%", "0");
      return socle + `${ap(0)}{background:${(f === "crochets" ? u.filter((x, i) => i % 2 === 0 || i < 4) : u).join(",")}}`;
    }
    if (f === "main" || f === "croquis") {
      const a = (A == null ? 3 : A) / 3 * (petit ? 0.6 : 1.1), ep = Math.max(0.8, e), T = Math.ceil(a * 2 + ep * 1.5 + 1), dep = f === "croquis" ? (petit ? 3 : 7) : 0.8, marge = d1(Math.max(0, dep - T / 2)), n = petit ? 3 : 7;
      const tour = r => bandes(r, { T, e: ep, a, n, p: dep, m: marge });
      return socle + `${ap(0)}{inset:-${d1(T / 2 - ep / 2 + marge)}px}${av(0)}{inset:${d1(ep / 2)}px}`
        + vs.map(v => { const r = alea(g * 97 + v * 41), c = () => d1(r() * a * 1.3), M = tour(r).concat(f === "croquis" ? tour(r) : []);
          return `${ap(v)}{${masque(M.join(","))}}${av(v)}{clip-path:polygon(${c()}px ${c()}px,calc(100% - ${c()}px) ${c()}px,calc(100% - ${c()}px) calc(100% - ${c()}px),${c()}px calc(100% - ${c()}px))}`; }).join("");
    }
    /* un polygone, et le même rentré de l'épaisseur du trait : le contour est ce qui reste entre les deux */
    const poly = (L, x) => L.map(([gx, x0, kx, gy, y0, ky]) => `${axe(gx, x0, kx, x)} ${axe(gy, y0, ky, x)}`).join(",");
    const axe = (loin, v, k, x) => { const u = x ? `${k === 1 ? "" : k + "*"}var(--xe)` : ""; return loin ? (v || u ? `calc(100%${v ? ` - ${v}px` : ""}${u ? ` - ${u}` : ""})` : "100%") : u ? (v ? `calc(${v}px + ${u})` : `calc(${u})`) : v ? v + "px" : "0px"; };
    const regle = (k, L) => `${av(k)}{clip-path:polygon(${poly(L)})}` + (e ? `${ap(k)}{clip-path:polygon(evenodd,${poly(L)},${poly([L[0]])},${poly(L, 1)},${poly([L[0]], 1)})}` : "");
    const vide = e ? "" : `${ap(0)}{display:none}`;
    if (f === "penche") { const k = A == null ? (petit ? 3 : 10) : A * (petit ? 0.6 : 2); return socle + vide + regle(0, [[0, k, 0.76, 0, 0, 1], [1, 0, 1.3, 0, 0, 1], [1, k, 0.76, 1, 0, 1], [0, 0, 1.3, 1, 0, 1]]); }
    if (f === "biseau") { const k = A == null ? (petit ? 4 : 9) : A * (petit ? 0.8 : 2), q = 0.41; return socle + vide + regle(0, [[0, k, q, 0, 0, 1], [1, k, q, 0, 0, 1], [1, 0, 1, 0, k, q], [1, 0, 1, 1, k, q], [1, k, q, 1, 0, 1], [0, k, q, 1, 0, 1], [0, 0, 1, 1, k, q], [0, 0, 1, 0, k, q]]); }
    const a = (A == null ? 5 : A) * (petit ? 0.5 : 1);      // bancal
    return socle + vide + vs.map(v => { const r = alea(g * 13 + v * 59), c = () => d1(a * (r() < 0.45 ? r() * 0.3 : 0.55 + r() * 0.45)); return regle(v, [[0, c(), 1, 0, c(), 1], [1, c(), 1, 0, c(), 1], [1, c(), 1, 1, c(), 1], [0, c(), 1, 1, c(), 1]]); }).join("");
  }

  /* ---------- la feuille commune ---------- */
  const BAS = `${F} .mepw-cx:focus-within`, VAG = svgUri(16, 6, "<path d='M-4 3Q0 -2 4 3T12 3T20 3' fill='none' stroke='#000' stroke-width='1.4'/>", " width='16' height='6'"), ZIG = svgUri(12, 7, "<path d='M0 6L6 1L12 6' fill='none' stroke='#000' stroke-width='1.3'/>", " width='12' height='7'");
  CSS_ELEMENTS.formulairefx = `${F}{--xgx:14px;--xgy:14px;--xlg:6px;--xlt:.9em;--xob:#e0662b;--xat:.82em;--xf:#fff;--xt:#0b0a10;--xb:#0b0a1040;--xe:1px;--xr:4px;--xpy:10px;--xpx:13px;--xx:var(--mep-c3,#9781ff);--xmm:#e0662b;--xmo:#2f9e6b;`
    + `--xot:20px;--xof:var(--xf);--xoc:var(--xb);--xoe:var(--xe);--xor:min(var(--xr),5px);--xon:var(--xx);--xonb:var(--xon);--xos:#0b0a10;--xog:8px;--xrh:6px;--xrt:22px;--xrf:color-mix(in srgb,currentColor 25%,transparent);--xrc:var(--xx);--xrb:var(--xx);--xnt:30px;--xng:4px;--xnf:color-mix(in srgb,currentColor 25%,transparent);--xno:var(--xx);`
    + `--xtb:var(--xt);--xbf:var(--mep-c3,#9781ff);--xbc:#0b0a10;--xbe:0px;--xbb:currentColor;--xbr:4px;--xbp:12px;--xbx:calc(var(--xbp)*2.2);--xef:color-mix(in srgb,currentColor 25%,transparent);--xeo:var(--xx);--xet:28px}`
    + `${F} [hidden]{display:none!important}${F} .mepw-nv{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}${F} .mepw-corps{display:block}${F}.mepw-fait .mepw-corps{display:none}`
    + `${F} .mepw-champs{display:flex;flex-wrap:wrap;align-items:flex-start;gap:var(--xgy) var(--xgx)}${F} .mepw-ch{--wi:var(--w,1);position:relative;display:flex;flex-direction:column;gap:var(--xlg);width:calc((100% + var(--xgx))*var(--wi) - var(--xgx) - .02px);min-width:0;margin:0;padding:0;border:0}${F} .mepw-ch[data-t="cache"]{display:none}`
    + `@media ${TAB_ICI}{${F} .mepw-ch{--wi:var(--wt,var(--w,1))}}@media (max-width:760px){${F} .mepw-ch{--wi:var(--wm,1)}}${F} .mepw-ch a,${F} .mepw-pas-d a{text-decoration:underline;text-underline-offset:.15em}`
    // les intitulés, l'aide, les mots d'erreur
    + `${F} .mepw-lab{display:block;width:auto;margin:0;padding:0;font:inherit;font-family:var(--xlf,inherit);font-size:var(--xlt);font-weight:var(--xlw,inherit);font-style:var(--xli,inherit);line-height:1.3;letter-spacing:var(--xls,inherit);text-transform:var(--xlm,none);text-align:var(--xla,inherit);color:var(--xlc,inherit);transition:color .2s}${F} .mepw-lab .mepw-ob{font-weight:inherit;color:var(--xob)}${F} .mepw-fac{font-style:normal;font-size:.88em;opacity:.65}`
    + `${F} .mepw-aide,${F} .mepw-mal,${F} .mepw-cpt{display:block;margin:0;font-size:var(--xat);line-height:1.35}${F} .mepw-aide{color:var(--xac,inherit);opacity:var(--xao,.75)}${F} .mepw-mal{color:var(--xmm);animation:mepw-fondu .2s}${F} .mepw-cpt{text-align:right;opacity:.65}${F} .mepw-cpt.trop{color:var(--xmm);opacity:1}`
    + `${F} .mepw-lp-g{display:grid;grid-template-columns:var(--xll,30%) minmax(0,1fr);column-gap:1em}${F} .mepw-lp-g>*{grid-column:2;min-width:0}${F} .mepw-lp-g>.mepw-lab{grid-column:1;grid-row:1;padding-top:calc(var(--xpy) + var(--xe))}${F} .mepw-lp-g:is([data-t="radio"],[data-t="cases"],[data-t="images"],[data-t="note"],[data-t="echelle"],[data-t="curseur"])>.mepw-lab{padding-top:.15em}`
    + `@media (max-width:760px){${F} .mepw-lp-g{display:flex}${F} .mepw-lp-g>.mepw-lab{padding-top:0}}`
    // un intitulé posé dans le champ (flot) ou sur son bord : il monte quand on écrit
    + `${F} :is(.mepw-lp-flot,.mepw-lp-bord)>.mepw-lab{position:absolute;z-index:2;left:var(--xil,calc(var(--xpx) + var(--xe)));max-width:calc(100% - 2*var(--xpx));overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--xfs,1em);line-height:1.3;color:var(--xlc,var(--xt));opacity:.8;pointer-events:none;transform-origin:0 50%;transition:transform .18s,color .18s,opacity .18s}${F} .mepw-a-ic{--xil:calc(var(--xpx) + var(--xe) + 1.75em)}`
    + `${F} .mepw-lp-flot>.mepw-lab{top:calc(var(--xe) + var(--xpy) + .28em)}${F} .mepw-lp-flot>.mepw-cx .mepw-i{padding-top:calc(var(--xpy) + .62em);padding-bottom:calc(var(--xpy) - .06em)}${F} .mepw-lp-flot>.mepw-cx>:is(.mepw-av,.mepw-ap){position:relative;top:.34em}${F} .mepw-lp-flot:is(:focus-within,.mepw-plein,.mepw-haut)>.mepw-lab{transform:translateY(calc(var(--xpy)*-.45 - .46em)) scale(.72)}`
    + `${F} .mepw-lp-bord>.mepw-lab{top:calc(var(--xe) + var(--xpy))}${F} .mepw-lp-bord:is(:focus-within,.mepw-plein,.mepw-haut)>.mepw-lab{margin-left:-.35em;padding:0 .35em;background:var(--xlb,var(--xf));opacity:1;transform:translateY(calc(var(--xpy)*-1 - .65em - var(--xe)/2)) scale(.78)}${F} :is(.mepw-lp-flot,.mepw-lp-bord):not(:focus-within):not(.mepw-haut) .mepw-i::placeholder{opacity:0}`
    // un champ : la boîte (.mepw-cx) porte l'allure, ce qu'on y écrit (.mepw-i) est nu
    + `${F} .mepw-cx{position:relative;isolation:isolate;display:flex;align-items:center;width:auto;min-width:0;min-height:var(--xh,0);margin:0;padding:0;font:inherit;font-family:var(--xff,inherit);font-size:var(--xfs,inherit);font-weight:var(--xfw,inherit);letter-spacing:inherit;text-transform:none;color:var(--xt);background-color:var(--xf);border:var(--xe) solid var(--xb);border-radius:var(--xr);cursor:text;transition:background-color .2s,border-color .2s,color .2s,box-shadow .2s,transform .2s,filter .2s}`
    + `${F} .mepw-cx .mepw-i{flex:1 1 auto;display:block;width:100%;min-width:0;min-height:0;height:auto;margin:0;padding:var(--xpy) var(--xpx);font:inherit;line-height:1.3;letter-spacing:inherit;text-align:var(--xal,inherit);color:inherit;background:none;border:0;border-radius:0;box-shadow:none;outline:none;-webkit-appearance:none;appearance:none}${F} .mepw-cx .mepw-i:focus{border:0;box-shadow:none;outline:none}`
    + `${F} .mepw-i::placeholder{color:var(--xpc,currentColor);opacity:var(--xpo,.5)}${F} .mepw-cx textarea.mepw-i{display:block;resize:vertical;min-height:calc(1.3em + var(--xpy)*2)}${F} .mepw-cx-z{align-items:flex-start}${F} .mepw-cx select.mepw-i{padding-right:calc(var(--xpx) + 1.3em);cursor:pointer;text-overflow:ellipsis}${F} .mepw-i option,${F} .mepw-i optgroup{color:#0b0a10;background:#fff}`
    + `${F} .mepw-fle{position:absolute;right:var(--xpx);top:50%;width:.8em;height:.8em;margin-top:-.4em;pointer-events:none;color:var(--xlx,currentColor)}${F} .mepw-fle svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}${F} .mepw-fle path.p{fill:currentColor;stroke:none}`
    + `${F} .mepw-cx .mepw-i:-webkit-autofill{-webkit-text-fill-color:currentColor;transition:background-color 99999s,color 99999s}${F} .mepw-i::-webkit-inner-spin-button,${F} .mepw-i::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}${F} .mepw-i[type=number]{-moz-appearance:textfield}${F} .mepw-i::-webkit-date-and-time-value{text-align:left;min-height:1.3em}${F} .mepw-i::-webkit-calendar-picker-indicator{cursor:pointer;opacity:.7}`
    + `${F} .mepw-ic{flex:none;display:block;width:1.15em;height:1.15em;margin:0 calc(.6em - var(--xpx)) 0 var(--xpx);color:var(--xic,currentColor);opacity:var(--xio,.75)}${F} .mepw-cx-z .mepw-ic{margin-top:calc(var(--xpy) + .08em)}${F} :is(.mepw-ic,.mepw-bic,.mepw-fic-i,.mepw-ok-i) svg{display:block;width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}`
    + `${F} .mepw-av,${F} .mepw-ap{flex:none;line-height:1.3;white-space:nowrap;opacity:.7}${F} .mepw-av{padding-left:var(--xpx);margin-right:calc(.45em - var(--xpx))}${F} .mepw-ap{padding-right:var(--xpx);margin-left:calc(.45em - var(--xpx))}`
    + `${BAS}{--xb:var(--xx)}${F} .mepw-faux .mepw-cx{--xb:var(--xmm)}${F}.mepw-secoue .mepw-faux{animation:mepw-secoue .4s}@keyframes mepw-secoue{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}${F} .mepw-arrive{animation:mepw-arrive .3s}@keyframes mepw-arrive{from{opacity:0;transform:translateY(-8px)}}`
    // le pied, le bouton, les messages
    + `${F} .mepw-fo{position:absolute;inset:0;z-index:-1;display:block;pointer-events:none;transition:filter .2s}${F} .mepw-form-pied{display:flex;flex-wrap:wrap;align-items:center;justify-content:var(--xba,flex-start);gap:12px;margin-top:var(--xbm,var(--xgy));padding-left:var(--xbg,0)}@media (max-width:760px){${F} .mepw-form-pied{padding-left:0}}${F} .mepw-pied-l{margin-top:0;align-self:flex-end;align-items:stretch;min-height:calc(var(--xfs,1em)*1.3 + var(--xpy)*2 + var(--xe)*2)}${F} .mepw-pied-l>.mepw-bt{padding-top:0;padding-bottom:0}${F} .mepw-champs:has(>.mepw-pied-l){flex-wrap:nowrap;align-items:flex-end}${F} .mepw-champs:has(>.mepw-pied-l)>.mepw-ch{flex:1 1 auto;width:auto}${F} .mepw-champs>.mepw-pied-l{flex:none}@media (max-width:760px){${F} .mepw-champs:has(>.mepw-pied-l){flex-wrap:var(--xbl,nowrap)}}`
    + `${F} .mepw-bt{--xf:var(--xbf);--xb:var(--xbb);--xe:var(--xbe);--xr:var(--xbr);position:relative;isolation:isolate;display:inline-flex;align-items:center;justify-content:center;gap:.6em;width:var(--xbl2,auto);padding:var(--xbp) var(--xbx);font-family:var(--xbo,inherit);font-size:var(--xbt,1em);font-weight:var(--xbw,600);line-height:1.3;letter-spacing:var(--xbs,inherit);text-transform:var(--xbu,none);text-align:center;color:var(--xbc);background-color:var(--xf);background-image:none;border:var(--xe) solid var(--xb);border-radius:var(--xr);cursor:pointer;transition:background-color .2s,border-color .2s,color .2s,filter .2s,transform .2s,box-shadow .2s,background-size .3s}${HF} .mepw-bt:hover{filter:var(--xbh,brightness(1.12))}${F} .mepw-bt:disabled{opacity:.5;cursor:default}${F} .mepw-bt:focus-visible{outline:2px solid var(--xx);outline-offset:3px}`
    + `${F} .mepw-bic{flex:none;display:block;width:1.2em;height:1.2em;transition:transform .25s}${F} .mepw-bt.mepw-part span{animation:mepw-pouls 1s infinite}@keyframes mepw-pouls{50%{opacity:.35}}${F} .mepw-bt2{padding:var(--xbp) calc(var(--xbp)*.6);font-family:var(--xbo,inherit);font-size:var(--xbt,1em);line-height:1.3;letter-spacing:var(--xbs,inherit);text-transform:var(--xbu,none);color:var(--xb2,inherit);text-decoration:underline;text-underline-offset:.2em;cursor:pointer;opacity:.85}${HF} .mepw-bt2:hover{opacity:1}`
    + `${F} .mepw-form-etat{margin:1em 0 0;font-size:var(--xms,.95em);line-height:1.4}${F} .mepw-form-etat:empty{display:none}${F} .mepw-form-etat.mal{color:var(--xmm)}${F} .mepw-form-etat.bien{color:var(--xmc,inherit)}${F}.mepw-clos .mepw-corps>:not(.mepw-form-etat){display:none!important}`
    + `${F} .mepw-ok{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5em;padding:var(--xkp,1.5em 1em);text-align:center;outline:none;color:var(--xkc,inherit);background:var(--xkf,none);border-radius:var(--xkr,0px);animation:mepw-arrive .4s}${F} .mepw-ok-i{display:block;width:var(--xki,64px);height:var(--xki,64px);margin-bottom:.3em;color:var(--xkd,var(--xx))}${F} .mepw-ok-i path{stroke-dasharray:1;animation:mepw-trace .7s .1s both}@keyframes mepw-trace{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}${F} .mepw-ok-t{font-family:var(--xtf,inherit);font-size:1.5em;font-weight:600;line-height:1.2}${F} .mepw-ok-x{max-width:46ch;line-height:1.5}`
    + `${F} .mepw-miel{position:absolute!important;left:-9999px;width:1px!important;height:1px;opacity:0}@media (prefers-reduced-motion:reduce){${F} *{animation:none!important}}`;
  // les cases et les ronds, les étiquettes, les cartes, les segments, l'interrupteur
  CSS_ELEMENTS.formulairefxc = `${F} .mepw-xs{display:flex;flex-direction:column;align-items:flex-start;gap:var(--xog)}${F} .mepw-xs[data-d="lig"]{flex-flow:row wrap;gap:var(--xog) calc(var(--xog)*2)}${F} .mepw-xs:is([data-d="2"],[data-d="3"],[data-d="4"],[data-d="5"],[data-d="6"]){display:grid;grid-template-columns:repeat(var(--xn,2),minmax(0,1fr));align-items:stretch;gap:var(--xog) max(var(--xog),12px)}${F} .mepw-xs[data-d="3"]{--xn:3}${F} .mepw-xs[data-d="4"]{--xn:4}${F} .mepw-xs[data-d="5"]{--xn:5}${F} .mepw-xs[data-d="6"]{--xn:6}`
    + `@media (max-width:760px){${F} .mepw-xs:is([data-d="2"],[data-d="3"],[data-d="4"],[data-d="5"],[data-d="6"]){--xn:1}${F} .mepw-xs.mepw-xs-im:is([data-d="2"],[data-d="3"],[data-d="4"],[data-d="5"],[data-d="6"]),${F} .mepw-xs[data-st="puce"]{--xn:2}}`
    + `${F} .mepw-xo{position:relative;isolation:isolate;display:flex;align-items:flex-start;gap:.6em;min-width:0;margin:0;padding:0;font:inherit;font-size:var(--xots,inherit);line-height:1.35;letter-spacing:inherit;text-transform:none;color:var(--xotx,inherit);cursor:pointer;transition:color .2s,background-color .2s,border-color .2s,transform .2s}${F} .mepw-xt{min-width:0;padding-top:max(0px,calc((var(--xot) - 1.35em)/2))}${F} .mepw-xt small{display:block;font-size:.86em;opacity:.7}${F} .mepw-xt a{position:relative;z-index:2}${F} .mepw-xp{font-style:normal;opacity:.7;white-space:nowrap}`
    + `${F} .mepw-xo .mepw-xi,${F} .mepw-et .mepw-xi{position:absolute;left:0;top:0;z-index:0;width:100%;height:100%;min-height:0;margin:0;padding:0;border:0;opacity:0;cursor:pointer;-webkit-appearance:none;appearance:none}${F} .mepw-oc{--xf:var(--xof);--xb:var(--xoc);--xe:var(--xoe);--xr:var(--xor);position:relative;isolation:isolate;flex:none;display:block;width:var(--xot);height:var(--xot);margin-top:max(0px,calc((1.35em - var(--xot))/2));background-color:var(--xf);border:var(--xe) solid var(--xb);border-radius:var(--xr);transition:background-color .2s,border-color .2s,transform .2s;pointer-events:none}${F} .mepw-or{border-radius:50%}`
    + `${F} .mepw-oc svg{position:absolute;left:calc(var(--xod,var(--xe))*-1 + var(--xot)*.1);top:calc(var(--xod,var(--xe))*-1 + var(--xot)*.1);width:calc(var(--xot)*.8);height:calc(var(--xot)*.8);overflow:visible;fill:none;stroke:var(--xos);stroke-width:var(--xow,2.6);stroke-linecap:round;stroke-linejoin:round}${F} .mepw-oc path{stroke-dasharray:1;stroke-dashoffset:1;opacity:0;transition:stroke-dashoffset .28s,opacity .1s,transform .22s}${F} .mepw-oc path.p{fill:var(--xos);stroke:none;transform:scale(0);transform-origin:50% 50%}`
    + `${F} .mepw-xi:checked+.mepw-oc,${F} .mepw-xi:checked~.mepw-oc{--xf:var(--xon);--xb:var(--xonb)}${F} .mepw-xi:checked~.mepw-oc path{stroke-dashoffset:0;opacity:1}${F} .mepw-xi:checked~.mepw-oc path.p{transform:none}${F} .mepw-xi:focus-visible~:is(.mepw-oc,.mepw-sw){outline:2px solid var(--xx);outline-offset:2px}${F} .mepw-faux .mepw-oc{--xb:var(--xmm)}${HF} .mepw-xo:hover .mepw-xi:not(:checked)~.mepw-oc{--xb:var(--xonb)}`
    + `${F} .mepw-sw{--xsw:var(--xot);position:relative;flex:none;display:block;width:calc(var(--xsw)*1.8);height:var(--xsw);background:var(--xsf,color-mix(in srgb,currentColor 30%,transparent));border-radius:99px;transition:background-color .22s;pointer-events:none}${F} .mepw-sw::after{content:"";position:absolute;left:0;top:0;width:var(--xsw);height:var(--xsw);background:var(--xsb,#fff);border:calc(var(--xsw)*.12) solid transparent;background-clip:padding-box;border-radius:50%;transition:transform .22s cubic-bezier(.3,1.5,.6,1),background-color .22s}${F} .mepw-xi:checked~.mepw-sw{background:var(--xon)}${F} .mepw-xi:checked~.mepw-sw::after{transform:translateX(80%);background-color:var(--xsc,var(--xsb,#fff))}`
    + `${F} .mepw-sw.carre{border-radius:var(--xr)}`
    // étiquettes, cartes, segments : toute la réponse est la boîte
    + `${F} .mepw-xs:is([data-st="puce"],[data-st="carte"],[data-st="seg"]) .mepw-xo{--xf:var(--xpf,var(--xof));--xb:var(--xpb,var(--xoc));--xt:var(--xpt,var(--xtd,var(--xtb)));align-items:center;padding:var(--xopy,.5em) var(--xopx,1em);color:var(--xt);background-color:var(--xf);border:var(--xe) solid var(--xb);border-radius:var(--xpr,var(--xr))}${F} .mepw-xs:is([data-st="puce"],[data-st="seg"]) .mepw-xt{padding-top:0;text-align:center}${F} .mepw-xs[data-st="puce"]{gap:var(--xog)}${F} .mepw-xs[data-st="puce"]>.mepw-xo{--xpr:99px;justify-content:center}`
    + `${F} .mepw-xs[data-st="carte"]{align-items:stretch}${F} .mepw-xs[data-st="carte"]>.mepw-xo{align-items:flex-start;padding:var(--xopy,.9em) var(--xopx,1em)}${F} .mepw-xs[data-st="carte"]>.mepw-xo:has(.mepw-xi:checked){--xb:var(--xonb)}${F} .mepw-xs:is([data-st="puce"],[data-st="seg"]) .mepw-xo:has(.mepw-xi:checked){--xf:var(--xon);--xb:var(--xonb);--xt:var(--xos)}${HF} .mepw-xs:is([data-st="puce"],[data-st="carte"],[data-st="seg"]) .mepw-xo:hover{--xb:var(--xonb)}${F} .mepw-xs:is([data-st="puce"],[data-st="carte"],[data-st="seg"]) .mepw-xo:has(.mepw-xi:focus-visible){outline:2px solid var(--xx);outline-offset:2px}`
    /* une barre à segments : le contour et le fond sur .mepw-xs, les réponses dans .mepw-sg, qui se découpe comme la forme (barre_, plus bas) ; --xse, --xsk : les traits entre deux réponses */
    + `${F} .mepw-xs[data-st="seg"]{--xf:var(--xpf,var(--xof));--xb:var(--xpb,var(--xoc));position:relative;isolation:isolate;display:block;overflow:hidden;background-color:var(--xf);border:var(--xe) solid var(--xb);border-radius:var(--xpr,var(--xr))}${F} .mepw-sg{display:flex;flex-flow:row wrap;align-items:stretch;overflow:hidden}${F} .mepw-xs[data-d="col"]>.mepw-sg{flex-flow:column nowrap}${F} .mepw-xs:is([data-d="2"],[data-d="3"],[data-d="4"],[data-d="5"],[data-d="6"])>.mepw-sg{display:grid;grid-template-columns:repeat(var(--xn,2),minmax(0,1fr))}`
    + `${F} .mepw-xs[data-st="seg"] .mepw-xo{flex:1 1 auto;justify-content:center;margin:0 calc(var(--xse,var(--xe))*-1) calc(var(--xse,var(--xe))*-1) 0;background-color:transparent;border:0 solid var(--xsk,var(--xb));border-width:0 var(--xse,var(--xe)) var(--xse,var(--xe)) 0;border-radius:0}${HF} .mepw-xs[data-st="seg"] .mepw-xo:hover{background-color:color-mix(in srgb,var(--xon) 18%,transparent)}${F} .mepw-xs[data-st="seg"] .mepw-xo:has(.mepw-xi:checked){background-color:var(--xf)}${HF} .mepw-xs[data-st="seg"] .mepw-xo:has(.mepw-xi:checked){background-color:var(--xf)}${F} .mepw-xs[data-st="seg"] .mepw-xo:has(.mepw-xi:focus-visible){outline-offset:-3px}${F} .mepw-sg .mepw-xo{cursor:pointer}`
    + `${F} .mepw-xs[data-st="trait"]{gap:var(--xog) calc(var(--xog)*2.5)}${F} .mepw-xs[data-st="trait"] .mepw-xt{padding:0 0 .15em;background:linear-gradient(var(--xon),var(--xon)) 0 100%/0 2px no-repeat;opacity:.65;transition:background-size .25s,opacity .2s}${F} .mepw-xs[data-st="trait"] .mepw-xi:checked~.mepw-xt{background-size:100% 2px;opacity:1}${HF} .mepw-xs[data-st="trait"] .mepw-xo:hover .mepw-xt{opacity:1}${F} .mepw-xs[data-st="trait"] .mepw-xi:focus-visible~.mepw-xt{outline:2px solid var(--xx);outline-offset:3px}`
    + `${F} .mepw-xa .mepw-ai{position:relative;z-index:2;flex:1 1 7em;width:7em;min-width:0;min-height:0;height:auto;margin:0;padding:0 0 .1em;font:inherit;color:inherit;background:none;border:0;border-bottom:1px solid currentColor;border-radius:0;box-shadow:none;outline:none;-webkit-appearance:none;appearance:none}${F} .mepw-xa .mepw-ai:focus{border:0;border-bottom:1px solid var(--xx);box-shadow:none}`
    // les images à choisir
    + `${F} .mepw-xs-im>.mepw-xo{display:grid;grid-template-columns:auto minmax(0,1fr);align-content:start;gap:.5em}${F} .mepw-xs-im .mepw-xi+.mepw-xv+.mepw-xt{grid-column:1/-1}${F} .mepw-xv{grid-column:1/-1;display:block;overflow:hidden;aspect-ratio:var(--xvr,4/3);background:color-mix(in srgb,currentColor 12%,transparent);border-radius:var(--xvc,var(--xr));outline:0 solid var(--xonb);transition:outline-width .15s,opacity .2s}${F} .mepw-xv img{display:block;width:100%;height:100%;object-fit:cover;transition:transform .4s}${F} .mepw-xi:checked~.mepw-xv{outline-width:3px}${HF} .mepw-xo:hover .mepw-xv img{transform:scale(1.05)}${F} .mepw-xs-im[data-st="carte"]>.mepw-xo{padding:0 0 .7em;overflow:hidden}${F} .mepw-xs-im[data-st="carte"]>.mepw-xo>:is(.mepw-oc){margin-left:.8em}`;
  // étoiles, échelle, curseur, compteur, période
  CSS_ELEMENTS.formulairefxn = `${F} .mepw-note{display:flex;flex-wrap:wrap;align-items:flex-start;gap:var(--xng)}${F} .mepw-note:not(:has(>:nth-child(6))){flex-wrap:nowrap}${F} .mepw-et{position:relative;display:block;flex:0 1 var(--xnt);min-width:0;aspect-ratio:1;margin:0;padding:0;color:var(--xnf);cursor:pointer;transition:color .15s,transform .15s}${F} .mepw-et svg{display:block;width:100%;height:100%;overflow:visible;fill:currentColor;fill-rule:evenodd;stroke:var(--xnb,none);stroke-width:var(--xnw,1.5);stroke-linejoin:round;stroke-linecap:round}${F} .mepw-et.on{color:var(--xno)}${HF} .mepw-et:hover{transform:scale(1.14)}${F} .mepw-et:has(.mepw-xi:focus-visible){outline:2px solid var(--xx);outline-offset:2px}`
    + `${F} .mepw-ech-l{display:flex;justify-content:space-between;gap:1em;margin-top:.35em;font-size:var(--xat);opacity:.75}${F} .mepw-ech .mepw-sg{display:grid;grid-template-columns:repeat(auto-fit,minmax(calc(var(--xots,1em)*1.75),1fr))}${F} .mepw-ech .mepw-sg>.mepw-xo{padding-left:.1em;padding-right:.1em}${F} .mepw-ech .mepw-xs[data-st="puce"]{display:flex;flex-flow:row wrap;gap:var(--xog)}${F} .mepw-ech .mepw-xs[data-st="puce"]>.mepw-xo{width:2.4em;height:2.4em;min-width:0;padding:0}`
    + `${F} .mepw-cur{position:relative;display:flex;align-items:center;gap:.9em}${F} .mepw-ra{position:relative;isolation:isolate;flex:1 1 auto;min-width:0;height:max(var(--xrt),24px)}${F} .mepw-ra::before,${F} .mepw-ra::after{content:"";position:absolute;z-index:-1;left:0;top:50%;height:var(--xrh);width:100%;transform:translateY(-50%);background-color:var(--xrf);border-radius:99px}${F} .mepw-ra::after{width:calc(var(--p,.5)*(100% - var(--xrt)) + var(--xrt)/2);background-color:var(--xrc)}`
    + `${F} .mepw-ra .mepw-ri{position:relative;display:block;width:100%;height:100%;min-height:0;margin:0;padding:0;background:none;border:0;border-radius:0;box-shadow:none;outline:none;cursor:pointer;-webkit-appearance:none;appearance:none}${F} .mepw-ra .mepw-ri:focus{border:0;box-shadow:none}${F} .mepw-ri::-webkit-slider-runnable-track{height:var(--xrt);background:none}${F} .mepw-ri::-moz-range-track{height:var(--xrt);background:none}`
    + `${F} .mepw-ri::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:var(--xrt);height:var(--xrt);margin:0;background:var(--xrb);border:var(--xrl,0px) solid var(--xrm,#fff);border-radius:var(--xrr,50%);box-shadow:var(--xrs,none);transition:transform .15s}${F} .mepw-ri::-moz-range-thumb{box-sizing:border-box;width:var(--xrt);height:var(--xrt);margin:0;background:var(--xrb);border:var(--xrl,0px) solid var(--xrm,#fff);border-radius:var(--xrr,50%);box-shadow:var(--xrs,none)}${F} .mepw-ri:focus-visible::-webkit-slider-thumb{outline:2px solid var(--xx);outline-offset:2px}${F} .mepw-ri:active::-webkit-slider-thumb{transform:scale(1.12)}`
    + `${F} .mepw-cur output{flex:none;font-variant-numeric:tabular-nums;color:var(--xrv,inherit);font-weight:600}${F} .mepw-cur[data-v="bulle"]{padding-top:2em}${F} .mepw-cur[data-v="bulle"] output{position:absolute;left:calc(var(--p,.5)*(100% - var(--xrt)) + var(--xrt)/2);top:0;min-width:0;padding:.15em .6em;transform:translateX(-50%);text-align:center;white-space:nowrap;color:var(--xos);background:var(--xrb);border-radius:4px}${F} .mepw-cur[data-v="non"] output{display:none}`
    + `${F} .mepw-cx-n{align-self:flex-start;align-items:stretch;width:auto;max-width:100%}${F} .mepw-cx-n .mepw-i{flex:0 1 4.2em;width:4.2em;min-width:1.6em;padding-left:.2em;padding-right:.2em;text-align:center;font-variant-numeric:tabular-nums}${F} .mepw-cx-n button{flex:none;width:2.6em;font-size:1.15em;line-height:1;color:inherit;transition:background-color .15s,opacity .15s}${HF} .mepw-cx-n button:hover{background-color:color-mix(in srgb,currentColor 12%,transparent)}${F} .mepw-cx-n button:disabled{opacity:.3;cursor:default}`
    + `${F} .mepw-per{display:flex;flex-wrap:wrap;gap:var(--xog) var(--xgx)}${F} .mepw-per .mepw-cx{flex:1 1 11em}`;
  // fichier, total, titres, paragraphes, séparations
  CSS_ELEMENTS.formulairefxd = `${F} .mepw-fic{flex-direction:column;justify-content:center;gap:.3em;padding:calc(var(--xpy)*1.7) var(--xpx);text-align:center;border-style:dashed;cursor:pointer}${F} .mepw-fic .mepw-fi{position:absolute;left:0;top:0;width:100%;height:100%;min-height:0;margin:0;padding:0;border:0;opacity:0;cursor:pointer}${F} .mepw-fic-i{display:block;width:1.7em;height:1.7em;opacity:.7}${F} .mepw-fic-t{max-width:100%;line-height:1.35;opacity:.85}${F} .mepw-fic.ici{--xb:var(--xx);transform:scale(1.01)}${F} .mepw-fic-l:empty{display:none}`
    + `${F} .mepw-fic-l li{display:flex;align-items:center;justify-content:space-between;gap:.8em;padding:.3em 0;font-size:.9em}${F} .mepw-fic-l span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${F} .mepw-fic-l button{flex:none;width:1.7em;height:1.7em;font-size:1.1em;line-height:1;opacity:.7}${HF} .mepw-fic-l button:hover{opacity:1}`
    + `${F} .mepw-tot{display:flex;align-items:baseline;justify-content:space-between;gap:1em;padding:.7em 0 0;border-top:max(1px,var(--xe)) solid var(--xtl,currentColor);font-size:var(--xts,1.15em);font-weight:600}${F} .mepw-tot output{font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--xto,inherit)}`
    + `${F} .mepw-ti,${F} .mepw-pas-t{margin:0;font-family:var(--xtf,inherit);font-size:var(--xtt,1.2em);font-weight:var(--xtg,600);line-height:1.2;color:var(--xtc,inherit);outline:none}${F} .mepw-ti[data-n="1"]{font-size:calc(var(--xtt,1.2em)*1.35)}${F} .mepw-ti[data-n="3"]{font-size:calc(var(--xtt,1.2em)*.85)}${F} .mepw-pa,${F} .mepw-pas-d{font-size:.95em;line-height:1.5;opacity:.85}`
    + `${F} .mepw-tr{height:1px;margin:.5em 0;background:var(--xtl,currentColor);opacity:.45}${F} .mepw-tr[data-f="points"]{height:3px;background:radial-gradient(circle closest-side,var(--xtl,currentColor) 92%,transparent) 0 0/9px 3px repeat-x}${F} .mepw-tr[data-f="vague"]{height:6px;${masque(VAG + " 0 0/16px 6px repeat-x")}}${F} .mepw-tr[data-f="zigzag"]{height:7px;${masque(ZIG + " 0 0/12px 7px repeat-x")}}${F} .mepw-tr[data-f="main"]{height:7px;${masque(svgUri(100, 7, `<path d='${ruban(alea(5), 7, 1.8, 1.9, 9, true)}'/>`) + " 0 0/100% 100% no-repeat")}}`;
  // les étapes
  CSS_ELEMENTS.formulairefxe = `${F} .mepw-pas-h{margin:0 0 calc(var(--xgy)*1.4)}${F} .mepw-pas-h ol{display:flex;justify-content:var(--xea,flex-start);gap:.6em}${F} .mepw-pas-h li{display:flex;align-items:center;gap:.55em;opacity:.7;transition:opacity .2s}${F} .mepw-pas-h li.ici{opacity:1}${F} .mepw-pas-h li.fait{opacity:.9;cursor:pointer}${F} .mepw-pas-h i{flex:none;display:flex;align-items:center;justify-content:center;width:var(--xet);height:var(--xet);font-style:normal;font-size:calc(var(--xet)*.48);font-weight:600;line-height:1;color:var(--xec,inherit);background:var(--xef);border-radius:var(--xer,50%);transition:background-color .25s,color .25s,width .25s}${F} .mepw-pas-h li:is(.ici,.fait) i{background:var(--xeo);color:var(--xed,#0b0a10)}`
    + `${F} .mepw-pas-h[data-f="points"] i{width:calc(var(--xet)*.36);height:calc(var(--xet)*.36);font-size:0}${F} .mepw-pas-h[data-f="points"] li.ici i{width:calc(var(--xet)*.95);border-radius:var(--xer,99px)}${F} .mepw-pas-h:is([data-f="nums"],[data-f="titres"]) li:not(:last-child){flex:1 1 auto}${F} .mepw-pas-h:is([data-f="nums"],[data-f="titres"]) li:not(:last-child)::after{content:"";flex:1 1 auto;min-width:.8em;height:2px;background:var(--xef)}${F} .mepw-pas-h:is([data-f="nums"],[data-f="titres"]) li.fait:not(:last-child)::after{background:var(--xeo)}${F} .mepw-pas-h[data-f="nums"] span{display:none}${F} .mepw-pas-h[data-f="titres"] span{font-size:.9em;line-height:1.2}`
    + `@media (max-width:760px){${F} .mepw-pas-h[data-f="titres"] li:not(.ici) span{display:none}}${F} .mepw-pas-b{height:var(--xeh,6px);overflow:hidden;background:var(--xef);border-radius:var(--xer,99px)}${F} .mepw-pas-b i{display:block;width:calc(var(--q,.3)*100%);height:100%;background:var(--xeo);border-radius:inherit;transition:width .35s}${F} .mepw-pas-n{display:block;margin-top:.5em;font-size:.85em;opacity:.75}`
    + `${F} .mepw-pas-t{margin-bottom:.5em}${F} .mepw-pas-d{margin-bottom:1em}${F}[data-bouge] .mepw-pas:not([hidden]){animation:mepw-pas .35s}@keyframes mepw-pas{from{opacity:0;transform:translateX(18px)}}${F} .mepw-recap dl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.6fr);gap:.5em 1.2em;margin:0}${F} .mepw-recap dt{opacity:.7}${F} .mepw-recap dd{margin:0;white-space:pre-line;overflow-wrap:anywhere}${F} .mepw-recap dd button{font-size:.82em;text-decoration:underline;opacity:.7}`;

  const MORCEAUX = { formulairefxc: /mepw-xo|mepw-et\b/, formulairefxn: /mepw-(note|ech|cur|cx-n|per)\b/, formulairefxd: /mepw-(fic|tot|ti|pa|tr|pas)\b/, formulairefxe: /mepw-pas\b/ };
  const morceaux = (d, a) => { const h = Formu.html(d, a || {}); return ["formulairefx"].concat(Object.keys(MORCEAUX).filter(k => MORCEAUX[k].test(h))); }, commun = () => ["formulairefx"].concat(Object.keys(MORCEAUX)).map(k => CSS_ELEMENTS[k]).join("");

  /* ---------- la feuille de chaque formulaire ---------- */
  const halo = v => { const a = avecAlpha(v, 32); return a || `color-mix(in srgb,${sur(v)} 32%,transparent)`; };
  const OMBRES = { douce: ["Douce", 0, 6, 18, "#00000038"], dure: ["Dure, décalée", 4, 4, 0, "#000000"], portee: ["Portée", 0, 2, 5, "#00000045"], dedans: ["En creux", 0, 2, 6, "#00000055"], lueur: ["Lueur", 0, 0, 16, "#9781ff"] };
  const ombre = o => { const O = o && OMBRES[o.t]; if (!O) return null; const c = sur(o.c || O[4]), p = [o.x == null ? O[1] : o.x, o.y == null ? O[2] : o.y, o.f == null ? O[3] : o.f].map(v => px(v)).join(" "); return { boite: `${o.t === "dedans" ? "inset " : ""}${p} ${c}`, filtre: o.t === "dedans" ? "" : `drop-shadow(${p} ${c})` }; };
  function css(a, voir) {             // voir : l'aperçu du créateur montre un état sans la souris (data-voir sur le formulaire : h, x, p, e, v)
    const d = (a && a.data) || {}; if (!Formu.est(d)) return "";
    const s = d.s || {}, o = s.o || {}, bt = s.b || {}, r = s.r || {}, n = s.n || {}, et = s.et || {}, m = s.m || {}, G = `mep-a[data-id="${String(a.id).replace(/[^\w-]/g, "")}"] .mepw-form.mepw-fx`, HG = "html:not(.mep-edit) " + G, V = {}, R = [];
    const v = (k, x) => { if (x != null && x !== "" && x !== false) V["--x" + k] = sur(x); }, vp = (k, x) => v(k, px(x)), decl = x => Object.keys(x).map(k => `${k}:${x[k]}`).join(";"), regle = (S, x) => { const t = typeof x === "string" ? x : decl(x); if (t) R.push(`${S}{${t}}`); };
    vp("gx", s.gapx != null ? s.gapx : d.gap); vp("gy", s.gapy != null ? s.gapy : d.gap);
    vp("lt", d.lt); v("lc", d.lc); v("lw", s.lw); vp("ls", s.lls); v("lm", s.lm); vp("lg", s.lgap); v("lf", s.lf); v("li", s.li); v("la", s.lal); if (s.lla) v("ll", s.lla + "%"); v("ob", d.ob); v("lb", s.lbf);
    vp("at", s.at); v("ac", s.ac); if (s.ac) v("ao", 1);
    v("f", d.cf); v("t", d.cc); v("b", d.cb); vp("e", d.ce); vp("r", d.cr); vp("py", d.cp); vp("px", s.px != null && s.px !== "" ? s.px : d.cp == null || d.cp === "" ? null : +d.cp + 3); vp("h", s.h); v("x", d.cx);
    vp("fs", s.ft); v("fw", s.fg); v("ff", s.ff); v("al", s.fal); v("pc", s.phc); v("po", s.phi); v("ic", s.icc); if (s.icc) v("io", 1);
    v("mm", m.mal || d.ob); v("mc", m.bien); vp("ms", m.t); vp("tt", s.tt); v("tc", s.tc); v("tf", s.tf); v("tg", s.tg); v("tl", s.tl); vp("ts", s.tots); v("to", s.totc);
    /* cases, étiquettes, interrupteurs */
    const on = o.on || d.cx || "var(--mep-c3,#9781ff)";
    vp("ot", o.t); v("of", o.cf); v("oc", o.cb); vp("oe", o.ce); vp("or", o.r); v("on", o.on); v("onb", o.onb); v("os", o.osc || surCouleur(on)); v("ow", o.ow); vp("og", o.g); v("otx", o.tx); vp("ots", o.tt);
    v("pf", o.pf); v("pb", o.pb); v("pt", o.pt); vp("pr", o.pr); vp("opx", o.px); vp("opy", o.py); v("sf", o.sf); v("sb", o.sb); v("sc", o.sc); v("vr", o.vr); vp("vc", o.vc);
    /* curseur, étoiles */
    vp("rh", r.h); v("rf", r.cf); v("rc", r.c); v("rb", r.b || r.c); vp("rt", r.t); vp("rl", r.l); v("rm", r.m); v("rv", r.v2); vp("nt", n.t); v("nf", n.cf); v("no", n.c); vp("ng", n.g); v("nb", n.b); v("nw", n.w);
    /* bouton, étapes, panneau de fin */
    v("bf", d.bf); v("bc", d.bc); vp("be", bt.be); v("bb", bt.bb); vp("br", d.br); vp("bp", d.bp); vp("bx", bt.px); vp("bt", d.bt); v("bw", bt.g); vp("bs", bt.ls); v("bu", bt.maj); v("bo", bt.fo); v("ba", ALIGNE[d.bal]); v("b2", bt.c2); vp("bm", bt.mt); if (s.lp === "g" && bt.al !== "non") v("bg", `calc(${s.lla || 30}% + 1em)`); if (d.bal === "e") v("bl2", "100%"); if (bt.plm === "sous") v("bl", "wrap");
    v("ef", et.cf); v("eo", et.c); v("ed", et.c ? surCouleur(et.c) : surCouleur(d.cx)); vp("et", et.t); vp("er", et.r); vp("eh", et.h); v("ea", ALIGNE[et.al]);
    v("kf", m.okf); v("kc", m.okc); v("kd", m.oki); vp("kr", m.okr); if (m.okf) v("kp", "2.2em 1.6em"); vp("ki", m.okt);
    if (o.cf || d.cf) { const t = surCouleur(o.pf || o.cf || d.cf); if (t && !o.pt && !d.cc) v("td", t); }
    regle(G, V);

    /* les champs */
    const Q = Formu.formes(d), ecrit = Formu.html(d, a), a_ = x => x.test(ecrit), e = d.ce == null || d.ce === "" ? 1 : +d.ce, f = Q.cx, tordu = k => Formu.TORDUES.test(k), CX = `${G} .mepw-cx`, des = { a: s.fa, g: s.fs, t: s.ts, e, dx: s.dx, dy: s.dy };
    if (a_(/mepw-cx\b/)) R.push(forme(k => k ? `${G} .mepw-ch:nth-child(${NB}n+${k}) .mepw-cx` : CX, f, des));      // les formes pèsent : seulement celles des pièces que ce formulaire a
    if (!tordu(f)) regle(`${G} .mepw-fic`, `border-style:${s.ts || "dashed"}`);
    if (clarte(d.cc) != null && clarte(d.cc) > 0.6) { regle(`${G} .mepw-i`, "color-scheme:dark"); regle(`${G} .mepw-i option,${G} .mepw-i optgroup`, "color:#fff;background:#1b1925"); }
    const O = ombre(s.omb), chacun = (S, suite) => S.split(",").map(x => x + suite).join(","), jette = (S, k, x) => { if (x) regle(tordu(k) ? chacun(S, ">.mepw-fo") : S, tordu(k) ? (x.filtre ? `filter:${x.filtre}` : "") : `box-shadow:${x.boite}`); };      // l'ombre d'une vraie boîte, ou celle d'un dessin
    jette(CX, f, O);
    if (s.rot) [1, 2, 3, 4].forEach(k => regle(`${G} .mepw-ch:nth-child(${NB}n+${k}) .mepw-cx`, `rotate:${[1, -0.7, 0.5, -1][k - 1] * s.rot}deg`));
    /* leurs états : rempli, souris dessus, juste, en cours, à corriger — le dernier écrit gagne */
    const X = s.ex || {}, cadre = X.cb || d.cx, ef = X.ef == null ? "halo" : X.ef, lx = X.hl == null ? 3 : +X.hl, hx = X.hc || cadre || "#9781ff";
    const etat = (k, normal, plus) => { const E = s["e" + k] || {}, S = [normal].concat(voir ? [`${G}[data-voir="${k}"] .mepw-ch`] : []), q = {}; if (E.cf) q["--xf"] = sur(E.cf); if (E.cb) q["--xb"] = sur(E.cb); if (E.cc) q["--xt"] = sur(E.cc); if (E.ce != null && E.ce !== "") q["--xe"] = px(E.ce);
      regle(S.map(x => `${x} .mepw-cx`).join(","), q); if (E.lc) regle(S.map(x => `${x}>.mepw-lab`).join(","), `color:${sur(E.lc)}`); if (plus) plus(S); };
    etat("p", `${G} .mepw-ch.mepw-plein`);
    etat("h", `${HG} .mepw-ch:has(>.mepw-cx:hover)`);
    etat("v", `${G} .mepw-ch.mepw-juste`);
    etat("x", `${G} .mepw-ch:focus-within`, S => {
      const C = S.map(x => `${x} .mepw-cx`).join(","), oB = O ? "," + O.boite : "", oF = O && O.filtre ? " " + O.filtre : "", lance = (boite, filtre) => jette(C, f, { boite: boite + oB, filtre: filtre + oF });
      if (S.length > 1 && !X.cb) regle(`${S[1]} .mepw-cx`, "--xb:var(--xx)");
      if (ef === "halo" && lx) lance(`0 0 0 ${lx}px ${halo(hx)}`, `drop-shadow(0 0 ${lx}px ${halo(hx)})`);
      if (ef === "lueur") lance(`0 0 ${4 * lx}px ${sur(hx)}`, `drop-shadow(0 0 ${2 * lx}px ${sur(hx)})`);
      if (ef === "dure") jette(C, f, { boite: `${lx}px ${lx}px 0 ${sur(hx)}`, filtre: `drop-shadow(${lx}px ${lx}px 0 ${sur(hx)})` });
      if (ef === "leve") regle(C, `transform:translateY(-${lx}px)`); if (ef === "grossit") regle(C, `transform:scale(${1 + lx / 150})`); if (ef === "penche") regle(C, `transform:rotate(-${lx / 6}deg)`);
      if (ef === "tremble") { regle(tordu(f) ? chacun(C, ">.mepw-fo") : C, "animation:mepw-tremble .36s steps(1) infinite"); R.push("@keyframes mepw-tremble{0%{transform:none}33%{transform:translate(.8px,-.7px) rotate(.25deg)}66%{transform:translate(-.7px,.6px) rotate(-.25deg)}}"); }
    });
    if (ef === "trait") { regle(CX, `background-image:linear-gradient(var(--xx),var(--xx));background-size:0 ${lx}px;background-position:50% 100%;background-repeat:no-repeat;transition:background-size .3s,background-color .2s,border-color .2s`); regle([`${CX}:focus-within`].concat(voir ? [`${G}[data-voir="x"] .mepw-cx`] : []).join(","), `background-size:100% ${lx}px`); }
    etat("e", `${G} .mepw-ch.mepw-faux`, S => { if (S.length > 1 && !(s.ee || {}).cb) regle(`${S[1]} .mepw-cx`, "--xb:var(--xmm)"); });

    /* les cases et les ronds */
    const eo = o.ce != null && o.ce !== "" ? +o.ce : e, go = s.fs || 1, desO = { a: o.a == null ? s.fa : o.a, g: go + 3, t: o.ts, e: eo, petit: 1 };
    const casier = k => k ? `:is(.mepw-xo:nth-child(${NB}n+${k}),.mepw-ch:nth-child(${NB}n+${k})>.mepw-xseul)` : ".mepw-xo";      // une case seule compte d'après sa place dans le formulaire
    if (Q.oc && a_(/mepw-oc"/)) R.push(forme(k => `${G} ${casier(k)}>.mepw-oc:not(.mepw-or)`, Q.oc, desO));
    if (o.fr && a_(/mepw-or\b/)) R.push(forme(k => `${G} ${casier(k)}>.mepw-or`, /^(carre|losange)$/.test(o.fr) ? "" : o.fr, desO)); if (o.fr) regle(`${G} .mepw-or`, o.fr === "carre" ? "border-radius:var(--xor)" : o.fr === "losange" ? "border-radius:0;transform:rotate(45deg) scale(.82)" : ""); if (o.fr === "losange") regle(`${G} .mepw-or svg`, "transform:rotate(-45deg)");
    if (o.nu) { regle(`${G} .mepw-xi:checked~.mepw-oc`, "--xf:var(--xof)"); if (!o.osc) regle(G, `--xos:${sur(on)}`); }      // cochée, la case garde son fond : seul le signe se dessine
    if (o.sdep) regle(`${G} .mepw-oc svg`, `transform:scale(${1 + o.sdep / 100}) translate(${o.sdep / 20}%,${-o.sdep / 12}%)`);      // un signe plus grand que sa case, comme tracé à la main
    if (o.an === "rebond") { regle(`${G} .mepw-xi:checked~.mepw-oc`, "animation:mepw-rebond .35s"); R.push("@keyframes mepw-rebond{40%{transform:scale(1.28)}70%{transform:scale(.92)}}"); }
    if (o.an === "tourne") regle(`${G} .mepw-xi:checked~.mepw-oc`, "animation:mepw-tour .4s"), R.push("@keyframes mepw-tour{from{transform:rotate(-180deg) scale(.5)}}");
    if (o.an === "non") regle(`${G} .mepw-oc path`, "transition:none");
    if (o.cote === "d") { regle(`${G} .mepw-xo:not(.mepw-xs-im>*)`, "flex-direction:row-reverse;justify-content:flex-end"); regle(`${G} .mepw-xs>.mepw-xo:not(.mepw-xs-im>*),${G} .mepw-xseul`, "justify-content:space-between;width:100%"); }
    if (o.ligne) regle(`${G} .mepw-xi:checked~.mepw-xt`, "text-decoration:line-through;text-decoration-thickness:2px;opacity:.7");      // comme sur une liste qu'on raye
    const pb = { "--xpfo": o.pfo, "--xpbo": o.pbo, "--xpto": o.pto }, coche_ = `${G} .mepw-xs:is([data-st="puce"],[data-st="carte"],[data-st="seg"]) .mepw-xo:has(.mepw-xi:checked)`, qo = {}; if (pb["--xpfo"]) qo["--xf"] = sur(o.pfo); if (o.pbo) qo["--xb"] = sur(o.pbo); if (o.pto) qo["--xt"] = sur(o.pto); regle(coche_, qo);
    if (Q.xo && a_(/data-st="(puce|carte)"/)) {
      const dX = { a: s.fa, t: s.ts, e, dx: s.dx, dy: s.dy };
      R.push(forme(k => `${G} .mepw-xs:is([data-st="puce"],[data-st="carte"])>.mepw-xo${k ? `:nth-child(${NB}n+${k})` : ""}`, Q.xo, Object.assign({ g: go + 5 }, dX)));
    }
    /* une barre à segments : la réponse cochée et les traits entre les réponses se coupent comme le fond de la forme (barre_) ; son contour passe devant */
    const barre_ = `${G} .mepw-xs[data-st="seg"]`; if (!e) regle(barre_, "--xse:1px;--xsk:color-mix(in srgb,currentColor 22%,transparent)");
    if (Q.sg && a_(/mepw-sg\b/)) {
      const t = forme(k => k ? `${G} .mepw-ch:nth-child(${NB}n+${k}) .mepw-xs[data-st="seg"]` : barre_, Q.sg, { a: s.fa, t: s.ts, e, dx: s.dx, dy: s.dy, g: go + 7 });
      R.push(t + (t.match(/[^{}]+>\.mepw-fo::before\{(?:clip-path|--xmq):[^{}]*\}/g) || []).map(x => x.replace(">.mepw-fo::before{", ">.mepw-sg{")).join("")
        + (tordu(Q.sg) ? `${barre_}{overflow:visible}${barre_}>.mepw-fo{z-index:auto}${barre_}>.mepw-fo::before{z-index:-1}${barre_}>.mepw-fo::after{z-index:1}` : ""));
    }
    if (o.sw === "carre") { regle(`${G} .mepw-sw`, "border-radius:var(--xor)"); regle(`${G} .mepw-sw::after`, "border-radius:calc(var(--xor) + 1px)"); }
    if (o.sw === "trait") { regle(`${G} .mepw-sw`, "background:linear-gradient(var(--xsf,currentColor),var(--xsf,currentColor)) 50%/86% 3px no-repeat;border-radius:0"); regle(`${G} .mepw-sw::after`, "border:0;background:var(--xsb,currentColor);background-clip:border-box"); regle(`${G} .mepw-xi:checked~.mepw-sw`, "background:linear-gradient(var(--xon),var(--xon)) 50%/86% 3px no-repeat"); regle(`${G} .mepw-xi:checked~.mepw-sw::after`, "background:var(--xsc,var(--xon))"); }
    if (o.sw === "bancal") { regle(`${G} .mepw-sw`, "border-radius:0;clip-path:polygon(0 12%,97% 0,100% 88%,4% 100%)"); regle(`${G} .mepw-sw::after`, "border:0;scale:.72;border-radius:0;background-clip:border-box;clip-path:polygon(6% 0,100% 10%,92% 100%,0 90%)"); }
    if (o.sw === "contour") { regle(`${G} .mepw-sw`, "background:none;box-shadow:inset 0 0 0 max(1.5px,var(--xoe)) var(--xsf,currentColor)"); regle(`${G} .mepw-sw::after`, "scale:.8;background-color:var(--xsb,currentColor)"); regle(`${G} .mepw-xi:checked~.mepw-sw`, "background:none;box-shadow:inset 0 0 0 max(1.5px,var(--xoe)) var(--xon)"); regle(`${G} .mepw-xi:checked~.mepw-sw::after`, "background-color:var(--xsc,var(--xon))"); }

    /* la flèche des listes, le curseur, les étoiles */
    if ((s.l || {}).c) regle(G, `--xlx:${sur(s.l.c)}`);
    if (r.f === "main") { const T = Math.max(7, (+r.h || 6) + 4); regle(`${G} .mepw-ra::before,${G} .mepw-ra::after`, `height:${T}px;border-radius:0;${masque(svgUri(100, T, `<path d='${ruban(alea(go * 3 + 8), T, +r.h || 4, 1.6, 9, true)}'/>`) + " 0 0/var(--xrw,100%) 100% no-repeat")}`); regle(`${G} .mepw-ra::after`, "width:100%;clip-path:inset(0 calc(100% - (var(--p,.5)*(100% - var(--xrt)) + var(--xrt)/2)) 0 0)"); }
    if (r.f === "coin") regle(`${G} .mepw-ra::before,${G} .mepw-ra::after`, "width:100%;height:max(var(--xrh),14px);border-radius:0;clip-path:polygon(0 82%,100% 0,100% 100%,0 100%)"), regle(`${G} .mepw-ra::after`, "background:linear-gradient(90deg,var(--xrc) calc(var(--p,.5)*(100% - var(--xrt)) + var(--xrt)/2),transparent 0)");
    if (r.f === "points") regle(`${G} .mepw-ra::before,${G} .mepw-ra::after`, `border-radius:0;height:max(var(--xrh),5px);background:radial-gradient(circle closest-side,var(--xrf) 90%,transparent) 0 50%/calc(max(var(--xrh),5px)*2) 100% repeat-x`), regle(`${G} .mepw-ra::after`, "background-image:radial-gradient(circle closest-side,var(--xrc) 90%,transparent)");
    const POUCE = { carre: "border-radius:3px", barre: "width:calc(var(--xrt)*.4);border-radius:3px", losange: "border-radius:2px;transform:rotate(45deg) scale(.76)", bancal: "border:0;border-radius:0;clip-path:polygon(8% 0,100% 12%,90% 100%,0 86%)", etoile: "border:0;border-radius:0;clip-path:polygon(50% 0,64% 34%,100% 38%,73% 61%,81% 97%,50% 78%,19% 97%,27% 61%,0 38%,36% 34%)", goutte: "border-radius:50% 50% 50% 0;transform:rotate(-45deg)" }[r.fb];
    if (POUCE) { regle(`${G} .mepw-ri::-webkit-slider-thumb`, POUCE); regle(`${G} .mepw-ri::-moz-range-thumb`, POUCE); }
    if (n.vide) { regle(`${G} .mepw-et svg`, `fill:none;stroke:${sur(n.cf || n.c || "currentColor")};stroke-width:${+n.w || 1.5}`); regle(`${G} .mepw-et.on svg`, "fill:currentColor;stroke:currentColor"); }
    if (n.tord) [1, 2, 3].forEach(k => regle(`${G} .mepw-et:nth-child(3n+${k}) svg`, `rotate:${[-n.tord, n.tord * 0.7, -n.tord * 0.35][k - 1]}deg`));

    /* le bouton */
    const B = `${G} .mepw-bt`, fb = Q.bt, eb = bt.be == null || bt.be === "" ? 0 : +bt.be, oB = ombre(bt.omb), HB = [`${HG} .mepw-bt:not(:disabled):hover`].concat(voir ? [`${G}[data-voir="h"] .mepw-bt`] : []).join(","), dessine = tordu(fb);
    if (fb === "texte") regle(B, `color:${d.bf ? sur(d.bf) : "inherit"};background:none;border:0;padding-left:0;padding-right:0;text-decoration:underline;text-underline-offset:.25em`); else if (bt.f === "comme") R.push(forme(() => B, f, Object.assign({}, des, { e: eb, seul: 1, g: go + 9 }))); else if (fb) R.push(forme(() => B, fb, { a: bt.a, g: bt.gr || go + 9, e: eb, t: bt.ts, seul: 1, dx: bt.dx, dy: bt.dy }));
    jette(B, fb, oB);
    if (bt.rot) regle(B, `rotate:${+bt.rot}deg`);
    const qh = {}; if (bt.hf && bt.ef !== "remplit") qh["--xf"] = sur(bt.hf); if (bt.hb) qh["--xb"] = sur(bt.hb); if (bt.hc) qh.color = sur(bt.hc); if (bt.hf || bt.hc || bt.hb || (bt.ef && bt.ef !== "clair")) qh["--xbh"] = "none";
    const bouge = { monte: "translateY(-3px)", grossit: "scale(1.05)", penche: "rotate(-2deg)", glisse: "translateX(5px)" }[bt.ef]; if (bouge) qh.transform = bouge;
    if (bt.ef === "enfonce") { const x = bt.omb || {}, O0 = OMBRES[x.t] || [0, 3, 3]; qh.transform = `translate(${px(x.x == null ? O0[1] : x.x)},${px(x.y == null ? O0[2] : x.y)})`; if (oB) regle(dessine ? chacun(HB, ">.mepw-fo") : HB, dessine ? "filter:none" : "box-shadow:0 0 0 #0000"); }
    if (bt.ef === "remplit") { const c = sur(bt.hf || d.bc || "#0b0a10"); regle(dessine ? B + ">.mepw-fo::before" : B, `background-image:linear-gradient(${c},${c});background-size:0 100%;background-repeat:no-repeat;transition:background-size .3s,background-color .2s,color .25s,border-color .2s`); regle(dessine ? chacun(HB, ">.mepw-fo::before") : HB, "background-size:100% 100%"); if (!bt.hc) qh.color = surCouleur(bt.hf || d.bc || "#0b0a10") || "inherit"; }
    regle(HB, qh);
    if (bt.ef === "fleche") regle(chacun(HB, " .mepw-bic"), `transform:translateX(${bt.icp === "g" ? "-" : ""}6px)`);
    if (bt.ef === "tremble") { regle(HB, "animation:mepw-gigote .4s"); R.push("@keyframes mepw-gigote{25%{transform:rotate(-2.5deg)}50%{transform:rotate(2deg)}75%{transform:rotate(-1deg)}}"); }
    if (bt.s2 === "contour") { regle(`${G} .mepw-bt2`, `padding:var(--xbp) var(--xbx);text-decoration:none;border:${Math.max(1, eb || 1)}px solid currentColor;border-radius:var(--xbr);opacity:1`); }
    if (bt.s2 === "plein") regle(`${G} .mepw-bt2`, `padding:var(--xbp) var(--xbx);text-decoration:none;background:${sur(bt.f2 || "color-mix(in srgb,currentColor 15%,transparent)")};border-radius:var(--xbr);opacity:1`);

    /* les messages */
    if (m.f === "boite" || m.f === "barre") { const c = m.f === "boite" ? "padding:.8em 1em;border-radius:var(--xr);background:color-mix(in srgb,currentColor 12%,transparent)" : "padding:.2em 0 .2em .9em;border-left:3px solid currentColor"; regle(`${G} .mepw-form-etat`, c); }
    if (m.f === "boite") regle(`${G} .mepw-mal`, "align-self:flex-start;padding:.25em .7em;color:#fff;background:var(--xmm);border-radius:4px");
    if (m.fl) regle(`${G} .mepw-mal`, "position:relative;margin-top:.35em"), regle(`${G} .mepw-mal::before`, 'content:"";position:absolute;left:.9em;bottom:100%;border:.4em solid transparent;border-top-width:0;border-bottom-color:var(--xmm)');

    /* un champ qui a son allure à lui */
    (d.champs || []).filter(Boolean).forEach((c, i) => {
      const A = c.a; if (!A) return; const q = {}, K = `${G} .mepw-ch[data-c="${Formu.ident(c, i)}"]`, w = (k, x) => { if (x != null && x !== "") q["--x" + k] = sur(x); };
      w("f", A.cf); w("b", A.cb); w("t", A.cc); w("tb", A.cc); w("e", px(A.ce)); w("r", px(A.cr)); w("lc", A.lc); w("lt", px(A.lt)); w("fs", px(A.ft)); w("on", A.on); w("of", A.cf); w("oc", A.cb); if (A.on) { w("onb", A.on); w("os", surCouleur(A.on)); w("rc", A.on); w("rb", A.on); w("no", A.on); } w("tc", A.lc); w("tt", px(A.lt));
      if (A.al) q["text-align"] = sur(A.al); if (A.lc && /^(par|trait|total|coche|inter)$/.test(c.type)) q.color = sur(A.lc); if (A.mt) q["margin-top"] = px(A.mt); regle(K, q);
    });
    return R.join("");
  }
  return { FORMES, TRAITS, OMBRES, css, forme, ruban, svgUri, morceaux, commun };
})();

/* ---------- l'élément « formulaire » d'elements.js en profite ---------- */
(() => {
  const E = ELEMENTS.formulaire, avant = E.html;
  E.html = (d, a, it) => Formu.est(d) ? Formu.html(d, a || {}, it) : avant.call(E, d, a, it);
  E.cles = a => Formu.est((a || {}).data) ? FormuAllure.morceaux(a.data, a) : E.css;      // un formulaire du créateur n'a pas besoin des règles du formulaire simple
  E.cssPropre = (a, voir) => FormuAllure.css(a, voir);
})();
