import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Chips, Input, Label, Screen, T, Toggle, TopBar, softShadow } from '../../components/ui';
import { Btn3D } from '../../components/fun/Fun';
import { Icon } from '../../components/Icon';
import { useAppState } from '../../lib/store';
import * as auth from '../../lib/auth';
import { F, useTheme } from '../../lib/theme';
import { CONSEQ } from '../../data/content';
import { AgeBand, ContentType } from '../../lib/types';
import Constants from 'expo-constants';
import { useAppVersion } from '../../components/UpdateBar';

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <Label>{title}</Label>
      <View style={[{ borderWidth: 1, borderColor: c.line, borderRadius: 22, overflow: 'hidden', backgroundColor: c.card }, softShadow]}>{children}</View>
    </View>
  );
}
function Item({ title, sub, value, right, onPress, children, last }: { title: string; sub?: string; value?: string; right?: React.ReactNode; onPress?: () => void; children?: React.ReactNode; last?: boolean }) {
  const { c } = useTheme();
  const body = (
    <View style={{ paddingHorizontal: 16, paddingVertical: 14, gap: 10, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}><T style={{ fontFamily: F.medium }}>{title}</T>{!!sub && <T v="small">{sub}</T>}</View>
        {!!value && <T v="note" style={{ fontSize: 14 }}>{value}</T>}
        {right}
        {onPress && <Icon name="chev" color={c.mute} size={18} />}
      </View>
      {children}
    </View>
  );
  return onPress ? <Pressable accessibilityRole="button" onPress={onPress}>{body}</Pressable> : body;
}

export default function Settings() {
  const { s, account, update, logout, wipe } = useAppState();
  const appVersion = useAppVersion(String(Constants.expoConfig?.version ?? '?'));
  const { c } = useTheme();
  const p = s.profile;
  const [open, setOpen] = useState<string | null>(null);
  const [reasons, setReasons] = useState(p.reasons.join('\n'));
  const [cur, setCur] = useState(''); const [pw, setPw] = useState(''); const [pwMsg, setPwMsg] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wipeErr, setWipeErr] = useState('');
  const toggle = (k: string) => setOpen(open === k ? null : k);
  const r = s.reminders ?? { checkin: true, adhkar: false, ayah: true };
  const setR = (k: keyof typeof r, v: boolean) => update(x => { x.reminders = { ...r, [k]: v }; });

  return (
    <Screen>
      <TopBar title="Settings" />

      <Btn3D title="Protection: block explicit sites" sub="Set up or check the blocker" art="shield" color="green" onPress={() => router.push('/blocker')} />

      <Group title="Account">
        <Item title="Username" value={account?.username ?? p.user} />
        <Item title="Email" value={account?.email} />
        <Item title="Change password" onPress={() => toggle('pw')}>
          {open === 'pw' && <View style={{ gap: 8 }}>
            {!auth.ONLINE && <Input value={cur} onChangeText={setCur} secureTextEntry placeholder="Current password" accessibilityLabel="Current password" />}
            <Input value={pw} onChangeText={setPw} secureTextEntry placeholder="New password" accessibilityLabel="New password" />
            <Btn small title="Save password" style={{ alignSelf: 'flex-start' }} onPress={async () => { const prob = auth.passwordProblem(pw); if (prob) return setPwMsg(prob); const e = await auth.changePassword(cur, pw); setPwMsg(e ?? 'Password changed.'); if (!e) { setPw(''); setCur(''); } }} />
            {!!pwMsg && <T v="note">{pwMsg}</T>}
          </View>}
        </Item>
        <Item title="Friend name" value={p.friendName ?? 'Not set'} onPress={() => router.push('/find-friends')} last />
      </Group>

      <Group title="My plan">
        <Item title="My reasons for stopping" sub="Shown when an urge hits" onPress={() => toggle('reasons')}>
          {open === 'reasons' && <View style={{ gap: 8 }}>
            <Input value={reasons} onChangeText={setReasons} multiline accessibilityLabel="Your reasons, one per line" />
            <Btn small title="Save reasons" style={{ alignSelf: 'flex-start' }} onPress={() => { const rs = reasons.split('\n').map(x => x.trim()).filter(Boolean); if (rs.length) update(x => { x.profile.reasons = rs; }); setOpen(null); }} />
          </View>}
        </Item>
        <Item title="Consequence after a 3rd slip" sub={p.conseq} onPress={() => toggle('conseq')}>
          {open === 'conseq' && <Chips options={CONSEQ.map((x, i) => [String(i), x] as [string, string])} value={String(CONSEQ.indexOf(p.conseq))} onChange={v => update(x => { x.profile.conseq = CONSEQ[+v]; })} />}
        </Item>
        <Item title="About me" sub="Age group, brother or sister, private content answer" onPress={() => toggle('about')} last>
          {open === 'about' && <View style={{ gap: 10 }}>
            <Chips<AgeBand> options={[['under13', 'Under 13'], ['teen', '13–17'], ['18+', '18 or older']]} value={p.age} onChange={v => update(x => { x.profile.age = v; if (v === 'under13') x.profile.ctype = 'na'; })} label="Age group" />
            <Chips options={[['b', 'Brother'], ['s', 'Sister']]} value={p.g} onChange={v => update(x => { x.profile.g = v; })} label="Brother or sister" />
            {p.role === 'user' && p.age !== 'under13' && <>
              <T v="small">Private. Only used to choose your reminders.</T>
              <Chips<ContentType> options={[['opp', 'Opposite-sex'], ['same', 'Same-sex'], ['both', 'Both'], ['na', 'Prefer not to say']]} value={p.ctype} onChange={v => update(x => { x.profile.ctype = v; })} label="Content type" />
            </>}
          </View>}
        </Item>
      </Group>

      <Group title="Reminders">
        <Item title="Daily check-in reminder" sub="9:00 pm" right={<Toggle label="Daily check-in reminder" value={r.checkin} onChange={v => setR('checkin', v)} />} />
        <Item title="Morning and evening adhkar" right={<Toggle label="Adhkar reminders" value={r.adhkar} onChange={v => setR('adhkar', v)} />} />
        <Item title="Ayah of the day" right={<Toggle label="Ayah of the day" value={r.ayah} onChange={v => setR('ayah', v)} />} last />
      </Group>

      <Group title="Privacy and safety">
        <Item title="Quick exit button" sub="On the Home screen; logs you out at once" />
        <Item title="Content blocker" sub="Coming in the next build" />
        <Item title="Your data" sub="Progress, reasons and your private answers stay on this phone. Only your login is online." last />
      </Group>

      <Group title="Appearance">
        <Item title="Theme" onPress={() => toggle('theme')} value={{ system: 'Match phone', light: 'Light', dark: 'Dark' }[s.prefs.theme]}>
          {open === 'theme' && <Chips options={[['light', 'Light'], ['dark', 'Dark'], ['system', 'Match phone']]} value={s.prefs.theme} onChange={v => update(x => { x.prefs.theme = v; })} label="Theme" />}
        </Item>
        <Item title="Larger text" right={<Toggle label="Larger text" value={s.prefs.large} onChange={v => update(x => { x.prefs.large = v; })} />} last />
      </Group>

      <Group title="Help">
        <Item title="Mental Health Authority helpline" sub="Free: 0800 678 678 · Emergency: 112" />
        <Item title="Sources and gradings" sub="Qur’an: Uthmani text with Pickthall’s translation (1930). Hadith: sahih or hasan only, each with its book, number and grading." />
        <Item title="App version" sub={appVersion} last />
      </Group>

      <Btn kind="secondary" icon="logout" title="Log out" onPress={async () => { await logout(); router.replace('/welcome'); }} />
      {confirmWipe ? (
        <View style={{ backgroundColor: c.dangerBg, borderRadius: 18, padding: 16, gap: 10 }}>
          <T v="b" color={c.danger}>{auth.ONLINE ? 'Delete your account, friends and messages from the server, and all your data on this phone? This cannot be undone.' : 'Delete all your data on this phone? This cannot be undone.'}</T>
          {!!wipeErr && <T v="note" color={c.danger}>{wipeErr}</T>}
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Btn kind="danger" title="Delete" style={{ flex: 1, borderWidth: 1.5, borderColor: c.danger }} onPress={async () => { const e = await auth.deleteServerAccount(); if (e) { setWipeErr(e); return; } await wipe(); router.replace('/welcome'); }} />
            <Btn kind="soft" title="Cancel" style={{ flex: 1 }} onPress={() => setConfirmWipe(false)} />
          </View>
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => setConfirmWipe(true)} style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 }}>
          <Icon name="trash" color={c.danger} size={18} /><Text style={{ fontFamily: F.semi, fontSize: 15, color: c.danger }}>Delete all my data</Text>
        </Pressable>
      )}
    </Screen>
  );
}
