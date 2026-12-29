import React, { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { router } from 'expo-router';
import { Blocker, BlockerStatus } from '../../../modules/anchor-blocker';
import { Art } from '../../components/fun/Art';
import { Icon } from '../../components/Icon';
import { Btn3D, FUN } from '../../components/fun/Fun';
import { Mascot } from '../../components/fun/Mascot';
import { PhoneSteps } from '../../components/PhoneSteps';
import { BlockerTips, XOptions } from '../../components/BlockerTips';
import { Note, Screen, T } from '../../components/ui';
import { useTheme } from '../../lib/theme';

const SETUP_WINDOW = 5 * 60_000; // time to change Anchor's own settings pages during setup

/** Shown once right after "About you": one tap to let Anchor block explicit sites and apps.
 *  Settings › Protection leads to the full Protection screen for anyone who skips it. */
export default function ProtectSetup() {
  const [st, setSt] = useState<BlockerStatus | null>(() => Blocker?.getStatus() ?? null);
  const [busy, setBusy] = useState(false);

  // Android settings open on top of Anchor; refresh when the person comes back.
  useEffect(() => {
    if (!Blocker) return;
    const B = Blocker;
    const id = setInterval(() => setSt(B.getStatus()), 1500);
    return () => clearInterval(id);
  }, []);

  const both = !!st?.vpnOn && !!st?.watcherOn;

  const done = () => router.replace('/');

  if (!Blocker) {
    return (
      <Screen top={24}>
        <Mascot color="green" say="Let’s guard your phone." sub="Two minutes now saves a lot of hard moments later." />
        <Note icon="info">Anchor’s one-tap blocker works in the full Android app. Until you have it, these phone settings block a lot.</Note>
        <PhoneSteps />
        <Btn3D title="I’ve done this" color="green" onPress={done} />
        <Later onPress={done} />
      </Screen>
    );
  }
  const B = Blocker;

  const startFilter = async () => {
    setBusy(true);
    try { B.setUnlockedUntil(0); await B.startWebFilter(); } finally { setBusy(false); setSt(B.getStatus()); }
  };
  const openWatcher = () => { B.setUnlockedUntil(Date.now() + SETUP_WINDOW); B.openWatcherSettings(); };

  return (
    <Screen top={24}>
      <Mascot color="green" say={both ? 'Your phone is guarded!' : 'Let’s guard your phone.'} sub={both ? 'Adult sites and videos will be stopped for you.' : 'Two taps. Anchor blocks adult sites, and explicit videos in X and Telegram.'} />

      <View style={{ alignItems: 'center', paddingVertical: 4 }}>
        <View style={{ width: 132, height: 132, borderRadius: 66, backgroundColor: '#DCEFE3', alignItems: 'center', justifyContent: 'center' }}><Art name="shield" size={100} color="#0F4D2E" /></View>
      </View>

      <StepCard n={1} on={!!st?.vpnOn} title="Block adult websites" sub="Works in every browser and app. Android will ask you to allow a VPN: Anchor uses it only to block sites, and your browsing never leaves the phone.">
        {!st?.vpnOn && <Btn3D title={busy ? 'Waiting for Android…' : 'Allow Anchor to block sites'} color="green" art="shield" disabled={busy} onPress={startFilter} />}
      </StepCard>

      <StepCard n={2} on={!!st?.watcherOn} title="Stop explicit videos in X and Telegram" sub="In the list that opens, tap Anchor protection and switch it on. Anchor then closes explicit screens in X, Telegram and browsers.">
        {!st?.watcherOn && <Btn3D title="Open the switch" color="sky" art="eye" onPress={openWatcher} />}
      </StepCard>

      <BlockerTips st={st} />

      <XOptions st={st} canTurnOff={false} onChange={() => setSt(B.getStatus())} />

      {both
        ? <Btn3D title="Continue" color="green" onPress={done} />
        : <Later onPress={done} />}
      <T v="small" center>Turning protection off later takes a 1-hour wait, so a weak moment can’t undo it.</T>
    </Screen>
  );
}

function StepCard({ n, on, title, sub, children }: { n: number; on: boolean; title: string; sub: string; children?: React.ReactNode }) {
  const p = on ? FUN.green : FUN.sky;
  const { c } = useTheme();
  return (
    <View style={{ backgroundColor: on ? c.sage : c.card, borderRadius: 24, borderWidth: 2.5, borderColor: on ? FUN.green.face : c.line, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
        <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: p.face, alignItems: 'center', justifyContent: 'center' }}>
          {on ? <Icon name="check" color="#FFFFFF" size={18} sw={3} /> : <T v="b" color="#fff">{String(n)}</T>}
        </View>
        <View style={{ flex: 1, gap: 4 }}>
          <T v="b">{title}</T>
          <T v="small">{on ? 'On.' : sub}</T>
        </View>
      </View>
      {children}
    </View>
  );
}

function Later({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={{ alignSelf: 'center', padding: 10 }}>
      <T v="b" color={FUN.forest.face}>I’ll do it later in Settings</T>
    </Pressable>
  );
}
