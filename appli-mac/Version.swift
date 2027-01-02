// Origami Atelier : une nouvelle version de l'appli elle-même. L'éditeur se met à jour tout seul (Copie.swift), l'appli non : son dossier est remplacé
// sur le disque. Si elle est ouverte à ce moment-là, elle reste l'ancienne jusqu'à ce qu'on la quitte, et macOS n'en dit rien. Elle regarde donc
// elle-même si on l'a remplacée ; l'éditeur l'annonce (atelierNouvelleAppli, dans synchro.js), et « Rouvrir l'appli » la quitte puis la rouvre.

import Cocoa

struct Version: Equatable {
    let nom: String             // « 2.4 »
    let fabrication: String     // « 6 »

    private init?(_ i: [String: Any]?) {
        guard let n = i?["CFBundleShortVersionString"] as? String, let f = i?["CFBundleVersion"] as? String else { return nil }
        nom = n; fabrication = f
    }
    /// Celle qui tourne : le Mac l'a lue au lancement et n'y revient plus.
    static let ici = Version(Bundle.main.infoDictionary)
    /// Celle qui est à sa place sur le disque ; rien pendant qu'on la remplace, ou si on l'a déplacée.
    static var surLeDisque: Version? { Version(NSDictionary(contentsOf: Bundle.main.bundleURL.appendingPathComponent("Contents/Info.plist")) as? [String: Any]) }
}

extension Atelier {
    func surveilleVersion() {
        trace("version \(Version.ici?.nom ?? "inconnue")")
        Timer.scheduledTimer(withTimeInterval: enEssai ? 4 : 30, repeats: true) { [weak self] _ in self?.regardeVersion() }.tolerance = 2
    }

    /// Toutes les demi-minutes, et dès qu'on revient sur l'appli. Redite à chaque fois : la page sait ce qu'elle montre déjà, et l'a oublié après ⌘R.
    func regardeVersion() {
        guard let neuve = Version.surLeDisque, neuve != Version.ici, web?.url?.scheme == "atelier" else { return }
        jsAvec("window.atelierNouvelleAppli&&atelierNouvelleAppli(v)", neuve.nom)
    }

    /// « Rouvrir l'appli » : la quitter comme avec ⌘Q, qui met à l'abri ce qui n'est pas enregistré, puis l'ouvrir à nouveau. C'est un petit programme à
    /// part qui la rouvre, une fois qu'elle a fini : ouverte deux fois, elle écrirait deux fois dans le même dossier.
    func rouvre() throws {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/bin/sh")
        p.arguments = ["-c", "n=0; while kill -0 \"$1\" 2>/dev/null && [ $n -lt 150 ]; do sleep 0.2; n=$((n + 1)); done; for essai in 1 2 3 4 5; do sleep 0.5; /usr/bin/open \"$2\" && exit 0; done",
                       "rouvre", "\(ProcessInfo.processInfo.processIdentifier)", Bundle.main.bundlePath]
        try p.run()
        NSApp.perform(#selector(NSApplication.terminate(_:)), with: nil, afterDelay: 0.1)      // après la réponse à la page, et dans le même tour que le ferait ⌘Q
    }
}
