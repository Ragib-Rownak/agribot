#include "config.h"
#include <DHT.h>
#include <ESP32Servo.h>
#include <ESPmDNS.h>
#include <Firebase_ESP_Client.h>
#include <WebSocketsServer.h>
#include <WiFi.h>

// Provide the token generation process info.
#include "addons/TokenHelper.h"
// Provide the RTDB payload printing info and other helper functions.
#include "addons/RTDBHelper.h"

// --- Global Objects ---
FirebaseData fbdo;
FirebaseAuth auth;
FirebaseConfig config;
WebSocketsServer webSocket = WebSocketsServer(81);
DHT dht(DHTPIN, DHTTYPE);
Servo myServo;

boolean signupOK = false;
unsigned long sendDataPrevMillis = 0;
unsigned long checkStatusPrevMillis = 0;

void setup() {
  // Serial.begin(115200);

  // Initialize Pins
  setupPins();

  // Connect to WiFi
  connectWiFi();

  // Connect to Firebase
  connectFirebase();

  // Publish our IP to Firebase for auto-discovery by the web dashboard
  publishDeviceIP();

  // Initialize Sensors
  dht.begin();

  // Start WebSocket Server
  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
  Serial.println("WebSocket server started on port 81");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }
  // Handle WebSocket clients
  webSocket.loop();

  // --- SENSOR HARDWARE NOT YET CONNECTED ---
  // The web app generates synthetic sensor data from weather API instead.
  // Uncomment the block below once DHT11 + soil moisture sensors are wired up:
  /*
  if (Firebase.ready() && signupOK &&
      (millis() - sendDataPrevMillis > 60000 || sendDataPrevMillis == 0)) {
    sendDataPrevMillis = millis();
    updateSensorsAndFirebase();
  }
  */
}

// --- Setup Functions ---
void setupPins() {

  pinMode(LED, OUTPUT);

  digitalWrite(LED, LOW);

  // Motor A (Left)
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
  pinMode(ENA, OUTPUT);

  // Motor B (Right)
  pinMode(IN3, OUTPUT);
  pinMode(IN4, OUTPUT);
  pinMode(ENB, OUTPUT);

  // Ensure motors are initially stopped
  stopMotors();

  // Initialize Extra Peripherals
  // Only allocate 1 timer for the servo; leave the rest for analogWrite (motors)
  ESP32PWM::allocateTimer(0); // Timer 0 reserved for servo
  myServo.setPeriodHertz(50); // Standard 50Hz servo
  myServo.attach(SERVO_PIN, 544, 2400);
  myServo.write(90); // Start at 90 degrees (center)

  pinMode(TOGGLE_PIN, OUTPUT);
  digitalWrite(TOGGLE_PIN, LOW); // Start OFF

  pinMode(TOGGLE_PIN_2, OUTPUT);
  digitalWrite(TOGGLE_PIN_2, LOW); // Start OFF

  // Initialize Probe Motor (Half L298N)
  pinMode(PROBE_IN1, OUTPUT);
  pinMode(PROBE_IN2, OUTPUT);
  pinMode(PROBE_EN, OUTPUT);
  digitalWrite(PROBE_IN1, LOW);
  digitalWrite(PROBE_IN2, LOW);
  analogWrite(PROBE_EN, 0);

  Serial.println("Motor and peripheral pins initialized.");
}

void connectWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(300);
  }
  digitalWrite(LED, HIGH);
  Serial.println();
  Serial.print("Connected with IP: ");
  Serial.println(WiFi.localIP());

  // Initialize mDNS (best-effort fallback; the primary discovery is via Firebase)
  if (!MDNS.begin("agribot")) {
    Serial.println("Error setting up MDNS responder!");
  } else {
    Serial.println("mDNS responder started at ws://agribot.local:81");
    MDNS.addService("http", "tcp", 81);
  }
}

// Publish this board's local IP to Firebase so the web dashboard can auto-discover it.
// Called once after both WiFi and Firebase are ready.
void publishDeviceIP() {
  if (!Firebase.ready() || !signupOK) return;

  FirebaseJson json;
  json.set("ip", WiFi.localIP().toString());
  json.set("port", 81);
  json.set("last_seen/.sv", "timestamp");

  Serial.printf("Publishing device IP to Firebase... %s\n",
                Firebase.RTDB.updateNode(&fbdo, "devices/main", &json)
                    ? "ok"
                    : fbdo.errorReason().c_str());
}

void connectFirebase() {
  // Assign the API key (System config)
  config.api_key = FIREBASE_API_KEY;

  // Assign the RTDB URL
  config.database_url = FIREBASE_DATABASE_URL;

  // Assign the user sign in credentials
  auth.user.email = FIREBASE_USER_EMAIL;
  auth.user.password = FIREBASE_USER_PASSWORD;

  Serial.println("Authenticating with Firebase...");

  // Assign the callback function for the long running token generation task
  config.token_status_callback = tokenStatusCallback;

  // Initialize the library with the Firebase config and auth
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);

  // Set flag so data loops can run safely
  signupOK = true;
}

// --- Main Logic Functions ---

