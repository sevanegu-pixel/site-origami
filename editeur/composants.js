/* Origami Atelier : les composants libres (famille « Composants libres » du volet « Ajouter »).
   Des bibliothèques libres de droit écrites par d'autres (glitch, avant/après, photo 360°, son en forme d'onde…), rangées avec le logiciel dans
   editeur/composants/<id>/ telles qu'elles sortent de leur paquet officiel, avec leur licence (editeur/composants/fabrique.py les refait).
   Elles marchent donc sans connexion, et une page ne charge que celles dont elle se sert.

   Chaque composant est un élément tout fait comme les autres (ELEMENTS, REGLAGES, NOUVEAUX : voir elements.js) de type « cp-<id> ».
   Sa boîte s'écrit <div class="mepw mepw-cp" data-cp="<id>" data-f="<fichiers à charger>" data-r="<réglages en JSON>"> ; dedans, de quoi se
   lire sans JavaScript (l'image, le texte, le chiffre final, le lecteur de son…). C'est vivant.js (composants()) qui charge les fichiers dans la
   page et met le composant en route : depuis editeur/composants/ dans l'appli, depuis composants/ sur le site, où mep.copie_composants (à la
   fabrication) et fabrique.js (« Voir le site », « Exporter ») ne copient que ceux dont les pages se servent.
   Tout ce que le composant doit savoir passe par data-r, jamais par le style : un réglage changé refait la boîte, et le composant repart.
   Dans l'éditeur (mode « Éditer »), rien ne part tout seul : chacun montre une image fixe de ce qu'il fera. */
"use strict";
const COMPOSANTS = {      // la fiche de chacun : la bibliothèque, sa version et sa licence, ses fichiers (dans l'ordre où la page les charge)
  glitch: { nom: "Glitch", lib: "PowerGlitch", v: "2.5.0", lic: "MIT", de: "Benjamin Raymond", url: "github.com/7PH/powerglitch", f: ["powerglitch.min.js"] },
  avantapres: { nom: "Avant / après", lib: "img-comparison-slider", v: "8.0.7", lic: "MIT", de: "Dmytro Snisarenko", url: "github.com/sneas/img-comparison-slider", f: ["img-comparison-slider.js"] },
  panorama: { nom: "Photo 360°", lib: "Pannellum", v: "2.5.7", lic: "MIT", de: "Matthew Petroff", url: "pannellum.org", f: ["pannellum.css", "pannellum.js"] },
  onde: { nom: "Son en forme d'onde", lib: "wavesurfer.js", v: "7.12.1", lic: "BSD-3-Clause", de: "katspaugh et ses contributeurs", url: "wavesurfer.xyz", f: ["wavesurfer.min.js"] },
  lottie: { nom: "Animation Lottie", lib: "lottie-web", v: "5.13.0", lic: "MIT", de: "Airbnb (Bodymovin)", url: "github.com/airbnb/lottie-web", f: ["lottie_light.min.js"] },
  annote: { nom: "Mots soulignés à la main", lib: "Rough Notation", v: "0.5.1", lic: "MIT", de: "Preet Shihn", url: "roughnotation.com", f: ["rough-notation.iife.js"] },
  machine: { nom: "Machine à écrire", lib: "Typed.js", v: "2.1.0", lic: "MIT", de: "Matt Boldt", url: "github.com/mattboldt/typed.js", f: ["typed.umd.js"] },
  compteur: { nom: "Chiffre qui compte", lib: "CountUp.js", v: "2.10.1", lic: "MIT", de: "Jamie Perkins", url: "inorganik.github.io/countUp.js", f: ["countUp.umd.js"] },
  confettis: { nom: "Confettis", lib: "canvas-confetti", v: "1.9.4", lic: "ISC", de: "Kiril Vatev", url: "github.com/catdad/canvas-confetti", f: ["confetti.browser.js"] },
  penche: { nom: "Carte qui penche", lib: "vanilla-tilt.js", v: "1.8.1", lic: "MIT", de: "Șandor Sergiu", url: "micku7zu.github.io/vanilla-tilt.js", f: ["vanilla-tilt.min.js"] },
  livre: { nom: "Livre à feuilleter", lib: "StPageFlip", v: "2.0.7", lic: "MIT", de: "Nodlik", url: "nodlik.github.io/StPageFlip", f: ["page-flip.browser.js"] },
  objet3d: { nom: "Objet en 3D", lib: "model-viewer", v: "4.4.0", lic: "Apache-2.0", de: "Google", url: "modelviewer.dev", f: ["model-viewer-umd.min.js"] },
  brouille: { nom: "Texte qui se brouille", lib: "baffle", v: "0.3.6", lic: "MIT", de: "Cam Wiegert", url: "camwiegert.github.io/baffle", f: ["baffle.min.js"] },
  qrcode: { nom: "QR code", lib: "qrcode-generator", v: "2.0.4", lic: "MIT", de: "Kazuhiko Arase", url: "github.com/kazuhikoarase/qrcode-generator", f: [] },      // dessiné dans l'appli : la page ne reçoit qu'une image
};
window.MEP_CP_BASE = new URL("composants/", location.href).href;
if (typeof qrcode === "function" && qrcode.stringToBytesFuncs) qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];      // un lien avec des accents      // d'où l'appli charge les composants dans la page qu'on édite (vivant.js)
const cpBoite = (id, r, dedans, plus) => `<div class="mepw mepw-cp mepw-cp-${id}" data-cp="${id}"${COMPOSANTS[id].f.length ? ` data-f="${esc(COMPOSANTS[id].f.join(" "))}"` : ""} data-r="${esc(JSON.stringify(r))}"${plus || ""}>${dedans}</div>`;
const cpNum = (v, a, b, d) => bornes(v == null || v === "" ? d : +v, a, b, d);
const cpTexte = t => riche(t || "");      // un texte écrit dans le volet : les retours à la ligne restent
const cpGrande = src => { const s = tailles(src); return s ? `${s.base}-${s.t[s.t.length - 1]}${s.ext}` : adresse(src || ""); };      // la plus grande taille d'une photo du site
const cpLarg = it => [(it && it.d && it.d.w) || 600, (it && it.m && it.m.w) || 300];
const CP_QUAND = [["ecran", "En arrivant à l'écran"], ["auto", "Dès l'ouverture de la page"], ["survol", "Au survol de la souris"], ["clic", "Au clic"]];
const cpQuand = (d, sauf, def) => { const l = CP_QUAND.filter(q => !(sauf || "").includes(q[0])); return l.some(q => q[0] === d.quand) ? d.quand : def || l[0][0]; };
const cpMots = (h, cls) => cpTexte(h).replace(/\*([^*]+)\*/g, `<span class="${cls}">$1</span>`);      // *ces mots* : ceux que vise l'effet

