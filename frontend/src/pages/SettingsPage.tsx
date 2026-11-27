import React, { useState } from 'react';
import { CheckCircle2, Eye, Globe, RefreshCw, User, Volume2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { Language, UserRole } from '../types';
import { Navbar } from '../components/Navbar';
import { SyncStatusBadge } from '../components/SyncStatusBadge';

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
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    if (!user) return;
    await updateUserProfile({ name: name.trim() || user.name, role, language: lang });
    setSavedMsg(t(lang, 'சுயவிவரம் சேமிக்கப்பட்டது.', 'Profile settings saved.'));
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3]">
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <div className="rounded-2xl border border-[#DCE4DC] bg-white p-6 shadow-soft">
          <h1 className="text-2xl font-extrabold text-[#174D35]">
            {t(lang, 'மொழி, அணுகல் & சுயவிவர அமைப்புகள்', 'Language, Accessibility & Profile Settings')}
          </h1>

          {/* Language */}
          <div className="mt-6 border-t border-[#ECEFE9] pt-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#174D35]">
              <Globe className="h-4 w-4" />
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
                  className={`rounded-xl border px-4 py-2.5 text-sm font-bold ${
                    lang === opt.id
                      ? 'border-[#174D35] bg-[#E8F0E7] text-[#174D35]'
                      : 'border-[#DCE4DC] bg-[#F7F8F3] text-[#525A52]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Accessibility */}
          <div className="mt-6 border-t border-[#ECEFE9] pt-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#174D35]">
              <Eye className="h-4 w-4" />
              {t(lang, 'எளிமை & அணுகல் வசதிகள்', 'Accessibility & Voice Playback')}
            </h2>
            <div className="mt-3 space-y-3">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3.5 text-sm">
                <span>{t(lang, 'பெரிய எழுத்துரு (Large Text)', 'Large Readable Text')}</span>
                <input
                  type="checkbox"
                  checked={a11y.largeText}
                  onChange={(e) => updateA11y({ largeText: e.target.checked })}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3.5 text-sm">
                <span>{t(lang, 'உயர் மாறுபாடு (High Contrast)', 'High Contrast Mode')}</span>
                <input
                  type="checkbox"
                  checked={a11y.highContrast}
                  onChange={(e) => updateA11y({ highContrast: e.target.checked })}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] p-3.5 text-sm">
                <span className="inline-flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-[#174D35]" />
                  {t(lang, 'தமிழ் குரல் பதில் (Voice Output)', 'Spoken Voice Responses (SpeechSynthesis)')}
                </span>
                <input
                  type="checkbox"
                  checked={a11y.voiceOutput}
                  onChange={(e) => updateA11y({ voiceOutput: e.target.checked })}
                  className="h-4 w-4 accent-[#174D35]"
                />
              </label>
            </div>
          </div>

          {/* Profile */}
          {user && (
            <form onSubmit={handleSaveProfile} className="mt-6 border-t border-[#ECEFE9] pt-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#174D35]">
                <User className="h-4 w-4" />
                {t(lang, 'சுயவிவர விவரங்கள்', 'Profile Information')}
              </h2>

              {savedMsg && (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-4 w-4" />
                  {savedMsg}
                </div>
              )}

              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-[#202820]">
                    {t(lang, 'பெயர்', 'Name')}
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#202820]">
                    {t(lang, 'பங்கு', 'Role')}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="mt-1 w-full rounded-xl border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-2 text-sm"
                  >
                    <option value="farmer">Farmer</option>
                    <option value="family_member">Family Member</option>
                    <option value="krishi_sakhi">Krishi Sakhi / Volunteer</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="mt-4 rounded-xl bg-[#174D35] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#216B45]"
              >
                {t(lang, 'சுயவிவரத்தைச் சேமி', 'Save Profile')}
              </button>
            </form>
          )}

          {/* Sync Status */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEFE9] pt-5">
            <div>
              <p className="text-sm font-bold text-[#174D35]">
                {t(lang, 'இணையமில்லா ஒத்திசைவு நிலை', 'Offline Draft & Sync Queue')}
              </p>
              <p className="text-xs text-[#788078]">
                Pending queued updates: {pendingCount}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <SyncStatusBadge
                status={globalSyncStatus}
                lang={lang}
                pendingCount={pendingCount}
                onRetry={syncPendingQueue}
              />
              <button
                type="button"
                onClick={syncPendingQueue}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] px-3 py-1.5 text-xs font-bold text-[#174D35] hover:bg-[#E8F0E7]"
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
