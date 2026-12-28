import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, ScrollViewInstance, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RoundBtn, T, goBack, inputColors, noOutline, softShadow } from '../../components/ui';
import { PageBackdrop, SCENE } from '../../components/scene/Scene';
import { Icon, IconName } from '../../components/Icon';
import { SvgXml } from 'react-native-svg';
import { WELCOME_SVG } from '../../assets/art';
import { DuoIcon, type Tone } from '../../components/soft';
import { F, useTheme } from '../../lib/theme';
import { useAppState } from '../../lib/store';
import { askAi } from '../../lib/aiChat';
import type { ChatTurn } from '../../lib/sabr';

// "Ask AI": a chat with ChatGPT (OpenAI) through Anchor's server (src/lib/aiChat.ts). The person
// agrees first. The chat lives only in memory: nothing is saved on the phone or on Anchor's server.

/** Suggestion chips above the input: a short label and the question it sends. */
const STARTERS: { label: string; icon: IconName; tone: Tone; q: string }[] = [
  { label: 'Urge right now', icon: 'bolt', tone: 'rose', q: 'I have a strong urge right now. What can I do?' },
  { label: 'I slipped', icon: 'heart', tone: 'gold', q: 'I slipped today and I feel terrible.' },
  { label: 'Pray on time', icon: 'mosque', tone: 'green', q: 'How can I build a habit of praying on time?' },
  { label: 'Can’t sleep', icon: 'moon', tone: 'lilac', q: 'I can’t sleep and my mind keeps racing.' },
];

function Dots({ color }: { color: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN(x => (x + 1) % 4), 350);
    return () => clearInterval(id);
  }, []);
  return (
    <View accessibilityLabel="The AI is writing" style={{ flexDirection: 'row', gap: 6, paddingVertical: 6 }}>
      {[0, 1, 2].map(i => <View key={i} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color, opacity: i < n ? 0.9 : 0.25 }} />)}
    </View>
  );
}

