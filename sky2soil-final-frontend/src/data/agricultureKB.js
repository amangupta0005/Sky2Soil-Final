// agricultureKB.js
// Curated Agriculture Knowledge Base for Sky2Soil Offline Chatbot
// Covers all 10 crops in the system + general sensor-based advice
// Indian farming context, supports English, Hindi (Hinglish), Kannada

export const CROPS = {
  Maize: {
    localNames: ["maize", "makka", "makki", "corn", "bhutta", "makkejola", "ಮೆಕ್ಕೆಜೋಳ"],
    idealTemp: { min: 21, max: 32 },
    idealMoisture: { min: 55, max: 75 },
    idealHumidity: { min: 55, max: 75 },
    season: { kharif: "June–July", rabi: "Oct–Nov" },
    harvest: "90–110 days after sowing",
    waterNeed: "500–800 mm/season",
    irrigationFreq: "Every 8–10 days in dry weather",
    problems: {
      yellowing: "Nitrogen deficiency. Apply urea @ 25 kg/acre or use DAP.",
      wilting: "Water stress. Check soil moisture — likely below 40%.",
      spotting: "Possible fungal infection. Reduce humidity, ensure drainage.",
      stunted: "Zinc deficiency or waterlogging. Check drainage."
    }
  },
  Rice: {
    localNames: ["rice", "chawal", "paddy", "dhan", "akki", "bhaat", "ಭತ್ತ", "ಅಕ್ಕಿ"],
    idealTemp: { min: 22, max: 35 },
    idealMoisture: { min: 70, max: 95 },
    idealHumidity: { min: 70, max: 90 },
    season: { kharif: "June–July", rabi: "Nov–Dec (some regions)" },
    harvest: "100–150 days after sowing",
    waterNeed: "1200–2000 mm/season (paddy fields flooded)",
    irrigationFreq: "Continuous flooding or saturated soil",
    problems: {
      yellowing: "Iron deficiency or nitrogen deficiency in flooded fields. Drain field for 2–3 days.",
      wilting: "Check for stem borer. Inspect stems for bore holes.",
      spotting: "Blast disease (fungal). Apply tricyclazole fungicide.",
      stunted: "Zinc deficiency — very common in paddy. Apply zinc sulphate @ 25 kg/ha."
    }
  },
  Wheat: {
    localNames: ["wheat", "gehun", "gehu", "godhi", "ಗೋಧಿ"],
    idealTemp: { min: 12, max: 25 },
    idealMoisture: { min: 45, max: 65 },
    idealHumidity: { min: 50, max: 70 },
    season: { rabi: "Oct–Nov sowing, harvest Mar–Apr" },
    harvest: "110–120 days after sowing",
    waterNeed: "350–500 mm/season",
    irrigationFreq: "5–6 irrigations: at crown root, tillering, jointing, flowering, grain fill, dough stage",
    problems: {
      yellowing: "Nitrogen deficiency. Apply top-dress urea immediately.",
      wilting: "Root rot or crown rot (fungal). Treat with carbendazim.",
      rust: "Yellow/brown rust. Spray propiconazole fungicide.",
      stunted: "Waterlogging — wheat does not tolerate standing water. Drain immediately."
    }
  },
  Groundnut: {
    localNames: ["groundnut", "peanut", "moongphali", "kadalekaayi", "kadala", "ಕಡಲೆಕಾಯಿ"],
    idealTemp: { min: 25, max: 35 },
    idealMoisture: { min: 50, max: 70 },
    idealHumidity: { min: 55, max: 75 },
    season: { kharif: "June–July", rabi: "Nov–Jan (irrigated)" },
    harvest: "105–130 days after sowing",
    waterNeed: "500–600 mm/season",
    irrigationFreq: "Critical at flowering and pod filling stage — every 10–12 days",
    problems: {
      yellowing: "Iron chlorosis. Spray 0.5% ferrous sulphate solution.",
      wilting: "Collar rot or stem rot. Remove affected plants, apply carbendazim.",
      spotting: "Tikka leaf spot (fungal). Spray mancozeb fungicide.",
      stunted: "Calcium or boron deficiency. Apply gypsum @ 200 kg/ha at peg stage."
    }
  },
  Bajra: {
    localNames: ["bajra", "bajri", "pearl millet", "sajje", "ಸಜ್ಜೆ"],
    idealTemp: { min: 25, max: 38 },
    idealMoisture: { min: 40, max: 65 },
    idealHumidity: { min: 40, max: 70 },
    season: { kharif: "June–July" },
    harvest: "65–90 days after sowing",
    waterNeed: "300–400 mm/season (drought tolerant)",
    irrigationFreq: "Only 2–3 irrigations needed — at tillering and flowering",
    problems: {
      yellowing: "Iron or nitrogen deficiency. Apply urea top dressing.",
      wilting: "Downy mildew — very common in bajra. Resistant varieties recommended.",
      smut: "Ergot or smut disease. Use clean seeds, treat with thiram.",
      stunted: "Phosphorus deficiency. Apply SSP @ 100 kg/ha."
    }
  },
  Chickpea: {
    localNames: ["chickpea", "chana", "gram", "kabuli chana", "kadale", "ಕಡಲೆ"],
    idealTemp: { min: 15, max: 30 },
    idealMoisture: { min: 40, max: 60 },
    idealHumidity: { min: 40, max: 65 },
    season: { rabi: "Oct–Nov" },
    harvest: "90–120 days after sowing",
    waterNeed: "300–400 mm/season",
    irrigationFreq: "1–2 irrigations: at pre-flowering and pod fill stage",
    problems: {
      yellowing: "Wilt disease (fusarium). Use resistant variety — JG-11, Vihar.",
      wilting: "Root rot — avoid waterlogging at all costs for chickpea.",
      spotting: "Blight (ascochyta). Spray mancozeb or copper oxychloride.",
      stunted: "Rhizobium not present — seed treat with rhizobium culture before sowing."
    }
  },
  Cotton: {
    localNames: ["cotton", "kapas", "kapas", "karpas", "ಹತ್ತಿ"],
    idealTemp: { min: 25, max: 35 },
    idealMoisture: { min: 50, max: 75 },
    idealHumidity: { min: 50, max: 70 },
    season: { kharif: "May–June" },
    harvest: "150–180 days after sowing",
    waterNeed: "700–1200 mm/season",
    irrigationFreq: "Every 10–15 days. Critical at flowering and boll development.",
    problems: {
      yellowing: "Magnesium or nitrogen deficiency. Spray 2% urea foliar.",
      wilting: "Verticillium wilt. No chemical cure — use resistant variety.",
      spotting: "Bacterial blight. Remove affected plants, spray copper fungicide.",
      bollworm: "Heliothis bollworm. Spray neem oil or bt-based insecticide."
    }
  },
  Sugarcane: {
    localNames: ["sugarcane", "ganna", "ikshu", "kabbu", "ಕಬ್ಬು"],
    idealTemp: { min: 24, max: 38 },
    idealMoisture: { min: 65, max: 85 },
    idealHumidity: { min: 60, max: 80 },
    season: { planting: "Feb–Mar or Oct–Nov" },
    harvest: "10–18 months after planting",
    waterNeed: "1500–2500 mm/season (high water crop)",
    irrigationFreq: "Every 7–10 days in summer, every 15–20 days in winter",
    problems: {
      yellowing: "Iron or nitrogen deficiency. Top dress with urea and spray iron sulphate.",
      wilting: "Red rot disease. Remove infected clumps, apply fungicide on cut ends.",
      stunted: "Waterlogging or pest damage at roots.",
      ratoon_stunting: "Ratoon stunting disease. Use disease-free seed sets."
    }
  },
  Soybean: {
    localNames: ["soybean", "soya", "soyabean", "soya bean", "ಸೋಯಾಬೀನ್"],
    idealTemp: { min: 20, max: 32 },
    idealMoisture: { min: 50, max: 70 },
    idealHumidity: { min: 55, max: 75 },
    season: { kharif: "June–July" },
    harvest: "90–120 days after sowing",
    waterNeed: "450–700 mm/season",
    irrigationFreq: "At pod initiation and pod fill — 2–3 critical irrigations",
    problems: {
      yellowing: "Iron deficiency (very common in soybean). Spray 0.5% ferrous sulphate.",
      wilting: "Root rot or stem blight (phytophthora). Seed treat with metalaxyl.",
      spotting: "Bacterial pustule. Spray copper oxychloride.",
      stunted: "Rhizobium absent. Seed treat with rhizobium + PSB culture."
    }
  },
  Jowar: {
    localNames: ["jowar", "sorghum", "jwari", "jola", "ಜೋಳ"],
    idealTemp: { min: 26, max: 38 },
    idealMoisture: { min: 40, max: 65 },
    idealHumidity: { min: 40, max: 70 },
    season: { kharif: "June–July", rabi: "Oct–Nov" },
    harvest: "100–120 days after sowing",
    waterNeed: "375–500 mm/season (drought tolerant)",
    irrigationFreq: "At boot leaf stage and grain fill — 2–3 irrigations",
    problems: {
      yellowing: "Nitrogen deficiency. Apply urea top dressing at 30 days.",
      wilting: "Charcoal rot (at maturity). Ensure timely harvest.",
      smut: "Covered kernel smut. Seed treat with thiram or vitavax.",
      stunted: "Shoot fly damage. Early sowing and seed treatment with chlorpyriphos."
    }
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// General sensor threshold advice (crop-independent)
// ─────────────────────────────────────────────────────────────────────────────
export const SENSOR_THRESHOLDS = {
  soil_moisture: {
    critical_low: { max: 30, advice_en: "Soil moisture is critically low at {value}%. Start irrigation immediately to prevent crop wilting.", advice_hi: "Mitti ki nami bahut kam hai {value}% par. Turant sinchai karein warna fasal murjha jayegi.", advice_kn: "ಮಣ್ಣಿನ ತೇವಾಂಶ {value}% ಆಗಿ ತುಂಬಾ ಕಡಿಮೆ ಇದೆ. ಈಗಲೇ ನೀರಾವರಿ ಮಾಡಿ." },
    low:          { min: 30, max: 45, advice_en: "Soil moisture is low at {value}%. Plan irrigation soon, within the next few hours.", advice_hi: "Mitti ki nami {value}% hai — thodi kam hai. Aaj irigasion ki zaroorat hai.", advice_kn: "ತೇವಾಂಶ {value}% ಇದ್ದು ಕಡಿಮೆ ಇದೆ. ಶೀಘ್ರದಲ್ಲಿ ನೀರಾವರಿ ಮಾಡಿ." },
    optimal:      { min: 45, max: 75, advice_en: "Soil moisture is at {value}% — within the optimal range. No irrigation needed right now.", advice_hi: "Mitti ki nami {value}% hai — theek hai. Abhi paani ki zaroorat nahi.", advice_kn: "ತೇವಾಂಶ {value}% ಸರಿಯಾದ ಮಟ್ಟದಲ್ಲಿದೆ. ನೀರಾವರಿ ಅಗತ್ಯವಿಲ್ಲ." },
    high:         { min: 75, advice_en: "Soil moisture is high at {value}%. Do not irrigate. Check if drainage is working.", advice_hi: "Mitti mein {value}% nami hai — zyada hai. Paani mat dijiye, drainage check karein.", advice_kn: "ತೇವಾಂಶ {value}% ತುಂಬಾ ಜಾಸ್ತಿ ಇದೆ. ನೀರಾವರಿ ಮಾಡಬೇಡಿ." }
  },
  temperature: {
    very_low:  { max: 15, advice_en: "Temperature is low at {value}°C. Risk of cold stress. Avoid irrigation in the morning.", advice_hi: "Tapman {value}°C hai — bahut thanda. Subah irigasion mat karein.", advice_kn: "ತಾಪಮಾನ {value}°C ತುಂಬಾ ಕಡಿಮೆ. ಬೆಳಿಗ್ಗೆ ನೀರಾವರಿ ಮಾಡಬೇಡಿ." },
    optimal:   { min: 15, max: 35, advice_en: "Temperature is {value}°C — within a comfortable range for most crops.", advice_hi: "Tapman {value}°C hai — theek hai.", advice_kn: "ತಾಪಮಾನ {value}°C ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿದೆ." },
    high:      { min: 35, max: 40, advice_en: "Temperature is high at {value}°C. Irrigate in the evening to reduce heat stress. Avoid midday irrigation.", advice_hi: "{value}°C tapman zyada hai. Shaam ko irigasion karein, dopahar mein mat.", advice_kn: "{value}°C ಜಾಸ್ತಿ ಇದೆ. ಸಂಜೆ ನೀರಾವರಿ ಮಾಡಿ, ಮಧ್ಯಾಹ್ನ ಬೇಡ." },
    very_high: { min: 40, advice_en: "Temperature is critically high at {value}°C. Severe heat stress risk. Use shade nets and irrigate frequently in small amounts.", advice_hi: "{value}°C bahut zyada tapman hai. Fasal ko shade net se dhakein aur thoda thoda paani dete rahein.", advice_kn: "{value}°C ಅತ್ಯಧಿಕ ತಾಪಮಾನ. ನೆರಳು ಪರದೆ ಬಳಸಿ ಮತ್ತು ಸ್ವಲ್ಪ ಸ್ವಲ್ಪ ನೀರಾವರಿ ಮಾಡಿ." }
  },
  humidity: {
    low:     { max: 40, advice_en: "Humidity is low at {value}%. Crops may lose water faster through leaves. Monitor soil moisture closely.", advice_hi: "Nami {value}% kam hai. Fasal se paani jaldi udate hai — mitti check karte rahein.", advice_kn: "ಆರ್ದ್ರತೆ {value}% ಕಡಿಮೆ. ಮಣ್ಣಿನ ತೇವಾಂಶ ಪರಿಶೀಲಿಸಿ." },
    optimal: { min: 40, max: 80, advice_en: "Humidity is at {value}% — comfortable for most crops.", advice_hi: "Nami {value}% — theek hai.", advice_kn: "ಆರ್ದ್ರತೆ {value}% ಸಾಮಾನ್ಯ ಮಟ್ಟದಲ್ಲಿದೆ." },
    high:    { min: 80, advice_en: "Humidity is high at {value}%. Risk of fungal diseases. Ensure good air circulation and avoid overhead irrigation.", advice_hi: "Nami {value}% zyada hai. Fungal bimari ka khatara — hawa aane do, upar se paani mat dijiye.", advice_kn: "ಆರ್ದ್ರತೆ {value}% ಜಾಸ್ತಿ. ಶಿಲೀಂಧ್ರ ರೋಗ ಅಪಾಯ — ಗಾಳಿ ಆಡಲು ಬಿಡಿ." }
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// FAQ Knowledge Base — General agriculture Q&A
// Each entry: keywords (array), answer (en/hi/kn)
// ─────────────────────────────────────────────────────────────────────────────
export const FAQ = [
  {
    id: "best_time_irrigate",
    keywords: ["best time", "when irrigate", "kab paani", "subah ya shaam", "yavaga neeru", "morning evening water", "time to water"],
    answer: {
      en: "The best time to irrigate is early morning (5–8 AM) or late evening (5–8 PM). Avoid midday irrigation as water evaporates quickly and can scorch crops.",
      hi: "Sinchai ke liye sabse accha samay subah 5–8 baje ya shaam 5–8 baje hai. Dopahar mein paani dene se bacchein — paani jaldi ud jata hai.",
      kn: "ನೀರಾವರಿಗೆ ಉತ್ತಮ ಸಮಯ ಬೆಳಿಗ್ಗೆ 5–8 ಗಂಟೆ ಅಥವಾ ಸಂಜೆ 5–8 ಗಂಟೆ. ಮಧ್ಯಾಹ್ನ ನೀರು ಬಿಡಬೇಡಿ."
    }
  },
  {
    id: "how_to_improve_soil",
    keywords: ["improve soil", "mitti sudhaarna", "soil quality", "mitti ki quality", "mann sudhari", "compost", "organic matter", "khad"],
    answer: {
      en: "To improve soil: add compost or farm yard manure (FYM) @ 5 tons/acre, practice crop rotation, avoid excessive ploughing, and maintain soil moisture consistently.",
      hi: "Mitti sudharne ke liye: 5 ton/acre kompost ya gobar ki khad daalen, fasal chakkar lagayein, aur zyada jotai se bacchein.",
      kn: "ಮಣ್ಣು ಸುಧಾರಿಸಲು: 5 ಟನ್/ಎಕರೆ ಕಾಂಪೋಸ್ಟ್ ಹಾಕಿ, ಬೆಳೆ ಪರ್ಯಾಯ ಮಾಡಿ, ಹೆಚ್ಚು ಉಳುಮೆ ಮಾಡಬೇಡಿ."
    }
  },
  {
    id: "what_is_drip_irrigation",
    keywords: ["drip", "drip irrigation", "trickle", "micro irrigation", "water saving", "paani bachana", "drip lagaana"],
    answer: {
      en: "Drip irrigation delivers water directly to the root zone in small amounts, saving 40–60% water compared to flood irrigation. It is especially effective for sugarcane, cotton, and vegetables.",
      hi: "Drip irrigation mein paani seedha jadon tak pahunchta hai — flood irrigation se 40–60% paani bachta hai. Ganna, kapas aur sabziyon ke liye bahut faydemand hai.",
      kn: "ಡ್ರಿಪ್ ಇರಿಗೇಶನ್ ನೀರನ್ನು ನೇರ ಬೇರಿಗೆ ಒದಗಿಸುತ್ತದೆ — 40–60% ನೀರು ಉಳಿತಾಯ. ಕಬ್ಬು, ಹತ್ತಿ ಮತ್ತು ತರಕಾರಿಗೆ ಉತ್ತಮ."
    }
  },
  {
    id: "fertilizer_timing",
    keywords: ["fertilizer", "khad", "urea", "dap", "npk", "when to apply", "kab daalen", "top dress", "basal dose"],
    answer: {
      en: "Fertilizer timing: apply basal dose (DAP/NPK) at sowing. Apply first top dress urea at 25–30 days. Second top dress at 45–55 days. Always apply after irrigation, not before.",
      hi: "Khad dene ka samay: basal dose (DAP/NPK) buwai ke waqt. Pahla top dress urea 25–30 din mein. Doosra 45–55 din mein. Hamesha sinchai ke baad daalen.",
      kn: "ಗೊಬ್ಬರ ಹಾಕುವ ಸಮಯ: ಬಿತ್ತನೆ ಸಮಯ ಬೇಸ್ ಡೋಸ್ (DAP/NPK). 25–30 ದಿನಕ್ಕೆ ಮೊದಲ ಟಾಪ್ ಡ್ರೆಸ್. 45–55 ದಿನಕ್ಕೆ ಎರಡನೇ ಟಾಪ್ ಡ್ರೆಸ್."
    }
  },
  {
    id: "pest_control",
    keywords: ["pest", "insect", "keede", "keedamakodi", "spray", "dawa", "neem", "insecticide", "fungicide", "blight", "wilt", "disease"],
    answer: {
      en: "For pest control: first try neem oil spray (5ml/litre). For fungal diseases use mancozeb or carbendazim. For insects use chlorpyriphos or imidacloprid. Always follow label dosage and spray in morning or evening.",
      hi: "Keedo ke liye: pehle neem tel spray (5ml/litre) try karein. Fungal bimariyon mein mancozeb ya carbendazim. Insects ke liye chlorpyriphos. Subah ya shaam spray karein.",
      kn: "ಕೀಟ ನಿಯಂತ್ರಣ: ಮೊದಲು ಬೇವಿನ ಎಣ್ಣೆ ಸಿಂಪಡಿಸಿ (5ml/ಲೀಟರ್). ಶಿಲೀಂಧ್ರಕ್ಕೆ mancozeb. ಕೀಟಕ್ಕೆ chlorpyriphos ಬಳಸಿ."
    }
  },
  {
    id: "crop_rotation",
    keywords: ["crop rotation", "fasal chakkar", "bele parivartane", "next crop", "agla crop", "munde bele", "after harvest"],
    answer: {
      en: "Crop rotation improves soil health. After rice: try wheat or mustard. After maize: try legumes (chickpea, soybean). Avoid growing the same crop continuously — it depletes nutrients and increases pests.",
      hi: "Fasal chakkar se mitti theek rehti hai. Dhan ke baad gehun ya sarson. Makke ke baad chana ya soya. Ek hi fasal baar baar mat ugayein.",
      kn: "ಬೆಳೆ ಪರ್ಯಾಯ ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಸುಧಾರಿಸುತ್ತದೆ. ಭತ್ತದ ನಂತರ ಗೋಧಿ ಅಥವಾ ಸಾಸಿವೆ. ಮೆಕ್ಕೆಜೋಳದ ನಂತರ ಕಡಲೆ ಅಥವಾ ಸೋಯಾ."
    }
  },
  {
    id: "rain_and_irrigation",
    keywords: ["after rain", "barish ke baad", "male nantara", "should i irrigate after rain", "rain irrigation"],
    answer: {
      en: "After rain, do not irrigate immediately. Wait at least 2–3 days and check soil moisture. If soil moisture is above 55%, skip the irrigation cycle.",
      hi: "Barish ke baad turant sinchai mat karein. 2–3 din baad mitti check karein. Agar nami 55% se zyada hai, irigasion skip karein.",
      kn: "ಮಳೆಯ ನಂತರ ತಕ್ಷಣ ನೀರಾವರಿ ಮಾಡಬೇಡಿ. 2–3 ದಿನ ಕಾಯಿರಿ. ತೇವಾಂಶ 55% ಮೇಲೆ ಇದ್ದರೆ ನೀರಾವರಿ ಬೇಡ."
    }
  },
  {
    id: "what_is_sky2soil",
    keywords: ["sky2soil", "what is this", "this app", "project", "how does it work", "sensors used", "esp32", "about"],
    answer: {
      en: "Sky2Soil is an IoT agricultural platform. It uses an ESP32 microcontroller with DHT22 (temperature/humidity), soil moisture sensor, rain sensor, and LDR (light) to collect real-time field data. An XGBoost ML model predicts crop yield. The dashboard works online (backend API) and offline (local ONNX model + IndexedDB cache).",
      hi: "Sky2Soil ek IoT kisan platform hai. ESP32 se temperature, nami, mitti ki nami, baarish aur roshni mapa jata hai. XGBoost ML model se fasal ki paadavaar ka anumaan lagaya jata hai. Dashboard online aur offline dono mein kaam karta hai.",
      kn: "Sky2Soil ಒಂದು IoT ಕೃಷಿ ವೇದಿಕೆ. ESP32 ಮೂಲಕ ತಾಪಮಾನ, ತೇವಾಂಶ, ಮಣ್ಣಿನ ನಮಿ, ಮಳೆ ಮತ್ತು ಬೆಳಕು ಅಳೆಯಲಾಗುತ್ತದೆ. XGBoost ಮಾದರಿ ಇಳುವರಿ ಊಹಿಸುತ್ತದೆ."
    }
  },
  {
    id: "yield_low_reason",
    keywords: ["yield low", "kam paadavaar", "ilaveri kam", "why yield low", "low production", "poor harvest", "less yield", "fasalu kam"],
    answer: {
      en: "Common reasons for low yield: 1) Soil moisture too low during flowering/grain fill. 2) Temperature stress above 35°C. 3) Nutrient deficiency (mainly nitrogen). 4) Pest or disease damage. 5) Wrong variety for the season. Check your current sensor data for clues.",
      hi: "Kam paadavaar ke karan: 1) Phool aane ya daana bharne ke waqt mitti sookhi. 2) 35°C se zyada tapman. 3) Nitrogen ki kami. 4) Keede ya bimari. 5) Galat variety. Apna sensor data dekh kar andaza lagayein.",
      kn: "ಕಡಿಮೆ ಇಳುವರಿಗೆ ಕಾರಣ: 1) ಹೂ ಬಿಡುವ ಸಮಯ ಮಣ್ಣು ಒಣ. 2) 35°C ಮೇಲೆ ತಾಪಮಾನ. 3) ಸಾರಜನಕ ಕೊರತೆ. 4) ಕೀಟ-ರೋಗ. 5) ತಪ್ಪು ತಳಿ."
    }
  },
  {
    id: "light_meaning",
    keywords: ["ldr", "light", "sunlight", "dhoop", "belaku", "light reading", "light sensor", "roshni"],
    answer: {
      en: "The LDR sensor measures light intensity. A higher LDR raw value means more light exposure. Most crops need 6–8 hours of direct sunlight per day. Very high LDR combined with high temperature can cause heat stress.",
      hi: "LDR sensor roshni napti hai. Zyada LDR value matlab zyada dhoop. Zyada faslein 6–8 ghante direct dhoop chahti hain. Zyada dhoop ke saath zyada tapman fasal ko nuksaan pahuncha sakta hai.",
      kn: "LDR ಸೆನ್ಸರ್ ಬೆಳಕನ್ನು ಅಳೆಯುತ್ತದೆ. ಹೆಚ್ಚಿನ LDR ಮೌಲ್ಯ ಅಂದರೆ ಹೆಚ್ಚು ಬಿಸಿಲು. ಬಹಳ ಬೆಳೆಗಳಿಗೆ 6–8 ಗಂಟೆ ನೇರ ಸೂರ್ಯ ಬೆಳಕು ಬೇಕು."
    }
  }
];
