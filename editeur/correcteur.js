/* Origami Atelier : le correcteur d'orthographe (LanguageTool), comme dans Gmail ou Docs. Pendant qu'on écrit un texte sur la page, les fautes
   sont soulignées : rouge, l'orthographe ; bleu, la grammaire, les accords, la conjugaison ; violet pointillé, la typographie et le style.
   Un clic (ou un clic droit) sur un passage souligné ouvre une bulle : la correction proposée, « Ignorer », « Ajouter au dictionnaire ».
   Réglé dans la fenêtre « Options » (options.js), rubrique « Correcteur d'orthographe » ; gardé sur cet ordinateur (localStorage "mep-correcteur") :
     mode    ""  coupé
             "ligne"  LanguageTool en ligne (api.languagetool.org) : gratuit, 20 vérifications par minute au plus, le texte part chez eux
             "ordi"   LanguageTool dans l'ordinateur, sans connexion : seulement dans l'appli Mac (2.2 et après), qui en télécharge une fois les
                      données (Correcteur.swift, liste des fichiers : correcteur/paquets.json) ; rien ne sort de l'ordinateur
     langue  "fr" (tout est lu en français) ou "auto" (LanguageTool reconnaît la langue de chaque texte)
     mots    le dictionnaire perso : des mots que l'orthographe ne souligne jamais (noms d'artistes, de lieux, de spectacles…)
   Ce qui est souligné ne touche pas à la page : des « surlignages » du navigateur (CSS Custom Highlight API), que rien n'enregistre.
   Le texte est relu 0,7 s après la dernière touche, puis à chaque arrêt ; une réponse arrivée trop tard (le texte a changé) est jetée.
   Pour les essais : window.ATELIER_CORRECTEUR_ADRESSE remplace l'adresse en ligne. */
"use strict";
const CSS_EDITION_CORRECTEUR = "::highlight(mep-ortho){text-decoration:underline wavy #ff4d5e;text-decoration-skip-ink:none;text-underline-offset:3px;background-color:rgba(255,77,94,.13)}"
  + "::highlight(mep-gram){text-decoration:underline wavy #3d8bff;text-decoration-skip-ink:none;text-underline-offset:3px;background-color:rgba(61,139,255,.13)}"
  + "::highlight(mep-style){text-decoration:underline dotted #a77bff;text-decoration-skip-ink:none;text-underline-offset:3px}";
