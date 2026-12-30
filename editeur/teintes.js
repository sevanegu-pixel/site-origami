/* Origami Atelier : les couleurs et les polices du site lui-même, changées d'un seul endroit (fenêtre « Couleurs du site »).
   À la fabrication, teintes.py fait de chaque couleur et de chaque police des feuilles d'une version une variable qui garde l'originale en
   secours : var(--g-281467,#281467), rgba(var(--g-281467-v,40,20,103),.8), var(--g-p-amatic-sc,"Amatic SC",cursive). Leur relevé est dans
   site.json, version par version : teintes = { couleurs: [[six chiffres, nombre d'endroits]], polices: [[nom, liste, nombre]], dessins: [[nom,
   adresse]] } (dessins : ceux que la feuille porte en elle, qu'on récrit en entier).
   Ce que la personne change est rangé avec le thème du site, theme.gab = { c: { "281467": "#aa0000" }, s: ["3a1f8a"], p: { "amatic-sc":
   '"Lora",cursive' } } : c, la couleur d'aujourd'hui de chaque couleur d'origine ; s, celles réglées seules, à part de leur famille ; p, les
   polices. cssTheme (theme.js) y ajoute ces variables, et aucune page n'est retouchée : tout suit, sur toutes les pages.
   Les couleurs proches vont ensemble (une famille : la plus employée la mène). Changer celle qui mène emmène les autres, chacune gardant son
   écart de clarté, de force et de teinte (en OKLCH) ; une nuance se règle aussi seule. */
