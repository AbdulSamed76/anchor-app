import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { F } from '../../lib/theme';
import { useApp } from '../../lib/store';
import { shownFill, starSummary, STARS_PER_MOON } from '../../lib/stars';
import { Art } from './Art';
import { Check, Sparkle } from 'lucide-react-native';
import { Btn3D } from './Fun';

// Three full-screen celebrations, each with its own animation:
//  streak: a fire that flares up while the day count ticks over (after "I stayed clean")
//  urge:   a shield lands in a burst of light (after beating an urge)
//  repair: dawn breaks behind a rising crescent (after a fast or good deed that repairs a slip)
//  deed:   this month's star fills up a little, with sparkles (after a good deed or all five prayers)
//  star:   a month's star is earned; every 12th star brings a moon

export type CelebrationKind = 'streak' | 'urge' | 'repair' | 'deed' | 'star';
export type Celebration = { kind: CelebrationKind; n?: number; title?: string; sub?: string };

const ND = Platform.OS !== 'web';
const loop = (v: Animated.Value, ms: number, delay = 0) =>
  Animated.loop(Animated.sequence([
    Animated.delay(delay),
    Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
    Animated.timing(v, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: ND }),
  ]));

export function CelebrationModal({ c, onClose }: { c: Celebration | null; onClose: () => void }) {
  return (
    <Modal visible={!!c} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      {c?.kind === 'streak' && <StreakFire n={c.n ?? 1} onClose={onClose} />}
      {c?.kind === 'urge' && <UrgeWin sub={c.sub} onClose={onClose} />}
      {c?.kind === 'repair' && <RepairDawn sub={c.sub} onClose={onClose} />}
      {c?.kind === 'deed' && <DeedStar title={c.title} sub={c.sub} onClose={onClose} />}
      {c?.kind === 'star' && <StarEarned n={c.n ?? 1} onClose={onClose} />}
    </Modal>
  );
}

/** Things that pop in from below, one after another. */
function useEntrance(count: number) {
  const [vals] = useState(() => Array.from({ length: count }, () => new Animated.Value(0)));
  useEffect(() => {
    Animated.stagger(140, vals.map(v => Animated.spring(v, { toValue: 1, useNativeDriver: ND, speed: 10, bounciness: 10 }))).start();
  }, [vals]);
  return (i: number) => ({ opacity: vals[i], transform: [{ translateY: vals[i].interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }] });
}

/** Little lights that float upwards and fade, forever. */
function Embers({ colors, count = 16, from = 0.75 }: { colors: string[]; count?: number; from?: number }) {
  const { width, height } = useWindowDimensions();
  const [ps] = useState(() => Array.from({ length: count }, (_, i) => ({
    x: (i * 61) % 100, size: 4 + ((i * 7) % 6), dur: 2200 + ((i * 337) % 1800), delay: (i * 173) % 2000,
    color: colors[i % colors.length], v: new Animated.Value(0),
  })));
  useEffect(() => {
    const anims = ps.map(p => Animated.loop(Animated.sequence([
      Animated.delay(p.delay),
      Animated.timing(p.v, { toValue: 1, duration: p.dur, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
      Animated.timing(p.v, { toValue: 0, duration: 0, useNativeDriver: ND }),
    ])));
    anims.forEach(a => a.start());
    return () => anims.forEach(a => a.stop());
  }, [ps]);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
      {ps.map((p, i) => (
        <Animated.View key={i} style={{
          position: 'absolute', left: (p.x / 100) * width, top: height * from, width: p.size, height: p.size, borderRadius: p.size, backgroundColor: p.color,
          opacity: p.v.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 0.8, 0] }),
          transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [0, -height * 0.55] }) },
            { translateX: p.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, i % 2 ? 14 : -14, 0] }) }],
        }} />
      ))}
    </View>
  );
}

function Shell({ bg, children, footer }: { bg: React.ReactNode; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: '#05230F' }}>
      {bg}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 14 }}>{children}</View>
      <View style={{ padding: 24, paddingBottom: 40, gap: 12 }}>{footer}</View>
    </View>
  );
}

