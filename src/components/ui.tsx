import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextStyle, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { F, useTheme } from '../lib/theme';
import { Icon, IconName } from './Icon';
import { PageBackdrop } from './scene/Scene';
import { Reveal, Stagger } from './motion';
import { useTabSpace } from './tabSpace';

/** Soft green shadow under white cards and round buttons. */
export const softShadow = { boxShadow: '0px 6px 18px rgba(15, 77, 46, 0.08)' } as ViewStyle;

type V = 'h1' | 'h2' | 'h3' | 'body' | 'b' | 'note' | 'label' | 'big' | 'small';
const SIZES: Record<V, [number, string, number]> = {
  h1: [28, F.bold, 1.18], h2: [22, F.bold, 1.2], h3: [18, F.semi, 1.3], body: [16, F.regular, 1.45], b: [16, F.semi, 1.4],
  note: [13, F.regular, 1.4], small: [12, F.regular, 1.35], label: [12, F.semi, 1.3], big: [52, F.bold, 1.05],
};

export function T({ v = 'body', style, children, color, center, ...rest }: { v?: V; style?: StyleProp<TextStyle>; children?: React.ReactNode; color?: string; center?: boolean } & React.ComponentProps<typeof Text>) {
  const { c, scale } = useTheme();
  const [size, family, lh] = SIZES[v];
  const s = v === 'big' ? size : size * scale;
  const col = color ?? (v === 'note' || v === 'small' ? c.mute : v === 'label' ? c.mid : c.ink);
  return (
    <Text {...rest} style={[{ fontSize: s, fontFamily: family, color: col, lineHeight: s * lh, letterSpacing: v === 'label' ? 1 : 0, textTransform: v === 'label' ? 'uppercase' : 'none', textAlign: center ? 'center' : undefined }, style]}>
      {children}
    </Text>
  );
}

/** A white page with 24px side padding. `bottom` is space kept for the tab bar. */
export function Screen({ children, scroll = true, gap = 18, top = 12, bottom = 40, bg, stagger }: { children: React.ReactNode; scroll?: boolean; gap?: number; top?: number; bottom?: number; bg?: string; stagger?: boolean }) {
  const { c, isDark } = useTheme();
  bottom += useTabSpace(); // room for the floating tab bar on tab pages
  // Every page rises in softly when it opens; with `stagger`, its sections rise in one after another.
  const box = { paddingHorizontal: 24, paddingTop: top, paddingBottom: bottom, gap, maxWidth: 560, width: '100%', alignSelf: 'center', flexGrow: 1 } as const;
  const inner = stagger ? <View style={box}><Stagger step={65} start={40}>{children}</Stagger></View> : <Reveal distance={14} style={box}>{children}</Reveal>;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: bg ?? c.bg }}>
      {!bg && <PageBackdrop night={isDark} />}
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>{inner}</ScrollView> : inner}
    </SafeAreaView>
  );
}

export const goBack = (fallback: string = '/') => (router.canGoBack() ? router.back() : router.replace(fallback as never));

export function RoundBtn({ icon, onPress, label, bg, color, size = 48 }: { icon: IconName; onPress?: () => void; label: string; bg?: string; color?: string; size?: number }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? c.card, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 }, bg ? null : softShadow]}>
      <Icon name={icon} color={color ?? c.ink} size={size * 0.45} />
    </Pressable>
  );
}

/** Back (or close) button, optional title and subtitle, optional right-hand content. */
export function TopBar({ title, sub, close, onBack, right }: { title?: string; sub?: string; close?: boolean; onBack?: () => void; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <RoundBtn icon={close ? 'x' : 'back'} label={close ? 'Close' : 'Back'} onPress={onBack ?? (() => goBack())} />
      <View style={{ flex: 1 }}>
        {!!title && <T v="h3" style={{ fontFamily: F.bold, fontSize: 24 }}>{title}</T>}
        {!!sub && <T v="note">{sub}</T>}
      </View>
      {right}
    </View>
  );
}

export function Heading({ title, sub, center }: { title: string; sub?: string; center?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T v="h1" center={center}>{title}</T>
      {!!sub && <T center={center} color={c.mute}>{sub}</T>}
    </View>
  );
}

