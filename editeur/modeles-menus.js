/* Origami Atelier : les modèles — les menus. Famille du catalogue : Menus et repères.
   Le format est décrit en tête de modeles.js : ajouteModeles(famille, [{ id, nom, mots, mini, photos, fait }, …]).
   Chaque modèle est un menu ordinaire (elements.js, sorte « menu ») posé avec des réglages tout faits : une fois posé, tout s'y règle
   dans le volet de droite comme sur un menu neuf. Ses liens sont ceux du menu du site (menuDuSite), sinon les pages du site.
     d : les réglages du menu (voir ELEMENTS.menu et son volet dans elements-reglages.js)
     w, h : sa taille sur ordinateur ; le téléphone et la tablette suivent comme pour tout objet ajouté
     g : sa place et son texte (fs taille, lh interligne, pad marge intérieure…), c : son allure (police, capitales, espacement, fond, bordure…)
     libre : il peut dépasser de sa section (un sous-menu ou un bouton ☰ n'y est pas coupé)
   Sur tablette et téléphone : « burger » vaut "m" (☰ sur téléphone), "t" (☰ sur tablette et téléphone) ou "toujours" ;
   « def » garde les liens sur une ligne qui défile du doigt au téléphone, au lieu de passer à la ligne.
   Couleurs : lavande #9781ff et nuit #0b0a10, qui prennent celles du thème du site (accentsTheme). */
