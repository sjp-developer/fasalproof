import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  PhoneCall,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_LABELS, t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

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
  const [msg, setMsg] = useState<string | null>(null);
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
      <div className="min-h-screen bg-[#F7F8F3]">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-[#788078]">
          {t(lang, 'முதலில் ஒரு அறிக்கையைத் தேர்ந்தெடுக்கவும்.', 'Please select a report first.')}
        </main>
      </div>
    );
  }

  // Compute remaining hours & minutes inside 72-hour reporting window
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
      remainingLabel = t(
        lang,
        `${hrs} மணி ${mins} நிமிடங்கள் மீதமுள்ளன`,
        `${hrs} hrs ${mins} mins remaining`
      );
    }
  }

  const handleLogAttempt = async () => {
    setErr(null);
    setMsg(null);
    setBusy(true);
    try {
      await recordSubmissionAttempt(activeReport.id, {
        channel,
        ticket_number: ticketNumber.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      setMsg(
        t(
          lang,
          'சமர்ப்பிப்பு முயற்சி பதிவு செய்யப்பட்டது (SUBMISSION_ATTEMPTED). ஒப்புதல் எண் கிடைத்தவுடன் கீழே உள்ளிடவும்.',
          'Reporting attempt recorded (SUBMISSION_ATTEMPTED). Record your acknowledgement ticket once received.'
        )
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to log attempt');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordAcknowledgement = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMsg(null);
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
      setMsg(
        t(
          lang,
          'விவசாயி உள்ளிட்ட ஒப்புதல் எண் பதிவு செய்யப்பட்டது (ACKNOWLEDGED — பயனர் உள்ளீடு, அதிகாரப்பூர்வ போர்டல் சரிபார்ப்பு அல்ல).',
          'Acknowledgement ticket recorded (ACKNOWLEDGED — marked as user-entered, unverified by portal).'
        )
      );
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to record acknowledgement');
    } finally {
      setBusy(false);
    }
  };

  const statusMeta = STATUS_LABELS[activeReport.status] || STATUS_LABELS.DRAFT;

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <ReportFlowHeader />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            {/* Deadline Card */}
            <div
              className={`rounded-2xl border p-5 shadow-soft ${
                deadlineExpired
                  ? 'border-red-200 bg-red-50'
                  : 'border-amber-200 bg-amber-50/80'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 h-5 w-5 text-amber-800" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
                      {t(lang, 'பொருந்தக்கூடிய அறிக்கை காலக்கெடு', 'Applicable Reporting Window (72 Hours)')}
                    </p>
                    <p className="mt-1 text-lg font-extrabold text-[#202820]">{remainingLabel}</p>
                  </div>
                </div>
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                  {t(lang, statusMeta.ta, statusMeta.en)}
                </span>
              </div>
            </div>

            {/* Official Channels */}
            <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
              <h1 className="text-xl font-extrabold text-[#174D35]">
                {t(lang, 'அதிகாரப்பூர்வ சமர்ப்பிப்பு வழிகாட்டுதல்', 'Official Crop-Loss Reporting Channels')}
              </h1>
              <p className="mt-1 text-xs text-[#788078]">
                {t(
                  lang,
                  'உங்கள் FasalProof PDF அறிக்கை விவரங்களைக் கையில் வைத்துக் கொண்டு கீழே உள்ள வழிகளில் ஒன்றைப் பயன்படுத்தித் தெரிவிக்கவும்.',
                  'Keep your FasalProof PDF details ready and report through an official channel below.'
                )}
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <a
                  href="tel:14447"
                  onClick={() => setChannel('PMFBY Helpline 14447')}
                  className="flex items-center justify-between rounded-xl bg-[#174D35] p-4 text-white shadow-sm transition hover:bg-[#216B45]"
                >
                  <div>
                    <p className="text-xs font-semibold text-emerald-100">
                      {t(lang, 'கட்டணமில்லா உதவி எண்', 'Toll-Free Krishi Rakshak Helpline')}
                    </p>
                    <p className="mt-1 text-xl font-extrabold">Call 14447</p>
                  </div>
                  <PhoneCall className="h-6 w-6 text-[#D9A441]" />
                </a>

                <a
                  href="https://pmfby.gov.in/"
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setChannel('Crop Insurance App / PMFBY Portal')}
                  className="flex items-center justify-between rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-4 text-[#174D35] transition hover:bg-[#E8F0E7]"
                >
                  <div>
                    <p className="text-xs font-semibold text-[#788078]">
                      {t(lang, 'அதிகாரப்பூர்வ செயலி / தளம்', 'Official Portal / App')}
                    </p>
                    <p className="mt-1 text-base font-extrabold">Open Crop Insurance App</p>
                  </div>
                  <ExternalLink className="h-5 w-5" />
                </a>
              </div>

              <div className="mt-5 rounded-xl border border-[#ECEFE9] bg-[#F7F8F3] p-4 text-xs leading-relaxed text-[#525A52]">
                <p className="font-bold text-[#174D35]">
                  {t(lang, 'அழைக்கும்போது கூற வேண்டிய விவரங்கள்:', 'Checklist when calling 14447 or opening the app:')}
                </p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  <li>{t(lang, `விவசாயி பெயர்: ${activeReport.farmer_name || '-'}`, `Farmer: ${activeReport.farmer_name || '-'}`)}</li>
                  <li>{t(lang, `பாலிசி எண்: ${activeReport.policy_number || 'சரிபார்க்கவும்'}`, `Policy / App No: ${activeReport.policy_number || 'Pending'}`)}</li>
                  <li>{t(lang, `சர்வே எண்: ${activeReport.survey_number || '-'}`, `Survey No: ${activeReport.survey_number || '-'}`)}</li>
                  <li>{t(lang, `இடம்: ${activeReport.village || '-'}, ${activeReport.district || '-'}`, `Location: ${activeReport.village || '-'}, ${activeReport.district || '-'}`)}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Right: Record Attempt & Acknowledgement */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
              <h2 className="text-base font-extrabold text-[#174D35]">
                {t(lang, 'சமர்ப்பிப்பு & ஒப்புதல் பதிவு', 'Record Submission & Acknowledgement')}
              </h2>

              <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  {t(
                    lang,
                    'நீங்கள் உள்ளிடும் டிக்கெட் எண் "பயனர் உள்ளீடு (Unverified)" எனப் பதிவு செய்யப்படும். FasalProof அரசுத் தளத்துடன் நேரடியாக இணைக்கப்படவில்லை.',
                    'User-entered ticket numbers are stored as farmer-provided records and clearly marked unverified by external portals.'
                  )}
                </span>
              </div>

              {err && (
                <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {err}
                </div>
              )}
              {msg && (
                <div className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {msg}
                </div>
              )}

              <form onSubmit={handleRecordAcknowledgement} className="mt-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-[#202820]">
                    {t(lang, 'தொடர்பு கொண்ட வழி', 'Reporting Channel')}
                  </label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                  >
                    <option value="PMFBY Helpline 14447">PMFBY Helpline 14447</option>
                    <option value="Crop Insurance App / PMFBY Portal">Crop Insurance App / PMFBY Portal</option>
                    <option value="Local Agriculture Office / CSC">Local Agriculture Office / CSC</option>
                    <option value="Bank Branch">Bank Branch</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#202820]">
                    {t(lang, 'உதவி எண் டிக்கெட் / ஒப்புதல் எண்', 'Helpline Ticket / Acknowledgement Number')}
                  </label>
                  <input
                    type="text"
                    value={ticketNumber}
                    onChange={(e) => setTicketNumber(e.target.value)}
                    placeholder="e.g., TK-14447-2026-8812"
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#202820]">
                    {t(lang, 'குறிப்புகள் (விருப்பம்)', 'Notes (Optional)')}
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={t(lang, 'எ.கா. அதிகாரி பெயர் அல்லது அழைப்பு நேரம்', 'e.g., Officer name or call time')}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleLogAttempt}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#174D35] bg-white px-4 py-2.5 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {t(lang, 'சமர்ப்பிப்பு முயற்சியைப் பதிவு செய்', 'Record Reporting Attempt')}
                  </button>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#174D35] px-4 py-3 text-sm font-bold text-white hover:bg-[#216B45]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {t(lang, 'ஒப்புதல் எண்ணைப் பதிவு செய்', 'Save Acknowledgement Ticket')}
                  </button>
                </div>
              </form>

              <button
                type="button"
                onClick={() => navigate(`/timeline/${activeReport.id}`)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#E8F0E7] px-4 py-2.5 text-xs font-bold text-[#174D35] hover:bg-[#d8e6d7]"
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
