import React, { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Stagger } from '../../../components/motion';
import { useTabSpace } from '../../../components/tabSpace';
import { AskSheet, type Ask } from '../../../components/AskSheet';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { HeroScene, PageBackdrop, SCENE, SceneIcon } from '../../../components/scene/Scene';
import { router } from 'expo-router';
import { Btn, Card, Label, RoundBtn, Row, SheetBox, softShadow, T, Words } from '../../../components/ui';
import { MoonBadge, StarBadge, useCelebrate } from '../../../components/fun/Stars';
import { Bubble, HabitRow, ProgressCard, SectionHead, StatTile, type Tone } from '../../../components/soft';
import { useDeedToggle } from '../../../components/useDeedToggle';
import { DEEDS, PRAYERS, deedAsk } from '../../../lib/deeds';
import { DEFAULT_CITY, clock, nextPrayer } from '../../../lib/prayerTimes';
import type { IconName } from '../../../components/Icon';

import { starSummary } from '../../../lib/stars';
import { Ayahs, HadithCard, VerseCard } from '../../../components/Ayah';
import { Flame, Icon, Logo } from '../../../components/Icon';
import { useAppState } from '../../../lib/store';
import { F, useTheme } from '../../../lib/theme';
import { today } from '../../../lib/date';
import { resisted, streak, totalClean, wantsSSA } from '../../../lib/logic';
import { DAILY_AYAHS, HADITH, MILESTONES, SSA, hadithBySrc } from '../../../data/content';

