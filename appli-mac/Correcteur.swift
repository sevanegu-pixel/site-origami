// Origami Atelier : le correcteur d'orthographe sans connexion (editeur/correcteur.js). LanguageTool et un Java à lui sont téléchargés une fois,
// à la demande, dans ~/Library/Application Support/Origami Atelier/correcteur/ (java/, lib/, pret.json) : les fichiers de LanguageTool viennent
// de Maven Central (la liste, avec leurs empreintes, est editeur/correcteur/paquets.json), Java de Adoptium (Temurin, pour ce type de Mac).
// Ensuite tout se passe dans l'ordinateur : un petit serveur LanguageTool, lancé à la première vérification, n'écoute que sur 127.0.0.1 ;
// il s'arrête quand l'appli se ferme, ou après 15 minutes sans servir (il prend près d'un demi-giga de mémoire).

import CryptoKit
import Foundation

final class Correcteur {
    static let seul = Correcteur()

    private let verrou = NSLock()                    // ce que lit etat() pendant qu'une installation avance
    private var avance: [String: Any]?               // l'installation en cours : etape, fait, total ; ou souci
    private var deja: Int64 = 0                      // ce qui est déjà arrivé, fichiers finis
    private var encours: URLSessionTask?
    private let file = DispatchQueue(label: "atelier.correcteur", qos: .userInitiated)      // installer, démarrer, vérifier : l'un après l'autre
    private var serveur: Process?
    private var port = 0
    private var servi = Date()
    private var veille: DispatchSourceTimer?
    private let seance: URLSession = {
        let c = URLSessionConfiguration.ephemeral
        c.timeoutIntervalForRequest = 300
        c.timeoutIntervalForResource = 1800
        return URLSession(configuration: c)
    }()

    var dossier: URL { Lieux.appui.appendingPathComponent("correcteur", isDirectory: true) }
    private var java: URL { dossier.appendingPathComponent("java/Contents/Home/bin/java") }
    private var lib: URL { dossier.appendingPathComponent("lib", isDirectory: true) }
    private var fiche: URL { dossier.appendingPathComponent("pret.json") }
    private var journal: URL { dossier.appendingPathComponent("serveur.log") }
    private let debut = Date()
    private func trace(_ t: String) { if Lieux.env["ATELIER_ESSAI"] != nil { print(String(format: "ESSAI correcteur %5.1f s : ", Date().timeIntervalSince(debut)) + t) } }
    var estInstalle: Bool { Lieux.existe(fiche) && FileManager.default.isExecutableFile(atPath: java.path) }

    // ---------- ce que l'éditeur demande (Pont.swift) ----------

    /// Où en est le correcteur : installé ou non, ce qu'il pèse, s'il tourne, et l'installation en cours.
    func etat() -> [String: Any] {
        var r: [String: Any] = ["installe": estInstalle, "marche": serveur?.isRunning ?? false, "dossier": dossier.path]
        if let d = try? Data(contentsOf: fiche), let f = try? JSONSerialization.jsonObject(with: d) as? [String: Any] {
            r["version"] = f["version"] ?? ""; r["taille"] = f["taille"] ?? 0; r["java"] = f["java"] ?? ""
        }
        verrou.lock(); defer { verrou.unlock() }
        if var a = avance {
            if a["souci"] == nil { a["fait"] = deja + (encours?.countOfBytesReceived ?? 0) }
            r["avance"] = a
        }
        return r
    }

    /// Télécharge Java et LanguageTool (liste : editeur/correcteur/paquets.json), vérifie chaque fichier, puis les met en place d'un coup.
    /// Rend tout de suite : l'avancée se lit dans etat().
    func installe(_ liste: [String: Any]) {
        verrou.lock()
        if let a = avance, a["souci"] == nil { verrou.unlock(); return }      // déjà en route
        let paquets = (liste["paquets"] as? [[String: Any]]) ?? []
        let total = paquets.reduce(Int64(0)) { $0 + (($1["t"] as? NSNumber)?.int64Value ?? 0) }
        avance = ["etape": "java", "fait": 0, "total": total + 50_000_000]
        deja = 0
        verrou.unlock()
        file.async { [self] in
            do {
                try installeTout(paquets, version: liste["version"] as? String ?? "", javaVoulu: (liste["java"] as? NSNumber)?.intValue ?? 21)
                verrou.lock(); avance = nil; verrou.unlock()
            } catch {
                verrou.lock(); avance = ["souci": error.localizedDescription]; verrou.unlock()
            }
        }
    }

