// Essai de l'appli Mac, fin : les sites se distinguent par leur nom. Deux chargements : un deuxième site vide (« Mon site 2 »), puis le premier, rouvert par le
// menu « Ouvrir un site récent ».
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb)); else setTimeout(voir, 60); })();
});
const faits = [], bilan = { site: window.ATELIER_MAC.site.nom };
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
const menu = (t, jouer) => atelierDemande("essai.menu", t, !!jouer), titre = async () => (await atelierDemande("essai.fenetres")).map(f => f.titre), SITES = ["Compagnie Origami", "Mon site", "Mon site (copie)", "Carnet commun", "Mon site 2"];
verifie((await titre()).includes(bilan.site), "le titre de la fenêtre est le nom du site", await titre());
for (const n of SITES) { const m = await menu(n); verifie(m.actif === true && m.coche === (n === bilan.site), "« " + n + " » est dans les sites récents" + (n === bilan.site ? ", coché" : ""), m); }
verifie((await menu("Mon site 3")).actif === undefined, "et rien d'autre");
if (bilan.site !== "Mon site") {
  verifie(bilan.site === "Mon site 2" && /\/Mon site 2$/.test(window.ATELIER_MAC.site.dossier) && !Object.keys(store.pages).length, "le deuxième site vide s'appelle « Mon site 2 », comme son dossier", window.ATELIER_MAC.site);
  bilan.suite = "« Mon site », par les sites récents"; setTimeout(() => menu("Mon site", true), 400);
} else verifie(/Bonjour/.test(doc.body.textContent) && /\/Mon site$/.test(window.ATELIER_MAC.site.dossier), "« Mon site » rouvert par le menu, avec ce qu'il contenait", window.ATELIER_MAC.site);
bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
return JSON.stringify(bilan);
