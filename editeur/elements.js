/* Origami Atelier : les éléments tout faits qu'on ajoute à une page (galerie, vidéo, menu, formulaire, accordéon…).
   Chaque sorte dit comment elle s'écrit dans la page (html) et de quelles règles CSS elle a besoin (css) ;
   ses réglages du volet de droite sont dans elements-reglages.js, et ce qui la fait vivre sur le site dans vivant.js.
   Le HTML et le CSS écrits ici sont enregistrés dans mise-en-page.json (« out ») : ils doivent rester compris par vivant.js. */
"use strict";

/* ---------- outils ---------- */
const attr = (n, v) => v == null || v === "" || v === false ? "" : v === true ? ` ${n}` : ` ${n}="${esc(v)}"`;
const sur = v => String(v == null ? "" : v).replace(/[;{}<>"\\\n\r]/g, "").trim();          // une valeur sans danger dans un style
const st = o => { const r = Object.keys(o).filter(k => o[k] != null && o[k] !== "" && o[k] !== false).map(k => `${k}:${sur(o[k])}`).join(";"); return r ? ` style="${esc(r)}"` : ""; };
const px = v => v == null || v === "" || isNaN(v) ? null : v + "px";
const adresse = u => { u = String(u == null ? "" : u).trim(); return /^(javascript|data|vbscript):/i.test(u.replace(/[\s\u0000-\u001f]/g, "")) ? "#" : u; };
const adresseImage = u => /^data:image\//i.test(String(u == null ? "" : u)) ? String(u) : adresse(u);      // une image peut aussi être un dessin écrit sur place (images-exemple.js)
const ailleurs = x => x && x.cible ? ' target="_blank" rel="noopener"' : "";
const brut = h => { const t = document.createElement("template"); t.innerHTML = String(h == null ? "" : h).replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|li|h[1-6])>/gi, "\n"); return t.content.textContent.replace(/\n+$/, ""); };
const riche = t => esc(t == null ? "" : t).replace(/\r?\n/g, "<br>");
const slug = n => String(n == null ? "" : n).normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
const absent = msg => `<div class="mepw mepw-vide">${esc(msg)}</div>`;      // ne se voit que dans l'éditeur
const bornes = (v, a, b, d) => Math.max(a, Math.min(b, v == null || isNaN(v) ? d : v));
const aPartTab = (v, a, b) => v == null || v === "" || isNaN(v) ? null : bornes(+v, a, b);      // un réglage de tablette : laissé vide, celui de l'ordinateur y vaut (null)
const ALIGNE = { g: "flex-start", c: "center", d: "flex-end", e: "space-between" };
/* Les zones : là où un module (un onglet, un volet d'accordéon, un bloc…) accueille n'importe quel objet de la page. L'entrée la nomme (x.z), la page
   lui garde une case, et la zone elle-même est un ajout de type « boite » tenu par le module (zones.js). Sans zone, le module s'écrit comme avant. */
const caseZone = x => x && x.z ? `<div class="mepw-z" data-z="${esc(x.z)}"></div>` : "";
const garnit = (x, ou, balise) => {   // le contenu d'un panneau : son texte, et sa zone s'il en a une (x.zh : au-dessus du texte). balise : ce qui ouvre le panneau, sans son « > »
  const e = ` data-e="${ou}.texte"`, t = x.texte || "";
  if (!x.z) return `${balise}${e}>${t}</div>`;
  const texte = `<div class="mepw-x"${e}>${t}</div>`; return `${balise}>${x.zh ? caseZone(x) + texte : texte + caseZone(x)}</div>`;
};

function propre(html) {               // un texte écrit dans la page, sans ce qui pourrait y exécuter du code
  if (!/<(script|iframe|object|embed|link|meta|style|base|form)\b|\son\w+\s*=|javascript:/i.test(html)) return html;
  const t = document.createElement("template"); t.innerHTML = html;
  t.content.querySelectorAll("script,iframe,object,embed,link,meta,style,base,form").forEach(e => e.remove());
  t.content.querySelectorAll("*").forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || (/^(href|src|xlink:href|action|formaction)$/i.test(a.name) && adresse(a.value) === "#" && a.value.trim() !== "#")) e.removeAttribute(a.name); }));
  return t.innerHTML;
}
function tailles(src) {               // les largeurs d'une photo du site (500, 900, 1800), si elles existent
  const m = /^(.*\/)?([^/]+)-(?:500|900|1800)(\.(?:webp|jpe?g|png))$/.exec(src || "");
  if (!m || typeof site === "undefined" || !site || !site.photos) return null;
  const t = [500, 900, 1800].filter(w => site.photos.includes(`${m[2]}-${w}${m[3]}`));
  return t.length > 1 ? { base: (m[1] || "") + m[2], ext: m[3], t } : null;
}
function img(src, alt, largeurs, plus) {      // largeurs : [largeur affichée sur ordinateur, sur téléphone, sur tablette], pour que le navigateur prenne le bon fichier
  const s = tailles(src), a = ` alt="${esc(alt || "")}" loading="lazy"${plus || ""}`;
  if (!s) return `<img src="${esc(adresseImage(src))}"${a}>`;
  const l = (largeurs || [600, 300]).map(x => Math.max(1, Math.round(x))), f = w => `${esc(s.base)}-${w}${s.ext}`;
  return `<img src="${f(s.t.includes(900) ? 900 : s.t[0])}" srcset="${s.t.map(w => `${f(w)} ${w}w`).join(", ")}" sizes="(max-width:760px) ${l[1]}px, ${l[2] && l[2] !== l[0] ? `(max-width:${TAB.a}px) ${l[2]}px, ` : ""}${l[0]}px" data-grand="${f(s.t[s.t.length - 1])}"${a}>`;
}
/* Le cadrage d'une image dans son cadre (recadrer.js) : x, y : son point de cadrage en %, z : son zoom (1 : elle remplit son cadre),
   f : "contain" quand elle s'y voit entière (z compte alors depuis cette taille), r : largeur ÷ hauteur du cadre, là où il se choisit.
   Le zoom passe par « scale », pas par « transform » : l'effet de survol d'une galerie garde sa place. */
const sinon = (v, d) => v == null || v === "" || isNaN(v) ? d : +v;
const styleCad = v => v ? { "object-fit": v.f === "contain" ? "contain" : "cover", "object-position": `${sinon(v.x, 50)}% ${sinon(v.y, 50)}%`, "transform-origin": sinon(v.z, 1) !== 1 ? `${sinon(v.x, 50)}% ${sinon(v.y, 50)}%` : null, scale: sinon(v.z, 1) !== 1 ? sinon(v.z, 1) : null } : {};
const texteCag = v => v && sinon(v.r, 0) > 0 ? [sinon(v.x, 50), sinon(v.y, 50), sinon(v.z, 1), v.r].join(" ") : "";      // le cadrage de l'image ouverte en grand, lu par vivant.js
const grossie = (larg, v) => larg.map(l => l * Math.max(1, v ? sinon(v.z, 1) : 1));      // une image grossie demande un fichier plus grand
function filmAdresse(d, lance) {      // l'adresse du lecteur de YouTube ou de Vimeo ; lance : la vidéo démarre tout de suite (après un clic)
  const u = String(d.url || "").trim(), q = [];
  if (d.source === "youtube") {
    const m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/.exec(u) || /^([\w-]{11})$/.exec(u);
    if (!m) return "";
    if (d.auto || lance) q.push("autoplay=1");
    if (d.auto || d.muet) q.push("mute=1");
    if (d.boucle) q.push("loop=1", "playlist=" + m[1]);
    if (d.commandes === false) q.push("controls=0");
    if (d.debut) q.push("start=" + Math.round(d.debut));
    if (d.cc) q.push("cc_load_policy=1", "cc_lang_pref=" + (/^[a-z]{2}$/.test(d.ccl || "") ? d.ccl : "fr"));
    q.push("rel=0", "playsinline=1", "hl=fr");
    return `https://www.youtube-nocookie.com/embed/${m[1]}?${q.join("&")}`;
  }
  const m = /vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d+)(?:(?:\/|\?h=)([0-9a-f]{6,}))?/.exec(u) || /^(\d{6,})$/.exec(u);
  if (!m) return "";
  if (m[2]) q.push("h=" + m[2]);
  if (d.auto || lance) q.push("autoplay=1");
  if (d.auto || d.muet) q.push("muted=1");
  if (d.boucle) q.push("loop=1");
  if (d.commandes === false) q.push("controls=0");
  q.push("dnt=1", "title=0", "byline=0", "portrait=0");
  return `https://player.vimeo.com/video/${m[1]}?${q.join("&")}` + (d.debut ? `#t=${Math.round(d.debut)}s` : "");
}
const FLECHES = { chevron: ["‹", "›"], fleche: ["←", "→"], triangle: ["◀", "▶"], gras: ["❮", "❯"] };
const CHAMPS = { texte: "Texte court", email: "Adresse e-mail", tel: "Téléphone", zone: "Texte long", nombre: "Nombre", date: "Date", heure: "Heure", url: "Adresse web", choix: "Liste déroulante", radio: "Un seul choix (boutons ronds)", cases: "Plusieurs choix (cases)", coche: "Case à cocher", titre: "Titre ou phrase (pas un champ)" };
const RESEAUX = { instagram: ["Instagram", "IG"], facebook: ["Facebook", "FB"], youtube: ["YouTube", "YT"], vimeo: ["Vimeo", "VI"], tiktok: ["TikTok", "TT"], linkedin: ["LinkedIn", "in"], x: ["X", "X"], whatsapp: ["WhatsApp", "WA"], telegram: ["Telegram", "TG"],
  bandcamp: ["Bandcamp", "BC"], soundcloud: ["SoundCloud", "SC"], spotify: ["Spotify", "SP"], mail: ["E-mail", "✉\uFE0E"], tel: ["Téléphone", "☎\uFE0E"], site: ["Site web", "↗"] };
const PARTAGES = { facebook: ["Facebook", "FB"], x: ["X", "X"], whatsapp: ["WhatsApp", "WA"], telegram: ["Telegram", "TG"], linkedin: ["LinkedIn", "in"], mail: ["E-mail", "✉\uFE0E"], copier: ["Copier le lien", "⧉"], natif: ["Partager…", "↗"] };
const pastilles = d => ({ "--mw-t": px(d.taille), "--mw-gap": px(d.gap), "--mw-al": ALIGNE[d.al], "--mw-f": d.fond, "--mw-c": d.couleur, "--mw-fs": d.fonds, "--mw-cs": d.couleurs, "--mw-be": px(d.be), "--mw-bc": d.bc, "--mw-r": d.forme === "carre" ? "0px" : d.forme === "arrondi" ? "22%" : d.forme === "libre" ? px(d.rayon) : null, "--mw-k": d.k, "--mw-g": d.gras });

