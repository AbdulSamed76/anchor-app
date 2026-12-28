import { useCallback, useEffect, useRef } from 'react';
import { AppState as RNAppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useAppState } from '../lib/store';
import { handleResponse, scheduleAll, scheduleKey, takePending } from '../lib/notify';
import { useDeedToggle } from './useDeedToggle';

/**
 * Connects notifications and the app (no UI). Answers given on notifications ("Complete", "Yes") are added to the
 * person's progress, and the prayer and good-deed notifications are set up again whenever something they depend
 * on changes (a prayer done, a new azan time, a new day).
 */
export function NotifyBridge() {
  const { s } = useAppState();
  const { mark } = useDeedToggle();
  const markRef = useRef(mark);
  const stateRef = useRef(s);
  useEffect(() => { markRef.current = mark; stateRef.current = s; });

  const drain = useCallback(async () => {
    for (const p of await takePending()) markRef.current(p.l, p.k, p.date);
  }, []);

  const onResponse = useCallback(async (r: Notifications.NotificationResponse | null) => {
    if (!r) return;
    const what = await handleResponse(r);
    if (what === 'open') router.push('/deeds');
    await drain();
  }, [drain]);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    // An answer given while the app was closed, and the notification that opened it.
    Notifications.getLastNotificationResponseAsync().then(r => onResponse(r)).then(() => Notifications.clearLastNotificationResponseAsync()).catch(() => {});
    drain();
    const sub = Notifications.addNotificationResponseReceivedListener(r => { onResponse(r); });
    const app = RNAppState.addEventListener('change', st => { if (st === 'active') drain(); });
    return () => { sub.remove(); app.remove(); };
  }, [drain, onResponse]);

  const key = scheduleKey(s);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const id = setTimeout(() => { scheduleAll(stateRef.current); }, 1200);
    return () => clearTimeout(id);
  }, [key]);

  return null;
}