// ---------- 1. Streak: the fire flares up ----------
function Flame3D({ size }: { size: number }) {
  return (
    <Svg width={size} height={size * 1.2} viewBox="0 0 100 120">
      <Defs>
        <RadialGradient id="fl-glow" cx="0.5" cy="0.62" r="0.5">
          <Stop offset="0" stopColor="#FFB547" stopOpacity="0.55" />
          <Stop offset="1" stopColor="#FFB547" stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="fl-out" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FF9A2E" /><Stop offset="1" stopColor="#E0531F" /></LinearGradient>
        <LinearGradient id="fl-mid" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFD54A" /><Stop offset="1" stopColor="#FF9A2E" /></LinearGradient>
        <LinearGradient id="fl-in" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFFBE6" /><Stop offset="1" stopColor="#FFE07A" /></LinearGradient>
      </Defs>
      <Ellipse cx={50} cy={74} rx={50} ry={46} fill="url(#fl-glow)" />
      <Path d="M50 6C56 26 84 38 84 72a34 34 0 0 1-68 0c0-16 8-27 16-33 1 11 7 18 14 19C44 42 44 24 50 6z" fill="url(#fl-out)" />
      <Path d="M52 36c3 12 20 20 20 40a22 22 0 0 1-44 0c0-9 4-15 9-19 1 7 4 11 9 12-1-12 1-22 6-33z" fill="url(#fl-mid)" />
      <Path d="M51 62c2 7 11 11 11 21a11 11 0 0 1-22 0c0-6 3-9 6-11 1 4 3 6 5 6 0-6 0-11 0-16z" fill="url(#fl-in)" />
      <Ellipse cx={38} cy={58} rx={4} ry={10} fill="#FFFFFF" opacity={0.35} transform="rotate(-18 38 58)" />
    </Svg>
  );
}

function StreakFire({ n, onClose }: { n: number; onClose: () => void }) {
  const pop = useEntrance(4);
  const [flare] = useState(() => new Animated.Value(0));
  const [flick] = useState(() => new Animated.Value(0));
  const [tick] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(flare, { toValue: 1, useNativeDriver: ND, speed: 4, bounciness: 14 }).start();
    const l = loop(flick, 420); l.start();
    Animated.sequence([Animated.delay(700), Animated.spring(tick, { toValue: 1, useNativeDriver: ND, speed: 8, bounciness: 12 })]).start();
    return () => l.stop();
  }, [flare, flick, tick]);
  const today = new Date().getDay();
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  return (
    <Shell
      bg={<>
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs><RadialGradient id="st-bg" cx="0.5" cy="0.38" r="0.65"><Stop offset="0" stopColor="#2B5A1C" /><Stop offset="1" stopColor="#05230F" /></RadialGradient></Defs>
          <Rect x={0} y={0} width={100} height={100} fill="url(#st-bg)" />
        </Svg>
        <Embers colors={['#FFB547', '#FFD54A', '#FF8A3D']} from={0.5} />
      </>}
      footer={<Btn3D title="Alhamdulillah" color="green" onPress={onClose} />}>
      <Animated.View style={{ transform: [{ scale: flare.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }, { scaleY: flick.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) }, { rotate: flick.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) }] }}>
        <Flame3D size={170} />
      </Animated.View>
      <View style={{ height: 76, overflow: 'hidden', alignItems: 'center' }}>
        <Animated.Text style={{ fontFamily: F.bold, fontSize: 64, lineHeight: 76, color: '#FFD54A', opacity: tick.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0, 0] }), transform: [{ translateY: tick.interpolate({ inputRange: [0, 1], outputRange: [0, -60] }) }] }}>{Math.max(0, n - 1)}</Animated.Text>
        <Animated.Text style={{ position: 'absolute', fontFamily: F.bold, fontSize: 64, lineHeight: 76, color: '#FFD54A', opacity: tick, transform: [{ translateY: tick.interpolate({ inputRange: [0, 1], outputRange: [60, 0] }) }, { scale: tick.interpolate({ inputRange: [0, 0.8, 1], outputRange: [0.6, 1.15, 1] }) }] }}>{n}</Animated.Text>
      </View>
      <Animated.Text style={[{ fontFamily: F.bold, fontSize: 26, color: '#FFFFFF', textAlign: 'center' }, pop(0)]}>{n === 1 ? 'Day one. Bismillah!' : `${n} day streak!`}</Animated.Text>
      <Animated.Text style={[{ fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.85)', textAlign: 'center' }, pop(1)]}>You chose Allah over your desire today. Keep the fire burning tomorrow.</Animated.Text>
      <Animated.View style={[{ flexDirection: 'row', gap: 8, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 18, padding: 10 }, pop(2)]}>
        {days.map((d, i) => {
          const on = i === today || (i < today && today - i < n);
          return (
            <View key={i} style={{ alignItems: 'center', gap: 4 }}>
              <Text style={{ fontFamily: F.semi, fontSize: 12, color: 'rgba(255,255,255,0.7)' }}>{d}</Text>
              <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#FF9A2E' : 'rgba(255,255,255,0.12)', borderWidth: i === today ? 2 : 0, borderColor: '#FFE07A' }}>
                {on && <Check color="#FFFFFF" size={16} strokeWidth={3} />}
              </View>
            </View>
          );
        })}
      </Animated.View>
    </Shell>
  );
}

