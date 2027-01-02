/* Origami Atelier : écrire un mail depuis une boîte reliée : un mail neuf, une réponse, un transfert, ou un modèle mis en page. Ce qu'on tape se garde
   tout seul, sur l'ordinateur d'abord, puis dans les brouillons de Gmail ; l'envoi attend quelques secondes, le temps de changer d'avis.
     MailsEcrire.ouvre(Z, { W, etat, plein, retouche(modele, suite), fini("envoie" | "range" | "jette", etat), detache(etat) })
     reponse(b, conversation, mail, tous), transfert(b, conversation, mail), depuis(b, conversation, brouillon, pieces)      un « etat » pour ouvre
   etat = { id, b (la boîte), de, a, cc, cci: [{ email, prenom, nom }], objet, corps: « riche », « modele » ou « brut », html, modele, valeurs, cite, pieces,
            fil, tetes, brouillon (son numéro chez Gmail), mail (sa version), cle } */
"use strict";
const MailsEcrire = (() => {
  const P = MailsPorte, LE = MailsLecture, EC = MailsEcran, MX = MailsMime, MM = MailsModeles, M = MailsMoteur, T = EC.trait;
  const LETTRE = "font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;color:#222222", LIMITE = 18e6, nb = (n, un, des) => `${n} ${n > 1 ? des : un}`;
  const neuve = () => nouvelId() + nouvelId(), nomDe = p => [p.prenom, p.nom].filter(Boolean).join(" ") || p.email, MAC = /Mac|iP(hone|ad)/.test(navigator.platform || ""), CMD = MAC ? "⌘" : "Ctrl+";
  const adressesDe = b => { const c = P.compte(b) || { envoi: [] }; return c.envoi && c.envoi.length ? c.envoi : [{ email: c.email, nom: c.nom, defaut: 1 }]; };
  const signatureDe = (b, de) => { const c = P.compte(b) || {}; return String(c.signature != null ? c.signature : (adressesDe(b).find(x => x.email === de) || {}).signature || "").trim(); };
  const personnes = l => (l || []).map(p => ({ email: p.email, prenom: p.prenom || "", nom: p.nom || "" }));
  const pieceDe = async f => ({ id: nouvelId(), nom: f.name, type: f.type || "application/octet-stream", taille: f.size, u8: new Uint8Array(await f.arrayBuffer()) });

  /* ---------- d'où part un mail ---------- */
  const deQuelle = (b, m) => { const L = adressesDe(b), vers = LE.gens([m.a, m.cc, m.de].join(",")).map(p => p.email); return (L.find(x => vers.includes(x.email)) || L.find(x => x.defaut) || L[0]).email; };      // on répond depuis l'adresse à laquelle on a écrit
  const versGens = t => LE.gens(t).map(p => Object.assign({ email: p.email }, MX.coupeNom(p.nom))), corpsDe = m => LE.propre(m.html || LE.deTexte(m.texte));
  const sansGros = html => { let n = 0; return html.replace(/<img\b[^>]*\bsrc="data:[^"]*"[^>]*>/gi, x => (n += x.length) > 4e6 ? "" : x); };      // les grosses images d'un vieux mail ne repartent pas à chaque réponse
  const citation = (tete, corps) => `<div style="color:#555555;font-size:13px">${tete}</div><blockquote style="margin:6px 0 0 0;padding-left:12px;border-left:2px solid #cccccc">${corps}</blockquote>`;
  function reponse(b, t, m, tous) {
    const L = adressesDe(b).map(x => x.email).concat((P.compte(b) || {}).email), vers = m.moi ? versGens(m.a) : m.site && !m.repondre ? [] : m.repondre && (m.site || m.repondre !== m.email) ? [Object.assign({ email: m.repondre }, MX.coupeNom(m.nom.replace(/ · .*$/, "")))] : versGens(m.de).map(p => p.nom || p.prenom ? Object.assign(p, MX.coupeNom([p.prenom, p.nom].filter(Boolean).join(" ").replace(/ · .*$/, ""))) : p), deja = new Set(vers.map(p => p.email).concat(L)), cc = tous ? versGens((m.moi ? "" : m.a + ",") + m.cc).filter(p => !deja.has(p.email) && deja.add(p.email)) : [];
    return { b, a: vers, cc, objet: /^\s*(re|aw|rép|sv)\s*:/i.test(t.objet) ? t.objet : "Re: " + t.objet, fil: t.id, de: deQuelle(b, m), tetes: { "In-Reply-To": m.mid, References: m.refs }, cite: citation(`Le ${esc(LE.longueFixe(m.date))}, ${esc(m.nom)} &lt;${esc(m.email)}&gt; a écrit :`, sansGros(corpsDe(m))), titre: tous && cc.length ? "Répondre à tous" : vers[0] ? `Répondre à ${nomDe(vers[0])}` : "Répondre" };
  }
  function transfert(b, t, m) {
    const l = (n, v) => v ? `<b>${n} :</b> ${esc(v)}<br>` : "";
    return { b, a: [], objet: /^\s*(fwd?|tr)\s*:/i.test(t.objet) ? t.objet : "Tr: " + t.objet, de: deQuelle(b, m), tetes: { References: m.refs }, cite: `<div style="color:#555555;font-size:13px">---------- Mail transféré ----------<br>${l("De", m.de)}${l("Date", LE.longueFixe(m.date))}${l("Objet", m.objet)}${l("À", m.a)}${l("Copie", m.cc)}</div><br>${corpsDe(m)}`, citeVue: 1, titre: "Transférer" };
  }
  function depuis(b, t, m, pieces) {  // un brouillon commencé ailleurs
    const range = /<table\b/i.test(m.html) && !/gmail_(signature|quote)/.test(m.html), rep = t.mails.find(x => x !== m && !x.brouillon); return { b, de: m.email, a: versGens(m.a), cc: versGens(m.cc), cci: versGens(m.cci), objet: m.objet, corps: range ? "brut" : "riche", brut: range ? m.html : "", html: range ? "" : corpsDe(m), signe: 1, pieces, fil: rep ? t.id : "", tetes: rep ? { "In-Reply-To": rep.mid, References: rep.refs } : {}, brouillon: m.bid, mail: m.id, la_: t.id };
  }

  /* ---------- le mail qui part ---------- */
  async function compose(E) {         // rend { html, texte, images }
    const images = [], deja = new Map(), dedans = h => h.replace(/src="(data:(image\/[\w+.-]+);base64,([^"]+))"/gi, (x, u, type, d) => { if (!deja.has(d)) { const cid = `im${deja.size + 1}.${E.id}@atelier`; deja.set(d, cid); images.push({ cid, nom: `image-${deja.size}.${type.split("/")[1].replace("jpeg", "jpg").replace(/\+.*/, "")}`, type, base64: d.replace(/\s+/g, "") }); } return `src="cid:${deja.get(d)}"`; });
    const cite = E.cite && !E.sansCite ? LE.propre(E.cite) : "", fin = cite ? `<br><div class="gmail_quote" style="${LETTRE}">${cite}</div>` : "";
    if (E.corps === "modele") { const c = await MM.compileJoint(E.modele), x = MM.remplit(c, valeursDe(E)); for (const i of c.images) images.push({ cid: i.n, nom: i.n, type: i.b.type, octets: new Uint8Array(await i.b.arrayBuffer()) }); return { html: fin ? x.html.replace(/<\/body>/i, dedans(fin) + "</body>") : x.html, texte: x.texte + (cite ? "\n\n" + LE.enClair(cite) : ""), images }; }
    if (E.corps === "brut") return { html: dedans(E.brut), texte: LE.enClair(E.brut), images }; const h = LE.propre(E.html);
    return { html: `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><div style="${LETTRE}">${dedans(h)}</div>${dedans(fin)}</body></html>`, texte: LE.enClair(h) + (cite ? "\n\n" + LE.enClair(cite) : ""), images };
  }
  const voir = async E => { const c = await compose(E); return c.html.replace(/cid:([^"')\s]+)/g, (x, n) => { const i = c.images.find(y => y.cid === n); return i ? `data:${i.type};base64,${i.base64 || MX.base64(i.octets)}` : x; }); };      // le mail tel qu'il part, pour le montrer ici
  const valeursDe = E => { const p = E.a[0] || {}, I = MM.identite(), r = {}, met = o => Object.entries(o).forEach(([k, v]) => { if (v != null && String(v).trim() !== "") r[MX.cle(k)] = v; }); met({ site: I.nom, lien_site: I.adresse, prenom: p.prenom, nom: p.nom, email: p.email }); met(E.valeurs || {}); met({ prenom: p.prenom, nom: p.nom }); return r; };
  async function raw(E) { const c = await compose(E), d = adressesDe(E.b).find(x => x.email === E.de) || {}, compte = P.compte(E.b) || {}; return MX.base64url(MX.ecrit({ de: { email: E.de || compte.email, nom_entier: compte.nom || d.nom || "" }, a: E.a, cc: E.cc, cci: E.cci, repondre: d.repondre || "", objet: E.objet, html: c.html, texte: c.texte, images: c.images, pieces: E.pieces.map(p => ({ nom: p.nom, type: p.type, octets: p.u8 })), tetes: E.tetes })); }

  const fichierDuSite = (ok, non) => choisirFichier(async src => { try { const r = await fetch(MailsImages.ici(src)); if (!r.ok) throw 0; const b = await r.blob(); ok(new File([b], decodeURIComponent(src.split("/").pop().split("?")[0]), { type: b.type })); } catch (x) { non(); } });

  /* ---------- l'heure d'un envoi ---------- */
  const DEUX = n => String(n).padStart(2, "0"), isoJour = d => `${d.getFullYear()}-${DEUX(d.getMonth() + 1)}-${DEUX(d.getDate())}`;
  async function choisitHeure(W, t) {
    const d = new Date(t || Date.now() + 36e5); if (!t) d.setMinutes(Math.ceil(d.getMinutes() / 15) * 15, 0, 0);
    const v = await EC.question(W, { titre: "Quand l'envoyer ?", ok: "Programmer", html: `<div class="ml-quand"><input type="date" value="${isoJour(d)}" min="${isoJour(new Date())}"><span>à</span><input type="time" value="${DEUX(d.getHours())}:${DEUX(d.getMinutes())}" step="300"></div><p class="petit">À l'heure de cet ordinateur. Il part tout seul, même ordinateur éteint.</p>`, lis: F => { const [j, h] = [...F.querySelectorAll("input")].map(i => i.value); return j && h ? new Date(`${j}T${h}`).getTime() : NaN; } });
    if (v == null) return null; if (!(v > Date.now() + 60000)) { EC.mot(W, "Cette heure est déjà passée."); return null; } return v;
  }
  function propositions() {
    const n = new Date(), a = (jours, h) => { const d = new Date(n); d.setDate(d.getDate() + jours); d.setHours(h, 0, 0, 0); return d.getTime(); }, lundi = (8 - n.getDay()) % 7 || 7;
    return [n.getHours() < 17 && ["Ce soir", a(0, 18)], n.getHours() < 5 && ["Ce matin", a(0, 8)], ["Demain matin", a(1, 8)], ["Demain après-midi", a(1, 14)], lundi > 1 && ["Lundi matin", a(lundi, 8)]].filter(Boolean);
  }

  /* ---------- une image posée dans le texte : pas plus grande qu'il ne faut ---------- */
  async function enImage(f) {
    const u = URL.createObjectURL(f); try { const i = new Image(); await new Promise((ok, non) => { i.onload = ok; i.onerror = () => non(new Error("Cette image ne se lit pas.")); i.src = u; }); const w = i.naturalWidth || 800, h = i.naturalHeight || 600, k = Math.min(1, 1200 / w), gif = /gif/i.test(f.type); let src;
      if (gif || (k === 1 && f.size < 400e3 && /png|jpe?g/i.test(f.type))) src = "data:" + f.type + ";base64," + MX.base64(new Uint8Array(await f.arrayBuffer())); else { const c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext("2d"), png = /png|webp|svg|avif/i.test(f.type); x.drawImage(i, 0, 0, c.width, c.height); let trous = false; if (png) { const d = x.getImageData(0, 0, c.width, c.height).data; for (let n = 3; n < d.length && !trous; n += 404) trous = d[n] < 250; } src = trous ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.86); } return { src, w: Math.round(w * k) };
    } finally { URL.revokeObjectURL(u); }
  }

  const ouverts = new Set();          // ceux qu'on est en train d'écrire (un dans la boîte, d'autres dans leur fenêtre)
  function ouvre(Z, o) {
    const W = o.W, Dd = Z.ownerDocument, E = Object.assign({ id: nouvelId(), cle: neuve(), objet: "", corps: "riche", html: "", valeurs: {}, tetes: {}, cite: "", fil: "", brouillon: "", mail: "" }, o.etat); ["a", "cc", "cci"].forEach(k => { E[k] = personnes(E[k]); }); E.pieces = E.pieces || [];
    if (!E.de || !adressesDe(E.b).some(x => x.email === E.de)) E.de = (adressesDe(E.b).find(x => x.defaut) || adressesDe(E.b)[0]).email; const dit = (t, x) => EC.mot(W, t, x); let fini = false, change = false, occupe = false, gens = null, enVol = null, vueM = null;
    const DE = (E.fil ? [P.compte(E.b)] : P.comptes()).filter(Boolean).flatMap(c => adressesDe(c.id).map(x => [c.id + "|" + x.email, x.nom && !c.nom ? `${x.nom} <${x.email}>` : x.email]));
    Z.innerHTML = `<div class="ml-ec${o.plein ? " plein" : ""}"><header><b>${esc(E.titre || (E.brouillon ? "Brouillon" : "Nouveau mail"))}</b><span class="ml-sv" role="status"></span>${o.detache ? `<button type="button" data-e="detache" title="Écrire dans une fenêtre à part">${T("detache")}</button>` : ""}<button type="button" data-e="ferme" title="Fermer ; le mail reste dans les brouillons">✕</button></header>
      ${DE.length > 1 ? `<div class="ml-ecl"><label>De</label><select data-de>${DE.map(([v, t]) => `<option value="${esc(v)}"${v === E.b + "|" + E.de ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></div>` : ""}
      ${[["a", "À"], ["cc", "Copie"], ["cci", "Cachée"]].map(([k, n]) => `<div class="ml-ecl" data-gens="${k}"${k === "a" || E[k].length ? "" : " hidden"}><label>${n}</label><div class="ml-chips"><input type="text" autocomplete="off" spellcheck="false" aria-label="${n}"></div>${k === "a" ? `<button type="button" data-e="copies" title="Mettre quelqu'un en copie, ou en copie cachée"${E.cc.length && E.cci.length ? " hidden" : ""}>Copie…</button>${o.chacun ? `<button type="button" data-e="chacun" title="Chacun reçoit le sien, à son nom, sans voir les adresses des autres" hidden>Un mail chacun…</button>` : ""}` : ""}</div>`).join("")}
      <div class="ml-ecl"><label>Objet</label><input type="text" data-objet value="${esc(E.objet)}" spellcheck="true"></div>
      <div class="ml-ecb" role="toolbar"><button type="button" data-c="bold" title="Gras (${CMD}B)"><b>G</b></button><button type="button" data-c="italic" title="Italique (${CMD}I)"><i>I</i></button><button type="button" data-c="underline" title="Souligné (${CMD}U)"><u>S</u></button><button type="button" data-e="taille" title="Taille">A<small>A</small></button><button type="button" data-e="couleur" title="Couleur"><b class="ml-a">A</b></button><i></i><button type="button" data-c="insertUnorderedList" title="Liste à puces">${T("puces")}</button><button type="button" data-c="insertOrderedList" title="Liste numérotée">${T("nombres")}</button><button type="button" data-e="lien" title="Lien (${CMD}K)">${T("lien")}</button><button type="button" data-e="image" title="Une image dans le texte">${T("image")}</button><button type="button" data-c="removeFormat" title="Enlever la mise en forme">${T("net")}</button></div>
      <div class="ml-ecc"></div><div class="ml-pjs"></div>
      <footer><span class="ml-lot"><button type="button" class="fort" data-e="envoie" title="Envoyer (${CMD}↵)">${T("envoi")} Envoyer</button><button type="button" class="fort" data-e="heures" title="L'envoyer plus tard">${T("bas")}</button></span><button type="button" data-e="joint" title="Joindre un fichier">${T("trombone")} <span>Joindre</span></button><button type="button" data-e="modele" title="Écrire avec un de tes modèles">${T("fichier")} <span>Modèle…</span></button><button type="button" data-e="phrases" title="Une phrase toute faite ; ou taper « ; » et les premières lettres de son raccourci">${T("phrase")} <span>Phrases</span></button><span class="ml-vides"></span><button type="button" class="danger" data-e="jette" title="Jeter ce mail">${T("corbeille")}</button></footer><input type="file" multiple hidden></div>`;
    const e_ = Z.firstElementChild, q = s => e_.querySelector(s), C = q(".ml-ecc"), etat = t => { q(".ml-sv").textContent = t; }; try { Dd.execCommand("defaultParagraphSeparator", false, "div"); Dd.execCommand("styleWithCSS", false, false); } catch (x) {}

    /* ---------- les gens ---------- */
    const champDe = k => q(`[data-gens="${k}"]`);
    function peintGens(k) { const z = champDe(k).querySelector(".ml-chips"), i = z.querySelector("input"); z.querySelectorAll(".ml-chip").forEach(x => x.remove()); E[k].forEach((p, n) => { const s = Dd.createElement("span"); s.className = "ml-chip" + (MX.valide(p.email) ? "" : " mal"); s.dataset.n = n; s.title = MX.valide(p.email) ? p.email : "Cette adresse ne convient pas"; s.innerHTML = `<span>${esc(nomDe(p))}</span><button type="button" tabindex="-1" aria-label="Enlever">✕</button>`; z.insertBefore(s, i); }); i.placeholder = k === "a" && !E[k].length ? "Un nom ou une adresse" : ""; if (k === "a" && E.corps === "modele") peintModele(); const c = q('[data-e="chacun"]'); if (c) c.hidden = E.a.length < 2 || !!E.fil || !!E.cc.length || !!E.cci.length || E.corps === "brut"; }
    function prends(k, brut) {        // ce qui est tapé devient une ou des personnes
      const i = champDe(k).querySelector("input"), t = brut != null ? brut : i.value, l = MX.gens(t); if (!t.trim()) return true; const neufs = l.length ? l : [{ email: t.trim().replace(/[,;]+$/, ""), prenom: "", nom: "" }]; if (!l.length && !/[@.]/.test(t) && brut == null) return false; const deja = new Set(E[k].map(p => p.email.toLowerCase())); neufs.forEach(p => { if (!deja.has(p.email.toLowerCase())) E[k].push({ email: p.email, prenom: p.prenom, nom: p.nom }); }); i.value = ""; peintGens(k); touche(); return true;
    }
    async function connus() { if (!gens) { gens = await P.adresses(); if (typeof Resa !== "undefined") { const la = new Set(gens.map(g => g[0])); try { Resa.toutes().forEach(r => { const m = String(r.m || "").toLowerCase(); if (m && !la.has(m) && MX.valide(m)) { la.add(m); gens.push([m, [r.p, r.n].filter(Boolean).join(" "), 0]); } }); } catch (x) {} } } return gens; }
    const nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); let propose = null, choixP = 0;
    async function suggere(k) {
      const i = champDe(k).querySelector("input"), t = nu(i.value.trim()); if (t.length < 1) { if (propose) propose.ferme(); return; } const pris = new Set([...E.a, ...E.cc, ...E.cci].map(p => p.email.toLowerCase())), M_ = t.split(/\s+/);
      const L = (await connus()).filter(g => !pris.has(g[0]) && M_.every(m => g[0].startsWith(m) || nu(g[1]).split(/[\s'-]+/).some(x => x.startsWith(m)) || g[0].split(/[@.]/).some(x => x.startsWith(m)))).slice(0, 7); if (fini || nu(i.value.trim()) !== t) return; if (!L.length) { if (propose) propose.ferme(); return; }
      if (!propose) { propose = EC.bulle(W, i, { cls: "ml-sugg", ferme: () => { propose = null; } }); propose.e.addEventListener("pointerdown", ev => { const b = ev.target.closest("[data-m]"); if (!b) return; ev.preventDefault(); prendSuggere(k, +b.dataset.m); }); } propose.L = L; choixP = 0; propose.k = k; peintSugg();
    }
    const peintSugg = () => { propose.e.innerHTML = propose.L.map((g, i) => `<button type="button" data-m="${i}" tabindex="-1" class="${i === choixP ? "on" : ""}"><b>${esc(g[1] || g[0])}</b>${g[1] ? `<small>${esc(g[0])}</small>` : ""}</button>`).join(""); propose.situe(); };
    function prendSuggere(k, n) { const g = propose.L[n]; propose.ferme(); E[k].push(Object.assign({ email: g[0] }, MX.coupeNom(g[1]))); const i = champDe(k).querySelector("input"); i.value = ""; peintGens(k); i.focus(); touche(); }
    e_.querySelectorAll("[data-gens]").forEach(z => {
      const k = z.dataset.gens, i = z.querySelector("input"); z.addEventListener("pointerdown", ev => { if (ev.target === z || ev.target.matches("label,.ml-chips")) { ev.preventDefault(); i.focus(); } });
      z.addEventListener("click", ev => { const c = ev.target.closest(".ml-chip"); if (!c) return; if (ev.target.closest("button")) { E[k].splice(+c.dataset.n, 1); peintGens(k); touche(); i.focus(); } }); z.addEventListener("dblclick", ev => { const c = ev.target.closest(".ml-chip"); if (!c) return; const p = E[k].splice(+c.dataset.n, 1)[0]; prends(k); i.value = nomDe(p) === p.email ? p.email : `${nomDe(p)} <${p.email}>`; peintGens(k); i.focus(); });      // un double-clic corrige une adresse
      i.addEventListener("input", () => { if (/[,;]\s*$/.test(i.value) && MX.gens(i.value).length) { if (propose) propose.ferme(); prends(k); } else suggere(k); }); i.addEventListener("paste", ev => { const t = ev.clipboardData.getData("text/plain"); if (MX.gens(t).length) { ev.preventDefault(); prends(k, i.value + t); } }); i.addEventListener("blur", () => { setTimeout(() => { if (!fini && Dd.activeElement !== i) { if (propose) propose.ferme(); prends(k); } }, 120); });
      i.addEventListener("keydown", ev => { if (propose && /^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); choixP = (choixP + (ev.key === "ArrowDown" ? 1 : propose.L.length - 1)) % propose.L.length; peintSugg(); } else if (/^(Enter|Tab)$/.test(ev.key) && !ev.metaKey && !ev.ctrlKey) { if (propose && i.value.trim() && !MX.valide(i.value.trim())) { ev.preventDefault(); prendSuggere(k, choixP); } else if (i.value.trim()) { ev.preventDefault(); if (propose) propose.ferme(); prends(k); } else if (ev.key === "Enter") ev.preventDefault(); } else if (ev.key === "Escape" && propose) { ev.preventDefault(); ev.stopPropagation(); propose.ferme(); } else if (ev.key === "Backspace" && !i.value && E[k].length) { ev.preventDefault(); E[k].pop(); peintGens(k); touche(); } });
      peintGens(k);
    });
    function copies() { champDe("cc").hidden = champDe("cci").hidden = false; q('[data-e="copies"]').hidden = true; champDe("cc").querySelector("input").focus(); }

    /* ---------- le texte ---------- */
    const feuille = () => C.querySelector(".ml-feuille:not(.ancien)");
    function peintCorps() {
      vueM = null; e_.classList.toggle("modele", E.corps !== "riche"); q('[data-e="modele"]').hidden = q('[data-e="phrases"]').hidden = E.corps !== "riche"; if (E.corps === "modele") return peintModele(1);
      if (E.corps === "brut") { C.innerHTML = `<p class="ml-dit2">Ce brouillon est mis en page : il part tel quel. <button type="button" data-e="simple">Le reprendre en texte simple</button></p><div class="ml-cz"></div>`; LE.montre(C.querySelector(".ml-cz"), { html: E.brut }, {}); return; }
      const s = E.signe ? "" : signatureDe(E.b, E.de); if (!E.signe) { E.html = (E.html || "<div><br></div>") + (s ? `<div data-signe="1"><div>${LE.propre(s)}</div></div>` : ""); E.signe = 1; if (s) E.html = E.html.replace('<div data-signe="1">', '<div><br></div><div data-signe="1">'); }
      C.innerHTML = `<div class="ml-feuille" contenteditable="true" spellcheck="true" role="textbox" aria-multiline="true" aria-label="Le mail">${E.html}</div>${E.cite ? `<button type="button" class="ml-cite${E.citeVue ? " on" : ""}" data-e="cite" title="Le mail auquel tu réponds, repris dessous"><i>•••</i></button><div class="ml-feuille ancien" contenteditable="true" spellcheck="false"${E.citeVue ? "" : " hidden"}>${LE.propre(E.cite)}</div>` : ""}`;
    }
    const lisCorps = () => { if (E.corps !== "riche") return; const f = feuille(), c = C.querySelector(".ancien"); if (f) E.html = f.innerHTML; if (c && !c.hidden) E.cite = c.innerHTML; };
    const serre = t => t.replace(/[\s\u00a0]+/g, ""), touchee = x => { const n = Dd.createElement("div"); n.innerHTML = LE.propre(signatureDe(E.b, E.de)); return serre(x.textContent) !== serre(n.textContent); };      // on a écrit dans la signature : c'est du mail, à ne pas perdre
    const nuTexte = () => { const f = feuille(); if (!f) return ""; const c = f.cloneNode(true); c.querySelectorAll("[data-signe]").forEach(x => { if (!touchee(x)) x.remove(); }); return c.textContent.replace(/[\s\u00a0]+/g, " ").trim(); };
    const aQuelque = () => E.corps !== "riche" || !!nuTexte() || !!E.pieces.length || (!E.fil && (!!E.a.length || !!E.objet.trim())) || !!(feuille() && feuille().querySelector("img:not([data-signe] img)"));
    const commande = (c, v) => { const f = feuille(); if (!f) return; if (!C.contains(Dd.activeElement)) f.focus(); Dd.execCommand(c, false, v); touche(); };
    const garde = () => { const s = Dd.getSelection(), r = s && s.rangeCount && C.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null; return () => { const f = feuille(); if (!f) return; f.focus(); if (r) { s.removeAllRanges(); s.addRange(r); } }; };      // une bulle prend le foyer : la sélection revient avant d'agir
    function lien(ancre) {
      const s = Dd.getSelection(), a = s && s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement).closest("a"), remet = garde(), b = EC.bulle(W, ancre, { cls: "ml-lien", html: `<form><input type="text" placeholder="https://… ou une adresse mail" value="${a ? esc(a.getAttribute("href").replace(/^mailto:/, "")) : ""}" spellcheck="false"><button type="submit" class="fort">Mettre</button></form>${a ? `<footer><button type="button" data-non>Enlever le lien</button></footer>` : ""}` }), i = b.e.querySelector("input");
      b.e.querySelector("form").addEventListener("submit", ev => { ev.preventDefault(); let u = i.value.trim(); b.ferme(); if (!u) return; u = MX.valide(u) ? "mailto:" + u : /^(https?:|mailto:|tel:)/i.test(u) ? u : "https://" + u.replace(/^\/+/, ""); remet(); if (a) { a.setAttribute("href", u); touche(); } else if (String(Dd.getSelection())) commande("createLink", u); else commande("insertHTML", `<a href="${esc(u)}">${esc(u.replace(/^(https?:\/\/|mailto:)/, ""))}</a>&nbsp;`); }); const n = b.e.querySelector("[data-non]"); if (n) n.onclick = () => { b.ferme(); a.replaceWith(...a.childNodes); touche(); }; i.focus(); i.select();
    }
    async function pose(fs) { const remet = garde(); for (const f of fs) { try { const x = await enImage(f); remet(); commande("insertHTML", `<img src="${x.src}" width="${Math.min(x.w, 560)}" alt="">`); } catch (x) { dit(x.message); } } }
    C.addEventListener("input", () => { touche(); proposePhrase(); });

    /* ---------- les phrases toutes faites ---------- */
    let phr = null, phN = 0; const PH = MailsPhrases;
    function tapee() {                // « ;doss » juste avant le curseur
      const s = Dd.getSelection(), n = s && s.isCollapsed && s.anchorNode, f = feuille(); if (!n || n.nodeType !== 3 || !f || !f.contains(n)) return null; const x = /(?:^|[\s\u00a0(])(;([\p{L}\d][\p{L}\d-]{0,20}))$/u.exec(n.data.slice(0, s.anchorOffset)); return x ? { n, de: s.anchorOffset - x[1].length, a: s.anchorOffset, t: x[2] } : null;
    }
    function proposePhrase() {
      const x = tapee(), L = x ? PH.trouve(x.t).slice(0, 6) : []; if (!L.length) { if (phr) phr.ferme(); return; }
      if (!phr) { const r = Dd.createRange(); r.setStart(x.n, x.de); r.setEnd(x.n, x.a); const z = r.getBoundingClientRect(), b = EC.bulle(W, { getBoundingClientRect: () => z }, { cls: "ml-sugg ml-phs", ferme: () => { phr = null; } }); phr = b; b.e.addEventListener("pointerdown", ev => { const e = ev.target.closest("[data-m]"); if (e) { ev.preventDefault(); prendPhrase(phr.L[+e.dataset.m]); } }); }
      phr.L = L; phr.t = x.t; phN = 0; peintPhrases();
    }
    const peintPhrases = () => { phr.e.innerHTML = phr.L.map((p, i) => `<button type="button" data-m="${i}" tabindex="-1" class="${i === phN ? "on" : ""}"><b>${esc(p.nom)} <small>;${esc(p.rac)}</small></b><small>${esc(PH.clair(p).slice(0, 90))}</small></button>`).join(""); phr.situe(); };
    function prendPhrase(p) { const x = tapee(); if (phr) phr.ferme(); if (x) { const r = Dd.createRange(), s = Dd.getSelection(); r.setStart(x.n, x.de); r.setEnd(x.n, x.a); s.removeAllRanges(); s.addRange(r); } metsPhrase(p); }
    function metsPhrase(p) { const v = valeursDe(E); if (E.a.length > 1) ["prenom", "nom", "email"].forEach(k => delete v[k]); const r = PH.pose(p, v);      // à plusieurs, le prénom du premier ne vaut pas pour les autres
      E.cases = [...new Set((E.cases || []).concat(r.cases))]; commande("insertHTML", r.html); if (r.cases.length) vaCase(r.cases[0], true); }
    function vaCase(mot, arriere) {   // choisit la prochaine case à remplir ; taper la remplace
      const f = feuille(), s = Dd.getSelection(), C_ = mot ? [mot] : E.cases || []; if (!f || !C_.length) return false; const w = Dd.createTreeWalker(f, 4), L = []; while (w.nextNode()) C_.forEach(c => { for (let i = w.currentNode.data.indexOf(c); i >= 0; i = w.currentNode.data.indexOf(c, i + 1)) L.push([w.currentNode, i, c.length]); }); if (!L.length) return false;
      const ici = s.rangeCount ? s.getRangeAt(0) : null, apres = L.filter(([n, i]) => ici && ici.comparePoint(n, i) > 0), avant = L.filter(x => !apres.includes(x)), c = arriere ? avant[avant.length - 1] || L[0] : apres[0] || L[0], r = Dd.createRange(); r.setStart(c[0], c[1]); r.setEnd(c[0], c[1] + c[2]); s.removeAllRanges(); s.addRange(r); return true;
    }
    C.addEventListener("keydown", ev => {
      if (phr) {
        if (/^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); phN = (phN + (ev.key === "ArrowDown" ? 1 : phr.L.length - 1)) % phr.L.length; return peintPhrases(); }
        if (/^(Enter|Tab)$/.test(ev.key) && !ev.metaKey && !ev.ctrlKey || ev.key === " " && phr.L[0].rac === phr.t.toLowerCase()) { ev.preventDefault(); ev.stopPropagation(); return prendPhrase(phr.L[ev.key === " " ? 0 : phN]); }
        if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); return phr.ferme(); }
      } else if (ev.key === "Tab" && !ev.shiftKey && ev.target.closest(".ml-feuille:not(.ancien)") && vaCase()) ev.preventDefault();
    });
    C.addEventListener("focusout", () => setTimeout(() => { if (phr && !C.contains(Dd.activeElement)) phr.ferme(); }, 120));
    const choisiHtml = () => { const s = Dd.getSelection(), f = feuille(); if (!s || !s.rangeCount || s.isCollapsed || !f || !f.contains(s.anchorNode) || !f.contains(s.focusNode)) return ""; const d = Dd.createElement("div"); d.appendChild(s.getRangeAt(0).cloneContents()); return d.innerHTML; };
    C.addEventListener("paste", ev => {
      const d = ev.clipboardData, F = [...d.files].filter(f => /^image\//.test(f.type)), h = d.getData("text/html"); if (!ev.target.closest(".ml-feuille")) return; if (F.length && !(h && /<(p|table|div|span)\b/i.test(h))) { ev.preventDefault(); return void pose(F); }
      if (h) { ev.preventDefault(); const soi = /data-signe|ml-feuille/.test(h); Dd.execCommand("insertHTML", false, LE.propre(h.replace(/<!--(Start|End)Fragment-->/g, ""), { nu: !soi })); touche(); return; } const t = d.getData("text/plain"); if (/^https?:\/\/\S+$/.test(t.trim())) { ev.preventDefault(); const u = t.trim(), s = String(Dd.getSelection()); if (s) commande("createLink", u); else commande("insertHTML", `<a href="${esc(u)}">${esc(u)}</a>&nbsp;`); }
    });
    C.addEventListener("click", ev => { const a = ev.target.closest(".ml-feuille a[href]"); if (a) { ev.preventDefault(); if (ev.metaKey || ev.ctrlKey) { const x = Dd.createElement("a"); x.href = a.href; x.target = "_blank"; x.rel = "noopener"; W.appendChild(x); x.click(); x.remove(); } else lien(a); } });

    /* ---------- avec un modèle ---------- */
    function champs() { const p = E.a[0] || {}, S = M.trousDe(E.modele), V = M.variablesDe(E.modele).map(v => ({ k: MX.cle(v), nom: MailsCreateur.nomVar("{{" + v + "}}", E.modele.pour) })); return V.filter((x, i, l) => !/^(champ|valeur|reponses|site|lien_site|email|genre)$/.test(x.k) && (!/^(prenom|nom)$/.test(x.k) || (S.has(x.k) && !p[x.k])) && l.findIndex(y => y.k === x.k) === i); }
    function peintChamps() { const z = C.querySelector(".ml-ecv"), V = champs(), cle = V.map(x => x.k).join(); if (!z || z.__cle === cle) return; z.__cle = cle; z.hidden = !V.length; z.innerHTML = `${V.map(x => `<div class="rang${/^(mot|message|infos|texte|note|options)$/.test(x.k) ? " haut" : ""}"><label>${esc(x.nom)}</label>${/^(mot|message|infos|texte|note|options)$/.test(x.k) ? `<textarea rows="3" data-v="${esc(x.k)}">${esc(E.valeurs[x.k] || "")}</textarea>` : `<input type="text" data-v="${esc(x.k)}" value="${esc(E.valeurs[x.k] || "")}">`}</div>`).join("")}`; }
    async function peintModele(neuf) {
      if (neuf || !vueM) {
        C.innerHTML = `<p class="ml-dit2">Modèle « ${esc(E.modele.nom || "sans nom")} » ${o.retouche ? `<button type="button" data-e="retouche">Retoucher pour ce mail…</button>` : ""}<button type="button" data-e="simple">Revenir au texte simple</button></p><div class="ml-ecv" hidden></div><div class="ml-ecp"></div>`;
        const z = C.querySelector(".ml-ecp"), c = EC.cadre(Dd, "ml-f"), moi = vueM = { c, D: null }; z.appendChild(c.f); peintChamps(); c.pret.then(D => { if (fini || vueM !== moi || !D) return; moi.D = D; const s = D.createElement("style"); s.textContent = "html{overflow:hidden}a{cursor:default}"; D.head.appendChild(s); D.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest("a")) ev.preventDefault(); }, true); moi.mesure = () => { const w = Math.max((+MM.entier(E.modele).a.larg || 600) + 40, z.clientWidth), k = Math.min(1, z.clientWidth / w), h = EC.hauteurDe(D); c.f.style.cssText = `width:${w}px;height:${h}px;transform:${k < 1 ? `scale(${k})` : "none"}`; z.style.height = Math.ceil(h * k) + "px"; }; EC.surTaille(D.defaultView, moi.mesure).observe(D.body); EC.surTaille(Dd.defaultView, moi.mesure).observe(z); dessine(); });
      } else dessine();
    }
    const trous = () => { const v = valeursDe(E), S = M.trousDe(E.modele); return [...S].filter(k => !/^(champ|valeur|reponses)$/.test(k) && v[k] == null).map(k => ({ k, nom: (C.querySelector(`.ml-ecv [data-v="${k}"]`) ? C.querySelector(`.ml-ecv [data-v="${k}"]`).parentNode.querySelector("label").textContent : { prenom: "Prénom", nom: "Nom" }[k] || k) })); };
    const dessine = () => {           // ce qui manque se voit dans l'aperçu, à sa place ; dans le mail, il n'y aurait rien
      if (!vueM || !vueM.D) return; peintChamps(); const c = MM.compile(E.modele, { but: "voir" }), v = valeursDe(E), T_ = trous(), vu = MM.remplit(c, Object.assign({}, v, Object.fromEntries(T_.map(x => [x.k, `\u27e6${x.nom}\u27e7`])))), D = vueM.D; EC.montre(D, EC.lis(vu.html));
      const w = D.createTreeWalker(D.body, 4), l = []; while (w.nextNode()) if (w.currentNode.data.includes("\u27e6")) l.push(w.currentNode); l.forEach(n => { const f = D.createDocumentFragment(); n.data.split(/\u27e6([^\u27e7]*)\u27e7/).forEach((t, i) => { if (!(i % 2)) return f.append(t); const e = D.createElement("span"); e.textContent = t; e.style.cssText = "background:#ffe9a8;color:#5b4300;border-radius:4px;padding:0 5px"; f.append(e); }); n.replaceWith(f); }); vueM.mesure();
      if (E.objetMien || E.fil) return; const s = M.entites(vu.objet || ""), creux = s.includes("\u27e6"); E.objet = creux ? "" : s; q("[data-objet]").value = E.objet; q("[data-objet]").placeholder = creux ? s.replace(/[\u27e6\u27e7]/g, "") : "";
    };
    const sansIm = MailsImages.ecoute(() => { if (!fini && vueM) dessine(); });
    function choisitModele(ancre) {
      const L = [["Mes modèles", MM.miens()], ...MM.FAMILLES.slice().reverse().map(f => [f.nom, MM.DEPARTS.filter(d => d.id !== "vide" && f.a(d)).map(d => MM.duSite()[d.id] || d)])], b = EC.bulle(W, ancre, { cls: "ml-mods", html: `<input type="search" placeholder="Chercher un modèle" spellcheck="false"><div></div>`, ferme: EC.apercuFin }), z = b.e.querySelector("div"), i = b.e.querySelector("input"), de = id => { const m = MM.lit(id) || MM.neuf(id, { photos: 1 }); return m; };
      const peint = () => { const t = nu(i.value.trim()); z.innerHTML = L.map(([n, l]) => { l = l.filter(x => !t || nu(x.nom).includes(t)); return l.length ? `<h6>${n}</h6>` + l.map(x => `<button type="button" data-m="${esc(x.id)}"><span>${esc(x.nom)}</span></button>`).join("") : ""; }).join("") || `<p class="petit">Aucun modèle de ce nom.</p>`; b.situe(); }; peint(); i.addEventListener("input", peint);
      z.addEventListener("mouseover", ev => { const x = ev.target.closest("[data-m]"); if (x && z.__la !== x) { z.__la = x; EC.apercu(W, x, de(x.dataset.m), { larg: 640 }); } }); z.addEventListener("click", async ev => { const x = ev.target.closest("[data-m]"); if (!x) return; b.ferme(); if (nuTexte() && !await EC.question(W, { titre: "Remplacer ce qui est écrit ?", texte: "Le modèle prend la place du texte. « Revenir au texte simple » le ramène.", ok: "Mettre le modèle" })) return; lisCorps(); E.avant = { html: E.html }; E.modele = M.copieDe(de(x.dataset.m)); E.corps = "modele"; peintCorps(); touche(); }); i.focus();
    }

    /* ---------- les pièces jointes ---------- */
    const poids = () => E.pieces.reduce((n, p) => n + p.taille, 0);
    function peintPieces() { q(".ml-pjs").innerHTML = E.pieces.map(p => `<span class="ml-pj">${/^image\//.test(p.type) ? T("image") : T("fichier")}<span>${esc(p.nom)}</span><small>${LE.poids(p.taille)}</small><button type="button" data-ote="${p.id}" aria-label="Enlever">✕</button></span>`).join("") + (poids() > LIMITE ? `<p class="ml-dit2 mal">C'est trop lourd : Gmail refuse un mail de plus de 25 Mo, et un fichier prend plus de place en voyageant. Enlever une pièce, ou la mettre dans les fichiers du site et donner son lien.</p>` : ""); }
    async function joint(fs) { for (const f of fs) { if (f.size > 40e6) { dit(`« ${f.name} » est trop lourd pour un mail.`); continue; } try { E.pieces.push(await pieceDe(f)); } catch (x) { dit(`« ${f.name} » ne se lit pas.`); } } if (!fini) { peintPieces(); touche(); } }
    const duSite = ok => fichierDuSite(ok, () => dit("Ce fichier ne se lit pas."));
    let pourTexte = false; q("input[type=file]").addEventListener("change", ev => { const F = [...ev.target.files]; ev.target.value = ""; if (pourTexte) pose(F.filter(f => /^image\//.test(f.type))); else joint(F); });
    const deFichier = ev => ev.dataTransfer && [...ev.dataTransfer.types].includes("Files"); e_.addEventListener("dragover", ev => { if (deFichier(ev)) { ev.preventDefault(); e_.classList.add("vise"); } }); e_.addEventListener("dragleave", ev => { if (!e_.contains(ev.relatedTarget)) e_.classList.remove("vise"); }); e_.addEventListener("drop", ev => { if (!deFichier(ev)) return; ev.preventDefault(); ev.stopPropagation(); e_.classList.remove("vise"); joint([...ev.dataTransfer.files]); });

    /* ---------- garder ---------- */
    let m1 = 0, m2 = 0; function touche() { if (fini) return; change = true; etat(""); clearTimeout(m1); clearTimeout(m2); m1 = setTimeout(ici, 700); m2 = setTimeout(gmail, 5000); }
    const propre_ = () => { lisCorps(); E.la = Date.now(); return Object.assign({}, E); };
    async function ici() { clearTimeout(m1); if (!aQuelque() && !E.brouillon) return; await P.ecrits.garde(propre_()); if (!fini && change) etat("Gardé sur cet ordinateur"); }
    async function gmail() {
      clearTimeout(m2); if (!change || occupe) return; if (enVol) return enVol.then(gmail); if (!aQuelque() || poids() > LIMITE || navigator.onLine === false) return; change = false; if (!fini) etat("Enregistrement…");
      enVol = (async () => { try { const r = await P.appel(E.b, "brouillon", { raw: await raw(propre_()), fil: E.fil, brouillon: E.brouillon, cle: E.cle }); if (r.brouillon) { if (!E.brouillon) P.sonde(E.b); E.brouillon = r.brouillon; E.mail = r.mail; E.la_ = r.fil; await P.ecrits.garde(Object.assign({}, E)); } if (!fini && !change) etat("Dans les brouillons"); } catch (x) { change = true; if (!fini) etat(/^(hors|muet|lent)$/.test(x.code) ? "Gardé sur cet ordinateur" : "Pas dans Gmail : " + x.message); } })(); await enVol; enVol = null;
    }
    function detruit() { fini = true; ouverts.delete(moi); clearTimeout(m1); clearTimeout(m2); if (propose) propose.ferme(); if (phr) phr.ferme(); if (sansIm) sansIm(); EC.apercuFin(); }
    function range() {                // on passe à autre chose : rien ne se perd
      if (fini) return; ["a", "cc", "cci"].forEach(k => prends(k)); const garde_ = aQuelque(), bouge = change; lisCorps(); detruit(); if (!garde_) { P.ecrits.ote(E.id); if (E.brouillon) P.appel(E.b, "brouillonRetire", E.brouillon).catch(() => {}); return; } if (!bouge && E.brouillon) return; E.la = Date.now();
      (async () => { await P.ecrits.garde(Object.assign({}, E)); if (bouge) { change = true; await gmail(); P.sonde(E.b); } })(); if (bouge) dit("Le mail commencé est dans les brouillons.");
    }

    /* ---------- envoyer ---------- */
    async function envoie(quand) {
      if (occupe || fini) return; for (const k of ["a", "cc", "cci"]) prends(k); lisCorps(); const tous = [...E.a, ...E.cc, ...E.cci], mal = tous.find(p => !MX.valide(p.email)); if (!tous.length) { dit("À qui l'envoyer ?"); return champDe("a").querySelector("input").focus(); } if (mal) return dit(`« ${mal.email} » n'est pas une adresse.`); if (poids() > LIMITE) return dit("Les pièces jointes sont trop lourdes pour un mail.");
      occupe = true; try {
        if (E.corps === "modele") { const V = trous(); if (V.length && !await EC.question(W, { titre: V.length > 1 ? "Il manque des mots" : `Il manque « ${V[0].nom} »`, texte: `${V.length > 1 ? V.map(x => `« ${x.nom} »`).join(", ").replace(/, ([^,]*)$/, " et $1") + " sont vides" : "La case est vide"} : dans le mail, il n'y aurait rien à cette place.`, ok: "Envoyer quand même" })) { const i = C.querySelector(`.ml-ecv [data-v="${V[0].k}"]`); return i && i.focus(); } }
        const t = E.corps === "riche" ? nuTexte() : ""; if (!E.objet.trim() && !await EC.question(W, { titre: "Envoyer sans objet ?", texte: "Un mail sans objet passe plus facilement pour un indésirable.", ok: "Envoyer sans objet" })) return q("[data-objet]").focus();
        if (!E.pieces.length && /(ci-joint|pi[èe]ces? jointe|en pi[èe]ce|en annexe|en attach|je (te|vous) joins)/i.test(t) && !await EC.question(W, { titre: "Et la pièce jointe ?", texte: "Ton mail parle d'un fichier joint, mais il n'y en a pas.", ok: "Envoyer quand même" })) return;
        const case_ = E.corps === "riche" && (E.cases || []).find(c => t.includes(c.replace(/[\s\u00a0]+/g, " "))); if (case_ && !await EC.question(W, { titre: "Il reste une case à remplir", texte: `« ${case_} » est encore dans le mail.`, ok: "Envoyer quand même", non: "La remplir" })) { feuille().focus(); vaCase(case_); return; }
        if (E.corps === "riche" && !t && !E.pieces.length && !feuille().querySelector("img") && !await EC.question(W, { titre: "Ce mail est vide", texte: "Il n'y a encore rien d'écrit.", ok: "Envoyer quand même" })) return; if (E.corps === "modele") { const r = MM.controle(E.modele).find(x => x.reste); if (r && !await EC.question(W, { titre: "Il reste du texte d'exemple", texte: `« ${r.reste} » est encore dans le modèle.`, ok: "Envoyer quand même" })) return; }
        etat(quand ? "Il se programme…" : "Il se prépare…"); clearTimeout(m1); clearTimeout(m2); if (enVol) await enVol; const brut = await raw(E), copie_ = Object.assign({}, E, { cle: neuve(), la: Date.now() });
        const sortie = await P.envoie(E.b, { raw: brut, fil: E.fil, brouillon: E.brouillon, cle: E.cle, quand: quand || 0, a: E.a.concat(E.cc, E.cci).map(nomDe).join(", "), objet: E.objet, ecrit: copie_ }); await P.ecrits.ote(E.id); detruit(); o.fini("envoie", { b: E.b, sortie, quand: quand || 0, objet: E.objet });
      } catch (x) { etat(""); dit("Ce mail n'a pas pu être préparé : " + x.message); console.warn(x); } finally { occupe = false; if (!fini) etat(""); }
    }
    const GESTES = {
      ferme: () => { range(); o.fini("range", E); }, detache: () => { for (const k of ["a", "cc", "cci"]) prends(k); const x = propre_(); P.ecrits.garde(x); detruit(); o.detache(x); }, copies, envoie: () => envoie(), lien: b => lien(b), cite: b => { const c = C.querySelector(".ancien"); c.hidden = !c.hidden; E.citeVue = !c.hidden; b.classList.toggle("on", E.citeVue); },
      heures: b => EC.menu(W, b, propositions().map(([n, t]) => [n, () => envoie(t), { petit: LE.longue(t).replace(/^(demain|aujourd'hui) à /, "") }]).concat(["-", ["Choisir la date et l'heure…", async () => { const t = await choisitHeure(W); if (t) envoie(t); }]])),
      joint: b => EC.menu(W, b, [["Depuis l'ordinateur…", () => { pourTexte = false; q("input[type=file]").accept = ""; q("input[type=file]").click(); }], ["Depuis les fichiers du site…", () => duSite(f => joint([f]))]]), image: b => EC.menu(W, b, [["Depuis l'ordinateur…", () => { pourTexte = true; q("input[type=file]").accept = "image/*"; q("input[type=file]").click(); }], ["Une image du site…", () => choisirPhoto(async src => { try { const r = await fetch(MailsImages.ici(src)), x = await r.blob(); pose([new File([x], "image", { type: x.type })]); } catch (y) { dit("Cette image ne se lit pas."); } })]]),
      taille: b => { const remet = garde(); EC.menu(W, b, [["Petit", 2], ["Normal", 3], ["Grand", 4], ["Très grand", 5]].map(([n, v]) => [n, () => { remet(); commande("fontSize", v); }])); }, couleur: b => { const remet = garde(), x = EC.bulle(W, b, { cls: "ml-pal", html: `<div class="ml-pals">${["#222222", "#6b6b6b", "#c8365a", "#d2691e", "#2f8f4e", "#2f6fd8", "#6b4fe0"].map(c => `<button type="button" data-k="${c}" style="background:${c}"></button>`).join("")}</div>` }); x.e.addEventListener("click", ev => { const c = ev.target.closest("[data-k]"); if (c) { x.ferme(); remet(); commande("foreColor", c.dataset.k); } }); },
      phrases: b => { const remet = garde(), choisi = choisiHtml(); PH.choix(W, b, { choisi, dit, prends: p => { remet(); metsPhrase(p); } }); }, chacun: () => { for (const k of ["a", "cc", "cci"]) prends(k); const x = propre_(); P.ecrits.garde(x); detruit(); o.chacun(x); },
      modele: b => choisitModele(b), retouche: () => { const x = propre_(); P.ecrits.garde(x); detruit(); o.retouche(x.modele, n => Object.assign(x, n ? { modele: n } : {})); }, simple: () => { E.corps = "riche"; if (E.avant) { E.html = E.avant.html; delete E.avant; } else if (E.brut) { E.html = LE.propre(E.brut); E.brut = ""; } E.signe = 1; peintCorps(); touche(); },
      jette: async () => { lisCorps(); const x = Object.assign({}, E, { brouillon: "", mail: "", cle: neuve() }); detruit(); await P.ecrits.ote(E.id); if (enVol) await enVol; if (E.brouillon) P.appel(E.b, "brouillonRetire", E.brouillon).then(() => P.sonde(E.b), () => {}); o.fini("jette", x); },
    };
    e_.addEventListener("click", ev => { const a = ev.target.closest("[data-e]"), c = ev.target.closest("[data-c]"), x = ev.target.closest("[data-ote]"); if (a) return void GESTES[a.dataset.e](a); if (c) commande(c.dataset.c); else if (x) { E.pieces = E.pieces.filter(p => p.id !== x.dataset.ote); peintPieces(); touche(); } });
    q(".ml-ecb").addEventListener("pointerdown", ev => { if (ev.target.closest("button")) ev.preventDefault(); });      // un bouton de la barre ne prend pas la sélection
    C.addEventListener("mousedown", ev => {          // un clic dans le blanc, sous le texte : on écrit au-dessus de la signature, pas dedans
      const f = feuille(), g = f && f.querySelector(":scope>[data-signe]"); if (ev.button || ev.detail > 1 || !g || ev.target !== f && ev.target !== C || ev.clientY < g.getBoundingClientRect().bottom) return; ev.preventDefault();
      let x = [...f.childNodes].slice(0, [...f.childNodes].indexOf(g)).filter(n => n.nodeType === 1 || n.textContent.trim()), n = x.length - 1; while (n > 0 && !x[n].textContent.trim() && !(x[n].querySelector && x[n].querySelector("img"))) n--; x = x[n]; if (!x) { x = Dd.createElement("div"); x.innerHTML = "<br>"; f.insertBefore(x, g); }
      f.focus({ preventScroll: true }); const r = Dd.createRange(); if (x.nodeType === 1 && !x.textContent.trim()) r.setStart(x, 0); else { r.selectNodeContents(x); r.collapse(false); } r.collapse(x.nodeType === 1 && !x.textContent.trim()); const l = Dd.getSelection(); l.removeAllRanges(); l.addRange(r);
    });
    e_.addEventListener("input", ev => { const i = ev.target; if (i.dataset.objet != null) { E.objet = i.value; E.objetMien = 1; touche(); } else if (i.dataset.v) { E.valeurs[i.dataset.v] = i.value; clearTimeout(vueM.t); vueM.t = setTimeout(dessine, 120); touche(); } });
    e_.addEventListener("change", ev => { if (ev.target.dataset.de == null) return; const [b, de] = ev.target.value.split("|"); lisCorps(); const f = feuille(), s = f && f.querySelector("[data-signe]"), sienne = s && !touchee(s); if (b !== E.b && E.brouillon) { P.appel(E.b, "brouillonRetire", E.brouillon).catch(() => {}); E.brouillon = E.mail = ""; E.cle = neuve(); } E.b = b; E.de = de; const n = signatureDe(b, de); if (s && sienne) s.innerHTML = `<div>${LE.propre(n)}</div>`; touche(); });
    e_.addEventListener("keydown", ev => { const cmd = ev.metaKey || ev.ctrlKey; if (cmd && ev.key === "Enter") { ev.preventDefault(); ev.stopPropagation(); envoie(); } else if (cmd && ev.key.toLowerCase() === "k" && C.contains(ev.target)) { ev.preventDefault(); lien(q('[data-e="lien"]')); } });
    const moi = { etat: E, plein: !!o.plein, W, e: e_, range, envoie, gmail, actif: () => !fini && Dd.hasFocus() && e_.contains(Dd.activeElement) && (Dd.activeElement.isContentEditable || /^(INPUT|TEXTAREA)$/.test(Dd.activeElement.tagName)) ? Dd : null }; ouverts.add(moi);
    peintCorps(); peintPieces(); if (!E.a.length) champDe("a").querySelector("input").focus({ preventScroll: true }); else { const f = feuille(); if (f) { f.focus({ preventScroll: true }); const s = Dd.getSelection(), r = Dd.createRange(); r.setStart(f.firstChild || f, 0); r.collapse(true); s.removeAllRanges(); s.addRange(r); } }
    if (!E.a.length && !E.fil) setTimeout(() => connus().catch(() => {}), 50); return moi;
  }

  /* un mail dans sa fenêtre à lui */
  function fenetre(R, E, o) {
    R.classList.add("ml-racine"); R.innerHTML = `<div class="ml ml-ecf" tabindex="-1"><div class="ml-ecz plein"></div></div>`; const nom = "mail-" + E.id; let c = null, clos = false; const ferme = () => { clos = true; window.ATELIER_FENETRE.ferme(nom); };
    const pose = x => { c = ouvre(R.querySelector(".ml-ecz"), { W: R.firstElementChild, etat: x, plein: 1, retouche: o.retouche && ((m, suite) => { ferme(); o.retouche(m, suite); }), chacun: o.chacun && (x => { ferme(); o.chacun(x); }), fini: (quoi, y) => { if (quoi === "envoie") o.parti(y); ferme(); } }); }; pose(E); R.addEventListener("atelier-ferme", () => { if (c && !clos) c.range(); }, { once: true }); return c;
  }
  const actif = () => { for (const x of ouverts) { const d = x.actif(); if (d) return d; } return null; };
  return { ouvre, fenetre, reponse, transfert, depuis, pieceDe, duSite: fichierDuSite, choisitHeure, compose, voir, raw, propositions, signatureDe, actif, ouverts };
})();
