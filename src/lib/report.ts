// Problem reports: when something breaks (a game that can't start, a screen that crashes), the app sends a short
// note to Anchor's server so it can be fixed. Never the person's name, email, account id or progress: only where it
// happened, the error text, and the app and Android versions. The last few are also kept on the phone.
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { supabase } from './auth';
import { kv } from './storage';

const LOCAL = 'anchor.problems';
const sent = new Set<string>();

export function describe(e: unknown): { message: string; detail: string } {
  if (e instanceof Error) return { message: `${e.name}: ${e.message}`.slice(0, 2000), detail: (e.stack ?? '').slice(0, 4000) };
  return { message: String(e).slice(0, 2000), detail: '' };
}

export async function reportProblem(place: string, e: unknown, extra = '') {
  try {
    const { message, detail } = describe(e);
    const key = `${place}|${message}`;
    if (sent.has(key)) return;          // once per app run is enough
    sent.add(key);
    const row = {
      place: place.slice(0, 80), message,
      detail: `${extra ? extra + '\n' : ''}${detail}`.slice(0, 4000),
      app_version: String(Constants.expoConfig?.version ?? '?'),
      device: `${Platform.OS} ${Platform.Version}`.slice(0, 120),
    };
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
    reportProblem(fatal ? 'crash' : 'error', e);
    prev(e, fatal);
  });
}
