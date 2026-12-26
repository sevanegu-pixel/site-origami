"""Un site en ligne qui demande de ralentir, pour l'essai de la première ouverture (voir .github/workflows/appli-mac.yml).
Comme l'hébergeur quand trop de fichiers lui sont demandés d'un coup : la toute première demande est refusée (503), puis, tous les 1500 fichiers,
tout est refusé pendant 3 secondes (429), en disant ou non combien de temps attendre.      python3 essai-serveur.py <dossier> <port>"""
import http.server
import sys
import threading
import time

verrou = threading.Lock()
servis, vagues, jusqua, premiere = 0, 0, 0.0, True


def refus():
    """(code, secondes à annoncer ou None) si cette demande est refusée, None sinon."""
    global servis, vagues, jusqua, premiere
    with verrou:
        if premiere:
            premiere = False
            return 503, 1
        if time.monotonic() < jusqua:
            return 429, 2 if vagues % 2 else None
        servis += 1
        if servis % 1500 == 0:
            vagues += 1
            jusqua = time.monotonic() + 3
        return None


class Site(http.server.SimpleHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def do_GET(self):
        r = refus()
        if not r:
            return super().do_GET()
        self.send_response(r[0])
        if r[1]:
            self.send_header("Retry-After", str(r[1]))
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    dossier, port = sys.argv[1], int(sys.argv[2])
    http.server.ThreadingHTTPServer(("127.0.0.1", port), lambda *a, **k: Site(*a, directory=dossier, **k)).serve_forever()
