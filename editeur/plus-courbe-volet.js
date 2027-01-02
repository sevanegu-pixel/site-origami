/* Origami Atelier : le volet des lettres posées une à une (plus-courbe.js) : les courbes, les lettres un peu folles, et chaque lettre prise à la main. */
"use strict";
const LETTRES_PLUS = ["e", "hr", "hy", "hs"], aCourbe = c => !!(c && c.cb && (c.cb.t || c.cb.u || LETTRES_PLUS.some(k => plein(c.cb[k]) && +c.cb[k] !== (k === "e" ? 100 : 0)) || (c.cb.l && Object.keys(c.cb.l).length)));
const Courbe = (() => {
  /* nom, la force : [nom, min, max, pas, unité, départ], le nombre : pareil ; d : ses lettres peuvent rester droites */
  const FORMES = {
    arc: ["Arc", ["Ouverture", -355, 355, 5, "°", 90], null, 1, "Au-dessus de 0 : en arc-en-ciel. En dessous : en sourire. 355 : presque un tour"],
    cercle: ["Cercle", null, null, 1], vague: ["Vague", ["Hauteur", -200, 200, 5, "%", 40], ["Vagues", 0.5, 8, 0.25, "", 1.5], 1], spirale: ["Spirale", ["Rétrécit", 0, 150, 5, "%", 100], ["Tours", 0.5, 5, 0.25, "", 2], 1],
    dome: ["Pont", ["Hauteur", -300, 300, 5, "%", 60], null, 0, "Les lettres restent droites. En dessous de 0 : en creux"], monte: ["Montée", ["Pente", -60, 60, 1, "°", 12], null, 0], marches: ["Marches", ["Hauteur d'une marche", -200, 200, 5, "%", 50], null, 0, "Une marche par mot"], zigzag: ["Zigzag", ["Écart", 0, 200, 5, "%", 25], null, 0],
    toit: ["Toit", ["Hauteur", -300, 300, 5, "%", 50], null, 1, "En dessous de 0 : en V"], eventail: ["Éventail", ["Ouverture", -120, 120, 5, "°", 45], null, 0], chute: ["Chute", ["Hauteur", -400, 400, 10, "%", 150], null, 1, "Les dernières lettres tombent ; en dessous de 0, elles s'envolent"],
    gonfle: ["Gonflé", ["Force", 0, 300, 5, "%", 60], null, 0], creuse: ["Pincé", ["Force", 0, 300, 5, "%", 60], null, 0], fuit: ["S'éloigne", ["Force", 0, 300, 5, "%", 60], null, 0], vient: ["S'approche", ["Force", 0, 300, 5, "%", 60], null, 0],
  };
  const FOLIES = [["peu", "Un peu folles", { hr: 7, hy: 8, hs: 8 }], ["tres", "Très folles", { hr: 22, hy: 26, hs: 30 }], ["deux", "Une sur deux", { hr: 10, hy: 12, ha: 1 }]];
  const fini = () => { rendu(); valide(); peint(); }, cibles = () => sels.length ? sels : [sel], petit = t => `<p class="petit">${t}</p>`;
  let prises = [], pour = "", main = false;      // les lettres choisies (leurs rangs), et de quel texte ; main : on les prend sur la page

  let mesureur = null;
  function vignette(c, mot, T) {       // le mot posé par le vrai moteur, réduit à la taille de la case
    mot = mot || "Origami"; if (!mesureur) { mesureur = document.createElement("canvas").getContext("2d"); } mesureur.font = '700 20px "Helvetica Neue",Arial,sans-serif';
    const P_ = [...mot].map((x, i) => ({ x: mesureur.measureText(mot.slice(0, i)).width / 20, w: mesureur.measureText(x).width / 20, m: mot.slice(0, i).split(" ").length - 1, ch: x })).filter(p => p.ch !== " "), W = mesureur.measureText(mot).width / 20;
    P_.forEach(p => { p.x += p.w / 2 - W / 2; }); const R = MepLettres.trace(c, [{ y: 0, l: P_ }]), B = [1e9, 1e9, -1e9, -1e9];
    R.forEach((r, i) => { const X = r.x, h = 0.5 * r.s, w = P_[i].w / 2 * r.s, d = Math.max(h, w); B[0] = Math.min(B[0], X - d); B[1] = Math.min(B[1], r.y - d); B[2] = Math.max(B[2], X + d); B[3] = Math.max(B[3], r.y + d); });
    const k = Math.min(T[0] / (B[2] - B[0]), T[1] / (B[3] - B[1]), 14), cx = (B[0] + B[2]) / 2, cy = (B[1] + B[3]) / 2;
    return `<b class="lx-v" style="font-size:${k.toFixed(2)}px">${R.map((r, i) => `<i style="transform:translate(-50%,-50%) translate(${(r.x - cx).toFixed(2)}em,${(r.y - cy).toFixed(2)}em) rotate(${r.r.toFixed(1)}deg) scale(${r.s.toFixed(2)})${r.c ? ";color:" + esc(r.c) : ""}">${esc(P_[i].ch)}</i>`).join("")}</b>`;
  }
  function lettresDe(e) {              // les lettres du texte, dans l'ordre et au rang que plus-courbe.js leur donne
    const d = e.cloneNode(true); d.querySelectorAll("mep-lv,svg,script,style,textarea,select").forEach(x => x.remove()); return [...d.textContent].filter(x => !/\s/.test(x));
  }
  function volet(c, e, un) {
    const x = c.cb || {}, F = FORMES[x.t], actif = aCourbe(c); if (pour !== sel) { pour = sel; prises = []; main = false; }
    const param = (k, q, aide) => q ? num(q[0], "c.cb." + k, { min: q[1], max: q[2], pas: q[3], u: q[4], ph: q[5], aide }) : "", L = un ? lettresDe(e) : [], l = x.l || {}; prises = prises.filter(i => i < L.length);
    return repli("courbe", "Sur une courbe", Allure.tuiles("courbe", [["non", "Droit", vignette({}, "Origami", [56, 30])]].concat(Object.keys(FORMES).map(k => [k, FORMES[k][0], vignette({ t: k, ...(k === "spirale" ? { n: 1.5 } : {}) }, k === "spirale" ? "Origami origami" : k === "cercle" ? "Origami · cirque" : k === "marches" ? "Un deux trois" : "Origami", [56, 34])])), F ? x.t : "non", " al-courbes")
        + (F ? param("k", F[1], F[4]) + param("n", F[2]) + (x.t === "cercle" ? num("Il commence", "c.cb.a", { min: -180, max: 180, pas: 5, u: "°", ph: 0, aide: "0 : le milieu du texte est en haut" }) + coche("c.cb.i", "Les lettres vers l'intérieur") : "") + (F[3] ? coche("c.cb.d", "Les lettres restent droites") : "") : "")
        + num("Écart des lettres", "c.cb.e", { min: 40, max: 400, pas: 5, u: "%", ph: 100 }) + coche("c.cb.u", "Tout le texte sur une seule ligne") + (F ? petit("Le milieu du texte reste où il était. Un texte sur plusieurs lignes suit plusieurs courbes, l'une dans l'autre.") : ""), !!F)
      + repli("folles", "Lettres un peu folles", `<div class="outils">${FOLIES.map(([k, t]) => bouton("folie", t, ` data-v="${k}"`)).join("")}</div>` + num("Penchées", "c.cb.hr", { min: 0, max: 90, u: "°", ph: 0 }) + num("Plus haut, plus bas", "c.cb.hy", { min: 0, max: 150, u: "%", ph: 0 }) + num("Plus grandes, plus petites", "c.cb.hs", { min: 0, max: 90, u: "%", ph: 0 })
        + (x.hr || x.hy || x.hs ? coche("c.cb.ha", "Une sur deux, au lieu du hasard") + `<div class="outils">${x.ha ? "" : bouton("tirage", "⚄ Autre tirage")}${bouton("sages", "Toutes sages")}</div>` : ""), !!(x.hr || x.hy || x.hs))
      + (un && L.length ? repli("lettre1", "Chaque lettre à la main", `<div class="lx-l">${L.slice(0, 240).map((t, i) => `<button data-act="lettrePrise" data-v="${i}" class="${prises.includes(i) ? "on" : ""}${l[i] ? " faite" : ""}"${l[i] && l[i].c ? ` style="color:${esc(l[i].c)}"` : ""}>${esc(t)}</button>`).join("")}</div>`
          + `<div class="outils">${bouton("lettresMain", main ? "✓ Je les prends sur la page" : "✥ Les prendre sur la page", main ? ' class="on"' : "")}${prises.length < L.length ? bouton("lettresToutes", "Toutes") : bouton("lettresAucune", "Aucune")}</div>`
          + (main ? petit("Sur la page : un clic choisit une lettre, glisser la déplace, ⌥ glisser la tourne, ⇧ clic en ajoute une.") : "")
          + (prises.length ? num("Tourner", `c.cb.l.${prises[0]}.r`, { min: -180, max: 180, u: "°", ph: 0 }) + num("Décaler →", `c.cb.l.${prises[0]}.x`, { min: -200, max: 200, u: "%", ph: 0, aide: "En % de la taille des lettres" }) + num("Décaler ↓", `c.cb.l.${prises[0]}.y`, { min: -200, max: 200, u: "%", ph: 0 }) + num("Taille", `c.cb.l.${prises[0]}.s`, { min: 20, max: 400, pas: 5, u: "%", ph: 100 }) + couleur("Couleur", `c.cb.l.${prises[0]}.c`)
              + `<div class="outils">${bouton("lettresRemet", prises.length > 1 ? "Remettre ces lettres" : "Remettre cette lettre")}</div>` : main ? "" : petit("Un clic sur une lettre, puis ses réglages ; ⇧ clic pour en prendre plusieurs.")), Object.keys(l).length > 0 || main) : "")
      + (actif && c.lett && +c.lett.n > 1 ? petit("La lettrine et la première ligne ne se voient pas tant que les lettres sont posées une à une.") : "");
  }
  /* Un réglage d'une lettre vaut pour toutes celles qui sont choisies ; un objet vide ne reste pas dans les réglages. */
  function suit(s, chemin, v) {
    const m = /^c\.cb\.l\.(\d+)\.(\w)$/.exec(chemin), c = (P.el[s] || {}).c; if (!c || !c.cb) return;
    if (m && s === sel) prises.forEach(i => { if (i === +m[1]) return; const o = c.cb.l[i] = c.cb.l[i] || {}; if (v === undefined) delete o[m[2]]; else o[m[2]] = v; });
    propre_(c);
  }
  function propre_(c) { const x = c.cb; if (!x) return; if (x.l) { Object.keys(x.l).forEach(i => { if (!Object.keys(x.l[i]).length) delete x.l[i]; }); if (!Object.keys(x.l).length) delete x.l; } if (!x.hr && !x.hy && !x.hs) { delete x.ha; delete x.g; } if (!Object.keys(x).length) delete c.cb; }
  const conf = s => { const it = itemDe(s, true), c = it.c = it.c || {}; return c.cb = c.cb || {}; }, chaque = f => { cibles().forEach(s => { f(conf(s)); propre_(P.el[s].c); }); fini(); };
  const montre = () => { if (!doc) return; const e = sel && trouve(sel); doc.querySelectorAll("mep-ll.choisie").forEach(n => n.classList.remove("choisie")); if (e && pour === sel) prises.forEach(i => { const n = e.querySelector(`mep-ll[data-i="${i}"]`); if (n) n.classList.add("choisie"); }); };
  function prepare() {                 // pour prendre les lettres d'un texte encore droit, la page les découpe déjà
    if (!doc) return; doc.__mepLxApres = montre; const veut = main && pour === sel ? JSON.stringify([sel]) : ""; if ((doc.__mepLxCle || "") !== veut) { doc.__mepLxCle = veut; if (veut) doc.__mepLxPlus = { [sel]: {} }; else delete doc.__mepLxPlus; rendu(); } montre();
  }
  function prend(i, plus) { if (plus) { const k = prises.indexOf(i); if (k < 0) prises.push(i); else prises.splice(k, 1); } else prises = prises.length === 1 && prises[0] === i && !main ? [] : [i]; }
  function presse(ev) {                // sur la page : vrai si c'est une lettre qu'on prend
    if (!main || pour !== sel || enTexte || ev.button || ev.detail > 1) return false; const n = ev.target.closest && ev.target.closest("mep-ll[data-i]"), e = trouve(sel); if (!n || !e || !e.contains(n)) return false;
    ev.preventDefault(); const i = +n.dataset.i; if (ev.shiftKey) prend(i, true); else if (!prises.includes(i)) prises = [i]; if (verrou(sel) || !prises.length) { peint(); montre(); return true; }
    const c = (P.el[sel] || {}).c || {}, av = JSON.parse(JSON.stringify((c.cb || {}).l || {})), fs = parseFloat(win.getComputedStyle(n).fontSize) || 16, g = geo() || {}, a = -(g.rot || 0) * Math.PI / 180, sc = g.sc || 1, x0 = ev.clientX, y0 = ev.clientY, tourne = ev.altKey, s = sel; let bouge = false;
    const va = m => {
      const X = m.clientX - x0, Y = m.clientY - y0; if (!bouge && Math.hypot(X, Y) < 3) return; bouge = true; m.preventDefault(); const dx = (X * Math.cos(a) - Y * Math.sin(a)) / sc / fs * 100, dy = (X * Math.sin(a) + Y * Math.cos(a)) / sc / fs * 100, o = conf(s); o.l = o.l || {};
      prises.forEach(i => { const b = av[i] || {}, q = o.l[i] = o.l[i] || {}; if (tourne) { q.r = Math.round(((b.r || 0) + X / 2 + 540) % 360 - 180); if (!q.r) delete q.r; } else { q.x = Math.round((b.x || 0) + dx); q.y = Math.round((b.y || 0) + dy); if (!q.x) delete q.x; if (!q.y) delete q.y; } }); rendu();
    }, lache = () => { doc.removeEventListener("mousemove", va, true); doc.removeEventListener("mouseup", lache, true); window.removeEventListener("mouseup", lache, true); if (bouge) { propre_(P.el[s].c); rendu(); valide(); } peint(); montre(); };
    doc.addEventListener("mousemove", va, true); doc.addEventListener("mouseup", lache, true); window.addEventListener("mouseup", lache, true); peint(); montre(); return true;
  }
  const FAITS = {
    courbe: ev => { const v = ev.currentTarget.dataset.v; chaque(x => { if (x.t === v) return; if (x.t === "cercle") delete x.u; ["t", "k", "n", "a", "i", "d"].forEach(k => delete x[k]); if (v !== "non") x.t = v; if (v === "cercle") x.u = true; else if (v === "non") delete x.u; }); },
    folie: ev => { const F = FOLIES.find(f => f[0] === ev.currentTarget.dataset.v)[2]; chaque(x => { ["hr", "hy", "hs", "ha"].forEach(k => delete x[k]); Object.assign(x, F); }); },
    tirage: () => chaque(x => { x.g = ((+x.g || 0) + 1) % 1000; }), sages: () => chaque(x => { ["hr", "hy", "hs", "ha", "g"].forEach(k => delete x[k]); }),
    lettrePrise: ev => { prend(+ev.currentTarget.dataset.v, ev.shiftKey || ev.metaKey || ev.ctrlKey); peint(); montre(); },
    lettresToutes: () => { prises = lettresDe(trouve(sel)).map((x, i) => i); peint(); montre(); }, lettresAucune: () => { prises = []; peint(); montre(); },
    lettresMain: () => { main = !main; peint(); }, lettresRemet: () => { const x = conf(sel); prises.forEach(i => { if (x.l) delete x.l[i]; }); propre_(P.el[sel].c); fini(); montre(); },
  };
  return { volet, suit, presse, branche: prepare, FAITS, FORMES, FOLIES, lettresDe, get main() { return main; }, lache: () => { main = false; prises = []; } };
})();
