import type { AnimationState } from '../../types/game';
import meta from './hero.meta.json';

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

/**
 * Frame geometry comes from hero.meta.json, written by
 * scripts/import-sprite-sheet.py, so swapping the character art needs no
 * code changes. Timing (fps/loop) is gameplay feel and lives here.
 */
export const HERO_SHEET: SpriteSheetDef = {
  source: require('../../../assets/sprites/hero.png'),
  sheetWidth: meta.sheetWidth,
  sheetHeight: meta.sheetHeight,
  frameWidth: meta.frameWidth,
  frameHeight: meta.frameHeight,
  animations: [
    { row: 0, frames: meta.rows[0], fps: 5, loop: true }, // idle
    { row: 1, frames: meta.rows[1], fps: 12, loop: true }, // run
    { row: 2, frames: meta.rows[2], fps: 10, loop: false }, // jump
  ],
};

/** World px per sprite px. */
export const HERO_SCALE = meta.scale;