const PRAYER_LABEL: Record<string, string> = { fajr: 'Fajr', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' };
const deedIcon = (k: string) => (DEEDS.find(x => x.k === k)?.icon ?? 'star') as IconName;
/** Everyday deeds shown on Home under the suggested one (the suggested one is not repeated). */
const EXTRA_ROWS: { k: string; icon: IconName; tone: Tone; title: string; sub: string }[] = [
  { k: 'adhkar_m', icon: 'sun', tone: 'sky', title: 'Morning adhkar', sub: 'After Fajr, a few minutes' },
  { k: 'quran', icon: 'book', tone: 'teal', title: 'Read some Qur’an', sub: 'Even one page, with the meaning' },
  { k: 'istighfar', icon: 'beads', tone: 'lilac', title: 'Astaghfirullah ×100', sub: 'Through the day' },
];

export default function Home() {
  const { s, account, update, logout } = useAppState();
  const { celebrate } = useCelebrate();
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const tabSpace = useTabSpace();
  const [low, setLow] = useState(false);
  const t = today();
  const status = s.C[t];
  const st = streak(s);
  const d = new Date();
  const dow = d.getDay();
  const fasted = s.fasts.includes(t);
  const mood = s.moods.find(m => m.d === t)?.v;
  const ayahRef = DAILY_AYAHS[d.getDate() % DAILY_AYAHS.length];
  const hadith = HADITH[(d.getDate() + d.getMonth()) % HADITH.length];
  const ssaItem = SSA[d.getDate() % SSA.length];
  const { isOn, plan, log } = useDeedToggle();
  const [ask, setAsk] = useState<Ask | null>(null);
  const prayed = (log.p ?? []).filter(k => PRAYERS.some(p => p.k === k)).length;
  const doneToday = (status === 'clean' ? 1 : 0) + prayed + (isOn('d', plan.deed) ? 1 : 0);
  const next = nextPrayer(s.prayerCity ?? DEFAULT_CITY, d);

  const checkInClean = () => {
    update(x => { x.C[t] = 'clean'; x.best = Math.max(x.best, streak(x)); });
    celebrate({ kind: 'streak', n: streak({ ...s, C: { ...s.C, [t]: 'clean' } }) });
  };
  // A fast within 30 days of a slip counts as repairing it, and gets the dawn celebration.
  const fastToday = () => {
    update(x => { x.fasts.push(t); });
    const recentSlip = Object.entries(s.C).some(([d, v]) => v === 'slip' && (Date.parse(t) - Date.parse(d)) / 86400000 <= 30);
    if (recentSlip) celebrate({ kind: 'repair', sub: 'You are fasting after your slip. May Allah accept your fast and wipe the slip away. A clean page starts now.' });
  };
  const quickExit = async () => { await logout(); router.replace('/welcome'); };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <PageBackdrop night={isDark} />
      <ScrollView contentContainerStyle={{ paddingBottom: 30 + tabSpace }}>
        <View style={{ minHeight: insets.top + 330 }}>
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: isDark ? 0.9 : 0.5 }}><HeroScene blend night={isDark} /></View>
          <View style={{ paddingTop: insets.top + 14, paddingHorizontal: 24, gap: 34, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
            <Stagger from="down" step={110}>
            <Row style={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Row style={{ alignItems: 'center', gap: 10, flex: 1 }}>
                <View style={[{ width: 62, height: 62, borderRadius: 31, backgroundColor: c.sage, borderWidth: 2.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }, softShadow]}>
                  <Logo size={36} color={c.ink} />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 34, lineHeight: 38, color: c.ink }}>Anchor</Text>
                  <Text style={{ fontFamily: F.regular, fontSize: 15, color: c.mute }}>Stay close to Allah</Text>
                </View>
              </Row>
              <Row style={{ gap: 8 }}>
                <RoundBtn icon="exit" label="Quick exit: log out now" onPress={quickExit} size={44} color={c.mid} />
                <RoundBtn icon="gear" label="Settings" onPress={() => router.push("/settings")} size={44} color={c.mid} />
              </Row>
            </Row>
            <Row style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <View style={{ gap: 2, flexShrink: 1 }}>
                <Text style={{ fontFamily: F.medium, fontSize: 18, color: c.ink }}>Assalamu alaykum,</Text>
                <Row style={{ alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontFamily: F.bold, fontSize: 34, lineHeight: 40, color: c.ink, flexShrink: 1 }}>{account?.username ?? s.profile.user}</Text>
                  <MoonBadge moons={starSummary(s).moons} size={26} />
                </Row>
                <Text style={{ fontFamily: F.regular, fontSize: 15, color: c.mute }}>Ready for a good day?</Text>
              </View>
              <View style={{ alignItems: 'flex-end', gap: 8 }}>
                <Bubble text="Bismillah, start small!" />
                <StarBadge />
              </View>
            </Row>
            </Stagger>
          </View>
        </View>

        <View style={{ paddingHorizontal: 24, marginTop: -64, gap: 18, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
          <Stagger start={200} step={80}>
          <View style={{ borderRadius: 26, overflow: 'hidden', backgroundColor: SCENE.deep }}>
            <Pressable accessibilityRole="button" accessibilityLabel="My progress" onPress={() => router.push('/me')}
              style={{ flexDirection: 'row', alignItems: 'center', padding: 18, gap: 16 }}>
              <ArcRing streak={st} />
              <View style={{ width: 1, alignSelf: 'stretch', marginVertical: 14, backgroundColor: 'rgba(255,255,255,0.22)' }} />
              <View style={{ flex: 1, gap: 8 }}>
                <Text style={{ fontFamily: F.semi, fontSize: 19, color: '#FFFFFF' }}>
                  {status ? (status === 'clean' ? 'Checked in for today' : 'Today is logged') : st ? `Keep your ${st}-day streak` : 'Start your streak today'}
                </Text>
                <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: 'rgba(255,255,255,0.82)' }}>
                  {status === 'clean' ? 'See you tomorrow, in sha Allah.' : status ? 'Tomorrow is a new day. Your clean days are never erased.' : 'How did today go?'}
                </Text>
              </View>
              <Icon name="chev" color="#FFFFFF" size={22} />
            </Pressable>
            {!status && (
              <Row style={{ paddingHorizontal: 18, paddingBottom: 18 }}>
                <Pressable accessibilityRole="button" onPress={checkInClean}
                  style={({ pressed }) => ({ flex: 1.4, minHeight: 50, borderRadius: 16, backgroundColor: SCENE.mint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8, opacity: pressed ? 0.85 : 1 })}>
                  <Text style={{ fontFamily: F.bold, fontSize: 16, color: SCENE.deep }}>I stayed clean</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => router.push('/slip')}
                  style={({ pressed }) => ({ flex: 1, minHeight: 50, borderRadius: 16, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.45)', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
                  <Text style={{ fontFamily: F.semi, fontSize: 16, color: '#FFFFFF' }}>I slipped</Text>
                </Pressable>
              </Row>
            )}
          </View>

          <Row style={{ gap: 12 }}>
            <Stagger from="scale" start={320} step={90} itemStyle={{ flex: 1 }}>
            <StatTile icon="cal" tone="green" label="Clean days" value={totalClean(s)} unit="in total" onPress={() => router.push('/me')} />
            <StatTile icon="shield" tone="teal" label="Urges beaten" value={resisted(s)} unit="so far" onPress={() => router.push('/me')} />
            <StatTile icon="moon" tone="gold" label="Fasts" value={s.fasts.length} unit="kept" onPress={() => router.push('/deeds')} />
            </Stagger>
          </Row>

          <HelpCard onPress={() => router.push('/help')} />

          <ProgressCard title="Today’s progress" done={doneToday} total={7} onPress={() => router.push('/deeds')}
            chips={[doneToday >= 7 ? 'All done, MashaAllah!' : `${7 - doneToday} left today`, `Next: ${PRAYER_LABEL[next.k]} ${clock(next.at)}`]} />

          <SectionHead title="Today’s good deeds" action="See all" onAction={() => router.push('/deeds')} />
          <View style={{ gap: 10 }}>
            <Stagger start={560} step={80}>
            <HabitRow icon={deedIcon(plan.deed)} tone="gold" title={plan.title} sub="Today’s suggested deed" done={isOn('d', plan.deed)} onPress={() => setAsk({ list: 'd', k: plan.deed, title: deedAsk(plan.deed) })} />
            <HabitRow icon="mosque" tone="green" title="Five daily prayers" sub={`${prayed} of 5 prayed · next ${PRAYER_LABEL[next.k]} ${clock(next.at)}`} onPress={() => router.push('/deeds')}
              right={<View style={{ backgroundColor: prayed === 5 ? '#2E9E5B' : c.sage, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6 }}><Text style={{ fontFamily: F.bold, fontSize: 13, color: prayed === 5 ? '#FFFFFF' : c.ink }}>{prayed}/5</Text></View>} />
            {EXTRA_ROWS.filter(r => r.k !== plan.deed).map(r => (
              <HabitRow key={r.k} icon={r.icon} tone={r.tone} title={r.title} sub={r.sub} done={isOn('d', r.k)} onPress={() => setAsk({ list: 'd', k: r.k, title: deedAsk(r.k) })} />
            ))}
            </Stagger>
          </View>

          <Row style={{ gap: 12 }}>
            <FeatureCard icon="book" title="Read the Qur’an" sub="Arabic with meaning" onPress={() => router.push('/quran')} />
            <FeatureCard icon="scroll" title="Qur’an stories" sub="Illustrated lessons" onPress={() => router.push('/stories')} />
          </Row>

      {(dow === 1 || dow === 4 || fasted) && (
        <Card tint="sage">
          <T v="b">{fasted ? 'Fast logged today. May Allah accept it.' : 'Today is a sunnah fasting day (Monday or Thursday).'}</T>
          {!fasted && <><T v="note">Fasting is a shield (Sahih al-Bukhari 5066).</T><Btn small title="I am fasting today" onPress={fastToday} style={{ alignSelf: 'flex-start' }} /></>}
        </Card>
      )}

      <VerseCard refs={ayahRef} label="Ayah of the day" tone="plain" />
      {wantsSSA(s) && (
        <Card tint="sage">
          <Label>For your journey · only you can see this</Label>
          {ssaItem.ay ? <Ayahs refs={ssaItem.ay} link={false} /> : ssaItem.h ? <HadithCard h={hadithBySrc(ssaItem.h)} bare /> : <><T style={{ fontFamily: F.medium }}>{ssaItem.q}</T><T v="note">{ssaItem.by}</T></>}
        </Card>
      )}
      <HadithCard h={hadith} />

      <Card>
        <T v="b">How are you feeling today?</T>
        <Row style={{ gap: 6 }}>
          {['Very low', 'Low', 'Okay', 'Good', 'Strong'].map((l, i) => (
            <Pressable key={l} accessibilityRole="radio" accessibilityState={{ checked: mood === i + 1 }}
              onPress={() => { update(x => { x.moods = x.moods.filter(m => m.d !== t); x.moods.push({ d: t, v: i + 1 }); }); if (i === 0) setLow(true); }}
              style={{ flex: 1, borderWidth: 1.5, borderColor: mood === i + 1 ? c.ink : c.sage2, backgroundColor: mood === i + 1 ? c.ink : c.bg, borderRadius: 12, minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 }}>
              <Text style={{ fontFamily: F.medium, fontSize: 12, color: mood === i + 1 ? c.onInk : c.ink, textAlign: 'center' }}>{l}</Text>
            </Pressable>
          ))}
        </Row>
      </Card>


      <AskSheet ask={ask} onClose={() => setAsk(null)} />
      <Modal visible={low} transparent animationType="fade" onRequestClose={() => setLow(false)}>
        <SheetBox>
          <T v="h2">I’m sorry today is hard.</T>
          <T>Are you having thoughts of ending your life or harming yourself?</T>
          <View style={{ backgroundColor: c.dangerBg, borderRadius: 18, padding: 16, gap: 4 }}>
            <T>If yes, please call Ghana’s free Mental Health Authority helpline now:</T>
            <T v="h2">0800 678 678</T>
            <T>In danger right now? Call <T v="b">112</T>.</T>
          </View>
          <Words>If it’s just a hard day: breathe, step outside, or talk to someone you trust. Hard days pass too.</Words>
          <Btn title="Breathe with me" onPress={() => { setLow(false); router.push('/help'); }} />
          <Btn kind="soft" title="Close" onPress={() => setLow(false)} />
        </SheetBox>
      </Modal>
          </Stagger>
        </View>
      </ScrollView>
    </View>
  );
}