type BtnKind = 'primary' | 'secondary' | 'soft' | 'danger' | 'light';
export function Btn({ title, onPress, kind = 'primary', style, disabled, icon, small }: { title: string; onPress?: () => void; kind?: BtnKind; style?: StyleProp<ViewStyle>; disabled?: boolean; icon?: IconName; small?: boolean }) {
  const { c } = useTheme();
  const bg = { primary: c.ink, secondary: c.bg, soft: c.sage, danger: c.dangerBg, light: '#EDF4DF' }[kind];
  const fg = { primary: c.onInk, secondary: c.ink, soft: c.ink, danger: c.danger, light: '#022F09' }[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ backgroundColor: bg, borderWidth: kind === 'secondary' ? 1.5 : 0, borderColor: c.ink, borderRadius: small ? 12 : 17, minHeight: small ? 40 : 56, paddingHorizontal: small ? 14 : 18, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, style]}>
      {icon && <Icon name={icon} color={fg} size={small ? 16 : 20} />}
      <Text style={{ color: fg, fontFamily: small ? F.semi : F.bold, fontSize: small ? 14 : 18 }}>{title}</Text>
    </Pressable>
  );
}

export function Card({ children, style, tint = 'white', pad = 18, onPress, label }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; tint?: 'white' | 'sage' | 'forest' | 'outline'; pad?: number; onPress?: () => void; label?: string }) {
  const { c } = useTheme();
  const st: ViewStyle = {
    backgroundColor: tint === 'sage' ? c.sage : tint === 'forest' ? c.ink : c.card,
    borderWidth: tint === 'white' || tint === 'outline' ? 1 : 0, borderColor: c.line, borderRadius: 22, padding: pad, gap: 8,
    ...(tint === 'white' ? softShadow : null),
  };
  if (onPress) return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [st, { opacity: pressed ? 0.85 : 1 }, style]}>{children}</Pressable>;
  return <View style={[st, style]}>{children}</View>;
}

export function Chips<K extends string>({ options, value, onChange, multi, label }: { options: [K, string][]; value: K | K[]; onChange: (v: any) => void; multi?: boolean; label?: string }) {
  const { c } = useTheme();
  const sel = (v: K) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <View accessibilityLabel={label} style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {options.map(([v, l]) => (
        <Pressable key={v} accessibilityRole={multi ? 'checkbox' : 'radio'} accessibilityState={{ checked: sel(v) }}
          onPress={() => { if (multi && Array.isArray(value)) onChange(sel(v) ? value.filter(x => x !== v) : [...value, v]); else onChange(v); }}
          style={{ borderWidth: 1.5, borderColor: sel(v) ? c.ink : c.sage2, backgroundColor: sel(v) ? c.ink : c.bg, borderRadius: 999, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: sel(v) ? c.onInk : c.ink, fontFamily: sel(v) ? F.semi : F.regular, fontSize: 15 }}>{l}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** 56px field with an optional icon on the left and an action on the right. */
/** No browser focus ring (it showed as a coloured box on the web); focus shows as a darker green border instead. */
export const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;
/** Anchor green for the cursor, selection and (Android) underline, instead of the phone's accent colour. */
export const inputColors = (ink: string) => ({ cursorColor: ink, selectionColor: Platform.OS === 'web' ? undefined : ink, underlineColorAndroid: 'transparent' });

export function Input({ icon, right, onRight, rightLabel, style, onFocus, onBlur, ...props }: TextInputProps & { icon?: IconName; right?: IconName; onRight?: () => void; rightLabel?: string }) {
  const { c } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ flexDirection: 'row', alignItems: props.multiline ? 'flex-start' : 'center', gap: 12, borderWidth: 1.5, borderColor: focused ? c.mid : c.line, borderRadius: 22, paddingHorizontal: 18, minHeight: 58, backgroundColor: c.card }, softShadow, style as ViewStyle]}>
      {icon && <Icon name={icon} color={c.ink} size={22} />}
      <TextInput placeholderTextColor={c.mute} {...inputColors(c.ink)} {...props}
        onFocus={e => { setFocused(true); onFocus?.(e); }} onBlur={e => { setFocused(false); onBlur?.(e); }}
        style={[{ flex: 1, fontSize: 17, fontFamily: F.regular, color: c.ink, paddingVertical: 14, minHeight: props.multiline ? 96 : undefined, textAlignVertical: props.multiline ? 'top' : 'center' }, noOutline]} />
      {right && <Pressable accessibilityRole="button" accessibilityLabel={rightLabel} onPress={onRight} hitSlop={8}><Icon name={right} color={c.ink} size={22} /></Pressable>}
    </View>
  );
}

