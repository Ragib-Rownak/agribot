#ifndef CONFIG_H
#define CONFIG_H

// --- WiFi Credentials (shared with ESP32-CAM) ---
#include "wifi_credentials.h"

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

//----------wifi status pin------------
#define LED 2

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
// Servo Motor Pin (Camera Pan)
// (Moved from GPIO 15 to 21 because 15 is a strapping pin)
#define SERVO_PIN 21

// Generic Toggle/Relay Pins (On/Off)
#define TOGGLE_PIN 16
#define TOGGLE_PIN_2 22

// --- Soil Sensor Probe Motor (Half L298N) ---
// Note: If you don't want to waste a GPIO for EN, you can
// connect the L298N EN pin to the 5V jumper block and ignore PROBE_EN.
#define PROBE_IN1 17
// (Moved from GPIO 5 to 19 because 5 is a strapping pin)
#define PROBE_IN2 19
#define PROBE_EN 18 // PWM Speed Control

#endif
