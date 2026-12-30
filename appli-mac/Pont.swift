// Origami Atelier : ce que l'éditeur demande à l'appli (mac.js, côté page) : lire et écrire dans le dossier du site, parcourir les dossiers
// de l'ordinateur, ouvrir ou créer un site, exporter. Une demande est { f: nom, a: [arguments] } ; la réponse arrive en promesse.
// L'éditeur n'écrit que dans le dossier du site ouvert, dans le dossier commun et dans une exportation que la personne a choisie.

import Cocoa
import WebKit

/// Où mène un chemin de l'éditeur, pour lire (l'adresse atelier://localhost/…) et pour écrire.
final class Carte {
    var site: Site?
    let ordi = Ordi()

    private func parties(_ chemin: String) -> [String]? {
        let p = chemin.split(separator: "/").map(String.init)
        return p.isEmpty || p.contains("..") || p.contains(".") ? nil : p
    }

    func lit(_ chemin: String) -> URL? {
        guard let p = parties(chemin), let s = site else { return nil }
        switch p[0] {
        case "editeur":
            if p.count == 2, p[1] == "site.json" || p[1] == "medias.json" { return s.cache.appendingPathComponent(p[1]) }
            if p.count == 2, p[1] == "mise-en-page.json" { return s.dossier.appendingPathComponent(p[1]) }
            return Lieux.logiciel.appendingPathComponent(chemin)
        case "commun": return Lieux.appui.appendingPathComponent(chemin)
        case "etat": return s.cache.appendingPathComponent(chemin)
        case "ordi": return p.count > 1 ? ordi.url(p[1]) : nil
        case "polices":      // les polices du site fabriqué, sinon celles du logiciel (un site créé ici s'en sert directement)
            let u = s.pages.appendingPathComponent(chemin)
            return Lieux.existe(u) ? u : Lieux.logiciel.appendingPathComponent("editeur").appendingPathComponent(chemin)
        case "mise-en-page.json", "mediatheque.json": return s.dossier.appendingPathComponent(p[0])
        case "photos", "videos", "fichiers", "travail": return s.dossier.appendingPathComponent(chemin)
        default: return s.pages.appendingPathComponent(chemin)
        }
    }

    func ecrit(_ chemin: String) -> URL? {
        guard let p = parties(chemin), let s = site, !p.contains(where: { $0.hasPrefix(".") }) else { return nil }
        switch p[0] {
        case "mise-en-page.json", "mediatheque.json": return p.count == 1 ? s.dossier.appendingPathComponent(p[0]) : nil
        case "photos", "videos", "fichiers", "travail": return p.count > 1 ? s.dossier.appendingPathComponent(chemin) : nil
        case "commun": return p.count > 1 ? Lieux.appui.appendingPathComponent(chemin) : nil
        case "etat": return p.count > 1 ? s.cache.appendingPathComponent(chemin) : nil
        case "editeur": return p.count == 2 && (p[1] == "site.json" || p[1] == "medias.json") ? s.cache.appendingPathComponent(p[1]) : nil
        case "pages": return p.count > 1 ? s.pages.appendingPathComponent(p.dropFirst().joined(separator: "/")) : nil
        default: return nil
        }
    }
}

func fiche(_ u: URL) -> [String: Any] {
    let v = try? u.resourceValues(forKeys: [.isDirectoryKey, .isPackageKey, .fileSizeKey, .contentModificationDateKey])
    let dossier = (v?.isDirectory ?? false) && !(v?.isPackage ?? false)
    return ["nom": u.lastPathComponent, "dossier": dossier, "taille": v?.fileSize ?? 0, "modifie": Int((v?.contentModificationDate?.timeIntervalSince1970 ?? 0) * 1000)]
}
func contenu(_ dossier: URL) throws -> [URL] {
    try FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: [.isDirectoryKey, .isPackageKey, .fileSizeKey, .contentModificationDateKey], options: [.skipsHiddenFiles])
}

