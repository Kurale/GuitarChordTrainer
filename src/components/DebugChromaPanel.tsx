import React from 'react';
import { formatPitchClass } from '../chords/theory';
import type { ChordMatchResult } from '../audio/ChordMatcher';
import type { NoteNotation } from '../chords/types';

interface DebugChromaPanelProps {
  chroma: number[] | null;
  match: ChordMatchResult | null;
  rms: number;
  notation: NoteNotation;
}

export const DebugChromaPanel: React.FC<DebugChromaPanelProps> = ({
  chroma,
  match,
  rms,
  notation,
}) => {
  return (
    <section
      aria-label="Отладка хромы"
      className="rounded-2xl border border-amber-500/40 bg-stone-100 dark:bg-stone-900/95 p-4 text-xs"
    >
      <div className="flex items-center justify-between gap-4">
        <span className="font-semibold text-amber-600 dark:text-amber-400">
          Что я слышу (отладка хромы)
        </span>
        <span className="font-mono text-stone-500">RMS: {rms.toFixed(4)}</span>
      </div>

      <div className="mt-3 grid grid-cols-12 gap-1 items-end h-20">
        {Array.from({ length: 12 }).map((_, pc) => {
          const val = chroma ? chroma[pc] ?? 0 : 0;
          const pct = Math.round(val * 100);
          return (
            <div key={pc} className="flex flex-col items-center gap-1 h-full justify-end">
              <div className="w-full bg-stone-200 dark:bg-stone-800 rounded-sm h-14 flex items-end overflow-hidden">
                <div
                  className={`w-full transition-all duration-75 ${
                    val >= 0.22 ? 'bg-amber-500' : 'bg-stone-400 dark:bg-stone-600'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="font-mono text-[10px] text-stone-500">
                {formatPitchClass(pc, notation)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
        <span className="text-stone-500">Топ-3:</span>
        {match && match.top3.length > 0 ? (
          match.top3.map((cand) => (
            <span key={cand.id} className="font-mono">
              {cand.name} ({cand.score.toFixed(2)})
            </span>
          ))
        ) : (
          <span className="text-stone-400">—</span>
        )}
      </div>
    </section>
  );
};
