import { Circle, Group, Path, Rect, Skia } from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { TILE_SIZE } from '../../config/physics';
import type { LoadedLevel } from '../../game/engine/levelLoader';
import { colors } from '../../theme/colors';
import type { Hazard, Platform } from '../../types/game';

/**
 * Static level geometry (world px). Rendered once; React only re-renders
 * it when the `collected` set changes (a coin/star was picked up).
 *
 * Swap the Rect-based drawing for tile images / a Skia Atlas when final
 * tilesets arrive. Engine and JSON stay unchanged.
 */

const PlatformShape = memo(function PlatformShape({ p }: { p: Platform }) {
  switch (p.kind) {
    case 'ground':
    case 'grass':
      return (
        <Group>
          <Rect x={p.x} y={p.y} width={p.w} height={p.h} color={colors.ground} />
          <Rect x={p.x} y={p.y + p.h - 6} width={p.w} height={6} color={colors.groundDark} />
          <Rect x={p.x} y={p.y} width={p.w} height={10} color={colors.grass} />
          <Rect x={p.x} y={p.y} width={p.w} height={3} color={colors.grassLight} />
        </Group>
      );
    case 'wood':
      return (
        <Group>
          <Rect x={p.x} y={p.y} width={p.w} height={p.h} color={colors.wood} />
          <Rect x={p.x} y={p.y + p.h - 3} width={p.w} height={3} color={colors.groundDark} />
        </Group>
      );
    case 'stone':
      return (
        <Group>
          <Rect x={p.x} y={p.y} width={p.w} height={p.h} color={colors.stone} />
          <Rect x={p.x} y={p.y} width={p.w} height={4} color="#9AA79F" />
          <Rect x={p.x} y={p.y} width={3} height={p.h} color="#9AA79F" />
        </Group>
      );
  }
});

function spikePath(h: Hazard) {
  const path = Skia.PathBuilder.Make();
  const teeth = Math.max(1, Math.round(h.w / (TILE_SIZE / 2)));
  const tw = h.w / teeth;
  for (let i = 0; i < teeth; i++) {
    path.moveTo(h.x + i * tw, h.y + h.h);
    path.lineTo(h.x + i * tw + tw / 2, h.y);
    path.lineTo(h.x + (i + 1) * tw, h.y + h.h);
    path.close();
  }
  return path.build();
}

const HazardShape = memo(function HazardShape({ h }: { h: Hazard }) {
  const path = useMemo(() => (h.kind === 'water' ? null : spikePath(h)), [h]);
  if (h.kind === 'water') return <Rect x={h.x} y={h.y} width={h.w} height={h.h + TILE_SIZE} color={colors.water} opacity={0.85} />;
  return <Path path={path!} color={h.kind === 'thorns' ? '#5A7D3A' : colors.hazard} />;
});

const GoalFlag = memo(function GoalFlag({ level }: { level: LoadedLevel }) {
  const g = level.goal;
  const flag = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    p.moveTo(g.x + 14, g.y + 4);
    p.lineTo(g.x + 14 + 34, g.y + 16);
    p.lineTo(g.x + 14, g.y + 28);
    p.close();
    return p.build();
  }, [g]);
  return (
    <Group>
      <Rect x={g.x + 10} y={g.y} width={5} height={g.h} color={colors.flagPole} />
      <Circle cx={g.x + 12.5} cy={g.y} r={5} color={colors.coin} />
      <Path path={flag} color={colors.flag} />
    </Group>
  );
});

interface Props {
  level: LoadedLevel;
  collected: ReadonlySet<string>;
}

export const LevelRenderer = memo(function LevelRenderer({ level, collected }: Props) {
  return (
    <Group>
      {level.hazards.map((h) => (
        <HazardShape key={h.id} h={h} />
      ))}
      {level.platforms.map((p) => (
        <PlatformShape key={p.id} p={p} />
      ))}
      <GoalFlag level={level} />
      {level.coins.map((c) =>
        collected.has(c.id) ? null : (
          <Group key={c.id}>
            <Circle cx={c.x} cy={c.y} r={9} color={colors.coinShade} />
            <Circle cx={c.x - 1} cy={c.y - 1} r={7} color={colors.coin} />
          </Group>
        ),
      )}
      {level.stars.map((s) =>
        collected.has(s.id) ? null : <StarShape key={s.id} x={s.x} y={s.y} />,
      )}
    </Group>
  );
});

const StarShape = memo(function StarShape({ x, y }: { x: number; y: number }) {
  const path = useMemo(() => {
    const p = Skia.PathBuilder.Make();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 13 : 5.5;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) p.moveTo(px, py);
      else p.lineTo(px, py);
    }
    p.close();
    return p.build();
  }, [x, y]);
  return <Path path={path} color={colors.star} />;
});
