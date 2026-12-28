import React from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Heading, Screen, TopBar } from '../../components/ui';
import { VerseCard } from '../../components/Ayah';
import { Suggestions } from '../../components/Suggestions';

const APP_NAMES: Record<string, string> = {
  'com.twitter.android': 'X',
  'org.telegram.messenger': 'Telegram', 'org.telegram.messenger.web': 'Telegram', 'org.thunderdog.challegram': 'Telegram X',
  'com.android.chrome': 'Chrome', 'com.sec.android.app.sbrowser': 'Samsung Internet', 'org.mozilla.firefox': 'Firefox',
  'com.reddit.frontpage': 'Reddit', 'com.instagram.android': 'Instagram', 'com.zhiliaoapp.musically': 'TikTok',
};

/** Opened by the app watcher after it closes an explicit page. */
export default function Blocked() {
  const { app } = useLocalSearchParams<{ app?: string }>();
  const name = (app && APP_NAMES[app]) || 'that app';
  return (
    <Screen>
      <TopBar close onBack={() => router.replace('/')} />
      <Heading title="Pause. You’re safe." sub={`Anchor closed a page in ${name} that looked explicit. This moment will pass. Choose something better for the next few minutes.`} />
      <VerseCard refs="79:40,79:41" link={false} />
      <Btn title="I need help now" icon="help" onPress={() => router.replace('/help')} />
      <Suggestions title="Or do one of these" />
      <Btn kind="soft" title="Back to home" onPress={() => router.replace('/')} />
    </Screen>
  );
}
