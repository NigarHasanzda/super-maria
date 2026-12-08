import { Canvas } from '@shopify/react-native-skia';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { ANIM_ID, HERO_SHEET } from '../../game/sprites/heroSprite';
import { SpriteAnimator } from './SpriteAnimator';

/**
 * The hero idling on the main menu. Same SpriteAnimator as gameplay, but
 * the clock is driven by a UI-thread frame callback (no game loop needed).
 */
export function MenuHero({ height = 150 }: { height?: number }) {
  // Size by on-screen height so any sheet resolution looks the same.
  const scale = height / HERO_SHEET.frameHeight;
  const zero = useSharedValue(0);
  const facing = useSharedValue(1);
  const animId = useSharedValue(ANIM_ID.idle);
  const clockMs = useSharedValue(0);

  useFrameCallback((info) => {
    clockMs.value = info.timeSinceFirstFrame;
  });

  const w = HERO_SHEET.frameWidth * scale;
  const h = HERO_SHEET.frameHeight * scale;

  return (
    <Canvas style={{ width: w, height: h }}>
      <SpriteAnimator
        sheet={HERO_SHEET}
        scale={scale}
        x={zero}
        y={zero}
        facing={facing}
        animId={animId}
        animStartMs={zero}
        clockMs={clockMs}
      />
    </Canvas>
  );
}
