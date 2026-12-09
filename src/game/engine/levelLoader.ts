import { TILE_SIZE } from '../../config/physics';
import type { AABB, Collectible, Hazard, LevelData, Platform, Vec2 } from '../../types/game';

/** A level converted from tile units to world pixels, ready for the engine. */
export interface LoadedLevel {
  id: number;
  name: string;
  background: LevelData['background'];
  bounds: AABB;
  spawn: Vec2;
  /** Goal trigger area (flag pole). */
  goal: AABB;
  platforms: Platform[];
  coins: Collectible[];
  stars: Collectible[];
  potions: Collectible[];
  hazards: Hazard[];
  parTimeSec?: number;
}

const t = (v: number) => v * TILE_SIZE;
const box = <T extends AABB>(b: T): T => ({ ...b, x: t(b.x), y: t(b.y), w: t(b.w), h: t(b.h) });
/** Collectibles are authored at a tile; center them inside it. */
const point = (c: Collectible): Collectible => ({ ...c, x: t(c.x) + TILE_SIZE / 2, y: t(c.y) + TILE_SIZE / 2 });

export function loadLevel(data: LevelData): LoadedLevel {
  validateLevel(data);
  return {
    id: data.id,
    name: data.name,
    background: data.background,
    bounds: { x: 0, y: 0, w: t(data.size.w), h: t(data.size.h) },
    spawn: { x: t(data.spawn.x), y: t(data.spawn.y) },
    goal: { x: t(data.goal.x), y: t(data.goal.y) - t(3), w: TILE_SIZE, h: t(4) },
    platforms: data.platforms.map(box),
    coins: data.coins.map(point),
    stars: data.stars.map(point),
    potions: (data.potions ?? []).map(point),
    hazards: data.hazards.map(box),
    parTimeSec: data.parTimeSec,
  };
}

/** Fail fast in development on malformed level JSON instead of glitching at runtime. */
export function validateLevel(data: LevelData): void {
  if (!__DEV__) return;
  const problems: string[] = [];
  if (data.schema !== 1) problems.push(`unsupported schema ${String(data.schema)}`);
  const ids = new Set<string>();
  for (const item of [...data.platforms, ...data.coins, ...data.stars, ...(data.potions ?? []), ...data.hazards]) {
    if (ids.has(item.id)) problems.push(`duplicate id "${item.id}"`);
    ids.add(item.id);
  }
  for (const p of data.platforms) {
    if (p.w <= 0 || p.h <= 0) problems.push(`platform "${p.id}" has non-positive size`);
  }
  const inside = (v: Vec2) => v.x >= 0 && v.y >= 0 && v.x < data.size.w && v.y < data.size.h;
  if (!inside(data.spawn)) problems.push('spawn is outside the level');
  if (!inside(data.goal)) problems.push('goal is outside the level');
  if (problems.length) {
    throw new Error(`Level ${data.id} (${data.name}) is invalid:\n- ${problems.join('\n- ')}`);
  }
}
