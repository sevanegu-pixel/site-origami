// Essai de ce que l'appli Mac fait de plus que l'éditeur en ligne : le dossier du site sur le disque, les vraies fenêtres, les menus du haut de
// l'écran, un fichier changé par le Finder. Lancé comme essai.js (voir .github/workflows/appli-mac.yml), avec ses suites, une par chargement :
// essai-mac-2.js (le même site, rechargé), essai-mac-3.js (un site neuf), essai-mac-4.js (sa copie, « Enregistrer sous »), essai-mac-5.js (un site
// d'après un modèle), essai-mac-6.js (les noms des sites, et les sites récents ; elle sert deux fois).
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb + ", après : " + (faits[faits.length - 1] || "rien"))); else setTimeout(voir, 60); })();
});
const faits = [], bilan = {};
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
const vraiFetch = window.fetch;       // l'essai se passe sans connexion : rien ne part chez GitHub, rien n'en vient
window.fetch = (u, o) => /^https?:/.test(String(u && u.url || u)) ? Promise.reject(new TypeError("Load failed")) : vraiFetch(u, o);
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
const D = window.ATELIER_DISQUE, F = window.ATELIER_FENETRE, essai = (f, ...a) => atelierDemande("essai." + f, ...a);
const octets = async b => new Uint8Array(await b.arrayBuffer());
const pareils = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// 1. l'adresse de l'appli donne tout ce qu'une page sûre peut faire : c'est ce que demandent les vidéos, le presse-papiers, PhotoCraft et FilmCraft
bilan.adresse = location.href; bilan.moteur = navigator.userAgent.replace(/^.*?AppleWebKit/, "AppleWebKit");
verifie(isSecureContext && !!crypto.subtle && !!navigator.clipboard, "la page est une page sûre", [isSecureContext, !!crypto.subtle, !!navigator.clipboard]);
bilan.video = typeof VideoEncoder !== "undefined";
const base_ = await new Promise((oui, non) => { const r = indexedDB.open("essai-mac", 1); r.onupgradeneeded = () => r.result.createObjectStore("x"); r.onsuccess = () => oui(r.result); r.onerror = () => non(r.error); });
await new Promise((oui, non) => { const t = base_.transaction("x", "readwrite"); t.objectStore("x").put(new Blob(["été"]), 1); t.oncomplete = oui; t.onerror = () => non(t.error); });
verifie(await new Promise((oui, non) => { const r = base_.transaction("x").objectStore("x").get(1); r.onsuccess = () => r.result.text().then(oui); r.onerror = () => non(r.error); }) === "été", "la mémoire du navigateur garde un fichier");
base_.close(); indexedDB.deleteDatabase("essai-mac");

// 2. lire et écrire dans le dossier du site
verifie(synchro && synchro.lie(), "le site s'ouvre depuis l'ordinateur", synchro && synchro.mot());
await attends(() => /^Enregistré|^À envoyer/.test(synchro.mot()[0]), "l'état du site, une fois le regard d'ouverture en ligne fini");      // une seconde et demie après l'ouverture, l'éditeur regarde ce qu'il y a en ligne et dit « Envoi… » jusqu'à la réponse : lu à ce moment-là, l'état ratait
await D.ecrit("travail/essai/un.txt", "Été à l'eau, « naïve » 🎪");
verifie(await D.texte("travail/essai/un.txt") === "Été à l'eau, « naïve » 🎪", "un texte écrit se relit");
const gros = crypto.getRandomValues(new Uint8Array(65536)), blocs = []; for (let i = 0; i < 125; i++) blocs.push(gros.subarray(i));
const lourd = new Blob(blocs); let avances = 0;
await D.ecrit("travail/essai/gros fichier.bin", lourd, () => avances++);
const relu = await D.lit("travail/essai/gros fichier.bin");
verifie(relu && relu.size === lourd.size && pareils(await octets(relu), await octets(lourd)), "un fichier de " + Math.round(lourd.size / 1e6) + " Mo s'écrit par morceaux et se relit entier", [relu && relu.size, lourd.size, avances]);
const l2 = await D.liste("travail/essai");
verifie(l2.length === 2 && l2.some(f => f.nom === "gros fichier.bin" && f.taille === lourd.size && Math.abs(f.modifie - Date.now()) < 6e5), "le dossier dit ce qu'il contient", l2);
for (const c of ["../ailleurs.txt", "photos/.cache", "pages/../../x", "editeur/editeur.js", "autre/x.txt"]) verifie(await D.ecrit(c, "non").then(() => false, () => true), "refusé : écrire « " + c + " »");
await D.retire("travail/essai/gros fichier.bin");
verifie((await D.liste("travail/essai")).length === 1 && await D.lit("travail/essai/gros fichier.bin") === null, "un fichier retiré n'est plus là");

