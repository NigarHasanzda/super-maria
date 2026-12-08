import { NavigationBar } from 'expo-navigation-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useAssets } from 'expo-asset';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PRELOAD } from '../assets';
import { AudioManager } from '../audio/AudioManager';
import { selectHydrated, useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';
import { FONT_ASSETS } from '../theme/fonts';

// Keep the native splash up until saves + images are ready (no late pop-in).
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * App shell: landscape lock, immersive full-screen, gesture root,
 * store hydration gate, audio init. Screens live in src/screens; files in
 * src/app are thin route wrappers only.
 */
export default function RootLayout() {
  const hydrated = useGameStore(selectHydrated);
  const settings = useGameStore((s) => s.settings);
  const [assets, assetError] = useAssets(PRELOAD);
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS);
  // A failed preload must never trap the user on the splash screen.
  const ready = hydrated && (!!assets || !!assetError) && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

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
        {/* Splash screen covers this until ready. */}
        {ready ? (
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              contentStyle: { backgroundColor: colors.treeDark },
              // No swipe-back mid-game: it fights the left control buttons.
              gestureEnabled: false,
            }}
          />
        ) : null}
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.treeDark },
});
