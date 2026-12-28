import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Avatar, Btn, Chips, Input, Label, Note, Screen, T, TopBar } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useAppState } from '../../lib/store';
import { useTheme } from '../../lib/theme';
import { Friend, useFriends } from '../../lib/friends';
import { OFFLINE_NOTE } from '../../lib/net';
import { Loader } from '../../components/Loader';

type Want = 'any' | 'age' | 'ahead' | 'new';

export default function FindFriends() {
  const { s } = useAppState();
  const { c } = useTheme();
  const { mine, ids, add, sent, requests, live, net, saveName, search, friendName } = useFriends();
  const [name, setName] = useState(s.profile.friendName ?? '');
  const [want, setWant] = useState<Want>('any');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Friend[] | null>(null);
  const [searching, setSearching] = useState(false);
  const offline = live && !net;

  // Search the server as the person types (after a short pause).
  useEffect(() => {
    const t = q.trim();
    if (!t || offline) return;
    let gone = false;
    const timer = setTimeout(async () => {
      try { const r = await search(t); if (!gone) setFound(r); } catch { /* offline */ } finally { if (!gone) setSearching(false); }
    }, 400);
    return () => { gone = true; clearTimeout(timer); };
  }, [q, offline, search]);

  const save = async () => {
    const n = name.trim();
    if (!/^[A-Za-z0-9_.]{3,20}$/.test(n)) return setMsg('3–20 letters, numbers, dots or underscores.');
    if (n.toLowerCase() === s.profile.user.toLowerCase()) return setMsg('Pick a different name from your login username.');
    if (offline) return setMsg('You’re offline. Connect to the internet to save your friend name.');
    const e = await saveName(n);
    setMsg(e ?? 'Saved.');
  };
  const base = q.trim() && found ? found : mine;
  const list = base.filter(p => !ids.includes(p.id) && !requests.some(r => r.id === p.id))
    .filter(p => want === 'ahead' ? p.streak >= 20 : want === 'new' ? p.streak <= 5 : true);

  return (
    <Screen>
      <TopBar title="Find friends" sub="Add someone, and they can add you back" />
      {offline && <Note icon="cloud">{OFFLINE_NOTE}</Note>}
      <View style={{ gap: 8 }}>
        <T v="h3">What name should friends see?</T>
        <Input value={name} onChangeText={t => { setName(t); setMsg(''); }} placeholder="e.g. Quiet_Cedar" autoCapitalize="none" accessibilityLabel="Friend name" onSubmitEditing={save} />
        <T v="note">{msg || 'Not your real name or your login username.'}</T>
        <Btn small kind="soft" title="Save name" onPress={save} style={{ alignSelf: 'flex-start' }} />
      </View>
      {live && <Input icon="search" value={q} onChangeText={t => { setQ(t); setSearching(!!t.trim() && !offline); if (!t.trim()) setFound(null); }} placeholder="Search by friend name" autoCapitalize="none" accessibilityLabel="Search by friend name" />}
      <View style={{ gap: 10 }}>
        <T v="h3">Who would you like to find?</T>
        <Chips<Want> options={[['any', 'Anyone on the journey'], ['age', 'Similar age'], ['ahead', 'Long streaks to learn from'], ['new', 'Just starting out']]} value={want} onChange={setWant} label="Who to find" />
      </View>
      <Label>{q.trim() ? 'Search results' : 'Suggested for you'}</Label>
      <View style={{ gap: 10 }}>
        {searching && <Loader label="Searching…" size={44} style={{ marginVertical: 12 }} />}
        {!searching && list.length === 0 && <T v="note">{q.trim() ? 'Nobody with that name yet.' : live ? 'No one new to suggest yet. As more people join Anchor, they’ll show up here.' : 'No more suggestions right now.'}</T>}
        {list.map(p => (
          <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, boxShadow: "0px 6px 18px rgba(15, 77, 46, 0.08)" }}>
            <Avatar letter={p.name[0]} size={44} />
            <View style={{ flex: 1 }}><T v="b">{p.name}</T><T v="small">{p.note}</T></View>
            {sent.includes(p.id) ? <T v="small">Requested</T> : <Btn small title="Add" onPress={() => add(p.id)} disabled={!friendName || offline} />}
          </View>
        ))}
        {!friendName && <Row2><Icon name="info" color={c.mid} size={16} /><T v="note">Save a friend name first, then you can add people.</T></Row2>}
      </View>
      <Note icon="lock">Brothers only see brothers and sisters only see sisters. What you told us about the content you struggle with is never shown or used to suggest friends.</Note>
    </Screen>
  );
}

function Row2({ children }: { children: React.ReactNode }) {
  return <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>{children}</View>;
}