// ---------- 2. Urge beaten: a shield lands in a burst of light ----------
function Rays({ color }: { color: string }) {
  const [spin] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const l = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: ND }));
    l.start();
    return () => l.stop();
  }, [spin]);
  return (
    <Animated.View style={{ position: 'absolute', width: 520, height: 520, transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }}>
      <Svg width={520} height={520} viewBox="-100 -100 200 200">
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={i} d="M0 0 L-9 -100 L9 -100Z" fill={color} opacity={0.12} transform={`rotate(${i * 30})`} />
        ))}
      </Svg>
    </Animated.View>
  );
}

function UrgeWin({ sub, onClose }: { sub?: string; onClose: () => void }) {
  const pop = useEntrance(3);
  const [drop] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  const [glow] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([
      Animated.spring(drop, { toValue: 1, useNativeDriver: ND, speed: 6, bounciness: 16 }),
      Animated.timing(ring, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
    ]).start();
    const l = loop(glow, 1100); l.start();
    return () => l.stop();
  }, [drop, ring, glow]);
  return (
    <Shell
      bg={<>
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs><RadialGradient id="uw-bg" cx="0.5" cy="0.4" r="0.7"><Stop offset="0" stopColor="#1F7A4C" /><Stop offset="1" stopColor="#05230F" /></RadialGradient></Defs>
          <Rect x={0} y={0} width={100} height={100} fill="url(#uw-bg)" />
        </Svg>
        <Embers colors={['#FFE07A', '#FFFFFF', '#7FD6A4']} count={22} from={0.9} />
      </>}
      footer={<Btn3D title="Alhamdulillah" color="green" onPress={onClose} />}>
      <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
        <Rays color="#FFE07A" />
        <Animated.View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 4, borderColor: '#FFE07A', opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.8] }) }] }} />
        <Animated.View style={{ opacity: glow.interpolate({ inputRange: [0, 1], outputRange: [0.35, 0.7] }), position: 'absolute', width: 180, height: 180, borderRadius: 90, backgroundColor: '#7FD6A4' }} />
        <Animated.View style={{ transform: [{ translateY: drop.interpolate({ inputRange: [0, 1], outputRange: [-260, 0] }) }, { scale: drop.interpolate({ inputRange: [0, 1], outputRange: [1.4, 1] }) }] }}>
          <Art name="shield" size={150} color="#FFE07A" sw={1.6} />
        </Animated.View>
      </View>
      <Animated.Text style={[{ fontFamily: F.bold, fontSize: 30, color: '#FFFFFF', textAlign: 'center' }, pop(0)]}>You beat the urge!</Animated.Text>
      <Animated.Text style={[{ fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.88)', textAlign: 'center' }, pop(1)]}>{sub ?? 'The wave rose and fell, and you stayed standing. That is real strength.'}</Animated.Text>
    </Shell>
  );
}

