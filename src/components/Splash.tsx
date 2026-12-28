import React, { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop, SvgXml } from 'react-native-svg';
import { SPLASH_LOGO_SVG } from '../assets/art';
import { F } from '../lib/theme';
import { A, PatternBg } from './AuthShell';
import { ND, SPRING, SplashCtx, useReduceMotion } from './motion';

// The opening splash, in the current style of app launches: short (about 2 seconds), one clear brand moment,
// then a smooth hand-off into the first screen.
//  1. A soft glow breathes in behind the logo; the cream badge springs in with a small turn.
//  2. Two rings ripple out from the badge; the name rises in letter by letter, then the tagline.
//  3. Exit ("zoom through"): the splash grows and fades away while the first screen settles in from slightly
//     smaller, and the first screen's own content rises in at the same moment (see `useSplashDone`).

const LOGO_W = 56.16, LOGO_H = 60.06;
const LOGO = SPLASH_LOGO_SVG.split('{{C}}').join(A.forest).split('{{W}}').join('3.51');
const NAME = 'Anchor'.split('');
const EXIT_AT = 1550, EXIT_MS = 560;

export function SplashGate({ children }: { children: React.ReactNode }) {
  const reduce = useReduceMotion();
  const [show, setShow] = useState(true);       // the splash layer is on screen
  const [revealing, setRevealing] = useState(false); // the first screen may play its entrance
  const [v] = useState(() => ({
    glow: new Animated.Value(0), badge: new Animated.Value(0), ring1: new Animated.Value(0), ring2: new Animated.Value(0),
    letters: NAME.map(() => new Animated.Value(0)), tag: new Animated.Value(0), exit: new Animated.Value(0),
  }));

  useEffect(() => {
    if (reduce) { v.exit.setValue(1); const t = setTimeout(() => { setRevealing(true); setShow(false); }, 0); return () => clearTimeout(t); }
    const ring = (r: Animated.Value, d: number) => Animated.sequence([Animated.delay(d), Animated.timing(r, { toValue: 1, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: ND })]);
    const intro = Animated.parallel([
      Animated.timing(v.glow, { toValue: 1, duration: 900, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
      Animated.sequence([Animated.delay(120), Animated.spring(v.badge, { toValue: 1, damping: 11, stiffness: 160, mass: 0.9, useNativeDriver: ND })]),
      ring(v.ring1, 380), ring(v.ring2, 620),
      Animated.sequence([Animated.delay(520), Animated.stagger(55, v.letters.map(l => Animated.spring(l, { toValue: 1, ...SPRING, useNativeDriver: ND })))]),
      Animated.sequence([Animated.delay(980), Animated.timing(v.tag, { toValue: 1, duration: 380, easing: Easing.out(Easing.quad), useNativeDriver: ND })]),
    ]);
    intro.start();
    const t1 = setTimeout(() => {
      setRevealing(true);
      Animated.timing(v.exit, { toValue: 1, duration: EXIT_MS, easing: Easing.bezier(0.6, 0, 0.2, 1), useNativeDriver: ND }).start(({ finished }) => { if (finished) setShow(false); });
    }, EXIT_AT);
    return () => { intro.stop(); clearTimeout(t1); };
  }, [reduce, v]);

  const badgeScale = Animated.add(
    v.badge.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    v.exit.interpolate({ inputRange: [0, 1], outputRange: [0, 0.35] }),
  );
  const ringStyle = (r: Animated.Value) => ({
    opacity: r.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.55, 0] }),
    transform: [{ scale: r.interpolate({ inputRange: [0, 1], outputRange: [1, 2.7] }) }],
  });

  return (
    <SplashCtx.Provider value={revealing}>
      <View style={{ flex: 1, backgroundColor: A.forest }}>
        {/* The app underneath settles in from slightly smaller as the splash leaves. */}
        <Animated.View style={{ flex: 1, opacity: v.exit.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0, 0.4, 1] }), transform: [{ scale: v.exit.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) }] }}>
          {children}
        </Animated.View>

        {show && (
          <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
            opacity: v.exit.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 0.15, 0] }),
            transform: [{ scale: v.exit.interpolate({ inputRange: [0, 1], outputRange: [1, 1.14] }) }] }}>
            <PatternBg />
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
              {/* Glow behind the badge. */}
              <Animated.View style={{ position: 'absolute', opacity: v.glow, transform: [{ scale: v.glow.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] }) }] }}>
                <Svg width={340} height={340}>
                  <Defs>
                    <RadialGradient id="sglow" cx="50%" cy="50%" r="50%">
                      <Stop offset="0" stopColor="#A8C48D" stopOpacity={0.45} />
                      <Stop offset="1" stopColor="#A8C48D" stopOpacity={0} />
                    </RadialGradient>
                  </Defs>
                  <Circle cx={170} cy={170} r={170} fill="url(#sglow)" />
                </Svg>
              </Animated.View>
              <View style={{ alignItems: 'center', gap: 26, marginTop: -30 }}>
                <View style={{ width: 112, height: 112, alignItems: 'center', justifyContent: 'center' }}>
                  {[v.ring1, v.ring2].map((r, i) => (
                    <Animated.View key={i} style={[{ position: 'absolute', width: 112, height: 112, borderRadius: 56, borderWidth: 2, borderColor: '#EDF4DF' }, ringStyle(r)]} />
                  ))}
                  <Animated.View style={{ width: 112, height: 112, borderRadius: 56, backgroundColor: '#EDF4DF', alignItems: 'center', justifyContent: 'center',
                    opacity: v.badge.interpolate({ inputRange: [0, 0.4], outputRange: [0, 1], extrapolate: 'clamp' }),
                    transform: [{ scale: badgeScale }, { rotate: v.badge.interpolate({ inputRange: [0, 1], outputRange: ['-24deg', '0deg'] }) }] }}>
                    <SvgXml xml={LOGO} width={LOGO_W * 1.15} height={LOGO_H * 1.15} />
                  </Animated.View>
                </View>
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <View style={{ flexDirection: 'row' }}>
                    {NAME.map((ch, i) => (
                      <Animated.Text key={i} style={{ fontFamily: F.bold, fontSize: 52, letterSpacing: -1.5, color: '#EDF4DF',
                        opacity: v.letters[i].interpolate({ inputRange: [0, 0.6], outputRange: [0, 1], extrapolate: 'clamp' }),
                        transform: [{ translateY: v.letters[i].interpolate({ inputRange: [0, 1], outputRange: [26, 0] }) }] }}>{ch}</Animated.Text>
                    ))}
                  </View>
                  <Animated.View style={{ opacity: v.tag, transform: [{ translateY: v.tag.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
                    <Text style={{ fontFamily: F.medium, fontSize: 14, letterSpacing: 2.4, color: '#BBD0A4' }}>STAY CLOSE TO ALLAH</Text>
                  </Animated.View>
                </View>
              </View>
            </View>
          </Animated.View>
        )}
      </View>
    </SplashCtx.Provider>
  );
}
