/* Origami Atelier : les photos vivantes. Une image (ou une vidéo) redessinée point par point par la carte graphique : elle se plie, glitche, s'imprime, coule…
   Sert au site (collé par mep.py dans les pages qui en ont, avec les seuls effets qu'elles montrent) et à l'éditeur (« Voir », les petites images).

     MepPhotos.pose(doc, [{ s: sélecteur, tous, d: réglages }])   les réglages : voir anime-photos.js (photoCompile)
     MepPhotos.joue(doc, e, s)          « Voir » : l'image e (ou toutes) vit s secondes dans l'éditeur
     MepPhotos.vignette(toile, d, img)  rend f(t, E), qui dessine l'image img avec cet effet dans une petite toile
     MepPhotos.va()                     la carte graphique répond

   L'image du site ne bouge pas : une toile se pose par-dessus, à côté d'elle (<mep-ph>), et suit sa place, sa taille, ses filtres. Sans carte graphique, si l'image
   vient d'un site qui ne prête pas ses points, ou pour qui demande moins de mouvement quand l'effet n'est qu'un passage, il reste l'image, telle quelle.

   Un effet : EFFETS.nom = { m: la marge dont il a besoin autour de l'image (part du petit côté), nu: 1 s'il laisse des trous, t0: le moment de sa pose, du: ce que dure son
   passage (secondes), c: [le code] }, entre deux marques. Le code rend la couleur du point p (en pixels de la page, depuis le coin de l'image), u étant p en parts
   d'image. E : combien l'effet agit, de 0 (l'image intacte, au point près) à 1 ; F : E × la force ; t, n, k, a, choix : le temps, le nombre, la taille, le sens (radians)
   et la variante réglés ; m : la souris (x, y, présence), m2 : la même, qui traîne ; cl : le dernier clic (x, y, son âge) ; c0 à c3 les couleurs ; W, H, S : largeur, hauteur,
   petit côté. im(u) : l'image, transparente hors de son cadre ; ph(u) : l'image, prolongée par son bord ; fl(u) : la même, très floue. */
