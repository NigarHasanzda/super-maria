import type { SkPath } from '@shopify/react-native-skia';
import type { LoadedLevel } from '../../game/engine/levelLoader';
import type { Platform } from '../../types/game';
import { pixelLayers, seededRandom } from '../ui/pixelArt';

/**
 * Procedural pixel-art terrain, baked once per level.
 *
 * 1. Every solid ground/stone platform is rasterized into one cell mask, so
 *    touching pieces (ground + terraces) read as one continuous hillside.
 * 2. Each cell gets ONE color from its depth below the surface and its
 *    distance to an open side: mossy grass → rocky soil → dark earth.
 * 3. Floating pieces (one-way planks, small grass blocks) become rounded
 *    dirt islands with hanging vines.
 * 4. The grid is run-length encoded into one Skia path per color.
 *
 * Purely visual: collision still uses the level's rectangles.
 */

/** World px per art pixel (TILE_SIZE 32 → 8 art pixels per tile). */
export const ART_PX = 4;

const PALETTE = {
  outline: '#20150B',
  deep: '#271D12',
  deepRock: '#3A2B1B',
  dirtDark: '#4B2F18',
  dirt: '#6C4425',
  dirtLight: '#8E5D36',
  dirtHi: '#AD7746',
  grassDark: '#2C5A22',
  grass: '#46802D',
  grassMid: '#5E9734',
  grassLight: '#84B64C',
  vine: '#2D6524',
  vineLeaf: '#5DA53C',
} as const;
type C = keyof typeof PALETTE;
const KEYS = Object.keys(PALETTE) as C[];
const INDEX = Object.fromEntries(KEYS.map((k, i) => [k, i + 1])) as Record<C, number>;

class Grid {
  readonly data: Uint8Array;
  constructor(
    readonly cols: number,
    readonly rows: number,
  ) {
    this.data = new Uint8Array(cols * rows);
  }
  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }
  set(x: number, y: number, c: C) {
    if (this.inside(x, y)) this.data[y * this.cols + x] = INDEX[c];
  }
  empty(x: number, y: number) {
    return this.inside(x, y) && this.data[y * this.cols + x] === 0;
  }
  setIfEmpty(x: number, y: number, c: C) {
    if (this.empty(x, y)) this.set(x, y, c);
  }
}

const cells = (p: Platform) => ({
  x: Math.round(p.x / ART_PX),
  y: Math.round(p.y / ART_PX),
  w: Math.round(p.w / ART_PX),
  h: Math.round(p.h / ART_PX),
});

const isIsland = (p: Platform) => p.oneWay === true || p.kind === 'wood' || p.kind === 'grass';

/** Draw a small pattern; only cells accepted by `canPaint` are written. */
function stamp(grid: Grid, x: number, y: number, rows: string[], map: Record<string, C>, canPaint: (x: number, y: number) => boolean) {
  rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const c = map[row[dx]];
      if (c && canPaint(x + dx, y + dy)) grid.set(x + dx, y + dy, c);
    }
  });
}

const ROCK = ['.hll.', 'hllll', 'lllll', 'llllk', '.kkk.'];

