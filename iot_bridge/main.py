"""
DT Edu Digital Twin — Main Hardware Loop (ESP32 MicroPython or Raspberry Pi CPython)
Reads sensors every 2 s, controls buzzer, prints JSON over USB Serial,
and pushes to the local IoT bridge server at localhost:5000.
"""
import json
import os
from time import sleep
from sensors import read_sensors
from buzzer import control_buzzer, stop_buzzer, DEFAULT_TEMP_MAX, DEFAULT_HUM_MAX, DEFAULT_NOISE_MAX

# Server runs on the same laptop → always localhost
API_ENDPOINT = os.getenv("DT_EDU_API_URL", "http://localhost:5000/api/sensors") \
    if hasattr(os, "getenv") else "http://localhost:5000/api/sensors"

try:
    import urequests as requests   # MicroPython
    _MICROPYTHON = True
except ImportError:
    import urllib.request as _urlreq
    requests = None
    _MICROPYTHON = False


def push_to_platform(payload):
    """Print JSON over USB Serial and POST to bridge server."""
    body = json.dumps(payload)

    # 1. USB Serial — classroom.html reads this via Web Serial API
    print(body)

    # 2. HTTP POST to local bridge server
    try:
        if requests is not None:
            # MicroPython path
            res = requests.post(
                API_ENDPOINT,
                data=body,
                headers={"Content-Type": "application/json"}
            )
            resp_text = res.text
            res.close()
        else:
            # CPython path (Raspberry Pi or laptop test)
            req = _urlreq.Request(
                API_ENDPOINT,
                data=body.encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST"
            )
            with _urlreq.urlopen(req, timeout=2) as r:
                resp_text = r.read().decode("utf-8", errors="replace")

        # 3. Act on buzzer_command returned by the server
        try:
            resp = json.loads(resp_text)
            cmd = resp.get("buzzer_command", "auto")
            if cmd == "on":
                control_buzzer(999, 999)   # force ring
            elif cmd == "off":
                stop_buzzer()
            # "beep" and "auto" → let hardware loop decide naturally
        except Exception:
            pass

    except Exception as net_err:
        print("Network push warning:", net_err)


while True:
    try:
        values = read_sensors()
        temperature = values.get("temperature")
        humidity    = values.get("humidity")
        light       = values.get("light")
        noise       = values.get("noise")

        # Buzzer threshold mirrors DT_DEFAULT_THRESHOLDS on the web
        buzzer_on = control_buzzer(
            temperature, humidity, light, noise,
            temp_max=DEFAULT_TEMP_MAX,
            hum_max=DEFAULT_HUM_MAX,
            noise_max=DEFAULT_NOISE_MAX
        )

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
