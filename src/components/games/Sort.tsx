import React, { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import { kv } from '../../lib/storage';
import { F } from '../../lib/theme';
import { G_COL, Overlay, Pill, SoundButton, useGameField } from './kit';
import { sfx } from './sfx';

// Colour sort: bottles of coloured water. Tap a bottle, then tap another to pour its top colour into it.
// You can pour onto the same colour or into an empty bottle, and only while there is room. Sort every
// colour into its own bottle. No timer and no way to lose: undo and start again as often as you like.
// Rules are plain functions below; every level is checked with a small solver before it is shown.

type Tube = number[]; // colour numbers, bottom first
const CAP = 4;

const COLORS = ['#E0524A', '#F2B84B', '#2E8B57', '#3A7BD5', '#9B6BD3', '#F08FB0', '#7FC8F8', '#8B5E3C', '#4FC1B0'];
const NAMES = ['red', 'gold', 'green', 'blue', 'purple', 'pink', 'sky blue', 'brown', 'teal'];
const KEY = 'anchor.game.sort.level';

const top = (t: Tube) => t[t.length - 1];
/** How many of the same colour sit together at the top of a bottle. */
function topRun(t: Tube) {
  let n = 0;
  for (let i = t.length - 1; i >= 0 && t[i] === top(t); i--) n++;
  return n;
}
export function canPour(tubes: Tube[], from: number, to: number) {
  const a = tubes[from], b = tubes[to];
  return from !== to && a.length > 0 && b.length < CAP && (b.length === 0 || top(b) === top(a));
}
export function pour(tubes: Tube[], from: number, to: number): Tube[] {
  const next = tubes.map(t => t.slice());
  const n = Math.min(topRun(next[from]), CAP - next[to].length);
  for (let k = 0; k < n; k++) next[to].push(next[from].pop()!);
  return next;
}
const full = (t: Tube) => t.length === CAP && t.every(c => c === t[0]);
export const solved = (tubes: Tube[]) => tubes.every(t => t.length === 0 || full(t));

/** A small seeded random generator, so a level is the same puzzle every time it is played. */
function seeded(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

/** Can this puzzle be finished? A depth-first search that remembers positions it has seen; gives up after `limit`. */
function solvable(start: Tube[], limit = 25000) {
  const seen = new Set<string>();
  const key = (ts: Tube[]) => ts.map(t => t.join('')).sort().join('|');
  const stack: Tube[][] = [start];
  while (stack.length) {
    const ts = stack.pop()!;
    if (solved(ts)) return true;
    const k = key(ts);
    if (seen.has(k)) continue;
    seen.add(k);
    if (seen.size > limit) return false;
    for (let i = 0; i < ts.length; i++) {
      if (!ts[i].length || full(ts[i])) continue;
      for (let j = 0; j < ts.length; j++) {
        if (!canPour(ts, i, j)) continue;
        if (!ts[j].length && topRun(ts[i]) === ts[i].length) continue; // moving a one-colour bottle into an empty one changes nothing
        stack.push(pour(ts, i, j));
      }
    }
  }
  return false;
}

/** Level 1 has 3 colours; one more colour every two levels, up to 9. Always two empty bottles. */
export const colourCount = (level: number) => Math.min(COLORS.length, 3 + Math.floor((level - 1) / 2));

export function makeLevel(level: number): Tube[] {
  const n = colourCount(level);
  for (let attempt = 0; attempt < 40; attempt++) {
    const rand = seeded(level * 7919 + attempt * 104729 + 13);
    const units = Array.from({ length: n * CAP }, (_, i) => Math.floor(i / CAP));
    for (let i = units.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [units[i], units[j]] = [units[j], units[i]]; }
    const tubes: Tube[] = Array.from({ length: n }, (_, i) => units.slice(i * CAP, i * CAP + CAP));
    tubes.push([], []);
    if (tubes.some(full)) continue;          // no bottle should start already finished
    if (solvable(tubes)) return tubes;
  }
  // Very unlikely: fall back to a gentle mix that is always solvable (each bottle's top two swapped with the next).
  const tubes: Tube[] = Array.from({ length: n }, (_, i) => [i, i, (i + 1) % n, (i + 1) % n]);
  tubes.push([], []);
  return tubes;
}

/** A small white mark on each colour, so the colours can be told apart without seeing colour. */
function Mark({ c, x, y, s }: { c: number; x: number; y: number; s: number }) {
  const w = '#FFFFFF';
  const o = 0.85;
  switch (c) {
    case 0: return <Circle cx={x} cy={y} r={s * 0.22} fill={w} opacity={o} />;
    case 1: return <Polygon points={Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? s * 0.12 : s * 0.28; return `${x + Math.cos(a) * r},${y + Math.sin(a) * r}`; }).join(' ')} fill={w} opacity={o} />;
    case 2: return <Rect x={x - s * 0.18} y={y - s * 0.18} width={s * 0.36} height={s * 0.36} fill={w} opacity={o} />;
    case 3: return <Polygon points={`${x},${y - s * 0.25} ${x + s * 0.25},${y + s * 0.2} ${x - s * 0.25},${y + s * 0.2}`} fill={w} opacity={o} />;
    case 4: return <Circle cx={x} cy={y} r={s * 0.2} fill="none" stroke={w} strokeWidth={s * 0.08} opacity={o} />;
    case 5: return <Path d={`M${x - s * 0.24} ${y}H${x + s * 0.24}M${x} ${y - s * 0.24}V${y + s * 0.24}`} stroke={w} strokeWidth={s * 0.1} strokeLinecap="round" opacity={o} />;
    case 6: return <G opacity={o}><Circle cx={x - s * 0.13} cy={y} r={s * 0.09} fill={w} /><Circle cx={x + s * 0.13} cy={y} r={s * 0.09} fill={w} /></G>;
    case 7: return <Polygon points={`${x},${y - s * 0.26} ${x + s * 0.22},${y} ${x},${y + s * 0.26} ${x - s * 0.22},${y}`} fill={w} opacity={o} />;
    default: return <Path d={`M${x - s * 0.22} ${y - s * 0.1} Q${x} ${y + s * 0.3} ${x + s * 0.22} ${y - s * 0.1}`} stroke={w} strokeWidth={s * 0.09} fill="none" strokeLinecap="round" opacity={o} />;
  }
}

