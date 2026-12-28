import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { createAudioPlayer, RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { F } from '../../lib/theme';
import { useAppState } from '../../lib/store';
import { askSabr, ChatTurn } from '../../lib/sabr';
import { listener } from '../../lib/listen';
import { Icon } from '../Icon';
import { Input } from '../ui';
import { G_COL, usePlayfield } from './kit';

// Sabr the camel: a friendly companion you can chat with. He shows he's listening (typing dots),
// answers out loud, and helps you find a next step. Replies come from Claude through Anchor's
// server (see src/lib/sabr.ts). You can also tap him, give him a date, or hold the button and
// talk: he repeats it in a funny high voice. Voice recordings never leave the phone.

const LINES = ['SubhanAllah!', 'You are stronger than this urge.', 'Have you had some water today?', 'Say “Alhamdulillah” with me!', 'That tickles!', 'Sabr means patience. Like me!', 'Let’s take a slow breath together.', 'Allah is with the patient.'];
const MAX_MS = 8000;
const HELLO = 'Assalamu alaykum! I’m Sabr. Tell me how you’re feeling, and I’ll listen.';

export function Camel({ mouth, blink, happy, width = 250 }: { mouth: number; blink: boolean; happy: boolean; width?: number }) {
  return (
    <Svg width={width} height={(width * 220) / 250} viewBox="0 0 250 220">
      <Ellipse cx={125} cy={208} rx={90} ry={8} fill="rgba(2,47,9,0.15)" />
      {/* legs */}
      {[70, 95, 150, 175].map(x => <Rect key={x} x={x} y={150} width={14} height={56} rx={7} fill="#B07A45" />)}
      {/* body and hump */}
      <Path d="M52 150 Q50 104 92 100 Q110 52 140 58 Q170 64 176 104 Q206 112 198 152 Q130 172 52 150 Z" fill="#D29A5C" />
      <Path d="M100 98 Q118 66 140 68" stroke="#E7B97F" strokeWidth={6} fill="none" strokeLinecap="round" />
      {/* saddle blanket in Anchor green */}
      <Path d="M108 92 Q140 84 168 98 L164 128 Q138 120 112 126 Z" fill={G_COL.mid} />
      <Path d="M112 122 Q138 116 164 124" stroke={G_COL.amber} strokeWidth={3} fill="none" />
      {/* tail */}
      <Path d="M54 120 Q40 128 44 146" stroke="#B07A45" strokeWidth={5} fill="none" strokeLinecap="round" />
      {/* neck and head */}
      <Path d="M176 116 Q192 70 200 50 L222 56 Q212 92 196 130 Z" fill="#D29A5C" />
      <G transform="translate(212 46)">
        <Ellipse cx={0} cy={0} rx={30} ry={22} fill="#D29A5C" />
        <Ellipse cx={18} cy={8} rx={16} ry={12} fill="#E7B97F" />
        <Ellipse cx={-14} cy={-22} rx={6} ry={9} fill="#B07A45" />
        <Ellipse cx={4} cy={-22} rx={6} ry={9} fill="#B07A45" />
        {blink
          ? <Path d="M-10 -6 L-2 -6" stroke={G_COL.forest} strokeWidth={3} strokeLinecap="round" />
          : <G><Circle cx={-6} cy={-6} r={6} fill="#FFFFFF" /><Circle cx={-4} cy={-5} r={3.5} fill={G_COL.forest} /><Circle cx={-3} cy={-7} r={1.2} fill="#FFFFFF" /></G>}
        <Ellipse cx={24} cy={4} rx={2} ry={1.5} fill="#8A5A2E" />
        {/* mouth opens with `mouth` (0..1) */}
        <Path d={`M10 ${14} Q20 ${14 + 4 + mouth * 10} 30 ${13}`} stroke={G_COL.forest} strokeWidth={2.5} fill={mouth > 0.2 ? '#7A2E2E' : 'none'} strokeLinecap="round" />
        {happy && <G><Circle cx={-18} cy={6} r={5} fill="#F2A07B" opacity={0.6} /></G>}
      </G>
    </Svg>
  );
}

/** Three dots that pulse while Sabr is thinking, so you know he heard you. */
function Typing() {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN(x => (x + 1) % 4), 350);
    return () => clearInterval(id);
  }, []);
  return (
    <View accessibilityLabel="Sabr is typing" style={{ flexDirection: 'row', gap: 6, paddingVertical: 6, paddingHorizontal: 4 }}>
      {[0, 1, 2].map(i => <View key={i} style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: G_COL.forest, opacity: i < n ? 0.9 : 0.25 }} />)}
    </View>
  );
}

