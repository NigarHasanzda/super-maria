import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { AudioManager } from '../../audio/AudioManager';
import { TILE_SIZE, VIEW_TILES_HIGH } from '../../config/physics';
import type { GameStatus, LevelData, RunResult } from '../../types/game';
import { GameLoop } from '../engine/GameLoop';
import { loadLevel } from '../engine/levelLoader';
import { World } from '../engine/World';
import { createInputState, resetInput } from '../input/input';
import { ANIM_ID, type SpriteSheetDef } from '../sprites/heroSprite';

export interface HudState {
  lives: number;
  coins: number;
  stars: number;
  status: GameStatus;
}

const CAMERA_LERP = 0.15;

/**
 * Owns one level run: World + GameLoop + the bridge to rendering.
 *
 * Data flow per display frame:
 *   input (mutable) → World.step() @60Hz → render() writes SharedValues
 *   → Skia redraws on the UI thread. React state changes only on events.
 */
export function useGameEngine(
  levelData: LevelData,
  viewport: { width: number; height: number },
  /** Player sprite sheet (the equipped outfit). */
  sheet: SpriteSheetDef,
) {
  const spriteW = sheet.frameWidth * sheet.scale;
  const spriteH = sheet.frameHeight * sheet.scale;
  const level = useMemo(() => loadLevel(levelData), [levelData]);
  const input = useMemo(createInputState, []);
  const [runId, setRunId] = useState(0);
  const world = useMemo(() => new World(level), [level, runId]);

  // Camera scale: fit VIEW_TILES_HIGH tiles to the screen height.
  const scale = viewport.height / (VIEW_TILES_HIGH * TILE_SIZE);
  const viewW = viewport.width / scale;

  // Render-facing shared values (world px).
  const playerX = useSharedValue(0);
  const playerY = useSharedValue(0);
  const facing = useSharedValue(1);
  const animId = useSharedValue(ANIM_ID.idle);
  const animStartMs = useSharedValue(0);
  const clockMs = useSharedValue(0);
  const playerOpacity = useSharedValue(1);
  const cameraX = useSharedValue(0);

  const [hud, setHud] = useState<HudState>({ lives: world.player.lives, coins: 0, stars: 0, status: 'playing' });
  const [collected, setCollected] = useState<ReadonlySet<string>>(() => new Set());
  const resultRef = useRef<RunResult | null>(null);

  const loop = useMemo(() => {
    let lastAnim = world.player.anim;
    let camX = 0;

    const update = (dt: number) => {
      world.step(dt, input);
      const events = world.drainEvents();
      if (events.length === 0) return;

      let hudChanged = false;
      let pickup = false;
      for (const e of events) {
        switch (e.type) {
          case 'jump':
            AudioManager.play('jump');
            break;
          case 'coin':
            AudioManager.play('coin');
            hudChanged = pickup = true;
            break;
          case 'star':
            AudioManager.play('star');
            hudChanged = pickup = true;
            break;
          case 'potion':
            AudioManager.play('star');
            hudChanged = pickup = true;
            break;
          case 'hurt':
            AudioManager.play('hurt');
            hudChanged = true;
            break;
          case 'win':
            AudioManager.play('win');
            resultRef.current = {
              levelId: level.id,
              score: world.finalScore(),
              coins: world.collectedCoins.size,
              stars: world.collectedStars.size,
              timeMs: Math.round(world.elapsedMs),
            };
            hudChanged = true;
            break;
          case 'lose':
            hudChanged = true;
            break;
        }
      }
      if (pickup) setCollected(new Set([...world.collectedCoins, ...world.collectedStars, ...world.collectedPotions]));
      if (hudChanged) {
        setHud({
          lives: world.player.lives,
          coins: world.collectedCoins.size,
          stars: world.collectedStars.size,
          status: world.status,
        });
      }
    };

    const render = (alpha: number, nowMs: number) => {
      const p = world.player;
      // Interpolate between fixed steps for buttery motion on 90/120 Hz screens.
      const ix = world.prevPos.x + (p.pos.x - world.prevPos.x) * alpha;
      const iy = world.prevPos.y + (p.pos.y - world.prevPos.y) * alpha;

      // Sprite is wider than the hitbox: center it horizontally, align feet.
      playerX.value = ix + p.size.w / 2 - spriteW / 2;
      playerY.value = iy + p.size.h - spriteH;
      facing.value = p.facing;
      clockMs.value = nowMs;

      if (p.anim !== lastAnim) {
        lastAnim = p.anim;
        animId.value = ANIM_ID[p.anim];
        animStartMs.value = nowMs;
      }
      playerOpacity.value = p.invulnerableMs > 0 ? (Math.floor(nowMs / 90) % 2 ? 0.35 : 1) : 1;

      // Camera: keep player ~40% from the left, clamp to level bounds.
      const target = Math.max(0, Math.min(ix - viewW * 0.4, level.bounds.w - viewW));
      camX += (target - camX) * CAMERA_LERP;
      cameraX.value = Math.round(camX * scale) / scale; // snap to device pixels: no shimmering
    };

    return new GameLoop(update, render);
    // Shared values are stable refs; world changes on restart.
  }, [world, input, level, scale, viewW, spriteW, spriteH]);

  // Lifecycle: start/stop with the screen; pause when the app backgrounds.
  useEffect(() => {
    setHud({ lives: world.player.lives, coins: 0, stars: 0, status: 'playing' });
    setCollected(new Set());
    resultRef.current = null;
    loop.start();
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') pause();
    });
    return () => {
      sub.remove();
      loop.stop();
      resetInput(input);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loop]);

  const pause = useCallback(() => {
    world.setPaused(true);
    loop.stop(); // no wasted frames (or battery) while paused
    resetInput(input);
    setHud((h) => (h.status === 'playing' ? { ...h, status: 'paused' } : h));
  }, [world, input, loop]);

  const resume = useCallback(() => {
    world.setPaused(false);
    loop.start();
    setHud((h) => (h.status === 'paused' ? { ...h, status: 'playing' } : h));
  }, [world, loop]);

  const restart = useCallback(() => setRunId((n) => n + 1), []);

  return {
    level,
    sheet,
    input,
    hud,
    collected,
    result: resultRef,
    scale,
    render: { playerX, playerY, facing, animId, animStartMs, clockMs, playerOpacity, cameraX },
    pause,
    resume,
    restart,
  };
}
