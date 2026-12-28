import React from 'react';
import { Pressable, StyleProp, Text, View, ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { F, useTheme } from '../lib/theme';
import { WELCOME_SVG } from '../assets/art';
import { Icon, IconName } from './Icon';
import { softShadow } from './ui';
import { Icon3D, to3D } from './Icon3D';

// The soft, rounded "habit app" look: two-tone icons on tinted squares, white stat tiles, a deep progress card with
// a picture, habit rows with round ticks. Colours stay in Anchor's greens, with a few soft accents for variety.

export const TONES = {
  green: { fg: '#1E7A4C', bg: '#DCEFE3' },
  teal: { fg: '#11806F', bg: '#D3F0EA' },
  gold: { fg: '#C2851A', bg: '#FBEED2' },
  sky: { fg: '#2C7DB5', bg: '#DCEDF8' },
  rose: { fg: '#C94F66', bg: '#FBE2E6' },
  lilac: { fg: '#6A5CC4', bg: '#E9E6FA' },
} as const;
export type Tone = keyof typeof TONES;

/** A 3D icon (or, for names with no 3D version, a two-tone line icon) on a tinted rounded square. */
export function DuoIcon({ name, tone = 'green', size = 44, round }: { name: IconName; tone?: Tone; size?: number; round?: boolean }) {
  const { isDark } = useTheme();
  const t = TONES[tone];
  const d3 = to3D(name);
  return (
    <View style={{ width: size, height: size, borderRadius: round ? size / 2 : size * 0.32, backgroundColor: isDark ? t.fg + '33' : t.bg, alignItems: 'center', justifyContent: 'center' }}>
      {d3 ? <Icon3D name={d3} size={size * 0.66} />
        : <Icon name={name} color={isDark ? '#FFFFFF' : t.fg} fill={(isDark ? '#FFFFFF' : t.fg) + '26'} size={size * 0.52} sw={2} />}
    </View>
  );
}

/** The white stat tile: icon on top, a small label, a big value and its unit. */
export function StatTile({ icon, tone, label, value, unit, onPress }: { icon: IconName; tone: Tone; label: string; value: string | number; unit: string; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${label}: ${value} ${unit}`} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => [{ flex: 1, backgroundColor: c.card, borderRadius: 22, paddingVertical: 14, paddingHorizontal: 8, alignItems: 'center', gap: 4, transform: [{ scale: pressed ? 0.97 : 1 }] }, softShadow]}>
      <DuoIcon name={icon} tone={tone} size={42} />
      <Text numberOfLines={1} style={{ fontFamily: F.medium, fontSize: 12.5, color: c.mute, marginTop: 2 }}>{label}</Text>
      <Text style={{ fontFamily: F.bold, fontSize: 24, lineHeight: 28, color: c.ink }}>{value}</Text>
      <Text style={{ fontFamily: F.regular, fontSize: 11.5, color: c.mute }}>{unit}</Text>
    </Pressable>
  );
}

/** A bar split into equal pieces, filled from the left. */
export function SegBar({ done, total, color = '#7FD6A4', empty = 'rgba(255,255,255,0.22)', height = 10 }: { done: number; total: number; color?: string; empty?: string; height?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {Array.from({ length: total }, (_, i) => (
        <View key={i} style={{ flex: 1, height, borderRadius: height, backgroundColor: i < done ? color : empty }} />
      ))}
    </View>
  );
}

/** The deep green progress card, with the arched-window picture (crescent over the hills and mosque). */
export function ProgressCard({ title, done, total, chips, onPress }: { title: string; done: number; total: number; chips: string[]; onPress?: () => void }) {
  return (
    <Pressable accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${title}: ${done} of ${total}`} onPress={onPress} disabled={!onPress}
      style={({ pressed }) => [{ backgroundColor: '#0F4D2E', borderRadius: 26, padding: 16, paddingLeft: 12, flexDirection: 'row', alignItems: 'center', gap: 12, overflow: 'hidden', transform: [{ scale: pressed ? 0.98 : 1 }] }, softShadow]}>
      <View style={{ position: 'absolute', left: -30, bottom: -40, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(127,214,164,0.16)' }} />
      <SvgXml xml={WELCOME_SVG} width={78} height={89} />
      <View style={{ flex: 1, gap: 10 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 17, color: '#FFFFFF' }}>{title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1 }}><SegBar done={done} total={total} /></View>
          <Text style={{ fontFamily: F.bold, fontSize: 14, color: '#FFFFFF' }}>{done}/{total}</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {chips.map(ch => (
            <View key={ch} style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 }}>
              <Text style={{ fontFamily: F.medium, fontSize: 12, color: '#E6F4EA' }}>{ch}</Text>
            </View>
          ))}
        </View>
      </View>
    </Pressable>
  );
}

/** A round tick: filled green with a check when done, an empty ring when not. */
export function CheckCircle({ on, size = 28 }: { on: boolean; size?: number }) {
  const { c } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: on ? '#2E9E5B' : 'transparent', borderWidth: on ? 0 : 2, borderColor: c.sage2, alignItems: 'center', justifyContent: 'center' }}>
      {on && <Icon name="check" color="#FFFFFF" size={size * 0.6} sw={3} />}
    </View>
  );
}

/** One habit: icon square, title and a small line under it, and a tick (or a custom right side). */
export function HabitRow({ icon, tone, title, sub, done, onPress, onLong, right, style }: { icon: IconName; tone: Tone; title: string; sub?: string; done?: boolean; onPress?: () => void; onLong?: () => void; right?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const body = (
    <>
      <DuoIcon name={icon} tone={tone} size={44} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.semi, fontSize: 16, color: c.ink, textDecorationLine: done ? 'line-through' : 'none' }}>{title}</Text>
        {!!sub && <Text style={{ fontFamily: F.regular, fontSize: 13, color: c.mute }}>{sub}</Text>}
      </View>
    </>
  );
  const a11y = { accessibilityRole: done === undefined ? 'button' : 'checkbox', accessibilityState: done === undefined ? undefined : { checked: done }, accessibilityLabel: sub ? `${title}. ${sub}` : title } as const;
  const card = [{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: c.card, borderRadius: 20, paddingVertical: 12, paddingHorizontal: 14 }, softShadow, style] as const;
  // With its own controls on the right (buttons), the row's tap area sits beside them, never around them.
  if (right) {
    return (
      <View style={card}>
        <Pressable {...a11y} onPress={onPress} onLongPress={onLong} style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.75 : 1 })}>{body}</Pressable>
        {right}
      </View>
    );
  }
  return (
    <Pressable {...a11y} onPress={onPress} onLongPress={onLong} style={({ pressed }) => [...card, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}>
      {body}
      {done !== undefined && <CheckCircle on={done} />}
    </Pressable>
  );
}

/** A section title with an optional small action on the right. */
export function SectionHead({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 }}>
      <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 19, color: c.ink }}>{title}</Text>
      {!!action && (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 14, color: c.mid }}>{action}</Text>
          <Icon name="chev" color={c.mid} size={16} />
        </Pressable>
      )}
    </View>
  );
}

/** A little speech bubble, like the "Let's start small!" note in the design. */
export function Bubble({ text }: { text: string }) {
  const { c } = useTheme();
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: 16, borderBottomRightRadius: 4, paddingHorizontal: 12, paddingVertical: 7 }, softShadow]}>
      <Text style={{ fontFamily: F.semi, fontSize: 13, color: c.mid }}>{text}</Text>
    </View>
  );
}
