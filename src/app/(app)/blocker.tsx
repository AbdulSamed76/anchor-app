import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Blocker, BlockerStatus } from '../../../modules/anchor-blocker';
import { Btn, Card, Heading, IconBadge, Label, Note, Row, Screen, Steps, T, TopBar, goBack } from '../../components/ui';
import { Suggestions } from '../../components/Suggestions';
import { PhoneSteps } from '../../components/PhoneSteps';
import { BlockerTips, XOptions } from '../../components/BlockerTips';
import { useAppState } from '../../lib/store';
import { F, useTheme } from '../../lib/theme';
import { CONFIRM_WINDOW, fmtClock, fmtDuration, lockPhase } from '../../lib/blockerLock';

const SETUP_WINDOW = 5 * 60_000; // time to change Anchor's own settings pages during setup

/** Protection: the website filter, the app watcher, and the turn-off wait. */
export default function Protection() {
  const { locked } = useLocalSearchParams<{ locked?: string }>();
  const { c } = useTheme();
  const { s, update } = useAppState();
  const [st, setSt] = useState<BlockerStatus | null>(() => Blocker?.getStatus() ?? null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => {
      setNow(Date.now());
      if (Blocker) setSt(Blocker.getStatus());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  if (!Blocker) return <NotAvailable />;
  const B = Blocker; // narrowed copy for the handlers below

  const on = !!st && (st.vpnOn || st.watcherOn);
  const phase = lockPhase(s.blocker, now);

  const startFilter = async () => {
    B.setUnlockedUntil(0);
    await B.startWebFilter();
    setSt(B.getStatus());
  };
  const openWatcher = () => { B.setUnlockedUntil(Date.now() + SETUP_WINDOW); B.openWatcherSettings(); };
  const openVpn = () => { B.setUnlockedUntil(Date.now() + SETUP_WINDOW); B.openVpnSettings(); };

  const askOff = () => update(d => {
    const offCount = d.blocker?.offCount ?? 0;
    d.blocker = { offCount, waitStart: Date.now(), waitMs: phase.kind === 'locked' ? phase.nextWait : undefined };
  });
  const keepOn = () => update(d => { d.blocker = { offCount: d.blocker?.offCount ?? 0 }; });
  const turnOff = () => {
    B.setUnlockedUntil(Date.now() + CONFIRM_WINDOW);
    B.stopWebFilter();
    B.stopWatcher();
    update(d => { d.blocker = { offCount: (d.blocker?.offCount ?? 0) + 1 }; });
    setSt(B.getStatus());
  };

  return (
    <Screen>
      <TopBar onBack={() => goBack('/')} />
      <Heading title="Protection" sub="Blocks adult websites on this phone, and closes explicit pages in X, Telegram and web browsers." />

      {locked === '1' && phase.kind !== 'ready' && (
        <Note icon="lock">Protection is locked. To turn it off, ask below and wait. The wait gives the urge time to pass.</Note>
      )}
      {st?.vpnRevoked && (
        <Note icon="info">The website filter was switched off outside Anchor, or another VPN app took over. Turn it on again below.</Note>
      )}

      <Card style={{ gap: 14 }}>
        <Row style={{ gap: 14, alignItems: 'center' }}>
          <IconBadge icon="shield" />
          <View style={{ flex: 1 }}>
            <T v="b">Website filter</T>
            <T v="note">{st?.vpnOn ? 'On. Adult sites won’t open in any browser or app.' : 'Off'}</T>
          </View>
          <Dot on={!!st?.vpnOn} />
        </Row>
        {!st?.vpnOn && <Btn title="Turn on the website filter" onPress={startFilter} />}
        {st?.vpnOn && (
          <>
            <T v="note">Make it stay on: in the page that opens, tap the gear next to Anchor and switch on “Always-on VPN” and “Block connections without VPN”.</T>
            <Btn kind="soft" title="Open VPN settings" onPress={openVpn} />
          </>
        )}
      </Card>

      <Card style={{ gap: 14 }}>
        <Row style={{ gap: 14, alignItems: 'center' }}>
          <IconBadge icon="eye" />
          <View style={{ flex: 1 }}>
            <T v="b">App watcher</T>
            <T v="note">{st?.watcherOn ? 'On. Watching X, Telegram and browsers.' : 'Off'}</T>
          </View>
          <Dot on={!!st?.watcherOn} />
        </Row>
        {!st?.watcherOn && (
          <>
            <Steps items={['Tap the button below.', 'Open “Installed apps” (on some phones “Downloaded apps”).', 'Tap “Anchor protection” and switch it on.']} />
            <Btn title="Open accessibility settings" onPress={openWatcher} />
          </>
        )}
        <T v="note">It reads words on screen (posts, channel names, the address bar) and never sees pictures or videos. Nothing it reads is saved or sent.</T>
      </Card>

      <BlockerTips st={st} />

      <XOptions st={st} canTurnOff={!on || phase.kind === 'ready'} onChange={() => setSt(B.getStatus())} />

      {!!st && (st.sitesBlocked > 0 || st.appsClosed > 0) && (
        <Row style={{ gap: 12 }}>
          <Stat n={st.sitesBlocked} label="sites blocked" />
          <Stat n={st.appsClosed} label="pages closed" />
        </Row>
      )}

      {on && phase.kind === 'locked' && (
        <>
          <Label>Turning protection off</Label>
          <T v="note">You can ask to turn it off at any time. Anchor then waits {fmtDuration(phase.nextWait)} before letting you, and the wait can’t be skipped. Each time you turn it off, the next wait is 30 minutes longer.</T>
          <Btn kind="secondary" title="Ask to turn protection off" onPress={askOff} />
        </>
      )}

      {phase.kind === 'waiting' && (
        <>
          <Card tint="forest" style={{ alignItems: 'center', gap: 6 }}>
            <T v="note" color={c.onInk}>Protection stays on for</T>
            <T style={{ fontFamily: F.bold, fontSize: 44, color: c.onInk }}>{fmtClock(phase.left)}</T>
            <T v="note" color={c.onInk} center>Most urges pass well before this ends.</T>
          </Card>
          <Btn kind="soft" title="Keep protection on" onPress={keepOn} />
          <Suggestions />
        </>
      )}

      {phase.kind === 'ready' && (
        <>
          <Card tint="sage" style={{ gap: 10 }}>
            <T v="b">Your wait is over</T>
            <T v="note">You have {fmtDuration(phase.left)} to decide. After that, protection simply stays on.</T>
          </Card>
          <Btn title="Keep protection on" onPress={keepOn} />
          <Btn kind="secondary" title="Turn protection off" onPress={turnOff} />
        </>
      )}
    </Screen>
  );
}

function Dot({ on }: { on: boolean }) {
  const { c } = useTheme();
  return <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: on ? c.leaf : c.sage2 }} />;
}

function Stat({ n, label }: { n: number; label: string }) {
  const { c } = useTheme();
  return (
    <Card pad={14} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
      <T style={{ fontFamily: F.bold, fontSize: 26, color: c.ink }}>{n}</T>
      <T v="note">{label}</T>
    </Card>
  );
}

/** Expo Go and the web can't run the blocker. Until the full app is installed, these steps still help. */
function NotAvailable() {
  return (
    <Screen>
      <TopBar onBack={() => goBack('/')} />
      <Heading title="Protection" sub="Blocking needs the full Anchor app on Android. It can’t run in Expo Go or a web browser." />
      <Note icon="info">Until then, these phone settings already block a lot. They take two minutes.</Note>
      <PhoneSteps />
    </Screen>
  );
}
