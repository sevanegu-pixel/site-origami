// Origami Atelier : les fenêtres à part (« Pages », « Fichiers », « Symboles »…), et ce qui guette le dossier du site.
// L'éditeur ouvre fenetre.html?<nom> (mac.js) ; l'appli lui donne une vraie fenêtre, qui garde sa place et sa taille d'une fois à l'autre.
// La page et ses fenêtres se voient l'une l'autre (même adresse) : c'est l'éditeur qui peint dedans.

import Cocoa
import WebKit

final class Fille {
    let cle: String, nom: String, fenetre: NSWindow, web: WKWebView      // cle : « pages-3 », le nom et un rang qui ne sert qu'une fois
    var titre: NSKeyValueObservation?
    init(_ cle: String, _ nom: String, _ fenetre: NSWindow, _ web: WKWebView) { self.cle = cle; self.nom = nom; self.fenetre = fenetre; self.web = web }
}

extension Atelier {
    func ouvreFille(_ demande: String, _ configuration: WKWebViewConfiguration, _ f: WKWindowFeatures) -> WKWebView {
        let cle = demande.filter { $0.isLetter || $0.isNumber || $0 == "-" }, nom = String(cle.split(separator: "-").first ?? "fenetre")
        if let deja = filles[nom] { filles[nom] = nil; deja.titre = nil; fenetre.removeChildWindow(deja.fenetre); deja.fenetre.close() }
        let taille = NSSize(width: max(280, f.width?.doubleValue ?? 420), height: max(260, f.height?.doubleValue ?? 640))
        let w = WKWebView(frame: NSRect(origin: .zero, size: taille), configuration: configuration)
        w.navigationDelegate = self
        w.uiDelegate = self
        habille(w)
        let n = NSWindow(contentRect: NSRect(origin: .zero, size: taille), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        n.isReleasedWhenClosed = false
        n.appearance = NSAppearance(named: .darkAqua)
        n.titlebarAppearsTransparent = true
        n.backgroundColor = FOND
        n.tabbingMode = .disallowed
        n.minSize = NSSize(width: 260, height: 220)
        n.contentView = w
        n.delegate = self
        // la première fois : une grande fenêtre au milieu, une petite contre le bord droit ; ensuite, là où on l'a laissée
        let g = fenetre.frame
        let grande = taille.width >= 700
        n.setFrameOrigin(NSPoint(x: grande ? g.midX - taille.width / 2 : g.maxX - taille.width - 340, y: grande ? g.midY - taille.height / 2 : g.maxY - taille.height - 90))
        if !enEssai { n.setFrameAutosaveName("fenetre-\(nom)") }
        fenetre.addChildWindow(n, ordered: .above)      // toujours devant la fenêtre du site, jamais devant les autres applis
        let fille = Fille(cle, nom, n, w)
        fille.titre = w.observe(\.title, options: [.new]) { [weak n] v, _ in if let t = v.title, !t.isEmpty { n?.title = t } }
        filles[nom] = fille
        n.makeKeyAndOrderFront(nil)
        return w
    }

    /// La personne a fermé une fenêtre (ou l'éditeur) : l'éditeur l'apprend, et range ce qu'il y montrait.
    func filleFermee(_ n: NSWindow) {
        guard let (nom, f) = filles.first(where: { $0.value.fenetre === n }) else { return }
        filles[nom] = nil
        f.titre = nil
        fenetre.removeChildWindow(n)
        jsAvec("window.ATELIER_FENETRE&&ATELIER_FENETRE.fermee&&ATELIER_FENETRE.fermee(v)", f.cle)
    }
    func fermeFilles() { for f in Array(filles.values) { filles[f.nom] = nil; f.titre = nil; fenetre.removeChildWindow(f.fenetre); f.fenetre.close() } }

    /// Une boîte de dialogue de l'éditeur s'ouvre dans la fenêtre du site : elle passe devant les fenêtres à part, le temps d'y répondre.
    func devant(_ oui: Bool) {
        for f in filles.values { if oui { fenetre.removeChildWindow(f.fenetre) } else if f.fenetre.parent == nil { fenetre.addChildWindow(f.fenetre, ordered: .above) } }
        if oui && !filles.isEmpty { fenetre.makeKeyAndOrderFront(nil) }
    }

    @objc func webViewDidClose(_ webView: WKWebView) { filles.values.first(where: { $0.web === webView })?.fenetre.close() }
}

/// Prévient quand un fichier du dossier du site change par le Finder ou une autre appli (pas par l'éditeur).
/// Le service du Mac qui le dit (fseventsd) peut se faire attendre longtemps : tout se passe sur un fil à part, l'appli n'attend jamais après lui.
final class Veille {
    private static let fil = DispatchQueue(label: "atelier.veille", qos: .utility)
    private var flux: FSEventStreamRef?      // sur ce fil seulement
    private let racine: String
    private var geste: (([String]) -> Void)?      // sur le fil principal seulement

