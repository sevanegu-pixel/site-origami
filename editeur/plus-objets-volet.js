/* Origami Atelier : dans le volet de droite, la bulle qui vient quand la souris passe sur un objet (c.inf), « Lire la suite » (c.sui) et le texte à la largeur de
   son cadre (c.lgr). Ce qu'ils font chez le visiteur : plus-objets.js, à qui plusDe() dit ce que chaque objet a. */
"use strict";
const aBulle = c => !!(c && c.inf && (String(c.inf.t || "").trim() || c.inf.im)), aSuite = c => !!(c && c.sui && c.sui.on && (+c.lmax > 0 || +c.lmaxt > 0 || +c.lmaxm > 0)), aLargeur = c => !!(c && c.lgr && c.lgr.m);
const sansVides = o => { const r = {}; Object.keys(o).forEach(k => { if (o[k] != null && o[k] !== "" && o[k] !== false) r[k] = o[k]; }); return r; };
function plusDe(c) {                  // pour plus-objets.js : ce que cet objet a en plus ; rien : null
  const r = {}; if (aBulle(c)) r.b = sansVides(c.inf); if (aSuite(c)) { r.su = sansVides(c.sui); delete r.su.on; } if (aLargeur(c)) { r.la = sansVides({ l: c.lgr.m === "l" ? 1 : 0, min: c.lgr.min, max: c.lgr.max }); if (!r.la.l) delete r.la.l; } if (aFormeTexte(c)) r.cf = 1;
  return Object.keys(r).length ? r : null;
}
const Objets = (() => {
  const petit = t => `<p class="petit">${t}</p>`, ecrit = (k, v, ph, rows) => `<textarea data-k="${k}" rows="${rows || 3}" placeholder="${esc(ph || "")}">${esc(v || "")}</textarea>`;
  const BULLES = { nuit: ["Nuit", {}], papier: ["Papier", { bg: "#fffdf5", c: "#1c1830" }], lavande: ["Lavande", { bg: "#9781ff", c: "#0b0a10" }], contour: ["Contour", { bg: "#0b0a10", c: "#ffffff", bd: "#9781ff" }], note: ["Note", { bg: "#ffe14d", c: "#1c1830", r: 2, n: true }], rose: ["Rose", { bg: "#ed11ff", c: "#ffffff", r: 20 }] }, LOOK = ["bg", "c", "bd", "r", "n"];
  const pareil = (a, b) => LOOK.every(k => (a[k] || "") === (b[k] || ""));
  function bulle(c) {
    const x = c.inf || {}, la = aBulle(c), q = "c.inf.";
    return rang("Texte", ecrit(q + "t", x.t, "Ce qu'elle dit")) + rang("Image", `<div class="outils">${bouton("bulleImage", x.im ? "Changer…" : "Choisir une image…")}${x.im ? bouton("bulleSansImage", "Retirer") : ""}</div>`)
      + (!la ? petit("Une petite bulle vient quand la souris passe sur l'objet ; au doigt, quand on le touche.") : (x.im ? num("Hauteur de l'image", q + "hi", { min: 40, max: 400, u: "px", ph: 140 }) : "")
        + Allure.tuiles("bulleAllure", Object.keys(BULLES).map(k => { const B = BULLES[k][1]; return [k, BULLES[k][0], `<b><i class="bul-v" style="background:${B.bg || "#14121c"};color:${B.c || "#fff"};border:${B.bd ? "1.5px solid " + B.bd : "1px solid #ffffff22"};border-radius:${B.r == null ? 6 : Math.min(B.r, 12)}px">Aa</i></b>`]; }), Object.keys(BULLES).find(k => pareil(BULLES[k][1], x)) || "")
        + choix("Elle vient", q + "ou", [["", "Au-dessus"], ["b", "En dessous"], ["g", "À gauche"], ["d", "À droite"]]) + couleur("Fond", q + "bg") + couleur("Écriture", q + "c") + couleur("Contour", q + "bd") + num("Taille", q + "fs", { min: 9, max: 40, u: "px", ph: 15 }) + num("Largeur, au plus", q + "l", { min: 80, max: 600, pas: 10, u: "px", ph: 260 }) + num("Arrondi", q + "r", { min: 0, max: 40, u: "px", ph: 8 }) + coche(q + "n", "Sans pointe")
        + coche(q + "cl", "Au clic seulement, et elle reste ouverte") + (x.cl ? "" : num("Après", q + "dl", { min: 0, max: 2000, pas: 50, u: "ms", ph: 120, aide: "Le temps que la souris doit rester avant qu'elle vienne" }))
        + `<div class="outils">${bouton("bulleVoir", "▶ La voir")}${bouton("bulleRetire", "Retirer la bulle")}</div>`);
  }
  function suite(c) {                  // sous « Lignes montrées »
    if (!(+c.lmax > 0 || +c.lmaxt > 0 || +c.lmaxm > 0)) return ""; const x = c.sui || {}, q = "c.sui.";
    return coche(q + "on", "Un bouton pour lire la suite") + (!x.on ? "" : champ("Il dit", q + "t", "Lire la suite") + coche(q + "u", "Il s'en va une fois le texte déplié") + (x.u ? "" : champ("Puis", q + "f", "Réduire")) + couleur("Sa couleur", q + "c") + coche(q + "n", "Sans trait dessous") + coche(q + "fd", "Les dernières lignes s'effacent") + petit("Sur la page, ce qui est sous le texte descend pour lui faire de la place."));
  }
  const largeur = (c, a) => choix("À la largeur du cadre", "c.lgr.m", [["", "Non"], ["1", "Le texte d'un seul bloc"], ["l", "Chaque ligne à sa taille"]], true) + (aLargeur(c) ? num("Pas plus petit que", "c.lgr.min", { min: 4, max: 200, u: "px" }) + num("Pas plus grand que", "c.lgr.max", { min: 10, max: 800, u: "px" }) + petit("Les lettres grandissent ou rétrécissent avec le cadre, sur chaque écran : la case « Taille » ne compte plus." + (c.lgr.m === "l" ? " Une ligne : ce que sépare la touche Entrée." : "")) : "");
  /* « Chaque ligne à sa taille » veut une ligne par bloc : « un<br>deux » devient deux blocs. Ce qui est déjà en blocs ne change pas. */
  function enLignes(h) {
    const d = document.createElement("div"), r = []; d.innerHTML = h || ""; let l = null; const neuf = () => { l = document.createElement("div"); r.push(l); };
    [...d.childNodes].forEach(n => { if (n.nodeName === "BR") { if (!l) neuf(); l = null; } else if (/^(DIV|P|H[1-6]|UL|OL|BLOCKQUOTE)$/.test(n.nodeName)) { r.push(n); l = null; } else if (l || n.nodeType !== 3 || n.nodeValue.trim()) { if (!l) neuf(); l.appendChild(n); } });
    return r.length > 1 ? r.map(n => n.outerHTML).join("") : h;
  }
  function suit(s, chemin, v) {        // une case vient de changer (ecrire, panneau.js)
    const c = (P.el[s] || {}).c, a = ajoutDe(s); if (!c) return;
    if (chemin === "c.lgr.m") { if (v === undefined) delete c.lgr; else if (v === "l" && a && a.data && a.data.html) a.data.html = enLignes(a.data.html); }
    if (chemin === "c.sui.on" && !v) delete c.sui; if (c.inf && !aBulle(c) && !Object.keys(sansVides(c.inf)).some(k => k !== "t")) delete c.inf;
  }
  let fin = 0;
  function voir(tient) { const e = sel && trouve(sel), c = (P.el[sel] || {}).c, M = doc && doc.__meppO; if (!e || !M || !M.montreBulle) return; M.oteBulle(); if (!aBulle(c)) return; M.montreBulle(e, c.inf); clearTimeout(fin); fin = setTimeout(() => { if (doc && doc.__meppO) doc.__meppO.oteBulle(); }, tient || 2500); }
  function branche() {
    const g = panneau.querySelector('[data-g="infobulle"]'); if (!g) return; const t = g.querySelector("textarea"); if (t) t.addEventListener("change", () => peint());
    g.addEventListener("input", () => setTimeout(voir, 30)); g.addEventListener("change", () => setTimeout(voir, 60));
  }
  const fini = () => { rendu(); valide(); peint(); }, chaque = f => { (sels.length ? sels : [sel]).forEach(s => { const c = itemDe(s, true).c; c.inf = c.inf || {}; f(c.inf); if (!aBulle(c)) delete c.inf; }); fini(); setTimeout(voir, 60); };
  const FAITS = {
    bulleImage: () => choisirPhoto(src => chaque(x => { x.im = src; })), bulleSansImage: () => chaque(x => { delete x.im; delete x.hi; }), bulleVoir: () => voir(4000), bulleRetire: () => chaque(x => { Object.keys(x).forEach(k => delete x[k]); }),
    bulleAllure: ev => { const B = BULLES[ev.currentTarget.dataset.v][1]; chaque(x => { LOOK.forEach(k => delete x[k]); Object.assign(x, B); }); },
  };
  return { bulle, suite, largeur, suit, branche, enLignes, FAITS, BULLES };
})();
