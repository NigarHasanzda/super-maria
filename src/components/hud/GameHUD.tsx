import { MaterialCommunityIcons } from '@expo/vector-icons';
import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { HudState } from '../../game/hooks/useGameEngine';
import { PLAYER } from '../../config/physics';
import { useGameStore } from '../../store/useGameStore';
import { colors } from '../../theme/colors';
import type { InputState } from '../../types/game';
import { GlassIconButton, glassStyle } from '../ui/GlassButton';
import { ControlButton } from './ControlButton';

interface Props {
  hud: HudState;
  totalStars: number;
  input: InputState;
  onPause: () => void;
}

/**
 * Translucent overlay: stats (top-left), sound/pause (top-right),
 * D-pad (bottom-left), jump/down (bottom-right). Swappable for lefties.
 * Re-renders only when HUD numbers change, never per frame.
 */
export const GameHUD = memo(function GameHUD({ hud, totalStars, input, onPause }: Props) {
  const insets = useSafeAreaInsets();
  const soundOn = useGameStore((s) => s.settings.sfxEnabled || s.settings.musicEnabled);
  const swap = useGameStore((s) => s.settings.swapControls);
  const base = CONTROL_SIZES[useGameStore((s) => s.settings.controlsSize)];
  const controlsOpacity = useGameStore((s) => s.settings.controlsOpacity);
  const toggleSound = useGameStore((s) => s.toggleSound);

  const padL = Math.max(insets.left, 16);
  const padR = Math.max(insets.right, 16);

  const move = (
    <View style={styles.cluster}>
      <ControlButton input={input} action="left" icon="chevron-left" size={base} accessibilityLabel="Move left" />
      <ControlButton input={input} action="right" icon="chevron-right" size={base} accessibilityLabel="Move right" />
    </View>
  );
  const actions = (
    <View style={[styles.cluster, styles.actions]}>
      <ControlButton input={input} action="down" icon="chevron-down" size={Math.round(base * 0.83)} accessibilityLabel="Down" />
      <ControlButton input={input} action="jump" icon="chevron-up" size={Math.round(base * 1.17)} accessibilityLabel="Jump" />
    </View>
  );

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {/* Top-left stats */}
      <View style={[styles.stats, glassStyle.surface, { left: padL }]} pointerEvents="none">
        <View style={styles.row}>
          {Array.from({ length: PLAYER.startLives }, (_, i) => (
            <MaterialCommunityIcons
              key={i}
              name={i < hud.lives ? 'heart' : 'heart-outline'}
              size={20}
              color={i < hud.lives ? colors.heart : colors.textMuted}
            />
          ))}
        </View>
        <View style={styles.row}>
          <View style={styles.coinDot} />
          <Text style={styles.statText}>{hud.coins}</Text>
        </View>
        <View style={styles.row}>
          <MaterialCommunityIcons name="star" size={20} color={colors.star} />
          <Text style={styles.statText}>
            {hud.stars}/{totalStars}
          </Text>
        </View>
      </View>

      {/* Top-right */}
      <View style={[styles.topRight, { right: padR }]}>
        <GlassIconButton
          icon={soundOn ? 'volume-high' : 'volume-off'}
          size={44}
          onPress={toggleSound}
          accessibilityLabel={soundOn ? 'Mute sound' : 'Unmute sound'}
        />
        <GlassIconButton icon="pause" size={44} onPress={onPause} accessibilityLabel="Pause" />
      </View>

      {/* Bottom controls */}
      <View
        style={[styles.bottom, { left: padL, right: padR, bottom: Math.max(insets.bottom, 18), opacity: controlsOpacity }]}
        pointerEvents="box-none"
      >
        {swap ? actions : move}
        {swap ? move : actions}
      </View>
    </View>
  );
});

/** Base button diameter per Settings → Button size (Jump is larger, Down smaller). */
const CONTROL_SIZES = { small: 60, medium: 72, large: 86 } as const;

const styles = StyleSheet.create({
  stats: {
    position: 'absolute',
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    paddingHorizontal: 14,
    height: 40,
    borderRadius: 20,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  statText: { color: colors.iconOffWhite, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  coinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.coin,
    borderWidth: 2,
    borderColor: colors.coinShade,
  },
  topRight: { position: 'absolute', top: 10, flexDirection: 'row', gap: 10 },
  bottom: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  cluster: { flexDirection: 'row', gap: 18, alignItems: 'flex-end' },
  actions: { gap: 14 },
});
