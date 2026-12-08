import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CREDITS } from '../../config/credits';
import { useGameStore } from '../../store/useGameStore';
import { colors } from '../../theme/colors';
import { fonts } from '../../theme/fonts';
import type { ControlsSize } from '../../types/game';
import { GlassIconButton } from '../ui/GlassButton';

const SIZES: { value: ControlsSize; label: string }[] = [
  { value: 'small', label: 'S' },
  { value: 'medium', label: 'M' },
  { value: 'large', label: 'L' },
];
const OPACITIES = [0.4, 0.6, 0.8, 1];

interface Props {
  visible: boolean;
  onClose: () => void;
}

/**
 * Settings overlay, usable from the title screen and the in-game pause menu.
 * Every change is saved immediately (store → AsyncStorage).
 */
export function SettingsModal({ visible, onClose }: Props) {
  const settings = useGameStore((s) => s.settings);
  const update = useGameStore((s) => s.updateSettings);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  // Fresh state every time the modal opens.
  useEffect(() => {
    if (visible) {
      setConfirmReset(false);
      setResetDone(false);
    }
  }, [visible]);

  const tap = () => {
    if (settings.hapticsEnabled) Haptics.selectionAsync().catch(() => {});
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      // Without this, iOS rotates a modal to portrait.
      supportedOrientations={['landscape', 'landscape-left', 'landscape-right']}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close settings">
        {/* Inner Pressable swallows taps so they don't close the modal. */}
        <Pressable style={styles.card} onPress={() => {}}>
          <View style={styles.header}>
            <Text style={styles.title}>SETTINGS</Text>
            <GlassIconButton icon="close" size={38} onPress={onClose} accessibilityLabel="Close settings" />
          </View>

          <ScrollView contentContainerStyle={styles.columns} showsVerticalScrollIndicator={false}>
            {/* Left column: audio + controls */}
            <View style={styles.column}>
              <Text style={styles.section}>AUDIO</Text>
              <ToggleRow icon="music" label="Music" value={settings.musicEnabled} onChange={(v) => { tap(); update({ musicEnabled: v }); }} />
              <ToggleRow icon="volume-high" label="Sound effects" value={settings.sfxEnabled} onChange={(v) => { tap(); update({ sfxEnabled: v }); }} />
              <ToggleRow icon="vibrate" label="Vibration" value={settings.hapticsEnabled} onChange={(v) => update({ hapticsEnabled: v })} />

              <Text style={[styles.section, styles.sectionGap]}>CONTROLS</Text>
              <View style={styles.row}>
                <Text style={styles.label}>Button size</Text>
                <Segmented
                  options={SIZES}
                  value={settings.controlsSize}
                  onChange={(v) => { tap(); update({ controlsSize: v }); }}
                />
              </View>
              <View style={styles.row}>
                <Text style={styles.label}>Opacity</Text>
                <Segmented
                  options={OPACITIES.map((o) => ({ value: o, label: `${Math.round(o * 100)}` }))}
                  value={settings.controlsOpacity}
                  onChange={(v) => { tap(); update({ controlsOpacity: v }); }}
                />
              </View>
              <ToggleRow icon="hand-back-left" label="Left-handed" value={settings.swapControls} onChange={(v) => { tap(); update({ swapControls: v }); }} />
            </View>

            {/* Right column: progress + credits */}
            <View style={[styles.column, styles.rightColumn]}>
              <Text style={styles.section}>PROGRESS</Text>
              {resetDone ? (
                <Text style={styles.note}>Progress reset. A fresh start!</Text>
              ) : confirmReset ? (
                <View style={styles.confirm}>
                  <Text style={styles.note}>Erase coins, levels, outfits and the daily reward? This can't be undone.</Text>
                  <View style={styles.confirmRow}>
                    <Pill label="CANCEL" onPress={() => setConfirmReset(false)} />
                    <Pill
                      label="RESET"
                      danger
                      onPress={() => {
                        resetProgress();
                        if (settings.hapticsEnabled) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
                        setConfirmReset(false);
                        setResetDone(true);
                      }}
                    />
                  </View>
                </View>
              ) : (
                <Pill label="RESET PROGRESS" icon="restore" danger onPress={() => setConfirmReset(true)} />
              )}

              <Text style={[styles.section, styles.sectionGap]}>CREDITS</Text>
              <View style={styles.credits}>
                <Text style={styles.creditsGame}>{CREDITS.game}</Text>
                <Text style={styles.note}>Created by {CREDITS.creator}</Text>
                <Text style={styles.version}>v{CREDITS.version}</Text>
              </View>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

// ---------------------------------------------------------------------------

function ToggleRow({
  icon,
  label,
  value,
  onChange,
}: {
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Pressable
      style={styles.row}
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
    >
      <View style={styles.labelWrap}>
        <MaterialCommunityIcons name={icon} size={18} color={colors.textMuted} />
        <Text style={styles.label}>{label}</Text>
      </View>
      <View style={[styles.toggle, value && styles.toggleOn]}>
        <Text style={[styles.toggleText, value && styles.toggleTextOn]}>{value ? 'ON' : 'OFF'}</Text>
      </View>
    </Pressable>
  );
}

function Segmented<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="radiogroup">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && styles.segmentActive]}
          >
            <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Pill({
  label,
  onPress,
  danger,
  icon,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  icon?: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pill, danger && styles.pillDanger, pressed && styles.pillPressed]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={16} color={danger ? colors.heart : colors.iconOffWhite} /> : null}
      <Text style={[styles.pillText, danger && styles.pillTextDanger]}>{label}</Text>
    </Pressable>
  );
}

