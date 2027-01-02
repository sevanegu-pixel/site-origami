/* Origami Atelier : dans le volet de droite, ce que les images, les vidéos, les boutons et les liens savent faire de plus : au survol, tout seuls, pendant le clic,
   et ce qu'un clic déclenche. Ce que ces réglages deviennent sur la page : plus-medias.js et plus-vivant.js. */
"use strict";
const Medias = (() => {
  const fini = () => { rendu(); valide(); peint(); }, boite = (id, titre, corps, ouvert) => repli(id, titre, corps, ouvert), petit = t => `<p class="petit">${t}</p>`, vers = o => Object.keys(o).map(k => [k, Array.isArray(o[k]) ? o[k][0] : o[k]]);
  const auSite = (s, r) => estAjout(s) ? r : r.filter(x => x[0] !== "retourne");      // une image du site ne se retourne pas : il lui faudrait une boîte à elle

  /* ---------- des allures toutes faites : le bord, l'ombre, la forme, l'angle et le survol d'une image, ensemble ---------- */
  const O = (...l) => ({ omb: l[0], ombs: l.slice(1) }), om = (x, y, f, e, c) => ({ x, y, f, e, c });
  const ALLURES = {                    // [nom, son allure (c), { rot : angle, forme, lg : la légende si elle en a une }]
    non: ["Simple", {}],
    polaroid: ["Polaroid", Object.assign({ bd: { e: 12, eb: 46, c: "#fbfaf6" } }, O(om(0, 10, 24, -6, "#00000099"))), { rot: -3, lg: { ou: "sous", c: "#2a2633", al: "center", pad: 11 } }],
    tirage: ["Tirage", Object.assign({ bd: { e: 9, c: "#ffffff" } }, O(om(0, 12, 26, -8, "#000000a6"))), { rot: 1.5 }],
    scotch: ["Scotchée", Object.assign({ orne: { t: "scotch", c: "#e9dfb4d9" } }, O(om(0, 8, 18, -6, "#00000099"))), { rot: -2 }],
    album: ["Album", { bd: { e: 6, c: "#f4efe2" }, orne: { t: "photo", c: "#15121f", d: -30 } }],
    pile: ["En pile", Object.assign({ bd: { e: 6, c: "#ffffff" } }, O(om(7, 7, 0, -1, "#f4f1ff"), om(7, 7, 0, 0, "#8a84a3"), om(14, 14, 0, -1, "#e4dfF3".toLowerCase()), om(14, 14, 0, 0, "#8a84a3"))), { rot: -1.5 }],
    timbre: ["Timbre", { orne: { t: "timbre", c: "#f7f3e8", e: 30 } }],
    pellicule: ["Pellicule", { orne: { t: "pellicule", c: "#0b0a10" } }],
    cadre: ["Tableau", Object.assign({ bd: { e: 16, c: "#1a1410", ch: "#3a2c20", cg: "#2e2219", cb: "#0d0906", cd: "#15100b" }, filet: { e: 2, d: -24, c: "#ffffffb3" } }, O(om(0, 18, 34, -10, "#000000b3")))],
    passe: ["Encadrée", Object.assign({ bd: { e: 28, c: "#f6f3ec" }, filet: { e: 4, d: 0, c: "#14111c" } }, O(om(0, 14, 30, -8, "#00000099")))],
    affiche: ["Affiche", { bd: { e: 3, c: "#ffffff" }, filet: { e: 1, d: 8, c: "#ffffff" } }],
    carte: ["Carte", Object.assign({ rayon: 18 }, O(om(0, 2, 6, 0, "#0000002e"), om(0, 14, 30, -6, "#00000080")))],
    feuille: ["Feuille", { rayons: [70, 0, 70, 0] }], arche: ["Arche", { rayons: [400, 400, 0, 0] }], goutte: ["Goutte", { rayons: [400, 400, 400, 0] }],
    medaillon: ["Médaillon", Object.assign({ rond: true }, O(om(0, 0, 0, 5, "#9781ff"), om(0, 0, 0, 11, "#281467")))],
    franche: ["Décalée", O(om(12, 12, 0, 0, "#9781ff"))], decale: ["Filet", { filet: { e: 3, d: -16, c: "#9781ff" } }], riso: ["Riso", O(om(-9, -9, 0, 0, "#ed11ff"), om(9, 9, 0, 0, "#9781ff"))],
    neon: ["Néon", Object.assign({ rayon: 14, bd: { e: 2, c: "#ffffff" } }, O(om(0, 0, 14, 3, "#ed11ff"), om(0, 0, 44, 8, "#ed11ff99")))],
    degrade: ["Dégradé", { rayon: 16, bd: { e: 6, deg: { c1: "#9781ff", c2: "#ed11ff", a: 120 } } }],
    hexagone: ["Hexagone", {}, { forme: "hexagone" }], losange: ["Losange", {}, { forme: "losange" }], eclat: ["Éclat", {}, { forme: "eclat" }],
    miroir: ["Reflet", { rayon: 6, refl: { f: 45, h: 40, d: 4 } }],
    vivante: ["Vivante", Object.assign({ rayon: 12, sv: { zo: 112, zd: 600 } }, O(om(0, 14, 30, -8, "#00000099")))],
  };
  const PARTS = ["bd", "filet", "omb", "ombs", "rayon", "rayons", "rond", "orne", "refl"], voulue = k => { const A = accentsTheme(copie(ALLURES[k][1])); if (A.ombs && !A.ombs.length) delete A.ombs; return A; };
  const pareil = (a, b) => { const q = v => v && typeof v === "object" ? Array.isArray(v) ? v.map(q) : Object.keys(v).sort().reduce((o, x) => { if (v[x] != null) o[x] = q(v[x]); return o; }, {}) : v; return JSON.stringify(q(a) || null) === JSON.stringify(q(b) || null); };
  const lieuG = (it, f) => placesDe(it).some(q => f(it[q] || {}));
  function allureDe(it) {              // laquelle des allures cette image porte, telle quelle ; "" : aucune d'elles
    const c = it.c || {}; return Object.keys(ALLURES).find(k => { const A = voulue(k), G = ALLURES[k][2] || {}; return PARTS.every(p => pareil(c[p] && plein(c[p]) ? c[p] : null, A[p])) && (!A.sv || +((c.sv || {}).zo) === A.sv.zo) && (!G.forme || lieuG(it, g => g.forme === G.forme)) && (k !== "non" || !lieuG(it, g => g.forme && g.forme !== "sans")); }) || "";
  }
  function vueAllure(k, src) {
    const A = voulue(k), G = ALLURES[k][2] || {}, z = 0.32, n = v => +(v * z).toFixed(1), R = A.rond ? "50%" : A.rayons ? A.rayons.map(v => n(v || 0) + "px").join(" ") : A.rayon ? n(A.rayon * 1.4) + "px" : "", b = A.bd ? copie(A.bd) : null; if (b) ["e", "eb"].forEach(q => { if (b[q]) b[q] = b[q] * 0.5; });
    const L = A.omb ? [A.omb].concat(A.ombs || []) : [], dessin = A.orne ? Allure.vueCadre(A.orne.t).replace(/^<b>|<\/b>$/g, "") : "";
    return `<b><i style="background-image:url(&quot;${esc(src)}&quot;);${esc((b || A.filet ? Allure.apercuBord(b, A.filet) + ";" : "") + (L.length ? `box-shadow:${Allure.enBoite(L, z)};` : "") + (R ? `border-radius:${R};` : "") + (G.rot ? `rotate:${G.rot * 1.6}deg;` : "") + (G.forme ? `clip-path:${FORMES[G.forme][1]};` : "") + (A.refl ? "-webkit-box-reflect:below 1px linear-gradient(transparent 65%,#0008);" : ""))}"></i>${dessin ? `<s style="${esc("color:" + A.orne.c)}">${dessin}</s>` : ""}</b>`;
  }
  function allures(e, it) {
    const im = e && (e.tagName === "IMG" ? e : e.querySelector("img")), src = im && (im.currentSrc || im.src); if (!src) return "";
    return boite("im-allures", "Allures toutes faites", Allure.tuiles("allureImage", Object.keys(ALLURES).map(k => [k, ALLURES[k][0], vueAllure(k, src)]), allureDe(it), " al-images") + petit("Bord, ombre, forme et angle ensemble. Chacun se retouche ensuite dans « Bordure », « Effets » et « Forme »."));
  }

  /* ---------- une image ---------- */
  function image(e, a, c) {
    if (Pareils.la() && !e) return ""; const k = c.kb || {}, i = c.im2 || {}, l = c.lg || {}, leg = !!(a && String(a.data.lgt || "").trim()), fond = !a && mediaDeFond(e), lo = c.loupe || {};
    return (e && !fond ? allures(e, P.el[sel] || {}) : "") + boite("im-survol", "Au survol de la souris", (k.t ? petit("Elle bouge déjà toute seule dans son cadre : elle ne grossit pas en plus au survol.") : num("Grossit dans son cadre", "c.sv.zo", { min: 100, max: 250, u: "%", ph: 100 }) + ((c.sv || {}).zo ? num("En combien de temps", "c.sv.zd", { min: 0, max: 3000, pas: 50, u: "ms", ph: 450 }) : ""))
        + (fond ? "" : rang("Seconde image", imageVue("c.im2.src", i.src)) + (i.src ? choix("Son arrivée", "c.im2.t", auSite(sel, vers(ARRIVEES)).map(([v, t]) => [v === "fondu" ? "" : v, t])) + num("En combien de temps", "c.im2.d", { min: 0, max: 3000, pas: 50, u: "ms", ph: 400 }) : ""))
        + petit("« Montrer le survol » (touche S) le fait voir ici. Sans souris, un appui du doigt le montre."))
      + boite("im-mouv", "Elle bouge toute seule dans son cadre", choix("Mouvement", "c.kb.t", [["", "Aucun"]].concat(vers(MOUVEMENTS)), true) + (k.t ? num("Ampleur", "c.kb.f", { min: 3, max: 60, u: "%", ph: 12 }) + num("Durée d'un passage", "c.kb.d", { min: 2, max: 60, u: "s", ph: 16 }) + `<div class="outils">${bouton("imBouge", document.body.classList.contains("mepp-bouge") ? "■ Arrêter" : "▶ Voir ici")}</div>` + petit("L'image reste plus grande que son cadre, juste de quoi bouger sans montrer ses bords. Un visiteur qui a demandé « moins de mouvement » la voit immobile.") : ""))
      + (a ? boite("im-leg", "Légende", champ("Le texte", "a.lgt", "sous l'image, ou dessus", null, true) + (leg ? choix("Place", "c.lg.ou", [["", "En bas, sur l'image"], ["haut", "En haut, sur l'image"], ["centre", "Au milieu"], ["plein", "Sur toute l'image"], ["sous", "Sous l'image"]], true)
          + (l.ou === "sous" ? "" : choix("Se montre", "c.lg.sv", [["", "Toujours"], ["parait", "Au survol, en fondu"], ["monte", "Au survol, en glissant"]]))
          + num("Taille", "c.lg.fs", { min: 8, max: 60, u: "px", ph: 15 }) + couleur("Couleur", "c.lg.c") + couleur("Fond", "c.lg.f") + segs("Alignement", "c.lg.al", [["left", "⇤", "À gauche"], ["center", "↔", "Centrée"], ["right", "⇥", "À droite"]]) + num("Marge autour", "c.lg.pad", { min: 0, max: 60, u: "px", ph: l.ou === "sous" ? 8 : 12 })
          + coche("c.lg.ital", "En italique") + coche("c.lg.gras", "En gras") + coche("c.lg.maj", "En majuscules") : ""), leg) : "")
      + boite("im-tel", "Sur téléphone et de près", rang("Une autre image au téléphone", imageVue("c.imph", c.imph)) + petit("Par exemple la même photo, cadrée en hauteur.")
        + (fond ? "" : choix("Une loupe suit la souris", "c.loupe.z", [["", "Non"], ["150", "Grossit un peu (× 1,5)"], ["220", "Nettement (× 2,2)"], ["350", "Beaucoup (× 3,5)"], ["600", "De tout près (× 6)"]], true) + (lo.z ? num("Largeur de la loupe", "c.loupe.d", { min: 80, max: 420, u: "px", ph: 170 }) + couleur("Son bord", "c.loupe.c") + petit("Elle se voit en mode « Naviguer ».") : "")));
  }
  const imageVue = (k, v) => `${v ? `<img class="mini" src="${esc(apercu(v))}" alt="">` : ""}<button data-act="imSrc" data-pour="${k}">${v ? "Changer…" : "Choisir…"}</button>${v ? `<button data-act="imSans" data-pour="${k}" title="Retirer l'image">✕</button>` : ""}`;

  /* ---------- une vidéo (un fichier, pas YouTube ni Vimeo) ---------- */
  function video(e, a, c) {
    const v = c.vd || {}, d = a ? a.data : null, j = v.bj || {}, b = v.bs || {}, el = e && (e.tagName === "VIDEO" ? e : e.querySelector("video")), dure = el && isFinite(el.duration) ? Math.ceil(el.duration) : 600; if (!el) return "";
    return boite("vd-temps", "Vitesse et extrait", num("Vitesse", "c.vd.vit", { min: 25, max: 300, pas: 5, u: "%", ph: 100 }) + (d ? num("Commence à", "a.debut", { min: 0, max: dure, pas: 0.1, u: "s", ph: 0 }) : num("Commence à", "c.vd.de", { min: 0, max: dure, pas: 0.1, u: "s", ph: 0 })) + num("S'arrête à", "c.vd.a", { min: 0, max: dure, pas: 0.1, u: "s", ph: dure < 600 ? dure : "" })
        + num("Volume", "c.vd.vol", { min: 0, max: 100, pas: 5, u: "%", ph: 100 }) + `<div class="outils">${bouton("vdVoir", el.paused ? "▶ Voir ici" : "■ Arrêter")}</div>`, true)
      + boite("vd-quand", "Quand elle joue", choix("Elle joue", "c.vd.q", [["", "Comme choisi dans « Lecture »"], ["ecran", "Quand on la voit, et s'arrête sinon"], ["survol", "Quand la souris passe dessus"], ["clic", "Au clic sur elle"], ["defile", "Elle avance avec la page qui défile"]], true)
        + (v.q === "survol" ? coche("c.vd.rev", "Revenir au début quand la souris part") : "") + (v.q === "defile" ? petit("Mieux vaut une vidéo courte (moins de 20 secondes) et légère : chaque image doit être prête.") : v.q === "ecran" || v.q === "survol" ? petit("Sans le son au départ : les navigateurs l'exigent tant que le visiteur n'a pas cliqué.") : "")
        + choix("À la fin", "c.vd.fin", [["", "Elle reste sur sa dernière image"], ["debut", "Elle revient à sa première image"], ["affiche", "L'image d'attente revient"]]))
      + boite("vd-boutons", "Boutons sur la vidéo", (a ? choix("Bouton ▶ au milieu", "c.vd.bj.f", [["", "Aucun"], ["rond", "Rond"], ["contour", "Rond, en contour"], ["carre", "Carré"], ["doux", "Carré, coins doux"], ["nu", "Le triangle seul"]], true)
          + (j.f ? num("Taille", "c.vd.bj.t", { min: 32, max: 220, u: "px", ph: 74 }) + couleur("Couleur", "c.vd.bj.c") + (/^(nu|contour)$/.test(j.f) ? "" : couleur("Fond", "c.vd.bj.cf")) + (j.f === "nu" ? "" : champ("Un mot à côté", "c.vd.bj.tx", "Voir le film")) : "") : "")
        + choix("Bouton du son", "c.vd.bs.ou", [["", "Aucun"], ["bd", "En bas à droite"], ["bg", "En bas à gauche"], ["hd", "En haut à droite"], ["hg", "En haut à gauche"]], true) + (b.ou ? couleur("Couleur", "c.vd.bs.c") + couleur("Fond", "c.vd.bs.cf") + (a ? "" : petit("Il se voit en mode « Naviguer ».")) : ""))
      + SousTitres.volet(a, c, boite, bouton);
  }

  /* ---------- un bouton, un lien ---------- */
  function symbole(e, a, c) {
    const x = c.ic || {}; if (!a && !x.n) { const p = calquesLibres(e), cs = win.getComputedStyle(e); if (!(p & 3) || (cs.display === "inline" && !e.textContent.trim())) return ""; }
    const seul = x.ou === "seul", libre = a ? 3 : (calquesLibres(e) | (x.n ? 3 : 0)), P_ = [["g", "◧", "Avant le texte"], ["d", "◨", "Après le texte"], ["h", "⬒", "Au-dessus"], ["b", "⬓", "Au-dessous"], ["seul", "◉", "Le symbole seul, sans le texte"]].filter(p => /^(d|b)$/.test(p[0]) ? libre & 1 : libre & 2);
    return boite("bt-sym", "Un symbole dans le bouton", champSymbole("Symbole", "c.ic.n", x.n) + (x.n ? rang("Place", `<div class="segs">${P_.map(p => `<button data-act="icOu" data-v="${p[0]}" title="${p[2]}"${(x.ou || "g") === p[0] ? ' class="on"' : ""}>${p[1]}</button>`).join("")}</div>`)
      + num("Taille", "c.ic.t", { min: 40, max: 400, pas: 5, u: "%", ph: seul ? 160 : 115 }) + (seul ? petit("Le mot reste dans la page, pour les lecteurs d'écran et Google.") : num("Écart avec le texte", "c.ic.e", { min: 0, max: 200, pas: 5, u: "%", ph: 45 })) + couleur("Couleur", "c.ic.c") + choix("Au survol, il", "c.ic.sv", [["", "Ne bouge pas"]].concat(vers(MOUV_SYMBOLE).filter(y => !seul || y[0] !== "parait").map(([v, t]) => [v, t.toLowerCase()]))) : ""), !!x.n);
  }
  const ENFONCES = [["", "Rien de plus"], ["2,98,", "S'enfonce un peu"], ["4,,92", "S'enfonce franchement"], [",92,", "Rétrécit, tout mou"], [",106,", "Gonfle"], [",,135", "S'éclaire"]];
  function pression(c) {
    const x = c.cl || {}, v = [x.dy || "", x.sc || "", x.lum || ""].join(), nu = v === ",,";
    return boite("bt-clic", "Pendant le clic", rang("Pendant le clic", `<select data-enfonce>${ENFONCES.map(([k, t]) => `<option value="${k}"${(nu ? "" : v) === k ? " selected" : ""}>${t}</option>`).join("")}${nu || ENFONCES.some(y => y[0] === v) ? "" : `<option value="${v}" selected>À ta façon</option>`}</select>`) + (nu ? "" : num("Descend", "c.cl.dy", { min: -12, max: 20, u: "px", ph: 0 }) + num("Taille", "c.cl.sc", { min: 70, max: 130, u: "%", ph: 100 }) + num("Lumière", "c.cl.lum", { min: 40, max: 180, u: "%", ph: 100 }) + petit("Ça se sent en mode « Naviguer », et sur le site.")));
  }
  function arrivee(c, court) {         // la couleur du survol : comment elle arrive
    const v = c.sv || {}, bloque = v.deg || c.deg || c.bgi || (c.tex || []).length; if (!v.bg && court) return "";
    const corps = (court ? "" : couleur("Fond au survol", "c.sv.bg") + couleur("Texte au survol", "c.sv.color")) + (!v.bg ? "" : bloque ? petit("Avec un dégradé, une image ou une texture, la couleur du survol arrive en fondu.") : choix("Elle arrive", "c.sv.bgt", [["", "En fondu"]].concat(vers(REMPLIS).map(([k, t]) => [k, t.replace(/^./, x => x.toLowerCase())]))) + num("En combien de temps", "c.sv.duree", { min: 0, max: 2000, pas: 10, u: "ms", ph: 200 }));
    return court ? corps : boite("bt-remp", "La couleur au survol", corps);
  }

  /* ---------- ce qu'un lien fait : une page, un mail, un appel, une copie… ---------- */
  const ACTES = [["adresse", "Ouvre une page, une adresse, un fichier"], ["endroit", "Descend à un endroit de la page"], ["va", "Va jusqu'à un objet de la page"], ["montre", "Montre ou cache un objet"], ["haut", "Remonte en haut de la page"], ["mail", "Écrit un mail"], ["tel", "Appelle un numéro"], ["sms", "Écrit un SMS"], ["wa", "Écrit sur WhatsApp"], ["video", "Lance ou arrête une vidéo de la page"],
    ["copie", "Copie un texte (un code, une adresse)"], ["lien", "Copie l'adresse de la page"], ["partage", "Partage la page"], ["imprime", "Imprime la page"], ["plein", "Met le site en plein écran"], ["hasard", "Ouvre une page au hasard"], ["retour", "Revient à la page d'avant"]];
  const decode = t => { try { return decodeURIComponent(t || ""); } catch (e) { return t || ""; } }, code = encodeURIComponent, chiffres = t => String(t || "").replace(/[^\d+]/g, "");
  function lisLien(u) {                // une adresse → { t : ce qu'elle fait, et de quoi }
    u = String(u || ""); let m;
    if ((m = /^mailto:([^?]*)\??(.*)$/i.exec(u))) { const q = {}; m[2].split("&").forEach(x => { const i = x.indexOf("="); if (i > 0) q[x.slice(0, i).toLowerCase()] = decode(x.slice(i + 1).replace(/\+/g, "%20")); }); return { t: "mail", a: decode(m[1]), o: q.subject || "", m: q.body || "" }; }
    if ((m = /^tel:(.*)$/i.exec(u))) return { t: "tel", n: m[1] }; if ((m = /^sms:([^?&]*)[?&]?(?:body=)?(.*)$/i.exec(u))) return { t: "sms", n: m[1], m: decode(m[2]) };
    if ((m = /^https:\/\/wa\.me\/(\d*)\??(?:text=)?(.*)$/i.exec(u))) return { t: "wa", n: m[1] ? "+" + m[1] : "", m: decode(m[2]) };
    if (u === "#top") return { t: "haut" }; if ((m = /^#mep-(copie|video|hasard|montre|va)=?(.*)$/.exec(u))) return { t: m[1], v: decode(m[2]) };
    if ((m = /^#mep-(adresse|partage|imprime|plein|retour)$/.exec(u))) return { t: m[1] === "adresse" ? "lien" : m[1] };
    if (/^#(?!mep-)[^\s]/.test(u)) return { t: "endroit", v: u.slice(1) }; return { t: "adresse", u };
  }
  const INTER = n => { n = chiffres(n); return n.replace(/^\+/, "").replace(/^00/, "").replace(/^0(?=\d{9}$)/, "41"); };      // un numéro suisse écrit « 079 … » : WhatsApp veut l'indicatif
  function ecritLien(x) {
    const q = o => { const l = Object.keys(o).filter(k => o[k]).map(k => k + "=" + code(o[k])); return l.length ? "?" + l.join("&") : ""; };
    return { adresse: () => x.u || "", endroit: () => "#" + (x.v || "suite"), haut: () => "#top", mail: () => "mailto:" + String(x.a || "").trim().replace(/\s/g, "") + q({ subject: x.o, body: x.m }), tel: () => "tel:" + chiffres(x.n), sms: () => "sms:" + chiffres(x.n) + q({ body: x.m }), wa: () => "https://wa.me/" + INTER(x.n) + q({ text: x.m }),
      video: () => "#mep-video=" + code(x.v || ""), copie: () => "#mep-copie=" + code(x.v || ""), hasard: () => "#mep-hasard=" + code(x.v || ""), montre: () => "#mep-montre=" + code(x.v || ""), va: () => "#mep-va=" + code(x.v || ""), lien: () => "#mep-adresse", partage: () => "#mep-partage", imprime: () => "#mep-imprime", plein: () => "#mep-plein", retour: () => "#mep-retour" }[x.t]();
  }
  const endroits = () => [...doc.querySelectorAll("main [id], mep-s[id], mep-a [id], footer[id], section[id]")].filter(x => x.id && !/^mep-|^mx-|^_/.test(x.id) && x.tagName !== "INPUT" && !x.closest("form,svg")).map(x => [x.id, ((x.textContent || "").trim().replace(/\s+/g, " ").slice(0, 34) || x.id)]).filter((x, i, l) => l.findIndex(y => y[0] === x[0]) === i).slice(0, 60);
  const videos = () => [...doc.querySelectorAll("video")].map(v => { const h = v.closest("mep-a") || v, s = selecteur(h); return s ? [s, (P.el[s] || {}).alias || nomFichier(v.currentSrc || v.src || "") || "Vidéo"] : null; }).filter(Boolean);
  /* k : le réglage qui porte l'adresse (a.href, c.href, c.lien) ; v : l'adresse d'aujourd'hui ; reste : les cases d'origine, pour une page ou une adresse */
  function lien(k, v, reste) {
    if (estLienFen(v)) return reste; const x = lisLien(v), L = (n, t, ph, type) => rang(t, `<input type="text"${type ? ` inputmode="${type}"` : ""} data-lk="${n}" data-lk-k="${k}" value="${esc(x[n] || "")}" placeholder="${esc(ph || "")}">`), T = (n, t, ph) => rang(t, `<textarea data-lk="${n}" data-lk-k="${k}" rows="3" placeholder="${esc(ph || "")}">${esc(x[n] || "")}</textarea>`), S = (n, t, l) => rang(t, `<select data-lk="${n}" data-lk-k="${k}">${l.map(o => `<option value="${esc(o[0])}"${o[0] === x[n] ? " selected" : ""}>${esc(o[1])}</option>`).join("")}</select>`);
    const E = x.t === "endroit" ? endroits() : x.t === "video" ? videos() : [], ailleurs = x.v && !E.some(y => y[0] === x.v) ? [[x.v, x.v + " (introuvable ici)"]] : [];
    const plus = { adresse: () => reste, endroit: () => E.length ? S("v", "Où", ailleurs.concat(E)) + petit("« Ajouter › Ancre » pose un repère où tu veux dans la page.") : petit("Cette page n'a pas encore de repère : « Ajouter › Ancre » en pose un où tu veux, puis il se choisit ici."), haut: () => "", montre: () => Clics.cases(x, k), va: () => Clics.cases(x, k), mail: () => L("a", "À", "contact@exemple.ch", "email") + L("o", "Objet", "facultatif") + T("m", "Message", "déjà écrit, facultatif"), tel: () => L("n", "Numéro", "+41 79 000 00 00", "tel"), sms: () => L("n", "Numéro", "+41 79 000 00 00", "tel") + T("m", "Message", "déjà écrit, facultatif"),
      wa: () => L("n", "Numéro", "+41 79 000 00 00", "tel") + T("m", "Message", "déjà écrit, facultatif"), copie: () => T("v", "Le texte à copier", "CH93 0000 0000 0000 0000 0") + petit("Une bulle dit « Copié »."), video: () => E.length ? S("v", "Laquelle", ailleurs.concat([["", "Choisir…"]], E)) : petit("Il n'y a pas de vidéo sur cette page."),
      hasard: () => petit("Une page du menu, jamais celle où l'on est. Les pages se choisissent au moment où tu règles ce bouton : les ajouter ou les retirer ici.") + T("v", "Les pages", "agenda.html, contact.html"), lien: () => petit("Une bulle dit « Lien copié »."), partage: () => petit("Ouvre le partage du téléphone ou du navigateur ; sans lui, copie l'adresse de la page."), imprime: () => "", plein: () => petit("Un second clic en sort. L'iPhone ne le permet pas."), retour: () => "" }[x.t]();
    return rang("Un clic", `<select data-lk-t="${k}">${ACTES.map(o => `<option value="${o[0]}"${o[0] === x.t ? " selected" : ""}>${o[1]}</option>`).join("")}</select>`) + plus;
  }
  /* sous une adresse : l'ouvrir ailleurs, ou enregistrer le fichier. ou : « a » (un objet ajouté) ou « c » (un objet du site) ; rien pour un mail, un numéro, une fenêtre… */
  const onglet = (ou, v, mot) => estLienFen(v) || lisLien(v).t !== "adresse" ? "" : (/^(\.\.\/)?(photos|videos|fichiers)\//.test(v || "") ? coche(ou + ".dl", "Enregistrer le fichier au lieu de l'ouvrir", false, true) : "") + (lire(ou + ".dl") && /\//.test(v || "") && !/^https?:/.test(v) ? "" : coche(ou + ".cible", mot || "Ouvrir dans un nouvel onglet"));
  function branche() {
    panneau.querySelectorAll("[data-enfonce]").forEach(s => { s.onchange = () => { const v = s.value.split(",").map(x => x ? +x : undefined); ecrire("c.cl", undefined); ["dy", "sc", "lum"].forEach((k, i) => { if (v[i] != null) ecrire("c.cl." + k, v[i]); }); fini(); }; });
    const met = (k, x) => { ecrire(k, ecritLien(x) || undefined); rendu(); valide(); };
    panneau.querySelectorAll("[data-lk-t]").forEach(s => { s.onchange = () => { const k = s.dataset.lkT, x = lisLien(lire(k)), t = s.value, E = t === "endroit" ? endroits() : t === "video" ? videos() : [], y = { t, n: x.n, m: x.m, v: E.length ? E[0][0] : "" }; if (x.t === t) return;
      if (t === "hasard") y.v = planSite().map(p => p.f).filter(Boolean).join("|"); met(k, y); peint(); }; });
    Clics.branche(met);              // plus-clics.js
    panneau.querySelectorAll("[data-lk]").forEach(i => { i.onchange = () => { const k = i.dataset.lkK, x = lisLien(lire(k)); x[i.dataset.lk] = x.t === "hasard" ? i.value.split(/[\s,|]+/).filter(Boolean).join("|") : i.value; met(k, x); }; });
  }

  function bouge(oui) {                // montrer, pendant qu'on édite, les images qui bougent toutes seules
    const b = oui == null ? !document.body.classList.contains("mepp-bouge") : oui; document.body.classList.toggle("mepp-bouge", b); let st = doc.getElementById("mepp-bouge"); if (!b) { if (st) st.remove(); return; }
    const css = (doc.getElementById("mep-css") || {}).textContent || "", l = css.match(/@keyframes mep-kb-\w+\{(?:[^{}]*\{[^{}]*\})*\}html:not\(#_\):not\(#_\):not\(\.mep-edit\)[^{}]*\{[^{}]*\}/g) || []; if (!st) { st = doc.createElement("style"); st.id = "mepp-bouge"; doc.head.appendChild(st); } st.textContent = l.join("").replace(/:not\(\.mep-edit\)/g, "");
  }
  const FAITS = {
    imSrc: ev => { const k = ev.currentTarget.dataset.pour; choisirPhoto(src => { ecrire(k, src); fini(); }); }, imSans: ev => { const k = ev.currentTarget.dataset.pour; if (k === "c.im2.src") ecrire("c.im2", undefined); else ecrire(k, undefined); fini(); },
    allureImage: ev => {
      const k = ev.currentTarget.dataset.v, N = ALLURES[k][2] || {};
      (sels.length ? sels : [sel]).forEach(s => {
        const it = itemDe(s, true), c = it.c, av = ALLURES[allureDe(it)], V = (av && av[2]) || {}, A = voulue(k);
        PARTS.forEach(p => { delete c[p]; }); if (av && av[1].sv && c.sv) { delete c.sv.zo; delete c.sv.zd; if (!plein(c.sv)) delete c.sv; }
        Object.keys(A).forEach(p => { if (p === "sv") c.sv = Object.assign(c.sv || {}, A.sv); else c[p] = A[p]; });
        placesDe(it).forEach(q => { const g = it[q] = it[q] || {}; if (N.rot != null) g.rot = N.rot; else if (V.rot != null && g.rot === V.rot) delete g.rot; if (N.forme) g.forme = N.forme; else if (g.forme && g.forme !== "sans") delete g.forme; });
        if (N.lg) c.lg = Object.assign({}, N.lg, c.lg && c.lg.font ? { font: c.lg.font } : {}); else if (V.lg && pareil(c.lg, V.lg)) delete c.lg;
      }); fini();
    },
    imBouge: () => { bouge(); peint(); },
    stOuvre: () => SousTitres.ouvre(),
    vdVoir: () => { const e = trouve(sel), v = e && (e.tagName === "VIDEO" ? e : e.querySelector("video")); if (!v) return; if (v.paused) { v.muted = true; const p = v.play(); if (p) p.then(peint, () => dit("Cette vidéo ne se lit pas ici.")); } else { v.pause(); peint(); } },
    icOu: ev => { const v = ev.currentTarget.dataset.v; (sels.length ? sels : [sel]).forEach(s => { const e = trouve(s), it = itemDe(s, true), x = it.c.ic; if (!x) return; if (v === "g") delete x.ou; else x.ou = v; const t = e && (e.querySelector("a") || e), fs = t && parseFloat(win.getComputedStyle(t).fontSize); if (v === "seul" && fs > 0) x.px = +fs.toFixed(1); else if (v !== "seul") delete x.px; }); fini(); },
  };
  return { image, video, symbole, pression, arrivee, lien, onglet, branche, bouge, FAITS, lisLien, ecritLien, ACTES };
})();
