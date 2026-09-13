import http.server
import socketserver
import os

PORT = 8080
DIRECTORY = os.path.join(os.path.dirname(os.path.abspath(__file__)), "public")

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

if __name__ == "__main__":
    print(f"⚽ AAFI Futsal Platform Preview Server running at: http://localhost:{PORT}")
    print("Tekan Ctrl+C untuk menghentikan server.")
    with socketserver.TCPServer(("", PORT), Handler) as httpd:
        httpd.serve_forever()