// 3. une vidéo se lit par morceaux ; les programmes (ouvriers, WebAssembly) partent de l'adresse de l'appli
const film = site.videos.find(n => /\.mp4$/.test(n)), entier = await octets(await D.lit("videos/" + film));
const bout = await fetch("/videos/" + film, { headers: { Range: "bytes=1000-1999" } });
verifie(bout.status === 206 && bout.headers.get("Content-Range") === `bytes 1000-1999/${entier.length}` && pareils(await octets(await bout.blob()), entier.slice(1000, 2000)), "un morceau de vidéo", [bout.status, bout.headers.get("Content-Range")]);
const v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.src = "/videos/" + film; document.body.appendChild(v);
await attends(() => v.readyState >= 2 && v.duration > 0, "la vidéo « " + film + " » se charge");
v.currentTime = v.duration * 0.7; await attends(() => !v.seeking && v.currentTime > v.duration * 0.5, "la vidéo saute plus loin");
verifie(v.videoWidth > 0, "une vidéo du dossier se lit et avance (" + Math.round(v.duration) + " s)"); v.remove();
await D.ecrit("travail/essai/aide.js", "self.double=function(x){return 2*x}");
await D.ecrit("travail/essai/ouvrier.js", "importScripts('/travail/essai/aide.js');onmessage=async function(e){try{var s=await(await fetch('/editeur/site.json')).json();var w=await WebAssembly.instantiateStreaming(fetch('/travail/essai/un.wasm'));postMessage([self.double(e.data),s.versions.length,w.instance.exports.f(20)])}catch(x){postMessage('raté : '+x.message)}}");
await D.ecrit("travail/essai/un.wasm", new Blob([new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 6, 1, 96, 1, 127, 1, 127, 3, 2, 1, 0, 7, 5, 1, 1, 102, 0, 0, 10, 9, 1, 7, 0, 32, 0, 65, 1, 106, 11])]));
const ouvrier = new Worker("/travail/essai/ouvrier.js"), dit_ = await new Promise(oui => { ouvrier.onmessage = e => oui(e.data); ouvrier.onerror = e => oui("erreur : " + e.message); ouvrier.postMessage(21); });
verifie(Array.isArray(dit_) && dit_.join() === [42, site.versions.length, 21].join(), "un ouvrier charge ses fichiers et son programme", dit_); ouvrier.terminate();

