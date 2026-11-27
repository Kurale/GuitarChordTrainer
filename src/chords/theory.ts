import type { NoteNotation, PitchClass, Quality, Voicing } from './types';

export const LATIN_NOTE_NAMES: readonly string[] = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
];

export const SOLFEGE_NOTE_NAMES: readonly string[] = [
  'До',
  'До#',
  'Ре',
  'Ре#',
  'Ми',
  'Фа',
  'Фа#',
  'Соль',
  'Соль#',
  'Ля',
  'Ля#',
  'Си',
];

export const QUALITY_INTERVALS: Record<Quality, readonly number[]> = {
  maj: [0, 4, 7],
  m: [0, 3, 7],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7],
  sus4: [0, 5, 7],
  dim: [0, 3, 6],
  aug: [0, 4, 8],
};

export const QUALITY_SUFFIX: Record<Quality, string> = {
  maj: '',
  m: 'm',
  '7': '7',
  maj7: 'maj7',
  m7: 'm7',
  sus2: 'sus2',
  sus4: 'sus4',
  dim: 'dim',
  aug: 'aug',
};

export interface StandardString {
  index: number; // 0 = low E6, 5 = high e1
  stringNumber: number; // 6 down to 1
  midi: number;
  labelLatin: string;
  labelSolfege: string;
}

/** Standard guitar tuning E2, A2, D3, G3, B3, E4 */
export const STANDARD_TUNING: readonly StandardString[] = [
  { index: 0, stringNumber: 6, midi: 40, labelLatin: 'E2', labelSolfege: 'Ми2' },
  { index: 1, stringNumber: 5, midi: 45, labelLatin: 'A2', labelSolfege: 'Ля2' },
  { index: 2, stringNumber: 4, midi: 50, labelLatin: 'D3', labelSolfege: 'Ре3' },
  { index: 3, stringNumber: 3, midi: 55, labelLatin: 'G3', labelSolfege: 'Соль3' },
  { index: 4, stringNumber: 2, midi: 59, labelLatin: 'B3', labelSolfege: 'Си3' },
  { index: 5, stringNumber: 1, midi: 64, labelLatin: 'E4', labelSolfege: 'Ми4' },
];

export function formatPitchClass(pc: number, notation: NoteNotation = 'latin'): string {
  const idx = ((pc % 12) + 12) % 12;
  return notation === 'solfege' ? SOLFEGE_NOTE_NAMES[idx] : LATIN_NOTE_NAMES[idx];
}

export function formatChordSymbol(
  root: PitchClass,
  quality: Quality,
  notation: NoteNotation = 'latin'
): string {
  const rootName = formatPitchClass(root, notation);
  return `${rootName}${QUALITY_SUFFIX[quality]}`;
}

export function midiToFreq(midi: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69) / 12);
}

export function freqToMidiFloat(freq: number, a4Hz = 440): number {
  return 69 + 12 * Math.log2(freq / a4Hz);
}

export interface DetectedNoteInfo {
  midi: number;
  pitchClass: PitchClass;
  octave: number;
  nameLatin: string;
  nameSolfege: string;
  targetFreq: number;
  cents: number;
  nearestString: {
    stringNumber: number;
    labelLatin: string;
    labelSolfege: string;
    targetFreq: number;
    centsFromString: number;
  };
}

export function freqToNoteInfo(freq: number, a4Hz = 440): DetectedNoteInfo {
  const midiFloat = freqToMidiFloat(freq, a4Hz);
  const midi = Math.round(midiFloat);
  const targetFreq = midiToFreq(midi, a4Hz);
  const cents = Math.round(1200 * Math.log2(freq / targetFreq));
  const pitchClass = (((midi % 12) + 12) % 12) as PitchClass;
  const octave = Math.floor(midi / 12) - 1;

  // Find nearest open guitar string
  let nearest = STANDARD_TUNING[0];
  let minAbsCents = Infinity;
  let signedCents = 0;

  for (const s of STANDARD_TUNING) {
    const sFreq = midiToFreq(s.midi, a4Hz);
    const diffCents = 1200 * Math.log2(freq / sFreq);
    if (Math.abs(diffCents) < minAbsCents) {
      minAbsCents = Math.abs(diffCents);
      nearest = s;
      signedCents = Math.round(diffCents);
    }
  }

  return {
    midi,
    pitchClass,
    octave,
    nameLatin: `${LATIN_NOTE_NAMES[pitchClass]}${octave}`,
    nameSolfege: `${SOLFEGE_NOTE_NAMES[pitchClass]}${octave}`,
    targetFreq,
    cents,
    nearestString: {
      stringNumber: nearest.stringNumber,
      labelLatin: nearest.labelLatin,
      labelSolfege: nearest.labelSolfege,
      targetFreq: midiToFreq(nearest.midi, a4Hz),
      centsFromString: signedCents,
    },
  };
}

export function getChordPitchClasses(root: PitchClass, quality: Quality): PitchClass[] {
  return QUALITY_INTERVALS[quality].map((interval) => ((root + interval) % 12) as PitchClass);
}

export function getChordNoteNames(
  root: PitchClass,
  quality: Quality,
  notation: NoteNotation = 'latin'
): string[] {
  return getChordPitchClasses(root, quality).map((pc) => formatPitchClass(pc, notation));
}

export function getVoicingFrequencies(voicing: Voicing, a4Hz = 440): number[] {
  const freqs: number[] = [];
  for (let i = 0; i < 6; i++) {
    const fret = voicing.frets[i];
    if (fret >= 0) {
      const midi = STANDARD_TUNING[i].midi + fret;
      freqs.push(midiToFreq(midi, a4Hz));
    }
  }
  return freqs;
}

/**
 * Find which guitar string (1..6) in a voicing is responsible for a given pitch class,
 * to provide concrete actionable feedback when a note is missing.
 */
export function findStringNumberForPitchClass(
  voicing: Voicing | undefined,
  pc: PitchClass
): number | null {
  if (!voicing) return null;
  for (let i = 5; i >= 0; i--) {
    const fret = voicing.frets[i];
    if (fret >= 0) {
      const stringPc = ((STANDARD_TUNING[i].midi + fret) % 12) as PitchClass;
      if (stringPc === pc) {
        return STANDARD_TUNING[i].stringNumber;
      }
    }
  }
  return null;
}
