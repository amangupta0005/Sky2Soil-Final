import React, { useState, useEffect, useRef } from 'react';
import { Mic, Loader2, MessageSquare, X, Send } from 'lucide-react';
import { processVoiceInput } from '../aiEngine';
import { getAiAssistantChat } from '../lib/api';

export default function FloatingVoiceAssistant({ appData }) {
  const [isOpen, setIsOpen] = useState(false);
  const [chatLang, setChatLang] = useState('en-US');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, sender: 'ai', text: "Hello! I am your Farmer's Companion. You can speak to me or type your questions below." }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);

  // Mutable ref to capture the latest handleUserInput function and prevent stale closures in recognition listeners
  const handleUserInputRef = useRef(null);
  
  // Guard flag to ensure only one final transcription is submitted per microphone session
  const hasSubmittedRef = useRef(false);

  // Keep handleUserInputRef updated with the fresh closure scope on every render
  useEffect(() => {
    handleUserInputRef.current = handleUserInput;
  });

  // Update initial greeting when language changes (if it's the only message)
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 1) {
      const greetings = {
        'en-US': "Hello! I am your Farmer's Companion. You can speak to me or type your questions below.",
        'hi-IN': "Namaste! Main aapka Kisan Saathi hoon. Aap mujhse khet ke baare mein pooch sakte hain.",
        'kn-IN': "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ ರೈತ ಮಿತ್ರ. ನಿಮ್ಮ ಹೊಲದ ಬಗ್ಗೆ ನನ್ನನ್ನು ಕೇಳಬಹುದು."
      };
      setMessages([{ id: 1, sender: 'ai', text: greetings[chatLang] || greetings['en-US'] }]);
    }
  }, [chatLang]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isLoading]);

  // Synchronize Speech Recognition language dynamically with chat selector (mapping en-US to en-IN for Indian accent accuracy)
  useEffect(() => {
    if (recognitionRef.current) {
      recognitionRef.current.lang = chatLang === 'en-US' ? 'en-IN' : chatLang;
    }
  }, [chatLang]);

  // Initialize Speech Recognition once on mount
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = chatLang === 'en-US' ? 'en-IN' : chatLang; 

      recognitionRef.current.onstart = () => {
        setIsListening(true);
      };
      
      recognitionRef.current.onresult = (event) => {
        // Prevent processing multiple result events within the same session
        if (hasSubmittedRef.current) return;

        const resultIndex = event.resultIndex;
        const result = event.results[resultIndex];
        
        if (result.isFinal) {
          hasSubmittedRef.current = true; // Lock further submissions for this session
          recognitionRef.current.stop();
          setIsListening(false);
          
          const transcript = result[0].transcript.trim();
          if (transcript && handleUserInputRef.current) {
            handleUserInputRef.current(transcript);
          }
        }
      };

      recognitionRef.current.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setIsListening(false);
        if (event.error === 'network') {
          setMessages(prev => [...prev, {
            id: Date.now(),
            sender: 'ai',
            text: "Voice input (Speech-to-Text) requires an active internet connection to translate audio. Please type your question in the box below while offline!"
          }]);
        }
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  const handleUserInput = async (text) => {
    setIsListening(false);
    if (!text.trim()) return;

    // Append user message
    setMessages(prev => [...prev, { id: Date.now(), sender: 'user', text }]);
    setIsLoading(true);
    
    try {
      // 1. Attempt to fetch online response from Gemini API via Express backend
      let responseText = await getAiAssistantChat(text, appData);
      
      // 2. Fall back to local regex matching engine if backend returns null
      if (!responseText) {
        responseText = processVoiceInput(text, appData, chatLang);
      }

      setMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: responseText }]);
      speakResponse(responseText, chatLang);
    } catch (err) {
      console.warn("Gemini online assistant query failed. Invoking local fallback...", err);
      const fallbackText = processVoiceInput(text, appData, chatLang);
      setMessages(prev => [...prev, { id: Date.now(), sender: 'ai', text: fallbackText }]);
      speakResponse(fallbackText, chatLang);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    handleUserInput(inputValue);
    setInputValue('');
  };

  const transliterateDevanagariToRoman = (text) => {
    const dictionary = [
      ["अभी का तापमान", "Abhi ka taapmaan"],
      ["अभी की हवा में नमी", "Abhi ki hawa mein nami"],
      ["खेत में प्रकाश का स्तर", "Khet mein prakash ka level"],
      ["अन्य सेंसर रीडिंग", "Anya sensor readings"],
      ["हवा की नमी", "hawa ki nami"],
      ["मिट्टी की नमी", "mitti ki nami"],
      ["वर्षा स्थिति", "varsha sthiti"],
      ["प्रतिशत है", "percent hai"],
      ["डिग्री है", "degree hai"],
      ["का स्तर", "ka level"],
      ["तापमान", "taapmaan"],
      ["नमी", "nami"],
      ["प्रकाश", "prakash"],
      ["डिग्री", "degree"],
      ["प्रतिशत", "percent"],
      ["है", "hai"]
    ];

    let romanized = text;
    dictionary.forEach(([hindi, roman]) => {
      romanized = romanized.replaceAll(hindi, roman);
    });

    // Strip remaining Devanagari characters
    romanized = romanized.replace(/[\u0900-\u097F]/g, "");
    return romanized;
  };

  const speakResponse = (text, lang) => {
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    let utteranceText = text;
    let utteranceLang = lang;
    const voices = window.speechSynthesis.getVoices();

    const isKannada = /[\u0C80-\u0CFF]/.test(text) || lang === 'kn-IN' || text.includes('ide') || text.includes('agide') || text.includes('ondu') || text.includes('ತಾಪಮಾನ');
    const isHindi = /[\u0900-\u097F]/.test(text) || lang === 'hi-IN' || text.includes('hai') || text.includes('hoon') || text.includes('khet');

    let selectedVoice = null;

    if (isKannada) {
      utteranceLang = 'kn-IN';
      const knVoice = voices.find(v => v.lang.startsWith('kn') || v.name.toLowerCase().includes('kannada') || v.name.toLowerCase().includes('kn'));
      if (knVoice) {
        selectedVoice = knVoice;
      }
    } else if (isHindi) {
      const hiVoice = voices.find(v => v.lang.startsWith('hi') || v.name.toLowerCase().includes('hindi') || v.name.toLowerCase().includes('hi'));
      if (hiVoice) {
        utteranceLang = 'hi-IN';
        selectedVoice = hiVoice;
      } else {
        // Fallback: No local Hindi voice installed. Transliterate Devanagari to Romanized Hinglish read by English voice
        utteranceText = transliterateDevanagariToRoman(text);
        utteranceLang = 'en-US';
        const enVoice = voices.find(v => v.lang.startsWith('en') || v.name.toLowerCase().includes('english'));
        if (enVoice) {
          selectedVoice = enVoice;
        }
      }
    } else {
      utteranceLang = 'en-US';
      const enVoice = voices.find(v => v.lang.startsWith('en') || v.name.toLowerCase().includes('english'));
      if (enVoice) {
        selectedVoice = enVoice;
      }
    }

    const utterance = new SpeechSynthesisUtterance(utteranceText);
    utterance.lang = utteranceLang;
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (e) => {
      console.warn("Speech synthesis error:", e);
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
    } else {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }
      hasSubmittedRef.current = false; // Reset submission lock for the new session
      recognitionRef.current?.start();
    }
  };

  return (
    <>
      {/* Floating Chat Window */}
      {isOpen && (
        <div style={{
          position: 'fixed',
          bottom: '100px',
          right: '24px',
          width: '350px',
          height: '500px',
          backgroundColor: 'white',
          borderRadius: '12px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 9999,
          overflow: 'hidden',
          border: '1px solid #e5e7eb'
        }}>
          {/* Header */}
          <div style={{
            padding: '16px',
            backgroundColor: '#16a34a',
            color: 'white',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: '600'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {isSpeaking || isLoading ? <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> : <MessageSquare size={18} />}
              {chatLang === 'hi-IN' ? "Kisan Saathi" : chatLang === 'kn-IN' ? "ರೈತ ಮಿತ್ರ" : "Farmer's Companion"}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <select 
                value={chatLang}
                onChange={(e) => {
                  setChatLang(e.target.value);
                }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: '1px solid rgba(255,255,255,0.4)',
                  color: 'white',
                  borderRadius: '4px',
                  padding: '2px 4px',
                  fontSize: '12px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="en-US" style={{ color: 'black' }}>EN</option>
                <option value="hi-IN" style={{ color: 'black' }}>HI</option>
                <option value="kn-IN" style={{ color: 'black' }}>KN</option>
              </select>
              <button 
                onClick={() => setIsOpen(false)}
                style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer', display: 'flex' }}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Message List */}
          <div style={{
            flex: 1,
            padding: '16px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            backgroundColor: '#f9fafb'
          }}>
            {messages.map(msg => (
              <div key={msg.id} style={{
                alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                backgroundColor: msg.sender === 'user' ? '#16a34a' : '#e5e7eb',
                color: msg.sender === 'user' ? 'white' : '#1f2937',
                padding: '10px 14px',
                borderRadius: '12px',
                maxWidth: '80%',
                fontSize: '14px',
                lineHeight: '1.4'
              }}>
                {msg.text}
              </div>
            ))}
            
            {/* Visual Thinking State */}
            {isLoading && (
              <div style={{
                alignSelf: 'flex-start',
                backgroundColor: '#e5e7eb',
                color: '#6b7280',
                padding: '10px 14px',
                borderRadius: '12px',
                maxWidth: '80%',
                fontSize: '13px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <Loader2 size={16} style={{ animation: 'spin 1.5s linear infinite' }} />
                <span>Companion is thinking...</span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form onSubmit={handleTextSubmit} style={{
            padding: '12px',
            borderTop: '1px solid #e5e7eb',
            display: 'flex',
            gap: '8px',
            alignItems: 'center',
            backgroundColor: 'white'
          }}>
            <button
              type="button"
              onClick={toggleListening}
              disabled={!recognitionRef.current || isLoading}
              style={{
                background: 'transparent',
                border: 'none',
                color: isListening ? '#ef4444' : '#6b7280',
                cursor: (recognitionRef.current && !isLoading) ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '8px',
                borderRadius: '50%',
                backgroundColor: isListening ? '#fee2e2' : 'transparent',
                transition: 'all 0.2s',
                animation: isListening ? 'pulse 1.5s infinite' : 'none'
              }}
              title={recognitionRef.current ? "Click to speak" : "Voice not supported"}
            >
              <Mic size={20} />
            </button>
            <input 
              type="text" 
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              disabled={isLoading}
              placeholder={chatLang === 'hi-IN' ? "Khet ke baare mein puchein..." : chatLang === 'kn-IN' ? "ಹೊಲದ ಬಗ್ಗೆ ಕೇಳಿ..." : "Ask me about your farm..."}
              style={{
                flex: 1,
                padding: '10px 14px',
                borderRadius: '20px',
                border: '1px solid #d1d5db',
                outline: 'none',
                fontSize: '14px',
                backgroundColor: isLoading ? '#f3f4f6' : 'white',
                color: isLoading ? '#9ca3af' : 'var(--text)'
              }}
            />
            <button 
              type="submit"
              disabled={!inputValue.trim() || isLoading}
              style={{
                background: '#16a34a',
                border: 'none',
                color: 'white',
                cursor: (inputValue.trim() && !isLoading) ? 'pointer' : 'not-allowed',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '10px',
                borderRadius: '50%',
                opacity: (inputValue.trim() && !isLoading) ? 1 : 0.5
              }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999 }}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          style={{
            padding: '16px',
            borderRadius: '50%',
            boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            backgroundColor: '#16a34a',
            color: 'white',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 'none',
            transition: 'all 0.2s',
            transform: isOpen ? 'scale(0.9)' : 'scale(1)'
          }}
          title="Open AI Companion"
        >
          {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
        </button>
      </div>
      
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: .5; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </>
  );
}
