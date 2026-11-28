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
  pitchClasses: PitchClass[];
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
      const pitchClasses: PitchClass[] = [];
      for (const interval of intervals) {
        const pc = ((root + interval) % 12) as PitchClass;
        vec[pc] = 1;
        pitchClasses.push(pc);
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
        pitchClasses,
        vector: vec,
      });
    }
  }
  return templates;
}

const CHORD_TEMPLATES = buildTemplates();

function scoreTemplate(chroma: readonly number[], chromaNorm: number, tpl: ChordTemplate): number {
  let dot = 0;
  let missingCount = 0;
  let minPcEnergy = Infinity;
  for (let i = 0; i < 12; i++) {
    dot += (chroma[i] ?? 0) * tpl.vector[i];
  }
  for (const pc of tpl.pitchClasses) {
    const val = chroma[pc] ?? 0;
    if (val < minPcEnergy) minPcEnergy = val;
    if (val < 0.18) {
      missingCount++;
    }
  }
  // Slight parsimony guard so 4-note extensions (maj7/m7/7) don't beat 3-note triads
  // on weak harmonic overtones of the 3rd/5th.
  const extensionGuard = tpl.pitchClasses.length === 4 && minPcEnergy < 0.55 ? 0.04 : 0;
  return dot / chromaNorm - missingCount * 0.06 - extensionGuard;
}

/**
 * Cosine similarity matching against all 12 roots × 9 qualities.
 * Requires top-1 - top-2 >= marginThreshold and at least 3 active pitch classes for a confident verdict.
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
    if (val >= 0.2) activeNotes++;
  }

  if (chromaNormSq <= 1e-8) {
    return { confident: false, best: null, top3: [], margin: 0 };
  }

  const chromaNorm = Math.sqrt(chromaNormSq);
  const candidates: ChordMatchCandidate[] = [];

  for (const tpl of CHORD_TEMPLATES) {
    const score = scoreTemplate(chroma, chromaNorm, tpl);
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
    best.score >= 0.62 &&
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
 * Evaluate whether a chroma frame (or averaged strum chroma) matches the expected target chord.
 * Calibrated for real guitar acoustics where doubled bass strings are louder than single-string 3rds
 * and 3rd/5th overtones leak weak extension notes (e.g. B or G# inside an A major strum).
 */
