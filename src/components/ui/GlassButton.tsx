import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';
import { useGameStore } from '../../store/useGameStore';
import { colors, ui } from '../../theme/colors';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

interface BaseProps {
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
}

function useTapFeedback() {
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);
  return () => {
    if (haptics) Haptics.selectionAsync().catch(() => {});
  };
}

/** Large pill button for menus (e.g. PLAY). Single-touch UI, so Pressable is fine here. */
export function GlassButton({
  label,
  icon,
  onPress,
  disabled,
  style,
  accessibilityLabel,
}: BaseProps & { label: string; icon?: IconName }) {
  const feedback = useTapFeedback();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={({ pressed }) => [styles.glass, styles.pill, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={26} color={colors.iconOffWhite} /> : null}
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

/** Circular icon button (menus, HUD top bar, modals). */
export function GlassIconButton({
  icon,
  size = ui.iconButtonSize,
  onPress,
  disabled,
  style,
  accessibilityLabel,
  children,
}: BaseProps & { icon: IconName; size?: number; children?: ReactNode }) {
  const feedback = useTapFeedback();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      disabled={disabled}
      hitSlop={8}
      onPress={() => {
        feedback();
        onPress();
      }}
      style={({ pressed }) => [
        styles.glass,
        { width: size, height: size, borderRadius: size / 2 },
        styles.center,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <MaterialCommunityIcons name={icon} size={size * 0.46} color={colors.iconOffWhite} />
      {children}
    </Pressable>
  );
}

export const glassStyle = StyleSheet.create({
  surface: {
    backgroundColor: colors.glassFill,
    borderColor: colors.glassBorder,
    borderWidth: ui.borderWidth,
  },
});

const styles = StyleSheet.create({
  glass: glassStyle.surface,
  center: { alignItems: 'center', justifyContent: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 36,
    height: 64,
    borderRadius: 32,
  },
  label: {
    color: colors.iconOffWhite,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 3,
  },
  pressed: { backgroundColor: colors.glassFillPressed, transform: [{ scale: 0.96 }] },
  disabled: { opacity: 0.4 },
});
