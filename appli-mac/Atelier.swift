// Origami Atelier : l'appli Mac de l'éditeur de sites de la Compagnie Origami.
// Une vraie fenêtre autour de l'éditeur (dossier editeur/ du dépôt), qui vit entièrement sur le Mac : le logiciel, ses polices et le site y sont
// copiés à la première ouverture, puis tenus à jour quand il y a une connexion (Copie.swift). Tout le reste marche sans réseau.
//   Sites.swift : où vivent les fichiers, un site · Service.swift : l'adresse atelier://localhost/ · Pont.swift : ce que l'éditeur demande à l'appli
//   Fenetres.swift : les fenêtres à part (« Pages », « Fichiers »…) · Serveur.swift : le site vu dans le navigateur · Version.swift : l'appli remplacée
//   pendant qu'elle est ouverte · ici : la fenêtre du site, les menus, les questions, l'essai automatique.
// Fabrication : sh fabrique.sh

import Cocoa
import WebKit

let NOM = "Origami Atelier"
/// « localhost » compte : WebKit traite alors la page comme une page sûre, ce que demandent la fabrication de vidéos (WebCodecs) et le presse-papiers.
let ADRESSE = URL(string: "atelier://localhost/")!
let EDITEUR = ADRESSE.appendingPathComponent("editeur/")
let FOND = NSColor(srgbRed: 11 / 255, green: 10 / 255, blue: 16 / 255, alpha: 1)

final class Atelier: NSObject, NSApplicationDelegate, NSWindowDelegate, NSMenuItemValidation, NSMenuDelegate, WKNavigationDelegate, WKUIDelegate {
    var fenetre: NSWindow!
    var web: WKWebView!
    let env = ProcessInfo.processInfo.environment
    var telechargements: [ObjectIdentifier: URL] = [:]
    let debut = Date()

    let carte = Carte()
    lazy var service: Service = { let s = Service(); s.trouve = { [carte = self.carte] in carte.lit($0) }; return s }()
    lazy var pont: Pont = { let p = Pont(self.carte); p.appli = self; return p }()
    let copie = Copie()
    var veille: Veille?
    var filles: [String: Fille] = [:]
    /// « Voir le site dans le navigateur » : une adresse à chaque site, pour que deux sites ouverts dans le navigateur ne se mélangent pas.
    private var serveurs: [String: Serveur] = [:]
    func serveur(_ s: Site) -> Serveur { if let x = serveurs[s.fiche.id] { return x }; let x = Serveur(); serveurs[s.fiche.id] = x; return x }
    /// Ce que l'éditeur dit de lui : { modifie, coches: [commandes cochées], eteintes: [commandes sans effet pour l'instant] }.
    var etat: [String: Any] = [:] { didSet { fenetre?.isDocumentEdited = etat["modifie"] as? Bool ?? false; complete(etat["menus"] as? [[String: Any]] ?? []) } }
    private var complements: NSArray = []
    private var aOuvrir: URL?
    private var enMarche = false
    private var occupe = false             // une vérification est en cours
    private var horloge: Timer?
    private var reprise: Reprise?

    // Pour les essais : ATELIER_ESSAI=<image.png> lance dans l'éditeur le script ATELIER_ESSAI_JS (ou plusieurs, séparés par « : » : un par
    // chargement), photographie la fenêtre et quitte. ATELIER_SOURCE=<file://… ou https://…/apercu/> dit d'où copier le logiciel et le site,
    // ATELIER_APPUI et ATELIER_SITES où les ranger. ATELIER_ESSAI_WEB=1 : l'éditeur ne sait pas qu'il est dans l'appli, comme en ligne.
    var enEssai: Bool { env["ATELIER_ESSAI"] != nil }
    lazy var scripts: [String] = (env["ATELIER_ESSAI_JS"] ?? "").split(separator: ":").map(String.init)
    func trace(_ texte: String) {
        if enEssai { print(String(format: "ESSAI %5.1f s : ", Date().timeIntervalSince(debut)) + texte) }
    }

