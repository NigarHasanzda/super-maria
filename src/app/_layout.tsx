import { NavigationBar } from 'expo-navigation-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AudioManager } from '../audio/AudioManager';
import { selectHydrated, useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';

/**
 * App shell: landscape lock, immersive full-screen, gesture root,
 * store hydration gate, audio init. Screens live in src/screens; files in
 * src/app are thin route wrappers only.
 */
export default function RootLayout() {
  const hydrated = useGameStore(selectHydrated);
  const skiaReady = useSkiaWeb();
  const settings = useGameStore((s) => s.settings);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.treeDark).catch(() => {});
    if (Platform.OS !== 'web') {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    }
    if (Platform.OS === 'android') NavigationBar.setHidden(true);
    AudioManager.init();
  }, []);

  useEffect(() => {
    AudioManager.applySettings(settings);
  }, [settings]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar hidden />
        {hydrated && skiaReady ? (
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: colors.treeDark },
              // No swipe-back mid-game: it fights the left control buttons.
              gestureEnabled: false,
            }}
          />
        ) : (
          <View style={[styles.root, styles.center]}>
            <ActivityIndicator color={colors.iconOffWhite} />
          </View>
        )}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/**
 * Skia on web runs on CanvasKit (WASM, served from /public). Native needs
 * nothing, so this resolves immediately there.
 */
function useSkiaWeb(): boolean {
  const [ready, setReady] = useState(Platform.OS !== 'web');
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    import('@shopify/react-native-skia/lib/module/web')
      .then(({ LoadSkiaWeb }) => LoadSkiaWeb({ locateFile: (file: string) => `/${file}` }))
      .then(() => setReady(true))
      .catch((e: unknown) => console.error('Failed to load CanvasKit', e));
  }, []);
  return ready;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.treeDark },
  center: { alignItems: 'center', justifyContent: 'center' },
});
