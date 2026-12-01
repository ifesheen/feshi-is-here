"""Local launcher for the futuristic Feshi is here site. Python standard library only."""
import argparse
import errno
import threading
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript'}

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def send_head(self):
        """Byte ranges for video (Safari will not play an <video> without them)."""
        rng = self.headers.get('Range', '')
        path = Path(self.translate_path(self.path))
        if not rng.startswith('bytes=') or not path.is_file():
            return super().send_head()
        size = path.stat().st_size
        start_s, _, end_s = rng[6:].split(',')[0].partition('-')
        try:
            start = int(start_s) if start_s else max(0, size - int(end_s))
            end = min(size - 1, int(end_s)) if start_s and end_s else size - 1
        except ValueError:
            return super().send_head()
        if start >= size or start > end:
            self.send_response(416); self.send_header('Content-Range', f'bytes */{size}'); self.end_headers(); return None
        f = open(path, 'rb'); f.seek(start)
        self.send_response(206)
        self.send_header('Content-Type', self.guess_type(str(path)))
        self.send_header('Content-Range', f'bytes {start}-{end}/{size}')
        self.send_header('Content-Length', str(end - start + 1))
        self.send_header('Accept-Ranges', 'bytes')
        self.end_headers()
        self._range_left = end - start + 1
        return f

    def copyfile(self, source, outputfile):
        left = getattr(self, '_range_left', None)
        if left is None:
            return super().copyfile(source, outputfile)
        self._range_left = None
        while left > 0:
            chunk = source.read(min(65536, left))
            if not chunk:
                break
            outputfile.write(chunk); left -= len(chunk)


def main():
    parser = argparse.ArgumentParser(description='Open Feshi is here (future) locally.')
    parser.add_argument('--port', type=int, default=4180)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args()
    server = None
    for port in ([0] if args.port == 0 else range(args.port, args.port + 20)):
        try:
            server = ThreadingHTTPServer(('127.0.0.1', port), partial(Handler, directory=str(ROOT)))
            break
        except OSError as error:
            if error.errno != errno.EADDRINUSE:
                raise
    if server is None:
        parser.error('No free port found.')
    url = 'http://127.0.0.1:{}/'.format(server.server_address[1])
    print('Feshi is here (future): ' + url, flush=True)
    if not args.no_browser:
        threading.Timer(.5, webbrowser.open, args=(url,)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
