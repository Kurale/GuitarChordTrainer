import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Square, Plus, Trash2, VolumeX, Volume2, Award, Headphones } from 'lucide-react';
import { AudioEngine } from '../../audio/AudioEngine';
import { evaluateTargetChord } from '../../audio/ChordMatcher';
import { MetronomeScheduler } from '../../audio/Synth';
import { formatChordSymbol } from '../../chords/theory';
import { CHORDS, getChordById } from '../../chords/voicings';
import { ChordDiagram } from '../../components/ChordDiagram';
import { MicBadge } from '../../components/MicBadge';
import { useChroma, useMic } from '../../hooks/useAudio';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

interface ProgressionPreset {
  id: string;
  label: string;
  chords: string[];
}

const PRESETS: ProgressionPreset[] = [
  { id: 'gcd', label: 'G – C – D', chords: ['G_maj', 'C_maj', 'D_maj'] },
  { id: 'dag', label: 'D – A – G', chords: ['D_maj', 'A_maj', 'G_maj'] },
  { id: 'amcgf', label: 'Am – C – G – F', chords: ['A_m', 'C_maj', 'G_maj', 'F_maj'] },
  { id: 'eab7', label: 'E – A – B7', chords: ['E_maj', 'A_maj', 'B_7'] },
  { id: 'amfcg', label: 'Am – F – C – G', chords: ['A_m', 'F_maj', 'C_maj', 'G_maj'] },
];

interface BarResult {
  barIndex: number;
  chordId: string;
  matched: boolean;
  switchMs: number | null;
}

