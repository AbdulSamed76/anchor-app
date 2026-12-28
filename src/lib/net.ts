// Is the phone online? Everything in Anchor works offline except the parts that need other people or the AI:
// messages, friends, counsellors, Ask AI and Sabr's AI replies. Those screens use this to explain themselves.
import { getNetworkStateAsync, useNetworkState } from 'expo-network';
import { ONLINE } from './auth';

/** True unless the phone is clearly offline (unknown counts as online, so a slow check never blocks anything). */
export function useNet() {
  const n = useNetworkState();
  return n.isConnected !== false && n.isInternetReachable !== false;
}

/** True when the app is connected to its server at all (Supabase keys are set). */
export const HAS_SERVER = ONLINE;

/** One-off check, for code outside React components. */
export async function isOffline() {
  try { const n = await getNetworkStateAsync(); return n.isConnected === false || n.isInternetReachable === false; } catch { return false; }
}

export const OFFLINE_NOTE = 'You’re offline. This part needs the internet. Everything else in Anchor (games, Qur’an, stories, deeds, check-ins) still works.';
