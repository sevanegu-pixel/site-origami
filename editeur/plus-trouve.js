/* Origami Atelier : « Trouver un réglage… », en tête du volet de droite (⌘F). On tape un mot : le volet ne montre plus que les réglages de l'objet choisi
   qui y répondent, toutes rubriques réunies, à leur vraie place et prêts à servir ; dessous, ce qui y répond ailleurs dans l'appli.
   Le volet entier est déjà dans la page (rangeRubriques, panneau.js, n'en montre qu'une rubrique) : on cache donc le reste, sans rien reconstruire.
   SENS : les mots qui veulent dire la même chose, ceux des autres logiciels compris. MOTS : ce qu'un groupe ou un repli sait faire sans que ses lignes
   le disent (ce qui n'apparaît qu'une fois autre chose réglée). Un réglage nouveau se trouve tout seul par son nom ; ses synonymes s'ajoutent ici. */
"use strict";
const Trouve = (() => {
  const SENS = ["opacite transparence transparent translucide alpha opacity", "ombre shadow relief", "flou flouter blur floute", "arrondi arrondir coins rond radius pilule", "bordure contour cadre border encadrer lisere filet",
    "marge marges padding margin espace respiration", "police typo typographie fonte font caracteres", "taille grandeur dimension size corps format agrandir retrecir", "graisse gras bold", "italique italic", "souligne souligner underline trait barre",
    "casse majuscules capitales uppercase minuscules", "alignement aligner centrer centre justifier align", "couleur teinte color colorer", "fond background arriere", "degrade gradient fondu", "survol hover souris", "animation animer mouvement bouger bouge anime apparition",
    "defilement defile scroll parallaxe parallax", "lien liens url adresse href link renvoyer", "clic cliquer bouton", "rotation tourne tourner pivoter angle rotate", "inclinaison incliner pencher penche biais oblique", "plan niveau calque profondeur devant derriere zindex", "largeur width large", "hauteur height haut",
    "masquer cacher masque invisible cache afficher montrer montre visible affichage", "decoupe decouper forme clip rogner", "recadrer cadrage crop recadrage zoom", "luminosite clarte lumiere brightness eclaircir foncer exposition", "contraste contrast", "saturation vif couleurs", "curseur pointeur souris cursor", "courbe arc cercle rond arque circulaire wordart", "bulle infobulle tooltip", "suite deplier replier tronquer couper more", "billet ticket coupon",
    "fixe coller colle epingle epingler sticky accroche", "telephone mobile portable tablette", "alternatif alt description accessibilite", "legende caption sous titre", "symbole icone picto pictogramme emoji", "css code html", "volume 3d perspective relief", "reflet miroir retourner", "motif motifs texture textures trame pattern", "filtre filtres instagram", "colonnes colonne",
    "melange fusion blend incrustation", "proportions ratio proportion rapport", "vitesse rapide lent ralenti duree", "son muet volume audio", "date dates jour jours heure heures horaire programmer", "langue langues traduction", "image photo", "ancre repere", "bruit grain iso", "neon lumineux brillant", "separateur separation", "menu navigation", "contour stroke epaisseur", "position place deplacer placer"].map(l => l.split(" "));
  const MOTS = {
    place: "deplacer centrer redimensionner", coins: "arrondis ronds", revele: "cache secret", bords: "tordu dechire vague polygone etoile", affichage: "cacher sticky colle telephone partout page pages", avance: "css code html", infobulle: "infobulle tooltip aide etiquette popover", fondus: "estomper estompe degrade adoucir fondre vignette feather", "coins-faits": "biseau ticket billet escalier plaque dentelle", "coins-milieu": "ticket billet",  fond: "voile video", anim: "fondu glisse rebond arrivee parallaxe entree",
    courbe: "texte circulaire", folles: "desordre hasard bancal", lettre1: "deplacer tourner une lettre", "esp-3d": "perspective", "esp-taille": "largeur hauteur minimum maximum min max carre paysage portrait", "esp-quand": "a partir du jusqu'au premiere visite appareil souris doigt tactile",
    lettrine: "grande premiere lettre", "dia-passage": "diaporama slideshow carrousel transition images qui defilent se suivent", puces: "puce tiret numero", lettres: "contour creux",
    ranger: "disposer distribuer grille cercle arche arc eventail spirale vague mosaique masonry circulaire alignement hasard desordre repartition", repeter: "repetition dupliquer multiplier copies motif grille cercle arche eventail spirale rosace kaleidoscope",
    imt: "habillage habiller contourner photo cote flottant wrap detoure", tforme: "texte en cercle rond losange triangle penche vague contour habillage forme libre", geste: "effet hover brillance shine reflet glow soulignement anime onde ripple", 
  };
  const TITRES = [["z index", "niveau"], ["arriere plan", "fond"], ["premier plan", "plan"], ["line height", "interligne"], ["letter spacing", "entre les lettres"], ["word spacing", "entre les mots"], ["tout rond", "rond"], ["en tete", "entete"], ["noir blanc", "noir et blanc"], ["drop shadow", "ombre"]];
  const VIDES = new Set("de du des la le les un une et a au aux en l d sur dans pour mon ma mes son sa ses ce cette ces comment mettre ajouter changer faire regler reglage reglages je veux voudrais il elle on qui que avec par plus the of".split(" "));
  // D'autres objets que celui qui est choisi : ce qu'ils savent faire en plus. [ce qu'il faut choisir, ses mots]
  const AUTRES = [["une image", /^image$/, "recadrer cadrage legende loupe detourer alternatif description telephone polaroid zoom filtres"], ["une vidéo", /^(video|film)$/, "vitesse son muet boucle lecture extrait debut fin affiche attente ralenti sous-titres srt vtt langue traduction"], ["un texte", /^(texte|lien|bouton|zone|section|page)$/, "police graisse italique interligne casse lettrine colonnes courbe puces retrait souligne lettres ligature"],
    ["un bouton ou un lien", /^(lien|bouton)$/, "clic lien adresse telephoner ecrire copier partager telecharger imprimer onglet"], ["une section", /^section$/, "hauteur separateur monter descendre entete"], ["un formulaire", /^formulaire$/, "champ champs envoi obligatoire reponse"], ["une galerie", /^galerie$/, "vignettes diaporama mosaique"], ["un menu ajouté", /^menu$/, "sous-menu hamburger entrees"], ["une boîte", /^boite$/, "ranger grille empiler"]];
  const PAGE = "passage transition pages curseur defilement barre ascenseur selection liens entete pied fond menu hamburger accroche aimant plein ecran diapositives protection copie image clic droit";

  const net = t => String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").replace(/[^a-z0-9]+/g, " ").trim();
  const sing = m => m.length > 3 ? m.replace(/(s|x)$/, "") : m, commence = (mot, d) => d.length < 2 ? mot === d : mot.startsWith(d) || sing(mot) === sing(d);
  const index = new Map(); SENS.forEach((l, i) => l.forEach(m => { const k = sing(m); (index.get(k) || index.set(k, []).get(k)).push(i); }));
  /* Ce qu'on tape, mot par mot : [les débuts de mots qui y répondent]. Un mot pas fini se complète ; un mot connu amène ceux qui veulent dire pareil. */
  function demande(q) {
    let t = net(q); TITRES.forEach(([a, b]) => { t = t.replace(new RegExp("\\b" + a + "\\b", "g"), b); }); let m = t.split(" ").filter(Boolean); const utiles = m.filter(x => !VIDES.has(x)); if (utiles.length) m = utiles;
    return m.map(x => { const k = sing(x), r = new Set([x]); (index.get(k) || (x.length > 4 ? [...index.keys()].filter(y => y.startsWith(x)).flatMap(y => index.get(y)) : [])).forEach(i => SENS[i].forEach(y => r.add(y))); return [...r]; });
  }
  const mots = t => net(t).split(" ").filter(Boolean), menus = t => mots(t).map(m => "~" + m);      // « ~ » : le mot d'un choix parmi d'autres (une vignette, une ligne d'une liste) : il ne répond qu'à ce qu'on a tapé, pas à ses synonymes
  const dit1 = (l, D) => l.some(m => m[0] === "~" ? commence(m.slice(1), D[0]) || (doux && D.some(d => commence(m.slice(1), d))) : D.some(d => commence(m, d)));
  const repond = (l, D) => D.length > 0 && D.every(d => dit1(l, d));
  const pres = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); };      // une faute de frappe : une lettre en trop, en moins, changée, ou deux échangées

  let q = "", pour = null, ici = false, garde = false, dernier = null, large = 0, doux = false, attente = 0;      // ici : on tape dans le champ ; dernier : le réglage touché pendant la recherche
  const champ = () => `<div class="tr-champ"><input type="search" id="trouve" placeholder="Trouver un réglage…" aria-label="Trouver un réglage" title="Trouver un réglage de cet objet par son nom (⌘F). Échap : revenir à tout le volet" value="${esc(q)}" autocomplete="off" spellcheck="false"></div>`;
  const boiteDe_ = () => panneau.querySelector("#trouve");

  /* ---------- lire le volet ---------- */
  const propre = x => { const s = x.querySelector(":scope>b+span,:scope>i+span,:scope>svg+span"), t = (s || x).textContent.trim(); return /[a-zà-ÿ]{2}/i.test(t) ? t : x.title || x.getAttribute("aria-label") || ""; };
  function texteDe(x) {                // ce qu'une ligne du volet dit : son nom, ses boutons, ses choix
    const r = [], choix = [], rg = x.matches(".rang"); x.querySelectorAll("label,option,button,summary").forEach(n => { if (n.tagName === "LABEL") r.push(n.textContent); else if (n.tagName === "OPTION") choix.push(n.textContent); else (rg ? choix : r).push(propre(n)); }); if (!r.length && !choix.length) r.push(x.textContent); if (x.matches("button")) r.push(propre(x));
    return mots(r.join(" ")).concat(menus(choix.join(" ")));
  }
  const aide = x => mots([x, ...x.querySelectorAll("[title]")].map(n => n.title || "").join(" ") + " " + (x.nextElementSibling && x.nextElementSibling.matches("p.petit") ? x.nextElementSibling.textContent : ""));
  const GRILLES = ".al-choix,.lt-choix,.tex-choix,.mo-choix,.mst", DEDANS = ".rang,.outils,details,h3";
  const mots_ = id => { const m = MOTS[id]; return m ? mots(m) : []; };
  function grille(x, D, ctx) {         // des vignettes : celles dont le nom répond
    let n = 0; x.querySelectorAll("button").forEach(b => { const t = menus(propre(b)), oui = repond(ctx.concat(t), D) && D.some(d => dit1(t, d)); b.classList.toggle("tr-non", !oui); if (oui) n++; });
    if (!n) x.querySelectorAll(".tr-non").forEach(b => b.classList.remove("tr-non")); return n;
  }
  /* Range une suite de lignes : cache celles qui ne répondent pas, rend le nombre de celles qui restent. ctx : les titres au-dessus d'elles. */
  function trie(boite, D, ctx) {
    let n = 0, titre = null, sous_ = [], entier = false, vus = 0; const ferme = () => { if (titre) titre.classList.toggle("tr-non", !vus); };
    [...boite.children].forEach(x => {
      if (x.tagName === "SUMMARY" || x.matches(".tr-listes")) return;
      if (x.matches("h3,h5")) { ferme(); titre = x; vus = 0; sous_ = mots(x.textContent); entier = repond(ctx.concat(sous_), D) && D.some(d => dit1(sous_, d)); return; }
      const C = ctx.concat(sous_); let k = 0;
      if (entier) { k = x.matches("p.petit") ? 0 : 1; x.querySelectorAll("details").forEach(ouvre); if (x.tagName === "DETAILS") ouvre(x); }
      else if (x.tagName === "DETAILS") k = detail(x, D, C);
      else if (x.matches("p.petit")) { x.classList.add("tr-non"); return; }
      else if (x.matches(GRILLES)) k = grille(x, D, C);
      else if (x.querySelector(DEDANS) || x.matches(".mo-galerie")) k = trie(x, D, C);
      else { const t = texteDe(x), l = large ? t.concat(aide(x)) : t; k = repond(C.concat(l), D) && D.some(d => dit1(l, d)) ? 1 : 0; if (k) listes(x, D, C); }
      x.classList.toggle("tr-non", !k && !entier); n += k; vus += k;
    });
    ferme(); return n;
  }
  function listes(x, D, ctx) {         // ce qui répond est une ligne d'une liste déroulante : elle se propose d'un clic
    x.querySelectorAll("select").forEach(s => {
      const l = s.closest(".rang") || x, C = ctx.concat(mots((l.querySelector("label") || {}).textContent)); if (repond(C, D)) return; const O = [...s.options].filter(o => o.value !== s.value && repond(C.concat(menus(o.textContent)), D)).slice(0, 8); if (!O.length) return;
      const B = document.createElement("div"); B.className = "tr-listes"; B.innerHTML = O.map((o, i) => `<button data-o="${i}">${esc(o.textContent)}</button>`).join(""); B.onclick = ev => { const b = ev.target.closest("button"); if (!b) return; s.value = O[+b.dataset.o].value; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); if (B.isConnected) b.remove(); }; l.after(B);
    });
  }
  function ouvre(d) { if (!d.open) { d.__avant = false; d.open = true; } }
  function detail(d, D, ctx) {
    const id = d.dataset.repli || "", T = mots(d.querySelector("summary").textContent).concat(mots_(id)), C = ctx.concat(T);
    if (repond(C, D) && D.some(x => dit1(T, x))) { ouvre(d); return Math.max(1, d.querySelectorAll(".rang,.outils").length); }
    if (/^(filtres|retouches)$/.test(id)) { const n = Filtres.cherche(id === "filtres" ? "fx" : "plus", (t, f) => repond(C.concat(menus(t), menus(f)), D)); if (n) ouvre(d); return n; }
    if (id === "motifs" && !d.querySelector("button")) { if (!Fonds.noms().some(t => repond(C.concat(menus(t)), D))) return 0; ouvre(d); clearTimeout(attente); attente = setTimeout(applique, 40); return 1; }      // dessinés quand il s'ouvre : on y regarde juste après
    const n = trie(d, D, C); if (n) ouvre(d); return n;
  }

  /* ---------- montrer ---------- */
  function rends() {                   // le volet comme avant la recherche
    panneau.classList.remove("trouve"); panneau.querySelectorAll(".tr-non").forEach(x => x.classList.remove("tr-non")); panneau.querySelectorAll("details").forEach(d => { if (d.__avant === false) { d.open = false; delete d.__avant; } });
    panneau.querySelectorAll(".grp").forEach(g => { if (g.__plie) { g.classList.add("plie"); delete g.__plie; } }); Filtres.cherche("fx", null); Filtres.cherche("plus", null); panneau.querySelectorAll(".tr-ailleurs,.tr-listes").forEach(x => x.remove());
  }
  function passe(D) {
    let n = 0; panneau.querySelectorAll(".grp").forEach(g => {
      const T = mots(g.querySelector("h2").textContent).concat(mots_(g.dataset.g)), b = g.querySelector(".bloc"), entier = repond(T, D); let k;
      if (entier && !large) { k = Math.max(1, b.querySelectorAll(".rang,.outils").length); b.querySelectorAll(":scope>details").forEach(d => { if (!d.open && repond(T.concat(mots(d.querySelector("summary").textContent), mots_(d.dataset.repli)), D) && D.some(x => dit1(mots(d.querySelector("summary").textContent).concat(mots_(d.dataset.repli)), x))) ouvre(d); }); } else k = trie(b, D, T);
      g.hidden = false; g.classList.toggle("tr-non", !k); if (k && g.classList.contains("plie")) { g.__plie = true; g.classList.remove("plie"); } n += k;
    }); return n;
  }
  const nommes = (D, L) => L.filter(([, t]) => repond(mots(t), D));
  function ailleurs(D, n) {
    const B = [], R = document.createElement("div"); R.className = "tr-ailleurs"; const ajoute_ = (t, sousT, f) => B.push([t, sousT, f]);
    if (sel !== "body" && doc && repond(mots(PAGE), D)) ajoute_("Toute la page", "Ses réglages à elle", () => { garde = true; choisit(doc.body); });
    nommes(D, [...document.querySelectorAll("#barre button[title],#rail button[title],#options")].filter(b => !b.disabled && b.offsetParent && !/^(trouve|annuler|retablir)$/.test(b.id)).map(b => [b, b.title])).slice(0, 4).forEach(([b, t]) => ajoute_(t.split(/ : | \(/)[0], t.split(" : ").slice(1).join(" : "), () => b.click()));
    if (repond(mots("Vérifier le site contrôler corriger erreurs liens cassés perdus morts fautes lisibilité contraste téléphone accessibilité référencement Google description"), D)) ajoute_("Vérifier le site…", "Liens perdus, images sans description, textes qui se lisent mal", () => Verifie.ouvre());
    OPTIONS_TRAVAIL.forEach(([, L]) => L.forEach(l => { if (repond(mots(l[1]), D)) ajoute_(l[1], "Dans les Options de l'appli", () => Options.ouvre()); }));
    const aj = [...voletAjouter.querySelectorAll("[data-n]")].filter(b => repond(mots(b.textContent + " " + (b.title || "")), D)).length, mot = (boiteDe_() || {}).value || q;
    if (aj) ajoute_(`Ajouter « ${mot.trim()} »`, `${aj} chose${aj > 1 ? "s" : ""} à poser sur la page`, () => { const t = document.querySelector('#onglets [data-v="ajouter"]'), c = $("#cherche"); if (t) t.click(); c.value = net(mot); c.dispatchEvent(new Event("input", { bubbles: true })); c.focus(); });
    const dits = net(mot).split(" ").filter(x => x.length > 2 && !VIDES.has(x)).map(x => [x]), au = !sel ? [] : AUTRES.filter(([, g, m]) => !g.test(genreVu) && dits.length && repond(mots(m), n ? dits : D)).map(x => x[0]), liste = esc(au.length > 1 ? au.slice(0, -1).join(", ") + " ou " + au[au.length - 1] : au[0] || "");
    R.innerHTML = (n ? "" : `<p class="tr-rien">${!sel ? "Choisis un objet de la page pour voir ses réglages." : `Aucun réglage de cet objet ne s'appelle « ${esc(mot.trim())} ».`}${liste ? ` Cherche-le sur ${liste}.` : ""}</p>`)
      + (B.length ? `<h3>${n ? "Ailleurs dans l'appli" : "Dans l'appli"}</h3>` + B.slice(0, 7).map(([t, s], i) => `<button data-i="${i}"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ""}</button>`).join("") : "") + (n && liste ? `<p class="petit">Se règle aussi sur ${liste}.</p>` : "");
    R.addEventListener("click", ev => { const b = ev.target.closest("button"); if (b) B[+b.dataset.i][2](); }); return R;
  }
  function applique() {
    clearTimeout(attente); const haut = panneau.classList.contains("trouve") ? panneau.scrollTop : null; rends(); large = 0; doux = false; let D = demande(q); if (net(q).length < 2 || !D.length) { rangeRubriques(); return; }
    panneau.classList.add("trouve"); let n = passe(D);
    if (!n && sel) { doux = true; n = passe(D); }      // rien : les synonymes valent aussi pour les vignettes et les listes
    if (!n && sel) {                   // toujours rien : une faute de frappe, peut-être ; sinon on lit aussi les aides
      const V = new Set(); panneau.querySelectorAll(".grp h2,.grp label,.grp summary,.grp h3,.grp button span").forEach(x => mots(x.textContent).forEach(m => { if (m.length > 3) V.add(sing(m)); })); index.forEach((v, k) => { if (k.length > 3) V.add(k); });
      const C = D.map(d => d[0].length > 3 && ![...V].some(v => v.startsWith(d[0])) ? [...V].filter(v => pres(v, d[0]) || (v.length > d[0].length && pres(v.slice(0, d[0].length), d[0]))) : []);
      if (C.some(l => l.length)) { D = D.map((d, i) => C[i].length ? [...new Set(C[i].flatMap(m => demande(m)[0] || [m]))] : d); n = passe(D); } if (!n) { large = 1; n = passe(D); }
    }
    const b = panneau.querySelector(".rubriques"); if (b) b.querySelectorAll("[data-rub]").forEach(x => { x.classList.remove("on"); x.setAttribute("aria-pressed", "false"); x.classList.toggle("tr-ou", x.dataset.rub !== "tout" && !!panneau.querySelector(`.grp[data-r="${x.dataset.rub}"]:not(.tr-non)`)); });
    panneau.append(ailleurs(D, n)); const c = boiteDe_(); if (c) c.parentElement.dataset.n = n ? n + (n > 1 ? " réglages" : " réglage") : "";
    if (haut != null) panneau.scrollTop = haut;
  }
  function vide(ou) {                  // fin de la recherche ; le volet s'ouvre là où l'on vient de régler quelque chose
    if (!q) return; q = ""; const c = boiteDe_(); if (c) { c.value = ""; delete c.parentElement.dataset.n; } const d = dernier; dernier = null; rends(); if (d && !ou) rubChoisie[genreVu] = d.r; rangeRubriques(); panneau.querySelectorAll(".tr-ou").forEach(x => x.classList.remove("tr-ou"));
    if (d && !ou) { const g = panneau.querySelector(`.grp[data-g="${d.g}"]`), x = g && (d.k ? g.querySelector(`[data-k="${CSS.escape(d.k)}"]`) : d.a ? g.querySelector(`[data-act="${CSS.escape(d.a)}"]`) : null); if (x) { for (let p = x.closest("details"); p; p = p.parentElement.closest("details")) p.open = true; x.scrollIntoView({ block: "center" }); } }
  }
  const note = ev => { const x = ev.target; if (!q || !x.closest) return; const g = x.closest(".grp[data-r]"), b = x.closest("[data-k],[data-act]"); if (g && b) dernier = { g: g.dataset.g, r: g.dataset.r, k: b.dataset.k, a: b.dataset.act }; };
  ["input", "change", "click"].forEach(n => panneau.addEventListener(n, note, true));

  function suit() {                    // le volet vient d'être repeint
    if (pour !== sel) { if (!garde) { q = ""; dernier = null; ici = false; } pour = sel; garde = false; }
    const c = boiteDe_(); if (!c) return; if (c.value !== q) c.value = q;
    c.oninput = () => { q = c.value; if (!q.trim()) { const d = dernier; q = " "; dernier = d; vide(); } else applique(); panneau.scrollTop = Math.min(panneau.scrollTop, Math.max(0, c.closest(".rubriques,.tr-barre").offsetTop)); };
    c.onfocus = () => { ici = true; }; c.onblur = () => { setTimeout(() => { if (c.isConnected && document.activeElement !== c) ici = false; }); };      // un volet repeint pendant qu'on tape n'est pas un départ
    c.onkeydown = ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); if (q) vide(); else c.blur(); } else if (ev.key === "Enter" || ev.key === "ArrowDown") { const x = [...panneau.querySelectorAll(".grp:not(.tr-non) :is(input,select,textarea,button),.tr-ailleurs button")].find(i => i !== c && i.offsetParent && !i.disabled); if (x && q.trim()) { ev.preventDefault(); ici = false; x.focus(); } } };
    if (q.trim()) applique(); if (ici && document.activeElement !== c) { c.focus({ preventScroll: true }); c.setSelectionRange(c.value.length, c.value.length); }
  }
  function prend() { const c = boiteDe_(); if (!c) return; panneau.scrollTop = Math.min(panneau.scrollTop, c.closest(".rubriques,.tr-barre").offsetTop); c.focus({ preventScroll: true }); c.select(); }
  return { champ, suit, prend, vide, demande, repond: (t, x) => repond(mots(t), demande(x)), cherche: t => { const c = boiteDe_(); c.value = t; c.oninput(); }, get q() { return q.trim(); } };
})();