export const TransitionPage: React.FC = () => {
  const navigate = useNavigate();
  const language = useAppStore((s) => s.settings.language);
  const notation = useAppStore((s) => s.settings.notation);
  const leftHanded = useAppStore((s) => s.settings.leftHanded);
  const a4Hz = useAppStore((s) => s.settings.a4Hz);

  const metronome = useAppStore((s) => s.metronome);
  const setMetronomeBpm = useAppStore((s) => s.setMetronomeBpm);
  const setMetronomeSilentVisual = useAppStore((s) => s.setMetronomeSilentVisual);

  const activeLesson = useAppStore((s) => s.trainerSession.activeLesson);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const clearLessonPractice = useAppStore((s) => s.clearLessonPractice);
  const recordChordAttempt = useAppStore((s) => s.recordChordAttempt);
  const recordTransitionBest = useAppStore((s) => s.recordTransitionBest);
  const addPracticeTime = useAppStore((s) => s.addPracticeTime);
  const t = DICTIONARY[language];

  const [sequence, setSequence] = useState<string[]>(() =>
    activeLesson?.mode === 'transition' && activeLesson.progression
      ? activeLesson.progression
      : PRESETS[4].chords
  );
  const [bpm, setBpm] = useState<number>(() =>
    Math.max(40, Math.min(160, activeLesson?.bpm ?? metronome.bpm))
  );
  const [addChordId, setAddChordId] = useState<string>('C_maj');

  const [isRunning, setIsRunning] = useState(false);
  const [countInBeat, setCountInBeat] = useState<number | null>(null);
  const [currentBeat, setCurrentBeat] = useState<number>(0);
  const [currentBar, setCurrentBar] = useState<number>(0);
  const [barResults, setBarResults] = useState<BarResult[]>([]);
  const [lessonPassed, setLessonPassed] = useState(false);

  const checkMode = useAppStore((s) => s.trainerSession.checkMode);
  const mic = useMic(checkMode === 'strum');
  const chromaState = useChroma(isRunning && mic.status === 'listening' && !mic.isSuspended, a4Hz);

  const barStartMsRef = useRef<number>(0);
  const currentBarMatchedRef = useRef<boolean>(false);
  const currentBarSwitchMsRef = useRef<number | null>(null);
  const schedulerRef = useRef<MetronomeScheduler | null>(null);
  const totalBeatsRef = useRef<number>(0);
  const sequenceRef = useRef<string[]>(sequence);
  sequenceRef.current = sequence;

  const silentRef = useRef<boolean>(metronome.silentVisualMode);
  silentRef.current = metronome.silentVisualMode;

  const currentChordId = sequence[currentBar % sequence.length] ?? 'A_m';
  const nextChordId = sequence[(currentBar + 1) % sequence.length] ?? 'A_m';
  const currentChord = useMemo(() => getChordById(currentChordId) ?? CHORDS[0], [currentChordId]);
  const nextChord = useMemo(() => getChordById(nextChordId) ?? CHORDS[0], [nextChordId]);

  // Continuous chroma evaluation during active bars
  useEffect(() => {
    if (!isRunning || countInBeat !== null || !chromaState.chroma) return;
    if (currentBarMatchedRef.current) return;

    const evalRes = evaluateTargetChord(
      chromaState.chroma,
      currentChord.root,
      currentChord.quality,
      currentChord.voicings[0]
    );

    if (evalRes.success) {
      currentBarMatchedRef.current = true;
      currentBarSwitchMsRef.current = Math.max(
        50,
        Math.round(performance.now() - barStartMsRef.current)
      );
    }
  }, [isRunning, countInBeat, chromaState.chroma, currentChord]);

  const stopSession = () => {
    schedulerRef.current?.stop();
    setIsRunning(false);
    setCountInBeat(null);
  };

  useEffect(() => {
    return () => {
      schedulerRef.current?.stop();
    };
  }, []);

  const startSession = async () => {
    if (sequence.length === 0) return;
    await AudioEngine.resumeContext();
    const ctx = AudioEngine.ensureContext();

    setBarResults([]);
    setCurrentBar(0);
    setCurrentBeat(0);
    setCountInBeat(1);
    setLessonPassed(false);
    totalBeatsRef.current = 0;
    currentBarMatchedRef.current = false;
    currentBarSwitchMsRef.current = null;

    const scheduler = new MetronomeScheduler({
      getCurrentTime: () => ctx.currentTime,
      scheduleClick: (time, _beatIdx, isAccent) => {
        if (!silentRef.current) {
          AudioEngine.scheduleClick(time, isAccent);
        }
      },
      onBeatScheduled: (_beatIdx, _isAccent, time) => {
        const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
        const beatSeq = totalBeatsRef.current;
        totalBeatsRef.current += 1;

        window.setTimeout(() => {
          if (beatSeq < 4) {
            setCountInBeat(beatSeq + 1);
            setCurrentBeat(beatSeq);
            if (beatSeq === 3) {
              // Next beat starts bar 0
              barStartMsRef.current = performance.now();
            }
            return;
          }

          const playBeat = beatSeq - 4;
          const barIdx = Math.floor(playBeat / 4);
          const beatInBar = playBeat % 4;
          setCountInBeat(null);
          setCurrentBeat(beatInBar);

          if (beatInBar === 0 && playBeat > 0) {
            // Finalize previous bar
            const prevBarIdx = barIdx - 1;
            const seq = sequenceRef.current;
            const prevChordId = seq[prevBarIdx % seq.length];
            const matched =
              mic.status === 'listening' ? currentBarMatchedRef.current : true;
            const switchMs = currentBarSwitchMsRef.current;

            recordChordAttempt(prevChordId, matched, Math.round((60 / bpm) * 4));
            addPracticeTime(Math.round((60 / bpm) * 4));

            setBarResults((prev) => {
              const updated = [
                ...prev,
                {
                  barIndex: prevBarIdx,
                  chordId: prevChordId,
                  matched,
                  switchMs,
                },
              ];

              // Check lesson 8 completion (at least 8 bars and >= 80% matched)
              if (
                activeLesson?.mode === 'transition' &&
                updated.length >= 8
              ) {
                const okCount = updated.filter((r) => r.matched).length;
                if (okCount / updated.length >= 0.8) {
                  completeLesson(activeLesson.lessonId);
                  setLessonPassed(true);
                }
              }

              const validSwitches = updated
                .map((r) => r.switchMs)
                .filter((ms): ms is number => ms !== null);
              if (validSwitches.length >= 4) {
                const avg = Math.round(
                  validSwitches.reduce((a, b) => a + b, 0) / validSwitches.length
                );
                recordTransitionBest(seq.join('-'), avg);
              }
              return updated;
            });

            barStartMsRef.current = performance.now();
            currentBarMatchedRef.current = false;
            currentBarSwitchMsRef.current = null;
            setCurrentBar(barIdx);
          } else if (playBeat === 0) {
            barStartMsRef.current = performance.now();
            currentBarMatchedRef.current = false;
            currentBarSwitchMsRef.current = null;
            setCurrentBar(0);
          }
        }, delayMs);
      },
    });

    schedulerRef.current = scheduler;
    setIsRunning(true);
    scheduler.start(bpm, '4/4');
  };

  const validSwitches = barResults
    .map((r) => r.switchMs)
    .filter((ms): ms is number => ms !== null);
  const avgMs =
    validSwitches.length > 0
      ? Math.round(validSwitches.reduce((a, b) => a + b, 0) / validSwitches.length)
      : null;
  const worstMs = validSwitches.length > 0 ? Math.max(...validSwitches) : null;
  const matchedBars = barResults.filter((r) => r.matched).length;
  const barAccuracy =
    barResults.length > 0 ? Math.round((matchedBars / barResults.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header tabs & Mic badge */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl p-1 bg-stone-200/80 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
          role="tablist"
        >
          <Link
            to="/trainer"
            role="tab"
            aria-selected="false"
            className="min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center whitespace-nowrap"
          >
            {t.trainer.modeSingle}
          </Link>
          <span
            role="tab"
            aria-selected="true"
            className="min-h-[40px] px-4 py-2 rounded-lg bg-white dark:bg-stone-800 text-sm font-semibold flex items-center whitespace-nowrap"
          >
            {t.trainer.modeTransitions}
          </span>
        </div>

        <MicBadge
          status={mic.status}
          isSuspended={mic.isSuspended}
          t={t}
          onAction={() => {
            if (mic.isSuspended) void mic.resume();
            else void mic.retry();
          }}
        />
      </div>

      {lessonPassed && activeLesson && (
        <section className="rounded-2xl border border-emerald-500/40 bg-emerald-500/15 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-emerald-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-sm">{t.trainer.lessonPassedTitle}</div>
              <div className="text-xs text-stone-600 dark:text-stone-300">
                {t.trainer.lessonPassedBody}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              clearLessonPractice();
              navigate('/lessons');
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-500 text-stone-950 font-semibold text-xs"
          >
            {t.trainer.nextLesson}
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Stage */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {[0, 1, 2, 3].map((b) => (
                <span
                  key={b}
                  className={`w-3.5 h-3.5 rounded-full transition-transform duration-100 ${
                    isRunning && currentBeat === b
                      ? b === 0
                        ? 'bg-amber-500 scale-125'
                        : 'bg-emerald-500 scale-110'
                      : 'bg-stone-300 dark:bg-stone-700'
                  }`}
                />
              ))}
            </div>
            <span className="font-mono text-sm text-stone-500">
              {countInBeat !== null
                ? `${t.transitions.countIn}: ${countInBeat}/4`
                : `${t.transitions.barLabel} ${currentBar + 1}`}
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-around gap-6 py-2">
            <div className="text-center">
              <div className="text-5xl sm:text-6xl font-display font-bold">
                {formatChordSymbol(currentChord.root, currentChord.quality, notation)}
              </div>
              <div className="mt-4 w-36 mx-auto">
                <ChordDiagram
                  voicing={currentChord.voicings[0]}
                  leftHanded={leftHanded}
                  fretSuffix={language === 'ru' ? 'л.' : 'fr'}
                />
              </div>
            </div>

            <div className="text-center opacity-70">
              <div className="text-xs font-medium text-stone-500 dark:text-stone-400">
                {language === 'ru' ? 'Следующий' : 'Next'}
              </div>
              <div className="mt-1 text-3xl font-display font-semibold">
                {formatChordSymbol(nextChord.root, nextChord.quality, notation)}
              </div>
            </div>
          </div>

          {/* Progression Strip */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {sequence.map((id, idx) => {
              const ch = getChordById(id);
              const isCurrent = isRunning && countInBeat === null && currentBar % sequence.length === idx;
              return (
                <span
                  key={`${id}-${idx}`}
                  className={`px-3 py-1.5 rounded-xl font-mono text-sm font-semibold border ${
                    isCurrent
                      ? 'border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-300'
                      : 'border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300'
                  }`}
                >
                  {ch ? formatChordSymbol(ch.root, ch.quality, notation) : id}
                </span>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => (isRunning ? stopSession() : void startSession())}
            className={`w-full min-h-[52px] rounded-xl font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors ${
              isRunning
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
            }`}
          >
            {isRunning ? (
              <>
                <Square className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.transitions.stopBtn}</span>
              </>
            ) : (
              <>
                <Play className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.transitions.startBtn}</span>
              </>
            )}
          </button>

          {!metronome.silentVisualMode && mic.status === 'listening' && (
            <p className="inline-flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.mic.headphoneTip}</span>
            </p>
          )}
        </section>

        {/* Controls & Metrics */}
        <aside className="lg:col-span-5 space-y-4">
          {/* Metrics */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {t.transitions.avgSwitch}
              </div>
              <div className="mt-1 text-xl font-mono font-bold">
                {avgMs !== null ? `${avgMs}ms` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {t.transitions.worstSwitch}
              </div>
              <div className="mt-1 text-xl font-mono font-bold text-amber-500">
                {worstMs !== null ? `${worstMs}ms` : '—'}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {t.transitions.barAccuracy}
              </div>
              <div className="mt-1 text-xl font-mono font-bold">{barAccuracy}%</div>
            </div>
          </section>

          {/* Mini SVG Switch Time Chart */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 space-y-3">
            <h2 className="text-sm font-semibold">{t.transitions.chartTitle}</h2>
            {validSwitches.length === 0 ? (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                {t.transitions.noDataYet}
              </p>
            ) : (
              <div className="h-24 flex items-end gap-1.5 pt-2">
                {barResults.slice(-12).map((res) => {
                  const val = res.switchMs ?? 0;
                  const maxRef = Math.max(1500, worstMs ?? 1500);
                  const pct = Math.max(12, Math.min(100, Math.round((val / maxRef) * 100)));
                  return (
                    <div key={res.barIndex} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div
                        title={`${val} ms`}
                        className={`w-full rounded-t-md transition-all ${
                          res.matched ? 'bg-amber-500' : 'bg-rose-500/60'
                        }`}
                        style={{ height: `${pct}%` }}
                      />
                      <span className="font-mono text-[10px] text-stone-500">
                        {res.barIndex + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Progression Presets & Tempo */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                <span>{t.transitions.bpmLabel}</span>
                <span className="font-mono text-base text-stone-900 dark:text-stone-100">
                  {bpm} BPM
                </span>
              </div>
              <input
                type="range"
                min={40}
                max={160}
                value={bpm}
                disabled={isRunning}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setBpm(val);
                  setMetronomeBpm(val);
                }}
                aria-label={t.transitions.bpmLabel}
                className="w-full accent-amber-500 min-h-[44px]"
              />
            </div>

            <button
              type="button"
              onClick={() => setMetronomeSilentVisual(!metronome.silentVisualMode)}
              className={`w-full min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center justify-between transition-colors ${
                metronome.silentVisualMode
                  ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'border-stone-200 dark:border-stone-700'
              }`}
            >
              <span>{t.metronome.silentMode}</span>
              {metronome.silentVisualMode ? (
                <VolumeX className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                {t.transitions.presetsLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    disabled={isRunning}
                    onClick={() => setSequence(p.chords)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-xl border text-xs font-mono font-semibold transition-colors ${
                      sequence.join(',') === p.chords.join(',')
                        ? 'bg-amber-500 text-stone-950 border-amber-500'
                        : 'border-stone-200 dark:border-stone-700 hover:border-amber-500/50'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom progression builder */}
            <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
              <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                {t.transitions.customLabel}
              </div>
              <div className="flex gap-2">
                <select
                  value={addChordId}
                  onChange={(e) => setAddChordId(e.target.value)}
                  disabled={isRunning}
                  aria-label={t.transitions.addChord}
                  className="flex-1 min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-mono"
                >
                  {CHORDS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {formatChordSymbol(c.root, c.quality, notation)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={isRunning}
                  onClick={() => setSequence((prev) => [...prev, addChordId])}
                  aria-label={t.transitions.addChord}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950 flex items-center justify-center"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={isRunning || sequence.length <= 1}
                  onClick={() => setSequence((prev) => prev.slice(0, 1))}
                  aria-label={t.transitions.clearCustom}
                  className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 flex items-center justify-center"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
