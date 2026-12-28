import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SvgXml } from 'react-native-svg';
import { Heading, Label, Screen, T, TopBar } from '../../../components/ui';
import { BookCard } from '../../../components/BookShelf';
import { BOOKS } from '../../../data/books';
import { Icon } from '../../../components/Icon';
import { StoryArt } from '../../../components/StoryArt';
import { WELCOME_SVG } from '../../../assets/art';
import { STORIES } from '../../../data/stories';
import { NOVELS } from '../../../data/novels';
import { useAppState } from '../../../lib/store';
import { isKid } from '../../../lib/logic';
import { F, useTheme } from '../../../lib/theme';

export default function Stories() {
  const { c } = useTheme();
  const { s } = useAppState();
  const list = STORIES.filter(x => !(x.adult && isKid(s)));
  const [feat, ...rest] = list;
  const novels = NOVELS.filter(x => !(x.adult && isKid(s)));
  const open = (id: string) => router.push({ pathname: '/stories/[id]', params: { id } });
  return (
    <Screen>
      <TopBar />
      <Heading title="Stories & books" sub="Novels written for Anchor, books by trusted Islamic scholars, and true stories from the Qur’an of people who faced temptation and turned back to Allah." />
      <Pressable accessibilityRole="button" accessibilityLabel={`Featured story: ${feat.t}`} onPress={() => open(feat.id)} style={{ backgroundColor: '#0F4D2E', borderRadius: 24, overflow: 'hidden' }}>
        <View style={{ alignItems: 'center', paddingTop: 12 }}><SvgXml xml={WELCOME_SVG} width={180} height={206} /></View>
        <View style={{ padding: 20, gap: 6 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 12, letterSpacing: 1, color: '#A8C48D' }}>FEATURED · {feat.pages.length} PARTS</Text>
          <Text style={{ fontFamily: F.bold, fontSize: 22, color: '#FFFFFF' }}>{feat.t}</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#D7E6C2', lineHeight: 20 }}>{feat.sub}</Text>
        </View>
      </Pressable>
      <Label>Anchor novels</Label>
      <T v="small">Short novels written for Anchor, about young Muslims in Ghana who fight the same fight you do. Read a chapter a day.</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingRight: 4, paddingVertical: 4 }} style={{ marginHorizontal: -4 }}>
        {novels.map(nv => {
          const pos = s.novelPos?.[nv.id];
          const done = s.novelDone?.includes(nv.id);
          const tag = pos ? `Chapter ${pos + 1} of ${nv.chapters.length}` : done ? 'Read · read again' : `${nv.chapters.length} chapters`;
          return (
            <Pressable key={nv.id} accessibilityRole="button" accessibilityLabel={`Novel: ${nv.title}`}
              onPress={() => router.push({ pathname: '/novels/[id]', params: { id: nv.id } })}
              style={{ width: 230, borderRadius: 22, overflow: 'hidden', backgroundColor: nv.cover[1], boxShadow: '0px 8px 20px rgba(15, 77, 46, 0.18)' }}>
              <View style={{ height: 120, overflow: 'hidden' }}><StoryArt scene={nv.scene} w={230} h={120} /></View>
              <View style={{ padding: 16, gap: 6, flex: 1 }}>
                <Text style={{ fontFamily: F.semi, fontSize: 11, letterSpacing: 1, color: 'rgba(255,255,255,0.75)' }}>{nv.age.toUpperCase()} · {tag.toUpperCase()}</Text>
                <Text style={{ fontFamily: F.bold, fontSize: 18, color: '#FFFFFF', lineHeight: 23 }}>{nv.title}</Text>
                <Text numberOfLines={3} style={{ fontFamily: F.regular, fontSize: 13, color: 'rgba(255,255,255,0.85)', lineHeight: 18 }}>{nv.blurb}</Text>
              </View>
            </Pressable>
          );
        })}
      </ScrollView>
      <Label>Books by Islamic scholars</Label>
      <View style={{ gap: 12 }}>
        {BOOKS.filter(b => !(b.adult && isKid(s))).map(b => <BookCard key={b.id} b={b} />)}
      </View>
      <T v="small">These books are under copyright, so Anchor links to the publisher or to free, legal ways to read or listen.</T>
      <Label>More picture stories from the Qur’an</Label>
      <View style={{ gap: 12 }}>
        {rest.map(x => {
          const read = s.storyPage?.[x.id];
          return (
            <Pressable key={x.id} accessibilityRole="button" onPress={() => open(x.id)}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, boxShadow: "0px 6px 18px rgba(15, 77, 46, 0.08)" }}>
              <View style={{ width: 72, height: 72, borderRadius: 16, overflow: 'hidden' }}><StoryArt scene={x.sc} w={72} h={72} /></View>
              <View style={{ flex: 1, gap: 4 }}>
                <T v="b" style={{ fontSize: 17 }}>{x.t}</T>
                <T v="note">{x.sub}{read !== undefined ? ` · part ${read + 1} of ${x.pages.length}` : ''}</T>
              </View>
              <Icon name="chev" color={c.mute} size={20} />
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
