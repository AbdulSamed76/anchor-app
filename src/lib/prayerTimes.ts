// Prayer times, worked out on the phone (no internet) with the adhan library for the person's city.
// Method: Muslim World League, standard (Shafi'i) Asr. The city is chosen on the Deeds page; no GPS is used.
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan';

export type City = { k: string; name: string; lat: number; lng: number };
export const CITIES: City[] = [
  { k: 'kumasi', name: 'Kumasi', lat: 6.6885, lng: -1.6244 },
  { k: 'accra', name: 'Accra', lat: 5.6037, lng: -0.187 },
  { k: 'tamale', name: 'Tamale', lat: 9.4075, lng: -0.8533 },
  { k: 'takoradi', name: 'Takoradi', lat: 4.8986, lng: -1.7554 },
  { k: 'capecoast', name: 'Cape Coast', lat: 5.1053, lng: -1.2466 },
  { k: 'sunyani', name: 'Sunyani', lat: 7.3399, lng: -2.3268 },
  { k: 'techiman', name: 'Techiman', lat: 7.5909, lng: -1.9395 },
  { k: 'koforidua', name: 'Koforidua', lat: 6.0941, lng: -0.2591 },
  { k: 'ho', name: 'Ho', lat: 6.6008, lng: 0.4713 },
  { k: 'wa', name: 'Wa', lat: 10.0601, lng: -2.5099 },
  { k: 'bolgatanga', name: 'Bolgatanga', lat: 10.7856, lng: -0.8514 },
  { k: 'yendi', name: 'Yendi', lat: 9.4427, lng: -0.0099 },
];
export const DEFAULT_CITY = 'kumasi';
export const cityOf = (k?: string) => CITIES.find(c => c.k === k) ?? CITIES[0];

export const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerKey = (typeof PRAYER_KEYS)[number];
export type DayTimes = Record<PrayerKey, Date> & { sunrise: Date };

export function timesFor(cityKey: string | undefined, date: Date): DayTimes {
  const c = cityOf(cityKey);
  const params = CalculationMethod.MuslimWorldLeague();
  params.madhab = Madhab.Shafi;
  const t = new PrayerTimes(new Coordinates(c.lat, c.lng), date, params);
  return { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha };
}

/** The next of the five prayers from `now` (tomorrow's Fajr after Isha). */
export function nextPrayer(cityKey: string | undefined, now: Date): { k: PrayerKey; at: Date } {
  const today = timesFor(cityKey, now);
  for (const k of PRAYER_KEYS) if (today[k] > now) return { k, at: today[k] };
  const tomorrow = new Date(now); tomorrow.setDate(now.getDate() + 1);
  return { k: 'fajr', at: timesFor(cityKey, tomorrow).fajr };
}

/** The prayer whose time is in now (between its start and the next prayer), if any. Sunrise ends Fajr. */
export function currentPrayer(cityKey: string | undefined, now: Date): PrayerKey | null {
  const t = timesFor(cityKey, now);
  if (now >= t.isha) return 'isha';
  if (now >= t.maghrib) return 'maghrib';
  if (now >= t.asr) return 'asr';
  if (now >= t.dhuhr) return 'dhuhr';
  if (now >= t.fajr && now < t.sunrise) return 'fajr';
  return null;
}

export const clock = (d: Date) => {
  const h = d.getHours(), m = d.getMinutes();
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
export const countdown = (ms: number) => {
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60), m = mins % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
};
