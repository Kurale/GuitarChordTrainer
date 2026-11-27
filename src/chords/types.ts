export type Quality =
  | 'maj'
  | 'm'
  | '7'
  | 'maj7'
  | 'm7'
  | 'sus2'
  | 'sus4'
  | 'dim'
  | 'aug';

export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

export type NoteNotation = 'latin' | 'solfege';

export interface Barre {
  fret: number;
  /** 0-indexed string from low E (0) to high e (5) */
  from: number;
  /** 0-indexed string from low E (0) to high e (5) */
  to: number;
}

export interface Voicing {
  /** 6 strings from low E (index 0) to high e (index 5): -1 muted, 0 open, >0 fret number */
  frets: [number, number, number, number, number, number];
  /** Finger numbers 0..4 (0 = open/muted, 1 = index, 2 = middle, 3 = ring, 4 = pinky) */
  fingers: [number, number, number, number, number, number];
  barres?: Barre[];
  /** Starting fret shown at top of diagram (1 for open chords, >1 for higher positions) */
  baseFret: number;
}

export interface Chord {
  id: string;
  name: string;
  root: PitchClass;
  quality: Quality;
  voicings: Voicing[];
}

export type ChordId = string;