function paintSolidEarth(grid: Grid, platforms: Platform[], rand: () => number) {
  const { cols, rows } = grid;
  const solid = new Uint8Array(cols * rows);
  for (const p of platforms) {
    const c = cells(p);
    for (let y = Math.max(0, c.y); y < Math.min(rows, c.y + c.h); y++)
      for (let x = Math.max(0, c.x); x < Math.min(cols, c.x + c.w); x++) solid[y * cols + x] = 1;
  }
  // Level edges count as solid (no wall drawn at the world border).
  const isSolid = (x: number, y: number) => (y < 0 ? false : x < 0 || x >= cols || y >= rows ? true : solid[y * cols + x] === 1);

  // Depth below the surface, per column.
  const depth = new Int16Array(cols * rows).fill(-1);
  for (let x = 0; x < cols; x++) {
    let d = -1;
    for (let y = 0; y < rows; y++) {
      d = solid[y * cols + x] ? d + 1 : -1;
      depth[y * cols + x] = d;
    }
  }
  const sideDist = (x: number, y: number) => {
    for (let s = 1; s <= 3; s++) if (!isSolid(x - s, y) || !isSolid(x + s, y)) return s - 1;
    return 3;
  };

  // Base colors.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const d = depth[y * cols + x];
      if (d < 0) continue;
      const s = sideDist(x, y);
      let c: C;
      if (d === 0) c = 'grassLight';
      else if (d === 1) c = rand() < 0.25 ? 'grassMid' : 'grass';
      else if (d === 2) c = 'grassDark';
      else if (s === 0) c = 'outline';
      else if (d >= 12) c = 'deep';
      else if (d >= 9) c = (x + y) % 2 === 0 || d >= 11 ? 'deep' : 'dirtDark';
      else if (d === 3 || s === 1) c = 'dirtDark';
      else c = 'dirt';
      grid.set(x, y, c);
    }
  }

  // Rounded rocks packed in the soil (darker deeper down).
  const inSoil = (x: number, y: number) => isSolid(x, y) && x >= 0 && x < cols && depth[y * cols + x] >= 4 && sideDist(x, y) >= 1;
  for (let y = 0; y < rows; y += 5) {
    for (let x = ((y / 5) % 2) * 3; x < cols; x += 6) {
      const rx = x + Math.floor(rand() * 2);
      const ry = y + Math.floor(rand() * 2);
      if (!inSoil(rx + 1, ry + 1) || rand() < 0.12) continue;
      const deepHere = depth[Math.min(rows - 1, ry + 1) * cols + rx + 1] >= 9;
      stamp(
        grid,
        rx,
        ry,
        ROCK,
        deepHere ? { h: 'deepRock', l: 'deepRock', k: 'outline' } : { h: 'dirtHi', l: 'dirtLight', k: 'outline' },
        inSoil,
      );
    }
  }

  // Grass: drips over the soil, bumps on top, curls over open sides.
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (depth[y * cols + x] !== 0) continue;
      const r = rand();
      if (r < 0.55) {
        const len = 1 + Math.floor(rand() * 3);
        for (let i = 0; i < len; i++) if (isSolid(x, y + 3 + i)) grid.set(x, y + 3 + i, i === len - 1 ? 'grassDark' : 'grass');
      }
      if (rand() < 0.3) grid.setIfEmpty(x, y - 1, rand() < 0.5 ? 'grassMid' : 'grassLight');
      if (rand() < 0.06) {
        grid.setIfEmpty(x, y - 1, 'grassMid');
        grid.setIfEmpty(x, y - 2, 'grassLight');
      }
      for (const dir of [-1, 1]) {
        if (isSolid(x + dir, y)) continue;
        grid.setIfEmpty(x + dir, y, 'grass');
        grid.setIfEmpty(x + dir, y + 1, 'grass');
        grid.setIfEmpty(x + dir, y + 2, 'grassDark');
        if (rand() < 0.6) grid.setIfEmpty(x + dir, y + 3, 'grassDark');
      }
    }
  }
}

function vine(grid: Grid, x: number, y: number, len: number, rand: () => number) {
  const phase = rand() * 6;
  for (let i = 0; i < len; i++) {
    const sway = Math.round(Math.sin(i * 0.3 + phase) * 2);
    grid.setIfEmpty(x + sway, y + i, 'vine');
    if (i % 3 === 1) grid.setIfEmpty(x + sway + (rand() < 0.5 ? -1 : 1), y + i, 'vineLeaf');
  }
  grid.setIfEmpty(x + Math.round(Math.sin(len * 0.3 + phase) * 2), y + len, 'vineLeaf');
}

/** Floating island: mossy top, dirt body tapering to a rounded underside, vines. */
function paintIsland(grid: Grid, p: Platform, rand: () => number) {
  const { x, y, w, h } = cells(p);
  const depthRows = Math.max(h + 2, 10);
  const span = (r: number) => {
    if (r < 3) return { a: x - (r < 2 ? 1 : 0), b: x + w - 1 + (r < 2 ? 1 : 0) };
    const t = (r - 3) / (depthRows - 3);
    const inset = Math.round(t * t * w * 0.34) + (r === depthRows - 1 ? 1 : 0);
    return { a: x + inset, b: x + w - 1 - inset };
  };

  for (let r = 0; r < depthRows; r++) {
    const { a, b } = span(r);
    for (let cx = a; cx <= b; cx++) {
      let c: C;
      if (r === 0) c = 'grassLight';
      else if (r === 1) c = rand() < 0.25 ? 'grassMid' : 'grass';
      else if (r === 2) c = 'grassDark';
      else if (cx === a || cx === b || r === depthRows - 1) c = 'outline';
      else if (r === 3 || cx === a + 1 || cx === b - 1 || r === depthRows - 2) c = 'dirtDark';
      else c = 'dirt';
      grid.set(cx, y + r, c);
    }
  }
  // Rocks in the body.
  for (let r = 4; r < depthRows - 2; r += 3) {
    const { a, b } = span(r + 1);
    for (let cx = a + 2 + Math.floor(rand() * 2); cx + 3 < b; cx += 4) {
      grid.set(cx, y + r, 'dirtHi');
      grid.set(cx + 1, y + r, 'dirtLight');
      grid.set(cx, y + r + 1, 'dirtLight');
      grid.set(cx + 1, y + r + 1, 'dirtLight');
      grid.set(cx + 2, y + r + 1, 'outline');
    }
  }
  // Grass drips + bumps.
  for (let cx = x; cx < x + w; cx++) {
    if (rand() < 0.55) {
      const len = 1 + Math.floor(rand() * 2);
      for (let i = 0; i < len; i++) grid.set(cx, y + 3 + i, i === len - 1 ? 'grassDark' : 'grass');
    }
    if (rand() < 0.3) grid.setIfEmpty(cx, y - 1, rand() < 0.5 ? 'grassMid' : 'grassLight');
  }
  for (const side of [x - 1, x + w]) {
    grid.setIfEmpty(side, y + 2, 'grassDark');
    if (rand() < 0.7) grid.setIfEmpty(side, y + 3, 'grassDark');
  }
  // Vines from the underside.
  for (let cx = x + 2 + Math.floor(rand() * 3); cx < x + w - 2; cx += 4 + Math.floor(rand() * 4)) {
    let bottom = depthRows - 1;
    while (bottom > 3) {
      const { a, b } = span(bottom);
      if (cx >= a && cx <= b) break;
      bottom--;
    }
    if (rand() < 0.75) vine(grid, cx, y + bottom + 1, 5 + Math.floor(rand() * 12), rand);
  }
}

