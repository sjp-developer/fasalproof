import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Square,
  Undo2,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { labelForCrop, labelForDamage, t } from '../i18n/translations';
import { api } from '../services/api';
import {
  detectSpeechCapabilities,
  RecognitionLanguage,
  speakText,
  startListening,
  startMicLevelMonitor,
  stopSpeaking,
  subscribeVoicesChanged,
  unlockAudioPlayback,
} from '../services/speech';
import {
  advanceConversation,
  createInitialConversationState,
  getSuggestedReplies,
} from '../services/voiceStateMachine';
import { TN_DISTRICTS_LIST, TN_VILLAGES_LIST } from '../data/tnLocations';
import { ConversationState } from '../types';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

export const VoiceConversationPage: React.FC = () => {
  const {
    lang,
    activeReport,
    createNewReport,
    saveReportDraft,
    a11y,
    isOffline,
  } = useApp();
  const navigate = useNavigate();

  const [convState, setConvState] = useState<ConversationState>(() =>
    activeReport?.conversation_state || createInitialConversationState(lang)
  );
  const [voiceMode, setVoiceMode] = useState<'idle' | 'listening' | 'processing' | 'speaking'>('idle');
  const [recLang, setRecLang] = useState<RecognitionLanguage>(lang === 'ta' ? 'ta-IN' : 'en-IN');
  const [pickerDistrict, setPickerDistrict] = useState<string>('Thanjavur');
  const [micLevel, setMicLevel] = useState(0);
  const [interimText, setInterimText] = useState('');
  const [manualText, setManualText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [ttsModeLabel, setTtsModeLabel] = useState<string | null>(null);
  const [speechCaps, setSpeechCaps] = useState(() => detectSpeechCapabilities());

  const stopListeningRef = useRef<(() => void) | null>(null);
  const stopMonitorRef = useRef<(() => void) | null>(null);
  const convStateRef = useRef(convState);
  const activeReportRef = useRef(activeReport);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    convStateRef.current = convState;
  }, [convState]);

  useEffect(() => {
    activeReportRef.current = activeReport;
  }, [activeReport]);

  useEffect(() => {
    setRecLang(lang === 'ta' ? 'ta-IN' : 'en-IN');
  }, [lang]);

  // Ensure an active report exists and restore saved conversation state on report switch
  useEffect(() => {
    if (!activeReport) {
      createNewReport();
    } else if (activeReport.conversation_state && convStateRef.current.turns.length <= 1) {
      setConvState(activeReport.conversation_state);
    }
  }, [activeReport?.id, createNewReport]);

  useEffect(() => {
    const unsub = subscribeVoicesChanged((caps) => setSpeechCaps(caps));
    return () => {
      unsub();
      stopListeningRef.current?.();
      stopMonitorRef.current?.();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [convState.turns.length]);

  const speakAssistantReply = (text: string) => {
    if (!a11y.voiceOutput) return;
    setVoiceMode('speaking');
    speakText(
      text,
      lang,
      a11y.speechRate,
      () => setVoiceMode('speaking'),
      () => setVoiceMode((curr) => (curr === 'speaking' ? 'idle' : curr)),
      (notice) => {
        if (notice === 'USING_NEURAL_TTS') {
          setTtsModeLabel('Neural Tamil Audio (ta-IN-PallaviNeural)');
        } else if (notice === 'AUDIO_BLOCKED') {
          setErrorMsg(
            t(
              lang,
              'உலாவி ஒலி இயக்கத்தைத் தடுத்தது — செய்தியில் உள்ள "கேள்" (🔊) பொத்தானைத் தட்டவும்.',
              'Browser blocked autoplay — tap the speaker icon on the message to hear it.'
            )
          );
        } else if (notice === 'BACKEND_NEEDS_RESTART') {
          setErrorMsg(
            t(
              lang,
              'தமிழ் குரல் சேவை (/api/voice/tts) இயக்க Flask சேவையகத்தை (python wsgi.py) மீண்டும் தொடங்கவும்.',
              'Restart the Flask backend (python wsgi.py) to activate the /api/voice/tts Tamil neural voice endpoint.'
            )
          );
        } else if (notice === 'TAMIL_VOICE_MISSING') {
          setErrorMsg(
            t(
              lang,
              'இந்த உலாவியில் உள்ளூர் தமிழ் குரல் (Tamil TTS) இல்லை, மேலும் ஆன்லைன் தமிழ் குரல் சேவையை அணுக முடியவில்லை. தமிழ் குரலுக்கு Microsoft Edge உலாவியைப் பயன்படுத்தவும்.',
              'No local Tamil TTS voice in this browser and neural audio is unreachable offline. Use Microsoft Edge for built-in Tamil speech.'
            )
          );
        }
      }
    );
  };

  const handleUserUtterance = async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setVoiceMode('processing');
    setInterimText('');

    const targetReport = activeReportRef.current || (await createNewReport());

    let serverExtracted: Record<string, unknown> | undefined;
    if (!isOffline) {
      try {
        const parsed = await api.parseVoiceText(trimmed);
        serverExtracted = parsed.extracted;
      } catch {
        // Offline or unreachable backend: local deterministic parser still runs
      }
    }

    const { nextState, updatedFields, replyText } = advanceConversation(
      convStateRef.current,
      targetReport,
      trimmed,
      lang,
      serverExtracted
    );

    convStateRef.current = nextState;
    setConvState(nextState);

    try {
      const saved = await saveReportDraft(targetReport.id, {
        ...updatedFields,
        conversation_state: nextState,
        timeline_event_type:
          Object.keys(updatedFields).length > 0 ? 'VOICE_DETAILS_CAPTURED' : undefined,
      });
      activeReportRef.current = saved;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save draft');
    }

    setVoiceMode('idle');
    speakAssistantReply(replyText);
  };

  const formatRecognitionError = (reason: string): string => {
    if (reason === 'not-allowed' || reason === 'service-not-allowed') {
      return t(
        lang,
        'மைக்ரோஃபோன் அனுமதி மறுக்கப்பட்டது. உலாவி முகவரிப் பட்டியில் உள்ள பூட்டு/மைக் ஐகானில் அனுமதி வழங்கவும்.',
        'Microphone permission was denied. Allow microphone access in your browser address bar and try again.'
      );
    }
    if (reason === 'audio-capture') {
      return t(
        lang,
        'மைக்ரோஃபோன் சாதனம் கண்டறியப்படவில்லை. உங்கள் கணினி/தொலைபேசி மைக் இணைப்பைச் சரிபார்க்கவும்.',
        'No active microphone was detected. Check your system audio input device or use text input below.'
      );
    }
    if (reason === 'no-speech') {
      return t(
        lang,
        'குரல் எதுவும் கேட்கவில்லை. மைக் அருகில் தெளிவாகப் பேசவும், அல்லது "இப்போது அனுப்பு" / தட்டச்சு செய்யவும்.',
        'No speech was detected. Please speak closer to your microphone, switch ta-IN/en-IN, or type below.'
      );
    }
    if (reason === 'network') {
      return t(
        lang,
        'உலாவியின் ஆன்லைன் குரல் சேவையை இணைக்க முடியவில்லை (Edge/Brave/ஆஃப்லைன்). கீழே தட்டச்சு செய்யவும் அல்லது Chrome-இல் முயற்சிக்கவும்.',
        'Browser speech service network error (common in Brave/offline/restricted networks). Use Chrome with internet or type/tap below.'
      );
    }
    return t(
      lang,
      `குரல் பதிவில் சிக்கல் (${reason}). தட்டச்சு அல்லது மீண்டும் முயற்சிக்கவும்.`,
      `Microphone recognition issue (${reason}). You can type your response below.`
    );
  };

  const stopAllAudio = () => {
    stopListeningRef.current?.();
    stopListeningRef.current = null;
    stopMonitorRef.current?.();
    stopMonitorRef.current = null;
    setMicLevel(0);
  };

  const handleToggleMic = async () => {
    unlockAudioPlayback();
    if (voiceMode === 'listening') {
      stopAllAudio();
      setVoiceMode('idle');
      return;
    }

    stopSpeaking();
    setErrorMsg(null);
    setInterimText('');

    if (!speechCaps.isSecureContext) {
      setErrorMsg(
        t(
          lang,
          'பாதுகாப்பற்ற HTTP முகவரியில் மைக்ரோஃபோன் இயங்காது. http://localhost:5173 அல்லது HTTPS-இல் திறக்கவும்.',
          'Browser blocks microphone on non-HTTPS remote URLs. Open via http://localhost:5173 or HTTPS.'
        )
      );
      return;
    }

    if (!speechCaps.recognitionSupported) {
      setErrorMsg(
        t(
          lang,
          'இந்த உலாவியில் நேரடி குரல் உணர்தல் (SpeechRecognition) இல்லை. Chrome/Edge-இல் திறக்கவும் அல்லது கீழே தட்டச்சு செய்யவும்.',
          'Browser speech recognition is unavailable here (Firefox/unsupported browser). Open in Chrome/Edge or use text input below.'
        )
      );
      return;
    }

    // Request mic permission & start live volume meter so user immediately sees mic is hearing audio
    const monitor = await startMicLevelMonitor((lvl) => setMicLevel(lvl));
    if (monitor.error) {
      setErrorMsg(formatRecognitionError(monitor.error === 'NotAllowedError' ? 'not-allowed' : 'audio-capture'));
      return;
    }
    stopMonitorRef.current = monitor.stop;

    setVoiceMode('listening');
    stopListeningRef.current = startListening({
      lang,
      recognitionLang: recLang,
      onInterim: (txt) => setInterimText(txt),
      onFinal: (finalTxt) => {
        stopAllAudio();
        handleUserUtterance(finalTxt);
      },
      onError: (reason) => {
        stopAllAudio();
        setVoiceMode('idle');
        if (reason !== 'aborted') {
          setErrorMsg(formatRecognitionError(reason));
        }
      },
      onEnd: () => {
        stopMonitorRef.current?.();
        stopMonitorRef.current = null;
        setMicLevel(0);
        setVoiceMode((curr) => (curr === 'listening' ? 'idle' : curr));
      },
      onLanguageFallback: (nextLang) => {
        setRecLang(nextLang);
        setErrorMsg(
          t(
            lang,
            'உலாவி ta-IN குரல் உணர்தலை ஆதரிக்கவில்லை; en-IN (Tanglish/English) முறைக்கு மாற்றப்பட்டது.',
            'Browser does not support ta-IN voice recognition here; switched mic to en-IN (Tanglish/English).'
          )
        );
      },
    });
  };

  const handleSendManual = (e: React.FormEvent) => {
    e.preventDefault();
    unlockAudioPlayback();
    if (!manualText.trim()) return;
    const text = manualText;
    setManualText('');
    handleUserUtterance(text);
  };

  const handleResetConversation = async () => {
    stopSpeaking();
    stopAllAudio();
    const fresh = createInitialConversationState(lang);
    convStateRef.current = fresh;
    setConvState(fresh);
    if (activeReport) {
      await saveReportDraft(activeReport.id, { conversation_state: fresh });
    }
    speakAssistantReply(fresh.lastPrompt);
  };

  const extractedFields = [
    { label: t(lang, 'பயிர்', 'Crop'), value: activeReport?.crop ? labelForCrop(activeReport.crop, lang) : null },
    { label: t(lang, 'சேதம்', 'Damage'), value: activeReport?.damage_type ? labelForDamage(activeReport.damage_type, lang) : null },
    { label: t(lang, 'ஏக்கர்', 'Acreage'), value: activeReport?.acres ? `${activeReport.acres} acres` : null },
    { label: t(lang, 'தேதி', 'Incident Date'), value: activeReport?.incident_date },
    { label: t(lang, 'நேரம்', 'Time'), value: activeReport?.incident_time },
    { label: t(lang, 'ஊர்', 'Village'), value: activeReport?.village },
    { label: t(lang, 'மாவட்டம்', 'District'), value: activeReport?.district },
    { label: t(lang, 'சர்வே எண்', 'Survey No.'), value: activeReport?.survey_number },
    { label: t(lang, 'பாலிசி எண்', 'Policy No.'), value: activeReport?.policy_number },
    { label: t(lang, 'விவசாயி பெயர்', 'Farmer Name'), value: activeReport?.farmer_name },
    { label: t(lang, 'கைபேசி', 'Mobile'), value: activeReport?.mobile },
  ];

  const capturedCount = extractedFields.filter((f) => Boolean(f.value)).length;

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-6">
        <ReportFlowHeader />

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Voice Conversation Interface */}
          <div className="flex flex-col rounded-2xl border border-[#DCE4DC] bg-white shadow-soft lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFE9] px-5 py-4">
              <div>
                <h1 className="text-lg font-extrabold text-[#174D35]">
                  {t(lang, 'தமிழ் குரல் உதவியாளர்', 'Tamil Voice Assistant')}
                </h1>
                <p className="text-xs text-[#788078]">
                  {speechCaps.recognitionSupported
                    ? t(lang, `${recLang} குரல் அங்கீகாரம் தயார் (பேசவும் அல்லது தட்டச்சு செய்யவும்)`, `Speech recognition ready (${recLang})`)
                    : t(lang, 'குரல் அங்கீகாரம் இல்லை — தட்டச்சு & தமிழ் பொத்தான்கள் தயார்', 'Manual text & quick-tap mode active')}
                  {lang === 'ta' && (
                    <span className="ml-2 font-medium text-[#216B45]">
                      •{' '}
                      {speechCaps.hasTamilVoice
                        ? `Tamil TTS: ${speechCaps.tamilVoiceName}`
                        : ttsModeLabel || 'Tamil TTS: Neural fallback (/api/voice/tts)'}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  aria-label="Speech recognition language"
                  value={recLang}
                  onChange={(e) => setRecLang(e.target.value as RecognitionLanguage)}
                  className="rounded-lg border border-[#DCE4DC] bg-[#F7F8F3] px-2 py-1.5 text-xs font-semibold text-[#174D35]"
                >
                  <option value="ta-IN">Mic: தமிழ் (ta-IN)</option>
                  <option value="en-IN">Mic: English/Tanglish (en-IN)</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    speakAssistantReply(convState.lastPrompt);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2.5 py-1.5 text-xs font-semibold text-[#174D35] hover:bg-[#E8F0E7]"
                  title={t(lang, 'திரும்பக் கேள்', 'Repeat last prompt')}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {t(lang, 'திரும்ப', 'Repeat')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    unlockAudioPlayback();
                    handleUserUtterance('back');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2.5 py-1.5 text-xs font-semibold text-[#174D35] hover:bg-[#E8F0E7]"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  {t(lang, 'பின்னால்', 'Back')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
                    stopAllAudio();
                    setVoiceMode('idle');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2.5 py-1.5 text-xs font-semibold text-[#788078] hover:bg-red-50 hover:text-red-700"
                >
                  <Square className="h-3 w-3" />
                  {t(lang, 'நிறுத்து', 'Stop')}
                </button>
                <button
                  type="button"
                  onClick={handleResetConversation}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2 py-1.5 text-xs text-[#788078] hover:bg-[#F7F8F3]"
                  title="Reset conversation"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Conversation History */}
            <div className="max-h-[340px] flex-1 space-y-3 overflow-y-auto bg-[#F7F8F3]/60 p-5">
              {convState.turns.map((turn) => (
                <div
                  key={turn.id}
                  className={`flex ${turn.speaker === 'farmer' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm ${
                      turn.speaker === 'farmer'
                        ? 'bg-[#174D35] text-white'
                        : 'border border-[#DCE4DC] bg-white text-[#202820]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-tamil">{turn.text}</p>
                      {turn.speaker === 'assistant' && (
                        <button
                          type="button"
                          onClick={() => {
                            unlockAudioPlayback();
                            speakAssistantReply(turn.text);
                          }}
                          title={t(lang, 'ஒலி கேட்க', 'Listen')}
                          className="mt-0.5 shrink-0 rounded-lg p-1 text-[#216B45] hover:bg-[#E8F0E7]"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                    {turn.extractedKeys && turn.extractedKeys.length > 0 && (
                      <p className="mt-1 text-[11px] text-emerald-200">
                        Extracted: {turn.extractedKeys.join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              ))}
              {interimText && (
                <div className="flex justify-end">
                  <div className="rounded-2xl border border-dashed border-[#3D9460] bg-white px-4 py-2 text-xs italic text-[#216B45]">
                    {interimText}...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>

            {/* Mic & State Controls */}
            <div className="border-t border-[#ECEFE9] bg-white p-5">
              {errorMsg && (
                <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-col items-center">
                <div className="relative flex items-center justify-center">
                  {voiceMode === 'listening' && (
                    <span className="mic-pulse-ring absolute h-20 w-20 rounded-full bg-[#3D9460]/30" />
                  )}
                  <button
                    type="button"
                    onClick={handleToggleMic}
                    aria-label={voiceMode === 'listening' ? 'Stop listening' : 'Start speaking'}
                    className={`relative flex h-16 w-16 items-center justify-center rounded-full text-white shadow-md transition ${
                      voiceMode === 'listening'
                        ? 'bg-red-600 hover:bg-red-700'
                        : 'bg-[#174D35] hover:bg-[#216B45]'
                    }`}
                  >
                    {voiceMode === 'listening' ? (
                      <MicOff className="h-7 w-7" />
                    ) : (
                      <Mic className="h-7 w-7" />
                    )}
                  </button>
                </div>

                {voiceMode === 'listening' && (
                  <div className="mt-3 w-48">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8F0E7]">
                      <div
                        className="h-full bg-[#3D9460] transition-all duration-75"
                        style={{ width: `${Math.max(8, micLevel)}%` }}
                      />
                    </div>
                    <p className="mt-1 text-center text-[11px] text-[#525A52]">
                      {t(lang, 'பேச முடிந்ததும் சிவப்பு பொத்தானைத் தட்டவும்', 'Tap red button when done speaking')}
                    </p>
                  </div>
                )}

                <p className="mt-2 text-xs font-semibold text-[#216B45]">
                  {voiceMode === 'listening' && t(lang, `கேட்டுக்கொண்டிருக்கிறேன் (${recLang})... பேசுங்கள்`, `Listening (${recLang})... Speak now`)}
                  {voiceMode === 'processing' && t(lang, 'விவரங்களைப் பிரித்தெடுக்கிறேன்...', 'Extracting crop-loss details...')}
                  {voiceMode === 'speaking' && t(lang, 'பதில் வாசிக்கப்படுகிறது...', 'Speaking response...')}
                  {voiceMode === 'idle' && t(lang, 'பேச மைக்ரோஃபோனைத் தட்டவும் அல்லது கீழே தட்டச்சு செய்யவும்', 'Tap microphone to speak or type below')}
                </p>
              </div>

              {/* Dynamic Contextual Quick-Tap Phrases */}
              {getSuggestedReplies(convState, lang).length > 0 && (
                <div className="mt-4">
                  <p className="mb-1.5 text-[11px] font-semibold text-[#788078]">
                    {t(lang, 'விரைவு பதில்கள் (தட்டிப் பதிலளிக்கலாம்):', 'Quick-tap suggestions:')}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {getSuggestedReplies(convState, lang).map((phrase, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          unlockAudioPlayback();
                          handleUserUtterance(phrase);
                        }}
                        className="rounded-full border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-1 text-xs font-medium text-[#174D35] hover:bg-[#E8F0E7]"
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* All 38 TN Districts & Villages Quick Picker when asking location */}
              {(convState.currentField === 'village' || convState.currentField === 'district') && (
                <div className="mt-3 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#174D35]">
                      {t(
                        lang,
                        'தமிழ்நாடு மாவட்டங்கள் (38) & ஊர்கள் — தேர்ந்தெடுக்கவும் அல்லது எவ்வூரையும் தட்டச்சு செய்யவும்:',
                        'All 38 Tamil Nadu Districts & Villages (or speak/type any village):'
                      )}
                    </span>
                    <select
                      aria-label="Select Tamil Nadu District"
                      value={pickerDistrict}
                      onChange={(e) => {
                        const dist = e.target.value;
                        setPickerDistrict(dist);
                        if (convState.currentField === 'district') {
                          unlockAudioPlayback();
                          handleUserUtterance(dist);
                        }
                      }}
                      className="rounded-lg border border-[#DCE4DC] bg-white px-2.5 py-1 text-xs font-semibold text-[#174D35]"
                    >
                      {TN_DISTRICTS_LIST.map((d) => (
                        <option key={d.name} value={d.name}>
                          {lang === 'ta' ? `${d.ta} (${d.name})` : d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {convState.currentField === 'village' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {TN_VILLAGES_LIST.filter((v) => v.district === pickerDistrict).map((v) => {
                        const label = lang === 'ta' ? v.ta : v.village;
                        return (
                          <button
                            key={v.village}
                            type="button"
                            onClick={() => {
                              unlockAudioPlayback();
                              handleUserUtterance(label);
                            }}
                            className="rounded-full border border-[#DCE4DC] bg-white px-2.5 py-1 text-[11px] font-medium text-[#174D35] hover:bg-[#E8F0E7]"
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Manual Text Fallback */}
              <form onSubmit={handleSendManual} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={manualText}
                  onChange={(e) => setManualText(e.target.value)}
                  placeholder={t(
                    lang,
                    'தமிழ், Tanglish அல்லது ஆங்கிலத்தில் தட்டச்சு செய்யவும்...',
                    'Type in Tamil, Tanglish, or English...'
                  )}
                  className="flex-1 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3.5 py-2.5 text-sm outline-none focus:border-[#216B45] focus:bg-white"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#216B45] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#174D35]"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">{t(lang, 'அனுப்பு', 'Send')}</span>
                </button>
              </form>
            </div>
          </div>

          {/* Right: Live Extracted Structured Data */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-extrabold text-[#174D35]">
                  {t(lang, 'பிரித்தெடுக்கப்பட்ட விவரங்கள்', 'Captured Incident Details')}
                </h2>
                <span className="rounded-full bg-[#E8F0E7] px-2.5 py-0.5 text-xs font-bold text-[#174D35]">
                  {capturedCount}/{extractedFields.length}
                </span>
              </div>

              <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[#E8F0E7]">
                <div
                  className="h-full bg-[#3D9460] transition-all"
                  style={{ width: `${Math.round((capturedCount / extractedFields.length) * 100)}%` }}
                />
              </div>

              <div className="divide-y divide-[#ECEFE9]">
                {extractedFields.map((field) => (
                  <div key={field.label} className="flex items-center justify-between py-2 text-xs">
                    <span className="font-medium text-[#788078]">{field.label}</span>
                    {field.value ? (
                      <span className="inline-flex items-center gap-1 font-bold text-[#174D35]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#3D9460]" />
                        {field.value}
                      </span>
                    ) : (
                      <span className="text-[#A0A8A0]">{t(lang, 'தேவை', 'Pending')}</span>
                    )}
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => navigate('/evidence')}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#174D35] px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#216B45]"
              >
                {t(lang, 'அடுத்து: புகைப்பட ஆதாரங்கள்', 'Next: Capture Field Photos')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
