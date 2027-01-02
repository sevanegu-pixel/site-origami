/* Origami Atelier : les modèles de sites et de pages (modeles/sites/<id>/, faits par outils/modeles/fabrique.js, copiés dans editeur/modeles/sites/ par mep.modeles_sites).
   « Nouveau site… » (appli Mac) : une page vierge ou un modèle entier ; l'appli recopie le modèle dans le nouveau dossier (Sites.swift, Site.neuf).
   « Nouvelle page » (pages.js, fenetreNouvelle) : une page vierge ou une page d'un modèle, qui prend les couleurs et les styles de texte du site
   (elle les lit par var(--mep-cN) et t1…t5), avec ses images, ajoutées au site comme un import. La page « Page introuvable » se pose sur la 404.
   Les images des modèles sont dessinées par code (outils/modeles/images.js) : libres de droits, sans personne, et là sans connexion. */
"use strict";
const ModelesSites = (() => {
  const BASE = "modeles/sites/";
  const ATTENTE = "atelier-modele-attente";      // une appli Mac d'avant les modèles crée un site vierge : l'éditeur y pose alors le modèle lui-même
  let liste = null;
  const nu = x => String(x || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const charge = async () => {
    if (!liste) { try { const r = await fetch(BASE + "index.json", { cache: "no-cache" }); liste = r.ok ? await r.json() : []; } catch (e) { liste = []; } }
    return liste;
  };
  const apercu = (m, f, long) => `${BASE}${m.id}/apercus/${f.replace(/\.html$/, "")}${long ? "-long" : ""}.webp`;
  const pastilles = m => `<span class="ms-pastilles">${(m.couleurs || []).map(c => `<i style="background:${esc(c)}"></i>`).join("")}</span>`;

  /* ---------- l'aperçu au survol : la page entière, qui défile doucement ---------- */
  let bulle = null;
  function montre(src, ancre) {
    if (!bulle) { bulle = document.createElement("div"); bulle.className = "ms-bulle"; }
    bulle.innerHTML = `<div style="background-image:url('${esc(src)}')"></div>`;
    const r = ancre.getBoundingClientRect(), L = 300, H = Math.min(520, innerHeight - 40), g = ancre.closest("#gauche"), d = (g ? g.getBoundingClientRect().right : r.right) + 14;      // depuis « Ajouter » : à côté du volet, pas sur les cases voisines
    bulle.style.width = L + "px"; bulle.style.height = H + "px";
    bulle.style.left = (d + L < innerWidth ? d : Math.max(10, r.left - 14 - L)) + "px";
    bulle.style.top = Math.max(10, Math.min(innerHeight - H - 10, r.top + r.height / 2 - H / 2)) + "px";
    const ou = dlg.open ? dlg : document.body; if (bulle.parentNode !== ou) ou.appendChild(bulle);      // au-dessus de la fenêtre ouverte (showModal la met à part), sinon dans la page
    bulle.hidden = false;
    const im = new Image(), b = bulle.firstChild; im.onload = () => { if (bulle.firstChild !== b) return; const h = Math.min(H, Math.round(L * im.naturalHeight / im.naturalWidth)); bulle.style.height = h + "px"; bulle.style.top = Math.max(10, Math.min(innerHeight - h - 10, r.top + r.height / 2 - h / 2)) + "px"; }; im.src = src;      // une page courte : pas de blanc dessous
  }
  const cache = () => { if (bulle) bulle.hidden = true; };
  function survols(boite) {
    boite.querySelectorAll("[data-long]").forEach(c => {
      c.addEventListener("mouseenter", () => montre(c.dataset.long, c));
      c.addEventListener("mouseleave", cache);
    });
  }

  /* ---------- « Nouveau site… » ---------- */
  const VIDE = "Un site d'une seule page, vide, avec les styles de base.";
  async function nouveauSite() {
    if (dlg.hasAttribute("open")) return dit("Finir d'abord ce que demande la fenêtre ouverte");
    const l = (await charge()).filter(m => !m.special);
    dlg.innerHTML = `<h3>Nouveau site</h3>
      <p class="petit">Partir d'une page vierge, ou d'un modèle : ses pages, ses couleurs, ses polices et ses images arrivent dans le nouveau site, et tout s'y change ensuite. Les images des modèles sont des dessins faits pour eux, libres de droits.</p>
      <input type="search" class="ms-cherche" placeholder="Chercher un modèle : cirque, boutique, film…" aria-label="Chercher un modèle de site">
      <div class="ms-grille ms-sites">
        <button class="ms-carte choisie" data-m="" data-mots="page vierge vide blanche"><span class="ms-vide">+</span><b>Page vierge</b><span class="petit">Tout se compose ici, section par section</span></button>
        ${l.map(m => `<button class="ms-carte" data-m="${esc(m.id)}" data-long="${esc(apercu(m, "index.html", true))}" data-mots="${esc(nu([m.nom, m.pour, m.idee, m.pages.map(p => p.nom).join(" ")].join(" ")))}"><img src="${esc(apercu(m, "index.html"))}" alt="" loading="lazy"><b>${esc(m.nom)}</b><span class="petit">${esc(m.pour || "")}</span>${pastilles(m)}</button>`).join("")}
        <p class="petit ms-rien" hidden>Aucun modèle ne porte ce mot.</p>
      </div>
      <p class="petit ms-idee" data-idee>${VIDE}</p>
      <div class="ms-rang ms-vues" data-vues hidden></div>
      <div class="pied"><button data-x>Annuler</button><button class="fort" data-ok>Créer le site…</button></div>`;
    let choix = "";
    dlg.querySelectorAll(".ms-carte").forEach(b => b.onclick = () => {
      choix = b.dataset.m; dlg.querySelectorAll(".ms-carte").forEach(x => x.classList.toggle("choisie", x === b));
      const m = l.find(x => x.id === choix);
      $("[data-idee]", dlg).innerHTML = m ? `<b>${esc(m.nom)}</b> : ${esc(m.idee)}<br>Polices : ${esc((m.polices || []).join(", "))}.` : VIDE;
      const vues = $("[data-vues]", dlg); cache(); vues.hidden = !m;      // toutes ses pages, avant de choisir : chacune défile en entier sous la souris
      vues.innerHTML = m ? m.pages.map(p => `<span class="ms-vue" data-long="${esc(apercu(m, p.f, true))}" title="${esc(p.idee || "")}"><img src="${esc(apercu(m, p.f))}" alt=""><span>${esc(p.nom)}</span></span>`).join("") : "";
      survols(vues);
    });
    $(".ms-cherche", dlg).oninput = ev => {      // ne garde que les modèles dont le nom, l'usage, l'idée ou une page contient ce qu'on tape
      const q = nu(ev.target.value.trim()); let vu = 0; cache();
      dlg.querySelectorAll(".ms-sites .ms-carte").forEach(b => { b.hidden = !!q && !b.dataset.mots.includes(q); if (!b.hidden) vu++; }); $(".ms-rien", dlg).hidden = !!vu;
    };
    dlg.querySelectorAll(".ms-carte").forEach(b => b.ondblclick = () => { b.onclick(); $("[data-ok]", dlg).onclick(); });
    survols(dlg);
    $("[data-x]", dlg).onclick = () => { cache(); fermeDlg(); };
    $("[data-ok]", dlg).onclick = () => {
      cache(); fermeDlg();
      try { if (choix && !appliSaitModeles()) localStorage.setItem(ATTENTE, JSON.stringify({ id: choix, t: Date.now() })); else localStorage.removeItem(ATTENTE); } catch (e) {}
      const m = l.find(x => x.id === choix);      // l'appli propose un nom à changer : celui du modèle
      if (window.atelierDemande) window.atelierDemande("site.nouveau", choix, m ? m.nom : "").catch(e => dit("Le site n'a pas pu être créé : " + e.message, 8000));
    };
    ouvreDlg();
  }
  const appliSaitModeles = () => !!(window.ATELIER_MAC && window.ATELIER_MAC.modeles);      // une appli qui recopie le modèle elle-même (Site.neuf)

  /* ---------- une appli Mac d'avant les modèles : le site vierge qu'elle vient de créer reçoit le modèle ici ---------- */
  async function poseEnAttente() {
    let a = null; try { a = JSON.parse(localStorage.getItem(ATTENTE)); } catch (e) {}
    if (!a) return;
    localStorage.removeItem(ATTENTE);
    const disque = window.ATELIER_DISQUE;
    if (!disque || Date.now() - a.t > 5 * 60000 || appliSaitModeles()) return;
    const vide = Object.keys(store.pages).every(k => !store.pages[k] || !Object.keys(store.pages[k]).length) && !(site.photos || []).length;
    if (!vide) return;
    const m = (await charge()).find(x => x.id === a.id);
    if (!m) return;
    try {
      const r = await fetch(`${BASE}${m.id}/mise-en-page.json`), d = await r.json();
      for (const n of m.photos || []) {
        const b = await (await fetch(`${BASE}${m.id}/photos/${n}`)).blob();
        await disque.ecrit("photos/" + n, b);
        if (!site.photos.includes(n)) site.photos.push(n);
      }
      finTexte();
      Fil.muet(() => {                // le site commence ainsi : rien à annuler
        Object.keys(store.pages).forEach(k => { if (k.startsWith(version + "/")) { delete store.pages[k]; marque(k); } });
        for (const k in d.pages) { const kk = version + k.slice(k.indexOf("/")); store.pages[kk] = d.pages[k]; marque(kk); }
      });
      page = "index.html"; listes(); ouvre();
      dit(`Site créé d'après le modèle « ${m.nom} ». Il est à enregistrer (⌘S).`, 8000);
    } catch (e) { dit("Le modèle n'a pas pu être posé : " + e.message, 8000); }
  }

  /* ---------- « Nouvelle page » : la liste des pages des modèles ---------- */
  async function dansNouvelle(boite, auChoix) {
    const l = await charge(), sp = l.filter(m => m.special), autres = l.filter(m => !m.special);
    const carte = (m, p) => `<button type="button" class="ms-carte ms-petite" data-m="${esc(m.id)}" data-f="${esc(p.f)}" data-long="${esc(apercu(m, p.f, true))}" data-mots="${esc(nu([p.nom, p.idee, m.nom, m.pour].join(" ")))}" title="${esc(p.idee || "")}"><img src="${esc(apercu(m, p.f))}" alt="" loading="lazy"><b>${esc(p.nom)}</b></button>`;
    const vives = PagesModeles.liste(), rangs = [...new Set((ORDRE_GROUPES[PagesModeles.FAMILLE] || []).concat(vives.map(m => GROUPES_CASES["mod:" + m.id])))];      // les pages faites de sections, d'abord (modeles-pages.js)
    const vive = m => { const im = adresseVignette(m.id); return `<button type="button" class="ms-carte ms-petite" data-v="${esc(m.id)}"${im ? ` data-long="${esc(im)}"` : ""} data-mots="${esc(nu([m.nom, m.mots, m.idee].join(" ")))}" title="${esc(m.idee || "")}">${im ? `<img src="${esc(im)}" alt="" loading="lazy">` : `<span class="ms-vide">▤</span>`}<b>${esc(m.nom)}</b></button>`; };
    boite.innerHTML = `<input type="search" class="ms-cherche" placeholder="Chercher un modèle de page…" aria-label="Chercher un modèle de page">` + rangs.map(g => `<div class="ms-groupe"><div class="petit"><b>${esc(g)}</b></div><div class="ms-rang">${vives.filter(m => GROUPES_CASES["mod:" + m.id] === g).map(vive).join("")}</div></div>`).join("") + sp.concat(autres).map(m => `<div class="ms-groupe"><div class="petit"><b>${esc(m.nom)}</b> ${m.special ? "" : "· " + esc(m.pour || "")}</div><div class="ms-rang">${m.pages.map(p => carte(m, p)).join("")}</div></div>`).join("") + `<p class="petit ms-rien" hidden>Aucun modèle de page ne correspond.</p>`;
    $(".ms-cherche", boite).oninput = ev => {      // ne garde que les pages dont le nom ou les mots contiennent ce qu'on tape
      const q = nu(ev.target.value.trim()); let vu = 0; cache();
      boite.querySelectorAll(".ms-groupe").forEach(g => { let n = 0; g.querySelectorAll(".ms-carte").forEach(b => { const oui = !q || b.dataset.mots.includes(q); b.hidden = !oui; if (oui) n++; }); g.hidden = !n; vu += n; }); $(".ms-rien", boite).hidden = !!vu;
    };
    boite.querySelectorAll(".ms-carte").forEach(b => b.onclick = () => {
      boite.querySelectorAll(".ms-carte").forEach(x => x.classList.toggle("choisie", x === b));
      const v = MODELES[b.dataset.v]; if (v) return auChoix({ vive: v.id, m: { nom: PagesModeles.FAMILLE }, p: { nom: v.nom } });
      const m = l.find(x => x.id === b.dataset.m), p = m.pages.find(x => x.f === b.dataset.f);
      auChoix({ m, p });
    });
    survols(boite);
  }

  /* l'entrée de mise en page d'une page de modèle, prête pour ce site : ses objets ont des noms neufs, ses images sont dans le site */
  async function entreePour(m, p) {
    const d = await (await fetch(`${BASE}${m.id}/mise-en-page.json`)).json(), e = d.pages["vierge/" + p.f];
    if (!e) throw new Error("cette page manque au modèle");
    let s = JSON.stringify({ el: e.el || {}, aj: e.aj || [], sec: e.sec });
    const ids = new Set(); s.replace(/data-id=\\"([a-z][a-z0-9]{5,})\\"/g, (x, id) => ids.add(id));
    const neuf = {}; ids.forEach(id => { neuf[id] = id[0] + nouvelId().slice(1); });
    s = s.replace(/[a-z][a-z0-9]{5,}/g, t => neuf[t] || t);      // mot à mot : un nom ne se confond pas avec un plus long qui le contient
    const bases = new Set(); s.replace(/photos\/([a-z0-9-]+?)-(?:500|900|1800)\.webp/g, (x, b) => bases.add(b));
    const manque = [...bases].filter(b => !(site.photos || []).includes(`${b}-900.webp`));
    if (manque.length) {
      const fichiers = [];
      for (const b of manque) {
        const blob = await (await fetch(`${BASE}${m.id}/photos/${b}-1800.webp`)).blob();
        fichiers.push({ fichier: new File([blob], `${b}.webp`, { type: "image/webp" }), fiche: { nom: `${b} (modèle ${m.nom})` } });
      }
      dit(`Les ${fichiers.length} image${fichiers.length > 1 ? "s" : ""} du modèle arrivent dans le site…`, 20000);
      const r = await xpMedias.importe(fichiers);
      manque.forEach((b, j) => {
        const k = r.par[j]; if (!k) return;
        const n = k.replace(/^photos\//, ""), ext = n.slice(n.lastIndexOf(".")), racine = n.slice(0, n.lastIndexOf("."));
        s = s.replace(new RegExp(`photos/${b}-(500|900|1800)\\.webp`, "g"), (x, w) => `photos/${racine}-${w}${ext}`);
      });
      if (r.rates.length) dit(`${r.rates.length} image${r.rates.length > 1 ? "s" : ""} du modèle n'ont pas pu entrer dans le site : ${r.rates[0].raison}`, 10000);
    }
    const n = JSON.parse(s);
    if (!n.sec) delete n.sec;
    const tout = d.pages["vierge/*"] || {}, polices = ((tout.page || {}).polices || []).map(x => x.n).filter(x => s.includes(x)), corps = (tout.el || {}).body;
    return { e: n, polices, fond: porteeFondDe(corps) ? porteePrend(corps, q => q === "fond") : null };
  }
  /* pose la page choisie à la clé k (une page neuve, ou la 404 ; garde sa fiche) */
  async function pose(k, m, p) {
    const { e, polices, fond } = await entreePour(m, p), avant = store.pages[k] || {};
    if (!fondCommun() && fond) e.el.body = porteeMele(e.el.body || { d: {}, m: {}, c: {} }, fond);      // le fond du modèle vaut pour toutes ses pages : ici, la nouvelle le prend pour elle seule, sauf si ce site a déjà le sien (portee.js)
    const la = Object.assign(e, { page: avant.page });
    if (!la.page) delete la.page;
    la.out = sortie(k, la); store.pages[k] = la; marque(k);
    const site_ = ((store.pages[clePartout()] || {}).page || {}).polices || [];
    const neuves = polices.filter(n => !site_.some(x => x.n === n));
    if (neuves.length) policeSite(l => neuves.forEach(n => l.push({ n })));
  }

  if (window.atelierCommande && !appliSaitModeles()) atelierCommande({ menu: "Fichier", titre: "Nouveau site d'après un modèle…", nom: "site-modele" }, nouveauSite);
  window.atelierNouveauSite = nouveauSite;
  return { charge, nouveauSite, dansNouvelle, pose, poseEnAttente, montre, cache };
})();
