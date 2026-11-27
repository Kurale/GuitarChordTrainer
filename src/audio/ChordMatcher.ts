import {
  findStringNumberForPitchClass,
  formatChordSymbol,
  getChordPitchClasses,
  QUALITY_INTERVALS,
} from '../chords/theory';
import type { PitchClass, Quality, Voicing } from '../chords/types';
import { averageChromaFrames } from './ChromaAnalyzer';

export interface ChordMatchCandidate {
  id: string;
  name: string;
  root: PitchClass;
  quality: Quality;
  score: number;
}

export interface ChordMatchResult {
  confident: boolean;
  best: ChordMatchCandidate | null;
  top3: ChordMatchCandidate[];
  margin: number;
}

interface ChordTemplate {
  id: string;
  name: string;
  root: PitchClass;
  quality: Quality;
  vector: Float32Array;
}

const ALL_QUALITIES: readonly Quality[] = [
  'maj',
  'm',
  '7',
  'maj7',
  'm7',
  'sus2',
  'sus4',
  'dim',
  'aug',
];

function buildTemplates(): ChordTemplate[] {
  const templates: ChordTemplate[] = [];
  for (let root = 0; root < 12; root++) {
    const rootPc = root as PitchClass;
    for (const quality of ALL_QUALITIES) {
      const vec = new Float32Array(12);
      const intervals = QUALITY_INTERVALS[quality];
      for (const interval of intervals) {
        vec[(root + interval) % 12] = 1;
      }
      // Unit L2 normalization
      const norm = Math.sqrt(intervals.length);
      for (let i = 0; i < 12; i++) {
        vec[i] /= norm;
      }
      templates.push({
        id: `${formatChordSymbol(rootPc, 'maj')}_${quality}`,
        name: formatChordSymbol(rootPc, quality),
        root: rootPc,
        quality,
        vector: vec,
      });
    }
  }
  return templates;
}

const CHORD_TEMPLATES = buildTemplates();

/**
 * Cosine similarity matching against all 12 roots × 9 qualities.
 * Requires top-1 - top-2 >= 0.05 and at least 3 active pitch classes for a confident verdict.
 */
export function matchChord(
  chroma: readonly number[],
  marginThreshold = 0.05
): ChordMatchResult {
  let chromaNormSq = 0;
  let activeNotes = 0;
  for (let i = 0; i < 12; i++) {
    const val = chroma[i] ?? 0;
    chromaNormSq += val * val;
    if (val >= 0.25) activeNotes++;
  }

  if (chromaNormSq <= 1e-8) {
    return { confident: false, best: null, top3: [], margin: 0 };
  }

  const chromaNorm = Math.sqrt(chromaNormSq);
  const candidates: ChordMatchCandidate[] = [];

  for (const tpl of CHORD_TEMPLATES) {
    let dot = 0;
    for (let i = 0; i < 12; i++) {
      dot += (chroma[i] ?? 0) * tpl.vector[i];
    }
    const score = dot / chromaNorm;
    candidates.push({
      id: tpl.id,
      name: tpl.name,
      root: tpl.root,
      quality: tpl.quality,
      score,
    });
  }

  candidates.sort((a, b) => b.score - a.score);
  const best = candidates[0] ?? null;
  const second = candidates[1] ?? null;
  const margin = best && second ? best.score - second.score : 0;

  const confident =
    best !== null &&
    activeNotes >= 3 &&
    best.score >= 0.65 &&
    margin >= marginThreshold;

  return {
    confident,
    best,
    top3: candidates.slice(0, 3),
    margin,
  };
}

export interface TargetEvaluationResult {
  success: boolean;
  topMatch: ChordMatchCandidate | null;
  missingPitchClasses: PitchClass[];
  missingStringHints: { pitchClass: PitchClass; stringNumber: number | null }[];
  reason: 'matched' | 'missing_notes' | 'wrong_chord' | 'uncertain';
}

/**
 * Evaluate whether a chroma frame (or averaged strum chroma) matches the expected target chord:
 * 1) Every expected pitch class >= 0.4 of frame max.
 * 2) Top-1 template match equals target (root, quality).
 */
export function evaluateTargetChord(
  chroma: readonly number[],
  targetRoot: PitchClass,
  targetQuality: Quality,
  voicing?: Voicing
): TargetEvaluationResult {
  const expectedPcs = getChordPitchClasses(targetRoot, targetQuality);
  const missingPitchClasses = expectedPcs.filter((pc) => (chroma[pc] ?? 0) < 0.4);

  const match = matchChord(chroma, 0.03);
  const topMatch = match.best;

  const topIsTarget =
    topMatch !== null &&
    topMatch.root === targetRoot &&
    topMatch.quality === targetQuality;

  if (missingPitchClasses.length === 0 && topIsTarget) {
    return {
      success: true,
      topMatch,
      missingPitchClasses: [],
      missingStringHints: [],
      reason: 'matched',
    };
  }

  const missingStringHints = missingPitchClasses.map((pc) => ({
    pitchClass: pc,
    stringNumber: findStringNumberForPitchClass(voicing, pc),
  }));

  if (missingPitchClasses.length > 0) {
    return {
      success: false,
      topMatch,
      missingPitchClasses,
      missingStringHints,
      reason: 'missing_notes',
    };
  }

  return {
    success: false,
    topMatch,
    missingPitchClasses: [],
    missingStringHints: [],
    reason: topMatch ? 'wrong_chord' : 'uncertain',
  };
}

