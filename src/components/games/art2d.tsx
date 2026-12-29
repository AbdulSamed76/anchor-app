import React from 'react';
import { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import { G_COL, TravellerArt } from './kit';

// Flat 2D drawings for the games, in the app's greens. Each takes a position (the bottom centre unless noted)
// and a scale, so the same drawing serves near and far.

export type PowerKind = 'magnet' | 'glide' | 'spring' | 'double' | 'shield';
export const POWER_COLOR: Record<PowerKind, string> = { magnet: '#E0524A', glide: '#7FC8F8', spring: '#F2B84B', double: '#F7D27A', shield: '#7FD6A4' };

const at = (x: number, y: number, s: number, r = 0) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${s.toFixed(3)})`;

/** The traveller, feet at (x, y). Drawn 40 × 60 at scale 1. */
export function Traveller2D({ x, y, s = 1, phase = 0, air = false, flip = false, rot = 0 }: { x: number; y: number; s?: number; phase?: number; air?: boolean; flip?: boolean; rot?: number }) {
  return (
    <G transform={at(x, y, s, rot)}>
      <G transform={`scale(${flip ? -1 : 1} 1) translate(-20 -60)`}><TravellerArt phase={phase} air={air} /></G>
    </G>
  );
}

/** A grey rock, bottom centre at (x, y), about 44 wide at scale 1. */
export function Rock2D({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={at(x, y, s)}>
      <Ellipse cx={0} cy={0} rx={24} ry={4} fill="rgba(0,0,0,0.2)" />
      <Path d="M-22 0 Q-24 -16 -10 -26 Q4 -34 16 -22 Q26 -12 22 0 Z" fill="#7D8C80" />
      <Path d="M-10 -26 Q4 -34 16 -22 Q8 -24 -2 -20 Q-8 -18 -10 -26 Z" fill="#A3B1A6" />
    </G>
  );
}

/** A cypress tree, bottom centre at (x, y), about 70 tall at scale 1. */
export function Tree2D({ x, y, s = 1, color = '#1E6B40' }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <G transform={at(x, y, s)}>
      <Ellipse cx={0} cy={0} rx={16} ry={3.5} fill="rgba(0,0,0,0.2)" />
      <Rect x={-3} y={-10} width={6} height={10} fill="#5B4632" />
      <Path d="M0 -72 Q16 -46 13 -18 Q8 -8 0 -8 Q-8 -8 -13 -18 Q-16 -46 0 -72 Z" fill={color} />
      <Path d="M0 -72 Q-16 -46 -13 -18 Q-8 -8 0 -8 Q-4 -40 0 -72 Z" fill="rgba(255,255,255,0.12)" />
    </G>
  );
}

/** A glowing lantern, centre at (x, y), about 26 tall at scale 1. */
export function Lantern2D({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <G transform={at(x, y, s)}>
      <Circle cx={0} cy={0} r={18} fill={G_COL.glow} opacity={0.25} />
      <Rect x={-2} y={-17} width={4} height={4} fill={G_COL.forest} />
      <Path d="M-8 -13 L8 -13 L10 8 L-10 8 Z" fill={G_COL.amber} />
      <Path d="M-4 -9 L4 -9 L5 4 L-5 4 Z" fill={G_COL.glow} />
      <Rect x={-11} y={8} width={22} height={4} rx={2} fill={G_COL.forest} />
    </G>
  );
}

/** A floating power-up: a coloured orb with a white sign, centre at (x, y). */
export function Power2D({ x, y, s = 1, kind }: { x: number; y: number; s?: number; kind: PowerKind }) {
  const c = POWER_COLOR[kind];
  const sign: Record<PowerKind, React.ReactNode> = {
    magnet: <Path d="M-7 -6 L-7 2 Q-7 8 0 8 Q7 8 7 2 L7 -6 L3 -6 L3 2 Q3 4 0 4 Q-3 4 -3 2 L-3 -6 Z" fill="#FFFFFF" />,
    glide: <Path d="M-10 2 Q-4 -8 0 0 Q4 -8 10 2 Q4 -2 0 4 Q-4 -2 -10 2 Z" fill="#FFFFFF" />,
    spring: <Path d="M-6 6 L6 3 L-6 0 L6 -3 L-6 -6" stroke="#FFFFFF" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" />,
    double: <Path d="M-7 -6 L7 6 M7 -6 L-7 6" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" />,
    shield: <Path d="M0 -8 L7 -5 Q7 4 0 8 Q-7 4 -7 -5 Z" fill="#FFFFFF" />,
  };
  return (
    <G transform={at(x, y, s)}>
      <Circle cx={0} cy={0} r={22} fill={c} opacity={0.25} />
      <Circle cx={0} cy={0} r={15} fill={c} />
      <Circle cx={-5} cy={-6} r={4} fill="#FFFFFF" opacity={0.5} />
      {sign[kind]}
    </G>
  );
}

/** A soft cloud you can land on: top-left at (x, y), w wide. */
export function Cloud2D({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <G transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <Ellipse cx={w / 2} cy={14} rx={w / 2} ry={10} fill="#C9E3D2" />
      <Circle cx={w * 0.32} cy={8} r={w * 0.17} fill="#E9F5EC" />
      <Circle cx={w * 0.58} cy={5} r={w * 0.21} fill="#F4FAF5" />
      <Ellipse cx={w / 2} cy={10} rx={w / 2 - 4} ry={8} fill="#F4FAF5" />
    </G>
  );
}

/** A five-pointed star, centre at (x, y), radius r. */
export function Star2D({ x, y, r = 10, color = G_COL.glow }: { x: number; y: number; r?: number; color?: string }) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    return `${(x + Math.cos(a) * rr).toFixed(1)},${(y + Math.sin(a) * rr).toFixed(1)}`;
  }).join(' ');
  return <Polygon points={pts} fill={color} />;
}

/** A crescent moon, centre at (x, y), radius r, cut with the sky colour. */
export function Crescent2D({ x, y, r, sky }: { x: number; y: number; r: number; sky: string }) {
  return (
    <G>
      <Circle cx={x} cy={y} r={r * 1.6} fill="#F7E7B4" opacity={0.08} />
      <Circle cx={x} cy={y} r={r} fill="#F4E3A6" />
      <Circle cx={x + r * 0.42} cy={y - r * 0.18} r={r * 0.86} fill={sky} />
    </G>
  );
}

/** A mosque silhouette, bottom centre at (x, y), about 120 wide at scale 1. */
export function Mosque2D({ x, y, s = 1, color }: { x: number; y: number; s?: number; color: string }) {
  return (
    <G transform={at(x, y, s)} fill={color}>
      <Rect x={-40} y={-30} width={80} height={30} />
      <Path d="M-26 -30 Q-26 -66 0 -72 Q26 -66 26 -30 Z" />
      <Rect x={-1.5} y={-84} width={3} height={13} />
      <Rect x={-56} y={-78} width={9} height={78} />
      <Path d="M-58 -78 L-51.5 -92 L-45 -78 Z" />
      <Rect x={47} y={-78} width={9} height={78} />
      <Path d="M45 -78 L51.5 -92 L58 -78 Z" />
    </G>
  );
}

/** A wide rounded hill, centre of its base at (x, y), radius r, squashed to h tall. */
export function Hill2D({ x, y, r, h, color }: { x: number; y: number; r: number; h: number; color: string }) {
  return <Ellipse cx={x} cy={y} rx={r} ry={h} fill={color} />;
}
