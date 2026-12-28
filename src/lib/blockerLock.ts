// The blocker's turn-off wait.
// Asking to turn protection off starts a wait that can't be skipped: 1 hour the first time,
// then 30 minutes longer each time after (1 h 30, 2 h, ...), up to 3 hours. During the wait
// protection stays on and Anchor suggests things to do. When the wait ends there are
// 15 minutes to confirm; after that protection simply stays on.
import { AppState } from './types';

const MIN = 60_000;
export const CONFIRM_WINDOW = 15 * MIN;

export type BlockerLock = NonNullable<AppState['blocker']>;

export function waitFor(offCount: number) {
  return Math.min(60 + 30 * offCount, 180) * MIN;
}

export type LockPhase =
  | { kind: 'locked'; nextWait: number }
  | { kind: 'waiting'; left: number; total: number }
  | { kind: 'ready'; left: number };

export function lockPhase(b: BlockerLock | undefined, now: number): LockPhase {
  const offCount = b?.offCount ?? 0;
  if (b?.waitStart && b.waitMs) {
    const end = b.waitStart + b.waitMs;
    if (now < end) return { kind: 'waiting', left: end - now, total: b.waitMs };
    if (now < end + CONFIRM_WINDOW) return { kind: 'ready', left: end + CONFIRM_WINDOW - now };
  }
  return { kind: 'locked', nextWait: waitFor(offCount) };
}

export function fmtDuration(ms: number) {
  const totalMin = Math.max(0, Math.ceil(ms / MIN));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h && m) return `${h} h ${m} min`;
  if (h) return h === 1 ? '1 hour' : `${h} hours`;
  return `${m} min`;
}

export function fmtClock(ms: number) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(sec).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}
