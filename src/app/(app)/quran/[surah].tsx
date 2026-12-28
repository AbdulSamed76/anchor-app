import React, { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Row, T, TopBar } from '../../../components/ui';
import { Icon } from '../../../components/Icon';
import { QURAN } from '../../../lib/quran';
import { useAppState } from '../../../lib/store';
import { F, useTheme } from '../../../lib/theme';

const BISMILLAH = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

export default function Reader() {
  const { c } = useTheme();
  const { s, update } = useAppState();
  const p = useLocalSearchParams<{ surah: string; ayah?: string }>();
  const n = Math.min(114, Math.max(1, Number(p.surah) || 1));
  const start = Math.max(1, Number(p.ayah) || 1);
  const su = QURAN[n - 1];
  const list = useRef<FlatList>(null);
  const [big, setBig] = useState(false);
  const saved = s.lastRead;

  useEffect(() => {
    update(x => { x.lastRead = `${n}:${start}`; });
    if (start > 1) {
      const t = setTimeout(() => list.current?.scrollToIndex({ index: Math.min(start - 1, su.v.length - 1), animated: false, viewPosition: 0 }), 60);
      return () => clearTimeout(t);
    }
  }, [n, start, su.v.length, update]);

  const go = (k: number) => router.setParams({ surah: String(k), ayah: '1' });
  const tool = (icon: 'type' | 'bookmark', label: string, on: boolean, onPress: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: on }} onPress={onPress}
      style={{ width: 40, height: 40, borderRadius: 12, borderWidth: 1.5, borderColor: on ? c.ink : c.sage2, backgroundColor: on ? c.sage : c.bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} color={c.ink} size={18} />
    </Pressable>
  );
  const ar = big ? 28 : 24, en = big ? 17 : 15;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 12 }}>
        <TopBar title={su.tr} sub={`${n} · ${su.en} · ${su.v.length} ayahs`} onBack={() => (router.canGoBack() ? router.back() : router.replace('/quran'))}
          right={<Row style={{ gap: 8 }}>{tool('type', 'Larger text', big, () => setBig(!big))}{tool('bookmark', 'Bookmark this surah', saved?.startsWith(`${n}:`) ?? false, () => update(x => { x.lastRead = `${n}:${start}`; }))}</Row>} />
      </View>
      <FlatList
        ref={list}
        data={su.v}
        keyExtractor={(_, i) => `${n}:${i + 1}`}
        initialNumToRender={Math.max(12, start + 4)}
        onScrollToIndexFailed={e => setTimeout(() => list.current?.scrollToIndex({ index: e.index, animated: false }), 200)}
        contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 60, gap: 18, maxWidth: 640, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={n !== 1 && n !== 9 ? <View style={{ backgroundColor: c.sage, borderRadius: 18, paddingVertical: 10, alignItems: 'center' }}><Text style={{ fontFamily: F.quran, fontSize: 24, color: c.ink, lineHeight: 50 }}>{BISMILLAH}</Text></View> : undefined}
        renderItem={({ item, index }) => {
          const hl = start > 1 && index + 1 === start;
          return (
            <View style={{ gap: 10, padding: hl ? 18 : 4, borderWidth: hl ? 1.5 : 0, borderColor: c.ink, borderRadius: hl ? 20 : 0 }}>
              <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: hl ? c.ink : c.sage, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.semi, fontSize: 13, color: hl ? c.onInk : c.ink }}>{index + 1}</Text></View>
                {hl && <T v="label">Your ayah</T>}
              </Row>
              <Text style={{ fontFamily: F.quran, fontSize: ar, lineHeight: ar * 2, textAlign: 'right', writingDirection: 'rtl', color: c.ink }}>{item[0]}</Text>
              <T style={{ fontSize: en, lineHeight: en * 1.5 }} color={c.mute}>{item[1]}</T>
            </View>
          );
        }}
        ListFooterComponent={
          <View style={{ gap: 14, marginTop: 8 }}>
            <Row>
              {n > 1 ? <Btn kind="soft" title="Previous surah" onPress={() => go(n - 1)} style={{ flex: 1 }} /> : <View style={{ flex: 1 }} />}
              {n < 114 ? <Btn title="Next surah" onPress={() => go(n + 1)} style={{ flex: 1 }} /> : <View style={{ flex: 1 }} />}
            </Row>
            <T v="small" center>Uthmani text · English: Pickthall (1930)</T>
          </View>
        }
      />
    </SafeAreaView>
  );
}
