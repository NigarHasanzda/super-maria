import {
  Atlas,
  Circle,
  FilterMode,
  Group,
  Image,
  MipmapMode,
  Oval,
  Path,
  RadialGradient,
  Rect,
  Skia,
  useImage,
  vec,
  type SkImage,
} from '@shopify/react-native-skia';
import { memo, useMemo } from 'react';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';
import { IMAGES } from '../../assets';
import { TILE_SIZE } from '../../config/physics';
import type { LoadedLevel } from '../../game/engine/levelLoader';
import { colors } from '../../theme/colors';
import type { Hazard } from '../../types/game';
import { pixelLayers } from '../ui/pixelArt';
import { buildDecor, buildTerrain, ravines } from './terrainArt';
import { buildTileLayout, viewBottom } from './tileLayout';

/**
 * Static level geometry (world px).
 *
 * Main look: sprites from the forest tileset (tileLayout.ts) drawn with ONE
 * Skia <Atlas> call — ground tiles, islands, stakes, flag, lamp, signs,
 * plants. While the atlas image decodes (a moment at most), the procedural
 * pixel-art terrain (terrainArt.ts) stands in.
 *
 * React only re-renders this when a coin/star is collected; spin and pulse
 * animations run on the UI thread from the frame clock.
 */

/** Smooth downscaling for the hi-res tileset art. */
const SMOOTH = { filter: FilterMode.Linear, mipmap: MipmapMode.Linear } as const;

/** Sharpened wooden stakes (two-tone), or green thorns. */
function stakePaths(h: Hazard) {
  const dark = Skia.PathBuilder.Make();
  const light = Skia.PathBuilder.Make();
  const teeth = Math.max(1, Math.round(h.w / (TILE_SIZE / 3)));
  const tw = h.w / teeth;
  for (let i = 0; i < teeth; i++) {
    const tall = i % 2 === 0 ? 0 : h.h * 0.25;
    const x0 = h.x + i * tw + tw * 0.1;
    const x1 = h.x + (i + 1) * tw - tw * 0.1;
    const mid = (x0 + x1) / 2;
    dark.moveTo(x0, h.y + h.h);
    dark.lineTo(mid, h.y + tall);
    dark.lineTo(x1, h.y + h.h);
    dark.close();
    light.moveTo(x0, h.y + h.h);
    light.lineTo(mid, h.y + tall);
    light.lineTo(mid, h.y + h.h);
    light.close();
  }
  return { dark: dark.build(), light: light.build() };
}

const HazardShape = memo(function HazardShape({ h, bottom }: { h: Hazard; bottom: number }) {
  const paths = useMemo(() => (h.kind === 'water' ? null : stakePaths(h)), [h]);
  if (h.kind === 'water' || !paths) {
    return (
      <Group>
        <Rect x={h.x} y={h.y} width={h.w} height={bottom - h.y} color="#24525A" />
        <Rect x={h.x} y={h.y} width={h.w} height={4} color="#5FA3A0" />
        <Rect x={h.x + 6} y={h.y + 9} width={h.w * 0.3} height={2} color="#4C8A88" />
        <Rect x={h.x + h.w * 0.55} y={h.y + 15} width={h.w * 0.25} height={2} color="#4C8A88" />
      </Group>
    );
  }
  const thorns = h.kind === 'thorns';
  return (
    <Group>
      <Path path={paths.dark} color={thorns ? '#3B6A2A' : '#8A6440'} />
      <Path path={paths.light} color={thorns ? '#5E8F3E' : '#D8B888'} />
    </Group>
  );
});

const LANTERN = { k: '#1E1A16', m: '#4A4440', l: '#6E6660', g: '#FFD36A', w: '#FFF6D0' } as const;
const LANTERN_ORDER = ['k', 'm', 'l', 'g', 'w'] as const;

