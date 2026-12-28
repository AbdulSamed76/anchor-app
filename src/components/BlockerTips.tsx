// Fixes for the three things that most often stop Anchor's blocker on a phone:
// 1. Android 13+ greys out the accessibility switch for apps installed from a file ("Restricted setting").
// 2. Samsung puts apps to sleep to save battery, which switches the app watcher off.
// 3. Private DNS set to a named provider sends every lookup past the website filter.
import React from 'react';
import { View } from 'react-native';
import type { BlockerStatus } from '../../modules/anchor-blocker';
import { Blocker } from '../../modules/anchor-blocker';
import { Btn, Note, Steps } from './ui';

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
