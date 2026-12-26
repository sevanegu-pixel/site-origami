// Essai de PhotoCraft et de FilmCraft dans l'appli Mac (donc dans WebKit), sur un Mac qui a une carte graphique.
// C'est le corps d'une fonction asynchrone, lancé par l'appli quand ATELIER_ESSAI est donné (voir .github/workflows/essai-ateliers.yml).
const t0 = Date.now(), s = () => +((Date.now() - t0) / 1000).toFixed(1), dors = n => new Promise(f => setTimeout(f, n)), faits = [], journal = [], vus = {};
const note = m => { m = String(m).replace(/\s*\n\s*/g, " / ").slice(0, 170); vus[m] = (vus[m] || 0) + 1; if (journal.length < 40 && vus[m] < 3 && !/RequestPaintWhileHidden|slow frame|event handlers installed|instantiateStreaming/.test(m)) journal.push(s() + " " + m); };
const attends_ = async (ok, quoi, ms) => { const a = Date.now(); for (;;) { let r = false; try { r = await ok(); } catch (e) {} if (r) return r; if (Date.now() - a > (ms || 40000)) throw new Error("trop long : " + quoi); await dors(100); } };
const verifie = (ok, quoi) => { if (!ok) throw new Error("raté : " + quoi); faits.push(quoi); };
const espion = w => {                 // ce que disent les programmes
  if (!w || w.__espion || !/\/ateliers\//.test(w.location.href)) return; w.__espion = 1;
  for (const n of ["info", "log", "warn", "error"]) { const o = w.console[n]; w.console[n] = function (...a) { note(n[0] + ":" + a.map(String).join(" ").replace(/^\[[^\]]*\]\s*/, "").replace(/\S+\.rs:\d+:\s*/, "")); return o.apply(this, a); }; }
  w.addEventListener("error", e => note("ERREUR " + e.message)); w.addEventListener("unhandledrejection", e => note("REJET " + ((e.reason && e.reason.message) || e.reason)));
};
const guet = setInterval(() => { try { const f = document.querySelector(".at iframe"); if (f) espion(f.contentWindow); } catch (e) {} }, 3);
const mot = () => (document.querySelector(".at-dit") || {}).textContent, dial = () => (document.querySelector(".at-dial") || {}).textContent;
let machine = "";
try {
  await attends_(() => typeof doc !== "undefined" && doc && doc.readyState === "complete" && typeof xpMedias !== "undefined" && xpMedias.medias().length > 50, "l'éditeur");
  try { const x = document.createElement("canvas").getContext("webgl2"), e = x && x.getExtension("WEBGL_debug_renderer_info"); machine = "webgl2 " + (x ? String(x.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : x.RENDERER)) : "non"); } catch (e) { machine = String(e); }
  try { const a = navigator.gpu && await Promise.race([navigator.gpu.requestAdapter(), dors(4000)]); machine += ", webgpu " + (a ? [a.info && a.info.vendor, a.info && a.info.architecture].join(" ") : a); } catch (e) { machine += " " + e; }
  const im = xpMedias.medias().find(m => m.sorte === "image" && m.tailles[1800]), fi = xpMedias.medias().find(m => m.sorte === "video" && /d10ac8acd1/.test(m.k));
  let a = s(); const P = await atelierOuvre("retouche", [atelierOuvre.deMedia(im)]); verifie(P && !P.mort && !dial(), "PhotoCraft s'ouvre en " + (s() - a).toFixed(1) + " s (" + mot() + dial() + ")");
  a = s(); let r = await P.rend(); const taille = async b => { const i = await createImageBitmap(b); return [i.width, i.height]; }, o = await taille(await (await fetch(im.url)).blob()), n = await taille(r.b); verifie(o.join() === n.join(), "son image revient en " + (s() - a).toFixed(1) + " s, " + n.join("×") + ", " + Math.round(r.b.size / 1024) + " Ko");
  // rogner au clavier et à la souris : C, tirer un coin, sans valider
  const w = P.w(), c = w.document.querySelector("#photocraft_canvas"), b = c.getBoundingClientRect(), souris = (t, x, y, k) => c.dispatchEvent(new w.PointerEvent(t, { bubbles: true, cancelable: true, clientX: b.width * x, clientY: b.height * y, button: t === "pointermove" ? -1 : 0, buttons: k, pointerId: 1, pointerType: "mouse", isPrimary: true }));
  P.touches("c", "KeyC", {}); await dors(700); souris("pointermove", .3, .3, 0); await dors(120); souris("pointerdown", .3, .3, 1); for (let i = 1; i <= 8; i++) { souris("pointermove", .3 + i * .025, .3 + i * .035, 1); await dors(40); } souris("pointerup", .5, .58, 0); await dors(700);
  a = s(); r = await P.rend(); const n2 = await taille(r.b); verifie(n2[0] * n2[1] < n[0] * n[1] * .9, "rognée, elle revient en " + (s() - a).toFixed(1) + " s, " + n2.join("×")); P.ferme(); await dors(300);
  note("== film"); a = s(); const F = await atelierOuvre("montage", [atelierOuvre.deMedia(fi)]); verifie(F && !F.mort && !dial(), "FilmCraft s'ouvre en " + (s() - a).toFixed(1) + " s (" + mot() + dial() + ")"); const f = await F.film(); verifie(f && f.durationFrames > 50, "la vidéo est dans la ligne de temps, " + (f && [f.settings.width, f.settings.height, f.durationFrames].join("×")));
  a = s(); const v = await F.sors(f, { taille: 1, qualite: "normale", son: false }), t = s() - a; verifie(v.size > 5e4, "le mp4 sort en " + t.toFixed(1) + " s pour " + (f.durationFrames / 25).toFixed(1) + " s de film, " + Math.round(v.size / 1024) + " Ko");
  const clair = async (u, q) => { const e = document.createElement("video"); e.muted = true; e.playsInline = true; e.preload = "auto"; e.src = u; document.body.appendChild(e); await Promise.race([new Promise(g => { e.onloadeddata = e.onerror = g; }), dors(6000)]); e.currentTime = q; await Promise.race([new Promise(g => { e.onseeked = g; }), dors(4000)]); await dors(250); const k = document.createElement("canvas"); k.width = 16; k.height = 9; const g = k.getContext("2d"); g.drawImage(e, 0, 0, 16, 9); const d = g.getImageData(0, 0, 16, 9).data, m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) for (let j = 0; j < 3; j++) m[j] += d[i + j] / 144; const l = [e.duration, e.videoWidth, e.videoHeight]; e.remove(); return [l, m.map(Math.round)]; };
  const origine = URL.createObjectURL(await (await fetch(fi.url)).blob()), v1 = await clair(origine, 1), v2 = await clair(URL.createObjectURL(v), 1); verifie(Math.abs(v2[0][0] - v1[0][0]) < .1 && v2[0][1] === v1[0][1], "il se lit : " + v2[0].join(" ")); verifie(v1[1].every((x, i) => Math.abs(x - v2[1][i]) < 6), "mêmes couleurs que l'original (" + v1[1] + " → " + v2[1] + ")"); F.ferme();
  clearInterval(guet); return "essai des ateliers réussi en " + s() + " s, " + machine + " : " + faits.join(" ; ") + "\nsuite, journal : " + journal.join(" ; ").slice(0, 1400);
} catch (e) {
  clearInterval(guet); throw new Error(((e && e.message) || e) + " · " + machine + " · fait : " + faits.join(" ; ") + " · boîte : " + dial() + " · journal : " + journal.slice(-14).join(" ; "));
}
