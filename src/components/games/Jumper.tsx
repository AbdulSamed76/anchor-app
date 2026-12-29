import React, { useRef, useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import { Circle, Rect } from 'react-native-svg';
import { G_COL, Overlay, Pill, SoundButton, useKeys, useGameField } from './kit';
import { sfx } from './sfx';
import { Cloud2D, Crescent2D, Hill2D, Mosque2D, Star2D, Traveller2D, Tree2D } from './art2d';
import { Stage2D, mix } from './stage2d';

// Sky jumper (2D): the traveller bounces from cloud to cloud towards the moon. Drag (or hold a side, or use the
// arrow keys) to steer. Collect stars on the way. Fall below the screen and the round ends.

type Cloud = { id: number; x: number; y: number; w: number; vx: number; star: boolean };
type World = { x: number; y: number; vy: number; target: number; clouds: Cloud[]; cam: number; top: number; stars: number; over: boolean; t: number; face: number; nid: number };

const GRAV = 1500, BOUNCE = 760, PW = 34, PH = 50;
type Rand = () => number;
/** A small seeded random generator, so the first screen is drawn the same way every time. */
const seeded = (seed: number): Rand => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

function makeCloud(w: World, y: number, W: number, rand: Rand): Cloud {
  const cw = 64 + rand() * 30;
  return { id: w.nid++, x: rand() * (W - cw), y, w: cw, vx: y > 1500 && rand() < 0.3 ? (rand() < 0.5 ? -1 : 1) * (40 + rand() * 50) : 0, star: rand() < 0.35 };
}
function fresh(W: number, H: number, rand: Rand): World {
  const w: World = { x: W / 2 - PW / 2, y: 60, vy: BOUNCE, target: W / 2, clouds: [], cam: 0, top: 0, stars: 0, over: false, t: 0, face: 1, nid: 1 };
  w.clouds.push({ id: w.nid++, x: W / 2 - 50, y: 40, w: 100, vx: 0, star: false });
  for (let y = 140; y < H + 200; y += 80 + rand() * 40) w.clouds.push(makeCloud(w, y, W, rand));
  return w;
}
/** Moves the world on by dt seconds. `held` is -1 / 0 / 1 for steering with keys. */
function stepWorld(w: World, dt: number, W: number, H: number, held: number) {
  w.t += dt;
  if (held) w.target = Math.min(W, Math.max(0, w.target + held * 420 * dt));
  const vx = Math.max(-420, Math.min(420, (w.target - (w.x + PW / 2)) * 7));
  if (Math.abs(vx) > 20) w.face = vx > 0 ? 1 : -1;
  w.x = Math.min(W - PW, Math.max(0, w.x + vx * dt));
  const prevY = w.y;
  w.vy -= GRAV * dt;
  w.y += w.vy * dt;
  for (const c of w.clouds) {
    if (c.vx) { c.x += c.vx * dt; if (c.x < 0 || c.x + c.w > W) c.vx *= -1; }
    const above = w.x + PW > c.x + 6 && w.x < c.x + c.w - 6;
    if (w.vy < 0 && above && prevY >= c.y && w.y <= c.y) { w.y = c.y; w.vy = BOUNCE; sfx('boing'); }
    if (c.star && Math.abs(w.x + PW / 2 - (c.x + c.w / 2)) < 26 && Math.abs(w.y + PH / 2 - (c.y + 34)) < 30) { c.star = false; w.stars += 1; sfx('coin'); }
  }
  w.top = Math.max(w.top, w.y);
  w.cam = Math.max(w.cam, w.y - H * 0.45);
  w.clouds = w.clouds.filter(c => c.y > w.cam - 40);
  let highest = Math.max(...w.clouds.map(c => c.y));
  while (highest < w.cam + H + 100) { highest += 80 + Math.random() * Math.min(70, 30 + w.top / 60); w.clouds.push(makeCloud(w, highest, W, Math.random)); }
  if (w.y < w.cam - PH) w.over = true;
}

const LOW = '#1E5A2C', HIGH = '#021A06';

export function Jumper() {
  const { W, H, top } = useGameField();
  const world = useRef<World>(fresh(W, H, seeded(7)));
  const phaseRef = useRef<'ready' | 'play' | 'over'>('ready');
  const [hud, setHud] = useState({ meters: 0, stars: 0 });
  const [phase, setPhaseState] = useState<'ready' | 'play' | 'over'>('ready');
  const [best, setBest] = useState(0);
  const held = useRef(0);   // -1 left, 1 right while an arrow key is held
  const base = useRef(0);   // where the finger first touched
  const setPhase = (p: 'ready' | 'play' | 'over') => { phaseRef.current = p; setPhaseState(p); };
  const look = useRef({ idle: 0, hudT: 0, spin: 0 });
  const skyRef = useRef<{ x: number; y: number; r: number }[] | null>(null); // background stars, made on the first tick

  const step = (dt: number) => {
    const w = world.current, ph = phaseRef.current, L = look.current;
    if (!skyRef.current) skyRef.current = Array.from({ length: 45 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 0.6 + Math.random() * 1.4 }));
    L.idle += dt;
    if (ph === 'play') {
      stepWorld(w, dt, W, H, held.current);
      if (w.over) {
        setBest(b => Math.max(b, Math.round(w.top / 10) + w.stars * 5));
        setPhase('over');
        sfx('over');
      }
      L.hudT += dt;
      if (L.hudT > 0.12 || w.over) { L.hudT = 0; setHud({ meters: Math.round(w.top / 10), stars: w.stars }); }
    }
    L.spin = ph === 'over' ? L.spin + dt * 360 : 0;
  };

  const draw = () => {
    const w = world.current, L = look.current, sky = skyRef.current ?? [];
    const Y = (y: number) => H - (y - w.cam);   // world height (up) to screen y (down)
    const meters = w.top / 10;
    const bg = mix(LOW, HIGH, meters / 150);
    const out: React.ReactNode[] = [<Rect key="bg" x={0} y={0} width={W} height={H} fill={bg} />];
    // Background stars drift slower than the clouds, and get brighter higher up.
    const shift = (w.cam * 0.25) % H;
    sky.forEach((s, i) => out.push(<Circle key={`s${i}`} cx={s.x} cy={(s.y + shift) % H} r={s.r} fill="#E8F5D8" opacity={Math.min(0.9, 0.25 + meters / 100)} />));
    const mr = Math.min(64, 22 + meters / 3);
    out.push(<Crescent2D key="moon" x={W * 0.78} y={top + 90} r={mr} sky={bg} />);
    // The ground you start from: hills, trees and a small mosque.
    const g0 = Y(0);
    if (g0 < H + 120) {
      out.push(<Mosque2D key="m" x={W * 0.75} y={g0 + 30} s={0.5} color="#123F22" />);
      out.push(<Hill2D key="h1" x={W * 0.15} y={g0 + 60} r={W * 0.4} h={80} color="#2E6B3A" />);
      out.push(<Hill2D key="h2" x={W * 0.9} y={g0 + 70} r={W * 0.45} h={90} color="#245C31" />);
      [0.08, 0.2, 0.62].forEach((x, i) => out.push(<Tree2D key={`t${i}`} x={W * x} y={g0 + 40} s={0.7 + i * 0.15} color="#174D27" />));
    }
    for (const c of w.clouds) {
      const cy = Y(c.y);
      if (cy < -60 || cy > H + 40) continue;
      out.push(<Cloud2D key={`c${c.id}`} x={c.x} y={cy - 6} w={c.w} />);
      if (c.star) out.push(<Star2D key={`st${c.id}`} x={c.x + c.w / 2} y={Y(c.y + 34) + Math.sin(L.idle * 3 + c.id) * 3} r={11} />);
    }
    out.push(<Traveller2D key="p" x={w.x + PW / 2} y={Y(w.y)} s={0.9} phase={L.idle * 10} air={w.vy > 0} flip={w.face < 0} rot={L.spin} />);
    return out;
  };

  useKeys((k, down) => { if (k === 'left' || k === 'right') held.current = down ? (k === 'left' ? -1 : 1) : 0; });
  // Touch: the traveller follows your finger sideways, from wherever you first touch.
  const touchProps = {
    // Only while playing: otherwise the Start and Play again buttons on the card above would lose their taps,
    // because a finger always moves a little during a tap on a phone.
    onStartShouldSetResponder: () => phase === 'play',
    onMoveShouldSetResponder: () => phase === 'play',
    onResponderTerminationRequest: () => false, // keep the page from scrolling while you play
    onResponderGrant: (e: GestureResponderEvent) => { base.current = e.nativeEvent.pageX; world.current.target = e.nativeEvent.locationX; },
    onResponderMove: (e: GestureResponderEvent) => { const w = world.current; w.target = Math.min(W, Math.max(0, w.target + e.nativeEvent.pageX - base.current)); base.current = e.nativeEvent.pageX; },
  };

  const start = () => { world.current = fresh(W, H, Math.random); setHud({ meters: 0, stars: 0 }); setPhase('play'); sfx('go'); };

  return (
    <View>
      <Stage2D name="jumper" width={W} height={H} bg={LOW} step={step} draw={draw} {...touchProps} accessibilityLabel="Sky jumper. Drag left or right to steer from cloud to cloud.">
        <View pointerEvents="none" style={{ position: 'absolute', top: top + 16, left: 76, right: 70, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pill>{hud.meters} m up</Pill>
          <Pill dot={G_COL.amber}>{hud.stars}</Pill>
        </View>
        <SoundButton top={top + 12} />
        {phase === 'ready' && <Overlay title="Sky jumper" lines={['Bounce from cloud to cloud towards the moon.', 'Drag left or right to steer. Collect the stars.']} action="Start jumping" onAction={start} />}
        {phase === 'over' && <Overlay title={`${hud.meters} m up`} lines={[`${hud.stars} stars collected.`, `Best score this session: ${best}`]} action="Jump again" onAction={start} />}
      </Stage2D>
    </View>
  );
}