/// Les dossiers de l'ordinateur : ceux de tous les jours, et ceux que la personne a choisis. La page ne connaît que des numéros, jamais un chemin à deviner.
final class Ordi {
    private var parNumero: [String: URL] = [:], numeros: [String: String] = [:]
    private let verrou = NSLock()
    private let cle = "ordi"

    func numero(_ u: URL) -> String {
        verrou.lock(); defer { verrou.unlock() }
        if let n = numeros[u.path] { return n }
        let n = "\(numeros.count + 1)-" + UUID().uuidString.prefix(12).lowercased()
        numeros[u.path] = n; parNumero[n] = u
        return n
    }
    func url(_ n: String) -> URL? { verrou.lock(); defer { verrou.unlock() }; return parNumero[n] }

    func note(_ u: URL) {
        var l = (UserDefaults.standard.stringArray(forKey: cle) ?? []).filter { $0 != u.path }
        l.insert(u.path, at: 0)
        UserDefaults.standard.set(Array(l.prefix(12)), forKey: cle)
    }
    func racines() -> [[String: Any]] {
        var vus = Set<String>(), r: [[String: Any]] = []
        let g = FileManager.default
        let usuels: [(FileManager.SearchPathDirectory, String)] = [(.desktopDirectory, "Bureau"), (.documentDirectory, "Documents"), (.downloadsDirectory, "Téléchargements"), (.picturesDirectory, "Images")]
        for (d, nom) in usuels { if let u = g.urls(for: d, in: .userDomainMask).first, vus.insert(u.path).inserted { r.append(["id": numero(u), "nom": nom, "dossier": true]) } }
        for c in UserDefaults.standard.stringArray(forKey: cle) ?? [] {
            let u = URL(fileURLWithPath: c, isDirectory: true)
            if Lieux.estDossier(u), vus.insert(u.path).inserted { r.append(["id": numero(u), "nom": u.lastPathComponent, "dossier": true]) }
        }
        return r
    }
    func liste(_ n: String) throws -> [[String: Any]] {
        guard let u = url(n) else { throw Souci("ce dossier n'est plus ouvert") }
        do {
            return try contenu(u).map { f in var x = fiche(f); x["id"] = numero(f); x["type"] = Service.type(f).components(separatedBy: ";")[0]; return x }
        } catch { throw Souci("macOS n'a pas laissé lire ce dossier. Réglages Système, Confidentialité et sécurité, Fichiers et dossiers : l'autoriser pour Origami Atelier") }
    }
}

final class Pont: NSObject, WKScriptMessageHandlerWithReply {
    weak var appli: Atelier?
    let carte: Carte
    private let disque = DispatchQueue(label: "atelier.disque", qos: .userInitiated)
    private var sorties: [String: URL] = [:]
    init(_ c: Carte) { carte = c }

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.securityOrigin.protocol == "atelier", let m = message.body as? [String: Any], let f = m["f"] as? String, let appli = appli else { replyHandler(nil, "demande refusée"); return }
        let a = m["a"] as? [Any] ?? []
        func texte(_ i: Int) -> String { i < a.count ? a[i] as? String ?? "" : "" }
        func vrai(_ i: Int) -> Bool { i < a.count ? a[i] as? Bool ?? false : false }
        func loin(_ geste: @escaping () throws -> Any?) {      // hors du fil principal, l'un après l'autre
            disque.async {
                do { let r = try geste() ?? NSNull(); DispatchQueue.main.async { replyHandler(r, nil) } }
                catch { let t = error.localizedDescription; DispatchQueue.main.async { replyHandler(nil, t) } }
            }
        }
        func cible(_ i: Int) throws -> URL { guard let u = carte.ecrit(texte(i)) else { throw Souci("cet endroit ne s'écrit pas d'ici : \(texte(i))") }; return u }

