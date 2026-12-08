/** Forest palette + glass UI tokens. Single source of truth for colors. */
export const colors = {
  // Scenery
  skyTop: '#9ED9C3',
  skyBottom: '#DDF1D2',
  hillFar: '#5E9C6B',
  hillMid: '#3F7A4E',
  treeDark: '#24533A',
  treeLight: '#3D7E4F',
  ground: '#6B4A2B',
  groundDark: '#4E3520',
  grass: '#5DB04F',
  grassLight: '#86CF63',
  wood: '#A0703F',
  stone: '#7D8A84',
  coin: '#F4CF4A',
  coinShade: '#C99A22',
  star: '#FFF2A8',
  hazard: '#C24B3A',
  water: '#3E7FA8',
  flagPole: '#E8E6D9',
  flag: '#E05A47',

  // UI — "dark-green glass"
  glassFill: 'rgba(20, 52, 34, 0.45)',
  glassFillPressed: 'rgba(32, 78, 50, 0.65)',
  glassBorder: 'rgba(168, 196, 160, 0.55)',
  iconOffWhite: '#F1F0E6',
  textMuted: 'rgba(241, 240, 230, 0.7)',
  scrim: 'rgba(8, 22, 14, 0.6)',
  heart: '#E86A5C',
  locked: 'rgba(241, 240, 230, 0.35)',
} as const;

export const ui = {
  borderWidth: 1.5,
  radius: 14,
  controlSize: 72,
  iconButtonSize: 52,
} as const;
