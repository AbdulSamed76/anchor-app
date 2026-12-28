import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { F, useTheme } from '../lib/theme';
import { addDays, ymd } from '../lib/date';
import { DAY_PLAN, DEEDS, PRAYERS, dayScore } from '../lib/deeds';
import { goodDays } from '../lib/stars';
import type { AppState } from '../lib/types';
import { Icon, IconName } from './Icon';
import { Icon3D, to3D } from './Icon3D';
import { softShadow } from './ui';
import { DuoIcon, SegBar, TONES } from './soft';

// The top of the Deeds tab, laid out like a habit tracker: a streak card with this week's days, then a small chart of
// prayers this week, a ring for today's deed, and today's prayers as a segmented bar.

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Good days in a row, up to today (or up to yesterday, if today isn't good yet). */
function goodStreak(good: Set<string>) {
  let d = new Date();
  if (!good.has(ymd(d))) d = addDays(d, -1);
  let n = 0;
  while (good.has(ymd(d)) && n < 3650) { n++; d = addDays(d, -1); }
  return n;
}

function Ring({ p, size = 64, color, children }: { p: number; size?: number; color: string; children: React.ReactNode }) {
  const { c } = useTheme();
  const r = size / 2 - 5, C = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.sage} strokeWidth={7} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={7} fill="none" strokeLinecap="round" strokeDasharray={`${C * Math.max(0.001, p)} ${C}`} />
      </Svg>
      {children}
    </View>
  );
}

export function DeedTracker({ s, prayed, planDone, deedsToday }: { s: AppState; prayed: number; planDone: boolean; deedsToday: number }) {
  const { c, isDark } = useTheme();
  const good = useMemo(() => goodDays(s), [s]);
  const streak = goodStreak(good);
  const now = new Date();
  const week = Array.from({ length: 7 }, (_, i) => addDays(now, i - now.getDay()));
  const t = ymd(now);
  const plan = DAY_PLAN[now.getDay()];
  const planIcon = (DEEDS.find(x => x.k === plan.deed)?.icon ?? 'star') as IconName;
  const card = [{ backgroundColor: c.card, borderRadius: 24, padding: 16 }, softShadow];

  return (
    <View style={{ gap: 14 }}>
      {/* Streak card. */}
      <View style={[...card, { borderRadius: 28, paddingVertical: 20, alignItems: 'center', gap: 6 }]}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: isDark ? 'rgba(233,162,59,0.18)' : '#FFF1DC', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: isDark ? 'rgba(233,162,59,0.28)' : '#FFE2B5', alignItems: 'center', justifyContent: 'center' }}>
            <Icon3D name="fire" size={46} />
          </View>
        </View>
        <Text style={{ fontFamily: F.bold, fontSize: 20, color: c.ink, marginTop: 4 }}>{streak} {streak === 1 ? 'day' : 'days'} streak</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 14, color: c.mute }}>{streak ? 'Good days in a row. Keep it going!' : 'Do one good deed today to start'}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', marginTop: 12, paddingHorizontal: 4 }}>
          {week.map(d => <Text key={ymd(d)} style={{ width: 36, textAlign: 'center', fontFamily: ymd(d) === t ? F.bold : F.medium, fontSize: 12, color: ymd(d) === t ? c.ink : c.mute }}>{DAY[d.getDay()]}</Text>)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch', backgroundColor: isDark ? c.sage : '#EAF6EE', borderRadius: 999, padding: 5 }}>
          {week.map(d => {
            const k = ymd(d), on = good.has(k), isT = k === t, future = k > t;
            return (
              <View key={k} accessibilityLabel={`${DAY[d.getDay()]}${on ? ', good day' : ''}${isT ? ', today' : ''}`}
                style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? '#2E9E5B' : future ? 'transparent' : c.card, borderWidth: isT && !on ? 2.5 : 0, borderColor: '#2E9E5B', opacity: future ? 0.45 : 1 }}>
                {on ? <Icon name="check" color="#FFFFFF" size={18} sw={3} /> : <Text style={{ fontFamily: F.semi, fontSize: 13, color: c.mute }}>{d.getDate()}</Text>}
              </View>
            );
          })}
        </View>
        <Text style={{ fontFamily: F.medium, fontSize: 13, color: c.mute, marginTop: 8 }}>{prayed} of 5 prayers · {deedsToday} good {deedsToday === 1 ? 'deed' : 'deeds'} today</Text>
      </View>

      {/* Two small cards: prayers this week, today's deed. */}
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={[...card, { flex: 1, gap: 10 }]}>
          <Text style={{ fontFamily: F.semi, fontSize: 15, color: c.ink }}>Prayers this week</Text>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 74 }}>
            {week.map(d => {
              const k = ymd(d), n = k > t ? 0 : dayScore(s, k).prayers;
              return <View key={k} style={{ width: 13, height: 74, borderRadius: 5, backgroundColor: c.sage, justifyContent: 'flex-end', overflow: 'hidden' }}>
                <View style={{ height: `${(n / 5) * 100}%`, backgroundColor: k === t ? '#2E9E5B' : TONES.gold.fg, borderRadius: 5, opacity: k === t ? 1 : 0.85 }} />
              </View>;
            })}
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {week.map(d => <Text key={ymd(d)} style={{ width: 13, textAlign: 'center', fontFamily: F.medium, fontSize: 10, color: c.mute }}>{DAY[d.getDay()][0]}</Text>)}
          </View>
        </View>
        <View style={[...card, { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }]}>
          <Ring p={planDone ? 1 : 0} color="#2E9E5B">
            {to3D(planIcon) ? <Icon3D name={to3D(planIcon)!} size={30} /> : <Icon name={planIcon} color={TONES.green.fg} size={24} />}
          </Ring>
          <Text style={{ fontFamily: F.semi, fontSize: 15, color: c.ink }}>Today’s deed</Text>
          <Text numberOfLines={1} style={{ fontFamily: F.regular, fontSize: 12.5, color: c.mute }}>{planDone ? 'Done, alhamdulillah' : plan.title}</Text>
        </View>
      </View>

      {/* Today's prayers as a segmented bar. */}
      <View style={[...card, { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14 }]}>
        <DuoIcon name="mosque" tone="green" size={42} />
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 15, color: c.ink }}>Prayers today</Text>
          <SegBar done={prayed} total={PRAYERS.length} color="#2E9E5B" empty={c.sage} height={9} />
        </View>
        <View style={{ backgroundColor: prayed === 5 ? '#2E9E5B' : isDark ? c.sage : TONES.gold.bg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 13, color: prayed === 5 ? '#FFFFFF' : isDark ? c.ink : TONES.gold.fg }}>{prayed}/5</Text>
        </View>
      </View>
    </View>
  );
}
