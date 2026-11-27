import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Volume2,
  Eye,
  EyeOff,
  Check,
  X,
  SkipForward,
  SlidersHorizontal,
  Headphones,
  Award,
  RefreshCw,
} from 'lucide-react';
import { AudioEngine } from '../../audio/AudioEngine';
import {
  matchChord,
  StrumDetector,
  type ChordMatchResult,
  type TargetEvaluationResult,
} from '../../audio/ChordMatcher';
import { computeChromaFromTimeDomain } from '../../audio/ChromaAnalyzer';
import { computeRms } from '../../audio/PitchDetector';
import {
  formatChordSymbol,
  formatPitchClass,
  getChordNoteNames,
} from '../../chords/theory';
import { BASIC_8_IDS, CHORDS, getChordById } from '../../chords/voicings';
import { ChordDiagram } from '../../components/ChordDiagram';
import { DebugChromaPanel } from '../../components/DebugChromaPanel';
import { FeedbackBanner, type FeedbackState } from '../../components/FeedbackBanner';
import { MicBadge } from '../../components/MicBadge';
import { useMic } from '../../hooks/useAudio';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

function pickNextChordId(pool: string[], currentId: string): string {
  const valid = pool.length > 0 ? pool : BASIC_8_IDS;
  if (valid.length === 1) return valid[0];
  const candidates = valid.filter((id) => id !== currentId);
  return candidates[Math.floor(Math.random() * candidates.length)] ?? valid[0];
}

