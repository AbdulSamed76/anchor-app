// The one loading animation used everywhere something has to load: a crescent that turns slowly inside a soft
// ring, with three dots that bounce underneath. Greens only, works in light and dark mode, and calms down to a
// gentle fade when the phone asks for reduced motion.
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text, View, ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { F, useTheme } from '../lib/theme';
import { useReduceMotion } from './motion';

type Props = { label?: string; size?: number; tone?: 'auto' | 'light' | 'dark'; style?: ViewStyle };

export function Loader({ label, size = 56, tone = 'auto', style }: Props) {
  const { c, isDark } = useTheme();
  const calm = useReduceMotion();
  const [spin] = useState(() => new Animated.Value(0));
  const [dots] = useState(() => [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]);
  const onDark = tone === 'dark' || (tone === 'auto' && isDark);
  const ink = onDark ? '#DCEFE3' : '#0F4D2E';
  const soft = onDark ? 'rgba(220,239,227,0.18)' : '#DCEFE3';

  useEffect(() => {
    const turn = Animated.loop(Animated.timing(spin, { toValue: 1, duration: calm ? 2400 : 1600, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }));
    const bounce = Animated.loop(Animated.stagger(140, dots.map(d => Animated.sequence([
      Animated.timing(d, { toValue: 1, duration: 300, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(d, { toValue: 0, duration: 300, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.delay(240),
    ]))));
    turn.start(); bounce.start();
    return () => { turn.stop(); bounce.stop(); };
  }, [calm, spin, dots]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const breathe = spin.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, calm ? 1 : 1.06, 1] });
  const r = size / 2;

  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label ?? 'Loading'} style={[{ alignItems: 'center', justifyContent: 'center', gap: 14 }, style]}>
      <Animated.View style={{ width: size, height: size, transform: [{ scale: breathe }] }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute' }}>
          <Circle cx={r} cy={r} r={r - 3} stroke={soft} strokeWidth={4} fill="none" />
        </Svg>
        <Animated.View style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: calm ? '0deg' : rotate }] }}>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            {/* An arc riding the ring */}
            <Path d={`M ${r} 3 A ${r - 3} ${r - 3} 0 0 1 ${size - 3} ${r}`} stroke={ink} strokeWidth={4} strokeLinecap="round" fill="none" />
          </Svg>
        </Animated.View>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          {/* Crescent in the middle */}
          <Path d="M58 30a22 22 0 1 0 14 34 18 18 0 1 1-14-34z" fill={ink} />
        </Svg>
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: 7 }}>
        {dots.map((d, i) => (
          <Animated.View key={i} style={{
            width: 8, height: 8, borderRadius: 4, backgroundColor: ink, opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
            transform: [{ translateY: calm ? 0 : d.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }],
          }} />
        ))}
      </View>
      {!!label && <Text style={{ fontFamily: F.medium, fontSize: 14, color: onDark ? '#DCEFE3' : c.mute, textAlign: 'center' }}>{label}</Text>}
    </View>
  );
}

/** A full screen with the loader in the middle (start-up, opening a page). */
export function LoadingScreen({ label }: { label?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Loader label={label} />
    </View>
  );
}

/** Just the three bouncing dots, small enough for a button. */
export function BouncingDots({ color = '#FFFFFF', size = 7 }: { color?: string; size?: number }) {
  const calm = useReduceMotion();
  const [dots] = useState(() => [new Animated.Value(0), new Animated.Value(0), new Animated.Value(0)]);
  useEffect(() => {
    const bounce = Animated.loop(Animated.stagger(140, dots.map(d => Animated.sequence([
      Animated.timing(d, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(d, { toValue: 0, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      Animated.delay(200),
    ]))));
    bounce.start();
    return () => bounce.stop();
  }, [dots]);
  return (
    <View accessibilityLabel="Loading" style={{ flexDirection: 'row', gap: size * 0.8, alignItems: 'center' }}>
      {dots.map((d, i) => (
        <Animated.View key={i} style={{
          width: size, height: size, borderRadius: size / 2, backgroundColor: color,
          opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }),
          transform: [{ translateY: calm ? 0 : d.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.8] }) }],
        }} />
      ))}
    </View>
  );
}
