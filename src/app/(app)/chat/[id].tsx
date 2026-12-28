import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Avatar, Note, RoundBtn, T, goBack, inputColors, noOutline } from '../../../components/ui';
import { PageBackdrop } from '../../../components/scene/Scene';
import { Icon } from '../../../components/Icon';
import { F, useTheme } from '../../../lib/theme';
import { CHATS, COUNSELLORS, PEOPLE } from '../../../data/community';
import { ONLINE } from '../../../lib/auth';
import { OFFLINE_NOTE, useNet } from '../../../lib/net';
import * as cloud from '../../../lib/cloud';
import { Loader } from '../../../components/Loader';

type M = { id: string | number; me: boolean; t: string; at?: string; pending?: boolean };

export default function Chat() {
  const { c, isDark } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const net = useNet();
  const scroll = useRef<ScrollViewInstance>(null);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');

  // Demo mode: sample people and sample messages.
  const coun = COUNSELLORS.find(x => x.id === id);
  const sample = PEOPLE.find(x => x.id === id);
  const [peer, setPeer] = useState<cloud.CloudPerson | null>(null);
  const [msgs, setMsgs] = useState<M[]>(() => ONLINE ? [] :
    (CHATS[id ?? ''] ?? (coun ? [{ me: false, t: 'Assalamu alaykum. I’m here to listen. What would you like to talk about?' }] : [])).map((m, i) => ({ id: i, ...m })));
  const [loaded, setLoaded] = useState(!ONLINE);

  const name = ONLINE ? peer?.name ?? '…' : coun?.name ?? sample?.name ?? 'Chat';
  const isCoun = ONLINE ? !!peer?.counsellor : !!coun;
  const offline = ONLINE && !net;

  const load = useCallback(async () => {
    if (!ONLINE || !id) return;
    try {
      const [p, m] = await Promise.all([cloud.person(id), cloud.loadMessages(id)]);
      setPeer(p);
      setMsgs(m);
      setErr('');
    } catch {
      setErr('Could not load messages. Check your internet.');
    } finally {
      setLoaded(true);
    }
  }, [id]);

  useEffect(() => {
    if (!ONLINE || !net) return;
    let stop: (() => void) | undefined;
    let gone = false;
    (async () => {
      await load();
      const me = await cloud.myId();
      if (me && !gone) stop = cloud.listen(me, load);
    })();
    return () => { gone = true; stop?.(); };
  }, [net, load]);

  const send = async () => {
    const t = text.trim(); if (!t) return;
    setText('');
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    if (!ONLINE) { setMsgs(m => [...m, { id: Date.now(), me: true, t }]); return; }
    const tmp = `tmp-${Date.now()}`;
    setMsgs(m => [...m, { id: tmp, me: true, t, pending: true }]);
    const e = await cloud.sendMessage(id!, t);
    if (e) { setErr(e); setMsgs(m => m.filter(x => x.id !== tmp)); setText(t); return; }
    load();
  };

  const reportIt = () => {
    const doIt = async () => {
      if (ONLINE && id) { try { await cloud.report(id, 'Reported from chat'); } catch { /* shown below */ } }
      setErr('Thank you. The Anchor team will look at this chat. You can also remove this friend from the Friends tab.');
    };
    if (Platform.OS === 'web') { doIt(); return; }
    Alert.alert('Report this chat?', 'Report anything that makes you feel unsafe, pressured, or that shares harmful content.', [
      { text: 'Cancel', style: 'cancel' }, { text: 'Report', style: 'destructive', onPress: doIt },
    ]);
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.bg }}>
      <PageBackdrop night={isDark} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingVertical: 12 }}>
          <RoundBtn icon="back" label="Back" onPress={() => goBack('/messages')} />
          <Avatar letter={name.replace(/^(Ustadh|Sister|Br\.)\s*/, '')[0]} size={44} dark={isCoun} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <T v="h3" style={{ fontFamily: F.bold }}>{name}</T>
              {isCoun && <Icon name="shield" color={c.mid} size={16} />}
            </View>
            <T v="small">{isCoun ? `Verified counsellor · ${(ONLINE ? peer?.online : coun?.online) ? 'online now' : 'replies within a day'}` : ONLINE && peer?.online ? 'Friend · online now' : 'Friend'}</T>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Report this chat" hitSlop={8} onPress={reportIt}><Icon name="flag" color={c.mute} size={20} /></Pressable>
        </View>
        <ScrollView ref={scroll} contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 8, gap: 12 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
          {offline && <Note icon="cloud">{OFFLINE_NOTE}</Note>}
          {!loaded && !offline && <Loader label="Loading messages…" style={{ marginVertical: 40 }} />}
          {loaded && msgs.length === 0 && <T v="small" center>No messages yet. Say salaam.</T>}
          {msgs.map(m => (
            <View key={m.id} style={{ alignItems: m.me ? 'flex-end' : 'flex-start' }}>
              <View style={{ maxWidth: '80%', opacity: m.pending ? 0.6 : 1, backgroundColor: m.me ? c.ink : c.sage, paddingHorizontal: 16, paddingVertical: 12, borderTopLeftRadius: 18, borderTopRightRadius: 18, borderBottomLeftRadius: m.me ? 18 : 4, borderBottomRightRadius: m.me ? 4 : 18 }}>
                <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: m.me ? c.onInk : c.ink }}>{m.t}</Text>
              </View>
              {!!m.at && <T v="small" style={{ marginTop: 3, fontSize: 11 }}>{new Date(m.at).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}</T>}
            </View>
          ))}
          {!!err && <T v="small" center color={c.danger}>{err}</T>}
          {!ONLINE && <T v="small" center style={{ marginTop: 8 }}>Sample conversation. Messages are not sent until the app is connected to its server.</T>}
        </ScrollView>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 12 }}>
          <View style={{ flex: 1, minHeight: 52, borderRadius: 26, borderWidth: 1.5, borderColor: c.sage2, paddingHorizontal: 18, justifyContent: 'center', opacity: offline ? 0.5 : 1 }}>
            <TextInput value={text} onChangeText={setText} editable={!offline} maxLength={2000} placeholder={offline ? 'You’re offline' : 'Write a message…'} placeholderTextColor={c.mute} onSubmitEditing={send} accessibilityLabel="Message" {...inputColors(c.ink)} style={[{ fontFamily: F.regular, fontSize: 16, color: c.ink, paddingVertical: 12 }, noOutline]} />
          </View>
          <RoundBtn icon="send" label="Send" bg={c.ink} color={c.onInk} size={52} onPress={offline ? undefined : send} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
