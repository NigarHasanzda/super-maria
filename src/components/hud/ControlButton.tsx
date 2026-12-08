import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, GestureStateManager, useManualGesture } from 'react-native-gesture-handler';
import type { InputKey } from '../../game/input/input';
import { colors, ui } from '../../theme/colors';
import type { InputState } from '../../types/game';
import type { IconName } from '../ui/GlassButton';

interface Props {
  input: InputState;
  action: InputKey;
  icon: IconName;
  size?: number;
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
export function ControlButton({ input, action, icon, size = ui.controlSize, accessibilityLabel }: Props) {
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

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessible
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        style={[
          styles.button,
          { width: size, height: size, borderRadius: size / 2 },
          pressed && styles.pressed,
        ]}
      >
        <MaterialCommunityIcons name={icon} size={size * 0.5} color={colors.iconOffWhite} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: colors.glassFill,
    borderColor: colors.glassBorder,
    borderWidth: ui.borderWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    backgroundColor: colors.glassFillPressed,
    transform: [{ scale: 0.92 }],
  },
});
