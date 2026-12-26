// Essai de l'appli Mac, suite d'essai-mac.js après « Recharger » : ce qui n'était pas enregistré est là, l'historique vient de l'ordinateur, sans connexion.
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb + ", après : " + (faits[faits.length - 1] || "rien"))); else setTimeout(voir, 60); })();
});
const faits = [], bilan = {};
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
const vraiFetch = window.fetch;
window.fetch = (u, o) => /^https?:/.test(String(u && u.url || u)) ? Promise.reject(new TypeError("Load failed")) : vraiFetch(u, o);
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
const D = window.ATELIER_DISQUE, titre = localStorage.getItem("essai-mac");

// 1. la modification en attente
verifie(titre, "la mémoire de l'éditeur a survécu au rechargement");
verifie(sales.size === 1 && P.aj.some(a => (a.data || {}).html === "Pas encore enregistré") && P.aj.some(a => (a.data || {}).html === titre), "la modification pas enregistrée est là, avec ce qui l'était", [sales.size, P.aj.length]);
verifie(/Pas encore enregistré/.test(await D.texte("etat/brouillon.json") || ""), "elle est aussi à l'abri dans le dossier du site");
verifie(![].some.call(doc.querySelectorAll("img"), i => i.complete && !i.naturalWidth && i.getAttribute("src")), "les images de la page sont là", [].filter.call(doc.querySelectorAll("img"), i => i.complete && !i.naturalWidth && i.getAttribute("src")).map(i => i.src).slice(0, 3));

// 2. l'historique, sans connexion : revenir au point de départ
await fenetreHistoire(); await attends(() => dlg.querySelectorAll(".hv").length >= 2, "l'historique de l'ordinateur");
verifie(/Sans connexion/.test(dlg.textContent), "il dit qu'il est sans connexion"); bilan.histoire = histoire.liste.length;
const depart_ = histoire.liste[histoire.liste.length - 1]; verifie(/Point de départ/.test(depart_.msg), "le plus ancien est le point de départ", histoire.liste.map(x => x.msg));
const l2 = [...dlg.querySelectorAll(".hv")].pop(); l2.querySelector('[data-a="voir"]').click();
await attends(() => jadis && !jadis.occupe && doc && doc.readyState === "complete" && doc.querySelector("#mep-css") && !doc.body.textContent.includes(titre), "la page d'alors, sans le titre");
await acteJadis("reprendre"); [...dlg.querySelectorAll("[data-g]")].forEach(c => { if (!c.checked) c.click(); }); dlg.querySelector("[data-ok]").click();
await attends(() => !jadis && doc && doc.readyState === "complete" && doc.querySelector("#mep-css") && !doc.body.textContent.includes(titre), "le point de départ repris");
verifie(await enregistre() && !sales.size, "et enregistré");
const fin2 = JSON.parse(await D.texte("mise-en-page.json")); verifie(!JSON.stringify(fin2).includes(titre) && !JSON.stringify(fin2).includes("Changé ailleurs"), "le dossier est revenu au départ", Object.keys(fin2.pages));
localStorage.removeItem("essai-mac");

// 3. un site neuf, par le menu : l'appli l'ouvre à la place de celui-ci (essai-mac-3.js)
bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
setTimeout(() => atelierDemande("essai.menu", "Nouveau site…", true), 400);
return JSON.stringify(Object.assign(bilan, { suite: "un site neuf" }));
