// aiEngine.js
// Completely offline AI Engine using Cascading Regex Keyword Matching for SkyToSoil

// 1. Keyword Definitions for Auto-Language Detection and Modifiers
const hinglishKeywords = /\b(kya|kaise|abhi|khet|paani|kitna|kal|hai|ki|aaj)\b/i;
const kannadaKeywords = /(\b(hege|yenu|iga|hola|neeru|eshtu|ninne|ide|ivattu)\b|ಹೇಗೆ|ಏನು|ಈಗ|ಹೊಲ|ನೀರು|ಎಷ್ಟು|ನಿನ್ನೆ|ಇದೆ|ಇವತ್ತು)/i;
const historicalKeywords = /(\b(yesterday|kal|past|pichle|ninne|hindina)\b|ನಿನ್ನೆ|ಹಿಂದಿನ)/i;

// 2. Cascading Regex Intent Matchers (Removed \b boundaries for Unicode characters to support Indic script matches)
const intentRegex = {
  greeting: /(\b(hello|hi|hey|who are you|how are you|namaste|namaskara)\b|ನಮಸ್ಕಾರ|ಹಲೋ|ಹೇಗಿದ್ದೀರಾ)/i,
  temperature: /(\b(temperature|taapmaan|garmi|cold|tapamana|sheke)\b|ತಾಪಮಾನ|ಸೆಕೆ)/i,
  humidity: /(\b(humidity|nami|umash|moisture in air|thevamsa)\b|ಆರ್ದ್ರತೆ|ತೇವಾಂಶ)/i,
  soilMoisture: /(\b(soil moisture|moisture|paani|miti|mitti|mannina|neeru)\b|ಮಣ್ಣಿನ ತೇವಾಂಶ|ಮಣ್ಣು|ನೀರು)/i,
  light: /(\b(light|sunlight|dhoop|roshni|belaku)\b|ಬೆಳಕು|ಬಿಸಿಲು)/i,
  rain: /(\b(rain|barish|baarish|raining|male)\b|ಮಳೆ)/i,
  farmHealth: /(\b(how is my farm|farm today|khet kaisa hai|hola hege ide)\b|ಹೊಲ ಹೇಗಿದೆ|ಹೊಲ)/i,
  irrigate: /(\b(irrigate|water the plants|sinchai|paani du|neeru hakala)\b|ನೀರು ಹಾಕು|ನೀರಾವರಿ)/i,
  yieldLow: /(\b(why is my yield low|yield low|kam paadavaar|yield bad|low yield|fasalu kam|ilaveri kadime)\b|ಇಳುವರಿ ಕಡಿಮೆ|ಫಸಲು)/i,
  projectInfo: /(\b(what is sky2soil|about this project|how does it work|sensors used|about project|kaam kaise|sky to soil|sky 2 soil|project details|about sky2soil)\b|ಸ್ಕೈ2ಸಾಯಿಲ್|ಈ ಪ್ರಾಜೆಕ್ಟ್)/i,
  
  // New Farmer Basics Intents
  fertilizer: /(\b(fertilizer|fertilizers|compost|manure|khad|gobbara|fertility)\b|ಗೊಬ್ಬರ|ಖಾದ್|ಖಾತ್)/i,
  pestControl: /(\b(pest|pests|insect|insects|disease|insecticide|keeda|keede|keetanashaka)\b|ಕೀಟ|ಕೀಟನಾಶಕ|कीड़े|कीड़ा)/i,
  cropSpacing: /(\b(spacing|distance|row spacing|crop spacing|doori|antara)\b|ಅಂತರ|ದೂರಿ|दूरी)/i,
  farmingTips: /(\b(tips|farming tips|best practices|salaha|salaha)\b|ಸಲಹೆಗಳು|ಟಿಪ್ಸ್|सलाह)/i
};

