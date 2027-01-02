/* Origami Atelier : les fenêtres de l'appli qu'on garde de côté (« Pages », « Fichiers »…), à ne pas confondre avec les fenêtres
   surgissantes du site (fenetres.js) ni avec les boîtes de dialogue (dlg), qui bloquent le reste tant qu'elles sont ouvertes.
   window.ATELIER_FENETRE(nom, titre, largeur, hauteur) ouvre la fenêtre « nom » et rend sa racine : l'élément où celui qui l'a demandée
   peint ce qu'il veut, avec ses propres écouteurs (sur la racine, et sur racine.ownerDocument pour ce qui dépasse d'elle). Rappelée avec
   un nom déjà ouvert, elle ramène la fenêtre devant et rend la même racine. Quand la personne la ferme, la racine reçoit l'événement
   « atelier-ferme » ; ATELIER_FENETRE.ferme(nom) la ferme par le code, ATELIER_FENETRE.ouverte(nom) rend sa racine ou rien.
   Ici, la fenêtre est un panneau flottant de la page : on le déplace par sa barre, on le redimensionne par son coin, il garde sa place
   et sa taille d'une fois à l'autre (localStorage "mep-fenetres"). Les touches frappées dedans y restent : les raccourcis de l'éditeur
   (Suppr, flèches…) ne touchent pas à la page pendant qu'on travaille dans une fenêtre, sauf ⌘Z. L'appli Mac remplace cette fonction par de
   vraies fenêtres (mac.js), qui mettent un instant à naître : elle rend alors une promesse de la racine, et tout le monde l'attend (await).
   Un script qui a déjà posé window.ATELIER_FENETRE garde la sienne. */
