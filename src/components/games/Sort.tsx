import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import { kv } from '../../lib/storage';
import { F } from '../../lib/theme';
import { G_COL, Overlay, Pill, SoundButton, useGameField } from './kit';
import { sfx } from './sfx';

// Colour sort: bottles of coloured water. Tap a bottle, then tap another to pour its top colour into it.
// You can pour onto the same colour or into an empty bottle, and only while there is room. The bottle flies over,
// tips and pours: you see the water fall in. Sort every colour into its own bottle. No timer and no way to lose: undo and start again as often as you like.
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

type Layer = { c: number; amt: number }; // a colour and how many units of it (can be a fraction while pouring)
const NECK = 14, PAD = 16; // the neck above the water, and room above the bottle for the crescent

const bottleH = (uh: number) => PAD + NECK + CAP * uh + 6;
const asLayers = (t: Tube): Layer[] => t.map(c => ({ c, amt: 1 }));

/**
 * One glass bottle. `tilt` is how far the bottle is turned (degrees): the water inside stays level with the
 * ground, as real water does, and spreads along the glass when the bottle lies over.
 */
function Bottle({ layers, done, w, uh, id, tilt = 0 }: { layers: Layer[]; done: boolean; w: number; uh: number; id: string; tilt?: number }) {
  const h = NECK + CAP * uh + 6, r = w / 2;
  const body = `M2 ${NECK} L2 ${h - r} A${r - 2} ${r - 2} 0 0 0 ${w - 2} ${h - r} L${w - 2} ${NECK} Z`;
  const cx = w / 2, cy = (NECK + h) / 2;
  // How the water looks when tipped: the surface stays flat, and the same water makes a thinner layer
  // because the bottle is lying over (its long side is now the width).
  const k = Math.abs(Math.sin((tilt * Math.PI) / 180));
  const along = h - NECK;
  const unit = uh * (w / (w * (1 - k) + along * k));
  const base = (h - 6 - cy) * (1 - k) + (w / 2 - 2) * k; // how far below the centre the water starts
  const bands: React.ReactNode[] = [];
  const shown = layers.filter(l => l.amt > 0.001);
  for (let i = 0, y = cy + base; i < shown.length; i++) {
    const hh = shown[i].amt * unit;
    y -= hh;
    bands.push(<Rect key={i} x={-w * 2} y={y} width={w * 5} height={hh + (i === 0 ? h : 0.6)} fill={COLORS[shown[i].c]} />);
  }
  return (
    <Svg width={w} height={h + PAD}>
      <Defs><ClipPath id={id}><Path d={body} /></ClipPath></Defs>
      <G transform={`translate(0 ${PAD})`}>
        <G clipPath={`url(#${id})`}>
          <Rect x={0} y={0} width={w} height={h} fill="rgba(255,255,255,0.55)" />
          <G transform={`rotate(${-tilt} ${cx} ${cy})`}>{bands}</G>
          <Rect x={w * 0.16} y={NECK + 6} width={w * 0.12} height={h - NECK - r - 8} rx={w * 0.06} fill="#FFFFFF" opacity={0.35} />
        </G>
        <Path d={body} fill="none" stroke="#FFFFFF" strokeWidth={3} />
        <Path d={body} fill="none" stroke="rgba(15,77,46,0.25)" strokeWidth={1} />
        <Rect x={0} y={NECK - 6} width={w} height={6} rx={3} fill="#FFFFFF" />
        {done && (
          <G>
            <Circle cx={w / 2} cy={-6} r={8} fill={G_COL.amber} />
            <Circle cx={w / 2 + 3.5} cy={-7.5} r={6.6} fill="#E6F5EC" />
          </G>
        )}
      </G>
    </Svg>
  );
}