/**
 * Temporal stability filter: announces chord when it wins in >= 4 of the last 6 frames,
 * with hysteresis to avoid flickering.
 */
export class TemporalChordTracker {
  private history: (string | null)[] = [];
  private activeChord: ChordMatchCandidate | null = null;
  private readonly windowSize: number;
  private readonly minWins: number;

  constructor(windowSize = 6, minWins = 4) {
    this.windowSize = windowSize;
    this.minWins = minWins;
  }

  reset(): void {
    this.history = [];
    this.activeChord = null;
  }

  push(match: ChordMatchResult | null): ChordMatchCandidate | null {
    const id = match && match.confident && match.best ? match.best.id : null;
    this.history.push(id);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    if (id === null) {
      const nullCount = this.history.filter((x) => x === null).length;
      if (nullCount >= this.minWins) {
        this.activeChord = null;
      }
      return this.activeChord;
    }

    const counts = new Map<string, number>();
    for (const item of this.history) {
      if (item !== null) {
        counts.set(item, (counts.get(item) ?? 0) + 1);
      }
    }

    const countForId = counts.get(id) ?? 0;
    if (countForId >= this.minWins && match?.best) {
      this.activeChord = match.best;
    }

    return this.activeChord;
  }
}

export type StrumPhase = 'idle' | 'collecting' | 'resolved';

export interface StrumEvent {
  phase: StrumPhase;
  evaluation: TargetEvaluationResult | null;
  averagedChroma: number[] | null;
  latencyMs: number;
}

/**
 * Onset-triggered strum analyzer:
 * Detects sharp RMS rise -> collects post-attack sustain frames -> delivers initial verdict
 * within <= 300ms and refines over the 1.2s strum window.
 */
export class StrumDetector {
  private prevRms = 0;
  private phase: StrumPhase = 'idle';
  private onsetTimestampMs = 0;
  private lastVerdictMs = 0;
  private frames: number[][] = [];
  private lastEvaluation: TargetEvaluationResult | null = null;

  reset(): void {
    this.prevRms = 0;
    this.phase = 'idle';
    this.onsetTimestampMs = 0;
    this.lastVerdictMs = 0;
    this.frames = [];
    this.lastEvaluation = null;
  }

  processFrame(
    nowMs: number,
    rms: number,
    chroma: number[] | null,
    targetRoot: PitchClass,
    targetQuality: Quality,
    voicing?: Voicing
  ): StrumEvent {
    const onsetThreshold = 0.015;
    const isSharpRise =
      rms > onsetThreshold &&
      (this.prevRms < 0.008 || rms > this.prevRms * 1.9) &&
      nowMs - this.lastVerdictMs > 450;

    if (this.phase === 'idle' && isSharpRise) {
      this.phase = 'collecting';
      this.onsetTimestampMs = nowMs;
      this.frames = [];
      this.lastEvaluation = null;
    }

    this.prevRms = rms;

    if (this.phase === 'collecting') {
      if (chroma) {
        this.frames.push(chroma);
      }
      const elapsed = nowMs - this.onsetTimestampMs;

      // Early fast response (<= 300ms) once we have at least 4 frames (~130-240ms)
      if (elapsed >= 220 && this.frames.length >= 3) {
        const avg = averageChromaFrames(this.frames);
        const evaluation = evaluateTargetChord(avg, targetRoot, targetQuality, voicing);
        this.lastEvaluation = evaluation;
        if (evaluation.success || elapsed >= 1200) {
          this.phase = 'resolved';
          this.lastVerdictMs = nowMs;
          return {
            phase: 'resolved',
            evaluation,
            averagedChroma: avg,
            latencyMs: Math.round(elapsed),
          };
        }
      } else if (elapsed >= 1200) {
        const avg = averageChromaFrames(this.frames);
        const evaluation = evaluateTargetChord(avg, targetRoot, targetQuality, voicing);
        this.phase = 'resolved';
        this.lastVerdictMs = nowMs;
        return {
          phase: 'resolved',
          evaluation,
          averagedChroma: avg,
          latencyMs: Math.round(elapsed),
        };
      }
    }

    if (this.phase === 'resolved' && nowMs - this.lastVerdictMs > 900) {
      this.phase = 'idle';
    }

    return {
      phase: this.phase,
      evaluation: this.lastEvaluation,
      averagedChroma: null,
      latencyMs: this.phase === 'collecting' ? Math.round(nowMs - this.onsetTimestampMs) : 0,
    };
  }
}
