import { FALL_DEATH_MARGIN, PHYSICS, PLAYER, SCORING, TILE_SIZE } from '../../config/physics';
import type { AABB, GameEvent, GameStatus, InputState, Platform, PlayerState, Vec2 } from '../../types/game';
import { overlaps, SpatialGrid } from './collision';
import type { LoadedLevel } from './levelLoader';

const COLLECT_RADIUS = 12;

/**
 * The whole simulation for one level run. Plain mutable objects, zero
 * allocations in the hot path, no React. `step()` is called at a fixed 60 Hz
 * by GameLoop; the React layer reads `player` for rendering and drains
 * `events` for HUD/audio updates.
 */
export class World {
  readonly player: PlayerState;
  /** Position at the previous fixed step, for render interpolation. */
  readonly prevPos: Vec2 = { x: 0, y: 0 };
  readonly collectedCoins = new Set<string>();
  readonly collectedStars = new Set<string>();
  readonly collectedPotions = new Set<string>();
  status: GameStatus = 'playing';
  elapsedMs = 0;

  private readonly solids: SpatialGrid<Platform>;
  private readonly events: GameEvent[] = [];
  private readonly probe: AABB = { x: 0, y: 0, w: 0, h: 0 };
  private prevJumpHeld = false;
  private jumpCutDone = false;

  constructor(readonly level: LoadedLevel) {
    this.solids = new SpatialGrid(level.platforms, TILE_SIZE * 4);
    this.player = {
      pos: { x: 0, y: 0 },
      vel: { x: 0, y: 0 },
      size: { ...PLAYER.hitbox },
      onGround: false,
      facing: 1,
      anim: 'idle',
      lives: PLAYER.startLives,
      invulnerableMs: 0,
      coyoteMs: 0,
      jumpBufferMs: 0,
      dropThroughMs: 0,
    };
    this.respawn();
  }

  /** Returns and clears events emitted since the last call. */
  drainEvents(): GameEvent[] {
    if (this.events.length === 0) return EMPTY;
    return this.events.splice(0, this.events.length);
  }

  get score(): number {
    return this.collectedCoins.size * SCORING.coin + this.collectedStars.size * SCORING.star;
  }

  /** Score with end-of-level bonuses; call once on win. */
  finalScore(): number {
    let total = this.score + this.player.lives * SCORING.lifeLeft;
    const par = this.level.parTimeSec;
    if (par) total += Math.max(0, Math.floor(par - this.elapsedMs / 1000)) * SCORING.parBonusPerSec;
    return total;
  }

  step(dt: number, input: InputState): void {
    if (this.status !== 'playing') return;
    const p = this.player;
    const ms = dt * 1000;
    this.elapsedMs += ms;
    this.prevPos.x = p.pos.x;
    this.prevPos.y = p.pos.y;

    p.invulnerableMs = Math.max(0, p.invulnerableMs - ms);
    p.coyoteMs = p.onGround ? PHYSICS.coyoteMs : Math.max(0, p.coyoteMs - ms);
    p.dropThroughMs = Math.max(0, p.dropThroughMs - ms);

    this.applyHorizontal(dt, input);
    this.applyJump(ms, input);
    if (input.down && p.onGround) p.dropThroughMs = PHYSICS.dropThroughMs;

    p.vel.y = Math.min(p.vel.y + PHYSICS.gravity * dt, PHYSICS.maxFallSpeed);

    // Resolve each axis separately: simple, stable, and corner-safe for tile worlds.
    p.pos.x += p.vel.x * dt;
    this.resolveX();
    const prevBottom = p.pos.y + p.size.h;
    p.pos.y += p.vel.y * dt;
    this.resolveY(prevBottom);

    this.clampToBounds();
    this.checkHazards();
    this.checkCollectibles();
    this.checkGoal();
    this.updateAnimation();
  }

  // -------------------------------------------------------------------------

  private applyHorizontal(dt: number, input: InputState): void {
    const p = this.player;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (dir !== 0) {
      const accel = p.onGround ? PHYSICS.runAccel : PHYSICS.airAccel;
      p.vel.x += dir * accel * dt;
      p.facing = dir as 1 | -1;
    } else if (p.onGround) {
      const decel = PHYSICS.groundFriction * dt;
      p.vel.x = Math.abs(p.vel.x) <= decel ? 0 : p.vel.x - Math.sign(p.vel.x) * decel;
    }
    p.vel.x = Math.max(-PHYSICS.maxRunSpeed, Math.min(PHYSICS.maxRunSpeed, p.vel.x));
  }

  private applyJump(ms: number, input: InputState): void {
    const p = this.player;
    const pressed = input.jump && !this.prevJumpHeld;
    this.prevJumpHeld = input.jump;

    p.jumpBufferMs = pressed ? PHYSICS.jumpBufferMs : Math.max(0, p.jumpBufferMs - ms);

    if (p.jumpBufferMs > 0 && (p.onGround || p.coyoteMs > 0)) {
      p.vel.y = -PHYSICS.jumpVelocity;
      p.onGround = false;
      p.coyoteMs = 0;
      p.jumpBufferMs = 0;
      this.jumpCutDone = false;
      this.events.push({ type: 'jump' });
    }

    // Variable jump height: releasing early cuts the ascent.
    if (!input.jump && p.vel.y < 0 && !this.jumpCutDone) {
      p.vel.y *= PHYSICS.jumpCutMultiplier;
      this.jumpCutDone = true;
    }
  }

