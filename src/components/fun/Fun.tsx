import React, { useState } from 'react';
import { Animated, Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { F, useTheme } from '../../lib/theme';
import { Art, ArtName, artTint } from './Art';

// The bright, playful layer of Anchor: chunky "3D" tiles and buttons that sink when pressed.
// Each colour has a face and a darker lip (the visible side that gives the 3D look).
// One family of greens (the user asked for a single colour): the keys only pick a shade.
export const FUN = {
  green: { face: '#1E7A4C', lip: '#125C37', soft: '#DCEFE3', ink: '#0C3A22' },
  sky: { face: '#2E8B57', lip: '#1C6B40', soft: '#DCEFE3', ink: '#0C3A22' },
  sun: { face: '#3FA56B', lip: '#2A8050', soft: '#E3F3E8', ink: '#0C3A22' },
  coral: { face: '#0F4D2E', lip: '#08391F', soft: '#DCEFE3', ink: '#0C3A22' },
  grape: { face: '#2E8B57', lip: '#1C6B40', soft: '#DCEFE3', ink: '#0C3A22' },
  teal: { face: '#1E7A4C', lip: '#125C37', soft: '#DCEFE3', ink: '#0C3A22' },
  pink: { face: '#3FA56B', lip: '#2A8050', soft: '#E3F3E8', ink: '#0C3A22' },
  forest: { face: '#0F4D2E', lip: '#08391F', soft: '#E8F4EC', ink: '#08391F' },
} as const;
export type FunColor = keyof typeof FUN;

const LIP = 6;
const SHADOW = { boxShadow: '0px 6px 18px rgba(15, 77, 46, 0.08)' } as ViewStyle;

/** Sinks into its lip while pressed, then springs back. */
function usePress() {
  const [y] = useState(() => new Animated.Value(0));
  const to = (v: number) => Animated.spring(y, { toValue: v, useNativeDriver: false, speed: 40, bounciness: v ? 0 : 12 }).start();
  return { y, onPressIn: () => to(LIP - 2), onPressOut: () => to(0) };
}

/** A rounded-square white card with an icon in a mint circle. It dips slightly when pressed. */
export function Tile3D({ art, title, sub, color, onPress, style }: {
  art: ArtName; title: string; sub?: string; color: FunColor; onPress?: () => void; filled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const { y, onPressIn, onPressOut } = usePress();
  const scale = y.interpolate({ inputRange: [0, LIP], outputRange: [1, 0.95] });
  const { c, isDark } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={sub ? `${title}. ${sub}` : title} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} style={[{ flex: 1, aspectRatio: 1 }, style]}>
      <Animated.View style={[{ flex: 1, transform: [{ scale }], borderRadius: 26, backgroundColor: c.card, alignItems: 'center', justifyContent: 'center', padding: 10, gap: 6 }, SHADOW]}>
        <View style={{ width: 74, height: 74, borderRadius: 24, backgroundColor: isDark ? c.sage : artTint(art), alignItems: 'center', justifyContent: 'center' }}>
          <Art name={art} size={54} />
        </View>
        <Text numberOfLines={2} style={{ fontFamily: F.semi, fontSize: 16, lineHeight: 19, color: c.ink, textAlign: 'center' }}>{title}</Text>
        {!!sub && <Text numberOfLines={2} style={{ fontFamily: F.regular, fontSize: 12.5, lineHeight: 16, color: c.mute, textAlign: 'center' }}>{sub}</Text>}
      </Animated.View>
    </Pressable>
  );
}

/** Two tiles per row. */
export function TileGrid({ children }: { children: React.ReactNode }) {
  const items = React.Children.toArray(children);
  const rows: React.ReactNode[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 14 }}>
      {rows.map((r, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 14 }}>
          {r}
          {r.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}

/** A chunky full-width button that sinks when pressed. */
export function Btn3D({ title, sub, onPress, color = 'green', art, disabled, style }: {
  title: string; sub?: string; onPress?: () => void; color?: FunColor; art?: ArtName; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const p = FUN[color];
  const { y, onPressIn, onPressOut } = usePress();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}
      style={[{ borderRadius: 20, backgroundColor: disabled ? '#C9D3C4' : p.lip, paddingBottom: LIP, opacity: disabled ? 0.8 : 1 }, style]}>
      <Animated.View style={{ transform: [{ translateY: y }], borderRadius: 20, backgroundColor: disabled ? '#E1E7DD' : p.face, minHeight: sub ? 72 : 58, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', justifyContent: art ? 'flex-start' : 'center', gap: 12 }}>
        {art && <Art name={art} size={46} color="#FFFFFF" />}
        <View style={art ? { flex: 1, alignItems: 'flex-start' } : { flexShrink: 1, alignItems: 'center' }}>
          <Text style={{ fontFamily: F.bold, fontSize: 18, color: '#FFFFFF', letterSpacing: 0.3 }}>{title}</Text>
          {!!sub && <Text style={{ fontFamily: F.medium, fontSize: 13, color: 'rgba(255,255,255,0.92)' }}>{sub}</Text>}
        </View>
      </Animated.View>
    </Pressable>
  );
}

/** A rounded progress bar with a glossy fill. */
export function Bar({ progress, color = 'sun', height = 14 }: { progress: number; color?: FunColor; height?: number }) {
  const p = FUN[color];
  const pct = Math.max(0, Math.min(1, progress)) * 100;
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: '#E6ECE2', overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height, borderRadius: height / 2, backgroundColor: p.face }}>
        <View style={{ position: 'absolute', left: 6, right: 6, top: 3, height: height / 4, borderRadius: height, backgroundColor: 'rgba(255,255,255,0.45)' }} />
      </View>
    </View>
  );
}
