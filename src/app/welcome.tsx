import React, { useEffect, useState } from 'react';
import { Animated, Easing, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Redirect, router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { WELCOME_SVG } from '../assets/art';
import { useApp } from '../lib/store';
import { F } from '../lib/theme';
import { A, PatternBg } from '../components/AuthShell';
import { ND, Reveal, useReduceMotion, useSplashDone } from '../components/motion';

/** The arched-window picture gently floats up and down once it is in place. */
function Floating({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const [f] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (reduce) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(f, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
      Animated.timing(f, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [f, reduce]);
  return <Animated.View style={{ transform: [{ translateY: f.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) }] }}>{children}</Animated.View>;
}

export default function Welcome() {
  const { loggedIn } = useApp();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Wait for the splash to start leaving, then let everything rise in one after another.
  const play = useSplashDone();
  if (loggedIn) return <Redirect href="/" />;
  // Figma frame is 956 tall: illustration 320 × 366, 105 from the top. Shrink it on shorter phones.
  const art = Math.min(366, Math.max(200, height * 0.383));
  return (
    <View style={{ flex: 1, backgroundColor: A.forest }}>
      <PatternBg />
      <View style={{ flex: 1, paddingTop: insets.top + Math.min(105, height * 0.08), paddingBottom: insets.bottom + 47, paddingHorizontal: 30, justifyContent: 'space-between' }}>
        <View style={{ alignItems: 'center', gap: 25 }}>
          <Reveal play={play} from="scale" delay={60}>
            <Floating>
              <SvgXml xml={WELCOME_SVG} width={art * (320 / 366)} height={art} accessibilityLabel="An arched window showing a crescent moon over green hills and a mosque" />
            </Floating>
          </Reveal>
          <View style={{ alignItems: 'center', gap: 9 }}>
            <Reveal play={play} delay={200}>
              <Text style={{ fontFamily: F.medium, fontSize: 12, lineHeight: 16, letterSpacing: 2.8, color: '#BBD0A4' }}>WELCOME TO</Text>
            </Reveal>
            <Reveal play={play} delay={270} distance={28}>
              <Text accessibilityRole="header" style={{ fontFamily: F.bold, fontSize: 76, lineHeight: 80, letterSpacing: -2.5, color: '#EDF4DF' }}>Anchor</Text>
            </Reveal>
            <Reveal play={play} delay={360}>
              <Text style={{ fontFamily: F.regular, fontSize: 19, lineHeight: 27, color: '#D5E3C7', textAlign: 'center', maxWidth: 328 }}>Faith-guided support to break free from watching explicit content, one day at a time.</Text>
            </Reveal>
          </View>
        </View>
        <Reveal play={play} delay={480} distance={40}>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/login', params: { intro: '1' } })}
            style={({ pressed }) => ({ height: 59, borderRadius: 17, backgroundColor: '#EDF4DF', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
            <Text style={{ fontFamily: F.bold, fontSize: 19, color: A.forest }}>Log in</Text>
          </Pressable>
        </Reveal>
      </View>
    </View>
  );
}
