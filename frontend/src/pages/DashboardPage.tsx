import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  HelpCircle,
  MapPin,
  Mic,
  Plus,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { labelForCrop, STATUS_LABELS, t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';

export const DashboardPage: React.FC = () => {
  const {
    user,
    lang,
    reports,
    dashboardStats,
    refreshReports,
    selectReport,
    createNewReport,
  } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    refreshReports();
  }, [refreshReports]);

  const handleStartNew = async () => {
    await createNewReport();
    navigate('/conversation');
  };

  const handleOpenReport = async (reportId: string) => {
    await selectReport(reportId);
    navigate(`/reports/${reportId}`);
  };

  const stats = dashboardStats || {
    total_reports: reports.length,
    draft_reports: reports.filter((r) => r.status === 'DRAFT').length,
    ready_reports: reports.filter((r) => r.status === 'READY_FOR_REPORTING').length,
    submission_attempted_reports: reports.filter((r) => r.status === 'SUBMISSION_ATTEMPTED').length,
    acknowledged_reports: reports.filter((r) => r.status === 'ACKNOWLEDGED').length,
    average_completeness_pct:
      reports.length > 0
        ? Math.round(
            reports.reduce(
              (s, r) => s + (r.completeness_score / Math.max(r.completeness_total || 9, 1)) * 100,
              0
            ) / reports.length
          )
        : 0,
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {user?.is_demo && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A441]/50 bg-[#D9A441]/15 px-4 py-3 text-xs text-[#6B4A0D]">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4" />
              {t(
                lang,
                'நீங்கள் மாதிரி பயன்முறையில் (Demonstration Mode) உள்ளீர்கள். கீழே உள்ள திருவையாறு நெல் அறிக்கை மாதிரித் தரவு மட்டுமே.',
                'Demonstration Mode active: The preloaded Thiruvaiyaru paddy record is clearly marked sample data, separate from real farmer records.'
              )}
            </span>
          </div>
        )}

        {/* Welcome Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#216B45]">
              {user?.name || 'Farmer'} • {user?.role?.replace('_', ' ')}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-[#174D35] sm:text-3xl">
              வணக்கம்! Welcome to FasalProof.
            </h1>
            <p className="mt-1 text-sm text-[#788078]">
              {t(
                lang,
                'உங்கள் பயிர் இழப்பு அறிக்கைகள் மற்றும் ஆதாரங்களை இங்கிருந்து நிர்வகிக்கலாம்.',
                'Manage your voice-captured crop-loss documentation, evidence checks, and reporting timelines.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartNew}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#174D35] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#216B45]"
          >
            <Mic className="h-4 w-4" />
            {t(lang, 'புதிய பயிர் இழப்பு அறிக்கை', 'Start New Crop-Loss Report')}
          </button>
        </div>

        {/* Real DB Statistics */}
        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft">
            <p className="text-xs font-semibold text-[#788078]">
              {t(lang, 'மொத்த அறிக்கைகள்', 'Total Reports')}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#174D35]">{stats.total_reports}</p>
          </div>

          <div className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft">
            <p className="text-xs font-semibold text-[#788078]">
              {t(lang, 'வரைவு அறிக்கைகள்', 'Draft Reports')}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-amber-700">{stats.draft_reports}</p>
          </div>

          <div className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft">
            <p className="text-xs font-semibold text-[#788078]">
              {t(lang, 'சராசரி ஆதார நிறைவு', 'Evidence Completion')}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#216B45]">
              {stats.average_completeness_pct}%
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft">
            <p className="text-xs font-semibold text-[#788078]">
              {t(lang, 'ஒப்புதல் பெற்றவை', 'With Acknowledgement')}
            </p>
            <p className="mt-2 text-3xl font-extrabold text-[#174D35]">
              {stats.acknowledged_reports}
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Recent Reports */}
          <div className="lg:col-span-8">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-[#174D35]">
                {t(lang, 'சமீபத்திய அறிக்கைகள்', 'Recent Reports')}
              </h2>
              <Link
                to="/reports"
                className="text-xs font-bold text-[#216B45] hover:underline"
              >
                {t(lang, 'அனைத்தையும் பார்க்க →', 'View all reports →')}
              </Link>
            </div>

            {reports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#CBD5CB] bg-white p-8 text-center">
                <FileText className="mx-auto h-10 w-10 text-[#788078]" />
                <p className="mt-3 text-sm font-semibold text-[#202820]">
                  {t(lang, 'இன்னும் அறிக்கைகள் எதுவும் இல்லை', 'No crop-loss reports yet')}
                </p>
                <p className="mt-1 text-xs text-[#788078]">
                  {t(
                    lang,
                    'தமிழ் குரல் உதவியாளரைப் பயன்படுத்தி உங்கள் முதல் அறிக்கையைத் தொடங்குங்கள்.',
                    'Start your first report using our Tamil voice assistant or manual entry.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#216B45] px-4 py-2 text-xs font-bold text-white"
                >
                  <Plus className="h-4 w-4" />
                  {t(lang, 'முதல் அறிக்கையை உருவாக்குக', 'Create First Report')}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {reports.slice(0, 5).map((r) => {
                  const statusMeta = STATUS_LABELS[r.status] || STATUS_LABELS.DRAFT;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => handleOpenReport(r.id)}
                      className="block w-full rounded-2xl border border-[#DCE4DC] bg-white p-5 text-left shadow-soft transition hover:border-[#3D9460]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-lg bg-[#E8F0E7] px-2.5 py-1 text-xs font-bold text-[#174D35]">
                            {r.id}
                          </span>
                          {r.is_demo && (
                            <span className="rounded bg-[#D9A441]/20 px-2 py-0.5 text-[11px] font-bold text-[#8A6112]">
                              DEMO
                            </span>
                          )}
                        </div>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}
                        >
                          {t(lang, statusMeta.ta, statusMeta.en)}
                        </span>
                      </div>

                      <div className="mt-3 grid gap-2 text-sm sm:grid-cols-4">
                        <div>
                          <p className="text-[11px] text-[#788078]">{t(lang, 'பயிர்', 'Crop')}</p>
                          <p className="font-bold text-[#202820]">{labelForCrop(r.crop, lang)}</p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#788078]">{t(lang, 'ஊர்', 'Village')}</p>
                          <p className="font-semibold text-[#202820]">
                            {r.village || t(lang, 'பதிவு இல்லை', 'Pending')}
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#788078]">{t(lang, 'தேதி & பரப்பு', 'Date & Area')}</p>
                          <p className="font-semibold text-[#202820]">
                            {r.incident_date || '-'} • {r.acres ?? '-'} ac
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-[#788078]">{t(lang, 'ஆதார நிறைவு', 'Completeness')}</p>
                          <p className="font-bold text-[#216B45]">
                            {r.completeness_score}/{r.completeness_total}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Deadline Alerts & Help Guidance */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-5">
              <div className="flex items-center gap-2 text-amber-900">
                <AlertTriangle className="h-5 w-5 shrink-0" />
                <h3 className="text-sm font-bold">
                  {t(lang, '72 மணி நேர அறிக்கை எச்சரிக்கை', 'Reporting Deadline Guidance')}
                </h3>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-amber-900/90">
                {t(
                  lang,
                  'PMFBY விதிகளின்படி உள்ளூர் இயற்கைச் சேதங்களை 72 மணி நேரத்திற்குள் 14447 அல்லது பயிர் காப்பீட்டு செயலி மூலம் தெரிவிக்க வேண்டும்.',
                  'Under localized calamity guidelines (PMFBY), crop losses generally need to be reported within 72 hours via helpline 14447 or the Crop Insurance App.'
                )}
              </p>
              <Link
                to="/submission-guidance"
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-[#174D35] hover:underline"
              >
                {t(lang, 'காலக்கெடு & 14447 வழிகாட்டியைப் பார்க்க', 'Check Deadline & 14447 Guide')}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft">
              <div className="flex items-center gap-2 text-[#174D35]">
                <HelpCircle className="h-5 w-5" />
                <h3 className="text-sm font-bold">
                  {t(lang, 'விரைவு வழிகாட்டுதல்', 'Quick Guidance')}
                </h3>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-[#525A52]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#3D9460]" />
                  {t(lang, '3 வயல் புகைப்படங்கள் (முழு, அருகில், எல்லை)', 'Capture wide, close-up & boundary photos')}
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#3D9460]" />
                  {t(lang, 'சர்வே எண் மற்றும் பாலிசி எண்ணைத் தயாராக வைக்கவும்', 'Keep Survey No. & Policy No. ready')}
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#3D9460]" />
                  {t(lang, 'அழைப்புப் பதிவு எண்ணை Proof Timeline-இல் சேர்க்கவும்', 'Record helpline ticket in Proof Timeline')}
                </li>
              </ul>
              <Link
                to="/help"
                className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#216B45] hover:underline"
              >
                {t(lang, 'முழு உதவி மையம் →', 'Open Help Center →')}
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
