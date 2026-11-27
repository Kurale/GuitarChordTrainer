import { create } from 'zustand';
import type { TimeSignature } from '../audio/Synth';
import type { ChordId, NoteNotation } from '../chords/types';
import { BASIC_8_IDS } from '../chords/voicings';
import type { Language } from '../i18n/translations';
import {
  exportStateJson,
  getDefaultPersistedState,
  importStateJson,
  loadPersistedState,
  savePersistedState,
  SCHEMA_VERSION,
  type PersistedMetronome,
  type PersistedProgress,
  type PersistedSettings,
  type PersistedState,
  type ThemeMode,
} from './storage';

export type CheckMode = 'strum' | 'self';

export interface ActiveLessonSession {
  lessonId: number;
  requiredSuccesses: number;
  totalAttemptsTarget: number;
  mode: 'single' | 'transition';
  progression?: ChordId[];
  bpm?: number;
}

export interface TrainerSessionConfig {
  pool: ChordId[];
  timerSeconds: 0 | 15 | 30 | 60;
  hideDiagram: boolean;
  checkMode: CheckMode;
  activeLesson: ActiveLessonSession | null;
}

interface AppStoreState {
  settings: PersistedSettings;
  progress: PersistedProgress;
  metronome: PersistedMetronome;
  favorites: ChordId[];
  customPool: ChordId[];
  trainerSession: TrainerSessionConfig;

  setTheme: (theme: ThemeMode) => void;
  setLanguage: (lang: Language) => void;
  setNotation: (notation: NoteNotation) => void;
  setLeftHanded: (leftHanded: boolean) => void;
  setA4Hz: (a4Hz: number) => void;
  completeOnboarding: () => void;

  toggleFavorite: (chordId: ChordId) => void;
  setCustomPool: (pool: ChordId[]) => void;

  setMetronomeBpm: (bpm: number) => void;
  setMetronomeSignature: (sig: TimeSignature) => void;
  setMetronomeSound: (enabled: boolean) => void;
  setMetronomeSilentVisual: (silent: boolean) => void;

  setTrainerPool: (pool: ChordId[]) => void;
  setTrainerTimer: (seconds: 0 | 15 | 30 | 60) => void;
  setTrainerHideDiagram: (hide: boolean) => void;
  setTrainerCheckMode: (mode: CheckMode) => void;
  startLessonPractice: (lesson: ActiveLessonSession, pool: ChordId[]) => void;
  clearLessonPractice: () => void;

  recordChordAttempt: (chordId: ChordId, success: boolean, durationSec?: number) => void;
  addPracticeTime: (seconds: number) => void;
  completeLesson: (lessonId: number) => void;
  recordTransitionBest: (key: string, avgMs: number) => void;

