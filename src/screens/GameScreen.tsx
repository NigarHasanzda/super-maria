import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { GameHUD } from '../components/hud/GameHUD';
import { GameOverModal, LevelCompleteModal, PauseModal } from '../components/modals/GameModal';
import { SettingsModal } from '../components/modals/SettingsModal';
import { GameCanvas } from '../components/scenery/GameCanvas';
import { useGameEngine } from '../game/hooks/useGameEngine';
import { useKeyboardInput } from '../game/input/input';
import { getOutfit } from '../game/outfits';
import { getLevel } from '../levels';
import { useGameStore } from '../store/useGameStore';
import type { LevelData } from '../types/game';

export function GameScreen({ levelId }: { levelId: number }) {
  const level = getLevel(levelId);
  if (!level) return <Redirect href="/levels" />;
  // key: a different level remounts the engine from scratch.
  return <GameSession key={level.id} level={level} />;
}

function GameSession({ level }: { level: LevelData }) {
  const router = useRouter();
  const { width, height } = useWindowDimensions();
  const outfitId = useGameStore((s) => s.equippedOutfit);
  const engine = useGameEngine(level, { width, height }, getOutfit(outfitId).sheet);
  const completeLevel = useGameStore((s) => s.completeLevel);
  const { hud, result } = engine;

  useKeyboardInput(engine.input, hud.status === 'playing');

  // Persist the win once per run (effect, not render: it writes to the store).
  const [isHighScore, setIsHighScore] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(() => {
    if (hud.status === 'won' && result.current) setIsHighScore(completeLevel(result.current));
  }, [hud.status, result, completeLevel]);

  const next = getLevel(level.id + 1);
  const quit = () => router.dismissTo('/');
  const restart = () => {
    setIsHighScore(false);
    engine.restart();
  };

  return (
    <View style={styles.root}>
      <GameCanvas engine={engine} width={width} height={height} />
      {hud.status === 'playing' ? (
        <GameHUD hud={hud} levelId={level.id} totalStars={engine.level.stars.length} input={engine.input} onPause={engine.pause} />
      ) : null}

      {hud.status === 'paused' ? <PauseModal onResume={engine.resume} onRestart={restart} onQuit={quit} onSettings={() => setSettingsOpen(true)} /> : null}
      {hud.status === 'won' && result.current ? (
        <LevelCompleteModal
          score={result.current.score}
          stars={result.current.stars}
          totalStars={engine.level.stars.length}
          isHighScore={isHighScore}
          hasNext={!!next}
          onNext={() =>
            router.replace({ pathname: '/game/[levelId]', params: { levelId: String(level.id + 1) } })
          }
          onRestart={restart}
          onQuit={quit}
        />
      ) : null}
      {hud.status === 'lost' ? <GameOverModal onRestart={restart} onQuit={quit} /> : null}
      <SettingsModal visible={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
});
