/* Origami Atelier : le gestionnaire de modèles, onglet « Modèles » de la barre de gauche, à côté de « Fichiers » et fait comme lui.
   Tous les modèles du catalogue « Ajouter », rangés par famille, avec la recherche et l'aperçu dans la page au passage de la souris (modeles.js) ;
   « Mes modèles », en plus, se rangent en dossiers (glisser une case sur un dossier), se renomment, se dupliquent, se suppriment, et s'exportent
   ou s'importent en fichier (.modeles.json, avec les images qu'ils montrent) pour les partager. La fenêtre peut vivre dans un autre document
   (une vraie fenêtre de l'appli Mac) : tout ce qu'elle montre est sous .mm (modeles.css), et le catalogue est lu dans le volet « Ajouter ». */
"use strict";
const GestionModeles = (() => {
  let R = null, lieu = "tous", q = "", choix = null, minute = 0;
  const nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  function familles() {               // le catalogue tel qu'il est dessiné : [{ t, cases: [{ k, nom, dessin, mots, g }] }], sans les symboles ; g : son groupe dans la famille
    return [...voletAjouter.querySelectorAll("section[data-fam]")].filter(s => s.dataset.fam !== "Symboles" && s.dataset.fam !== "Mes modèles").map(s => ({ t: s.dataset.fam, cases: [...s.querySelectorAll(".cat [data-n]")].map(b => {
      const d = b.firstElementChild, sp = [...b.children].reverse().find(x => x.tagName === "SPAN"), st = /^st:/.test(b.dataset.n);      // le nom est le dernier : un petit dessin peut être un <span> lui aussi (ambiances, animations…)
      return { k: b.dataset.n, nom: st ? d.textContent + (sp ? " · " + sp.textContent : "") : sp ? sp.textContent : (b.title || "").replace(/^Ajouter : /, ""), dessin: d && d !== sp ? d.outerHTML : "", mots: b.dataset.mots || "", g: b.closest(".cat").dataset.g || "" };
    }) })).filter(f => f.cases.length);
  }
  const miens = () => MesModeles.liste().map(m => ({ k: "moi:" + m.id, nom: m.nom, dessin: dessinModele("moi:" + m.id), mots: nu("mes modeles " + m.nom + " " + m.sorte + " " + (m.dossier || "")), m }));
  const vraie = c => /^<i class="pv/.test(c.dessin), bande = c => /^<i class="pv bande/.test(c.dessin);      // une vraie image du modèle (modeles.js, vignette) ; une bande : bien plus large que haute
  const tuile = c => `<button type="button" class="mm-t${choix === c.k ? " on" : ""}${vraie(c) ? " vraie" : ""}${bande(c) ? " bande" : ""}" data-k="${esc(c.k)}"${c.m ? ' draggable="true"' : ""} title="${esc(c.nom)} : un clic pour le choisir, double-clic pour le poser sur la page">${vraie(c) ? c.dessin : `<i class="mm-d">${c.dessin}</i>`}<span>${esc(c.nom)}</span></button>`;
  const garde_ = l => q ? l.filter(c => c.mots.includes(nu(q)) || nu(c.nom).includes(nu(q))) : l;
  function peint() {
    if (!R || !R.isConnected) return;
    const F = familles(), M = miens(), D = MesModeles.dossiers(), haut = R.querySelector(".mm-liste") ? R.querySelector(".mm-liste").scrollTop : 0, focus = R.ownerDocument.activeElement === R.querySelector("[data-q]"), dedans = R.contains(R.ownerDocument.activeElement);
    const groupes = f => [...new Set(f.cases.map(c => c.g))].filter(Boolean);
    if (/^(fam|gr):/.test(lieu) && !F.some(f => "fam:" + f.t === lieu || groupes(f).some(g => "gr:" + f.t + " › " + g === lieu))) lieu = "tous";
    if (lieu.startsWith("dos:") && !D.includes(lieu.slice(4))) lieu = "miens";
    const lieuBtn = (v, t, n, plus) => `<button type="button" data-lieu="${esc(v)}" class="${lieu === v ? "on" : ""}${plus || ""}">${t}<small>${n}</small></button>`;
    const nTous = F.reduce((s, f) => s + f.cases.length, 0) + M.length;
    const lieux = lieuBtn("tous", "Tous les modèles", nTous) + lieuBtn("miens", "Mes modèles", M.length)
      + D.map(d => lieuBtn("dos:" + d, "▸ " + esc(d), M.filter(c => c.m.dossier === d).length, " dossier")).join("")
      + `<button type="button" data-a="dossier" class="mm-neuf">＋ Nouveau dossier</button><hr>`
      + F.map(f => lieuBtn("fam:" + f.t, esc(f.t), f.cases.length)      // les groupes d'une famille se montrent sous elle quand on y est
        + (lieu === "fam:" + f.t || lieu.startsWith("gr:" + f.t + " › ") ? groupes(f).map(g => lieuBtn("gr:" + f.t + " › " + g, esc(g), f.cases.filter(c => c.g === g).length, " dossier")).join("") : "")).join("");
    let corps = "";
    const grille = l => `<div class="mm-grille${l.filter(vraie).length * 2 > l.length ? " vraies" : ""}${l.filter(bande).length * 2 > l.length ? " bandes" : ""}">${l.map(tuile).join("")}</div>`;
    const rangee = l => { const gs = [...new Set(l.map(c => c.g || ""))]; return gs.length < 2 ? grille(l) : gs.map(g => (g ? `<h5>${esc(g)}</h5>` : "") + grille(l.filter(c => (c.g || "") === g))).join(""); };      // une famille, groupe par groupe
    if (lieu === "tous") {
      const blocs = [["Mes modèles", garde_(M)]].concat(F.map(f => [f.t, garde_(f.cases)])).filter(b => b[1].length);
      corps = blocs.map(([t, l]) => `<h3>${esc(t)}</h3>${rangee(l)}`).join("") || `<p class="mm-rien">Aucun modèle ne correspond à « ${esc(q)} ».</p>`;
    } else if (lieu === "miens" || lieu.startsWith("dos:")) {
      const d = lieu.startsWith("dos:") ? lieu.slice(4) : null, l = garde_(d ? M.filter(c => c.m.dossier === d) : M);
      corps = (d ? `<div class="mm-dossier"><h3>${esc(d)}</h3><button type="button" data-a="renomme-dossier">Renommer</button><button type="button" data-a="exporte-dossier">Exporter</button><button type="button" data-a="retire-dossier" class="danger">Supprimer le dossier</button></div>` : "")
        + (l.length ? grille(l) : `<p class="mm-rien">${q ? `Aucun modèle ne correspond à « ${esc(q)} ».` : d ? "Ce dossier est vide : glisser un modèle sur son nom, à gauche, ou « Garder la sélection » pendant qu'il est ouvert." : "Aucun pour l'instant. Choisir sur la page une section, une fenêtre surgissante ou des objets, puis « Garder la sélection ». Un fichier de modèles reçu s'ouvre avec « Importer… »."}</p>`);
    } else {
      const f = F.find(x => "fam:" + x.t === lieu || lieu.startsWith("gr:" + x.t + " › ")), g = lieu.startsWith("gr:") ? lieu.slice(6 + f.t.length) : "", l = garde_(g ? f.cases.filter(c => c.g === g) : f.cases);
      corps = l.length ? rangee(l) : `<p class="mm-rien">Aucun modèle de « ${esc(g || f.t)} » ne correspond à « ${esc(q)} ».</p>`;
    }
    const fiche = ficheHtml(F, M, D);
    R.innerHTML = `<div class="mm" tabindex="-1"><header class="mm-haut"><input type="search" data-q placeholder="Chercher un modèle…" aria-label="Chercher un modèle" value="${esc(q)}">
        <button type="button" data-a="garde" title="La section, la fenêtre surgissante ou les objets choisis sur la page deviennent un modèle${lieu.startsWith("dos:") ? ", dans ce dossier" : ""}">Garder la sélection</button>
        <button type="button" data-a="importe" title="Ouvrir un fichier de modèles (.modeles.json) reçu ou exporté ailleurs">Importer…</button>
        <button type="button" data-a="exporte-tout" title="Tous « Mes modèles » dans un fichier, avec leurs images"${M.length ? "" : " disabled"}>Exporter tout…</button>
        <input type="file" data-fichier accept=".json,application/json" hidden></header>
      <nav class="mm-lieux">${lieux}</nav><div class="mm-liste">${corps}</div><aside class="mm-fiche">${fiche}</aside></div>`;
    R.querySelector(".mm-liste").scrollTop = haut;
    if (dedans && !focus) R.querySelector(".mm").focus({ preventScroll: true });      // les touches (Entrée, Suppr) restent au gestionnaire
    if (focus) { const i = R.querySelector("[data-q]"); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }
  }
  function ficheHtml(F, M, D) {        // la fiche du modèle choisi, à droite
    const tout = F.flatMap(f => f.cases.map(c => Object.assign({ fam: f.t }, c))).concat(M.map(c => Object.assign({ fam: "Mes modèles" }, c))), c = tout.find(x => x.k === choix);
    if (!c) choix = null;
    const fiche = !c ? `<p class="mm-rien">Passer la souris sur un modèle le pose un instant sur la page, là où il arriverait. Un clic le choisit, un double-clic l'ajoute.</p>`
      : `<div class="mm-grand${vraie(c) ? " vraie" : ""}">${c.dessin}</div><h4>${esc(c.nom)}</h4><p class="mm-de">${esc(c.fam)}${c.g ? " · " + esc(c.g) : ""}${c.m && c.m.dossier ? " · dossier « " + esc(c.m.dossier) + " »" : ""}${c.m && c.m.quand ? " · gardé le " + esc(new Date(c.m.quand + "T12:00").toLocaleDateString("fr-CH")) : ""}</p>
        <button type="button" class="fort" data-a="pose">Poser sur la page</button>
        ${c.m ? `<button type="button" data-a="renomme">Renommer…</button><button type="button" data-a="duplique">Dupliquer</button>
          <label class="mm-range">Dossier <select data-a="range"><option value="">Hors dossier</option>${D.map(d => `<option${c.m.dossier === d ? " selected" : ""}>${esc(d)}</option>`).join("")}<option value="\u0001">Nouveau dossier…</option></select></label>
          <button type="button" data-a="exporte">Exporter…</button><button type="button" class="danger" data-a="retire">Supprimer</button>` : ""}`;
    return fiche;
  }
  const idDe = k => k && k.startsWith("moi:") ? k.slice(4) : null;
  function pose(k) {
    apercuFin();
    if (!doc) return; if (mode !== "edit") { dit("Repasser sur « Éditer » pour ajouter un modèle"); return; }
    if (/^st:/.test(k)) texteDuTheme(k.slice(3)); else if (NOUVEAUX[k]) NOUVEAUX[k]();
  }
  async function agit(a, el) {
    const id = idDe(choix), d = lieu.startsWith("dos:") ? lieu.slice(4) : "";
    if (a === "pose" && choix) pose(choix);
    else if (a === "garde") { const m = await MesModeles.garde(d); if (m) { choix = "moi:" + m.id; if (!d) lieu = lieu === "tous" ? "tous" : "miens"; peint(); } }
    else if (a === "importe") R.querySelector("[data-fichier]").click();
    else if (a === "exporte-tout") MesModeles.exporte(null, "Mes modèles");
    else if (a === "exporte-dossier") MesModeles.exporte(MesModeles.liste().filter(m => m.dossier === d).map(m => m.id), d);
    else if (a === "renomme-dossier") { const n = await MesModeles.renommeDossier(d); if (n) { lieu = "dos:" + n; peint(); } }
    else if (a === "retire-dossier") { if (await MesModeles.retireDossier(d)) { lieu = "miens"; peint(); } }
    else if (a === "dossier") { const n = await MesModeles.nouveauDossier(); if (n) { lieu = "dos:" + n; peint(); } }
    else if (!id) return;
    else if (a === "renomme") MesModeles.renomme(id);
    else if (a === "duplique") { const c = await MesModeles.duplique(id); if (c) { choix = "moi:" + c.id; peint(); } }
    else if (a === "exporte") MesModeles.exporte([id]);
    else if (a === "retire") { if (await MesModeles.retire(id)) { choix = null; peint(); } }
    else if (a === "range") { let v = el.value; if (v === "\u0001") { v = await MesModeles.nouveauDossier(); if (!v) { peint(); return; } } await MesModeles.range(id, v); }
  }
  function prete(racine) {            // les écouteurs, posés une fois sur la racine (elle garde les siens quand on repeint)
    racine.addEventListener("click", ev => {
      const t = ev.target.closest("[data-lieu],[data-a],.mm-t"); if (!t || t.tagName === "SELECT") return;
      if (t.dataset.lieu) { lieu = t.dataset.lieu; peint(); return; }
      if (t.classList.contains("mm-t")) { choix = t.dataset.k; racine.querySelectorAll(".mm-t.on").forEach(x => x.classList.remove("on")); t.classList.add("on"); peintFiche(); return; }
      agit(t.dataset.a, t);
    });
    racine.addEventListener("change", ev => { if (ev.target.matches("select[data-a]")) agit(ev.target.dataset.a, ev.target); else if (ev.target.matches("[data-fichier]")) { const f = ev.target.files[0]; ev.target.value = ""; if (f) MesModeles.importe(f, lieu.startsWith("dos:") ? lieu.slice(4) : "").then(n => { if (n) { if (!lieu.startsWith("dos:")) lieu = "miens"; peint(); } }); } });
    racine.addEventListener("dblclick", ev => { const t = ev.target.closest(".mm-t"); if (t) pose(t.dataset.k); });
    racine.addEventListener("input", ev => { if (ev.target.matches("[data-q]")) { q = ev.target.value; peint(); } });
    racine.addEventListener("keydown", ev => {
      if (ev.target.matches("input,select,textarea")) { if (ev.key === "Escape" && ev.target.matches("[data-q]") && q) { q = ""; peint(); } return; }
      if (ev.key === "Enter" && choix) { ev.preventDefault(); pose(choix); }
      else if ((ev.key === "Backspace" || ev.key === "Delete") && idDe(choix)) { ev.preventDefault(); agit("retire"); }
    });
    racine.addEventListener("pointerover", ev => {       // l'aperçu dans la page, comme dans le catalogue
      const t = ev.target.closest(".mm-t"); if (!t || t.contains(ev.relatedTarget)) return;
      clearTimeout(minute); minute = setTimeout(() => apercuDebut(t.dataset.k, t), apercuEnCours ? 120 : 380);
    });
    racine.addEventListener("pointerout", ev => {
      const t = ev.target.closest(".mm-t"); if (!t || t.contains(ev.relatedTarget)) return;
      clearTimeout(minute); if (!(ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest(".mm-t"))) apercuFin();
    });
    racine.addEventListener("pointerdown", ev => { if (ev.target.closest(".mm-t")) { clearTimeout(minute); apercuFin(); } }, true);
    racine.addEventListener("dragstart", ev => { const t = ev.target.closest(".mm-t[draggable]"); if (!t) return; clearTimeout(minute); apercuFin(); ev.dataTransfer.setData("text/x-modele", t.dataset.k); ev.dataTransfer.effectAllowed = "move"; });
    racine.addEventListener("dragover", ev => { const l = ev.target.closest('[data-lieu^="dos:"],[data-lieu="miens"]'); if (l && [...ev.dataTransfer.types].includes("text/x-modele")) { ev.preventDefault(); l.classList.add("vise"); } });
    racine.addEventListener("dragleave", ev => { const l = ev.target.closest("[data-lieu]"); if (l && !l.contains(ev.relatedTarget)) l.classList.remove("vise"); });
    racine.addEventListener("drop", ev => {
      const l = ev.target.closest('[data-lieu^="dos:"],[data-lieu="miens"]'), k = ev.dataTransfer.getData("text/x-modele"); if (!l || !idDe(k)) return;
      ev.preventDefault(); const d = l.dataset.lieu === "miens" ? "" : l.dataset.lieu.slice(4);
      MesModeles.range(idDe(k), d).then(ok => ok && dit(d ? `Rangé dans « ${d} »` : "Sorti de son dossier"));
    });
    racine.addEventListener("atelier-ferme", () => { clearTimeout(minute); apercuFin(); R = null; const b = document.getElementById("rail-modeles"); if (b) b.classList.remove("on"); });
  }
  function peintFiche() { const a = R && R.querySelector(".mm-fiche"); if (a) a.innerHTML = ficheHtml(familles(), miens(), MesModeles.dossiers()); }
  async function ouvre(o) {
    o = o || {}; if (o.lieu) lieu = o.lieu;
    const r = await window.ATELIER_FENETRE("modeles", "Modèles", 980, 660); if (!r) return;
    if (r !== R) { R = r; prete(r); }
    MesModeles.charge(); peint();
    const b = document.getElementById("rail-modeles"); if (b) b.classList.add("on");
    const i = R.querySelector("[data-q]"); if (i) i.focus();
  }
  return { ouvre, peint, ouverte: () => !!(R && R.isConnected) };
})();
{ const b = document.getElementById("rail-modeles"); if (b) b.onclick = () => GestionModeles.ouvre(); }
