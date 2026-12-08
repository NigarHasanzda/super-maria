import { useLocalSearchParams } from 'expo-router';
import { GameScreen } from '../../screens/GameScreen';

export default function GameRoute() {
  const { levelId } = useLocalSearchParams<{ levelId: string }>();
  return <GameScreen levelId={Number(levelId)} />;
}
