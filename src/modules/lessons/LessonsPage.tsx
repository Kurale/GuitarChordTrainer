import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Circle, Volume2, ArrowRight } from 'lucide-react';
import { AudioEngine } from '../../audio/AudioEngine';
import { ChordDiagram } from '../../components/ChordDiagram';
import { formatChordSymbol } from '../../chords/theory';
import { getChordById } from '../../chords/voicings';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';
import { BEGINNER_LESSONS, type LessonDefinition } from './lessonsData';

export const LessonsPage: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((s) => s.settings.language);
  const notation = useAppStore((s) => s.settings.notation);
  const leftHanded = useAppStore((s) => s.settings.leftHanded);
  const a4Hz = useAppStore((s) => s.settings.a4Hz);
  const completedLessons = useAppStore((s) => s.progress.completedLessons);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const startLessonPractice = useAppStore((s) => s.startLessonPractice);
  const t = DICTIONARY[language];

  const [selectedId, setSelectedId] = useState<number>(() => {
    const firstPending = BEGINNER_LESSONS.find((l) => !completedLessons.includes(l.id));
    return firstPending?.id ?? 1;
  });

  const activeLesson: LessonDefinition =
    BEGINNER_LESSONS.find((l) => l.id === selectedId) ?? BEGINNER_LESSONS[0];
  const previewChord = activeLesson.previewChordId
    ? getChordById(activeLesson.previewChordId)
    : undefined;
  const isDone = completedLessons.includes(activeLesson.id);

  const handleLaunchPractice = (lesson: LessonDefinition) => {
    if (lesson.practiceMode === 'none') {
      completeLesson(lesson.id);
      return;
    }

    startLessonPractice(
      {
        lessonId: lesson.id,
        requiredSuccesses: lesson.requiredSuccesses,
        totalAttemptsTarget: lesson.totalAttemptsTarget,
        mode: lesson.practiceMode,
        progression: lesson.practiceMode === 'transition' ? lesson.chordPool : undefined,
        bpm: lesson.bpm,
      },
      lesson.chordPool
    );

    if (lesson.practiceMode === 'transition') {
      navigate('/transitions');
    } else {
      navigate('/trainer');
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
          {t.lessons.title}
        </h1>
        <p className="mt-1 text-sm sm:text-base text-stone-600 dark:text-stone-400">
          {t.lessons.subtitle}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lessons List */}
        <div className="lg:col-span-5 space-y-2">
          {BEGINNER_LESSONS.map((lesson) => {
            const done = completedLessons.includes(lesson.id);
            const active = lesson.id === activeLesson.id;
            return (
              <button
                key={lesson.id}
                type="button"
                onClick={() => setSelectedId(lesson.id)}
                className={`w-full text-left min-h-[56px] p-4 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                  active
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] hover:border-amber-500/40'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-mono text-stone-500 dark:text-stone-400">
                    {t.lessons.lessonPrefix} 0{lesson.id}
                  </div>
                  <div className="mt-0.5 font-semibold text-sm sm:text-base truncate">
                    {language === 'ru' ? lesson.titleRu : lesson.titleEn}
                  </div>
                </div>
                {done ? (
                  <CheckCircle2
                    className="w-5 h-5 text-emerald-500 shrink-0"
                    aria-label={t.lessons.completed}
                  />
                ) : (
                  <Circle
                    className="w-5 h-5 text-stone-400 dark:text-stone-600 shrink-0"
                    aria-label={t.lessons.available}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Active Lesson Detail */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
                {t.lessons.lessonPrefix} 0{activeLesson.id}
                <span aria-hidden="true"> · </span>
                <span>{isDone ? t.lessons.completed : t.lessons.available}</span>
              </div>
              <h2 className="mt-1 text-xl sm:text-2xl font-bold">
                {language === 'ru' ? activeLesson.titleRu : activeLesson.titleEn}
              </h2>
            </div>
          </div>

          <p className="text-sm sm:text-base text-stone-600 dark:text-stone-300 leading-relaxed">
            {language === 'ru' ? activeLesson.summaryRu : activeLesson.summaryEn}
          </p>

          {/* Visual Diagram / Posture Guide */}
          {previewChord ? (
            <div className="flex flex-col sm:flex-row items-center gap-6 py-3">
              <div className="w-40 shrink-0">
                <ChordDiagram
                  voicing={previewChord.voicings[0]}
                  leftHanded={leftHanded}
                  fretSuffix={language === 'ru' ? 'л.' : 'fr'}
                  label={previewChord.name}
                />
              </div>
              <div className="space-y-3 flex-1">
                <div className="font-display text-2xl font-bold">
                  {formatChordSymbol(previewChord.root, previewChord.quality, notation)}
                </div>
                <button
                  type="button"
                  onClick={() => void AudioEngine.playChord(previewChord.voicings[0], a4Hz)}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                >
                  <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.library.listen}</span>
                </button>
              </div>
            </div>
          ) : (
            /* Lesson 1 Posture & Fret Placement SVG illustration */
            <div className="rounded-xl bg-stone-100 dark:bg-stone-900 p-4 flex flex-col items-center">
              <svg
                viewBox="0 0 300 110"
                className="w-full max-w-xs h-auto"
                role="img"
                aria-label="Схема постановки пальца у порожка"
              >
                <rect x="20" y="30" width="260" height="52" rx="6" className="fill-stone-300 dark:fill-stone-800" />
                <line x1="95" y1="30" x2="95" y2="82" stroke="#94a3b8" strokeWidth="4" />
                <line x1="185" y1="30" x2="185" y2="82" stroke="#94a3b8" strokeWidth="4" />
                <line x1="20" y1="47" x2="280" y2="47" stroke="#64748b" strokeWidth="2.5" />
                <line x1="20" y1="65" x2="280" y2="65" stroke="#64748b" strokeWidth="1.5" />
                {/* Good finger position near fret wire */}
                <circle cx="171" cy="47" r="10" className="fill-emerald-500" />
                <text x="171" y="51" textAnchor="middle" className="fill-stone-950 font-mono text-[10px] font-bold">
                  ✓
                </text>
                <text x="145" y="102" textAnchor="middle" className="fill-stone-500 dark:fill-stone-400 text-[11px]">
                  {language === 'ru' ? 'Ставь палец ближе к правому порожку' : 'Place fingertip just behind the fret'}
                </text>
              </svg>
            </div>
          )}

          {/* Tips */}
          <ul className="space-y-2 text-sm text-stone-700 dark:text-stone-300 list-disc pl-5">
            {(language === 'ru' ? activeLesson.tipsRu : activeLesson.tipsEn).map((tip, i) => (
              <li key={i} className="leading-relaxed">
                {tip}
              </li>
            ))}
          </ul>

          {activeLesson.practiceMode !== 'none' && (
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {activeLesson.practiceMode === 'transition'
                ? language === 'ru'
                  ? 'Критерий: 80 % тактов на темпе 65 BPM'
                  : 'Pass rule: 80% bars clean at 65 BPM'
                : t.lessons.passRule}
            </p>
          )}

          <div className="pt-2 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => handleLaunchPractice(activeLesson)}
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-3 rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm hover:bg-amber-400 transition-colors"
            >
              <span>
                {activeLesson.practiceMode === 'none'
                  ? t.lessons.markRead
                  : t.lessons.startPractice}
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
