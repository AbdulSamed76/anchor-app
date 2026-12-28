import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { addDays, today, ymd } from '../lib/date';
import { DayStatus } from '../lib/types';
import { F, useTheme } from '../lib/theme';
import { Flame } from './Icon';

/** 30 beads, one per day: forest = clean, amber = slip, sage = no check-in. Today is dashed until checked in. */
export function StreakRing({ C, streak, size = 132 }: { C: Record<string, DayStatus>; streak: number; size?: number }) {
  const { c } = useTheme();
  const N = 30, cx = 66, cy = 66, r = 56;
  const beads = Array.from({ length: N }, (_, i) => {
    const day = ymd(addDays(new Date(), i - (N - 1)));
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / N;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a), v: C[day], isT: day === today() };
  });
  return (
    <View accessibilityLabel={`${streak} day streak. The last 30 days are shown as beads.`} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 132 132">
        {beads.map((b, i) => b.v
          ? <Circle key={i} cx={b.x} cy={b.y} r={5.5} fill={b.v === 'clean' ? c.ink : c.amber} />
          : b.isT
            ? <Circle key={i} cx={b.x} cy={b.y} r={5} fill={c.bg} stroke={c.ink} strokeWidth={1.5} strokeDasharray="2 2" />
            : <Circle key={i} cx={b.x} cy={b.y} r={5.5} fill={c.sage2} />)}
      </Svg>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ fontFamily: F.bold, fontSize: size * 0.3, color: c.ink, lineHeight: size * 0.34 }}>{streak}</Text>
          <Flame size={size * 0.2} />
        </View>
        <Text style={{ fontFamily: F.medium, fontSize: 12, color: c.mute }}>day streak</Text>
      </View>
    </View>
  );
}
