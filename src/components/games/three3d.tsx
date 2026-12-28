import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, Text, View, ViewProps } from 'react-native';
import { ExpoWebGLRenderingContext, GLView } from 'expo-gl';
import * as THREE from 'three';
import { G_COL } from './kit';
import { Loader } from '../Loader';
import { describe, reportProblem } from '../../lib/report';
import { F } from '../../lib/theme';

// The 3D engine for the calming games: three.js drawing into an expo-gl surface (works in Expo Go, the
// app and the browser). A game gives `setup`, which builds its scene and returns a `frame(dt)` function
// that moves things each frame. Low-poly shapes, soft lights and fog: no textures to download.

export type Ctx = { scene: THREE.Scene; camera: THREE.PerspectiveCamera; width: number; height: number };
export type Setup = (ctx: Ctx) => (dt: number) => void;

/** A three.js canvas. `setup` runs once when the GL surface is ready; its frame function runs every frame.
 *  Shows the loader until the first frame is drawn. If the phone can't start 3D (no context, an error while
 *  building or drawing), it shows a short message with "Try again" instead of a blank screen, and reports it. */
export function Stage3D({ width, height, setup, fov = 55, full = true, name = 'game', ...rest }: { width: number; height: number; setup: Setup; fov?: number; full?: boolean; name?: string } & ViewProps) {
  const setupRef = useRef(setup);
  useEffect(() => { setupRef.current = setup; });
  const stop = useRef<() => void>(() => {});
  useEffect(() => () => stop.current(), []);
  const [phase, setPhase] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [why, setWhy] = useState('');
  const [attempt, setAttempt] = useState(0);
  const stage = useRef('waiting for the 3D surface');

  const fail = useCallback((where: string, e: unknown) => {
    stop.current();
    reportProblem(`game:${name}:${where}`, e, `stage: ${stage.current}`);
    setWhy(describe(e).message);
    setPhase('failed');
  }, [name]);

  // Watchdog: some phones never hand over a GL surface. Don't wait forever on a blank screen.
  useEffect(() => {
    if (phase !== 'loading') return;
    const t = setTimeout(() => fail('timeout', new Error(`3D did not start within 8 s (${stage.current})`)), 8000);
    return () => clearTimeout(t);
  }, [phase, attempt, fail]);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    try {
      stage.current = 'context created';
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      // three.js expects a canvas. In the browser there is a real one; on a phone a small stand-in is enough.
      const real = (gl as unknown as { canvas?: HTMLCanvasElement }).canvas;
      const canvas = (real && typeof real.addEventListener === 'function' ? real : {
        width: w, height: h, style: {}, clientWidth: w, clientHeight: h,
        addEventListener: () => {}, removeEventListener: () => {}, getContext: () => gl,
      }) as unknown as HTMLCanvasElement;
      // The phone's GL does not support every pixel-store flag three.js sets; skip the unsupported ones quietly.
      const store = gl.pixelStorei.bind(gl);
      gl.pixelStorei = (p: number, v: number | boolean) => { if (p === gl.UNPACK_ALIGNMENT || p === gl.PACK_ALIGNMENT) store(p, v as number); };

      stage.current = 'creating renderer';
      const renderer = new THREE.WebGLRenderer({ canvas, context: gl as unknown as WebGL2RenderingContext, antialias: true });
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 400);
      stage.current = 'building the scene';
      const frame = setupRef.current({ scene, camera, width, height });
      stage.current = 'drawing the first frame';

      let raf = 0, last = 0, alive = true, first = true;
      const tick = (t: number) => {
        if (!alive) return;
        try {
          const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
          last = t;
          frame(dt);
          renderer.render(scene, camera);
          if (first) {
            // Did anything actually reach the screen? A blank (all-zero) centre pixel means the phone's GL took the
            // commands but drew nothing: report it so it can be fixed, even though nothing threw.
            try {
              const px = new Uint8Array(4);
              gl.readPixels(Math.floor(w / 2), Math.floor(h / 2), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
              if (px[0] + px[1] + px[2] + px[3] === 0) reportProblem(`game:${name}:blank`, new Error('First frame drew nothing'), `buffer ${w}x${h}, gl ${String(gl.getParameter(gl.VERSION))}, renderer ${String(gl.getParameter(gl.RENDERER))}`);
            } catch { /* readPixels not available */ }
          }
          gl.endFrameEXP();
          if (first) { first = false; stage.current = 'running'; setPhase('ok'); }
        } catch (e) {
          fail('frame', e);
          return;
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      stop.current = () => {
        if (!alive) return;
        alive = false;
        cancelAnimationFrame(raf);
        try {
          scene.traverse(o => {
            const m = o as THREE.Mesh;
            m.geometry?.dispose();
            const ms = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
            ms.forEach(x => x.dispose());
          });
          renderer.dispose();
        } catch { /* already gone */ }
      };
    } catch (e) {
      fail('start', e);
    }
  };

  const retry = () => { stop.current(); stop.current = () => {}; stage.current = 'waiting for the 3D surface'; setWhy(''); setPhase('loading'); setAttempt(a => a + 1); };

  return (
    <View {...rest} style={[{ width, height, borderRadius: full ? 0 : 28, overflow: 'hidden', backgroundColor: G_COL.night }, rest.style]}>
      {phase !== 'failed' && <GLView key={attempt} style={{ width, height }} onContextCreate={onContextCreate} />}
      {phase === 'ok' && rest.children}
      {phase === 'loading' && (
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: G_COL.night }}>
          <Loader tone="dark" label="Getting the game ready…" />
        </View>
      )}
      {phase === 'failed' && (
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 }}>
          <Text style={{ fontFamily: F.bold, fontSize: 20, color: '#FFFFFF', textAlign: 'center' }}>This game couldn’t start on your phone</Text>
          <Text style={{ fontFamily: F.regular, fontSize: 14, color: '#D7E6C2', textAlign: 'center', lineHeight: 20 }}>
            We’ve sent a note to the Anchor team so it can be fixed. Try again, or pick another way to calm down.
          </Text>
          {!!why && <Text selectable style={{ fontFamily: F.regular, fontSize: 12, color: '#A8C48D', textAlign: 'center' }}>{why}</Text>}
          <Pressable accessibilityRole="button" onPress={retry} style={{ marginTop: 6, backgroundColor: '#FFFFFF', borderRadius: 17, paddingHorizontal: 26, paddingVertical: 14 }}>
            <Text style={{ fontFamily: F.semi, fontSize: 16, color: G_COL.forest }}>Try again</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

// ---------- materials and shared pieces ----------
const mats = new Map<string, THREE.MeshStandardMaterial>();
/** A matte, flat-shaded material (shared per colour so many objects stay cheap). */
export function mat(color: string, opts: { emissive?: string; glow?: number; rough?: number } = {}) {
  const key = `${color}|${opts.emissive ?? ''}|${opts.glow ?? 0}|${opts.rough ?? 0.85}`;
  let m = mats.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: opts.rough ?? 0.85, metalness: 0, emissive: opts.emissive ?? '#000000', emissiveIntensity: opts.glow ?? 0 });
    mats.set(key, m);
  }
  return m;
}
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };

/** Night lights: a soft sky/ground fill and a cool moonlight from above. */
export function nightLights(scene: THREE.Scene, strength = 1) {
  scene.add(new THREE.HemisphereLight('#CFEFD9', '#0B2A14', 1.25 * strength));
  const moon = new THREE.DirectionalLight('#F3F7E8', 1.6 * strength);
  moon.position.set(-4, 10, 6);
  scene.add(moon);
}
/** Day lights, for the bright games. */
export function dayLights(scene: THREE.Scene) {
  scene.add(new THREE.HemisphereLight('#FFFFFF', '#7FB08A', 1.5));
  const sun = new THREE.DirectionalLight('#FFF6DD', 1.9);
  sun.position.set(5, 12, 8);
  scene.add(sun);
}

/** A field of small glowing dots in the sky. */
export function skyStars(count: number, spread: { x: number; y: [number, number]; z: [number, number] }) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * spread.x;
    pos[i * 3 + 1] = spread.y[0] + Math.random() * (spread.y[1] - spread.y[0]);
    pos[i * 3 + 2] = spread.z[0] + Math.random() * (spread.z[1] - spread.z[0]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#E8F5D8', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.85 }));
}

/** A glowing crescent moon: a bright disc with a sky-coloured disc over part of it. */
export function crescent(r: number, sky: string) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color: '#F4F1D0' })));
  g.add(mesh(new THREE.CircleGeometry(r * 0.86, 40), new THREE.MeshBasicMaterial({ color: sky }), r * 0.42, r * 0.22, 0.01));
  const halo = mesh(new THREE.CircleGeometry(r * 2.2, 40), new THREE.MeshBasicMaterial({ color: '#F4F1D0', transparent: true, opacity: 0.08, depthWrite: false }), 0, 0, -0.02);
  g.add(halo);
  return g;
}

