import React from 'react';
import type { Voicing } from '../chords/types';

export interface ChordDiagramProps {
  voicing: Voicing;
  leftHanded?: boolean;
  hidden?: boolean;
  className?: string;
  fretSuffix?: string;
  label?: string;
}

export const ChordDiagram: React.FC<ChordDiagramProps> = ({
  voicing,
  leftHanded = false,
  hidden = false,
  className = '',
  fretSuffix = 'л.',
  label,
}) => {
  const numFrets = 5;
  const width = 188;
  const height = 212;
  const leftPad = 40;
  const rightPad = 28;
  const topPad = 36;
  const bottomPad = 14;

  const gridWidth = width - leftPad - rightPad; // 120
  const gridHeight = height - topPad - bottomPad; // 162
  const stringGap = gridWidth / 5; // 24
  const fretGap = gridHeight / numFrets; // 32.4

  const getStringX = (stringIndex: number): number => {
    const visualIndex = leftHanded ? 5 - stringIndex : stringIndex;
    return leftPad + visualIndex * stringGap;
  };

  const getFretY = (relativeFret: number): number => {
    return topPad + (relativeFret - 0.5) * fretGap;
  };

  const barreCoveredStrings = new Set<string>();
  if (voicing.barres) {
    for (const barre of voicing.barres) {
      const low = Math.min(barre.from, barre.to);
      const high = Math.max(barre.from, barre.to);
      for (let s = low; s <= high; s++) {
        barreCoveredStrings.add(`${s}:${barre.fret}`);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`w-full h-auto select-none ${className}`}
      role="img"
      aria-label={label ?? 'Аппликатура аккорда'}
      data-left-handed={leftHanded ? 'true' : 'false'}
    >
      {/* Fret position indicator when baseFret > 1 */}
      {voicing.baseFret > 1 && !hidden && (
        <text
          x={leftHanded ? width - 4 : 4}
          y={topPad + fretGap * 0.62}
          textAnchor={leftHanded ? 'end' : 'start'}
          className="fill-stone-500 dark:fill-stone-400 font-mono text-[11px] font-semibold"
        >
          {voicing.baseFret}
          {fretSuffix}
        </text>
      )}

      {/* Horizontal fret lines */}
      {Array.from({ length: numFrets + 1 }).map((_, fIdx) => {
        const y = topPad + fIdx * fretGap;
        const isNut = fIdx === 0 && voicing.baseFret === 1;
        return (
          <line
            key={`fret-${fIdx}`}
            x1={leftPad}
            y1={y}
            x2={leftPad + gridWidth}
            y2={y}
            stroke="currentColor"
            className={
              isNut
                ? 'text-stone-900 dark:text-stone-100'
                : 'text-stone-300 dark:text-stone-700'
            }
            strokeWidth={isNut ? 5 : 1.5}
            strokeLinecap="round"
          />
        );
      })}

      {/* 6 vertical strings */}
      {Array.from({ length: 6 }).map((_, sIdx) => {
        const x = getStringX(sIdx);
        // Low E thicker than high e
        const strokeWidth = 2.1 - sIdx * 0.22;
        return (
          <line
            key={`string-${sIdx}`}
            x1={x}
            y1={topPad}
            x2={x}
            y2={topPad + gridHeight}
            stroke="currentColor"
            className="text-stone-400 dark:text-stone-600"
            strokeWidth={strokeWidth}
          />
        );
      })}

      {!hidden && (
        <>
          {/* Above-nut markers: X (muted) and O (open) */}
          {voicing.frets.map((fret, sIdx) => {
            const x = getStringX(sIdx);
            const markerY = topPad - 16;
            if (fret === -1) {
              const r = 4.2;
              return (
                <g key={`mute-${sIdx}`} className="text-stone-500 dark:text-stone-400">
                  <line
                    x1={x - r}
                    y1={markerY - r}
                    x2={x + r}
                    y2={markerY + r}
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                  <line
                    x1={x + r}
                    y1={markerY - r}
                    x2={x - r}
                    y2={markerY + r}
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                  />
                </g>
              );
            }
            if (fret === 0) {
              return (
                <circle
                  key={`open-${sIdx}`}
                  cx={x}
                  cy={markerY}
                  r={4.8}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  className="text-stone-600 dark:text-stone-300"
                />
              );
            }
            return null;
          })}

          {/* Barres as rounded rectangles */}
          {voicing.barres?.map((barre, bIdx) => {
            const relFret = barre.fret - voicing.baseFret + 1;
            if (relFret < 1 || relFret > numFrets) return null;
            const xA = getStringX(barre.from);
            const xB = getStringX(barre.to);
            const minX = Math.min(xA, xB);
            const maxX = Math.max(xA, xB);
            const cy = getFretY(relFret);
            const barH = 18;
            return (
              <rect
                key={`barre-${bIdx}`}
                x={minX - 9}
                y={cy - barH / 2}
                width={maxX - minX + 18}
                height={barH}
                rx={barH / 2}
                className="fill-amber-500"
              />
            );
          })}

          {/* Finger dots */}
          {voicing.frets.map((fret, sIdx) => {
            if (fret <= 0) return null;
            const relFret = fret - voicing.baseFret + 1;
            if (relFret < 1 || relFret > numFrets) return null;

            const x = getStringX(sIdx);
            const y = getFretY(relFret);
            const finger = voicing.fingers[sIdx];
            const isUnderBarre = barreCoveredStrings.has(`${sIdx}:${fret}`);

            return (
              <g key={`dot-${sIdx}`}>
                {!isUnderBarre && (
                  <circle cx={x} cy={y} r={9.5} className="fill-amber-500" />
                )}
                {finger > 0 && (
                  <text
                    x={x}
                    y={y + 3.5}
                    textAnchor="middle"
                    className="fill-stone-950 font-mono text-[10.5px] font-bold"
                  >
                    {finger}
                  </text>
                )}
              </g>
            );
          })}
        </>
      )}

      {hidden && (
        <rect
          x={leftPad - 4}
          y={topPad + 6}
          width={gridWidth + 8}
          height={gridHeight - 12}
          rx={8}
          className="fill-stone-200/75 dark:fill-stone-800/80"
        />
      )}
    </svg>
  );
};
