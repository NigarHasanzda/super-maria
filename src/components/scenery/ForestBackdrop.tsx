import { Group, Image, LinearGradient, Path, Rect, Skia, useImage, vec } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { IMAGES } from '../../assets';
import type { LevelData } from '../../types/game';

/** Mood tint per level background variant (the art itself is shared). */
const TINTS: Record<LevelData['background'], string | null> = {
  'forest-day': null,
  'forest-dusk': 'rgba(255, 140, 60, 0.22)',
  'forest-night': 'rgba(12, 24, 60, 0.5)',
};

/** Background scrolls at this fraction of the camera speed (depth illusion). */
const PARALLAX = 0.2;
/** Soft green haze: pushes the art back so platforms, coins and hazards pop. */
const READABILITY_VEIL = 'rgba(200, 232, 205, 0.14)';

/** Diagonal sun shafts falling through the canopy (screen-fixed). */
function lightRays(width: number, height: number) {
  const p = Skia.PathBuilder.Make();
  const shafts: [number, number][] = [
    [0.42, 0.07],
    [0.53, 0.04],
    [0.6, 0.09],
  ];
  for (const [at, w] of shafts) {
    const x = width * at;
    p.moveTo(x, 0);
    p.lineTo(x + width * w, 0);
    p.lineTo(x + width * w - height * 0.55, height);
    p.lineTo(x - height * 0.55 - width * w * 0.6, height);
    p.close();
  }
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

/**
 * Same forest art as the title screen, fitted to the screen height and
 * repeated as alternating mirrored copies, so the seams always match and
 * any level length is covered. Only the group offset animates.
 */
export const ForestBackdrop = memo(function ForestBackdrop({ width, height, scrollWidth, cameraX, scale, variant }: Props) {
  const image = useImage(IMAGES.menuBackground);
  const rays = useMemo(() => lightRays(width, height), [width, height]);
  const offset = useDerivedValue(() => [{ translateX: -cameraX.value * scale * PARALLAX }]);

  if (!image) return <Rect x={0} y={0} width={width} height={height} color="#9ED9C3" />;

  const tileW = (height * image.width()) / image.height();
  const tiles = Math.ceil((width + scrollWidth * PARALLAX) / tileW) + 1;
  const tint = TINTS[variant];

  return (
    <Group>
      <Group transform={offset}>
        {Array.from({ length: tiles }, (_, i) => {
          const x = i * tileW;
          const mirrored = i % 2 === 1;
          return (
            <Group key={i} transform={mirrored ? [{ translateX: x + tileW }, { scaleX: -1 }] : [{ translateX: x }]}>
              <Image image={image} x={0} y={0} width={tileW} height={height} fit="fill" />
            </Group>
          );
        })}
      </Group>
      <Rect x={0} y={0} width={width} height={height} color={READABILITY_VEIL} />
      {variant === 'forest-night' ? null : (
        <Path path={rays} opacity={0.14}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={['rgba(255,250,200,0.9)', 'rgba(255,250,200,0)']} />
        </Path>
      )}
      {/* Darker, greener floor of the forest */}
      <Rect x={0} y={height * 0.55} width={width} height={height * 0.45}>
        <LinearGradient start={vec(0, height * 0.55)} end={vec(0, height)} colors={['rgba(20,50,30,0)', 'rgba(20,50,30,0.28)']} />
      </Rect>
      {tint ? <Rect x={0} y={0} width={width} height={height} color={tint} /> : null}
    </Group>
  );
});
