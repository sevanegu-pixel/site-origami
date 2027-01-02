// Essai de l'appli Mac, suite : un site créé d'après un modèle (« Nouveau site… », modèle « Carnet commun ») : Site.neuf y a recopié ses pages et ses images.
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb)); else setTimeout(voir, 60); })();
});
const faits = [], bilan = { site: window.ATELIER_MAC.site.nom };
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
verifie(window.ATELIER_MAC.modeles && typeof atelierNouveauSite === "function", "l'appli sait recopier un modèle, l'éditeur sait le choisir");
verifie(bilan.site === "Carnet commun" && /\/Carnet commun$/.test(window.ATELIER_MAC.site.dossier) && !site.depot, "un site à lui, qui s'appelle comme son modèle faute d'un autre nom", window.ATELIER_MAC.site);
const pages = Object.keys(store.pages).filter(k => k.startsWith(version + "/")).sort();
verifie(["*", "actualites.html", "agenda.html", "index.html", "nous-rejoindre.html"].every(p => pages.includes(version + "/" + p)), "les pages du modèle sont dans sa mise en page", pages);
verifie(site.photos.filter(n => /^trame-\d-900\.webp$/.test(n)).length === 6, "ses images sont dans le dossier du site", site.photos);
await attends(() => /Carnet commun|jardin/i.test(doc.body.textContent), "l'accueil du modèle à l'écran");
const cassees = [].filter.call(doc.querySelectorAll("img"), i => i.complete && !i.naturalWidth && i.getAttribute("src")).map(i => i.getAttribute("src"));
verifie(!cassees.length, "ses images se voient", cassees.slice(0, 3));
verifie(!sales.size, "rien à enregistrer : le modèle est déjà dans le dossier", [...sales]);
const plan = planSite().map(x => x.f); verifie(["index.html", "actualites.html", "agenda.html", "nous-rejoindre.html"].every(f => plan.includes(f)), "ses pages sont au plan du site", plan);
bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
setTimeout(() => atelierDemande("site.nouveau", ""), 400);      // la suite (essai-mac-6.js) : un deuxième site vide
return JSON.stringify(Object.assign(bilan, { suite: "un deuxième site vide" }));
