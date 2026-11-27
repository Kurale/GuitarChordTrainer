import type { Chord, PitchClass, Quality, Voicing } from './types';

function v(
  frets: [number, number, number, number, number, number],
  fingers: [number, number, number, number, number, number],
  baseFret = 1,
  barres?: { fret: number; from: number; to: number }[]
): Voicing {
  return barres ? { frets, fingers, baseFret, barres } : { frets, fingers, baseFret };
}

/**
 * Curated guitar chord voicings (112 voicings across all 12 roots and 9 qualities).
 * Strings ordered [E6, A5, D4, G3, B2, e1].
 */
export const CHORDS: Chord[] = [
  // ================= C =================
  {
    id: 'C_maj',
    name: 'C',
    root: 0,
    quality: 'maj',
    voicings: [
      v([-1, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0], 1),
      v([-1, 3, 5, 5, 5, 3], [0, 1, 2, 3, 4, 1], 3, [{ fret: 3, from: 1, to: 5 }]),
      v([8, 10, 10, 9, 8, 8], [1, 3, 4, 2, 1, 1], 8, [{ fret: 8, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'C_m',
    name: 'Cm',
    root: 0,
    quality: 'm',
    voicings: [
      v([-1, 3, 5, 5, 4, 3], [0, 1, 3, 4, 2, 1], 3, [{ fret: 3, from: 1, to: 5 }]),
      v([8, 10, 10, 8, 8, 8], [1, 3, 4, 1, 1, 1], 8, [{ fret: 8, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'C_7',
    name: 'C7',
    root: 0,
    quality: '7',
    voicings: [
      v([-1, 3, 2, 3, 1, 0], [0, 3, 2, 4, 1, 0], 1),
      v([-1, 3, 5, 3, 5, 3], [0, 1, 3, 1, 4, 1], 3, [{ fret: 3, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'C_maj7',
    name: 'Cmaj7',
    root: 0,
    quality: 'maj7',
    voicings: [
      v([-1, 3, 2, 0, 0, 0], [0, 3, 2, 0, 0, 0], 1),
      v([-1, 3, 5, 4, 5, 3], [0, 1, 3, 2, 4, 1], 3, [{ fret: 3, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'C_m7',
    name: 'Cm7',
    root: 0,
    quality: 'm7',
    voicings: [
      v([-1, 3, 5, 3, 4, 3], [0, 1, 3, 1, 2, 1], 3, [{ fret: 3, from: 1, to: 5 }]),
      v([8, 10, 8, 8, 8, 8], [1, 3, 1, 1, 1, 1], 8, [{ fret: 8, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'C_sus2',
    name: 'Csus2',
    root: 0,
    quality: 'sus2',
    voicings: [
      v([-1, 3, 0, 0, 1, 3], [0, 2, 0, 0, 1, 4], 1),
      v([-1, 3, 5, 5, 3, 3], [0, 1, 3, 4, 1, 1], 3, [{ fret: 3, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'C_sus4',
    name: 'Csus4',
    root: 0,
    quality: 'sus4',
    voicings: [
      v([-1, 3, 3, 0, 1, 1], [0, 3, 4, 0, 1, 2], 1),
    ],
  },
  {
    id: 'C_dim',
    name: 'Cdim',
    root: 0,
    quality: 'dim',
    voicings: [
      v([-1, 3, 4, 5, 4, -1], [0, 1, 2, 4, 3, 0], 3),
    ],
  },
  {
    id: 'C_aug',
    name: 'Caug',
    root: 0,
    quality: 'aug',
    voicings: [
      v([-1, 3, 2, 1, 1, 0], [0, 4, 3, 1, 2, 0], 1),
    ],
  },

  // ================= C# / Db =================
  {
    id: 'C#_maj',
    name: 'C#',
    root: 1,
    quality: 'maj',
    voicings: [
      v([-1, 4, 6, 6, 6, 4], [0, 1, 2, 3, 4, 1], 4, [{ fret: 4, from: 1, to: 5 }]),
      v([-1, 4, 3, 1, 2, 1], [0, 4, 3, 1, 2, 1], 1, [{ fret: 1, from: 3, to: 5 }]),
    ],
  },
  {
    id: 'C#_m',
    name: 'C#m',
    root: 1,
    quality: 'm',
    voicings: [
      v([-1, 4, 6, 6, 5, 4], [0, 1, 3, 4, 2, 1], 4, [{ fret: 4, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'C#_7',
    name: 'C#7',
    root: 1,
    quality: '7',
    voicings: [
      v([-1, 4, 6, 4, 6, 4], [0, 1, 3, 1, 4, 1], 4, [{ fret: 4, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'C#_m7',
    name: 'C#m7',
    root: 1,
    quality: 'm7',
    voicings: [
      v([-1, 4, 6, 4, 5, 4], [0, 1, 3, 1, 2, 1], 4, [{ fret: 4, from: 1, to: 5 }]),
    ],
  },

  // ================= D =================
  {
    id: 'D_maj',
    name: 'D',
    root: 2,
    quality: 'maj',
    voicings: [
      v([-1, -1, 0, 2, 3, 2], [0, 0, 0, 1, 3, 2], 1),
      v([-1, 5, 7, 7, 7, 5], [0, 1, 2, 3, 4, 1], 5, [{ fret: 5, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'D_m',
    name: 'Dm',
    root: 2,
    quality: 'm',
    voicings: [
      v([-1, -1, 0, 2, 3, 1], [0, 0, 0, 2, 3, 1], 1),
      v([-1, 5, 7, 7, 6, 5], [0, 1, 3, 4, 2, 1], 5, [{ fret: 5, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'D_7',
    name: 'D7',
    root: 2,
    quality: '7',
    voicings: [
      v([-1, -1, 0, 2, 1, 2], [0, 0, 0, 2, 1, 3], 1),
      v([-1, 5, 7, 5, 7, 5], [0, 1, 3, 1, 4, 1], 5, [{ fret: 5, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'D_maj7',
    name: 'Dmaj7',
    root: 2,
    quality: 'maj7',
    voicings: [
      v([-1, -1, 0, 2, 2, 2], [0, 0, 0, 1, 1, 1], 1, [{ fret: 2, from: 3, to: 5 }]),
      v([-1, 5, 7, 6, 7, 5], [0, 1, 3, 2, 4, 1], 5, [{ fret: 5, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'D_m7',
    name: 'Dm7',
    root: 2,
    quality: 'm7',
    voicings: [
      v([-1, -1, 0, 2, 1, 1], [0, 0, 0, 2, 1, 1], 1, [{ fret: 1, from: 4, to: 5 }]),
      v([-1, 5, 7, 5, 6, 5], [0, 1, 3, 1, 2, 1], 5, [{ fret: 5, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'D_sus2',
    name: 'Dsus2',
    root: 2,
    quality: 'sus2',
    voicings: [
      v([-1, -1, 0, 2, 3, 0], [0, 0, 0, 1, 3, 0], 1),
    ],
  },
  {
    id: 'D_sus4',
    name: 'Dsus4',
    root: 2,
    quality: 'sus4',
    voicings: [
      v([-1, -1, 0, 2, 3, 3], [0, 0, 0, 1, 2, 3], 1),
    ],
  },
  {
    id: 'D_dim',
    name: 'Ddim',
    root: 2,
    quality: 'dim',
    voicings: [
      v([-1, -1, 0, 1, 3, 1], [0, 0, 0, 1, 3, 2], 1),
    ],
  },
  {
    id: 'D_aug',
    name: 'Daug',
    root: 2,
    quality: 'aug',
    voicings: [
      v([-1, -1, 0, 3, 3, 2], [0, 0, 0, 2, 3, 1], 1),
    ],
  },

  // ================= D# / Eb =================
  {
    id: 'D#_maj',
    name: 'D#',
    root: 3,
    quality: 'maj',
    voicings: [
      v([-1, 6, 8, 8, 8, 6], [0, 1, 2, 3, 4, 1], 6, [{ fret: 6, from: 1, to: 5 }]),
      v([-1, -1, 1, 3, 4, 3], [0, 0, 1, 2, 4, 3], 1),
    ],
  },
  {
    id: 'D#_m',
    name: 'D#m',
    root: 3,
    quality: 'm',
    voicings: [
      v([-1, 6, 8, 8, 7, 6], [0, 1, 3, 4, 2, 1], 6, [{ fret: 6, from: 1, to: 5 }]),
      v([-1, -1, 1, 3, 4, 2], [0, 0, 1, 3, 4, 2], 1),
    ],
  },
  {
    id: 'D#_7',
    name: 'D#7',
    root: 3,
    quality: '7',
    voicings: [
      v([-1, 6, 8, 6, 8, 6], [0, 1, 3, 1, 4, 1], 6, [{ fret: 6, from: 1, to: 5 }]),
    ],
  },

  // ================= E =================
  {
    id: 'E_maj',
    name: 'E',
    root: 4,
    quality: 'maj',
    voicings: [
      v([0, 2, 2, 1, 0, 0], [0, 2, 3, 1, 0, 0], 1),
      v([-1, 7, 9, 9, 9, 7], [0, 1, 2, 3, 4, 1], 7, [{ fret: 7, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'E_m',
    name: 'Em',
    root: 4,
    quality: 'm',
    voicings: [
      v([0, 2, 2, 0, 0, 0], [0, 2, 3, 0, 0, 0], 1),
      v([-1, 7, 9, 9, 8, 7], [0, 1, 3, 4, 2, 1], 7, [{ fret: 7, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'E_7',
    name: 'E7',
    root: 4,
    quality: '7',
    voicings: [
      v([0, 2, 0, 1, 0, 0], [0, 2, 0, 1, 0, 0], 1),
      v([0, 2, 2, 1, 3, 0], [0, 2, 3, 1, 4, 0], 1),
    ],
  },
  {
    id: 'E_maj7',
    name: 'Emaj7',
    root: 4,
    quality: 'maj7',
    voicings: [
      v([0, 2, 1, 1, 0, 0], [0, 3, 1, 2, 0, 0], 1),
    ],
  },
  {
    id: 'E_m7',
    name: 'Em7',
    root: 4,
    quality: 'm7',
    voicings: [
      v([0, 2, 0, 0, 0, 0], [0, 2, 0, 0, 0, 0], 1),
      v([0, 2, 2, 0, 3, 0], [0, 1, 2, 0, 4, 0], 1),
    ],
  },
  {
    id: 'E_sus2',
    name: 'Esus2',
    root: 4,
    quality: 'sus2',
    voicings: [
      v([0, 2, 4, 4, 0, 0], [0, 1, 3, 4, 0, 0], 1),
    ],
  },
  {
    id: 'E_sus4',
    name: 'Esus4',
    root: 4,
    quality: 'sus4',
    voicings: [
      v([0, 2, 2, 2, 0, 0], [0, 1, 2, 3, 0, 0], 1),
    ],
  },
  {
    id: 'E_dim',
    name: 'Edim',
    root: 4,
    quality: 'dim',
    voicings: [
      v([-1, -1, 2, 3, 5, 3], [0, 0, 1, 2, 4, 3], 2),
    ],
  },
  {
    id: 'E_aug',
    name: 'Eaug',
    root: 4,
    quality: 'aug',
    voicings: [
      v([0, 3, 2, 1, 1, 0], [0, 4, 3, 1, 2, 0], 1),
    ],
  },

  // ================= F =================
  {
    id: 'F_maj',
    name: 'F',
    root: 5,
    quality: 'maj',
    voicings: [
      v([1, 3, 3, 2, 1, 1], [1, 3, 4, 2, 1, 1], 1, [{ fret: 1, from: 0, to: 5 }]),
      v([-1, -1, 3, 2, 1, 1], [0, 0, 3, 2, 1, 1], 1, [{ fret: 1, from: 4, to: 5 }]),
      v([-1, 8, 10, 10, 10, 8], [0, 1, 2, 3, 4, 1], 8, [{ fret: 8, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'F_m',
    name: 'Fm',
    root: 5,
    quality: 'm',
    voicings: [
      v([1, 3, 3, 1, 1, 1], [1, 3, 4, 1, 1, 1], 1, [{ fret: 1, from: 0, to: 5 }]),
      v([-1, -1, 3, 1, 1, 1], [0, 0, 3, 1, 1, 1], 1, [{ fret: 1, from: 3, to: 5 }]),
    ],
  },
  {
    id: 'F_7',
    name: 'F7',
    root: 5,
    quality: '7',
    voicings: [
      v([1, 3, 1, 2, 1, 1], [1, 3, 1, 2, 1, 1], 1, [{ fret: 1, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'F_maj7',
    name: 'Fmaj7',
    root: 5,
    quality: 'maj7',
    voicings: [
      v([-1, -1, 3, 2, 1, 0], [0, 0, 3, 2, 1, 0], 1),
      v([1, 3, 2, 2, 1, 0], [1, 4, 2, 3, 1, 0], 1),
    ],
  },
  {
    id: 'F_m7',
    name: 'Fm7',
    root: 5,
    quality: 'm7',
    voicings: [
      v([1, 3, 1, 1, 1, 1], [1, 3, 1, 1, 1, 1], 1, [{ fret: 1, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'F_sus2',
    name: 'Fsus2',
    root: 5,
    quality: 'sus2',
    voicings: [
      v([-1, -1, 3, 0, 1, 1], [0, 0, 3, 0, 1, 2], 1),
    ],
  },
  {
    id: 'F_sus4',
    name: 'Fsus4',
    root: 5,
    quality: 'sus4',
    voicings: [
      v([1, 3, 3, 3, 1, 1], [1, 2, 3, 4, 1, 1], 1, [{ fret: 1, from: 0, to: 5 }]),
    ],
  },

  // ================= F# / Gb =================
  {
    id: 'F#_maj',
    name: 'F#',
    root: 6,
    quality: 'maj',
    voicings: [
      v([2, 4, 4, 3, 2, 2], [1, 3, 4, 2, 1, 1], 2, [{ fret: 2, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'F#_m',
    name: 'F#m',
    root: 6,
    quality: 'm',
    voicings: [
      v([2, 4, 4, 2, 2, 2], [1, 3, 4, 1, 1, 1], 2, [{ fret: 2, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'F#_7',
    name: 'F#7',
    root: 6,
    quality: '7',
    voicings: [
      v([2, 4, 2, 3, 2, 2], [1, 3, 1, 2, 1, 1], 2, [{ fret: 2, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'F#_m7',
    name: 'F#m7',
    root: 6,
    quality: 'm7',
    voicings: [
      v([2, 4, 2, 2, 2, 2], [1, 3, 1, 1, 1, 1], 2, [{ fret: 2, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'F#_dim',
    name: 'F#dim',
    root: 6,
    quality: 'dim',
    voicings: [
      v([2, 3, 4, 2, -1, -1], [1, 2, 4, 1, 0, 0], 2),
    ],
  },

  // ================= G =================
  {
    id: 'G_maj',
    name: 'G',
    root: 7,
    quality: 'maj',
    voicings: [
      v([3, 2, 0, 0, 0, 3], [2, 1, 0, 0, 0, 3], 1),
      v([3, 2, 0, 0, 3, 3], [2, 1, 0, 0, 3, 4], 1),
      v([3, 5, 5, 4, 3, 3], [1, 3, 4, 2, 1, 1], 3, [{ fret: 3, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G_m',
    name: 'Gm',
    root: 7,
    quality: 'm',
    voicings: [
      v([3, 5, 5, 3, 3, 3], [1, 3, 4, 1, 1, 1], 3, [{ fret: 3, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G_7',
    name: 'G7',
    root: 7,
    quality: '7',
    voicings: [
      v([3, 2, 0, 0, 0, 1], [3, 2, 0, 0, 0, 1], 1),
      v([3, 5, 3, 4, 3, 3], [1, 3, 1, 2, 1, 1], 3, [{ fret: 3, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G_maj7',
    name: 'Gmaj7',
    root: 7,
    quality: 'maj7',
    voicings: [
      v([3, 2, 0, 0, 0, 2], [2, 1, 0, 0, 0, 3], 1),
      v([3, -1, 4, 4, 3, -1], [1, 0, 3, 4, 2, 0], 3),
    ],
  },
  {
    id: 'G_m7',
    name: 'Gm7',
    root: 7,
    quality: 'm7',
    voicings: [
      v([3, 5, 3, 3, 3, 3], [1, 3, 1, 1, 1, 1], 3, [{ fret: 3, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G_sus2',
    name: 'Gsus2',
    root: 7,
    quality: 'sus2',
    voicings: [
      v([3, 0, 0, 0, 3, 3], [1, 0, 0, 0, 3, 4], 1),
    ],
  },
  {
    id: 'G_sus4',
    name: 'Gsus4',
    root: 7,
    quality: 'sus4',
    voicings: [
      v([3, 3, 0, 0, 1, 3], [2, 3, 0, 0, 1, 4], 1),
    ],
  },
  {
    id: 'G_aug',
    name: 'Gaug',
    root: 7,
    quality: 'aug',
    voicings: [
      v([3, 2, 1, 0, 0, 3], [3, 2, 1, 0, 0, 4], 1),
    ],
  },

  // ================= G# / Ab =================
  {
    id: 'G#_maj',
    name: 'G#',
    root: 8,
    quality: 'maj',
    voicings: [
      v([4, 6, 6, 5, 4, 4], [1, 3, 4, 2, 1, 1], 4, [{ fret: 4, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G#_m',
    name: 'G#m',
    root: 8,
    quality: 'm',
    voicings: [
      v([4, 6, 6, 4, 4, 4], [1, 3, 4, 1, 1, 1], 4, [{ fret: 4, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G#_7',
    name: 'G#7',
    root: 8,
    quality: '7',
    voicings: [
      v([4, 6, 4, 5, 4, 4], [1, 3, 1, 2, 1, 1], 4, [{ fret: 4, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'G#_m7',
    name: 'G#m7',
    root: 8,
    quality: 'm7',
    voicings: [
      v([4, 6, 4, 4, 4, 4], [1, 3, 1, 1, 1, 1], 4, [{ fret: 4, from: 0, to: 5 }]),
    ],
  },

  // ================= A =================
  {
    id: 'A_maj',
    name: 'A',
    root: 9,
    quality: 'maj',
    voicings: [
      v([-1, 0, 2, 2, 2, 0], [0, 0, 1, 2, 3, 0], 1),
      v([5, 7, 7, 6, 5, 5], [1, 3, 4, 2, 1, 1], 5, [{ fret: 5, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'A_m',
    name: 'Am',
    root: 9,
    quality: 'm',
    voicings: [
      v([-1, 0, 2, 2, 1, 0], [0, 0, 2, 3, 1, 0], 1),
      v([5, 7, 7, 5, 5, 5], [1, 3, 4, 1, 1, 1], 5, [{ fret: 5, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'A_7',
    name: 'A7',
    root: 9,
    quality: '7',
    voicings: [
      v([-1, 0, 2, 0, 2, 0], [0, 0, 2, 0, 3, 0], 1),
      v([5, 7, 5, 6, 5, 5], [1, 3, 1, 2, 1, 1], 5, [{ fret: 5, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'A_maj7',
    name: 'Amaj7',
    root: 9,
    quality: 'maj7',
    voicings: [
      v([-1, 0, 2, 1, 2, 0], [0, 0, 2, 1, 3, 0], 1),
    ],
  },
  {
    id: 'A_m7',
    name: 'Am7',
    root: 9,
    quality: 'm7',
    voicings: [
      v([-1, 0, 2, 0, 1, 0], [0, 0, 2, 0, 1, 0], 1),
      v([5, 7, 5, 5, 5, 5], [1, 3, 1, 1, 1, 1], 5, [{ fret: 5, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'A_sus2',
    name: 'Asus2',
    root: 9,
    quality: 'sus2',
    voicings: [
      v([-1, 0, 2, 2, 0, 0], [0, 0, 1, 2, 0, 0], 1),
    ],
  },
  {
    id: 'A_sus4',
    name: 'Asus4',
    root: 9,
    quality: 'sus4',
    voicings: [
      v([-1, 0, 2, 2, 3, 0], [0, 0, 1, 2, 3, 0], 1),
    ],
  },
  {
    id: 'A_dim',
    name: 'Adim',
    root: 9,
    quality: 'dim',
    voicings: [
      v([-1, 0, 1, 2, 1, -1], [0, 0, 1, 3, 2, 0], 1),
    ],
  },
  {
    id: 'A_aug',
    name: 'Aaug',
    root: 9,
    quality: 'aug',
    voicings: [
      v([-1, 0, 3, 2, 2, 1], [0, 0, 4, 2, 3, 1], 1),
    ],
  },

  // ================= A# / Bb =================
  {
    id: 'A#_maj',
    name: 'Bb',
    root: 10,
    quality: 'maj',
    voicings: [
      v([-1, 1, 3, 3, 3, 1], [0, 1, 2, 3, 4, 1], 1, [{ fret: 1, from: 1, to: 5 }]),
      v([6, 8, 8, 7, 6, 6], [1, 3, 4, 2, 1, 1], 6, [{ fret: 6, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'A#_m',
    name: 'Bbm',
    root: 10,
    quality: 'm',
    voicings: [
      v([-1, 1, 3, 3, 2, 1], [0, 1, 3, 4, 2, 1], 1, [{ fret: 1, from: 1, to: 5 }]),
      v([6, 8, 8, 6, 6, 6], [1, 3, 4, 1, 1, 1], 6, [{ fret: 6, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'A#_7',
    name: 'Bb7',
    root: 10,
    quality: '7',
    voicings: [
      v([-1, 1, 3, 1, 3, 1], [0, 1, 3, 1, 4, 1], 1, [{ fret: 1, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'A#_maj7',
    name: 'Bbmaj7',
    root: 10,
    quality: 'maj7',
    voicings: [
      v([-1, 1, 3, 2, 3, 1], [0, 1, 3, 2, 4, 1], 1, [{ fret: 1, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'A#_m7',
    name: 'Bbm7',
    root: 10,
    quality: 'm7',
    voicings: [
      v([-1, 1, 3, 1, 2, 1], [0, 1, 3, 1, 2, 1], 1, [{ fret: 1, from: 1, to: 5 }]),
    ],
  },

  // ================= B =================
  {
    id: 'B_maj',
    name: 'B',
    root: 11,
    quality: 'maj',
    voicings: [
      v([-1, 2, 4, 4, 4, 2], [0, 1, 2, 3, 4, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
      v([7, 9, 9, 8, 7, 7], [1, 3, 4, 2, 1, 1], 7, [{ fret: 7, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'B_m',
    name: 'Bm',
    root: 11,
    quality: 'm',
    voicings: [
      v([-1, 2, 4, 4, 3, 2], [0, 1, 3, 4, 2, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
      v([7, 9, 9, 7, 7, 7], [1, 3, 4, 1, 1, 1], 7, [{ fret: 7, from: 0, to: 5 }]),
    ],
  },
  {
    id: 'B_7',
    name: 'B7',
    root: 11,
    quality: '7',
    voicings: [
      v([-1, 2, 1, 2, 0, 2], [0, 2, 1, 3, 0, 4], 1),
      v([-1, 2, 4, 2, 4, 2], [0, 1, 3, 1, 4, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'B_maj7',
    name: 'Bmaj7',
    root: 11,
    quality: 'maj7',
    voicings: [
      v([-1, 2, 4, 3, 4, 2], [0, 1, 3, 2, 4, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'B_m7',
    name: 'Bm7',
    root: 11,
    quality: 'm7',
    voicings: [
      v([-1, 2, 4, 2, 3, 2], [0, 1, 3, 1, 2, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
      v([-1, 2, 0, 2, 0, 2], [0, 1, 0, 2, 0, 3], 1),
    ],
  },
  {
    id: 'B_sus2',
    name: 'Bsus2',
    root: 11,
    quality: 'sus2',
    voicings: [
      v([-1, 2, 4, 4, 2, 2], [0, 1, 3, 4, 1, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'B_sus4',
    name: 'Bsus4',
    root: 11,
    quality: 'sus4',
    voicings: [
      v([-1, 2, 4, 4, 5, 2], [0, 1, 2, 3, 4, 1], 2, [{ fret: 2, from: 1, to: 5 }]),
    ],
  },
  {
    id: 'B_dim',
    name: 'Bdim',
    root: 11,
    quality: 'dim',
    voicings: [
      v([-1, 2, 3, 4, 3, -1], [0, 1, 2, 4, 3, 0], 2),
    ],
  },
  {
    id: 'B_aug',
    name: 'Baug',
    root: 11,
    quality: 'aug',
    voicings: [
      v([-1, 2, 1, 0, 0, 3], [0, 2, 1, 0, 0, 4], 1),
    ],
  },
];

export const BASIC_8_IDS: string[] = [
  'C_maj',
  'G_maj',
  'D_maj',
  'A_maj',
  'E_maj',
  'A_m',
  'E_m',
  'D_m',
];

export function getChordById(id: string): Chord | undefined {
  return CHORDS.find((c) => c.id === id);
}

export function findChordByRootQuality(root: PitchClass, quality: Quality): Chord | undefined {
  return CHORDS.find((c) => c.root === root && c.quality === quality);
}

export function getTotalVoicingCount(): number {
  return CHORDS.reduce((sum, c) => sum + c.voicings.length, 0);
}
