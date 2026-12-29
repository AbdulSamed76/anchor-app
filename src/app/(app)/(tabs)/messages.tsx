import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Avatar, Btn, Input, Label, Note, RoundBtn, Row, Screen, T, softShadow } from '../../../components/ui';
import { Flame, Icon } from '../../../components/Icon';
import { useFriends } from '../../../lib/friends';
import { F, useTheme } from '../../../lib/theme';
import { OFFLINE_NOTE } from '../../../lib/net';
import { useTabSpace } from '../../../components/tabSpace';
import { Loader } from '../../../components/Loader';

// Messages and friends in one place: your chats, your friends (with requests, your friend name, search, and
// people to add), and counsellors. Friends are matched by gender only.

const TIMES = ['9:41', 'Yesterday', 'Mon', 'Sun'];
const when = (at: string | undefined, i: number) => {
  if (!at) return TIMES[i % TIMES.length];
  const d = new Date(at); const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toTimeString().slice(0, 5);
  const days = Math.floor((now.getTime() - d.getTime()) / 864e5);
  return days < 1 ? 'Yesterday' : days < 7 ? d.toLocaleDateString(undefined, { weekday: 'short' }) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};
type Tab = 'chats' | 'friends' | 'counsellors';
const TAB_LABEL: Record<Tab, string> = { chats: 'Chats', friends: 'Friends', counsellors: 'Counsellors' };

