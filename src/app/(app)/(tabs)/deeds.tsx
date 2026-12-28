import React, { useEffect, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Btn, Card, Chips, Input, Label, Note, Screen, T, Toggle, softShadow } from '../../../components/ui';
import { HadithCard } from '../../../components/Ayah';
import { Icon, IconName } from '../../../components/Icon';
import { StarBadge } from '../../../components/fun/Stars';
import { useDeedToggle } from '../../../components/useDeedToggle';
import { MonthMap } from '../../../components/MonthMap';
import { DeedTracker } from '../../../components/DeedTracker';
import { CheckCircle, HabitRow, SectionHead, type Tone } from '../../../components/soft';
import { AskSheet, type Ask } from '../../../components/AskSheet';
import { allowed, azanTime } from '../../../lib/notify';
import { useAppState } from '../../../lib/store';
import { F, useTheme } from '../../../lib/theme';
import { today } from '../../../lib/date';
import { starSummary } from '../../../lib/stars';
import { CITIES, DEFAULT_CITY, PrayerKey, clock, cityOf, countdown, currentPrayer, nextPrayer, timesFor } from '../../../lib/prayerTimes';
import { hadithBySrc } from '../../../data/content';
import { ASK_AT, DAY_PLAN, DEEDS, DEFAULT_ASK_AT, DEFAULT_REMINDER, EXTRA_PRAYERS, PRAYERS, Reminder, dayLog, deedAsk, followed } from '../../../lib/deeds';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIMES: [string, string][] = [['5:30', '5:30 am'], ['7:00', '7:00 am'], ['9:00', '9:00 am'], ['13:00', '1:00 pm'], ['17:00', '5:00 pm']];
const DEEP = '#0F4D2E';
const ROW_TONES: Tone[] = ['gold', 'teal', 'sky', 'lilac', 'green', 'rose', 'gold', 'teal', 'sky'];
const MONTH_NAME = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const OFFSETS: [number, string][] = [[0, 'At prayer time'], [5, '5 min after'], [10, '10 min after'], [15, '15 min after'], [20, '20 min after'], [30, '30 min after']];
const clockOf = (h: number, m: number) => clock(new Date(2000, 0, 1, h, m));

