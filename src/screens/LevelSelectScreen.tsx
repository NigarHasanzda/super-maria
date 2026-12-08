import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScreenShell } from '../components/ui/ScreenShell';
import { GlassIconButton, glassStyle } from '../components/ui/GlassButton';
import { LEVELS } from '../levels';
import { useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';

export function LevelSelectScreen() {
  const router = useRouter();
  const unlockedUpTo = useGameStore((s) => s.highestUnlockedLevel);
  const progress = useGameStore((s) => s.levels);

  return (
    <ScreenShell
      title="LEVELS"
      right={<GlassIconButton icon="trophy-outline" size={44} onPress={() => router.push('/scores')} accessibilityLabel="High scores" />}
    >
      <ScrollView contentContainerStyle={styles.grid}>
        {LEVELS.map((level) => {
          const locked = level.id > unlockedUpTo;
          const stars = progress[level.id]?.bestStars ?? 0;
          return (
            <Pressable
              key={level.id}
              disabled={locked}
              accessibilityRole="button"
              accessibilityLabel={locked ? `Level ${level.id}, locked` : `Level ${level.id}, ${level.name}`}
              onPress={() => router.push({ pathname: '/game/[levelId]', params: { levelId: String(level.id) } })}
              style={({ pressed }) => [styles.tile, glassStyle.surface, pressed && styles.pressed, locked && styles.locked]}
            >
              {locked ? (
                <MaterialCommunityIcons name="lock" size={30} color={colors.locked} />
              ) : (
                <>
                  <Text style={styles.number}>{level.id}</Text>
                  <View style={styles.stars}>
                    {[0, 1, 2].map((i) => (
                      <MaterialCommunityIcons
                        key={i}
                        name={i < stars ? 'star' : 'star-outline'}
                        size={14}
                        color={i < stars ? colors.star : colors.textMuted}
                      />
                    ))}
                  </View>
                </>
              )}
            </Pressable>
          );
        })}
      </ScrollView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, justifyContent: 'center', paddingVertical: 8 },
  tile: { width: 92, height: 92, borderRadius: 18, alignItems: 'center', justifyContent: 'center', gap: 4 },
  number: { color: colors.iconOffWhite, fontSize: 30, fontWeight: '800' },
  stars: { flexDirection: 'row' },
  pressed: { backgroundColor: colors.glassFillPressed },
  locked: { opacity: 0.6 },
});
