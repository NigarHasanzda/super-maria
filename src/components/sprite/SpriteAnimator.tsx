import { FilterMode, Group, Image, MipmapMode, rect, useImage } from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import type { SpriteSheetDef } from '../../game/sprites/heroSprite';

export interface SpriteAnimatorProps {
  sheet: SpriteSheetDef;
  /** Drawing scale (sprite px → canvas px). */
  scale: number;
  /** Top-left of the drawn frame in canvas coordinates. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** 1 = facing right, -1 = facing left (mirrored). */
  facing: SharedValue<number>;
  /** Index into sheet.animations. */
  animId: SharedValue<number>;
  /** Clock time (ms) when the current animation started. */
  animStartMs: SharedValue<number>;
  /** Current clock time (ms), advanced by the game loop. */
  clockMs: SharedValue<number>;
  /** Optional: force a frame (≥0), e.g. jump frame chosen from vertical velocity. */
  frameOverride?: SharedValue<number>;
  opacity?: SharedValue<number>;
}

const PIXEL_SAMPLING = { filter: FilterMode.Nearest, mipmap: MipmapMode.None } as const;

/**
 * Renders one frame of a sprite sheet inside a Skia <Canvas>.
 *
 * All per-frame work (frame selection, flipping, positioning) happens in
 * Reanimated derived values on the UI thread, so animating the sprite
 * causes zero React re-renders. The sheet is drawn once, clipped to a
 * single frame and offset to the active cell: cheap and pixel-perfect
 * with nearest-neighbour sampling.
 */
export const SpriteAnimator = memo(function SpriteAnimator({
  sheet,
  scale,
  x,
  y,
  facing,
  animId,
  animStartMs,
  clockMs,
  frameOverride,
  opacity,
}: SpriteAnimatorProps) {
  const image = useImage(sheet.source);
  const fw = sheet.frameWidth * scale;
  const fh = sheet.frameHeight * scale;
  const anims = sheet.animations;

  const cell = useDerivedValue(() => {
    const anim = anims[animId.value] ?? anims[0];
    let frame: number;
    const forced = frameOverride ? frameOverride.value : -1;
    if (forced >= 0) {
      frame = Math.min(forced, anim.frames - 1);
    } else {
      const elapsed = Math.max(0, clockMs.value - animStartMs.value);
      const raw = Math.floor((elapsed * anim.fps) / 1000);
      frame = anim.loop ? raw % anim.frames : Math.min(raw, anim.frames - 1);
    }
    return { col: anim.firstFrame + frame, row: anim.row };
  });

  // Flip around the frame's center by translating + negative scaleX.
  const transform = useDerivedValue(() => {
    const flip = facing.value < 0;
    return [{ translateX: x.value + (flip ? fw : 0) }, { translateY: y.value }, { scaleX: flip ? -1 : 1 }];
  });

  const imageX = useDerivedValue(() => -cell.value.col * fw);
  const imageY = useDerivedValue(() => -cell.value.row * fh);

  if (!image) return null;

  return (
    <Group transform={transform} opacity={opacity}>
      <Group clip={rect(0, 0, fw, fh)}>
        <Image
          image={image}
          x={imageX}
          y={imageY}
          width={sheet.sheetWidth * scale}
          height={sheet.sheetHeight * scale}
          fit="fill"
          sampling={PIXEL_SAMPLING}
        />
      </Group>
    </Group>
  );
});
