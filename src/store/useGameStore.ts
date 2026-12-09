import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_OUTFIT_ID, getOutfit } from '../game/outfits';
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
  controlsSize: 'medium',
  controlsOpacity: 0.8,
};

export const DAILY_REWARD_COINS = 25;

const EMPTY_PROGRESS: LevelProgress = { completed: false, highScore: 0, bestStars: 0, bestTimeMs: null };

/** Local calendar day, e.g. "2026-12-08" (daily reward resets at local midnight). */
export function todayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

interface PersistedState {
  /** Wallet: earned in levels and from the daily reward, spent on outfits. */
  totalCoins: number;
  /** Highest level id the player may start. */
  highestUnlockedLevel: number;
  levels: Record<number, LevelProgress>;
  ownedOutfits: string[];
  equippedOutfit: string;
  /** todayKey() of the last daily reward claim, or null if never claimed. */
  lastDailyClaimDate: string | null;
  settings: GameSettings;
}

export type BuyResult = 'bought' | 'owned' | 'insufficient' | 'unknown';

interface GameStore extends PersistedState {
  /** True once AsyncStorage has been read; gate the UI on this. */
  hasHydrated: boolean;

  updateSettings: (patch: Partial<GameSettings>) => void;
  toggleSound: () => void;
  /** Records a finished level and unlocks the next one. Returns true if it's a new high score. */
  completeLevel: (result: RunResult) => boolean;
  isLevelUnlocked: (levelId: number) => boolean;
  getLevelProgress: (levelId: number) => LevelProgress;

  buyOutfit: (id: string) => BuyResult;
  equipOutfit: (id: string) => void;

  canClaimDaily: () => boolean;
  /** Grants DAILY_REWARD_COINS once per local calendar day. Returns true if granted. */
  claimDailyReward: () => boolean;

  /** Wipes coins, levels, outfits and the daily reward date. Keeps settings. */
  resetProgress: () => void;
}

const INITIAL_PROGRESS: Omit<PersistedState, 'settings'> = {
  totalCoins: 0,
  highestUnlockedLevel: 1,
  levels: {},
  ownedOutfits: [DEFAULT_OUTFIT_ID],
  equippedOutfit: DEFAULT_OUTFIT_ID,
  lastDailyClaimDate: null,
};

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      ...INITIAL_PROGRESS,
      settings: DEFAULT_SETTINGS,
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

      buyOutfit: (id) => {
        const outfit = getOutfit(id);
        if (!outfit || outfit.id !== id) return 'unknown';
        const s = get();
        if (s.ownedOutfits.includes(id)) return 'owned';
        if (s.totalCoins < outfit.price) return 'insufficient';
        // Buying puts it on straight away.
        set({ totalCoins: s.totalCoins - outfit.price, ownedOutfits: [...s.ownedOutfits, id], equippedOutfit: id });
        return 'bought';
      },

      equipOutfit: (id) => {
        if (get().ownedOutfits.includes(id)) set({ equippedOutfit: id });
      },

      canClaimDaily: () => get().lastDailyClaimDate !== todayKey(),

      claimDailyReward: () => {
        if (!get().canClaimDaily()) return false;
        set((s) => ({ totalCoins: s.totalCoins + DAILY_REWARD_COINS, lastDailyClaimDate: todayKey() }));
        return true;
      },

      resetProgress: () => set({ ...INITIAL_PROGRESS }),
    }),
    {
      name: 'super-maria/save',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      // Persist data only: never functions or transient flags.
      partialize: (s): PersistedState => ({
        totalCoins: s.totalCoins,
        highestUnlockedLevel: s.highestUnlockedLevel,
        levels: s.levels,
        ownedOutfits: s.ownedOutfits,
        equippedOutfit: s.equippedOutfit,
        lastDailyClaimDate: s.lastDailyClaimDate,
        settings: s.settings,
      }),
      // Saved values win; new keys (added in later versions) fall back to defaults.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<PersistedState>;
        const merged = { ...current, ...p, settings: { ...DEFAULT_SETTINGS, ...p.settings } };
        // Never let a stale save point at an outfit that's not owned.
        if (!merged.ownedOutfits.includes(DEFAULT_OUTFIT_ID)) merged.ownedOutfits = [DEFAULT_OUTFIT_ID, ...merged.ownedOutfits];
        if (!merged.ownedOutfits.includes(merged.equippedOutfit)) merged.equippedOutfit = DEFAULT_OUTFIT_ID;
        return merged;
      },
      // v1 → v2 added outfits + daily reward; `merge` fills their defaults.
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
/** Sum of best stars across levels (derived, not stored). */
export const selectTotalStars = (s: GameStore) =>
  Object.values(s.levels).reduce((sum, l) => sum + (l?.bestStars ?? 0), 0);
