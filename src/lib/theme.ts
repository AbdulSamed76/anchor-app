import { useColorScheme } from 'react-native';
import { useApp } from './store';

// Colours from the Figma file. White is the main background; forest and sage decorate it.
const light = {
  bg: '#FFFFFF',       // screen background
  ink: '#0C3A22',      // headings, primary text, primary buttons (deep green from the new design)
  text: '#0C3A22',
  mute: '#4E6157',     // secondary text
  sage: '#DCEFE3',     // soft mint cards, chips and circles
  sage2: '#C7E6D3',    // borders, empty beads
  line: '#E1EDE5',     // hairlines
  mid: '#2E8B57',      // section labels, icon accents
  leaf: '#A8C48D',     // chart bars, small highlights
  amber: '#E9A23B',    // streak flame and slip days only
  onInk: '#FFFFFF',    // text on forest
  card: '#FFFFFF',
  danger: '#B2281E',
  dangerBg: '#FBECEA',
  forest: '#022F09',   // always-dark brand surface (welcome, login header)
};
const dark: typeof light = {
  bg: '#06180D', ink: '#E6F4EA', text: '#E6F4EA', mute: '#A9BFB0', sage: '#143B24', sage2: '#1F4A31', line: '#1D3D2A',
  mid: '#7FD6A4', leaf: '#6F9461', amber: '#E9A23B', onInk: '#06180D', card: '#0D2A18', danger: '#FF8A7A', dangerBg: '#3A1410',
  forest: '#022F09',
};
export type Colors = typeof light;

export const F = {
  regular: 'Outfit_400Regular', medium: 'Outfit_500Medium', semi: 'Outfit_600SemiBold', bold: 'Outfit_700Bold',
  quran: 'AmiriQuran_400Regular',
};

export function useTheme() {
  const sys = useColorScheme();
  const { state } = useApp();
  const pref = state?.prefs.theme ?? 'light';
  const isDark = pref === 'dark' || (pref === 'system' && sys === 'dark');
  const scale = state?.prefs.large ? 1.12 : 1;
  return { c: isDark ? dark : light, isDark, scale };
}
