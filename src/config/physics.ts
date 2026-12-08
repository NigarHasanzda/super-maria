/**
 * Tunable gameplay constants. World units are pixels at TILE_SIZE = 32.
 * Velocities are px/s, accelerations px/s².
 */
export const TILE_SIZE = 32;

/**
 * Vertical tiles visible on screen; the camera scales to fit this.
 * Levels are 12 tiles tall; the 2 extra rows show more soil below the
 * ground, lifting the play area above the on-screen buttons.
 */
export const VIEW_TILES_HIGH = 14;

/** How far below the level bottom the player falls before losing a life (just off screen). */
export const FALL_DEATH_MARGIN = TILE_SIZE * 3;

export const FIXED_STEP_SEC = 1 / 60;
/** Clamp for long frames (app resume, GC pause) to avoid the spiral of death. */
export const MAX_FRAME_SEC = 0.1;

export const PHYSICS = {
  gravity: 2200,
  maxFallSpeed: 900,
  runAccel: 2400,
  airAccel: 1500,
  groundFriction: 2600,
  maxRunSpeed: 260,
  jumpVelocity: 760,
  /** Releasing jump early multiplies upward velocity by this (variable jump height). */
  jumpCutMultiplier: 0.45,
  coyoteMs: 90,
  jumpBufferMs: 110,
  dropThroughMs: 220,
  invulnerableMs: 1500,
  hurtKnockback: { x: 220, y: 480 },
} as const;

export const PLAYER = {
  startLives: 3,
  /** Hitbox in px: sprite is ~56px tall; hitbox is a bit narrower/shorter for forgiving collisions. */
  hitbox: { w: 22, h: 50 },
} as const;

export const SCORING = {
  coin: 10,
  star: 100,
  lifeLeft: 250,
  /** Points per second under par time. */
  parBonusPerSec: 20,
} as const;
