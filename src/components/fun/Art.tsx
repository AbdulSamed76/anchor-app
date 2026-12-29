import React from 'react';
import { TONES, type Tone } from '../soft';
import { Icon3D, type Icon3DName } from '../Icon3D';

// The icons on tiles, stat cards and big buttons: glossy 3D icons, each with a soft colour for the square it sits on.
// `size` is the space the icon sits in.
const ART = {
  breathe: ['leaf', 'sky'], game: ['game', 'lilac'], heart: ['heart', 'rose'], beads: ['beads', 'teal'],
  chat: ['chat', 'green'], quran: ['book', 'green'], runner: ['shoe', 'gold'], jumper: ['rocket', 'sky'],
  minaret: ['mosque', 'green'], camel: ['camel', 'gold'], bubbles: ['bubbles', 'sky'], shield: ['shield', 'green'],
  lifebuoy: ['buoy', 'rose'], star: ['star', 'gold'], scroll: ['scroll', 'gold'], eye: ['eye', 'teal'],
  calendar: ['calendar', 'green'], moon: ['moon', 'gold'], sort: ['droplet', 'teal'],
} satisfies Record<string, [Icon3DName, Tone]>;
export type ArtName = keyof typeof ART;

/** The soft tint that goes behind an icon (for the circle or square it sits on). */
export const artTint = (name: ArtName) => TONES[ART[name][1]].bg;

/** `color` and `sw` are kept for callers written for the old line icons; 3D icons carry their own colours. */
export function Art({ name, size = 64 }: { name: ArtName; size?: number; color?: string; sw?: number }) {
  return <Icon3D name={ART[name][0]} size={Math.round(size * 0.82)} />;
}
