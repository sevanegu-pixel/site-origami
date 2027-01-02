/* Origami Atelier : l'éditeur dans l'appli Mac (appli-mac/), où tout vit dans l'ordinateur et marche sans connexion.
   L'appli pose window.ATELIER_MAC = { version, commit, site: { id, nom, depot, dossier } } avant ce script ; ailleurs (l'éditeur en ligne), il ne
   fait rien et tout reste comme avant. Depuis la 2.4, ATELIER_MAC.appli est son numéro, et site.nom toujours le nom du dossier. Ici, ce que l'appli
   sait faire et que le reste de l'éditeur demande :
     ATELIER_DISQUE   lire et écrire dans le dossier du site : lit(chemin) → Blob ou null, texte(chemin), ecrit(chemin, texte ou Blob, suivi),
                      liste(dossier) → [{ nom, taille, modifie }], retire(chemin), montre(chemin), etat() (voir synchro.js) ;
                      chemins : photos/ videos/ fichiers/ travail/ mise-en-page.json mediatheque.json, commun/ (tous les sites), etat/ (l'appli)
     ATELIER_ORDI     les dossiers de l'ordinateur, pour l'explorateur
     ATELIER_FENETRE  de vraies fenêtres du Mac (fenetre.html) à la place des panneaux de flottant.js ; elle rend alors une promesse
     atelierMenu(commande, fenetre)   les menus du haut de l'écran ; les commandes cochées ou éteintes sont dites à l'appli à mesure
     atelierDepart()  avant de quitter ou de changer de site : ce qui n'est pas enregistré est mis à l'abri
   Un fichier du site changé par le Finder, ou par Claude sur cet ordinateur : l'événement « atelier-disque » arrive sur window, { detail: { chemins } }. */
