// Friends, requests, chats and counsellors for the Messages tab, Find friends and Counsellors.
// With a server (Supabase keys set) everything is real and live; without one, the sample people in
// src/data/community.ts are used so the screens can still be tried. Friends are matched by gender only.
import { useCallback, useEffect, useState } from 'react';
import { useAppState } from './store';
import { ONLINE } from './auth';
import { useNet } from './net';
import * as cloud from './cloud';
import { CHATS, COUNSELLORS, DEFAULT_FRIENDS, PEOPLE, REQUESTS } from '../data/community';

export type Friend = cloud.CloudPerson;
export type ChatItem = { id: string; name: string; counsellor: boolean; last: string; me: boolean; unread: number; at?: string };

type Live = { me: string; friends: Friend[]; requests: Friend[]; sent: string[]; chats: ChatItem[]; counsellors: Friend[]; people: Friend[]; friendName: string | null };

export function useFriends() {
  const { s, update } = useAppState();
  const net = useNet();
  const [live, setLive] = useState<Live | null>(null);
  const [loading, setLoading] = useState(ONLINE);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick(t => t + 1), []);

  useEffect(() => {
    if (!ONLINE || !net) return;
    let gone = false;
    (async () => {
      try {
        await cloud.syncProfile(s);
        const [com, chats, couns, people] = await Promise.all([cloud.loadCommunity(), cloud.chatList(), cloud.counsellors(), cloud.findPeople()]);
        if (gone || !com) return;
        setLive({
          me: com.me, friends: com.friends, requests: com.requests, sent: com.sent, friendName: com.friendName, counsellors: couns, people,
          chats: chats.map(c => ({ id: c.peer.id, name: c.peer.name, counsellor: !!c.peer.counsellor, last: c.last, me: c.me, unread: c.unread, at: c.at })),
        });
        setError('');
        if (com.friendName && com.friendName !== s.profile.friendName) update(x => { x.profile.friendName = com.friendName ?? undefined; });
      } catch {
        if (!gone) setError('Could not reach Anchor’s server. Pull down or come back in a moment.');
      } finally {
        if (!gone) setLoading(false);
      }
    })();
    return () => { gone = true; };
    // s is read once per load; reloading on every progress change would be wasteful.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [net, tick]);

  // Live updates: new messages and friend requests.
  const me = live?.me;
  useEffect(() => {
    if (!ONLINE || !net || !me) return;
    return cloud.listen(me, reload);
  }, [net, me, reload]);

  if (ONLINE) {
    const add = async (id: string) => { const e = await cloud.addFriend(id); if (e) setError(e); reload(); };
    const remove = async (id: string) => { await cloud.removeFriend(id); reload(); };
    const saveName = async (n: string) => {
      const e = await cloud.setFriendName(n);
      if (!e) { update(x => { x.profile.friendName = n; }); reload(); }
      return e;
    };
    const friends = live?.friends ?? [];
    const ids = friends.map(f => f.id);
    return {
      live: true as const, net, loading: loading && !live, error, reload,
      friends, requests: live?.requests ?? [], sent: live?.sent ?? [], ids,
      mine: live?.people ?? [], chats: live?.chats ?? [], counsellors: live?.counsellors ?? [],
      friendName: live?.friendName ?? s.profile.friendName ?? null,
      add, remove, saveName, search: cloud.findPeople,
    };
  }

  // Demo mode: sample people on the phone.
  const mine = PEOPLE.filter(p => p.g === s.profile.g);
  const ids = s.friends ?? DEFAULT_FRIENDS;
  const friends = mine.filter(p => ids.includes(p.id));
  const requests = mine.filter(p => REQUESTS.includes(p.id) && !ids.includes(p.id));
  const add = async (id: string) => update(x => { x.friends = Array.from(new Set([...(x.friends ?? DEFAULT_FRIENDS), id])); });
  const remove = async (id: string) => update(x => { x.friends = (x.friends ?? DEFAULT_FRIENDS).filter(f => f !== id); });
  const saveName = async (n: string) => { update(x => { x.profile.friendName = n; }); return null; };
  const counsellors: Friend[] = COUNSELLORS.filter(c => c.g === s.profile.g)
    .map(c => ({ id: c.id, name: c.name, g: c.g, streak: 0, checkedIn: false, note: c.role, counsellor: true, title: c.role, online: c.online }));
  const chats: ChatItem[] = [...friends.map(p => ({ id: p.id, name: p.name, counsellor: false })), ...counsellors.map(c => ({ id: c.id, name: c.name, counsellor: true }))]
    .filter(r => CHATS[r.id])
    .map((r, i) => { const m = CHATS[r.id]; const l = m[m.length - 1]; return { ...r, last: l.t, me: l.me, unread: !l.me && i === 0 ? 1 : 0 }; });
  return {
    live: false as const, net, loading: false, error: '', reload,
    friends, requests, sent: [] as string[], ids, mine, chats, counsellors,
    friendName: s.profile.friendName ?? null,
    add, remove, saveName, search: async (q: string) => mine.filter(p => p.name.toLowerCase().includes(q.toLowerCase())),
  };
}
