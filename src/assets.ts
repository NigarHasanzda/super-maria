/**
 * Central registry of image assets. Everything in PRELOAD is downloaded and
 * cached while the splash screen is still visible, so screens never pop in
 * late (in Expo Go assets come over Wi-Fi from Metro; in release builds
 * they're on disk but still need loading/decoding).
 */
export const IMAGES = {
  /** 1920×1080 JPEG (~325 KB). Full-res source: assets/source/new-bg.png */
  menuBackground: require('../assets/backgrounds/new-bg.jpg'),
  heroSheet: require('../assets/sprites/hero.png'),
  /** High-res Maria for menus/UI (crisp when shown large). */
  heroSheetHd: require('../assets/sprites/hero_hd.png'),
  /** Forest tileset packed by scripts/extract-tileset.py (rects in src/game/tileAtlas.json). */
  tileAtlas: require('../assets/tiles/atlas.png'),
  // UI pieces cut from assets/sprites/detail-home.png by scripts/extract-ui.py
  coin: require('../assets/ui/coin.png'),
  star: require('../assets/ui/star.png'),
  heart: require('../assets/ui/heart.png'),
  potion: require('../assets/ui/potion.png'),
  chestClosed: require('../assets/ui/chest_closed.png'),
  chestOpen: require('../assets/ui/chest_open.png'),
  cardForestHoodie: require('../assets/ui/card_forest_hoodie.png'),
  cardAdventurer: require('../assets/ui/card_adventurer.png'),
  cardWinterJacket: require('../assets/ui/card_winter_jacket.png'),
  // Outfit sheets: imported from assets/sprites/*-clothes.png by scripts/import-sprite-sheet.py
  outfitForestHoodie: require('../assets/sprites/outfits/forest_hoodie.png'),
  outfitForestHoodieHd: require('../assets/sprites/outfits/forest_hoodie_hd.png'),
  outfitAdventurer: require('../assets/sprites/outfits/adventurer.png'),
  outfitAdventurerHd: require('../assets/sprites/outfits/adventurer_hd.png'),
  outfitWinterJacket: require('../assets/sprites/outfits/winter_jacket.png'),
  outfitWinterJacketHd: require('../assets/sprites/outfits/winter_jacket_hd.png'),
} as const;

export const PRELOAD: number[] = Object.values(IMAGES);
