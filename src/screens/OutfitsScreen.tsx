import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { GameIcon } from '../components/ui/GameIcon';
import { glassStyle } from '../components/ui/GlassButton';
import { ScreenShell } from '../components/ui/ScreenShell';
import { PlayerSprite, type PlayerSpriteState } from '../components/sprite/PlayerSprite';
import { getOutfit, OUTFITS, type OutfitDef } from '../game/outfits';
import { useGameStore } from '../store/useGameStore';
import { colors } from '../theme/colors';
import { fonts, numberText } from '../theme/fonts';

/** Preview alternates poses so players see the outfit in motion. */
const PREVIEW_CYCLE: PlayerSpriteState[] = ['idle', 'run'];

export function OutfitsScreen() {
  const { height: H } = useWindowDimensions();
  const coins = useGameStore((s) => s.totalCoins);
  const owned = useGameStore((s) => s.ownedOutfits);
  const equipped = useGameStore((s) => s.equippedOutfit);
  const buy = useGameStore((s) => s.buyOutfit);
  const equip = useGameStore((s) => s.equipOutfit);
  const haptics = useGameStore((s) => s.settings.hapticsEnabled);

  const [selectedId, setSelectedId] = useState(equipped);
  const selected = getOutfit(selectedId);

  const [pose, setPose] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setPose((p) => (p + 1) % PREVIEW_CYCLE.length), 2400);
    return () => clearInterval(t);
  }, []);

  /** Tapping a card previews it; an owned outfit is worn right away. */
  const onSelect = (o: OutfitDef) => {
    setSelectedId(o.id);
    if (owned.includes(o.id) && o.id !== equipped) {
      equip(o.id);
      if (haptics) Haptics.selectionAsync().catch(() => {});
    }
  };

  const onAction = (o: OutfitDef) => {
    setSelectedId(o.id);
    if (owned.includes(o.id)) {
      equip(o.id);
      if (haptics) Haptics.selectionAsync().catch(() => {});
      return;
    }
    const result = buy(o.id);
    if (haptics) {
      Haptics.notificationAsync(
        result === 'bought' ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error,
      ).catch(() => {});
    }
  };

  return (
    <ScreenShell
      title="OUTFITS"
      right={
        <View style={[styles.wallet, glassStyle.surface]} accessibilityLabel={`${coins} coins`}>
          <GameIcon name="coin" size={22} />
          <Text style={styles.walletText}>{coins}</Text>
        </View>
      }
    >
      <View style={styles.body}>
        {/* Left: live preview */}
        <View style={[styles.preview, glassStyle.surface]}>
          {/* Live, animated Maria wearing the selected outfit (same art as in-game). */}
          <Portrait outfit={selected} height={H * 0.52} pose={PREVIEW_CYCLE[pose]} live />
          <Text style={styles.previewName}>{selected.name}</Text>
          {!selected.hasArt ? <Text style={styles.soon}>In-game look coming soon</Text> : null}
        </View>

        {/* Right: catalog */}
        <ScrollView style={styles.catalog} contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
          {OUTFITS.map((o) => (
            <OutfitCard
              key={o.id}
              outfit={o}
              selected={o.id === selectedId}
              owned={owned.includes(o.id)}
              equipped={o.id === equipped}
              affordable={coins >= o.price}
              onSelect={() => onSelect(o)}
              onAction={() => onAction(o)}
            />
          ))}
        </ScrollView>
      </View>
    </ScreenShell>
  );
}

/** Portrait aspect of the framed cards in the UI sheet. */
const CARD_ASPECT = 195 / 320;

/**
 * Framed portrait: the illustrated card when the outfit has one, otherwise
 * the live sprite in a matching wooden frame (the Classic look).
 */
function Portrait({
  outfit,
  height,
  pose,
  live = false,
}: {
  outfit: OutfitDef;
  height: number;
  pose: PlayerSpriteState;
  /** Always show the animated sprite (in the wooden frame), even if a portrait exists. */
  live?: boolean;
}) {
  const width = Math.round(height * CARD_ASPECT);
  if (outfit.portrait && !live) {
    return <Image source={outfit.portrait} style={{ width, height }} contentFit="contain" accessible={false} />;
  }
  const border = Math.max(3, Math.round(height * 0.035));
  return (
    <View style={[styles.frame, { width, height, borderWidth: border, borderRadius: border * 1.5 }]}>
      <View style={[styles.frameInner, { margin: border * 0.6, borderRadius: border }]}>
        <View style={[styles.frameShadow, { width: width * 0.55, height: height * 0.05, bottom: height * 0.09 }]} />
        <PlayerSprite state={pose} facing="right" height={height * 0.78} outfitId={outfit.id} />
      </View>
    </View>
  );
}

