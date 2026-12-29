import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Btn, Card, RoundBtn, Chips, Heading, Label, Note, Row, Screen, T, TopBar, Words, goBack } from '../../components/ui';
import { HadithCard, VerseCard } from '../../components/Ayah';
import { Dhikr } from '../../components/Dhikr';
import { Icon } from '../../components/Icon';
import { useAppState } from '../../lib/store';
import { F, useTheme } from '../../lib/theme';
import { resisted, wantsSSA } from '../../lib/logic';
import { SSA, hadithBySrc } from '../../data/content';
import { Runner } from '../../components/games/Runner';
import { Stack } from '../../components/games/Stack';
import { Sort } from '../../components/games/Sort';
import { Jumper } from '../../components/games/Jumper';
import { Bubbles2D } from '../../components/games/Bubbles';
import { Pill } from '../../components/games/kit';
import { Companion } from '../../components/games/Companion';
import type { ArtName } from '../../components/fun/Art';
import { Bar, Btn3D, FUN, FunColor, Tile3D, TileGrid } from '../../components/fun/Fun';
import { Mascot } from '../../components/fun/Mascot';
import { StarBadge, useCelebrate } from '../../components/fun/Stars';

type Step = 'choices' | 'breathe' | 'reasons' | 'dhikr' | 'game' | 'log';
type GameId = 'bubbles' | 'runner' | 'stack' | 'jumper' | 'sort' | 'camel';

export default function Help() {
  const { start } = useLocalSearchParams<{ start?: string }>();
  const [step, setStep] = useState<Step>(start === 'game' ? 'game' : 'choices');
  const [game, setGame] = useState<GameId | null>(null);
  const close = () => goBack('/');
  const toChoices = () => { setGame(null); setStep('choices'); };
  const back = step === 'choices' ? close : step === 'game' && game ? () => setGame(null) : toChoices;
  const { celebrate } = useCelebrate();
  // How long the person has held on since opening Help. Keeps counting during games and breathing.
  const [startedAt] = useState(() => Date.now());
  const [held, setHeld] = useState(0);
  const cheered = useRef(false);
  useEffect(() => {
    const id = setInterval(() => {
      const sec = Math.floor((Date.now() - startedAt) / 1000);
      setHeld(sec);
      if (sec >= 900 && !cheered.current) {
        cheered.current = true;
        celebrate({ kind: 'urge', sub: 'Fifteen minutes! You held on until the wave passed. MashaAllah.' });
      }
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt, celebrate]);
  const won = () => { celebrate({ kind: 'urge', sub: `You held on for ${Math.max(1, Math.round(held / 60))} minute${held >= 90 ? 's' : ''} and the wave passed. That is real strength.` }); close(); };
  const calmer = () => { setGame(null); setStep('log'); };
  // The four 3D games fill the whole screen, with a back button and 'I feel calmer now' on top.
  if (step === 'game' && game && game !== 'camel') return <FullGame id={game} done={calmer} back={() => setGame(null)} />;
  return (
    <Screen>
      <TopBar close={step === 'choices'} onBack={back}
        right={step === 'choices' ? <StarBadge /> : undefined} />
      {step === 'choices' && <Choices go={setStep} play={setGame} held={held} />}
      {step === 'breathe' && <Breathe onDone={() => toChoices()} />}
      {step === 'reasons' && <Reasons done={() => setStep('log')} />}
      {step === 'dhikr' && <><Heading title="Dhikr" sub="Tap the circle with each remembrance." /><Dhikr back={toChoices} /></>}
      {step === 'game' && !game && <GameMenu pick={setGame} />}
      {step === 'game' && game && game !== 'bubbles' && <GamePage id={game} done={calmer} other={() => setGame(null)} />}
      {step === 'log' && <LogUrge done={won} />}
    </Screen>
  );
}

function Choices({ go, play, held }: { go: (s: Step) => void; play: (g: GameId) => void; held: number }) {
  return (
    <>
      <Mascot color="sky" say="You can beat this! Pick one thing." sub="The urge is a wave. It rises, peaks and falls, usually within 15 minutes.">
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: F.bold, fontSize: 15, color: '#FFFFFF' }}>You’ve held on for {Math.floor(held / 60)}:{String(held % 60).padStart(2, '0')}</Text>
            <Text style={{ fontFamily: F.semi, fontSize: 13, color: 'rgba(255,255,255,0.9)' }}>15:00</Text>
          </View>
          <Bar progress={held / 900} color="sun" />
        </View>
      </Mascot>
      <TileGrid>
        <Tile3D art="breathe" title="Breathe with me" sub="Two calm minutes" color="sky" onPress={() => go('breathe')} />
        <Tile3D art="game" title="Play a game" sub="Run, jump, stack blocks" color="grape" onPress={() => go('game')} />
        <Tile3D art="heart" title="Why I’m stopping" sub="Your reasons" color="pink" onPress={() => go('reasons')} />
        <Tile3D art="beads" title="Dhikr" sub="One tap at a time" color="sun" onPress={() => go('dhikr')} />
        <Tile3D art="chat" title="Counsellor" sub="Anonymous, private" color="teal" onPress={() => router.push('/counsellors')} />
        <Tile3D art="quran" title="Read the Qur’an" sub="Ayahs for this moment" color="green" onPress={() => router.push({ pathname: '/quran', params: { for: 'urge' } })} />
        <Tile3D art="scroll" title="Stories" sub="Prophets who stayed strong" color="forest" onPress={() => router.push('/stories')} />
      </TileGrid>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: FUN.coral.soft, borderRadius: 20, padding: 16 }}>
        <Icon name="phone" color={FUN.coral.ink} size={22} />
        <View style={{ flex: 1 }}>
          <T v="note" color={FUN.coral.ink}>Feeling very low? Call free</T>
          <T v="b" style={{ fontSize: 15 }} color={FUN.coral.ink}>Mental Health Authority · 0800 678 678</T>
        </View>
      </View>
      <Btn3D title="The urge has passed" color="green" onPress={() => go('log')} />
    </>
  );
}

