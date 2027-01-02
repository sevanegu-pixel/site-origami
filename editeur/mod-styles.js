/* Origami Atelier : les styles tout faits d'un module déjà posé. Un clic change toute son allure et garde tout ce qu'il contient ; chaque réglage reste ensuite
   modifiable, et « Annuler » revient. Les vignettes sont le module lui-même, avec ses vrais titres, en petit.
   Un style, dans STYLES_MODULES.<type> : { id, n (son nom), d: C => les données (celles d'elements.js et de mod-*.js), p: C => les parties (mod-parties.js : { clé: { d, c, t, m } }),
   x: (C, entrée, rang, combien ; pour une case de tableau, encore : ligne, colonne, nombre de colonnes) => ce qu'il donne à chaque entrée (ic, parts) }. C : les couleurs du site (texte, accent, sur l'accent, page), pour qu'un style aille partout.
   GARDE : ce qui n'est pas de l'allure, et qu'un style ne touche donc pas. « Transformer en » : le même contenu dans un autre module (TRANSFORME). */
"use strict";
const STYLES_MODULES = {}, MONO = "'Courier New',Courier,monospace";

const Styles = (() => {
  const GARDE = { onglets: /^(items|pousse|auto|surv|liens)$/, accordeon: /^(items|pousse|un|liens)$/, blocs: /^(items|tout|ratio)$/, galerie: /^(items|clic|max|maxt|filtres|tout|hasard|vx|legendes|duree|boucle)$/, tableau: /^(cases|lignes|col|entete|pied|tri|cher|cht|max|maxt|colle|hm|tel|lg)$/ };
  const DE_ENTREE = /^(ic)$/, A_STYLE = { blocs: ["l", "r"], galerie: ["l", "r"] };      // ce que l'on garde d'une entrée si elle l'a déjà ; ce qui n'est que de l'allure
  const ajout_ = () => sel ? ajoutDe(sel) : null, entrees = d => d.cases ? [].concat(...d.cases) : (d.items || []).filter(Boolean);

  /* ---------- les couleurs ---------- */
  const clarte = h => { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(h || ""); return m ? (parseInt(m[1], 16) * 299 + parseInt(m[2], 16) * 587 + parseInt(m[3], 16) * 114) / 255000 : 0; };
  const enHex = v => { const m = /rgba?\(\s*([\d.]+)[, ]+([\d.]+)[, ]+([\d.]+)/.exec(v || ""); return m ? "#" + [1, 2, 3].map(i => Math.round(+m[i]).toString(16).padStart(2, "0")).join("") : /^#[\da-f]{6}/i.test(v || "") ? v.slice(0, 7) : ""; };
  function couleurs(s) {              // s : le module (ses couleurs à lui), sinon celles du thème
    const t = themeSite(), de = id => t && couleursTheme().find(x => x.id === id), lie = (id, secours) => { const c = de(id), h = c ? c.v.slice(0, 7) : secours; return a => c ? ecritLiee(id, h, a) : avecAlpha(h, a == null ? 100 : a); };
    const e = s && trouve(s), cs = e && win.getComputedStyle(e.parentElement || e); let fond = ""; for (let x = e && e.parentElement; x && !fond; x = x.parentElement) { const b = win.getComputedStyle(x).backgroundColor; if (!/^(transparent|rgba\(.*, ?0\))$/.test(b)) fond = enHex(b); }
    const ecrit = cs ? enHex(cs.color) : "", c2 = de("c2"), c1 = de("c1"), c3 = de("c3"), texte = ecrit && (!c2 || Math.abs(clarte(ecrit) - clarte(c2.v)) > .25) ? a => avecAlpha(ecrit, a == null ? 100 : a) : lie("c2", ecrit || BLANC);
    const accent = lie("c3", LAVANDE), page = fond && (!c1 || Math.abs(clarte(fond) - clarte(c1.v)) > .25) ? a => avecAlpha(fond, a == null ? 100 : a) : lie("c1", fond || NUIT);
    return { t: texte, a: accent, f: page, sa: clarte(c3 ? c3.v : LAVANDE) > .52 ? NUIT : BLANC, sombre: clarte(fond || (c1 ? c1.v : NUIT)) < .5, noir: NUIT, blanc: BLANC };
  }

  /* ---------- poser un style ---------- */
  function donnees(type, st, d0, C) { // les données du module une fois ce style posé
    if (type === "tableau") { const t = { data: copie(d0) }; TableauPlus.cases(t); d0 = t.data; }      // un style s'écrit case par case
    const d = {}, N = d0.cases ? d0.cases[0].length : 1; Object.keys(d0).forEach(k => { if (GARDE[type].test(k)) d[k] = copie(d0[k]); });
    Object.assign(d, copie(st.d(C))); if (st.p) d.parts = copie(st.p(C));
    entrees(d).forEach((x, i, l) => { const n = l.length; delete x.parts; (A_STYLE[type] || []).forEach(k => delete x[k]); if (x.ics) { if (x.ic === x.ics) delete x.ic; delete x.ics; }      // un symbole venu d'un autre style
      const plus = st.x ? st.x(C, x, i, n, Math.floor(i / N), i % N, N) : null; if (plus) Object.keys(plus).forEach(k => { if (plus[k] == null || (DE_ENTREE.test(k) && x[k] != null)) return; if (plus[k] === false) { delete x[k]; return; } x[k] = typeof plus[k] === "object" ? copie(plus[k]) : plus[k]; if (k === "ic") x.ics = x.ic; }); });
    return d;
  }
  const styleDe = (type, id) => (STYLES_MODULES[type] || []).find(x => x.id === id);
  function applique(id) {
    const a = ajout_(), st = a && styleDe(a.type, id); if (!st) return;
    a.data = donnees(a.type, st, a.data || {}, couleurs(sel)); const E = ELEMENTS[a.type]; if (E.regle) E.regle(a, P.el[sel] || (P.el[sel] = {}), "mode"); rendu(); valide(); peint(); dit(`Style « ${st.n} ». Tout se règle encore, et ⌘Z revient à l'allure d'avant.`);
  }

  /* ---------- changer de module en gardant le contenu ---------- */
  const TRANSFORME = { onglets: "Onglets", accordeon: "Accordéon", blocs: "Blocs" };
  const NEUFS = {
    onglets: () => ({ gap: 4, px: 18, py: 10, le: 1, ae: 3, cp: 18 }),
    accordeon: () => ({ un: true, gap: 8, be: 0, rayon: 8, px: 18, py: 14, signe: "", cote: "d" }),
    blocs: () => ({ cols: 3, gap: 20, pad: 20, rayon: 10 }),
  };
  function transforme(type) {
    const a = ajout_(); if (!a || !TRANSFORME[type] || a.type === type) return; const d0 = a.data || {}, garde = {}, C = couleurs(sel);
    entrees(d0).forEach(x => { delete x.parts; }); garde.items = d0.items; if (d0.pousse) garde.pousse = d0.pousse;
    if (a.type === "galerie") {         // ses images deviennent des blocs qui défilent, leurs légendes des titres
      const defile = GaleriePlus.cadre(d0), g = P.el[sel] || {}, h = (g.d || {}).h; garde.items = entrees(d0).filter(x => x.src).map(x => Object.assign({ img: x.src, t: x.legende || "", texte: "" }, x.alt ? { alt: x.alt } : {}, x.cad ? { cad: x.cad } : {}, x.href ? { href: x.href, bl: "En savoir plus" } : {}));
      chaqueGeo(g, q => { delete q.h; }); a.type = type; a.data = Object.assign(NEUFS.blocs(), { cols: defile && d0.mode !== "bande" ? 1 : Math.min(3, d0.vis || d0.cols || 3), dispo: "dessus", bh: defile && h ? h : 300, rayon: d0.rayon || 0, gap: d0.gap == null ? 12 : d0.gap, couleur: BLANC }, defile ? { def: true, pts: true } : {}, defile && d0.auto !== false && d0.mode === "diapo" ? { auto: d0.duree || 5 } : {}, garde);
      rendu(); valide(); choisit(trouve(cleAjout(a)) || null); dit("Chaque image est maintenant un bloc : on y pose du texte, un bouton, un formulaire… ⌘Z pour revenir."); return;
    }
    a.type = type; a.data = Object.assign(NEUFS[type](), type === "onglets" ? { ac: C.a() } : { [type === "accordeon" ? "tf" : "fond"]: C.t(8) }, garde);
    if (type === "blocs") a.data.cols = Math.min(3, Math.max(1, entrees(d0).length)); rendu(); valide(); choisit(trouve(cleAjout(a)) || null); dit(`C'est maintenant ${type === "onglets" ? "des onglets" : type === "accordeon" ? "un accordéon" : "des blocs"}, avec le même contenu. ⌘Z pour revenir.`);
  }

  /* ---------- les vignettes : le module lui-même, en petit ---------- */
  const faites = new Map(), LARGE = { onglets: 410, accordeon: 340, blocs: 460, galerie: 420, tableau: 400 };
  const court = (t, n) => { t = String(t || "").trim(); return t.length > n ? t.slice(0, n - 1).trim() + "…" : t; };
  function exemple(type, d) {         // ses vrais titres, trois au plus, un peu de texte
    const l = entrees(d).slice(0, 3), noms = ["Un", "Deux", "Trois"]; while (l.length < 3) l.push({});
    if (type === "galerie") { const ph = entrees(d).filter(x => x.src), s = (site.photos || []).filter(p => /-900\./.test(p)).map(p => ({ src: "../photos/" + p })); return ph.concat(s, Exemples.images(7).map(src => ({ src }))).slice(0, 7).map(x => ({ src: x.src, cad: x.cad, legende: "" })); }
    return l.map((x, i) => Object.assign({ t: court(x.t, 9) || noms[i], texte: "<p>Un peu de texte, pour voir l'allure de ce style.</p>" }, x.img ? { img: x.img } : {}, x.ic ? { ic: x.ic } : {}, type === "accordeon" && !i ? { ouvert: true } : {}));
  }
  function peintVignette(h, type, st, a, C) {
    const d1 = type === "tableau" ? { cases: TableauPlus.grille(a.data || {}).slice(0, 4).map(l => l.slice(0, 3).map(x => ({ texte: esc(court(brut(x.texte), 9)) }))) } : { items: exemple(type, a.data || {}) }, d = donnees(type, st, Object.assign({}, a.data, d1), C); ["pousse", "auto", "haut", "hp", "cher", "max", "colle", "col"].forEach(k => delete d[k]);
    const cle = JSON.stringify([type, st.id, d]); let t = faites.get(cle);
    if (!t) { let css = ""; const x = { id: "vignette", dans: "body", type, data: d }; try { const o = compile({}, [x], {}, [], []); css = o.css.split("html:not(#_):not(#_) ").join("").replace(/@media \(max-width:[^{]*\{(?:[^{}]*\{[^{}]*\})*\}/g, ""); t = `<style>${css}
:host{display:block;position:relative;overflow:hidden}mep-a{position:absolute!important;left:14px!important;top:14px!important;display:block!important;width:${LARGE[type]}px!important;${type === "galerie" && GaleriePlus.cadre(d) ? "height:262px!important;" : ""}transform-origin:0 0!important;transform:scale(var(--k,.3));margin:0!important;font:16px/1.4 system-ui,sans-serif;color:${C.t()}}button{font:inherit;border:0}</style><mep-a data-id="vignette" data-mep-a>${ELEMENTS[type].html(d, {})}</mep-a>`; } catch (e) { console.warn("vignette", st.id, e); t = " "; } if (faites.size > 200) faites.clear(); faites.set(cle, t); }
    const r = h.shadowRoot || h.attachShadow({ mode: "open" }); r.innerHTML = t; const m = r.querySelector("mep-a"); if (!m) return;
    m.style.setProperty("--k", (h.clientWidth - 20) / LARGE[type]); m.style.setProperty("left", "10px", "important"); m.querySelectorAll(".mepw").forEach(x => x.classList.add("mepw-js"));
    m.querySelectorAll("button,a,summary,input").forEach(x => { x.tabIndex = -1; }); if (type === "onglets") OngletsPlus.pose(m.firstElementChild); if (type === "galerie") GaleriePlus.pose(m.firstElementChild);
  }
  let oeil = null;
  function volet(a) {
    const l = a && STYLES_MODULES[a.type]; if (!l) return ""; const f = couleurs(sel).f();
    return groupe("w-styles", "Styles tout faits", `<div class="mst">${l.map(s => `<button type="button" data-mst="${s.id}" title="${esc(s.n)}"><span class="mst-v" style="background:${esc(f)}"></span><small>${esc(s.n)}</small></button>`).join("")}</div>
      <p class="petit">Un clic change toute l'allure et garde le contenu. Tout se règle encore ensuite, plus bas.</p>
      ${TRANSFORME[a.type] ? `${sous("Le même contenu, autrement")}<div class="outils">${Object.keys(TRANSFORME).filter(t => t !== a.type).map(t => `<button type="button" data-mtr="${t}">En ${TRANSFORME[t].toLowerCase()}</button>`).join("")}</div>` : ""}`, true);
  }
  function branche() {
    panneau.querySelectorAll("[data-mst]").forEach(b => b.addEventListener("click", () => applique(b.dataset.mst))); panneau.querySelectorAll("[data-mtr]").forEach(b => b.addEventListener("click", () => transforme(b.dataset.mtr)));
    if (oeil) { oeil.disconnect(); oeil = null; } const l = [...panneau.querySelectorAll(".mst-v")]; if (!l.length) return;
    const a = ajout_(), C = couleurs(sel); oeil = new IntersectionObserver(es => es.forEach(x => { if (!x.isIntersecting || x.target.shadowRoot) return; const st = a && styleDe(a.type, x.target.parentElement.dataset.mst); if (st) peintVignette(x.target, a.type, st, a, C); }), { rootMargin: "200px" });
    l.forEach(h => oeil.observe(h));
  }
  return { applique, transforme, donnees, couleurs, volet, branche, styleDe, GARDE, TRANSFORME };
})();