var MepPhotos = (function () {
  "use strict";
  var EFFETS = {}, TAU = Math.PI * 2, max = Math.max, min = Math.min, borne = function (v, a, b) { return v < a ? a : v > b ? b : v; }, doux = function (v) { v = borne(v, 0, 1); return v * v * (3 - 2 * v); };
  var TETE = "#extension GL_OES_standard_derivatives:enable\nprecision highp float;uniform sampler2D tex,flou;uniform vec2 taille,m2;uniform float px,haut,marge,t,E,f,n,k,a,g,choix;uniform vec3 m,cl;uniform vec4 c0,c1,c2,c3;float S,F;\n" +
    "#define W taille.x\n#define H taille.y\n" +
    "float h1(float p){p=fract(p*.1031+g*.0173);p*=p+33.33;p*=p+p;return fract(p);}float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031+g*.0131);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}" +
    "float br(vec2 p){vec2 i=floor(p),d=p-i;d=d*d*d*(d*(d*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1.,0.)),d.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),d.x),d.y)*2.-1.;}" +
    "float nu(vec2 p){float v=0.,q=.5;for(int i=0;i<4;i++){v+=q*br(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.7;q*=.5;}return v;}" +
    "vec2 tn(vec2 p,float b){float s=sin(b),c=cos(b);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}float net(float v){float w=fwidth(v)*.75+1e-5;return smoothstep(-w,w,v);}" +
    "vec3 ph(vec2 u){return texture2D(tex,clamp(u,0.,1.)).rgb;}vec3 fl(vec2 u){return texture2D(flou,clamp(u,0.,1.)).rgb;}vec2 mi(vec2 u){return abs(mod(u+1.,2.)-1.);}" +
    "vec4 im(vec2 u){vec2 d=min(u,1.-u)*taille*px;vec4 c=texture2D(tex,clamp(u,0.,1.));c.a*=clamp(d.x+.5,0.,1.)*clamp(d.y+.5,0.,1.);return c;}" +
    "vec4 sur(vec4 a,vec4 b){float o=a.a+b.a*(1.-a.a);return vec4((a.rgb*a.a+b.rgb*b.a*(1.-a.a))/max(o,1e-4),o);}vec3 rampe(float v){v=clamp(v,0.,1.)*3.;return v<1.?mix(c0.rgb,c1.rgb,v):v<2.?mix(c1.rgb,c2.rgb,v-1.):mix(c2.rgb,c3.rgb,v-2.);}\n";
  var UNIS = ["tex", "flou", "taille", "m2", "px", "haut", "marge", "t", "E", "f", "n", "k", "a", "g", "choix", "m", "cl", "c0", "c1", "c2", "c3"];

  /* ---------- une seule toile WebGL pour toutes les photos ---------- */
  var c = null, gl = null, mort = false, pret = {}, age = 0, repris = 0, attend = 0;
  function prend() {
    if (gl && !gl.isContextLost()) return gl; if (gl) { gl = null; pret = {}; } if (mort || Date.now() < attend) return null;
    attend = Date.now() + Math.min(30000, 300 << repris++); c = document.createElement("canvas"); c.width = c.height = 16; var o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" };
    try { gl = c.getContext("webgl", o) || c.getContext("experimental-webgl", o); } catch (e) {} if (!gl) { mort = true; return null; } if (gl.isContextLost()) { gl = null; return null; }
    gl.getExtension("OES_standard_derivatives"); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    c.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); if (ev.target === c) { gl = null; pret = {}; } }); age++; return gl;
  }
  function va() { var G = prend(), q = G && G.createShader(G.VERTEX_SHADER); if (q) G.deleteShader(q); return !!q; }
  function machine(nom) {
    if (pret[nom]) return pret[nom]; var P = gl.createProgram(), un = function (s, q) { var x = P && gl.createShader(s); if (!x) { P = null; return; } gl.shaderSource(x, q); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn("photo " + nom + " : " + gl.getShaderInfoLog(x)); gl.attachShader(P, x); };
    un(gl.VERTEX_SHADER, "attribute vec2 s;void main(){gl_Position=vec4(s,0.,1.);}"); un(gl.FRAGMENT_SHADER, TETE + EFFETS[nom].c.join("\n") + "\nvoid main(){S=min(W,H);F=E*f;vec2 p=vec2(gl_FragCoord.x,haut-gl_FragCoord.y)/px-marge;vec4 o=clamp(rend(p,p/taille),0.,1.);gl_FragColor=vec4(o.rgb*o.a,o.a);}");
    if (!P) return null; gl.bindAttribLocation(P, 0, "s"); gl.linkProgram(P); var M = { p: P, ok: gl.getProgramParameter(P, gl.LINK_STATUS), u: {} }; UNIS.forEach(function (u) { M.u[u] = gl.getUniformLocation(P, u); }); return gl.isContextLost() ? null : pret[nom] = M;
  }
  function texture(T, i, toile) {
    gl.activeTexture(gl.TEXTURE0 + i); if (!T) { T = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, T); [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (x) { gl.texParameteri(gl.TEXTURE_2D, x[0], x[1]); }); } else gl.bindTexture(gl.TEXTURE_2D, T);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, toile); return T;
  }
  var couleur = (function () { var x = null, vu = {}; return function (v) { if (vu[v]) return vu[v]; if (!x) { var t = document.createElement("canvas"); t.width = t.height = 1; x = t.getContext("2d", { willReadFrequently: true }); } x.clearRect(0, 0, 1, 1); x.fillStyle = "#000"; x.fillStyle = v; x.fillRect(0, 0, 1, 1); var d = x.getImageData(0, 0, 1, 1).data; return vu[v] = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255]; }; })();
  var pc = function (v) { return v == null || v === "" ? 1 : v / 100; };
  /* Ce qu'il faut pour peindre une image : ses deux textures (elle, et elle toute floue), refaites quand elle change ou quand la carte graphique les a oubliées. */
  function Peintre(d, cs) {
    var X = EFFETS[d.t], A = { net: null, flou: null, ne: 0, neuf: true }, t1 = document.createElement("canvas"), t2 = document.createElement("canvas"), t3 = document.createElement("canvas"); t2.width = t2.height = 128; t3.width = t3.height = 48;
    var I = { X: X, source: t1, neuf: function () { A.neuf = true; } };
    I.charge = function () {           // vrai si l'image est prête ; lève une erreur si l'image ne prête pas ses points
      if (!prend()) return false; if (A.ne !== age) { A.net = A.flou = null; A.ne = age; A.neuf = true; } if (!A.neuf) return true;
      var x = t2.getContext("2d"), y = t3.getContext("2d"); x.clearRect(0, 0, 128, 128); x.imageSmoothingQuality = "high"; x.drawImage(t1, 0, 0, 128, 128); y.clearRect(0, 0, 48, 48); y.drawImage(t2, 0, 0, 48, 48);
      for (var i = 0; i < 3; i++) { y.globalAlpha = 0.34; y.drawImage(t3, -1, 0); y.drawImage(t3, 1, 0); y.drawImage(t3, 0, -1); y.drawImage(t3, 0, 1); y.globalAlpha = 1; }
      A.net = texture(A.net, 0, t1); A.flou = texture(A.flou, 1, t3); A.neuf = false; return !gl.isContextLost();
    };
    I.peint = function (ctx, o) {      // o : { w, h, marge, q (finesse), t, E, m, m2, cl }
      var M = I.charge() && machine(d.t); if (!M || !M.ok) return false; var toile = ctx.canvas, L = toile.width, Ht = toile.height, u = M.u, i; if (c.width < L) c.width = L; if (c.height < Ht) c.height = Ht;
      gl.viewport(0, 0, L, Ht); gl.useProgram(M.p); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.net); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, A.flou); gl.uniform1i(u.tex, 0); gl.uniform1i(u.flou, 1);
      gl.uniform2f(u.taille, o.w, o.h); gl.uniform1f(u.px, o.q); gl.uniform1f(u.haut, Ht); gl.uniform1f(u.marge, o.marge); gl.uniform1f(u.t, o.t); gl.uniform1f(u.E, o.E); gl.uniform1f(u.f, pc(d.f)); gl.uniform1f(u.n, pc(d.n)); gl.uniform1f(u.k, pc(d.k)); gl.uniform1f(u.a, (+d.a || 0) * Math.PI / 180); gl.uniform1f(u.g, ((+d.g || 1) * 3.71) % 97); gl.uniform1f(u.choix, +d.c || 0);
      var m = o.m || [o.w / 2, o.h / 2, 0], z = o.m2 || m, l = o.cl || [0, 0, 99]; gl.uniform3f(u.m, m[0], m[1], m[2]); gl.uniform2f(u.m2, z[0], z[1]); gl.uniform3f(u.cl, l[0], l[1], l[2]);
      for (i = 0; i < 4; i++) { var C = cs[i % (cs.length || 1)] || [1, 1, 1, 1]; gl.uniform4f(u["c" + i], C[0], C[1], C[2], C[3]); }
      gl.drawArrays(gl.TRIANGLES, 0, 3); if (gl.isContextLost()) return false; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "copy"; ctx.drawImage(c, 0, c.height - Ht, L, Ht, 0, 0, L, Ht); ctx.globalCompositeOperation = "source-over"; return true;
    };
    I.jette = function () { if (gl && A.ne === age) [A.net, A.flou].forEach(function (x) { if (x) gl.deleteTexture(x); }); A.net = A.flou = null; A.ne = 0; };
    return I;
  }
  /* L'image telle que la page la cadre (object-fit, object-position), dans la toile t de L × Ht points. */
  function cadre(t, L, Ht, im, fit, pos) {
    var nw = im.naturalWidth || im.videoWidth || im.width || 1, nh = im.naturalHeight || im.videoHeight || im.height || 1, x = t.getContext("2d"), k, w, h; if (t.width !== L) t.width = L; if (t.height !== Ht) t.height = Ht;
    if (fit === "fill" || !fit) { w = L; h = Ht; } else { k = fit === "cover" ? max(L / nw, Ht / nh) : min(L / nw, Ht / nh); w = nw * k; h = nh * k; }
    var P = (pos || "50% 50%").split(" ").map(function (v, i) { var r = (i ? Ht - h : L - w); return /%$/.test(v) ? r * parseFloat(v) / 100 : /px$/.test(v) ? parseFloat(v) * (i ? Ht : L) / ((i ? t.__h : t.__w) || (i ? Ht : L)) : r / 2; });
    x.clearRect(0, 0, L, Ht); x.imageSmoothingQuality = "high"; x.drawImage(im, P[0], P.length > 1 ? P[1] : (Ht - h) / 2, w, h);
  }

  /* La forme de l'image (sa découpe, ses coins), pour les effets qui en sortent : elle se découpe alors dans ses points, plus dans la page. dx, dy : ce que sa bordure prend. */
  function taille(x, s, w, h, L, Ht, W, H, dx, dy) {
    var v = function (t, n) { var r = 0; String(t).replace(/calc\(|\)/g, "").replace(/- /g, "-").replace(/\+ /g, "").split(/\s+/).forEach(function (q) { var f = parseFloat(q); if (isFinite(f)) r += /%$/.test(q) ? f * n / 100 : f; }); return r; }, mots = function (t) { return t.match(/calc\([^)]*\)|[^\s]+/g) || []; };
    var c = s.clipPath || "", m, D = window.Path2D ? new Path2D() : null, l; if (!D) return; x.setTransform(L / w, 0, 0, Ht / h, 0, 0); x.translate(-dx, -dy);
    if ((m = /^polygon\((?:evenodd,|nonzero,)?\s*(.*)\)$/.exec(c))) { m[1].split(/,(?![^(]*\))/).forEach(function (p, i) { var q = mots(p.trim()); D[i ? "lineTo" : "moveTo"](v(q[0], W), v(q[1], H)); }); D.closePath(); }
    else if ((m = /^path\((?:evenodd,|nonzero,)?\s*["'](.*)["']\)$/.exec(c))) D = new Path2D(m[1]);
    else if ((m = /^(ellipse|circle)\((.*?)(?: at (.*))?\)$/.exec(c))) { l = mots(m[2]); var o = mots(m[3] || "50% 50%"); D.ellipse(v(o[0], W), v(o[1], H), l[0] ? v(l[0], m[1] === "circle" ? Math.hypot(W, H) / Math.SQRT2 : W) : W / 2, l[0] ? v(l[1] || l[0], m[1] === "circle" ? Math.hypot(W, H) / Math.SQRT2 : H) : H / 2, 0, 0, TAU); }
    else { l = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"].map(function (k) { return v((s["border" + k + "Radius"] || "0").split(" ")[0], W); }); if (!l.some(function (r) { return r > 0.5; }) || !D.roundRect) { x.setTransform(1, 0, 0, 1, 0, 0); return; } D.roundRect(0, 0, W, H, l.map(function (r) { return min(r, W / 2, H / 2); })); }
    x.globalCompositeOperation = "destination-in"; x.fillStyle = "#000"; x.fill(D); x.globalCompositeOperation = "source-over"; x.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---------- les photos posées dans une page ---------- */
  var FIN = 2.4e6;
  /* L'image s'efface sous un effet qui a des trous ou qui la déborde : elle glisse hors de son cadre, sa bordure et son ombre restent. Sa vraie place est gardée dans __mepPos. */
  function cacheImage(img, oui) {
    var win = img.ownerDocument.defaultView, s = img.style, lent = win && !/^0s(, 0s)*$/.test(win.getComputedStyle(img).transitionDuration), t = s.getPropertyValue("transition"), p = s.getPropertyPriority("transition"); if (lent) s.setProperty("transition", "none", "important");
    if (oui) { if (img.__mepPos == null) img.__mepPos = s.getPropertyValue("object-position"); s.setProperty("object-position", "-99999px 0px", "important"); } else if (img.__mepPos != null) { if (img.__mepPos) s.setProperty("object-position", img.__mepPos); else s.removeProperty("object-position"); img.__mepPos = null; }
    if (lent) { void win.getComputedStyle(img).objectPosition; if (t) s.setProperty("transition", t, p); else s.removeProperty("transition"); } if (!img.getAttribute("style")) img.removeAttribute("style");
  }
  function position(img) { var win = img.ownerDocument.defaultView, c = img.__mepPos != null, r; if (c) cacheImage(img, false); r = win.getComputedStyle(img).objectPosition || "50% 50%"; if (c) cacheImage(img, true); return r; }
  function Photo(P, e, img, x) {
    var doc = P.doc, win = P.win, d = x.d, X = EFFETS[d.t], cacher = false, ote = false, m = doc.createElement("mep-ph"), toile = doc.createElement("canvas"), ctx = toile.getContext("2d"), V = d.v == null || d.v === "" ? 1 : d.v / 100, film = img.tagName === "VIDEO";
    var I = { e: e, img: img, m: m, d: d, cle: x.cle, vu: false, joue: false, jusqua: 0, debut: 0 }, T = x.temps != null ? x.temps : X.t0 || 6.3, E = 0, pose = null, w = 0, h = 0, q = 1, mg = 0, zoom = 1, finesse = 1, lent = 0, peine = 0, avant = 0, tic = 9, montre = false, perdu = false, secours = null, vide = true, M = [0, 0, 0], M2 = [0, 0], clic = null, parti = false, chrono = -1, vue = "", sac = d.sac || 0;
    var ph = Peintre(d, x.cs); m.setAttribute("aria-hidden", "true"); m.appendChild(toile); m.style.setProperty("opacity", "0", "important"); I.temps = function () { return T; };
    /* le calque à côté de l'image, à sa place */
    var voisin = img.parentNode.tagName === "PICTURE" ? img.parentNode : img, v = voisin.nextElementSibling; while (v && win.getComputedStyle(v).position === "static") v = v.nextElementSibling;      // une légende posée sur l'image reste devant
    if (v) voisin.parentNode.insertBefore(m, voisin.nextSibling); else voisin.parentNode.appendChild(m);
    var ecrit = function (t) { var cle = JSON.stringify(t); if (cle === pose) return; pose = cle; for (var k in t) if (t[k] != null && t[k] !== "" && (k !== "opacity" || montre)) m.style.setProperty(k, t[k], "important"); else if (k === "visibility") m.style.removeProperty(k); };
    I.place = function () {
      var s = win.getComputedStyle(img), cl = img.clientLeft, ct = img.clientTop, pl = parseFloat(s.paddingLeft) || 0, pt = parseFloat(s.paddingTop) || 0, nw = img.clientWidth - pl - (parseFloat(s.paddingRight) || 0), nh = img.clientHeight - pt - (parseFloat(s.paddingBottom) || 0), L = img.offsetLeft, Y = img.offsetTop;
      if (m.offsetParent && img.offsetParent !== m.offsetParent) { var o = img.offsetParent, b = m.offsetParent; while (o && o !== b && b.contains(o)) { L += o.offsetLeft + o.clientLeft; Y += o.offsetTop + o.clientTop; o = o.offsetParent; } }
      if (nw < 4 || nh < 4) { w = 0; return false; } var r = img.getBoundingClientRect(); cacher = !!(X.m || X.nu || s.opacity < 0.99 || s.mixBlendMode !== "normal"); zoom = r.width && img.offsetWidth && s.rotate === "none" && !/matrix/.test(s.transform) ? r.width / img.offsetWidth : 1;
      var g = Math.ceil((X.m || 0) * min(nw, nh) * min(1.6, max(0.4, pc(d.f)))), org = s.transformOrigin.split(" ").map(parseFloat), dx = cl + pl - g, dy = ct + pt - g;
      ecrit({ left: L + dx + "px", top: Y + dy + "px", width: nw + 2 * g + "px", height: nh + 2 * g + "px", "z-index": parseInt(s.zIndex) || 0, visibility: s.visibility === "hidden" ? "hidden" : "", transform: s.transform, translate: s.translate, rotate: s.rotate, scale: s.scale, "transform-origin": org[0] - dx + "px " + (org[1] - dy) + "px", "border-radius": g ? "0" : s.borderRadius, "clip-path": g ? "none" : s.clipPath, "-webkit-mask": g ? "none" : s.webkitMask || s.mask, filter: cacher ? s.filter : s.filter.replace(/ ?drop-shadow\((?:[^()]|\([^()]*\))*\)/g, "") || "none", opacity: s.opacity, "mix-blend-mode": s.mixBlendMode });
      var change = nw !== w || nh !== h || g !== mg; w = nw; h = nh; mg = g; var Q = min(2, win.devicePixelRatio || 1) * min(1.5, zoom) * finesse; Q = min(Q, Math.sqrt(FIN / ((w + 2 * g) * (h + 2 * g)))); var TW = max(1, Math.round((w + 2 * g) * Q)), TH = max(1, Math.round((h + 2 * g) * Q)); if (toile.width !== TW || toile.height !== TH) { toile.width = TW; toile.height = TH; vide = true; change = true; } q = TW / (w + 2 * g); return change || true;
    };
    var lit = function () {            // l'image, cadrée comme dans la page, prête pour la carte graphique
      var s = win.getComputedStyle(img), pos = position(img);
      var b = min(1, 1700 / max(w, h)) * min(1.7, max(1, q)); ph.source.__w = w; ph.source.__h = h; var L = max(1, Math.round(w * b)), Ht = max(1, Math.round(h * b)); cadre(ph.source, L, Ht, secours || img, s.objectFit, pos); if (mg) taille(ph.source.getContext("2d"), s, w, h, L, Ht, img.offsetWidth, img.offsetHeight, img.clientLeft + (parseFloat(s.paddingLeft) || 0), img.clientTop + (parseFloat(s.paddingTop) || 0)); ph.neuf();
    };
    var voit = function (oui) { if (oui !== montre) { montre = oui; m.style.display = ""; m.style.setProperty("opacity", oui ? pose && JSON.parse(pose).opacity || "1" : "0", "important"); } if ((oui && cacher) !== ote) { ote = oui && cacher; cacheImage(img, ote); } };
    I.neuve = function () { vide = true; };
    var prete = function () { return film ? img.readyState > 1 : img.complete && img.naturalWidth > 0; };
    /* Une image d'un autre site ne prête pas ses points à la carte graphique, sauf si ce site le permet : on la lui demande une fois ainsi. */
    var demande = function () { if (film || secours || perdu === 2) { perdu = true; return; } perdu = 2; var z = new win.Image(); z.crossOrigin = "anonymous"; z.onload = function () { secours = z; perdu = false; vide = true; I.fige(); P.reveille(); }; z.onerror = function () { perdu = true; }; z.src = img.currentSrc || img.src; };
    I.dessine = function () {
      if (perdu || !prete()) { voit(false); return false; } if (E < 0.003) { voit(false); return true; } if (!w && !I.place()) return false;
      try { if (vide || film && !img.paused) { lit(); vide = false; } if (!ph.peint(ctx, { w: w, h: h, marge: mg, q: q, t: T, E: E, m: M, m2: M2, cl: clic ? [clic.x, clic.y, (P.nu - clic.t) / 1000] : null })) { voit(false); return false; } } catch (err) { voit(false); if (err && err.name === "SecurityError") demande(); else { perdu = true; console.warn(err); } return false; }
      voit(true); return true;
    };
    /* Combien l'effet agit, selon « Quand » (d.q) : toujours, sous la souris, sauf sous la souris, selon la place à l'écran, ou le temps d'un passage (quand elle paraît, au clic). */
    var DU = X.du || 2.2, repos = function () { return !d.q || d.q === "sauf" ? 1 : 0; };
    var vise = function (r, dt) {
      var z = P.nu, vh = win.innerHeight || 1, la = P.sla && P.sx >= r.left && P.sx <= r.right && P.sy >= r.top && P.sy <= r.bottom, y = (r.top + r.height / 2) / vh; if (P.doigt) la = y > 0.28 && y < 0.72;
      if (I.joue) la = (z - I.debut) % 5200 > 700 && (z - I.debut) % 5200 < 3600;
      if (d.q === "defil") return I.joue ? 0.5 + 0.5 * Math.cos((z - I.debut) / 700) : doux((Math.abs(y - 0.5) / (0.5 + r.height / 2 / vh) - 0.12) / 0.6);
      if (/^(une|chaque|clic)$/.test(d.q || "")) {
        if (I.joue) { if (chrono < 0) chrono = 0; } else if (d.q === "clic") { var k = P.clics[P.clics.length - 1]; if (k && k.t > (I.dernier || 0) && k.x >= r.left && k.x <= r.right && k.y >= r.top && k.y <= r.bottom) { I.dernier = k.t; chrono = 0; } } else if (!parti) { if (r.top < vh * 0.86 && r.bottom > vh * 0.1) { parti = true; chrono = 0; } else return 1; }
        if (chrono < 0) return 0; chrono += dt * (V || 1); if (chrono >= DU) { chrono = -1; return 0; } var s = chrono / DU; return d.q === "clic" ? doux(min(s * 6, 1)) * (1 - doux(max(0, (s - 0.15) / 0.85))) : 1 - doux(s);
      }
      return d.q === "survol" ? (la ? 1 : 0) : d.q === "sauf" ? (la ? 0 : 1) : 1;
    };
    var souris = function (r, dt) {
      var k = d.sk == null ? 1 : d.sk / 100, X0, Y0, la; if (I.joue) { var s = (P.nu - I.debut) / 1000; X0 = w * (0.5 + 0.34 * Math.sin(s * 1.4)); Y0 = h * (0.5 + 0.28 * Math.sin(s * 2.1 + 0.7)); la = s > 0.5 && I.jusqua - P.nu > 600; } else { var ex = w / (r.width || 1), ey = h / (r.height || 1); X0 = (P.sx - r.left) * ex; Y0 = (P.sy - r.top) * ey; la = P.sla && P.sx >= r.left - 40 && P.sx <= r.right + 40 && P.sy >= r.top - 40 && P.sy <= r.bottom + 40; }
      if (la) { if (M[2] < 0.02) { M[0] = M2[0] = X0; M[1] = M2[1] = Y0; } var a = 1 - Math.pow(0.0006, dt); M[0] += (X0 - M[0]) * a; M[1] += (Y0 - M[1]) * a; } var b = 1 - Math.pow(0.03, dt); M2[0] += (M[0] - M2[0]) * b; M2[1] += (M[1] - M2[1]) * b; M[2] += ((la ? k : 0) - M[2]) * min(1, dt * 4);
      var l = P.clics[P.clics.length - 1]; if (l && (!clic || l.t > clic.t) && l.x >= r.left && l.x <= r.right && l.y >= r.top && l.y <= r.bottom) clic = { x: (l.x - r.left) * w / r.width, y: (l.y - r.top) * h / r.height, t: l.t };
    };
    I.avance = function (nu) {
      var vrai = avant ? (nu - avant) / 1000 : 0.016, dt = min(vrai, 0.06); if (avant && vrai < 0.0135) return; avant = nu; var r = img.getBoundingClientRect(); I.place(); if (!w) return;
      var B = vise(r, dt), passe = /^(une|chaque|clic|defil)$/.test(d.q || ""); E = passe || I.joue && d.q === "defil" ? B : E + (B - E) * min(1, dt * 5); if (Math.abs(B - E) < 0.002) E = B; souris(r, dt); T += dt * V; if (E < 0.003 && !montre) return;
      if (sac) { tic += dt; if (tic < 1 / sac && montre && E >= 0.003) return; tic = 0; } I.dessine();
      if (vrai < 0.25) { lent = lent * 0.95 + vrai * 0.05; if (lent > 0.029 && ++peine > 45) { peine = 0; lent = 0.016; if (finesse > 0.6) { finesse *= 0.75; I.place(); vide = true; } else if (!sac) sac = 12; } }      // l'ordinateur peine : une toile moins fine, puis douze images par seconde
    };
    I.fige = function () {             // immobile : l'effet qui dure se montre dans sa pose, l'effet qui passe laisse l'image intacte
      avant = 0; if (!I.joue) { E = P.edition() || P.calme ? repos() : /^(une|chaque)$/.test(d.q || "") && !parti ? 1 : E || repos(); M[2] = 0; if (P.edition() || P.calme) T = X.t0 || 6.3; } if (P.edition()) { var s = win.getComputedStyle(img), l = [s.objectFit, position(img), s.clipPath, s.borderRadius].join("|"); if (l !== vue) { vue = l; vide = true; } } if (I.place() && w) I.dessine();
    };
    I.sort = function () { if (d.q === "chaque") { parti = false; chrono = -1; } };
    I.reprend = function () { avant = 0; }; I.va = function (nu) { return I.vu && !P.calme && !perdu && (!P.edition() || nu < I.jusqua); };
    I.fini = function () { if (ote) cacheImage(img, false); ph.jette(); m.remove(); }; I.commence = function () { chrono = -1; E = repos(); };
    return I;
  }
  function Page(doc) {
    var win = doc.defaultView, P = { doc: doc, win: win, l: [], clics: [], sx: -1e4, sy: -1e4, sla: false, h: 0, nu: 0, calme: !!(win.matchMedia && win.matchMedia("(prefers-reduced-motion: reduce)").matches), doigt: !!(win.matchMedia && win.matchMedia("(hover: none)").matches) };
    P.edition = function () { return doc.documentElement.classList.contains("mep-edit"); };
    var image = function (nu) { P.h = 0; P.nu = nu; var encore = false; P.l.forEach(function (I) { if (I.va(nu)) { encore = true; I.avance(nu); } else if (I.joue && nu >= I.jusqua) { I.joue = false; I.fige(); } }); if (encore) P.h = win.requestAnimationFrame(image); };
    P.reveille = function () { if (P.h) return; P.l.forEach(function (I) { I.reprend(); }); P.h = win.requestAnimationFrame(image); };
    P.voit = win.IntersectionObserver ? new win.IntersectionObserver(function (L) { L.forEach(function (x) { P.l.forEach(function (I) { if (I.img !== x.target) return; var avant = I.vu; I.vu = x.isIntersecting; if (I.vu && !avant) { I.fige(); P.reveille(); } else if (!I.vu && avant) I.sort(); }); }); }, { rootMargin: "60px 0px" }) : null;
    P.taille = win.ResizeObserver ? new win.ResizeObserver(function (L) { L.forEach(function (x) { P.l.forEach(function (I) { if (I.img === x.target && I.vu) { I.neuve(); I.place(); if (P.calme || P.edition()) I.fige(); } }); }); }) : null;
    var ici = function (ev) { P.sx = ev.clientX; P.sy = ev.clientY; P.sla = true; }, non = function () { P.sla = false; };
    doc.addEventListener("pointermove", ici, { passive: true }); doc.addEventListener("pointerdown", function (ev) { ici(ev); P.clics.push({ x: ev.clientX, y: ev.clientY, t: win.performance.now() }); if (P.clics.length > 6) P.clics.shift(); }, { passive: true });
    doc.addEventListener("pointerup", function (ev) { if (ev.pointerType === "touch") non(); }, { passive: true }); doc.addEventListener("pointercancel", non, { passive: true }); doc.documentElement.addEventListener("mouseleave", non);
    win.addEventListener("resize", function () { P.l.forEach(function (I) { if (I.vu) { I.neuve(); I.fige(); } }); });
    if (win.MutationObserver) new win.MutationObserver(function () { P.l.forEach(function (I) { if (!I.vu) return; if (P.edition()) I.fige(); else I.commence(); }); P.reveille(); }).observe(doc.documentElement, { attributes: true, attributeFilter: ["class"] });
    P.charge = function (ev) { P.l.forEach(function (I) { if (I.img === ev.target) { I.neuve(); if (I.vu) { I.fige(); P.reveille(); } } }); };
    return P;
  }
  var cible = function (e) { return !e ? null : /^(IMG|VIDEO)$/.test(e.tagName) ? e : e.tagName === "PICTURE" || e.tagName === "MEP-A" ? e.querySelector("img,video") : null; };
  function pose(doc, liste) {          // appelé par applique.js à chaque rendu : un calque par image, gardé tel quel tant que rien n'a changé pour elle
    var P = doc.__mepP; if (!P) { if (!liste || !liste.length) return; P = doc.__mepP = Page(doc); } var garde = [];
    (liste || []).forEach(function (x) {
      var L = []; try { L = x.tous ? [].slice.call(doc.querySelectorAll(x.s), 0, 40) : [doc.querySelector(x.s)]; } catch (e) {}
      L.forEach(function (e) {
        var img = cible(e); if (!img || !x.d || !EFFETS[x.d.t] || garde.some(function (I) { return I.img === img; })) return; var I = P.l.filter(function (I) { return I.img === img; })[0], st = P.win.getComputedStyle(e);
        var cs = (x.d.cs || []).map(function (v) { var r = /^var\((--[\w-]+)(?:,(.+))?\)$/.exec(v); return r ? st.getPropertyValue(r[1]).trim() || r[2] || "#fff" : v; }), cle = JSON.stringify([x.d, cs]);
        if (!I || I.cle !== cle || !I.m.isConnected) {
          var n = { vu: false }; if (I) { n = { vu: I.vu, joue: I.joue, jusqua: I.jusqua, debut: I.debut, t: I.d.t === x.d.t ? I.temps() : null }; I.fini(); P.l.splice(P.l.indexOf(I), 1); }
          I = Photo(P, e, img, { d: x.d, cs: cs.map(couleur), cle: cle, temps: n.t }); I.vu = n.vu; I.joue = !!n.joue; I.jusqua = n.jusqua || 0; I.debut = n.debut || 0; P.l.push(I); if (!img.__mepP) { img.__mepP = 1; img.addEventListener(img.tagName === "VIDEO" ? "loadeddata" : "load", P.charge); if (P.voit) P.voit.observe(img); if (P.taille) P.taille.observe(img); } if (!P.voit) I.vu = true; if (I.vu) { I.fige(); P.reveille(); }
        } else if (I.vu && P.edition()) { if (I.joue) I.neuve(); else I.fige(); }
        garde.push(I);
      });
    });
    P.l.slice().forEach(function (I) { if (garde.indexOf(I) >= 0 && I.img.isConnected) return; P.l.splice(P.l.indexOf(I), 1); I.fini(); if (I.img.__mepP) { I.img.__mepP = 0; I.img.removeEventListener(I.img.tagName === "VIDEO" ? "loadeddata" : "load", P.charge); if (P.voit) P.voit.unobserve(I.img); if (P.taille) P.taille.unobserve(I.img); } });
  }
  function joue(doc, e, s) { var P = doc.__mepP; if (!P) return 0; var nu = P.win.performance.now(), n = 0, x = cible(e); P.l.forEach(function (I) { if (e && I.img !== x) return; n++; I.commence(); I.debut = nu; I.joue = true; I.jusqua = nu + (s || 7) * 1000; I.reprend(); }); P.reveille(); return n; }
  function arrete(doc) { var P = doc && doc.__mepP; if (P) P.l.forEach(function (I) { if (I.joue) { I.jusqua = 0; I.joue = false; I.fige(); } }); }
  function vignette(toile, d, img, w) {      // w : la largeur que l'image croit avoir ; rend f(t, E, souris)
    var X = EFFETS[d.t], q = toile.width / w, h = toile.height / q, g = Math.round((X.m || 0) * min(w, h) * 0.62 * q) / q, ph = Peintre(d, (d.cs || ["#fff"]).map(couleur)), x = toile.getContext("2d"), L = Math.round((w - 2 * g) * q), Ht = Math.round((h - 2 * g) * q); cadre(ph.source, L, Ht, img, "cover", "50% 50%");
    var f = function (t, E, m, m2) { return ph.peint(x, { w: w - 2 * g, h: h - 2 * g, marge: g, q: q, t: t, E: E == null ? 1 : E, m: m, m2: m2 }); }; f.w = w - 2 * g; f.h = h - 2 * g; f.jette = ph.jette; return f;
  }
  /* ---------- les effets ---------- */

  // papier
/*[accordeon]*/
  EFFETS.accordeon = { m: 0.06, nu: 1, t0: 1.2, du: 2.4, c: [
    "vec4 rend(vec2 p,vec2 u){bool s=choix>.5;vec2 q=s?p.yx:p,R=s?taille.yx:taille;float N=max(2.,floor(8.*n+.5)),w=R.x/N,b=clamp(F*(.62+.3*sin(t*.9)-.45*m.z*E),0.,1.35),c=cos(b),x=(q.x-R.x*.5)/c+R.x*.5,i=floor(x/w),r=fract(x/w),o=mod(i,2.),z=(o<.5?r:1.-r)*sin(b)*w;",
    "float y=(q.y-R.y*.5)/(1.+(z-w*.3*sin(b))/(R.y*1.1))+R.y*.5;vec2 v=vec2(x,y)/R;vec4 c4=im(s?v.yx:v);float d=min(r,1.-r)*w;c4.rgb*=(o<.5?1.-.46*sin(b):1.+.14*sin(b))*(1.-.3*sin(b)*exp(-d*.35));return c4;}"] };
/*[/accordeon]*/
/*[miura]*/
  EFFETS.miura = { m: 0.06, nu: 1, t0: 2, du: 2.4, c: [
    "vec4 rend(vec2 p,vec2 u){float b=F*(.72+.28*sin(t*.8)-.4*m.z);vec2 C=vec2(W/(6.*n),W/(6.*n)*1.05*k),q=(p-taille*.5)*(1.+.1*b);float X=q.x/C.x,tx=abs(fract(X*.5)*2.-1.),sx=sign(fract(X*.5)-.5),y=q.y+(tx-.5)*C.y*.75*b,Y=y/C.y,ty=abs(fract(Y*.5)*2.-1.),sy=sign(fract(Y*.5)-.5);",
    "vec2 v=(vec2(q.x+(ty-.5)*C.x*.3*b*sx,y)+taille*.5)/taille;vec4 c=im(v);float e=min(min(tx,1.-tx)*C.x,min(ty,1.-ty)*C.y);c.rgb*=1.+b*(sx*.15+sy*.2+sx*sy*.08);c.rgb+=b*.13*exp(-e*.6);return c;}"] };
/*[/miura]*/
/*[froisse]*/
  EFFETS.froisse = { m: 0.03, nu: 1, t0: 3, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){float s=S*.2*k/sqrt(n),A=9.,B=9.;vec2 q=p/s,G=vec2(0.);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=floor(q)+vec2(float(i),float(j)),c=o+.5+.42*vec2(sin(t*.35+h2(o)*40.),cos(t*.3+h2(o+9.)*40.));float d=length(q-c);if(d<A){B=A;A=d;G=o;}else if(d<B)B=d;}",
    "vec2 N=vec2(h2(G+3.),h2(G+17.))*2.-1.;float r=.7+.3*sin(t*.8+h2(G)*6.);N*=r;vec2 L=mix(vec2(cos(t*.4),sin(t*.4)),normalize(p-m.xy+.1),m.z);vec4 c=im(u+N*S*.045*F/taille);c.rgb*=1.+dot(N,L)*.55*F;c.rgb+=F*.16*exp(-(B-A)*s*.3);return c;}"] };
/*[/froisse]*/
/*[corne]*/
  EFFETS.corne = { m: 0.04, nu: 1, t0: 1.3, du: 2, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 q=p;bool gx=mod(choix,2.)>.5,hy=choix>1.5;if(gx)q.x=W-q.x;if(hy)q.y=H-q.y;vec2 M=m.xy;if(gx)M.x=W-M.x;if(hy)M.y=H-M.y;vec2 d=normalize(vec2(1.,.75+.25*sin(t*.6)));float L=S*F*k*(.3+.08*sin(t*1.3)),s=dot(taille-q,d),lm=dot(taille-M,d);L=mix(L,clamp(lm*.5+S*.12,0.,S*.8)*F,m.z*step(lm,S*1.5));",
    "if(s<L)return vec4(0.);vec2 w=q+d*2.*(s-L);vec2 o=w/taille;if(s<2.*L+2.&&w.x>-1.&&w.y>-1.&&w.x<W+1.&&w.y<H+1.&&L>1.){float e=(s-L)/L;vec2 v=o;if(gx)v.x=1.-v.x;if(hy)v.y=1.-v.y;vec4 c=im(v);return vec4(mix(c0.rgb,c.rgb,.1)*(.62+.38*smoothstep(0.,.3,e)+.08*smoothstep(.1,.2,e)*(1.-smoothstep(.2,.45,e))),c.a);}",
    "vec4 c=im(u);float z=max(max(-w.x,-w.y),max(w.x-W,w.y-H));if(s<2.4*L)c.rgb*=1.-.45*E*exp(-max(z,0.)/(S*.035));return c;}"] };
/*[/corne]*/
/*[dechire]*/
  EFFETS.dechire = { m: 0.14, nu: 1, t0: 2.2, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){bool s=choix>.5;vec2 q=s?p.yx:p,R=s?taille.yx:taille;float N=max(2.,floor(5.*n+.5)),h=R.y/N,y=q.y+(br(vec2(q.x*.022,3.))*9.+br(vec2(q.x*.14,9.))*3.+br(vec2(q.x*.5,5.))*1.2)*min(1.,E*4.)*k,i=clamp(floor(y/h),0.,N-1.),r=y-i*h;",
    "float o=(h1(i*7.+2.)-.5)*R.x*.2*F*(.75+.35*sin(t*.7+i*2.1))+(m.z*(mod(i,2.)*2.-1.)*12.*F),b=(h1(i+5.)-.5)*.07*F;vec2 v=vec2(q.x-o,q.y-(q.x-R.x*.5)*b)/R;vec4 c=im(s?v.yx:v);float e=min(i<.5?99.:r,i>N-1.5?99.:h-r),j=F*(2.6+2.2*br(vec2(q.x*.3,i*9.)));c.a*=smoothstep(j*.5-.8,j*.5+.8,e+step(E,.002)*9.);c.rgb=mix(c0.rgb*(.86+.14*br(q*.8)),c.rgb,smoothstep(j*1.9,j*2.3+.5,(i>N-1.5?99.:h-r)+step(E,.002)*9.));return c;}"] };
/*[/dechire]*/
/*[bandes]*/
  EFFETS.bandes = { m: 0.16, nu: 1, t0: 2.4, du: 1.9, c: [
    "vec4 rend(vec2 p,vec2 u){bool s=choix>.5;vec2 q=s?p.yx:p,R=s?taille.yx:taille;float N=max(2.,floor(9.*n+.5)),w=R.x/N,x=q.x+(q.y-R.y*.5)*.1*min(1.,E*5.)*sin(t*.3+1.),i=floor(x/w),o=sin(t*.9+i*2.4+h1(i)*3.)*R.y*.13*F;o+=m.z*F*R.y*.1*exp(-pow((q.x-(s?m.y:m.x))/(R.x*.2),2.))*(mod(i,2.)*2.-1.);",
    "vec2 v=vec2(q.x,q.y-o)/R;vec4 c=im(s?v.yx:v);float e=min(fract(x/w),1.-fract(x/w))*w;c.rgb*=1.-.28*F*exp(-e*.25);return c;}"] };
/*[/bandes]*/
/*[tuiles]*/
  EFFETS.tuiles = { nu: 1, t0: 4.9, du: 2.2, c: [
    "vec4 rend(vec2 p,vec2 u){float w=W/max(2.,floor(8.*n+.5)),l=H/max(1.,floor(H/w+.5));vec2 q=p/vec2(w,l),i=floor(q),r=fract(q)-.5;float o=t*.16-(i.x+i.y)*.045+h2(i)*.05+m.z*exp(-length((i+.5)*vec2(w,l)-m.xy)/(S*.2))*.5,c=fract(o),e=h2(i+7.)*.62,b=min(smoothstep(0.,.13,c)-smoothstep(.5,.63,c),smoothstep(e,e+.36,E))*3.14159,z=cos(b);float x=r.x/max(abs(z),.002);if(abs(x)>.5)return vec4(c2.rgb,c2.a*step(.01,E)*choix);",
    "vec2 v=(i+.5+vec2(x,r.y))*vec2(w,l)/taille;vec4 o4=im(v);if(z<0.){v=(i+.5+vec2(-x,r.y))*vec2(w,l)/taille;o4=im(v);o4.rgb=mix(c0.rgb,c1.rgb,lu(o4.rgb));}o4.rgb*=.55+.45*abs(z);return o4;}"] };
/*[/tuiles]*/
/*[collage]*/
  EFFETS.collage = { m: 0.05, nu: 1, t0: 3.2, du: 1.6, c: [
    "vec4 rend(vec2 p,vec2 u){vec4 o=im(u);float q=floor(t*1.6);for(int j=0;j<10;j++){float i=float(j);if(i>=floor(7.*n*E+.5))break;float z=i*13.+floor((q+i)/3.)*7.;vec2 c=vec2(h1(z+1.),h1(z+2.))*taille,d=S*k*vec2(.1+.16*h1(z+3.),.09+.15*h1(z+4.));vec2 r=tn(p-c,(h1(z+5.)-.5)*.9*f+(h1(z+q)-.5)*.02);vec2 e=d+vec2(br(vec2(r.y*.09,z)),br(vec2(r.x*.09,z+4.)))*2.5-abs(r);float b=min(e.x,e.y);",
    "vec2 w=(c+r*(.5+1.1*h1(z+6.))+(vec2(h1(z+7.),h1(z+8.))-.5)*S*.5)/taille;vec3 x=ph(mi(w));float y=mod(z,3.);x=y<1.?x:y<2.?vec3(smoothstep(.2,.75,lu(x))):mix(c1.rgb,c2.rgb,smoothstep(.1,.8,lu(x)));x=mix(c0.rgb,x,net(b-S*.008));o.rgb*=1.-.4*smoothstep(-S*.03,0.,b)*o.a;o=sur(vec4(x,net(b)),o);}return o;}"] };
/*[/collage]*/
/*[lames]*/
  EFFETS.lames = { nu: 1, t0: 3, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){bool s=choix>.5;vec2 q=s?p.yx:p,R=s?taille.yx:taille;float h=R.y/max(2.,floor(10.*n+.5)),i=floor(q.y/h),r=fract(q.y/h)-.5,b=clamp(F*(.55+.55*sin(t*.9+i*.38))*1.25*(1.-m.z*exp(-abs((i+.5)*h-(s?m.x:m.y))/(R.y*.18))),0.,1.5),c=cos(b);if(abs(r)>c*.5+.002)return vec4(0.);",
    "vec2 v=vec2((q.x-R.x*.5)/(1.+r*sin(b)*.16)+R.x*.5,(i+.5+r/c)*h)/R;vec4 o=im(s?v.yx:v);o.rgb*=1.-sin(b)*(.25-r*.7);return o;}"] };