function Breathe({ onDone }: { onDone: (finished: boolean) => void }) {
  const { c } = useTheme();
  const [scale] = useState(() => new Animated.Value(0.72));
  const [label, setLabel] = useState('Breathe in');
  const [left, setLeft] = useState(120);
  useEffect(() => {
    let alive = true;
    const cycle = () => {
      if (!alive) return;
      setLabel('Breathe in');
      Animated.timing(scale, { toValue: 1, duration: 4000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start(() => {
        if (!alive) return; setLabel('Hold');
        setTimeout(() => {
          if (!alive) return; setLabel('Breathe out');
          Animated.timing(scale, { toValue: 0.72, duration: 6000, easing: Easing.inOut(Easing.ease), useNativeDriver: true }).start(cycle);
        }, 4000);
      });
    };
    cycle();
    const t = setInterval(() => setLeft(n => n - 1), 1000);
    return () => { alive = false; clearInterval(t); scale.stopAnimation(); };
  }, [scale]);
  useEffect(() => { if (left <= 0) onDone(true); }, [left, onDone]);
  const m = Math.max(left, 0);
  return (
    <>
      <Heading title="Breathe with me" sub="You don’t have to obey the urge. Follow the circle." />
      <View style={{ alignItems: 'center', justifyContent: 'center', height: 320 }}>
        <View style={{ position: 'absolute', width: 300, height: 300, borderRadius: 150, backgroundColor: c.sage }} />
        <View style={{ position: 'absolute', width: 240, height: 240, borderRadius: 120, backgroundColor: c.sage2 }} />
        <Animated.View style={{ width: 200, height: 200, borderRadius: 100, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center', transform: [{ scale }] }}>
          <Text style={{ fontFamily: F.semi, fontSize: 22, color: c.onInk }}>{label}</Text>
        </Animated.View>
      </View>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 44, color: c.ink }}>{Math.floor(m / 60)}:{String(m % 60).padStart(2, '0')}</Text>
        <T v="note" style={{ fontSize: 14 }}>In for 4 · hold for 4 · out for 6</T>
      </View>
      <Btn kind="soft" title="Skip to choices" onPress={() => onDone(false)} />
    </>
  );
}

function Reasons({ done }: { done: () => void }) {
  const { s } = useAppState();
  const { c } = useTheme();
  const n = resisted(s);
  return (
    <>
      <Heading title="Why I’m doing this" />
      <View style={{ gap: 12 }}>
        {s.profile.reasons.map((r, i) => (
          <Row key={i} style={{ alignItems: 'center', gap: 12 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.ink, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: F.bold, fontSize: 14, color: c.onInk }}>{i + 1}</Text></View>
            <T style={{ flex: 1, fontFamily: F.medium }}>{r}</T>
          </Row>
        ))}
      </View>
      <Card><T style={{ lineHeight: 24 }}>{n ? `This urge will pass in a few minutes. The regret would last much longer. You have already said no ${n} times. You can do it once more, right now.` : 'This urge will pass in a few minutes. Saying no right now could be your first victory. You can do this.'}</T></Card>
      {wantsSSA(s) && <>
        <Label>For feelings you did not choose</Label>
        <Words>{SSA[0].q}</Words>
        <VerseCard refs="2:286" link={false} />
        <HadithCard h={hadithBySrc('Sahih al-Bukhari 6491')} label="The reward for holding back" />
      </>}
      <VerseCard refs="39:53,3:135" label="Allah’s mercy is waiting" />
      <VerseCard refs="15:49,15:50,40:3" label="But He is also severe in punishment" tone="warn" />
      <Words>Allah forgives, and Allah punishes. He tells us both in the same breath. Do not let His mercy make you careless.</Words>
      <VerseCard refs="4:17,4:18,39:54" label="Do not wait until it is too late" tone="warn" />
      <VerseCard refs="96:14,24:24" label="Allah sees everything, and your body will speak" tone="warn" />
      <VerseCard refs="79:40,79:41" label="The reward for holding back" />
      <Btn3D title="The urge has passed" color="green" onPress={done} />
    </>
  );
}

// ---------- Games ----------
const GAMES: { id: GameId; title: string; sub: string; art: ArtName; color: FunColor }[] = [
  { id: 'runner', title: 'Lane runner', sub: 'Dodge rocks, grab lanterns', art: 'runner', color: 'coral' },
  { id: 'jumper', title: 'Sky jumper', sub: 'Bounce up to the moon', art: 'jumper', color: 'sky' },
  { id: 'stack', title: 'Build a minaret', sub: 'Stack blocks up high', art: 'minaret', color: 'sun' },
  { id: 'sort', title: 'Colour sort', sub: 'Pour each colour into its bottle', art: 'sort', color: 'green' },
  { id: 'camel', title: 'Sabr the camel', sub: 'Chat: he listens', art: 'camel', color: 'teal' },
  { id: 'bubbles', title: 'Pop the bubbles', sub: 'Slow, with SubhanAllah', art: 'bubbles', color: 'pink' },
];

function GameMenu({ pick }: { pick: (g: GameId) => void }) {
  return (
    <>
      <Mascot color="grape" say="Let’s play! Pick a game." sub="Keep your hands busy. Play one round, or play until you feel calm." />
      <TileGrid>
        {GAMES.map(g => <Tile3D key={g.id} art={g.art} title={g.title} sub={g.sub} color={g.color} onPress={() => pick(g.id)} />)}
      </TileGrid>
    </>
  );
}

/** A 3D game on the whole screen: the game underneath, a back button top-left, and a calm exit at the bottom. */
function FullGame({ id, done, back }: { id: Exclude<GameId, 'camel'>; done: () => void; back: () => void }) {
  const ins = useSafeAreaInsets();
  // Android back button: return to the game menu instead of leaving Help.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => { back(); return true; });
    return () => sub.remove();
  }, [back]);
  return (
    <View style={{ flex: 1, backgroundColor: '#0B3318' }}>
      {id === 'runner' && <Runner />}
      {id === 'jumper' && <Jumper />}
      {id === 'stack' && <Stack />}
      {id === 'sort' && <Sort />}
      {id === 'bubbles' && <Bubbles />}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: ins.top + 8, left: 16 }}>
        <RoundBtn icon="back" label="Back to the games" onPress={back} />
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 24, right: 24, bottom: ins.bottom + 18 }}>
        <Btn3D title="I feel calmer now" color="green" onPress={done} />
      </View>
    </View>
  );
}

