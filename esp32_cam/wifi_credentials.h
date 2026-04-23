/*
 * wifi_credentials.h
 * ------------------
 * Shared WiFi credentials for the Agribot project.
 *
 * This single file is used by BOTH the ESP32 Main and ESP32-CAM
 * firmware so you only need to update your WiFi details in one place.
 *
 * HOW TO USE:
 *   1. Change WIFI_SSID to your WiFi network name.
 *   2. Change WIFI_PASSWORD to your WiFi password.
 *   3. Flash both ESP32 boards — they will both read from this file.
 *
 * NOTE: This file is intentionally NOT in .gitignore because the
 *       repository is private with limited access. Anyone who clones
 *       the repo should be able to build and flash immediately.
 */

#ifndef WIFI_CREDENTIALS_H
#define WIFI_CREDENTIALS_H

// ========== CHANGE THESE TO YOUR WIFI NETWORK ==========
#define WIFI_SSID     "SD VILLA 2"
#define WIFI_PASSWORD "bablu2025"
// ========================================================

#endif
