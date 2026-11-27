import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Mic,
  Settings,
  Sprout,
  WifiOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { SyncStatusBadge } from './SyncStatusBadge';

export const Navbar: React.FC = () => {
  const {
    user,
    lang,
    setLanguage,
    isOffline,
    globalSyncStatus,
    pendingCount,
    syncPendingQueue,
    logout,
  } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const isActive = (path: string) =>
    location.pathname === path
      ? 'bg-[#E8F0E7] text-[#174D35] font-semibold'
      : 'text-[#202820] hover:bg-[#E8F0E7]/60';

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE4DC] bg-white/95 backdrop-blur">
      {isOffline && (
        <div className="bg-amber-900 px-4 py-1.5 text-center text-xs font-medium text-amber-50">
          <span className="inline-flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5" />
            {t(
              lang,
              'இணையம் இல்லை — உங்கள் தகவல்கள் தொலைபேசியில் பாதுகாப்பாக சேமிக்கப்படும்.',
              'Offline mode — Drafts and photos are saved safely on your device and will sync automatically.'
            )}
          </span>
        </div>
      )}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#174D35] text-white shadow-sm">
            <Sprout className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold tracking-tight text-[#174D35]">
                FasalProof
              </span>
              {user?.is_demo && (
                <span className="rounded-md bg-[#D9A441]/20 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#8A6112]">
                  Demo
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#788078]">
              {t(lang, 'உங்கள் குரல். உங்கள் ஆதாரம்.', 'Every Crop Loss Deserves Proof.')}
            </p>
          </div>
        </Link>

        {user ? (
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              to="/dashboard"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/dashboard')}`}
            >
              <LayoutDashboard className="h-4 w-4" />
              {t(lang, 'முகப்பு', 'Dashboard')}
            </Link>
            <Link
              to="/new-report"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/new-report')}`}
            >
              <Mic className="h-4 w-4" />
              {t(lang, 'புதிய அறிக்கை', 'New Report')}
            </Link>
            <Link
              to="/reports"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/reports')}`}
            >
              <FileText className="h-4 w-4" />
              {t(lang, 'என் அறிக்கைகள்', 'My Reports')}
            </Link>
            <Link
              to="/help"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/help')}`}
            >
              <HelpCircle className="h-4 w-4" />
              {t(lang, 'உதவி', 'Help')}
            </Link>
            <Link
              to="/settings"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${isActive('/settings')}`}
            >
              <Settings className="h-4 w-4" />
              {t(lang, 'அமைப்புகள்', 'Settings')}
            </Link>
          </nav>
        ) : null}

        <div className="flex items-center gap-2">
          {user && (
            <div className="hidden sm:block">
              <SyncStatusBadge
                status={globalSyncStatus}
                lang={lang}
                pendingCount={pendingCount}
                onRetry={syncPendingQueue}
              />
            </div>
          )}

          <button
            type="button"
            onClick={() => setLanguage(lang === 'ta' ? 'en' : 'ta')}
            aria-label="Switch language"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE4DC] bg-[#F7F8F3] px-3 py-1.5 text-xs font-semibold text-[#174D35] transition hover:bg-[#E8F0E7]"
          >
            <Globe className="h-3.5 w-3.5" />
            {lang === 'ta' ? 'தமிழ் / EN' : 'EN / தமிழ்'}
          </button>

          {user ? (
            <button
              type="button"
              onClick={() => {
                logout();
                navigate('/');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-[#DCE4DC] px-2.5 py-1.5 text-xs font-medium text-[#788078] hover:bg-red-50 hover:text-red-700"
              title={t(lang, 'வெளியேறு', 'Sign Out')}
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t(lang, 'வெளியேறு', 'Exit')}</span>
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-lg bg-[#216B45] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#174D35]"
            >
              {t(lang, 'உள்நுழைக', 'Sign In')}
            </Link>
          )}
        </div>
      </div>

      {user && (
        <nav className="flex items-center justify-around border-t border-[#ECEFE9] bg-[#F7F8F3] px-2 py-1.5 md:hidden">
          <Link to="/dashboard" className="flex flex-col items-center text-[11px] font-medium text-[#174D35]">
            <LayoutDashboard className="h-4 w-4" />
            {t(lang, 'முகப்பு', 'Home')}
          </Link>
          <Link to="/new-report" className="flex flex-col items-center text-[11px] font-medium text-[#174D35]">
            <Mic className="h-4 w-4" />
            {t(lang, 'புதியது', 'Report')}
          </Link>
          <Link to="/reports" className="flex flex-col items-center text-[11px] font-medium text-[#174D35]">
            <FileText className="h-4 w-4" />
            {t(lang, 'அறிக்கை', 'Reports')}
          </Link>
          <Link to="/help" className="flex flex-col items-center text-[11px] font-medium text-[#174D35]">
            <HelpCircle className="h-4 w-4" />
            {t(lang, 'உதவி', 'Help')}
          </Link>
          <Link to="/settings" className="flex flex-col items-center text-[11px] font-medium text-[#174D35]">
            <Settings className="h-4 w-4" />
            {t(lang, 'அமைப்பு', 'Settings')}
          </Link>
        </nav>
      )}
    </header>
  );
};