const EMERALD = 'rgba(12, 46, 30, 0.96)';
const LINE = 'rgba(168, 196, 160, 0.25)';

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: colors.scrim, alignItems: 'center', justifyContent: 'center', padding: 12 },
  card: {
    width: '100%',
    maxWidth: 680,
    maxHeight: '100%',
    backgroundColor: EMERALD,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    paddingHorizontal: 22,
    paddingTop: 14,
    paddingBottom: 10,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 },
  title: { color: colors.iconOffWhite, fontFamily: fonts.pixelBold, fontSize: 24, letterSpacing: 2 },
  columns: { flexDirection: 'row', gap: 28, paddingBottom: 6 },
  column: { flex: 1 },
  rightColumn: { borderLeftWidth: 1, borderLeftColor: LINE, paddingLeft: 24 },
  section: { color: colors.textMuted, fontWeight: '800', fontSize: 13, letterSpacing: 2, marginBottom: 2 },
  sectionGap: { marginTop: 14 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 42, gap: 12 },
  labelWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { color: colors.iconOffWhite, fontSize: 15, fontWeight: '600' },
  note: { color: colors.textMuted, fontSize: 13, lineHeight: 18 },
  toggle: {
    width: 58,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5,
    borderColor: LINE,
  },
  toggleOn: { backgroundColor: 'rgba(93, 176, 79, 0.35)', borderColor: colors.grass },
  toggleText: { color: colors.textMuted, fontWeight: '800', fontSize: 13 },
  toggleTextOn: { color: colors.iconOffWhite },
  segmented: { flexDirection: 'row', borderRadius: 12, borderWidth: 1.5, borderColor: LINE, overflow: 'hidden' },
  segment: { minWidth: 40, height: 30, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: 'rgba(93, 176, 79, 0.4)' },
  segmentText: { color: colors.textMuted, fontWeight: '800', fontSize: 13 },
  segmentTextActive: { color: colors.iconOffWhite },
  confirm: { gap: 10, marginTop: 4 },
  confirmRow: { flexDirection: 'row', gap: 10 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 36,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: colors.glassBorder,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginTop: 6,
  },
  pillDanger: { borderColor: 'rgba(232, 106, 92, 0.6)', backgroundColor: 'rgba(232, 106, 92, 0.12)' },
  pillPressed: { opacity: 0.7 },
  pillText: { color: colors.iconOffWhite, fontWeight: '800', fontSize: 14, letterSpacing: 1 },
  pillTextDanger: { color: colors.heart },
  credits: { gap: 2, marginTop: 4 },
  creditsGame: { color: colors.iconOffWhite, fontFamily: fonts.pixelBold, fontSize: 17 },
  version: { color: colors.locked, fontSize: 12, marginTop: 2 },
});
