// Origami Atelier : la copie, sur le Mac, du logiciel et du site.
// Le site en ligne (/apercu/) donne la liste de ses fichiers avec leur empreinte (copie.json, écrit par build.py). La première fois, tout est
// copié ; ensuite, seulement ce qui a changé. Un fichier n'est gardé que si son empreinte est la bonne, et rien n'est remplacé tant que tout
// n'est pas arrivé : une connexion coupée en route laisse l'appli comme elle était.

import CryptoKit
import Foundation

struct Inventaire: Codable, Equatable {
    var format: Int
    var commit: String
    var nom: String
    var depot: String
    var logiciel: [String: String]      // chemin → « taille-empreinte »
    var site: [String: String]
    var ou: [String: String]?           // les fichiers du site à prendre à une autre adresse que leur chemin (les pages, sans leurs réglages)
}

/// Une valeur que plusieurs fils se passent.
final class Boite<T> {
    var v: T
    init(_ v: T) { self.v = v }
}

final class Copie {
    static let enLigne = URL(string: "https://sevanegu-pixel.github.io/site-origami/apercu/")!
    static var source: URL { Lieux.env["ATELIER_SOURCE"].flatMap { URL(string: $0) } ?? enLigne }

    private var base = Copie.source
    private let seance: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.httpMaximumConnectionsPerHost = 8
        c.timeoutIntervalForRequest = 40
        c.timeoutIntervalForResource = 900
        return URLSession(configuration: c)
    }()
    private let gestion = FileManager.default

    // ---------- le réseau ----------
    private func recupere(_ u: URL) throws -> (Data, URL) {
        if u.isFileURL { return (try Data(contentsOf: u), u) }
        let r = Boite<Result<(Data, URL), Error>>(.failure(Souci("pas de réponse")))
        let fini = DispatchSemaphore(value: 0)
        seance.dataTask(with: URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 40)) { d, rep, e in
            let code = (rep as? HTTPURLResponse)?.statusCode ?? 0
            if let e = e { r.v = .failure(e) } else if code == 200, let d = d { r.v = .success((d, rep?.url ?? u)) } else { r.v = .failure(Souci("réponse \(code) pour \(u.lastPathComponent)")) }
            fini.signal()
        }.resume()
        fini.wait()
        return try r.v.get()
    }

    private func inventaire() throws -> Inventaire {
        var u = URLComponents(url: Copie.source.appendingPathComponent("copie.json"), resolvingAgainstBaseURL: false)!
        if !Copie.source.isFileURL { u.query = "t=\(Int(Date().timeIntervalSince1970))" }
        let (d, la) = try recupere(u.url!)
        base = la.deletingLastPathComponent()      // l'adresse github.io renvoie vers le domaine du site : on y va ensuite tout droit
        let i = try JSONDecoder().decode(Inventaire.self, from: d)
        guard i.format == 1, !i.logiciel.isEmpty else { throw Souci("cette copie demande une appli plus récente") }
        for c in Array(i.logiciel.keys) + Array(i.site.keys) + Array((i.ou ?? [:]).values) where c.hasPrefix("/") || c.split(separator: "/").contains("..") { throw Souci("chemin refusé : \(c)") }
        return i
    }

    private static func empreinte(_ d: Data) -> String { "\(d.count)-" + SHA256.hash(data: d).prefix(8).map { String(format: "%02x", $0) }.joined() }
    private static func taille(_ valeur: String) -> Int { Int(valeur.split(separator: "-").first ?? "0") ?? 0 }
    private func tailleDe(_ u: URL) -> Int { (try? gestion.attributesOfItem(atPath: u.path)[.size] as? Int) ?? -1 }

    struct Demande { let chemin: String; let cible: URL; let valeur: String }

    /// Fait venir ces fichiers, plusieurs à la fois ; un fichier qui n'arrive pas entier est redemandé, puis tout s'arrête.
    private func amene(_ demandes: [Demande], _ avance: @escaping (Int, Int) -> Void) throws {
        let total = demandes.reduce(0) { $0 + Copie.taille($1.valeur) }
        let verrou = NSLock(), fait = Boite(0), souci = Boite<Error?>(nil)      // partagés entre les demandes : on n'y touche que verrou fermé
        let file = OperationQueue()
        file.maxConcurrentOperationCount = 12
        file.qualityOfService = .userInitiated
        for d in demandes {
            file.addOperation { [self] in
                verrou.lock(); let arret = souci.v != nil; verrou.unlock()
                if arret { return }
                var dernier: Error = Souci("introuvable")
                for essai in 0..<4 {
                    if essai > 0 { Thread.sleep(forTimeInterval: Double(essai) * 1.5) }
                    do {
                        var u = URLComponents(url: base.appendingPathComponent(d.chemin), resolvingAgainstBaseURL: false)!
                        if !base.isFileURL { u.query = "v=" + d.valeur }
                        let (contenu, _) = try autoreleasepool { try recupere(u.url!) }
                        guard Copie.empreinte(contenu) == d.valeur else { throw Souci("\(d.chemin) n'est pas arrivé entier") }
                        try Lieux.cree(d.cible.deletingLastPathComponent())
                        try contenu.write(to: d.cible, options: .atomic)
                        verrou.lock(); fait.v += contenu.count; let f = fait.v; verrou.unlock()
                        avance(f, total)
                        return
                    } catch { dernier = error }
                }
                verrou.lock(); if souci.v == nil { souci.v = dernier }; verrou.unlock()
            }
        }
        file.waitUntilAllOperationsAreFinished()
        if let s = souci.v { throw s }
    }

    private func lis(_ u: URL) -> Inventaire? { (try? Data(contentsOf: u)).flatMap { try? JSONDecoder().decode(Inventaire.self, from: $0) } }

    /// Prépare dans « neuf » un dossier complet : ce qui n'a pas changé vient de l'ancien, le reste est demandé. Une préparation interrompue reprend où elle en était.
    private func prepare(_ voulu: [String: String], ou: [String: String] = [:], neuf: URL, ancien: URL, avait: [String: String]) throws -> [Demande] {
        try Lieux.cree(neuf)
        var demandes: [Demande] = []
        for (c, v) in voulu {
            let cible = neuf.appendingPathComponent(c)
            if tailleDe(cible) == Copie.taille(v), let d = try? Data(contentsOf: cible), Copie.empreinte(d) == v { continue }
            try? gestion.removeItem(at: cible)
            let la = ancien.appendingPathComponent(c)
            if avait[c] == v, tailleDe(la) == Copie.taille(v) {
                try Lieux.cree(cible.deletingLastPathComponent())
                try gestion.copyItem(at: la, to: cible)
            } else { demandes.append(Demande(chemin: ou[c] ?? c, cible: cible, valeur: v)) }
        }
        return demandes
    }

    private func echange(_ neuf: URL, _ actuel: URL) throws {
        let vieux = actuel.deletingLastPathComponent().appendingPathComponent(actuel.lastPathComponent + ".vieux")
        try? gestion.removeItem(at: vieux)
        if Lieux.existe(actuel) { try gestion.moveItem(at: actuel, to: vieux) }
        do { try gestion.moveItem(at: neuf, to: actuel) } catch { try? gestion.moveItem(at: vieux, to: actuel); throw error }
        try? gestion.removeItem(at: vieux)
    }

    // ---------- le logiciel ----------
    static var installe: Bool { Lieux.existe(Lieux.logiciel.appendingPathComponent("copie.json")) }
    static var commit: String { (try? Data(contentsOf: Lieux.logiciel.appendingPathComponent("copie.json"))).flatMap { try? JSONDecoder().decode(Inventaire.self, from: $0) }?.commit ?? "" }

    /// Un logiciel plus récent est arrivé : il prend la place de l'ancien, avant que la fenêtre se charge. Dit si c'est fait.
    @discardableResult func pose() -> Bool {
        guard Lieux.existe(Lieux.logicielNeuf.appendingPathComponent("copie.json")) else { return false }
        return (try? echange(Lieux.logicielNeuf, Lieux.logiciel)) != nil
    }

    struct Nouveau { var logiciel = false; var pages = false; var commit = "" }

    /// Compare avec le site en ligne et fait venir ce qui manque. À appeler hors du fil principal. « site » : le site relié à tenir à jour, s'il est ouvert.
    func metAJour(_ site: Site?, _ avance: @escaping (Int, Int) -> Void) throws -> Nouveau {
        let i = try inventaire()
        var r = Nouveau()
        r.commit = i.commit

        let la = lis(Lieux.logiciel.appendingPathComponent("copie.json"))
        var demandes: [Demande] = []
        let change = la?.logiciel != i.logiciel
        if change, lis(Lieux.logicielNeuf.appendingPathComponent("copie.json"))?.logiciel != i.logiciel {
            try? gestion.removeItem(at: Lieux.logicielNeuf.appendingPathComponent("copie.json"))      // tant que cette liste manque, le dossier n'est pas prêt
            demandes += try prepare(i.logiciel, neuf: Lieux.logicielNeuf, ancien: Lieux.logiciel, avait: la?.logiciel ?? [:])
        }

        // Le site : ses pages fabriquées dans un dossier neuf, ses médias à leur place (un fichier ajouté ici et pas encore envoyé n'est jamais touché).
        var pages: [String: String] = [:], medias: [String: String] = [:], autres: [String: String] = [:]
        var ancien: Inventaire?
        let neuves = site?.cache.appendingPathComponent("pages.neuf", isDirectory: true)
        if let s = site, s.fiche.depot == i.depot {
            ancien = lis(s.cache.appendingPathComponent("copie.json"))
            for (c, v) in i.site {
                if c.hasPrefix("editeur/") { autres[c] = v } else if MEDIAS.contains(String(c.split(separator: "/")[0])) { medias[c] = v } else { pages[c] = v }
            }
            if ancien?.site != i.site {
                let avait = ancien?.site ?? [:]
                demandes += try prepare(pages, ou: i.ou ?? [:], neuf: neuves!, ancien: s.pages, avait: avait)
                for (c, v) in medias {
                    let u = s.dossier.appendingPathComponent(c), t = tailleDe(u)
                    if t < 0 || (avait[c] != nil && avait[c] != v) || (avait[c] == nil && t != Copie.taille(v)) { demandes.append(Demande(chemin: c, cible: u, valeur: v)) }
                }
                for (c, v) in autres {
                    let nom = String(c.dropFirst("editeur/".count)), miseEnPage = nom == "mise-en-page.json"
                    let cible = miseEnPage ? s.dossier.appendingPathComponent(nom) : s.cache.appendingPathComponent(nom + ".neuf")
                    if miseEnPage && Lieux.existe(cible) { continue }      // la mise en page d'ici est la bonne : c'est l'éditeur qui la réunit avec celle en ligne
                    demandes.append(Demande(chemin: c, cible: cible, valeur: v))
                }
                r.pages = true
            }
        }

        try amene(demandes, avance)

        if change {
            try JSONEncoder().encode(Inventaire(format: 1, commit: i.commit, nom: i.nom, depot: i.depot, logiciel: i.logiciel, site: [:], ou: nil)).write(to: Lieux.logicielNeuf.appendingPathComponent("copie.json"), options: .atomic)
            r.logiciel = true
        }
        if r.pages, let s = site, let n = neuves {
            for c in ancien?.site.keys.map({ $0 }) ?? [] where MEDIAS.contains(String(c.split(separator: "/")[0])) && medias[c] == nil {
                let u = s.dossier.appendingPathComponent(c)      // retiré du site en ligne : il va dans la corbeille du Mac
                if Lieux.existe(u) { try? gestion.trashItem(at: u, resultingItemURL: nil) }
            }
            try echange(n, s.pages)
            for f in ["site.json", "medias.json"] {
                let neuf = s.cache.appendingPathComponent(f + ".neuf"), la = s.cache.appendingPathComponent(f)
                if Lieux.existe(neuf) { try? gestion.removeItem(at: la); try gestion.moveItem(at: neuf, to: la) }
            }
            try JSONEncoder().encode(Inventaire(format: 1, commit: i.commit, nom: i.nom, depot: i.depot, logiciel: [:], site: i.site, ou: nil)).write(to: s.cache.appendingPathComponent("copie.json"), options: .atomic)
        }
        return r
    }

    /// La première ouverture : le nom et le dépôt du site en ligne, pour lui faire son dossier.
    func fiche() throws -> (nom: String, depot: String) { let i = try inventaire(); return (i.nom, i.depot) }
}
