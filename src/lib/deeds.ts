// Good-deed tracker: the five daily prayers, extra prayers, a daily checklist of good deeds, a suggested
// deed for each day of the week (fasting on Mondays and Thursdays), and phone reminders for them.
// Everything is kept on the phone with the rest of the progress (AppState.deedLog).
import type { AppState } from './types';

export const PRAYERS = [
  { k: 'fajr', label: 'Fajr' },
  { k: 'dhuhr', label: 'Dhuhr' },
  { k: 'asr', label: 'Asr' },
  { k: 'maghrib', label: 'Maghrib' },
  { k: 'isha', label: 'Isha' },
] as const;
export const EXTRA_PRAYERS = [
  { k: 'sunnah', label: 'Sunnah prayers' },
  { k: 'duha', label: 'Duha' },
  { k: 'witr', label: 'Witr' },
  { k: 'tahajjud', label: 'Night prayer' },
] as const;

export const DEEDS = [
  { k: 'fast', label: 'Fast today', icon: 'moon' },
  { k: 'quran', label: 'Read some Qur’an', icon: 'book' },
  { k: 'adhkar_m', label: 'Morning adhkar', icon: 'sun' },
  { k: 'adhkar_e', label: 'Evening adhkar', icon: 'moon' },
  { k: 'istighfar', label: 'Say “Astaghfirullah” 100 times', icon: 'beads' },
  { k: 'salawat', label: 'Send salawat on the Prophet ﷺ', icon: 'heart' },
  { k: 'sadaqah', label: 'Give some sadaqah (charity)', icon: 'coins' },
  { k: 'family', label: 'Call or help your family', icon: 'phone' },
  { k: 'kind', label: 'Do a kind act for someone', icon: 'kind' },
] as const;

/** The question asked after each deed (in the evening notification and in the app). */
export const DEED_ASK: Record<string, string> = {
  fast: 'Were you able to fast today?',
  quran: 'Did you read some Qur’an today?',
  adhkar_m: 'Did you say your morning adhkar?',
  adhkar_e: 'Did you say your evening adhkar?',
  istighfar: 'Did you say “Astaghfirullah” 100 times today?',
  salawat: 'Did you send salawat on the Prophet ﷺ today?',
  sadaqah: 'Were you able to give some sadaqah today?',
  family: 'Were you able to call or help your family today?',
  kind: 'Were you able to do a kind act for someone today?',
};
export const deedAsk = (k: string) => DEED_ASK[k] ?? (k.startsWith('own:') ? `Were you able to do this today: ${k.slice(4)}?` : 'Were you able to do it today?');
/** When the question comes (hour, minute). Fasts are asked after Maghrib, morning adhkar at midday, the rest at night. */
export const ASK_AT: Record<string, [number, number]> = { fast: [19, 0], adhkar_m: [12, 0], adhkar_e: [21, 30] };
export const DEFAULT_ASK_AT: [number, number] = [21, 0];
/** Deeds followed with reminders and questions until the person changes them. */
export const DEFAULT_FOLLOW = ['fast', 'quran', 'adhkar_m'];
export const followed = (s: AppState) => s.deedFollow ?? DEFAULT_FOLLOW;

/** The suggested deed for each day of the week (0 = Sunday, as in Date.getDay()). */
export const DAY_PLAN: { title: string; sub: string; deed: string }[] = [
  { title: 'Reach out to family', sub: 'Call or visit a relative today, even for a few minutes. Keeping ties of family is a great deed.', deed: 'family' },
  { title: 'Fast today', sub: 'Monday is a sunnah fasting day. Fasting is a shield: it helps you guard your eyes and your desires.', deed: 'fast' },
  { title: 'Give some sadaqah', sub: 'Give something today, however small: money, food, or your time.', deed: 'sadaqah' },
  { title: 'Read the Qur’an with its meaning', sub: 'Read at least one page today, slowly, with the meaning.', deed: 'quran' },
  { title: 'Fast today', sub: 'Thursday is a sunnah fasting day. Fasting is a shield: it helps you guard your eyes and your desires.', deed: 'fast' },
  { title: 'Friday: send salawat', sub: 'Send lots of salawat on the Prophet ﷺ today, read Surah al-Kahf, and go early to Jumu’ah.', deed: 'salawat' },
  { title: 'A quiet act of kindness', sub: 'Help someone at home or outside without being asked, and keep it between you and Allah.', deed: 'kind' },
];

export type DayLog = { p?: string[]; x?: string[]; d?: string[]; got?: string[] };

export const dayLog = (s: AppState, date: string): DayLog => s.deedLog?.[date] ?? {};
/** How many of the five daily prayers were marked on a day, and how many good deeds. */
export function dayScore(s: AppState, date: string) {
  const l = dayLog(s, date);
  return { prayers: (l.p ?? []).filter(k => PRAYERS.some(p => p.k === k)).length, deeds: (l.d ?? []).length + (l.x ?? []).length };
}

export type Reminder = { on: boolean; h: number; m: number };
export const DEFAULT_REMINDER: Reminder = { on: true, h: 7, m: 0 };
export const PRAYER_NAME: Record<string, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
