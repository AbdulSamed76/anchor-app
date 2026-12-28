import React, { useEffect, useRef, useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import * as THREE from 'three';
import { G_COL, Overlay, Pill, SoundButton, useKeys, useGameField } from './kit';
import { POWER_COLOR, PowerKind, Setup, Stage3D, crescent, cypress, glideWings, hill, lantern, makeTraveller, mat, mesh, mosque, nightLights, powerUp, rock, shieldBubble, skyStars } from './three3d';
import { beatSpeed, playBeat, sfx, type Sfx } from './sfx';

// Lane runner (3D): run down the path through the hills at night. Swipe (or tap the sides) to change lane,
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
const L = 60;              // path length in 3D units
const LANE = 2.2;          // lane width in 3D units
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
function step(w: World, dt: number) {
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

  const setup: Setup = ({ scene, camera, width, height }) => {
    // On a tall phone screen, pull the camera back and up so all three lanes fit.
    const tall = width / height < 0.7;
    scene.background = new THREE.Color(SKY);
    scene.fog = new THREE.Fog(SKY, 22, 62);
    nightLights(scene);
    camera.position.set(0, tall ? 4.8 : 3.3, tall ? 10.5 : 6.2);
    camera.lookAt(0, 1.1, -9);

    // Sky: stars and a crescent moon that ignore the fog.
    const stars = skyStars(140, { x: 160, y: [8, 60], z: [-110, -80] });
    (stars.material as THREE.PointsMaterial).fog = false;
    scene.add(stars);
    const moon = crescent(4, SKY);
    moon.position.set(-18, 22, -95);
    moon.traverse(o => { const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined; if (m) m.fog = false; });
    scene.add(moon);
    // Far hills and mosques on the horizon.
    const far = new THREE.Group();
    [[-40, 22, '#123F22'], [-12, 16, '#0F3A1E'], [18, 20, '#123F22'], [44, 26, '#0F3A1E']].forEach(([x, r, c]) => { const h = hill(r as number, c as string); h.position.set(x as number, -1, -78); far.add(h); });
    const m1 = mosque(2.6, '#0D3119'); m1.position.set(10, 0, -70); far.add(m1);
    const m2 = mosque(1.8, '#0D3119'); m2.position.set(-22, 0, -72); far.add(m2);
    scene.add(far);

    // Ground: grass, the path, and its two dashed lane lines.
    const grass = mesh(new THREE.PlaneGeometry(200, 200), mat('#1E5A2C', { rough: 1 }), 0, -0.01, -60);
    grass.rotation.x = -Math.PI / 2;
    scene.add(grass);
    const path = mesh(new THREE.BoxGeometry(LANE * 3 + 0.6, 0.1, 140), mat(G_COL.leaf, { rough: 1 }), 0, 0, -50);
    path.position.y = -0.04;
    scene.add(path);
    const edgeM = mat('#D9E8C9', { rough: 1 });
    [-1, 1].forEach(s => scene.add(mesh(new THREE.BoxGeometry(0.22, 0.16, 140), edgeM, s * (LANE * 1.5 + 0.3), 0.02, -50)));
    const dashGeo = new THREE.BoxGeometry(0.12, 0.03, 1.4), dashM = mat('#FFFFFF', { rough: 1 });
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 24; i++) for (const s of [-0.5, 0.5]) { const d = mesh(dashGeo, dashM, s * LANE, 0.02, 0); scene.add(d); dashes.push(d); }

    // Roadside cypress trees, recycled as they pass.
    const side: THREE.Group[] = [];
    for (let i = 0; i < 18; i++) {
      const t = cypress(0.8 + Math.random() * 0.6);
      t.position.set((i % 2 ? 1 : -1) * (LANE * 1.5 + 2 + Math.random() * 5), 0, -i * 5.5);
      scene.add(t); side.push(t);
    }

    const runner = makeTraveller();
    runner.group.rotation.y = Math.PI; // facing away from the camera, down the path
    runner.group.scale.setScalar(1.05);
    scene.add(runner.group);
    // Power-up looks on the runner: a shield bubble, glide wings, and a coloured glow at the feet.
    const bubble = shieldBubble(); runner.group.add(bubble);
    const wings = glideWings(); runner.group.add(wings);
    const footGlow = mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 28), new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.7 }), 0, 0.05, 0);
    footGlow.rotation.x = Math.PI / 2;
    runner.group.add(footGlow);

    const objs = new Map<number, THREE.Group>();
    const protos: Record<Kind, THREE.Group> = {
      rock: rock(), tree: cypress(1.05), lantern: lantern(),
      magnet: powerUp('magnet'), glide: powerUp('glide'), spring: powerUp('spring'), double: powerUp('double'), shield: powerUp('shield'),
    };
    let hudT = 0, beatT = 0, scroll = 0, idle = 0, lift = 0;

    return dt => {
      const w = world.current;
      const ph = phaseRef.current;
      if (ph === 'run') {
        step(w, dt);
        if (w.over) {
          const score = Math.round(w.dist) + w.lanterns * 10;
          setBest(b => Math.max(b, score));
          setHud({ dist: Math.round(w.dist), lanterns: w.lanterns, pw: { ...w.pw }, shield: w.shield });
          setPhase('over');
          playBeat(false);
          setTimeout(() => sfx('over'), 550);
        }
        hudT += dt;
        if (hudT > 0.12) { hudT = 0; setHud({ dist: Math.round(w.dist), lanterns: w.lanterns, pw: { ...w.pw }, shield: w.shield }); }
        beatT += dt;
        if (beatT > 2) { beatT = 0; beatSpeed(1 + (w.speed - 0.42) * 0.35); }
      }
      // Sounds the rules asked for this frame.
      if (w.ev.length) { for (const e of w.ev) sfx(e); w.ev = []; }
      idle += dt;
      const move = ph === 'run' ? w.speed * dt * L : 0;
      scroll = (scroll + move) % 5.6;
      dashes.forEach((d, i) => { d.position.z = 6 - Math.floor(i / 2) * 5.6 + scroll; });
      for (const t of side) { t.position.z += move; if (t.position.z > 8) t.position.z -= 18 * 5.5; }

      // Objects on the path: add new ones, move them, drop the ones that are gone.
      const seen = new Set<number>();
      const rx = (w.laneX - 1) * LANE;
      for (const o of w.objs) {
        seen.add(o.id);
        let g = objs.get(o.id);
        if (!g) { g = protos[o.kind].clone(); objs.set(o.id, g); scene.add(g); }
        const zz = (o.z - PZ) * L;
        let x = (o.lane - 1) * LANE;
        let y = 0;
        if (o.kind === 'lantern') {
          y = (o.air ? GLIDE_Y + 0.9 : 1.0) + Math.sin(idle * 3 + o.id) * 0.12;
          // The magnet draws close lanterns towards the runner.
          if (w.pw.magnet > 0 && o.z > PZ - 0.22) { const k = (o.z - (PZ - 0.22)) / 0.22; x += (rx - x) * k; y += ((lift + 1) - y) * k * 0.6; }
          g.rotation.y += dt * 2;
        } else if (o.kind !== 'rock' && o.kind !== 'tree') {
          y = 1.25 + Math.sin(idle * 2.6 + o.id) * 0.18;
          g.rotation.y += dt * 1.8;
          g.scale.setScalar(1 + Math.sin(idle * 5) * 0.06);
        }
        g.position.set(x, y, zz);
      }
      for (const [id, g] of objs) if (!seen.has(id)) { scene.remove(g); objs.delete(id); }

      // The runner: lane, jump arc or glide height, running pose; a stumble when the round ends.
      const gliding = w.pw.glide > 0;
      lift += ((gliding ? GLIDE_Y + Math.sin(idle * 4) * 0.15 : 0) - lift) * Math.min(1, dt * 5);
      const jumpH = w.jump >= 0 ? Math.sin((Math.PI * w.jump) / w.jumpLen) * (w.jumpLen > JUMP ? 3.1 : 1.7) : 0;
      runner.group.position.set(rx, Math.max(jumpH, lift), 0);
      runner.pose(ph === 'run' ? w.t * (gliding ? 6 : 14) : 0, w.jump >= 0 || gliding);
      runner.group.rotation.x = ph === 'over' ? Math.max(-1.2, runner.group.rotation.x - dt * 4) : gliding ? -0.25 : 0;
      bubble.visible = w.shield || w.safe > 0;
      (bubble.material as THREE.MeshBasicMaterial).opacity = w.shield ? 0.2 + Math.sin(idle * 4) * 0.06 : (Math.floor(idle * 12) % 2) * 0.18;
      wings.visible = gliding;
      wings.children.forEach((c, i) => { c.rotation.z = (i ? 1 : -1) * (0.35 + Math.sin(idle * 9) * 0.25); });
      const footKind = w.pw.spring > 0 ? 'spring' : w.pw.magnet > 0 ? 'magnet' : w.pw.double > 0 ? 'double' : null;
      footGlow.visible = !!footKind && !gliding;
      if (footKind) { (footGlow.material as THREE.MeshBasicMaterial).color.set(POWER_COLOR[footKind]); footGlow.scale.setScalar(1 + Math.sin(idle * 6) * 0.08); }
      // The camera follows the lane gently, and rises a little while gliding.
      camera.position.x += (rx * 0.45 - camera.position.x) * Math.min(1, dt * 5);
      const camY = (tall ? 4.8 : 3.3) + lift * 0.55;
      camera.position.y += (camY - camera.position.y) * Math.min(1, dt * 4);
      camera.lookAt(camera.position.x * 0.6, (tall ? 0.6 : 1.1) + lift * 0.5, -9);
    };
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
    setHud({ dist: 0, lanterns: 0, pw: { magnet: 0, glide: 0, spring: 0, double: 0 }, shield: false });
    setPhase('run');
    sfx('go');
    beatSpeed(1);
    playBeat(true);
  };

  const active = (Object.keys(hud.pw) as (keyof Timers)[]).filter(k => hud.pw[k] > 0);

  return (
    <View>
      <Stage3D name="runner" width={W} height={H} setup={setup} fov={60} {...touchProps} accessibilityLabel="Lane runner. Swipe left or right to change lane, swipe up to jump.">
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
      </Stage3D>
    </View>
  );
}
