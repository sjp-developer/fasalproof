import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  FileCheck2,
  MapPin,
  Save,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CROP_LABELS, DAMAGE_LABELS, labelForCrop, labelForDamage, STATUS_LABELS, t } from '../i18n/translations';
import { api, resolveFileUrl } from '../services/api';
import { speakText, stopSpeaking, unlockAudioPlayback } from '../services/speech';
import { BrandLogo } from '../components/BrandLogo';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';
import { ToastBanner, ToastItem } from '../components/Toast';

export const ReportReviewPage: React.FC = () => {
  const {
    lang,
    activeReport,
    activeCompleteness,
    saveReportDraft,
    generateFinalReport,
    runCompletenessCheck,
    a11y,
  } = useApp();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    farmer_name: '',
    mobile: '',
    crop: '',
    damage_type: '',
    acres: '',
    incident_date: '',
    incident_time: '',
    village: '',
    district: '',
    survey_number: '',
    policy_number: '',
  });
  const [confirmedAccurate, setConfirmedAccurate] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastItem | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (activeReport) {
      setForm({
        farmer_name: activeReport.farmer_name || '',
        mobile: activeReport.mobile || '',
        crop: activeReport.crop || '',
        damage_type: activeReport.damage_type || '',
        acres: activeReport.acres != null ? String(activeReport.acres) : '',
        incident_date: activeReport.incident_date || '',
        incident_time: activeReport.incident_time || '',
        village: activeReport.village || '',
        district: activeReport.district || '',
        survey_number: activeReport.survey_number || '',
        policy_number: activeReport.policy_number || '',
      });
      runCompletenessCheck(activeReport.id).catch(() => {});
    }
  }, [activeReport?.id]);

  if (!activeReport) {
    return (
      <div className="min-h-screen bg-[#F6F7F1] pb-24">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-[#7D857E]">
          {t(lang, 'மதிப்பாய்வு செய்ய அறிக்கை எதுவும் இல்லை.', 'No active report selected.')}
        </main>
      </div>
    );
  }

  const buildPayload = () => ({
    farmer_name: form.farmer_name,
    mobile: form.mobile,
    crop: form.crop,
    damage_type: form.damage_type,
    acres: form.acres ? parseFloat(form.acres) : null,
    incident_date: form.incident_date,
    incident_time: form.incident_time,
    village: form.village,
    district: form.district,
    survey_number: form.survey_number,
    policy_number: form.policy_number,
  });

  const handleSaveDraft = async () => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await saveReportDraft(activeReport.id, {
        ...buildPayload(),
        timeline_event_type: 'FARMER_DETAILS_CONFIRMED',
      });
      await runCompletenessCheck(activeReport.id);
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(lang, 'வரைவு சேமிக்கப்பட்டது.', 'Draft saved successfully.'),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save draft');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    if (!confirmedAccurate) {
      setErrorMsg(
        t(
          lang,
          'இறுதி அறிக்கையை உருவாக்கும் முன் தகவல்கள் சரியானவை என உறுதிப்படுத்தவும்.',
          'Please confirm that all details above are accurate before generating the report.'
        )
      );
      return;
    }
    setBusy(true);
    try {
      await generateFinalReport(activeReport.id, buildPayload());
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(
          lang,
          'கட்டமைக்கப்பட்ட அறிக்கை தயாரானது! இப்போது 14447 வழிகாட்டலுக்குச் செல்லலாம்.',
          'Structured report generated! Proceed to official reporting guidance.'
        ),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cannot generate report yet');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      const blob = await api.downloadPdfBlob(activeReport.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FasalProof-${activeReport.id}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      setToast({
        id: String(Date.now()),
        type: 'success',
        message: t(lang, 'PDF அறிக்கை பதிவிறக்கம் செய்யப்பட்டது.', 'PDF report downloaded.'),
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF download unavailable offline');
    }
  };

  const handleSpeakTamilSummary = () => {
    unlockAudioPlayback();
    stopSpeaking();
    const summaryTa = `விவசாயி ${form.farmer_name || 'பெயர் இல்லை'}. பயிர் ${labelForCrop(form.crop, 'ta')}. சேதம் ${labelForDamage(form.damage_type, 'ta')}. பாதிக்கப்பட்ட பரப்பளவு ${form.acres || '0'} ஏக்கர். ஊர் ${form.village || ''}, ${form.district || ''}. சர்வே எண் ${form.survey_number || 'இல்லை'}.`;
    const summaryEn = `Farmer ${form.farmer_name}. Crop ${labelForCrop(form.crop, 'en')}, ${form.acres} acres, ${labelForDamage(form.damage_type, 'en')} in ${form.village}, ${form.district}.`;
    speakText(lang === 'ta' ? summaryTa : summaryEn, lang, a11y.speechRate);
  };

  const statusMeta = STATUS_LABELS[activeReport.status] || STATUS_LABELS.DRAFT;
  const compScore = activeCompleteness?.score ?? activeReport.completeness_score;
  const compTotal = activeCompleteness?.total ?? activeReport.completeness_total;

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <main className="page-fade mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <ReportFlowHeader />

        {/* Digital Document Container */}
        <article className="overflow-hidden rounded-3xl border border-[#DCE4DC] bg-white shadow-card">
          {/* Document Letterhead */}
          <div className="border-b border-[#E0E7DF] bg-[#174D35] p-6 text-white sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="rounded-2xl bg-white px-3.5 py-2">
                <BrandLogo lang={lang} isDemo={activeReport.is_demo} compact />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-extrabold">
                  ID: {activeReport.id}
                </span>
                <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                  {t(lang, statusMeta.ta, statusMeta.en)}
                </span>
                <button
                  type="button"
                  onClick={handleSpeakTamilSummary}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D9A441] px-3.5 py-2 text-xs font-extrabold text-[#103D2B] transition hover:bg-[#e5b352]"
                >
                  <Volume2 className="h-4 w-4" />
                  {t(lang, 'தமிழில் கேள்', 'Play Voice Summary')}
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-xl font-extrabold sm:text-2xl">
                  {t(lang, 'பயிர் இழப்பு ஆதார அறிக்கை (மதிப்பாய்வு & உருவாக்கம்)', 'Crop-Loss Evidence Report (Prepared Document)')}
                </h1>
                <p className="mt-1 text-xs text-emerald-50/85">
                  {t(
                    lang,
                    'அதிகாரப்பூர்வ 14447 / செயலி சமர்ப்பிப்பிற்குத் தயாரிக்கப்பட்ட ஆவணம்.',
                    'Structured evidence compilation prepared for official reporting channels.'
                  )}
                </p>
              </div>
              <div className="rounded-xl border border-white/15 bg-[#103D2B] px-3.5 py-2 text-xs">
                <span className="text-emerald-100">{t(lang, 'ஆதார நிறைவு:', 'Completeness:')} </span>
                <strong className="text-[#D9A441]">{compScore}/{compTotal}</strong>
              </div>
            </div>
          </div>

          <div className="p-6 sm:p-8">
            <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#D9A441]/45 bg-[#FEF9EC] p-3.5 text-xs text-[#7A540E]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D9A441]" />
              <span>
                {t(
                  lang,
                  'முக்கியக் குறிப்பு: இது விவசாயி தயாரித்த ஆதார அறிக்கை மட்டுமே — அரசாங்கம் அல்லது காப்பீட்டு போர்ட்டலில் தானாகச் சமர்ப்பிக்கப்பட்ட விண்ணப்பம் அல்ல.',
                  'Distinction Notice: Generating this document compiles your proof. It is NOT an officially submitted insurance claim until you report via 14447 or the Crop Insurance App.'
                )}
              </span>
            </div>

            {errorMsg && (
              <div className="mb-5 rounded-xl border border-[#C74B4B]/40 bg-[#C74B4B]/10 p-3.5 text-xs font-bold text-[#9D2E2E]">
                {errorMsg}
              </div>
            )}

            {/* Editable Fields Grid */}
            <h2 className="mb-4 text-xs font-extrabold uppercase tracking-wider text-[#28764B]">
              {t(lang, '1. விவசாயி மற்றும் பயிர் இழப்பு விவரங்கள் (திருத்தலாம்)', '1. Farmer, Crop & Location Details (Editable)')}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'விவசாயி பெயர்', 'Farmer Name')}</label>
                <input
                  type="text"
                  value={form.farmer_name}
                  onChange={(e) => setForm({ ...form, farmer_name: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'கைபேசி எண்', 'Mobile Number')}</label>
                <input
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'பயிர் வகை', 'Crop Type')}</label>
                <select
                  value={form.crop}
                  onChange={(e) => setForm({ ...form, crop: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                >
                  <option value="">-- Select Crop --</option>
                  {Object.entries(CROP_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {lang === 'ta' ? `${v.ta} (${v.en})` : v.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'சேத காரணம்', 'Damage Type')}</label>
                <select
                  value={form.damage_type}
                  onChange={(e) => setForm({ ...form, damage_type: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                >
                  <option value="">-- Select Cause --</option>
                  {Object.entries(DAMAGE_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {lang === 'ta' ? `${v.ta} (${v.en})` : v.en}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'பாதிக்கப்பட்ட ஏக்கர்', 'Affected Acreage')}</label>
                <input
                  type="number"
                  step="0.01"
                  value={form.acres}
                  onChange={(e) => setForm({ ...form, acres: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-xs font-bold text-[#202820]">{t(lang, 'தேதி', 'Incident Date')}</label>
                  <input
                    type="date"
                    value={form.incident_date}
                    onChange={(e) => setForm({ ...form, incident_date: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#202820]">{t(lang, 'நேரம்', 'Time')}</label>
                  <input
                    type="text"
                    value={form.incident_time}
                    onChange={(e) => setForm({ ...form, incident_time: e.target.value })}
                    placeholder="Night"
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'கிராமம் / ஊர்', 'Village')}</label>
                <input
                  type="text"
                  value={form.village}
                  onChange={(e) => setForm({ ...form, village: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'மாவட்டம்', 'District')}</label>
                <input
                  type="text"
                  value={form.district}
                  onChange={(e) => setForm({ ...form, district: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'சர்வே / பட்டா எண்', 'Survey / Patta Number')}</label>
                <input
                  type="text"
                  value={form.survey_number}
                  onChange={(e) => setForm({ ...form, survey_number: e.target.value })}
                  placeholder="142/3A"
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-[#202820]">{t(lang, 'பாலிசி / விண்ணப்ப எண்', 'Insurance Policy / App Number')}</label>
                <input
                  type="text"
                  value={form.policy_number}
                  onChange={(e) => setForm({ ...form, policy_number: e.target.value })}
                  placeholder="PMFBY-TN-2026-..."
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                />
              </div>
            </div>

            {/* GPS & Attached Evidence Preview */}
            <div className="mt-8 border-t border-[#EEF2ED] pt-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#28764B]">
                  {t(lang, '2. புகைப்பட ஆதாரங்கள் & GPS மெட்டாடேட்டா', '2. Evidence Photographs & GPS Metadata')}
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#525A52]">
                  <MapPin className="h-3.5 w-3.5 text-[#28764B]" />
                  {activeReport.latitude != null && activeReport.longitude != null
                    ? `${Number(activeReport.latitude).toFixed(5)}, ${Number(activeReport.longitude).toFixed(5)}`
                    : t(lang, 'GPS இல்லை', 'No GPS')}
                </span>
              </div>

              {!activeReport.evidence || activeReport.evidence.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#CBD5CB] bg-[#F6F7F1] p-6 text-center text-xs text-[#7D857E]">
                  {t(lang, 'புகைப்படங்கள் இன்னும் இணைக்கப்படவில்லை.', 'No photographs attached yet.')}
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-3">
                  {activeReport.evidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="overflow-hidden rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1]"
                    >
                      <img
                        src={resolveFileUrl(ev.local_preview_url || ev.file_url)}
                        alt={ev.category}
                        className="h-36 w-full object-cover"
                      />
                      <div className="space-y-1 p-3 text-[11px]">
                        <p className="font-extrabold uppercase text-[#174D35]">{ev.category}</p>
                        <p className="text-[#525A52]">
                          {new Date(ev.captured_at).toLocaleString()}
                        </p>
                        {ev.sha256_hash && (
                          <p className="flex items-center gap-1 truncate font-mono text-[10px] text-[#7D857E]">
                            <ShieldCheck className="h-3 w-3 shrink-0 text-[#28764B]" />
                            {ev.sha256_hash.slice(0, 14)}...
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Confirmation Checkbox */}
            <label className="mt-6 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#DCE4DC] bg-[#F6F7F1] p-4 text-xs">
              <input
                type="checkbox"
                checked={confirmedAccurate}
                onChange={(e) => setConfirmedAccurate(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#174D35]"
              />
              <span className="font-semibold leading-relaxed text-[#202820]">
                {t(
                  lang,
                  'மேலே உள்ள பயிர் இழப்பு விவரங்கள் மற்றும் புகைப்படங்கள் என் அறிவுக்கு எட்டியவரை உண்மையானவை என உறுதிப்படுத்துகிறேன்.',
                  'I confirm that the crop-loss details and attached photographs above are accurate to the best of my knowledge.'
                )}
              </span>
            </label>

            {/* Actions */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSaveDraft}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-4 py-2.5 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
                >
                  <Save className="h-4 w-4" />
                  {t(lang, 'வரைவாகச் சேமி', 'Save Draft')}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-white px-4 py-2.5 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
                >
                  <Download className="h-4 w-4 text-[#28764B]" />
                  {t(lang, 'PDF பதிவிறக்கு', 'Download PDF')}
                </button>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGenerate}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#28764B] px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-[#174D35]"
                >
                  <FileCheck2 className="h-4 w-4" />
                  {t(lang, 'அறிக்கையை உருவாக்கு', 'Confirm & Generate Report')}
                </button>

                <button
                  type="button"
                  onClick={() => navigate('/submission-guidance')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D35] px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
                >
                  {t(lang, 'சமர்ப்பிப்பு வழிகாட்டி', 'Submission Guidance')}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </article>
      </main>
    </div>
  );
};
