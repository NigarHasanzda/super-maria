import type { AABB } from '../../types/game';

export function overlaps(a: AABB, b: AABB): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * Uniform-grid broad phase for static geometry. Built once per level;
 * queries return only nearby solids instead of scanning every platform,
 * so cost stays flat as levels grow.
 */
export class SpatialGrid<T extends AABB> {
  private readonly cells = new Map<number, T[]>();
  private readonly seen = new Set<T>();
  private readonly out: T[] = [];

  constructor(items: readonly T[], private readonly cellSize: number) {
    for (const item of items) {
      this.forEachCell(item, (key) => {
        let bucket = this.cells.get(key);
        if (!bucket) this.cells.set(key, (bucket = []));
        bucket.push(item);
      });
    }
  }

  /** Returns a reused array: do not keep a reference across calls. */
  query(area: AABB): readonly T[] {
    this.out.length = 0;
    this.seen.clear();
    this.forEachCell(area, (key) => {
      const bucket = this.cells.get(key);
      if (!bucket) return;
      for (const item of bucket) {
        if (!this.seen.has(item)) {
          this.seen.add(item);
          this.out.push(item);
        }
      }
    });
    return this.out;
  }

  private forEachCell(box: AABB, fn: (key: number) => void): void {
    const x0 = Math.floor(box.x / this.cellSize);
    const y0 = Math.floor(box.y / this.cellSize);
    const x1 = Math.floor((box.x + box.w) / this.cellSize);
    const y1 = Math.floor((box.y + box.h) / this.cellSize);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        // Pack (cx, cy) into one number key; supports up to 65k columns.
        fn(cy * 65536 + cx);
      }
    }
  }
}
