import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  FileCheck2,
  Mic,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_LABELS, t } from '../i18n/translations';
import { api } from '../services/api';
import { TimelineEventItem } from '../types';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

export const TimelinePage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const { lang, activeReport, selectReport, isOffline } = useApp();
  const [events, setEvents] = useState<TimelineEventItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      if (!reportId) return;
      setLoading(true);
      const rep = await selectReport(reportId);
      if (!isOffline && !reportId.startsWith('LOCAL-')) {
        try {
          const res = await api.getTimeline(reportId);
          setEvents(res.events);
          setLoading(false);
          return;
        } catch {
          // fallback to cached events
        }
      }
      setEvents(rep?.timeline_events || []);
      setLoading(false);
    };
    load();
  }, [reportId, selectReport, isOffline]);

  const iconForEvent = (eventType: string) => {
    if (eventType.includes('PHOTO')) return Camera;
    if (eventType.includes('VOICE')) return Mic;
    if (eventType.includes('EVIDENCE')) return ShieldCheck;
    if (eventType.includes('REPORT_GENERATED')) return FileCheck2;
    if (eventType.includes('ATTEMPT') || eventType.includes('ACKNOWLEDGEMENT')) return Send;
    return Clock;
  };

  const report = activeReport?.id === reportId ? activeReport : null;
  const statusMeta = report ? STATUS_LABELS[report.status] : STATUS_LABELS.DRAFT;

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-6">
        <ReportFlowHeader />

        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFE9] pb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#216B45]">
                {t(lang, 'காலவரிசை ஆதாரப் பதிவு', 'Chronological Proof Timeline')}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold text-[#174D35]">
                {reportId}
              </h1>
              <p className="mt-1 text-xs text-[#788078]">
                {t(
                  lang,
                  'சேமிக்கப்பட்ட உண்மையான நிகழ்வுகளில் இருந்து நேரடியாக உருவாக்கப்பட்ட காலவரிசை.',
                  'Every entry below reflects an actual timestamped event stored in the FasalProof database.'
                )}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                {t(lang, statusMeta.ta, statusMeta.en)}
              </span>
              <Link
                to={`/reports/${reportId}`}
                className="rounded-xl border border-[#DCE4DC] px-3 py-1.5 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
              >
                {t(lang, 'அறிக்கை விவரம்', 'Report Details')}
              </Link>
            </div>
          </div>

          {loading ? (
            <p className="py-10 text-center text-sm text-[#788078]">
              {t(lang, 'காலவரிசையை ஏற்றுகிறது...', 'Loading proof timeline...')}
            </p>
          ) : events.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#788078]">
              {t(lang, 'காலவரிசை நிகழ்வுகள் இன்னும் இல்லை.', 'No timeline events recorded yet.')}
            </p>
          ) : (
            <div className="relative mt-6 space-y-6 before:absolute before:left-5 before:top-2 before:h-[calc(100%-16px)] before:w-0.5 before:bg-[#DCE4DC]">
              {events.map((ev) => {
                const Icon = iconForEvent(ev.event_type);
                const relatedPhoto = report?.evidence?.find(
                  (p) => p.id === ev.related_evidence_id
                );
                const isWarning = ev.status === 'warning';
                return (
                  <div key={ev.id} className="relative flex gap-4 pl-1">
                    <div
                      className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 bg-white ${
                        isWarning
                          ? 'border-amber-400 text-amber-700'
                          : 'border-[#216B45] text-[#174D35]'
                      }`}
                    >
                      {isWarning ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>

                    <div className="flex-1 rounded-xl border border-[#ECEFE9] bg-[#F7F8F3]/70 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#174D35]">{ev.title}</h3>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#788078]">
                          <CheckCircle2 className="h-3 w-3 text-[#3D9460]" />
                          {new Date(ev.timestamp).toLocaleString()}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#525A52]">{ev.description}</p>
                      {relatedPhoto && (
                        <div className="mt-3 flex items-center gap-3 rounded-lg border border-[#DCE4DC] bg-white p-2">
                          <img
                            src={relatedPhoto.local_preview_url || relatedPhoto.file_url}
                            alt={relatedPhoto.category}
                            className="h-12 w-16 rounded object-cover"
                          />
                          <div className="text-[11px] text-[#525A52]">
                            <p className="font-bold uppercase text-[#174D35]">
                              {relatedPhoto.category} evidence
                            </p>
                            {relatedPhoto.sha256_hash && (
                              <p className="font-mono text-[10px]">
                                SHA-256: {relatedPhoto.sha256_hash.slice(0, 14)}...
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