export function Row({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ flexDirection: 'row', gap: 10 }, style]}>{children}</View>;
}

/** Small uppercase section label. */
export function Label({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  const { c } = useTheme();
  return <T v="label" color={warn ? c.danger : c.mid}>{children}</T>;
}
export const Section = Label;

/** An encouraging line in a bordered box. */
export function Words({ children, center }: { children: React.ReactNode; center?: boolean }) {
  const { c } = useTheme();
  return <View style={{ borderWidth: 1.5, borderColor: c.sage2, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16 }}><T v="b" center={center} style={{ fontFamily: F.medium, lineHeight: 23 }}>{children}</T></View>;
}

/** Sage box with an icon, for notes and privacy messages. */
export function Note({ children, icon = 'info' }: { children: React.ReactNode; icon?: IconName }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: c.sage, borderRadius: 16, padding: 14, alignItems: 'flex-start' }}>
      <Icon name={icon} color={c.mid} size={18} />
      <T v="note" color={c.ink} style={{ flex: 1, lineHeight: 19 }}>{children}</T>
    </View>
  );
}

export function IconBadge({ icon, bg, color, size = 44, radius = 14 }: { icon: IconName; bg?: string; color?: string; size?: number; radius?: number }) {
  const { c } = useTheme();
  return <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: bg ?? c.sage, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} color={color ?? c.ink} size={size * 0.48} /></View>;
}

export function Avatar({ letter, size = 48, dark }: { letter: string; size?: number; dark?: boolean }) {
  const { c } = useTheme();
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: dark ? c.ink : c.sage, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: size * 0.4, color: dark ? c.onInk : c.ink }}>{letter.toUpperCase()}</Text></View>;
}

/** A tappable list row: optional badge, title, subtitle, trailing content. */
export function ListRow({ icon, title, sub, onPress, right, highlight, chevron = true }: { icon?: IconName; title: string; sub?: string; onPress?: () => void; right?: React.ReactNode; highlight?: boolean; chevron?: boolean }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 14, borderRadius: 20, backgroundColor: highlight ? c.sage : c.card, borderWidth: highlight ? 0 : 1, borderColor: c.line, opacity: pressed ? 0.85 : 1, ...(highlight ? null : softShadow) })}>
      {icon && <IconBadge icon={icon} bg={highlight ? c.ink : c.sage} color={highlight ? c.onInk : c.ink} radius={22} />}
      <View style={{ flex: 1, gap: 2 }}><T v="b" style={{ fontSize: 17 }}>{title}</T>{!!sub && <T v="note">{sub}</T>}</View>
      {right}
      {chevron && <Icon name="chev" color={c.mute} size={20} />}
    </Pressable>
  );
}

/** Numbered steps, each in a sage circle. */
export function Steps({ items }: { items: string[] }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 14 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 13, color: c.ink }}>{i + 1}</Text></View>
          <T style={{ flex: 1, fontSize: 15, lineHeight: 22 }}>{t}</T>
        </View>
      ))}
    </View>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} onPress={() => onChange(!value)} hitSlop={8}
      style={{ width: 50, height: 30, borderRadius: 15, backgroundColor: value ? c.ink : c.sage2, padding: 3, alignItems: value ? 'flex-end' : 'flex-start', justifyContent: 'center' }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' }} />
    </Pressable>
  );
}

/** A full-screen sheet over a dimmed background. */
export function SheetBox({ children }: { children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(2,47,9,.45)', justifyContent: 'flex-end' }}>
      <View style={{ backgroundColor: c.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36, gap: 12 }}>{children}</View>
    </View>
  );
}
