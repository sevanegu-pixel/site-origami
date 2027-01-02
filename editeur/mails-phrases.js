/* Origami Atelier : les phrases toutes faites. Ce qu'on écrit dix fois par semaine se garde une fois, et revient d'un clic, ou en tapant « ; » et les
   premières lettres de son raccourci. Une phrase peut dire {{prenom}} (la personne à qui on écrit), et laisser des [cases] à remplir, où Tab passe de
   l'une à l'autre. Elles restent sur l'ordinateur, avec les modèles à soi (mails-modeles.js).
     trouve(debut)               celles dont le raccourci ou le nom commence ainsi
     pose(phrase, valeurs)       { html, cases } : prête à mettre dans le mail
     choix(W, ancre, { prends(p), choisi, dit })      la liste, sous son bouton ; choisi : le morceau de mail sélectionné, à garder
   Une phrase : { id, nom, rac, h } */
"use strict";
const MailsPhrases = (() => {
  const MM = MailsModeles, EC = MailsEcran, LE = MailsLecture, MX = MailsMime, T = EC.trait, NOMS = { prenom: "Prénom", nom: "Nom", email: "Adresse", site: "Nom du site", lien_site: "Adresse du site" };
  const nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(), rac = s => nu(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 16).replace(/-$/, "");
  const tu = () => { try { return !!JSON.parse(localStorage.getItem("mep-mails") || "{}").tu; } catch (e) { return false; } };
  /* De quoi commencer : [nom, raccourci, en disant vous, en disant tu] */
  const EXEMPLES = [
    ["Bien reçu", "recu", "Merci pour votre message, je l'ai bien reçu. Je vous réponds d'ici [quand].", "Merci pour ton message, je l'ai bien reçu. Je te réponds d'ici [quand]."],
    ["Envoyer le dossier", "dossier", "Vous trouverez ci-joint le dossier de [le spectacle], avec la fiche technique et des photos. Je reste à disposition pour toute question.", "Tu trouveras ci-joint le dossier de [le spectacle], avec la fiche technique et des photos. Dis-moi si tu as des questions."],
    ["Proposer un appel", "appel", "Auriez-vous un moment pour en parler au téléphone ? Je suis disponible [les jours et les heures].", "Tu aurais un moment pour en parler au téléphone ? Je suis disponible [les jours et les heures]."],
    ["Demander des dates", "dates", "Quelles dates auriez-vous en tête ? De notre côté, [la période] est encore libre.", "Quelles dates tu aurais en tête ? De notre côté, [la période] est encore libre."],
    ["Relancer", "relance", "Je me permets de revenir vers vous au sujet de [quoi]. Avez-vous eu le temps d'y jeter un œil ?", "Je reviens vers toi au sujet de [quoi]. Tu as eu le temps d'y jeter un œil ?"],
    ["Infos pratiques", "venir", "Rendez-vous le [jour] à [heure], [adresse]. Il est préférable d'arriver un quart d'heure avant.", "Rendez-vous le [jour] à [heure], [adresse]. C'est mieux d'arriver un quart d'heure avant."],
    ["Adresse de facturation", "facture", "Pouvez-vous m'envoyer l'adresse de facturation, et le nom de la personne à qui adresser la facture ?", "Tu peux m'envoyer l'adresse de facturation, et le nom de la personne à qui adresser la facture ?"],
    ["Dire non", "non", "Merci d'avoir pensé à nous. Cette fois nous ne pourrons pas, mais gardons le contact : ce serait avec plaisir une prochaine fois.", "Merci d'avoir pensé à nous. Cette fois on ne pourra pas, mais gardons le contact : ce serait avec plaisir une prochaine fois."],
    ["Remercier après", "merci", "Un grand merci pour votre accueil et pour ces beaux moments. Nous en gardons un très bon souvenir.", "Un grand merci pour ton accueil et pour ces beaux moments. On en garde un très bon souvenir."],
  ];
  const miennes = () => MM.phrases(), exemples = () => { const t = tu(), pris = new Set(miennes().map(p => p.rac)); return EXEMPLES.filter(x => !pris.has(x[1])).map(([nom, r, v, t_]) => ({ id: "ex-" + r, nom, rac: r, h: esc(t ? t_ : v), exemple: 1 })); }, liste = () => miennes().concat(exemples());
  const clair = p => LE.enClair(p.h).replace(/\s+/g, " ").trim();
  function trouve(t) { t = nu(t); const L = liste(), note = p => p.rac === t ? 3 : p.rac.startsWith(t) ? 2 : nu(p.nom).split(/[^a-z0-9]+/).some(x => x.startsWith(t)) ? 1 : 0; return t ? L.map(p => [note(p), p]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : L; }

  /* prête à poser : {{prenom}} devient le prénom, ou une case à remplir si on ne le sait pas */
  function pose(p, valeurs) {
    const v = valeurs || {}, h = LE.propre(p.h).replace(/\{\{\s*([^{}|]+?)\s*(?:\|([^{}]*))?\}\}/g, (x, k, repli) => { const c = MX.cle(k.replace(/<[^>]+>/g, "")), y = v[c]; return y != null && String(y).trim() ? esc(String(y)) : repli != null ? repli.trim() : `[${esc(NOMS[c] || k)}]`; });
    const d = document.implementation.createHTMLDocument("").body; d.innerHTML = h; const seul = d.childNodes.length === 1 && /^(DIV|P)$/.test(d.firstChild.tagName || ""); return { html: seul ? d.firstChild.innerHTML : d.innerHTML.replace(/<(\/?)p\b[^>]*>/g, "<$1div>"), cases: [...new Set(d.textContent.match(/\[[^\][\n]{1,60}\]/g) || [])] };
  }

  /* ---------- en garder une, la changer ---------- */
  async function edite(W, p, dit) {
    const d = W.ownerDocument, neuve = !p.id || p.exemple, r = await EC.question(W, { cls: "large ml-phe", titre: neuve ? "Une phrase à garder" : "Changer cette phrase", ok: "Garder", html: `<div class="ml-feuille" contenteditable="true" role="textbox" aria-multiline="true" aria-label="La phrase" spellcheck="true">${LE.propre(p.h || "")}</div><p class="petit"><button type="button" data-var="prenom">＋ Prénom</button><button type="button" data-case>＋ Une case à remplir</button> <span>Un mot entre [crochets] se remplit au moment d'écrire ; Tab passe au suivant.</span></p><div class="rang"><label>Son nom</label><input type="text" data-nom value="${esc(p.nom || "")}" maxlength="60" placeholder="Pour la retrouver"></div><div class="rang"><label>Son raccourci</label><span class="ml-phrac">;<input type="text" data-rac value="${esc(p.rac || "")}" maxlength="16" spellcheck="false" placeholder="dossier"></span></div>`,
      lis: F => ({ h: F.querySelector(".ml-feuille").innerHTML, nom: F.querySelector("[data-nom]").value.trim(), rac: F.querySelector("[data-rac]").value }),
      prete: F => {
        const f = F.querySelector(".ml-feuille"), n = F.querySelector("[data-nom]"), c = F.querySelector("[data-rac]"); let libre = !p.rac; n.addEventListener("input", () => { if (libre) c.value = rac(n.value.split(/\s+/).filter(x => x.length > 2).slice(0, 2).join(" ") || n.value); }); c.addEventListener("input", () => { libre = false; });
        F.addEventListener("pointerdown", ev => { if (ev.target.closest("[data-var],[data-case]")) ev.preventDefault(); }); F.addEventListener("click", ev => { const b = ev.target.closest("[data-var],[data-case]"); if (!b) return; if (!f.contains(d.activeElement) && d.activeElement !== f) { f.focus(); const s = d.getSelection(); s.selectAllChildren(f); s.collapseToEnd(); } d.execCommand("insertText", false, b.dataset.var ? `{{${b.dataset.var}}}` : "[à remplir]"); });
        if (!p.h) setTimeout(() => f.focus(), 0);
      } });
    if (!r) return null; const texte = LE.enClair(r.h).trim(); if (!texte) { dit("Il n'y a rien à garder : la phrase est vide."); return null; }
    const nom = r.nom || texte.replace(/\s+/g, " ").slice(0, 40), autres = new Set(miennes().filter(x => x.id !== p.id).map(x => x.rac)), voulu = rac(r.rac) || rac(nom.split(/\s+/).slice(0, 2).join(" ")) || "phrase"; let c = voulu; for (let i = 2; autres.has(c); i++) c = voulu.slice(0, 14) + i;
    const x = { id: neuve ? nouvelId() : p.id, nom, rac: c, h: LE.propre(r.h) }; if (!await MM.gardePhrase(x)) return null; dit(`Phrase gardée. Pour la retrouver en écrivant : ;${c}`); return x;
  }

  /* ---------- la liste ---------- */
  function choix(W, ancre, o) {
    const b = EC.bulle(W, ancre, { cls: "ml-phr", html: `<input type="search" placeholder="Chercher une phrase" spellcheck="false"><div></div><footer><button type="button" data-neuve>${o.choisi ? "Garder ce qui est choisi…" : "＋ Nouvelle phrase…"}</button></footer>` }), z = b.e.querySelector("div"), i = b.e.querySelector("input"); let la = 0, L = [];
    const rang = p => `<div class="ml-ph" data-p="${esc(p.id)}" role="option"><p><b>${esc(p.nom)}</b><small>;${esc(p.rac)}</small></p><span>${esc(clair(p))}</span><i><button type="button" data-change title="${p.exemple ? "En faire une à moi" : "Changer"}">✎</button>${p.exemple ? "" : `<button type="button" data-retire title="Retirer">✕</button>`}</i></div>`;
    const marque = () => { const E = z.querySelectorAll(".ml-ph"); E.forEach((e, n) => e.classList.toggle("on", n === la)); if (E[la]) { const e = E[la]; if (e.offsetTop < z.scrollTop) z.scrollTop = e.offsetTop - 24; else if (e.offsetTop + e.offsetHeight > z.scrollTop + z.clientHeight) z.scrollTop = e.offsetTop + e.offsetHeight - z.clientHeight; } };
    const peint = () => { const t = nu(i.value), va = p => !t || nu(p.nom + " " + p.rac + " " + clair(p)).includes(t), M_ = miennes().filter(va), X = exemples().filter(va); L = M_.concat(X); la = Math.min(la, Math.max(0, L.length - 1)); z.innerHTML = (M_.length ? `<h6>Mes phrases</h6>${M_.map(rang).join("")}` : "") + (X.length ? `<h6>Pour commencer</h6>${X.map(rang).join("")}` : "") || `<p class="petit">Aucune phrase avec ces mots.</p>`; marque(); b.situe(); };
    peint(); i.addEventListener("input", () => { la = 0; peint(); });
    b.e.addEventListener("keydown", ev => { if (/^Arrow(Up|Down)$/.test(ev.key) && L.length) { ev.preventDefault(); la = (la + (ev.key === "ArrowDown" ? 1 : L.length - 1)) % L.length; marque(); } else if (ev.key === "Enter" && ev.target === i && L[la]) { ev.preventDefault(); b.ferme(); o.prends(L[la]); } });
    b.e.addEventListener("click", async ev => {
      if (ev.target.closest("[data-neuve]")) { b.ferme(); return void edite(W, { h: o.choisi || "" }, o.dit); } const e = ev.target.closest("[data-p]"), p = e && L.find(x => x.id === e.dataset.p); if (!p) return;
      if (ev.target.closest("[data-change]")) { b.ferme(); edite(W, p, o.dit); } else if (ev.target.closest("[data-retire]")) { await MM.retirePhrase(p.id); peint(); o.dit(`« ${p.nom} » n'est plus dans tes phrases.`, { fait: () => MM.gardePhrase(p) }); } else { b.ferme(); o.prends(p); }
    });
    i.focus(); return b;
  }
  return { liste, trouve, pose, choix, edite, clair };
})();
