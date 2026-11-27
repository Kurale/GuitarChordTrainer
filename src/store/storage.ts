import type { TimeSignature } from '../audio/Synth';
import type { ChordId, NoteNotation } from '../chords/types';
import { BASIC_8_IDS } from '../chords/voicings';
import type { Language } from '../i18n/translations';

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'chordlab_state_v1';

export type ThemeMode = 'dark' | 'light';

export interface ChordStat {
  attempts: number;
  successes: number;
  lastPracticedAt: string;
}

export interface PersistedSettings {
  theme: ThemeMode;
  language: Language;
  notation: NoteNotation;
  leftHanded: boolean;
  a4Hz: number;
  onboardingCompleted: boolean;
  checkMode: 'strum' | 'self';
}

export interface PersistedProgress {
  streakDays: number;
  lastPracticeDate: string | null; // YYYY-MM-DD
  dailyPracticeSeconds: Record<string, number>;
  chordStats: Record<ChordId, ChordStat>;
  completedLessons: number[];
  transitionBestMs: Record<string, number>;
}

export interface PersistedMetronome {
  bpm: number;
  timeSignature: TimeSignature;
  soundEnabled: boolean;
  silentVisualMode: boolean;
}

export interface PersistedState {
  schemaVersion: number;
  settings: PersistedSettings;
  progress: PersistedProgress;
  metronome: PersistedMetronome;
  favorites: ChordId[];
  customPool: ChordId[];
}

export function getDefaultPersistedState(): PersistedState {
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      theme: 'dark',
      language: 'ru',
      notation: 'latin',
      leftHanded: false,
      a4Hz: 440,
      onboardingCompleted: false,
      checkMode: 'strum',
    },
    progress: {
      streakDays: 0,
      lastPracticeDate: null,
      dailyPracticeSeconds: {},
      chordStats: {},
      completedLessons: [],
      transitionBestMs: {},
    },
    metronome: {
      bpm: 80,
      timeSignature: '4/4',
      soundEnabled: true,
      silentVisualMode: false,
    },
    favorites: ['C_maj', 'G_maj', 'A_m', 'E_m'],
    customPool: [...BASIC_8_IDS],
  };
}

export function migratePersistedState(raw: unknown): PersistedState {
  const defaults = getDefaultPersistedState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }

  const obj = raw as Record<string, unknown>;
  const settingsRaw = (obj.settings as Record<string, unknown>) ?? {};
  const progressRaw = (obj.progress as Record<string, unknown>) ?? {};
  const metronomeRaw = (obj.metronome as Record<string, unknown>) ?? {};

  const theme: ThemeMode = settingsRaw.theme === 'light' ? 'light' : 'dark';
  const language: Language = settingsRaw.language === 'en' ? 'en' : 'ru';
  const notation: NoteNotation = settingsRaw.notation === 'solfege' ? 'solfege' : 'latin';
  const a4Num = typeof settingsRaw.a4Hz === 'number' ? settingsRaw.a4Hz : 440;

  const bpmNum = typeof metronomeRaw.bpm === 'number' ? metronomeRaw.bpm : 80;
  const sigRaw = metronomeRaw.timeSignature;
  const timeSignature: TimeSignature =
    sigRaw === '2/4' || sigRaw === '3/4' || sigRaw === '4/4' || sigRaw === '6/8' ? sigRaw : '4/4';

  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      theme,
      language,
      notation,
      leftHanded: Boolean(settingsRaw.leftHanded),
      a4Hz: Math.max(415, Math.min(465, Math.round(a4Num))),
      onboardingCompleted: Boolean(settingsRaw.onboardingCompleted),
      checkMode: settingsRaw.checkMode === 'self' ? 'self' : 'strum',
    },
    progress: {
      streakDays: typeof progressRaw.streakDays === 'number' ? Math.max(0, progressRaw.streakDays) : 0,
      lastPracticeDate:
        typeof progressRaw.lastPracticeDate === 'string' ? progressRaw.lastPracticeDate : null,
      dailyPracticeSeconds:
        progressRaw.dailyPracticeSeconds && typeof progressRaw.dailyPracticeSeconds === 'object'
          ? (progressRaw.dailyPracticeSeconds as Record<string, number>)
          : {},
      chordStats:
        progressRaw.chordStats && typeof progressRaw.chordStats === 'object'
          ? (progressRaw.chordStats as Record<ChordId, ChordStat>)
          : {},
      completedLessons: Array.isArray(progressRaw.completedLessons)
        ? (progressRaw.completedLessons as number[]).filter((n) => typeof n === 'number')
        : [],
      transitionBestMs:
        progressRaw.transitionBestMs && typeof progressRaw.transitionBestMs === 'object'
          ? (progressRaw.transitionBestMs as Record<string, number>)
          : {},
    },
    metronome: {
      bpm: Math.max(20, Math.min(240, Math.round(bpmNum))),
      timeSignature,
      soundEnabled:
        typeof metronomeRaw.soundEnabled === 'boolean' ? metronomeRaw.soundEnabled : true,
      silentVisualMode: Boolean(metronomeRaw.silentVisualMode),
    },
    favorites: Array.isArray(obj.favorites)
      ? (obj.favorites as string[]).filter((s) => typeof s === 'string')
      : defaults.favorites,
    customPool:
      Array.isArray(obj.customPool) && obj.customPool.length > 0
        ? (obj.customPool as string[]).filter((s) => typeof s === 'string')
        : defaults.customPool,
  };
}

export function loadPersistedState(): PersistedState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return getDefaultPersistedState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultPersistedState();
    return migratePersistedState(JSON.parse(raw));
  } catch {
    return getDefaultPersistedState();
  }
}

export function savePersistedState(state: PersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function exportStateJson(state: PersistedState): string {
  return JSON.stringify(state, null, 2);
}

export function importStateJson(json: string): PersistedState | null {
  try {
    const parsed = JSON.parse(json) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    const obj = parsed as Record<string, unknown>;
    if (!('schemaVersion' in obj) && !('progress' in obj) && !('settings' in obj)) {
      return null;
    }
    return migratePersistedState(parsed);
  } catch {
    return null;
  }
}
