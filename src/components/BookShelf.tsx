import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Book } from '../data/books';
import { F, useTheme } from '../lib/theme';
import { Icon } from './Icon';
import { softShadow, T } from './ui';

/** A standing 3D book: coloured cover with a gold frame and the Arabic title, a spine and page edges. */
export function BookCover({ b, w = 84 }: { b: Book; w?: number }) {
  const h = w * 1.38;
  const id = `cov-${b.id}`;
  return (
    <View style={{ width: w + 6, height: h + 6 }}>
      {/* page edges behind the cover */}
      <View style={{ position: 'absolute', left: 6, top: 4, width: w, height: h, borderRadius: 6, backgroundColor: '#F3E9CF', borderWidth: 1, borderColor: '#E0CFA4' }} />
      <View style={[{ width: w, height: h, borderRadius: 6, overflow: 'hidden' }, { boxShadow: '2px 6px 12px rgba(8, 57, 31, 0.28)' }]}>
        <Svg width={w} height={h} style={{ position: 'absolute' }}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={b.cover[0]} />
              <Stop offset="1" stopColor={b.cover[1]} />
            </LinearGradient>
          </Defs>
          <Rect x={0} y={0} width={w} height={h} fill={`url(#${id})`} />
          <Rect x={0} y={0} width={w * 0.1} height={h} fill="#000000" opacity={0.18} />
          <Rect x={w * 0.1} y={0} width={1.5} height={h} fill="#FFFFFF" opacity={0.25} />
          <Rect x={w * 0.17} y={h * 0.07} width={w * 0.75} height={h * 0.86} rx={4} fill="none" stroke="#E9C46A" strokeWidth={1.6} />
          <Rect x={w * 0.21} y={h * 0.1} width={w * 0.67} height={h * 0.8} rx={3} fill="none" stroke="#E9C46A" strokeWidth={0.8} opacity={0.7} />
        </Svg>
        <View style={{ position: 'absolute', left: w * 0.2, right: w * 0.1, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: F.quran, fontSize: w * 0.16, lineHeight: w * 0.3, color: '#F6E3A6', textAlign: 'center' }}>{b.ar}</Text>
          <View style={{ width: w * 0.3, height: 1.5, backgroundColor: '#E9C46A', marginVertical: 4 }} />
          <Text numberOfLines={2} style={{ fontFamily: F.semi, fontSize: w * 0.085, color: '#FFFFFF', textAlign: 'center' }}>{b.author.replace(/^(Imam|Shaykh al-Islam|Shaykh) /, '')}</Text>
        </View>
      </View>
    </View>
  );
}

/** A book card: cover, title, scholar and a short summary. Tap to open the details and links. */
export function BookCard({ b }: { b: Book }) {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={[{ backgroundColor: c.card, borderRadius: 24, borderWidth: 1, borderColor: c.line, padding: 14, gap: 12 }, softShadow]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={`${b.title} by ${b.author}`} onPress={() => setOpen(!open)}
        style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <BookCover b={b} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 17, lineHeight: 21, color: c.ink }}>{b.title}</Text>
          <Text style={{ fontFamily: F.semi, fontSize: 14, color: c.mid }}>{b.author}</Text>
          <T v="small">{b.died}</T>
          <T v="note" numberOfLines={open ? undefined : 2}>{b.about}</T>
        </View>
        <Icon name={open ? 'up' : 'down'} color={c.ink} size={20} />
      </Pressable>
      {open && (
        <View style={{ gap: 10 }}>
          <T v="small">{b.edition}</T>
          <View style={{ backgroundColor: c.sage, borderRadius: 16, padding: 12, gap: 4 }}>
            <T v="b" style={{ fontSize: 14 }}>Why it helps</T>
            <T v="note" color={c.ink}>{b.why}</T>
          </View>
          {!!b.note && (
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
              <Icon name="info" color={c.mid} size={16} />
              <T v="small" style={{ flex: 1, lineHeight: 17 }}>{b.note}</T>
            </View>
          )}
          {b.links.map(l => (
            <Pressable key={l.url} accessibilityRole="link" onPress={() => router.push({ pathname: '/reader', params: { url: l.url, title: b.title } })}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderRadius: 16, paddingHorizontal: 14, backgroundColor: l.free ? '#0F4D2E' : c.card, borderWidth: l.free ? 0 : 1.5, borderColor: c.line, opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ flex: 1, fontFamily: F.semi, fontSize: 14, color: l.free ? '#FFFFFF' : c.ink }}>{l.label}</Text>
              {l.free && <View style={{ backgroundColor: '#DCEFE3', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}><Text style={{ fontFamily: F.bold, fontSize: 11, color: '#0F4D2E' }}>FREE</Text></View>}
              <Icon name="chev" color={l.free ? '#FFFFFF' : c.ink} size={18} />
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}