/*[/lames]*/
/*[couches]*/
  EFFETS.couches = { t0: 3, du: 1.6, c: [
    "float n2(vec2 p,vec2 d){p+=d;float r=S*.011/max(k,.1);vec3 c=ph(p/taille)+ph((p+vec2(r,r*.4))/taille)+ph((p+vec2(-r*.4,r))/taille)+ph((p-vec2(r,r*.4))/taille)+ph((p-vec2(-r*.4,r))/taille);return lu(mix(c*.2,fl(p/taille),.22));}",
    "vec4 rend(vec2 p,vec2 u){vec2 D=mix(vec2(sin(t*.6),cos(t*.47))*S*.02,(m.xy/taille-.5)*S*.07,m.z)*f;p+=vec2(br(p*.05),br(p*.05+20.))*1.6;float L=floor(5.*n+.5);vec3 c=rampe(0.);for(int j=1;j<9;j++){float i=float(j);if(i>L)break;float h=i/(L+1.)*.86+.03;vec2 d=D*(i-L*.5);float o=n2(p,d-vec2(-.55,-.8)*S*.022)-h,v=n2(p,d)-h;c*=1.-.5*smoothstep(-.035,.02,o);c=mix(c,rampe(i/L),net(v));}return vec4(mix(ph(u),c,E),im(u).a);}"] };