const Correcteur = (() => {
  const CLE = "mep-correcteur", EN_LIGNE = "https://api.languagetool.org/v2/check", SORTES = ["mep-ortho", "mep-gram", "mep-style"];
  const DEPART = { mode: "", langue: "fr", mots: [] };
  const R = (() => { let o = null; try { o = JSON.parse(localStorage.getItem(CLE) || "{}"); } catch (e) {} o = Object.assign({}, DEPART, o && typeof o === "object" ? o : {}); if (!Array.isArray(o.mots)) o.mots = []; return o; })();
  const garde = () => { try { localStorage.setItem(CLE, JSON.stringify(R)); } catch (e) {} };
  const MAC = window.ATELIER_MAC, SAIT = !!(MAC && MAC.version >= 4 && window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.atelier);      // l'appli 2.2 : le correcteur dans l'ordinateur
  const mac = (f, ...a) => window.webkit.messageHandlers.atelier.postMessage({ f, a });
  const adresse = () => window.ATELIER_CORRECTEUR_ADRESSE || EN_LIGNE;

  let el = null, attente = null, numero = 0, fautes = [], vu = "", bulle = null, ouverte = null, ditA = 0, lent = null;
  const ignores = new Set(), cache = new Map(), envois = [];
  let pause = 0;                        // en ligne : LanguageTool a demandé de patienter jusque-là

  /* ---------- le texte tel que LanguageTool le lit, et où chaque morceau est dans la page ---------- */
  const BLOC = /^(P|DIV|LI|UL|OL|H[1-6]|BLOCKQUOTE|TR|TD|TH|SECTION|ARTICLE|HEADER|FOOTER|FIGURE|FIGCAPTION|DT|DD|DL|PRE|TABLE)$/;
  function lit(e) {
    let t = ""; const m = [];
    const passe = () => { if (t && !t.endsWith("\n")) t += "\n"; };      // un retour à la ligne entre deux paragraphes : deux mots ne se collent pas
    (function va(n) {
      for (let c = n.firstChild; c; c = c.nextSibling) {
        if (c.nodeType === 3) { if (c.nodeValue) { m.push({ n: c, d: t.length }); t += c.nodeValue; } }
        else if (c.nodeType === 1) {
          if (c.tagName === "BR") { t += "\n"; continue; }
          if (/^(SCRIPT|STYLE|TEMPLATE|svg|SVG|IMG|VIDEO|IFRAME)$/.test(c.tagName)) continue;
          const b = BLOC.test(c.tagName);
          if (b) passe();
          va(c);
          if (b) passe();
        }
      }
    })(e);
    return { t, m };
  }
  function point(m, o, fin) {         // le point de la page à cette place du texte ; fin : la fin d'un passage
    for (const s of m) {
      const l = s.n.nodeValue.length;
      if (fin ? o > s.d && o <= s.d + l : o >= s.d && o < s.d + l) return [s.n, o - s.d];
    }
    return null;
  }

  /* ---------- ce qu'on garde des réponses ---------- */
  const ortho = m => !!m.rule && (m.rule.issueType === "misspelling" || /SPELL|HUNSPELL|MORFOLOGIK/.test(m.rule.id || ""));
  const sorte = m => ortho(m) ? "mep-ortho" : /^(typographical|whitespace|style|locale-violation|register)$/.test((m.rule && m.rule.issueType) || "") ? "mep-style" : "mep-gram";
  const bas = s => s.toLocaleLowerCase("fr");
  const connu = w => { const b = bas(w); return R.mots.some(x => bas(x) === b); };
  const ignore = (m, w) => ignores.has((m.rule && m.rule.id) + "|" + w);
  function retient(t, m) {
    const w = t.substr(m.offset, m.length);
    if (!m.length || ignore(m, w)) return false;
    if (ortho(m) && (connu(w) || w.split(/[\s'’-]+/).every(x => !x || connu(x)))) return false;
    return true;
  }

  /* ---------- demander à LanguageTool ---------- */
  async function demande(t) {
    const p = new URLSearchParams({ text: t, language: R.langue === "auto" ? "auto" : "fr", motherTongue: "fr" });
    if (R.mode === "ordi") {
      if (!SAIT) throw new Error("le correcteur dans l'ordinateur demande l'appli Mac 2.2");
      return JSON.parse(await mac("correcteur.verifie", p.toString()));
    }
    const r = await fetch(adresse(), { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8" }, body: p.toString() });
    if (r.status === 429) { pause = Date.now() + 30000; throw new Error("LanguageTool en ligne demande de patienter un peu"); }
    if (!r.ok) throw new Error("LanguageTool en ligne répond " + r.status);
    return r.json();
  }
  function signale(e) {
    const t = String((e && e.message) || e || "");
    if (Date.now() - ditA < 20000) return;
    ditA = Date.now();
    dit(/pas encore téléchargé/.test(t) ? "Correcteur : ses données ne sont pas encore dans cet ordinateur (Options › Correcteur d'orthographe › Télécharger)"
      : /Failed to fetch|NetworkError|Load failed|network|connexion|offline|Internet/i.test(t) ? "Correcteur : pas de connexion. Sans Internet, il marche s'il est réglé « Dans l'ordinateur » (Options)"
      : "Correcteur : " + t, 8000);
  }

  async function verifie() {
    clearTimeout(attente); attente = null;
    if (!el || !R.mode || !el.isConnected) return;
    const L = lit(el), t = L.t, cle = R.mode + R.langue + "|" + t;
    if (!t.trim()) { fautes = []; peint(); return; }
    let rep = cache.get(cle);
    if (!rep) {
      if (R.mode === "ligne") {          // au plus 18 demandes par minute (LanguageTool en accepte 20)
        const now = Date.now();
        while (envois.length && now - envois[0] > 60000) envois.shift();
        const reste = Math.max(pause - now, envois.length >= 18 ? 60000 - (now - envois[0]) + 200 : 0);
        if (reste > 0) { attente = setTimeout(verifie, reste); return; }
        envois.push(now);
      }
      const n = ++numero;
      clearTimeout(lent); lent = setTimeout(() => { if (n === numero && el) dit(R.mode === "ordi" ? "Le correcteur démarre dans l'ordinateur…" : "Le correcteur relit…", 4000); }, 1800);
      try { rep = await demande(t); }
      catch (e) { if (n === numero) signale(e); return; }
      finally { clearTimeout(lent); }
      if (cache.size > 120) cache.delete(cache.keys().next().value);
      cache.set(cle, rep);
      if (n !== numero || !el) return;   // une demande plus récente est partie, ou on a fini d'écrire
    }
    const L2 = lit(el);
    if (L2.t !== t) { relance(); return; }      // le texte a changé pendant ce temps
    vu = t;
    fautes = (rep.matches || []).filter(m => retient(t, m)).map(m => {
      const a = point(L2.m, m.offset, false), b = point(L2.m, m.offset + m.length, true);
      if (!a || !b) return null;
      const r = doc.createRange();
      try { r.setStart(a[0], a[1]); r.setEnd(b[0], b[1]); } catch (e) { return null; }
      return { m, r, w: t.substr(m.offset, m.length), k: sorte(m) };
    }).filter(Boolean);
    peint();
  }
  const relance = (ms = 700) => { clearTimeout(attente); attente = setTimeout(verifie, ms); };

  /* ---------- souligner ---------- */
  function peint() {
    const H = win && win.CSS && win.CSS.highlights;
    if (!H || !win.Highlight) return;
    for (const k of SORTES) {
      const l = fautes.filter(f => f.k === k && !f.r.collapsed).map(f => f.r);
      if (l.length) H.set(k, new win.Highlight(...l)); else H.delete(k);
    }
  }
  function efface() { const H = win && win.CSS && win.CSS.highlights; if (H) SORTES.forEach(k => H.delete(k)); }

  /* ---------- la bulle des corrections ---------- */
  function sous(n, o) { return fautes.find(f => { try { return !f.r.collapsed && f.r.comparePoint(n, o) === 0; } catch (e) { return false; } }); }
  function montre(f) {
    ouverte = f;
    if (!bulle) {
      bulle = document.createElement("div"); bulle.id = "mep-corr"; bulle.setAttribute("role", "dialog"); bulle.setAttribute("aria-label", "Correction");
      bulle.addEventListener("mousedown", e => e.preventDefault());      // le texte garde la main pendant qu'on choisit
      bulle.addEventListener("click", clicBulle);
      document.body.appendChild(bulle);
    }
    const m = f.m, rp = (m.replacements || []).slice(0, 6), titre = m.shortMessage || (f.k === "mep-ortho" ? "Orthographe" : f.k === "mep-style" ? "Typographie, style" : "Grammaire");
    bulle.className = f.k;
    bulle.innerHTML = `<p class="corr-t">${esc(titre)}</p>` + (m.message && m.message !== m.shortMessage ? `<p class="corr-m">${esc(m.message)}</p>` : "")
      + (rp.length ? `<div class="corr-r">${rp.map((r, i) => `<button data-cr-r="${i}" title="Remplacer « ${esc(f.w)} »">${r.value ? esc(r.value).replace(/ /g, "␣").replace(/\u00a0|\u202f/g, "⍽") : "<i>supprimer</i>"}</button>`).join("")}</div>` : `<p class="corr-m">Aucune correction proposée.</p>`)
      + `<div class="corr-o"><button data-cr-i title="Ne plus souligner « ${esc(f.w)} » pour cette règle, jusqu'à la fermeture de l'appli">Ignorer</button>`
      + (f.k === "mep-ortho" ? `<button data-cr-d title="Ne plus jamais le souligner, sur tous les sites (Options › Correcteur)">Ajouter « ${esc(f.w)} » au dictionnaire</button>` : "") + `</div>`;
    bulle.hidden = false;
    place();
  }
  function place() {
    if (!bulle || bulle.hidden || !ouverte) return;
    const q = ouverte.r.getClientRects()[0] || ouverte.r.getBoundingClientRect(), fr = frame.getBoundingClientRect();
    if (!q || (!q.width && !q.height)) { ferme(); return; }
    const x = fr.left + q.left * zoom, y = fr.top + q.bottom * zoom + 6, w = bulle.offsetWidth, h = bulle.offsetHeight;
    bulle.style.left = Math.max(6, Math.min(innerWidth - w - 6, x)) + "px";
    bulle.style.top = (y + h > innerHeight - 6 ? Math.max(6, fr.top + q.top * zoom - h - 6) : y) + "px";
  }
  function ferme() { if (bulle) bulle.hidden = true; ouverte = null; }
  function clicBulle(e) {
    const b = e.target.closest("button"), f = ouverte; if (!b || !f) return;
    if (b.dataset.crR != null) remplace(f, ((f.m.replacements || [])[+b.dataset.crR] || {}).value || "");
    else if ("crI" in b.dataset) { ignores.add(f.m.rule.id + "|" + f.w); retire(x => x.m.rule.id === f.m.rule.id && x.w === f.w); }
    else if ("crD" in b.dataset) { ajouteMot(f.w); retire(x => x.k === "mep-ortho" && connu(x.w)); dit(`« ${f.w} » est dans le dictionnaire : il ne sera plus souligné`); }
    ferme();
    if (el) el.focus();
  }
  function retire(test) { fautes = fautes.filter(x => !test(x)); peint(); }
  function remplace(f, v) {
    if (!el || !el.isConnected) return;
    el.focus();
    const s = win.getSelection(); s.removeAllRanges(); s.addRange(f.r.cloneRange());
    let ok = false;
    try { ok = v ? doc.execCommand("insertText", false, v) : doc.execCommand("delete"); } catch (e) {}
    if (!ok) { const r = f.r; r.deleteContents(); if (v) r.insertNode(doc.createTextNode(v)); el.dispatchEvent(new win.InputEvent("input", { bubbles: true })); }
    retire(x => x === f);
    relance(300);
  }
  function ajouteMot(w) { w = w.trim(); if (w && !connu(w)) { R.mots.push(w); R.mots.sort((a, b) => a.localeCompare(b, "fr")); garde(); dessineReglages(); } }

  /* ---------- le texte qu'on écrit ---------- */
  const surInput = () => { ferme(); relance(); };
  const surClic = () => setTimeout(() => {
    if (!el) return;
    const s = win.getSelection();
    if (!s.rangeCount || !s.isCollapsed) { ferme(); return; }
    const f = sous(s.anchorNode, s.anchorOffset);
    if (f) montre(f); else ferme();
  });
  function surDroit(e) {
    const c = doc.caretRangeFromPoint ? doc.caretRangeFromPoint(e.clientX, e.clientY) : null;
    const p = c ? [c.startContainer, c.startOffset] : (() => { const q = doc.caretPositionFromPoint && doc.caretPositionFromPoint(e.clientX, e.clientY); return q ? [q.offsetNode, q.offset] : null; })();
    const f = p && sous(p[0], p[1]);
    if (!f) return;
    e.preventDefault(); e.stopPropagation();
    montre(f);
  }
  const surTouche = e => { if (e.key === "Escape" && ouverte) { ferme(); e.stopImmediatePropagation(); e.preventDefault(); } };      // Échap ferme la bulle, pas le texte
  const surDefile = () => { if (ouverte) place(); };

  function suit(e) {                  // on commence à écrire ce texte (editeur.js, texte)
    fin();
    if (!R.mode || (R.mode === "ordi" && !SAIT) || !e) return;
    if (!win.CSS || !win.CSS.highlights || !win.Highlight) { signale("ce navigateur ne sait pas souligner les fautes (il faut Safari 17.2, Chrome 105 ou plus récent)"); return; }
    el = e;
    e.__mepSpell = e.getAttribute("spellcheck");
    e.setAttribute("spellcheck", "false");      // le correcteur du Mac ne souligne pas une deuxième fois
    e.addEventListener("input", surInput); e.addEventListener("click", surClic); e.addEventListener("contextmenu", surDroit);
    win.addEventListener("keydown", surTouche, true); win.addEventListener("scroll", surDefile, { passive: true }); addEventListener("resize", surDefile);
    verifie();
  }
  function fin() {                    // on a fini d'écrire : rien ne reste souligné
    clearTimeout(attente); attente = null; clearTimeout(lent); numero++;
    ferme(); efface(); fautes = []; vu = "";
    if (!el) return;
    const e = el; el = null;
    e.removeEventListener("input", surInput); e.removeEventListener("click", surClic); e.removeEventListener("contextmenu", surDroit);
    try { const w = e.ownerDocument.defaultView; w.removeEventListener("keydown", surTouche, true); w.removeEventListener("scroll", surDefile); } catch (x) {}
    removeEventListener("resize", surDefile);
    if (e.__mepSpell == null) e.removeAttribute("spellcheck"); else e.setAttribute("spellcheck", e.__mepSpell);
    delete e.__mepSpell;
  }

  /* ---------- dans la fenêtre « Options » ---------- */
  let racine = null, etatOrdi = null, suivi = null;
  const Mo = n => Math.round((n || 0) / 1e6);
  function blocOrdi() {
    if (!MAC) return `<p class="petit">Seulement dans l'appli Mac : ici, dans le navigateur, le correcteur marche « En ligne ».</p>`;
    if (!SAIT) return `<p class="petit">Cette appli Mac est trop ancienne pour le correcteur dans l'ordinateur : il faut la version 2.2.</p>`;
    const s = etatOrdi;
    if (!s) return `<p class="petit">Regarde si les données sont là…</p>`;
    const a = s.avance;
    if (a && !a.souci) {
      const p = a.total ? Math.min(100, Math.round(100 * a.fait / a.total)) : 0;
      return `<p class="petit">Téléchargement ${a.etape === "java" ? "de Java" : a.etape === "rangement" ? "presque fini" : "des dictionnaires"} : ${Mo(a.fait)} Mo sur ${Mo(a.total)} Mo</p><progress max="100" value="${p}" class="corr-p"></progress>`
        + `<p class="petit">Tu peux continuer à travailler pendant ce temps. Ensuite, plus besoin de connexion.</p>`;
    }
    const souci = a && a.souci ? `<p class="petit corr-souci">Le téléchargement n'a pas marché : ${esc(a.souci)}</p>` : "";
    if (s.installe) return souci + `<p class="petit">Dans cet ordinateur : ${esc(s.version || "LanguageTool")}, ${Mo(s.taille)} Mo${s.marche ? " · en marche" : ""}. Rien de ce que tu écris ne sort de l'ordinateur.</p>`
      + `<div class="outils"><button data-cr-dl title="Télécharger à nouveau la dernière liste de fichiers">Mettre à jour</button><button data-cr-vo>Montrer dans le Finder</button><button data-cr-rt title="Le dossier du correcteur part à la corbeille">Retirer de l'ordinateur</button></div>`;
    return souci + `<p class="petit">Les données d'orthographe (LanguageTool, français et anglais, avec un Java à lui) se téléchargent une fois : environ 150 Mo, 250 Mo une fois installées. Ensuite, le correcteur marche sans connexion et rien ne sort de l'ordinateur.</p>`
      + `<div class="outils"><button class="fort" data-cr-dl>Télécharger les données d'orthographe</button></div>`;
  }
  function html() {
    const seg = (k, v, t, aide, eteint) => `<button data-cr-${k}="${v}" title="${esc(aide)}" class="${(R[k === "m" ? "mode" : "langue"] || "") === v ? "on" : ""}" aria-pressed="${(R[k === "m" ? "mode" : "langue"] || "") === v}"${eteint ? " disabled" : ""}>${esc(t)}</button>`;
    const aide = R.mode === "ligne" ? `Le texte est envoyé à LanguageTool (en Allemagne) pour être relu, puis oublié par eux d'après leurs conditions. Gratuit, 20 vérifications par minute au plus. Il faut Internet.`
      : R.mode === "ordi" ? "" : `Coupé : rien n'est souligné.`;
    return `<h3>Correcteur d'orthographe</h3><div id="opt-corr">`
      + `<p class="petit">Pendant qu'on écrit un texte sur la page, les fautes sont soulignées comme dans Gmail ou Docs : <b class="c-o">rouge</b> l'orthographe, <b class="c-g">bleu</b> la grammaire et les accords, <b class="c-s">violet</b> la typographie. Un clic sur le mot souligné propose la correction.</p>`
      + `<div class="opt-c"><div class="segs">${seg("m", "", "Coupé", "Pas de correcteur")}${seg("m", "ligne", "En ligne", "LanguageTool en ligne : léger, il faut Internet")}${seg("m", "ordi", "Dans l'ordinateur", "LanguageTool téléchargé dans le Mac : sans connexion", !SAIT && R.mode !== "ordi")}</div>`
      + (aide ? `<p class="petit">${aide}</p>` : "") + `</div>`
      + `<div class="opt-c" id="opt-corr-ordi"${R.mode === "ordi" || etatOrdi && (etatOrdi.installe || etatOrdi.avance) ? "" : " hidden"}>${blocOrdi()}</div>`
      + `<div class="opt-c"><p>Langue des textes</p><div class="segs">${seg("l", "fr", "Français", "Tout est relu en français")}${seg("l", "auto", "Selon le texte", "LanguageTool reconnaît la langue de chaque texte (français, anglais…)")}</div></div>`
      + `<div class="opt-c"><label for="opt-corr-mots">Dictionnaire perso : ${R.mots.length} mot${R.mots.length > 1 ? "s" : ""}, jamais soulignés</label>`
      + `<textarea id="opt-corr-mots" data-cr-mots rows="5" spellcheck="false" placeholder="Un mot par ligne : noms d'artistes, de lieux, de spectacles…">${esc(R.mots.join("\n"))}</textarea></div>`
      + `</div>`;
  }
  function dessineReglages() {
    if (!racine || !racine.isConnected) { racine = null; return; }
    const b = racine.querySelector("#opt-corr"), h = b && b.previousElementSibling;
    if (!b) return;
    const tmp = racine.ownerDocument.createElement("div"); tmp.innerHTML = html();
    const ta = racine.querySelector("#opt-corr-mots"), garde_ = ta && ta.ownerDocument.activeElement === ta;
    if (garde_) { const ordi = racine.querySelector("#opt-corr-ordi"), neuf = tmp.querySelector("#opt-corr-ordi"); if (ordi && neuf) { ordi.innerHTML = neuf.innerHTML; ordi.hidden = neuf.hidden; } return; }      // on écrit dans le dictionnaire : on n'y touche pas
    if (h && h.tagName === "H3") h.remove();
    b.replaceWith(...tmp.childNodes);
  }
  async function regarde() {          // l'état du correcteur dans l'ordinateur ; pendant un téléchargement, toutes les 0,7 s
    if (!SAIT) return;
    clearTimeout(suivi);
    try { etatOrdi = await mac("correcteur.etat"); } catch (e) { etatOrdi = { installe: false, avance: { souci: String(e && e.message || e) } }; }
    dessineReglages();
    if (etatOrdi && etatOrdi.avance && !etatOrdi.avance.souci) suivi = setTimeout(regarde, 700);
    else if (etatOrdi && etatOrdi.installe && el && R.mode === "ordi" && !fautes.length) verifie();
  }
  function branche(r) {
    racine = r;
    r.addEventListener("click", async e => {
      const b = e.target.closest("button"); if (!b || !r.contains(b)) return;
      const d = b.dataset;
      if (d.crM != null) {
        R.mode = d.crM; garde(); cache.clear(); fin();
        if (enTexte) suit(enTexte);
        dessineReglages();
        if (R.mode === "ordi") regarde();
        dit(R.mode ? "Correcteur : " + (R.mode === "ligne" ? "en ligne" : "dans l'ordinateur") : "Correcteur coupé");
      }
      else if (d.crL != null) { R.langue = d.crL; garde(); dessineReglages(); if (el) verifie(); }
      else if ("crDl" in d) {
        b.disabled = true;
        try {
          const l = await (await fetch(new URL("correcteur/paquets.json", document.baseURI), { cache: "no-store" })).json();
          await mac("correcteur.installe", l);
        } catch (x) { dit("Le téléchargement ne démarre pas : " + (x && x.message || x), 8000); }
        regarde();
      }
      else if ("crVo" in d) mac("correcteur.montre").catch(() => {});
      else if ("crRt" in d) {
        b.disabled = true;
        try { await mac("correcteur.retire"); dit("Le correcteur est parti à la corbeille", 6000); if (R.mode === "ordi") { R.mode = ""; garde(); fin(); } }
        catch (x) { dit("Le correcteur ne se retire pas : " + (x && x.message || x), 8000); }
        regarde();
      }
    });
    r.addEventListener("change", e => {
      if (!("crMots" in e.target.dataset)) return;
      const vus = new Set();
      R.mots = e.target.value.split(/\n+/).map(x => x.trim()).filter(x => x && !vus.has(bas(x)) && vus.add(bas(x))).sort((a, b) => a.localeCompare(b, "fr"));
      garde();
      const l = r.querySelector('label[for="opt-corr-mots"]'); if (l) l.textContent = `Dictionnaire perso : ${R.mots.length} mot${R.mots.length > 1 ? "s" : ""}, jamais soulignés`;
      if (el) verifie();
    });
    if (SAIT) regarde();
  }

  return {
    suit, fin, html, branche,
    get reglages() { return JSON.parse(JSON.stringify(R)); },
    get fautes() { return fautes.map(f => ({ mot: f.w, sorte: f.k.slice(4), regle: f.m.rule && f.m.rule.id, corrections: (f.m.replacements || []).slice(0, 6).map(r => r.value) })); },
    get bulle() { return bulle && !bulle.hidden ? bulle : null; },
    regle(k, v) { R[k] = v; garde(); cache.clear(); if (enTexte) suit(enTexte); },      // pour les essais
    verifie,
  };
})();
