import { Image } from 'expo-image';
import { memo } from 'react';
import type { StyleProp, ImageStyle } from 'react-native';
import { IMAGES } from '../../assets';

const SOURCES = {
  coin: { src: IMAGES.coin, aspect: 207 / 211 },
  star: { src: IMAGES.star, aspect: 233 / 227 },
  heart: { src: IMAGES.heart, aspect: 218 / 209 },
  potion: { src: IMAGES.potion, aspect: 167 / 241 },
} as const;

export type GameIconName = keyof typeof SOURCES;

interface Props {
  name: GameIconName;
  /** Height in px; width follows the art's aspect ratio. */
  size: number;
  /** Greyed-out silhouette (lost heart, star not earned yet). */
  empty?: boolean;
  style?: StyleProp<ImageStyle>;
}

/** Pixel-art icon from the UI sheet (coin, star, heart, potion). */
export const GameIcon = memo(function GameIcon({ name, size, empty, style }: Props) {
  const { src, aspect } = SOURCES[name];
  return (
    <Image
      source={src}
      style={[{ width: Math.round(size * aspect), height: size }, empty && { opacity: 0.55 }, style]}
      tintColor={empty ? '#33403A' : undefined}
      contentFit="contain"
      accessible={false}
    />
  );
});
