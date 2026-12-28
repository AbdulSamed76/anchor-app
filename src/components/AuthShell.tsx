import React, { useEffect, useRef, useState } from 'react';
import { Animated, Dimensions, Easing, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, TextInputProps, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { F } from '../lib/theme';
import { Icon, IconName } from './Icon';
import { ND, Reveal, useReduceMotion } from './motion';
import { BouncingDots } from './Loader';

export { useReduceMotion };

// Fixed brand colours for the welcome and login screens (they stay the same in dark mode).
export const A = { forest: '#022F09', panel: '#EDF4DF', badge: '#D7E6C2', mute: '#445240', line: '#ABBA9C', white: '#FFFFFF' };

const PATTERN = require('../assets/images/pattern-forest.png');

/**
 * Forest background with the calligraphy pattern from Figma ("Calligraphic pattern", colour-burn at 50%).
 * The blend is baked into the image. It is laid as mirrored tiles at a fixed size, so it covers the whole page on
 * any screen (phone, tablet or a wide browser) and the joins line up. `shift` moves it sideways, in % of a tile.
 */
export function PatternBg({ shift = 0 }: { shift?: number }) {
  const win = useWindowDimensions();
  const scr = Dimensions.get('screen');
  const [box, setBox] = useState({ width: 0, height: 0 });
  const width = Math.max(win.width, scr.width, box.width);
  const height = Math.max(win.height, scr.height, box.height);
  const TW = 460, TH = 818; // one tile, the image at the scale it has on a phone
  const ox = (shift / 100) * TW - TW * 0.08;
  const cols = Math.ceil((width - ox) / TW) + 1, rows = Math.ceil(height / TH) + 1;
  const tiles: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    tiles.push(<Image key={`${r}-${c}`} source={PATTERN} resizeMode="stretch" accessibilityIgnoresInvertColors
      style={{ position: 'absolute', left: ox + c * TW, top: r * TH, width: TW + 1, height: TH + 1, transform: [{ scaleX: c % 2 ? -1 : 1 }, { scaleY: r % 2 ? -1 : 1 }] }} />);
  }
  return (
    <View pointerEvents="none" onLayout={e => { const { width: w, height: h } = e.nativeEvent.layout; if (w > box.width || h > box.height) setBox({ width: w, height: h }); }}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden', backgroundColor: A.forest }}>{tiles}</View>
  );
}

type Intro = 'rise' | 'fromTop' | 'none';

/**
 * Forest background with a sage panel, topped by a rounded crown holding a lock badge.
 * Every time it opens: the pattern fades in, the panel springs up from the bottom, the lock badge pops in, and the
 * header, `fields` and `children` (buttons and links) rise in one after another. `intro` is kept for old callers.
 */
export function AuthShell({ title, sub, fields, children, fade }: { title: string; sub: string; fields: React.ReactNode; children: React.ReactNode; intro?: Intro; fade?: Animated.Value }) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const [run] = useState(() => ({ bg: new Animated.Value(0), panel: new Animated.Value(0), badge: new Animated.Value(0) }));
  useEffect(() => {
    if (reduce) { run.bg.setValue(1); run.panel.setValue(1); run.badge.setValue(1); return; }
    const a = Animated.parallel([
      Animated.timing(run.bg, { toValue: 1, duration: 260, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
      Animated.spring(run.panel, { toValue: 1, damping: 20, stiffness: 120, mass: 1, useNativeDriver: ND }),
      Animated.sequence([Animated.delay(260), Animated.spring(run.badge, { toValue: 1, damping: 10, stiffness: 180, useNativeDriver: ND })]),
    ]);
    a.start();
    return () => a.stop();
  }, [reduce, run]);

  // In the design the crown's top sits 203 of 956 px down the screen.
  const top = Math.max(40, height * (203 / 956) - insets.top);

  return (
    <Animated.View style={{ flex: 1, opacity: fade ?? 1 }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: run.bg }}><PatternBg shift={-3} /></Animated.View>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
            <Animated.View style={{ flexGrow: 1, marginTop: top, transform: [{ translateY: run.panel.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }}>
              <View style={{ position: 'absolute', top: 0, alignSelf: 'center', width: 175, height: 175, borderRadius: 80, backgroundColor: A.panel }} />
              <View style={{ marginTop: 77, flexGrow: 1, backgroundColor: A.panel, borderTopLeftRadius: 80, borderTopRightRadius: 80, paddingHorizontal: 30, paddingBottom: 40 + insets.bottom }}>
                <View style={{ marginTop: -51, gap: 20 }}>
                  <View style={{ alignItems: 'center', gap: 10 }}>
                    <Animated.View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: A.badge, alignItems: 'center', justifyContent: 'center',
                      opacity: run.badge.interpolate({ inputRange: [0, 0.5], outputRange: [0, 1], extrapolate: 'clamp' }),
                      transform: [{ scale: run.badge.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: run.badge.interpolate({ inputRange: [0, 1], outputRange: ['-30deg', '0deg'] }) }] }}>
                      <Icon name="lock" color={A.forest} size={24} sw={2.2} />
                    </Animated.View>
                    <Reveal delay={320}><Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 36, color: A.forest, lineHeight: 44, textAlign: 'center' }}>{title}</Text></Reveal>
                    <Reveal delay={380}><Text style={{ fontFamily: F.regular, fontSize: 16, color: A.mute, textAlign: 'center' }}>{sub}</Text></Reveal>
                  </View>
                  <Reveal delay={460}>{fields}</Reveal>
                  <Reveal delay={560} style={{ gap: 20 }}>{children}</Reveal>
                </View>
              </View>
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Animated.View>
  );
}