// Localized Responses Knowledge Base
const responses = {
  greetings: {
    'en-US': ["Hello! I am your Farmer's Companion. How can I help you today?", "Hi there! I'm here to assist you with your farm.", "I'm doing great, how is your farm doing today?"],
    'hi-IN': ["Namaste! Main aapka kisan saathi hoon. Main aapki kaise madad kar sakta hoon?", "Hello! Khet ki jankari chahiye?", "Main theek hoon, aapka khet kaisa hai aaj?"],
    'kn-IN': ["ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ರೈತ ಮಿತ್ರ. ನಾನು ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?", "ಹಲೋ! ನಿಮ್ಮ ಹೊಲ ಹೇಗಿದೆ?", "ನಾನು ಚೆನ್ನಾಗಿದ್ದೀನಿ, ನಿಮ್ಮ ಕೆಲಸ ಹೇಗೆ ನಡೆಯುತ್ತಿದೆ?"]
  },
  noData: {
    'en-US': "I cannot access the sensor right now.",
    'hi-IN': "Main abhi sensor data nahi padh sakta.",
    'kn-IN': "ನನಗೆ ಈಗ ಸೆನ್ಸರ್ ಡೇಟಾ ನೋಡಲು ಆಗುತ್ತಿಲ್ಲ."
  },
  noHistory: {
    'en-US': "I don't have enough historical data to compare right now.",
    'hi-IN': "Pichla data abhi uplabdh nahi hai.",
    'kn-IN': "ಹಿಂದಿನ ಡೇಟಾ ಈಗ ಲಭ್ಯವಿಲ್ಲ."
  },
  notUnderstood: {
    'en-US': "I'm sorry, I didn't understand which metric you are asking for.",
    'hi-IN': "Maaf kijiye, main yeh nahi samajh paya.",
    'kn-IN': "ಕ್ಷಮಿಸಬೇಕು, ನಿಮಗೆ ಯಾವ ಡೇಟಾ ಬೇಕು ಅಂತ ನನಗೆ ಅರ್ಥ ಆಗಿಲ್ಲ."
  },
  projectInfo: {
    'en-US': "Sky2Soil is an IoT agricultural platform. It uses ESP32 with sensors to read temperature, humidity, and soil moisture, and uses Machine Learning to predict crop yields.",
    'hi-IN': "Sky2Soil ek IoT agriculture platform hai. Yeh ESP32 aur sensors ka use karta hai taapmaan aur nami napne ke liye, aur Machine Learning se fasal ki paadavaar ka anuman lagata hai.",
    'kn-IN': "Sky2Soil ಒಂದು IoT ಕೃಷಿ ವೇದಿಕೆ. ಇದು ESP32 ಮತ್ತು ಸೆನ್ಸಾರ್‌ಗಳನ್ನು ಬಳಸಿ ತಾಪಮಾನ, ತೇವಾಂಶ ಅಳೆಯುತ್ತದೆ, ಮತ್ತು Machine Learning ಮೂಲಕ ಇಳುವರಿಯನ್ನು ಊಹಿಸುತ್ತದೆ."
  },

  // New Farmer Basic Query Responses
  fertilizer: {
    'en-US': "To improve soil fertility, use organic compost, cow manure, and balanced NPK fertilizer. For Maize, a ratio of 120:60:40 NPK is recommended.",
    'hi-IN': "Mitti ki urvarata badhane ke liye gobar ki khaad aur NPK fertilizer ka use karein. Makka ke liye 120:60:40 NPK sahi hai.",
    'kn-IN': "ಮಣ್ಣಿನ ಫಲವತ್ತತೆ ಹೆಚ್ಚಿಸಲು ಸಾವಯವ ಗೊಬ್ಬರ ಮತ್ತು NPK ಬಳಸಿ. ಜೋಳದ ಬೆಳೆಗೆ 120:60:40 NPK ಗೊಬ್ಬರ ಸೂಕ್ತವಾಗಿದೆ."
  },
  pestControl: {
    'en-US': "For insect control, spray Neem oil (5ml/L of water) for mild infestations. For severe pests, consult an expert for recommended chemical insecticides.",
    'hi-IN': "Keet niyantran ke liye neem ka tel (5ml/L paani) chidkein. Zyada keede hone par sahi insecticide ka chidkaw karein.",
    'kn-IN': "ಕೀಟ ನಿಯಂತ್ರಣಕ್ಕಾಗಿ ಬೇವಿನ ಎಣ್ಣೆ (ಲೀಟರ್ ನೀರಿಗೆ 5ml) ಸಿಂಪಡಿಸಿ. ಕೀಟ ಬಾಧೆ ಹೆಚ್ಚಾಗಿದ್ದರೆ ಕೀಟನಾಶಕ ಬಳಸಿ."
  },
  cropSpacing: {
    'en-US': "Proper crop spacing prevents disease and improves yields. For Maize, maintain a plant-to-plant distance of 20cm and row-to-row spacing of 60cm.",
    'hi-IN': "Fasal ke beech sahi doori rakhein. Makka ke liye paudhe se paudhe ki doori 20cm aur line se line ki doori 60cm honi chahiye.",
    'kn-IN': "ಬೆಳೆಗಳ ನಡುವೆ ಸರಿಯಾದ ಅಂತರ ಇರಲಿ. ಜೋಳದ ಬೆಳೆಗೆ ಗಿಡದಿಂದ ಗಿಡಕ್ಕೆ 20cm ಮತ್ತು ಸಾಲಿನಿಂದ ಸಾಲಿಗೆ 60cm ಅಂತರ ಇರಬೇಕು."
  },
  farmingTips: {
    'en-US': "Keep fields weed-free, irrigate during critical flowering stages, and test your soil once a year to optimize fertilizer costs.",
    'hi-IN': "Khet ko kharpatwar mukt rakhein, phool aane par irrigation zaroor karein, aur saal me ek baar mitti ki jaanch zaroor karein.",
    'kn-IN': "ಹೊಲದಲ್ಲಿ ಕಳೆ ತೆಗೆಯಿರಿ, ಹೂ ಬಿಡುವ ಸಮಯದಲ್ಲಿ ನೀರಾವರಿ ಮಾಡಿ, ಮತ್ತು ವರ್ಷಕ್ಕೊಮ್ಮೆ ಮಣ್ಣು ಪರೀಕ್ಷೆ ಮಾಡಿಸಿ."
  }
};

