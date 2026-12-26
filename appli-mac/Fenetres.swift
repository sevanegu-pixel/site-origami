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
final class Veille {
    private var flux: FSEventStreamRef?
    private let racine: String
    private let geste: ([String]) -> Void

    init(_ dossier: URL, _ geste: @escaping ([String]) -> Void) {
        racine = dossier.resolvingSymlinksInPath().path + "/"
        self.geste = geste
        var contexte = FSEventStreamContext(version: 0, info: Unmanaged.passUnretained(self).toOpaque(), retain: nil, release: nil, copyDescription: nil)
        let rappel: FSEventStreamCallback = { _, info, _, chemins, _, _ in
            guard let info = info else { return }
            Unmanaged<Veille>.fromOpaque(info).takeUnretainedValue().recoit(unsafeBitCast(chemins, to: NSArray.self) as? [String] ?? [])
        }
        flux = FSEventStreamCreate(nil, rappel, &contexte, [dossier.path] as CFArray, FSEventStreamEventId(kFSEventStreamEventIdSinceNow), 1.0,
                                   FSEventStreamCreateFlags(kFSEventStreamCreateFlagUseCFTypes | kFSEventStreamCreateFlagFileEvents | kFSEventStreamCreateFlagIgnoreSelf))
        if let f = flux { FSEventStreamSetDispatchQueue(f, .main); FSEventStreamStart(f) }
    }
    private func recoit(_ chemins: [String]) {
        let l = Set(chemins.compactMap { c -> String? in
            guard let r = c.range(of: racine) else { return nil }
            let court = String(c[r.upperBound...])
            return court.isEmpty || court.split(separator: "/").contains(where: { $0.hasPrefix(".") }) ? nil : court
        })
        if !l.isEmpty { geste(l.sorted()) }
    }
    deinit { if let f = flux { FSEventStreamStop(f); FSEventStreamInvalidate(f); FSEventStreamRelease(f) } }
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

/// La première ouverture : l'ancienne appli gardait ses réglages, la clé du site et les modifications en attente à l'adresse en ligne.
/// On les y relit une fois, sur ce Mac et sans les envoyer nulle part, pour que l'éditeur les retrouve à sa nouvelle adresse.
final class Reprise: NSObject, WKNavigationDelegate {
    private let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 200, height: 200))
    private var suite: ((String?) -> Void)?
    init(_ suite: @escaping (String?) -> Void) {
        self.suite = suite
        super.init()
        web.navigationDelegate = self
        web.load(URLRequest(url: Copie.enLigne.appendingPathComponent("editeur/site.json"), timeoutInterval: 20))
        DispatchQueue.main.asyncAfter(deadline: .now() + 22) { [weak self] in self?.rends(nil) }
    }
    private func rends(_ r: String?) { let s = suite; suite = nil; s?(r) }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        webView.evaluateJavaScript("JSON.stringify(Object.assign({},localStorage))") { v, _ in
            let t = v as? String
            self.rends(t.flatMap { $0.count > 2 ? $0.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029") : nil })
        }
    }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { rends(nil) }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { rends(nil) }
}

/// Les deux pages de l'appli elle-même, tant que l'éditeur n'est pas là.
enum Pages {
    static let style = "<!doctype html><meta charset=\"utf-8\"><style>body{margin:0;height:100vh;display:grid;place-items:center;background:#0b0a10;color:#eceaf6;font:15px/1.5 -apple-system,sans-serif;text-align:center}h1{font-size:21px;font-weight:600;margin:0 0 8px}p{color:#9d98b5;margin:0;max-width:52ch}.r{width:360px;height:6px;border-radius:3px;background:#241f38;margin:26px auto 10px;overflow:hidden}.r i{display:block;height:100%;width:0;background:#9781ff;border-radius:3px;transition:width .2s}a{display:inline-block;margin-top:18px;padding:9px 18px;border-radius:8px;background:#9781ff;color:#0b0a10;text-decoration:none;font-weight:600}</style>"
    static let installation = style + """
    <div><h1>Première ouverture</h1><p>Origami Atelier copie sur ton ordinateur le logiciel, ses polices et ton site. Ensuite, tout marche sans connexion.</p>
    <div class="r"><i></i></div><p id="q">Lecture de la liste des fichiers…</p></div>
    <script>function avance(f,t){document.querySelector('.r i').style.width=(t?f/t*100:0)+'%';document.getElementById('q').textContent=f>=t?'Encore un instant…':Math.round(f/1e6)+' Mo sur '+Math.round(t/1e6)}</script>
    """
    static func souci(_ t: String) -> String {
        let s = t.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
        return style + "<div><h1>Origami Atelier n'a pas pu s'ouvrir.</h1><p>\(s)</p><p>La toute première ouverture a besoin d'une connexion ; les suivantes, non.</p><a href=\"atelier-reessaie:oui\">Réessayer</a></div>"
    }
}