function GamePage({ id, done, other }: { id: GameId; done: () => void; other: () => void }) {
  const g = GAMES.find(x => x.id === id)!;
  return (
    <>
      <Heading title={g.title} sub={id === 'camel' ? 'Tell Sabr how you feel. He listens, talks back and helps you find a next step.' : undefined} />
      <Companion />
      <Btn3D title="I feel calmer now" color="green" onPress={done} />
      <Btn kind="soft" title="Choose another game" onPress={other} />
    </>
  );
}

// ---------- Bubble game (full screen) ----------
function Bubbles() {
  const { isDark } = useTheme();
  const ins = useSafeAreaInsets();
  const [left, setLeft] = useState(120);
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setLeft(x => Math.max(0, x - 1)), 1000); return () => clearInterval(t); }, []);
  return (
    <>
      <Bubbles2D onPop={() => setN(x => x + 1)} dark={isDark} />
      <View pointerEvents="none" style={{ position: 'absolute', top: ins.top + 16, left: 76, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pill>{n} popped</Pill>
        <Pill>{left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : 'Well done'}</Pill>
      </View>
      <Text pointerEvents="none" style={{ position: 'absolute', top: ins.top + 66, left: 24, right: 24, textAlign: 'center', fontFamily: F.medium, fontSize: 14, color: isDark ? '#A9BFB0' : '#4E6157' }}>
        Tap one bubble at a time and say “SubhanAllah”
      </Text>
    </>
  );
}

function LogUrge({ done }: { done: () => void }) {
  const { update } = useAppState();
  const [place, setPlace] = useState('');
  const [mood, setMood] = useState('');
  const P = ['Bedroom', 'Bathroom', 'School/work', 'Out', 'Other'], M = ['Bored', 'Lonely', 'Stressed', 'Tired', 'Sad', 'Other'];
  return (
    <>
      <Heading title="MashaAllah. You rode the wave." sub="Two taps to help you spot your triggers." />
      <View style={{ gap: 10 }}><T v="b">Where were you?</T><Chips options={P.map(x => [x, x] as [string, string])} value={place} onChange={setPlace} label="Where were you" /></View>
      <View style={{ gap: 10 }}><T v="b">How were you feeling?</T><Chips options={M.map(x => [x, x] as [string, string])} value={mood} onChange={setMood} label="How were you feeling" /></View>
      <Note>Every urge you resist is written as a good deed (Sahih al-Bukhari 6491).</Note>
      <Btn3D title="Save" color="green" onPress={() => { update(x => { x.urges.push({ t: Date.now(), place: place || 'Other', mood: mood || 'Other', won: true }); }); done(); }} />
    </>
  );
}