/** Streak gauge on the dark card: a 270° arc filling toward the next milestone. */
function ArcRing({ streak: n, size = 118 }: { streak: number; size?: number }) {
  const next = MILESTONES.find(m => m > n) ?? n + 1;
  const p = Math.max(0.02, n / next);
  const r = 48, cx = 60, cy = 60, sweep = 270, start = 135;
  const pt = (deg: number) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  const arc = (from: number, to: number) => { const [x1, y1] = pt(from), [x2, y2] = pt(to); return `M${x1} ${y1} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`; };
  const [dx, dy] = pt(start + sweep * p);
  return (
    <View accessibilityLabel={`${n} day streak. Next milestone ${next} days.`} style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 120 120">
        <Path d={arc(start, start + sweep)} stroke="rgba(255,255,255,0.16)" strokeWidth={9} strokeLinecap="round" fill="none" />
        <Path d={arc(start, start + sweep * p)} stroke="#7FD6A4" strokeWidth={9} strokeLinecap="round" fill="none" />
        <Circle cx={dx} cy={dy} r={6.5} fill="#FFFFFF" stroke="#7FD6A4" strokeWidth={3} />
      </Svg>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 40, lineHeight: 44, color: '#FFFFFF' }}>{n}</Text>
          <Flame size={22} />
        </View>
        <Text style={{ fontFamily: F.medium, fontSize: 13, color: 'rgba(255,255,255,0.85)' }}>day streak</Text>
      </View>
    </View>
  );
}

