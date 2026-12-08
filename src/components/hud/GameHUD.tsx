import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { IMAGES } from '../../assets';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PLAYER } from '../../config/physics';
import type { HudState } from '../../game/hooks/useGameEngine';
import { useGameStore } from '../../store/useGameStore';
import { numberText } from '../../theme/fonts';
import type { InputState } from '../../types/game';
import type { IconName } from '../ui/GlassButton';
import { ControlButton } from './ControlButton';
import { HUD, HudGlass } from './HudGlass';

interface Props {
  hud: HudState;
  levelId: number;
  totalStars: number;
  input: InputState;
  onPause: () => void;
}

/**
 * In-game overlay:
 *   top-left  wood-framed glass panel (hearts, coins, stars) with a LEVEL tag
 *   top-right round glass Pause / Sound buttons
 *   bottom    ◀ ▶ pill on one side, ▲ jump + ▼ down on the other (swappable)
 * Re-renders only when HUD numbers change, never per frame.
 */
export const GameHUD = memo(function GameHUD({ hud, levelId, totalStars, input, onPause }: Props) {
  const insets = useSafeAreaInsets();
  const soundOn = useGameStore((s) => s.settings.sfxEnabled || s.settings.musicEnabled);
  const swap = useGameStore((s) => s.settings.swapControls);
  const base = CONTROL_SIZES[useGameStore((s) => s.settings.controlsSize)];
  const controlsOpacity = useGameStore((s) => s.settings.controlsOpacity);
  const toggleSound = useGameStore((s) => s.toggleSound);

  const padL = Math.max(insets.left, 16);
  const padR = Math.max(insets.right, 16);

  const padW = Math.round(base * 1.08);
  const padH = Math.round(base * 1.0);
  const move = (
    <HudGlass width={padW * 2 + 26} height={padH + 18} radius={(padH + 18) / 2.4} style={styles.dpad}>
      <View style={styles.dpadRow}>
        <ControlButton input={input} action="left" icon="menu-left" size={padW} height={padH} radius={18} accessibilityLabel="Move left" />
        <ControlButton input={input} action="right" icon="menu-right" size={padW} height={padH} radius={18} accessibilityLabel="Move right" />
      </View>
    </HudGlass>
  );

  // Jump sits higher and on the outer edge; Down is lower and inward.
  const jump = Math.round(base * 1.3);
  const down = Math.round(base * 1.1);
  const lift = Math.round(base * 0.75);
  const jumpBtn = (
    <View style={{ marginBottom: lift }}>
      <ControlButton input={input} action="jump" icon="menu-up" size={jump} accessibilityLabel="Jump" />
    </View>
  );
  const downBtn = <ControlButton input={input} action="down" icon="menu-down" size={down} accessibilityLabel="Down" />;
  const actions = (
    <View style={styles.actions}>
      {swap ? jumpBtn : downBtn}
      {swap ? downBtn : jumpBtn}
    </View>
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Top-left: stats panel */}
      <View style={[styles.statsWrap, { left: padL }]} pointerEvents="none">
        <View style={styles.woodFrame}>
          <View style={styles.statsGlass}>
            <View pointerEvents="none" style={styles.statsGloss} />
            <View style={styles.row}>
              {Array.from({ length: PLAYER.startLives }, (_, i) => (
                <Image
                  key={i}
                  source={IMAGES.heart}
                  style={[styles.heart, i >= hud.lives && styles.heartLost]}
                  tintColor={i < hud.lives ? undefined : '#3E4A44'}
                  contentFit="contain"
                />
              ))}
            </View>
            <View style={styles.row}>
              <Image source={IMAGES.coin} style={styles.coinIcon} contentFit="contain" />
              <Text style={styles.statText}>x{hud.coins}</Text>
            </View>
            <View style={styles.row}>
              <Image source={IMAGES.star} style={styles.starIcon} contentFit="contain" />
              <Text style={styles.statText}>
                {hud.stars}/{totalStars}
              </Text>
            </View>
          </View>
        </View>
        <View style={styles.tag}>
          <View style={styles.tagShine} />
          <Text style={styles.tagText}>LEVEL 1-{levelId}</Text>
        </View>
      </View>

      {/* Top-right */}
      <View style={[styles.topRight, { right: padR }]}>
        <RoundButton icon="pause" onPress={onPause} label="Pause" />
        <RoundButton
          icon={soundOn ? 'volume-high' : 'volume-off'}
          onPress={toggleSound}
          label={soundOn ? 'Mute sound' : 'Unmute sound'}
        />
      </View>

      {/* Bottom controls */}
      <View
        style={[styles.bottom, { left: padL, right: padR, bottom: Math.max(insets.bottom, 16), opacity: controlsOpacity }]}
        pointerEvents="box-none"
      >
        {swap ? actions : move}
        {swap ? move : actions}
      </View>
    </View>
  );
});

function RoundButton({ icon, onPress, label }: { icon: IconName; onPress: () => void; label: string }) {
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      onPress={() => {
        if (haptics) Haptics.selectionAsync().catch(() => {});
        onPress();
      }}
    >
      <HudGlass width={54} height={54} radius={27} pressed={pressed}>
        <MaterialCommunityIcons name={icon} size={28} color={HUD.icon} />
      </HudGlass>
    </Pressable>
  );
}

/** Base button size per Settings → Button size. */
const CONTROL_SIZES = { small: 56, medium: 66, large: 78 } as const;

const styles = StyleSheet.create({
  statsWrap: { position: 'absolute', top: 18 },
  woodFrame: {
    padding: 4,
    borderRadius: 30,
    backgroundColor: HUD.wood,
    borderWidth: 2,
    borderColor: HUD.woodDark,
    borderTopColor: HUD.woodLight,
  },
  statsGlass: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 22,
    height: 48,
    paddingHorizontal: 18,
    borderRadius: 25,
    backgroundColor: 'rgba(36, 86, 70, 0.88)',
    borderWidth: 2,
    borderColor: HUD.rim,
    overflow: 'hidden',
  },
  statsGloss: {
    position: 'absolute',
    top: 3,
    left: 14,
    right: 14,
    height: 12,
    borderRadius: 8,
    backgroundColor: HUD.gloss,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  heart: { width: 28, height: 25 },
  heartLost: { opacity: 0.7 },
  coinIcon: { width: 24, height: 27 },
  starIcon: { width: 28, height: 27 },
  statText: {
    color: HUD.text,
    fontSize: 22,
    ...numberText,
    textShadowColor: 'rgba(0,0,0,0.45)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 0,
  },
  tag: {
    position: 'absolute',
    top: -14,
    right: 26,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: HUD.wood,
    borderWidth: 2,
    borderColor: HUD.woodDark,
    overflow: 'hidden',
  },
  tagShine: { position: 'absolute', top: 0, left: 0, right: 0, height: 4, backgroundColor: HUD.woodLight },
  tagText: { color: HUD.woodText, fontSize: 14, letterSpacing: 1, ...numberText },
  topRight: { position: 'absolute', top: 14, flexDirection: 'row', gap: 12 },
  bottom: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  dpad: { alignItems: 'center', justifyContent: 'center' },
  dpadRow: { flexDirection: 'row', gap: 8 },
  actions: { flexDirection: 'row', gap: 16, alignItems: 'flex-end' },
});