/** One glass bottle: the water in it, a shine, and a small crescent on top once it holds one colour. */
function Bottle({ tube, w, uh, id }: { tube: Tube; w: number; uh: number; id: string }) {
  const neck = 14, h = neck + CAP * uh + 6, r = w / 2;
  const body = `M2 ${neck} L2 ${h - r} A${r - 2} ${r - 2} 0 0 0 ${w - 2} ${h - r} L${w - 2} ${neck} Z`;
  return (
    <Svg width={w} height={h + 16}>
      <Defs><ClipPath id={id}><Path d={body} /></ClipPath></Defs>
      <G transform="translate(0 16)">
        <G clipPath={`url(#${id})`}>
          <Rect x={0} y={0} width={w} height={h} fill="rgba(255,255,255,0.55)" />
          {tube.map((c, i) => {
            const y = h - 6 - (i + 1) * uh;
            return (
              <G key={i}>
                <Rect x={0} y={y} width={w} height={uh + (i === 0 ? 10 : 0.5)} fill={COLORS[c]} />
                <Mark c={c} x={w / 2} y={y + uh / 2} s={Math.min(w, uh)} />
              </G>
            );
          })}
          <Rect x={w * 0.16} y={neck + 6} width={w * 0.12} height={h - neck - r - 8} rx={w * 0.06} fill="#FFFFFF" opacity={0.35} />
        </G>
        <Path d={body} fill="none" stroke="#FFFFFF" strokeWidth={3} />
        <Path d={body} fill="none" stroke="rgba(15,77,46,0.25)" strokeWidth={1} />
        <Rect x={0} y={neck - 6} width={w} height={6} rx={3} fill="#FFFFFF" />
        {full(tube) && (
          <G>
            <Circle cx={w / 2} cy={-6} r={8} fill={G_COL.amber} />
            <Circle cx={w / 2 + 3.5} cy={-7.5} r={6.6} fill="#E6F5EC" />
          </G>
        )}
      </G>
    </Svg>
  );
}

