import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, GestureResponderEvent, Platform, Text } from 'react-native';
import { Circle, Ellipse, G, Path } from 'react-native-svg';
import { F } from '../../lib/theme';
import { useGameField } from './kit';
import { loadSfx, sfx } from './sfx';
import { Stage2D } from './stage2d';

// Pop the bubbles (2D): soft bubbles rise slowly and sway. Tap one to pop it into a little burst of sparkles,
// and say "SubhanAllah" as it goes. Slow and calm on purpose: there is no timer to beat and no way to lose.

type Bub = { id: number; x: number; y: number; r: number; speed: number; phase: number; pop: number; color: string };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; gold: boolean };
type Word = { id: number; x: number; y: number; a: Animated.Value };

const COLORS = ['#BFE8CF', '#CDEBD8', '#E7F4C9', '#B9E3D9'];

export function Bubbles2D({ onPop, dark }: { onPop: () => void; dark?: boolean }) {
  const { W, H } = useGameField();
  useEffect(() => { loadSfx(); }, []);
  const [words, setWords] = useState<Word[]>([]);
  const wid = useRef(1);
  const sky = dark ? '#0D2A18' : '#E6F5EC';
  const nid = useRef(1);
  const make = (y?: number): Bub => {
    const r = 26 + Math.random() * 30;
    return { id: nid.current++, r, x: r + Math.random() * (W - 2 * r), y: y ?? H + r + Math.random() * 120, speed: 22 + Math.random() * 22, phase: Math.random() * Math.PI * 2, pop: 0, color: COLORS[Math.floor(Math.random() * COLORS.length)] };
  };
  // The bubbles and sparkles, made on the first tick (not while drawing).
  const worldRef = useRef<{ t: number; bubs: Bub[]; sparks: Spark[] } | null>(null);

  const step = (dt: number) => {
    if (!worldRef.current) worldRef.current = { t: 0, bubs: Array.from({ length: 10 }, () => make(Math.random() * H)), sparks: [] };
    const world = worldRef.current;
    world.t += dt;
    world.bubs = world.bubs.map(b => {
      if (b.pop) { b.pop += dt; return b.pop > 0.25 ? make() : b; }
      b.y -= b.speed * dt;
      b.x += Math.sin(world.t * 0.8 + b.phase) * 8 * dt;
      return b.y < -b.r - 10 ? make() : b;
    });
    for (const s of world.sparks) { s.life -= dt; s.vy += 160 * dt; s.x += s.vx * dt; s.y += s.vy * dt; }
    world.sparks = world.sparks.filter(s => s.life > 0);
  };

  const draw = () => {
    const out: React.ReactNode[] = [];
    const world = worldRef.current;
    if (!world) return out;
    // Soft hills at the bottom for a little depth.
    [[0.1, 0.45, '#A8D5B5'], [0.6, 0.55, '#8FC7A0'], [1, 0.4, '#A8D5B5']].forEach(([x, r, c], i) =>
      out.push(<Ellipse key={`h${i}`} cx={W * (x as number)} cy={H + 20} rx={W * (r as number)} ry={110} fill={dark ? '#1F4A31' : (c as string)} />));
    for (const b of world.bubs) {
      const grow = 1 + b.pop * 3, fade = b.pop ? Math.max(0, 1 - b.pop * 4) : 1;
      const wob = Math.sin(world.t * 2 + b.phase) * 0.03;
      out.push(
        <G key={b.id} opacity={fade}>
          <Ellipse cx={b.x} cy={b.y} rx={b.r * grow * (1 + wob)} ry={b.r * grow * (1 - wob)} fill={b.color} opacity={0.55} />
          <Ellipse cx={b.x} cy={b.y} rx={b.r * grow * (1 + wob)} ry={b.r * grow * (1 - wob)} fill="none" stroke="#FFFFFF" strokeWidth={2} opacity={0.6} />
          <Circle cx={b.x - b.r * 0.38 * grow} cy={b.y - b.r * 0.42 * grow} r={b.r * 0.18 * grow} fill="#FFFFFF" opacity={0.9} />
          <Path d={`M${b.x + b.r * 0.3 * grow} ${b.y + b.r * 0.55 * grow} q${b.r * 0.3 * grow} ${-b.r * 0.15 * grow} ${b.r * 0.4 * grow} ${-b.r * 0.5 * grow}`} stroke="#FFFFFF" strokeWidth={2} fill="none" opacity={0.5} strokeLinecap="round" />
        </G>,
      );
    }
    world.sparks.forEach((s, i) => out.push(<Circle key={`k${i}`} cx={s.x} cy={s.y} r={3.5 * Math.max(0.2, s.life / 0.8)} fill={s.gold ? '#F7D27A' : '#FFFFFF'} />));
    return out;
  };

  const tap = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    const world = worldRef.current;
    if (!world) return;
    // The nearest bubble under the finger, with a little extra room for fingers.
    let best: Bub | null = null, bestD = Infinity;
    for (const b of world.bubs) {
      if (b.pop) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < b.r * 1.2 && d < bestD) { best = b; bestD = d; }
    }
    if (!best) return;
    best.pop = 0.0001;
    sfx('pop');
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 90;
      world.sparks.push({ x: best.x, y: best.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.8, gold: i % 3 === 0 });
    }
    onPop();
    const anim = new Animated.Value(0);
    const w = { id: wid.current++, x, y, a: anim };
    setWords(l => [...l.slice(-4), w]);
    Animated.timing(anim, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' })
      .start(() => setWords(l => l.filter(z => z.id !== w.id)));
  };

  return (
    <Stage2D name="bubbles" width={W} height={H} bg={sky} step={step} draw={draw}
      onStartShouldSetResponder={() => true} onResponderGrant={tap}
      accessibilityLabel="Bubbles rising. Tap a bubble to pop it and say SubhanAllah.">
      {words.map(w => (
        <Animated.View key={w.id} pointerEvents="none" style={{ position: 'absolute', left: w.x - 60, top: w.y - 20, width: 120, alignItems: 'center', opacity: w.a.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }), transform: [{ translateY: w.a.interpolate({ inputRange: [0, 1], outputRange: [0, -50] }) }] }}>
          <Text style={{ fontFamily: F.bold, fontSize: 16, color: dark ? '#E6F4EA' : '#0F4D2E' }}>SubhanAllah</Text>
        </Animated.View>
      ))}
    </Stage2D>
  );
}
