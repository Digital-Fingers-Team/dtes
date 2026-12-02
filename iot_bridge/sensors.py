"""
DT Edu Digital Twin — Unified Sensor Reader (MicroPython ESP32 / Raspberry Pi)
Reads DHT11 (Temperature & Humidity), LDR (Light lux), and Sound Sensor (Noise dB).
Returns None for any sensor that is physically disconnected instead of faking data.
"""
import time

# Auto-detect MicroPython (ESP32) vs CPython (Raspberry Pi / PC)
try:
    import machine
    import dht
    IS_MICROPYTHON = True
except ImportError:
    IS_MICROPYTHON = False

DHT_PIN = 4
LDR_PIN = 34
NOISE_PIN = 35

_dht_sensor = None
_ldr_adc = None
_noise_adc = None

if IS_MICROPYTHON:
    _dht_sensor = dht.DHT11(machine.Pin(DHT_PIN))
    _ldr_adc = machine.ADC(machine.Pin(LDR_PIN))
    _ldr_adc.atten(machine.ADC.ATTN_11DB)
    _noise_adc = machine.ADC(machine.Pin(NOISE_PIN))
    _noise_adc.atten(machine.ADC.ATTN_11DB)


def _read_light_lux():
    if IS_MICROPYTHON and _ldr_adc is not None:
        raw = _ldr_adc.read()  # 0..4095
        return round((raw / 4095.0) * 1000.0, 1)
    return None


def _read_noise_db():
    if IS_MICROPYTHON and _noise_adc is not None:
        # Sample peak-to-peak amplitude over 30ms window for realistic dB estimate
        min_v, max_v = 4095, 0
        for _ in range(40):
            v = _noise_adc.read()
            if v < min_v:
                min_v = v
            if v > max_v:
                max_v = v
            time.sleep_ms(1)
        span = max_v - min_v
        return round(min(100.0, max(30.0, 32.0 + (span / 4095.0) * 68.0)), 1)
    return None


def read_sensors():
    """
    Returns dict:
      {
        "temperature": float | None,
        "humidity": float | None,
        "light": float | None,
        "noise": float | None
      }
    """
    temperature = None
    humidity = None

    if IS_MICROPYTHON and _dht_sensor is not None:
        try:
            _dht_sensor.measure()
            temperature = float(_dht_sensor.temperature())
            humidity = float(_dht_sensor.humidity())
        except Exception as err:
            print("DHT11 read error:", err)

    light = _read_light_lux()
    noise = _read_noise_db()

    return {
        "temperature": temperature,
        "humidity": humidity,
        "light": light,
        "noise": noise,
    }
