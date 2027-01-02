/* Origami Atelier : écrire à une ou à plusieurs personnes avec un modèle (mailsOuvre({ ecrire }), ou « Écrire avec… » dans la fenêtre « Mails »). À
   gauche, à qui ; au milieu, le mail que la personne choisie recevra, pour de vrai ; à droite, le modèle et ce qu'il reste à remplir. Chacun reçoit le
   sien : personne ne voit les adresses des autres.
     MailsEnvois.ouvre(R, { a: [{ email, prenom, nom, valeurs }], modele (numéro ou modèle), valeurs (les mêmes pour tous), envoie, titre, retour(), modifie(modele, etat),
       boite (une boîte reliée), pieces (jointes à chaque mail), relance (le numéro d'un envoi suivi : chacun porte alors { fil, mid, sujet }, sa conversation), depuis, parti() })
   Par une boîte reliée, l'envoi peut attendre son heure, et se suit ensuite dans « Envois à plusieurs » (mails-suivi.js).
   envoie(messages) : celui qui ouvre la fenêtre envoie lui-même (les réservations, par leur script). Il reçoit [{ a, objet, html, texte }], mails
   remplis, et rend [{ a, ok, erreur }] dans le même ordre ; ok: null veut dire qu'on ne sait pas si le mail est parti. */
