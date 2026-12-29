import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Chips, Input, Label, Note, Screen, Steps, T, TopBar, goBack } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { useAppState } from '../../lib/store';
import { isMinor } from '../../lib/logic';
import { HAS_SERVER, OFFLINE_NOTE, useNet } from '../../lib/net';
import { useTheme } from '../../lib/theme';
import { CounsellorApplication, CounsellorForm, CounsellorKind, myApplication, sendApplication, withdrawApplication } from '../../lib/cloud';

/** Apply to be an Anchor counsellor. The Anchor team checks every application before anyone can talk to people. */
export default function CounsellorApply() {
  const { s, account } = useAppState();
  const net = useNet();
  const [app, setApp] = useState<CounsellorApplication | null>(null);
  const [loading, setLoading] = useState(HAS_SERVER);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!HAS_SERVER) return;
    let live = true;
    myApplication().then(a => { if (live) { setApp(a); setLoading(false); } }).catch(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);

  const head = <TopBar onBack={() => goBack('/counsellors')} title="Become a counsellor" sub="Help brothers or sisters who are struggling" />;

  if (s.profile.role === 'counsellor' && app?.status === 'approved') {
    return <Screen>{head}<Card tint="sage"><T v="b">You are an Anchor counsellor.</T><T v="note">JazakAllahu khairan for helping. People can now request a chat with you from Counsellors.</T></Card></Screen>;
  }
  if (isMinor(s)) {
    return <Screen>{head}<Note icon="info">Counsellors must be 18 or older. Keep going on your own journey: you can apply when you are 18.</Note></Screen>;
  }
  if (!HAS_SERVER || !net) {
    return <Screen>{head}<Note icon="cloud">{HAS_SERVER ? OFFLINE_NOTE : 'Applying needs the online version of Anchor.'}</Note></Screen>;
  }
  if (loading) return <Screen>{head}<Loader label="Checking…" style={{ marginVertical: 24 }} /></Screen>;

  if (app && !editing) return <Screen>{head}<Status app={app} edit={() => setEditing(true)} withdrawn={() => setApp(null)} /></Screen>;

  return (
    <Screen>
      {head}
      <Intro g={s.profile.g} />
      <Form initial={app} email={account?.email ?? ''} g={s.profile.g} saved={a => { setApp(a); setEditing(false); }} />
    </Screen>
  );
}

function Intro({ g }: { g: 'b' | 's' }) {
  return (
    <Card tint="sage" style={{ gap: 10 }}>
      <T v="b">Who can apply</T>
      <T v="note">Imams, ustadhs and ustadhas, Islamic counsellors, and trained mental-health workers (counsellors, psychologists, social workers, nurses) who are 18 or older.</T>
      <Steps items={[
        'Fill in this form. It goes only to the Anchor team.',
        'We check your qualification and call your reference.',
        'Once approved, you appear under Counsellors and people can request a chat with you.',
      ]} />
      <T v="note">You will counsel {g === 'b' ? 'brothers' : 'sisters'} only.</T>
    </Card>
  );
}

const KINDS: [CounsellorKind, string][] = [['islamic', 'Islamic guidance'], ['mental_health', 'Mental health'], ['both', 'Both']];

