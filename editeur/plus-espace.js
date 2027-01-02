/* Origami Atelier : la place et l'affichage d'un objet, de plus. Partie moteur (compile et declGeo, moteur.js, les appellent), puis le volet (module Espace).
     g.r3x, g.r3y     basculé en arrière, tourné sur le côté, en 3D (degrés) ; g.r3p : la profondeur (px, 900) ; g.r3o : sa charnière (g, d, h, b ; rien : au milieu)
     c.sv.r3          au survol : « droit » (il se redresse), « plus » (il penche davantage), « volte » (un tour complet)
     g.mnw, mxw, mnh, mxh   largeur et hauteur à ne pas dépasser (un élément du site, qui s'adapte à la place)
     c.qd             quand il se montre : { de, a : deux dates ; tz ; j : jours de la semaine (1 à 7) ; h1, h2 : heures ; inv : il se cache au lieu de se montrer ;
                      ap : secondes ; df : part de la page descendue ; vi : 1 première visite, 2 les suivantes ; sy : appareils ; lg : langues ; g : sa place reste vide ;
                      cl : caché jusqu'à un clic (plus-clics.js) ; ar : comment il arrive ; dr : en combien de temps }
     c.dcur           le curseur de la souris dessiné : { n : symbole, c, t : taille en px, o : le point qui clique }      c.trav : la souris passe à travers
     c.nosel          le texte ne se sélectionne pas, l'image ne s'attrape pas                     c.pasimp : ne s'imprime pas
   Ce qui demande un script chez le visiteur (c.qd) est dans plus-vivant.js. */
