"""
DT Edu Digital Twin — Main Hardware Loop (ESP32 MicroPython or Raspberry Pi CPython)
Reads sensors every 2 s, controls buzzer, prints JSON over USB Serial,
and pushes to the local IoT bridge server at localhost:5000.
"""
import json
import os
import sys
from time import sleep
from sensors import read_sensors, IS_MICROPYTHON
from buzzer import control_buzzer, stop_buzzer, DEFAULT_TEMP_MAX, DEFAULT_HUM_MAX, DEFAULT_NOISE_MAX

# Server runs on the same laptop -> always localhost
API_ENDPOINT = os.getenv("DT_EDU_API_URL", "http://localhost:5000/api/sensors") \
    if hasattr(os, "getenv") else "http://localhost:5000/api/sensors"

try:
    import urequests as requests   # MicroPython
except ImportError:
    import urllib.request as _urlreq
    requests = None

_manual_buzzer_mode = "auto"


def _apply_buzzer(temperature, humidity, light, noise):
    """Apply manual override (on/off/beep) or automatic threshold control."""
    global _manual_buzzer_mode
    if _manual_buzzer_mode == "on":
        return control_buzzer(999, 999)
    if _manual_buzzer_mode == "off":
        return stop_buzzer()
    if _manual_buzzer_mode == "beep":
        control_buzzer(999, 999)
        sleep(0.25)
        stop_buzzer()
        _manual_buzzer_mode = "auto"
        return False
    return control_buzzer(
        temperature, humidity, light, noise,
        temp_max=DEFAULT_TEMP_MAX,
        hum_max=DEFAULT_HUM_MAX,
        noise_max=DEFAULT_NOISE_MAX
    )


def push_to_platform(payload):
    """Print JSON over USB Serial and POST to bridge server."""
    global _manual_buzzer_mode
    body = json.dumps(payload)

    # 1. USB Serial — interactive-classroom.html reads this via Web Serial API
    print(body)

    # 2. HTTP POST to local bridge server
    try:
        if requests is not None:
            res = requests.post(
                API_ENDPOINT,
                data=body,
                headers={"Content-Type": "application/json"}
            )
            resp_text = res.text
            res.close()
        else:
            req = _urlreq.Request(
                API_ENDPOINT,
                data=body.encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with _urlreq.urlopen(req, timeout=2) as r:
                resp_text = r.read().decode("utf-8", errors="replace")

        # 3. Persist buzzer_command returned by the server for next loop cycle
        try:
            resp = json.loads(resp_text)
            cmd = resp.get("buzzer_command", "auto")
            if cmd in ("on", "off", "beep", "auto"):
                _manual_buzzer_mode = cmd
                if cmd == "on":
                    control_buzzer(999, 999)
                elif cmd == "off":
                    stop_buzzer()
                elif cmd == "beep":
                    control_buzzer(999, 999)
                    sleep(0.25)
                    stop_buzzer()
                    _manual_buzzer_mode = "auto"
        except Exception:
            pass

    except Exception as net_err:
        print("Network push warning:", net_err)


def run_desktop_serial_bridge():
    """If running on Windows/macOS/Linux PC, bridge ESP32 USB Serial -> iot_server.py if pyserial is installed."""
    try:
        import serial
        import serial.tools.list_ports as list_ports
    except ImportError:
        print("=" * 60)
        print("Notice: main.py is designed for ESP32 (MicroPython) hardware.")
        print("On a PC/Windows laptop with ESP32 connected via USB:")
        print("  - Option A (Recommended): Open interactive-classroom.html in Chrome/Edge")
        print("    and click 'USB Serial' directly (no Python script needed).")
        print("  - Option B (Wi-Fi Bridge): Run iot_server.py only (Choice [1])")
        print("    or install pyserial (`pip install pyserial`) to bridge USB->HTTP.")
        print("=" * 60)
        sys.exit(0)

    ports = list(list_ports.comports())
    esp_port = None
    for p in ports:
        desc = (p.description or "").lower()
        if any(k in desc for k in ("cp210", "ch340", "usb", "uart", "esp", "silicon")):
            esp_port = p.device
            break
    if not esp_port and ports:
        esp_port = ports[0].device
    if not esp_port:
        print("No USB Serial ESP32 device detected. Connect ESP32 and try again.")
        sys.exit(1)

    print(f"Connected to ESP32 on {esp_port} @ 115200 baud -> forwarding to {API_ENDPOINT}")
    with serial.Serial(esp_port, 115200, timeout=2) as ser:
        while True:
            try:
                line = ser.readline().decode("utf-8", errors="ignore").strip()
                if not line.startswith("{"):
                    continue
                data = json.loads(line)
                if not isinstance(data, dict) or "wifi_ip" in data:
                    continue
                payload = {
                    "temp": data.get("temp", data.get("temperature")),
                    "temperature": data.get("temp", data.get("temperature")),
                    "hum": data.get("hum", data.get("humidity")),
                    "humidity": data.get("hum", data.get("humidity")),
                    "ldr": data.get("ldr", data.get("light")),
                    "light": data.get("ldr", data.get("light")),
                    "noise": data.get("noise"),
                    "buzzer": data.get("buzzer", 0),
                }
                push_to_platform(payload)
                if _manual_buzzer_mode == "on":
                    ser.write(b"BUZZER:ON\n")
                elif _manual_buzzer_mode == "off":
                    ser.write(b"BUZZER:OFF\n")
                elif _manual_buzzer_mode == "beep":
                    ser.write(b"BUZZER:BEEP\n")
            except KeyboardInterrupt:
                break
            except Exception as err:
                print("Serial bridge warning:", err)


if not IS_MICROPYTHON:
    run_desktop_serial_bridge()
else:
    while True:
        try:
            values = read_sensors()
            temperature = values.get("temperature")
            humidity    = values.get("humidity")
            light       = values.get("light")
            noise       = values.get("noise")

            buzzer_on = _apply_buzzer(temperature, humidity, light, noise)

            if any(v is not None for v in (temperature, humidity, light, noise)):
                payload = {
                    "temp":        temperature,
                    "temperature": temperature,
                    "hum":         humidity,
                    "humidity":    humidity,
                    "ldr":         light,
                    "light":       light,
                    "noise":       noise,
                    "buzzer":      1 if buzzer_on else 0,
                }
                push_to_platform(payload)

        except Exception as error:
            print("Loop error:", error)
            stop_buzzer()

        sleep(2)
