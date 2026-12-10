/*
 * Campus / Hostel Drinking Water Quality & Filter Monitor
 * ESP32 Reference Sketch:
 *  - Reads analog TDS sensor (GPIO 34) & Turbidity sensor (GPIO 35)
 *  - Drives Green / Yellow / Red status LEDs using BIS IS 10500:2012 / WHO limits
 *  - Sends JSON telemetry to POST /api/readings over Wi-Fi
 */

#include <WiFi.h>
#include <HTTPClient.h>

// ---- Wi-Fi & Server Configuration ----
const char* WIFI_SSID     = "YOUR_CAMPUS_WIFI_SSID";
const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
const char* SERVER_URL    = "http://192.168.1.100:4000/api/readings"; // Replace with laptop/server LAN IP
const char* COOLER_ID     = "cooler-a-gf"; // e.g., cooler-a-gf, cooler-a-2f, cooler-b-gf, cooler-mess

// ---- Pin Definitions ----
const int TDS_PIN       = 34; // Analog ADC1 pin
const int TURBIDITY_PIN = 35; // Analog ADC1 pin

const int LED_GREEN_PIN  = 25;
const int LED_YELLOW_PIN = 26;
const int LED_RED_PIN    = 27;

// ---- Calibration Constants ----
const float VREF         = 3.3;
const float ADC_MAX      = 4095.0;
const float WATER_TEMP_C = 25.0; // Adjust or connect DS18B20 for temperature compensation

const unsigned long POST_INTERVAL_MS = 15000;
unsigned long lastPostMs = 0;

float readAverageVoltage(int pin, int samples = 15) {
  long sum = 0;
  for (int i = 0; i < samples; i++) {
    sum += analogRead(pin);
    delay(10);
  }
  return (sum / (float)samples) * (VREF / ADC_MAX);
}

float readTdsPpm() {
  float voltage = readAverageVoltage(TDS_PIN);
  float compensationCoeff = 1.0 + 0.02 * (WATER_TEMP_C - 25.0);
  float compensatedV = voltage / compensationCoeff;
  // Standard DFRobot-style polynomial conversion (scaled for 3.3V ADC)
  float tdsValue = (133.42 * pow(compensatedV, 3)
                  - 255.86 * pow(compensatedV, 2)
                  + 857.39 * compensatedV) * 0.5;
  return max(0.0f, tdsValue);
}

float readTurbidityNtu() {
  float voltage = readAverageVoltage(TURBIDITY_PIN);
  // Typical analog turbidity curve: ~2.5V = clear (~0 NTU), lower voltage = higher turbidity.
  // Calibrate with distilled water & formazin standards for your specific sensor module.
  if (voltage >= 2.5) {
    return 0.2;
  }
  float ntu = (2.5 - voltage) * 6.0;
  return max(0.0f, ntu);
}

void updateStatusLeds(float tdsPpm, float turbidityNtu) {
  bool isRed    = (tdsPpm > 500.0) || (turbidityNtu > 5.0);
  bool isYellow = !isRed && ((tdsPpm > 300.0) || (turbidityNtu > 1.0));
  bool isGreen  = !isRed && !isYellow;

  digitalWrite(LED_GREEN_PIN,  isGreen  ? HIGH : LOW);
  digitalWrite(LED_YELLOW_PIN, isYellow ? HIGH : LOW);
  digitalWrite(LED_RED_PIN,    isRed    ? HIGH : LOW);
}

void postReading(float tdsPpm, float turbidityNtu) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[WiFi] Disconnected, skipping POST");
    return;
  }

  HTTPClient http;
  http.begin(SERVER_URL);
  http.addHeader("Content-Type", "application/json");

  String payload = String("{\"coolerId\":\"") + COOLER_ID +
                   "\",\"tdsPpm\":" + String(tdsPpm, 1) +
                   ",\"turbidityNtu\":" + String(turbidityNtu, 2) + "}";

  int httpCode = http.POST(payload);
  Serial.printf("[HTTP] POST %s -> %d\n", payload.c_str(), httpCode);
  if (httpCode > 0) {
    Serial.println(http.getString());
  }
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(LED_GREEN_PIN, OUTPUT);
  pinMode(LED_YELLOW_PIN, OUTPUT);
  pinMode(LED_RED_PIN, OUTPUT);

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nWi-Fi connected. IP: " + WiFi.localIP().toString());
}

void loop() {
  if (millis() - lastPostMs >= POST_INTERVAL_MS || lastPostMs == 0) {
    lastPostMs = millis();

    float tdsPpm       = readTdsPpm();
    float turbidityNtu = readTurbidityNtu();

    updateStatusLeds(tdsPpm, turbidityNtu);
    postReading(tdsPpm, turbidityNtu);
  }
  delay(100);
}
