/* Origami Atelier : ce que partagent la fenêtre « Réservations » (resa-fenetre.js) et la billetterie (resa-porte.js), dans l'appli comme sur la page du
   téléphone : peindre sans perdre la case où l'on écrit, ne jamais repeindre sous le doigt ou la souris, les petites fenêtres, les propositions sous une
   case, le mot du bas avec « Annuler ». Rien de l'éditeur ici.
   ResaCadre(r, { peint(quoi), pied(), pop(p), ou }) : r est la racine ; peint refait les zones avec pose(), pied rend le bas de la fenêtre, pop ce que
   contient une petite fenêtre { t, … }, ou le sélecteur de l'élément qui garde le clavier quand rien n'est choisi et qui porte les petites fenêtres. */
"use strict";
const ResaCadre = (() => {
  const e_ = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ECRIT = /^(INPUT|TEXTAREA|SELECT)$/, ecrire = e => !!e && ECRIT.test(e.tagName || "") && !/^(checkbox|radio|color|button)$/.test(e.type);
  function cadre(r, o) {
    const D = () => r.ownerDocument, r$ = s => r.querySelector(s), tout = () => r$(o.ou);
    let appui = false, attendue = false, muet = false, enPose = false, fini = false, retenu = false; const C = { pop: null, mot: null, tape: null };
    /* une zone ne se refait que si elle change, et rend sa place à la case où l'on est */
    function pose(z, html) {
      if (!z || z.__h === html) return;
      const a = D().activeElement, dedans = a && a !== z && z.contains(a), k = dedans ? a.dataset.k || a.dataset.champ : "", sel_ = k && /^(text|search|textarea)$/.test(a.type) ? [a.selectionStart, a.selectionEnd] : null, y = z.scrollTop, frappe = k && a.dataset.k && C.tape === a && a.value !== a.defaultValue ? a.value : null;      // frappe : ce qu'on y tape, pas encore noté
      if (dedans) a.__du = false; z.__h = html; enPose = true; try { z.innerHTML = html; } finally { enPose = false; } z.scrollTop = y; if (dedans) C.tape = null;
      if (k) { const n = z.querySelector(`[data-k="${k}"],[data-champ="${k}"]`); if (n) { muet = true; n.focus({ preventScroll: true }); muet = false; if (frappe !== null && n.value !== frappe) { n.value = frappe; n.__du = true; C.tape = n; } if (sel_) try { n.setSelectionRange(sel_[0], sel_[1]); } catch (e) {} } else foyer(); }
      else if (dedans) foyer();
    }
    const foyer = () => { const t = tout(); if (t) t.focus({ preventScroll: true }); };
    function repeint(quoi) { if (fini || retenu) return; if (appui) { attendue = true; return; } o.peint(quoi); peintPop(); }
    const tantot = () => { clearTimeout(tantot.t); tantot.t = setTimeout(() => repeint(), 0); };
    function plusTard(fn) { retenu = true; try { fn(); } finally { retenu = false; } tantot(); }      // en quittant une case : peindre tout de suite ferait perdre celle où l'on va
    /* le mot du bas : ce qui vient d'être fait, et de quoi revenir dessus ; gestes : [[mot du bouton, data-a]] */
    function parle(t, gestes, ms) { C.mot = t ? { t, gestes: gestes || [] } : null; clearTimeout(parle.t); if (t) parle.t = setTimeout(() => { C.mot = null; if (!fini) peintPied(); }, ms || (gestes && gestes.length ? 10000 : 5000)); peintPied(); }
    const motHtml = () => C.mot ? `<span class="rs-mot" role="status">${e_(C.mot.t)}${C.mot.gestes.map(g => ` <button class="lien" data-a="${g[1]}">${e_(g[0])}</button>`).join("")}</span>` : "";
    const peintPied = () => { if (o.pied) o.pied(); };
    /* les petites fenêtres, au bord de ce qui les ouvre */
    const ancreDe = e => { const b = e.getBoundingClientRect(); return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width }; };
    function peintPop() {
      let z = r$(".rs-pop"); const p = C.pop; if (!p) { if (z) z.remove(); return; }
      if (!z) { z = D().createElement("div"); tout().appendChild(z); }
      z.className = "rs-pop p-" + p.t; pose(z, p.t === "sugg" ? p.l.map((x, i) => `<button class="rs-s${i === p.i ? " on" : ""}" data-s="${i}">${e_(x.t)}${x.s ? `<small>${e_(x.s)}</small>` : ""}</button>`).join("") : p.t === "menu" ? p.l.map((x, i) => x === "-" ? "<hr>" : x.titre ? `<b class="rs-pop-t">${e_(x.titre)}</b>` : `<button class="rs-s" data-menu="${i}"${x.non ? " disabled" : ""}>${e_(x.t)}${x.s ? `<small>${e_(x.s)}</small>` : ""}</button>`).join("") : o.pop(p));
      const b = tout().getBoundingClientRect(), w = z.offsetWidth, h = z.offsetHeight, a = p.ancre;
      z.style.left = Math.max(6, Math.min(b.width - w - 6, (p.droite ? a.right - w : a.left) - b.left)) + "px";
      z.style.top = Math.max(6, a.bottom - b.top + h + 8 > b.height && a.top - b.top > h + 8 ? a.top - b.top - h - 4 : Math.min(b.height - h - 6, a.bottom - b.top + 4)) + "px";
      z.style.minWidth = p.large ? p.large + "px" : "";
    }
    function ouvrePop(p, e) { C.pop = Object.assign({ ancre: ancreDe(e) }, p); peintPop(); }
    function fermePop() { if (C.pop) { C.pop = null; peintPop(); } }
    function propose(c, l) { if (!l || !l.length) { if (C.pop && C.pop.t === "sugg") fermePop(); return; } C.pop = { t: "sugg", l, i: -1, k: c.dataset.k || c.dataset.champ, ancre: ancreDe(c), large: c.offsetWidth }; peintPop(); }
    function bougePop(sens) { const p = C.pop, n = p && p.l ? p.l.length : 0; if (!n) return false; p.i = (p.i + sens + n + (p.i < 0 && sens < 0 ? 1 : 0)) % n; peintPop(); const x = r$(".rs-pop .rs-s.on"); if (x) x.scrollIntoView({ block: "nearest" }); return true; }
    /* (Chrome dit « change » d'une case à moitié écrite qu'on lui retire en repeignant : enPose le fait taire. Le « blur » écouté plus bas est celui de la fenêtre, pas des cases)
       tant que le bouton est enfoncé, ou qu'une liste est dépliée, rien ne se repeint dessous : le clic ou le choix se perdrait */
    const lache = () => { appui = false; if (attendue) { attendue = false; tantot(); } };
    const W = D().defaultView, leve = ev => { if (ev.type === "blur" && ev.target !== W) return; if (!(ev.target && ev.target.tagName === "SELECT")) setTimeout(lache, 0); }, passe = ev => { if (appui && !ev.buttons && !(D().activeElement || {}).matches("select")) lache(); };
    r.addEventListener("pointerdown", ev => {
      const t = ev.target; if (C.pop && !t.closest(".rs-pop") && !(t.dataset && t.dataset.sugg)) fermePop();
      if (t.closest(".rs-pop") && !ECRIT.test(t.tagName)) ev.preventDefault();      // la case garde le clavier pendant qu'on choisit une proposition
      if (!ev.button) appui = true;
    }, true);
    r.addEventListener("mousedown", ev => { if (ev.target.closest(".rs-pop") && !ECRIT.test(ev.target.tagName)) ev.preventDefault(); });
    r.addEventListener("click", () => { const due = attendue; appui = attendue = false; if (due) tantot(); }, true);
    r.addEventListener("focusout", ev => { const e = ev.target; if (e.tagName === "SELECT") setTimeout(lache, 0); if (e.__du) e.dispatchEvent(new Event("change", { bubbles: true })); });      // une case refaite pendant qu'on y tapait ne dit pas d'elle-même qu'elle a changé
    r.addEventListener("change", ev => { if (enPose) return ev.stopImmediatePropagation(); ev.target.__du = false; if (ev.target.tagName === "SELECT") setTimeout(lache, 0); }, true);
    ["pointerup", "pointercancel", "blur"].forEach(n => W.addEventListener(n, leve, true)); W.addEventListener("pointermove", passe, true);
    const ferme = () => { fini = true; clearTimeout(parle.t); clearTimeout(tantot.t); ["pointerup", "pointercancel", "blur"].forEach(n => W.removeEventListener(n, leve, true)); W.removeEventListener("pointermove", passe, true); };
    return Object.assign(C, { r, r$, tout, D, pose, foyer, repeint, tantot, plusTard, parle, motHtml, peintPied, peintPop, ouvrePop, fermePop, propose, bougePop, ancreDe, ferme, muet: () => muet, appui: v => { if (v !== undefined) { appui = v; if (!v) attendue = false; } return appui; } });
  }
  async function copie(t, r) {        // vers le presse-papiers ; une fenêtre du Mac a le sien
    const D = r.ownerDocument; try { await D.defaultView.navigator.clipboard.writeText(t); return true; } catch (e) {}
    const z = D.createElement("textarea"); z.value = t; z.style.cssText = "position:fixed;opacity:0"; r.appendChild(z); z.select(); let ok = false; try { ok = D.execCommand("copy"); } catch (e) {} z.remove(); return ok;
  }
  function telecharge(t, nom, type) { const a = document.createElement("a"), u = URL.createObjectURL(new Blob([t], { type })); a.href = u; a.download = nom; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
  return Object.assign(cadre, { e: e_, ecrire, copie, telecharge });
})();
