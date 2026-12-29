// Anchor's online community: friend profiles, friend requests, messages and counsellors in Supabase.
// The server enforces the privacy rules (see supabase/migrations): brothers only see brothers, sisters only see
// sisters, and messages only go between friends or to a verified counsellor. The only things put online are
// the friend name, gender, age group, streak and "checked in today". Nothing else leaves the phone.
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './auth';
import { AppState } from './types';
import { streak } from './logic';
import { today } from './date';

export type CloudPerson = {
  id: string; name: string; g: 'b' | 's'; streak: number; checkedIn: boolean; note: string;
  counsellor?: boolean; title?: string; online?: boolean;
};
export type CloudMsg = { id: number; me: boolean; t: string; at: string };
export type ChatRow = { peer: CloudPerson; last: string; me: boolean; at: string; unread: number };

type Row = { id: string; friend_name: string | null; g: 'b' | 's'; streak: number; checked_in: string | null; role: string; counsellor_title: string | null; last_seen: string };
const COLS = 'id, friend_name, g, streak, checked_in, role, counsellor_title, last_seen';

const toPerson = (r: Row): CloudPerson => {
  const name = r.friend_name ?? 'New member';
  const online = Date.now() - new Date(r.last_seen).getTime() < 5 * 60e3;
  if (r.role === 'counsellor') return { id: r.id, name, g: r.g, streak: 0, checkedIn: false, note: r.counsellor_title ?? 'Counsellor', counsellor: true, title: r.counsellor_title ?? 'Counsellor', online };
  return {
    id: r.id, name, g: r.g, streak: r.streak, checkedIn: r.checked_in === today(), online,
    note: r.streak >= 2 ? `${r.streak}-day streak` : 'Just starting out',
  };
};

function sb() {
  const s = supabase();
  if (!s) throw new Error('No server');
  return s;
}

export async function myId(): Promise<string | null> {
  const { data } = await sb().auth.getSession();
  return data.session?.user.id ?? null;
}

/** Puts this person's small public profile online (or refreshes it). Safe to call often. */
export async function syncProfile(s: AppState): Promise<void> {
  const id = await myId();
  if (!id) return;
  const fields = {
    age: s.profile.age,
    streak: streak(s),
    checked_in: s.C[today()] === 'clean' ? today() : null,
    last_seen: new Date().toISOString(),
  };
  const { data } = await sb().from('profiles').select('id, friend_name').eq('id', id).maybeSingle();
  if (!data) {
    const name = s.profile.friendName && /^[A-Za-z0-9_.]{3,20}$/.test(s.profile.friendName) ? s.profile.friendName : null;
    const { error } = await sb().from('profiles').insert({ id, g: s.profile.g, friend_name: name, ...fields });
    if (error && name) await sb().from('profiles').insert({ id, g: s.profile.g, ...fields }); // name taken: add without it
    return;
  }
  await sb().from('profiles').update(fields).eq('id', id);
}

/** Saves the name friends see. Returns an error message, or null when saved. */
export async function setFriendName(name: string): Promise<string | null> {
  const id = await myId();
  if (!id) return 'Please sign in again.';
  const { error } = await sb().from('profiles').update({ friend_name: name }).eq('id', id);
  if (!error) return null;
  if (error.code === '23505') return 'Someone already uses that name. Try another.';
  return 'Could not save. Check your internet and try again.';
}

export type Community = { me: string; friends: CloudPerson[]; requests: CloudPerson[]; sent: string[]; friendName: string | null };

export async function loadCommunity(): Promise<Community | null> {
  const me = await myId();
  if (!me) return null;
  const [{ data: rows }, { data: mine }] = await Promise.all([
    sb().from('friendships').select('a, b, status'),
    sb().from('profiles').select('friend_name').eq('id', me).maybeSingle(),
  ]);
  const list = rows ?? [];
  const other = (r: { a: string; b: string }) => (r.a === me ? r.b : r.a);
  const ids = Array.from(new Set(list.map(other)));
  const people = ids.length ? ((await sb().from('profiles').select(COLS).in('id', ids)).data as Row[] | null) ?? [] : [];
  const byId = new Map(people.map(r => [r.id, toPerson(r)]));
  const pick = (f: (r: { a: string; b: string; status: string }) => boolean) =>
    list.filter(f).map(r => byId.get(other(r))).filter((p): p is CloudPerson => !!p);
  return {
    me,
    friends: pick(r => r.status === 'accepted'),
    requests: pick(r => r.status === 'pending' && r.b === me),
    sent: list.filter(r => r.status === 'pending' && r.a === me).map(r => r.b),
    friendName: (mine as { friend_name: string | null } | null)?.friend_name ?? null,
  };
}

/** People of the same gender to add (the server hides everyone else). */
export async function findPeople(q = ''): Promise<CloudPerson[]> {
  const me = await myId();
  let query = sb().from('profiles').select(COLS).eq('role', 'user').not('friend_name', 'is', null).neq('id', me ?? '')
    .order('last_seen', { ascending: false }).limit(40);
  if (q.trim()) query = query.ilike('friend_name', `%${q.trim().replace(/[\\%_]/g, m => '\\' + m)}%`);
  const { data } = await query;
  return ((data as Row[] | null) ?? []).map(toPerson);
}

export async function counsellors(): Promise<CloudPerson[]> {
  const { data } = await sb().from('profiles').select(COLS).eq('role', 'counsellor').order('last_seen', { ascending: false });
  return ((data as Row[] | null) ?? []).map(toPerson);
}

