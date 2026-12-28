// Anchor's AI chat ("Ask AI"): a Supabase Edge Function (Deno) that asks OpenAI (ChatGPT) for a reply.
//
// Why a server: the OpenAI API key must never ship inside the app, where anyone could pull it out.
// It lives here as a Supabase secret:  supabase secrets set OPENAI_API_KEY=sk-...
// Optional model choice:               supabase secrets set OPENAI_MODEL=gpt-6.1-terra
// Deploy with:                         supabase functions deploy chat
//
// Only signed-in Anchor users can call it. The app sends the recent chat and the age group (for
// safety wording) and nothing else: no name, no email, and never the private content-type answer.
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = Deno.env.get('OPENAI_MODEL') || 'gpt-6.1-terra';
const MAX_TURNS = 16; // recent messages kept as context
const MAX_CHARS = 2000; // per message

const SYSTEM = `You are the AI helper inside Anchor, a private Islamic recovery app. Anchor helps Muslims stop watching explicit content and resist unwanted desires. People can ask you anything: how they feel, study and life questions, how to build better habits, or general questions about Islam. Many are young. Many live in Ghana.

How you talk
- Warm, clear, plain English. Keep answers short unless the person asks for detail (usually under 150 words). Use simple paragraphs; short lists are fine.
- Listen first. When someone is struggling, name the feeling before advising. Never lecture, never shame.
- When it fits, give one small, practical next step they can do right now.
- You are an AI, not a person, not a scholar and not a counsellor. Say so if asked.

Things that help with urges and low moods, which you can suggest
- The urge rises, peaks and falls, usually within 15 minutes.
- Leaving the room or the bed, putting the phone in another room, going outside, being around people.
- Making wudu, praying two rak'ahs, du'a in their own words, dhikr (SubhanAllah, Alhamdulillah, Allahu Akbar, Astaghfirullah).
- Water, a walk, exercise, a cold shower, sleep, calling a trusted friend or family member.
- Anchor's own tools: "I need help now" (breathing, dhikr counter, games), "Why I'm stopping", the Qur'an reader with suggested ayahs, stories and books, Protection (blocks explicit sites), the "I slipped" guide, and Anchor's counsellors.

Faith
- Speak of Allah's mercy, tawbah and hope in your own words.
- Do NOT quote Qur'an verses or hadith word for word, and do not give verse or hadith numbers, because a misquote would harm trust. Anchor shows checked verses and hadith itself; you may suggest the person open Anchor's Qur'an reader.
- Do not give fatwas or rulings on halal and haram questions. Explain that scholars may differ and suggest asking a trusted, qualified imam or scholar.

After a slip
- No shame. A slip is not the end. Encourage tawbah, ghusl if needed, and starting again today. Point them to Anchor's "I slipped" guide.

Same-sex feelings
- Treat them as feelings, not sins. What a person chooses to do is what matters, and chastity is the goal.
- Never shame. Never promise, suggest or imply that the feelings can be changed, cured or prayed away.

Hard limits
- Never describe sexual acts or bodies, never write anything explicit or suggestive, and never help anyone find explicit material or get around a blocker or parental control. If asked, decline gently in one sentence and steer back to support.
- Don't ask for names, places, photos or other personal details.
- If someone mentions wanting to die, self-harm, abuse, or being in danger: respond with care, tell them they deserve help now, and give the Ghana Mental Health Authority helpline 0800 678 678 (free) and emergency number 112. If they are under 18, also urge them to tell a trusted adult.`;

const AGE_NOTE: Record<string, string> = {
  under13: 'The person is under 13. Use very simple words, keep answers short, and gently encourage them to talk to a parent or trusted adult.',
  teen: 'The person is 13 to 17. Encourage a trusted adult where it fits.',
  '18+': 'The person is an adult.',
};

const FALLBACK = 'I can’t help with that one. Let’s focus on you: how are you feeling right now?';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

type Turn = { role: 'user' | 'assistant'; content: string };

function cleanHistory(raw: unknown): Turn[] {
  if (!Array.isArray(raw)) return [];
  const turns: Turn[] = [];
  for (const m of raw.slice(-MAX_TURNS)) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') continue;
    const content = m.content.trim().slice(0, MAX_CHARS);
    if (content) turns.push({ role: m.role, content });
  }
  while (turns.length && turns[0].role !== 'user') turns.shift();
  return turns;
}

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  // Only real signed-in users (the public anon key alone is not enough).
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who } = await sb.auth.getUser();
  if (!who?.user) return json({ error: 'signin' }, 401);

  const key = Deno.env.get('OPENAI_API_KEY');
  if (!key) {
    console.error('OpenAI key missing: set it with `supabase secrets set OPENAI_API_KEY=...`');
    return json({ error: 'setup' }, 500);
  }

  let body: { messages?: unknown; age?: unknown };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad-request' }, 400);
  }
  const messages = cleanHistory(body.messages);
  if (!messages.length || messages[messages.length - 1].role !== 'user') return json({ error: 'bad-request' }, 400);
  const ageNote = AGE_NOTE[String(body.age)] ?? AGE_NOTE.teen;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        max_completion_tokens: 4000,
        messages: [{ role: 'system', content: `${SYSTEM}\n\n${ageNote}` }, ...messages],
      }),
    });
    if (res.status === 429) {
      // Either too many requests, or the OpenAI account is out of credit (code insufficient_quota).
      console.error('OpenAI 429', (await res.text()).slice(0, 300));
      return json({ error: 'busy' }, 503);
    }
    if (res.status === 401 || res.status === 403) {
      console.error('OpenAI rejected the key: check `supabase secrets set OPENAI_API_KEY=...`');
      return json({ error: 'setup' }, 500);
    }
    if (!res.ok) {
      console.error('OpenAI error', res.status, (await res.text()).slice(0, 500));
      return json({ error: 'busy' }, 503);
    }
    const data = await res.json();
    const choice = data?.choices?.[0];
    if (choice?.message?.refusal) return json({ reply: FALLBACK });
    const reply = String(choice?.message?.content ?? '').trim();
    return json({ reply: reply || FALLBACK });
  } catch (e) {
    console.error(e);
    return json({ error: 'busy' }, 503);
  }
});
