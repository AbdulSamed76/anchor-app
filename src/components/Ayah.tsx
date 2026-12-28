import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { getAyah } from '../lib/quran';
import { F, useTheme } from '../lib/theme';
import { Label, T } from './ui';
import { Icon } from './Icon';
import { Hadith } from '../data/content';

/** One or more ayahs from refs like "39:53,39:54": Arabic, Pickthall's meaning and the reference. */
export function Ayahs({ refs, link = true }: { refs: string; link?: boolean }) {
  const { c } = useTheme();
  const list = refs.split(',').map(r => getAyah(r.trim()));
  return (
    <View style={{ gap: 14 }}>
      {list.map((a, i) => (
        <View key={i} style={{ gap: 6, paddingTop: i ? 14 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.line }}>
          <Text style={{ fontFamily: F.quran, fontSize: 23, lineHeight: 46, textAlign: 'right', writingDirection: 'rtl', color: c.ink }}>{a.ar}</Text>
          <T style={{ fontSize: 15, lineHeight: 22 }}>{a.en}</T>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <T v="note">{a.surah.tr} {a.s}:{a.v}</T>
            {link && (
              <Pressable accessibilityRole="link" hitSlop={8} onPress={() => router.push({ pathname: '/quran/[surah]', params: { surah: String(a.s), ayah: String(a.v) } })}>
                <T v="note" color={c.ink} style={{ fontFamily: F.semi, textDecorationLine: 'underline' }}>Read in context</T>
              </Pressable>
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

/** A verse card. Mercy verses sit on sage; warnings on white with a border. */
export function VerseCard({ refs, label, tone = 'mercy', link = true }: { refs: string; label?: string; tone?: 'mercy' | 'warn' | 'plain'; link?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: tone === 'mercy' ? c.sage : c.card, borderWidth: tone === 'mercy' ? 0 : 1.5, borderColor: c.sage2, borderRadius: 20, padding: 18, gap: 10 }}>
      {!!label && <Label warn={tone === 'warn'}>{label}</Label>}
      <Ayahs refs={refs} link={link} />
    </View>
  );
}

/** Hadith with its book, number, narrator and grading always shown. */
export function HadithCard({ h, label = 'Hadith of the day', bare }: { h: Hadith; label?: string; bare?: boolean }) {
  const { c } = useTheme();
  const weak = /da.?if|weak|disputed/i.test(h.g);
  const body = (
    <>
      <T style={{ fontSize: 15, lineHeight: 22 }}>{'“'}{h.t}{'”'}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, alignItems: 'center' }}>
        <T v="note" style={{ flexShrink: 1 }}>{h.src} · narrated by {h.nar}</T>
        <Text style={{ fontFamily: F.semi, fontSize: 12, color: weak ? c.danger : c.ink, backgroundColor: weak ? c.dangerBg : c.bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' }}>{h.g}</Text>
      </View>
    </>
  );
  if (bare) return <View style={{ gap: 8 }}>{body}</View>;
  return (
    <View style={{ backgroundColor: c.sage, borderRadius: 20, padding: 18, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="quote" color={c.mid} size={18} /><Label>{label}</Label></View>
      {body}
    </View>
  );
}
