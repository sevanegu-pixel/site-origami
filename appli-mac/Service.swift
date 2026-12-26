// Origami Atelier : l'adresse « atelier://site/ », où l'appli sert à sa fenêtre les fichiers du Mac (voir Sites.swift pour les dossiers).
// L'éditeur et les pages du site y ont la même adresse, comme en ligne : l'un peut toucher aux autres.

import Foundation
import WebKit

final class Service: NSObject, WKURLSchemeHandler {
    /// Le fichier que montre un chemin de l'adresse, ou rien.
    var trouve: (String) -> URL? = { _ in nil }
    private var vivantes: [ObjectIdentifier: WKURLSchemeTask] = [:]      // les demandes en cours (fil principal seulement)
    private let lecture: OperationQueue = { let q = OperationQueue(); q.maxConcurrentOperationCount = 8; q.qualityOfService = .userInitiated; return q }()

    static let types: [String: String] = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "mjs": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8",
        "json": "application/json; charset=utf-8", "webmanifest": "application/manifest+json", "map": "application/json", "txt": "text/plain; charset=utf-8",
        "xml": "application/xml; charset=utf-8", "wasm": "application/wasm", "svg": "image/svg+xml", "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg",
        "webp": "image/webp", "avif": "image/avif", "gif": "image/gif", "heic": "image/heic", "heif": "image/heif", "tif": "image/tiff", "tiff": "image/tiff", "bmp": "image/bmp",
        "ico": "image/x-icon", "woff2": "font/woff2", "woff": "font/woff", "ttf": "font/ttf", "otf": "font/otf",
        "mp4": "video/mp4", "m4v": "video/x-m4v", "mov": "video/quicktime", "webm": "video/webm", "mp3": "audio/mpeg", "m4a": "audio/mp4", "aac": "audio/aac",
        "wav": "audio/wav", "ogg": "audio/ogg", "oga": "audio/ogg", "opus": "audio/ogg", "flac": "audio/flac", "aif": "audio/aiff", "aiff": "audio/aiff", "pdf": "application/pdf", "ics": "text/calendar"]
    static func type(_ u: URL) -> String { types[u.pathExtension.lowercased()] ?? "application/octet-stream" }

    func webView(_ webView: WKWebView, start tache: WKURLSchemeTask) {
        let cle = ObjectIdentifier(tache)
        vivantes[cle] = tache
        guard let adresse = tache.request.url else { finit(cle, tache, 400, "adresse illisible"); return }
        var chemin = adresse.path      // déjà décodé, sans ce qui suit « ? »
        while chemin.hasPrefix("/") { chemin.removeFirst() }
        if chemin.isEmpty { chemin = "index.html" } else if adresse.absoluteString.split(separator: "?").first?.hasSuffix("/") == true { chemin += chemin.hasSuffix("/") ? "index.html" : "/index.html" }
        guard var fichier = trouve(chemin) else { finit(cle, tache, 404, "introuvable"); return }
        if Lieux.estDossier(fichier) { fichier.appendPathComponent("index.html") }
        let plage = tache.request.value(forHTTPHeaderField: "Range"), corps = tache.request.httpMethod != "HEAD"
        lecture.addOperation { [weak self] in self?.envoie(cle, adresse, fichier, plage, corps) }
    }

    func webView(_ webView: WKWebView, stop tache: WKURLSchemeTask) { vivantes[ObjectIdentifier(tache)] = nil }

    private func finit(_ cle: ObjectIdentifier, _ tache: WKURLSchemeTask, _ code: Int, _ texte: String) {
        let d = Data(texte.utf8), u = tache.request.url ?? URL(string: "atelier://site/")!
        tache.didReceive(HTTPURLResponse(url: u, statusCode: code, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/plain; charset=utf-8", "Content-Length": String(d.count), "Cache-Control": "no-store"])!)
        tache.didReceive(d)
        tache.didFinish()
        vivantes[cle] = nil
    }

    /// Fait quelque chose sur le fil principal si la demande vit encore ; dit si c'est fait. La lecture attend : un gros fichier ne s'entasse pas en mémoire.
    private func surMain(_ cle: ObjectIdentifier, _ geste: @escaping (WKURLSchemeTask) -> Void) -> Bool {
        var fait = false
        DispatchQueue.main.sync { if let t = self.vivantes[cle] { geste(t); fait = true } }
        return fait
    }

    private func envoie(_ cle: ObjectIdentifier, _ adresse: URL, _ fichier: URL, _ plage: String?, _ corps: Bool) {
        guard let lecteur = try? FileHandle(forReadingFrom: fichier), let taille = try? Int(lecteur.seekToEnd()) else {
            DispatchQueue.main.async { if let t = self.vivantes[cle] { self.finit(cle, t, 404, "introuvable") } }
            return
        }
        defer { try? lecteur.close() }
        var de = 0, a = taille - 1, code = 200
        var entetes = ["Content-Type": Service.type(fichier), "Accept-Ranges": "bytes", "Cache-Control": "no-store"]
        // Une vidéo se demande par morceaux : « bytes=0-1 », puis la suite selon où l'on en est. Sans cela, elle ne se lit pas.
        if let p = plage, p.hasPrefix("bytes="), !p.contains(",") {
            let m = p.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false).map { Int($0.trimmingCharacters(in: .whitespaces)) }
            if m.count == 2 {
                if let x = m[0] { de = x; if let y = m[1] { a = min(a, y) } } else if let n = m[1] { de = max(0, taille - n) }
                code = 206
                if de >= taille || de > a {
                    entetes["Content-Range"] = "bytes */\(taille)"
                    _ = surMain(cle) { t in
                        t.didReceive(HTTPURLResponse(url: adresse, statusCode: 416, httpVersion: "HTTP/1.1", headerFields: entetes)!)
                        t.didFinish(); self.vivantes[cle] = nil
                    }
                    return
                }
                entetes["Content-Range"] = "bytes \(de)-\(a)/\(taille)"
            }
        }
        var reste = max(0, a - de + 1)
        entetes["Content-Length"] = String(reste)
        guard surMain(cle, { t in t.didReceive(HTTPURLResponse(url: adresse, statusCode: code, httpVersion: "HTTP/1.1", headerFields: entetes)!) }) else { return }
        do {
            try lecteur.seek(toOffset: UInt64(de))
            while corps && reste > 0 {
                let morceau: Data = try autoreleasepool { try lecteur.read(upToCount: min(reste, 1 << 20)) ?? Data() }
                if morceau.isEmpty { break }
                reste -= morceau.count
                guard surMain(cle, { t in t.didReceive(morceau) }) else { return }
            }
            _ = surMain(cle) { t in t.didFinish(); self.vivantes[cle] = nil }
        } catch {
            _ = surMain(cle) { t in t.didFailWithError(error); self.vivantes[cle] = nil }
        }
    }
}
