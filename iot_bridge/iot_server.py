"""
DT Edu Digital Twin — Local IoT Bridge Server (Python 3, Zero Dependencies)
Run: python iot_server.py
Endpoints:
  GET  /api/sensors          → current sensor state + connected flag
  GET  /api/history          → last 100 readings
  POST /api/sensors          → push JSON from ESP32 / main.py
  GET  /api/buzzer?state=on|off|beep|auto → manual buzzer control
"""
import json
import time
from http.server import BaseHTTPRequestHandler, HTTPServer
from socketserver import ThreadingMixIn
from urllib.parse import urlparse, parse_qs

MAX_BODY = 8192   # 8 KB max POST body to prevent memory abuse

STATE = {
    "temp": None, "temperature": None,
    "hum": None,  "humidity": None,
    "ldr": None,  "light": None,
    "noise": None, "buzzer": 0,
    "last_seen": 0.0,
    "buzzer_command": "auto"
}
HISTORY = []
VALID_BUZZER_STATES = {"on", "off", "beep", "auto"}


class DigitalTwinHandler(BaseHTTPRequestHandler):

    def log_message(self, fmt, *args):
        pass   # silence default access log — keeps console clean during demo

    def _send_json(self, code, data):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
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
            self._send_json(200, {"history": list(HISTORY[-100:])})

        elif parsed.path == "/api/buzzer":
            qs = parse_qs(parsed.query)
            st = (qs.get("state") or ["off"])[0].strip().lower()
            if st not in VALID_BUZZER_STATES:
                self._send_json(400, {"error": f"Invalid state. Valid: {list(VALID_BUZZER_STATES)}"})
                return
            STATE["buzzer_command"] = st
            # Only overwrite reported buzzer state for explicit on/off; let device report on beep/auto
            if st == "on":
                STATE["buzzer"] = 1
            elif st == "off":
                STATE["buzzer"] = 0
            self._send_json(200, {"ok": True, "buzzer": STATE["buzzer"], "command": st})

        else:
            self._send_json(200, {
                "service": "DT Edu Digital Twin IoT Bridge",
                "status": "running",
                "connected": (time.time() - STATE["last_seen"]) <= 8.0 if STATE["last_seen"] else False,
                "endpoints": ["/api/sensors", "/api/history", "/api/buzzer?state=on|off|beep|auto"]
            })

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path != "/api/sensors":
            self._send_json(404, {"error": "Not found"})
            return

        length = min(int(self.headers.get("Content-Length", "0")), MAX_BODY)
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        try:
            data = json.loads(raw)
            if not isinstance(data, dict):
                raise ValueError("Expected JSON object")
            sensor_keys = ("temp", "temperature", "hum", "humidity", "ldr", "light", "noise")
            has_real_reading = any(
                k in data and isinstance(data[k], (int, float))
                for k in sensor_keys
            )
            for k in ("temp", "temperature", "hum", "humidity", "ldr", "light", "noise", "buzzer"):
                if k in data and isinstance(data[k], (int, float, type(None))):
                    STATE[k] = data[k]
            if has_real_reading:
                STATE["last_seen"] = time.time()
                # Keep HISTORY capped at 500
                HISTORY.append({"ts": STATE["last_seen"], **{k: STATE[k] for k in ("temp", "hum", "ldr", "noise", "buzzer")}})
                if len(HISTORY) > 500:
                    HISTORY.pop(0)
            cmd_to_send = STATE["buzzer_command"]
            if cmd_to_send == "beep":
                STATE["buzzer_command"] = "auto"
            # Return current buzzer_command so main.py can act on it
            self._send_json(200, {
                "ok": True,
                "accepted_reading": has_real_reading,
                "buzzer_command": cmd_to_send
            })
        except Exception as exc:
            self._send_json(400, {"error": str(exc)})


class ThreadedHTTPServer(ThreadingMixIn, HTTPServer):
    """Multi-threaded so one slow connection doesn't block sensor updates."""
    daemon_threads = True


if __name__ == "__main__":
    PORT = 5000
    server = ThreadedHTTPServer(("0.0.0.0", PORT), DigitalTwinHandler)
    print("=" * 55)
    print("  DT Edu Digital Twin IoT Bridge — ISEF Edition")
    print(f"  Listening on http://0.0.0.0:{PORT}")
    print("  Open classroom.html and choose Wi-Fi connection")
    print("  Bridge URL: http://localhost:5000")
    print("=" * 55)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer stopped.")
