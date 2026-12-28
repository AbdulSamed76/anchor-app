import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Card, Label, RoundBtn, Row, Screen, T } from '../../../components/ui';
import { Flame } from '../../../components/Icon';
import { StatTile } from '../../../components/soft';
import { useAppState } from '../../../lib/store';
import { F, useTheme } from '../../../lib/theme';
import { addDays, ymd } from '../../../lib/date';
import { resisted, streak, totalClean } from '../../../lib/logic';
import { MILESTONES } from '../../../data/content';
import { BigMoon, MoonBadge, StarSheet, StarShape } from '../../../components/fun/Stars';
import { moonTitle, starSummary, STARS_PER_MOON } from '../../../lib/stars';

function Bars({ data }: { data: Record<string, number> }) {
  const { c } = useTheme();
  const max = Math.max(1, ...Object.values(data));
  return (
    <View style={{ gap: 10 }}>
      {Object.entries(data).map(([k, n]) => (
        <Row key={k} style={{ alignItems: 'center' }}>
          <T v="note" style={{ width: 84 }} numberOfLines={1}>{k}</T>
          <View style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: c.sage }}><View style={{ height: 12, borderRadius: 6, width: `${(n / max) * 100}%`, backgroundColor: n === max && n > 0 ? c.ink : c.leaf }} /></View>
          <T v="note" color={c.ink} style={{ width: 24, textAlign: 'right', fontFamily: F.semi }}>{n}</T>
        </Row>
      ))}
    </View>
  );
}

