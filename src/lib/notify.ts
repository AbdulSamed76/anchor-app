// Prayer and good-deed notifications with answer buttons.
//
// Prayers: at each prayer's azan time a notification plays the azan, with two buttons: "Complete" (marks the prayer
// as prayed) and "Snooze 5 min" (the azan calls again five minutes later).
// Good deeds: a reminder first (the evening before for the Monday and Thursday fasts, in the morning for the rest),
// then a question later that day ("Were you able to fast today?") with "Yes" and "Not this time". Yes marks the deed
// as done, which fills the month's star.
//
// The buttons work with the app closed: on Android a background task gets the tap. Answers are written to a small
// queue on the phone and added to the person's progress as soon as the app is open (see NotifyBridge).
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { kv } from './storage';
import { addDays, pad, ymd } from './date';
import type { AppState } from './types';
import { ASK_AT, DAY_PLAN, DEEDS, DEFAULT_ASK_AT, DEFAULT_REMINDER, PRAYER_NAME, dayLog, deedAsk, followed } from './deeds';
import { DEFAULT_CITY, PRAYER_KEYS, type PrayerKey, timesFor } from './prayerTimes';

const TASK = 'anchor-notification-actions';
const CH_AZAN = 'azan_v1'; // Android keeps a channel's sound for good, so the sound is in the channel's name
const CH_PRAYER = 'prayers';
const CH_DEEDS = 'deeds';
const CAT_PRAYER = 'prayer';
const CAT_ASK = 'deedask';
const QUEUE = 'anchor.notify.queue';
const HANDLED = 'anchor.notify.handled';
const SNOOZE_S = 5 * 60;

const web = Platform.OS === 'web';
type Data = { kind?: string; k?: string; date?: string; ask?: number; snd?: number };
/** An answer waiting to be added to progress: l = 'p' (prayer) or 'd' (good deed). */
export type Pending = { l: 'p' | 'd'; k: string; date: string };

// ---------- azan times ----------

/** When a prayer's azan calls on a day: the prayer time plus the person's minutes, or their own clock time. */
export function azanTime(s: Pick<AppState, 'azanAt' | 'prayerCity'>, k: PrayerKey, day: Date): Date {
  const pref = s.azanAt?.[k];
  if (pref?.at) {
    const [h, m] = pref.at.split(':').map(Number);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
  }
  const t = timesFor(s.prayerCity ?? DEFAULT_CITY, new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12))[k];
  return new Date(t.getTime() + (pref?.off ?? 0) * 60_000);
}
export const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

// ---------- set-up ----------

async function setCategories() {
  await Notifications.setNotificationCategoryAsync(CAT_PRAYER, [
    { identifier: 'complete', buttonTitle: 'Complete', options: { opensAppToForeground: false } },
    { identifier: 'snooze', buttonTitle: 'Snooze 5 min', options: { opensAppToForeground: false } },
  ]);
  await Notifications.setNotificationCategoryAsync(CAT_ASK, [
    { identifier: 'yes', buttonTitle: 'Yes, alhamdulillah', options: { opensAppToForeground: false } },
    { identifier: 'no', buttonTitle: 'Not this time', options: { opensAppToForeground: false } },
  ]);
}

async function setChannels() {
  if (Platform.OS !== 'android') return;
  /* eslint-disable import/namespace -- AndroidImportance is re-exported with "export *", which this lint rule cannot follow */
  await Notifications.setNotificationChannelAsync(CH_AZAN, { name: 'Azan at prayer times', importance: Notifications.AndroidImportance.MAX, sound: 'azan.mp3', vibrationPattern: [0, 400, 250, 400] });
  await Notifications.setNotificationChannelAsync(CH_PRAYER, { name: 'Prayer times (quiet)', importance: Notifications.AndroidImportance.HIGH });
  await Notifications.setNotificationChannelAsync(CH_DEEDS, { name: 'Good-deed reminders', importance: Notifications.AndroidImportance.HIGH });
  /* eslint-enable import/namespace */
}

/** Asks for permission if needed. False when notifications cannot be shown. */
export async function allowed() {
  if (web) return false;
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) perm = await Notifications.requestPermissionsAsync();
  return perm.granted;
}

