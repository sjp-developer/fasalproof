import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, Download, Edit3, Send } from 'lucide-react';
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
      <div className="min-h-screen bg-[#F7F8F3]">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-[#788078]">
          Loading report...
        </main>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="min-h-screen bg-[#F7F8F3]">
        <Navbar />
        <main className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-red-700">
          Report not found or access denied.
        </main>
      </div>
    );
  }

  const statusMeta = STATUS_LABELS[report.status] || STATUS_LABELS.DRAFT;

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ECEFE9] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-[#174D35]">{report.id}</h1>
                {report.is_demo && (
                  <span className="rounded bg-[#D9A441]/20 px-2 py-0.5 text-xs font-bold text-[#8A6112]">
                    DEMO RECORD
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-[#788078]">
                {t(lang, 'நிறைவு:', 'Completeness:')} {report.completeness_score}/{report.completeness_total}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`rounded-full border px-3 py-1 text-xs font-bold ${statusMeta.badgeClass}`}>
                {t(lang, statusMeta.ta, statusMeta.en)}
              </span>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] px-3 py-2 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => navigate('/report-review')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#216B45] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#174D35]"
              >
                <Edit3 className="h-3.5 w-3.5" />
                {t(lang, 'திருத்து', 'Edit / Continue')}
              </button>
              <Link
                to={`/timeline/${report.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D35] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#216B45]"
              >
                <Clock className="h-3.5 w-3.5" />
                {t(lang, 'காலவரிசை', 'Proof Timeline')}
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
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
              <div key={k} className="rounded-xl border border-[#ECEFE9] bg-[#F7F8F3] p-3.5">
                <p className="text-[11px] font-semibold text-[#788078]">{k}</p>
                <p className="mt-1 text-sm font-bold text-[#202820]">{v}</p>
              </div>
            ))}
          </div>

          {/* Evidence Gallery */}
          <div className="mt-7">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#174D35]">
                {t(lang, 'இணைக்கப்பட்ட புகைப்படங்கள்', 'Evidence Photographs')} ({report.evidence?.length || 0})
              </h2>
              <Link
                to="/evidence"
                className="text-xs font-bold text-[#216B45] hover:underline"
              >
                {t(lang, 'புகைப்படங்களை நிர்வகி →', 'Manage Photos →')}
              </Link>
            </div>
            {(!report.evidence || report.evidence.length === 0) ? (
              <p className="text-xs text-[#788078]">No photographs uploaded yet.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                {report.evidence.map((ev) => (
                  <div key={ev.id} className="overflow-hidden rounded-xl border border-[#DCE4DC] bg-[#F7F8F3]">
                    <img
                      src={ev.local_preview_url || ev.file_url}
                      alt={ev.category}
                      className="h-40 w-full object-cover"
                    />
                    <div className="p-3 text-xs">
                      <p className="font-bold uppercase text-[#174D35]">{ev.category}</p>
                      <p className="text-[11px] text-[#788078]">
                        {new Date(ev.captured_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submission Records */}
          <div className="mt-7 border-t border-[#ECEFE9] pt-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-extrabold text-[#174D35]">
                {t(lang, 'சமர்ப்பிப்புப் பதிவுகள்', 'Submission Records')}
              </h2>
              <Link
                to="/submission-guidance"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#216B45] hover:underline"
              >
                <Send className="h-3.5 w-3.5" />
                {t(lang, 'சமர்ப்பிப்பு வழிகாட்டி', 'Open Submission Guidance')}
              </Link>
            </div>
            {(!report.submissions || report.submissions.length === 0) ? (
              <p className="mt-2 text-xs text-[#788078]">
                {t(lang, 'சமர்ப்பிப்பு முயற்சிகள் இன்னும் பதிவு செய்யப்படவில்லை.', 'No submission attempts recorded yet.')}
              </p>
            ) : (
              <div className="mt-3 space-y-2">
                {report.submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#174D35]">
                        {sub.channel} — {sub.acknowledgement_status}
                      </p>
                      <p className="text-[#525A52]">
                        {sub.ticket_number ? `Ticket: ${sub.ticket_number} (User-entered, unverified)` : 'No ticket entered'}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#788078]">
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