"use strict";
const MODELES_MENUS = {
  capitales: { nom: "Capitales", mots: "majuscules espacé élégant chic mode", w: 680, h: 40, libre: true,
    d: { sens: "h", gap: 44, trait: true, te: 1, burger: "m" }, g: { fs: 13, lh: 1.3 }, c: { maj: "uppercase", ls: 3, gras: "600" } },
  pastilles: { nom: "Pastilles", mots: "pilule arrondi bouton capsule", w: 640, h: 48, libre: true,
    d: { sens: "h", gap: 8, px: 18, py: 8, rayon: 40, fs: "#9781ff33", fa: "#9781ff", ca: "#0b0a10", burger: "m" }, g: { fs: 16, lh: 1.3 } },
  capsule: { nom: "Barre capsule", mots: "barre arrondie fond pilule flottant centré", w: 560, h: 56, libre: true,
    d: { sens: "h", gap: 4, px: 16, py: 9, rayon: 40, al: "c", fs: "#ffffff1a", fa: "#ffffff", ca: "#0b0a10", burger: "m" }, g: { fs: 15, lh: 1.3, pad: 6 }, c: { bg: "#ffffff14", rayon: 40 } },
  onglets: { nom: "Onglets", mots: "tabs fiches classeur carré", w: 640, h: 46, libre: true,
    d: { sens: "h", gap: 0, px: 20, py: 11, fs: "#ffffff14", fa: "#9781ff", ca: "#0b0a10", ga: "600", burger: "m" }, g: { fs: 15, lh: 1.3 }, c: { bd: { e: 1, c: "#9781ff", h: false, d: false, g: false } } },
  surligne: { nom: "Surligné", mots: "marqueur fluo surligneur", w: 600, h: 44, libre: true,
    d: { sens: "h", gap: 18, px: 6, py: 2, fs: "#9781ff", cs: "#0b0a10", fa: "#9781ff", ca: "#0b0a10", burger: "m" }, g: { fs: 18, lh: 1.3 } },
  separes: { nom: "Séparés", mots: "séparateur barre point centré", w: 620, h: 40, libre: true,
    d: { sens: "h", gap: 38, sep: "|", al: "c", cs: "#9781ff", ca: "#9781ff", burger: "m" }, g: { fs: 16, lh: 1.3 } },
  etoiles: { nom: "Étoiles", mots: "séparateur étoile décoratif fantaisie centré", w: 640, h: 40, libre: true,
    d: { sens: "h", gap: 44, sep: "✦", al: "c", cs: "#9781ff", ca: "#9781ff", burger: "m" }, g: { fs: 17, lh: 1.3 }, c: { ital: "italic" } },
  discret: { nom: "Discret", mots: "petit minimal léger gris sobre", w: 520, h: 32, libre: true,
    d: { sens: "h", gap: 22, c: "#ffffffa6", cs: "#ffffff", ca: "#ffffff", ga: "600", burger: "m" }, g: { fs: 13, lh: 1.3 } },
  reparti: { nom: "Réparti", mots: "toute la largeur justifié étalé barre", w: 1000, h: 44, libre: true,
    d: { sens: "h", al: "e", gap: 20, trait: true, burger: "t" }, g: { fs: 16, lh: 1.3 }, c: { maj: "uppercase", ls: 1.5 } },
  defilant: { nom: "Défile au téléphone", mots: "téléphone glisser une ligne horizontal swipe pastilles", w: 640, h: 48, libre: true,
    d: { sens: "h", gap: 8, px: 16, py: 8, rayon: 40, fs: "#9781ff33", fa: "#9781ff", ca: "#0b0a10", def: true }, g: { fs: 15, lh: 1.3 } },
  tablette: { nom: "☰ dès la tablette", mots: "burger tablette téléphone responsive", w: 620, h: 48, libre: true,
    d: { sens: "h", gap: 30, trait: true, burger: "t", bt: 48, volet: "plein", vt: 30 }, g: { fs: 17, lh: 1.3 } },
  lateral: { nom: "Barre latérale", mots: "vertical côté sidebar trait gauche", w: 240, h: 230,
    d: { sens: "v", gap: 2, px: 18, py: 9, fs: "#ffffff0f", fa: "#9781ff26", ca: "#9781ff", ga: "600" }, g: { fs: 16, lh: 1.3 }, c: { bd: { e: 2, c: "#9781ff", h: false, d: false, b: false } } },
  sommaire: { nom: "Sommaire", mots: "vertical numéroté table matières chapitres capitales", w: 260, h: 230,
    d: { sens: "v", gap: 14, trait: true, te: 1, cs: "#9781ff" }, g: { fs: 13, lh: 1.3 }, c: { maj: "uppercase", ls: 2.5 } },
  editorial: { nom: "Grands titres", mots: "vertical grand éditorial magazine affiche", w: 420, h: 300,
    d: { sens: "v", gap: 2, cs: "#9781ff", ca: "#9781ff" }, g: { fs: 40, lh: 1.12 }, c: () => ({ font: policeDe("h1,h2") }) },
  burgerPlein: { nom: "☰ plein écran", mots: "burger hamburger plein écran grand menu", w: 130, h: 48, libre: true,
    d: { sens: "h", burger: "toujours", bt: 48, bl: "Menu", volet: "plein", vt: 40, vg: 22, vf: "#0b0a10", va: "#9781ff" }, g: { fs: 15, lh: 1.3 }, c: { maj: "uppercase", ls: 2 } },
  burgerRond: { nom: "☰ rond", mots: "burger hamburger rond bouton pastille gauche", w: 56, h: 56, libre: true,
    d: { sens: "h", burger: "toujours", bt: 52, be: 2, bc: "#0b0a10", bf: "#9781ff", br: 30, volet: "gauche", vf: "#9781ff", vc: "#0b0a10", va: "#ffffff" }, g: { fs: 17, lh: 1.3 } },
};


