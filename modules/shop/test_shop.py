"""Run the shop in headless Chromium with the actual API and an isolated SQLite file."""
import gc
import hashlib
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import threading
import time
from contextlib import closing
from datetime import datetime, timedelta, timezone
from http.server import ThreadingHTTPServer

sys.dont_write_bytecode = True
from integrate import MODULE, apply


def main():
    browser = os.environ.get('FP_TEST_CHROME') or next((path for path in (
        shutil.which('chromium'), shutil.which('google-chrome'),
        'C:/Program Files/Google/Chrome/Application/chrome.exe',
        'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ) if path and Path(path).is_file()), None)
    if not browser:
        raise RuntimeError('Set FP_TEST_CHROME to a Chromium browser executable')
    root = MODULE.parent.parent
    page = apply((root / 'index.html').read_text(encoding='utf-8'))
    assert apply(page) == page
    assert '统一兑换价（积分）' not in page and 'aria-label="兑换星数"' in page
    with tempfile.TemporaryDirectory(dir=MODULE) as tmp:
        os.environ.update(FP_DB=str(Path(tmp) / 'test.sqlite3'), FP_PUBLIC='0')
        spec = importlib.util.spec_from_file_location('shop_test_backend', root / 'server.py')
        backend = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(backend)
        backend.db.close()  # server.py keeps its schema-initialization connection at module scope.
        kids = [dict(name=name, img='', tasks=[], e=[]) for name in ('甲', '乙')]
        today = datetime.now(timezone(timedelta(hours=8))).date().isoformat()
        for kid, earned in zip(kids, (12, 1)):
            kid['e'].append(dict(d=today, tid=1, t='合成积分', p=earned, s='ok'))
            kid['e'].append(dict(d='2026-01-02', tid=2, t='待审', p=50, s='wait'))
        initial = dict(kids=kids, prizes=['贴纸<一张>'], cost=10)
        with closing(backend.connect()) as db, db:
            db.execute('INSERT INTO state VALUES (1,1,?)', (json.dumps(initial),))
            db.execute('INSERT INTO sessions VALUES (?,?)', (
                hashlib.sha256(b'test-only').hexdigest(), time.time() + 180,
            ))
        report = []
        finished = threading.Event()

        class Fixture(backend.Handler):
            protocol_version = 'HTTP/1.1'

            def log_message(self, *_):
                pass

            def handle(self):
                try:
                    super().handle()
                except ConnectionResetError:
                    # Chromium may discard idle keep-alive connections.
                    pass

            def do_GET(self):
                if self.path not in ('/case', '/home'):
                    return super().do_GET()
                html = page if self.path == '/home' else (MODULE / 'test_shop.html').read_text(encoding='utf-8')
                body = html.encode()
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(body)))
                self.send_header('Set-Cookie', 'fp_session=test-only; Path=/; HttpOnly')
                self.end_headers()
                self.wfile.write(body)

            def do_POST(self):
                if self.headers.get('Origin') != origin:
                    return self.reply(403, {})
                if self.path == '/report':
                    report.append(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
                    self.reply(200, {})
                    finished.set()
                    return
                # Adapt the loopback test origin to server.py's configured HTTPS origin.
                self.headers.replace_header('Origin', 'https://gao.aibosc.com')
                return super().do_POST()

        class BrowserServer(ThreadingHTTPServer):
            request_queue_size = 64

        with BrowserServer(('127.0.0.1', 0), Fixture) as server:
            origin = 'http://127.0.0.1:' + str(server.server_port)
            threading.Thread(target=server.serve_forever, daemon=True).start()
            proc = subprocess.Popen([browser, '--headless', '--disable-gpu', '--disable-sync', '--no-proxy-server',
                '--disable-background-networking', '--no-first-run', '--no-default-browser-check',
                '--user-data-dir=' + str(Path(tmp) / 'profile'), origin + '/case'],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                assert finished.wait(45), 'Timed out waiting for browser tests'
                assert report == ['ok'], report
                with closing(backend.connect()) as db:
                    version, body = db.execute('SELECT version,body FROM state').fetchone()
                saved = json.loads(body)
                assert version == 4  # one successful race entry, a settings change, a second redemption
                receipts = [e for e in saved['kids'][0]['e'] if e.get('kind') == 'redemption']
                assert [(e['gift'], e['p']) for e in receipts] == [('贴纸<一张>', -10), ('新名字', -2)]
                assert len({e['redemptionId'] for e in receipts}) == 2
                assert saved['kids'][1] == initial['kids'][1]
                print('PASS: browser redemption flow, SQLite receipts, concurrent checkout and lost reply')
            finally:
                proc.terminate()
                proc.wait(timeout=10)
                server.shutdown()
        gc.collect()  # Finalize the handler's SQLite connections before Windows removes the file.


if __name__ == '__main__':
    main()