"use strict";
(() => {
  const CLE = "mep-fenetres", ouvertes = {}, pile = [];      // pile : les fenêtres ouvertes, de la plus en arrière à celle de devant
  const places = () => { try { const p = JSON.parse(localStorage.getItem(CLE) || "{}"); return p && typeof p === "object" ? p : {}; } catch (e) { return {}; } };
  const note = (nom, r) => { const p = places(); p[nom] = r; try { localStorage.setItem(CLE, JSON.stringify(p)); } catch (e) {} };
  const borne = (v, min, max) => Math.max(min, Math.min(max, v));
  const racineDe = F => F.querySelector(".flot-corps");
  function cale(F) {                  // la fenêtre reste dans l'écran : sa barre, au moins, se rattrape toujours
    const m = F.__min, w = borne(F.offsetWidth, Math.min(m.w, innerWidth - 8), Math.max(m.w, innerWidth - 8)), h = borne(F.offsetHeight, Math.min(m.h, innerHeight - 8), Math.max(m.h, innerHeight - 8));
    F.style.width = w + "px"; F.style.height = h + "px";
    F.style.left = borne(F.offsetLeft, 80 - w, innerWidth - 80) + "px"; F.style.top = borne(F.offsetTop, 0, Math.max(0, innerHeight - 40)) + "px";
  }
  function devant(F) {                // au-dessus du voile de l'explorateur (35), sous le bouclier des gestes (50) et les menus (60)
    const i = pile.indexOf(F); if (i >= 0) pile.splice(i, 1); pile.push(F);
    pile.forEach((f, n) => { f.style.zIndex = 40 + Math.min(n, 9); f.classList.toggle("devant", f === F); });
  }
  function ferme(nom) {
    const F = ouvertes[nom]; if (!F) return;
    delete ouvertes[nom];
    const i = pile.indexOf(F); if (i >= 0) pile.splice(i, 1);
    const racine = racineDe(F);
    F.remove();
    if (pile.length) devant(pile[pile.length - 1]);
    racine.dispatchEvent(new CustomEvent("atelier-ferme"));
  }
  function ouvre(nom, titre, largeur, hauteur) {
    let F = ouvertes[nom];
    if (F && F.isConnected) { devant(F); if (titre) { F.querySelector(".flot-barre b").textContent = titre; F.setAttribute("aria-label", titre); } return racineDe(F); }
    F = ouvertes[nom] = document.createElement("section");
    F.className = "flot"; F.dataset.nom = nom; F.setAttribute("role", "dialog"); F.setAttribute("aria-label", titre || nom);
    F.innerHTML = `<header class="flot-barre" title="Glisser pour déplacer la fenêtre"><b></b><button type="button" data-flot-x title="Fermer la fenêtre" aria-label="Fermer">✕</button></header><div class="flot-corps"></div><i class="flot-coin" title="Glisser pour changer la taille de la fenêtre"></i>`;
    F.querySelector(".flot-barre b").textContent = titre || nom;
    largeur = largeur || 340; hauteur = hauteur || 520;
    F.__min = largeur >= 700 ? { w: 480, h: 420 } : { w: Math.min(260, largeur), h: Math.min(200, hauteur) };      // une grande fenêtre (les fichiers) ne se réduit pas autant qu'une petite
    const p = places()[nom] || {}, large = largeur >= 700, w = p.w || (large ? Math.min(largeur, innerWidth - 40) : largeur), h = p.h || (large ? Math.min(hauteur, innerHeight - 40) : hauteur);
    F.style.width = w + "px"; F.style.height = h + "px";
    F.style.left = (p.x != null ? p.x : large ? Math.max(20, (innerWidth - w) / 2) : Math.max(8, innerWidth - w - 334)) + "px";      // une petite fenêtre s'ouvre contre le volet de droite, une grande au milieu
    F.style.top = (p.y != null ? p.y : large ? Math.max(20, (innerHeight - h) / 2) : 54) + "px";
    document.body.appendChild(F); cale(F); devant(F);
    const range = () => note(nom, { x: F.offsetLeft, y: F.offsetTop, w: F.offsetWidth, h: F.offsetHeight });
    const tire = (ev, fn) => {        // un geste à la souris ou au doigt, suivi jusqu'à ce qu'on lâche
      if (ev.button) return;
      ev.preventDefault();
      const x0 = ev.clientX, y0 = ev.clientY, d = { x: F.offsetLeft, y: F.offsetTop, w: F.offsetWidth, h: F.offsetHeight };
      const ecran = document.createElement("div");      // le temps du geste, un écran par-dessus tout : sans lui, la souris qui passe sur la page (un cadre à part) emporte ses mouvements, et le geste reste en plan
      ecran.className = "flot-ecran"; ecran.style.cursor = getComputedStyle(ev.target).cursor; document.body.appendChild(ecran);
      const bouge = e => { fn(e.clientX - x0, e.clientY - y0, d); cale(F); }, fin = () => { removeEventListener("pointermove", bouge, true); removeEventListener("pointerup", fin, true); removeEventListener("pointercancel", fin, true); removeEventListener("blur", fin); ecran.remove(); F.classList.remove("tenu"); range(); };
      F.classList.add("tenu"); addEventListener("blur", fin);
      addEventListener("pointermove", bouge, true); addEventListener("pointerup", fin, true); addEventListener("pointercancel", fin, true);
    };
    F.querySelector(".flot-barre").addEventListener("pointerdown", ev => { if (!ev.target.closest("button")) tire(ev, (dx, dy, d) => { F.style.left = d.x + dx + "px"; F.style.top = d.y + dy + "px"; }); });
    F.querySelector(".flot-coin").addEventListener("pointerdown", ev => tire(ev, (dx, dy, d) => { F.style.width = Math.max(F.__min.w, d.w + dx) + "px"; F.style.height = Math.max(F.__min.h, d.h + dy) + "px"; }));
    F.querySelector("[data-flot-x]").addEventListener("click", () => ferme(nom));
    F.addEventListener("pointerdown", () => { if (pile[pile.length - 1] !== F) devant(F); }, true);
    F.addEventListener("keydown", ev => { if ((ev.metaKey || ev.ctrlKey) && (ev.key || "").toLowerCase() === "z" && !ev.defaultPrevented && !enSaisie(ev.target)) { ev.preventDefault(); window.atelier[ev.shiftKey ? "retablir" : "annuler"](); } });      // la main sur une fenêtre, hors d'une case où l'on écrit : ⌘Z reste celui de tout le site
    ["keydown", "keyup"].forEach(n => F.addEventListener(n, ev => ev.stopPropagation()));
    return racineDe(F);
  }
  const ouverte = nom => { const F = ouvertes[nom]; return F && F.isConnected ? racineDe(F) : null; };
  addEventListener("resize", () => pile.forEach(F => { if (F.isConnected) cale(F); }));
  if (!window.ATELIER_FENETRE) {
    window.ATELIER_FENETRE = ouvre;
    window.ATELIER_FENETRE.ferme = ferme;
    window.ATELIER_FENETRE.ouverte = ouverte;
  } else if (window.ATELIER_FENETRE.enPage) window.ATELIER_FENETRE.enPage({ ouvre, ferme, ouverte });      // l'appli Mac (mac.js) garde dans la page ce qui règle l'objet choisi
})();