// --- SENSOR HARDWARE NOT YET CONNECTED ---
// The web app generates synthetic sensor data from the weather API.
// Uncomment and restore this function once DHT11 is wired up.
void updateSensorsAndFirebase() {
  /*
  float h = dht.readHumidity();
  float t = dht.readTemperature();

  if (isnan(h) || isnan(t)) {
    Serial.println("Failed to read from DHT sensor!");
    return;
  }

  FirebaseJson json;
  json.set("temperature", t);
  json.set("humidity", h);
  json.set("last_updated", ".sv/timestamp");

  Serial.printf("Update DHT json... %s\n",
                Firebase.RTDB.updateNode(&fbdo, "latest/sensors", &json)
                    ? "ok"
                    : fbdo.errorReason().c_str());
  */
  Serial.println("Sensor read skipped (hardware not connected). Using webapp synthetic data.");
}

// --- WebSocket Callback (For Control) ---
void webSocketEvent(uint8_t num, WStype_t type, uint8_t *payload,
                    size_t length) {
  switch (type) {
  case WStype_DISCONNECTED:
    Serial.printf("[%u] Disconnected!\n", num);
    stopMotors();
    break;
  case WStype_CONNECTED: {
    IPAddress ip = webSocket.remoteIP(num);
    Serial.printf("[%u] Connected from %d.%d.%d.%d url: %s\n", num, ip[0],
                  ip[1], ip[2], ip[3], payload);
    webSocket.sendTXT(num, "Connected to Agribot");
  } break;
  case WStype_TEXT: {
    String text = String((char *)payload);
    Serial.printf("[%u] get Text: %s\n", num, text.c_str());

    if (text == "forward") {
      moveBackward(255); // Inverted to match wiring
    } else if (text == "backward") {
      moveForward(255);
    } else if (text == "left") {
      turnRight(255); // Inverted to match wiring
    } else if (text == "right") {
      turnLeft(255);
    } else if (text == "stop") {
      stopMotors();
    } else if (text == "probe_down") {
      digitalWrite(PROBE_IN1, HIGH);
      digitalWrite(PROBE_IN2, LOW);
      analogWrite(PROBE_EN, 255); // Full speed
      Serial.println("Probe moving DOWN");
    } else if (text == "probe_up") {
      digitalWrite(PROBE_IN1, LOW);
      digitalWrite(PROBE_IN2, HIGH);
      analogWrite(PROBE_EN, 255); // Full speed
      Serial.println("Probe moving UP");
    } else if (text == "probe_stop") {
      digitalWrite(PROBE_IN1, LOW);
      digitalWrite(PROBE_IN2, LOW);
      analogWrite(PROBE_EN, 0);
      Serial.println("Probe STOPPED");
    } else if (text.startsWith("servo:")) {
      int pos = text.substring(6).toInt();
      if (pos >= 0 && pos <= 180) {
        myServo.write(pos);
        Serial.printf("Camera Pan set to %d\n", pos);
      }
    } else if (text == "pin_toggle") {
      static bool pinState = false;
      pinState = !pinState;
      digitalWrite(TOGGLE_PIN, pinState ? HIGH : LOW);
      Serial.printf("Pin 1 toggled to %s\n", pinState ? "HIGH" : "LOW");
    } else if (text == "pin_toggle_2") {
      static bool pinState2 = false;
      pinState2 = !pinState2;
      digitalWrite(TOGGLE_PIN_2, pinState2 ? HIGH : LOW);
      Serial.printf("Pin 2 toggled to %s\n", pinState2 ? "HIGH" : "LOW");
    } else if (text == "measure") {
      // --- SOIL SENSOR NOT YET CONNECTED ---
      // Synthetic soil data is generated by the web app.
      // Uncomment below once the soil moisture sensor is wired up:
      /*
      int soilRaw = analogRead(SOIL_PIN);
      FirebaseJson json;
      json.set("soil_moisture", soilRaw);
      json.set("soil_last_measured", ".sv/timestamp");
      json.set("last_updated", ".sv/timestamp");
      Serial.printf("Update Soil json... %s\n",
                    Firebase.RTDB.updateNode(&fbdo, "latest/sensors", &json)
                        ? "ok"
                        : fbdo.errorReason().c_str());
      */
      Serial.println("Soil measure command received (hardware not connected, webapp handles synthetic data).");
    }
  } break;
  }
}

// --- Motor Control Functions ---
void moveForward(int speed) {
  // Left Motors Forward
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, speed);

  // Right Motors Forward
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
  analogWrite(ENB, speed);
}

void moveBackward(int speed) {
  // Left Motors Backward
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, speed);

  // Right Motors Backward
  digitalWrite(IN3, LOW);
  digitalWrite(IN4, HIGH);
  analogWrite(ENB, speed);
}

void turnLeft(int speed) {
  // Left Motors Forward Slowly (Arc Turn Left)
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 60);

  // Right Motors Forward Fully
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
  analogWrite(ENB, speed);
}

void turnRight(int speed) {
  // Left Motors Forward Fully
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, speed);

  // Right Motors Forward Slowly (Arc Turn Right)
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
  analogWrite(ENB, 60);
}

void stopMotors() {
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 0);

  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);
  analogWrite(ENB, 0);
}
