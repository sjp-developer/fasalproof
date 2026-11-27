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
  speakText,
  startListening,
  stopSpeaking,
} from '../services/speech';
import {
  advanceConversation,
  createInitialConversationState,
} from '../services/voiceStateMachine';
import { ConversationState } from '../types';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

const SAMPLE_UTTERANCES = [
  {
    ta: 'நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு.',
    en: 'Yesterday night heavy rain, my paddy 2 acres damaged.',
  },
  { ta: 'ஆமா', en: 'Yes' },
  { ta: 'திருவையாறு, தஞ்சாவூர்', en: 'Thiruvaiyaru, Thanjavur' },
  { ta: 'சர்வே எண் 142/3A', en: 'Survey no 142/3A' },
];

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
  const [interimText, setInterimText] = useState('');
  const [manualText, setManualText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [speechCaps] = useState(() => detectSpeechCapabilities());
  const stopListeningRef = useRef<(() => void) | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Ensure an active report exists
  useEffect(() => {
    if (!activeReport) {
      createNewReport();
    } else if (activeReport.conversation_state) {
      setConvState(activeReport.conversation_state);
    }
  }, [activeReport, createNewReport]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [convState.turns.length]);

  const speakAssistantReply = (text: string) => {
    if (!a11y.voiceOutput || !speechCaps.synthesisSupported) return;
    setVoiceMode('speaking');
    speakText(
      text,
      lang,
      a11y.speechRate,
      () => setVoiceMode('speaking'),
      () => setVoiceMode('idle')
    );
  };

  const handleUserUtterance = async (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

    setErrorMsg(null);
    setVoiceMode('processing');
    setInterimText('');

    const targetReport = activeReport || (await createNewReport());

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
      convState,
      targetReport,
      trimmed,
      lang,
      serverExtracted
    );

    setConvState(nextState);

    try {
      await saveReportDraft(targetReport.id, {
        ...updatedFields,
        conversation_state: nextState,
        timeline_event_type:
          Object.keys(updatedFields).length > 0 ? 'VOICE_DETAILS_CAPTURED' : undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save draft');
    }

    setVoiceMode('idle');
    speakAssistantReply(replyText);
  };

  const handleToggleMic = () => {
    if (voiceMode === 'listening') {
      stopListeningRef.current?.();
      stopListeningRef.current = null;
      setVoiceMode('idle');
      return;
    }

    stopSpeaking();
    setErrorMsg(null);

    if (!speechCaps.recognitionSupported) {
      setErrorMsg(
        t(
          lang,
          'இந்த உலாவியில் நேரடி குரல் உணர்தல் (SpeechRecognition) இல்லை. கீழே உள்ள தட்டச்சு பெட்டியைப் பயன்படுத்தவும்.',
          'Browser speech recognition is unavailable here. Please use the manual text input or quick-tap phrases below.'
        )
      );
      return;
    }

    setVoiceMode('listening');
    stopListeningRef.current = startListening({
      lang,
      onInterim: (txt) => setInterimText(txt),
      onFinal: (finalTxt) => {
        stopListeningRef.current = null;
        handleUserUtterance(finalTxt);
      },
      onError: (reason) => {
        setVoiceMode('idle');
        if (reason !== 'aborted' && reason !== 'no-speech') {
          setErrorMsg(
            t(
              lang,
              `குரல் பதிவில் சிக்கல் (${reason}). தட்டச்சு அல்லது மீண்டும் முயற்சிக்கவும்.`,
              `Microphone recognition issue (${reason}). You can type your response below.`
            )
          );
        }
      },
      onEnd: () => {
        setVoiceMode((curr) => (curr === 'listening' ? 'idle' : curr));
      },
    });
  };

  const handleSendManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    const text = manualText;
    setManualText('');
    handleUserUtterance(text);
  };

  const handleResetConversation = async () => {
    stopSpeaking();
    const fresh = createInitialConversationState(lang);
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
            <div className="flex items-center justify-between border-b border-[#ECEFE9] px-5 py-4">
              <div>
                <h1 className="text-lg font-extrabold text-[#174D35]">
                  {t(lang, 'தமிழ் குரல் உதவியாளர்', 'Tamil Voice Assistant')}
                </h1>
                <p className="text-xs text-[#788078]">
                  {speechCaps.recognitionSupported
                    ? t(lang, 'ta-IN / en-IN உலாவி குரல் அங்கீகாரம் தயார்', 'Browser speech recognition ready (ta-IN / en-IN)')
                    : t(lang, 'குரல் அங்கீகாரம் இல்லை — தட்டச்சு & தமிழ் பொத்தான்கள் தயார்', 'Manual text & quick-tap mode active')}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => speakAssistantReply(convState.lastPrompt)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2.5 py-1.5 text-xs font-semibold text-[#174D35] hover:bg-[#E8F0E7]"
                  title={t(lang, 'திரும்பக் கேள்', 'Repeat last prompt')}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  {t(lang, 'திரும்ப', 'Repeat')}
                </button>
                <button
                  type="button"
                  onClick={() => handleUserUtterance('back')}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2.5 py-1.5 text-xs font-semibold text-[#174D35] hover:bg-[#E8F0E7]"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  {t(lang, 'பின்னால்', 'Back')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeaking();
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
                    <p className="font-tamil">{turn.text}</p>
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

                <p className="mt-2 text-xs font-semibold text-[#216B45]">
                  {voiceMode === 'listening' && t(lang, 'கேட்டுக்கொண்டிருக்கிறேன்... பேசுங்கள்', 'Listening... Speak now')}
                  {voiceMode === 'processing' && t(lang, 'விவரங்களைப் பிரித்தெடுக்கிறேன்...', 'Extracting crop-loss details...')}
                  {voiceMode === 'speaking' && t(lang, 'பதில் வாசிக்கப்படுகிறது...', 'Speaking response...')}
                  {voiceMode === 'idle' && t(lang, 'பேச மைக்ரோஃபோனைத் தட்டவும் அல்லது கீழே தட்டச்சு செய்யவும்', 'Tap microphone to speak or type below')}
                </p>
              </div>

              {/* Quick Sample Phrases */}
              <div className="mt-4">
                <p className="mb-1.5 text-[11px] font-semibold text-[#788078]">
                  {t(lang, 'விரைவு உதாரணங்கள் (தட்டிப் பயன்படுத்தவும்):', 'Quick-tap phrases (also great for demo):')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_UTTERANCES.map((item, idx) => {
                    const phrase = lang === 'ta' ? item.ta : item.en;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleUserUtterance(phrase)}
                        className="rounded-full border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-1 text-xs font-medium text-[#174D35] hover:bg-[#E8F0E7]"
                      >
                        {phrase}
                      </button>
                    );
                  })}
                </div>
              </div>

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