/* ---------- les sortes d'éléments ---------- */
const ELEMENTS = {
  galerie: {
    nom: "Galerie", ic: "▦", texte: true, css: ["galerie", "vis"],
    auto: d => !GaleriePlus.cadre(d),      // GaleriePlus : ce qu'elle a de plus (mod-galerie.js)
    regle(a, it) {                    // grille et mosaïque prennent la hauteur de leurs images ; diaporama et bande ont un cadre
      if (this.auto(a.data)) { chaqueGeo(it, g => { delete g.h; }); return; }
      chaqueGeo(it, g => { if (g.h == null) g.h = Math.round((g.w || 300) * (a.data.mode === "bande" ? 0.36 : a.data.mode === "sansfin" ? 0.24 : a.data.mode === "eventail" ? 0.5 : 0.62)); });
    },
    html(d, a, it) {
      const items = (d.items || []).filter(x => x && x.src);
      if (!items.length) return absent("Galerie vide : ajouter des images dans le volet de droite");
      const X = GaleriePlus, mode = X.mode(d), defile = mode === "diapo" || mode === "bande", fx = X.fx(d), fondu = mode === "diapo" && (d.effet === "fondu" || !!fx);
      const vis = mode === "bande" ? bornes(d.vis, 1, 12, 3) : 1, vism = mode === "bande" ? bornes(d.vism, 1, 6, 1) : 1, cols = bornes(d.cols, 1, 12, 3), colsm = bornes(d.colsm, 1, 6, 2), vist = mode === "bande" ? aPartTab(d.vist, 1, 12) : null, colst = aPartTab(d.colst, 1, 12);
      const wd = (it && it.d && it.d.w) || 640, wm = (it && it.m && it.m.w) || 300, wt = (it && it.t && it.t.w) || wd, larg = defile ? [wd / vis, wm / vism, wt / (vist || vis)] : [wd / cols, wm / colsm, wt / (colst || cols)], leg = d.legendes || "";
      const cases = items.map((x, k) => {
        const taille = (mode === "mosaique" || mode === "sansfin") && x.cad && sinon(x.cad.r, 0) > 0 ? x.cad.r : 0;      // mosaïque : chaque image peut avoir son format
        const dans = img(x.src, x.alt || x.legende, grossie(larg, x.cad), attr("data-leg", x.legende) + attr("data-autre", x.full ? adresse(x.full) : "") + attr("data-cag", texteCag(x.cag)) + st(Object.assign(styleCad(x.cad), taille ? { height: "100%" } : {}))) + (x.legende && (leg === "dessus" || leg === "survol") ? `<span class="mepw-leg">${esc(x.legende)}</span>` : "");
        const cadre = d.clic === "lien" && x.href ? `<a class="mepw-cadre" href="${esc(adresse(x.href))}"${ailleurs(x)}${st({ "aspect-ratio": taille || null })}>${dans}</a>` : `<span class="mepw-cadre"${st({ "aspect-ratio": taille || null })}>${dans}</span>`;
        return `<figure class="mepw-im${X.image(d, x, k)}"${X.fig(d, x, k)}>${cadre}${x.legende && leg === "dessous" ? `<figcaption class="mepw-leg">${esc(x.legende)}</figcaption>` : ""}</figure>`;
      }).join("");
      const f = FLECHES[d.fl] || FLECHES.chevron, plusieurs = items.length > 1;
      const vig = mode === "diapo" && plusieurs && /^[bhgd]$/.test(d.vig) ? d.vig : "", vigt = bornes(d.vigt, 20, 240, 64), vigk = (([a, b]) => a / b)((/^\d+\/\d+$/.test(d.vigr) ? d.vigr : "1/1").split("/"));      // les vignettes d'un diaporama : sous l'image, au-dessus, à gauche ou à droite
      const vigs = vig ? `<div class="mepw-vigs">${items.map((x, i) => `<button type="button" data-mepw-nav aria-label="Image ${i + 1}">${img(x.src, "", grossie([vigt * vigk, vigt * vigk], x.cav || x.cad), st(styleCad(x.cav || (x.cad ? { x: x.cad.x, y: x.cad.y, z: x.cad.f === "contain" ? 1 : x.cad.z } : null))))}</button>`).join("")}</div>` : "";
      return `<div class="mepw mepw-gal mepw-gal-${mode}${defile ? " mepw-gal-defile" : ""}${fondu ? " mepw-gal-fondu" : ""}" data-mode="${mode}"${attr("data-clic", d.clic === "agrandir" ? "agrandir" : "")}${attr("data-leg", leg)}${attr("data-survol", d.survol)}${attr("data-vig", vig)}${X.attrs(d, items.length)}`
        + (defile ? `${attr("data-effet", fondu ? "fondu" : "")}${attr("data-auto", d.auto !== false && plusieurs ? bornes(d.duree, 1, 60, 4) : "")}${d.boucle === false ? ' data-boucle="0"' : ""}${d.pause === false ? ' data-pause="0"' : ""} tabindex="0"` : "")
        + st({ "--mw-c": cols, "--mw-ctb": colst, "--mw-cm": colsm, "--mw-v": vis, "--mw-vtb": vist, "--mw-vm": vism, "--mw-gap": px(d.gap), "--mw-ratio": mode === "grille" ? d.ratio : null, "--mw-rayon": px(d.rayon), "--mw-fit": d.fit, "--mw-lt": px(d.lt), "--mw-lc": d.lc, "--mw-lf": d.lf, "--mw-la": d.la, "--mw-ft": px(d.ft), "--mw-ff": d.ff, "--mw-fc": d.fc, "--mw-pc": d.pc, "--mw-vf": d.vf, "--mw-fd": d.fd ? d.fd + "s" : null,
          "--mw-vt": vig ? px(vigt) : null, "--mw-vk": vig && vigk !== 1 ? vigk : null, "--mw-vg": vig ? px(d.vigg) : null, "--mw-vo": vig ? d.vigo : null, "--mw-vc": vig ? d.vigc : null, "--mw-vr": vig ? px(d.vign) : null, "--mw-dz": fx === "zoom" && d.auto !== false ? bornes(d.duree, 1, 60, 4) + "s" : null, ...X.vars(d) })
        + `>${X.tri(d)}<div class="mepw-piste">${cases}${X.doubles(d, cases, items.length)}</div>${X.plus(d, items.length)}`
        + (defile && plusieurs && d.fleches !== false ? `<button type="button" class="mepw-fl mepw-prec" data-mepw-nav aria-label="Image précédente">${f[0]}</button><button type="button" class="mepw-fl mepw-suiv" data-mepw-nav aria-label="Image suivante">${f[1]}</button>` : "")
        + vigs + (defile && plusieurs && d.points !== false ? `<div class="mepw-points"></div>` : "") + (defile && d.compteur ? `<span class="mepw-cpt"></span>` : "") + `</div>`;
    },
  },
  film: {
    nom: "Vidéo", ic: "▶", css: ["film"],
    html(d) {
      const fit = st({ "--mw-fit": d.fit, "--mw-pt": px(d.pt), "--mw-pf": d.pf, "--mw-pc": d.pc });
      const attente = `<div class="mepw mepw-film"${fit}><button type="button" class="mepw-film-f" aria-label="Vidéo à venir">${d.poster ? `<img src="${esc(adresseImage(d.poster))}" alt="" loading="lazy">` : ""}<i aria-hidden="true">▶</i></button></div>`;      // pas encore de film : son image d'attente, s'il en a une
      if ((d.source || "fichier") === "fichier") {
        if (!d.src) return d.poster ? attente : absent("Vidéo : choisir un fichier dans le volet de droite");
        return `<div class="mepw mepw-film"${fit}><video src="${esc(adresse(d.src))}${d.debut ? "#t=" + Math.round(d.debut) : ""}"${attr("poster", d.poster ? adresse(d.poster) : "")}${d.commandes !== false ? " controls" : ""}${d.auto ? " autoplay muted" : d.muet ? " muted" : ""}${d.boucle ? " loop" : ""} playsinline preload="${d.auto ? "auto" : d.poster ? "none" : "metadata"}"${attr("aria-label", d.titre)}></video></div>`;
      }
      const u = filmAdresse(d);
      if (!u) return d.poster ? attente : absent(`Vidéo ${d.source === "vimeo" ? "Vimeo" : "YouTube"} : coller l'adresse de la vidéo dans le volet de droite`);
      const titre = esc(d.titre || "Vidéo"), droits = ' allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"';
      if (d.auclic && !d.auto) return `<div class="mepw mepw-film"${fit}><button type="button" class="mepw-film-f" data-src="${esc(filmAdresse(d, true))}" aria-label="Lire la vidéo : ${titre}">${d.poster ? `<img src="${esc(adresseImage(d.poster))}" alt="" loading="lazy">` : ""}<i aria-hidden="true">▶</i></button></div>`;
      return `<div class="mepw mepw-film"${fit}><iframe src="${esc(u)}" title="${titre}" loading="lazy"${droits}></iframe></div>`;
    },
  },
  son: {
    nom: "Son", ic: "♪", texte: true, css: ["son"], auto: () => true, regle: (a, it, k) => SonPlus.regle(a, it, k),
    html(d) {
      if (SonPlus.lect(d)) return SonPlus.html(d);      // mod-son.js
      if (!d.src && !d.titre) return absent("Son : choisir un fichier dans le volet de droite");      // avec son titre seul, le lecteur attend son fichier
      return `<div class="mepw mepw-son"${st({ "--mw-tc": d.tc, "--mw-tt": px(d.tt) })}>${d.titre ? `<p class="mepw-son-t">${esc(d.titre)}</p>` : ""}<audio${d.src ? ` src="${esc(adresse(d.src))}"` : ""} controls preload="metadata"${d.boucle ? " loop" : ""}${d.sansTel ? ' controlslist="nodownload"' : ""}></audio></div>`;
    },
  },
  menu: {
    nom: "Menu", ic: "☰", texte: true, css: d => cssMenu(d), auto: d => d.pr !== "bandes",      // ce qu'il a de plus (effets, symboles, images, colonnes, volets) : elements-menu.js
    vars: d => ({ "--mw-gap": px(d.gap), "--mw-gapv": px(d.gapv), "--mw-al": ALIGNE[d.al], "--mw-px": px(d.px), "--mw-py": px(d.py), "--mw-r": px(d.rayon), "--mw-c": d.c, "--mw-cs": d.cs, "--mw-fs": d.fs, "--mw-ca": d.ca, "--mw-fa": d.fa, "--mw-ga": d.ga, "--mw-te": px(d.te), "--mw-tc": d.tc,
      "--mw-sf": d.sf, "--mw-sc": d.sc, "--mw-sr": px(d.sr), "--mw-bt": px(d.bt), "--mw-be": px(d.be), "--mw-bc": d.bc, "--mw-bf": d.bf, "--mw-br": px(d.br), "--mw-vf": d.vf, "--mw-vc": d.vc, "--mw-va": d.va, "--mw-vt": px(d.vt), "--mw-vl": px(d.vl), "--mw-vg": px(d.vg), "--mw-vo": d.vo }),
    html(d) {
      if (menuRiche(d)) return htmlMenu(d, this.vars(d));
      const garde = x => x && (x.l || x.href), lien = x => `<a href="${esc(adresse(x.href || "#"))}"${ailleurs(x)}>${esc(x.l || "")}</a>`;
      const lis = (d.items || []).filter(garde).map(x => { const s = (x.sous || []).filter(garde); return `<li${s.length ? ' class="mepw-parent"' : ""}${attr("data-s", d.sep)}>${s.length ? lien(x).replace("<a ", '<a aria-haspopup="true" ') : lien(x)}${s.length ? `<ul class="mepw-sous">${s.map(y => `<li>${lien(y)}</li>`).join("")}</ul>` : ""}</li>`; }).join("");
      return `<nav class="mepw mepw-menu" aria-label="${esc(d.nom || "Menu")}" data-sens="${d.sens === "v" ? "v" : "h"}"${attr("data-burger", d.burger)}${attr("data-volet", d.volet)}${d.trait ? " data-trait" : ""}${d.def && !d.burger ? " data-def" : ""}${d.sep ? " data-sep" : ""}${d.sa === "d" ? ' data-sa="d"' : ""}`
        + st(this.vars(d))
        + `>${d.burger ? `<button type="button" class="mepw-burger" aria-label="Ouvrir le menu" aria-expanded="false"><b><i></i><i></i><i></i></b>${d.bl ? `<span>${esc(d.bl)}</span>` : ""}</button>` : ""}<ul class="mepw-liens">${lis}</ul></nav>`;
    },
  },
  ancre: {
    nom: "Ancre", ic: "⚓", css: ["ancre"],
    html(d) { const n = slug(d.nom) || "ancre"; return `<div class="mepw mepw-ancre" id="${n}"${st({ "scroll-margin-top": px(d.marge) })}><span>⚓ #${n}</span></div>`; },
  },
  formulaire: {
    nom: "Formulaire", ic: "✉", texte: true, css: ["formulaire"], auto: () => true,
    html(d) {
      const noms = {}, cols = bornes(d.cols, 1, 3, 1), colst = aPartTab(d.colst, 1, 3), colsm = aPartTab(d.colsm, 1, 3);
      const champ = (c, i) => {
        let n = String(c.l || c.ph || "Champ " + (i + 1)).replace(/[\[\]"<>]/g, "").trim() || "Champ " + (i + 1);
        if (noms[n]) n += " " + (i + 1); noms[n] = 1;
        const t = c.type || "texte", oblig = c.req ? " required" : "", etoile = c.req ? ' <b aria-hidden="true">*</b>' : "", l = c.l ? `<span>${esc(c.l)}${etoile}</span>` : "", dit = c.l ? "" : attr("aria-label", c.ph || n), large = Math.max(cols, colst, colsm) > 1 && c.large ? ' data-l="2"' : "";
        const opts = String(c.opts || "").split("\n").map(s => s.trim()).filter(Boolean);
        if (t === "titre") return `<p class="mepw-ch mepw-form-t" data-l="2">${esc(c.l || "")}</p>`;
        if (t === "zone") return `<label class="mepw-ch"${large}>${l}<textarea name="${esc(n)}" rows="${bornes(c.rows, 2, 20, 5)}"${attr("placeholder", c.ph)}${dit}${oblig}></textarea></label>`;
        if (t === "choix") return `<label class="mepw-ch"${large}>${l}<select name="${esc(n)}"${dit}${oblig}><option value="">${esc(c.ph || "Choisir…")}</option>${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select></label>`;
        if (t === "radio" || t === "cases") return `<fieldset class="mepw-ch"${large}><legend>${esc(c.l || "")}${etoile}</legend>${opts.map((o, j) => `<label class="mepw-op"><input type="${t === "radio" ? "radio" : "checkbox"}" name="${esc(n)}" value="${esc(o)}"${t === "radio" && c.req && !j ? " required" : ""}> <span>${esc(o)}</span></label>`).join("")}</fieldset>`;
        if (t === "coche") return `<label class="mepw-ch mepw-coche"${large}><input type="checkbox" name="${esc(n)}" value="oui"${oblig}> <span>${esc(c.l || "")}${etoile}</span></label>`;
        const type = { email: "email", tel: "tel", nombre: "number", date: "date", heure: "time", url: "url" }[t] || "text", complete = { email: "email", tel: "tel" }[t] || (/^(pr[ée]nom|nom)/i.test(n) ? "name" : "");
        return `<label class="mepw-ch"${large}>${l}<input type="${type}" name="${esc(n)}"${attr("placeholder", c.ph)}${attr("autocomplete", complete)}${dit}${oblig}></label>`;
      };
      const service = d.envoi === "service" && /^https:\/\//i.test(String(d.service || "").trim());
      return `<form class="mepw mepw-form" method="post" data-envoi="${service ? "service" : "mail"}"${service ? attr("action", String(d.service).trim()) : attr("data-m", b64(String(d.mail || "").trim()))}${attr("data-objet", d.objet)}${attr("data-merci", d.merci)}${attr("data-erreur", d.erreur)}${d.bal === "e" ? " data-plein" : ""}`
        + st({ "--mw-cols": cols, "--mw-colst": colst, "--mw-colsm": colsm, "--mw-gap": px(d.gap), "--mw-lt": px(d.lt), "--mw-lc": d.lc, "--mw-ob": d.ob, "--mw-cf": d.cf, "--mw-cc": d.cc, "--mw-cb": d.cb, "--mw-ce": px(d.ce), "--mw-cr": px(d.cr), "--mw-cp": px(d.cp), "--mw-cx": d.cx, "--mw-bf": d.bf, "--mw-bc": d.bc, "--mw-br": px(d.br), "--mw-bp": px(d.bp), "--mw-bt": px(d.bt), "--mw-ba": ALIGNE[d.bal] })
        + `><div class="mepw-champs">${(d.champs || []).filter(Boolean).map(champ).join("")}</div><input type="text" name="_miel" class="mepw-miel" tabindex="-1" autocomplete="off" aria-hidden="true">`
        + `<div class="mepw-form-pied"><button type="submit" class="mepw-bt">${esc(d.bouton || "Envoyer")}</button></div><p class="mepw-form-etat" role="status" aria-live="polite"></p></form>`;
    },
  },
  plan: {
    nom: "Carte", ic: "⌖", css: ["plan"],
    html(d) { const h = this.simple(d), m = PlanPlus.plus(d) ? /^<div class="mepw mepw-plan">(<iframe[^]*?<\/iframe>)([^]*)<\/div>$/.exec(h) : null; return m ? PlanPlus.html(d, m[1], m[2]) : h; },      // mod-plan.js
    simple(d) {
      const titre = esc(d.titre || "Carte");
      if (d.source === "google") {
        const m = /https:\/\/www\.google\.com\/maps\/embed\?pb=[^"'\s<>]+/.exec(String(d.code || "").replace(/&amp;/g, "&"));
        if (!m) return absent("Carte Google : coller le code « Intégrer une carte » dans le volet de droite");
        return `<div class="mepw mepw-plan"><iframe src="${esc(m[0])}" title="${titre}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div>`;
      }
      const lat = parseFloat(d.lat), lon = parseFloat(d.lon);
      if (!isFinite(lat) || !isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return absent("Carte : donner l'adresse ou les coordonnées dans le volet de droite");
      const z = bornes(d.zoom, 1, 19, 15), dl = 360 * 640 / (256 * Math.pow(2, z)) / 2, dh = dl * 0.62 * Math.cos(lat * Math.PI / 180), f = v => (+v).toFixed(5);
      const src = `https://www.openstreetmap.org/export/embed.html?bbox=${f(lon - dl)}%2C${f(lat - dh)}%2C${f(lon + dl)}%2C${f(lat + dh)}&layer=${/^(hot|cyclosm|transportmap)$/.test(d.fond) ? d.fond : "mapnik"}${d.repere !== false ? `&marker=${f(lat)}%2C${f(lon)}` : ""}`;
      return `<div class="mepw mepw-plan"><iframe src="${esc(src)}" title="${titre}" loading="lazy"></iframe>${d.lien ? `<a href="${esc(`https://www.openstreetmap.org/?mlat=${f(lat)}&mlon=${f(lon)}#map=${z}/${f(lat)}/${f(lon)}`)}" target="_blank" rel="noopener">${esc(d.lienTexte || "Agrandir la carte")}</a>` : ""}</div>`;
    },
  },
  code: {
    nom: "Code intégré", ic: "⟨⟩", css: ["code"],
    html(d) {
      const titre = esc(d.titre || "Contenu intégré"), defile = d.defile === false ? ' scrolling="no"' : "";
      if (d.sorte === "site") {
        const u = adresse(d.url);
        if (!u || u === "#") return absent("Page intégrée : donner son adresse dans le volet de droite");
        return `<div class="mepw mepw-code"><iframe src="${esc(u)}" title="${titre}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="fullscreen" allowfullscreen${defile}></iframe>${d.lien ? `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(d.lienTexte || "Ouvrir dans un nouvel onglet")}</a>` : ""}</div>`;
      }
      if (!String(d.html || "").trim()) return absent("Code intégré : coller le code dans le volet de droite");
      // Le code collé tourne dans un cadre fermé : il ne peut toucher ni au site, ni à ce que le navigateur garde pour lui.
      const page = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank"><style>html,body{margin:0;padding:0;background:transparent;color:${sur(d.couleur) || "#111"};font:16px/1.5 system-ui,-apple-system,sans-serif}</style></head><body>${d.html}</body></html>`;
      return `<div class="mepw mepw-code"><iframe sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-forms" srcdoc="${esc(page)}" title="${titre}" loading="lazy"${defile}></iframe></div>`;
    },
  },
  accordeon: {
    nom: "Accordéon", ic: "≡", texte: true, css: ["accordeon"], auto: () => true,
    html(d) {
      return `<div class="mepw mepw-acc" data-signe="${AccordeonPlus.signe(d)}"${d.cote === "g" ? ' data-cote="g"' : ""}${AccordeonPlus.attrs(d)}${d.un ? " data-un" : ""}${d.traits ? " data-traits" : ""}${d.pousse ? ` data-pousse="${(d.items || []).filter(Boolean).map((x, i) => x.ouvert ? i : -1).filter(i => i >= 0).join(",")}"` : ""}`
        + st({ "--mw-gap": px(d.gap), "--mw-r": px(d.rayon), "--mw-be": px(d.be), "--mw-bc": d.bc, "--mw-px": px(d.px), "--mw-py": px(d.py), "--mw-tf": d.tf, "--mw-ts": d.ts, "--mw-tc": d.tc, "--mw-tt": px(d.tt), "--mw-tg": d.tg, "--mw-sc": d.sc, "--mw-cf": d.cf, "--mw-cc": d.cc, "--mw-ct": px(d.ct), ...AccordeonPlus.vars(d) })      // AccordeonPlus : ce qu'il a de plus (mod-accordeon.js)
        + `>${(d.items || []).filter(Boolean).map((x, i) => `<details${x.ouvert ? " open" : ""}${AccordeonPlus.adresse(x, i, d)}><summary data-mepw-nav><span>${AccordeonPlus.titre(x, i, d)}</span><i aria-hidden="true"${AccordeonPlus.signes(d)}></i></summary>${garnit(x, "items." + i, '<div class="mepw-acc-c"')}</details>`).join("")}</div>`;
    },
  },
  onglets: {
    nom: "Onglets", ic: "⊓", texte: true, css: ["onglets"], auto: () => true,
    html(d) {
      const items = (d.items || []).filter(Boolean), X = OngletsPlus, k = X.arrivee(d, items);      // X : ce qu'ils ont de plus (mod-onglets.js)
      return `<div class="mepw mepw-ong" data-pos="${X.pos(d)}"${d.egal ? " data-egal" : ""}${X.attrs(d, k)}`
        + st(Object.assign({ "--mw-gap": px(d.gap), "--mw-al": ALIGNE[d.al], "--mw-px": px(d.px), "--mw-py": px(d.py), "--mw-r": px(d.rayon), "--mw-tf": d.tf, "--mw-tc": d.tc, "--mw-tt": px(d.tt), "--mw-tg": d.tg, "--mw-af": d.af, "--mw-ac": d.ac, "--mw-at": d.at, "--mw-ae": px(d.ae), "--mw-le": px(d.le), "--mw-lc": d.lc, "--mw-ll": px(d.ll), "--mw-cf": d.cf, "--mw-cc": d.cc, "--mw-cp": px(d.cp), "--mw-ct": px(d.ct) }, X.vars(d)))
        + `><div class="mepw-ong-t" role="tablist">${items.map((x, i) => `<button type="button" role="tab" data-mepw-nav${i === k ? ' class="on"' : ""}${X.adresse(x, i, d)}${X.bulle(x, d)}${X.rang(d, i)}>${X.titre(x, i, d)}</button>`).join("")}${X.fin(d)}</div>`
        + `<div class="mepw-ong-p">${items.map((x, i) => garnit(x, "items." + i, `<div class="mepw-ong-c${i === k ? " on" : ""}"${X.rang(d, i)} role="tabpanel"`)).join("")}</div></div>`;
    },
  },
  rebours: {
    nom: "Compte à rebours", ic: "⏱", texte: true, css: ["rebours"], auto: () => true,
    html(d) {
      if (ReboursPlus.plus(d)) return ReboursPlus.html(d);      // mod-rebours.js
      const quand = d.date ? new Date(d.date) : null, iso = quand && !isNaN(quand) ? quand.toISOString() : "", L = Object.assign({ j: "jours", h: "heures", m: "minutes", s: "secondes" }, d.libelles);
      const u = ["j", "h", "m", "s"].filter(k => !(d.u && d.u[k] === false));
      return `<div class="mepw mepw-reb" data-date="${iso}" data-fin="${/^(texte|cacher)$/.test(d.fin) ? d.fin : "zero"}"`
        + st({ "--mw-al": ALIGNE[d.al], "--mw-gd": px(d.gap), "--mw-gtb": px(d.gapt), "--mw-gm": px(d.gapm), "--mw-cd": px(d.ct), "--mw-ctb": px(d.ctt), "--mw-cm": px(d.ctm), "--mw-cc": d.cc, "--mw-cg": d.cg, "--mw-cf": d.cf, "--mw-cp": px(d.cp), "--mw-cl": px(d.cl), "--mw-r": px(d.rayon), "--mw-lt": px(d.lt), "--mw-lc": d.lc, "--mw-lm": d.lm })
        + `>${u.map((k, i) => (i && d.sep ? `<i aria-hidden="true">${esc(d.sep)}</i>` : "") + `<div class="mepw-reb-u"><b data-u="${k}">${k === "j" ? "0" : "00"}</b>${d.sansLibelles ? "" : `<span>${esc(L[k])}</span>`}</div>`).join("")}<p class="mepw-reb-fin">${esc(d.finTexte || "")}</p></div>`;
    },
  },
  reseaux: {
    nom: "Réseaux", ic: "◎", texte: true, css: ["reseaux"], auto: () => true,
    html(d) {
      if (PastillesPlus.plus(d)) return PastillesPlus.html(d, "reseaux");      // mod-pastilles.js
      const noms = d.aff === "nom";
      return `<ul class="mepw mepw-res" data-sens="${d.sens === "v" ? "v" : "h"}" data-aff="${noms ? "nom" : "initiales"}"${st(pastilles(d))}>${(d.items || []).filter(x => x && x.href).map(x => {
        const r = RESEAUX[x.r] || [x.nom || "Lien", "↗"], nom = x.nom || r[0];
        return `<li><a href="${esc(adresse(x.href))}"${/^(mailto|tel):/.test(x.href) ? "" : ' target="_blank" rel="noopener"'} aria-label="${esc(nom)}" title="${esc(nom)}">${x.img ? `<img src="${esc(adresse(x.img))}" alt="">` : `<span>${esc(noms ? nom : x.txt || r[1])}</span>`}</a></li>`;
      }).join("")}</ul>`;
    },
  },
  partage: {
    nom: "Partage", ic: "↗", texte: true, css: ["reseaux"], auto: () => true,
    html(d) {
      if (PastillesPlus.plus(d)) return PastillesPlus.html(d, "partage");      // mod-pastilles.js
      const noms = d.aff === "nom", quoi = Object.keys(PARTAGES).filter(k => d.sur && d.sur[k]);
      return `<ul class="mepw mepw-res mepw-part" data-sens="${d.sens === "v" ? "v" : "h"}" data-aff="${noms ? "nom" : "initiales"}"${attr("data-texte", d.texte)}${st(pastilles(d))}>${quoi.map(k => {
        const p = PARTAGES[k], dans = `<span>${esc(noms ? p[0] : p[1])}</span>`, nom = k === "copier" || k === "natif" ? p[0].replace("…", "") : "Partager sur " + p[0];
        return k === "copier" || k === "natif" ? `<li><button type="button" data-p="${k}" aria-label="${esc(nom)}" title="${esc(nom)}">${dans}</button></li>` : `<li><a href="#" data-p="${k}" target="_blank" rel="noopener" aria-label="${esc(nom)}" title="${esc(nom)}">${dans}</a></li>`;
      }).join("")}</ul>`;
    },
  },
  defilant: {
    nom: "Bandeau défilant", ic: "⇠", texte: true, css: ["defilant"], auto: d => !d.vert, regle: (a, it, k) => DefilantPlus.regle(a, it, k),
    html(d) {
      if (DefilantPlus.plus(d)) return DefilantPlus.html(d);      // mod-defilant.js
      const phrases = String(d.texte || "").split("\n").map(s => s.trim()).filter(Boolean);
      if (!phrases.length) return absent("Bandeau défilant : écrire le texte dans le volet de droite");
      const sep = d.sep ? `<i aria-hidden="true">${esc(d.sep)}</i>` : "", unite = cache => `<span${cache ? ' aria-hidden="true"' : ""}>${phrases.map(p => `<em>${esc(p)}</em>${sep}`).join("")}</span>`;
      return `<div class="mepw mepw-def" data-v="${bornes(d.vitesse, 5, 600, 60)}"${d.sens === "d" ? ' data-sens="d"' : ""}${d.pause === false ? "" : " data-pause"}${st({ "--mw-gap": px(d.gap), "--mw-sc": d.sc })}><div class="mepw-def-p">${unite(false)}${unite(true)}${unite(true)}${unite(true)}</div></div>`;
    },
  },
  blocs: {
    nom: "Blocs", ic: "▥", texte: true, css: ["blocs"], auto: () => true,
    html(d, a, it) {
      const items = (d.items || []).filter(Boolean), cols = bornes(d.cols, 1, 6, 3), colst = aPartTab(d.colst, 1, 6), colsm = bornes(d.colsm, 1, 3, 1), k = d.img === "g" ? bornes(d.il, 10, 80, 40) / 100 : 1;
      const wd = (it && it.d && it.d.w) || 900, wm = (it && it.m && it.m.w) || 300, wt = (it && it.t && it.t.w) || wd;
      const X = BlocsPlus;             // ce qu'ils ont de plus (mod-blocs.js)
      return `<div class="mepw mepw-blocs"${d.img === "g" ? ' data-img="g"' : ""}${d.zoom ? " data-zoom" : ""}${d.tout ? " data-tout" : ""}${X.attrs(d)}`
        + st({ "--mw-c": cols, "--mw-ctb": colst, "--mw-cm": colsm, "--mw-gap": px(d.gap), "--mw-f": d.fond, "--mw-co": d.couleur, "--mw-r": px(d.rayon), "--mw-be": px(d.be), "--mw-bc": d.bc, "--mw-al": d.al, "--mw-ratio": d.ratio, "--mw-fit": d.fit, "--mw-il": d.img === "g" ? bornes(d.il, 10, 80, 40) + "%" : null, "--mw-p": px(d.pad),
          "--mw-tt": px(d.tt), "--mw-tc": d.tc, "--mw-xt": px(d.xt), "--mw-bf": d.bf, "--mw-bco": d.bco, "--mw-br": px(d.br), "--mw-bp": px(d.bp), "--mw-bt": px(d.bt), "--mw-ba": { g: "flex-start", c: "center", d: "flex-end", e: "stretch" }[d.bal], ...X.vars(d) })
        + `>${items.map((x, i) => `<article class="mepw-bloc"${X.taille(x)}>${x.img ? `<div class="mepw-bloc-i">${img(x.img, x.alt || x.t, grossie([wd / cols * k, wm / colsm * k, wt / (colst || cols) * k], x.cad), st(styleCad(x.cad)))}</div>` : ""}${X.devant(x, i, d)}<div class="mepw-bloc-c">${X.tete(x, i, d)}${x.t ? `<h3>${esc(x.t)}</h3>` : ""}${x.zh ? caseZone(x) : ""}<div class="mepw-bloc-x" data-e="items.${i}.texte">${x.texte || ""}</div>${x.zh ? "" : caseZone(x)}${x.bl ? `<a class="mepw-bt" href="${esc(adresse(x.href || "#"))}"${ailleurs(x)}>${esc(x.bl)}</a>` : ""}</div></article>`).join("")}</div>${X.suite(d, items)}`;
    },
  },
  tableau: {
    nom: "Tableau", ic: "▦", texte: true, css: ["tableau"], auto: () => true,
    html(d) {
      if (d.cases) return TableauPlus.html(d);      // dès qu'on travaille ses cases une à une (mod-tableau.js)
      const lignes = String(d.lignes || "").split("\n").filter(l => l.trim()).map(l => l.split("|").map(c => c.trim())), n = Math.max(1, ...lignes.map(l => l.length));
      if (!lignes.length) return absent("Tableau vide : écrire les lignes dans le volet de droite");
      const rang = (l, t) => `<tr>${Array.from({ length: n }, (_, i) => `<${t}>${esc(l[i] || "")}</${t}>`).join("")}</tr>`, tete = d.entete !== false && lignes.length > 1;
      return `<div class="mepw mepw-tab"${attr("data-traits", /^(h|aucun)$/.test(d.traits) ? d.traits : "")}${d.col1 ? " data-col1" : ""}${d.raies ? " data-raies" : ""}`
        + st({ "--mw-px": px(d.px), "--mw-py": px(d.py), "--mw-al": d.al, "--mw-be": px(d.be), "--mw-bc": d.bc, "--mw-tf": d.tf, "--mw-tc": d.tc, "--mw-rf": d.rf })
        + `><table>${tete ? `<thead>${rang(lignes[0], "th")}</thead>` : ""}<tbody>${lignes.slice(tete ? 1 : 0).map(l => rang(l, "td")).join("")}</tbody></table></div>`;
    },
  },
};
const hautAuto = a => !!(a && ELEMENTS[a.type] && ELEMENTS[a.type].auto && ELEMENTS[a.type].auto(a.data || {}));   // l'objet prend la hauteur de son contenu

/* ---------- les règles CSS des éléments (ajoutées à « out.css » pour ceux qui servent) ---------- */
const M = "mep-a .mepw", H = "html:not(.mep-edit) mep-a";
const CSS_ELEMENTS = {
  // :where(mep-a) : le socle pèse moins que les règles de chaque sorte (mep-a .mepw-res…). Il revient avec chaque page qui a des éléments,
  // après ceux de l'en-tête ou du pied de page communs : plus lourd, il leur reprenait leur display:flex et leur height:auto.
  /* Entre ses deux marques, chaque entrée enregistrée (le site, la page) l'écrit, et mep.py n'en garde qu'un, en tête (socle_une_fois) :
     ses règles des boutons, des liens et des listes ne passent plus après celles des éléments de l'entrée du site. */
  base: `/*mepw-socle*/:where(mep-a) .mepw{position:relative;display:block;width:100%;height:100%;margin:0;padding:0;box-sizing:border-box}:where(mep-a) .mepw *,:where(mep-a) .mepw *::before,:where(mep-a) .mepw *::after{box-sizing:border-box}`
    + `${M} button{font:inherit;color:inherit;background:none;border:0;border-radius:0;padding:0;margin:0;min-width:0;min-height:0;width:auto;height:auto;line-height:inherit;letter-spacing:inherit;text-transform:none;box-shadow:none;cursor:pointer;-webkit-appearance:none;appearance:none}`
    + `${M} a{color:inherit;text-decoration:none}mep-a ul.mepw,${M} ul,${M} ol{list-style:none;margin:0;padding:0}${M} li{margin:0;padding:0}${M} p{margin:0 0 .6em}${M} p:last-child{margin-bottom:0}${M} img{max-width:none}`
    + `${M} [data-e] a{text-decoration:underline}${M} [data-e] ul{list-style:disc;padding-left:1.3em;margin:.4em 0}${M} [data-e] ol{list-style:decimal;padding-left:1.5em;margin:.4em 0}`
    + `mep-a .mepw-vide{display:none}html.mep-edit mep-a .mepw-vide{display:flex;align-items:center;justify-content:center;min-height:90px;padding:14px;text-align:center;font:500 13px/1.35 system-ui,sans-serif;color:#0b0a10;background:#ffffffd9;border:2px dashed #9781ff;border-radius:6px}/*mepw-socle-fin*/`
    + `@keyframes mepw-fondu{from{opacity:0}}`,
  galerie: `mep-a .mepw-gal{--mw-cols:var(--mw-c,3);--mw-vis:var(--mw-v,1)}@media ${TAB_ICI}{mep-a .mepw-gal{--mw-cols:var(--mw-ctb,var(--mw-c,3));--mw-vis:var(--mw-vtb,var(--mw-v,1))}}@media (max-width:760px){mep-a .mepw-gal{--mw-cols:var(--mw-cm,2);--mw-vis:var(--mw-vm,1)}}`
    + `mep-a .mepw-gal .mepw-piste{display:grid;grid-template-columns:repeat(var(--mw-cols),minmax(0,1fr));gap:var(--mw-gap,8px)}mep-a .mepw-gal .mepw-im{position:relative;display:block;margin:0;padding:0;min-width:0}`
    + `mep-a .mepw-gal .mepw-cadre{position:relative;display:block;overflow:hidden;border-radius:var(--mw-rayon,0px);aspect-ratio:var(--mw-ratio,1/1)}`
    + `mep-a .mepw-gal .mepw-cadre img{display:block;width:100%;height:100%;object-fit:var(--mw-fit,cover);transition:transform .45s ease,filter .45s ease}mep-a .mepw-gal[data-clic="agrandir"] .mepw-cadre{cursor:zoom-in}`
    + `mep-a .mepw-gal figcaption{padding:.5em .1em 0;font-size:var(--mw-lt,.85em);line-height:1.3;color:var(--mw-lc,inherit);text-align:var(--mw-la,left)}`
    + `mep-a .mepw-gal span.mepw-leg{position:absolute;left:0;right:0;bottom:0;padding:.6em .8em;font-size:var(--mw-lt,.85em);line-height:1.3;color:var(--mw-lc,#fff);background:var(--mw-lf,#000000b3);text-align:var(--mw-la,left);transition:opacity .3s}`
    + `mep-a .mepw-gal[data-leg="survol"] span.mepw-leg{opacity:0}${H} .mepw-gal[data-leg="survol"] .mepw-cadre:hover span.mepw-leg{opacity:1}`
    + `${H} .mepw-gal[data-survol="zoom"] .mepw-cadre:hover img{transform:scale(1.07)}${H} .mepw-gal[data-survol="sombre"] .mepw-cadre:hover img{filter:brightness(.6)}${H} .mepw-gal[data-survol="clair"] .mepw-cadre:hover img{filter:brightness(1.25)}`
    + `mep-a .mepw-gal[data-survol="couleur"] .mepw-cadre img{filter:grayscale(1)}${H} .mepw-gal[data-survol="couleur"] .mepw-cadre:hover img{filter:none}`
    + `mep-a .mepw-gal-mosaique .mepw-piste{display:block;column-count:var(--mw-cols);column-gap:var(--mw-gap,8px)}mep-a .mepw-gal-mosaique .mepw-im{break-inside:avoid;margin:0 0 var(--mw-gap,8px)}mep-a .mepw-gal-mosaique .mepw-cadre{aspect-ratio:auto}mep-a .mepw-gal-mosaique .mepw-cadre img{height:auto}`
    + `mep-a .mepw-gal-defile .mepw-piste{display:flex;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}mep-a .mepw-gal-defile .mepw-piste::-webkit-scrollbar{display:none}`
    + `mep-a .mepw-gal-defile .mepw-im{flex:0 0 calc((100% - (var(--mw-vis) - 1)*var(--mw-gap,8px))/var(--mw-vis));height:100%;display:flex;flex-direction:column;scroll-snap-align:start}mep-a .mepw-gal-defile .mepw-cadre{flex:1 1 auto;min-height:0;aspect-ratio:auto}`
    + `mep-a .mepw-gal-fondu .mepw-piste{display:block;position:relative;overflow:hidden}mep-a .mepw-gal-fondu .mepw-im{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;transition:opacity var(--mw-fd,.8s) ease}`
    + `mep-a .mepw-gal-fondu .mepw-im:first-child,mep-a .mepw-gal-fondu .mepw-im.on{opacity:1}mep-a .mepw-gal-fondu.mepw-js .mepw-im:not(.on){opacity:0;pointer-events:none}`
    + `mep-a .mepw-gal .mepw-fl{position:absolute;top:50%;margin-top:calc(var(--mw-ft,40px)/-2);width:var(--mw-ft,40px);height:var(--mw-ft,40px);border-radius:50%;background:var(--mw-ff,#00000080);color:var(--mw-fc,#fff);display:flex;align-items:center;justify-content:center;font:400 calc(var(--mw-ft,40px)*.5)/1 system-ui,sans-serif;z-index:2}`
    + `mep-a .mepw-gal[data-vig]{--mw-e:calc(var(--mw-vt,64px) + var(--mw-vg,8px));--mw-eb:0px;--mw-eh:0px;--mw-eg:0px;--mw-ed:0px;padding:var(--mw-eh) var(--mw-ed) var(--mw-eb) var(--mw-eg)}mep-a .mepw-gal[data-vig="b"]{--mw-eb:var(--mw-e)}mep-a .mepw-gal[data-vig="h"]{--mw-eh:var(--mw-e)}`
    + `mep-a .mepw-gal[data-vig="g"],mep-a .mepw-gal[data-vig="d"]{--mw-e:calc(var(--mw-vt,64px)*var(--mw-vk,1) + var(--mw-vg,8px))}mep-a .mepw-gal[data-vig="g"]{--mw-eg:var(--mw-e)}mep-a .mepw-gal[data-vig="d"]{--mw-ed:var(--mw-e)}`
    + `mep-a .mepw-gal .mepw-vigs{position:absolute;left:0;right:0;bottom:0;height:var(--mw-vt,64px);display:flex;justify-content:safe center;gap:var(--mw-vg,8px);overflow:auto;scrollbar-width:none;overscroll-behavior:contain}mep-a .mepw-gal .mepw-vigs::-webkit-scrollbar{display:none}mep-a .mepw-gal[data-vig="h"] .mepw-vigs{bottom:auto;top:0}`
    + `mep-a .mepw-gal[data-vig="g"] .mepw-vigs,mep-a .mepw-gal[data-vig="d"] .mepw-vigs{top:0;height:auto;right:auto;width:calc(var(--mw-vt,64px)*var(--mw-vk,1));flex-direction:column}mep-a .mepw-gal[data-vig="d"] .mepw-vigs{left:auto;right:0}`
    + `mep-a .mepw-gal .mepw-vigs button{flex:none;position:relative;display:block;overflow:hidden;height:var(--mw-vt,64px);width:calc(var(--mw-vt,64px)*var(--mw-vk,1));margin:0;padding:0;border:0;border-radius:var(--mw-vr,0px);background:none;opacity:var(--mw-vo,.55);cursor:pointer;transition:opacity .2s}`
    + `mep-a .mepw-gal .mepw-vigs button.on,${H} .mepw-gal .mepw-vigs button:hover{opacity:1}mep-a .mepw-gal .mepw-vigs button.on::after{content:"";position:absolute;inset:0;border:2px solid var(--mw-vc,currentColor);border-radius:inherit}mep-a .mepw-gal .mepw-vigs img{display:block;width:100%;height:100%;object-fit:cover}`
    + `mep-a .mepw-gal[data-vig] .mepw-fl{top:calc(var(--mw-eh) + (100% - var(--mw-eh) - var(--mw-eb))/2)}`
    + `mep-a .mepw-gal .mepw-prec{left:calc(10px + var(--mw-eg,0px))}mep-a .mepw-gal .mepw-suiv{right:calc(10px + var(--mw-ed,0px))}mep-a .mepw-gal .mepw-fl:disabled{opacity:.3;cursor:default}`
    + `mep-a .mepw-gal .mepw-points{position:absolute;left:var(--mw-eg,0px);right:var(--mw-ed,0px);bottom:calc(10px + var(--mw-eb,0px));display:flex;justify-content:center;gap:7px;z-index:2;pointer-events:none}`
    + `mep-a .mepw-gal .mepw-points button{width:9px;height:9px;border-radius:50%;background:var(--mw-pc,#fff);opacity:.45;pointer-events:auto}mep-a .mepw-gal .mepw-points button.on{opacity:1}`
    + `mep-a .mepw-gal .mepw-cpt{position:absolute;right:calc(12px + var(--mw-ed,0px));top:calc(10px + var(--mw-eh,0px));z-index:2;font:500 13px/1 system-ui,sans-serif;padding:.4em .7em;border-radius:20px;background:var(--mw-ff,#00000080);color:var(--mw-fc,#fff)}`,
  vis: `mep-o.mepw-vis{position:fixed;left:0;top:0;width:100%;height:100%;z-index:2147483600;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--mw-vf,#000000eb);color:#fff;font:15px/1.4 system-ui,-apple-system,sans-serif;animation:mepw-fondu .25s}`
    + `mep-o.mepw-vis img{display:block;max-width:92vw;max-height:84vh;width:auto;height:auto;object-fit:contain}mep-o.mepw-vis .c{display:contents}mep-o.mepw-vis .c[data-r]{display:block;flex:none;overflow:hidden}mep-o.mepw-vis .c[data-r] img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover}mep-o.mepw-vis p{margin:.9em 1em 0;max-width:80ch;text-align:center}`
    + `mep-o.mepw-vis button{position:absolute;width:56px;height:56px;padding:0;border:0;background:none;color:#fff;font:400 34px/1 system-ui,sans-serif;cursor:pointer;opacity:.85}mep-o.mepw-vis button:hover{opacity:1}`
    + `mep-o.mepw-vis .f{top:8px;right:8px}mep-o.mepw-vis .p{left:6px;top:50%;margin-top:-28px}mep-o.mepw-vis .s{right:6px;top:50%;margin-top:-28px}mep-o.mepw-vis .n{position:absolute;left:18px;top:20px;font-size:13px;opacity:.7}`
    + `mep-a img.mepw-zoom{cursor:zoom-in}`,
  film: `mep-a .mepw-film{background:#000;overflow:hidden}mep-a .mepw-film video,mep-a .mepw-film iframe{display:block;width:100%;height:100%;border:0;object-fit:var(--mw-fit,contain)}`
    + `mep-a .mepw-film .mepw-film-f{position:absolute;left:0;top:0;width:100%;height:100%;display:block}mep-a .mepw-film .mepw-film-f img{display:block;width:100%;height:100%;object-fit:cover}`
    + `mep-a .mepw-film .mepw-film-f i{position:absolute;left:50%;top:50%;width:var(--mw-pt,72px);height:var(--mw-pt,72px);margin:calc(var(--mw-pt,72px)/-2) 0 0 calc(var(--mw-pt,72px)/-2);border-radius:50%;background:var(--mw-pf,#000000a6);box-shadow:0 0 0 2px #ffffff66;color:var(--mw-pc,#fff);display:flex;align-items:center;justify-content:center;font:normal 400 calc(var(--mw-pt,72px)*.4)/1 system-ui,sans-serif;padding-left:.14em;transition:transform .2s}`
    + `${H} .mepw-film .mepw-film-f:hover i{transform:scale(1.08)}`,
  son: `mep-a .mepw-son{display:flex;flex-direction:column;gap:8px}mep-a .mepw-son .mepw-son-t{margin:0;color:var(--mw-tc,inherit);font-size:var(--mw-tt,1em);font-weight:600}mep-a .mepw-son audio{display:block;width:100%}`,
  menu: `mep-a .mepw-menu{display:flex;align-items:center;justify-content:var(--mw-al,flex-start)}`
    + `mep-a .mepw-menu .mepw-liens{display:flex;flex-wrap:wrap;align-items:center;justify-content:var(--mw-al,flex-start);gap:var(--mw-gapv,6px) var(--mw-gap,28px);width:100%}`
    + `mep-a .mepw-menu[data-sens="v"] .mepw-liens{flex-direction:column;flex-wrap:nowrap;align-items:var(--mw-al,flex-start);gap:var(--mw-gap,12px)}mep-a .mepw-menu .mepw-liens>li{position:relative}`
    + `mep-a .mepw-menu a{position:relative;display:inline-block;padding:var(--mw-py,4px) var(--mw-px,0px);border-radius:var(--mw-r,0px);color:var(--mw-c,inherit);white-space:nowrap;transition:color .2s,background .2s}`
    + `${H} .mepw-menu .mepw-liens>li>a:hover{color:var(--mw-cs,var(--mw-c,inherit));background:var(--mw-fs,transparent)}mep-a .mepw-menu .mepw-liens>li>a.mepw-ici{color:var(--mw-ca,var(--mw-c,inherit));background:var(--mw-fa,transparent);font-weight:var(--mw-ga,inherit)}`
    + `mep-a .mepw-menu[data-trait] .mepw-liens>li>a::after{content:"";position:absolute;left:var(--mw-px,0px);right:var(--mw-px,0px);bottom:0;height:var(--mw-te,2px);background:var(--mw-tc,currentColor);transform:scaleX(0);transform-origin:left center;transition:transform .25s}`
    + `${H} .mepw-menu[data-trait] .mepw-liens>li>a:hover::after,mep-a .mepw-menu[data-trait] .mepw-liens>li>a.mepw-ici::after{transform:scaleX(1)}`
    + `mep-a .mepw-menu[data-sep][data-sens="h"] .mepw-liens>li+li::before{content:attr(data-s);position:absolute;left:calc(var(--mw-gap,28px)/-2);top:50%;transform:translate(-50%,-50%);opacity:.55;pointer-events:none}`
    + `mep-a .mepw-menu .mepw-sous{display:none;position:absolute;left:0;top:100%;z-index:20;min-width:180px;padding:8px 0;background:var(--mw-sf,#0b0a10);border-radius:var(--mw-sr,0px);box-shadow:0 10px 26px #00000059}`
    + `mep-a .mepw-menu .mepw-sous a{display:block;padding:8px 16px;color:var(--mw-sc,#fff)}${H} .mepw-menu .mepw-sous a:hover{color:var(--mw-cs,var(--mw-sc,#fff))}`
    + `${H} .mepw-menu li:hover>.mepw-sous,${H} .mepw-menu li:focus-within>.mepw-sous,mep-a .mepw-menu li.mepw-ouvert>.mepw-sous{display:block}mep-a .mepw-menu[data-sa="d"] .mepw-sous{left:auto;right:0}mep-a:has(.mepw-parent:hover),mep-a:has(.mepw-parent:focus-within),mep-a:has(.mepw-ouvert){z-index:2147483000!important}`
    + `mep-a .mepw-menu[data-sens="v"] .mepw-sous{display:block;position:static;min-width:0;padding:6px 0 0 1em;background:none;box-shadow:none}mep-a .mepw-menu[data-sens="v"] .mepw-sous a{padding:3px 0;color:var(--mw-c,inherit);font-size:.9em;opacity:.85}`
    + `mep-a .mepw-menu .mepw-burger{display:none;align-items:center;gap:10px;min-width:var(--mw-bt,44px);height:var(--mw-bt,44px);padding:0 calc(var(--mw-bt,44px)*.2);color:var(--mw-bc,currentColor);background:var(--mw-bf,transparent);border-radius:var(--mw-br,0px)}`
    + `mep-a .mepw-menu .mepw-burger b{display:flex;flex-direction:column;justify-content:center;gap:calc(var(--mw-bt,44px)*.14);width:calc(var(--mw-bt,44px)*.6);font-weight:inherit}mep-a .mepw-menu .mepw-burger i{display:block;height:var(--mw-be,2px);background:currentColor;border-radius:2px}`
    + `mep-a .mepw-menu[data-burger="toujours"] .mepw-burger{display:flex}mep-a .mepw-menu[data-burger="toujours"] .mepw-liens{display:none}`
    + `@media (max-width:760px){mep-a .mepw-menu[data-burger="m"] .mepw-burger{display:flex}mep-a .mepw-menu[data-burger="m"] .mepw-liens{display:none}}`
    + `@media (max-width:${TAB.a}px){mep-a .mepw-menu[data-burger="t"] .mepw-burger{display:flex}mep-a .mepw-menu[data-burger="t"] .mepw-liens{display:none}}`
    + `@media (max-width:760px){mep-a .mepw-menu[data-def][data-sens="h"] .mepw-liens{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;-webkit-overflow-scrolling:touch}mep-a .mepw-menu[data-def][data-sens="h"] .mepw-liens::-webkit-scrollbar{display:none}mep-a .mepw-menu[data-def] .mepw-liens>li{flex:none}}`
    + `mep-o.mepw-volet{position:fixed;left:0;top:0;width:100%;height:100%;z-index:2147483500;display:flex;justify-content:flex-end;background:var(--mw-vo,#00000080);opacity:0;transition:opacity .25s}mep-o.mepw-volet.on{opacity:1}`
    + `mep-o.mepw-volet>div{position:relative;box-sizing:border-box;width:min(86vw,var(--mw-vl,360px));height:100%;overflow:auto;padding:76px 30px 30px;background:var(--mw-vf,#0b0a10);color:var(--mw-vc,#fff);font-size:var(--mw-vt,22px);line-height:1.25;transform:translateX(100%);transition:transform .3s}`
    + `mep-o.mepw-volet.on>div{transform:none}mep-o.mepw-volet[data-cote="gauche"]{justify-content:flex-start}mep-o.mepw-volet[data-cote="gauche"]>div{transform:translateX(-100%)}mep-o.mepw-volet[data-cote="gauche"].on>div{transform:none}`
    + `mep-o.mepw-volet[data-cote="plein"]>div{width:100%;text-align:center;transform:translateY(-20px)}mep-o.mepw-volet[data-cote="plein"].on>div{transform:none}`
    + `mep-o.mepw-volet ul{list-style:none;margin:0;padding:0}mep-o.mepw-volet li{margin:0 0 var(--mw-vg,16px);padding:0}mep-o.mepw-volet a{color:inherit;text-decoration:none}mep-o.mepw-volet a.mepw-ici{color:var(--mw-va,inherit)}`
    + `mep-o.mepw-volet ul ul{padding:10px 0 0 1em;font-size:.8em;opacity:.85}mep-o.mepw-volet[data-cote="plein"] ul ul{padding-left:0}mep-o.mepw-volet ul ul li{margin-bottom:8px}`
    + `mep-o.mepw-volet .x{position:absolute;top:14px;right:16px;width:46px;height:46px;padding:0;border:0;background:none;color:inherit;font:400 32px/1 system-ui,sans-serif;cursor:pointer}`,
  ancre: `mep-a .mepw-ancre{pointer-events:none}mep-a .mepw-ancre span{display:none}html.mep-edit mep-a .mepw-ancre{pointer-events:auto}`
    + `html.mep-edit mep-a .mepw-ancre span{display:inline-flex;align-items:center;height:100%;max-width:100%;padding:0 12px;overflow:hidden;white-space:nowrap;font:600 12px/1 system-ui,sans-serif;color:#0b0a10;background:#ffd84a;border-radius:20px}`,
  formulaire: `mep-a .mepw-form .mepw-champs{--mw-n:var(--mw-cols,1);display:grid;grid-template-columns:repeat(var(--mw-n),minmax(0,1fr));gap:var(--mw-gap,14px)}`
    + `@media ${TAB_ICI}{mep-a .mepw-form .mepw-champs{--mw-n:var(--mw-colst,var(--mw-cols,1))}}@media (max-width:760px){mep-a .mepw-form .mepw-champs{--mw-n:var(--mw-colsm,1)}}`      // au téléphone, une colonne, sauf réglage à part
    + `mep-a .mepw-form label,mep-a .mepw-form legend{font:inherit;letter-spacing:inherit;text-transform:none;color:inherit}mep-a .mepw-form .mepw-ch{display:flex;flex-direction:column;gap:6px;min-width:0;margin:0;padding:0;border:0}mep-a .mepw-form .mepw-ch[data-l]{grid-column:1/-1}`
    + `mep-a .mepw-form .mepw-ch>span,mep-a .mepw-form legend{padding:0;font-size:var(--mw-lt,.9em);color:var(--mw-lc,inherit)}mep-a .mepw-form legend{margin-bottom:6px}mep-a .mepw-form .mepw-ch b{font-weight:inherit;color:var(--mw-ob,#e0662b)}`
    + `mep-a .mepw-form .mepw-form-t{font-size:1.1em;font-weight:600}`
    + `mep-a .mepw-form input:not([type=checkbox]):not([type=radio]),mep-a .mepw-form textarea,mep-a .mepw-form select{display:block;width:100%;min-height:0;margin:0;padding:var(--mw-cp,10px) calc(var(--mw-cp,10px) + 3px);font:inherit;line-height:1.3;color:var(--mw-cc,#0b0a10);background-color:var(--mw-cf,#fff);border:var(--mw-ce,1px) solid var(--mw-cb,#0b0a1040);border-radius:var(--mw-cr,4px);box-shadow:none;outline:none;-webkit-appearance:none;appearance:none}`
    + `mep-a .mepw-form textarea{resize:vertical;min-height:5em}mep-a .mepw-form .mepw-miel{position:absolute!important;left:-9999px;width:1px!important;height:1px;opacity:0}`
    + `mep-a .mepw-form select{padding-right:34px;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 19px) 55%,calc(100% - 13px) 55%;background-size:6px 6px;background-repeat:no-repeat}`
    + `mep-a .mepw-form input:not([type=checkbox]):not([type=radio]):focus,mep-a .mepw-form textarea:focus,mep-a .mepw-form select:focus{border-color:var(--mw-cx,var(--mep-c3,#9781ff));box-shadow:0 0 0 3px #9781ff40}`
    + `mep-a .mepw-form ::placeholder{color:var(--mw-cc,#0b0a10);opacity:.45}`
    + `mep-a .mepw-form .mepw-op,mep-a .mepw-form .mepw-coche{display:flex;flex-direction:row;align-items:flex-start;gap:8px;font-size:var(--mw-lt,.9em);color:var(--mw-lc,inherit)}mep-a .mepw-form .mepw-op+.mepw-op{margin-top:4px}`
    + `mep-a .mepw-form input[type=checkbox],mep-a .mepw-form input[type=radio]{flex:none;width:1.1em;height:1.1em;margin:.15em 0 0;padding:0;accent-color:var(--mw-cx,var(--mep-c3,#9781ff))}`
    + `mep-a .mepw-form .mepw-form-pied{display:flex;justify-content:var(--mw-ba,flex-start);margin-top:var(--mw-gap,14px)}`
    + `mep-a .mepw-form .mepw-bt{padding:var(--mw-bp,12px) calc(var(--mw-bp,12px)*2.2);font-size:var(--mw-bt,1em);font-weight:600;color:var(--mw-bc,#0b0a10);background:var(--mw-bf,var(--mep-c3,#9781ff));border-radius:var(--mw-br,4px);transition:filter .2s}mep-a .mepw-form[data-plein] .mepw-bt{width:100%}`
    + `${H} .mepw-form .mepw-bt:hover{filter:brightness(1.12)}mep-a .mepw-form .mepw-bt:disabled{opacity:.5;cursor:default}`
    + `mep-a .mepw-form .mepw-form-etat{margin:.8em 0 0;font-size:.9em}mep-a .mepw-form .mepw-form-etat:empty{display:none}mep-a .mepw-form .mepw-form-etat.mal{color:var(--mw-ob,#e0662b)}`,
  plan: `mep-a .mepw-plan{display:flex;flex-direction:column}mep-a .mepw-plan iframe{display:block;flex:1 1 auto;width:100%;min-height:0;border:0}mep-a .mepw-plan a{flex:none;padding-top:.4em;font-size:.85em;text-decoration:underline}`,
  code: `mep-a .mepw-code{display:flex;flex-direction:column}mep-a .mepw-code iframe{display:block;flex:1 1 auto;width:100%;min-height:0;border:0;background:transparent}mep-a .mepw-code a{flex:none;padding-top:.4em;font-size:.85em;text-decoration:underline}`,
  accordeon: `mep-a .mepw-acc{display:flex;flex-direction:column;gap:var(--mw-gap,8px);height:auto}mep-a .mepw-acc details{overflow:hidden;margin:0;padding:0;background:var(--mw-cf,transparent);border:var(--mw-be,0px) solid var(--mw-bc,currentColor);border-radius:var(--mw-r,0px)}`
    + `mep-a .mepw-acc[data-traits] details{border-width:0 0 var(--mw-be,1px);border-radius:0}`
    + `mep-a .mepw-acc summary{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:var(--mw-py,14px) var(--mw-px,16px);list-style:none;cursor:pointer;background:var(--mw-tf,transparent);color:var(--mw-tc,inherit);font-size:var(--mw-tt,1.05em);font-weight:var(--mw-tg,600);transition:background .2s}`
    + `mep-a .mepw-acc summary::-webkit-details-marker{display:none}mep-a .mepw-acc summary::marker{content:""}mep-a .mepw-acc[data-cote="g"] summary{flex-direction:row-reverse;justify-content:flex-end}`
    + `${H} .mepw-acc summary:hover{background:var(--mw-ts,var(--mw-tf,transparent))}`
    + `mep-a .mepw-acc summary i{flex:none;width:1em;text-align:center;font-style:normal;color:var(--mw-sc,currentColor);transition:transform .25s}mep-a .mepw-acc summary i::before{content:"+"}mep-a .mepw-acc details[open]>summary i::before{content:"−"}`
    + `mep-a .mepw-acc[data-signe="chevron"] summary i::before,mep-a .mepw-acc[data-signe="chevron"] details[open]>summary i::before{content:"›"}mep-a .mepw-acc[data-signe="chevron"] summary i{transform:rotate(90deg)}mep-a .mepw-acc[data-signe="chevron"] details[open]>summary i{transform:rotate(-90deg)}`
    + `mep-a .mepw-acc[data-signe="fleche"] summary i::before,mep-a .mepw-acc[data-signe="fleche"] details[open]>summary i::before{content:"▾"}mep-a .mepw-acc[data-signe="fleche"] details[open]>summary i{transform:rotate(180deg)}mep-a .mepw-acc[data-signe="aucun"] summary i{display:none}`
    + `mep-a .mepw-acc .mepw-acc-c{padding:4px var(--mw-px,16px) var(--mw-py,14px);color:var(--mw-cc,inherit);font-size:var(--mw-ct,1em);line-height:1.5}mep-a .mepw-acc details[open]>.mepw-acc-c{animation:mepw-fondu .3s}`,
  onglets: `mep-a .mepw-ong{display:flex;flex-direction:column;height:auto}mep-a .mepw-ong[data-pos="g"]{flex-direction:row}`
    + `mep-a .mepw-ong .mepw-ong-t{display:flex;flex-wrap:wrap;gap:var(--mw-gap,4px);justify-content:var(--mw-al,flex-start);border-bottom:var(--mw-le,1px) solid var(--mw-lc,#80808066)}`
    + `mep-a .mepw-ong[data-pos="g"] .mepw-ong-t{flex:0 0 var(--mw-ll,180px);flex-direction:column;flex-wrap:nowrap;justify-content:flex-start;border-bottom:0;border-right:var(--mw-le,1px) solid var(--mw-lc,#80808066)}`
    + `mep-a .mepw-ong .mepw-ong-t button{margin-bottom:calc(var(--mw-le,1px)*-1);padding:var(--mw-py,10px) var(--mw-px,18px);text-align:left;background:var(--mw-tf,transparent);color:var(--mw-tc,inherit);font-size:var(--mw-tt,1em);font-weight:var(--mw-tg,600);border-radius:var(--mw-r,0px) var(--mw-r,0px) 0 0;border-bottom:var(--mw-ae,3px) solid transparent;transition:background .2s,color .2s}`
    + `mep-a .mepw-ong[data-egal] .mepw-ong-t button{flex:1 1 0;text-align:center}mep-a .mepw-ong .mepw-ong-t button.on{background:var(--mw-af,transparent);color:var(--mw-ac,inherit);border-bottom-color:var(--mw-at,var(--mep-c3,#9781ff))}`
    + `mep-a .mepw-ong[data-pos="g"] .mepw-ong-t button{margin:0 calc(var(--mw-le,1px)*-1) 0 0;border-radius:var(--mw-r,0px) 0 0 var(--mw-r,0px);border-bottom:0;border-right:var(--mw-ae,3px) solid transparent}mep-a .mepw-ong[data-pos="g"] .mepw-ong-t button.on{border-right-color:var(--mw-at,var(--mep-c3,#9781ff))}`
    + `mep-a .mepw-ong .mepw-ong-p{flex:1 1 auto;min-width:0;padding:var(--mw-cp,18px);background:var(--mw-cf,transparent);color:var(--mw-cc,inherit);font-size:var(--mw-ct,1em);line-height:1.5}`
    + `mep-a .mepw-ong.mepw-js .mepw-ong-c:not(.on){display:none}mep-a .mepw-ong .mepw-ong-c.on{animation:mepw-fondu .3s}`
    + `@media (max-width:760px){mep-a .mepw-ong[data-pos="g"]{flex-direction:column}mep-a .mepw-ong[data-pos="g"] .mepw-ong-t{flex:none;flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:var(--mw-le,1px) solid var(--mw-lc,#80808066)}`      // au téléphone, les onglets de gauche passent au-dessus
    + `mep-a .mepw-ong[data-pos="g"] .mepw-ong-t button{margin:0 0 calc(var(--mw-le,1px)*-1);border-right:0;border-bottom:var(--mw-ae,3px) solid transparent;border-radius:var(--mw-r,0px) var(--mw-r,0px) 0 0}mep-a .mepw-ong[data-pos="g"] .mepw-ong-t button.on{border-bottom-color:var(--mw-at,var(--mep-c3,#9781ff))}}`,
  rebours: `mep-a .mepw-reb{--mw-ct:var(--mw-cd,48px);--mw-gap:var(--mw-gd,14px);display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:var(--mw-al,center);gap:var(--mw-gap);height:auto}@media ${TAB_ICI}{mep-a .mepw-reb{--mw-ct:var(--mw-ctb,var(--mw-cd,48px));--mw-gap:var(--mw-gtb,var(--mw-gd,14px))}}@media (max-width:760px){mep-a .mepw-reb{--mw-ct:var(--mw-cm,calc(var(--mw-cd,48px)*.5));--mw-gap:var(--mw-gm,calc(var(--mw-gd,14px)*.5))}}`
    + `mep-a .mepw-reb .mepw-reb-u{display:flex;flex-direction:column;align-items:center;min-width:var(--mw-cl,1.9em);padding:var(--mw-cp,.2em);background:var(--mw-cf,transparent);border-radius:var(--mw-r,0px);font-size:var(--mw-ct);line-height:1}`
    + `mep-a .mepw-reb b{font-weight:var(--mw-cg,700);color:var(--mw-cc,inherit);font-variant-numeric:tabular-nums}mep-a .mepw-reb .mepw-reb-u span{margin-top:.6em;font-size:var(--mw-lt,max(10px,.26em));line-height:1.1;letter-spacing:.06em;text-transform:var(--mw-lm,uppercase);color:var(--mw-lc,inherit)}`
    + `mep-a .mepw-reb>i{padding-top:var(--mw-cp,.2em);font-style:normal;font-family:inherit;font-size:var(--mw-ct);line-height:1;color:var(--mw-cc,inherit);opacity:.6}mep-a .mepw-reb .mepw-reb-fin{display:none;margin:0;font-size:calc(var(--mw-ct)*.6);line-height:1.2;color:var(--mw-cc,inherit)}`
    + `mep-a .mepw-reb.mepw-fini .mepw-reb-u,mep-a .mepw-reb.mepw-fini>i{display:none}mep-a .mepw-reb.mepw-fini .mepw-reb-fin{display:block}`,
  reseaux: `mep-a .mepw-res{display:flex;flex-wrap:wrap;align-items:center;justify-content:var(--mw-al,flex-start);gap:var(--mw-gap,10px);height:auto}mep-a .mepw-res[data-sens="v"]{flex-direction:column;flex-wrap:nowrap;align-items:var(--mw-al,flex-start);justify-content:flex-start}`
    + `mep-a .mepw-res a,mep-a .mepw-res button{display:flex;align-items:center;justify-content:center;min-width:var(--mw-t,44px);height:var(--mw-t,44px);padding:0 calc(var(--mw-t,44px)*.3);background:var(--mw-f,transparent);color:var(--mw-c,inherit);border:var(--mw-be,0px) solid var(--mw-bc,currentColor);border-radius:var(--mw-r,999px);font-size:calc(var(--mw-t,44px)*var(--mw-k,.36));font-weight:var(--mw-g,700);line-height:1;white-space:nowrap;transition:background .2s,color .2s,transform .2s}`
    + `mep-a .mepw-res[data-aff="initiales"] a,mep-a .mepw-res[data-aff="initiales"] button{width:var(--mw-t,44px);padding:0}`
    + `${H} .mepw-res a:hover,${H} .mepw-res button:hover{background:var(--mw-fs,var(--mw-f,transparent));color:var(--mw-cs,var(--mw-c,inherit));transform:translateY(-2px)}mep-a .mepw-res img{display:block;width:58%;height:58%;object-fit:contain}`,
  defilant: `mep-a .mepw-def{display:flex;align-items:center;overflow:hidden;white-space:nowrap;height:auto}mep-a .mepw-def .mepw-def-p{display:flex;flex:none;width:max-content;animation:mepw-def var(--mw-d,24s) linear infinite;will-change:transform}`
    + `mep-a .mepw-def[data-sens="d"] .mepw-def-p{animation-direction:reverse}mep-a .mepw-def .mepw-def-p>span{display:flex;flex:none;align-items:center;gap:var(--mw-gap,40px);padding-right:var(--mw-gap,40px)}`
    + `mep-a .mepw-def em{font-style:inherit}mep-a .mepw-def i{font-style:normal;color:var(--mw-sc,currentColor)}${H} .mepw-def[data-pause]:hover .mepw-def-p{animation-play-state:paused}`
    + `@keyframes mepw-def{to{transform:translateX(-50%)}}@media (prefers-reduced-motion:reduce){mep-a .mepw-def .mepw-def-p{animation:none}}`,
  blocs: `mep-a .mepw-blocs{--mw-cols:var(--mw-c,3);display:grid;grid-template-columns:repeat(var(--mw-cols),minmax(0,1fr));gap:var(--mw-gap,20px);height:auto}@media ${TAB_ICI}{mep-a .mepw-blocs{--mw-cols:var(--mw-ctb,var(--mw-c,3))}}@media (max-width:760px){mep-a .mepw-blocs{--mw-cols:var(--mw-cm,1)}}`
    + `mep-a .mepw-blocs .mepw-bloc{position:relative;display:flex;flex-direction:column;overflow:hidden;min-width:0;margin:0;padding:0;background:var(--mw-f,transparent);color:var(--mw-co,inherit);border:var(--mw-be,0px) solid var(--mw-bc,currentColor);border-radius:var(--mw-r,0px);text-align:var(--mw-al,left)}`
    + `mep-a .mepw-blocs[data-img="g"] .mepw-bloc{flex-direction:row}mep-a .mepw-blocs .mepw-bloc-i{flex:none;overflow:hidden;aspect-ratio:var(--mw-ratio,4/3)}mep-a .mepw-blocs[data-img="g"] .mepw-bloc-i{width:var(--mw-il,40%);aspect-ratio:auto}`
    + `mep-a .mepw-blocs .mepw-bloc-i img{display:block;width:100%;height:100%;object-fit:var(--mw-fit,cover);transition:transform .45s ease}${H} .mepw-blocs[data-zoom] .mepw-bloc:hover .mepw-bloc-i img{transform:scale(1.06)}`
    + `mep-a .mepw-blocs .mepw-bloc-c{display:flex;flex:1 1 auto;flex-direction:column;gap:.6em;min-width:0;padding:var(--mw-p,18px)}mep-a .mepw-blocs h3{margin:0;padding:0;font-size:var(--mw-tt,1.25em);line-height:1.2;color:var(--mw-tc,inherit)}`
    + `mep-a .mepw-blocs .mepw-bloc-x{font-size:var(--mw-xt,1em);line-height:1.5}mep-a .mepw-blocs .mepw-bloc-x:empty{display:none}html.mep-edit mep-a .mepw-blocs .mepw-bloc-x:empty{display:block;min-height:1.2em}`
    + `mep-a .mepw-blocs .mepw-bt{display:inline-block;align-self:var(--mw-ba,flex-start);margin-top:auto;padding:var(--mw-bp,9px) calc(var(--mw-bp,9px)*2);font-size:var(--mw-bt,.9em);font-weight:600;text-align:center;color:var(--mw-bco,#0b0a10);background:var(--mw-bf,var(--mep-c3,#9781ff));border-radius:var(--mw-br,4px);transition:filter .2s}`
    + `${H} .mepw-blocs .mepw-bt:hover{filter:brightness(1.12)}mep-a .mepw-blocs[data-tout] .mepw-bt::after{content:"";position:absolute;left:0;top:0;width:100%;height:100%}`,
  tableau: `mep-a .mepw-tab{overflow-x:auto;height:auto}mep-a .mepw-tab table{width:100%;margin:0;border-collapse:collapse;background:none;color:inherit;font-size:inherit}`
    + `mep-a .mepw-tab th,mep-a .mepw-tab td{padding:var(--mw-py,10px) var(--mw-px,14px);text-align:var(--mw-al,left);vertical-align:top;background:none;color:inherit;font-weight:inherit;border:var(--mw-be,1px) solid var(--mw-bc,#80808066)}`
    + `mep-a .mepw-tab[data-traits="h"] th,mep-a .mepw-tab[data-traits="h"] td{border-width:0 0 var(--mw-be,1px)}mep-a .mepw-tab[data-traits="aucun"] th,mep-a .mepw-tab[data-traits="aucun"] td{border:0}`
    + `mep-a .mepw-tab thead th{font-weight:700;background:var(--mw-tf,transparent);color:var(--mw-tc,inherit)}mep-a .mepw-tab[data-col1] tbody td:first-child{font-weight:700}mep-a .mepw-tab[data-raies] tbody tr:nth-child(even) td{background:var(--mw-rf,#80808026)}`,
};
/* Ce qu'un module ne demande qu'avec certains réglages : ces règles ne s'écrivent que sur les pages qui s'en servent, les autres gardent exactement les leurs.
   [la clé du module dans CSS_ELEMENTS, quand, les règles] */
const CSS_SELON = [
  ["onglets", d => d.haut === "max", `mep-a .mepw-ong[data-haut="max"].mepw-js .mepw-ong-p{display:grid;grid-template-columns:minmax(0,1fr)}mep-a .mepw-ong[data-haut="max"].mepw-js .mepw-ong-c{display:block;grid-area:1/1;min-width:0}`
    + `mep-a .mepw-ong[data-haut="max"].mepw-js .mepw-ong-c:not(.on){visibility:hidden;pointer-events:none}`],      // tous les panneaux l'un sur l'autre : la hauteur est celle du plus haut
];
/* Quand une page a des zones, un module peut en contenir un autre (un accordéon dans un onglet) et des objets simples (un texte, un bouton). Ses règles sont
   alors tenues à ses propres parties, et celles du socle ne touchent plus ce qui n'est pas un module. Une page sans zone garde exactement ses règles d'avant. */
const AJOUTS_SIMPLES = ["texte", "bouton", "image", "forme", "ligne", "symbole"];
const TIENT = {
  base: t => t.replace(/mep-a \.mepw (button|a|ul|ol|li|p|p:last-child|img)(?=[,{])/g, `mep-a .mepw $1:where(:not(${AJOUTS_SIMPLES.map(x => `mep-a[data-type="${x}"] *`).join(",")}))`),
  onglets: t => t.replace(/ \.mepw-ong-t button/g, ">.mepw-ong-t>button").replace(/ \.mepw-ong-([tp])/g, ">.mepw-ong-$1").replace(/ \.mepw-ong-c/g, ">.mepw-ong-p>.mepw-ong-c"),
  accordeon: t => t.replace(/ details\[open\]>summary i/g, ">details[open]>summary>i").replace(/ details\[open\]>/g, ">details[open]>").replace(/ details\{/g, ">details{").replace(/ summary i/g, ">details>summary>i").replace(/ summary/g, ">details>summary").replace(/ \.mepw-acc-c/g, ">details>.mepw-acc-c"),
  blocs: t => t.replace(/ \.mepw-bloc(:hover)?( \.mepw-bloc-i img|\{)/g, (x, h, b) => `>.mepw-bloc${h || ""}${b === "{" ? "{" : ">.mepw-bloc-i img"}`).replace(/ (\.mepw-bloc-[ic])/g, ">.mepw-bloc>$1").replace(/ (h3|\.mepw-bloc-x|\.mepw-bt)/g, ">.mepw-bloc>.mepw-bloc-c>$1"),
  tableau: t => t.replace(/([^{}]+)\{/g, (x, s) => s.split(",").flatMap(q => { const r = q.replace(/ tbody tr(\S*) td/, "§table>tbody>tr$1>td").replace(/ (thead|tbody) (t[hd])/, "§table>$1>tr>$2").replace(/ (t[hd])$/, "§table>*>tr>$1").replace(/ table$/, "§table"); return r.includes("§") ? [r.replace("§", ">"), r.replace("§", ">.mepw-tab-d>")] : [r]; }).join(",") + "{"),
};
/* Une zone suit le fil du module : elle prend la largeur de sa case, et sa hauteur est celle de ce qu'elle contient (vivant.js). Les variables du module
   s'arrêtent à sa porte : un accordéon posé dans un onglet ne prend ni ses couleurs ni ses coins. */
let varsModules = "";
const cssZones = plus => {             // plus : les règles de CSS_SELON que la page demande ; leurs variables aussi s'arrêtent là
  if (!varsModules) varsModules = [...new Set(Object.values(CSS_ELEMENTS).join("").match(/--mw-[a-z0-9-]+/g))].sort().map(v => v + ":initial").join(";");
  const v = [...new Set((plus || "").match(/--mw-[a-z0-9-]+/g) || [])].filter(x => !varsModules.split(";").includes(x + ":initial")).sort().map(x => ";" + x + ":initial").join("");
  return `mep-a .mepw-z{display:block;position:relative;min-width:0;margin:0;padding:0;${varsModules}${v}}`
    + `mep-a .mepw-z>mep-a{position:relative!important;left:auto!important;top:auto!important;width:auto!important;z-index:0;visibility:inherit;overflow:visible}`
    + `mep-a .mepw-x:empty{display:none}mep-a .mepw-x:not(:empty)+.mepw-z,mep-a .mepw-z+.mepw-x:not(:empty){margin-top:14px}`;
};
const tientZones = aj => aj.some(a => a.type === "boite" && estAjout(a.dans) && aj.some(m => m.type !== "boite" && cleAjout(m) === a.dans));
function cssElements(aj) {            // les règles dont ces ajouts ont besoin, chacune une seule fois
  const vus = {}, zones = tientZones(aj), tenu = (k, t) => zones && TIENT[k] ? TIENT[k](t) : t, regles = k => tenu(k, CSS_ELEMENTS[k]);
  let propres = "";    // propres : celles qu'un objet est seul à avoir (un formulaire du créateur, formulaires-allure.js)
  aj.forEach(a => {
    const E = ELEMENTS[a.type];
    if (E) (E.cles ? E.cles(a) : typeof E.css === "function" ? E.css(a.data || {}) : E.css).forEach(k => vus[k] = 1);
    if (E && E.cssPropre) propres += E.cssPropre(a);
    if (a.type === "image" && a.data && a.data.clic === "agrandir") vus.vis = 1;
  });
  const k = Object.keys(CSS_ELEMENTS).filter(x => vus[x]), selon = CSS_SELON.filter(x => vus[x[0]] && aj.some(a => a.type === x[0] && x[1](a.data || {}))).map(x => tenu(x[0], x[2])).join("");
  return k.length ? (k.some(x => x !== "vis") ? regles("base") : "@keyframes mepw-fondu{from{opacity:0}}") + k.map(regles).join("") + selon + (zones ? cssZones(selon) : "") + propres : "";
}
