import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Square, Minus, Plus, VolumeX, Volume2, Headphones } from 'lucide-react';
import { AudioEngine } from '../../audio/AudioEngine';
import { getBeatsPerBar, MetronomeScheduler, type TimeSignature } from '../../audio/Synth';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

const SIGNATURES: TimeSignature[] = ['4/4', '3/4', '6/8', '2/4'];

export const MetronomeView: React.FC = () => {
  const language = useAppStore((s) => s.settings.language);
  const metronome = useAppStore((s) => s.metronome);
  const setMetronomeBpm = useAppStore((s) => s.setMetronomeBpm);
  const setMetronomeSignature = useAppStore((s) => s.setMetronomeSignature);
  const setMetronomeSilentVisual = useAppStore((s) => s.setMetronomeSilentVisual);
  const t = DICTIONARY[language];

  const [isPlaying, setIsPlaying] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(-1);
  const tapTimestampsRef = useRef<number[]>([]);
  const schedulerRef = useRef<MetronomeScheduler | null>(null);

  const silentRef = useRef(metronome.silentVisualMode);
  silentRef.current = metronome.silentVisualMode;

  useEffect(() => {
    schedulerRef.current?.setTempo(metronome.bpm);
  }, [metronome.bpm]);

  useEffect(() => {
    schedulerRef.current?.setTimeSignature(metronome.timeSignature);
  }, [metronome.timeSignature]);

  useEffect(() => {
    return () => {
      schedulerRef.current?.stop();
    };
  }, []);

  const togglePlay = async () => {
    if (isPlaying) {
      schedulerRef.current?.stop();
      setIsPlaying(false);
      setActiveBeat(-1);
      return;
    }

    await AudioEngine.resumeContext();
    const ctx = AudioEngine.ensureContext();

    const scheduler = new MetronomeScheduler({
      getCurrentTime: () => ctx.currentTime,
      scheduleClick: (time, _beatIdx, isAccent) => {
        if (!silentRef.current) {
          AudioEngine.scheduleClick(time, isAccent);
        }
      },
      onBeatScheduled: (beatIdx, _isAccent, time) => {
        const delayMs = Math.max(0, (time - ctx.currentTime) * 1000);
        window.setTimeout(() => {
          setActiveBeat(beatIdx);
        }, delayMs);
      },
    });

    schedulerRef.current = scheduler;
    setIsPlaying(true);
    scheduler.start(metronome.bpm, metronome.timeSignature);
  };

  const handleTapTempo = () => {
    const now = performance.now();
    const taps = tapTimestampsRef.current.filter((ts) => now - ts < 2500);
    taps.push(now);
    tapTimestampsRef.current = taps;
    if (taps.length >= 2) {
      let sum = 0;
      for (let i = 1; i < taps.length; i++) {
        sum += taps[i] - taps[i - 1];
      }
      const avgMs = sum / (taps.length - 1);
      if (avgMs > 0) {
        setMetronomeBpm(Math.round(60000 / avgMs));
      }
    }
  };

  const beatsCount = getBeatsPerBar(metronome.timeSignature);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div
          className="inline-flex rounded-xl p-1 bg-stone-200/80 dark:bg-stone-900 border border-stone-200 dark:border-stone-800"
          role="tablist"
        >
          <Link
            to="/tuner"
            role="tab"
            aria-selected="false"
            className="min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center whitespace-nowrap"
          >
            {t.tuner.tabTuner}
          </Link>
          <span
            role="tab"
            aria-selected="true"
            className="min-h-[40px] px-4 py-2 rounded-lg bg-white dark:bg-stone-800 text-sm font-semibold flex items-center whitespace-nowrap"
          >
            {t.tuner.tabMetronome}
          </span>
        </div>
      </div>

      <section className="max-w-xl mx-auto rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
            {t.metronome.bpmLabel}
          </div>
          <div className="mt-1 text-6xl font-mono font-bold tracking-tight">
            {metronome.bpm}
          </div>
        </div>

        {/* Visual Beat Pulse Dots */}
        <div className="flex items-center justify-center gap-3 py-2" aria-label="Пульс долей">
          {Array.from({ length: beatsCount }).map((_, idx) => {
            const isCurrent = isPlaying && activeBeat === idx;
            const isAccent = idx === 0;
            return (
              <div
                key={idx}
                className={`rounded-full transition-transform duration-100 ${
                  isAccent ? 'w-7 h-7' : 'w-5 h-5'
                } ${
                  isCurrent
                    ? isAccent
                      ? 'bg-amber-500 scale-125'
                      : 'bg-emerald-500 scale-115'
                    : 'bg-stone-200 dark:bg-stone-800'
                }`}
              />
            );
          })}
        </div>

        {/* Tempo Controls */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMetronomeBpm(metronome.bpm - 5)}
              aria-label="-5 BPM"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 font-mono text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              -5
            </button>
            <button
              type="button"
              onClick={() => setMetronomeBpm(metronome.bpm - 1)}
              aria-label="-1 BPM"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-200 dark:border-stone-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Minus className="w-4 h-4" />
            </button>
            <input
              type="range"
              min={20}
              max={240}
              value={metronome.bpm}
              onChange={(e) => setMetronomeBpm(Number(e.target.value))}
              aria-label={t.metronome.bpmLabel}
              className="flex-1 accent-amber-500 min-h-[44px]"
            />
            <button
              type="button"
              onClick={() => setMetronomeBpm(metronome.bpm + 1)}
              aria-label="+1 BPM"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-stone-200 dark:border-stone-700 flex items-center justify-center hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMetronomeBpm(metronome.bpm + 5)}
              aria-label="+5 BPM"
              className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 font-mono text-sm font-semibold hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              +5
            </button>
          </div>
        </div>

        {/* Time Signature & Tap Tempo */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
              {t.metronome.timeSignature}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {SIGNATURES.map((sig) => (
                <button
                  key={sig}
                  type="button"
                  onClick={() => setMetronomeSignature(sig)}
                  className={`min-h-[44px] rounded-xl font-mono text-xs font-semibold border transition-colors ${
                    metronome.timeSignature === sig
                      ? 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-950 border-transparent'
                      : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  {sig}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleTapTempo}
            className="min-h-[44px] px-4 rounded-xl border border-stone-300 dark:border-stone-700 font-semibold text-sm hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
          >
            {t.metronome.tapTempo}
          </button>
        </div>

        {/* Silent Visual Mode Toggle */}
        <button
          type="button"
          onClick={() => setMetronomeSilentVisual(!metronome.silentVisualMode)}
          className={`w-full min-h-[52px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors ${
            metronome.silentVisualMode
              ? 'border-amber-500 bg-amber-500/10'
              : 'border-stone-200 dark:border-stone-800'
          }`}
        >
          <div>
            <div className="text-sm font-semibold">{t.metronome.silentMode}</div>
            <div className="text-xs text-stone-500 dark:text-stone-400">
              {t.metronome.silentModeDesc}
            </div>
          </div>
          {metronome.silentVisualMode ? (
            <VolumeX className="w-5 h-5 text-amber-500 shrink-0" aria-hidden="true" />
          ) : (
            <Volume2 className="w-5 h-5 text-stone-400 shrink-0" aria-hidden="true" />
          )}
        </button>

        {/* Primary Play/Stop */}
        <button
          type="button"
          onClick={() => void togglePlay()}
          className={`w-full min-h-[52px] rounded-xl font-semibold text-base inline-flex items-center justify-center gap-2 transition-colors ${
            isPlaying
              ? 'bg-rose-500 text-white hover:bg-rose-400'
              : 'bg-amber-500 text-stone-950 hover:bg-amber-400'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.metronome.stop}</span>
            </>
          ) : (
            <>
              <Play className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.metronome.start}</span>
            </>
          )}
        </button>

        {!metronome.silentVisualMode && (
          <p className="inline-flex items-center gap-2 text-xs text-stone-500 dark:text-stone-400">
            <Headphones className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.mic.headphoneTip}</span>
          </p>
        )}
      </section>
    </div>
  );
};
