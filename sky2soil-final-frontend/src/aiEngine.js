// aiEngine.js
// Sky2Soil Offline AI Engine v2
// Architecture:
//   Layer 1 — Exact intent detection (greetings, project info)
//   Layer 2 — Sensor-context Q&A (irrigation, temp, humidity, rain, light)
//   Layer 3 — Crop-specific Q&A (per-crop: season, harvest, problems)
//   Layer 4 — Fuzzy FAQ matching using token overlap scoring
//   Layer 5 — Fallback with suggestions
//
// No external dependencies. Runs 100% offline after app load.

import { CROPS, SENSOR_THRESHOLDS, FAQ } from "../data/agricultureKB";

// ─────────────────────────────────────────────────────────────────────────────
// Language detection
// ─────────────────────────────────────────────────────────────────────────────
const hinglishTokens = /\b(kya|kaise|abhi|khet|paani|kitna|kal|hai|ki|aaj|sinchai|tapman|nami|mitti|fasal|barish|khad|subah|shaam|zyada|kam)\b/i;
const kannadaTokens  = /\b(hege|yenu|iga|hola|neeru|eshtu|ninne|ide|ivattu|bele|hoovina|bitta|mannu|male|belaku|ಹೇಗೆ|ಏನು|ಈಗ|ಹೊಲ|ನೀರು|ಎಷ್ಟು|ನಿನ್ನೆ|ಇದೆ|ಇವತ್ತು|ಮಣ್ಣು|ಮಳೆ|ಬೆಳೆ)\b/i;

function detectLang(text, defaultLang = "en") {
  if (kannadaTokens.test(text)) return "kn";
  if (hinglishTokens.test(text)) return "hi";
  return defaultLang;
}

// ─────────────────────────────────────────────────────────────────────────────
// Levenshtein edit-distance  (handles typos & spelling variants)
// e.g. "kaatna" ↔ "katna", "irigasion" ↔ "irrigation", "moysture" ↔ "moisture"
// ─────────────────────────────────────────────────────────────────────────────
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  // Bail out early for large length differences — not a match anyway
  if (Math.abs(m - n) > 4) return Math.max(m, n);
  const prev = Array.from({ length: n + 1 }, (_, j) => j);
  const curr = new Array(n + 1);
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      curr[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1]
        : 1 + Math.min(prev[j], curr[j - 1], prev[j - 1]);
    }
    prev.splice(0, prev.length, ...curr);
  }
  return prev[n];
}

/**
 * Dynamic edit-distance threshold based on word length:
 *   ≤3 chars  → exact match only (avoids false positives on short words)
 *   4–5 chars → 1 edit allowed   (katna ↔ kaatna)
 *   6–8 chars → 2 edits allowed  (irigat ↔ irrigat)
 *   9+ chars  → 3 edits allowed  (irrigation ↔ irigasion)
 */
function editThreshold(len) {
  if (len <= 3) return 0;
  if (len <= 5) return 1;
  if (len <= 8) return 2;
  return 3;
}

/**
 * Returns true if token and keyword are close enough to be considered a match.
 * Checks: exact, substring containment, then edit-distance.
 */
function isFuzzyMatch(token, keyword) {
  if (!token || !keyword) return false;
  if (token === keyword) return true;
  // Substring match (one contains the other)
  if (token.includes(keyword) || keyword.includes(token)) return true;
  // Edit-distance match — use the shorter word's length for threshold
  const threshold = editThreshold(Math.min(token.length, keyword.length));
  if (threshold === 0) return false;
  return levenshtein(token, keyword) <= threshold;
}

// ─────────────────────────────────────────────────────────────────────────────
// Fuzzy token overlap scorer — now uses isFuzzyMatch instead of includes
// Returns 0.0–1.0: fraction of keywords matched (fuzzy) in user tokens
// ─────────────────────────────────────────────────────────────────────────────
function scoreMatch(userTokens, keywords) {
  if (!keywords || keywords.length === 0) return 0;
  const hits = keywords.filter(k =>
    userTokens.some(t => isFuzzyMatch(t, k))
  );
  return hits.length / keywords.length;
}

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f\u0c80-\u0cff\s]/g, " ")
    .split(/\s+/)
    .filter(t => t.length > 1);
}

// ─────────────────────────────────────────────────────────────────────────────
// Localization helpers
// ─────────────────────────────────────────────────────────────────────────────
function pick(obj, lang) {
  // obj can be { en, hi, kn } or { en_US, hi_IN, kn_IN }
  if (!obj) return "";
  return obj[lang] || obj["en"] || obj["en_US"] || "";
}

function fillTemplate(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined ? vars[key] : `{${key}}`
  );
}

const rand = arr => arr[Math.floor(Math.random() * arr.length)];