function Bubble({ turn }: { turn: ChatTurn }) {
  const mine = turn.role === 'user';
  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '85%', backgroundColor: mine ? G_COL.forest : G_COL.sage, borderRadius: 18, borderBottomRightRadius: mine ? 6 : 18, borderBottomLeftRadius: mine ? 18 : 6, paddingHorizontal: 14, paddingVertical: 10 }}>
      <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: mine ? '#FFFFFF' : G_COL.forest }}>{turn.content}</Text>
    </View>
  );
}

export function Companion() {
  const { W } = usePlayfield();
  const { s, update } = useAppState();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const player = useRef<AudioPlayer | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [say, setSay] = useState(HELLO);
  // listening = recording for the funny voice; hearing = turning your speech into words for a chat reply
  const [mode, setMode] = useState<'idle' | 'listening' | 'hearing' | 'talking' | 'chewing' | 'thinking'>('idle');
  const heard = useRef({ text: '', failed: false });
  const [mouth, setMouth] = useState(0);
  const [blink, setBlink] = useState(false);
  const [hearts, setHearts] = useState(0);
  const [bounce] = useState(() => new Animated.Value(0));
  const stopTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [askConsent, setAskConsent] = useState(false);

  // Blink every few seconds.
  useEffect(() => {
    const id = setInterval(() => { setBlink(true); setTimeout(() => setBlink(false), 160); }, 3200);
    return () => clearInterval(id);
  }, []);
  // Move the mouth while he talks or chews.
  const moving = playing || speaking || mode === 'chewing';
  useEffect(() => {
    if (!moving) return;
    const id = setInterval(() => setMouth(m => (m > 0.4 ? 0.1 : 0.6 + Math.random() * 0.4)), playing ? 110 : speaking ? 150 : 220);
    return () => { clearInterval(id); setMouth(0); };
  }, [moving, playing, speaking]);
  // Stop talking and listening, and free the last playback, when leaving the game.
  useEffect(() => () => { player.current?.release(); void Speech.stop(); listener.abort(); }, []);

  const hop = () => Animated.sequence([
    Animated.timing(bounce, { toValue: 1, duration: 160, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
    Animated.timing(bounce, { toValue: 0, duration: 260, easing: Easing.bounce, useNativeDriver: Platform.OS !== 'web' }),
  ]).start();

  const speak = (text: string) => {
    if (muted) return;
    void Speech.stop();
    Speech.speak(text, {
      pitch: 1.2, rate: 0.95,
      onStart: () => setSpeaking(true),
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const tapCamel = () => { hop(); setHearts(h => h + 1); const line = LINES[Math.floor(Math.random() * LINES.length)]; setSay(line); speak(line); };
  const feed = () => {
    hop(); setHearts(h => h + 2); setMode('chewing'); setSay('Mmm, a date! JazakAllahu khayran.');
    setTimeout(() => setMode(m => (m === 'chewing' ? 'idle' : m)), 1600);
  };

  // ---------- chat ----------
  const send = async (said?: string, agreed = false) => {
    const text = (said ?? draft).trim();
    if (!text || mode === 'thinking') return;
    // Ask first. Spoken words wait in the text box until the person agrees.
    if (!s.sabrConsent && !agreed) { setDraft(text); setAskConsent(true); return; }
    const history: ChatTurn[] = [...chat, { role: 'user', content: text }];
    setChat(history); setDraft(''); setMode('thinking'); setSay('');
    void Speech.stop();
    const res = await askSabr(history, s.profile.age);
    setMode('idle');
    setSay(res.reply);
    // Failed replies are shown but not kept as Sabr's words in the conversation.
    if (res.ok) setChat(h => [...h, { role: 'assistant', content: res.reply }]);
    hop();
    speak(res.reply);
  };
  const agree = () => {
    update(d => { d.sabrConsent = true; });
    setAskConsent(false);
    void send(draft, true);
  };

  // ---------- talk to Sabr (speech to text, then a chat reply) ----------
  const talk = async () => {
    if (mode === 'hearing') { listener.stop(); return; } // tap again to finish
    if (mode === 'thinking' || mode === 'listening') return;
    if (!listener.available()) {
      setSay('To talk to me out loud you need the full Anchor app (it doesn’t work in Expo Go). For now, type to me below.');
      return;
    }
    void Speech.stop();
    heard.current = { text: '', failed: false };
    setMode('hearing'); setSay('I’m listening…');
    await listener.listen({
      onPartial: t => setSay(t ? `“${t}”` : 'I’m listening…'),
      onFinal: t => { heard.current.text = t; },
      onError: code => {
        heard.current.failed = true;
        setMode('idle');
        setSay(
          code === 'not-allowed' ? (Platform.OS === 'web' ? 'I can’t hear you. Please allow the microphone for this page in your browser.' : 'I can’t hear you. Please allow the microphone for Anchor in your phone settings.')
            : code === 'no-speech' || code === 'speech-timeout' ? 'I didn’t hear anything. Tap the button and talk to me.'
              : code === 'network' ? 'I need the internet to understand speech on this phone. You can type to me instead.'
                : code === 'aborted' ? HELLO
                  : 'My ears aren’t working right now. You can type to me instead.',
        );
      },
      onEnd: () => {
        setMode(m => (m === 'hearing' ? 'idle' : m));
        if (heard.current.failed) return;
        if (heard.current.text) void send(heard.current.text);
        else setSay('I didn’t catch that. Tap the button and try again.');
      },
    });
  };

  // ---------- funny voice ----------
  const startTalk = async () => {
    if (mode === 'listening' || mode === 'thinking' || mode === 'hearing') return;
    void Speech.stop();
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) { setSay('I can’t hear you. Please allow the microphone in your phone settings.'); return; }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setMode('listening'); setSay('I’m listening…');
      stopTimer.current = setTimeout(() => { void endTalk(); }, MAX_MS);
    } catch {
      setSay('My ears aren’t working right now. Try again in a moment.');
      setMode('idle');
    }
  };
  const endTalk = async () => {
    if (stopTimer.current) { clearTimeout(stopTimer.current); stopTimer.current = null; }
    if (!recorder.isRecording) return;
    try {
      const seconds = recorder.currentTime;
      await recorder.stop();
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      const uri = recorder.uri;
      if (!uri || seconds < 0.4) { setMode('idle'); setSay('Hold the button a little longer while you talk.'); return; }
      player.current?.release();
      const p = createAudioPlayer({ uri });
      p.shouldCorrectPitch = false; // let the pitch rise with the speed: that is the funny voice
      p.setPlaybackRate(1.75);
      p.addListener('playbackStatusUpdate', st => {
        setPlaying(st.playing);
        if (st.didJustFinish) { setPlaying(false); setMode('idle'); setSay(LINES[Math.floor(Math.random() * LINES.length)]); }
      });
      player.current = p;
      p.play();
      hop(); setHearts(h => h + 1); setMode('talking'); setSay('');
    } catch {
      setMode('idle'); setSay('Oops, I missed that. Say it again?');
    }
  };

  const ty = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -22] });
  return (
    <View style={{ width: W, alignSelf: 'center', gap: 14 }}>
      <View style={{ borderRadius: 28, backgroundColor: G_COL.sage, alignItems: 'center', paddingTop: 16, paddingBottom: 8, overflow: 'hidden' }}>
        <View style={{ flexDirection: 'row', alignSelf: 'stretch', justifyContent: 'space-between', paddingHorizontal: 14 }}>
          <Pressable accessibilityRole="button" accessibilityLabel={muted ? 'Let Sabr speak out loud' : 'Stop Sabr speaking out loud'} hitSlop={8}
            onPress={() => { if (!muted) void Speech.stop(); setMuted(m => !m); }}
            style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={muted ? 'mute' : 'volume'} color={G_COL.forest} size={18} />
          </Pressable>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
            <Icon name="heart" color={G_COL.amber} size={16} /><Text style={{ fontFamily: F.semi, fontSize: 14, color: G_COL.forest }}>{hearts}</Text>
          </View>
        </View>
        <View style={{ minHeight: 64, justifyContent: 'center', paddingHorizontal: 18 }}>
          {(mode === 'thinking' || !!say) && (
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10, maxWidth: W - 40 }}>
              {mode === 'thinking'
                ? <Typing />
                : <Text accessibilityLiveRegion="polite" style={{ fontFamily: F.medium, fontSize: 16, lineHeight: 22, color: G_COL.forest, textAlign: 'center' }}>{say}</Text>}
            </View>
          )}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Sabr the camel. Tap him." onPress={tapCamel}>
          <Animated.View style={{ transform: [{ translateY: ty }] }}>
            <Camel mouth={mode === 'listening' ? 0 : mouth} blink={blink || mode === 'thinking'} happy={hearts > 3} />
          </Animated.View>
        </Pressable>
        {mode === 'listening' && <Text style={{ fontFamily: F.semi, fontSize: 14, color: G_COL.mid }}>Recording… let go when you finish</Text>}
      </View>

      {chat.length > 0 && (
        <View style={{ gap: 8 }}>
          {chat.slice(-6).map((t, i) => <Bubble key={`${chat.length}-${i}`} turn={t} />)}
        </View>
      )}

      {askConsent ? (
        <View style={{ backgroundColor: G_COL.sage, borderRadius: 20, padding: 16, gap: 12 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 16, color: G_COL.forest }}>Before you chat</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: '#445240' }}>
            Sabr’s answers are written by an AI (Claude, made by Anthropic). Your messages (typed, or spoken and turned into words by your phone) travel over the internet to write each reply.
            Your name, email and private answers are not sent, and the chat isn’t saved on this phone. Sabr is not a counsellor:
            for real danger call 0800 678 678.
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable accessibilityRole="button" onPress={agree}
              style={({ pressed }) => ({ flex: 1, height: 50, borderRadius: 14, backgroundColor: G_COL.forest, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ fontFamily: F.bold, fontSize: 16, color: '#FFFFFF' }}>I agree</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => setAskConsent(false)}
              style={({ pressed }) => ({ flex: 1, height: 50, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
              <Text style={{ fontFamily: F.bold, fontSize: 16, color: G_COL.forest }}>Not now</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <Input value={draft} onChangeText={setDraft} placeholder="Tell Sabr how you feel…" accessibilityLabel="Message to Sabr"
          maxLength={600} returnKeyType="send" onSubmitEditing={() => { void send(); }} editable={mode !== 'thinking'}
          right="send" rightLabel="Send to Sabr" onRight={() => { void send(); }} />
      )}

      <Pressable accessibilityRole="button" accessibilityLabel={mode === 'hearing' ? 'Stop talking to Sabr' : 'Talk to Sabr: he listens and answers'} onPress={() => { void talk(); }}
        style={({ pressed }) => ({ height: 59, borderRadius: 17, backgroundColor: mode === 'hearing' ? G_COL.mid : G_COL.forest, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
        <Icon name="mic" color="#FFFFFF" size={20} />
        <Text style={{ fontFamily: F.bold, fontSize: 17, color: '#FFFFFF' }}>{mode === 'hearing' ? 'Listening… tap when done' : 'Tap and talk to Sabr'}</Text>
      </Pressable>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Hold and talk: Sabr repeats it in a funny voice" onPressIn={startTalk} onPressOut={endTalk}
          style={({ pressed }) => ({ flex: 1, height: 59, borderRadius: 17, backgroundColor: mode === 'listening' ? G_COL.leaf : G_COL.sage, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.97 : 1 }] })}>
          <Text style={{ fontFamily: F.bold, fontSize: 17, color: G_COL.forest }}>{mode === 'listening' ? 'Recording…' : 'Funny voice'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={feed}
          style={({ pressed }) => ({ flex: 1, height: 59, borderRadius: 17, backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: G_COL.sage2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: F.bold, fontSize: 17, color: G_COL.forest }}>Give a date</Text>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', justifyContent: 'center' }}>
        <Icon name="lock" color="#445240" size={14} />
        <Text style={{ flex: 1, fontFamily: F.regular, fontSize: 13, lineHeight: 18, color: '#445240' }}>When you talk to Sabr, your phone turns your voice into words and only the words go to his AI. Funny-voice recordings never leave this phone.</Text>
      </View>
    </View>
  );
}