"use strict";
const MailsEnvois = (() => {
  const M = MailsMoteur, MM = MailsModeles, EC = MailsEcran, MI = MailsImages, MX = MailsMime, T = EC.trait, LOT = 10, LIMITE = 18e6;
  const LONGUES = /^(mot|message|infos|texte|note|options)$/, ETATS = { part: "Il part…", ok: "Parti", mal: "Pas parti", flou: "Peut-être parti", prog: "Programmé" };
  const plein = v => v != null && v !== false && String(v).trim() !== "", nb = (n, un, des) => `${n} ${n > 1 ? des : un}`;
  const nomDe = p => [p.prenom, p.nom].filter(Boolean).join(" ") || p.email || "Sans nom";

  function ouvre(R, o) {
    o = o || {}; const Dd = R.ownerDocument, Fn = Dd.defaultView || window;
    let m = M.copieDe(typeof o.modele === "string" && o.modele ? MM.lit(o.modele) || MM.neuf(o.modele, { photos: 1 }) : o.modele || MM.neuf("mot", { photos: 1 })), fini = false, vue = "ordi", enCours = null, attente = null, D = null, Fw = null;
    let gens = (o.a || []).map(p => ({ email: String(p.email || p.a || "").trim(), prenom: p.prenom || "", nom: p.nom || "", valeurs: Object.assign({}, p.valeurs), etat: p.etat || "", erreur: p.erreur || "", fil: p.fil || "", mid: p.mid || "", sujet: p.sujet || "" })), la = 0;
    let pieces = o.pieces || [], suivi = o.suivi || "", memeFil = o.memeFil !== false; const meme = p => !!(o.relance && memeFil && p && p.fil), objetDe = (p, t) => meme(p) ? (/^\s*re\s*:/i.test(p.sujet) ? p.sujet : "Re: " + (p.sujet || "")) : t, poids = () => pieces.reduce((n, p) => n + p.taille, 0);      // une relance reprend la conversation, donc son objet
    const communes = {}; Object.entries(o.valeurs || {}).forEach(([k, v]) => { communes[MX.cle(k)] = v; });
    R.innerHTML = `<div class="ml ml-en" tabindex="-1"><header class="ml-haut"><button type="button" data-a="retour" class="ml-retour">‹ ${esc(o.motRetour || "Modèles")}</button><b class="ml-titre"></b><span class="ml-etat" role="status"></span>
        <span class="ml-lot"><button type="button" data-vue="ordi" title="Comme sur un ordinateur">${T("ordi")}</button><button type="button" data-vue="tel" title="Comme sur un téléphone">${T("tel")}</button></span><button type="button" data-a="plus" title="D'autres façons de l'envoyer" aria-label="Plus">⋯</button><span class="ml-lot"><button type="button" data-a="envoie" class="fort"></button><button type="button" data-a="heures" class="fort" title="L'envoyer plus tard" aria-label="L'envoyer plus tard">${T("bas")}</button></span></header>
      ${EC.onglets([["gens", "À qui"], ["mail", "Le mail"], ["reg", "Réglages"]])}
      <aside class="ml-gens"><form class="ml-ajout"><input type="text" data-ajout placeholder="Une adresse, ou coller une liste" aria-label="Ajouter des personnes" autocomplete="off" spellcheck="false"><button type="submit" title="Ajouter">＋</button></form><div class="ml-qui-liste" role="listbox" tabindex="0" aria-label="Les personnes"></div><footer><span></span><button type="button" data-a="fichier" title="${typeof Resa !== "undefined" ? "Les gens qui ont réservé une date, ou un fichier .csv venu d'un tableur" : "Un fichier .csv, venu d'un tableur : chaque colonne devient une variable"}">${typeof Resa !== "undefined" ? "Ajouter des gens…" : "Importer une liste…"}</button></footer><input type="file" data-liste accept=".csv,.tsv,.txt,text/csv,text/plain" hidden><input type="file" data-joint multiple hidden></aside>
      <main class="ml-centre"><div class="ml-lettre"><div class="ml-pas"><button type="button" data-a="avant" title="La personne d'avant (↑)">‹</button><span></span><button type="button" data-a="apres" title="La personne d'après (↓)">›</button></div><p class="ml-objet"></p><p class="ml-vers"></p></div><div class="ml-scn"><div class="ml-page"></div></div></main>
      <aside class="ml-droite"><div class="ml-reg"></div></aside></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), L = q(".ml-qui-liste"), P = q(".ml-reg"), scn = q(".ml-scn"), page = q(".ml-page"), dit = (t, x) => EC.mot(W, t, x);
    const cadre = EC.cadre(Dd, "ml-f"), F = cadre.f; page.appendChild(F);
    EC.volets(W, gens.length ? "mail" : "gens", k => { if (k === "mail") setTimeout(() => mesure(), 0); });      // dans une fenêtre étroite, un volet à la fois

    /* ---------- ce que chacun lira ---------- */
    const aMoi = () => gens[la] || { email: "", prenom: "", nom: "", valeurs: {} };
    function valeursDe(p) {           // du plus général au plus précis : le site, tout le monde, la personne
      const r = {}, met = t => Object.entries(t || {}).forEach(([k, v]) => { if (plein(v) || Array.isArray(v) || (v && typeof v === "object")) r[MX.cle(k)] = v; }), I = MM.identite();
      met({ site: I.nom, lien_site: I.adresse }); met(communes); met({ prenom: p.prenom, nom: p.nom, email: p.email }); met(p.valeurs); return r;
    }
    const variables = () => M.variablesDe(m).map(v => ({ v, k: MX.cle(v), nom: MailsCreateur.nomVar("{{" + v + "}}", m.pour) })).filter((x, i, l) => !/^(champ|valeur|reponses|site|lien_site|email)$/.test(x.k) && l.findIndex(y => y.k === x.k) === i);
    const perso = x => /^(prenom|nom)$/.test(x.k) || gens.some(p => Object.keys(p.valeurs).some(k => MX.cle(k) === x.k));
    const sansRepli = () => M.trousDe(m);      // celles qui laisseraient un trou ; « {{prenom|toi}} » a de quoi faire
    const replis = () => { const r = {}; JSON.stringify([m.objet, m.avant, m.b]).replace(/\{\{\s*([^#/{}|][^{}|]*?)\s*\|([^{}]*)\}\}/g, (t, v, x) => { r[MX.cle(v)] = M.entites(x.trim()); return ""; }); return r; };
    const trous = (p, S, V) => { const v = valeursDe(p); return V.filter(x => S.has(x.k) && !plein(v[x.k])); };

    const fait = p => p.etat === "ok" || p.etat === "prog";

    /* ---------- à gauche : à qui ---------- */
    function peintGens() {
      const S = sansRepli(), V = variables(), y = L.scrollTop, mauvais = gens.filter(p => !MX.valide(p.email)).length;
      L.innerHTML = gens.map((p, i) => { const t = trous(p, S, V), mal = !MX.valide(p.email); return `<div class="ml-g${i === la ? " on" : ""} ${p.etat}" role="option" aria-selected="${i === la}" data-i="${i}"><span><b>${esc(nomDe(p))}</b><small${mal ? ' class="mal"' : ""}>${p.etat === "mal" || p.etat === "flou" ? esc(p.erreur || ETATS[p.etat]) : mal ? "Cette adresse ne convient pas" : nomDe(p) === p.email ? "" : esc(p.email)}</small></span>${p.etat ? `<i title="${ETATS[p.etat]}">${{ part: "…", ok: "✓", mal: "!", flou: "?", prog: "✓" }[p.etat]}</i>` : t.length ? `<i class="trou" title="Il manque : ${esc(t.map(x => x.nom).join(", "))}">•</i>` : ""}${enCours || fait(p) ? "" : `<button type="button" data-x title="Ne pas lui écrire">✕</button>`}</div>`; }).join("")
        || `<p class="ml-rien2">À qui écrire ? Taper une adresse, ou coller une liste : des adresses, « Prénom Nom &lt;adresse&gt; », ou les colonnes d'un tableur.</p>`;
      L.scrollTop = y; const e = L.querySelector(".on"); if (e) { const a = e.offsetTop - L.offsetTop; if (a < L.scrollTop) L.scrollTop = a; else if (a + e.offsetHeight > L.scrollTop + L.clientHeight) L.scrollTop = a + e.offsetHeight - L.clientHeight; }
      q(".ml-gens footer span").textContent = gens.length ? nb(gens.length, "personne", "personnes") + (mauvais ? `, ${nb(mauvais, "adresse à revoir", "adresses à revoir")}` : "") : ""; haut();
    }
    function ajoute(texte) { const l = MX.gens(texte); if (!l.length) { dit("Aucune adresse dans ce texte."); return false; } return ajouteGens(l); }
    function ajouteGens(l) {
      const deja = new Set(gens.map(p => p.email.toLowerCase())), neufs = l.filter(p => !deja.has(p.email.toLowerCase()));
      if (!neufs.length) { dit(l.length > 1 ? "Ces personnes y sont déjà." : "Cette personne y est déjà."); return true; }
      la = gens.length; gens = gens.concat(neufs.map(p => Object.assign({ etat: "", erreur: "" }, p))); tout(); if (neufs.length > 1) dit(`${nb(neufs.length, "personne ajoutée", "personnes ajoutées")}${l.length > neufs.length ? `, ${l.length - neufs.length} y ${l.length - neufs.length > 1 ? "étaient" : "était"} déjà` : ""}.`); return true;
    }
    /* les gens d'une date, venus de la fenêtre « Réservations » : leur prénom, leur date et leurs places suivent, de quoi remplir un modèle */
    const resa = () => typeof Resa !== "undefined" && typeof ResaLiens !== "undefined";
    async function gensDate(ancre) {
      await ResaLiens.prete(); if (fini) return; let etat = "ok"; const RL = ResaLiens, garde = { ok: r => r.s === "ok", attente: r => r.s === "attente" || r.s === "propose", tous: r => r.s !== "annule" }, de = (x, e) => { const la = new Set(); return Resa.deDate(x.i).filter(r => garde[e](r) && MX.valide(r.m || "") && !la.has(r.m.toLowerCase()) && la.add(r.m.toLowerCase())); };
      const D_ = RL.dates().filter(x => de(x, "tous").length), T_ = [["Les dates à venir", D_.filter(x => !RL.passee(x))], ["Les dates passées", D_.filter(RL.passee).reverse()]]; if (!D_.length) return dit("Personne n'a encore réservé avec une adresse mail.");
      const b = EC.bulle(W, ancre, { cls: "ml-dates", html: `<div class="segs">${[["ok", "Confirmées"], ["attente", "En attente"], ["tous", "Toutes"]].map(([k, n]) => `<button type="button" data-s="${k}">${n}</button>`).join("")}</div><div class="ml-dl"></div>` }), z = b.e.querySelector(".ml-dl");
      const peint = () => { b.e.querySelectorAll("[data-s]").forEach(x => x.classList.toggle("on", x.dataset.s === etat)); z.innerHTML = T_.map(([t, l]) => { l = l.map(x => [x, de(x, etat).length]).filter(x => x[1]); return l.length ? `<h6>${t}</h6>${l.map(([x, n]) => `<button type="button" data-d="${esc(x.i)}" title="${esc(RL.nomDate(x))}"><span>${esc(RL.nomDate(x))}</span><small>${n}</small></button>`).join("")}` : ""; }).join("") || `<p class="petit">Personne dans ce cas.</p>`; b.situe(); }; peint();
      b.e.addEventListener("click", ev => { const s = ev.target.closest("[data-s]"), d = ev.target.closest("[data-d]"); if (s) { etat = s.dataset.s; return peint(); } if (!d) return; const x = D_.find(y => String(y.i) === d.dataset.d); b.ferme(); ajouteGens(de(x, etat).map(r => ({ email: r.m, prenom: r.p || "", nom: r.n || "", valeurs: RL.valeurs(r) }))); });
    }
    function ote(i) { const p = gens[i]; gens = gens.filter(x => x !== p); la = Math.max(0, Math.min(la > i ? la - 1 : la, gens.length - 1)); tout(); dit(`${nomDe(p)} ne recevra rien.`, { fait: () => { gens.splice(Math.min(i, gens.length), 0, p); la = i; tout(); } }); }
    const va = i => { if (i < 0 || i >= gens.length || i === la) return; la = i; peintGens(); volet(); lettre(); };

    /* ---------- au milieu : le mail de la personne choisie ---------- */
    const enTexte = s => M.entites(String(s || ""));
    function lettre() {
      const p = aMoi(), n = gens.length; q(".ml-pas span").textContent = n ? `${la + 1} sur ${n}` : ""; q(".ml-pas").hidden = n < 2; q('[data-a="avant"]').disabled = la < 1; q('[data-a="apres"]').disabled = la >= n - 1;
      const c = MM.remplit(MM.compile(m, { but: "voir" }), valeursDe(n ? p : Object.assign({}, p, { valeurs: Object.assign({}, MM.exemple(m.pour)) })));
      const ob = n ? objetDe(p, enTexte(c.objet)) : enTexte(c.objet); q(".ml-objet").textContent = ob || "(sans objet)"; q(".ml-objet").classList.toggle("vide", !ob); q(".ml-vers").innerHTML = n ? `À <b>${esc(nomDe(p))}</b>${nomDe(p) === p.email ? "" : ` ${esc(p.email)}`}` : "Un exemple, avant de choisir à qui écrire";
      if (D) { EC.montre(D, EC.lis(c.html)); mesure(); }
    }
    function mesure() {
      if (!D || fini || !scn.clientWidth) return; const tel = vue === "tel", larg = +MM.entier(m).a.larg || 600, w = tel ? 390 : Math.max(larg + 44, scn.clientWidth), k = Math.min(1, scn.clientWidth / w), h = Math.max(EC.hauteurDe(D), Math.floor(scn.clientHeight / k));
      W.classList.toggle("tel", tel); F.style.width = w + "px"; F.style.height = h + "px"; F.style.transform = k < 1 ? `scale(${k})` : ""; page.style.width = Math.round(w * k) + "px"; page.style.height = Math.round(h * k) + "px";
    }

    /* ---------- à droite : le mail, ce qui est pareil pour tous, ce qui est à cette personne ---------- */
    const champ = (x, v, ou, d) => `<div class="rang haut"><label>${esc(x.nom)}</label>${LONGUES.test(x.k) ? `<textarea rows="3" data-${ou}="${esc(x.k)}" placeholder="${esc(d || "")}">${esc(v == null ? "" : String(v))}</textarea>` : `<input type="text" data-${ou}="${esc(x.k)}" value="${esc(v == null ? "" : String(v))}" placeholder="${esc(d || "")}">`}</div>`;
    function volet() {
      const p = aMoi(), V = variables(), pourTous = V.filter(x => !perso(x)), aElle = V.filter(perso), ch = (l, t) => l.length ? `<optgroup label="${t}">${l.map(x => `<option value="${esc(x.id)}"${x.id === m.id ? " selected" : ""}>${esc(x.nom)}</option>`).join("")}</optgroup>` : "", site_ = Object.values(MM.duSite()), miens = MM.miens(), connu = site_.concat(miens).some(x => x.id === m.id) || MM.DEPARTS.some(d => d.id === m.id);
      const avis = MM.controle(m).filter((x, i, l) => x.g === "mal" && l.findIndex(y => y.m === x.m) === i).map(x => x.reste ? { m: `Il reste du texte d'exemple : « ${x.reste} ».` } : x), lis = (t, k) => { const c = Object.keys(t).find(y => MX.cle(y) === k); return c ? t[c] : ""; }, rep = replis(), vides = pourTous.filter(x => !plein(communes[x.k]) && !rep[x.k]);
      const p_ = porte(), B_ = p_ && p_.boite ? MailsPorte.comptes() : []; P.innerHTML = `${o.relance ? `<h5>La relance</h5><label class="ml-coche"><input type="checkbox" data-meme${memeFil ? " checked" : ""}> Dans la même conversation</label><p class="petit">${memeFil ? "La personne retrouve le premier mail juste au-dessus. L'objet reste le même." : "Un nouveau mail, avec l'objet du modèle."}${memeFil ? " Envoyée plus tard, elle ne partira pas à qui aura répondu d'ici là." : ""}</p>` : ""}${B_.length > 1 && !o.relance ? `<h5>Envoyer depuis</h5><select data-boite>${B_.map(c => `<option value="${esc(c.id)}"${c.id === p_.boite.id ? " selected" : ""}>${esc(c.email)}</option>`).join("")}</select>` : ""}<h5>Le mail</h5><select data-modele>${connu ? "" : `<option value="" selected>${esc(m.nom || "Ce mail")}</option>`}${ch(miens, "Mes modèles")}${ch(site_, "Mails automatiques")}${ch(MM.DEPARTS.filter(d => !MM.duSite()[d.id]), "Modèles de départ")}</select><button type="button" data-a="modifie" class="ml-large">Retoucher ce mail…</button>${avis.slice(0, 4).map(x => `<p class="ml-avis2">${esc(x.m)}</p>`).join("")}`
        + (p_ && p_.boite ? `<h5>Pièces jointes</h5>${pieces.length ? `<div class="ml-pjs">${pieces.map(x => `<span class="ml-pj">${T(/^image\//.test(x.type) ? "image" : "fichier")}<span>${esc(x.nom)}</span><small>${MailsLecture.poids(x.taille)}</small><button type="button" data-ote="${esc(x.id)}" aria-label="Enlever">✕</button></span>`).join("")}</div>` : ""}<button type="button" data-a="joint" class="ml-large">${T("trombone")} Joindre un fichier…</button>${poids() > LIMITE ? `<p class="ml-avis2">C'est trop lourd : Gmail refuse un mail de plus de 25 Mo, et un fichier prend plus de place en voyageant.</p>` : poids() > 5e6 ? `<p class="ml-avis2">${MailsLecture.poids(poids())} par mail : certaines boîtes refusent les mails lourds. Un lien vers un fichier du site passe partout.</p>` : ""}` : "")
        + (pourTous.length ? `<h5>Pareil pour tout le monde</h5>${vides.length ? `<p class="petit">${vides.length > 1 ? `${vides.length} cases sont vides : dans le mail, elles disparaissent.` : "Une case vide disparaît du mail."}</p>` : ""}${pourTous.map(x => champ(x, communes[x.k], "tous", rep[x.k] || "rien")).join("")}` : "")
        + (gens.length ? `<h5>${esc(nomDe(p))}</h5>${champ({ k: "email", nom: "Adresse" }, p.email, "elle")}${champ({ k: "prenom", nom: "Prénom" }, p.prenom, "elle", rep.prenom || "rien")}${champ({ k: "nom", nom: "Nom" }, p.nom, "elle", rep.nom || "rien")}${aElle.filter(x => !/^(prenom|nom)$/.test(x.k)).map(x => champ(x, lis(p.valeurs, x.k), "elle", plein(communes[x.k]) ? String(communes[x.k]) : rep[x.k] || "rien")).join("")}` : "");
    }
    let minute = 0; const bientot = () => { clearTimeout(minute); minute = setTimeout(() => { if (!fini) lettre(); }, 120); };
    P.addEventListener("input", ev => {
      const i = ev.target, t = i.dataset.tous, e = i.dataset.elle, p = aMoi(); if (t) communes[t] = i.value; else if (e) { if (/^(email|prenom|nom)$/.test(e)) p[e] = i.value.trim(); else { const c = Object.keys(p.valeurs).find(k => MX.cle(k) === e) || e; p.valeurs[c] = i.value; } if (p.etat && p.etat !== "ok") { p.etat = ""; p.erreur = ""; } } else return;
      peintGens(); bientot();
    });
    P.addEventListener("change", ev => { if (ev.target.dataset.meme != null) { memeFil = ev.target.checked; volet(); lettre(); return; } if (ev.target.dataset.boite != null) { boite = ev.target.value; return; } if (ev.target.dataset.modele == null || !ev.target.value) return; const id = ev.target.value, d = MM.lit(id) || MM.neuf(id, { photos: 1 }); if (d) { m = d; tout(); } });

    /* ---------- envoyer ---------- */
    let boite = o.boite || null; const porte = () => { if (o.envoie) return { envoie: o.envoie }; const l = MailsPorte.comptes(); if (!l.length) return null; const c = l.find(x => x.id === boite) || l[0]; boite = c.id; return { boite: c, joint: true, envoie: (l, x) => MailsPorte.envoieur(c.id, null, x)(l) }; };      // celui qui ouvre la fenêtre envoie lui-même, ou c'est une boîte reliée
    const aFaire = () => gens.filter(p => MX.valide(p.email) && !fait(p) && p.etat !== "flou"), rates = () => gens.filter(p => p.etat === "mal");
    function haut() {
      const n = aFaire().length, partis = gens.filter(p => p.etat === "ok").length, progs = gens.filter(p => p.etat === "prog").length, B = q('[data-a="envoie"]'), un = gens.length === 1, R_ = rates().length;
      const t_ = q('[data-volet="gens"]'); t_.textContent = gens.length ? `À qui (${gens.length})` : "À qui"; q(".ml-titre").textContent = o.titre || (un ? `Écrire à ${nomDe(gens[0])}` : gens.length ? `Écrire à ${gens.length} personnes` : "Écrire un mail");
      q(".ml-etat").textContent = enCours ? `${enCours.fait} sur ${enCours.n}…` : partis || progs ? [partis && nb(partis, "mail parti", "mails partis"), progs && nb(progs, "mail programmé", "mails programmés"), R_ && `${R_} à refaire`].filter(Boolean).join(", ") : "";
      q('[data-a="heures"]').hidden = !!attente || !!enCours || !n || !(porte() || {}).joint;
      if (attente) { q(".ml-etat").textContent = "Les images se mettent en ligne, l'envoi suivra…"; B.textContent = "Ne plus attendre"; B.disabled = false; return; }
      if (enCours) { B.textContent = "Arrêter"; B.disabled = false; return; }
      if (!porte()) { B.textContent = "Copier ce mail"; B.disabled = false; B.title = "Mis en forme, à coller dans Gmail ou dans une autre messagerie"; return; }
      B.disabled = !n; B.textContent = !n && partis ? "C'est envoyé" : !n && progs ? "C'est programmé" : R_ && R_ === n ? `Réessayer ${R_ > 1 ? `les ${R_}` : "ce mail"}` : n < 2 ? "Envoyer" : W.classList.contains("mince") ? `Envoyer (${n})` : `Envoyer à ${n} personnes`; B.title = n ? "" : gens.length ? "" : "Choisir d'abord à qui écrire";
    }
    const enLigne = u => new Promise(ok => { const i = new Image(), t = setTimeout(() => ok(false), 9000); i.onload = () => { clearTimeout(t); ok(true); }; i.onerror = () => { clearTimeout(t); ok(false); }; i.src = u; });
    async function images() {         // avant d'envoyer : les images du mail sont-elles en ligne ? rend le mail prêt, ou null si on renonce
      const manque = []; let c = MM.compile(m, { manque }), soucis = [];
      if (manque.length) { soucis = await MI.range(manque, !sales.size).catch(e => [e.message]); c = MM.compile(m, {}); }      // dessinées ici, elles rejoignent les fichiers du site
      const U = [...new Set([...c.html.matchAll(/<img\b[^>]*\bsrc="([^"]+)"/g)].map(x => x[1].replace(/&amp;/g, "&")))].filter(u => !/\{\{/.test(u)), vues = await Promise.all(U.map(enLigne)), non = U.filter((u, i) => !vues[i]); if (!non.length && !soucis.length) return c;
      if (!MM.baseImages()) { if (await EC.question(W, { titre: "Ce site n'a pas encore d'adresse", texte: "Les images d'un mail se lisent sur le site en ligne. Il faut donc donner son adresse dans les réglages du site, ou choisir un mail sans image.", ok: "Ouvrir les réglages", non: "Annuler" })) fenetreSite("site"); return null; }
      const n = non.length || soucis.length, hors = Fn.navigator && Fn.navigator.onLine === false, v = await EC.question(W, { titre: n > 1 ? `${n} images ne sont pas encore en ligne` : "Une image n'est pas encore en ligne", texte: hors ? "L'ordinateur n'a pas de connexion : les images du mail ne peuvent pas être vérifiées." : soucis[0] || (n > 1 ? "Elles arrivent" : "Elle arrive") + " avec le site, deux ou trois minutes après son enregistrement. Envoyé tout de suite, le mail montrerait des cadres vides.", ok: hors || soucis.length ? "Vérifier de nouveau" : "Enregistrer et attendre", non: "Annuler" });
      if (!v || fini) return null; if (hors || soucis.length) return images(); if (!await enregistre() || fini) return null;
      const A_ = attente = { stop: false }; haut();      // le site se met en ligne : on regarde toutes les dix secondes, et l'envoi reprend tout seul
      try { for (let i = 0; i < 48 && !A_.stop && !fini; i++) { await new Promise(x => setTimeout(x, 1e4)); if (A_.stop || fini) return null; if ((await Promise.all(non.map(u => enLigne(u + (u.includes("?") ? "&" : "?") + "v=" + i)))).every(Boolean)) return c; } } finally { if (attente === A_) attente = null; if (!fini) haut(); }
      if (!A_.stop && !fini) dit("Les images ne sont toujours pas en ligne. Rien n'est parti : réessayer un peu plus tard.", { ms: 9000 }); return null;
    }
    async function avecImages() {     // par une boîte, les images voyagent dans le mail : rien n'a besoin d'être en ligne
      const c = await MM.compileJoint(m); c.images = await Promise.all(c.images.map(async i => ({ cid: i.n, nom: i.n, type: i.b.type, base64: MX.base64(new Uint8Array(await i.b.arrayBuffer())) }))); return c;
    }
    async function envoie(quand) {
      quand = typeof quand === "number" ? quand : 0; if (attente) { attente.stop = true; attente = null; haut(); return; }
      if (enCours) { enCours.stop = true; q(".ml-etat").textContent = "Un instant : les mails déjà confiés finissent de partir…"; return; }
      const P_ = porte(); if (!P_) return copieMail(); const l = aFaire(); if (!l.length) return; if (poids() > LIMITE) return dit("Les pièces jointes sont trop lourdes pour un mail."); if (P_.boite && navigator.onLine === false) return dit("Pas de connexion pour l'instant. Tout reste prêt ici : l'envoi se fera au retour."); const S = sansRepli(), V = variables(), creux = l.filter(p => trous(p, S, V).length);
      const ou = objetDe(l[0], enTexte(MM.remplit(MM.compile(m, { but: "voir" }), valeursDe(l[0])).objet)), parle = JSON.stringify(m.b); if (P_.joint && !pieces.length && /(ci-joint|pi[èe]ces? jointe|en pi[èe]ce|en annexe|en attach)/i.test(parle) && !await EC.question(W, { titre: "Et la pièce jointe ?", texte: "Ce mail parle d'un fichier joint, mais il n'y en a pas.", ok: "Continuer sans" })) return; q('[data-a="envoie"]').disabled = true; let c; try { c = P_.joint ? await avecImages() : await images(); } finally { if (!fini) haut(); } if (!c || fini) return;
      const reste = MM.controle(m).find(x => x.reste), autres = [...new Set(creux.flatMap(p => trous(p, S, V).map(x => x.nom.toLowerCase())))].slice(0, 3).join(", ");
      if (!await EC.question(W, { titre: (l.length > 1 ? `${quand ? "Programmer" : "Envoyer"} ce mail à ${l.length} personnes` : `${quand ? "Programmer" : "Envoyer"} ce mail à ${nomDe(l[0])}`) + " ?", texte: `${quand ? `Il partira ${MailsLecture.longue(quand)}, même ordinateur éteint. ` : ""}« ${ou || "sans objet"} »${P_.boite ? `, depuis ${P_.boite.email}` : ""}. ${l.length > 1 ? "Chacun reçoit le sien, sans voir les adresses des autres." : ""}${creux.length ? ` Pour ${creux.length > 1 ? `${creux.length} personnes` : nomDe(creux[0])}, il manque : ${autres}.` : ""}${reste ? ` Attention : il reste du texte d'exemple (« ${reste.reste} »).` : ""}`, ok: l.length > 1 ? `${quand ? "Programmer" : "Envoyer"} les ${l.length} mails` : quand ? "Programmer" : "Envoyer" })) return;
      const S_ = P_.boite && (l.length > 1 || o.relance || suivi) ? await MailsSuivi.debut({ b: P_.boite.id, id: suivi, modele: { id: m.id, nom: m.nom }, objet: ou, valeurs: Object.assign({}, communes), quand, relance: o.relance }).catch(e => { console.warn(e); return null; }) : null, pas = pieces.length ? Math.max(1, Math.min(LOT, Math.floor(15e6 / (poids() * 1.8 + 2e5)))) : LOT; if (S_ && !o.relance) suivi = S_.id;
      enCours = { fait: 0, n: l.length, stop: false }; const moi = enCours; l.forEach(p => { p.erreur = ""; p.etat = ""; }); tout();
      for (let i = 0; i < l.length && !moi.stop; i += pas) {
        const lot = l.slice(i, i + pas); lot.forEach(p => { p.etat = "part"; }); if (!fini) peintGens(); let r;
        try { r = await P_.envoie(lot.map(p => { const x = MM.remplit(c, valeursDe(p)); return Object.assign({ a: p.email, objet: objetDe(p, enTexte(x.objet)), html: x.html, texte: x.texte }, P_.joint ? { a: p.email, qui: p, images: c.images, pieces: pieces.map(y => ({ nom: y.nom, type: y.type, octets: y.u8 })), cle: p.cle || (p.cle = nouvelId() + nouvelId()) } : {}, meme(p) ? { fil: p.fil, tetes: p.mid ? { "In-Reply-To": p.mid, References: p.mid } : {} } : {}); }), { quand, lot: S_ ? S_.id : "", sauf: o.relance ? o.depuis || Date.now() : 0 }); } catch (e) { const avant = e && (e.avant || quand || /^(hors|cle|service|droits|inconnue|passe)$/.test(e.code)); r = lot.map(() => ({ ok: avant ? false : null, erreur: avant ? e.message : "Pas de réponse : ce mail est peut-être parti" })); }      // ce que la boîte refuse avant d'essayer n'est pas parti
        lot.forEach((p, j) => { const x = (Array.isArray(r) && r[j]) || { ok: null, erreur: "Pas de réponse : ce mail est peut-être parti" }; p.etat = x.ok ? quand ? "prog" : "ok" : x.ok === null ? "flou" : "mal"; p.erreur = x.erreur || ""; }); if (S_) await S_.note(lot, r).catch(e => console.warn(e)); moi.fait += lot.length; if (!fini) { la = gens.indexOf(lot[lot.length - 1]); peintGens(); }
      }
      enCours = null; if (o.parti && l.some(p => fait(p) || p.etat === "flou")) o.parti(); if (P_.boite) MailsPorte.sonde(P_.boite.id); const progs = l.filter(p => p.etat === "prog").length, bons = l.filter(p => p.etat === "ok").length, mal = l.filter(p => p.etat === "mal").length, flou = l.filter(p => p.etat === "flou").length, k = gens.findIndex(p => p.etat === "mal" || p.etat === "flou"); if (!fini) { if (k >= 0) la = k; tout(); }
      (fini ? window.dit : dit)([bons && nb(bons, "mail est parti", "mails sont partis"), progs && `${nb(progs, "mail partira", "mails partiront")} ${MailsLecture.longue(quand)}`, mal && nb(mal, "n'a pas pu partir", "n'ont pas pu partir"), flou && nb(flou, "sans réponse : vérifier avant de le refaire", "sans réponse : vérifier avant de les refaire"), l.length - bons - progs - mal - flou > 0 && `${nb(l.length - bons - progs - mal - flou, "n'est pas parti", "ne sont pas partis")}, l'envoi a été arrêté`].filter(Boolean).join(", ") + ".", fini ? 9000 : S_ && !o.relance ? { ms: 9000, geste: "Suivre les réponses", fait: () => o.suit && o.suit(S_.id) } : { ms: 9000 });      // la fenêtre fermée en route, l'envoi continue et le dit dans l'éditeur
    }

    /* ---------- sans boîte reliée : copier, ou en faire un fichier ---------- */
    const manque1 = () => { const t = gens.length ? trous(aMoi(), sansRepli(), variables()) : []; return t.length ? ` Il y manque : ${t.map(x => x.nom.toLowerCase()).join(", ")}.` : ""; };
    async function copieMail() { const c = MM.remplit(await compileIci(), valeursDe(aMoi())); dit(await EC.copie(Dd, c.texte, c.html) ? "Copié : il se colle dans un nouveau mail, avec sa mise en forme." + manque1() : "Le presse-papiers n'est pas accessible ici."); }
    async function compileIci() { const manque = []; let c = MM.compile(m, { manque }); if (manque.length) { const x = await MI.range(manque, !sales.size).catch(e => [e.message]); if (x.length) dit(x[0]); c = MM.compile(m, {}); } return c; }
    async function fichier() {
      const p = aMoi(), c = await MM.compileJoint(m), x = MM.remplit(c, valeursDe(p)), images_ = await Promise.all(c.images.map(async i => ({ cid: i.n, nom: i.n, type: i.b.type, octets: new Uint8Array(await i.b.arrayBuffer()) })));
      EC.telecharge(EC.sansAccent(`${m.nom || "mail"} ${nomDe(p)}`.trim()) + ".eml", MX.ecrit({ de: { email: MM.identite().mail, nom: MM.identite().nom }, a: p.email ? [p] : [], objet: enTexte(x.objet), html: x.html, texte: x.texte, images: images_, brouillon: true }), "message/rfc822");
    }
    function enClair() { const p = aMoi(), c = MM.remplit(MM.compile(m, {}), valeursDe(p)), a = Dd.createElement("a"); a.href = `mailto:${encodeURIComponent(p.email || "")}?subject=${encodeURIComponent(enTexte(c.objet))}&body=${encodeURIComponent(c.texte.replace(/\n/g, "\r\n").slice(0, 1800))}`; W.appendChild(a); a.click(); a.remove(); }
    const GESTES = {
      retour: () => { if (enCours) return dit("Les mails sont en train de partir."); if (o.retour) o.retour(); }, avant: () => va(la - 1), apres: () => va(la + 1), fichier: b => resa() ? EC.menu(W, b, [["Les gens d'une date…", () => gensDate(b)], ["Un fichier d'adresses (.csv)…", () => q("[data-liste]").click()]]) : q("[data-liste]").click(), envoie: () => envoie(), heures: b => { const X = MailsEcrire, P_ = porte(), non = P_ && P_.boite && MailsPorte.sansHeure(P_.boite.id, o.relance); if (non) return dit(non, { ms: 9000 }); EC.menu(W, b, X.propositions().map(([n, t]) => [n, () => envoie(t), { petit: MailsLecture.longue(t).replace(/^(demain|aujourd'hui) à /, "") }]).concat(["-", ["Choisir la date et l'heure…", async () => { const t = await X.choisitHeure(W); if (t) envoie(t); }]]), { droite: 1 }); },
      joint: b => EC.menu(W, b, [["Depuis l'ordinateur…", () => q("[data-joint]").click()], ["Depuis les fichiers du site…", () => MailsEcrire.duSite(f => joint([f]), () => dit("Ce fichier ne se lit pas."))]]),
      modifie: () => { if (enCours) return; if (o.modifie) o.modifie(m, { a: gens, valeurs: communes, pieces, suivi, memeFil, boite }); },
      plus: b => EC.menu(W, b, [porte() && ["Copier ce mail mis en forme", copieMail], ["En faire un fichier .eml", fichier], ["Ouvrir dans la messagerie, sans mise en forme", enClair], "-", ["Copier les adresses", async () => { const t = gens.map(p => p.email).filter(Boolean).join(", "); dit(t && await EC.copie(Dd, t) ? "Les adresses sont copiées." : "Il n'y a aucune adresse."); }, { non: !gens.length }], ["Vider la liste", () => { const a = gens; gens = []; la = 0; tout(); dit("La liste est vide.", { fait: () => { gens = a; tout(); } }); }, { non: !gens.length || !!enCours }]], { droite: 1 }),
    };
    function tout() { la = Math.max(0, Math.min(la, gens.length - 1)); peintGens(); volet(); lettre(); }

    W.addEventListener("click", ev => {
      const ot = ev.target.closest("[data-ote]"); if (ot) { pieces = pieces.filter(x => x.id !== ot.dataset.ote); return volet(); }
      const a = ev.target.closest("[data-a]"), v = ev.target.closest("[data-vue]"), g = ev.target.closest(".ml-g"); if (a) return void GESTES[a.dataset.a](a);
      if (v) { vue = v.dataset.vue; vues(); mesure(); return; } if (g) { if (ev.target.closest("[data-x]")) ote(+g.dataset.i); else { va(+g.dataset.i); L.focus({ preventScroll: true }); } }
    });
    const vues = () => W.querySelectorAll("[data-vue]").forEach(b => b.classList.toggle("on", b.dataset.vue === vue));
    const A = q("[data-ajout]"); q(".ml-ajout").addEventListener("submit", ev => { ev.preventDefault(); if (A.value.trim() && ajoute(A.value)) A.value = ""; A.focus(); });
    A.addEventListener("paste", ev => { const t = ev.clipboardData.getData("text/plain"); if (MX.gens(t).length > 1 || /[\n\t]/.test(t.trim())) { ev.preventDefault(); if (ajoute(t)) A.value = ""; } });
    async function joint(F) { for (const f of F) { if (f.size > LIMITE) { dit(`« ${f.name} » est trop lourd pour un mail.`); continue; } try { pieces = pieces.concat(await MailsEcrire.pieceDe(f)); } catch (e) { dit(`« ${f.name} » ne se lit pas.`); } } if (!fini) volet(); }
    q("[data-joint]").addEventListener("change", ev => { const F = [...ev.target.files]; ev.target.value = ""; joint(F); });
    async function importe(f) {        // un .csv d'Excel n'est pas toujours en utf-8
      if (!f) return; const b = new Uint8Array(await f.arrayBuffer()); if (b[0] === 80 && b[1] === 75) return dit("Ce fichier est un classeur : l'enregistrer d'abord en .csv depuis le tableur, ou copier ses colonnes et les coller ici.", { ms: 9000 });
      let t; if ((b[0] === 255 && b[1] === 254) || (b[0] === 254 && b[1] === 255)) t = new TextDecoder(b[0] === 255 ? "utf-16le" : "utf-16be").decode(b); else { try { t = new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { t = new TextDecoder("windows-1252").decode(b); } } ajoute(t.replace(/^\ufeff/, ""));
    }
    q("[data-liste]").addEventListener("change", ev => { const f = ev.target.files[0]; ev.target.value = ""; importe(f); });
    const G = q(".ml-gens"), deFichier = ev => ev.dataTransfer && [...ev.dataTransfer.types].includes("Files"); G.addEventListener("dragover", ev => { if (deFichier(ev)) { ev.preventDefault(); G.classList.add("vise"); } }); G.addEventListener("dragleave", ev => { if (!G.contains(ev.relatedTarget)) G.classList.remove("vise"); }); G.addEventListener("drop", ev => { if (!deFichier(ev)) return; ev.preventDefault(); ev.stopPropagation(); G.classList.remove("vise"); importe(ev.dataTransfer.files[0]); });
    W.addEventListener("dragover", ev => { if (deFichier(ev) && (porte() || {}).joint) ev.preventDefault(); }); W.addEventListener("drop", ev => { if (!deFichier(ev) || !(porte() || {}).joint) return; ev.preventDefault(); joint([...ev.dataTransfer.files]); });      // à gauche une liste de gens, ailleurs un fichier à joindre
    W.addEventListener("keydown", ev => {
      if (ev.target.closest(".ml-voile,.ml-bulle")) return; const cas = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName); if (cas) { if (ev.key === "Escape") ev.target.blur(); return; }
      if (/^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); va(la + (ev.key === "ArrowDown" ? 1 : -1)); } else if (/^(Backspace|Delete)$/.test(ev.key) && gens[la] && !enCours && !fait(gens[la])) { ev.preventDefault(); ote(la); }
    });
    const oeil = EC.surTaille(Fn, mesure), oeilW = EC.largeurs(W, { etroit: 980, mince: 720, mini: 360 }, autre => { if (autre) haut(); mesure(); }); oeil.observe(scn); const pretes = MI.ecoute(() => { if (!fini) bientot(); });
    cadre.pret.then(d => { if (fini || !d) return; D = d; Fw = d.defaultView; const s = D.createElement("style"); s.textContent = "html{overflow:hidden}a{cursor:default}"; D.head.appendChild(s); D.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest("a")) ev.preventDefault(); }, true); lettre(); EC.surTaille(Fw, mesure).observe(D.body); if (D.fonts) D.fonts.ready.then(() => mesure()); W.classList.add("la"); });
    vues(); tout(); if (!gens.length) A.focus();
    return { nom: "envoi", W, gens: () => gens, modele: () => m, enCours: () => !!enCours, ferme() { if (fini) return; fini = true; clearTimeout(minute); oeil.disconnect(); oeilW.disconnect(); if (typeof pretes === "function") pretes(); EC.ferme(W); } };
  }
  return { ouvre };
})();