export function buildTerrain(level: LoadedLevel): { color: string; path: SkPath }[] {
  const cols = Math.ceil(level.bounds.w / ART_PX) + 2;
  const rows = Math.ceil(level.bounds.h / ART_PX);
  const grid = new Grid(cols, rows);
  const rand = seededRandom(1337 + level.id);

  paintSolidEarth(grid, level.platforms.filter((p) => !isIsland(p)), rand);
  for (const p of level.platforms.filter(isIsland)) paintIsland(grid, p, rand);

  return pixelLayers(PALETTE, KEYS, ART_PX, (add) => {
    for (let y = 0; y < rows; y++) {
      let x = 0;
      while (x < cols) {
        const v = grid.data[y * cols + x];
        let end = x + 1;
        while (end < cols && grid.data[y * cols + end] === v) end++;
        if (v) add(KEYS[v - 1], x, y, end - x, 1);
        x = end;
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Decorations: ferns and mossy boulders on the ground (behind the player)
// ---------------------------------------------------------------------------

const DECOR = {
  fernDark: '#2C6427',
  fern: '#4F9A3A',
  fernLight: '#78BE4D',
  stoneDark: '#4C5752',
  stone: '#76837C',
  stoneLight: '#A0ADA5',
  moss: '#5E9D36',
} as const;
type D = keyof typeof DECOR;

const FERN = ['..l...l..', '.f.l.l.f.', 'f.f.D.f.f', '.ff.D.ff.', '..fDDDf..', '...DDD...'];
const BOULDER = ['...mmm...', '..mmmmm..', '.sLmsss..', 'sLssssss.', 'ssssssSS.', '.SSSSSS..'];

export function buildDecor(level: LoadedLevel): { color: string; path: SkPath }[] {
  const rand = seededRandom(4242 + level.id);
  const px = ART_PX;
  // Keep decor clear of hazards, the goal and the spawn point.
  const blocked = [
    ...level.hazards.map((h) => [h.x - 24, h.x + h.w + 24]),
    [level.goal.x - 70, level.goal.x + 80],
    [level.spawn.x - 40, level.spawn.x + 60],
  ];
  const free = (x0: number, x1: number) => blocked.every(([a, b]) => x1 < a || x0 > b);

  return pixelLayers(DECOR, Object.keys(DECOR) as D[], px, (add) => {
    for (const p of level.platforms) {
      if (isIsland(p) || p.w < 4 * 32) continue;
      let x = p.x + 40 + rand() * 80;
      while (x < p.x + p.w - 60) {
        const boulder = rand() < 0.3;
        const art = boulder ? BOULDER : FERN;
        const wPx = art[0].length * px;
        if (free(x, x + wPx)) {
          const cx = Math.round(x / px);
          const cy = Math.round(p.y / px) - art.length + 1;
          const map: Record<string, D> = boulder
            ? { m: 'moss', s: 'stone', L: 'stoneLight', S: 'stoneDark' }
            : { f: 'fern', l: 'fernLight', D: 'fernDark' };
          art.forEach((row, dy) => {
            for (let dx = 0; dx < row.length; dx++) {
              const k = map[row[dx]];
              if (k) add(k, cx + dx, cy + dy);
            }
          });
        }
        x += 140 + rand() * 260;
      }
    }
  });
}

/** Narrow pits between ground pieces get a dark ravine behind them (world px). */
export function ravines(level: LoadedLevel): { x: number; y: number; w: number; h: number }[] {
  const ground = level.platforms.filter((p) => p.kind === 'ground').sort((a, b) => a.x - b.x);
  const out: { x: number; y: number; w: number; h: number }[] = [];
  for (let i = 0; i + 1 < ground.length; i++) {
    const a = ground[i];
    const b = ground[i + 1];
    const gap = b.x - (a.x + a.w);
    if (gap > 0 && gap <= 5 * 32) {
      const top = Math.min(a.y, b.y) + 16;
      out.push({ x: a.x + a.w, y: top, w: gap, h: level.bounds.h - top });
    }
  }
  return out;
}
