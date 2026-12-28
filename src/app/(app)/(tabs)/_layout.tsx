import React, { useEffect, useState } from 'react';
import { Animated, LayoutChangeEvent, Pressable, View } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, Stop } from 'react-native-svg';
import { TabSpace } from '../../../components/tabSpace';
import { Tabs, type BottomTabBarProps } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F, useTheme } from '../../../lib/theme';
import { Icon, IconName } from '../../../components/Icon';
import { ND, SPRING, useReduceMotion } from '../../../components/motion';

const TABS: Record<string, [string, IconName]> = { index: ['Home', 'home'], messages: ['Messages', 'msg'], deeds: ['Deeds', 'tasks'], me: ['Me', 'user'] };
const DEEP = '#0F4D2E';
// Light mode: a light green glass bar with a deep forest green circle for the selected tab. Dark mode: the reverse.
const TONE = {
  light: { circle: DEEP, on: '#FFFFFF', off: '#2F6B47', label: DEEP, glow: 'rgba(15,77,46,0.10)', glowEdge: 'rgba(15,77,46,0.20)', top: '#EEF9F1', bottom: '#C6E8D1', edge: 0.85, shine: 0.55 },
  dark: { circle: '#7FD6A4', on: '#06180D', off: 'rgba(220,239,227,0.78)', label: '#FFFFFF', glow: 'rgba(220,239,227,0.16)', glowEdge: 'rgba(220,239,227,0.22)', top: '#2B6B47', bottom: '#123B26', edge: 0.35, shine: 0.28 },
};
const BAR_H = 66;
const DOT = 54; // the light green circle that holds the active icon
const DOT_Y = 12; // the circle's centre, measured down from the bar's top edge
const LIFT = BAR_H / 2 - DOT_Y; // how far the active icon rises into the circle
// The notch: a bowl cut into the bar's top edge around the circle, with rounded shoulders.
const BOWL = DOT / 2 + 7;
const SHOULDER = 13;
const NOTCH_W = 2 * (BOWL + SHOULDER);
const BAR_R = 24;
const MIN_PAD = 14;

/**
 * One tab: its icon lifts into the circle when it becomes active, and squeezes when pressed.
 * Hovering (mouse on web, or a finger resting on it on the phone) raises an inactive icon a little inside a soft
 * glow and lets its name peek in underneath.
 */
