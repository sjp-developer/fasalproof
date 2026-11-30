import React, { useState } from 'react';
import { Bell, Eye, Globe, RefreshCw, User, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Language, UserRole } from '../types';
import { Navbar } from '../components/Navbar';
import { SyncStatusBadge } from '../components/SyncStatusBadge';
import { ToastBanner, ToastItem } from '../components/Toast';

export const SettingsPage: React.FC = () => {
  const {
    user,
    lang,
    setLanguage,
    updateUserProfile,
    a11y,
    updateA11y,
    globalSyncStatus,
    pendingCount,
    syncPendingQueue,
  } = useApp();

  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState<UserRole>(user?.role || 'farmer');
  const [deadlineAlerts, setDeadlineAlerts] = useState(() => {
    return localStorage.getItem('fasalproof_notif_deadline') !== 'false';
  });
  const [syncAlerts, setSyncAlerts] = useState(() => {
    return localStorage.getItem('fasalproof_notif_sync') !== 'false';
  });
  const [toast, setToast] = useState<ToastItem | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    await updateUserProfile({ name: name.trim() || user.name, role, language: lang });
    setToast({
      id: String(Date.now()),
      type: 'success',
      message: t(lang, 'சுயவிவர அமைப்புகள் சேமிக்கப்பட்டன.', 'Profile settings saved.'),
    });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F1] pb-24 md:pb-12">
      <Navbar />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />

      <main className="page-fade mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
        <div className="rounded-3xl border border-[#E0E7DF] bg-white p-6 shadow-card sm:p-8">
          <h1 className="text-2xl font-extrabold text-[#103D2B]">
            {t(lang, 'மொழி, அணுகல் & சுயவிவர அமைப்புகள்', 'Language, Accessibility & Profile Settings')}
          </h1>
          <p className="mt-1 text-xs text-[#7D857E]">
            {t(lang, 'உங்கள் மொழி, குரல் வேகம் மற்றும் சேமிப்பு நிலைகளை மாற்றலாம்.', 'Customize language, readability, notifications, and offline sync.')}
          </p>

          {/* Language */}
          <div className="mt-6 border-t border-[#EEF2ED] pt-6">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#103D2B]">
              <Globe className="h-4 w-4 text-[#28764B]" />
              {t(lang, 'மொழித் தேர்வு', 'Application Language')}
            </h2>
            <div className="mt-3 flex flex-wrap gap-3">
              {(
                [
                  { id: 'ta', label: 'தமிழ் (Tamil)' },
                  { id: 'en', label: 'English' },
                ] as Array<{ id: Language; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`rounded-xl border px-5 py-2.5 text-sm font-bold transition ${
                    lang === opt.id
                      ? 'border-[#174D35] bg-[#E8F0E7] text-[#174D35]'
                      : 'border-[#DCE4DC] bg-[#F6F7F1] text-[#525A52] hover:bg-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accessibility */}
          <div className="mt-6 border-t border-[#EEF2ED] pt-6">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#103D2B]">
              <Eye className="h-4 w-4 text-[#28764B]" />
              {t(lang, 'அணுகல் & குரல் வசதிகள்', 'Accessibility & Voice Playback')}
            </h2>
            <div className="mt-3 space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4 text-sm font-semibold">
                <span>{t(lang, 'பெரிய எழுத்துரு (Large Text)', 'Large Readable Text')}</span>
                <input
                  type="checkbox"
                  checked={a11y.largeText}
                  onChange={(e) => updateA11y({ largeText: e.target.checked })}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4 text-sm font-semibold">
                <span>{t(lang, 'உயர் மாறுபாடு (High Contrast)', 'High Contrast Mode')}</span>
                <input
                  type="checkbox"
                  checked={a11y.highContrast}
                  onChange={(e) => updateA11y({ highContrast: e.target.checked })}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4 text-sm font-semibold">
                <span className="inline-flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-[#174D35]" />
                  {t(lang, 'தமிழ் குரல் பதில் (Voice Output)', 'Spoken Assistant Voice Responses')}
                </span>
                <input
                  type="checkbox"
                  checked={a11y.voiceOutput}
                  onChange={(e) => updateA11y({ voiceOutput: e.target.checked })}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>

              <div className="rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4">
                <div className="flex items-center justify-between text-xs font-bold text-[#103D2B]">
                  <span>{t(lang, 'குரல் வேகம்', 'Speech Playback Speed')}</span>
                  <span>{a11y.speechRate.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.75}
                  max={1.2}
                  step={0.05}
                  value={a11y.speechRate}
                  onChange={(e) => updateA11y({ speechRate: parseFloat(e.target.value) })}
                  className="mt-2 w-full accent-[#174D35]"
                />
              </div>
            </div>
          </div>

          {/* Notification Preferences */}
          <div className="mt-6 border-t border-[#EEF2ED] pt-6">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#103D2B]">
              <Bell className="h-4 w-4 text-[#28764B]" />
              {t(lang, 'அறிவிப்பு விருப்பங்கள்', 'Notification Preferences')}
            </h2>
            <div className="mt-3 space-y-2.5">
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4 text-sm font-semibold">
                <span>{t(lang, '72-மணி நேர காலக்கெடு நினைவூட்டல்', '72-Hour Reporting Deadline Alerts')}</span>
                <input
                  type="checkbox"
                  checked={deadlineAlerts}
                  onChange={(e) => {
                    setDeadlineAlerts(e.target.checked);
                    localStorage.setItem('fasalproof_notif_deadline', String(e.target.checked));
                  }}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#E4EAE3] bg-[#F6F7F1] p-4 text-sm font-semibold">
                <span>{t(lang, 'இணைய ஒத்திசைவு நிலை அறிவிப்பு', 'Offline Sync Status Notifications')}</span>
                <input
                  type="checkbox"
                  checked={syncAlerts}
                  onChange={(e) => {
                    setSyncAlerts(e.target.checked);
                    localStorage.setItem('fasalproof_notif_sync', String(e.target.checked));
                  }}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>
            </div>
          </div>

          {/* Profile */}
          {user && (
            <form onSubmit={handleSaveProfile} className="mt-6 border-t border-[#EEF2ED] pt-6">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#103D2B]">
                <User className="h-4 w-4 text-[#28764B]" />
                {t(lang, 'சுயவிவர விவரங்கள்', 'User Profile')}
              </h2>

              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-[#202820]">{t(lang, 'பெயர்', 'Name')}</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-[#202820]">{t(lang, 'பங்கு', 'Role')}</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2.5 text-sm outline-none focus:border-[#28764B] focus:bg-white"
                  >
                    <option value="farmer">Farmer</option>
                    <option value="family_member">Family Member</option>
                    <option value="krishi_sakhi">Krishi Sakhi / Volunteer</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="mt-4 rounded-xl bg-[#174D35] px-5 py-2.5 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
              >
                {t(lang, 'சுயவிவரத்தைச் சேமி', 'Save Profile')}
              </button>
            </form>
          )}

          {/* Offline Storage & Sync */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2ED] pt-6">
            <div>
              <p className="text-sm font-extrabold text-[#103D2B]">
                {t(lang, 'இணையமில்லா சேமிப்பு & ஒத்திசைவு', 'Offline Storage & Sync Queue')}
              </p>
              <p className="text-xs text-[#7D857E]">
                {t(lang, `காத்திருக்கும் மாற்றங்கள்: ${pendingCount}`, `Pending queued updates: ${pendingCount}`)}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <SyncStatusBadge
                status={globalSyncStatus}
                lang={lang}
                pendingCount={pendingCount}
                onRetry={syncPendingQueue}
              />
              <button
                type="button"
                onClick={syncPendingQueue}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3.5 py-2 text-xs font-bold text-[#174D35] transition hover:bg-[#E8F0E7]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t(lang, 'இப்போது ஒத்திசை', 'Sync Now')}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
