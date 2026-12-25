// Essai de l'éditeur dans l'appli Mac (donc dans WebKit, le moteur de Safari).
// C'est le corps d'une fonction asynchrone, lancé par l'appli quand ATELIER_ESSAI est donné
// (voir .github/workflows/appli-mac.yml). Une vérification qui échoue arrête l'essai.
const attends = (ok, quoi) => new Promise((oui, non) => {
  const debut = Date.now();
  (function voir() {
    let r = false;
    try { r = ok(); } catch (e) {}
    if (r) oui(r); else if (Date.now() - debut > 40000) non(new Error("trop long : " + quoi)); else setTimeout(voir, 100);
  })();
});
const verifie = (ok, quoi) => { if (!ok) throw new Error("raté : " + quoi); };
const souris = (type, x, y, cible) => cible.dispatchEvent(new win.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0, view: win }));

await attends(() => typeof doc !== "undefined" && doc && doc.querySelector("#mep-css") && doc.readyState === "complete", "la page dans le cadre");
const bilan = { moteur: navigator.userAgent, page: win.location.pathname };

// 1. choisir un titre, le tourner par le panneau
const titre = doc.querySelector("h1");
souris("mousedown", titre.getBoundingClientRect().left + 5, titre.getBoundingClientRect().top + 5, titre);
souris("mouseup", titre.getBoundingClientRect().left + 5, titre.getBoundingClientRect().top + 5, titre);
verifie(sel === selecteur(titre), "le clic choisit le titre");
const rot = panneau.querySelector('input[type=number][data-k="g.rot"]');
rot.value = "-5"; rot.dispatchEvent(new Event("input", { bubbles: true })); rot.dispatchEvent(new Event("change", { bubbles: true }));
verifie(win.getComputedStyle(titre).rotate === "-5deg", "la rotation s'applique (" + win.getComputedStyle(titre).rotate + ")");

// 2. glisser un paragraphe à la souris
const para = doc.querySelector("main p");
const r = para.getBoundingClientRect();
souris("mousedown", r.left + 10, r.top + 5, para);
souris("mousemove", r.left + 40, r.top + 25, para);
souris("mousemove", r.left + 70, r.top + 45, para);
souris("mouseup", r.left + 70, r.top + 45, para);
const reglage = P.el[selecteur(para)];
verifie(reglage && reglage.d.x === 60 && reglage.d.y === 40, "le glisser déplace de 60 × 40 (" + JSON.stringify(reglage && reglage.d) + ")");
verifie(win.getComputedStyle(para).translate === "60px 40px", "le déplacement s'applique (" + win.getComputedStyle(para).translate + ")");

// 3. tordre le bas d'une section
const zone = doc.querySelector("main section");
choisit(zone); cote = "bas"; ecrire("b.type", "main"); ecrire("b.amp", 50); rendu(); valide();
bilan.decoupe = win.getComputedStyle(zone).clipPath.slice(0, 60);
verifie(/^polygon/.test(win.getComputedStyle(zone).clipPath), "le bord tordu s'applique (" + bilan.decoupe + ")");

// 4. ajouter une ligne tordue, une bande, un bouton
NOUVEAUX.ligne(); NOUVEAUX.forme(); NOUVEAUX.bouton();
verifie(doc.querySelectorAll("mep-a").length === 3, "trois ajouts dans la page");
const ligne = doc.querySelector('mep-a[data-type="ligne"]'), bouton = doc.querySelector('mep-a[data-type="bouton"]');
verifie(ligne.parentElement.tagName === "MEP-C" && bouton.parentElement.tagName !== "MEP-C", "la ligne est dans le calque de la page, le bouton dans sa section");
const ancre = trouve(P.el[selecteur(ligne)].d.ancre).getBoundingClientRect(), rl = ligne.getBoundingClientRect();
verifie(Math.abs(rl.left - ancre.left - P.el[selecteur(ligne)].d.x) < 1.5 && Math.abs(rl.top - ancre.top - P.el[selecteur(ligne)].d.y) < 1.5, "la ligne est posée par rapport à sa section (" + [rl.left, ancre.left, rl.top, ancre.top].map(Math.round) + ")");
verifie(win.getComputedStyle(ligne).visibility === "visible", "la ligne est visible");
verifie(doc.querySelector('mep-a[data-type="ligne"] path').getBoundingClientRect().width > 300, "la ligne est dessinée");
verifie(win.getComputedStyle(doc.querySelector('mep-a[data-type="forme"]')).backgroundColor === "rgb(151, 129, 255)", "la bande a sa couleur");

// 5. annuler puis rétablir, comme le font les menus de l'appli
const avant = JSON.stringify(P);
verifie(typeof window.enregistre === "function" && typeof window.publie === "function" && window.atelier, "les menus de l'appli trouvent l'éditeur");
atelier.annuler(); verifie(doc.querySelectorAll("mep-a").length === 2, "annuler retire le dernier ajout");
atelier.retablir(); verifie(JSON.stringify(P) === avant, "rétablir le remet");

// 6. la fenêtre « Relier l'appli au site » s'ouvre et se ferme
relier(false); verifie(dlg.hasAttribute("open"), "la fenêtre de réglage s'ouvre");
dlg.querySelector("[data-x]").click(); verifie(!dlg.hasAttribute("open"), "elle se ferme");

// 7. le fichier à enregistrer est complet
range();
const fiche = store.pages[cle()];
verifie(fiche && fiche.out && fiche.out.ajouts.length === 3 && /@media \(min-width:761px\)/.test(fiche.out.css), "la mise en page est prête à enregistrer");
bilan.polices = [...new Set([...doc.fonts].map(f => f.family))].length;
bilan.erreurs = window.__erreurs || [];
verifie(!bilan.erreurs.length, "aucune erreur dans la page (" + bilan.erreurs.join(" | ") + ")");
await new Promise(f => setTimeout(f, 600));
return JSON.stringify(bilan);