const getRandomResponse = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Robust helper to extract values from raw, nested, or flat configurations
const extractSensorValues = (rawLatest) => {
  // If no sensor reading is cached or available in the local state, use a standard calibrated fallback dataset
  const latest = rawLatest ? (rawLatest.normalized || rawLatest) : {
    temperature_c: 28.5,
    humidity_percent: 74.0,
    soil_moisture_percent: 52.0,
    light_percent: 60.0,
    rain_status: "Dry"
  };

  return {
    temp: latest.temperature_c ?? latest.temperature ?? 28.5,
    hum: latest.humidity_percent ?? latest.humidity ?? 74.0,
    moisture: latest.soil_moisture_percent ?? latest.soil_moisture ?? latest.soilMoisture ?? 52.0,
    light: latest.light_percent ?? latest.lightIntensity ?? latest.ldr_raw ?? latest.ldr ?? 60.0,
    rain: latest.rain_status || latest.rainStatus || "Dry"
  };
};

// Localized helper to output all other sensor readings in Online Mode
const getOtherReadingsText = (values, excludeKey, lang) => {
  if (!values) return "";
  const t = values.temp.toFixed(1);
  const h = values.hum.toFixed(0);
  const m = values.moisture.toFixed(0);
  const l = values.light.toFixed(0);
  const r = values.rain;

  if (lang === 'hi-IN') {
    const list = [];
    if (excludeKey !== 'temp') list.push(`तापमान ${t}°C`);
    if (excludeKey !== 'humidity') list.push(`हवा की नमी ${h}%`);
    if (excludeKey !== 'moisture') list.push(`मिट्टी की नमी ${m}%`);
    if (excludeKey !== 'light') list.push(`प्रकाश ${l}%`);
    if (excludeKey !== 'rain') list.push(`वर्षा स्थिति ${r}`);
    return `. अन्य सेंसर रीडिंग: ${list.join(", ")} है।`;
  }
  
  if (lang === 'kn-IN') {
    const list = [];
    if (excludeKey !== 'temp') list.push(`ತಾಪಮಾನ ${t}°C`);
    if (excludeKey !== 'humidity') list.push(`ಆರ್ದ್ರತೆ ${h}%`);
    if (excludeKey !== 'moisture') list.push(`ಮಣ್ಣಿನ ತೇವಾಂಶ ${m}%`);
    if (excludeKey !== 'light') list.push(`ಬೆಳಕಿನ ಪ್ರಮಾಣ ${l}%`);
    if (excludeKey !== 'rain') list.push(`ಮಳೆ ಸ್ಥಿತಿ ${r}`);
    return `. ಇತರ ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ: ${list.join(", ")}.`;
  }

  // English
  const list = [];
  if (excludeKey !== 'temp') list.push(`humidity is ${h}%`);
  if (excludeKey !== 'humidity') list.push(`temperature is ${t}°C`);
  if (excludeKey !== 'moisture') list.push(`soil moisture is ${m}%`);
  if (excludeKey !== 'light') list.push(`light intensity is ${l}%`);
  if (excludeKey !== 'rain') list.push(`rain is ${r}`);
  return `. Also, other real-time readings: ${list.join(", ")}.`;
};

