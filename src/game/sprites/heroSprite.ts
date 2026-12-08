import type { AnimationState } from '../../types/game';

/**
 * Describes one animation strip inside a sprite sheet.
 * Kept as plain data so it can be captured by Reanimated worklets.
 */
export interface SpriteAnimation {
  row: number;
  frames: number;
  fps: number;
  loop: boolean;
}

export interface SpriteSheetDef {
  source: number; // require(...) result
  sheetWidth: number;
  sheetHeight: number;
  frameWidth: number;
  frameHeight: number;
  /** Indexed by numeric animation id (see ANIM_ID) for fast worklet lookup. */
  animations: readonly SpriteAnimation[];
}

/** Numeric ids so animation state can live in a SharedValue<number>. */
export const ANIM_ID: Record<AnimationState, number> = { idle: 0, run: 1, jump: 2 };

export const HERO_SHEET: SpriteSheetDef = {
  source: require('../../../assets/sprites/hero.png'),
  sheetWidth: 144,
  sheetHeight: 72,
  frameWidth: 24,
  frameHeight: 24,
  animations: [
    { row: 0, frames: 4, fps: 5, loop: true }, // idle
    { row: 1, frames: 6, fps: 12, loop: true }, // run
    { row: 2, frames: 4, fps: 10, loop: false }, // jump
  ],
};

/** On-screen pixels per sprite pixel (24px frame → 48 world px). */
export const HERO_SCALE = 2;
