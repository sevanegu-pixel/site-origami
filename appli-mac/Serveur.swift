// Origami Atelier : « Voir le site dans le navigateur ». Un petit serveur web dans l'appli, le temps qu'elle est ouverte : le navigateur y trouve les
// pages que l'éditeur vient de fabriquer (editeur/fabrique.js) et les médias du dossier du site, comme chez un hébergeur (une vidéo se lit par
// morceaux, une adresse inconnue montre la page 404), sans internet. Il n'écoute que sur 127.0.0.1 : aucun autre appareil ne peut lui parler.

import Foundation

final class Serveur {
    /// Ce qu'on montre : les pages fabriquées, puis ce qui n'a pas changé (le dossier de la version, les médias, les polices).
    struct Vue { var pages: URL; var trouve: (String) -> URL? }
    private var vue: Vue?
    private let verrou = NSLock()
    private var port: UInt16 = 0

    /// Montre ces pages, et rend l'adresse où les voir.
    func montre(_ v: Vue, _ page: String) throws -> URL {
        verrou.lock(); defer { verrou.unlock() }
        vue = v
        if port == 0 { try commence() }
        guard let u = URL(string: "http://127.0.0.1:\(port)/" + (page.addingPercentEncoding(withAllowedCharacters: .urlPathAllowed) ?? "")) else { throw Souci("adresse illisible") }
        return u
    }

    /// Un port toujours le même s'il est libre, pour que l'historique et les signets du navigateur restent bons ; sinon, celui que donne le Mac.
    private func commence() throws {
        for p in Array(8732...8741) + [0] {
            let s = socket(AF_INET, SOCK_STREAM, 0)
            guard s >= 0 else { continue }
            var a = sockaddr_in(), taille = socklen_t(MemoryLayout<sockaddr_in>.size)
            a.sin_len = UInt8(taille)
            a.sin_family = sa_family_t(AF_INET)
            a.sin_port = in_port_t(p).bigEndian
            a.sin_addr = in_addr(s_addr: inet_addr("127.0.0.1"))
            let pris = withUnsafeMutablePointer(to: &a) { q in
                q.withMemoryRebound(to: sockaddr.self, capacity: 1) { bind(s, $0, taille) == 0 && listen(s, 64) == 0 && getsockname(s, $0, &taille) == 0 }
            }
            guard pris else { close(s); continue }
            port = UInt16(bigEndian: a.sin_port)
            Thread.detachNewThread { [weak self] in
                while true {
                    let c = accept(s, nil, nil)
                    if c < 0 { if errno == EINTR || errno == ECONNABORTED { continue }; break }
                    guard let moi = self else { close(c); break }
                    var oui: Int32 = 1, attente = timeval(tv_sec: 60, tv_usec: 0)
                    setsockopt(c, SOL_SOCKET, SO_NOSIGPIPE, &oui, socklen_t(MemoryLayout<Int32>.size))
                    setsockopt(c, SOL_SOCKET, SO_RCVTIMEO, &attente, socklen_t(MemoryLayout<timeval>.size))
                    setsockopt(c, SOL_SOCKET, SO_SNDTIMEO, &attente, socklen_t(MemoryLayout<timeval>.size))
                    Thread.detachNewThread { moi.repond(c); close(c) }
                }
                close(s)
            }
            return
        }
        throw Souci("aucune place libre sur ce Mac pour montrer le site au navigateur")
    }

    // ---------- une connexion : une demande après l'autre ----------
    private func repond(_ c: Int32) {
        var reste = Data()
        while let (tete, suite) = demande(c, reste) {
            reste = suite
            guard sert(c, tete) else { return }
        }
    }

    /// L'en-tête de la prochaine demande, et ce qui était déjà arrivé après lui.
    private func demande(_ c: Int32, _ debut: Data) -> (String, Data)? {
        var recu = debut, tampon = [UInt8](repeating: 0, count: 8192)
        let fin = Data("\r\n\r\n".utf8)
        while true {
            if let r = recu.range(of: fin) { return String(data: recu[recu.startIndex..<r.lowerBound], encoding: .utf8).map { ($0, Data(recu[r.upperBound...])) } }
            if recu.count > 65536 { return nil }
            let n = recv(c, &tampon, tampon.count, 0)
            if n <= 0 { return nil }
            recu.append(contentsOf: tampon[0..<n])
        }
    }

