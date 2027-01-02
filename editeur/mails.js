/* Origami Atelier : la fenêtre « Mails » (bouton ✉ de la barre de gauche). Deux onglets : « Boîte », les mails d'une ou de plusieurs boîtes reliées
   (mails-boite.js), et « Modèles », la bibliothèque : les mails automatiques du site (ceux que les réservations et les formulaires envoient), ceux de la
   personne, rangés en dossiers, et les modèles de départ, tous montrés pour de vrai. Un double-clic ouvre le créateur (mails-createur.js) ; « Écrire
   avec… » mène à l'envoi (mails-envois.js).
     mailsOuvre()                       là où on en était : la boîte si une est reliée, sinon les modèles ; { boite: 1 } ou { biblio: 1 } pour choisir
     mailsOuvre({ id })                 ce modèle dans le créateur
     mailsOuvre({ ecrire: { a, modele, valeurs, envoie } })      un mail par personne, avec un modèle (mails-envois.js)
     await mailsChoisit({ pour, id, variables, exemple })        la personne choisit un modèle : son numéro, ou null
   Quand un modèle change, « mails-change » part sur window ({ detail: { id } }). */
"use strict";
const Mails = (() => {
  const M = MailsMoteur, MM = MailsModeles, EC = MailsEcran, T = EC.trait;
  const FAMILLES = MailsModeles.FAMILLES;
  const nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(), GOUTS = "mep-mails";
  const gouts = (() => { try { return Object.assign({ tu: 0, allure: "" }, JSON.parse(localStorage.getItem(GOUTS) || "{}")); } catch (e) { return { tu: 0, allure: "" }; } })(), note = () => { try { localStorage.setItem(GOUTS, JSON.stringify(gouts)); } catch (e) {} };
  let R = null, ecran = null, choix_ = null;      // ecran : { nom, ferme() } ; choix_ : ce qu'attend mailsChoisit
  let lieu = gouts.lieu || "auto", choisi = null, mots = "", defile = {};

  /* ---------- la fenêtre ---------- */
  async function fenetre() {
    const r = await window.ATELIER_FENETRE("mails", "Mails", 1180, 760); if (!r) return null;
    if (r !== R) {
      R = r; ecran = null; r.classList.add("ml-racine"); tientClavier(r);
      r.addEventListener("atelier-ferme", () => { if (R !== r) return; if (ecran && ecran.ferme) ecran.ferme(); ecran = null; R = null; const c = choix_; choix_ = null; if (c) c.fin(null); const b = document.getElementById("rail-mails"); if (b) b.classList.remove("on"); }, { once: true });
    }
    const b = document.getElementById("rail-mails"); if (b) b.classList.add("on");
    if (!fenetre.pret) fenetre.pret = Promise.all([MM.lisIdentite(), Polices.charge(), MM.charge(), MM.choisitPhotos()]).catch(e => console.warn(e));      // ce que le site dit de lui-même, ses polices, ses photos : lus une fois
    return R;
  }
  /* Un bouton ou une feuille qui s'en va pendant qu'on s'en sert rend le clavier à la page : la touche suivante (⌫, e…) agirait sur l'objet choisi derrière la fenêtre. Tant qu'on n'a pas cliqué ailleurs, elle revient ici. */
  function tientClavier(r) {
    const D = r.ownerDocument, V = D.defaultView, F = r.closest(".flot") || r; let ici = true;
    const ou = ev => { ici = F.contains(ev.target); }, part = () => { const a = D.activeElement; if (a && a !== D.body && !F.contains(a)) ici = false; }, touche = ev => {
      if (!ici || ev.target !== D.body || !F.isConnected || R !== r || !W()) return; const z = [...W().querySelectorAll(".ml-voile")].pop() || W(), x = {}; ["key", "code", "location", "ctrlKey", "metaKey", "altKey", "shiftKey", "repeat", "isComposing"].forEach(k => { x[k] = ev[k]; });
      ev.stopImmediatePropagation(); z.focus({ preventScroll: true }); if (!z.dispatchEvent(new V.KeyboardEvent("keydown", Object.assign(x, { bubbles: true, cancelable: true })))) ev.preventDefault();
    };
    D.addEventListener("pointerdown", ou, true); D.addEventListener("focusin", ou, true); V.addEventListener("blur", part); V.addEventListener("keydown", touche, true);
    r.addEventListener("atelier-ferme", () => { D.removeEventListener("pointerdown", ou, true); D.removeEventListener("focusin", ou, true); V.removeEventListener("blur", part); V.removeEventListener("keydown", touche, true); }, { once: true });
  }
  const W = () => R && R.firstElementChild, dit = (t, x) => { if (W()) EC.mot(W(), t, x); };
  async function quitte() { if (ecran && ecran.ferme) await ecran.ferme(); ecran = null; }

  async function ouvre(x) {
    x = x || {}; const r = await fenetre(); if (!r) return null; if (!r.firstElementChild) r.innerHTML = `<div class="ml ml-bi"><p class="ml-attend">Les modèles arrivent…</p></div>`;
    await fenetre.pret; if (R !== r) return null;
    if (x.ecrire) return ecrit(x.ecrire); if (x.boite) return boite(typeof x.boite === "object" ? x.boite : {}); if (x.id) { if (MM.lit(x.id) || mailsPrend(x.id)) return cree(x.id); }
    if (x.biblio) await biblio(); else if (!ecran) await (MailsPorte.comptes().length && gouts.onglet !== "modeles" ? boite() : biblio()); return ecran;
  }

  /* ---------- la boîte mail ---------- */
  async function boite(o) {           // o : { fil: { b, id }, ecrire: un mail commencé }
    if (!await fenetre()) return; if (!MailsPorte.comptes().length) return relie(null, o); await quitte(); gouts.onglet = "boite"; note();
    ecran = MailsBoite.ouvre(R, Object.assign({ modeles: () => biblio(), relie: id => relie(id), reprend: id => reprend(id), retouche: (m, suite) => creeProvisoire(m, y => boite({ ecrire: suite(y) }), { mot: "Mail", motEcrire: "Revenir au mail" }),
      chacun: x => { let ici_ = x; ecrit({ a: x.a, modele: x.corps === "modele" ? x.modele : enLettre(x), valeurs: x.valeurs, pieces: x.pieces, boite: x.b, motRetour: "Mail", retour: () => boite(ici_ ? { ecrire: ici_ } : {}), parti: () => { if (ici_) { ici_ = null; MailsPorte.ecrits.ote(x.id); if (x.brouillon) MailsPorte.appel(x.b, "brouillonRetire", x.brouillon).then(() => MailsPorte.sonde(x.b), () => {}); } } }); },
      plusieurs: x => ecrit(Object.assign({ retour: () => boite({ envoi: x.relance }), motRetour: "Boîte" }, x)) }, o)); return ecran;
  }
  async function relie(id, o) {       // le guide pour relier une boîte, ou mettre son script à jour
    await quitte(); const vers = () => MailsPorte.comptes().length ? boite(o) : biblio(); ecran = MailsRelie.ouvre(R, { maj: id || null, motRetour: MailsPorte.comptes().length ? "Boîte" : "Modèles", retour: vers, fait: () => boite(o), reprend: id_ => reprend(id_) }); return ecran;
  }
  async function reprend(id) {        // ce que garde l'appli Boîte mail : des modèles, des phrases, des pieds de page, à choisir
    const w = W(); if (!w) return; await MM.charge();
    await MailsReprise.ouvre(w, id, { dit, tais: () => w.querySelectorAll(":scope>.ml-mot").forEach(x => x.remove()), fini: x => {
      const n = x.modeles.length, b = x.blocs.length, p = x.phrases.length, l = [n && `${n} modèle${n > 1 ? "s" : ""}`, b && `${b} morceau${b > 1 ? "x" : ""}`, p && `${p} phrase${p > 1 ? "s" : ""}`].filter(Boolean), t = (l.length > 1 ? l.slice(0, -1).join(", ") + " et " + l[l.length - 1] : l[0]) + (n + b + p > 1 ? " sont arrivés." : n ? " est arrivé." : b ? " est arrivé." : " est arrivée."), va = () => { lieu = "dos:" + MailsReprise.DOSSIER; gouts.lieu = lieu; mots = ""; choisi = "moi:" + x.modeles[0].id; };
      if (!n) return dit(t); if (ecran && ecran.nom === "biblio") { va(); peint(); return dit(t); } dit(t, { geste: "Les voir", fait: () => { va(); biblio(); } });
    } });
  }

  /* ---------- le créateur et l'envoi, dans la même fenêtre ---------- */
  async function cree(id, o) {        // o : { modele (un neuf, gardé au premier changement), ou }
    o = o || {}; const m = o.modele || MM.lit(id); if (!m || !R) return; const ou = o.ou || (MM.estDuSite(m.id) ? "site" : "moi"), c = choix_;
    await quitte(); if (ou === "moi") MM.rapporte(m).catch(e => console.warn(e));
    const s = MailsCreateur.ouvre(R, m, { ou, neuf: !!o.modele && !o.garde, retour: () => { if (ou === "site") choisi = "site:" + m.id; else if (MM.miens().some(x => x.id === m.id)) { choisi = "moi:" + m.id; } biblio(); }, ecrit: x => ecrit({ modele: x, retour: () => cree(m.id, { modele: x, ou, garde: 1 }) }), choisit: c ? x => c.fin(x.id) : null });
    ecran = { nom: "createur", ferme: s.ferme, createur: s }; return ecran;
  }
  async function ecrit(x) {
    const r = await fenetre(); if (!r) return; await fenetre.pret; if (!x.envoie && !x.modele && (x.a || []).length === 1 && MailsPorte.comptes().length) return boite({ ecrire: { a: x.a, valeurs: x.valeurs || {} } });      // une seule personne, sans modèle : un mail ordinaire
    await quitte(); const retour = x.retour || (() => biblio()); ecran = MailsEnvois.ouvre(R, Object.assign({}, x, { retour, suit: id => boite({ envoi: id }), motRetour: x.retour ? x.motRetour || "Retour" : "Modèles", modifie: (m, etat) => creeProvisoire(m, y => ecrit(Object.assign({}, x, etat, { modele: y }))) })); return ecran;
  }
  function enLettre(x) {              // ce qui est tapé dans un mail ordinaire, prêt pour plusieurs : « Bonjour Camille » devient le prénom de chacun
    const m = MM.neuf("mot"), p = String((x.a[0] || {}).prenom || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); let h = M.lave(MailsLecture.propre(x.html)).replace(/\[Prénom\]/g, "{{prenom}}").replace(/\[Nom\]/g, "{{nom}}"); if (p) h = h.replace(new RegExp(`(Bonjour|Bonsoir|Salut|Coucou|Hello|Chère?|Ch[eè]re?)((?:\\s|&nbsp;)+)${p}(?![\\p{L}-])`, "giu"), "$1$2{{prenom}}");
    return Object.assign(m, { id: nouvelId(), nom: "", objet: x.objet, b: [Object.assign(m.b[0], { h })] });
  }
  async function creeProvisoire(m, suite, mots_) {      // retoucher un mail pour cet envoi-là, sans changer le modèle
    await quitte(); const s = MailsCreateur.ouvre(R, Object.assign(M.copieDe(m), { id: nouvelId() }), Object.assign({ ou: "rien", mot: "Envoi", motEcrire: "Revenir à l'envoi", retour: x => suite(x), ecrit: x => suite(x) }, mots_)); ecran = { nom: "createur", ferme: s.ferme, createur: s };
  }

  /* ---------- la bibliothèque ---------- */
  const duSite = () => Object.values(MM.duSite()), departs = () => MM.DEPARTS;
  const neufDe = d => MM.neuf(d.id, { tu: gouts.tu, allure: gouts.allure, photos: 1 }), fiches = new Map();
  function cartes() {                 // ce que montre le lieu choisi : [{ k, titre, l: [{ cle, nom, dit, m() , sorte }] }]
    const c = choix_, S = m => ({ cle: "site:" + m.id, nom: m.nom, dit: (departs().find(d => d.id === m.id) || {}).dit || MM.POURS[m.pour], m: () => m, sorte: "site" }), A = m => ({ cle: "moi:" + m.id, nom: m.nom, dit: [MM.POURS[m.pour], m.dossier].filter(Boolean).join(" · "), m: () => m, sorte: "moi" });
    const D = d => { const k = [d.id, gouts.tu, gouts.allure].join(); return { cle: "dep:" + d.id, nom: d.nom, dit: d.dit, m: () => { if (!fiches.has(k)) fiches.set(k, neufDe(d)); return fiches.get(k); }, sorte: "dep" }; };
    const g = l => { const t = nu(mots); return t ? l.filter(x => nu(x.nom + " " + x.dit).includes(t)) : l; }, auto = d => d.pour !== "libre", site = duSite();
    if (c) { const p = c.pour; return [["Dans le site", site.filter(m => !p || m.pour === p).map(S)], ["Mes modèles", MM.miens().filter(m => !p || m.pour === p).map(A)], ["Partir d'un modèle", departs().filter(d => (p ? d.pour === p : auto(d)) && !MM.duSite()[d.id]).map(D)]].map(([t, l]) => ({ titre: t, l: g(l) })).filter(x => x.l.length); }
    if (mots) return [["Mails automatiques", site.map(S)], ["Mes modèles", MM.miens().map(A)], ["Modèles de départ", departs().map(D)]].map(([t, l]) => ({ titre: t, l: g(l) })).filter(x => x.l.length);
    if (lieu === "auto") return [["resa", "Réservations"], ["form", "Formulaires"]].map(([p, t]) => { const d_ = departs().filter(d => d.pour === p), rang = id => { const i = d_.findIndex(d => d.id === id); return i < 0 ? 99 : i; }; return { titre: t, l: site.filter(m => m.pour === p).map(m => [rang(m.id), S(m)]).concat(d_.filter(d => !MM.duSite()[d.id]).map(d => [rang(d.id), Object.assign(D(d), { absent: 1 })])).sort((a, b) => a[0] - b[0]).map(x => x[1]) }; }).concat([{ titre: "Autres", l: site.filter(m => !/^(resa|form)$/.test(m.pour)).map(S) }]).filter(x => x.l.length);
    if (lieu === "miens") return [{ titre: "", l: MM.miens().map(A) }]; if (lieu.startsWith("dos:")) return [{ titre: "", l: MM.miens().filter(m => m.dossier === lieu.slice(4)).map(A) }];
    return FAMILLES.filter(f => lieu === "dep" || lieu === "fam:" + f.id).map(f => ({ titre: f.nom, l: departs().filter(f.a).map(D) }));
  }
  async function biblio() {
    await quitte(); if (!R) return; const c = choix_; if (!c) { gouts.onglet = "modeles"; note(); }
    R.innerHTML = `<div class="ml ml-bi${c ? " choix" : ""}" tabindex="-1"><header class="ml-haut">${c ? `<b class="ml-titre">${esc(c.titre)}</b>` : `<span class="segs ml-onglets"><button type="button" data-a="boite"></button><button type="button" class="on">Modèles</button></span>`}<input type="search" data-q placeholder="Chercher un modèle…" aria-label="Chercher un modèle" value="${esc(mots)}"><span class="ml-etat"></span>
      <button type="button" data-a="ton" title="Les modèles de départ disent vous, ou tu"></button>${c ? `<button type="button" data-a="aucun">${esc(c.aucun)}</button>` : `<button type="button" data-a="importe" title="Ouvrir un fichier de modèles (.mails.json) reçu ou exporté ailleurs">Importer…</button><button type="button" data-a="neuf" class="fort">＋ Nouveau mail</button>`}<input type="file" accept=".json,application/json" hidden></header>
      <nav class="ml-lieux" aria-label="Les modèles"></nav><div class="ml-liste"></div><aside class="ml-fiche"></aside></div>`;
    ecran = { nom: "biblio", ferme: () => { EC.apercuFin(); EC.ferme(W()); } }; branche(W()); EC.largeurs(W(), { etroit: 900, mince: 680, mini: 360 }); peint(); return ecran;
  }
  function peint() {
    if (!R || !ecran || ecran.nom !== "biblio" || !W().classList.contains("ml-bi")) return; const w = W(), D = MM.dossiers(), n = MM.miens(), q = s => w.querySelector(s);
    if (lieu.startsWith("dos:") && !D.includes(lieu.slice(4))) lieu = "miens";
    const o_ = q('[data-a="boite"]'); if (o_) { const u = MailsPorte.nonLus(); o_.textContent = u ? `Boîte (${u})` : "Boîte"; } q('[data-a="ton"]').textContent = gouts.tu ? "Tutoyer" : "Vouvoyer";
    const b = (v, t, c, x) => `<button type="button" data-lieu="${esc(v)}" class="${lieu === v && !mots ? "on" : ""}${x ? " " + x : ""}"><span>${t}</span><small>${c == null ? "" : c}</small></button>`;
    q(".ml-lieux").innerHTML = choix_ ? "" : b("auto", "Mails automatiques", duSite().length || "") + `<hr>` + b("miens", "Mes modèles", n.length || "") + D.map(d => b("dos:" + d, "▸ " + esc(d), n.filter(m => m.dossier === d).length, "dossier")).join("") + `<button type="button" data-a="dossier" class="ml-neuf"><span>＋ Nouveau dossier</span></button><hr>` + b("dep", "Modèles de départ", departs().length) + FAMILLES.map(f => b("fam:" + f.id, esc(f.nom), departs().filter(f.a).length, "dossier")).join("");
    const L = cartes(), Z = q(".ml-liste"), y = defile[lieu + mots] || 0, tous = L.flatMap(x => x.l); if (choisi && !tous.some(x => x.cle === choisi)) choisi = null;
    const mot = choix_ ? "" : mots ? "" : lieu === "auto" ? `<p class="ml-dit">Ces mails partent tout seuls quand quelqu'un réserve, écrit par un formulaire ou s'inscrit à l'infolettre. Tant qu'il est marqué « Pas encore dans le site », un mail simple part à sa place : l'ouvrir l'y met.</p>` : lieu === "miens" || lieu.startsWith("dos:") ? "" : `<p class="ml-dit">Un double-clic en ouvre un dans le créateur. Ils prennent les couleurs, les polices et les photos du site ; une autre allure se choisit à droite.</p>`;
    const dossier = lieu.startsWith("dos:") && !mots ? `<div class="ml-dossier"><h3>${esc(lieu.slice(4))}</h3><button type="button" data-a="dos-renomme">Renommer</button><button type="button" data-a="dos-exporte">Exporter</button><button type="button" data-a="dos-retire" class="danger">Supprimer le dossier</button></div>` : "";
    const plan = JSON.stringify([mot, dossier, mots, L.map(x => [x.titre, x.l.map(c => c.cle)])]), pareil = plan === Z.__plan && Z.querySelector(".ml-c"); Z.__plan = plan;      // la même liste : les cartes restent en place
    const avant = new Map([...Z.querySelectorAll(".ml-c")].map(e => [e.dataset.cle, e]));
    if (!pareil) Z.innerHTML = mot + dossier + (tous.length ? L.map(x => `${x.titre ? `<h3>${esc(x.titre)}</h3>` : ""}<div class="ml-grille"></div>`).join("") : `<p class="ml-rien2">${mots ? `Aucun modèle ne correspond à « ${esc(mots)} ».` : lieu.startsWith("dos:") ? "Ce dossier est vide : glisser un modèle sur son nom, à gauche." : "Aucun pour l'instant. « ＋ Nouveau mail » part d'une page blanche ; un modèle de départ changé se garde ici tout seul."}</p>`);
    const G = [...Z.querySelectorAll(".ml-grille")], d = w.ownerDocument;
    if (tous.length) L.forEach((x, i) => x.l.forEach(c => {
      let e = avant.get(c.cle); if (!e) { e = d.createElement("div"); e.className = "ml-c"; e.tabIndex = 0; e.setAttribute("role", "button"); e.dataset.cle = c.cle; e.innerHTML = `<i></i><b></b><small></small><em hidden></em>`; }
      e.draggable = c.sorte === "moi"; e.__c = c; const la = e.lastChild, auto = lieu === "auto" && !mots && !choix_; la.hidden = !auto; if (auto) { la.textContent = c.absent ? "Pas encore dans le site" : "Dans le site"; la.className = c.absent ? "" : "la"; } e.classList.toggle("on", c.cle === choisi); e.querySelector("b").textContent = c.nom; e.querySelector("small").textContent = c.dit || ""; if (!pareil) G[i].appendChild(e); EC.vignette(e.firstChild, c.m(), { larg: 640 });
    }));
    Z.scrollTop = y; fiche();
  }
  const carte = cle => { const e = W() && [...W().querySelectorAll(".ml-c")].find(x => x.dataset.cle === cle); return e ? e.__c : null; };
  function fiche() {
    const F = W().querySelector(".ml-fiche"), c = choisi && carte(choisi); if (!c) { F.innerHTML = `<p class="ml-rien2">${choix_ ? "Choisir un modèle : il s'affiche ici en grand." : "Un clic sur un modèle le montre ici. Un double-clic l'ouvre pour le changer."}</p>`; return; }
    const m = c.m(), dep = c.sorte === "dep", auto = m.pour !== "libre", A = `<label class="ml-range">Allure <select data-c="allure"><option value="">D'origine</option>${MM.ALLURES.map(x => `<option value="${x.id}"${gouts.allure === x.id ? " selected" : ""}>${esc(x.nom)}</option>`).join("")}</select></label>`;
    F.innerHTML = `<div class="ml-grand"></div><h4>${esc(c.nom)}</h4><p class="petit">${esc(c.dit || "")}</p>`
      + (choix_ ? `<button type="button" class="fort" data-a="prend">Utiliser ce modèle</button><button type="button" data-a="ouvre">${dep ? "L'ouvrir pour le changer" : "Modifier"}</button>${dep ? A : ""}`
        : dep ? `<button type="button" class="fort" data-a="ouvre">${auto ? "Le mettre dans le site" : "Partir de ce modèle"}</button>${auto ? `<button type="button" data-a="copie">En faire un modèle à moi</button>` : ""}${A}`
          : `<button type="button" class="fort" data-a="ouvre">Modifier</button><button type="button" data-a="ecrire">Écrire avec…</button><button type="button" data-a="double">${c.sorte === "site" ? "Dupliquer dans « Mes modèles »" : "Dupliquer"}</button>${c.sorte === "moi" ? `<button type="button" data-a="renomme">Renommer…</button><label class="ml-range">Dossier <select data-c="dossier"><option value="">Hors dossier</option>${MM.dossiers().map(d => `<option${m.dossier === d ? " selected" : ""}>${esc(d)}</option>`).join("")}<option value="\u0001">Nouveau dossier…</option></select></label>` : ""}<button type="button" data-a="exporte">Exporter…</button><button type="button" data-a="retire" class="danger">${c.sorte === "site" ? "Retirer du site" : "Supprimer"}</button>`);
    EC.vignette(F.querySelector(".ml-grand"), m, { larg: 640 });
  }
  async function agit(a) {
    const c = choisi && carte(choisi), w = W(), dos = lieu.startsWith("dos:") ? lieu.slice(4) : "";
    if (a === "boite") boite(); else if (a === "ton") { gouts.tu = gouts.tu ? 0 : 1; note(); fiches.clear(); peint(); } else if (a === "aucun") choix_.fin(null);
    else if (a === "importe") { const l = MailsPorte.comptes().filter(x => x.sorte === "bm"), fichier = () => w.querySelector("input[type=file]").click(); if (!l.length) fichier(); else EC.menu(w, w.querySelector('[data-a="importe"]'), [["Un fichier de modèles…", fichier], ...l.map(x => [`Ce que garde Boîte mail${l.length > 1 ? ` (${x.email})` : ""}…`, () => reprend(x.id)])], { droite: 1 }); }
    else if (a === "neuf") menuNeuf(w.querySelector('[data-a="neuf"]'));
    else if (a === "dossier") { const n = await EC.question(w, { titre: "Nouveau dossier", champ: "", ph: "Son nom", ok: "Créer" }); if (n) { await MM.dossierNeuf(n); lieu = "dos:" + n; peint(); } }
    else if (a === "dos-renomme") { const n = await EC.question(w, { titre: "Renommer le dossier", champ: dos, ok: "Renommer" }); if (n && n !== dos) { await MM.dossierRenomme(dos, n); lieu = "dos:" + n; peint(); } }
    else if (a === "dos-retire") { const n = MM.miens().filter(m => m.dossier === dos).length; if (!n || await EC.question(w, { titre: `Supprimer le dossier « ${dos} » ?`, texte: `${n > 1 ? `Ses ${n} modèles restent` : "Son modèle reste"} dans « Mes modèles ».`, ok: "Supprimer le dossier", danger: 1 })) { await MM.dossierRetire(dos); lieu = "miens"; peint(); } }
    else if (a === "dos-exporte") exporte(MM.miens().filter(m => m.dossier === dos), dos);
    else if (!c) return; else if (a === "ouvre") prend(c); else if (a === "prend") { const id = await pourLeSite(c); if (id && choix_) choix_.fin(id); }
    else if (a === "ecrire") ecrit({ modele: M.copieDe(c.m()) }); else if (a === "copie") { const m = M.copieDe(c.m()); m.id = nouvelId(); await MM.garde(m); choisi = "moi:" + m.id; lieu = "miens"; peint(); }
    else if (a === "double") { const m = M.copieDe(c.m()); m.id = nouvelId(); M.renumerote(m.b); if (c.sorte === "moi") m.nom += " (copie)"; await MM.garde(m); choisi = "moi:" + m.id; if (c.sorte === "site") lieu = "miens"; peint(); dit(`« ${m.nom} » est dans « Mes modèles ».`); }
    else if (a === "renomme") { const n = await EC.question(w, { titre: "Renommer ce modèle", champ: c.nom, ok: "Renommer" }); if (n) { const m = MM.lit(c.cle.slice(4)); m.nom = n; await MM.garde(m); peint(); } }
    else if (a === "exporte") exporte([c.m()], c.nom);
    else if (a === "retire") { const m = MM.lit(c.cle.replace(/^\w+:/, "")); if (c.sorte === "site") { if (!await EC.question(w, { titre: `Retirer « ${c.nom} » du site ?`, texte: "S'il est choisi dans les réservations ou dans un formulaire, ils reprendront leur mail simple.", ok: "Retirer", danger: 1 })) return; MM.retireSite(m.id); } else await MM.retire(m.id); choisi = null; peint(); dit(`« ${c.nom} » est supprimé.`, { fait: async () => { if (c.sorte === "site") MM.gardeSite(m); else await MM.garde(m); choisi = c.cle; peint(); } }); }
  }
  async function pourLeSite(c) {      // un modèle choisi pour les réservations ou un formulaire vit dans le site : il y est mis s'il n'y est pas ; rend son numéro
    const m = M.copieDe(c.m()); if (c.sorte === "site") return m.id; if (c.sorte === "moi") { await MM.rapporte(m).catch(() => {}); m.id = nouvelId(); M.renumerote(m.b); } delete m.dossier; return MM.gardeSite(m) ? m.id : null;
  }
  async function prend(c) {           // l'ouvre dans le créateur
    if (choix_ && c.sorte !== "site") { const id = await pourLeSite(c); return id && cree(id); }
    if (c.sorte !== "dep") return cree(c.cle.replace(/^\w+:/, "")); const m = M.copieDe(c.m());
    if (m.pour !== "libre") { if (MM.duSite()[m.id]) return cree(m.id); if (!MM.gardeSite(m)) return; return cree(m.id); }
    m.id = nouvelId(); M.renumerote(m.b); cree(m.id, { modele: m, ou: "moi" });
  }
  function menuNeuf(ancre) {
    const neuf = id => { const m = neufDe(MM.DEPARTS.find(d => d.id === id)); m.id = nouvelId(); M.renumerote(m.b); cree(m.id, { modele: m, ou: "moi" }); };
    EC.menu(W(), ancre, [["Page blanche", () => neuf("vide")], ["Un mot tout simple", () => neuf("mot")], ["Une annonce", () => neuf("annonce")], ["Une infolettre", () => neuf("infolettre")], "-", ["Voir tous les modèles de départ", () => { lieu = "dep"; mots = ""; W().querySelector("[data-q]").value = ""; peint(); }]], { droite: 1 });
  }
  async function exporte(l, nom) { if (!l.length) return dit("Il n'y a rien à exporter ici."); dit("Le fichier se prépare…"); EC.telecharge(EC.sansAccent(nom) + ".mails.json", await MM.paquet(l), "application/json"); }
  async function importe(f) { try { const l = await MM.importe(await f.text(), lieu.startsWith("dos:") ? lieu.slice(4) : null); if (!l.length) return; lieu = l[0].dossier ? "dos:" + l[0].dossier : "miens"; choisi = "moi:" + l[0].id; peint(); dit(l.length > 1 ? `${l.length} modèles sont arrivés.` : `« ${l[0].nom} » est arrivé.`); } catch (e) { dit("Ce fichier ne s'ouvre pas : " + e.message); } }

  function branche(w) {
    const d = w.ownerDocument, Z = w.querySelector(".ml-liste");
    w.addEventListener("click", ev => {
      const a = ev.target.closest("[data-a]"), l = ev.target.closest("[data-lieu]"), c = ev.target.closest(".ml-c"); if (a) return agit(a.dataset.a);
      if (l) { lieu = l.dataset.lieu; gouts.lieu = lieu; note(); mots = ""; w.querySelector("[data-q]").value = ""; choisi = null; peint(); return; }
      if (c) { if (ev.detail > 1) return; choisi = c.dataset.cle; w.querySelectorAll(".ml-c").forEach(x => x.classList.toggle("on", x === c)); fiche(); }
    });
    w.addEventListener("dblclick", ev => { const c = ev.target.closest(".ml-c"); if (c) { choisi = c.dataset.cle; prend(c.__c); } });
    w.addEventListener("contextmenu", ev => {
      const e = ev.target.closest(".ml-c"); if (!e) return; ev.preventDefault(); choisi = e.dataset.cle; w.querySelectorAll(".ml-c").forEach(x => x.classList.toggle("on", x === e)); fiche(); const s = e.__c.sorte; if (choix_) return;
      EC.menu(w, { x: ev.clientX, y: ev.clientY }, s === "dep" ? [["Ouvrir", () => agit("ouvre")]] : [["Modifier", () => agit("ouvre")], ["Écrire avec…", () => agit("ecrire")], ["Dupliquer", () => agit("double")], s === "moi" && ["Renommer…", () => agit("renomme")], ["Exporter…", () => agit("exporte")], "-", [s === "site" ? "Retirer du site" : "Supprimer", () => agit("retire"), { danger: 1 }]]);
    });
    w.addEventListener("change", async ev => {
      const i = ev.target, k = i.dataset.c; if (i.type === "file") { const f = i.files[0]; i.value = ""; if (f) importe(f); return; }
      if (k === "allure") { gouts.allure = i.value; note(); fiches.clear(); peint(); } else if (k === "dossier") { let n = i.value; const c = carte(choisi); if (n === "\u0001") { n = await EC.question(w, { titre: "Nouveau dossier", champ: "", ph: "Son nom", ok: "Créer" }); if (!n) return fiche(); } await MM.range(c.cle.slice(4), n); peint(); }
    });
    let minute = 0; w.querySelector("[data-q]").addEventListener("input", ev => { clearTimeout(minute); const v = ev.target.value; minute = setTimeout(() => { mots = v.trim(); peint(); }, 140); });
    Z.addEventListener("scroll", () => { defile[lieu + mots] = Z.scrollTop; });
    w.addEventListener("keydown", ev => {
      if (ev.target.closest("input,select,.ml-voile,.ml-bulle")) { if (ev.key === "Escape" && ev.target.dataset.q != null && ev.target.value) { ev.preventDefault(); ev.target.value = ""; mots = ""; peint(); } return; }
      const c = ev.target.closest(".ml-c"), L = [...w.querySelectorAll(".ml-c")], i = L.indexOf(c || L.find(x => x.dataset.cle === choisi));
      if (ev.key === "Enter" && i >= 0) { ev.preventDefault(); prend(L[i].__c); } else if ((ev.key === "Backspace" || ev.key === "Delete") && choisi && !/^dep:/.test(choisi) && !choix_) { ev.preventDefault(); agit("retire"); }
      else if (/^Arrow/.test(ev.key) && L.length) { const g = i < 0 ? L[0] : L[Math.max(0, Math.min(L.length - 1, i + ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -parRang(L), ArrowDown: parRang(L) })[ev.key]))]; ev.preventDefault(); g.focus(); choisi = g.dataset.cle; L.forEach(x => x.classList.toggle("on", x === g)); fiche(); }
    });
    const parRang = L => { const y = L[0].getBoundingClientRect().top; let n = 0; while (L[n] && Math.abs(L[n].getBoundingClientRect().top - y) < 4) n++; return Math.max(1, n); };
    /* un modèle à soi se range en le glissant sur un dossier ; un fichier de modèles s'ouvre en le lâchant ici */
    let porte = null; const dossierDe = ev => { const b = ev.target.closest('[data-lieu^="dos:"],[data-lieu="miens"]'); return b && porte ? b : null; }, fichier = ev => [...(ev.dataTransfer || { types: [] }).types].includes("Files");
    w.addEventListener("dragstart", ev => { const c = ev.target.closest && ev.target.closest(".ml-c"); if (!c || c.__c.sorte !== "moi") return ev.preventDefault(); porte = c.dataset.cle.slice(4); ev.dataTransfer.effectAllowed = "move"; ev.dataTransfer.setData("text/plain", c.__c.nom); });
    w.addEventListener("dragover", ev => { const b = dossierDe(ev); if (b || fichier(ev)) { ev.preventDefault(); ev.dataTransfer.dropEffect = b ? "move" : "copy"; } w.querySelectorAll(".vise").forEach(x => x.classList.toggle("vise", x === b)); if (b) b.classList.add("vise"); });
    w.addEventListener("dragend", () => { porte = null; w.querySelectorAll(".vise").forEach(x => x.classList.remove("vise")); });
    w.addEventListener("drop", async ev => { const b = dossierDe(ev), id = porte; porte = null; if (b) { ev.preventDefault(); await MM.range(id, b.dataset.lieu === "miens" ? "" : b.dataset.lieu.slice(4)); peint(); } else if (fichier(ev)) { ev.preventDefault(); const f = ev.dataTransfer.files[0]; if (f) importe(f); } });
  }
  const repeint = () => { if (ecran && ecran.nom === "biblio") { clearTimeout(repeint.t); repeint.t = setTimeout(peint, 60); } };
  window.addEventListener("mails-change", repeint); window.addEventListener("mes-mails", repeint); window.addEventListener("boites-change", ev => { if (/^(dossiers|comptes)$/.test((ev.detail || {}).quoi)) repeint(); });

  /* ---------- choisir un modèle pour quelqu'un d'autre ---------- */
  function choisit(o) {               // une réservation, un formulaire : lequel de ces mails envoyer ?
    o = o || {}; if (choix_) { const c = choix_; choix_ = null; c.fin(null); } MM.plusDeVariables(o.pour, o.variables);
    return new Promise(async rends => {
      const c = { pour: o.pour, titre: o.titre || (o.pour === "form" ? "Choisir le mail du formulaire" : o.pour === "resa" ? "Choisir le mail des réservations" : "Choisir un modèle"), aucun: "Annuler", fin: id => { if (choix_ === c) { choix_ = null; window.ATELIER_FENETRE.ferme("mails"); } rends(id); } };
      if (!await fenetre()) return rends(null); await fenetre.pret; choix_ = c; mots = ""; choisi = o.id ? "site:" + o.id : null; await biblio();
      const e = choisi && W() && [...W().querySelectorAll(".ml-c")].find(x => x.dataset.cle === choisi); if (e) e.scrollIntoView({ block: "center" });
    });
  }

  /* Annuler et Rétablir, venus des menus de l'appli Mac : dans le créateur, ils défont le mail ; ailleurs, la page. */
  const page_ = window.atelier, menu_ = (sens, refaire) => () => {
    const e = MailsEcrire.actif(); if (e) return void e.execCommand(refaire ? "redo" : "undo");      // on écrit un mail : c'est lui qui se défait
    const c = MailsCreateur.ici(); if (!c || !c.actif()) return page_[sens]();
    const a = c.W.ownerDocument.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(range|checkbox|color)$/.test(a.type)) a.ownerDocument.execCommand(refaire ? "redo" : "undo"); else c.annule(refaire);
  };
  window.atelier = Object.assign({}, page_, { annuler: menu_("annuler", false), retablir: menu_("retablir", true) });
  if (window.atelierCommande) atelierCommande({ menu: "Présentation", titre: "Mails…", nom: "mails" }, () => ouvre());
  return { ouvre, choisit, ecran: () => ecran, racine: () => R, peint };
})();
const mailsOuvre = o => Mails.ouvre(o), mailsChoisit = o => Mails.choisit(o);
{ const b = document.getElementById("rail-mails"); if (b) b.onclick = () => Mails.ouvre(); }