/** Call once at start-up: shows notifications while the app is open and lets the buttons work with the app closed. */
export function initNotifications() {
  if (web) return;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
    });
    setCategories().catch(() => {});
    Notifications.registerTaskAsync(TASK).catch(() => {});
  } catch {
    // Not available in this build: reminders simply stay off.
  }
}

// The background task: on Android it runs when a notification button is tapped while the app is closed or in the
// background. It must be defined when the JavaScript first loads.
if (!web) {
  try {
    TaskManager.defineTask(TASK, async ({ data, error }) => {
      if (error || !data || typeof data !== 'object' || !('actionIdentifier' in data)) return;
      await handleResponse(data as unknown as Notifications.NotificationResponse);
    });
  } catch {
    // Task manager missing in this build.
  }
}

// ---------- answers ----------

async function readList<T>(key: string): Promise<T[]> {
  try { return JSON.parse((await kv.get(key)) ?? '[]') as T[]; } catch { return []; }
}

/** Takes the waiting answers (and empties the queue). */
export async function takePending(): Promise<Pending[]> {
  const q = await readList<Pending>(QUEUE);
  if (q.length) await kv.set(QUEUE, '[]');
  return q;
}

/**
 * Handles a tap on a notification button. Safe to call twice for the same tap (the background task and the
 * in-app listener can both see it). Returns what the tap means for the app.
 */
export async function handleResponse(r: Notifications.NotificationResponse): Promise<'queued' | 'open' | 'none'> {
  const req = r?.notification?.request;
  if (!req) return 'none';
  const data = (req.content?.data ?? {}) as Data;
  const action = r.actionIdentifier;
  if (action === Notifications.DEFAULT_ACTION_IDENTIFIER) return data.kind ? 'open' : 'none';
  const tag = `${req.identifier}:${action}`;
  const done = await readList<string>(HANDLED);
  if (done.includes(tag)) return 'none';
  await kv.set(HANDLED, JSON.stringify([...done, tag].slice(-60)));
  Notifications.dismissNotificationAsync(req.identifier).catch(() => {});
  if (!data.k || !data.date) return 'none';

  if (action === 'snooze') {
    await cancelWhere(d => d.kind === 'snooze' && d.k === data.k && d.date === data.date);
    await Notifications.scheduleNotificationAsync({
      content: { ...prayerContent(data.k, data.date, data.snd !== 0), title: `${PRAYER_NAME[data.k] ?? 'Prayer'}: the azan again`, data: { kind: 'snooze', k: data.k, date: data.date, snd: data.snd ?? 1 } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: SNOOZE_S, channelId: data.snd === 0 ? CH_PRAYER : CH_AZAN },
    });
    return 'none';
  }
  if (action === 'complete' || action === 'yes') {
    const item: Pending = { l: action === 'complete' ? 'p' : 'd', k: data.k, date: data.date };
    const q = await readList<Pending>(QUEUE);
    await kv.set(QUEUE, JSON.stringify([...q, item]));
    if (action === 'complete') await cancelWhere(d => d.kind === 'snooze' && d.k === data.k && d.date === data.date);
    return 'queued';
  }
  return 'none'; // "Not this time"
}

// ---------- scheduling ----------

async function cancelWhere(test: (d: Data) => boolean) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  for (const n of all) {
    const d = (n.content.data ?? {}) as Data;
    if (test({ ...d, kind: d.kind ?? 'deed' })) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  }
}

function prayerContent(k: string, date: string, sound: boolean): Notifications.NotificationContentInput {
  return {
    title: `It’s time for ${PRAYER_NAME[k] ?? 'prayer'}`,
    body: 'Allahu akbar. Pause and pray: your prayer is your strongest shield. Tap Complete when you have prayed.',
    sound: sound ? 'azan.mp3' : 'default',
    categoryIdentifier: CAT_PRAYER,
    data: { kind: 'prayer', k, date, snd: sound ? 1 : 0 },
  };
}

const at = (day: Date, h: number, m: number) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m);
const isDone = (s: AppState, date: string, l: 'p' | 'd', k: string) =>
  (dayLog(s, date)[l] ?? []).includes(k) || (l === 'd' && k === 'fast' && s.fasts.includes(date));