function Form({ initial, email, g, saved }: { initial: CounsellorApplication | null; email: string; g: 'b' | 's'; saved: (a: CounsellorApplication) => void }) {
  const [f, setF] = useState<CounsellorForm>(() => initial ?? {
    full_name: '', phone: '', email, city: '', kind: 'islamic', qualification: '', experience: '', languages: 'English', hours: '', reference: '', agreed: false,
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof CounsellorForm>(k: K) => (v: CounsellorForm[K]) => setF(x => ({ ...x, [k]: v }));

  const problem = () => {
    if (f.full_name.trim().length < 3) return 'Please write your full name.';
    if (f.phone.replace(/\D/g, '').length < 9) return 'Please add a phone number we can call.';
    if (f.qualification.trim().length < 10) return 'Please describe your qualification or training.';
    if (f.reference.trim().length < 5) return 'Please add a reference: a name and how to reach them.';
    if (!f.agreed) return 'Please read and agree to the counsellor promises.';
    return '';
  };

  const submit = async () => {
    const p = problem();
    if (p) { setErr(p); return; }
    setErr(''); setBusy(true);
    const clean: CounsellorForm = { ...f, full_name: f.full_name.trim(), phone: f.phone.trim(), email: f.email.trim(), city: f.city.trim(), qualification: f.qualification.trim(), experience: f.experience.trim(), languages: f.languages.trim(), hours: f.hours.trim(), reference: f.reference.trim() };
    const e = await sendApplication(clean, g, !!initial);
    setBusy(false);
    if (e) { setErr(e); return; }
    const a = await myApplication().catch(() => null);
    saved(a ?? { ...clean, id: 0, status: 'pending', created_at: new Date().toISOString() });
  };

  return (
    <View style={{ gap: 14 }}>
      <Label>About you</Label>
      <Input placeholder="Full name" value={f.full_name} onChangeText={set('full_name')} autoComplete="name" maxLength={80} />
      <Input placeholder="Phone number" value={f.phone} onChangeText={set('phone')} keyboardType="phone-pad" autoComplete="tel" maxLength={30} />
      <Input placeholder="Email" value={f.email} onChangeText={set('email')} keyboardType="email-address" autoCapitalize="none" maxLength={120} />
      <Input placeholder="Town or city" value={f.city} onChangeText={set('city')} maxLength={60} />

      <Label>What you offer</Label>
      <Chips options={KINDS} value={f.kind} onChange={set('kind')} label="Kind of counselling" />
      <Input placeholder="Qualification or training (e.g. BA Islamic Studies, Diploma in Counselling, imam of …)" value={f.qualification} onChangeText={set('qualification')} multiline maxLength={600} />
      <Input placeholder="Experience helping people (optional)" value={f.experience} onChangeText={set('experience')} multiline maxLength={1200} />
      <Input placeholder="Languages (e.g. English, Twi, Hausa, Dagbani)" value={f.languages} onChangeText={set('languages')} maxLength={120} />
      <Input placeholder="When you can reply (e.g. evenings, weekends)" value={f.hours} onChangeText={set('hours')} maxLength={120} />

      <Label>Reference</Label>
      <Input placeholder="Someone who knows your work: name, role and phone" value={f.reference} onChangeText={set('reference')} multiline maxLength={300} />

      <Label>Counsellor promises</Label>
      <Card style={{ gap: 8 }}>
        <Steps items={[
          'I keep everything people tell me private.',
          'I counsel only people of my own gender, and only through Anchor.',
          'I do not give fatwas beyond my knowledge, and I never ask for money, photos or meetings.',
          'If someone may harm themselves, I give them the helpline 0800 678 678 or 112 straight away.',
          'I treat same-sex feelings as feelings, not sins, and never promise to change them.',
        ]} />
        <Agree on={f.agreed} toggle={() => set('agreed')(!f.agreed)} />
      </Card>

      {!!err && <Note icon="info">{err}</Note>}
      <Btn title={busy ? 'Sending…' : initial ? 'Save changes' : 'Send my application'} disabled={busy} onPress={submit} />
      <T v="small" center>Only the Anchor team sees this form. It is never shown to other users.</T>
    </View>
  );
}

function Agree({ on, toggle }: { on: boolean; toggle: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={toggle} style={{ flexDirection: 'row', gap: 12, alignItems: 'center', paddingTop: 6 }}>
      <View style={{ width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: c.ink, backgroundColor: on ? c.ink : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
        {on && <Icon name="check" color={c.onInk} size={16} sw={3} />}
      </View>
      <T v="b" style={{ flex: 1 }}>I agree to these promises</T>
    </Pressable>
  );
}

function Status({ app, edit, withdrawn }: { app: CounsellorApplication; edit: () => void; withdrawn: () => void }) {
  const [busy, setBusy] = useState(false);
  const when = new Date(app.created_at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  if (app.status === 'approved') {
    return (
      <Card tint="sage" style={{ gap: 8 }}>
        <T v="b">Your application was approved.</T>
        <T v="note">Close Anchor and open it again to start as a counsellor. JazakAllahu khairan.</T>
      </Card>
    );
  }
  if (app.status === 'declined') {
    return (
      <Card style={{ gap: 10 }}>
        <T v="b">We couldn’t approve your application this time.</T>
        <T v="note">Thank you for offering to help. If you have new training or a new reference, you can withdraw this one and apply again.</T>
        <Btn kind="soft" title="Withdraw and apply again" disabled={busy} onPress={async () => { setBusy(true); await withdrawApplication(); setBusy(false); withdrawn(); }} />
      </Card>
    );
  }
  return (
    <View style={{ gap: 14 }}>
      <Card tint="sage" style={{ gap: 8 }}>
        <T v="b">Application sent, waiting for a check</T>
        <T v="note">Sent on {when}. The Anchor team will check your qualification and call your reference, then contact you on {app.phone}.</T>
      </Card>
      <Btn kind="soft" title="Change my application" onPress={edit} />
      <Btn kind="secondary" title="Withdraw my application" disabled={busy} onPress={async () => { setBusy(true); await withdrawApplication(); setBusy(false); withdrawn(); }} />
      <Btn kind="soft" title="Back to counsellors" onPress={() => router.replace('/counsellors')} />
    </View>
  );
}
