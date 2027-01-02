/* Origami Atelier : dans la rubrique « Texte », l'effet des lettres, le dessin du trait, la lettrine, les lignes, les listes, les liens, et la mise en
   forme d'un passage. Ce que ces réglages deviennent sur la page : plus-lettres.js, qui en donne aussi la liste. */
"use strict";
/* Un bloc de réglages replié dans sa rubrique : il se déplie d'un clic et reste comme on l'a laissé. Un point dit qu'un réglage y est fait
   (pointsReplis, après chaque changement). id : son nom dans la mémoire du navigateur ; ouvert : déplié tant qu'on n'y a pas touché. */
const REPLIS = (() => { try { return JSON.parse(localStorage.getItem("mep-replis") || "{}"); } catch (e) { return {}; } })();
const repli = (id, titre, corps, ouvert) => corps ? `<details class="repli" data-repli="${id}"${(id in REPLIS ? REPLIS[id] : ouvert) ? " open" : ""}><summary>${titre}<i title="Un réglage est fait ici" hidden>●</i></summary>${corps}</details>` : "";
function pointsReplis() {
  panneau.querySelectorAll("details[data-repli]").forEach(d => { d.querySelector("summary>i").hidden = ![...d.querySelectorAll("[data-k],button.on[data-act]")].some(i => !i.dataset.k || plein(lire(i.dataset.k)) || lire(i.dataset.k) === false); });
}
panneau.addEventListener("change", () => pointsReplis());
function brancheReplis() {
  panneau.querySelectorAll("details[data-repli]>summary").forEach(s => s.addEventListener("click", () => { const d = s.parentElement; REPLIS[d.dataset.repli] = !d.open; try { localStorage.setItem("mep-replis", JSON.stringify(REPLIS)); } catch (e) {} }));
}
const Ecriture = (() => {
  const gras = [["", "Comme le texte"]].concat(GRAISSES_TEXTE);
  function vu() {                       // l'effet de l'objet choisi, tel que le volet le montre : au survol, celui du survol, complété par celui de tous les jours si c'est le même
    const c = (P.el[sel] || {}).c || {}, n = c.lt || {}, q = svRegle() ? (c[svCle()] || {}).lt : null;
    return !q ? n : q.t && q.t !== n.t ? q : Object.assign({}, n, q);
  }
  const vignette = k => { const E = effetLettres({ t: k }, 1.5); return [E.o && `text-shadow:${E.o}`, E.e && `-webkit-text-stroke:${E.e}`, E.creux && "-webkit-text-fill-color:transparent", E.deco].filter(Boolean).join(";").replace(/!important/g, ""); };
  const NOTES = { neon: "Se voit mieux avec des lettres claires sur un fond sombre.", tube: "Se voit mieux sur un fond sombre ; le tube a la couleur des lettres, sauf choix contraire.", feu: "Se voit mieux sur un fond sombre.",
    grave: "Se voit mieux quand les lettres ont presque la couleur du fond.", surligne: "Le surligneur prend la place du trait (souligné, barré).", marqueur: "Le marqueur prend la place du trait (souligné, barré)." };
  const COURT = { longue: "Longue", tube: "Tube", double: "Double" };      // les noms trop longs pour leur vignette
  function effets(c) {                  // les vignettes, puis les réglages de l'effet choisi
    const lt = vu(), E = LETTRES[lt.t], degLettres = !!(c.bgtexte && c.deg && c.deg.c1);
    return `<div class="lt-choix"><button data-k="c.lt.t" data-v="non" data-re="1" title="Aucun effet"><b>Ag</b><span>Aucun</span></button>${Object.keys(LETTRES).map(k => `<button data-k="c.lt.t" data-v="${k}" data-re="1" title="${esc(LETTRES[k][0])}"><b style="${esc(vignette(k))}">Ag</b><span>${esc(COURT[k] || LETTRES[k][0])}</span></button>`).join("")}<button data-act="lettresDegrade" class="${degLettres ? "on" : ""}" title="Un dégradé dans les lettres"><b class="lt-deg">Ag</b><span>Dégradé</span></button></div>`
      + (E ? Object.keys(E[1]).map(q => { const [nom, min, max, pas, d, u] = E[1][q]; return num(nom, "c.lt." + q, { min, max, pas, u, ph: d, aide: u === "%" && lt.t !== "neon" ? "En % de la taille des lettres : l'effet garde ses proportions à l'ordinateur et au téléphone" : undefined }); }).join("")
        + Object.keys(E[2]).map(q => couleur(E[2][q][0], "c.lt." + q)).join("") + (NOTES[lt.t] ? `<p class="petit">${NOTES[lt.t]}</p>` : "")
        + (c.bgtexte && E[3] && effetLettres(lt).o ? `<p class="petit">Les lettres laissent déjà voir un fond (rubrique « Fond ») : l'ombre de cet effet passe devant lui.</p>` : "") : "")
      + (degLettres ? `<div class="outils">${bouton("degradeOuvre", "Modifier le dégradé…")}${bouton("lettresDegrade", "Retirer le dégradé")}</div>` : `<p class="petit">Une photo ou des textures dans les lettres : rubrique « Fond », tout en bas.</p>`);
  }
  function trait(c, O) {                // le dessin du trait, quand il y en a un
    const d = c.deco || (O && O.deco); if (!d || d === "none") return "";
    return choix("Dessin du trait", "c.dt.s", [["", "Plein"], ["dashed", "Tirets"], ["dotted", "Points"], ["double", "Double"], ["wavy", "Ondulé"]])
      + num("Son épaisseur", "c.dt.e", { min: 0.5, max: 30, pas: 0.5, u: "px" }) + (d === "underline" ? num("Sa distance", "c.dt.d", { min: -20, max: 40, pas: 0.5, u: "px" }) : "")
      + couleur("Sa couleur", "c.dt.c") + (d === "underline" ? coche("c.dt.i", "S'interrompt autour des lettres qui descendent (g, p, q)", true) : "");
  }
  /* x : { e, a, G, c, cs, contient, corps } : l'élément, l'ajout, sa sorte, son allure, son style calculé, zone qui contient des textes, toute la page */
  function suite(x) {
    const { e, a, G, c, cs, contient, corps } = x, texteSeul = G === "texte", bloc = !corps && (texteSeul || contient) && (a ? a.type === "texte" : /^(block|list-item|inline-block|flow-root|table-cell)$/.test(cs.display));
    const lettrine = +(c.lett || {}).n > 1, dedans = q => !!(e.matches(q) || e.querySelector(q.split(",").map(y => y + ":not(mep-c *)").join(",")));
    const ul = !corps && (texteSeul || contient) && dedans("ul"), ol = !corps && (texteSeul || contient) && dedans("ol"), li = !corps && e.tagName === "LI", liens = !corps && (texteSeul || contient) && !!e.querySelector("a:not([class])"), paras = a ? a.type === "texte" : !corps && contient && !!e.querySelector("p+p");
    return repli("typo", "Petites capitales, chiffres", choix("Capitales", "c.cap", [["", "D'origine"], ["small-caps", "Petites capitales"], ["all-small-caps", "Petites capitales partout"], ["normal", "Sans petites capitales"]])
        + choix("Chiffres", "c.chif", [["", "D'origine"], ["lining-nums", "Alignés sur les capitales"], ["oldstyle-nums", "À l'ancienne"], ["tabular-nums", "Tous de la même largeur"], ["diagonal-fractions", "Fractions (1/2)"], ["slashed-zero", "Zéro barré"]])
        + choix("Ligatures", "c.lig", [["", "D'origine"], ["common-ligatures discretionary-ligatures", "Toutes, même ornées"], ["none", "Aucune"]]) + `<p class="petit">Selon ce que la police choisie sait faire.</p>`)
      + repli("lignes", "Lignes, coupe des mots, sens", choix("Longueur des lignes", "c.equi", [["", "D'origine"], ["balance", "Égales (pour un titre)"], ["pretty", "Sans mot seul à la fin"]])
        + choix("Coupe des mots", "c.mots", [["", "D'origine"], ["cesure", "Avec un trait d'union"], ["coupe", "N'importe où"], ["jamais", "Jamais"]])
        + (paras ? num("Entre paragraphes", "c.par", { min: 0, max: 100, u: "px" }) : "")
        + (texteSeul ? num("Lignes montrées", "c.lmax", { re: 1, min: 1, max: 20, aide: "Au-delà, le texte s'arrête par « … ». Vide : toutes" }) + numTab("Lignes montrées", "c.lmaxt", ["c.lmax", ""], { re: 1, min: 0, max: 20 }) + num("Lignes montrées, téléphone", "c.lmaxm", { re: 1, min: 0, max: 20, suit: ["c.lmax", ""], aide: "Vide : comme sur ordinateur. 0 : toutes" }) + Objets.suite(c) : "") + (texteSeul && !corps ? Objets.largeur(c, a) : "")
        + (contient ? "" : choix("Sens d'écriture", "c.sensx", [["", "De gauche à droite"]].concat(Object.keys(SENS_TEXTE).map(q => [q, SENS_TEXTE[q][0]])), true)))
      + (bloc ? repli("lettrine", "Lettrine, première ligne", num("Lettrine", "c.lett.n", { min: 1, max: 8, u: "lignes", re: 1, aide: "La première lettre, haute de plusieurs lignes. 1 ou vide : pas de lettrine" })
        + (lettrine ? coche("c.lett.h", "Posée sur la première ligne (elle dépasse en haut)") + num("Écart", "c.lett.m", { min: 0, max: 60, u: "%", ph: 10 }) + couleur("Sa couleur", "c.lett.c") + choix("Sa police", "c.lett.f", [["", "Comme le texte"]].concat(polices())) + choix("Sa graisse", "c.lett.g", gras) : "")
        + sous("Première ligne") + choix("Casse", "c.pl.v", [["", "Comme le texte"], ["pc", "Petites capitales"], ["maj", "Majuscules"]]) + num("Taille", "c.pl.t", { min: 50, max: 250, pas: 5, u: "%", ph: 100 }) + choix("Graisse", "c.pl.g", gras) + couleur("Couleur", "c.pl.c")) : "")
      + (bloc && !Pareils.la() && !svRegle() ? Contour.volet(x) : "")
      + (ul || ol || li ? repli("puces", "Listes", (ul || li ? rang("Puce", `<div class="puces">${Object.keys(PUCES).map(q => `<button data-k="c.puce.t" data-v="${esc(q)}" title="${esc(PUCES[q][0])}">${PUCES[q][1]}</button>`).join("")}</div>`) : "")
        + (ol || li ? choix("Numéros", "c.puce.n", [["", "D'origine"]].concat(Object.keys(NUMEROS).map(q => [q, NUMEROS[q]]))) : "") + couleur("Leur couleur", "c.puce.c") + num("Entre les lignes", "c.puce.e", { min: 0, max: 60, u: "px" }) + num("Retrait", "c.puce.r", { min: 0, max: 120, u: "px" })) : "")
      + (liens ? repli("liens", "Liens de ce texte", couleur("Couleur", "c.lnt.c") + choix("Soulignés", "c.lnt.u", [["", "D'origine"], ["oui", "Toujours"], ["sv", "Au survol seulement"], ["non", "Jamais"]]) + couleur("Au survol", "c.lnt.sv")) : "");
  }
  const polices = () => [...new Set([...doc.fonts].map(f => f.family.replace(/["']/g, "")))].sort().map(q => [`"${q}"`, q]).concat(POLICES_SURES);

  /* ---------- un réglage vient de s'écrire (ecrire, panneau.js) ; avant : sa valeur d'avant ---------- */
  function ecrit(s, chemin, o, v, avant) {
    if (/^c\.(\w+\.)?lt\.t$/.test(chemin)) {      // un autre effet : il repart de ses valeurs à lui, avec les couleurs du thème
      Object.keys(o).forEach(x => { if (x !== "t") delete o[x]; });
      if (v === "non" && (chemin === "c.lt.t" || !(((P.el[s] || {}).c || {}).lt || {}).t)) delete o.t;
      const E = LETTRES[v], e = E && trouve(s), h = e && enHex(win.getComputedStyle(e).color), fonce = /^#[0-9a-f]{6}/i.test(h || "") && [0.3, 0.59, 0.11].reduce((n, x, i) => n + x * parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16), 0) < 110;
      if (E) for (const q in E[2]) { const d = (fonce && E[2][q][2]) || E[2][q][1], x = accentsTheme({ x: d }).x; if (x !== E[2][q][1]) o[q] = x; }
    }
    if (chemin === "c.sensx") tourneCadre(s, avant, v);
  }
  function tourneCadre(s, avant, v) {   // un texte ajouté passe de côté : la largeur de son cadre devient sa hauteur
    const a = ajoutDe(s), e = trouve(s); if (!a || a.type !== "texte" || !avant === !v) return;
    const L = e ? Math.round(e.offsetWidth) : 300, H = e ? Math.round(e.offsetHeight) : 300;
    chaqueGeo(itemDe(s, true), g => {
      if (g.acc === "e" || g.hp) return;
      const w = g.w, h = g.h; delete g.w; delete g.h;
      if (v) { g.h = w != null ? w : L; if (h != null) g.w = h; } else { g.w = h != null ? h : H; if (w != null) g.h = w; }
    });
  }
  function depart(k) {                  // la valeur de départ d'un réglage de l'effet choisi : sa case la montre tant qu'on n'y a pas touché (valeurOrigine, origine.js)
    const m = /^c\.(?:\w+\.)?lt\.(\w+)$/.exec(k), E = m && sel && LETTRES[vu().t]; if (!E) return undefined;
    if (E[1][m[1]]) return E[1][m[1]][4];
    const e = E[2][m[1]] && trouve(sel); return e ? E[2][m[1]][1] || hexRgb(win.getComputedStyle(e).color) || undefined : undefined;
  }

  /* ---------- le passage choisi dans le texte qu'on écrit ---------- */
  const passage = () => `<div class="riche passage"><select data-pa="police" title="La police du passage choisi"><option value="">Police…</option><option value="inherit">Comme le reste</option>${polices().map(q => `<option value="${esc(q[0])}">${esc(q[1])}</option>`).join("")}</select>
      <input type="number" data-pa="taille" min="20" max="600" step="5" placeholder="100" title="La taille du passage choisi, en % de celle du texte"><span class="petit">%</span>
      <input type="color" data-pa="surligne" value="#ffe14d" title="Surligner le passage choisi"><button data-pa="sans" title="Retirer le surligneur du passage">⌫</button></div>
    <div class="riche"><button data-riche="justifyLeft" title="Ce paragraphe à gauche">⇤</button><button data-riche="justifyCenter" title="Ce paragraphe au centre">↔</button><button data-riche="justifyRight" title="Ce paragraphe à droite">⇥</button><button data-riche="justifyFull" title="Ce paragraphe justifié">≡</button><button data-riche="indent" title="Rentrer ce paragraphe">⇢</button><button data-riche="outdent" title="Ressortir ce paragraphe">⇠</button></div>`;
  const commande = (nom, v) => { doc.execCommand("styleWithCSS", false, true); doc.execCommand(nom, false, v); };
  function taille(pct) {                // le navigateur ne connaît que sept tailles : la plus grande est posée, puis remplacée par la bonne, comptée en parts de celle du texte
    commande("fontSize", "7");
    const mesure = x => parseFloat(win.getComputedStyle(x).fontSize) || 16, base = mesure(enTexte);
    enTexte.querySelectorAll("[style*=font-size],font[size]").forEach(x => {
      if (!/xxx-large$/.test(x.style.fontSize) && x.getAttribute("size") !== "7") return;
      x.removeAttribute("size"); const k = +(pct / 100 * base / mesure(x.parentElement)).toFixed(3);
      if (k === 1) { x.style.removeProperty("font-size"); if (!x.getAttribute("style")) x.removeAttribute("style"); } else x.style.fontSize = k + "em";
    });
  }
  function branche(garde, reprend) {    // garde : retient le passage choisi ; reprend : le remet en main (branchePanneau, panneau.js)
    panneau.querySelectorAll("[data-pa]").forEach(i => {
      i.addEventListener("mousedown", garde); i.addEventListener("focus", garde);
      const q = i.dataset.pa;
      if (q === "sans") { i.onmousedown = ev => ev.preventDefault(); i.onclick = () => { if (reprend()) commande("hiliteColor", "transparent"); }; return; }
      i.onkeydown = ev => ev.stopPropagation();
      i.onchange = () => {
        const v = i.value; if (v === "" || !reprend()) return;
        if (q === "police") { commande("fontName", v); i.value = ""; }
        else if (q === "taille") taille(Math.max(20, Math.min(600, +v || 100)));
        else commande("hiliteColor", v);
      };
    });
  }
  const FAITS = {
    lettresDegrade: () => {             // un dégradé dans les lettres, ou plus
      const c = vueSurvol((P.el[sel] || {}).c || {}), la = !!(c.bgtexte && c.deg && c.deg.c1);
      if (la) { ecrire("c.bgtexte", undefined); Object.keys(c.deg).forEach(k => ecrire("c.deg." + k, undefined)); rendu(); valide(); peint(); return; }
      if (!(c.deg && c.deg.c1)) { const d = accentsTheme({ c1: "#9781ff", c2: "#ed11ff" }); ecrire("c.deg.c1", d.c1); ecrire("c.deg.c2", d.c2); ecrire("c.deg.a", 90); }
      ecrire("c.bgtexte", true); rendu(); valide(); peint();
    },
  };
  return { effets, trait, suite, ecrit, depart, passage, branche, vu, FAITS };
})();