/* ---------- comment chacun s'écrit dans la page ---------- */
const CP_HTML = {
  glitch(d, a, it) {
    const r = { quand: cpQuand(d, "ecran", "auto"), duree: cpNum(d.duree, 0.3, 30, 2.5), de: cpNum(d.de, 0, 100, 50), a: cpNum(d.a, 0, 100, 70), secoue: cpNum(d.secoue, 0, 100, 20), tranches: cpNum(d.tranches, 0, 30, 6), haut: cpNum(d.haut, 1, 100, 15), teinte: d.teinte !== false, pulse: !!d.pulse, coupe: !!d.coupe };
    if (d.sorte === "texte") return cpBoite("glitch", r, `<p class="mepw-cp-t">${cpTexte(d.texte || "Glitch")}</p>`);
    if (!d.src) return absent("Glitch : choisir une image dans le volet de droite");
    return cpBoite("glitch", r, img(d.src, d.alt, cpLarg(it), st(styleCad(d.cad))));
  },
  avantapres(d, a, it) {
    if (!d.a || !d.b) return absent("Avant / après : choisir les deux images dans le volet de droite");
    const etiq = (t, cote) => t ? `<span class="mepw-cp-etq mepw-cp-etq-${cote}">${esc(t)}</span>` : "";
    const v = d.sens === "v", r = { sens: v ? "v" : "h", survol: !!d.survol };
    return cpBoite("avantapres", r, `<img-comparison-slider value="${cpNum(d.pos, 0, 100, 50)}"${v ? ' direction="vertical"' : ""}${d.survol ? ' hover="hover"' : ""}${d.clavier === false ? ' keyboard="disabled"' : ""} tabindex="0">`
      + `<figure slot="first" class="mepw-cp-av">${img(d.a, d.altA || "Avant", cpLarg(it))}${etiq(d.la, v ? "h" : "g")}</figure>`
      + `<figure slot="second" class="mepw-cp-ap">${img(d.b, d.altB || "Après", cpLarg(it))}${etiq(d.lb, v ? "b" : "d")}</figure>`
      + (d.poignee === false ? `<span slot="handle"></span>` : "") + `</img-comparison-slider>`,
      st({ "--mw-dc": d.trait, "--mw-dw": px(d.ep), "--mw-hc": d.pc, "--mw-ec": d.ec, "--mw-ef": d.ef }));
  },
  panorama(d) {
    if (!d.src) return absent("Photo 360° : choisir une photo panoramique (équirectangulaire) dans le volet de droite");
    const r = { src: cpGrande(d.src), tourne: cpNum(d.tourne, -20, 20, 2), yaw: cpNum(d.yaw, -180, 180, 0), pitch: cpNum(d.pitch, -90, 90, 0), champ: cpNum(d.champ, 30, 120, 100),
      commandes: d.commandes !== false, plein: d.plein !== false, molette: !!d.molette, boussole: !!d.boussole, titre: d.titre || "" };
    return cpBoite("panorama", r, `<div class="mepw-cp-pano">${img(d.src, d.alt || d.titre || "Photo à 360°", [1200, 600])}</div>`);
  },
  onde(d) {
    if (!d.src) return absent("Son en forme d'onde : choisir un son dans le volet de droite");
    const r = { couleur: d.couleur || "#9781ff", lu: d.lu || "#ffffff", curseur: d.curseur || "", barre: cpNum(d.barre, 0, 20, 3), ecart: cpNum(d.ecart, 0, 20, 2), arrondi: cpNum(d.arrondi, 0, 20, 2), haut: cpNum(d.haut, 20, 400, 80), boucle: !!d.boucle, plat: !!d.plat };
    return cpBoite("onde", r, `${d.titre ? `<p class="mepw-cp-st">${esc(d.titre)}</p>` : ""}<div class="mepw-cp-lec"><button type="button" class="mepw-cp-lire" aria-label="Lire">▶\uFE0E</button><div class="mepw-cp-w"></div>${d.temps !== false ? `<span class="mepw-cp-tps"></span>` : ""}</div>`
      + `<audio src="${esc(adresse(d.src))}" controls preload="metadata"${d.boucle ? " loop" : ""}></audio>`, st({ "--mw-bt": d.bf, "--mw-bc": d.bc }));
  },
  lottie(d) {
    if (!d.src) return absent("Animation Lottie : choisir un fichier .json dans le volet de droite");
    const r = { src: adresse(d.src), quand: cpQuand(d, "", "ecran"), boucle: d.boucle !== false, vitesse: cpNum(d.vitesse, 0.1, 5, 1), arret: cpNum(d.arret, 0, 100, 0), retour: !!d.retour, remplir: d.fit === "cover" };
    return cpBoite("lottie", r, `<div class="mepw-cp-lot" role="img" aria-label="${esc(d.alt || "Animation")}"></div>`);
  },
  annote(d) {
    const r = { forme: /^(underline|box|circle|highlight|strike-through|crossed-off|bracket)$/.test(d.forme) ? d.forme : "underline", couleur: d.couleur || "#9781ff", ep: cpNum(d.ep, 0.5, 12, 2), passes: cpNum(d.passes, 1, 4, 2), duree: cpNum(d.duree, 0.1, 5, 0.8), marge: cpNum(d.marge, 0, 40, 5), quand: cpQuand(d, "clic", "ecran"), suite: d.suite !== false };
    return cpBoite("annote", r, `<p class="mepw-cp-t">${cpMots(d.texte || "Un texte où *ces mots* sont soulignés à la main.", "mepw-cp-m")}</p>`);
  },
  machine(d) {
    const l = String(d.phrases || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean), phrases = l.length ? l : ["du cirque", "du théâtre", "de la poésie"];
    const r = { phrases, frappe: cpNum(d.frappe, 10, 300, 60), efface: cpNum(d.efface, 5, 300, 30), pause: cpNum(d.pause, 0, 10, 1.6), boucle: d.boucle !== false, curseur: d.curseur == null ? "|" : String(d.curseur).slice(0, 3), melange: !!d.melange, quand: cpQuand(d, "survol clic", "ecran") };
    return cpBoite("machine", r, `<p class="mepw-cp-t">${d.avant ? cpTexte(d.avant) + " " : ""}<span class="mepw-cp-tape">${esc(phrases[0])}</span>${d.apres ? " " + cpTexte(d.apres) : ""}</p>`);
  },
  compteur(d) {
    const a = +d.a || 0, dec = cpNum(d.dec, 0, 4, 0), sep = d.sep == null || d.sep === "" ? "\u202f" : d.sep === "-" ? "" : d.sep, virg = d.virg || ",";
    const ecrit = v => { const [e, f] = Math.abs(v).toFixed(dec).split("."); return (v < 0 ? "−" : "") + e.replace(/\B(?=(\d{3})+(?!\d))/g, sep) + (f ? virg + f : ""); };
    const r = { de: +d.de || 0, a, duree: cpNum(d.duree, 0.2, 20, 2.5), dec, sep, virg, avant: d.avant || "", apres: d.apres || "", quand: cpQuand(d, "survol clic", "ecran"), doux: d.doux !== false };
    return cpBoite("compteur", r, `<p class="mepw-cp-t"><span class="mepw-cp-n">${esc(r.avant + ecrit(a) + r.apres)}</span></p>${d.legende ? `<p class="mepw-cp-leg">${cpTexte(d.legende)}</p>` : ""}`);
  },
  confettis(d) {
    const cs = String(d.couleurs || "").split(/[\s,;]+/).filter(c => /^#[0-9a-f]{3,8}$/i.test(c));
    const r = { quand: d.texte === "" ? (d.quand === "survol" ? "survol" : "ecran") : cpQuand(d, "auto", "clic"), nombre: cpNum(d.nombre, 10, 600, 120), large: cpNum(d.large, 10, 360, 70), vitesse: cpNum(d.vitesse, 5, 100, 45), taille: cpNum(d.taille, 0.3, 4, 1),
      gravite: cpNum(d.gravite, 0, 4, 1), formes: /^(square|circle|star|mix)$/.test(d.formes) ? d.formes : "mix", couleurs: cs, depuis: /^(objet|bas|haut|cotes)$/.test(d.depuis) ? d.depuis : "objet", duree: cpNum(d.duree, 0, 10, 0) };
    return cpBoite("confettis", r, d.texte === "" ? `<span class="mepw-cp-vide"></span>` : `<button type="button" class="mepw-cp-bout">${cpTexte(d.texte == null ? "Faire la fête" : d.texte)}</button>`,
      st({ "--mw-bf": d.bf, "--mw-bc": d.bc, "--mw-br": px(d.br) }));
  },
  penche(d, a, it) {
    if (!d.src) return absent("Carte qui penche : choisir une image dans le volet de droite");
    const r = { max: cpNum(d.max, 1, 45, 12), vitesse: cpNum(d.vitesse, 100, 3000, 400), persp: cpNum(d.persp, 200, 3000, 900), echelle: cpNum(d.echelle, 1, 1.5, 1.04), reflet: d.reflet !== false, refletMax: cpNum(d.refletMax, 0.05, 1, 0.35),
      axe: /^[xy]$/.test(d.axe) ? d.axe : "", inverse: !!d.inverse, gyro: d.gyro !== false };
    return cpBoite("penche", r, `<div class="mepw-cp-carte">${img(d.src, d.alt, cpLarg(it), st(styleCad(d.cad)))}${d.legende ? `<span class="mepw-cp-leg">${cpTexte(d.legende)}</span>` : ""}</div>`);
  },
  livre(d, a, it) {
    const items = (d.items || []).filter(x => x && x.src);
    if (!items.length) return absent("Livre à feuilleter : ajouter des pages (des images) dans le volet de droite");
    const r = { couverture: d.couverture !== false, ombre: cpNum(d.ombre, 0, 1, 0.5), vitesse: cpNum(d.vitesse, 200, 3000, 900), coins: d.coins !== false, une: !!d.une, ratio: cpNum(d.ratio, 0.3, 3, 0.71) };
    const l = cpLarg(it);
    return cpBoite("livre", r, `<div class="mepw-cp-pages">${items.map((x, i) => `<div class="mepw-cp-page"${i ? "" : ' data-une="1"'}>${img(x.src, x.alt || `Page ${i + 1}`, [l[0] / 2, l[1]])}</div>`).join("")}</div>`
      + (d.fleches !== false && items.length > 1 ? `<button type="button" class="mepw-cp-fl mepw-cp-prec" aria-label="Page précédente">‹</button><button type="button" class="mepw-cp-fl mepw-cp-suiv" aria-label="Page suivante">›</button>` : ""), st({ "--mw-fc": d.fc }));
  },
  objet3d(d) {
    if (!d.src) return absent("Objet en 3D : choisir un fichier .glb dans le volet de droite");
    const r = { tourne: d.tourne !== false, vitesse: cpNum(d.vitesse, 1, 180, 30), camera: d.camera !== false, zoom: !!d.zoom };
    return cpBoite("objet3d", r, `<model-viewer src="${esc(adresse(d.src))}" alt="${esc(d.alt || "Un objet en 3D")}"${d.poster ? ` poster="${esc(adresse(d.poster))}"` : ""} loading="lazy" interaction-prompt="none"`
      + ` exposure="${cpNum(d.expo, 0.1, 3, 1)}" shadow-intensity="${cpNum(d.ombre, 0, 2, 0.6)}"${d.orbite ? ` camera-orbit="${esc(String(d.orbite).replace(/[^\w.% -]/g, ""))}"` : ""} style="width:100%;height:100%;--poster-color:transparent">`
      + (d.poster ? `<img slot="poster" class="mepw-cp-poster" src="${esc(adresse(d.poster))}" alt="">` : "") + `</model-viewer>`);
  },
  brouille(d) {
    const r = { quand: cpQuand(d, "clic", "ecran"), signes: String(d.signes == null ? "█▓▒░/<>*+" : d.signes).slice(0, 60) || "█▓▒░", vitesse: cpNum(d.vitesse, 20, 500, 60), duree: cpNum(d.duree, 0.2, 10, 1.5), repete: cpNum(d.repete, 0, 60, 0) };
    return cpBoite("brouille", r, `<p class="mepw-cp-t">${cpTexte(d.texte || "Un texte qui se brouille puis se révèle")}</p>`);
  },
  qrcode(d) {
    const lien = String(d.lien || "").trim();
    if (!lien) return absent("QR code : écrire le lien dans le volet de droite");
    if (typeof qrcode !== "function") return absent("QR code : le dessin n'a pas pu se faire");
    const q = qrcode(0, /^[LMQH]$/.test(d.niveau) ? d.niveau : "M"); q.addData(lien); q.make();
    const n = q.getModuleCount(), m = cpNum(d.marge, 0, 10, 2), t = n + 2 * m, rond = d.points === "ronds";
    let p = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += rond ? `<circle cx="${x + m + 0.5}" cy="${y + m + 0.5}" r=".46"/>` : `M${x + m} ${y + m}h1v1h-1z`;
    const fg = sur(d.couleur) || "#000000", bg = sur(d.fond) || "#ffffff";
    const svg = `<svg viewBox="0 0 ${t} ${t}" role="img" aria-label="${esc(d.alt || "QR code : " + lien)}" shape-rendering="${rond ? "geometricPrecision" : "crispEdges"}"><rect width="${t}" height="${t}" style="fill:${esc(bg)}"/>${rond ? `<g style="fill:${esc(fg)}">${p}</g>` : `<path d="${p}" style="fill:${esc(fg)}"/>`}</svg>`;
    return cpBoite("qrcode", {}, d.clic ? `<a href="${esc(adresse(lien))}" target="_blank" rel="noopener">${svg}</a>` : svg);
  },
};
const CP_IC = { glitch: "▞", avantapres: "◧", panorama: "◎", onde: "∿", lottie: "✺", annote: "✍\uFE0E", machine: "⌨\uFE0E", compteur: "123", confettis: "✷", penche: "◇", livre: "📖\uFE0E", objet3d: "⬡", brouille: "▒", qrcode: "▦" };
const CP_TEXTE = /^(glitch|annote|machine|compteur|brouille|confettis|onde)$/;      // ceux dont les lettres se règlent dans la rubrique « Texte »
const CP_AUTO = /^(annote|machine|compteur|brouille)$/;      // leur hauteur suit leur texte
Object.keys(CP_HTML).forEach(id => {
  ELEMENTS["cp-" + id] = { nom: COMPOSANTS[id].nom, ic: CP_IC[id], texte: CP_TEXTE.test(id), css: ["cp", "cp-" + id], html: CP_HTML[id], auto: CP_AUTO.test(id) ? () => true : undefined };
});

/* ---------- leur feuille de style (seule celle des composants posés part dans la page) ---------- */
const CPM = "mep-a .mepw-cp";
Object.assign(CSS_ELEMENTS, {
  cp: `${CPM}{overflow:visible}${CPM} img{display:block;width:100%;height:100%;object-fit:cover;max-width:none;margin:0;border:0}${CPM} .mepw-cp-t{margin:0;padding:0;font:inherit;color:inherit}html.mep-edit ${CPM},html.mep-edit ${CPM} *{pointer-events:none!important}`,
  "cp-glitch": `${CPM}-glitch{display:flex;align-items:center}${CPM}-glitch .mepw-cp-t{width:100%}${CPM}-glitch>div{width:100%;height:100%}`,
  "cp-avantapres": `${CPM}-avantapres img-comparison-slider{display:block;width:100%;height:100%;outline:none;--divider-color:var(--mw-dc,#fff);--divider-width:var(--mw-dw,2px);--default-handle-color:var(--mw-hc,#fff)}`
    + `${CPM}-avantapres figure{position:relative;margin:0;width:100%;height:100%}${CPM}-avantapres img-comparison-slider:not(:defined) figure[slot=second]{display:none}`
    + `${CPM}-avantapres .mepw-cp-etq{position:absolute;padding:.25em .6em;font-size:.85em;line-height:1.2;background:var(--mw-ef,#000000a6);color:var(--mw-ec,#fff);pointer-events:none}`
    + `${CPM}-avantapres .mepw-cp-etq-g{left:10px;bottom:10px}${CPM}-avantapres .mepw-cp-etq-d{right:10px;bottom:10px}${CPM}-avantapres .mepw-cp-etq-h{left:10px;top:10px}${CPM}-avantapres .mepw-cp-etq-b{left:10px;bottom:10px}`,
  "cp-panorama": `${CPM}-panorama,${CPM}-panorama .mepw-cp-pano{width:100%;height:100%;overflow:hidden}${CPM}-panorama .pnlm-container{font-family:system-ui,-apple-system,sans-serif}`,
  "cp-onde": `${CPM}-onde{display:flex;flex-direction:column;gap:8px}${CPM}-onde .mepw-cp-st{margin:0;font-weight:600}${CPM}-onde .mepw-cp-lec{display:none;align-items:center;gap:12px}`
    + `${CPM}-onde.mepw-cp-pret .mepw-cp-lec{display:flex}${CPM}-onde.mepw-cp-pret audio{display:none}${CPM}-onde audio{display:block;width:100%}${CPM}-onde .mepw-cp-w{flex:1 1 auto;min-width:0}`
    + `${CPM}-onde .mepw-cp-lire{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:var(--mw-bt,#9781ff);color:var(--mw-bc,#0b0a10);font-size:16px;line-height:44px;padding:0;cursor:pointer}${CPM}-onde .mepw-cp-tps{flex:none;font-size:.8em;font-variant-numeric:tabular-nums;opacity:.8}`,
  "cp-lottie": `${CPM}-lottie .mepw-cp-lot{width:100%;height:100%}${CPM}-lottie svg{display:block}`,
  "cp-annote": `${CPM}-annote .mepw-cp-t{position:relative}${CPM}-annote .mepw-cp-m{position:relative}`,
  "cp-machine": `${CPM}-machine .typed-cursor{font-weight:300;opacity:1;animation:mepw-cp-clin .8s steps(1) infinite}@keyframes mepw-cp-clin{50%{opacity:0}}html.mep-edit ${CPM}-machine .typed-cursor{animation:none}`,
  "cp-compteur": `${CPM}-compteur .mepw-cp-n{font-variant-numeric:tabular-nums}${CPM}-compteur .mepw-cp-leg{margin:.3em 0 0;font-size:.4em;opacity:.85}`,
  "cp-confettis": `${CPM}-confettis{display:flex}${CPM}-confettis .mepw-cp-bout{flex:1 1 auto;margin:0;padding:.6em 1.2em;border:0;border-radius:var(--mw-br,6px);background:var(--mw-bf,#9781ff);color:var(--mw-bc,#0b0a10);font:inherit;cursor:pointer}`
    + `${CPM}-confettis .mepw-cp-vide{flex:1}html.mep-edit ${CPM}-confettis .mepw-cp-vide{outline:1px dashed #9781ff80}`,
  "cp-penche": `${CPM}-penche{perspective:none}${CPM}-penche .mepw-cp-carte{position:relative;width:100%;height:100%;transform-style:preserve-3d;overflow:hidden;border-radius:inherit}`
    + `${CPM}-penche .mepw-cp-leg{position:absolute;left:0;right:0;bottom:0;padding:.8em 1em;background:linear-gradient(transparent,#000000b3);color:#fff;transform:translateZ(30px)}`,
  "cp-livre": `${CPM}-livre{position:relative}${CPM}-livre .mepw-cp-pages{width:100%;height:100%}${CPM}-livre .mepw-cp-page{overflow:hidden;background:#fff}${CPM}-livre .mepw-cp-page img{object-fit:cover}`
    + `${CPM}-livre:not(.mepw-cp-pret) .mepw-cp-page:not([data-une]){display:none}${CPM}-livre:not(.mepw-cp-pret) .mepw-cp-page{width:50%;height:100%;margin:0 auto}`
    + `${CPM}-livre .mepw-cp-fl{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:40px;height:56px;border:0;background:none;color:var(--mw-fc,currentColor);font-size:42px;line-height:1;cursor:pointer;padding:0}${CPM}-livre .mepw-cp-prec{left:-44px}${CPM}-livre .mepw-cp-suiv{right:-44px}`,
  "cp-objet3d": `${CPM}-objet3d model-viewer{display:block;background:transparent}${CPM}-objet3d model-viewer:not(:defined) .mepw-cp-poster{width:100%;height:100%;object-fit:contain}`,
  "cp-brouille": "",
  "cp-qrcode": `${CPM}-qrcode svg{display:block;width:100%;height:100%}${CPM}-qrcode a{display:block;width:100%;height:100%}`,
});

/* ---------- le volet de droite ---------- */
const cpMerci = id => { const c = COMPOSANTS[id]; return `<p class="petit">Composant libre : ${esc(c.lib)} ${esc(c.v)}, licence ${esc(c.lic)}, par ${esc(c.de)} (${esc(c.url)}). Rangé avec le logiciel, il marche sans connexion ; le site n'en reçoit une copie, avec sa licence, que s'il s'en sert.</p>`; };
const cpQuandCase = (sauf, re) => choix("Se met en route", "a.quand", CP_QUAND.filter(q => !(sauf || "").includes(q[0])), re);
const cpVoir = `<p class="petit">Il ne bouge pas pendant qu'on édite : le mode « Naviguer » le montre comme chez un visiteur.</p>`;
const cpFichier = (label, k, v, act, ext) => rang(label, `${v ? `<span class="petit">${nomFichier(v)}</span>` : ""}<button data-act="${act}" data-pour="${k}"${ext ? ` data-ext="${ext}"` : ""}>${v ? "Changer…" : "Choisir…"}</button>`);
const REGLAGES_CP = {
  glitch: d => groupe("w-cp-glitch", "Glitch", `${segs("Sur", "a.sorte", [["", "Une image"], ["texte", "Un texte"]], true)}
      ${d.sorte === "texte" ? zone("Texte", "a.texte", { rangs: 2 }) : image("Image", "a.src", d.src) + champ("Description", "a.alt", "pour les personnes malvoyantes et Google")}
      ${choix("Quand", "a.quand", [["auto", "Tout le temps"], ["survol", "Au survol de la souris"], ["clic", "Au clic"]])}
      ${num("Durée d'un tour", "a.duree", { min: 0.3, max: 10, pas: 0.1, u: "s" })}${num("Le glitch commence à", "a.de", { min: 0, max: 100, u: "%" })}${num("et finit à", "a.a", { min: 0, max: 100, u: "%" })}
      ${sous("Force")}${num("Secousse", "a.secoue", { min: 0, max: 100, u: "%" })}${num("Tranches", "a.tranches", { min: 0, max: 30 })}${num("Hauteur des tranches", "a.haut", { min: 1, max: 100, u: "%" })}
      ${coche("a.teinte", "Les couleurs tournent", true)}${coche("a.pulse", "Pulsation (l'objet grossit un peu)")}${coche("a.coupe", "Couper ce qui dépasse du cadre")}
      <p class="petit">Le glitch commence et finit à une part du tour : de 0 à 100 %, il ne s'arrête jamais. Rien ne bouge chez les visiteurs qui ont demandé « moins de mouvement ».</p>${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("glitch")),
  avantapres: d => groupe("w-cp-avantapres", "Avant / après", `${image("Image avant", "a.a", d.a)}${champ("Étiquette", "a.la", "Avant")}${image("Image après", "a.b", d.b)}${champ("Étiquette", "a.lb", "Après")}
      ${segs("Sens", "a.sens", [["", "↔ Gauche / droite"], ["v", "↕ Haut / bas"]])}${num("Place du trait au départ", "a.pos", { min: 0, max: 100, u: "%" })}${coche("a.survol", "Le trait suit la souris (sans cliquer)")}
      ${sous("Trait et poignée")}${couleur("Trait", "a.trait")}${num("Épaisseur", "a.ep", { min: 0, max: 12, u: "px" })}${coche("a.poignee", "Montrer la poignée", true, true)}${d.poignee !== false ? couleur("Poignée", "a.pc") : ""}
      ${d.la || d.lb ? sous("Étiquettes") + couleur("Texte", "a.ec") + couleur("Fond", "a.ef") : ""}
      <p class="petit">Les deux images ont la même place : choisir des photos de même format. Le visiteur tire le trait, ou le pousse aux flèches du clavier.</p>`, true) + groupe("w-cp-merci", "Licence", cpMerci("avantapres")),
  panorama: d => groupe("w-cp-panorama", "Photo 360°", `${image("Photo", "a.src", d.src)}<p class="petit">Une photo panoramique entière (« équirectangulaire », deux fois plus large que haute), comme en font les téléphones en mode panorama 360° ou les appareils 360°.</p>
      ${champ("Titre", "a.titre", "facultatif")}${num("Rotation toute seule", "a.tourne", { min: -20, max: 20, pas: 0.5, u: "°/s" })}
      ${sous("Vue de départ")}${num("Direction", "a.yaw", { min: -180, max: 180, u: "°" })}${num("Hauteur", "a.pitch", { min: -90, max: 90, u: "°" })}${num("Champ de vision", "a.champ", { min: 30, max: 120, u: "°" })}
      ${sous("Commandes")}${coche("a.commandes", "Boutons de zoom", true)}${coche("a.plein", "Bouton plein écran", true)}${coche("a.molette", "Zoomer avec la molette (sinon la page défile)")}${coche("a.boussole", "Boussole")}
      <p class="petit">Le visiteur tourne la photo en la glissant. Une rotation négative tourne dans l'autre sens ; 0 : immobile.</p>${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("panorama")),
  onde: d => groupe("w-cp-onde", "Son en forme d'onde", `${cpFichier("Son", "a.src", d.src, "cpSon")}${champ("Titre", "a.titre", "facultatif")}
      ${sous("Onde")}${couleur("Couleur", "a.couleur")}${couleur("Partie écoutée", "a.lu")}${couleur("Curseur", "a.curseur")}${num("Hauteur", "a.haut", { min: 20, max: 400, u: "px" })}
      ${num("Largeur des barres", "a.barre", { min: 0, max: 20, u: "px" })}${d.barre === 0 ? "" : num("Écart", "a.ecart", { min: 0, max: 20, u: "px" }) + num("Arrondi", "a.arrondi", { min: 0, max: 20, u: "px" })}
      ${coche("a.plat", "Toutes les barres à la même hauteur maximale (normaliser)")}
      ${sous("Lecteur")}${couleur("Bouton", "a.bf")}${couleur("Signe du bouton", "a.bc")}${coche("a.temps", "Montrer le temps", true)}${coche("a.boucle", "Recommencer à la fin")}
      <p class="petit">Largeur des barres à 0 : une ligne continue. Un clic sur l'onde fait sauter à ce moment-là. Sans JavaScript, le visiteur a le lecteur habituel du navigateur.</p>`, true) + groupe("w-cp-merci", "Licence", cpMerci("onde")),
  lottie: d => groupe("w-cp-lottie", "Animation Lottie", `${cpFichier("Fichier", "a.src", d.src, "cpFichier", "json")}
      <p class="petit">Une animation au format Lottie (.json), comme en exportent After Effects (Bodymovin), Figma ou LottieFiles, où beaucoup sont libres de droit. Le format .lottie n'est pas lu : prendre la version .json.</p>
      ${cpQuandCase("", true)}${coche("a.boucle", "En boucle", true)}${num("Vitesse", "a.vitesse", { min: 0.1, max: 5, pas: 0.1, u: "×" })}${d.quand === "survol" ? coche("a.retour", "Revient en arrière quand la souris s'en va") : ""}
      ${num("Image montrée à l'arrêt", "a.arret", { min: 0, max: 100, u: "%" })}${choix("Dans son cadre", "a.fit", [["", "Entière"], ["cover", "Remplit le cadre (rogne)"]])}${champ("Description", "a.alt", "pour les personnes malvoyantes")}
      ${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("lottie")),
  annote: () => groupe("w-cp-annote", "Mots soulignés à la main", `${zone("Texte", "a.texte", { rangs: 3, ph: "Un texte où *ces mots* sont soulignés." })}<p class="petit">Les mots entre deux astérisques (*comme ceci*) reçoivent le trait. La police, la taille et la couleur du texte sont dans la rubrique « Texte ».</p>
      ${choix("Trait", "a.forme", [["underline", "Souligné"], ["circle", "Entouré"], ["box", "Encadré"], ["highlight", "Surligné"], ["strike-through", "Barré"], ["crossed-off", "Rayé d'une croix"], ["bracket", "Entre crochets"]])}
      ${couleur("Couleur du trait", "a.couleur")}${num("Épaisseur", "a.ep", { min: 0.5, max: 12, pas: 0.5, u: "px" })}${num("Passages du crayon", "a.passes", { min: 1, max: 4 })}${num("Écart avec les mots", "a.marge", { min: 0, max: 40, u: "px" })}
      ${sous("Mouvement")}${cpQuandCase("clic")}${num("Durée du trait", "a.duree", { min: 0.1, max: 5, pas: 0.1, u: "s" })}${coche("a.suite", "Les mots, l'un après l'autre", true)}
      <p class="petit">Le tracé change un peu à chaque fois, comme à la main. Dans l'appli, il est dessiné d'office.</p>`, true) + groupe("w-cp-merci", "Licence", cpMerci("annote")),
  machine: () => groupe("w-cp-machine", "Machine à écrire", `${champ("Avant", "a.avant", "Origami, c'est", null, true)}${zone("Ce qui s'écrit (une phrase par ligne)", "a.phrases", { rangs: 4, ph: "du cirque\ndu théâtre\nde la poésie" })}${champ("Après", "a.apres", "facultatif", null, true)}
      ${sous("Mouvement")}${cpQuandCase("survol clic")}${num("Frappe", "a.frappe", { min: 10, max: 300, u: "ms par lettre" })}${num("Effacement", "a.efface", { min: 5, max: 300, u: "ms par lettre" })}${num("Pause", "a.pause", { min: 0, max: 10, pas: 0.1, u: "s" })}
      ${coche("a.boucle", "Recommencer sans fin", true)}${coche("a.melange", "Dans le désordre")}${champ("Curseur", "a.curseur", "|")}
      <p class="petit">Dans l'appli, la première phrase est écrite d'office. Police et couleur : rubrique « Texte ».</p>`, true) + groupe("w-cp-merci", "Licence", cpMerci("machine")),
  compteur: () => groupe("w-cp-compteur", "Chiffre qui compte", `${num("De", "a.de", {})}${num("Jusqu'à", "a.a", {})}${num("Décimales", "a.dec", { min: 0, max: 4 })}
      ${champ("Avant le chiffre", "a.avant", "facultatif")}${champ("Après le chiffre", "a.apres", " spectateurs")}${choix("Milliers", "a.sep", [["", "1 000 (espace fine)"], ["'", "1'000"], [".", "1.000"], [",", "1,000"], ["-", "1000 (rien)"]])}${choix("Virgule", "a.virg", [["", "3,5"], [".", "3.5"]])}
      ${zone("Légende dessous", "a.legende", { rangs: 2, ph: "représentations depuis 2008" })}
      ${sous("Mouvement")}${cpQuandCase("survol clic")}${num("Durée", "a.duree", { min: 0.2, max: 20, pas: 0.1, u: "s" })}${coche("a.doux", "Ralentit à la fin", true)}
      <p class="petit">Dans l'appli et sans JavaScript, le chiffre final est écrit. Police et couleur : rubrique « Texte ».</p>`, true) + groupe("w-cp-merci", "Licence", cpMerci("compteur")),
  confettis: d => groupe("w-cp-confettis", "Confettis", `${champ("Texte du bouton", "a.texte", "vide : pas de bouton", null, true)}
      ${d.texte === "" ? choix("Partent", "a.quand", [["ecran", "Quand cet endroit arrive à l'écran"], ["survol", "Au survol de cet endroit"]]) : choix("Partent", "a.quand", [["clic", "Au clic sur le bouton"], ["survol", "Au survol du bouton"], ["ecran", "Quand le bouton arrive à l'écran"]])}
      ${choix("D'où", "a.depuis", [["objet", "De l'objet"], ["bas", "Du bas de l'écran"], ["haut", "Du haut de l'écran (pluie)"], ["cotes", "Des deux côtés"]])}
      ${num("Nombre", "a.nombre", { min: 10, max: 600 })}${num("Éventail", "a.large", { min: 10, max: 360, u: "°" })}${num("Élan", "a.vitesse", { min: 5, max: 100 })}${num("Taille", "a.taille", { min: 0.3, max: 4, pas: 0.1, u: "×" })}${num("Pesanteur", "a.gravite", { min: 0, max: 4, pas: 0.1, u: "×" })}
      ${num("Durée de la pluie", "a.duree", { min: 0, max: 10, pas: 0.5, u: "s" })}
      ${choix("Formes", "a.formes", [["mix", "Carrés et ronds"], ["square", "Carrés"], ["circle", "Ronds"], ["star", "Étoiles"]])}${champ("Couleurs", "a.couleurs", "vide : celles du thème ; ou #ffcc00 #9781ff…")}
      ${d.texte === "" ? "" : sous("Bouton") + couleur("Fond", "a.bf") + couleur("Texte", "a.bc") + num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" })}
      <p class="petit">Rien ne part chez les visiteurs qui ont demandé « moins de mouvement ». Durée 0 : une seule gerbe.</p>${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("confettis")),
  penche: d => groupe("w-cp-penche", "Carte qui penche", `${image("Image", "a.src", d.src)}${champ("Description", "a.alt", "pour les personnes malvoyantes et Google")}${zone("Légende sur l'image", "a.legende", { rangs: 2, ph: "facultative" })}
      ${num("Inclinaison", "a.max", { min: 1, max: 45, u: "°" })}${num("Grossit de", "a.echelle", { min: 1, max: 1.5, pas: 0.01, u: "×" })}${num("Perspective", "a.persp", { min: 200, max: 3000, u: "px" })}${num("Retour", "a.vitesse", { min: 100, max: 3000, u: "ms" })}
      ${choix("Penche", "a.axe", [["", "Dans tous les sens"], ["x", "Seulement de haut en bas"], ["y", "Seulement de gauche à droite"]])}${coche("a.inverse", "À l'envers (fuit la souris)")}
      ${coche("a.reflet", "Reflet de lumière", true, true)}${d.reflet !== false ? num("Force du reflet", "a.refletMax", { min: 0.05, max: 1, pas: 0.05 }) : ""}${coche("a.gyro", "Sur téléphone, penche quand on le bouge", true)}${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("penche")),
  livre: d => { const items = d.items || (d.items = []); return groupe("w-cp-pages", `Pages (${items.length})`, liste("items", items, { nom: (x, i) => (i ? "Page " + (i + 1) : "Couverture") + " · " + nomImage(x.src, i), vignette: x => x.src,
      corps: (b, x) => image("Image", b + ".src", x.src) + champ("Description", b + ".alt", "pour les personnes malvoyantes"), plus: "Ajouter des pages…" }) + `<p class="petit">Une image par page, dans l'ordre (un dossier de présentation, un programme, un carnet de dessins). Pour un PDF : l'exporter en images.</p>`, true)
    + groupe("w-cp-livre", "Livre", `${num("Format d'une page", "a.ratio", { min: 0.3, max: 3, pas: 0.01, u: "largeur ÷ hauteur" })}<p class="petit">A4 debout : 0,71 ; carré : 1 ; paysage 4:3 : 1,33.</p>
      ${coche("a.couverture", "La première et la dernière page sont des couvertures (seules)", true)}${coche("a.une", "Une seule page à la fois (sinon deux, une sur téléphone)")}
      ${num("Ombre", "a.ombre", { min: 0, max: 1, pas: 0.05 })}${num("Durée d'une page", "a.vitesse", { min: 200, max: 3000, u: "ms" })}${coche("a.coins", "Le coin se soulève au survol", true)}
      ${coche("a.fleches", "Flèches de chaque côté", true, true)}${d.fleches !== false ? couleur("Couleur des flèches", "a.fc") : ""}
      <p class="petit">Le visiteur tourne les pages en les tirant, d'un clic sur un coin ou aux flèches.</p>${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("livre")); },
  objet3d: d => groupe("w-cp-objet3d", "Objet en 3D", `${cpFichier("Fichier", "a.src", d.src, "cpFichier", "glb")}<p class="petit">Un objet au format glTF binaire (.glb), comme en exportent Blender, les applis de scan 3D des téléphones ou Sketchfab (beaucoup d'objets y sont libres de droit).</p>
      ${image("Image d'attente", "a.poster", d.poster)}${champ("Description", "a.alt", "pour les personnes malvoyantes")}
      ${coche("a.tourne", "Tourne tout seul", true, true)}${d.tourne !== false ? num("Vitesse", "a.vitesse", { min: 1, max: 180, u: "°/s" }) : ""}${coche("a.camera", "Le visiteur le tourne à la souris ou au doigt", true, true)}${d.camera !== false ? coche("a.zoom", "et le grossit (molette, pincement)") : ""}
      ${num("Lumière", "a.expo", { min: 0.1, max: 3, pas: 0.1 })}${num("Ombre au sol", "a.ombre", { min: 0, max: 2, pas: 0.1 })}${champ("Point de vue", "a.orbite", "45deg 70deg 2.5m")}
      <p class="petit">Point de vue : l'angle autour de l'objet, l'angle depuis le haut, la distance. Le fond du cadre se règle dans la rubrique « Fond ».</p>${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("objet3d")),
  brouille: () => groupe("w-cp-brouille", "Texte qui se brouille", `${zone("Texte", "a.texte", { rangs: 3 })}${cpQuandCase("clic")}${champ("Signes du brouillage", "a.signes", "█▓▒░/<>*+")}
      ${num("Vitesse du brouillage", "a.vitesse", { min: 20, max: 500, u: "ms" })}${num("Durée avant de se lire", "a.duree", { min: 0.2, max: 10, pas: 0.1, u: "s" })}${num("Recommence toutes les", "a.repete", { min: 0, max: 60, u: "s" })}
      <p class="petit">0 : une seule fois. Police et couleur : rubrique « Texte ».</p>${cpVoir}`, true) + groupe("w-cp-merci", "Licence", cpMerci("brouille")),
  qrcode: () => groupe("w-cp-qrcode", "QR code", `${champ("Lien", "a.lien", "https://… ou une adresse de page", "mep-pages", true)}${couleur("Couleur", "a.couleur")}${couleur("Fond", "a.fond")}
      ${segs("Points", "a.points", [["", "Carrés"], ["ronds", "Ronds"]])}${num("Marge", "a.marge", { min: 0, max: 10, u: "points" })}${choix("Résistance aux taches", "a.niveau", [["L", "Faible (dessin plus simple)"], ["", "Moyenne"], ["Q", "Forte"], ["H", "Très forte"]])}
      ${coche("a.clic", "Un clic ouvre aussi le lien")}${champ("Description", "a.alt", "pour les personnes malvoyantes")}
      <p class="petit">Le dessin se fait dans l'appli : le site ne reçoit qu'une image. Un QR code se lit mieux foncé sur fond clair, et avec sa marge.</p>`, true) + groupe("w-cp-merci", "Licence", cpMerci("qrcode")),
};
Object.keys(REGLAGES_CP).forEach(id => { REGLAGES["cp-" + id] = { volet: REGLAGES_CP[id] }; });
REGLAGES["cp-livre"].neuf = () => ({ src: "" });
REGLAGES["cp-livre"].ajoute = a => { choisirPhoto((srcs, ms) => { srcs.forEach((src, i) => a.data.items.push(avecAlt({ src }, ms[i]))); finListe(); }, true); return true; };
Object.assign(FAITS_ELEMENTS, {
  cpSon: ev => { const k = ev.currentTarget.dataset.pour; choisirFichier((src, m) => { ecrire(k, src); if (m && m.titre && !lire("a.titre")) ecrire("a.titre", m.titre); finListe(); }, "son"); },
  cpFichier: ev => {
    const k = ev.currentTarget.dataset.pour, ext = ev.currentTarget.dataset.ext;
    choisirFichier(src => { if (ext && !new RegExp(`\\.${ext}(\\?|#|$)`, "i").test(src)) { dit(`Choisir un fichier .${ext}`); return; } ecrire(k, src); finListe(); });
  },
});

/* ---------- le catalogue « Ajouter » ---------- */
const cpPose = (id, data, w, h, plus) => ajoute("cp-" + id, accentsTheme(data), w, h, Object.assign({ nom: COMPOSANTS[id].nom }, plus || {}));
const cpPhoto = (id, k, data, w, h) => () => choisirPhoto((src, m) => cpPose(id, Object.assign({ [k]: src, alt: m && m.alt || "" }, data), w, h));
const cpTxt = (fs, plus) => Object.assign({ g: { fs, lh: 1.25 }, c: { font: policeDe("h1,h2"), color: "#ffffff" } }, plus || {});
Object.assign(NOUVEAUX, {
  "cp:glitch": cpPhoto("glitch", "src", { quand: "auto", duree: 2.5, de: 50, a: 70, secoue: 20, tranches: 6, haut: 15 }, 420, 300),
  "cp:glitchTexte": () => cpPose("glitch", { sorte: "texte", texte: "GLITCH", quand: "auto", duree: 2.5, de: 50, a: 70, secoue: 20, tranches: 6, haut: 15 }, 520, 110, Object.assign({ nom: "Texte qui glitche" }, cpTxt(72, { c: { font: policeDe("h1,h2"), color: "#ffffff", gras: "800", align: "center" } }))),
  "cp:avantapres": () => choisirPhoto((srcs, ms) => { if (srcs.length < 2) { dit("Choisir deux images : avant, puis après"); return; } cpPose("avantapres", { a: srcs[0], b: srcs[1], altA: ms[0] && ms[0].alt || "", altB: ms[1] && ms[1].alt || "", pos: 50, la: "Avant", lb: "Après", trait: "#ffffff", ep: 2 }, 640, 420); }, true),
  "cp:panorama": cpPhoto("panorama", "src", { tourne: 2, champ: 100 }, 720, 400),
  "cp:onde": () => choisirFichier((src, m) => cpPose("onde", { src, titre: m && m.titre || "", couleur: "#9781ff", lu: "#ffffff", barre: 3, ecart: 2, arrondi: 2, haut: 80, bf: "#9781ff", bc: "#0b0a10" }, 520, 140), "son"),
  "cp:lottie": () => choisirFichier(src => { if (!/\.json(\?|#|$)/i.test(src)) { dit("Choisir un fichier .json (une animation Lottie)"); return; } cpPose("lottie", { src, quand: "ecran", boucle: true, vitesse: 1 }, 320, 320); }),
  "cp:annote": () => cpPose("annote", { texte: "Un spectacle *pour toute la famille*, à voir *sous le chapiteau*.", forme: "underline", couleur: "#9781ff", ep: 2.5, passes: 2, duree: 0.8, marge: 5, quand: "ecran" }, 560, 90, Object.assign({ nom: "Mots soulignés" }, cpTxt(30))),
  "cp:entoure": () => cpPose("annote", { texte: "Le *grand retour* de la compagnie", forme: "circle", couleur: "#ed11ff", ep: 2.5, passes: 2, duree: 1, marge: 8, quand: "ecran" }, 560, 90, Object.assign({ nom: "Mots entourés" }, cpTxt(34))),
  "cp:surligne": () => cpPose("annote", { texte: "Réservez *dès maintenant* vos places.", forme: "highlight", couleur: "#9781ff80", ep: 2, passes: 1, duree: 0.8, marge: 2, quand: "ecran" }, 520, 70, Object.assign({ nom: "Mots surlignés" }, cpTxt(28))),
  "cp:machine": () => cpPose("machine", { avant: "Origami, c'est", phrases: "du cirque\ndu théâtre\nde la poésie", frappe: 60, efface: 30, pause: 1.6, boucle: true, curseur: "|", quand: "ecran" }, 620, 70, Object.assign({ nom: "Machine à écrire" }, cpTxt(36))),
  "cp:compteur": () => cpPose("compteur", { de: 0, a: 350, dec: 0, apres: "", legende: "représentations", duree: 2.5, quand: "ecran" }, 260, 130, Object.assign({ nom: "Chiffre qui compte" }, cpTxt(64, { c: { font: policeDe("h1,h2"), color: "#9781ff", gras: "700", align: "center" } }))),
  "cp:confettis": () => cpPose("confettis", { texte: "Faire la fête", quand: "clic", nombre: 140, large: 80, vitesse: 45, taille: 1, gravite: 1, formes: "mix", depuis: "objet", bf: "#9781ff", bc: "#0b0a10", br: 6 }, 220, 54, { g: { fs: 18 } }),
  "cp:pluie": () => cpPose("confettis", { texte: "", quand: "ecran", nombre: 80, large: 100, vitesse: 30, taille: 1, gravite: 0.8, formes: "mix", depuis: "haut", duree: 3 }, 300, 60, { nom: "Pluie de confettis" }),
  "cp:penche": cpPhoto("penche", "src", { max: 12, echelle: 1.04, persp: 900, vitesse: 400, reflet: true, refletMax: 0.35 }, 360, 460),
  "cp:livre": () => choisirPhoto((srcs, ms) => cpPose("livre", { items: srcs.map((src, i) => avecAlt({ src }, ms[i])), couverture: true, ombre: 0.5, vitesse: 900, ratio: 0.71 }, 760, 540), true),
  "cp:objet3d": () => choisirFichier(src => { if (!/\.glb(\?|#|$)/i.test(src)) { dit("Choisir un fichier .glb (un objet en 3D)"); return; } cpPose("objet3d", { src, tourne: true, vitesse: 30, camera: true, expo: 1, ombre: 0.6 }, 480, 420); }),
  "cp:brouille": () => cpPose("brouille", { texte: "Un texte qui se brouille", quand: "ecran", vitesse: 60, duree: 1.5 }, 560, 70, Object.assign({ nom: "Texte brouillé" }, cpTxt(34, { c: { font: "'Courier New', monospace", color: "#ffffff" } }))),
  "cp:qrcode": () => cpPose("qrcode", { lien: adresseDuSite(), couleur: "#000000", fond: "#ffffff", marge: 2 }, 200, 200, { nom: "QR code" }),
});
function adresseDuSite() {            // le lien que prend d'office un QR code : la page ouverte, sur le vrai site
  const s = (site && site.fabrique && (site.fabrique.adresse || site.fabrique.provisoire)) || "";
  return s ? s.replace(/\/?$/, "/") + (page && page !== "index.html" ? page : "") : "https://";
}
Object.assign(MINIS_ELEMENTS, {
  "cp:glitch": pg("▞▚"), "cp:glitchTexte": pg("G̶L̷"), "cp:avantapres": pg("◧"), "cp:panorama": pg("◎ 360"), "cp:onde": pg("▶ ∿∿"), "cp:lottie": pg("✺"), "cp:annote": pg("<u>abc</u>"), "cp:entoure": pg("(abc)"), "cp:surligne": pg("▬abc"),
  "cp:machine": pg("abc|"), "cp:compteur": pg("1→99"), "cp:confettis": pg("✷✶✦"), "cp:pluie": pg("⁘⁙⁘"), "cp:penche": pg("◇"), "cp:livre": pg("❐❐"), "cp:objet3d": pg("⬡ 3D"), "cp:brouille": pg("▒b▓c"), "cp:qrcode": pg("▚▞"),
});
CATALOGUE_ELEMENTS.splice(CATALOGUE_ELEMENTS.findIndex(f => f[0] === "Symboles"), 0, ["Composants libres", [
  ["cp:glitch", "Image qui glitche"], ["cp:glitchTexte", "Texte qui glitche"], ["cp:avantapres", "Avant / après"], ["cp:panorama", "Photo 360°"], ["cp:onde", "Son en forme d'onde"], ["cp:lottie", "Animation Lottie"],
  ["cp:annote", "Mots soulignés"], ["cp:entoure", "Mots entourés"], ["cp:surligne", "Mots surlignés"], ["cp:machine", "Machine à écrire"], ["cp:compteur", "Chiffre qui compte"], ["cp:brouille", "Texte brouillé"],
  ["cp:confettis", "Bouton confettis"], ["cp:pluie", "Pluie de confettis"], ["cp:penche", "Carte qui penche"], ["cp:livre", "Livre à feuilleter"], ["cp:objet3d", "Objet en 3D"], ["cp:qrcode", "QR code"]]]);
Object.keys(CP_HTML).forEach(id => { TYPES["cp-" + id] = COMPOSANTS[id].nom; });
