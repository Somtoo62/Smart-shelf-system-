// SmartShelf firmware (WBS 1.2.2 + 1.2.3) - owner: Muhammed Yilmaz
// ESP32 + 3 x HX711 load cells, simulated in Wokwi.
// Sends {"slot":N,"weight":grams} to a public MQTT broker when a slot's weight
// changes, plus a heartbeat every 10 s.
#include <WiFi.h>
#include <PubSubClient.h>
#include "HX711.h"

// ---- Settings ---------------------------------------------------------------
const char* WIFI_SSID = "Wokwi-GUEST";      // Wokwi's virtual Wi-Fi
const char* WIFI_PASS = "";
const char* MQTT_HOST = "broker.hivemq.com"; // public broker, no account needed
const int   MQTT_PORT = 1883;
// Must match MQTT_TOPIC in server/.env. Change "team42" to something unique.
const char* MQTT_TOPIC = "smartshelf/team42/readings";

// One DT/SCK pair per HX711 (each module needs its own pins)
const int NUM_SLOTS = 3;
const int DT_PINS[NUM_SLOTS]  = {16, 17, 18};
const int SCK_PINS[NUM_SLOTS] = {4, 5, 19};

// Calibration: raw units per gram. Find it once in Wokwi (see README):
// set a load cell to 1000 g, read "raw" in the Serial Monitor, factor = raw / 1000.
float CAL_FACTOR = 0.42;
const float CHANGE_THRESHOLD_G = 5.0;        // ignore smaller changes (noise)
const unsigned long HEARTBEAT_MS = 10000;
// -----------------------------------------------------------------------------

HX711 scales[NUM_SLOTS];
float lastSent[NUM_SLOTS];
unsigned long lastHeartbeat = 0;
WiFiClient wifiClient;
PubSubClient mqtt(wifiClient);

void connectWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASS, 6);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) { delay(200); Serial.print("."); }
  Serial.println(" connected");
}

void connectMQTT() {
  while (!mqtt.connected()) {
    String id = "smartshelf-" + String((uint32_t)ESP.getEfuseMac(), HEX);
    Serial.print("Connecting to MQTT... ");
    if (mqtt.connect(id.c_str())) {
      Serial.println("connected");
    } else {
      Serial.printf("failed (state %d), retry in 2 s\n", mqtt.state());
      delay(2000);
    }
  }
}

void publishReading(int slot, float grams) {
  char payload[64];
  snprintf(payload, sizeof(payload), "{\"slot\":%d,\"weight\":%.1f}", slot + 1, grams);
  if (mqtt.publish(MQTT_TOPIC, payload)) {
    Serial.printf("Sent %s\n", payload);
    lastSent[slot] = grams;
  } else {
    Serial.println("Publish failed");
  }
}

void setup() {
  Serial.begin(115200);
  for (int i = 0; i < NUM_SLOTS; i++) {
    scales[i].begin(DT_PINS[i], SCK_PINS[i]);
    scales[i].set_scale(CAL_FACTOR);
    scales[i].tare();            // empty slot = 0 g
    lastSent[i] = -1000;         // force a first send
  }
  connectWiFi();
  mqtt.setServer(MQTT_HOST, MQTT_PORT);
  connectMQTT();
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (!mqtt.connected()) connectMQTT();
  mqtt.loop();

  bool heartbeat = millis() - lastHeartbeat > HEARTBEAT_MS;
  for (int i = 0; i < NUM_SLOTS; i++) {
    if (!scales[i].is_ready()) continue;
    long raw = scales[i].read_average(3);
    float grams = scales[i].get_units(3);
    if (grams < 0) grams = 0;
    if (fabs(grams - lastSent[i]) >= CHANGE_THRESHOLD_G || heartbeat) {
      Serial.printf("Slot %d raw=%ld grams=%.1f\n", i + 1, raw, grams);
      publishReading(i, grams);
    }
  }
  if (heartbeat) lastHeartbeat = millis();
  delay(500);
}