const label = (k: string) => DEEDS.find(d => d.k === k)?.label ?? k.replace(/^own:/, '');

/** A short fingerprint of everything the schedule depends on, so it is only redone when something changed. */
export function scheduleKey(s: AppState) {
  const t = ymd(new Date());
  const l = dayLog(s, t);
  return JSON.stringify([t, s.prayerRemind, s.azanSound, s.azanAt, s.prayerCity, s.deedRemind, followed(s), l.p, l.d, s.fasts.includes(t)]);
}

/**
 * Redoes every prayer and good-deed notification: prayers for the next 4 days, good deeds for the next 7 (times
 * move each day, so this runs whenever the app opens). Anything already done is not asked about again.
 * Returns false when notifications are not allowed.
 */
export async function scheduleAll(s: AppState): Promise<boolean> {
  if (web) return false;
  try {
    const remind = s.deedRemind ?? DEFAULT_REMINDER;
    const prayersOn = s.prayerRemind !== false;
    await cancelWhere(d => d.kind === 'prayer' || d.kind === 'deed');
    if (!prayersOn && !remind.on) return true;
    if (!(await allowed())) return false;
    await setChannels();
    await setCategories();
    const now = new Date();
    const later = (d: Date) => d.getTime() > now.getTime() + 15_000;
    const put = (content: Notifications.NotificationContentInput, date: Date, channelId: string) =>
      Notifications.scheduleNotificationAsync({ content, trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId } });

    if (prayersOn) {
      const sound = s.azanSound !== false;
      for (let i = 0; i < 4; i++) {
        const day = addDays(now, i), date = ymd(day);
        for (const k of PRAYER_KEYS) {
          const when = azanTime(s, k, day);
          if (!later(when) || isDone(s, date, 'p', k)) continue;
          await put(prayerContent(k, date, sound), when, sound ? CH_AZAN : CH_PRAYER);
        }
      }
    }

    if (remind.on) {
      const follow = followed(s);
      for (let i = 0; i < 7; i++) {
        const day = addDays(now, i), date = ymd(day), dow = day.getDay();
        const plan = DAY_PLAN[dow];
        const fastDay = dow === 1 || dow === 4;
        const deeds = Array.from(new Set([plan.deed, ...follow])).filter(k => k !== 'fast' || fastDay);
        // The evening before a sunnah fast.
        if (deeds.includes('fast')) {
          const eve = at(addDays(day, -1), 20, 30);
          if (later(eve) && !isDone(s, date, 'd', 'fast')) {
            await put({ title: `Tomorrow is ${dow === 1 ? 'Monday' : 'Thursday'}: make sure to fast`, body: 'Do your best to fast tomorrow. Make the intention tonight and wake up for suhoor before Fajr. May Allah make it easy for you.', data: { kind: 'deed', k: 'fast', date } }, eve, CH_DEEDS);
          }
        }
        // The morning reminder for the day's deeds.
        const morning = at(day, remind.h, remind.m);
        const rest = deeds.filter(k => k !== plan.deed && k !== 'fast' && !isDone(s, date, 'd', k)).map(label);
        if (later(morning) && (rest.length || !isDone(s, date, 'd', plan.deed))) {
          const title = plan.deed === 'fast' ? 'You are fasting today, in sha Allah' : `Today’s good deed: ${plan.title}`;
          const body = [plan.deed === 'fast' ? 'May Allah accept your fast and make it a shield for you.' : plan.sub, rest.length ? `Also today: ${rest.join(', ')}.` : ''].filter(Boolean).join(' ');
          await put({ title, body, data: { kind: 'deed', date } }, morning, CH_DEEDS);
        }
        // The question for each deed, later that day.
        for (const k of deeds) {
          const [h, m] = ASK_AT[k] ?? DEFAULT_ASK_AT;
          const when = at(day, h, m);
          if (!later(when) || isDone(s, date, 'd', k)) continue;
          await put({ title: deedAsk(k), body: 'Answer Yes to fill in today on your star.', categoryIdentifier: CAT_ASK, data: { kind: 'deed', ask: 1, k, date } }, when, CH_DEEDS);
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}
