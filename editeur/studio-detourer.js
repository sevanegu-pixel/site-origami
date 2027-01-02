/* Origami Atelier : l'outil « Détourer » du Studio photo et du Studio vidéo. Montrer ce qu'on garde, puis l'habiller : sans fond, un autre fond, un contour, une ombre, une autre place. Le calcul est dans studio-sujet.js (et studio-vif.js pour ce qui bouge), et rien ne sort de cet ordinateur.
   StudioDetoure.outil(E, o) → { outil, traces, clic, touche, essaie, vue, assure, … }. E est l'établi du studio (voir studio-vue.js) ; o : { image(suite) : choisir une image du site ou de l'ordinateur, suite(sa source, son nom) ; nomDe(source) ; autres() : combien d'autres images ouvertes ; surAutres() : les détourer aussi ; texte() : en écrire un derrière le sujet, seule() : faux dans une image posée, où il n'y a pas de texte }.
   Dans un film, o a aussi : { film: 1, volet() : le volet ; cible() : ce qu'on règle, { c: le morceau ou l'objet posé, g: "video", "image" ou "fige", pose: vrai s'il est posé par-dessus le film } ; suivre : ce qui suit les gens (studio-suivre.js) ; etat() : où en est le détourage de chaque image ; ouvert() : le volet vient de s'ouvrir ; oublie(geste) : ne plus détourer }. Une image du film se détoure comme une photo ; dans une vidéo, on montre quelqu'un une fois, l'appli le suit, et me.main vaut "clic" (en garder un de plus), "corrige", "ote", "voit" (on regarde la découpe) ou "".
   On est toujours dans l'un de ces deux moments : on choisit (me.main = "clic", "ote", "plus" ou "moins" : l'image d'origine, ce qui s'en va assombri), ou on regarde le résultat (me.main = "" : le sujet se tire, s'agrandit, se tourne à la souris).
   StudioDetoure.borneDe(clé, recette), nettoie(recette, dans un film ?) : les réglages « suj.… » de la recette, pour studio-panneaux.js. */
