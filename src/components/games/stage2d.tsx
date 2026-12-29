import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, ViewProps } from 'react-native';
import Svg from 'react-native-svg';
import { G_COL } from './kit';
import { catchGameErrors, reportProblem, describe } from '../../lib/report';
import { F } from '../../lib/theme';

// The engine for the calming games: plain React Native SVG, redrawn about 30 times a second.
// No 3D, no GL surface: it works on every phone that can show the rest of the app.
// A game gives `step(dt)` (moves its world on; dt in seconds) and `draw()` (returns SVG shapes for the world now).

const FRAME_MS = 33; // redraw about 30 times a second: smooth enough, light on the phone

export function Stage2D({ width, height, bg, step, draw, name = 'game', children, style, ...rest }:
  { width: number; height: number; bg: string; step: (dt: number) => void; draw: () => React.ReactNode; name?: string } & ViewProps) {
  const stepRef = useRef(step);
  const drawRef = useRef(draw);
  useEffect(() => { stepRef.current = step; drawRef.current = draw; });
  const [, setTick] = useState(0);
  const [failed, setFailed] = useState('');
  const [attempt, setAttempt] = useState(0);

  const fail = useCallback((where: string, e: unknown) => {
    reportProblem(`game:${name}:${where}`, e);
    setFailed(describe(e).message || 'Something went wrong');
  }, [name]);

  // Any JavaScript error while the game is open shows the message below instead of closing the app.
  useEffect(() => catchGameErrors(e => fail('error', e)), [attempt, fail]);

  useEffect(() => {
    if (failed) return;
    let raf = 0, last = 0, acc = 0, alive = true;
    const tick = (t: number) => {
      if (!alive) return;
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
      last = t;
      try {
        stepRef.current(dt);
      } catch (e) {
        fail('step', e);
        return;
      }
      acc += dt * 1000;
      if (acc >= FRAME_MS) { acc = 0; setTick(n => (n + 1) % 1_000_000); }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [failed, attempt, fail]);

  let shapes: React.ReactNode = null;
  if (!failed) {
    try { shapes = drawRef.current(); } catch (e) { shapes = null; setTimeout(() => fail('draw', e), 0); }
  }

  return (
    <View {...rest} style={[{ width, height, overflow: 'hidden', backgroundColor: bg }, style]}>
      {!failed && <Svg width={width} height={height} style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">{shapes}</Svg>}
      {!failed && children}
      {!!failed && (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14, backgroundColor: G_COL.night }}>
          <Text style={{ fontFamily: F.bold, fontSize: 20, color: '#FFFFFF', textAlign: 'center' }}>This game stopped</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#D7E6C2', textAlign: 'center', lineHeight: 20 }}>
            We’ve sent a note to the Anchor team so it can be fixed. Try again, or pick another way to calm down.
          </Text>
          <Text selectable style={{ fontFamily: F.regular, fontSize: 12, color: '#A8C48D', textAlign: 'center' }}>{failed}</Text>
          <Pressable accessibilityRole="button" onPress={() => { setFailed(''); setAttempt(a => a + 1); }} style={{ marginTop: 6, backgroundColor: '#FFFFFF', borderRadius: 17, paddingHorizontal: 26, paddingVertical: 14 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 16, color: G_COL.forest }}>Try again</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** Mixes two #RRGGBB colours: t = 0 gives a, t = 1 gives b. */
export function mix(a: string, b: string, t: number) {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  const k = Math.max(0, Math.min(1, t));
  const c = [0, 1, 2].map(i => Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, '0'));
  return `#${c.join('')}`;
}
