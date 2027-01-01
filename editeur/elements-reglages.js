/* Origami Atelier : les réglages des éléments tout faits, dans le volet de droite, et leur place dans le catalogue « Ajouter ».
   Les cases portent data-k = "a.<chemin>" (le contenu de l'ajout) ; une liste (images, liens, champs, volets…) se range,
   se duplique et se déplie élément par élément. */
"use strict";
const ouverts = {};                   // l'élément déplié de chaque liste, par objet
const apercu = v => { const n = String(v || "").split("/").pop(), s = tailles(v); return imports[n] || (s ? `${s.base}-${s.t[0]}${s.ext}` : adresse(v)); };
const nomImage = (v, i) => { const n = nomFichier(v).replace(/(-\d+)?\.\w+$/, ""); return /^[0-9a-f]{4,}_[0-9a-f]{16,}/.test(n) ? `Image ${i + 1}` : n; };      // un nom de fichier fait de chiffres ne dit rien : son rang
const nomFichier = v => esc(decodeURIComponent(String(v || "").split("/").pop().split("#")[0]));

/* ---------- cases en plus de celles du volet ---------- */
const zone = (label, k, o) => { o = o || {}; return `<div class="rang seul"><label>${label}</label></div><textarea data-k="${k}" rows="${o.rangs || 3}"${o.html ? ' data-html="1"' : ""}${o.re ? ' data-re="1"' : ""}${o.code ? ' class="code" spellcheck="false"' : ""} placeholder="${esc(o.ph || "")}"></textarea>`; };
const image = (label, k, v) => rang(label, `${v ? `<img class="mini" src="${esc(apercu(v))}" alt="">` : ""}<button data-act="imageChoisit" data-pour="${k}">${v ? "Changer…" : "Choisir…"}</button>${v ? `<button data-act="imageRetire" data-pour="${k}" title="Retirer l'image">✕</button>` : ""}`);
const alerte = t => `<p class="petit alerte">${t}</p>`;
function liste(chemin, items, o) {    // o : nom(x, i) · corps(base, x, i) · plus (texte du bouton d'ajout) · vignette(x) · autres (boutons en plus)
  const ici = ouverts[sel + "|" + chemin], n = items.length;
  const b = (act, i, t, titre, off) => `<button data-act="${act}" data-c="${chemin}" data-i="${i}" title="${titre}"${off ? " disabled" : ""}>${t}</button>`;
  return `<div class="liste" data-liste="${chemin}">${items.map((x, i) => {
    x = x || {};
    const on = ici === i, v = o.vignette && o.vignette(x);
    return `<div class="item${on ? " on" : ""}"><div class="tete">${n > 1 ? `<span class="prise-l" title="Glisser pour changer de place">⠿</span>` : ""}<button class="nomi" data-act="itemOuvre" data-c="${chemin}" data-i="${i}" title="Cliquer : ouvrir ou refermer ses réglages. Glisser : le changer de place"><i>${on ? "▾" : "▸"}</i>${v ? `<img src="${esc(apercu(v))}" alt="">` : ""}<span>${esc(o.nom(x, i) || "(sans nom)")}</span></button>`
      + b("itemMonte", i, "▲", "Monter", !i) + b("itemDescend", i, "▼", "Descendre", i === n - 1) + b("itemDouble", i, "⧉", "Dupliquer") + b("itemRetire", i, "✕", "Retirer")
      + `</div>${on ? `<div class="corpsi">${o.corps(`a.${chemin}.${i}`, x, i)}</div>` : ""}</div>`;
  }).join("")}<div class="outils">${bouton("itemAjoute", "＋ " + o.plus, ` data-c="${chemin}"`)}${o.autres || ""}</div></div>`;
}
const pastillesVolet = d => `${segs("Montrer", "a.aff", [["initiales", "Initiales"], ["nom", "Nom entier"]])}${segs("Sens", "a.sens", [["h", "↔ En ligne"], ["v", "↕ En colonne"]])}${segs("Alignement", "a.al", [["g", "⇤"], ["c", "↔"], ["d", "⇥"]])}
  ${num("Taille", "a.taille", { min: 20, max: 120, u: "px" })}${num("Écart", "a.gap", { min: 0, max: 60, u: "px" })}${num("Taille du signe", "a.k", { min: 0.2, max: 0.8, pas: 0.02 })}${choix("Graisse", "a.gras", [["", "Grasse"], ["400", "Normale"], ["600", "Demi-grasse"], ["900", "Très grasse"]])}
  ${choix("Forme", "a.forme", [["", "Ronde"], ["arrondi", "Coins arrondis"], ["carre", "Carrée"], ["libre", "Arrondi choisi"]], true)}${d.forme === "libre" ? num("Arrondi", "a.rayon", { min: 0, max: 60, u: "px" }) : ""}
  ${couleur("Fond", "a.fond")}${couleur("Couleur", "a.couleur")}${num("Contour", "a.be", { min: 0, max: 8, u: "px" })}${couleur("Couleur du contour", "a.bc")}
  ${sous("Au survol")}${boutonSurvol()}${couleur("Fond", "a.fonds")}${couleur("Couleur", "a.couleurs")}`;
const GRAISSES = [["", "Demi-grasse"], ["400", "Normale"], ["700", "Grasse"]], TROIS = [["g", "⇤"], ["c", "↔"], ["d", "⇥"]], TEXTE3 = [["left", "⇤"], ["center", "↔"], ["right", "⇥"]];

