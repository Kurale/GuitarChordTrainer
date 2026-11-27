import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Target,
  GraduationCap,
  Repeat,
  Sliders,
  Timer,
  BookOpen,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { DICTIONARY } from '../../i18n/translations';
import { BASIC_8_IDS, getChordById } from '../../chords/voicings';
import { formatChordSymbol } from '../../chords/theory';
import { BEGINNER_LESSONS } from '../lessons/lessonsData';

export const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((s) => s.settings.language);
  const notation = useAppStore((s) => s.settings.notation);
  const progress = useAppStore((s) => s.progress);
  const setTrainerPool = useAppStore((s) => s.setTrainerPool);
  const t = DICTIONARY[language];

  const completedCount = progress.completedLessons.length;
  const totalAttempts = Object.values(progress.chordStats).reduce(
    (sum, s) => sum + s.attempts,
    0
  );

  const weakChords = Object.entries(progress.chordStats)
    .filter(([, stat]) => stat.attempts >= 10 && stat.successes / stat.attempts < 0.75)
    .map(([id, stat]) => ({
      id,
      accuracy: Math.round((stat.successes / stat.attempts) * 100),
      chord: getChordById(id),
    }))
    .filter((item) => item.chord !== undefined);

  const nextLesson =
    BEGINNER_LESSONS.find((l) => !progress.completedLessons.includes(l.id)) ??
    BEGINNER_LESSONS[BEGINNER_LESSONS.length - 1];

  const handleStartBasic8 = () => {
    setTrainerPool([...BASIC_8_IDS]);
    navigate('/trainer');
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
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {t.home.greeting}
        </h1>
        <p className="mt-1.5 text-sm sm:text-base text-stone-600 dark:text-stone-400">
          {t.home.subtitle}
        </p>
      </header>

      {/* Primary Hero Launch Card */}
      <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div className="max-w-xl">
          <div className="text-xs font-medium text-amber-600 dark:text-amber-400">
            {t.trainer.presetBasic8} · 8 {language === 'ru' ? 'аккордов' : 'chords'}
          </div>
          <h2 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">
            {t.home.quickTrain}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
            {t.home.quickTrainDesc}
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartBasic8}
          className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3.5 rounded-xl bg-amber-500 text-stone-950 font-semibold text-base hover:bg-amber-400 active:scale-[0.99] transition-all whitespace-nowrap shrink-0"
        >
          <Target className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{t.home.startSession}</span>
        </button>
      </section>

      {/* Empty-state prompt if user hasn't practiced yet */}
      {totalAttempts === 0 && (
        <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-stone-100/80 dark:bg-[#131720]/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold">{t.home.noSessionsTitle}</h3>
            <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
              {t.home.noSessionsBody}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/lessons')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 font-semibold text-sm hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{t.home.startFirstLesson}</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>
        </section>
      )}

      {/* Weak chords alert if detected */}
      {weakChords.length > 0 && (
        <section className="rounded-2xl border border-amber-500/35 bg-amber-500/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 font-semibold text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.home.weakChordsTitle}</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {weakChords.map((w) => (
                <span key={w.id} className="font-mono">
                  {w.chord ? formatChordSymbol(w.chord.root, w.chord.quality, notation) : w.id}{' '}
                  <span className="text-stone-500">({w.accuracy}%)</span>
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={handleTrainWeak}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0"
          >
            {t.home.trainWeak}
          </button>
        </section>
      )}

      {/* 4 Module Entry Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => navigate('/lessons')}
          className="text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 hover:border-amber-500/50 transition-colors flex flex-col justify-between min-h-[132px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-semibold text-base">
              <GraduationCap className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
              {t.nav.lessons}
            </span>
            <span className="font-mono text-xs text-stone-500 dark:text-stone-400">
              {completedCount} / {BEGINNER_LESSONS.length}
            </span>
          </div>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
            {language === 'ru' ? nextLesson.titleRu : nextLesson.titleEn}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/transitions')}
          className="text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 hover:border-amber-500/50 transition-colors flex flex-col justify-between min-h-[132px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-semibold text-base">
              <Repeat className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
              {t.nav.transitions}
            </span>
            <span className="font-mono text-xs text-stone-500 dark:text-stone-400">BPM</span>
          </div>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
            {language === 'ru'
              ? 'Отработка смен G–C–D, Am–F–C–G с замером времени перестановки.'
              : 'Practice chord changes G–C–D, Am–F–C–G with switch latency tracking.'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate('/tuner')}
          className="text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 hover:border-amber-500/50 transition-colors flex flex-col justify-between min-h-[132px]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-semibold text-base">
              <Sliders className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
              {t.nav.tuner}
            </span>
            <span className="font-mono text-xs text-stone-500 dark:text-stone-400">YIN</span>
          </div>
          <p className="mt-3 text-sm text-stone-600 dark:text-stone-300">
            {language === 'ru'
              ? 'Хроматическая настройка с точностью до 1 цента и эталонными струнами.'
              : 'Chromatic needle tuner accurate to 1 cent with reference open string tones.'}
          </p>
        </button>

        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => navigate('/metronome')}
            className="text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 hover:border-amber-500/50 transition-colors flex flex-col justify-between min-h-[132px]"
          >
            <Timer className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-base">{t.nav.metronome}</div>
              <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">20–240 BPM</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/library')}
            className="text-left rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 hover:border-amber-500/50 transition-colors flex flex-col justify-between min-h-[132px]"
          >
            <BookOpen className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-base">{t.nav.library}</div>
              <div className="mt-1 text-xs text-stone-500 dark:text-stone-400">100+</div>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
};
