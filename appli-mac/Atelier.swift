// Origami Atelier : l'appli Mac de l'éditeur du site de la Compagnie Origami.
// Une fenêtre native autour de l'éditeur en ligne : l'éditeur se met donc à jour tout seul,
// l'appli n'est à refabriquer que si on change ce fichier. Fabrication : sh fabrique.sh

import Cocoa
import WebKit

let NOM = "Origami Atelier"
// L'adresse github.io renvoie toujours vers le domaine du site, même s'il change un jour.
let ADRESSE = URL(string: "https://sevanegu-pixel.github.io/site-origami/apercu/editeur/")!
// Les adresses qui restent dans la fenêtre ; tout le reste s'ouvre dans le navigateur.
let HOTES: Set<String> = ["sevanegu-pixel.github.io", "cie-origami.com", "www.cie-origami.com",
                          "compagnieorigami.com", "www.compagnieorigami.com", "localhost", "127.0.0.1"]
let FOND = NSColor(srgbRed: 11 / 255, green: 10 / 255, blue: 16 / 255, alpha: 1)

final class Atelier: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate {
    var fenetre: NSWindow!
    var web: WKWebView!
    let env = ProcessInfo.processInfo.environment
    var telechargements: [ObjectIdentifier: URL] = [:]
    var essaiFait = false
    var tentatives = 0
    let debut = Date()

    // Pour les essais : ATELIER_ADRESSE change l'adresse ouverte ; ATELIER_DOSSIER=<site fabriqué> sert ce dossier
    // à l'adresse atelier://site/ sans passer par le réseau ; ATELIER_ESSAI=<image.png> lance le script
    // ATELIER_ESSAI_JS dans l'éditeur, photographie la fenêtre et quitte.
    var depart: URL {
        if let a = env["ATELIER_ADRESSE"], let u = URL(string: a) { return u }
        return ADRESSE
    }
    var enEssai: Bool { env["ATELIER_ESSAI"] != nil }
    func trace(_ texte: String) {
        if enEssai { print(String(format: "ESSAI %5.1f s : ", Date().timeIntervalSince(debut)) + texte) }
    }
    func charge() {
        tentatives += 1
        web.load(URLRequest(url: depart, cachePolicy: .useProtocolCachePolicy, timeoutInterval: enEssai ? 25 : 60))
    }

