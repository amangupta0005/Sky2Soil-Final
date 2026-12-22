const express = require("express");
const cors = require("cors");
const path = require("path");
const https = require("https");
const { spawn } = require("child_process");

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const PYTHON_COMMAND = process.env.PYTHON_COMMAND || "python";
const PREDICTION_SCRIPT = path.join(__dirname, "predict_model.py");

// WeatherAPI.com Configuration (Paste your API key here on the backend)
const WEATHER_API_KEY = process.env.WEATHER_API_KEY || "YOUR_KEY_HERE";

// Google Gemini API Configuration (Paste your API key here on the backend)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "YOUR_GEMINI_KEY_HERE";

const REQUIRED_PREDICTION_FIELDS = [
    "temperature_c",
    "humidity_percent",
    "soil_moisture_percent",
    "ldr_value",
    "crop_type"
];

const CROP_OPTIONS = [
    "Groundnut",
    "Maize",
    "Bajra",
    "Rice",
    "Wheat",
    "Chickpea",
    "Cotton",
    "Sugarcane",
    "Soybean",
    "Jowar"
];

const FORM_DEFAULTS = {
    temperature_c: 29,
    humidity_percent: 68,
    soil_moisture_percent: 54,
    ldr_value: 500,
    crop_type: "Maize"
};

let latestSensorReading = null;
let latestPrediction = null;

app.use(cors());
app.use(express.json());

// Helper function to perform secure HTTPS requests natively (no external npm dependencies required)
function fetchJson(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = "";
            res.on("data", (chunk) => {
                data += chunk;
            });
            res.on("end", () => {
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    try {
                        resolve(JSON.parse(data));
                    } catch (e) {
                        reject(e);
                    }
                } else {
                    reject(new Error(`HTTP Error ${res.statusCode}`));
                }
            });
        }).on("error", (err) => {
            reject(err);
        });
    });
}

// Generate a realistic weather forecast for Bengaluru as fallback
function getMockBengaluruForecast() {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const conditions = ["Partly Cloudy", "Patchy Rain", "Sunny", "Moderate Rain", "Overcast", "Light Drizzle", "Heavy Rain"];
    const list = [];

    for (let i = 0; i < 7; i++) {
        const date = new Date();
        date.setDate(date.getDate() + i);
        const dayName = days[date.getDay()];
        const dateStr = date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });

        list.push({
            date: `${dayName}, ${dateStr}`,
            temp_max: 28 + (i % 3) - (i % 2),
            temp_min: 20 - (i % 2),
            humidity: 70 + (i * 4) % 25,
            condition: conditions[i % conditions.length],
            icon: `https://cdn.weatherapi.com/weather/64x64/day/${i % 2 === 0 ? 116 : 176}.png`
        });
    }

    return {
        forecast: list,
        alerts: []
    };
}

