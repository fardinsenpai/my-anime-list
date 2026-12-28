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

        # Normalize the path: remove query/hash
        url_path = self.path.split('?')[0].split('#')[0]
        
        # Determine the file to serve
        path_to_check = url_path
        if path_to_check.startswith('/my-anime-list/'):
            path_to_check = path_to_check[len('/my-anime-list/'):]
        elif path_to_check == '/my-anime-list':
            path_to_check = ''
        
        # Clean up path
        path_to_check = path_to_check.lstrip('/')
        
        # Check if it's a physical file
        full_path = os.path.join(DIRECTORY, path_to_check)
        
        if os.path.isfile(full_path):
            # It's a real file, serve it directly
            self.path = '/' + path_to_check
        elif os.path.isdir(full_path) and os.path.isfile(os.path.join(full_path, 'index.html')):
            # It's a directory with an index, serve the index
            self.path = '/' + os.path.join(path_to_check, 'index.html').replace('\\', '/')
        else:
            # SPA Routing: if no extension, serve the root index.html
            # This handles /home, /games/truefalse, etc.
            if '.' not in os.path.basename(path_to_check):
                self.path = '/index.html'
            else:
                # It has an extension but doesn't exist. 
                # Let it 404 naturally but keep the path relative to root
                self.path = '/' + path_to_check

        return super().do_GET()

    def log_message(self, format, *args):
        # Suppress noisy health-check logs but keep real requests
        # Fixed: args[0] might be an HTTPStatus object for error calls
        try:
            msg = str(args[0]) if args else ''
            if '/health' not in msg:
                super().log_message(format, *args)
        except Exception:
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
