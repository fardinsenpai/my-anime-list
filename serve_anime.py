import http.server
import socketserver
import os
import webbrowser
import threading

PORT = 8766
DIRECTORY = "E:/Text"

class AnimeHubHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def do_GET(self):
        # Ignore health checks gracefully
        if self.path == '/health':
            self.send_response(200)
            self.send_header('Content-type', 'text/plain')
            self.end_headers()
            self.wfile.write(b'ok')
            return

        # SPA routing: serve index.html for unknown paths so client-side routing works
        requested_path = self.path.lstrip('/').split('?')[0].split('#')[0]
        full_path = os.path.join(DIRECTORY, requested_path)
        if requested_path and not os.path.exists(full_path):
            self.path = '/index.html'

        return super().do_GET()

    def log_message(self, format, *args):
        # Suppress noisy health-check logs but keep real requests
        if '/health' not in args[0]:
            super().log_message(format, *args)


def open_browser():
    webbrowser.open(f'http://127.0.0.1:{PORT}/my-anime-list/')


if __name__ == '__main__':
    os.chdir(DIRECTORY)
    with socketserver.TCPServer(("", PORT), AnimeHubHandler) as httpd:
        print(f"Fardin's Anime Hub server running at http://127.0.0.1:{PORT}/my-anime-list/")
        print("Press Ctrl+C to stop")
        threading.Thread(target=open_browser, daemon=True).start()
        httpd.serve_forever()
