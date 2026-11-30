import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileEdit,
  FileText,
  FolderOpen,
  HelpCircle,
  MapPin,
  Mic,
  Plus,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { labelForCrop, STATUS_LABELS, t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';
import { DashboardSkeleton } from '../components/Skeleton';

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    refreshReports().finally(() => setLoading(false));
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

  // Compute live 72-hour deadline countdown ONLY when a report has an actual incident_date
  const openReportWithDate = reports.find(
    (r) => r.incident_date && r.status !== 'ACKNOWLEDGED'
  );
  let deadlineCountdown: { hours: number; mins: number; expired: boolean; reportId: string } | null = null;
  if (openReportWithDate?.incident_date) {
    const startMs = new Date(`${openReportWithDate.incident_date}T12:00:00`).getTime();
    if (!Number.isNaN(startMs)) {
      const diffMs = startMs + 72 * 60 * 60 * 1000 - Date.now();
      deadlineCountdown = {
        hours: Math.max(0, Math.floor(diffMs / (1000 * 60 * 60))),
        mins: Math.max(0, Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))),
        expired: diffMs <= 0,
        reportId: openReportWithDate.id,
      };
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />

      <main className="page-fade mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {user?.is_demo && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A441]/45 bg-[#FEF9EC] px-4 py-3 text-xs text-[#7A540E]">
            <span className="inline-flex items-center gap-2 font-semibold">
              <Sparkles className="h-4 w-4 text-[#D9A441]" />
              {t(
                lang,
                'மாதிரி பயன்முறை (Demonstration Mode): கீழே உள்ள திருவையாறு நெல் அறிக்கை மாதிரித் தரவு மட்டுமே; உண்மையான விவசாயி தரவிலிருந்து தனித்து வைக்கப்பட்டுள்ளது.',
                'Demonstration Mode active: The preloaded Thiruvaiyaru paddy record is clearly marked sample data, separate from private farmer records.'
              )}
            </span>
          </div>
        )}

        {/* Welcome Hero */}
        <section className="relative mb-7 overflow-hidden rounded-3xl border border-[#174D35]/15 bg-[#174D35] text-white shadow-card">
          <img
            src="/images/hero-farmer.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
          />
          <div className="relative grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-50">
                <span>{user?.name || 'Farmer'}</span>
                <span>•</span>
                <span>{user?.role?.replace('_', ' ') || 'farmer'}</span>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-4xl">
                வணக்கம்! Welcome to FasalProof.
              </h1>
              <p className="mt-1.5 text-base font-bold text-[#D9A441]">
                {t(
                  lang,
                  'உங்கள் வயல். உங்கள் குரல். உங்கள் ஆதாரம்.',
                  'Your fields. Your voice. Your proof.'
                )}
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-emerald-50/90">
                {t(
                  lang,
                  'உங்கள் பயிர் இழப்பு அறிக்கைகள், புகைப்பட ஆதாரங்கள் மற்றும் காப்பீட்டு முன்னேற்றத்தை ஒரே இடத்தில் நிர்வகிக்கலாம்.',
                  'Manage your crop-loss reports, evidence and reporting progress in one place.'
                )}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleStartNew}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#D9A441] px-5 py-3 text-sm font-extrabold text-[#103D2B] shadow-soft transition hover:bg-[#e4b252]"
                >
                  <Mic className="h-4 w-4" />
                  {t(lang, 'புதிய பயிர் இழப்பு அறிக்கை', 'Start New Crop-Loss Report')}
                </button>
                <Link
                  to="/reports"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
                >
                  <FolderOpen className="h-4 w-4" />
                  {t(lang, 'என் அறிக்கைகளைப் பார்க்க', 'Explore My Reports')}
                </Link>
              </div>
            </div>

            <div className="hidden lg:col-span-4 lg:flex lg:justify-end">
              <div className="w-full max-w-xs rounded-2xl border border-white/15 bg-[#103D2B]/85 p-5 backdrop-blur-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#D9A441]">
                  {t(lang, 'ஆதாரத் தயார்நிலை', 'Documentation Health')}
                </p>
                <p className="mt-2 text-3xl font-extrabold">{stats.average_completeness_pct}%</p>
                <p className="mt-1 text-xs text-emerald-50/80">
                  {t(
                    lang,
                    'உங்கள் அறிக்கைகளின் சராசரி 9-புள்ளி நிறைவு',
                    'Average 9-point evidence readiness across saved reports'
                  )}
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className="h-full rounded-full bg-[#D9A441] transition-all duration-500"
                    style={{ width: `${stats.average_completeness_pct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {loading && reports.length === 0 ? (
          <DashboardSkeleton />
        ) : (
          <>
            {/* KPI Cards */}
            <section className="mb-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft transition hover:border-[#6B9D70]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7D857E]">
                    {t(lang, 'மொத்த அறிக்கைகள்', 'Total Reports')}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#174D35]">
                    <FileText className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#103D2B]">{stats.total_reports}</p>
                <p className="mt-1 text-xs text-[#7D857E]">
                  {t(lang, 'சேமிக்கப்பட்ட மொத்தப் பதிவுகள்', 'All stored crop-loss records')}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft transition hover:border-[#D9A441]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7D857E]">
                    {t(lang, 'வரைவு அறிக்கைகள்', 'Draft Reports')}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FEF9EC] text-[#8A6112]">
                    <FileEdit className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#8A6112]">{stats.draft_reports}</p>
                <p className="mt-1 text-xs text-[#7D857E]">
                  {t(lang, 'மேலும் தகவல்கள் சேர்க்க வேண்டியவை', 'In-progress drafts on device/server')}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft transition hover:border-[#6B9D70]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7D857E]">
                    {t(lang, 'ஆதார நிறைவு', 'Evidence Completion')}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F0E7] text-[#28764B]">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#28764B]">
                  {stats.average_completeness_pct}%
                </p>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E8F0E7]">
                  <div
                    className="h-full rounded-full bg-[#28764B]"
                    style={{ width: `${stats.average_completeness_pct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft transition hover:border-[#6B9D70]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#7D857E]">
                    {t(lang, 'அதிகாரப்பூர்வ ஒப்புதல்', 'Official Acknowledgements')}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#174D35] text-white">
                    <Award className="h-4 w-4 text-[#D9A441]" />
                  </div>
                </div>
                <p className="mt-3 text-3xl font-extrabold text-[#174D35]">
                  {stats.acknowledged_reports}
                </p>
                <p className="mt-1 text-xs text-[#7D857E]">
                  {t(lang, 'உதவி எண் டிக்கெட் பதிவு பெற்றவை', 'Reports with helpline ticket logged')}
                </p>
              </div>
            </section>

            {/* Main Grid: Recent Reports + Side Panels */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Recent Reports */}
              <section className="lg:col-span-8">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-extrabold text-[#103D2B]">
                      {t(lang, 'சமீபத்திய அறிக்கைகள்', 'Recent Reports')}
                    </h2>
                    <p className="text-xs text-[#7D857E]">
                      {t(lang, 'முழு விவரங்களைப் பார்க்க அறிக்கையைத் தட்டவும்', 'Select a report to view details, photos, or timeline')}
                    </p>
                  </div>
                  <Link
                    to="/reports"
                    className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#174D35] ring-1 ring-[#E0E7DF] transition hover:bg-[#E8F0E7]"
                  >
                    {t(lang, 'அனைத்தும்', 'View All')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {reports.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-[#CBD5CB] bg-white p-10 text-center shadow-soft">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F0E7] text-[#174D35]">
                      <FileText className="h-6 w-6" />
                    </div>
                    <h3 className="mt-4 text-base font-extrabold text-[#202820]">
                      {t(lang, 'இன்னும் அறிக்கைகள் எதுவும் இல்லை', 'No crop-loss reports yet')}
                    </h3>
                    <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-[#7D857E]">
                      {t(
                        lang,
                        'தமிழ் குரல் உதவியாளரைப் பயன்படுத்தி உங்கள் முதல் பயிர் இழப்பு அறிக்கையைத் தொடங்குங்கள்.',
                        'Start your first report using Tamil voice capture or guided manual entry.'
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={handleStartNew}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#174D35] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#103D2B]"
                    >
                      <Plus className="h-4 w-4" />
                      {t(lang, 'முதல் அறிக்கையை உருவாக்குக', 'Create First Report')}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    {reports.slice(0, 5).map((r) => {
                      const statusMeta = STATUS_LABELS[r.status] || STATUS_LABELS.DRAFT;
                      const pct = Math.round(
                        (r.completeness_score / Math.max(r.completeness_total || 9, 1)) * 100
                      );
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => handleOpenReport(r.id)}
                          className="group block w-full rounded-2xl border border-[#E0E7DF] bg-white p-5 text-left shadow-soft transition hover:-translate-y-0.5 hover:border-[#28764B] hover:shadow-card"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="rounded-lg bg-[#E8F0E7] px-2.5 py-1 text-xs font-extrabold text-[#174D35]">
                                {r.id}
                              </span>
                              {r.is_demo && (
                                <span className="rounded-md border border-[#D9A441]/40 bg-[#D9A441]/15 px-2 py-0.5 text-[10px] font-bold text-[#8A6112]">
                                  DEMO
                                </span>
                              )}
                            </div>
                            <span
                              className={`rounded-full border px-3 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                            >
                              {t(lang, statusMeta.ta, statusMeta.en)}
                            </span>
                          </div>

                          <div className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
                            <div>
                              <p className="text-[11px] font-semibold text-[#7D857E]">
                                {t(lang, 'பயிர்', 'Crop')}
                              </p>
                              <p className="mt-0.5 font-extrabold text-[#103D2B]">
                                {labelForCrop(r.crop, lang)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold text-[#7D857E]">
                                {t(lang, 'ஊர்', 'Village')}
                              </p>
                              <p className="mt-0.5 inline-flex items-center gap-1 font-bold text-[#202820]">
                                <MapPin className="h-3.5 w-3.5 text-[#6B9D70]" />
                                {r.village || t(lang, 'பதிவு இல்லை', 'Pending')}
                              </p>
                            </div>
                            <div>
                              <p className="text-[11px] font-semibold text-[#7D857E]">
                                {t(lang, 'தேதி & ஏக்கர்', 'Date & Area')}
                              </p>
                              <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-[#202820]">
                                <Calendar className="h-3.5 w-3.5 text-[#6B9D70]" />
                                {r.incident_date || '-'} • {r.acres ?? '-'} ac
                              </p>
                            </div>
                            <div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-semibold text-[#7D857E]">
                                  {t(lang, 'நிறைவு', 'Evidence')}
                                </span>
                                <span className="font-extrabold text-[#28764B]">
                                  {r.completeness_score}/{r.completeness_total}
                                </span>
                              </div>
                              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#E8F0E7]">
                                <div
                                  className="h-full rounded-full bg-[#28764B] transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Side Panels */}
              <aside className="space-y-4 lg:col-span-4">
                {/* Reporting Deadline Guidance */}
                <div className="rounded-2xl border border-[#D9A441]/45 bg-[#FEF9EC] p-5 shadow-soft">
                  <div className="flex items-center gap-2 text-[#7A540E]">
                    <AlertTriangle className="h-5 w-5 shrink-0 text-[#D9A441]" />
                    <h3 className="text-sm font-extrabold">
                      {t(lang, '72 மணி நேர அறிக்கை வழிகாட்டுதல்', 'Reporting Deadline Guidance')}
                    </h3>
                  </div>

                  {deadlineCountdown ? (
                    <div className="mt-3 rounded-xl border border-[#D9A441]/35 bg-white p-3.5">
                      <p className="text-[11px] font-bold text-[#7D857E]">
                        {deadlineCountdown.reportId} • {t(lang, '72-மணி நேர சாளரம்', '72h Window')}
                      </p>
                      <p className="mt-1 text-lg font-extrabold text-[#103D2B]">
                        {deadlineCountdown.expired
                          ? t(lang, 'காலம் முடிந்தது — உடனே 14447 அழைக்கவும்', 'Window elapsed — Call 14447 now')
                          : t(
                              lang,
                              `${deadlineCountdown.hours} மணி ${deadlineCountdown.mins} நிமிடம் மீதம்`,
                              `${deadlineCountdown.hours}h ${deadlineCountdown.mins}m remaining`
                            )}
                      </p>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs leading-relaxed text-[#7A540E]/90">
                      {t(
                        lang,
                        'PMFBY விதிகளின்படி உள்ளூர் இயற்கைச் சேதங்களை 72 மணி நேரத்திற்குள் 14447 அல்லது பயிர் காப்பீட்டு செயலி மூலம் தெரிவிக்க வேண்டும்.',
                        'Localized calamity losses generally must be reported within 72 hours via helpline 14447 or the Crop Insurance App.'
                      )}
                    </p>
                  )}

                  <Link
                    to="/submission-guidance"
                    className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#174D35] hover:underline"
                  >
                    {t(lang, '14447 வழிகாட்டுதலைத் திறக்க', 'Open Submission Guidance')}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Quick Guidance */}
                <div className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft">
                  <div className="flex items-center gap-2 text-[#174D35]">
                    <CheckCircle2 className="h-5 w-5 text-[#28764B]" />
                    <h3 className="text-sm font-extrabold">
                      {t(lang, 'விரைவு வழிகாட்டுதல்', 'Quick Guidance')}
                    </h3>
                  </div>
                  <ul className="mt-3 space-y-2.5 text-xs text-[#525A52]">
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#28764B]" />
                      {t(lang, '3 வயல் புகைப்படங்கள் (முழு, அருகில், எல்லை) எடுக்கவும்.', 'Capture Wide, Close-up & Boundary photos.')}
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#28764B]" />
                      {t(lang, 'சர்வே எண் மற்றும் பாலிசி எண்ணைச் சரிபார்க்கவும்.', 'Keep Survey No. & Policy No. ready.')}
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#28764B]" />
                      {t(lang, '14447 டிக்கெட் எண்ணை Proof Timeline-இல் சேர்க்கவும்.', 'Log 14447 ticket number in Proof Timeline.')}
                    </li>
                  </ul>
                </div>

                {/* Recent Activity & Help */}
                <div className="rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-[#174D35]">
                      <Activity className="h-4 w-4 text-[#28764B]" />
                      <h3 className="text-sm font-extrabold">
                        {t(lang, 'சமீபத்திய செயல்பாடு', 'Recent Activity')}
                      </h3>
                    </div>
                    <Link to="/help" className="inline-flex items-center gap-1 text-xs font-bold text-[#28764B] hover:underline">
                      <HelpCircle className="h-3.5 w-3.5" />
                      {t(lang, 'உதவி', 'Help')}
                    </Link>
                  </div>
                  {reports.length === 0 ? (
                    <p className="mt-2.5 text-xs text-[#7D857E]">
                      {t(lang, 'புதிய செயல்பாடு இன்னும் இல்லை.', 'No recorded activity yet.')}
                    </p>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {reports.slice(0, 3).map((rep) => (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => navigate(`/timeline/${rep.id}`)}
                          className="flex w-full items-center justify-between rounded-xl bg-[#F6F7F1] px-3 py-2 text-left text-xs transition hover:bg-[#E8F0E7]"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#103D2B]">
                              {rep.id} • {labelForCrop(rep.crop, lang)}
                            </p>
                            <p className="text-[11px] text-[#7D857E]">
                              {rep.updated_at ? new Date(rep.updated_at).toLocaleDateString() : 'Draft'}
                            </p>
                          </div>
                          <Clock className="h-3.5 w-3.5 shrink-0 text-[#28764B]" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </aside>
            </div>
          </>
        )}
      </main>
    </div>
  );
};
