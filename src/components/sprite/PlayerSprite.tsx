import { Canvas } from '@shopify/react-native-skia';
import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import { useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { getOutfit } from '../../game/outfits';
import { ANIM_ID, type SpriteSheetDef } from '../../game/sprites/heroSprite';
import { useGameStore } from '../../store/useGameStore';
import type { AnimationState } from '../../types/game';
import { SpriteAnimator } from './SpriteAnimator';

export type PlayerSpriteState = AnimationState; // 'idle' | 'run' | 'jump' | 'fall'
export type FacingDirection = 'left' | 'right';

interface PlayerSpriteProps {
  state: PlayerSpriteState;
  facing: FacingDirection;
  /** Display height in px; width follows the sheet's frame aspect ratio. */
  height?: number;
  /** Outfit to show. Defaults to the currently equipped outfit. */
  outfitId?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Standalone player sprite for UI (menus, level-complete screen, etc.).
 *
 * Frame slicing, per-state timing (idle 140ms, run 100ms, jump 120ms ×3,
 * fall = row 2 frame 3) and flipping come from the shared SpriteAnimator /
 * outfit sheet, so it always matches gameplay exactly.
 *
 * Why Skia instead of <View overflow:hidden> + <Image>: RN's Image can't do
 * nearest-neighbour scaling on iOS (pixel art turns blurry), and a
 * setInterval/useState animation re-renders React every frame. Here the
 * frame clock runs on the UI thread with zero React renders.
 */
export function PlayerSprite({ state, facing, height = 64, outfitId, style }: PlayerSpriteProps) {
  const equipped = useGameStore((s) => s.equippedOutfit);
  const outfit = getOutfit(outfitId ?? equipped);
  // High-res sheet when available: shrinking detailed art stays crisp; enlarging tiny frames goes soft.
  const sheet: SpriteSheetDef = outfit.uiSheet ?? outfit.sheet;
  const scale = height / sheet.frameHeight;
  const width = Math.round(sheet.frameWidth * scale);

  const zero = useSharedValue(0);
  const facingSv = useSharedValue(facing === 'left' ? -1 : 1);
  const animId = useSharedValue(ANIM_ID[state]);
  const animStartMs = useSharedValue(0);
  const clockMs = useSharedValue(0);

  useFrameCallback((info) => {
    clockMs.value = info.timeSinceFirstFrame;
  });

  // Restart the animation from its first frame whenever the state changes.
  useEffect(() => {
    animId.value = ANIM_ID[state];
    animStartMs.value = clockMs.value;
  }, [state, animId, animStartMs, clockMs]);

  useEffect(() => {
    facingSv.value = facing === 'left' ? -1 : 1;
  }, [facing, facingSv]);

  return (
    <View style={[{ width, height }, style]}>
      <Canvas style={{ width, height }}>
        <SpriteAnimator
          // Remount per outfit so the new sheet image is loaded, never the previous one.
          key={outfit.id}
          sheet={sheet}
          scale={scale}
          x={zero}
          y={zero}
          facing={facingSv}
          animId={animId}
          animStartMs={animStartMs}
          clockMs={clockMs}
        />
      </Canvas>
    </View>
  );
}

export default PlayerSprite;
