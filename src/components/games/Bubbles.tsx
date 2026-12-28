import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, GestureResponderEvent, Platform, Text } from 'react-native';
import * as THREE from 'three';
import { F } from '../../lib/theme';
import { useGameField } from './kit';
import { loadSfx, sfx } from './sfx';
import { Setup, Stage3D, mat, mesh } from './three3d';

// Pop the bubbles (3D): glassy bubbles rise slowly and sway. Tap one to pop it into a little burst of sparkles,
// and say "SubhanAllah" as it goes. Slow and calm on purpose: there is no timer to beat and no way to lose.

type Bub = { g: THREE.Group; r: number; speed: number; phase: number; pop: number };
type Spark = { m: THREE.Mesh; v: THREE.Vector3; life: number };
type Word = { id: number; x: number; y: number; a: Animated.Value };

const COLORS = ['#BFE8CF', '#CDEBD8', '#E7F4C9', '#B9E3D9'];

export function Bubbles3D({ onPop, dark }: { onPop: () => void; dark?: boolean }) {
  const { W, H } = useGameField();
  useEffect(() => { loadSfx(); }, []);
  const pick = useRef<(x: number, y: number) => boolean>(() => false);
  const [words, setWords] = useState<Word[]>([]);
  const wid = useRef(1);
  const sky = dark ? '#0D2A18' : '#E6F5EC';

  const setup: Setup = ({ scene, camera }) => {
    scene.background = new THREE.Color(sky);
    scene.add(new THREE.HemisphereLight('#FFFFFF', dark ? '#0B2A14' : '#9CCBAA', 1.5));
    const key = new THREE.DirectionalLight('#FFFFFF', 2.2);
    key.position.set(-4, 6, 8);
    scene.add(key);
    camera.position.set(0, 0, 12);
    camera.lookAt(0, 0, 0);
    // Half the visible height and width at the bubbles' depth.
    const vh = Math.tan((camera.fov / 2) * (Math.PI / 180)) * 12, vw = vh * (W / H);

    // Soft hills at the bottom for a little depth.
    [[-4, 3.2, '#A8D5B5'], [2.5, 3.8, '#8FC7A0'], [6, 2.6, '#A8D5B5']].forEach(([x, r, c]) => {
      const h = mesh(new THREE.SphereGeometry(r as number, 14, 10), mat(dark ? '#1F4A31' : (c as string), { rough: 1 }), x as number, -vh - (r as number) * 0.45, -3);
      h.scale.y = 0.6; scene.add(h);
    });

    const shell = new THREE.SphereGeometry(1, 28, 20), shine = new THREE.SphereGeometry(0.22, 12, 8), ring = new THREE.TorusGeometry(1, 0.035, 8, 40);
    const make = (y?: number): Bub => {
      const r = 0.45 + Math.random() * 0.6;
      const g = new THREE.Group();
      const body = new THREE.MeshStandardMaterial({ color: COLORS[Math.floor(Math.random() * COLORS.length)], transparent: true, opacity: 0.5, roughness: 0.08, metalness: 0.1, depthWrite: false });
      g.add(new THREE.Mesh(shell, body));
      const s = new THREE.Mesh(shine, new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.9 })); s.position.set(-0.38, 0.42, 0.78); g.add(s);
      const rim = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35 })); g.add(rim);
      g.scale.setScalar(r);
      g.position.set((Math.random() * 2 - 1) * (vw - r), y ?? -vh - r - Math.random() * 3, (Math.random() - 0.5) * 2);
      scene.add(g);
      return { g, r, speed: 0.35 + Math.random() * 0.35, phase: Math.random() * Math.PI * 2, pop: 0 };
    };
    // Each bubble has its own materials (they fade separately), so free them when it goes.
    const drop = (b: Bub) => { scene.remove(b.g); b.g.children.forEach(c => ((c as THREE.Mesh).material as THREE.Material).dispose()); };
    const bubs: Bub[] = Array.from({ length: 11 }, () => make((Math.random() * 2 - 1) * vh));
    const sparks: Spark[] = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.08, 0);
    const gold = mat('#F7D27A', { emissive: '#F7D27A', glow: 0.8 }), mint = mat('#FFFFFF', { emissive: '#DCEFE3', glow: 0.6 });
    const ray = new THREE.Raycaster();
    let t = 0;

    pick.current = (x, y) => {
      ray.setFromCamera(new THREE.Vector2((x / W) * 2 - 1, -(y / H) * 2 + 1), camera);
      // Pick the nearest bubble whose sphere the tap passes through (with a little extra room for fingers).
      let best: Bub | null = null, bestD = Infinity;
      for (const b of bubs) {
        if (b.pop) continue;
        const d = ray.ray.distanceToPoint(b.g.position);
        if (d < b.r * 1.15 && d < bestD) { best = b; bestD = d; }
      }
      if (!best) return false;
      best.pop = 0.0001;
      sfx('pop');
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(sparkGeo, i % 3 ? mint : gold);
        m.position.copy(best.g.position);
        scene.add(m);
        sparks.push({ m, v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar(2 + Math.random() * 2), life: 0.8 });
      }
      return true;
    };

    return dt => {
      t += dt;
      for (let i = 0; i < bubs.length; i++) {
        const b = bubs[i];
        if (b.pop) {
          // Popping: swell quickly and fade out, then a new bubble rises from below.
          b.pop += dt;
          b.g.scale.setScalar(b.r * (1 + b.pop * 3));
          b.g.children.forEach(c => { const m = (c as THREE.Mesh).material as THREE.Material & { opacity: number }; m.opacity = Math.max(0, m.opacity - dt * 3); });
          if (b.pop > 0.25) { drop(b); bubs[i] = make(); }
          continue;
        }
        b.g.position.y += b.speed * dt;
        b.g.position.x += Math.sin(t * 0.8 + b.phase) * 0.004;
        b.g.rotation.y = Math.sin(t * 0.6 + b.phase) * 0.4;
        b.g.scale.set(b.r * (1 + Math.sin(t * 2 + b.phase) * 0.03), b.r * (1 - Math.sin(t * 2 + b.phase) * 0.03), b.r);
        if (b.g.position.y > vh + b.r + 0.5) { drop(b); bubs[i] = make(); }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        s.v.y -= 2.5 * dt;
        s.m.position.addScaledVector(s.v, dt);
        s.m.rotation.x += dt * 6;
        s.m.scale.setScalar(Math.max(0.01, s.life / 0.8));
        if (s.life <= 0) { scene.remove(s.m); sparks.splice(i, 1); }
      }
    };
  };

  const tap = (e: GestureResponderEvent) => {
    const { locationX: x, locationY: y } = e.nativeEvent;
    if (!pick.current(x, y)) return;
    onPop();
    const a = new Animated.Value(0);
    const w = { id: wid.current++, x, y, a };
    setWords(l => [...l.slice(-4), w]);
    Animated.timing(a, { toValue: 1, duration: 1100, easing: Easing.out(Easing.quad), useNativeDriver: Platform.OS !== 'web' })
      .start(() => setWords(l => l.filter(z => z.id !== w.id)));
  };

  return (
    <Stage3D name="bubbles" width={W} height={H} setup={setup} style={{ backgroundColor: sky }}
      onStartShouldSetResponder={() => true} onResponderGrant={tap}
      accessibilityLabel="Bubbles rising. Tap a bubble to pop it and say SubhanAllah.">
      {words.map(w => (
        <Animated.View key={w.id} pointerEvents="none" style={{ position: 'absolute', left: w.x - 60, top: w.y - 20, width: 120, alignItems: 'center', opacity: w.a.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }), transform: [{ translateY: w.a.interpolate({ inputRange: [0, 1], outputRange: [0, -50] }) }] }}>
          <Text style={{ fontFamily: F.bold, fontSize: 16, color: dark ? '#E6F4EA' : '#0F4D2E' }}>SubhanAllah</Text>
        </Animated.View>
      ))}
    </Stage3D>
  );
}