/** A soft round shadow on the ground. */
export function blob(r: number) {
  const m = mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ---------- the traveller ----------
export type Traveller = { group: THREE.Group; pose: (phase: number, air: boolean) => void };
/** The little traveller in a green tunic and white kufi, built from simple shapes. About 1.6 units tall, feet at y = 0. */
export function makeTraveller(): Traveller {
  const group = new THREE.Group();
  const skin = mat('#C68B59'), tunic = mat('#2E8B57'), dark = mat(G_COL.forest), kufi = mat('#F4F7EC'), band = mat(G_COL.leaf);
  const limb = (len: number, r: number, m: THREE.Material) => {
    const pivot = new THREE.Group();
    pivot.add(mesh(new THREE.CapsuleGeometry(r, len, 4, 8), m, 0, -len / 2, 0));
    return pivot;
  };
  const legL = limb(0.42, 0.09, dark), legR = limb(0.42, 0.09, dark);
  legL.position.set(-0.13, 0.62, 0); legR.position.set(0.13, 0.62, 0);
  const body = mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.62, 10), tunic, 0, 0.9, 0);
  const armL = limb(0.38, 0.075, tunic), armR = limb(0.38, 0.075, tunic);
  armL.position.set(-0.33, 1.13, 0); armR.position.set(0.33, 1.13, 0);
  const head = mesh(new THREE.SphereGeometry(0.24, 16, 12), skin, 0, 1.42, 0);
  const cap = mesh(new THREE.SphereGeometry(0.245, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.1), kufi, 0, 1.47, 0);
  const capBand = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 16, 1, true), band, 0, 1.47, 0);
  const eyeL = mesh(new THREE.SphereGeometry(0.03, 8, 6), dark, -0.08, 1.43, 0.22), eyeR = mesh(new THREE.SphereGeometry(0.03, 8, 6), dark, 0.08, 1.43, 0.22);
  const shadow = blob(0.36); shadow.position.y = 0.01;
  group.add(legL, legR, body, armL, armR, head, cap, capBand, eyeL, eyeR);
  const all = new THREE.Group();
  all.add(group, shadow);
  return {
    group: all,
    pose: (phase, air) => {
      const s = air ? 0 : Math.sin(phase) * 0.7;
      legL.rotation.x = air ? -0.6 : s; legR.rotation.x = air ? 0.3 : -s;
      armL.rotation.x = air ? -2.4 : -s * 0.9; armR.rotation.x = air ? -2.4 : s * 0.9;
      armL.rotation.z = air ? -0.3 : -0.12; armR.rotation.z = air ? 0.3 : 0.12;
      group.position.y = air ? 0 : Math.abs(Math.sin(phase)) * 0.06;
    },
  };
}

// ---------- scenery ----------
export function cypress(scale = 1) {
  const g = new THREE.Group();
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.5, 6), mat('#5B4632'), 0, 0.25, 0));
  g.add(mesh(new THREE.ConeGeometry(0.55, 2.6, 7), mat(G_COL.forest), 0, 1.75, 0));
  g.add(mesh(new THREE.ConeGeometry(0.42, 1.6, 7), mat('#1E5A2C'), 0, 2.4, 0));
  const sh = blob(0.6); sh.position.y = 0.01; g.add(sh);
  g.scale.setScalar(scale);
  return g;
}
export function rock() {
  const g = new THREE.Group();
  const r = mesh(new THREE.DodecahedronGeometry(0.62, 0), mat('#6E8268'), 0, 0.35, 0);
  r.scale.set(1.25, 0.72, 1); r.rotation.y = Math.random() * Math.PI;
  const r2 = mesh(new THREE.DodecahedronGeometry(0.3, 0), mat('#93A68B'), 0.42, 0.2, 0.2);
  const sh = blob(0.8); sh.position.y = 0.01;
  g.add(r, r2, sh);
  return g;
}
export function lantern() {
  const g = new THREE.Group();
  const glow = mat(G_COL.glow, { emissive: G_COL.glow, glow: 1.2 });
  g.add(mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.42, 6), mat(G_COL.amber, { emissive: G_COL.amber, glow: 0.35 }), 0, 0, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 6), glow, 0, 0, 0));
  g.add(mesh(new THREE.ConeGeometry(0.26, 0.2, 6), mat(G_COL.mid), 0, 0.31, 0));
  g.add(mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 12), mat(G_COL.mid), 0, 0.46, 0));
  g.add(mesh(new THREE.SphereGeometry(0.55, 12, 10), new THREE.MeshBasicMaterial({ color: G_COL.glow, transparent: true, opacity: 0.16, depthWrite: false })));
  return g;
}
/** A puffy low-poly cloud, `w` units wide, flat on top of y = 0 where you land. */
export function cloud(w: number) {
  const g = new THREE.Group();
  const white = mat('#F2F8EC', { rough: 1 }), shade = mat(G_COL.sage2, { rough: 1 });
  g.add(mesh(new THREE.CylinderGeometry(w / 2, w / 2 - 0.1, 0.32, 14), shade, 0, -0.2, 0));
  const n = Math.max(3, Math.round(w * 1.6));
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const r = 0.28 + Math.sin(t * Math.PI) * 0.22;
    g.add(mesh(new THREE.IcosahedronGeometry(r, 1), white, (t - 0.5) * (w - 0.5), -0.05 + Math.sin(t * Math.PI) * 0.12, (i % 2 ? 0.15 : -0.15)));
  }
  return g;
}
/** A chunky five-pointed gold star. */
export function star3d(r = 0.32) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r * 0.45 : r;
    if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  g.center();
  return mesh(g, mat(G_COL.amber, { emissive: G_COL.amber, glow: 0.45, rough: 0.5 }));
}
/** A rolling hill: a squashed low-poly half sphere. */
export function hill(r: number, color: string) {
  const m = mesh(new THREE.SphereGeometry(r, 9, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { rough: 1 }));
  m.scale.y = 0.45;
  return m;
}
/** A small mosque: a cube, a dome, and a minaret with its own little dome. */
export function mosque(scale = 1, color = '#123F22') {
  const g = new THREE.Group();
  const m = mat(color, { rough: 1 });
  g.add(mesh(new THREE.BoxGeometry(2, 1.2, 1.6), m, 0, 0.6, 0));
  g.add(mesh(new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, 1.2, 0));
  g.add(mesh(new THREE.CylinderGeometry(0.16, 0.2, 2.6, 8), m, 1.25, 1.3, 0));
  g.add(mesh(new THREE.ConeGeometry(0.22, 0.5, 8), m, 1.25, 2.85, 0));
  g.scale.setScalar(scale);
  return g;
}

