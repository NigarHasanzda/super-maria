import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { GlassIconButton } from './GlassButton';

const BG = require('../../../assets/backgrounds/menu-forest.png');

/** Common frame for secondary menu screens: dimmed forest, back button, title. */
export function ScreenShell({ title, children }: { title: string; children: ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <ImageBackground source={BG} style={styles.root} resizeMode="cover" blurRadius={3}>
      <View
        style={[
          styles.dim,
          { paddingLeft: Math.max(insets.left, 24), paddingRight: Math.max(insets.right, 24) },
        ]}
      >
        <View style={styles.header}>
          <GlassIconButton icon="arrow-left" size={44} onPress={() => router.back()} accessibilityLabel="Back" />
          <Text style={styles.title}>{title}</Text>
          <View style={{ width: 44 }} />
        </View>
        <View style={styles.body}>{children}</View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.treeDark },
  dim: { flex: 1, backgroundColor: 'rgba(8, 22, 14, 0.45)', paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.iconOffWhite, fontSize: 26, fontWeight: '800', letterSpacing: 2 },
  body: { flex: 1, paddingTop: 12 },
});
