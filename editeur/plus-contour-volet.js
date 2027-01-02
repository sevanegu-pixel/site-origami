/* Origami Atelier : dans la rubrique « Texte », l'image que le texte contourne (c.imt) et la forme dans laquelle il s'écrit (c.tf). Ce que ces réglages
   deviennent sur la page : plus-contour.js. */
"use strict";
const Contour = (() => {
  const petit = t => `<p class="petit">${t}</p>`;
  function dessin(k) {                 // neuf lignes de texte, dans la forme k
    if (k === "coupe") return `<svg viewBox="0 0 46 36" width="46" height="36"><path d="M4 7 42 2 38 33 8 30Z" fill="none" stroke="currentColor" stroke-dasharray="3 2"/><path d="M9 11H37M10 16H36M11 21H35M12 26H34" stroke="currentColor" stroke-width="2"/></svg>`;
    const b = k ? bordsForme({ f: k }) : [null, null], a = (l, t) => { if (!l) return 0; for (let i = 1; i < l.length; i++) if (t <= l[i][0]) { const [x, y] = l[i - 1], [u, v] = l[i]; return u === x ? v : y + (v - y) * (t - x) / (u - x); } return l[l.length - 1][1]; };
    return `<svg viewBox="0 0 46 36" width="46" height="36"><path d="${Array.from({ length: 9 }, (x, i) => { const t = (i + 0.5) / 9, g = 3 + 40 * a(b[0], t), d = 43 - 40 * a(b[1], t); return d - g > 1.5 ? `M${g.toFixed(1)} ${(2 + i * 4).toFixed(1)}H${d.toFixed(1)}` : ""; }).join("")}" stroke="currentColor" stroke-width="2"/></svg>`;
  }
  const libre = e => { const p = win.getComputedStyle(e, "::before"); return e.tagName === "MEP-A" || /^(none|normal)$/.test(p.content) || p.getPropertyValue("--mep-q").trim() === "1"; };
  function volet(x) {                  // x : voir Ecriture.suite (plus-texte.js)
    const { e, a, c } = x, m = c.imt || {}, t = c.tf || {}, F = FORMES_TEXTE[t.f], q = "c.imt.", w = "c.tf.", im = aContourImage(c); if (!libre(e)) return "";
    const force = d => num("Force", q + "a", { min: 0, max: 90, u: "%", ph: d });
    const image = `<div class="outils">${bouton("imtChoisit", im ? "Changer l'image…" : "Choisir une image…")}${im ? bouton("imtRetire", "Retirer") : ""}</div>` + (!im ? petit("Le texte passe à côté, puis dessous, en suivant son contour.") : segs("Côté", q + "co", [["", "⇤", "À gauche du texte"], ["d", "⇥", "À droite du texte"]])
      + num("Largeur", q + "l", { min: 8, max: 90, u: "%", ph: 40 }) + num("Largeur, téléphone", q + "lm", { min: 8, max: 100, u: "%", suit: [q + "l", 40], aide: "Vide : comme sur ordinateur. 100 : au-dessus du texte, sur toute la largeur" }) + num("Hauteur", q + "k", { min: 10, max: 300, u: "%", ph: 100, aide: "En % de sa largeur : 100, un carré" })
      + num("Descendue de", q + "y", { min: 0, max: 600, u: "px", ph: 0, aide: "Le texte commence au-dessus d'elle" }) + num("Écart", q + "e", { min: 0, max: 80, u: "px", ph: 18 })
      + choix("Le texte suit", q + "f", Object.keys(CONTOURS_IMAGE).filter(k => k !== "image" || m.pts).map(k => [k, CONTOURS_IMAGE[k]]), true) + (/^penche/.test(m.f || "") ? force(35) : /^(vague|zigzag|main)$/.test(m.f || "") ? force(14) + num("Combien", q + "n", { min: 1, max: 20, ph: 3 }) : "") + (m.f ? "" : num("Arrondi", q + "r", { min: 0, max: 200, u: "px", ph: 0 })) + champ("Description", q + "t", "Ce qu'on y voit, pour qui ne la voit pas"));
    const forme = im ? petit("Ce texte contourne déjà une image : la retirer pour l'écrire dans une forme.") : +c.lmax > 0 ? petit("Un texte coupé après quelques lignes ne suit pas de forme : vider « Lignes montrées »." ) : Allure.tuiles("tfForme", [["", "Aucune", `<b>${dessin("")}</b>`]].concat(Object.keys(FORMES_TEXTE).map(k => [k, FORMES_TEXTE[k][0], `<b>${dessin(k)}</b>`])), t.f || "")
      + (!F ? "" : (t.f === "coupe" ? petit("Le texte suit la découpe de son cadre (rubrique « Découpe ») : la dessiner, tirer ses points, et les lignes s'y rangent.") : num("Force", w + "a", { min: 2, max: t.co ? 90 : 50, u: "%", ph: F[1], aide: "De combien le bord rentre, au plus, en % de la largeur" }) + (F[2] ? num(t.f === "marches" ? "Marches" : "Combien", w + "n", { min: 1, max: 20, ph: F[2] }) : ""))
        + segs("Bords", w + "co", a ? [["", "Les deux"], ["g", "Gauche"], ["d", "Droit"]] : [["g", "Gauche"], ["d", "Droit"]], t.co === undefined) + num("Écart", w + "e", { min: 0, max: 80, u: "px", ph: t.f === "coupe" ? 8 : 0 }) + coche(w + "m", "Aussi au téléphone") + (a ? "" : petit("Un texte du site suit une forme d'un seul côté. Des deux côtés : un texte ajouté.")));
    return repli("imt", "Image dans le texte", image) + repli("tforme", "Écrit dans une forme", `<div class="tf-choix">${forme}</div>`);
  }
  function suit(s, chemin) { const c = (P.el[s] || {}).c; if (!c) return; if (chemin === "c.imt.co" && c.imt && !c.imt.s) delete c.imt; }
  const qui = () => (sels.length ? sels : [sel]).filter(Boolean), fini = () => { rendu(); valide(); peint(); };
  /* Une image : ses proportions et, si son fond est transparent, son contour vu de chaque côté. */
  async function mesure(src) {
    const i = new Image(); i.src = new URL(src, doc.baseURI).href; await i.decode(); const k = i.naturalHeight / i.naturalWidth * 100 || 100, W = 120, H = Math.max(20, Math.min(360, Math.round(W * k / 100))), t = document.createElement("canvas"); t.width = W; t.height = H;
    const g = t.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0, W, H); const r = { k: Math.round(k) };
    try {
      const d = g.getImageData(0, 0, W, H).data, plein_ = (x, y) => d[(y * W + x) * 4 + 3] > 50; let trous = 0; for (let n = 3; n < d.length; n += 4) if (d[n] < 50) trous++; if (trous < W * H * 0.06) return r;
      const N = 30, pts = [], ptd = []; for (let b = 0; b < N; b++) { let mx = -1, mn = W; for (let y = Math.floor(b * H / N); y < Math.max(Math.floor(b * H / N) + 1, Math.floor((b + 1) * H / N)) && y < H; y++) for (let x = 0; x < W; x++) if (plein_(x, y)) { if (x > mx) mx = x; if (x < mn) mn = x; } const v = mx < 0 ? 0 : (mx + 1) / W * 100, u = mx < 0 ? 0 : 100 - mn / W * 100; [b / N, (b + 1) / N].forEach(h => { pts.push([+v.toFixed(1), +(h * 100).toFixed(1)]); ptd.push([+u.toFixed(1), +(h * 100).toFixed(1)]); }); }
      const lisse = l => l.filter((p, n) => !(n && n < l.length - 1 && l[n - 1][0] === p[0] && l[n + 1][0] === p[0])); r.pts = lisse(pts); r.ptd = lisse(ptd); r.f = "image";
    } catch (e) {}
    return r;
  }
  function rondit(s) {                 // un rond, un losange : la largeur du cadre pour que la forme soit aussi haute que large
    const e = trouve(s), g = (P.el[s] || {}).d; if (!e || !g || e.tagName !== "MEP-A" || !(g.w > 0) || g.h > 0) return;
    for (let n = 0; n < 7; n++) { const w = e.offsetWidth, h = e.offsetHeight; if (!h || Math.abs(w / h - 1) < 0.03) break; g.w = Math.round(Math.max(120, Math.min(1100, Math.sqrt(w * h)))); rendu(); }
  }
  const FAITS = {
    imtChoisit: () => { const L = qui(); choisirPhoto(async src => { let r = { k: 100 }; try { r = await mesure(src); } catch (e) {} L.forEach(s => { const c = itemDe(s, true).c, m = c.imt = c.imt || {}; delete m.pts; delete m.ptd; if (m.f === "image") delete m.f; Object.assign(m, { s: src }, r, m.f ? { f: m.f } : {}); }); fini(); }); },
    imtRetire: () => { qui().forEach(s => { delete itemDe(s, true).c.imt; }); fini(); },
    tfForme: ev => { const k = ev.currentTarget.dataset.v; qui().forEach(s => { const c = itemDe(s, true).c, a = ajoutDe(s), avant = c.tf || {}; if (!k) { delete c.tf; return; } c.tf = sansVides({ f: k, co: a ? avant.co : avant.co || "g", e: avant.e, m: avant.m }); if (a && FORMES_TEXTE[k][5] && !c.align) c.align = "center"; }); rendu(); if (/^(rond|losange)$/.test(k)) qui().forEach(rondit); fini(); },
  };
  return { volet, suit, mesure, dessin, FAITS };
})();
