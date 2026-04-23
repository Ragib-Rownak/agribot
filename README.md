# 🌱 Agribot — Smart Agriculture Robot

An ESP32-based agriculture robot with live camera streaming, sensor monitoring, and remote control via a React web dashboard.

---

## 📁 Project Structure

```
agribot/
├── esp32_main/              ← Main ESP32 firmware (motors, sensors, Firebase)
│   ├── esp32_main.ino       ← Main sketch
│   ├── config.h             ← Pin definitions + Firebase credentials
│   └── wifi_credentials.h   ← ⭐ SHARED WiFi credentials (edit this!)
│
├── esp32_cam/               ← ESP32-CAM firmware (MJPEG video stream)
│   ├── esp32_cam.ino        ← Camera sketch
│   └── instructions.txt     ← Flashing guide
│
├── webapp/                  ← React web dashboard (Vite + TypeScript)
│   ├── src/firebase.ts      ← Firebase config for the web app
│   └── .env                 ← Weather API key
│
└── firebase/
    └── database.rules.json  ← Realtime Database security rules
```

---

## 🚀 Quick Start (for new developers)

### Prerequisites
- [Arduino IDE 2.x](https://www.arduino.cc/en/software)
- [Node.js 18+](https://nodejs.org/) (for the web dashboard)
- ESP32 DevKit V1 board
- ESP32-CAM (AI Thinker) board + FTDI programmer

### Step 1: Clone the Repo
```bash
git clone <repo-url>
cd agribot
```

### Step 2: Set Your WiFi Credentials
Open `esp32_main/wifi_credentials.h` and update:
```c
#define WIFI_SSID     "YOUR_WIFI_NAME"
#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"
```
> ⚠️ This is the **only place** you need to set WiFi — both ESP32 boards read from this file.

### Step 3: Flash the Main ESP32
1. Open `esp32_main/esp32_main.ino` in Arduino IDE
2. Install the required libraries (see `esp32_main/instructions.txt` for the full list)
3. Select board: **DOIT ESP32 DEVKIT V1**
4. Upload!

### Step 4: Flash the ESP32-CAM
1. **Copy** `wifi_credentials.h` into the `esp32_cam/` folder:
   ```bash
   cp esp32_main/wifi_credentials.h esp32_cam/wifi_credentials.h
   ```
   Or create a symlink (Linux/Mac):
   ```bash
   cd esp32_cam && ln -sf ../esp32_main/wifi_credentials.h wifi_credentials.h
   ```
2. Open `esp32_cam/esp32_cam.ino` in Arduino IDE
3. Select board: **AI Thinker ESP32-CAM**
4. Follow the FTDI flashing steps in `esp32_cam/instructions.txt`

### Step 5: Run the Web Dashboard
```bash
cd webapp
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 🔑 Credentials & Config Files

Since this is a **private repo with limited access**, all credentials are committed directly — no `.env.example` or placeholder files needed. Here's where everything lives:

| What               | File                              | Notes                              |
|---------------------|-----------------------------------|------------------------------------|
| WiFi SSID/Password  | `esp32_main/wifi_credentials.h`  | Shared by both ESP32 boards        |
| Firebase keys       | `esp32_main/config.h`            | API key, DB URL, auth credentials  |
| Firebase (web)      | `webapp/src/firebase.ts`          | Web app Firebase config            |
| Weather API key     | `webapp/.env`                     | Used by the dashboard              |

> **None of these are gitignored.** You can clone and go.

---

## 📖 Detailed Instructions

- **ESP32 Main**: See [`esp32_main/instructions.txt`](esp32_main/instructions.txt)
- **ESP32-CAM**: See [`esp32_cam/instructions.txt`](esp32_cam/instructions.txt)
- **Web App**: See [`webapp/README.md`](webapp/README.md)

---

## 🏗️ Architecture Overview

```
  [Web Dashboard]  ←── Firebase RTDB ──→  [ESP32 Main]
       │                                      │
       │ WebSocket (port 81)                  │ Sensors: DHT11, Soil
       │ for motor/servo control              │ Motors: 2× L298N
       │                                      │ Servo, Toggles, Probe
       │
       └── MJPEG Stream (port 81) ──→  [ESP32-CAM]
```

Both ESP32 boards connect to the **same WiFi network**. The main ESP32 reports sensor data to Firebase and accepts WebSocket commands. The ESP32-CAM streams MJPEG video directly to the dashboard.
