import React, { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import { Circle, Ellipse, G, Line, Path, Polygon, Rect } from 'react-native-svg';
import { G_COL, Overlay, Pill, SoundButton, useKeys, useGameField } from './kit';
import { Crescent2D, Hill2D, Lantern2D, Mosque2D, POWER_COLOR, Power2D, PowerKind, Rock2D, Traveller2D, Tree2D } from './art2d';
import { Stage2D } from './stage2d';
import { beatSpeed, playBeat, sfx, type Sfx } from './sfx';

// Lane runner (2D): run down the path through the hills at night. Swipe (or tap the sides) to change lane,
// swipe up (or tap the middle) to jump. Jump over rocks, go round cypress trees, collect lanterns.
// Power-ups float on the path now and then:
//   magnet  pulls in lanterns from every lane      glide   fly over everything, collecting lanterns in the air
//   spring  high jumps that clear trees too        double  every lantern counts twice
//   shield  survives one crash
// Rules stay in plain functions (step, act); the component only draws them and plays the sounds they ask for.

type Kind = 'rock' | 'tree' | 'lantern' | PowerKind;
type Obj = { id: number; lane: number; z: number; kind: Kind; got?: boolean; air?: boolean };
type Timers = { magnet: number; glide: number; spring: number; double: number };
type World = {
  lane: number; laneX: number; jump: number; jumpLen: number; objs: Obj[]; speed: number; dist: number; lanterns: number;
  spawn: number; pspawn: number; t: number; over: boolean; pw: Timers; shield: boolean; safe: number; ring: boolean; ev: Sfx[];
};

const PZ = 0.86;           // where the runner stands along the path (0 = far away, 1 = at the camera)
const JUMP = 0.62;         // seconds in the air
const SPRING_JUMP = 0.9;   // seconds in the air with the spring
const GLIDE_Y = 3.1;       // height while gliding
const POWER_TIME: Timers = { magnet: 9, glide: 6, spring: 10, double: 10 };
export const POWER_LABEL: Record<PowerKind, string> = { magnet: 'Magnet', glide: 'Glide', spring: 'Spring', double: '×2', shield: 'Shield' };
const POWERS: PowerKind[] = ['magnet', 'glide', 'spring', 'double', 'shield'];
let nextId = 1;
const fresh = (): World => ({
  lane: 1, laneX: 1, jump: -1, jumpLen: JUMP, objs: [], speed: 0.42, dist: 0, lanterns: 0, spawn: 0.8, pspawn: 6, t: 0, over: false,
  pw: { magnet: 0, glide: 0, spring: 0, double: 0 }, shield: false, safe: 0, ring: false, ev: [],
});

type Action = 'left' | 'right' | 'jump';
function act(w: World, a: Action) {
  if (w.over) return;
  if (a === 'left' || a === 'right') {
    const to = a === 'left' ? Math.max(0, w.lane - 1) : Math.min(2, w.lane + 1);
    if (to !== w.lane) { w.lane = to; w.ev.push('swish'); }
  } else if (w.jump < 0 && w.pw.glide <= 0) {
    w.jump = 0; w.jumpLen = w.pw.spring > 0 ? SPRING_JUMP : JUMP; w.ev.push('jump');
  }
}

/** A lane with nothing near the far end of the path (for a new power-up or lantern row). */
const freeLane = (w: World) => {
  const busy = new Set(w.objs.filter(o => o.z < 0.15 && (o.kind === 'rock' || o.kind === 'tree')).map(o => o.lane));
  const free = [0, 1, 2].filter(l => !busy.has(l));
  return free.length ? free[Math.floor(Math.random() * free.length)] : -1;
};

/** Moves the world on by dt seconds. Kept outside the component so the game loop can change it freely. */
function step1(w: World, dt: number) {
  w.t += dt;
  w.speed = Math.min(0.95, 0.42 + w.t * 0.006);
  w.dist += w.speed * dt * 40;
  w.laneX += (w.lane - w.laneX) * Math.min(1, dt * 14);
  if (w.jump >= 0) { w.jump += dt; if (w.jump > w.jumpLen) w.jump = -1; }
  w.safe = Math.max(0, w.safe - dt);
  // Power-up timers; a soft sound when one runs out.
  for (const k of Object.keys(w.pw) as (keyof Timers)[]) {
    if (w.pw[k] <= 0) continue;
    w.pw[k] -= dt;
    if (w.pw[k] <= 0) { w.pw[k] = 0; w.ev.push('powerEnd'); if (k === 'glide') { w.safe = 1; w.spawn = Math.max(w.spawn, 1.1); } }
  }
  const gliding = w.pw.glide > 0;
  for (const o of w.objs) o.z += w.speed * dt;

  // New obstacles and lanterns (while gliding: rows of lanterns up in the air instead).
  w.spawn -= dt;
  if (w.spawn <= 0) {
    if (gliding) {
      for (let lane = 0; lane < 3; lane++) for (let k = 0; k < 2; k++) w.objs.push({ id: nextId++, lane, z: -k * 0.06, kind: 'lantern', air: true });
      w.spawn = 0.5 * (0.42 / w.speed);
    } else {
      const first = Math.floor(Math.random() * 3), second = (first + 1 + Math.floor(Math.random() * 2)) % 3, free = 3 - first - second;
      w.objs.push({ id: nextId++, lane: first, z: 0, kind: Math.random() < 0.55 ? 'rock' : 'tree' });
      if (Math.random() < 0.35) w.objs.push({ id: nextId++, lane: second, z: 0, kind: Math.random() < 0.55 ? 'rock' : 'tree' }); // never all three lanes
      if (Math.random() < 0.7) for (let k = 0; k < 3; k++) w.objs.push({ id: nextId++, lane: free, z: -k * 0.07, kind: 'lantern' });
      w.spawn = (0.95 + Math.random() * 0.5) * (0.42 / w.speed);
    }
  }
  // Now and then a power-up, in a lane that is clear.
  w.pspawn -= dt;
  if (w.pspawn <= 0 && !gliding) {
    const lane = freeLane(w);
    if (lane >= 0) {
      const choices = POWERS.filter(p => !(p === 'shield' && w.shield));
      w.objs.push({ id: nextId++, lane, z: -0.05, kind: choices[Math.floor(Math.random() * choices.length)] });
      w.pspawn = 9 + Math.random() * 6;
    } else w.pspawn = 0.5;
  }

  // What the runner meets.
  const lane = Math.round(w.laneX);
  const air = w.jump > 0.05 && w.jump < w.jumpLen - 0.05;
  for (const o of w.objs) {
    if (o.got) continue;
    const near = Math.abs(o.z - PZ) <= 0.03;
    if (o.kind === 'lantern') {
      // The magnet reaches every lane.
      if (near && (o.lane === lane || w.pw.magnet > 0)) {
        o.got = true;
        w.lanterns += w.pw.double > 0 ? 2 : 1;
        w.ev.push(w.ring ? 'coin2' : 'coin'); w.ring = !w.ring;
      }
      continue;
    }
    if (!near || o.lane !== lane) continue;
    if (o.kind === 'rock' || o.kind === 'tree') {
      if (gliding || w.safe > 0) continue;
      const clears = o.kind === 'rock' ? air : air && w.pw.spring > 0;
      if (clears) continue;
      if (w.shield) { w.shield = false; o.got = true; w.safe = 1; w.ev.push('shield'); continue; }
      w.over = true; w.ev.push('crash');
      continue;
    }
    // A power-up.
    o.got = true;
    w.ev.push('power');
    if (o.kind === 'shield') w.shield = true;
    else {
      w.pw[o.kind] = POWER_TIME[o.kind];
      if (o.kind === 'glide') { w.jump = -1; w.ev.push('whoosh'); }
    }
  }
  w.objs = w.objs.filter(o => o.z < 1.15 && !o.got);
}

const SKY = '#0B3318';
const HORIZON = 0.36;  // where the path meets the sky, as a share of the screen height
const RUN_Y = 0.8;     // where the runner's feet are, as a share of the screen height

/** How big something looks at depth z, compared with the runner (1 at the runner). */
const depth = (z: number) => (21.4 / ((1.15 - z) * 60 + 4));

export function Runner() {
  const { W, H, top } = useGameField();
  const world = useRef<World>(fresh());
  const phaseRef = useRef<'ready' | 'run' | 'over'>('ready');
  const touch = useRef({ x: 0, y: 0 });
  const [hud, setHud] = useState({ dist: 0, lanterns: 0, pw: { magnet: 0, glide: 0, spring: 0, double: 0 } as Timers, shield: false });
  const [phase, setPhaseState] = useState<'ready' | 'run' | 'over'>('ready');
  const [best, setBest] = useState(0);
  const setPhase = (p: 'ready' | 'run' | 'over') => { phaseRef.current = p; setPhaseState(p); };
  useEffect(() => () => playBeat(false), []);
  // Looks only (not rules): time, the scrolling road, the glide height, the stumble.
  const look = useRef({ idle: 0, scroll: 0, lift: 0, hudT: 0, beatT: 0, fall: 0 });
  // Scenery, made on the first tick (not while drawing): sky stars and the trees beside the path.
  const scenery = useRef<{ stars: { x: number; y: number; r: number }[]; sides: { z: number; side: number; off: number; s: number }[] } | null>(null);

  const step = (dt: number) => {
    const w = world.current, ph = phaseRef.current, L = look.current;
    if (!scenery.current) scenery.current = {
      stars: Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: Math.random() * H * HORIZON * 0.9, r: 0.6 + Math.random() * 1.3 })),
      sides: Array.from({ length: 12 }, (_, i) => ({ z: (i / 12) * 1.2, side: i % 2 ? 1 : -1, off: 30 + Math.random() * 70, s: 0.8 + Math.random() * 0.5 })),
    };
    const sides = scenery.current.sides;
    L.idle += dt;
    if (ph === 'run') {
      step1(w, dt);
      if (w.over) {
        const score = Math.round(w.dist) + w.lanterns * 10;
        setBest(b => Math.max(b, score));
        setHud({ dist: Math.round(w.dist), lanterns: w.lanterns, pw: { ...w.pw }, shield: w.shield });
        setPhase('over');
        playBeat(false);
        setTimeout(() => sfx('over'), 550);
      }
      L.hudT += dt;
      if (L.hudT > 0.12) { L.hudT = 0; setHud({ dist: Math.round(w.dist), lanterns: w.lanterns, pw: { ...w.pw }, shield: w.shield }); }
      L.beatT += dt;
      if (L.beatT > 2) { L.beatT = 0; beatSpeed(1 + (w.speed - 0.42) * 0.35); }
      L.scroll = (L.scroll + w.speed * dt) % 1.2;
      for (const t of sides) { t.z += w.speed * dt; if (t.z > 1.2) t.z -= 1.2; }
      L.fall = 0;
    } else if (ph === 'over') L.fall = Math.min(1, L.fall + dt * 3);
    if (w.ev.length) { for (const e of w.ev) sfx(e); w.ev = []; }
    const gliding = w.pw.glide > 0;
    L.lift += ((gliding ? GLIDE_Y + Math.sin(L.idle * 4) * 0.15 : 0) - L.lift) * Math.min(1, dt * 5);
  };

  const draw = () => {
    const w = world.current, L = look.current, ph = phaseRef.current;
    const stars = scenery.current?.stars ?? [], sides = scenery.current?.sides ?? [];
    const hy = H * HORIZON, span = H * RUN_Y - hy, cx = W / 2, laneW = Math.min(W * 0.3, 150);
    const Y = (z: number) => hy + span * depth(z);
    const X = (lane: number, z: number) => cx + (lane - 1) * laneW * depth(z);
    const unit = 34; // pixels per world unit at the runner (for jump and glide heights)
    const out: React.ReactNode[] = [];

    // Sky, moon, far mosques and hills.
    stars.forEach((s, i) => out.push(<Circle key={`s${i}`} cx={s.x} cy={s.y} r={s.r} fill="#E8F5D8" opacity={0.5 + 0.4 * Math.sin(L.idle * 1.5 + i)} />));
    out.push(<Crescent2D key="moon" x={W * 0.22} y={hy * 0.35} r={Math.min(30, W * 0.07)} sky={SKY} />);
    out.push(<Hill2D key="h1" x={W * 0.1} y={hy + 6} r={W * 0.45} h={46} color="#123F22" />);
    out.push(<Hill2D key="h2" x={W * 0.85} y={hy + 6} r={W * 0.5} h={58} color="#0F3A1E" />);
    out.push(<Mosque2D key="m1" x={W * 0.7} y={hy + 2} s={0.55} color="#0D3119" />);
    out.push(<Mosque2D key="m2" x={W * 0.22} y={hy + 2} s={0.38} color="#0D3119" />);
    // Grass and the path, narrowing to the horizon.
    out.push(<Rect key="grass" x={0} y={hy} width={W} height={H - hy} fill="#1E5A2C" />);
    const edge = (z: number) => laneW * 1.5 * depth(z) + 8 * depth(z);
    const zf = 0, zn = 1.15;
    out.push(<Polygon key="path" points={`${cx - edge(zf)},${Y(zf)} ${cx + edge(zf)},${Y(zf)} ${cx + edge(zn)},${Y(zn)} ${cx - edge(zn)},${Y(zn)}`} fill={G_COL.leaf} />);
    [-1, 1].forEach(sd => out.push(<Line key={`e${sd}`} x1={cx + sd * edge(zf)} y1={Y(zf)} x2={cx + sd * edge(zn)} y2={Y(zn)} stroke="#D9E8C9" strokeWidth={5} />));
    // Dashed lane lines that move towards you.
    for (let i = 0; i < 12; i++) {
      const z0 = (i * 0.1 + L.scroll) % 1.2, z1 = Math.min(1.15, z0 + 0.04);
      for (const lane of [0.5, 1.5]) out.push(<Line key={`d${i}-${lane}`} x1={X(lane, z0)} y1={Y(z0)} x2={X(lane, z1)} y2={Y(z1)} stroke="#FFFFFF" strokeWidth={Math.max(1, 4 * depth(z0))} />);
    }

    // Everything on and beside the path, far first so near things cover far ones; the runner at its depth.
    type Item = { z: number; node: React.ReactNode };
    const items: Item[] = sides.map((t, i) => ({ z: t.z, node: <Tree2D key={`t${i}`} x={cx + t.side * (edge(t.z) + t.off * depth(t.z))} y={Y(t.z)} s={depth(t.z) * t.s} color="#174D27" /> }));
    const rx = X(w.laneX, PZ);
    for (const o of w.objs) {
      const k = depth(o.z);
      let x = X(o.lane, o.z), y = Y(o.z);
      let node: React.ReactNode;
      if (o.kind === 'rock') node = <Rock2D key={o.id} x={x} y={y} s={k * 1.2} />;
      else if (o.kind === 'tree') node = <Tree2D key={o.id} x={x} y={y} s={k * 1.25} />;
      else if (o.kind === 'lantern') {
        y -= ((o.air ? GLIDE_Y + 0.9 : 1.0) + Math.sin(L.idle * 3 + o.id) * 0.12) * unit * k;
        if (w.pw.magnet > 0 && o.z > PZ - 0.22) { const m = (o.z - (PZ - 0.22)) / 0.22; x += (rx - x) * m; y += (Y(PZ) - (L.lift + 1) * unit - y) * m * 0.6; }
        node = <Lantern2D key={o.id} x={x} y={y} s={k * 1.1} />;
      } else {
        y -= (1.25 + Math.sin(L.idle * 2.6 + o.id) * 0.18) * unit * k;
        node = <Power2D key={o.id} x={x} y={y} s={k * (1 + Math.sin(L.idle * 5) * 0.06)} kind={o.kind} />;
      }
      items.push({ z: o.z, node });
    }
    // The runner, with its jump or glide height and its power-up looks.
    const gliding = w.pw.glide > 0;
    const jumpH = w.jump >= 0 ? Math.sin((Math.PI * w.jump) / w.jumpLen) * (w.jumpLen > JUMP ? 3.1 : 1.7) : 0;
    const ry = Y(PZ) - Math.max(jumpH, L.lift) * unit;
    const foot = w.pw.spring > 0 ? 'spring' : w.pw.magnet > 0 ? 'magnet' : w.pw.double > 0 ? 'double' : null;
    items.push({ z: PZ, node: (
      <G key="runner">
        <Ellipse cx={rx} cy={Y(PZ)} rx={22} ry={5} fill="rgba(0,0,0,0.22)" />
        {!!foot && !gliding && <Ellipse cx={rx} cy={Y(PZ)} rx={30 * (1 + Math.sin(L.idle * 6) * 0.08)} ry={8} fill="none" stroke={POWER_COLOR[foot]} strokeWidth={3} opacity={0.8} />}
        {gliding && [-1, 1].map(sd => <Path key={sd} d={`M${rx} ${ry - 50} q${sd * 30} ${-20 - Math.sin(L.idle * 9) * 10} ${sd * 46} 4 q${-sd * 20} -2 ${-sd * 46} 10 Z`} fill="#E8F6FF" opacity={0.9} />)}
        <Traveller2D x={rx} y={ry} s={1.35} phase={ph === 'run' ? w.t * (gliding ? 6 : 14) : 0} air={w.jump >= 0 || gliding} rot={L.fall * -70} />
        {(w.shield || w.safe > 0) && <Circle cx={rx} cy={ry - 40} r={50} fill={POWER_COLOR.shield} opacity={w.shield ? 0.2 + Math.sin(L.idle * 4) * 0.06 : (Math.floor(L.idle * 12) % 2) * 0.18} />}
      </G>
    ) });
    items.sort((a, b) => a.z - b.z).forEach(it => out.push(it.node));
    return out;
  };

  useKeys((k, down) => { if (!down || phase !== 'run') return; act(world.current, k === 'left' ? 'left' : k === 'right' ? 'right' : 'jump'); });

  // Swipe left/right to change lane, swipe up to jump; a tap on the left, middle or right third does the same.
  const touchProps = {
    // Only while playing: otherwise the Start and Play again buttons on the card above would lose their taps,
    // because a finger always moves a little during a tap on a phone.
    onStartShouldSetResponder: () => phase === 'run',
    onMoveShouldSetResponder: () => phase === 'run',
    onResponderTerminationRequest: () => false, // keep the page from scrolling while you play
    onResponderGrant: (e: GestureResponderEvent) => { touch.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; },
    onResponderRelease: (e: GestureResponderEvent) => {
      const dx = e.nativeEvent.pageX - touch.current.x, dy = e.nativeEvent.pageY - touch.current.y;
      if (Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy)) act(world.current, dx < 0 ? 'left' : 'right');
      else if (dy < -24) act(world.current, 'jump');
      else { const x = e.nativeEvent.locationX; act(world.current, x < W / 3 ? 'left' : x > (2 * W) / 3 ? 'right' : 'jump'); }
    },
  };

  const start = () => {
    world.current = fresh();
    look.current.fall = 0;
    setHud({ dist: 0, lanterns: 0, pw: { magnet: 0, glide: 0, spring: 0, double: 0 }, shield: false });
    setPhase('run');
    sfx('go');
    beatSpeed(1);
    playBeat(true);
  };

  const active = (Object.keys(hud.pw) as (keyof Timers)[]).filter(k => hud.pw[k] > 0);

  return (
    <View>
      <Stage2D name="runner" width={W} height={H} bg={SKY} step={step} draw={draw} {...touchProps} accessibilityLabel="Lane runner. Swipe left or right to change lane, swipe up to jump.">
        <View pointerEvents="none" style={{ position: 'absolute', top: top + 16, left: 76, right: 70, gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Pill>{hud.dist} m</Pill>
            <Pill dot={G_COL.amber}>{hud.lanterns}</Pill>
          </View>
          {/* Power-ups in use, with the seconds left. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'flex-end' }}>
            {active.map(k => <Pill key={k} dot={POWER_COLOR[k]}>{POWER_LABEL[k]} {Math.ceil(hud.pw[k])}</Pill>)}
            {hud.shield && <Pill dot={POWER_COLOR.shield}>Shield</Pill>}
          </View>
        </View>
        <SoundButton top={top + 12} />
        {phase === 'ready' && <Overlay title="Lane runner" lines={['Swipe left or right to change lanes. Swipe up to jump over rocks.', 'Collect lanterns, and grab the glowing power-ups: magnet, glide, spring, ×2 and shield.']} action="Start running" onAction={start} />}
        {phase === 'over' && <Overlay title="Well run!" lines={[`${hud.dist} m and ${hud.lanterns} lanterns.`, `Best this session: ${best}`]} action="Run again" onAction={start} />}
      </Stage2D>
    </View>
  );
}