"use strict";
const Teintes = (() => {
  let R = null, vu = "", essai = false, cherche = "", rendez = 0; const passe = [], dep = new Set();      // passe : ce qu'on peut annuler dans la fenêtre ; dep : les familles dépliées
  const VIDE = { couleurs: [], polices: [], dessins: [] };
  const releve = () => (typeof version === "string" && site ? versionOuverte().teintes : null) || VIDE, la = () => releve().couleurs.length > 0;
  const gab = () => (themeSite() || {}).gab || {}, sienne = h => (gab().c || {})[h] || "#" + h;      // sienne : la couleur d'aujourd'hui d'une couleur d'origine
  const six = x => (x.length === 3 ? x.replace(/./g, "$&$&") : x).toLowerCase();

  /* ---------- les couleurs, en clarté, force et teinte (OKLCH) ---------- */
  function okl(hex) {
    const [r, g, b] = [1, 3, 5].map(i => { const v = parseInt(hex.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
    return { l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, c: Math.hypot(A, B), h: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360, a: A, b: B };
  }
  function hexOkl(L, A, B) {          // la même couleur à l'écran ; trop vive pour lui, elle perd de sa force, pas sa teinte
    L = Math.max(0, Math.min(1, L));
    const rvb = f => { const a = A * f, b = B * f, l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
      return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; };
    const tient = v => v.every(x => x > -0.0005 && x < 1.0005); let v = rvb(1);
    if (!tient(v)) { let a = 0, b = 1; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (tient(rvb(m))) a = m; else b = m; } v = rvb(a); }
    return "#" + v.map(x => { x = Math.max(0, Math.min(1, x)); return Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055)).toString(16).padStart(2, "0"); }).join("");
  }
  const genreT = o => o.l > 0.82 && o.c >= 0.012 && o.c < 0.075 && o.h > 55 && o.h < 112 ? "creme" : o.c < 0.045 || (o.l < 0.22 && o.c < 0.08) ? (o.l < 0.3 ? "noir" : o.l < 0.9 ? "gris" : "blanc") : "vif";
  const NOMS = [[18, "Rose pâle", "Rose vif", "Bordeaux"], [38, "Rose saumon", "Rouge", "Rouge foncé"], [62, "Pêche", "Orange", "Brun"], [100, "Or", "Ocre", "Brun"], [128, "Vert citron", "Vert olive", "Vert olive"], [165, "Vert clair", "Vert", "Vert foncé"],
    [200, "Vert d'eau", "Turquoise", "Vert canard"], [255, "Bleu ciel", "Bleu", "Bleu nuit"], [276, "Bleu clair", "Bleu", "Bleu nuit"], [299, "Lavande", "Violet", "Violet foncé"], [315, "Mauve", "Violet", "Prune"], [345, "Rose clair", "Fuchsia", "Prune"], [361, "Rose pâle", "Rose vif", "Bordeaux"]];
  function nomTeinte(o) {
    const g = genreT(o); if (g === "noir") return "Noir"; if (g === "blanc") return "Blanc"; if (g === "creme") return "Crème"; if (g === "gris") return o.l > 0.7 ? "Gris clair" : o.l < 0.45 ? "Gris foncé" : "Gris";
    const n = NOMS.find(x => o.h <= x[0]); if (o.h > 85 && o.h < 112 && o.c > 0.14 && o.l > 0.75) return "Jaune";
    return o.l > (o.h > 200 && o.h < 299 ? 0.62 : 0.76) ? n[1] : o.l < 0.42 ? n[3] : n[2];
  }
  let gardees = null;
  function familles() {               // [{ h : celle qui mène, o, n : nombre d'endroits, l: [{ h, n, o }] }], la plus employée d'abord
    const T = releve(); if (gardees && gardees.T === T) return gardees.F;
    const F = [], ecart = (a, b) => { const d = Math.abs(a - b) % 360; return Math.min(d, 360 - d); };
    T.couleurs.forEach(([h, n]) => {
      const o = okl("#" + h), g = genreT(o), f = F.find(y => {
        if (genreT(y.o) !== g) return false; if (g !== "vif") return true;
        const t = ecart(y.o.h, o.h), l = Math.abs(y.o.l - o.l); return t <= 26 && l <= 0.2 && t / 26 + l / 0.2 <= 1.4 && !(n >= 5 && n >= y.l[0].n / 5 && (t > 12 || l > 0.12));      // bien employée et un peu à part, une couleur mène sa propre famille
      });
      if (f) { f.l.push({ h, n, o }); f.n += n; } else F.push({ h, o, n, l: [{ h, n, o }] });
    });
    F.sort((a, b) => b.n - a.n); gardees = { T, F }; return F;
  }
  function glisse(O, N, x) {          // celle qui mène passe de O à N : ce que devient x, une de ses nuances
    const L = x.l <= O.l ? (O.l > 0.001 ? x.l * N.l / O.l : N.l) : 1 - (1 - x.l) * (1 - N.l) / Math.max(0.001, 1 - O.l);
    if (O.c < 0.045 || genreT(O) !== "vif") { const f = genreT(O) === "blanc" || genreT(O) === "creme" ? 1 : 0.9; return hexOkl(L, x.a + (N.a - O.a) * f, x.b + (N.b - O.b) * f); }      // un noir, un gris, un blanc : la même teinte se pose sur tous
    const c = x.c * Math.min(3, N.c / O.c), h = (x.h + N.h - O.h) * Math.PI / 180;
    return hexOkl(L, c * Math.cos(h), c * Math.sin(h));
  }

  /* ---------- la traduction, dans la feuille du thème (cssTheme) ---------- */
  function vars(t) {
    const G = t && t.gab; if (!G) return [];
    const r = [], c = {}; Object.keys(G.c || {}).forEach(h => { const v = String(G.c[h]).toLowerCase(); if (/^[0-9a-f]{6}$/.test(h) && /^#[0-9a-f]{6}$/.test(v) && v !== "#" + h) c[h] = v; });
    Object.keys(c).sort().forEach(h => r.push(`--g-${h}:${c[h]}`, `--g-${h}-v:${[1, 3, 5].map(i => parseInt(c[h].slice(i, i + 2), 16)).join(",")}`));
    releve().dessins.forEach(([n, u]) => { const v = u.replace(/%23([0-9a-f]{6}|[0-9a-f]{3})\b/gi, (m, x) => c[six(x)] ? "%23" + c[six(x)].slice(1) : m); if (v !== u && !/[;{}<>\\"]/.test(v)) r.push(`--g-u-${n}:url("${v}")`); });
    Object.keys(G.p || {}).sort().forEach(n => { const f = sainePolice(G.p[n]); if (/^[a-z0-9-]+$/.test(n) && f) r.push(`--g-p-${n}:${f}`); });
    return r;
  }

  /* ---------- changer ---------- */
  let nee = null;                     // le thème du site n'existait pas avant le premier changement fait ici : tel qu'il est né, pour l'ôter si on revient à l'origine
  const sansGab = t => JSON.stringify(Object.assign({}, t, { gab: undefined, css: undefined }));
  function change(fn, suite) {        // suite : le geste continue (la palette est ouverte), une seule étape pour « Annuler »
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour changer une couleur."); return false; }
    const neuf = !themeSite(); if (!essai) noteGeste(JSON.stringify(gab()));
    essai = !!suite;
    if (neuf) nee = { v: version, t: sansGab(fixeTheme()) };
    changeTheme(t => { const G = t.gab = t.gab || {}; G.c = G.c || {}; G.s = G.s || []; G.p = G.p || {}; fn(G); allege(t); });
    if (!themeSite().gab && nee && nee.v === version && nee.t === sansGab(themeSite())) { const k = clePartout(); delete store.pages[k].page.theme; nettoie(k); marque(k); poseTheme(); }      // revenu à l'origine : le site n'a plus de thème, comme avant
    return true;
  }
  function noteGeste(g) {             // un geste ici se défait aussi par ⌘Z dans la page, à son tour parmi les autres (pileJ, reculeJalons dans regles.js)
    passe.push({ v: version, g }); if (passe.length > 60) passe.shift();
    pileJ.push({ n: pile.length, tei: g }); if (pileJ.length > 80) pileJ.shift(); avenirJ = []; avenir = [];
  }
  function met(g) { essai = true; change(G => { const x = JSON.parse(g); G.c = x.c || {}; G.s = x.s || []; G.p = x.p || {}; }); essai = false; peintT(); }
  function allege(t) {
    const G = t.gab; Object.keys(G.c).forEach(h => { if (G.c[h] === "#" + h) delete G.c[h]; });
    G.s = [...new Set(G.s)].filter(h => G.c[h]); ["c", "s", "p"].forEach(k => { if (!Object.keys(G[k]).length) delete G[k]; }); if (!Object.keys(G).length) delete t.gab;
  }
  const familleDe = h => familles().find(f => f.l.some(x => x.h === h));
  function metFamille(f, hex, suite) { const N = okl(hex), seules = gab().s || []; return change(G => f.l.forEach(x => { if (!seules.includes(x.h)) G.c[x.h] = x.h === f.h ? hex : hex === "#" + f.h ? "#" + x.h : glisse(f.o, N, x.o); }), suite); }
  function metNuance(h, hex, suite) { return change(G => { G.c[h] = hex; G.s.push(h); }, suite); }
  function rend(f, h) {               // retour à l'origine : toute une famille, ou une seule nuance (elle suit de nouveau celle qui mène)
    const N = okl(sienne(f.h)), meneuse = sienne(f.h);
    change(G => { f.l.forEach(x => { if (h ? x.h !== h : false) return; if (h && meneuse !== "#" + f.h) G.c[x.h] = glisse(f.o, N, x.o); else delete G.c[x.h]; G.s = G.s.filter(y => y !== x.h); }); });
  }
  const PREMIERE = l => String(l || "").split(",")[0].replace(/["']/g, "").trim(), GENERIQUE = l => { const m = /(serif|sans-serif|monospace|cursive|fantasy|system-ui)\s*$/.exec(l || ""); return m ? m[1] : "sans-serif"; };
  const metPolice = (n, liste, f) => change(G => { const p = PREMIERE(f); if (p && p !== PREMIERE(liste)) G.p[n] = /,/.test(f) ? f : `"${p}",${GENERIQUE(liste)}`; else delete G.p[n]; });
  function annule() {                 // le bouton de la fenêtre : le dernier changement fait ici, même si la page a changé depuis
    const x = passe.pop(); if (!x) return; if (x.v !== version) { passe.length = 0; peintT(); return; }
    const i = pileJ.map(y => y.tei != null).lastIndexOf(true); if (i >= 0) pileJ.splice(i, 1);
    met(x.g); peint();
  }

  /* ---------- où chacune se voit, sur la page ouverte ---------- */
  let places = null;                  // { d : la page, m : { "9781ff" ou "p-lora" : [les sélecteurs de ce qui la porte] } }
  function ouT() {
    if (places && places.d === doc) return places.m;
    const m = {}, porte = {}, regles = [], jetons = t => [...t.matchAll(/--g-(p-[a-z0-9-]+|u-[0-9a-f]{8}|[0-9a-f]{6})/g)].map(x => x[1]).concat([...t.matchAll(/var\((--(?!g-|mep-)[\w-]+)/g)].map(x => x[1]));
    places = { d: doc, m }; if (!doc) return m;
    const lit = L => { for (const x of L) { if (x.selectorText && x.style && x.style.length) { let t = x.style.cssText; if (/--/.test(t)) { t = t.replace(/(^|;)\s*(--[\w-]+)\s*:([^;]*)/g, (_, a, n, v) => { (porte[n] = porte[n] || new Set()); jetons(v).forEach(j => porte[n].add(j)); return a; }); const j = jetons(t); if (j.length) regles.push([x.selectorText, j]); } } if (x.cssRules && !/^@(-webkit-)?keyframes/.test(x.cssText.slice(0, 24))) lit(x.cssRules); } };
    [...doc.styleSheets].forEach(f => { if (!/^mep/.test((f.ownerNode || {}).id || "")) try { lit(f.cssRules); } catch (e) {} });
    const DESSINS = Object.fromEntries(releve().dessins.map(([n, u]) => ["u-" + n, [...u.matchAll(/%23([0-9a-f]{6}|[0-9a-f]{3})\b/gi)].map(x => six(x[1]))]));
    const suis = (j, vus) => j[0] !== "-" ? DESSINS[j] || [j] : vus.has(j) ? [] : (vus.add(j), [...(porte[j] || [])].flatMap(x => suis(x, vus)));
    const note = (j, s) => new Set(j.flatMap(x => suis(x, new Set()))).forEach(h => (m[h] = m[h] || []).push(s));
    regles.forEach(([s, j]) => coupeCss(s, ",").forEach(q => { const n = sansEtat(q); if (vise(doc, n).length) note(j, n); }));
    doc.querySelectorAll('[style*="--g-"]').forEach(e => { if (!e.closest("mep-a,mep-s")) note(jetons(e.getAttribute("style")), selecteur(e)); });
    return m;
  }
  function montre(l) {                // ce qui porte cette couleur ou cette police s'entoure dans la page
    let b = doc && doc.getElementById("mep-teinte-montre"); const s = l && doc ? [...new Set(l.flatMap(h => ouT()[h] || []))].filter(x => !/^(html|body|:root|\*)$/.test(x)) : [];
    if (!s.length) { if (b) b.remove(); return; }
    if (!b) { b = doc.createElement("style"); b.id = "mep-teinte-montre"; doc.head.appendChild(b); }
    b.textContent = s.map(x => `${x}{outline:2px dashed #ffd400!important;outline-offset:-2px!important}`).join("");
  }

  /* ---------- la fenêtre ---------- */
  const vue = (v, attr, aide, petite) => `<label class="tei-vue${petite ? " petite" : ""}" style="--c:${v}" title="${esc(aide)}"><input type="color" ${attr} value="${v}" aria-label="${esc(aide)}"></label>`;
  function ligne(f) {
    const v = sienne(f.h), n = nomTeinte(f.o), touchee = f.l.some(x => sienne(x.h) !== "#" + x.h), autres = f.l.filter(x => x.h !== f.h), ouverte = dep.has(f.h), G = gab();
    return `<div class="tei${cherche === f.h ? " ici" : ""}" data-h="${f.h}">${vue(v, "data-mene", `${n} : la changer partout, avec ses nuances`)}
      <div class="tei-mots"><b>${esc(n)}</b><small>${autres.length ? `<button class="lien-page" data-nuances aria-expanded="${ouverte}" title="Ses nuances, à régler une par une">${autres.length > 1 ? autres.length + " nuances" : "1 nuance"} ${ouverte ? "▴" : "▾"}</button>` : ""}${v !== "#" + f.h ? ` à la place de <i class="pastille" style="background:#${f.h}"></i>` : ""}</small></div>
      <input type="text" data-hexa value="${v}" maxlength="7" spellcheck="false" aria-label="Son code" title="Son code : #, puis six chiffres ou lettres de a à f">
      <button data-retour${touchee ? "" : " disabled"} title="Revenir à la couleur d'origine, nuances comprises">↺</button></div>`
      + (ouverte && autres.length ? `<div class="tei-nuances" data-de="${f.h}">${autres.map(x => `<span class="${(G.s || []).includes(x.h) ? "seule" : ""}">${vue(sienne(x.h), `data-n="${x.h}"`, `Une nuance (d'origine : #${x.h})`, 1)}${(G.s || []).includes(x.h) ? `<button data-rendn="${x.h}" title="Elle suit de nouveau les autres">↺</button>` : ""}</span>`).join("")}</div>` : "");
  }
  function lignePolice([n, liste]) {
    const v = (gab().p || {})[n], f = v || liste, nom = PREMIERE(f);
    return `<div class="tei pol-site" data-p="${n}"><div class="tei-mots"><b style="font-family:${esc(sainePolice(f))}">${esc(nom)}</b><small>${v ? `à la place de ${esc(PREMIERE(liste))}` : "&nbsp;"}</small></div><button data-police title="Choisir une autre police : elle la remplace partout">Changer…</button><button data-retourp${v ? "" : " disabled"} title="Revenir à ${esc(PREMIERE(liste))}">↺</button></div>`;
  }
  const signature_ = () => [version, page, JSON.stringify(gab()), !!jadis, doc ? 1 : 0].join("|");
  function peintT() {
    if (!R) return; vu = signature_();
    if (!la()) { R.innerHTML = `<p class="petit">Ce site n'a pas de couleurs à lui : il est fait de ce qu'on y pose. Ses couleurs et ses styles de texte sont dans « Thème… ».</p><div class="outils"><button data-theme>Thème…</button></div>`; return; }
    const F = familles(), m = ouT(), ici = F.filter(f => f.l.some(x => m[x.h])), loin = F.filter(f => !ici.includes(f)), P_ = releve().polices, pIci = P_.filter(p => m["p-" + p[0]]), pLoin = P_.filter(p => !pIci.includes(p)), haut = R.scrollTop, G = gab();
    const plus = (cle_, titre, corps) => corps ? `<details data-plus="${cle_}"${dep.has(cle_) ? " open" : ""}><summary>${titre}</summary>${corps}</details>` : "";
    R.innerHTML = `<p class="petit">Les couleurs que le site a déjà. En changer une la change sur toutes les pages, avec ses nuances. Les photos, les vidéos et ce que tu as réglé à la main sur un objet ne bougent pas.</p>
      <h4>Couleurs de cette page</h4>${ici.map(ligne).join("") || '<p class="petit">Aucune.</p>'}
      ${plus("c", `Sur d'autres pages (${loin.length})`, loin.map(ligne).join(""))}
      <h4>Polices de cette page</h4>${pIci.map(lignePolice).join("") || '<p class="petit">Aucune.</p>'}
      ${plus("p", `Sur d'autres pages (${pLoin.length})`, pLoin.map(lignePolice).join(""))}
      <div class="outils tei-pied"><button data-annule${passe.some(x => x.v === version) ? "" : " disabled"}>↶ Annuler</button><button data-tout${G.c || G.p ? "" : " disabled"} title="Toutes les couleurs et toutes les polices d'origine du site">Tout remettre d'origine</button></div>`;
    R.scrollTop = haut;
    if (cherche) { const x = R.querySelector(".tei.ici"); if (x) x.scrollIntoView({ block: "center" }); cherche = ""; }
  }
  function branche(r) {
    const rang = e => e.closest(".tei,.tei-nuances"), famille = e => { const x = rang(e); return x && familles().find(f => f.h === (x.dataset.h || x.dataset.de)); };
    const pose = (i, suite) => {
      const f = famille(i); let v = i.value.trim().toLowerCase(); if (i.hasAttribute("data-hexa")) { const x = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/.exec(v); if (!x) { i.value = sienne(f.h); return; } v = "#" + six(x[1]); }
      if (i.dataset.n) metNuance(i.dataset.n, v, suite); else metFamille(f, v, suite);
      if (i.type === "color") i.parentElement.style.setProperty("--c", v);
    };
    r.addEventListener("input", ev => { const i = ev.target; if (i.type !== "color") return; cancelAnimationFrame(rendez); rendez = requestAnimationFrame(() => { if (i.isConnected) pose(i, true); }); });      // la page suit pendant qu'on choisit
    r.addEventListener("change", ev => { if (!ev.target.matches("input")) return; cancelAnimationFrame(rendez); pose(ev.target, false); peintT(); peint(); });
    r.addEventListener("click", ev => {
      const b = ev.target.closest("button"), f = b && famille(b), p = b && b.closest("[data-p]"), d = b ? b.dataset : {}; if (!b) return;
      if ("nuances" in d) { if (dep.has(f.h)) dep.delete(f.h); else dep.add(f.h); peintT(); }
      else if ("retour" in d) { rend(f); peintT(); peint(); }
      else if (d.rendn) { rend(f, d.rendn); peintT(); peint(); }
      else if ("retourp" in d) { change(G => { delete G.p[p.dataset.p]; }); peintT(); peint(); }
      else if ("police" in d) changePolice(p.dataset.p);
      else if ("annule" in d) annule();
      else if ("tout" in d) { change(G => { G.c = {}; G.s = []; G.p = {}; }); peintT(); peint(); }
      else if ("theme" in d) fenetreTheme();
    });
    r.addEventListener("toggle", ev => { const k = ev.target.dataset && ev.target.dataset.plus; if (k) { if (ev.target.open) dep.add(k); else dep.delete(k); } }, true);
    r.addEventListener("pointerover", ev => { const x = ev.target.closest && rang(ev.target); if (x && x.dataset.p) montre(["p-" + x.dataset.p]); else if (x) { const f = famille(x), n = ev.target.closest("[data-n]") || (ev.target.querySelector && ev.target.matches("label") && ev.target.querySelector("[data-n]")); montre(n ? [n.dataset.n] : f ? f.l.map(y => y.h) : null); } else montre(null); });
    r.addEventListener("pointerleave", () => montre(null));
    r.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && ev.key === "z" && !ev.shiftKey && !ev.target.matches("input[type=text]")) { ev.preventDefault(); ev.stopPropagation(); annule(); } });
  }
  function changePolice(n) {
    const x = releve().polices.find(p => p[0] === n); if (!x) return;
    fenetrePolices({ cible: { nom: `tout ce que le site écrit en ${PREMIERE(x[1])}`, get actuelle() { return (gab().p || {})[n] || x[1]; }, met: f => { metPolice(n, x[1], f); peintT(); } } });
  }
  return {
    vars, la, okl, familles, glisse, sienne, metFamille, metNuance,
    polices: () => gab().p || {},
    remet(g, arriere) {               // ⌘Z ou ⌘⇧Z dans la page : remet les couleurs dans l'état g, et rend celui qu'on quitte
      const a = JSON.stringify(gab()); if (arriere) passe.pop(); else passe.push({ v: version, g: a }); met(g); return a;
    },
    async ouvre(h) {                  // h : une couleur d'origine à montrer
      finTexte(); if (doc) range();
      const r = await window.ATELIER_FENETRE("teintes", "Couleurs du site", 372, 660); if (!r) return;
      if (R !== r) { R = r; r.classList.add("teintes"); branche(r); r.addEventListener("atelier-ferme", () => { if (R === r) R = null; montre(null); }, { once: true }); }
      const f = h && familleDe(h); if (f) { cherche = f.h; if (!f.l.some(x => ouT()[x.h])) dep.add("c"); if (h !== f.h) dep.add(f.h); }
      peintT();
    },
    suit() { if (R && !essai && vu !== signature_()) peintT(); },      // une autre page, un autre thème, un enregistrement d'avant
    quelle(hex) { return hex && la() ? (releve().couleurs.find(([h]) => sienne(h) === hex) || [])[0] || "" : ""; },      // la couleur d'origine que cette couleur de la page montre aujourd'hui
    bouton(hex) { const h = Teintes.quelle(hex); return h ? `<div class="outils">${bouton("teinte", "Changer cette couleur partout…", ` data-v="${h}" title="Sur toutes les pages, avec ses nuances"`)}</div>` : ""; },
    html: () => la() ? `<div class="outils"><button data-teintes title="Les couleurs et les polices que le site a déjà, à changer sur toutes les pages">Couleurs et polices du site…</button></div>` : "",
  };
})();