// 4. les menus du haut de l'écran
const menu = (t, jouer) => essai("menu", t, !!jouer), fenetres = () => essai("fenetres");
const attendsMenu = (t, ok, quoi) => attends(async () => ok(await menu(t)), quoi, 6000);
verifie((await menu("Une commande qui n'existe pas")).actif === undefined && (await menu("Ordinateur")).actif === true, "les menus répondent");
await attendsMenu("Ordinateur", m => m.coche, "« Ordinateur » coché"); await menu("Téléphone", true);
await attends(() => appareil === "m", "le menu passe en téléphone"); await attendsMenu("Téléphone", m => m.coche, "« Téléphone » coché"); verifie(!(await menu("Ordinateur")).coche, "« Ordinateur » n'est plus coché");
await menu("Ordinateur", true); await attends(() => appareil === "d" && doc && doc.readyState === "complete", "le menu revient à l'ordinateur");
await attendsMenu("Dupliquer l'objet", m => !m.actif, "« Dupliquer » éteint sans objet choisi");
const avant = P.aj.length; await menu("Titre", true); await attends(() => P.aj.length === avant + 1 && sel, "le menu Insertion ajoute un titre");
await attendsMenu("Dupliquer l'objet", m => m.actif, "« Dupliquer » possible"); await menu("Dupliquer l'objet", true); await attends(() => P.aj.length === avant + 2, "le menu duplique");
await menu("Annuler", true); await attends(() => P.aj.length === avant + 1, "le menu annule"); await menu("Rétablir", true); await attends(() => P.aj.length === avant + 2, "le menu rétablit"); await menu("Annuler", true); await attends(() => P.aj.length === avant + 1, "le menu annule encore");
verifie(true, "les menus du haut de l'écran agissent sur la page");
let jouees = 0;      // une commande que l'éditeur ajoute lui-même aux menus, dans un menu d'ici puis dans un menu à elle
atelierCommande({ menu: "Présentation", apres: "telephone", titre: "Commande d'essai", nom: "essai-a", touche: "9", avec: "maj" }, () => jouees++);
atelierCommande({ menu: "Outils d'essai", titre: "Autre commande d'essai", nom: "essai-b" }, () => jouees += 10);
await attendsMenu("Commande d'essai", m => m.actif && m.touche === "9", "une commande nouvelle est dans les menus"); await menu("Commande d'essai", true); await menu("Autre commande d'essai", true);
await attends(() => jouees === 11, "les commandes nouvelles agissent"); verifie((await menu("Téléphone")).actif && (await menu("Pages")).actif, "les menus reçoivent les commandes nouvelles de l'éditeur, à côté des leurs");
await attends(async () => (await fenetres()).some(f => f.modifie), "la fenêtre du Mac dit qu'il y a des modifications", 6000);

// 5. enregistrer, dans l'ordinateur
const titre = "Titre d'essai " + Date.now().toString(36), a0 = P.aj[P.aj.length - 1]; a0.data.html = titre; rendu(); valide();
await menu("Enregistrer", true); await attends(() => !sales.size, "enregistré par le menu");
const d5 = JSON.parse(await D.texte("mise-en-page.json"));
verifie(JSON.stringify(d5.pages[cle()] || {}).includes(titre), "la mise en page est écrite dans le dossier du site"); verifie(!localStorage.getItem("mep-brouillon"), "plus de brouillon");
const h5 = await synchro.histoire(); verifie(h5.length >= 2 && /^Mise en page : /.test(h5[0].msg), "l'historique de l'ordinateur a l'enregistrement", h5.slice(0, 2));
await attends(async () => !(await fenetres()).some(f => f.modifie), "la fenêtre du Mac dit que tout est enregistré", 6000);
await attends(() => synchro.mot()[0] === "À envoyer", "à envoyer quand il y aura une connexion"); bilan.etat = synchro.mot()[1];

