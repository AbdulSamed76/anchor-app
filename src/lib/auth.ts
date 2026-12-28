// Accounts: email + password, or Google, through Supabase.
// Until EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY are set (see README), the app runs in
// demo mode: one account per phone, stored on the phone with a salted password hash, and Google is disabled.
// Only the login lives in Supabase. Progress, reasons and the private content-type answer stay on the phone.
import 'react-native-url-polyfill/auto';
import * as Crypto from 'expo-crypto';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { kv } from './storage';
import { secure } from './secure';

WebBrowser.maybeCompleteAuthSession();

const SB_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const ONLINE = !!(SB_URL && KEY);

let sb: SupabaseClient | null = null;
export function supabase() {
  if (!ONLINE) return null;
  if (!sb) {
    sb = createClient(SB_URL!, KEY!, {
      auth: {
        storage: { getItem: kv.get, setItem: kv.set, removeItem: kv.remove },
        autoRefreshToken: true, persistSession: true, detectSessionInUrl: false, flowType: 'pkce',
      },
    });
  }
  return sb;
}

export type Account = { email: string; username: string };
export type AuthResult = { ok: true; account: Account; needsConfirm?: boolean } | { ok: false; error: string };

// ---------- demo (offline) accounts ----------
const DEMO_ACC = 'anchor.demo.account';
const DEMO_HASH = 'anchor.demo.hash';
const DEMO_SALT = 'anchor.demo.salt';
const DEMO_SESSION = 'anchor.demo.session';
const toHex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0')).join('');
const hash = (salt: string, pw: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${pw}`);

export function validEmail(e: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim()); }
export function passwordProblem(pw: string) {
  if (pw.length < 8) return 'Use at least 8 characters for your password.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Use letters and at least one number.';
  return null;
}

// The last signed-in account, so a person who is signed in stays signed in with no internet
// (an expired token can't be refreshed offline; it refreshes the next time the phone is online).
const LAST_ACC = 'anchor.online.account';
export async function rememberAccount(a: Account | null) {
  if (a) await kv.set(LAST_ACC, JSON.stringify(a)); else await kv.remove(LAST_ACC);
}

export async function currentAccount(): Promise<Account | null> {
  const s = supabase();
  if (s) {
    const cached = await kv.get(LAST_ACC);
    try {
      // Offline, Supabase keeps retrying a token refresh for up to ~30 s. Never make start-up wait for that.
      const timeout = new Promise<'slow'>(res => setTimeout(() => res('slow'), 2500));
      const got = await Promise.race([s.auth.getSession(), timeout]);
      if (got === 'slow') return cached ? JSON.parse(cached) : null;
      const { data, error } = got;
      const u = data.session?.user;
      if (u) {
        const a = { email: u.email ?? '', username: (u.user_metadata?.username as string) ?? (u.email ?? '').split('@')[0] };
        await rememberAccount(a);
        return a;
      }
      if (error && cached) return JSON.parse(cached);   // offline: the token could not be refreshed
      return null;
    } catch {
      return cached ? JSON.parse(cached) : null;
    }
  }
  if ((await kv.get(DEMO_SESSION)) !== '1') return null;
  const raw = await kv.get(DEMO_ACC);
  return raw ? JSON.parse(raw) : null;
}

/** Demo mode: the account saved on this phone (whether or not it is logged in), to help someone who forgot it. */
export async function demoAccount(): Promise<Account | null> {
  if (ONLINE) return null;
  const raw = await kv.get(DEMO_ACC);
  return raw ? JSON.parse(raw) : null;
}

/** "a•••@gmail.com": enough to recognise your own email without showing it in full. */
export function maskEmail(e: string) {
  const [u, d] = e.split('@');
  return d ? `${u.slice(0, 1)}${'•'.repeat(Math.max(2, Math.min(6, u.length - 1)))}@${d}` : e;
}

/** Demo mode: set a new password for the account on this phone and log in. There is no email check in demo mode:
 *  the account and its progress only exist on this phone, so whoever holds the unlocked phone can already reach them. */
export async function demoSetPassword(password: string): Promise<AuthResult> {
  const acc = await demoAccount();
  if (!acc) return { ok: false, error: 'No account on this phone yet. Sign up first.' };
  const salt = toHex(Crypto.getRandomBytes(16));
  await secure.set(DEMO_SALT, salt);
  await secure.set(DEMO_HASH, await hash(salt, password));
  await kv.set(DEMO_SESSION, '1');
  return { ok: true, account: acc };
}

export const PHONE_HAS_ACCOUNT = 'phone-has-account';

/** In demo mode a phone holds one login. `replace` swaps it for the new one; progress is kept on the phone by email,
 *  so signing up again later with the old email brings the old progress back. */
export async function signUp(email: string, password: string, username: string, replace = false): Promise<AuthResult> {
  const s = supabase();
  if (s) {
    const { data, error } = await s.auth.signUp({ email: email.trim(), password, options: { data: { username } } });
    if (error) return { ok: false, error: friendly(error.message) };
    const account = { email: email.trim(), username };
    if (data.session) await rememberAccount(account);
    return { ok: true, account, needsConfirm: !data.session };
  }
  const existing = await kv.get(DEMO_ACC);
  if (existing && !replace) return { ok: false, error: PHONE_HAS_ACCOUNT };
  const salt = toHex(Crypto.getRandomBytes(16));
  await secure.set(DEMO_SALT, salt);
  await secure.set(DEMO_HASH, await hash(salt, password));
  const account = { email: email.trim().toLowerCase(), username };
  await kv.set(DEMO_ACC, JSON.stringify(account));
  await kv.set(DEMO_SESSION, '1');
  return { ok: true, account };
}

export async function signIn(identifier: string, password: string): Promise<AuthResult> {
  const id = identifier.trim();
  const s = supabase();
  if (s) {
    if (!validEmail(id)) return { ok: false, error: 'Please log in with the email you signed up with.' };
    const { data, error } = await s.auth.signInWithPassword({ email: id, password });
    if (error || !data.user) return { ok: false, error: friendly(error?.message ?? '') };
    const account = { email: data.user.email ?? id, username: (data.user.user_metadata?.username as string) ?? id.split('@')[0] };
    await rememberAccount(account);
    return { ok: true, account };
  }
  const raw = await kv.get(DEMO_ACC);
  if (!raw) return { ok: false, error: 'No account on this phone yet. Sign up first.' };
  const acc: Account = JSON.parse(raw);
  const match = id.toLowerCase() === acc.email || id.toLowerCase() === acc.username.toLowerCase();
  const salt = await secure.get(DEMO_SALT); const stored = await secure.get(DEMO_HASH);
  if (!match || !salt || !stored || (await hash(salt, password)) !== stored) return { ok: false, error: 'That username or email and password don’t match.' };
  await kv.set(DEMO_SESSION, '1');
  return { ok: true, account: acc };
}

export async function signInWithGoogle(): Promise<AuthResult> {
  const s = supabase();
  if (!s) return { ok: false, error: 'Google sign-in works once the app is connected to Supabase. For now, use email and password.' };
  const redirectTo = Linking.createURL('auth-callback');
  const { data, error } = await s.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
  if (error || !data.url) return { ok: false, error: friendly(error?.message ?? 'Could not open Google.') };
  const res = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (res.type !== 'success') return { ok: false, error: 'Google sign-in was cancelled.' };
  const code = new URL(res.url).searchParams.get('code');
  if (!code) return { ok: false, error: 'Google did not return a sign-in code. Please try again.' };
  const ex = await s.auth.exchangeCodeForSession(code);
  if (ex.error || !ex.data.user) return { ok: false, error: friendly(ex.error?.message ?? '') };
  const u = ex.data.user;
  const account = { email: u.email ?? '', username: (u.user_metadata?.username as string) ?? (u.email ?? '').split('@')[0] };
  await rememberAccount(account);
  return { ok: true, account };
}

export async function resetPassword(email: string): Promise<string> {
  const s = supabase();
  if (!s) return 'In demo mode, tap “Forgot password?” to set a new password on this phone.';
  const { error } = await s.auth.resetPasswordForEmail(email.trim());
  return error ? friendly(error.message) : 'If that email has an account, a reset link is on its way.';
}

/** Online "forgot password", step 1: email a link that opens the app on the "choose a new password" screen.
 *  (Free Supabase projects can't change the email text, so the email holds a link, not a code.) */
export async function sendResetLink(email: string): Promise<string | null> {
  const s = supabase();
  if (!s) return 'Password reset works when the app is connected to its server.';
  const { error } = await s.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: Linking.createURL('reset-password') });
  if (!error) return null;
  if (/rate|limit|seconds/i.test(error.message)) return 'Too many reset emails asked for. Please wait a while and try again.';
  return friendly(error.message);
}

/** Step 2: the link opened the app with a one-time code. Turn it into a short reset session. */
export async function openResetLink(code: string): Promise<string | null> {
  const s = supabase();
  if (!s) return 'Password reset works when the app is connected to its server.';
  const { error } = await s.auth.exchangeCodeForSession(code);
  if (!error) return null;
  if (/verifier|code/i.test(error.message)) return 'This link only works on the phone where you tapped “Forgot password?”, and only once. Ask for a new email on this phone.';
  return friendly(error.message);
}

/** Step 3: save the new password and log in. */
export async function setNewPassword(password: string): Promise<AuthResult> {
  const s = supabase();
  if (!s) return { ok: false, error: 'Password reset works when the app is connected to its server.' };
  const { data, error } = await s.auth.updateUser({ password });
  if (error || !data.user) return { ok: false, error: /different from the old/i.test(error?.message ?? '') ? 'Choose a password different from your old one.' : friendly(error?.message ?? '') };
  const account = { email: data.user.email ?? '', username: (data.user.user_metadata?.username as string) ?? (data.user.email ?? '').split('@')[0] };
  await rememberAccount(account);
  return { ok: true, account };
}

export async function changePassword(current: string, next: string): Promise<string | null> {
  const s = supabase();
  if (s) { const { error } = await s.auth.updateUser({ password: next }); return error ? friendly(error.message) : null; }
  const salt = await secure.get(DEMO_SALT); const stored = await secure.get(DEMO_HASH);
  if (!salt || (await hash(salt, current)) !== stored) return 'Your current password is not right.';
  const ns = toHex(Crypto.getRandomBytes(16));
  await secure.set(DEMO_SALT, ns); await secure.set(DEMO_HASH, await hash(ns, next));
  return null;
}

export async function signOut() {
  const s = supabase();
  if (s) { await rememberAccount(null); try { await s.auth.signOut({ scope: 'local' }); } catch { /* offline: the local session is still cleared */ } }
  await kv.set(DEMO_SESSION, '0');
}

/** Deletes the login, friend profile and messages from the server (online only). Returns an error message or null. */
export async function deleteServerAccount(): Promise<string | null> {
  const s = supabase();
  if (!s) return null;
  const { error } = await s.functions.invoke('delete-account', { body: {} });
  return error ? 'Could not reach the server to delete your online account. Check your internet and try again.' : null;
}

export async function deleteLocalAccount() {
  await signOut();
  await kv.remove(DEMO_ACC); await kv.remove(DEMO_SESSION);
  await secure.remove(DEMO_HASH); await secure.remove(DEMO_SALT);
}

function friendly(m: string) {
  if (/invalid login/i.test(m)) return 'That email and password don’t match.';
  if (/already registered|already been registered/i.test(m)) return 'That email already has an account. Log in instead.';
  if (/network|fetch/i.test(m)) return 'No internet connection. Check your data or Wi-Fi and try again.';
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first. Check your inbox for the link.';
  return m || 'Something went wrong. Please try again.';
}