/*[/couches]*/

  // signal
/*[glitch]*/
  EFFETS.glitch = { m: 0.1, nu: 1, t0: 4.05, du: 1.1, c: [
    "vec4 rend(vec2 p,vec2 u){float q=floor(t*10.),b=clamp(.25+br(vec2(t*.9,2.))*1.3+m.z*.8,0.,1.)*F+F*.12,dx=0.,v=0.;for(int j=0;j<3;j++){float i=float(j),h=S*(.05+.11*i)*k,l=floor((p.y+h1(q+i*9.)*S)/h),r=h2(vec2(l,q+i*31.));if(r>1.-.3*n){dx+=(h2(vec2(l+3.,q))-.5)*S*.38*b;if(r>.965)v=1.;}}",
    "float s=(2.+abs(dx)*.14+S*.012*br(vec2(t*6.,8.)))*b;vec2 P=vec2(p.x+dx,p.y);vec4 x=im(P/taille),y=im((P+vec2(s,0.))/taille),z=im((P-vec2(s,0.))/taille);vec4 o=vec4(y.r*y.a,x.g*x.a,z.b*z.a,max(x.a,max(y.a*.7,z.a*.7)));o.rgb/=max(o.a,.001);o.rgb=mix(o.rgb,mix(c0.rgb,c1.rgb,1.-lu(o.rgb)),v*E);return o;}"] };
