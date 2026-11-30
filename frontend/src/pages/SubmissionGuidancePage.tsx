import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  PhoneCall,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_LABELS, t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';
import { ToastBanner, ToastItem } from '../components/Toast';

export const SubmissionGuidancePage: React.FC = () => {
  const {
    lang,
    activeReport,
    saveReportDraft,
    recordSubmissionAttempt,
    recordAcknowledgement,
  } = useApp();
  const navigate = useNavigate();

  const [channel, setChannel] = useState('PMFBY Helpline 14447');
  const [ticketNumber, setTicketNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (activeReport && !activeReport.id.startsWith('LOCAL-')) {
      const hasOpened = activeReport.timeline_events?.some(
        (ev) => ev.event_type === 'SUBMISSION_GUIDANCE_OPENED'
      );
      if (!hasOpened) {
        saveReportDraft(activeReport.id, {
          timeline_event_type: 'SUBMISSION_GUIDANCE_OPENED',
        }).catch(() => {});
      }
    }
  }, [activeReport?.id]);

  if (!activeReport) {
    return (
      <div className="min-h-screen bg-[#F6F7F1] pb-24">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-[#7D857E]">
          {t(lang, 'முதலில் ஒரு அறிக்கையைத் தேர்ந்தெடுக்கவும்.', 'Please select a report first.')}
        </main>
      </div>
    );
  }

  let remainingLabel = t(lang, 'சம்பவ தேதி பதிவு செய்யவும்', 'Set incident date to compute 72h window');
  let deadlineExpired = false;
  if (activeReport.incident_date) {
    const startMs = new Date(`${activeReport.incident_date}T12:00:00`).getTime();
    const deadlineMs = startMs + 72 * 60 * 60 * 1000;
    const diffMs = deadlineMs - Date.now();
    if (diffMs <= 0) {
      deadlineExpired = true;
      remainingLabel = t(
        lang,
        '72 மணி நேர சாளரம் முடிந்துவிட்டது — உடனே 14447 அல்லது வேளாண் அலுவலகத்தைத் தொடர்பு கொள்ளவும்',
        '72-hour window elapsed — contact 14447 or local Agriculture Office immediately'
      );
    } else {
      const hrs = Math.floor(diffMs / (1000 * 60 * 60));
      const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      remainingLabel = t(lang, `${hrs} மணி ${mins} நிமிடங்கள் மீதமுள்ளன`, `${hrs} hrs ${mins} mins remaining`);
    }
  }

  const handleLogAttempt = async () => {
    setErr(null);
    setBusy(true);
    try {
      await recordSubmissionAttempt(activeReport.id, {
        channel,
        ticket_number: ticketNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(lang, 'சமர்ப்பிப்பு முயற்சி பதிவு செய்யப்பட்டது.', 'Reporting attempt recorded.'),
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to log attempt');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordAcknowledgement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    if (ticketNumber.trim().length < 4) {
      setErr(
        t(
          lang,
          'ஒப்புதல் நிலைக்குக் குறைந்தது 4 எழுத்துகள் கொண்ட டிக்கெட் / ஒப்புதல் எண்ணை உள்ளிடவும்.',
          'Enter a valid helpline ticket or docket number (at least 4 characters).'
        )
      );
      return;
    }
    setBusy(true);
    try {
      await recordAcknowledgement(activeReport.id, {
        channel,
        ticket_number: ticketNumber.trim(),
        notes: notes.trim() || undefined,
      });
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(
          lang,
          'விவசாயி உள்ளிட்ட ஒப்புதல் எண் பதிவு செய்யப்பட்டது (User-Entered).',
          'Acknowledgement ticket saved (marked as user-entered, unverified).'
        ),
      });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to record acknowledgement');
    } finally {
      setBusy(false);
    }
  };

  const statusMeta = STATUS_LABELS[activeReport.status] || STATUS_LABELS.DRAFT;
  const isPrepared = activeReport.status !== 'DRAFT';
  const isAttempted =
    activeReport.status === 'SUBMISSION_ATTEMPTED' || activeReport.status === 'ACKNOWLEDGED';
  const isAck = activeReport.status === 'ACKNOWLEDGED';

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <main className="page-fade mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <ReportFlowHeader />

        {/* Clear 3-Stage Status Distinction */}
        <div className="mb-6 rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                icon: FileCheck2,
                active: isPrepared,
                ta: '1. அறிக்கை தயார்',
                en: '1. Report Prepared',
                subTa: 'ஆவணம் தொகுக்கப்பட்டது',
                subEn: 'Evidence & PDF compiled',
              },
              {
                icon: Send,
                active: isAttempted,
                ta: '2. சமர்ப்பிப்பு முயற்சி',
                en: '2. Reporting Attempted',
                subTa: '14447 / செயலி முயற்சி பதிவு',
                subEn: 'Channel attempt logged',
              },
              {
                icon: Award,
                active: isAck,
                ta: '3. ஒப்புதல் பதிவு',
                en: '3. Acknowledgement Recorded',
                subTa: 'விவசாயி உள்ளிட்ட டிக்கெட்',
                subEn: 'Farmer-entered ticket saved',
              },
            ].map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.en}
                  className={`flex items-center gap-3 rounded-xl border p-3.5 ${
                    stage.active
                      ? 'border-[#28764B]/40 bg-[#E8F0E7] text-[#103D2B]'
                      : 'border-[#E8ECE7] bg-[#F6F7F1] text-[#7D857E]'
                  }`}
                >
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      stage.active ? 'bg-[#174D35] text-white' : 'bg-white text-[#7D857E]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold">{t(lang, stage.ta, stage.en)}</p>
                    <p className="text-[11px]">{t(lang, stage.subTa, stage.subEn)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Deadline & Official Channels */}
          <div className="space-y-5 lg:col-span-7">
            <div
              className={`rounded-2xl border p-5 shadow-soft ${
                deadlineExpired
                  ? 'border-[#C74B4B]/40 bg-[#C74B4B]/10'
                  : 'border-[#D9A441]/50 bg-[#FEF9EC]'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-5 w-5 text-[#8A6112]" />
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#7A540E]">
                      {t(lang, 'பொருந்தக்கூடிய 72 மணி நேர காலக்கெடு', 'Applicable Reporting Deadline (72h)')}
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#202820]">{remainingLabel}</p>
                  </div>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                  {t(lang, statusMeta.ta, statusMeta.en)}
                </span>
              </div>
            </div>

            <div className="rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card">
              <h1 className="text-xl font-extrabold text-[#103D2B]">
                {t(lang, 'அதிகாரப்பூர்வ சமர்ப்பிப்பு வழிகாட்டுதல்', 'Official Crop-Loss Reporting Channels')}
              </h1>
              <p className="mt-1 text-xs text-[#7D857E]">
                {t(
                  lang,
                  'உங்கள் FasalProof PDF அறிக்கை விவரங்களைக் கையில் வைத்துக் கொண்டு கீழே உள்ள வழிகளில் ஒன்றைப் பயன்படுத்தித் தெரிவிக்கவும்.',
                  'Keep your compiled FasalProof PDF details ready and submit through one of the official channels below.'
                )}
              </p>

              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                <a
                  href="tel:14447"
                  onClick={() => setChannel('PMFBY Helpline 14447')}
                  className="flex items-center justify-between rounded-2xl bg-[#174D35] p-5 text-white shadow-soft transition hover:bg-[#103D2B]"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-100">
                      {t(lang, 'கட்டணமில்லா உதவி எண்', 'Toll-Free Krishi Rakshak')}
                    </p>
                    <p className="mt-1 text-xl font-extrabold">Call 14447</p>
                  </div>
                  <PhoneCall className="h-7 w-7 text-[#D9A441]" />
                </a>

                <a
                  href="https://pmfby.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setChannel('Crop Insurance App / PMFBY Portal')}
                  className="flex items-center justify-between rounded-2xl border border-[#DCE4DC] bg-[#F6F7F1] p-5 text-[#174D35] transition hover:border-[#6B9D70] hover:bg-[#E8F0E7]"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#7D857E]">
                      {t(lang, 'அதிகாரப்பூர்வ செயலி / தளம்', 'Official Portal / App')}
                    </p>
                    <p className="mt-1 text-base font-extrabold">Open Crop Insurance App</p>
                  </div>
                  <ExternalLink className="h-5 w-5 text-[#28764B]" />
                </a>
              </div>

              <div className="mt-5 rounded-2xl border border-[#E8ECE7] bg-[#F6F7F1] p-4 text-xs leading-relaxed text-[#525A52]">
                <p className="font-extrabold text-[#103D2B]">
                  {t(lang, 'அழைக்கும்போது கூற வேண்டிய விவரங்கள்:', 'Details to keep ready when reporting:')}
                </p>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  <li>• {t(lang, `பெயர்: ${activeReport.farmer_name || '-'}`, `Farmer: ${activeReport.farmer_name || '-'}`)}</li>
                  <li>• {t(lang, `பாலிசி: ${activeReport.policy_number || 'சரிபார்க்கவும்'}`, `Policy: ${activeReport.policy_number || 'Pending'}`)}</li>
                  <li>• {t(lang, `சர்வே: ${activeReport.survey_number || '-'}`, `Survey No: ${activeReport.survey_number || '-'}`)}</li>
                  <li>• {t(lang, `இடம்: ${activeReport.village || '-'}, ${activeReport.district || '-'}`, `Location: ${activeReport.village || '-'}, ${activeReport.district || '-'}`)}</li>
                </ul>
              </div>

              {/* Submission Attempt History */}
              <div className="mt-6 border-t border-[#EEF2ED] pt-5">
                <h2 className="text-sm font-extrabold text-[#103D2B]">
                  {t(lang, 'சமர்ப்பிப்பு முயற்சி வரலாறு', 'Submission Attempt History')}
                </h2>
                {!activeReport.submissions || activeReport.submissions.length === 0 ? (
                  <p className="mt-2 text-xs text-[#7D857E]">
                    {t(lang, 'சமர்ப்பிப்பு முயற்சிகள் இன்னும் பதிவு செய்யப்படவில்லை.', 'No attempts logged yet.')}
                  </p>
                ) : (
                  <div className="mt-3 space-y-2">
                    {activeReport.submissions.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E0E7DF] bg-[#F6F7F1] p-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-[#103D2B]">
                            {sub.channel} • {sub.acknowledgement_status}
                          </p>
                          <p className="text-[#525A52]">
                            {sub.ticket_number
                              ? `Ticket #${sub.ticket_number} (User-entered, unverified)`
                              : 'Attempt logged without ticket number'}
                          </p>
                        </div>
                        <span className="text-[11px] text-[#7D857E]">
                          {new Date(sub.attempt_time).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Log Attempt & Ticket */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card">
              <h2 className="text-base font-extrabold text-[#103D2B]">
                {t(lang, 'சமர்ப்பிப்பு & ஒப்புதல் பதிவு', 'Record Submission & Acknowledgement')}
              </h2>

              <div className="mt-3 flex items-start gap-2 rounded-2xl border border-[#D9A441]/45 bg-[#FEF9EC] p-3 text-[11px] text-[#7A540E]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {t(
                    lang,
                    'நீங்கள் உள்ளிடும் டிக்கெட் எண் "பயனர் உள்ளீடு (Unverified)" எனப் பதிவு செய்யப்படும். FasalProof போர்ட்டல் பதில்களை போலியாக உருவாக்காது.',
                    'Ticket numbers entered here are stored as farmer-provided records and clearly marked unverified by external portals.'
                  )}
                </span>
              </div>

              {err && (
                <div className="mt-3 flex items-center gap-1.5 rounded-xl border border-[#C74B4B]/40 bg-[#C74B4B]/10 p-3 text-xs font-semibold text-[#9D2E2E]">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {err}
                </div>
              )}

              <form onSubmit={handleRecordAcknowledgement} className="mt-4 space-y-3.5">
                <div>
                  <label className="text-xs font-bold text-[#202820]">
                    {t(lang, 'தொடர்பு கொண்ட வழி', 'Reporting Channel')}
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm"
                  >
                    <option value="PMFBY Helpline 14447">PMFBY Helpline 14447</option>
                    <option value="Crop Insurance App / PMFBY Portal">Crop Insurance App / PMFBY Portal</option>
                    <option value="Local Agriculture Office / CSC">Local Agriculture Office / CSC</option>
                    <option value="Bank Branch">Bank Branch</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-[#202820]">
                    {t(lang, 'உதவி எண் டிக்கெட் / ஒப்புதல் எண்', 'Helpline Ticket / Acknowledgement Number')}
                  </label>
                  <input
                    type="text"
                    value={ticketNumber}
                    onChange={(e) => setTicketNumber(e.target.value)}
                    placeholder="e.g., TK-14447-2026-8812"
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-[#202820]">
                    {t(lang, 'குறிப்புகள் (விருப்பம்)', 'Notes (Optional)')}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t(lang, 'எ.கா. அதிகாரி பெயர் அல்லது அழைப்பு நேரம்', 'e.g., Officer name or call time')}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                  />
                </div>

                <div className="flex flex-col gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleLogAttempt}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#174D35] bg-white px-4 py-2.5 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {t(lang, 'சமர்ப்பிப்பு முயற்சியைப் பதிவு செய்', 'Record Reporting Attempt')}
                  </button>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174D35] px-4 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#D9A441]" />
                    {t(lang, 'ஒப்புதல் எண்ணைப் பதிவு செய்', 'Save Acknowledgement Ticket')}
                  </button>
                </div>
              </form>

              <button
                type="button"
                onClick={() => navigate(`/timeline/${activeReport.id}`)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E8F0E7] px-4 py-3 text-xs font-extrabold text-[#174D35] transition hover:bg-[#d7e5d6]"
              >
                {t(lang, 'முழு Proof Timeline-ஐப் பார்க்க', 'Open Chronological Proof Timeline')}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
