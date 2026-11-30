import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  FileText,
  Globe,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  Mic,
  PlusCircle,
  Settings,
  User as UserIcon,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { t } from '../i18n/translations';
import { BrandLogo } from './BrandLogo';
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
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navItems = [
    { path: '/dashboard', icon: LayoutDashboard, ta: 'முகப்பு', en: 'Dashboard' },
    { path: '/new-report', icon: PlusCircle, ta: 'புதிய அறிக்கை', en: 'New Report' },
    { path: '/reports', icon: FileText, ta: 'என் அறிக்கைகள்', en: 'My Reports' },
    { path: '/help', icon: HelpCircle, ta: 'உதவி', en: 'Help' },
    { path: '/settings', icon: Settings, ta: 'அமைப்புகள்', en: 'Settings' },
  ];

  const isRouteActive = (path: string) =>
    location.pathname === path || (path === '/reports' && location.pathname.startsWith('/reports/'));

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#E0E7DF] bg-white/95 backdrop-blur-md">
        {isOffline && (
          <div className="border-b border-[#D9A441]/30 bg-[#FEF9EC] px-4 py-1.5 text-center text-xs font-semibold text-[#7A540E]">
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

        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to={user ? '/dashboard' : '/'} className="shrink-0">
            <BrandLogo lang={lang} isDemo={Boolean(user?.is_demo)} />
          </Link>

          {user && (
            <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={`relative inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm transition ${
                      active
                        ? 'bg-[#E8F0E7] font-bold text-[#174D35]'
                        : 'font-medium text-[#202820] hover:bg-[#F6F7F1] hover:text-[#174D35]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{t(lang, item.ta, item.en)}</span>
                    {active && (
                      <span className="absolute bottom-0.5 left-3.5 right-3.5 h-0.5 rounded-full bg-[#174D35]" />
                    )}
                  </Link>
                );
              })}
            </nav>
          )}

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
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#DCE4DC] bg-[#F6F7F1] px-3 py-2 text-xs font-bold text-[#174D35] transition hover:border-[#6B9D70] hover:bg-[#E8F0E7]"
            >
              <Globe className="h-3.5 w-3.5 text-[#28764B]" />
              {lang === 'ta' ? 'தமிழ் / EN' : 'EN / தமிழ்'}
            </button>

            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/settings"
                  className="hidden items-center gap-2 rounded-xl border border-[#E4EAE3] bg-[#F6F7F1] px-2.5 py-1.5 text-xs transition hover:border-[#6B9D70] sm:inline-flex"
                >
                  <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#174D35] text-white">
                    <UserIcon className="h-3.5 w-3.5" />
                  </div>
                  <span className="max-w-[110px] truncate font-bold text-[#202820]">
                    {user.name}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                  className="hidden items-center gap-1 rounded-xl border border-[#E4EAE3] px-2.5 py-2 text-xs font-semibold text-[#7D857E] transition hover:border-[#C74B4B]/40 hover:bg-[#C74B4B]/5 hover:text-[#C74B4B] sm:inline-flex"
                  title={t(lang, 'வெளியேறு', 'Sign Out')}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => setDrawerOpen((o) => !o)}
                  aria-label="Toggle menu"
                  className="inline-flex items-center justify-center rounded-xl border border-[#E4EAE3] bg-[#F6F7F1] p-2 text-[#174D35] lg:hidden"
                >
                  {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-[#174D35] px-4 py-2 text-sm font-bold text-white shadow-soft transition hover:bg-[#103D2B]"
              >
                {t(lang, 'உள்நுழைக', 'Sign In')}
              </Link>
            )}
          </div>
        </div>

        {/* Tablet / Mobile Drawer */}
        {user && drawerOpen && (
          <div className="border-t border-[#E4EAE3] bg-white px-4 py-3 lg:hidden">
            <div className="mb-3 flex items-center justify-between rounded-xl bg-[#F6F7F1] px-3 py-2">
              <div className="flex items-center gap-2">
                <UserIcon className="h-4 w-4 text-[#174D35]" />
                <span className="text-xs font-bold text-[#202820]">{user.name}</span>
              </div>
              <SyncStatusBadge
                status={globalSyncStatus}
                lang={lang}
                pendingCount={pendingCount}
                onRetry={syncPendingQueue}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.path);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setDrawerOpen(false)}
                    className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-bold ${
                      active ? 'bg-[#174D35] text-white' : 'bg-[#F6F7F1] text-[#202820]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {t(lang, item.ta, item.en)}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  logout();
                  navigate('/');
                }}
                className="flex items-center gap-2 rounded-xl border border-[#C74B4B]/30 px-3 py-2.5 text-xs font-bold text-[#C74B4B]"
              >
                <LogOut className="h-4 w-4" />
                {t(lang, 'வெளியேறு', 'Sign Out')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar */}
      {user && (
        <nav
          aria-label="Mobile quick navigation"
          className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-[#E0E7DF] bg-white/95 px-2 py-1.5 shadow-elevated backdrop-blur-md md:hidden"
        >
          <Link
            to="/dashboard"
            className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold ${
              isRouteActive('/dashboard') ? 'text-[#174D35]' : 'text-[#7D857E]'
            }`}
          >
            <LayoutDashboard className="h-5 w-5" />
            <span>{t(lang, 'முகப்பு', 'Home')}</span>
          </Link>
          <Link
            to="/reports"
            className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold ${
              isRouteActive('/reports') ? 'text-[#174D35]' : 'text-[#7D857E]'
            }`}
          >
            <FileText className="h-5 w-5" />
            <span>{t(lang, 'அறிக்கை', 'Reports')}</span>
          </Link>
          <Link
            to="/new-report"
            className="flex -translate-y-2 flex-col items-center gap-0.5 rounded-2xl bg-[#174D35] px-4 py-2 text-[11px] font-bold text-white shadow-card"
          >
            <Mic className="h-5 w-5 text-[#D9A441]" />
            <span>{t(lang, 'புதியது', 'New')}</span>
          </Link>
          <Link
            to="/help"
            className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold ${
              isRouteActive('/help') ? 'text-[#174D35]' : 'text-[#7D857E]'
            }`}
          >
            <HelpCircle className="h-5 w-5" />
            <span>{t(lang, 'உதவி', 'Help')}</span>
          </Link>
          <Link
            to="/settings"
            className={`flex min-w-[56px] flex-col items-center gap-0.5 rounded-xl px-2 py-1 text-[11px] font-semibold ${
              isRouteActive('/settings') ? 'text-[#174D35]' : 'text-[#7D857E]'
            }`}
          >
            <Settings className="h-5 w-5" />
            <span>{t(lang, 'அமைப்பு', 'Settings')}</span>
          </Link>
        </nav>
      )}
    </>
  );
};