export default function Messages() {
  const { c } = useTheme();
  const tabSpace = useTabSpace();
  const { friends, requests, add, ids, mine, chats, sent, live, net, loading, error, friendName } = useFriends();
  const [tab, setTab] = useState<Tab>('chats');
  const [q, setQ] = useState('');
  const match = (name: string) => !q.trim() || name.toLowerCase().includes(q.trim().toLowerCase());
  const openChat = (id: string) => router.push({ pathname: '/chat/[id]', params: { id } });

  const chatRows = chats.filter(r => (tab === 'counsellors' ? r.counsellor : !r.counsellor) && match(r.name));
  const myFriends = friends.filter(p => match(p.name));
  const toAdd = q.trim() ? mine.filter(p => !ids.includes(p.id) && !requests.some(r => r.id === p.id) && match(p.name)) : [];
  const offline = live && !net;

  const card = { flexDirection: 'row' as const, alignItems: 'center' as const, gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.card };

  return (
    <View style={{ flex: 1 }}>
      <Screen bottom={100}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <T v="h1">Messages</T>
          <RoundBtn icon="plus" label="Find friends" bg={c.ink} color={c.onInk} onPress={() => router.push('/find-friends')} />
        </Row>
        <View style={{ flexDirection: 'row', backgroundColor: c.sage, borderRadius: 16, padding: 4, gap: 4 }}>
          {(['chats', 'friends', 'counsellors'] as const).map(k => (
            <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: tab === k }} onPress={() => setTab(k)}
              style={{ flex: 1, height: 40, borderRadius: 12, backgroundColor: tab === k ? c.bg : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: tab === k ? F.semi : F.regular, fontSize: 15, color: c.ink }}>
                {TAB_LABEL[k]}{k === 'friends' && requests.length > 0 ? ` · ${requests.length}` : ''}
              </Text>
            </Pressable>
          ))}
        </View>
        <Input icon="search" value={q} onChangeText={setQ} accessibilityLabel={tab === 'friends' ? 'Search friends' : 'Search messages'}
          placeholder={tab === 'friends' ? 'Search friends, or find someone new' : tab === 'counsellors' ? 'Search counsellors' : 'Search messages'} />

        {offline && <Note icon="cloud">{OFFLINE_NOTE}</Note>}
        {!!error && !offline && <Note icon="info">{error}</Note>}
        {loading && !offline && <Loader label="Loading your chats…" style={{ marginVertical: 24 }} />}
        {tab !== 'friends' && (
          <View>
            {chatRows.length === 0 && !loading && <T v="note">{q ? 'No chats match your search.' : tab === 'counsellors' ? 'No counsellor chats yet. Tap “Talk to a counsellor” in I need help now.' : 'No chats yet. Open the Friends tab to add someone.'}</T>}
            {chatRows.map((r, i) => {
              const unread = r.unread;
              return (
                <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`Chat with ${r.name}`} onPress={() => openChat(r.id)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: c.line }}>
                  <Avatar letter={r.name.replace(/^(Ustadh|Sister|Br\.)\s*/, '')[0]} size={52} dark={r.counsellor} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <T v="b">{r.name}</T>
                    <T v="note" numberOfLines={1} color={unread ? c.ink : c.mute} style={{ fontFamily: unread ? F.medium : F.regular, fontSize: 14 }}>{r.me ? 'You: ' : ''}{r.last}</T>
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <T v="small">{when(r.at, i)}</T>
                    {!!unread && <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 12, color: c.onInk }}>{unread}</Text></View>}
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {tab === 'counsellors' && (
          <View style={{ gap: 10 }}>
            <Btn title="Find a counsellor" icon="shield" onPress={() => router.push('/counsellors')} />
            <Btn kind="soft" title="Become a counsellor" onPress={() => router.push('/counsellor-apply')} />
          </View>
        )}

        {tab === 'friends' && <>
          {/* The name friends see. */}
          <Pressable accessibilityRole="button" accessibilityLabel="Change the name friends see" onPress={() => router.push('/find-friends')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.sage, borderRadius: 20, padding: 16 }}>
            <Avatar letter={(friendName ?? '?')[0]} dark size={44} />
            <View style={{ flex: 1 }}>
              <T v="note">{friendName ? 'Friends see you as' : 'Choose the name friends see'}</T>
              <T v="h3" style={{ fontFamily: F.bold }}>{friendName ?? 'Set your friend name'}</T>
            </View>
            <Icon name="edit" color={c.ink} size={20} />
          </Pressable>

          {requests.length > 0 && <>
            <Label>Added you · {requests.length}</Label>
            <View style={{ gap: 10 }}>
              {requests.map(p => (
                <View key={p.id} style={[card, softShadow]}>
                  <Avatar letter={p.name[0]} size={44} />
                  <View style={{ flex: 1 }}><T v="b">{p.name}</T><T v="small">{p.note}</T></View>
                  <Btn small title="Add back" onPress={() => add(p.id)} disabled={offline} />
                </View>
              ))}
            </View>
          </>}

          <Label>My friends · {friends.length}</Label>
          {friends.length === 0 ? <Note>No friends yet. Tap + to find someone on the same journey.</Note>
            : myFriends.length === 0 ? <T v="note">None of your friends match “{q}”.</T> : (
              <View>
                {myFriends.map(p => (
                  <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`Message ${p.name}`} onPress={() => openChat(p.id)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line }}>
                    <Avatar letter={p.name[0]} />
                    <View style={{ flex: 1 }}><T v="b">{p.name}</T><T v="small">{p.checkedIn ? 'Checked in today' : 'Not yet today'}</T></View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, backgroundColor: c.sage, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 }}>
                      <Text style={{ fontFamily: F.bold, fontSize: 15, color: c.ink }}>{p.streak}</Text><Flame size={16} />
                    </View>
                    <Icon name="msg" color={c.mid} size={20} />
                  </Pressable>
                ))}
              </View>
            )}

          {toAdd.length > 0 && <>
            <Label>People you can add</Label>
            <View style={{ gap: 10 }}>
              {toAdd.map(p => (
                <View key={p.id} style={[card, softShadow]}>
                  <Avatar letter={p.name[0]} size={44} />
                  <View style={{ flex: 1 }}><T v="b">{p.name}</T><T v="small">{p.note}</T></View>
                  {sent.includes(p.id) ? <T v="small">Requested</T> : <Btn small title="Add" onPress={() => add(p.id)} disabled={!friendName || offline} />}
                </View>
              ))}
              {!friendName && <T v="note">Set your friend name first (above), then you can add people.</T>}
            </View>
          </>}

          <Btn kind="soft" icon="search" title="Find more friends" onPress={() => router.push('/find-friends')} />
          <Note icon="lock">Brothers only see brothers and sisters only see sisters.{live ? ' Friends see your friend name, streak and whether you checked in today, nothing else.' : ' Sample friends for now: real friends arrive when the app is connected to its server.'}</Note>
        </>}

        {tab !== 'friends' && <Note icon="lock">Never share your real name, phone number, school or location in a chat.</Note>}
      </Screen>
      {/* Ask AI: a small round button in the bottom-left corner that opens the ChatGPT chat. */}
      <Pressable accessibilityRole="button" accessibilityLabel="Ask AI: talk to ChatGPT" onPress={() => router.push('/assistant')}
        style={({ pressed }) => [{ position: 'absolute', left: 20, bottom: 20 + tabSpace, flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingLeft: 8, paddingRight: 16, borderRadius: 26, backgroundColor: '#0F4D2E', transform: [{ scale: pressed ? 0.95 : 1 }] }, softShadow]}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="spark" color="#FFFFFF" size={20} />
        </View>
        <Text style={{ fontFamily: F.bold, fontSize: 15, color: '#FFFFFF' }}>Ask AI</Text>
      </Pressable>
    </View>
  );
}
