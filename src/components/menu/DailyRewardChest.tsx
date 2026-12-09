import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { memo, useEffect, useRef, useState } from 'react';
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
import { IMAGES } from '../../assets';
import { DAILY_REWARD_COINS, useGameStore } from '../../store/useGameStore';
import { colors } from '../../theme/colors';
import { numberText } from '../../theme/fonts';
import { GameIcon } from '../ui/GameIcon';

interface Props {
  /** Chest height in px. */
  size?: number;
}

/** Chest art is 312x320 (closed, ribbon) / 279x320 (open, full of gold). */
const ASPECT_CLOSED = 312 / 320;
const ASPECT_OPEN = 279 / 320;

/**
 * Daily reward: a ribboned gift chest while today's coins are waiting,
 * an open chest full of gold once they're claimed.
 */
export const DailyRewardChest = memo(function DailyRewardChest({ size = 80 }: Props) {
  const canClaim = useGameStore((s) => s.lastDailyClaimDate) !== todayKeyNow();
  const claim = useGameStore((s) => s.claimDailyReward);
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bobPx = Math.max(3, Math.round(size / 20));

  // Gentle bob + glow while a reward is waiting.
  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = canClaim
      ? withRepeat(withSequence(withTiming(-bobPx, { duration: 500 }), withTiming(0, { duration: 500 })), -1)
      : withTiming(0);
  }, [canClaim, bob, bobPx]);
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

  const h = size;
  const w = Math.round(size * (canClaim ? ASPECT_CLOSED : ASPECT_OPEN));

  return (
    <View>
      {toast ? (
        // Wide transparent lane so the pill isn't squeezed to the chest's width.
        <View pointerEvents="none" style={[styles.toastLane, { bottom: h + 8 }]}>
          <Animated.View key={toast.id} entering={ZoomIn.duration(180)} exiting={FadeOut.duration(250)} style={styles.toast}>
            {toast.text.startsWith('+') ? <GameIcon name="coin" size={20} /> : null}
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
          <Image
            source={canClaim ? IMAGES.chestClosed : IMAGES.chestOpen}
            style={{ width: w, height: h }}
            contentFit="contain"
            transition={150}
          />
        </Animated.View>
        {canClaim ? (
          <View style={[styles.badge, { right: -bobPx, top: 0 }]}>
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
});
