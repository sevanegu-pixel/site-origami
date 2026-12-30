// Origami Atelier : où vivent les fichiers. Tout est sur le Mac, rien n'a besoin du réseau pour s'ouvrir.
//
//   ~/Library/Application Support/Origami Atelier/logiciel/   l'éditeur, ses polices, ses symboles, PhotoCraft et FilmCraft
//                                                  commun/    ce qui sert à tous les sites (polices ajoutées…)
//   ~/Origami Atelier/<nom du site>/
//       <nom>.atelier         la fiche du site : un double-clic l'ouvre
//       photos/ videos/ fichiers/      ses médias
//       travail/              ce qui ne part jamais en ligne (originaux, montages)
//       mise-en-page.json, mediatheque.json
//       .atelier/pages/       les pages fabriquées ; .atelier/ garde aussi site.json, medias.json, l'état des envois et l'historique

import Foundation

enum Lieux {
    static let env = ProcessInfo.processInfo.environment
    static func essai(_ nom: String) -> URL? { env[nom].map { URL(fileURLWithPath: $0, isDirectory: true) } }
    static var appui: URL {
        essai("ATELIER_APPUI") ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Origami Atelier", isDirectory: true)
    }
    static var logiciel: URL { appui.appendingPathComponent("logiciel", isDirectory: true) }
    static var logicielNeuf: URL { appui.appendingPathComponent("logiciel.neuf", isDirectory: true) }
    static var commun: URL { appui.appendingPathComponent("commun", isDirectory: true) }
    static var sites: URL { essai("ATELIER_SITES") ?? FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Origami Atelier", isDirectory: true) }

    static func existe(_ u: URL) -> Bool { FileManager.default.fileExists(atPath: u.path) }
    static func estDossier(_ u: URL) -> Bool { var d: ObjCBool = false; return FileManager.default.fileExists(atPath: u.path, isDirectory: &d) && d.boolValue }
    static func cree(_ dossier: URL) throws { try FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true) }

    /// Un nom de dossier sans caractère gênant, et libre : « Mon site », « Mon site 2 »…
    static func place(_ nom: String, dans: URL) -> URL {
        var propre = nom.components(separatedBy: CharacterSet(charactersIn: "/:\\\n\r\t")).joined(separator: " ").trimmingCharacters(in: .whitespaces)
        while propre.hasPrefix(".") { propre.removeFirst() }
        if propre.isEmpty { propre = "Site sans nom" }
        propre = String(propre.prefix(80))
        var u = dans.appendingPathComponent(propre, isDirectory: true)
        var n = 2
        while existe(u) { u = dans.appendingPathComponent("\(propre) \(n)", isDirectory: true); n += 1 }
        return u
    }
}

struct Souci: LocalizedError {
    let texte: String
    init(_ t: String) { texte = t }
    var errorDescription: String? { texte }
}

struct FicheSite: Codable {
    var atelier = 1
    var id: String
    var nom: String
    var depot: String       // le dépôt GitHub où il est rangé en ligne ; vide pour un site qui ne vit que sur ce Mac
    var cree: String
}

/// Les dossiers d'un site dont le contenu part en ligne ou se choisit dans l'éditeur.
let MEDIAS = ["photos", "videos", "fichiers"]

final class Site {
    let dossier: URL
    private(set) var fiche: FicheSite
    var cache: URL { dossier.appendingPathComponent(".atelier", isDirectory: true) }
    var pages: URL { cache.appendingPathComponent("pages", isDirectory: true) }
    var lie: Bool { !fiche.depot.isEmpty }

    private init(_ dossier: URL, _ fiche: FicheSite) { self.dossier = dossier; self.fiche = fiche }

    static func document(_ dossier: URL) -> URL? {
        let l = (try? FileManager.default.contentsOfDirectory(at: dossier, includingPropertiesForKeys: nil)) ?? []
        return l.filter { $0.pathExtension == "atelier" && !$0.lastPathComponent.hasPrefix(".") }.sorted { $0.path < $1.path }.first
    }

    /// Le site rangé dans ce dossier, ou dont voici le document « .atelier ».
    static func lis(_ u: URL) -> Site? {
        let dossier = u.pathExtension == "atelier" && !Lieux.estDossier(u) ? u.deletingLastPathComponent() : u
        guard let d = document(dossier), let t = try? Data(contentsOf: d), let f = try? JSONDecoder().decode(FicheSite.self, from: t) else { return nil }
        return Site(dossier.standardizedFileURL, f)
    }

    static func cree(_ dossier: URL, nom: String, id: String? = nil, depot: String = "") throws -> Site {
        let f = FicheSite(id: id ?? UUID().uuidString.lowercased(), nom: nom, depot: depot, cree: ISO8601DateFormatter().string(from: Date()))
        let s = Site(dossier.standardizedFileURL, f)
        for d in MEDIAS + ["travail", ".atelier/pages"] { try Lieux.cree(dossier.appendingPathComponent(d, isDirectory: true)) }
        try s.ecrisFiche()
        return s
    }

