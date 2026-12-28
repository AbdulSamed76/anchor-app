// Stars and moons (these replace XP).
// Each month has one star. It fills a little on every good day; when the month has enough good days the star is
// earned. Every 12 stars earned give a moon, shown like a badge next to the person's name.
import { pad, today } from './date';
import { dayScore } from './deeds';
import type { AppState } from './types';

/** Share of the month's days that must be good to earn its star. */
export const STAR_SHARE = 0.8;
export const STARS_PER_MOON = 12;

const daysIn = (y: number, m0: number) => new Date(y, m0 + 1, 0).getDate();
export const monthKey = (d: string) => d.slice(0, 7);
const urgeDay = (t: number) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };

/** A good day: no slip, and at least one of a clean check-in, all five prayers, a good deed, a fast or a beaten urge. */
export function goodDays(s: AppState): Set<string> {
  const cand = new Set<string>();
  Object.entries(s.C).forEach(([d, v]) => { if (v === 'clean') cand.add(d); });
  Object.keys(s.deedLog ?? {}).forEach(d => { const sc = dayScore(s, d); if (sc.prayers === 5 || sc.deeds > 0) cand.add(d); });
  s.fasts.forEach(d => cand.add(d));
  s.urges.forEach(u => { if (u.won) cand.add(urgeDay(u.t)); });
  const t = today();
  return new Set([...cand].filter(d => d <= t && s.C[d] !== 'slip'));
}

export type MonthStar = { key: string; label: string; good: number; days: number; goal: number; fill: number; earned: boolean; current: boolean };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function monthStar(key: string, good: Set<string>, current: boolean): MonthStar {
  const [y, m] = key.split('-').map(Number);
  const days = daysIn(y, m - 1);
  const goal = Math.ceil(days * STAR_SHARE);
  let n = 0;
  good.forEach(d => { if (d.startsWith(key)) n++; });
  return { key, label: `${MONTHS[m - 1]} ${y}`, good: n, days, goal, fill: Math.min(1, n / goal), earned: n >= goal, current };
}

/** Every month from the first one with any activity up to this month, oldest first. */
export function starMonths(s: AppState): MonthStar[] {
  const good = goodDays(s);
  const now = monthKey(today());
  const all = [...Object.keys(s.C), ...Object.keys(s.deedLog ?? {}), ...s.fasts, ...s.urges.map(u => urgeDay(u.t))].map(monthKey).filter(k => k <= now).sort();
  let [y, m] = (all[0] ?? now).split('-').map(Number);
  const out: MonthStar[] = [];
  for (let guard = 0; guard < 600; guard++) {
    const key = `${y}-${pad(m)}`;
    out.push(monthStar(key, good, key === now));
    if (key >= now) break;
    m++; if (m > 12) { m = 1; y++; }
  }
  return out;
}

export function starSummary(s: AppState) {
  const months = starMonths(s);
  const stars = months.filter(x => x.earned).length;
  const cur = months[months.length - 1];
  const moons = Math.floor(stars / STARS_PER_MOON);
  return { months, cur, stars, moons, towardMoon: stars % STARS_PER_MOON, goodToday: goodDays(s).has(today()) };
}

/** The title that goes with a number of moons: the more moons, the higher the standing. */
export function moonTitle(moons: number) {
  if (moons >= 5) return 'Shining moon';
  if (moons >= 3) return 'Full moon';
  if (moons >= 2) return 'Half moon';
  if (moons >= 1) return 'Crescent';
  return 'No moon yet';
}

/** How full to draw a star: a partly filled star always shows a visible bit of gold (the bottom of a star is only its tips). */
export const shownFill = (f: number) => (f <= 0 ? 0 : f >= 1 ? 1 : 0.3 + 0.7 * f);
/** The star drawing spans y 6 to 86.6 of its 100 box: height of gold for a shown fill (0 to 1), as a share of the box. */
export const goldHeight = (f: number) => (f <= 0 ? 0 : 0.134 + 0.806 * f);
