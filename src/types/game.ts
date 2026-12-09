/**
 * Core game types. The engine (src/game/engine) depends ONLY on these
 * and never on React, so it can be unit-tested and reused headlessly.
 *
 * Units: level JSON is authored in TILES; the engine converts to world
 * pixels once at load time (see engine/levelLoader.ts).
 */

export interface Vec2 {
  x: number;
  y: number;
}

/** Axis-aligned bounding box, top-left origin. */
export interface AABB {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---------------------------------------------------------------------------
// Level data (authored JSON, tile units)
// ---------------------------------------------------------------------------

export type PlatformKind = 'ground' | 'grass' | 'wood' | 'stone';
export type HazardKind = 'spikes' | 'water' | 'thorns';

export interface Platform extends AABB {
  id: string;
  kind: PlatformKind;
  /** One-way platforms can be jumped through from below and dropped through with Down. */
  oneWay?: boolean;
}

export interface Collectible extends Vec2 {
  id: string;
}

export interface Hazard extends AABB {
  id: string;
  kind: HazardKind;
}

export interface LevelData {
  /** JSON schema version, bump when the format changes. */
  schema: 1;
  id: number;
  name: string;
  /** World size in tiles. */
  size: { w: number; h: number };
  background: 'forest-day' | 'forest-dusk' | 'forest-night';
  spawn: Vec2;
  goal: Vec2;
  platforms: Platform[];
  coins: Collectible[];
  stars: Collectible[];
  /** Heart potions: restore one lost life (left in place while at full health). */
  potions?: Collectible[];
  hazards: Hazard[];
  /** Optional par time used for scoring bonus. */
  parTimeSec?: number;
}

// ---------------------------------------------------------------------------
// Runtime player state (world pixels) — mutated in place every tick
// ---------------------------------------------------------------------------

export type AnimationState = 'idle' | 'run' | 'jump' | 'fall';
export type Facing = 1 | -1;

export interface PlayerState {
  pos: Vec2;
  vel: Vec2;
  /** Hitbox size (smaller than the sprite for forgiving collisions). */
  size: { w: number; h: number };
  onGround: boolean;
  facing: Facing;
  anim: AnimationState;
  lives: number;
  /** ms of remaining invulnerability after taking damage. */
  invulnerableMs: number;
  /** ms left in which a jump is still allowed after walking off a ledge. */
  coyoteMs: number;
  /** ms left in which a buffered jump press will fire on landing. */
  jumpBufferMs: number;
  /** ms during which one-way platforms are ignored (Down pressed). */
  dropThroughMs: number;
}

/** Abstract input, filled by touch controls or keyboard (web/dev). */
export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  down: boolean;
}

export type GameStatus = 'playing' | 'paused' | 'won' | 'lost';

/** Discrete events emitted by the engine; the React layer reacts to these only. */
export type GameEvent =
  | { type: 'coin'; id: string }
  | { type: 'star'; id: string }
  | { type: 'potion'; id: string; livesLeft: number }
  | { type: 'jump' }
  | { type: 'hurt'; livesLeft: number }
  | { type: 'win' }
  | { type: 'lose' };

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export interface GameSettings {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  /** 0..1 */
  musicVolume: number;
  /** 0..1 */
  sfxVolume: number;
  hapticsEnabled: boolean;
  /** Mirror the control layout for left-handed players. */
  swapControls: boolean;
  /** On-screen gameplay buttons. */
  controlsSize: ControlsSize;
  /** 0..1, applied to the on-screen gameplay buttons. */
  controlsOpacity: number;
}

export type ControlsSize = 'small' | 'medium' | 'large';

export interface LevelProgress {
  completed: boolean;
  highScore: number;
  /** Best number of stars collected in a single run (0..3). */
  bestStars: number;
  bestTimeMs: number | null;
}

export interface RunResult {
  levelId: number;
  score: number;
  coins: number;
  stars: number;
  timeMs: number;
}
