import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import * as THREE from 'three';
import { F } from '../../lib/theme';
import { G_COL, Overlay, Pill, SoundButton, useKeys, useGameField } from './kit';
import { sfx } from './sfx';
import { Setup, Stage3D, blob, cypress, dayLights, hill, mat, mesh, mosque } from './three3d';

// Build a minaret (3D): a block slides back and forth; tap to drop it on the tower. Whatever hangs over the
// edge falls off, so the tower narrows. Drop it exactly on top for a "Perfect" that keeps the full width.
// The game works in screen pixels (below); the 3D scene draws it at 40 pixels to one unit.

type Block = { x: number; w: number };
type Bit = { x: number; w: number; level: number; mesh?: THREE.Mesh; vy: number; spin: number };
type World = { blocks: Block[]; mx: number; dir: number; bits: Bit[]; over: boolean; perfect: number; flash: number };

const BH = 30;      // block height in pixels
const U = 40;       // pixels per 3D unit
const DEPTH = 3.2;  // how deep each block is, in units
const COLORS = ['#0F4D2E', '#2E8B57', '#537552', '#A8C48D', '#1E6B40'];
const SKY = '#DCEFE3';

export function Stack() {
  const { W, H, top } = useGameField();
  const fresh = (): World => ({ blocks: [{ x: W * 0.2, w: W * 0.6 }], mx: 0, dir: 1, bits: [], over: false, perfect: 0, flash: 0 });
  const world = useRef<World>(fresh());
  const phaseRef = useRef<'ready' | 'play' | 'over'>('ready');
  const [hud, setHud] = useState({ height: 0, perfect: 0, flash: false });
  const [phase, setPhaseState] = useState<'ready' | 'play' | 'over'>('ready');
  const [best, setBest] = useState(0);
  const setPhase = (p: 'ready' | 'play' | 'over') => { phaseRef.current = p; setPhaseState(p); };
  const speed = (n: number) => Math.min(W * 1.4, W * 0.55 + n * 9);

  const setup: Setup = ({ scene, camera, width, height }) => {
    // Far enough back that the sliding block stays on screen from edge to edge, even on a tall phone.
    const D = Math.max(15, (W / U / 2 + 0.8) / ((width / height) * Math.tan((camera.fov / 2) * (Math.PI / 180))));
    scene.background = new THREE.Color(SKY);
    scene.fog = new THREE.Fog(SKY, 40, 90);
    dayLights(scene);
    const X = (px: number) => (px - W / 2) / U;
    const bh = BH / U;

    // Ground: a round grassy island with trees, a far mosque and hills.
    const island = mesh(new THREE.CylinderGeometry(7, 7.6, 1.2, 28), mat('#7FB08A', { rough: 1 }), 0, -0.6, 0);
    scene.add(island);
    const top = mesh(new THREE.CylinderGeometry(7, 7, 0.06, 28), mat(G_COL.leaf, { rough: 1 }), 0, 0.0, 0);
    scene.add(top);
    [[-5, 1.6], [-4.2, -2.4], [5.2, -1.8], [4.6, 2]].forEach(([x, z], i) => { const t = cypress(0.8 + (i % 2) * 0.3); t.position.set(x, 0, z); scene.add(t); });
    const far = mosque(3, '#B5D6BE'); far.position.set(-16, -1, -42); scene.add(far);
    [[-22, 10], [0, 14], [20, 11]].forEach(([x, r]) => { const h = hill(r, '#C3E0CB'); h.position.set(x, -2, -50); scene.add(h); });

    const geo = new THREE.BoxGeometry(1, bh * 0.96, DEPTH);
    const tower = new THREE.Group();
    scene.add(tower);
    const sh = blob(4); sh.position.y = 0.04; scene.add(sh);
    const moving = new THREE.Mesh(geo, mat(COLORS[1]));
    scene.add(moving);
    // The dome and crescent that crown the minaret when a round ends.
    const crown = new THREE.Group();
    crown.add(mesh(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#F2F8EC'), 0, 0, 0));
    crown.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.5, 6), mat(G_COL.amber), 0, 0.7, 0));
    crown.add(mesh(new THREE.TorusGeometry(0.16, 0.045, 6, 16, Math.PI * 1.4), mat(G_COL.amber, { emissive: G_COL.amber, glow: 0.4 }), 0, 1.0, 0));
    crown.visible = false;
    scene.add(crown);

    let built = 0, camY = 2, t = 0, hudT = 0, round = world.current;
    const lastHud = { height: -1, perfect: -1, flash: false };

    return dt => {
      const w = world.current;
      const ph = phaseRef.current;
      t += dt;
      // A new round (a new world): clear the old tower, the falling pieces and the crown.
      if (w !== round) { round.bits.forEach(b => { if (b.mesh) scene.remove(b.mesh); }); round = w; tower.clear(); built = 0; crown.visible = false; }
      while (built < w.blocks.length) {
        const b = w.blocks[built];
        const m = new THREE.Mesh(geo, mat(COLORS[built % COLORS.length]));
        m.scale.x = b.w / U;
        m.position.set(X(b.x + b.w / 2), built * bh + bh / 2, 0);
        tower.add(m); built += 1;
      }
      const topBlock = w.blocks[w.blocks.length - 1];
      if (ph === 'play' && !w.over) {
        w.mx += w.dir * speed(w.blocks.length) * dt;
        if (w.mx + topBlock.w > W) { w.mx = W - topBlock.w; w.dir = -1; }
        if (w.mx < 0) { w.mx = 0; w.dir = 1; }
      }
      moving.visible = ph === 'play' && !w.over;
      moving.material = mat(COLORS[w.blocks.length % COLORS.length]);
      moving.scale.x = topBlock.w / U;
      moving.position.set(X(w.mx + topBlock.w / 2), w.blocks.length * bh + bh / 2, 0);

      // Pieces that fall off tumble down and disappear.
      for (const b of w.bits) {
        if (!b.mesh) {
          b.mesh = new THREE.Mesh(geo, mat(COLORS[b.level % COLORS.length]));
          b.mesh.scale.x = b.w / U;
          b.mesh.position.set(X(b.x + b.w / 2), b.level * bh + bh / 2, 0);
          scene.add(b.mesh);
        }
        b.vy -= 22 * dt;
        b.mesh.position.y += b.vy * dt;
        b.mesh.rotation.z += b.spin * dt;
        b.mesh.rotation.x += b.spin * 0.4 * dt;
      }
      w.bits = w.bits.filter(b => { const keep = (b.mesh?.position.y ?? 0) > -25; if (!keep && b.mesh) scene.remove(b.mesh); return keep; });
      w.flash = Math.max(0, w.flash - dt);

      if (ph === 'over' && !crown.visible) {
        crown.visible = true;
        crown.scale.set(Math.max(0.4, topBlock.w / U / 1.1), Math.max(0.4, topBlock.w / U / 1.1), 1.6);
        crown.position.set(X(topBlock.x + topBlock.w / 2), w.blocks.length * bh, 0);
      }

      // The camera rises with the tower and slowly circles it.
      const want = Math.max(2.2, w.blocks.length * bh - 1.2);
      camY += (want - camY) * Math.min(1, dt * 3);
      const ang = 0.55 + Math.sin(t * 0.25) * 0.08;
      camera.position.set(Math.sin(ang) * D, camY + D * 0.4, Math.cos(ang) * D);
      camera.lookAt(0, camY, 0);

      hudT += dt;
      const flash = w.flash > 0;
      if (hudT > 0.1 && (lastHud.height !== w.blocks.length - 1 || lastHud.perfect !== w.perfect || lastHud.flash !== flash)) {
        hudT = 0; lastHud.height = w.blocks.length - 1; lastHud.perfect = w.perfect; lastHud.flash = flash;
        setHud({ height: w.blocks.length - 1, perfect: w.perfect, flash });
      }
    };
  };

  const drop = () => {
    const w = world.current;
    if (w.over || phase !== 'play') return;
    const top = w.blocks[w.blocks.length - 1];
    const level = w.blocks.length;
    let left = Math.max(w.mx, top.x), right = Math.min(w.mx + top.w, top.x + top.w);
    const perfect = Math.abs(w.mx - top.x) < 5;
    if (perfect) { left = top.x; right = top.x + top.w; w.perfect += 1; w.flash = 0.7; }
    const spin = () => (Math.random() < 0.5 ? -1 : 1) * (1.5 + Math.random() * 2);
    if (right - left <= 0) {
      w.bits.push({ x: w.mx, w: top.w, level, vy: 0, spin: spin() });
      w.over = true;
      setBest(b => Math.max(b, w.blocks.length - 1));
      setHud(h => ({ ...h, height: w.blocks.length - 1 }));
      setPhase('over');
      sfx('crash');
      setTimeout(() => sfx('over'), 500);
      return;
    }
    sfx(perfect ? 'ding' : 'thunk');
    if (w.mx < left) w.bits.push({ x: w.mx, w: left - w.mx, level, vy: 0, spin: spin() });
    if (w.mx + top.w > right) w.bits.push({ x: right, w: w.mx + top.w - right, level, vy: 0, spin: spin() });
    w.blocks.push({ x: left, w: right - left });
    w.mx = w.dir > 0 ? 0 : W - (right - left);
  };
  useKeys((k, down) => { if (down && (k === 'space' || k === 'down')) drop(); });

  const start = () => { world.current = fresh(); setHud({ height: 0, perfect: 0, flash: false }); setPhase('play'); sfx('go'); };

  return (
    // A plain touch area, not a button: the Start and Again buttons sit inside it, and a button may not contain another.
    <Stage3D name="stack" width={W} height={H} setup={setup} style={{ backgroundColor: SKY }}
      onStartShouldSetResponder={() => phase === 'play'} onResponderGrant={drop}
      accessible={phase === 'play'} accessibilityRole={phase === 'play' ? 'button' : undefined} onAccessibilityTap={drop}
      accessibilityLabel={`Stack the blocks. Height ${hud.height}. Tap to drop the block.`}>
      <View pointerEvents="none" style={{ position: 'absolute', top: top + 16, left: 76, right: 70, flexDirection: 'row', justifyContent: 'space-between' }}>
        <Pill>Height {hud.height}</Pill>
        {hud.perfect > 0 && <Pill dot={G_COL.amber}>{hud.perfect} perfect</Pill>}
      </View>
      {hud.flash && <Text pointerEvents="none" style={{ position: 'absolute', top: H * 0.2, alignSelf: 'center', fontFamily: F.bold, fontSize: 24, color: G_COL.forest }}>Perfect!</Text>}
      <SoundButton top={top + 12} />
      {phase === 'ready' && <Overlay title="Build a minaret" lines={['Tap to drop each block on the tower.', 'Whatever hangs over the edge falls off. Land it exactly for a “Perfect”.']} action="Start building" onAction={start} />}
      {phase === 'over' && <Overlay title={`${hud.height} blocks high`} lines={[hud.height >= best && hud.height > 0 ? 'Your best this session. MashaAllah!' : `Best this session: ${best}`]} action="Build again" onAction={start} />}
    </Stage3D>
  );
}
