// Essai de l'appli Mac, suite : la copie faite par « Enregistrer sous… » est un site à elle, avec ce qui était à l'écran.
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb)); else setTimeout(voir, 60); })();
});
const faits = [], bilan = { site: window.ATELIER_MAC.site.nom };
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
verifie(bilan.site === "Mon site (copie)" && !site.depot && /Mon site \(copie\)$/.test(window.ATELIER_MAC.site.dossier), "la copie est un site à elle", window.ATELIER_MAC.site);
verifie(/Bonjour/.test(doc.body.textContent) && /Ajouté après/.test(doc.body.textContent), "avec ce qui était à l'écran");
const texte = await window.ATELIER_DISQUE.texte("mise-en-page.json"); verifie(/Bonjour/.test(texte) && /Ajouté après/.test(texte), "et dans son dossier");
verifie(!sales.size, "rien à enregistrer dans la copie", [...sales]);
const h = await synchro.histoire(); verifie(h.length === 1, "un historique à elle", h);
bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
setTimeout(async () => { await atelierNouveauSite(); dlg.querySelector('.ms-carte[data-m="journal"]').click(); dlg.querySelector("[data-ok]").click(); }, 400);      // la suite (essai-mac-5.js) : un site d'après un modèle, choisi comme avec la souris
return JSON.stringify(Object.assign(bilan, { suite: "un site d'après un modèle" }));