function OutfitCard({
  outfit,
  selected,
  owned,
  equipped,
  affordable,
  onSelect,
  onAction,
}: {
  outfit: OutfitDef;
  selected: boolean;
  owned: boolean;
  equipped: boolean;
  affordable: boolean;
  onSelect: () => void;
  onAction: () => void;
}) {
  const action = equipped
    ? { label: 'EQUIPPED', style: styles.btnEquipped, disabled: true }
    : owned
      ? { label: 'EQUIP', style: styles.btnEquip, disabled: false }
      : affordable
        ? { label: 'BUY', style: styles.btnBuy, disabled: false }
        : { label: 'LOCKED', style: styles.btnLocked, disabled: true };

  return (
    // Card = View with two sibling buttons (select area + action); nesting
    // buttons is invalid on web and confuses screen readers.
    <View style={[styles.card, glassStyle.surface, selected && styles.cardSelected]}>
      <Pressable
        onPress={onSelect}
        accessibilityRole="button"
        accessibilityLabel={`Preview ${outfit.name}, ${owned ? 'owned' : `${outfit.price} coins`}`}
        style={styles.cardSelect}
      >
        <Portrait outfit={outfit} height={74} pose="idle" />
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>
            {outfit.name}
          </Text>
          {owned ? (
            <Text style={styles.ownedText}>Owned</Text>
          ) : (
            <View style={styles.priceRow}>
              <GameIcon name="coin" size={15} style={affordable ? undefined : styles.faded} />
              <Text style={[styles.price, !affordable && styles.priceShort]}>{outfit.price}</Text>
            </View>
          )}
        </View>
      </Pressable>
      <Pressable
        onPress={onAction}
        disabled={action.disabled}
        accessibilityRole="button"
        accessibilityLabel={`${action.label} ${outfit.name}`}
        style={({ pressed }) => [styles.btn, action.style, pressed && styles.btnPressed]}
      >
        <Animated.Text key={action.label} entering={FadeIn.duration(150)} style={styles.btnText}>
          {action.label}
        </Animated.Text>
      </Pressable>
      {!outfit.hasArt ? <Text style={styles.cardTag}>SOON</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, flexDirection: 'row', gap: 16, paddingBottom: 12 },
  preview: { width: '34%', borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 },
  frame: { backgroundColor: '#8A5A31', borderColor: '#5E3B1F', overflow: 'hidden' },
  frameInner: {
    flex: 1,
    backgroundColor: '#EFE3C8',
    borderWidth: 1.5,
    borderColor: '#D9C6A0',
    alignItems: 'center',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  frameShadow: { position: 'absolute', borderRadius: 999, backgroundColor: 'rgba(60, 40, 20, 0.22)' },
  previewName: { color: colors.iconOffWhite, fontFamily: fonts.pixelBold, fontSize: 20, marginTop: 12 },
  soon: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  catalog: { flex: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingBottom: 8 },
  card: { width: 210, padding: 10, borderRadius: 16, gap: 8 },
  cardSelect: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardSelected: { borderColor: colors.star, backgroundColor: 'rgba(32, 78, 50, 0.6)' },
  cardInfo: { flex: 1, gap: 4 },
  cardName: { color: colors.iconOffWhite, fontWeight: '800', fontSize: 15 },
  ownedText: { color: colors.grassLight, fontSize: 12, fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  price: { color: colors.coin, fontSize: 14, ...numberText },
  priceShort: { color: colors.textMuted },
  faded: { opacity: 0.5 },
  btn: { height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  btnBuy: { backgroundColor: 'rgba(244, 207, 74, 0.25)', borderColor: colors.coin },
  btnEquip: { backgroundColor: 'rgba(93, 176, 79, 0.3)', borderColor: colors.grass },
  btnEquipped: { backgroundColor: 'transparent', borderColor: colors.glassBorder },
  btnLocked: { backgroundColor: 'transparent', borderColor: 'rgba(255,255,255,0.15)', opacity: 0.6 },
  btnPressed: { opacity: 0.7 },
  btnText: { color: colors.iconOffWhite, fontWeight: '800', fontSize: 12, letterSpacing: 1 },
  cardTag: {
    position: 'absolute',
    top: 6,
    right: 8,
    color: colors.textMuted,
    fontWeight: '800',
    fontSize: 10,
    letterSpacing: 1,
  },
  wallet: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20 },
  walletText: { color: colors.iconOffWhite, fontSize: 17, ...numberText },
});