    private func ecrisFiche() throws {
        let e = JSONEncoder()
        e.outputFormatting = [.prettyPrinted, .sortedKeys]
        let propre = Lieux.place(fiche.nom, dans: dossier).deletingPathExtension().lastPathComponent
        let cible = Site.document(dossier) ?? dossier.appendingPathComponent("\(propre).atelier")
        try e.encode(fiche).write(to: cible, options: .atomic)
    }

    func renomme(_ nom: String) throws { fiche.nom = nom; try ecrisFiche() }

    /// Un site neuf : la page vierge livrée avec le logiciel (editeur/neuf/), et rien d'autre ; ou, avec un modèle
    /// (editeur/modeles/sites/<modele>/), ses pages, sa mise en page et ses images.
    static func neuf(nom: String, dans parent: URL, modele: String = "") throws -> Site {
        let vierge = Lieux.logiciel.appendingPathComponent("editeur/neuf", isDirectory: true)
        guard Lieux.existe(vierge) else { throw Souci("le modèle de site vierge manque au logiciel") }
        try Lieux.cree(parent)
        let dossier = Lieux.place(nom, dans: parent)
        try Lieux.cree(dossier)
        do {
            let s = try cree(dossier, nom: nom)
            try FileManager.default.removeItem(at: s.pages)
            try FileManager.default.copyItem(at: vierge.appendingPathComponent("pages", isDirectory: true), to: s.pages)
            for f in ["site.json", "medias.json"] { try FileManager.default.copyItem(at: vierge.appendingPathComponent(f), to: s.cache.appendingPathComponent(f)) }
            try Data("{\"pages\": {}}\n".utf8).write(to: dossier.appendingPathComponent("mise-en-page.json"))
            try Data("{\"dossiers\": {}, \"fiches\": {}}\n".utf8).write(to: dossier.appendingPathComponent("mediatheque.json"))
            if !modele.isEmpty { try poseModele(modele, dans: dossier) }
            return s
        } catch { try? FileManager.default.removeItem(at: dossier); throw error }
    }

    /// Le modèle choisi dans « Nouveau site… » : sa mise en page remplace la page vierge, ses images vont dans photos/.
    private static func poseModele(_ id: String, dans dossier: URL) throws {
        guard !id.contains("/"), !id.contains(".") else { throw Souci("ce modèle n'existe pas") }
        let m = Lieux.logiciel.appendingPathComponent("editeur/modeles/sites/\(id)", isDirectory: true), fm = FileManager.default
        let mep = m.appendingPathComponent("mise-en-page.json")
        guard Lieux.existe(mep) else { throw Souci("le modèle « \(id) » manque au logiciel") }
        try Data(contentsOf: mep).write(to: dossier.appendingPathComponent("mise-en-page.json"), options: .atomic)
        let photos = m.appendingPathComponent("photos", isDirectory: true)
        for f in (try? fm.contentsOfDirectory(atPath: photos.path)) ?? [] where !f.hasPrefix(".") {
            let cible = dossier.appendingPathComponent("photos").appendingPathComponent(f)
            if !Lieux.existe(cible) { try fm.copyItem(at: photos.appendingPathComponent(f), to: cible) }
        }
    }

    /// « Enregistrer sous » : une copie entière, qui devient un site à elle. Elle ne reste pas reliée au dépôt : deux dossiers qui envoient au même endroit s'écraseraient.
    func copie(nom: String, dans parent: URL) throws -> Site {
        try Lieux.cree(parent)
        let cible = Lieux.place(nom, dans: parent)
        try FileManager.default.copyItem(at: dossier, to: cible)      // sur un disque récent, la copie partage la place de l'original tant que rien ne change
        do {
            if let d = Site.document(cible) { try FileManager.default.removeItem(at: d) }
            for f in ["etat", "copie.json"] { try? FileManager.default.removeItem(at: cible.appendingPathComponent(".atelier").appendingPathComponent(f)) }
            return try Site.cree(cible, nom: nom)
        } catch { try? FileManager.default.removeItem(at: cible); throw error }
    }
}

/// Les sites ouverts récemment, et celui à rouvrir au lancement.
enum Recents {
    static let cle = "sites"
    static var chemins: [String] { UserDefaults.standard.stringArray(forKey: cle) ?? [] }
    static var liste: [Site] { chemins.compactMap { Site.lis(URL(fileURLWithPath: $0, isDirectory: true)) } }
    static func note(_ s: Site) {
        var l = chemins.filter { $0 != s.dossier.path }
        l.insert(s.dossier.path, at: 0)
        if Lieux.env["ATELIER_SITES"] == nil { UserDefaults.standard.set(Array(l.prefix(12)), forKey: cle) }
    }
}
