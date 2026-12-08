import { Skia, type SkRect, type SkRSXform } from '@shopify/react-native-skia';
import { TILE_SIZE, VIEW_TILES_HIGH } from '../../config/physics';
import type { LoadedLevel } from '../../game/engine/levelLoader';
import ATLAS from '../../game/tileAtlas.json';
import type { Platform } from '../../types/game';
import { seededRandom } from '../ui/pixelArt';

/**
 * Lays out a level with sprites from the forest tileset atlas
 * (assets/tiles/atlas.png, cut by scripts/extract-tileset.py).
 *
 * Output is a flat sprite list for ONE Skia <Atlas> draw call, ordered
 * back to front: trees & bushes → ground tiles → floating islands →
 * stakes → props (flag, lamp, signs) → small plants.
 *
 * Purely visual: collision still uses the level's rectangles.
 */

export type TileName = keyof typeof ATLAS;
type Sprite = { x: number; y: number; w: number; h: number; body?: number };
const sprite = (n: TileName): Sprite => ATLAS[n] as Sprite;

const T = TILE_SIZE;
/** Ground tiles are 125 atlas px per tile. */
const K = T / 125;
/** Ground tiles are drawn a hair larger so neighbors overlap: no hairline seams. */
const SEAM = 0.6;
const KG = (T + SEAM) / 125;

export interface AtlasBatch {
  sprites: SkRect[];
  transforms: SkRSXform[];
}

/** Lantern position (world px) so the renderer can add a glow. */
export interface TileLayout {
  batch: AtlasBatch;
  lanternGlow: { x: number; y: number } | null;
}

export const isIsland = (p: Platform) => p.oneWay === true || p.kind === 'wood' || p.kind === 'grass';

/** World height actually on screen (levels are shorter than the view). */
export const viewBottom = (level: LoadedLevel) => Math.max(level.bounds.h, VIEW_TILES_HIGH * T);