    /// Une vérification : le corps de la demande, tel que l'attend LanguageTool (/v2/check, formulaire) ; rend sa réponse (JSON) telle quelle.
    func verifie(_ corps: String, _ fini: @escaping (Result<String, Error>) -> Void) {
        file.async { [self] in
            do {
                try demarre()
                servi = Date()
                let r = try envoie("/v2/check", corps, delai: 180)
                servi = Date()
                DispatchQueue.main.async { fini(.success(r)) }
            } catch {
                DispatchQueue.main.async { fini(.failure(error)) }
            }
        }
    }

    /// Le correcteur ôté de cet ordinateur : son dossier part à la corbeille (il se récupère de là).
    func retire(_ fini: @escaping (Result<Bool, Error>) -> Void) {
        file.async { [self] in
            arreteServeur()
            do {
                if Lieux.existe(dossier) { try FileManager.default.trashItem(at: dossier, resultingItemURL: nil) }
                verrou.lock(); avance = nil; verrou.unlock()
                DispatchQueue.main.async { fini(.success(true)) }
            } catch { DispatchQueue.main.async { fini(.failure(error)) } }
        }
    }

    /// L'appli se ferme.
    func arrete() { arreteServeur() }

    // ---------- l'installation ----------

    private func installeTout(_ paquets: [[String: Any]], version: String, javaVoulu: Int) throws {
        guard !paquets.isEmpty else { throw Souci("la liste des fichiers du correcteur est vide") }
        let gestion = FileManager.default
        try Lieux.cree(dossier)
        arreteServeur()
        let neuf = dossier.appendingPathComponent("neuf", isDirectory: true)
        if Lieux.existe(neuf) { try gestion.removeItem(at: neuf) }
        try Lieux.cree(neuf.appendingPathComponent("lib", isDirectory: true))

        // Java, pour ce type de Mac
        #if arch(arm64)
        let famille = "aarch64"
        #else
        let famille = "x64"
        #endif
        let question = URL(string: "https://api.adoptium.net/v3/assets/latest/\(javaVoulu)/hotspot?architecture=\(famille)&image_type=jre&os=mac&vendor=eclipse")!
        let reponse = try lit(question)
        guard let tous = try JSONSerialization.jsonObject(with: reponse) as? [[String: Any]],
              let premier = tous.first(where: { (($0["binary"] as? [String: Any])?["package"] as? [String: Any])?["link"] != nil }),
              let binaire = premier["binary"] as? [String: Any], let paquet = binaire["package"] as? [String: Any],
              let lien = (paquet["link"] as? String).flatMap({ URL(string: $0) }) else { throw Souci("Adoptium ne propose pas de Java pour ce Mac") }
        let tailleJava = (paquet["size"] as? NSNumber)?.int64Value ?? 50_000_000
        verrou.lock(); if var a = avance { a["total"] = ((a["total"] as? Int64) ?? 0) - 50_000_000 + tailleJava; avance = a }; verrou.unlock()
        let archive = neuf.appendingPathComponent("java.tar.gz")
        trace("Java : \(lien.lastPathComponent), \(tailleJava / 1_000_000) Mo")
        try recoit(lien, vers: archive, empreinte: paquet["checksum"] as? String)
        trace("Java reçu")
        let ouvert = neuf.appendingPathComponent("java.ouvert", isDirectory: true)
        try Lieux.cree(ouvert)
        let tar = Process()
        tar.executableURL = URL(fileURLWithPath: "/usr/bin/tar")
        tar.arguments = ["-xzf", archive.path, "-C", ouvert.path]
        try tar.run(); tar.waitUntilExit()
        guard tar.terminationStatus == 0 else { throw Souci("l'archive de Java ne s'ouvre pas") }
        try? gestion.removeItem(at: archive)
        guard let racine = try gestion.contentsOfDirectory(at: ouvert, includingPropertiesForKeys: nil).first(where: { Lieux.existe($0.appendingPathComponent("Contents/Home/bin/java")) })
        else { throw Souci("Java n'est pas là où on l'attend dans l'archive") }
        try gestion.moveItem(at: racine, to: neuf.appendingPathComponent("java", isDirectory: true))
        try? gestion.removeItem(at: ouvert)

        // LanguageTool
        verrou.lock(); avance?["etape"] = "dictionnaires"; verrou.unlock()
        var poids: Int64 = 0
        for p in paquets {
            guard let nom = p["f"] as? String, !nom.isEmpty, !nom.contains("/"), !nom.hasPrefix("."),
                  let a = (p["u"] as? String).flatMap({ URL(string: $0) }), a.scheme == "https", a.host == "repo1.maven.org",
                  let s = p["s"] as? String, s.count == 64 else { throw Souci("liste du correcteur illisible") }
            try recoit(a, vers: neuf.appendingPathComponent("lib/" + nom), empreinte: s)
            poids += (p["t"] as? NSNumber)?.int64Value ?? 0
        }

        trace("LanguageTool reçu : \(paquets.count) fichiers, \(poids / 1_000_000) Mo")
        // en place, d'un coup : l'ancien correcteur (s'il y en avait un) laisse la place
        verrou.lock(); avance?["etape"] = "rangement"; verrou.unlock()
        for n in ["java", "lib"] {
            let ici = dossier.appendingPathComponent(n, isDirectory: true)
            if Lieux.existe(ici) { try gestion.removeItem(at: ici) }
            try gestion.moveItem(at: neuf.appendingPathComponent(n, isDirectory: true), to: ici)
        }
        try? gestion.removeItem(at: neuf)
        let f: [String: Any] = ["version": version, "java": premier["release_name"] as? String ?? "Java \(javaVoulu)",
                                "taille": poids + tailleJava * 2, "installe": ISO8601DateFormatter().string(from: Date())]
        try JSONSerialization.data(withJSONObject: f, options: [.prettyPrinted]).write(to: fiche, options: .atomic)
        guard estInstalle else { throw Souci("le correcteur ne s'est pas installé en entier") }
    }