        switch f {
        // ---- le dossier du site ----
        case "disque.ecrit":
            do { let u = try cible(0), t = texte(1); loin { try Lieux.cree(u.deletingLastPathComponent()); try Data(t.utf8).write(to: u, options: .atomic); return true } } catch { replyHandler(nil, error.localizedDescription) }
        case "disque.tranche":      // un gros fichier arrive par morceaux, dans un fichier à part ; au dernier, il prend sa place
            do {
                let u = try cible(0), jeton = texte(1).filter { $0.isLetter || $0.isNumber }, morceau = texte(2), fin = vrai(3)
                let tampon = Lieux.appui.appendingPathComponent("envoi-\(jeton)")
                loin {
                    guard !jeton.isEmpty, let d = Data(base64Encoded: morceau) else { throw Souci("morceau illisible") }
                    if !Lieux.existe(tampon) { try Lieux.cree(Lieux.appui); guard FileManager.default.createFile(atPath: tampon.path, contents: nil) else { throw Souci("le disque ne se laisse pas écrire") } }
                    let h = try FileHandle(forWritingTo: tampon)
                    try h.seekToEnd(); try h.write(contentsOf: d); try h.close()
                    if fin {
                        try Lieux.cree(u.deletingLastPathComponent())
                        if Lieux.existe(u) { _ = try FileManager.default.replaceItemAt(u, withItemAt: tampon) } else { try FileManager.default.moveItem(at: tampon, to: u) }
                    }
                    return true
                }
            } catch { replyHandler(nil, error.localizedDescription) }
        case "disque.liste":
            guard let u = carte.ecrit(texte(0) + "/x")?.deletingLastPathComponent() else { replyHandler(nil, "ce dossier ne se liste pas d'ici"); return }
            loin { if !Lieux.existe(u) { return [[String: Any]]() }; return try contenu(u).map { fiche($0) } }
        case "disque.retire":
            do {
                let u = try cible(0), interne = texte(0).hasPrefix("etat/") || texte(0).hasPrefix("pages/")
                loin { if Lieux.existe(u) { if interne { try FileManager.default.removeItem(at: u) } else { try FileManager.default.trashItem(at: u, resultingItemURL: nil) } }; return true }      // un fichier de la personne va dans la corbeille du Mac
            } catch { replyHandler(nil, error.localizedDescription) }
        case "disque.montre":
            if let s = carte.site { let u = carte.ecrit(texte(0)) ?? s.dossier; NSWorkspace.shared.activateFileViewerSelecting([Lieux.existe(u) ? u : s.dossier]) }
            replyHandler(true, nil)

        // ---- l'ordinateur ----
        case "ordi.racines": loin { self.carte.ordi.racines() }
        case "ordi.liste": let n = texte(0); loin { try self.carte.ordi.liste(n) }
        case "ordi.montre":        // un fichier de l'ordinateur, dans le Finder
            guard let u = carte.ordi.url(texte(0)), Lieux.existe(u) else { replyHandler(nil, "ce fichier n'est plus là"); return }
            if !appli.enEssai { NSWorkspace.shared.activateFileViewerSelecting([u]) }
            replyHandler(true, nil)
        case "ordi.choisir":
            let p = NSOpenPanel()
            p.canChooseDirectories = true; p.canChooseFiles = false; p.prompt = "Choisir"; p.message = "Un dossier de l'ordinateur à montrer dans « Fichiers »"
            appli.feuille(p, pour: message.webView) { r in
                guard r == .OK, let u = p.url else { replyHandler(NSNull(), nil); return }
                self.carte.ordi.note(u)
                replyHandler(["id": self.carte.ordi.numero(u), "nom": u.lastPathComponent, "dossier": true], nil)
            }

        case "ordi.fichiers":      // « Importer des fichiers… », depuis le menu
            let p = NSOpenPanel()
            p.canChooseDirectories = false; p.canChooseFiles = true; p.allowsMultipleSelection = true; p.prompt = "Importer"; p.message = "Des photos, vidéos, sons ou documents à mettre dans le site"
            appli.feuille(p, pour: message.webView) { r in
                let choisis = r == .OK ? p.urls : []
                replyHandler(choisis.map { u -> [String: Any] in var x = fiche(u); x["id"] = self.carte.ordi.numero(u); x["type"] = Service.type(u).components(separatedBy: ";")[0]; return x }, nil)
            }

        // ---- les sites ----
        case "site.nouveau": appli.creeSite(modele: texte(0)); replyHandler(true, nil)      // le modèle choisi dans l'éditeur ("" : page vierge)
        case "site.ouvrir": appli.ouvrirSite(nil); replyHandler(true, nil)
        case "site.sous": appli.enregistreSous(texte(0)) { r in replyHandler(r, nil) }      // le contenu à y mettre : les réglages tels qu'ils sont à l'écran
        case "site.renomme":
            do { try carte.site?.renomme(texte(0)); appli.titre(); replyHandler(true, nil) } catch { replyHandler(nil, error.localizedDescription) }

        // ---- exporter : un dossier choisi par la personne, ou un dossier de passage pour voir le site dans le navigateur ----
        case "sortie.choisir":
            if appli.enEssai {
                let u = Lieux.appui.appendingPathComponent("export", isDirectory: true)
                do { try? FileManager.default.removeItem(at: u); try Lieux.cree(u); sorties["essai"] = u; replyHandler(["id": "essai", "nom": texte(0)], nil) } catch { replyHandler(nil, error.localizedDescription) }
                return
            }
            let p = NSSavePanel()
            p.title = "Exporter le site"; p.prompt = "Exporter"; p.nameFieldStringValue = texte(0); p.message = "Un dossier prêt à mettre en ligne chez n'importe quel hébergeur"
            appli.feuille(p, pour: message.webView) { r in
                guard r == .OK, let u = p.url else { replyHandler(NSNull(), nil); return }
                do {
                    if Lieux.existe(u) { try FileManager.default.trashItem(at: u, resultingItemURL: nil) }      // la personne vient d'accepter de le remplacer
                    try Lieux.cree(u)
                    let n = UUID().uuidString; self.sorties[n] = u; replyHandler(["id": n, "nom": u.lastPathComponent], nil)
                } catch { replyHandler(nil, error.localizedDescription) }
            }
        case "sortie.passage":
            do {
                let u = FileManager.default.temporaryDirectory.appendingPathComponent("Origami Atelier", isDirectory: true).appendingPathComponent(carte.site?.fiche.id ?? "site", isDirectory: true)
                try? FileManager.default.removeItem(at: u)
                try Lieux.cree(u)
                let n = UUID().uuidString; sorties[n] = u; replyHandler(["id": n, "nom": u.lastPathComponent], nil)
            } catch { replyHandler(nil, error.localizedDescription) }
        case "sortie.ecrit", "sortie.copie":
            guard let racine = sorties[texte(0)], texte(1) == ".htaccess" || !texte(1).split(separator: "/").contains(where: { $0.hasPrefix(".") }), !texte(1).isEmpty else { replyHandler(nil, "exportation inconnue"); return }
            let u = racine.appendingPathComponent(texte(1))
            if f == "sortie.ecrit" { let t = texte(2); loin { try Lieux.cree(u.deletingLastPathComponent()); try Data(t.utf8).write(to: u, options: .atomic); return true }; return }
            guard let de = carte.lit(texte(2)) else { replyHandler(nil, "fichier introuvable : \(texte(2))"); return }
            loin { guard Lieux.existe(de) else { return false }; try Lieux.cree(u.deletingLastPathComponent()); if !Lieux.existe(u) { try FileManager.default.copyItem(at: de, to: u) }; return true }
        case "sortie.montre":      // les pages de passage, la version dont elles viennent, la page à montrer d'abord : le navigateur les reçoit de Serveur.swift
            guard let pages = sorties[texte(0)], let s = carte.site, !texte(1).contains("/"), !texte(1).contains("..") else { replyHandler(nil, "exportation inconnue"); return }
            let autour = s.pages.appendingPathComponent(texte(1), isDirectory: true), dossier = s.dossier, polices = Lieux.logiciel.appendingPathComponent("editeur", isDirectory: true)
            do {
                let u = try appli.serveur(s).montre(Serveur.Vue(pages: pages) { c in
                    let d = c.split(separator: "/").first.map(String.init) ?? ""
                    return (MEDIAS.contains(d) ? dossier : d == "polices" ? polices : autour).appendingPathComponent(c)
                }, texte(2))
                if !appli.enEssai { NSWorkspace.shared.open(u) }
                replyHandler(u.absoluteString, nil)
            } catch { replyHandler(nil, error.localizedDescription) }
        case "sortie.ouvre":
            guard let racine = sorties[texte(0)] else { replyHandler(nil, "exportation inconnue"); return }
            if appli.enEssai { replyHandler(racine.path, nil); return }
            if texte(1).isEmpty { NSWorkspace.shared.activateFileViewerSelecting([racine]) } else { NSWorkspace.shared.open(racine.appendingPathComponent(texte(1))) }
            replyHandler(racine.path, nil)

        // ---- le correcteur d'orthographe sans connexion (Correcteur.swift) ----
        case "correcteur.etat": replyHandler(Correcteur.seul.etat(), nil)
        case "correcteur.installe": Correcteur.seul.installe(a.first as? [String: Any] ?? [:]); replyHandler(true, nil)
        case "correcteur.verifie":
            Correcteur.seul.verifie(texte(0)) { r in
                switch r { case .success(let t): replyHandler(t, nil); case .failure(let e): replyHandler(nil, e.localizedDescription) }
            }
        case "correcteur.retire":
            Correcteur.seul.retire { r in
                switch r { case .success: replyHandler(true, nil); case .failure(let e): replyHandler(nil, e.localizedDescription) }
            }
        case "correcteur.montre":
            if !appli.enEssai { NSWorkspace.shared.activateFileViewerSelecting([Lieux.existe(Correcteur.seul.dossier) ? Correcteur.seul.dossier : Lieux.appui]) }
            replyHandler(true, nil)

        // ---- l'appli ----
        case "appli.etat": appli.etat = a.first as? [String: Any] ?? [:]; replyHandler(true, nil)
        case "appli.devant": appli.devant(vrai(0)); replyHandler(true, nil)
        case "appli.verifie": appli.verifie(); replyHandler(true, nil)

        // ---- pendant les essais seulement : un menu choisi, les fenêtres à l'écran, un fichier posé dans le dossier du site par une autre appli ----
        case "essai.menu" where appli.enEssai: replyHandler(appli.essaieMenu(texte(0), vrai(1)), nil)
        case "essai.fenetres" where appli.enEssai: replyHandler(appli.essaieFenetres(), nil)
        case "essai.copie" where appli.enEssai:
            guard let de = carte.lit(texte(0)), let vers = carte.ecrit(texte(1)) else { replyHandler(nil, "chemins d'essai refusés"); return }
            loin { let p = Process(); p.executableURL = URL(fileURLWithPath: "/bin/cp"); p.arguments = [de.path, vers.path]; try p.run(); p.waitUntilExit(); return p.terminationStatus == 0 }
        case "essai.sortie" where appli.enEssai: loin { self.sorties["essai"].flatMap { FileManager.default.enumerator(atPath: $0.path)?.allObjects } ?? [] }      // ce que contient l'exportation
        case "essai.web" where appli.enEssai:      // ce que recevrait le navigateur : curl, avec ces options
            let adresse = texte(0), options = a.dropFirst().compactMap { $0 as? String }
            guard adresse.hasPrefix("http://127.0.0.1:") else { replyHandler(nil, "adresse d'essai refusée"); return }
            loin {
                let p = Process(), s = Pipe()
                p.executableURL = URL(fileURLWithPath: "/usr/bin/curl"); p.arguments = ["-s", "-i", "--max-time", "10"] + options + [adresse]; p.standardOutput = s
                try p.run()
                let d = s.fileHandleForReading.readDataToEndOfFile()
                p.waitUntilExit()
                return String(decoding: d.prefix(400_000), as: UTF8.self)
            }
        default: replyHandler(nil, "l'appli ne connaît pas « \(f) »")
        }
    }
}
