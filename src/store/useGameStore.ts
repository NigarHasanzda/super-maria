import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { LEVEL_COUNT } from '../levels';
import type { GameSettings, LevelProgress, RunResult } from '../types/game';

/**
 * Global persisted store (Zustand + AsyncStorage).
 *
 * Only durable progress and settings live here. Per-frame gameplay state
 * lives in the engine (src/game/engine) and never touches React or disk.
 */

export const DEFAULT_SETTINGS: GameSettings = {
  musicEnabled: true,
  sfxEnabled: true,
  musicVolume: 0.6,
  sfxVolume: 0.8,
  hapticsEnabled: true,
  swapControls: false,
};

const EMPTY_PROGRESS: LevelProgress = { completed: false, highScore: 0, bestStars: 0, bestTimeMs: null };

interface PersistedState {
  /** Lifetime wallet; spent later in a shop, if any. */
  totalCoins: number;
  /** Highest level id the player may start. */
  highestUnlockedLevel: number;
  levels: Record<number, LevelProgress>;
  settings: GameSettings;
}

interface GameStore extends PersistedState {
  /** True once AsyncStorage has been read; gate the UI on this. */
  hasHydrated: boolean;

  updateSettings: (patch: Partial<GameSettings>) => void;
  toggleSound: () => void;
  /** Records a finished level and unlocks the next one. Returns true if it's a new high score. */
  completeLevel: (result: RunResult) => boolean;
  isLevelUnlocked: (levelId: number) => boolean;
  getLevelProgress: (levelId: number) => LevelProgress;
  resetProgress: () => void;
}

const INITIAL: PersistedState = {
  totalCoins: 0,
  highestUnlockedLevel: 1,
  levels: {},
  settings: DEFAULT_SETTINGS,
};

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...INITIAL,
      hasHydrated: false,

      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),

      toggleSound: () =>
        set((s) => {
          const on = !(s.settings.musicEnabled || s.settings.sfxEnabled);
          return { settings: { ...s.settings, musicEnabled: on, sfxEnabled: on } };
        }),

      completeLevel: (r) => {
        const prev = get().getLevelProgress(r.levelId);
        const isHighScore = r.score > prev.highScore;
        set((s) => ({
          totalCoins: s.totalCoins + r.coins,
          highestUnlockedLevel: Math.min(LEVEL_COUNT, Math.max(s.highestUnlockedLevel, r.levelId + 1)),
          levels: {
            ...s.levels,
            [r.levelId]: {
              completed: true,
              highScore: Math.max(prev.highScore, r.score),
              bestStars: Math.max(prev.bestStars, r.stars),
              bestTimeMs: prev.bestTimeMs === null ? r.timeMs : Math.min(prev.bestTimeMs, r.timeMs),
            },
          },
        }));
        return isHighScore;
      },

      isLevelUnlocked: (id) => id <= get().highestUnlockedLevel,
      getLevelProgress: (id) => get().levels[id] ?? EMPTY_PROGRESS,
      resetProgress: () => set({ ...INITIAL, settings: get().settings }),
    }),
    {
      name: 'super-maria/save',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Persist data only: never functions or transient flags.
      partialize: (s): PersistedState => ({
        totalCoins: s.totalCoins,
        highestUnlockedLevel: s.highestUnlockedLevel,
        levels: s.levels,
        settings: s.settings,
      }),
      // Merge saved settings over defaults so new settings keys get defaults after updates.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;
        return { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings } };
      },
      // Bump `version` and add cases here when the save shape changes.
      migrate: (persisted) => persisted as PersistedState,
      onRehydrateStorage: () => () => {
        useGameStore.setState({ hasHydrated: true });
      },
    },
  ),
);

/** Convenience selectors (stable references, minimal re-renders). */
export const selectSettings = (s: GameStore) => s.settings;
export const selectHydrated = (s: GameStore) => s.hasHydrated;
