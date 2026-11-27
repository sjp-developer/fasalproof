import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

export const EvidenceCheckPage: React.FC = () => {
  const { lang, activeReport, activeCompleteness, runCompletenessCheck } = useApp();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (activeReport) {
      setChecking(true);
      runCompletenessCheck(activeReport.id).finally(() => setChecking(false));
    }
  }, [activeReport?.id, runCompletenessCheck]);

  if (!activeReport) {
    return (
      <div className="min-h-screen bg-[#F7F8F3]">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center">
          <p className="text-sm text-[#788078]">
            {t(lang, 'சரிபார்க்க முதலில் ஒரு அறிக்கையைத் தேர்ந்தெடுக்கவும்.', 'Select or start a report first.')}
          </p>
        </main>
      </div>
    );
  }

  const comp = activeCompleteness;

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <ReportFlowHeader />

        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#216B45]">
                {t(lang, 'நிறைவு சரிபார்ப்பு இயந்திரம்', 'Evidence Completeness Checker')}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#174D35]">
                {comp ? t(lang, comp.headline_ta, comp.headline_en) : t(lang, 'சரிபார்க்கிறது...', 'Checking...')}
              </h1>
              <p className="mt-1 text-xs text-[#788078]">
                {comp?.ready_for_reporting
                  ? t(
                      lang,
                      'அனைத்து கட்டாயத் தகவல்களும் புகைப்படங்களும் தயாராக உள்ளன.',
                      'All mandatory fields and required photographs are verified.'
                    )
                  : t(
                      lang,
                      'அறிக்கையை இறுதி செய்ய கீழே உள்ள விடுபட்ட கட்டாய விவரங்களைச் சேர்க்கவும்.',
                      'Complete the missing mandatory items below before finalizing your report.'
                    )}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => runCompletenessCheck(activeReport.id)}
                disabled={checking}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] px-4 py-2.5 text-xs font-bold text-[#174D35] hover:bg-[#F7F8F3]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                {t(lang, 'மீண்டும் சரிபார்', 'Re-validate')}
              </button>

              <button
                type="button"
                onClick={() => navigate('/report-review')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#216B45]"
              >
                {t(lang, 'அறிக்கை மதிப்பாய்வுக்குச் செல்லவும்', 'Review & Generate Report')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {comp && (
            <>
              <div className="mt-5 h-3 w-full overflow-hidden rounded-full bg-[#E8F0E7]">
                <div
                  className="h-full bg-[#216B45] transition-all"
                  style={{ width: `${comp.percentage}%` }}
                />
              </div>

              {/* Validation Errors */}
              {comp.validation_errors.length > 0 && (
                <div className="mt-5 space-y-2 rounded-xl border border-red-200 bg-red-50 p-4">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-red-800">
                    <AlertCircle className="h-4 w-4" />
                    {t(lang, 'திருத்த வேண்டிய பிழைகள்', 'Validation Errors')}
                  </h2>
                  {comp.validation_errors.map((err) => (
                    <p key={err.field} className="text-xs text-red-700">
                      • {t(lang, err.message_ta, err.message_en)}
                    </p>
                  ))}
                </div>
              )}

              {/* Missing Mandatory / Scheme Items */}
              {comp.missing_items.length > 0 && (
                <div className="mt-6">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    {t(lang, 'விடுபட்ட தகவல்கள் (நடவடிக்கை தேவை)', 'Missing Information (Action Required)')}
                  </h2>
                  <div className="space-y-2.5">
                    {comp.missing_items.map((item) => (
                      <div
                        key={item.key}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-[#202820]">
                              {t(lang, item.label_ta, item.label_en)}
                            </span>
                            <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold uppercase text-amber-800 ring-1 ring-amber-200">
                              {item.tier.replace('_', ' ')}
                            </span>
                          </div>
                          {item.missing_categories && item.missing_categories.length > 0 && (
                            <p className="mt-1 text-xs text-amber-900">
                              Missing photos: {item.missing_categories.join(', ')}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(item.action_route)}
                          className="rounded-xl bg-[#174D35] px-4 py-2 text-xs font-bold text-white hover:bg-[#216B45]"
                        >
                          {t(lang, item.action_label_ta, item.action_label_en)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Additions */}
              {comp.recommended_additions.length > 0 && (
                <div className="mt-6">
                  <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#174D35]">
                    <Info className="h-4 w-4" />
                    {t(lang, 'பரிந்துரைக்கப்படும் கூடுதல் ஆதாரங்கள்', 'Recommended Additions')}
                  </h2>
                  <div className="space-y-2">
                    {comp.recommended_additions.map((item) => (
                      <div
                        key={item.key}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-4"
                      >
                        <span className="text-sm font-medium text-[#202820]">
                          {t(lang, item.label_ta, item.label_en)}
                        </span>
                        <button
                          type="button"
                          onClick={() => navigate(item.action_route)}
                          className="rounded-xl border border-[#DCE4DC] bg-white px-4 py-2 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
                        >
                          {t(lang, item.action_label_ta, item.action_label_en)}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Completed Items */}
              <div className="mt-6">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#174D35]">
                  <CheckCircle2 className="h-4 w-4 text-[#3D9460]" />
                  {t(lang, 'நிறைவடைந்த தகவல்கள்', 'Completed Information')} ({comp.completed_items.length})
                </h2>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {comp.completed_items.map((item) => (
                    <div
                      key={item.key}
                      className="flex items-start justify-between gap-2 rounded-xl border border-[#DCE4DC] bg-white p-3.5"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#174D35]">
                          {t(lang, item.label_ta, item.label_en)}
                        </p>
                        <p className="mt-0.5 text-xs text-[#525A52]">{item.value_summary}</p>
                      </div>
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#3D9460]" />
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
