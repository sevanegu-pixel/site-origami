/* Origami Atelier : dans le volet de droite, ce qui habille le tour d'un objet : les ombres et les bordures toutes faites, les ombres en plus, d'où vient la
   lumière, la bordure côté par côté ou en dégradé, le second contour, le cadre décoré, le reflet. Ce que ces réglages deviennent sur la page : plus-allure.js. */
"use strict";
const Allure = (() => {
  const cibles = () => (sels.length ? sels : [sel]).filter(Boolean), n1 = v => +(+v || 0).toFixed(1), fini = () => { rendu(); valide(); peint(); };
  const ETATS_C = ["sv", "svx", "ici", "dfl"];      // les autres états de l'objet : ils ne notent que ce qui diffère de tous les jours

  /* ---------- lire et écrire, de tous les jours ou au survol ---------- */
  function vue(s) {                    // c : l'allure telle qu'elle se voit (au survol, celle de tous les jours complétée par celle du survol) ; n : celle de tous les jours, quand c'est le survol qu'on règle
    s = s || sel; const c = (P.el[s] || {}).c || {}, q = svRegle(s) ? c[svCle(s)] || {} : null; if (!q) return { c, n: null };
    const m = Object.assign({}, c); ["bd", "filet", "refl", "orne", "omb"].forEach(k => { if (q[k]) m[k] = Object.assign({}, c[k], q[k]); });
    m.ombs = fusionOmbres(c.ombs, q.ombs); return { c: m, n: c };
  }
  function pose(s, f) {                // f(z, n) : z, l'allure à régler ; n, celle de tous les jours quand z est celle du survol
    const c = itemDe(s, true).c, q = svRegle(s) ? svCle(s) : "", z = q ? c[q] = c[q] || {} : c; f(z, q ? c : null);
    ["bd", "filet", "refl", "orne", "omb", "ombs"].forEach(k => { if (k in z && !plein(z[k])) delete z[k]; });
    if (q && !plein(z)) delete c[q];
    if (q === "svx") lieSvx(s);
  }
  const duGabarit = (s, k) => (origineDe(s) || {})[k];      // ce que le gabarit dessine là (origine.js)
  const clarte = h => [0.3, 0.59, 0.11].reduce((t, x, i) => t + x * parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16), 0);
  function derriere(s) {               // la couleur derrière l'objet ; "" quand c'est une image, un dégradé, une couleur en partie transparente
    for (let p = (trouve(s) || {}).parentElement; p; p = p.parentElement) {
      const cs = win.getComputedStyle(p); if (cs.backgroundImage !== "none") return "";
      const h = enHex(cs.backgroundColor) || ""; if (/^#[0-9a-f]{6}(ff)?$/i.test(h)) return h.slice(0, 7);
      if (/^#[0-9a-f]{8}$/i.test(h) && !/00$/.test(h)) return "";
    }
    return "#ffffff";
  }
  const surNoir = s => { const h = derriere(s); return !!h && clarte(h) < 24; };      // une ombre noire ne s'y verrait pas
  const tuiles = (act, l, choisie, plus) => `<div class="al-choix${plus || ""}">${l.map(([k, nom, dessin, titre, non]) => `<button data-act="${act}" data-v="${k}"${k === choisie && k !== "non" ? ' class="on"' : ""}${non ? " disabled" : ""} title="${esc(titre || nom)}">${dessin}<span>${esc(nom)}</span></button>`).join("")}</div>`;

  /* ---------- les ombres ---------- */
  /* Toutes faites : [nom, [[x, y, flou, étendue, couleur, à l'intérieur]], garde] : de la plus haute à la plus basse. Sur un fond presque noir, une ombre noire
     prend la lavande (sauf « garde »). */
  const OMBRES = {
    non: ["Aucune", []],
    douce: ["Douce", [[0, 2, 6, 0, "#0000002e"], [0, 8, 24, -4, "#00000059"]]],
    portee: ["Portée", [[0, 14, 28, -6, "#0000008c"]]],
    flottante: ["Flottante", [[0, 6, 14, -6, "#00000066"], [0, 30, 50, -18, "#000000b3"]]],
    couches: ["En couches", [1, 2, 4, 8, 16].map(v => [0, v, 2 * v, 0, "#00000033"])],
    sol: ["Au sol", [[0, 22, 16, -16, "#000000cc"]]],
    cote: ["De côté", [[18, 18, 30, -8, "#00000080"]]],
    franche: ["Franche", [[8, 8, 0, 0, "#9781ff"]]],
    double: ["Double", [[6, 6, 0, 0, "#9781ff"], [12, 12, 0, 0, "#ed11ff"]]],
    escalier: ["Escalier", [[5, 5, 0, 0, "#9781ff"], [10, 10, 0, 0, "#9781ffb3"], [15, 15, 0, 0, "#9781ff73"], [20, 20, 0, 0, "#9781ff40"]]],
    coins: ["Deux coins", [[-8, -8, 0, 0, "#9781ff"], [8, 8, 0, 0, "#ed11ff"]]],
    feuilles: ["Feuilles", [[6, 6, 0, -1, "#f4f1ff"], [6, 6, 0, 0, "#281467"], [12, 12, 0, -1, "#f4f1ff"], [12, 12, 0, 0, "#281467"]]],
    anneau: ["Anneau", [[0, 0, 0, 5, "#9781ff"]]],
    anneaux: ["3 anneaux", [[0, 0, 0, 5, "#9781ff"], [0, 0, 0, 10, "#ed11ff"], [0, 0, 0, 15, "#281467"]]],
    arc: ["Arc-en-ciel", ["#ff5d5d", "#ffb14a", "#ffe14d", "#5be7a0", "#7cc7ff", "#9781ff"].map((v, i) => [0, 0, 0, 3 * i + 3, v])],
    lueur: ["Lueur", [[0, 0, 30, 2, "#9781ffcc"]]],
    neon: ["Néon", [[0, 0, 5, 1, "#ffffff"], [0, 0, 16, 4, "#ed11ff"], [0, 0, 46, 8, "#ed11ff99"]]],
    verre: ["Verre", [[0, 1, 0, 0, "#ffffff80", 1], [0, 0, 24, 0, "#ffffff26", 1], [0, 14, 30, -10, "#00000099"]]],
    creusee: ["Creusée", [[0, 5, 12, 0, "#000000a6", 1], [0, -1, 0, 0, "#ffffff40", 1]]],
    bords: ["Vignette", [[0, 0, 60, 0, "#000000b3", 1]]],
    relief: ["Relief", [[-8, -8, 18, 0, "#ffffff26"], [8, 8, 18, 0, "#00000099"]], 1],
    bouton: ["Bouton", [[0, 6, 0, 0, "#281467"], [0, 12, 16, 0, "#00000080"]]],
  };
  const CLES = ["x", "y", "f", "e", "int", "cache"], OMBRE_C = "#00000080", lg = x => Math.hypot(x.x || 0, x.y || 0);
  const enOmbres = (k, noir) => accentsTheme({ l: OMBRES[k][1].map(([x, y, f, e, c, int]) => Object.assign({ x, y, f, e, c: noir && !int && !OMBRES[k][2] && /^#000000../.test(c) ? "#9781ff" + Math.round(parseInt(c.slice(7), 16) * 0.75).toString(16).padStart(2, "0") : c }, int ? { int: true } : {})) }).l;
  const enBoite = (L, k) => L.filter(ombreVue).map(x => `${x.int ? "inset " : ""}${[x.x, x.y, x.f, x.e].map(v => n1((v || 0) * k) + "px").join(" ")} ${x.c || OMBRE_C}`).join(",") || "none";      // pour une vignette, plus petit
  const signe = L => JSON.stringify(L.filter(ombreVue).map(x => CLES.slice(0, 5).map(k => +x[k] || 0).concat((x.c || OMBRE_C).toLowerCase())));
  function ecritOmbres(s, L) {         // la liste entière des ombres voulues, telles qu'elles se voient ; au survol, seul ce qui change est noté
    pose(s, (z, n) => {
      const gab = duGabarit(s, "omb"), forme = ((n || z).omb || {}).forme, rien = gab ? { x: 0, y: 0, f: 0, e: 0 } : {};      // l'ombre du gabarit ne s'en va que si l'on écrit qu'il n'y en a pas
      if (!n) { z.omb = Object.assign(L.length ? Object.assign({}, L[0]) : rien, forme && L.length ? { forme } : {}); z.ombs = L.slice(1).map(x => Object.assign({}, x)); return; }
      const A = listeOmbres(n), R = Array.from({ length: Math.max(A.length, L.length) }, (_, i) => {
        const a = A[i] || {}, x = L[i], d = {};
        if (!x) return !ombreVue(a) ? i ? {} : Object.assign({}, rien) : i ? { cache: 1 } : { x: 0, y: 0, f: 0, e: 0 };
        CLES.forEach(k => { const v = k === "int" ? (x[k] ? true : 0) : +x[k] || 0; if (v != (a[k] === true ? true : +a[k] || 0)) d[k] = v; });
        if ((x.c || OMBRE_C) !== (a.c || (aOmbre(a) ? OMBRE_C : ""))) d.c = x.c || OMBRE_C;
        return d;
      });
      z.omb = R[0]; if (forme && L.length) z.omb.forme = forme; z.ombs = R.slice(1);
    });
  }
  function remanie(s, f) {             // changer l'ordre des ombres, en retirer une : les réglages de survol de chacune suivent
    const c = itemDe(s, true).c, N = listeOmbres(c).length;
    [c].concat(ETATS_C.map(q => c[q])).forEach(z => {
      if (!z || !(z === c || z.omb || z.ombs)) return;
      const l = [Object.assign({}, z.omb)].concat(rangsOmbres(z.ombs)), forme = l[0].forme; delete l[0].forme;
      for (let i = 0; i < N; i++) l[i] = l[i] || {};
      f(l); z.omb = Object.assign(l[0] || {}, forme && l.length ? { forme } : {}); z.ombs = l.slice(1);
      ["omb", "ombs"].forEach(k => { if (!plein(z[k])) delete z[k]; });
    });
    ETATS_C.forEach(q => { if (c[q] && !plein(c[q])) delete c[q]; });
  }
  const retouche = f => { cibles().forEach(s => { const L = listeOmbres(vue(s).c).map(x => Object.assign({}, x)); if (f(L, s) !== false) ecritOmbres(s, L); }); fini(); };      // change les ombres telles qu'on les voit
  /* La lumière : huit places autour de l'objet. L'ombre la plus sombre part à l'opposé, les autres tournent avec elle. */
  const CIEL = [["↘", -1, -1, "d'en haut à gauche"], ["↓", 0, -1, "d'en haut"], ["↙", 1, -1, "d'en haut à droite"], ["→", -1, 0, "de gauche"], null, ["←", 1, 0, "de droite"], ["↗", -1, 1, "d'en bas à gauche"], ["↑", 0, 1, "d'en bas"], ["↖", 1, 1, "d'en bas à droite"]];
  const principale = L => L.filter(x => ombreVue(x) && lg(x) > 0.5).sort((a, b) => clarte(teinteNue(a.c || "#000000").c) - clarte(teinteNue(b.c || "#000000").c) || lg(b) - lg(a))[0];
  const tourne = (v, a) => ((v - a) % 360 + 540) % 360 - 180, angle = (x, y) => Math.atan2(y, x) * 180 / Math.PI;
  function lumiere(L) {
    const p = principale(L), a = p && angle(p.x || 0, p.y || 0), vus = L.filter(ombreVue).length;
    return `<div class="al-lum"><div class="al-ciel">${CIEL.map((d, i) => d ? `<button data-act="ombreLumiere" data-v="${i}"${p && Math.abs(tourne(angle(-d[1], -d[2]), a)) < 23 ? ' class="on"' : ""} title="La lumière vient ${d[3]} : ${vus > 1 ? "les ombres tombent" : "l'ombre tombe"} de l'autre côté">${d[0]}</button>` : `<i style="box-shadow:${esc(enBoite(L, 0.3))}"></i>`).join("")}</div>
      <div class="al-plus"><em>D'où vient la lumière</em><span>Taille</span><button data-act="ombreTaille" data-v="0.8" title="Plus petite, plus près de l'objet">−</button><button data-act="ombreTaille" data-v="1.25" title="Plus grande, plus loin de l'objet">＋</button><span>Force</span><button data-act="ombreForce" data-v="0.8" title="Plus pâle">−</button><button data-act="ombreForce" data-v="1.25" title="Plus marquée">＋</button></div></div>`;
  }
  const petite = (i, k, t, titre, min) => `<label title="${titre}">${t}<input type="number" data-k="c.ombs.${i}.${k}" data-n="1" placeholder="0"${min != null ? ` min="${min}"` : ""}></label>`;
  const teteOmbre = (x, i, N, sv) => `<div class="tex-tete"><i class="tex-vue al-o" style="box-shadow:${esc(enBoite([Object.assign({}, x, { cache: 0 })], 0.3))}"></i><b>Ombre ${i + 1}</b><span class="tex-actes">${bouton("ombreCache", x.cache ? "◌" : "◉", ` data-v="${i}" title="${x.cache ? "Montrer" : "Cacher"}${sv ? " au survol" : ""}"`)}${sv ? "" : (i ? bouton("ombreMonte", "↑", ` data-v="${i}" title="Passer au-dessus"`) : "") + (i < N - 1 ? bouton("ombreMonte", "↓", ` data-v="${i + 1}" title="Passer au-dessous"`) : "") + bouton("ombreRetire", "✕", ` data-v="${i}" title="Retirer"`)}</span></div>`;
  function ombres() {                  // → { haut, bas } : avant et après les cases de la première ombre (panneau.js)
    const { c, n } = vue(), L = listeOmbres(c), h = derriere(sel), noir = !!h && clarte(h) < 24, N = L.length, vu = signe(L), objet = h && clarte(h) > 150 ? "#cfc6f5" : "#efeaff";
    const choisie = L.some(ombreVue) ? Object.keys(OMBRES).find(k => k !== "non" && signe(enOmbres(k, noir)) === vu) : "";
    return {
      haut: repli("ombres-faites", "Ombres toutes faites", tuiles("ombreFaite", Object.keys(OMBRES).map(k => [k, OMBRES[k][0], `<b style="background:${h || "#8f86b5"}"><i style="background:${objet};box-shadow:${esc(enBoite(enOmbres(k, noir), 0.4))}"></i></b>`]), choisie, " al-sombres"), true)
        + (L.some(ombreVue) ? lumiere(L) : "") + (N > 1 ? teteOmbre(L[0], 0, N, !!n) : ""),
      bas: L.slice(1).map((x, i) => `<div class="texture${x.cache ? " cachee" : ""}">${teteOmbre(x, i + 1, N, !!n)}<div class="al-nb">${petite(i, "x", "→", "Décalage vers la droite")}${petite(i, "y", "↓", "Décalage vers le bas")}${petite(i, "f", "Flou", "Flou", 0)}${petite(i, "e", "Étend.", "Étendue : plus large ou plus étroite que l'objet")}</div>${couleur("Couleur", `c.ombs.${i}.c`)}${coche(`c.ombs.${i}.int`, "À l'intérieur")}</div>`).join("")
        + `<div class="outils">${bouton("ombreAjoute", "＋ Une autre ombre", ` class="long" title="${n ? "Une ombre qui ne paraît qu'au survol" : "Jusqu'à en faire des anneaux, des marches, des lueurs"}"`)}</div>`,
    };
  }

  /* ---------- les bordures ---------- */
  const ARC = ["#ff5d5d", "#ffb14a", "#ffe14d", "#5be7a0", "#7cc7ff", "#9781ff", "#ed11ff", "#ff5d5d"].map((c, i) => [c, Math.round(i * 100 / 7)]);
  const BORDS = {                      // [nom, c.bd, c.filet] ; sans couleur : celle que la bordure a déjà
    non: ["Aucune"],
    fine: ["Fine", { e: 1 }], moyenne: ["Moyenne", { e: 3 }], epaisse: ["Épaisse", { e: 10 }],
    tirets: ["Tirets", { e: 3, s: "dashed" }], points: ["Points", { e: 5, s: "dotted" }], double: ["Double", { e: 6, s: "double" }], encadree: ["Encadrée", { e: 2 }, { e: 2, d: 5 }],
    deux: ["Bicolore", { e: 4, c: "#9781ff" }, { e: 4, d: 0, c: "#ed11ff" }], cible: ["Cible", { e: 6, c: "#9781ff" }, { e: 2, d: 7, c: "#9781ff" }],
    degrade: ["Dégradé", { e: 5, deg: { c1: "#9781ff", c2: "#ed11ff", a: 90 } }], arc: ["Arc-en-ciel", { e: 5, deg: { t: "con", c1: ARC[0][0], c2: ARC[7][0], s: ARC } }],
    rayon: ["Rayon", { e: 3, deg: { t: "con", c1: "#9781ff00", c2: "#9781ff00", s: [["#9781ff00", 0], ["#9781ff00", 45], ["#9781ff", 85], ["#ed11ff", 97], ["#9781ff00", 100]] }, tour: 4 }],
    souligne: ["Souligné", { e: 4, h: false, d: false, g: false }], hautbas: ["Haut et bas", { e: 3, d: false, g: false }], gauche: ["À gauche", { e: 6, h: false, d: false, b: false }], equerre: ["Équerre", { e: 5, d: false, b: false }],
    biseau: ["Biseau", { e: 8, c: "#00000066", ch: "#ffffff80", cg: "#ffffff4d", cb: "#00000080", cd: "#0000004d" }], creux: ["Creux", { e: 8, c: "#00000066", ch: "#00000080", cg: "#0000004d", cb: "#ffffff80", cd: "#ffffff4d" }],
    quatre: ["Quatre tons", { e: 6, c: "#9781ff", ch: "#9781ff", cd: "#ed11ff", cb: "#281467", cg: "#ffd84a" }],
  };
  const empreinte = (b, f) => { b = b || {}; return JSON.stringify([cotesBd(b).map(x => [x[1].e, x[1].e ? x[1].s : 0]), bdDeg(b) ? degrade(b.deg) : 0, bdDeg(b) && +b.tour || 0, ["ch", "cd", "cb", "cg"].map(k => b[k] || ""), f && f.e > 0 ? [+f.e, f.s || "solid", f.d == null ? 4 : +f.d] : 0]); };
  function apercuBord(b, f) {
    b = b || {}; const w = v => v ? Math.max(1, Math.round(v * 0.6)) : 0, col = v => !v || v === "currentColor" ? "#cfc6ff" : v;
    return cotesBd(b).map(([n, x]) => `border-${n}:${x.e ? `${x.s === "double" ? Math.max(3, w(x.e)) : w(x.e)}px ${x.s} ${col(x.c)}` : "0 none"}`).join(";") + (bdDeg(b) ? `;border-image:${degUneImage(b.deg)} 1` : "") + (f ? `;outline:${w(f.e)}px ${f.s || "solid"} ${col(f.c)};outline-offset:${Math.round((f.d == null ? 4 : f.d) * 0.6)}px` : "");
  }
  const coinsGabarit = s => { const it = itemDe(s, true); if (!estAjout(s) && it.rx === undefined) { const e = trouve(s); if (e) noteCalques(it, e); } };      // un objet réglé avant que ses coins soient notés (editeur.js)
  function ecritBord(s, k) {
    const [, b0, f0] = BORDS[k]; coinsGabarit(s);
    pose(s, (z, n) => {
      const gab = duGabarit(s, "bd"), c = n || z, avant = c.bd || gab, deja = Object.assign({}, gab, c.bd, n && z.bd);
      const sans = o => { const r = { e: 0 }; Object.keys(o || {}).forEach(q => { if (/^e[hdbg]$/.test(q)) r[q] = 0; }); return r; };
      if (!b0) { if (n ? aBordure(avant) : gab) z.bd = sans(c.bd); else delete z.bd; if (n && c.filet && c.filet.e > 0) z.filet = { e: 0 }; else delete z.filet; return; }
      const B = accentsTheme(copie(b0)), F = f0 && accentsTheme(copie(f0)); if (!B.c && !B.deg && deja.c) B.c = deja.c; if (F && !F.c && deja.c) F.c = deja.c;
      if (n) Object.keys(Object.assign({}, avant)).forEach(q => { if (!(q in B)) B[q] = /^[hdbg]$/.test(q) ? true : /^e[hdbg]$/.test(q) ? B.e : q === "deg" ? null : q === "tour" ? 0 : q === "c" ? avant.c : ""; });      // au survol, ce que la bordure de tous les jours a en plus est remis à rien
      z.bd = B;
      if (F) z.filet = Object.assign(n && c.filet ? { s: "" } : {}, F); else if (n && c.filet && c.filet.e > 0) z.filet = { e: 0 }; else delete z.filet;
    });
  }
  const TRAITS_BD = [["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"], ["groove", "En creux"], ["ridge", "En relief"]];
  const SANS = k => `<div class="pastilles"><i data-k="${k}" data-c="" title="D'origine (retirer)" class="sans"></i></div>`;
  const unCote = ([q, nom]) => `<div class="rang al-cote"><label>${nom}</label><div class="duo"><input type="number" data-k="c.bd.e${q}" data-n="1" min="0" data-suit="c.bd.e" data-suitd="0" title="Épaisseur, en pixels"><select data-k="c.bd.s${q}" title="Trait"><option value="">Même trait</option><option value="solid">Plein</option>${TRAITS_BD.map(x => `<option value="${x[0]}">${x[1]}</option>`).join("")}</select><input type="color" data-k="c.bd.c${q}" title="Couleur">${SANS("c.bd.c" + q)}</div></div>`;
  const bande = (d, act) => Degrades.bande(d).replace('data-act="degradeOuvre"', `data-act="${act}"`);
  /* x : { corps, tour } : toute la page ; un calque peut en faire le tour (ni la page, ni une ligne, ni un séparateur). → { haut, bas } */
  function bordure(x) {
    const { c, n } = vue(), b = c.bd || {}, deg = bdDeg(b), vu = empreinte(c.bd, c.filet), aussi = x.tour, h = derriere(sel);
    const ks = Object.keys(BORDS).filter(k => aussi || !(BORDS[k][1] || {}).deg), choisie = aBordure(c.bd) ? ks.find(k => k !== "non" && pareille(k, c)) : "";
    return {
      haut: repli("bords-faits", "Bordures toutes faites", tuiles("bordFait", ks.map(k => { const [nom, B, F] = BORDS[k], m = accentsTheme({ b: copie(B), f: F && copie(F) }); return [k, nom, `<b${h ? ` style="background:${h}"` : ""}><i style="${esc(apercuBord(B && m.b, F && m.f))}"></i></b>`]; }), choisie), true),
      bas: repli("bord-cotes", "Côté par côté", [["h", "Haut"], ["d", "Droite"], ["b", "Bas"], ["g", "Gauche"]].map(unCote).join("") + `<p class="petit">Épaisseur, trait et couleur de chaque côté. Vide : comme les autres.</p>`)
        + (aussi ? repli("bord-degrade", "En dégradé", (deg ? `${bande(b.deg, "bordDeg")}<div class="outils">${bouton("bordDeg", "Modifier le dégradé…")}${bouton("bordDegRetire", "Retirer")}</div>` + (b.deg.t === "rad" || b.deg.t === "lib" ? `<p class="petit">En ligne ou en éventail, il peut aussi tourner autour de l'objet.</p>` : num("Fait le tour en", "c.bd.tour", { min: 0, max: 20, pas: 0.5, u: "s", aide: "Le dégradé tourne autour de l'objet, sur le site et en mode « Naviguer ». 0 ou vide : il ne bouge pas" }) + coche("c.bd.tg", "Dans l'autre sens"))
            : `<div class="outils">${bouton("bordDeg", "Mettre un dégradé", ' class="long"')}</div>`)) : "")
        + repli("filet", "Second contour", num("Épaisseur", "c.filet.e", { min: 0, max: 30, u: "px" }) + num("Distance", "c.filet.d", { min: -40, max: 60, u: "px", ph: 4, aide: "Entre l'objet et ce contour. En dessous de 0, il passe à l'intérieur" }) + choix("Trait", "c.filet.s", [["", "Plein"]].concat(TRAITS_BD)) + couleur("Couleur", "c.filet.c") + `<p class="petit">Il entoure l'objet sans prendre de place. Une découpe le cache.</p>`)
        + (aussi ? cadres(c, n) : ""),
    };
  }
  function empreinteSans(c, M) {       // la bordure de l'objet, comparée au modèle M : les couleurs de ses côtés ne comptent que si le modèle en a
    const b = Object.assign({}, c.bd), B = M[1] || {}; if (!B.ch) return empreinte(b, c.filet);
    return empreinte(Object.assign(b, ["ch", "cd", "cb", "cg"].reduce((o, k) => { o[k] = memeTeinte(b[k], B[k]) ? B[k] : b[k]; return o; }, {})), c.filet);
  }
  const memeTeinte = (a, b) => !!a && !!b && a === accentsTheme({ v: b }).v;
  const pareille = (k, c) => { const M = BORDS[k], vu = empreinteSans(c, M); return empreinte(M[1], M[2]) === vu || !!M[1].deg && empreinte(accentsTheme(copie(M[1])), M[2]) === vu; };      // un dégradé posé sur un site qui a son thème en porte les couleurs

  /* ---------- les cadres décorés ---------- */
  const vuesCadres = {};
  const vueCadre = t => vuesCadres[t] = vuesCadres[t] || (() => { const K = cadreSvg(t, 20), e = Math.max(7, Math.min(11, Math.round(CADRES[t][4] * 0.5))); return `<b><u style="-webkit-mask-box-image:${esc(K.url)} ${K.tranche}/${e}px/0 round"></u></b>`; })();
  function cadres(c, n) {
    const o = c.orne || {}, K = CADRES[o.t], m = K && mesuresOrne(sel, { t: o.t });
    return repli("cadre", "Cadre décoré", tuiles("cadreChoisi", [["non", "Aucun", "<b></b>", "", !!n]].concat(Object.keys(CADRES).map(t => [t, CADRES[t][0], vueCadre(t), "", !!n])), K ? o.t : "", " al-cadres")
      + (K ? num("Taille", "c.orne.e", { min: 4, max: 120, u: "px", ph: m.e }) + num("Distance", "c.orne.d", { min: -120, max: 80, u: "px", ph: m.d, aide: "Entre l'objet et son cadre. En dessous de 0, le cadre passe par-dessus l'objet" })
        + (o.deg && o.deg.c1 ? `${bande(o.deg, "cadreDeg")}<div class="outils">${bouton("cadreDeg", "Modifier le dégradé…")}${bouton("cadreDegRetire", "Retirer le dégradé")}</div>` : couleur("Couleur", "c.orne.c") + `<div class="outils">${bouton("cadreDeg", "En dégradé…", ' class="long"')}</div>`) : "")
      + (n ? `<p class="petit">Au survol, un cadre change de couleur : il se choisit en mode Normal.</p>` : `<p class="petit">Il entoure l'objet sans prendre de place. Une découpe le coupe.</p>`));
  }

  /* ---------- le reflet ---------- */
  const reflet = () => repli("reflet", "Reflet", num("Force", "c.refl.f", { min: 0, max: 100, u: "%" }) + num("Hauteur", "c.refl.h", { min: 5, max: 100, u: "%", ph: 45, aide: "La part de l'objet qui se reflète" }) + num("Écart", "c.refl.d", { min: 0, max: 60, u: "px", ph: 2 })
    + choix("Côté", "c.refl.v", Object.keys(REFLETS).map(k => [k, REFLETS[k][0]])) + `<p class="petit">L'image de l'objet, comme sur un sol brillant. Il se voit dans Safari, Chrome et Edge, pas dans Firefox.</p>`);

  /* ---------- les dégradés de la bordure et du cadre, dans la fenêtre « Dégradé » (degrades.js) ---------- */
  const source = (k, titre) => ({ titre, lit: () => { const o = vue().c[k]; return o && o.deg && o.deg.c1 && o.deg.c2 ? o.deg : null; }, ecrit: d => cibles().forEach(s => pose(s, (z, n) => { if (k === "orne" && !orneVu(n || z)) return; (z[k] = z[k] || {}).deg = copie(d); })) });
  const DEG_BORD = source("bd", "Dégradé de la bordure"), DEG_CADRE = source("orne", "Dégradé du cadre");
  const degNeuf = c => accentsTheme({ c1: c || "#9781ff", c2: /^(#ed11ff|var\(--mep-c5\b.*)$/i.test(c || "") ? "#9781ff" : "#ed11ff", a: 90 });

  const val = ev => ev.currentTarget.dataset.v;
  const FAITS = {
    ombreFaite: ev => { const k = val(ev); cibles().forEach(s => ecritOmbres(s, enOmbres(k, surNoir(s)))); fini(); },
    ombreAjoute: () => {
      cibles().forEach(s => pose(s, (z, n) => {
        const c = n || z, neuve = accentsTheme({ x: 0, y: 12, f: 30, e: 0, c: surNoir(s) ? "#9781ff99" : "#00000073" }), gab = duGabarit(s, "omb");
        if (!c.omb && gab) c.omb = Object.assign({}, gab);      // celle du gabarit reste la première
        if (!aOmbre(c.omb)) { z.omb = Object.assign({}, z.omb, neuve); return; }
        c.ombs = rangsOmbres(c.ombs).slice(); c.ombs.push(Object.assign(neuve, n ? { cache: 1 } : {}));
        if (n) { const l = rangsOmbres(z.ombs).slice(); l[c.ombs.length - 1] = { cache: 0 }; z.ombs = Array.from(l, x => x || {}); }      // ajoutée en réglant le survol : elle n'y est qu'au survol
      })); fini();
    },
    ombreCache: ev => { const i = +val(ev); retouche(L => { if (!L[i]) return false; L[i].cache = L[i].cache ? 0 : 1; if (!L[i].cache && !svRegle()) delete L[i].cache; }); },
    ombreMonte: ev => { const i = +val(ev); cibles().forEach(s => remanie(s, l => { if (l[i]) [l[i - 1], l[i]] = [l[i], l[i - 1]]; })); fini(); },
    ombreRetire: ev => { const i = +val(ev); cibles().forEach(s => remanie(s, l => { l.splice(i, 1); })); fini(); },
    ombreLumiere: ev => {
      const d = CIEL[+val(ev)];
      retouche(L => {
        const p = principale(L) || L.find(ombreVue); if (!p) return false;
        if (lg(p) <= 0.5) { const r = Math.max(8, (p.f || 0) / 2) / Math.hypot(d[1], d[2]); p.x = n1(-d[1] * r); p.y = n1(-d[2] * r); return; }
        const a = (angle(-d[1], -d[2]) - angle(p.x || 0, p.y || 0)) * Math.PI / 180; L.forEach(x => { const X = x.x || 0, Y = x.y || 0; x.x = n1(X * Math.cos(a) - Y * Math.sin(a)); x.y = n1(X * Math.sin(a) + Y * Math.cos(a)); });
      });
    },
    ombreTaille: ev => { const k = +val(ev); retouche(L => { L.forEach(x => ["x", "y", "f", "e"].forEach(q => { const v = +x[q] || 0; if (v) x[q] = Math.abs(v) >= 8 ? Math.round(v * k) : n1(v * k); })); }); },
    ombreForce: ev => { const k = +val(ev); retouche(L => { L.forEach(x => { const c = x.c || OMBRE_C, a = alphaCouleur(c), v = avecAlpha(c, Math.max(3, Math.min(100, Math.round((a === "" ? 100 : +a) * k)))); if (v) x.c = v; }); }); },
    bordFait: ev => { const k = val(ev); cibles().forEach(s => ecritBord(s, k)); fini(); },
    bordDeg: () => {                   // un dégradé à la place de la couleur de la bordure : la fenêtre, et au premier clic de quoi commencer
      if (!DEG_BORD.lit()) {
        cibles().forEach(coinsGabarit); cibles().forEach(s => pose(s, (z, n) => { const gab = duGabarit(s, "bd"), c = n || z, b = Object.assign({}, gab, c.bd, n && z.bd); z.bd = Object.assign(n ? Object.assign({}, z.bd) : b, { deg: degNeuf(b.c) }); if (!aBordure(b)) { z.bd.e = 4; } }));
        fini();
      }
      Degrades.fenetre(DEG_BORD);
    },
    bordDegRetire: () => { cibles().forEach(s => pose(s, (z, n) => { if (!z.bd) { if (n && bdDeg(n.bd)) z.bd = { deg: null, c: n.bd.c || arretsDeg(n.bd.deg)[0][0] }; return; } if (n && bdDeg(n.bd)) Object.assign(z.bd, { deg: null, c: z.bd.c || n.bd.c || arretsDeg(n.bd.deg)[0][0] }); else { const c = z.bd.deg && arretsDeg(z.bd.deg)[0][0]; ["deg", "tour", "tg"].forEach(k => delete z.bd[k]); if (!z.bd.c && c && !n) z.bd.c = c; } })); fini(); },      // elle garde sa première couleur
    cadreChoisi: ev => { const t = val(ev); cibles().forEach(s => pose(s, (z, n) => { if (n) return; if (t === "non") { delete z.orne; ETATS_C.forEach(q => { if (z[q]) { delete z[q].orne; if (!plein(z[q])) delete z[q]; } }); return; } z.orne = Object.assign({}, z.orne, { t }); delete z.orne.e; delete z.orne.d; })); fini(); },      // un autre cadre prend sa taille à lui, et garde la couleur
    cadreDeg: () => { if (!DEG_CADRE.lit()) { cibles().forEach(s => pose(s, (z, n) => { if (orneVu(n || z)) (z.orne = z.orne || {}).deg = degNeuf((n || z).orne.c); })); fini(); } Degrades.fenetre(DEG_CADRE); },
    cadreDegRetire: () => { cibles().forEach(s => pose(s, z => { if (z.orne) delete z.orne.deg; })); fini(); },
  };
  return { ombres, bordure, reflet, FAITS, OMBRES, BORDS, tuiles, enBoite, apercuBord, vueCadre };
})();
