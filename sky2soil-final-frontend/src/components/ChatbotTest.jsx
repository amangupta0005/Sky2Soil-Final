// ChatbotTest.jsx
// DEV-ONLY: Offline chatbot test page with mock sensor data
// Access: navigate to "test-chatbot" in the app, or temporarily mount from App.jsx
// Remove before production deployment

import { useState } from "react";
import { processVoiceInput } from "../aiEngine";

// ─────────────────────────────────────────────────────────────────────────────
// Mock sensor scenarios — edit freely to test different field conditions
// ─────────────────────────────────────────────────────────────────────────────
const MOCK_SCENARIOS = {
  "🌵 Dry Field (needs irrigation)": {
    latestSensor: {
      normalized: {
        temperature_c: 36.5,
        humidity_percent: 32,
        soil_moisture_percent: 28,
        ldr_raw: 3200,
        light_percent: 78,
        light_status: "Bright",
        rain_status: "Dry"
      }
    },
    sensorHistory: [
      { normalized: { temperature_c: 34.0, humidity_percent: 38, soil_moisture_percent: 42 } },
      { normalized: { temperature_c: 35.2, humidity_percent: 35, soil_moisture_percent: 35 } }
    ],
    latestPrediction: { predicted_yield_ton_per_hectare: 2.1 }
  },
  "✅ Healthy Field (good conditions)": {
    latestSensor: {
      normalized: {
        temperature_c: 27.0,
        humidity_percent: 68,
        soil_moisture_percent: 58,
        ldr_raw: 2400,
        light_percent: 59,
        light_status: "Medium",
        rain_status: "Dry"
      }
    },
    sensorHistory: [
      { normalized: { temperature_c: 26.0, humidity_percent: 65, soil_moisture_percent: 55 } },
      { normalized: { temperature_c: 27.5, humidity_percent: 70, soil_moisture_percent: 60 } }
    ],
    latestPrediction: { predicted_yield_ton_per_hectare: 4.8 }
  },
  "🌧 Raining Right Now": {
    latestSensor: {
      normalized: {
        temperature_c: 24.0,
        humidity_percent: 90,
        soil_moisture_percent: 82,
        ldr_raw: 600,
        light_percent: 15,
        light_status: "Low",
        rain_status: "Rain"
      }
    },
    sensorHistory: [
      { normalized: { temperature_c: 28.0, humidity_percent: 72, soil_moisture_percent: 50 } }
    ],
    latestPrediction: null
  },
  "🔥 Heat Stress (very high temp)": {
    latestSensor: {
      normalized: {
        temperature_c: 43.2,
        humidity_percent: 22,
        soil_moisture_percent: 31,
        ldr_raw: 3900,
        light_percent: 95,
        light_status: "Bright",
        rain_status: "Dry"
      }
    },
    sensorHistory: [
      { normalized: { temperature_c: 40.0, humidity_percent: 25, soil_moisture_percent: 40 } }
    ],
    latestPrediction: { predicted_yield_ton_per_hectare: 1.2 }
  },
  "🌊 Waterlogged (too wet)": {
    latestSensor: {
      normalized: {
        temperature_c: 29.0,
        humidity_percent: 88,
        soil_moisture_percent: 91,
        ldr_raw: 1100,
        light_percent: 27,
        light_status: "Low",
        rain_status: "Rain"
      }
    },
    sensorHistory: [
      { normalized: { temperature_c: 28.0, humidity_percent: 85, soil_moisture_percent: 85 } }
    ],
    latestPrediction: { predicted_yield_ton_per_hectare: 1.8 }
  }
};

// Pre-built test queries to try out
const SAMPLE_QUERIES = [
  // Sensor-based
  { label: "Irrigation (normal)", q: "Should I irrigate today?" },
  { label: "Irrigation (typo)", q: "shoud i irigat?" },
  { label: "Temperature", q: "How hot is it right now?" },
  { label: "Humidity", q: "What is the nami level?" },
  { label: "Soil moisture", q: "Check mitti ki nami" },
  { label: "Rain?", q: "Is it raining?" },
  { label: "Farm health", q: "How is my farm doing overall?" },
  { label: "Yield low", q: "Yield kam ho rahi hai" },
  { label: "Light level", q: "How bright is it today?" },
  // Crop queries
  { label: "Wheat harvest (correct)", q: "When to harvest wheat?" },
  { label: "Wheat harvest (typo katna)", q: "gehun katna kab kare?" },
  { label: "Wheat harvest (typo kaatna)", q: "gehun kaatna kab?" },
  { label: "Maize water", q: "How much paani for maize?" },
  { label: "Rice yellowing", q: "Rice ke patte peele ho rahe hain" },
  { label: "Bajra season", q: "Bajra ki buwai kab karein?" },
  { label: "Soybean wilt", q: "Soya murajna kyun?" },
  // FAQ fuzzy
  { label: "Best time irrigate", q: "Best time to give paani" },
  { label: "Drip irrigation", q: "What is drip irigasion?" },
  { label: "Crop rotation", q: "Fasal chakkar kaise karein?" },
  { label: "Fertilizer timing", q: "Kab dalen urea khad?" },
  // Language switching
  { label: "Kannada harvest", q: "ಗೋಧಿ ಕಟಾವು ಯಾವಾಗ?" },
  { label: "Greeting", q: "Namaste" },
  { label: "Unknown (fallback)", q: "xyz blah unknown stuff 12345" }
];

