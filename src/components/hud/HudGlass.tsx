import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

/** Teal "game glass" palette used by every in-game HUD element. */
export const HUD = {
  fill: 'rgba(26, 72, 60, 0.72)',
  fillPressed: 'rgba(52, 116, 96, 0.78)',
  inner: 'rgba(92, 156, 134, 0.32)',
  rim: 'rgba(178, 232, 212, 0.75)',
  innerRim: 'rgba(206, 244, 228, 0.35)',
  gloss: 'rgba(255, 255, 255, 0.16)',
  icon: '#C4ECDD',
  text: '#FFFFFF',
  wood: '#8A5A31',
  woodLight: '#B07C48',
  woodDark: '#4A2E17',
  woodText: '#F7E6C4',
} as const;

interface Props {
  width: number;
  height: number;
  radius: number;
  pressed?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
}

/**
 * Layered glass bubble: dark translucent body, light rim, inner ring and a
 * soft gloss highlight across the top, like a polished pebble.
 */
export function HudGlass({ width, height, radius, pressed, style, children }: Props) {
  const inset = Math.max(4, Math.round(Math.min(width, height) * 0.07));
  return (
    <View
      style={[
        styles.outer,
        { width, height, borderRadius: radius, backgroundColor: pressed ? HUD.fillPressed : HUD.fill },
        pressed && styles.pressed,
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[styles.inner, { top: inset, left: inset, right: inset, bottom: inset, borderRadius: Math.max(0, radius - inset) }]}
      />
      <View
        pointerEvents="none"
        style={[
          styles.gloss,
          {
            top: inset + 2,
            left: width * 0.18,
            right: width * 0.18,
            height: height * 0.26,
            borderRadius: radius,
          },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 2.5,
    borderColor: HUD.rim,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  inner: {
    position: 'absolute',
    backgroundColor: HUD.inner,
    borderWidth: 1.5,
    borderColor: HUD.innerRim,
  },
  gloss: { position: 'absolute', backgroundColor: HUD.gloss },
  pressed: { transform: [{ scale: 0.93 }] },
});
