import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileCheck2,
  Mic,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATUS_LABELS, t } from '../i18n/translations';
import { api, resolveFileUrl } from '../services/api';
import { TimelineEventItem } from '../types';
import { Navbar } from '../components/Navbar';
import { ReportFlowHeader } from '../components/ReportFlowHeader';

export const TimelinePage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const { lang, activeReport, selectReport, isOffline } = useApp();
  const [events, setEvents] = useState<TimelineEventItem[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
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

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const iconForEvent = (eventType: string) => {
    if (eventType.includes('PHOTO')) return Camera;
    if (eventType.includes('VOICE')) return Mic;
    if (eventType.includes('EVIDENCE')) return ShieldCheck;
    if (eventType.includes('REPORT_GENERATED')) return FileCheck2;
    if (eventType.includes('ACKNOWLEDGEMENT')) return Award;
    if (eventType.includes('ATTEMPT') || eventType.includes('GUIDANCE')) return Send;
    if (eventType.includes('INITIATED')) return Sparkles;
    return Clock;
  };

  const report = activeReport?.id === reportId ? activeReport : null;
  const statusMeta = report ? STATUS_LABELS[report.status] : STATUS_LABELS.DRAFT;

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <main className="page-fade mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <ReportFlowHeader />

        <div className="rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF2ED] pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E8F0E7] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#174D35]">
                <Clock className="h-3.5 w-3.5 text-[#28764B]" />
                {t(lang, 'காலவரிசை ஆதாரப் பதிவு', 'Chronological Proof Timeline')}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#103D2B]">{reportId}</h1>
              <p className="mt-1 text-xs text-[#7D857E]">
                {t(
                  lang,
                  'சேமிக்கப்பட்ட உண்மையான நிகழ்வுகளில் இருந்து நேரடியாக உருவாக்கப்பட்ட காலவரிசை.',
                  'Tamper-evident chronological log generated exclusively from stored application events.'
                )}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                {t(lang, statusMeta.ta, statusMeta.en)}
              </span>
              <Link
                to={`/reports/${reportId}`}
                className="rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-4 py-2 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
              >
                {t(lang, 'அறிக்கை விவரம்', 'Report Details')}
              </Link>
            </div>
          </div>

          {loading ? (
            <p className="py-12 text-center text-sm font-medium text-[#7D857E]">
              {t(lang, 'காலவரிசையை ஏற்றுகிறது...', 'Loading chronological proof timeline...')}
            </p>
          ) : events.length === 0 ? (
            <p className="py-12 text-center text-sm text-[#7D857E]">
              {t(lang, 'காலவரிசை நிகழ்வுகள் இன்னும் இல்லை.', 'No timeline events recorded yet.')}
            </p>
          ) : (
            <div className="relative mt-8 space-y-6 before:absolute before:bottom-4 before:left-[19px] before:top-4 before:w-0.5 before:bg-gradient-to-b before:from-[#174D35] before:via-[#6B9D70] before:to-[#D9A441]">
              {events.map((ev) => {
                const Icon = iconForEvent(ev.event_type);
                const relatedPhoto = report?.evidence?.find(
                  (p) => p.id === ev.related_evidence_id
                );
                const isWarning = ev.status === 'warning';
                const expanded = Boolean(expandedIds[ev.id]);
                const hasMeta =
                  Boolean(relatedPhoto) ||
                  (ev.metadata && Object.keys(ev.metadata).length > 0);

                return (
                  <div key={ev.id} className="relative flex gap-4">
                    <div
                      className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 bg-white shadow-soft ${
                        isWarning
                          ? 'border-[#D9A441] text-[#8A6112]'
                          : 'border-[#174D35] text-[#174D35]'
                      }`}
                    >
                      {isWarning ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Icon className="h-4 w-4" />
                      )}
                    </div>

                    <div className="flex-1 rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1]/80 p-4 transition hover:border-[#6B9D70] hover:bg-white">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-extrabold text-[#103D2B]">{ev.title}</h3>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                isWarning
                                  ? 'bg-[#FEF9EC] text-[#8A6112]'
                                  : 'bg-[#E8F0E7] text-[#174D35]'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {ev.status}
                            </span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#525A52]">
                            {ev.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#7D857E] ring-1 ring-[#E4EAE3]">
                            {new Date(ev.timestamp).toLocaleString()}
                          </span>
                          {hasMeta && (
                            <button
                              type="button"
                              onClick={() => toggleExpand(ev.id)}
                              aria-label="Toggle event details"
                              className="rounded-lg border border-[#DCE4DC] bg-white p-1 text-[#174D35] hover:bg-[#E8F0E7]"
                            >
                              {expanded ? (
                                <ChevronUp className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronDown className="h-3.5 w-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {(relatedPhoto || expanded) && (
                        <div className="mt-3 space-y-2 border-t border-[#E4EAE3] pt-3">
                          {relatedPhoto && (
                            <div className="flex items-center gap-3 rounded-xl border border-[#DCE4DC] bg-white p-2.5">
                              <img
                                src={resolveFileUrl(relatedPhoto.local_preview_url || relatedPhoto.file_url)}
                                alt={relatedPhoto.category}
                                className="h-14 w-20 rounded-lg object-cover"
                              />
                              <div className="text-[11px] text-[#525A52]">
                                <p className="font-extrabold uppercase text-[#174D35]">
                                  {relatedPhoto.category} evidence
                                </p>
                                {relatedPhoto.sha256_hash && (
                                  <p className="font-mono text-[10px] text-[#7D857E]">
                                    SHA-256: {relatedPhoto.sha256_hash.slice(0, 18)}...
                                  </p>
                                )}
                              </div>
                            </div>
                          )}

                          {expanded && ev.metadata && Object.keys(ev.metadata).length > 0 && (
                            <div className="rounded-xl bg-white p-2.5 font-mono text-[11px] text-[#525A52]">
                              {Object.entries(ev.metadata).map(([k, v]) => (
                                <div key={k}>
                                  <span className="font-bold text-[#174D35]">{k}:</span>{' '}
                                  {String(v)}
                                </div>
                              ))}
                            </div>
                          )}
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
