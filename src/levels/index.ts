import type { LevelData } from '../types/game';
import level1 from './level1.json';
import level2 from './level2.json';

/**
 * Level registry. To add a level: drop levelN.json in this folder and
 * append it here. No engine changes needed.
 *
 * JSON imports are widened to string/number by TS, so we assert to
 * LevelData; validateLevel() checks the shape at load time in dev.
 */
export const LEVELS: readonly LevelData[] = [level1, level2] as LevelData[];

export function getLevel(id: number): LevelData | undefined {
  return LEVELS.find((l) => l.id === id);
}

export const LEVEL_COUNT = LEVELS.length;