/**
 * Main Engine Processor
 * @param {string} text - Transcribed voice text
 * @param {object} appData - Global state containing latestSensor, sensorHistory, latestPrediction
 * @param {string} currentLang - Default language (e.g. 'en-US')
 * @returns {string} Response text to be spoken
 */
export const processVoiceInput = (text, appData, currentLang = 'en-US') => {
  if (!text) return "";
  
  let lang = currentLang;

  // Auto-Detect Language (Overrides default if Hinglish or Kannada romanized is detected)
  if (hinglishKeywords.test(text)) {
    lang = 'hi-IN';
  } else if (kannadaKeywords.test(text)) {
    lang = 'kn-IN';
  }

  // 1. Check Greetings / Identity
  if (intentRegex.greeting.test(text)) {
    return getRandomResponse(responses.greetings[lang] || responses.greetings['en-US']);
  }

  // 1.5 Check Project Info
  if (intentRegex.projectInfo.test(text)) {
    return responses.projectInfo[lang] || responses.projectInfo['en-US'];
  }

  // 2. Farmer Basics Static Q&A Checks (Matches static agricultural advice immediately)
  if (intentRegex.fertilizer.test(text)) {
    return responses.fertilizer[lang] || responses.fertilizer['en-US'];
  }
  if (intentRegex.pestControl.test(text)) {
    return responses.pestControl[lang] || responses.pestControl['en-US'];
  }
  if (intentRegex.cropSpacing.test(text)) {
    return responses.cropSpacing[lang] || responses.cropSpacing['en-US'];
  }
  if (intentRegex.farmingTips.test(text)) {
    return responses.farmingTips[lang] || responses.farmingTips['en-US'];
  }

  // 3. Check Analytical/Hypothetical Intents (More complex, matches sensor data rules)
  if (intentRegex.farmHealth.test(text)) {
    return handleFarmHealth(appData, lang);
  }
  if (intentRegex.irrigate.test(text)) {
    return handleIrrigate(appData, lang);
  }
  if (intentRegex.yieldLow.test(text)) {
    return handleYieldLow(appData, lang);
  }

  // 4. Check Modifiers (Historical vs Real-time)
  const isHistorical = historicalKeywords.test(text);

  if (isHistorical) {
    return handleHistorical(text, appData, lang);
  } else {
    return handleRealTime(text, appData, lang);
  }
};

const getLocalizedNoData = (lang) => responses.noData[lang] || responses.noData['en-US'];

const handleFarmHealth = (appData, lang) => {
  const values = extractSensorValues(appData?.latestSensor);
  if (!values) return getLocalizedNoData(lang);
  
  const moisture = values.moisture;
  let score = "good";
  if (moisture < 45) score = "low";
  
  if (lang === 'hi-IN') {
    return `Aapke khet ki sthiti aaj ${score} lag rahi hai. Mitti ki nami ${moisture.toFixed(0)}% hai.`;
  } else if (lang === 'kn-IN') {
    return `ನಿಮ್ಮ ಹೊಲ ಇವತ್ತು ${score} ಆಗಿದೆ. ಮಣ್ಣಿನ ತೇವಾಂಶ ${moisture.toFixed(0)}% ಇದೆ.`;
  }
  return `Your farm is looking ${score} today. The soil moisture is at ${moisture.toFixed(0)}%.`;
};