export const TrainerPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const language = useAppStore((s) => s.settings.language);
  const notation = useAppStore((s) => s.settings.notation);
  const leftHanded = useAppStore((s) => s.settings.leftHanded);
  const a4Hz = useAppStore((s) => s.settings.a4Hz);

  const trainerSession = useAppStore((s) => s.trainerSession);
  const setTrainerPool = useAppStore((s) => s.setTrainerPool);
  const setCustomPool = useAppStore((s) => s.setCustomPool);
  const setTrainerTimer = useAppStore((s) => s.setTrainerTimer);
  const setTrainerHideDiagram = useAppStore((s) => s.setTrainerHideDiagram);
  const setTrainerCheckMode = useAppStore((s) => s.setTrainerCheckMode);
  const clearLessonPractice = useAppStore((s) => s.clearLessonPractice);
  const recordChordAttempt = useAppStore((s) => s.recordChordAttempt);
  const completeLesson = useAppStore((s) => s.completeLesson);
  const t = DICTIONARY[language];

  const isDebugEnabled = useMemo(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('debug') === '1') return true;
    try {
      return window.localStorage.getItem('chordlab_debug') === '1';
    } catch {
      return false;
    }
  }, [location.search]);

  const pool = trainerSession.pool.length > 0 ? trainerSession.pool : BASIC_8_IDS;
  const [currentChordId, setCurrentChordId] = useState<string>(() => pool[0] ?? 'C_maj');
  const [revealHint, setRevealHint] = useState(false);
  const [showPoolModal, setShowPoolModal] = useState(false);

  // Session counters
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lessonCompletedBanner, setLessonCompletedBanner] = useState(false);

  // Feedback banner state
  const [feedbackState, setFeedbackState] = useState<FeedbackState>('waiting');
  const [feedbackHeadline, setFeedbackHeadline] = useState<string>(t.trainer.playPrompt);
  const [feedbackDetail, setFeedbackDetail] = useState<string | undefined>(undefined);

  // Timer state
  const [timeLeft, setTimeLeft] = useState<number>(trainerSession.timerSeconds);

  // Debug chroma state
  const [debugChroma, setDebugChroma] = useState<number[] | null>(null);
  const [debugMatch, setDebugMatch] = useState<ChordMatchResult | null>(null);
  const [debugRms, setDebugRms] = useState(0);

  const mic = useMic(trainerSession.checkMode === 'strum');
  const strumDetectorRef = useRef<StrumDetector>(new StrumDetector());
  const advancingRef = useRef(false);

  const currentChord = useMemo(
    () => getChordById(currentChordId) ?? getChordById('C_maj')!,
    [currentChordId]
  );

  // Keep currentChordId valid when pool changes
  useEffect(() => {
    if (!pool.includes(currentChordId)) {
      setCurrentChordId(pool[0] ?? 'C_maj');
    }
  }, [pool, currentChordId]);

  const resetForNextChord = useCallback(
    (nextId: string) => {
      setCurrentChordId(nextId);
      setRevealHint(false);
      setTimeLeft(trainerSession.timerSeconds);
      strumDetectorRef.current.reset();
      advancingRef.current = false;
      setFeedbackState('waiting');
      setFeedbackHeadline(
        trainerSession.checkMode === 'self'
          ? t.trainer.selfCheckPrompt
          : t.trainer.playPrompt
      );
      setFeedbackDetail(undefined);
    },
    [trainerSession.timerSeconds, trainerSession.checkMode, t]
  );

  const handleVerdict = useCallback(
    (success: boolean, evaluation?: TargetEvaluationResult) => {
      if (advancingRef.current) return;
      recordChordAttempt(currentChord.id, success, 4);

      const nextTotal = totalCount + 1;
      const nextCorrect = correctCount + (success ? 1 : 0);
      setTotalCount(nextTotal);
      setCorrectCount(nextCorrect);
      setStreak((prev) => (success ? prev + 1 : 0));

      const lesson = trainerSession.activeLesson;
      if (lesson && lesson.mode === 'single' && nextCorrect >= lesson.requiredSuccesses) {
        completeLesson(lesson.lessonId);
        setLessonCompletedBanner(true);
      }

      if (success) {
        advancingRef.current = true;
        const symbol = formatChordSymbol(currentChord.root, currentChord.quality, notation);
        setFeedbackState('success');
        setFeedbackHeadline(`${t.trainer.correct} — ${symbol}`);
        setFeedbackDetail(undefined);
        window.setTimeout(() => {
          resetForNextChord(pickNextChordId(pool, currentChord.id));
        }, 850);
      } else {
        setFeedbackState('error');
        if (evaluation && evaluation.missingStringHints.length > 0) {
          const firstMissing = evaluation.missingStringHints[0];
          const noteName = formatPitchClass(firstMissing.pitchClass, notation);
          const allMissing = evaluation.missingStringHints
            .map((m) => formatPitchClass(m.pitchClass, notation))
            .join(', ');
          setFeedbackHeadline(`${t.trainer.missingPrefix}: ${allMissing}`);
          if (firstMissing.stringNumber !== null) {
            setFeedbackDetail(
              language === 'ru'
                ? `Не слышу ноту ${noteName} — проверь, звучит ли ${firstMissing.stringNumber}-я струна`
                : `Cannot hear ${noteName} — check string ${firstMissing.stringNumber}`
            );
          } else {
            setFeedbackDetail(undefined);
          }
        } else if (evaluation?.reason === 'wrong_chord' && evaluation.topMatch) {
          const detectedName = formatChordSymbol(
            evaluation.topMatch.root,
            evaluation.topMatch.quality,
            notation
          );
          setFeedbackHeadline(t.trainer.incorrect);
          setFeedbackDetail(
            language === 'ru'
              ? `Слышу ${detectedName} вместо ${formatChordSymbol(currentChord.root, currentChord.quality, notation)}`
              : `Heard ${detectedName} instead of ${formatChordSymbol(currentChord.root, currentChord.quality, notation)}`
          );
        } else {
          setFeedbackHeadline(t.trainer.incorrect);
          setFeedbackDetail(t.trainer.uncertain);
        }

        if (trainerSession.checkMode === 'self') {
          advancingRef.current = true;
          window.setTimeout(() => {
            resetForNextChord(pickNextChordId(pool, currentChord.id));
          }, 650);
        }
      }
    },
    [
      currentChord,
      totalCount,
      correctCount,
      trainerSession.activeLesson,
      trainerSession.checkMode,
      notation,
      language,
      pool,
      t,
      recordChordAttempt,
      completeLesson,
      resetForNextChord,
    ]
  );

  // Sync feedback prompt text when check mode changes
  useEffect(() => {
    if (feedbackState === 'waiting') {
      setFeedbackHeadline(
        trainerSession.checkMode === 'self'
          ? t.trainer.selfCheckPrompt
          : t.trainer.playPrompt
      );
    }
  }, [trainerSession.checkMode, feedbackState, t]);

  // Countdown timer per chord
  useEffect(() => {
    setTimeLeft(trainerSession.timerSeconds);
    if (trainerSession.timerSeconds <= 0) return;

    const id = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => {
            if (!advancingRef.current) {
              recordChordAttempt(currentChord.id, false, trainerSession.timerSeconds);
              setTotalCount((n) => n + 1);
              setStreak(0);
              resetForNextChord(pickNextChordId(pool, currentChord.id));
            }
          }, 0);
          return trainerSession.timerSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(id);
  }, [
    trainerSession.timerSeconds,
    currentChord.id,
    pool,
    recordChordAttempt,
    resetForNextChord,
  ]);

  // Real-time strum analysis loop (~30 Hz) when mic is listening
  useEffect(() => {
    const active =
      trainerSession.checkMode === 'strum' &&
      mic.status === 'listening' &&
      !mic.isSuspended;
    if (!active) return;

    let rafId = 0;
    let lastMs = 0;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      if (nowMs - lastMs < 33) return;
      lastMs = nowMs;

      const data = AudioEngine.readTimeDomain();
      if (!data) return;

      const onsetLen = Math.min(data.samples.length, Math.max(1024, Math.round(data.sampleRate * 0.046)));
      const onsetSlice = data.samples.subarray(data.samples.length - onsetLen);
      const rms = computeRms(onsetSlice);
      const chromaRes = computeChromaFromTimeDomain(data.samples, data.sampleRate, {
        minRms: 0.006,
        a4Hz,
      });

      if (isDebugEnabled) {
        setDebugRms(rms);
        setDebugChroma(chromaRes ? chromaRes.chroma : null);
        setDebugMatch(chromaRes ? matchChord(chromaRes.chroma) : null);
      }

      if (advancingRef.current) return;

      const evt = strumDetectorRef.current.processFrame(
        nowMs,
        rms,
        chromaRes ? chromaRes.chroma : null,
        currentChord.root,
        currentChord.quality,
        currentChord.voicings[0]
      );

      if (evt.phase === 'collecting') {
        setFeedbackState('collecting');
        setFeedbackHeadline(t.trainer.strumWaiting);
        setFeedbackDetail(undefined);
      } else if (evt.phase === 'resolved' && evt.evaluation) {
        handleVerdict(evt.evaluation.success, evt.evaluation);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    trainerSession.checkMode,
    mic.status,
    mic.isSuspended,
    a4Hz,
    isDebugEnabled,
    currentChord,
    t,
    handleVerdict,
  ]);

  const symbol = formatChordSymbol(currentChord.root, currentChord.quality, notation);
  const notesLine = getChordNoteNames(currentChord.root, currentChord.quality, notation).join(' · ');
  const accuracy = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const micUnavailable =
    mic.status === 'denied' ||
    mic.status === 'insecure' ||
    mic.status === 'no_device' ||
    mic.status === 'error';

  const togglePoolChord = (id: string) => {
    const exists = pool.includes(id);
    if (exists && pool.length === 1) return;
    const next = exists ? pool.filter((x) => x !== id) : [...pool, id];
    setCustomPool(next);
  };

  return (
    <div className="space-y-5">
      {/* Top Sub-nav & Mic Status */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl p-1 bg-stone-200/80 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
          role="tablist"
        >
          <span
            role="tab"
            aria-selected="true"
            className="min-h-[40px] px-4 py-2 rounded-lg bg-white dark:bg-stone-800 text-sm font-semibold flex items-center whitespace-nowrap"
          >
            {t.trainer.modeSingle}
          </span>
          <Link
            to="/transitions"
            role="tab"
            aria-selected="false"
            className="min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center whitespace-nowrap"
          >
            {t.trainer.modeTransitions}
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <MicBadge
            status={mic.status}
            isSuspended={mic.isSuspended}
            t={t}
            onAction={() => {
              if (mic.isSuspended) {
                void mic.resume();
              } else if (trainerSession.checkMode === 'self') {
                setTrainerCheckMode('strum');
              } else {
                void mic.retry();
              }
            }}
          />
        </div>
      </div>

      {/* Lesson Banner if launched from M7 */}
      {trainerSession.activeLesson && (
        <section className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-sm font-semibold">
                {lessonCompletedBanner
                  ? t.trainer.lessonPassedTitle
                  : `${t.lessons.lessonPrefix} ${trainerSession.activeLesson.lessonId} · ${t.trainer.lessonGoal}: ${correctCount} / ${trainerSession.activeLesson.requiredSuccesses}`}
              </div>
              {lessonCompletedBanner && (
                <div className="text-xs text-stone-600 dark:text-stone-300">
                  {t.trainer.lessonPassedBody}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {lessonCompletedBanner && (
              <button
                type="button"
                onClick={() => {
                  clearLessonPractice();
                  navigate('/lessons');
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 text-stone-950 font-semibold text-xs whitespace-nowrap"
              >
                {t.trainer.nextLesson}
              </button>
            )}
          </div>
        </section>
      )}

      {/* Mic Error / Permission Denied Fallback Banner */}
      {trainerSession.checkMode === 'strum' && micUnavailable && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 space-y-3"
        >
          <h2 className="font-semibold text-base text-rose-700 dark:text-rose-200">
            {t.mic.deniedTitle}
          </h2>
          <p className="text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
            {mic.status === 'insecure'
              ? t.mic.insecureBody
              : mic.status === 'no_device'
                ? t.mic.noDeviceBody
                : t.mic.deniedBody}
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void mic.retry()}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold"
            >
              <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{language === 'ru' ? 'Повторить' : 'Retry'}</span>
            </button>
            <button
              type="button"
              onClick={() => setTrainerCheckMode('self')}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 text-stone-950 text-sm font-semibold"
            >
              {t.mic.demoFallbackBtn}
            </button>
          </div>
        </section>
      )}

      {/* Main Trainer Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Target Chord Stage */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 flex flex-col items-center text-center space-y-5">
          <div className="w-full flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
            <span className="font-mono">{notesLine}</span>
            {trainerSession.timerSeconds > 0 && (
              <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                {timeLeft}
                {t.trainer.secondsShort}
              </span>
            )}
          </div>

          <h1 className="text-5xl sm:text-6xl font-display font-bold tracking-tight">
            {symbol}
          </h1>

          <div className="w-44 sm:w-48">
            <ChordDiagram
              voicing={currentChord.voicings[0]}
              leftHanded={leftHanded}
              hidden={trainerSession.hideDiagram && !revealHint}
              fretSuffix={language === 'ru' ? 'л.' : 'fr'}
              label={symbol}
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void AudioEngine.playChord(currentChord.voicings[0], a4Hz)}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.trainer.listenTarget}</span>
            </button>

            {trainerSession.hideDiagram && (
              <button
                type="button"
                onClick={() => setRevealHint((v) => !v)}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
              >
                {revealHint ? (
                  <EyeOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Eye className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{t.trainer.showHint}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => resetForNextChord(pickNextChordId(pool, currentChord.id))}
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            >
              <SkipForward className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.trainer.skipBtn}</span>
            </button>
          </div>

          <div className="w-full text-left">
            <FeedbackBanner
              state={feedbackState}
              headline={feedbackHeadline}
              detail={feedbackDetail}
            />
          </div>

          {/* Self-Check Fallback Controls */}
          {trainerSession.checkMode === 'self' && (
            <div className="w-full grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleVerdict(true)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl bg-emerald-500 text-stone-950 font-semibold text-sm hover:bg-emerald-400 transition-colors"
              >
                <Check className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.trainer.playedBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => handleVerdict(false)}
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-200 font-semibold text-sm hover:bg-rose-500/20 transition-colors"
              >
                <X className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.trainer.missedBtn}</span>
              </button>
            </div>
          )}

          {trainerSession.checkMode === 'strum' && (
            <p className="inline-flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
              <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.mic.headphoneTip}</span>
            </p>
          )}
        </section>

        {/* Controls & Session Metrics */}
        <aside className="lg:col-span-5 space-y-4">
          {/* Metrics */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {t.trainer.scoreLabel}
              </div>
              <div className="mt-1 text-2xl font-mono font-bold">
                {correctCount}/{totalCount}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {t.trainer.streakLabel}
              </div>
              <div className="mt-1 text-2xl font-mono font-bold text-amber-500">
                {streak}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500 dark:text-stone-400">
                {t.trainer.accuracyLabel}
              </div>
              <div className="mt-1 text-2xl font-mono font-bold">{accuracy}%</div>
            </div>
          </section>

          {/* Session Settings */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 space-y-4">
            {/* Check Mode */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                {t.trainer.checkModeLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTrainerCheckMode('strum')}
                  className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold border transition-colors ${
                    trainerSession.checkMode === 'strum'
                      ? 'bg-amber-500 text-stone-950 border-amber-500'
                      : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {t.trainer.checkModeMic}
                </button>
                <button
                  type="button"
                  onClick={() => setTrainerCheckMode('self')}
                  className={`min-h-[44px] px-3 rounded-xl text-sm font-semibold border transition-colors ${
                    trainerSession.checkMode === 'self'
                      ? 'bg-amber-500 text-stone-950 border-amber-500'
                      : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  {t.trainer.checkModeSelf}
                </button>
              </div>
            </div>

            {/* Pool Picker */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                  {t.trainer.poolTitle} ({pool.length})
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTrainerPool([...BASIC_8_IDS])}
                  className="min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold hover:border-amber-500/50 transition-colors"
                >
                  {t.trainer.presetBasic8}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPoolModal((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 text-sm font-semibold hover:border-amber-500/50 transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t.trainer.customPool}</span>
                </button>
              </div>
            </div>

            {/* Timer per chord */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                {t.trainer.timerLabel}
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {([0, 15, 30, 60] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setTrainerTimer(sec)}
                    className={`min-h-[44px] rounded-xl text-xs font-semibold font-mono border transition-colors ${
                      trainerSession.timerSeconds === sec
                        ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950 border-transparent'
                        : 'border-stone-200 dark:border-stone-700 text-stone-700 dark:text-stone-300'
                    }`}
                  >
                    {sec === 0 ? t.trainer.timerOff : `${sec}${t.trainer.secondsShort}`}
                  </button>
                ))}
              </div>
            </div>

            {/* Hide diagram toggle */}
            <label className="flex items-center justify-between gap-3 min-h-[44px] cursor-pointer">
              <span className="text-sm font-medium">{t.trainer.hideDiagramLabel}</span>
              <input
                type="checkbox"
                checked={trainerSession.hideDiagram}
                onChange={(e) => setTrainerHideDiagram(e.target.checked)}
                className="w-5 h-5 accent-amber-500 rounded"
              />
            </label>
          </section>

          {isDebugEnabled && (
            <DebugChromaPanel
              chroma={debugChroma}
              match={debugMatch}
              rms={debugRms}
              notation={notation}
            />
          )}
        </aside>
      </div>

      {/* Custom Pool Selection Drawer/Modal */}
      {showPoolModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.trainer.poolTitle}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-2xl bg-white dark:bg-[#131720] border border-stone-200 dark:border-stone-800 p-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-stone-200 dark:border-stone-800">
              <h2 className="font-bold text-lg">{t.trainer.poolTitle}</h2>
              <button
                type="button"
                onClick={() => setShowPoolModal(false)}
                aria-label="Закрыть"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 gap-2 pr-1">
              {CHORDS.map((ch) => {
                const checked = pool.includes(ch.id);
                const label = formatChordSymbol(ch.root, ch.quality, notation);
                return (
                  <label
                    key={ch.id}
                    className={`flex items-center gap-2 min-h-[44px] px-3 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                      checked
                        ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'border-stone-200 dark:border-stone-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePoolChord(ch.id)}
                      className="w-4 h-4 accent-amber-500"
                    />
                    <span className="font-mono">{label}</span>
                  </label>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-stone-200 dark:border-stone-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowPoolModal(false)}
                className="min-h-[44px] px-6 rounded-xl bg-amber-500 text-stone-950 font-semibold text-sm"
              >
                OK
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