export default function Me() {
  const { s, account } = useAppState();
  const { c } = useTheme();
  const st = streak(s);
  const best = Math.max(st, s.best);
  const now = new Date();
  const days = Array.from({ length: 56 }, (_, i) => ymd(addDays(now, i - 55)));
  const byTime: Record<string, number> = { Morning: 0, Afternoon: 0, Evening: 0, 'Late night': 0 };
  const byPlace: Record<string, number> = {}, byMood: Record<string, number> = {};
  s.urges.forEach(u => {
    const h = new Date(u.t).getHours();
    byTime[h >= 5 && h < 12 ? 'Morning' : h >= 12 && h < 17 ? 'Afternoon' : h >= 17 && h < 21 ? 'Evening' : 'Late night']++;
    byPlace[u.place] = (byPlace[u.place] || 0) + 1; byMood[u.mood] = (byMood[u.mood] || 0) + 1;
  });
  const top = Object.entries(byTime).sort((a, b) => b[1] - a[1])[0];
  const age = { under13: 'Under 13', teen: '13–17', '18+': '18+' }[s.profile.age];
  const name = account?.username ?? s.profile.user;
  const sum = starSummary(s);
  const [starsOpen, setStarsOpen] = useState(false);

  return (
    <Screen bottom={30} stagger>
      <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <T v="h1">Me</T>
        <RoundBtn icon="gear" label="Settings" onPress={() => router.push('/settings')} />
      </Row>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#0F4D2E', borderRadius: 24, padding: 18 }}>
        <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: '#DCEFE3', alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 22, color: '#0C3A22' }}>{name[0]?.toUpperCase()}</Text></View>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 19, color: '#FFFFFF', flexShrink: 1 }} numberOfLines={1}>{name}</Text>
            <MoonBadge moons={sum.moons} size={20} />
          </View>
          <Text style={{ fontFamily: F.regular, fontSize: 13, color: '#D7E6C2' }}>{s.profile.g === 's' ? 'Sister' : 'Brother'} · {age} · {s.profile.role === 'counsellor' ? 'Counsellor' : 'Member'}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 17, color: '#022F09' }}>{st}</Text><Flame size={18} />
        </View>
      </View>

      <Label>Your progress</Label>
      <View style={{ gap: 10 }}>
        <Row>
          <StatTile icon="flame" tone="gold" label="Current streak" value={st} unit="days" />
          <StatTile icon="star" tone="lilac" label="Best streak" value={best} unit="days" />
        </Row>
        <Row>
          <StatTile icon="cal" tone="green" label="Clean days" value={totalClean(s)} unit="never erased" />
          <StatTile icon="shield" tone="teal" label="Urges beaten" value={resisted(s)} unit="so far" />
        </Row>
      </View>

      <Label>Stars and moons</Label>
      <Pressable accessibilityRole="button" accessibilityLabel={`${sum.stars} stars and ${sum.moons} moons. See details`} onPress={() => setStarsOpen(true)}>
        <Card pad={16} style={{ gap: 14 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <StarShape size={58} fill={sum.cur.fill} id="me" pale={c.sage} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: F.bold, fontSize: 17, color: c.ink }}>{sum.cur.earned ? `${sum.cur.label} star earned` : `${sum.cur.label} star`}</Text>
              <T v="note">{sum.cur.good} of {sum.cur.goal} good days this month</T>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12 }}>
            <BigMoon size={40} dim={sum.moons === 0} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.semi, fontSize: 15, color: c.ink }}>{sum.stars} {sum.stars === 1 ? 'star' : 'stars'} · {sum.moons} {sum.moons === 1 ? 'moon' : 'moons'}</Text>
              <T v="small">{sum.towardMoon} of {STARS_PER_MOON} stars toward your next moon · {moonTitle(sum.moons)}</T>
            </View>
          </View>
        </Card>
      </Pressable>
      <StarSheet open={starsOpen} onClose={() => setStarsOpen(false)} />

      <Label>Milestones</Label>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {MILESTONES.map(m => {
          const got = best >= m || totalClean(s) >= m;
          return <View key={m} accessibilityLabel={`${m} days ${got ? 'earned' : 'not yet'}`} style={{ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: got ? c.ink : c.bg, borderWidth: got ? 0 : 1.5, borderColor: c.sage2 }}><Text style={{ fontFamily: F.semi, fontSize: 13, color: got ? c.onInk : c.mute }}>{m === 365 ? '1 year' : `${m} days`}</Text></View>;
        })}
      </View>

      <Label>Last 8 weeks</Label>
      <Card style={{ gap: 12 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {days.map(d => {
            const v = s.C[d];
            return <View key={d} style={{ width: `${100 / 8}%`, aspectRatio: 1, padding: 3 }}><View style={{ flex: 1, borderRadius: 8, backgroundColor: v === 'clean' ? c.ink : v === 'slip' ? c.amber : c.bg, borderWidth: v ? 0 : 1.5, borderColor: c.sage2 }} /></View>;
          })}
        </View>
        <Row style={{ gap: 14 }}>
          {([[c.ink, 'Clean'], [c.amber, 'Slip'], [c.bg, 'No check-in']] as const).map(([col, l]) => (
            <Row key={l} style={{ gap: 6, alignItems: 'center' }}><View style={{ width: 12, height: 12, borderRadius: 3, backgroundColor: col, borderWidth: col === c.bg ? 1.5 : 0, borderColor: c.sage2 }} /><T v="small">{l}</T></Row>
          ))}
        </Row>
      </Card>

      <Label>When urges hit</Label>
      <Card style={{ gap: 12 }}>
        <Bars data={byTime} />
        <T v="note" color={c.ink}>{s.urges.length ? (top[0] === 'Late night' ? 'Most urges come late at night. Try charging your phone outside your room after Isha.' : `Most urges come in the ${top[0].toLowerCase()}. Plan something for that time.`) : 'After you resist an urge, log it to see your patterns here.'}</T>
      </Card>
      {Object.keys(byPlace).length > 0 && <>
        <Label>Where, and how you felt</Label>
        <Card style={{ gap: 14 }}><Bars data={byPlace} /><Bars data={byMood} /></Card>
      </>}
    </Screen>
  );
}
