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
  Serial.begin(115200);

  // Initialize Pins
  setupPins();

  // Connect to WiFi
  connectWiFi();

  // Connect to Firebase
  connectFirebase();

  // Initialize Sensors
  dht.begin();

  // Start WebSocket Server
  webSocket.begin();
  webSocket.onEvent(webSocketEvent);
  Serial.println("WebSocket server started on port 81");
}

void loop() {
  // Handle WebSocket clients
  webSocket.loop();

  // Periodically send sensor data to Firebase (e.g. every 1 minute for testing,
  // change to 30 mins later)
  if (Firebase.ready() && signupOK &&
      (millis() - sendDataPrevMillis > 60000 || sendDataPrevMillis == 0)) {
    sendDataPrevMillis = millis();
    updateSensorsAndFirebase();
  }
}

// --- Setup Functions ---
void setupPins() {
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
  myServo.attach(SERVO_PIN);
  myServo.write(0); // Start at 0 degrees

  pinMode(TOGGLE_PIN, OUTPUT);
  digitalWrite(TOGGLE_PIN, LOW); // Start OFF

  Serial.println("Motor and peripheral pins initialized.");
}

void connectWiFi() {
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting to Wi-Fi");
  while (WiFi.status() != WL_CONNECTED) {
    Serial.print(".");
    delay(300);
  }
  Serial.println();
  Serial.print("Connected with IP: ");
  Serial.println(WiFi.localIP());

  // Initialize mDNS
  if (!MDNS.begin("agribot")) {
    Serial.println("Error setting up MDNS responder!");
  } else {
    Serial.println("mDNS responder started at ws://agribot.local:81");
    // WebSockets run over TCP on port 81 here
    MDNS.addService("http", "tcp", 81);
  }
}

void connectFirebase() {
  // Assign the API key (System config)
  config.api_key = FIREBASE_API_KEY;

  // Assign the RTDB URL
  config.database_url = FIREBASE_DATABASE_URL;

  // Sign up with Email and Password
  Serial.println("Sign in user...");
  if (Firebase.signUp(&config, &auth, FIREBASE_USER_EMAIL,
                      FIREBASE_USER_PASSWORD)) {
    Serial.println("Firebase sign in successful");
    signupOK = true;
  } else {
    Serial.printf("Firebase sign in error: %s\n",
                  config.signer.signupError.message.c_str());
  }

  // Assign the callback function for the long running token generation task
  config.token_status_callback = tokenStatusCallback;

  // Initialize the library with the Firebase config and auth
  Firebase.begin(&config, &auth);
  Firebase.reconnectWiFi(true);
}

// --- Main Logic Functions ---

void updateSensorsAndFirebase() {
  // 1. Read DHT11
  float h = dht.readHumidity();
  float t = dht.readTemperature();

  // Check if any reads failed and exit early (to try again).
  if (isnan(h) || isnan(t)) {
    Serial.println("Failed to read from DHT sensor!");
    return;
  }

  // Create JSON Payload
  FirebaseJson json;
  json.set("temperature", t);
  json.set("humidity", h);

  // Use Firebase Server Timestamp
  json.set("last_updated", ".sv/timestamp");

  // Push to "latest/sensors" using updateNode instead of setJSON so we don't
  // overwrite the pH and soil values that are sent separately.
  Serial.printf("Update DHT json... %s\n",
                Firebase.RTDB.updateNode(&fbdo, "latest/sensors", &json)
                    ? "ok"
                    : fbdo.errorReason().c_str());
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
      moveForward(255); // Full speed
    } else if (text == "backward") {
      moveBackward(255);
    } else if (text == "left") {
      turnLeft(200); // Slightly slower for turning
    } else if (text == "right") {
      turnRight(200);
    } else if (text == "stop") {
      stopMotors();
    } else if (text == "servo_toggle") {
      static bool servoState = false;
      servoState = !servoState;
      myServo.write(servoState ? 90 : 0);
      Serial.printf("Servo toggled to %d\n", servoState ? 90 : 0);
    } else if (text == "pin_toggle") {
      static bool pinState = false;
      pinState = !pinState;
      digitalWrite(TOGGLE_PIN, pinState ? HIGH : LOW);
      Serial.printf("Pin toggled to %s\n", pinState ? "HIGH" : "LOW");
    } else if (text == "measure") {
      // Direct command to measure soil moisture after servo is deployed
      int soilRaw = analogRead(SOIL_PIN);

      FirebaseJson json;
      json.set("soil_moisture", soilRaw);
      json.set("soil_last_measured", ".sv/timestamp");
      json.set("last_updated", ".sv/timestamp");

      Serial.printf("Update Soil json... %s\n",
                    Firebase.RTDB.updateNode(&fbdo, "latest/sensors", &json)
                        ? "ok"
                        : fbdo.errorReason().c_str());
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
  // Left Motors Backward
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, speed);

  // Right Motors Forward
  digitalWrite(IN3, HIGH);
  digitalWrite(IN4, LOW);
  analogWrite(ENB, speed);
}

void turnRight(int speed) {
  // Left Motors Forward
  digitalWrite(IN1, HIGH);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, speed);

  // Right Motors Backward
  digitalWrite(IN3, LOW);
  digitalWrite(IN4, HIGH);
  analogWrite(ENB, speed);
}

void stopMotors() {
  digitalWrite(IN1, LOW);
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 0);

  digitalWrite(IN3, LOW);
  digitalWrite(IN4, LOW);
  analogWrite(ENB, 0);
}