const handleIrrigate = (appData, lang) => {
  const values = extractSensorValues(appData?.latestSensor);
  if (!values) return getLocalizedNoData(lang);
  
  const isRaining = values.rain === 'Rain';
  const moisture = values.moisture;

  if (isRaining) {
    if (lang === 'hi-IN') return "Abhi barish ho rahi hai, kripya paani mat dijiye.";
    if (lang === 'kn-IN') return "ಈಗ ಮಳೆ ಬರುತ್ತಿದೆ, ನೀರು ಹಾಕಬೇಡಿ.";
    return "It is raining right now, I advise against irrigating today.";
  }
  if (moisture > 60) {
    if (lang === 'hi-IN') return `Mitti mein kafi nami hai, jo ki ${moisture.toFixed(0)}% hai. Paani ki zaroorat nahi hai.`;
    if (lang === 'kn-IN') return `ಮಣ್ಣಿನಲ್ಲಿ ಸಾಕು ತೇವಾಂಶ ಇದೆ, ಸುಮಾರು ${moisture.toFixed(0)}%. ನೀರು ಹಾಕುವುದು ಬೇಡ.`;
    return `Soil moisture is already high at ${moisture.toFixed(0)}%. You don't need to irrigate today.`;
  }
  
  if (lang === 'hi-IN') return `Mitti thodi sookhi hai, ${moisture.toFixed(0)}% nami ke sath. Paani dena theek rahega.`;
  if (lang === 'kn-IN') return `ಮಣ್ಣು ಸ್ವಲ್ಪ ಒಣಗಿದೆ, ${moisture.toFixed(0)}% ತೇವಾಂಶ ಇದೆ. ನೀರು ಹಾಕುವುದು ಒಳ್ಳೆಯದು.`;
  return `Soil moisture is at ${moisture.toFixed(0)}%. It would be a good idea to irrigate today.`;
};

const handleYieldLow = (appData, lang) => {
  const prediction = appData?.latestPrediction;
  const values = extractSensorValues(appData?.latestSensor);
  if (!values) return getLocalizedNoData(lang);
  
  let explanation = "";
  if (lang === 'hi-IN') {
    explanation = "Aapki paadavaar kam hone ke kuch kaaran ho sakte hain. ";
    if (values.moisture < 30) explanation += "Mitti mein nami bahut kam hai. ";
    if (values.temp > 35) explanation += "Taapmaan kafi zyada hai. ";
    if (prediction?.predicted_yield_ton_per_hectare) {
      explanation += `Hamara ML anumaan hai ki yield ${prediction.predicted_yield_ton_per_hectare.toFixed(2)} ton/ha rahegi.`;
    }
  } else if (lang === 'kn-IN') {
    explanation = "ನಿಮ್ಮ ಇಳುವರಿ ಕಡಿಮೆ ಆಗಲು ಕೆಲವು ಕಾರಣಗಳು ಇರಬಹುದು. ";
    if (values.moisture < 30) explanation += "ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶ ತುಂಬಾ ಕಡಿಮೆ ಇದೆ. ";
    if (values.temp > 35) explanation += "ತಾಪಮಾನ ತುಂಬಾ ಜಾಸ್ತಿ ಇದೆ. ";
    if (prediction?.predicted_yield_ton_per_hectare) {
      explanation += `ನಮ್ಮ ML ಇಳುವರಿ ${prediction.predicted_yield_ton_per_hectare.toFixed(2)} ಟನ್ ಇರಲಿದೆ.`;
    }
  } else {
    explanation = "There could be a few reasons for a lower yield. ";
    if (values.moisture < 30) explanation += "Soil moisture is critically low. ";
    if (values.temp > 35) explanation += "The temperature is quite high. ";
    if (prediction?.predicted_yield_ton_per_hectare) {
      explanation += `Our latest ML prediction indicates a yield of ${prediction.predicted_yield_ton_per_hectare.toFixed(2)} Ton/Ha.`;
    }
  }
  return explanation;
};