/* ---------- le volet de chaque sorte : neuf(chemin) donne un nouvel élément de liste, volet(d, a) les groupes de réglages ---------- */
const REGLAGES = {
  galerie: {
    ajoute(a) { choisirPhoto((srcs, ms) => { srcs.forEach((src, i) => a.data.items.push(avecAlt({ src }, ms[i]))); finListe(); }, true); return true; },
    volet(d) {
      const defile = /^(diapo|bande)$/.test(d.mode), items = d.items || (d.items = []);
      return groupe("w-images", `Images (${items.length})`, liste("items", items, {
          nom: (x, i) => x.legende || x.alt || nomImage(x.src, i), vignette: x => x.src,
          corps: (b, x, i) => image("Image", b + ".src", x.src) + recadreItem(sel, i) + retoucheItem(b + ".src") + (d.clic === "agrandir" ? rang("Autre image", `<button data-act="imageChoisit" data-pour="${b}.full" title="Ouvrir une autre image en grand que celle de la miniature">${x.full ? "Changer…" : "En grand…"}</button>${x.full ? `<button data-act="imageRetire" data-pour="${b}.full" title="Ouvrir la même image">✕</button>` : ""}`) : "") + champ("Légende", b + ".legende", "facultative", null, true) + champ("Description", b + ".alt", "pour les personnes malvoyantes et Google")
            + (d.clic === "lien" ? champ("Lien au clic", b + ".href", "page.html ou https://…", "mep-pages") + coche(b + ".cible", "Ouvrir dans un nouvel onglet") : ""),
          plus: "Ajouter des images…" }), true)
        + groupe("w-galerie", "Présentation", `${choix("Disposition", "a.mode", [["grille", "Grille régulière"], ["mosaique", "Mosaïque (hauteurs libres)"], ["diapo", "Diaporama (une image à la fois)"], ["bande", "Bande qui défile"]], true)}
          ${defile ? "" : num("Colonnes", "a.cols", { min: 1, max: 8, ph: 3 }) + numTab("Colonnes", "a.colst", ["a.cols", 3], { min: 1, max: 8 }) + num("Colonnes, téléphone", "a.colsm", { min: 1, max: 4, ph: 2 })}
          ${d.mode === "bande" ? num("Images visibles", "a.vis", { min: 1, max: 8, ph: 3 }) + numTab("Visibles", "a.vist", ["a.vis", 3], { min: 1, max: 8 }) + num("Visibles, téléphone", "a.vism", { min: 1, max: 4, ph: 1 }) : ""}
          ${num("Écart", "a.gap", { min: 0, max: 60, u: "px" })}
          ${defile || d.mode === "mosaique" ? "" : choix("Format des images", "a.ratio", [["1/1", "Carré"], ["4/3", "Paysage 4:3"], ["3/2", "Paysage 3:2"], ["16/9", "Large 16:9"], ["3/4", "Portrait 3:4"], ["2/3", "Portrait 2:3"], ["9/16", "Haut 9:16"]])}
          ${d.mode === "mosaique" ? "" : choix("Remplissage", "a.fit", [["cover", "Remplir (rogne)"], ["contain", "Image entière"]])}
          ${num("Coins arrondis", "a.rayon", { min: 0, max: 80, u: "px" })}`, true)
        + groupe("w-clic", "Clic, survol, légendes", `${choix("Au clic", "a.clic", [["agrandir", "Agrandir l'image en plein écran"], ["lien", "Suivre le lien de l'image"], ["", "Rien"]], true)}
          ${d.clic === "agrandir" ? couleur("Fond du plein écran", "a.vf") : d.clic === "lien" ? `<p class="petit">Le lien de chaque image se donne dans la liste des images.</p>` : ""}
          ${choix("Au survol", "a.survol", [["", "Rien"], ["zoom", "Léger zoom"], ["sombre", "Assombrir"], ["clair", "Éclaircir"], ["couleur", "Noir et blanc, puis couleur"]])}${boutonSurvol()}
          ${sous("Légendes")}${choix("Affichage", "a.legendes", [["", "Seulement en plein écran"], ["dessous", "Sous l'image"], ["dessus", "Sur l'image"], ["survol", "Sur l'image, au survol"]], true)}
          ${d.legendes ? num("Taille", "a.lt", { min: 9, max: 40, u: "px" }) + couleur("Couleur", "a.lc") + (d.legendes !== "dessous" ? couleur("Fond", "a.lf") : "") + segs("Alignement", "a.la", TEXTE3) : ""}`)
        + (defile ? groupe("w-defile", "Défilement", `${coche("a.auto", "Défiler tout seul", true, true)}${d.auto !== false ? num("Durée par image", "a.duree", { min: 1, max: 30, pas: 0.5, u: "s" }) + coche("a.pause", "S'arrêter quand la souris est dessus", true) : ""}
          ${coche("a.boucle", "Revenir au début après la dernière", true)}
          ${d.mode === "diapo" ? choix("Passage", "a.effet", [["", "Glissement"], ["fondu", "Fondu"]], true) + (d.effet === "fondu" ? num("Durée du fondu", "a.fd", { min: 0.1, max: 4, pas: 0.1, u: "s" }) : "") : ""}
          ${d.mode === "diapo" ? sous("Vignettes") + choix("Où", "a.vig", [["", "Aucune"], ["b", "Sous l'image"], ["h", "Au-dessus"], ["g", "À gauche"], ["d", "À droite"]], true) + (d.vig ? num("Taille", "a.vigt", { min: 30, max: 200, u: "px", ph: 64 }) + choix("Format", "a.vigr", [["", "Carré"], ["4/3", "Paysage 4:3"], ["3/2", "Paysage 3:2"], ["16/9", "Large 16:9"], ["3/4", "Portrait 3:4"]]) + num("Écart", "a.vigg", { min: 0, max: 40, u: "px", ph: 8 }) + num("Coins arrondis", "a.vign", { min: 0, max: 100, u: "px" }) + num("Opacité des autres", "a.vigo", { min: 0.1, max: 1, pas: 0.05, ph: 0.55 }) + couleur("Cadre de l'image montrée", "a.vigc") : "") : ""}
          ${sous("Flèches")}${coche("a.fleches", "Montrer les flèches", true, true)}${d.fleches !== false ? choix("Dessin", "a.fl", [["", "‹ ›"], ["fleche", "← →"], ["triangle", "◀ ▶"], ["gras", "❮ ❯"]]) + num("Taille", "a.ft", { min: 20, max: 90, u: "px" }) + couleur("Couleur", "a.fc") + couleur("Fond", "a.ff") : ""}
          ${sous("Repères")}${coche("a.points", "Montrer les points", true)}${couleur("Couleur des points", "a.pc")}${coche("a.compteur", "Montrer le compteur (3 / 12)")}
          <p class="petit">Sur la page : un clic sur une flèche ou un point change d'image. Le défilement automatique se voit en mode « Naviguer ».</p>`, true) : "");
    },
  },
  film: {
    volet(d) {
      const s = d.source || "fichier", ext = s !== "fichier", qui = s === "vimeo" ? "Vimeo" : "YouTube";
      return groupe("w-film", "Vidéo", `${choix("Source", "a.source", [["fichier", "Fichier du site"], ["youtube", "YouTube"], ["vimeo", "Vimeo"]], true)}
        ${ext ? champ("Adresse", "a.url", s === "youtube" ? "https://youtu.be/…" : "https://vimeo.com/…", null, true) + (d.url && !filmAdresse(d) ? alerte("Cette adresse n'est pas reconnue : coller celle de la page de la vidéo.") : "")
          : `<div class="outils">${bouton("filmChoisit", d.src ? "Changer la vidéo…" : "Choisir la vidéo…")}${recadrable(sel) ? bouton("recadre", "⌗ Recadrer…", ' title="Glisser la vidéo dans son cadre, la zoomer, la rogner (ou double-clic dessus)"') : ""}${atelierBoutons()}</div>${d.src ? `<p class="petit nomf">${nomFichier(d.src)}</p>` : ""}`}
        ${champ("Titre", "a.titre", "pour les lecteurs d'écran")}${image("Image d'attente", "a.poster", d.poster)}
        ${sous("Lecture")}${coche("a.auto", "Démarrer toute seule (sans le son : les navigateurs l'exigent)", false, true)}${d.auto ? "" : coche("a.muet", "Sans le son")}
        ${coche("a.boucle", "En boucle")}${coche("a.commandes", "Montrer les commandes (lecture, son, plein écran)", true)}${num("Début à", "a.debut", { min: 0, max: 36000, u: "s" })}
        ${ext ? (d.auto ? "" : coche("a.auclic", `Ne charger la vidéo qu'au clic (rien ne part chez ${qui} avant)`, false, true))
            + (d.auclic && !d.auto ? sous("Bouton de lecture") + num("Taille", "a.pt", { min: 30, max: 160, u: "px" }) + couleur("Couleur", "a.pc") + couleur("Fond", "a.pf") : "")
          : choix("Remplissage", "a.fit", [["contain", "Vidéo entière"], ["cover", "Remplir le cadre (rogne)"]]) + (d.src ? num("Cadrage ↔", "c.posx", { min: 0, max: 100, u: "%", ph: 50 }) + num("Cadrage ↕", "c.posy", { min: 0, max: 100, u: "%", ph: 50 }) + zoomFond() : "")}
        <p class="petit">La vidéo se regarde en mode « Naviguer ».</p>`, true);
    },
  },
  son: {
    volet(d) {
      return groupe("w-son", "Son", `<div class="outils">${bouton("sonChoisit", d.src ? "Changer le fichier…" : "Choisir le fichier…")}</div>${d.src ? `<p class="petit nomf">${nomFichier(d.src)}</p>` : ""}
        ${champ("Ou une adresse", "a.src", "https://…/musique.mp3", null, true)}${champ("Titre affiché", "a.titre", "facultatif", null, true)}${num("Taille du titre", "a.tt", { min: 9, max: 60, u: "px" })}${couleur("Couleur du titre", "a.tc")}
        ${coche("a.boucle", "En boucle")}${coche("a.sansTel", "Sans bouton de téléchargement")}<p class="petit">Le lecteur est celui du navigateur : son dessin change d'un appareil à l'autre.</p>`, true);
    },
  },
  menu: {
    neuf: c => c === "items" ? { l: "Nouveau lien", href: "#" } : { l: "Sous-lien", href: "#" },
    volet(d, a) {
      const items = d.items || (d.items = []), coupe = !a.libre && d.sens !== "v" && items.some(x => x && (x.sous || []).length);
      return groupe("w-liens", `Liens (${items.length})`, (coupe ? alerte("Ce menu est rangé dans sa section : un sous-menu qui en dépasse serait coupé. Pour l'éviter, cocher « Peut dépasser de sa section » dans le groupe « Affichage ».") : "") + liste("items", items, {
          nom: x => x.l || x.href,
          corps: (b, x, i) => champ("Texte", b + ".l", "Accueil", null, true) + champ("Adresse", b + ".href", "page.html, #ancre ou https://…", "mep-pages") + coche(b + ".cible", "Ouvrir dans un nouvel onglet")
            + sous("Sous-menu") + liste(`items.${i}.sous`, x.sous || [], { nom: y => y.l || y.href, corps: c => champ("Texte", c + ".l", "", null, true) + champ("Adresse", c + ".href", "page.html", "mep-pages") + coche(c + ".cible", "Ouvrir dans un nouvel onglet"), plus: "Ajouter un sous-lien" }),
          plus: "Ajouter un lien", autres: bouton("menuPages", "Reprendre le menu du site", ' title="Remplace ces liens par ceux du menu de la page"') }), true)
        + groupe("w-menu", "Présentation", `${segs("Sens", "a.sens", [["h", "↔ En ligne"], ["v", "↕ En colonne"]], true)}
          ${segs("Alignement", "a.al", TROIS.concat(d.sens === "v" ? [] : [["e", "⇹", "Répartis sur toute la largeur"]]))}
          ${num("Écart entre les liens", "a.gap", { min: 0, max: 120, u: "px" })}${d.sens === "v" ? "" : num("Écart entre les lignes", "a.gapv", { min: 0, max: 60, u: "px" }) + champ("Séparateur", "a.sep", "aucun ( | · / ✦ )")}
          ${num("Marge ↔ d'un lien", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕ d'un lien", "a.py", { min: 0, max: 40, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 40, u: "px" })}${couleur("Couleur des liens", "a.c")}
          ${sous("Au survol")}${boutonSurvol()}${couleur("Couleur", "a.cs")}${couleur("Fond", "a.fs")}
          ${sous("Page en cours")}${couleur("Couleur", "a.ca")}${couleur("Fond", "a.fa")}${choix("Graisse", "a.ga", [["", "Inchangée"], ["400", "Normale"], ["600", "Demi-grasse"], ["700", "Grasse"]])}
          ${sous("Trait animé")}${coche("a.trait", "Souligner au survol et sur la page en cours", false, true)}${d.trait ? num("Épaisseur", "a.te", { min: 1, max: 12, u: "px" }) + couleur("Couleur", "a.tc") : ""}
          ${sous("Sous-menus")}${couleur("Fond", "a.sf")}${couleur("Couleur", "a.sc")}${num("Coins arrondis", "a.sr", { min: 0, max: 30, u: "px" })}${d.sens === "v" ? "" : segs("S'ouvrent", "a.sa", [["g", "⇤ Vers la droite"], ["d", "Vers la gauche ⇥"]])}
          <p class="petit">Police et taille : groupe « Texte ». Un sous-menu se montre ici quand on déplie son lien dans la liste ; la page en cours se voit en mode « Naviguer ».</p>`, true)
        + groupe("w-burger", "Bouton ☰ et son volet", `${choix("Remplacer les liens par ☰", "a.burger", [["", "Jamais"], ["m", "Sur téléphone"], ["t", "Sur tablette et téléphone"], ["toujours", "Toujours"]], true)}
          ${!d.burger && d.sens !== "v" ? coche("a.def", "Au téléphone, garder les liens sur une ligne qui défile du doigt") : ""}
          ${d.burger ? `${num("Taille du bouton", "a.bt", { min: 24, max: 100, u: "px" })}${num("Épaisseur des traits", "a.be", { min: 1, max: 10, u: "px" })}${couleur("Couleur", "a.bc")}${couleur("Fond", "a.bf")}${num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" })}${champ("Mot à côté", "a.bl", "aucun (Menu)")}
            ${sous("Volet qui s'ouvre")}${choix("Arrive", "a.volet", [["", "Par la droite"], ["gauche", "Par la gauche"], ["plein", "Sur tout l'écran"]])}${num("Largeur", "a.vl", { min: 200, max: 700, u: "px" })}
            ${couleur("Fond", "a.vf")}${couleur("Couleur des liens", "a.vc")}${couleur("Page en cours", "a.va")}${num("Taille des liens", "a.vt", { min: 12, max: 60, u: "px" })}${num("Écart", "a.vg", { min: 0, max: 60, u: "px" })}${couleur("Voile sur la page", "a.vo")}
            <p class="petit">Le volet s'ouvre en mode « Naviguer »${d.burger === "m" ? ", vue téléphone" : d.burger === "t" ? ", vue téléphone ou tablette" : ""}.</p>` : ""}`);
    },
  },
  ancre: {
    volet(d, a) {
      const n = slug(d.nom) || "ancre", pris = doc.getElementById(n), double = pris && !pris.closest(`mep-a[data-id="${a.id}"]`);
      return groupe("w-ancre", "Ancre", `${champ("Nom", "a.nom", "contact", null, true)}${double ? alerte("Ce nom existe déjà dans la page : en choisir un autre.") : ""}
        ${num("Marge au-dessus", "a.marge", { min: 0, max: 400, u: "px", aide: "Pour que le menu ne cache pas le début de la partie" })}
        <p class="petit">Un lien dont l'adresse est <b>#${esc(n)}</b> descend jusqu'ici ; depuis une autre page : <b>${esc(page)}#${esc(n)}</b>. L'étiquette jaune ne se voit que dans l'appli.</p>`, true);
    },
  },
  formulaire: {
    neuf: () => ({ l: "Nouveau champ", type: "texte" }),
    volet(d, a) {                      // fait dans le créateur de formulaires (formulaires-studio.js), ses champs et son allure s'y règlent ; un formulaire simple garde les réglages d'ici
      const champs_ = d.champs || (d.champs = []), service = d.envoi === "service", fx = Formu.est(d);
      return groupe("w-creer", "Créateur de formulaires", FormStudio.volet(d, a), true) + (fx ? "" : groupe("w-champs", `Champs (${champs_.length})`, liste("champs", champs_, {
          nom: x => (x.l || x.ph || "(sans intitulé)") + " · " + (CHAMPS[x.type || "texte"] || "").toLowerCase(),
          corps: (b, x) => choix("Sorte", b + ".type", Object.keys(CHAMPS).map(k => [k, CHAMPS[k]]), true) + champ(x.type === "titre" ? "Texte" : "Intitulé", b + ".l", "Nom", null, true)
            + (x.type === "titre" ? "" : (/^(coche|radio|cases)$/.test(x.type) ? "" : champ(x.type === "choix" ? "Premier choix (vide)" : "Exemple dans le champ", b + ".ph", "facultatif"))
              + (/^(choix|radio|cases)$/.test(x.type) ? zone("Choix proposés (un par ligne)", b + ".opts", { rangs: 4 }) : "") + (x.type === "zone" ? num("Hauteur", b + ".rows", { min: 2, max: 20, u: "lignes" }) : "")
              + coche(b + ".req", "Obligatoire") + (Math.max(bornes(d.cols, 1, 3, 1), d.colst || 1, d.colsm || 1) > 1 ? coche(b + ".large", "Sur toute la largeur") : "")),
          plus: "Ajouter un champ" }), true))
        + groupe("w-envoi", "Envoi", `${choix("Le message part", "a.envoi", [["", envoiSite() ? "Directement, par mail" : "Par la messagerie du visiteur"], ["service", "Par un autre service d'envoi"]], true)}
          ${service ? champ("Adresse du service", "a.service", "https://…", null, true) + (d.service && !/^https:\/\//i.test(d.service.trim()) ? alerte("L'adresse doit commencer par https://") : "")
              + `<p class="petit">L'adresse que donne un service de formulaires (Formspree, Web3Forms, Basin…) ou un script Google. Le site n'a pas de serveur : c'est ce service qui reçoit le message et vous le transmet.</p>`
            : champ("Envoyer à", "a.mail", mailSite() || "nom@exemple.ch", null, true) + (String(d.mail || "").trim() ? "" : mailSite() ? `<p class="petit">Laissé vide : l'adresse de contact du site (Réglages du site).</p>` : alerte("Indiquer l'adresse qui reçoit les messages.")) + champ("Objet du mail", "a.objet", "Message depuis le site")
              + (envoiSite() ? `<p class="petit">Le message part tout seul et arrive par mail à cette adresse. Une adresse qui n'est pas encore sur le site publié reçoit ses messages à l'adresse du site jusqu'à la prochaine publication.</p>`
                : `<p class="petit">Le visiteur voit s'ouvrir son logiciel de mail, le message déjà écrit : il lui reste à l'envoyer. Pour qu'il parte tout seul : « Recevoir les messages par mail », dans Réglages du site, Contact.</p>`)}
          ${champ("Texte du bouton", "a.bouton", "Envoyer")}${zone("Message après l'envoi", "a.merci", { rangs: 2, ph: service || envoiSite() ? "Merci, votre message est bien parti." : "Votre logiciel de mail s'ouvre avec le message : il ne reste qu'à l'envoyer." })}
          ${service || envoiSite() ? zone("Message si l'envoi échoue", "a.erreur", { rangs: 2, ph: "Le message n'a pas pu partir. Merci de réessayer ou d'écrire directement." }) : ""}
          <p class="petit">Le formulaire s'essaie en mode « Naviguer ».</p>`, true)
        + (fx ? "" : groupe("w-form", "Présentation", `${num("Colonnes", "a.cols", { min: 1, max: 3, ph: 1, re: true })}${numTab("Colonnes", "a.colst", ["a.cols", 1], { min: 1, max: 3, re: true })}${num("Colonnes, téléphone", "a.colsm", { min: 1, max: 3, ph: 1, re: true, aide: "Vide : une colonne" })}${num("Écart", "a.gap", { min: 0, max: 60, u: "px" })}
          ${sous("Intitulés")}${num("Taille", "a.lt", { min: 9, max: 40, u: "px" })}${couleur("Couleur", "a.lc")}${couleur("Étoile « obligatoire »", "a.ob")}
          ${sous("Champs")}${couleur("Fond", "a.cf")}${couleur("Texte", "a.cc")}${couleur("Bordure", "a.cb")}${num("Épaisseur", "a.ce", { min: 0, max: 8, u: "px" })}${num("Coins arrondis", "a.cr", { min: 0, max: 40, u: "px" })}${num("Marge intérieure", "a.cp", { min: 2, max: 30, u: "px" })}${couleur("Bordure du champ en cours", "a.cx")}
          ${sous("Bouton")}${couleur("Fond", "a.bf")}${couleur("Texte", "a.bc")}${num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" })}${num("Marge intérieure", "a.bp", { min: 4, max: 40, u: "px" })}${num("Taille du texte", "a.bt", { min: 9, max: 40, u: "px" })}
          ${segs("Place", "a.bal", TROIS.concat([["e", "⇹", "Toute la largeur"]]))}`));
    },
  },
  plan: {
    volet(d) {
      return groupe("w-plan", "Carte", `${choix("Fond de carte", "a.source", [["", "OpenStreetMap (libre, sans compte)"], ["google", "Google Maps (code à coller)"]], true)}
        ${d.source === "google" ? zone("Code de Google Maps", "a.code", { rangs: 4, code: true, re: true, ph: '<iframe src="https://www.google.com/maps/embed?pb=…"></iframe>' }) + `<p class="petit">Dans Google Maps : chercher le lieu, « Partager », « Intégrer une carte », « Copier le contenu HTML », puis coller ici.</p>`
          : `${champ("Adresse à chercher", "a.adresse", "Rue de Genève 64, Chêne-Bourg")}<div class="outils">${bouton("planCherche", "Trouver cette adresse")}</div>
            ${num("Latitude", "a.lat", { pas: 0.0001 })}${num("Longitude", "a.lon", { pas: 0.0001 })}<p class="petit">« Trouver » demande les coordonnées à OpenStreetMap. On peut aussi les taper soi-même.</p>
            ${num("Zoom", "a.zoom", { min: 2, max: 19 })}${choix("Dessin", "a.fond", [["", "Classique"], ["hot", "Clair"], ["cyclosm", "Vélo"], ["transportmap", "Transports"]])}
            ${coche("a.repere", "Montrer l'épingle", true)}${coche("a.lien", "Lien « Agrandir la carte » dessous", false, true)}${d.lien ? champ("Texte du lien", "a.lienTexte", "Agrandir la carte") : ""}`}
        ${champ("Titre", "a.titre", "pour les lecteurs d'écran")}<p class="petit">Noir et blanc, teinte : groupe « Effets ». La carte se manipule en mode « Naviguer ».</p>`, true);
    },
  },
  code: {
    volet(d) {
      return groupe("w-code", "Code intégré", `${choix("Contenu", "a.sorte", [["", "Code HTML collé"], ["site", "Une page ou un document, par son adresse"]], true)}
        ${d.sorte === "site" ? champ("Adresse", "a.url", "https://… ou ../fichiers/dossier.pdf", null, true) + `<div class="outils">${bouton("codeFichier", "Choisir un fichier du site…")}</div>`
            + coche("a.lien", "Lien dessous, pour ouvrir à part", false, true) + (d.lien ? champ("Texte du lien", "a.lienTexte", "Ouvrir dans un nouvel onglet") : "")
            + `<p class="petit">Certains sites refusent d'être montrés dans un autre : le cadre reste alors vide. Sur téléphone, un PDF ne se lit souvent pas dans la page : le lien dessous permet de l'ouvrir.</p>`
          : zone("Code", "a.html", { rangs: 8, code: true, ph: "<p>Bonjour</p>" }) + couleur("Couleur du texte", "a.couleur") + `<p class="petit">Le code que donne un service (billetterie, agenda, lecteur de musique…). Il tourne dans un cadre fermé : il ne peut pas toucher au reste du site.</p>`}
        ${champ("Titre", "a.titre", "pour les lecteurs d'écran")}${coche("a.defile", "Laisser défiler dans le cadre", true)}`, true);
    },
  },
  accordeon: {
    neuf: () => ({ t: "Nouveau volet", texte: "Le texte de ce volet." }),
    volet(d) {
      const items = d.items || (d.items = []);
      return groupe("w-volets", `Volets (${items.length})`, liste("items", items, { nom: x => x.t, corps: b => champ("Titre", b + ".t", "Question", null, true) + zone("Texte", b + ".texte", { rangs: 5, html: true }) + coche(b + ".ouvert", "Ouvert à l'arrivée sur la page"), plus: "Ajouter un volet" })
          + `<p class="petit">Sur la page : un clic sur un titre ouvre le volet ; un double-clic sur son texte permet de l'écrire, avec gras, liens et listes.</p>`, true)
        + groupe("w-acc", "Présentation", `${coche("a.un", "Un seul volet ouvert à la fois")}${num("Écart entre les volets", "a.gap", { min: 0, max: 60, u: "px" })}
          ${num("Marge ↔", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕", "a.py", { min: 0, max: 60, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 40, u: "px" })}
          ${sous("Signe")}${choix("Dessin", "a.signe", [["", "+ et −"], ["chevron", "Chevron ›"], ["fleche", "Triangle ▾"], ["aucun", "Aucun"]])}${segs("Côté", "a.cote", [["g", "⇤ À gauche"], ["d", "À droite ⇥"]])}${couleur("Couleur", "a.sc")}
          ${sous("Titres")}${num("Taille", "a.tt", { min: 9, max: 60, u: "px" })}${choix("Graisse", "a.tg", GRAISSES)}${couleur("Couleur", "a.tc")}${couleur("Fond", "a.tf")}${couleur("Fond au survol", "a.ts")}
          ${sous("Textes")}${num("Taille", "a.ct", { min: 9, max: 40, u: "px" })}${couleur("Couleur", "a.cc")}${couleur("Fond des volets", "a.cf")}
          ${sous("Traits")}${num("Épaisseur", "a.be", { min: 0, max: 10, u: "px" })}${couleur("Couleur", "a.bc")}${coche("a.traits", "Seulement un trait sous chaque volet")}`);
    },
  },
  onglets: {
    neuf: () => ({ t: "Nouvel onglet", texte: "Le texte de cet onglet." }),
    volet(d) {
      const items = d.items || (d.items = []);
      return groupe("w-onglets", `Onglets (${items.length})`, liste("items", items, { nom: x => x.t, corps: b => champ("Titre", b + ".t", "Onglet", null, true) + zone("Texte", b + ".texte", { rangs: 5, html: true }), plus: "Ajouter un onglet" })
          + `<p class="petit">Sur la page : un clic sur un onglet le montre ; un double-clic sur son texte permet de l'écrire, avec gras, liens et listes.</p>`, true)
        + groupe("w-ong", "Présentation", `${segs("Onglets", "a.pos", [["h", "En haut"], ["g", "À gauche"]], true)}${d.pos === "g" ? num("Largeur des onglets", "a.ll", { min: 80, max: 400, u: "px" }) : segs("Alignement", "a.al", TROIS) + coche("a.egal", "Onglets de même largeur, sur toute la ligne")}
          ${num("Écart", "a.gap", { min: 0, max: 40, u: "px" })}${num("Marge ↔", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕", "a.py", { min: 0, max: 40, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 30, u: "px" })}
          ${sous("Onglets")}${num("Taille", "a.tt", { min: 9, max: 40, u: "px" })}${choix("Graisse", "a.tg", GRAISSES)}${couleur("Couleur", "a.tc")}${couleur("Fond", "a.tf")}
          ${sous("Onglet choisi")}${couleur("Couleur", "a.ac")}${couleur("Fond", "a.af")}${couleur("Trait", "a.at")}${num("Épaisseur du trait", "a.ae", { min: 0, max: 12, u: "px" })}
          ${sous("Ligne de séparation")}${num("Épaisseur", "a.le", { min: 0, max: 8, u: "px" })}${couleur("Couleur", "a.lc")}
          ${sous("Textes")}${num("Taille", "a.ct", { min: 9, max: 40, u: "px" })}${couleur("Couleur", "a.cc")}${couleur("Fond", "a.cf")}${num("Marge intérieure", "a.cp", { min: 0, max: 80, u: "px" })}`);
    },
  },
  rebours: {
    volet(d) {
      return groupe("w-reb", "Compte à rebours", `<div class="rang"><label>Jusqu'au</label><div class="duo"><input type="datetime-local" data-k="a.date"></div></div>
        <div class="rang"><label>Montrer</label><div class="duo cotes4">${[["j", "Jours"], ["h", "Heures"], ["m", "Minutes"], ["s", "Secondes"]].map(x => `<label><input type="checkbox" data-k="a.u.${x[0]}" data-faux="1"> ${x[1]}</label>`).join("")}</div></div>
        ${choix("Une fois la date passée", "a.fin", [["", "Rester à zéro"], ["texte", "Montrer un texte"], ["cacher", "Faire disparaître le compte à rebours"]], true)}${d.fin === "texte" ? champ("Texte", "a.finTexte", "C'est parti !") : ""}
        ${sous("Chiffres")}${num("Taille", "a.ct", { min: 12, max: 200, u: "px", ph: 48 })}${numTab("Taille", "a.ctt", ["a.ct", 48], { min: 12, max: 200, u: "px" })}${num("Taille, téléphone", "a.ctm", { min: 10, max: 120, u: "px", suit: ["a.ct", 48, 0.5], aide: "Vide : la moitié de la taille de l'ordinateur" })}${choix("Graisse", "a.cg", [["", "Grasse"], ["300", "Fine"], ["400", "Normale"], ["900", "Très grasse"]])}${couleur("Couleur", "a.cc")}
        ${couleur("Fond des cases", "a.cf")}${num("Marge des cases", "a.cp", { min: 0, max: 60, u: "px" })}${num("Largeur des cases", "a.cl", { min: 0, max: 300, u: "px", aide: "Largeur minimale : les chiffres ne font pas bouger les cases" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 60, u: "px" })}
        ${num("Écart", "a.gap", { min: 0, max: 80, u: "px", ph: 14 })}${numTab("Écart", "a.gapt", ["a.gap", 14], { min: 0, max: 80, u: "px" })}${num("Écart, téléphone", "a.gapm", { min: 0, max: 60, u: "px", suit: ["a.gap", 14, 0.5], aide: "Vide : la moitié de l'écart de l'ordinateur" })}${champ("Séparateur", "a.sep", "aucun ( : · / )")}${segs("Alignement", "a.al", TROIS)}
        ${sous("Mots sous les chiffres")}${coche("a.sansLibelles", "Ne pas les montrer", false, true)}${d.sansLibelles ? "" : champ("Jours", "a.libelles.j", "jours") + champ("Heures", "a.libelles.h", "heures") + champ("Minutes", "a.libelles.m", "minutes") + champ("Secondes", "a.libelles.s", "secondes")
          + num("Taille", "a.lt", { min: 8, max: 40, u: "px" }) + couleur("Couleur", "a.lc") + choix("Casse", "a.lm", [["", "MAJUSCULES"], ["none", "Telle qu'écrite"], ["lowercase", "minuscules"]])}
        <p class="petit">L'heure est celle de cet ordinateur ; le compte est le même pour tous les visiteurs, où qu'ils soient.</p>`, true);
    },
  },
  reseaux: {
    neuf: () => ({ r: "", nom: "Lien", href: "https://" }),
    volet(d) {
      const items = d.items || (d.items = []), de = x => RESEAUX[x.r] || ["Lien", "↗"];
      return groupe("w-res-l", `Liens (${items.length})`, liste("items", items, {
          nom: x => x.nom || de(x)[0],
          corps: (b, x) => choix("Réseau", b + ".r", Object.keys(RESEAUX).map(k => [k, RESEAUX[k][0]]).concat([["", "Autre"]]), true) + champ("Adresse", b + ".href", x.r === "mail" ? "mailto:nom@exemple.ch" : x.r === "tel" ? "tel:+4122…" : "https://…", null, true)
            + (x.href ? "" : alerte("Sans adresse, ce lien ne paraît pas.")) + champ("Nom", b + ".nom", de(x)[0], null, true) + champ("Signe dans la pastille", b + ".txt", de(x)[1]) + image("Ou une image à vous", b + ".img", x.img),
          plus: "Ajouter un lien" }) + `<p class="petit">Pas de logos dessinés ici : des initiales, le nom, ou vos propres images.</p>`, true)
        + groupe("w-res", "Présentation", pastillesVolet(d));
    },
  },
  partage: {
    volet(d) {
      return groupe("w-part", "Partage", `<div class="rang seul"><label>Proposer</label></div><div class="coches2">${Object.keys(PARTAGES).map(k => `<label><input type="checkbox" data-k="a.sur.${k}"> ${PARTAGES[k][0]}</label>`).join("")}</div>
        ${champ("Texte proposé", "a.texte", "le titre de la page")}<p class="petit">Chaque bouton ouvre le réseau avec l'adresse de la page. « Partager… » ouvre le menu de partage du téléphone : il ne paraît que là où ce menu existe.</p>`, true)
        + groupe("w-res", "Présentation", pastillesVolet(d));
    },
  },
  defilant: {
    volet() {
      return groupe("w-def", "Bandeau défilant", `${zone("Texte (une phrase par ligne)", "a.texte", { rangs: 3 })}${champ("Signe entre les phrases", "a.sep", "aucun ( ✦ · — ★ )")}${couleur("Couleur du signe", "a.sc")}
        ${num("Vitesse", "a.vitesse", { min: 10, max: 400, u: "px/s" })}${segs("Sens", "a.sens", [["g", "⇠ Vers la gauche"], ["d", "Vers la droite ⇢"]])}${num("Écart", "a.gap", { min: 0, max: 200, u: "px" })}
        ${coche("a.pause", "S'arrêter quand la souris est dessus", true)}<p class="petit">Police, taille, couleur : groupe « Texte ». Fond : groupe « Fond ». Hauteur de la bande : « Marge intérieure ».</p>`, true);
    },
  },
  blocs: {
    neuf: () => ({ t: "Nouveau bloc", texte: "Le texte de ce bloc.", bl: "En savoir plus", href: "#" }),
    volet(d) {
      const items = d.items || (d.items = []);
      return groupe("w-blocs-l", `Blocs (${items.length})`, liste("items", items, { nom: x => x.t || brut(x.texte).slice(0, 30), vignette: x => x.img,
          corps: (b, x, i) => image("Image", b + ".img", x.img) + recadreItem(sel, i) + retoucheItem(b + ".img") + champ("Description de l'image", b + ".alt", "facultative") + champ("Titre", b + ".t", "Titre", null, true) + zone("Texte", b + ".texte", { rangs: 4, html: true })
            + champ("Texte du bouton", b + ".bl", "aucun bouton") + champ("Lien du bouton", b + ".href", "page.html ou https://…", "mep-pages") + coche(b + ".cible", "Ouvrir dans un nouvel onglet"), plus: "Ajouter un bloc" })
          + `<p class="petit">Un double-clic sur le texte d'un bloc, dans la page, permet de l'écrire, avec gras, liens et listes.</p>`, true)
        + groupe("w-blocs", "Présentation", `${num("Colonnes", "a.cols", { min: 1, max: 6, ph: 3 })}${numTab("Colonnes", "a.colst", ["a.cols", 3], { min: 1, max: 6 })}${num("Colonnes, téléphone", "a.colsm", { min: 1, max: 3, ph: 1 })}${num("Écart", "a.gap", { min: 0, max: 80, u: "px" })}
          ${segs("Texte", "a.al", TEXTE3)}${num("Marge intérieure", "a.pad", { min: 0, max: 60, u: "px" })}${num("Coins arrondis", "a.rayon", { min: 0, max: 60, u: "px" })}
          ${couleur("Fond des blocs", "a.fond")}${couleur("Couleur du texte", "a.couleur")}${num("Contour", "a.be", { min: 0, max: 10, u: "px" })}${couleur("Couleur du contour", "a.bc")}
          ${sous("Images")}${segs("Place", "a.img", [["h", "En haut"], ["g", "À gauche"]], true)}${d.img === "g" ? num("Largeur", "a.il", { min: 10, max: 80, u: "%" }) : choix("Format", "a.ratio", [["", "Paysage 4:3"], ["1/1", "Carré"], ["3/2", "Paysage 3:2"], ["16/9", "Large 16:9"], ["3/4", "Portrait 3:4"]])}
          ${choix("Remplissage", "a.fit", [["", "Remplir (rogne)"], ["contain", "Image entière"]])}${coche("a.zoom", "Léger zoom au survol")}${boutonSurvol()}
          ${sous("Titres")}${num("Taille", "a.tt", { min: 10, max: 80, u: "px" })}${couleur("Couleur", "a.tc")}${sous("Textes")}${num("Taille", "a.xt", { min: 9, max: 40, u: "px" })}
          ${sous("Boutons")}${couleur("Fond", "a.bf")}${couleur("Texte", "a.bco")}${num("Coins arrondis", "a.br", { min: 0, max: 60, u: "px" })}${num("Marge intérieure", "a.bp", { min: 2, max: 30, u: "px" })}${num("Taille du texte", "a.bt", { min: 9, max: 40, u: "px" })}
          ${segs("Place", "a.bal", TROIS.concat([["e", "⇹", "Toute la largeur"]]))}${coche("a.tout", "Tout le bloc est cliquable")}`);
    },
  },
  tableau: {
    volet() {
      return groupe("w-tab", "Tableau", `${zone("Lignes (les cases séparées par | )", "a.lignes", { rangs: 7, code: true })}<div class="outils">${bouton("tabLigne", "＋ Ligne")}${bouton("tabColonne", "＋ Colonne")}</div>
        ${coche("a.entete", "La première ligne est l'en-tête", true)}${coche("a.col1", "Première colonne en gras")}${coche("a.raies", "Une ligne sur deux teintée")}
        ${segs("Alignement", "a.al", TEXTE3)}${num("Marge ↔ des cases", "a.px", { min: 0, max: 60, u: "px" })}${num("Marge ↕ des cases", "a.py", { min: 0, max: 60, u: "px" })}
        ${sous("Traits")}${choix("Tracé", "a.traits", [["", "Quadrillage"], ["h", "Lignes horizontales"], ["aucun", "Aucun"]])}${num("Épaisseur", "a.be", { min: 0, max: 8, u: "px" })}${couleur("Couleur", "a.bc")}
        ${sous("Couleurs")}${couleur("Fond de l'en-tête", "a.tf")}${couleur("Texte de l'en-tête", "a.tc")}${couleur("Teinte des lignes", "a.rf")}
        <p class="petit">Police, taille, couleur du texte : groupe « Texte ».</p>`, true);
    },
  },
};
const voletElement = a => a && REGLAGES[a.type] ? REGLAGES[a.type].volet(a.data, a) : "";

/* ---------- les boutons des listes et des réglages d'éléments ---------- */
const finListe = () => { rendu(); valide(); peint(); };
function listeDe(ev) {                // la liste que vise un bouton (créée au besoin), le rang et le chemin
  const b = ev.currentTarget.dataset; let o = ajout().data;
  b.c.split(".").forEach(k => { if (o[k] == null) o[k] = []; o = o[k]; });
  return [o, +b.i, b.c];
}
function montreItem(i, n) {           // l'élément déplié dans le volet se montre aussi sur la page (onglet, volet d'accordéon, image du diaporama)
  const e = trouve(sel); if (!e || i == null) return;
  e.__mwEtat = Object.assign(e.__mwEtat || {}, { i, o: [i], n }); e.__mepHtml = null; rendu();
}
function sousMenus() {                // dans la page de l'appli, seul reste ouvert le sous-menu du lien déplié dans le volet, pour le menu choisi
  if (!doc) return;
  const a = sels.length === 1 ? ajout() : null, e = a && a.type === "menu" ? trouve(sel) : null, i = e ? ouverts[sel + "|items"] : null;
  doc.querySelectorAll("mep-a").forEach(h => {
    if (!h.__mwEtat || h.__mwEtat.menu == null || (h === e && i != null)) return;
    h.__mwEtat.menu = null; h.querySelectorAll("li.mepw-ouvert").forEach(li => li.classList.remove("mepw-ouvert"));
  });
  if (!e || i == null) return;
  (e.__mwEtat || (e.__mwEtat = {})).menu = i;
  const liens = e.querySelector(".mepw-liens");
  if (liens) [].forEach.call(liens.children, (li, k) => li.classList.toggle("mepw-ouvert", k === i && li.classList.contains("mepw-parent")));
}
function menuDuSite() {               // les liens du menu de la page, avec leurs sous-menus (sinon les pages du site), pour un menu ajouté
  const propre = e => e.textContent.replace(/\s+/g, " ").trim(), r = [];
  const lien = l => {                 // le texte du lien, sans ses décors : lettres doublées pour une animation, numéro posé devant
    const c = l.cloneNode(true);
    c.querySelectorAll('[aria-hidden="true"]').forEach(x => x.remove());
    [].forEach.call(c.children, x => { if (/^\d+\s*[.)]?$/.test(propre(x))) x.remove(); });
    return { l: propre(c) || propre(l), href: l.getAttribute("href") };
  };
  const nav = [].find.call(doc.querySelectorAll("header nav, nav"), n => !n.closest("mep-a") && n.querySelector("a[href]"));
  const ul = nav && nav.querySelector("ul");
  if (ul) [].forEach.call(ul.children, li => {
    const l = li.querySelector("a[href]"); if (!l) return;
    const x = lien(l), sous = [].filter.call(li.querySelectorAll("ul a[href]"), s => s !== l).map(lien).filter(y => y.l);
    if (!x.l) return;
    if (sous.length) x.sous = sous.slice(0, 20);
    r.push(x);
  });
  else if (nav) nav.querySelectorAll("a[href]").forEach(l => { const x = lien(l); if (x.l && !r.some(y => y.href === x.href)) r.push(x); });
  if (r.length) return r.slice(0, 12);
  return pagesVersion().filter(p => !/^(404|merci)/.test(p)).slice(0, 8).map(p => ({ l: nomPage(p), href: p }));
}
function reseauxDuSite() {            // les réseaux déjà cités dans la page
  const r = [], vus = {}, domaines = { instagram: /instagram\.com/, facebook: /facebook\.com|fb\.me/, youtube: /youtube\.com|youtu\.be/, vimeo: /vimeo\.com/, tiktok: /tiktok\.com/, linkedin: /linkedin\.com/, x: /(^|\/\/|\.)(x|twitter)\.com/ };
  doc.querySelectorAll("a[href^='http']").forEach(l => { if (l.closest("mep-a")) return; const h = l.getAttribute("href"); for (const k in domaines) if (domaines[k].test(h) && !vus[k]) { vus[k] = 1; r.push({ r: k, href: h }); } });
  return r.length ? r : [{ r: "instagram", href: "https://www.instagram.com/" }, { r: "facebook", href: "https://www.facebook.com/" }, { r: "youtube", href: "https://www.youtube.com/" }];
}
const mailDuSite = () => { if (mailSite()) return mailSite(); const l = [].find.call(doc.querySelectorAll("a[href^='mailto:']"), x => !x.closest("mep-a")); return l ? decodeURIComponent(l.getAttribute("href").slice(7).split("?")[0]) : ""; };
let itemTenu = false;                 // un élément de liste vient d'être glissé : le clic qui finit ce geste ne l'ouvre pas
function glisseItem(ev, tete) {       // glisser un élément d'une liste du volet (image d'une galerie, lien, volet…) pour le changer de place
  const item = tete.parentNode, hote = item.parentNode, chemin = hote.dataset.liste, freres = [...hote.children].filter(x => x.classList.contains("item")), i = freres.indexOf(item), pour = sel;
  if (freres.length < 2) return;
  let ici = null, copieVue = null, trait = null, vu = ev, tour = 0;
  const place = () => {
    const y = vu.clientY; let k = freres.findIndex(f => { const r = f.getBoundingClientRect(); return y < r.top + r.height / 2; }); if (k < 0) k = freres.length;
    ici = k > i ? k - 1 : k;            // son rang une fois retiré de sa place
    const r = hote.getBoundingClientRect(), a = freres[Math.min(k, freres.length - 1)].getBoundingClientRect(); trait.style.top = (k < freres.length ? a.top : a.bottom) - r.top - 3 + "px"; trait.hidden = ici === i;
    copieVue.style.top = y - 14 + "px";
  };
  const barre = panneau.querySelector(".rubriques");
  const roule = () => {                 // près du haut du volet (sous ses icônes) ou du bas, la liste défile
    if (!copieVue) return;
    const r = panneau.getBoundingClientRect(), haut = barre ? barre.getBoundingClientRect().bottom : r.top, pas = vu.clientY < haut + 24 ? -9 : vu.clientY > r.bottom - 40 ? 9 : 0;
    if (pas) { panneau.scrollTop += pas; place(); }
    tour = requestAnimationFrame(roule);
  };
  const bouge = e => {
    vu = e;
    if (!copieVue) {
      if (Math.abs(e.clientY - ev.clientY) < 5) return;
      if (document.activeElement && panneau.contains(document.activeElement)) document.activeElement.blur();
      const r = tete.getBoundingClientRect(); copieVue = tete.cloneNode(true); copieVue.className = "tete item-vol"; copieVue.style.cssText = `left:${r.left}px;width:${r.width}px`; document.body.appendChild(copieVue);
      trait = document.createElement("i"); trait.className = "item-trait"; hote.appendChild(trait); item.classList.add("tenu"); bouclier.hidden = false; bouclier.style.cursor = "grabbing"; roule();
    }
    e.preventDefault(); place();
  };
  const fin = e => {
    ["pointermove", "pointerup", "pointercancel"].forEach(n => window.removeEventListener(n, n === "pointermove" ? bouge : fin, true)); cancelAnimationFrame(tour);
    if (!copieVue) return;
    copieVue.remove(); trait.remove(); item.classList.remove("tenu"); bouclier.hidden = true; itemTenu = true; setTimeout(() => { itemTenu = false; }, 0);
    if (e.type === "pointercancel" || ici == null || ici === i || sel !== pour || !ajout()) return;
    let L = ajout().data; chemin.split(".").forEach(k => { L = L && L[k]; }); if (!Array.isArray(L)) return;
    const k = sel + "|" + chemin, ouvert = ouverts[k] != null ? L[ouverts[k]] : null; L.splice(ici, 0, L.splice(i, 1)[0]); ouverts[k] = ouvert ? L.indexOf(ouvert) : null; finListe();
  };
  window.addEventListener("pointermove", bouge, true); window.addEventListener("pointerup", fin, true); window.addEventListener("pointercancel", fin, true);
}
panneau.addEventListener("dragstart", ev => { if (ev.target.closest(".liste .tete")) ev.preventDefault(); });      // sinon le navigateur emporte la vignette elle-même
panneau.addEventListener("pointerdown", ev => { const t = !ev.button && ev.target.closest(".liste .tete"); if (t && !(ev.target.closest("button") && !ev.target.closest(".nomi"))) glisseItem(ev, t); });
const retoucheItem = k => { const b = atelierBoutons(k); return b ? `<div class="outils">${b}</div>` : ""; };      // PhotoCraft, pour une image d'une liste (voir ateliers.js)
const sansCadrage = k => { const m = /^(a\.items\.\d+)\.(src|img|full)$/.exec(k); if (m) (m[2] === "full" ? ["cag"] : ["cad", "cav", "cag"]).forEach(c => { if (lire(m[1] + "." + c)) ecrire(m[1] + "." + c, undefined); }); };      // une autre image : le cadrage de l'ancienne ne va plus
const FAITS_ELEMENTS = {
  itemOuvre: ev => { if (itemTenu) return; const [L, i, c] = listeDe(ev), k = sel + "|" + c; ouverts[k] = ouverts[k] === i ? null : i; if (c === "items" && ouverts[k] != null) montreItem(i, L.length); peint(); },
  itemMonte: ev => { const [L, i, c] = listeDe(ev), k = sel + "|" + c; if (i < 1) return; L.splice(i - 1, 0, L.splice(i, 1)[0]); ouverts[k] = ouverts[k] === i ? i - 1 : ouverts[k] === i - 1 ? i : ouverts[k]; finListe(); },
  itemDescend: ev => { const [L, i, c] = listeDe(ev), k = sel + "|" + c; if (i >= L.length - 1) return; L.splice(i + 1, 0, L.splice(i, 1)[0]); ouverts[k] = ouverts[k] === i ? i + 1 : ouverts[k] === i + 1 ? i : ouverts[k]; finListe(); },
  itemDouble: ev => { const [L, i, c] = listeDe(ev); L.splice(i + 1, 0, copie(L[i])); ouverts[sel + "|" + c] = i + 1; finListe(); },
  itemRetire: ev => { const [L, i, c] = listeDe(ev); L.splice(i, 1); ouverts[sel + "|" + c] = null; finListe(); },
  itemAjoute: ev => {
    const a = ajout(), c = ev.currentTarget.dataset.c, R = REGLAGES[a.type];
    if (R.ajoute && R.ajoute(a, c)) return;
    const [L] = listeDe(ev); L.push(R.neuf(c.replace(/\.\d+\./g, ".")));
    ouverts[sel + "|" + c] = L.length - 1; finListe();
  },
  imageChoisit: ev => { const k = ev.currentTarget.dataset.pour; choisirPhoto(src => { sansCadrage(k); ecrire(k, /\.full$/.test(k) ? grandFichier(src) : src); finListe(); }); },
  imageRetire: ev => { const k = ev.currentTarget.dataset.pour; sansCadrage(k); ecrire(k, undefined); finListe(); },
  filmChoisit: () => choisirVideo(src => { ecrire("a.src", src); ["posx", "posy", "zoom"].forEach(k => delete item(true).c[k]); finListe(); }),
  sonChoisit: () => choisirFichier(src => { ecrire("a.src", src); finListe(); }, "son"),
  codeFichier: () => choisirFichier(src => { ecrire("a.url", src); finListe(); }),
  menuPages: () => { ajout().data.items = menuDuSite(); ouverts[sel + "|items"] = null; finListe(); },
  tabLigne: () => { const d = ajout().data, L = String(d.lignes || "").split("\n").filter(l => l.trim()), n = Math.max(1, ...L.map(l => l.split("|").length)); L.push(n > 1 ? Array(n).fill("").join(" | ") : "Nouvelle ligne"); d.lignes = L.join("\n"); finListe(); },
  tabColonne: () => { const d = ajout().data; d.lignes = String(d.lignes || "").split("\n").filter(l => l.trim()).map(l => l.replace(/\s*$/, "") + " | ").join("\n"); finListe(); },
  planCherche: async () => {
    const d = ajout().data, q = String(d.adresse || "").trim();
    if (!q) { dit("Écrire d'abord l'adresse à chercher"); return; }
    dit("Recherche de l'adresse…");
    try {
      const r = await fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&accept-language=fr&q=" + encodeURIComponent(q)), j = await r.json();
      if (!j.length) { dit("Adresse introuvable : la préciser, ou taper les coordonnées"); return; }
      d.lat = +(+j[0].lat).toFixed(5); d.lon = +(+j[0].lon).toFixed(5); finListe(); dit("Trouvé : " + String(j[0].display_name).slice(0, 60));
    } catch (e) { dit("La recherche n'a pas répondu : taper les coordonnées à la main"); }
  },
};

/* ---------- les nouveaux objets du catalogue « Ajouter » ---------- */
const dansUnMois = () => { const d = new Date(Date.now() + 30 * 864e5); d.setHours(20, 0, 0, 0); const p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T20:00`; };
const galerieNeuve = (plus, w, h, nom) => () => choisirPhoto((srcs, ms) => ajoute("galerie", Object.assign({ items: srcs.map((src, i) => avecAlt({ src }, ms[i])), mode: "grille", cols: 3, colsm: 2, gap: 8, ratio: "1/1", fit: "cover", clic: "agrandir", survol: "zoom" }, plus), w, h, { nom }), true);
const SYMBOLES = ["★", "✦", "✧", "❖", "●", "◆", "▲", "♥", "☀", "☾", "☁", "♪", "♫", "✂", "✎", "✉", "☎", "⚑", "⌂", "✓", "✕", "➜", "←", "→", "↑", "↓", "↗", "∞", "§", "¶", "❝", "❞", "✿", "❀", "☂", "⚓", "⏱", "⌖", "☰", "＋"];
Object.keys(ELEMENTS).forEach(k => { TYPES[k] = ELEMENTS[k].nom; });
Object.assign(NOUVEAUX, {
  galerie: galerieNeuve({}, 640, 430, "Galerie"),
  galerieMosaique: galerieNeuve({ mode: "mosaique" }, 640, 430, "Mosaïque"),
  galerieDiapo: galerieNeuve({ mode: "diapo", clic: "", survol: "", fit: "cover", auto: true, duree: 4, fleches: true, points: true }, 640, 400, "Diaporama"),
  galerieBande: galerieNeuve({ mode: "bande", vis: 3, vism: 1, gap: 10, survol: "", auto: true, duree: 3, fleches: true, points: false }, 900, 240, "Bande d'images"),
  imageZoom: () => choisirPhoto((src, m) => ajoute("image", avecAlt({ src, clic: "agrandir" }, m), 380, 270, { nom: "Image qui s'agrandit" })),
  film: () => choisirVideo((src, m) => ajoute("film", Object.assign({ source: "fichier", src, commandes: true, fit: "contain" }, m.affiche ? { poster: "../" + m.affiche } : {}), 640, 360)),
  filmYoutube: () => ajoute("film", { source: "youtube", url: "", commandes: true }, 640, 360, { nom: "Vidéo YouTube" }),
  filmVimeo: () => ajoute("film", { source: "vimeo", url: "", commandes: true }, 640, 360, { nom: "Vidéo Vimeo" }),
  son: () => ajoute("son", { src: "", titre: "" }, 360, 80),
  menu: () => ajoute("menu", { items: menuDuSite(), sens: "h", gap: 28, trait: true, burger: "m" }, 620, 44, { libre: true, g: { fs: 17, lh: 1.3 } }),
  menuVertical: () => ajoute("menu", { items: menuDuSite(), sens: "v", gap: 10 }, 240, 200, { nom: "Menu en colonne", g: { fs: 17, lh: 1.3 } }),
  menuBurger: () => ajoute("menu", { items: menuDuSite(), sens: "h", burger: "toujours", bt: 48 }, 60, 48, { libre: true, nom: "Menu ☰", g: { fs: 17, lh: 1.3 } }),
  ancre: () => ajoute("ancre", { nom: "partie-" + (P.aj.filter(a => a.type === "ancre").length + 1) }, 150, 26, { libre: true }),
  retourHaut: () => ajoute("bouton", { html: "↑", href: "#" }, 52, 52, { nom: "Retour en haut", g: { fs: 22 }, c: { bg: "#9781ff", color: "#0b0a10", rond: true, gras: "700" } }),
  formulaire: () => ajoute("formulaire", { champs: [{ l: "Nom", type: "texte", req: true }, { l: "E-mail", type: "email", req: true }, { l: "Message", type: "zone", req: true, large: true }], mail: mailDuSite(), objet: "Message depuis le site", bouton: "Envoyer", cols: 1, gap: 14 }, 460, 400),
  newsletter: () => ajoute("formulaire", { champs: [{ l: "", ph: "Votre adresse e-mail", type: "email", req: true }], mail: mailDuSite(), objet: "Inscription à la newsletter", bouton: "S'inscrire", cols: 1, gap: 10 }, 360, 120, { nom: "Inscription newsletter" }),
  plan: () => ajoute("plan", { adresse: "", lat: 46.2044, lon: 6.1432, zoom: 14 }, 560, 380),
  rebours: () => ajoute("rebours", { date: dansUnMois(), ct: 48, gap: 14, sep: ":" }, 560, 110),
  reseaux: () => ajoute("reseaux", { items: reseauxDuSite(), taille: 44, gap: 10, fond: "#9781ff", couleur: "#0b0a10" }, 220, 44),
  partage: () => ajoute("partage", { sur: { facebook: true, whatsapp: true, mail: true, copier: true }, taille: 40, gap: 8, be: 1 }, 220, 40),
  defilant: () => ajoute("defilant", { texte: "Votre texte défile ici", sep: "✦", vitesse: 60, gap: 40 }, 900, 60, { libre: true, g: { fs: 28, pt: 12, pb: 12 }, c: { bg: "#9781ff", color: "#0b0a10", gras: "700" } }),
  accordeon: () => ajoute("accordeon", { items: [{ t: "Première question", texte: "La réponse s'écrit ici : double-clic sur ce texte.", ouvert: true }, { t: "Deuxième question", texte: "Une autre réponse." }, { t: "Troisième question", texte: "Encore une réponse." }], un: true, gap: 0, be: 1, traits: true }, 560, 240),
  onglets: () => ajoute("onglets", { items: [{ t: "Premier onglet", texte: "Le texte du premier onglet : double-clic pour l'écrire." }, { t: "Deuxième", texte: "Le texte du deuxième onglet." }, { t: "Troisième", texte: "Le texte du troisième onglet." }] }, 600, 220),
  blocs: () => ajoute("blocs", { items: [1, 2, 3].map(i => ({ t: "Titre " + i, texte: "Quelques lignes de présentation.", bl: "En savoir plus", href: "#" })), cols: 3, colsm: 1, gap: 20, pad: 18, fond: "#ffffff14" }, 900, 300),
  tableau: () => ajoute("tableau", { lignes: "Date | Lieu | Heure\n12 mars | Genève | 20h\n13 mars | Lausanne | 19h", entete: true, traits: "h" }, 520, 160),
  code: () => ajoute("code", { html: "" }, 480, 300),
  codeSite: () => ajoute("code", { sorte: "site", url: "" }, 640, 420, { nom: "Page intégrée" }),
  pdf: () => choisirFichier((src, m) => ajoute("code", { sorte: "site", url: src, titre: m.titre, lien: true, lienTexte: "Ouvrir le document" }, 560, 720, { nom: "Document PDF" }), "pdf"),
  telecharger: () => choisirFichier(src => ajoute("bouton", { html: "Télécharger le document", href: src, cible: true }, 280, 54, { nom: "Bouton de téléchargement", c: { bg: "#9781ff", color: "#0b0a10", gras: "600" } })),
  citation: () => ajoute("texte", { html: "« Une phrase à mettre en avant. »" }, 460, 90, { nom: "Citation", g: { fs: 30, lh: 1.25, pl: 22 }, c: { ital: "italic", font: policeDe("h1,h2"), bd: { e: 4, c: "#9781ff", h: false, d: false, b: false } } }),
  listePuces: () => ajoute("texte", { html: "<ul><li>Premier point</li><li>Deuxième point</li><li>Troisième point</li></ul>" }, 340, 110, { nom: "Liste à puces", g: { fs: 18, lh: 1.5 }, c: { font: policeDe("main p,p") } }),
  listeNumeros: () => ajoute("texte", { html: "<ol><li>Première étape</li><li>Deuxième étape</li><li>Troisième étape</li></ol>" }, 340, 110, { nom: "Liste numérotée", g: { fs: 18, lh: 1.5 }, c: { font: policeDe("main p,p") } }),
});
SYMBOLES.forEach(s => { NOUVEAUX["symbole:" + s] = () => ajoute("texte", { html: s + "\uFE0E" }, 80, 80, { nom: "Symbole " + s, g: { fs: 64, lh: 1.2 }, c: { color: "#9781ff", align: "center" } }); });
const pg = t => `<b class="pg">${t}</b>`;
const MINIS_ELEMENTS = { galerie: pg("▦"), galerieMosaique: pg("▚"), galerieDiapo: pg("‹▭›"), galerieBande: pg("▭▭▭"), imageZoom: pg("⤢"), film: pg("▶"), filmYoutube: pg("▶"), filmVimeo: pg("▶"), son: pg("♪"),
  menu: pg("― ― ―"), menuVertical: pg("☷"), menuBurger: pg("☰"), ancre: pg("⚓"), retourHaut: pg("↑"), formulaire: pg("✉\uFE0E"), formStudio: pg("✎"), newsletter: pg("@"), plan: pg("⌖"), rebours: pg("12:34"), reseaux: pg("◎◎◎"), partage: pg("↗"),
  defilant: pg("⇠ abc"), accordeon: pg("≡ +"), onglets: pg("⊓⊓"), blocs: pg("▥"), tableau: pg("▦"), code: pg("⟨/⟩"), codeSite: pg("▭↗"), pdf: pg("PDF"), telecharger: pg("⤓"), citation: pg("❝"), listePuces: pg("• —"), listeNumeros: pg("1. —") };
const CATALOGUE_ELEMENTS = [
  ["Galeries et images", [["galerie", "Grille"], ["galerieMosaique", "Mosaïque"], ["galerieDiapo", "Diaporama"], ["galerieBande", "Bande"], ["imageZoom", "Image à agrandir"]]],
  ["Vidéo et son", [["film", "Vidéo du site"], ["filmYoutube", "YouTube"], ["filmVimeo", "Vimeo"], ["son", "Son"]]],
  ["Menus et repères", [["menu", "Menu"], ["menuVertical", "En colonne"], ["menuBurger", "Menu ☰"], ["ancre", "Ancre"], ["retourHaut", "Retour en haut"]]],
  ["Contenus", [["accordeon", "Accordéon"], ["onglets", "Onglets"], ["blocs", "Blocs"], ["tableau", "Tableau"], ["citation", "Citation"], ["listePuces", "Liste à puces"], ["listeNumeros", "Liste numérotée"]]],
  ["Contact et partage", [["formStudio", "Créer un formulaire…"], ["formulaire", "Formulaire"], ["newsletter", "Newsletter"], ["plan", "Carte"], ["reseaux", "Réseaux"], ["partage", "Partage"]]],
  ["Animé", [["rebours", "Compte à rebours"], ["defilant", "Bandeau défilant"]]],
  ["Documents et code", [["pdf", "PDF dans la page"], ["telecharger", "Téléchargement"], ["code", "Code HTML"], ["codeSite", "Page intégrée"]]],
  ["Symboles", SYMBOLES.map(s => ["symbole:" + s, s])],
];