/** Choosing when one prayer's azan calls: minutes after the prayer time starts, or the person's own clock time. */
function AzanSheet({ k, onClose }: { k: PrayerKey | null; onClose: () => void }) {
  const { s, update } = useAppState();
  const { c } = useTheme();
  const pref = k ? s.azanAt?.[k] : undefined;
  const base = k ? azanTime({ prayerCity: s.prayerCity }, k, new Date()) : new Date();
  const [own, setOwn] = useState<{ h: number; m: number } | null>(null);
  const cur = own ?? (pref?.at ? { h: Number(pref.at.split(':')[0]), m: Number(pref.at.split(':')[1]) } : null);
  const save = (v: { off?: number; at?: string }) => { if (k) update(x => { x.azanAt = { ...(x.azanAt ?? {}), [k]: v }; }); setOwn(null); onClose(); };
  const step = (dm: number) => {
    const start = cur ?? { h: base.getHours(), m: base.getMinutes() };
    const total = (((start.h * 60 + start.m + dm) % 1440) + 1440) % 1440;
    setOwn({ h: Math.floor(total / 60), m: total % 60 });
  };
  const name = PRAYERS.find(p => p.k === k)?.label ?? '';
  const close = () => { setOwn(null); onClose(); };
  return (
    <Modal visible={!!k} transparent animationType="fade" onRequestClose={close}>
      <Pressable accessibilityLabel="Close" onPress={close} style={{ flex: 1, backgroundColor: 'rgba(2,47,9,0.45)', justifyContent: 'center', padding: 24 }}>
        <Pressable style={{ backgroundColor: c.card, borderRadius: 26, padding: 20, gap: 12, width: '100%', maxWidth: 420, alignSelf: 'center' }}>
          <T v="h3" style={{ fontFamily: F.bold }}>When should the azan call for {name}?</T>
          <T v="small">{name} starts at {clock(base)} today. The azan notification comes at the time you choose.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {OFFSETS.map(([off, l]) => {
              const on = !cur && !own && (pref?.off ?? 0) === off;
              return (
                <Pressable key={off} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => save({ off })}
                  style={({ pressed }) => ({ borderRadius: 999, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: on ? DEEP : c.sage, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                  <Text style={{ fontFamily: F.semi, fontSize: 13.5, color: on ? '#FFFFFF' : c.ink }}>{l}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={{ borderTopWidth: 1, borderTopColor: c.line, paddingTop: 12, gap: 10 }}>
            <T v="b">Or my own time</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {[[-60, '−1h'], [-5, '−5']].map(([d, l]) => (
                <Pressable key={l} accessibilityRole="button" accessibilityLabel={String(l) + " minutes"} onPress={() => step(d as number)} style={{ width: 52, height: 44, borderRadius: 14, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 15, color: c.ink }}>{l}</Text>
                </Pressable>
              ))}
              <Text style={{ minWidth: 96, textAlign: 'center', fontFamily: F.bold, fontSize: 22, color: c.ink }}>{cur ? clockOf(cur.h, cur.m) : clock(base)}</Text>
              {[[5, '+5'], [60, '+1h']].map(([d, l]) => (
                <Pressable key={l} accessibilityRole="button" accessibilityLabel={String(l) + " minutes"} onPress={() => step(d as number)} style={{ width: 52, height: 44, borderRadius: 14, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 15, color: c.ink }}>{l}</Text>
                </Pressable>
              ))}
            </View>
            <Btn title={cur ? `Use ${clockOf(cur.h, cur.m)} every day` : 'Use this time every day'} disabled={!cur}
              onPress={() => { if (cur) save({ at: `${String(cur.h).padStart(2, '0')}:${String(cur.m).padStart(2, '0')}` }); }} />
            <T v="small">Your own time stays the same every day, even as prayer times move. Make sure it is still inside {name}’s time.</T>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export default function Deeds() {
  const { s, update } = useAppState();
  const { c } = useTheme();
  const { isOn, toggle } = useDeedToggle();
  const city = s.prayerCity ?? DEFAULT_CITY;
  const prayerOn = s.prayerRemind !== false;
  const [ask, setAsk] = useState<Ask | null>(null);
  const [azanFor, setAzanFor] = useState<PrayerKey | null>(null);
  const [now, setNow] = useState(() => new Date());
  const [cityOpen, setCityOpen] = useState(false);
  // The clock for the countdown: once every 20 seconds is enough for minutes.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(id);
  }, []);
  const times = timesFor(city, now);
  const next = nextPrayer(city, now);
  const inNow = currentPrayer(city, now);
  const t = today();
  const dow = new Date().getDay();
  const plan = DAY_PLAN[dow];
  const log = dayLog(s, t);
  const remind: Reminder = s.deedRemind ?? DEFAULT_REMINDER;
  const [own, setOwn] = useState('');
  const [remindMsg, setRemindMsg] = useState('');

  // The notifications themselves are set up by NotifyBridge; here we only say so if the phone blocks them.
  const needs = remind.on || prayerOn;
  useEffect(() => {
    if (Platform.OS === 'web' || !needs) return;
    let live = true;
    allowed().then(ok => { if (live && !ok) setRemindMsg('Allow notifications for Anchor in your phone settings to get the azan and the reminders.'); });
    return () => { live = false; };
  }, [needs]);
  const follows = followed(s);
  const toggleFollow = (k: string) => update(x => { const f = followed(x); x.deedFollow = f.includes(k) ? f.filter(v => v !== k) : [...f, k]; });

  const setRemind = (r: Reminder) => { setRemindMsg(''); update(x => { x.deedRemind = r; }); };
  const addOwn = () => {
    const v = own.trim().slice(0, 60);
    if (!v) return;
    update(x => { x.myDeeds = Array.from(new Set([...(x.myDeeds ?? []), v])); });
    setOwn('');
  };
  const removeOwn = (v: string) => update(x => { x.myDeeds = (x.myDeeds ?? []).filter(d => d !== v); });

  const prayed = (log.p ?? []).length;
  const planDone = isOn('d', plan.deed);
  const cur = starSummary(s).cur;

  return (
    <Screen bottom={30} stagger>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <T v="h1">My deeds tracker</T>
          <T v="note">{DAYS[dow]} · follow a slip with good deeds, and build a life that leaves no room for it.</T>
        </View>
        <StarBadge />
      </View>
      <DeedTracker s={s} prayed={prayed} planDone={planDone} deedsToday={(log.d ?? []).length + (log.x ?? []).length} />

      {/* Today's suggested deed. */}
      <View style={[{ backgroundColor: DEEP, borderRadius: 24, padding: 20, gap: 10 }, softShadow]}>
        <Text style={{ fontFamily: F.semi, fontSize: 12, letterSpacing: 1.4, color: '#A8D5B5' }}>TODAY’S GOOD DEED · {DAYS[dow].toUpperCase()}</Text>
        <Text style={{ fontFamily: F.bold, fontSize: 22, color: '#FFFFFF' }}>{plan.title}</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: '#D5EBDD' }}>{plan.sub}</Text>
        <Pressable accessibilityRole="button" onPress={() => setAsk({ list: 'd', k: plan.deed, title: deedAsk(plan.deed) })}
          style={({ pressed }) => ({ alignSelf: 'flex-start', marginTop: 4, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: planDone ? '#2E8B57' : '#DCEFE3', borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
          <Icon name={planDone ? 'check' : 'plus'} color={planDone ? '#FFFFFF' : DEEP} size={18} sw={2.5} />
          <Text style={{ fontFamily: F.bold, fontSize: 15, color: planDone ? '#FFFFFF' : DEEP }}>{planDone ? 'Done, alhamdulillah' : 'I did it'}</Text>
        </Pressable>
      </View>
      {(dow === 1 || dow === 4) && <HadithCard h={hadithBySrc('Sahih al-Bukhari 5066')} label="Why fast" />}

      {/* The five prayers. */}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <T v="h3" style={{ fontFamily: F.bold }}>Today’s prayers</T>
          <Pressable accessibilityRole="button" accessibilityLabel={`Prayer times for ${cityOf(city).name}. Change city`} onPress={() => setCityOpen(true)} hitSlop={8}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.sage, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Icon name="pin" color={c.mid} size={14} />
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: c.ink }}>{cityOf(city).name}</Text>
            <Icon name="down" color={c.mid} size={14} />
          </Pressable>
        </View>
        <View style={{ marginTop: 12, backgroundColor: DEEP, borderRadius: 18, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="mosque" color="#FFE07A" size={26} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 12, letterSpacing: 1.2, color: '#A8D5B5' }}>NEXT PRAYER</Text>
            <Text style={{ fontFamily: F.bold, fontSize: 22, color: '#FFFFFF' }}>{PRAYERS.find(p => p.k === next.k)?.label} · {clock(next.at)}</Text>
            <Text style={{ fontFamily: F.medium, fontSize: 14, color: '#D5EBDD' }}>in {countdown(next.at.getTime() - now.getTime())}</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 10 }}>
          <T v="small">Sunrise {clock(times.sunrise)} (Fajr ends)</T>
          <T v="small" style={{ fontFamily: F.semi, color: c.mid }}>{prayed} of 5 prayed</T>
        </View>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: c.sage, overflow: 'hidden', marginVertical: 12 }}>
          <View style={{ width: `${(prayed / 5) * 100}%`, height: 8, backgroundColor: DEEP, borderRadius: 4 }} />
        </View>
        <View>
          {PRAYERS.map((p, i) => {
            const k = p.k as PrayerKey;
            const on = isOn('p', k);
            const at = times[k];
            const az = azanTime(s, k, now);
            const pref = s.azanAt?.[k];
            const custom = !!(pref?.at || pref?.off);
            const started = at.getTime() <= now.getTime();
            const live = inNow === k;
            const isNext = next.k === k && !started;
            return (
              <View key={k} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11, paddingHorizontal: 8, marginHorizontal: -8, borderRadius: 16,
                borderBottomWidth: i < PRAYERS.length - 1 ? 1 : 0, borderBottomColor: c.line, backgroundColor: live && !on ? c.sage : 'transparent' }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${p.label} at ${clock(at)}. Azan at ${clock(az)}.${on ? ' Prayed.' : ''} Change the azan time`} onPress={() => setAzanFor(k)}
                  style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, opacity: pressed ? 0.7 : 1 })}>
                <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: on ? DEEP : c.sage, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={on ? 'check' : 'mosque'} color={on ? '#FFFFFF' : c.mid} size={on ? 20 : 21} sw={on ? 3 : 2} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontFamily: F.semi, fontSize: 16, color: c.ink }}>{p.label} <Text style={{ fontFamily: F.regular, fontSize: 14, color: c.mute }}>· {clock(at)}</Text></Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Icon name={prayerOn ? 'volume' : 'mute'} color={c.mid} size={13} />
                    <Text style={{ fontFamily: F.medium, fontSize: 12.5, color: c.mid }}>{prayerOn ? (custom ? `Azan at ${clock(az)}` : 'Azan at prayer time') : 'Azan off'}</Text>
                  </View>
                </View>
                </Pressable>
                {on ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#DCEFE3', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6 }}>
                    <Text style={{ fontFamily: F.bold, fontSize: 12.5, color: DEEP }}>Prayed</Text>
                  </View>
                ) : started ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Did you pray ${p.label}?`} hitSlop={6} onPress={() => setAsk({ list: 'p', k, title: `Did you pray ${p.label}?` })}
                    style={({ pressed }) => ({ borderRadius: 999, borderWidth: 1.5, borderColor: DEEP, paddingHorizontal: 11, paddingVertical: 6, transform: [{ scale: pressed ? 0.95 : 1 }] })}>
                    <Text style={{ fontFamily: F.bold, fontSize: 12.5, color: DEEP }}>Did you pray?</Text>
                  </Pressable>
                ) : (
                  <Text style={{ fontFamily: F.medium, fontSize: 12.5, color: c.mute }}>{isNext ? `in ${countdown(at.getTime() - now.getTime())}` : 'Later'}</Text>
                )}
              </View>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14 }}>
          <View style={{ flex: 1 }}>
            <T v="b">Azan at prayer times</T>
            <T v="small">A notification with the azan at each prayer. Tap Complete when you have prayed, or Snooze to hear it again in 5 minutes. Tap a prayer to choose when its azan calls.</T>
          </View>
          <Toggle label="Azan at prayer times" value={prayerOn} onChange={v => update(x => { x.prayerRemind = v; })} />
        </View>
        {prayerOn && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 12 }}>
            <View style={{ flex: 1 }}>
              <T v="b">Play the azan sound</T>
              <T v="small">Off: a normal notification sound instead.</T>
            </View>
            <Toggle label="Play the azan sound" value={s.azanSound !== false} onChange={v => update(x => { x.azanSound = v; })} />
          </View>
        )}
        <T v="small" style={{ marginTop: 10 }}>Times for {cityOf(city).name}, Muslim World League method. Check with your local mosque.</T>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 }}>
          {EXTRA_PRAYERS.map(p => {
            const on = (log.x ?? []).includes(p.k);
            return (
              <Pressable key={p.k} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => toggle('x', p.k)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: on ? DEEP : c.sage }}>
                {on && <Icon name="check" color="#FFFFFF" size={14} sw={3} />}
                <Text style={{ fontFamily: F.medium, fontSize: 13.5, color: on ? '#FFFFFF' : c.ink }}>{p.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {/* Daily checklist. */}
      <SectionHead title="Good deeds today" />
      <T v="small" style={{ marginTop: -8 }}>Ring the bell on a deed to get a reminder for it, and a question later: were you able to do it? Answer Yes to fill in today on your star.</T>
      <View style={{ gap: 10 }}>
        {DEEDS.map((d, i) => {
          const on = isOn('d', d.k);
          const fixed = d.k === plan.deed;
          const bell = fixed || follows.includes(d.k);
          const [ah, am] = ASK_AT[d.k] ?? DEFAULT_ASK_AT;
          const fastOff = d.k === 'fast' && dow !== 1 && dow !== 4;
          const sub = on ? 'Done, alhamdulillah' : fastOff ? (bell ? 'Reminders come for Monday and Thursday' : 'Sunnah fasts: Monday and Thursday') : bell ? `Anchor asks you at ${clockOf(ah, am)}` : undefined;
          return (
            <HabitRow key={d.k} icon={d.icon as IconName} tone={ROW_TONES[i % ROW_TONES.length]} title={d.label} sub={sub} done={on}
              onPress={() => setAsk({ list: 'd', k: d.k, title: deedAsk(d.k) })}
              right={
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Pressable accessibilityRole="switch" accessibilityState={{ checked: bell, disabled: fixed }} accessibilityLabel={fixed ? 'Today’s deed always has a reminder' : `Reminder and question for ${d.label}`}
                    disabled={fixed} hitSlop={6} onPress={() => toggleFollow(d.k)}
                    style={({ pressed }) => ({ width: 34, height: 34, borderRadius: 17, backgroundColor: bell ? '#FBEED2' : c.sage, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.9 : 1 }] })}>
                    <Icon name={bell ? 'bell' : 'bellOff'} color={bell ? '#C2851A' : c.mute} size={17} fill={bell ? '#F7D27A' : undefined} />
                  </Pressable>
                  <CheckCircle on={on} />
                </View>
              } />
          );
        })}
        {(s.myDeeds ?? []).map(v => <HabitRow key={v} icon="star" tone="gold" title={v} sub="Your own deed" done={(log.d ?? []).includes(`own:${v}`)} onPress={() => setAsk({ list: 'd', k: `own:${v}`, title: deedAsk(`own:${v}`) })} onLong={() => removeOwn(v)} />)}
        <Input value={own} onChangeText={setOwn} placeholder="Add your own good deed" accessibilityLabel="Add your own good deed" maxLength={60}
          returnKeyType="done" onSubmitEditing={addOwn} right="plus" rightLabel="Add deed" onRight={addOwn} />
        {(s.myDeeds ?? []).length > 0 && <T v="small">Press and hold one of your own deeds to remove it.</T>}
      </View>

      {/* This month as a map. */}
      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 4 }}>
          <T v="h3" style={{ fontFamily: F.bold }}>Your {MONTH_NAME[new Date().getMonth()]} map</T>
          <T v="note" style={{ fontFamily: F.semi, color: c.mid }}>{cur.good} of {cur.goal} good days</T>
        </View>
        <T v="small" style={{ marginBottom: 12 }}>{cur.earned ? 'This month’s star is yours. MashaAllah!' : `Reach ${cur.goal} good days to earn this month’s star at the end of the trail.`}</T>
        <MonthMap s={s} />
      </Card>

      {/* Reminders. */}
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <T v="h3" style={{ fontFamily: F.bold }}>Good-deed reminders</T>
            <T v="note">First a reminder (in the morning, and the night before Monday and Thursday fasts: make sure to fast tomorrow). Later the same day a question: were you able to do it? Yes fills in your star.</T>
          </View>
          <Toggle label="Good-deed reminders" value={remind.on} onChange={v => setRemind({ ...remind, on: v })} />
        </View>
        {remind.on && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <T v="small">Morning reminder at</T>
            <Chips<string> options={TIMES} value={`${remind.h}:${String(remind.m).padStart(2, '0')}`} label="Reminder time"
              onChange={(v: string) => { const [h, m] = v.split(':').map(Number); setRemind({ ...remind, h, m }); }} />
          </View>
        )}
        {Platform.OS === 'web' && <T v="small" style={{ marginTop: 8 }}>Reminders arrive on your phone in the Anchor app.</T>}
        {!!remindMsg && <T v="small" style={{ marginTop: 8, color: '#B2281E' }}>{remindMsg}</T>}
      </Card>

      <HadithCard h={hadithBySrc('Jami’ at-Tirmidhi 1987')} label="Follow a bad deed with a good one" />
      <Label>Small and steady</Label>
      <Note icon="star">Small deeds done every day add up. Answer honestly when Anchor asks, and don’t worry about what you missed: tomorrow is a new chance.</Note>

      <Modal visible={cityOpen} transparent animationType="fade" onRequestClose={() => setCityOpen(false)}>
        <Pressable accessibilityLabel="Close" onPress={() => setCityOpen(false)} style={{ flex: 1, backgroundColor: 'rgba(2,47,9,0.45)', justifyContent: 'center', padding: 24 }}>
          <Pressable style={{ backgroundColor: c.card, borderRadius: 24, padding: 18, maxHeight: '80%', width: '100%', maxWidth: 420, alignSelf: 'center' }}>
            <T v="h3" style={{ fontFamily: F.bold, marginBottom: 8 }}>Your city</T>
            <ScrollView>
              {CITIES.map(ct => (
                <Pressable key={ct.k} accessibilityRole="radio" accessibilityState={{ checked: ct.k === city }} onPress={() => { update(x => { x.prayerCity = ct.k; }); setCityOpen(false); }}
                  style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: c.line, opacity: pressed ? 0.7 : 1 })}>
                  <Text style={{ flex: 1, fontFamily: ct.k === city ? F.semi : F.regular, fontSize: 16, color: c.ink }}>{ct.name}</Text>
                  {ct.k === city && <Icon name="check" color={c.mid} size={18} sw={3} />}
                </Pressable>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
      <AskSheet ask={ask} onClose={() => setAsk(null)} />
      <AzanSheet k={azanFor} onClose={() => setAzanFor(null)} />
    </Screen>
  );
}
