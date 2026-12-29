import React, { useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { Path, Rect } from 'react-native-svg';
import { F } from '../../lib/theme';
import { G_COL, Overlay, Pill, SoundButton, useKeys, useGameField } from './kit';
import { sfx } from './sfx';
import { Crescent2D, Hill2D, Mosque2D, Tree2D } from './art2d';
import { Stage2D } from './stage2d';

// Build a minaret (2D): a block slides back and forth; tap to drop it on the tower. Whatever hangs over the
// edge falls off, so the tower narrows. Drop it exactly on top for a "Perfect" that keeps the full width.

type Block = { x: number; w: number };
type Bit = { x: number; w: number; level: number; vy: number; spin: number; dy?: number; rot?: number };
type World = { blocks: Block[]; mx: number; dir: number; bits: Bit[]; over: boolean; perfect: number; flash: number };

const BH = 30;      // block height in pixels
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

  const look = useRef({ camY: 0, hudT: 0, last: { height: -1, perfect: -1, flash: false } });

  const step = (dt: number) => {
    const w = world.current, ph = phaseRef.current, L = look.current;
    const topBlock = w.blocks[w.blocks.length - 1];
    if (ph === 'play' && !w.over) {
      w.mx += w.dir * speed(w.blocks.length) * dt;
      if (w.mx + topBlock.w > W) { w.mx = W - topBlock.w; w.dir = -1; }
      if (w.mx < 0) { w.mx = 0; w.dir = 1; }
    }
    // Pieces that fall off tumble down and disappear.
    for (const b of w.bits) { b.vy += 900 * dt; b.dy = (b.dy ?? 0) + b.vy * dt; b.rot = (b.rot ?? 0) + b.spin * 40 * dt; }
    w.bits = w.bits.filter(b => (b.dy ?? 0) < H);
    w.flash = Math.max(0, w.flash - dt);
    // The view rises with the tower.
    const want = Math.max(0, w.blocks.length * BH - H * 0.42);
    L.camY += (want - L.camY) * Math.min(1, dt * 3);
    L.hudT += dt;
    const flash = w.flash > 0;
    if (L.hudT > 0.1 && (L.last.height !== w.blocks.length - 1 || L.last.perfect !== w.perfect || L.last.flash !== flash)) {
      L.hudT = 0; L.last = { height: w.blocks.length - 1, perfect: w.perfect, flash };
      setHud({ height: w.blocks.length - 1, perfect: w.perfect, flash });
    }
  };

  const draw = () => {
    const w = world.current, ph = phaseRef.current, L = look.current;
    const ground = H * 0.8 + L.camY;
    const levelY = (i: number) => ground - (i + 1) * BH;  // top edge of the block at this level
    const out: React.ReactNode[] = [];
    // Far hills and a mosque, then the grassy island the tower stands on.
    out.push(<Hill2D key="h1" x={W * 0.1} y={ground - 10} r={W * 0.5} h={90} color="#C3E0CB" />);
    out.push(<Hill2D key="h2" x={W * 0.95} y={ground - 10} r={W * 0.45} h={110} color="#B5D6BE" />);
    out.push(<Mosque2D key="m" x={W * 0.2} y={ground - 18} s={0.6} color="#A7CDB2" />);
    out.push(<Rect key="g" x={0} y={ground} width={W} height={Math.max(0, H - ground + 10)} fill="#7FB08A" />);
    out.push(<Rect key="g2" x={0} y={ground} width={W} height={6} fill={G_COL.leaf} />);
    [0.08, 0.86, 0.94].forEach((x, i) => out.push(<Tree2D key={`t${i}`} x={W * x} y={ground + 4} s={0.75 + (i % 2) * 0.2} />));
    // The tower.
    w.blocks.forEach((b, i) => {
      const y = levelY(i);
      if (y > H + BH || y < -BH) return;
      out.push(<Rect key={`b${i}`} x={b.x} y={y} width={b.w} height={BH - 1} rx={3} fill={COLORS[i % COLORS.length]} />);
      out.push(<Rect key={`bl${i}`} x={b.x + 3} y={y + 3} width={Math.max(0, b.w - 6)} height={4} rx={2} fill="rgba(255,255,255,0.18)" />);
    });
    const topBlock = w.blocks[w.blocks.length - 1];
    // The block sliding above the tower.
    if (ph === 'play' && !w.over) out.push(<Rect key="mv" x={w.mx} y={levelY(w.blocks.length)} width={topBlock.w} height={BH - 1} rx={3} fill={COLORS[w.blocks.length % COLORS.length]} />);
    // Falling pieces.
    w.bits.forEach((b, i) => {
      const cx = b.x + b.w / 2, cy = levelY(b.level) + BH / 2 + (b.dy ?? 0);
      out.push(<Rect key={`f${i}`} x={-b.w / 2} y={-BH / 2} width={b.w} height={BH - 1} rx={3} fill={COLORS[b.level % COLORS.length]} transform={`translate(${cx.toFixed(1)} ${cy.toFixed(1)}) rotate(${(b.rot ?? 0).toFixed(1)})`} />);
    });
    // The dome and crescent that crown the minaret when a round ends.
    if (ph === 'over') {
      const cx = topBlock.x + topBlock.w / 2, y = levelY(w.blocks.length - 1), r = Math.max(14, Math.min(40, topBlock.w / 2.2));
      out.push(<Path key="dome" d={`M${cx - r} ${y} A${r} ${r} 0 0 1 ${cx + r} ${y} Z`} fill="#F2F8EC" />);
      out.push(<Rect key="pole" x={cx - 1.5} y={y - r - 18} width={3} height={18} fill={G_COL.amber} />);
      out.push(<Crescent2D key="cr" x={cx} y={y - r - 26} r={8} sky={SKY} />);
    }
    return out;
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
    <Stage2D name="stack" width={W} height={H} bg={SKY} step={step} draw={draw}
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
    </Stage2D>
  );
}
