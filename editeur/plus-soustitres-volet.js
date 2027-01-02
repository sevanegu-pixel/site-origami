/* Origami Atelier : écrire les sous-titres d'une vidéo du site. La fenêtre montre la vidéo et ses phrases : on écoute, on tape, chaque phrase prend l'instant où la vidéo en est.
   Un fichier .srt ou .vtt s'importe et s'enregistre, un texte entier se répartit sur la durée, plusieurs langues vivent côte à côte. Tout est gardé dans le réglage de la vidéo
   (c.vd.st : { l : [{ g, n, c : [[début, fin, texte], …] }], et son allure }) ; plus-soustitres.js les montre, ici comme sur le site. */
"use strict";
const SousTitres = (() => {
  const LANGUES_ST = { fr: "Français", en: "English", de: "Deutsch", it: "Italiano", es: "Español", pt: "Português", nl: "Nederlands", ca: "Català", sv: "Svenska", da: "Dansk", pl: "Polski", el: "Ελληνικά", tr: "Türkçe", ar: "العربية", uk: "Українська", ru: "Русский", ja: "日本語", zh: "中文" };
  let R = null, S = null, V = null, X = null;      // la fenêtre ; { s : la vidéo réglée, f : sa page, l : la langue, i : la phrase } ; le lecteur ; ses sous-titres
  const rond = t => Math.max(0, Math.round(t * 100) / 100), deux = n => String(n).padStart(2, "0");
  const dit_ = t => { t = Math.round(t * 10) / 10; const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = (t % 60).toFixed(1); return (h ? h + ":" + deux(m) : m) + ":" + (t % 60 < 9.95 ? "0" : "") + s.replace(".", ","); };
  const lit_ = v => { const p = String(v || "").trim().replace(",", ".").split(":").map(Number); return p.some(x => !isFinite(x)) || !String(v || "").trim() ? null : rond(p.reduce((a, x) => a * 60 + x, 0)); };
  const plein = c => ((c || {}).vd || {}).st && (c.vd.st.l || []).some(x => (x.c || []).length);
  const pluriel = (n, m) => `${n} ${m}${n > 1 ? "s" : ""}`, cadre = e => e && (e.tagName === "VIDEO" ? e : e.querySelector("video"));

  /* ---------- .srt et .vtt ---------- */
  function depuis(t) {                 // le texte d'un fichier → [[début, fin, texte], …] ; null si ce n'en est pas un
    const r = []; t = String(t || "").replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n"); const T = /(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})\s*-->\s*(?:(\d+):)?(\d{1,2}):(\d{1,2})[.,](\d{1,3})/, s = (h, m, x, d) => rond((+h || 0) * 3600 + +m * 60 + +x + +(d + "00").slice(0, 3) / 1000);
    t.split(/\n[ \t]*\n/).forEach(b => { const l = b.split("\n"), i = l.findIndex(x => T.test(x)); if (i < 0) return; const m = T.exec(l[i]), x = l.slice(i + 1).join("\n").replace(/<[^>]*>|\{\\[^}]*\}/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim(); if (x) r.push([s(m[1], m[2], m[3], m[4]), s(m[5], m[6], m[7], m[8]), x]); });
    return r.length ? range_(r) : null;
  }
  const horo = (t, v) => { t = Math.round(t * 1000); return `${deux(Math.floor(t / 3600000))}:${deux(Math.floor(t / 60000) % 60)}:${deux(Math.floor(t / 1000) % 60)}${v}${String(t % 1000).padStart(3, "0")}`; };
  const enSrt_ = c => c.map((x, i) => `${i + 1}\n${horo(x[0], ",")} --> ${horo(x[1], ",")}\n${x[2]}\n`).join("\n"), enVtt = c => "WEBVTT\n\n" + c.map(x => `${horo(x[0], ".")} --> ${horo(x[1], ".")}\n${x[2].replace(/&/g, "&amp;").replace(/</g, "&lt;")}\n`).join("\n");
  const range_ = c => c.sort((a, b) => a[0] - b[0]).map(x => [rond(x[0]), rond(Math.max(x[1], x[0] + .3)), x[2]]);
  function reparti(t, de, a) {         // un texte sans aucun temps : ses phrases, chacune le temps qu'il faut pour la lire, sur toute la durée
    const l = String(t || "").replace(/\r/g, "").split(/\n+/).flatMap(x => x.trim().match(/[^.!?…]+(?:[.!?…]+[»"”)]*\s*|$)/g) || []).map(x => x.trim()).filter(Boolean).flatMap(x => { const r = []; while (x.length > 84) { let k = x.lastIndexOf(" ", 84); const v = x.slice(0, 84).search(/[,;:][^,;:]*$/); if (v > 30) k = v + 1; if (k < 20) k = 84; r.push(x.slice(0, k).trim()); x = x.slice(k).trim(); } return x ? r.concat(x) : r; });
    const n = l.reduce((s, x) => s + x.length + 12, 0), k = (a - de) / (n || 1); let p = de; return l.map(x => { const d = (x.length + 12) * k, r = [rond(p), rond(p + d - Math.min(.1, d / 10)), deuxLignes(x)]; p += d; return r; });
  }
  function deuxLignes(x) { if (x.length <= 42) return x; const m = x.length / 2; let k = -1; for (let i = 0; i < x.length; i++) if (x[i] === " " && Math.abs(i - m) < Math.abs(k - m)) k = i; return k < 0 ? x : x.slice(0, k) + "\n" + x.slice(k + 1); }
  async function texteDe(f) { const b = await f.arrayBuffer(); try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (e) { return new TextDecoder("windows-1252").decode(b); } }

  /* ---------- le volet de droite ---------- */
  function volet(a, c, boite, bouton) {
    const st = (c.vd || {}).st || {}, l = st.l || [], oui = plein(c);
    return boite("vd-st", "Sous-titres", `<div class="outils">${bouton("stOuvre", oui ? "Écrire, corriger…" : "Écrire des sous-titres…")}</div>` + (oui ? `<p class="petit">${l.filter(x => (x.c || []).length).map(x => `${esc(x.n || x.g)} : ${pluriel(x.c.length, "phrase")}`).join(" · ")}</p>`
      + choix("Au départ", "c.vd.st.q", [["", "Montrés"], ["muet", "Montrés tant que le son est coupé"], ["off", "Éteints, le visiteur les allume"]], true) + choix("Un bouton pour le visiteur", "c.vd.st.b", [["", l.length > 1 || st.q === "off" ? "En haut à droite" : "Aucun"]].concat(l.length > 1 || st.q === "off" ? [] : [["hd", "En haut à droite"]], [["hg", "En haut à gauche"], ["bd", "En bas à droite"], ["bg", "En bas à gauche"]]))
      + segs("Place", "c.vd.st.p", [["", "⤓", "En bas"], ["h", "⤒", "En haut"]]) + num("Écart du bord", "c.vd.st.m", { min: 0, max: 40, u: "%", ph: 6 }) + num("Taille", "c.vd.st.t", { min: 50, max: 250, pas: 5, u: "%", ph: 100 }) + couleur("Couleur", "c.vd.st.c") + couleur("Fond", "c.vd.st.f")
      + choix("Police", "c.vd.st.fo", [["", "Celle de l'appareil"]].concat([...new Set([...doc.fonts].map(f => f.family.replace(/["']/g, "")))].sort().map(p => [`"${p}"`, p]))) + choix("Graisse", "c.vd.st.gr", [["", "Moyenne"], ["400", "Normale"], ["700", "Grasse"], ["900", "Très grasse"]]) : `<p class="petit">Pour qui n'entend pas, qui regarde sans le son, ou parle une autre langue. Un fichier .srt ou .vtt s'importe aussi.</p>`), oui);
  }
  const donnees = (c, d, s) => { if (!plein(c)) return null; const t = c.vd.st, l = t.l.filter(x => (x.c || []).length), r = { l: l.map(x => ({ g: x.g, n: x.n, c: x.c })) }; ["t", "c", "f", "p", "m", "fo", "gr", "q", "b"].forEach(k => { if (t[k] != null && t[k] !== "") r[k] = t[k]; }); if (!r.b && (l.length > 1 || t.q === "off")) r.b = "hd"; if (r.b && s && r.b === s) r.x = 1; return r; };      // ce que plus-soustitres.js doit savoir ; s : le coin du bouton du son

  /* ---------- la fenêtre ---------- */
  const D = () => { const c = itemDe(S.s, true).c, v = c.vd || (c.vd = {}), t = v.st || (v.st = { l: [] }); if (!t.l) t.l = []; if (!t.l.length) t.l.push({ g: (fichePage(page) || {}).langue || "fr", n: "", c: [] }); t.l.forEach(x => { if (!x.n) x.n = LANGUES_ST[x.g] || x.g; if (!x.c) x.c = []; }); return t; };
  const la = () => !!(R && S && page === S.f && trouve(S.s)), lis = () => { const c = (P.el[S.s] || {}).c || {}, t = (c.vd || {}).st; return t && t.l && t.l.length ? t : { l: [{ g: "fr", n: "Français", c: [] }] }; }, cues = () => (lis().l[S.l] || lis().l[S.l = 0]).c || [];
  function change(fn) {                // un geste de la fenêtre : un pas pour « Annuler »
    if (!la()) { dit("Cette vidéo n'est plus sur la page ouverte.", 4000); return; } const t = D(), x = t.l[S.l] || t.l[S.l = 0], c = fn(x, t); if (c) x.c = range_(c); rendu(); valide(); peint(); peintFen();
  }
  const instant = () => V && V.readyState ? V.currentTime : 0, duree = () => V && isFinite(V.duration) && V.duration ? V.duration : 0;
  function ajoutePhrase(de, texte) {   // à l'instant de la vidéo, jusqu'à la phrase d'après, deux secondes et demie au plus
    const c = cues(), t = rond(de), suiv = c.find(x => x[0] > t + .05), av = c.filter(x => x[0] <= t && x[1] > t).pop(); let fin = t + 2.5; if (suiv) fin = Math.min(fin, suiv[0]); if (duree()) fin = Math.min(Math.max(fin, t + .5), Math.max(duree(), t + .5));
    change(x => { const l = x.c.map(y => av && y[0] === av[0] && y[2] === av[2] && t - y[0] > .3 ? [y[0], t, y[2]] : y).concat([[t, fin, texte || ""]]); return l; }); S.i = cues().findIndex(x => x[0] === t && x[2] === (texte || "")); marque(true);
  }
  function peintFen() {
    if (!R || !S) return; const ok = la(), t = lis(), c = cues(), L = R.querySelector(".st-liste"), a = R.ownerDocument.activeElement, en = a && L.contains(a) ? [a.closest("li") && +a.closest("li").dataset.i, a.dataset.k] : null;
    R.querySelector("[data-st-lg]").innerHTML = t.l.map((x, i) => `<option value="${i}"${i === S.l ? " selected" : ""}>${esc(x.n || LANGUES_ST[x.g] || x.g)}${x.c && x.c.length ? ` (${x.c.length})` : ""}</option>`).join("") + `<option value="+">Ajouter une langue…</option>`;
    R.classList.toggle("perdu", !ok); L.innerHTML = c.map((x, i) => `<li data-i="${i}"><button data-st="va" title="Aller à cette phrase" aria-label="Aller à cette phrase">▶</button><span><input type="text" data-k="0" value="${dit_(x[0])}" aria-label="Début"><input type="text" data-k="1" value="${dit_(x[1])}" aria-label="Fin"></span><textarea data-k="2" rows="${Math.min(4, x[2].split("\n").length)}" placeholder="Ce qu'on entend" spellcheck="true">${esc(x[2])}</textarea><button data-st="ote" title="Retirer cette phrase" aria-label="Retirer">✕</button></li>`).join("")
      || `<li class="vide">Lance la vidéo, arrête-la quand quelqu'un parle, et clique « Phrase ici ». Ou importe un fichier, ou colle le texte entier.</li>`;
    R.querySelectorAll("[data-st=sort],[data-st=pose],[data-st=decale]").forEach(b => { b.disabled = !c.length; }); R.querySelector("[data-st=sansl]").hidden = t.l.length < 2; lecteur(); marque(); if (en && en[0] != null) { const e = L.querySelector(`[data-i="${Math.min(en[0], c.length - 1)}"] [data-k="${en[1]}"]`); if (e) e.focus({ preventScroll: true }); }
  }
  function lecteur() {                 // les sous-titres sur la vidéo de la fenêtre, avec leur allure
    if (X) X.fin(); X = null; const c = ((P.el[S.s] || {}).c || {}), d = donnees(c); if (!d || !V) return; const x = lis().l[S.l]; d.l = [x]; if (!(x.c || []).length) return; X = mepSousTitre(V, d, { edition: false, lg: 0, hote: V.parentElement });
  }
  function marque(entre) {             // la phrase qu'on entend ; entre : celle qu'on vient d'ajouter prend la main
    if (!R) return; const t = instant(), c = cues(); let vu = -1; c.forEach((x, i) => { if (x[0] <= t + .02 && t < x[1]) vu = i; }); R.querySelectorAll(".st-liste li[data-i]").forEach(li => { const i = +li.dataset.i; li.classList.toggle("la", i === vu); li.classList.toggle("on", i === S.i); if (i === vu && V && !V.paused && !li.classList.contains("vue")) li.scrollIntoView({ block: "nearest" }); li.classList.toggle("vue", i === vu); });
    R.querySelector(".st-temps").textContent = dit_(t) + (duree() ? " / " + dit_(duree()) : ""); if (entre) { const e = R.querySelector(`.st-liste [data-i="${S.i}"] textarea`); if (e) { e.scrollIntoView({ block: "nearest" }); e.focus(); } }
  }
  const GESTES_ST = {
    ici: () => ajoutePhrase(instant()), debut: () => borne_(0), fin: () => borne_(1),
    va: i => { S.i = i; if (V) V.currentTime = cues()[i][0] + .01; marque(); }, ote: i => { S.i = -1; change(x => x.c.filter((y, k) => k !== i)); },
    recule: () => { if (V) V.currentTime = Math.max(0, instant() - 2); }, joue: () => { if (!V) return; if (V.paused) { const p = V.play(); if (p) p.catch(() => {}); } else V.pause(); },
    importe: () => { const i = R.ownerDocument.createElement("input"); i.type = "file"; i.accept = ".srt,.vtt,.txt,text/vtt,text/plain"; i.onchange = () => { if (i.files[0]) recoit(i.files[0]); }; i.click(); },
    colle: () => { const z = R.querySelector(".st-colle"); z.hidden = !z.hidden; if (!z.hidden) z.querySelector("textarea").focus(); },
    repartit: () => { const z = R.querySelector(".st-colle"), t = z.querySelector("textarea"), d = duree(), c = depuis(t.value) || reparti(t.value, 0, d || Math.max(4, t.value.length / 14)); if (!c.length) return; if (cues().length && !R.ownerDocument.defaultView.confirm(`Remplacer ${pluriel(cues().length, "phrase")} par ce texte ?`)) return; t.value = ""; z.hidden = true; change(() => c); dit(`${pluriel(c.length, "phrase")} réparties sur la vidéo : il reste à caler chacune.`, 5000); },
    sort: () => { const c = cues(), x = lis().l[S.l], vtt = R.querySelector("[data-st-f]").value === "vtt", a = R.ownerDocument.createElement("a"), u = URL.createObjectURL(new Blob([(vtt ? enVtt : enSrt_)(c)], { type: vtt ? "text/vtt" : "application/x-subrip" })); a.href = u; a.download = `sous-titres-${x.g || "fr"}.${vtt ? "vtt" : "srt"}`; R.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); },
    decale: () => { const e = R.querySelector("[data-st-dec]"), d = parseFloat(String(e.value).replace(",", ".")); if (!isFinite(d) || !d) { e.focus(); return; } e.value = ""; change(x => x.c.map(y => [Math.max(0, y[0] + d), Math.max(.3, y[1] + d), y[2]])); },
    pose: () => { if (!la()) return; const t = cues().map(x => x[2].replace(/\n/g, " ")).join(" "); choisit(null); ajoute("texte", { html: esc(t) }, 560, 200, { nom: "Texte de la vidéo", g: { fs: 17, lh: 1.6 }, c: { lmax: 5, sui: { on: true } } }); dit("Le texte de la vidéo est posé sur la page.", 4000); },
    sansl: () => { const x = lis().l[S.l]; if ((x.c || []).length && !R.ownerDocument.defaultView.confirm(`Retirer les sous-titres en ${x.n || x.g} ?`)) return; change((y, t) => { t.l.splice(S.l, 1); S.l = 0; }); },
  };
  function borne_(k) {                 // la phrase choisie commence, ou finit, à l'instant de la vidéo
    const c = cues(), t = rond(instant()); let i = S.i; if (!(i >= 0 && c[i])) { i = -1; c.forEach((x, j) => { if (x[0] <= t + .02) i = j; }); } if (i < 0) return; const a = c[i][2], n = c[i].slice(); n[k] = t; if (n[1] <= n[0]) { dit(k ? "La phrase finirait avant de commencer." : "La phrase commencerait après sa fin.", 3000); return; } change(x => x.c.map((y, j) => j === i ? n : y)); S.i = cues().findIndex(y => y[2] === a && y[k] === t); marque();
  }
  async function recoit(f) { const t = await texteDe(f), c = depuis(t); if (!c) { dit("Ce fichier ne contient pas de sous-titres (.srt ou .vtt).", 5000); return; } change(() => c); dit(`${pluriel(c.length, "phrase")} importées.`, 4000); }
  function branche(r) {
    r.addEventListener("click", ev => { const b = ev.target.closest("[data-st]"), li = ev.target.closest("li[data-i]"); if (li && S.i !== +li.dataset.i) { S.i = +li.dataset.i; marque(); } if (b && !b.disabled) GESTES_ST[b.dataset.st](li ? +li.dataset.i : undefined); });
    r.addEventListener("change", ev => {
      const e = ev.target, li = e.closest("li[data-i]"); if (e.matches("[data-st-lg]")) { if (e.value === "+") { nouvelleLangue(); return; } S.l = +e.value; S.i = -1; peintFen(); return; }
      if (!li || e.dataset.k == null) return; const i = +li.dataset.i, k = +e.dataset.k, v = k === 2 ? e.value.trim() : lit_(e.value), c = cues()[i]; if (!c) return; if (v == null || (k === 1 && v <= c[0])) { e.value = k === 2 ? c[2] : dit_(c[k]); return; } if (v === c[k]) return; change(x => x.c.map((y, j) => j !== i ? y : k === 0 ? [v, Math.max(y[1], v + .5), y[2]] : k === 1 ? [y[0], v, y[2]] : [y[0], y[1], v]));
    });
    r.addEventListener("keydown", ev => {
      const e = ev.target; if (ev.key === "Enter" && e.tagName === "TEXTAREA" && e.dataset.k && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); e.dispatchEvent(new (e.ownerDocument.defaultView.Event)("change", { bubbles: true })); const c = cues()[S.i]; if (V && V.paused) { if (c && instant() < c[1]) V.currentTime = c[1]; const p = V.play(); if (p) p.catch(() => {}); } e.blur(); }      // Entrée : la phrase est dite, la vidéo repart
      else if (!/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.tagName)) { const k = { " ": "joue", i: "debut", o: "fin", Enter: "ici", ArrowLeft: "recule" }[ev.key]; if (k && !ev.metaKey && !ev.ctrlKey) { ev.preventDefault(); GESTES_ST[k](); } }
    });
    r.addEventListener("dragover", ev => { if (ev.dataTransfer && [...ev.dataTransfer.types].includes("Files")) ev.preventDefault(); }); r.addEventListener("drop", ev => { const f = ev.dataTransfer && ev.dataTransfer.files[0]; if (f) { ev.preventDefault(); ev.stopPropagation(); recoit(f); } });
    r.addEventListener("atelier-ferme", () => { if (R !== r) return; if (X) X.fin(); if (V) V.pause(); R = S = V = X = null; }, { once: true });
  }
  function nouvelleLangue() {
    const t = lis(), pris = t.l.map(x => x.g), e = R.querySelector("[data-st-lg]"), n = R.querySelector("[data-st-nl]"); e.value = String(S.l); n.hidden = false; n.innerHTML = `<option value="">Quelle langue ?</option>` + Object.entries(LANGUES_ST).filter(([g]) => !pris.includes(g)).map(([g, m]) => `<option value="${g}">${m}</option>`).join("");
    n.onchange = () => { const g = n.value; n.hidden = true; if (!g) return; const de = cues(); change((x, t) => { t.l.push({ g, n: LANGUES_ST[g], c: de.map(y => [y[0], y[1], ""]) }); S.l = t.l.length - 1; S.i = -1; }); dit(de.length ? "Les temps sont repris : il reste à traduire chaque phrase." : "Langue ajoutée.", 4000); }; n.focus();
  }
  async function ouvre() {
    const e = trouve(sel), v = cadre(e); if (!v) return; const r = await window.ATELIER_FENETRE("soustitres", "Sous-titres", 860, 560); if (!r) return; S = { s: sel, f: page, l: 0, i: -1 };
    if (R !== r) { R = r; r.classList.add("st-f"); branche(r); }
    r.innerHTML = `<div class="st-haut"><div class="st-gauche"><div class="st-ecran"><video playsinline preload="auto"></video></div>
        <div class="st-jeu"><button data-st="recule" title="Reculer de deux secondes (←)">↶ 2 s</button><button data-st="joue" title="Lire, arrêter (espace)">▶ ❚❚</button><span class="st-temps"></span></div><input type="range" class="st-rail" min="0" max="1000" value="0" aria-label="Où en est la vidéo">
        <div class="outils"><button class="fort" data-st="ici" title="Une phrase qui commence maintenant (Entrée)">＋ Phrase ici</button><button data-st="debut" title="La phrase choisie commence maintenant (I)">Commence ici</button><button data-st="fin" title="La phrase choisie finit maintenant (O)">Finit ici</button></div>
        <p class="petit">Dans une phrase, Entrée la garde et relance la vidéo ; ⇧ Entrée va à la ligne.</p></div>
      <div class="st-droite"><div class="st-langue"><select data-st-lg aria-label="Langue"></select><select data-st-nl hidden aria-label="Nouvelle langue"></select><button data-st="sansl" title="Retirer cette langue" hidden>✕</button></div><ol class="st-liste"></ol></div></div>
      <div class="st-colle" hidden><textarea rows="5" placeholder="Le texte entier : il sera coupé en phrases, réparties sur la durée de la vidéo"></textarea><div class="outils"><button data-st="repartit" class="fort">Répartir sur la vidéo</button></div></div>
      <div class="st-pied outils"><button data-st="importe">Importer (.srt, .vtt)…</button><button data-st="colle">Coller un texte…</button><span><button data-st="sort">Enregistrer en</button><select data-st-f aria-label="Format"><option value="srt">.srt</option><option value="vtt">.vtt</option></select></span><span><button data-st="decale" title="Toutes les phrases plus tard (ou plus tôt, avec un nombre négatif)">Décaler tout de</button><input type="text" data-st-dec inputmode="decimal" placeholder="0,5"> s</span><button data-st="pose" title="Le texte entier de la vidéo, à lire sur la page : Google le lit aussi">Poser le texte sur la page</button></div>`;
    V = r.querySelector("video"); V.src = (v.currentSrc || v.src || "").split("#")[0]; if (v.poster) V.poster = v.poster; const rail = r.querySelector(".st-rail"); let h = 0; const suit_ = () => { h = 0; if (!V) return; marque(); if (duree()) rail.value = Math.round(instant() / duree() * 1000); if (!V.paused) h = V.ownerDocument.defaultView.requestAnimationFrame(suit_); };
    ["play", "timeupdate", "seeked", "loadedmetadata", "pause"].forEach(n => V.addEventListener(n, () => { if (!h) suit_(); })); rail.oninput = () => { if (duree()) V.currentTime = rail.value / 1000 * duree(); }; V.onclick = () => GESTES_ST.joue(); peintFen();
  }
  function suit() { if (!R || !S) return; const j = JSON.stringify([la(), (((P.el[S.s] || {}).c || {}).vd || {}).st]); if (S.j === j) return; S.j = j; const a = R.ownerDocument.activeElement; if (a && R.contains(a) && a.dataset.k === "2" && cues()[S.i] && a.value.trim() !== cues()[S.i][2]) return; if (!cues()[S.i]) S.i = -1; peintFen(); }      // ⌘Z, ou un réglage d'allure changé dans le volet
  return { volet, donnees, ouvre, suit, depuis, enSrt: enSrt_, enVtt, reparti, lit: lit_, dit: dit_, fenetre: () => R, lecteur: () => V };
})();
