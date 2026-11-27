import { Language } from '../types';

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  hasTamilVoice: boolean;
}

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

function getRecognitionConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function detectSpeechCapabilities(): SpeechCapabilities {
  const recognitionSupported = Boolean(getRecognitionConstructor());
  const synthesisSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  let hasTamilVoice = false;
  if (synthesisSupported) {
    try {
      const voices = window.speechSynthesis.getVoices();
      hasTamilVoice = voices.some((v) => v.lang.toLowerCase().startsWith('ta'));
    } catch {
      hasTamilVoice = false;
    }
  }
  return { recognitionSupported, synthesisSupported, hasTamilVoice };
}

export function speakText(
  text: string,
  lang: Language,
  rate = 0.95,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const targetLang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    const matching = voices.find((v) =>
      v.lang.toLowerCase().startsWith(lang === 'ta' ? 'ta' : 'en-in')
    );
    if (matching) {
      utter.voice = matching;
    }
    utter.lang = targetLang;
    utter.rate = rate;
    utter.onstart = () => onStart?.();
    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utter);
  } catch {
    onEnd?.();
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export function startListening(options: {
  lang: Language;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}): () => void {
  const Ctor = getRecognitionConstructor();
  if (!Ctor) {
    options.onError('SPEECH_UNSUPPORTED');
    options.onEnd();
    return () => {};
  }

  const recognition = new Ctor();
  recognition.lang = options.lang === 'ta' ? 'ta-IN' : 'en-IN';
  recognition.interimResults = true;
  recognition.continuous = false;
  recognition.maxAlternatives = 1;

  let deliveredFinal = false;

  recognition.onresult = (event) => {
    let interim = '';
    let finalText = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) {
        finalText += res[0].transcript;
      } else {
        interim += res[0].transcript;
      }
    }
    if (interim) options.onInterim(interim);
    if (finalText.trim()) {
      deliveredFinal = true;
      options.onFinal(finalText.trim());
    }
  };

  recognition.onerror = (ev) => {
    options.onError(ev.error || 'recognition_error');
  };

  recognition.onend = () => {
    if (!deliveredFinal) {
      options.onEnd();
    } else {
      options.onEnd();
    }
  };

  try {
    recognition.start();
  } catch {
    options.onError('start_failed');
    options.onEnd();
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      // ignore
    }
  };
}