"use strict";
(() => {
  const MAC = window.ATELIER_MAC;
  if (!MAC) return;
  const demande = (f, ...a) => window.webkit.messageHandlers.atelier.postMessage({ f, a });
  document.documentElement.classList.add("mac");

  /* ---------- une nouvelle version en ligne : l'appli ne regarde d'elle-même qu'à l'ouverture et toutes les 20 minutes (Atelier.swift, verifie) ;
     on lui demande aussi de regarder quand on revient sur la fenêtre, au plus toutes les 2 minutes. Ce qui arrive est annoncé par atelierNouveau (synchro.js). */
  if (!window.opener && window.top === window) {
    let vu = Date.now();      // l'appli vient de regarder en ouvrant l'éditeur
    const regarde = () => { if (document.hidden || !navigator.onLine || Date.now() - vu < 120000) return; vu = Date.now(); demande("appli.verifie").catch(() => {}); };
    window.addEventListener("focus", regarde); document.addEventListener("visibilitychange", regarde); window.addEventListener("online", () => { vu = 0; regarde(); });
  }

  /* ---------- ce que l'éditeur garde (localStorage) est à une seule adresse pour tous les sites : ce qui est propre à un site change avec lui ---------- */
  const PAR_SITE = ["mep-brouillon", "mep-version", "mep-versions", "mep-rangement", "mep-recents"];
  try {
    const avant = localStorage.getItem("atelier-site");
    if (avant && avant !== MAC.site.id) PAR_SITE.forEach(k => {
      const v = localStorage.getItem(k), la = localStorage.getItem(MAC.site.id + ":" + k);
      if (v == null) localStorage.removeItem(avant + ":" + k); else localStorage.setItem(avant + ":" + k, v);
      if (la == null) localStorage.removeItem(k); else localStorage.setItem(k, la);
      localStorage.removeItem(MAC.site.id + ":" + k);
    });
    localStorage.setItem("atelier-site", MAC.site.id);
  } catch (e) {}

  /* ---------- le dossier du site ---------- */
  const adresse = c => "/" + c.split("/").map(encodeURIComponent).join("/");
  async function lit(chemin) {
    let r;
    try { r = await fetch(adresse(chemin), { cache: "no-store" }); } catch (e) { return null; }
    return r.ok ? r.blob() : null;
  }
  const TRANCHE = 3 << 20;            // un multiple de 3 : chaque morceau se code en base 64 sans reste
  const enBase64 = b => new Promise((ok, non) => { const l = new FileReader(); l.onload = () => ok(String(l.result).split(",")[1] || ""); l.onerror = () => non(new Error("le fichier ne se lit pas")); l.readAsDataURL(b); });
  let ecritures = Promise.resolve();
  const aSonTour = fn => { const p = ecritures.then(fn, fn); ecritures = p.catch(() => {}); return p; };      // une écriture après l'autre, dans l'ordre où elles sont demandées
  async function ecrit(chemin, contenu, suivi) {
    if (typeof contenu === "string" && contenu.length < 2e6) return aSonTour(() => demande("disque.ecrit", chemin, contenu));
    const b = contenu instanceof Blob ? contenu : new Blob([contenu]), jeton_ = Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    for (let i = 0; ; i += TRANCHE) {
      const fin = i + TRANCHE >= b.size;
      await demande("disque.tranche", chemin, jeton_, await enBase64(b.slice(i, i + TRANCHE)), fin);
      if (suivi) suivi(Math.min(1, (i + TRANCHE) / (b.size || 1)));
      if (fin) return true;
    }
  }
  window.ATELIER_DISQUE = {
    lit, ecrit,
    texte: async c => { const b = await lit(c); return b ? b.text() : null; },
    liste: dossier => demande("disque.liste", dossier),
    retire: chemin => aSonTour(() => demande("disque.retire", chemin)),
    montre: chemin => demande("disque.montre", chemin || ""),
    range: () => ecritures,           // quand tout ce qui a été demandé est écrit
    etat: () => typeof synchro === "undefined" ? { enLigne: navigator.onLine, base: "", aEnvoyer: 0 } : synchro.etat(),
  };
  window.ATELIER_ORDI = {
    racines: () => demande("ordi.racines"),
    choisir: () => demande("ordi.choisir"),
    lister: id => demande("ordi.liste", id),
    lire: async id => { const b = await lit("ordi/" + id); if (!b) throw new Error("ce fichier ne se lit plus"); return b; },
    ...(MAC.version > 2 ? { montre: id => demande("ordi.montre", id).catch(e => dit("" + (e && e.message || e))) } : {}),      // dans le Finder ; une appli d'avant la 2.1 ne le sait pas
  };

  /* ---------- de vraies fenêtres ---------- */
  const DEDANS = /^degrade$/;         // un réglage de l'objet choisi reste dans la page, à côté de lui
  const ouvertes = {};                // nom → { f (la fenêtre), pret (promesse de sa racine), racine, cle }
  let rang = 0;
  const enPage = {};
  function racineNeuve(f, nom, titre) {      // la page de la fenêtre est là : on y pose les styles de l'éditeur et une racine
    const d = f.document;
    d.title = titre || nom; d.body.dataset.nom = nom;
    const vetue = Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].map(l => new Promise(ok => { const n = d.createElement("link"); n.rel = "stylesheet"; n.onload = n.onerror = ok; n.href = l.href; d.head.appendChild(n); })));
    document.querySelectorAll("head > style[id]").forEach(s => d.head.appendChild(d.importNode(s, true)));      // les feuilles écrites par l'éditeur (les petits dessins des ambiances, des animations…)
    const r = d.createElement("div"); r.className = "flot-corps"; d.body.appendChild(r);
    ["keydown", "keyup"].forEach(n => d.addEventListener(n, ev => ev.stopPropagation()));
    casesDans(d);                     // les gestes sur les cases à chiffre (cases.js)
    suitCases(d);                     // et celles où l'on écrit, pour ⌘Z (editeur.js)
    f.addEventListener("dragover", ev => { if (!ev.defaultPrevented) ev.preventDefault(); });      // un fichier lâché à côté n'ouvre pas ce fichier à la place de la fenêtre
    f.addEventListener("drop", ev => { if (!ev.defaultPrevented) ev.preventDefault(); });
    return Promise.race([vetue, new Promise(ok => setTimeout(ok, 4000))]).then(() => r);      // on n'y peint rien tant que ses styles ne sont pas là : elle se remplit d'un coup, déjà habillée
  }
  function native(nom, titre, largeur, hauteur) {
    const o = ouvertes[nom];
    if (o && !o.f.closed) { o.f.focus(); if (titre && o.racine) o.f.document.title = titre; return o.pret; }
    const cle = nom + "-" + ++rang;      // deux fenêtres du même nom, l'une fermée et l'autre rouverte aussitôt, ne se confondent pas
    const f = window.open("fenetre.html?" + cle, "atelier-" + cle, `width=${largeur || 380},height=${hauteur || 560}`);
    if (!f) return Promise.resolve(enPage.ouvre(nom, titre, largeur, hauteur));      // la fenêtre n'a pas pu naître : un panneau dans la page fait l'affaire
    const x = ouvertes[nom] = { f, cle };
    x.pret = new Promise((ok, non) => {
      const limite = Date.now() + 8000, rate = () => { if (ouvertes[nom] === x) delete ouvertes[nom]; non(new Error("la fenêtre ne s'est pas ouverte")); };
      const guette = () => {
        let prete = false;
        try { prete = !!f.document.body && f.document.body.id === "fenetre-atelier" && f.document.readyState !== "loading"; } catch (e) {}
        if (prete) {
          f.addEventListener("pagehide", () => fermee(nom, x));
          return racineNeuve(f, nom, titre).then(r => { if (ouvertes[nom] === x && !f.closed) ok(x.racine = r); else rate(); });
        }
        if (f.closed || Date.now() > limite) return rate();
        setTimeout(guette, 15);
      };
      guette();
    });
    return x.pret;
  }
  function fermee(nom, x) {           // la personne l'a fermée, ou nous : celui qui y peignait l'apprend une fois
    const o = ouvertes[nom]; if (!o || (x && o !== x)) return;
    delete ouvertes[nom];
    if (o.racine) o.racine.dispatchEvent(new CustomEvent("atelier-ferme"));
  }
  const fenetre = (nom, titre, largeur, hauteur) => DEDANS.test(nom) ? enPage.ouvre(nom, titre, largeur, hauteur) : native(nom, titre, largeur, hauteur);
  fenetre.ferme = nom => { const o = ouvertes[nom]; if (!o) return enPage.ferme(nom); fermee(nom); try { o.f.close(); } catch (e) {} };
  fenetre.ouverte = nom => ouvertes[nom] ? ouvertes[nom].racine || null : enPage.ouverte(nom);
  fenetre.fermee = cle => { const nom = Object.keys(ouvertes).find(n => ouvertes[n].cle === cle); if (nom) fermee(nom); };      // dit par l'appli quand la fenêtre se ferme par son bouton rouge
  fenetre.enPage = f => Object.assign(enPage, f);      // flottant.js donne ses panneaux, pour ce qui reste dans la page
  fenetre.panneaux = () => Object.assign(enPage.ouvre, { ferme: enPage.ferme, ouverte: enPage.ouverte });      // les mêmes, tous dans la page (l'essai automatique)
  fenetre.toutes = () => Object.keys(ouvertes);
  window.ATELIER_FENETRE = fenetre;
  addEventListener("pagehide", () => Object.keys(ouvertes).forEach(n => { try { ouvertes[n].f.close(); } catch (e) {} }));

  /* ---------- les menus du haut de l'écran ---------- */
  const clique = s => () => { const b = document.querySelector(s); if (b && !b.disabled) b.click(); };
  const edite = () => mode === "edit" && !!doc && !jadis;
  const COMMANDES = {
    enregistrer: () => enregistre(), historique: clique("#historique"), voir: () => sortie_("voir"), exporter: () => sortie_("exporter"),
    sous: async () => { finTexte(); if (doc) range(); await avantSortie().catch(() => {}); if (await demande("site.sous", JSON.stringify(store, null, 1) + "\n")) emporte = true; },
    importer: async () => {
      const l = await demande("ordi.fichiers"); if (!l || !l.length) return;
      const i = await xpOuvre(), f = [];
      for (const x of l) { const b = await window.ATELIER_ORDI.lire(x.id); f.push(new File([b], x.nom, { type: b.type || x.type || "", lastModified: x.modifie || Date.now() })); }
      if (i) i.importe(f);
    },
    envoyer: () => synchro.passe({ insiste: true }), publier: clique("#publier"), connexion: () => relier(false), site: () => fenetreSite(),
    dupliquer: () => edite() && sel && dupliquer(), supprimer: () => edite() && sel && supprimer(), rien: () => edite() && choisit(null),
    "page-neuve": () => fenetreNouvelle(), catalogue: () => { document.body.classList.contains("sans-gauche") && $("#replier").click(); $('#onglets [data-v="ajouter"]').click(); },
    ordinateur: clique('#appareil [data-v="d"]'), telephone: clique('#appareil [data-v="m"]'), editer: clique('#mode [data-v="edit"]'), naviguer: clique('#mode [data-v="nav"]'),
    calques: clique("#replier"), regles: clique("#regles"), "zoom-1": () => zoomA("1"), "zoom-0": () => zoomA("0"),
    pages: () => fenetrePages(), fichiers: () => xpOuvre(), symboles: () => symbolesOuvre(), polices: () => fenetrePolices(), theme: clique("#theme"),
    retouche: () => atelierOuvre("retouche", []), montage: () => atelierOuvre("montage", []),
  };
  /* une commande nouvelle, dans les menus du haut de l'écran, sans refabriquer l'appli :
     atelierCommande({ menu: "Présentation", apres: "telephone", titre: "Tablette", nom: "tablette" }, () => …), avec { touche: "3", avec: "maj alt ctrl" } pour un raccourci ; { menu, apres } seul : un trait */
  const nouvelles = [];
  window.atelierCommande = (ligne, fn) => { if (ligne.nom) COMMANDES[ligne.nom] = fn; nouvelles.push(ligne); };
  let emporte = false;                // « Enregistrer sous » vient de réussir : ce qui n'était pas enregistré est parti dans la copie, l'original reste à son dernier enregistrement
  const AJOUTS = { image: "imageDroite", rect: "rectangle", ligne: "ligneDroite" };
  const zoomA = v => { const z = $("#zoom"); z.value = v; z.dispatchEvent(new Event("change")); };
  const sortie_ = quoi => fabrique[quoi]();
  const PENDANT = /^(enregistrer|annuler|retablir|studio-photo|studio-video|retouche|montage)$/, INSERTIONS = ["texte", "titre", "bouton", "image", "video", "galerie", "rect", "ligne", "section", "fenetre"].map(x => "ajoute:" + x);
  window.atelierMenu = (n, nomFenetre) => {
    if (n === "annuler" || n === "retablir") {      // dans une fenêtre à part : ses champs d'abord, puis ce que cette fenêtre sait défaire
      const f = nomFenetre && ouvertes[nomFenetre] && ouvertes[nomFenetre].f;
      if (f && enSaisie(f.document.activeElement)) return void f.document.execCommand(n === "annuler" ? "undo" : "redo");
      return void window.atelier[n]();
    }
    const at = atelierOuvre.seance();      // un atelier couvre la page : « Enregistrer » est pour lui, le reste toucherait une page qu'on ne voit pas
    if (at && n === "enregistrer") return void atelierOuvre.garde();
    if (at && !PENDANT.test(n)) return at.dit("Fermer d'abord " + (at.ici ? "le " : "") + at.prog.nom, 5000);
    if (dlg.hasAttribute("open") && !/^(pages|fichiers|symboles|polices|site)$/.test(n)) return dit("Finir d'abord ce que demande la fenêtre ouverte");
    if (/^ajoute:/.test(n)) {
      const quoi = n.slice(7);
      if (!edite()) return dit("Repasser sur l'outil « Libre » pour ajouter à la page");
      const f = NOUVEAUX[AJOUTS[quoi] || quoi]; if (f) f();
      return;
    }
    const f = COMMANDES[n]; if (f) f();
  };
  function etatMenus() {
    if (typeof site === "undefined" || !site) return null;
    const coches = [{ d: "ordinateur", t: "tablette", m: "telephone" }[appareil], mode !== "edit" ? "naviguer" : outil === "libre" ? "editer" : "outil-" + outil], eteintes = [];
    if (!document.body.classList.contains("sans-gauche")) coches.push("calques");
    fenetre.toutes().forEach(n => coches.push(n));
    if (!edite() || !sel) eteintes.push("dupliquer", "supprimer", "rien");
    if (!edite()) eteintes.push(...INSERTIONS);
    if (jadis) eteintes.push("enregistrer", "publier", "sous", "theme", "pages", "site", "connexion", "voir", "exporter");
    if (!site.depot) eteintes.push("envoyer", "publier", "connexion");
    if (atelierOuvre.seance()) eteintes.push(...Object.keys(COMMANDES).concat(INSERTIONS).filter(x => !PENDANT.test(x) && !eteintes.includes(x)));
    return { modifie: sales.size > 0, coches, eteintes, menus: nouvelles };
  }
  let ditDernier = "";
  setInterval(() => { const e = etatMenus(), j = JSON.stringify(e); if (e && j !== ditDernier) { ditDernier = j; demande("appli.etat", e).catch(() => {}); } }, 400);

  /* une boîte de dialogue de l'éditeur, le Studio photo, PhotoCraft ou FilmCraft passent devant les fenêtres à part, le temps d'y répondre */
  addEventListener("DOMContentLoaded", () => {
    const d = document.getElementById("dlg"); let etait = false;
    const regarde = () => { const oui = d.hasAttribute("open") || !!document.querySelector("body > .at-plein"); if (oui !== etait) { etait = oui; demande("appli.devant", oui).catch(() => {}); } };
    new MutationObserver(regarde).observe(d, { attributes: true, attributeFilter: ["open"] }); new MutationObserver(regarde).observe(document.body, { childList: true });
  });

  /* ---------- quitter, changer de site ---------- */
  window.atelierDepart = async () => {
    try { finTexte(); if (doc) range(); } catch (e) {}
    if (emporte) localStorage.removeItem("mep-brouillon");
    const b = localStorage.getItem("mep-brouillon");
    if (b) await window.ATELIER_DISQUE.ecrit("etat/brouillon.json", b); else await window.ATELIER_DISQUE.retire("etat/brouillon.json");
    await window.ATELIER_DISQUE.range();
    await atelierOuvre.depart().catch(() => {});      // un montage ou une retouche en cours : à l'abri aussi, dans le temps que l'appli laisse
  };
  window.atelierDemande = demande;
})();