const GoalFlag = memo(function GoalFlag({ level }: { level: LoadedLevel }) {
  const g = level.goal;
  const flag = useMemo(() => {
    // Swallowtail pennant.
    const p = Skia.PathBuilder.Make();
    p.moveTo(g.x + 15, g.y + 8);
    p.lineTo(g.x + 56, g.y + 12);
    p.lineTo(g.x + 44, g.y + 22);
    p.lineTo(g.x + 56, g.y + 32);
    p.lineTo(g.x + 15, g.y + 34);
    p.close();
    return p.build();
  }, [g]);
  const lantern = useMemo(
    () =>
      pixelLayers(LANTERN, LANTERN_ORDER, 3, (add) => {
        add('k', 3, 0, 3, 1);
        add('k', 2, 1, 5, 2);
        add('m', 3, 1, 3, 1);
        add('k', 1, 3, 7, 9);
        add('g', 2, 4, 5, 6);
        add('m', 2, 4, 1, 6);
        add('w', 4, 6, 1, 3);
        add('l', 1, 3, 7, 1);
        add('k', 0, 12, 9, 2);
        add('m', 1, 12, 7, 1);
      }),
    [],
  );
  const lx = g.x - 40;
  const ly = g.y + g.h - 42;
  return (
    <Group>
      {/* Lantern glow + body */}
      <Circle cx={lx + 13} cy={ly + 22} r={34}>
        <RadialGradient c={vec(lx + 13, ly + 22)} r={34} colors={['rgba(255,211,106,0.45)', 'rgba(255,211,106,0)']} />
      </Circle>
      <Group transform={[{ translateX: lx }, { translateY: ly }]}>
        {lantern.map((l) => (
          <Path key={l.color} path={l.path} color={l.color} antiAlias={false} />
        ))}
      </Group>
      {/* Pole with base, gold knob and green pennant */}
      <Rect x={g.x + 4} y={g.y + g.h - 6} width={18} height={6} color="#6A4326" />
      <Rect x={g.x + 10} y={g.y} width={5} height={g.h} color="#C9D1D4" />
      <Rect x={g.x + 13} y={g.y} width={2} height={g.h} color="#8C979B" />
      <Circle cx={g.x + 12.5} cy={g.y} r={5} color={colors.coin} />
      <Path path={flag} color="#4E9F45" />
      <Rect x={g.x + 15} y={g.y + 8} width={38} height={4} color="#6FC062" />
    </Group>
  );
});

type Spin = Readonly<SharedValue<{ scaleX: number }[]>>;
type Pulse = Readonly<SharedValue<{ scale: number }[]>>;

/** Coin spinning around its vertical axis (shared spin transform, own pivot). */
const COIN_H = 26;
const POTION_H = 30;
const STAR_H = 30;

const Coin = memo(function Coin({ x, y, spin, image }: { x: number; y: number; spin: Spin; image: SkImage | null }) {
  if (image) {
    const w = (COIN_H * image.width()) / image.height();
    return (
      <Group origin={vec(x, y)} transform={spin}>
        <Image image={image} x={x - w / 2} y={y - COIN_H / 2} width={w} height={COIN_H} sampling={SMOOTH} />
      </Group>
    );
  }
  return (
    <Group origin={vec(x, y)} transform={spin}>
      <Oval x={x - 11} y={y - 13} width={22} height={26} color="#7A4E0A" />
      <Oval x={x - 9.5} y={y - 11.5} width={19} height={23} color="#F6C93A" />
      <Oval x={x - 5} y={y - 8.5} width={10} height={17} color="#D99A1E" />
      <Rect x={x - 1.5} y={y - 6} width={3} height={12} color="#FFE07A" />
      <Rect x={x - 7.5} y={y - 6} width={2.5} height={8} color="#FFF4C0" />
    </Group>
  );
});

function starPath(x: number, y: number, outer: number, inner: number) {
  const p = Skia.PathBuilder.Make();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) p.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    else p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  p.close();
  return p.build();
}

/** Star that gently grows and shrinks (shared pulse transform, own pivot). */
const StarShape = memo(function StarShape({
  x,
  y,
  pulse,
  glow,
  image,
}: {
  x: number;
  y: number;
  pulse: Pulse;
  glow: Readonly<SharedValue<number>>;
  image: SkImage | null;
}) {
  const paths = useMemo(
    () => ({ rim: starPath(x, y, 15, 7), body: starPath(x, y, 12, 5.5), shine: starPath(x - 2, y - 2, 5, 2.5) }),
    [x, y],
  );
  if (image) {
    const w = (STAR_H * image.width()) / image.height();
    return (
      <Group origin={vec(x, y)} transform={pulse}>
        <Circle cx={x} cy={y} r={20} color="#FFE9A0" opacity={glow} />
        <Image image={image} x={x - w / 2} y={y - STAR_H / 2} width={w} height={STAR_H} sampling={SMOOTH} />
      </Group>
    );
  }
  return (
    <Group origin={vec(x, y)} transform={pulse}>
      <Circle cx={x} cy={y} r={18} color="#FFE9A0" opacity={glow} />
      <Path path={paths.rim} color="#9A6A10" />
      <Path path={paths.body} color="#FFD54A" />
      <Path path={paths.shine} color="#FFF6C2" />
    </Group>
  );
});

