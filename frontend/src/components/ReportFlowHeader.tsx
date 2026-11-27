import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Camera, CheckSquare, Clock, FileCheck2, Mic, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { SyncStatusBadge } from './SyncStatusBadge';

export const ReportFlowHeader: React.FC = () => {
  const { activeReport, lang, syncPendingQueue } = useApp();
  const location = useLocation();

  if (!activeReport) return null;

  const steps = [
    {
      path: '/conversation',
      icon: Mic,
      ta: '1. குரல் பதிவு',
      en: '1. Voice Capture',
    },
    {
      path: '/evidence',
      icon: Camera,
      ta: '2. புகைப்படம்',
      en: '2. Evidence',
    },
    {
      path: '/evidence-check',
      icon: CheckSquare,
      ta: '3. சரிபார்ப்பு',
      en: '3. Completeness',
    },
    {
      path: '/report-review',
      icon: FileCheck2,
      ta: '4. அறிக்கை',
      en: '4. Report Review',
    },
    {
      path: '/submission-guidance',
      icon: Send,
      ta: '5. வழிகாட்டுதல்',
      en: '5. Submit Guide',
    },
    {
      path: `/timeline/${activeReport.id}`,
      icon: Clock,
      ta: '6. காலவரிசை',
      en: '6. Timeline',
    },
  ];

  return (
    <div className="mb-6 rounded-2xl border border-[#DCE4DC] bg-white p-4 shadow-soft">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-[#E8F0E7] px-2.5 py-1 text-xs font-bold text-[#174D35]">
            {activeReport.id}
          </span>
          {activeReport.is_demo && (
            <span className="rounded-md bg-[#D9A441]/20 px-2 py-0.5 text-xs font-semibold text-[#8A6112]">
              {t(lang, 'மாதிரி அறிக்கை', 'Demonstration Data')}
            </span>
          )}
          <span className="text-xs text-[#788078]">
            {t(
              lang,
              `நிறைவு: ${activeReport.completeness_score}/${activeReport.completeness_total}`,
              `Completeness: ${activeReport.completeness_score}/${activeReport.completeness_total}`
            )}
          </span>
        </div>
        <SyncStatusBadge
          status={activeReport.sync_status || 'synced'}
          lang={lang}
          onRetry={syncPendingQueue}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1">
        {steps.map((step) => {
          const Icon = step.icon;
          const active = location.pathname === step.path;
          return (
            <Link
              key={step.path}
              to={step.path}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                active
                  ? 'border-[#174D35] bg-[#174D35] text-white shadow-sm'
                  : 'border-[#E2E8E2] bg-[#F7F8F3] text-[#202820] hover:border-[#3D9460] hover:bg-[#E8F0E7]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t(lang, step.ta, step.en)}
            </Link>
          );
        })}
      </div>
    </div>
  );
};