    func applicationDidFinishLaunching(_ note: Notification) {
        menus()
        let c = WKWebViewConfiguration()
        c.applicationNameForUserAgent = "Version/17.0 Safari/605.1.15 OrigamiAtelier/1.0"
        if enEssai {
            let espion = "window.__erreurs=[];window.addEventListener('error',function(e){__erreurs.push(String(e.message)+' @'+e.filename+':'+e.lineno)});window.addEventListener('unhandledrejection',function(e){__erreurs.push('rejet : '+e.reason)});"
            c.userContentController.addUserScript(WKUserScript(source: espion, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        }
        if let d = env["ATELIER_DOSSIER"] { c.setURLSchemeHandler(Dossier(d), forURLScheme: "atelier") }
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1440, height: 900), configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        if #available(macOS 13.3, *) { web.isInspectable = true }
        if web.responds(to: NSSelectorFromString("_setDrawsBackground:")) { web.setValue(false, forKey: "drawsBackground") }  // pas d'éclair blanc à l'ouverture
        let z = UserDefaults.standard.double(forKey: "zoom")
        if z >= 0.5 && z <= 2 { web.pageZoom = CGFloat(z) }

        fenetre = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1440, height: 900),
                           styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
        fenetre.title = NOM
        fenetre.delegate = self
        fenetre.minSize = NSSize(width: 960, height: 600)
        fenetre.appearance = NSAppearance(named: .darkAqua)
        fenetre.titlebarAppearsTransparent = true
        fenetre.backgroundColor = FOND
        fenetre.tabbingMode = .disallowed
        fenetre.isReleasedWhenClosed = false
        fenetre.contentView = web
        if enEssai {
            fenetre.setFrame(NSRect(x: 40, y: 40, width: 1440, height: 900), display: false)
        } else {
            if !fenetre.setFrameUsingName("fenetre") {
                if let v = NSScreen.main?.visibleFrame {
                    fenetre.setFrame(v.insetBy(dx: min(40, v.width * 0.03), dy: min(30, v.height * 0.03)), display: false)
                } else {
                    fenetre.center()
                }
            }
            fenetre.setFrameAutosaveName("fenetre")
        }
        fenetre.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        charge()
        if enEssai {
            trace("ouverture de \(depart.absoluteString)")
            DispatchQueue.main.asyncAfter(deadline: .now() + 170) { print("ESSAI : trop long, abandon"); exit(2) }
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { return true }

    // ---------- menus ----------
    func menus() {
        let barre = NSMenu()
        func sousMenu(_ titre: String) -> NSMenu {
            let i = NSMenuItem()
            barre.addItem(i)
            let m = NSMenu(title: titre)
            i.submenu = m
            return m
        }
        func ligne(_ m: NSMenu, _ titre: String, _ action: Selector?, _ touche: String = "", _ modif: NSEvent.ModifierFlags = [.command], moi: Bool = false) {
            let i = m.addItem(withTitle: titre, action: action, keyEquivalent: touche)
            i.keyEquivalentModifierMask = modif
            if moi { i.target = self }
        }
        let a = sousMenu(NOM)
        ligne(a, "À propos d'\(NOM)", #selector(NSApplication.orderFrontStandardAboutPanel(_:)))
        a.addItem(.separator())
        ligne(a, "Masquer \(NOM)", #selector(NSApplication.hide(_:)), "h")
        ligne(a, "Masquer les autres", #selector(NSApplication.hideOtherApplications(_:)), "h", [.command, .option])
        ligne(a, "Tout afficher", #selector(NSApplication.unhideAllApplications(_:)))
        a.addItem(.separator())
        ligne(a, "Quitter \(NOM)", #selector(NSApplication.terminate(_:)), "q")

        let f = sousMenu("Fichier")
        ligne(f, "Enregistrer", #selector(enregistrer(_:)), "s", moi: true)
        ligne(f, "Publier…", #selector(publier(_:)), moi: true)
        f.addItem(.separator())
        ligne(f, "Fermer la fenêtre", #selector(NSWindow.performClose(_:)), "w")

        let e = sousMenu("Édition")
        ligne(e, "Annuler", #selector(annuler(_:)), "z", moi: true)
        ligne(e, "Rétablir", #selector(retablir(_:)), "z", [.command, .shift], moi: true)
        e.addItem(.separator())
        ligne(e, "Couper", #selector(NSText.cut(_:)), "x")
        ligne(e, "Copier", #selector(NSText.copy(_:)), "c")
        ligne(e, "Coller", #selector(NSText.paste(_:)), "v")
        ligne(e, "Tout sélectionner", #selector(NSText.selectAll(_:)), "a")

        let p = sousMenu("Présentation")
        ligne(p, "Recharger", #selector(recharger(_:)), "r", moi: true)
        ligne(p, "Revenir à l'éditeur", #selector(accueil(_:)), "e", [.command, .shift], moi: true)
        p.addItem(.separator())
        ligne(p, "Taille réelle", #selector(zoomNormal(_:)), "0", moi: true)
        ligne(p, "Agrandir", #selector(zoomPlus(_:)), "+", moi: true)
        ligne(p, "Réduire", #selector(zoomMoins(_:)), "-", moi: true)
        p.addItem(.separator())
        ligne(p, "Plein écran", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])

        let w = sousMenu("Fenêtre")
        ligne(w, "Placer dans le Dock", #selector(NSWindow.performMiniaturize(_:)), "m")
        ligne(w, "Réduire/agrandir", #selector(NSWindow.performZoom(_:)))
        NSApp.mainMenu = barre
        NSApp.windowsMenu = w
    }

    func js(_ code: String) { web.evaluateJavaScript(code, completionHandler: nil) }
    @objc func enregistrer(_ s: Any?) { js("if(window.enregistre)void enregistre()") }
    @objc func publier(_ s: Any?) { js("if(window.publie)void publie()") }
    @objc func accueil(_ s: Any?) { charge() }
    @objc func recharger(_ s: Any?) {
        if let u = web.url, u.host != nil { web.reload() } else { charge() }
    }
    // Annuler et Rétablir : dans la page, c'est l'éditeur qui sait quoi défaire ; ailleurs (une question de l'appli), le champ de texte.
    @objc func annuler(_ s: Any?) { defaire("undo:", "annuler") }
    @objc func retablir(_ s: Any?) { defaire("redo:", "retablir") }
    func defaire(_ action: String, _ quoi: String) {
        if let v = NSApp.keyWindow?.firstResponder as? NSView, v.isDescendant(of: web) {
            js("if(window.atelier)atelier.\(quoi)()")
        } else {
            NSApp.sendAction(Selector((action)), to: nil, from: self)
        }
    }
    @objc func zoomNormal(_ s: Any?) { zoom(1) }
    @objc func zoomPlus(_ s: Any?) { zoom(web.pageZoom + 0.1) }
    @objc func zoomMoins(_ s: Any?) { zoom(web.pageZoom - 0.1) }
    func zoom(_ z: CGFloat) {
        let v = min(2, max(0.5, (z * 10).rounded() / 10))
        web.pageZoom = v
        UserDefaults.standard.set(Double(v), forKey: "zoom")
    }

    // ---------- navigation ----------
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if #available(macOS 11.3, *), navigationAction.shouldPerformDownload {
            decisionHandler(.download)
            return
        }
        guard let u = navigationAction.request.url, let schema = u.scheme?.lowercased() else {
            decisionHandler(.allow)
            return
        }
        if schema == "mailto" || schema == "tel" {
            NSWorkspace.shared.open(u)
            decisionHandler(.cancel)
            return
        }
        let fenetrePrincipale = navigationAction.targetFrame?.isMainFrame ?? true
        if fenetrePrincipale && (schema == "http" || schema == "https") && !HOTES.contains(u.host?.lowercased() ?? "") {
            NSWorkspace.shared.open(u)     // lien vers l'extérieur : dans le navigateur
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if #available(macOS 11.3, *), !navigationResponse.canShowMIMEType {
            decisionHandler(.download)
        } else {
            decisionHandler(.allow)
        }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { echec(error) }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { echec(error) }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { trace("la page s'est arrêtée, rechargement"); webView.reload() }
    func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) { trace("demande de \(webView.url?.absoluteString ?? "?")") }
    func webView(_ webView: WKWebView, didReceiveServerRedirectForProvisionalNavigation navigation: WKNavigation!) { trace("renvoi vers \(webView.url?.absoluteString ?? "?")") }
    func webView(_ webView: WKWebView, didCommit navigation: WKNavigation!) { trace("réponse de \(webView.url?.absoluteString ?? "?")") }

    func echec(_ erreur: Error) {
        let n = erreur as NSError
        if n.domain == NSURLErrorDomain && n.code == NSURLErrorCancelled { return }
        if n.domain == "WebKitErrorDomain" && (n.code == 102 || n.code == 204) { return }   // navigation reprise par l'appli (téléchargement, lien externe)
        if enEssai {
            trace("la page ne s'ouvre pas (tentative \(tentatives)) : \(n.domain) \(n.code) \(n.localizedDescription)")
            if tentatives >= 3 { exit(3) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 2) { self.charge() }
            return
        }
        let texte = n.localizedDescription.replacingOccurrences(of: "&", with: "&amp;").replacingOccurrences(of: "<", with: "&lt;")
        let html = """
        <!doctype html><meta charset="utf-8"><body style="margin:0;height:100vh;display:grid;place-items:center;background:#0b0a10;color:#eceaf6;font:15px -apple-system,sans-serif;text-align:center">
        <div><p style="font-size:21px;margin:0 0 8px">L'éditeur n'a pas pu s'ouvrir.</p><p style="color:#9d98b5;margin:0">\(texte)</p>
        <p><a href="\(depart.absoluteString)" style="display:inline-block;margin-top:18px;padding:9px 18px;border-radius:8px;background:#9781ff;color:#0b0a10;text-decoration:none;font-weight:600">Réessayer</a></p></div>
        """
        web.loadHTMLString(html, baseURL: nil)
    }

    // ---------- essai automatique ----------
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let sortie = env["ATELIER_ESSAI"], !essaiFait, webView.url?.host != nil else { return }
        essaiFait = true
        var corps = "return JSON.stringify({adresse: location.href, titre: document.title, erreurs: window.__erreurs || []})"
        if let f = env["ATELIER_ESSAI_JS"], let s = try? String(contentsOfFile: f, encoding: .utf8) { corps = s }
        webView.callAsyncJavaScript(corps, arguments: [:], in: nil, in: .page) { resultat in
            var bon = false
            switch resultat {
            case .success(let v):
                bon = true
                self.trace("réussi : \(v)")
            case .failure(let e):
                self.trace("le script a échoué : \(e)")
            }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) {
                webView.takeSnapshot(with: nil) { image, _ in
                    if let t = image?.tiffRepresentation, let b = NSBitmapImageRep(data: t), let png = b.representation(using: .png, properties: [:]) {
                        try? png.write(to: URL(fileURLWithPath: sortie))
                    } else {
                        self.trace("pas de photo de la fenêtre")
                    }
                    exit(bon ? 0 : 4)
                }
            }
        }
    }

    // ---------- ce que la page demande à l'appli ----------
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let u = navigationAction.request.url { NSWorkspace.shared.open(u) }   // « nouvel onglet » : dans le navigateur
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        if enEssai { trace("alerte : \(message)"); completionHandler(); return }
        let a = NSAlert()
        a.messageText = NOM
        a.informativeText = message
        a.addButton(withTitle: "OK")
        a.beginSheetModal(for: fenetre) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        if enEssai { trace("question : \(message)"); completionHandler(false); return }
        let a = NSAlert()
        a.messageText = NOM
        a.informativeText = message
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Annuler")
        a.beginSheetModal(for: fenetre) { r in completionHandler(r == .alertFirstButtonReturn) }
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        let a = NSAlert()
        a.messageText = NOM
        a.informativeText = prompt
        let champ = NSTextField(frame: NSRect(x: 0, y: 0, width: 320, height: 24))
        champ.stringValue = defaultText ?? ""
        a.accessoryView = champ
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Annuler")
        a.beginSheetModal(for: fenetre) { r in completionHandler(r == .alertFirstButtonReturn ? champ.stringValue : nil) }
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let p = NSOpenPanel()
        p.allowsMultipleSelection = parameters.allowsMultipleSelection
        p.canChooseDirectories = false
        p.canChooseFiles = true
        p.beginSheetModal(for: fenetre) { r in completionHandler(r == .OK ? p.urls : nil) }
    }
}

// Les fichiers que la page fait télécharger vont dans Téléchargements, puis le Finder les montre.
@available(macOS 11.3, *)
extension Atelier: WKDownloadDelegate {
    func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
    func webView(_ webView: WKWebView, navigationResponse: WKNavigationResponse, didBecome download: WKDownload) { download.delegate = self }

    func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
        let dossier = FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask).first ?? FileManager.default.temporaryDirectory
        let nom = suggestedFilename as NSString
        var cible = dossier.appendingPathComponent(suggestedFilename)
        var n = 2
        while FileManager.default.fileExists(atPath: cible.path) {
            let suite = nom.pathExtension.isEmpty ? "\(nom.deletingPathExtension) \(n)" : "\(nom.deletingPathExtension) \(n).\(nom.pathExtension)"
            cible = dossier.appendingPathComponent(suite)
            n += 1
        }
        telechargements[ObjectIdentifier(download)] = cible
        completionHandler(cible)
    }

    func downloadDidFinish(_ download: WKDownload) {
        if let u = telechargements.removeValue(forKey: ObjectIdentifier(download)) { NSWorkspace.shared.activateFileViewerSelecting([u]) }
    }

    func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
        telechargements.removeValue(forKey: ObjectIdentifier(download))
    }
}

// Pour les essais : sert le dossier du site fabriqué à l'adresse atelier://site/, sans passer par le réseau.
final class Dossier: NSObject, WKURLSchemeHandler {
    let racine: String
    let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8",
                 "json": "application/json; charset=utf-8", "webmanifest": "application/manifest+json", "svg": "image/svg+xml",
                 "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "webp": "image/webp", "gif": "image/gif",
                 "ico": "image/x-icon", "woff2": "font/woff2", "mp4": "video/mp4", "pdf": "application/pdf"]

    init(_ chemin: String) { racine = URL(fileURLWithPath: chemin).standardizedFileURL.path }

    func webView(_ webView: WKWebView, start tache: WKURLSchemeTask) {
        guard let u = tache.request.url else { tache.didFailWithError(URLError(.badURL)); return }
        var chemin = u.path
        if chemin.hasSuffix("/") { chemin.removeLast() }
        if chemin.isEmpty || u.hasDirectoryPath { chemin += "/index.html" }
        let fichier = URL(fileURLWithPath: racine + chemin).standardizedFileURL
        var code = 200
        var type = types[fichier.pathExtension.lowercased()] ?? "application/octet-stream"
        var donnees = Data("introuvable".utf8)
        if fichier.path.hasPrefix(racine + "/"), let d = try? Data(contentsOf: fichier) {
            donnees = d
        } else {
            code = 404
            type = "text/plain; charset=utf-8"
        }
        let entetes = ["Content-Type": type, "Content-Length": String(donnees.count), "Cache-Control": "no-store"]
        tache.didReceive(HTTPURLResponse(url: u, statusCode: code, httpVersion: "HTTP/1.1", headerFields: entetes)!)
        tache.didReceive(donnees)
        tache.didFinish()
    }

    func webView(_ webView: WKWebView, stop tache: WKURLSchemeTask) {}
}

@main
enum Lancement {
    @MainActor static func main() {
        setvbuf(stdout, nil, _IOLBF, 0)
        let appli = NSApplication.shared
        let atelier = Atelier()
        appli.delegate = atelier
        appli.setActivationPolicy(.regular)
        withExtendedLifetime(atelier) { appli.run() }   // le délégué n'est pas retenu par l'application
    }
}
