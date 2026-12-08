import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { IMAGES } from '../../assets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import { GlassIconButton } from './GlassButton';


/** Common frame for secondary menu screens: dimmed forest, back button, title. */
export function ScreenShell({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <Image source={IMAGES.menuBackground} style={styles.bgImage} contentFit="cover" blurRadius={3} transition={0} />
      <View
        style={[
          styles.dim,
          { paddingLeft: Math.max(insets.left, 24), paddingRight: Math.max(insets.right, 24) },
        ]}
      >
        <View style={styles.header}>
          <GlassIconButton icon="arrow-left" size={44} onPress={() => router.back()} accessibilityLabel="Back" />
          <Text style={styles.title}>{title}</Text>
          <View style={styles.right}>{right ?? <View style={{ width: 44 }} />}</View>
        </View>
        <View style={styles.body}>{children}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Explicit 100% size: on web a require()'d image's intrinsic size would win over absoluteFill.
  bgImage: { position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' },
  root: { flex: 1, backgroundColor: colors.treeDark },
  dim: { flex: 1, backgroundColor: 'rgba(8, 22, 14, 0.45)', paddingTop: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { color: colors.iconOffWhite, fontSize: 26, fontFamily: fonts.pixelBold, letterSpacing: 2 },
  right: { minWidth: 44, alignItems: 'flex-end' },
  body: { flex: 1, paddingTop: 12 },
});
