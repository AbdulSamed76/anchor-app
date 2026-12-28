import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { Btn, Chips, Row, T } from './ui';
import { F, useTheme } from '../lib/theme';

const PHRASES: { k: string; ar: string; en: string }[] = [
  { k: 'SubhanAllah', ar: 'سُبۡحَانَ ٱللَّهِ', en: 'Glory be to Allah' },
  { k: 'Alhamdulillah', ar: 'ٱلۡحَمۡدُ لِلَّهِ', en: 'All praise is for Allah' },
  { k: 'Allahu Akbar', ar: 'ٱللَّهُ أَكۡبَرُ', en: 'Allah is the Greatest' },
  { k: 'Astaghfirullah', ar: 'أَسۡتَغۡفِرُ ٱللَّهَ', en: 'I seek Allah’s forgiveness' },
];

/** Tap counter. `fixed` locks to one phrase (used for 100 × astaghfirullah). */
export function Dhikr({ back, start = 0, target = 33, fixed, doneLabel = 'Done', onRound }: { back: () => void; start?: number; target?: number; fixed?: boolean; doneLabel?: string; onRound?: () => void }) {
  const { c } = useTheme();
  const [w, setW] = useState(start);
  const [n, setN] = useState(0);
  const p = PHRASES[w];
  const tap = () => {
    if (n + 1 >= target) { onRound?.(); setN(target); setTimeout(() => { setN(0); if (!fixed) setW(x => (x + 1) % PHRASES.length); }, 600); }
    else setN(n + 1);
  };
  const R = 134, L = 2 * Math.PI * R, frac = n / target;
  return (
    <View style={{ gap: 18 }}>
      {!fixed && <Chips options={PHRASES.map((x, i) => [String(i), x.k] as [string, string])} value={String(w)} onChange={v => { setW(+v); setN(0); }} label="Choose a phrase" />}
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.k}. Count ${n} of ${target}. Tap to count.`} onPress={tap}
        style={({ pressed }) => ({ alignSelf: 'center', width: 280, height: 280, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.98 : 1 }] })}>
        <Svg width={280} height={280} viewBox="0 0 280 280" style={{ position: 'absolute' }}>
          <Circle cx={140} cy={140} r={140} fill={c.sage} />
          <Circle cx={140} cy={140} r={R} fill="none" stroke={c.ink} strokeWidth={10} strokeLinecap="round" strokeDasharray={`${L * frac} ${L}`} transform="rotate(-90 140 140)" />
          <Circle cx={140} cy={140} r={118} fill={c.bg} />
        </Svg>
        <Text style={{ fontFamily: F.quran, fontSize: 30, color: c.ink, lineHeight: 56 }}>{p.ar}</Text>
        <Text style={{ fontFamily: F.bold, fontSize: 56, color: c.ink, lineHeight: 62 }}>{n}</Text>
        <T v="note">of {target}</T>
      </Pressable>
      <View style={{ backgroundColor: c.sage, borderRadius: 18, padding: 16, alignItems: 'center', gap: 2 }}>
        <T v="h3">{p.k}</T><T v="note">{p.en}</T>
      </View>
      <Row>
        <Btn kind="secondary" icon="reset" title="Reset" onPress={() => setN(0)} style={{ flex: 1, borderColor: c.sage2 }} />
        <Btn title={doneLabel} onPress={back} style={{ flex: 1 }} />
      </Row>
    </View>
  );
}
