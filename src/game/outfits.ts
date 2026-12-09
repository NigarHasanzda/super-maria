import { IMAGES } from '../assets';
import { HERO_SHEET, HERO_SHEET_HD, makeSheet, type SpriteSheetDef } from './sprites/heroSprite';
import adventurerHdMeta from './sprites/outfits/adventurer_hd.meta.json';
import adventurerMeta from './sprites/outfits/adventurer.meta.json';
import forestHoodieHdMeta from './sprites/outfits/forest_hoodie_hd.meta.json';
import forestHoodieMeta from './sprites/outfits/forest_hoodie.meta.json';
import winterJacketHdMeta from './sprites/outfits/winter_jacket_hd.meta.json';
import winterJacketMeta from './sprites/outfits/winter_jacket.meta.json';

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
   (For the UI sheet, run it again with --name <id>_hd --height 240.)
 *
 * Until then an outfit falls back to Maria's default sheet (`hasArt: false`).
 *
 * The three shop outfits are imported from assets/sprites/{green,adventurer,winter}-clothes.png
 * twice each: gameplay size (default --height 56) and `<id>_hd` (--height 240) for the UI.
 * adventurer-clothes.png has a white background, so it needs --bg-light.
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
  {
    id: 'forest_hoodie',
    name: 'Forest Hoodie',
    price: 50,
    sheet: makeSheet(IMAGES.outfitForestHoodie, forestHoodieMeta),
    uiSheet: makeSheet(IMAGES.outfitForestHoodieHd, forestHoodieHdMeta),
    hasArt: true,
    portrait: IMAGES.cardForestHoodie,
  },
  {
    id: 'adventurer',
    name: 'Adventurer',
    price: 100,
    sheet: makeSheet(IMAGES.outfitAdventurer, adventurerMeta),
    uiSheet: makeSheet(IMAGES.outfitAdventurerHd, adventurerHdMeta),
    hasArt: true,
    portrait: IMAGES.cardAdventurer,
  },
  {
    id: 'winter_jacket',
    name: 'Winter Jacket',
    price: 150,
    sheet: makeSheet(IMAGES.outfitWinterJacket, winterJacketMeta),
    uiSheet: makeSheet(IMAGES.outfitWinterJacketHd, winterJacketHdMeta),
    hasArt: true,
    portrait: IMAGES.cardWinterJacket,
  },
];

/** Unknown ids (e.g. from an old save) fall back to the default outfit. */
export function getOutfit(id: string): OutfitDef {
  return OUTFITS.find((o) => o.id === id) ?? OUTFITS[0];
}
