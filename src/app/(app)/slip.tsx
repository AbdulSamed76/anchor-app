import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Btn, Card, Heading, Label, Note, Row, Screen, Steps, T, TopBar, Words, goBack } from '../../components/ui';
import { useCelebrate } from '../../components/fun/Stars';
import { VerseCard } from '../../components/Ayah';
import { Dhikr } from '../../components/Dhikr';
import { Icon, IconName } from '../../components/Icon';
import { useAppState } from '../../lib/store';
import { F, useTheme } from '../../lib/theme';
import { today } from '../../lib/date';
import { isKid, isMinor, slips30, totalClean } from '../../lib/logic';
import { ADULT_DEEDS, DEED, DeedKey, GHUSL, KID_DEEDS } from '../../data/content';

type Step = 'what' | 'ghusl' | 'deeds' | 'deed' | 'counter' | 'after';
const WHAT: [string, string][] = [['watch', 'I watched explicit content'], ['mast', 'I masturbated'], ['both', 'Both'], ['other', 'Something else']];
const ORD = ['th', 'st', 'nd', 'rd'];
const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ORD[n % 10] ?? 'th');

export default function Slip() {
  const { s, update } = useAppState();
  const { c } = useTheme();
  const [step, setStep] = useState<Step>('what');
  const [what, setWhat] = useState('');
  const [open, setOpen] = useState<DeedKey>('tawbah');
  const [deed, setDeed] = useState<DeedKey>('tawbah');
  const close = () => goBack('/');

  const n = slips30(s);
  const tier = n >= 3 ? 3 : n <= 1 ? 1 : 2;
  const deeds: readonly DeedKey[] = isKid(s) ? KID_DEEDS : ADULT_DEEDS;
  const needGhusl = what === 'mast' || what === 'both';
  const total = needGhusl ? 3 : 2;
  const stepNo = step === 'what' ? 1 : step === 'ghusl' ? 2 : total;
  const back = { what: close, ghusl: () => setStep('what'), deeds: () => setStep(needGhusl ? 'ghusl' : 'what'), deed: () => setStep('deeds'), counter: () => setStep('deed'), after: close }[step];
  const { celebrate } = useCelebrate();
  const logDeed = () => { update(x => { x.deeds.push({ d: today(), k: deed }); }); setStep('after'); celebrate({ kind: 'repair' }); };

  return (
    <Screen>
      {step !== 'after' && <TopBar close={step === 'what'} onBack={back} right={['what', 'ghusl', 'deeds'].includes(step) ? <T v="note" style={{ fontFamily: F.medium }}>Step {stepNo} of {total}</T> : undefined} />}

      {step === 'what' && <>
        <Heading title="Thank you for being honest." sub="Being honest with yourself is already part of tawbah. Let’s take the next steps together." />
        <View style={{ gap: 10 }}>
          <T v="h3">What happened?</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {WHAT.map(([k, l]) => {
              const on = what === k;
              return (
                <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setWhat(k)}
                  style={{ width: '48%', flexGrow: 1, minHeight: 54, borderRadius: 16, borderWidth: on ? 0 : 1.5, borderColor: c.sage2, backgroundColor: on ? c.ink : c.bg, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
                  <Text style={{ fontFamily: on ? F.semi : F.regular, fontSize: 14, color: on ? c.onInk : c.ink, textAlign: 'center' }}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Card tint="sage" style={{ gap: 12 }}>
          <Label>Your next steps</Label>
          {([needGhusl ? ['drop', 'Purify your body with ghusl'] : null, ['check', 'Follow it with a good deed'], ['sun', 'Read a little Qur’an']].filter(Boolean) as [IconName, string][]).map(([ic, t]) => (
            <Row key={t} style={{ alignItems: 'center', gap: 12 }}>
              <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}><Icon name={ic} color={c.ink} size={18} /></View>
              <T style={{ fontFamily: F.medium, fontSize: 15 }}>{t}</T>
            </Row>
          ))}
        </Card>
        {n >= 1 && <Note>This will be your {ordinal(n + 1)} slip in 30 days.{n + 1 >= 3 ? ' Your chosen consequence applies today.' : ' After the 3rd, the consequence you chose applies.'}</Note>}
        <Btn title="Continue" disabled={!what} onPress={() => { update(x => { x.C[today()] = 'slip'; }); setStep(needGhusl ? 'ghusl' : 'deeds'); }} />
        <Row style={{ justifyContent: 'center', alignItems: 'center', gap: 6 }}><Icon name="lock" color={c.mute} size={14} /><T v="note">This stays on your phone only.</T></Row>
      </>}

      {step === 'ghusl' && <>
        <Heading title="First, purify your body: ghusl" sub="If anything came out (semen), you need a ghusl, a full ritual bath, before you can pray." />
        <Steps items={GHUSL} />
        <Note>This is how the Prophet ﷺ did it, as described by Aisha and Maymunah (Sahih al-Bukhari 248, 249). The minimum is the intention, and water reaching your whole body. Many scholars also require rinsing the mouth and nose.</Note>
        <Words center>Ghusl washes your body. Tawbah washes your heart. Do both today, and start clean.</Words>
        <Btn title="I’ve done my ghusl" onPress={() => setStep('deeds')} />
        <Btn kind="soft" title="I’ll do it now. Show me the next step" onPress={() => setStep('deeds')} />
      </>}

      {step === 'deeds' && <>
        <Heading title={tier === 1 ? 'Now follow it with a good deed' : tier === 2 ? 'Your second slip this month' : 'Third slip this month'}
          sub={tier === 1 ? 'Tap a deed to see how to do it and why it works.' : tier === 2 ? 'The triggers are still winning somewhere. Check “When urges hit” on your Me page tonight and change one thing.' : undefined} />
        {tier === 1 && <VerseCard refs="11:114" />}
        {tier === 2 && <VerseCard refs="4:17,4:18" label="Turn back quickly" tone="warn" />}
        {tier === 3 && <>
          <Card tint="sage"><Label>The consequence you chose when you were calm</Label><T v="b">{s.profile.conseq}</T></Card>
          <Words>{isMinor(s) ? 'The people of Lut kept ignoring warnings until it was too late. These reminders reaching you mean your door is still open. Walk through it today.' : 'Allah sent the people of Lut warning after warning before the punishment came. These reminders reaching you mean your door is still open. Walk through it today.'}</Words>
          <VerseCard refs="25:68,25:69,25:70" label="Allah’s warning about zina, and the way out" tone="warn" />
        </>}
        <View style={{ gap: 12 }}>
          {deeds.map(k => {
            const d = DEED[k];
            const isOpen = open === k;
            return isOpen ? (
              <View key={k} style={{ borderWidth: 2, borderColor: c.ink, borderRadius: 20, padding: 18, gap: 12 }}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: true }} onPress={() => setOpen('' as DeedKey)} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <T v="h3" style={{ flex: 1 }}>{d.t}</T><Icon name="up" color={c.ink} size={20} />
                </Pressable>
                <T style={{ fontSize: 15 }}>{d.steps[0]}</T>
                <View style={{ backgroundColor: c.sage, borderRadius: 14, padding: 14 }}><T style={{ fontSize: 14, lineHeight: 21 }}>{d.ev}</T></View>
                <Btn title="Show me how" onPress={() => { setDeed(k); setStep('deed'); }} />
              </View>
            ) : (
              <Pressable key={k} accessibilityRole="button" accessibilityState={{ expanded: false }} onPress={() => setOpen(k)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: c.line, borderRadius: 18, paddingHorizontal: 18, paddingVertical: 16, backgroundColor: c.card }}>
                <T v="b" style={{ flex: 1 }}>{d.t}</T><Icon name="down" color={c.mute} size={20} />
              </Pressable>
            );
          })}
        </View>
        <T v="note">Your {totalClean(s)} clean days are kept forever. Only the streak starts again. Feeling hopeless? Free helpline: 0800 678 678.</T>
      </>}

      {step === 'deed' && <>
        <Heading title={DEED[deed].t} />
        <Steps items={DEED[deed].steps} />
        <Note>{DEED[deed].ev}</Note>
        <VerseCard refs={DEED[deed].ay} link={false} />
        <Words center>{DEED[deed].enc}</Words>
        {DEED[deed].counter && <Btn kind="soft" title="Open the counter (100)" onPress={() => setStep('counter')} />}
        <Btn title="I’ve done it" onPress={logDeed} />
        <Btn kind="soft" title="Choose another deed" onPress={() => setStep('deeds')} />
      </>}

      {step === 'counter' && <><Heading title="Astaghfirullah" sub="Say it 100 times, with your heart." /><Dhikr start={3} target={100} fixed back={logDeed} doneLabel="I’ve finished" /></>}

      {step === 'after' && <>
        <View style={{ alignItems: 'center', gap: 16, marginTop: 40 }}>
          <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}><Icon name="check" color={c.ink} size={44} sw={2.4} /></View>
          <Heading center title="Well done. You turned back." sub="Your good deed is logged. Your streak starts again today, and your total clean days are never erased." />
        </View>
        <VerseCard refs="25:70" link={false} />
        <Row>
          {[[totalClean(s), 'clean days, never erased'], [s.deeds.filter(x => x.d.slice(0, 7) === today().slice(0, 7)).length, 'good deeds this month']].map(([v, l]) => (
            <Card key={String(l)} pad={14} style={{ flex: 1, alignItems: 'center', gap: 2 }}><T v="h2" style={{ fontSize: 26 }}>{v}</T><T v="small" center>{l}</T></Card>
          ))}
        </Row>
        <Btn title="Read Al-Furqan 25:68–71" onPress={() => router.replace({ pathname: '/quran/[surah]', params: { surah: '25', ayah: '68' } })} />
        <Btn kind="soft" title="Back to home" onPress={close} />
      </>}
    </Screen>
  );
}
