// Essai de la toute première ouverture de l'appli Mac : tout vient d'être copié depuis le site en ligne, l'éditeur s'ouvre sur ce qui est dans l'ordinateur.
// L'attente est longue : le Mac vient d'écrire des milliers de fichiers, et la première page peut mettre plus de 40 secondes à paraître.
const attends = (ok, quoi) => new Promise((oui, non) => {
  const debut = Date.now();
  (function voir() { let r = false; try { r = ok(); } catch (e) {} if (r) oui(r); else if (Date.now() - debut > 150000) non(new Error("trop long : " + quoi + " (cadre : " + ((document.querySelector("#frame") || {}).src || "sans adresse") + (typeof doc !== "undefined" && doc ? ", page " + doc.readyState : ", pas de page") + ")")); else setTimeout(voir, 100); })();
});
if (!window.ATELIER_MAC || location.protocol !== "atelier:") throw new Error("l'éditeur ne vient pas de l'ordinateur : " + location.href);
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
await attends(() => /^Enregistré|^À envoyer/.test(synchro.mot()[0]), "l'état du dossier");
const D = window.ATELIER_DISQUE, poids = l => Math.round(l.reduce((s, f) => s + f.taille, 0) / 1e6);
const photos = await D.liste("photos"), videos = await D.liste("videos"), fichiers = await D.liste("fichiers");
if (photos.length < 50 || !videos.length) throw new Error("il manque des médias : " + photos.length + " photos, " + videos.length + " vidéos");
if (await D.texte("mise-en-page.json") == null || await D.texte("mediatheque.json") == null) throw new Error("il manque la mise en page ou le rangement");
await doc.fonts.ready;
const dehors = performance.getEntriesByType("resource").concat(win.performance.getEntriesByType("resource")).map(e => e.name).filter(u => /^https?:/.test(u) && !/vimeo|youtube|api\.github\.com/.test(u));
return JSON.stringify({ site: window.ATELIER_MAC.site.nom, dossier: window.ATELIER_MAC.site.dossier, page: win.location.pathname, calques: document.querySelectorAll("#calques .lg").length,
  photos: photos.length + " (" + poids(photos) + " Mo)", videos: videos.length + " (" + poids(videos) + " Mo)", fichiers: fichiers.length, etat: synchro.mot()[1], dehors: dehors.slice(0, 5), erreurs: window.__erreurs || [] });
