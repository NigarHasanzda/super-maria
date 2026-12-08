import { Group, LinearGradient, Path, Rect, Skia, vec, type SkPath } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { LevelData } from '../../types/game';

const PALETTES: Record<LevelData['background'], { sky: [string, string]; layers: [string, string, string] }> = {
  'forest-day': { sky: ['#9ED9C3', '#DDF1D2'], layers: ['#7FB58A', '#4F8D5E', '#2F6844'] },
  'forest-dusk': { sky: ['#E9A77B', '#F6D9A8'], layers: ['#8E8A6A', '#5D6E4E', '#34503A'] },
  'forest-night': { sky: ['#1C2A44', '#3A4F6B'], layers: ['#2C4A4A', '#1F3A35', '#132822'] },
};

/** Parallax factors: far layers move slower than the camera. */
const LAYERS = [
  { factor: 0.15, base: 0.55, amp: 0.08, step: 90 },
  { factor: 0.3, base: 0.66, amp: 0.06, step: 60 },
  { factor: 0.5, base: 0.78, amp: 0.05, step: 36 },
] as const;

/** Stepped (pixel-y) ridge path, built once per size; only its offset animates. */
function ridgePath(width: number, height: number, base: number, amp: number, step: number, seed: number): SkPath {
  const p = Skia.PathBuilder.Make();
  p.moveTo(0, height);
  for (let x = 0; x <= width + step; x += step) {
    const y = height * (base + Math.sin(x * 0.004 + seed) * amp + Math.sin(x * 0.011 + seed * 2) * amp * 0.4);
    const snapped = Math.round(y / 6) * 6;
    p.lineTo(x, snapped);
    p.lineTo(x + step, snapped);
  }
  p.lineTo(width + step, height);
  p.close();
  return p.build();
}

interface Props {
  width: number;
  height: number;
  /** Total level width in screen px (level px × scale). */
  scrollWidth: number;
  cameraX: SharedValue<number>;
  scale: number;
  variant: LevelData['background'];
}

export const ForestBackdrop = memo(function ForestBackdrop({ width, height, scrollWidth, cameraX, scale, variant }: Props) {
  const palette = PALETTES[variant];
  const paths = useMemo(
    () => LAYERS.map((l, i) => ridgePath(width + scrollWidth * l.factor, height, l.base, l.amp, l.step, i * 1.7)),
    [width, height, scrollWidth],
  );

  const t0 = useDerivedValue(() => [{ translateX: -cameraX.value * scale * LAYERS[0].factor }]);
  const t1 = useDerivedValue(() => [{ translateX: -cameraX.value * scale * LAYERS[1].factor }]);
  const t2 = useDerivedValue(() => [{ translateX: -cameraX.value * scale * LAYERS[2].factor }]);
  const transforms = [t0, t1, t2];

  return (
    <Group>
      <Rect x={0} y={0} width={width} height={height}>
        <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={palette.sky} />
      </Rect>
      {paths.map((path, i) => (
        <Group key={i} transform={transforms[i]}>
          <Path path={path} color={palette.layers[i]} />
        </Group>
      ))}
    </Group>
  );
});
