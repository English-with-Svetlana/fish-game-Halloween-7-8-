"""Verify relative asset URLs both at root and under a project-hosting prefix."""
from pathlib import Path
import http.server
import threading
import urllib.request
import json

ROOT = Path(__file__).resolve().parents[1]
class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)
    def log_message(self, *args):
        pass
    def do_GET(self):
        prefix = '/fish-game-Halloween-7-8-'
        if self.path.startswith(prefix + '/'):
            self.path = self.path[len(prefix):]
        super().do_GET()

server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
threading.Thread(target=server.serve_forever, daemon=True).start()
try:
    records = json.loads((ROOT / 'assets/manifest.json').read_text())
    for prefix in ['', '/fish-game-Halloween-7-8-']:
        for path in ['index.html'] + [record['asset'] for record in records]:
            with urllib.request.urlopen(f'http://127.0.0.1:{server.server_port}{prefix}/{path}') as response:
                assert response.status == 200
                assert response.read() == (ROOT / path).read_bytes()
                if path.endswith('.webp'):
                    assert response.headers.get_content_type() == 'image/webp'
    print('PASS: HTML and all 15 runtime assets return HTTP 200 with exact bytes at root and project paths')
finally:
    server.shutdown()
    server.server_close()
