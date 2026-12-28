import { AppState } from './types';
import { addDays, daysBetween, today, ymd } from './date';

/** Consecutive clean check-ins ending today (or yesterday if today is not checked in yet). */
export function streak(s: AppState) {
  let d = s.C[today()] ? new Date() : addDays(new Date(), -1);
  let n = 0;
  while (s.C[ymd(d)] === 'clean') { n++; d = addDays(d, -1); }
  return n;
}
export const totalClean = (s: AppState) => Object.values(s.C).filter(v => v === 'clean').length;
export const slips30 = (s: AppState) => Object.entries(s.C).filter(([k, v]) => v === 'slip' && daysBetween(k, today()) < 30).length;
export const resisted = (s: AppState) => s.urges.filter(u => u.won).length;
export const isMinor = (s: AppState) => s.profile.age !== '18+';
export const isKid = (s: AppState) => s.profile.age === 'under13';
export const wantsSSA = (s: AppState) => s.profile.ctype === 'same' || s.profile.ctype === 'both';
