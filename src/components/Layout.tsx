import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Home,
  BookOpen,
  Target,
  Sliders,
  BarChart3,
  GraduationCap,
  Repeat,
  Sun,
  Moon,
  Timer,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { DICTIONARY } from '../i18n/translations';
import { OfflineIndicator, PWAInstallButton } from './PWAControls';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({ children }) => {
  const language = useAppStore((s) => s.settings.language);
  const theme = useAppStore((s) => s.settings.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const t = DICTIONARY[language];
  const location = useLocation();

  const mobileNav = [
    { to: '/', label: t.nav.home, icon: Home },
    { to: '/library', label: t.nav.library, icon: BookOpen },
    { to: '/trainer', label: t.nav.trainer, icon: Target },
    { to: '/tuner', label: t.nav.tuner, icon: Sliders },
    { to: '/progress', label: t.nav.progress, icon: BarChart3 },
  ];

  const desktopSecondary = [
    { to: '/transitions', label: t.nav.transitions, icon: Repeat },
    { to: '/lessons', label: t.nav.lessons, icon: GraduationCap },
    { to: '/metronome', label: t.nav.metronome, icon: Timer },
  ];

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-stone-50 text-stone-900 dark:bg-[#0B0E14] dark:text-stone-100">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-stone-200 dark:border-stone-800/90 bg-white dark:bg-[#0F131C] px-4 py-6 z-30">
        <div className="flex items-center justify-between px-2">
          <NavLink
            to="/"
            className="font-display text-xl font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            Chord<span className="text-amber-500">Lab</span>
          </NavLink>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.progress.themeLight : t.progress.themeDark}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-500 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>

        <nav aria-label="Основная навигация" className="mt-7 flex-1 space-y-1">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold'
                      : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800/70'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-4 mt-4 border-t border-stone-200 dark:border-stone-800/80 space-y-1">
            {desktopSecondary.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100 dark:text-stone-400 dark:hover:text-stone-100 dark:hover:bg-stone-800/70'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>

        <div className="pt-4 border-t border-stone-200 dark:border-stone-800/80 flex flex-col gap-2">
          <PWAInstallButton t={t} />
        </div>
      </aside>

      {/* Mobile Compact Header (< 768px) */}
      <header className="md:hidden sticky top-0 z-30 h-13 px-4 flex items-center justify-between border-b border-stone-200 dark:border-stone-800/90 bg-white/90 dark:bg-[#0F131C]/90 backdrop-blur-md">
        <NavLink
          to="/"
          className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
        >
          Chord<span className="text-amber-500">Lab</span>
        </NavLink>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.progress.themeLight : t.progress.themeDark}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 md:py-8">
          {children}
        </div>
      </main>

      {/* Mobile Bottom Navigation (5 items, >=44px touch targets) */}
      <nav
        aria-label="Нижняя навигация"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-stone-200 dark:border-stone-800/90 bg-white/95 dark:bg-[#0F131C]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 items-center h-16">
          {mobileNav.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to) ||
                  (item.to === '/trainer' && location.pathname.startsWith('/transitions')) ||
                  (item.to === '/tuner' && location.pathname.startsWith('/metronome'));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex flex-col items-center justify-center min-h-[44px] h-full px-1 transition-colors ${
                  active
                    ? 'text-amber-500 font-semibold'
                    : 'text-stone-500 dark:text-stone-400'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="mt-1 text-[11px] leading-none whitespace-nowrap">
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>

      <OfflineIndicator />
    </div>
  );
};