// ---------- 3. Repair: dawn breaks behind a rising crescent ----------
function RepairDawn({ sub, onClose }: { sub?: string; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const pop = useEntrance(3);
  const [dawn] = useState(() => new Animated.Value(0));
  const [rise] = useState(() => new Animated.Value(0));
  const [twinkle] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.parallel([
      Animated.timing(dawn, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.quad), useNativeDriver: ND }),
      Animated.spring(rise, { toValue: 1, useNativeDriver: ND, speed: 2, bounciness: 6 }),
    ]).start();
    const l = loop(twinkle, 900); l.start();
    return () => l.stop();
  }, [dawn, rise, twinkle]);
  return (
    <Shell
      bg={<>
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs><LinearGradient id="rd-night" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#031A0B" /><Stop offset="1" stopColor="#0B3A22" /></LinearGradient></Defs>
          <Rect x={0} y={0} width={100} height={100} fill="url(#rd-night)" />
        </Svg>
        <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: dawn }}>
          <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
            <Defs>
              <LinearGradient id="rd-dawn" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#0B3A22" />
                <Stop offset="0.55" stopColor="#2E8B57" />
                <Stop offset="0.85" stopColor="#F2C46B" />
                <Stop offset="1" stopColor="#FFE7B0" />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={100} height={100} fill="url(#rd-dawn)" />
          </Svg>
        </Animated.View>
        {Array.from({ length: 18 }, (_, i) => (
          <Animated.View key={i} style={{ position: 'absolute', left: `${(i * 37) % 100}%`, top: ((i * 53) % 40) / 100 * height, width: 3, height: 3, borderRadius: 2, backgroundColor: '#FFFFFF', opacity: twinkle.interpolate({ inputRange: [0, 1], outputRange: i % 2 ? [0.2, 0.9] : [0.9, 0.2] }) }} />
        ))}
        <Svg width="100%" height={140} viewBox="0 0 400 140" preserveAspectRatio="none" style={{ position: 'absolute', bottom: 0 }}>
          <Path d="M0 70 Q100 40 200 64 T400 54 V140 H0Z" fill="#1F5139" />
          <Path d="M0 100 Q120 80 240 98 T400 92 V140 H0Z" fill="#0F3A22" />
        </Svg>
      </>}
      footer={<Btn3D title="Alhamdulillah" color="green" onPress={onClose} />}>
      <Animated.View style={{ transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [180, 0] }) }] }}>
        <Svg width={170} height={170} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="rd-halo" cx="0.5" cy="0.5" r="0.5"><Stop offset="0" stopColor="#FFF3C4" stopOpacity="0.8" /><Stop offset="1" stopColor="#FFF3C4" stopOpacity="0" /></RadialGradient>
            <LinearGradient id="rd-moon" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF4C8" /><Stop offset="1" stopColor="#E7B24A" /></LinearGradient>
          </Defs>
          <Circle cx={50} cy={50} r={50} fill="url(#rd-halo)" />
          <Path d="M56 18A32 32 0 1 0 80 66A25 25 0 1 1 56 18Z" fill="#C58E2C" transform="translate(0 3)" />
          <Path d="M56 18A32 32 0 1 0 80 66A25 25 0 1 1 56 18Z" fill="url(#rd-moon)" />
          <Ellipse cx={30} cy={44} rx={4} ry={10} fill="#FFFFFF" opacity={0.4} transform="rotate(15 30 44)" />
          <G transform="translate(70 26)"><Path d="M0 -7l2 4.5 5 .7-3.6 3.4.9 5-4.3-2.3-4.3 2.3.9-5-3.6-3.4 5-.7z" fill="#FFE07A" /></G>
        </Svg>
      </Animated.View>
      <Animated.Text style={[{ fontFamily: F.bold, fontSize: 28, color: '#FFFFFF', textAlign: 'center' }, pop(0)]}>A new dawn</Animated.Text>
      <Animated.Text style={[{ fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.92)', textAlign: 'center' }, pop(1)]}>{sub ?? 'You did your repair after the slip. May Allah accept it from you. A clean page starts now.'}</Animated.Text>
    </Shell>
  );
}

