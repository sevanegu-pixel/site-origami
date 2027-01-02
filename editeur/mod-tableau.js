/* Origami Atelier : le tableau, case par case. Un tableau simple garde ses lignes de texte (d.lignes, « a | b »). Dès qu'on travaille ses cases, elles
   deviennent des objets : d.cases[rang][colonne] = { texte (html, écrit dans la page), z (sa zone : n'importe quel objet, zones.js), sp, sr (sur combien de
   colonnes, de rangs), al, parts (son dessin à elle : mod-parties.js) }, et d.col[colonne] = { w (%), al, tm (cachée au téléphone) }.
     parts.lig, parts.col   le dessin d'un rang (rangé dans sa première case), d'une colonne (dans sa case du haut)
     lg      des colonnes égales        va  haut, milieu, bas        rayon  coins du tableau        esp  des lignes détachées (lf leur fond, lr leurs coins)
     sl      couleur de la ligne sous la souris        pied  la dernière ligne est un total        colle  ce qui reste en vue quand on défile : t, c, tc (hm : hauteur)
     tel     au téléphone : défile, cartes (une ligne = une carte), serre (plus petit)
     tri     un clic sur un titre range les lignes        cher  une case de recherche (cht : ce qu'elle dit)        max  combien de lignes avant « Voir plus » (maxt)
   Le script : vivant.js, tableau. */
"use strict";
const TAB_TEL = [["", "Il défile de côté"], ["cartes", "Une carte par ligne"], ["serre", "Plus petit, pour tenir"]];

