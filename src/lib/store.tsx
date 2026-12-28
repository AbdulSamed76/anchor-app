import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { kv } from './storage';
import * as auth from './auth';
import { AppState, Profile } from './types';

// Progress and the profile answers are stored on this phone only, per account email.
const stateKey = (email: string) => `anchor.state.v2.${email.toLowerCase()}`;

type Ctx = {
  ready: boolean;
  account: auth.Account | null;   // signed-in login (email + username)
  state: AppState | null;         // null = signed in but "About you" not finished yet
  loggedIn: boolean;
  setAccount: (a: auth.Account | null) => Promise<void>;
  createProfile: (p: Omit<Profile, 'user'>) => Promise<void>;
  logout: () => Promise<void>;
  update: (fn: (draft: AppState) => void) => void;
  wipe: () => Promise<void>;
};

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAcc] = useState<auth.Account | null>(null);
  const [state, setState] = useState<AppState | null>(null);

  const loadFor = useCallback(async (a: auth.Account | null) => {
    setAcc(a);
    if (!a) { setState(null); return; }
    const raw = await kv.get(stateKey(a.email));
    setState(raw ? JSON.parse(raw) : null);
  }, []);

  useEffect(() => {
    (async () => {
      try { await loadFor(await auth.currentAccount()); } finally { setReady(true); }
    })();
  }, [loadFor]);

  const update = useCallback((fn: (d: AppState) => void) => {
    setState(prev => {
      if (!prev || !account) return prev;
      const next: AppState = JSON.parse(JSON.stringify(prev));
      fn(next);
      kv.set(stateKey(account.email), JSON.stringify(next));
      return next;
    });
  }, [account]);

  const createProfile = useCallback(async (p: Omit<Profile, 'user'>) => {
    if (!account) return;
    const s: AppState = { v: 1, profile: { ...p, user: account.username }, C: {}, urges: [], deeds: [], fasts: [], moods: [], best: 0, prefs: { theme: 'light', large: false } };
    await kv.set(stateKey(account.email), JSON.stringify(s));
    setState(s);
  }, [account]);

  const logout = useCallback(async () => { await auth.signOut(); setAcc(null); setState(null); }, []);

  const wipe = useCallback(async () => {
    if (account) await kv.remove(stateKey(account.email));
    await auth.deleteLocalAccount();
    setAcc(null); setState(null);
  }, [account]);

  const value = useMemo(() => ({ ready, account, state, loggedIn: !!account, setAccount: loadFor, createProfile, logout, update, wipe }),
    [ready, account, state, loadFor, createProfile, logout, update, wipe]);
  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp must be used inside AppProvider');
  return c;
}
/** For screens behind the login gate, where state is guaranteed. */
export function useAppState() {
  const c = useApp();
  return { ...c, s: c.state as AppState };
}
