import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Edit3,
  Eye,
  FileText,
  LayoutGrid,
  List,
  MapPin,
  Plus,
  Search,
} from 'lucide-react';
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
  const [villageFilter, setVillageFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [sortBy, setSortBy] = useState<'updated_desc' | 'date_desc' | 'completeness_desc'>('updated_desc');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');

  useEffect(() => {
    refreshReports();
  }, [refreshReports]);

  const distinctVillages = Array.from(
    new Set(reports.map((r) => (r.village || '').trim()).filter(Boolean))
  ).sort();

  const filtered = reports
    .filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (cropFilter !== 'ALL' && (r.crop || '').toLowerCase() !== cropFilter) return false;
      if (villageFilter !== 'ALL' && (r.village || '').trim() !== villageFilter) return false;
      if (dateFilter && r.incident_date !== dateFilter) return false;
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

  const handleContinueDraft = async (reportId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await selectReport(reportId);
    navigate('/conversation');
  };

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setCropFilter('ALL');
    setVillageFilter('ALL');
    setDateFilter('');
  };

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <main className="page-fade mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-[#103D2B] sm:text-3xl">
              {t(lang, 'என் அறிக்கைகள்', 'My Crop-Loss Reports')}
            </h1>
            <p className="mt-1 text-xs text-[#7D857E]">
              {t(
                lang,
                'உங்கள் அனைத்து வரைவு மற்றும் இறுதி செய்யப்பட்ட அறிக்கைகளைத் தேடி நிர்வகிக்கவும்.',
                'Search, filter by crop, village, date, or status, and inspect full Proof Timelines.'
              )}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="inline-flex rounded-xl border border-[#DCE4DC] bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'list' ? 'bg-[#174D35] text-white' : 'text-[#7D857E] hover:text-[#174D35]'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Grid view"
                className={`rounded-lg p-1.5 transition ${
                  viewMode === 'grid' ? 'bg-[#174D35] text-white' : 'text-[#7D857E] hover:text-[#174D35]'
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
            <button
              type="button"
              onClick={async () => {
                await createNewReport();
                navigate('/conversation');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#174D35] px-4 py-2.5 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
            >
              <Plus className="h-4 w-4" />
              {t(lang, 'புதிய அறிக்கை', 'New Report')}
            </button>
          </div>
        </div>

        {/* Search & Filters Bar */}
        <div className="mb-6 grid gap-3 rounded-2xl border border-[#E0E7DF] bg-white p-4 shadow-soft sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#7D857E]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(lang, 'அறிக்கை எண், ஊர், பயிர்...', 'Search ID, village, crop...')}
              className="w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] py-2 pl-9 pr-3 text-xs outline-none transition focus:border-[#28764B] focus:bg-white"
            />
          </div>

          <select
            value={cropFilter}
            onChange={(e) => setCropFilter(e.target.value)}
            aria-label="Filter by crop"
            className="rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2 text-xs font-semibold text-[#202820]"
          >
            <option value="ALL">{t(lang, 'அனைத்து பயிர்களும்', 'All Crops')}</option>
            {Object.entries(CROP_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {lang === 'ta' ? `${v.ta} (${v.en})` : v.en}
              </option>
            ))}
          </select>

          <select
            value={villageFilter}
            onChange={(e) => setVillageFilter(e.target.value)}
            aria-label="Filter by village"
            className="rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2 text-xs font-semibold text-[#202820]"
          >
            <option value="ALL">{t(lang, 'அனைத்து ஊர்களும்', 'All Villages')}</option>
            {distinctVillages.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by incident date"
            className="rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2 text-xs font-semibold text-[#202820]"
          />

          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="w-1/2 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-2 py-2 text-xs font-semibold text-[#202820]"
            >
              <option value="ALL">{t(lang, 'நிலை', 'Status')}</option>
              <option value="DRAFT">Draft</option>
              <option value="READY_FOR_REPORTING">Ready</option>
              <option value="SUBMISSION_ATTEMPTED">Attempted</option>
              <option value="ACKNOWLEDGED">Acknowledged</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort reports"
              className="w-1/2 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-2 py-2 text-xs font-semibold text-[#202820]"
            >
              <option value="updated_desc">{t(lang, 'புதியது', 'Recent')}</option>
              <option value="date_desc">{t(lang, 'தேதி', 'Date')}</option>
              <option value="completeness_desc">{t(lang, 'நிறைவு', 'Score')}</option>
            </select>
          </div>
        </div>

        {/* Reports Grid / List */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#CBD5CB] bg-white p-12 text-center shadow-soft">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E8F0E7] text-[#174D35]">
              <FileText className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-extrabold text-[#103D2B]">
              {t(lang, 'பொருந்தும் அறிக்கைகள் எதுவும் இல்லை', 'No matching crop-loss reports')}
            </h2>
            <p className="mt-1 text-xs text-[#7D857E]">
              {t(
                lang,
                'தேடல் வடிப்பான்களை மாற்றவும் அல்லது புதிய அறிக்கையைத் தொடங்கவும்.',
                'Try clearing filters or start a new crop-loss report.'
              )}
            </p>
            <div className="mt-5 flex justify-center gap-2.5">
              {reports.length > 0 && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-4 py-2 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
                >
                  {t(lang, 'வடிப்பான்களை அழி', 'Clear Filters')}
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  await createNewReport();
                  navigate('/conversation');
                }}
                className="rounded-xl bg-[#174D35] px-4 py-2 text-xs font-bold text-white hover:bg-[#103D2B]"
              >
                {t(lang, 'புதிய அறிக்கை தொடங்கு', 'Start New Report')}
              </button>
            </div>
          </div>
        ) : (
          <div
            className={
              viewMode === 'grid' ? 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3' : 'space-y-3.5'
            }
          >
            {filtered.map((r) => {
              const statusMeta = STATUS_LABELS[r.status] || STATUS_LABELS.DRAFT;
              const pct = Math.round(
                (r.completeness_score / Math.max(r.completeness_total || 9, 1)) * 100
              );
              return (
                <div
                  key={r.id}
                  onClick={() => {
                    selectReport(r.id);
                    navigate(`/reports/${r.id}`);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      selectReport(r.id);
                      navigate(`/reports/${r.id}`);
                    }
                  }}
                  className={`flex cursor-pointer justify-between gap-4 rounded-2xl border border-[#E0E7DF] bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:border-[#28764B] hover:shadow-card ${
                    viewMode === 'grid' ? 'flex-col' : 'flex-col sm:flex-row sm:items-center'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-[#E8F0E7] px-2.5 py-1 text-xs font-extrabold text-[#174D35]">
                        {r.id}
                      </span>
                      {r.is_demo && (
                        <span className="rounded-md border border-[#D9A441]/40 bg-[#D9A441]/15 px-2 py-0.5 text-[10px] font-bold text-[#8A6112]">
                          DEMO
                        </span>
                      )}
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusMeta.badgeClass}`}
                      >
                        {t(lang, statusMeta.ta, statusMeta.en)}
                      </span>
                      <SyncStatusBadge
                        status={r.sync_status || 'synced'}
                        lang={lang}
                        onRetry={syncPendingQueue}
                      />
                    </div>

                    <p className="mt-3 text-base font-extrabold text-[#103D2B]">
                      {labelForCrop(r.crop, lang)} • {r.acres ?? '-'} acres
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#7D857E]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#6B9D70]" />
                        {r.village || '-'}, {r.district || '-'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#6B9D70]" />
                        {r.incident_date || '-'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center gap-2">
                      <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#E8F0E7]">
                        <div className="h-full rounded-full bg-[#28764B]" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-[11px] font-bold text-[#28764B]">
                        {r.completeness_score}/{r.completeness_total}
                      </span>
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {r.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={(e) => handleContinueDraft(r.id, e)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#28764B] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#174D35]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        {t(lang, 'தொடர்க', 'Continue')}
                      </button>
                    )}
                    <Link
                      to={`/reports/${r.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {t(lang, 'விவரம்', 'Details')}
                    </Link>
                    <Link
                      to={`/timeline/${r.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#DCE4DC] px-3.5 py-2 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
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