/*[/glitch]*/
/*[mosh]*/
  EFFETS.mosh = { t0: 5.55, du: 1.6, c: [
    "vec4 rend(vec2 p,vec2 u){float B=max(6.,S*.055*k),T=t*.42+m.z*.3,q=floor(T),r=fract(T);vec2 b=floor(p/B);vec2 v=vec2(br(b*.21+q*7.3),br(b*.19+q*5.1+31.));float z=smoothstep(.05,.45,br(b*.13+q*3.7)+.35*n-.1);vec2 o=u-v*r*F*.3*z*S/taille*1.4;vec3 c=ph(o),e=ph(u)-fl(u);c=mix(c,fl(o)+(c-fl(o))*.7+e*.55,z*r*E);c+=(h2(b+q)-.5)*.12*z*r*F;return vec4(c,im(u).a);}"] };
/*[/mosh]*/
/*[vhs]*/
  EFFETS.vhs = { t0: 6.1, du: 1.4, c: [
    "vec4 rend(vec2 p,vec2 u){float l=floor(p.y/(1.5*k)),q=floor(t*20.),x=br(vec2(p.y*.012,t*1.5))*2.2+br(vec2(p.y*.3,q))*.7,y=fract(t*.1)*1.5-.25,d=abs(u.y-y),w=exp(-d*d*1100.);x+=w*(h2(vec2(l,q))-.2)*S*.16+step(.93,u.y)*br(vec2(l,q))*S*.05+m.z*exp(-abs(p.y-m.y)/18.)*br(vec2(l,q+3.))*26.;",
    "vec2 v=u+vec2(x*F/W,0.);vec3 a=ph(v),c=fl(v+vec2(S*.02*F/W,0.)),b=c+vec3(lu(a)-lu(c))*1.06,s=ph(v+vec2(S*.008*F/W,0.));b=mix(b,vec3(s.r,b.g,ph(v-vec2(S*.008*F/W,0.)).b),.45);b=(b-.5)*1.08+.5+(h2(floor(p/1.5)+q*1.7)-.5)*.17*n;b*=.92+.08*sin(p.y*3.14159/k);b+=w*step(.72,h2(vec2(floor(p.x/9.)+q,l)))*.55;return vec4(mix(ph(u),b,E),im(u).a);}"] };
/*[/vhs]*/
/*[rvb]*/
  EFFETS.rvb = { m: 0.07, nu: 1, t0: 1, du: 1.5, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 d=mix(vec2(cos(t*1.1),sin(t*.8)),clamp((m.xy-taille*.5)/S*2.,-1.,1.),m.z)*S*.045*F,e=tn(d,2.1),h=tn(d,4.2);vec4 x=im((p-d)/taille),y=im((p-e)/taille),z=im((p-h)/taille);vec4 o=vec4(x.r*x.a,y.g*y.a,z.b*z.a,max(x.a,max(y.a,z.a)));o.rgb/=max(o.a,.001);return o;}"] };
/*[/rvb]*/
/*[etire]*/
  EFFETS.etire = { t0: 5.6, du: 1.7, c: [
    "vec4 rend(vec2 p,vec2 u){bool s=mod(choix,2.)>.5,r=choix>1.5;vec2 v=s?u.yx:u,M=(s?m.yx:m.xy)/(s?taille.yx:taille);if(r){v.x=1.-v.x;M.x=1.-M.x;}float l=.5+.36*sin(t*.6)+br(vec2(v.y*3.,t*.3))*.05*f;l=mix(l,M.x,m.z);l=mix(1.02,l,E);if(v.x>l)v.x=l+(v.x-l)*.015;if(r)v.x=1.-v.x;if(s)v=v.yx;return vec4(ph(v),im(u).a);}"] };
/*[/etire]*/
/*[pixels]*/
  EFFETS.pixels = { t0: 2, du: 1.5, c: [
    "vec4 rend(vec2 p,vec2 u){float q=floor(t*4.)/4.,v=br(floor(p/(S*.085))*.42+vec2(q*.35,-q*.22))+.35-.9*m.z*exp(-length(p-m.xy)/(S*.3)),l=floor(clamp(v*3.4,0.,3.99)*E*min(f,1.)+.001+max(0.,f-1.)*E);if(l<1.)return im(u);float s=S*.0106*k*pow(2.,l);vec2 w=(floor(p/s)+.5)*s/taille;vec3 c=ph(w);if(choix>.5)c=floor(c*3.+h2(floor(p/s))*.9)/3.;return vec4(c,im(u).a);}"] };
/*[/pixels]*/
/*[coulure]*/
  EFFETS.coulure = { t0: 7, du: 2.4, c: [
    "vec4 rend(vec2 p,vec2 u){float w=max(1.5,S*.007*k),c=floor(p.x/w),L=pow(clamp(br(vec2(c*.11,1.))*.55+.35+h1(c)*.45,0.,1.),2.)*H*.62*F*(.6+.4*sin(t*.5+h1(c)*6.))*n,y=H*(.3+.26*br(vec2(c*.027,t*.06+4.)))-m.z*(H*.3)*exp(-pow((p.x-m.x)/(S*.12),2.)),q=p.y<y?p.y:p.y<y+L?y+(p.y-y)*.02:p.y-L*(1.-smoothstep(y+L,H,p.y))*.98;return vec4(ph(vec2(u.x,q/H)),im(u).a);}"] };
/*[/coulure]*/
/*[entrelace]*/
  EFFETS.entrelace = { m: 0.12, nu: 1, t0: 1, du: 1.4, c: [
    "vec4 rend(vec2 p,vec2 u){bool s=choix>.5;vec2 q=s?p.yx:p,R=s?taille.yx:taille;float h=max(1.5,S*.011*k),l=mod(floor(q.y/h),2.)*2.-1.,o=l*S*.085*F*mix(sin(t*1.2)*(.7+.3*sin(t*3.1+q.y*.02)),clamp(((s?m.y:m.x)-R.x*.5)/R.x*2.,-1.,1.),m.z);vec2 v=vec2(q.x-o,q.y)/R;return im(s?v.yx:v);}"] };
/*[/entrelace]*/
/*[abyme]*/
  EFFETS.abyme = { t0: 2, du: 2, c: [
    "vec4 rend(vec2 p,vec2 u){vec4 o=im(u);vec2 c=mix(taille*(.5+.1*vec2(sin(t*.4),cos(t*.33))),m.xy,m.z*.8);float z=.74*pow(E,.25),b=.09*F*sin(t*.5),s=1.,r=0.;for(int j=1;j<9;j++){if(float(j)>floor(6.*n*E+.5))break;s*=z;r+=b;vec2 q=tn(p-mix(taille*.5,c,1.-s),r)/s;vec4 x=im(q/taille+.5);vec2 e=abs(q)-taille*.5;float d=max(e.x,e.y)*s;o.rgb*=1.-.4*smoothstep(S*.05,0.,d)*step(0.,d)*o.a;o=sur(x,o);}return o;}"] };
/*[/abyme]*/

  // imprimé
