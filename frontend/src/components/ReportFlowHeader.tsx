import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Camera, Check, CheckSquare, Clock, FileCheck2, Mic, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { SyncStatusBadge } from './SyncStatusBadge';

export const ReportFlowHeader: React.FC = () => {
  const { activeReport, lang, syncPendingQueue } = useApp();
  const location = useLocation();

  if (!activeReport) return null;

  const steps = [
    { path: '/conversation', icon: Mic, num: '1', ta: 'குரல் பதிவு', en: 'Voice Capture' },
    { path: '/evidence', icon: Camera, num: '2', ta: 'புகைப்படம்', en: 'Evidence' },
    { path: '/evidence-check', icon: CheckSquare, num: '3', ta: 'சரிபார்ப்பு', en: 'Completeness' },
    { path: '/report-review', icon: FileCheck2, num: '4', ta: 'அறிக்கை', en: 'Report Review' },
    { path: '/submission-guidance', icon: Send, num: '5', ta: 'வழிகாட்டுதல்', en: 'Submit Guide' },
    { path: `/timeline/${activeReport.id}`, icon: Clock, num: '6', ta: 'காலவரிசை', en: 'Timeline' },
  ];

  const activeIndex = steps.findIndex((s) => location.pathname === s.path);
  const pct = Math.round(
    (activeReport.completeness_score / Math.max(activeReport.completeness_total || 9, 1)) * 100
  );

  return (
    <div className="mb-6 rounded-2xl border border-[#E0E7DF] bg-white p-4 shadow-soft sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-xl bg-[#174D35] px-3 py-1 text-xs font-extrabold tracking-wide text-white">
            {activeReport.id}
          </span>
          {activeReport.is_demo && (
            <span className="rounded-lg border border-[#D9A441]/40 bg-[#D9A441]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#8A6112]">
              {t(lang, 'மாதிரி அறிக்கை', 'Demonstration Data')}
            </span>
          )}
          <div className="flex items-center gap-2 rounded-xl bg-[#F6F7F1] px-3 py-1 text-xs">
            <span className="font-semibold text-[#7D857E]">
              {t(lang, 'நிறைவு:', 'Completeness:')}
            </span>
            <span className="font-extrabold text-[#174D35]">
              {activeReport.completeness_score}/{activeReport.completeness_total}
            </span>
            <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#DCE4DC]">
              <div
                className="h-full rounded-full bg-[#28764B] transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
        <SyncStatusBadge
          status={activeReport.sync_status || 'synced'}
          lang={lang}
          onRetry={syncPendingQueue}
        />
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const active = location.pathname === step.path;
          const passed = activeIndex > idx;
          return (
            <Link
              key={step.path}
              to={step.path}
              className={`group inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                active
                  ? 'border-[#174D35] bg-[#174D35] text-white shadow-soft'
                  : passed
                  ? 'border-[#6B9D70]/40 bg-[#E8F0E7]/70 text-[#174D35] hover:bg-[#E8F0E7]'
                  : 'border-[#E4EAE3] bg-[#F6F7F1] text-[#202820] hover:border-[#6B9D70] hover:bg-white'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${
                  active
                    ? 'bg-[#D9A441] text-[#103D2B]'
                    : passed
                    ? 'bg-[#28764B] text-white'
                    : 'bg-white text-[#7D857E]'
                }`}
              >
                {passed ? <Check className="h-3 w-3" /> : step.num}
              </span>
              <Icon className="h-3.5 w-3.5" />
              <span>{t(lang, step.ta, step.en)}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
