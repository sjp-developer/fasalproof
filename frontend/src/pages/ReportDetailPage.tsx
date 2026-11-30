import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, Download, Edit3, Send, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { labelForCrop, labelForDamage, STATUS_LABELS, t } from '../i18n/translations';
import { api } from '../services/api';
import { CropLossReport } from '../types';
import { Navbar } from '../components/Navbar';

export const ReportDetailPage: React.FC = () => {
  const { reportId } = useParams<{ reportId: string }>();
  const { lang, selectReport } = useApp();
  const navigate = useNavigate();
  const [report, setReport] = useState<CropLossReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!reportId) return;
    setLoading(true);
    selectReport(reportId).then((rep) => {
      setReport(rep);
      setLoading(false);
    });
  }, [reportId, selectReport]);

  const handleDownloadPdf = async () => {
    if (!report) return;
    const blob = await api.downloadPdfBlob(report.id);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `FasalProof-${report.id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F6F7F1] pb-24">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[#7D857E]">
          Loading report...
        </main>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-[#F6F7F1] pb-24">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm font-bold text-[#C74B4B]">
          Report not found or access denied.
        </main>
      </div>
    );
  }

  const statusMeta = STATUS_LABELS[report.status] || STATUS_LABELS.DRAFT;

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <main className="page-fade mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEF2ED] pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-[#103D2B]">{report.id}</h1>
                {report.is_demo && (
                  <span className="rounded-lg border border-[#D9A441]/40 bg-[#D9A441]/15 px-2.5 py-0.5 text-xs font-extrabold text-[#8A6112]">
                    DEMO RECORD
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-semibold text-[#7D857E]">
                {t(lang, 'ஆதார நிறைவு:', 'Completeness:')}{' '}
                <strong className="text-[#28764B]">
                  {report.completeness_score}/{report.completeness_total}
                </strong>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                {t(lang, statusMeta.ta, statusMeta.en)}
              </span>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
              >
                <Download className="h-3.5 w-3.5 text-[#28764B]" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/report-review')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#28764B] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#174D35]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {t(lang, 'திருத்து', 'Edit / Review')}
              </button>
              <Link
                to={`/timeline/${report.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D35] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#103D2B]"
              >
                <Clock className="h-3.5 w-3.5 text-[#D9A441]" />
                {t(lang, 'காலவரிசை', 'Proof Timeline')}
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-3.5 sm:grid-cols-3">
            {[
              [t(lang, 'விவசாயி', 'Farmer'), `${report.farmer_name || '-'} (${report.mobile || '-'})`],
              [t(lang, 'பயிர்', 'Crop'), labelForCrop(report.crop, lang)],
              [t(lang, 'சேதம்', 'Damage Cause'), labelForDamage(report.damage_type, lang)],
              [t(lang, 'பரப்பளவு', 'Affected Area'), report.acres ? `${report.acres} acres` : '-'],
              [t(lang, 'சம்பவம்', 'Incident'), `${report.incident_date || '-'} ${report.incident_time || ''}`],
              [t(lang, 'இடம்', 'Location'), `${report.village || '-'}, ${report.district || '-'}`],
              [t(lang, 'சர்வே எண்', 'Survey No.'), report.survey_number || '-'],
              [t(lang, 'பாலிசி எண்', 'Policy No.'), report.policy_number || '-'],
              [
                t(lang, 'GPS', 'GPS Coordinates'),
                report.latitude != null && report.longitude != null
                  ? `${report.latitude.toFixed(5)}, ${report.longitude.toFixed(5)}`
                  : 'Not recorded',
              ],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7D857E]">{k}</p>
                <p className="mt-1 text-sm font-extrabold text-[#103D2B]">{v}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#103D2B]">
                {t(lang, 'இணைக்கப்பட்ட புகைப்படங்கள்', 'Evidence Photographs')} ({report.evidence?.length || 0})
              </h2>
              <Link to="/evidence" className="text-xs font-bold text-[#28764B] hover:underline">
                {t(lang, 'புகைப்படங்களை நிர்வகி →', 'Manage Photos →')}
              </Link>
            </div>
            {!report.evidence || report.evidence.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#CBD5CB] bg-[#F6F7F1] p-5 text-center text-xs text-[#7D857E]">
                No photographs uploaded yet.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                {report.evidence.map((ev) => (
                  <div
                    key={ev.id}
                    className="overflow-hidden rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1]"
                  >
                    <img
                      src={ev.local_preview_url || ev.file_url}
                      alt={ev.category}
                      className="h-44 w-full object-cover"
                    />
                    <div className="p-3.5 text-xs">
                      <p className="font-extrabold uppercase text-[#174D35]">{ev.category}</p>
                      <p className="mt-0.5 text-[11px] text-[#7D857E]">
                        {new Date(ev.captured_at).toLocaleString()}
                      </p>
                      {ev.sha256_hash && (
                        <p className="mt-1 flex items-center gap-1 truncate font-mono text-[10px] text-[#525A52]">
                          <ShieldCheck className="h-3 w-3 text-[#28764B]" />
                          {ev.sha256_hash.slice(0, 14)}...
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-[#EEF2ED] pt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#103D2B]">
                {t(lang, 'சமர்ப்பிப்புப் பதிவுகள்', 'Submission Records')}
              </h2>
              <Link
                to="/submission-guidance"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#28764B] hover:underline"
              >
                <Send className="h-3.5 w-3.5" />
                {t(lang, 'சமர்ப்பிப்பு வழிகாட்டி', 'Open Submission Guidance')}
              </Link>
            </div>
            {!report.submissions || report.submissions.length === 0 ? (
              <p className="mt-2 text-xs text-[#7D857E]">
                {t(lang, 'சமர்ப்பிப்பு முயற்சிகள் இன்னும் பதிவு செய்யப்படவில்லை.', 'No submission attempts recorded yet.')}
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {report.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E0E7DF] bg-[#F6F7F1] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-extrabold text-[#103D2B]">
                        {sub.channel} — {sub.acknowledgement_status}
                      </p>
                      <p className="text-[#525A52]">
                        {sub.ticket_number
                          ? `Ticket: ${sub.ticket_number} (User-entered, unverified)`
                          : 'Attempt logged without ticket'}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#7D857E]">
                      {new Date(sub.attempt_time).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
