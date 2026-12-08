import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { colors } from '../../theme/colors';
import { GlassButton, GlassIconButton, glassStyle } from '../ui/GlassButton';

/**
 * Shared overlay shell for Pause / Level Complete / Game Over.
 * Rendered inside GameScreen (not a navigation route) so the game canvas
 * stays mounted underneath and resume is instant.
 */
function GameModal({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(160)} style={styles.scrim}>
      <Animated.View entering={ZoomIn.duration(200)} style={[styles.card, glassStyle.surface]}>
        <Text style={styles.title}>{title}</Text>
        {children}
      </Animated.View>
    </Animated.View>
  );
}

export function PauseModal(props: { onResume: () => void; onRestart: () => void; onQuit: () => void; onSettings: () => void }) {
  return (
    <GameModal title="Paused">
      <GlassButton label="RESUME" icon="play" onPress={props.onResume} accessibilityLabel="Resume" />
      <View style={styles.row}>
        <GlassIconButton icon="restart" onPress={props.onRestart} accessibilityLabel="Restart level" />
        <GlassIconButton icon="cog-outline" onPress={props.onSettings} accessibilityLabel="Settings" />
        <GlassIconButton icon="home" onPress={props.onQuit} accessibilityLabel="Main menu" />
      </View>
    </GameModal>
  );
}

export function LevelCompleteModal(props: {
  score: number;
  stars: number;
  totalStars: number;
  isHighScore: boolean;
  hasNext: boolean;
  onNext: () => void;
  onRestart: () => void;
  onQuit: () => void;
}) {
  return (
    <GameModal title="Level Complete!">
      <View style={styles.row}>
        {Array.from({ length: props.totalStars }, (_, i) => (
          <MaterialCommunityIcons
            key={i}
            name={i < props.stars ? 'star' : 'star-outline'}
            size={40}
            color={i < props.stars ? colors.star : colors.textMuted}
          />
        ))}
      </View>
      <Text style={styles.score}>{props.score}</Text>
      {props.isHighScore ? <Text style={styles.badge}>NEW HIGH SCORE</Text> : null}
      <View style={styles.row}>
        <GlassIconButton icon="restart" onPress={props.onRestart} accessibilityLabel="Replay level" />
        <GlassIconButton icon="home" onPress={props.onQuit} accessibilityLabel="Main menu" />
        {props.hasNext ? (
          <GlassButton label="NEXT" icon="arrow-right" onPress={props.onNext} accessibilityLabel="Next level" />
        ) : null}
      </View>
    </GameModal>
  );
}

export function GameOverModal(props: { onRestart: () => void; onQuit: () => void }) {
  return (
    <GameModal title="Game Over">
      <Text style={styles.subtitle}>The forest wins this time.</Text>
      <GlassButton label="TRY AGAIN" icon="restart" onPress={props.onRestart} accessibilityLabel="Try again" />
      <GlassIconButton icon="home" onPress={props.onQuit} accessibilityLabel="Main menu" />
    </GameModal>
  );
}

const styles = StyleSheet.create({
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.scrim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    minWidth: 340,
    paddingVertical: 24,
    paddingHorizontal: 32,
    borderRadius: 24,
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'rgba(16, 40, 26, 0.82)',
  },
  title: { color: colors.iconOffWhite, fontSize: 28, fontWeight: '800', letterSpacing: 1 },
  subtitle: { color: colors.textMuted, fontSize: 16 },
  score: { color: colors.iconOffWhite, fontSize: 34, fontWeight: '800', fontVariant: ['tabular-nums'] },
  badge: { color: colors.star, fontSize: 13, fontWeight: '800', letterSpacing: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
