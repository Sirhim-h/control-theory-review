"""Serve the local course at one stable origin. No external connections."""
import http.client
import os
import subprocess
import sys
import time
import uuid
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent / 'dist'
ADDRESS = ('127.0.0.1', 4185)
URL = 'http://%s:%s/' % ADDRESS
MARKER = ROOT.parent / '.review-running'


class Reader(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}

    def list_directory(self, path):
        self.send_error(403)

    def log_message(self, *args):
        pass


def running():
    connection = http.client.HTTPConnection(*ADDRESS, timeout=3)
    try:
        connection.request('GET', '/index.html')
        response = connection.getresponse()
        expected = (ROOT / 'index.html').read_bytes()
        return response.status == 200 and response.read(len(expected)+1) == expected
    except (OSError, http.client.HTTPException):
        return False
    finally:
        connection.close()


def active_id():
    try:
        return MARKER.read_text('ascii')
    except FileNotFoundError:
        return None


def serve():
    with ThreadingHTTPServer(ADDRESS, partial(Reader, directory=str(ROOT))) as server:
        token = uuid.uuid4().hex
        MARKER.write_text(token, 'ascii')
        server.timeout = 1
        try:
            while active_id() == token:
                server.handle_request()
        except KeyboardInterrupt:
            pass
        finally:
            if active_id() == token:
                MARKER.unlink(missing_ok=True)


def launch():
    flags = 0
    if os.name == 'nt':
        flags = subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.DETACHED_PROCESS
    proc = subprocess.Popen(
        [sys.executable, '-X', 'utf8', str(Path(__file__).resolve()), '--serve'],
        stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        creationflags=flags, start_new_session=os.name != 'nt',
    )
    for _ in range(40):
        time.sleep(.15)
        if running():
            return
        if proc.poll() is not None:
            break
    raise SystemExit('复习站未能启动。请检查端口 4185 是否被其他应用占用，或项目目录是否可写。')


def main():
    if '--stop' in sys.argv:
        MARKER.unlink(missing_ok=True)
        time.sleep(1.15)
        if running():
            raise SystemExit('已有其他服务仍在运行，未停止其他程序。')
        print('本地复习站已停止。')
        return
    if not (ROOT / 'index.html').is_file():
        raise SystemExit('找不到 dist/index.html。请保留项目目录结构。')
    if '--serve' in sys.argv:
        serve()
        return
    if not running():
        if '--check' in sys.argv:
            raise SystemExit('当前服务未启动，或页面版本不同。')
        launch()
    print('Control Study', URL)
    if '--check' not in sys.argv and '--no-browser' not in sys.argv:
        webbrowser.open(URL)


if __name__ == '__main__':
    main()
