const VOICE_LOCALE_MAP = {
  en: 'en-IN',
  hi: 'hi-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  kn: 'kn-IN',
  pa: 'pa-IN',
};

export function isVoiceSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

export function startVoiceSearch({ langCode = 'en', onResult, onError, onEnd }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    if (onError) onError('Voice search is not supported in this browser. Try Chrome or Edge.');
    if (onEnd) onEnd();
    return null;
  }

  const recognition = new SpeechRec();
  recognition.lang = VOICE_LOCALE_MAP[langCode] || 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event) => {
    const transcript = event?.results?.[0]?.[0]?.transcript?.trim() || '';
    if (transcript && onResult) {
      onResult(transcript);
    }
  };

  recognition.onerror = (event) => {
    if (onError) {
      const code = event?.error;
      if (code === 'not-allowed') {
        onError('Microphone access was blocked. Allow mic permission to use voice search.');
      } else if (code !== 'aborted') {
        onError('Could not hear clearly. Please try speaking again.');
      }
    }
  };

  recognition.onend = () => {
    if (onEnd) onEnd();
  };

  try {
    recognition.start();
    return recognition;
  } catch {
    if (onEnd) onEnd();
    return null;
  }
}
