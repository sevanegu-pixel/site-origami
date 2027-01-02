/* Origami Atelier : relier une boîte Gmail, pas à pas (fenêtre « Mails »). L'appli tire une clé, prépare le code du script (mails-script.js), et mène la
   personne de Google jusqu'à l'adresse à coller ; chaque erreur possible ramène à l'étape qui la règle. Ici aussi : les réglages d'une boîte reliée.
     MailsRelie.ouvre(R, { retour(), fait(compte), maj (numéro d'un compte dont le script est à mettre à jour) })
     MailsRelie.reglages(W, compte)
   La clé tirée attend dans la mémoire de l'appli tant que le script n'a pas répondu : on peut fermer et reprendre plus tard, avec le même code. */
"use strict";
const MailsRelie = (() => {
  const P = MailsPorte, S = MailsScript, EC = MailsEcran, ATTENTE = "mep-boites-attente";
  const MAC = /Mac|iP(hone|ad)/.test(navigator.platform || ""), T_ = k => MAC ? "⌘" + k : "Ctrl+" + k, k_ = t => `<kbd>${t}</kbd>`;
  const attente = () => { try { return JSON.parse(localStorage.getItem(ATTENTE) || "null"); } catch (e) { return null; } }, noteAttente = x => { try { if (x) localStorage.setItem(ATTENTE, JSON.stringify(x)); else localStorage.removeItem(ATTENTE); } catch (e) {} };

  /* ---------- les petits dessins : où cliquer chez Google ---------- */
  const fig = (h, l) => `<svg class="ml-fig" viewBox="0 0 320 ${l || 150}" role="img" aria-hidden="true"><rect class="p" x=".5" y=".5" width="319" height="${(l || 150) - 1}" rx="9"/>${h}</svg>`;
  const ligne = (x, y, l, c) => `<rect class="${c || "g"}" x="${x}" y="${y}" width="${l}" height="5" rx="2.500"/>`, mot = (x, y, t, c) => `<text class="${c || ""}" x="${x}" y="${y}">${t}</text>`, anneau = (x, y, l, h) => `<rect class="a" x="${x}" y="${y}" width="${l}" height="${h}" rx="7"/>`;
  const DESSINS = {
    code: () => fig(`<rect class="b" x="1" y="1" width="318" height="26"/>${mot(14, 18, "Boîte mail", "f")}<path class="t" d="M84 27v122"/>${mot(14, 46, "Fichiers")}${ligne(14, 56, 48)}${mot(14, 84, "Services")}${anneau(92, 36, 216, 104)}${[0, 1, 2, 3, 4, 5, 6, 7].map(i => ligne(104 + (i % 3) * 10, 48 + i * 11, [150, 110, 130, 90, 140, 100, 120, 70][i], i % 4 ? "g" : "v")).join("")}${mot(200, 134, "le code collé ici", "v")}`),
    service: () => fig(`<rect class="b" x="1" y="1" width="318" height="26"/>${mot(14, 18, "Boîte mail", "f")}<path class="t" d="M100 27v122"/>${mot(14, 46, "Fichiers")}${ligne(14, 56, 56)}${mot(14, 88, "Services", "f")}${anneau(72, 74, 22, 20)}${mot(79, 88, "＋", "v")}<rect class="c" x="122" y="40" width="182" height="100" rx="8"/>${mot(134, 58, "Ajouter un service", "f")}${ligne(134, 68, 90)}${ligne(134, 80, 110)}${anneau(129, 88, 110, 17)}${mot(136, 100, "Gmail API", "v")}${mot(262, 130, "Ajouter", "v")}`),
    deploie: () => fig(`<rect class="b" x="1" y="1" width="318" height="26"/>${mot(14, 18, "Boîte mail", "f")}${anneau(232, 4, 80, 20)}${mot(242, 18, "Déployer ▾", "v")}<rect class="c" x="40" y="40" width="240" height="100" rx="8"/>${mot(54, 60, "Application Web", "f")}${mot(54, 82, "Exécuter en tant que")}${mot(190, 82, "Moi", "v")}${mot(54, 102, "Qui a accès")}${mot(190, 102, "Tout le monde", "v")}${anneau(206, 114, 64, 20)}${mot(216, 128, "Déployer", "v")}`),
    accord: () => fig(`<rect class="c" x="40" y="12" width="240" height="126" rx="8"/>${mot(54, 34, "Google n'a pas validé cette", "f")}${mot(54, 48, "application", "f")}${ligne(54, 60, 190)}${ligne(54, 70, 150)}${anneau(49, 84, 128, 18)}${mot(56, 97, "Paramètres avancés", "v")}${anneau(49, 108, 180, 18)}${mot(56, 121, "Accéder à Boîte mail", "v")}`),
  };

  const lie = h => h.replace(/« /g, "«\u00a0").replace(/ ([»:;?!])(?=[\s<.,)]|$)/g, "\u00a0$1");      // un guillemet ou deux points ne passent pas seuls à la ligne

  function ouvre(R, o) {
    o = o || {}; const Dd = R.ownerDocument; let fini = false, etape = 0, rep = null, copiee = false, collee = "", compte = null, essai = 0; const maj = o.maj ? P.compte(o.maj) : null;
    if (!maj && !attente()) noteAttente({ cle: S.cleNeuve() }); const A = maj ? { cle: maj.cle } : attente(); if (!maj && A.la) etape = A.la;
    R.innerHTML = `<div class="ml ml-re" tabindex="-1"><header class="ml-haut"><button type="button" data-a="retour" class="ml-retour">‹ ${esc(o.motRetour || "Mails")}</button><b class="ml-titre">${maj ? `Mettre à jour le script de ${esc(maj.email)}` : "Relier une boîte Gmail"}</b><span class="ml-etat"></span></header><nav class="ml-pas-l"></nav><main class="ml-pas-c"></main></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), dit = (t, x) => EC.mot(W, t, x);
    const va = (l, t) => `<a class="ml-va" href="${l}" target="_blank" rel="noopener">${t} ↗</a>`, copie = () => `<div class="ml-fil"><button type="button" class="fort" data-a="copie">${copiee ? "✓ Code copié. Le copier de nouveau" : "Copier le code"}</button>${va(maj ? "https://script.google.com/home" : "https://script.google.com/home/projects/create", maj ? "Ouvrir mes scripts Google" : "Ouvrir un nouveau script Google")}</div>`;
    const ACCORD = `<li>Google demande ton accord : « Autoriser l'accès », puis choisis ton compte.</li><li>Il prévient qu'il n'a pas validé cette application. C'est normal : c'est ton propre script. Clique sur « Paramètres avancés », puis sur « Accéder à Boîte mail », puis coche les cases s'il y en a et clique sur « Autoriser ».</li>`;
    const ETAPES = maj ? [
      ["Coller le nouveau code", () => `<p>Le script de cette boîte est une version plus ancienne. Le nouveau code se met à la place, sans rien perdre.</p>${copie()}<ol><li>Ouvre le projet « Boîte mail », avec le compte ${esc(maj.email)}.</li><li>Dans son code, sélectionne tout (${k_(T_("A"))}) et colle le nouveau à la place (${k_(T_("V"))}).</li><li>Enregistre : ${k_(T_("S"))}.</li></ol>${DESSINS.code()}`],
      ["Nouvelle version", () => `<ol><li>En haut à droite, clique sur « Déployer », puis sur « Gérer les déploiements ».</li><li>Clique sur le crayon (« Modifier »).</li><li>Dans « Version », choisis « Nouvelle version », puis clique sur « Déployer ».</li><li>Si Google redemande ton accord, donne-le comme la première fois.</li></ol><div class="ml-fil"><button type="button" class="fort" data-a="verifie">C'est fait, vérifier</button></div>${etat()}`],
    ] : [
      ["Ce qu'il faut", () => `<p>Une page ne peut pas lire Gmail elle-même. Un petit programme gratuit, un « script Google », le fait à sa place, depuis ton compte. Tu l'installes une fois, en collant le code que l'appli prépare. Il faut environ cinq minutes, sur un ordinateur.</p>
        <ul><li>Une boîte Gmail, ou l'adresse d'un compte Google Workspace.</li><li>Le script est à toi, dans ton compte : personne d'autre n'y a accès. Il ne répond qu'à cette appli, grâce à une clé tirée au hasard sur cet ordinateur.</li><li>Il lit, range et envoie. Il n'efface jamais un mail pour de bon : il le met à la corbeille, où Gmail le garde 30 jours.</li><li>Les mails gardés pour lire sans connexion restent sur cet ordinateur. Rien ne va dans le dossier du site.</li></ul>
        <p class="petit">Plusieurs boîtes ? On recommence pour chacune, avec son compte.</p>
        <details class="ml-deja"${essai ? " open" : ""}><summary>J'ai déjà relié cette boîte sur un autre ordinateur</summary><p>Là-bas : Mails, la roue de la boîte, « Relier un autre ordinateur ». Colle ici le code qu'elle donne.</p><div class="ml-fil"><input type="text" data-c="code" placeholder="origami-boite:…" autocomplete="off" spellcheck="false"><button type="button" data-a="code">Relier</button></div>${essai ? etat() : ""}</details>`],
      ["Coller le code", () => `${copie()}<ol><li>Connecte-toi avec le compte Google de la boîte à relier. Si c'est un autre compte qui s'ouvre, change-le en haut à droite.</li><li>En haut à gauche, clique sur « Projet sans titre » et appelle-le « Boîte mail ».</li><li>Dans le code déjà écrit, sélectionne tout (${k_(T_("A"))}) et colle le code copié à la place (${k_(T_("V"))}).</li><li>Enregistre : ${k_(T_("S"))}, ou l'icône de disquette.</li></ol>${DESSINS.code()}`],
      ["Ajouter Gmail", () => `<ol><li>À gauche, à côté de « Services », clique sur ＋.</li><li>Dans la liste, descends jusqu'à « Gmail API » et choisis-le. Ne change rien d'autre.</li><li>Clique sur « Ajouter » : « Gmail » apparaît sous « Services ».</li></ol>${DESSINS.service()}`],
      ["Le mettre en ligne", () => `<ol><li>En haut à droite, clique sur « Déployer », puis sur « Nouveau déploiement ».</li><li>À côté de « Sélectionner le type », clique sur la roue dentée et choisis « Application Web ».</li><li>« Exécuter en tant que » : <b>Moi</b>. « Qui a accès » : <b>Tout le monde</b>, le choix qui ne demande aucun compte. C'est la clé de l'appli qui garde la porte : sans elle, le script ne dit rien à personne.</li><li>Clique sur « Déployer ».</li>${ACCORD}<li>Copie l'« URL de l'application Web » : elle commence par https://script.google.com et finit par /exec.</li></ol><div class="ml-deux-f">${DESSINS.deploie()}${DESSINS.accord()}</div>`],
      ["Coller son adresse", () => `<p>L'« URL de l'application Web » que Google vient de donner :</p><div class="ml-fil"><input type="text" data-c="url" value="${esc(collee)}" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off" spellcheck="false"><button type="button" class="fort" data-a="verifie"${rep && rep.etat === "attente" ? " disabled" : ""}>Relier</button></div>${etat()}`],
    ];
    const RETOURS = { service: [2, "« Gmail API » n'est pas encore ajouté au script. Ajoute-le, puis reviens vérifier : rien à remettre en ligne."], cle: [maj ? 0 : 1, "Ce script répond, mais il contient un autre code. Copie celui de l'appli, colle-le, enregistre, puis remets-le en ligne : « Déployer », « Gérer les déploiements », le crayon, « Nouvelle version »."], droits: [maj ? 1 : 3, "Google n'a pas encore ton accord pour que le script lise Gmail. Dans « Déployer », « Gérer les déploiements », le crayon, « Nouvelle version », puis donne l'accord en cochant toutes les cases."],
      muet: [maj ? 1 : 3, "Google ne laisse pas l'appli parler au script. Vérifie que « Qui a accès » est sur « Tout le monde », et que l'adresse collée est bien celle qui finit par /exec."], parti_: [maj ? 1 : 3, "Il n'y a pas de script à cette adresse, ou il n'est pas en ligne. Dans « Déployer », « Gérer les déploiements », copie de nouveau l'URL de l'application Web."], script: [maj ? 0 : 1, "Le script s'arrête en route. Le code a peut-être été collé en partie : sélectionne tout avant de coller, enregistre, puis déploie une « Nouvelle version »."], ancien: [0, "C'est encore l'ancienne version qui répond. Le crayon, « Nouvelle version », « Déployer »."], autre: [maj ? 0 : 1, "Cette adresse répond, mais ce n'est pas le script de l'appli."] };
    function etat() {
      if (!rep) return ""; if (rep.etat === "attente") return `<p class="ml-dit2">Le script est interrogé… La première fois, Google prend quelques secondes.</p>`;
      if (rep.etat === "forme") return `<p class="ml-dit2 mal">Ce n'est pas l'adresse d'un script Google : elle commence par https://script.google.com et finit par /exec.</p>`; if (rep.etat === "code") return `<p class="ml-dit2 mal">Ce code n'est pas entier : il commence par « origami-boite: ».</p>`;
      const r = RETOURS[rep.etat]; return `<p class="ml-dit2 mal">${esc(r ? r[1] : P.MOTS[rep.etat] || rep.dit || "Google a répondu autre chose que prévu. Réessaie dans un moment.")}</p>${r && r[0] !== etape ? `<div class="ml-fil"><button type="button" data-etape="${r[0]}">Revoir l'étape « ${ETAPES[r[0]][0]} »</button></div>` : ""}`;
    }
    function peint() {
      if (fini) return; if (compte) return peintFait();
      q(".ml-pas-l").innerHTML = ETAPES.map((e, i) => `<button type="button" data-etape="${i}" class="${i === etape ? "on" : i < etape ? "fait" : ""}"><i>${i < etape ? "✓" : i + 1}</i>${e[0]}</button>`).join("");
      q(".ml-pas-c").innerHTML = lie(`<h2>${ETAPES[etape][0]}</h2>${ETAPES[etape][1]()}<footer class="ml-fil">${etape ? `<button type="button" data-a="avant">Étape d'avant</button>` : ""}${etape < ETAPES.length - 1 ? `<button type="button" class="${/copie/.test(ETAPES[etape][1]().slice(0, 400)) && !copiee ? "" : "fort"}" data-a="apres">${etape ? "C'est fait, étape suivante" : "Commencer"}</button>` : ""}</footer>`);
      if (!maj) noteAttente(Object.assign(attente() || A, { la: etape }));
    }
    function peintFait() {
      q(".ml-pas-l").innerHTML = ETAPES.map(e => `<button type="button" disabled class="fait"><i>✓</i>${e[0]}</button>`).join(""); const e = (compte.envoi || []).find(x => x.defaut) || {};
      q(".ml-pas-c").innerHTML = `<h2>${maj ? "C'est à jour" : `${esc(compte.email)} est reliée`}</h2>${maj ? "<p>Le script de cette boîte a la dernière version.</p>" : `<p>L'appli range déjà les mails récents sur cet ordinateur, pour les lire sans connexion.</p>
        <div class="rang"><label>Nom affiché</label><input type="text" data-c="nom" value="${esc(compte.nom || e.nom || "")}" placeholder="${esc(compte.email)}"></div><p class="petit">Le nom que voient les gens à qui tu écris.</p><div class="rang"><label>Couleur</label><span class="pastilles">${P.TEINTES.map(t => `<i data-teinte="${t}" style="background:${t}" class="${t === compte.couleur ? "on" : ""}"></i>`).join("")}</span></div>`}<footer class="ml-fil"><button type="button" class="fort" data-a="fait">${maj ? "Revenir à la boîte" : "Ouvrir la boîte"}</button>${maj ? "" : `<button type="button" data-a="autre">Relier une autre boîte</button>`}</footer>`;
    }
    async function relie(url, cle) {
      if (rep && rep.etat === "attente") return; url = String(url || "").trim(); if (!S.FORME.test(url)) { rep = { etat: "forme" }; return peint(); } rep = { etat: "attente" }; peint();
      try {
        const c = await P.relie({ url, cle }); if (maj && c.version < S.VERSION) { rep = { etat: "ancien" }; return peint(); } compte = c; rep = null; if (!maj && !essai) noteAttente(null); if (!fini) dit(maj ? "Le script est à jour." : "C'est relié.");
      } catch (e) {
        let t = e.code; if (/^(muet|parti_|lent)$/.test(t) && navigator.onLine !== false) { try { const r = await (await fetch(url)).json(); t = r.service !== S.SERVICE ? "autre" : t === "parti_" ? "script" : t; } catch (x) {} } rep = { etat: t, dit: e.dit };
      } peint();
    }
    const GESTES = {
      retour: () => o.retour && o.retour(), avant: () => { etape--; peint(); }, apres: () => { etape++; peint(); }, fait: () => o.fait ? o.fait(compte) : o.retour && o.retour(), autre: () => ouvre(R, Object.assign({}, o, { maj: null })),
      copie: async () => { copiee = await EC.copie(Dd, S.code(await S.empreinte(A.cle))); peint(); dit(copiee ? "Le code est copié. Il reste à le coller chez Google." : "Le presse-papiers n'est pas accessible ici."); },
      verifie: () => { essai = 0; relie(maj ? maj.url : collee, A.cle); }, code: () => { const c = P.decode(q('[data-c="code"]').value); essai = 1; if (!c) { rep = { etat: "code" }; return peint(); } relie(c.url, c.cle); },
    };
    W.addEventListener("click", ev => { const a = ev.target.closest("[data-a]"), e = ev.target.closest("[data-etape]"), t = ev.target.closest("[data-teinte]"); if (a) return void GESTES[a.dataset.a](); if (e) { etape = +e.dataset.etape; peint(); } else if (t) { P.change(compte.id, c => { c.couleur = t.dataset.teinte; }); peintFait(); } });
    W.addEventListener("input", ev => { const c = ev.target.dataset.c; if (c === "url") { const avant = collee; collee = ev.target.value.trim(); if (collee === avant) return; if (S.FORME.test(collee) && (S.FORME.test(avant) || Math.abs(collee.length - avant.length) > 20)) GESTES.verifie(); else if (rep && rep.etat !== "attente") { rep = null; W.querySelectorAll(".ml-pas-c .ml-dit2,.ml-pas-c .ml-dit2+.ml-fil").forEach(x => x.remove()); } } else if (c === "nom") P.change(compte.id, x => { x.nom = ev.target.value.trim(); }); });
    W.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target.dataset.c === "url") GESTES.verifie(); else if (ev.key === "Enter" && ev.target.dataset.c === "code") GESTES.code(); });
    peint(); return { nom: "relie", W, ferme() { fini = true; EC.ferme(W); } };
  }

  /* ---------- une boîte reliée : ses réglages ---------- */
  async function reglages(W, id, o) {
    const c = P.compte(id); if (!c) return; const e = (c.envoi || []).find(x => x.defaut) || {}, t = await P.taille(id), mo = t.o > 1e6 ? `${(t.o / 1e6).toFixed(t.o > 1e7 ? 0 : 1).replace(".", ",")} Mo` : `${Math.ceil(t.o / 1e3)} ko`;
    const v = await EC.question(W, { titre: c.email, cls: "large", ok: "Terminé", non: false, html: `
      <div class="rang"><label>Nom affiché</label><input type="text" data-r="nom" value="${esc(c.nom || "")}" placeholder="${esc(e.nom || c.email)}"></div>
      <div class="rang"><label>Couleur</label><span class="pastilles">${P.TEINTES.map(x => `<i data-teinte="${x}" style="background:${x}" class="${x === c.couleur ? "on" : ""}"></i>`).join("")}</span></div>
      <div class="rang"><label>Signature</label><select data-r="signature"><option value="gmail">Celle de Gmail${e.signature ? "" : " (il n'y en a pas)"}</option><option value="mienne"${c.signature != null && c.signature !== "" ? " selected" : ""}>Une autre, pour cette appli</option><option value="sans"${c.signature === "" ? " selected" : ""}>Aucune</option></select></div>
      <div class="ml-signe" contenteditable="true" data-r="texte"${c.signature ? "" : " hidden"}>${c.signature ? MailsLecture.propre(c.signature) : ""}</div>
      <div class="rang"><label>Images des mails</label><select data-r="images"><option value="">Toujours les montrer</option><option value="demande"${c.images === "demande" ? " selected" : ""}>Demander à chaque fois</option></select></div>
      <label class="ml-coche"><input type="checkbox" data-r="copie"${c.sansCopie ? "" : " checked"}> Garder les mails récents sur cet ordinateur, pour les lire sans connexion</label><p class="petit">${t.n ? `${t.n} conversation${t.n > 1 ? "s" : ""} gardée${t.n > 1 ? "s" : ""}, ${mo}.` : "Rien n'est gardé pour l'instant."}${c.sansCopie ? "" : " Sur un ordinateur partagé, mieux vaut décocher."}</p>
      <div class="ml-fil"><button type="button" data-g="code">Relier un autre ordinateur…</button>${c.version < S.VERSION ? `<button type="button" class="fort" data-g="maj">Mettre le script à jour…</button>` : ""}<button type="button" class="danger" data-g="oublie">Retirer cette boîte…</button></div><div data-code hidden><p class="petit">Ce code ouvre ta boîte : ne le colle que dans ton appli, sur ton autre ordinateur, et ne l'envoie à personne.</p><div class="ml-fil"><input type="text" readonly value="${esc(P.code(id))}"><button type="button" data-g="copie">Copier</button></div></div>`,
      prete(B, ferme) {
        B.addEventListener("click", async ev => {
          const g = ev.target.closest("[data-g]"), x = ev.target.closest("[data-teinte]"); if (x) { P.change(id, y => { y.couleur = x.dataset.teinte; }); B.querySelectorAll("[data-teinte]").forEach(i => i.classList.toggle("on", i === x)); }
          if (!g) return; if (g.dataset.g === "code") B.querySelector("[data-code]").hidden = false; else if (g.dataset.g === "copie") EC.mot(W, await EC.copie(W.ownerDocument, P.code(id)) ? "Le code est copié." : "Le presse-papiers n'est pas accessible ici."); else ferme(g.dataset.g);
        });
        B.addEventListener("change", ev => { const r = ev.target.dataset.r, z = B.querySelector('[data-r="texte"]'); if (r === "signature") { z.hidden = ev.target.value !== "mienne"; P.change(id, y => { if (ev.target.value === "gmail") delete y.signature; else y.signature = ev.target.value === "sans" ? "" : z.innerHTML || " "; }); if (!z.hidden) { if (!z.textContent.trim() && e.signature) z.innerHTML = MailsLecture.propre(e.signature); z.focus(); } } else if (r === "images") P.change(id, y => { y.images = ev.target.value; }); else if (r === "copie") { P.change(id, y => { y.sansCopie = ev.target.checked ? 0 : 1; }); if (ev.target.checked) P.remplit(id); else P.videCopie(id); } });
        B.addEventListener("input", ev => { const r = ev.target.dataset.r; if (r === "nom") P.change(id, y => { y.nom = ev.target.value.trim(); }); else if (r === "texte") P.change(id, y => { y.signature = MailsLecture.propre(ev.target.innerHTML); }); });
      } });
    if (v === "maj") return o && o.maj && o.maj(id);
    if (v === "oublie" && await EC.question(W, { titre: `Retirer ${c.email} de cette appli ?`, texte: "Les mails restent dans Gmail ; ceux gardés sur cet ordinateur s'effacent. Le script reste dans le compte Google : pour couper tout accès, l'archiver chez Google (« Déployer », « Gérer les déploiements »).", ok: "Retirer", danger: 1 })) { await P.oublie(id); EC.mot(W, `${c.email} n'est plus reliée.`); }
  }
  return { ouvre, reglages };
})();
