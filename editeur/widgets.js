/* Origami Atelier : les widgets (famille « Widgets » du volet « Ajouter »).
   Le lecteur, l'agenda ou le formulaire d'un autre service (Spotify, SoundCloud, Google Agenda, HelloAsso…), posé dans la page par son lien
   de partage ou par le code d'intégration que donne le service. Un seul élément tout fait, « widget » ; WIDGETS dit pour chaque service ce qu'il
   accepte (son adresse), comment s'écrit son cadre, sa taille d'office, et ce qu'il demande (Internet, un compte, un paiement).
   Rien de ce code ne vient du service : la page reçoit un <iframe> vers lui, et seulement vers une adresse https de chez lui.
   Option « Se charge au clic » : à la place du cadre, un bouton ; vivant.js (widget()) ne pose le cadre qu'au clic du visiteur, ainsi le service
   ne sait rien de lui avant. Les vidéos YouTube et Vimeo, Google Maps, une page quelconque et le code d'un service (Elfsight…) restent les
   éléments « Vidéo », « Plan » et « Code intégré » : la famille y mène aussi. */
"use strict";
const widUrl = t => {                 // le lien collé, ou l'adresse du cadre si c'est un code d'intégration : une URL https, sinon null
  const s = String(t || "").trim(), m = /<iframe[^>]*?\ssrc\s*=\s*["']([^"']+)["']/i.exec(s), u = (m ? m[1] : s).replace(/&amp;/g, "&");
  try { const x = new URL(/^\/\//.test(u) ? "https:" + u : u); return x.protocol === "https:" ? x : null; } catch (e) { return null; }
};
const widHote = (x, re) => x && re.test(x.hostname) ? x : null;
const widHex = (c, d) => { const m = /#([0-9a-f]{6}|[0-9a-f]{3})\b/i.exec(String(c || "")); return m ? (m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]).toLowerCase() : d; };      // une couleur du thème garde sa couleur de secours
const widQ = o => Object.keys(o).filter(k => o[k] != null && o[k] !== "").map(k => k + "=" + encodeURIComponent(o[k])).join("&");
const WID_DEMANDE = {                 // ce que demande chacun, dit tel quel dans le volet
  internet: "Internet, chez le visiteur comme dans l'appli : sans connexion, le cadre reste vide.",
  suivi: "Le service sait qui ouvre la page (il peut y poser ses cookies) : « Se charge au clic » l'évite tant que le visiteur ne clique pas.",
};
const WIDGETS = {
  spotify: { nom: "Spotify", ic: "SP", quoi: "le lien d'un titre, d'un album, d'une playlist, d'un artiste ou d'un podcast", ph: "https://open.spotify.com/album/…", taille: [480, 352],
    demande: "Aucun compte pour poser le lecteur. Sans compte Spotify, le visiteur écoute des extraits de 30 secondes ; connecté, en entier.",
    aide: "Dans Spotify : « … », « Partager », « Copier le lien ».",
    url(x, d) { const m = widHote(x, /^open\.spotify\.com$/) && /^\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|album|playlist|artist|episode|show)\/([A-Za-z0-9]+)/.exec(x.pathname); return m && `https://open.spotify.com/embed/${m[1]}/${m[2]}?${widQ({ utm_source: "generator", theme: d.sombre ? 0 : "" })}`; },
    options: () => coche("a.sombre", "Fond noir (sinon : la couleur de la pochette)"),
    allow: "autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" },
  soundcloud: { nom: "SoundCloud", ic: "SC", quoi: "le lien d'un son, d'une playlist ou d'un profil", ph: "https://soundcloud.com/…", taille: [560, 166],
    demande: "Aucun compte pour le visiteur. Le son doit être public sur SoundCloud, ou partagé par son lien secret.",
    aide: "Sur la page du son : « Share », « Copy link » (pas le lien court on.soundcloud.com : ouvrir le lien, puis copier l'adresse de la page).",
    url(x, d) {
      let l = widHote(x, /^(www\.|m\.)?soundcloud\.com$/) && x.href;
      if (!l && widHote(x, /^w\.soundcloud\.com$/)) l = x.searchParams.get("url");      // le code d'intégration : le son qu'il lit
      return l && `https://w.soundcloud.com/player/?${widQ({ url: l, color: "#" + widHex(d.couleur, "9781ff"), auto_play: "false", hide_related: "true", show_comments: d.commentaires ? "true" : "false", show_user: "true", show_reposts: "false", show_teaser: "false", visual: d.visuel ? "true" : "false" })}`;
    },
    options: () => couleur("Couleur du bouton et de l'onde", "a.couleur") + coche("a.visuel", "Grande image (régler une hauteur de 300 px ou plus)") + coche("a.commentaires", "Commentaires sur l'onde"),
    allow: "autoplay" },
  deezer: { nom: "Deezer", ic: "DZ", quoi: "le lien d'un titre, d'un album, d'une playlist, d'un artiste ou d'un podcast (ou le code « Intégrer »)", ph: "https://www.deezer.com/fr/album/…", taille: [480, 300],
    demande: "Aucun compte pour poser le lecteur. Sans compte Deezer, le visiteur écoute des extraits de 30 secondes.",
    aide: "Dans Deezer : « Partager », « Copier le lien » (le lien court link.deezer.com ne va pas : l'ouvrir, puis copier l'adresse de la page), ou « Intégrer » et coller le code.",
    url(x, d) {
      if (widHote(x, /^widget\.deezer\.com$/)) return x.href;
      const m = widHote(x, /^(www\.)?deezer\.com$/) && /^\/(?:[a-z]{2}\/)?(track|album|playlist|artist|episode|show)\/(\d+)/.exec(x.pathname);
      return m && `https://widget.deezer.com/widget/${d.sombre ? "dark" : "light"}/${m[1]}/${m[2]}`;
    },
    options: () => coche("a.sombre", "Lecteur sombre"),
    allow: "encrypted-media; clipboard-write" },
  bandcamp: { nom: "Bandcamp", ic: "BC", quoi: "le code d'intégration d'un album ou d'un titre", ph: '<iframe src="https://bandcamp.com/EmbeddedPlayer/album=…"></iframe>', taille: [400, 470], code: true,
    demande: "Aucun compte pour le visiteur. Bandcamp ne donne son lecteur que par son code (le lien de la page ne suffit pas).",
    aide: "Sur la page de l'album : « Share / Embed », « Embed this album », choisir l'allure, puis copier le code (« Copy to clipboard »).",
    url(x) { return widHote(x, /^bandcamp\.com$/) && /^\/EmbeddedPlayer\//.test(x.pathname) ? x.href : null; } },
  applemusic: { nom: "Apple Music et Podcasts", ic: "", quoi: "le lien d'un album, d'un titre, d'une playlist ou d'un podcast", ph: "https://music.apple.com/ch/album/…", taille: [560, 450],
    demande: "Aucun compte pour poser le lecteur. Le visiteur écoute des extraits ; en entier s'il est abonné à Apple Music. Les podcasts s'écoutent en entier.",
    aide: "Dans Musique ou Podcasts : « … », « Partager », « Copier le lien ». Pour un seul titre, une hauteur de 175 px suffit.",
    url(x) {
      const h = x && x.hostname.replace(/^embed\./, "");
      return /^(music|podcasts)\.apple\.com$/.test(h || "") && /^\/[a-z]{2}\/(album|playlist|song|music-video|station|podcast)\//.test(x.pathname) ? `https://embed.${h}${x.pathname}${x.search}` : null;
    },
    allow: "autoplay *; encrypted-media *; fullscreen *; clipboard-write", sandbox: "allow-forms allow-popups allow-same-origin allow-scripts allow-storage-access-by-user-activation allow-top-navigation-by-user-activation" },
  mixcloud: { nom: "Mixcloud", ic: "MC", quoi: "le lien d'une émission ou d'un mix", ph: "https://www.mixcloud.com/…/…/", taille: [560, 120],
    demande: "Aucun compte pour le visiteur.",
    aide: "Copier l'adresse de la page de l'émission.",
    url(x, d) {
      let f = widHote(x, /^(www\.|m\.)?mixcloud\.com$/) && !/^\/widget\//.test(x.pathname) ? x.pathname : null;
      if (!f && widHote(x, /^(www\.|player-widget\.)?mixcloud\.com$/)) f = x.searchParams.get("feed");
      return f && /^\/[^/]+\/[^/]+\/?$/.test(f.replace(/^https?:\/\/[^/]+/, "")) ? `https://www.mixcloud.com/widget/iframe/?${widQ({ feed: f.replace(/^https?:\/\/[^/]+/, ""), hide_cover: 1, mini: d.mini ? 1 : "", light: d.clair ? 1 : "" })}` : null;
    },
    options: () => coche("a.mini", "Petit lecteur (60 px de haut)") + coche("a.clair", "Lecteur clair"),
    allow: "autoplay" },
  dailymotion: { nom: "Dailymotion", ic: "DM", quoi: "le lien d'une vidéo", ph: "https://www.dailymotion.com/video/…", taille: [640, 360],
    demande: "Aucun compte. La vidéo doit être publique. Dailymotion peut y mettre de la publicité.",
    aide: "Sous la vidéo : « Partager », « Copier le lien ».",
    url(x, d) {
      const m = (widHote(x, /^(www\.)?dailymotion\.com$/) && /\/(?:embed\/)?video\/([a-z0-9]+)/i.exec(x.pathname)) || (widHote(x, /^dai\.ly$/) && /^\/([a-z0-9]+)/i.exec(x.pathname)) || (widHote(x, /^geo\.dailymotion\.com$/) && [0, x.searchParams.get("video")]);
      return m && m[1] ? `https://www.dailymotion.com/embed/video/${m[1]}?${widQ({ mute: d.muet ? 1 : "", "queue-enable": "false", "ui-start-screen-info": d.titreVideo === false ? "false" : "" })}` : null;
    },
    options: () => coche("a.titreVideo", "Montrer le titre sur l'image", true) + coche("a.muet", "Sans le son au départ"),
    allow: "autoplay; fullscreen; picture-in-picture; web-share" },
  tiktok: { nom: "TikTok", ic: "TT", quoi: "le lien d'une vidéo", ph: "https://www.tiktok.com/@…/video/…", taille: [325, 580],
    demande: "Aucun compte pour le visiteur. La vidéo doit être publique.",
    aide: "Sur la vidéo : « Partager », « Copier le lien ». Le lien court vm.tiktok.com ne va pas : l'ouvrir, puis copier l'adresse de la page.",
    url(x, d) { const m = widHote(x, /^(www\.|m\.)?tiktok\.com$/) && /\/(?:video|player\/v1|embed(?:\/v2)?)\/(\d{8,})/.exec(x.pathname); return m && `https://www.tiktok.com/player/v1/${m[1]}?${widQ({ music_info: 1, description: d.texteVideo === false ? "" : 1, rel: 0 })}`; },
    options: () => coche("a.texteVideo", "Montrer le texte de la vidéo", true),
    allow: "autoplay; fullscreen; encrypted-media; picture-in-picture" },
  instagram: { nom: "Publication Instagram", ic: "IG", quoi: "le lien d'une publication ou d'un reel", ph: "https://www.instagram.com/p/…/", taille: [400, 640],
    demande: "Aucun compte pour le visiteur. Le compte et la publication doivent être publics. " + WID_DEMANDE.suivi,
    aide: "Sur la publication : « … », « Copier le lien ». Pour toute une grille de publications, prendre le code d'un service comme Elfsight (élément « Code d'un service »).",
    url(x, d) { const m = widHote(x, /^(www\.)?instagram\.com$/) && /\/(p|reel|tv)\/([\w-]+)/.exec(x.pathname); return m && `https://www.instagram.com/${m[1] === "tv" ? "p" : m[1]}/${m[2]}/embed/${d.legende === false ? "" : "captioned/"}`; },
    options: () => coche("a.legende", "Avec le texte de la publication", true) },
  facebook: { nom: "Facebook", ic: "FB", quoi: "le lien d'une page, d'une publication ou d'une vidéo", ph: "https://www.facebook.com/…", taille: [500, 600],
    demande: "Aucun compte pour le visiteur. La page doit être publique. Facebook ne fait pas un cadre de plus de 500 px de large. " + WID_DEMANDE.suivi,
    aide: "La page : copier son adresse. Une publication ou une vidéo : « … », « Intégrer », ou copier son lien.",
    url(x, d, it) {
      if (widHote(x, /^(www\.)?facebook\.com$/) && /^\/plugins\//.test(x.pathname)) return x.href;      // le code d'intégration de Facebook, tel quel
      if (!widHote(x, /^(www\.|m\.|web\.)?facebook\.com$|^fb\.watch$/)) return null;
      const l = "https://www.facebook.com" + x.pathname + (/^\/(permalink|story|photo|watch)/.test(x.pathname) ? x.search : ""), w = Math.min(500, Math.max(180, Math.round(it && it.d && it.d.w || 500))), h = Math.round(it && it.d && it.d.h || 600);
      if (/\/(videos|reel|watch)\b/.test(x.pathname) || x.hostname === "fb.watch") return `https://www.facebook.com/plugins/video.php?${widQ({ href: x.hostname === "fb.watch" ? x.href : l, show_text: "false", width: w })}`;
      if (/\/(posts|permalink|photo|story)\b|story_fbid/.test(x.pathname + x.search)) return `https://www.facebook.com/plugins/post.php?${widQ({ href: l, show_text: "true", width: w })}`;
      return `https://www.facebook.com/plugins/page.php?${widQ({ href: l, tabs: d.onglets || "timeline", width: w, height: h, small_header: d.petiteTete ? "true" : "false", adapt_container_width: "true", hide_cover: d.sansCouverture ? "true" : "false", show_facepile: "false" })}`;
    },
    options: () => choix("Pour une page, montrer", "a.onglets", [["timeline", "Ses publications"], ["events", "Ses événements"], ["timeline,events", "Publications et événements"], ["", "Seulement son en-tête"]]) + coche("a.petiteTete", "En-tête réduit") + coche("a.sansCouverture", "Sans la photo de couverture")
      + `<p class="petit">La taille du cadre se lit quand l'objet change : après l'avoir agrandi, changer un réglage le redessine à sa taille.</p>`,
    allow: "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share" },
  gagenda: { nom: "Google Agenda", ic: "31", quoi: "l'identifiant de l'agenda ou son code d'intégration", ph: "…@group.calendar.google.com", taille: [800, 600], code: true,
    demande: "Un compte Google (gratuit) pour tenir l'agenda. Il doit être public : dans Google Agenda, « Paramètres et partage », « Rendre disponible publiquement ». Le visiteur n'a besoin de rien.",
    aide: "Dans Google Agenda : « Paramètres et partage » de l'agenda, « Intégrer l'agenda » : copier l'« ID de l'agenda » ou le « Code d'intégration ».",
    lien(t) { const s = String(t || "").trim(); return /^[\w.+%-]+@[\w.-]+\.[a-z]{2,}$/i.test(s) ? new URL("https://calendar.google.com/calendar/embed?src=" + encodeURIComponent(s)) : null; },
    url(x, d) {
      if (!widHote(x, /^(calendar|www)\.google\.com$/)) return null;
      let ids = x.searchParams.getAll("src");
      if (!ids.length && x.searchParams.get("cid")) { try { ids = [atob(x.searchParams.get("cid").replace(/-/g, "+").replace(/_/g, "/"))]; } catch (e) { ids = []; } }
      if (!ids.length) return null;
      return "https://calendar.google.com/calendar/embed?" + ids.map(i => "src=" + encodeURIComponent(i)).join("&") + "&" + widQ({ ctz: d.fuseau || "Europe/Zurich", hl: "fr", wkst: 2, mode: d.vue || "MONTH",
        showTitle: d.titreAgenda ? 1 : 0, showPrint: 0, showTabs: d.onglets ? 1 : 0, showCalendars: 0, showTz: 0, showNav: 1, showDate: 1, bgcolor: "#" + widHex(d.fond, "ffffff") });
    },
    options: () => choix("Vue", "a.vue", [["MONTH", "Le mois"], ["WEEK", "La semaine"], ["AGENDA", "La liste des dates"]]) + coche("a.onglets", "Le visiteur change de vue (onglets)") + coche("a.titreAgenda", "Montrer le nom de l'agenda")
      + couleur("Fond", "a.fond") + champ("Fuseau horaire", "a.fuseau", "Europe/Zurich") },
  calendly: { nom: "Calendly", ic: "CA", quoi: "le lien d'un type de rendez-vous ou de la page de réservation", ph: "https://calendly.com/…/…", taille: [700, 700],
    demande: "Un compte Calendly. Le compte gratuit offre un type de rendez-vous ; ses couleurs, et plusieurs types, demandent une formule payante. Le visiteur n'a besoin de rien.",
    aide: "Dans Calendly : « Copier le lien » du type de rendez-vous.",
    url(x, d) {
      if (!widHote(x, /^calendly\.com$/) || !/^\/[\w-]+/.test(x.pathname)) return null;
      return `https://calendly.com${x.pathname}?${widQ({ embed_type: "Inline", hide_gdpr_banner: 1, hide_landing_page_details: d.details ? "" : 1, hide_event_type_details: d.details ? "" : 1,
        background_color: d.payant ? widHex(d.fond, "") : "", text_color: d.payant ? widHex(d.texte, "") : "", primary_color: d.payant ? widHex(d.accent, "") : "" })}`;
    },
    options: d => coche("a.details", "Montrer la description du rendez-vous") + coche("a.payant", "Mes couleurs (formule payante de Calendly)", false, true)
      + (d.payant ? couleur("Fond", "a.fond") + couleur("Texte", "a.texte") + couleur("Boutons et liens", "a.accent") : "") },
  helloasso: { nom: "HelloAsso", ic: "HA", quoi: "le lien d'une billetterie, d'une adhésion, d'un don ou d'une vente", ph: "https://www.helloasso.com/associations/…/evenements/…", taille: [700, 750],
    demande: "Un compte HelloAsso pour l'association (gratuit : il vit des pourboires que laissent les payeurs). Pour les associations françaises seulement. Le visiteur paie dans le cadre, sans compte.",
    aide: "Dans HelloAsso, la campagne : « Diffuser », puis copier son lien (ou le code d'intégration).",
    url(x, d) {
      const m = widHote(x, /^(www\.)?helloasso\.com$/) && /^(\/associations\/[\w-]+\/(?:evenements|formulaires|adhesions|paiements|collectes|boutiques|dons)\/[\w-]+)/.exec(x.pathname);
      return m && `https://www.helloasso.com${m[1]}/widget${d.forme === "bouton" ? "-bouton" : d.forme === "vignette" ? "-vignette" : ""}`;
    },
    options: () => choix("Forme", "a.forme", [["", "Le formulaire entier"], ["vignette", "Une vignette (image, titre, bouton)"], ["bouton", "Un bouton seul"]]) + `<p class="petit">Hauteurs conseillées : formulaire 750 px, vignette 450 px, bouton 70 px.</p>`,
    allow: "payment" },
  gforms: { nom: "Google Forms", ic: "GF", quoi: "le lien du formulaire (ou son code d'intégration)", ph: "https://docs.google.com/forms/d/e/…/viewform", taille: [640, 800],
    demande: "Un compte Google (gratuit) pour créer le formulaire. Les réponses arrivent dans Google Forms, pas dans l'appli. Le visiteur n'a besoin de rien.",
    aide: "Dans le formulaire : « Envoyer », l'onglet « < > » (intégrer) ou le lien long. Le lien court forms.gle ne va pas : l'ouvrir, puis copier l'adresse de la page.",
    url(x) { const m = widHote(x, /^docs\.google\.com$/) && /^(\/forms\/(?:u\/\d+\/)?d\/(?:e\/)?[\w-]+)\//.exec(x.pathname); return m && `https://docs.google.com${m[1]}/viewform?embedded=true`; } },
  tally: { nom: "Tally", ic: "TA", quoi: "le lien du formulaire", ph: "https://tally.so/r/…", taille: [640, 700],
    demande: "Un compte Tally (gratuit, formulaires et réponses sans limite ; quelques options payantes). Le visiteur n'a besoin de rien.",
    aide: "Dans Tally : « Share », copier le lien.",
    url(x, d) { const m = widHote(x, /^tally\.so$/) && /^\/(?:r|embed)\/([\w-]+)/.exec(x.pathname); return m && `https://tally.so/embed/${m[1]}?${widQ({ alignLeft: 1, hideTitle: d.sansTitre ? 1 : "", transparentBackground: 1 })}`; },
    options: () => coche("a.sansTitre", "Sans le titre du formulaire") },
  typeform: { nom: "Typeform", ic: "TF", quoi: "le lien du formulaire", ph: "https://….typeform.com/to/…", taille: [700, 560],
    demande: "Un compte Typeform (gratuit jusqu'à 10 réponses par mois ; au-delà, formule payante). Le visiteur n'a besoin de rien.",
    aide: "Dans Typeform : « Share », copier le lien.",
    url(x) { const m = widHote(x, /^([\w-]+\.)?typeform\.com$/) && /^\/to\/([\w-]+)/.exec(x.pathname); return m && `https://form.typeform.com/to/${m[1]}?typeform-embed=embed-widget&embed-hide-headers=true`; },
    allow: "camera; microphone; autoplay; encrypted-media; fullscreen; geolocation" },
  gdocs: { nom: "Google Docs, Sheets ou Slides", ic: "GD", quoi: "le lien du document, du tableau ou de la présentation", ph: "https://docs.google.com/…", taille: [800, 600],
    demande: "Un compte Google (gratuit). Le document doit être partagé « Tous les utilisateurs qui ont le lien », ou publié (« Fichier », « Partager », « Publier sur le Web »). Le visiteur n'a besoin de rien.",
    aide: "Dans le document : « Partager », « Copier le lien ». Un document publié sur le Web se met à jour tout seul dans la page.",
    url(x, d) {
      const m = widHote(x, /^docs\.google\.com$/) && /^\/(document|spreadsheets|presentation)\/(?:u\/\d+\/)?d\/(e\/)?([\w-]+)/.exec(x.pathname); if (!m) return null;
      const b = `https://docs.google.com/${m[1]}/d/${m[2] || ""}${m[3]}`;
      if (!m[2]) return `${b}/preview`;      // partagé par son lien
      if (m[1] === "presentation") return `${b}/embed?${widQ({ start: d.defile ? "true" : "false", loop: d.defile ? "true" : "false", delayms: (d.pause || 5) * 1000 })}`;
      return m[1] === "spreadsheets" ? `${b}/pubhtml?widget=true&headers=false` : `${b}/pub?embedded=true`;
    },
    options: () => coche("a.defile", "Une présentation défile toute seule (publiée sur le Web)") + num("Durée d'une diapositive", "a.pause", { min: 1, max: 60, u: "s" }) },
  gdrive: { nom: "Google Drive", ic: "▲", quoi: "le lien d'un fichier (PDF, vidéo, image…) ou d'un dossier", ph: "https://drive.google.com/file/d/…/view", taille: [800, 600],
    demande: "Un compte Google (gratuit). Le fichier ou le dossier doit être partagé « Tous les utilisateurs qui ont le lien ». Le visiteur n'a besoin de rien.",
    aide: "Dans Drive : « Partager », « Copier le lien ». Un dossier se montre en liste ou en grille ; un clic ouvre le fichier dans Drive.",
    url(x, d) {
      if (!widHote(x, /^drive\.google\.com$/)) return null;
      const f = /\/file\/d\/([\w-]+)/.exec(x.pathname), r = /\/(?:drive\/(?:u\/\d+\/)?)?folders\/([\w-]+)/.exec(x.pathname), id = x.searchParams.get("id");
      if (f) return `https://drive.google.com/file/d/${f[1]}/preview`;
      if (r || (id && /embeddedfolderview/.test(x.pathname))) return `https://drive.google.com/embeddedfolderview?id=${r ? r[1] : id}#${d.liste ? "list" : "grid"}`;
      return id ? `https://drive.google.com/file/d/${id}/preview` : null;
    },
    options: () => coche("a.liste", "Un dossier : en liste (sinon en grille)") },
  calameo: { nom: "Calaméo", ic: "CL", quoi: "le lien d'une publication", ph: "https://www.calameo.com/read/…", taille: [800, 560],
    demande: "Un compte Calaméo : gratuit, avec la publicité de Calaméo autour de la publication ; sans publicité, formule payante. Le visiteur n'a besoin de rien. Sans compte : l'élément « Livre à feuilleter » des composants libres.",
    aide: "Sur la publication : « Partager », copier le lien ou le code d'intégration.",
    url(x) {
      const m = (widHote(x, /^(www\.|en\.|fr\.)?calameo\.com$/) && /\/(?:read|books)\/([0-9a-f]{10,})/i.exec(x.pathname)) || (widHote(x, /^v\.calameo\.com$/) && [0, x.searchParams.get("bkcode")]);
      return m && m[1] ? `https://v.calameo.com/?${widQ({ bkcode: m[1], mode: "viewer", view: "book", showsharemenu: "false" })}` : null;
    },
    allow: "fullscreen" },
  canva: { nom: "Canva", ic: "CV", quoi: "le lien d'intégration d'un design", ph: "https://www.canva.com/design/…/view?embed", taille: [800, 450],
    demande: "Un compte Canva (gratuit). Le design doit être rendu visible : « Partager », « Plus », « Intégrer ». Le visiteur n'a besoin de rien.",
    aide: "Dans Canva : « Partager », « Plus », « Intégrer », copier le lien ou le code HTML.",
    url(x) { const m = widHote(x, /^(www\.)?canva\.com$/) && /^\/design\/([\w-]+)\/([\w-]+)\/(?:view|watch)/.exec(x.pathname); return m && `https://www.canva.com/design/${m[1]}/${m[2]}/view?embed`; },
    allow: "fullscreen" },
  sketchfab: { nom: "Sketchfab (3D)", ic: "3D", quoi: "le lien d'un modèle 3D", ph: "https://sketchfab.com/3d-models/…", taille: [640, 480],
    demande: "Aucun compte pour poser un modèle public, si son auteur permet de l'intégrer. Sans Internet : l'élément « Objet en 3D » des composants libres, avec un fichier .glb.",
    aide: "Copier l'adresse de la page du modèle.",
    url(x, d) { const m = widHote(x, /^sketchfab\.com$/) && /([0-9a-f]{32})/.exec(x.pathname); return m && `https://sketchfab.com/models/${m[1]}/embed?${widQ({ autostart: d.auto ? 1 : 0, autospin: d.tourne ? 0.2 : "", ui_theme: "dark", ui_infos: d.infos ? 1 : 0, ui_watermark: 0 })}`; },
    options: () => coche("a.auto", "Se charge tout de suite (sinon au clic sur l'image)") + coche("a.tourne", "Tourne tout seul") + coche("a.infos", "Nom du modèle et de son auteur"),
    allow: "autoplay; fullscreen; xr-spatial-tracking" },
};
const widAdresse = (d, it) => { const S = WIDGETS[d.service]; if (!S) return null; const x = (S.lien && S.lien(d.lien)) || widUrl(d.lien); return x ? S.url(x, d, it) : null; };

ELEMENTS.widget = {
  nom: "Widget", ic: "⧉", css: ["widget"],
  html(d, a, it) {
    const S = WIDGETS[d.service];
    if (!S) return absent("Widget : choisir le service dans le volet de droite");
    const src = widAdresse(d, it);
    if (!src) return absent(`${S.nom} : coller ${S.quoi} dans le volet de droite`);
    const titre = d.titre || S.nom, allow = S.allow || "autoplay; encrypted-media; fullscreen; picture-in-picture", sandbox = S.sandbox || "";
    const lien = d.lienDessous ? `<a class="mepw-wid-l" href="${esc(adresse(widUrl(d.lien) ? widUrl(d.lien).href : src))}" target="_blank" rel="noopener">${esc(d.lienTexte || "Ouvrir chez " + S.nom)}</a>` : "";
    if (d.auclic) return `<div class="mepw mepw-wid" data-s="${esc(d.service)}"${st({ "--mw-wf": d.cf, "--mw-wc": d.cc })}><button type="button" class="mepw-wid-f" data-src="${esc(src)}" data-titre="${esc(titre)}" data-allow="${esc(allow)}"${attr("data-sandbox", sandbox)}>`
      + `<b>${esc(d.bouton || "Voir le contenu de " + S.nom)}</b><small>${esc(d.avis || `En cliquant, ce contenu se charge depuis ${S.nom}, qui reçoit alors votre visite.`)}</small></button>${lien}</div>`;
    return `<div class="mepw mepw-wid" data-s="${esc(d.service)}"><iframe src="${esc(src)}" title="${esc(titre)}" loading="lazy" allow="${esc(allow)}" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"${attr("sandbox", sandbox)}></iframe>${lien}</div>`;
  },
};
CSS_ELEMENTS.widget = `mep-a .mepw-wid{display:flex;flex-direction:column}mep-a .mepw-wid iframe{display:block;flex:1 1 auto;width:100%;min-height:0;border:0;background:transparent;color-scheme:normal}`
  + `mep-a .mepw-wid .mepw-wid-l{flex:none;padding-top:.4em;font-size:.85em;text-decoration:underline}`
  + `mep-a .mepw-wid .mepw-wid-f{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.5em;width:100%;padding:16px;text-align:center;background:var(--mw-wf,#1b1730);color:var(--mw-wc,#ffffff);border:1px solid #ffffff26;border-radius:6px;cursor:pointer}`
  + `mep-a .mepw-wid .mepw-wid-f b{font-weight:600;font-size:1.05em}mep-a .mepw-wid .mepw-wid-f small{max-width:34em;font-size:.8em;line-height:1.35;opacity:.8}`;

/* ---------- le volet de droite ---------- */
REGLAGES.widget = {
  volet(d) {
    const S = WIDGETS[d.service], src = S && widAdresse(d), x = S && widUrl(d.lien);
    const lien = S ? (S.code ? zone(S.lien ? "Identifiant ou code d'intégration" : "Code d'intégration", "a.lien", { rangs: 3, code: true, re: true, ph: S.ph }) : champ("Lien", "a.lien", S.ph, null, true)) : "";
    const pasLa = S && String(d.lien || "").trim() && !src ? alerte(x && x.protocol === "https:" ? `Ce lien n'est pas un lien de ${esc(S.nom)} que l'appli sait poser : coller ${esc(S.quoi)}.` : "Ce n'est pas un lien https:// (ni un code d'intégration qui en contient un).") : "";
    return groupe("w-widget", S ? S.nom : "Widget", `${choix("Service", "a.service", Object.keys(WIDGETS).map(k => [k, WIDGETS[k].nom]), true)}${lien}${pasLa}
        ${S ? `<p class="petit">${esc(S.aide)}</p>` + (S.options ? S.options(d) : "") : ""}
        ${champ("Titre du cadre", "a.titre", S ? S.nom : "", null)}<p class="petit">Lu par les personnes malvoyantes à la place du contenu.</p>`, true)
      + groupe("w-widget-clic", "Chargement", `${coche("a.auclic", "Se charge au clic du visiteur (rien ne part chez le service avant)", false, true)}
        ${d.auclic ? champ("Texte du bouton", "a.bouton", S ? "Voir le contenu de " + S.nom : "") + zone("Avertissement", "a.avis", { rangs: 2, ph: S ? `En cliquant, ce contenu se charge depuis ${S.nom}, qui reçoit alors votre visite.` : "" }) + couleur("Fond", "a.cf") + couleur("Texte", "a.cc") : ""}
        ${coche("a.lienDessous", "Lien vers le service en dessous", false, true)}${d.lienDessous ? champ("Texte du lien", "a.lienTexte", S ? "Ouvrir chez " + S.nom : "") : ""}`, false)
      + (S ? groupe("w-widget-demande", "Ce qu'il demande", `<p class="petit">${esc(S.demande)}</p><p class="petit">${esc(WID_DEMANDE.internet)}</p>${/suivi/.test(S.demande) ? "" : `<p class="petit">${esc(WID_DEMANDE.suivi)}</p>`}`, true) : "");
  },
};

/* ---------- le catalogue « Ajouter » ---------- */
Object.keys(WIDGETS).forEach(k => {
  const S = WIDGETS[k];
  NOUVEAUX["wid:" + k] = () => ajoute("widget", accentsTheme({ service: k, lien: "", couleur: "#9781ff" }), S.taille[0], S.taille[1], { nom: S.nom });
  MINIS_ELEMENTS["wid:" + k] = pg(`⧉ ${S.ic || S.nom.slice(0, 2)}`);
});
TYPES.widget = "Widget";
CATALOGUE_ELEMENTS.splice(CATALOGUE_ELEMENTS.findIndex(f => f[0] === "Composants libres"), 0, ["Widgets", [
  ...Object.keys(WIDGETS).map(k => ["wid:" + k, WIDGETS[k].nom]),
  ["filmYoutube", "Vidéo YouTube"], ["filmVimeo", "Vidéo Vimeo"], ["codeSite", "Autre service (son lien)"], ["code", "Code d'un service (Elfsight, billetterie…)"]]]);
