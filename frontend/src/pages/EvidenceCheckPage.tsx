import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Camera,
  CheckCircle2,
  FileCheck2,
  MapPin,
  RefreshCw,
  Shield,
  Sprout,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { CompletenessCheckItem } from '../types';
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
      <div className="min-h-screen bg-[#F6F7F1] pb-24">
        <Navbar />
        <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-[#7D857E]">
          {t(lang, 'சரிபார்க்க முதலில் ஒரு அறிக்கையைத் தேர்ந்தெடுக்கவும்.', 'Select or start a report first.')}
        </main>
      </div>
    );
  }

  const comp = activeCompleteness;
  const score = comp?.score ?? activeReport.completeness_score ?? 0;
  const total = comp?.total ?? activeReport.completeness_total ?? 9;
  const pct = comp?.percentage ?? Math.round((score / Math.max(total, 1)) * 100);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (pct / 100) * circumference;

  const findCheck = (key: string): CompletenessCheckItem | undefined =>
    comp?.checks.find((c) => c.key === key);

  const sectionGroups: Array<{
    titleTa: string;
    titleEn: string;
    icon: typeof UserCheck;
    keys: string[];
  }> = [
    {
      titleTa: '1. விவசாயி தகவல்கள்',
      titleEn: '1. Farmer Information',
      icon: UserCheck,
      keys: ['farmer_identity'],
    },
    {
      titleTa: '2. பயிர் & சேத விவரம்',
      titleEn: '2. Crop Information',
      icon: Sprout,
      keys: ['crop', 'acres'],
    },
    {
      titleTa: '3. சம்பவ நேரம் & தேதி',
      titleEn: '3. Incident Information',
      icon: FileCheck2,
      keys: ['incident_datetime'],
    },
    {
      titleTa: '4. வயல் புகைப்படங்கள்',
      titleEn: '4. Required Photographs',
      icon: Camera,
      keys: ['evidence_photos'],
    },
    {
      titleTa: '5. கிராமம் & GPS இருப்பிடம்',
      titleEn: '5. Location Information',
      icon: MapPin,
      keys: ['village_district', 'location_gps'],
    },
    {
      titleTa: '6. காப்பீடு & சர்வே விவரங்கள்',
      titleEn: '6. Insurance Details',
      icon: Shield,
      keys: ['survey_number', 'policy_number'],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <main className="page-fade mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <ReportFlowHeader />

        {/* Top Verification Hero with Circular Progress */}
        <div className="mb-6 rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-center gap-6">
              <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                <svg className="h-32 w-32 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke="#E8F0E7"
                    strokeWidth="10"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r={radius}
                    fill="none"
                    stroke={comp?.ready_for_reporting ? '#28764B' : '#D9A441'}
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute text-center">
                  <p className="text-2xl font-extrabold text-[#103D2B]">
                    {score}/{total}
                  </p>
                  <p className="text-[11px] font-bold text-[#7D857E]">{pct}%</p>
                </div>
              </div>

              <div>
                <span className="inline-flex rounded-full bg-[#E8F0E7] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#174D35]">
                  {t(lang, '9-புள்ளி சரிபார்ப்பு', 'Evidence Completeness Checker')}
                </span>
                <h1 className="mt-2 text-2xl font-extrabold text-[#103D2B]">
                  {t(
                    lang,
                    `${total}-இல் ${score} தேவைகள் நிறைவடைந்துள்ளன.`,
                    `${score} of ${total} requirements completed.`
                  )}
                </h1>
                <p className="mt-1 text-sm text-[#7D857E]">
                  {comp?.ready_for_reporting
                    ? t(
                        lang,
                        'அனைத்து கட்டாயத் தகவல்களும் புகைப்படங்களும் தயாராக உள்ளன.',
                        'All mandatory details and field photographs are verified and ready for report generation.'
                      )
                    : t(
                        lang,
                        'கீழே மஞ்சள் நிறத்தில் உள்ள விடுபட்ட விவரங்களை உடனே பூர்த்தி செய்யலாம்.',
                        'Use the action buttons below to complete missing amber items before finalizing.'
                      )}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => runCompletenessCheck(activeReport.id)}
                disabled={checking}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-4 py-2.5 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                {t(lang, 'மீண்டும் சரிபார்', 'Re-validate')}
              </button>

              <button
                type="button"
                onClick={() => navigate('/report-review')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-5 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
              >
                {t(lang, 'அறிக்கை மதிப்பாய்வுக்குச் செல்லவும்', 'Review & Generate Report')}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Genuine Validation Errors */}
          {comp && comp.validation_errors.length > 0 && (
            <div className="mt-6 space-y-1.5 rounded-2xl border border-[#C74B4B]/40 bg-[#C74B4B]/10 p-4">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#9D2E2E]">
                <AlertCircle className="h-4 w-4" />
                {t(lang, 'திருத்த வேண்டிய பிழைகள்', 'Validation Errors')}
              </h2>
              {comp.validation_errors.map((err) => (
                <p key={err.field} className="text-xs font-medium text-[#9D2E2E]">
                  • {t(lang, err.message_ta, err.message_en)}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* 6 Categorized Verification Sections */}
        {comp && (
          <div className="grid gap-5 md:grid-cols-2">
            {sectionGroups.map((group) => {
              const Icon = group.icon;
              const items = group.keys
                .map(findCheck)
                .filter((x): x is CompletenessCheckItem => Boolean(x));

              return (
                <div
                  key={group.titleEn}
                  className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft"
                >
                  <div className="mb-3 flex items-center gap-2.5 border-b border-[#EEF2ED] pb-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#174D35]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <h2 className="text-sm font-extrabold text-[#103D2B]">
                      {t(lang, group.titleTa, group.titleEn)}
                    </h2>
                  </div>

                  <div className="space-y-2.5">
                    {items.map((item) => (
                      <div
                        key={item.key}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                          item.completed
                            ? 'border-[#6B9D70]/35 bg-[#E8F0E7]/50'
                            : 'border-[#D9A441]/45 bg-[#FEF9EC]'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {item.completed ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#28764B]" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 shrink-0 text-[#D9A441]" />
                            )}
                            <span className="text-xs font-extrabold text-[#202820]">
                              {t(lang, item.label_ta, item.label_en)}
                            </span>
                            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#7D857E]">
                              {item.tier.replace('_', ' ')}
                            </span>
                          </div>
                          {item.value_summary && (
                            <p className="mt-1 pl-6 text-xs font-medium text-[#174D35]">
                              {item.value_summary}
                            </p>
                          )}
                          {item.missing_categories && item.missing_categories.length > 0 && (
                            <p className="mt-1 pl-6 text-xs font-semibold text-[#7A540E]">
                              Missing: {item.missing_categories.join(', ')}
                            </p>
                          )}
                        </div>

                        {!item.completed && (
                          <button
                            type="button"
                            onClick={() => navigate(item.action_route)}
                            className="rounded-xl bg-[#174D35] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#103D2B]"
                          >
                            {t(lang, item.action_label_ta, item.action_label_en)}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};
