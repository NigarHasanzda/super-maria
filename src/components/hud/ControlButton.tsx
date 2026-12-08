import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, GestureStateManager, useManualGesture } from 'react-native-gesture-handler';
import type { InputKey } from '../../game/input/input';
import { ui } from '../../theme/colors';
import type { InputState } from '../../types/game';
import type { IconName } from '../ui/GlassButton';
import { HUD, HudGlass } from './HudGlass';

interface Props {
  input: InputState;
  action: InputKey;
  icon: IconName;
  /** Circle diameter, or the width when `height` is given. */
  size?: number;
  /** Set for a rounded-rectangle button (D-pad halves). */
  height?: number;
  radius?: number;
  accessibilityLabel: string;
}

/**
 * Hold-to-press game button with true multi-touch.
 *
 * React Native's own touch system (Pressable) only lets ONE view be the
 * responder at a time, so "hold Right + tap Jump" fails. Gesture Handler
 * gives every button an independent native recognizer, so any number of
 * buttons can be held at once.
 *
 * Writes straight into the shared mutable InputState (runOnJS: the engine
 * runs on the JS thread). Only the pressed visual uses React state.
 */
export function ControlButton({ input, action, icon, size = ui.controlSize, height, radius, accessibilityLabel }: Props) {
  const [pressed, setPressed] = useState(false);

  const set = (value: boolean) => {
    input[action] = value;
    setPressed(value);
  };

  const gesture = useManualGesture({
    runOnJS: true,
    // Generous hit area: thumbs miss small targets.
    hitSlop: 12,
    // Keep holding even if the thumb slides slightly off the button.
    shouldCancelWhenOutside: false,
    onTouchesDown: (e) => {
      GestureStateManager.activate(e.handlerTag);
      set(true);
    },
    onTouchesUp: (e) => {
      if (e.numberOfTouches === 0) set(false);
    },
    onTouchesCancel: () => set(false),
    onFinalize: () => set(false),
  });

  const h = height ?? size;
  return (
    <GestureDetector gesture={gesture}>
      <View accessible accessibilityRole="button" accessibilityLabel={accessibilityLabel}>
        <HudGlass width={size} height={h} radius={radius ?? h / 2} pressed={pressed}>
          <MaterialCommunityIcons name={icon} size={Math.min(size, h) * 0.95} color={HUD.icon} />
        </HudGlass>
      </View>
    </GestureDetector>
  );
}