"use strict";
const StudioDetoure = (() => {
  const copie = o => JSON.parse(JSON.stringify(o)), borne = (v, a, b) => Math.max(a, Math.min(b, v)), r4 = v => Math.round(v * 1e4) / 1e4;
  /* nom, de, à, pas, au départ, aide */
  const B = {
    fin: ["Finesse", 0, 100, 1, 35, "Les cheveux, les franges : à droite, mèche par mèche ; à gauche, un bord plus simple"], dec: ["Rentrer, élargir", -100, 100, 1, 0, "À gauche, le bord rentre : un liseré de l'ancien fond s'en va"], doux: ["Adoucir", 0, 100, 1, 0, "Un bord qui fond"], trou: ["Boucher les trous", 0, 100, 1, 0, "Les petits trous et les fentes d'abord, puis les grands : ce qu'on voit entre un bras et le corps se bouche vers la droite"], net: ["Ôter l'ancien fond", 0, 100, 1, 100, "Enlève du bord la couleur qu'y avait laissée l'ancien fond"],
    cal: ["Calmer", 0, 100, 1, 50, "D'une image à l'autre : à droite, ce qui saute un instant s'efface ; à gauche, chaque image est découpée pour elle-même"],
    "fond.a": ["Angle", -180, 180, 1, 90], "fond.z": ["Taille", 100, 400, 1, 100], "fond.x": ["De côté", -100, 100, 1, 0], "fond.y": ["De haut en bas", -100, 100, 1, 0], "fond.fl": ["Flou", 0, 100, 1, 0], "fond.f": ["Force", 0, 100, 1, 50],
    "cont.e": ["Épaisseur", 0, 100, 1, 0], "omb.f": ["Force", 0, 100, 1, 0], "omb.fl": ["Flou", 0, 100, 1, 30], "omb.d": ["Distance", 0, 100, 1, 30], "omb.a": ["Direction", -180, 180, 1, 60],
    "pl.z": ["Taille", 5, 400, 1, 100], "pl.a": ["Angle", -180, 180, 1, 0], "pl.x": ["De côté", -100, 100, .5, 0], "pl.y": ["De haut en bas", -100, 100, .5, 0],
  }, FORCES = { flou: 45, nb: 100, nuit: 60 };
  function borneDe(k, r) {
    const c = k.slice(4), q = B[c] || ["", 0, 100, 1, 0], d = { nom: q[0], min: q[1], max: q[2], pas: q[3], def: q[4], aide: q[5] }; if (c === "fond.f") { const g = ((r.suj || {}).fond || {}).g; if (FORCES[g] != null) d.def = FORCES[g]; if (g === "flou") d.nom = "Flou"; } if (c === "pl.x" || c === "pl.y") d.unite = 100; return d;
  }
  function nettoie(r, film) {
    const s = r.suj; if (!s) return; for (const k of ["fin", "dec", "doux", "net", "trou", "cal"]) if (s[k] === B[k][4]) delete s[k]; for (const k of ["p", "t"]) if (s[k] && !s[k].length) delete s[k]; if (s.fond && !s.fond.g) delete s.fond;
    for (const g of ["fond", "cont", "omb", "pl"]) { const o = s[g]; if (!o) continue; for (const k in o) if (o[k] == null || o[k] === "" || B[g + "." + k] && o[k] === borneDe(`suj.${g}.${k}`, r).def) delete o[k]; if (!Object.keys(o).length) delete s[g]; } if (film ? !Object.keys(s).length : !s.p && !s.t && !["fond", "cont", "omb"].some(k => s[k])) delete r.suj;      // dans une vidéo, le sujet n'est pas dans la recette : on le suit
  }

  /* des tenues toutes prêtes : le fond, le contour et l'ombre d'un coup */
  const TENUES = [
    ["rien", "Sans fond", { fond: { g: "vide" } }], ["blanc", "Fond blanc", { fond: { g: "uni", co: "#ffffff" } }], ["portrait", "Fond flou", { fond: { g: "flou" } }],
    ["colle", "Autocollant", { fond: { g: "vide" }, cont: { e: 22, co: "#ffffff" }, omb: { f: 45, fl: 18, d: 14 } }], ["ciseaux", "Aux ciseaux", { fond: { g: "uni", co: "#efe7d6" }, cont: { e: 34, co: "#ffffff", g: "taille" }, omb: { f: 42, fl: 8, d: 16 } }], ["nb", "Seul en couleur", { fond: { g: "nb" } }],
    ["nuit", "Projecteur", { fond: { g: "nuit", f: 78 } }], ["aura", "Halo", { fond: { g: "nuit", f: 90 }, omb: { f: 100, fl: 62, d: 0, co: "#9781ff" } }], ["affiche", "Affiche", { fond: { g: "deg", c1: "#9781ff", c2: "#1b1038", ro: 1 }, omb: { f: 55, fl: 40, d: 30 } }],
    ["studio", "Au studio", { fond: { g: "deg", c1: "#ffffff", c2: "#c9c8d1", ro: 1 }, omb: { f: 45, fl: 28, d: 30, a: -35, g: "sol" } }], ["pop", "Découpe pop", { fond: { g: "uni", co: "#ffd23f" }, cont: { e: 12, co: "#0b0a10" }, omb: { f: 100, fl: 0, d: 24, a: 45, co: "#ff3f7f" } }], ["noir", "Fond noir", { fond: { g: "uni", co: "#0b0a10" } }],
  ];
  const FONDS = [["", "Tel quel"], ["vide", "Aucun"], ["uni", "Couleur"], ["deg", "Dégradé"], ["flou", "Flou"], ["nb", "Noir et blanc"], ["nuit", "Assombri"], ["image", "Une image"]];
  const MAINS = { clic: ["Garder", "clicplus", "Cliquer sur l'image ce qu'il faut garder : une personne, un objet. ⌥ clic enlève."], ote: ["Enlever", "clicmoins", "Cliquer ce qui est de trop : cela retourne au fond."], plus: ["Peindre", "zpinceau", "Peindre ce qui manque. ⌥ efface."], moins: ["Effacer", "gomme", "Passer sur ce qui dépasse. ⌥ repeint."] };

  const MAINSV = { clic: ["Ajouter", "clicplus", "Cliquer sur une autre personne : elle sera gardée aussi."], corrige: ["Corriger", "pipe", "Aller là où la découpe se trompe, puis cliquer sur la bonne personne : tout se recale autour de cet instant."], ote: ["Enlever", "clicmoins", "Cliquer sur quelqu'un qu'il ne faut plus garder."] };

  function outil(E, o) {
    const traces = {
      sujet: "M12 4.500a3 3 0 1 0 .01 0M6.500 20v-3.500a5.500 5.500 0 0 1 11 0V20M3 7V4.500A1.500 1.500 0 0 1 4.500 3H7M17 3h2.500A1.500 1.500 0 0 1 21 4.500V7M21 17v2.500M3 17v2.500", clicplus: "M5 4l6.500 15 2-6 6-2zM17 3v6M14 6h6", clicmoins: "M5 4l6.500 15 2-6 6-2zM14 6h6",
      derriere: "M4 4h9v9H4zM16 10h4v10H10v-4",
    };
    const m = E.m, me = { main: "clic", seul: "" }; let cherche = false, enVol = false, suite = null, vu = null, lent = false, chaud = false, minute = 0, de = null, suiteP = "", chez = 0, instant = "";
    const P = () => o.volet ? o.volet() : E.P, S = () => E.r().suj || {}, montre = () => { if (P().outil() === "sujet") P().montre(); }, cible = () => o.film ? o.cible() : null, bouge = () => { const q = cible(); return !!q && q.g === "video"; }, plein = () => { const q = cible(); return !!q && !q.pose; };      // bouge : une vidéo, où l'on suit quelqu'un ; plein : un morceau du film, derrière lequel il n'y a rien
    const aSujet = s => { if (bouge()) return (cible().c.su || []).some(x => x.l && !x.off); s = s || S(); return !!((s.p || []).some(p => !p[2]) || (s.t || []).some(t => !t.e)); }, change = (fn, nom, st) => E.change(r => { r.suj = r.suj || {}; fn(r.suj, r); }, nom, st);
    const ici_ = () => o.film ? E.cle() + "@" + Math.round(E.temps() * 1e4) : E.cle(), repos = () => { me.main = !aSujet() ? "clic" : StudioSujet.change(S()) ? "" : bouge() ? "voit" : "clic"; };
    const memeImage = () => { const n = ici_(); if (n !== instant) { instant = n; vu = null; suite = null; } if (chez === E.cle()) return; chez = E.cle(); repos(); };
    const choisit = () => !!me.main, brosse = () => me.main === "plus" || me.main === "moins", tenue = s => { const r = { suj: { p: [[0, 0]] } }; for (const k of ["fond", "cont", "omb"]) if (s[k]) r.suj[k] = copie(s[k]); nettoie(r); return JSON.stringify(["fond", "cont", "omb"].map(k => r.suj[k] ? Object.entries(r.suj[k]).sort() : 0)); };      // la même tenue, dans quelque ordre qu'elle soit écrite
    const tenues = () => plein() ? TENUES.filter(t => t[0] !== "rien").map(t => t[0] === "colle" ? [t[0], t[1], Object.assign({}, t[2], { fond: { g: "uni", co: "#9781ff" } })] : t) : TENUES, fonds = () => (plein() ? FONDS.filter(f => f[0] !== "vide") : FONDS).map(f => o.film && f[0] === "image" ? [f[0], "Image, vidéo"] : f);      // un film n'est jamais transparent
    const dit = (t, ms) => E.dit(t, ms), rate = e => { console.warn("détourer", e); dit("Pas détouré : " + (e && e.message || e), 9000); };

    /* ---------- trouver, montrer ---------- */
    async function trouve(nom) {      // tout seul ; rend vrai si c'est trouvé
      if (cherche || !E.img()) return false; if (bouge()) { const oui = await o.suivre.auto(E.cle(), { sans: 1 }); if (oui) repos(); montre(); return oui; } const i = E.img(), ici = E.cle(); cherche = true; montre(); dit("Je cherche le sujet…");
      try {
        const p = await StudioSujet.auto(m, i); if (E.cle() !== ici || !i.t) return false; if (!p) { dit("Rien ne se détache nettement : cliquer sur l'image ce qu'il faut garder", 8000); return false; }
        await StudioSujet.prepare(m, i, { p }); if (E.cle() !== ici || !i.t) return false; change(s => { s.p = p; delete s.t; }, nom || "Trouver le sujet"); dit("Trouvé. Un clic ajoute ce qui manque, ⌥ clic enlève ce qui est de trop", 7000); return true;
      } catch (e) { rate(e); return false; } finally { cherche = false; montre(); E.V.peint(); }
    }
    const assure = async () => aSujet() || await trouve();      // avant ce qui a besoin d'un sujet
    async function clique(p, alt) {
      if (bouge()) {                  // une vidéo : on le suit d'ici, dans les deux sens
        const id = E.cle(), k = (me.main === "ote") !== !!alt ? "ote" : me.main; if (o.suivre.occupe()) { dit("Un travail est déjà en route : l'arrêter d'abord", 4000); return; } vu = null; if (k === "ote") { if (!o.suivre.enleve(id, p)) dit("Personne n'est gardé à cet endroit", 4000); if (!aSujet()) me.main = "clic"; montre(); E.V.peint(); return; }
        const oui = await (k === "corrige" && aSujet() ? o.suivre.corrige(id, p) : o.suivre.plus(id, p)); if (oui && E.cle() === id) { if (k === "corrige") me.main = "voit"; else repos(); } montre(); E.V.peint(); return;
      }
      const i = E.img(), ici = E.cle(), ote = (me.main === "ote") !== !!alt, q = p.map(r4); if (cherche || !i) return; if (ote && !aSujet()) { dit("Rien n'est encore gardé : cliquer d'abord ce qu'il faut garder", 5000); return; }
      cherche = true; E.V.attend(p); try { await StudioSujet.prepare(m, i, { p: [q] }); } catch (e) { rate(e); return; } finally { cherche = false; E.V.attend(null); }
      if (E.cle() !== ici || !i.t) return; if (StudioSujet.sur(m, i, q) < .35) { dit("Rien de net à cet endroit : cliquer un peu à côté, ou prendre le pinceau", 6000); return; } if (ote) q.push(1); vu = null; change(s => { s.p = (s.p || []).concat([q]); }, ote ? "Enlever du sujet" : "Garder aussi"); montre();
    }
    async function survole(p, alt) {  // ce que trouverait un clic, tout de suite, quand la carte graphique suit
      clearTimeout(minute); if (!p || lent || cherche || bouge() && (me.main === "ote" || o.suivre.occupe())) { suite = null; if (vu) { vu = null; E.V.peint(); } return; } const sens = (me.main === "ote") !== !!alt ? -1 : 1; if (vu && vu.sens !== sens) { vu = Object.assign({}, vu, { sens }); E.V.peint(); }
      if (enVol) { suite = [p, alt]; return; } minute = setTimeout(async () => {
        const i = E.img(), ici = ici_(); if (!i || cherche || !choisit() || brosse()) return; enVol = true; try { const x = await StudioSujet.vise(m, i, p); if (x && !StudioDetoure.toujours && x.ms > (chaud ? 260 : 1500)) lent = true; chaud = true; vu = x && ici_() === ici && !lent && x.sur >= .4 && x.aire < .9 ? { s: x.s, r: x.r, sens } : null; E.V.peint(); } catch (e) { lent = true; console.warn("détourer", e); } enVol = false; if (suite) { const q = suite; suite = null; survole(...q); }
      }, 35);
    }

    /* ---------- le volet ---------- */
    function enTete(K, a, k) {        // dans une vidéo : qui l'on garde, et ce qui cloche
      const c = cible().c, w = o.suivre.travail(c); if (w) return w; if (!a) return `<button class="st-bout fort" data-suj="trouve">${K.ic("magie")}Trouver la personne</button><p class="st-dit">Ou cliquer dessus, sur l'image. L'appli la retrouve ensuite sur toutes les images du morceau.</p>`; const e = o.etat(), p = avancement(e);
      return `${o.suivre.note(c, 1)}<div class="st-prep"${p ? "" : " hidden"}><p><span>Découpe de chaque image</span> <b>${p}</b></p><div class="st-jauge"><i style="width:${e.tout ? e.faits / e.tout * 100 : 0}%"></i></div></div>
        <div class="st-seg" role="group"><button data-sujmain="voit" class="${k ? "on" : ""}" title="L'image d'origine, et ce qui s'en va assombri">La découpe</button><button data-suj="voir" class="${k ? "" : "on"}">Le résultat</button></div>
        <div class="st-trois">${Object.entries(MAINSV).map(([v, [n, t]]) => `<button data-sujmain="${v}" class="${k === v ? "on" : ""}">${K.ic(t)}<span>${n}</span></button>`).join("")}</div><p class="st-dit">${MAINSV[k] ? MAINSV[k][2] : k ? "Ce qui est assombri s'en va. Avancer dans le film pour vérifier." : plein() ? "Le sujet se glisse, s'agrandit et se tourne sur l'image." : ""}</p>`;
    }
    const avancement = e => !e || !e.tout || e.faits >= e.tout ? "" : e.reste > 90 ? `encore ${Math.ceil(e.reste / 60)} min` : e.reste > 2 ? `encore ${Math.ceil(e.reste)} s` : Math.floor(e.faits / e.tout * 100) + " %";
    function avance(e) { const b = P() && P().outil() === "sujet" && E.volet.querySelector(".st-prep"); if (!b) return; const t = avancement(e); b.hidden = !t; b.querySelector("b").textContent = t; b.querySelector("i").style.width = (e.tout ? e.faits / e.tout * 100 : 0) + "%"; }
    function html() {
      memeImage(); const K = P(), s = S(), a = aSujet(), f = s.fond || {}, c = s.cont || {}, b = s.omb || {}, k = me.main, ou = StudioSujet.change(s), v_ = bouge(); if (v_ && (!a || o.suivre.travail(cible().c))) return enTete(K, a, k);
      return `${v_ ? enTete(K, a, k) : `${a ? "" : `<button class="st-bout fort" data-suj="trouve"${cherche ? " disabled" : ""}>${K.ic("magie")}${cherche ? "Je cherche…" : "Trouver le sujet"}</button><p class="st-dit">Ou le montrer :</p>`}
        <div class="st-quatre">${Object.entries(MAINS).map(([v, [n, t]]) => `<button data-sujmain="${v}" class="${k === v ? "on" : ""}">${K.ic(t)}<span>${n}</span></button>`).join("")}</div>
        <p class="st-dit">${k ? (MAINS[k] || MAINS.clic)[2] : "Le sujet se glisse, s'agrandit et se tourne sur l'image."}</p>${brosse() ? K.rangs("@pin.r", "@pin.d", "@pin.f") + K.coche("@pin.c", K.mem.pin.c, "Ne pas déborder", "Le pinceau s'arrête aux contours") : ""}`}
        ${a ? `${!v_ && k && ou ? `<button class="st-bout fort" data-suj="voir">Voir le résultat</button>` : ""}${k && !ou ? "<p>Puis choisir ce qu'il y a derrière :</p>" : ""}
        <div class="st-grille st-tenues">${tenues().map(([id, n, t]) => K.tuile(id, n, { sorte: "tenue", on: tenue(t) === tenue(s) })).join("")}</div>
        <h5>Le fond</h5><div class="st-puces">${fonds().map(([g, n]) => `<button data-sujfond="${g}"${g === "image" ? "" : " data-survol"} class="${(f.g || "") === g ? "on" : ""}">${n}</button>`).join("")}</div>${fond(K, f)}
        ${K.sect("sujbord", "Le bord", ["suj.fin", "suj.dec", "suj.doux", "suj.trou", "suj.net", "suj.cal"], K.rangs("suj.fin", "suj.dec", "suj.doux", "suj.trou", "suj.net") + (v_ ? K.rang("suj.cal") : ""))}
        ${K.sect("sujcont", "Contour", ["suj.cont"], K.rang("suj.cont.e") + (c.e ? K.teinte("suj.cont.co", c.co || "#ffffff", "Couleur", true) + `<div class="st-champ"><span>Forme</span>${K.suite("suj.cont.g", [["", "Ronde"], ["taille", "Aux ciseaux", "Des angles francs, comme du papier découpé"]], c.g || "")}</div>` + (c.g === "taille" ? `<button class="st-bout" data-suj="tir">${K.ic("de")}D'autres coups de ciseaux</button>` : "") : ""))}
        ${K.sect("sujomb", "Ombre", ["suj.omb"], K.rang("suj.omb.f") + (b.f ? `<div class="st-champ"><span>Où</span>${K.suite("suj.omb.g", [["", "Derrière"], ["sol", "Au sol", "Elle part des pieds et s'allonge"]], b.g || "")}</div>` + K.rangs("suj.omb.fl", "suj.omb.d", "suj.omb.a") + K.teinte("suj.omb.co", b.co || "#000000", "Couleur", true) : ""))}
        ${K.sect("sujpl", "Place, taille, angle", ["suj.pl"], K.rangs("suj.pl.z", "suj.pl.a", "suj.pl.x", "suj.pl.y") + K.coche("suj.pl.m", (s.pl || {}).m, "En miroir"))}
        <h5>Et aussi</h5>${o.seule && !o.seule() ? "" : `<button class="st-bout" data-suj="texte" title="Un titre qui passe derrière la personne">${K.ic("derriere")}Un texte derrière le sujet…</button>`}<div class="st-deux"><button data-suj="seul" title="Lumière, couleurs, netteté : sur lui seulement">Régler le sujet</button><button data-suj="fond" title="Lumière, couleurs, flou : sur le reste seulement">Régler le fond</button></div>
        ${o.autres() ? `<button class="st-bout" data-suj="autres" title="${o.film ? "L'appli coupe à chaque plan, y cherche la personne, et lui donne la même tenue" : "Le sujet de chacune se cherche tout seul, et prend la même tenue"}">${o.film ? "Pareil dans tout le film" : `Détourer aussi ${o.autres() > 1 ? `les ${o.autres()} autres images` : "l'autre image"}`}</button>` : ""}<button class="st-bout" data-suj="tout">${K.ic("jette")}Ne plus détourer</button>` : ""}`;
    }
    function fond(K, f) {
      if (f.g === "uni") return K.teinte("suj.fond.co", f.co || "#ffffff", "Couleur", true); if (f.g === "deg") return K.teinte("suj.fond.c1", f.c1 || "#9781ff", f.ro ? "Au milieu" : "D'un côté", true) + K.teinte("suj.fond.c2", f.c2 || "#14101f", f.ro ? "Autour" : "De l'autre", true) + `<div class="st-champ"><span>Forme</span>${K.suite("suj.fond.ro", [["", "Droit"], ["1", "Rond", "Autour du sujet"]], f.ro ? "1" : "")}</div>` + (f.ro ? "" : K.rang("suj.fond.a"));
      if (FORCES[f.g] != null) return K.rang("suj.fond.f"); if (f.g === "image") return `<button class="st-bout" data-suj="image">${K.ic("image")}${f.s ? "En changer…" : "La choisir…"}</button>${f.s ? `<p class="st-nom">${esc(f.n || o.nomDe(f.s))}</p>${K.rangs("suj.fond.z", "suj.fond.x", "suj.fond.y", "suj.fond.fl")}` : ""}`; return "";
    }
    const avec = (q, nu) => { const r = copie(E.r()), s = r.suj = r.suj || {}; for (const k of ["fond", "cont", "omb"]) delete s[k]; Object.assign(s, copie(q)); if (nu) { delete r.bord; delete r.sur; } return r; }, tenueDe = id => tenues().find(t => t[0] === id)[2];
    const fondDe = g => { const s = S(), q = {}; if (g) q.fond = Object.assign({}, s.fond && s.fond.g === g ? s.fond : null, { g }); for (const k of ["cont", "omb"]) if (s[k]) q[k] = s[k]; return q; };      // le même habit, sur un autre fond
    const pose = () => { if (o.ouvert) o.ouvert(); if (!aSujet() || o.film && o.suivre.occupe()) return; P().vignettes(t => t.dataset.tenue ? avec(tenueDe(t.dataset.tenue), true) : null); };
    const essaie = d => d.tenue ? avec(tenueDe(d.tenue)) : d.sujfond != null && d.sujfond !== "image" ? avec(fondDe(d.sujfond)) : null;      // la souris sur une tuile : toute l'image l'essaie

    const GESTES = {
      trouve: () => { trouve(); }, voir: () => { me.main = ""; }, tir: () => change(s => { s.cont.tir = 1 + Math.floor(Math.random() * 97); }, "D'autres coups de ciseaux"), tout: () => { const rien = r => { delete r.suj; (r.sur || []).forEach(i => delete i.der); if (r.loc) r.loc = r.loc.filter(l => l.z.g !== "sujet"); if (r.fx) r.fx.forEach(e => { if (e.z && e.z.g === "sujet") delete e.z; }); }; if (o.film) o.oublie(rien); else E.change(rien, "Ne plus détourer"); me.main = "clic"; },
      image: () => o.image((s, n) => { change(x => { x.fond = Object.assign({}, x.fond && x.fond.g === "image" ? x.fond : null, { g: "image", s, n }); delete x.fond.x; delete x.fond.y; }, "Un autre fond"); me.main = ""; montre(); }),
      texte: () => { me.main = ""; o.texte(); }, autres: () => o.surAutres(), seul: () => zone(0), fond: () => zone(1),
    };
    function zone(inv) { const K = P(), l = E.r().loc || [], j = l.findIndex(x => x.z.g === "sujet" && !!x.z.inv === !!inv); if (j < 0) E.change(r => { r.loc = (r.loc || []).concat({ z: Object.assign({ g: "sujet" }, inv ? { inv: 1 } : null), r: {} }); }, inv ? "Régler le fond" : "Régler le sujet"); K.mem.loc = j < 0 ? E.r().loc.length - 1 : j; K.mem.main = ""; K.mem.ouverts.loclum = 1; K.montre("local"); }
    function clic(b) {
      const d = b.dataset; if (d.sujmain) { me.main = me.main === d.sujmain ? "" : d.sujmain; vu = null; if (!me.main && !aSujet()) me.main = "clic"; if (!me.main && bouge()) me.main = "voit"; } else if (d.tenue) { E.V.essai = null; change(s => { const q = tenue(s) === tenue(tenueDe(d.tenue)) ? {} : tenueDe(d.tenue); for (const k of ["fond", "cont", "omb"]) delete s[k]; Object.assign(s, copie(q)); }, TENUES.find(t => t[0] === d.tenue)[1]); repos(); }
      else if (d.sujfond != null) { E.V.essai = null; if (d.sujfond === "image" && !(S().fond && S().fond.g === "image" && S().fond.s)) { GESTES.image(); return true; } change(s => { const q = fondDe(d.sujfond); delete s.fond; if (q.fond) s.fond = copie(q.fond); }, "Le fond"); me.main = ""; } else if (d.suj) { if (!GESTES[d.suj]) return false; GESTES[d.suj](); if (P().outil() !== "sujet") return true; } else return false; montre(); E.V.peint(); return true;
    }

    /* ---------- sur l'image ---------- */
    const choix = {                   // on choisit : l'image d'origine, et ce qui s'en va assombri
      zone: () => { memeImage(); return { g: "sujet", voile: (m, t, geo) => StudioSujet.voile(m, t, geo, vu) }; }, voile: () => aSujet() || !!vu, attend: () => cherche, nue: r => { const n = Object.assign({}, r); if (r.suj) { n.suj = Object.assign({}, r.suj); for (const k of ["fond", "cont", "omb", "pl"]) delete n.suj[k]; } delete n.sur; return n; },
      pinceau() {
        if (!brosse()) return null; const q = P().mem.pin; return { r: q.r / 100, d: q.d, f: q.f, c: q.c ? 1 : 0, e: me.main === "moins" ? 1 : 0, grossit: k => { q.r = borne(Math.round(q.r * k * 100) / 100, .2, 40); P().souvenir("pinceau", q); P().valeurs(); E.V.peint(); },
          trait: (t, st) => { change(s => { s.t = (s.t || []).slice(0, suiteP === st ? -1 : undefined).concat(t); suiteP = st; }, t.e ? "Effacer du sujet" : "Ajouter au sujet", st); }, fini: () => { suiteP = ""; montre(); } };
      },
      clicSur: () => !brosse() && !cherche && me.main !== "voit", clique, survole,
    };
    const boite = () => { const i = E.img(), r = E.r(), s = r.suj; if (!i || choisit() || !s || o.film && !plein() || !aSujet(s) || !StudioSujet.change(s) || bouge() && !(i.vif && i.vif.b && i.vif.l && i.vif.l.length)) return null; const c = StudioGeo.complet(r.cadre), q = StudioSujet.lieu(m, i, c, s), T = o.film && E.taille(), F = T && m.dansFilm(c, i, r.bord || null, T), D = F ? { l: T[0], h: T[1], x: F.x, y: F.y, L: F.l, H: F.h } : Object.assign({ L: q.l0, H: q.h0 }, m.dims(q.l0, q.h0, r.bord || null)), pl = s.pl || {}; return { q, D, b: { id: "sujet", x: (D.x + (q.mi[0] + q.dx) * D.L) / D.l, y: (D.y + (q.mi[1] + q.dy) * D.H) / D.h, l: (q.B[0][1] - q.B[0][0]) * q.z * D.L / D.l, h: (q.B[1][1] - q.B[1][0]) * q.z * D.H / D.h, a: pl.a || 0, on: true, cotes: 0, haut: 0 } }; };
    const vue = {
      boites: () => { const x = boite(); return x ? [x.b] : []; },
      poseBoite(id, q, st) {
        const x = boite(); if (!x) return; if (!de || de.st !== st) de = { st, pl: copie(S().pl || {}) }; const { D } = x, L = x.q, p = copie(de.pl); if (q.k != null) p.z = borne(Math.round((de.pl.z == null ? 100 : de.pl.z) * q.k * 10) / 10, 5, 400); if (q.a != null) p.a = q.a;
        if (q.x != null) { p.x = r4(((q.x * D.l - D.x) / D.L - L.mi[0]) * L.l0 / L.R); p.y = r4(((q.y * D.h - D.y) / D.H - L.mi[1]) * L.h0 / L.R); } change(s => { s.pl = p; }, q.k != null ? "Agrandir le sujet" : q.a != null ? "Tourner le sujet" : "Déplacer le sujet", st);
      },
    };
    function touche(ev) {             // flèches : d'un point de l'écran à la fois ; échap : voir le résultat
      if (ev.key === "Escape" && choisit() && StudioSujet.change(S()) && aSujet()) { me.main = ""; montre(); E.V.peint(); return true; } const x = !o.film && /^Arrow/.test(ev.key) && boite();      // dans un film, les flèches avancent d'une image
      if (!x) return false; const d = ev.shiftKey ? 10 : 1, k = 1 / (E.V.R.k * x.q.R), a = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[ev.key]; change(s => { const p = s.pl = Object.assign({}, s.pl); p.x = r4((p.x || 0) + a[0] * k); p.y = r4((p.y || 0) + a[1] * k); }, "Déplacer le sujet", "fleche sujet"); return true;
    }
    const chauffe = () => { if (!lent) StudioSujet.reseau(m).catch(() => {}); };      // le réseau arrive pendant qu'on regarde le volet
    return { traces, clic, touche, essaie, vue, assure, trouve, avance, repos, actif: () => P().outil() === "sujet", me, outil: { nom: "Détourer", trace: "sujet", mis: () => aSujet() && (StudioSujet.change(S()) || !bouge() && !!S().p), html, pose: () => { chauffe(); pose(); }, get vue() { memeImage(); return choisit() ? choix : {}; } } };
  }
  return { outil, borneDe, nettoie, TENUES };
})();
