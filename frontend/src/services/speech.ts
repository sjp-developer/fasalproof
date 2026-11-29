import { Language } from '../types';

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  hasTamilVoice: boolean;
  isSecureContext: boolean;
  mediaDevicesSupported: boolean;
}

export type RecognitionLanguage = 'ta-IN' | 'en-IN';

interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string; message?: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string; confidence: number };
  }>;
}

let speechUtteranceGen = 0;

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
  const isSecureContext =
    typeof window !== 'undefined' ? window.isSecureContext !== false : true;
  const mediaDevicesSupported =
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);

  let hasTamilVoice = false;
  if (synthesisSupported) {
    try {
      const voices = window.speechSynthesis.getVoices();
      hasTamilVoice = voices.some((v) => v.lang.toLowerCase().startsWith('ta'));
    } catch {
      hasTamilVoice = false;
    }
  }
  return {
    recognitionSupported,
    synthesisSupported,
    hasTamilVoice,
    isSecureContext,
    mediaDevicesSupported,
  };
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
  const currentGen = ++speechUtteranceGen;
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
    utter.onstart = () => {
      if (currentGen === speechUtteranceGen) onStart?.();
    };
    utter.onend = () => {
      if (currentGen === speechUtteranceGen) onEnd?.();
    };
    utter.onerror = () => {
      if (currentGen === speechUtteranceGen) onEnd?.();
    };
    window.speechSynthesis.speak(utter);
  } catch {
    if (currentGen === speechUtteranceGen) onEnd?.();
  }
}

export function stopSpeaking(): void {
  speechUtteranceGen += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

export async function startMicLevelMonitor(
  onLevel: (levelPct: number) => void
): Promise<{ stop: () => void; error?: string }> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.mediaDevices ||
    !navigator.mediaDevices.getUserMedia
  ) {
    return { stop: () => {} };
  }

  let stream: MediaStream | null = null;
  let audioCtx: AudioContext | null = null;
  let rafId = 0;

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
      video: false,
    });

    const AudioCtxCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;

    if (AudioCtxCtor) {
      audioCtx = new AudioCtxCtor();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        const pct = Math.min(100, Math.round((avg / 90) * 100));
        onLevel(pct);
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    return {
      stop: () => {
        if (rafId) cancelAnimationFrame(rafId);
        onLevel(0);
        stream?.getTracks().forEach((t) => t.stop());
        if (audioCtx && audioCtx.state !== 'closed') {
          audioCtx.close().catch(() => {});
        }
      },
    };
  } catch (err) {
    const msg = err instanceof Error ? err.name || err.message : 'mic_denied';
    return { stop: () => {}, error: msg };
  }
}

export function startListening(options: {
  lang: Language;
  recognitionLang?: RecognitionLanguage;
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

  let activeRec: BrowserSpeechRecognition | null = null;
  let stoppedByUser = false;
  let committed = false;
  let finalBuffer = '';
  let latestInterim = '';
  let currentLang: RecognitionLanguage =
    options.recognitionLang || (options.lang === 'ta' ? 'ta-IN' : 'en-IN');

  const commitIfAny = () => {
    if (committed) return;
    const combined = `${finalBuffer} ${latestInterim}`.trim();
    if (combined) {
      committed = true;
      options.onFinal(combined);
    }
  };

  const launch = (recLang: RecognitionLanguage, allowFallback: boolean) => {
    const recognition = new Ctor();
    activeRec = recognition;
    recognition.lang = recLang;
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || '';
        if (res.isFinal) {
          finalBuffer = `${finalBuffer} ${piece}`.trim();
        } else {
          interim = `${interim} ${piece}`.trim();
        }
      }
      latestInterim = interim;
      const live = `${finalBuffer} ${latestInterim}`.trim();
      if (live) options.onInterim(live);
    };

    recognition.onerror = (ev) => {
      const errCode = ev.error || 'recognition_error';
      if (
        errCode === 'language-not-supported' &&
        allowFallback &&
        recLang === 'ta-IN'
      ) {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
        currentLang = 'en-IN';
        launch('en-IN', false);
        return;
      }
      if (errCode === 'aborted' && stoppedByUser) {
        commitIfAny();
        return;
      }
      options.onError(errCode);
    };

    recognition.onend = () => {
      // If browser ended after capturing interim/final speech, flush it instead of dropping it
      commitIfAny();
      options.onEnd();
    };

    try {
      recognition.start();
    } catch {
      options.onError('start_failed');
      options.onEnd();
    }
  };

  launch(currentLang, true);

  return () => {
    stoppedByUser = true;
    try {
      activeRec?.stop();
    } catch {
      commitIfAny();
      options.onEnd();
    }
  };
}