/* ---------- leur case dans le catalogue : trois liens avec l'allure du modèle ---------- */
function miniMenu(M) {
  const d = M.d, c = typeof M.c === "function" ? {} : M.c || {}, k = M.g && M.g.fs > 30 ? 0.3 : 0.55, v = d.sens === "v";
  const hex = x => x ? String(x) : "";
  const mots = v ? ["Accueil", "Infos", "Contact"] : ["Accueil", "Contact"];      // en ligne, deux liens : trois ne tiennent pas dans la case
  const marque = d.burger === "t" || d.def ? (d.def ? "⇠⇢" : "☰") : "";
  // tailles de la mini ; en ligne, elle doit tenir dans sa case (76 px) : sa largeur est estimée, et lettres, marges et écarts réduits d'autant s'il le faut
  let fs = v ? Math.max(7, Math.min(10, Math.round((M.g && M.g.fs || 16) * k * .7))) : Math.max(6, Math.min(8.5, (M.g && M.g.fs || 16) * k * .75));
  let px = (d.px || 0) * k * .6, py = (d.py || 0) * k * .6, gap = v ? Math.max(1, Math.round((d.gap || 8) * .25)) : Math.max(2, Math.min(5, Math.round((d.gap || 10) * .12)));
  const ls = c.ls ? Math.min(.8, c.ls * .25) : 0, lettres = mots.join("").length;
  if (!v) {
    const large = lettres * (fs * (c.maj ? .72 : .56) + ls) + mots.length * 2 * px + (mots.length - 1) * (d.sep ? 2 * gap + fs * .6 : gap) + (marque ? 3 + 9 * marque.length : 0) + (c.bg ? 4 : 0);
    if (large > 66) { const f = 66 / large; fs = Math.max(4.5, fs * f); px *= f; gap = Math.max(1, gap * f); }
  }
  const lien = (t, ici) => `<u style="display:inline-block;text-decoration:none;white-space:nowrap;padding:${Math.round(py)}px ${Math.round(px)}px;border-radius:${d.rayon ? 20 : 0}px;`
    + `background:${ici ? hex(d.fa) || "transparent" : "transparent"};color:${ici ? hex(d.ca) || "inherit" : hex(d.c) || "inherit"};${ici && d.trait ? "box-shadow:inset 0 -1.5px currentColor;" : ""}${ici && d.fs && !d.fa ? `background:${hex(d.fs)};color:${hex(d.cs) || "inherit"};` : ""}">${t}</u>`;
  if (d.burger === "toujours") {
    const b = d.bf ? `background:${d.bf};color:${d.bc || "inherit"};border-radius:${d.br ? "50%" : "0"};` : "";
    return `<b class="pmn" style="gap:5px"><i class="pmn-b" style="${b}"><i></i><i></i><i></i></i>${d.bl ? `<span style="font-size:9px;letter-spacing:1px;text-transform:uppercase">${esc(d.bl)}</span>` : ""}</b>`;
  }
  const sep = d.sep ? `<s style="text-decoration:none;opacity:.55">${esc(d.sep)}</s>` : "";
  const st = [`font-size:${+fs.toFixed(2)}px`, v ? "flex-direction:column;align-items:flex-start" : "", `gap:${+gap.toFixed(1)}px`,
    c.maj ? "text-transform:uppercase" : "", ls ? `letter-spacing:${ls}px` : "", c.gras ? `font-weight:${c.gras}` : "", c.ital ? "font-style:italic" : "",
    c.bg ? `background:${c.bg};padding:2px;border-radius:${c.rayon ? 12 : 0}px` : "", c.bd ? (c.bd.g === false ? "border-bottom" : "border-left") + `:${Math.max(1, c.bd.e * .6)}px solid ${c.bd.c}` : "", typeof M.c === "function" ? "font-family:Georgia,serif" : ""].filter(Boolean).join(";");
  return `<b class="pmn" style="${st}">${mots.map((t, i) => (i && sep ? sep : "") + lien(t, i === 0)).join("")}${marque ? `<em>${marque}</em>` : ""}</b>`;
}

/* Un site d'une ou deux pages : le menu est complété de liens d'exemple (vers « # »), pour qu'on voie le modèle ; « Reprendre le menu du site »
   (volet de droite) les remplace par les pages. */
function liensModele() {
  const l = menuDuSite(), vus = new Set(l.map(x => String(x.l || "").toLowerCase()));
  ["À propos", "Projets", "Agenda", "Contact"].forEach(t => { if (l.length < 4 && !vus.has(t.toLowerCase())) l.push({ l: t, href: "#" }); });
  return l;
}
ajouteModeles("Menus et repères", Object.keys(MODELES_MENUS).map(k => {
  const M = MODELES_MENUS[k];
  return { id: "menu-" + k.replace(/[A-Z]/g, x => "-" + x.toLowerCase()), nom: M.nom, mots: "menu navigation liens " + M.mots, mini: miniMenu(M),
    fait: () => ({ sorte: "objet", type: "menu", data: Object.assign({ items: liensModele() }, copie(M.d)), w: M.w, h: M.h, libre: !!M.libre,
      nom: "Menu " + M.nom.charAt(0).toLowerCase() + M.nom.slice(1), g: copie(M.g || {}), c: typeof M.c === "function" ? M.c() : copie(M.c || {}) }) };
}));
