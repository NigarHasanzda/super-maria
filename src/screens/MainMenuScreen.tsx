import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IMAGES } from '../assets';
import { PlayerSprite } from '../components/sprite/PlayerSprite';
import { GlassIconButton, glassStyle } from '../components/ui/GlassButton';
import { SIGN_GRID, SignPost, WoodSign } from '../components/ui/WoodSign';
import { useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';
import { fonts } from '../theme/fonts';

/**
 * Title screen: Maria idling in the forest clearing (left) and a wooden
 * signpost menu (right). Everything is sized from the screen height so the
 * composition holds on any landscape phone or tablet.
 */
export function MainMenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: W, height: H } = useWindowDimensions();
  const nextLevel = useGameStore((s) => s.highestUnlockedLevel);
  const totalCoins = useGameStore((s) => s.totalCoins);

  // Sign geometry (art-pixel grid → screen px).
  const signH = Math.min(Math.max(H * 0.15, 46), 96);
  const px = signH / SIGN_GRID.boardRows;
  const signW = px * SIGN_GRID.boardCols;
  const postW = px * SIGN_GRID.postCols;
  // Post center, kept clear of the right edge / notch.
  const postCx = Math.min(W * 0.78, W - Math.max(insets.right, 16) - signW / 2 - px * 6);
  const postTop = H * 0.27;
  const signLeft = (shift: number) => postCx - signW / 2 + shift * px;
  const signTop = (i: number) => postTop + H * 0.05 + signH * 1.3 * i;

  const play = () => router.push({ pathname: '/game/[levelId]', params: { levelId: String(nextLevel) } });

  return (
    <View style={styles.root}>
      {/* Preloaded during splash; expo-image decodes off the JS thread and caches. */}
      <Image source={IMAGES.menuBackground} style={styles.bgImage} contentFit="cover" transition={0} priority="high" />

      {/* Maria standing in the clearing */}
      <PlayerSprite
        state="idle"
        facing="right"
        height={H * 0.46}
        style={{ position: 'absolute', left: W * 0.27 - H * 0.2, bottom: H * 0.05 }}
      />

      {/* Signpost menu */}
      <View style={[styles.abs, { left: postCx - postW / 2, top: postTop }]} pointerEvents="none">
        <SignPost px={px} height={H - postTop} />
      </View>
      <WoodSign
        label="PLAY"
        direction="left"
        height={signH}
        rotateDeg={-2.5}
        seed={11}
        onPress={play}
        accessibilityLabel={`Play level ${nextLevel}`}
        style={[styles.abs, { left: signLeft(-5), top: signTop(0) }]}
      />
      <WoodSign
        label="LEVELS"
        direction="right"
        height={signH}
        rotateDeg={1.5}
        seed={23}
        onPress={() => router.push('/levels')}
        style={[styles.abs, { left: signLeft(5), top: signTop(1) }]}
      />
      <WoodSign
        label="SETTINGS"
        direction="left"
        height={signH}
        rotateDeg={-1.5}
        seed={37}
        onPress={() => router.push('/settings')}
        style={[styles.abs, { left: signLeft(-3), top: signTop(2) }]}
      />

      {/* Small extras, top-right: wallet + high scores */}
      <View style={[styles.topRight, { top: Math.max(insets.top, 12), right: Math.max(insets.right, 16) }]}>
        <View style={[styles.wallet, glassStyle.surface]}>
          <View style={styles.coinDot} />
          <Text style={styles.walletText}>{totalCoins}</Text>
        </View>
        <GlassIconButton icon="trophy-outline" size={40} onPress={() => router.push('/scores')} accessibilityLabel="High scores" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.treeDark },
  // Explicit 100% size: on web a require()'d image's intrinsic size would win over absoluteFill.
  bgImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  abs: { position: 'absolute' },
  topRight: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 10 },
  wallet: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20 },
  coinDot: { width: 14, height: 14, borderRadius: 7, backgroundColor: colors.coin, borderWidth: 2, borderColor: colors.coinShade },
  walletText: { color: colors.iconOffWhite, fontFamily: fonts.pixelBold, fontSize: 18 },
});
