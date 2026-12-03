"""
DT Edu Digital Twin — Buzzer Controller (ESP32 GPIO 25 / Safe Desktop Fallback)
Thresholds match DT_DEFAULT_THRESHOLDS in db.js exactly.
"""
try:
    import machine
    _buzzer_pin = machine.Pin(25, machine.Pin.OUT)
    _buzzer_pin.value(0)
except ImportError:
    _buzzer_pin = None   # Desktop / Raspberry Pi — no hardware pin

# ── Match db.js DT_DEFAULT_THRESHOLDS exactly ────────────────────────────────
DEFAULT_TEMP_MAX   = 28.0   # °C   (was 28 in db.js ✓)
DEFAULT_HUM_MAX    = 70.0   # %    (was 70 in db.js — fixed from 75)
DEFAULT_NOISE_MAX  = 60.0   # dB   (was 60 in db.js — fixed from 65)


def stop_buzzer():
    if _buzzer_pin is not None:
        _buzzer_pin.value(0)
    return False


def control_buzzer(temperature, humidity, light=None, noise=None,
                   temp_max=DEFAULT_TEMP_MAX,
                   hum_max=DEFAULT_HUM_MAX,
                   noise_max=DEFAULT_NOISE_MAX):
    """
    Ring buzzer if any threshold is exceeded.
    Returns True if buzzer is ringing, False otherwise.
    If sensor returns None (disconnected), that sensor is skipped — no false alarms.
    """
    should_ring = False

    if temperature is not None and temperature >= temp_max:
        should_ring = True
    if humidity is not None and humidity >= hum_max:
        should_ring = True
    if noise is not None and noise >= noise_max:
        should_ring = True
    # Note: light thresholds (min/max) are UI-only warnings, not buzzer triggers

    if _buzzer_pin is not None:
        _buzzer_pin.value(1 if should_ring else 0)

    return should_ring
