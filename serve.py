"""Preview "AsyncIO, visualized" on your own computer.

Run it from this folder:
    python serve.py          -> opens http://localhost:8000
    python serve.py 8080     -> use another port

Stop it with Ctrl + C.
"""
import functools
import http.server
import os
import sys
import webbrowser

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
ROOT = os.path.dirname(os.path.abspath(__file__))


class Handler(http.server.SimpleHTTPRequestHandler):
    # Fixed file types. On some Windows PCs the registry maps .js to text/plain,
    # and browsers then refuse to start the playground's Python worker.
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html",
        ".css": "text/css",
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".wasm": "application/wasm",
        ".zip": "application/zip",
        ".svg": "image/svg+xml",
        ".md": "text/plain; charset=utf-8",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")  # always serve your latest edits
        super().end_headers()

    def log_message(self, format, *args):
        pass  # keep the terminal quiet


def main():
    handler = functools.partial(Handler, directory=ROOT)
    try:
        server = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), handler)
    except OSError:
        print(f"Port {PORT} is busy. Try: python serve.py {PORT + 80}")
        sys.exit(1)
    url = f"http://localhost:{PORT}/"
    print(f"Serving AsyncIO, visualized at {url}")
    print("Press Ctrl + C to stop.")
    webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