const LANGUAGES = [
  { code: "en-US", label: "English" },
  { code: "hi-IN", label: "Hindi" },
  { code: "kn-IN", label: "Kannada" }
];

export default function ChatbotTest() {
  const [selectedScenario, setSelectedScenario] = useState("✅ Healthy Field (good conditions)");
  const [language, setLanguage]                 = useState("en-US");
  const [query, setQuery]                       = useState("");
  const [results, setResults]                   = useState([]);

  const appData = MOCK_SCENARIOS[selectedScenario];

  function runQuery(q) {
    const text = q || query;
    if (!text.trim()) return;
    const response = processVoiceInput(text.trim(), appData, language);
    setResults(prev => [
      { q: text, response, scenario: selectedScenario, lang: language, ts: new Date().toLocaleTimeString() },
      ...prev
    ]);
    setQuery("");
  }

  function runAll() {
    const newResults = SAMPLE_QUERIES.map(({ label, q }) => {
      const response = processVoiceInput(q, appData, language);
      return { q: `[${label}] ${q}`, response, scenario: selectedScenario, lang: language, ts: new Date().toLocaleTimeString() };
    });
    setResults(prev => [...newResults, ...prev]);
  }

  return (
    <div style={{ fontFamily: "monospace", padding: "20px", maxWidth: "900px", margin: "0 auto", background: "#0f172a", color: "#e2e8f0", minHeight: "100vh" }}>
      <h2 style={{ color: "#4ade80", borderBottom: "1px solid #334155", paddingBottom: "8px" }}>
        🧪 Chatbot Dev Tester — Offline Mode
      </h2>

      {/* Controls row */}
      <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
        <div>
          <label style={{ color: "#94a3b8", fontSize: "12px" }}>SCENARIO</label><br />
          <select
            value={selectedScenario}
            onChange={e => setSelectedScenario(e.target.value)}
            style={{ background: "#1e293b", color: "#e2e8f0", border: "1px solid #475569", padding: "6px 10px", borderRadius: "6px", fontSize: "13px" }}
          >
            {Object.keys(MOCK_SCENARIOS).map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        <div>
          <label style={{ color: "#94a3b8", fontSize: "12px" }}>LANGUAGE</label><br />
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            style={{ background: "#1e293b", color: "#e2e8f0", border: "1px solid #475569", padding: "6px 10px", borderRadius: "6px", fontSize: "13px" }}
          >
            {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
          </select>
        </div>
      </div>

      {/* Mock sensor display */}
      <div style={{ background: "#1e293b", borderRadius: "8px", padding: "12px", marginBottom: "16px", fontSize: "12px", color: "#94a3b8" }}>
        <strong style={{ color: "#38bdf8" }}>📡 Mock Sensor Data:</strong>{" "}
        {Object.entries(appData.latestSensor.normalized).map(([k, v]) => (
          <span key={k} style={{ marginRight: "16px" }}>
            <span style={{ color: "#64748b" }}>{k.replace(/_/g," ")}: </span>
            <span style={{ color: "#fbbf24" }}>{String(v)}</span>
          </span>
        ))}
        {appData.latestPrediction && (
          <span>
            <span style={{ color: "#64748b" }}>yield prediction: </span>
            <span style={{ color: "#fbbf24" }}>{appData.latestPrediction.predicted_yield_ton_per_hectare} T/Ha</span>
          </span>
        )}
      </div>

      {/* Query input */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
        <input
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={e => e.key === "Enter" && runQuery()}
          placeholder='Type a query... e.g. "gehun kaatna kab?" or "Should I irrigate?"'
          style={{ flex: 1, background: "#1e293b", color: "#e2e8f0", border: "1px solid #475569", padding: "8px 12px", borderRadius: "6px", fontSize: "13px" }}
        />
        <button onClick={() => runQuery()}
          style={{ background: "#22c55e", color: "#000", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}>
          Ask
        </button>
        <button onClick={runAll}
          style={{ background: "#3b82f6", color: "#fff", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer" }}>
          Run All Samples
        </button>
        <button onClick={() => setResults([])}
          style={{ background: "#475569", color: "#fff", border: "none", padding: "8px 16px", borderRadius: "6px", cursor: "pointer" }}>
          Clear
        </button>
      </div>

      {/* Sample query buttons */}
      <div style={{ marginBottom: "16px", display: "flex", flexWrap: "wrap", gap: "6px" }}>
        {SAMPLE_QUERIES.map(({ label, q }) => (
          <button key={label} onClick={() => runQuery(q)}
            style={{ background: "#1e293b", color: "#94a3b8", border: "1px solid #334155", padding: "4px 10px", borderRadius: "20px", cursor: "pointer", fontSize: "11px" }}>
            {label}
          </button>
        ))}
      </div>

      {/* Results */}
      <div>
        {results.length === 0 && (
          <p style={{ color: "#475569", textAlign: "center" }}>Type a query or click a sample button above ↑</p>
        )}
        {results.map((r, i) => (
          <div key={i} style={{ background: "#1e293b", borderRadius: "8px", padding: "12px", marginBottom: "10px", borderLeft: "3px solid #22c55e" }}>
            <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>
              [{r.ts}] {r.scenario} · {r.lang}
            </div>
            <div style={{ color: "#fbbf24", marginBottom: "6px", fontSize: "13px" }}>
              ❓ {r.q}
            </div>
            <div style={{ color: "#e2e8f0", fontSize: "13px", lineHeight: "1.6" }}>
              🤖 {r.response}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