export async function person(id: string): Promise<CloudPerson | null> {
  const { data } = await sb().from('profiles').select(COLS).eq('id', id).maybeSingle();
  return data ? toPerson(data as Row) : null;
}

export async function addFriend(id: string): Promise<string | null> {
  const me = await myId();
  if (!me) return 'Please sign in again.';
  // If they already asked me, accept instead.
  const { data: theirs } = await sb().from('friendships').select('a').eq('a', id).eq('b', me).maybeSingle();
  if (theirs) {
    const { error } = await sb().from('friendships').update({ status: 'accepted' }).eq('a', id).eq('b', me);
    return error ? 'Could not add. Try again.' : null;
  }
  const { error } = await sb().from('friendships').insert({ a: me, b: id });
  if (!error || error.code === '23505') return null;
  return 'Could not send the request. Set your friend name first, and check your internet.';
}

export async function removeFriend(id: string): Promise<void> {
  const me = await myId();
  if (!me) return;
  await sb().from('friendships').delete().or(`and(a.eq.${me},b.eq.${id}),and(a.eq.${id},b.eq.${me})`);
}

export async function chatList(): Promise<ChatRow[]> {
  const { data } = await sb().rpc('my_chats');
  const rows = (data as { peer: string; body: string; created_at: string; mine: boolean; unread: number }[] | null) ?? [];
  if (!rows.length) return [];
  const { data: ps } = await sb().from('profiles').select(COLS).in('id', rows.map(r => r.peer));
  const byId = new Map(((ps as Row[] | null) ?? []).map(r => [r.id, toPerson(r)]));
  return rows
    .filter(r => byId.has(r.peer))
    .map(r => ({ peer: byId.get(r.peer)!, last: r.body, me: r.mine, at: r.created_at, unread: r.unread }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

export async function loadMessages(peer: string): Promise<CloudMsg[]> {
  const me = await myId();
  if (!me) return [];
  const { data } = await sb().from('messages').select('id, sender, body, created_at')
    .or(`and(sender.eq.${me},receiver.eq.${peer}),and(sender.eq.${peer},receiver.eq.${me})`)
    .order('created_at', { ascending: false }).limit(200);
  await sb().from('messages').update({ read_at: new Date().toISOString() }).eq('sender', peer).eq('receiver', me).is('read_at', null);
  return ((data as { id: number; sender: string; body: string; created_at: string }[] | null) ?? [])
    .reverse().map(m => ({ id: m.id, me: m.sender === me, t: m.body, at: m.created_at }));
}

export async function sendMessage(peer: string, body: string): Promise<string | null> {
  const me = await myId();
  if (!me) return 'Please sign in again.';
  const { error } = await sb().from('messages').insert({ sender: me, receiver: peer, body: body.slice(0, 2000) });
  return error ? 'Not sent. You can only message friends who added you back, or a counsellor.' : null;
}

export async function report(id: string, reason: string): Promise<void> {
  await sb().from('reports').insert({ reported: id, reason: reason.slice(0, 500) });
}

/** Calls `fn` when a message arrives for me or a friendship changes. Returns an unsubscribe function. */
export function listen(me: string, fn: () => void): () => void {
  const ch: RealtimeChannel = sb().channel(`me-${me}-${Math.random().toString(36).slice(2, 8)}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver=eq.${me}` }, fn)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships', filter: `b=eq.${me}` }, fn)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships', filter: `a=eq.${me}` }, fn)
    .subscribe();
  return () => { sb().removeChannel(ch); };
}

// ---------- Becoming a counsellor ----------
// An application goes to the Anchor team (table counsellor_applications). Only the applicant and the team can read it.
// The team approves in the dashboard; the app never makes anyone a counsellor by itself.

export type CounsellorKind = 'islamic' | 'mental_health' | 'both';
export type CounsellorForm = {
  full_name: string; phone: string; email: string; city: string; kind: CounsellorKind;
  qualification: string; experience: string; languages: string; hours: string; reference: string; agreed: boolean;
};
export type CounsellorApplication = CounsellorForm & { id: number; status: 'pending' | 'approved' | 'declined'; created_at: string };

const APP_COLS = 'id, full_name, phone, email, city, kind, qualification, experience, languages, hours, reference, agreed, status, created_at';

/** This person's application, or null if they haven't applied. */
export async function myApplication(): Promise<CounsellorApplication | null> {
  const id = await myId();
  if (!id) return null;
  const { data } = await sb().from('counsellor_applications').select(APP_COLS).eq('user_id', id).maybeSingle();
  return (data as CounsellorApplication | null) ?? null;
}

/** Sends the application, or corrects it while it is still waiting. Returns an error message, or null when it went through. */
export async function sendApplication(form: CounsellorForm, g: 'b' | 's', existing: boolean): Promise<string | null> {
  const id = await myId();
  if (!id) return 'Please sign in again, then try once more.';
  const { error } = existing
    ? await sb().from('counsellor_applications').update({ ...form, updated_at: new Date().toISOString() }).eq('user_id', id)
    : await sb().from('counsellor_applications').insert({ ...form, g });
  return error ? 'It didn’t send. Check your internet and try again.' : null;
}

/** Withdraws the application. */
export async function withdrawApplication(): Promise<void> {
  const id = await myId();
  if (id) await sb().from('counsellor_applications').delete().eq('user_id', id);
}
