/* Origami Atelier : « Insérer », quand on écrit dans un texte : ce qui se met à jour seul (l'année, la date, les jours qui restent jusqu'à une première…),
   et les signes qui ne sont pas sur le clavier. Ce que ces mots entre accolades deviennent : plus-vif.js. */
"use strict";
const Vif = (() => {
  const JOURS = [["Année", "année"], ["Saison", "saison"], ["Date", "date"], ["Date avec le jour", "date longue"], ["Date en chiffres", "date courte"], ["Jour de la semaine", "jour"], ["Mois", "mois"], ["Heure", "heure"], ["Bonjour, ou Bonsoir", "bonjour"]];
  const DATES = [["Délai jusqu'à un jour", "délai"], ["Nombre de jours avant", "jours avant"], ["Nombre de jours depuis", "jours depuis"], ["Nombre d'années depuis", "ans depuis"]];
  const SIGNES = [["Ponctuation", [["\u00a0", "espace insécable"], ["–", "tiret moyen"], ["—", "tiret long"], ["…", "points de suspension"], ["«\u00a0", "guillemet ouvrant"], ["\u00a0»", "guillemet fermant"], ["“", "guillemet anglais ouvrant"], ["”", "guillemet anglais fermant"], ["’", "apostrophe courbe"], ["·", "point médian"], ["•", "puce"]]],
    ["Flèches", [["→", "à droite"], ["←", "à gauche"], ["↑", "en haut"], ["↓", "en bas"], ["↗", "en biais"], ["↺", "recommencer"]]],
    ["Petits dessins", [["★", "étoile pleine"], ["☆", "étoile vide"], ["✦", "éclat"], ["✳", "astérisque"], ["♥", "cœur"], ["♪", "note"], ["✓", "coche"], ["✕", "croix"], ["●", "rond"], ["▲", "triangle"], ["■", "carré"]]],
    ["Droits et nombres", [["©", "copyright"], ["®", "marque déposée"], ["™", "marque"], ["№", "numéro"], ["½", "un demi"], ["¼", "un quart"], ["¾", "trois quarts"], ["×", "fois"], ["÷", "divisé"], ["±", "plus ou moins"], ["°", "degré"], ["€", "euro"]]]];
  const LANG = () => doc.documentElement.lang || "fr", dans30 = () => { const d = new Date(); d.setDate(d.getDate() + 30); return d; }, iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const ecrit = d => d.split("-").reverse().join(".");      // « 2027-05-12 » s'écrit 12.05.2027 dans le texte
  const montre = (m, d) => MepVif.valeur(m, d || new Date(), LANG());
  function volet() {
    const j = iso(dans30());
    return `<div class="riche vif"><select data-vif="jour" title="Un mot qui se met à jour tout seul, chez chaque visiteur"><option value="">Insérer une date vivante…</option><optgroup label="Aujourd'hui">${JOURS.map(x => `<option value="${x[1]}">${x[0]} : ${esc(montre(x[1]))}</option>`).join("")}</optgroup><optgroup label="Par rapport à un jour choisi">${DATES.map(x => `<option value="${x[1]}" data-date>${x[0]}…</option>`).join("")}</optgroup></select>
      <select data-vif="signe" title="Un signe qui n'est pas sur le clavier"><option value="">Signe…</option>${SIGNES.map(g => `<optgroup label="${g[0]}">${g[1].map(s => `<option value="${s[0]}">${s[0].trim() || "␣"}  ${s[1]}</option>`).join("")}</optgroup>`).join("")}</select></div>
    <div class="vif-date" hidden><input type="date" value="${j}" aria-label="Le jour"><button>Insérer</button><p class="petit"></p></div>`;
  }
  function branche(garde, reprend) {    // garde, reprend : le passage choisi dans le texte (branchePanneau, panneau.js)
    const B = panneau.querySelector(".vif-date"), met = t => { if (reprend()) doc.execCommand("insertText", false, t); };
    panneau.querySelectorAll("[data-vif]").forEach(i => {
      i.addEventListener("mousedown", garde); i.addEventListener("focus", garde); i.onkeydown = ev => ev.stopPropagation();
      i.onchange = () => {
        const v = i.value, o = i.selectedOptions[0]; if (!v) { B.hidden = true; return; }
        if (i.dataset.vif === "signe") { met(v); i.value = ""; return; }
        if (!o.hasAttribute("data-date")) { met("{" + v + "}"); i.value = ""; B.hidden = true; return; }
        B.hidden = false; B.dataset.mot = v; if (/depuis/.test(v) && B.querySelector("input").value === iso(dans30())) B.querySelector("input").value = iso(new Date(new Date().getFullYear() - 1, 0, 1)); dit_();
      };
    });
    if (!B) return;
    const I = B.querySelector("input"), dit_ = () => { const v = I.value && montre(B.dataset.mot + " " + ecrit(I.value)); B.querySelector("p").textContent = v ? "Aujourd'hui : " + v : "Choisir un jour."; };
    I.addEventListener("mousedown", garde); I.addEventListener("focus", garde); I.oninput = dit_;
    const pose = () => { if (!I.value) return; met("{" + B.dataset.mot + " " + ecrit(I.value) + "}"); B.hidden = true; panneau.querySelector('[data-vif="jour"]').value = ""; };
    I.onkeydown = ev => { ev.stopPropagation(); if (ev.key === "Enter") { ev.preventDefault(); pose(); } }; B.querySelector("button").onmousedown = ev => ev.preventDefault(); B.querySelector("button").onclick = pose;
  }
  // Un texte choisi, sans y écrire : ce qui s'y met à jour seul, et ce que cela donne aujourd'hui.
  function note(e) {
    const l = []; (e ? [...e.querySelectorAll("mep-v")] : []).forEach(b => String(b.getAttribute("data-v")).replace(/\{([^{}<>\n]{2,60})\}/g, (t, m) => { const v = montre(m); if (v != null && !l.some(x => x[0] === m)) l.push([m, v]); }));
    return l.length ? `<p class="petit vif-note">Se met à jour seul : ${l.map(x => `${esc(x[0])} (<b>${esc(x[1])}</b>)`).join(", ")}. Double-clic sur le texte pour le changer.</p>` : "";
  }
  return { volet, branche, note, JOURS, DATES, SIGNES };
})();