// ---------- power-ups (lane runner) ----------
export type PowerKind = 'magnet' | 'glide' | 'spring' | 'double' | 'shield';
export const POWER_COLOR: Record<PowerKind, string> = { magnet: '#E0524A', glide: '#7FC8F8', spring: '#F2B84B', double: '#F7D27A', shield: '#7FD6A4' };

/** A floating power-up: its own little shape inside a glowing halo, so it reads from far away. */
export function powerUp(kind: PowerKind) {
  const g = new THREE.Group();
  const col = POWER_COLOR[kind];
  const glow = (c: string, k = 0.6) => mat(c, { emissive: c, glow: k });
  if (kind === 'magnet') {
    const arc = mesh(new THREE.TorusGeometry(0.34, 0.12, 8, 18, Math.PI), glow(col, 0.5));
    arc.rotation.z = 0;
    g.add(arc);
    [-1, 1].forEach(s => g.add(mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), mat('#E8EEF2', { emissive: '#FFFFFF', glow: 0.3 }), s * 0.34, -0.1, 0)));
  } else if (kind === 'glide') {
    [-1, 1].forEach(s => {
      const w = mesh(new THREE.SphereGeometry(0.42, 8, 6), glow('#EAF6FF', 0.45));
      w.scale.set(1, 0.32, 0.12); w.position.set(s * 0.3, 0.05, 0); w.rotation.z = s * 0.45;
      g.add(w);
    });
    g.add(mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(col, 0.8)));
  } else if (kind === 'spring') {
    for (let i = 0; i < 4; i++) { const r = mesh(new THREE.TorusGeometry(0.22, 0.045, 6, 14), glow(col, 0.6), 0, -0.24 + i * 0.13, 0); r.rotation.x = Math.PI / 2; g.add(r); }
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14), mat(G_COL.mid), 0, -0.34, 0));
    g.add(mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 14), glow('#FFFFFF', 0.4), 0, 0.28, 0));
  } else if (kind === 'double') {
    [-0.14, 0.14].forEach((x, i) => { const c = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.07, 18), glow(i ? '#FFE07A' : G_COL.amber, 0.7), x, i ? 0.08 : -0.08, i * 0.06); c.rotation.x = Math.PI / 2; g.add(c); });
  } else {
    g.add(mesh(new THREE.SphereGeometry(0.36, 14, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, transparent: true, opacity: 0.55, flatShading: true })));
    g.add(mesh(new THREE.OctahedronGeometry(0.16), glow('#FFFFFF', 0.8)));
  }
  const halo = mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 30), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 }));
  g.add(halo);
  g.add(mesh(new THREE.SphereGeometry(0.75, 12, 10), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.14, depthWrite: false })));
  return g;
}

/** The see-through bubble around the runner while a shield is on. */
export function shieldBubble() {
  return mesh(new THREE.SphereGeometry(1.25, 18, 14), new THREE.MeshBasicMaterial({ color: POWER_COLOR.shield, transparent: true, opacity: 0.22, depthWrite: false }), 0, 1.1, 0);
}

/** Wings on the runner's back while gliding. */
export function glideWings() {
  const g = new THREE.Group();
  const m = mat('#F4FAFF', { emissive: '#BFE3FF', glow: 0.4 });
  [-1, 1].forEach(s => {
    const w = mesh(new THREE.SphereGeometry(0.75, 8, 6), m);
    w.scale.set(1, 0.28, 0.1); w.position.set(s * 0.7, 1.45, -0.25); w.rotation.z = s * 0.35;
    g.add(w);
  });
  return g;
}
