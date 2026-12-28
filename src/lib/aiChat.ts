// Anchor's "Ask AI" chat. Replies come from ChatGPT (OpenAI) through Anchor's own server function
// (supabase/functions/chat), which keeps the AI key off the phone. Only the recent chat and the age
// group are sent: never the name, the email or the private content-type answer.
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './auth';
import { AgeBand } from './types';
import type { ChatTurn } from './sabr';
import { isOffline } from './net';

export type AiResult = { ok: boolean; reply: string };

const OFFLINE = 'The AI chat isn’t connected yet. It starts working once Anchor’s server is set up. Until then, try “I need help now” or talk to a counsellor.';
const BUSY = 'The AI is busy right now. Please try again in a moment.';
const SIGNIN = 'Please sign in to your Anchor account to use the AI chat.';

export async function askAi(history: ChatTurn[], age: AgeBand): Promise<AiResult> {
  const sb = supabase();
  if (!sb) return { ok: false, reply: OFFLINE };
  if (await isOffline()) return { ok: false, reply: 'You’re offline. Ask AI needs the internet. Everything else in Anchor, including “I need help now”, works without it.' };
  const { data, error } = await sb.functions.invoke<{ reply?: string; error?: string }>('chat', {
    body: { messages: history.slice(-16), age },
  });
  if (error) {
    const status = error instanceof FunctionsHttpError ? (error.context as Response | undefined)?.status : undefined;
    if (status === 401) return { ok: false, reply: SIGNIN };
    if (status === 404) return { ok: false, reply: OFFLINE };
    if (status === 500) return { ok: false, reply: OFFLINE };
    return { ok: false, reply: BUSY };
  }
  return data?.reply ? { ok: true, reply: data.reply } : { ok: false, reply: BUSY };
}
