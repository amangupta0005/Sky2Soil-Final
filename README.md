# SkyToSoil: Precision Agriculture & Edge-AI Intelligence Platform

[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61dafb?logo=react)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2F%20Express-339933?logo=node.js)](https://nodejs.org/)
[![ESP32](https://img.shields.io/badge/Hardware-ESP32%20IoT%20Node-e7352f?logo=espressif)](https://www.espressif.com/)
[![XGBoost](https://img.shields.io/badge/ML-XGBoost%20%28R%C2%B2%3D0.943%29-ff6600)](https://xgboost.readthedocs.io/)
[![ONNX Runtime](https://img.shields.io/badge/Edge%20AI-ONNX%20WebAssembly-005ced)](https://onnxruntime.ai/)
[![Gemini](https://img.shields.io/badge/LLM-Google%20Gemini%203.6%20Flash-4285f4?logo=google)](https://ai.google.dev/)

**SkyToSoil** is an IoT-enabled precision agriculture and predictive intelligence system designed to eliminate rural connectivity dependencies. It connects field-level physical sensors to an ESP32 microcontroller, predicts crop yield using high-performance Machine Learning (XGBoost), and provides an interactive dashboard with a multilingual Generative AI voice companion (**"Farmer's Companion"** / *Kisan Saathi* / *Raitha Mithra*).

---

## 📑 Table of Contents
1. [Project Overview](#project-overview)
2. [Key Innovations & Features](#key-innovations--features)
3. [System Architecture](#system-architecture)
4. [Hardware Setup & Sensor Calibration](#hardware-setup--sensor-calibration)
5. [Machine Learning Pipeline & Metrics](#machine-learning-pipeline--metrics)
6. [Conversational AI Voice Companion](#conversational-ai-voice-companion)
7. [Directory Structure](#directory-structure)
8. [Installation & Quickstart](#installation--quickstart)
9. [API Documentation](#api-documentation)

---

## 1. Project Overview

Modern agriculture often suffers from a **micro-climate data gap**: centralized city-level weather reports fail to capture the specific soil moisture, humidity, and heat stress present in individual farm plots. Additionally, existing digital farming applications rely entirely on continuous cloud connectivity—rendering them useless during frequent rural internet blackouts.

**SkyToSoil** solves these challenges through a **Dual-Mode Architecture**:
* **Online Mode:** Physical telemetry streams to a Node.js backend; crop yields are forecasted using server-side XGBoost; and farmers converse with Google Gemini 3.6 Flash.
* **Offline Edge Mode:** If the internet or backend goes down, the ESP32 broadcasts a local Wi-Fi Access Point (`192.168.4.1`), data is cached locally in browser **IndexedDB**, ML yield forecasts run inside the browser via **ONNX WebAssembly**, and a rule-based cascading engine handles conversational queries locally without external network requests.

---

## 2. Key Innovations & Features

* 🌾 **Real-Time IoT Telemetry:** Continuous 1-second monitoring of Air Temperature, Humidity, Soil Moisture, Light Intensity, and Precipitation.
* 🛡️ **Dual-Mode Zero-Downtime Resilience:** Seamless automatic fallback between Cloud REST APIs and browser-local offline databases.
* 📈 **High-Precision Yield Prediction:** Trained regression pipeline predicting crop yield in **Tons per Hectare** with verified $R^2 = 0.943$.
* ⚡ **Zero-Server In-Browser ML:** Exported `.onnx` models execute client-side through WebAssembly using `onnxruntime-web`.
* 🗣️ **Multilingual Generative AI Agronomist:** Speech-enabled companion supporting **English, Hindi, and Kannada** with live field sensor injection and automatic Devanagari romanization fallback for machines lacking Indic voice packs.
* 🎛️ **Interactive What-If Simulator:** Sliders allow farmers to simulate climate fluctuations and visualize the direct impact on expected crop yield.
* 🚦 **3-State Real-Time Connection Indicator:**
  * 🔴 **Offline Mode:** Local cache active; server unreachable.
  * 🟠 **Awaiting ESP32 (Demo):** Backend active; waiting for initial physical hardware packet.
  * 🟢 **Online Mode (Active):** Live telemetry packet streaming confirmed.

---

## 3. System Architecture

```
+-----------------------------------------------------------------------+
|                       1. PHYSICAL EDGE SENSING                        |
|   DHT22 (Temp/Hum) | Soil Moisture Probe | Rain Sensor | LDR Light    |
|                                  |                                    |
|                                  v                                    |
|                     ESP32 Microcontroller Node                        |
+-----------------------------------------------------------------------+
                |                                      |
         (Online Wi-Fi)                         (Offline SoftAP)
                v                                      v
+-------------------------------+      +--------------------------------+
|      2. CLOUD / BACKEND       |      |       3. DIRECT AP FALLBACK    |
|  - Node.js / Express Server   |      |  - ESP32 Direct HTTP WebServer |
|  - Python XGBoost Engine      |      |  - Local URL: 192.168.4.1      |
|  - WeatherAPI Proxy           |      +--------------------------------+
|  - Gemini 3.6 Flash Relay     |                      |
+-------------------------------+                      |
                |                                      |
                +------------------+-------------------+
                                   |
                                   v
+-----------------------------------------------------------------------+
|                    4. CLIENT PROGRESSIVE WEB APP                      |
|  - React 18 + Vite UI Dashboard                                       |
|  - Local IndexedDB Telemetry Log Storage                              |
|  - In-Browser ONNX Runtime (WebAssembly ML Yield Forecast)            |
|  - Trilingual Voice Assistant (Web Speech API + Regex Cascade Engine) |
+-----------------------------------------------------------------------+
```

---

## 4. Hardware Setup & Sensor Calibration

### Component Roster
| Component | Pin / Interface | Purpose | Calibration / Output |
| :--- | :--- | :--- | :--- |
| **ESP32 MCU** | 3.3V / Micro-USB | Main controller & Wi-Fi bridge | 240 MHz Dual-Core Tensilica |
| **DHT22** | GPIO 4 (Digital) | Ambient temperature & humidity | -40 to 80°C (±0.5°C), 0–100% RH (±2%) |
| **Capacitive Soil**| GPIO 34 (Analog) | Volumetric water content | 12-bit ADC (0–4095) mapped to 0–100% |
| **Rain Plate (LM393)**| GPIO 35 (Analog) | Instant precipitation trigger | Analog threshold ("Rain" / "Dry") |
| **LDR Module** | GPIO 32 (Analog) | Sunlight / solar illumination | 0–4095 mapped to 0–100% Light |

### Hardware Flashing
1. Open `Major_Project/esp32_code/esp32_code.ino` in Arduino IDE.
2. Ensure the **ESP32 by Espressif Systems** board package is installed.
3. Update your local network credentials:
   ```cpp
   const char* ssid = "YOUR_WIFI_SSID";
   const char* password = "YOUR_WIFI_PASSWORD";
   const char* serverURL = "http://<YOUR_COMPUTER_IP>:5000/api/sensor";
   ```
4. Flash the sketch to the ESP32 board over USB.

---

## 5. Machine Learning Pipeline & Metrics

### Dataset & Preprocessing
* **Features:** `temperature_c`, `humidity_percent`, `soil_moisture_percent`, `ldr_value`, and `crop_type` (10 one-hot encoded classes: *Bajra, Chickpea, Cotton, Groundnut, Jowar, Maize, Rice, Soybean, Sugarcane, Wheat*).
* **Target:** `crop_yield_ton_per_hectare`.
* **Transformations:** Target values are log-transformed (`np.log1p`) during training to eliminate positive skewness, and reconstructed via exponential mapping (`np.expm1`).

### Verified Evaluation Benchmark (5-Fold Cross-Validation)
The models were trained and benchmarked on a standardized 80/20 train-test split:

| Model Architecture | Train $R^2$ | 5-Fold CV $R^2$ | Test $R^2$ | MAE (Ton/Ha) | RMSE (Ton/Ha) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **XGBoost Regressor (Selected)** | **0.957** | **0.950** | **0.943** | **0.349** | **0.493** |
| **Gradient Boosting** | 0.958 | 0.949 | 0.943 | 0.351 | 0.494 |
| **Random Forest** | 0.992 | 0.948 | 0.941 | 0.358 | 0.502 |

*Selected Model Export:* Saved as `models/best_model.pkl` and converted to `public/assets/models/best_model.onnx` for browser execution.

---

## 6. Conversational AI Voice Companion

The **Farmer's Companion** (*Kisan Saathi* / *Raitha Mithra*) provides real-time voice-driven farm advisories:

### Online Conversational Flow
1. User voice query is converted to text via Web Speech Recognition.
2. Sent to `POST /api/assistant/chat`.
3. Backend retrieves the latest normalized sensor readings (Temp, Hum, Soil, Rain) and injects them into a system prompt.
4. Google Gemini 3.6 Flash generates context-aware agricultural advice.
5. Local browser Speech Synthesis reads the answer aloud.

### Offline Resilient Flow
1. If offline, the client bypasses the server and invokes `src/aiEngine.js`.
2. A cascading regex matching engine categorizes the query into greetings, telemetry metrics, comfort zone checks, irrigation recommendations, fertilizer guide, or pest control.
3. Formats response using local IndexedDB cached values.
4. Transliterates Devanagari script into phonetic Romanized text (`transliterateDevanagariToRoman`) if the user's operating system lacks native Indic voice packs, ensuring complete words are pronounced instead of just raw numbers.

---

## 7. Directory Structure

```
SkyToSoil/
└── Major_Project/
    ├── README.md                           # Master Project Documentation
    ├── esp32_code/
    │   └── esp32_code.ino                  # ESP32 C++ Arduino Firmware
    ├── Ml_model/
    │   ├── train.py                        # Training & evaluation pipeline
    │   ├── convert_to_onnx.py              # Export model to ONNX WebAssembly
    │   ├── models/                         # Serialized models (.pkl and .onnx)
    │   └── outputs/                        # Plots & model_comparison.csv
    ├── sky2soil backend/
    │   └── backend/
    │       ├── server.js                   # Node.js Express REST API & Gemini Proxy
    │       ├── predict_model.py            # Local Python ML inference script
    │       └── package.json
    └── sky2soil-final-frontend/
        ├── index.html
        ├── vite.config.js
        ├── src/
        │   ├── App.jsx                     # Root application container
        │   ├── aiEngine.js                 # Edge offline regex AI matching engine
        │   ├── components/
        │   │   ├── AppShell.jsx            # Responsive navigation & status badges
        │   │   ├── FloatingVoiceAssistant.jsx # Trilingual Voice Assistant
        │   │   └── ui.jsx                  # Modular design components
        │   ├── lib/
        │   │   ├── api.js                  # Dual-mode API & IndexedDB sync layer
        │   │   ├── liveData.js             # Sensor snapshot & unit normalization
        │   │   └── translations.js         # UI localizations (EN, HI, KN)
        │   └── pages/
        │       ├── Dashboard.jsx           # Main Command Center
        │       ├── LiveMonitoring.jsx      # Telemetry & hardware health diagnostics
        │       ├── Analytics.jsx           # Moving averages & trend analysis
        │       ├── Prediction.jsx          # ML Crop Yield Predictor
        │       ├── Recommendations.jsx     # Smart irrigation & weather advisory
        │       └── Simulator.jsx           # Interactive What-If Scenario simulator
        └── public/assets/models/
            └── best_model.onnx             # Browser-executable ONNX model
```

---

## 8. Installation & Quickstart

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or above recommended)
* [Python 3.10+](https://www.python.org/) with: `pip install numpy pandas scikit-learn xgboost joblib onnx skl2onnx`

### Step 1: Start the Backend API Server
```bash
cd "Major_Project/sky2soil backend/backend"
npm install
node server.js
```
*Server will start listening on `http://localhost:5000`.*

### Step 2: Start the Frontend Application
In a separate terminal window:
```bash
cd "Major_Project/sky2soil-final-frontend"
npm install
npm run dev
```
*Open your browser and navigate to `http://127.0.0.1:5173`.*

---

## 9. API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/` | Health check & service discovery |
| `GET` | `/api/sensor/latest` | Returns most recent normalized sensor reading |
| `POST` | `/api/sensor` | Ingests JSON telemetry packet from ESP32 |
| `POST` | `/api/predict` | Executes Python XGBoost regression for yield |
| `POST` | `/api/assistant/chat` | Proxies conversational queries to Gemini 3.6 Flash |
| `GET` | `/api/weather/forecast` | Returns local 3-day precipitation & temperature forecast |
| `GET` | `/api/weather/alerts` | Returns regional meteorological disaster alerts |

---

## 👨‍💻 Contributors & Academic Credit
* **Project Name:** SkyToSoil
* **Domain:** IoT, Machine Learning & Precision Agriculture
* **Developed for:** Final Year Major Engineering Project
