export type AgeBand = 'under13' | 'teen' | '18+';
export type ContentType = 'opp' | 'same' | 'both' | 'na';
export type DayStatus = 'clean' | 'slip';

export type Profile = {
  user: string;            // username chosen at sign-up (not shown to friends)
  friendName?: string;     // name friends see, set on Find friends
  age: AgeBand;
  g: 'b' | 's';            // brother / sister
  role: 'user' | 'counsellor';
  ctype: ContentType;      // private, only used to choose reminders
  reasons: string[];
  conseq: string;          // consequence chosen in advance for a 3rd slip in 30 days
};

export type Urge = { t: number; place: string; mood: string; won: boolean };

export type AppState = {
  v: 1;
  profile: Profile;
  C: Record<string, DayStatus>;      // daily check-ins by local date
  urges: Urge[];
  deeds: { d: string; k: string }[];
  fasts: string[];
  moods: { d: string; v: number }[];
  best: number;
  prefs: { theme: 'system' | 'light' | 'dark'; large: boolean };
  lastRead?: string;                 // "surah:ayah" for Continue reading
  friends?: string[];                // ids of friends added (sample data until a server exists)
  storyPage?: Record<string, number>;
  /** Anchor novels: the chapter each novel is open at, and the reading text size. */
  novelPos?: Record<string, number>;
  novelDone?: string[];
  novelSize?: number;
  reminders?: { checkin: boolean; adhkar: boolean; ayah: boolean };
  /** Turn-off wait for the blocker: each turn-off makes the next wait 30 minutes longer. */
  blocker?: { protectXp?: boolean; offCount: number; waitStart?: number; waitMs?: number };
  /** Old XP fields (XP was replaced by stars); kept so older saved data still loads. */
  xp?: number;
  xpDays?: Record<string, number>;
  /** Stars already celebrated (see src/lib/stars.ts). */
  starsSeen?: number;
  /** City for prayer times (see src/lib/prayerTimes.ts). */
  prayerCity?: string;
  /** The azan notification at each prayer time (on unless turned off). */
  prayerRemind?: boolean;
  /** Play the azan sound with prayer notifications (on unless turned off). */
  azanSound?: boolean;
  /** When each prayer's azan calls: minutes after the prayer time starts (off), or the person's own clock time (at, "HH:MM"). */
  azanAt?: Partial<Record<'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha', { off?: number; at?: string }>>;
  /** Good deeds the person gets a reminder and a "were you able to…?" question for (today's suggested deed is always included). */
  deedFollow?: string[];
  /** Sabr the camel: the person agreed that chat messages go to the AI service. */
  sabrConsent?: boolean;
  /** "Ask AI" chat: the person agreed that messages go to ChatGPT (OpenAI). */
  aiConsent?: boolean;
  /** Good-deed tracker by local date: p = the five prayers, x = extra prayers, d = deeds, got = celebrations already shown that day. */
  deedLog?: Record<string, { p?: string[]; x?: string[]; d?: string[]; got?: string[] }>;
  /** The person's own deeds added to the daily checklist. */
  myDeeds?: string[];
  /** Daily good-deed reminder time, and whether it is on. */
  deedRemind?: { on: boolean; h: number; m: number };
};
