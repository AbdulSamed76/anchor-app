// Talking to Sabr the camel. Replies come from Claude through Anchor's own server function
// (supabase/functions/sabr), which keeps the AI key off the phone. Only the recent chat and the
// age group are sent: never the name, the email or the private content-type answer.
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './auth';
import { AgeBand } from './types';
import { isOffline } from './net';

export type ChatTurn = { role: 'user' | 'assistant'; content: string };
export type SabrResult = { ok: true; reply: string } | { ok: false; reply: string };

const OFFLINE = 'My thinking brain isn’t connected yet, so I can’t chat properly. While you wait: take three slow breaths with me, drink some water, and if an urge is strong, tap “I need help now”.';
const BUSY = 'I’m a bit slow right now, sorry. Try again in a moment. If the urge is strong, tap “I need help now” or go for a short walk.';
const SIGNIN = 'Please sign in to your Anchor account so I can chat with you.';

export async function askSabr(history: ChatTurn[], age: AgeBand): Promise<SabrResult> {
  const sb = supabase();
  if (!sb) return { ok: false, reply: OFFLINE };
  if (await isOffline()) return { ok: false, reply: 'I need the internet to chat, and your phone is offline right now. While you wait: three slow breaths with me, some water, and if an urge is strong, tap “I need help now” (it works offline).' };
  const { data, error } = await sb.functions.invoke<{ reply?: string; error?: string }>('sabr', {
    body: { messages: history.slice(-12), age },
  });
  if (error) {
    const status = error instanceof FunctionsHttpError ? (error.context as Response | undefined)?.status : undefined;
    if (status === 401) return { ok: false, reply: SIGNIN };
    if (status === 404) return { ok: false, reply: OFFLINE }; // the function hasn't been deployed yet
    return { ok: false, reply: BUSY };
  }
  return data?.reply ? { ok: true, reply: data.reply } : { ok: false, reply: BUSY };
}