// ─────────────────────────────────────────────────────────────────────────────
// Localized static responses
// ─────────────────────────────────────────────────────────────────────────────
const STRINGS = {
  greeting: {
    en: ["Hello! I am your Farmer's Companion. Ask me about your crop, soil, irrigation, or current field conditions.", "Hi there! I'm here to help with your farm. You can ask about temperature, soil moisture, irrigation, or any crop."],
    hi: ["Namaste! Main aapka Kisan Saathi hoon. Khet, mitti, sinchai ya fasal ke baare mein poochein.", "Namaste! Fasal, mitti, paani ya mausam ke baare mein kuch bhi poochein."],
    kn: ["ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ರೈತ ಮಿತ್ರ. ಹೊಲ, ಮಣ್ಣು, ನೀರಾವರಿ ಅಥವಾ ಬೆಳೆಯ ಬಗ್ಗೆ ಕೇಳಿ.", "ಹಲೋ! ನಿಮ್ಮ ಕೃಷಿ ಪ್ರಶ್ನೆಗಳಿಗೆ ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ."]
  },
  no_sensor: {
    en: "I don't have live sensor data right now. Please check that the ESP32 is connected and sending data.",
    hi: "Abhi live sensor data nahi mil raha. Kripya ESP32 connection check karein.",
    kn: "ಈಗ ಲೈವ್ ಸೆನ್ಸರ್ ಡೇಟಾ ಸಿಕ್ಕಿಲ್ಲ. ESP32 ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ."
  },
  no_history: {
    en: "I don't have enough historical data to compare right now.",
    hi: "Abhi pichla data uplabdh nahi hai.",
    kn: "ಹಳೆಯ ಡೇಟಾ ಇನ್ನೂ ಲಭ್ಯವಿಲ್ಲ."
  },
  fallback: {
    en: "I'm not sure about that. You can ask me about: irrigation timing, soil moisture, temperature, crop advice (Maize, Rice, Wheat, Groundnut, Bajra, Chickpea, Cotton, Sugarcane, Soybean, Jowar), fertilizer, pests, or what Sky2Soil does.",
    hi: "Main samajh nahi paya. Aap pooch sakte hain: sinchai ka samay, mitti ki nami, tapman, kisi bhi fasal ki salah (Makka, Chawal, Gehun, Moongphali, Bajra, Chana, Kapas, Ganna, Soya, Jowar), khad ya keede.",
    kn: "ನನಗೆ ಅರ್ಥ ಆಗಿಲ್ಲ. ನೀರಾವರಿ ಸಮಯ, ಮಣ್ಣಿನ ತೇವಾಂಶ, ತಾಪಮಾನ, ಯಾವುದೇ ಬೆಳೆಯ ಸಲಹೆ, ಗೊಬ್ಬರ ಅಥವಾ ಕೀಟ ನಿಯಂತ್ರಣದ ಬಗ್ಗೆ ಕೇಳಿ."
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// Layer 1 — Greetings and identity
// ─────────────────────────────────────────────────────────────────────────────
const greetingRx = /\b(hello|hi|hey|namaste|namaskara|who are you|how are you|ನಮಸ್ಕಾರ|ಹಲೋ|ಹೇಗಿದ್ದೀರಾ)\b/i;

function handleGreeting(lang) {
  return rand(STRINGS.greeting[lang] || STRINGS.greeting.en);
}

// ─────────────────────────────────────────────────────────────────────────────
// Layer 2 — Sensor-context handlers
// ─────────────────────────────────────────────────────────────────────────────
const INTENT_RX = {
  irrigate:     /\b(irrigat|water|paani|sinchai|neeru|neeravari|ನೀರಾವರಿ|should i water|should i irrigate|paani dena|neeru hakali)\b/i,
  temperature:  /\b(temperature|temp|tapman|garmi|thand|taapmaan|sheke|ತಾಪಮಾನ|ಸೆಕೆ|how hot|how cold)\b/i,
  humidity:     /\b(humidity|nami|umash|moisture in air|thevamsa|ಆರ್ದ್ರತೆ|ತೇವಾಂಶ|air moisture)\b/i,
  soil_moisture:/\b(soil moisture|soil|mitti|mitti ki nami|mannina|ಮಣ್ಣಿನ|ಮಣ್ಣು|ground moisture|earth moisture)\b/i,
  rain:         /\b(rain|barish|baarish|raining|male|ಮಳೆ|is it raining|rainfall)\b/i,
  light:        /\b(light|sunlight|dhoop|roshni|belaku|ldr|ಬೆಳಕು|ಬಿಸಿಲು|lux|brightness)\b/i,
  farm_health:  /\b(farm health|health score|khet kaisa|hola hege|ಹೊಲ ಹೇಗಿದೆ|overall|status)\b/i,
  yield_low:    /\b(yield low|low yield|kam paadavaar|ilaveri kam|fasalu kam|poor harvest|ಇಳುವರಿ ಕಡಿಮೆ)\b/i,
  historical:   /\b(yesterday|kal|past|pichle|ninne|hindina|ನಿನ್ನೆ|ಹಿಂದಿನ|last|compare)\b/i
};

function getSensorLevel(sensor) {
  const m = sensor.soil_moisture_percent ?? 54;
  const t = sensor.temperature_c ?? 29;
  const h = sensor.humidity_percent ?? 68;

  const moistureLevel =
    m < 30 ? "critical_low" : m < 45 ? "low" : m < 75 ? "optimal" : "high";
  const tempLevel =
    t < 15 ? "very_low" : t <= 35 ? "optimal" : t <= 40 ? "high" : "very_high";
  const humLevel =
    h < 40 ? "low" : h <= 80 ? "optimal" : "high";

  return { moistureLevel, tempLevel, humLevel };
}

function handleIrrigate(sensor, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const m = sensor.soil_moisture_percent ?? 54;
  const rain = sensor.rain_status;
  const t = sensor.temperature_c ?? 29;

  if (rain === "Rain") {
    return {
      en: `It is currently raining (rain sensor active). Do NOT irrigate now. Wait 2–3 days and check soil moisture (currently ${m.toFixed(0)}%) before your next irrigation cycle.`,
      hi: `Abhi barish ho rahi hai. Paani mat dijiye. 2–3 din baad mitti check karein (abhi ${m.toFixed(0)}% nami hai).`,
      kn: `ಈಗ ಮಳೆ ಬರುತ್ತಿದೆ. ನೀರಾವರಿ ಮಾಡಬೇಡಿ. 2–3 ದಿನ ನಂತರ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ (ಈಗ ${m.toFixed(0)}%).`
    }[lang] || `It is raining right now. Skip irrigation and check soil moisture (currently ${m.toFixed(0)}%) after 2–3 days.`;
  }

  if (m < 35) {
    return {
      en: `Soil moisture is critically low at ${m.toFixed(0)}%. Start irrigation immediately. ${t > 35 ? "Since temperature is high at " + t.toFixed(1) + "°C, irrigate in the evening, not midday." : "Irrigate in the early morning or evening for best results."}`,
      hi: `Mitti ki nami bahut kam hai — sirf ${m.toFixed(0)}%. Abhi irigasion shuru karein. ${t > 35 ? "Tapman " + t.toFixed(1) + "°C hai isliye shaam ko karein, dopahar mein nahi." : "Subah ya shaam karein."}`,
      kn: `ಮಣ್ಣಿನ ತೇವಾಂಶ ತುಂಬಾ ಕಡಿಮೆ — ${m.toFixed(0)}%. ಈಗಲೇ ನೀರಾವರಿ ಮಾಡಿ. ${t > 35 ? "ತಾಪಮಾನ " + t.toFixed(1) + "°C ಇರುವ ಕಾರಣ ಸಂಜೆ ನೀರಾವರಿ ಮಾಡಿ." : "ಬೆಳಿಗ್ಗೆ ಅಥವಾ ಸಂಜೆ ಮಾಡಿ."}`
    }[lang];
  }
  if (m < 50) {
    return {
      en: `Soil moisture is at ${m.toFixed(0)}% — a bit low. Plan irrigation within the next few hours, preferably ${t > 32 ? "this evening" : "early morning"}.`,
      hi: `Mitti ki nami ${m.toFixed(0)}% hai — thodi kam. Aaj ${t > 32 ? "shaam ko" : "subah"} sinchai karein.`,
      kn: `ತೇವಾಂಶ ${m.toFixed(0)}% — ಸ್ವಲ್ಪ ಕಡಿಮೆ. ಇಂದು ${t > 32 ? "ಸಂಜೆ" : "ಬೆಳಿಗ್ಗೆ"} ನೀರಾವರಿ ಮಾಡಿ.`
    }[lang];
  }
  if (m > 75) {
    return {
      en: `Soil moisture is high at ${m.toFixed(0)}%. Do NOT irrigate — the soil is already wet. Check your drainage if it stays this high.`,
      hi: `Mitti mein ${m.toFixed(0)}% nami hai — zyada hai. Paani mat dijiye. Agar yahi rehta hai toh drainage check karein.`,
      kn: `ತೇವಾಂಶ ${m.toFixed(0)}% — ತುಂಬಾ ಜಾಸ್ತಿ. ನೀರಾವರಿ ಮಾಡಬೇಡಿ. ಚರಂಡಿ ಪರಿಶೀಲಿಸಿ.`
    }[lang];
  }
  return {
    en: `Soil moisture is at ${m.toFixed(0)}% — within the comfortable range. No irrigation needed right now. Monitor again in 12–24 hours.`,
    hi: `Mitti ki nami ${m.toFixed(0)}% hai — theek hai. Abhi sinchai ki zaroorat nahi. 12–24 ghante baad dobara check karein.`,
    kn: `ತೇವಾಂಶ ${m.toFixed(0)}% — ಸರಿಯಾದ ಮಟ್ಟದಲ್ಲಿದೆ. ನೀರಾವರಿ ಅಗತ್ಯವಿಲ್ಲ. 12–24 ಗಂಟೆ ನಂತರ ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ.`
  }[lang];
}

function handleTemperature(sensor, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const t = sensor.temperature_c ?? 29;
  if (t < 15) return { en: `Current temperature is ${t.toFixed(1)}°C — quite cold. Risk of cold stress for most crops. Avoid morning irrigation.`, hi: `Abhi ${t.toFixed(1)}°C tapman hai — bahut thanda. Subah irigasion mat karein.`, kn: `ಈಗ ${t.toFixed(1)}°C — ತುಂಬಾ ತಣ್ಣಗಿದೆ. ಬೆಳಿಗ್ಗೆ ನೀರಾವರಿ ಮಾಡಬೇಡಿ.` }[lang];
  if (t <= 35) return { en: `Current temperature is ${t.toFixed(1)}°C — comfortable for most crops.`, hi: `Abhi tapman ${t.toFixed(1)}°C hai — theek hai.`, kn: `ಈಗ ತಾಪಮಾನ ${t.toFixed(1)}°C — ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿದೆ.` }[lang];
  if (t <= 40) return { en: `Temperature is high at ${t.toFixed(1)}°C. Irrigate in the evening, not midday. Watch for heat stress signs like wilting leaves.`, hi: `Tapman ${t.toFixed(1)}°C — zyada hai. Shaam ko sinchai karein, dopahar mein nahi. Patte murjhana dekhtein rahein.`, kn: `ತಾಪಮಾನ ${t.toFixed(1)}°C — ಜಾಸ್ತಿ. ಸಂಜೆ ನೀರಾವರಿ ಮಾಡಿ, ಮಧ್ಯಾಹ್ನ ಬೇಡ.` }[lang];
  return { en: `Temperature is critically high at ${t.toFixed(1)}°C. Severe heat stress risk. Use shade nets if possible and irrigate in small amounts frequently.`, hi: `Tapman ${t.toFixed(1)}°C — bahut zyada! Shade net lagayein aur thoda thoda paani dete rahein.`, kn: `ತಾಪಮಾನ ${t.toFixed(1)}°C — ಅತ್ಯಧಿಕ! ನೆರಳು ಪರದೆ ಬಳಸಿ ಮತ್ತು ಸ್ವಲ್ಪ ಸ್ವಲ್ಪ ನೀರಾವರಿ ಮಾಡಿ.` }[lang];
}

function handleHumidity(sensor, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const h = sensor.humidity_percent ?? 68;
  if (h < 40) return { en: `Humidity is low at ${h.toFixed(0)}%. Crops may lose water faster through leaves. Keep soil moisture slightly higher than usual.`, hi: `Nami ${h.toFixed(0)}% kam hai. Fasal jaldi paani kho sakti hai. Mitti nami thodi zyada rakhein.`, kn: `ಆರ್ದ್ರತೆ ${h.toFixed(0)}% ಕಡಿಮೆ. ಮಣ್ಣಿನ ತೇವಾಂಶ ಸ್ವಲ್ಪ ಜಾಸ್ತಿ ಮಟ್ಟದಲ್ಲಿ ಇಡಿ.` }[lang];
  if (h <= 80) return { en: `Humidity is at ${h.toFixed(0)}% — comfortable for most crops.`, hi: `Nami ${h.toFixed(0)}% — theek hai.`, kn: `ಆರ್ದ್ರತೆ ${h.toFixed(0)}% — ಸರಿಯಾದ ಮಟ್ಟದಲ್ಲಿದೆ.` }[lang];
  return { en: `Humidity is high at ${h.toFixed(0)}%. Risk of fungal diseases. Avoid overhead irrigation. Ensure good air circulation in the field.`, hi: `Nami ${h.toFixed(0)}% zyada hai. Fungal bimari ka khatara. Upar se sinchai na karein. Hawa aane dijiye.`, kn: `ಆರ್ದ್ರತೆ ${h.toFixed(0)}% ಜಾಸ್ತಿ. ಶಿಲೀಂಧ್ರ ರೋಗ ಅಪಾಯ. ಗಾಳಿ ಆಡಲು ಬಿಡಿ.` }[lang];
}

function handleSoilMoisture(sensor, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const m = sensor.soil_moisture_percent ?? 54;
  const level =
    m < 30 ? "critical_low" : m < 45 ? "low" : m < 75 ? "optimal" : "high";
  const tpl = SENSOR_THRESHOLDS.soil_moisture[level];
  const key = `advice_${lang}` in tpl ? `advice_${lang}` : "advice_en";
  return fillTemplate(tpl[key], { value: m.toFixed(0), threshold: 45 });
}

function handleRain(sensor, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const isRain = sensor.rain_status === "Rain";
  if (isRain) return {
    en: "Yes, it is raining right now (rain sensor active). Pause manual irrigation and check field drainage after the rain.",
    hi: "Haan, abhi barish ho rahi hai. Manual sinchai band karein aur barish ke baad drainage check karein.",
    kn: "ಹೌದು, ಈಗ ಮಳೆ ಬರುತ್ತಿದೆ. ಕೈಯಾರೆ ನೀರಾವರಿ ನಿಲ್ಲಿಸಿ. ಮಳೆ ನಂತರ ಚರಂಡಿ ಪರಿಶೀಲಿಸಿ."
  }[lang];
  return {
    en: "No, it is not raining right now. The rain sensor shows dry conditions.",
    hi: "Nahi, abhi barish nahi ho rahi. Rain sensor sukha dikha raha hai.",
    kn: "ಇಲ್ಲ, ಈಗ ಮಳೆ ಇಲ್ಲ. ರೇನ್ ಸೆನ್ಸರ್ ಒಣ ಸ್ಥಿತಿ ತೋರಿಸುತ್ತಿದೆ."
  }[lang];
}

function handleLight(sensor, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const ldrRaw = sensor.ldr_raw ?? 500;
  const ldrPct = sensor.light_percent ?? Math.round((ldrRaw / 4095) * 100);
  const status = sensor.light_status || (ldrPct > 70 ? "Bright" : ldrPct > 30 ? "Medium" : "Low");
  return {
    en: `Current light intensity is ${ldrPct}% (LDR raw: ${ldrRaw}) — ${status}. Most crops need 6–8 hours of direct sunlight per day.`,
    hi: `Abhi roshni ${ldrPct}% hai (LDR raw: ${ldrRaw}) — ${status}. Zyada faslein roz 6–8 ghante ki seedhi dhoop chahti hain.`,
    kn: `ಈಗ ಬೆಳಕಿನ ಮಟ್ಟ ${ldrPct}% (LDR raw: ${ldrRaw}) — ${status}. ಹೆಚ್ಚಿನ ಬೆಳೆಗಳಿಗೆ ದಿನಕ್ಕೆ 6–8 ಗಂಟೆ ನೇರ ಸೂರ್ಯ ಬೆಳಕು ಬೇಕು.`
  }[lang];
}

function handleFarmHealth(sensor, prediction, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const m = sensor.soil_moisture_percent ?? 54;
  const t = sensor.temperature_c ?? 29;
  const rain = sensor.rain_status;
  const yld = prediction?.predicted_yield_ton_per_hectare;

  const issues = [];
  if (t > 35) issues.push({ en: "high temperature", hi: "zyada tapman", kn: "ಅಧಿಕ ತಾಪಮಾನ" });
  if (m < 45) issues.push({ en: "low soil moisture", hi: "kam mitti nami", kn: "ಕಡಿಮೆ ಮಣ್ಣಿನ ತೇವಾಂಶ" });

  const issueStr = issues.length
    ? { en: `Issues detected: ${issues.map(i => i.en).join(", ")}.`, hi: `Samasya: ${issues.map(i => i.hi).join(", ")}.`, kn: `ಸಮಸ್ಯೆಗಳು: ${issues.map(i => i.kn).join(", ")}.` }[lang]
    : { en: "All parameters are within comfortable ranges.", hi: "Sab theek hai.", kn: "ಎಲ್ಲ ಅಳತೆಗಳು ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿವೆ." }[lang];

  const yldStr = yld
    ? { en: ` Latest yield prediction: ${yld.toFixed(2)} Ton/Ha.`, hi: ` Paadavaar anumaan: ${yld.toFixed(2)} Ton/Ha.`, kn: ` ಇಳುವರಿ ಅಂದಾಜು: ${yld.toFixed(2)} ಟನ್/ಹೆ.` }[lang]
    : "";

  return {
    en: `Field summary — Temp: ${t.toFixed(1)}°C, Soil Moisture: ${m.toFixed(0)}%, Rain: ${rain || "Dry"}. ${issueStr}${yldStr}`,
    hi: `Khet ki sthiti — Tapman: ${t.toFixed(1)}°C, Mitti: ${m.toFixed(0)}%, Barish: ${rain || "Sukha"}. ${issueStr}${yldStr}`,
    kn: `ಹೊಲದ ಸ್ಥಿತಿ — ತಾಪ: ${t.toFixed(1)}°C, ಮಣ್ಣು: ${m.toFixed(0)}%, ಮಳೆ: ${rain || "ಒಣ"}. ${issueStr}${yldStr}`
  }[lang];
}

function handleYieldLow(sensor, prediction, lang) {
  if (!sensor) return STRINGS.no_sensor[lang] || STRINGS.no_sensor.en;
  const parts = [];
  const m = sensor.soil_moisture_percent ?? 54;
  const t = sensor.temperature_c ?? 29;
  const yld = prediction?.predicted_yield_ton_per_hectare;

  if (lang === "hi") {
    parts.push("Yield kam hone ke sambhavit karan:");
    if (m < 35) parts.push("• Mitti bahut sookhi hai — turant sinchai karein.");
    if (t > 35) parts.push("• Tapman zyada hai — fasal stress mein hai.");
    if (yld) parts.push(`• ML model ka anumaan: ${yld.toFixed(2)} Ton/Ha.`);
    parts.push("• Nitrogen khad sahi samay par laga rahe hain?");
  } else if (lang === "kn") {
    parts.push("ಕಡಿಮೆ ಇಳುವರಿಗೆ ಸಂಭಾವ್ಯ ಕಾರಣಗಳು:");
    if (m < 35) parts.push("• ಮಣ್ಣು ತುಂಬಾ ಒಣ — ತಕ್ಷಣ ನೀರಾವರಿ ಮಾಡಿ.");
    if (t > 35) parts.push("• ತಾಪಮಾನ ಜಾಸ್ತಿ — ಬೆಳೆ ಒತ್ತಡದಲ್ಲಿದೆ.");
    if (yld) parts.push(`• ML ಮಾದರಿ ಅಂದಾಜು: ${yld.toFixed(2)} ಟನ್/ಹೆ.`);
    parts.push("• ಸಾರಜನಕ ಗೊಬ್ಬರ ಸರಿಯಾದ ಸಮಯದಲ್ಲಿ ಹಾಕಿದ್ದೀರಾ?");
  } else {
    parts.push("Common reasons for low yield:");
    if (m < 35) parts.push(`• Soil moisture is very low at ${m.toFixed(0)}% — irrigate immediately.`);
    if (t > 35) parts.push(`• High temperature (${t.toFixed(1)}°C) is stressing the crop.`);
    if (yld) parts.push(`• Latest ML prediction: ${yld.toFixed(2)} Ton/Ha.`);
    parts.push("• Check if nitrogen fertilizer was applied on schedule.");
    parts.push("• Check for pest or disease signs on leaves and stems.");
  }
  return parts.join(" ");
}

// ─────────────────────────────────────────────────────────────────────────────
// Layer 3 — Crop-specific Q&A
// ─────────────────────────────────────────────────────────────────────────────
function detectCropInText(tokens) {
  for (const [cropName, cropData] of Object.entries(CROPS)) {
    if (cropData.localNames.some(alias =>
      tokens.some(t => isFuzzyMatch(t, alias.toLowerCase()))
    )) {
      return cropName;
    }
  }
  return null;
}

// Regex subtopic patterns — fast path for common spellings
const CROP_SUBTOPIC_RX = {
  season:    /\b(season|sow|sowing|plant|kab lagaen|kab bote|buwai|bithanige)\b/i,
  harvest:   /\b(harvest|kab katein|katna|kaatna|kitne din|kab taiyar|kataai|ripening|ಕಟಾವು|ಎಷ್ಟು ದಿನ)\b/i,
  water:     /\b(water need|kitna paani|how much water|water requirement|neerina|ಎಷ್ಟು ನೀರು)\b/i,
  problem:   /\b(yellow|wilt|wilting|spot|disease|pest|problem|murjha|pagala|ಹಳದಿ|ಬಾಡು|ರೋಗ|keede)\b/i
};

// Fuzzy keyword arrays — fallback when regex misses due to spelling variants
const CROP_SUBTOPIC_KEYWORDS = {
  season:  ["season", "sow", "sowing", "plant", "planting", "kab lagaen", "kab bote", "buwai", "buvai", "ugana", "bithanige", "lagaana", "lagana"],
  harvest: ["harvest", "katna", "kaatna", "katai", "kataai", "kab katein", "kab kaatein", "kitne din", "kab taiyar", "taiyar", "ready", "ripen", "ripening", "pakna", "ಕಟಾವು", "ಎಷ್ಟು ದಿನ"],
  water:   ["water", "paani", "paini", "neeru", "neeri", "kitna paani", "water need", "water requirement", "neerina", "irrigation need", "eshtu neeru", "ಎಷ್ಟು ನೀರು"],
  problem: ["yellow", "peela", "pila", "peeli", "wilt", "wilting", "murjhana", "murajna", "murjha", "spot", "spots", "spotting", "disease", "bimari", "bimaari", "pest", "keede", "kide", "samasya", "problem", "ಹಳದಿ", "ಬಾಡು", "ರೋಗ"]
};

/**
 * Detects which subtopic the user is asking about for a crop.
 * Runs regex first (O(1)), then falls back to fuzzy keyword scan.
 */
function detectSubtopic(text, tokens) {
  // Fast path: regex
  for (const [topic, rx] of Object.entries(CROP_SUBTOPIC_RX)) {
    if (rx.test(text)) return topic;
  }
  // Fallback path: fuzzy keyword matching
  let bestTopic = null;
  let bestScore = 0;
  for (const [topic, keywords] of Object.entries(CROP_SUBTOPIC_KEYWORDS)) {
    const score = scoreMatch(tokens, keywords);
    if (score > bestScore) {
      bestScore = score;
      bestTopic = topic;
    }
  }
  // Only accept if at least one keyword matched
  return bestScore > 0 ? bestTopic : null;
}

function handleCropQuery(cropName, text, lang, tokens) {
  const crop = CROPS[cropName];
  if (!crop) return null;

  const subtopic = detectSubtopic(text, tokens);

  if (subtopic === "season") {
    const seasons = Object.entries(crop.season).map(([k, v]) => `${k}: ${v}`).join(", ");
    return {
      en: `${cropName} sowing season — ${seasons}.`,
      hi: `${cropName} ki buwai — ${seasons}.`,
      kn: `${cropName} ಬಿತ್ತನೆ ಕಾಲ — ${seasons}.`
    }[lang];
  }
  if (subtopic === "harvest") {
    return {
      en: `${cropName} is typically harvested ${crop.harvest} after sowing.`,
      hi: `${cropName} ki katai buwai ke ${crop.harvest} baad hoti hai.`,
      kn: `${cropName} ಬಿತ್ತಿದ ನಂತರ ${crop.harvest} ಕ್ಕೆ ಕಟಾವು ಮಾಡಬಹುದು.`
    }[lang];
  }
  if (subtopic === "water") {
    return {
      en: `${cropName} water requirement: ${crop.waterNeed}. Irrigation frequency: ${crop.irrigationFreq}.`,
      hi: `${cropName} ko paani: ${crop.waterNeed}. Sinchai: ${crop.irrigationFreq}.`,
      kn: `${cropName} ನೀರಿನ ಅವಶ್ಯಕತೆ: ${crop.waterNeed}. ನೀರಾವರಿ: ${crop.irrigationFreq}.`
    }[lang];
  }
  if (subtopic === "problem") {
    // Use isFuzzyMatch to detect which specific problem
    const yellowWords = ["yellow", "peela", "pila", "peeli", "haldi", "ಹಳದಿ"];
    const wiltWords   = ["wilt", "wilting", "murjha", "murjhana", "murajna", "droop", "ಬಾಡು"];
    const spotWords   = ["spot", "spots", "spotting", "dag", "dhabb", "ಚುಕ್ಕೆ"];

    const isYellow  = tokens.some(t => yellowWords.some(w => isFuzzyMatch(t, w)));
    const isWilting = tokens.some(t => wiltWords.some(w => isFuzzyMatch(t, w)));
    const isSpot    = tokens.some(t => spotWords.some(w => isFuzzyMatch(t, w)));

    const key = isYellow ? "yellowing" : isWilting ? "wilting" : isSpot ? "spotting" : "stunted";
    const advice = crop.problems[key] || crop.problems.yellowing;
    return {
      en: `${cropName} — ${key} issue: ${advice}`,
      hi: `${cropName} mein ${key === "yellowing" ? "peelapat" : key === "wilting" ? "murjhana" : key}: ${advice}`,
      kn: `${cropName} — ${key === "yellowing" ? "ಹಳದಿ ಎಲೆ" : key === "wilting" ? "ಬಾಡುವಿಕೆ" : key}: ${advice}`
    }[lang];
  }

  // General crop summary
  return {
    en: `${cropName}: Ideal temperature ${crop.idealTemp.min}–${crop.idealTemp.max}°C, soil moisture ${crop.idealMoisture.min}–${crop.idealMoisture.max}%, water need ${crop.waterNeed}. Harvest at ${crop.harvest}.`,
    hi: `${cropName}: Tapman ${crop.idealTemp.min}–${crop.idealTemp.max}°C, mitti nami ${crop.idealMoisture.min}–${crop.idealMoisture.max}%, paani ${crop.waterNeed}. Katai ${crop.harvest} mein.`,
    kn: `${cropName}: ತಾಪ ${crop.idealTemp.min}–${crop.idealTemp.max}°C, ತೇವಾಂಶ ${crop.idealMoisture.min}–${crop.idealMoisture.max}%, ನೀರು ${crop.waterNeed}. ಕಟಾವು ${crop.harvest} ಕ್ಕೆ.`
  }[lang];
}

// ─────────────────────────────────────────────────────────────────────────────
// Layer 4 — FAQ fuzzy match
// ─────────────────────────────────────────────────────────────────────────────
const FAQ_THRESHOLD = 0.35; // At least 35% keyword overlap to accept

function matchFAQ(userTokens, lang) {
  let bestScore = 0;
  let bestAnswer = null;

  for (const entry of FAQ) {
    const score = scoreMatch(userTokens, entry.keywords);
    if (score > bestScore) {
      bestScore = score;
      bestAnswer = pick(entry.answer, lang);
    }
  }

  return bestScore >= FAQ_THRESHOLD ? bestAnswer : null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main export — processVoiceInput
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {string} text - User input (voice transcript or typed)
 * @param {object} appData - { latestSensor, sensorHistory, latestPrediction }
 * @param {string} defaultLang - Language code: 'en-US', 'hi-IN', 'kn-IN'
 * @returns {string} Response text
 */
export function processVoiceInput(text, appData, defaultLang = "en-US") {
  if (!text || !text.trim()) return "";

  // Normalize lang code: 'en-US' → 'en', 'hi-IN' → 'hi', 'kn-IN' → 'kn'
  const baseLang = defaultLang.split("-")[0];
  const lang = detectLang(text, baseLang);

  const sensor = appData?.latestSensor?.normalized || null;
  const prediction = appData?.latestPrediction || null;
  const history = appData?.sensorHistory || [];

  const tokens = tokenize(text);

  // ── Layer 1: Greeting / Identity ───────────────────────────────────────────
  if (greetingRx.test(text)) return handleGreeting(lang);

  // ── Layer 2: Sensor-context Q&A ────────────────────────────────────────────
  if (INTENT_RX.irrigate.test(text))     return handleIrrigate(sensor, lang);
  if (INTENT_RX.rain.test(text))         return handleRain(sensor, lang);
  if (INTENT_RX.yield_low.test(text))    return handleYieldLow(sensor, prediction, lang);
  if (INTENT_RX.farm_health.test(text))  return handleFarmHealth(sensor, prediction, lang);
  if (INTENT_RX.temperature.test(text))  return handleTemperature(sensor, lang);
  if (INTENT_RX.humidity.test(text))     return handleHumidity(sensor, lang);
  if (INTENT_RX.soil_moisture.test(text))return handleSoilMoisture(sensor, lang);
  if (INTENT_RX.light.test(text))        return handleLight(sensor, lang);

  // Historical comparison
  if (INTENT_RX.historical.test(text) && history.length >= 2) {
    const past   = history[0]?.normalized;
    const latest = sensor || history[history.length - 1]?.normalized;
    if (past && latest) {
      const diffT = (latest.temperature_c ?? 29) - (past.temperature_c ?? 29);
      const diffM = (latest.soil_moisture_percent ?? 54) - (past.soil_moisture_percent ?? 54);
      return {
        en: `Compared to the earliest reading: temperature has ${diffT >= 0 ? "risen" : "dropped"} by ${Math.abs(diffT).toFixed(1)}°C, soil moisture has ${diffM >= 0 ? "increased" : "decreased"} by ${Math.abs(diffM).toFixed(0)}%.`,
        hi: `Pichle data ke mukable: tapman ${diffT >= 0 ? "badha" : "ghata"} hai ${Math.abs(diffT).toFixed(1)}°C, mitti nami ${diffM >= 0 ? "badhi" : "ghati"} hai ${Math.abs(diffM).toFixed(0)}%.`,
        kn: `ಹಿಂದಿನ ಡೇಟಾಗೆ ಹೋಲಿಸಿದರೆ: ತಾಪ ${diffT >= 0 ? "ಹೆಚ್ಚಾಗಿದೆ" : "ಕಡಿಮೆಯಾಗಿದೆ"} ${Math.abs(diffT).toFixed(1)}°C, ಮಣ್ಣಿನ ತೇವಾಂಶ ${diffM >= 0 ? "ಹೆಚ್ಚಾಗಿದೆ" : "ಕಡಿಮೆಯಾಗಿದೆ"} ${Math.abs(diffM).toFixed(0)}%.`
      }[lang];
    }
    return STRINGS.no_history[lang] || STRINGS.no_history.en;
  }

  // ── Layer 3: Crop-specific Q&A ─────────────────────────────────────────────
  const detectedCrop = detectCropInText(tokens);
  if (detectedCrop) {
    const cropAnswer = handleCropQuery(detectedCrop, text, lang, tokens);
    if (cropAnswer) return cropAnswer;
  }

  // ── Layer 4: FAQ fuzzy match ────────────────────────────────────────────────
  const faqAnswer = matchFAQ(tokens, lang);
  if (faqAnswer) return faqAnswer;

  // ── Layer 5: Fallback ───────────────────────────────────────────────────────
  return STRINGS.fallback[lang] || STRINGS.fallback.en;
}
