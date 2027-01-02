/* Origami Atelier : la fenêtre « Ouverture du site » (fenêtre de l'appli, flottant.js) : ce qu'un visiteur voit un instant en arrivant, avant la page.
   Facultative : sans rien choisir, la page s'affiche tout de suite. Chaque scène est dessinée par ouverture.js, le même fichier que sur le site, et l'écran
   s'en va par un passage (passage.js). Rangé comme les passages :
     pages["<version>/*"].page.ouverture       celle de tout le site (à la première page qu'on ouvre)
     pages["<version>/<page>"].page.ouverture   celle de cette page ; { t: "non" } : aucune ; rien : celle du site
   Les réglages sont décrits en tête d'ouverture.js ; mep.py (pose_passage) les écrit dans les pages fabriquées. */
"use strict";
const FAMILLES_OUVERTURES = { nom: "Le nom", cirque: "Cirque", papier: "Papier", ecran: "Écrans et images", calme: "Calme" };
const OUVERTURES = {                  // [nom, famille, ce qui se règle : { c : [[nom, couleur d'office], …], a : nom de l'ampleur, n : [nom, min, max, d'office], g : un tirage au sort, i : 1 une image, 2 plusieurs, p : le passage d'office, v : le moment de sa petite image (de 0 à 1), sans : le texte ne se voit pas }]
  lettres: ["Lettres qui tombent", "nom", { c: [["Fond", "#0b0a10"], ["Lettres", "#9781ff"], ["Quelques-unes", "#ed11ff"]], a: "Désordre", g: 1, p: { t: "chute" }, v: 0.4 }],
  trace: ["Dessiné au trait", "nom", { c: [["Fond", "#fffdf7"], ["Encre", "#281467"]], p: { t: "dechire" }, v: 0.6 }],
  machine: ["À la machine", "nom", { c: [["Papier", "#e9e2cf"], ["Encre", "#1c1a17"]], a: "Secousses", g: 1, p: { t: "glisse", s: "b" }, v: 0.55 }],
  mots: ["Mot après mot", "nom", { c: [["Premier fond", "#ed11ff"], ["Deuxième", "#0b0a10"], ["Troisième", "#9781ff"], ["Quatrième", "#fffdf7"]], a: "Travers", g: 1, p: { t: "biais" }, v: 0.3 }],
  glitch: ["Interférences", "nom", { c: [["Fond", "#0b0a10"], ["Lettres", "#ffffff"], ["Décalage", "#00e5ff"], ["L'autre", "#ff2e88"]], a: "Force", g: 1, p: { t: "glitch" }, v: 0.35 }],
  compteur: ["De 0 à 100", "nom", { c: [["Fond", "#9781ff"], ["Chiffres", "#0b0a10"], ["Ligne", "#fffdf7"]], a: "Torsion", g: 1, p: { t: "tordu" }, v: 0.62 }],
  coups: ["Les trois coups", "cirque", { c: [["Rideau", "#a3122a"], ["Or", "#ffd98a"]], a: "Secousses", n: ["Plis", 4, 40, 17], g: 1, p: { t: "milieu", a: 0, d: 1500 }, v: 0.7 }],
  poursuite: ["La poursuite", "cirque", { c: [["Le noir", "#08070c"], ["Lumière", "#fff3d6"]], a: "Taille du rond", g: 1, p: { t: "iris" }, v: 0.66 }],
  jongle: ["Jonglage", "cirque", { c: [["Fond", "#281467"], ["Première balle", "#ffd23f"], ["Deuxième", "#ed11ff"], ["Troisième", "#9781ff"]], a: "Hauteur", n: ["Balles", 3, 9, 5], p: { t: "cercle" }, v: 0.45 }],
  fil: ["Sur un fil", "cirque", { c: [["Fond", "#9781ff"], ["Silhouette", "#0b0a10"], ["Balancier", "#ed11ff"]], a: "Équilibre", p: { t: "glisse" }, v: 0.5 }],
  chapiteau: ["Le chapiteau se monte", "cirque", { c: [["Fond", "#fffdf7"], ["Traits", "#16131f"], ["Toile", "#9781ff"], ["L'autre bande", "#ed11ff"]], a: "Vent", p: { t: "triangle" }, v: 0.8 }],
  rayons: ["Rayons de piste", "cirque", { c: [["Fond", "#ffd23f"], ["Rayons", "#e3352b"], ["Étiquette", "#fffdf7"], ["Lettres", "#16131f"]], a: "Travers", n: ["Rayons", 5, 30, 13], g: 1, p: { t: "etoile" }, v: 0.9 }],
  avion: ["Avion de papier", "papier", { c: [["Fond", "#9781ff"], ["Papier", "#fffdf7"]], p: { t: "biais" }, v: 0.25 }],
  feuilles: ["Feuilles empilées", "papier", { c: [["Première", "#9781ff"], ["Deuxième", "#ed11ff"], ["Troisième", "#ffd23f"], ["Celle du nom", "#fffdf7"]], a: "Désordre", n: ["Feuilles", 2, 16, 7], g: 1, p: { t: "eclats" }, v: 1 }],
  facettes: ["Facettes", "papier", { c: [["Papier", "#9781ff"], ["Son autre ton", "#7a5cf0"], ["Le fond", "#281467"], ["Lettres", "#fffdf7"]], a: "Lenteur", n: ["Triangles", 3, 14, 7], g: 1, p: { t: "pliage" }, v: 0.95 }],
  encre: ["Tache d'encre", "papier", { c: [["Papier", "#fffdf7"], ["Encre", "#0c0714"]], a: "Coulures", n: ["Éclaboussures", 8, 60, 26], g: 1, p: { t: "tache" }, v: 0.9 }],
  amorce: ["Amorce de film", "ecran", { c: [["Écran", "#d9d2c3"], ["Encre", "#16131f"]], a: "Tremblement", n: ["Compte à partir de", 2, 5, 3], g: 1, p: { t: "pellicule" }, v: 0.24 }],
  rafale: ["Photos en rafale", "ecran", { c: [["Fond", "#0b0a10"], ["Lettres", "#ffffff"], ["Bandeau", "#ed11ff"]], a: "Désordre", n: ["Photos", 3, 20, 8], g: 1, i: 2, p: { t: "volet" }, v: 0.95 }],
  image: ["Une image, un logo", "ecran", { c: [["Fond", "#0b0a10"], ["Lettres, sans image", "#ffffff"]], a: "Taille", i: 1, p: { t: "fondu" }, v: 0.9 }],
  vertige: ["Vertige", "ecran", { c: [["Fond", "#fffdf7"], ["Spirale", "#0b0a10"], ["Rond", "#ed11ff"]], a: "Gelée", n: ["Tours", 2, 9, 4], p: { t: "spirale" }, v: 0.9 }],
  respire: ["Une respiration", "calme", { c: [["Fond", "#281467"], ["Lettres", "#ffffff"], ["Cœur", "#ed11ff"], ["Halo", "#9781ff"]], a: "Taille", p: { t: "fondu", d: 1100 }, v: 0.8 }],
};
const OUVERTURES_FAITES = [           // [id, nom, réglages, mots]
  ["piste", "En piste", { t: "coups", f: "Limelight" }, "rideau théâtre trois coups rouge"], ["tombe", "Tout tombe", { t: "lettres", f: "Bowlby One" }, "chute rebond gros"], ["cherche", "On te cherche", { t: "poursuite", f: "Limelight", v: 90 }, "projecteur nuit noir"],
  ["cabaret", "Affiche de cabaret", { t: "rayons", f: "Alfa Slab One" }, "rouge jaune rayons affiche"], ["balles", "Cinq balles", { t: "jongle", f: "Alfa Slab One" }, "jongleur balles"], ["funambule", "Funambule", { t: "fil", f: "Amatic SC" }, "fil équilibre marche"],
  ["montage", "Jour de montage", { t: "chapiteau", f: "Alfa Slab One" }, "tente toile cirque dessin"], ["pliage", "Petit pliage", { t: "avion", f: "Space Grotesk" }, "origami avion papier"], ["papiers", "Papiers de couleur", { t: "feuilles", f: "Bowlby One" }, "feuilles pile couleurs"],
  ["origami", "Mille plis", { t: "facettes", f: "Abril Fatface" }, "triangles origami papier"], ["encrier", "L'encrier", { t: "encre", f: "Abril Fatface" }, "tache noir blanc"], ["copiste", "Le copiste", { t: "trace", f: "Abril Fatface" }, "contour trait dessin"],
  ["dactylo", "La dactylo", { t: "machine", f: "Special Elite" }, "machine à écrire papier"], ["crie", "Ça crie", { t: "mots", f: "Anton", p: { t: "volet", s: "b", d: 600 } }, "typographie énorme mots"], ["signal", "Signal perdu", { t: "glitch", f: "Syncopate" }, "glitch bug écran"],
  ["charge", "Ça charge", { t: "compteur", f: "Bowlby One" }, "compteur pourcentage chargement"], ["bobine", "Première bobine", { t: "amorce", f: "Limelight" }, "cinéma compte à rebours film"], ["tirages", "Tirages de la veille", { t: "rafale", f: "Anton" }, "photos portraits noir et blanc"],
  ["logo", "Ton logo", { t: "image" }, "image logo marque"], ["hypnose", "Hypnose", { t: "vertige", f: "Bowlby One" }, "spirale cirque"], ["souffle", "Inspire", { t: "respire", f: "Instrument Serif" }, "calme doux halo"],
  ["sonne", "Sonner avant d'entrer", { t: "trace", f: "Instrument Serif", cs: ["#0b0a10", "#9781ff"], at: 1, e: "Entrer", p: { t: "porte" } }, "porte clic entrer attend"], ["nuit", "Nuit blanche", { t: "lettres", f: "Syncopate", cs: ["#fffdf7", "#16131f", "#9781ff"], p: { t: "fondu" } }, "clair lettres"], ["minuit", "Minuit pile", { t: "respire", f: "Cormorant", cs: ["#07060c", "#fff3d6", "#3a2a86", "#15102e"], p: { t: "flou" } }, "sombre calme nuit"],
];
const Ouvertures = (() => {
  const TOUS = "*", TAILLE = [1280, 800], QUAND = [["", "Une fois par visite"], ["jour", "Une fois par jour"], ["une", "Une seule fois"], ["tous", "À chaque fois que la page s'affiche"]];
  let R = null, sur = null, famille = "faites", essai = null, jeu = null, vignettes = [], sourdine = false;
  const clef = f => f === TOUS ? clePartout() : `${version}/${f}`, calme = () => !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches), accueil = () => pagesVersion().includes("index.html") ? "index.html" : TOUS;
  function note(f) { const p = ((store.pages[clef(f)] || {}).page || {}).ouverture; return p && (p.t === "non" || OUVERTURES[p.t]) ? p : null; }
  const de = f => f === TOUS ? note(TOUS) || {} : note(f) || note(TOUS) || {}, nom = p => !p || !p.t || p.t === "non" ? "aucune" : OUVERTURES[p.t][0], mot = f => { const p = note(f); return f === TOUS ? nom(p) : p ? nom(p) : "comme le site"; };
  const courant = () => essai || note(sur) || {};
  function nomSite() {                // le même que nom_du_site (mep.py) : sans ce qui le suit (« Cie X – Cirque »)
    const moi = typeof reglagesSite === "function" && reglagesSite().nom, m = doc && doc.querySelector('meta[property="og:site_name"]'), T = /\s[|·–—-]\s/, t = doc ? doc.title.split(T) : []; return moi || (m && m.content.split(T)[0].trim()) || ((page === "index.html" ? t[0] : t[t.length - 1]) || "").trim() || "Bonjour";
  }
  function propre(p) {                // sans ce qui ne dit rien
    if (!p || !p.t) return null; if (p.t === "non") return { t: "non" }; const r = {}, d = OUVERTURES[p.t][2]; ["t", "x", "f", "v", "a", "n", "g", "q", "e"].forEach(k => { if (p[k] != null && p[k] !== "") r[k] = p[k]; }); if (p.at) r.at = 1; else delete r.e; if (r.v === 100) delete r.v; if (r.a === 100) delete r.a;
    const cs = (p.cs || []).slice(0, d.c.length); while (cs.length && !cs[cs.length - 1]) cs.pop(); if (cs.length) r.cs = Array.from(cs, c => c || ""); if (d.i && p.i && p.i.length) r.i = p.i.slice(0, d.i === 1 ? 1 : 20);
    if (p.p && p.p.t && PASSAGES[p.p.t]) { r.p = {}; ["t", "s", "d", "a", "n", "g", "cs"].forEach(k => { if (p.p[k] != null && p.p[k] !== "") r.p[k] = p.p[k]; }); } return r;
  }
  function change(f, p, titre) {
    if (jadis) { dit("On regarde un enregistrement d'avant : « Revenir à maintenant » pour changer l'ouverture."); return false; }
    const k = clef(f), fait = () => { p = propre(p); if (p && p.f) mbPolicesDe([{ font: `"${p.f}"` }]); const fi = ficheDe(k, true); if (p) fi.ouverture = p; else delete fi.ouverture; nettoie(k); marque(k); };
    Fil.geste(titre || "Ouverture du site", fait, f === TOUS ? {} : { page: f }); suit(); return true;
  }
  function suit() { if (sel === "body" || !sel) peint(); if (R) repeint(); }
  const neuve = (t, p) => { const d = OUVERTURES[t][2], g = p && p.t && p.t !== "non" ? p : {}; return { t, x: g.x, f: g.f, q: g.q, at: g.at, e: g.e, p: copie(d.p), i: d.i ? g.i || (d.i === 2 ? photosDuSite() : undefined) : undefined }; };      // une autre scène : le texte, sa police et le moment restent
  const photosDuSite = () => { const l = (typeof photosPourApercu === "function" ? photosPourApercu(8, "", 0) : []).filter(u => /^(\.\.\/photos\/|https?:)/.test(u)); return l.length ? l : undefined; };

  /* ----- le dessin : sur une toile de la page ouverte (ses polices y sont), recopiée là où elle se montre ----- */
  const liensPolice = new Set();
  function police(f) {                // la police d'une ouverture, prête dans la page ouverte, sans encore entrer dans le site
    if (!f || !doc) return Promise.resolve(); const d = doc, cle = f; if (!policesSite().some(p => p.n === f) && !policeDuGabarit(f) && !(liensPolice.has(cle) && d.querySelector(`link[data-ouv="${CSS.escape(f)}"]`))) { const l = d.createElement("link"); l.rel = "stylesheet"; l.dataset.ouv = f; l.href = new URL(`polices/${dossierPolice(f)}/police.css`, location.href).href; d.head.appendChild(l); liensPolice.add(cle); return new Promise(ok => { const t = setTimeout(ok, 2500); l.onload = l.onerror = () => { clearTimeout(t); d.fonts.load(`40px "${f}"`, nomSite()).then(ok, ok); }; }); }
    return d.fonts.load(`40px "${f}"`, nomSite()).catch(() => {});
  }
  const lues = new Map(), image = u => { if (!lues.has(u)) lues.set(u, new Promise(ok => { const i = doc.createElement("img"); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = /^\.\.\//.test(u) ? new URL(u, doc.baseURI).href : u; setTimeout(() => ok(i.naturalWidth ? i : null), 4000); })); return lues.get(u); };
  async function pret(p, w, h, z) {   // tout ce qu'il faut pour dessiner p sur w × h : rend { fin, peint(toile, t) }
    const d = doc, imgs = (await Promise.all([police(p.f), ...(p.i || []).slice(0, 20).map(image)])).slice(1).filter(Boolean), e = d.querySelector("h1,h2") || d.body, cs = win.getComputedStyle(e), q = { nom: nomSite(), police: cs.fontFamily, gras: cs.fontWeight, images: imgs };
    if (!p.f) await d.fonts.load(`${cs.fontWeight} 40px ${cs.fontFamily}`, nomSite()).catch(() => {}); const S = MepOuverture.prepare(p, w, h, q), c = d.createElement("canvas"); if (!S) return null; const T = MepOuverture.toile(c, w, h, z);
    return { fin: S.fin, fond: S.fond, peint(o, t) { T(S, t); if (o.width !== c.width || o.height !== c.height) { o.width = c.width; o.height = c.height; } o.getContext("2d").drawImage(c, 0, 0); } };
  }
  function vignette(b, p, t) {        // arrêtée à son meilleur moment ; elle joue sous la souris
    const d = b.ownerDocument, c = d.createElement("canvas"); c.className = "ouv-mini"; b.insertBefore(c, b.firstChild); let D = null, dessus = false; const v = OUVERTURES[p.t][2].v || 0.9, fixe = () => { if (D) D.peint(c, D.fin * v); };
    pret(p, 480, 300, 0.75).then(x => { D = x; if (x && c.isConnected) fixe(); }).catch(() => {});
    b.addEventListener("pointerenter", () => { if (calme() || !D) return; dessus = true; const W = d.defaultView; let t0 = null; W.requestAnimationFrame(function tic(t) { if (!dessus || !c.isConnected) return; if (t0 == null) t0 = t; const k = (t - t0) / 1000; if (k > D.fin + 0.7) t0 = t; D.peint(c, Math.min(D.fin, k)); W.requestAnimationFrame(tic); }); }); b.addEventListener("pointerleave", () => { dessus = false; fixe(); });
  }

  /* ----- jouée en entier : la scène, puis le passage qui l'emporte ----- */
  function joue(E, p, w, h, z, suite) {      // E : { a : la toile de l'ouverture, n : la page, c : la toile du passage }. Rend { arrete }
    let va = true, j = null; const W = E.a.ownerDocument.defaultView, J = { arrete() { if (!va) return; va = false; if (j) j.arrete(); E.a.style.visibility = "hidden"; if (suite) suite(); } };
    E.a.style.visibility = "hidden"; pret(p, w, h, z).then(D => {
      if (!va) return; if (!D) return J.arrete(); E.a.style.visibility = ""; let t0 = null; const attente = p.at ? 1.6 : 0;
      W.requestAnimationFrame(function tic(t) {
        if (!va) return; if (t0 == null) t0 = t; const k = (t - t0) / 1000; D.peint(E.a, k); if (k < D.fin + attente) { W.requestAnimationFrame(tic); return; }
        j = p.p ? MepPassage.joue({ a: E.a, n: E.n, c: E.c, w, h, z }, p.p, { nom: nomSite(), police: win.getComputedStyle(doc.querySelector("h1,h2") || doc.body).fontFamily, x: 50, y: 50 }) : null; if (j) j.fin.then(() => J.arrete()); else J.arrete();
      });
    }).catch(() => J.arrete());
    return J;
  }
  const arrivee = () => sur && sur !== TOUS ? sur : accueil() === TOUS ? page : accueil();
  function monte() {
    const E = R.querySelector(".psg-ecran"); if (!E) return; const cle = version + arrivee(); if (E.dataset.cle === cle) return; E.dataset.cle = cle; E.innerHTML = '<div class="psg-p"></div><canvas class="ouv-a"></canvas><canvas></canvas>'; const d = R.ownerDocument, x = d.createElement("iframe"), g = d.createElement("div"); g.className = "psg-fausse"; g.textContent = nomPage(arrivee()); E.firstChild.append(g); x.tabIndex = -1; x.title = nomPage(arrivee()); x.setAttribute("aria-hidden", "true");
    x.onload = () => { try { const D = x.contentDocument; if (!D || !D.querySelector("header,main,mep-s,#mep-page,footer")) { x.remove(); return; } const st = D.createElement("style"); st.textContent = "html:root{scrollbar-width:none!important}html:root::-webkit-scrollbar{display:none!important}.vbar{display:none!important}"; D.head.appendChild(st); g.remove(); } catch (e) { x.remove(); } }; x.src = new URL(`../${version}/${arrivee()}?edition`, location.href).href; E.firstChild.appendChild(x); echelle();
  }
  function echelle() { const S = R && R.querySelector(".psg-scene"), E = S && S.querySelector(".psg-ecran"); if (E) E.style.transform = `scale(${S.clientWidth / TAILLE[0]})`; }
  function joueScene() {
    const E = R && R.querySelector(".psg-ecran"), p = propre(note(sur) || essai ? courant() : de(sur)); if (!E || !E.children.length) return; if (jeu) { const j = jeu; jeu = null; j.arrete(); } E.children[1].style.visibility = "hidden"; if (!p || p.t === "non") return;
    const moi = jeu = joue({ a: E.children[1], n: E.children[0], c: E.children[2] }, p, TAILLE[0], TAILLE[1], 0.6, () => { if (jeu === moi) jeu = null; });
  }
  let grand = null;
  function montre(p, garde) {         // en grand, sur la page ouverte. Rend ce qui l'arrête
    if (grand) grand.arrete(); p = propre(p); if (!doc || !p || p.t === "non") return null; const a = document.createElement("canvas"), c = document.createElement("canvas"); a.className = c.className = "psg-arrive ouv-grand"; cadre.append(a, c); document.body.classList.add("psg-joue");
    const fin = () => { a.remove(); c.remove(); if (grand === J) { grand = null; document.body.classList.remove("psg-joue"); } }; let J;
    if (garde && calme()) { let va = true; J = { arrete() { va = false; fin(); } }; pret(p, frame.clientWidth, frame.clientHeight, 1).then(D => { if (va && D) D.peint(a, D.fin * (OUVERTURES[p.t][2].v || 0.9)); }, () => {}); grand = J; }      // l'aperçu du catalogue, pour qui demande moins de mouvement : une image
    else { J = { arrete() { j.arrete(); } }; grand = J; const j = joue({ a, n: frame, c }, p, frame.clientWidth, frame.clientHeight, 1, fin); }
    if (!garde) a.addEventListener("click", () => J.arrete()); return () => J.arrete();
  }

  /* ----- la fenêtre ----- */
  const rangee = (l, h) => `<div class="rang"><label>${l}</label><div class="duo">${h}</div></div>`, curseur = (l, k, a, b, pas, v, ph, u) => rangee(l, `<input type="range" data-v="${k}" min="${a}" max="${b}" step="${pas}" value="${v == null ? ph : v}"><input type="number" data-v="${k}" min="${a}" max="${b}" step="${pas}" value="${v == null ? "" : v}" placeholder="${ph}"${u ? ` title="${u}"` : ""}>`);
  const pastilles = (i, c, q) => `<input type="color" data-coul="${i}"${q ? ` data-q2="${q}"` : ""} value="${c}"><div class="pastilles">${couleursTheme().map(x => `<i style="background:${x.v}" data-teinte="${esc(String(x.v).slice(0, 7))}" data-pour="${i}"${q ? ` data-q2="${q}"` : ""} title="Thème : ${esc(x.nom || x.id)}"></i>`).join("")}</div>`;
  const listePolices = f => { const l = [...new Set(policesSite().map(p => p.n).concat(OUVERTURES_FAITES.map(o => o[2].f).filter(Boolean), f || []))].sort((a, b) => a.localeCompare(b)); return `<option value="">Celle des titres</option>${l.map(n => `<option value="${esc(n)}"${n === f ? " selected" : ""}>${esc(n)}</option>`).join("")}`; };
  function reglages(p) {
    const d = OUVERTURES[p.t][2], cs = p.cs || [], q = p.p || {}, dp = PASSAGES[q.t] && PASSAGES[q.t][2];
    return `<h4>${esc(OUVERTURES[p.t][0])}</h4>${d.i ? rangee(d.i === 1 ? "Image" : "Photos", `<button data-a="image">${p.i && p.i.length ? d.i === 1 ? "La changer…" : `Les changer… (${p.i.length})` : d.i === 1 ? "La choisir…" : "Les choisir…"}</button>${p.i && p.i.length ? '<button data-a="sansImage" title="Sans">✕</button>' : ""}`) : ""}
      ${d.i === 1 ? "" : rangee("Texte", `<input type="text" data-v="x" maxlength="120" value="${esc(p.x || "")}" placeholder="${esc(nomSite())}">`) + rangee("Police", `<select data-v="f">${listePolices(p.f)}</select>`)}
      ${curseur("Vitesse", "v", 25, 300, 5, p.v, 100, "100 : comme d'origine ; 50 : deux fois plus lent")}${d.n ? curseur(d.n[0], "n", d.n[1], d.n[2], 1, p.n, d.n[3]) : ""}${d.a ? curseur(d.a, "a", 0, 300, 5, p.a, 100, "100 : comme d'origine") : ""}
      ${d.c.map((c, i) => rangee(c[0], pastilles(i, cs[i] || c[1]))).join("")}<div class="outils">${d.g ? '<button data-a="tirage" title="La même, avec un autre hasard">Autre tirage</button>' : ""}<button data-a="origine" title="Vitesse, couleurs… comme au départ">Comme au départ</button></div>
      <h4 class="ouv-suite">Puis l'écran s'en va</h4>${rangee("Par", `<select data-s="t"><option value="">D'un coup</option>${Object.keys(FAMILLES_PASSAGES).map(k => `<optgroup label="${FAMILLES_PASSAGES[k]}">${Object.keys(PASSAGES).filter(x => PASSAGES[x][1] === k).map(x => `<option value="${x}"${x === q.t ? " selected" : ""}>${esc(PASSAGES[x][0])}</option>`).join("")}</optgroup>`).join("")}</select>`)}
      ${dp ? (dp.s ? rangee("La page arrive", `<select data-s="s">${[["", "De droite"], ["g", "De gauche"], ["b", "D'en bas"], ["h", "D'en haut"]].map(x => `<option value="${x[0]}"${(q.s || "") === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`) : "") + rangee("Durée", `<input type="range" data-s="d" min="100" max="4000" step="50" value="${q.d || MepPassage.duree({ t: q.t })}"><input type="number" data-s="d" min="100" max="4000" step="50" value="${q.d || ""}" placeholder="${MepPassage.duree({ t: q.t })}" title="en millièmes de seconde">`) + (dp.c || []).map((c, i) => rangee(c[0], pastilles(i, (q.cs || [])[i] || c[1], "p"))).join("") : ""}`;
  }
  const quand = p => `<h4>Quand</h4>${rangee("Elle se joue", `<select data-v="q">${QUAND.map(x => `<option value="${x[0]}"${(p.q || "") === x[0] ? " selected" : ""}>${x[1]}</option>`).join("")}</select>`)}
      <div class="rang seul"><label><input type="checkbox" data-o="at"${p.at ? " checked" : ""}> Elle attend un clic pour s'ouvrir</label></div>${p.at ? rangee("Ce qui l'invite", `<input type="text" data-v="e" maxlength="40" value="${esc(p.e || "")}" placeholder="Entrer">`) : ""}
      <p class="petit">Un clic, une touche ou un coup de molette la passe. Les visiteurs qui demandent moins de mouvement à leur ordinateur, ou qui arrivent par un lien vers un endroit précis de la page, ne la voient pas ; les moteurs de recherche lisent la page comme d'habitude.</p>`;
  function html() {
    const p = courant(), mien = !!note(sur) || !!essai, t = p.t || "", suit_ = sur !== TOUS && !mien, S = note(TOUS), jouable = propre(suit_ ? de(sur) : p), sousP = new Set(); planSite().forEach(x => { if (x.f) (x.sous || []).forEach(y => { if (y.f) sousP.add(y.f); }); });
    const ligne = (f, n, sous) => `<button data-f="${esc(f)}" class="${f === sur ? "on" : ""}${f !== TOUS && note(f) ? " sien" : ""}${sous ? " n1" : ""}"><b>${esc(n)}</b>${f === TOUS || note(f) ? `<small>${esc(mot(f))}</small>` : ""}</button>`, oui = jouable && jouable.t !== "non" ? "" : " disabled";
    const cases = famille === "faites" ? OUVERTURES_FAITES.map(o => `<button data-faite="${o[0]}"><span>${esc(o[1])}</span></button>`) : Object.keys(OUVERTURES).filter(k => !famille || OUVERTURES[k][1] === famille).map(k => `<button data-t="${k}" class="${k === t ? "on" : ""}"><span>${esc(OUVERTURES[k][0])}</span></button>`);
    return `<nav class="psg-pages">${ligne(TOUS, "Tout le site")}<p class="petit">La première page qu'on ouvre, quelle qu'elle soit.</p><h4>Page par page</h4>${pagesVersion().map(f => ligne(f, nomPage(f), sousP.has(f))).join("")}</nav>
    <div class="psg-corps"><h3>${sur === TOUS ? "En arrivant sur le site, par n'importe quelle page" : `En arrivant sur « ${esc(nomPage(sur))} »`}</h3>
      <div class="segs psg-qui">${sur === TOUS ? `<button data-pour="site"${t ? "" : ' class="on"'}>Aucune</button><button data-pour="sien"${t ? ' class="on"' : ""}>Une ouverture</button>` : S ? `<button data-pour="site"${suit_ ? ' class="on"' : ""}>Comme le site (${esc(nom(S))})</button><button data-pour="sien"${mien && t !== "non" ? ' class="on"' : ""}>La sienne</button><button data-pour="non"${t === "non" ? ' class="on"' : ""}>Aucune</button>` : `<button data-pour="site"${suit_ || t === "non" ? ' class="on"' : ""}>Aucune</button><button data-pour="sien"${mien && t !== "non" ? ' class="on"' : ""}>Une ouverture</button>`}</div>
      <div class="psg-haut"><div class="psg-montre"><div class="psg-scene" title="Rejouer"><div class="psg-ecran"></div></div><div class="outils ouv-outils"><button data-a="joue" class="fort"${oui}>▶ Rejouer</button><button data-a="grand" title="Sur la page ouverte dans l'appli, à sa taille"${oui}>Voir en grand</button></div>${!t || t === "non" || suit_ ? "" : `<div class="ouv-quand">${quand(p)}</div>`}</div>
        <div class="psg-regl"><div>${suit_ && S ? '<p class="petit">Cette page suit le site. « La sienne » lui donne sa propre ouverture.</p>' : !t || t === "non" ? '<p class="petit">Aucune ouverture : la page s\'affiche tout de suite. En choisir une ci-dessous ; la souris dessus la fait jouer.</p>' : reglages(p)}</div></div></div>
      <div class="psg-bas"><div class="psg-fam"><button data-fam="faites"${famille === "faites" ? ' class="on"' : ""}>Toutes faites</button><button data-fam=""${famille ? "" : ' class="on"'}>Toutes les scènes</button>${Object.keys(FAMILLES_OUVERTURES).map(k => `<button data-fam="${k}"${famille === k ? ' class="on"' : ""}>${FAMILLES_OUVERTURES[k]}</button>`).join("")}</div>
      <div class="psg-grille ouv-grille">${cases.join("")}</div></div></div>`;
  }
  const faite = id => { const o = OUVERTURES_FAITES.find(x => x[0] === id)[2], p = note(sur) || {}; return Object.assign(neuve(o.t, null), { x: p.x, q: p.q, i: OUVERTURES[o.t][2].i ? p.i || (OUVERTURES[o.t][2].i === 2 ? photosDuSite() : undefined) : undefined }, copie(o)); };
  function repeint() {
    if (!R || !R.isConnected) return; if (sur !== TOUS && !pagesVersion().includes(sur)) sur = accueil(); const h = html(), T = R.querySelector(".psg-tout"); if (T.__html === h) return; T.__html = h;
    const E = R.querySelector(".psg-ecran"), lieux = [".psg-corps", ".psg-pages", ".psg-bas", ".psg-regl>div"], y = lieux.map(s => (R.querySelector(s) || "").scrollTop || 0), a = R.ownerDocument.activeElement, tenu = a && R.contains(a) && a.dataset.v ? [a.dataset.v, a.type] : null, neuf = R.ownerDocument.createElement("div"); neuf.innerHTML = h; if (E) neuf.querySelector(".psg-ecran").remove();
    const sig = x => [...x.querySelectorAll(".ouv-grille>button")].map(b => b.dataset.t || b.dataset.faite).join(), G = R.querySelector(".ouv-grille"), G2 = neuf.querySelector(".ouv-grille");
    if (G && sig(R) === sig(neuf)) { [...G2.children].forEach((b, i) => { G.children[i].className = b.className; }); G2.replaceWith(G); } else [...G2.children].forEach(b => vignettes.push([b, b.dataset.faite ? copie(OUVERTURES_FAITES.find(x => x[0] === b.dataset.faite)[2]) : { t: b.dataset.t }]));
    T.replaceChildren(...neuf.childNodes); if (E) R.querySelector(".psg-scene").appendChild(E); lieux.forEach((s, i) => { const x = R.querySelector(s); if (x) x.scrollTop = y[i]; }); if (tenu) { const x = [...R.querySelectorAll(`[data-v="${tenu[0]}"]`)].find(x => x.type === tenu[1]); if (x) x.focus(); }
    monte(); echelle(); dessine();
  }
  function dessine() { const W = R && R.ownerDocument.defaultView; if (!W || !vignettes.length || sourdine) return; sourdine = true; W.setTimeout(() => { sourdine = false; if (!R) { vignettes = []; return; } vignettes.splice(0, 6).forEach(([b, p]) => { if (b.isConnected && !b.querySelector(".ouv-mini")) { if (OUVERTURES[p.t][2].i === 2) p.i = photosDuSite(); vignette(b, p); } }); dessine(); }, 0); }
  function prend(q, fini, titre) { const p = Object.assign({}, courant(), q); if (!fini) { essai = p; return; } essai = null; if (JSON.stringify(propre(p)) === JSON.stringify(propre(note(sur)))) { repeint(); return; } if (change(sur, p, titre)) joueScene(); }
  const GESTES = {
    joue: joueScene, grand: () => montre(note(sur) ? courant() : de(sur)), tirage: () => prend({ g: 1 + Math.floor(Math.random() * 9999) }, true, "Ouverture : autre tirage"),
    origine: () => { const p = courant(); change(sur, { t: p.t, x: p.x, f: p.f, q: p.q, at: p.at, e: p.e, i: p.i, p: copie(OUVERTURES[p.t][2].p) }, "Ouverture comme au départ"); joueScene(); },
    image: () => { const un = OUVERTURES[courant().t][2].i === 1; choisirPhoto(u => { const l = [].concat(u).filter(Boolean); if (l.length) prend({ i: l }, true, un ? "Image de l'ouverture" : "Photos de l'ouverture"); }, !un); }, sansImage: () => prend({ i: undefined }, true, "Ouverture sans image"),
  };
  function branche(r) {
    r.addEventListener("click", ev => {
      if (ev.target.closest(".psg-scene")) { joueScene(); return; } const b = ev.target.closest("button,[data-teinte]"); if (!b || !r.contains(b) || b.disabled) return; const d = b.dataset;
      if (d.f) { sur = d.f; essai = null; repeint(); joueScene(); }
      else if (d.teinte) couleur_(d, d.teinte, true);
      else if (d.faite) { const o = OUVERTURES_FAITES.find(x => x[0] === d.faite); change(sur, faite(d.faite), "Ouverture : " + o[1]); joueScene(); }
      else if (d.t) { change(sur, neuve(d.t, note(sur)), "Ouverture : " + OUVERTURES[d.t][0]); joueScene(); }
      else if (d.fam != null) { famille = d.fam; repeint(); }
      else if (d.pour) { const p = note(sur), S = note(TOUS); if (d.pour === "site") change(sur, null, sur === TOUS || !S ? "Plus d'ouverture" : "Ouverture comme le site"); else if (d.pour === "non") change(sur, { t: "non" }, "Pas d'ouverture sur cette page"); else if (!p || p.t === "non") change(sur, sur !== TOUS && S ? copie(S) : neuve("lettres", null), "Une ouverture"); joueScene(); }
      else if (GESTES[d.a]) GESTES[d.a]();
    });
    const couleur_ = (d, v, fini) => { const p = courant(), i = +(d.pour || d.coul); if (d.q2) { const q = Object.assign({}, p.p), cs = (q.cs || []).slice(); cs[i] = v; q.cs = Array.from(cs, c => c || ""); prend({ p: q }, fini, "Couleur du passage"); } else { const cs = (p.cs || []).slice(); cs[i] = v; prend({ cs: Array.from(cs, c => c || "") }, fini, "Couleur de l'ouverture"); } };
    const entre = fini => ev => {
      const e = ev.target, d = e.dataset; if (d.coul != null) { couleur_(d, e.value, fini); return; } if (d.o) { if (fini) prend({ [d.o]: e.checked ? 1 : undefined }, true, "L'ouverture attend un clic"); return; } const k = d.v || d.s; if (!k) return;
      let v = e.value; if (e.type === "range" || e.type === "number") { v = v === "" ? undefined : Math.max(+e.min, Math.min(+e.max, +v)); r.querySelectorAll(d.v ? `[data-v="${k}"]` : `[data-s="${k}"]`).forEach(x => { if (x !== e) x.value = v == null ? x.type === "range" ? x.nextElementSibling.placeholder : "" : v; }); } if (!fini && e.type === "number") return;
      if (d.v) prend({ [k]: v === "" ? undefined : v }, fini, "Réglage de l'ouverture"); else if (k === "t") prend({ p: v ? { t: v } : undefined }, fini, "L'ouverture s'en va autrement"); else prend({ p: Object.assign({}, courant().p, { [k]: v === "" ? undefined : v }) }, fini, "L'ouverture s'en va autrement");
    };
    r.addEventListener("input", entre(false)); r.addEventListener("change", entre(true)); r.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.tagName === "INPUT" && /^(text|number)$/.test(ev.target.type)) { ev.preventDefault(); ev.target.blur(); } });
    const W = r.ownerDocument.defaultView; if (W.ResizeObserver) new W.ResizeObserver(() => echelle()).observe(r);
  }
  async function fenetre(f) {
    finTexte(); if (doc) range(); if (f) { sur = f; essai = null; } else if (!sur || (sur !== TOUS && !pagesVersion().includes(sur))) sur = note(TOUS) && !note(accueil()) ? TOUS : accueil();
    const r = await window.ATELIER_FENETRE("ouvertures", "Ouverture du site", 940, 780); if (!r) return;
    if (R !== r) { R = r; r.classList.add("psg"); r.innerHTML = '<div class="psg-tout"></div>'; branche(r); const stop = Fil.ecoute ? Fil.ecoute(() => { essai = null; repeint(); }) : null; r.addEventListener("atelier-ferme", () => { if (R !== r) return; if (jeu) { const j = jeu; jeu = null; j.arrete(); } R = null; essai = null; vignettes = []; if (stop) stop(); }, { once: true }); }
    repeint(); joueScene();
  }
  function groupeVolet() {            // « Toute la page », rubrique « Navigation »
    const p = de(page), S = note(TOUS); return `<p class="petit">Ce qu'un visiteur voit un instant en arrivant, avant la page. Rien d'office. Sur cette page : <b>${esc(nom(p))}</b>${!note(page) && S ? ", comme tout le site" : ""}.</p><div class="outils"><button data-act="ouvertureVoir"${nom(p) === "aucune" ? " disabled" : ""}>▶ Voir</button><button data-act="ouvertureFenetre">La choisir, la régler…</button></div>`;
  }
  ajouteModeles("Ouvertures du site", OUVERTURES_FAITES.map(([id, n, o, mots]) => ({ id: "ouv-" + id, nom: n, mots: "ouverture arrivée entrée intro écran de chargement " + OUVERTURES[o.t][0].toLowerCase() + " " + mots, mini: "<span>▶</span>", ouv: o, demoSeule: 1, demo: () => montre(Object.assign({ p: copie(OUVERTURES[o.t][2].p) }, OUVERTURES[o.t][2].i === 2 ? { i: photosDuSite() } : {}, copie(o), { at: 0 }), true),
    fait: () => ({ sorte: "geste", fais: () => { if (enApercu) return; const f = accueil(); sur = f; change(f, faite(id), "Ouverture : " + n); dit(f === TOUS ? "Le site s'ouvre maintenant ainsi." : `« ${nomPage(f)} » s'ouvre maintenant ainsi. Tout se règle dans la fenêtre « Ouverture du site ».`); fenetre(f); } }) })));
  return { fenetre, change, note, de, mot, nom, montre, groupeVolet, pret, propre, neuve, accueil, get racine() { return R; }, get joue() { return jeu; }, get grand() { return grand; } };
})();
const FAITS_OUVERTURES = { ouvertureFenetre: () => Ouvertures.fenetre(), ouvertureVoir: () => Ouvertures.montre(Ouvertures.de(page)) };
