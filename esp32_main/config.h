#ifndef CONFIG_H
#define CONFIG_H

// --- WiFi Credentials ---
#define WIFI_SSID "XIAOMI_4A"
#define WIFI_PASSWORD "19711952"

// --- Firebase Configuration ---
// Get these from your Firebase Project Settings -> Web App
#define FIREBASE_API_KEY "AIzaSyACjw5zaLq76DYAFySF08h-pMK6vpffpgs"
// Make sure this doesn't have a trailing slash (e.g.,
// https://your-project.firebaseio.com)
#define FIREBASE_DATABASE_URL                                                  \
  "https://agribot-7c6ef-default-rtdb.asia-southeast1.firebasedatabase.app"

// The Email/Password you created in Firebase Authentication
#define FIREBASE_USER_EMAIL "agribot404@gmail.com"
#define FIREBASE_USER_PASSWORD "agribot404,."

// --- Sensor Pins ---
#define DHTPIN 4
#define DHTTYPE DHT11

// Analog pin for Soil Moisture Sensor
#define SOIL_PIN 34

// --- Motor Driver Pins (L298N) ---
// Driver A: Left Motors
#define IN1 14
#define IN2 27
#define ENA 13 // PWM Speed Control

// Driver B: Right Motors
#define IN3 26
#define IN4 25
#define ENB 33 // PWM Speed Control

// --- Extra Peripherals ---
// Servo Motor Pin
#define SERVO_PIN 15

// Generic Toggle/Relay Pin (On/Off)
#define TOGGLE_PIN 16

#endif
