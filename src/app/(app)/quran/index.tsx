import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SITUATIONS, Situation } from '../../../data/suggest';
import { today } from '../../../lib/date';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Input, RoundBtn, softShadow, T, TopBar } from '../../../components/ui';
import { PageBackdrop, SCENE } from '../../../components/scene/Scene';
import { Icon } from '../../../components/Icon';
import { QURAN } from '../../../lib/quran';
import { useAppState } from '../../../lib/store';
import { F, useTheme } from '../../../lib/theme';


export default function QuranList() {
  const { c, isDark } = useTheme();
  const { s } = useAppState();
  const [q, setQ] = useState('');
  const params = useLocalSearchParams<{ for?: string }>();
  // Start on the situation the reader came from; otherwise guess from today's check-in and mood.
  const [sit, setSit] = useState<Situation>(() => {
    if (SITUATIONS.some(x => x.id === params.for)) return params.for as Situation;
    const t = today();
    if (s.C[t] === 'slip') return 'slip';
    const mood = s.moods.find(m => m.d === t)?.v;
    if (mood !== undefined && mood <= 2) return 'low';
    return 'urge';
  });
  const cur = SITUATIONS.find(x => x.id === sit)!;
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return QURAN.filter(x => !k || String(x.n) === k || x.tr.toLowerCase().includes(k) || x.en.toLowerCase().includes(k));
  }, [q]);
  const open = (n: number, a = 1) => router.push({ pathname: '/quran/[surah]', params: { surah: String(n), ayah: String(a) } });
  const [ls, la] = (s.lastRead ?? '39:53').split(':').map(Number);
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: c.bg }}>
      <PageBackdrop night={isDark} />
      <FlatList
        data={list}
        keyExtractor={x => String(x.n)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 12, paddingBottom: 190, maxWidth: 560, width: '100%', alignSelf: 'center' }}
        ListHeaderComponent={
          <View style={{ gap: 18, marginBottom: 6 }}>
            <TopBar title="Read the Qur’an" sub="Uthmani text with Pickthall’s meaning" right={<RoundBtn icon="gear" label="Settings" onPress={() => router.push('/settings')} />} />
            <Input icon="search" value={q} onChangeText={setQ} placeholder="Search surah name or number" accessibilityLabel="Search surahs" />
            {!q && <>
              <Pressable accessibilityRole="button" onPress={() => open(ls, la)} style={[{ backgroundColor: SCENE.deep, borderRadius: 26, paddingVertical: 20, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 16 }, softShadow]}>
                <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: '#EAF5EE', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="play" color={SCENE.deep} fill={SCENE.deep} size={24} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontFamily: F.semi, fontSize: 13, letterSpacing: 1.2, color: '#9FDCB6' }}>{s.lastRead ? 'CONTINUE READING' : 'START HERE'}</Text>
                  <Text style={{ fontFamily: F.bold, fontSize: 22, color: '#FFFFFF' }}>{QURAN[ls - 1].tr} · {ls}:{la}</Text>
                  <Text style={{ fontFamily: F.regular, fontSize: 15, color: 'rgba(255,255,255,0.85)' }}>{s.lastRead ? 'Pick up where you stopped' : 'Do not despair of Allah’s mercy'}</Text>
                </View>
                <Icon name="wave" color="#7FD6A4" size={30} sw={2.6} />
              </Pressable>
              <View style={{ gap: 12 }}>
                <Text style={{ fontFamily: F.semi, fontSize: 13, letterSpacing: 1.2, color: c.mid }}>SUGGESTED FOR YOU · HOW ARE YOU RIGHT NOW?</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
                  {SITUATIONS.map(x => {
                    const on = x.id === sit;
                    return (
                      <Pressable key={x.id} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setSit(x.id)}
                        style={[{ paddingHorizontal: 16, minHeight: 42, borderRadius: 999, justifyContent: 'center', backgroundColor: on ? SCENE.deep : c.card, borderWidth: 1, borderColor: on ? SCENE.deep : c.line }, on ? null : softShadow]}>
                        <Text style={{ fontFamily: on ? F.semi : F.medium, fontSize: 14, color: on ? '#FFFFFF' : c.ink }}>{x.label}</Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <T v="b" style={{ fontSize: 17 }}>{cur.title}</T>
                {cur.refs.map(([ref, note]) => {
                  const [n, a] = ref.split(':').map(Number);
                  return <AyahRow key={ref} n={n} a={a} note={note} onPress={() => open(n, a)} />;
                })}
              </View>
              <Text style={{ fontFamily: F.semi, fontSize: 13, letterSpacing: 1.2, color: c.mid, marginTop: 6 }}>ALL 114 SURAHS</Text>
            </>}
          </View>
        }
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        renderItem={({ item: x }) => <SurahRow n={x.n} title={x.tr} sub={`${x.en} · ${x.v.length} ayahs`} ar={x.ar} onPress={() => open(x.n)} />}
      />
    </SafeAreaView>
  );
}

function SurahRow({ n, title, sub, ar, onPress }: { n: number; title: string; sub: string; ar: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Surah ${n}, ${title}, ${sub}`} onPress={onPress}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.85 : 1 }, softShadow]}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.semi, fontSize: 18, color: c.ink }}>{n}</Text></View>
      <View style={{ flex: 1 }}><T v="b" style={{ fontSize: 19 }}>{title}</T><T v="note" numberOfLines={1}>{sub}</T></View>
      <Text style={{ fontFamily: F.quran, fontSize: 24, color: c.ink }}>{ar}</Text>
      <Icon name="chev" color={c.ink} size={20} />
    </Pressable>
  );
}

/** A suggested ayah: the start of its translation from quran.json, our note on why, and its reference. */
function AyahRow({ n, a, note, onPress }: { n: number; a: number; note: string; onPress: () => void }) {
  const { c } = useTheme();
  const sura = QURAN[n - 1];
  const en = sura.v[a - 1][1];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${sura.tr} ${n}:${a}. ${note}`} onPress={onPress}
      style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.85 : 1 }, softShadow]}>
      <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: F.semi, fontSize: 13, color: c.ink }}>{n}:{a}</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T v="b" style={{ fontSize: 16 }}>{note}</T>
        <T v="note" numberOfLines={2} style={{ fontStyle: 'italic' }}>“{en}”</T>
        <T v="small" color={c.mid}>{sura.tr} {n}:{a}</T>
      </View>
      <Icon name="chev" color={c.ink} size={20} />
    </Pressable>
  );
}
