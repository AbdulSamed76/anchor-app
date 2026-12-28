import React, { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Btn, Label, RoundBtn, Row, T } from '../../../components/ui';
import { VerseCard } from '../../../components/Ayah';
import { StoryArt } from '../../../components/StoryArt';
import { Icon } from '../../../components/Icon';
import { NOVELS } from '../../../data/novels';
import { useAppState } from '../../../lib/store';
import { isKid } from '../../../lib/logic';
import { F, useTheme } from '../../../lib/theme';

const SIZES = [15, 17, 19, 22];

export default function NovelReader() {
  const { c } = useTheme();
  const { s, update } = useAppState();
  const { id } = useLocalSearchParams<{ id: string }>();
  const found = NOVELS.find(x => x.id === id);
  const nv = found && !(found.adult && isKid(s)) ? found : NOVELS.find(x => !x.adult) ?? NOVELS[0];
  const n = nv.chapters.length;
  const [i, setI] = useState(Math.min(s.novelPos?.[nv.id] ?? 0, n - 1));
  const [list, setList] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);
  const size = s.novelSize ?? 17;
  const ch = nv.chapters[i];
  const last = i === n - 1;

  const go = (k: number) => {
    setI(k);
    setList(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
    update(x => { x.novelPos = { ...(x.novelPos ?? {}), [nv.id]: k }; });
  };
  const finish = () => {
    update(x => {
      x.novelPos = { ...(x.novelPos ?? {}), [nv.id]: 0 };
      x.novelDone = Array.from(new Set([...(x.novelDone ?? []), nv.id]));
    });
    if (router.canGoBack()) router.back(); else router.replace('/stories');
  };
  const bump = (d: number) => {
    const k = Math.max(0, Math.min(SIZES.length - 1, SIZES.indexOf(size) + d));
    update(x => { x.novelSize = SIZES[k] ?? 17; });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={{ height: 240, backgroundColor: nv.cover[1], overflow: 'hidden' }}>
          <StoryArt scene={nv.scene} w={600} h={240} />
          <SafeAreaView edges={['top']} style={{ position: 'absolute', top: 0, left: 24, right: 24 }}>
            <Row style={{ marginTop: 12, justifyContent: 'space-between' }}>
              <RoundBtn icon="back" label="Back" bg="#FFFFFF" color="#022F09" onPress={() => (router.canGoBack() ? router.back() : router.replace('/stories'))} />
              <RoundBtn icon="tasks" label="Chapters" bg="#FFFFFF" color="#022F09" onPress={() => setList(true)} />
            </Row>
          </SafeAreaView>
        </View>
        <View style={{ paddingHorizontal: 24, paddingTop: 22, gap: 16, maxWidth: 600, width: '100%', alignSelf: 'center' }}>
          <Row style={{ gap: 5 }}>
            {nv.chapters.map((_, k) => <View key={k} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: k <= i ? c.ink : c.sage2 }} />)}
          </Row>
          <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Label>{nv.title} · Chapter {i + 1} of {n}</Label>
            <Row style={{ gap: 6 }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Smaller text" onPress={() => bump(-1)} hitSlop={6}
                style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.semi, fontSize: 13, color: c.ink }}>A</Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Larger text" onPress={() => bump(1)} hitSlop={6}
                style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontFamily: F.semi, fontSize: 18, color: c.ink }}>A</Text>
              </Pressable>
            </Row>
          </Row>
          <T v="h1">{ch.t}</T>
          {ch.text.map((p, k) => (
            <T key={k} style={{ fontSize: size, lineHeight: Math.round(size * 1.65) }}>{p}</T>
          ))}
          {ch.ayah && <VerseCard refs={ch.ayah} label="An ayah for this chapter" />}
          {last && (
            <View style={{ borderWidth: 1.5, borderColor: c.sage2, borderRadius: 20, padding: 18, gap: 6 }}>
              <Label>For you today</Label>
              <T style={{ fontSize: 15, lineHeight: 22 }}>{nv.end}</T>
            </View>
          )}
          <Row>
            {i > 0 ? <Btn kind="soft" title="Back a chapter" onPress={() => go(i - 1)} style={{ flex: 1 }} /> : <View style={{ flex: 1 }} />}
            {!last ? <Btn title="Next chapter" onPress={() => go(i + 1)} style={{ flex: 1 }} /> : <Btn title="Finish" onPress={finish} style={{ flex: 1 }} />}
          </Row>
          <T v="small" style={{ textAlign: 'center' }}>A novel written for Anchor. The people and places are made up; the ayahs are from the Qur’an.</T>
        </View>
      </ScrollView>

      <Modal visible={list} transparent animationType="fade" onRequestClose={() => setList(false)}>
        <Pressable onPress={() => setList(false)} style={{ flex: 1, backgroundColor: 'rgba(2,47,9,0.35)', justifyContent: 'flex-end' }}>
          <Pressable onPress={() => {}} style={{ backgroundColor: c.card, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 24, paddingBottom: 36, gap: 8 }}>
            <T v="h2">Chapters</T>
            {nv.chapters.map((x, k) => (
              <Pressable key={k} accessibilityRole="button" onPress={() => go(k)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16, backgroundColor: k === i ? c.sage : 'transparent' }}>
                <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: k <= i ? c.ink : c.sage2, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.semi, fontSize: 13, color: k <= i ? c.bg : c.ink }}>{k + 1}</Text>
                </View>
                <T v="b" style={{ flex: 1, fontSize: 15 }}>{x.t}</T>
                {k === i && <Icon name="chev" color={c.mute} size={18} />}
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}