  private playerBox(): AABB {
    const p = this.player;
    this.probe.x = p.pos.x;
    this.probe.y = p.pos.y;
    this.probe.w = p.size.w;
    this.probe.h = p.size.h;
    return this.probe;
  }

  private resolveX(): void {
    const p = this.player;
    const box = this.playerBox();
    for (const s of this.solids.query(box)) {
      if (s.oneWay || !overlaps(box, s)) continue;
      if (p.vel.x > 0) p.pos.x = s.x - p.size.w;
      else if (p.vel.x < 0) p.pos.x = s.x + s.w;
      p.vel.x = 0;
      box.x = p.pos.x;
    }
  }

  private resolveY(prevBottom: number): void {
    const p = this.player;
    p.onGround = false;
    const box = this.playerBox();
    for (const s of this.solids.query(box)) {
      if (!overlaps(box, s)) continue;
      if (s.oneWay) {
        // Land only when falling onto the top surface from above.
        const landing = p.vel.y >= 0 && prevBottom <= s.y + 0.01 && p.dropThroughMs <= 0;
        if (!landing) continue;
      }
      if (p.vel.y > 0) {
        p.pos.y = s.y - p.size.h;
        p.onGround = true;
      } else if (p.vel.y < 0) {
        p.pos.y = s.y + s.h;
      }
      p.vel.y = 0;
      box.y = p.pos.y;
    }
  }

  private clampToBounds(): void {
    const p = this.player;
    const b = this.level.bounds;
    if (p.pos.x < b.x) {
      p.pos.x = b.x;
      p.vel.x = 0;
    } else if (p.pos.x + p.size.w > b.x + b.w) {
      p.pos.x = b.x + b.w - p.size.w;
      p.vel.x = 0;
    }
    if (p.pos.y > b.y + b.h + FALL_DEATH_MARGIN) {
      // Fell out of the world. If we were already hit on the way down
      // (e.g. by water), just respawn: one fall costs one life.
      if (p.invulnerableMs > 0) this.respawn();
      else this.hurt(true);
    }
  }

  private checkHazards(): void {
    if (this.player.invulnerableMs > 0) return;
    const box = this.playerBox();
    for (const h of this.level.hazards) {
      if (overlaps(box, h)) {
        // Pits (water) send you back to spawn; spikes/thorns knock you back.
        this.hurt(h.kind === 'water');
        return;
      }
    }
  }

  private checkCollectibles(): void {
    const p = this.player;
    const cx = p.pos.x + p.size.w / 2;
    const cy = p.pos.y + p.size.h / 2;
    const rx = p.size.w / 2 + COLLECT_RADIUS;
    const ry = p.size.h / 2 + COLLECT_RADIUS;
    for (const c of this.level.coins) {
      if (!this.collectedCoins.has(c.id) && Math.abs(c.x - cx) < rx && Math.abs(c.y - cy) < ry) {
        this.collectedCoins.add(c.id);
        this.events.push({ type: 'coin', id: c.id });
      }
    }
    for (const s of this.level.stars) {
      if (!this.collectedStars.has(s.id) && Math.abs(s.x - cx) < rx && Math.abs(s.y - cy) < ry) {
        this.collectedStars.add(s.id);
        this.events.push({ type: 'star', id: s.id });
      }
    }
    // A potion only gets used up when it actually heals.
    if (p.lives < PLAYER.startLives) {
      for (const h of this.level.potions) {
        if (!this.collectedPotions.has(h.id) && Math.abs(h.x - cx) < rx && Math.abs(h.y - cy) < ry) {
          this.collectedPotions.add(h.id);
          p.lives += 1;
          this.events.push({ type: 'potion', id: h.id, livesLeft: p.lives });
          break;
        }
      }
    }
  }

  private checkGoal(): void {
    if (overlaps(this.playerBox(), this.level.goal)) {
      this.status = 'won';
      this.events.push({ type: 'win' });
    }
  }

  private updateAnimation(): void {
    const p = this.player;
    if (!p.onGround) p.anim = p.vel.y < 0 ? 'jump' : 'fall';
    else if (Math.abs(p.vel.x) > 10) p.anim = 'run';
    else p.anim = 'idle';
  }

  private hurt(respawn: boolean): void {
    const p = this.player;
    p.lives -= 1;
    if (p.lives <= 0) {
      p.lives = 0;
      this.status = 'lost';
      this.events.push({ type: 'hurt', livesLeft: 0 }, { type: 'lose' });
      return;
    }
    this.events.push({ type: 'hurt', livesLeft: p.lives });
    p.invulnerableMs = PHYSICS.invulnerableMs;
    if (respawn) {
      this.respawn();
    } else {
      p.vel.x = -p.facing * PHYSICS.hurtKnockback.x;
      p.vel.y = -PHYSICS.hurtKnockback.y;
    }
  }

  private respawn(): void {
    const p = this.player;
    const s = this.level.spawn;
    // Spawn tile: stand on its bottom edge, centered horizontally.
    p.pos.x = s.x + (TILE_SIZE - p.size.w) / 2;
    p.pos.y = s.y + TILE_SIZE - p.size.h;
    p.vel.x = 0;
    p.vel.y = 0;
    this.prevPos.x = p.pos.x;
    this.prevPos.y = p.pos.y;
  }

  /** Resume after pause without a physics jump. */
  setPaused(paused: boolean): void {
    if (this.status === 'won' || this.status === 'lost') return;
    this.status = paused ? 'paused' : 'playing';
  }
}

const EMPTY: GameEvent[] = [];