const TableauPlus = (() => {
  const lit = d => String(d.lignes || "").split("\n").filter(l => l.trim()).map(l => l.split(/\t|\|/).map(c => c.trim()));
  const larg = l => Math.max(1, ...l.map(x => x.length)), a_ = a => (a && a.data) || {};
  const grille = d => d.cases || (L => { const n = larg(L); return L.map(l => Array.from({ length: n }, (_, i) => ({ texte: esc(l[i] || "") }))); })(lit(d));      // comme des cases, même quand ce sont des lignes de texte
  const entrees = a => a_(a).cases ? [].concat(...a_(a).cases) : [], nc = a => a_(a).cases && a_(a).cases[0] ? a_(a).cases[0].length : larg(lit(a_(a)));
  function cases(a) {                 // un tableau simple passe aux cases, sans changer d'allure
    const d = a.data = a.data || {}; if (!d.cases) { d.cases = grille(d); delete d.lignes; } const n = nc(a); d.cases.forEach(l => { while (l.length < n) l.push({ texte: "" }); });
    d.col = Array.from({ length: n }, (_, i) => (d.col || [])[i] || {}); return d.cases;
  }

  /* ---------- dans la page ---------- */
  const tel = d => /^(cartes|serre)$/.test(d.tel) ? d.tel : "", tete = (d, n) => d.entete !== false && n > 1, pied = (d, n) => !!d.pied && n > 2, colle = d => /^(t|c|tc)$/.test(d.colle) ? d.colle : "", fixe = d => !!d.lg || (d.col || []).some(x => x && x.w > 0) || (d.cases || []).some(l => l.some(x => x.z));
  const limite = d => { const R = d.cases.length, k = R - (tete(d, R) ? 1 : 0) - (pied(d, R) ? 1 : 0); return d.max > 0 && d.max < k ? Math.round(d.max) : 0; }, pousse = d => !!d.cases && (!!d.cher || limite(d) > 0);      // il change de hauteur sur le site : ce qui est dessous suit
  function html(d) {
    const C = d.cases, n = C[0] ? C[0].length : 0, R = C.length, T = tete(d, R), F = pied(d, R), col = d.col || [], pris = {}, max = limite(d); if (!R || !n) return absent("Tableau vide : ajouter une ligne dans le volet de droite");
    const titres = tel(d) === "cartes" && T ? C[0].map(x => brut(x.texte).trim()) : null;
    const kase = (x, r, c) => {
      const t = T && !r ? "th" : "td", k = col[c] || {}, sp = Math.min(bornes(x.sp, 1, n, 1), n - c), sr = Math.min(bornes(x.sr, 1, R, 1), (F && r < R - 1 ? R - 1 : R) - r), cache = pris[r + "." + c], ou = `data-e="cases.${r}.${c}.texte"`, sur = T && !r ? 1 : sr;
      if (!cache) for (let i = 0; i < sur; i++) for (let j = 0; j < sp; j++) if (i || j) pris[(r + i) + "." + (c + j)] = 1;
      return `<${t}${x.z ? "" : " " + ou}${k.tm ? ' class="mepw-nt"' : ""}${cache ? " hidden" : ""}${!cache && sp > 1 ? ` colspan="${sp}"` : ""}${!cache && sur > 1 ? ` rowspan="${sur}"` : ""}${titres && r && titres[c] ? attr("data-l", titres[c]) : ""}${st({ "--mw-al": x.al || k.al })}>`
        + (x.z ? (h => x.zh ? caseZone(x) + h : h + caseZone(x))(`<div class="mepw-x" ${ou}>${x.texte || ""}</div>`) : x.texte || "") + `</${t}>`;
    };
    const rang = (l, r) => `<tr data-r="${r}"${max && r - (T ? 1 : 0) >= max && !(F && r === R - 1) ? ' class="mepw-sup"' : ""}>${l.map((x, c) => kase(x, r, c)).join("")}</tr>`, L = C.map(rang);
    return `<div class="mepw mepw-tab" data-cz${attr("data-traits", /^(h|aucun)$/.test(d.traits) ? d.traits : "")}${d.col1 ? " data-col1" : ""}${d.raies ? " data-raies" : ""}${fixe(d) ? " data-lg" : ""}${attr("data-va", /^(m|b)$/.test(d.va) ? d.va : "")}${d.rayon > 0 ? " data-rayon" : ""}${d.esp > 0 ? " data-esp" : ""}${d.sl ? " data-sl" : ""}${attr("data-colle", colle(d))}${attr("data-tel", tel(d))}${d.tri && T ? " data-tri" : ""}${max ? attr("data-max", max) : ""}${max || d.cher ? ' data-pousse=""' : ""}`
      + st({ "--mw-px": px(d.px), "--mw-py": px(d.py), "--mw-al": d.al, "--mw-be": px(d.be), "--mw-bc": d.bc, "--mw-tf": d.tf, "--mw-tc": d.tc, "--mw-rf": d.rf, "--mw-rt": d.rayon > 0 ? px(d.rayon) : null, "--mw-es": d.esp > 0 ? px(d.esp) : null, "--mw-lf": d.lf, "--mw-lr": px(d.lr), "--mw-su": d.sl, "--mw-hm": px(d.hm) })
      + `>${d.cher ? `<input type="search" class="mepw-tab-q"${attr("placeholder", d.cht || "Chercher…")}${attr("aria-label", d.cht || "Chercher dans le tableau")} data-mepw-nav>` : ""}<div class="mepw-tab-d"><table>${(d.col || []).some(x => x && x.w > 0) ? `<colgroup>${Array.from({ length: n }, (_, i) => `<col${(col[i] || {}).tm ? ' class="mepw-nt"' : ""}${st({ width: (col[i] || {}).w > 0 ? bornes(col[i].w, 1, 100, 20) + "%" : null })}>`).join("")}</colgroup>` : ""}`
      + `${T ? `<thead>${L[0]}</thead>` : ""}<tbody>${L.slice(T ? 1 : 0, F ? R - 1 : R).join("")}</tbody>${F ? `<tfoot>${L[R - 1]}</tfoot>` : ""}</table></div>${max ? `<div class="mepw-plus"><button type="button" data-mepw-nav>${esc(d.maxt || "Voir plus")}</button></div>` : ""}</div>`;
  }
  const W = "mep-a .mepw-tab", D_ = W + ">.mepw-tab-d", B = ">table>*>tr>*", TEL = "@media (max-width:760px)", av = (a, r) => `${W}${a}>.mepw-tab-d${r}`, FP = "var(--mep-c1,#14121f)";
  [
    [d => d.cases, `${D_}{overflow-x:auto}${W}[data-cz]{overflow:visible}${D_}>table>tfoot>tr>td{font-weight:700}${TEL}{${D_} .mepw-nt{display:none}}`],
    [fixe, `${av("[data-lg]", ">table")}{table-layout:fixed}${av("[data-lg]", B)}{overflow-wrap:anywhere}`],
    [d => /^(m|b)$/.test(d.va), `${av('[data-va="m"]', B)}{vertical-align:middle}${av('[data-va="b"]', B)}{vertical-align:bottom}`],
    [d => d.rayon > 0, `${av("[data-rayon]", "")}{border-radius:var(--mw-rt);box-shadow:inset 0 0 0 var(--mw-be,1px) var(--mw-bc,#80808066)}${W}[data-rayon][data-traits="aucun"]>.mepw-tab-d{box-shadow:none}${av("[data-rayon]", ">table")}{border-style:hidden}`],
    [d => d.esp > 0, `${av("[data-esp]", "")}{box-shadow:none}${av("[data-esp]", ">table")}{border-collapse:separate;border-spacing:0 var(--mw-es)}${av("[data-esp]", ">table>*>tr>td")}{background:var(--mw-lf,#8080801f)}${av("[data-esp]", B + ":first-child")}{border-top-left-radius:var(--mw-lr,0);border-bottom-left-radius:var(--mw-lr,0)}${av("[data-esp]", B + ":last-child")}{border-top-right-radius:var(--mw-lr,0);border-bottom-right-radius:var(--mw-lr,0)}`],
    [d => d.sl, `${av("[data-sl]", ">table>tbody>tr>td")}{transition:background .2s}html:not(.mep-edit) ${av("[data-sl]", ">table>tbody>tr:hover>td")}{background:var(--mw-su)}`],
    [colle, `${av("[data-colle]", "")}{overflow:auto}${av('[data-colle^="t"]', "")}{max-height:var(--mw-hm,420px)}${av('[data-colle^="t"]', ">table>thead>tr>th")}{position:sticky;top:0;z-index:2;background:var(--mw-tf,${FP})}${av('[data-colle$="c"]', B + ":first-child")}{position:sticky;left:0;z-index:1;background:var(--mw-lf,${FP})}${av('[data-colle="tc"]', ">table>thead>tr>th:first-child")}{z-index:3}`],
    [d => tel(d) === "serre", `${TEL}{${av('[data-tel="serre"]', B)}{padding:calc(var(--mw-py,10px)*.6) calc(var(--mw-px,14px)*.4);font-size:.82em}}`],
    [d => tel(d) === "cartes", (c => `${TEL}{${c(">table")},${c(">table>tbody")},${c(">table>tfoot")},${c(">table>*>tr")}{display:block}${c(">table>thead")}{display:none}${c(">table>*>tr:not(.mepw-hors)")}{margin:0 0 12px;padding:6px 0;border:var(--mw-be,1px) solid var(--mw-bc,#80808066);border-radius:var(--mw-rt,var(--mw-lr,8px))}${c(">table>*>tr>td:not([hidden])")}{display:flex;justify-content:space-between;gap:16px;width:auto;border:0;text-align:right;padding:calc(var(--mw-py,10px)*.5) var(--mw-px,14px)}${c(">table>*>tr>td[data-l]::before")}{content:attr(data-l);flex:none;max-width:45%;font-weight:700;text-align:left}${c(">table>*>tr>td:not([data-l])")}{display:block;text-align:left}${c(">table>*>tr>td:empty")}{display:none}${c(">table>*>tr>td>.mepw-z")}{flex:1 1 auto}${c(">table>*>tr>*")}{border-radius:0!important}${c("")}{box-shadow:none}}`)(r => av('[data-tel="cartes"]', r))],
    [d => d.tri, `html:not(.mep-edit) ${av("[data-tri]", ">table>thead>tr>th")}{cursor:pointer}${av("[data-tri]", ">table>thead>tr>th::after")}{content:"↕";display:inline-block;margin-left:.45em;font-size:.8em;opacity:.45}${av("[data-tri]", ">table>thead>tr>th[aria-sort=ascending]::after")}{content:"↑";opacity:1}${av("[data-tri]", ">table>thead>tr>th[aria-sort=descending]::after")}{content:"↓";opacity:1}`],
    [d => d.cher, `${W}>.mepw-tab-q{display:block;width:100%;max-width:320px;box-sizing:border-box;margin:0 0 14px;padding:.6em 1em;border:1px solid var(--mw-bc,#80808099);border-radius:40px;background:none;color:inherit;font:inherit}${W}>.mepw-tab-q::placeholder{color:inherit;opacity:.6}${D_} tr.mepw-hors{display:none!important}`],
    [d => d.max > 0, `${W}:not(.mepw-tout)>.mepw-tab-d tr.mepw-sup{display:none!important}${W}>.mepw-plus{display:flex;justify-content:center;padding-top:16px}${W}>.mepw-plus>button{padding:.6em 1.5em;border:1px solid currentColor;border-radius:40px;background:none;color:inherit;font-weight:600;cursor:pointer}${W}.mepw-tout>.mepw-plus{display:none}`],
  ].forEach(x => CSS_SELON.push(["tableau", d => d.cases && x[0](d), x[1]]));

  /* ---------- une case, sa ligne, sa colonne : des parties (mod-parties.js) ---------- */
  const Q = ">.mepw>.mepw-tab-d>table>*>tr", nth = (c, k) => `:nth-child(${c + 1})`.repeat(k), SEL = /^>\.mepw>\.mepw-tab-d>table>\*>tr(?:\[data-r="(\d+)"\](\[data-r\])?)?>(?:\*|:nth-child\((\d+)\).*)$/;
  const PARTS = [
    { k: "case", f: "c", n: "Case", par: 1, cle: (a, i) => { const n = nc(a); return `${Q}[data-r="${Math.floor(i / n)}"]>${nth(i % n, 4)}`; }, lit: t => { const m = SEL.exec(t); return m && m[1] != null && !m[2] && m[3] ? n => +m[1] * n + +m[3] - 1 : null; } },
    { k: "lig", f: "c", n: "Ligne", par: 1, cle: (a, i) => `${Q}[data-r="${Math.floor(i / nc(a))}"][data-r]>*`, lit: t => { const m = SEL.exec(t); return m && m[2] && !m[3] ? n => +m[1] * n : null; } },
    { k: "col", f: "c", n: "Colonne", par: 1, cle: (a, i) => `${Q}>${nth(i % nc(a), 3)}`, lit: t => { const m = SEL.exec(t); return m && m[1] == null && m[3] ? () => +m[3] - 1 : null; } },
  ].map(p => Object.assign({ si: d => !!d.cases }, p));

  /* ---------- les gestes : ajouter, ôter, déplacer, fusionner ---------- */
  const visee = a => { const k = ouverts[cleAjout(a) + "|items"], n = nc(a) * grille(a_(a)).length; return k != null && k >= 0 && k < n ? k : 0; };
  const pose = (a, i) => { ouverts[cleAjout(a) + "|items"] = i; }, donne = (de, vers, k) => { if (de && vers && de.parts && de.parts[k]) { (vers.parts = vers.parts || {})[k] = de.parts[k]; delete de.parts[k]; if (!Object.keys(de.parts).length) delete de.parts; } };
  function bouge(f) {                 // f(cases, colonnes, rang, colonne, nombre de colonnes) rend la case visée ensuite : [rang, colonne]
    const a = ajout(); if (!a) return; const C = cases(a), n = nc(a), i = visee(a), r = f(C, a.data.col, Math.floor(i / n), i % n, n) || [0, 0], m = nc(a); pose(a, Math.max(0, Math.min(C.length - 1, r[0])) * m + Math.max(0, Math.min(m - 1, r[1]))); finListe(); if (sel && Zones.sorteDe(sel)) Zones.vise(sel, visee(a), true);
  }
  const ligneNeuve = n => Array.from({ length: n }, () => ({ texte: "" })), insC = (C, K, c) => { C.forEach(l => { l.splice(c, 0, { texte: "" }); if (!c) donne(l[1], l[0], "lig"); }); K.splice(c, 0, {}); };
  const FAITS = {
    tabCase: ev => { const a = ajout(), i = +ev.currentTarget.dataset.i; if (!a) return; if (!a.data.cases) { cases(a); rendu(); valide(); } pose(a, i); Zones.vise(sel, i, true); peint(); },
    tabEcris: () => ecris(sel, visee(ajout())),
    tabLH: () => bouge((C, K, r, c, n) => { C.splice(r, 0, ligneNeuve(n)); if (!r) C[0].forEach((x, j) => donne(C[1][j], x, "col")); return [r, c]; }),
    tabLB: () => bouge((C, K, r, c, n) => { C.splice(r + 1, 0, ligneNeuve(n)); return [r + 1, c]; }),
    tabCG: () => bouge((C, K, r, c) => { insC(C, K, c); return [r, c]; }), tabCD: () => bouge((C, K, r, c) => { insC(C, K, c + 1); return [r, c + 1]; }),
    tabLDouble: () => bouge((C, K, r, c) => { C.splice(r + 1, 0, copie(C[r])); C[r + 1].forEach(x => { if (x.parts) delete x.parts.col; }); return [r + 1, c]; }),
    tabLOte: () => bouge((C, K, r, c) => { if (C.length < 2) { dit("C'est la dernière ligne."); return [r, c]; } const l = C.splice(r, 1)[0]; if (!r) l.forEach((x, j) => donne(x, C[0][j], "col")); return [r, c]; }),
    tabCOte: () => bouge((C, K, r, c, n) => { if (n < 2) { dit("C'est la dernière colonne."); return [r, c]; } C.forEach(l => { const x = l.splice(c, 1)[0]; if (!c) donne(x, l[0], "lig"); }); K.splice(c, 1); return [r, c]; }),
    tabMonte: () => bouge((C, K, r, c) => ligneVers(C, r, r - 1, c)), tabDescend: () => bouge((C, K, r, c) => ligneVers(C, r, r + 1, c)),
    tabGauche: () => bouge((C, K, r, c, n) => colVers(C, K, r, c, c - 1, n)), tabDroite: () => bouge((C, K, r, c, n) => colVers(C, K, r, c, c + 1, n)),
    tabFusD: () => bouge((C, K, r, c, n) => { const x = C[r][c], s = bornes(x.sp, 1, n, 1); if (c + s < n) { avale(x, C[r][c + s]); x.sp = s + 1; } else dit("Rien à droite de cette case."); return [r, c]; }),
    tabFusB: () => bouge((C, K, r, c) => { const x = C[r][c], s = bornes(x.sr, 1, C.length, 1); if (r + s < C.length && !(ajout().data.entete !== false && !r)) { avale(x, C[r + s][c]); x.sr = s + 1; } else dit(r + s < C.length ? "L'en-tête reste sur une seule ligne." : "Rien sous cette case."); return [r, c]; }),
    tabSepare: () => bouge((C, K, r, c) => { delete C[r][c].sp; delete C[r][c].sr; return [r, c]; }),
  };
  const avale = (x, y) => { if (y && brut(y.texte).trim()) { x.texte = [x.texte, y.texte].filter(t => brut(t).trim()).join("<br>"); y.texte = ""; } };      // la case qui disparaît donne son texte à l'autre
  function ligneVers(C, r, v, c) { if (v < 0 || v >= C.length) return [r, c]; const h = Math.min(r, v); [C[h], C[h + 1]] = [C[h + 1], C[h]]; if (!h) C[0].forEach((x, j) => { const k = C[1][j].parts && C[1][j].parts.col; if (k) donne(C[1][j], x, "col"); }); return [v, c]; }
  function colVers(C, K, r, c, v, n) { if (v < 0 || v >= n) return [r, c]; const g = Math.min(c, v); C.forEach(l => { [l[g], l[g + 1]] = [l[g + 1], l[g]]; if (!g) donne(l[1], l[0], "lig"); }); [K[g], K[g + 1]] = [K[g + 1], K[g]]; return [r, v]; }

  /* ---------- écrire dans la page ---------- */
  const celluleDe = (M, i) => Zones.panneaux(M)[i] || null;
  function ecris(M, i) { const a = ajoutDe(M); if (!a) return; if (!a.data.cases) { cases(a); rendu(); } const e = celluleDe(M, i), z = e && (e.hasAttribute("data-e") ? e : e.querySelector("[data-e]")); if (!z) return; pose(a, i); texte(trouve(M), z); }
  function pret(el, vise) {           // un double-clic dans un tableau encore fait de lignes de texte : il passe aux cases, et c'est la même case qu'on écrit
    const M = selecteur(el), a = ajoutDe(M), c = vise && vise.closest && vise.closest("th,td"); if (!a || !c || c.closest("mep-a") !== el) return vise; const i = Zones.panneaux(M).indexOf(c); if (i < 0) return vise;
    if (!a.data.cases) { cases(a); rendu(); } pose(a, i); const e = celluleDe(M, i); return e ? (e.hasAttribute("data-e") ? e : e.querySelector("[data-e]")) || e : vise;
  }
  function suivante(e, arriere) {     // Tab pendant qu'on écrit : la case d'après ; au bout, une ligne de plus
    const c = e.closest("th,td"), m = c && c.closest("mep-a"), M = m && selecteur(m), a = M && ajoutDe(M); if (!a || a.type !== "tableau") return false; let i = Zones.panneaux(M).indexOf(c); tientTexte = false; finTexte();
    const cache = k => { const x = celluleDe(M, k); return x && x.hasAttribute("hidden"); }; do i += arriere ? -1 : 1; while (cache(i)); if (i < 0) return true; if (i >= entrees(a).length) { a.data.cases.push(ligneNeuve(nc(a))); rendu(); } ecris(M, i); const s = win.getSelection(), t = enTexte; if (t) { const r = doc.createRange(); r.selectNodeContents(t); s.removeAllRanges(); s.addRange(r); } return true;
  }
  const plat = h => brut(h).trim().replace(/\s*\n\s*/g, " ↵ "), replie = t => esc(t).replace(/\s*↵\s*/g, "<br>");      // une case de plusieurs lignes tient sur une seule dans le champ
  function suitLignes(a, t) {         // le tableau réécrit d'un bloc : une ligne qu'on n'a pas touchée garde ses objets et son dessin
    const C = cases(a), L = lit({ lignes: t }), n = larg(L), dit1 = l => l.map(x => plat(x.texte)).join("|"), libres = C.map((l, i) => ({ l, i, t: dit1(l) })); if (!L.length) return;
    const pareil = C.length === L.length; a.data.cases = L.map((l, r) => { while (l.length < n) l.push(""); const k = libres.find(x => x.t === l.slice(0, x.l.length).join("|")) || (pareil ? libres.find(x => x.i === r) : null); if (k) libres.splice(libres.indexOf(k), 1); return l.map((c, j) => { const x = k && k.l[j]; if (!x) return { texte: replie(c) }; if (plat(x.texte) !== c) x.texte = replie(c); return x; }); });
    cases(a);
  }

  /* ---------- le volet de droite ---------- */
  function volet(d, a) {
    const C = grille(d), n = C[0] ? C[0].length : 1, i = Math.min(visee(a), C.length * n - 1), r = Math.floor(i / n), c = i % n, x = (C[r] || [])[c] || {}, mot = y => { const t = brut(y.texte).trim(); return t ? esc(t.length > 16 ? t.slice(0, 15) + "…" : t) : y.z ? "▣" : "·"; }, T = tete(d, C.length), b = (k, t, titre, off) => bouton(k, t, ` title="${titre}"${off ? " disabled" : ""}`);
    return groupe("w-tab", "Les cases", `<div class="tabg" style="grid-template-columns:repeat(${n},minmax(${n > 4 ? 54 : 0}px,1fr))">${C.map((l, y) => l.map((e, k) => `<button type="button" data-act="tabCase" data-i="${y * n + k}" class="${y * n + k === i ? "on" : ""}${T && !y ? " t" : ""}${e.z ? " z" : ""}">${mot(e)}</button>`).join("")).join("")}</div>
      <div class="outils">${b("tabEcris", "✎ Écrire dans cette case", "Ou double-cliquer la case dans la page. Tab passe à la suivante")}</div>
      <div class="tabo"><span>Ligne</span>${b("tabLH", "＋ ↑", "Une ligne au-dessus")}${b("tabLB", "＋ ↓", "Une ligne en dessous")}${b("tabMonte", "▲", "La monter", !r)}${b("tabDescend", "▼", "La descendre", r === C.length - 1)}${b("tabLDouble", "⧉", "La dupliquer")}${b("tabLOte", "✕", "L'enlever")}
      <span>Colonne</span>${b("tabCG", "＋ ←", "Une colonne à gauche")}${b("tabCD", "＋ →", "Une colonne à droite")}${b("tabGauche", "◀", "La décaler à gauche", !c)}${b("tabDroite", "▶", "La décaler à droite", c === n - 1)}<i></i>${b("tabCOte", "✕", "L'enlever")}
      <span>Case</span>${b("tabFusD", "⇥", "L'agrandir sur la case de droite")}${b("tabFusB", "⤓", "L'agrandir sur la case du dessous")}${x.sp > 1 || x.sr > 1 ? `<button type="button" class="long" data-act="tabSepare">Séparer</button>` : ""}</div>
      ${d.cases ? `${segs("Cette case", `a.cases.${r}.${c}.al`, [["", "Auto"]].concat(TEXTE3), true)}<p class="petit">Sa couleur, son fond, sa bordure, ou ceux de toute sa ligne ou de sa colonne : rubrique « Dessin », « Seulement ».</p>${Zones.corps(`a.cases.${r}.${c}`, x, i)}` : ""}`, true)
      + (d.cases ? groupe("w-tabk", `Colonne ${c + 1}`, `${num("Largeur", `a.col.${c}.w`, { min: 0, max: 100, u: "%", ph: "auto" })}${segs("Alignement", `a.col.${c}.al`, [["", "Auto"]].concat(TEXTE3), true)}${coche(`a.col.${c}.tm`, "Cachée au téléphone")}`) : "")
      + groupe("w-tabx", "Coller ou écrire d'un bloc", `<textarea rows="6" class="code" data-tab-lignes spellcheck="false">${esc(d.cases ? d.cases.map(l => l.map(e => plat(e.texte)).join(" | ")).join("\n") : d.lignes || "")}</textarea><p class="petit">Une ligne par rang, les cases séparées par « | », « ↵ » pour aller à la ligne dans une case. On peut coller ici des cases copiées dans Excel, Numbers ou Google Sheets. Les lignes qui ne changent pas gardent leurs objets et leur dessin.</p>`)
      + groupe("w-tabd", "Allure", `${coche("a.entete", "La première ligne est l'en-tête", true)}${d.cases ? coche("a.pied", "La dernière ligne est un total") : ""}${coche("a.col1", "Première colonne en gras")}${coche("a.raies", "Une ligne sur deux teintée")}
        ${segs("Alignement", "a.al", TEXTE3)}${d.cases ? segs("En hauteur", "a.va", [["", "Haut"], ["m", "Milieu"], ["b", "Bas"]], true) + coche("a.lg", "Colonnes de même largeur") : ""}${num("Marge ↔ des cases", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕ des cases", "a.py", { min: 0, max: 60, u: "px" })}
        ${sous("Traits")}${choix("Tracé", "a.traits", [["", "Quadrillage"], ["h", "Lignes horizontales"], ["aucun", "Aucun"]])}${num("Épaisseur", "a.be", { min: 0, max: 8, u: "px" })}${couleur("Couleur", "a.bc")}${d.cases ? num("Coins du tableau", "a.rayon", { min: 0, max: 60, u: "px" }) : ""}
        ${d.cases ? sous("Des lignes détachées") + num("Écart entre elles", "a.esp", { min: 0, max: 40, u: "px" }) + (d.esp > 0 ? couleur("Leur fond", "a.lf") + num("Leurs coins", "a.lr", { min: 0, max: 60, u: "px" }) : "") : ""}
        ${sous("Couleurs")}${couleur("Fond de l'en-tête", "a.tf")}${couleur("Texte de l'en-tête", "a.tc")}${couleur("Teinte des lignes", "a.rf")}${d.cases ? couleur("Ligne sous la souris", "a.sl") : ""}<p class="petit">Police, taille, couleur du texte : rubrique « Texte ».</p>`, true)
      + (d.cases ? groupe("w-tabc", "Pour les visiteurs", `${T ? coche("a.tri", "Un clic sur un titre range les lignes") : ""}${coche("a.cher", "Une case de recherche au-dessus", false, true)}${d.cher ? champ("Elle dit", "a.cht", "Chercher…") : ""}
        ${num("Lignes d'abord", "a.max", { min: 0, max: 100, ph: "toutes" })}${d.max > 0 ? champ("Le bouton dit", "a.maxt", "Voir plus") : ""}
        ${choix("Reste en vue", "a.colle", [["", "Rien"], ["t", "L'en-tête"], ["c", "La première colonne"], ["tc", "Les deux"]], true)}${/^t/.test(colle(d)) ? num("Hauteur du tableau", "a.hm", { min: 120, max: 1200, u: "px", ph: 420 }) : ""}
        ${choix("Au téléphone", "a.tel", TAB_TEL, true)}`) : "");
  }
  function branche() { const t = panneau.querySelector("[data-tab-lignes]"); if (t) t.addEventListener("change", () => { const a = ajout(); if (!a || a.type !== "tableau") return; suitLignes(a, t.value); pose(a, 0); finListe(); }); }
  return { grille, entrees, cases, html, PARTS, FAITS, volet, branche, pret, suivante, ecris, nc, pousse };
})();
