import { MaterialCommunityIcons } from '@expo/vector-icons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { glassStyle } from '../components/ui/GlassButton';
import { ScreenShell } from '../components/ui/ScreenShell';
import { LEVELS } from '../levels';
import { useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';

const formatTime = (ms: number | null) =>
  ms === null ? '--:--' : `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

export function HighScoresScreen() {
  const levels = useGameStore((s) => s.levels);
  return (
    <ScreenShell title="High Scores">
      <ScrollView contentContainerStyle={styles.list}>
        {LEVELS.map((l) => {
          const p = levels[l.id];
          return (
            <View key={l.id} style={[styles.row, glassStyle.surface]}>
              <Text style={styles.name}>
                {l.id}. {l.name}
              </Text>
              <View style={styles.stars}>
                {[0, 1, 2].map((i) => (
                  <MaterialCommunityIcons
                    key={i}
                    name={i < (p?.bestStars ?? 0) ? 'star' : 'star-outline'}
                    size={16}
                    color={i < (p?.bestStars ?? 0) ? colors.star : colors.textMuted}
                  />
                ))}
              </View>
              <Text style={styles.value}>{formatTime(p?.bestTimeMs ?? null)}</Text>
              <Text style={[styles.value, styles.score]}>{p?.highScore ?? 0}</Text>
            </View>
          );
        })}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10, alignItems: 'center' },
  row: {
    width: 520,
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    gap: 16,
  },
  name: { flex: 1, color: colors.iconOffWhite, fontSize: 16, fontWeight: '700' },
  stars: { flexDirection: 'row' },
  value: { color: colors.textMuted, fontSize: 15, fontVariant: ['tabular-nums'], width: 56, textAlign: 'right' },
  score: { color: colors.iconOffWhite, fontWeight: '800', width: 70 },
});
