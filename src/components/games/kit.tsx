import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { F } from '../../lib/theme';
import { Icon } from '../Icon';
import { isMuted, loadSfx, onMuted, setMuted } from './sfx';

// Shared pieces for the calming games: a frame loop, keyboard arrows on web, the playfield size,
// the start / game-over card, and the little traveller who runs and jumps.

export const G_COL = { forest: '#022F09', mid: '#235133', moss: '#537552', leaf: '#A8C48D', sage: '#EDF4DF', sage2: '#D7E6C2', amber: '#E9A23B', glow: '#F7D27A', night: '#062E0B' };

/** Calls `step(dt)` every animation frame while `running` is true. dt is in seconds, capped so a slow frame does not jump. */
export function useFrame(step: (dt: number) => void, running: boolean) {
  const ref = useRef(step);
  useEffect(() => { ref.current = step; });
  useEffect(() => {
    if (!running) return;
    let raf = 0, last = 0;
    const tick = (t: number) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      ref.current(dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running]);
}

/** Arrow keys and space on web, so the games can also be played in a browser. */
export function useKeys(onKey: (key: 'left' | 'right' | 'up' | 'down' | 'space', down: boolean) => void) {
  const ref = useRef(onKey);
  useEffect(() => { ref.current = onKey; });
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const map: Record<string, 'left' | 'right' | 'up' | 'down' | 'space'> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', ' ': 'space' };
    const handle = (down: boolean) => (e: KeyboardEvent) => { const k = map[e.key]; if (k) { e.preventDefault(); ref.current(k, down); } };
    const d = handle(true), u = handle(false);
    window.addEventListener('keydown', d); window.addEventListener('keyup', u);
    return () => { window.removeEventListener('keydown', d); window.removeEventListener('keyup', u); };
  }, []);
}

/** Playfield size: the screen width minus the page padding, and a little over half the screen tall. */
export function usePlayfield() {
  const { width, height } = useWindowDimensions();
  const W = Math.min(width - 48, 512);
  const H = Math.round(Math.min(560, Math.max(380, height * 0.56)));
  return { W, H };
}

/** Full-screen playfield: the whole window, plus the safe-area gaps so scores sit below the status bar. */
export function useGameField() {
  const { width, height } = useWindowDimensions();
  const ins = useSafeAreaInsets();
  return { W: width, H: height, top: ins.top, bottom: ins.bottom };
}

/** The start and game-over card that sits over a playfield. */
export function Overlay({ title, lines, action, onAction }: { title: string; lines?: string[]; action: string; onAction: () => void }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(2,47,9,0.35)', padding: 24 }}>
      <View style={{ backgroundColor: '#FFFFFF', borderRadius: 24, padding: 22, gap: 8, alignItems: 'center', width: '100%', maxWidth: 320 }}>
        <Text style={{ fontFamily: F.bold, fontSize: 22, color: G_COL.forest, textAlign: 'center' }}>{title}</Text>
        {lines?.map(l => <Text key={l} style={{ fontFamily: F.regular, fontSize: 15, lineHeight: 21, color: '#445240', textAlign: 'center' }}>{l}</Text>)}
        <Pressable accessibilityRole="button" onPress={onAction}
          style={({ pressed }) => ({ marginTop: 8, height: 52, alignSelf: 'stretch', borderRadius: 17, backgroundColor: G_COL.forest, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1 })}>
          <Text style={{ fontFamily: F.bold, fontSize: 17, color: '#FFFFFF' }}>{action}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** A score pill for the top of a playfield. */
export function Pill({ children, dot }: { children: React.ReactNode; dot?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 }}>
      {dot && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: dot }} />}
      <Text style={{ fontFamily: F.semi, fontSize: 14, color: G_COL.forest }}>{children}</Text>
    </View>
  );
}

/**
 * The traveller: a small figure in a green kufi and tunic. Drawn in a 40 × 60 box with the feet at the bottom.
 * `phase` swings the arms and legs while running; `air` tucks the legs for a jump.
 */
export function TravellerArt({ phase = 0, air = false }: { phase?: number; air?: boolean }) {
  const swing = air ? 0 : Math.sin(phase) * 8;
  const leg = (dx: number, s: number) => `M${20 + dx} 40 L${20 + dx + s} ${air ? 50 : 57}`;
  return (
    <G>
      <Ellipse cx={20} cy={59} rx={11} ry={2.5} fill="rgba(0,0,0,0.18)" />
      <Path d={leg(-4, swing)} stroke={G_COL.forest} strokeWidth={5} strokeLinecap="round" />
      <Path d={leg(4, -swing)} stroke={G_COL.forest} strokeWidth={5} strokeLinecap="round" />
      <Path d="M10 26 Q20 20 30 26 L31 42 Q20 45 9 42 Z" fill={G_COL.mid} />
      <Path d={`M11 28 L${5 - swing * 0.4} ${36 + swing * 0.3}`} stroke={G_COL.mid} strokeWidth={4.5} strokeLinecap="round" />
      <Path d={`M29 28 L${35 + swing * 0.4} ${36 - swing * 0.3}`} stroke={G_COL.mid} strokeWidth={4.5} strokeLinecap="round" />
      <Circle cx={20} cy={15} r={9} fill="#C68B59" />
      <Path d="M11 13 Q20 2 29 13 Z" fill={G_COL.sage} />
      <Rect x={11} y={12} width={18} height={2.5} rx={1} fill={G_COL.leaf} />
      <Circle cx={17} cy={16.5} r={1.2} fill={G_COL.forest} />
      <Circle cx={23} cy={16.5} r={1.2} fill={G_COL.forest} />
      <Path d="M17.5 20 Q20 22 22.5 20" stroke={G_COL.forest} strokeWidth={1.2} fill="none" strokeLinecap="round" />
    </G>
  );
}

/** Stand-alone traveller, for menus. */
export function Traveller({ size = 40 }: { size?: number }) {
  return <Svg width={size * (40 / 60)} height={size} viewBox="0 0 40 60"><TravellerArt /></Svg>;
}

/** The sound on/off button for a game's top-right corner. Also loads the sounds the first time a game opens. */
export function SoundButton({ top = 16, right = 16 }: { top?: number; right?: number }) {
  const [m, setM] = useState(isMuted);
  useEffect(() => { loadSfx(); return onMuted(setM); }, []);
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: !m }} accessibilityLabel="Game sounds" onPress={() => setMuted(!m)} hitSlop={8}
      style={({ pressed }) => ({ position: 'absolute', top, right, width: 40, height: 40, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center', transform: [{ scale: pressed ? 0.9 : 1 }] })}>
      <Icon name={m ? 'mute' : 'volume'} color={G_COL.forest} size={20} />
    </Pressable>
  );
}
