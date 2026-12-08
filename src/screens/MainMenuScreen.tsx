import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IMAGES } from '../assets';
import { DailyRewardChest } from '../components/menu/DailyRewardChest';
import { SettingsModal } from '../components/modals/SettingsModal';
import { PlayerSprite } from '../components/sprite/PlayerSprite';
import { GlassIconButton, glassStyle } from '../components/ui/GlassButton';
import { SIGN_GRID, SignPost, WoodSign } from '../components/ui/WoodSign';
import { selectTotalStars, useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';
import { numberText } from '../theme/fonts';

/**
 * Title screen: Maria idling in the forest clearing (left), a wooden
 * signpost menu (right), and small corner extras. Everything is sized from
 * the screen height so the composition holds on phones and tablets.
 */
export function MainMenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const nextLevel = useGameStore((s) => s.highestUnlockedLevel);
  const totalCoins = useGameStore((s) => s.totalCoins);
  const totalStars = useGameStore(selectTotalStars);
  const soundOn = useGameStore((s) => s.settings.musicEnabled || s.settings.sfxEnabled);
  const toggleSound = useGameStore((s) => s.toggleSound);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const edgeL = Math.max(insets.left, 14);
  const edgeR = Math.max(insets.right, 14);
  const edgeT = Math.max(insets.top, 10);

  // Signpost geometry (art-pixel grid → screen px). Four boards must fit.
  const signH = Math.min(Math.max(H * 0.13, 44), 88);
  const px = signH / SIGN_GRID.boardRows;
  const signW = px * SIGN_GRID.boardCols;
  const postW = px * SIGN_GRID.postCols;
  const postCx = Math.min(W * 0.78, W - edgeR - signW / 2 - px * 6);
  const postTop = H * 0.17;
  const signLeft = (shift: number) => postCx - signW / 2 + shift * px;
  const signTop = (i: number) => postTop + H * 0.05 + signH * 1.22 * i;

  // Maria: big and centered in the clearing, feet on the grass.
  const heroH = H * 0.56;
  const heroCx = Math.max(W * 0.3, edgeL + heroH * 0.45);
  const heroBottom = H * 0.05;

  const play = () => router.push({ pathname: '/game/[levelId]', params: { levelId: String(nextLevel) } });

  return (
    <View style={styles.root}>
      <Image source={IMAGES.menuBackground} style={styles.bgImage} contentFit="cover" transition={0} priority="high" />

      {/* Soft contact shadow grounds Maria in the scene. */}
      <View
        pointerEvents="none"
        style={[
          styles.shadow,
          { width: heroH * 0.42, height: heroH * 0.07, left: heroCx - heroH * 0.21, bottom: heroBottom - heroH * 0.025 },
        ]}
      />
      {/* Centered wrapper: works for any outfit's frame aspect ratio. */}
      <View
        pointerEvents="none"
        style={[styles.abs, { left: heroCx - heroH / 2, width: heroH, bottom: heroBottom, alignItems: 'center' }]}
      >
        <PlayerSprite state="idle" facing="right" height={heroH} />
      </View>

      {/* Signpost menu */}
      <View style={[styles.abs, { left: postCx - postW / 2, top: postTop }]} pointerEvents="none">
        <SignPost px={px} height={H - postTop} />
      </View>
      <WoodSign label="PLAY" direction="left" height={signH} rotateDeg={-2.5} seed={11} onPress={play}
        accessibilityLabel={`Play level ${nextLevel}`} style={[styles.abs, { left: signLeft(-5), top: signTop(0) }]} />
      <WoodSign label="LEVELS" direction="right" height={signH} rotateDeg={1.5} seed={23}
        onPress={() => router.push('/levels')} style={[styles.abs, { left: signLeft(5), top: signTop(1) }]} />
      <WoodSign label="OUTFITS" direction="left" height={signH} rotateDeg={-1.5} seed={31}
        onPress={() => router.push('/outfits')} style={[styles.abs, { left: signLeft(-4), top: signTop(2) }]} />
      <WoodSign label="SETTINGS" direction="right" height={signH} rotateDeg={2} seed={37}
        onPress={() => setSettingsOpen(true)} style={[styles.abs, { left: signLeft(4), top: signTop(3) }]} />

      {/* Top-left: coins + stars */}
      <View style={[styles.badge, glassStyle.surface, { left: edgeL, top: edgeT }]} accessibilityLabel={`${totalCoins} coins, ${totalStars} stars`}>
        <View style={styles.coinDot} />
        <Text style={styles.badgeText}>{totalCoins}</Text>
        <View style={styles.sep} />
        <MaterialCommunityIcons name="star" size={18} color={colors.star} />
        <Text style={styles.badgeText}>{totalStars}</Text>
      </View>

      {/* Top-right: sound */}
      <GlassIconButton
        icon={soundOn ? 'volume-high' : 'volume-off'}
        size={42}
        onPress={toggleSound}
        accessibilityLabel={soundOn ? 'Mute sound' : 'Unmute sound'}
        style={[styles.abs, { right: edgeR, top: edgeT }]}
      />

      {/* Bottom-left: daily reward */}
      <View style={[styles.abs, { left: edgeL, bottom: Math.max(insets.bottom, 12) }]}>
        <DailyRewardChest px={Math.max(3, Math.round(H / 110))} />
      </View>

      <SettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.treeDark },
  // Explicit 100% size: on web a require()'d image's intrinsic size would win over absoluteFill.
  bgImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  abs: { position: 'absolute' },
  shadow: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(10, 28, 14, 0.35)' },
  badge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    paddingHorizontal: 14,
    borderRadius: 20,
  },
  sep: { width: 1, height: 18, backgroundColor: colors.glassBorder, marginHorizontal: 4 },
  coinDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.coin, borderWidth: 2, borderColor: colors.coinShade },
  badgeText: { color: colors.iconOffWhite, fontSize: 17, ...numberText },
});