type Pouring = { from: number; to: number; n: number; c: number; before: Tube[]; after: Tube[] };
const MOVE = 300, BACK = 280, PER_UNIT = 230; // milliseconds
const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function Sort() {
  const { W, H, top: insTop, bottom } = useGameField();
  const [level, setLevel] = useState(1);
  const [tubes, setTubes] = useState<Tube[]>(() => makeLevel(1));
  const [history, setHistory] = useState<Tube[][]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [won, setWon] = useState(false);
  const [pouring, setPouring] = useState<Pouring | null>(null);
  const [elapsed, setElapsed] = useState(0); // milliseconds into the current pour

  // The level you reached is remembered on the phone.
  useEffect(() => {
    kv.get(KEY).then(v => { const n = Number(v); if (n > 1) { setLevel(n); setTubes(makeLevel(n)); } }).catch(() => {});
  }, []);

  // Layout: one row for up to 6 bottles, otherwise two rows, centred in the space between the top and the buttons.
  const n = tubes.length;
  const perRow = n <= 6 ? n : Math.ceil(n / 2);
  const rows = Math.ceil(n / perRow);
  const gap = 12, rowGap = 28;
  const tw = Math.min(58, (W - 40 - gap * (perRow - 1)) / perRow);
  const areaTop = insTop + 120, areaBottom = H - bottom - 150;
  const uh = Math.max(24, Math.min(tw * 1.05, ((areaBottom - areaTop - rowGap * (rows - 1)) / rows - PAD - NECK - 6) / CAP));
  const BH = bottleH(uh);
  const startY = areaTop + Math.max(0, (areaBottom - areaTop - (rows * BH + (rows - 1) * rowGap)) / 2);
  const slot = (i: number) => {
    const r = Math.floor(i / perRow), k = i - r * perRow;
    const cnt = Math.min(perRow, n - r * perRow);
    const x0 = (W - (cnt * tw + (cnt - 1) * gap)) / 2;
    return { x: x0 + k * (tw + gap), y: startY + r * (BH + rowGap) };
  };

  // The pour runs on its own clock; when it ends, the new bottles are kept.
  useEffect(() => {
    if (!pouring) return;
    const total = MOVE + PER_UNIT * pouring.n + BACK;
    let raf = 0, alive = true;
    const begin = Date.now();
    const tick = () => {
      if (!alive) return;
      const t = Date.now() - begin;
      setElapsed(t);
      if (t >= total) {
        const next = pouring.after;
        setTubes(next);
        setPouring(null);
        if (solved(next)) {
          setWon(true);
          sfx('power');
          kv.set(KEY, String(level + 1)).catch(() => {});
        } else if (full(next[pouring.to])) sfx('ding');
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [pouring, level]);

  const tap = (i: number) => {
    if (won || pouring) return;
    if (sel === null) {
      if (!tubes[i].length) return;
      setSel(i); sfx('swish');
      return;
    }
    if (sel === i) { setSel(null); return; }
    if (canPour(tubes, sel, i)) {
      const after = pour(tubes, sel, i);
      setHistory(h => [...h.slice(-50), tubes]);
      setPouring({ from: sel, to: i, n: after[i].length - tubes[i].length, c: top(tubes[sel]), before: tubes, after });
      setElapsed(0);
      setSel(null);
      sfx('whoosh');
      return;
    }
    // Can't pour there: pick that bottle instead (if it has water).
    if (tubes[i].length) { setSel(i); sfx('swish'); } else setSel(null);
  };

  const undo = () => {
    if (!history.length || won || pouring) return;
    setSel(null);
    setTubes(history[history.length - 1]);
    setHistory(h => h.slice(0, -1));
  };
  const restart = () => { if (pouring) return; setSel(null); setTubes(makeLevel(level)); setHistory([]); setWon(false); };
  const next = () => { const nl = level + 1; setLevel(nl); setTubes(makeLevel(nl)); setHistory([]); setWon(false); setSel(null); };

  // Where everything is during a pour.
  let mover: React.ReactNode = null, stream: React.ReactNode = null;
  const shown = pouring ? pouring.before.map(asLayers) : tubes.map(asLayers);
  if (pouring) {
    const t = elapsed;
    const pourMs = PER_UNIT * pouring.n;
    const p1 = ease(t / MOVE), p = Math.max(0, Math.min(1, (t - MOVE) / pourMs)), p3 = ease((t - MOVE - pourMs) / BACK);
    const S = slot(pouring.from), T = slot(pouring.to);
    const dir = T.x >= S.x ? 1 : -1;
    const tiltFull = dir * 78;
    const d = BH / 2 - PAD - 2; // centre to the bottle's mouth
    // Just above the target's mouth, a little to the side the bottle comes from.
    const mouth = { x: T.x + tw / 2 - dir * 3, y: T.y + PAD - 10 };
    const tiltNow = t < MOVE ? tiltFull * 0.7 * p1 : t < MOVE + pourMs ? tiltFull * (0.7 + 0.3 * p) : tiltFull * (1 - p3);
    const rad = (tiltNow * Math.PI) / 180;
    const atPour = { x: mouth.x - Math.sin(rad) * d, y: mouth.y + Math.cos(rad) * d };
    const home = { x: S.x + tw / 2, y: S.y + BH / 2 - 18 };
    const rest = { x: S.x + tw / 2, y: S.y + BH / 2 };
    const c = t < MOVE ? { x: lerp(home.x, atPour.x, p1), y: lerp(home.y, atPour.y, p1) - Math.sin(p1 * Math.PI) * 30 }
      : t < MOVE + pourMs ? atPour
      : { x: lerp(atPour.x, rest.x, p3), y: lerp(atPour.y, rest.y, p3) - Math.sin(p3 * Math.PI) * 24 };

    // Water levels: the source empties and the target fills at the same rate.
    const moved = t < MOVE ? 0 : t < MOVE + pourMs ? p : 1;
    const src = pouring.before[pouring.from];
    const srcLayers = [...asLayers(src.slice(0, src.length - pouring.n)), { c: pouring.c, amt: pouring.n * (1 - moved) }];
    shown[pouring.to] = [...asLayers(pouring.before[pouring.to]), { c: pouring.c, amt: pouring.n * moved }];
    shown[pouring.from] = [];

    mover = (
      <View pointerEvents="none" style={{ position: 'absolute', left: c.x - tw / 2, top: c.y - BH / 2, width: tw, height: BH, transform: [{ rotate: `${tiltNow}deg` }] }}>
        <Bottle layers={srcLayers} done={false} w={tw} uh={uh} id="mover" tilt={tiltNow} />
      </View>
    );
    // The stream: from the mouth down to the water in the target, while pouring.
    if (t >= MOVE && t < MOVE + pourMs) {
      const level = pouring.before[pouring.to].length + pouring.n * moved;
      const surface = T.y + PAD + NECK + 6 + (CAP - level) * uh;
      const startY = mouth.y + (p > 0.85 ? (surface - mouth.y) * ((p - 0.85) / 0.15) : 0); // the end of the stream falls in last
      const endY = p < 0.12 ? lerp(mouth.y, surface, p / 0.12) : surface;
      stream = (
        <Svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
          <Rect x={mouth.x - 3.5} y={startY} width={7} height={Math.max(0, endY - startY)} rx={3.5} fill={COLORS[pouring.c]} />
          <Ellipse cx={mouth.x} cy={surface} rx={9} ry={3} fill={COLORS[pouring.c]} opacity={0.6} />
        </Svg>
      );
    }
  }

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

      {tubes.map((tube, i) => {
        const s = slot(i);
        const hidden = pouring?.from === i;
        return (
          <Pressable key={i} onPress={() => tap(i)} hitSlop={6} accessibilityRole="button"
            accessibilityLabel={`Bottle ${i + 1}: ${name(tube)}${sel === i ? ', picked up' : ''}`}
            style={{ position: 'absolute', left: s.x, top: s.y - (sel === i ? 18 : 0), width: tw, height: BH, opacity: hidden ? 0 : 1 }}>
            <Bottle layers={shown[i]} done={!pouring && full(tube)} w={tw} uh={uh} id={`b${i}`} />
          </Pressable>
        );
      })}
      {stream}
      {mover}

      <View style={{ position: 'absolute', left: 24, right: 24, bottom: bottom + 96, flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
        <SmallBtn label="Undo" onPress={undo} disabled={!history.length || won || !!pouring} />
        <SmallBtn label="Start again" onPress={restart} disabled={!!pouring} />
      </View>

      {won && <Overlay title="MashaAllah, all sorted!" lines={[`Level ${level} done in ${history.length} moves.`, colourCount(level + 1) > colourCount(level) ? 'Next level: one more colour.' : 'Ready for the next one?']} action="Next level" onAction={next} />}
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
