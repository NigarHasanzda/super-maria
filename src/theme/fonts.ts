import { PixelifySans_700Bold } from '@expo-google-fonts/pixelify-sans';

/** Font assets loaded at startup (behind the splash screen). */
export const FONT_ASSETS = {
  PixelifySans_700Bold,
};

export const fonts = {
  pixelBold: 'PixelifySans_700Bold',
} as const;

/**
 * Numbers use a clean bold system face: in the pixel font a 5 reads like
 * an S/8, which matters for coin counts and prices.
 */
export const numberText = { fontWeight: '800', fontVariant: ['tabular-nums'] } as const;
