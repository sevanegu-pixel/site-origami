/* Origami Atelier : retoucher une image, monter des vidéos, dans une grande fenêtre de l'appli.
   « Retoucher » ouvre le Studio photo et « Monter », le Studio vidéo : ils sont de la maison (studio-photo.js, studio-video.js). Pour aller plus loin (calques, pinceaux, photos brutes, vidéos d'un format rare), deux logiciels libres tout faits,
   PhotoCraft et FilmCraft, déballés dans editeur/ateliers/ (voir ateliers/LISEZMOI.md) : rien ne vient du web, ils marchent sans connexion. Chacun vit dans un cadre.
   Ce fichier tend les fichiers à l'un ou à l'autre, reprend le travail et le range sur le site à côté de l'original, jamais à sa place.
   atelierOuvre("photo" ou "video" (les Studios), "retouche" (PhotoCraft) ou "montage" (FilmCraft), sources) ; une source : { nom, sorte, lis() → File, url (où la lire sans la charger en entier), media (déjà sur le site), pose(média) (où mettre le résultat) }. L'explorateur les fabrique : voir explorateur.js ; la page aussi : voir « depuis la page », à la fin. */
"use strict";
const { atelierOuvre, atelierMontage, atelierBoutons } = (() => {
  const PROGRAMMES = {
    photo: { nom: "Studio photo", craft: "retouche", monte: S => StudioPhoto.monte(S, AIDES) },
    video: { nom: "Studio vidéo", craft: "montage", monte: S => StudioVideo.monte(S, AIDES) },
    retouche: { dossier: "photocraft", nom: "PhotoCraft", titre: "Retoucher", poids: "35 Mo" },
    montage: { dossier: "filmcraft", nom: "FilmCraft", titre: "Monter", poids: "70 Mo" },
  };
  const LOURD = 40e6, MAC = /mac/i.test(navigator.platform), M = xpMedias;
  const attends = ms => new Promise(r => setTimeout(r, ms)), pair = n => Math.max(2, Math.round(n / 2) * 2);
  const raison = e => typeof e === "string" ? e : (e && (e.message || e.error)) || String(e);
  const duree_ = s => s < 60 ? `${Math.max(1, Math.round(s))} s` : `${Math.floor(s / 60)} min ${String(Math.round(s % 60)).padStart(2, "0")}`;
  const colle = s => s.replace(/« /g, "«\u00a0").replace(/ (?=[»:;?!])/g, "\u00a0");      // un guillemet, un point d'interrogation ne passent pas seuls à la ligne
  const nomFichier = s => String(s || "").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").trim().slice(0, 80) || "Sans nom";
  let seance = null;                  // ce qui est ouvert ; un seul atelier à la fois

  /* ---------- la fenêtre ---------- */
  const TRACES = { ferme: "M6 6l12 12M18 6 6 18", rogne: "M7 3v14h14M3 7h14v14", tout: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", coupe: "M6 6.500a2.500 2.500 0 1 0 0 .1M6 17.500a2.500 2.500 0 1 0 0 .1M8 8l12 9M8 16l12-9", retire: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", plus: "M12 5v14M5 12h14", montages: "M4 7h16v12H4zM7 4h10M9 11v4l4-2z" };
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRACES[n]}"/></svg>`;
  function panneau(titre) {           // par-dessus tout l'éditeur : ces programmes demandent de la place, et une fenêtre flottante se fermerait sans demander d'enregistrer
    const f = document.createElement("section"); f.className = "at-plein"; f.setAttribute("role", "dialog"); f.setAttribute("aria-label", titre);
    document.body.appendChild(f); return f;
  }
  function question(S, o) {           // o : { titre, corps, boutons: [[réponse, mot, "fort" ou "danger"]], prete(boite) } ; rend { r: réponse, …champs data-c }
    return new Promise(rends => {
      const v = S.D.createElement("div"); v.className = "at-dial"; v.innerHTML = `<form role="dialog" aria-modal="true" aria-label="${esc(o.titre)}"><h3>${esc(colle(o.titre))}</h3><div>${colle(o.corps || "")}</div><footer>${o.boutons.map(([r, mot, c]) => `<button type="button" data-r="${r}" class="${c || ""}">${esc(mot)}</button>`).join("")}</footer></form>`;
      const fin = r => { v.remove(); S.clavier(); const x = { r }; v.querySelectorAll("[data-c]").forEach(c => { x[c.dataset.c] = c.type === "checkbox" ? c.checked : c.value.trim(); }); rends(x); };
      v.onclick = ev => { const b = ev.target.closest("[data-r]"); if (b) fin(b.dataset.r); };
      v.onsubmit = ev => { ev.preventDefault(); const b = v.querySelector("footer .fort"); if (b && !b.disabled) fin(b.dataset.r); };
      v.onkeydown = ev => { if (ev.key === "Escape") { ev.preventDefault(); fin(""); } };
      S.R.appendChild(v); if (o.prete) o.prete(v, fin);
      const c = v.querySelector("input[type=text]") || v.querySelector(".fort") || v.querySelector("button"); c.focus(); if (c.select) c.select();
    });
  }

  async function atelierOuvre(genre, sources, repris) {      // repris : un montage gardé, à reprendre
    sources = sources || [];
    if (seance && seance.genre === genre && !repris) { seance.clavier(); if (sources.length) await seance.ajoute(sources); return seance; }
    if (seance && !(await seance.demandeFerme())) return null;
    const P = PROGRAMMES[genre], ici = !!P.monte, titre = ici ? P.nom : `${P.titre} · ${P.nom}`, R0 = panneau(titre);      // ici : un studio de la maison, sans cadre
    const D = R0.ownerDocument, R = D.createElement("div"); R.className = "at"; R.tabIndex = -1; R0.appendChild(R);
    R.innerHTML = `<header><b></b><span class="at-gestes"></span><span class="at-dit" role="status"></span><button class="at-garde fort" disabled></button><button class="at-ferme" title="Fermer ${P.nom}">${ic("ferme")}<span>Fermer</span></button></header>
      <div class="at-scene">${ici ? "" : `<iframe title="${P.nom}" allow="fullscreen; clipboard-read; clipboard-write"></iframe>`}<div class="at-attend"><p>${P.nom} s'ouvre…</p><i></i>${ici ? "" : `<small>La première fois, il se charge (${P.poids}).</small>`}</div></div>`;
    const q = s => R.querySelector(s), cadre = q("iframe"), V = D.defaultView || window;
    const S = seance = {
      genre, R, D, q, cadre, prog: P, ici, w: () => cadre && cadre.contentWindow, garde: 0, touche: 0, tire: 0, occupe: false, fini: false,
      clavier() { const w = S.w(), c = w && w.document && w.document.querySelector("canvas"); if (w) w.focus(); if (c) c.focus({ preventScroll: true }); },
      dit(t, ms, geste) {             // un mot dans la barre du haut
        clearTimeout(S.minuteur); const e = q(".at-dit"); e.innerHTML = t ? `<span>${esc(colle(t))}</span>${geste ? `<button>${esc(geste[0])}</button>` : ""}` : ""; if (geste) e.querySelector("button").onclick = geste[1];
        if (ms) S.minuteur = setTimeout(() => S.dit(""), ms);
      },
      attente(t, part, arret) {       // le programme attend, sous un voile, qu'un travail soit fini ; part : de 0 à 1
        const a = q(".at-attend"); a.hidden = !t; S.occupe = !!t; if (!t) return;
        if (!a.querySelector("b") || !a.querySelector("button") !== !arret) { a.classList.add("dessus"); a.innerHTML = `<p></p><i><b></b></i>${arret ? `<button>Arrêter</button>` : ""}`; }      // ensuite, seuls le mot et la barre changent : refait à chaque image, le bouton ne se laisserait pas cliquer
        a.querySelector("p").textContent = t; const i = a.querySelector("i"); i.className = part == null ? "" : "part"; i.firstElementChild.style.width = Math.round((part || 0) * 100) + "%"; if (arret) a.querySelector("button").onclick = arret;
      },
      async meurt() {                 // le programme s'est arrêté net (mémoire pleine, défaut) : il ne répondra plus
        if (S.mort || S.fini) return; S.mort = true; if (!S.ouvert) return;      // en démarrant, c'est « charge » qui s'en occupe
        if (!ici) adoucis(S);
        S.attente(""); const v = q(".at-dial"); if (v) v.remove();
        const { r } = await question(S, { titre: `${P.nom} s'est arrêté`, corps: `<p>${ici ? "La carte graphique n'a plus répondu. Rien n'est perdu : rouvrir reprend là où on en était." : genre === "retouche" ? "Ce qui n'était pas encore enregistré est perdu. L'original, lui, n'a pas bougé." : "Ce qui n'était pas encore gardé est perdu. Les vidéos d'origine, elles, n'ont pas bougé."}</p>`, boutons: [["", "Fermer"], ["rouvre", "Rouvrir", "fort"]] });
        const suite = S.reprise ? S.reprise() : [sources], pose = S.pose; S.ferme(); if (r) atelierOuvre(genre, ...suite).then(s => { if (s && pose) s.pose = pose; });
      },
      async demandeFerme() {          // rend vrai si l'atelier s'est fermé
        if (S.occupe) { S.dit("Un travail est en cours", 4000); return false; }
        if (S.change()) {
          const image = !/^(montage|video)$/.test(genre), { r } = await question(S, { titre: image ? "Fermer sans enregistrer ?" : "Garder ce montage ?", corps: `<p>${image ? "La retouche n'est pas encore enregistrée. L'original, lui, n'a pas bougé." : "Il n'est pas encore gardé. Gardé sur cet ordinateur, il se reprend plus tard : « Fichiers », puis « Reprendre le montage »."}</p>`, boutons: [["jette", image ? "Fermer sans enregistrer" : "Ne pas garder"], ["", "Rester"], ["garde", image ? "Enregistrer" : "Garder et fermer", "fort"]] });
          if (r === "garde" ? !(await (image ? S.enregistre() : S.gardeMontage())) || ici && S.change() : r !== "jette") return false;      // plusieurs images ouvertes dans le studio : il reste ouvert tant qu'une attend encore
          if (r === "jette" && S.oublie) S.oublie();
        }
        S.ferme(); return true;
      },
      ferme() {
        if (S.fini) return; S.fini = true; if (seance === S) seance = null; (S.adieux || []).forEach(f => f()); if (cadre) cadre.src = "about:blank"; R0.remove();
        document.body.classList.remove("at-choix");
      },
      adieux: [], change: () => false,
    };
    q("header b").textContent = titre; q(".at-ferme").onclick = () => S.demandeFerme(); q(".at-garde").onclick = () => S.enregistre();
    ["keydown", "keyup", "keypress", "paste", "copy", "cut"].forEach(n => R.addEventListener(n, ev => ev.stopPropagation()));      // les raccourcis de la page n'entendent rien d'ici
    try {
      if (ici) P.monte(S); else if (genre === "retouche") retouche(S); else montage(S, V);
      await S.demarre(sources, repris); S.ouvert = true; if (S.mort) { S.mort = false; S.meurt(); } } catch (e) { if (!S.fini) rate(S, e, sources, () => { S.ferme(); atelierOuvre(genre, sources, repris); }); }
    return S;
  }
  function rate(S, e, sources, refait) {
    S.attente(""); if (S.cadre) S.cadre.style.visibility = "hidden"; question(S, { titre: `${S.prog.nom} ne démarre pas`, corps: `<p>${esc(raison(e))}</p>`, boutons: [["", "Fermer"]].concat(S.ici ? [["craft", "Ouvrir " + PROGRAMMES[S.prog.craft].nom]] : [], [["refait", "Réessayer", "fort"]]) }).then(({ r }) => { if (r === "craft") { S.ferme(); atelierOuvre(S.prog.craft, sources || []); } else if (r) refait(); else S.ferme(); });
  }
  /* Ils dessinent avec la carte graphique, par la voie la plus moderne (WebGPU) quand il y en a une. S'ils s'arrêtent, ils reprennent par l'autre (WebGL), et la gardent un mois. */
  const DOUX = "mep-ateliers-doux", doux = S => { try { return Date.now() - (JSON.parse(localStorage.getItem(DOUX)) || {})[S.genre] < 30 * 864e5; } catch (e) { return false; } };
  const adoucis = S => { try { localStorage.setItem(DOUX, JSON.stringify(Object.assign({}, JSON.parse(localStorage.getItem(DOUX)), { [S.genre]: Date.now() }))); } catch (e) {} };
  async function charge(S, page, pret) {      // ouvre le programme dans son cadre, et attend qu'il soit prêt
    const webgl = page + (page ? "&" : "?") + "webgl", d = doux(S);
    try { await charge_(S, d ? webgl : page, pret); } catch (e) { if (!S.mort || S.fini || d) throw e; S.mort = false; adoucis(S); await charge_(S, webgl, pret); }
  }
  function charge_(S, page, pret) {
    return new Promise((ok, non) => {
      const t0 = Date.now(); let guet = 0;
      S.cadre.onload = () => { if (S.fini || !/\/ateliers\//.test(S.w().location.href)) return; branche(S); if (S.surCharge) S.surCharge(S.w()); };      // peut venir deux fois : FilmCraft se recharge s'il ne peut pas se servir de la carte graphique
      S.cadre.src = new URL(`ateliers/${S.prog.dossier}/atelier.html${page}`, location.href).href;
      guet = setInterval(() => {
        if (S.fini) { clearInterval(guet); return; }
        let p = ""; try { p = pret(S.w()); } catch (e) { p = ""; }
        if (/wgpu|webgpu|webgl|stopped|failed to start/i.test(p)) S.mort = true;      // ce qu'il en dit lui-même, en anglais
        if (S.mort) p = "Il a besoin de la carte graphique, et n'arrive pas à s'en servir ici. Fermer d'autres applis, puis réessayer.";
        if (p === true) { clearInterval(guet); ok(); } else if (typeof p === "string" && p) { clearInterval(guet); non(new Error(p)); }
        else if (Date.now() - t0 > 180000) { clearInterval(guet); non(new Error("Il met trop de temps à se charger : la connexion est peut-être coupée.")); }
      }, 120);
    });
  }
  function branche(S) {
    const w = S.w(); let d = null;
    const note = ev => { if (ev.isTrusted) S.touche = Date.now(); }, erreur = w.console.error;
    w.console.error = function (...a) { if (/\bpanicked at\b/.test(a.join(" "))) S.meurt(); return erreur.apply(this, a); };      // le dernier mot d'un programme Rust qui s'arrête
    w.addEventListener("keydown", note, true); w.addEventListener("pointerdown", ev => { note(ev); d = ev.isTrusted ? [ev.clientX, ev.clientY] : null; }, true);
    w.addEventListener("pointermove", ev => { if (d && ev.buttons && Math.hypot(ev.clientX - d[0], ev.clientY - d[1]) > 4) { S.tire = Date.now(); d = null; } }, true);      // un vrai geste, tiré
    // Les raccourcis ⌘ du programme (⌘Z, ⌘A, ⌘0…) lui suffisent : sans cela, les menus de l'appli Mac les entendraient aussi et changeraient la page dessous.
    w.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && !/^[cvxqhw]$/i.test(ev.key)) ev.preventDefault(); });
  }
  const espere = async (vrai, ms) => { for (let t = 0; t < ms; t += 50) { if (vrai()) return true; await attends(50); } return vrai(); };      // compte les tours, pas l'horloge : un gros calcul qui bloque la page ne fait pas passer l'heure

  /* ---------- ranger le résultat à côté de l'original ---------- */
  function nomLibre(titre, quoi) {    // « Affiche (retouche) », puis « (retouche 2) »…
    const base = titre.replace(/ \((retouche|montage)( \d+)?\)$/, ""), pris = new Set(M.medias().map(m => m.titre));
    for (let n = 1; ; n++) { const t = `${base} (${quoi}${n > 1 ? " " + n : ""})`; if (!pris.has(t)) return t; }
  }
  async function range(S, blob, nom, ext, origine, plus) {      // rend la clé du nouveau média, ou rien ; plus : ce que sa fiche garde en plus (la recette du Studio photo)
    if (!M.peut()) { if ((await question(S, { titre: "Relier l'appli au site", corps: "<p>Pour mettre un fichier sur le site, l'appli a besoin de sa clé (une fois par an). Vous pouvez aussi le garder sur l'ordinateur.</p>", boutons: [["", "Annuler"], ["relie", "Relier…", "fort"]] })).r) relier(false); return null; }
    const m = origine && M.media(origine.k), f = m ? m.f : {}, fiche = { nom, dossier: m && m.dossier || undefined, alt: f.alt, credit: f.credit, mots: f.mots, ...plus };
    Object.keys(fiche).forEach(k => { if (fiche[k] == null) delete fiche[k]; });
    const r = await M.importe([{ fichier: new File([blob], `${nomFichier(nom)}.${ext}`, { type: blob.type }), fiche }], { suivi: s => S.attente("Envoi vers le site…", s.part) });
    if (!r.cles.length) throw new Error(r.rates[0] ? r.rates[0].raison : "le site ne l'a pas pris");
    return r.cles[0];
  }
  function surOrdi(S, blob, nom) {    // un téléchargement : dans l'appli Mac, le fichier arrive dans « Téléchargements »
    const a = S.D.createElement("a"), u = URL.createObjectURL(blob); a.href = u; a.download = nom; S.R.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  const montre = k => { const i = xpOuvre.instance(); if (i && i.montre) i.montre(k); };
  function voir(S, k) { return ["Voir dans « Fichiers »", async () => { if (await S.demandeFerme()) { await xpOuvre(); montre(k); } }]; }
  async function garde_(S, k, mot, pose) {      // le résultat est sur le site : il prend sa place sur la page si l'on en vient, et le mot du haut le dit
    S.dernierNe = k; montre(k); const page = pose && await pose(M.media(k)).catch(e => { console.warn("atelier", e); return false; });
    S.dit(page ? mot + ", et posée sur la page" : mot, 0, page ? ["Revenir à la page", () => S.demandeFerme()] : voir(S, k));
  }
  async function cherche(S, titre, corps, sites, accept) {      // d'autres fichiers, de l'ordinateur ou du site, pour l'atelier ouvert
    const { r } = await question(S, { titre, corps: `<p>${corps}</p>`, boutons: [["", "Annuler"], ["ordi", "De l'ordinateur…"], ...sites] });
    if (r === "ordi") { const i = S.D.createElement("input"); i.type = "file"; i.multiple = true; i.accept = accept; i.onchange = () => { const l = [...i.files].map(deFichier); if (l.length) S.ajoute(l); }; i.click(); }
    else if (r) { document.body.classList.add("at-choix"); const fin = () => document.body.classList.remove("at-choix"); xpOuvre({ choisir: { sorte: r, plusieurs: true, suite: ms => { fin(); S.ajoute(ms.map(deMedia)); }, annule: fin } }); }      // la fenêtre « Fichiers » passe devant, le temps de choisir
  }
  const copies = l => { const vus = {}; return l.map(s => { const n = nomFichier(s); vus[n] = (vus[n] || 0) + 1; return vus[n] > 1 ? `${n} ${vus[n]}` : n; }); };      // deux fichiers ouverts ensemble ne portent jamais le même nom

  /* ---------- les Studios (studio-photo.js, studio-video.js) se servent de ce qui précède ---------- */
  const LISIBLES = "image/*,.psd,.psb,.xcf,.kra,.ora,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2,.tga,.exr,.hdr,.pcraft";
  const AIDES = {
    question, range, surOrdi, nomLibre, nomFichier, garde: garde_, cherche, raison, LISIBLES, deMedia: m => deMedia(m), deFichier: f => deFichier(f),
    async craft(S, x) {               // l'image passe dans PhotoCraft telle qu'on la voit ; ses réglages restent ici, sur l'original
      let s = x.s; if (x.img && Object.keys(x.r).length) { S.attente("L'image se prépare…"); const b = await S.sors(x, { type: "image/png" }); s = Object.assign({}, s, { lis: async () => new File([b], nomFichier(x.nom) + ".png", { type: "image/png" }) }); S.attente(""); }
      S.ferme(); return atelierOuvre("retouche", [s]);
    },
    LOURD, duree: duree_, filmcraft: (S, l) => atelierOuvre("montage", l), montages: (S, garde) => montagesGardes(S, garde), cleDe: s => cleDe(s), noteSortie: (k, id) => noteSortie(k, id), debitDe: (...a) => debitDe(...a), get QUALITES() { return QUALITES; }, get RESERVE() { return RESERVE; },
  };

  /* ---------- PhotoCraft : les images ---------- */
  function retouche(S) {
    const recus = [], ouverts = new Map(); let aDonner = null, aPrendre = false, neuf = 0;      // ouverts : le nom d'un document → sa source
    try {                             // en français, et un raccourci à nous pour lui demander l'image
      const c = "photocraft.preferences", p = JSON.parse(localStorage.getItem(c) || "{}"); p.interface = Object.assign({ language: "fr" }, p.interface); p.shortcuts = Object.assign({}, p.shortcuts, { "file.export.quickExportAsPng": "Cmd+Alt+Shift+F9" }); localStorage.setItem(c, JSON.stringify(p));
    } catch (e) {}
    S.q(".at-garde").textContent = "Enregistrer sur le site";
    S.q(".at-gestes").innerHTML = `<button data-a="ouvre" title="Ouvrir une autre image, à côté de celle-ci">${ic("plus")}<span>Ouvrir…</span></button><button data-a="rogne" title="Tirer les bords, puis Entrée (touche C)">${ic("rogne")}<span>Rogner</span></button><button data-a="tout" title="Voir l'image en entier (⌘0)">${ic("tout")}<span>Voir en entier</span></button>`;
    S.q(".at-ferme").insertAdjacentHTML("beforebegin", `<button class="at-ordi" disabled title="Une copie en png, dans « Téléchargements »">Garder sur l'ordinateur</button>`);
    const toile = () => S.w().document.querySelector("#photocraft_canvas"), cmd = o => Object.assign(MAC ? { metaKey: true } : { ctrlKey: true }, o);
    const touche = (key, code, o) => { const w = S.w(), t = toile(); t.focus({ preventScroll: true }); const envoie = (n, x) => t.dispatchEvent(new w.KeyboardEvent(n, Object.assign({ bubbles: true, cancelable: true }, x))); envoie("keydown", Object.assign({ key, code }, o)); envoie("keyup", Object.assign({ key, code }, o)); envoie("keyup", { key: "Shift", code: "ShiftLeft" }); };      // le dernier relâche ⌘, ⌥ et ⇧ : il les croirait encore tenues
    S.touches = touche;
    const G = { rogne: () => touche("c", "KeyC", {}), tout: () => touche("0", "Digit0", cmd()) };
    S.q(".at-gestes").onclick = ev => { const b = ev.target.closest("[data-a]"); if (!b || S.occupe) return; if (b.dataset.a === "ouvre") cherche(S, "Ouvrir une image", "Elle s'ouvre dans PhotoCraft, à côté de celles qui y sont déjà.", [["image", "Une image du site", "fort"]], LISIBLES); else { G[b.dataset.a](); S.clavier(); } };
    S.annule = () => touche("z", "KeyZ", cmd()); S.refait = () => touche("z", "KeyZ", cmd({ shiftKey: true }));
    S.surCharge = w => {
      w.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && !ev.shiftKey && !ev.altKey && /^s$/i.test(ev.key)) { ev.preventDefault(); ev.stopImmediatePropagation(); S.enregistre(); } }, true);      // ⌘S : le même bouton. « Fichier > Enregistrer sous » garde, lui, l'image et ses calques sur l'ordinateur
      const clicA = w.HTMLAnchorElement.prototype.click, clicI = w.HTMLInputElement.prototype.click, cree = w.URL.createObjectURL; let dernier = null;
      w.URL.createObjectURL = function (b) { dernier = b; return cree.call(w.URL, b); };
      w.HTMLAnchorElement.prototype.click = function () {      // son export est un téléchargement : on le prend quand c'est nous qui l'avons demandé
        if (!this.download || !/^blob:/.test(this.href) || !aPrendre) return clicA.call(this);
        recus.push({ nom: this.download, b: new Blob([dernier], { type: dernier.type || "image/png" }) });
      };
      w.HTMLInputElement.prototype.click = function () { if (this.type === "file" && aDonner) return; return clicI.call(this); };      // « Fichier > Ouvrir » : la fenêtre de choix ne s'ouvre pas, on y répond nous-mêmes
      new w.MutationObserver(() => {
        const i = w.document.querySelector("#rfd-input"); if (!i || !aDonner) return;
        const l = aDonner, dt = new w.DataTransfer(); aDonner = null; l.forEach(x => dt.items.add(new w.File([x.blob], x.nom, { type: x.blob.type }))); i.files = dt.files; i.dispatchEvent(new w.Event("change", { bubbles: true }));
      }).observe(w.document.body, { childList: true });
    };
    S.change = () => {
      if (!S.touche || S.touche <= S.garde) return false;
      if (S.tire > S.garde) return true;      // un recadrage tiré, pas encore validé : pour PhotoCraft, rien n'a changé
      try { const w = S.w(), e = new w.Event("beforeunload", { cancelable: true }); w.dispatchEvent(e); return e.defaultPrevented; } catch (e) { return false; }
    };
    S.demarre = async sources => {
      await charge(S, "", w => {
        const d = w.document, arret = d.querySelector("#photocraft_stopped"), arrive = d.querySelector("#photocraft_loading");
        if (arret && !arret.hidden) return arret.textContent.trim(); if (arrive && /failed to start/.test(arrive.textContent)) return arrive.textContent.trim();
        return !!d.querySelector("#photocraft_canvas") && !arrive;
      });
      await attends(150); S.attente(""); S.q(".at-garde").disabled = S.q(".at-ordi").disabled = false; if (sources.length) await S.ajoute(sources); S.clavier();      // sans image, il s'ouvre vide : « Fichier > Nouveau » y dessine à partir de rien
    };
    async function lisible(f) {       // PhotoCraft ne lit pas l'avif : il le reçoit en png
      if (!/^(avif|jfif|jpe)$/.test(M.extDe(f.name))) return f;
      const i = await createImageBitmap(f), c = S.D.createElement("canvas"); c.width = i.width; c.height = i.height; c.getContext("2d").drawImage(i, 0, 0);
      return new File([await new Promise(r => c.toBlob(r, "image/png"))], f.name.replace(/\.\w+$/, ".png"), { type: "image/png" });
    }
    S.ajoute = async sources => {
      S.attente(sources.length > 1 ? "Les images arrivent…" : "L'image arrive…");
      try {
        const l = [], noms = copies(sources.map(s => s.nom));
        for (let i = 0; i < sources.length; i++) { const s = sources[i], f = await lisible(await s.lis()); let n = noms[i]; while (ouverts.has(n)) n = `${noms[i]} ${++neuf + 1}`; ouverts.set(n, s); l.push({ nom: `${n}.${M.extDe(f.name) || "png"}`, blob: f }); }
        aDonner = l; touche("o", "KeyO", cmd());
        if (!(await espere(() => !aDonner || S.mort, 6000)) || S.mort) { aDonner = null; vivant(); throw new Error("PhotoCraft n'a pas ouvert l'image"); }
        await attends(400); S.touche = S.tire = 0;
      } catch (e) { S.dit("L'image ne s'ouvre pas : " + raison(e), 9000); } finally { S.attente(""); S.clavier(); }
    };
    const passent = async (vrai, n) => {      // attend, au plus, que n images de l'écran passent chez lui : il traite un raccourci à l'image suivante, et un gros calcul la fait durer
      const w = S.w(); for (let i = 0; i < n && !vrai(); i++) await new Promise(r => { w.requestAnimationFrame(r); setTimeout(r, 400); }); return vrai();
    };
    const vivant = () => { if (S.mort) throw new Error("PhotoCraft s'est arrêté"); };
    async function rend() {           // l'image telle qu'elle est, en png. PhotoCraft n'exporte rien tant qu'un texte ou un recadrage attend sa validation : on le valide pour elle
      const prise = () => recus.length > 0; recus.length = 0; aPrendre = true;
      try {
        for (const valide of [null, cmd(), {}]) {
          if (valide) { touche("Enter", "Enter", valide); await passent(prise, 12); }
          if (!prise()) touche("F9", "F9", cmd({ altKey: true, shiftKey: true }));
          if (await passent(prise, 40)) return recus.pop(); vivant();
        }
      } finally { aPrendre = false; }
      throw new Error("rien n'est sorti de PhotoCraft. Ouvrir une image, ou terminer le geste en cours (Entrée), puis réessayer");
    }
    S.rend = rend;
    const source = nom => ouverts.get(nom.replace(/\.\w+$/, "")) || null, titre = (nom, s) => nomLibre(s ? s.nom : nom.replace(/\.\w+$/, ""), "retouche");
    S.enregistre = async () => {
      if (S.occupe) return null; S.attente("PhotoCraft prépare l'image…"); let k = null;
      try {
        const { nom, b } = await rend(), s = source(nom); k = await range(S, b, titre(nom, s), "png", s && s.media);
        if (k) { S.garde = Date.now(); await garde_(S, k, s && s.media ? "Enregistrée à côté de l'original" : "Enregistrée sur le site", s && s.pose); }
      } catch (e) { S.dit("Pas enregistrée : " + raison(e), 12000); }
      S.attente(""); S.clavier(); return k;
    };
    S.abrite = async () => {          // l'appli se ferme sans qu'on ait enregistré (voir depart)
      const { nom, b } = await rend(), c = `travail/retouches/${nomFichier(titre(nom, source(nom)))} ${new Date().toLocaleString("sv").slice(0, 16).replace(":", "h")}.png`; await DISQUE.ecrit(c, b); return c;
    };
    S.q(".at-ordi").onclick = async () => {
      if (S.occupe) return; S.attente("PhotoCraft prépare l'image…");
      try { const { nom, b } = await rend(), s = source(nom); surOrdi(S, b, nomFichier(titre(nom, s)) + ".png"); S.garde = Date.now(); S.dit("Une copie est dans « Téléchargements »", 8000); } catch (e) { S.dit("Pas enregistrée : " + raison(e), 12000); }
      S.attente(""); S.clavier();
    };
  }

  /* ---------- FilmCraft : les vidéos ---------- */
  const CADRES = [["", "Cadre : comme la vidéo"], ["1.7778", "Large, 16:9"], ["1", "Carré"], ["0.8", "Portrait, 4:5"], ["0.5625", "Vertical, 9:16"]];
  const QUALITES = { legere: ["Légère", 0.05], normale: ["Normale", 0.085], belle: ["Belle", 0.15] }, debitDe = (l, h, ips, bpp) => bpp * l * h * (Math.min(ips, 30) + Math.max(0, ips - 30) * 0.4);      // au-delà de 30 images par seconde, chacune demande moins
  const INUTILES = ["Source", "AudioClipMixer", "Metadata", "AudioMeters", "MediaBrowser", "Libraries", "Info", "Markers", "History", "EssentialGraphics", "Text"];      // les panneaux d'un grand montage, fermés à l'ouverture ; « Fenêtre » les rouvre
  function montage(S, V) {
    const recus = new Map(); let pret = false, sale = false, premiere = null, taille0 = null, rang = 0, garde = null, attendProjet = null;      // premiere : la source qui donne son nom au film ; garde : le montage gardé (voir plus bas)
    const sources_ = new Map();       // le nom du fichier dans FilmCraft → sa source
    const F = () => S.w().filmcraft, x = async (c, a) => { try { return await F().execute(c, a || {}); } catch (e) { throw new Error(raison(e)); } }, ui = (c, a) => F().request(c, a || {}).catch(() => null);
    S.x = x;
    S.q(".at-garde").textContent = "Enregistrer la vidéo…";
    S.q(".at-gestes").innerHTML = `<button data-a="coupe" title="Coupe la vidéo là où est le curseur (⌘K)">${ic("coupe")}<span>Couper ici</span></button><button data-a="retire" title="Retire le morceau choisi, et referme le trou">${ic("retire")}<span>Retirer le morceau</span></button><button data-a="ajoute" title="Ajouter une vidéo, une image ou un son au montage">${ic("plus")}<span>Ajouter…</span></button><button data-a="montages" title="Les montages gardés sur cet ordinateur">${ic("montages")}<span>Montages…</span></button>
      <select data-a="cadre" title="La forme de la vidéo. L'image se place ensuite à la main, en la glissant">${CADRES.map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select>`;
    const message = e => {
      const d = e.data; if (S.fini || e.source !== S.w() || !d || typeof d.type !== "string") return;
      if (d.type === "filmcraft:ready") pret = true; else if (d.type === "filmcraft:failed") pret = String(d.error || d.message || "FilmCraft s'est arrêté");
      else if (d.type === "filmcraft:dirty") sale = d.dirty;
      else if (d.type === "filmcraft:save") {
        if (recus.has(d.name)) recus.get(d.name)(new Uint8Array(d.bytes)); else if (!/\.fcproj$/i.test(d.name)) surOrdi(S, new Blob([d.bytes]), d.name);
        else { const t = new TextDecoder().decode(d.bytes); if (attendProjet) attendProjet(t); else gardeMontage(t).then(ok => S.dit(ok ? "Le montage est gardé sur cet ordinateur" : "Le montage n'a pas pu être gardé : " + S.rate, 8000)); }      // ⌘S dans FilmCraft
      }
    };
    V.addEventListener("message", message); S.adieux.push(() => V.removeEventListener("message", message));
    S.change = () => sale && S.touche > S.garde;
    S.annule = () => x("edit.undo").catch(() => {}); S.refait = () => x("edit.redo").catch(() => {});

    const film = async () => { try { return await x("sequence.inspect"); } catch (e) { return null; } }, morceaux = s => s.video.flatMap(t => t.items);
    S.film = film; S.reprise = () => garde ? [[], garde] : [premiere ? [...sources_.values()] : []];
    S.demarre = async (sources, repris) => {
      await charge(S, "?host=parent", () => pret);
      await Promise.all(INUTILES.map(panel => ui("ui.panel.close", { panel }))); await x("prefs.set", { key: "media.defaultMediaScaling", value: "setToFrameSize" }).catch(() => {});      // une vidéo d'une autre taille s'ajuste au cadre
      S.attente(""); if (repris) await reprend(repris); else if (sources.length) await S.ajoute(sources); else S.clavier();
      const guet = setInterval(async () => {      // « Exporter », dans FilmCraft, ne sait pas faire de mp4 ici : il ouvre notre fenêtre
        if (S.fini) { clearInterval(guet); return; } if (S.occupe || S.q(".at-dial") || !S.q(".at-garde") || S.q(".at-garde").disabled) return;
        const i = await ui("ui.inspect"); if (i && i.ui && (/^export$/i.test(i.ui.mode) || (i.ui.export && i.ui.export.quickOpen)) && !S.q(".at-dial")) { await ui("ui.set", { mode: "Edit", export: { quickOpen: false } }); S.enregistre(); }
      }, 700); S.adieux.push(() => clearInterval(guet));
    };
    async function donne(sources) {   // tend les fichiers à FilmCraft ; il les lit où ils sont, sans les recopier : même un très gros passe
      const w = S.w(), l = [], noms = copies(sources.map(s => s.nom));
      for (let i = 0; i < sources.length; i++) { const s = sources[i], f = await s.lis(), e = M.extDe(f.name) || "mp4"; let n = `${noms[i]}.${e}`; while ([...sources_.keys()].some(k => k.toLowerCase() === n.toLowerCase())) n = `${noms[i]} ${++rang + 1}.${e}`; sources_.set(n, s); l.push(new w.File([f], n, { type: f.type })); }
      const r = await F().importFiles(l); if (!r.items.length) throw new Error(r.errors.map(raison)[0] || "format inconnu"); return r;
    }
    S.ajoute = async sources => {
      S.attente(sources.length > 1 ? "Les fichiers arrivent…" : "Le fichier arrive…");
      try {
        const s0 = await film(), ordre = s0 ? sources : sources.slice().sort((a, b) => (b.sorte === "video") - (a.sorte === "video")), sons = ordre.filter(s => s.sorte === "son"), vus = ordre.filter(s => s.sorte !== "son");      // la première vidéo donne au film sa taille et sa cadence
        const erreurs = [];
        if (vus.length) {
          const r = await donne(vus); erreurs.push(...r.errors);
          if (!s0) { const n = await x("file.newSequenceFromClip", { items: r.items }); premiere = premiere || vus[0]; await x("timeline.select", { clips: n.clips.slice(0, 1) }).catch(() => {}); const s = await film(); taille0 = [s.settings.width, s.settings.height]; }
          else await x("timeline.place", { items: r.items, track: "V1", frame: s0.durationFrames });
        }
        if (sons.length) { const r = await donne(sons); erreurs.push(...r.errors); if (await film()) for (const item of r.items) await x("timeline.place", { item, frame: 0, video: false, audioTrack: "new" }); else { await x("file.newSequenceFromClip", { items: r.items }); premiere = premiere || sons[0]; } }
        S.q(".at-garde").disabled = false; S.touche = S.touche || 0;
        S.dit(erreurs.length ? "Un fichier n'a pas pu s'ouvrir : " + raison(erreurs[0]) : s0 ? (vus.length ? "Ajouté à la fin du film" : "Le son est ajouté au début du film") : "", 7000);
        if (s0) S.touche = Date.now(); else { await projet(); sale = false; }
      } catch (e) { S.dit("Ce fichier ne s'ouvre pas : " + raison(e), 10000); } finally { S.attente(""); S.clavier(); }
    };
    const G = {
      coupe: () => x("sequence.addEdit").catch(() => S.dit("Placer d'abord le curseur sur la vidéo", 5000)),
      retire: () => x("edit.rippleDelete").then(async () => { const s = await film(), { frame } = await x("playhead.step", { frames: 0 }); if (s && s.durationFrames && frame >= s.durationFrames) await x("playhead.set", { frame: s.durationFrames - 1 }); }).catch(() => S.dit("Choisir d'abord un morceau, dans la ligne de temps", 5000)),      // le curseur reste sur une image du film
      async ajoute() {
        await cherche(S, "Ajouter au montage", "Une vidéo ou une image se place à la fin du film, un son au début.", [["image", "Une image du site"], ["son", "Un son du site"], ["video", "Une vidéo du site", "fort"]], "video/*,image/*,audio/*");
      },
      montages: () => montagesGardes(S, garde),
    };
    S.q(".at-gestes").onclick = async ev => {
      const b = ev.target.closest("button[data-a]"), a = b && b.dataset.a; if (!b || S.occupe) return;
      if (/^(ajoute|montages)$/.test(a)) G[a](); else if (!S.q(".at-garde").disabled) { await G[a](); S.clavier(); }
    };
    S.recadre = async rapport => {    // la plus grande image de cette forme qui tient dans la vidéo, sans jamais l'agrandir
      const s = await film(); if (!s || !taille0) return;
      let [l, h] = taille0; if (rapport) { if (l / h > rapport) l = h * rapport; else h = l / rapport; }
      await x("sequence.settings", { width: pair(l), height: pair(h) }); await x(rapport ? "clip.fillFrame" : "clip.fitToFrame", { clips: morceaux(s).map(c => c.clip) });
      S.touche = Date.now(); if (!rapport) return;
      const clip = (morceaux(s).find(c => s.selection.includes(c.clip)) || morceaux(s)[0] || {}).clip;      // le cadre de l'image s'affiche : elle se glisse à la souris
      if (clip != null) { await x("timeline.select", { clips: [clip] }); await x("effects.select", { clip, effect: "motion" }); S.dit("Pour choisir ce qu'on voit, glisser l'image du film. Un double-clic prend celle d'un autre morceau.", 12000); }
    };
    S.q("select[data-a]").onchange = ev => S.recadre(+ev.target.value || 0).catch(e => S.dit("Le cadre ne change pas : " + raison(e), 8000)).then(S.clavier);

    /* ----- sortir la vidéo ----- */
    const images = s => s.settings.frame_rate.num / s.settings.frame_rate.den;
    async function panneauSortie(s) {
      const L = s.settings.width, H = s.settings.height, ips = images(s), d = s.durationFrames / ips, petit = Math.min(L, H), muet = !s.audio.some(t => t.items.length && !t.muted);
      const tailles = [[1, `D'origine (${L} × ${H})`]].concat([1080, 720, 540, 360].filter(p => p < petit).map(p => [p / petit, `${pair(L * p / petit)} × ${pair(H * p / petit)}`])), octets = (t, q, son) => (debitDe(L * t, H * t, ips, QUALITES[q][1]) + (son ? 160e3 : 0)) * d / 8;
      let t0 = 1, q0 = "normale"; for (const [t] of tailles) { t0 = t; if (octets(t, "normale", !muet) < LOURD * 0.9) break; } if (octets(t0, "normale", !muet) > LOURD * 0.9) q0 = "legere";      // ce qui tient dans la limite du site est choisi d'avance
      const nom = nomLibre(premiere ? premiere.nom : "Film", "montage");
      return question(S, {
        titre: "Enregistrer la vidéo", corps: `<label>Nom<input type="text" data-c="nom" value="${esc(nom)}" maxlength="120"></label>
          <label>Taille<select data-c="taille">${tailles.map(([t, l]) => `<option value="${t}"${t === t0 ? " selected" : ""}>${l}</option>`).join("")}</select></label>
          <label>Qualité<select data-c="qualite">${Object.keys(QUALITES).map(q => `<option value="${q}"${q === q0 ? " selected" : ""}>${QUALITES[q][0]}</option>`).join("")}</select></label>
          <label class="at-case"><input type="checkbox" data-c="son"${muet ? " disabled" : " checked"}>Garder le son</label>
          <p class="at-poids"></p>`,
        boutons: [["", "Annuler"], ["ordi", "Garder sur l'ordinateur"], ["site", "Enregistrer sur le site", "fort"]],
        prete: v => { const c = n => v.querySelector(`[data-c=${n}]`), calcule = () => { const o = octets(+c("taille").value, c("qualite").value, c("son").checked), trop = o > LOURD; v.querySelector(".at-poids").textContent = `${duree_(d)} de film, environ ${M.taille(o)}.` + (trop ? " Le site prend 40 Mo au plus : choisir une taille ou une qualité plus petite, ou garder la vidéo sur l'ordinateur." : ""); v.querySelector(".at-poids").classList.toggle("trop", trop); v.querySelector("[data-r=site]").disabled = trop; }; v.addEventListener("change", calcule); calcule(); },
      });
    }
    async function sors(s, o) {       // FilmCraft rend le film par tranches d'images, l'encodeur de l'ordinateur en fait un mp4 ; rend un Blob
      const { num, den } = s.settings.frame_rate, L = pair(s.settings.width * o.taille), H = pair(s.settings.height * o.taille), total = s.durationFrames, tranche = Math.max(24, Math.min(240, Math.round(64e6 / (0.45 * L * H)))), t0 = Date.now(), n0 = ++rang;
      const arret = { oui: false }, stoppe = () => { if (S.mort) throw new Error("FilmCraft s'est arrêté"); if (arret.oui) throw Object.assign(new Error("arrêté"), { arrete: true }); }; let faites = 0, travail = null;
      const dis = part => { const e = (Date.now() - t0) / 1000, reste = part > 0.04 ? e / part - e : 0; S.attente(reste > 1 ? `La vidéo se fabrique… encore ${duree_(reste)}` : "La vidéo se fabrique…", part, () => { arret.oui = true; if (travail) x("jobs.cancel", { job: travail }).catch(() => {}); }); };
      const rends = async (args, nom, suivi) => {      // un export de FilmCraft : ses octets arrivent par message
        let octets = null; recus.set(nom, u => { octets = u; });
        try {
          travail = (await x("file.exportMedia", Object.assign({ path: "/exports/" + nom, range: "custom" }, args))).job;
          while (!octets) { await attends(40); stoppe(); const j = (await x("jobs.list")).find(k => k.id === travail); if (j && (j.error || (j.result && j.result.error))) throw new Error(raison(j.error || j.result.error)); if (j && suivi) suivi(j.progress || 0); }
          return octets;
        } finally { recus.delete(nom); travail = null; }
      };
      const rapide = vite(S.w()), enc = await mp4Encodeur({ largeur: L, hauteur: H, num, den, debit: debitDe(L, H, num / den, QUALITES[o.qualite][1]) });
      dis(0);
      try {
        let suite = Promise.resolve();
        for (let a = 0; a < total; a += tranche) {
          const b = Math.min(total, a + tranche), m = await rends({ format: "mjpeg", quality: 92, width: L, height: H, audio: false, startFrame: a, endFrame: b }, `at${n0}-${a}.mov`, p => dis((a + p * (b - a)) / total * 0.97));
          await suite; stoppe();
          suite = (async () => { for (const e of mp4Lis(m).find(p => p.sorte === "video").echantillons) { stoppe(); const i = await createImageBitmap(new Blob([e.o], { type: "image/jpeg" })); await enc.image(i); if (i.close) i.close(); faites++; } })(); suite.catch(() => {});      // pendant que FilmCraft rend la tranche d'après
        }
        await suite; if (faites !== total) throw new Error(`il manque des images (${faites} sur ${total})`);
        const pistes = [await enc.fin()];
        if (o.son) pistes.push(mp4Lis(await rends({ format: "aac", settings: { audio: { bitrate_kbps: 160 } }, startFrame: 0, endFrame: total }, `at${n0}.m4a`)).find(p => p.sorte === "son"));
        return mp4Ecris(pistes);
      } finally { enc.arrete(); rapide(); }
    }
    S.sors = sors;
    function vite(w) {                // pendant une sortie, FilmCraft avance à chaque tour au lieu d'attendre l'écran : plus vite, et même si la fenêtre est cachée
      const vraie = w.requestAnimationFrame, stop = w.cancelAnimationFrame, c = new w.MessageChannel(), l = new Map(); let n = 1e9, prevu = false;
      c.port1.onmessage = () => { prevu = false; const f = [...l.values()]; l.clear(); f.forEach(g => g(w.performance.now())); };
      w.requestAnimationFrame = f => { l.set(++n, f); if (!prevu) { prevu = true; c.port2.postMessage(0); } return n; }; w.cancelAnimationFrame = i => { if (!l.delete(i)) stop.call(w, i); };
      return () => { w.requestAnimationFrame = vraie; w.cancelAnimationFrame = stop; const f = [...l.values()]; l.clear(); f.forEach(g => vraie.call(w, g)); };
    }
    S.enregistre = async () => {
      if (S.occupe || S.q(".at-dial")) return null;
      const s = await film(); if (!s || !s.durationFrames) { S.dit("Il n'y a encore rien dans le film", 5000); return null; }
      const o = await panneauSortie(s); if (!o.r) return null;
      let k = null; o.taille = +o.taille; const nom = o.nom || "Film";
      try {
        const b = await sors(s, o); S.dernierRendu = b;
        if (o.r === "site") { if (b.size > LOURD) throw new Error(`${M.taille(b.size)}, c'est trop lourd pour le site : choisir une qualité plus petite`); k = await range(S, b, nom, "mp4", premiere && premiere.media); if (!k) { S.attente(""); return null; } } else surOrdi(S, b, nomFichier(nom) + ".mp4");
        await gardeMontage(await projet(), nom, k); S.garde = Date.now(); sale = false;
        if (k) await garde_(S, k, `Enregistrée sur le site (${M.taille(b.size)})`, S.pose || premiere && premiere.pose); else S.dit(`La vidéo est dans « Téléchargements » (${M.taille(b.size)})`, 10000);
      } catch (e) { if (e.arrete) S.dit("Arrêté : rien n'a été enregistré", 5000); else S.dit("Pas enregistrée : " + raison(e), 14000); }
      S.attente(""); S.clavier(); return k;
    };

    /* ----- garder le montage lui-même, pour le reprendre plus tard ----- */
    const projet = () => new Promise(ok => {      // le montage, tel que FilmCraft l'écrit. Une première fois à l'ouverture : ⌘S sait ensuite où l'enregistrer, sans rien demander
      const fin = t => { clearTimeout(minuteur); attendProjet = null; ok(t); }, minuteur = setTimeout(() => fin(null), 5000);
      attendProjet = fin; x("file.saveAs", { path: "/projects/montage.fcproj" }).catch(() => fin(null));
    });
    async function gardeMontage(texte, nom, k, suivi) {      // sur cet ordinateur : le projet de FilmCraft, et ce qu'il emploie (l'adresse d'un fichier du site, la copie d'un fichier de l'ordinateur) ; k : la vidéo du site qui en sort
      try {
        S.rate = ""; if (!texte) throw new Error("FilmCraft n'a pas rendu le montage");
        const sources = [], sortie = k || (premiere ? cleDe(premiere) : ""); for (const [n, s] of sources_) sources.push(Object.assign({ n, nom: s.nom, sorte: s.sorte }, s.media ? { k: s.media.k } : { fichier: await s.lis() }));
        garde = { id: garde ? garde.id : "m" + Date.now().toString(36), nom: nom || (garde && garde.nom) || (premiere && premiere.nom) || "Film", quand: Date.now(), projet: texte, taille0, premiere: premiere && premiere.nom, sorties: [...new Set([...(garde && garde.sorties || []), sortie])].filter(Boolean), sources };
        await RESERVE.pose(garde, suivi); if (sortie) noteSortie(sortie, garde.id); S.garde = Date.now(); sale = false; return true;
      } catch (e) { console.warn("montage", e); S.rate = raison(e); return false; }
    }
    S.gardeMontage = async () => { S.attente("Le montage se garde…"); const ok = await gardeMontage(await projet(), "", "", part => S.attente("Le montage se garde…", part)); S.attente(""); if (!ok) S.dit("Le montage n'a pas pu être gardé : " + S.rate, 10000); return ok; };
    async function reprend(m) {
      S.attente("Le montage revient…");
      try {
        const l = []; for (const s of m.sources) { const media = s.k && M.media(s.k); if (s.k && !media) throw new Error(`« ${s.nom} » n'est plus sur le site`); l.push(Object.assign(media ? deMedia(media) : deFichier(await RESERVE.source(s)), { nom: s.nom, sorte: s.sorte, n: s.n })); }
        const w = S.w(), f = []; for (const s of l) { sources_.set(s.n, s); f.push(new w.File([await s.lis()], s.n)); }
        const r = await F().importFiles(f); if (r.errors.length) throw new Error(raison(r.errors[0]));
        await F().openProject(new w.File([m.projet], "montage.fcproj")); garde = m; taille0 = m.taille0; premiere = l.find(s => s.nom === m.premiere) || l[0]; sale = false; S.q(".at-garde").disabled = false;
        const s = await film(), r0 = s && taille0 ? s.settings.width / s.settings.height : 0, c = CADRES.find(c => c[0] && Math.abs(c[0] - r0) < 0.02); if (c && Math.abs(taille0[0] / taille0[1] - r0) > 0.02) S.q("select[data-a]").value = c[0];
      } catch (e) { S.dit("Le montage ne revient pas : " + raison(e), 12000); } finally { S.attente(""); S.clavier(); }
    }
  }

  /* ---------- les montages gardés sur cet ordinateur ----------
     Un montage : { id, nom, quand, projet (le texte de FilmCraft), taille0, premiere, sorties (les vidéos du site qui en viennent), sources [{ n, nom, sorte, k (la clé d'un média du site) ou fichier }] }.
     Dans l'appli Mac, il vit dans le dossier du site : travail/montages/<id>.json, et les fichiers venus de l'ordinateur à côté, dans <id>/. Il suit le site quand on le copie, et ne part jamais en ligne.
     Dans un navigateur, il reste dans sa mémoire (IndexedDB « mep-ateliers »). */
  const DISQUE = window.ATELIER_DISQUE, LA = "travail/montages/";
  function base_(geste, mode) {
    return new Promise((ok, non) => {
      const o = indexedDB.open("mep-ateliers", 1); o.onupgradeneeded = () => o.result.createObjectStore("montages", { keyPath: "id" }); o.onerror = () => non(o.error);
      o.onsuccess = () => { const t = o.result.transaction("montages", mode || "readonly"), r = geste(t.objectStore("montages")); t.oncomplete = () => { o.result.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { o.result.close(); non(t.error || new Error("place insuffisante")); }; };
    });
  }
  const RESERVE = DISQUE ? {
    async lit(id) { const t = await DISQUE.texte(LA + id + ".json"), m = t && JSON.parse(t); return m && m.projet && Array.isArray(m.sources) ? Object.assign(m, { id }) : null; },
    async tous() {
      const l = [];
      for (const f of await DISQUE.liste(LA.slice(0, -1))) if (/^[^.].*\.json$/.test(f.nom)) try {
        const m = await RESERVE.lit(f.nom.slice(0, -5)); if (m) l.push(Object.assign(m, { poids: (await DISQUE.liste(LA + m.id)).reduce((n, x) => n + x.taille, 0) }));
      } catch (e) { console.warn("montage", f.nom, e); }
      return l;
    },
    async pose(m, suivi) {            // les fichiers d'abord, le montage ensuite : arrêté en route, il reste ce qu'il était. Un fichier déjà copié ne se recopie pas
      const ici = LA + m.id, la = new Map((await DISQUE.liste(ici)).map(f => [f.nom.normalize(), f.taille])), neufs = m.sources.filter(s => s.fichier && la.get(s.n.normalize()) !== s.fichier.size);      // normalize : macOS rend parfois les accents en deux signes
      const total = neufs.reduce((n, s) => n + s.fichier.size, 0) || 1; let fait = 0;
      for (const s of neufs) { await DISQUE.ecrit(ici + "/" + s.n, s.fichier, part => suivi && suivi((fait + part * s.fichier.size) / total)); fait += s.fichier.size; }
      await DISQUE.ecrit(LA + m.id + ".json", JSON.stringify(Object.assign({}, m, { sources: m.sources.map(s => s.fichier ? { n: s.n, nom: s.nom, sorte: s.sorte, fichier: ici + "/" + s.n } : s) })));
    },
    async retire(id) { await DISQUE.retire(LA + id + ".json"); await DISQUE.retire(LA + id); },
    async source(s) { if (typeof s.fichier !== "string") return s.fichier; const b = await DISQUE.lit(s.fichier); if (!b) throw new Error(`« ${s.nom} » n'est plus dans le dossier du site (${s.fichier})`); return new File([b], s.n, { type: b.type }); },
  } : {
    lit: id => base_(b => b.get(id)), pose: m => base_(b => b.put(m), "readwrite"), retire: id => base_(b => b.delete(id), "readwrite"), source: async s => s.fichier,
    tous: async () => (await base_(b => b.getAll())).map(m => Object.assign(m, { poids: m.sources.reduce((n, s) => n + (s.fichier ? s.fichier.size : 0), 0) })),
  };
  /* La vidéo du site → le montage dont elle sort. Dans l'appli Mac, c'est écrit dans chaque montage (sorties) et relevé à l'ouverture ; ailleurs, et pour les montages d'avant, dans localStorage. */
  const SORTIES = "mep-montages", notees = () => { try { return JSON.parse(localStorage.getItem(SORTIES)) || {}; } catch (e) { return {}; } };
  let relevees = null, relance = 0;
  const sorties = () => relevees || notees();
  const annonce = () => dispatchEvent(new Event("atelier-montages"));      // « Reprendre le montage » apparaît, ou s'en va : la fiche de « Fichiers » et le volet de la page se repeignent
  function note(s) { if (relevees) relevees = s; else try { localStorage.setItem(SORTIES, JSON.stringify(s)); } catch (e) {} annonce(); }
  function noteSortie(k, id) { note(Object.assign(sorties(), { [k]: id })); }
  async function oublie(id) { await RESERVE.retire(id); const s = sorties(); Object.keys(s).forEach(k => { if (s[k] === id) delete s[k]; }); note(s); }
  async function releve() {
    const avant = notees(), r = {};
    (await RESERVE.tous()).sort((a, b) => a.quand - b.quand).forEach(m => (m.sorties || Object.keys(avant).filter(k => avant[k] === m.id)).forEach(k => { r[k] = m.id; }));
    relevees = r;
  }
  if (DISQUE) {
    const relis = () => releve().then(annonce, e => console.warn("montages", e)); relis();
    addEventListener("atelier-disque", ev => { if (((ev.detail || {}).chemins || []).some(c => /^travail(\/montages|$)/.test(c))) { clearTimeout(relance); relance = setTimeout(relis, 800); } });      // rangé, retiré ou rapporté par le Finder
  }
  async function montagesGardes(S, garde) {      // la liste, pour en reprendre un ou l'oublier ; garde : celui qui est ouvert
    const l = (await RESERVE.tous().catch(() => [])).sort((a, b) => b.quand - a.quand), quand = d => new Date(d).toLocaleString("fr", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
    const { r } = await question(S, {
      titre: "Les montages gardés", corps: l.length ? `<ul class="at-montages">${l.map(m => `<li data-m="${m.id}"><span><b>${esc(m.nom)}</b><small>${quand(m.quand)}${m.poids ? ", " + M.taille(m.poids) : ""}</small></span><button type="button" data-o>Reprendre</button><button type="button" data-j title="Le montage seul${DISQUE ? ", qui va dans la corbeille du Mac" : ""} : les vidéos du site et celles de l'ordinateur ne bougent pas">Oublier</button></li>`).join("")}</ul>` : "<p>Aucun pour l'instant. ⌘S garde le montage ouvert sur cet ordinateur ; enregistrer la vidéo le garde aussi.</p>",
      boutons: DISQUE && l.length ? [["", "Fermer"], ["finder", "Montrer dans le Finder"]] : [["", "Fermer"]], prete: (v, fin) => v.addEventListener("click", async ev => {
        const li = ev.target.closest("[data-m]"), b = ev.target.closest("button"); if (!li || !b) return;
        if (b.dataset.o != null) fin(li.dataset.m); else if (b.dataset.j != null) { if (!b.classList.contains("sur")) { b.classList.add("sur"); b.textContent = "Oublier pour de bon"; } else { await oublie(li.dataset.m).catch(e => S.dit("Il n'a pas pu être oublié : " + raison(e), 8000)); li.remove(); } }
      }),
    });
    if (r === "finder") DISQUE.montre(LA.slice(0, -1)); else if (r && (!garde || r !== garde.id)) atelierOuvre.reprend(r);
  }
  const cleDe = s => s.media ? s.media.k : "ordi:" + s.nom, atelierMontage = k => sorties()[k] || "";      // k : la clé d'un média du site, ou « ordi: » et le nom d'un fichier de l'ordinateur
  atelierOuvre.reprend = async id => {
    const m = await RESERVE.lit(id).catch(() => null); if (!m) { dit("Ce montage n'est plus sur cet ordinateur"); return null; }
    return atelierOuvre(m.studio ? "video" : "montage", [], m);
  };

  /* « Enregistrer » dans les menus de l'appli Mac, pendant qu'un programme est ouvert ; et quitter l'appli sans l'avoir fermé. */
  atelierOuvre.garde = async () => {
    const S = seance; if (!S || S.fini || S.q(".at-garde").disabled || S.q(".at-dial")) return false; if (S.occupe) { S.dit("Un travail est en cours", 4000); return false; }
    if (!S.gardeMontage) return !!(await S.enregistre());
    const ok = await S.gardeMontage(); if (ok) S.dit("Le montage est gardé sur cet ordinateur", 6000); return ok;
  };
  const QUITTE = "mep-ateliers-quitte";
  atelierOuvre.depart = async () => {
    const S = seance; if (!DISQUE || !S || S.fini || !S.ouvert || S.occupe || !S.change()) return;
    let mot = ""; if (S.gardeMontage) { if (await S.gardeMontage()) mot = `Le montage ouvert en quittant est gardé : « Monter », puis ${S.genre === "video" ? "« ⋯ » et « Les montages gardés… »" : "« Montages… »"}`; }
    else if (S.ici) { S.abrite(); mot = "La retouche ouverte en quittant n'est pas perdue : « Retoucher » la retrouve telle quelle"; }      // ses réglages sont dans la mémoire de l'appli
    else mot = "La retouche ouverte en quittant est gardée dans le dossier du site : " + await S.abrite();
    if (mot) localStorage.setItem(QUITTE, mot);
  };
  if (DISQUE && localStorage.getItem(QUITTE)) { const mot = localStorage.getItem(QUITTE); localStorage.removeItem(QUITTE); setTimeout(() => dit(mot, 15000), 4000); }

  /* ---------- d'où viennent les fichiers ---------- */
  function deMedia(m) { return { nom: m.titre, sorte: m.sorte, media: { k: m.k }, ext: m.ext, url: m.url, lis: async () => { const r = await fetch(m.url); if (!r.ok) throw new Error("le fichier n'arrive pas du site"); const b = await r.blob(); return new File([b], `${nomFichier(m.titre)}.${m.ext}`, { type: b.type }); } }; }
  function deFichier(f) { return { nom: f.name.replace(/\.[^.]+$/, ""), sorte: /^audio\//.test(f.type) ? "son" : /^image\//.test(f.type) ? "image" : M.sorteDe(f.name) === "doc" && /^video\//.test(f.type) ? "video" : M.sorteDe(f.name), lis: async () => f }; }
  Object.assign(atelierOuvre, { deMedia, deFichier, seance: () => seance });

  /* ---------- depuis la page : l'image ou la vidéo choisie s'ouvre dans son programme, et le résultat prend sa place ----------
     pour : le chemin du réglage qui porte le fichier (« a.items.2.src », « c.bgi »…) ; vide : l'image ou la vidéo de l'objet choisi. */
  function dePage(pour) {             // { media, genre } de ce qu'on peut ouvrir, ou rien : un fichier d'ailleurs, un cadre vide
    const e = pour ? null : mediaDe(trouve(sel)), a = ajout(), c = (P.el[sel] || {}).c || {}, s = e && e.querySelector("source[src]");
    const src = pour ? lire(pour) : !e ? "" : a ? a.data.src : c.src || e.getAttribute("src") || (s && s.getAttribute("src")), m = src && M.deSrc(src);
    return m && /^(image|video)$/.test(m.sorte) ? { media: m, genre: m.sorte === "image" ? "photo" : "video" } : null;
  }
  const forme = m => m.f.dim && m.f.dim[1] ? m.f.dim[0] / m.f.dim[1] : new Promise(ok => { const i = new Image(); i.onload = () => ok(i.naturalWidth / i.naturalHeight); i.onerror = () => ok(0); i.src = m.mini; });
  function poseur(pour, avant) {      // de quoi mettre le résultat à la place de l'original ; rend vrai s'il y est
    const s = sel, page = P;
    return async m => {
      const memes = Math.abs(await forme(m) / (await forme(avant) || 1) - 1) < .01;      // les mêmes proportions : le cadrage choisi sur la page va encore
      if (P !== page || !trouve(s)) return false; if (sel !== s) choisit(trouve(s), false, true);
      if (!pour) changeMedia(m.src, memes, m);
      else {
        const x = pour.replace(/\.(src|img)$/, ""), grand = x !== pour && lire(x + ".full"), g = grand && M.deSrc(grand);
        if (!memes) sansCadrage(pour); ecrire(pour, /\.full$/.test(pour) ? grandFichier(m.src) : m.src); if (g && g.k === avant.k) ecrire(x + ".full", grandFichier(m.src)); finListe();
      }
      avant = m; return true;
    };
  }
  const MOTS = { photo: ["✎ Retoucher…", "Recadrer, lumière, couleurs, filtres, effets. L'original reste dans « Fichiers »"], video: ["✂\uFE0E Monter…", "Couper, recadrer, assembler, ajouter des textes et du son. L'original reste dans « Fichiers »"], reprise: ["Reprendre le montage…", "Rouvrir le montage gardé sur cet ordinateur"] };
  function atelierBoutons(pour) {     // pour le volet de droite
    const v = dePage(pour); if (!v) return "";
    return [v.genre].concat(v.genre === "video" && atelierMontage(v.media.k) ? ["reprise"] : []).map(g => bouton("atelier", MOTS[g][0], ` data-genre="${g}" data-pour="${pour || ""}" title="${MOTS[g][1]}"`)).join("");
  }
  atelierOuvre.dePage = async (pour, reprise) => {
    const v = dePage(pour); if (!v) return null; const pose = poseur(pour, v.media);
    if (!reprise) return atelierOuvre(v.genre, [Object.assign(deMedia(v.media), { pose })]);
    const S = await atelierOuvre.reprend(atelierMontage(v.media.k)); if (S) S.pose = pose; return S;
  };
  atelierOuvre.menu = () => { const v = dePage(); return v ? [{ l: v.genre === "photo" ? "Retoucher" : "Monter", f: () => atelierOuvre.dePage() }] : []; };      // pour le clic droit sur la page
  FAITS_ELEMENTS.atelier = ev => { const d = ev.currentTarget.dataset; atelierOuvre.dePage(d.pour, d.genre === "reprise"); };

  /* Annuler et Rétablir, venus des menus de l'appli Mac : dans un atelier ouvert, ils y vont. */
  const page_ = window.atelier, menu_ = (sens, geste) => () => (seance && !seance.fini ? seance[geste]() : page_[sens]());
  window.atelier = Object.assign({}, page_, { annuler: menu_("annuler", "annule"), retablir: menu_("retablir", "refait") });
  addEventListener("atelier-montages", () => { const v = sel && trouve(sel) && dePage(); if (v && v.genre === "video") peint(); });
  if (window.atelierCommande) atelierCommande({ menu: "Fenêtre", apres: "theme", titre: "Studio photo", nom: "studio-photo" }, () => atelierOuvre("photo", [])), atelierCommande({ menu: "Fenêtre", apres: "studio-photo", titre: "Studio vidéo", nom: "studio-video" }, () => atelierOuvre("video", []));      // dans les menus du haut de l'écran
  return { atelierOuvre, atelierMontage, atelierBoutons };
})();