function TabItem({ on, label, icon, onPress, reduce, dark }: { on: boolean; label: string; icon: IconName; onPress: () => void; reduce: boolean; dark: boolean }) {
  const tone = dark ? TONE.dark : TONE.light;
  const [a] = useState(() => new Animated.Value(on ? 1 : 0));
  const [press] = useState(() => new Animated.Value(1));
  const [h] = useState(() => new Animated.Value(0));
  const hover = (v: number) => { if (reduce) { h.setValue(v); return; } Animated.spring(h, { toValue: v, damping: 14, stiffness: 220, useNativeDriver: ND }).start(); };
  useEffect(() => {
    if (reduce) { a.setValue(on ? 1 : 0); return; }
    const anim = Animated.spring(a, { toValue: on ? 1 : 0, damping: 13, stiffness: 170, mass: 0.8, useNativeDriver: ND });
    anim.start();
    return () => anim.stop();
  }, [on, reduce, a]);
  const squeeze = (v: number) => Animated.spring(press, { toValue: v, damping: 12, stiffness: 300, useNativeDriver: ND }).start();
  const lift = Animated.add(a.interpolate({ inputRange: [0, 1], outputRange: [0, -LIFT] }), h.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }));
  const hoverScale = h.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });
  const glow = Animated.multiply(h, a.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }));
  const labelOn = Animated.multiply(glow, 0.9);
  const pop = a.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1.18, 1.06] });
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={label} onPress={onPress}
      onPressIn={() => { squeeze(0.86); hover(1); }} onPressOut={() => { squeeze(1); hover(0); }} onHoverIn={() => hover(1)} onHoverOut={() => hover(0)}
      style={{ flex: 1, height: BAR_H, alignItems: 'center', justifyContent: 'center' }}>
      {/* The soft glow behind an inactive icon while it is hovered. */}
      <Animated.View pointerEvents="none" style={{ position: 'absolute', width: 46, height: 46, borderRadius: 23, top: BAR_H / 2 - 27, backgroundColor: tone.glow, borderWidth: 1, borderColor: tone.glowEdge,
        opacity: glow, transform: [{ scale: glow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }} />
      <Animated.View style={{ width: DOT, height: DOT, alignItems: 'center', justifyContent: 'center', transform: [{ translateY: lift }, { scale: Animated.multiply(Animated.multiply(pop, press), hoverScale) }] }}>
        {/* Two icons crossfade: pale on the bar, deep green inside the circle. */}
        <Animated.View style={{ position: 'absolute', opacity: a.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }}>
          <Icon name={icon} color={tone.off} size={24} sw={2} />
        </Animated.View>
        <Animated.View style={{ opacity: a }}>
          <Icon name={icon} color={tone.on} size={25} sw={2.4} />
        </Animated.View>
      </Animated.View>
      <Animated.Text numberOfLines={1} style={{ position: 'absolute', bottom: 9, fontFamily: F.bold, fontSize: 12.5, color: tone.label, opacity: labelOn,
        transform: [{ translateY: labelOn.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>{label}</Animated.Text>
    </Pressable>
  );
}

/** The bar's outline: a rounded rectangle with a bowl-shaped notch whose left edge is at `l`. */
function barPath(w: number, l: number) {
  const R = BAR_R, H = BAR_H, S = SHOULDER, N = NOTCH_W;
  return `M${R} 0 L${l} 0 C${l + 8} 0 ${l + S} 4 ${l + S} ${DOT_Y} A${BOWL} ${BOWL} 0 0 0 ${l + N - S} ${DOT_Y} ` +
    `C${l + N - S} 4 ${l + N - 8} 0 ${l + N} 0 L${w - R} 0 A${R} ${R} 0 0 1 ${w} ${R} L${w} ${H - R} A${R} ${R} 0 0 1 ${w - R} ${H} ` +
    `L${R} ${H} A${R} ${R} 0 0 1 0 ${H - R} L0 ${R} A${R} ${R} 0 0 1 ${R} 0 Z`;
}

/**
 * A light green glass bar floating over the page, with a curved notch cut into its top edge. A deep green circle sits in
 * the notch above the active tab; when the tab changes, notch and circle spring across together (the circle dips
 * into the bar on the way) and the new icon lifts up into the circle.
 */
function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const reduce = useReduceMotion();
  const n = state.routes.length;
  const [w, setW] = useState(0);
  const [pos] = useState(() => new Animated.Value(state.index));
  const [p, setP] = useState(state.index); // where the notch is now, in tabs (follows the spring)
  useEffect(() => {
    const id = pos.addListener(({ value }) => setP(value));
    return () => pos.removeListener(id);
  }, [pos]);
  useEffect(() => {
    if (reduce) { pos.setValue(state.index); return; }
    // JS-driven: the bar's outline is redrawn as the notch moves.
    const anim = Animated.spring(pos, { toValue: state.index, ...SPRING, damping: 16, useNativeDriver: false });
    anim.start();
    return () => anim.stop();
  }, [state.index, reduce, pos]);
  // Side padding: enough that the first and last tabs' notch stays clear of the bar's rounded ends, so the notch
  // always sits exactly under its circle.
  const need = BAR_R + NOTCH_W / 2 + 6;
  const PAD = w ? Math.max(MIN_PAD, (need - w / (2 * n)) / (1 - 1 / n)) : MIN_PAD;
  const tabW = w ? (w - PAD * 2) / n : 0;
  // The notch's left edge, kept clear of the bar's rounded ends.
  const l = PAD + tabW * (p + 0.5) - NOTCH_W / 2;
  const frac = p - Math.floor(p);
  const dip = 20 * Math.min(frac, 1 - frac); // sinks into the bar half way between two tabs
  const tone = isDark ? TONE.dark : TONE.light;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 10) + 6 }}>
      <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)}
        style={{ flexDirection: 'row', height: BAR_H, paddingHorizontal: PAD, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {w > 0 && (
          <Svg pointerEvents="none" width={w} height={BAR_H + 14} style={{ position: 'absolute', top: 0, left: 0 }}>
            {/* A soft shadow under the bar: the same shape, lower down and faint. */}
            {/* Frosted glass: see-through green with a soft light-to-deep gradient, a bright edge and a shine on top,
                so the page shows through the bar as it scrolls underneath. */}
            <Defs>
              <LinearGradient id="tabglass" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={tone.top} stopOpacity={isDark ? 0.8 : 0.84} />
                <Stop offset="1" stopColor={tone.bottom} stopOpacity={0.9} />
              </LinearGradient>
              <LinearGradient id="tabshine" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#FFFFFF" stopOpacity={tone.shine} />
                <Stop offset="0.45" stopColor="#FFFFFF" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <G transform="translate(0 5)"><Path d={barPath(w, l)} fill="#0F4D2E" fillOpacity={0.08} /></G>
            <Path d={barPath(w, l)} fill="url(#tabglass)" />
            <Path d={barPath(w, l)} fill="url(#tabshine)" />
            <Path d={barPath(w, l)} fill="none" stroke="#FFFFFF" strokeOpacity={tone.edge} strokeWidth={1.2} />
          </Svg>
        )}
        {w > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', left: l + NOTCH_W / 2 - DOT / 2, top: DOT_Y - DOT / 2 + dip, width: DOT, height: DOT, borderRadius: DOT / 2, backgroundColor: tone.circle,
            shadowColor: '#0F4D2E', shadowOpacity: 0.3, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 8 }} />
        )}
        {state.routes.map((r, i) => {
          const on = state.index === i;
          const [label, icon] = TABS[r.name] ?? [r.name, 'home'];
          return (
            <TabItem key={r.key} on={on} label={label} icon={icon} reduce={reduce} dark={isDark}
              onPress={() => { const e = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!on && !e.defaultPrevented) navigateToTab(r.key); }} />
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  // The room the floating bar takes, so pages can keep their last content (and pinned buttons) above it.
  const space = BAR_H + Math.max(insets.bottom, 10) + 6 + 12;
  return (
    <TabSpace.Provider value={space}>
      <Tabs tabBar={p => <TabBar {...p} />} screenOptions={{ headerShown: false, animation: 'shift' }}>
        <Tabs.Screen name="index" />
        <Tabs.Screen name="messages" />
        <Tabs.Screen name="deeds" />
        <Tabs.Screen name="me" />
      </Tabs>
    </TabSpace.Provider>
  );
}
