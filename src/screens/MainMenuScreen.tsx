import { useRouter } from 'expo-router';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PlayerSprite } from '../components/sprite/PlayerSprite';
import { GlassButton, GlassIconButton } from '../components/ui/GlassButton';
import { useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';

/** Drop the final menu art here; any landscape image works (cover-scaled). */
const MENU_BACKGROUND = require('../../assets/backgrounds/new-bg.png');

export function MainMenuScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const nextLevel = useGameStore((s) => s.highestUnlockedLevel);
  const totalCoins = useGameStore((s) => s.totalCoins);

  return (
    <View style={styles.root}>
      {/* Absolute Image (not ImageBackground): reliably cover-fills on native and web. */}
      <Image source={MENU_BACKGROUND} style={styles.bgImage} resizeMode="cover" />
      {/* Left: hero standing in the clearing */}
      <View style={[styles.left, { paddingLeft: Math.max(insets.left, 24) }]}>
        {/* Offset into the clearing (in front of the path, not the tree trunk). */}
        <PlayerSprite state="idle" facing="right" height={150} />
      </View>

      {/* Right: minimal menu */}
      <View style={[styles.right, { paddingRight: Math.max(insets.right, 32) }]}>
        <Text style={styles.title}>SUPER MARIA</Text>
        <GlassButton
          label="PLAY"
          icon="play"
          style={styles.play}
          onPress={() => router.push({ pathname: '/game/[levelId]', params: { levelId: String(nextLevel) } })}
          accessibilityLabel={`Play level ${nextLevel}`}
        />
        <View style={styles.iconRow}>
          <GlassIconButton icon="view-grid-outline" onPress={() => router.push('/levels')} accessibilityLabel="Levels" />
          <GlassIconButton icon="trophy-outline" onPress={() => router.push('/scores')} accessibilityLabel="High scores" />
          <GlassIconButton icon="cog-outline" onPress={() => router.push('/settings')} accessibilityLabel="Settings" />
        </View>
        <Text style={styles.wallet}>● {totalCoins}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Explicit 100% size: on web a require()'d image's intrinsic size would win over absoluteFill.
  bgImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  root: { flex: 1, flexDirection: 'row', backgroundColor: colors.treeDark },
  left: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', paddingBottom: '3%' },
  right: { flex: 1, alignItems: 'flex-end', justifyContent: 'center', gap: 18 },
  title: {
    color: colors.iconOffWhite,
    fontSize: 36,
    fontWeight: '900',
    letterSpacing: 4,
    // Dark halo keeps the title readable over the bright sky in the art.
    textShadowColor: 'rgba(10, 30, 18, 0.85)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  play: { width: 236 },
  iconRow: { flexDirection: 'row', gap: 40, width: 236, justifyContent: 'center' },
  wallet: { color: colors.textMuted, fontSize: 14, fontWeight: '700', width: 236, textAlign: 'center' },
});