/*[trame]*/
  EFFETS.trame = { t0: 1.5, du: 1.6, c: [
    "float pt(vec2 p,float b,float s,int i){vec2 q=tn(p,b)/s,o=floor(q)+.5;vec3 c=ph(tn(o*s,-b)/taille);float z=max(c.r,max(c.g,c.b)),v=i==0?1.-lu(c):i==4?pow(1.-z,1.6):(z-(i==1?c.r:i==2?c.g:c.b))/max(z,.12)*.8+(1.-z)*.35;v=pow(clamp(v,0.,1.),1.2)*(1.+.3*sin(length(o*s-taille*.5)*9./S-t*2.)*min(3.,f));v+=m.z*.4*exp(-length(tn(o*s,-b)-m.xy)/(S*.16));return net(sqrt(clamp(v,0.,1.))*.74-length(q-o));}",
    "vec4 rend(vec2 p,vec2 u){float s=max(3.,S*.021*k/n);vec3 c;if(choix<.5)c=mix(c1.rgb,c0.rgb,pt(p,.5+a,s,0));else{c=vec3(1.-pt(p,.26+a,s,1)*.93,1.-pt(p,1.31+a,s,2)*.9,1.-pt(p,a,s,3)*.88)*(1.-pt(p,.78+a,s,4)*.85)*c1.rgb;}return vec4(mix(ph(u),c,E),im(u).a);}"] };
/*[/trame]*/
/*[gravure]*/
  EFFETS.gravure = { t0: 2, du: 1.6, c: [
    "float li(vec2 p,float b,float s,float v){vec2 q=tn(p,b);float y=q.y+br(vec2(q.x*.012,t*.35+q.y*.01))*s*2.6*f+m.z*s*3.*exp(-length(p-m.xy)/(S*.15))*sin(length(p-m.xy)*.12-t*4.);return net(v*.52-abs(fract(y/s)-.5));}",
    "vec4 rend(vec2 p,vec2 u){float s=max(2.6,S*.0155*k/n),v=clamp((1.-lu(ph(u)))*1.12,0.,1.),b=.5+a+.1*sin(t*.2),o=max(li(p,b,s,v),li(p,b+1.1,s,(v-.52)*1.7));return vec4(mix(ph(u),mix(c1.rgb,c0.rgb,o),E),im(u).a);}"] };
/*[/gravure]*/
/*[serigraphie]*/
  EFFETS.serigraphie = { t0: 2.1, du: 1.4, c: [
    "float pa(vec2 p,float i,float h){float q=floor(t*4.);vec2 d=vec2(h1(i*7.+q)-.5,h1(i*5.+q+40.)-.5)*S*.022*f+vec2(cos(i*2.1),sin(i*2.1))*S*.01*f+(m.xy-taille*.5)*.03*m.z*(i-1.);vec2 w=(p+d)/taille;float l=lu(mix(ph(w),fl(w),.12));return net(h+br(p*.7+i*50.)*.05-l)*(.94+.06*br(p*1.3+i*9.));}",
    "vec4 rend(vec2 p,vec2 u){vec3 c=c1.rgb;c=mix(c,c*mix(vec3(1.),c2.rgb,.96),pa(p,1.,.72));c=mix(c,c*c3.rgb*1.05,pa(p,2.,.48));c=mix(c,c0.rgb,pa(p,3.,.25));return vec4(mix(ph(u),c,E),im(u).a);}"] };
/*[/serigraphie]*/
/*[photocopie]*/
  EFFETS.photocopie = { t0: 1.9, du: 1.3, c: [
    "vec4 rend(vec2 p,vec2 u){float q=floor(t*5.);vec2 v=u+vec2(br(vec2(p.y*.015,q*.37))*.012,(h1(q)-.5)*.006)*f;v.x+=m.z*.08*exp(-pow((p.y-m.y)/(S*.12),2.))*sin(p.y*.2);float l=lu(ph(v))+(lu(ph(v))-lu(fl(v)))*.9,s=step(.992,h1(floor(p.x/1.5)+floor(q/4.)*9.))*.35,b=net(l+(h2(floor(p*1.3)+q*3.)-.5)*.34*n+.02-s-.5+br(p*.02+q)*.05);float e=min(min(u.x,1.-u.x)*W,min(u.y,1.-u.y)*H);b=min(b,smoothstep(0.,9.,e+br(p*.06+q)*7.));return vec4(mix(ph(u),mix(c0.rgb,c1.rgb,b),E),im(u).a);}"] };
/*[/photocopie]*/
/*[couleurs]*/
  EFFETS.couleurs = { t0: 2.7, du: 1.6, c: [
    "vec4 rend(vec2 p,vec2 u){vec3 x=ph(u);float l=smoothstep(.02,.95,lu(x))+(br(u*2.2*k+vec2(t*.3,-t*.21))*.22+m.z*.3*exp(-length(p-m.xy)/(S*.24)))*min(f,1.5);return vec4(mix(x,rampe(l),E),im(u).a);}"] };
/*[/couleurs]*/
/*[points]*/
  EFFETS.points = { t0: 2, du: 1.6, c: [
    "vec4 rend(vec2 p,vec2 u){float s=max(4.,S*.028*k/n);vec2 q=p/s;q.x+=mod(floor(q.y),2.)*.5;vec2 o=floor(q)+.5,w=o*s;w.x-=mod(floor(p.y/s),2.)*.5*s;vec3 c=ph(w/taille);float d=length(w-m.xy),r=(.3+.3*lu(c))*(1.+.34*sin(length(w-taille*.5)*8./S-t*2.2)*min(f,1.5))+m.z*.28*exp(-d/(S*.14));vec4 z=vec4(c*1.08,net(min(r,.62)-length(q-o)));z=sur(z,vec4(c0.rgb,c0.a));return vec4(mix(ph(u),z.rgb,E),mix(1.,z.a,E)*im(u).a);}"] };
/*[/points]*/
/*[signes]*/
  EFFETS.signes = { t0: 2, du: 1.6, c: [
    "float sg(float v,vec2 q){float z=v<.1?0.:v<.2?4096.:v<.32?65600.:v<.44?332772.:v<.56?15255086.:v<.68?23385164.:v<.82?15252014.:11512810.;q=floor((q*2.-1.)*vec2(-4.,-4.)+2.5);if(q.x<0.||q.y<0.||q.x>4.||q.y>4.)return 0.;return step(1.,mod(floor(z/pow(2.,q.x+5.*q.y)+.001),2.));}",
    "vec4 rend(vec2 p,vec2 u){float s=max(5.,S*.026*k/n);vec2 o=floor(p/s);vec3 c=ph((o+.5)*s/taille);float v=pow(lu(c),.72)*1.02+(h2(o+floor(t*5.)*3.)-.5)*.22*min(f,1.5)+m.z*.4*exp(-length((o+.5)*s-m.xy)/(S*.13));vec3 e=choix>.5?c*1.25+.06:c0.rgb;return vec4(mix(ph(u),mix(c1.rgb,e,sg(v,fract(p/s))),E),im(u).a);}"] };
/*[/signes]*/
/*[dessin]*/
  EFFETS.dessin = { nu: 1, t0: 1.6, du: 2, c: [
    "float l9(vec2 p){vec2 w=p/taille;return lu(mix(ph(w),fl(w),.08));}",
    "vec4 rend(vec2 p,vec2 u){float q=floor(t*7.),e=max(1.1,S*.0042*k);vec2 j=p+vec2(br(p*.035+q*3.1),br(p*.035+q*5.7+40.))*S*.0055*f;float gx=l9(j+vec2(e,0.))-l9(j-vec2(e,0.)),gy=l9(j+vec2(0.,e))-l9(j-vec2(0.,e)),G=length(vec2(gx,gy))*1.9*n,i=smoothstep(.1,.3,G+br(p*.9+q)*.045),o=clamp(.5-l9(p),0.,1.);vec2 z=tn(p,.8);i=max(i,(1.-smoothstep(.0,.22,abs(fract(z.y/(S*.018)+br(z*.02+q)*.6)-.5)))*step(.24,o)*.7);i*=.82+.18*br(p*1.1);",
    "i=clamp(i,0.,1.);float A=im(u).a;if(choix>.5)return vec4(mix(ph(u),c0.rgb,E),A*mix(1.,i*c0.a,E));return vec4(mix(ph(u),mix(c1.rgb,c0.rgb,i),E),A);}"] };
/*[/dessin]*/
/*[hachures]*/
  EFFETS.hachures = { t0: 2, du: 1.8, c: [
    "float ha(vec2 p,float b,float s,float v,float i){float q=floor(t*6.);vec2 z=tn(p,b);float y=z.y+br(vec2(z.x*.02+q*1.7,i+floor(z.y/s)))*s*.5*f;return net(.17+.16*br(vec2(z.x*.05,floor(y/s)+i*9.))-abs(fract(y/s)-.5))*step(0.,v+br(p*.09+q+i*7.)*.07);}",
    "vec4 rend(vec2 p,vec2 u){float v=1.-lu(mix(ph(u),fl(u),.1))+m.z*.35*exp(-length(p-m.xy)/(S*.13)),s=max(3.,S*.017*k/n),i=ha(p,.75+a,s,v-.3,0.);i=max(i,ha(p,-.65+a,s,v-.55,3.));i=max(i,ha(p,1.5+a,s*.8,v-.72,5.));i=max(i,ha(p,.72+a,s*.5,v-.85,8.));return vec4(mix(ph(u),mix(c1.rgb,c0.rgb,i*.94),E),im(u).a);}"] };
/*[/hachures]*/
/*[aquarelle]*/
  EFFETS.aquarelle = { nu: 1, t0: 3, du: 2.2, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 q=p/S*5.,w=vec2(nu(q+vec2(t*.05,1.)),nu(q*1.1+vec2(9.,-t*.045)))*.055*f*k+m.z*(p-m.xy)/taille*-.12*exp(-length(p-m.xy)/(S*.18));vec3 x=ph(u+w),y=fl(u+w*1.6),c=mix(x,y,.5);float l=lu(c),b=abs(fract(l*4.+nu(q*1.5)*.35)-.5)*2.;c=c*1.06+.06;c*=1.-.22*smoothstep(.84,1.,b);c*=1.+.07*br(p*.8)+.05*br(p*.25);float e=min(min(u.x,1.-u.x)*W,min(u.y,1.-u.y)*H)/S,r=smoothstep(0.,.05,e*1.5+nu(q*2.2)*.09-.03);c*=1.-.25*(1.-smoothstep(.0,.06,e*1.5+nu(q*2.2)*.09-.06));",
    "vec4 o=vec4(c,im(u).a*r);if(choix<.5)o=sur(o,vec4(c0.rgb*(1.+.05*br(p*.8)),im(u).a));return mix(im(u),o,E);}"] };
/*[/aquarelle]*/

  // eau, verre, matières
/*[reflet]*/
  EFFETS.reflet = { t0: 2, du: 2, c: [
    "vec4 rend(vec2 p,vec2 u){float l=.6+.006*sin(u.x*11.+t*1.3)*f,d=u.y-l;if(d<0.)return im(u);float z=d/(1.-l),y=p.y/S,r=(sin(y*70./k/(1.+z*2.5)-t*3.2)+.6*sin(y*41./k/(1.+z*2.)+p.x/S*5.-t*2.3))*(.004+.022*z)*f+m.z*.03*exp(-length(p-m.xy)/(S*.2))*sin(length(p-m.xy)*.14-t*7.);vec2 v=vec2(u.x+r,l-d*1.15+r*.8);vec3 c=ph(mi(v));c=mix(c,c0.rgb,.16+.34*z)*(.95+r*9.);return vec4(mix(ph(u),c,E),im(u).a);}"] };