export default function Assistant() {
  const { c, isDark } = useTheme();
  const { s, update } = useAppState();
  const [chat, setChat] = useState<ChatTurn[]>([]);
  const [note, setNote] = useState('');
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [askConsent, setAskConsent] = useState(false);
  const scroll = useRef<ScrollViewInstance>(null);

  const send = async (said?: string, agreed = false) => {
    const text = (said ?? draft).trim();
    if (!text || busy) return;
    if (!s.aiConsent && !agreed) { setDraft(text); setAskConsent(true); return; }
    const history: ChatTurn[] = [...chat, { role: 'user', content: text }];
    setChat(history); setDraft(''); setNote(''); setBusy(true);
    const res = await askAi(history, s.profile.age);
    setBusy(false);
    // Failed replies are shown as a note, not kept as the AI's words in the conversation.
    if (res.ok) setChat(h => [...h, { role: 'assistant', content: res.reply }]);
    else setNote(res.reply);
  };
  const agree = () => {
    update(d => { d.aiConsent = true; });
    setAskConsent(false);
    void send(draft, true);
  };

  const bubble = (t: ChatTurn, i: number) => {
    const mine = t.role === 'user';
    return (
      <View key={i} style={{ alignItems: mine ? 'flex-end' : 'flex-start' }}>
        <View style={[{ maxWidth: '86%', backgroundColor: mine ? SCENE.deep : c.card, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 20, borderBottomRightRadius: mine ? 6 : 20, borderBottomLeftRadius: mine ? 20 : 6, borderWidth: mine ? 0 : 1, borderColor: c.line }, !mine && softShadow]}>
          <Text selectable style={{ fontFamily: F.regular, fontSize: 15.5, lineHeight: 22, color: mine ? '#FFFFFF' : c.ink }}>{t.content}</Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right', 'bottom']} style={{ flex: 1, backgroundColor: c.bg }}>
      <PageBackdrop night={isDark} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 24, paddingVertical: 12 }}>
          <RoundBtn icon="back" label="Back" onPress={() => goBack('/messages')} />
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: SCENE.deep, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="spark" color="#FFFFFF" size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <T v="h3" style={{ fontFamily: F.bold }}>Ask AI</T>
            <T v="small">ChatGPT · not a person or a scholar</T>
          </View>
          {chat.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Start a new chat" hitSlop={8} onPress={() => { setChat([]); setNote(''); }}>
              <Icon name="reset" color={c.mute} size={20} />
            </Pressable>
          )}
        </View>

        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, paddingVertical: 8, gap: 12 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
          {chat.length === 0 && (
            <View style={{ alignItems: 'center', gap: 14, paddingTop: 36, paddingBottom: 12 }}>
              <View style={{ width: 240, height: 190, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ position: 'absolute', width: 170, height: 170, borderRadius: 85, backgroundColor: isDark ? 'rgba(127,214,164,0.10)' : 'rgba(220,239,227,0.9)' }} />
                <SvgXml xml={WELCOME_SVG} width={112} height={128} />
                <View style={{ position: 'absolute', left: 14, top: 22 }}><DuoIcon name="book" tone="teal" size={40} /></View>
                <View style={{ position: 'absolute', right: 10, top: 10 }}><DuoIcon name="heart" tone="rose" size={36} /></View>
                <View style={{ position: 'absolute', right: 22, bottom: 18 }}><DuoIcon name="sun" tone="gold" size={34} /></View>
              </View>
              <Text style={{ fontFamily: F.bold, fontSize: 28, lineHeight: 34, color: c.ink, textAlign: 'center' }}>Assalamu alaykum,{'\n'}how can I help you?</Text>
              <Text style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: c.mute, textAlign: 'center', maxWidth: 300 }}>
                Talk through an urge, a slip, a low mood or any question. For Qur’an and hadith, Anchor shows you checked texts.
              </Text>
            </View>
          )}
          {chat.map(bubble)}
          {busy && (
            <View style={{ alignItems: 'flex-start' }}>
              <View style={{ backgroundColor: c.card, borderRadius: 20, borderBottomLeftRadius: 6, paddingHorizontal: 16, paddingVertical: 8, borderWidth: 1, borderColor: c.line }}>
                <Dots color={c.mid} />
              </View>
            </View>
          )}
          {!!note && (
            <View style={{ backgroundColor: c.sage, borderRadius: 16, padding: 14, flexDirection: 'row', gap: 10 }}>
              <Icon name="info" color={c.mid} size={18} />
              <Text style={{ flex: 1, fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: c.ink }}>{note}</Text>
            </View>
          )}
          <Text style={{ fontFamily: F.regular, fontSize: 12.5, lineHeight: 18, color: c.mute, textAlign: 'center', marginTop: 6 }}>
            AI can make mistakes. In danger? Call 0800 678 678 (free) or 112.
          </Text>
        </ScrollView>

        {askConsent ? (
          <View style={[{ margin: 16, backgroundColor: c.card, borderRadius: 22, padding: 18, gap: 12, borderWidth: 1, borderColor: c.line }, softShadow]}>
            <Text style={{ fontFamily: F.bold, fontSize: 17, color: c.ink }}>Before you chat</Text>
            <Text style={{ fontFamily: F.regular, fontSize: 14, lineHeight: 20, color: c.mute }}>
              Answers are written by an AI (ChatGPT, made by OpenAI). Your messages travel over the internet to OpenAI to write each reply.
              Your name, email and private answers are not sent, and the chat isn’t saved on this phone. The AI is not a counsellor or a scholar:
              for real danger call 0800 678 678.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable accessibilityRole="button" onPress={agree}
                style={({ pressed }) => ({ flex: 1, height: 50, borderRadius: 16, backgroundColor: SCENE.deep, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
                <Text style={{ fontFamily: F.bold, fontSize: 16, color: '#FFFFFF' }}>I agree</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={() => setAskConsent(false)}
                style={({ pressed }) => ({ flex: 1, height: 50, borderRadius: 16, backgroundColor: c.sage, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
                <Text style={{ fontFamily: F.bold, fontSize: 16, color: c.ink }}>Not now</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 12, gap: 10 }}>
            {chat.length === 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8, paddingHorizontal: 4, paddingVertical: 4 }}>
                {STARTERS.map(st => (
                  <Pressable key={st.label} accessibilityRole="button" accessibilityLabel={st.q} onPress={() => { void send(st.q); }}
                    style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.card, borderRadius: 999, paddingLeft: 6, paddingRight: 14, paddingVertical: 6, transform: [{ scale: pressed ? 0.96 : 1 }] }, softShadow]}>
                    <DuoIcon name={st.icon} tone={st.tone} size={30} round />
                    <Text style={{ fontFamily: F.semi, fontSize: 14, color: c.ink }}>{st.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <View style={[{ backgroundColor: c.card, borderRadius: 24, borderWidth: 1.5, borderColor: isDark ? c.line : '#CFE9D9', padding: 12, paddingLeft: 16, gap: 8 }, softShadow]}>
              <TextInput value={draft} onChangeText={setDraft} placeholder="Ask anything…" placeholderTextColor={c.mute} multiline maxLength={1500}
                editable={!busy} accessibilityLabel="Message to the AI" {...inputColors(c.ink)}
                style={[{ minHeight: 44, maxHeight: 130, fontFamily: F.regular, fontSize: 16, color: c.ink, paddingVertical: 6 }, noOutline]} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <DuoIcon name="spark" tone="green" size={34} round />
                  <View style={{ justifyContent: 'center' }}><Text style={{ fontFamily: F.medium, fontSize: 12.5, color: c.mute }}>ChatGPT · not a scholar</Text></View>
                </View>
                <RoundBtn icon="send" label="Send" bg={SCENE.deep} color="#FFFFFF" size={42} onPress={() => { void send(); }} />
              </View>
            </View>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