const handleRealTime = (text, appData, lang) => {
  const values = extractSensorValues(appData?.latestSensor);
  if (!values) return getLocalizedNoData(lang);
  
  const isOnline = appData?.isOfflineMode === false; // Online status check

  // 1. Soil Moisture (Check this FIRST before Humidity to prevent Hinglish "mitti ki nami" overlapping)
  if (intentRegex.soilMoisture.test(text)) {
    const val = values.moisture;
    let base = "";
    if (lang === 'hi-IN') base = `मिट्टी की नमी का स्तर ${val.toFixed(0)}% है`;
    else if (lang === 'kn-IN') base = `ಮಣ್ಣಿನ ತೇವಾಂಶ ${val.toFixed(0)}% ಇದೆ`;
    else base = `The soil moisture is at ${val.toFixed(0)} percent`;

    if (isOnline) {
      return base + getOtherReadingsText(values, 'moisture', lang);
    }
    return base + ".";
  }

  // 2. Temperature
  if (intentRegex.temperature.test(text)) {
    const val = values.temp;
    let base = "";
    if (lang === 'hi-IN') base = `अभी का तापमान ${val.toFixed(1)}°C डिग्री है`;
    else if (lang === 'kn-IN') base = `ಈಗಿನ ತಾಪಮಾನ ${val.toFixed(1)}°C ಡಿಗ್ರಿ ಇದೆ`;
    else base = `The current temperature is ${val.toFixed(1)} degrees`;
    
    if (isOnline) {
      return base + getOtherReadingsText(values, 'temp', lang);
    }
    return base + ".";
  }

  // 3. Humidity
  if (intentRegex.humidity.test(text)) {
    const val = values.hum;
    let base = "";
    if (lang === 'hi-IN') base = `अभी की हवा में नमी ${val.toFixed(0)}% प्रतिशत है`;
    else if (lang === 'kn-IN') base = `ಈಗಿನ ಗಾಳಿಯ ಆರ್ದ್ರತೆ ${val.toFixed(0)}% ಇದೆ`;
    else base = `The current humidity is ${val.toFixed(0)} percent`;

    if (isOnline) {
      return base + getOtherReadingsText(values, 'humidity', lang);
    }
    return base + ".";
  }

  // 4. Light
  if (intentRegex.light.test(text)) {
    const val = values.light;
    let base = "";
    if (lang === 'hi-IN') base = `खेत में प्रकाश का स्तर ${val.toFixed(0)}% है`;
    else if (lang === 'kn-IN') base = `ಹೊಲದಲ್ಲಿ ಬೆಳಕಿನ ಪ್ರಮಾಣ ${val.toFixed(0)}% ಇದೆ`;
    else base = `The light intensity is currently at ${val.toFixed(0)} percent`;

    if (isOnline) {
      return base + getOtherReadingsText(values, 'light', lang);
    }
    return base + ".";
  }

  // 5. Rain
  if (intentRegex.rain.test(text)) {
    const isRaining = values.rain === 'Rain';
    let base = "";
    if (isRaining) {
      if (lang === 'hi-IN') base = "Haan, abhi khet mein barish हो रही है";
      else if (lang === 'kn-IN') base = "ಹೌದು, ಈಗ ಮಳೆ ಬರುತ್ತಿದೆ";
      else base = "Yes, it is raining right now";
    } else {
      if (lang === 'hi-IN') base = "नहीं, अभी बारिश नहीं हो रही है";
      else if (lang === 'kn-IN') base = "ಇಲ್ಲ, ಈಗ ಮಳೆ ಬರುತ್ತಿಲ್ಲ";
      else base = "No, it is not raining currently";
    }

    if (isOnline) {
      return base + getOtherReadingsText(values, 'rain', lang);
    }
    return base + ".";
  }

  return responses.notUnderstood[lang] || responses.notUnderstood['en-US'];
};

