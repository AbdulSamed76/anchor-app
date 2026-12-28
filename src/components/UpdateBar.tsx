// Over-the-air updates: the installed app downloads a new version in the background and normally switches to it
// only on the next cold start. This bar makes it visible and quick: it checks when the app opens and whenever it
// comes back to the front, shows "Downloading an update…", then "A new version is ready" with Restart.
import React, { useEffect } from 'react';
import { AppState, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Updates from 'expo-updates';
import { BouncingDots } from './Loader';
import { F } from '../lib/theme';

async function checkNow() {
  try {
    const r = await Updates.checkForUpdateAsync();
    if (r.isAvailable) await Updates.fetchUpdateAsync();
  } catch {
    // Offline or the update server is unreachable: try again next time.
  }
}

export function UpdateBar() {
  if (!Updates.isEnabled) return null; // browser, Expo Go and development builds
  return <Bar />;
}

function Bar() {
  const insets = useSafeAreaInsets();
  const { isUpdatePending, isDownloading, isRestarting } = Updates.useUpdates();

  useEffect(() => {
    const sub = AppState.addEventListener('change', s => { if (s === 'active') checkNow(); });
    const t = setTimeout(checkNow, 4000);
    return () => { sub.remove(); clearTimeout(t); };
  }, []);

  if (!isUpdatePending && !isDownloading) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + 8, alignItems: 'center', zIndex: 1000 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#0F4D2E', borderRadius: 999, paddingVertical: 8, paddingLeft: 18, paddingRight: isUpdatePending ? 8 : 18, boxShadow: '0px 8px 20px rgba(2, 47, 9, 0.25)' }}>
        {isUpdatePending ? <>
          <Text style={{ fontFamily: F.semi, fontSize: 14, color: '#FFFFFF' }}>A new version is ready</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Restart to update" disabled={isRestarting}
            onPress={() => { Updates.reloadAsync().catch(() => {}); }}
            style={{ backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 }}>
            <Text style={{ fontFamily: F.bold, fontSize: 14, color: '#0F4D2E' }}>{isRestarting ? 'Restarting…' : 'Restart'}</Text>
          </Pressable>
        </> : <>
          <BouncingDots color="#FFFFFF" size={6} />
          <Text style={{ fontFamily: F.medium, fontSize: 13, color: '#FFFFFF' }}>Downloading an update…</Text>
        </>}
      </View>
    </View>
  );
}

/** "1.0.5 · update of 22 Dec" or "1.0.5 · built-in", for Settings. */
export function useAppVersion(version: string) {
  const { currentlyRunning } = Updates.useUpdates();
  if (!Updates.isEnabled) return `${version} · preview`;
  if (currentlyRunning.isEmbeddedLaunch || !currentlyRunning.createdAt) return `${version} · built-in`;
  const d = currentlyRunning.createdAt;
  return `${version} · update of ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}, ${d.toTimeString().slice(0, 5)}`;
}