export function evaluateTargetChord(
  chroma: readonly number[],
  targetRoot: PitchClass,
  targetQuality: Quality,
  voicing?: Voicing
): TargetEvaluationResult {
  const expectedPcs = getChordPitchClasses(targetRoot, targetQuality);
  const missingPitchClasses = expectedPcs.filter((pc) => (chroma[pc] ?? 0) < 0.24);

  let chromaNormSq = 0;
  let inChordEnergy = 0;
  let maxOutOfChord = 0;
  let outOfChordStrongCount = 0;

  for (let i = 0; i < 12; i++) {
    const v = chroma[i] ?? 0;
    chromaNormSq += v * v;
    if (expectedPcs.includes(i as PitchClass)) {
      inChordEnergy += v * v;
    } else {
      if (v > maxOutOfChord) maxOutOfChord = v;
      if (v >= 0.32) outOfChordStrongCount++;
    }
  }

  const chromaNorm = Math.sqrt(Math.max(1e-8, chromaNormSq));
  const inChordRatio = chromaNormSq > 1e-8 ? inChordEnergy / chromaNormSq : 0;

  const targetTpl = CHORD_TEMPLATES.find(
    (tpl) => tpl.root === targetRoot && tpl.quality === targetQuality
  );
  const targetScore = targetTpl ? scoreTemplate(chroma, chromaNorm, targetTpl) : 0;

  const match = matchChord(chroma, 0.03);
  const topMatch = match.best;

  // Guard against major/minor confusion (e.g. Am played when A is expected)
  let conflictingThird = false;
  if (targetQuality === 'maj') {
    const minor3 = ((targetRoot + 3) % 12) as PitchClass;
    const major3 = ((targetRoot + 4) % 12) as PitchClass;
    if ((chroma[minor3] ?? 0) > 0.3 && (chroma[minor3] ?? 0) > (chroma[major3] ?? 0) * 1.1) {
      conflictingThird = true;
    }
  } else if (targetQuality === 'm') {
    const minor3 = ((targetRoot + 3) % 12) as PitchClass;
    const major3 = ((targetRoot + 4) % 12) as PitchClass;
    if ((chroma[major3] ?? 0) > 0.3 && (chroma[major3] ?? 0) > (chroma[minor3] ?? 0) * 1.1) {
      conflictingThird = true;
    }
  }

  const topIsTarget =
    topMatch !== null &&
    topMatch.root === targetRoot &&
    topMatch.quality === targetQuality;

  let isAllowedSuperset = false;
  if (topMatch && !topIsTarget) {
    const topPcs = getChordPitchClasses(topMatch.root, topMatch.quality);
    const containsAllExpected = expectedPcs.every((pc) => topPcs.includes(pc));
    if (containsAllExpected) {
      const extraPcs = topPcs.filter((pc) => !expectedPcs.includes(pc));
      const maxExtraEnergy = extraPcs.reduce<number>(
        (m, pc) => Math.max(m, chroma[pc] ?? 0),
        0
      );
      if (maxExtraEnergy < 0.58) {
        isAllowedSuperset = true;
      }
    }
  }

  // Require both target alignment and low out-of-chord contamination so open-string
  // strums (E-A-D-G-B) cannot satisfy subsets like G, Em, or Em7.
  const spectralPurityOk =
    inChordRatio >= 0.68 && maxOutOfChord < 0.58 && outOfChordStrongCount <= 1;

  const scoreCompetitive =
    targetScore >= 0.74 &&
    (topIsTarget ||
      isAllowedSuperset ||
      (topMatch !== null && topMatch.score - targetScore <= 0.04));

  if (
    missingPitchClasses.length === 0 &&
    !conflictingThird &&
    spectralPurityOk &&
    scoreCompetitive
  ) {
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
 * Onset-triggered strum analyzer with sustained-ring fallback:
 * Detects short-window RMS rise -> skips initial pick transient (~110ms) -> evaluates
 * sliding sustain chroma from 230ms up to 1350ms, and also accepts 6 consecutive clean
 * sustain frames (~200ms) for gentle/soft strums.
 */
export class StrumDetector {
  private prevRms = 0;
  private phase: StrumPhase = 'idle';
  private onsetTimestampMs = 0;
  private lastVerdictMs = -10000;
  private peakRms = 0;
  private sustainFrames: number[][] = [];
  private allFrames: number[][] = [];
  private sustainedMatchStreak = 0;
  private lastEvaluation: TargetEvaluationResult | null = null;

  reset(): void {
    this.prevRms = 0;
    this.phase = 'idle';
    this.onsetTimestampMs = 0;
    this.lastVerdictMs = -10000;
    this.peakRms = 0;
    this.sustainFrames = [];
    this.allFrames = [];
    this.sustainedMatchStreak = 0;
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
    const onsetThreshold = 0.012;
    const isSharpRise =
      rms >= onsetThreshold &&
      (this.prevRms < 0.007 || rms > this.prevRms * 1.6) &&
      nowMs - this.lastVerdictMs > 350;

    if (this.phase === 'resolved' && nowMs - this.lastVerdictMs > 550) {
      this.phase = 'idle';
    }

    if ((this.phase === 'idle' || this.phase === 'resolved') && isSharpRise) {
      this.phase = 'collecting';
      this.onsetTimestampMs = nowMs;
      this.peakRms = rms;
      this.sustainFrames = [];
      this.allFrames = [];
      this.sustainedMatchStreak = 0;
      this.lastEvaluation = null;
    }

    this.prevRms = rms;

    // Gentle/soft strum fallback: requires 6 consecutive clean frames (~200ms) after cooldown
    if (this.phase === 'idle') {
      if (rms >= 0.012 && chroma && nowMs - this.lastVerdictMs > 600) {
        const evalRes = evaluateTargetChord(chroma, targetRoot, targetQuality, voicing);
        if (evalRes.success) {
          this.sustainedMatchStreak += 1;
          if (this.sustainedMatchStreak >= 6) {
            this.phase = 'resolved';
            this.lastVerdictMs = nowMs;
            this.sustainedMatchStreak = 0;
            this.lastEvaluation = evalRes;
            return {
              phase: 'resolved',
              evaluation: evalRes,
              averagedChroma: chroma,
              latencyMs: 200,
            };
          }
        } else {
          this.sustainedMatchStreak = 0;
        }
      } else {
        this.sustainedMatchStreak = 0;
      }
    }

    if (this.phase === 'collecting') {
      if (rms > this.peakRms) this.peakRms = rms;
      const elapsed = nowMs - this.onsetTimestampMs;

      if (chroma) {
        this.allFrames.push(chroma);
        // Skip first 110ms of pick sweep / attack transient so bass-first frames don't dilute 3rds
        if (elapsed >= 110) {
          this.sustainFrames.push(chroma);
          if (this.sustainFrames.length > 10) {
            this.sustainFrames.shift();
          }
        }
      }

      const activeSet = this.sustainFrames.length >= 2 ? this.sustainFrames : this.allFrames;

      if (elapsed >= 230 && activeSet.length >= 2) {
        const avg = averageChromaFrames(activeSet);
        const evaluation = evaluateTargetChord(avg, targetRoot, targetQuality, voicing);
        this.lastEvaluation = evaluation;

        if (evaluation.success) {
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

      if (elapsed >= 1350) {
        // Ignore tiny accidental clicks/bumps that decayed immediately instead of counting a wrong attempt
        if (this.peakRms < 0.014 && this.sustainFrames.length < 3) {
          this.phase = 'idle';
          this.sustainedMatchStreak = 0;
          this.lastEvaluation = null;
          return {
            phase: 'idle',
            evaluation: null,
            averagedChroma: null,
            latencyMs: 0,
          };
        }

        const avg = averageChromaFrames(activeSet.length > 0 ? activeSet : this.allFrames);
        const evaluation = evaluateTargetChord(avg, targetRoot, targetQuality, voicing);
        this.phase = 'resolved';
        this.lastVerdictMs = nowMs;
        this.sustainedMatchStreak = 0;
        this.lastEvaluation = evaluation;
        return {
          phase: 'resolved',
          evaluation,
          averagedChroma: avg,
          latencyMs: Math.round(elapsed),
        };
      }
    }

    return {
      phase: this.phase,
      evaluation: this.lastEvaluation,
      averagedChroma: null,
      latencyMs: this.phase === 'collecting' ? Math.round(nowMs - this.onsetTimestampMs) : 0,
    };
  }
}
