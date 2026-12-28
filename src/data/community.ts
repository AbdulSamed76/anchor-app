// Sample people for Friends, Messages and Counsellors. These screens run on this sample data until a server
// (for example Supabase tables with row-level security) is connected. Nothing here is a real person.
export type Person = { id: string; name: string; g: 'b' | 's'; streak: number; checkedIn: boolean; note: string };
export type Counsellor = { id: string; name: string; g: 'b' | 's'; role: string; online: boolean; reply: string };
export type Msg = { me: boolean; t: string };

export const PEOPLE: Person[] = [
  { id: 'brave_oak', name: 'Brave_Oak', g: 'b', streak: 21, checkedIn: true, note: '21-day streak' },
  { id: 'morning_light', name: 'Morning_Light', g: 'b', streak: 9, checkedIn: true, note: '9-day streak' },
  { id: 'river_stone', name: 'River_Stone', g: 'b', streak: 3, checkedIn: false, note: 'Just starting out' },
  { id: 'night_walker', name: 'Night_Walker', g: 'b', streak: 5, checkedIn: true, note: '5-day streak' },
  { id: 'steady_palm', name: 'Steady_Palm', g: 'b', streak: 12, checkedIn: false, note: '12-day streak' },
  { id: 'firm_mountain', name: 'Firm_Mountain', g: 'b', streak: 40, checkedIn: true, note: '40-day streak' },
  { id: 'gentle_rain', name: 'Gentle_Rain', g: 's', streak: 2, checkedIn: true, note: 'Started this week' },
  { id: 'patient_tide', name: 'Patient_Tide', g: 's', streak: 12, checkedIn: false, note: '12-day streak' },
  { id: 'quiet_dove', name: 'Quiet_Dove', g: 's', streak: 30, checkedIn: true, note: '30-day streak' },
  { id: 'calm_meadow', name: 'Calm_Meadow', g: 's', streak: 7, checkedIn: true, note: '7-day streak' },
];
/** People who added you and are waiting for you to add them back. */
export const REQUESTS = ['night_walker', 'steady_palm', 'calm_meadow'];
/** Friends you have by default in the sample. */
export const DEFAULT_FRIENDS = ['brave_oak', 'morning_light', 'river_stone', 'quiet_dove'];

export const COUNSELLORS: Counsellor[] = [
  { id: 'kareem', name: 'Ustadh Kareem', g: 'b', role: 'Islamic counsellor · Brothers', online: true, reply: 'Online now' },
  { id: 'amina', name: 'Sister Amina', g: 's', role: 'Counselling psychologist · Sisters', online: false, reply: 'Replies today' },
  { id: 'yusif', name: 'Br. Yusif', g: 'b', role: 'Youth mentor · Brothers 13–17', online: false, reply: 'Replies today' },
  { id: 'hawa', name: 'Sister Hawa', g: 's', role: 'Youth mentor · Sisters 13–17', online: true, reply: 'Online now' },
];

export const CHATS: Record<string, Msg[]> = {
  brave_oak: [{ me: false, t: 'Assalamu alaykum akhi, how was today?' }, { me: true, t: 'Alhamdulillah, a hard night but I held on.' }, { me: false, t: 'You got this. Day 21 for me.' }],
  morning_light: [{ me: false, t: 'Did you read Yusuf part 3?' }],
  river_stone: [{ me: true, t: 'Checking on you. How are you holding up?' }, { me: false, t: 'Thanks for checking on me' }],
  quiet_dove: [{ me: false, t: 'Fasting tomorrow, in sha Allah. Join me?' }],
  kareem: [
    { me: false, t: 'Assalamu alaykum. I’m glad you reached out. What’s been the hardest time of day for you?' },
    { me: true, t: 'Wa alaykum assalam. Late at night when I can’t sleep and I’m on my phone.' },
    { me: false, t: 'That’s very common. Let’s make a small plan: your phone charges outside your room after Isha. Can you try that tonight?' },
    { me: true, t: 'In sha Allah I’ll try.' },
    { me: false, t: 'That’s a real step. Message me tomorrow and tell me how it went.' },
  ],
  amina: [{ me: false, t: 'Assalamu alaykum, sister. This is a safe space. Take your time.' }],
};

export const personName = (id: string) => PEOPLE.find(p => p.id === id)?.name ?? COUNSELLORS.find(c => c.id === id)?.name ?? id;
