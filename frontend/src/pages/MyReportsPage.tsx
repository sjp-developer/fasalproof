import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Edit3, Eye, Plus, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CROP_LABELS, labelForCrop, STATUS_LABELS, t } from '../i18n/translations';
import { Navbar } from '../components/Navbar';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

export const MyReportsPage: React.FC = () => {
  const { lang, reports, refreshReports, selectReport, createNewReport, syncPendingQueue } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [cropFilter, setCropFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'updated_desc' | 'date_desc' | 'completeness_desc'>('updated_desc');

  useEffect(() => {
    refreshReports();
  }, [refreshReports]);

  const filtered = reports
    .filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (cropFilter !== 'ALL' && (r.crop || '').toLowerCase() !== cropFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${r.id} ${r.crop || ''} ${r.village || ''} ${r.district || ''} ${r.farmer_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'completeness_desc') return b.completeness_score - a.completeness_score;
      if (sortBy === 'date_desc') return (b.incident_date || '').localeCompare(a.incident_date || '');
      return (b.updated_at || '').localeCompare(a.updated_at || '');
    });

  const handleContinueDraft = async (reportId: string) => {
    await selectReport(reportId);
    navigate('/conversation');
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#174D35]">
              {t(lang, 'என் அறிக்கைகள்', 'My Crop-Loss Reports')}
            </h1>
            <p className="text-xs text-[#788078]">
              {t(
                lang,
                'உங்கள் அனைத்து வரைவு மற்றும் இறுதி செய்யப்பட்ட அறிக்கைகளைத் தேடி நிர்வகிக்கவும்.',
                'Search, filter, resume drafts, or inspect full Proof Timelines.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              await createNewReport();
              navigate('/conversation');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D35] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#216B45]"
          >
            <Plus className="h-4 w-4" />
            {t(lang, 'புதிய அறிக்கை', 'New Report')}
          </button>
        </div>

        {/* Filters */}
        <div className="mb-6 grid gap-3 rounded-2xl border border-[#DCE4DC] bg-white p-4 shadow-soft sm:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#788078]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'அறிக்கை எண், ஊர், பயிர்...', 'Search ID, village, crop...')}
              className="w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] py-2 pl-9 pr-3 text-xs outline-none focus:border-[#216B45]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">{t(lang, 'அனைத்து நிலைகளும்', 'All Statuses')}</option>
            <option value="DRAFT">Draft</option>
            <option value="READY_FOR_REPORTING">Ready for Reporting</option>
            <option value="SUBMISSION_ATTEMPTED">Submission Attempted</option>
            <option value="ACKNOWLEDGED">Acknowledged</option>
          </select>

          <select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-xs font-medium"
          >
            <option value="ALL">{t(lang, 'அனைத்து பயிர்களும்', 'All Crops')}</option>
            {Object.entries(CROP_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {lang === 'ta' ? `${v.ta} (${v.en})` : v.en}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-xs font-medium"
          >
            <option value="updated_desc">{t(lang, 'சமீபத்திய மாற்றம்', 'Recently Updated')}</option>
            <option value="date_desc">{t(lang, 'சம்பவ தேதி', 'Incident Date')}</option>
            <option value="completeness_desc">{t(lang, 'ஆதார நிறைவு', 'Completeness Score')}</option>
          </select>
        </div>

        {/* Reports List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#CBD5CB] bg-white p-10 text-center text-sm text-[#788078]">
            {t(lang, 'பொருந்தும் அறிக்கைகள் எதுவும் இல்லை.', 'No matching reports found.')}
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => {
              const statusMeta = STATUS_LABELS[r.status] || STATUS_LABELS.DRAFT;
              return (
                <div
                  key={r.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-[#DCE4DC] bg-white p-5 shadow-soft sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#E8F0E7] px-2.5 py-1 text-xs font-bold text-[#174D35]">
                        {r.id}
                      </span>
                      {r.is_demo && (
                        <span className="rounded bg-[#D9A441]/20 px-2 py-0.5 text-[10px] font-bold text-[#8A6112]">
                          DEMO
                        </span>
                      )}
                      <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusMeta.badgeClass}`}>
                        {t(lang, statusMeta.ta, statusMeta.en)}
                      </span>
                      <SyncStatusBadge
                        status={r.sync_status || 'synced'}
                        lang={lang}
                        onRetry={syncPendingQueue}
                      />
                    </div>
                    <p className="mt-2 text-sm font-bold text-[#202820]">
                      {labelForCrop(r.crop, lang)} • {r.acres ?? '-'} acres • {r.village || '-'},{' '}
                      {r.district || '-'}
                    </p>
                    <p className="mt-0.5 text-xs text-[#788078]">
                      {t(lang, 'சம்பவ தேதி:', 'Incident:')}{' '}
                      {r.incident_date || '-'} &nbsp;|&nbsp;{' '}
                      {t(lang, 'நிறைவு:', 'Completeness:')}{' '}
                      {r.completeness_score}/{r.completeness_total}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {r.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => handleContinueDraft(r.id)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#216B45] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#174D35]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {t(lang, 'தொடர்க', 'Continue Draft')}
                      </button>
                    )}
                    <Link
                      to={`/reports/${r.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3.5 py-2 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {t(lang, 'விவரம்', 'Details')}
                    </Link>
                    <Link
                      to={`/timeline/${r.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DCE4DC] px-3.5 py-2 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {t(lang, 'காலவரிசை', 'Timeline')}
                    </Link>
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
