// Essai de l'appli Mac, à part (essai-remplacee.sh) : l'appli est remplacée sur le disque pendant qu'elle est ouverte (Version.swift). Trois chargements :
// l'ancienne, qui l'annonce ; la même après ⌘R, qui le redit, et où l'on choisit « Rouvrir l'appli » ; la nouvelle (version 9.9), rouverte par le Mac.
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb)); else setTimeout(voir, 60); })();
});
const MAC = window.ATELIER_MAC, D = window.ATELIER_DISQUE, faits = [], bilan = { appli: MAC.appli, site: MAC.site.nom };
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
const annonce = () => document.querySelector("#nouvelle-version .va"), attente = ms => new Promise(o => setTimeout(o, ms)), TITRE = "Écrit avant de rouvrir", la = () => P.aj.some(a => a.data && a.data.html === TITRE);
const essai = async () => {
  await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
  if (MAC.appli === "9.9") {
    verifie(la() && sales.size, "la nouvelle appli s'ouvre sur le même site, avec ce qui n'était pas enregistré", P.aj.length);
    await attente(9000); verifie(!annonce(), "et n'annonce plus rien");
  } else if (!sessionStorage.getItem("remplacee")) {
    await attente(9000); verifie(!annonce(), "tant que l'appli est à sa place, rien n'est annoncé");
    NOUVEAUX.titre(); P.aj[P.aj.length - 1].data.html = TITRE; rendu(); valide(); verifie(sales.size, "un titre pas enregistré");
    await D.ecrit("travail/remplace-moi.txt", "");      // essai-remplacee.sh n'attend que cela pour échanger le dossier de l'appli
    await attends(annonce, "l'annonce, une fois l'appli remplacée"); verifie(/\(9\.9\)/.test(annonce().parentNode.textContent), "elle dit la nouvelle version", annonce().parentNode.textContent);
    document.querySelector("#nouvelle-version .x").click(); await attente(9000); verifie(!annonce(), "cachée, elle ne revient pas toute seule");
    sessionStorage.setItem("remplacee", "1"); bilan.suite = "recharge";
  } else {
    await attends(annonce, "l'annonce revient après ⌘R"); verifie(la(), "le titre est encore là");
    bilan.suite = "Rouvrir l'appli"; setTimeout(() => annonce().click(), 400);
  }
  bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
};
if (MAC.appli !== "9.9") { await essai(); return JSON.stringify(bilan); }
await essai().catch(e => { bilan.rate = e.message; });      // plus personne n'écoute cette appli-ci : ce qu'elle a vu se lit dans le dossier du site
await D.ecrit("travail/rouverte.json", JSON.stringify(bilan));
return "fini";