/** The light green "I need help now" card. Its sprout breathes slowly and the arrow nudges, to draw the eye. */
function HelpCard({ onPress }: { onPress: () => void }) {
  const { c, isDark } = useTheme();
  const [b] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(b, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
      Animated.timing(b, { toValue: 0, duration: 1600, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== 'web' }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [b]);
  const sc = b.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const nudge = b.interpolate({ inputRange: [0, 1], outputRange: [0, 5] });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="I need help now" onPress={onPress}
      style={({ pressed }) => [{ borderRadius: 26, backgroundColor: isDark ? c.sage : '#CDEFD8', borderWidth: 1.5, borderColor: isDark ? c.line : '#B4E2C2', paddingVertical: 14, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 14, transform: [{ scale: pressed ? 0.98 : 1 }] }, softShadow]}>
      <Animated.View style={{ transform: [{ scale: sc }] }}><SceneIcon name="sprout" size={62} /></Animated.View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 21, color: isDark ? c.ink : SCENE.deep }}>I need help now</Text>
        <Text style={{ fontFamily: F.regular, fontSize: 15, color: isDark ? c.mute : '#2F6B47' }}>Breathe, play, or talk to Sabr</Text>
      </View>
      <Animated.View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: SCENE.deep, alignItems: 'center', justifyContent: 'center', transform: [{ translateX: nudge }] }}>
        <Icon name="arrowR" color="#FFFFFF" size={22} />
      </Animated.View>
    </Pressable>
  );
}

function FeatureCard({ icon, title, sub, onPress }: { icon: 'book' | 'scroll'; title: string; sub: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Card onPress={onPress} label={title} pad={16} style={{ flex: 1, gap: 10 }}>
      <SceneIcon name={icon} size={60} />
      <View>
        <Row style={{ alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <Text style={{ fontFamily: F.semi, fontSize: 18, color: c.ink, flexShrink: 1 }}>{title}</Text>
          <Icon name="arrowR" color={c.ink} size={20} />
        </Row>
        <T v="small" style={{ fontSize: 14 }}>{sub}</T>
      </View>
    </Card>
  );
}

