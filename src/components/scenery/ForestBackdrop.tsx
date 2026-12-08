import { Group, Image, Rect, useImage } from '@shopify/react-native-skia';
import { memo } from 'react';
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
/** Light veil so platforms, coins and hazards read clearly over busy art. */
const READABILITY_VEIL = 'rgba(230, 245, 225, 0.12)';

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
      {tint ? <Rect x={0} y={0} width={width} height={height} color={tint} /> : null}
    </Group>
  );
});
