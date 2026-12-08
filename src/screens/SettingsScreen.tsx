import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { glassStyle } from '../components/ui/GlassButton';
import { ScreenShell } from '../components/ui/ScreenShell';
import { useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';
import type { GameSettings } from '../types/game';

type BoolKey = { [K in keyof GameSettings]: GameSettings[K] extends boolean ? K : never }[keyof GameSettings];

const TOGGLES: { key: BoolKey; label: string }[] = [
  { key: 'musicEnabled', label: 'Music' },
  { key: 'sfxEnabled', label: 'Sound effects' },
  { key: 'hapticsEnabled', label: 'Vibration' },
  { key: 'swapControls', label: 'Left-handed controls' },
];

export function SettingsScreen() {
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);
  const reset = useGameStore((s) => s.resetProgress);

  return (
    <ScreenShell title="Settings">
      <View style={[styles.panel, glassStyle.surface]}>
        {TOGGLES.map(({ key, label }) => (
          <View key={key} style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Switch
              value={settings[key]}
              onValueChange={(v) => update({ [key]: v })}
              trackColor={{ false: 'rgba(255,255,255,0.2)', true: colors.grass }}
              thumbColor={colors.iconOffWhite}
            />
          </View>
        ))}
        <Pressable onLongPress={reset} style={styles.row} accessibilityHint="Long-press to erase all progress">
          <Text style={[styles.label, styles.danger]}>Reset progress (hold)</Text>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  panel: { alignSelf: 'center', width: 420, borderRadius: 20, paddingVertical: 6, paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52 },
  label: { color: colors.iconOffWhite, fontSize: 17, fontWeight: '600' },
  danger: { color: colors.heart },
});
