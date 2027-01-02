/* Origami Atelier : dans le volet de droite, les coins travaillés (rubrique « Bordure », Coins) et les bords fondus. Ce qu'ils deviennent sur la page :
   plus-bords.js. */
"use strict";
const Bords = (() => {
  const cibles = () => (sels.length ? sels : [sel]).filter(Boolean), fini = () => { rendu(); valide(); peint(); }, petit = t => `<p class="petit">${t}</p>`, pareil = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const QUATRE = [["1", "↖", "En haut à gauche"], ["2", "↗", "En haut à droite"], ["3", "↘", "En bas à droite"], ["4", "↙", "En bas à gauche"]], COTES4 = [["h", "Haut"], ["d", "Droite"], ["b", "Bas"], ["g", "Gauche"]];

  /* ---------- les coins travaillés ---------- */
  /* Des coins choisis sur ordinateur valent aussi pour la tablette et le téléphone, tant que ceux-ci disent la même chose. Choisis là, ils n'y valent que là. */
  const avec = (s, f) => { const it = itemDe(s, true), ici = appareil; geoDe(s, true); const av = JSON.stringify((it[ici] || {}).cn || null), fo = (it[ici] || {}).forme || ""; placesDe(it).filter(q => q === ici || (ici === "d" && JSON.stringify((it[q] || {}).cn || null) === av && ((it[q] || {}).forme || "") === fo)).forEach(q => f(it[q] = it[q] || {})); };
  const chaque = f => { cibles().forEach(s => avec(s, g => { f(g); propre(g); })); fini(); };
  function propre(g) { const n = g.cn; if (!n) return; if (n.ti && !Object.values(n.ti).some(Boolean)) delete n.ti; if (n.m && !n.m.t) delete n.m; if (!n.t && !n.ti && !n.m) { delete g.cn; if (g.forme === "coins") delete g.forme; } }
  function suit(s, chemin, v, avant) { // une case « g.cn… » vient de changer sur cet appareil (ecrire, panneau.js) : les autres suivent, s'ils disaient pareil
    const it = P.el[s], p = chemin.split(".").slice(1); if (!it) return; const qs = appareil === "d" ? placesDe(it).filter(q => q !== "d" && (it[q] || {}).forme === "coins") : [];
    qs.forEach(q => { let o = it[q]; for (let i = 0; i < p.length - 1; i++) { if (!o[p[i]]) { if (avant !== undefined) return; o[p[i]] = {}; } o = o[p[i]]; } const k = p[p.length - 1]; if (!pareil(o[k], avant)) return; if (v === undefined) delete o[k]; else o[k] = v; });
    [appareil].concat(qs).forEach(q => { if (it[q]) propre(it[q]); });
  }
  const bloc = cn => `<b><i style="width:44px;height:30px;background:linear-gradient(135deg,#c9beff,#6f58e8);clip-path:${coupeCoins(cn)}"></i></b>`;
  function coins(g) {
    const ici = g.forme === "coins" ? g.cn || {} : {}, autre = g.forme && g.forme !== "coins" && g.forme !== "sans", q = ici.q || "1234", m = ici.m || {}, ti = ici.ti || {}, K = COINS[ici.t], actif = g.forme === "coins";
    return repli("coins-faits", "Coins travaillés", Allure.tuiles("coinsFaits", [["non", "Simples", `<b><i style="width:44px;height:30px;background:linear-gradient(135deg,#c9beff,#6f58e8)"></i></b>`]].concat(Object.keys(COINS).filter(k => k !== "rond").map(k => [k, COINS[k][0], bloc({ t: k, r: k === "doux" ? 13 : 10 })])), actif ? ici.t || "" : "non")
      + (autre ? petit("Cet objet a déjà une forme (rubrique « Découpe ») : des coins travaillés prendraient sa place.") : "")
      + (actif && (K || Object.keys(ti).length) ? num("Taille", "g.cn.r", { min: 0, max: 200, u: "px", ph: 24 }) + num("Hauteur", "g.cn.rh", { min: 0, max: 200, u: "px", ph: ici.r == null ? 24 : ici.r, aide: "Vide : la même que la taille. Différente : le coin s'allonge" })
        + (K && K[2] ? num(ici.t === "escalier" ? "Marches" : ici.t === "feston" ? "Festons" : "Dents", "g.cn.n", { min: 1, max: 12, ph: K[2] }) : "") : "")
      + (actif && K ? rang("Lesquels", `<div class="segs">${QUATRE.map(([k, t, n]) => `<button data-act="coinQuel" data-v="${k}" class="${q.includes(k) ? "on" : ""}" title="${n}" aria-pressed="${q.includes(k)}">${t}</button>`).join("")}</div>`) : ""), actif && !!K)
      + repli("coins-chacun", "À chaque coin le sien", QUATRE.map(([k, t, n]) => rang(t + " " + n.replace("En ", "").replace(" à ", ", "), `<select data-coin="${k}"><option value="">${K && q.includes(k) ? "Comme les autres" : "Simple"}</option>${Object.keys(COINS).map(x => `<option value="${x}"${ti[k - 1] === x ? " selected" : ""}>${COINS[x][0]}</option>`).join("")}${K && q.includes(k) ? `<option value="non"${ti[k - 1] === "non" ? " selected" : ""}>Simple</option>` : ""}</select>`)).join(""), !!ici.ti)
      + repli("coins-milieu", "Entaille au milieu des côtés", rang("Entaille", `<select data-milieu><option value="">Aucune</option>${Object.keys(ENTAILLES).map(x => `<option value="${x}"${m.t === x ? " selected" : ""}>${ENTAILLES[x][0]}</option>`).join("")}</select>`)
        + (m.t ? num("Taille", "g.cn.m.r", { min: 1, max: 120, u: "px", ph: 12 }) + num("Où, sur le côté", "g.cn.m.p", { min: 5, max: 95, u: "%", ph: 50 }) + rang("Côtés", `<div class="segs">${COTES4.map(([k, t]) => `<button data-act="coinMilieu" data-v="${k}" class="${(m.q || "dg").includes(k) ? "on" : ""}">${t}</button>`).join("")}</div>`) : petit("Comme un billet d'entrée : un demi-rond à gauche et à droite.")), !!m.t)
      + (actif ? petit("La bordure et le fond suivent ces coins. L'ombre, elle, est coupée avec eux, sauf celle d'une image ajoutée.") : "");
  }
  const estCn = g => { if (g.forme !== "coins") { g.forme = "coins"; g.cn = {}; } return g.cn = g.cn || {}; };
  const FAITS = {
    coinsFaits: ev => { const k = ev.currentTarget.dataset.v; chaque(g => { if (k === "non") { if (g.forme === "coins") { delete g.forme; delete g.cn; } return; } const n = estCn(g); if (n.t !== k) delete n.n; n.t = k; delete n.ti; }); },
    coinQuel: ev => { const k = ev.currentTarget.dataset.v; chaque(g => { const n = estCn(g), q = n.q || "1234", r = q.includes(k) ? q.replace(k, "") : [...q + k].sort().join(""); if (r === "1234") delete n.q; else if (r) n.q = r; }); },
    coinMilieu: ev => { const k = ev.currentTarget.dataset.v; chaque(g => { const m = estCn(g).m; if (!m) return; const q = m.q || "dg", r = q.includes(k) ? q.replace(k, "") : [...q + k].sort().join(""); if (r === "dg") delete m.q; else if (r) m.q = r; }); },
    fonduFait: ev => { const F = FONDUS[ev.currentTarget.dataset.v]; cibles().forEach(s => pose(s, c => { if (F[1]) c.fd = Object.assign({}, F[1]); else if (svRegle(s) && ((P.el[s] || {}).c || {}).fd) c.fd = aZero(P.el[s].c.fd); else delete c.fd; })); fini(); },
  };

  /* ---------- les bords fondus ---------- */
  const FONDUS = { non: ["Nets"], bas: ["En bas", { b: 45 }], haut: ["En haut", { h: 45 }], cotes: ["Les côtés", { g: 30, d: 30 }], hb: ["Haut et bas", { h: 30, b: 30 }], tour: ["Tout autour", { h: 20, d: 20, b: 20, g: 20 }], ovale: ["En ovale", { t: "ov", o: 50 }], gauche: ["À gauche", { g: 50 }], droite: ["À droite", { d: 50 }], biais: ["En biais", { t: "dir", a: 135, a1: 30, a2: 90 }], pale: ["S'estompe", { t: "dir", a: 180, a1: 0, a2: 100, r: 25 }], net: ["Ovale net", { t: "ov", o: 12 }] };
  const aZero = f => Object.assign({}, f.t ? { t: f.t } : {}, f.t === "ov" ? { o: 0 } : f.t === "dir" ? { a1: 100, a2: 101 } : Object.fromEntries(["h", "d", "b", "g"].filter(k => f[k]).map(k => [k, 0])));      // au survol : les bords redeviennent nets
  function pose(s, f) { const c = itemDe(s, true).c, q = svRegle(s) ? svCle(s) : "", z = q ? c[q] = c[q] || {} : c; f(z); if (z.fd && !plein(z.fd)) delete z.fd; if (q && !plein(z)) delete c[q]; if (q === "svx") lieSvx(s); }
  const vu = s => { const c = (P.el[s || sel] || {}).c || {}, q = svRegle(s || sel) ? c[svCle(s || sel)] || {} : {}; return Object.assign({}, c.fd, q.fd); };
  const image = f => { const M = masquesFondu(f).join(","), V = varsFondu(f).replace(/!important/g, ""); return `<b><i style="width:46px;height:32px;background:linear-gradient(135deg,#c9beff,#6f58e8);${V}-webkit-mask-image:${M};mask-image:${M};-webkit-mask-composite:source-in;mask-composite:intersect"></i></b>`; };
  function fondus() {
    const f = vu(), choisi = aFondu(f) ? Object.keys(FONDUS).find(k => FONDUS[k][1] && pareil(tri(FONDUS[k][1]), tri(f))) || "" : "non", u = f.u === "px" ? "px" : "%", max = u === "px" ? 400 : 100, k = "c.fd.";
    return Allure.tuiles("fonduFait", Object.keys(FONDUS).map(x => [x, FONDUS[x][0], FONDUS[x][1] ? image(FONDUS[x][1]) : `<b><i style="width:46px;height:32px;background:linear-gradient(135deg,#c9beff,#6f58e8)"></i></b>`]), choisi)
      + choix("Comment", k + "t", [["", "Côté par côté"], ["ov", "En ovale"], ["dir", "Dans une direction"]])
      + (f.t === "ov" ? num("Part fondue", k + "o", { min: 0, max: 100, u: "%", ph: 40 }) + num("Milieu ↔", k + "x", { min: 0, max: 100, u: "%", ph: 50 }) + num("Milieu ↕", k + "y", { min: 0, max: 100, u: "%", ph: 50 })
        : f.t === "dir" ? num("Direction", k + "a", { min: 0, max: 360, pas: 5, u: "°", ph: 90, aide: "Vers où il s'efface : 90, vers la droite ; 180, vers le bas" }) + num("Commence à", k + "a1", { min: 0, max: 100, u: "%", ph: 0 }) + num("Finit à", k + "a2", { min: 0, max: 100, u: "%", ph: 100 })
          : COTES4.map(([c, t]) => num(t, k + c, { min: 0, max, u, ph: 0 })).join("") + segs("Compté en", k + "u", [["", "%", "En part de l'objet"], ["px", "px", "En pixels : la même largeur, quelle que soit la taille de l'objet"]]))
      + (aFondu(f) || f.t ? choix("Allure", k + "al", [["", "Douce"], ["droit", "Régulière"], ["lent", "Longue"], ["vif", "Courte"]]) + num("Reste visible au bord", k + "r", { min: 0, max: 100, u: "%", ph: 0, aide: "0 : le bord disparaît tout à fait" }) : "")
      + petit(enSurvol ? "Au survol, le fondu s'ouvre ou se ferme peu à peu, à la durée du passage." : "Le bord s'efface dans ce qui est derrière. « Nets », en mode Survol : l'objet se découvre quand la souris arrive.");
  }
  const tri = o => Object.keys(o).filter(k => o[k] !== 0 && o[k] !== "" && o[k] != null).sort().map(k => [k, o[k]]);
  function branche() {
    panneau.querySelectorAll("[data-coin]").forEach(x => { x.onchange = () => { const i = +x.dataset.coin - 1; chaque(g => { const n = estCn(g); n.ti = n.ti || {}; if (x.value) n.ti[i] = x.value; else delete n.ti[i]; }); }; });
    panneau.querySelectorAll("[data-milieu]").forEach(x => { x.onchange = () => chaque(g => { const n = estCn(g); if (x.value) n.m = Object.assign({ r: 12 }, n.m, { t: x.value }); else delete n.m; }); });
  }
  return { coins, fondus, suit, branche, FAITS, FONDUS };
})();
