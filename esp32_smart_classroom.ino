/*
 * ============================================================================
 * DT Edu — Smart 3D Classroom IoT Firmware (ESP32 + DHT11 + LDR + Buzzer)
 * ============================================================================
 * يدعم الاتصال المباشر بطريقتين في نفس الوقت:
 *  1) USB Serial (Web Serial API) بسرعة 115200 baud — بدون الحاجة لـ Wi-Fi
 *  2) Wi-Fi HTTP API (مع CORS) على المسارات:
 *       GET /api/sensors            -> {"temp":25.4,"hum":48,"ldr":620,"buzzer":0}
 *       GET /api/buzzer?state=on    -> تشغيل البازر
 *       GET /api/buzzer?state=off   -> إيقاف البازر
 *       GET /api/buzzer?state=beep  -> نغمة جرس الحصة
 *
 * مخطط التوصيل (Pinout) على ESP32:
 *  - DHT11 (DATA)  -> GPIO 4   (مع VCC -> 3.3V و GND -> GND)
 *  - LDR (AO/Signal) -> GPIO 34 (مدخل تناظري ADC مع مقسم جهد 10kΩ)
 *  - Buzzer (+)    -> GPIO 25  (و الطرف السالب -> GND)
 *  - LED الحالة    -> GPIO 2   (المدمج على البوردة)
 *
 * المكتبات المطلوبة في Arduino IDE:
 *  - DHT sensor library by Adafruit (+ Adafruit Unified Sensor)
 * ============================================================================
 */

#include <WiFi.h>
#include <WebServer.h>
#include <DHT.h>

// --- إعدادات شبكة Wi-Fi (اتركها كما هي إذا كنت ستستخدم USB Serial فقط) ---
const char* WIFI_SSID     = "YOUR_WIFI_NAME";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";

// --- تعريف الأطراف (Pins) ---
#define DHT_PIN       4
#define DHT_TYPE      DHT11
#define LDR_PIN       34
#define BUZZER_PIN    25
#define STATUS_LED    2

// --- عتبة الإنذار التلقائي للحرارة ---
const float TEMP_ALARM_THRESHOLD = 30.0;

DHT dht(DHT_PIN, DHT_TYPE);
WebServer server(80);

float currentTemp = 24.0;
float currentHum  = 45.0;
int   currentLdr  = 600;   // مقاس بوحدة لوكس تقريبية (0 - 1000)
bool  buzzerState = false;
bool  manualOverride = false;

unsigned long lastReadMs = 0;

void setBuzzer(bool state) {
  buzzerState = state;
  digitalWrite(BUZZER_PIN, state ? HIGH : LOW);
  digitalWrite(STATUS_LED, state ? HIGH : LOW);
}

void beepClassBell() {
  for (int i = 0; i < 2; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(220);
    digitalWrite(BUZZER_PIN, LOW);
    delay(150);
  }
}

void readSensors() {
  float h = dht.readHumidity();
  float t = dht.readTemperature();
  if (!isnan(t) && !isnan(h)) {
    currentTemp = t;
    currentHum  = h;
  }

  // قراءة LDR (ESP32 ADC 12-bit: 0 - 4095) وتحويلها لنطاق 0 - 1000 lux
  int rawLdr = analogRead(LDR_PIN);
  // إذا كان حساسك يعطي قيمة أعلى في الظلام، اعكس المعادلة إلى: map(4095 - rawLdr, 0, 4095, 0, 1000)
  currentLdr = map(rawLdr, 0, 4095, 0, 1000);

  // إنذار تلقائي عند ارتفاع الحرارة ما لم يوقفه المستخدم يدوياً
  if (!manualOverride && currentTemp >= TEMP_ALARM_THRESHOLD) {
    setBuzzer(true);
  }
}

String buildJsonPayload() {
  String json = "{";
  json += "\"temp\":"   + String(currentTemp, 1) + ",";
  json += "\"hum\":"    + String(currentHum, 0)  + ",";
  json += "\"ldr\":"    + String(currentLdr)     + ",";
  json += "\"buzzer\":" + String(buzzerState ? 1 : 0);
  json += "}";
  return json;
}

void sendCorsHeaders() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  server.sendHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  server.sendHeader("Access-Control-Allow-Headers", "Content-Type");
}

void handleSensors() {
  sendCorsHeaders();
  server.send(200, "application/json", buildJsonPayload());
}

void handleBuzzer() {
  sendCorsHeaders();
  if (server.hasArg("state")) {
    String st = server.arg("state");
    if (st == "on") {
      manualOverride = true;
      setBuzzer(true);
    } else if (st == "off") {
      manualOverride = true;
      setBuzzer(false);
    } else if (st == "beep") {
      beepClassBell();
    } else if (st == "auto") {
      manualOverride = false;
    }
  }
  server.send(200, "application/json", buildJsonPayload());
}

void handleSerialCommands() {
  if (Serial.available()) {
    String cmd = Serial.readStringUntil('\n');
    cmd.trim();
    if (cmd == "BUZZER:ON") {
      manualOverride = true;
      setBuzzer(true);
    } else if (cmd == "BUZZER:OFF") {
      manualOverride = true;
      setBuzzer(false);
    } else if (cmd == "BUZZER:BEEP") {
      beepClassBell();
    } else if (cmd == "BUZZER:AUTO") {
      manualOverride = false;
    }
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(STATUS_LED, OUTPUT);
  pinMode(LDR_PIN, INPUT);
  setBuzzer(false);

  dht.begin();

  // محاولة الاتصال بالواي فاي لمدة 8 ثوانٍ (دون تعطيل USB Serial إذا لم يتوفر Wi-Fi)
  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  unsigned long startAttempt = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startAttempt < 8000) {
    delay(250);
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.print("{\"wifi_ip\":\"");
    Serial.print(WiFi.localIP());
    Serial.println("\"}");

    server.on("/api/sensors", HTTP_GET, handleSensors);
    server.on("/api/buzzer", HTTP_GET, handleBuzzer);
    server.onNotFound([]() {
      sendCorsHeaders();
      server.send(200, "text/plain", "DT Edu ESP32 Smart Classroom Ready");
    });
    server.begin();
  }
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    server.handleClient();
  }
  handleSerialCommands();

  if (millis() - lastReadMs >= 1500) {
    lastReadMs = millis();
    readSensors();
    // بث البيانات بصيغة JSON عبر USB Serial للمنصة مباشرة
    Serial.println(buildJsonPayload());
  }
}