  exportJson: () => string;
  importJson: (json: string) => boolean;
  resetAllProgress: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayIso(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function syncThemeClass(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

function persistSnapshot(state: AppStoreState): void {
  const payload: PersistedState = {
    schemaVersion: SCHEMA_VERSION,
    settings: state.settings,
    progress: state.progress,
    metronome: state.metronome,
    favorites: state.favorites,
    customPool: state.customPool,
  };
  savePersistedState(payload);
}

const initial = loadPersistedState();
syncThemeClass(initial.settings.theme);

export const useAppStore = create<AppStoreState>((set, get) => ({
  settings: initial.settings,
  progress: initial.progress,
  metronome: initial.metronome,
  favorites: initial.favorites,
  customPool: initial.customPool,
  trainerSession: {
    pool: [...BASIC_8_IDS],
    timerSeconds: 0,
    hideDiagram: false,
    checkMode: initial.settings.checkMode,
    activeLesson: null,
  },

  setTheme: (theme) => {
    syncThemeClass(theme);
    set((s) => {
      const next = { ...s, settings: { ...s.settings, theme } };
      persistSnapshot(next);
      return next;
    });
  },

  setLanguage: (language) => {
    set((s) => {
      const next = { ...s, settings: { ...s.settings, language } };
      persistSnapshot(next);
      return next;
    });
  },

  setNotation: (notation) => {
    set((s) => {
      const next = { ...s, settings: { ...s.settings, notation } };
      persistSnapshot(next);
      return next;
    });
  },

  setLeftHanded: (leftHanded) => {
    set((s) => {
      const next = { ...s, settings: { ...s.settings, leftHanded } };
      persistSnapshot(next);
      return next;
    });
  },

  setA4Hz: (a4Hz) => {
    const clamped = Math.max(415, Math.min(465, Math.round(a4Hz)));
    set((s) => {
      const next = { ...s, settings: { ...s.settings, a4Hz: clamped } };
      persistSnapshot(next);
      return next;
    });
  },

  completeOnboarding: () => {
    set((s) => {
      const next = { ...s, settings: { ...s.settings, onboardingCompleted: true } };
      persistSnapshot(next);
      return next;
    });
  },

  toggleFavorite: (chordId) => {
    set((s) => {
      const exists = s.favorites.includes(chordId);
      const favorites = exists
        ? s.favorites.filter((id) => id !== chordId)
        : [...s.favorites, chordId];
      const next = { ...s, favorites };
      persistSnapshot(next);
      return next;
    });
  },

  setCustomPool: (pool) => {
    const valid = pool.length > 0 ? pool : [...BASIC_8_IDS];
    set((s) => {
      const next = {
        ...s,
        customPool: valid,
        trainerSession: { ...s.trainerSession, pool: valid, activeLesson: null },
      };
      persistSnapshot(next);
      return next;
    });
  },

  setMetronomeBpm: (bpm) => {
    const clamped = Math.max(20, Math.min(240, Math.round(bpm)));
    set((s) => {
      const next = { ...s, metronome: { ...s.metronome, bpm: clamped } };
      persistSnapshot(next);
      return next;
    });
  },

  setMetronomeSignature: (timeSignature) => {
    set((s) => {
      const next = { ...s, metronome: { ...s.metronome, timeSignature } };
      persistSnapshot(next);
      return next;
    });
  },

  setMetronomeSound: (soundEnabled) => {
    set((s) => {
      const next = { ...s, metronome: { ...s.metronome, soundEnabled } };
      persistSnapshot(next);
      return next;
    });
  },

  setMetronomeSilentVisual: (silentVisualMode) => {
    set((s) => {
      const next = { ...s, metronome: { ...s.metronome, silentVisualMode } };
      persistSnapshot(next);
      return next;
    });
  },

  setTrainerPool: (pool) => {
    const valid = pool.length > 0 ? pool : [...BASIC_8_IDS];
    set((s) => ({
      trainerSession: { ...s.trainerSession, pool: valid, activeLesson: null },
    }));
  },

  setTrainerTimer: (timerSeconds) => {
    set((s) => ({
      trainerSession: { ...s.trainerSession, timerSeconds },
    }));
  },

  setTrainerHideDiagram: (hideDiagram) => {
    set((s) => ({
      trainerSession: { ...s.trainerSession, hideDiagram },
    }));
  },

  setTrainerCheckMode: (checkMode) => {
    set((s) => {
      const next: AppStoreState = {
        ...s,
        settings: { ...s.settings, checkMode },
        trainerSession: { ...s.trainerSession, checkMode },
      };
      persistSnapshot(next);
      return next;
    });
  },

  startLessonPractice: (activeLesson, pool) => {
    set((s) => ({
      trainerSession: {
        ...s.trainerSession,
        pool,
        activeLesson,
        hideDiagram: false,
      },
    }));
  },

  clearLessonPractice: () => {
    set((s) => ({
      trainerSession: { ...s.trainerSession, activeLesson: null },
    }));
  },

  recordChordAttempt: (chordId, success, durationSec = 5) => {
    set((s) => {
      const today = getTodayIso();
      const yesterday = getYesterdayIso();
      const prevStat = s.progress.chordStats[chordId] ?? {
        attempts: 0,
        successes: 0,
        lastPracticedAt: today,
      };

      let streakDays = s.progress.streakDays;
      if (s.progress.lastPracticeDate !== today) {
        streakDays = s.progress.lastPracticeDate === yesterday ? streakDays + 1 : 1;
      }

      const prevSec = s.progress.dailyPracticeSeconds[today] ?? 0;
      const next: AppStoreState = {
        ...s,
        progress: {
          ...s.progress,
          streakDays,
          lastPracticeDate: today,
          dailyPracticeSeconds: {
            ...s.progress.dailyPracticeSeconds,
            [today]: prevSec + durationSec,
          },
          chordStats: {
            ...s.progress.chordStats,
            [chordId]: {
              attempts: prevStat.attempts + 1,
              successes: prevStat.successes + (success ? 1 : 0),
              lastPracticedAt: new Date().toISOString(),
            },
          },
        },
      };
      persistSnapshot(next);
      return next;
    });
  },

  addPracticeTime: (seconds) => {
    if (seconds <= 0) return;
    set((s) => {
      const today = getTodayIso();
      const yesterday = getYesterdayIso();
      let streakDays = s.progress.streakDays;
      if (s.progress.lastPracticeDate !== today) {
        streakDays = s.progress.lastPracticeDate === yesterday ? streakDays + 1 : 1;
      }
      const prevSec = s.progress.dailyPracticeSeconds[today] ?? 0;
      const next: AppStoreState = {
        ...s,
        progress: {
          ...s.progress,
          streakDays,
          lastPracticeDate: today,
          dailyPracticeSeconds: {
            ...s.progress.dailyPracticeSeconds,
            [today]: prevSec + seconds,
          },
        },
      };
      persistSnapshot(next);
      return next;
    });
  },

  completeLesson: (lessonId) => {
    set((s) => {
      if (s.progress.completedLessons.includes(lessonId)) return s;
      const next: AppStoreState = {
        ...s,
        progress: {
          ...s.progress,
          completedLessons: [...s.progress.completedLessons, lessonId].sort((a, b) => a - b),
        },
      };
      persistSnapshot(next);
      return next;
    });
  },

  recordTransitionBest: (key, avgMs) => {
    set((s) => {
      const prev = s.progress.transitionBestMs[key];
      if (prev !== undefined && prev <= avgMs) return s;
      const next: AppStoreState = {
        ...s,
        progress: {
          ...s.progress,
          transitionBestMs: {
            ...s.progress.transitionBestMs,
            [key]: avgMs,
          },
        },
      };
      persistSnapshot(next);
      return next;
    });
  },

  exportJson: () => {
    const s = get();
    return exportStateJson({
      schemaVersion: SCHEMA_VERSION,
      settings: s.settings,
      progress: s.progress,
      metronome: s.metronome,
      favorites: s.favorites,
      customPool: s.customPool,
    });
  },

  importJson: (json) => {
    const parsed = importStateJson(json);
    if (!parsed) return false;
    syncThemeClass(parsed.settings.theme);
    set((s) => {
      const next: AppStoreState = {
        ...s,
        settings: parsed.settings,
        progress: parsed.progress,
        metronome: parsed.metronome,
        favorites: parsed.favorites,
        customPool: parsed.customPool,
      };
      persistSnapshot(next);
      return next;
    });
    return true;
  },

  resetAllProgress: () => {
    const fresh = getDefaultPersistedState();
    set((s) => {
      const next: AppStoreState = {
        ...s,
        progress: fresh.progress,
        trainerSession: { ...s.trainerSession, activeLesson: null },
      };
      persistSnapshot(next);
      return next;
    });
  },
}));
