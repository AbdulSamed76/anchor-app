import React from 'react';
import { Linking, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, Btn, Card, ListRow, Note, Screen, T, TopBar } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useAppState } from '../../lib/store';
import { isMinor } from '../../lib/logic';
import { useTheme } from '../../lib/theme';
import { useFriends } from '../../lib/friends';
import { OFFLINE_NOTE } from '../../lib/net';
import { Loader } from '../../components/Loader';

export default function Counsellors() {
  const { s } = useAppState();
  const { c } = useTheme();
  const { counsellors, live, net, loading } = useFriends();
  const offline = live && !net;
  const list = [...counsellors].sort((a, b) => Number(/13–17/.test(b.note) === isMinor(s)) - Number(/13–17/.test(a.note) === isMinor(s)));
  return (
    <Screen>
      <TopBar title="Talk to a counsellor" sub="Trained, checked and anonymous" />
      <Card tint="sage">
        <T v="h3" style={{ fontSize: 18 }}>You don’t have to carry this alone.</T>
        <T style={{ fontSize: 14 }}>Counsellors only see your friend name. Every counsellor is checked before they can reply.</T>
      </Card>
      {offline && <Note icon="cloud">{OFFLINE_NOTE}</Note>}
      {loading && !offline && <Loader label="Finding counsellors…" style={{ marginVertical: 24 }} />}
      {!loading && !offline && list.length === 0 && (
        <Card style={{ gap: 10 }}>
          <T v="b">No counsellors are available yet.</T>
          <T v="note">Anchor is still adding checked counsellors. If you need to talk to someone now, the Ghana Mental Health Authority helpline is free.</T>
          <Btn icon="phone" title="Call 0800 678 678" onPress={() => Linking.openURL('tel:0800678678')} />
        </Card>
      )}
      <View style={{ gap: 12 }}>
        {list.map(x => (
          <Card key={x.id} style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar letter={x.name.replace(/^(Ustadh|Sister|Br\.)\s*/, '')[0]} dark />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><T v="b">{x.name}</T><Icon name="shield" color={c.mid} size={15} /></View>
                <T v="note">{x.title ?? x.note}</T>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: x.online ? '#34A853' : c.leaf }} />
                  <T v="small">{x.online ? 'Online now' : 'Replies within a day'}</T>
                </View>
              </View>
            </View>
            <Btn kind={x.online ? 'primary' : 'soft'} title="Request a chat" disabled={offline} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: x.id } })} style={{ minHeight: 48 }} />
          </Card>
        ))}
      </View>
      {s.profile.role !== 'counsellor' && <ListRow title="Are you a counsellor?" sub="Apply to help brothers or sisters, after a check" onPress={() => router.push('/counsellor-apply')} />}
    </Screen>
  );
}
