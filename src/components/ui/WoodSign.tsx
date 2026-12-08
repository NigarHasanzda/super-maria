import { Canvas, Path, Skia, type SkPath } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { memo, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useGameStore } from '../../store/useGameStore';
import { fonts } from '../../theme/fonts';

/**
 * Pixel-art wooden sign boards drawn on a coarse "art pixel" grid, so they
 * stay crisp at any screen size and match the sprites' pixel style.
 */

const WOOD = {
  outline: '#3E2614',
  base: '#A0703F',
  light: '#BE8A55',
  shade: '#7E5230',
  dark: '#6A4326',
  nail: '#9AA0A4',
  nailDark: '#4B4F52',
  text: '#F6EBD0',
  textShadow: '#4A2C16',
} as const;

const BOARD_COLS = 64;
const BOARD_ROWS = 16;
const TIP = 7; // arrow-tip length in art px

type Layer = keyof typeof WOOD;

/** Deterministic pseudo-random so the grain never changes between renders. */
function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

function buildLayers(paint: (add: (layer: Layer, x: number, y: number, w?: number, h?: number) => void) => void, px: number) {
  const builders = new Map<Layer, ReturnType<typeof Skia.PathBuilder.Make>>();
  const add = (layer: Layer, x: number, y: number, w = 1, h = 1) => {
    let b = builders.get(layer);
    if (!b) builders.set(layer, (b = Skia.PathBuilder.Make()));
    b.addRect(Skia.XYWHRect(x * px, y * px, w * px, h * px));
  };
  paint(add);
  // Draw order: later layers on top.
  const order: Layer[] = ['outline', 'base', 'dark', 'shade', 'light', 'nailDark', 'nail'];
  return order
    .filter((l) => builders.has(l))
    .map((l) => ({ color: WOOD[l], path: builders.get(l)!.build() as SkPath }));
}

function boardLayers(direction: 'left' | 'right', px: number, seed: number) {
  return buildLayers((add) => {
    const r = rand(seed);
    for (let row = 0; row < BOARD_ROWS; row++) {
      const dist = Math.abs(row + 0.5 - BOARD_ROWS / 2) / (BOARD_ROWS / 2);
      const inset = Math.round(dist * TIP);
      // Slightly ragged flat end for a hand-cut look.
      const ragged = r() < 0.25 ? 1 : 0;
      const x0 = direction === 'left' ? inset : ragged;
      const x1 = direction === 'left' ? BOARD_COLS - ragged : BOARD_COLS - inset;
      const w = x1 - x0;

      if (row === 0 || row === BOARD_ROWS - 1) {
        add('outline', x0, row, w);
        continue;
      }
      add('outline', x0, row);
      add('outline', x1 - 1, row);
      const layer: Layer = row === 1 ? 'light' : row >= BOARD_ROWS - 3 ? 'shade' : 'base';
      add(layer, x0 + 1, row, w - 2);
      // Wood grain streaks.
      if (row > 2 && row < BOARD_ROWS - 3 && r() < 0.55) {
        const len = 6 + Math.floor(r() * 16);
        const start = x0 + 3 + Math.floor(r() * Math.max(1, w - len - 6));
        add('dark', start, row, Math.min(len, x1 - 3 - start));
      }
    }
    // Nails near each end, vertically centered.
    const nailXs = direction === 'left' ? [TIP + 3, BOARD_COLS - 5] : [3, BOARD_COLS - TIP - 5];
    for (const nx of nailXs) {
      add('nail', nx, 7, 2, 2);
      add('nailDark', nx + 1, 8);
    }
  }, px);
}

interface WoodSignProps {
  label: string;
  direction: 'left' | 'right';
  /** Board height in screen px; width follows the pixel grid (4:1). */
  height: number;
  rotateDeg?: number;
  onPress: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
  seed?: number;
}

export const WoodSign = memo(function WoodSign({
  label,
  direction,
  height,
  rotateDeg = 0,
  onPress,
  accessibilityLabel,
  style,
  seed = 7,
}: WoodSignProps) {
  const px = height / BOARD_ROWS;
  const width = px * BOARD_COLS;
  const layers = useMemo(() => boardLayers(direction, px, seed), [direction, px, seed]);
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);
  // Center text on the flat part of the board (not the arrow tip).
  const textShift = ((direction === 'left' ? 1 : -1) * TIP * px) / 2;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={() => {
        if (haptics) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        onPress();
      }}
      hitSlop={6}
      style={({ pressed }) => [
        { width, height, transform: [{ rotate: `${rotateDeg}deg` }, { scale: pressed ? 0.94 : 1 }] },
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          <Canvas style={{ width, height }}>
            {layers.map((l) => (
              <Path key={l.color} path={l.path} color={l.color} antiAlias={false} />
            ))}
          </Canvas>
          <View style={[StyleSheet.absoluteFill, styles.center, { transform: [{ translateX: textShift }] }]}>
            <Text
              style={[
                styles.label,
                {
                  fontSize: height * 0.58,
                  textShadowOffset: { width: 0, height: px * 1.2 },
                },
                pressed && styles.pressed,
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {label}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
});

const POST_COLS = 6;

/** The vertical wooden post the signs hang on. */
export const SignPost = memo(function SignPost({ px, height }: { px: number; height: number }) {
  const rows = Math.ceil(height / px);
  const layers = useMemo(
    () =>
      buildLayers((add) => {
        const r = rand(99);
        add('outline', 0, 0, POST_COLS, 1);
        for (let row = 1; row < rows; row++) {
          add('outline', 0, row);
          add('outline', POST_COLS - 1, row);
          add('light', 1, row);
          add('base', 2, row, 2);
          add('shade', 4, row);
          if (r() < 0.12) add('dark', 2 + Math.floor(r() * 2), row, 1, 2);
        }
      }, px),
    [px, rows],
  );
  return (
    <Canvas style={{ width: POST_COLS * px, height }} pointerEvents="none">
      {layers.map((l) => (
        <Path key={l.color} path={l.path} color={l.color} antiAlias={false} />
      ))}
    </Canvas>
  );
});

export const SIGN_GRID = { boardCols: BOARD_COLS, boardRows: BOARD_ROWS, postCols: POST_COLS } as const;

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  label: {
    fontFamily: fonts.pixelBold,
    color: WOOD.text,
    letterSpacing: 1,
    textShadowColor: WOOD.textShadow,
    textShadowRadius: 0,
    includeFontPadding: false,
  },
  pressed: { color: '#FFFFFF' },
});
