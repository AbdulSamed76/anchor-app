// Keeps the small online friend profile (streak, checked in today, last seen) fresh when the phone is online.
// Does nothing in demo mode or offline; everything else in the app never waits for the internet.
import { useEffect } from 'react';
import { ONLINE } from '../lib/auth';
import { useNet } from '../lib/net';
import { useAppState } from '../lib/store';
import { syncProfile } from '../lib/cloud';
import { streak } from '../lib/logic';
import { today } from '../lib/date';

export function CloudSync() {
  const { s } = useAppState();
  const net = useNet();
  const key = `${streak(s)}|${s.C[today()] ?? ''}|${s.profile.age}`;
  useEffect(() => {
    if (!ONLINE || !net) return;
    const t = setTimeout(() => { syncProfile(s).catch(() => {}); }, 1500);
    return () => clearTimeout(t);
    // Only resync when what friends can see changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net, key]);
  return null;
}
