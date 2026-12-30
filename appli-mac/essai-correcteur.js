// Essai du correcteur d'orthographe sans connexion (Correcteur.swift, editeur/correcteur.js) : l'appli télécharge Java et LanguageTool
// (vrais téléchargements : Adoptium, Maven Central, environ 150 Mo), lance le serveur, relit une phrase ; puis l'éditeur souligne les fautes
// d'un texte de la page dans WebKit, la bulle corrige ; LanguageTool en ligne depuis atelier:// ; enfin le correcteur part à la corbeille.
const attends = (ok, quoi, limite) => new Promise((oui, non) => {
  const debut = Date.now();
  (async function voir() { let r = false, pb = ""; try { r = await ok(); } catch (e) { pb = " (" + e.message + ")"; } if (r) oui(r); else if (Date.now() - debut > (limite || 30000)) non(new Error("trop long : " + quoi + pb)); else setTimeout(voir, 250); })();
});
const faits = [], bilan = { site: window.ATELIER_MAC.site.nom, version: window.ATELIER_MAC.version };
const verifie = (ok, quoi, vu) => { if (!ok) throw new Error("raté : " + quoi + (vu === undefined ? "" : " : " + JSON.stringify(vu)) + " (après : " + (faits[faits.length - 1] || "rien") + ")"); faits.push(quoi); };
const debutEssai = Date.now();
const pont = async (f, ...a) => {      // une demande à l'appli ; si elle échoue, l'erreur dit laquelle, quand, et après quoi
  try { return await window.webkit.messageHandlers.atelier.postMessage({ f, a }); }
  catch (e) { throw new Error(f + " : " + (e && e.message || e) + " (" + Math.round((Date.now() - debutEssai) / 1000) + " s, après : " + (faits[faits.length - 1] || "rien") + ")"); }
};
await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre", 150000);

// 1. l'appli : rien d'installé, puis le téléchargement
verifie(window.ATELIER_MAC.version >= 4, "une appli qui connaît le correcteur", window.ATELIER_MAC.version);
let etatC = await pont("correcteur.etat");
verifie(etatC && etatC.installe === false && !etatC.avance, "rien d'installé au départ", etatC);
const liste = await (await fetch(new URL("correcteur/paquets.json", document.baseURI), { cache: "no-store" })).json();
verifie(liste.paquets.length > 100, "la liste des fichiers est là", liste.paquets.length);
const debut = Date.now();
await pont("correcteur.installe", liste);
let vuAvance = 0;
etatC = await attends(async () => { const s = await pont("correcteur.etat"); if (s.avance && s.avance.fait > vuAvance) vuAvance = s.avance.fait; if (s.avance && s.avance.souci) throw new Error(s.avance.souci); return s.installe && !s.avance ? s : false; }, "le téléchargement du correcteur", 330000);
bilan.telechargement = Math.round((Date.now() - debut) / 1000) + " s, " + Math.round(etatC.taille / 1e6) + " Mo, " + etatC.java;
verifie(vuAvance > 0, "l'avancée se lit pendant le téléchargement", vuAvance);
verifie(/LanguageTool/.test(etatC.version) && etatC.taille > 100e6, "installé", etatC);

// 2. une phrase relue par le serveur de l'ordinateur (il démarre à la première demande)
const t0 = Date.now();
const rep = JSON.parse(await pont("correcteur.verifie", new URLSearchParams({ language: "fr", motherTongue: "fr", text: "Les enfant sont aller a la plage." }).toString()));
bilan.premiere = Math.round((Date.now() - t0) / 1000) + " s";
const reglesVues = rep.matches.map(m => m.rule.id);
verifie(reglesVues.includes("D_N") && reglesVues.includes("A_ACCENT"), "le serveur de l'ordinateur relit le français", reglesVues);
const t1 = Date.now();
await pont("correcteur.verifie", new URLSearchParams({ language: "fr", motherTongue: "fr", text: "Il fesait beau." }).toString());
bilan.suivante = (Date.now() - t1) + " ms";
verifie((await pont("correcteur.etat")).marche === true, "le serveur tourne");

// 3. dans l'éditeur (WebKit) : souligner, la bulle, corriger
Correcteur.regle("mode", "ordi");
const para = [...doc.querySelectorAll("p")].find(e => e.textContent.trim().length > 20 && e.getBoundingClientRect().width > 100 && !e.closest("mep-a") && texteDirect(e));
verifie(!!para, "un paragraphe à écrire");
para.scrollIntoView({ block: "center", behavior: "instant" });
texte(para);
verifie(enTexte === para && para.getAttribute("spellcheck") === "false", "il s'écrit, sans le correcteur du Mac par-dessus");
para.textContent = "Les enfant sont aller a la plage.";
para.dispatchEvent(new InputEvent("input", { bubbles: true }));
await attends(() => Correcteur.fautes.length >= 3, "les fautes soulignées", 90000);
verifie(win.CSS && win.CSS.highlights && win.CSS.highlights.get("mep-gram") && win.CSS.highlights.get("mep-gram").size >= 2, "WebKit les souligne (surlignages)", [...(win.CSS.highlights ? win.CSS.highlights.keys() : [])]);
verifie(!para.querySelector("*"), "sans rien ajouter à la page");
const posA = para.firstChild.nodeValue.indexOf(" a ") + 1;
const choix = win.getSelection(); choix.removeAllRanges(); const rg = doc.createRange(); rg.setStart(para.firstChild, posA); rg.collapse(true); choix.addRange(rg);
para.dispatchEvent(new MouseEvent("click", { bubbles: true }));
await attends(() => Correcteur.bulle && /à/.test(Correcteur.bulle.textContent), "la bulle sur « a »");
document.querySelector('#mep-corr [data-cr-r="0"]').click();
await attends(() => /aller à la plage/.test(para.textContent) || /allé à la plage|allés à la plage/.test(para.textContent), "la correction écrite");
verifie(enTexte === para, "le texte reste ouvert après la correction");
finTexte();
verifie(!win.CSS.highlights.has("mep-gram") && !win.CSS.highlights.has("mep-ortho") && !para.hasAttribute("spellcheck"), "fini d'écrire : plus rien de souligné");
bilan.texte = para.textContent;

// 4. LanguageTool en ligne, depuis atelier:// (pour information si le service refuse : 429)
try {
  const r = await fetch("https://api.languagetool.org/v2/check", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body: new URLSearchParams({ language: "fr", text: "Les enfant sont aller a la plage." }).toString() });
  bilan.enLigne = r.status === 200 ? (await r.json()).matches.map(m => m.rule.id).join(",") : "réponse " + r.status;
  verifie(r.status === 200 || r.status === 429, "LanguageTool en ligne répond à l'appli", bilan.enLigne);
} catch (e) { bilan.enLigne = "refusé : " + e.message; verifie(false, "LanguageTool en ligne joignable depuis atelier://", bilan.enLigne); }

// 5. le retirer : son dossier part à la corbeille, le serveur s'arrête
Correcteur.regle("mode", "");
await pont("correcteur.retire");
etatC = await pont("correcteur.etat");
verifie(!etatC.installe && !etatC.marche, "retiré de l'ordinateur", etatC);

bilan.faits = faits.length; bilan.erreurs = window.__erreurs || []; verifie(!bilan.erreurs.length, "aucune erreur dans la page", bilan.erreurs);
return JSON.stringify(bilan);
