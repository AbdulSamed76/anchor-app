// Problem reports: when something breaks (a game that can't start, a screen that crashes), the app sends a short
// note to Anchor's server so it can be fixed. Never the person's name, email, account id or progress: only where it
// happened, the error text, and the app and Android versions. The last few are also kept on the phone.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from './auth';
import { kv } from './storage';

const LOCAL = 'anchor.problems';
const PENDING = 'anchor.problems.pending'; // a crash saved on the phone, sent on the next start
const sent = new Set<string>();

function rowFor(place: string, e: unknown, extra = '') {
  const { message, detail } = describe(e);
  return {
    place: place.slice(0, 80), message,
    detail: `${extra ? extra + '\n' : ''}${detail}`.slice(0, 4000),
    app_version: String(Constants.expoConfig?.version ?? '?'),
    device: `${Platform.OS} ${Platform.Version}`.slice(0, 120),
  };
}

// While a game is open it registers a catcher here. A JavaScript error then shows the game's
// "couldn't start" message instead of closing the app (in a release build an uncaught error ends the
// app's JavaScript, which leaves a white screen and makes Back close the app).
let gameCatcher: ((e: unknown) => void) | null = null;
export function catchGameErrors(f: (e: unknown) => void) {
  gameCatcher = f;
  return () => { if (gameCatcher === f) gameCatcher = null; };
}

export function describe(e: unknown): { message: string; detail: string } {
  if (e instanceof Error) return { message: `${e.name}: ${e.message}`.slice(0, 2000), detail: (e.stack ?? '').slice(0, 4000) };
  return { message: String(e).slice(0, 2000), detail: '' };
}

export async function reportProblem(place: string, e: unknown, extra = '') {
  try {
    const row = rowFor(place, e, extra);
    const key = `${place}|${row.message}`;
    if (sent.has(key)) return;          // once per app run is enough
    sent.add(key);
    const old = JSON.parse((await kv.get(LOCAL)) ?? '[]') as unknown[];
    await kv.set(LOCAL, JSON.stringify([{ ...row, at: new Date().toISOString() }, ...old].slice(0, 5)));
    await supabase()?.from('problems').insert(row);
  } catch {
    // Reporting must never cause a second problem.
  }
}

/** Sends uncaught JavaScript errors too, then lets React Native handle them as usual. */
export function watchCrashes() {
  const g = globalThis as unknown as { ErrorUtils?: { getGlobalHandler: () => (e: unknown, fatal?: boolean) => void; setGlobalHandler: (h: (e: unknown, fatal?: boolean) => void) => void } };
  const eu = g.ErrorUtils;
  if (!eu) return;
  const prev = eu.getGlobalHandler();
  eu.setGlobalHandler((e, fatal) => {
    const catcher = gameCatcher;
    if (catcher) {
      gameCatcher = null;
      try { catcher(e); return; } catch { /* fall through to the normal handling */ }
    }
    // Save it on the phone at once: the app may close before a network request can finish.
    if (fatal) { try { kv.setSync(PENDING, JSON.stringify(rowFor('crash', e))); } catch { /* storage unavailable */ } }
    reportProblem(fatal ? 'crash' : 'error', e);
    prev(e, fatal);
  });
  // A crash saved last time: send it now.
  setTimeout(() => {
    try {
      const saved = kv.getSync(PENDING);
      if (!saved) return;
      kv.removeSync(PENDING);
      supabase()?.from('problems').insert(JSON.parse(saved)).then(() => {}, () => {});
    } catch { /* nothing to send */ }
  }, 5000);
}
