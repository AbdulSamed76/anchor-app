import React, { useState } from 'react';
import { View } from 'react-native';
import { Redirect, router } from 'expo-router';
import { Btn, Chips, Heading, Input, Label, Note, Screen, T } from '../components/ui';
import { useApp } from '../lib/store';
import { useTheme } from '../lib/theme';
import { CONSEQ } from '../data/content';
import { AgeBand, ContentType } from '../lib/types';

/** Second sign-up step: the private questions that shape what the app shows. Answers stay on this phone. */
export default function About() {
  const { loggedIn, state, account, createProfile, logout } = useApp();
  const { c } = useTheme();
  const [role, setRole] = useState<'user' | 'counsellor'>('user');
  const [g, setG] = useState<'b' | 's' | ''>('');
  const [age, setAge] = useState<AgeBand | ''>('');
  const [ctype, setCtype] = useState<ContentType>('na');
  const [reasons, setReasons] = useState('');
  const [conseq, setConseq] = useState('0');
  const [err, setErr] = useState('');
  if (!loggedIn) return <Redirect href="/welcome" />;
  if (state) return <Redirect href="/" />;

  const showCtype = role === 'user' && age !== 'under13';
  const submit = async () => {
    if (!g) return setErr('Please choose brother or sister.');
    if (!age && role === 'user') return setErr('Please choose your age group.');
    const rs = reasons.split('\n').map(s => s.trim()).filter(Boolean);
    let cq = CONSEQ[+conseq];
    if (age === 'under13' && cq === CONSEQ[1]) cq = CONSEQ[0];
    await createProfile({
      g, role, age: role === 'counsellor' ? '18+' : (age as AgeBand),
      ctype: showCtype ? ctype : 'na',
      reasons: rs.length ? rs : ['I want to be the person Allah wants me to be'],
      conseq: cq,
    });
    router.replace('/protect');
  };

  return (
    <Screen top={24}>
      <Heading title={`Assalamu alaykum${account?.username ? `, ${account.username}` : ''}`} sub="A few private questions so Anchor can help you in the right way. Your answers stay on this phone." />
      <View style={{ gap: 10 }}>
        <T v="b">I am joining as</T>
        <Chips options={[['user', 'Someone who wants help'], ['counsellor', 'A counsellor']]} value={role} onChange={setRole} label="I am joining as" />
        {role === 'counsellor' && <Note>Counsellor accounts are checked before they can talk to anyone: proof of qualification, a reference and safeguarding training.</Note>}
      </View>
      <View style={{ gap: 10 }}>
        <T v="b">I am a</T>
        <Chips options={[['b', 'Brother'], ['s', 'Sister']]} value={g} onChange={setG} label="Brother or sister" />
      </View>
      {role === 'user' && <View style={{ gap: 10 }}>
        <T v="b">How old are you?</T>
        <Chips options={[['under13', 'Under 13'], ['teen', '13–17'], ['18+', '18 or older']]} value={age} onChange={setAge} label="Age group" />
      </View>}
      {showCtype && <View style={{ gap: 10 }}>
        <T v="b">What kind of explicit content do you struggle with?</T>
        <Note icon="lock">Private. This stays on your phone, is never shown to anyone, and is never used to suggest friends. It only chooses which reminders you see.</Note>
        <Chips options={[['opp', 'Opposite-sex content'], ['same', 'Same-sex content'], ['both', 'Both'], ['na', 'Prefer not to say']]} value={ctype} onChange={setCtype} label="Content type" />
      </View>}
      <View style={{ gap: 10 }}>
        <T v="b">Why do you want to stop?</T>
        <T v="note">One reason per line. You’ll see these when an urge hits.</T>
        <Input value={reasons} onChangeText={setReasons} multiline placeholder={'I want to be close to Allah again\nI want my focus back'} accessibilityLabel="Your reasons" />
      </View>
      <View style={{ gap: 10 }}>
        <Label>If I slip 3 times in a month, my consequence will be</Label>
        <Chips options={CONSEQ.map((x, i) => [String(i), x] as [string, string])} value={conseq} onChange={setConseq} label="Consequence" />
      </View>
      {!!err && <T v="note" color={c.danger}>{err}</T>}
      <Btn title="Bismillah, let’s begin" onPress={submit} />
      <Btn kind="soft" title="Log out" onPress={async () => { await logout(); router.replace('/welcome'); }} />
    </Screen>
  );
}
