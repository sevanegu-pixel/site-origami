/* Origami Atelier : enregistrer dans l'ordinateur, envoyer en ligne quand il y a une connexion (dans l'appli Mac seulement ; ailleurs,
   synchro vaut null et l'éditeur enregistre chez GitHub comme avant).
   Le site vit dans un dossier du Mac (voir mac.js). « Enregistrer » y écrit mise-en-page.json et garde une copie dans l'historique d'ici.
   Un site relié à un dépôt (site.depot) part ensuite tout seul, dès qu'il y a une connexion et la clé : passe() compare trois états,
     base : ce que cet ordinateur et le dépôt avaient en commun la dernière fois · ici : le dossier · en ligne : le dépôt
   page par page pour la mise en page, champ par champ pour le rangement des fichiers. Ce qui n'a changé que d'un côté va de l'autre. Une page
   changée des deux côtés se demande à la personne ; en attendant sa réponse, chaque côté garde la sienne. Les médias ne font que s'ajouter :
   seul « Effacer » de l'explorateur en retire (etat.moins), et ce qui a été effacé en ligne part à la corbeille du Mac.
   Dans etat/ (dossier caché du site) : synchro.json, base-mise-en-page.json, base-mediatheque.json, brouillon.json, historique.json et
   historique/<numéro>.json. */
