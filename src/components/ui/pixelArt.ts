import { Skia, type SkPath } from '@shopify/react-native-skia';

export type AddPixels<K extends string> = (layer: K, x: number, y: number, w?: number, h?: number) => void;

/**
 * Builds one Skia path per palette color from rects on a coarse "art pixel"
 * grid. Draw the result with <Path antiAlias={false}> for crisp pixel art at
 * any screen size. `order` sets paint order (later = on top).
 */
export function pixelLayers<K extends string>(
  palette: Record<K, string>,
  order: readonly K[],
  px: number,
  paint: (add: AddPixels<K>) => void,
): { color: string; path: SkPath }[] {
  const builders = new Map<K, ReturnType<typeof Skia.PathBuilder.Make>>();
  const add: AddPixels<K> = (layer, x, y, w = 1, h = 1) => {
    let b = builders.get(layer);
    if (!b) builders.set(layer, (b = Skia.PathBuilder.Make()));
    b.addRect(Skia.XYWHRect(x * px, y * px, w * px, h * px));
  };
  paint(add);
  return order.filter((l) => builders.has(l)).map((l) => ({ color: palette[l], path: builders.get(l)!.build() }));
}

/** Deterministic pseudo-random, so generated details never change between renders. */
export function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
