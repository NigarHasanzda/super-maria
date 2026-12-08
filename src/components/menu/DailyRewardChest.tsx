import { Canvas, Path } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { DAILY_REWARD_COINS, useGameStore } from '../../store/useGameStore';
import { colors } from '../../theme/colors';
import { numberText } from '../../theme/fonts';
import { pixelLayers } from '../ui/pixelArt';

const PALETTE = {
  outline: '#3E2614',
  wood: '#A0703F',
  woodLight: '#BE8A55',
  woodDark: '#6A4326',
  inside: '#24150A',
  gold: '#F4CF4A',
  goldShade: '#C99A22',
  keyhole: '#2A1A0E',
} as const;
type C = keyof typeof PALETTE;
const ORDER: C[] = ['outline', 'inside', 'wood', 'woodDark', 'woodLight', 'goldShade', 'gold', 'keyhole'];

const COLS = 18;
const ROWS = 15;

/** Pixel-art treasure chest: closed (reward waiting) or open (claimed today). */
function chestLayers(open: boolean, px: number) {
  return pixelLayers(PALETTE, ORDER, px, (add) => {
    // Body (rows 7-14)
    add('outline', 1, 7, 16, 8);
    add('wood', 2, 8, 14, 6);
    add('woodDark', 2, 13, 14, 1);
    if (open) {
      // Lid flipped back: a thin dark plank on top, dark interior below.
      add('outline', 1, 1, 16, 5);
      add('woodDark', 2, 2, 14, 3);
      add('woodLight', 2, 2, 14, 1);
      add('outline', 1, 5, 16, 3);
      add('inside', 2, 6, 14, 2);
    } else {
      // Lid (rows 1-7), rounded top corners.
      add('outline', 2, 1, 14, 1);
      add('outline', 1, 2, 16, 6);
      add('woodLight', 2, 2, 14, 1);
      add('wood', 2, 3, 14, 4);
      add('outline', 1, 7, 16, 1);
      // Lock plate + keyhole.
      add('goldShade', 7, 6, 4, 4);
      add('gold', 7, 6, 4, 3);
      add('keyhole', 8, 7, 2, 2);
    }
    // Metal bands.
    for (const x of [4, 13]) {
      add('goldShade', x, open ? 8 : 2, 1, open ? 6 : 12);
      add('gold', x, open ? 8 : 2, 1, 1);
    }
  });
}

interface Props {
  /** Art-pixel size in screen px. */
  px?: number;
}

export const DailyRewardChest = memo(function DailyRewardChest({ px = 4 }: Props) {
  const canClaim = useGameStore((s) => s.lastDailyClaimDate) !== todayKeyNow();
  const claim = useGameStore((s) => s.claimDailyReward);
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closed = useMemo(() => chestLayers(false, px), [px]);
  const opened = useMemo(() => chestLayers(true, px), [px]);
  const layers = canClaim ? closed : opened;

  // Gentle bob + glow while a reward is waiting.
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = canClaim
      ? withRepeat(withSequence(withTiming(-px, { duration: 500 }), withTiming(0, { duration: 500 })), -1)
      : withTiming(0);
  }, [canClaim, bob, px]);
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bob.value }] }));

  useEffect(() => () => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
  }, []);

  const showToast = (text: string) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text });
    toastTimer.current = setTimeout(() => setToast(null), 1600);
  };

  const onPress = () => {
    if (claim()) {
      if (haptics) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
      showToast(`+${DAILY_REWARD_COINS}`);
    } else {
      showToast('Come back tomorrow!');
    }
  };

  const w = COLS * px;
  const h = ROWS * px;

  return (
    <View>
      {toast ? (
        // Wide transparent lane so the pill isn't squeezed to the chest's width.
        <View pointerEvents="none" style={[styles.toastLane, { bottom: h + 8 }]}>
          <Animated.View key={toast.id} entering={ZoomIn.duration(180)} exiting={FadeOut.duration(250)} style={styles.toast}>
            {toast.text.startsWith('+') ? <View style={styles.coinDot} /> : null}
            <Text style={[styles.toastText, toast.text.startsWith('+') && styles.toastNumber]} numberOfLines={1}>
              {toast.text}
            </Text>
          </Animated.View>
        </View>
      ) : null}
      <Pressable
        onPress={onPress}
        hitSlop={10}
        accessibilityRole="button"
        accessibilityLabel={canClaim ? `Daily reward: claim ${DAILY_REWARD_COINS} coins` : 'Daily reward already claimed today'}
        style={({ pressed }) => [{ width: w, height: h, transform: [{ scale: pressed ? 0.92 : 1 }] }]}
      >
        {canClaim ? <View style={[styles.glow, { width: w * 1.1, height: h * 0.9, borderRadius: w }]} /> : null}
        <Animated.View style={bobStyle}>
          <Canvas style={{ width: w, height: h }}>
            {layers.map((l) => (
              <Path key={l.color} path={l.path} color={l.color} antiAlias={false} />
            ))}
          </Canvas>
        </Animated.View>
        {canClaim ? (
          <View style={[styles.badge, { right: -px, top: -px }]}>
            <Text style={styles.badgeText}>!</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
});

/** Re-evaluated each render so the chest re-arms after midnight on next render. */
function todayKeyNow() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 0,
    backgroundColor: 'rgba(244, 207, 74, 0.28)',
  },
  badge: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.heart,
    borderWidth: 1.5,
    borderColor: colors.iconOffWhite,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { color: colors.iconOffWhite, fontWeight: '800', fontSize: 13, lineHeight: 15 },
  toastLane: { position: 'absolute', left: 0, width: 240, alignItems: 'flex-start' },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(16, 40, 26, 0.9)',
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    minWidth: 70,
  },
  toastText: { color: colors.iconOffWhite, fontWeight: '800', fontSize: 17 },
  toastNumber: numberText,
  coinDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.coin, borderWidth: 2, borderColor: colors.coinShade },
});