interface Props {
  level: LoadedLevel;
  collected: ReadonlySet<string>;
  /** Game clock (ms), advanced every frame by the engine. */
  clockMs: SharedValue<number>;
}

/** One full coin turn / one star breath, in ms. */
const COIN_SPIN_MS = 1100;
const STAR_PULSE_MS = 1200;

export const LevelRenderer = memo(function LevelRenderer({ level, collected, clockMs }: Props) {
  // Computed on the UI thread from the frame clock: no React re-renders.
  const spin = useDerivedValue(() => {
    const c = Math.cos((clockMs.value / COIN_SPIN_MS) * Math.PI * 2);
    // Never fully flat: at the edge-on moment a thin gold sliver stays visible.
    return [{ scaleX: Math.sign(c || 1) * Math.max(Math.abs(c), 0.14) }];
  });
  const pulse = useDerivedValue(() => [{ scale: 1 + 0.16 * Math.sin((clockMs.value / STAR_PULSE_MS) * Math.PI * 2) }]);
  const glow = useDerivedValue(() => 0.22 + 0.16 * Math.sin((clockMs.value / STAR_PULSE_MS) * Math.PI * 2));
  const atlas = useImage(IMAGES.tileAtlas);
  const coinImg = useImage(IMAGES.coin);
  const starImg = useImage(IMAGES.star);
  const potionImg = useImage(IMAGES.potion);
  // Potions float up and down so they read as a pickup.
  const float = useDerivedValue(() => [{ translateY: Math.sin((clockMs.value / 900) * Math.PI) * 3 }]);
  const bottom = viewBottom(level);
  const tiles = useMemo(() => buildTileLayout(level), [level]);
  // Fallback art, only built if the atlas isn't decoded yet.
  const terrain = useMemo(() => (atlas ? [] : buildTerrain(level)), [level, atlas]);
  const decor = useMemo(() => (atlas ? [] : buildDecor(level)), [level, atlas]);
  const pits = useMemo(() => ravines(level), [level]);
  const glowAt = tiles.lanternGlow;
  return (
    <Group>
      {pits.map((r, i) => (
        <Group key={i}>
          <Rect x={r.x} y={r.y} width={r.w} height={bottom - r.y} color="#1A130B" />
          <Rect x={r.x} y={r.y} width={r.w} height={24} color="#2A2014" />
        </Group>
      ))}
      {level.hazards.map((h) => (atlas && h.kind !== 'water' ? null : <HazardShape key={h.id} h={h} bottom={bottom} />))}
      {atlas ? (
        <Group>
          {glowAt ? (
            <Circle cx={glowAt.x} cy={glowAt.y} r={40}>
              <RadialGradient c={vec(glowAt.x, glowAt.y)} r={40} colors={['rgba(255,214,120,0.5)', 'rgba(255,214,120,0)']} />
            </Circle>
          ) : null}
          <Atlas image={atlas} sprites={tiles.batch.sprites} transforms={tiles.batch.transforms} sampling={SMOOTH} />
        </Group>
      ) : (
        <Group>
          {decor.map((l) => (
            <Path key={l.color} path={l.path} color={l.color} antiAlias={false} />
          ))}
          {terrain.map((l) => (
            <Path key={l.color} path={l.path} color={l.color} antiAlias={false} />
          ))}
          <GoalFlag level={level} />
        </Group>
      )}
      {level.coins.map((c) =>
        collected.has(c.id) ? null : <Coin key={c.id} x={c.x} y={c.y} spin={spin} image={coinImg} />,
      )}
      {potionImg ? (
        <Group transform={float}>
          {level.potions.map((h) =>
            collected.has(h.id) ? null : (
              <Group key={h.id}>
                <Circle cx={h.x} cy={h.y} r={17}>
                  <RadialGradient c={vec(h.x, h.y)} r={17} colors={['rgba(255,120,130,0.45)', 'rgba(255,120,130,0)']} />
                </Circle>
                <Image image={potionImg} x={h.x - (POTION_H * 167) / 241 / 2} y={h.y - POTION_H / 2} width={(POTION_H * 167) / 241} height={POTION_H} sampling={SMOOTH} />
              </Group>
            ),
          )}
        </Group>
      ) : null}
      {level.stars.map((s) =>
        collected.has(s.id) ? null : <StarShape key={s.id} x={s.x} y={s.y} pulse={pulse} glow={glow} image={starImg} />,
      )}
    </Group>
  );
});
