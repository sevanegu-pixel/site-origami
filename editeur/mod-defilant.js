/* Origami Atelier : ce que le bandeau défilant sait faire en plus. Un bandeau simple garde sa page d'avant (elements.js) ; sinon :
     items  à la place du texte : { t } des mots, { ic } un symbole, { im } une image ou un logo ; href, un lien        ih  la hauteur des images et des symboles
     lg     plusieurs lignes ; alt (non)  une sur deux va dans l'autre sens ; dv  elles ne vont pas à la même vitesse ; lgap  leur écart        vert  il monte ou il descend (va : aligné où)
     ct     les mots en contour : tout, un (un sur deux), ligne (une ligne sur deux) ; ce  son épaisseur        bf  les bords se fondent (%)
     mv     page : il avance quand la page défile ; elan : il va plus vite quand la page défile
   Le script : vivant.js, defilant. */
"use strict";
const DefilantPlus = (() => {
  const dans = (l, v) => l.includes(v) ? v : "", mot = v => String(v || "").trim(), lg = d => bornes(d.lg, 1, 8, 1), ct = d => dans(["tout", "un", "ligne"], d.ct), mv = d => dans(["page", "elan"], d.mv), garni = d => (d.items || []).filter(x => x && (mot(x.t) || x.ic || x.im));
  const plus = d => !!(Array.isArray(d.items) || lg(d) > 1 || d.vert || ct(d) || d.bf > 0 || mv(d));
  function html(d) {
    const l = Array.isArray(d.items) ? garni(d) : String(d.texte || "").split("\n").map(mot).filter(Boolean).map(t => ({ t })); if (!l.length) return absent("Bandeau défilant : ajouter des mots, un symbole ou une image dans le volet de droite");
    const un = x => { const c = x.im ? `<img src="${esc(adresse(x.im))}" alt="${esc(x.alt || "")}">` : (x.ic ? signeMenu(x.ic) : "") + esc(mot(x.t)); return `<em${x.im || (x.ic && !mot(x.t)) ? ' class="i"' : ""}>${mot(x.href) ? `<a href="${esc(adresse(x.href))}"${/^(https?:)?\/\//.test(x.href) ? ' target="_blank" rel="noopener"' : ""}>${c}</a>` : c}</em>`; }, sep = d.sep ? `<i aria-hidden="true">${esc(d.sep)}</i>` : "", n = lg(d), v0 = bornes(d.vitesse, 5, 600, 60);
    const rang = k => { const t = l.slice(k % l.length).concat(l.slice(0, k % l.length)), u = c => `<span${c || k ? ' aria-hidden="true"' : ""}>${t.map(x => un(x) + sep).join("")}</span>`; return `<div class="mepw-def-p"${n > 1 && d.alt !== false && k % 2 ? " data-r" : ""}${d.dv && k ? ` data-v="${Math.round(v0 * [1, .7, 1.35, .85, 1.2, .6, 1.5, .95][k])}"` : ""}>${u(false)}${u(true)}${u(true)}${u(true)}</div>`; };
    return `<div class="mepw mepw-def" data-dp data-v="${v0}"${d.sens === "d" ? ' data-sens="d"' : ""}${d.pause === false ? "" : " data-pause"}${n > 1 ? " data-lg" : ""}${d.vert ? " data-vert" : ""}${attr("data-ct", ct(d))}${d.bf > 0 ? " data-bf" : ""}${attr("data-mv", mv(d))}${st({ "--mw-gap": px(d.gap), "--mw-sc": d.sc, "--mw-ih": px(d.ih), "--mw-lg": px(d.lgap), "--mw-ce": px(d.ce), "--mw-va": d.vert ? ALIGNE[d.va] : null, "--mw-bf": d.bf > 0 ? bornes(d.bf, 1, 50, 10) + "%" : null })}>${Array.from({ length: d.vert ? 1 : n }, (_, k) => rang(k)).join("")}</div>`;
  }
  const R = "mep-a .mepw-def", P_ = ">.mepw-def-p", r = (a, s, x) => `${R}${a}${s}{${x}}`, TRAIT = "-webkit-text-stroke:var(--mw-ce,1.5px) currentColor;-webkit-text-fill-color:transparent;paint-order:stroke", fondu = (s, b) => `linear-gradient(${s},#0000,#000 ${b},#000 calc(100% - ${b}),#0000)`;
  [
    [d => Array.isArray(d.items), r("[data-dp]", P_ + ">span>em", "display:inline-flex;align-items:center;gap:.4em") + r("[data-dp]", P_ + ">span>em>a", "display:inline-flex;align-items:center;gap:.4em;color:inherit;text-decoration:none") + `html:not(.mep-edit) ${R}[data-dp]${P_}>span>em>a:hover{text-decoration:underline;text-underline-offset:.15em}` + r("[data-dp]", P_ + " img", "display:block;height:var(--mw-ih,1.6em);width:auto;max-width:none") + r("[data-dp]", P_ + " .mepw-ic", "display:block;height:var(--mw-ih,1em);width:auto;flex:none") + r("[data-dp]", P_ + " .mepw-ic.g", "font-size:var(--mw-ih,1em);line-height:1")],
    [d => lg(d) > 1 && !d.vert, r("[data-lg]", "", "flex-direction:column;align-items:flex-start;gap:var(--mw-lg,.35em)") + r("[data-lg]", P_ + "[data-r]", "animation-direction:reverse") + r('[data-lg][data-sens="d"]', P_ + "[data-r]", "animation-direction:normal")],
    [d => d.vert, r("[data-vert]", "", "display:block;height:100%;white-space:normal") + r("[data-vert]", P_, "flex-direction:column;width:100%;align-items:var(--mw-va,center);animation-name:mepw-defv") + r("[data-vert]", P_ + ">span", "flex-direction:column;align-items:inherit;padding:0 0 var(--mw-gap,40px)") + "@keyframes mepw-defv{to{transform:translateY(-50%)}}"],
    [d => ct(d) === "tout", r('[data-ct="tout"]', P_ + ">span>em:not(.i)", TRAIT)], [d => ct(d) === "un", r('[data-ct="un"]', P_ + ">span>em:not(.i):nth-of-type(even)", TRAIT)], [d => ct(d) === "ligne", r('[data-ct="ligne"]', P_ + ":nth-child(even)>span>em:not(.i)", TRAIT)],
    [d => d.bf > 0, r("[data-bf]", "", `-webkit-mask-image:${fondu("90deg", "var(--mw-bf,10%)")};mask-image:${fondu("90deg", "var(--mw-bf,10%)")}`) + r("[data-bf][data-vert]", "", `-webkit-mask-image:${fondu("180deg", "var(--mw-bf,10%)")};mask-image:${fondu("180deg", "var(--mw-bf,10%)")}`)],
  ].forEach(x => CSS_SELON.push(["defilant", x[0], x[1]]));
  const FAITS = {
    defCompose: () => { const a = ajout(), d = a.data; d.items = String(d.texte || "").split("\n").map(mot).filter(Boolean).map(t => ({ t })); delete d.texte; finListe(); },
    defTexte: () => { const a = ajout(), d = a.data; d.texte = garni(d).map(x => mot(x.t)).filter(Boolean).join("\n") || "Votre texte défile ici"; delete d.items; finListe(); },
    defImages: () => choisirPhoto((srcs, ms) => { const a = ajout(); srcs.forEach((im, i) => a.data.items.push(Object.assign({ im }, ms && ms[i] && ms[i].f && ms[i].f.alt ? { alt: ms[i].f.alt } : {}))); finListe(); }, true),
  };
  function regle(a, it, k) { if (k !== "vert") return; if (a.data.vert) chaqueGeo(it, g => { if (g.h == null) g.h = 260; }); else chaqueGeo(it, g => { delete g.h; }); }
  function volet(d) {
    const comp = Array.isArray(d.items), n = lg(d);
    return groupe("w-def", "Bandeau défilant", `${comp ? liste("items", d.items, { nom: (x, i) => mot(x.t) || (x.im ? "Image" : x.ic ? "Symbole" : "Mot " + (i + 1)), vignette: x => x.im, corps: (b, x) => (x.im ? "" : champ("Mots", b + ".t", "facultatif", null, true) + champSymbole("Symbole", b + ".ic", x.ic)) + image("Image ou logo", b + ".im", x.im) + (x.im ? champ("Description", b + ".alt", "pour les personnes malvoyantes", null, true) : "") + champ("Lien", b + ".href", "facultatif", null, true), plus: "Ajouter des mots", autres: bouton("defImages", "＋ Des images, des logos…") })
            + num("Hauteur des images et symboles", "a.ih", { min: 8, max: 400, u: "px", aide: "Vide : à la taille du texte" }) + `<div class="outils">${bouton("defTexte", "Revenir au texte simple")}</div>`
          : `${zone("Texte (une phrase par ligne)", "a.texte", { rangs: 3 })}<div class="outils">${bouton("defCompose", "Y mettre des images, des symboles, des liens…")}</div>`}
        ${champ("Signe entre les phrases", "a.sep", "aucun ( ✦ · — ★ )")}${couleur("Couleur du signe", "a.sc")}`, true)
      + groupe("w-defm", "Mouvement", `${segs("Il va", "a.vert", [["", "↔ De côté"], ["1", "↕ En hauteur"]], true)}${segs("Sens", "a.sens", d.vert ? [["g", "⇡ Vers le haut"], ["d", "Vers le bas ⇣"]] : [["g", "⇠ Vers la gauche"], ["d", "Vers la droite ⇢"]])}${d.vert ? segs("Alignement", "a.va", TROIS) : ""}${num("Vitesse", "a.vitesse", { min: 10, max: 400, u: "px/s" })}
        ${choix("Il avance", "a.mv", [["", "Tout seul, toujours"], ["elan", "Tout seul, plus vite quand la page défile"], ["page", "Seulement quand la page défile"]], true)}${mv(d) === "page" ? "" : coche("a.pause", "S'arrêter quand la souris est dessus", true)}`, true)
      + groupe("w-defd", "Allure", `${num("Écart", "a.gap", { min: 0, max: 200, u: "px" })}${d.vert ? "" : num("Lignes", "a.lg", { min: 1, max: 8, ph: 1, re: true }) + (n > 1 ? coche("a.alt", "Une ligne sur deux dans l'autre sens", true) + coche("a.dv", "À des vitesses différentes") + num("Écart des lignes", "a.lgap", { min: -60, max: 120, u: "px" }) : "")}
        ${choix("Mots en contour", "a.ct", [["", "Aucun"], ["tout", "Tous"], ["un", "Un sur deux"]].concat(n > 1 ? [["ligne", "Une ligne sur deux"]] : []), true)}${ct(d) ? num("Épaisseur du contour", "a.ce", { min: 0.5, max: 10, pas: 0.5, u: "px", ph: 1.5 }) : ""}${num("Bords fondus", "a.bf", { min: 0, max: 50, u: "%" })}
        <p class="petit">Police, taille, couleur : groupe « Texte ». Fond : groupe « Fond ». Hauteur de la bande : « Marge intérieure ».</p>`, true);
  }
  return { plus, html, volet, regle, FAITS, garni };
})();