// 5 bis. « Voir le site dans le navigateur » et « Exporter le site… » : le vrai site, fabriqué ici sans connexion
regleSite(s => { s.nom = "Cirque d'essai"; s.icone = { s: "lettres", l: "É", font: '"Anton"', gras: "400", color: "#0b0a10", fond: "#9781ff", r: 22 }; s.anciennes = [{ de: "/vieille-page", vers: "contact.html" }]; });      // « Réglages du site »
const t5 = Date.now(), u5 = await fabrique.voir();
verifie(/^http:\/\/127\.0\.0\.1:\d+\/$/.test(u5 || ""), "le site fabriqué dans l'ordinateur est montré au navigateur", u5); bilan.fabrique = Date.now() - t5;
const web5 = async (c, ...o) => { const r = await essai("web", u5 + c, ...o), i = r.indexOf("\r\n\r\n"); return { tete: r.slice(0, i), corps: r.slice(i + 4) }; };
const p5 = await web5(""), film5 = site.videos.find(v => /\.mp4$/.test(v));
verifie(/^HTTP\/1\.1 200 /.test(p5.tete) && /text\/html/.test(p5.tete) && p5.corps.includes(titre) && p5.corps.includes("atelier-ici") && /<\/html>\s*$/.test(p5.corps), "l'accueil, avec ce qui vient d'être enregistré et l'étiquette « Copie de ton ordinateur »", [p5.tete, p5.corps.length]);
for (const [c, o, attendu, quoi] of [["videos/" + encodeURIComponent(film5), ["-r", "10-19"], /^HTTP\/1\.1 206 (?=[^]*Content-Length: 10\b)(?=[^]*Content-Type: video\/mp4)[^]*Content-Range: bytes 10-19\/\d+/i, "un morceau de vidéo"],
  ["photos/" + encodeURIComponent(site.photos[0]), [], /^HTTP\/1\.1 200 [^]*Content-Type: image\//i, "une photo du dossier du site"], ["style.css", [], /^HTTP\/1\.1 200 [^]*text\/css/i, "la feuille de style"],
  ["polices/barlow/police.css", [], /^HTTP\/1\.1 200 [^]*text\/css/i, "une police du logiciel"], ["contact", [], /^HTTP\/1\.1 200 /, "une page sans « .html »"], ["nulle-part", [], /^HTTP\/1\.1 404 [^]*text\/html/i, "la page 404"],
  [".atelier/site.json", [], /^HTTP\/1\.1 404 /, "un fichier caché : non"], ["%2e%2e/%2e%2e/mise-en-page.json", ["--path-as-is"], /^HTTP\/1\.1 404 /, "un fichier d'à côté : non"],
  ["", ["-H", "Host: ailleurs.example"], /^HTTP\/1\.1 403 /, "un autre site qui se fait passer pour l'appli : non"], ["", ["-X", "POST"], /^HTTP\/1\.1 405 /, "écrire : non"]]) {
  const r = await web5(c, ...o); verifie(attendu.test(r.tete), "le navigateur demande " + quoi, r.tete);
}
const c5 = await web5("contact"), i5 = /<link rel="icon" href="(fichiers\/icone-[0-9a-f]{12})\.png"/.exec(c5.corps);
verifie(/<title>[^<]*Cirque d(&#x27;|&#39;|')essai<\/title>/.test(c5.corps) && !!i5, "les réglages du site : son nom finit le titre des pages, son icône est la sienne", c5.corps.slice(0, 900));
for (const [n5, l5_] of [[".png", 192], ["-tel.png", 180]]) { const b = await createImageBitmap(await (await fetch("../" + i5[1] + n5)).blob()), q = Object.assign(document.createElement("canvas"), { width: b.width, height: b.height }).getContext("2d"); q.drawImage(b, 0, 0); const d = q.getImageData(0, 0, b.width, b.height).data, f = d[3], m = [0, 1, 2].map(j => d[(b.width * 8 + b.width / 2) * 4 + j]); let encre = 0; for (let j = 0; j < d.length; j += 4) if (d[j] < 60 && d[j + 2] < 80 && d[j + 3] > 200) encre++;
  verifie(b.width === l5_ && f === (l5_ === 180 ? 255 : 0) && Math.abs(m[0] - 151) < 4 && Math.abs(m[2] - 255) < 4 && encre > 1000, "son dessin en " + l5_ + " pixels", [b.width, f, m, encre]); }
verifie(/"\/vieille-page": ?"contact\.html"/.test((await web5("vieille-page")).corps), "une ancienne adresse renvoie vers sa page");
const x5 = await fabrique.exporter(); verifie(x5 && !x5.manque.length, "le site s'exporte", x5);
const l5 = await essai("sortie"), dans5 = c => l5.some(x => x === c || x.startsWith(c + "/")); bilan.exporte = l5.length;
verifie(["index.html", "404.html", "robots.txt", "_redirects", ".htaccess", i5[1] + ".png", "style.css", "photos/" + site.photos[0], "videos/" + film5, "polices/pages"].every(dans5) && !l5.some(x => /^_(?!redirects$)|\.atelier|\/\./.test(x)) && l5.length > 300, "le dossier exporté est complet", [l5.length, l5.slice(0, 12)]);
regleSite(s => { for (const k in s) delete s[k]; }); verifie(!store.pages["*/*"] && !sales.size, "les réglages du site remis comme avant", [...sales]);

// 6. les fenêtres à part
const tour6 = async (nom, commande, plein) => {
  const avant_ = (await fenetres()).length; await menu(commande, true);
  const r = await attends(() => { const x = F.ouverte(nom); return x && x.childElementCount && (!plein || x.querySelector(plein)) && x; }, "la fenêtre « " + commande + " » remplie");
  const w = r.ownerDocument.defaultView, b = r.getBoundingClientRect();
  verifie(w !== window && b.width === w.innerWidth && b.height === w.innerHeight && w.innerWidth >= 300, "« " + commande + " » remplit sa fenêtre", [b.width, w.innerWidth, b.height, w.innerHeight]);
  const feuilles = d => [...d.querySelectorAll('link[rel="stylesheet"]')], sans = feuilles(document).filter(l => !feuilles(r.ownerDocument).some(x => x.href === l.href && x.sheet)).map(l => l.href), teintes = [r, document.body].map(e => e.ownerDocument.defaultView.getComputedStyle(e).color);
  verifie(!sans.length && teintes[0] === teintes[1], "« " + commande + " » a les couleurs de l'éditeur", [sans, teintes]);
  const l = await fenetres(); verifie(l.length === avant_ + 1 && l.some(f => f.titre === w.document.title && f.attachee), "« " + commande + " » est une vraie fenêtre du Mac", l);
  await attendsMenu(commande, m => m.coche, "« " + commande + " » cochée"); await menu(commande, true); await new Promise(o => setTimeout(o, 250)); verifie((await fenetres()).length === avant_ + 1, "« " + commande + " » ne s'ouvre pas deux fois");
  return { r, w, nom, commande };
};
const ferme6 = async f => { let su = false; f.r.addEventListener("atelier-ferme", () => { su = true; }); f.w.close(); await attends(() => su && !F.toutes().includes(f.nom), "« " + f.commande + " » fermée, l'éditeur le sait"); await attends(async () => !(await fenetres()).some(x => x.titre === f.commande), "et la fenêtre du Mac n'est plus là", 6000); };
const fp = await tour6("pages", "Pages", ".pgs-l, [data-f], button");
const c6 = [...fp.r.querySelectorAll("*")].find(e => e.childElementCount === 0 && /^\s*Contact\s*$/.test(e.textContent));
verifie(!!c6, "« Pages » montre la page Contact"); c6.dispatchEvent(new fp.w.MouseEvent("click", { bubbles: true, cancelable: true, view: fp.w }));
await attends(() => /contact/.test(cle()) && doc && doc.readyState === "complete" && doc.querySelector("#mep-css"), "cliquer Contact dans la fenêtre « Pages » l'ouvre dans l'éditeur"); faits.push("« Pages » pilote l'éditeur");
fenetreNouvelle(); await attends(async () => { const l = await fenetres(); return l.length > 1 && l.every(f => !f.attachee); }, "une question de l'éditeur passe devant les fenêtres", 6000); fermeDlg(); await attends(async () => (await fenetres()).some(f => f.attachee), "puis elles reviennent", 6000);
await ferme6(fp);
const ff = await tour6("fichiers", "Fichiers", "img"); await attends(() => [...ff.r.querySelectorAll("img")].some(i => i.complete && i.naturalWidth > 0), "les vignettes de « Fichiers »"); 

// 7. ce que quelqu'un d'autre change dans le dossier : le Finder, ou Claude sur cet ordinateur
verifie(await essai("copie", "editeur/icone.png", "photos/essai-finder.png"), "un fichier posé dans « photos » par une autre appli");
await attends(() => site.photos.includes("essai-finder.png"), "l'éditeur le voit arriver", 15000);
await attends(() => /essai-finder/.test(ff.r.innerHTML), "et « Fichiers » le montre", 8000); faits.push("un fichier posé par le Finder arrive tout seul");
await D.retire("photos/essai-finder.png"); await synchro.listeFichiers(); await xpMedias.rafraichit(); await ferme6(ff);
const autre = version + "/agenda.html", d7 = JSON.parse(await D.texte("mise-en-page.json")); d7.pages[autre] = { el: {}, aj: [], page: { titre: "Changé ailleurs" } };
await D.ecrit("travail/essai/mep.json", JSON.stringify(d7)); verifie(await essai("copie", "travail/essai/mep.json", "mise-en-page.json"), "la mise en page changée par une autre appli");
await attends(() => (store.pages[autre] || {}).page && store.pages[autre].page.titre === "Changé ailleurs", "l'éditeur prend ce changement", 15000); verifie(!sales.size, "sans rien à enregistrer");
for (const [nom, commande] of [["symboles", "Symboles"], ["polices", "Polices"]]) await ferme6(await tour6(nom, commande));
const fm = await tour6("mails", "Mails…", ".ml-c"), lu6 = f => f && f.contentDocument && f.contentDocument.body ? f.contentDocument.body.textContent.trim() : "";
await attends(() => lu6(fm.r.querySelector(".ml-c iframe")).length > 10, "« Mails » montre les vrais mails dans sa fenêtre", 20000);
{ const m6 = MailsModeles.neuf("annonce", {}); m6.id = "essai-mac"; const c6m = MailsCreateur.ouvre(fm.r, m6, { ou: "rien", retour() {}, ecrit() {} }), cadre6 = fm.r.querySelector(".ml-f"); await attends(() => c6m.W.classList.contains("la") && lu6(cadre6).length > 10, "un mail s'ouvre dans le créateur, dans sa fenêtre", 15000);
  const t6 = cadre6.contentDocument.querySelector('[data-e][data-r="2"]'), w6 = cadre6.contentDocument.defaultView, q6 = t6.getBoundingClientRect(); t6.dispatchEvent(new w6.MouseEvent("mousedown", { bubbles: true, cancelable: true, view: w6, clientX: q6.left + 9, clientY: q6.top + 9 })); verifie(c6m.dansTexte(), "un clic ouvre son texte");
  const r6 = cadre6.contentDocument.createRange(), s6 = w6.getSelection(); t6.focus(); r6.selectNodeContents(t6); r6.collapse(false); s6.removeAllRanges(); s6.addRange(r6); cadre6.contentDocument.execCommand("insertText", false, " Écrit dans la fenêtre."); await attends(() => JSON.stringify(c6m.modele().b).includes("Écrit dans la fenêtre."), "et s'écrit", 4000);
  atelier.annuler(); await attends(() => !JSON.stringify(c6m.modele().b).includes("Écrit dans la fenêtre."), "« Annuler » du menu défait dans le mail, pas dans la page", 4000); }
await ferme6(fm);

// 7 bis. les montages vivent dans le dossier du site ; le Studio vidéo passe devant les fenêtres à part, et les menus de la page s'éteignent tant qu'il est là (ce Mac n'a pas toujours la carte graphique qu'il lui faut : son vrai travail s'essaie dans ateliers/essai-video.js)
const clef9 = "videos/" + film, range9 = async m => { await D.ecrit("travail/essai/montage.json", JSON.stringify(m)); return essai("copie", "travail/essai/montage.json", "travail/montages/essai.json"); };
await D.ecrit("travail/montages/essai/note.txt", "à côté"); verifie(!atelierMontage(clef9), "aucun montage pour cette vidéo");
verifie(await range9({ id: "essai", nom: "Montage d'essai", quand: 1, projet: "{}", sources: [{ n: film, nom: "Film", sorte: "video", k: clef9 }], sorties: [clef9] }), "un montage rapporté par le Finder dans travail/montages");
await attends(() => atelierMontage(clef9) === "essai", "l'éditeur le relie à sa vidéo", 15000);
const g9 = await tour6("fichiers", "Fichiers", ".xp-t"); xpOuvre.instance().montre(clef9);
await attends(() => g9.r.querySelector('.xp-fiche [data-f="video"]') && g9.r.querySelector('.xp-fiche [data-f="reprise"]'), "« Reprendre le montage » sur la fiche de la vidéo", 8000); 
g9.r.querySelector(".xp-t.on").dispatchEvent(new g9.w.MouseEvent("contextmenu", { bubbles: true, cancelable: true, view: g9.w, clientX: 200, clientY: 200 }));
await attends(() => /Montrer dans le Finder/.test((g9.r.querySelector(".xp-menu") || {}).textContent) && !/Ouvrir à part/.test(g9.r.querySelector(".xp-menu").textContent), "le clic droit propose « Montrer dans le Finder »", 6000); g9.r.dispatchEvent(new g9.w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
g9.r.querySelector('.xp-fiche [data-f="video"]').click(); await attends(() => document.querySelector("body > .at-plein .at-gestes") && !document.querySelector("body > .at-plein iframe"), "« Monter » ouvre le Studio vidéo dans la fenêtre du site");
await attends(async () => { const l = await fenetres(); return l.length > 1 && l.every(f => !f.attachee); }, "le Studio vidéo passe devant « Fichiers »", 6000);
await attendsMenu("Titre", m => !m.actif, "les menus de la page s'éteignent"); await attendsMenu("Enregistrer", m => m.actif, "« Enregistrer » reste, pour le montage");
const S9 = atelierOuvre.seance(), echec9 = () => document.querySelector(".at-dial"); await attends(() => S9.ouvert || echec9(), "le Studio vidéo, ou sa raison de ne pas s'ouvrir", 60000); bilan.studioVideo = S9.ouvert && !S9.mort ? "ouvert" : "sans carte graphique";
if (S9.ouvert && !S9.mort) { await attends(() => !S9.occupe || echec9(), "la vidéo lue par le Studio, ou sa raison", 30000); const fin9 = S9.mort ? echec9().querySelector('[data-r=""]').click() : S9.demandeFerme(); await attends(() => S9.fini || document.querySelector('.at-dial [data-r="jette"]'), "le Studio vidéo se ferme, ou demande s'il garde le montage", 8000); const j9 = document.querySelector('.at-dial [data-r="jette"]'); if (j9) j9.click(); await fin9; } else echec9().querySelector('[data-r=""]').click();
await attends(() => !document.querySelector(".at-plein"), "le Studio vidéo refermé"); await attends(async () => (await fenetres()).some(f => f.attachee), "« Fichiers » revient devant", 6000); await attendsMenu("Titre", m => m.actif, "et les menus se rallument");
await ferme6(g9); await D.retire("travail/montages"); await D.retire("travail/essai"); faits.push("les montages sont dans le dossier du site");

// 8. une modification pas enregistrée, puis « Recharger » : elle doit être là à la prochaine ouverture (essai-mac-2.js)
ouvrePage("index.html"); await attends(() => /index/.test(cle()) && doc && doc.readyState === "complete" && doc.querySelector("#mep-css") && P.aj.some(a => (a.data || {}).html === titre), "l'accueil, avec le titre enregistré");
NOUVEAUX.titre(); P.aj[P.aj.length - 1].data.html = "Pas encore enregistré"; rendu(); valide(); verifie(sales.size === 1, "une modification en attente");
localStorage.setItem("essai-mac", titre);
bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
return JSON.stringify(Object.assign(bilan, { suite: "recharge" }));
