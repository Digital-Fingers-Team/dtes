"""
DT Edu Digital Twin — Local IoT Bridge Server (Python 3 Standard Library, Zero Dependencies)
Run: python3 iot_server.py
- Receives POST /api/sensors from main.py / ESP32 every 2 seconds
- Serves GET /api/sensors to classroom.html (with CORS & disconnect detection > 8s)
- Serves GET /api/buzzer?state=on|off|beep to control buzzer
"""
import json
import time
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import urlparse, parse_qs

STATE = {
    "temp": None, "temperature": None,
    "hum": None, "humidity": None,
    "ldr": None, "light": None,
    "noise": None,
    "buzzer": 0,
    "last_seen": 0.0,
    "buzzer_command": "auto"
}
HISTORY = []


class DigitalTwinHandler(BaseHTTPRequestHandler):
    def _send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send_json(200, {"ok": True})

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/sensors":
            age = time.time() - STATE["last_seen"] if STATE["last_seen"] else 9999
            connected = age <= 8.0
            resp = dict(STATE)
            resp["connected"] = connected
            resp["stale_seconds"] = round(age, 1) if STATE["last_seen"] else None
            self._send_json(200, resp)
        elif parsed.path == "/api/history":
            self._send_json(200, {"history": HISTORY[-100:]})
        elif parsed.path == "/api/buzzer":
            qs = parse_qs(parsed.query)
            st = (qs.get("state") or ["off"])[0]
            STATE["buzzer_command"] = st
            STATE["buzzer"] = 1 if st == "on" else 0
            self._send_json(200, {"ok": True, "buzzer": STATE["buzzer"], "command": st})
        else:
            self._send_json(200, {"service": "DT Edu Digital Twin IoT Bridge", "status": "running"})

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/sensors":
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length).decode("utf-8", errors="replace")
            try:
                data = json.loads(raw)
                for k in ("temp", "temperature", "hum", "humidity", "ldr", "light", "noise", "buzzer"):
                    if k in data:
                        STATE[k] = data[k]
                STATE["last_seen"] = time.time()
                HISTORY.append({"ts": STATE["last_seen"], **data})
                if len(HISTORY) > 500:
                    HISTORY.pop(0)
                self._send_json(200, {"ok": True, "buzzer_command": STATE["buzzer_command"]})
            except Exception as exc:
                self._send_json(400, {"error": str(exc)})
        else:
            self._send_json(404, {"error": "Not found"})


if __name__ == "__main__":
    port = 5000
    print(f"DT Edu Digital Twin Bridge Server running on http://0.0.0.0:{port}")
    HTTPServer(("0.0.0.0", port), DigitalTwinHandler).serve_forever()