"use strict";
const A3D = g => !!(g && (+g.r3x || +g.r3y));
const CHARNIERES = { g: [-50, 0], d: [50, 0], h: [0, -50], b: [0, 50] };
function decl3d(g, dx, dy) {          // la transformation en 3D ; dx, dy : des degrés en plus (au survol)
  const x = (+g.r3x || 0) + (dx || 0), y = (+g.r3y || 0) + (dy || 0), c = CHARNIERES[g.r3o], t = k => `translate(${c[0] * k}%,${c[1] * k}%)`;
  return `perspective(${Math.max(100, +g.r3p || 900)}px) ${c ? t(1) + " " : ""}rotateX(${+x.toFixed(2)}deg) rotateY(${+y.toFixed(2)}deg)${c ? " " + t(-1) : ""}`;
}
/* Toute la transformation d'un objet, sur un appareil : sa place au bord (séparateur), la 3D, l'inclinaison, le zoom d'une image. */
function transfoGeo(g, it, loupe, dx, dy) {
  const pied = g.pied && !FIXES[g.fixe], l = []; if (pied) l.push("translateY(-100%)"); if (A3D(g) || dx || dy) l.push(decl3d(g, dx, dy)); if (g.incx || g.incy) l.push(`skew(${g.incx || 0}deg,${g.incy || 0}deg)`);
  return l.length ? l.join(" ") + (loupe ? " " + transfoZoom(it.c) : "") : "";
}
function declLimites(g) {             // ses tailles limites
  let r = ""; if (g.mnw != null) r += `min-width:${g.mnw}px` + I; if (g.mxw != null) r += `max-width:${g.mxw}px` + I; if (g.mxh != null) r += `max-height:${g.mxh}px` + I; return r;
}
const tourneAuSurvol = c => !!(c && c.sv && SURVOLS_3D[c.sv.r3]);      // en tournant, il se dérobe sous la souris : plus-vivant.js le tient pour survolé tant qu'elle est à sa place du départ
const SURVOLS_3D = { droit: "Il se redresse", plus: "Il penche davantage", volte: "Il fait un tour complet", porte: "Il s'ouvre comme une porte" };
const DECLENCHEURS = ["de", "a", "j", "h1", "h2", "ap", "df", "vi", "sy", "lg", "cl"];
const aQuand = c => !!(c && c.qd && DECLENCHEURS.some(k => plein(c.qd[k]))), aMoment = c => aQuand(c) || !!(c && c.qd && (c.qd.ar || c.qd.dr != null));      // aMoment : il a des conditions, ou une façon à lui d'arriver quand un clic le montre
function cssEspace(s, it, c, L, sur) {
  let r = "";
  if (tourneAuSurvol(c)) L.forEach(x => {
    const g = x.g || {}, m = c.sv.r3, loupe = !!(it.c && zoomImage(it.c) && !estAjout(s)), dx = m === "droit" ? -(+g.r3x || 0) : m === "plus" ? (+g.r3x || 0) * 0.8 : 0, dy = m === "droit" ? -(+g.r3y || 0) : m === "plus" ? (+g.r3y || 0) * 0.8 : m === "volte" ? 360 : m === "porte" ? (g.r3o === "d" ? 1 : -1) * 55 : 0;
    const G = m === "porte" && !g.r3o ? Object.assign({}, g, { r3o: "g" }) : g, nu = transfoGeo(G, it, loupe, 0, 0) || decl3d(G, 0, 0) + (loupe ? " " + transfoZoom(it.c) : ""); if (m === "droit" && !A3D(g)) return;
    if (!A3D(G)) sur[x.ou] += `${s}${x.sel}{transform:${nu}${I}}`;      // de quoi partir : les deux transformations ont les mêmes étapes, le passage est donc en 3D
    sur[x.ou] += `html:not(.mep-edit) ${s}${x.sel}:hover,html:not(.mep-edit) ${s}${x.sel}.mepp-tenu{transform:${transfoGeo(G, it, loupe, dx, dy) || nu}${I}}`;
  });
  if (c.dcur && c.dcur.n) { const u = curseurDessine(c.dcur); if (u) r += `${s},${s} *{cursor:${u}${I}}`; } else if (c.curseur && !estAjout(s)) r += `${s} a,${s} button{cursor:inherit${I}}`;
  if (c.trav) r += `html:not(.mep-edit) ${s},html:not(.mep-edit) ${s} *{pointer-events:none${I}}`;
  if (c.nosel) r += `html:not(.mep-edit) ${s},html:not(.mep-edit) ${s} *{-webkit-user-select:none${I}user-select:none${I}-webkit-user-drag:none${I}-webkit-touch-callout:none${I}}`;
  if (c.pasimp) r += `@media print{${s}{display:none${I}}}`;
  if (aMoment(c)) r += `${aQuand(c) ? `@media (scripting:enabled){html:not(.mep-edit):not([data-mepp-q]) ${s}{visibility:hidden${I}}}` : ""}html:not(.mep-edit) ${s}.mepp-cache{${c.qd.g ? "visibility:hidden" : "display:none"}${I}}`;      // jusqu'à ce que plus-vivant.js ait décidé, rien ne clignote
  return r;
}
const tailleCurseur = x => Math.max(12, Math.min(96, +x.t || 32));
function curseurDessine(x) {          // un symbole en guise de curseur, avec un liseré qui le détache de tout fond ; un navigateur refuse au-delà de 128 px
  const T = tailleCurseur(x), h = typeof x.n === "string" && !PICTOS[x.n] ? "" : picto(x.n, "x"); if (!h) return ""; const coul = teinteNue(x.c || "#ffffff").c, rvb = (/^#[0-9a-f]{6}/i.test(coul) ? [1, 3, 5].map(i => parseInt(coul.slice(i, i + 2), 16)) : (coul.match(/[\d.]+/g) || [255, 255, 255]).map(Number)), clair = 0.3 * rvb[0] + 0.59 * rvb[1] + 0.11 * rvb[2] > 110 ? "#0b0a10" : "#ffffff";
  const vb = (/viewBox="([^"]*)"/.exec(h) || [0, "0 0 24 24"])[1].trim().split(/\s+/).map(Number), int = h.replace(/^<svg [^>]*>|<\/svg>$/g, ""), tete = /^<svg ([^>]*)>/.exec(h)[1].replace(/(^|\s)(class|aria-hidden|width|height|viewBox|xmlns)="[^"]*"/g, "").trim(), m = Math.max(vb[2], vb[3]) * 0.09, q = (k, plus) => `<g ${tete} color="${k}"${plus || ""}>${int.replace(/currentColor/g, k)}</g>`.replace(/currentColor/g, k);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${T}" height="${T}" viewBox="${vb[0] - m} ${vb[1] - m} ${vb[2] + 2 * m} ${vb[3] + 2 * m}"><g style="filter:drop-shadow(0 0 ${(m * 0.45).toFixed(2)}px ${clair}) drop-shadow(0 0 ${(m * 0.3).toFixed(2)}px ${clair})">${q(coul)}</g></svg>`, [ox, oy] = { hg: [3, 3], h: [T / 2, 2] }[x.o] || [T / 2, T / 2];
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, "%27").replace(/\(/g, "%28").replace(/\)/g, "%29")}") ${Math.round(ox)} ${Math.round(oy)},auto`;
}

