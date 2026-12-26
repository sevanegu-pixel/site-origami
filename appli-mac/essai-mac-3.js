// Essai de l'appli Mac, suite : un site neuf, créé par le menu « Nouveau site… », sans connexion et sans dépôt.
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb + ", après : " + (faits[faits.length - 1] || "rien"))); else setTimeout(voir, 60); })();
});
const faits = [], bilan = { site: window.ATELIER_MAC.site.nom, dossier: window.ATELIER_MAC.site.dossier };
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
const D = window.ATELIER_DISQUE, menu = (t, jouer) => atelierDemande("essai.menu", t, !!jouer);
verifie(bilan.site === "Mon site" && !site.depot && !synchro.lie(), "un site neuf, qui ne vit que dans l'ordinateur", window.ATELIER_MAC.site);
verifie(!sales.size && !Object.keys(store.pages).length && synchro.mot()[0] === "Enregistré", "vide, et rien à enregistrer", [sales.size, Object.keys(store.pages), synchro.mot()]);
verifie(site.versions.length === 1 && pagesVersion().join() === "index.html,404.html" && !site.photos.length && !site.videos.length, "l'accueil et la page introuvable, aucun média", [site.versions, pagesVersion()]);
verifie(getComputedStyle(document.querySelector("#version")).display === "none" || !document.querySelector("#version").offsetWidth, "pas de choix de version à montrer");
await attends(async () => !(await menu("Publier…")).actif && !(await menu("Envoyer en ligne maintenant")).actif && (await menu("Enregistrer")).actif, "rien à publier ni à envoyer", 6000);
const dehors = win.performance.getEntriesByType("resource").concat(performance.getEntriesByType("resource")).map(e => e.name).filter(u => /^https?:/.test(u) && !u.startsWith(location.origin)); verifie(!dehors.length, "rien ne vient d'internet", dehors.slice(0, 4));
NOUVEAUX.section(); await attends(() => sales.size, "une section ajoutée"); NOUVEAUX.titre(); P.aj[P.aj.length - 1].data.html = "Bonjour"; rendu(); valide();
await menu("Enregistrer", true); await attends(() => !sales.size, "enregistré"); verifie(/Bonjour/.test(await D.texte("mise-en-page.json")), "écrit dans le dossier du site neuf"); verifie(synchro.mot()[0] === "Enregistré", "enregistré, sans rien à envoyer");
NOUVEAUX.titre(); P.aj[P.aj.length - 1].data.html = "Ajouté après"; rendu(); valide();      // pas enregistré : « Enregistrer sous » prend le site tel qu'il est à l'écran
bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
setTimeout(() => atelierDemande("essai.menu", "Enregistrer sous…", true), 400);
return JSON.stringify(Object.assign(bilan, { suite: "sa copie" }));
