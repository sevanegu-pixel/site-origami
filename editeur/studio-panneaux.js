/* Origami Atelier : les outils des studios photo et vidéo. À gauche les outils, à côté le volet de l'outil ouvert ; les deux studios ont les mêmes.
   StudioPanneaux(E, rail, volet, outils) : E est « l'établi » (voir studio-vue.js), avec en plus E.V (la vue), E.dit(mot, ms) ; outils : la liste des outils montrés.
   Un réglage se nomme par son chemin dans la recette (data-k="expo", "tsl.bleu.0", "fx.2.i", "cadre.a"…) : borneDe(chemin) dit ses bornes et son départ. Une case vidée le remet à son départ (voir cases.js).
   Ajouter un outil : une entrée dans OUTILS, { nom, trace, html(), pose(), cles }. Le Studio vidéo apporte les siens (E.outils), ce qui suit un volet (E.pied(outil)), ses gestes (E.gestes, E.clic(bouton)) et ses propres réglages :
   un chemin qui commence par « @ » ne vise pas la recette, mais le film : E.lis, E.ecris(chemin, valeur, nom, suite) et E.borneDe s'en occupent. */
"use strict";
function StudioPanneaux(E, rail, volet, outils) {
  const D = volet.ownerDocument, F = D.defaultView || window, V = E.V, m = E.m, FX = StudioEffets, FI = StudioFiltres, RE = StudioMoteur.REGLAGES;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4, ecran = v => v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055;
  const hexaDe = c => "#" + c.map(v => Math.round(borne(v, 0, 1) * 255).toString(16).padStart(2, "0")).join("");
  const okhex = (L, C, h) => { const a = Math.cos(h * Math.PI / 180) * C, b = Math.sin(h * Math.PI / 180) * C, l = (L + .3963377774 * a + .2158037573 * b) ** 3, M = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3; return hexaDe([4.0767416621 * l - 3.3077115913 * M + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * M - .3413193965 * s, -.0041960863 * l - .7034186147 * M + 1.707614701 * s].map(v => ecran(Math.max(0, v)))); };
  const TEINTES = [["rouge", "Rouges", 25], ["orange", "Oranges", 55], ["jaune", "Jaunes", 102], ["vert", "Verts", 145], ["turq", "Turquoises", 195], ["bleu", "Bleus", 255], ["violet", "Violets", 300], ["rose", "Roses", 345]];
  const souvenir = (k, v) => { const n = "mep-studio-" + k; try { if (v === undefined) return JSON.parse(localStorage.getItem(n)); localStorage.setItem(n, JSON.stringify(v)); } catch (e) {} return null; };
  const mem = { outil: "", famille: "", teinte: "bleu", courbe: "t", niv: "t", fx: 0, loc: 0, main: "", voile: 0, pin: Object.assign({ r: 5, d: 60, f: 100, c: 0 }, souvenir("pinceau")), ouverts: Object.assign({ lumiere: 1, couleur: 1 }, E.ouverts, souvenir("ouverts")) };

  /* ---------- la recette : lire et écrire un réglage par son chemin ---------- */
  const ROUGES = { tsl: [0, 0, 0], eta: [0, 0, 0], niv: [0, 1, 1, 0, 1] };
  const lis = (k, r) => { if (/^@pin\./.test(k)) return mem.pin[k.slice(5)]; if (k[0] === "@") return E.lis(k.slice(1)); let o = r || E.r(); for (const p of k.split(".")) { if (o == null) return undefined; o = o[p]; } return o; };
  function ecris(r, k, v) {
    const p = k.split("."), n = p.pop(); let o = r; p.forEach((x, i) => { if (o[x] == null) o[x] = i === 1 && ROUGES[p[0]] ? ROUGES[p[0]].slice() : /^\d+$/.test(p[i + 1] || "") ? [] : {}; o = o[x]; });
    if (v == null) { if (Array.isArray(o) || /^rep\.\d+\.t\./.test(k)) o[n] = borneDe(k, r).def; else delete o[n]; } else o[n] = v;
  }
  const PIN = { r: [.2, 40, .1, 5, "Taille", "⌥ et la molette la changent aussi"], d: [0, 100, 1, 60, "Douceur", "Le bord du pinceau : net ou fondu"], f: [1, 100, 1, 100, "Appui", "Moins fort, il faut repasser plusieurs fois"] };
  const met = (k, v, nom, suite) => { if (/^@pin\./.test(k)) { const c = k.slice(5); mem.pin[c] = v == null ? (PIN[c] || [])[3] || 0 : v; souvenir("pinceau", mem.pin); V.peint(); } else if (k[0] === "@") E.ecris(k.slice(1), v, nom, suite); else change(r => ecris(r, k, v), nom, suite); };
  function borneDe(k, r) {            // { nom, min, max, pas, def, unite (ce que montre la case, pour 1 dans la recette) }
    if (/^@pin\./.test(k)) { const q = PIN[k.slice(5)]; return { min: q[0], max: q[1], pas: q[2], def: q[3], nom: q[4], aide: q[5] }; }
    if (k[0] === "@") return Object.assign({ min: 0, max: 100, pas: 1, def: 0, nom: "" }, E.borneDe(k.slice(1)));
    const p = k.split("."), b = (min, max, pas, def, nom, aide) => ({ min, max, pas, def: def || 0, nom, aide }), g = p[p.length - 1];
    if (p[0] === "suj") return StudioDetoure.borneDe(k, r || E.r());
    if (p[0] === "rep") return g === "f" ? b(0, 100, 1, 100, "Force") : g === "d" ? b(0, 100, 1, 50, "Douceur") : Object.assign(b(.2, 40, .1, .03, "Taille"), { unite: 100 });
    if (p[0] === "loc" && p[2] === "r") return borneDe(p.slice(3).join("."), r);
    if (RE[k]) return Object.assign({}, RE[k], { def: RE[k].def || 0 });
    if (/\.z\.d$/.test(k)) return b(0, 100, 1, 50, "Douceur du bord"); if (/\.z\.mi$/.test(k)) return b(0, 100, 1, 0, "De"); if (/\.z\.ma$/.test(k)) return b(0, 100, 1, 35, "À"); if (/\.z\.tol$/.test(k)) return b(1, 100, 1, 35, "Tolérance", "Jusqu'où une couleur ressemble à celle qu'on a choisie"); if (/\.z\.a$/.test(k)) return b(-180, 180, 1, 0, "Angle");
    if (/^(filtre|duo|bn|loc\.\d+|rem\.\d+|fx\.\d+)\.f$/.test(k)) return b(0, 100, 1, 100, "Force");
    switch (p[0]) {
      case "cadre": return g === "a" ? b(-45, 45, .1, 0, "Redresser") : b(-100, 100, 1, 0, { pv: "Verticale", ph: "Horizontale", lent: "Objectif" }[g], { pv: "Un mur pris d'en bas, qui se resserre vers le haut", ph: "Un mur pris de côté", lent: "À gauche : creuse. À droite : gonfle" }[g]);
      case "tsl": return b(-100, 100, 1, 0, ["Teinte", "Saturation", "Lumière"][g]);
      case "bn": return b(-100, 100, 1, 0, (TEINTES.find(t => t[0] === g) || [])[1]);
      case "eta": return g === "bal" ? b(-100, 100, 1, 0, "Équilibre", "À gauche l'ambiance des ombres gagne, à droite celle des clairs") : g === "fond" ? b(0, 100, 1, 50, "Fondu", "Le passage des ombres aux clairs") : g === "0" ? b(0, 360, 1, 0, "Teinte") : g === "1" ? b(0, 100, 1, 0, "Force") : b(-100, 100, 1, 0, "Lumière");
      case "rem": return b(0, 100, 1, 40, "Tolérance", "Jusqu'où une couleur ressemble à celle qu'on change");
      case "niv": return [Object.assign(b(0, 250, 1, 0, "Noirs", "Ce qui est plus sombre devient noir"), { unite: 255 }), b(.1, 5, .01, 1, "Milieu"), Object.assign(b(5, 255, 1, 255, "Blancs", "Ce qui est plus clair devient blanc"), { unite: 255, def: 1 }), Object.assign(b(0, 255, 1, 0, "Noir le plus sombre"), { unite: 255 }), Object.assign(b(0, 255, 1, 255, "Blanc le plus clair"), { unite: 255, def: 1 })][g];
      case "bord": return { marge: b(0, 50, .5, 0, "Marge"), bas: b(0, 60, .5, 0, "Plus large en bas"), coin: b(0, 100, 1, 0, "Coins ronds"), omb: b(0, 100, 1, 0, "Ombre"), ombf: b(0, 100, 1, 40, "Flou de l'ombre"), ombd: b(0, 100, 1, 30, "Ombre vers le bas") }[g];
      case "fx": { const e = lis(p[0] + "." + p[1], r), d = e && FX.EFFETS[e.t] && FX.EFFETS[e.t].r[g]; return d && typeof d[1] === "number" ? b(d[1], d[2], d[3], d[4], d[0]) : b(0, 100, 1, 0, ""); }
    }
    return b(0, 100, 1, 0, "");
  }
  function nettoie(r) {               // rien de ce qui ne change rien ne reste dans la recette
    for (const k in RE) if (r[k] != null && r[k] === (RE[k].def || 0)) delete r[k];
    const vide = o => !o || !Object.keys(o).length;
    if (r.tsl) { for (const k in r.tsl) if (!r.tsl[k] || !r.tsl[k].some(Boolean)) delete r.tsl[k]; if (vide(r.tsl)) delete r.tsl; }
    if (r.eta) { for (const k of ["omb", "moy", "hau", "tout"]) if (r.eta[k] && !r.eta[k][1] && !r.eta[k][2]) delete r.eta[k]; if (!["omb", "moy", "hau", "tout"].some(k => r.eta[k])) delete r.eta; }
    if (r.niv) { for (const k in r.niv) if (ROUGES.niv.every((v, i) => r.niv[k][i] === v)) delete r.niv[k]; if (vide(r.niv)) delete r.niv; }
    if (r.courbe) { for (const k in r.courbe) if (StudioMoteur.droite(r.courbe[k])) delete r.courbe[k]; if (vide(r.courbe)) delete r.courbe; }
    for (const k of ["rem", "fx", "loc", "rep", "sur"]) if (r[k] && !r[k].length) delete r[k]; if (r.suj) StudioDetoure.nettoie(r, !!E.film);
    if (r.filtre && !r.filtre.r) delete r.filtre;
    if (r.cadre && StudioGeo.neutre(r.cadre) && !r.cadre.r && !r.cadre.vide) delete r.cadre;
    if (r.bord) { for (const k in r.bord) if (r.bord[k] == null || r.bord[k] === 0) delete r.bord[k]; if (!r.bord.marge && !r.bord.bas && !r.bord.format && !r.bord.coin && !r.bord.omb) { if (!r.bord.fond) delete r.bord; } }
    return r;
  }
  const change = (fn, nom, suite) => E.change(r => { fn(r); nettoie(r); }, nom, suite);

  /* ---------- les pièces du volet ---------- */
  const TR = {
    filtres: "M8.500 14a5 5 0 1 1 0-.01M20.500 14a5 5 0 1 1 0-.01M14.500 9a5 5 0 1 1-10 0 5 5 0 0 1 10 0", recadrer: "M7 3v14h14M3 7h14v14", regler: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4", effets: "M12 3l2 5.500L19.500 10 14 12l-2 5.500L10 12 4.500 10 10 8.500zM19 16l.8 2.200L22 19l-2.200.8L19 22l-.8-2.200L16 19l2.200-.8z", local: "M12 12a3 3 0 1 0 .01 0M12 4.500v-2M12 21.500v-2M4.500 12h-2M21.500 12h-2M6.700 6.700 5.300 5.300M18.700 18.700l-1.400-1.400M17.300 6.700l1.400-1.400M5.300 18.700l1.400-1.400", bords: "M4 4h16v16H4zM8 8h8v8H8z",
    gauche: "M4 9h10a5 5 0 0 1 0 10h-3M4 9l4-4M4 9l4 4", droite: "M20 9H10a5 5 0 0 0 0 10h3M20 9l-4-4M20 9l-4 4", mh: "M12 3v18M9 7l-6 10h6zM15 7l6 10h-6z", mv: "M3 12h18M7 9 17 3v6zM7 15l10 6v-6z", swap: "M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7", pipe: "M14 6l4 4M12 8l4 4-8 8H4v-4zM15 5a2.100 2.100 0 0 1 3 0l1 1a2.100 2.100 0 0 1 0 3l-2 2-4-4z", oeil: "M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 9.500a2.500 2.500 0 1 0 .01 0", non: "M3 3l18 18M6 7.500C3.700 9.300 2.500 12 2.500 12S6 18.500 12 18.500c1.300 0 2.500-.3 3.600-.8M10 5.700c.6-.1 1.300-.2 2-.2 6 0 9.500 6.500 9.500 6.500s-.7 1.400-2.100 2.900", jette: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", remet: "M4 4v6h6M4.500 15a8 8 0 1 0 1-7L4 10", de: "M5 5h14v14H5zM9 9h.01M15 15h.01M15 9h.01M9 15h.01", plus: "M12 5v14M5 12h14", points: "M5.500 12h.01M12 12h.01M18.500 12h.01", haut: "M6 15l6-6 6 6", bas: "M6 9l6 6 6-6", rond: "M12 4a8 8 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0", bande: "M3 8h18M3 16h18", degrade: "M3 7h18M5 12h14M8 17h8", copie: "M8 8h12v12H8zM16 8V4H4v12h4",
  };
  Object.assign(TR, { zpinceau: "M14.500 4.500l5 5L10 19l-5.500.5L5 14zM12 7l5 5", zlumiere: "M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16", zcouleur: "M12 3.500s6 6.300 6 10.500a6 6 0 0 1-12 0c0-4.200 6-10.500 6-10.500z", gomme: "M8.500 19.500 4 15l9.500-9.500 6 6-8 8zM9 10l6 6M8.500 19.500H20", main: "M4 12h16M12 4v16M7 9l-3 3 3 3M17 9l3 3-3 3M9 7l3-3 3 3M9 17l3 3 3-3" });
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TR[n] || (E.traces || {})[n] || ""}"/></svg>`;
  const arrondi = (v, pas) => +(+v).toFixed((String(pas).split(".")[1] || "").length);
  const PISTES = { temp: "linear-gradient(90deg,#4d86ff,#8b8799 50%,#ffb02e)", tein: "linear-gradient(90deg,#35c26b,#8b8799 50%,#e45ad0)", sat: "linear-gradient(90deg,#8b8799,#8b8799 40%,#ff5a7a,#ffb02e,#5ad06a,#4d86ff)", vib: "linear-gradient(90deg,#8b8799,#8b8799 40%,#c98a98,#c9ab78,#86b58c,#7f9bd0)", expo: "linear-gradient(90deg,#1c1926,#8b8799,#fff)", lumi: "linear-gradient(90deg,#1c1926,#8b8799,#fff)" };
  const ROUE = Array.from({ length: 13 }, (_, i) => okhex(.72, .15, i * 30)).join(",");
  function remplit(i, d) { const a = +i.min, b = +i.max, p = v => (borne(v, a, b) - a) / (b - a) * 100, x = p(+i.value), z = p(d); i.style.setProperty("--a", Math.min(x, z) + "%"); i.style.setProperty("--b", Math.max(x, z) + "%"); }
  function rang(k, o) {               // une ligne : le mot, le curseur, la case
    o = o || {}; const d = borneDe(k), u = d.unite || 1, v0 = lis(k), v = v0 == null ? d.def : v0, montre = arrondi(v * u, d.pas), def = arrondi(d.def * u, d.pas), g = k.split(".").pop(), piste = o.piste || PISTES[k.replace(/^loc\.\d+\.r\./, "")];
    return `<div class="rang st-rang${montre !== def ? " mis" : ""}"${d.aide ? ` title="${esc(d.aide)}"` : ""}><label>${esc(o.nom || d.nom || g)}</label><input type="range" data-k="${k}" min="${d.min}" max="${d.max}" step="${d.pas}" value="${montre}" aria-label="${esc(o.nom || d.nom || g)}"${piste ? ` class="piste" style="--piste:${piste}"` : ""}><input type="number" data-k="${k}" min="${d.min}" max="${d.max}" step="${d.pas}" value="${montre === def ? "" : montre}" placeholder="${def}" aria-label="${esc(o.nom || d.nom || g)}, valeur"></div>`;
  }
  const rangs = (...l) => l.map(k => rang(k)).join("");
  const choix = (k, l, v, nom) => `<label class="st-champ"><span>${esc(nom)}</span><select data-k="${k}">${l.map(([a, b]) => `<option value="${a}"${String(v == null ? "" : v) === String(a) ? " selected" : ""}>${esc(b)}</option>`).join("")}</select></label>`;
  const suite_ = (k, l, v) => `<div class="st-seg" role="group">${l.map(([a, b, t]) => `<button data-k="${k}" data-v="${a}" class="${String(v == null ? "" : v) === String(a) ? "on" : ""}"${t ? ` title="${esc(t)}"` : ""}>${b}</button>`).join("")}</div>`;
  const teinte_ = (k, v, nom, pipe) => `<div class="st-champ"><span>${esc(nom)}</span><span class="st-coul"><input type="color" data-k="${k}" value="${v}" aria-label="${esc(nom)}">${pipe ? `<button class="pic" data-pipe="${k}" title="Prendre la couleur sur l'image">${ic("pipe")}</button>` : ""}<span class="st-nuances">${nuances().map(c => `<button data-k="${k}" data-v="${c}" style="background:${c}" title="${c}"></button>`).join("")}</span></span></div>`;
  let nuances_ = null; const nuances = () => { if (!nuances_) { let l = []; try { l = couleursTheme().map(c => (c.v || "").slice(0, 7)).filter(c => /^#[0-9a-f]{6}$/i.test(c)); } catch (e) {} nuances_ = [...new Set(l.concat(["#ffffff", "#0b0a10", "#9781ff"]).map(c => c.toLowerCase()))].slice(0, 7); } return nuances_; };      // les couleurs du site, sous la main
  const coche = (k, v, nom, aide) => `<label class="st-coche"${aide ? ` title="${esc(aide)}"` : ""}><input type="checkbox" data-k="${k}"${v ? " checked" : ""}>${esc(nom)}</label>`;
  const touche = k => { const v = lis(k); return v != null && (typeof v === "number" ? v !== (borneDe(k).def || 0) : !Array.isArray(v) || v.length > 0); };
  const sect = (id, nom, cles, corps, o) => `<section class="st-sect${mem.ouverts[id] ? " ouvert" : ""}${cles.some(touche) ? " mis" : ""}" data-sect="${id}" data-cles="${cles.join(" ")}"><h4><button data-plie>${nom}${ic("bas")}</button><button class="pic" data-remet="${cles.join(" ")}" data-nom="${esc(nom)}" title="Remettre comme au départ">${ic("remet")}</button></h4><div class="st-corps">${typeof corps === "function" ? (mem.ouverts[id] ? corps() : "") : corps}</div></section>`;

  /* ---------- les vignettes : l'image elle-même, avec chaque filtre ou chaque effet ---------- */
  let file = [], roule = 0; const TAILLE_V = 168, bientot = f => { let fait = false; const g = () => { if (!fait) { fait = true; f(); } }; F.requestAnimationFrame(g); setTimeout(g, 90); return 1; };      // à la prochaine image de l'écran, ou sans l'attendre quand elle tarde
  const tuile = (id, nom, o) => `<button class="st-tuile${o && o.on ? " on" : ""}" ${o && o.attr || ""} data-${o && o.sorte || "filtre"}="${id}"${o && o.titre ? ` title="${esc(o.titre)}"` : ""}><canvas width="2" height="2"></canvas><span>${esc(nom)}</span></button>`;
  function vignettes(de) {            // de(tuile) : la recette de cette tuile
    file = [...volet.querySelectorAll(".st-tuile")].map(t => [t, de(t)]).filter(x => x[1]); if (!roule && file.length) roule = bientot(suitV);
  }
  function suitV() {                  // quelques-unes par image de l'écran : le volet répond tout de suite
    roule = 0; const i = E.img(); if (!i && !E.film || m.perdu) { file = []; return; } if (E.occupe && E.occupe()) { roule = bientot(suitV); return; } const t0 = performance.now();
    while (file.length && performance.now() - t0 < 9) { const [t, r] = file.shift(), c = t.querySelector("canvas"); if (!c || !t.isConnected) continue; if (typeof r === "function") r(c); else vignette(c, r); }
    if (file.length) roule = bientot(suitV);
  }
  function vignette(c, r, t) {
    const i = E.img(); if (!i) return; const k = StudioGeo.complet(r.cadre), [l, h] = StudioGeo.taille(i.l, i.h, k), L = l > h ? Math.round(TAILLE_V * l / h * .8) : TAILLE_V; try { const s = m.rendre(i, r, { l: Math.min(L, 360), t: t || 0 }); c.width = s.width; c.height = s.height; c.getContext("2d").drawImage(s, 0, 0); } catch (e) { console.warn("vignette", e); }
  }
  const sansBord = r => { const n = Object.assign({}, r); delete n.bord; delete n.sur; return n; };

  /* ---------- améliorer d'un clic ---------- */
  function ameliore() {               // d'après l'histogramme ; une scène noire reste une scène : on débouche ses ombres, on ne l'éclaire pas comme en plein jour
    const n = m.compte(E.img(), { cadre: E.r().cadre }), tot = n.points || 1, part = (h, p) => { let s = 0; for (let i = 0; i < 256; i++) { s += h[i]; if (s >= tot * p) return i / 255; } return 1; };
    const noir = part(n.l, .005), mi = part(n.l, .5), clair = Math.max(part(n.r, .995), part(n.v, .995), part(n.b, .995)), brule = (n.l[253] + n.l[254] + n.l[255]) / tot, ecart = part(n.l, .9) - part(n.l, .1);
    let e = borne(Math.log2(lin(.97) / Math.max(.02, lin(clair))) * .75, -.3, 1.4); const m1 = ecran(Math.min(1, lin(mi) * 2 ** e)); if (m1 > .6) e = Math.max(0, e - Math.log2(lin(m1) / lin(.6))); const m2 = ecran(Math.min(1, lin(mi) * 2 ** e));
    return { expo: Math.round(e * 20) / 20, omb: Math.round(borne((.34 - m2) * 130, 0, 42)), noi: noir > .05 ? -Math.round(borne((noir - .03) * 220, 0, 45)) : 0, hl: brule > .015 ? -Math.round(borne(brule * 600, 15, 45)) : 0, contr: Math.round(borne((.45 - ecart) * 60, 0, 18)), vib: 14, clar: 8 };
  }
  function blancsDe(c) {              // la température et la teinte qui rendent ce point gris
    const l = c.map(v => lin(v / 255)), ecart = (t, n) => { const M = StudioMoteur.blancs(t, n), v = M ? [0, 3, 6].map(i => M[i] * l[0] + M[i + 1] * l[1] + M[i + 2] * l[2]) : l, g = (v[0] + v[1] + v[2]) / 3 || 1e-6; return Math.hypot(v[0] - g, v[1] - g, v[2] - g) / g; };
    let b = [0, 0]; for (const [pas, n] of [[20, 5], [5, 4], [1, 5]]) { let s = [1e9]; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const t = borne(b[0] + i * pas, -100, 100), u = borne(b[1] + j * pas, -100, 100), x = ecart(t, u) + 1e-5 * (Math.abs(t) + Math.abs(u)); if (x < s[0]) s = [x, t, u]; } b = [s[1], s[2]]; } return b;
  }
  function niveau() {                 // redresser tout seul : de combien penchent les lignes presque droites de l'image (sol, mur, mât) ; rien, si elle n'en montre pas
    const i = E.img(), c = Object.assign({}, StudioGeo.complet(E.r().cadre), { a: 0, x: 0, y: 0, l: 1, h: 1, vide: 1 }), [l, h] = StudioGeo.taille(i.l, i.h, c), k = 400 / Math.max(l, h), L = Math.round(l * k), H = Math.round(h * k), t_ = D.createElement("canvas"); t_.width = L; t_.height = H;
    const x = t_.getContext("2d", { willReadFrequently: true }); x.drawImage(m.rendre(i, { cadre: c }, { l: L, h: H, nu: 1 }), 0, 0); const d = x.getImageData(0, 0, L, H).data, g = new Float32Array(L * H); for (let j = 0; j < g.length; j++) g[j] = .2126 * d[j * 4] + .7152 * d[j * 4 + 1] + .0722 * d[j * 4 + 2];
    const pts = []; for (let y = 2; y < H - 2; y++) for (let u = 2; u < L - 2; u++) { const j = y * L + u, gx = g[j + 1 - L] + 2 * g[j + 1] + g[j + 1 + L] - g[j - 1 - L] - 2 * g[j - 1] - g[j - 1 + L], gy = g[j + L - 1] + 2 * g[j + L] + g[j + L + 1] - g[j - L - 1] - 2 * g[j - L] - g[j - L + 1], f = Math.hypot(gx, gy), a = Math.abs(gx), b = Math.abs(gy); if (f > 24 && (a < .45 * b || b < .45 * a)) pts.push([u - L / 2, y - H / 2, f, a < b ? 1 : 0]); }
    pts.sort((a, b) => b[2] - a[2]); pts.length = Math.min(pts.length, 9000); if (pts.length < 300) return null; const R = Math.ceil(Math.hypot(L, H) / 2) + 2, cases = [new Float32Array(2 * R), new Float32Array(2 * R)];
    const note = t => {               // les points d'une même ligne tombent dans la même case quand on regarde sous le bon angle
      const co = Math.cos(t * Math.PI / 180), si = Math.sin(t * Math.PI / 180); cases[0].fill(0); cases[1].fill(0); for (const p of pts) { const q = (p[3] ? p[1] * co - p[0] * si : p[0] * co + p[1] * si) + R, n = Math.floor(q), f = q - n, z = cases[p[3]]; z[n] += 1 - f; z[n + 1] += f; } let s = 0; for (const z of cases) for (const v of z) s += v * v * v; return s;
    };
    const tous = []; for (let t = -12; t <= 12; t += .5) tous.push([note(t), t]); const milieu = tous.map(a => a[0]).sort((a, b) => a - b)[24]; let b = tous.reduce((a, b) => b[0] > a[0] ? b : a); if (b[0] < 1.5 * milieu || Math.abs(b[1]) > 11.400) return null; for (let t = b[1] - .5, t0 = t; t <= t0 + 1; t += .05) { const n = note(t); if (n > b[0]) b = [n, t]; } return b[1];
  }

  /* ---------- l'histogramme ---------- */
  let histo = null;
  function compte() { if (!E.img() || !volet.querySelector("[data-histo]")) return; histo = m.compte(E.img(), sansBord(E.r())); dessineHisto(); }
  function dessineHisto() {
    volet.querySelectorAll("canvas[data-histo]").forEach(c => {
      if (!histo) return; const w = c.width = c.clientWidth * 2 || 536, h = c.height = c.clientHeight * 2 || 120, x = c.getContext("2d"), q = c.dataset.histo, l = q === "tout" ? [["r", "#ff4d5e"], ["v", "#43d17a"], ["b", "#4d86ff"]] : [[q === "t" ? "l" : q, { t: "#8d86ab", r: "#b0404d", v: "#2f8f56", b: "#3a62b4" }[q]]]; x.clearRect(0, 0, w, h); x.globalCompositeOperation = l.length > 1 ? "lighter" : "source-over";
      for (const [k, coul] of l) { const n = histo[k], t = [...n].slice(2, 253).sort((a, b) => b - a), mx = Math.max(1, t[6] * 1.15); x.fillStyle = coul; x.globalAlpha = l.length > 1 ? .75 : .55; x.beginPath(); x.moveTo(0, h); for (let i = 0; i < 256; i++) { const v = ((n[i - 1] || n[i]) + 2 * n[i] + (n[i + 1] || n[i])) / 4; x.lineTo(i / 255 * w, h - Math.min(1, v / mx) * h * .96); } x.lineTo(w, h); x.fill(); }
    });
  }

  /* ---------- la courbe ---------- */
  const COUCHES = [["t", "Tout"], ["r", "Rouge"], ["v", "Vert"], ["b", "Bleu"]], DROITE = [[0, 0], [1, 1]];
  const COURBES = [["Douce", [[0, 0], [.25, .21], [.75, .79], [1, 1]]], ["Forte", [[0, 0], [.25, .15], [.75, .85], [1, 1]]], ["Mate", [[0, .1], [.25, .25], [.75, .77], [1, .93]]], ["Claire", [[0, 0], [.5, .62], [1, 1]]], ["Sombre", [[0, 0], [.5, .38], [1, 1]]], ["Inversée", [[0, 1], [1, 0]]]];
  const pointsDe = () => (lis("courbe." + mem.courbe) || DROITE).map(p => p.slice()).sort((a, b) => a[0] - b[0]);
  function dessineCourbe() {
    const s = volet.querySelector(".st-courbe svg"); if (!s) return; const p = pointsDe(), f = StudioMoteur.spline(p); let d = ""; for (let i = 0; i <= 64; i++) d += `${i ? "L" : "M"}${(i / 64 * 100).toFixed(2)} ${(100 - borne(f(i / 64), 0, 1) * 100).toFixed(2)}`;
    s.querySelector(".c").setAttribute("d", d); const g = volet.querySelector(".st-courbe"); g.dataset.c = mem.courbe; const l = [...g.querySelectorAll("i")]; p.forEach((a, i) => { const e = l[i] || g.appendChild(D.createElement("i")); e.dataset.i = i; e.style.left = a[0] * 100 + "%"; e.style.top = (1 - a[1]) * 100 + "%"; }); l.slice(p.length).forEach(e => e.remove());      // les mêmes points, déplacés : refaits à chaque geste, ils perdraient le double-clic
  }
  const poseCourbe = (p, suite, nom) => change(r => { r.courbe = Object.assign({}, r.courbe, { [mem.courbe]: p.map(a => a.map(v => Math.round(v * 1000) / 1000)) }); }, nom || "Courbe", suite);
  function tireCourbe(ev) {
    const g = ev.target.closest(".st-courbe"); if (!g || ev.button) return; ev.preventDefault(); const r = g.getBoundingClientRect(), ou = e => [borne((e.clientX - r.left) / r.width, 0, 1), borne(1 - (e.clientY - r.top) / r.height, 0, 1)], suite = "courbe" + ev.timeStamp; let p = pointsDe(), i = ev.target.dataset.i;
    if (i == null) { const a = ou(ev); i = p.findIndex(b => b[0] > a[0]); if (i < 0) i = p.length; if (p.some(b => Math.abs(b[0] - a[0]) < .02)) return; p.splice(i, 0, a); poseCourbe(p, suite); } else i = +i;
    const bouts = p.length, id = ev.pointerId; V.geste(true); try { g.setPointerCapture(id); } catch (e) {}
    const va = e => { const a = ou(e), loin = e.clientY < r.top - 34 || e.clientY > r.bottom + 34 || e.clientX < r.left - 34 || e.clientX > r.right + 34, q = p.map(b => b.slice()); if (loin && bouts > 2 && i > 0 && i < bouts - 1) q.splice(i, 1); else { a[0] = borne(a[0], i ? q[i - 1][0] + .01 : 0, i < bouts - 1 ? q[i + 1][0] - .01 : 1); q[i] = a; } poseCourbe(q, suite); dessineCourbe(); };      // tiré hors du cadre, un point s'en va
    const fin = () => { V.geste(false); g.removeEventListener("pointermove", va); g.removeEventListener("pointerup", fin); g.removeEventListener("pointercancel", fin); dessineCourbe(); marque(); }; g.addEventListener("pointermove", va); g.addEventListener("pointerup", fin); g.addEventListener("pointercancel", fin); dessineCourbe();
  }

  /* ---------- les roues de l'ambiance ---------- */
  const ZONES = [["omb", "Ombres"], ["moy", "Moyens"], ["hau", "Clairs"], ["tout", "Partout"]];
  const roue = ([k, nom]) => { const v = lis("eta." + k) || [0, 0, 0]; return `<div class="st-roue" data-roue="${k}"><b>${nom}</b><div style="background:radial-gradient(closest-side,#8b8799,transparent),conic-gradient(from 90deg,${ROUE})" title="Tirer le point : vers une couleur, plus loin pour plus de force. Double-clic : remettre"><i style="left:${50 + Math.cos(v[0] * Math.PI / 180) * v[1] / 2}%;top:${50 + Math.sin(v[0] * Math.PI / 180) * v[1] / 2}%"></i></div>${rang(`eta.${k}.2`, { nom: "" })}</div>`; };
  function tireRoue(ev) {
    const b = ev.target.closest(".st-roue>div:not(.rang)"); if (!b || ev.button) return; ev.preventDefault(); const k = b.parentNode.dataset.roue, r = b.getBoundingClientRect(), suite = "roue" + ev.timeStamp, id = ev.pointerId; V.geste(true); try { b.setPointerCapture(id); } catch (e) {}
    const va = e => { const x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1, f = Math.min(1, Math.hypot(x, y)), t = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; change(q => { const z = ((q.eta = q.eta || {})[k] || [0, 0, 0]).slice(); z[0] = Math.round(t); z[1] = Math.round(f * 100); q.eta[k] = z; }, "Ambiance", suite); const i = b.firstElementChild; i.style.left = 50 + Math.cos(t * Math.PI / 180) * f * 50 + "%"; i.style.top = 50 + Math.sin(t * Math.PI / 180) * f * 50 + "%"; };
    const fin = () => { V.geste(false); b.removeEventListener("pointermove", va); b.removeEventListener("pointerup", fin); b.removeEventListener("pointercancel", fin); marque(); }; b.addEventListener("pointermove", va); b.addEventListener("pointerup", fin); b.addEventListener("pointercancel", fin); va(ev);
  }

  /* ---------- « Mes filtres » : gardés pour tous les sites de cet ordinateur ---------- */
  const DISQUE = window.ATELIER_DISQUE, COMMUN = "commun/filtres.json", ICI = "mep-mes-filtres"; let miens = [];
  const chargeMiens = async () => { try { miens = JSON.parse((DISQUE ? await DISQUE.texte(COMMUN) : localStorage.getItem(ICI)) || "[]").filter(f => f && f.id && f.r); } catch (e) { miens = []; } if (mem.outil === "filtres") montre(); };
  async function gardeMiens() { const t = JSON.stringify(miens); try { if (DISQUE) await DISQUE.ecrit(COMMUN, t); else localStorage.setItem(ICI, t); return true; } catch (e) { E.dit("Pas gardé : " + e.message, 8000); return false; } }
  const COULEURS = Object.keys(RE).concat(["courbe", "niv", "tsl", "bn", "eta", "rem", "duo", "fx"]);      // ce qui fait l'allure d'une image, sans son cadre
  const extrait = (r, cles) => { const n = {}; cles.forEach(k => { if (r[k] != null) n[k] = JSON.parse(JSON.stringify(r[k])); }); return n; };
  function fond(r) {                  // le filtre se fond dans les réglages : tout ce qu'il fait devient visible et modifiable
    const f = r.filtre, k = f && (f.f == null ? 100 : f.f) / 100; if (!f || !f.r) return; const q = f.r;
    for (const c in RE) if (q[c] != null) { const v = (r[c] == null ? RE[c].def || 0 : r[c]) + q[c] * k; r[c] = arrondi(borne(v, RE[c].min, RE[c].max), RE[c].pas); }
    for (const c of ["courbe", "niv"]) if (q[c]) r[c] = Object.assign({}, q[c], r[c]);
    if (q.tsl) { r.tsl = r.tsl || {}; for (const c in q.tsl) r.tsl[c] = (r.tsl[c] || [0, 0, 0]).map((v, i) => Math.round(borne(v + q.tsl[c][i] * k, -100, 100))); }
    if (q.bn) r.bn = Object.assign({}, q.bn, { f: Math.round((q.bn.f == null ? 100 : q.bn.f) * k) }); if (q.duo) r.duo = Object.assign({}, q.duo, { f: Math.round((q.duo.f == null ? 100 : q.duo.f) * k) });
    if (q.eta) { r.eta = Object.assign({}, r.eta); for (const c in q.eta) if (!r.eta[c]) r.eta[c] = Array.isArray(q.eta[c]) ? [q.eta[c][0], Math.round(q.eta[c][1] * k), Math.round(q.eta[c][2] * k)] : q.eta[c]; }
    if (q.fx) r.fx = q.fx.map(e => Object.assign({}, e, { f: Math.round((e.f == null ? 100 : e.f) * k) })).concat(r.fx || []); delete r.filtre;
  }

  /* ---------- les outils ---------- */
  const FORMES = [["", "Libre"], ["o", E.film ? "D'origine" : "Comme la photo"], ["1", "Carré"], ["0.8", "Portrait 4:5"], ["0.5625", "Story 9:16"], ["1.7778", "Large 16:9"], ["1.5", "Photo 3:2"], ["1.3333", "Classique 4:3"], ["2.3333", "Bandeau 21:9"], ["3", "Bannière 3:1"], ["0.7071", "Affiche A4, A3"], ["x", "Autre…"]];
  const TAILLES = [["", "À sa taille"], ["1080x1080", "Instagram, carré (1080 × 1080)"], ["1080x1350", "Instagram, portrait (1080 × 1350)"], ["1080x1920", "Story, réel (1080 × 1920)"], ["1200x630", "Lien partagé, Facebook (1200 × 630)"], ["1640x624", "Couverture Facebook (1640 × 624)"], ["1920x1080", "Écran (1920 × 1080)"], ["1800x1200", "Site, grande image (1800 × 1200)"], ["800x800", "Vignette (800 × 800)"]];
  const pres = (a, b) => Math.abs(a / b - 1) < .004;
  const OUTILS = {
    filtres: {
      nom: "Filtres", trace: "filtres",
      html() {
        const r = E.r(), f = r.filtre, id = f && f.id, x = [["", "Aucun", {}]].concat(miens.map(q => [q.id, q.nom, q.r])), gr = (titre, l, a) => `<h5 id="st-fam-${a}">${titre}</h5><div class="st-grille">${l.join("")}</div>`;
        return `<button class="st-auto" data-a="auto" title="Lumière et couleurs, d'après ce que contient l'image. Chaque réglage se retouche ensuite dans « Régler »">✦ Améliorer automatiquement</button>${f ? `<div class="st-actif">${rang("filtre.f", { nom: "Force" })}<div class="st-deux"><button data-a="fond" title="Chaque réglage du filtre passe dans « Régler » et « Effets », pour le changer">Ouvrir ses réglages</button><button data-a="sansfiltre">Retirer</button></div></div>` : ""}
          <div class="st-puces">${[["miens", "Les miens"]].concat(FI.FAMILLES).map(([a, n]) => `<button data-va="${a}">${n}</button>`).join("")}</div>
          ${gr("Les miens", x.map(([i, n]) => { const t = tuile(i, n, { on: i === (id || "") }); return i ? `<div class="st-mien">${t}<button class="pic" data-mien="${i}" title="Renommer ou supprimer ce filtre">${ic("points")}</button></div>` : t; }).concat(`<button class="st-tuile plus" data-a="gardefiltre" title="Les réglages et les effets de cette image deviennent un filtre, pour d'autres images et d'autres sites"><i>${ic("plus")}</i><span>Garder le mien</span></button>`), "miens")}
          ${FI.FAMILLES.map(([a, n]) => gr(n, FI.LISTE.filter(q => q.fam === a).map(q => tuile(q.id, q.nom, { on: q.id === id })), a)).join("")}`;
      },
      pose() { vignettes(t => t.dataset.filtre == null ? null : avecFiltre(t.dataset.filtre)); },
    },
    recadrer: {
      nom: "Recadrer", trace: "recadrer", vue: { cadre: 1 },
      html() {
        const r = E.r(), i = E.img(), c = StudioGeo.complet(r.cadre), [W, K] = StudioGeo.tourne(i.l, i.h, c), f = E.forme_ ? E.forme_() : +c.r || 0, o = W / K, connu = FORMES.find(x => +x[0] && pres(+x[0], f)) || FORMES.find(x => +x[0] && pres(1 / x[0], f)), on = v => v === "" ? !f : v === "o" ? f && pres(f, o) : v === "x" ? f && !connu && !pres(f, o) : f && !pres(f, o) && connu && connu[0] === v, debout = f ? f < 1 : 0;
        const dessin = v => { const x = v === "" || v === "x" ? 1.25 : v === "o" ? o : connu && connu[0] === v && f ? f : +v, l = Math.min(26, 20 * Math.sqrt(x)), h = Math.min(26, l / x); return `<b><i style="width:${(h * x).toFixed(1)}px;height:${h.toFixed(1)}px"${v === "" || v === "x" ? ` class="libre"` : ""}></i></b>`; };
        const t = r.taille || [], [pl, ph] = StudioGeo.taille(i.l, i.h, c);
        return `<div class="st-formes">${FORMES.map(([v, n]) => `<button data-forme="${v}" class="${on(v) ? "on" : ""}">${dessin(v)}<span>${n}</span></button>`).join("")}</div>
          ${on("x") || mem.autre ? `<div class="st-champ"><span>Forme</span><span class="st-fois"><input type="number" data-autre="0" min="1" step="1" value="${mem.autre ? mem.autre[0] : Math.round(f * 100) / 100}"> × <input type="number" data-autre="1" min="1" step="1" value="${mem.autre ? mem.autre[1] : 1}"></span></div>` : ""}
          <div class="st-deux"><button data-a="bascule" ${f && !pres(f, 1) ? "" : "disabled"} title="Debout ou couché">${ic("swap")}${debout ? "Coucher" : "Mettre debout"}</button><button data-a="recadre" title="Retrouver toute l'image">${ic("remet")}Tout remettre</button></div>
          ${E.sousFormes ? E.sousFormes() : ""}${rang("cadre.a")}
          <div class="st-deux"><button data-a="niveau" title="Cherche les lignes presque droites de l'image (sol, mur, horizon) et les met d'aplomb">Redresser tout seul</button><button data-a="trace" title="Tirer un trait sur ce qui devrait être droit : un sol, un mur, un mât">Suivre une ligne</button></div>
          <div class="st-quatre"><button data-a="g" title="Un quart de tour vers la gauche">${ic("gauche")}</button><button data-a="d" title="Un quart de tour vers la droite">${ic("droite")}</button><button data-a="mh" title="Miroir : la gauche à droite">${ic("mh")}</button><button data-a="mv" title="Miroir : le haut en bas">${ic("mv")}</button></div>
          ${E.sousFormes ? E.sousFormes("bouge") : ""}
          ${sect("perspective", "Perspective et objectif", ["cadre.pv", "cadre.ph", "cadre.lent"], rangs("cadre.pv", "cadre.ph", "cadre.lent"))}
          ${E.film ? "" : sect("taille", "Taille exacte", ["taille"], `<label class="st-champ"><span>Pour</span><select data-taille>${TAILLES.map(([v, n]) => `<option value="${v}"${v === t.join("x") ? " selected" : ""}>${n}</option>`).join("")}</select></label><div class="st-champ"><span>En points</span><span class="st-fois"><input type="number" data-cote="0" min="1" max="16000" value="${t[0] || ""}" placeholder="${pl}"> × <input type="number" data-cote="1" min="1" max="16000" value="${t[1] || ""}" placeholder="${ph}"></span></div><p>Le cadre prend cette forme, et l'image sort à cette taille.</p>`)}
          ${sect("reperes", "Repères et coins", ["cadre.vide"], choixLocal("grille", "Repères", [["tiers", "Tiers"], ["or", "Nombre d'or"], ["croix", "Milieux"], ["diago", "Diagonales"], ["fine", "Quadrillage"], ["rien", "Aucun"]], V.grille) + (E.film ? "" : coche("cadre.vide", c.vide, "Laisser le cadre dépasser de l'image", "Les coins vides restent transparents, ou prennent le fond choisi dans « Bords »")))}
          <button class="st-bout fort" data-a="fini">Terminé</button>`;
      },
    },
    regler: {
      nom: "Régler", trace: "regler",
      html() {
        const r = E.r();
        return `<div class="st-histo"><canvas data-histo="tout"></canvas><button data-a="alerte" class="${V.alerte() ? "on" : ""}" title="Montre en rouge ce qui est brûlé (blanc sans détail), en bleu ce qui est bouché (noir sans détail)">Brûlé, bouché</button></div>
          <button class="st-auto" data-a="auto" title="Lumière et couleurs, d'après ce que contient l'image">✦ Améliorer automatiquement</button>
          ${sect("lumiere", "Lumière", ["expo", "contr", "hl", "omb", "bla", "noi", "lumi"], rangs("expo", "contr", "hl", "omb", "bla", "noi", "lumi"))}
          ${sect("couleur", "Couleur", ["temp", "tein", "vib", "sat"], rangs("temp", "tein") + `<button class="st-bout" data-a="gris" title="Puis cliquer sur l'image, sur quelque chose qui devrait être gris ou blanc : un mur, un tissu, un cheveu blanc">${ic("pipe")}Choisir un point gris</button>` + rangs("vib", "sat"))}
          ${sect("details", "Détails", ["clar", "text", "voile", "nett", "nettr", "nettm", "brul", "bruc"], rangs("clar", "text", "voile", "nett") + (r.nett ? rangs("nettr", "nettm") : "") + rangs("brul", "bruc"))}
          ${sect("courbe", "Courbe", ["courbe"], () => suiteLocale("courbe", COUCHES) + `<div class="st-courbe"><canvas data-histo="${mem.courbe}"></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="g" d="M25 0V100M50 0V100M75 0V100M0 25H100M0 50H100M0 75H100M0 100L100 0"/><path class="c"/></svg></div><p>Cliquer ajoute un point ; tiré dehors, ou d'un double-clic, il s'en va.</p><div class="st-puces">${COURBES.map(([n], i) => `<button data-courbe="${i}">${n}</button>`).join("")}</div>`)}
          ${sect("niveaux", "Niveaux", ["niv"], () => suiteLocale("niv", COUCHES) + `<canvas class="st-niv" data-histo="${mem.niv}"></canvas>` + [0, 1, 2, 3, 4].map(i => rang(`niv.${mem.niv}.${i}`)).join(""))}
          ${sect("parcouleur", "Couleur par couleur", ["tsl"], () => `<div class="st-teintes">${TEINTES.map(([k, n, h]) => `<button data-teinte="${k}" class="${mem.teinte === k ? "on" : ""}${r.tsl && r.tsl[k] ? " mis" : ""}" style="background:${okhex(.7, .17, h)}" title="${n}"></button>`).join("")}<button class="pic" data-a="quelle" title="Cliquer une couleur sur l'image pour la choisir ici">${ic("pipe")}</button></div><b class="st-sous">${TEINTES.find(t => t[0] === mem.teinte)[1]}</b>${(h => rang(`tsl.${mem.teinte}.0`, { piste: `linear-gradient(90deg,${[-45, 0, 45].map(d => okhex(.7, .16, h + d)).join(",")})` }) + rang(`tsl.${mem.teinte}.1`, { piste: `linear-gradient(90deg,#8b8799,${okhex(.7, .19, h)})` }) + rang(`tsl.${mem.teinte}.2`, { piste: `linear-gradient(90deg,${okhex(.3, .1, h)},${okhex(.7, .16, h)},${okhex(.93, .05, h)})` }))(TEINTES.find(t => t[0] === mem.teinte)[2])}`)}
          ${sect("ambiance", "Ambiance", ["eta"], () => `<div class="st-roues">${ZONES.map(roue).join("")}</div>${rangs("eta.bal", "eta.fond")}`)}
          ${sect("nb", "Noir et blanc", ["bn"], () => coche("bn", r.bn, "En noir et blanc") + (r.bn ? rang("bn.f") + `<p>À quel point chaque couleur devient claire ou sombre :</p>` + TEINTES.map(([k, , h]) => rang("bn." + k, { piste: `linear-gradient(90deg,#1c1926,${okhex(.7, .16, h)},#fff)` })).join("") : ""))}
          ${sect("remplace", "Remplacer une couleur", ["rem"], () => (r.rem || []).map((x, i) => `<div class="st-rem"><div class="st-champ"><input type="color" data-k="rem.${i}.de" value="${x.de}" title="La couleur à changer"><button class="pic" data-pipe="rem.${i}.de" title="La prendre sur l'image">${ic("pipe")}</button><b>devient</b><input type="color" data-k="rem.${i}.en" value="${x.en}" title="La nouvelle couleur"><button class="pic" data-otem="${i}" title="Oublier ce remplacement">${ic("jette")}</button></div>${rang(`rem.${i}.tol`)}${rang(`rem.${i}.f`)}${coche(`rem.${i}.lum`, x.lum, "Prendre aussi sa clarté")}</div>`).join("") + ((r.rem || []).length < 4 ? `<button class="st-bout" data-a="remplace">${ic("pipe")}Cliquer la couleur à changer</button>` : ""))}
          ${sect("duo", "Peindre en quelques couleurs", ["duo"], () => r.duo ? `<div class="st-duo">${r.duo.c.map((c, i) => `<span><input type="color" data-duo="${i}" value="${Array.isArray(c) ? c[0] : c}">${r.duo.c.length > 2 ? `<button data-duoote="${i}" title="Retirer">×</button>` : ""}</span>`).join("")}${r.duo.c.length < 6 ? `<button data-a="duoplus" title="Une couleur de plus">${ic("plus")}</button>` : ""}<button data-a="duotourne" title="Dans l'autre sens">${ic("swap")}</button></div>${rang("duo.f")}` : `<p>Du plus sombre au plus clair, l'image se peint avec vos couleurs.</p><div class="st-puces">${FI.LISTE.filter(f => f.fam === "duo").map(f => `<button class="st-degrade" data-duode="${f.id}" title="${esc(f.nom)}" style="background:linear-gradient(90deg,${f.r.duo.c.join(",")})"></button>`).join("")}</div>`)}
          <button class="st-bout" data-a="plat" title="Retire les réglages, pas le cadre ni les effets">${ic("remet")}Remettre tous les réglages à zéro</button>`;
      },
      pose() { compte(); dessineCourbe(); },
    },
    effets: {
      nom: "Effets", trace: "effets",
      html() {
        const l = E.r().fx || []; if (mem.fx >= l.length) mem.fx = l.length - 1;
        return `${l.length ? `<div class="st-pile">${l.map((e, i) => `<div class="st-fx${i === mem.fx ? " ouvert" : ""}${e.off ? " off" : ""}" data-i="${i}"><h4><button data-ouvre="${i}">${esc(FX.EFFETS[e.t].nom)}</button>${FX.EFFETS[e.t].code && /\btir\b/.test(FX.EFFETS[e.t].code) || e.t === "croquis" ? `<button class="pic" data-hasard="${i}" title="Un autre tirage">${ic("de")}</button>` : ""}${l.length > 1 ? `<button class="pic" data-monte="${i}" title="Le passer avant"${i ? "" : " disabled"}>${ic("haut")}</button>` : ""}<button class="pic" data-oeil="${i}" title="${e.off ? "Montrer" : "Cacher"}">${ic(e.off ? "non" : "oeil")}</button><button class="pic" data-ote="${i}" title="Retirer cet effet">${ic("jette")}</button></h4>${i === mem.fx ? `<div class="st-corps">${reglesEffet(e, i)}</div>` : ""}</div>`).join("")}</div>` : ""}
          <div class="st-puces">${FX.FAMILLES.map(([a, n]) => `<button data-va="${a}">${n}</button>`).join("")}</div>
          ${FX.FAMILLES.map(([a, n]) => `<h5 id="st-fam-${a}">${n}</h5><div class="st-grille">${Object.keys(FX.EFFETS).filter(k => FX.EFFETS[k].fam === a).map(k => tuile(k, FX.EFFETS[k].nom, { sorte: "effet" })).join("")}</div>`).join("")}`;
      },
      pose() { vignettes(t => t.dataset.effet ? avecEffet(t.dataset.effet, true) : null); },
      get vue() { const e = (E.r().fx || [])[mem.fx]; return e ? vueEffet(e, mem.fx) : null; },
    },
    local: {
      nom: "Par endroits", trace: "local",
      html() {
        const l = E.r().loc || []; if (mem.loc >= l.length) mem.loc = l.length - 1; const x = l[mem.loc], i = mem.loc, P = `loc.${i}.`, compte_ = {}, nomDeZ = z => { compte_[z.g] = (compte_[z.g] || 0) + 1; return NOMSZ[z.g] + (compte_[z.g] > 1 ? " " + compte_[z.g] : ""); };
        return `<p class="st-dit">${l.length ? "Une autre zone :" : "Éclairer un visage, assombrir un fond, adoucir un bord : la retouche n'agit que dans une zone. Choisir comment la montrer :"}</p>
          <div class="${E.sujet ? "st-quatre" : "st-trois"}">${sortesZ().map(g => `<button data-zone="${g}" title="${AIDEZ[g]}">${ic(ICZ[g] || g)}<span>${NOMSZ[g]}</span></button>`).join("")}</div>
          ${l.length ? `<div class="st-pile">${l.map((e, j) => `<div class="st-fx${j === i ? " ouvert" : ""}${e.off ? " off" : ""}"><h4><button data-locouvre="${j}">${ic(ICZ[e.z.g] || e.z.g)}${nomDeZ(e.z)}</button><button class="pic" data-locdouble="${j}" title="Dupliquer">${ic("copie")}</button><button class="pic" data-locoeil="${j}" title="${e.off ? "Montrer" : "Cacher"}">${ic(e.off ? "non" : "oeil")}</button><button class="pic" data-locote="${j}" title="Retirer">${ic("jette")}</button></h4></div>`).join("")}</div>` : ""}
          ${x ? `<div class="st-corps">${reglesZone(P, x.z)}</div>
          <h5>Tout prêts</h5><div class="st-puces">${Object.entries(PRETS).map(([k, [n, , a]]) => `<button data-pret="${k}"${a ? ` title="${esc(a)}"` : ""} class="${pareil(x, k) ? "on" : ""}">${n}</button>`).join("")}</div>
          ${rang(P + "f", { nom: "Force" })}
          ${[["loclum", "Lumière", ["expo", "contr", "hl", "omb", "bla", "noi"]], ["loccoul", "Couleur", ["temp", "tein", "vib", "sat"]], ["locdet", "Détails", ["clar", "text", "voile", "nett", "brul", "flou"]]].map(([id, n, l]) => { const c = l.map(k => P + "r." + k); return sect(id, n, c, rangs(...c)); }).join("")}` : ""}`;
      },
      get vue() { const i = mem.loc, e = (E.r().loc || [])[i]; return e && !e.off ? vueZone(`loc.${i}.z`, () => !Object.keys(((E.r().loc || [])[i] || {}).r || {}).length) : null; },
    },
    bords: {
      nom: "Bords", trace: "bords",
      html() {
        const b = E.r().bord || {}, f = b.format || "";
        return `<div class="st-grille">${BORDS.map(([id, n, q]) => tuile(id, n, { sorte: "bord", on: JSON.stringify(q) === JSON.stringify(E.r().bord || {}) })).join("")}</div>
          <p>Mettre dans une forme sans rien couper :</p><div class="st-puces">${[["", "Non"], ["1", "Carré"], ["0.8", "4:5"], ["0.5625", "Story"], ["1.7778", "16:9"], ["1.5", "3:2"]].map(([v, n]) => `<button data-k="bord.format" data-v="${v}" class="${String(f) === v ? "on" : ""}">${n}</button>`).join("")}</div>
          ${rangs("bord.marge", "bord.bas")}
          <div class="st-champ"><span>Fond</span>${suite_("bord.fond", [["couleur", "Couleur"], ["flou", "Flou", "La photo elle-même, agrandie et floue"], ["", "Aucun", "Transparent : l'image sort en png ou en webp"]], /^#/.test(b.fond) ? "couleur" : b.fond || "")}</div>
          ${/^#/.test(b.fond) ? teinte_("bord.fond", b.fond, "Couleur", true) : ""}${rangs("bord.coin", "bord.omb")}${b.omb ? rangs("bord.ombf", "bord.ombd") : ""}
          ${E.r().bord ? `<button class="st-bout" data-remet="bord" data-nom="Bords">${ic("remet")}Sans bords</button>` : ""}`;
      },
      pose() { vignettes(t => t.dataset.bord == null ? null : avecBord(t.dataset.bord)); },
    },
  };
  /* ---------- une zone : comment on la montre, et le pinceau qui la retouche ---------- */
  const NOMSZ = { pinceau: "Pinceau", rond: "Rond", bande: "Bande", degrade: "Dégradé", lumiere: "Clair, foncé", couleur: "Couleur", sujet: "Sujet" }, ICZ = { pinceau: "zpinceau", lumiere: "zlumiere", couleur: "zcouleur" };
  const AIDEZ = { pinceau: "Peindre la zone à la main", rond: "Un ovale, à poser sur un visage, un corps, un projecteur", bande: "Une bande, à travers toute l'image", degrade: "D'un côté plein, de l'autre rien", lumiere: "Les parties sombres, moyennes ou claires de l'image", couleur: "Tout ce qui a la couleur qu'on montre : un ciel, un costume, un tapis", sujet: "La personne ou l'objet qu'on voit d'abord, trouvé tout seul ; ou tout le reste" }, sortesZ = () => Object.keys(NOMSZ).filter(g => g !== "sujet" || E.sujet);
  const PRETS = {                     // nom, réglages, aide
    clair: ["Éclaircir", { expo: .6, omb: 20 }], sombre: ["Assombrir", { expo: -.8, hl: -15 }], peau: ["Peau douce", { text: -65, clar: -18, omb: 8 }, "Lisse la peau sans effacer les traits"], regard: ["Regard vif", { expo: .45, clar: 25, sat: 15, nett: 35 }, "À passer sur les yeux"], dents: ["Dents blanches", { sat: -60, expo: .35, temp: -12 }],
    ciel: ["Ciel profond", { expo: -.35, sat: 25, temp: -18, voile: 22 }], chaud: ["Réchauffer", { temp: 32, tein: 4 }], froid: ["Refroidir", { temp: -32 }], eclat: ["Faire ressortir", { clar: 35, contr: 14, vib: 22 }], eteint: ["Éteindre", { sat: -55, contr: -15, expo: -.3 }], flou: ["Flouter", { flou: 45 }], net: ["Plus net", { nett: 60, text: 20 }], bn: ["Noir et blanc", { sat: -100 }, "Avec « Tout autour », le reste de l'image perd ses couleurs, pas la zone"],
  };
  const pareil = (x, k) => JSON.stringify(Object.entries(x.r || {}).sort()) === JSON.stringify(Object.entries(PRETS[k][1]).sort());
  const modeP = z => z.g === "pinceau" ? mem.main || "plus" : mem.main;      // "", on tire la zone ; "plus" ou "moins", on peint
  function reglesZone(P, z) {
    const g = z.g, peint = modeP(z), k = P + "z.";
    return suite_(k + "inv", g === "sujet" ? [["", "Le sujet"], ["1", "Le fond"]] : [["", g === "lumiere" || g === "couleur" ? "Ces points" : "Dans la zone"], ["1", "Tout autour"]], z.inv ? 1 : "")
      + (g === "lumiere" ? `<div class="st-puces">${[["0,35", "Les sombres"], ["30,70", "Les moyens"], ["65,100", "Les clairs"]].map(([v, n]) => `<button data-zlum="${v}" data-pour="${k}" class="${v === (z.mi == null ? 0 : z.mi) + "," + (z.ma == null ? 35 : z.ma) ? "on" : ""}">${n}</button>`).join("")}</div>${rang(k + "mi")}${rang(k + "ma")}` : g === "couleur" ? teinte_(k + "co", z.co || "#808080", "Couleur", true) + rang(k + "tol") : "") + (g === "sujet" ? `<button class="st-bout" data-a="sujet">${ic("sujet")}Changer ce qui est le sujet</button>` : g === "degrade" || g === "pinceau" ? "" : rang(k + "d"))
      + `<div class="st-seg st-mains" role="group">${(g === "pinceau" ? [["plus", "zpinceau", "Peindre", "Peindre la zone sur l'image. ⌥ efface"], ["moins", "gomme", "Effacer", "Enlever ce qui déborde"]] : [["", "main", /^(lumiere|couleur|sujet)$/.test(g) ? "Regarder" : "Tirer", "Déplacer la zone sur l'image"], ["plus", "zpinceau", "Ajouter", "Agrandir la zone au pinceau"], ["moins", "gomme", "Enlever", "Creuser la zone au pinceau"]]).map(([v, i, n, a]) => `<button data-main="${v}" title="${a}" class="${peint === v ? "on" : ""}">${ic(i)}<span>${n}</span></button>`).join("")}</div>`
      + (peint ? rangs("@pin.r", "@pin.d", "@pin.f") + (E.film ? "" : coche("@pin.c", mem.pin.c, "Ne pas déborder", "Le pinceau s'arrête aux contours : il ne prend que ce qui ressemble à ce qu'il touche en son milieu")) : "") + `<label class="st-coche" title="La zone se montre en rouge"><input type="checkbox" data-voile${mem.voile ? " checked" : ""}>Voir la zone</label>${z.t && z.t.length && g !== "pinceau" ? `<button class="st-bout" data-sanstraits="${P}">${ic("remet")}Oublier les coups de pinceau</button>` : ""}`;
  }
  const vueZone = (chemin, vide) => ({
    zone: () => lis(chemin), pose: (z, s) => change(r => ecris(r, chemin, z), "Zone", s), voile: () => !!mem.voile || !!vide && vide(),
    pinceau() {
      const z = lis(chemin), mode = z && modeP(z); if (!mode) return null; const q = mem.pin; return { r: q.r / 100, d: q.d, f: q.f, c: !E.film && q.c ? 1 : 0, e: mode === "moins" ? 1 : 0,
        grossit: k => { q.r = borne(Math.round(q.r * k * 100) / 100, .2, 40); souvenir("pinceau", q); valeurs(); V.peint(); },
        fini: () => { trait_ = ""; montre(); },
        trait: (t, s) => { change(r => { const z = lis(chemin, r); z.t = (z.t || []).slice(0, trait_ === s ? -1 : undefined).concat(t); trait_ = s; }, t.e ? "Effacer au pinceau" : "Peindre", s); } };
    },
  });
  let trait_ = "";
  const BORDS = [["rien", "Aucun", {}], ["blanc", "Cadre blanc", { marge: 6, fond: "#ffffff" }], ["noir", "Cadre noir", { marge: 6, fond: "#0b0a10" }], ["instant", "Instantané", { marge: 6, bas: 18, fond: "#fbfaf5" }], ["flouc", "Carré flou", { format: "1", fond: "flou" }], ["floust", "Story floue", { format: "0.5625", fond: "flou" }], ["ronds", "Coins ronds", { coin: 18 }], ["cercle", "Pastille", { coin: 100 }], ["ombre", "Ombre portée", { marge: 10, omb: 55, ombf: 50, ombd: 40 }], ["carte", "Carte", { marge: 9, fond: "#eeeaf8", coin: 10, omb: 35, ombf: 45, ombd: 35 }], ["musee", "Marge de musée", { marge: 22, fond: "#ffffff" }], ["lavande", "Cadre lavande", { marge: 6, fond: "#9781ff" }]];
  const choixLocal = (cle, nom, l, v) => `<label class="st-champ"><span>${nom}</span><select data-local="${cle}">${l.map(([a, b]) => `<option value="${a}"${a === v ? " selected" : ""}>${b}</option>`).join("")}</select></label>`;
  const suiteLocale = (cle, l) => `<div class="st-seg">${l.map(([a, b]) => `<button data-onglet="${cle}" data-v="${a}" class="${mem[cle] === a ? "on" : ""}${lis((cle === "niv" ? "niv." : "courbe.") + a) ? " mis" : ""}">${b}</button>`).join("")}</div>`;
  function reglesEffet(e, i) {
    const E_ = FX.EFFETS[e.t], P = `fx.${i}.`;
    const un = ([k, d]) => d[1] === "couleur" ? teinte_(P + k, FX.valeur(e, k), d[0], true) : d[1] === "choix" ? (d[3].length < 4 && d[3].every(c => c[1].length < 12) ? `<div class="st-champ"><span>${esc(d[0])}</span>${suite_(P + k, d[3].map(c => [c[0], esc(c[1])]), FX.valeur(e, k))}</div>` : choix(P + k, d[3], FX.valeur(e, k), d[0])) : d[1] === "point" ? `<p class="st-dit">${esc(d[0])} : le point à tirer sur l'image.</p>` : rang(P + k);
    return Object.entries(E_.r).map(un).join("") + rang(P + "f") + choix(P + "z.g", [["", "Partout"]].concat(Object.entries({ pinceau: "Là où je peins", rond: "Dans un rond", bande: "Dans une bande", degrade: "D'un côté (dégradé)", lumiere: "Selon la lumière", couleur: "Sur une couleur" }), E.sujet ? [["sujet", "Sur le sujet"]] : []), e.z && e.z.g || "", "Où") + (e.z && e.z.g ? reglesZone(P, e.z) : "") + choix(P + "m", FX.MELANGES, e.m || "", "Mélange");
  }
  function vueEffet(e, i) {           // ce qui se tire sur l'image : la zone, sinon le point de l'effet
    if (e.off) return null; if (e.z && e.z.g) return vueZone(`fx.${i}.z`);
    const p = Object.entries(FX.EFFETS[e.t].r).find(x => x[1][1] === "point"); return p ? { point: () => ((E.r().fx || [])[i] || {})[p[0]], depart: p[1][2], pose: (v, s) => change(r => { r.fx[i][p[0]] = v; }, p[1][0], s) } : null;
  }
  const filtreDe = id => FI.de(id) || miens.find(f => f.id === id) || null;
  const avecFiltre = id => { const r = sansBord(E.r()); if (!id) { delete r.filtre; return r; } const f = filtreDe(id); return f ? Object.assign({}, r, { filtre: { id, r: f.r, f: r.filtre && r.filtre.id === id ? r.filtre.f : 100 } }) : null; };
  const avecEffet = (t, seul) => { const r = sansBord(E.r()); return Object.assign({}, r, { fx: (seul ? [] : r.fx || []).concat(FX.neuf(t)) }); };
  function poseBord(r, id) {          // la pastille est un rond : l'image s'y met en carré
    const q = BORDS.find(b => b[0] === id)[2], i = E.img(); if (Object.keys(q).length) r.bord = Object.assign({}, q); else delete r.bord;
    if (id === "cercle") { const c = StudioGeo.complet(r.cadre), [l, h] = StudioGeo.taille(i.l, i.h, c); if (!pres(l, h)) { r.cadre = Object.assign({}, StudioGeo.plusGrand(i.l, i.h, Object.assign({}, c, { r: 1 }), 1), { auto: 1 }); delete r.cadre.v; } } return r;
  }
  const avecBord = id => poseBord(sansBord(E.r()), id);
  Object.assign(OUTILS, E.outils || {});

  /* ---------- montrer un outil ---------- */
  function montre(o) {
    if (o !== undefined) { if (V.finTrace) V.finTrace(); if (V.enPipette()) V.pipette(null); if (o !== mem.outil) { if (mem.outil !== "recadrer") mem.avant = mem.outil; mem.outil = o; volet.scrollTop = 0; if (o) souvenir("outil", o); } }
    rail.querySelectorAll("button").forEach(b => { b.classList.toggle("on", b.dataset.outil === mem.outil); b.setAttribute("aria-pressed", b.dataset.outil === mem.outil); });
    const O = OUTILS[mem.outil]; file = []; volet.hidden = !O; if (!O || !E.img() && !O.sansImage) { volet.innerHTML = ""; V.outil(null); return; }
    const h = volet.scrollTop, f = D.activeElement && volet.contains(D.activeElement) && D.activeElement.dataset.k, t = f && D.activeElement.type; volet.innerHTML = `<h3>${O.nom}</h3>` + (E.entete ? E.entete(mem.outil) : "") + O.html() + (E.pied ? E.pied(mem.outil) : ""); volet.scrollTop = h; volet.querySelectorAll("input[type=range][data-k]").forEach(i => { const d = borneDe(i.dataset.k); remplit(i, d.def * (d.unite || 1)); });
    if (f) { const e = volet.querySelector(`input[type=${t}][data-k="${f}"]`); if (e) e.focus({ preventScroll: true }); } marque(); V.outil(O.vue || null); if (O.pose) O.pose();
  }
  function marque() {                 // un point sur ce qui a changé : les outils, les groupes
    const r = E.r(), a = E.film && !E.img() ? {} : { filtres: !!r.filtre, recadrer: E.recadre_ ? E.recadre_() : !!r.cadre || !!r.taille, regler: COULEURS.some(k => k !== "fx" && r[k] != null), effets: !!r.fx, local: !!r.loc, bords: !!r.bord }; rail.querySelectorAll("button").forEach(b => b.classList.toggle("mis", !!a[b.dataset.outil] || !!(OUTILS[b.dataset.outil].mis && OUTILS[b.dataset.outil].mis())));
    volet.querySelectorAll("[data-sect]").forEach(s => s.classList.toggle("mis", (s.dataset.cles || "").split(" ").some(k => k && touche(k))));
  }
  function valeurs() {                // les curseurs et les cases suivent la recette, sans que le volet se refasse
    const a = D.activeElement; volet.querySelectorAll(".rang input[data-k]").forEach(i => { const d = borneDe(i.dataset.k), u = d.unite || 1, v0 = lis(i.dataset.k), v = arrondi((v0 == null ? d.def : v0) * u, d.pas), def = arrondi(d.def * u, d.pas); if (i.type === "range") { if (+i.value !== v) i.value = v; remplit(i, def); } else if (i !== a) { const t = v === def ? "" : String(v); if (i.value !== t) i.value = t; } i.parentNode.classList.toggle("mis", v !== def); }); marque();
  }
  rail.innerHTML = outils.map(k => `<button data-outil="${k}" aria-pressed="false">${ic(OUTILS[k].trace)}<span>${OUTILS[k].nom}</span></button>`).join("");
  rail.onclick = ev => { const b = ev.target.closest("[data-outil]"); if (b) montre(b.dataset.outil === mem.outil && !volet.hidden && E.repliable ? "" : b.dataset.outil); };

  /* ---------- les gestes dans le volet ---------- */
  const nomDe = k => { const d = borneDe(k); return d.nom || (/^rem|^duo/.test(k) ? "Couleur" : "Réglage"); };
  function saisit(ev) {               // un curseur, une case, une couleur, un menu
    const i = ev.target, k = i.dataset.k; if (!k) return; const fini = ev.type === "change"; let v;
    if (i.type === "checkbox") { if (!fini) return; if (k === "bn") { change(r => { if (i.checked) r.bn = { f: 100 }; else delete r.bn; }, "Noir et blanc"); montre(); return; } v = i.checked ? 1 : null; if (k[0] === "@") { met(k, v, /^@pin/.test(k) ? "" : nomDe(k)); montre(); return; } if (k === "cadre.vide") { V.pose({ vide: i.checked ? 1 : 0 }, null, null, "Laisser dépasser"); return; } change(r => ecris(r, k, v), nomDe(k)); return; }
    if (i.tagName === "SELECT" && /^fx\.\d+\.z\.g$/.test(k)) { if (!fini) return; const n = k.split(".")[1]; mem.main = ""; if (!i.value) { change(r => { delete r.fx[n].z; }, "Où agit l'effet"); montre(); } else neuveZone(i.value, z => change(r => { const e = r.fx[n], t = e.z && e.z.t; e.z = e.z && POIGNEES_Z.test(e.z.g) && POIGNEES_Z.test(z.g) ? Object.assign(e.z, { g: z.g }) : z; if (t) e.z.t = t; }, "Où agit l'effet")); return; }
    if (i.tagName === "SELECT") { if (!fini) return; met(k, i.value === "" ? null : i.value, nomDe(k)); montre(); return; }
    if (i.tagName === "TEXTAREA" || i.type === "text") { if (fini) E.fige(); else met(k, i.value, nomDe(k), "e" + k); return; }
    if (i.type === "color") { met(k, i.value, nomDe(k), fini ? null : "c" + k); if (fini && E.fige) E.fige(); return; }
    const d = borneDe(k), u = d.unite || 1, t = i.value === "" ? null : +i.value; if (t != null && !isFinite(t)) return; v = t == null ? null : borne(t, d.min, d.max) / u; if (u !== 1 && v != null) v = Math.round(v * 1e5) / 1e5;
    const autre = [...i.parentNode.querySelectorAll("input")].find(j => j !== i), w = v == null ? arrondi(d.def * u, d.pas) : arrondi(v * u, d.pas), def = arrondi(d.def * u, d.pas);
    if (autre) { if (autre.type === "range") { autre.value = w; remplit(autre, def); } else autre.value = w === def ? "" : w; } if (i.type === "range") remplit(i, def); i.parentNode.classList.toggle("mis", w !== def);
    if (fini) { if (E.fige) E.fige(); V.geste(false); if (k === "cadre.a") { V.penche = false; V.peint(); } const r = E.r(); const suite = { nett: "nettr", "bord.omb": "bord.ombf", "suj.cont.e": "suj.cont.co", "suj.omb.f": "suj.omb.fl" }[k]; if (suite && !!volet.querySelector(`[data-k="${suite}"]`) !== !!lis(k, r)) montre(); return; }      // ce qui ne se règle qu'une fois celui-là choisi
    V.geste(true); if (k === "cadre.a") V.penche = true;
    if (/^cadre\.(a|pv|ph|lent)$/.test(k)) V.pose({ [k.slice(6)]: v || 0 }, "s" + k, null, d.nom); else met(k, w === def ? null : v, nomDe(k), "s" + k); marque();
  }
  volet.addEventListener("input", ev => { if (ev.target.dataset.k) saisit(ev); else special(ev); }); volet.addEventListener("change", ev => { if (ev.target.dataset.k) saisit(ev); else special(ev); });
  function special(ev) {
    const i = ev.target, s = i.dataset, fini = ev.type === "change";
    if (s.voile !== undefined) { if (fini) { mem.voile = i.checked ? 1 : 0; V.peint(); } }
    else if (s.local === "grille" && fini) { V.grille = i.value; V.peint(); }
    else if (s.taille !== undefined && fini) taille(i.value ? i.value.split("x").map(Number) : null);
    else if (s.cote && fini) { const t = (E.r().taille || [...volet.querySelectorAll("[data-cote]")].map(c => +c.value || +c.placeholder)).slice(); if (!i.value) { taille(null); return; } t[s.cote] = borne(Math.round(+i.value) || 1, 1, 16000); taille(t); }
    else if (s.autre && fini) { mem.autre = mem.autre || [1, 1]; mem.autre[s.autre] = Math.max(.01, +i.value || 1); V.forme(mem.autre[0] / mem.autre[1], "Forme du cadre"); }
    else if (s.duo) change(r => { const c = r.duo.c[s.duo]; r.duo.c[s.duo] = Array.isArray(c) ? [i.value, c[1]] : i.value; }, "Couleurs", fini ? null : "duo" + s.duo);
    else if (E.champ) E.champ(ev);
  }
  function taille(t) { const i = E.img(), c = StudioGeo.complet(E.r().cadre); change(r => { if (t) { r.taille = t; if (!pres(c.l * StudioGeo.tourne(i.l, i.h, c)[0] / (c.h * StudioGeo.tourne(i.l, i.h, c)[1]), t[0] / t[1])) r.cadre = Object.assign({}, StudioGeo.plusGrand(i.l, i.h, Object.assign({}, c, { r: t[0] / t[1] }), t[0] / t[1]), { auto: 1 }); else r.cadre = Object.assign({}, c, { r: t[0] / t[1] }); } else delete r.taille; }, "Taille exacte"); montre(); }
  const GESTES = {
    auto: () => { change(r => Object.assign(r, ameliore()), "Améliorer automatiquement"); E.dit("Améliorée. Chaque réglage se change dans « Régler »", 5000); montre(); },
    fond: () => { change(fond, "Ouvrir le filtre"); ["lumiere", "couleur"].forEach(k => { mem.ouverts[k] = 1; }); montre("regler"); }, sansfiltre: () => { change(r => { delete r.filtre; }, "Sans filtre"); montre(); },
    async gardefiltre() {
      const r = JSON.parse(JSON.stringify(E.r())); fond(r); const x = extrait(nettoie(r), COULEURS); if (!Object.keys(x).length) { E.dit("Régler d'abord l'image : ses réglages deviendront un filtre", 6000); return; } const a = await E.question({ titre: "Garder ces réglages", corps: `<label>Nom<input type="text" data-c="nom" maxlength="40" value="Mon filtre${miens.length ? " " + (miens.length + 1) : ""}"></label>`, boutons: [["", "Annuler"], ["ok", "Garder", "fort"]] });
      if (!a.r) return; miens = miens.concat({ id: "moi-" + Date.now().toString(36), nom: a.nom || "Mon filtre", r: x }); if (await gardeMiens()) E.dit("Gardé dans « Les miens »", 5000); montre();
    },
    bascule: () => { const c = StudioGeo.complet(E.r().cadre); if (c.r) { V.forme(1 / c.r, "Debout ou couché"); const t = E.r().taille; if (t) change(r => { r.taille = [t[1], t[0]]; }, "Debout ou couché", "x"); } montre(); },
    recadre: () => { mem.autre = null; change(r => { delete r.cadre; delete r.taille; }, "Cadre d'origine"); montre(); },
    niveau: () => { const a = niveau(); if (a == null) { E.dit("Aucune ligne droite trouvée : « Suivre une ligne » la montre à la main", 6000); return; } const b = borne(-Math.round(a * 10) / 10, -45, 45); if (Math.abs(b - (StudioGeo.complet(E.r().cadre).a)) < .1) E.dit("Elle est déjà droite", 4000); else { V.pose({ a: b }, null, null, "Redresser"); E.dit(`Redressée de ${String(Math.abs(b)).replace(".", ",")}°`, 4000); } montre(); },
    trace: () => { E.dit("Tirer un trait le long de ce qui devrait être droit", 8000); V.trace(t => { V.pose({ a: borne(Math.round((StudioGeo.complet(E.r().cadre).a - t) * 10) / 10, -45, 45) }, null, null, "Redresser"); E.dit(""); montre(); }); },
    g: () => { V.quart(-1); montre(); }, d: () => { V.quart(1); montre(); }, mh: () => { V.miroir("h"); montre(); }, mv: () => { V.miroir("v"); montre(); }, fini: () => E.fini && E.fini(),
    alerte: () => { V.alerte(!V.alerte()); montre(); }, sujet: () => montre("sujet"),
    gris: () => { E.dit("Cliquer sur l'image, sur ce qui devrait être gris ou blanc", 9000); V.pipette(p => { const [t, n] = blancsDe(p.c); change(r => { r.temp = t; r.tein = n; }, "Point gris"); E.dit(""); montre(); }, { nu: 1 }); },
    quelle: () => { E.dit("Cliquer une couleur sur l'image", 8000); V.pipette(p => { mem.teinte = proche(p.c); E.dit(""); montre(); }, { nu: 1 }); },
    remplace: () => { E.dit("Cliquer sur l'image la couleur à changer", 8000); V.pipette(p => { change(r => { r.rem = (r.rem || []).concat({ de: p.hex, en: okhex(.62, .2, (teinteDe(p.c) + 140) % 360), tol: 40, f: 100 }); }, "Remplacer une couleur"); E.dit(""); montre(); }, { nu: 1 }); },
    duoplus: () => { change(r => { const c = r.duo.c.map(x => Array.isArray(x) ? x[0] : x), n = c.length - 1; c.splice(n, 0, melange(c[n - 1], c[n])); r.duo.c = c; }, "Couleurs"); montre(); }, duotourne: () => { change(r => { r.duo.c = r.duo.c.map(x => Array.isArray(x) ? x[0] : x).reverse(); }, "Couleurs"); montre(); },
    plat: () => { change(r => { COULEURS.forEach(k => { if (k !== "fx") delete r[k]; }); }, "Réglages à zéro"); montre(); },
  };
  async function mien(id) {           // un filtre à soi : son nom, ou sa fin
    const f = miens.find(x => x.id === id); if (!f) return; const a = await E.question({ titre: "Ce filtre", corps: `<label>Nom<input type="text" data-c="nom" maxlength="40" value="${esc(f.nom)}"></label><p>Le supprimer ne change pas les images qui s'en servent déjà.</p>`, boutons: [["", "Annuler"], ["jette", "Supprimer", "danger"], ["ok", "Renommer", "fort"]] });
    if (!a.r) return; miens = a.r === "jette" ? miens.filter(x => x.id !== id) : miens.map(x => x.id === id ? Object.assign({}, x, { nom: a.nom || x.nom }) : x); await gardeMiens(); montre();
  }
  const teinteDe = c => { const [r, v, b] = c.map(x => lin(x / 255)), l = Math.cbrt(.4122214708 * r + .5363325363 * v + .0514459929 * b), M = Math.cbrt(.2119034982 * r + .6806995451 * v + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * v + .6299787005 * b); return (Math.atan2(.0259040371 * l + .7827717662 * M - .808675766 * s, 1.9779984951 * l - 2.428592205 * M + .4505937099 * s) * 180 / Math.PI + 360) % 360; };
  const proche = c => { const t = teinteDe(c); return TEINTES.slice().sort((a, b) => Math.abs((a[2] - t + 540) % 360 - 180) - Math.abs((b[2] - t + 540) % 360 - 180))[0][0]; }, melange = (a, b) => "#" + [1, 3, 5].map(i => Math.round((parseInt(a.substr(i, 2), 16) + parseInt(b.substr(i, 2), 16)) / 2).toString(16).padStart(2, "0")).join("");
  const POIGNEES_Z = /^(rond|bande|degrade)$/;
  function neuveZone(g, suite) {      // « Une couleur » la demande d'abord, sur l'image
    if (g === "sujet") { E.sujet().then(oui => { if (oui) { suite({ g }); montre("local" === mem.outil ? "local" : undefined); } else montre(); }); return; }
    if (g !== "couleur") { suite(g === "pinceau" ? { g, t: [] } : g === "lumiere" ? { g, mi: 0, ma: 35, d: 40 } : centre(g)); montre(); return; }
    E.dit("Cliquer la couleur sur l'image", 9000); V.pipette(p => { E.dit(""); suite({ g, co: p.hex, tol: 35, d: 50 }); montre(); }, { nu: 1 });
  }
  const centre = g => { const i = E.img(), c = StudioGeo.complet(E.r().cadre), [x, y] = V.source(.5, .5), [W, K] = StudioGeo.tourne(i.l, i.h, c), k = Math.max(c.l * W, c.h * K) / Math.max(i.l, i.h); return { g, x: +x.toFixed(4), y: +y.toFixed(4), l: +(k * .2).toFixed(4), h: +(k * (g === "rond" ? .2 : .14)).toFixed(4), a: 0, d: 50 }; };      // une zone neuve, au milieu de ce qu'on voit
  volet.addEventListener("click", ev => {
    const b = ev.target.closest("button"); if (!b || b.disabled || !volet.contains(b)) return; const s = b.dataset, r0 = E.r();
    if (s.a) { if (GESTES[s.a]) GESTES[s.a](); else if (E.gestes && E.gestes[s.a]) E.gestes[s.a](b); } else if (E.clic && E.clic(b, ev)) return;
    else if (s.plie !== undefined) { const c = b.closest("[data-sect]"), id = c.dataset.sect; mem.ouverts[id] = mem.ouverts[id] ? 0 : 1; souvenir("ouverts", mem.ouverts); montre(); const n = volet.querySelector(`[data-sect="${id}"]`); if (n && mem.ouverts[id]) n.scrollIntoView({ block: "nearest" }); }
    else if (s.remet && s.remet[0] === "@") { s.remet.split(" ").forEach(k => met(k, null, "Remettre : " + s.nom, "remet" + ev.timeStamp)); E.fige(); montre(); }
    else if (s.remet) { change(r => s.remet.split(" ").forEach(k => { if (k.includes(".")) ecris(r, k, null); else delete r[k]; }), "Remettre : " + s.nom); if (/^cadre/.test(s.remet)) V.pose({}, null, null, "Remettre : " + s.nom); montre(); }
    else if (s.va) { const t = volet.querySelector("#st-fam-" + s.va); if (t) volet.scrollTo({ top: t.offsetTop - 40, behavior: "smooth" }); }
    else if (s.filtre !== undefined) { V.essai = null; const id = s.filtre, f = id && filtreDe(id); change(r => { if (!f || r.filtre && r.filtre.id === id) delete r.filtre; else r.filtre = { id, nom: f.nom, r: JSON.parse(JSON.stringify(f.r)), f: 100 }; }, f ? "Filtre " + f.nom : "Sans filtre"); montre(); }
    else if (s.mien) mien(s.mien);
    else if (s.effet) { V.essai = null; change(r => { r.fx = (r.fx || []).concat(FX.neuf(s.effet)); }, FX.EFFETS[s.effet].nom); mem.fx = (E.r().fx || []).length - 1; montre(); volet.scrollTo({ top: 0, behavior: "smooth" }); }
    else if (s.bord !== undefined) { V.essai = null; change(r => { poseBord(r, s.bord); }, "Bords"); montre(); }
    else if (s.forme !== undefined) { mem.autre = s.forme === "x" ? [3, 2] : null; const i = E.img(), c = StudioGeo.complet(r0.cadre), [W, K] = StudioGeo.tourne(i.l, i.h, c); if (r0.taille) change(r => { delete r.taille; }, "Forme du cadre", "forme"); V.forme(s.forme === "" ? 0 : s.forme === "o" ? W / K : s.forme === "x" ? 1.5 : +s.forme); montre(); }
    else if (s.courbe) { const p = COURBES[s.courbe][1]; poseCourbe(p, null, "Courbe " + COURBES[s.courbe][0]); montre(); }
    else if (s.onglet) { mem[s.onglet] = s.v; montre(); }
    else if (s.teinte) { mem.teinte = s.teinte; montre(); }
    else if (s.pipe) { const k = s.pipe; E.dit("Cliquer la couleur sur l'image", 8000); V.pipette(p => { met(k, p.hex, "Couleur"); E.dit(""); montre(); }, { nu: /^rem|\.z\.co$/.test(k) ? 1 : 0 }); }
    else if (s.otem) { change(r => r.rem.splice(+s.otem, 1), "Oublier un remplacement"); montre(); }
    else if (s.duode) { change(r => { r.duo = { c: FI.recette(s.duode).duo.c.slice(), f: 100 }; }, "Peindre en quelques couleurs"); montre(); }
    else if (s.duoote) { change(r => { r.duo.c.splice(+s.duoote, 1); }, "Couleurs"); montre(); }
    else if (s.ouvre) { mem.fx = mem.fx === +s.ouvre ? -1 : +s.ouvre; mem.main = ""; montre(); }
    else if (s.hasard) { change(r => { r.fx[s.hasard].tir = 1 + Math.floor(Math.random() * 99); }, "Autre tirage"); }
    else if (s.monte) { const i = +s.monte; change(r => { r.fx.splice(i - 1, 0, r.fx.splice(i, 1)[0]); }, "Ordre des effets"); mem.fx = i - 1; montre(); }
    else if (s.oeil) { change(r => { const e = r.fx[s.oeil]; if (e.off) delete e.off; else e.off = 1; }, "Montrer ou cacher"); montre(); }
    else if (s.ote) { change(r => r.fx.splice(+s.ote, 1), "Retirer un effet"); mem.fx = Math.min(mem.fx, (E.r().fx || []).length - 1); montre(); }
    else if (s.zone) neuveZone(s.zone, z => { change(r => { r.loc = (r.loc || []).concat({ z, r: POIGNEES_Z.test(z.g) ? { expo: .5 } : {} }); }, "Retouche par endroits"); mem.loc = E.r().loc.length - 1; mem.main = ""; mem.ouverts.loclum = 1; });
    else if (s.main !== undefined) { mem.main = s.main; montre(); }
    else if (s.pret) { const k = s.pret; change(r => { const l = r.loc[mem.loc]; l.r = pareil(l, k) ? {} : Object.assign({}, PRETS[k][1]); }, PRETS[k][0]); montre(); }
    else if (s.zlum) { const [a, c] = s.zlum.split(",").map(Number); change(r => { ecris(r, s.pour + "mi", a); ecris(r, s.pour + "ma", c); }, "Selon la lumière"); montre(); }
    else if (s.sanstraits) { change(r => { delete lis(s.sanstraits + "z", r).t; }, "Oublier les coups de pinceau"); mem.main = ""; montre(); }
    else if (s.locouvre) { mem.loc = +s.locouvre; mem.main = ""; montre(); }
    else if (s.locdouble) { change(r => { const c = JSON.parse(JSON.stringify(r.loc[s.locdouble])); if (c.z.x != null) { c.z.x += .06; c.z.y += .06; } r.loc.push(c); }, "Dupliquer"); mem.loc = E.r().loc.length - 1; montre(); }
    else if (s.locoeil) { change(r => { const e = r.loc[s.locoeil]; if (e.off) delete e.off; else e.off = 1; }, "Montrer ou cacher"); montre(); }
    else if (s.locote) { change(r => r.loc.splice(+s.locote, 1), "Retirer"); mem.loc = Math.min(mem.loc, (E.r().loc || []).length - 1); montre(); }
    else if (s.k && s.v !== undefined) {      // un bouton qui pose une valeur
      const k = s.k; if (k[0] === "@") met(k, s.v === "" ? null : s.v, nomDe(k)); else if (k === "bord.fond") change(r => { r.bord = r.bord || {}; if (s.v === "couleur") r.bord.fond = /^#/.test(r.bord.fond) ? r.bord.fond : "#ffffff"; else if (s.v) r.bord.fond = s.v; else delete r.bord.fond; if (!r.bord.marge && !r.bord.format && s.v) r.bord.marge = 6; }, "Fond");
      else if (k === "bord.format") change(r => { r.bord = Object.assign({}, r.bord, { format: s.v }); if (!s.v) delete r.bord.format; else if (!r.bord.fond) r.bord.fond = "flou"; }, "Forme sans couper");
      else change(r => ecris(r, k, s.v === "" ? null : /\.(inv)$/.test(k) ? 1 : s.v), nomDe(k)); montre();
    }
  });
  volet.addEventListener("dblclick", ev => {
    const c = ev.target.closest(".st-courbe"), r = ev.target.closest(".st-roue>div:not(.rang)"); if (c) { const b = c.getBoundingClientRect(), p = pointsDe(), i = p.findIndex(a => Math.hypot(a[0] * b.width - ev.clientX + b.left, (1 - a[1]) * b.height - ev.clientY + b.top) < 14); if (i > 0 && i < p.length - 1) { p.splice(i, 1); poseCourbe(p, null, "Retirer un point"); dessineCourbe(); marque(); } }      // le point lui-même a été redessiné entre les deux clics
    if (r) { const k = r.parentNode.dataset.roue; change(q => { if (q.eta && q.eta[k]) { q.eta[k][0] = q.eta[k][1] = 0; } }, "Ambiance"); montre(); }
  });
  volet.addEventListener("pointerdown", ev => { tireCourbe(ev); tireRoue(ev); });
  let survole = null, mi = 0;         // la souris sur une vignette : l'image entière l'essaie
  const essaie = t => { clearTimeout(mi); if (t === survole) return; survole = t; mi = setTimeout(() => { if (E.essaie && E.essaie(t)) return; const s = t && t.dataset, r = !t ? null : s.filtre != null ? avecFiltre(s.filtre) : s.effet ? avecEffet(s.effet) : s.bord ? avecBord(s.bord) : E.essaieR && E.essaieR(s) || null; if (!r && !V.essai) return; V.essai = r ? Object.assign({}, r, s.bord || r.suj && s.filtre == null && !s.effet || !E.r().bord ? null : { bord: E.r().bord }, E.r().sur ? { sur: E.r().sur } : null) : null; V.peint(); }, t ? 110 : 40); };
  volet.addEventListener("pointermove", ev => { if (ev.pointerType === "mouse") essaie(ev.target.closest(".st-tuile:not(.plus),[data-survol]")); }); volet.addEventListener("pointerleave", () => essaie(null)); volet.addEventListener("click", () => { clearTimeout(mi); survole = null; }, true);
  volet.addEventListener("scroll", () => { if (survole) essaie(null); }, { passive: true });
  V.apres = () => { if (mem.outil === "regler") compte(); };
  chargeMiens(); const surDisque = ev => { if (((ev.detail || {}).chemins || []).includes(COMMUN)) chargeMiens(); }; if (DISQUE) window.addEventListener("atelier-disque", surDisque);

  return {
    tuile, vignettes, borneDe, mem, met, nuances,
    repose() { const O = OUTILS[mem.outil]; if (O && O.pose && !volet.hidden) O.pose(); },      // les vignettes, quand ce qu'elles montrent vient de changer
    montre, marque, valeurs, nettoie, lis, ecris, rang, rangs, sect, suite: suite_, choix, teinte: teinte_, coche, ic, change, COULEURS, extrait, ameliore, souvenir, outil: () => mem.outil, deplie: id => !!mem.ouverts[id], avant: () => mem.avant, premier: () => { const o = souvenir("outil"); return outils.includes(o) ? o : outils[0]; },
    synchro: () => { if (survole) { V.essai = null; survole = null; if (E.essaie) E.essaie(null); } montre(); }, ferme() { file = []; if (roule) F.cancelAnimationFrame(roule); window.removeEventListener("atelier-disque", surDisque); },
  };
}