// ---------- 4. Good deed: this month's star fills a little ----------
const STAR_D = 'M50 6l12.6 27.4 29.9 3.4-22.3 20.3 6.2 29.5L50 71.6 23.6 86.6l6.2-29.5L7.5 36.8l29.9-3.4z';

/** A star whose gold rises from the bottom, from `from` to `to` (0 to 1). */
function FillingStar({ size, from, to }: { size: number; from: number; to: number }) {
  const [v] = useState(() => new Animated.Value(from));
  useEffect(() => {
    Animated.sequence([Animated.delay(450), Animated.timing(v, { toValue: to, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: false })]).start();
  }, [v, to]);
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
        <Path d={STAR_D} fill="rgba(255,255,255,0.14)" stroke="#FFE07A" strokeOpacity={0.5} strokeWidth={2.5} strokeLinejoin="round" />
      </Svg>
      <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden', height: v.interpolate({ inputRange: [0, 0.001, 1], outputRange: [0, size * 0.134, size * 0.94] }) }}>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute', bottom: 0 }}>
          <Defs><LinearGradient id="fs-g" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF0A8" /><Stop offset="1" stopColor="#E9A23B" /></LinearGradient></Defs>
          <Path d={STAR_D} fill="url(#fs-g)" stroke="#C98A1E" strokeWidth={2.5} strokeLinejoin="round" />
          <Path d="M50 16l7 15" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={5} strokeLinecap="round" />
        </Svg>
      </Animated.View>
    </View>
  );
}

/** Twinkling sparkles in a ring around the star. */
function Sparkles() {
  const [vals] = useState(() => Array.from({ length: 8 }, () => new Animated.Value(0)));
  useEffect(() => {
    const ls = vals.map((v, i) => loop(v, 700 + (i % 3) * 200, i * 160));
    ls.forEach(l => l.start());
    return () => ls.forEach(l => l.stop());
  }, [vals]);
  return (
    <>
      {vals.map((v, i) => {
        const a = (i / vals.length) * Math.PI * 2;
        return (
          <Animated.View key={i} pointerEvents="none" style={{ position: 'absolute', left: 120 + Math.cos(a) * 112 - 9, top: 120 + Math.sin(a) * 112 - 9, opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.1] }) }] }}>
            <Sparkle size={18} color={i % 2 ? '#FFFFFF' : '#FFE07A'} fill={i % 2 ? '#FFFFFF' : '#FFE07A'} />
          </Animated.View>
        );
      })}
    </>
  );
}

