import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Camera, ClipboardList, Mic, Play, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { labelForCrop, t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';

export const NewReportPage: React.FC = () => {
  const { lang, activeReport, createNewReport, selectReport } = useApp();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);

  const handleCreateAndGo = async (destination: string) => {
    setCreating(true);
    try {
      await createNewReport();
      navigate(destination);
    } finally {
      setCreating(false);
    }
  };

  const handleResume = async () => {
    if (!activeReport) return;
    await selectReport(activeReport.id);
    navigate('/conversation');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <main className="page-fade mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-3xl border border-[#E0E7DF] bg-white p-7 shadow-card sm:p-9">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0E7] px-3 py-1 text-xs font-extrabold text-[#174D35]">
            <Sparkles className="h-3.5 w-3.5 text-[#D9A441]" />
            {t(lang, 'புதிய அறிக்கை செயல்முறை', 'New Crop-Loss Workflow')}
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-[#103D2B] sm:text-3xl">
            {t(lang, 'பயிர் இழப்பு அறிக்கையைத் தொடங்குங்கள்', 'Start a Crop-Loss Report')}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#7D857E]">
            {t(
              lang,
              'தமிழ் குரல் உதவியாளர் மூலம் இயல்பாகப் பேசி விவரங்களைப் பதிவு செய்யலாம் அல்லது படிவத்தில் நேரடியாக உள்ளிடலாம்.',
              'Speak naturally in Tamil or English to auto-fill details, or start directly with manual entry or photos.'
            )}
          </p>

          {activeReport && activeReport.status === 'DRAFT' && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#6B9D70]/40 bg-[#E8F0E7]/65 p-4">
              <div>
                <p className="text-xs font-extrabold text-[#174D35]">
                  {t(lang, 'தற்போதைய வரைவு தயாராக உள்ளது', 'Active Draft Available')}: {activeReport.id}
                </p>
                <p className="mt-0.5 text-xs text-[#525A52]">
                  {activeReport.crop ? labelForCrop(activeReport.crop, lang) : t(lang, 'பயிர் பதிவு இல்லை', 'Crop pending')} •{' '}
                  {activeReport.completeness_score}/{activeReport.completeness_total}{' '}
                  {t(lang, 'நிறைவு', 'complete')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResume}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[#174D35] shadow-soft ring-1 ring-[#DCE4DC] transition hover:bg-[#F6F7F1]"
              >
                <Play className="h-3.5 w-3.5 text-[#28764B]" />
                {t(lang, 'வரைவைத் தொடரவும்', 'Resume Draft')}
              </button>
            </div>
          )}

          <div className="mt-7 grid gap-5 sm:grid-cols-2">
            <button
              type="button"
              disabled={creating}
              onClick={() => handleCreateAndGo('/conversation')}
              className="group flex flex-col justify-between rounded-2xl bg-[#174D35] p-6 text-left text-white shadow-card transition hover:bg-[#103D2B] disabled:opacity-60"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 transition group-hover:scale-105">
                  <Mic className="h-6 w-6 text-[#D9A441]" />
                </div>
                <h2 className="mt-5 text-lg font-extrabold">
                  {t(lang, 'தமிழ் குரல் உதவியாளருடன் தொடங்குக', 'Start with Tamil Voice Assistant')}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-emerald-50/90">
                  {t(
                    lang,
                    '“நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு” எனப் பேசினாலே விவரங்கள் தானாக நிரம்பும்.',
                    'Recommended: Speak naturally in Tamil, Tanglish, or English—fields extract automatically and only missing details are asked.'
                  )}
                </p>
              </div>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-extrabold text-[#D9A441]">
                {t(lang, 'குரல் பதிவைத் தொடங்குக', 'Launch Voice Capture')}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </button>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1] p-6">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#174D35] shadow-soft">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-lg font-extrabold text-[#103D2B]">
                  {t(lang, 'படிவம் / புகைப்படத்துடன் தொடங்குக', 'Start with Manual Form or Photos')}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#525A52]">
                  {t(
                    lang,
                    'குரல் வசதி இல்லாதபோதோ அமைதியான இடத்திலோ நேரடியாகத் தட்டச்சு செய்யலாம் அல்லது புகைப்படம் எடுக்கலாம்.',
                    'Create a draft and jump straight to structured form fields or camera evidence capture.'
                  )}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => handleCreateAndGo('/report-review')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#174D35] shadow-soft ring-1 ring-[#DCE4DC] transition hover:bg-[#E8F0E7]"
                >
                  {t(lang, 'படிவம் நிரப்புக', 'Manual Form')}
                </button>
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => handleCreateAndGo('/evidence')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#174D35] shadow-soft ring-1 ring-[#DCE4DC] transition hover:bg-[#E8F0E7]"
                >
                  <Camera className="h-3.5 w-3.5 text-[#28764B]" />
                  {t(lang, 'புகைப்படங்கள்', 'Photos First')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
