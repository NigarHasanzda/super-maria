import type { AnimationState } from '../../types/game';
import { IMAGES } from '../../assets';
import metaHd from './hero_hd.meta.json';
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
  /** World px per sheet px when drawn in gameplay. */
  scale: number;
  /** Indexed by numeric animation id (see ANIM_ID) for fast worklet lookup. */
  animations: readonly SpriteAnimation[];
}

/** Numeric ids so animation state can live in a SharedValue<number>. */
export const ANIM_ID: Record<AnimationState, number> = { idle: 0, run: 1, jump: 2, fall: 3 };

export interface SpriteMeta {
  frameWidth: number;
  frameHeight: number;
  sheetWidth: number;
  sheetHeight: number;
  rows: number[];
  scale: number;
}

/**
 * Builds a sheet definition from an importer-generated meta file
 * (scripts/import-sprite-sheet.py), so new art needs no code changes.
 * Every character/outfit sheet shares the same layout and timing:
 * row 0 idle, row 1 run, row 2 = jump takeoff/rise/peak (0-2) + fall (3).
 */
export function makeSheet(source: number, meta: SpriteMeta): SpriteSheetDef {
  return {
    source,
    sheetWidth: meta.sheetWidth,
    sheetHeight: meta.sheetHeight,
    frameWidth: meta.frameWidth,
    frameHeight: meta.frameHeight,
    scale: meta.scale,
    // Indexed by ANIM_ID.
    animations: [
      { row: 0, firstFrame: 0, frames: meta.rows[0], fps: 1000 / 140, loop: true }, // idle
      { row: 1, firstFrame: 0, frames: meta.rows[1], fps: 1000 / 100, loop: true }, // run
      { row: 2, firstFrame: 0, frames: 3, fps: 1000 / 120, loop: false }, // jump
      { row: 2, firstFrame: 3, frames: 1, fps: 1000 / 200, loop: false }, // fall
    ],
  };
}

/** Maria's default outfit (gameplay resolution). */
export const HERO_SHEET: SpriteSheetDef = makeSheet(IMAGES.heroSheet, meta);
/** Same frames at ~4× resolution, for large UI display (menus, shop preview). */
export const HERO_SHEET_HD: SpriteSheetDef = makeSheet(IMAGES.heroSheetHd, metaHd);

