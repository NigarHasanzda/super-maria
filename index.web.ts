/**
 * Web entry. Skia's web build reads `global.CanvasKit` once, at import time,
 * so CanvasKit (WASM, served from /public) must finish loading BEFORE any
 * module that imports Skia is evaluated. Hence the dynamic import below.
 */
// Expo's runtime setup installs Metro's async bundle loader (normally pulled
// in by expo-router/entry), so the dynamic import below can fetch the app bundle.
import 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

LoadSkiaWeb({ locateFile: (file: string) => `/${file}` })
  // @ts-expect-error: side-effect entry module ships without type declarations
  .then(() => import('expo-router/entry'))
  .catch((e: unknown) => console.error('Failed to load CanvasKit', e));