export function buildTileLayout(level: LoadedLevel): TileLayout {
  const rand = seededRandom(9001 + level.id);
  const layers = {
    back: [] as [TileName, number, number, number][],
    ground: [] as [TileName, number, number, number][],
    islands: [] as [TileName, number, number, number][],
    hazards: [] as [TileName, number, number, number][],
    props: [] as [TileName, number, number, number][],
    front: [] as [TileName, number, number, number][],
  };
  type Layer = keyof typeof layers;
  /** Draw sprite `n` with its top-left at (x, y), uniformly scaled. */
  const put = (layer: Layer, n: TileName, x: number, y: number, scale: number) => layers[layer].push([n, x, y, scale]);

  // ---- Solid ground as a tile grid (ground reaching the level bottom continues to the screen bottom)
  const cols = Math.round(level.bounds.w / T);
  const rows = Math.ceil(viewBottom(level) / T);
  const solid = new Uint8Array(cols * rows);
  const solids = level.platforms.filter((p) => !isIsland(p));
  for (const p of solids) {
    const x0 = Math.round(p.x / T);
    const x1 = Math.round((p.x + p.w) / T);
    const y0 = Math.round(p.y / T);
    const y1 = p.y + p.h >= level.bounds.h ? rows : Math.round((p.y + p.h) / T);
    for (let y = Math.max(0, y0); y < Math.min(rows, y1); y++)
      for (let x = Math.max(0, x0); x < Math.min(cols, x1); x++) solid[y * cols + x] = 1;
  }
  const isSolid = (x: number, y: number): boolean => {
    if (y < 0) return false;
    if (y >= rows) return true;
    return solid[y * cols + Math.max(0, Math.min(cols - 1, x))] === 1; // level edges continue
  };
  const hash = (x: number, y: number) => ((x * 73856093) ^ (y * 19349663)) >>> 0;

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!isSolid(x, y)) continue;
      const top = !isSolid(x, y - 1);
      const openL = !isSolid(x - 1, y) && x > 0;
      const openR = !isSolid(x + 1, y) && x < cols - 1;
      if (top) {
        const n: TileName = openL ? 'top_l' : openR ? 'top_r' : hash(x, y) % 4 === 0 ? 'top_m2' : 'top_m1';
        put('ground', n, x * T - SEAM / 2, y * T - (sprite(n).body ?? 0) * KG - SEAM / 2, KG);
      } else {
        const n: TileName = openL ? 'fill_l' : openR ? 'fill_r' : hash(x, y) % 3 === 0 ? 'fill_m2' : 'fill_m1';
        put('ground', n, x * T - SEAM / 2, y * T - SEAM / 2, KG);
      }
    }
  }

  /** Top of the ground under world x, or null over a pit. */
  const surfaceAt = (wx: number): number | null => {
    const x = Math.floor(wx / T);
    for (let y = 0; y < rows; y++) if (isSolid(x, y)) return y * T;
    return null;
  };
  const flatTop = (wx0: number, wx1: number): number | null => {
    const s = surfaceAt(wx0);
    if (s === null) return null;
    for (let x = Math.floor(wx0 / T); x <= Math.floor(wx1 / T); x++) {
      if (surfaceAt(x * T) !== s || !isSolid(x - 1, s / T) || !isSolid(x + 1, s / T)) return null;
    }
    return s;
  };

  // ---- Floating islands, sized to the platform's width
  for (const p of level.platforms.filter(isIsland)) {
    const tiles = p.w / T;
    const n: TileName = tiles >= 5 ? 'isl_xl' : tiles >= 4 ? 'isl_l' : hash(p.x, p.y) % 2 ? 'isl_m' : 'isl_s';
    const s = sprite(n);
    const scale = (p.w + 10) / s.w;
    put('islands', n, p.x - 5, p.y - (s.body ?? 0) * scale + 2, scale);
  }

  // ---- Wooden stakes (spikes & thorns), fitted to the hazard width
  let warned = false;
  for (const h of level.hazards) {
    if (h.kind === 'water') continue;
    const n: TileName = h.kind === 'thorns' ? 'spikes_b' : 'spikes_a';
    const s = sprite(n);
    const count = Math.max(1, Math.round(h.w / ((s.w * (h.h * 1.5)) / s.h)));
    const scale = h.w / (count * s.w);
    for (let i = 0; i < count; i++) put('hazards', n, h.x + i * s.w * scale, h.y + h.h + 3 - s.h * scale, scale);
    // A warning sign before the first stakes.
    if (!warned && h.kind === 'spikes') {
      const ground = surfaceAt(h.x - 44);
      if (ground !== null) {
        const w = sprite('sign_warn');
        const sc = 36 / w.h;
        put('props', 'sign_warn', h.x - 44, ground - w.h * sc + 3, sc);
        warned = true;
      }
    }
  }

  // ---- Goal flag + lamp post
  const g = level.goal;
  const groundY = g.y + g.h;
  const flag = sprite('flag');
  const fs = 124 / flag.h;
  put('props', 'flag', g.x + T / 2 - flag.w * fs * 0.19, groundY - flag.h * fs + 3, fs);
  const lamp = sprite('lamp_post');
  const ls = 66 / lamp.h;
  const lampX = g.x - 54;
  put('props', 'lamp_post', lampX, groundY - lamp.h * ls + 3, ls);
  const lanternGlow = { x: lampX + lamp.w * ls * 0.8, y: groundY - lamp.h * ls * 0.55 };

  // ---- Arrow sign at the start
  const sx = level.spawn.x + 46;
  const startGround = surfaceAt(sx);
  if (startGround !== null) {
    const a = sprite('sign_arrow');
    const sc = 32 / a.h;
    put('props', 'sign_arrow', sx, startGround - a.h * sc + 3, sc);
  }

  // ---- Plants, rocks and trees along the ground
  const blocked: [number, number][] = [
    ...level.hazards.map((h): [number, number] => [h.x - 20, h.x + h.w + 20]),
    [g.x - 80, g.x + 90],
    [level.spawn.x - 20, level.spawn.x + 100],
  ];
  const islands = level.platforms.filter(isIsland);
  const clear = (x0: number, x1: number) => blocked.every(([a, b]) => x1 < a || x0 > b);
  const underIsland = (x0: number, x1: number) => islands.some((p) => x1 > p.x - 16 && x0 < p.x + p.w + 16);

  const SMALL: TileName[] = ['fern_a', 'fern_b', 'grass_a', 'grass_b', 'flowers_y', 'flowers_w', 'daisies', 'flowers_r', 'mushrooms'];
  let x = 40 + rand() * 40;
  while (x < level.bounds.w - 40) {
    const r = rand();
    const big: TileName | null = r < 0.07 ? 'pine' : r < 0.14 ? 'pine_s' : r < 0.24 ? 'bush' : r < 0.34 ? 'rock_moss' : null;
    const n: TileName = big ?? SMALL[Math.floor(rand() * SMALL.length)];
    const s = sprite(n);
    const w = s.w * K;
    const top = flatTop(x, x + w);
    const tall = n === 'pine' || n === 'pine_s' || n === 'bush';
    if (top !== null && clear(x, x + w) && !(tall && underIsland(x, x + w))) {
      put(tall ? 'back' : 'front', n, x, top - s.h * K + (tall ? 6 : 4), K);
      x += w + T * (0.6 + rand() * 2.2);
    } else {
      x += T * 0.75;
    }
  }

  // ---- Flatten into one batch
  const batch: AtlasBatch = { sprites: [], transforms: [] };
  for (const layer of ['back', 'ground', 'islands', 'hazards', 'props', 'front'] as Layer[]) {
    for (const [n, px, py, scale] of layers[layer]) {
      const s = sprite(n);
      batch.sprites.push(Skia.XYWHRect(s.x, s.y, s.w, s.h));
      batch.transforms.push(Skia.RSXform(scale, 0, px, py));
    }
  }
  return { batch, lanternGlow };
}
