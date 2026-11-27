import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Camera, ClipboardList, Mic, Play } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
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
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#216B45]">
            {t(lang, 'புதிய அறிக்கை செயல்முறை', 'New Crop-Loss Workflow')}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[#174D35]">
            {t(lang, 'பயிர் இழப்பு அறிக்கையைத் தொடங்குங்கள்', 'Start a Crop-Loss Report')}
          </h1>
          <p className="mt-2 text-sm text-[#525A52]">
            {t(
              lang,
              'தமிழ் குரல் உதவியாளர் மூலம் இயல்பாகப் பேசி விவரங்களைப் பதிவு செய்யலாம் அல்லது படிவத்தில் நேரடியாக உள்ளிடலாம்.',
              'Speak naturally in Tamil or English to fill details automatically, or enter details manually.'
            )}
          </p>

          {activeReport && activeReport.status === 'DRAFT' && (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#3D9460]/40 bg-[#E8F0E7]/60 p-4">
              <div>
                <p className="text-xs font-bold text-[#174D35]">
                  {t(lang, 'தற்போதைய வரைவு உள்ளது', 'Active Draft Available')}: {activeReport.id}
                </p>
                <p className="text-xs text-[#525A52]">
                  {activeReport.crop || t(lang, 'பயிர் பதிவு இல்லை', 'Crop pending')} •{' '}
                  {activeReport.completeness_score}/{activeReport.completeness_total}{' '}
                  {t(lang, 'நிறைவு', 'complete')}
                </p>
              </div>
              <button
                type="button"
                onClick={handleResume}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-[#174D35] shadow-sm ring-1 ring-[#DCE4DC] hover:bg-[#F7F8F3]"
              >
                <Play className="h-3.5 w-3.5" />
                {t(lang, 'வரைவைத் தொடரவும்', 'Resume Draft')}
              </button>
            </div>
          )}

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <button
              type="button"
              disabled={creating}
              onClick={() => handleCreateAndGo('/conversation')}
              className="flex flex-col justify-between rounded-2xl border-2 border-[#174D35] bg-[#174D35] p-6 text-left text-white shadow-sm transition hover:bg-[#216B45]"
            >
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
                  <Mic className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold">
                  {t(lang, 'தமிழ் குரல் உதவியாளருடன் தொடங்குக', 'Start with Tamil Voice Assistant')}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-emerald-50/90">
                  {t(
                    lang,
                    '“நேத்து night heavy rain, என் paddy ரெண்டு acre போச்சு” எனப் பேசினாலே விவரங்கள் நிரம்பும்.',
                    'Recommended: Speak naturally in Tamil, Tanglish, or English—we extract fields and ask only what is missing.'
                  )}
                </p>
              </div>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-[#D9A441]">
                {t(lang, 'குரல் பதிவைத் தொடங்குக', 'Launch Voice Capture')}
                <ArrowRight className="h-4 w-4" />
              </span>
            </button>

            <div className="flex flex-col justify-between rounded-2xl border border-[#DCE4DC] bg-[#F7F8F3] p-6">
              <div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#174D35]">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <h2 className="mt-4 text-lg font-extrabold text-[#174D35]">
                  {t(lang, 'படிவம் / புகைப்படத்துடன் தொடங்குக', 'Start with Manual Form or Photos')}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-[#525A52]">
                  {t(
                    lang,
                    'குரல் வசதி இல்லாதபோதோ அமைதியான இடத்திலோ நேரடியாகத் தட்டச்சு செய்யலாம்.',
                    'Create a blank draft and go straight to field photos or structured editing.'
                  )}
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => handleCreateAndGo('/report-review')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#174D35] ring-1 ring-[#DCE4DC] hover:bg-[#E8F0E7]"
                >
                  {t(lang, 'படிவம் நிரப்புக', 'Manual Form')}
                </button>
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => handleCreateAndGo('/evidence')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#174D35] ring-1 ring-[#DCE4DC] hover:bg-[#E8F0E7]"
                >
                  <Camera className="h-3.5 w-3.5" />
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
