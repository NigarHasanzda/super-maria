import { IMAGES } from '../assets';
import { HERO_SHEET, HERO_SHEET_HD, type SpriteSheetDef } from './sprites/heroSprite';

/**
 * Outfit catalog. Prices are in coins.
 *
 * Adding art for an outfit (no other code changes):
 *   1. Put the raw sheet in assets/sprites/outfits/<id>-source.png
 *      (same pose layout as maria.png: idle 4 / run 6 / jump+fall 4).
 *   2. python3 scripts/import-sprite-sheet.py assets/sprites/outfits/<id>-source.png --name <id>
 *      → writes assets/sprites/outfits/<id>.png + src/game/sprites/outfits/<id>.meta.json
 *   3. Set `sheet: makeSheet(require('../../assets/sprites/outfits/<id>.png'), require('./sprites/outfits/<id>.meta.json'))`
 *      below. (Metro needs static require() calls, so this one line is manual.)
 *
 * Until then an outfit falls back to Maria's default sheet (`hasArt: false`).
 */
export interface OutfitDef {
  id: string;
  name: string;
  price: number;
  /** Gameplay-resolution sheet. */
  sheet: SpriteSheetDef;
  /** Optional high-res sheet for large UI display; falls back to `sheet`. */
  uiSheet?: SpriteSheetDef;
  /** False while the outfit still uses the fallback sprite sheet. */
  hasArt: boolean;
  /** Framed portrait card shown in the shop (from the UI sheet). */
  portrait?: number;
}

export const DEFAULT_OUTFIT_ID = 'default';

export const OUTFITS: readonly OutfitDef[] = [
  { id: DEFAULT_OUTFIT_ID, name: 'Classic', price: 0, sheet: HERO_SHEET, uiSheet: HERO_SHEET_HD, hasArt: true },
  { id: 'forest_hoodie', name: 'Forest Hoodie', price: 50, sheet: HERO_SHEET, uiSheet: HERO_SHEET_HD, hasArt: false, portrait: IMAGES.cardForestHoodie },
  { id: 'adventurer', name: 'Adventurer', price: 100, sheet: HERO_SHEET, uiSheet: HERO_SHEET_HD, hasArt: false, portrait: IMAGES.cardAdventurer },
  { id: 'winter_jacket', name: 'Winter Jacket', price: 150, sheet: HERO_SHEET, uiSheet: HERO_SHEET_HD, hasArt: false, portrait: IMAGES.cardWinterJacket },
];

/** Unknown ids (e.g. from an old save) fall back to the default outfit. */
export function getOutfit(id: string): OutfitDef {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}
