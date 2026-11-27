import React from 'react';
import { Link } from 'react-router-dom';
import { Volume2, RefreshCw } from 'lucide-react';
import { AudioEngine } from '../../audio/AudioEngine';
import { midiToFreq, STANDARD_TUNING } from '../../chords/theory';
import { MicBadge } from '../../components/MicBadge';
import { useMic, usePitch } from '../../hooks/useAudio';
import { DICTIONARY } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

export const TunerPage: React.FC = () => {
  const language = useAppStore((s) => s.settings.language);
  const notation = useAppStore((s) => s.settings.notation);
  const a4Hz = useAppStore((s) => s.settings.a4Hz);
  const setNotation = useAppStore((s) => s.setNotation);
  const setA4Hz = useAppStore((s) => s.setA4Hz);
  const t = DICTIONARY[language];

  const mic = useMic(true);
  const pitch = usePitch(mic.status === 'listening' && !mic.isSuspended, a4Hz);

  const noteInfo = pitch.noteInfo;
  const clampedCents = noteInfo ? Math.max(-50, Math.min(50, noteInfo.cents)) : 0;
  const inTune = noteInfo !== null && Math.abs(noteInfo.cents) <= 5;
  const angleDeg = (clampedCents / 50) * 62; // -62deg .. +62deg

  let statusText = t.tuner.silence;
  let statusTone = 'text-stone-500 dark:text-stone-400';
  if (noteInfo) {
    if (inTune) {
      statusText = t.tuner.inTune;
      statusTone = 'text-emerald-500';
    } else if (noteInfo.cents < 0) {
      statusText = t.tuner.flat;
      statusTone = 'text-amber-500';
    } else {
      statusText = t.tuner.sharp;
      statusTone = 'text-rose-500';
    }
  }

  const micUnavailable =
    mic.status === 'denied' ||
    mic.status === 'insecure' ||
    mic.status === 'no_device' ||
    mic.status === 'error';

  return (
    <div className="space-y-6">
      {/* Sub-navigation & Mic status */}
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
            {t.tuner.tabTuner}
          </span>
          <Link
            to="/metronome"
            role="tab"
            aria-selected="false"
            className="min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-stone-600 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 flex items-center whitespace-nowrap"
          >
            {t.tuner.tabMetronome}
          </Link>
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

      {micUnavailable && (
        <section
          role="alert"
          className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div>
            <h2 className="font-semibold text-base text-rose-700 dark:text-rose-200">
              {t.mic.deniedTitle}
            </h2>
            <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
              {mic.status === 'insecure'
                ? t.mic.insecureBody
                : mic.status === 'no_device'
                  ? t.mic.noDeviceBody
                  : t.mic.deniedBody}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void mic.retry()}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-stone-300 dark:border-stone-700 bg-white dark:bg-stone-900 text-sm font-semibold shrink-0"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{language === 'ru' ? 'Повторить' : 'Retry'}</span>
          </button>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Semicircular Arc Needle Gauge */}
        <section className="lg:col-span-7 rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-6 sm:p-8 flex flex-col items-center text-center">
          <div className="w-full max-w-sm">
            <svg
              viewBox="0 0 260 155"
              className="w-full h-auto"
              role="img"
              aria-label="Шкала тюнера от -50 до +50 центов"
            >
              {/* Outer background arc */}
              <path
                d="M 28 135 A 102 102 0 0 1 232 135"
                fill="none"
                stroke="currentColor"
                className="text-stone-200 dark:text-stone-800"
                strokeWidth="12"
                strokeLinecap="round"
              />

              {/* Green +-5 cents zone at top center */}
              <path
                d="M 118 34 A 102 102 0 0 1 142 34"
                fill="none"
                stroke="#10b981"
                strokeWidth="12"
                strokeLinecap="round"
              />

              {/* Scale ticks */}
              <text x="20" y="150" className="fill-stone-400 font-mono text-[10px]">
                -50
              </text>
              <text
                x="130"
                y="18"
                textAnchor="middle"
                className="fill-emerald-500 font-mono text-[10px] font-bold"
              >
                0
              </text>
              <text
                x="240"
                y="150"
                textAnchor="end"
                className="fill-stone-400 font-mono text-[10px]"
              >
                +50
              </text>

              {/* Needle pivoting at (130, 135) */}
              <g
                transform={`rotate(${angleDeg} 130 135)`}
                className="transition-transform duration-100 ease-out"
              >
                <line
                  x1="130"
                  y1="135"
                  x2="130"
                  y2="42"
                  stroke={inTune ? '#10b981' : '#f59e0b'}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                <circle
                  cx="130"
                  cy="135"
                  r="7"
                  fill={inTune ? '#10b981' : '#f59e0b'}
                />
              </g>
            </svg>
          </div>

          {/* Note Name & Digital Cents Readout */}
          <div className="mt-2">
            <div className="text-5xl sm:text-6xl font-display font-bold tracking-tight">
              {noteInfo
                ? notation === 'solfege'
                  ? noteInfo.nameSolfege
                  : noteInfo.nameLatin
                : '—'}
            </div>

            <div className="mt-2 flex items-center justify-center gap-4 text-sm font-mono">
              <span>
                {noteInfo
                  ? `${noteInfo.cents > 0 ? '+' : ''}${noteInfo.cents} ${t.tuner.centsUnit}`
                  : `0 ${t.tuner.centsUnit}`}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-stone-500">
                {pitch.frequency ? `${pitch.frequency.toFixed(1)} Hz` : '— Hz'}
              </span>
            </div>

            <p className={`mt-3 text-base font-semibold ${statusTone}`}>{statusText}</p>

            {noteInfo && (
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300">
                {t.tuner.tuneStringHint}{' '}
                <span className="font-mono font-semibold">
                  {noteInfo.nearestString.stringNumber} (
                  {notation === 'solfege'
                    ? noteInfo.nearestString.labelSolfege
                    : noteInfo.nearestString.labelLatin}
                  )
                </span>
              </p>
            )}
          </div>
        </section>

        {/* Reference Tones & Tuner Calibration */}
        <aside className="lg:col-span-5 space-y-4">
          {/* Reference Open Strings */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 space-y-3">
            <h2 className="text-sm font-semibold">{t.tuner.referenceTones}</h2>
            <div className="grid grid-cols-3 gap-2">
              {STANDARD_TUNING.map((str) => {
                const freq = midiToFreq(str.midi, a4Hz);
                const label = notation === 'solfege' ? str.labelSolfege : str.labelLatin;
                return (
                  <button
                    key={str.stringNumber}
                    type="button"
                    onClick={() => void AudioEngine.playTone(freq, 1.4)}
                    className="min-h-[48px] px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:border-amber-500/60 flex flex-col items-center justify-center gap-0.5 transition-colors"
                  >
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-bold">
                      <Volume2 className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                      {label}
                    </span>
                    <span className="font-mono text-[11px] text-stone-500">
                      {freq.toFixed(1)} Hz
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Calibration & Notation */}
          <section className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#131720] p-5 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-500 dark:text-stone-400">
                <span>{t.tuner.a4Label}</span>
                <span className="font-mono text-sm text-stone-900 dark:text-stone-100">
                  {a4Hz} Hz
                </span>
              </div>
              <input
                type="range"
                min={415}
                max={465}
                value={a4Hz}
                onChange={(e) => setA4Hz(Number(e.target.value))}
                aria-label={t.tuner.a4Label}
                className="w-full accent-amber-500 min-h-[44px]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                {t.tuner.notationLabel}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNotation('latin')}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                    notation === 'latin'
                      ? 'bg-amber-500 text-stone-950 border-amber-500'
                      : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  {t.tuner.notationLatin}
                </button>
                <button
                  type="button"
                  onClick={() => setNotation('solfege')}
                  className={`min-h-[44px] rounded-xl text-sm font-semibold border transition-colors ${
                    notation === 'solfege'
                      ? 'bg-amber-500 text-stone-950 border-amber-500'
                      : 'border-stone-200 dark:border-stone-700'
                  }`}
                >
                  {t.tuner.notationSolfege}
                </button>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