    private func lit(_ u: URL) throws -> Data {
        let r = Boite<Result<Data, Error>>(.failure(Souci("pas de réponse de \(u.host ?? "")")))
        let fini = DispatchSemaphore(value: 0)
        seance.dataTask(with: URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 40)) { d, rep, e in
            let code = (rep as? HTTPURLResponse)?.statusCode ?? 0
            if let e = e { r.v = .failure(e) } else if code == 200, let d = d { r.v = .success(d) } else { r.v = .failure(Souci("réponse \(code) de \(u.host ?? "")")) }
            fini.signal()
        }.resume()
        fini.wait()
        return try r.v.get()
    }

    /// Un fichier téléchargé, vérifié (empreinte SHA-256), puis posé à sa place ; redemandé deux fois s'il n'arrive pas entier.
    private func recoit(_ u: URL, vers cible: URL, empreinte: String?) throws {
        var dernier: Error = Souci("introuvable : \(u.lastPathComponent)")
        for essai in 0..<3 {
            if essai > 0 { Thread.sleep(forTimeInterval: Double(essai) * 2) }
            let r = Boite<Error?>(nil)
            let fini = DispatchSemaphore(value: 0)
            let part = cible.appendingPathExtension("part")
            let t = seance.downloadTask(with: URLRequest(url: u, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 60)) { tmp, rep, e in
                let code = (rep as? HTTPURLResponse)?.statusCode ?? 0
                if let e = e { r.v = e } else if code != 200 { r.v = Souci("réponse \(code) pour \(u.lastPathComponent)") }
                else if let tmp = tmp {      // le fichier provisoire disparaît dès la fin de ce bloc : on le met de côté tout de suite
                    try? FileManager.default.removeItem(at: part)
                    do { try FileManager.default.moveItem(at: tmp, to: part) } catch { r.v = error }
                } else { r.v = Souci("rien reçu pour \(u.lastPathComponent)") }
                fini.signal()
            }
            verrou.lock(); encours = t; verrou.unlock()
            t.resume()
            fini.wait()
            verrou.lock(); encours = nil; verrou.unlock()
            if let e = r.v { dernier = e; continue }
            if let e = empreinte?.lowercased(), !e.isEmpty {
                let d = try Data(contentsOf: part, options: .mappedIfSafe)
                let h = SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined()
                if h != e { try? FileManager.default.removeItem(at: part); dernier = Souci("fichier abîmé en route : \(u.lastPathComponent)"); continue }
            }
            let poids = ((try? FileManager.default.attributesOfItem(atPath: part.path)[.size]) as? NSNumber)?.int64Value ?? 0
            if Lieux.existe(cible) { try FileManager.default.removeItem(at: cible) }
            try FileManager.default.moveItem(at: part, to: cible)
            verrou.lock(); deja += poids; verrou.unlock()
            return
        }
        throw dernier
    }

    // ---------- le serveur ----------

    private func demarre() throws {
        if let s = serveur, s.isRunning { return }
        guard estInstalle else { throw Souci("le correcteur n'est pas encore téléchargé dans cet ordinateur") }
        arreteAncien()
        let p = try portLibre()
        // pipelineCaching : sans lui, LanguageTool recharge toutes ses règles à chaque vérification (1 s par phrase sur un PC rapide,
        // 15 à 20 s sur un Mac de GitHub) ; avec, une phrase se relit en quelques centièmes de seconde une fois le français chargé
        let reglages = dossier.appendingPathComponent("reglages.properties")
        try Data("pipelineCaching=true\nmaxPipelinePoolSize=4\npipelineExpireTimeInSeconds=86400\n".utf8).write(to: reglages, options: .atomic)
        FileManager.default.createFile(atPath: journal.path, contents: nil)
        let pr = Process()
        pr.executableURL = java
        pr.currentDirectoryURL = dossier
        pr.arguments = ["-Xmx1200m", "-XX:+UseSerialGC", "-Djava.awt.headless=true", "-Dfile.encoding=UTF-8",
                        "-cp", lib.path + "/*", "org.languagetool.server.HTTPServer", "--port", String(p), "--config", reglages.path]
        var env = ProcessInfo.processInfo.environment
        ["JAVA_TOOL_OPTIONS", "_JAVA_OPTIONS", "JDK_JAVA_OPTIONS", "CLASSPATH"].forEach { env.removeValue(forKey: $0) }
        pr.environment = env
        if let h = try? FileHandle(forWritingTo: journal) { pr.standardOutput = h; pr.standardError = h }
        try pr.run()
        try? String(pr.processIdentifier).write(to: dossier.appendingPathComponent("serveur.pid"), atomically: true, encoding: .utf8)
        serveur = pr; port = p
        let limite = Date().addingTimeInterval(120)
        while Date() < limite {
            if !pr.isRunning { serveur = nil; throw Souci("le correcteur s'est arrêté en démarrant (journal : \(journal.path))") }
            if (try? envoie("/v2/languages", nil, delai: 3)) != nil {
                trace("serveur prêt sur le port \(p)")
                let t = Date()
                _ = try? envoie("/v2/check", "language=fr&motherTongue=fr&text=Bonjour%2C+ceci+est+une+phrase.", delai: 300)      // la première relecture charge tout le français : longue sur un Mac lent
                trace(String(format: "réveillé en %.1f s", Date().timeIntervalSince(t)))
                surveille(); return
            }
            Thread.sleep(forTimeInterval: 0.4)
        }
        pr.terminate(); serveur = nil
        throw Souci("le correcteur ne démarre pas")
    }

    private func envoie(_ chemin: String, _ corps: String?, delai: Double) throws -> String {
        var q = URLRequest(url: URL(string: "http://127.0.0.1:\(port)\(chemin)")!, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: delai)
        if let c = corps {
            q.httpMethod = "POST"
            q.httpBody = Data(c.utf8)
            q.setValue("application/x-www-form-urlencoded; charset=utf-8", forHTTPHeaderField: "Content-Type")
        }
        let r = Boite<Result<String, Error>>(.failure(Souci("le correcteur ne répond pas")))
        let fini = DispatchSemaphore(value: 0)
        seance.dataTask(with: q) { d, rep, e in
            let code = (rep as? HTTPURLResponse)?.statusCode ?? 0
            if let e = e { r.v = .failure(e) }
            else if code == 200, let d = d { r.v = .success(String(decoding: d, as: UTF8.self)) }
            else { r.v = .failure(Souci("le correcteur répond \(code) : " + String(decoding: (d ?? Data()).prefix(300), as: UTF8.self))) }
            fini.signal()
        }.resume()
        fini.wait()
        return try r.v.get()
    }

    /// Après 15 minutes sans vérification, le serveur s'arrête ; il redémarre à la suivante.
    private func surveille() {
        veille?.cancel()
        let t = DispatchSource.makeTimerSource(queue: file)
        t.schedule(deadline: .now() + 60, repeating: 60)
        t.setEventHandler { [weak self] in
            guard let self = self else { return }
            if Date().timeIntervalSince(self.servi) > 900 { self.arreteServeur() }
        }
        t.resume()
        veille = t
    }

    private func arreteServeur() {
        veille?.cancel(); veille = nil
        if let s = serveur, s.isRunning { s.terminate() }
        serveur = nil
        try? FileManager.default.removeItem(at: dossier.appendingPathComponent("serveur.pid"))
    }

    /// Un serveur resté d'une appli qui n'a pas pu se fermer normalement : arrêté, s'il est bien le nôtre.
    private func arreteAncien() {
        let f = dossier.appendingPathComponent("serveur.pid")
        guard let t = try? String(contentsOf: f, encoding: .utf8), let pid = Int32(t.trimmingCharacters(in: .whitespacesAndNewlines)), pid > 1 else { return }
        try? FileManager.default.removeItem(at: f)
        let ps = Process(), s = Pipe()
        ps.executableURL = URL(fileURLWithPath: "/bin/ps")
        ps.arguments = ["-p", String(pid), "-o", "command="]
        ps.standardOutput = s
        guard (try? ps.run()) != nil else { return }
        let d = s.fileHandleForReading.readDataToEndOfFile()
        ps.waitUntilExit()
        let commande = String(decoding: d, as: UTF8.self)
        if commande.contains("org.languagetool.server.HTTPServer") && commande.contains(dossier.path) { kill(pid, SIGTERM) }
    }

    private func portLibre() throws -> Int {
        let s = socket(AF_INET, SOCK_STREAM, 0)
        guard s >= 0 else { throw Souci("pas de port libre pour le correcteur") }
        defer { close(s) }
        var a = sockaddr_in(), taille = socklen_t(MemoryLayout<sockaddr_in>.size)
        a.sin_len = UInt8(taille)
        a.sin_family = sa_family_t(AF_INET)
        a.sin_port = 0
        a.sin_addr = in_addr(s_addr: inet_addr("127.0.0.1"))
        let pris = withUnsafeMutablePointer(to: &a) { q in
            q.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(s, $0, taille) == 0 && getsockname(s, $0, &taille) == 0 }
        }
        guard pris else { throw Souci("pas de port libre pour le correcteur") }
        return Int(UInt16(bigEndian: a.sin_port))
    }
}
