import { Language } from '../types';

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  hasTamilVoice: boolean;
  tamilVoiceName: string | null;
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

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

let speechUtteranceGen = 0;
let sharedAudio: HTMLAudioElement | null = null;
const ttsBlobCache = new Map<string, string>();
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof Audio === 'undefined') return null;
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

/** Call synchronously inside a click/tap handler so Chrome permits async TTS audio afterwards. */
export function unlockAudioPlayback(): void {
  const audio = getSharedAudio();
  if (!audio) return;
  try {
    if (!audio.src || audio.paused) {
      audio.src = SILENT_WAV_DATA_URI;
      audio.volume = 0.01;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.volume = 1;
        }).catch(() => {
          audio.volume = 1;
        });
      }
    }
  } catch {
    // ignore
  }
}

function getRecognitionConstructor(): (new () => BrowserSpeechRecognition) | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function findBestVoice(voices: SpeechSynthesisVoice[], lang: Language): SpeechSynthesisVoice | undefined {
  if (lang === 'ta') {
    const tamilVoices = voices.filter(
      (v) =>
        v.lang.toLowerCase().startsWith('ta') ||
        v.name.toLowerCase().includes('tamil') ||
        v.name.toLowerCase().includes('valluvar') ||
        v.name.toLowerCase().includes('pallavi') ||
        v.name.includes('தமிழ்')
    );
    return (
      tamilVoices.find((v) => v.name.toLowerCase().includes('natural') || v.name.toLowerCase().includes('google')) ||
      tamilVoices[0]
    );
  }

  return (
    voices.find((v) => v.lang.toLowerCase() === 'en-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en-in')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'))
  );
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

  let tamilVoice: SpeechSynthesisVoice | undefined;
  if (synthesisSupported) {
    try {
      const voices = window.speechSynthesis.getVoices();
      tamilVoice = findBestVoice(voices, 'ta');
    } catch {
      tamilVoice = undefined;
    }
  }

  return {
    recognitionSupported,
    synthesisSupported,
    hasTamilVoice: Boolean(tamilVoice),
    tamilVoiceName: tamilVoice?.name || null,
    isSecureContext,
    mediaDevicesSupported,
  };
}

export function subscribeVoicesChanged(callback: (caps: SpeechCapabilities) => void): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return () => {};
  }
  const handler = () => callback(detectSpeechCapabilities());
  window.speechSynthesis.addEventListener?.('voiceschanged', handler);
  return () => {
    window.speechSynthesis.removeEventListener?.('voiceschanged', handler);
  };
}

function cleanupActiveAudio(): void {
  const audio = sharedAudio;
  if (audio) {
    try {
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
    } catch {
      // ignore
    }
  }
}

async function playBackendNeuralTts(
  text: string,
  lang: Language,
  rate: number,
  currentGen: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<'ok' | 'not_found' | 'blocked' | 'unavailable'> {
  try {
    const cacheKey = `${lang}|${rate.toFixed(2)}|${text}`;
    let url = ttsBlobCache.get(cacheKey);
    if (!url) {
      const res = await fetch(`${API_BASE}/voice/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, lang, rate }),
      });
      if (res.status === 404) return 'not_found';
      if (!res.ok || currentGen !== speechUtteranceGen) {
        return 'unavailable';
      }
      const blob = await res.blob();
      if (!blob.size || currentGen !== speechUtteranceGen) {
        return 'unavailable';
      }
      url = URL.createObjectURL(blob);
      ttsBlobCache.set(cacheKey, url);
    }

    if (currentGen !== speechUtteranceGen) return 'unavailable';
    cleanupActiveAudio();
    const audio = getSharedAudio();
    if (!audio) return 'unavailable';

    audio.volume = 1;
    audio.src = url;
    audio.onplay = () => {
      if (currentGen === speechUtteranceGen) onStart?.();
    };
    audio.onended = () => {
      cleanupActiveAudio();
      if (currentGen === speechUtteranceGen) onEnd?.();
    };
    audio.onerror = () => {
      cleanupActiveAudio();
      if (currentGen === speechUtteranceGen) onEnd?.();
    };
    try {
      await audio.play();
      return 'ok';
    } catch (playErr) {
      cleanupActiveAudio();
      if (playErr instanceof Error && playErr.name === 'NotAllowedError') {
        return 'blocked';
      }
      return 'unavailable';
    }
  } catch {
    return 'unavailable';
  }
}

export function speakText(
  text: string,
  lang: Language,
  rate = 0.95,
  onStart?: () => void,
  onEnd?: () => void,
  onNotice?: (
    code: 'TAMIL_VOICE_MISSING' | 'USING_NEURAL_TTS' | 'BACKEND_NEEDS_RESTART' | 'AUDIO_BLOCKED'
  ) => void
): void {
  const currentGen = ++speechUtteranceGen;
  cleanupActiveAudio();

  const hasBrowserSynth = typeof window !== 'undefined' && 'speechSynthesis' in window;
  if (hasBrowserSynth) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }

  const voices = hasBrowserSynth ? window.speechSynthesis.getVoices() : [];
  const matchedVoice = findBestVoice(voices, lang);

  // If Tamil is requested and the browser has NO native Tamil TTS voice (e.g. Desktop Windows Chrome),
  // use the free neural Tamil TTS endpoint (/api/voice/tts) instead of letting an English voice skip Tamil text.
  if (lang === 'ta' && !matchedVoice) {
    playBackendNeuralTts(text, lang, rate, currentGen, onStart, onEnd).then((status) => {
      if (currentGen !== speechUtteranceGen) return;
      if (status === 'ok') {
        onNotice?.('USING_NEURAL_TTS');
        return;
      }
      if (status === 'blocked') {
        onNotice?.('AUDIO_BLOCKED');
      } else if (status === 'not_found') {
        onNotice?.('BACKEND_NEEDS_RESTART');
      } else {
        onNotice?.('TAMIL_VOICE_MISSING');
      }
      onEnd?.();
    });
    return;
  }

  if (!hasBrowserSynth) {
    playBackendNeuralTts(text, lang, rate, currentGen, onStart, onEnd).then((status) => {
      if (status !== 'ok' && currentGen === speechUtteranceGen) onEnd?.();
    });
    return;
  }

  try {
    const utter = new SpeechSynthesisUtterance(text);
    if (matchedVoice) {
      utter.voice = matchedVoice;
    }
    utter.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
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
  cleanupActiveAudio();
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
  onLanguageFallback?: (nextLang: RecognitionLanguage) => void;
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
        options.onLanguageFallback?.('en-IN');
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
