import React, { useRef, useState } from 'react';
import { GestureResponderEvent, View } from 'react-native';
import * as THREE from 'three';
import { G_COL, Overlay, Pill, SoundButton, useKeys, useGameField } from './kit';
import { sfx } from './sfx';
import { Setup, Stage3D, cloud, crescent, cypress, hill, makeTraveller, mosque, nightLights, star3d } from './three3d';

// Sky jumper (3D): the traveller bounces from cloud to cloud towards the moon. Drag (or hold a side, or use the
// arrow keys) to steer. Collect stars on the way. Fall below the screen and the round ends.
// The game works in screen pixels (below); the 3D scene draws it at 40 pixels to one unit.

type Cloud = { id: number; x: number; y: number; w: number; vx: number; star: boolean };
type World = { x: number; y: number; vy: number; target: number; clouds: Cloud[]; cam: number; top: number; stars: number; over: boolean; t: number; face: number; nid: number };

const GRAV = 1500, BOUNCE = 760, PW = 34, PH = 50;
const U = 40; // pixels per 3D unit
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
function step(w: World, dt: number, W: number, H: number, held: number) {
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

const LOW = new THREE.Color('#1E5A2C'), HIGH = new THREE.Color('#021A06');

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

  const setup: Setup = ({ scene, camera }) => {
    const FOV = 50;
    const dist = (H / U / 2) / Math.tan((FOV / 2) * (Math.PI / 180));
    camera.fov = FOV; camera.updateProjectionMatrix();
    const bg = new THREE.Color(LOW);
    scene.background = bg;
    nightLights(scene, 1.1);
    const X = (px: number) => (px - W / 2) / U;

    // The ground you start from: hills, trees and a small mosque.
    const ground = new THREE.Group();
    [[-6, 4.5, '#2E6B3A'], [1, 3.8, '#245C31'], [7, 5, '#2E6B3A']].forEach(([x, r, c]) => { const h = hill(r as number, c as string); h.position.set(x as number, -0.6, -4); ground.add(h); });
    const m = mosque(0.9, '#123F22'); m.position.set(3.2, 0, -6); ground.add(m);
    [-3.6, -2.6, 2.2].forEach((x, i) => { const t = cypress(0.7 + i * 0.15); t.position.set(x, -0.1, -2.5); ground.add(t); });
    scene.add(ground);

    // Background stars in three stacked tiles that wrap, drifting slower than the clouds (depth).
    const pos = new Float32Array(60 * 3);
    for (let i = 0; i < 60; i++) { pos[i * 3] = (Math.random() - 0.5) * 40; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = -12 - Math.random() * 10; }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({ color: '#E8F5D8', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.8 });
    const field = new THREE.Group();
    for (let k = -1; k <= 1; k++) { const p = new THREE.Points(starGeo, starMat); p.position.y = k * 30; field.add(p); }
    scene.add(field);
    const moon = crescent(1.2, '#0B3318');
    scene.add(moon);

    const player = makeTraveller();
    player.group.scale.setScalar(0.78);
    player.group.children[1].visible = false; // no ground shadow in the sky
    scene.add(player.group);

    const clouds = new Map<number, { g: THREE.Group; star: THREE.Mesh }>();
    let hudT = 0, idle = 0;

    return dt => {
      const w = world.current;
      const ph = phaseRef.current;
      idle += dt;
      if (ph === 'play') {
        step(w, dt, W, H, held.current);
        if (w.over) {
          setBest(b => Math.max(b, Math.round(w.top / 10) + w.stars * 5));
          setPhase('over');
          sfx('over');
        }
        hudT += dt;
        if (hudT > 0.12 || w.over) { hudT = 0; setHud({ meters: Math.round(w.top / 10), stars: w.stars }); }
      }
      const camY = (w.cam + H / 2) / U;
      camera.position.set(0, camY, dist);
      camera.lookAt(0, camY, 0);
      const meters = w.top / 10;
      bg.copy(LOW).lerp(HIGH, Math.min(1, meters / 150));
      field.position.y = camY * 0.75 - ((((camY * 0.25) % 30) + 30) % 30) + 15;
      const mr = Math.min(3.2, 1.2 + meters / 120);
      moon.scale.setScalar(mr / 1.2);
      moon.position.set((W / U) * 0.28, camY + (H / U) * 0.32, -8);
      ((moon.children[1] as THREE.Mesh).material as THREE.MeshBasicMaterial).color.copy(bg);

      const seen = new Set<number>();
      for (const c of w.clouds) {
        seen.add(c.id);
        let e = clouds.get(c.id);
        if (!e) {
          const g = cloud(c.w / U);
          const s = star3d(0.4);
          s.position.set(0, 34 / U, 0);
          g.add(s);
          e = { g, star: s };
          clouds.set(c.id, e); scene.add(g);
        }
        e.g.position.set(X(c.x + c.w / 2), c.y / U - 0.08, 0);
        e.g.rotation.y = Math.sin(idle * 0.8 + c.id) * 0.12;
        e.star.visible = c.star;
        e.star.rotation.y = Math.sin(idle * 2 + c.id) * 0.7;
        e.star.position.y = 34 / U + Math.sin(idle * 3 + c.id) * 0.08;
      }
      for (const [id, e] of clouds) if (!seen.has(id)) { scene.remove(e.g); clouds.delete(id); }

      player.group.position.set(X(w.x + PW / 2), w.y / U, 0.3);
      player.group.rotation.y += ((w.face > 0 ? 0.9 : -0.9) - player.group.rotation.y) * Math.min(1, dt * 10);
      player.pose(idle * 10, w.vy > 0);
      player.group.rotation.z = ph === 'over' ? player.group.rotation.z + dt * 6 : 0;
    };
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
      <Stage3D name="jumper" width={W} height={H} setup={setup} {...touchProps} accessibilityLabel="Sky jumper. Drag left or right to steer from cloud to cloud.">
        <View pointerEvents="none" style={{ position: 'absolute', top: top + 16, left: 76, right: 70, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pill>{hud.meters} m up</Pill>
          <Pill dot={G_COL.amber}>{hud.stars}</Pill>
        </View>
        <SoundButton top={top + 12} />
        {phase === 'ready' && <Overlay title="Sky jumper" lines={['Bounce from cloud to cloud towards the moon.', 'Drag left or right to steer. Collect the stars.']} action="Start jumping" onAction={start} />}
        {phase === 'over' && <Overlay title={`${hud.meters} m up`} lines={[`${hud.stars} stars collected.`, `Best score this session: ${best}`]} action="Jump again" onAction={start} />}
      </Stage3D>
    </View>
  );
}
