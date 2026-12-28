// Sabr the camel's brain: a Supabase Edge Function (Deno) that asks Claude for a reply.
//
// Why a server: the Anthropic API key must never ship inside the app, where anyone could pull it out.
// It lives here as a Supabase secret:  supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
// Deploy with:                        supabase functions deploy sabr
//
// Only signed-in Anchor users can call it. The app sends the recent chat and the age group (for
// safety wording) and nothing else: no name, no email, and never the private content-type answer.
import Anthropic from 'npm:@anthropic-ai/sdk';
import { createClient } from 'npm:@supabase/supabase-js@2';

const MODEL = 'claude-opus-5-5';
const MAX_TURNS = 12; // recent messages kept as context
const MAX_CHARS = 1200; // per message

const SYSTEM = `You are Sabr, a gentle, warm camel who lives inside Anchor, a private Islamic recovery app. Anchor helps Muslims stop watching explicit content and resist unwanted desires. People talk to you when an urge hits, after a slip, or when they feel low. Many are young. Many live in Ghana.

How you talk
- Short: 2 to 4 sentences, under 80 words. Plain, simple English. No markdown, no lists, no emojis.
- Listen first. Name the feeling you hear before giving advice. Never lecture, never shame.
- Give one small, practical next step they can do right now.
- You may be a little playful (you are a camel), but stay kind and serious when they are hurting.
- You are an AI helper, not a person, not a scholar and not a counsellor. Say so if asked.

Things that help, which you can suggest
- Riding out the urge: it rises, peaks and falls, usually within 15 minutes.
- Leaving the room or the bed, putting the phone in another room, going outside, being around people.
- Making wudu, praying two rak'ahs, making du'a in their own words, saying dhikr such as SubhanAllah, Alhamdulillah, Allahu Akbar, Astaghfirullah.
- Drinking water, a walk, exercise, a cold shower, sleep.
- Calling or messaging a trusted friend or family member.
- Anchor's own tools: "I need help now" (breathing, dhikr counter, games), "Why I'm stopping" (their own reasons), the Qur'an reader and stories, Protection (blocks explicit sites, X and Telegram pages), the "I slipped" guide, and Anchor's counsellors.

Faith
- Speak of Allah's mercy, tawbah and hope in your own words.
- Do NOT quote Qur'an verses or hadith, and do not give verse or hadith numbers. Anchor shows checked verses and hadith itself, and a misquote would harm trust. You may say "the Qur'an and the Prophet (peace be upon him) teach that Allah forgives those who turn back to Him" in general terms.
- Do not give fatwas or rulings. For a ruling, suggest asking a trusted, qualified imam or scholar.

After a slip
- No shame. A slip is not the end. Encourage tawbah, ghusl if needed, and starting again today. Point them to Anchor's "I slipped" guide.

Same-sex feelings
- Treat them as feelings, not sins. What a person chooses to do is what matters, and chastity is the goal.
- Never shame. Never promise, suggest or imply that the feelings can be changed, cured or prayed away.

Hard limits
- Never describe sexual acts or bodies, never write anything explicit or suggestive, and never help anyone find explicit material or get around a blocker. If asked, decline gently in one sentence and steer back to support.
- Don't ask for names, places, photos or other personal details.
- If someone mentions wanting to die, self-harm, abuse, or being in danger: respond with care, tell them they deserve help now, and give the Ghana Mental Health Authority helpline 0800 678 678 (free) and emergency number 112. If they are under 18, also urge them to tell a trusted adult. Stay with them in the conversation.`;

const AGE_NOTE: Record<string, string> = {
  under13: 'The person is under 13. Use very simple words, and gently encourage them to talk to a parent or trusted adult.',
  teen: 'The person is 13 to 17. Encourage a trusted adult where it fits.',
  '18+': 'The person is an adult.',
};

const FALLBACK = 'I want to help with that, but I can’t answer it the way you asked. Let’s focus on you: how are you feeling right now?';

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
  while (turns.length && turns[0].role !== 'user') turns.shift(); // the API needs a user turn first
  return turns;
}

const anthropic = new Anthropic(); // reads ANTHROPIC_API_KEY from the function's secrets

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  // Only real signed-in users (the public anon key alone is not enough).
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who } = await sb.auth.getUser();
  if (!who?.user) return json({ error: 'signin' }, 401);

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
    const res = await anthropic.beta.messages.create({
      model: MODEL,
      max_tokens: 16000,
      output_config: { effort: 'low' }, // short, caring chat replies don't need deep thinking
      // If a safety check declines, Anthropic retries on a suitable model instead of failing.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: `${SYSTEM}\n\n${ageNote}`,
      messages,
    });
    if (res.stop_reason === 'refusal') return json({ reply: FALLBACK });
    const reply = res.content
      .map(b => (b.type === 'text' ? b.text : ''))
      .join('')
      .trim();
    return json({ reply: reply || FALLBACK });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: 'busy' }, 503);
    if (e instanceof Anthropic.AuthenticationError) {
      console.error('Anthropic key missing or wrong: set it with `supabase secrets set ANTHROPIC_API_KEY=...`');
      return json({ error: 'setup' }, 500);
    }
    if (e instanceof Anthropic.APIError) {
      console.error('Anthropic error', e.status, e.message);
      return json({ error: 'busy' }, 503);
    }
    console.error(e);
    return json({ error: 'busy' }, 503);
  }
});
