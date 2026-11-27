import React, { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Flame,
  Download,
  Upload,
  Trash2,
  ShieldCheck,
  Target,
  ArrowRight,
} from 'lucide-react';
import { formatChordSymbol } from '../../chords/theory';
import { getChordById } from '../../chords/voicings';
import { PWAInstallButton } from '../../components/PWAControls';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

function getLast7Days(language: 'ru' | 'en'): { iso: string; label: string }[] {
  const days: { iso: string; label: string }[] = [];
  const today = new Date();
  const locale = language === 'ru' ? 'ru-RU' : 'en-US';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const iso = `${y}-${m}-${day}`;
    const label = d.toLocaleDateString(locale, { weekday: 'short' });
    days.push({ iso, label });
  }
  return days;
}

export const ProgressPage: React.FC = () => {
  const navigate = useNavigate();
  const settings = useAppStore((s) => s.settings);
  const progress = useAppStore((s) => s.progress);
  const setTheme = useAppStore((s) => s.setTheme);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setNotation = useAppStore((s) => s.setNotation);
  const setLeftHanded = useAppStore((s) => s.setLeftHanded);
  const setTrainerPool = useAppStore((s) => s.setTrainerPool);
  const exportJson = useAppStore((s) => s.exportJson);
  const importJson = useAppStore((s) => s.importJson);
  const resetAllProgress = useAppStore((s) => s.resetAllProgress);

  const t = DICTIONARY[settings.language];
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMessage, setImportMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const weekDays = useMemo(() => getLast7Days(settings.language), [settings.language]);
  const maxSeconds = useMemo(() => {
    const vals = weekDays.map((d) => progress.dailyPracticeSeconds[d.iso] ?? 0);
    return Math.max(300, ...vals);
  }, [weekDays, progress.dailyPracticeSeconds]);

  const chordEntries = useMemo(() => {
    return Object.entries(progress.chordStats)
      .map(([id, stat]) => ({
        id,
        chord: getChordById(id),
        attempts: stat.attempts,
        successes: stat.successes,
        accuracy: stat.attempts > 0 ? Math.round((stat.successes / stat.attempts) * 100) : 0,
      }))
      .sort((a, b) => b.attempts - a.attempts);
  }, [progress.chordStats]);

  const weakChords = useMemo(
    () => chordEntries.filter((c) => c.attempts >= 10 && c.accuracy < 75),
    [chordEntries]
  );

  const handleExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chordlab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = importJson(text);
      setImportMessage({
        ok,
        text: ok ? t.progress.importSuccess : t.progress.importError,
      });
    } catch {
      setImportMessage({ ok: false, text: t.progress.importError });
    }
    e.target.value = '';
  };

  const handleTrainWeak = () => {
    const ids = weakChords.map((w) => w.id);
    if (ids.length > 0) {
      setTrainerPool(ids);
      navigate('/trainer');
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {t.progress.title}
        </h1>
        <PWAInstallButton t={t} />
      </header>

      {/* Top Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Streak Card */}
        <section className="lg:col-span-4 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-stone-500 dark:text-stone-400">
              {t.progress.streak}
            </span>
            <Flame className="w-5 h-5 text-amber-500" aria-hidden="true" />
          </div>
          <div className="mt-4">
            <span className="text-5xl font-mono font-bold">{progress.streakDays}</span>
            <span className="ml-2 text-base text-stone-500 dark:text-stone-400">
              {t.progress.days}
            </span>
          </div>
          <div className="mt-4 text-xs text-stone-500 dark:text-stone-400 font-mono">
            {t.home.lessonsCompleted}: {progress.completedLessons.length} / 8
          </div>
        </section>

        {/* Weekly Practice Bar Chart */}
        <section className="lg:col-span-8 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 flex flex-col justify-between">
          <h2 className="text-sm font-semibold text-stone-500 dark:text-stone-400">
            {t.progress.weeklyTitle}
          </h2>
          <div className="mt-4 grid grid-cols-7 gap-2 items-end h-32">
            {weekDays.map((day) => {
              const secs = progress.dailyPracticeSeconds[day.iso] ?? 0;
              const mins = Math.round(secs / 60);
              const pct = secs > 0 ? Math.max(12, Math.round((secs / maxSeconds) * 100)) : 4;
              return (
                <div key={day.iso} className="flex flex-col items-center gap-1.5 h-full justify-end">
                  <span className="font-mono text-[10px] text-stone-500">
                    {mins > 0 ? `${mins}${t.progress.minutesUnit}` : ''}
                  </span>
                  <div className="w-full max-w-[36px] h-20 flex items-end rounded-lg bg-stone-100 dark:bg-stone-800/70 overflow-hidden">
                    <div
                      className={`w-full rounded-t-lg transition-all ${
                        secs > 0 ? 'bg-amber-500' : 'bg-stone-300 dark:bg-stone-700'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Empty State or Accuracy & Weak Chords */}
      {chordEntries.length === 0 ? (
        <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-base">{t.progress.emptyTitle}</h2>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {t.progress.emptyBody}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/lessons')}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm whitespace-nowrap shrink-0"
          >
            <span>{t.home.startFirstLesson}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Per-chord Accuracy */}
          <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 space-y-4">
            <h2 className="text-base font-semibold">{t.progress.accuracyTitle}</h2>
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {chordEntries.slice(0, 12).map((entry) => {
                const label = entry.chord
                  ? formatChordSymbol(entry.chord.root, entry.chord.quality, settings.notation)
                  : entry.id;
                return (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center justify-between gap-4 text-sm"
                  >
                    <span className="font-mono font-semibold w-16">{label}</span>
                    <div className="flex-1 h-2 rounded-full bg-stone-100 dark:bg-stone-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          entry.accuracy >= 75 ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${entry.accuracy}%` }}
                      />
                    </div>
                    <span className="font-mono text-xs text-stone-500 w-24 text-right">
                      {entry.accuracy}% ({entry.successes}/{entry.attempts})
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Weak Chords */}
          <section className="lg:col-span-5 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 space-y-4">
            <h2 className="text-base font-semibold">{t.progress.weakTitle}</h2>
            {weakChords.length === 0 ? (
              <p className="text-sm text-stone-500 dark:text-stone-400">
                {t.progress.weakEmpty}
              </p>
            ) : (
              <div className="space-y-3">
                {weakChords.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between text-sm py-1.5"
                  >
                    <span className="font-mono font-semibold">
                      {w.chord
                        ? formatChordSymbol(w.chord.root, w.chord.quality, settings.notation)
                        : w.id}
                    </span>
                    <span className="font-mono text-rose-500">{w.accuracy}%</span>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={handleTrainWeak}
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
                >
                  <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.home.trainWeak}</span>
                </button>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Settings & Backup */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 space-y-6">
        <h2 className="text-lg font-bold">{t.progress.settingsTitle}</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Theme */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              {t.progress.themeLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  settings.theme === 'dark'
                    ? 'bg-amber-500 text-stone-950 border-amber-500'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                {t.progress.themeDark}
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  settings.theme === 'light'
                    ? 'bg-amber-500 text-stone-950 border-amber-500'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                {t.progress.themeLight}
              </button>
            </div>
          </div>

          {/* Language */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              {t.progress.languageLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('ru')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  settings.language === 'ru'
                    ? 'bg-amber-500 text-stone-950 border-amber-500'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                Русский
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  settings.language === 'en'
                    ? 'bg-amber-500 text-stone-950 border-amber-500'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* Notation */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              {t.tuner.notationLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setNotation('latin')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  settings.notation === 'latin'
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950 border-transparent'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                {t.tuner.notationLatin}
              </button>
              <button
                type="button"
                onClick={() => setNotation('solfege')}
                className={`min-h-[44px] rounded-xl border text-sm font-semibold transition-colors ${
                  settings.notation === 'solfege'
                    ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950 border-transparent'
                    : 'border-stone-200 dark:border-stone-700'
                }`}
              >
                {t.tuner.notationSolfege}
              </button>
            </div>
          </div>

          {/* Left-handed toggle */}
          <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer pt-4">
            <span className="text-sm font-semibold">{t.progress.leftHandedLabel}</span>
            <input
              type="checkbox"
              checked={settings.leftHanded}
              onChange={(e) => setLeftHanded(e.target.checked)}
              className="w-5 h-5 accent-amber-500 rounded"
            />
          </label>
        </div>

        {/* Export / Import / Reset */}
        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.progress.exportJson}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.progress.importJson}</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportFile(e)}
            className="hidden"
          />

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-rose-500/40 text-rose-600 dark:text-rose-400 text-sm font-semibold hover:bg-rose-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.progress.resetAll}</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-semibold"
              >
                {settings.language === 'ru' ? 'Подтвердить сброс' : 'Confirm reset'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-sm"
              >
                {settings.language === 'ru' ? 'Отмена' : 'Cancel'}
              </button>
            </div>
          )}
        </div>

        {importMessage && (
          <p
            role="status"
            className={`text-sm font-medium ${
              importMessage.ok ? 'text-emerald-500' : 'text-rose-500'
            }`}
          >
            {importMessage.text}
          </p>
        )}

        {/* Privacy Notice */}
        <div className="pt-4 border-t border-stone-200 dark:border-stone-800 flex items-start gap-3 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
          <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <div className="font-semibold text-stone-700 dark:text-stone-200">
              {t.progress.privacyTitle}
            </div>
            <p className="mt-1">{t.progress.privacyBody}</p>
          </div>
        </div>
      </section>
    </div>
  );
};