    func applicationDidFinishLaunching(_ note: Notification) {
        if enEssai { Veilleur.commence() }
        menus()
        let c = WKWebViewConfiguration()
        c.applicationNameForUserAgent = "Version/17.0 Safari/605.1.15 OrigamiAtelier/2.0"
        c.setURLSchemeHandler(service, forURLScheme: "atelier")
        if enEssai, #available(macOS 14, *) { c.websiteDataStore = WKWebsiteDataStore(forIdentifier: UUID()) }      // un essai part d'une mémoire vide, et ne touche jamais à celle de tous les jours (brouillons, clé)
        c.userContentController.addScriptMessageHandler(pont, contentWorld: .page, name: "atelier")
        c.preferences.javaScriptCanOpenWindowsAutomatically = true      // les fenêtres à part s'ouvrent aussi depuis les menus du Mac
        c.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1440, height: 900), configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsBackForwardNavigationGestures = false
        habille(web)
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
        if enEssai { DispatchQueue.main.asyncAfter(deadline: .now() + (Double(env["ATELIER_ESSAI_LIMITE"] ?? "") ?? 400)) { print("ESSAI : trop long, abandon"); exit(2) } }
        surveilleVersion()
        enMarche = true
        demarre()
    }
    func applicationDidBecomeActive(_ note: Notification) { regardeVersion() }

    func habille(_ w: WKWebView) {
        if #available(macOS 13.3, *) { w.isInspectable = true }
        if w.responds(to: NSSelectorFromString("_setDrawsBackground:")) { w.setValue(false, forKey: "drawsBackground") }      // pas d'éclair blanc à l'ouverture
    }

    // ---------- ouvrir ----------
    /// Au lancement : le site d'hier, ou, la toute première fois, la copie du logiciel et du site.
    func demarre() {
        copie.pose()
        if Copie.installe, let u = aOuvrir, let s = Site.lis(u) { aOuvrir = nil; ouvre(s); return }
        if Copie.installe, let s = Recents.liste.first ?? sitesRanges().first { ouvre(s); return }
        installe()
    }
    func sitesRanges() -> [Site] {
        ((try? FileManager.default.contentsOfDirectory(at: Lieux.sites, includingPropertiesForKeys: nil)) ?? []).compactMap { Site.lis($0) }.sorted { $0.lie && !$1.lie }
    }

    func installe() {
        fenetre.title = NOM
        web.loadHTMLString(Pages.installation, baseURL: nil)
        trace("première ouverture : copie depuis \(Copie.source.absoluteString)")
        let dernier = Dernier()
        DispatchQueue.global(qos: .userInitiated).async { [self] in
            do {
                let f = try copie.fiche()
                let site = try sitesRanges().first(where: { $0.fiche.depot == f.depot }) ?? Site.cree(Lieux.place(f.nom, dans: Lieux.sites), id: "origami", depot: f.depot)
                copie.patiente = { s in DispatchQueue.main.async { self.trace("le site en ligne demande d'attendre : pause de \(Int(s)) s"); self.js("window.patiente&&patiente(\(Int(s.rounded(.up))))") } }
                defer { copie.patiente = nil }
                _ = try copie.metAJour(site) { fait, total in
                    guard dernier.passe(fait == total) else { return }
                    DispatchQueue.main.async { self.js("window.avance&&avance(\(fait),\(total))") }
                }
                DispatchQueue.main.async {
                    self.copie.pose()
                    self.trace("copie faite")
                    if self.enEssai || UserDefaults.standard.bool(forKey: "repris") { self.ouvre(site); return }
                    self.reprise = Reprise { g in self.reprise = nil; Reprise.pose(g.fichiers, site); self.ouvre(site, reprend: g.memoire) }
                }
            } catch {
                let t = error.localizedDescription
                DispatchQueue.main.async { self.trace("la copie a échoué : \(t)"); if self.enEssai { exit(3) }; self.web.loadHTMLString(Pages.souci(t), baseURL: nil) }
            }
        }
    }

    func ouvre(_ s: Site, reprend: String? = nil) {
        fermeFilles()
        carte.site = s
        Recents.note(s)
        titre()
        poseScripts(reprend)
        veille?.arrete()
        veille = Veille(s.dossier) { [weak self] chemins in self?.jsAvec("window.dispatchEvent(new CustomEvent('atelier-disque',{detail:{chemins:v}}))", chemins) }
        trace("ouverture de \(s.nom)")
        web.load(URLRequest(url: EDITEUR))
        horloge?.invalidate()
        if !enEssai {
            horloge = Timer.scheduledTimer(withTimeInterval: 1200, repeats: true) { [weak self] _ in self?.verifie() }
            DispatchQueue.main.asyncAfter(deadline: .now() + 6) { [weak self] in self?.verifie() }
        }
    }
    func titre() {
        fenetre.title = carte.site?.nom ?? NOM
        if !enEssai { fenetre.representedURL = carte.site?.dossier }      // l'icône du dossier, à côté du titre ; sur les Mac de GitHub, le service des icônes ne répond pas et la fenêtre attendrait sans fin
    }

    /// Ce que l'éditeur trouve en s'ouvrant : le site, et, la première fois, les réglages et la clé que gardait l'ancienne appli.
    private func poseScripts(_ reprend: String?) {
        let c = web.configuration.userContentController
        c.removeAllUserScripts()
        if enEssai {
            let espion = "window.__erreurs=[];window.addEventListener('error',function(e){__erreurs.push(String(e.message)+' @'+e.filename+':'+e.lineno)});window.addEventListener('unhandledrejection',function(e){__erreurs.push('rejet : '+e.reason)});"
            c.addUserScript(WKUserScript(source: espion, injectionTime: .atDocumentStart, forMainFrameOnly: false))
        }
        guard let s = carte.site, env["ATELIER_ESSAI_WEB"] == nil else { return }
        let moi: [String: Any] = ["version": 4, "modeles": true, "appli": Version.ici?.nom ?? "", "commit": Copie.commit, "essai": enEssai, "site": ["id": s.fiche.id, "nom": s.nom, "depot": s.fiche.depot, "dossier": s.dossier.path]]
        c.addUserScript(WKUserScript(source: "if(location.protocol==='atelier:')window.ATELIER_MAC=\(json(moi));", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        if let r = reprend {
            c.addUserScript(WKUserScript(source: "if(location.protocol==='atelier:')(function(r){for(var k in r)if(localStorage.getItem(k)===null)localStorage.setItem(k,r[k])})(\(r));", injectionTime: .atDocumentStart, forMainFrameOnly: true))
            UserDefaults.standard.set(true, forKey: "repris")
        }
    }
    func json(_ v: Any) -> String {
        guard let d = try? JSONSerialization.data(withJSONObject: v, options: [.fragmentsAllowed]), let t = String(data: d, encoding: .utf8) else { return "null" }
        return t.replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    }

    /// Le logiciel et le site en ligne ont-ils changé ? Si oui, ce qui a changé arrive en silence ; l'éditeur est prévenu quand tout est là.
    func verifie() {
        guard !occupe, let s = carte.site else { return }
        occupe = true
        DispatchQueue.global(qos: .utility).async { [self] in
            let n = try? copie.metAJour(s.lie ? s : nil) { _, _ in }
            DispatchQueue.main.async {
                self.occupe = false
                guard let n = n else { return }
                self.jsAvec("window.atelierNouveau&&atelierNouveau(v)", ["logiciel": n.logiciel, "pages": n.pages && self.carte.site === s, "commit": n.commit] as [String: Any])
            }
        }
    }

    // un double-clic sur un document « .atelier », ou un dossier de site posé sur l'icône
    func application(_ sender: NSApplication, openFile chemin: String) -> Bool {
        let u = URL(fileURLWithPath: chemin)
        guard Site.lis(u) != nil else { return false }
        if enMarche, Copie.installe, let s = Site.lis(u) { change(s) } else { aOuvrir = u }
        return true
    }

    /// Quitte le site ouvert sans rien perdre, puis ouvre l'autre.
    func change(_ s: Site) {
        if s.dossier == carte.site?.dossier { fenetre.makeKeyAndOrderFront(nil); return }
        range { self.ouvre(s) }
    }
    func range(_ suite: @escaping () -> Void) {
        var fait = false
        let fini = { if !fait { fait = true; suite() } }
        web.callAsyncJavaScript("if(window.atelierDepart)await atelierDepart();return true", arguments: [:], in: nil, in: .page) { _ in fini() }
        DispatchQueue.main.asyncAfter(deadline: .now() + 3, execute: fini)
    }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        guard carte.site != nil, web.url?.scheme == "atelier" else { return .terminateNow }
        range { NSApp.reply(toApplicationShouldTerminate: true) }
        return .terminateLater
    }
    func windowWillClose(_ note: Notification) {
        guard let w = note.object as? NSWindow else { return }
        if w === fenetre { fermeFilles() } else { filleFermee(w) }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { return true }
    func applicationWillTerminate(_ note: Notification) { Correcteur.seul.arrete() }      // le serveur du correcteur ne survit pas à l'appli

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

        // Une commande de l'éditeur : son nom part à la page (atelierMenu, dans mac.js), qui sait la faire.
        func ordre(_ m: NSMenu, _ titre: String, _ nom: String, _ touche: String = "", _ modif: NSEvent.ModifierFlags = [.command]) {
            ligne(m, titre, #selector(commande(_:)), touche, modif, moi: true)
            m.items.last?.representedObject = nom
        }
        let f = sousMenu("Fichier")
        ligne(f, "Nouveau site…", #selector(nouveauSite(_:)), "n", moi: true)
        ligne(f, "Ouvrir un site…", #selector(ouvrirSite(_:)), "o", moi: true)
        let r = f.addItem(withTitle: "Ouvrir un site récent", action: nil, keyEquivalent: "")
        let recents = NSMenu(title: "Ouvrir un site récent")
        recents.delegate = self
        r.submenu = recents
        f.addItem(.separator())
        ordre(f, "Enregistrer", "enregistrer", "s")
        ordre(f, "Enregistrer sous…", "sous", "s", [.command, .shift])
        ordre(f, "Historique des enregistrements…", "historique")
        f.addItem(.separator())
        ordre(f, "Importer des fichiers…", "importer", "i")
        ligne(f, "Montrer le dossier du site dans le Finder", #selector(montre(_:)), moi: true)
        f.addItem(.separator())
        ordre(f, "Voir le site dans le navigateur, depuis cet ordinateur", "voir", "b")
        ordre(f, "Exporter le site…", "exporter", "e")
        ordre(f, "Envoyer en ligne maintenant", "envoyer")
        ordre(f, "Publier…", "publier")
        f.addItem(.separator())
        ordre(f, "Réglages du site…", "site", ",")
        ordre(f, "Connexion au site…", "connexion")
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
        e.addItem(.separator())
        ordre(e, "Dupliquer l'objet", "dupliquer", "d")
        ordre(e, "Supprimer l'objet", "supprimer")
        ordre(e, "Ne rien choisir", "rien")

        let g = sousMenu("Insertion")
        for (t, n) in [("Texte", "texte"), ("Titre", "titre"), ("Bouton", "bouton")] { ordre(g, t, "ajoute:" + n) }
        g.addItem(.separator())
        for (t, n) in [("Image…", "image"), ("Vidéo…", "video"), ("Galerie…", "galerie")] { ordre(g, t, "ajoute:" + n) }
        ordre(g, "Symbole…", "symboles")
        g.addItem(.separator())
        for (t, n) in [("Forme", "rect"), ("Ligne", "ligne"), ("Section", "section"), ("Fenêtre surgissante", "fenetre")] { ordre(g, t, "ajoute:" + n) }
        g.addItem(.separator())
        ordre(g, "Page…", "page-neuve", "p", [.command, .shift])
        ordre(g, "Tout le catalogue", "catalogue")

        let p = sousMenu("Présentation")
        ordre(p, "Ordinateur", "ordinateur", "1")
        ordre(p, "Téléphone", "telephone", "2")
        p.addItem(.separator())
        ordre(p, "Éditer", "editer")
        ordre(p, "Naviguer dans le site", "naviguer")
        p.addItem(.separator())
        ordre(p, "Volet des calques", "calques")
        ordre(p, "Règles, repères et grille…", "regles")
        p.addItem(.separator())
        ordre(p, "Page à 100 %", "zoom-1")
        ordre(p, "Page ajustée à la fenêtre", "zoom-0")
        ligne(p, "Interface en taille réelle", #selector(zoomNormal(_:)), "0", [.command, .option], moi: true)
        ligne(p, "Agrandir l'interface", #selector(zoomPlus(_:)), "+", [.command, .option], moi: true)
        ligne(p, "Réduire l'interface", #selector(zoomMoins(_:)), "-", [.command, .option], moi: true)
        p.addItem(.separator())
        ligne(p, "Recharger", #selector(recharger(_:)), "r", moi: true)
        ligne(p, "Plein écran", #selector(NSWindow.toggleFullScreen(_:)), "f", [.command, .control])

        let w = sousMenu("Fenêtre")
        ordre(w, "Pages", "pages", "p", [.command, .option])
        ordre(w, "Fichiers", "fichiers", "f", [.command, .option])
        ordre(w, "Symboles", "symboles", "y", [.command, .option])
        ordre(w, "Polices", "polices", "t", [.command, .option])
        ordre(w, "Thème du site", "theme")
        w.addItem(.separator())
        ordre(w, "Retoucher une image (PhotoCraft)", "retouche")
        ordre(w, "Monter une vidéo (FilmCraft)", "montage")
        w.addItem(.separator())
        ligne(w, "Placer dans le Dock", #selector(NSWindow.performMiniaturize(_:)), "m")
        ligne(w, "Réduire/agrandir", #selector(NSWindow.performZoom(_:)))
        NSApp.mainMenu = barre
        NSApp.windowsMenu = w
    }

    /// Ce que l'éditeur ajoute aux menus : il se met à jour tout seul, l'appli non. Une commande nouvelle y arrive donc sans refabriquer l'appli (atelierCommande, dans mac.js).
    /// [{ menu, titre, nom, apres (la commande qui précède ; sinon à la fin), touche, avec: "maj alt ctrl" }]. Sans titre : un trait. Un menu inconnu se crée, avant « Fenêtre ».
    private func complete(_ l: [[String: Any]]) {
        if complements.isEqual(to: l) { return }
        complements = l as NSArray
        menus()
        guard let barre = NSApp.mainMenu else { return }
        let clefs: [(String, NSEvent.ModifierFlags)] = [("maj", .shift), ("alt", .option), ("ctrl", .control)]
        for x in l {
            guard let t = x["menu"] as? String else { continue }
            var m = barre.items.compactMap { $0.submenu }.first { $0.title == t }
            if m == nil {
                let i = NSMenuItem()
                i.submenu = NSMenu(title: t)
                barre.insertItem(i, at: max(1, barre.items.count - 1))
                m = i.submenu
            }
            guard let menu = m else { continue }
            var i = NSMenuItem.separator()
            if let titre = x["titre"] as? String, let nom = x["nom"] as? String {
                if menu.items.contains(where: { $0.representedObject as? String == nom }) { continue }
                i = NSMenuItem(title: titre, action: #selector(commande(_:)), keyEquivalent: x["touche"] as? String ?? "")
                i.keyEquivalentModifierMask = [.command]
                for (mot, clef) in clefs where (x["avec"] as? String ?? "").contains(mot) { i.keyEquivalentModifierMask.insert(clef) }
                i.target = self
                i.representedObject = nom
            }
            if let a = x["apres"] as? String, let k = menu.items.firstIndex(where: { $0.representedObject as? String == a }) { menu.insertItem(i, at: k + 1) } else { menu.addItem(i) }
        }
    }

    func js(_ code: String) { web.evaluateJavaScript(code, completionHandler: nil) }
    func jsAvec(_ code: String, _ v: Any) { js("(function(v){\(code)})(\(json(v)))") }
    @objc func commande(_ s: Any?) { if let n = (s as? NSMenuItem)?.representedObject as? String { jsAvec("window.atelierMenu&&atelierMenu(v)", n) } }
    func validateMenuItem(_ i: NSMenuItem) -> Bool {
        let ouvert = web?.url?.scheme == "atelier"
        guard let n = i.representedObject as? String else { return i.action == #selector(montre(_:)) || i.action == #selector(nouveauSite(_:)) ? ouvert : true }
        i.state = (etat["coches"] as? [String] ?? []).contains(n) ? .on : .off
        return ouvert && !(etat["eteintes"] as? [String] ?? []).contains(n)
    }
    func menuNeedsUpdate(_ m: NSMenu) {      // « Ouvrir un site récent »
        m.removeAllItems()
        let l = Recents.liste
        for s in l {
            let seul = l.filter { $0.nom == s.nom }.count == 1      // deux sites du même nom, rangés à deux endroits : l'endroit les distingue
            let i = m.addItem(withTitle: seul ? s.nom : "\(s.nom) (\(s.dossier.deletingLastPathComponent().lastPathComponent))", action: #selector(ouvrirRecent(_:)), keyEquivalent: "")
            i.target = self; i.representedObject = nil; i.toolTip = s.dossier.path; i.state = s.dossier == carte.site?.dossier ? .on : .off
            i.identifier = NSUserInterfaceItemIdentifier(s.dossier.path)
        }
        if m.items.isEmpty { m.addItem(withTitle: "Aucun", action: nil, keyEquivalent: "") }
    }
    @objc func ouvrirRecent(_ s: Any?) { if let c = (s as? NSMenuItem)?.identifier?.rawValue, let x = Site.lis(URL(fileURLWithPath: c)) { change(x) } }
    @objc func montre(_ s: Any?) { if let u = carte.site?.dossier { NSWorkspace.shared.activateFileViewerSelecting([u]) } }

    /// Une question du Mac (choisir un dossier, un nom) : elle descend de la fenêtre qui l'a posée. Pendant les essais, elle prend la réponse toute faite.
    func feuille(_ p: NSSavePanel, pour w: WKWebView?, _ suite: @escaping (NSApplication.ModalResponse) -> Void) {
        if enEssai { print("ESSAI : une question du Mac pendant l'essai"); suite(.cancel); return }
        p.beginSheetModal(for: w?.window ?? fenetre, completionHandler: suite)
    }
    /// Où ranger un site, et sous quel nom ; rien si la personne renonce. Le nom proposé est libre (« Mon site 2 ») : sinon, le Mac demanderait s'il faut remplacer l'autre.
    private func ouPlacer(_ titre: String, _ propose: String, _ message: String, _ suite: @escaping ((nom: String, parent: URL)?) -> Void) {
        let nom = Lieux.place(propose, dans: Lieux.sites).lastPathComponent
        if enEssai { suite((env["ATELIER_ESSAI_NOM"] ?? nom, Lieux.sites)); return }
        try? Lieux.cree(Lieux.sites)
        let p = NSSavePanel()
        p.title = titre; p.prompt = "Créer"; p.nameFieldLabel = "Nom du site :"; p.nameFieldStringValue = nom; p.message = message
        p.directoryURL = Lieux.sites; p.canCreateDirectories = true
        p.beginSheetModal(for: fenetre) { r in if r == .OK, let u = p.url { suite((u.lastPathComponent, u.deletingLastPathComponent())) } else { suite(nil) } }
    }
    /// « Nouveau site… » du menu : l'éditeur montre d'abord les modèles (page vierge ou un modèle), puis revient par « site.nouveau ».
    /// Sans éditeur ouvert, ou dans un essai, le site part d'une page vierge.
    @objc func nouveauSite(_ s: Any?) {
        if !enEssai, carte.site != nil, s is NSMenuItem {
            web.evaluateJavaScript("window.atelierNouveauSite ? (atelierNouveauSite(), true) : false") { r, _ in
                if (r as? Bool) != true { self.creeSite(modele: "") }
            }
            return
        }
        creeSite(modele: "")
    }
    /// Un site neuf, vide ou d'après un modèle ; `nom` : celui que propose l'éditeur (le nom du modèle).
    func creeSite(modele: String, nom: String = "") {
        ouPlacer("Nouveau site", nom.isEmpty ? "Mon site" : nom, "Le site sera un dossier de l'ordinateur, avec ses images et ses pages dedans.") { ou in
            guard let (nom, parent) = ou else { return }
            do { let x = try Site.neuf(nom: nom, dans: parent, modele: modele); self.change(x) } catch { self.dis("Le site n'a pas pu être créé.", error.localizedDescription) }
        }
    }
    func enregistreSous(_ contenu: String, _ suite: @escaping (Bool) -> Void) {
        guard let ici = carte.site else { suite(false); return }
        ouPlacer("Enregistrer sous", ici.nom + " (copie)", "Une copie entière, qui devient un site à elle : les changements y restent, l'original ne bouge plus.") { ou in
            guard let (nom, parent) = ou else { suite(false); return }
            do {
                let x = try ici.copie(nom: nom, dans: parent)
                if !contenu.isEmpty { try Data(contenu.utf8).write(to: x.dossier.appendingPathComponent("mise-en-page.json"), options: .atomic) }
                suite(true)      // l'éditeur l'apprend avant de quitter ce site
                self.change(x)
            } catch { suite(false); self.dis("La copie n'a pas pu se faire.", error.localizedDescription) }
        }
    }
    @objc func ouvrirSite(_ s: Any?) {
        let p = NSOpenPanel()
        p.title = "Ouvrir un site"; p.prompt = "Ouvrir"; p.message = "Le dossier d'un site, ou son document « .atelier »"
        p.canChooseDirectories = true; p.canChooseFiles = true; p.allowsMultipleSelection = false; p.directoryURL = Lieux.sites
        feuille(p, pour: nil) { r in
            guard r == .OK, let u = p.url else { return }
            if let x = Site.lis(u) { self.change(x) } else { self.dis("Ce dossier n'est pas un site d'Origami Atelier.", "Un site est un dossier qui contient un document « .atelier ». « Nouveau site… » en crée un.") }
        }
    }
    func dis(_ titre: String, _ texte: String) {
        if enEssai { trace("alerte : \(titre) \(texte)"); return }
        let a = NSAlert(); a.messageText = titre; a.informativeText = texte; a.addButton(withTitle: "OK")
        a.beginSheetModal(for: fenetre) { _ in }
    }

    @objc func recharger(_ s: Any?) {
        guard carte.site != nil, Copie.installe else { demarre(); return }
        range { self.fermeFilles(); self.copie.pose(); self.poseScripts(nil); self.web.load(URLRequest(url: EDITEUR)) }
    }
    // Annuler et Rétablir : dans la page et ses fenêtres, c'est l'éditeur qui sait quoi défaire ; ailleurs (une question de l'appli), le champ de texte.
    @objc func annuler(_ s: Any?) { defaire("undo:", "annuler") }
    @objc func retablir(_ s: Any?) { defaire("redo:", "retablir") }
    func defaire(_ action: String, _ quoi: String) {
        let cle = NSApp.keyWindow
        if let v = cle?.firstResponder as? NSView, v.isDescendant(of: web) || filles.values.contains(where: { v.isDescendant(of: $0.web) }) {
            let nom = filles.first(where: { $0.value.fenetre === cle })?.key ?? ""
            jsAvec("if(window.atelierMenu)atelierMenu(v[0],v[1]);else if(window.atelier)atelier[v[0]]()", [quoi, nom])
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
        if schema == "atelier-reessaie" { decisionHandler(.cancel); installe(); return }
        if schema == "mailto" || schema == "tel" {
            NSWorkspace.shared.open(u)
            decisionHandler(.cancel)
            return
        }
        let fenetrePrincipale = navigationAction.targetFrame?.isMainFrame ?? true
        if fenetrePrincipale && (schema == "http" || schema == "https") {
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
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        trace("la page s'est arrêtée, rechargement")
        if webView === web { fermeFilles(); if carte.site != nil { web.load(URLRequest(url: EDITEUR)) } }
    }
    func echec(_ erreur: Error) {
        let n = erreur as NSError
        if n.domain == NSURLErrorDomain && n.code == NSURLErrorCancelled { return }
        if n.domain == "WebKitErrorDomain" && (n.code == 102 || n.code == 204) { return }   // navigation reprise par l'appli (téléchargement, lien externe)
        trace("la page ne s'ouvre pas : \(n.domain) \(n.code) \(n.localizedDescription)")
        if enEssai { exit(3) }
        web.loadHTMLString(Pages.souci(n.localizedDescription), baseURL: nil)
    }

    // ---------- essai automatique ----------
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let sortie = env["ATELIER_ESSAI"], webView === web, webView.url?.scheme == "atelier" else { return }
        var corps = "return JSON.stringify({adresse: location.href, titre: document.title, erreurs: window.__erreurs || []})"
        if !scripts.isEmpty { let f = scripts.removeFirst(); if let s = try? String(contentsOfFile: f, encoding: .utf8) { corps = s } }
        webView.callAsyncJavaScript(corps, arguments: [:], in: nil, in: .page) { resultat in
            var bon = false
            switch resultat {
            case .success(let v):
                bon = true
                self.trace("réussi : \(v)")
                if !self.scripts.isEmpty { if "\(v)".contains("recharge") { self.recharger(nil) }; return }      // la suite au prochain chargement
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

    /// Un essai choisit une commande dans les menus du haut de l'écran, comme avec la souris. Dit si elle est possible, et cochée.
    func essaieMenu(_ titre: String, _ jouer: Bool) -> [String: Any] {
        func cherche(_ m: NSMenu) -> NSMenuItem? {
            if m.delegate === self { menuNeedsUpdate(m) }      // « Ouvrir un site récent » ne se remplit qu'au moment où il s'ouvre
            for i in m.items {
                if let s = i.submenu { if let r = cherche(s) { return r } } else if i.title == titre { return i }
            }
            return nil
        }
        guard let barre = NSApp.mainMenu, let i = cherche(barre) else { return [:] }
        i.menu?.update()
        let r: [String: Any] = ["actif": i.isEnabled, "coche": i.state == .on, "touche": i.keyEquivalent]
        if jouer, i.isEnabled, let a = i.action { NSApp.sendAction(a, to: i.target, from: i) }
        return r
    }
    func essaieFenetres() -> [[String: Any]] {
        NSApp.windows.filter { $0.isVisible && $0.contentView is WKWebView }.map { ["titre": $0.title, "large": Int($0.frame.width), "haut": Int($0.frame.height), "clavier": $0.isKeyWindow, "attachee": $0.parent != nil, "modifie": $0.isDocumentEdited] }
    }

    // ---------- ce que la page demande à l'appli ----------
    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        guard let u = navigationAction.request.url else { return nil }
        if u.scheme == "atelier" { return u.path.hasSuffix("/editeur/fenetre.html") ? ouvreFille(u.query ?? "", configuration, windowFeatures) : nil }
        if ["http", "https", "mailto", "tel"].contains(u.scheme ?? "") { NSWorkspace.shared.open(u) }   // « nouvel onglet » : dans le navigateur
        return nil
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        if enEssai { trace("alerte : \(message)"); completionHandler(); return }
        let a = NSAlert()
        a.messageText = NOM
        a.informativeText = message
        a.addButton(withTitle: "OK")
        a.beginSheetModal(for: webView.window ?? fenetre) { _ in completionHandler() }
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        if enEssai { trace("question : \(message)"); completionHandler(false); return }
        let a = NSAlert()
        a.messageText = NOM
        a.informativeText = message
        a.addButton(withTitle: "OK")
        a.addButton(withTitle: "Annuler")
        a.beginSheetModal(for: webView.window ?? fenetre) { r in completionHandler(r == .alertFirstButtonReturn) }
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
        a.beginSheetModal(for: webView.window ?? fenetre) { r in completionHandler(r == .alertFirstButtonReturn ? champ.stringValue : nil) }
    }

    func webView(_ webView: WKWebView, runOpenPanelWith parameters: WKOpenPanelParameters, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let p = NSOpenPanel()
        p.allowsMultipleSelection = parameters.allowsMultipleSelection
        p.canChooseDirectories = parameters.allowsDirectories      // un dossier entier, quand la page le demande
        p.canChooseFiles = !parameters.allowsDirectories
        p.beginSheetModal(for: webView.window ?? fenetre) { r in completionHandler(r == .OK ? p.urls : nil) }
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
