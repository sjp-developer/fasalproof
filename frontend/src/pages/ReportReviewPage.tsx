import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileCheck2,
  Save,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CROP_LABELS, DAMAGE_LABELS, labelForCrop, labelForDamage, t } from '../i18n/translations';
import { api } from '../services/api';
import { speakText, stopSpeaking } from '../services/speech';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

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
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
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
      runCompletenessCheck(activeReport.id);
    }
  }, [activeReport?.id]);

  if (!activeReport) {
    return (
      <div className="min-h-screen bg-[#F7F8F3]">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-[#788078]">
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
    setStatusMsg(null);
    setBusy(true);
    try {
      await saveReportDraft(activeReport.id, {
        ...buildPayload(),
        timeline_event_type: 'FARMER_DETAILS_CONFIRMED',
      });
      await runCompletenessCheck(activeReport.id);
      setStatusMsg(t(lang, 'வரைவு சேமிக்கப்பட்டது.', 'Draft saved successfully.'));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save draft');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!confirmedAccurate) {
      setErrorMsg(
        t(
          lang,
          'இறுதி அறிக்கையை உருவாக்கும் முன் மேலே உள்ள தகவல்கள் சரியானவை என உறுதிப்படுத்தவும்.',
          'Please confirm that all details above are accurate before generating the report.'
        )
      );
      return;
    }
    setBusy(true);
    try {
      await generateFinalReport(activeReport.id, buildPayload());
      setStatusMsg(
        t(
          lang,
          'கட்டமைக்கப்பட்ட அறிக்கை உருவாக்கப்பட்டது! இப்போது 14447 வழிகாட்டலுக்குச் செல்லலாம்.',
          'Structured report generated and saved! Ready for official submission guidance.'
        )
      );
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
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF download unavailable offline');
    }
  };

  const handleSpeakTamilSummary = () => {
    stopSpeaking();
    const summaryTa = `விவசாயி ${form.farmer_name || 'பெயர் இல்லை'}. பயிர் ${labelForCrop(form.crop, 'ta')}. சேதம் ${labelForDamage(form.damage_type, 'ta')}. பாதிக்கப்பட்ட பரப்பளவு ${form.acres || '0'} ஏக்கர். ஊர் ${form.village || ''}, ${form.district || ''}. சர்வே எண் ${form.survey_number || 'இல்லை'}.`;
    const summaryEn = `Farmer ${form.farmer_name}. Crop ${labelForCrop(form.crop, 'en')}, ${form.acres} acres, ${labelForDamage(form.damage_type, 'en')} in ${form.village}, ${form.district}.`;
    speakText(lang === 'ta' ? summaryTa : summaryEn, lang, a11y.speechRate);
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <ReportFlowHeader />

        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFE9] pb-4">
            <div>
              <h1 className="text-xl font-extrabold text-[#174D35]">
                {t(lang, 'அறிக்கை மதிப்பாய்வு & உருவாக்கம்', 'Crop-Loss Report Review & Generation')}
              </h1>
              <p className="mt-1 text-xs text-[#788078]">
                {t(
                  lang,
                  'சேமிக்கப்பட்ட விவரங்களைச் சரிபார்த்துத் திருத்தி இறுதி PDF அறிக்கையை உருவாக்கவும்.',
                  'Review or edit fields, play back the Tamil summary, and generate your structured evidence report.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSpeakTamilSummary}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#E8F0E7] px-4 py-2 text-xs font-bold text-[#174D35] hover:bg-[#d8e7d6]"
            >
              <Volume2 className="h-4 w-4" />
              {t(lang, 'தமிழில் வாசித்து கேள்', 'Play Voice Summary')}
            </button>
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3 text-xs text-[#525A52]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#216B45]" />
            <span>
              {t(
                lang,
                'குறிப்பு: FasalProof அறிக்கையை உருவாக்குவது காப்பீட்டு விண்ணப்பத்தைத் தானாகச் சமர்ப்பிக்காது. அடுத்த திரையில் 14447 அல்லது செயலி மூலம் நீங்களே தெரிவிக்க வேண்டும்.',
                'Important: Generating this report organizes your evidence for documentation only. It does NOT automatically submit an insurance claim.'
              )}
            </span>
          </div>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {errorMsg}
            </div>
          )}
          {statusMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
              <CheckCircle2 className="h-4 w-4" />
              {statusMsg}
            </div>
          )}

          {/* Editable Form */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'விவசாயி பெயர்', 'Farmer Name')}
              </label>
              <input
                type="text"
                value={form.farmer_name}
                onChange={(e) => setForm({ ...form, farmer_name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'கைபேசி எண்', 'Mobile Number')}
              </label>
              <input
                type="tel"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'பயிர் வகை', 'Crop Type')}
              </label>
              <select
                value={form.crop}
                onChange={(e) => setForm({ ...form, crop: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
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
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'சேத காரணம்', 'Damage Type')}
              </label>
              <select
                value={form.damage_type}
                onChange={(e) => setForm({ ...form, damage_type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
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
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'பாதிக்கப்பட்ட ஏக்கர்', 'Affected Acreage')}
              </label>
              <input
                type="number"
                step="0.01"
                value={form.acres}
                onChange={(e) => setForm({ ...form, acres: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs font-semibold text-[#202820]">
                  {t(lang, 'தேதி', 'Incident Date')}
                </label>
                <input
                  type="date"
                  value={form.incident_date}
                  onChange={(e) => setForm({ ...form, incident_date: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-[#202820]">
                  {t(lang, 'நேரம்', 'Time')}
                </label>
                <input
                  type="text"
                  value={form.incident_time}
                  onChange={(e) => setForm({ ...form, incident_time: e.target.value })}
                  placeholder="Night"
                  className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'கிராமம் / ஊர்', 'Village')}
              </label>
              <input
                type="text"
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'மாவட்டம்', 'District')}
              </label>
              <input
                type="text"
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'சர்வே / பட்டா எண்', 'Survey / Patta Number')}
              </label>
              <input
                type="text"
                value={form.survey_number}
                onChange={(e) => setForm({ ...form, survey_number: e.target.value })}
                placeholder="142/3A"
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#202820]">
                {t(lang, 'பாலிசி / விண்ணப்ப எண்', 'Insurance Policy / App Number')}
              </label>
              <input
                type="text"
                value={form.policy_number}
                onChange={(e) => setForm({ ...form, policy_number: e.target.value })}
                placeholder="PMFBY-TN-2026-..."
                className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Completeness & Evidence Snapshot */}
          <div className="mt-6 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#174D35]">
                {t(lang, 'ஆதார நிலை:', 'Completeness Status:')}{' '}
                {activeCompleteness ? `${activeCompleteness.score}/${activeCompleteness.total}` : `${activeReport.completeness_score}/${activeReport.completeness_total}`}
              </span>
              <span>
                {t(lang, 'புகைப்படங்கள்:', 'Attached Photos:')}{' '}
                <strong>{activeReport.evidence?.length || 0}</strong>
              </span>
            </div>
          </div>

          {/* Confirmation Checkbox */}
          <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#DCE4DC] bg-white p-3.5 text-xs">
            <input
              type="checkbox"
              checked={confirmedAccurate}
              onChange={(e) => setConfirmedAccurate(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#174D35]"
            />
            <span className="font-medium text-[#202820]">
              {t(
                lang,
                'மேலே உள்ள பயிர் இழப்பு விவரங்கள் மற்றும் புகைப்படங்கள் என் அறிவுக்கு எட்டியவரை உண்மையானவை என உறுதிப்படுத்துகிறேன்.',
                'I confirm that the crop-loss details and attached photographs above are accurate to the best of my knowledge.'
              )}
            </span>
          </label>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-4 py-2.5 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
              >
                <Save className="h-4 w-4" />
                {t(lang, 'வரைவாகச் சேமி', 'Save Draft')}
              </button>

              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-white px-4 py-2.5 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
              >
                <Download className="h-4 w-4" />
                {t(lang, 'PDF பதிவிறக்கு', 'Download PDF')}
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#216B45] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#174D35]"
              >
                <FileCheck2 className="h-4 w-4" />
                {t(lang, 'அறிக்கையை இறுதி செய்', 'Generate Report')}
              </button>

              <button
                type="button"
                onClick={() => navigate('/submission-guidance')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D35] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#216B45]"
              >
                {t(lang, 'அடுத்து: சமர்ப்பிப்பு வழிகாட்டி', 'Submission Guidance')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
