"""
DT Edu Digital Twin — Main Hardware Loop (runs on ESP32 MicroPython or Raspberry Pi)
Reads Temperature, Humidity, Light (LDR), and Noise every 2 seconds, controls Buzzer,
and pushes JSON to the DT Edu Digital Twin API server (no hardcoded secrets).
"""
import json
import os
from time import sleep
from sensors import read_sensors
from buzzer import control_buzzer, stop_buzzer

# Set via environment variable or local network IP (no secrets in frontend!)
API_ENDPOINT = os.getenv("DT_EDU_API_URL", "http://192.168.1.10:5000/api/sensors") if hasattr(os, "getenv") else "http://192.168.1.10:5000/api/sensors"

try:
    import urequests as requests  # MicroPython
except ImportError:
    import urllib.request as _urlreq
    requests = None


def push_to_platform(payload):
    body = json.dumps(payload)
    # 1. Print JSON line over USB Serial (works directly with Web Serial API in classroom.html!)
    print(body)
    # 2. Push over HTTP POST to local DT Edu bridge server
    try:
        if requests is not None:
            res = requests.post(API_ENDPOINT, data=body, headers={"Content-Type": "application/json"})
            res.close()
        else:
            req = _urlreq.Request(API_ENDPOINT, data=body.encode("utf-8"), headers={"Content-Type": "application/json"}, method="POST")
            with _urlreq.urlopen(req, timeout=2) as _:
                pass
    except Exception as net_err:
        print("Network push warning (will retry):", net_err)


while True:
    try:
        values = read_sensors()
        temperature = values.get("temperature")
        humidity = values.get("humidity")
        light = values.get("light")
        noise = values.get("noise")

        buzzer_status = control_buzzer(temperature, humidity, light, noise)

        payload = {
            "temp": temperature,
            "temperature": temperature,
            "hum": humidity,
            "humidity": humidity,
            "ldr": light,
            "light": light,
            "noise": noise,
            "buzzer": 1 if buzzer_status else 0,
        }
        push_to_platform(payload)

    except Exception as error:
        print("Error:", error)
        stop_buzzer()

    sleep(2)
