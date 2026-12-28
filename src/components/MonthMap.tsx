import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { F, useTheme } from '../lib/theme';
import { pad, today } from '../lib/date';
import { dayScore } from '../lib/deeds';
import { goodDays, starSummary } from '../lib/stars';
import type { AppState } from '../lib/types';
import { StarShape } from './fun/Stars';

// The month as a winding trail, like a game map: one stop per day, snaking left and right down the card,
// with this month's star waiting at the end. Good days light up gold, today pulses.

const COLS = 5;
const ROW = 74;     // distance between rows
const R = 19;       // stop radius
const SIDE = ROW / 2 + 4;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ND = Platform.OS !== 'web';
const GOLD = '#E9A23B';
const DEEP = '#0F4D2E';

function Pulse({ size }: { size: number }) {
  const [v] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const l = Animated.loop(Animated.timing(v, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: ND }));
    l.start();
    return () => l.stop();
  }, [v]);
  return (
    <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: DEEP,
      opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }), transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.7] }) }] }} />
  );
}

export function MonthMap({ s }: { s: AppState }) {
  const { c } = useTheme();
  const [w, setW] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const t = today();
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth();
  const n = new Date(y, m + 1, 0).getDate();
  const good = useMemo(() => goodDays(s), [s]);
  const cur = useMemo(() => starSummary(s).cur, [s]);

  // Stop positions: rows of five, alternating direction; the month's star is one more stop at the end.
  const stops = n + 1;
  const rows = Math.ceil(stops / COLS);
  const dx = w > 0 ? (w - SIDE * 2) / (COLS - 1) : 0;
  const pos = (i: number) => {
    const r = Math.floor(i / COLS), k = i % COLS;
    const col = r % 2 === 0 ? k : COLS - 1 - k;
    return { x: SIDE + col * dx, y: ROW / 2 + r * ROW };
  };
  const h = rows * ROW;

  // The trail: straight along each row, a half-circle turn at the ends.
  const trail = (from: number, to: number) => {
    let d = '';
    for (let i = from; i <= to; i++) {
      const p = pos(i);
      if (i === from) { d += `M${p.x} ${p.y}`; continue; }
      const q = pos(i - 1);
      if (p.y !== q.y) {
        const sweep = Math.floor((i - 1) / COLS) % 2 === 0 ? 1 : 0;
        d += ` A${ROW / 2} ${ROW / 2} 0 0 ${sweep} ${p.x} ${p.y}`;
      } else d += ` L${p.x} ${p.y}`;
    }
    return d;
  };
  const todayIdx = now.getDate() - 1;
  const key = (i: number) => `${y}-${pad(m + 1)}-${pad(i + 1)}`;
  const detail = pick ? (() => {
    const sc = dayScore(s, pick);
    const st = s.C[pick];
    const d = new Date(y, m, Number(pick.slice(8)));
    const bits = [`${sc.prayers} of 5 prayers`, `${sc.deeds} good ${sc.deeds === 1 ? 'deed' : 'deeds'}`];
    if (s.fasts.includes(pick)) bits.push('fasted');
    if (st) bits.push(st === 'clean' ? 'checked in clean' : 'a slip');
    return `${DAYS[d.getDay()]} ${d.getDate()}: ${bits.join(', ')}${good.has(pick) ? '. A good day!' : '.'}`;
  })() : null;

  return (
    <View>
      <View onLayout={e => setW(e.nativeEvent.layout.width)} style={{ height: h }}>
        {w > 0 && (
          <>
            <Svg width={w} height={h} style={{ position: 'absolute' }}>
              <Path d={trail(0, stops - 1)} stroke={c.sage2} strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray="2 14" />
              {todayIdx > 0 && <Path d={trail(0, todayIdx)} stroke={DEEP} strokeOpacity={0.85} strokeWidth={8} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            </Svg>
            {Array.from({ length: n }, (_, i) => {
              const k = key(i);
              const p = pos(i);
              const isToday = k === t, future = k > t, isGood = good.has(k), slip = s.C[k] === 'slip';
              const bg = isGood ? GOLD : slip ? '#F3D9B5' : future ? c.card : c.sage;
              const fg = isGood ? '#FFFFFF' : future ? c.mute : c.ink;
              return (
                <Pressable key={k} accessibilityRole="button" accessibilityLabel={`Day ${i + 1}${isGood ? ', good day' : ''}${isToday ? ', today' : ''}`}
                  onPress={() => !future && setPick(pick === k ? null : k)}
                  style={{ position: 'absolute', left: p.x - R, top: p.y - R, width: R * 2, height: R * 2, alignItems: 'center', justifyContent: 'center' }}>
                  {isToday && <Pulse size={R * 2} />}
                  <View style={{ width: R * 2, height: R * 2, borderRadius: R, backgroundColor: bg, alignItems: 'center', justifyContent: 'center',
                    borderWidth: isToday ? 3 : future ? 1.5 : 0, borderColor: isToday ? DEEP : c.sage2, borderStyle: future ? 'dashed' : 'solid',
                    boxShadow: isGood ? '0px 3px 0px #C47F1E' : pick === k ? `0px 0px 0px 3px ${DEEP}` : undefined }}>
                    <Text style={{ fontFamily: isToday || isGood ? F.bold : F.medium, fontSize: 14, color: fg }}>{i + 1}</Text>
                  </View>
                </Pressable>
              );
            })}
            {(() => {
              const p = pos(n);
              return (
                <View accessible accessibilityLabel={`This month's star, ${Math.round(cur.fill * 100)}% filled`} style={{ position: 'absolute', left: p.x - 26, top: p.y - 26 }}>
                  <StarShape size={52} fill={cur.fill} id="map" pale={c.sage} />
                </View>
              );
            })()}
          </>
        )}
      </View>
      <Text style={{ fontFamily: F.regular, fontSize: 13.5, lineHeight: 19, color: c.mute, marginTop: 6 }}>
        {detail ?? 'Gold stops are good days. Tap a day to see what you did.'}
      </Text>
    </View>
  );
}
