"""
DT Edu Digital Twin — Buzzer Controller (ESP32 GPIO 25 / Safe Fallback)
"""
try:
    import machine
    _buzzer_pin = machine.Pin(25, machine.Pin.OUT)
    _buzzer_pin.value(0)
except ImportError:
    _buzzer_pin = None

DEFAULT_TEMP_MAX = 28.0
DEFAULT_HUM_MAX = 75.0
DEFAULT_NOISE_MAX = 65.0


def stop_buzzer():
    if _buzzer_pin is not None:
        _buzzer_pin.value(0)
    return False


def control_buzzer(temperature, humidity, light=None, noise=None,
                   temp_max=DEFAULT_TEMP_MAX, hum_max=DEFAULT_HUM_MAX, noise_max=DEFAULT_NOISE_MAX):
    should_ring = False
    if temperature is not None and temperature >= temp_max:
        should_ring = True
    if humidity is not None and humidity >= hum_max:
        should_ring = True
    if noise is not None and noise >= noise_max:
        should_ring = True

    if _buzzer_pin is not None:
        _buzzer_pin.value(1 if should_ring else 0)
    return should_ring
