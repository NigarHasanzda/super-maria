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
} as const;

export const PRELOAD: number[] = Object.values(IMAGES);
