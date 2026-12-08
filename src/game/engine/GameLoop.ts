import { FIXED_STEP_SEC, MAX_FRAME_SEC } from '../../config/physics';

export type UpdateFn = (dtSec: number) => void;
/** alpha ∈ [0,1): how far we are between the last and next fixed step (for interpolation). */
export type RenderFn = (alpha: number, frameTimeMs: number) => void;

/**
 * Fixed-timestep game loop ("Fix Your Timestep").
 *
 * - Physics runs at a constant 60 Hz regardless of display rate (60/90/120 Hz
 *   phones), which keeps jumps deterministic and collisions stable.
 * - Rendering runs once per display frame and only pushes numbers into
 *   Reanimated shared values: no React re-render per frame.
 * - Long frames are clamped so a backgrounded app doesn't simulate
 *   10 seconds of physics on resume.
 */
export class GameLoop {
  private rafId: number | null = null;
  private lastTimeMs = 0;
  private accumulator = 0;
  private running = false;

  constructor(
    private readonly update: UpdateFn,
    private readonly render: RenderFn,
    private readonly stepSec: number = FIXED_STEP_SEC,
  ) {}

  get isRunning(): boolean {
    return this.running;
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimeMs = 0;
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  private tick = (nowMs: number): void => {
    if (!this.running) return;

    if (this.lastTimeMs === 0) this.lastTimeMs = nowMs;
    const frameSec = Math.min((nowMs - this.lastTimeMs) / 1000, MAX_FRAME_SEC);
    this.lastTimeMs = nowMs;
    this.accumulator += frameSec;

    while (this.accumulator >= this.stepSec) {
      this.update(this.stepSec);
      this.accumulator -= this.stepSec;
    }

    this.render(this.accumulator / this.stepSec, nowMs);
    this.rafId = requestAnimationFrame(this.tick);
  };
}