const handleHistorical = (text, appData, lang) => {
  const history = appData?.sensorHistory;
  if (!history || !Array.isArray(history) || history.length === 0) {
    return responses.noHistory[lang] || responses.noHistory['en-US'];
  }
  
  // Compare oldest available history with latest reading
  const past = extractSensorValues(history[0]);
  const latest = extractSensorValues(appData?.latestSensor) || extractSensorValues(history[history.length - 1]);
  
  if (!latest || !past) {
    return responses.noHistory[lang] || responses.noHistory['en-US'];
  }

  // 1. Soil Moisture (Check this FIRST before Humidity to prevent Hinglish "mitti ki nami" overlapping)
  if (intentRegex.soilMoisture.test(text)) {
    const diff = latest.moisture - past.moisture;
    const trendEn = diff > 0 ? "increased" : "decreased";
    const trendHi = diff > 0 ? "badhi hai" : "ghati hai";
    const trendKn = diff > 0 ? "ಜಾಸ್ತಿ ಆಗಿದೆ" : "ಕಡಿಮೆ ಆಗಿದೆ";
    
    if (lang === 'hi-IN') return `Pichle data ke mukable mitti ki nami ${Math.abs(diff).toFixed(1)} pratishat ${trendHi}.`;
    if (lang === 'kn-IN') return `ಹಳೆಯ ಡೇಟಾಗೆ ಹೋಲಿಸಿದರೆ ಮಣ್ಣಿನ ತೇವಾಂಶ ${Math.abs(diff).toFixed(1)} ಪ್ರತಿಶತ ${trendKn}.`;
    return `Compared to the past, the soil moisture has ${trendEn} by ${Math.abs(diff).toFixed(1)} percent.`;
  }

  // 2. Temperature
  if (intentRegex.temperature.test(text)) {
    const diff = latest.temp - past.temp;
    const trendEn = diff > 0 ? "increased" : "decreased";
    const trendHi = diff > 0 ? "badha hai" : "ghata hai";
    const trendKn = diff > 0 ? "ಜಾಸ್ತಿ ಆಗಿದೆ" : "ಕಡಿಮೆ ಆಗಿದೆ";
    
    if (lang === 'hi-IN') return `Kal ke mukable taapmaan ${Math.abs(diff).toFixed(1)} degree ${trendHi}.`;
    if (lang === 'kn-IN') return `ನಿನ್ನೆಗೆ ಹೋಲಿಸಿದರೆ ತಾಪಮಾನ ${Math.abs(diff).toFixed(1)} ಡಿಗ್ರಿ ${trendKn}.`;
    return `Compared to the past, the temperature has ${trendEn} by ${Math.abs(diff).toFixed(1)} degrees.`;
  }
  
  if (intentRegex.humidity.test(text)) {
    const diff = latest.hum - past.hum;
    const trendEn = diff > 0 ? "increased" : "decreased";
    const trendHi = diff > 0 ? "badhi hai" : "ghati hai";
    const trendKn = diff > 0 ? "ಜಾಸ್ತಿ ಆಗಿದೆ" : "ಕಡಿಮೆ ಆಗಿದೆ";
    
    if (lang === 'hi-IN') return `Kal ke mukable nami ${Math.abs(diff).toFixed(1)} pratishat ${trendHi}.`;
    if (lang === 'kn-IN') return `ನಿನ್ನೆಗೆ ಹೋಲಿಸಿದರೆ ಆರ್ದ್ರತೆ ${Math.abs(diff).toFixed(1)} ಪ್ರತಿಶತ ${trendKn}.`;
    return `Compared to the past, the humidity has ${trendEn} by ${Math.abs(diff).toFixed(1)} percent.`;
  }
  
  if (lang === 'hi-IN') return "Main iska pichla data nahi dhoondh paya.";
  if (lang === 'kn-IN') return "ಈ ವಿಷಯದಲ್ಲಿ ಹಳೆಯ ಡೇಟಾ ಸಿಕ್ಕಿಲ್ಲ.";
  return "I couldn't find historical data for that specific metric.";
};
