/* Origami Atelier : le vrai site, fabriqué dans l'ordinateur, sans connexion (appli Mac seulement ; le travail est fait par fabrique/vrai_site.py).
     fabrique.voir()       « Voir le site dans le navigateur » : la version ouverte, avec ce qui est à l'écran, même pas encore enregistré. L'appli la
                           montre au navigateur de cet ordinateur (appli-mac/Serveur.swift) ; ses liens restent dans cette copie (fabrique/ici.js).
     fabrique.exporter()   « Exporter le site… » : un dossier complet, prêt à mettre en ligne chez n'importe quel hébergeur. */
"use strict";
(() => {
  if (!window.ATELIER_MAC) return;
  const D = window.ATELIER_DISQUE, demande = window.atelierDemande, MEDIAS = ["photos", "videos", "fichiers"];

  /* ---------- Python, dans son fil à part ; il reste prêt pour la fois d'après ---------- */
  let fil = null, rang = 0;
  const attentes = new Map();
  function travaille(texte) {
    if (!fil) {
      fil = new Worker("fabrique/ouvrier.mjs", { type: "module" });
      fil.onmessage = ev => { const { n, ok, souci } = ev.data, a = attentes.get(n); attentes.delete(n); if (a) souci === undefined ? a.ok(ok) : a.non(new Error(souci)); };
      fil.onerror = ev => { const e = new Error(ev.message || "le fabricant ne démarre pas"); fil.terminate(); fil = null; attentes.forEach(a => a.non(e)); attentes.clear(); };
    }
    return new Promise((ok, non) => { attentes.set(++rang, { ok, non }); fil.postMessage({ n: rang, demande: texte }); });
  }

  /* tous les fichiers d'un dossier du site, sous-dossiers compris : « x.jpg », « dessins/y.svg » */
  async function fichiersDe(dossier, avant = "") {
    const r = [];
    for (const x of await D.liste(dossier)) if (x.dossier) r.push(...await fichiersDe(dossier + "/" + x.nom, avant + x.nom + "/")); else r.push(avant + x.nom);
    return r;
  }

  /* les pages du vrai site : { fichiers: { nom: texte }, polices: [« barlow/police.css », « pages/….css »], composants: [« glitch », …], autres: [les autres fichiers de la version] } */
  async function refait(ici) {
    finTexte(); if (doc) range();
    await avantSortie();
    const noms = await fichiersDe("pages/" + version), textes = {};
    await Promise.all(noms.filter(n => /^[^/]+\.(html|css)$/.test(n)).map(async n => { textes[n] = await D.texte(version + "/" + n); }));
    const r = JSON.parse(await travaille(JSON.stringify({ version, pages: store.pages, reglages: site.fabrique || {}, ici: !!ici, fichiers: textes })));
    r.autres = noms.filter(n => !textes[n] && !/\.html$/.test(n));
    return r;
  }

  let occupe = false;
  const seul = (mot, fn) => async () => {      // une fabrication à la fois ; ce qui ne va pas se dit
    if (occupe) return dit("Le site se prépare déjà…");
    occupe = true;
    try { return await fn(); } catch (e) { console.warn(e); alerte(mot, String(e && e.message || e)); return null; } finally { occupe = false; }
  };
  const alerte = (titre, texte) => { dit(titre, 8000); alert(titre + "\n\n" + texte); };

  const voir = seul("Le site n'a pas pu être montré dans le navigateur", async () => {
    dit("Le site se prépare, depuis les fichiers de cet ordinateur…", 60000);
    const r = await refait(true), s = await demande("sortie.passage");
    for (const n in r.fichiers) await demande("sortie.ecrit", s.id, n, r.fichiers[n]);
    for (const id of r.composants || []) for (const f of [...((COMPOSANTS[id] || {}).f || []), "LICENCE"]) {      // les composants libres des pages, depuis le logiciel
      const t = await D.texte(`editeur/composants/${id}/${f}`);
      if (t != null) await demande("sortie.ecrit", s.id, `composants/${id}/${f}`, t);
    }
    const u = await demande("sortie.montre", s.id, version, r.fichiers[page] && page !== "index.html" ? page : "");
    dit(sales.size ? "Ouvert dans le navigateur, depuis cet ordinateur, avec tes changements pas encore enregistrés" : "Ouvert dans le navigateur, depuis les fichiers de cet ordinateur", 7000);
    return u;
  });

  const exporter = seul("Le site n'a pas pu être exporté", async () => {
    const nom = window.ATELIER_MAC.site.nom + " (site)", s = await demande("sortie.choisir", nom);
    if (!s) return null;
    dit("Export : le site se prépare…", 60000);
    const r = await refait(false), a = [];      // a : ce qui se copie tel quel, [vers, de]
    r.autres.forEach(n => a.push([n, version + "/" + n]));
    for (const d of MEDIAS) (await fichiersDe(d)).forEach(n => a.push([d + "/" + n, d + "/" + n]));
    (r.composants || []).forEach(id => a.push(["composants/" + id, "editeur/composants/" + id]));      // le dossier entier d'un composant libre : ses fichiers et sa licence
    for (const p of r.polices) {
      const dossier = p.replace(/\/[^/]*$/, "");
      if (dossier !== "pages") { a.push(["polices/" + dossier, "polices/" + dossier]); continue; }      // le dossier entier d'une police : ses fichiers et sa licence
      a.push(["polices/" + p, "polices/" + p]);
      new Set([...(await D.texte("polices/" + p) || "").matchAll(/url\(["']?([\w.-]+)["']?\)/g)].map(m => m[1])).forEach(f => a.push(["polices/pages/" + f, "polices/pages/" + f]));
    }
    for (const n in r.fichiers) await demande("sortie.ecrit", s.id, n, r.fichiers[n]);
    let fait = 0; const manque = [], faits = new Set();
    for (const [vers, de] of a) {
      if (faits.has(vers)) continue; faits.add(vers);
      if (!await demande("sortie.copie", s.id, vers, de)) manque.push(de);
      if (++fait % 20 === 0) dit(`Export : ${fait} fichiers sur ${a.length}`, 60000);
    }
    dit(manque.length ? "Exporté, mais il manque : " + manque.slice(0, 3).join(", ") : `Exporté : « ${s.nom} », prêt à mettre en ligne`, 9000);
    await demande("sortie.ouvre", s.id, "");
    return { nom: s.nom, manque };
  });

  document.getElementById("voir").onclick = voir;
  window.fabrique = { voir, exporter, prepare: () => travaille("") };
})();