/*[/reflet]*/
/*[noye]*/
  EFFETS.noye = { t0: 3, du: 2, c: [
    "float cq(vec2 p){float v=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.3+t*.7),cos(p.x*1.2-t*.6))*.55;v+=1./(.35+length(vec2(sin(p.x+t*.3),cos(p.y-t*.25))));p*=1.35;}return v/3.;}",
    "vec4 rend(vec2 p,vec2 u){vec2 q=p/S*5./k,d=vec2(br(q+vec2(0.,t*.5)),br(q+vec2(31.,-t*.45)))*.032*f;float r=length(p-m.xy);d+=m.z*normalize(p-m.xy+.01)*.02*sin(r*.11-t*6.)*exp(-r/(S*.25));vec3 c=ph(u+d),z=mix(c,c*c0.rgb*1.7,.62);float l=pow(clamp(cq(q*1.6+d*20.)*.78,0.,1.6),5.)*.16*n;z+=l*c1.rgb*(.35+lu(c));return vec4(mix(ph(u),z,E),im(u).a);}"] };
/*[/noye]*/
/*[pluie]*/
  EFFETS.pluie = { t0: 8.3, du: 2, c: [
    "vec3 gt(vec2 p,float s,float v){vec2 C=vec2(1.,2.6)*s,q=p/C;float i=floor(q.x),T=t*v+h1(i)*9.;q.y+=h1(i+3.)*7.;float y0=q.y-T*.55;vec2 o=vec2(i,floor(y0)),r=vec2(fract(q.x)-.5,fract(y0)-.5);float h=h2(o),x=(h-.5)*.5+sin(q.y*7.+h*9.)*.05,w=fract(T*.35+h),y=-.38+.3*sin(w*6.283+sin(w*6.283)*.6);vec2 d=(r-vec2(x,-y))*vec2(1.,2.6);float g=smoothstep(.2,.13,length(d))*step(1.-.5*n,h);",
    "float tr=smoothstep(.09,.05,abs(r.x-x))*step(r.y,-y)*smoothstep(-.5,-y,r.y)*step(1.-.5*n,h);vec2 b=vec2(r.x-x,(fract(q.y*9.)-.5)*.3);float pe=smoothstep(.075,.05,length(b))*tr;return vec3(d*g*5.+b*pe*9.,max(g,pe)+tr*.0);}",
    "vec4 rend(vec2 p,vec2 u){float s=S*.17*k;vec3 o=gt(p,s,.55),z=gt(p*1.7+vec2(40.,0.),s,.4);vec2 q=p/(S*.035*k),i=floor(q);float h=h2(i),l=fract(t*.06+h*7.);vec2 e=fract(q)-.5-(vec2(h2(i+5.),h2(i+8.))-.5)*.5;float y=smoothstep(.26*h,.18*h,length(e))*step(1.-.42*n,h)*smoothstep(0.,.1,l)*smoothstep(1.,.7,l);vec2 d=o.xy+z.xy+e*y*5.;float M=clamp(o.z+z.z+y,0.,1.);M=max(M,m.z*smoothstep(S*.14,S*.1,length(p-m.xy)+br(p*.05)*9.));",
    "vec3 b=mix(fl(u),ph(u),.12)*.9+.05,c=ph(u-d*.055*f*S/taille);c=mix(b,c*(1.04+d.y*.12),M);return vec4(mix(ph(u),c,E),im(u).a);}"] };
/*[/pluie]*/
/*[drapeau]*/
  EFFETS.drapeau = { m: 0.12, nu: 1, t0: 1.1, du: 2, c: [
    "vec4 rend(vec2 p,vec2 u){float l=clamp(u.x,0.,1.),A=mix(l,sqrt(l),.3)*S*.05*F*(1.+m.z*.6),q=p.x/S*6.6/k-t*3.1+u.y*.9,y=p.y+sin(q)*A+sin(q*.47+1.2)*A*.9,x=p.x+cos(q)*A*.35+l*A*.35;vec4 c=im(vec2(x,y)/taille);c.rgb*=1.+(cos(q)*.3+cos(q*.47+1.2)*.14)*F*l;return c;}"] };
/*[/drapeau]*/
/*[cannele]*/
  EFFETS.cannele = { t0: 2, du: 1.5, c: [
    "vec4 rend(vec2 p,vec2 u){float w=S*.052*k/n;vec2 q=tn(p-taille*.5,a);float d=t*7.*min(f,1.)+m.z*(m.x-W*.5)*.3,X=(q.x+d)/w,r=fract(X)-.5,o=r*r*r*4.*w*2.2*F+r*w*1.5*F;vec2 v=(tn(vec2(q.x+o,q.y),-a)+taille*.5)/taille;vec3 c=mix(ph(mi(v)),fl(mi(v)),.16*E);c*=1.+(.16*r-.14*smoothstep(.36,.5,abs(r))+.16*exp(-pow((r+.28)*14.,2.)))*min(F,1.3);return vec4(c,im(u).a);}"] };
/*[/cannele]*/
/*[brise]*/
  EFFETS.brise = { m: 0.07, nu: 1, t0: 2, du: 1.5, c: [
    "vec2 cc(vec2 o){return o+.5+.46*vec2(sin(h2(o)*40.),cos(h2(o+9.)*40.));}",
    "vec4 rend(vec2 p,vec2 u){float s=S*.25*k/sqrt(n),A=99.,B=99.;vec2 q=p/s,G,O,f0=floor(q);for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 o=f0+vec2(float(i),float(j)),c=cc(o);float d=dot(q-c,q-c);if(d<A){A=d;G=o;O=c;}}for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){vec2 o=f0+vec2(float(i),float(j)),c=cc(o);if(dot(c-O,c-O)>.0001)B=min(B,dot((O+c)*.5-q,normalize(c-O)));}",
    "vec2 C=O*s,z=C-m.xy;float h=h2(G+2.),e=B*s,x=F*(.7+.3*sin(t*.9+h*6.));vec2 v=(vec2(h2(G+4.),h2(G+6.))-.5)*S*.07*x+m.z*normalize(z+.1)*S*.05*F*exp(-length(z)/(S*.3));vec2 w=(tn(p-C-v,(h-.5)*.3*x)+C)/taille;vec4 c=im(w);c.rgb*=1.+(h2(G+11.)-.5)*.34*F;c.rgb+=F*(.5*smoothstep(3.2,1.2,e)+.1*smoothstep(9.,3.,e));c.a*=mix(1.,smoothstep(.2,1.4,e),min(F,1.));return c;}"] };
/*[/brise]*/
/*[kaleido]*/
  EFFETS.kaleido = { t0: 24, du: 2.2, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 C=mix(taille*.5,m.xy,m.z*.7),q=p-C;float N=max(2.,floor(6.*n+.5)),s=6.28318/N,b=atan(q.y,q.x)+t*.08*f,r=length(q)*1.25/k,c=abs(mod(b,s)-s*.5)+t*.13*f;vec2 v=(taille*.5+vec2(cos(c),sin(c))*r+vec2(sin(t*.3),cos(t*.23))*S*.12)/taille;return vec4(mix(ph(mix(u,mi(v),E*E*.3)),ph(mi(v)),smoothstep(0.,1.,E)),im(u).a);}"] };
/*[/kaleido]*/
/*[gelee]*/
  EFFETS.gelee = { m: 0.06, nu: 1, t0: 0.5, du: 2, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 d=m.xy-m2;float r=length(p-m2)/(S*.34*k),w=exp(-r*r);vec2 v=clamp(d,-S*.35,S*.35)*w*m.z*1.1,c=p-taille*.5;float z=length(c)/S;v+=(1.-m.z*.5)*S*.03*vec2(sin(t*3.1+p.y/S*5.),cos(t*2.7+p.x/S*5.))*smoothstep(.75,.1,z);vec4 o=im((p-v*F)/taille);float l=dot(v,normalize(vec2(-1.,-1.)))/S;o.rgb*=1.+l*2.2*F;return o;}"] };
/*[/gelee]*/
/*[tourbillon]*/
  EFFETS.tourbillon = { t0: 2.6, du: 2.2, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 C=mix(taille*(.5+.16*vec2(sin(t*.37),cos(t*.29))),m.xy,m.z),q=p-C;float r=length(q)/(S*.52*k),b=pow(max(0.,1.-r),2.)*4.4*F*sin(t*.6);return vec4(ph(mi((C+tn(q,b))/taille)),im(u).a);}"] };
/*[/tourbillon]*/
/*[bulles]*/
  EFFETS.bulles = { t0: 3, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){vec3 o=ph(u);float N=floor(5.*n+.5);for(int j=0;j<14;j++){float i=float(j);if(i>=N)break;float R=S*(.1+.1*h1(i+2.))*k*E,T=t*(.05+.06*h1(i+4.))+h1(i);vec2 C=vec2(W*(.08+.84*h1(i+floor(T)*3.+6.))+sin(t*.8+i*2.)*S*.04,H*(1.25-1.5*fract(T)));if(j==0){C=mix(C,m.xy,m.z);R=mix(R,S*.2*k*E,m.z);}vec2 q=p-C;float r=length(q)/max(R,.01);if(r>1.02)continue;float l=sqrt(max(0.,1.-r*r));vec2 v=(C+q*(1.55-.95*l)*mix(1.,.75,f*.5))/taille;",
    "vec3 x=vec3(ph(v+q/taille*.03).r,ph(v).g,ph(v-q/taille*.03).b)*(1.02-.25*pow(r,6.)),y=.5+.5*cos(6.283*(vec3(0.,.33,.67)+r*1.3+q.y/S*2.+t*.15));x+=y*pow(r,7.)*.5;x+=smoothstep(.16,.05,length(q/R-vec2(-.42,-.48)))*.8+smoothstep(.1,.02,length(q/R-vec2(.4,.55)))*.35;o=mix(o,x,smoothstep(1.02,.985,r));}return vec4(o,im(u).a);}"] };
/*[/bulles]*/
/*[ondes]*/
  EFFETS.ondes = { t0: 5, du: 2.2, c: [
    "vec3 on(vec2 p,vec2 c,float z){float r=length(p-c),w=r-z*S*.42,h=sin(w*.15/k*300./S)*exp(-pow(w/(S*.11*k),2.))*exp(-z*1.1)*smoothstep(0.,.15,z);return vec3((p-c)/max(r,1.)*h,h);}",
    "vec4 rend(vec2 p,vec2 u){vec3 o=vec3(0.);for(int j=0;j<5;j++){float i=float(j);if(i>=floor(3.*n+.5))break;float T=t*.34+i*.37,q=floor(T);o+=on(p,taille*(.1+.8*vec2(h1(q*3.+i*7.),h1(q*5.+i*11.+2.))),fract(T)*3.);}o+=on(p,cl.xy,cl.z)*1.6;float r=length(p-m.xy);o+=m.z*vec3((p-m.xy)/max(r,1.),1.)*sin(r*.16-t*9.)*exp(-r/(S*.09))*.5;vec3 c=ph(u+o.xy*S*.06*F/taille);c+=(o.z*.28+pow(max(o.z,0.),3.)*.8)*min(F,1.4);return vec4(c,im(u).a);}"] };