export function Sort() {
  const { W, H, top: insTop, bottom } = useGameField();
  const [level, setLevel] = useState(1);
  const [tubes, setTubes] = useState<Tube[]>(() => makeLevel(1));
  const [history, setHistory] = useState<Tube[][]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [lifts] = useState(() => Array.from({ length: 12 }, () => new Animated.Value(0))); // one per bottle (at most 11)

  // The level you reached is remembered on the phone.
  useEffect(() => {
    kv.get(KEY).then(v => { const n = Number(v); if (n > 1) { setLevel(n); setTubes(makeLevel(n)); } }).catch(() => {});
  }, []);

  const liftOf = (i: number) => lifts[i];
  const raise = (i: number | null, up: boolean) => {
    if (i === null) return;
    Animated.spring(liftOf(i), { toValue: up ? -18 : 0, useNativeDriver: true, speed: 24, bounciness: 6 }).start();
  };

  const tap = (i: number) => {
    if (won) return;
    if (sel === null) {
      if (!tubes[i].length) return;
      setSel(i); raise(i, true); sfx('swish');
      return;
    }
    if (sel === i) { raise(i, false); setSel(null); return; }
    if (canPour(tubes, sel, i)) {
      const next = pour(tubes, sel, i);
      setHistory(h => [...h.slice(-50), tubes]);
      setTubes(next);
      raise(sel, false); setSel(null);
      if (solved(next)) {
        setWon(true);
        sfx('power');
        kv.set(KEY, String(level + 1)).catch(() => {});
      } else sfx(full(next[i]) ? 'ding' : 'coin');
      return;
    }
    // Can't pour there: pick that bottle instead (if it has water).
    raise(sel, false);
    if (tubes[i].length) { setSel(i); raise(i, true); sfx('swish'); } else setSel(null);
  };

  const undo = () => {
    if (!history.length || won) return;
    raise(sel, false); setSel(null);
    setTubes(history[history.length - 1]);
    setHistory(h => h.slice(0, -1));
  };
  const restart = () => { raise(sel, false); setSel(null); setTubes(makeLevel(level)); setHistory([]); setWon(false); };
  const next = () => { const n = level + 1; setLevel(n); setTubes(makeLevel(n)); setHistory([]); setWon(false); setSel(null); };

  // Layout: one row for up to 6 bottles, otherwise two rows.
  const n = tubes.length;
  const perRow = n <= 6 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const gap = 12;
  const tw = Math.min(58, (W - 40 - gap * (perRow - 1)) / perRow);
  const free = H - insTop - bottom - 260;
  const uh = Math.max(26, Math.min(tw * 1.05, (free / rows - 40) / CAP));
  const name = (t: Tube) => (t.length ? t.map(c => NAMES[c]).join(', ') : 'empty');

  return (
    <View style={{ width: W, height: H, backgroundColor: '#DCEFE3' }}>
      {/* Soft hills at the bottom. */}
      <Svg width={W} height={H} style={{ position: 'absolute' }} pointerEvents="none">
        <Ellipse cx={W * 0.15} cy={H + 30} rx={W * 0.55} ry={150} fill="#C3E0CB" />
        <Ellipse cx={W * 0.9} cy={H + 40} rx={W * 0.5} ry={170} fill="#B5D6BE" />
      </Svg>
      <View pointerEvents="none" style={{ position: 'absolute', top: insTop + 16, left: 76, right: 70, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pill>Level {level}</Pill>
        <Pill dot={G_COL.amber}>{history.length} moves</Pill>
      </View>
      <SoundButton top={insTop + 12} />
      <Text style={{ position: 'absolute', top: insTop + 66, left: 24, right: 24, textAlign: 'center', fontFamily: F.medium, fontSize: 14, color: '#4E6157' }}>
        Tap a bottle, then tap where to pour. One colour in each bottle.
      </Text>

      <View style={{ position: 'absolute', top: insTop + 110, bottom: bottom + 150, left: 0, right: 0, justifyContent: 'center', gap: 28 }}>
        {Array.from({ length: rows }, (_, r) => (
          <View key={r} style={{ flexDirection: 'row', justifyContent: 'center', gap }}>
            {tubes.slice(r * perRow, r * perRow + perRow).map((t, k) => {
              const i = r * perRow + k;
              return (
                <Pressable key={i} onPress={() => tap(i)} hitSlop={6} accessibilityRole="button"
                  accessibilityLabel={`Bottle ${i + 1}: ${name(t)}${sel === i ? ', picked up' : ''}`}>
                  <Animated.View style={{ transform: [{ translateY: liftOf(i) }] }}>
                    <Bottle tube={t} w={tw} uh={uh} id={`b${i}`} />
                  </Animated.View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={{ position: 'absolute', left: 24, right: 24, bottom: bottom + 96, flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
        <SmallBtn label="Undo" onPress={undo} disabled={!history.length || won} />
        <SmallBtn label="Start again" onPress={restart} />
      </View>

      {won && <Overlay title="MashaAllah, all sorted!" lines={[`Level ${level} done in ${history.length} moves.`, level + 1 > 1 && colourCount(level + 1) > colourCount(level) ? 'Next level: one more colour.' : 'Ready for the next one?']} action="Next level" onAction={next} />}
    </View>
  );
}

function SmallBtn({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled}
      style={({ pressed }) => ({ backgroundColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10, opacity: disabled ? 0.45 : pressed ? 0.8 : 1 })}>
      <Text style={{ fontFamily: F.semi, fontSize: 15, color: G_COL.forest }}>{label}</Text>
    </Pressable>
  );
}
