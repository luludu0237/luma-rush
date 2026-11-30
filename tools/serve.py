"""Serveur local de Luma Rush (Mac → iPhone sur le même Wi-Fi). Aucune dépendance.
Contrairement à « python3 -m http.server » (5 connexions en attente), il absorbe le chargement simultané de tous les fichiers du jeu.
Usage : python3 tools/serve.py [port]      (8000 par défaut ; ajouter --local pour n'écouter que sur ce Mac)
"""
import os, sys
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

class Server(ThreadingHTTPServer):
    request_queue_size = 128
    daemon_threads = True

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
args = [a for a in sys.argv[1:] if a != '--local']
port = int(args[0]) if args else 8000
host = '127.0.0.1' if '--local' in sys.argv else '0.0.0.0'
# Seuls les fichiers du jeu sont utiles au navigateur : on refuse les dossiers de travail et les sauvegardes de développement.
PRIVATE = ('/backup', '/dist', '/tools', '/macos', '/supabase', '/.')

class Handler(SimpleHTTPRequestHandler):
    def send_head(self):
        path = '/' + self.path.split('?')[0].lstrip('/')
        if any(path == p or path.startswith(p + '/') or (p == '/.' and '/.' in path) for p in PRIVATE):
            self.send_error(404)
            return None
        return super().send_head()

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')  # le téléphone revérifie : il ne reste pas sur une ancienne version
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None

print(f'Luma Rush : http://localhost:{port}   (Ctrl+C pour arrêter)')
try:
    Server((host, port), partial(Handler, directory=root)).serve_forever()
except KeyboardInterrupt:
    pass