/*[/ondes]*/
/*[chaleur]*/
  EFFETS.chaleur = { t0: 3, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 q=p/S*9./k;float z=smoothstep(-.2,1.,u.y)+m.z*1.6*exp(-length((p-m.xy)*vec2(1.,.45))/(S*.17)),x=br(vec2(q.x,q.y*.6+t*2.2))+.5*br(vec2(q.x*2.1,q.y*1.2+t*3.4)),y=br(vec2(q.x*.8+40.,q.y*.5+t*1.9));vec2 v=vec2(x,y*.7)*S*.014*F*z/taille;vec3 c=vec3(ph(u+v*1.25).r,ph(u+v).g,ph(u+v*.75).b);c=mix(c,c*c0.rgb*1.5,.3*E*z);return vec4(c,im(u).a);}"] };
/*[/chaleur]*/
/*[evapore]*/
  EFFETS.evapore = { m: 0.08, nu: 1, t0: 4, du: 2.4, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 q=p/S*3.2/k;float v=nu(q+vec2(sin(t*.2)*.4,t*.32)),w=nu(q*1.7+vec2(5.,t*.5));vec2 d=vec2(w*.06,-.05-.06*v)*S*F;float e=min(min(p.x,W-p.x),min(p.y,H-p.y))/S,z=1.-smoothstep(0.,.3,e);vec4 c=im((p-d*z)/taille);float x=smoothstep(-.06,.1,e+(v*.9+w*.35)*.26*n-.14*F+.02-m.z*.3*exp(-length(p-m.xy)/(S*.14)));c.a*=mix(1.,x,min(1.,E*1.5));return c;}"] };
/*[/evapore]*/
/*[miroirs]*/
  EFFETS.miroirs = { t0: 2, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){float w=S*.3*k/n;vec2 q=tn(p-taille*.5,a+.12*sin(t*.3));float x=q.x+t*9.*min(f,3.)+m.z*(m.x-W*.5)*.4,i=floor(x/w),r=x-i*w,o=mod(i,2.);if(o>.5)r=w-r;vec2 v=(tn(vec2(r+W*(.1*sin(t*.23+i*.0))-w*.5+(i-o)*w*.18,q.y),-a)+taille*.5)/taille;vec3 c=mix(ph(u),ph(mi(v)),smoothstep(0.,1.,E));float e=min(fract(x/w),1.-fract(x/w))*w;c*=1.-.3*E*exp(-e*.3);c*=1.+(o-.5)*.16*E;return vec4(c,im(u).a);}"] };
/*[/miroirs]*/

  // lumière, cinéma
/*[pellicule]*/
  EFFETS.pellicule = { t0: 2.35, du: 1.5, c: [
    "vec4 rend(vec2 p,vec2 u){float q=floor(t*15.);vec2 v=u+vec2((h1(q)-.5)*.005,(h1(q+7.)-.5)*.006+step(.96,h1(floor(q/3.)))*.03)*f;vec3 c=ph(v);float l=smoothstep(.0,.95,lu(c));if(choix<.5)c=vec3(l)*vec3(1.05,1.,.9);else if(choix<1.5)c=mix(vec3(.13,.07,.02),vec3(1.1,.95,.72),l);else c=mix(vec3(l),c,.75)*vec3(1.08,.98,.82);",
    "c*=1.+(h1(q+3.)-.5)*.2*f;c+=(h2(floor(p*1.1)+q*2.)-.5)*.16*n;for(int j=0;j<4;j++){float i=float(j),x=h1(floor(q/(7.+i*5.))+i*17.)*W+sin(q*.3+i)*2.;c+=(h1(i+q*.1)-.35)*.5*n*exp(-pow((p.x-x)/.8,2.))*step(.35,h2(vec2(i,floor(q/9.))))*(.5+.5*br(vec2(p.y*.02,q)));}vec2 o=p/(S*.13),i=floor(o+h1(q)*9.);float s=h2(i+q);if(s>1.-.05*n)c=mix(c,vec3(step(.5,h2(i))),.8*smoothstep(.13,.07,length(fract(o+h1(q)*9.)-.5+vec2(br(p*.2),br(p*.2+9.))*.09)));vec2 z=u-.5;c*=1.-dot(z,z)*1.15;c+=m.z*.25*exp(-length(p-m.xy)/(S*.2));return vec4(mix(ph(u),c,E),im(u).a);}"] };
/*[/pellicule]*/
/*[relief]*/
  EFFETS.relief = { t0: 1.9, du: 2, c: [
    "float pr(vec2 v){float z=lu(mix(fl(v),ph(v),.06));z=mix(z,1.-abs(v.y-.55)*1.4,.3);return choix>.5?1.-z:z;}",
    "vec4 rend(vec2 p,vec2 u){vec2 d=mix(vec2(sin(t*.9),cos(t*.67)*.6)*.5,clamp(m.xy/taille-.5,-.5,.5),m.z)*.13*F;vec2 w=(u-.5)/(1.+.09*F)+.5,v=w;for(int i=0;i<7;i++)v=w-d*(pr(v)-.5);return vec4(ph(v),im(u).a);}"] };
/*[/relief]*/
/*[travelling]*/
  EFFETS.travelling = { t0: 5, du: 2.6, c: [
    "vec4 rend(vec2 p,vec2 u){float z=1.+F*(.17-.12*cos(t*.28)),r=min(.5,.5-.5/z);vec2 d=vec2(sin(t*.19+h1(1.)*6.),cos(t*.23+h1(2.)*6.))*r*.85;d=mix(d,(m.xy/taille-.5)*2.*r,m.z);return vec4(ph((u-.5)/z+.5+d),im(u).a);}"] };
/*[/travelling]*/
/*[double]*/
  EFFETS.double = { t0: 3, du: 2, c: [
    "vec4 rend(vec2 p,vec2 u){vec3 x=ph(u);vec2 v=(vec2(1.-u.x,u.y)-.5)/(1.35*k)+.5+vec2(sin(t*.31),cos(t*.27)*.6)*.13+m.z*(m.xy/taille-.5)*.2;vec3 y=mix(c0.rgb,c1.rgb,smoothstep(.05,.9,lu(ph(mi(v))))),z=mix(c2.rgb*.5,vec3(1.),smoothstep(0.,1.,lu(x))*1.05)*mix(vec3(1.),x+.2,.5);vec3 c=choix<.5?1.-(1.-z*.9)*(1.-y*.75*min(f,1.3)):min(z,mix(vec3(1.),y,min(f,1.)));return vec4(mix(x,c,E),im(u).a);}"] };
/*[/double]*/
/*[rasante]*/
  EFFETS.rasante = { t0: 1.4, du: 1.8, c: [
    "float l8(vec2 v){return lu(mix(ph(v),fl(v),.25));}",
    "vec4 rend(vec2 p,vec2 u){vec2 e=vec2(1.3*k,0.);vec3 N=normalize(vec3((l8((p-e.xy)/taille)-l8((p+e.xy)/taille))*5.*f,(l8((p-e.yx)/taille)-l8((p+e.yx)/taille))*5.*f,1.));vec2 P=mix(taille*(.5+.42*vec2(cos(t*.7),sin(t*.9))),m.xy,m.z);vec3 L=vec3(P-p,S*.28);float d=length(L);L/=d;float i=max(0.,dot(N,L)),r=exp(-d/(S*.62)),s=pow(max(0.,dot(N,normalize(L+vec3(0.,0.,1.)))),26.);vec3 x=ph(u),c=x*(.1+2.1*i*r*c0.rgb*1.15)+s*r*.55*c0.rgb;return vec4(mix(x,c,E),im(u).a);}"] };
/*[/rasante]*/
/*[prisme]*/
  EFFETS.prisme = { t0: 1.6, du: 1.6, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 C=mix(vec2(.5)+.12*vec2(sin(t*.5),cos(t*.4)),m.xy/taille,m.z),d=(u-C)*.2*F*(.75+.35*sin(t*.9));vec3 c=vec3(0.),w=vec3(0.);for(int j=0;j<16;j++){float i=(float(j)+h2(p+t))/16.;vec3 z=clamp(vec3(1.5-abs(i*4.-3.),1.5-abs(i*4.-2.),1.5-abs(i*4.-1.)),0.,1.);c+=ph(u-d*(i-.25))*z;w+=z;}return vec4(c/w,im(u).a);}"] };
/*[/prisme]*/
/*[marey]*/
  EFFETS.marey = { m: 0.3, nu: 1, t0: 1.9, du: 1.8, c: [
    "vec4 rend(vec2 p,vec2 u){vec2 d=vec2(cos(a),sin(a))*S*.07*F*(.8+.25*sin(t*.8))+m.z*(m.xy-taille*.5)*.05*F;vec4 o=im(u);float N=floor(4.*n+.5);d*=4./max(N,4.);for(int j=1;j<17;j++){float i=float(j);if(i>N)break;float z=(1.-i/(N+1.)*.9)*min(1.,E*3.);{vec4 x=im((p-d*i)/taille);float A=x.a*z;if(choix<.5)o.rgb=mix(o.rgb,max(o.rgb,x.rgb),A*o.a);else o.rgb=mix(o.rgb,min(o.rgb,x.rgb),A*o.a);o=sur(o,vec4(x.rgb,A*z*.8));}}return o;}"] };
/*[/marey]*/
/*[negatif]*/
  EFFETS.negatif = { t0: 2.2, du: 1.4, c: [
    "vec4 rend(vec2 p,vec2 u){vec3 x=ph(u);float y=u.y+u.x*.22+br(vec2(p.x/S*7.,t*1.1))*.03*f,v=0.;for(int j=0;j<8;j++){float i=float(j);if(i>=floor(2.*n+.5))break;float c=fract(t*.13*(1.+.35*h1(i))+h1(i+3.))*1.56-.2,l=(.06+.09*h1(i+6.))*k*E;v=abs(v-net(l-abs(y-c)));}v=abs(v-step(.02,m.z*E)*net(S*.13*min(m.z,1.)*E-length(p-m.xy)+br(p*.03+t)*9.*E));vec3 c=mix(c0.rgb,c1.rgb,1.-lu(x));if(choix<.5)c=1.-x;return vec4(mix(x,c,v*min(1.,E*20.)),im(u).a);}"] };
/*[/negatif]*/
/*[solaire]*/
  EFFETS.solaire = { t0: 2, du: 1.7, c: [
    "vec4 rend(vec2 p,vec2 u){vec3 x=ph(u);float l=lu(mix(x,fl(u),.3));vec3 z=.5+.5*cos(6.283*(l*1.5*n+vec3(0.,.14,.3)+t*.11+br(u*2.*k+t*.1)*.16+m.z*.5*exp(-length(p-m.xy)/(S*.2))));z=(mix(z,1.-abs(2.*x-1.),.35)-.5)*max(1.,f)+.5;return vec4(mix(x,z,E*min(f,1.)),im(u).a);}"] };
/*[/solaire]*/
/*[anaglyphe]*/
  EFFETS.anaglyphe = { t0: 0.9, du: 1.5, c: [
    "vec4 rend(vec2 p,vec2 u){float z=lu(fl(u))-.4,d=S*.03*F*(.7+.4*sin(t*.9))*(1.+z*1.6)+m.z*(m.x-W*.5)*.06*F;vec3 a=ph(u+vec2(d/W,0.)),b=ph(u-vec2(d/W,0.));float l=lu(a),r=lu(b);return vec4(mix(ph(u),vec3(mix(l,a.r,.25),mix(vec2(r),b.gb,.25)),E),im(u).a);}"] };
/*[/anaglyphe]*/
  return { pose: pose, position: position, joue: joue, arrete: arrete, vignette: vignette, va: va, effets: EFFETS };
})();
