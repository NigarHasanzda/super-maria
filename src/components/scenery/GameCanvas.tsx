import { Canvas, Group } from '@shopify/react-native-skia';
import { memo } from 'react';
import { useDerivedValue } from 'react-native-reanimated';
import type { useGameEngine } from '../../game/hooks/useGameEngine';
import { HERO_SCALE, HERO_SHEET } from '../../game/sprites/heroSprite';
import { SpriteAnimator } from '../sprite/SpriteAnimator';
import { ForestBackdrop } from './ForestBackdrop';
import { LevelRenderer } from './LevelRenderer';

type Engine = ReturnType<typeof useGameEngine>;

interface Props {
  engine: Engine;
  width: number;
  height: number;
}

/**
 * One Skia canvas for the whole game world. The world group is moved by
 * the camera shared value on the UI thread; nothing here re-renders per frame.
 */
export const GameCanvas = memo(function GameCanvas({ engine, width, height }: Props) {
  const { level, collected, scale, render: r } = engine;

  const worldTransform = useDerivedValue(() => [{ scale }, { translateX: -r.cameraX.value }]);

  // Plain object style: Skia's web Canvas forwards style to a DOM node, which rejects arrays.
  return (
    <Canvas style={{ position: 'absolute', top: 0, left: 0, width, height }}>
      <ForestBackdrop
        width={width}
        height={height}
        scrollWidth={level.bounds.w * scale}
        cameraX={r.cameraX}
        scale={scale}
        variant={level.background}
      />
      <Group transform={worldTransform}>
        <LevelRenderer level={level} collected={collected} />
        <SpriteAnimator
          sheet={HERO_SHEET}
          scale={HERO_SCALE}
          x={r.playerX}
          y={r.playerY}
          facing={r.facing}
          animId={r.animId}
          animStartMs={r.animStartMs}
          clockMs={r.clockMs}
          frameOverride={r.jumpFrame}
          opacity={r.playerOpacity}
        />
      </Group>
    </Canvas>
  );
});
