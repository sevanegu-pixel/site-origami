/* Origami Atelier : le créateur de mails. Le mail est au milieu, pour de vrai (mails-moteur.js le dessine dans un cadre à part) : un clic sur un texte
   l'écrit, un clic sur un bloc le règle (à droite, mails-reglages.js), sa poignée le déplace, un « + » entre deux blocs en ajoute un. À gauche, les
   blocs et les morceaux tout faits, à cliquer ou à glisser dans le mail, ou le plan du mail. Chaque changement se garde tout seul.
     MailsCreateur.ouvre(R, modele, { ou: "site" ou "moi", retour(), ecrit(modele), choisit(modele), mot })
   Rien n'est écrit dans le document de l'éditeur : la fenêtre peut vivre dans un autre (une vraie fenêtre de l'appli Mac), et le mail a le sien. */
"use strict";
const MailsCreateur = (() => {
  const M = MailsMoteur, MM = MailsModeles, MR = MailsReglages, EC = MailsEcran, MI = MailsImages, T = EC.trait;
  const GOUTS = "mep-mails-createur", FAMILLES = ["Texte", "Images", "Agir", "Spectacle", "Mise en page"], VAR = /\{\{[^{}]+\}\}/g;
  const gouts = (() => { try { return Object.assign({}, JSON.parse(localStorage.getItem(GOUTS) || "{}")); } catch (e) { return {}; } })();
  const noteGout = (k, v) => { gouts[k] = v; try { localStorage.setItem(GOUTS, JSON.stringify(gouts)); } catch (e) {} };
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), nu = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  let ici = null, presse = null;      // ici : le créateur ouvert ; presse : des blocs copiés { b, texte }

  /* ---------- les variables et les noms ---------- */
  const nomDe = b => (M.BLOCS[b.t] || {}).nom || b.t, cle = s => nu(s).replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const dedans = v => String(v).replace(/^\{\{\s*|\s*\}\}$/g, "");
  function nomVar(v, pour) {          // « {{prenom|toi}} » → « Prénom » ; « {{#si places = 1}} » → « si nombre de places = 1 »
    const d = dedans(v), c = /^#(si|sinon)\s+(.+)$/i.exec(d); if (c) { const [, x, op] = /^([^=<>!]+?)\s*([=<>!].*)?$/.exec(c[2]) || [0, c[2]]; return (c[1].toLowerCase() === "si" ? "si " : "sauf si ") + nomVar(x, pour).toLowerCase() + (op ? " " + op : ""); } if (/^\/(si|sinon)$/i.test(d)) return "fin"; if (/^#chaque/i.test(d)) return "pour chaque réponse"; if (/^\/chaque$/i.test(d)) return "fin";
    const n = d.replace(/\|.*$/, "").trim(), x = MM.variables(pour).concat(MM.variables("libre")).find(y => y[0] === cle(n)); return /^[#/]/.test(d) ? d : x ? x[1] : n;
  }
  const exempleDe = (v, pour) => { const d = dedans(v), n = cle(d.replace(/\|.*$/, "")), E = MM.exemple(pour), k = Object.keys(E).find(x => cle(x) === n), r = k != null ? E[k] : ""; return typeof r === "string" || typeof r === "number" ? String(r) || (/\|/.test(d) ? d.split("|")[1] : "") : ""; };
  function extrait(b, pour) {         // les premiers mots d'un bloc, pour le reconnaître dans le plan
    const l = b.l || [], t = b.t === "liste" ? M.enTexte((l[0] || {}).h || "", {}) : /^(bouton|menu)$/.test(b.t) ? l.map(x => x.t).join(" · ") : b.t === "image" ? (b.im || {}).alt || "" : b.t === "agenda" ? `${l.length} date${l.length > 1 ? "s" : ""}` : b.t === "galerie" ? `${l.length} images` : b.t === "infos" ? l.map(x => x.k).join(", ") : b.h != null && b.t !== "code" ? M.enTexte(b.h, {}) : b.tt || b.k || "";
    return M.entites(String(t)).replace(VAR, v => nomVar(v, pour)).replace(/\s+/g, " ").trim().slice(0, 70);
  }

  /* ---------- dans le cadre : ce qui aide à écrire et à déplacer ---------- */
  const AIDE = `html{overflow:hidden;-webkit-user-select:none;user-select:none}body,a{cursor:default}
[data-e]{cursor:text;-webkit-user-select:text;user-select:text;outline:0;min-width:8px}
[data-e]:empty::before{content:attr(data-ph);opacity:.42}
.ml-var{background:rgba(151,129,255,.2);box-shadow:0 0 0 1px rgba(151,129,255,.7);border-radius:4px;padding:0 .28em;margin:0 1px;cursor:pointer;white-space:normal;overflow-wrap:anywhere;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.ml-depot{height:58px;border:2px dashed rgba(151,129,255,.75);border-radius:6px;text-align:center;color:#8b78e6;font:13px/1.3 -apple-system,"Helvetica Neue",Arial,sans-serif}
.ml-vide{cursor:pointer}.ml-pale{opacity:.34}
html.ml-nuit body{filter:invert(.92) hue-rotate(180deg)}html.ml-nuit img,html.ml-nuit .ml-var{filter:invert(1) hue-rotate(180deg)}
html.ml-fini [data-e]{cursor:default}
[data-r="2"]>p,[data-r="2"]>ul,[data-r="2"]>ol,[data-r="2"]>blockquote{margin:var(--ml-par) 0 0!important;padding-top:0;padding-bottom:0}[data-r="2"]>:first-child{margin-top:0!important}[data-r="2"] ul,[data-r="2"] ol{padding:0 0 0 24px!important}[data-r="2"] li{margin:0 0 calc(var(--ml-par)*.4)!important}
#ml-k{position:absolute;left:0;top:0;width:0;height:0;z-index:2147483000;font:12px/1 -apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#fff;-webkit-user-select:none;user-select:none}
#ml-k div,#ml-k span,#ml-k button,#ml-k b{box-sizing:border-box}
#ml-k>div{position:absolute;pointer-events:none}#ml-k>[hidden]{display:none!important}
#ml-k .s{border:1.5px solid rgba(151,129,255,.75);border-radius:2px}#ml-k .s b{position:absolute;right:-1.500px;top:-17px;padding:3px 6px 2px;background:rgba(151,129,255,.92);color:#0b0a10;font-size:10.500px;font-weight:600;border-radius:3px 3px 0 0;white-space:nowrap}
#ml-k .c{border:2px solid #9781ff;border-radius:2px}#ml-k .c.ecrit{border-style:dashed;border-width:1.500px}
#ml-k .b{display:flex;align-items:center;gap:1px;height:28px;padding:2px;background:#15131d;border:1px solid #3a3553;border-radius:8px;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:auto;white-space:nowrap}
#ml-k .b b{padding:0 7px 0 3px;font-weight:600;font-size:11.500px;cursor:grab}
#ml-k button{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:22px;min-width:22px;padding:0 4px;margin:0;border:0;border-radius:5px;background:none;color:#eceaf6;font:inherit;font-size:11.500px;cursor:pointer}
#ml-k button:hover{background:#2c2840}#ml-k button:disabled{opacity:.3}#ml-k [data-o=tire]{cursor:grab;color:#b9a9ff}#ml-k .ml-t{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.600;stroke-linecap:round;stroke-linejoin:round}#ml-k [data-o=tire] .ml-t{stroke-width:2.600}
#ml-k .p{height:0;border-top:2px solid #9781ff}#ml-k .p button{position:absolute;left:50%;top:-13px;margin-left:-12px;width:24px;height:24px;border-radius:50%;background:#9781ff;color:#0b0a10;pointer-events:auto;box-shadow:0 2px 8px rgba(0,0,0,.35)}
#ml-k .l{background:#ff4fd8;border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.65)}
#ml-k .v{border:2px solid #ff4fd8;background:rgba(255,79,216,.1);border-radius:3px}
#ml-k .i{padding:3px 7px;background:#15131d;color:#cfc6ff;border:1px solid #3a3553;border-radius:9px;font-size:10.500px;white-space:nowrap}`;
  const PLACES = { h: "Écrire ici…", tt: "Titre", ou: "Lieu", qui: "Signé", lg: "Légende", no: "Note", k: "Nom", v: "Valeur", t: "Texte", qd: "Quand", tag: "Petit mot", objet: "L'objet du mail", avant: "Ce qu'on lit à côté de l'objet, dans la boîte de réception" };

  /* ---------- un texte où l'on écrit : où est le curseur, compté en signes (une puce ou un retour compte pour un) ---------- */
  const PARA = /^(P|LI|BLOCKQUOTE|DIV)$/;
  function compte(el, f) {
    let n = 0, premier = true;
    const va = p => { for (const x of [...p.childNodes]) {
      if (x.nodeType === 3) { f(x, n, x.length); n += x.length; } else if (x.nodeType !== 1) continue;
      else if (x.tagName === "BR" || x.classList.contains("ml-var")) { f(x, n, 1); n++; }
      else { if (PARA.test(x.tagName)) { if (!premier) n++; premier = false; f(x, n, 0); } va(x); }
    } };
    va(el); return n;
  }
  const rangDe = (el, noeud, off) => { const r = el.ownerDocument.createRange(), z = el.ownerDocument.createElement("div"); r.setStart(el, 0); r.setEnd(noeud, off); z.appendChild(r.cloneContents()); return compte(z, () => {}); };
  function lieuDe(el, n) {
    let r = [el, el.childNodes.length], sur = -1;
    compte(el, (x, d, l) => {
      const i = () => [].indexOf.call(x.parentNode.childNodes, x);
      if (x.nodeType === 3) { if (n >= d && n <= d + l && sur < 2) { r = [x, n - d]; sur = n < d + l ? 2 : 1.5; } }
      else if (!l) { if (n === d && sur < 1) { r = [x, 0]; sur = 0.5; } }
      else if (sur < 1 && (n === d || n === d + 1)) { r = [x.parentNode, i() + (n - d)]; sur = 1; }
    });
    return r;
  }
  function litChamp(el, r, brut) {    // ce qui est écrit, tel que le modèle le garde
    const c = el.cloneNode(true); if (!brut) allege(el, c); c.querySelectorAll(".ml-var").forEach(v => v.replaceWith(c.ownerDocument.createTextNode(v.dataset.v)));
    return r === 2 ? M.lave(c.innerHTML) : r === 1 ? M.enLigne(c.innerHTML) : c.textContent.replace(/\u200b/g, "").replace(/[\s\u00a0]+/g, " ").replace(/^ /, "");
  }
  function allege(el, c) {            // en collant deux paragraphes, le navigateur recopie des styles que le texte avait déjà : on les enlève
    const A = el.querySelectorAll("span[style],font"), B = c.querySelectorAll("span[style],font"), W = el.ownerDocument.defaultView;
    A.forEach((a, i) => { const b = B[i], p = a.parentElement; if (!b || !p || a.classList.contains("ml-var")) return; const x = W.getComputedStyle(a), y = W.getComputedStyle(p); ["color", "font-size", "font-family", "font-weight", "font-style", "letter-spacing", "text-transform"].forEach(k => { if (b.style[k.replace(/-(.)/g, (t, l) => l.toUpperCase())] && x.getPropertyValue(k) === y.getPropertyValue(k)) b.style.removeProperty(k); }); });
  }

  /* ---------- la fenêtre ---------- */
  function ouvre(R, modele, o) {
    o = o || {}; if (ici) ici.ferme();
    const Dd = R.ownerDocument, Fn = Dd.defaultView || window;
    let m = M.copieDe(modele), sel = null, txt = null, sig, gardee, onglet = gouts.onglet === "plan" ? "plan" : "blocs", vue = "ordi", soir = false, fini = false, imSel = "", voit = "", mots = "";      // voit : "", "tout" ou "peu" (le mail rempli d'un exemple)
    if (!m.a) m.a = { pr: "site" };
    const U = { pile: [], avenir: [] }; let dern = {}, minute = 0, ech = 1, D = null, Fw = null, K = null, survolee = null, plusIci = null;
    sig = JSON.stringify(m); gardee = o.neuf ? "" : sig; const debut = sig, seance = "mail-" + nouvelId();      // un modèle neuf n'est gardé qu'au premier changement
    R.innerHTML = `<div class="ml ml-cr" tabindex="-1"><header class="ml-haut"><button type="button" data-a="retour" class="ml-retour">‹ ${esc(o.mot || "Modèles")}</button><input type="text" class="ml-nom" maxlength="80" aria-label="Nom du modèle" spellcheck="false"><span class="ml-etat" role="status"></span>
        <span class="ml-lot"><button type="button" data-a="annule" title="Annuler (⌘Z)">${T("annule")}</button><button type="button" data-a="refait" title="Rétablir (⇧⌘Z)">${T("refait")}</button></span>
        <span class="ml-lot"><button type="button" data-vue="ordi" title="Comme sur un ordinateur">${T("ordi")}</button><button type="button" data-vue="tel" title="Comme sur un téléphone">${T("tel")}</button><button type="button" data-a="soir" title="Comme dans une messagerie en mode sombre">${T("lune")}</button></span>
        <button type="button" data-a="voir" title="Le mail fini, rempli avec un exemple">${T("oeil")}<span>Voir rempli</span></button><button type="button" data-a="verifs" class="ml-verifs"></button><button type="button" data-a="plus" title="Dupliquer, exporter…" aria-label="Plus">⋯</button>
        ${o.choisit ? `<button type="button" data-a="choisir" class="fort">Utiliser ce modèle</button>` : `<button type="button" data-a="ecrire" class="fort">${esc(o.motEcrire || "Écrire avec…")}</button>`}</header>
      ${EC.onglets([["blocs", "Ajouter"], ["mail", "Le mail"], ["reg", "Réglages"]])}
      <aside class="ml-gauche"><nav class="segs"><button type="button" data-onglet="blocs">Ajouter</button><button type="button" data-onglet="plan">Plan</button></nav><div class="ml-gc"></div></aside>
      <main class="ml-centre"><div class="ml-outils" role="toolbar" aria-label="Mise en forme du texte"></div><div class="ml-scn"><div class="ml-tete"><div class="ml-l"><label>Objet</label><div class="ml-champ" data-e="objet" data-ph="${esc(PLACES.objet)}" role="textbox" aria-label="Objet"></div><small></small><button type="button" data-var-tete="objet" title="Mettre une variable (prénom, date…)">{ }</button></div>
        <div class="ml-l gris"><label>Ligne grise</label><div class="ml-champ" data-e="avant" data-ph="${esc(PLACES.avant)}" role="textbox" aria-label="La ligne grise, à côté de l'objet"></div><button type="button" data-var-tete="avant" title="Mettre une variable (prénom, date…)">{ }</button></div></div><div class="ml-page"></div></div></main>
      <aside class="ml-droite"><header class="ml-rt"></header><div class="ml-fm"></div><div class="ml-reg"></div></aside></div>`;
    const W = R.firstElementChild, q = s => W.querySelector(s), G = q(".ml-gc"), B = q(".ml-outils"), scn = q(".ml-scn"), tete = q(".ml-tete"), page = q(".ml-page"), P = q(".ml-reg"), FM = q(".ml-fm"), RT = q(".ml-rt"), nomI = q(".ml-nom"), etatE = q(".ml-etat");
    const cadre = EC.cadre(Dd, "ml-f"), F = cadre.f; page.appendChild(F);

    /* ---------- le modèle : le changer, revenir en arrière, le garder ---------- */
    const bloc = id => { const x = id && M.trouve(m, id); return x ? x.b : null; }, dit = (t, x) => EC.mot(W, t, x);
    const a_ = () => M.allureDe(MM.entier(m).a, { couleur: MM.couleur });
    function edite(fn, groupe, x) {   // groupe : des changements de suite sur la même chose ne font qu'un pas en arrière ; x : { volet: il vient du volet de droite, texte: il vient de ce qu'on tape }
      x = x || {}; const avant = sig, sel0 = sel; fn(); const apres = JSON.stringify(m); if (apres === avant) return false;
      const t = Date.now(); if (!(groupe && dern.g === groupe && t - dern.t < 900)) { U.pile.push([avant, sel0]); if (U.pile.length > 250) U.pile.shift(); }
      U.avenir = []; dern = { g: groupe, t }; sig = apres; suit(x); garde(); return true;
    }
    function suit(x) {                // tout ce qui montre le modèle le montre à nouveau
      x = x || {}; if (sel && !bloc(sel)) sel = null;
      if (!x.texte) rend(); else { mesure(); tetePetits(); }
      if (x.volet) voletPaire(); else if (!x.texte) volet(); else if (!sel) fiche();
      if (onglet === "plan") plan(); else if (!x.texte) morceauxSuivent();
      outils(); gestes(); verifs();
    }
    function annule(refaire) {
      if (txt) ecris(); const de = refaire ? U.avenir : U.pile, vers = refaire ? U.pile : U.avenir, x = de.pop(); if (!x) return;
      vers.push([sig, sel]); const la = txt && { id: txt.id, ch: txt.ch, n: txt.lieu, tete: txt.dans === "tete" }; if (txt) lache();
      m = JSON.parse(x[0]); sig = x[0]; dern = {}; sel = bloc(x[1]) ? x[1] : bloc(sel) ? sel : null; nomI.value = m.nom || ""; suit(); peintTete(); garde();
      if (la) { const e = la.tete ? tete.querySelector(`[data-e="${la.ch}"]`) : champDe(la.id, la.ch); if (e) { entre(e); place(la.n || [1e6, 1e6]); } }
    }
    const etat = t => { etatE.textContent = t; };
    const garde = () => { etat("…"); clearTimeout(minute); minute = setTimeout(tient, 450); };
    async function tient() {
      clearTimeout(minute); if (!gardee && sig === debut) return true; if (sig === gardee) { etat(gardee ? "Gardé" : ""); return true; }
      if (o.ou === "rien") { gardee = sig; etat(""); return true; } const s = sig, x = M.copieDe(m); let ok = false; try { ok = o.ou === "site" ? Fil.tient(seance, () => MM.gardeSite(x)) : await MM.garde(x); } catch (e) { console.warn(e); }
      if (ok === false) { etat("Pas gardé"); return false; }
      gardee = s; if (!fini && sig === s) etat("Gardé"); return true;
    }
    const suitFil = o.ou !== "site" ? () => {} : Fil.ecoute(cles => {      // annulé ou rétabli depuis la page : le mail ouvert ici suit (fil.js)
      if (fini || !cles.has(CLE_SITE)) return; const x = MM.lit(m.id); if (!x) { gardee = sig; return void o.retour(); }
      const s = JSON.stringify(x); if (s === gardee) return; clearTimeout(minute); if (txt) lache();
      U.pile.push([sig, sel]); U.avenir = []; dern = {}; m = x; sig = gardee = s; nomI.value = m.nom || ""; suit(); peintTete(); etat("Gardé");
    });
    const gestes = () => { q('[data-a="annule"]').disabled = !U.pile.length; q('[data-a="refait"]').disabled = !U.avenir.length; };

    /* ---------- dessiner le mail ---------- */
    const nuit = html => { const s = (m.a || {}).sombre || MM.entier(m).a.sombre || ""; return soir && s === "adapte" ? html.replace("@media (prefers-color-scheme:dark)", "@media all") : html; };
    function puce(d, v) { const e = d.createElement("span"); e.className = "ml-var"; e.contentEditable = "false"; e.dataset.v = v; e.textContent = nomVar(v, m.pour); return e; }
    function puces(racine) {          // « {{prenom}} » : une puce là où l'on écrit, un exemple ailleurs
      const d = racine.ownerDocument, w = d.createTreeWalker(racine, 4), L = []; while (w.nextNode()) if (w.currentNode.nodeValue.indexOf("{{") >= 0) L.push(w.currentNode);
      L.forEach(n => {
        const ecrit = n.parentElement && n.parentElement.closest("[data-e]"), t = n.nodeValue, f = d.createDocumentFragment(); let i = 0;
        t.replace(VAR, (v, ou) => { if (ou > i) f.append(t.slice(i, ou)); f.append(ecrit ? puce(d, v) : exempleDe(v, m.pour)); i = ou + v.length; return ""; }); if (i < t.length) f.append(t.slice(i)); n.replaceWith(f);
      });
    }
    function prepare(N) {
      puces(N.body); N.querySelectorAll("[data-e]").forEach(e => { e.dataset.ph = PLACES[e.dataset.e.split(".").pop()] || "Écrire ici…"; if (!e.textContent && !e.querySelector("br")) e.textContent = ""; if (e.dataset.r === "2") { const t = e.closest("[data-b]"), b = t && bloc(t.dataset.b), p = b && b.par != null && b.par !== "" ? +b.par : +a_().par; e.style.setProperty("--ml-par", (p || 0) + "px"); } });
      N.querySelectorAll('img[src*="{{"]').forEach(i => { const u = exempleDe(i.getAttribute("src"), m.pour); i.setAttribute("src", u || "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 300"><path fill="#9781ff" opacity=".25" d="M0 0h600v300H0z"/></svg>')); });
    }
    function rend() {
      if (!D || fini) return;
      const c = voit ? EC.rempli(m, voit === "peu" ? peu() : null) : MM.compile(m, { but: "voir", edition: 1 }), N = EC.lis(nuit(c.html)); if (!voit) prepare(N);
      EC.montre(D, N, txt && txt.dans === "mail" ? txt.el : null);
      const H = D.documentElement, A = a_(); H.classList.toggle("ml-fini", !!voit); H.classList.toggle("ml-nuit", soir && !MM.entier(m).a.sombre && M.clarte(A.dessous) > 0.35);
      couleursTheme().forEach(x => H.style.setProperty("--mep-" + x.id, x.v));
      if (!voit) M.chaque(m.b, b => { const e = rangee(b.id); if (e) e.classList.toggle("ml-pale", vue === "tel" ? !!b.sansm : !!b.sansd); });
      if (txt && txt.dans === "mail" && !txt.el.isConnected) { const e = champDe(txt.id, txt.ch), n = txt.lieu; txt = null; if (e) { entre(e); place(n); } }
      mesure();
    }
    const peu = () => { const r = {}; MM.variables(m.pour).forEach(v => { if (!/^(prenom|nom|titre|date|heure|lieu|places|jour|jour_semaine|mois|annee|site|lien_site|lien_annuler|formulaire|champ|valeur|reponses)$/.test(v[0])) r[v[0]] = ""; }); return r; };
    function mesure() {               // le cadre prend la hauteur du mail : c'est la scène qui défile
      if (!D || fini) return; const dispo = scn.clientWidth, tel = vue === "tel", larg = +MM.entier(m).a.larg || 600, w = tel ? 390 : Math.max(larg + 44, dispo), k = Math.min(1, dispo / w); if (!dispo) return;
      W.classList.toggle("tel", tel); F.style.width = w + "px"; const h = Math.max(EC.hauteurDe(D), tel ? 620 : Math.floor((scn.clientHeight - tete.offsetHeight) / k));
      F.style.height = h + "px"; F.style.transform = k < 1 ? `scale(${k})` : ""; page.style.width = Math.round(w * k) + "px"; page.style.height = Math.round(h * k) + "px"; ech = k; calque();
    }
    const rangee = id => id && D && D.querySelector(`[data-b="${id}"]`), boite = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
    const champDe = (id, ch) => { const r = rangee(id); return r && [...r.querySelectorAll("[data-e]")].find(e => e.dataset.e === ch && e.closest("[data-b]") === r) || null; };

    /* ---------- par-dessus le mail : ce qu'on survole, ce qu'on a choisi, où l'on dépose ---------- */
    const pose_ = (e, b) => { e.style.left = b.x + "px"; e.style.top = b.y + "px"; e.style.width = b.w + "px"; e.style.height = b.h + "px"; };
    function calque() {
      if (!K) return; const s = K.querySelector(".s"), c = K.querySelector(".c"), b = K.querySelector(".b"), r = !voit && rangee(sel), v = !voit && survolee !== sel && rangee(survolee), x = bloc(sel);
      s.hidden = !v || !!glissade; if (v) { pose_(s, boite(v)); s.firstChild.textContent = nomDe(bloc(survolee) || {}); }
      c.hidden = b.hidden = !r || !!glissade; if (r) {
        const z = boite(r); pose_(c, { x: z.x - 2, y: z.y - 2, w: z.w + 4, h: z.h + 4 }); c.classList.toggle("ecrit", !!(txt && txt.dans === "mail"));
        const la = M.trouve(m, sel), im = /^(image|galerie)$/.test(x.t) || (x.t === "billet" && x.im), h = `<button data-o="tire" title="Glisser pour déplacer">${T("poignee")}</button><b data-o="tire">${esc(nomDe(x))}</b>${la.parent ? `<button data-o="parent" title="Choisir ce qui le contient : ${esc(nomDe(la.parent))}">${T("parent")}</button>` : ""}<button data-o="monte" title="Monter (⌘↑)"${la.i ? "" : " disabled"}>${T("monte")}</button><button data-o="descend" title="Descendre (⌘↓)"${la.i < la.l.length - 1 ? "" : " disabled"}>${T("descend")}</button>${im ? `<button data-o="image" title="Choisir une autre image">${T("image")}Changer</button>` : ""}${x.t === "bouton" ? `<button data-o="lien" title="Où mène ce bouton">${T("lien")}</button>` : ""}<button data-o="double" title="Dupliquer (⌘D)">${T("double")}</button><button data-o="ote" title="Supprimer (⌫)">${T("corbeille")}</button>`;
        if (b.__h !== h) { b.innerHTML = h; b.__h = h; } const l = b.offsetWidth, L = D.documentElement.clientWidth; b.style.left = borne(z.x - 2, 2, Math.max(2, L - l - 2)) + "px"; b.style.top = (z.y > 32 ? z.y - 33 : z.y + z.h + 6) + "px";
      }
      K.querySelectorAll(".i").forEach(e => e.remove());
      if (!voit && !glissade) M.chaque(m.b, y => {                   // ce qui ne se montre pas toujours le dit
        const t = [y.si && y.si.v ? (y.si.non ? "si pas " : "si ") + nomVar(y.si.v, m.pour).toLowerCase() + (y.si.op ? ` ${y.si.op === "=" ? "est" : "n'est pas"} ${y.si.x || ""}` : "") : "", y.sansm ? "pas sur téléphone" : y.sansd ? "que sur téléphone" : ""].filter(Boolean).join(" · "), e = t && rangee(y.id); if (!e || y.id === sel) return;
        const z = boite(e), i = D.createElement("div"); i.className = "i"; i.textContent = t; K.appendChild(i); i.style.left = Math.max(2, z.x + z.w - i.offsetWidth - 4) + "px"; i.style.top = z.y + 3 + "px";
      });
      const p = K.querySelector(".p"); p.hidden = !plusIci || !!glissade || !!voit; if (plusIci) { pose_(p, { x: plusIci.x, y: plusIci.y - 1, w: plusIci.w, h: 0 }); }
    }

    /* ---------- choisir ---------- */
    function choisit(id, x) {
      x = x || {}; if (txt && txt.id !== id) sors(); const change = sel !== (id || null); sel = id || null; if (!x.im) imSel = ""; else imSel = x.im;
      if (x.item) MR.ouverts.add(x.item); if (change || x.item || x.im) volet(); calque(); outils(); if (onglet === "plan") plan();
      if (x.im) { const e = P.querySelector(`[data-photo="${x.im}"]`); if (e && x.im !== "im") e.scrollIntoView({ block: "nearest" }); }
    }
    function amene(id) {              // le bloc, sous les yeux
      const e = rangee(id); if (!e) return; const b = boite(e), y = page.offsetTop + b.y * ech, h = b.h * ech; if (y < scn.scrollTop + 40 || y + Math.min(h, 200) > scn.scrollTop + scn.clientHeight) scn.scrollTop = Math.max(0, y - Math.max(60, (scn.clientHeight - h) / 2));
    }

    /* ---------- écrire dans le mail ---------- */
    const Fs = () => txt && txt.dans === "mail" ? Fw : Fn;
    function entre(el) {
      if (txt && txt.el === el) return; sors(); const d = el.ownerDocument, dans = d === D ? "mail" : "tete", r = +(el.dataset.r || 0);
      txt = { el, r, dans, ch: el.dataset.e, id: dans === "mail" ? el.closest("[data-b]").dataset.b : null, lieu: [0, 0] };
      if (dans === "tete") { if (sel) { const t = txt; txt = null; choisit(null); txt = t; } } else if (sel !== txt.id) { const t = txt; txt = null; sel = t.id; volet(); txt = t; if (onglet === "plan") plan(); }
      if (r === 2 && ![...el.children].some(x => /^(P|UL|OL|BLOCKQUOTE)$/.test(x.tagName))) { const p = d.createElement("p"); p.style.cssText = "margin:0;padding:0"; while (el.firstChild) p.appendChild(el.firstChild); if (!p.textContent && !p.firstElementChild) p.appendChild(d.createElement("br")); el.appendChild(p); }
      bords(el); el.contentEditable = "true"; el.spellcheck = true; try { d.execCommand("defaultParagraphSeparator", false, "p"); d.execCommand("styleWithCSS", false, false); } catch (e) {}
      calque(); outils();
    }
    function bords(el) {              // une puce au bord d'une ligne : de quoi poser le curseur à côté
      el.querySelectorAll(".ml-var").forEach(v => { const d = v.ownerDocument; if (!v.previousSibling || (v.previousSibling.nodeType === 1 && v.previousSibling.tagName !== "SPAN")) v.before(d.createTextNode("\u200b")); if (!v.nextSibling || (v.nextSibling.nodeType === 1 && v.nextSibling.tagName === "BR")) v.after(d.createTextNode("\u200b")); });
    }
    function ecris(seul) {            // seul : un geste à part, que « Annuler » défait sans toucher à ce qui a été tapé
      if (!txt) return; const v = litChamp(txt.el, txt.r), x = txt.id ? bloc(txt.id) : m; if (!x || v === String(MR.lis(x, txt.ch) == null ? "" : MR.lis(x, txt.ch))) return;
      const c = txt.ch.split("."), f = c.pop(), t = txt; edite(() => { const y = c.reduce((z, k) => z[k], x); if (v || /^(h|t|tt|k|v|objet|avant)$/.test(f)) y[f] = v; else delete y[f]; }, seul ? "" : "t:" + (t.id || "") + t.ch, { texte: 1 });
    }
    function lache() { if (!txt) return; const e = txt.el; txt = null; e.removeAttribute("contenteditable"); e.removeAttribute("spellcheck"); }
    function sors() {                 // quitte le texte, et le remet au propre
      if (!txt) return; ecris(); const t = txt; lache(); const s = t.el.ownerDocument.defaultView.getSelection(); if (s && s.rangeCount && t.el.contains(s.anchorNode)) s.removeAllRanges();
      if (t.dans === "mail") rend(); else peintTete(); calque(); outils();
    }
    const choixTexte = () => { if (!txt) return null; const s = Fs().getSelection(); return s && s.rangeCount && txt.el.contains(s.anchorNode) && txt.el.contains(s.focusNode) ? s : null; };
    function noteLieu() { const s = choixTexte(); if (!s) return; const r = s.getRangeAt(0); txt.lieu = [rangDe(txt.el, r.startContainer, r.startOffset), rangDe(txt.el, r.endContainer, r.endOffset)]; }
    function place(n) {               // remet le curseur, ou ce qui était choisi
      if (!txt) return; const d = txt.el.ownerDocument, max = compte(txt.el, () => {}), a = lieuDe(txt.el, Math.min(n[0], max)), b = lieuDe(txt.el, Math.min(n[1], max)), r = d.createRange(), s = Fs().getSelection();
      Fs().focus(); txt.el.focus({ preventScroll: true }); try { r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]); s.removeAllRanges(); s.addRange(r); } catch (e) {} noteLieu();
    }
    const plage = () => txt && txt.lieu[0] !== txt.lieu[1];
    function commande(c, v) { if (!txt) return; place(txt.lieu); txt.el.ownerDocument.execCommand(c, false, v == null ? null : v); noteLieu(); ecris(1); outils(); }
    const vaut = (e, t) => e && e.nodeType === 1 && e.tagName === t;
    function faitListe(genre) {       // les lignes touchées par le choix deviennent une liste, ou cessent d'en être une (les navigateurs le font chacun à leur façon, et perdent le curseur)
      if (!txt || txt.r !== 2) return; place(txt.lieu); const s = choixTexte(); if (!s) return; const r = s.getRangeAt(0), l = txt.lieu.slice(), el = txt.el, d = el.ownerDocument;
      const L = [...el.querySelectorAll("p,li,blockquote")].filter(e => !e.querySelector("p,li,blockquote") && r.intersectsNode(e)); if (!L.length) return; const defait = L.every(e => vaut(e.parentNode, genre));
      L.forEach(e => {
        const u = e.parentNode, enListe = /^(UL|OL)$/.test(u.tagName), n = d.createElement(defait ? "p" : "li"); while (e.firstChild) n.appendChild(e.firstChild); let w = n; if (!defait) { w = d.createElement(genre); w.appendChild(n); }
        if (!enListe) return void e.replaceWith(w); const suite = u.cloneNode(false); while (e.nextSibling) suite.appendChild(e.nextSibling); e.remove(); u.after(w); if (suite.firstChild) w.after(suite); if (!u.firstElementChild) u.remove();
      });
      el.querySelectorAll("ul,ol").forEach(u => { while (u.isConnected && u.nextSibling && u.nextSibling.nodeType === 1 && u.nextSibling.tagName === u.tagName) { const v = u.nextSibling; while (v.firstChild) u.appendChild(v.firstChild); v.remove(); } });
      place(l); ecris(1); outils();
    }
    function listeEnTapant(ev) {      // « - » ou « 1. » puis une espace, au début d'un paragraphe : une liste commence
      if (ev.data !== " " && ev.data !== "\u00a0") return false; const s = choixTexte(), n = s && s.isCollapsed && s.anchorNode, p = n && n.nodeType === 3 && n.parentNode; if (!vaut(p, "P") || p.firstChild !== n) return false;
      const t = n.nodeValue.slice(0, s.anchorOffset), k = /^([-*•]|1[.)])[ \u00a0]$/.exec(t); if (!k) return false; n.nodeValue = n.nodeValue.slice(t.length); if (!p.textContent && !p.querySelector("br")) p.appendChild(p.ownerDocument.createElement("br")); txt.lieu = [txt.lieu[0] - t.length, txt.lieu[1] - t.length]; faitListe(k[1][0] === "1" ? "OL" : "UL"); return true;
    }
    const MARQUES = { color: ["foreColor", "#010203", "font[color]"], "font-size": ["fontSize", "7", 'font[size="7"]'], "font-family": ["fontName", "ml-marque", 'font[face="ml-marque"]'], "background-color": ["backColor", "#010203", 'span[style*="rgb(1, 2, 3)"],font[style*="rgb(1, 2, 3)"]'] };
    function style(prop, val) {       // sur les mots choisis : le navigateur les entoure d'une marque, qui devient le vrai style
      if (!plage()) return; const l = txt.lieu.slice(), d = txt.el.ownerDocument, [c, v, s] = MARQUES[prop]; place(l);
      d.execCommand("styleWithCSS", false, prop === "background-color"); d.execCommand(c, false, v); d.execCommand("styleWithCSS", false, false);
      [...txt.el.querySelectorAll(s)].forEach(e => {
        const n = d.createElement("span"); if (e.tagName === "FONT") { if (e.getAttribute("color") && prop !== "color") n.style.color = e.getAttribute("color"); if (e.getAttribute("face") && prop !== "font-family") n.style.fontFamily = e.getAttribute("face"); } else n.style.cssText = e.style.cssText;
        if (val) n.style.setProperty(prop, val); else n.style.removeProperty(prop); e.querySelectorAll("span").forEach(x => x.style.removeProperty(prop)); while (e.firstChild) n.appendChild(e.firstChild); if (n.getAttribute("style")) e.replaceWith(n); else e.replaceWith(...n.childNodes);
      });
      place(l); ecris(1); outils();
    }
    function insere(noeud) {          // à la place de ce qui est choisi, ou au curseur
      place(txt.lieu); const s = Fs().getSelection(), r = s.getRangeAt(0), d = txt.el.ownerDocument; r.deleteContents(); r.insertNode(noeud); bords(txt.el); if (noeud.nextSibling && noeud.nextSibling.nodeType === 3 && noeud.nextSibling.nodeValue === "\u200b") r.setStart(noeud.nextSibling, 1); else r.setStartAfter(noeud); r.collapse(true); s.removeAllRanges(); s.addRange(r); noteLieu(); ecris();
    }
    const insereVariable = v => { if (!txt) return; insere(puce(txt.el.ownerDocument, v)); };
    function coupeLigne() {           // dans une liste, Entrée coupe la ligne en deux : la suite devient la ligne d'après
      const s = choixTexte(), b = bloc(sel), i = +txt.ch.split(".")[1], el = txt.el; if (!s) return; s.deleteFromDocument(); const r = s.getRangeAt(0), fin = D.createRange(), z = D.createElement("div"); fin.setStart(r.endContainer, r.endOffset); fin.setEnd(el, el.childNodes.length); z.appendChild(fin.extractContents());
      const avant = litChamp(el, 1), apres = litChamp(z, 1, true); lache(); edite(() => { b.l[i].h = avant; b.l.splice(i + 1, 0, { h: apres }); }); const e = champDe(sel, `l.${i + 1}.h`); if (e) { entre(e); place([0, 0]); }
    }
    function colleLigne() {           // et Effacer, au début d'une ligne, la recolle à celle d'avant
      const b = bloc(sel), i = +txt.ch.split(".")[1]; if (!i) return; const e0 = champDe(sel, `l.${i - 1}.h`), n = e0 ? compte(e0, () => {}) : 0, suite = litChamp(txt.el, 1); lache(); edite(() => { b.l[i - 1].h = (b.l[i - 1].h || "") + suite; b.l.splice(i, 1); }); const e = champDe(sel, `l.${i - 1}.h`); if (e) { entre(e); place([n, n]); }
    }
    /* les puces s'effacent d'un coup, même quand le curseur est derrière le signe invisible qui les borde */
    function effacePuce(ev, avant) {
      const s = choixTexte(); if (!s || !s.isCollapsed) return false; let n = s.anchorNode, i = s.anchorOffset;
      if (n.nodeType === 3) { const t = avant ? n.nodeValue.slice(0, i) : n.nodeValue.slice(i); if (t.replace(/\u200b/g, "")) return false; n = avant ? n.previousSibling : n.nextSibling; } else n = n.childNodes[avant ? i - 1 : i];
      while (n && n.nodeType === 3 && !n.nodeValue.replace(/\u200b/g, "")) n = avant ? n.previousSibling : n.nextSibling;
      if (!n || n.nodeType !== 1 || !n.classList.contains("ml-var")) return false;
      ev.preventDefault(); const r = txt.el.ownerDocument.createRange(); r.setStartBefore(n); r.collapse(true); n.remove(); s.removeAllRanges(); s.addRange(r); bords(txt.el); noteLieu(); ecris(); return true;
    }
    function colle(ev) {              // du texte collé prend la mise en forme du mail ; son gras, ses liens et ses listes restent
      const c = ev.clipboardData, h = c.getData("text/html"), t = c.getData("text/plain"); ev.preventDefault(); if (!h && !t) return;
      const d = txt.el.ownerDocument, dela = /data-ml-mail/.test(h); let x = h ? M.lave(h.replace(/^[\s\S]*<!--StartFragment-->|<!--EndFragment-->[\s\S]*$/g, "")) : esc(t).replace(/\r?\n\r?\n+/g, "</p><p>").replace(/\r?\n/g, "<br>"); if (!h && /<\/p>/.test(x)) x = "<p>" + x + "</p>";
      if (!dela) x = x.replace(/<\/?span\b[^>]*>/g, "");
      if (!txt.r) x = esc(t || M.enTexte(x, {})).replace(/\s*\n\s*/g, " "); else if (txt.r === 1) x = M.enLigne(x);
      place(txt.lieu); d.execCommand("insertHTML", false, x); const la = txt.lieu; puces(txt.el); bords(txt.el); txt.lieu = la; noteLieu(); ecris();
    }

    /* ---------- la barre du texte ---------- */
    const reglable = (b, k) => !!b && (MR.REGLAGES[b.t] || []).some(g => g[1].some(r => r.k === k));
    const CLES = { "font-family": "f", "font-size": "fs", color: "c" };
    function etatTexte() {            // ce que dit la barre : le style à l'endroit du curseur, sinon celui du bloc
      const b = bloc(sel), e0 = txt ? txt.dans === "mail" ? txt.el : null : rangee(sel) && [...rangee(sel).querySelectorAll("[data-e]")].find(e => e.closest("[data-b]") === rangee(sel)); if (!e0) return { b };
      let e = e0; if (txt) { const s = choixTexte(); let n = s && s.getRangeAt(0).startContainer; if (n && s && !s.isCollapsed && n.nodeType === 3 && s.getRangeAt(0).startOffset === n.length && n.nextSibling) n = n.nextSibling; if (n) { if (n.nodeType === 3) n = n.parentElement; if (e0.contains(n)) e = n; } }
      const x = Fw.getComputedStyle(e), deco = k => { for (let y = e; y && e0.contains(y); y = y.parentElement) if (Fw.getComputedStyle(y).textDecorationLine.includes(k) && y.tagName !== "A") return true; return false; };
      return { b, e, rang: txt && txt.r && plage(), pol: M.famille(x.fontFamily), fs: Math.round(parseFloat(x.fontSize) * 10) / 10, gras: +x.fontWeight >= 600, ital: x.fontStyle === "italic", soul: deco("underline"), barre: deco("line-through"), coul: M.coul(hex_(x.color)), al: Fw.getComputedStyle(e0).textAlign, lien: e.closest("a") && e0.contains(e.closest("a")) && e.closest("a") !== e0 ? e.closest("a") : null, puces: !!e.closest("ul"), nombres: !!e.closest("ol") };
    }
    const hex_ = c => { const k = /(\d+)[\s,]+(\d+)[\s,]+(\d+)/.exec(c || ""); return k ? "#" + [1, 2, 3].map(i => (+k[i]).toString(16).padStart(2, "0")).join("") : c; };
    let derniereBarre = "";
    function outils() {
      if (fini || !D) return; let h;
      if (voit) h = `<span class="ml-dit">Le mail fini, comme le recevrait ${esc(exempleDe("{{prenom}}", m.pour) || "une personne")}.</span><div class="segs ml-court2"><button type="button" data-t="voit:tout"${voit === "tout" ? ' class="on"' : ""}>Tout rempli</button><button type="button" data-t="voit:peu"${voit === "peu" ? ' class="on"' : ""}>Peu d'infos</button></div><button type="button" data-t="voit:">Revenir à l'écriture</button>`;
      else if (!sel && !txt) h = `<span class="ml-dit">Cliquer un texte pour l'écrire, un bloc pour le régler. Un « + » apparaît entre deux blocs pour en ajouter un.</span>`;
      else if (txt && txt.dans === "tete") h = `<span class="ml-dit">${txt.ch === "objet" ? "L'objet : ce qu'on lit en premier. Une quarantaine de signes se voient sur un téléphone." : "La ligne grise suit l'objet dans la boîte de réception : elle donne envie d'ouvrir."}</span><button type="button" data-t="var" title="Mettre une variable (prénom, date…)">{ } Variable</button>`;
      else {
        const x = etatTexte(), b = x.b, r = txt ? txt.r : 0, non = k => x.rang || reglable(b, k) ? "" : " disabled", on = v => v ? ' class="on"' : "", bt = (k, t, c, v, d) => `<button type="button" data-t="${k}" title="${t}"${on(v)}${d || ""}>${c}</button>`;
        if (!x.e) h = `<b class="ml-qui">${esc(nomDe(b))}</b><span class="ml-dit">${/^(image|galerie)$/.test(b.t) ? "Double-clic sur l'image pour en choisir une autre ; ses retouches sont à droite." : "Ses réglages sont à droite."}</span>` + (reglable(b, "fs") ? "" : "") + `<i></i>${alignements(b)}`;
        else h = `<button type="button" data-t="police" class="ml-tpol" title="Police"${non("f")}><span style="font-family:'${esc(x.pol)}'">${esc(x.pol || "Police")}</span></button><span class="ml-tfs"><button type="button" data-t="fs-" title="Plus petit"${non("fs")}>−</button><input type="text" inputmode="numeric" data-t="fs" value="${x.fs}" aria-label="Taille du texte"${non("fs")}><button type="button" data-t="fs+" title="Plus grand"${non("fs")}>+</button></span><i></i>`
          + bt("gras", "Gras (⌘B)", "<b>G</b>", x.gras, r || reglable(b, "g") ? "" : " disabled") + bt("ital", "Italique (⌘I)", "<em>I</em>", x.ital, r || reglable(b, "it") ? "" : " disabled") + bt("soul", "Souligné (⌘U)", "<u>S</u>", x.soul, r ? "" : " disabled") + bt("barre", "Barré", "<s>S</s>", x.barre, r ? "" : " disabled")
          + `<button type="button" data-t="coul" title="Couleur du texte"${non("c")}><span class="ml-a" style="border-color:${x.coul || "#888"}">A</span></button>` + bt("surl", "Surligner les mots choisis", T("surligne"), 0, x.rang ? "" : " disabled") + `<i></i>${alignements(b)}<i></i>`
          + bt("puces", "Liste à puces", T("puces"), x.puces, r === 2 ? "" : " disabled") + bt("nombres", "Liste numérotée", T("nombres"), x.nombres, r === 2 ? "" : " disabled") + bt("lien", "Lien (⌘K)", T("lien"), x.lien, r ? "" : " disabled") + bt("var", "Mettre une variable (prénom, date…)", "{ }", 0, txt ? "" : " disabled") + bt("net", "Enlever la mise en forme", T("net"), 0, r ? "" : " disabled");
      }
      if (h !== derniereBarre) { const a = Dd.activeElement, tape = a && a.dataset && a.dataset.t === "fs" && B.contains(a); if (tape) return; B.innerHTML = h; derniereBarre = h; B.querySelectorAll(".ml-tpol span").forEach(e => { if (!M.SURES.test(e.textContent)) Polices.dans(Dd, e.textContent); }); }
    }
    const alignements = b => b && !/^(espace|decoupe|code|agenda|infos|reponses)$/.test(b.t) ? [["left", "gauche", "À gauche"], ["center", "milieu", "Au milieu"], ["right", "droite", "À droite"]].map(([v, t, n]) => `<button type="button" data-t="al:${v}" title="${n}"${b.al === v ? ' class="on"' : ""}>${T(t)}</button>`).join("") : "";
    function applique(prop, val) {    // sur les mots choisis, sinon sur tout le bloc
      const b = bloc(sel), k = CLES[prop]; if (txt && txt.r && plage()) return style(prop, prop === "font-family" && val ? `'${val}'` : val); if (!b || !reglable(b, k)) return;
      edite(() => { if (val) b[k] = prop === "font-size" ? Math.round(parseFloat(val)) : val; else delete b[k]; }, "b:" + sel + k); if (txt) place(txt.lieu);
    }
    const GESTES_T = {
      gras: () => { const b = bloc(sel); if (txt && txt.r) return commande("bold"); edite(() => { if (etatTexte().gras) b.g = 400; else b.g = 700; }); }, ital: () => { const b = bloc(sel); if (txt && txt.r) return commande("italic"); edite(() => { if (b.t === "citation") { if (etatTexte().ital) b.it = 0; else delete b.it; } else if (b.it) delete b.it; else b.it = 1; }); },
      soul: () => commande("underline"), barre: () => commande("strikeThrough"), puces: () => faitListe("UL"), nombres: () => faitListe("OL"),
      net: () => { if (!txt) return; const b = bloc(sel); if (!plage()) { edite(() => { ["f", "fs", "fsm", "g", "lh", "ls", "maj", "it", "c", "doux"].forEach(k => delete b[k]); b.h = M.lave(String(b.h || "").replace(/<\/?(span|strong|em|u|s|sub|sup)\b[^>]*>/g, "")); }); const e = txt && champDe(txt.id, txt.ch); if (e) { lache(); rend(); entre(champDe(sel, "h") || e); place([0, 0]); } return; } commande("removeFormat"); },
      police: () => { const t = txt && txt.r && plage() ? { l: txt.lieu.slice(), id: txt.id, ch: txt.ch } : null, id = sel; fenetrePolices({ cible: { nom: t ? "les mots choisis" : `« ${nomDe(bloc(sel))} »`, hors: true, get actuelle() { return etatTexte().pol; }, get texte() { return (bloc(id) && extrait(bloc(id), m.pour)) || ""; }, met: f => { f = M.famille(f); if (fini || !bloc(id)) return; if (sel !== id) choisit(id); if (t) { const e = champDe(t.id, t.ch); if (!e) return; entre(e); txt.lieu = t.l; style("font-family", `'${f}'`); } else applique("font-family", f); } } }); },
      "fs-": () => taille(-1), "fs+": () => taille(1),
      coul: e => palette(e, "color", "Couleur du texte"), surl: e => palette(e, "background-color", "Surligner"),
      lien: e => { const x = etatTexte(); if (!txt) return; if (x.lien && !plage()) { const d = txt.el.ownerDocument, r = d.createRange(); r.selectNodeContents(x.lien); const s = Fs().getSelection(); s.removeAllRanges(); s.addRange(r); noteLieu(); } const l = txt.lieu.slice(), t = txt; lienBulle(e, x.lien ? x.lien.getAttribute("href") : "", v => { if (txt !== t) return; txt.lieu = l; if (!v) return commande("unlink"); if (l[0] === l[1]) { const a = txt.el.ownerDocument.createElement("a"); a.setAttribute("href", v); a.textContent = v.replace(/^mailto:|^https?:\/\//, ""); return insere(a); } place(l); txt.el.ownerDocument.execCommand("createLink", false, "https://ml.marque/"); txt.el.querySelectorAll('a[href="https://ml.marque/"]').forEach(a => { a.setAttribute("href", v); a.style.color = a_().lien; }); noteLieu(); ecris(1); outils(); }, !!x.lien); },
      var: e => menuVariables(e, v => insereVariable(v)),
    };
    const taille = d => { const x = etatTexte(), v = borne(Math.round((x.fs || 16) + d * ((x.fs || 16) >= 40 ? 2 : 1)), 8, 140); applique("font-size", v + "px"); };
    function palette(ancre, prop, titre) {
      const A = a_(), L = MR.teintes(), x = etatTexte(), b = EC.bulle(W, ancre, { cls: "ml-pal", html: `<h6>${titre}</h6><div class="ml-pals">${[{ v: "", h: "", nom: prop === "color" ? "Couleur d'origine" : "Sans" }].concat(prop === "color" ? [{ v: A.accent, h: A.accent, nom: "L'accent du mail" }] : [], L).map(c => `<button type="button" data-c="${esc(c.v)}" title="${esc(c.nom)}" style="${c.h ? "background:" + c.h : ""}" class="${c.h ? "" : "sans"}"></button>`).join("")}</div><label class="ml-autre">Une autre <input type="color" value="${x.coul || "#9781ff"}"></label>` });
      b.e.addEventListener("click", ev => { const c = ev.target.closest("[data-c]"); if (!c) return; b.ferme(); applique(prop, c.dataset.c); });
      b.e.querySelector("input").addEventListener("change", ev => { applique(prop, ev.target.value); });
    }
    B.addEventListener("mousedown", ev => { if (!ev.target.closest("input")) ev.preventDefault(); });      // la barre ne prend pas le curseur au texte
    B.addEventListener("click", ev => {
      const b = ev.target.closest("button[data-t]"); if (!b) return; const t = b.dataset.t;
      if (t.startsWith("voit:")) return montreRempli(t.slice(5)); if (t.startsWith("al:")) { const x = bloc(sel), v = t.slice(3); edite(() => { if (x.al === v) delete x.al; else x.al = v; }); if (txt) place(txt.lieu); return; }
      if (GESTES_T[t]) GESTES_T[t](b);
    });
    B.addEventListener("keydown", ev => { const i = ev.target; if (i.dataset.t !== "fs") return; if (ev.key === "Enter") { ev.preventDefault(); const v = parseFloat(i.value.replace(",", ".")); i.blur(); if (v > 0) applique("font-size", borne(v, 6, 200) + "px"); else outils(); } else if (/^Arrow(Up|Down)$/.test(ev.key)) { ev.preventDefault(); i.value = (parseFloat(i.value) || 16) + (ev.key === "ArrowUp" ? 1 : -1); } ev.stopPropagation(); });
    B.addEventListener("change", ev => { const i = ev.target, v = parseFloat(String(i.value).replace(",", ".")); if (i.dataset.t === "fs" && v > 0) applique("font-size", borne(v, 6, 200) + "px"); });

    /* ---------- les bulles : un lien, une variable ---------- */
    function lienBulle(ancre, v, suite, oter) {      // suite(adresse), ou suite("") pour l'enlever
      const pages = MR.pagesIci(), L = MM.variables(m.pour).filter(x => /^lien_/.test(x[0])), b = EC.bulle(W, ancre, { cls: "ml-lien", html: `<form><input type="text" value="${esc(v || "")}" placeholder="Une page, https://…, un e-mail, un téléphone" spellcheck="false"><button type="submit" class="fort">D'accord</button></form><div class="ml-choix"></div><footer><button type="button" data-f>Un fichier du site…</button>${oter ? `<button type="button" data-x class="danger">Enlever le lien</button>` : ""}</footer>` }), i = b.e.querySelector("input"), Z = b.e.querySelector(".ml-choix");
      const liste = tout => { const t = nu(tout ? "" : i.value).trim(), g = x => !t || nu(x[0] + " " + x[1]).includes(t); Z.innerHTML = (L.filter(g).length ? `<h6>Variables</h6>` + L.filter(g).map(x => `<button type="button" data-v="{{${x[0]}}}"><span>${esc(x[1])}</span></button>`).join("") : "") + (pages.filter(g).length ? `<h6>Pages du site</h6>` + pages.filter(g).map(x => `<button type="button" data-v="${esc(x[0])}"${x[0] === v ? ' class="on"' : ""}><span>${esc(x[1])}</span><small>${esc(x[0])}</small></button>`).join("") : "") || `<p class="petit">${M.adresse(i.value, { base: "https://x/" }) ? "Cette adresse convient." : "Cette adresse ne mène nulle part."}</p>`; b.situe(); };
      const fin = x => { b.ferme(); suite(x); }; liste(true); i.focus(); i.select();
      i.addEventListener("input", () => liste()); b.e.querySelector("form").addEventListener("submit", ev => { ev.preventDefault(); const t = i.value.trim(); if (t && !M.adresse(t, { base: "https://x/" })) { i.classList.add("mal"); return; } fin(t); });
      b.e.addEventListener("click", ev => { const x = ev.target.closest("[data-v]"); if (x) return fin(x.dataset.v); if (ev.target.closest("[data-x]")) return fin(""); if (ev.target.closest("[data-f]")) { b.ferme(); choisirFichier(src => suite(src)); } });
    }
    function menuVariables(ancre, suite) {
      const V = MM.variables(m.pour);
      EC.menu(W, ancre, [{ titre: m.pour === "resa" ? "D'après la réservation" : m.pour === "form" ? "D'après le formulaire" : "D'après la personne" }].concat(V.filter(v => !/^(champ|valeur|reponses)$/.test(v[0])).map(v => [v[1], () => suite(`{{${v[0]}}}`), { petit: String(exempleDe(`{{${v[0]}}}`, m.pour) || "").slice(0, 26) }]), "-", [["Une autre…", async () => { const n = await EC.question(W, { titre: "Une autre variable", texte: m.pour === "form" ? "Le nom d'un champ du formulaire, tel qu'il y est écrit." : "Son nom : la même colonne, ou le même champ, la remplira.", champ: "", ph: "par exemple : ville", ok: "Mettre" }); if (n) suite(`{{${n.replace(/[{}|]/g, "").trim()}}}`); }]]));
    }
    function reglePuce(p) {           // un clic sur une variable : ce qu'on met quand elle est vide, en changer, l'enlever
      const v = dedans(p.dataset.v), n = v.replace(/\|.*$/, "").trim(), rempl = /\|/.test(v) ? v.slice(v.indexOf("|") + 1) : "", r = p.getBoundingClientRect(), f = p.ownerDocument === D ? F.getBoundingClientRect() : { left: 0, top: 0 }, k = p.ownerDocument === D ? ech : 1, el = p.closest("[data-e]"); if (!el) return;
      if (/^[#/]/.test(v)) {          // une condition : elle va par deux, le début et la fin ; on dit ce qu'elle fait, et on l'enlève entière
        const pile_ = []; let paire = [p]; el.querySelectorAll(".ml-var").forEach(x => { const t = dedans(x.dataset.v); if (/^#/.test(t)) pile_.push(x); else if (/^\//.test(t) && pile_.length) { const y = pile_.pop(); if (x === p || y === p) paire = [y, x]; } });
        const debut = dedans(paire[0].dataset.v), dit_ = /^#chaque/i.test(debut) ? "Ce qui suit, jusqu'à « fin », s'écrit une fois par réponse." : /^#/.test(debut) ? `Ce qui suit, jusqu'à « fin », ne s'écrit ${/^#sinon/i.test(debut) ? "pas " : "que "}${nomVar(paire[0].dataset.v, m.pour).replace(/^sauf /, "")}.` : "La fin d'une condition dont le début n'est plus là.";
        const c = EC.bulle(W, { x: f.left + r.left * k, y: f.top + r.top * k, w: r.width * k, h: r.height * k }, { cls: "ml-vb", html: `<h6>${/^#chaque/i.test(debut) ? "Une fois par réponse" : "Une condition"}</h6><p class="petit">${esc(dit_)}</p><footer><button type="button" data-x class="danger">Enlever la condition, garder le texte</button></footer>` });
        c.e.querySelector("[data-x]").addEventListener("click", () => { c.ferme(); if (!p.isConnected) return; if (!txt || txt.el !== el) entre(el); paire.forEach(x => x.remove()); bords(el); ecris(); }); return;
      }
      const b = EC.bulle(W, { x: f.left + r.left * k, y: f.top + r.top * k, w: r.width * k, h: r.height * k }, { cls: "ml-vb", html: `<h6>${esc(nomVar(p.dataset.v, m.pour))}</h6><p class="petit">Chaque personne y lit la sienne. Exemple : ${esc(exempleDe(p.dataset.v, m.pour) || "vide")}.</p><label>Si elle est vide, écrire <input type="text" value="${esc(rempl)}" placeholder="rien" maxlength="60"></label><footer><button type="button" data-c>Changer…</button><button type="button" data-x class="danger">Enlever</button></footer>` });
      const change = nv => { if (!p.isConnected) return; if (!txt || txt.el !== el) entre(el); if (nv) { p.dataset.v = nv; p.textContent = nomVar(nv, m.pour); } else p.remove(); bords(el); ecris(); };
      b.e.querySelector("input").addEventListener("input", ev => change(`{{${n}${ev.target.value.trim() ? "|" + ev.target.value.replace(/[{}|]/g, "") : ""}}}`));
      b.e.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); b.ferme(); } });
      b.e.addEventListener("click", ev => { if (ev.target.closest("[data-x]")) { b.ferme(); change(""); } else if (ev.target.closest("[data-c]")) menuVariables(b.ancre, nv => change(nv)); });
    }

    /* ---------- l'objet et la ligne grise ---------- */
    function peintTete() { tete.querySelectorAll("[data-e]").forEach(e => { if (txt && txt.el === e) return; e.textContent = m[e.dataset.e] || ""; puces(e); }); tetePetits(); }
    function tetePetits() { const n = M.entites(m.objet || "").replace(VAR, v => exempleDe(v, m.pour)).length, s = tete.querySelector("small"); s.textContent = n ? String(n) : ""; s.title = `${n} signes`; s.classList.toggle("trop", n > 60); }

    /* ---------- les blocs : ajouter, déplacer, copier ---------- */
    const accepte = (z, t) => !(z.parent && M.trouve(m, z.parent) && contientColonnes(z.parent) && t.some(x => x === "colonnes"));      // pas de colonnes dans une colonne : elles seraient illisibles
    const contientColonnes = id => { for (let x = M.trouve(m, id); x; x = x.parent && M.trouve(m, x.parent.id)) if (x.b.t === "colonnes") return true; return false; };
    function milieu() {               // là où on regarde : entre les deux blocs les plus proches du milieu de la scène
      const y = (scn.scrollTop + scn.clientHeight / 2 - page.offsetTop) / ech; let i = m.b.length; m.b.some((b, j) => { const e = rangee(b.id); if (!e) return false; const z = boite(e); if (z.y + z.h / 2 > y) { i = j; return true; } return false; }); return { l: m.b, i };
    }
    function ajoute(blocs, ou, x) {
      if (voit) montreRempli(""); sors(); const la = sel && M.trouve(m, sel), p = ou || (la ? { l: la.l, i: la.i + 1, parent: la.parent && la.parent.id } : milieu());
      if (!ou && la && la.parent && !accepte({ parent: la.parent.id }, blocs.map(b => b.t))) { let y = la; while (y.parent) y = M.trouve(m, y.parent.id); p.l = m.b; p.i = y.i + 1; }
      if (p.l !== m.b) M.chaque(blocs, b => { delete b.pleine; });
      edite(() => p.l.splice(p.i, 0, ...blocs)); choisit(blocs[0].id); amene(blocs[0].id);
      const b = blocs[0], im = blocs.length === 1 && (b.t === "image" ? "im" : ""); if (im && !(b.im && b.im.src)) return choisitImage(b.id, im);
      if (blocs.length === 1 && !(x && x.sansTexte)) ecritDans(b.id, true);
    }
    function ecritDans(id, tout) {    // écrit dans le premier texte du bloc ; tout : ses mots d'exemple sont choisis, la frappe les remplace
      const r = rangee(id), e = r && [...r.querySelectorAll("[data-e]")].find(x => x.closest("[data-b]") === r); if (!e) { Fw && Fw.focus(); return; } entre(e); place(tout ? [0, 1e6] : [1e6, 1e6]);
    }
    function ote(id) { const x = M.trouve(m, id); if (!x) return; if (txt) lache(); const suivant = x.l[x.i + 1] || x.l[x.i - 1] || x.parent; edite(() => x.l.splice(x.i, 1)); choisit(suivant ? suivant.id : null); if (Fw) Fw.focus(); }
    function double(id) { const x = M.trouve(m, id); if (!x) return; sors(); const c = M.renumerote([M.copieDe(x.b)])[0]; edite(() => x.l.splice(x.i + 1, 0, c)); choisit(c.id); amene(c.id); }
    function bouge(id, d) { const x = M.trouve(m, id), j = x ? x.i + d : -1; if (!x || j < 0 || j >= x.l.length) return; if (txt) sors(); edite(() => { x.l.splice(x.i, 1); x.l.splice(j, 0, x.b); }); amene(id); }
    const copieBloc = id => { const b = bloc(id); if (!b) return ""; presse = { b: [M.copieDe(b)], texte: M.compile(Object.assign({}, MM.entier(m), { b: [b] }), MM.contexte(m)).texte || nomDe(b) }; return presse.texte; };
    function collePresse() { if (!presse) return; ajoute(M.renumerote(M.copieDe(presse.b)), null, { sansTexte: 1 }); }
    async function gardeMorceau(id) { const b = bloc(id); if (!b) return; const n = await EC.question(W, { titre: "Garder ce bloc", texte: "Il rejoint « Mes morceaux », à gauche, pour tous tes mails.", champ: extrait(b, m.pour).slice(0, 40) || nomDe(b), ok: "Garder" }); if (n && await MM.gardeBloc(n, b)) { onglet = "blocs"; gauche(); dit(`« ${n} » est dans « Mes morceaux ».`); } }

    /* ---------- les images ---------- */
    function choisitImage(id, ch) {
      const x = id ? bloc(id) : m.a; if (!x) return;
      choisirPhoto((src, media) => { const y = id ? bloc(id) : m.a; if (!y || fini) return; edite(() => { const im = Object.assign({ alt: "" }, MR.lis(y, ch)); im.src = src; im.alt = (media && media.f && media.f.alt) || MM.altDe(src); delete im.auto; delete im.fait; if (im.t) ["x", "y", "z"].forEach(k => delete im.t[k]); MR.pose(y, ch, im); }); });
    }
    async function importeFichiers(fs) {      // des images venues de l'ordinateur rejoignent les fichiers du site ; rend leurs adresses
      fs = [...fs].filter(f => /^image\//.test(f.type)); if (!fs.length) { dit("Ce fichier n'est pas une image."); return []; }
      if (!xpMedias.peut()) { dit("Pour ajouter une image de l'ordinateur, l'Atelier doit d'abord être relié à GitHub (Réglages)."); return []; }
      dit(fs.length > 1 ? "Les images arrivent…" : "L'image arrive…"); try { const r = await xpMedias.importe(fs.map(f => ({ fichier: f })), { suite: true }); return (r.par || []).filter(Boolean).map(n => "../" + n); } catch (e) { dit("L'image n'a pas pu être ajoutée : " + e.message); return []; }
    }

    /* ---------- glisser : un bloc du mail, un bloc neuf, une ligne du plan ---------- */
    let glissade = null;
    const versFenetre = (ev, d) => { if (d !== D) return [ev.clientX, ev.clientY]; const r = F.getBoundingClientRect(); return [r.left + ev.clientX * ech, r.top + ev.clientY * ech]; };
    function zones(exclus) {          // où l'on peut déposer : le mail, chaque colonne, chaque encadré
      const A = [...D.querySelectorAll("[data-z]")].map(e => { const [id, i] = e.dataset.z.split(":"), b = bloc(id); if (!b || exclus.some(x => x === id || dansBloc(x, id))) return null; const z = boite(e), r = boite(rangee(id)); return { parent: id, l: M.listesDe(b)[+i], x: z.x, w: z.w, y: b.t === "colonnes" && vue !== "tel" ? r.y : z.y, h: b.t === "colonnes" && vue !== "tel" ? r.h : z.h }; }).filter(Boolean);
      const L = D.documentElement.clientWidth, larg = Math.min(L, +MM.entier(m).a.larg || 600); return [{ parent: null, l: m.b, x: (L - larg) / 2, w: larg, y: -1e5, h: 2e5 }].concat(A);
    }
    const dansBloc = (x, id) => { const b = bloc(x); let r = false; if (b) M.listesDe(b).forEach(l => M.chaque(l, y => { if (y.id === id) r = true; })); return r; };
    function vise(X, Y, g) {          // X, Y : dans la fenêtre
      const s = scn.getBoundingClientRect(), f = F.getBoundingClientRect(); if (X < s.left - 6 || X > s.right + 6 || Y < s.top - 30 || Y > s.bottom + 30) return null;
      const x = (X - f.left) / ech, y = (Y - f.top) / ech, types = g.types, Z = zones(g.ids || []).filter((z, i) => !i || (accepte(z, types) && x >= z.x - 4 && x <= z.x + z.w + 4 && y >= z.y && y <= z.y + z.h)), z = Z[Z.length - 1];
      if (!z.parent && !types.includes("colonnes")) {                // au bord d'un bloc du mail : côte à côte
        const c = m.b.find(b => { const e = rangee(b.id); if (!e || (g.ids || []).includes(b.id)) return false; const q = boite(e); return y > q.y + 4 && y < q.y + q.h - 4 && x > q.x - 30 && x < q.x + q.w + 30; }), q = c && boite(rangee(c.id));
        if (c && !c.pleine && !/^(decoupe|espace|ligne|code)$/.test(c.t) && (c.t !== "colonnes" || c.c.length < 5) && g.types.length === 1 && !/^(decoupe|espace|code)$/.test(types[0])) { const e = Math.max(22, q.w * 0.09); if (x < q.x + e) return { cote: 0, id: c.id, x: q.x - 2, y: q.y, h: q.h }; if (x > q.x + q.w - e) return { cote: 1, id: c.id, x: q.x + q.w - 3, y: q.y, h: q.h }; }
      }
      const R_ = z.l.map(b => ({ b, r: rangee(b.id) })).filter(t => t.r).map(t => ({ b: t.b, q: boite(t.r) })), i = R_.findIndex(t => y < t.q.y + t.q.h / 2), k = i < 0 ? z.l.length : z.l.indexOf(R_[i].b), d = R_[i < 0 ? R_.length - 1 : i];
      return { l: z.l, i: k, parent: z.parent, x: z.x, w: z.w, y: d ? i < 0 ? d.q.y + d.q.h : d.q.y : z.y > -1e4 ? z.y + 4 : 40 };
    }
    function montreCible(c) { const l = K.querySelector(".l"); l.hidden = !c || c.plan; if (!c || c.plan) return; if (c.cote != null) pose_(l, { x: c.x, y: c.y, w: 5, h: c.h }); else pose_(l, { x: c.x, y: c.y - 2, w: c.w, h: 4 }); }
    function depose(c, g) {
      const blocs = g.blocs ? g.blocs() : g.ids.map(id => bloc(id)).filter(Boolean); if (!blocs.length) return;
      const avant = c.l && c.l.slice(c.i).find(b => !blocs.includes(b));
      if (g.ids && c.l && blocs.length === 1) { const la = M.trouve(m, g.ids[0]); if (la.l === c.l && (c.i === la.i || c.i === la.i + 1)) return; }
      edite(() => {
        if (g.ids) g.ids.forEach(id => { const x = M.trouve(m, id); if (x) x.l.splice(x.i, 1); });
        if (c.cote != null) {
          const x = M.trouve(m, c.id), b = x.b; M.chaque(blocs, y => { delete y.pleine; });
          if (b.t === "colonnes") { if (c.cote) b.c.push({ b: blocs }); else b.c.unshift({ b: blocs }); } else { const C = M.neuf("colonnes", { c: c.cote ? [{ b: [b] }, { b: blocs }] : [{ b: blocs }, { b: [b] }] }); x.l.splice(x.i, 1, C); }
        } else { if (c.l !== m.b) M.chaque(blocs, y => { delete y.pleine; }); c.l.splice(avant ? c.l.indexOf(avant) : c.l.length, 0, ...blocs); }
      });
      choisit(blocs[0].id); if (g.blocs) { amene(blocs[0].id); if (blocs.length === 1 && blocs[0].t === "image" && !blocs[0].im.src) choisitImage(blocs[0].id, "im"); }
    }
    function glisse(ev, g) {          // g : { ids | blocs(), types, nom, picto, clic(ev) } ; un appui sans bouger reste un clic
      const d = ev.target.ownerDocument, [X0, Y0] = versFenetre(ev, d), tous = [Dd, D], ecoute = (n, f, oui) => tous.forEach(x => x[oui ? "addEventListener" : "removeEventListener"](n, f, true)); let fant = null, c = null, ecran = null, minuteD = 0, dernier = [X0, Y0];
      const suis = () => { const [X, Y] = dernier, w = W.getBoundingClientRect(); fant.style.left = X - w.left + 12 + "px"; fant.style.top = Y - w.top + 8 + "px"; c = (g.plan && visePlan(X, Y, g)) || vise(X, Y, g); montreCible(c); montrePlan(c); };
      const defile = () => { const s = scn.getBoundingClientRect(), [X, Y] = dernier; if (X < s.left || X > s.right) return; const v = Y < s.top + 46 ? Y - s.top - 46 : Y > s.bottom - 46 ? Y - s.bottom + 46 : 0; if (v) { scn.scrollTop += borne(v, -40, 40) * 0.5; suis(); } };
      const part = () => { EC.apercuFin(); EC.ferme(W); sors(); glissade = g; fant = Dd.createElement("div"); fant.className = "ml-fant"; fant.innerHTML = `${g.picto || ""}<span>${esc(g.nom)}</span>`; W.appendChild(fant); if (d === Dd) { ecran = Dd.createElement("div"); ecran.className = "ml-ecran"; W.appendChild(ecran); } (g.ids || []).forEach(id => { const e = rangee(id); if (e) e.style.opacity = ".35"; }); calque(); minuteD = setInterval(defile, 30); };
      const bouge_ = e => { const l = versFenetre(e, e.currentTarget); if (!e.buttons && e.pointerType === "mouse") return fin({ type: "renonce" }); if (!glissade) { if (Math.hypot(l[0] - X0, l[1] - Y0) < 5) return; part(); } e.preventDefault(); dernier = l; suis(); };
      const fin = e => {
        ecoute("pointermove", bouge_); ecoute("pointerup", fin); ecoute("pointercancel", fin); ecoute("keydown", renonce); clearInterval(minuteD);
        if (!glissade) { if (e.type === "pointerup" && g.clic) g.clic(e); return; }
        glissade = null; fant.remove(); if (ecran) ecran.remove(); (g.ids || []).forEach(id => { const x = rangee(id); if (x) x.style.opacity = ""; }); montreCible(null); montrePlan(null);
        const mange = x => { x.preventDefault(); x.stopPropagation(); }; d.addEventListener("click", mange, { capture: true, once: true }); setTimeout(() => d.removeEventListener("click", mange, true), 0);
        if (c && e.type === "pointerup") depose(c, g); calque();
      };
      const renonce = e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fin({ type: "renonce" }); } };
      ecoute("pointermove", bouge_, 1); ecoute("pointerup", fin, 1); ecoute("pointercancel", fin, 1); ecoute("keydown", renonce, 1);
    }
    const tireBloc = (ev, id, clic) => { const b = bloc(id); if (b) glisse(ev, { ids: [id], types: [b.t], nom: nomDe(b), picto: EC.picto(b.t), clic }); };

    /* ---------- la souris et le clavier dans le mail ---------- */
    function appuie(ev) {
      EC.ferme(W); if (ev.target.closest && ev.target.closest("#ml-k")) return; if (voit) { ev.preventDefault(); return; }
      const td = ev.target.closest("[data-b]"), e = ev.target.closest("[data-e]"); if (ev.button) return;
      if (!td) { ev.preventDefault(); sors(); choisit(null); Fw.focus(); return; }
      const id = td.dataset.b; if (ev.target.closest(".ml-var")) { ev.preventDefault(); if (!e || !txt || txt.el !== e) { choisit(id); } return; }
      if (e && td.contains(e)) { if (txt && txt.el === e) return; const it = /^l\.(\d+)\./.exec(e.dataset.e); choisit(id, it ? { item: "l" + it[1] } : null); entre(champDe(id, e.dataset.e) || e); return; }      // le curseur se pose là où l'on a cliqué
      ev.preventDefault(); const im = ev.target.closest("[data-im]"), vide = ev.target.closest(".ml-vide"), ch = im ? im.dataset.im : ""; choisit(id, { im: ch }); Fw.focus(); tireBloc(ev, id, () => { if (vide) choisitImage(id, ch); });
    }
    function survole(ev) {
      if (glissade || voit || ev.buttons) return; if (ev.target.closest && ev.target.closest("#ml-k")) return;
      const td = ev.target.closest && ev.target.closest("[data-b]"), id = td ? td.dataset.b : null, x = ev.clientX, y = ev.clientY; let p = null;
      const Z = zones([]).filter((z, i) => !i || (x >= z.x && x <= z.x + z.w && y >= z.y - 6 && y <= z.y + z.h + 6)), z = Z[Z.length - 1];
      if (x > z.x - 20 && x < z.x + z.w + 20 && z.l.length) z.l.some((b, i) => { const e = rangee(b.id); if (!e) return false; const q = boite(e); for (const [v, j] of [[q.y, i], [q.y + q.h, i + 1]]) if (Math.abs(y - v) < 7) { p = { l: z.l, i: j, parent: z.parent, x: z.x, w: z.w, y: v }; return true; } return false; });
      if (id !== survolee || JSON.stringify(p && [p.i, p.y, p.parent]) !== JSON.stringify(plusIci && [plusIci.i, plusIci.y, plusIci.parent])) { survolee = id; plusIci = p; calque(); }
    }
    function gesteK(ev) {             // les boutons posés sur le mail
      const b = ev.target.closest("[data-o],.p button"); if (!b || b.disabled) return; const k = b.dataset.o;
      if (ev.type === "mousedown") { ev.preventDefault(); if (k === "tire" && !ev.button) tireBloc(ev, sel); return; }
      const r = b.getBoundingClientRect(), f = F.getBoundingClientRect(), ou = { x: f.left + r.left * ech, y: f.top + r.top * ech, w: r.width * ech, h: r.height * ech };
      if (!k) { const p = plusIci; return p && menuBlocs(ou, { l: p.l, i: p.i, parent: p.parent }); }
      if (k === "parent") { const x = M.trouve(m, sel); sors(); choisit(x.parent.id); } else if (k === "monte") bouge(sel, -1); else if (k === "descend") bouge(sel, 1); else if (k === "double") double(sel); else if (k === "ote") ote(sel);
      else if (k === "image") choisitImage(sel, imSel || (bloc(sel).t === "galerie" ? "l.0" : "im")); else if (k === "lien") { const id = sel, i = txt && /^l\.(\d+)/.exec(txt.ch), ch = `l.${i ? i[1] : 0}.u`; lienBulle(ou, MR.lis(bloc(id), ch), v => edite(() => MR.pose(bloc(id), ch, v))); }
    }
    function menuBlocs(ancre, ou) {   // un petit catalogue, là où l'on veut ajouter
      const b = EC.bulle(W, ancre, { cls: "ml-petit-cat", html: `<div class="ml-blocs">${FAMILLES.map(f => Object.keys(M.BLOCS).filter(t => M.BLOCS[t].fam === f && accepte(ou, [t])).map(t => `<button type="button" data-neuf="${t}">${EC.picto(t)}<span>${esc(M.BLOCS[t].nom)}</span></button>`).join("")).join("")}</div>` });
      b.e.addEventListener("click", ev => { const x = ev.target.closest("[data-neuf]"); if (!x) return; b.ferme(); ajoute([M.neuf(x.dataset.neuf)], ou); });
    }
    function contexte(ev) {           // clic droit
      if (voit) return; const td = ev.target.closest("[data-b]"); if (txt && txt.el.contains(ev.target)) return; ev.preventDefault(); if (!td) return; choisit(td.dataset.b); const id = sel, f = F.getBoundingClientRect(), x = M.trouve(m, id);
      EC.menu(W, { x: f.left + ev.clientX * ech, y: f.top + ev.clientY * ech }, [["Dupliquer", () => double(id), { petit: "⌘D" }], ["Copier", () => EC.copie(Dd, copieBloc(id)), { petit: "⌘C" }], ["Coller après", collePresse, { non: !presse, petit: "⌘V" }], "-", ["Monter", () => bouge(id, -1), { non: !x.i, petit: "⌘↑" }], ["Descendre", () => bouge(id, 1), { non: x.i >= x.l.length - 1, petit: "⌘↓" }], x.parent && ["Choisir ce qui le contient", () => choisit(x.parent.id)], "-", ["Garder dans « Mes morceaux »…", () => gardeMorceau(id)], "-", ["Supprimer", () => ote(id), { danger: 1, petit: "⌫" }]]);
    }
    const champsDuMail = () => [...tete.querySelectorAll("[data-e]")].concat([...D.querySelectorAll("[data-e]")]);
    function touche(ev) {
      if (ev.isComposing || ev.defaultPrevented) return; const k = ev.key, cmd = ev.metaKey || ev.ctrlKey, c = ev.target, caseT = /^(INPUT|TEXTAREA|SELECT)$/.test(c.tagName) && !/^(range|checkbox|color|button)$/.test(c.type || ""), fait = f => { ev.preventDefault(); ev.stopPropagation(); f(); };
      if (cmd && /^s$/i.test(k)) return fait(async () => { if (txt) ecris(); if (await tient() && o.ou === "site") enregistre(); });
      if (c.closest && c.closest(".ml-voile,.ml-bulle")) return;
      if (cmd && /^z$/i.test(k)) { if (caseT) return; return fait(() => annule(ev.shiftKey)); } if (cmd && /^y$/i.test(k) && !caseT) return fait(() => annule(true));
      if (caseT) { if (k === "Escape") fait(() => { c.blur(); W.focus({ preventScroll: true }); }); return; }
      if (voit) { if (k === "Escape") fait(() => montreRempli("")); return; }
      if (txt && txt.el.contains(c)) {
        if (k === "Escape") return fait(() => { const t = txt; sors(); if (t.dans === "mail") Fw.focus(); else W.focus({ preventScroll: true }); });
        if (k === "Tab") return fait(() => { const L = champsDuMail(), i = L.indexOf(txt.el) + (ev.shiftKey ? -1 : 1); if (!L[i]) return; const e = L[i], id = e.ownerDocument === D ? e.closest("[data-b]").dataset.b : null, ch = e.dataset.e; sors(); const n = id ? champDe(id, ch) : e; if (n) { entre(n); place([0, 1e6]); if (id) amene(id); } });
        const enListe = bloc(sel) && bloc(sel).t === "liste" && /^l\.\d+\.h$/.test(txt.ch); if (enListe && k === "Enter" && !ev.shiftKey && !cmd) return fait(coupeLigne);
        if (enListe && k === "Backspace" && !cmd && txt.lieu[1] === 0 && !/^l\.0\./.test(txt.ch)) return fait(colleLigne);
        if (k === "Enter" && txt.r < 2) return fait(() => { if (txt.r === 1 && !cmd) commande("insertLineBreak"); else { const t = txt; sors(); if (t.dans === "mail") Fw.focus(); } });
        if (cmd && /^k$/i.test(k) && txt.r) return fait(() => GESTES_T.lien(B.querySelector('[data-t="lien"]'))); if (cmd && /^d$/i.test(k)) return fait(() => double(sel));
        if (cmd && /^[bi]$/i.test(k) && txt.r) return fait(() => commande(/b/i.test(k) ? "bold" : "italic")); if (cmd && /^u$/i.test(k) && txt.r) return fait(() => commande("underline")); if (cmd && /^[biu]$/i.test(k)) return fait(() => {});
        if (k === "Backspace" && txt.dans === "mail" && bloc(sel) && bloc(sel).t === "texte" && !txt.el.textContent.replace(/[\u200b\s]/g, "") && !txt.el.querySelector(".ml-var,br+br")) return fait(() => ote(sel));
        if ((k === "Backspace" || k === "Delete") && !cmd && !ev.altKey) effacePuce(ev, k === "Backspace"); return;
      }
      if (!sel) { if (/^Arrow(Down|Up)$/.test(k) && m.b.length && c.ownerDocument === D) fait(() => { choisit(m.b[k === "ArrowDown" ? 0 : m.b.length - 1].id); amene(sel); }); return; }
      const x = M.trouve(m, sel); if (!x) return;
      if (k === "Escape") return fait(() => choisit(x.parent ? x.parent.id : null)); if (k === "Backspace" || k === "Delete") return fait(() => ote(sel)); if (cmd && /^d$/i.test(k)) return fait(() => double(sel)); if (k === "Enter") return fait(() => ecritDans(sel));
      if (/^Arrow(Up|Down)$/.test(k)) return fait(() => { const d = k === "ArrowUp" ? -1 : 1; if (cmd) return bouge(sel, d); const y = x.l[x.i + d] || x.parent; if (y) { choisit(y.id); amene(y.id); } });
    }
    function brancheMail() {
      D.addEventListener("mousedown", appuie); D.addEventListener("pointermove", survole); D.documentElement.addEventListener("mouseleave", () => { if (survolee || plusIci) { survolee = plusIci = null; calque(); } });
      D.addEventListener("click", ev => { if (ev.target.closest && ev.target.closest("a")) ev.preventDefault(); const p = ev.target.closest && ev.target.closest(".ml-var"); if (p && !voit) { const e = p.closest("[data-e]"), id = e.closest("[data-b]").dataset.b, i = [...e.querySelectorAll(".ml-var")].indexOf(p), n = champDe(id, e.dataset.e), y = n && n.querySelectorAll(".ml-var")[i]; if (y) reglePuce(y); } }, true);
      D.addEventListener("dblclick", ev => { const i = ev.target.closest("[data-im]"), td = ev.target.closest("[data-b]"); if (i && td && !voit) choisitImage(td.dataset.b, i.dataset.im || "im"); });
      D.addEventListener("contextmenu", contexte); D.addEventListener("keydown", touche); brancheTexte(D);
      K.addEventListener("mousedown", gesteK); K.addEventListener("click", gesteK);
      const cibleF = ev => { const e = ev.target.closest && ev.target.closest("[data-im]"), td = e && e.closest("[data-b]"); return td ? { remplace: [td.dataset.b, e.dataset.im] } : vise(...versFenetre(ev, D), { types: ["image"], ids: [] }); }, deFichier = ev => ev.dataTransfer && [...ev.dataTransfer.types].includes("Files");      // des images lâchées sur le mail
      D.addEventListener("dragover", ev => { if (!deFichier(ev) || voit) return; ev.preventDefault(); ev.dataTransfer.dropEffect = "copy"; const c = cibleF(ev), v = K.querySelector(".v"); v.hidden = !c || !c.remplace; if (c && c.remplace) { montreCible(null); pose_(v, boite(ev.target.closest("[data-im]"))); } else montreCible(c); });
      const net = () => { montreCible(null); K.querySelector(".v").hidden = true; }; D.addEventListener("dragleave", ev => { if (!ev.relatedTarget) net(); });
      D.addEventListener("drop", async ev => { if (!deFichier(ev) || voit) return; ev.preventDefault(); ev.stopPropagation(); net(); const c = cibleF(ev), l = await importeFichiers(ev.dataTransfer.files); recoitImages(l, c); });
    }
    function recoitImages(l, c) {
      if (!l.length || !c || fini) return; if (c.remplace) { const [id, ch] = c.remplace; return void edite(() => { const im = Object.assign({ alt: "" }, MR.lis(bloc(id), ch), { src: l[0], alt: "" }); delete im.auto; delete im.fait; MR.pose(bloc(id), ch, im); }); }
      depose(c, { types: ["image"], blocs: () => l.length > 2 ? [M.neuf("galerie", { l: l.map(src => ({ src, alt: "" })) })] : l.map(src => M.neuf("image", { im: { src, alt: "" } })) });
    }
    const suitChoix = ev => { const d = ev.currentTarget; if (fini) return; if (txt && txt.el.ownerDocument === d && choixTexte()) { noteLieu(); outils(); } };
    function brancheTexte(d) {        // ce qui est pareil pour l'objet et pour le mail
      (d.ownerDocument || d).addEventListener("selectionchange", suitChoix);
      d.addEventListener("input", ev => { if (!txt || txt.el !== ev.target) return; noteLieu(); if (txt.r !== 2 || !listeEnTapant(ev)) ecris(); });
      d.addEventListener("beforeinput", ev => { if (!txt || txt.el !== ev.target) return; if (/^history/.test(ev.inputType)) { ev.preventDefault(); annule(ev.inputType === "historyRedo"); } else if (!txt.r && /^format|insert(Paragraph|LineBreak|OrderedList|UnorderedList)/.test(ev.inputType)) ev.preventDefault(); });
      d.addEventListener("paste", ev => { if (txt && txt.el.contains(ev.target)) { ev.stopPropagation(); return colle(ev); } if (dansCase(ev.target) || voit) return; const c = ev.clipboardData, fs = [...c.files].filter(f => /^image\//.test(f.type)), t = c.getData("text/plain"); ev.preventDefault();
        if (presse && (!t || t === presse.texte)) return collePresse(); if (fs.length) { const la = sel && M.trouve(m, sel), p = la ? { l: la.l, i: la.i + 1 } : milieu(); return void importeFichiers(fs).then(l => recoitImages(l, p)); } const h = c.getData("text/html"); if (h || t) ajoute([M.neuf("texte", { h: (h ? M.lave(h.replace(/^[\s\S]*<!--StartFragment-->|<!--EndFragment-->[\s\S]*$/g, "")) : esc(t).replace(/\r?\n/g, "<br>")).replace(/<\/?span\b[^>]*>/g, "") })], null, { sansTexte: 1 }); });
      const copie = ev => { if (txt && txt.el.contains(ev.target)) { const s = choixTexte(); if (!s || s.isCollapsed) return; const z = Dd.createElement("div"); z.appendChild(s.getRangeAt(0).cloneContents()); z.querySelectorAll(".ml-var").forEach(v => v.replaceWith(v.dataset.v)); ev.preventDefault(); ev.clipboardData.setData("text/html", `<div data-ml-mail>${M.lave(z.innerHTML)}</div>`); ev.clipboardData.setData("text/plain", M.enTexte(z.innerHTML, {})); if (ev.type === "cut") { txt.el.ownerDocument.execCommand("delete"); noteLieu(); ecris(); } return; }
        if (dansCase(ev.target) || !sel || voit) return; ev.preventDefault(); ev.clipboardData.setData("text/plain", copieBloc(sel)); if (ev.type === "cut") ote(sel); };
      d.addEventListener("copy", copie); d.addEventListener("cut", copie);
    }
    const dansCase = e => !!(e && e.closest && e.closest("input,textarea,select,.ml-voile"));

    /* ---------- à gauche : ajouter, ou le plan ---------- */
    const avecAllure = (b, plus) => ({ pour: m.pour, objet: "", avant: "", a: Object.assign({}, m.a, { haut: 16, bas: 16, hautc: 16, basc: 16 }, plus), b });
    const enVrai = blocs => { const x = avecAllure(M.copieDe(blocs)); MM.poseImages(x); return x; };
    function gauche() {
      W.querySelectorAll("[data-onglet]").forEach(b => b.classList.toggle("on", b.dataset.onglet === onglet)); if (onglet === "plan") return plan(true);
      const t = nu(mots).trim(), g = (n, k) => !t || nu(n + " " + (k || "")).includes(t), MOTS = { bouton: "lien appel", agenda: "date dates spectacle", billet: "ticket reservation", avis: "attention info", citation: "presse", espace: "vide marge", decoupe: "penche vague separation", ligne: "trait separation", boite: "cadre fond", code: "html", reseaux: "instagram facebook youtube", image: "photo video", colonnes: "cote", reponses: "formulaire champs" };
      const fams = FAMILLES.map(f => [f, Object.keys(M.BLOCS).filter(x => M.BLOCS[x].fam === f && (x !== "reponses" || m.pour === "form" || t) && g(M.BLOCS[x].nom + " " + f, MOTS[x]))]).filter(x => x[1].length), mor = MM.MORCEAUX.filter(x => g(x.nom, "morceau")), mie = MM.blocs().filter(x => g(x.nom));
      G.innerHTML = `<input type="search" placeholder="Chercher un bloc…" value="${esc(mots)}" data-cherche>${fams.map(([f, l]) => `<h5>${f}</h5><div class="ml-blocs">${l.map(x => `<button type="button" data-neuf="${x}">${EC.picto(x)}<span>${esc(M.BLOCS[x].nom)}</span></button>`).join("")}</div>`).join("")}${mie.length ? `<h5>Mes morceaux</h5><div class="ml-morceaux">${mie.map(x => `<button type="button" data-mien="${esc(x.id)}"><i></i><span>${esc(x.nom)}</span></button>`).join("")}</div>` : ""}${mor.length ? `<h5>Tout faits</h5><div class="ml-morceaux">${mor.map(x => `<button type="button" data-morceau="${x.id}"><i></i><span>${esc(x.nom)}</span></button>`).join("")}</div>` : ""}${fams.length + mor.length + mie.length ? "" : `<p class="petit">Rien ne correspond à « ${esc(mots)} ».</p>`}`;
      morceauxSuivent(true);
    }
    const blocsDe = e => e.dataset.neuf ? [M.neuf(e.dataset.neuf)] : e.dataset.mien ? M.renumerote(M.copieDe((MM.blocs().find(x => x.id === e.dataset.mien) || { b: [] }).b)) : (() => { const x = { b: MM.MORCEAUX.find(y => y.id === e.dataset.morceau).fait(MM.identite()) }; MM.poseImages(x); return x.b; })();
    let allureVue = "";
    function morceauxSuivent(tout) {  // leurs vignettes prennent l'allure du mail
      const s = JSON.stringify(m.a) + m.pour; if (!tout && s === allureVue) return; allureVue = s; G.querySelectorAll("[data-morceau],[data-mien]").forEach(e => EC.vignette(e.firstChild, enVrai(e.__b = e.__b || blocsDe(e)), { larg: 620 }));
    }
    G.addEventListener("input", ev => { if (ev.target.dataset.cherche != null) { mots = ev.target.value; gauche(); const i = G.querySelector("[data-cherche]"); i.focus(); i.setSelectionRange(mots.length, mots.length); } });
    G.addEventListener("mousedown", ev => {
      const e = ev.target.closest("[data-neuf],[data-morceau],[data-mien]"); if (!e || ev.button) return; ev.preventDefault(); const nom = e.querySelector("span").textContent, B_ = blocsDe(e);
      glisse(ev, { blocs: () => M.renumerote(B_), types: B_.map(b => b.t), nom, picto: e.dataset.neuf ? EC.picto(e.dataset.neuf) : "", clic: () => { EC.apercuFin(); ajoute(M.renumerote(B_)); } });
    });
    G.addEventListener("click", ev => { const e = ev.target.closest("[data-neuf],[data-morceau],[data-mien]"); if (e && !ev.detail) ajoute(blocsDe(e)); });      // au clavier
    G.addEventListener("mouseover", ev => { const e = ev.target.closest("[data-neuf],[data-morceau],[data-mien]"); if (!e || e.contains(ev.relatedTarget) || glissade) return; EC.apercu(W, e, enVrai(e.__b = e.__b || blocsDe(e)), { mot: "Un clic l'ajoute, ou le glisser dans le mail." }); });
    G.addEventListener("mouseout", ev => { const e = ev.target.closest("[data-neuf],[data-morceau],[data-mien]"); if (e && !e.contains(ev.relatedTarget)) EC.apercuFin(); });
    G.addEventListener("contextmenu", ev => { const e = ev.target.closest("[data-mien]"); if (!e) return; ev.preventDefault(); EC.apercuFin(); const id = e.dataset.mien, x = MM.blocs().find(y => y.id === id); EC.menu(W, { x: ev.clientX, y: ev.clientY }, [["Renommer…", async () => { const n = await EC.question(W, { titre: "Renommer ce morceau", champ: x.nom, ok: "Renommer" }); if (n) { await MM.renommeBloc(id, n); gauche(); } }], ["Retirer de « Mes morceaux »", async () => { await MM.retireBloc(id); gauche(); dit(`« ${x.nom} » n'est plus dans « Mes morceaux ».`, { fait: async () => { await MM.gardeBloc(x.nom, x.b); gauche(); } }); }, { danger: 1 }]]); });

    function plan(neuf) {             // tous les blocs, l'un sous l'autre : un clic en choisit un, le glisser le déplace
      if (onglet !== "plan") return; const rang = (b, p) => `<div class="ml-pl${b.id === sel ? " on" : ""}" data-id="${b.id}" style="--p:${p}">${EC.picto(b.t)}<span><b>${esc(nomDe(b))}</b> ${esc(extrait(b, m.pour))}</span>${b.si && b.si.v ? `<small title="Se montre seulement si…">si</small>` : ""}${b.sansm || b.sansd ? `<small>${b.sansm ? "ordi" : "tél."}</small>` : ""}<button type="button" data-x title="Supprimer">✕</button></div>`
        + (b.t === "colonnes" ? b.c.map((c, i) => `<div class="ml-pz" data-z="${b.id}:${i}" style="--p:${p + 1}">Colonne ${i + 1}${c.b.length ? "" : " (vide)"}</div>${c.b.map(x => rang(x, p + 2)).join("")}`).join("") : b.t === "boite" ? (b.b.length ? "" : `<div class="ml-pz" data-z="${b.id}:0" style="--p:${p + 1}">Vide</div>`) + b.b.map(x => rang(x, p + 1)).join("") : "");
      const y = G.scrollTop; G.innerHTML = `<div class="ml-plan"><div class="ml-pl tout${sel ? "" : " on"}" data-id="">${T("envoi")}<span><b>Tout le mail</b></span></div>${m.b.map(b => rang(b, 0)).join("") || `<p class="petit">Ce mail est vide : « Ajouter » pour y mettre un premier bloc.</p>`}</div>`; if (!neuf) G.scrollTop = y;
    }
    G.addEventListener("mousedown", ev => { const l = ev.target.closest(".ml-pl"); if (!l || ev.button || ev.target.closest("button")) return; ev.preventDefault(); const id = l.dataset.id; if (!id) { sors(); return choisit(null); } const b = bloc(id); glisse(ev, { ids: [id], types: [b.t], nom: nomDe(b), picto: EC.picto(b.t), plan: 1, clic: () => { sors(); choisit(id); amene(id); } }); });
    G.addEventListener("click", ev => { const x = ev.target.closest(".ml-pl [data-x]"); if (x) ote(x.closest(".ml-pl").dataset.id); });
    function visePlan(X, Y, g) {      // entre deux lignes du plan
      const r = G.getBoundingClientRect(); if (onglet !== "plan" || X < r.left || X > r.right || Y < r.top || Y > r.bottom) return null; const e = [...G.querySelectorAll(".ml-pl[data-id]:not(.tout),.ml-pz")].find(x => { const b = x.getBoundingClientRect(); return Y >= b.top && Y < b.bottom; });
      const c = (l, i, parent, x, sous) => l && accepte({ parent }, g.types) && !(parent && g.ids.some(y => y === parent || dansBloc(y, parent))) ? { l, i, parent, plan: x, sous } : null;
      if (!e) return c(m.b, m.b.length, null, G.querySelector(".ml-pl:last-of-type"), 1); if (e.dataset.z) { const [id, i] = e.dataset.z.split(":"); return c(M.listesDe(bloc(id))[+i], 0, id, e, 1); }
      const x = M.trouve(m, e.dataset.id), b = e.getBoundingClientRect(), bas = Y > b.top + b.height / 2; return x && c(x.l, x.i + (bas ? 1 : 0), x.parent && x.parent.id, e, bas);
    }
    function montrePlan(c) { G.querySelectorAll(".vise,.vise-bas").forEach(e => e.classList.remove("vise", "vise-bas")); if (c && c.plan) c.plan.classList.add(c.sous ? "vise-bas" : "vise"); }

    /* ---------- à droite : les réglages ---------- */
    const cible = () => sel ? bloc(sel) : m.a;
    function volet() {
      if (fini) return; const b = bloc(sel), x = b && M.trouve(m, sel);
      RT.innerHTML = b ? `<b>${esc(nomDe(b))}</b>${x.parent ? `<button type="button" data-h="parent" title="Choisir ce qui le contient">${T("parent")}${esc(nomDe(x.parent))}</button>` : ""}<span></span><button type="button" data-h="garder" title="Garder dans « Mes morceaux »">${T("etoile")}</button><button type="button" data-h="double" title="Dupliquer (⌘D)">${T("double")}</button><button type="button" data-h="ote" title="Supprimer (⌫)">${T("corbeille")}</button><button type="button" data-h="tout" class="ml-tout">Tout le mail</button>` : `<b>Tout le mail</b><span></span>`;
      FM.hidden = !!b; if (!b) fiche(); MR.dessine(P, m, b, !!x && !x.parent);
    }
    function fiche() {                // le mail entier : ce à quoi il sert, et comment il arrive
      if (sel) return; const E = v => M.entites(String(v || "")).replace(VAR, x => exempleDe(x, m.pour)), de = MM.identite().nom || "Le nom du site", h = `<div class="rang"><label>Il sert à</label><div class="duo"><select data-pour>${Object.entries(MM.POURS).map(([k, n]) => `<option value="${k}"${(m.pour || "libre") === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></div></div><div class="ml-recu" title="Comme dans une boîte de réception"><i>${esc((de[0] || "M").toUpperCase())}</i><div><b>${esc(de)}</b><small>14:32</small><p>${esc(E(m.objet) || "(sans objet)")}</p><em>${esc(E(m.avant) || extraitMail())}</em></div></div>`;
      if (FM.__h !== h) { FM.innerHTML = h; FM.__h = h; }
    }
    const extraitMail = () => { let t = ""; M.chaque(m.b, b => { if (t.length < 90 && b.h && b.t !== "code") t += M.enTexte(b.h, {}) + " "; }); return t.replace(VAR, v => exempleDe(v, m.pour)).slice(0, 120); };
    function voletPaire() {           // le changement vient du volet : ses cases restent, celles qui vont par deux se suivent
      const y = cible(), act = Dd.activeElement; P.querySelectorAll('input[type=range][data-k],input[type=number][data-k]').forEach(i => { if (i === act) return; const v = MR.lis(y, i.dataset.k); if (i.type === "number") { const t = v == null ? "" : String(v); if (i.value !== t) i.value = t; } else { const n = P.querySelector(`input[type=number][data-k="${i.dataset.k}"]`), t = v == null || v === "" ? (n && n.placeholder) || i.min : v; if (+i.value !== +t) { if (+t > +i.max) i.max = t; i.value = t; } } });
      P.querySelectorAll("[data-scene]").forEach(s => { const im = MR.lis(y, s.dataset.scene); if (im && im.src) MailsPhoto.rafraichit(s, im, MR.X()); });
    }
    const regle = (k, v, groupe, x) => { const y = cible(); return edite(() => MR.pose(y, k, v), groupe, x); };
    const definition = k => { const b = bloc(sel), L = b ? (MR.REGLAGES[b.t] || []) : []; for (const g of L) for (const r of g[1]) if (r.k === k && r.neuf) return r; return null; };
    let bas = false; Dd.addEventListener("pointerdown", appuieVolet, true); Dd.addEventListener("pointerup", leveVolet, true);
    function appuieVolet() { bas = true; } function leveVolet() { bas = false; }
    function tantot() { setTimeout(function essaie() { if (fini) return; if (bas) return void setTimeout(essaie, 60); volet(); }, 60); }      // redessiner le volet après le clic en cours, jamais pendant : il perdrait le bouton sous la souris
    P.addEventListener("input", ev => {
      const i = ev.target, k = i.dataset.k, s = i.dataset.s || (i.type === "range" ? "num" : ""), g = "r:" + sel + k; if (!k) return;
      if (s === "num") regle(k, i.value === "" ? undefined : +i.value, g, { volet: 1 }); else if (s === "coul") { i.classList.remove("auto"); regle(k, i.value, g, { volet: 1 }); } else if (s === "mot") regle(k, i.value, g, { volet: 1 });
      else if (s === "riche") regle(k, esc(i.value).replace(/\r?\n/g, "<br>"), g, { volet: 1 }); else if (s === "brut") regle(k, i.value, g, { volet: 1 });
    });
    P.addEventListener("change", ev => {
      const i = ev.target, k = i.dataset.k, s = i.dataset.s, y = cible();
      if (s === "coul") return tantot(); if (s === "choix" || s === "choixn") { regle(k, i.value === "" ? undefined : s === "choixn" ? +i.value : i.value); return; }
      if (s === "coche") { const v = i.dataset.v != null ? JSON.parse(i.dataset.v) : 1; if (v === "") edite(() => { if (i.checked) y[k] = ""; else delete y[k]; }); else regle(k, i.checked ? v : undefined); return; }
      if (i.dataset.lien != null) { const v = i.value, c = i.dataset.lien; i.value = ""; if (v === "@fichier") choisirFichier(src => { if (!fini) regle(c, src); }); else if (v) regle(c, v); return; }
      if (i.dataset.jour != null || i.dataset.heure != null) { const c = i.dataset.jour != null ? i.dataset.jour : i.dataset.heure, r = i.closest(".rang"), j = r.querySelector("[data-jour]").value, h = r.querySelector("[data-heure]").value; if (j) regle(c, j + (h ? "T" + h : "")); return; }
      if (i.dataset.variableDate != null) { const c = i.dataset.variableDate; regle(c, i.checked ? undefined : new Date(Date.now() + 2592e6).toISOString().slice(0, 10) + "T20:00"); return; }
      if (i.dataset.siOp != null) { edite(() => { const t = y.si || (y.si = {}); delete t.op; delete t.non; if (i.value === "!") { t.non = 1; delete t.x; } else if (i.value) t.op = i.value; else delete t.x; }); return; }
      if (i.dataset.coupe != null) { const c = i.value ? i.value.split(",").map(Number) : null; regle(i.dataset.coupe + ".t.c", c && c.some(Boolean) ? c : undefined); return; }
    });
    P.addEventListener("click", ev => {
      const e = ev.target.closest("button,i[data-teinte]"); if (!e) return; const d = e.dataset, y = cible(), ch = (c, n) => c.split(".").slice(0, n).join(".");
      if (d.seg != null) { const k = d.seg; if (k === "__ou") return void edite(() => { delete y.sansm; delete y.sansd; if (d.v === "d") y.sansm = 1; if (d.v === "m") y.sansd = 1; }); const actif = e.classList.contains("on"), v = actif && d.retire != null ? "" : d.nul != null && d.v !== "" ? +d.v : d.v; return void (d.nul == null && /^-?\d+$/.test(v) && /^(n)$/.test(k) ? regle(k, +v) : regle(k, v)); }
      if (d.teinte != null) return void regle(d.pour, d.teinte); if (d.vide != null) return void edite(() => { MR.pose(y, d.vide, undefined); }); if (d.sans != null) return void regle(d.sans, MR.lis(y, d.sans) === "-" ? undefined : "-");
      if (d.police != null) { const k = d.police, id = sel; return void fenetrePolices({ cible: { nom: `« ${d.nom || "ce texte"} »${id ? "" : " (tout le mail)"}`, hors: true, get actuelle() { const z = id ? bloc(id) : m.a; return M.famille(MR.lis(z || {}, k) || a_()[k === "f" ? "pol" : k] || a_().pol); }, met: f => { const z = id ? bloc(id) : m.a; if (z && !fini) edite(() => MR.pose(z, k, M.famille(f))); } } }); }
      if (d.variable != null) { const i = e.parentElement.querySelector("input[type=text]"); return void menuVariables(e, v => { const a = i.selectionStart != null ? i.selectionStart : i.value.length, b = i.selectionEnd != null ? i.selectionEnd : a; i.value = i.value.slice(0, a) + v + i.value.slice(b); regle(d.variable, i.value, null, { volet: 1 }); i.focus(); i.setSelectionRange(a + v.length, a + v.length); }); }
      if (d.plus != null) { const r = definition(d.plus); if (!r) return; const L = MR.lis(y, d.plus) || []; MR.ouverts.add(d.plus + L.length); return void edite(() => MR.pose(y, d.plus, L.concat([r.neuf()]))); }
      if (d.ote != null) { ev.preventDefault(); const c = d.ote.split("."), i = +c.pop(), L = MR.lis(y, c.join(".")); return void edite(() => { L.splice(i, 1); }); }
      if (d.monte != null || d.descend != null) { ev.preventDefault(); const c = (d.monte || d.descend).split("."), i = +c.pop(), j = i + (d.monte != null ? -1 : 1), k = c.join("."), L = MR.lis(y, k); if (j < 0 || j >= L.length) return; const a = MR.ouverts.has(k + i), b = MR.ouverts.has(k + j); [[i, b], [j, a]].forEach(([n, v]) => v ? MR.ouverts.add(k + n) : MR.ouverts.delete(k + n)); return void edite(() => { const t = L[i]; L[i] = L[j]; L[j] = t; }); }
      if (d.plusImages != null) return void choisirPhoto((srcs, ms) => { if (fini) return; const k = d.plusImages, L = (MR.lis(y, k) || []).filter(x => x.src); edite(() => MR.pose(y, k, L.concat(srcs.map((src, i) => ({ src, alt: (ms[i] && ms[i].f && ms[i].f.alt) || MM.altDe(src) }))))); }, true);
      if (d.ncol != null) return void edite(() => { const n = +d.ncol, C = y.c; while (C.length < n) C.push({ b: [] }); while (C.length > n) { const x = C.pop(); C[C.length - 1].b.push(...x.b); } });
      if (d.larges != null) return void edite(() => d.larges.split(",").forEach((v, i) => { if (+v === 1 && d.larges.split(",").every(w => +w === 1)) delete y.c[i].w; else y.c[i].w = +v; }));
      if (d.agenda != null) return void prendsDates(y); if (d.allure != null) return changeAllure(d.allure);
      if (d.geste === "cadre") return void edite(() => { y.cadre = { bo: 2, bc: a_().accent, px: 20, py: 16, ra: 8 }; }); if (d.geste === "sans-cadre") return void edite(() => { delete y.cadre; }); if (d.geste === "allure-nette") return void edite(() => { m.a = { pr: m.a.pr || "site" }; });
      if (d.choisir != null) return choisitImage(sel, d.choisir);
      if (d.oteImage != null) { const c = d.oteImage.split("."); return void edite(() => { if (c[0] === "l") y.l.splice(+c[1], 1); else if (y.t === "image") y.im = { src: "", alt: "" }; else MR.pose(y, d.oteImage, undefined); }); }
      if (d.garder != null) return void regle(d.garder + ".auto", undefined); if (d.sansRetouche != null) return void regle(d.sansRetouche + ".t", undefined);
    });
    P.addEventListener("toggle", ev => { if (ev.target.matches && ev.target.matches(".ml-grp,.ml-it")) MR.retiens(ev.target); }, true);
    async function prendsDates(y) { try { const auj = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), l = ((await agendaDates()) || []).filter(x => /^\d{4}-/.test(x.d) && (x.d2 || x.d) >= auj && !x.cache && !/^(annule|reporte)$/.test(x.etat || "")).slice(0, 12).map(x => ({ iso: x.d + (x.h ? "T" + x.h : ""), t: x.t || "", ou: [x.lieu, x.ville].filter(Boolean).join(", "), u: x.href || "index.html" })); if (!l.length) return dit("Aucune date à venir dans l'agenda du site."); edite(() => { y.l = l; }); } catch (e) { dit("L'agenda du site ne répond pas : " + e.message); } }
    function changeAllure(pr) { const perdu = Object.keys(m.a).some(k => k !== "pr"); if (!edite(() => { m.a = { pr }; })) return; if (perdu) dit("Les couleurs et les tailles réglées à la main sont parties avec l'ancienne allure.", { fait: () => annule(), geste: "Les reprendre" }); }
    /* la scène d'une image : glisser choisit ce qu'on voit, tirer un coin la coupe de travers */
    P.addEventListener("pointerdown", ev => {
      const s = ev.target.closest("[data-scene]"); if (!s || ev.button) return; ev.preventDefault(); const k = s.dataset.scene, im = MR.lis(cible(), k); if (!im) return; const r = s.getBoundingClientRect(), c = ev.target.dataset.coin, x0 = ev.clientX, y0 = ev.clientY, t = im.t || {}, d0 = { x: t.x != null ? +t.x : 50, y: t.y != null ? +t.y : 50, z: (t.z || 100) / 100, c: Array.isArray(t.c) ? t.c.slice() : [0, 0, 0, 0] }, g = "s:" + sel + k + Date.now();
      const va = e => { if (c != null) { const p = (e.clientY - r.top) / r.height * 100, n = d0.c.slice(); n[+c] = Math.round(borne(+c < 2 ? p : 100 - p, 0, 60)); regle(k + ".t.c", n.some(Boolean) ? n : undefined, g, { volet: 1 }); } else { const f = 100 / Math.max(0.35, d0.z - 0.65); edite(() => { MR.pose(cible(), k + ".t.x", Math.round(borne(d0.x - (e.clientX - x0) / r.width * f, 0, 100))); MR.pose(cible(), k + ".t.y", Math.round(borne(d0.y - (e.clientY - y0) / r.height * f, 0, 100))); }, g, { volet: 1 }); } };
      const fin = () => { Dd.removeEventListener("pointermove", va, true); Dd.removeEventListener("pointerup", fin, true); Dd.removeEventListener("pointercancel", fin, true); s.classList.remove("tenu"); }; s.classList.add("tenu"); Dd.addEventListener("pointermove", va, true); Dd.addEventListener("pointerup", fin, true); Dd.addEventListener("pointercancel", fin, true);
    });
    P.addEventListener("dragover", ev => { const z = ev.target.closest(".ml-photo"); if (z && [...ev.dataTransfer.types].includes("Files")) { ev.preventDefault(); z.classList.add("vise"); } }); P.addEventListener("dragleave", ev => { const z = ev.target.closest(".ml-photo"); if (z && !z.contains(ev.relatedTarget)) z.classList.remove("vise"); });
    P.addEventListener("drop", async ev => { const z = ev.target.closest(".ml-photo"); if (!z || !ev.dataTransfer.files.length) return; ev.preventDefault(); z.classList.remove("vise"); const id = sel, ch = z.dataset.photo, l = await importeFichiers(ev.dataTransfer.files); recoitImages(l, { remplace: [id, ch] }); });
    FM.addEventListener("change", ev => { if (ev.target.dataset.pour != null) { edite(() => { m.pour = ev.target.value; }); gauche(); } });
    RT.addEventListener("click", ev => { const b = ev.target.closest("[data-h]"); if (!b) return; const k = b.dataset.h; if (k === "parent") { const x = M.trouve(m, sel); sors(); choisit(x.parent.id); } else if (k === "double") double(sel); else if (k === "ote") ote(sel); else if (k === "garder") gardeMorceau(sel); else { sors(); choisit(null); } });

    /* ---------- en haut ---------- */
    let verifie = [], minuteV = 0;
    const verifs = () => { clearTimeout(minuteV); minuteV = setTimeout(() => { if (fini) return; verifie = MM.controle(m); const n = new Set(verifie.map(x => x.m)).size, mal = verifie.filter(x => x.g === "mal").length, b = q('[data-a="verifs"]'); b.textContent = n ? `${n} à voir` : "✓ Tout va bien"; b.classList.toggle("mal", mal > 0); b.title = n ? "Ce qui peut gêner, avant d'envoyer" : "Rien à signaler"; }, 250); };
    function montreVerifs(ancre) {
      verifie = MM.controle(m); const G_ = new Map(); verifie.forEach(x => { const g = G_.get(x.m) || { g: x.g, m: x.m, l: [], i: 0 }; if (x.b) g.l.push(x.b); G_.set(x.m, g); });      // le même avis pour trois images : une ligne, et un clic de plus mène à la suivante
      const l = [...G_.values()].sort((a, b) => (a.g === "mal" ? 0 : 1) - (b.g === "mal" ? 0 : 1)), b = EC.bulle(W, ancre, { cls: "ml-vl", droite: 1, html: l.length ? l.map((x, i) => `<button type="button" data-i="${i}" class="${x.g}"${x.l.length ? "" : " disabled"}>${esc(x.m)}${x.l.length > 1 ? ` <small>${x.l.length} fois</small>` : ""}</button>`).join("") : `<p>Rien à signaler : l'objet, les liens, les images et le poids du mail vont bien.</p>` });
      b.e.addEventListener("click", ev => { const x = ev.target.closest("[data-i]"); if (!x) return; const v = l[+x.dataset.i], id = v.l[v.i++ % v.l.length]; if (v.l.length < 2) b.ferme(); if (id && bloc(id)) { sors(); choisit(id); amene(id); } });
    }
    function montreRempli(v) { sors(); voit = v; q('[data-a="voir"]').classList.toggle("on", !!v); W.classList.toggle("fini", !!v); rend(); outils(); }
    const vues_ = () => { W.querySelectorAll("[data-vue]").forEach(b => b.classList.toggle("on", b.dataset.vue === vue)); q('[data-a="soir"]').classList.toggle("on", soir); };
    async function compileEnLigne() { const manque = []; let c = MM.compile(m, { manque }); if (manque.length) { const x = await MI.range(manque); if (x.length) dit(x[0]); c = MM.compile(m, {}); } return c; }
    const HAUT = {
      retour: async () => { if (txt) sors(); await tient(); if (o.retour) o.retour(m); }, annule: () => annule(), refait: () => annule(true), soir: () => { soir = !soir; vues_(); rend(); if (soir && MM.entier(m).a.sombre === "garde") dit("Ce mail demande aux messageries de ne pas changer ses couleurs."); }, voir: () => montreRempli(voit ? "" : "tout"), verifs: b => montreVerifs(b),
      ecrire: async () => { if (txt) sors(); await tient(); if (o.ecrit) o.ecrit(M.copieDe(m)); }, choisir: async () => { if (txt) sors(); await tient(); o.choisit(m); },
      plus: b => EC.menu(W, b, [
        ["Dupliquer dans « Mes modèles »", async () => { if (txt) sors(); const c = M.copieDe(m); c.id = nouvelId(); c.nom = o.ou === "site" ? c.nom : c.nom + " (copie)"; M.renumerote(c.b); if (await MM.garde(c)) dit(`« ${c.nom} » est dans « Mes modèles ».`); }],
        MM.DEPARTS.some(d => d.id === m.id) && o.ou === "site" && ["Repartir du modèle d'origine", () => { const d = MM.neuf(m.id, { tu: m.tu, photos: 1 }); edite(() => { m.objet = d.objet; m.avant = d.avant; m.b = d.b; m.a = d.a; }); peintTete(); dit("Le modèle est revenu comme au début.", { fait: () => annule() }); }], "-",
        ["Copier le mail mis en forme", async () => { if (txt) sors(); const c = MM.remplit(await compileEnLigne(), {}); dit(await EC.copie(Dd, c.texte, c.html) ? "Copié : il se colle dans un nouveau mail." : "Le presse-papiers n'est pas accessible ici."); }], ["Exporter en .html", async () => { if (txt) sors(); EC.telecharge(EC.sansAccent(m.nom) + ".html", (await compileEnLigne()).html, "text/html"); }], ["Exporter le modèle…", async () => { if (txt) sors(); EC.telecharge(EC.sansAccent(m.nom) + ".mails.json", await MM.paquet([m]), "application/json"); }],
      ], { droite: 1 }),
    };
    W.addEventListener("click", ev => { const b = ev.target.closest(".ml-haut [data-a],[data-vue],[data-onglet],[data-var-tete]"); if (!b) return; const d = b.dataset; if (d.vue) { vue = d.vue; vues_(); rend(); } else if (d.onglet) { onglet = d.onglet; noteGout("onglet", onglet); EC.apercuFin(); gauche(); } else if (d.varTete) { const e = tete.querySelector(`[data-e="${d.varTete}"]`); if (!txt || txt.el !== e) { entre(e); place([1e6, 1e6]); } menuVariables(b, insereVariable); } else if (HAUT[d.a]) HAUT[d.a](b); });
    nomI.addEventListener("input", () => edite(() => { m.nom = nomI.value.trim() || "Sans nom"; }, "nom", { texte: 1 })); nomI.addEventListener("keydown", ev => { if (ev.key === "Enter") nomI.blur(); });
    tete.addEventListener("mousedown", ev => { const v = ev.target.closest(".ml-var"), e = ev.target.closest("[data-e]"); if (v) { ev.preventDefault(); return; } if (e) entre(e); else if (!ev.target.closest("button")) { const l = ev.target.closest(".ml-l"), c = l && l.querySelector("[data-e]"); if (c) { ev.preventDefault(); entre(c); place([1e6, 1e6]); } } });
    tete.addEventListener("click", ev => { const v = ev.target.closest(".ml-var"); if (v) reglePuce(v); });
    scn.addEventListener("mousedown", ev => { if (ev.target === scn || ev.target === page) { ev.preventDefault(); EC.ferme(W); sors(); choisit(null); } });
    W.addEventListener("keydown", touche); brancheTexte(W);
    const surMorceaux = () => { if (!fini && onglet === "blocs" && G.querySelector("[data-cherche]") !== Dd.activeElement) gauche(); };

    /* ---------- c'est parti ---------- */
    const pretes = MI.ecoute(() => { if (!fini) { clearTimeout(pretes_.t); pretes_.t = setTimeout(rend, 60); } }), pretes_ = {};
    const oeilS = EC.surTaille(Fn, mesure); oeilS.observe(scn); const voletVu = EC.volets(W, "mail", k => { if (k === "mail") setTimeout(() => mesure(), 0); }), oeilW = EC.largeurs(W, { moyen: 1060, etroit: 900, mince: 680, mini: 360 }); G.addEventListener("click", ev => { if (W.classList.contains("mince") && ev.target.closest(".ml-blocs button,.ml-morceaux>*") && !ev.target.closest(".ml-morceaux button button")) voletVu("mail"); });      // ajouté, le bloc se voit
    cadre.pret.then(d => {
      if (fini || !d) return; D = d; Fw = d.defaultView; const s = D.createElement("style"); s.textContent = AIDE; D.head.appendChild(s); K = D.createElement("div"); K.id = "ml-k"; K.innerHTML = `<div class="s" hidden><b></b></div><div class="c" hidden></div><div class="b" hidden></div><div class="p" hidden><button title="Ajouter un bloc ici">${T("plus")}</button></div><div class="l" hidden></div><div class="v" hidden></div>`; D.documentElement.appendChild(K);
      brancheMail(); rend(); EC.surTaille(Fw, mesure).observe(D.body); if (D.fonts) D.fonts.ready.then(() => mesure()); outils(); W.classList.add("la");
    });
    nomI.value = m.nom || ""; peintTete(); gauche(); volet(); gestes(); vues_(); verifs(); etat("");
    const moi = ici = {
      R, W, modele: () => m, choisi: () => sel, annule, tient, actif: () => !fini && (Dd !== document ? Dd.hasFocus() : W.contains(Dd.activeElement)), dansTexte: () => txt,
      async ferme() { if (fini) return; if (txt) { try { ecris(); } catch (e) {} } const p = tient(); fini = true; suitFil(); clearTimeout(minuteV); oeilS.disconnect(); if (typeof pretes === "function") pretes(); Dd.removeEventListener("pointerdown", appuieVolet, true); Dd.removeEventListener("pointerup", leveVolet, true); Dd.removeEventListener("selectionchange", suitChoix); window.removeEventListener("mes-mails", surMorceaux); EC.apercuFin(); EC.ferme(W); if (ici === moi) ici = null; return p; },
    };
    window.addEventListener("mes-mails", surMorceaux);
    return moi;
  }
  return { ouvre, ici: () => ici, nomDe, extrait, nomVar };
})();
