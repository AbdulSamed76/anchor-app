// Fixes for the three things that most often stop Anchor's blocker on a phone:
// 1. Android 13+ greys out the accessibility switch for apps installed from a file ("Restricted setting").
// 2. Samsung puts apps to sleep to save battery, which switches the app watcher off.
// 3. Private DNS set to a named provider sends every lookup past the website filter.
import React from 'react';
import { View } from 'react-native';
import type { BlockerStatus } from '../../modules/anchor-blocker';
import { Blocker } from '../../modules/anchor-blocker';
import { Btn, Card, Note, Row, Steps, T, Toggle } from './ui';

const SETUP_WINDOW = 5 * 60_000; // Anchor's own settings pages stay open this long during setup

export function BlockerTips({ st }: { st: BlockerStatus | null }) {
  const B = Blocker;
  if (!B || !st) return null;
  const appInfo = () => { B.setUnlockedUntil(Date.now() + SETUP_WINDOW); B.openAppInfo?.(); };
  const network = () => { B.openNetworkSettings?.(); };
  const restricted = !st.watcherOn && (st.sdk ?? 0) >= 33;
  const sleepy = st.watcherOn && st.batteryFree === false;

  return (
    <>
      {restricted && !!B.openAppInfo && (
        <View style={{ gap: 10 }}>
          <Note icon="info">Is the Anchor protection switch grey, or does it say “Restricted setting”? Android does this for apps installed from a file. Allow it once:</Note>
          <Steps items={['Tap the button below to open Anchor’s app info.', 'Tap ⋮ at the top right and choose “Allow restricted settings”.', 'Come back and switch on Anchor protection again.']} />
          <Btn kind="soft" title="Open Anchor’s app info" onPress={appInfo} />
        </View>
      )}
      {sleepy && !!B.openAppInfo && (
        <View style={{ gap: 10 }}>
          <Note icon="info">Your phone may put Anchor to sleep and switch the watcher off. In app info, tap Battery and choose “Unrestricted”.</Note>
          <Btn kind="soft" title="Open Anchor’s app info" onPress={appInfo} />
        </View>
      )}
      {st.vpnOn && st.privateDnsStrict && (
        <View style={{ gap: 10 }}>
          <Note icon="info">Your phone’s Private DNS is set to a provider, so websites go around Anchor’s filter. Set it to “Automatic” or “Off”: Settings › Connections › More connection settings › Private DNS.</Note>
          {!!B.openNetworkSettings && <Btn kind="soft" title="Open connection settings" onPress={network} />}
        </View>
      )}
    </>
  );
}

/** Extra protection on X: turning on is instant; turning off waits like the rest of protection (`canTurnOff`). */
export function XOptions({ st, canTurnOff, onChange }: { st: BlockerStatus | null; canTurnOff: boolean; onChange: () => void }) {
  const B = Blocker;
  const [msg, setMsg] = React.useState('');
  if (!B?.setX || !st) return null;
  const setX = B.setX;
  const videos = !!st.xVideos, all = !!st.xAll;
  const change = (v: boolean, a: boolean, turningOff: boolean) => {
    if (turningOff && !canTurnOff) { setMsg('To turn this off, go to Settings › Protection, tap “Ask to turn protection off” and wait. The wait gives the urge time to pass.'); return; }
    setMsg('');
    setX(v, a);
    onChange();
  };
  return (
    <Card style={{ gap: 14 }}>
      <T v="b">Extra protection on X</T>
      <T v="note">Explicit videos on X often have no words Anchor can spot. These switches stop them for sure.</T>
      <Row style={{ gap: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="b">Block videos on X</T>
          <T v="note">No video or GIF on X will play, in the X app or in any browser. Posts and pictures still show.</T>
        </View>
        <Toggle label="Block videos on X" value={videos || all} onChange={on => change(on, all && on, !on)} />
      </Row>
      <Row style={{ gap: 12, alignItems: 'center' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T v="b">Block X completely</T>
          <T v="note">x.com won’t open in any browser, and the X app closes when you open it.</T>
        </View>
        <Toggle label="Block X completely" value={all} onChange={on => change(on ? true : videos, on, !on)} />
      </Row>
      {!!msg && <Note icon="lock">{msg}</Note>}
      {(videos || all) && <T v="note">If X was already open, close it and open it again for this to take effect.</T>}
    </Card>
  );
}
