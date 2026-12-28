import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Label, RoundBtn, Row, T, Words } from '../../../components/ui';
import { VerseCard } from '../../../components/Ayah';
import { StoryArt } from '../../../components/StoryArt';
import { STORIES } from '../../../data/stories';
import { useAppState } from '../../../lib/store';
import { useTheme } from '../../../lib/theme';

export default function Story() {
  const { c } = useTheme();
  const { s, update } = useAppState();
  const { id } = useLocalSearchParams<{ id: string }>();
  const st = STORIES.find(x => x.id === id) ?? STORIES[0];
  const [i, setI] = useState(Math.min(s.storyPage?.[st.id] ?? 0, st.pages.length - 1));
  const page = st.pages[i];
  const last = i === st.pages.length - 1;
  const go = (k: number) => { setI(k); update(x => { x.storyPage = { ...(x.storyPage ?? {}), [st.id]: k }; }); };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ height: 300, backgroundColor: c.forest, overflow: 'hidden' }}>
          <StoryArt scene={page[0]} w={600} h={300} />
          <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 24 }}>
            <View style={{ marginTop: 12 }}><RoundBtn icon="back" label="Back" bg="#FFFFFF" color="#022F09" onPress={() => (router.canGoBack() ? router.back() : router.replace('/stories'))} /></View>
          </SafeAreaView>
        </View>
        <View style={{ paddingHorizontal: 24, paddingTop: 24, gap: 18, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
          <Row style={{ gap: 6 }}>
            {st.pages.map((_, k) => <View key={k} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: k <= i ? c.ink : c.sage2 }} />)}
          </Row>
          <Label>Part {i + 1} of {st.pages.length}</Label>
          <T v="h1">{st.t}</T>
          <T style={{ fontSize: 17, lineHeight: 27 }}>{page[2]}</T>
          {last && <>
            <VerseCard refs={st.key} />
            <View style={{ borderWidth: 1.5, borderColor: c.sage2, borderRadius: 20, padding: 18, gap: 6 }}>
              <Label>For you today</Label>
              <T style={{ fontSize: 15, lineHeight: 22 }}>{st.lesson}</T>
            </View>
          </>}
          {!last && i === 0 && <Words>Read slowly. At the end you’ll see the ayah behind the story.</Words>}
          <Row>
            {i > 0 ? <Btn kind="soft" title={`Part ${i}`} onPress={() => go(i - 1)} style={{ flex: 1 }} /> : <View style={{ flex: 1 }} />}
            {!last ? <Btn title={`Part ${i + 2}`} onPress={() => go(i + 1)} style={{ flex: 1 }} /> : <Btn title="Finish" onPress={() => { go(0); router.back(); }} style={{ flex: 1 }} />}
          </Row>
        </View>
      </ScrollView>
    </View>
  );
}
