import type { AnimationState } from '../../types/game';
import { IMAGES } from '../../assets';
import meta from './hero.meta.json';

/**
 * Describes one animation strip inside a sprite sheet.
 * Kept as plain data so it can be captured by Reanimated worklets.
 */
export interface SpriteAnimation {
  row: number;
  /** Column of the first frame in the row (lets animations share a row). */
  firstFrame: number;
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
export const ANIM_ID: Record<AnimationState, number> = { idle: 0, run: 1, jump: 2, fall: 3 };

/**
 * Frame geometry comes from hero.meta.json, written by
 * scripts/import-sprite-sheet.py, so swapping the character art needs no
 * code changes. Timing (fps/loop) is gameplay feel and lives here.
 */
export const HERO_SHEET: SpriteSheetDef = {
  source: IMAGES.heroSheet,
  sheetWidth: meta.sheetWidth,
  sheetHeight: meta.sheetHeight,
  frameWidth: meta.frameWidth,
  frameHeight: meta.frameHeight,
  // Indexed by ANIM_ID. Row 2 holds takeoff, rising, peak (jump) and falling (fall).
  animations: [
    { row: 0, firstFrame: 0, frames: meta.rows[0], fps: 1000 / 140, loop: true }, // idle
    { row: 1, firstFrame: 0, frames: meta.rows[1], fps: 1000 / 100, loop: true }, // run
    { row: 2, firstFrame: 0, frames: 3, fps: 1000 / 120, loop: false }, // jump
    { row: 2, firstFrame: 3, frames: 1, fps: 1000 / 200, loop: false }, // fall
  ],
};

/** World px per sprite px. */
export const HERO_SCALE = meta.scale;