    private func ecrit(_ c: Int32, _ d: Data) -> Bool {
        d.withUnsafeBytes { (p: UnsafeRawBufferPointer) -> Bool in
            var fait = 0
            while fait < p.count {
                let n = send(c, p.baseAddress! + fait, p.count - fait, 0)
                if n <= 0 { return false }
                fait += n
            }
            return true
        }
    }

    private func sert(_ c: Int32, _ tete: String) -> Bool {
        let lignes = tete.components(separatedBy: "\r\n"), mots = lignes[0].components(separatedBy: " ")
        var h: [String: String] = [:]
        for l in lignes.dropFirst() { if let i = l.firstIndex(of: ":") { h[l[..<i].lowercased()] = l[l.index(after: i)...].trimmingCharacters(in: .whitespaces) } }
        let suite = h["connection"]?.lowercased() != "close" && mots.last != "HTTP/1.0"
        func texte(_ code: String, _ t: String) -> Bool {
            let d = Data(t.utf8)
            _ = ecrit(c, Data("HTTP/1.1 \(code)\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Length: \(d.count)\r\nConnection: close\r\n\r\n".utf8) + d)
            return false
        }
        guard mots.count == 3, mots[0] == "GET" || mots[0] == "HEAD" else { return texte("405 Method Not Allowed", "Seule la lecture est possible.") }
        // une page d'un autre site ne peut pas se faire passer pour nous et lire ces fichiers
        guard let hote = h["host"], hote == "127.0.0.1:\(port)" || hote == "localhost:\(port)" else { return texte("403 Forbidden", "Adresse refusée.") }
        guard let brut = mots[1].split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false).first.map(String.init)?.removingPercentEncoding, brut.hasPrefix("/") else { return texte("400 Bad Request", "Adresse illisible.") }
        var code = "200 OK", trouve = fichier(String(brut.dropFirst()))
        if trouve == nil { code = "404 Not Found"; trouve = fichier("404.html") }
        guard let u = trouve, let lecteur = try? FileHandle(forReadingFrom: u), let fin = try? Int(lecteur.seekToEnd()) else { return texte("404 Not Found", "Cette page n'est pas dans le site.") }
        defer { try? lecteur.close() }

        var de = 0, a = fin - 1, plus = ""
        if code.hasPrefix("200"), let p = h["range"], p.hasPrefix("bytes="), !p.contains(",") {
            let m = p.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false).map { Int($0) }
            if m.count == 2, m[0] != nil || m[1] != nil {
                if let x = m[0] { de = x; if let y = m[1] { a = min(a, y) } } else { de = max(0, fin - m[1]!) }
                if de >= fin || de > a { return ecrit(c, Data("HTTP/1.1 416 Range Not Satisfiable\r\nContent-Range: bytes */\(fin)\r\nContent-Length: 0\r\n\r\n".utf8)) && suite }
                code = "206 Partial Content"
                plus = "Content-Range: bytes \(de)-\(a)/\(fin)\r\n"
            }
        }
        var reste = max(0, a - de + 1)
        let entete = "HTTP/1.1 \(code)\r\nContent-Type: \(Service.type(u))\r\nContent-Length: \(reste)\r\nAccept-Ranges: bytes\r\n\(plus)Cache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: \(suite ? "keep-alive" : "close")\r\n\r\n"
        guard ecrit(c, Data(entete.utf8)) else { return false }
        if mots[0] == "HEAD" { return suite }
        guard (try? lecteur.seek(toOffset: UInt64(de))) != nil else { return false }
        while reste > 0 {
            guard let morceau = autoreleasepool(invoking: { try? lecteur.read(upToCount: min(reste, 1 << 18)) }), !morceau.isEmpty, ecrit(c, morceau) else { return false }
            reste -= morceau.count
        }
        return suite
    }

    /// Le fichier d'un chemin, comme chez GitHub : « / » montre l'accueil, « /contact » la page contact.html.
    private func fichier(_ chemin: String) -> URL? {
        verrou.lock(); let v = vue; verrou.unlock()
        guard let v = v else { return nil }
        let p = chemin.split(separator: "/").map(String.init)
        guard !p.contains(where: { $0.hasPrefix(".") }) else { return nil }
        let court = p.isEmpty ? "index.html" : p.joined(separator: "/")
        for c in [court, court + ".html"] {
            for u in [v.pages.appendingPathComponent(c), v.trouve(c)] { if let u = u, Lieux.existe(u), !Lieux.estDossier(u) { return u } }
        }
        return nil
    }
}
