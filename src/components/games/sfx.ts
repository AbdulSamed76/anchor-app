import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { kv } from '../../lib/storage';

// Game sounds: short effects (made by scripts/make-game-sounds.js) and a percussion-only running beat.
// Each effect has a few players so quick repeats (a row of lanterns) overlap instead of cutting each other off.
// One switch mutes everything, and it is remembered on the phone.

const FILES = {
  coin: require('../../assets/sounds/game/coin.wav'),
  coin2: require('../../assets/sounds/game/coin2.wav'),
  jump: require('../../assets/sounds/game/jump.wav'),
  swish: require('../../assets/sounds/game/swish.wav'),
  crash: require('../../assets/sounds/game/crash.wav'),
  power: require('../../assets/sounds/game/power.wav'),
  powerEnd: require('../../assets/sounds/game/powerEnd.wav'),
  shield: require('../../assets/sounds/game/shield.wav'),
  whoosh: require('../../assets/sounds/game/whoosh.wav'),
  go: require('../../assets/sounds/game/go.wav'),
  over: require('../../assets/sounds/game/over.wav'),
  pop: require('../../assets/sounds/game/pop.wav'),
  thunk: require('../../assets/sounds/game/thunk.wav'),
  ding: require('../../assets/sounds/game/ding.wav'),
  boing: require('../../assets/sounds/game/boing.wav'),
} as const;
export type Sfx = keyof typeof FILES;

const VOLUME: Partial<Record<Sfx, number>> = { swish: 0.5, coin: 0.7, coin2: 0.7, jump: 0.75, whoosh: 0.8 };
const POOL = 3;
const pools = new Map<Sfx, { players: AudioPlayer[]; next: number }>();
let beat: AudioPlayer | null = null;
let muted = false;
let ready = false;
const listeners = new Set<(m: boolean) => void>();
const KEY = 'anchor.game.muted';

/** Loads the sounds once (cheap to call again). */
export function loadSfx() {
  if (ready) return;
  ready = true;
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  kv.get(KEY).then(v => { if (v === '1') setMuted(true); }).catch(() => {});
  for (const k of Object.keys(FILES) as Sfx[]) {
    try {
      const players = Array.from({ length: k === 'coin' || k === 'coin2' || k === 'pop' ? POOL : 2 }, () => {
        const p = createAudioPlayer(FILES[k]);
        p.volume = VOLUME[k] ?? 0.9;
        return p;
      });
      pools.set(k, { players, next: 0 });
    } catch {
      // Audio not available: the game still plays, silently.
    }
  }
}

/** Plays a sound effect from the start. */
export function sfx(k: Sfx) {
  if (muted) return;
  const pool = pools.get(k);
  if (!pool) return;
  const p = pool.players[pool.next];
  pool.next = (pool.next + 1) % pool.players.length;
  try {
    p.seekTo(0).catch(() => {});
    p.play();
  } catch {
    // ignore
  }
}

/** Starts (or stops) the looping running beat. */
export function playBeat(on: boolean) {
  try {
    if (on) {
      if (!beat) { beat = createAudioPlayer(require('../../assets/sounds/game/beat.wav')); beat.loop = true; beat.volume = 0.5; }
      if (muted) return;
      beat.seekTo(0).catch(() => {});
      beat.play();
    } else beat?.pause();
  } catch {
    // ignore
  }
}

/** Speeds the beat up a little as the run gets faster. */
export function beatSpeed(rate: number) {
  try { if (beat) beat.setPlaybackRate(rate); } catch { /* not supported here */ }
}

export const isMuted = () => muted;
export function setMuted(m: boolean) {
  muted = m;
  kv.set(KEY, m ? '1' : '0').catch(() => {});
  if (m) beat?.pause();
  listeners.forEach(f => f(m));
}
export function onMuted(f: (m: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; }