function DeedStar({ title, sub, onClose }: { title?: string; sub?: string; onClose: () => void }) {
  const { state } = useApp();
  const pop = useEntrance(3);
  const [cur] = useState(() => (state ? starSummary(state).cur : null));
  const to = shownFill(cur ? cur.fill : 0.1);
  const from = shownFill(Math.max(0, (cur ? cur.fill : 0.1) - (cur ? 1 / cur.goal : 0.1)));
  const left = cur ? Math.max(0, cur.goal - cur.good) : 0;
  return (
    <Shell
      bg={<>
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs><RadialGradient id="ds-bg" cx="0.5" cy="0.4" r="0.7"><Stop offset="0" stopColor="#1F7A4C" /><Stop offset="1" stopColor="#05230F" /></RadialGradient></Defs>
          <Rect x={0} y={0} width={100} height={100} fill="url(#ds-bg)" />
        </Svg>
        <Embers colors={['#FFE07A', '#FFFFFF', '#FFD54A']} count={18} from={0.85} />
      </>}
      footer={<Btn3D title="Alhamdulillah" color="green" onPress={onClose} />}>
      <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
        <Rays color="#FFE07A" />
        <Sparkles />
        <FillingStar size={170} from={from} to={to} />
      </View>
      <Animated.Text style={[{ fontFamily: F.bold, fontSize: 28, color: '#FFFFFF', textAlign: 'center' }, pop(0)]}>{title ?? 'Good deed done!'}</Animated.Text>
      <Animated.Text style={[{ fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.9)', textAlign: 'center' }, pop(1)]}>{sub ?? 'May Allah accept it from you.'}</Animated.Text>
      {cur && (
        <Animated.View style={[{ backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, paddingVertical: 10, paddingHorizontal: 16 }, pop(2)]}>
          <Text style={{ fontFamily: F.semi, fontSize: 14, color: '#FFE07A', textAlign: 'center' }}>
            {cur.earned ? `Your ${cur.label} star is earned!` : `${cur.label} star: ${cur.good} of ${cur.goal} good days · ${left} to go`}
          </Text>
        </Animated.View>
      )}
    </Shell>
  );
}

// ---------- 5. A month's star earned (and a moon every 12 stars) ----------
function StarEarned({ n, onClose }: { n: number; onClose: () => void }) {
  const pop = useEntrance(3);
  const moon = n % STARS_PER_MOON === 0;
  const moons = Math.floor(n / STARS_PER_MOON);
  const [land] = useState(() => new Animated.Value(0));
  const [ring] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.sequence([
      Animated.spring(land, { toValue: 1, useNativeDriver: ND, speed: 5, bounciness: 16 }),
      Animated.timing(ring, { toValue: 1, duration: 1000, easing: Easing.out(Easing.cubic), useNativeDriver: ND }),
    ]).start();
  }, [land, ring]);
  return (
    <Shell
      bg={<>
        <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none" viewBox="0 0 100 100">
          <Defs><RadialGradient id="se-bg" cx="0.5" cy="0.4" r="0.7"><Stop offset="0" stopColor={moon ? '#1B4A6B' : '#2B5A1C'} /><Stop offset="1" stopColor="#05230F" /></RadialGradient></Defs>
          <Rect x={0} y={0} width={100} height={100} fill="url(#se-bg)" />
        </Svg>
        <Embers colors={['#FFE07A', '#FFFFFF', '#FFD54A']} count={26} from={0.95} />
      </>}
      footer={<Btn3D title="Alhamdulillah" color="green" onPress={onClose} />}>
      <View style={{ width: 240, height: 240, alignItems: 'center', justifyContent: 'center' }}>
        <Rays color="#FFE07A" />
        <Animated.View style={{ position: 'absolute', width: 200, height: 200, borderRadius: 100, borderWidth: 4, borderColor: '#FFE07A', opacity: ring.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }), transform: [{ scale: ring.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1.9] }) }] }} />
        <Animated.View style={{ transform: [{ scale: land.interpolate({ inputRange: [0, 1], outputRange: [0.1, 1] }) }, { rotate: land.interpolate({ inputRange: [0, 1], outputRange: ['-120deg', '0deg'] }) }] }}>
          {moon ? (
            <Svg width={170} height={170} viewBox="0 0 100 100">
              <Defs><LinearGradient id="se-m" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#FFF4C8" /><Stop offset="1" stopColor="#E7B24A" /></LinearGradient></Defs>
              <Path d="M56 14A35 35 0 1 0 84 68A27 27 0 1 1 56 14Z" fill="url(#se-m)" />
            </Svg>
          ) : (
            <Svg width={170} height={170} viewBox="0 0 100 100">
              <Defs><LinearGradient id="se-s" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#FFF0A8" /><Stop offset="1" stopColor="#E9A23B" /></LinearGradient></Defs>
              <Path d={STAR_D} fill="url(#se-s)" stroke="#C98A1E" strokeWidth={2.5} strokeLinejoin="round" />
            </Svg>
          )}
        </Animated.View>
      </View>
      <Animated.Text style={[{ fontFamily: F.bold, fontSize: 28, color: '#FFFFFF', textAlign: 'center' }, pop(0)]}>{moon ? (moons === 1 ? 'You earned a moon!' : `Moon number ${moons}!`) : 'You earned this month’s star!'}</Animated.Text>
      <Animated.Text style={[{ fontFamily: F.regular, fontSize: 16, lineHeight: 22, color: 'rgba(255,255,255,0.9)', textAlign: 'center' }, pop(1)]}>
        {moon ? 'Twelve months of stars. Your moon now shines next to your name.' : `That is ${n} ${n === 1 ? 'star' : 'stars'}. ${STARS_PER_MOON - (n % STARS_PER_MOON)} more for a moon.`}
      </Animated.Text>
    </Shell>
  );
}