    init(_ dossier: URL, _ geste: @escaping ([String]) -> Void) {
        racine = dossier.resolvingSymlinksInPath().path + "/"
        self.geste = geste
        Veille.fil.async { self.commence(dossier) }
    }
    private func commence(_ dossier: URL) {
        var contexte = FSEventStreamContext(version: 0, info: Unmanaged.passRetained(self).toOpaque(), retain: nil, release: nil, copyDescription: nil)      // gardée jusqu'à « arrete »
        let rappel: FSEventStreamCallback = { _, info, _, chemins, _, _ in
            guard let info = info else { return }
            Unmanaged<Veille>.fromOpaque(info).takeUnretainedValue().recoit(unsafeBitCast(chemins, to: NSArray.self) as? [String] ?? [])
        }
        flux = FSEventStreamCreate(nil, rappel, &contexte, [dossier.path] as CFArray, FSEventStreamEventId(kFSEventStreamEventIdSinceNow), 1.0,
                                   FSEventStreamCreateFlags(kFSEventStreamCreateFlagUseCFTypes | kFSEventStreamCreateFlagFileEvents | kFSEventStreamCreateFlagIgnoreSelf))
        if let f = flux { FSEventStreamSetDispatchQueue(f, Veille.fil); FSEventStreamStart(f) }
    }
    /// Plus rien ne sera dit de ce dossier.
    func arrete() {
        geste = nil
        Veille.fil.async {
            if let f = self.flux { FSEventStreamStop(f); FSEventStreamInvalidate(f); FSEventStreamRelease(f); self.flux = nil }
            Unmanaged.passUnretained(self).release()
        }
    }
    private func recoit(_ chemins: [String]) {
        let l = Set(chemins.compactMap { c -> String? in
            guard let r = c.range(of: racine) else { return nil }
            let court = String(c[r.upperBound...])
            return court.isEmpty || court.split(separator: "/").contains(where: { $0.hasPrefix(".") }) ? nil : court
        })
        if !l.isEmpty { DispatchQueue.main.async { self.geste?(l.sorted()) } }
    }
}

/// Pendant un essai : si le fil principal reste bloqué, dit où (la commande « sample » de macOS), sans quoi l'essai finirait sans rien expliquer.
enum Veilleur {
    private static let verrou = NSLock()
    private static var vu = Date()
    static func commence() {
        Thread.detachNewThread {
            var dits = 0
            while dits < 4 {
                DispatchQueue.main.async { verrou.lock(); vu = Date(); verrou.unlock() }
                Thread.sleep(forTimeInterval: 2)
                verrou.lock(); let bloque = Date().timeIntervalSince(vu); verrou.unlock()
                guard bloque > 9 else { continue }
                dits += 1
                print("ESSAI : le fil principal ne répond plus depuis \(Int(bloque)) s")
                let p = Process(), sortie = Pipe()
                p.executableURL = URL(fileURLWithPath: "/usr/bin/sample"); p.arguments = ["\(getpid())", "1", "-mayDie"]
                p.standardOutput = sortie; p.standardError = FileHandle.nullDevice
                guard (try? p.run()) != nil else { return }
                let t = String(decoding: sortie.fileHandleForReading.readDataToEndOfFile(), as: UTF8.self)
                for l in t.components(separatedBy: "\n").drop(while: { !$0.contains("Thread_") }).prefix(70) { print("  " + l.prefix(220)) }
                Thread.sleep(forTimeInterval: 15)
            }
        }
    }
}

/// Une avance dite au plus dix fois par seconde.
final class Dernier {
    private let verrou = NSLock()
    private var quand = Date.distantPast
    func passe(_ force: Bool) -> Bool {
        verrou.lock(); defer { verrou.unlock() }
        if !force, Date().timeIntervalSince(quand) < 0.1 { return false }
        quand = Date(); return true
    }
}

/// La première ouverture : l'ancienne appli gardait ses réglages, la clé du site, les modifications en attente et les montages à l'adresse en ligne.
/// On les y relit une fois, sur ce Mac et sans les envoyer nulle part, pour que l'éditeur les retrouve à sa nouvelle place.
final class Reprise: NSObject, WKNavigationDelegate {
    struct Garde { var memoire: String?; var fichiers: [String: Data] = [:] }      // ce que l'éditeur avait en mémoire (JSON) ; les fichiers à poser dans le dossier du site
    private let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 200, height: 200))
    private var suite: ((Garde) -> Void)?
    init(_ suite: @escaping (Garde) -> Void) {
        self.suite = suite
        super.init()
        web.navigationDelegate = self
        web.load(URLRequest(url: Copie.enLigne.appendingPathComponent("editeur/site.json"), timeoutInterval: 20))
        DispatchQueue.main.asyncAfter(deadline: .now() + 40) { [weak self] in self?.rends(Garde()) }
    }
    private func rends(_ g: Garde) { let s = suite; suite = nil; s?(g) }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.callAsyncJavaScript(Reprise.lecture, arguments: [:], in: nil, in: .page) { r in
            guard case .success(let v) = r, let d = v as? [String: Any] else { self.rends(Garde()); return }
            var g = Garde()
            if let m = d["memoire"] as? String, m.count > 2 { g.memoire = m.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029") }
            for (c, t) in d["fichiers"] as? [String: String] ?? [:] { if let x = Data(base64Encoded: t) { g.fichiers[c] = x } }
            self.rends(g)
        }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { rends(Garde()) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { rends(Garde()) }

    /// Les montages (ateliers.js) étaient dans la mémoire du navigateur : un fichier par montage dans travail/montages/, et ses sources venues de l'ordinateur à côté.
    static let lecture = """
    const enBase64 = b => new Promise((ok, non) => { const l = new FileReader(); l.onload = () => ok(String(l.result).split(",")[1] || ""); l.onerror = () => non(l.error); l.readAsDataURL(b); });
    const fichiers = {}, montages = await new Promise(ok => {
      const o = indexedDB.open("mep-ateliers"); o.onupgradeneeded = () => o.transaction.abort(); o.onerror = () => ok([]);
      o.onsuccess = () => { try { const r = o.result.transaction("montages").objectStore("montages").getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); } catch (e) { ok([]); } };
    });
    for (const m of montages) try {
      const sources = [], de = "travail/montages/" + m.id, les = {};
      for (const s of m.sources || []) {
        if (!s.fichier) { sources.push(s); continue; }
        les[de + "/" + s.n] = await enBase64(s.fichier); sources.push({ n: s.n, nom: s.nom, sorte: s.sorte, fichier: de + "/" + s.n });
      }
      les[de + ".json"] = await enBase64(new Blob([JSON.stringify(Object.assign({}, m, { sources, projet: typeof m.projet === "string" ? m.projet : await new Response(m.projet).text() }))]));
      Object.assign(fichiers, les);
    } catch (e) {}
    return { memoire: JSON.stringify(Object.assign({}, localStorage)), fichiers };
    """

    /// Les fichiers repris, posés dans le dossier du site ; ce qui y est déjà n'est jamais remplacé.
    static func pose(_ fichiers: [String: Data], _ s: Site) {
        for (c, d) in fichiers where c.hasPrefix("travail/montages/") && !c.split(separator: "/").contains(where: { $0.hasPrefix(".") }) {
            let u = s.dossier.appendingPathComponent(c)
            if Lieux.existe(u) { continue }
            try? Lieux.cree(u.deletingLastPathComponent())
            try? d.write(to: u, options: .atomic)
        }
    }
}

/// Les deux pages de l'appli elle-même, tant que l'éditeur n'est pas là.
enum Pages {
    static let style = "<!doctype html><meta charset=\"utf-8\"><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0b0a10;color:#eceaf6;font:15px/1.5 -apple-system,sans-serif;text-align:center}h1{font-size:21px;font-weight:600;margin:0 0 8px}p{color:#9d98b5;margin:0;max-width:52ch}.r{width:360px;height:6px;border-radius:3px;background:#241f38;margin:26px auto 10px;overflow:hidden}.r i{display:block;height:100%;width:0;background:#9781ff;border-radius:3px;transition:width .2s}a{display:inline-block;margin-top:18px;padding:9px 18px;border-radius:8px;background:#9781ff;color:#0b0a10;text-decoration:none;font-weight:600}</style>"
    static let installation = style + """
    <div><h1>Première ouverture</h1><p>Origami Atelier copie sur ton ordinateur le logiciel, ses polices et ton site. Ensuite, tout marche sans connexion.</p>
    <div class="r"><i></i></div><p id="q">Lecture de la liste des fichiers…</p></div>
    <script>var h=0;
    function patiente(s){clearInterval(h);function voir(){document.getElementById('q').textContent=s>0?'Le site en ligne demande une petite pause. La copie reprend toute seule dans '+s+' s…':'La copie reprend…';if(s--<=0)clearInterval(h)}h=setInterval(voir,1000);voir()}
    function avance(f,t){clearInterval(h);document.querySelector('.r i').style.width=(t?f/t*100:0)+'%';document.getElementById('q').textContent=f>=t?'Encore un instant…':Math.round(f/1e6)+' Mo sur '+Math.round(t/1e6)}</script>
    """
    static func souci(_ t: String) -> String {
        let s = t.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
        return style + "<div><h1>Origami Atelier n'a pas pu s'ouvrir.</h1><p>\(s)</p><p>La toute première ouverture a besoin d'une connexion ; les suivantes, non.</p><a href=\"atelier-reessaie:oui\">Réessayer</a></div>"
    }
}