const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null;

/** White 59px field with a dark border and leading icon, as in the Figma login. Tapping anywhere on it focuses the text box. */
export function AuthField({ icon, right, onRight, rightLabel, onFocus, onBlur, ...props }: TextInputProps & { icon: IconName; right?: IconName; onRight?: () => void; rightLabel?: string }) {
  const ref = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);
  return (
    <Pressable onPress={() => ref.current?.focus()} accessible={false}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: A.white, borderWidth: focused ? 2 : 1, borderColor: A.forest, borderRadius: 17, paddingHorizontal: focused ? 14 : 15, height: 59 }}>
      <Icon name={icon} color="#000000" size={22} />
      <TextInput ref={ref} placeholderTextColor="#000000" cursorColor={A.forest} selectionColor={Platform.OS === 'web' ? undefined : A.forest} underlineColorAndroid="transparent" {...props}
        onFocus={e => { setFocused(true); onFocus?.(e); }} onBlur={e => { setFocused(false); onBlur?.(e); }}
        style={[{ flex: 1, minWidth: 0, alignSelf: 'stretch', fontFamily: F.regular, fontSize: 18, color: '#000000', paddingVertical: 0 }, noOutline]} />
      {right && <Pressable accessibilityRole="button" accessibilityLabel={rightLabel} onPress={onRight} hitSlop={10}><Icon name={right} color="#000000" size={22} /></Pressable>}
    </Pressable>
  );
}

export function AuthButton({ title, onPress, busy }: { title: string; onPress: () => void; busy?: boolean }) {
  return (
    <Pressable accessibilityRole="button" disabled={busy} onPress={onPress}
      style={({ pressed }) => ({ height: 59, borderRadius: 17, backgroundColor: A.forest, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : pressed ? 0.85 : 1 })}>
      {busy ? <BouncingDots color={A.white} size={9} /> : <Text style={{ fontFamily: F.bold, fontSize: 19, color: A.white }}>{title}</Text>}
    </Pressable>
  );
}

export function OrDivider() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: A.line }} />
      <Text style={{ fontFamily: F.regular, fontSize: 14, color: A.mute }}>or</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: A.line }} />
    </View>
  );
}

export function GoogleButton({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={({ pressed }) => ({ height: 59, borderRadius: 17, backgroundColor: A.white, borderWidth: 1, borderColor: A.forest, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
      <Svg width={20} height={20} viewBox="0 0 48 48">
        <Path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.1C12.4 13.7 17.7 9.5 24 9.5z" />
        <Path fill="#4285F4" d="M46.1 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.4c-.5 2.9-2.2 5.3-4.6 7l7.1 5.5c4.2-3.9 7.2-9.6 7.2-16.9z" />
        <Path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.6 10.7z" />
        <Path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.7 2.3-8.8 2.3-6.3 0-11.6-4.2-13.5-10l-7.9 6.1C6.6 42.6 14.6 48 24 48z" />
      </Svg>
      <Text style={{ fontFamily: F.medium, fontSize: 17, color: '#000000' }}>{title}</Text>
    </Pressable>
  );
}

export function AuthError({ text }: { text: string }) {
  if (!text) return null;
  return <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.medium, fontSize: 14, color: '#B2281E', textAlign: 'center' }}>{text}</Text>;
}

export function AuthPrompt({ q, action, onPress }: { q: string; action: string; onPress: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 5, marginTop: 8 }}>
      <Text style={{ fontFamily: F.regular, fontSize: 15, color: A.mute }}>{q}</Text>
      <Pressable accessibilityRole="link" onPress={onPress} hitSlop={8}><Text style={{ fontFamily: F.bold, fontSize: 15, color: A.forest, textDecorationLine: 'underline' }}>{action}</Text></Pressable>
    </View>
  );
}
