import React, { useEffect, useState } from 'react';
import { Animated, Easing, Platform, Text, View } from 'react-native';
import { F, useTheme } from '../../lib/theme';
import { Camel } from '../games/Companion';
import { FunColor } from './Fun';
import { HeroScene } from '../scene/Scene';

/** Sabr the camel cheering from a bright banner, with a speech bubble. He bobs gently and blinks. */
export function Mascot({ say, sub, children }: { say: string; sub?: string; color?: FunColor; children?: React.ReactNode }) {
  const [bob] = useState(() => new Animated.Value(0));
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(bob, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
    ]));
    loop.start();
    const id = setInterval(() => { setBlink(true); setTimeout(() => setBlink(false), 150); }, 3000);
    return () => { loop.stop(); clearInterval(id); };
  }, [bob]);
  const { isDark } = useTheme();
  const ty = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  return (
    <View style={{ backgroundColor: '#1F5139', borderRadius: 28, paddingBottom: 5 }}>
      <View style={{ borderRadius: 28, padding: 16, paddingBottom: 12, overflow: 'hidden', gap: 10 }}>
        <HeroScene night={isDark} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
          <Animated.View style={{ transform: [{ translateY: ty }] }}>
            <Camel mouth={0} blink={blink} happy width={120} />
          </Animated.View>
          <View style={{ flex: 1, marginBottom: 40 }}>
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, borderBottomLeftRadius: 4, paddingHorizontal: 14, paddingVertical: 10 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 17, lineHeight: 22, color: '#1B2A1E' }}>{say}</Text>
              {!!sub && <Text style={{ fontFamily: F.medium, fontSize: 13, lineHeight: 18, color: '#5B6B57', marginTop: 2 }}>{sub}</Text>}
            </View>
          </View>
        </View>
        {children}
      </View>
    </View>
  );
}