"use strict";
const synchro = (() => {
  const D = window.ATELIER_DISQUE;
  if (!D) return null;
  const MEP = "mise-en-page.json", MED = "mediatheque.json", DOSSIERS = ["photos", "videos", "fichiers"], LOURD = 40e6, GARDE = 300;
  const NOM = /^[A-Za-z0-9_~-][\w.~-]*\.\w+$/;      // un nom que les pages du site savent demander
  let E = { base: "", medias: [], moins: [], tard: "", envoye: 0 }, bMep = { pages: {} }, bMed = { dossiers: {}, fiches: {} };
  let enCours = null, encore = false, erreur = "", essais = 0, minuterie = 0, attend = 0, vue = "";
  const lie = () => !!site.depot;
  const dedans = d => d && typeof d === "object" && !Array.isArray(d) ? d : {};
  const lisJson = async (c, sinon) => { const t = await D.texte(c); if (t == null) return sinon; try { return JSON.parse(t); } catch (e) { return sinon; } };
  const formeMep = d => { d = dedans(d); d.pages = dedans(d.pages); for (const k in d.pages) if (!d.pages[k] || typeof d.pages[k] !== "object") delete d.pages[k]; return d; };
  const formeMed = d => ({ dossiers: dedans(dedans(d).dossiers), fiches: dedans(dedans(d).fiches) });
  const tri = o => { const r = {}; Object.keys(o).sort().forEach(k => { r[k] = o[k]; }); return r; };
  const ecritMep = d => JSON.stringify(d, null, 1) + "\n", ecritMed = r => JSON.stringify({ dossiers: tri(r.dossiers), fiches: tri(r.fiches) }, null, 1) + "\n";
  const pareil = (a, b) => a === b || nuJadis(a) === nuJadis(b);      // deux entrées qui disent la même chose, écrites autrement
  const S = () => jadis ? jadis.store : store;      // la mise en page d'aujourd'hui, même pendant qu'on en regarde une ancienne

  let file = Promise.resolve();
  const seul = fn => { const p = file.then(fn, fn); file = p.catch(() => {}); return p; };      // ce qui lit puis écrit le dossier passe un par un
  const noteEtat = () => D.ecrit("etat/synchro.json", JSON.stringify(E));

  /* ---------- à l'ouverture ---------- */
  async function prepare() {          // rend la mise en page du dossier ; le tout premier jour, ce qui vient d'être copié sert de base commune
    let d = await lisJson(MEP, null);
    if (!d) { const h = (await lisJson("etat/historique.json", []))[0]; d = h ? await lisJson(`etat/historique/${h.id}.json`, {}) : {}; }      // un fichier abîmé : le dernier enregistrement gardé ici
    d = formeMep(d);
    const e = await lisJson("etat/synchro.json", null);
    if (e) {
      E = Object.assign(E, e); bMep = formeMep(await lisJson("etat/base-mise-en-page.json", {})); bMed = formeMed(await lisJson("etat/base-mediatheque.json", {}));
    } else {
      bMep = copie(d); bMed = formeMed(dedans(await lisJson("editeur/medias.json", {})).rangement);
      E.medias = [].concat(...DOSSIERS.map(x => (site[x] || []).map(n => x + "/" + n)));
      if (await D.texte(MED) == null) await D.ecrit(MED, ecritMed(bMed));
      await D.ecrit("etat/base-mise-en-page.json", JSON.stringify(bMep)); await D.ecrit("etat/base-mediatheque.json", JSON.stringify(bMed)); await noteEtat();
    }
    if (!(await lisJson("etat/historique.json", [])).length) await noteHistoire(ecritMep(d), "Point de départ");
    if (!localStorage.getItem(BROUILLON)) { const b = await D.texte("etat/brouillon.json"); if (b && b !== "null") try { JSON.parse(b); localStorage.setItem(BROUILLON, b); } catch (x) {} }
    await listeFichiers();
    return d;
  }
  const poids = {};
  async function listeFichiers() {    // ce qu'il y a dans les dossiers du site, tel que le Finder le montre
    for (const d of DOSSIERS) {
      const l = await D.liste(d).catch(() => null); if (!l) continue;
      site[d] = l.filter(f => !f.dossier && NOM.test(f.nom)).map(f => { poids[d + "/" + f.nom] = f.taille; return f.nom; }).sort();
      const non = l.filter(f => !f.dossier && !NOM.test(f.nom)).map(f => f.nom);
      if (non.length && !refuses.has(non.join())) { refuses.add(non.join()); dit(`Dans le dossier « ${d} », ${non.length > 1 ? non.length + " fichiers ont un nom que le site ne peut pas prendre" : "« " + non[0] + " » a un nom que le site ne peut pas prendre"} (espaces, accents). Les ajouter par « Fichiers », qui les renomme.`, 14000); }
    }
    return poids;
  }
  const refuses = new Set();

  /* ---------- enregistrer ici ---------- */
  async function enregistre() {
    await avantSortie().catch(e => console.warn(e));      // les fichiers que le site attend (son icône, une police venue d'un autre site) : d'abord
    const cles = [...sales], pris = {}; cles.forEach(k => { pris[k] = JSON.stringify(store.pages[k] || null); });
    const msg = "Mise en page : " + cles.join(", ") + noteReprise();
    try {
      await seul(async () => {
        const d = formeMep(await lisJson(MEP, {}));
        cles.forEach(k => { if (pris[k] === "null") delete d.pages[k]; else d.pages[k] = JSON.parse(pris[k]); });
        const t = ecritMep(d);
        await D.ecrit(MEP, t); await noteHistoire(t, msg);
      });
    } catch (e) { etat(); alert("Pas enregistré : " + e.message + ". Vos modifications restent gardées par l'appli."); return false; }
    cles.forEach(k => {               // ce qui a encore changé pendant l'écriture reste à enregistrer
      if (pris[k] === "null") delete base[k]; else base[k] = pris[k];
      if (JSON.stringify(store.pages[k] || null) === pris[k]) sales.delete(k);
    });
    noteBrouillon(); reprises = []; histoire = null;
    D.retire("etat/brouillon.json").catch(() => {});
    dit(!lie() ? "Enregistré sur cet ordinateur" : !jeton ? "Enregistré sur cet ordinateur. Pour l'envoyer en ligne, relier l'appli au site (bouton ⚙)" : navigator.onLine ? "Enregistré sur cet ordinateur, envoi en ligne…" : "Enregistré sur cet ordinateur. Il partira en ligne dès qu'il y aura une connexion");
    passe();
    return true;
  }

  /* ---------- l'historique d'ici ---------- */
  async function noteHistoire(texte, msg) {
    const l = await lisJson("etat/historique.json", []), id = Date.now().toString(36);
    await D.ecrit(`etat/historique/${id}.json`, texte);
    l.unshift({ id, quand: Date.now(), msg });
    for (const vieux of l.splice(GARDE)) await D.retire(`etat/historique/${vieux.id}.json`).catch(() => {});
    await D.ecrit("etat/historique.json", JSON.stringify(l));
  }
  const listeHistoire = async () => (await lisJson("etat/historique.json", [])).map(x => ({ sha: "local:" + x.id, commit: x.commit || "", quand: new Date(x.quand), msg: x.msg || "", qui: "" }));
  async function version(ref) {       // le fichier d'un enregistrement gardé ici
    const d = await lisJson(`etat/historique/${ref.slice(6)}.json`, null);
    if (!d) throw new Error("cet enregistrement n'est plus dans le dossier du site");
    return formeMep(d);
  }

  /* ---------- les fichiers et leur rangement (appelé par mediatheque.js) ---------- */
  const rangement = async () => formeMed(await lisJson(MED, {}));
  async function pose(applique, moins) {      // applique : (rangement) → rangement ; moins : les fichiers à retirer pour de bon
    const r = await seul(async () => {
      const neuf = applique(await rangement());
      await D.ecrit(MED, ecritMed(neuf));
      for (const c of moins || []) { await D.retire(c); if (E.medias.includes(c) && !E.moins.includes(c)) E.moins.push(c); }
      if (moins && moins.length) await noteEtat();
      return neuf;
    });
    bientot(1500);
    return r;
  }

  /* ---------- réunir ---------- */
  function reunit(b, i, l, dehors) {  // les pages : b (base), i (ici), l (en ligne) ; dehors(k) : cette page a ici des modifications pas encore enregistrées
    const r = { pages: {}, conflits: [], attente: [], venus: [] };
    new Set([...Object.keys(b), ...Object.keys(i), ...Object.keys(l)]).forEach(k => {
      const ici_ = !pareil(i[k], b[k]), la = !pareil(l[k], b[k]);
      let v = i[k];
      if (la && pareil(i[k], l[k])) v = l[k];
      else if (la && ici_) r.conflits.push(k);
      else if (la && dehors(k)) r.attente.push(k);
      else if (la) { v = l[k]; r.venus.push(k); }
      if (v) r.pages[k] = v;
    });
    return r;
  }
  function reunitRangement(b, i, l) { // champ par champ ; le même champ changé des deux côtés : celui d'ici
    const r = { dossiers: {}, fiches: {} };
    ["dossiers", "fiches"].forEach(q => new Set([...Object.keys(i[q]), ...Object.keys(l[q])]).forEach(k => {
      const x = b[q][k], y = i[q][k], z = l[q][k], dit_ = v => JSON.stringify(v === undefined ? null : v);
      if (!y || !z) { const reste = y || z; if (!x || dit_(reste) !== dit_(x)) r[q][k] = reste; return; }      // retiré d'un côté : il s'en va, sauf si l'autre côté l'a créé ou changé depuis
      const v = {};
      new Set([...Object.keys(y), ...Object.keys(z)]).forEach(c => { const w = dit_(y[c]) !== dit_((x || {})[c]) ? y[c] : z[c]; if (w !== undefined && w !== null) v[c] = w; });
      r[q][k] = v;
    }));
    return r;
  }
  async function demandeConflits(cles, tete) {      // rend { page: "ici" ou "la" }, ou null : plus tard
    if (dlg.hasAttribute("open") || enTexte || jadis) return null;
    return new Promise(rends => {
      const nom = k => `${esc(nomCle(k))} <small>(${esc(titreVersion(k.slice(0, k.indexOf("/"))))})</small>`;
      dlg.innerHTML = `<h3 data-conflit>Changé ici et en ligne</h3><p>${cles.length > 1 ? "Ces pages ont été modifiées" : "Cette page a été modifiée"} sur cet ordinateur, et aussi en ligne depuis le dernier envoi. Laquelle garder ?</p>
        <div class="choix-reprise">${cles.map((k, n) => `<div class="conflit"><b>${nom(k)}</b><label><input type="radio" name="cf${n}" value="ici" checked><span>Celle de cet ordinateur</span></label><label><input type="radio" name="cf${n}" value="la"><span>Celle qui est en ligne</span></label></div>`).join("")}</div>
        <p class="petit">L'autre n'est pas perdue : elle reste dans l'historique (bouton 🕘).</p>
        <div class="pied"><button data-x>Plus tard</button><button class="fort" data-ok>Garder ce choix</button></div>`;
      let fini = false; const fin = r => { if (fini) return; fini = true; dlg.removeEventListener("close", ferme); if (dlg.hasAttribute("open")) fermeDlg(); rends(r); }, ferme = () => fin(null);
      $("[data-x]", dlg).onclick = () => fin(null);
      $("[data-ok]", dlg).onclick = () => { const r = {}; cles.forEach((k, n) => { r[k] = $(`[name="cf${n}"]:checked`, dlg).value; }); fin(r); };
      ouvreDlg(); dlg.addEventListener("close", ferme);
    });
  }

  /* ---------- envoyer et recevoir ---------- */
  const enLigneMep = async ref => formeMep(await fichierDu(ref));
  async function enLigneMed(ref) {
    let j;
    try { j = await ghLit(`/contents/${MED}?ref=${ref}`); } catch (e) { if (/introuvable/.test(e.message)) return formeMed({}); throw e; }
    if (!j.content) j = await ghLit("/git/blobs/" + j.sha);
    return formeMed(JSON.parse(deb64(j.content)));
  }
  const ecritLa = async (chemin, corps, methode) => {
    const r = await fetch("https://api.github.com/repos/" + site.depot + chemin, { method: methode || "POST", headers: { Authorization: "Bearer " + jeton, Accept: "application/vnd.github+json" }, body: JSON.stringify(corps) });
    if (!r.ok) throw Object.assign(new Error(r.status === 401 ? "la clé n'est plus valable" : r.status === 403 || r.status === 404 ? "la clé n'a pas le droit d'écrire dans le site" : "erreur " + r.status), { code: r.status });
    return r.json();
  };
  const neufs = () => [].concat(...DOSSIERS.map(d => (site[d] || []).map(n => d + "/" + n))).filter(c => !E.medias.includes(c));
  const ecartsMep = async () => { const d = formeMep(await lisJson(MEP, {})); return [...new Set([...Object.keys(d.pages), ...Object.keys(bMep.pages)])].filter(k => !pareil(d.pages[k], bMep.pages[k])); };
  async function compte() {           // ce qui n'est pas encore en ligne
    if (!lie()) return attend = 0;
    return attend = (await ecartsMep()).length + neufs().length + E.moins.length + (ecritMed(await rangement()) === ecritMed(bMed) ? 0 : 1);
  }
  function passe(o) {                 // un aller-retour avec le dépôt ; rend true quand les deux côtés disent la même chose
    if (enCours) { encore = true; return o && o.insiste ? enCours.then(() => passe(o)) : enCours; }
    clearTimeout(minuterie);
    enCours = (async () => {
      let bon = false;
      try {
        await listeFichiers();
        if (!lie()) return true;
        if (!navigator.onLine) throw new Error("pas de connexion");
        dis("part"); bon = await tour(o || {}); erreur = ""; essais = 0;
      } catch (e) {
        erreur = /fetch|Load failed|network|répond pas/i.test(e.message) ? "pas de connexion" : e.message; essais++;
        if (o && o.insiste) alert("Pas envoyé en ligne : " + erreur + ". Tout est gardé sur cet ordinateur.");
      }
      await compte().catch(() => {}); dis("");
      if (o && o.insiste && bon) dit("Tout est en ligne. L'aperçu se met à jour d'ici deux minutes.");
      return bon;
    })();
    enCours.finally(() => { enCours = null; if (encore) { encore = false; bientot(500); } else if (erreur && !/clé/.test(erreur)) bientot(Math.min(600000, 30000 * essais)); });
    return enCours;
  }
  const bientot = ms => { clearTimeout(minuterie); minuterie = setTimeout(() => passe(), ms); };
  async function tour(o, n) {
    const tete = (await ghLit("/git/ref/heads/" + site.branche)).object.sha, bouge = tete !== E.base;
    if (!bouge && !(await compte())) return true;
    // ce qu'il y a en ligne
    const [lMep, lMed, arbre] = await Promise.all([bouge ? enLigneMep(tete) : copie(bMep), bouge ? enLigneMed(tete) : copie(bMed), ghLit(`/git/trees/${tete}?recursive=1`)]);
    const la = arbre.truncated ? null : (arbre.tree || []).filter(x => x.type === "blob" && /^(photos|videos|fichiers)\/[^/]+$/.test(x.path)).map(x => x.path);
    // les médias : ceux d'en ligne arrivent, ceux effacés en ligne partent à la corbeille, ceux d'ici s'en vont
    const ici = () => [].concat(...DOSSIERS.map(d => (site[d] || []).map(x => d + "/" + x)));
    if (la && bouge) {
      const venus = la.filter(c => !ici().includes(c) && !E.moins.includes(c)), partis = E.medias.filter(c => !la.includes(c) && ici().includes(c));
      for (const c of venus) { const r = await fetch(`https://raw.githubusercontent.com/${site.depot}/${tete}/${c.split("/").map(encodeURIComponent).join("/")}`); if (!r.ok) throw new Error("un fichier du site n'arrive pas : " + c); await D.ecrit(c, await r.blob()); }
      for (const c of partis) await D.retire(c);
      if (venus.length || partis.length) { await listeFichiers(); xpMedias.rafraichit(); }
    }
    const plus = la ? ici().filter(c => !la.includes(c)) : neufs(), moins = E.moins.filter(c => !la || la.includes(c));
    const lourds = plus.filter(c => (poids[c] || 0) > LOURD);
    if (lourds.length && !refuses.has(lourds.join())) { refuses.add(lourds.join()); dit(`${lourds.length > 1 ? lourds.length + " fichiers pèsent" : "« " + lourds[0].split("/")[1] + " » pèse"} plus de 40 Mo : ${lourds.length > 1 ? "ils restent" : "il reste"} sur cet ordinateur, GitHub ne le prendrait pas.`, 12000); }
    const partent = plus.filter(c => !lourds.includes(c));
    // la mise en page et le rangement
    const dMep = formeMep(await lisJson(MEP, {})), dMed = await rangement(), R = reunit(bMep.pages, dMep.pages, lMep.pages, k => sales.has(k));
    let choix = {};
    if (R.conflits.length) {
      const c = o.insiste || E.tard !== tete ? await demandeConflits(R.conflits, tete) : null;
      if (c) choix = c; else { E.tard = tete; if (!dlg.hasAttribute("open")) dit("Une page a changé ici et en ligne : « Fichier, Envoyer en ligne maintenant » demandera laquelle garder", 9000); }
    }
    const enSuspens = R.attente.concat(R.conflits.filter(k => !choix[k]));
    R.conflits.forEach(k => { if (choix[k] === "la") { if (lMep.pages[k]) R.pages[k] = lMep.pages[k]; else delete R.pages[k]; R.venus.push(k); } });
    const envoi = Object.assign({}, lMep, { pages: Object.assign({}, R.pages) });
    enSuspens.forEach(k => { if (lMep.pages[k]) envoi.pages[k] = lMep.pages[k]; else delete envoi.pages[k]; });      // en ligne, une page en suspens reste comme elle est
    const rMed = reunitRangement(bMed, dMed, lMed);
    // l'envoi : un seul enregistrement chez GitHub
    const cles = [...new Set([...Object.keys(envoi.pages), ...Object.keys(lMep.pages)])].filter(k => !pareil(envoi.pages[k], lMep.pages[k])), range_ = ecritMed(rMed) !== ecritMed(lMed);
    let sha = tete;
    if (cles.length || range_ || partent.length || moins.length) {
      if (!jeton) throw new Error("l'appli n'est pas reliée au site, la clé manque (bouton ⚙)");
      const tree = moins.map(path => ({ path, mode: "100644", type: "blob", sha: null }));
      for (const c of partent) { const b = await D.lit(c); if (b) tree.push({ path: c, mode: "100644", type: "blob", sha: await xpMedias.televerse(b) }); }
      if (cles.length) tree.push({ path: MEP, mode: "100644", type: "blob", content: ecritMep(envoi) });
      if (range_) tree.push({ path: MED, mode: "100644", type: "blob", content: ecritMed(rMed) });
      const nb = (l, mot) => l.length ? [`${l.length} fichier${l.length > 1 ? "s" : ""} ${mot}${l.length > 1 ? "s" : ""}`] : [];
      const fichiers = nb(partent, "ajouté").concat(nb(moins, "supprimé")).join(", ");
      const message = (cles.length ? "Mise en page : " + cles.join(", ") : fichiers ? fichiers + " depuis l'éditeur" : "Rangement des fichiers du site [skip ci]") + (cles.length && fichiers ? "\n\n" + fichiers : "");
      const a = await ecritLa("/git/trees", { base_tree: (await ghLit("/git/commits/" + tete)).tree.sha, tree }), c = await ecritLa("/git/commits", { message, tree: a.sha, parents: [tete] });
      try { await ecritLa("/git/refs/heads/" + site.branche, { sha: c.sha }, "PATCH"); }
      catch (e) { if ((e.code !== 422 && e.code !== 409) || (n || 0) > 4) throw e; await new Promise(r => setTimeout(r, 400 * ((n || 0) + 1))); return tour(o, (n || 0) + 1); }      // un autre enregistrement est passé entre-temps : on recommence avec lui
      sha = c.sha;
    }
    // le dossier d'ici prend ce qui est venu d'en ligne ; ce qu'on y a écrit pendant l'envoi reste
    await seul(async () => {
      const m = formeMep(await lisJson(MEP, {})), avant = ecritMep(m); let remplace = false;
      R.venus.forEach(k => { if (!pareil(m.pages[k], dMep.pages[k])) return; if (choix[k] === "la") remplace = true; if (R.pages[k]) m.pages[k] = R.pages[k]; else delete m.pages[k]; });
      const t = ecritMep(m);
      if (t !== avant) { if (remplace) await noteHistoire(avant, "Sur cet ordinateur, avant de prendre la version en ligne"); await D.ecrit(MEP, t); await noteHistoire(t, "Reçu d'en ligne : " + R.venus.join(", ")); }
      const r = await rangement(); if (ecritMed(r) === ecritMed(dMed)) { if (ecritMed(rMed) !== ecritMed(dMed)) await D.ecrit(MED, ecritMed(rMed)); }
      const nb = { pages: Object.assign({}, envoi.pages) };
      enSuspens.forEach(k => { if (bMep.pages[k]) nb.pages[k] = bMep.pages[k]; else delete nb.pages[k]; });      // la question restera posée tant qu'on n'y a pas répondu
      bMep = nb; bMed = rMed;
      E.medias = la ? la.filter(c => !moins.includes(c)).concat(partent) : E.medias.filter(c => !moins.includes(c)).concat(partent);
      E.moins = E.moins.filter(c => !moins.includes(c) && la && la.includes(c)); E.base = enSuspens.length ? "" : sha; E.envoye = Date.now(); E.tard = enSuspens.length ? E.tard && sha : "";      // la réponse « plus tard » vaut aussi pour notre propre envoi
      await D.ecrit("etat/base-mise-en-page.json", JSON.stringify(bMep)); await D.ecrit("etat/base-mediatheque.json", JSON.stringify(bMed)); await noteEtat();
      if (sha !== tete && cles.length) { const l = await lisJson("etat/historique.json", []); for (const x of l) { if (x.commit) break; x.commit = sha; } await D.ecrit("etat/historique.json", JSON.stringify(l)); histoire = null; }
    });
    prends(R.venus, R.pages); xpMedias.rafraichit();
    return !enSuspens.length;
  }
  function prends(cles, pages) {      // ce qui vient d'arriver dans le dossier se montre dans l'éditeur, sauf là où il y a des modifications pas enregistrées
    const s = S(), faits = cles.filter(k => !sales.has(k) && !pareil(s.pages[k], pages[k]));
    faits.forEach(k => { if (pages[k]) { s.pages[k] = copie(pages[k]); base[k] = JSON.stringify(s.pages[k]); } else { delete s.pages[k]; delete base[k]; } });
    Fil.dehors(faits);                // ce n'est pas une action de la personne : « Annuler » n'y touche pas
    if (!faits.length || jadis) return;
    if (!pagesVersion().includes(page)) page = "index.html";
    listes();
    if (faits.includes(cle()) || faits.includes(clePartout())) { if (!sales.has(cle()) && !sales.has(clePartout()) && !enTexte && !depart) { ouvre(); dit("Cette page vient d'être mise à jour : elle avait changé ailleurs", 7000); } else dit("Cette page a changé ailleurs : ⌘R la montrera, une fois vos modifications enregistrées", 9000); }
  }

  /* ---------- ce que dit la barre ---------- */
  function dis(v) { vue = v; etat(); }
  function mot() {                    // [en un mot, en entier]
    if (!lie()) return ["Enregistré", "Tout est enregistré sur cet ordinateur"];
    if (vue === "part") return ["Envoi…", "Enregistré sur cet ordinateur, envoi en ligne en cours"];
    if (attend) return ["À envoyer", "Tout est enregistré sur cet ordinateur. " + (jeton ? "Pas encore en ligne" + (erreur ? " : " + erreur : "") + ", l'appli s'en charge dès que possible." : "Pour l'envoyer en ligne, relier l'appli au site (bouton ⚙).")];
    return ["Enregistré", "Tout est enregistré sur cet ordinateur" + (E.base ? ", et en ligne" : "")];
  }

  /* ---------- ce qui change sans nous ---------- */
  addEventListener("online", () => { essais = 0; bientot(1500); });
  addEventListener("atelier-disque", async ev => {      // le Finder, une autre appli, ou Claude sur cet ordinateur
    const l = (ev.detail || {}).chemins || [];
    if (l.some(c => DOSSIERS.includes(c.split("/")[0])) || l.includes(MED)) { await listeFichiers(); await xpMedias.rafraichit(); bientot(2500); }
    if (l.includes(MEP)) {
      const d = await lisJson(MEP, null); if (!d) return;
      const p = formeMep(d).pages, avant = S(), change = [...new Set([...Object.keys(p), ...Object.keys(base)])].filter(k => !pareil(p[k], base[k] ? JSON.parse(base[k]) : undefined));
      if (!change.length || !avant) return;
      await seul(() => noteHistoire(ecritMep(d), "Changé hors de l'appli : " + change.join(", ")));
      prends(change, p); bientot(2500);
    }
  });
  window.atelierNouveau = async v => {      // l'appli a fait venir du nouveau : l'éditeur lui-même, ou les pages fabriquées
    if (v.pages) { const n = await lisJson("editeur/site.json", null); if (n && n.versions) { ["versions", "css", "public"].forEach(k => { site[k] = n[k]; }); if (!site.versions.some(x => x.nom === version)) version = site.public; if (!jadis) listes(); } }
    if (v.logiciel && window.ATELIER_MAC && v.commit !== nouveau) { nouveau = v.commit; dit("Une nouvelle version est prête : ⌘R pour la prendre", 12000); annonceNouveau(); }
    passe();
  };
  let nouveau = "", cachee = "";
  /* L'annonce reste là jusqu'à ⌘R (qui recharge l'éditeur, donc l'efface) : un mot de 12 secondes passait inaperçu, et l'on restait sur
     l'ancienne version sans le savoir (Sévane, 26.12, la flèche d'effet introuvable). */
  const annonceNouveau = () => annonce("", "<b>Nouvelle version prête</b><span>⌘R pour la prendre</span>");
  /* L'appli elle-même ne change pas avec ⌘R : remplacée sur le disque pendant qu'elle est ouverte, elle reste l'ancienne jusqu'à ce qu'on la quitte
     (le 1.1.2027, « Nouveau site… » sans ses modèles pendant des heures). Elle s'en aperçoit et le redit toutes les demi-minutes (Version.swift). */
  window.atelierNouvelleAppli = v => {
    if (v === cachee) return;
    const b = annonce(v, `<b>Nouvelle version de l'appli (${esc(v)})</b><button type="button" class="va" title="L'appli se ferme et se rouvre toute seule, sur le même site. Ce qui n'est pas enregistré est gardé.">Rouvrir l'appli</button>`, () => { cachee = v; });
    if (!b) return;
    const va = b.querySelector(".va"), dit_ = va.textContent;
    va.onclick = () => {
      va.disabled = true; va.textContent = "Elle se rouvre…";
      atelierDemande("appli.rouvre").catch(() => { va.disabled = false; va.textContent = dit_; dit("L'appli n'a pas pu se rouvrir toute seule : la quitter avec ⌘Q, puis la rouvrir", 12000); });
    };
  };
  function annonce(appli, html, cache) {      // une seule à la fois : celle de l'appli (sa version) passe devant, car l'appli rouverte prend aussi l'éditeur neuf
    const la = document.getElementById("nouvelle-version");
    if (la && (!appli || la.dataset.appli === appli)) return null;
    if (la) la.remove();
    const b = document.createElement("div"); b.id = "nouvelle-version"; b.dataset.appli = appli; b.setAttribute("role", "status");
    b.innerHTML = html + `<button type="button" class="x" title="Cacher cette annonce" aria-label="Cacher cette annonce">×</button>`;
    b.querySelector(".x").onclick = () => { b.remove(); if (cache) cache(); };
    document.body.appendChild(b);
    return b;
  }

  return { prepare, enregistre, passe, listeFichiers, poids, rangement, pose, histoire: listeHistoire, version, mot, compte, reunit, reunitRangement,
    etat: () => ({ enLigne: navigator.onLine, base: E.base, aEnvoyer: attend, erreur }), lie };
})();