function toNumber(value) {
    if (value === undefined || value === null || value === "") {
        return null;
    }

    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function normalizeSensorPayload(payload = {}) {
    return {
        temperature_c: toNumber(payload.temperature_c ?? payload.temperature),
        humidity_percent: toNumber(payload.humidity_percent ?? payload.humidity),
        soil_moisture_percent: toNumber(
            payload.soil_moisture_percent ?? payload.soil_moisture
        ),
        rain_raw: toNumber(payload.rain_raw),
        soil_raw: toNumber(payload.soil_raw),
        rain_status: payload.rain_status || null,
        ldr_raw: toNumber(payload.ldr_raw ?? payload.ldr),
        light_percent: toNumber(payload.light_percent),
        light_status: payload.light_status || null
    };
}

function buildPredictionInput(body = {}, sensorSnapshot) {
    const requestInput = body.input && typeof body.input === "object" ? body.input : body;
    const requestSensor = body.sensorData && typeof body.sensorData === "object"
        ? body.sensorData
        : null;

    const normalizedSensor = normalizeSensorPayload(
        requestSensor || sensorSnapshot?.raw || {}
    );

    const predictionInput = {
        temperature_c: toNumber(
            requestInput.temperature_c ?? normalizedSensor.temperature_c
        ),
        humidity_percent: toNumber(
            requestInput.humidity_percent ?? normalizedSensor.humidity_percent
        ),
        soil_moisture_percent: toNumber(
            requestInput.soil_moisture_percent ?? normalizedSensor.soil_moisture_percent
        ),
        ldr_value: toNumber(
            requestInput.ldr_value ?? normalizedSensor.ldr_raw
        ),
        crop_type: typeof requestInput.crop_type === "string"
            ? requestInput.crop_type.trim()
            : ""
    };

    const missingFields = REQUIRED_PREDICTION_FIELDS.filter((field) => {
        const value = predictionInput[field];
        return value === null || value === "";
    });

    return { predictionInput, missingFields, normalizedSensor };
}

function runPrediction(input) {
    return new Promise((resolve, reject) => {
        const child = spawn(PYTHON_COMMAND, [PREDICTION_SCRIPT], {
            cwd: __dirname,
            stdio: ["pipe", "pipe", "pipe"]
        });

        let stdout = "";
        let stderr = "";

        child.stdout.on("data", (chunk) => {
            stdout += chunk.toString();
        });

        child.stderr.on("data", (chunk) => {
            stderr += chunk.toString();
        });

        child.on("error", (error) => {
            reject(error);
        });

        child.on("close", (code) => {
            if (code !== 0) {
                reject(
                    new Error(
                        stderr.trim() || `Prediction script exited with code ${code}`
                    )
                );
                return;
            }

            try {
                resolve(JSON.parse(stdout));
            } catch (error) {
                reject(
                    new Error(
                        `Prediction script returned invalid JSON: ${stdout || error.message}`
                    )
                );
            }
        });

        child.stdin.write(JSON.stringify(input));
        child.stdin.end();
    });
}

// Routes
app.get("/", (req, res) => {
    res.json({
        service: "Sky2Soil Backend",
        status: "running",
        endpoints: [
            "GET /api/model/schema",
            "GET /api/sensor/latest",
            "POST /api/sensor",
            "GET /api/prediction/latest",
            "POST /api/predict",
            "GET /api/weather/forecast",
            "GET /api/weather/alerts",
            "POST /api/assistant/chat"
        ]
    });
});

app.get("/api/model/schema", (req, res) => {
    res.json({
        requiredFields: REQUIRED_PREDICTION_FIELDS,
        cropOptions: CROP_OPTIONS,
        defaults: FORM_DEFAULTS
    });
});

app.get("/api/sensor/latest", (req, res) => {
    res.json({
        status: latestSensorReading ? "ok" : "empty",
        data: latestSensorReading
    });
});

app.post("/api/sensor", (req, res) => {
    const normalized = normalizeSensorPayload(req.body);

    latestSensorReading = {
        raw: req.body,
        normalized,
        receivedAt: new Date().toISOString()
    };

    console.log("========== Sensor Data ==========");
    console.log(latestSensorReading);
    console.log("=================================");

    res.status(200).json({
        status: "received",
        message: "Sensor data received successfully",
        data: latestSensorReading
    });
});

app.get("/api/prediction/latest", (req, res) => {
    res.json({
        status: latestPrediction ? "ok" : "empty",
        data: latestPrediction
    });
});

app.post("/api/predict", async (req, res) => {
    const { predictionInput, missingFields, normalizedSensor } = buildPredictionInput(
        req.body,
        latestSensorReading
    );

    if (missingFields.length > 0) {
        res.status(400).json({
            status: "error",
            message: "Missing required prediction fields.",
            missingFields
        });
        return;
    }

    try {
        const predictionResult = await runPrediction(predictionInput);

        latestPrediction = {
            ...predictionResult,
            input: predictionInput,
            sensorSnapshot: normalizedSensor,
            predictedAt: new Date().toISOString()
        };

        res.json({
            status: "ok",
            data: latestPrediction
        });
    } catch (error) {
        res.status(500).json({
            status: "error",
            message: "Prediction failed.",
            detail: error.message
        });
    }
});

// Secure Weather Forecast Endpoint
app.get("/api/weather/forecast", async (req, res) => {
    if (!WEATHER_API_KEY || WEATHER_API_KEY === "YOUR_KEY_HERE" || WEATHER_API_KEY.trim() === "") {
        return res.json(getMockBengaluruForecast());
    }

    try {
        const data = await fetchJson(`https://api.weatherapi.com/v1/forecast.json?key=${WEATHER_API_KEY}&q=Bengaluru&days=7&aqi=no&alerts=yes`);

        const list = data.forecast.forecastday.map(day => {
            const dateObj = new Date(day.date);
            const dayName = dateObj.toLocaleDateString("en-IN", { weekday: "long" });
            const dateStr = dateObj.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
            return {
                date: `${dayName}, ${dateStr}`,
                temp_max: day.day.maxtemp_c,
                temp_min: day.day.mintemp_c,
                humidity: day.day.avghumidity,
                condition: day.day.condition.text,
                icon: day.day.condition.icon
            };
        });

        res.json({
            forecast: list,
            alerts: data.alerts?.alert || []
        });
    } catch (error) {
        console.warn("Failed to fetch live weather forecast, returning mock:", error.message);
        res.json(getMockBengaluruForecast());
    }
});

// Secure Coastal Alerts Endpoint
app.get("/api/weather/alerts", async (req, res) => {
    if (!WEATHER_API_KEY || WEATHER_API_KEY === "YOUR_KEY_HERE" || WEATHER_API_KEY.trim() === "") {
        return res.json([]);
    }

    const cities = ["Chennai", "Mangaluru"];
    const alertsList = [];

    for (const city of cities) {
        try {
            const data = await fetchJson(`https://api.weatherapi.com/v1/forecast.json?key=${WEATHER_API_KEY}&q=${city}&days=1&aqi=no&alerts=yes`);
            const alerts = data.alerts?.alert || [];
            alerts.forEach(alert => {
                alertsList.push({
                    city,
                    headline: alert.headline || alert.event,
                    desc: alert.desc || alert.instruction,
                    severity: alert.severity || "Warning"
                });
            });
        } catch (e) {
            console.warn(`Failed to fetch alerts for ${city}:`, e.message);
        }
    }

    res.json(alertsList);
});

// Context-Aware Gemini AI Assistant Endpoint
app.post("/api/assistant/chat", async (req, res) => {
    const userQuery = req.body.message || "";
    if (!userQuery.trim()) {
        return res.status(400).json({ error: "Empty query" });
    }

    if (!GEMINI_API_KEY || GEMINI_API_KEY === "YOUR_GEMINI_KEY_HERE" || GEMINI_API_KEY.trim() === "") {
        return res.status(400).json({ error: "Gemini API key is not configured on the backend." });
    }

    // 1. Extract latest sensor values
    let temp = 29.0, hum = 68.0, moisture = 54.0, light = 50.0, rain = "Dry";
    if (latestSensorReading && latestSensorReading.normalized) {
        const norm = latestSensorReading.normalized;
        temp = norm.temperature_c ?? temp;
        hum = norm.humidity_percent ?? hum;
        moisture = norm.soil_moisture_percent ?? moisture;
        light = norm.light_percent ?? light;
        rain = norm.rain_status ?? rain;
    }

    // 2. Build system prompt
    const systemPrompt = `You are "Kisan Saathi" (Farmer's Companion), a helpful agricultural assistant for the SkyToSoil platform.
The user is speaking or typing a query to you.
Here is the real-time sensor data from the farmer's field:
- Temperature: ${temp.toFixed(1)}°C
- Humidity: ${hum.toFixed(0)}%
- Soil Moisture: ${moisture.toFixed(0)}%
- Light Intensity: ${light.toFixed(0)}%
- Rain Status: ${rain}

Provide a concise, practical agricultural response to the user's question, incorporating the live field conditions if relevant. Keep it short (2-3 sentences max) so it can be easily read out loud by text-to-speech. Answer in the same language as the user's query (English, Hindi, or Kannada).`;

    // 3. Construct Gemini API request payload
    const requestData = JSON.stringify({
        contents: [
            {
                parts: [
                    { text: `${systemPrompt}\n\nUser Question: "${userQuery}"` }
                ]
            }
        ]
    });

    // 4. Send secure HTTPS request to Google's Gemini API
    const options = {
        hostname: "generativelanguage.googleapis.com",
        port: 443,
        path: `/v1beta/models/gemini-3.6-flash:generateContent?key=${GEMINI_API_KEY}`,
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(requestData)
        }
    };

    const apiReq = https.request(options, (apiRes) => {
        let responseData = "";
        apiRes.on("data", (chunk) => {
            responseData += chunk;
        });
        apiRes.on("end", () => {
            if (apiRes.statusCode >= 200 && apiRes.statusCode < 300) {
                try {
                    const parsed = JSON.parse(responseData);
                    const replyText = parsed.candidates?.[0]?.content?.parts?.[0]?.text || "I'm sorry, I couldn't generate a response.";
                    res.json({ reply: replyText.trim() });
                } catch (e) {
                    res.status(500).json({ error: "Failed to parse Gemini response.", detail: e.message });
                }
            } else {
                res.status(apiRes.statusCode).json({ error: "Gemini API request failed.", detail: responseData });
            }
        });
    });

    apiReq.on("error", (err) => {
        res.status(500).json({ error: "HTTPS request connection failed.", detail: err.message });
    });

    apiReq.write(requestData);
    apiReq.end();
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