/* ---------- le volet ---------- */
const Espace = (() => {
  const fini = () => { rendu(); valide(); peint(); }, petit = t => `<p class="petit">${t}</p>`, cibles = () => sels.length ? sels : [sel];
  /* ----- en 3D ----- */
  const POSES = {                      // [nom, r3x, r3y, charnière, profondeur]
    non: ["À plat"], gauche: ["Tourné à gauche", 0, 28], droite: ["Tourné à droite", 0, -28], arriere: ["Basculé en arrière", 32, 0], avant: ["Basculé en avant", -32, 0], livreg: ["Page de gauche", 0, 42, "d", 700], livred: ["Page de droite", 0, -42, "g", 700], sol: ["Au sol", 62, 0, "b", 600], plafond: ["Au plafond", -62, 0, "h", 600],
    biais: ["Biais ↗, le côté droit vers le fond", 22, -26], biais2: ["Biais ↖, le côté gauche vers le fond", 22, 26], affiche: ["Vu d'en bas", 24, 0, "b", 420],
  };
  const poseDe = g => A3D(g) ? Object.keys(POSES).find(k => k !== "non" && +g.r3x === POSES[k][1] * 1 + 0 && (+g.r3y || 0) === (POSES[k][2] || 0) && (g.r3o || "") === (POSES[k][3] || "")) || Object.keys(POSES).find(k => k !== "non" && (+g.r3x || 0) === POSES[k][1] && (+g.r3y || 0) === (POSES[k][2] || 0) && (g.r3o || "") === (POSES[k][3] || "")) || "" : "non";
  const vuePose = k => { const P_ = POSES[k]; return `<b><i style="${k === "non" ? "" : `transform:${decl3d({ r3x: P_[1], r3y: P_[2], r3o: P_[3], r3p: 90 })}`}"></i></b>`; };
  function enVolume(g, c) {
    const d3 = A3D(g), sv = (c.sv || {}).r3;
    return repli("esp-3d", "En volume (3D)", Allure.tuiles("pose3d", Object.keys(POSES).map(k => [k, POSES[k][0].split(",")[0].replace(/^(Tourné|Basculé) (à|en) /, ""), vuePose(k), POSES[k][0]]), poseDe(g), " al-3d")
      + num("Bascule", "g.r3x", { min: -80, max: 80, u: "°", ph: 0, aide: "En arrière au-dessus de 0, en avant en dessous" }) + num("Tourne", "g.r3y", { min: -80, max: 80, u: "°", ph: 0, aide: "Le côté droit s'éloigne au-dessus de 0, le côté gauche en dessous" })
      + (d3 ? num("Profondeur", "g.r3p", { min: 200, max: 3000, pas: 20, u: "px", ph: 900, aide: "Petite : un effet très marqué, comme vu de tout près" }) + rang("Charnière", `<div class="segs">${[["g", "⇤", "Il tient par son bord gauche"], ["h", "⤒", "Il tient par son bord du haut"], ["", "·", "Il tourne autour de son milieu"], ["b", "⤓", "Il tient par son bord du bas"], ["d", "⇥", "Il tient par son bord droit"]].map(x => `<button data-act="charniere" data-v="${x[0]}" title="${x[2]}"${(g.r3o || "") === x[0] ? ' class="on"' : ""}>${x[1]}</button>`).join("")}</div>`) : "")
      + choix("Au survol", "c.sv.r3", [["", "Rien de plus"]].concat(Object.keys(SURVOLS_3D).filter(k => d3 || k === "volte" || k === "porte").map(k => [k, SURVOLS_3D[k]])), true) + (sv ? petit("« Montrer le survol » (touche S) le fait voir ici.") : ""), d3);
  }
  /* ----- ses proportions, ses limites ----- */
  const RAPPORTS = [["1", "Carré"], ["0.8", "4:5"], ["0.6667", "2:3"], ["0.5625", "9:16"], ["1.3333", "4:3"], ["1.5", "3:2"], ["1.7778", "16:9"], ["2.3333", "21:9"]];
  function taille(e, a, g, G) {
    const W = e.offsetWidth, H = e.offsetHeight, r = H ? W / H : 0, ecrit = /^(texte|bouton|lien)$/.test(G) || (a && /^(ligne|separateur)$/.test(a.type));
    return repli("esp-taille", "Proportions et limites", (ecrit ? "" : `<div class="rang seul"><label>Proportions</label></div><div class="esp-rap">${RAPPORTS.map(([v, t]) => { const q = +v, w = q >= 1 ? 22 : 15 * q + 2, h = q >= 1 ? 22 / q : 17; return `<button data-act="rapport" data-v="${v}" title="${t} : la largeur reste, la hauteur suit"${Math.abs(r / q - 1) < 0.012 ? ' class="on"' : ""}><i style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px"></i>${t}</button>`; }).join("")}</div>`)
      + (a ? "" : num("Largeur au moins", "g.mnw", { min: 0, max: 2000, u: "px" }) + num("Largeur au plus", "g.mxw", { min: 20, max: 2400, u: "px" }) + num("Hauteur au plus", "g.mxh", { min: 20, max: 2400, u: "px" }) + petit("Pour un élément du site, qui s'adapte à la place qu'il a : il ne dépassera pas ces tailles. « Hauteur minimale » est dans « Marges ».")) + (a && ecrit ? petit("Un texte ou un bouton prend la hauteur de ce qu'il contient.") : ""));
  }
  const utile = (a, G) => !a || !/^(texte|bouton|lien)$/.test(G) && !/^(ligne|separateur)$/.test(a.type);

  /* ----- quand il se montre ----- */
  const JOURS = [["1", "L", "lundi"], ["2", "M", "mardi"], ["3", "M", "mercredi"], ["4", "J", "jeudi"], ["5", "V", "vendredi"], ["6", "S", "samedi"], ["7", "D", "dimanche"]], SYS = [["ordi", "Ordi", "Mac, PC"], ["ios", "iPhone", "iPhone et iPad"], ["android", "Android", "Téléphones et tablettes Android"]];
  const champQ = (nom, k, type, ph) => rang(nom, `<input type="${type}" data-qd="${k}" value="${esc((((P.el[sel] || {}).c || {}).qd || {})[k] || "")}"${ph ? ` placeholder="${esc(ph)}"` : ""}>`);
  function quand(c) {
    const q = c.qd || {}, actif = aQuand(c);
    return repli("esp-quand", "Quand il se montre", champQ("À partir du", "de", "datetime-local") + champQ("Jusqu'au", "a", "datetime-local") + rang("Ces jours-là", `<div class="segs">${JOURS.map(([v, t, n]) => `<button data-act="qdJour" data-v="${v}" title="Le ${n}"${String(q.j || "").includes(v) ? ' class="on"' : ""}>${t}</button>`).join("")}</div>`)
      + rang("Entre", `<div class="esp-h"><input type="time" data-qd="h1" value="${esc(q.h1 || "")}" title="De cette heure"><span>et</span><input type="time" data-qd="h2" value="${esc(q.h2 || "")}" title="À cette heure (elle peut être après minuit)"></div>`)
      + num("Après", "c.qd.ap", { min: 0, max: 120, u: "s", ph: 0, aide: "Quelques secondes après l'ouverture de la page" }) + num("Page descendue de", "c.qd.df", { min: 0, max: 100, pas: 5, u: "%", ph: 0 })
      + choix("Visiteurs", "c.qd.vi", [["", "Tous"], ["1", "Ceux qui viennent pour la première fois"], ["2", "Ceux qui sont déjà venus"]], true) + rang("Appareils", `<div class="segs esp-sys">${SYS.map(([v, t, n]) => `<button data-act="qdSys" data-v="${v}" title="${n}"${String(q.sy || "").split(" ").includes(v) ? ' class="on"' : ""}>${t}</button>`).join("")}</div>`) + champQ("Langues", "lg", "text", "fr, de… (celle du navigateur)") + Clics.cache(c)
      + `<div class="esp-si${actif ? " oui" : ""}"><div>${choix("À ces conditions, il", "c.qd.inv", [["", "se montre"], ["1", "se cache"]])}${coche("c.qd.g", "Sa place reste vide quand il est caché")}<p class="petit esp-etat">${etatQuand(q)}</p><div class="outils">${bouton("qdVide", "Toujours le montrer")}</div></div>${petit("Rien de choisi : toujours visible. Plusieurs choix : il faut qu'ils soient tous vrais. Pour une annonce, un « Complet ce soir », un mot de bienvenue…")}</div>`, actif);
  }
  function etatQuand(q) {              // ce qu'un visiteur verrait à cet instant ; ce qui dépend de lui est tenu pour vrai
    if (q.cl) return "◌ Caché jusqu'à ce qu'un clic le montre. Ici, il reste toujours visible."; const d = ["ap", "df", "vi", "sy", "lg"].some(k => plein(q[k])), t = ["de", "a", "h1", "h2", "j"].some(k => plein(q[k])), vu = mepPlusQuand(q, new Date(), { ap: 1e9, df: 100, vi: q.vi, sy: String(q.sy || "").split(" ")[0], lg: String(q.lg || "").split(" ")[0] });
    return (t ? vu ? "◉ En ce moment, un visiteur le voit" + (d ? ", s'il remplit les autres conditions." : ".") : "◌ En ce moment, un visiteur ne le voit pas." : vu ? "◉ Un visiteur le voit dès que ces conditions sont remplies." : "◌ Un visiteur le voit tant que ces conditions ne sont pas remplies.") + " Ici, il reste toujours visible.";
  }
  function curseur(c) {
    const x = c.dcur || {};
    return champSymbole("Ou un dessin", "c.dcur.n", x.n) + (x.n ? couleur("Sa couleur", "c.dcur.c") + num("Sa taille", "c.dcur.t", { min: 16, max: 96, u: "px", ph: 32 }) + choix("Il clique", "c.dcur.o", [["", "par son milieu"], ["hg", "par son coin en haut à gauche"], ["h", "par sa pointe, en haut"]]) : "")
      + coche("c.trav", "La souris passe à travers (ce qui est dessous se clique)") + coche("c.nosel", "On ne peut ni le sélectionner ni l'attraper") + coche("c.pasimp", "Ne s'imprime pas");
  }
  const CURSEURS = [["text", "Trait de texte"], ["move", "Déplacer"], ["grabbing", "Main fermée"], ["zoom-out", "Loupe, moins"], ["help", "Point d'interrogation"], ["wait", "Attente"], ["progress", "Attente et flèche"], ["copy", "Flèche avec un plus"], ["alias", "Flèche recourbée"], ["cell", "Croix épaisse"], ["ew-resize", "Flèches ↔"], ["ns-resize", "Flèches ↕"], ["nwse-resize", "Flèches ⤡"], ["col-resize", "Colonne"]];
  function branche() {
    const si = panneau.querySelector(".esp-si"); if (!si) return; const boite = si.parentElement;
    const suit = () => { nettoie(); const c = (P.el[sel] || {}).c || {}; si.classList.toggle("oui", aQuand(c)); si.querySelector(".esp-etat").textContent = etatQuand(c.qd || {}); };      // sur place : repeindre le volet arrêterait la frappe d'une date
    boite.querySelectorAll("[data-qd]").forEach(i => { i.onchange = () => {
      const k = i.dataset.qd; let v = i.value.trim(); if (/^(de|a)$/.test(k) && v && v < "1971") return; if (k === "lg") i.value = v = (v.toLowerCase().match(/[a-zà-ÿ]+/g) || []).map(x => LANGUES[x.slice(0, 4)] || x.slice(0, 2)).join(" ");      // l'année en cours de frappe : 2, 20, 202…
      ecrire("c.qd." + k, v || undefined); if (k !== "lg" && v) ecrire("c.qd.tz", fuseau()); nettoie(); rendu(); valide();
    }; });
    boite.addEventListener("change", suit); boite.addEventListener("input", suit);
  }
  const LANGUES = { "fran": "fr", "alle": "de", "angl": "en", "ital": "it", "espa": "es", "port": "pt", "arab": "ar", "néer": "nl", "russ": "ru", "chin": "zh", "japo": "ja" };
  const fuseau = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return ""; } };
  const nettoie = () => cibles().forEach(s => { const c = (P.el[s] || {}).c; if (c && c.qd && !aMoment(c)) delete c.qd; });
  const bascule = (k, v, sep) => { const c = (P.el[sel] || {}).c || {}, l = String((c.qd || {})[k] || "").split(sep).filter(Boolean), i = l.indexOf(v); if (i < 0) l.push(v); else l.splice(i, 1); ecrire("c.qd." + k, l.sort().join(sep) || undefined); if (k === "j" && l.length) ecrire("c.qd.tz", fuseau()); nettoie(); fini(); };
  const suit = (s, k, v, avant) => { const it = itemDe(s, true); if (appareil !== "d") return; placesDe(it).forEach(q => { if (q === "d") return; const g = it[q] = it[q] || {}; if (g[k] !== avant) return; if (v === undefined) delete g[k]; else g[k] = v; }); };
  const FAITS = {
    pose3d: ev => { const X = POSES[ev.currentTarget.dataset.v]; cibles().forEach(s => { const it = itemDe(s, true); placesDe(it).forEach(q => { const g = it[q] = it[q] || {}; ["r3x", "r3y", "r3o", "r3p"].forEach((k, i) => { if (X[i + 1]) g[k] = [X[1], X[2], X[3], X[4]][i]; else delete g[k]; }); }); }); fini(); },
    charniere: ev => { ecrire("g.r3o", ev.currentTarget.dataset.v || undefined); fini(); },
    rapport: ev => {
      const r = +ev.currentTarget.dataset.v; cibles().forEach(s => { const e = trouve(s); if (!e) return; if (typeof rebase === "function") rebase(s); const it = itemDe(s, true), q = appareil, g = it[q] = it[q] || {}, W = g.w != null ? g.w : e.offsetWidth, h = Math.round(W / r); if (g.w == null && estAjout(s)) g.w = W; delete g.hv; g.h = h; if (g.hp) g.hl = W; }); fini();
    },
    qdJour: ev => bascule("j", ev.currentTarget.dataset.v, ""), qdSys: ev => bascule("sy", ev.currentTarget.dataset.v, " "), qdVide: () => { ecrire("c.qd", undefined); fini(); },
  };
  return { enVolume, taille, utile, quand, curseur, CURSEURS, branche, suit, FAITS, POSES };
})();
