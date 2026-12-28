// Makes the game sound effects and the running beat as small WAV files (original sounds, synthesised here, so
// there are no rights to worry about). Run with: node scripts/make-game-sounds.js
// Output: src/assets/sounds/game/*.wav (22 050 Hz, 16-bit, mono).
const fs = require('fs');
const path = require('path');

const RATE = 22050;
const OUT = path.join(__dirname, '..', 'src', 'assets', 'sounds', 'game');
fs.mkdirSync(OUT, { recursive: true });

// ---------- tiny synth ----------
const buf = secs => new Float32Array(Math.ceil(secs * RATE));
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 * 2 - 1; };
const note = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI note to Hz

/** Adds a tone into `b` from time t0: freq may change over time (f0 to f1), with an attack/decay envelope. */
function tone(b, t0, dur, f0, f1, { vol = 0.5, wave = 'sine', attack = 0.004, decay = 3, curve = 'exp' } = {}) {
  let ph = 0;
  const n = Math.floor(dur * RATE), start = Math.floor(t0 * RATE);
  for (let i = 0; i < n && start + i < b.length; i++) {
    const t = i / RATE, k = i / n;
    const f = curve === 'exp' ? f0 * Math.pow(f1 / f0, k) : f0 + (f1 - f0) * k;
    ph += (2 * Math.PI * f) / RATE;
    let v = Math.sin(ph);
    if (wave === 'tri') v = (2 / Math.PI) * Math.asin(Math.sin(ph));
    if (wave === 'soft') v = Math.tanh(Math.sin(ph) * 2.2) * 0.8; // a rounded square
    if (wave === 'bell') v = Math.sin(ph) + 0.35 * Math.sin(ph * 2.76) + 0.18 * Math.sin(ph * 5.4);
    const env = Math.min(1, t / attack) * Math.exp(-decay * k * 3);
    b[start + i] += v * env * vol;
  }
}

/** Adds filtered noise: `lo`/`hi` are one-pole smoothing amounts (higher lo = darker, hi removes rumble). */
function noise(b, t0, dur, { vol = 0.4, attack = 0.002, decay = 4, lo = 0.3, hi = 0, swell = false } = {}) {
  const n = Math.floor(dur * RATE), start = Math.floor(t0 * RATE);
  let l = 0, h = 0;
  for (let i = 0; i < n && start + i < b.length; i++) {
    const k = i / n;
    const x = rnd();
    l += (x - l) * (1 - lo);
    const y = l - h; h += (l - h) * hi;
    const env = swell ? Math.sin(Math.PI * k) : Math.min(1, i / (attack * RATE)) * Math.exp(-decay * k * 3);
    b[start + i] += (hi ? y : l) * env * vol;
  }
}

function write(name, b, gain = 1) {
  let peak = 0;
  for (const v of b) peak = Math.max(peak, Math.abs(v));
  const g = peak > 0 ? (0.89 / peak) * gain : 1;
  const data = Buffer.alloc(b.length * 2);
  for (let i = 0; i < b.length; i++) {
    // A short fade at the very end so nothing clicks.
    const fade = Math.min(1, (b.length - i) / (RATE * 0.004));
    data.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(b[i] * g * fade * 32767))), i * 2);
  }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVE', 8);
  h.write('fmt ', 12); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24); h.writeUInt32LE(RATE * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34);
  h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(path.join(OUT, name + '.wav'), Buffer.concat([h, data]));
  console.log(name, (b.length / RATE).toFixed(2) + 's');
}

// ---------- effects ----------
{ // Lantern collected: a bright two-note chime.
  const b = buf(0.32);
  tone(b, 0, 0.08, note(88), note(88), { wave: 'bell', vol: 0.5, decay: 1.4 });
  tone(b, 0.06, 0.26, note(95), note(95), { wave: 'bell', vol: 0.55, decay: 1.2 });
  write('coin', b, 0.85);
}
{ // The same, a step higher (alternated so a row of lanterns sings up).
  const b = buf(0.32);
  tone(b, 0, 0.08, note(90), note(90), { wave: 'bell', vol: 0.5, decay: 1.4 });
  tone(b, 0.06, 0.26, note(97), note(97), { wave: 'bell', vol: 0.55, decay: 1.2 });
  write('coin2', b, 0.85);
}
{ // Jump: a springy rising sweep with a puff of air.
  const b = buf(0.26);
  tone(b, 0, 0.22, 260, 820, { wave: 'tri', vol: 0.55, decay: 1.1 });
  noise(b, 0, 0.12, { vol: 0.18, lo: 0.6, hi: 0.05, decay: 2.5 });
  write('jump', b, 0.8);
}
{ // Lane change: a quick swish.
  const b = buf(0.16);
  noise(b, 0, 0.16, { vol: 0.6, lo: 0.45, hi: 0.12, swell: true });
  write('swish', b, 0.7);
}
{ // Crash: a heavy thud, a crunch and a falling tone.
  const b = buf(0.75);
  tone(b, 0, 0.4, 140, 38, { vol: 0.9, decay: 1.2 });
  noise(b, 0, 0.45, { vol: 0.7, lo: 0.55, decay: 2.2 });
  tone(b, 0.05, 0.6, 420, 90, { wave: 'soft', vol: 0.28, decay: 1.4 });
  write('crash', b);
}
{ // Power-up: a fast rising sparkle.
  const b = buf(0.62);
  [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(b, i * 0.055, 0.2, note(n), note(n), { wave: 'bell', vol: 0.42, decay: 1.6 }));
  noise(b, 0.05, 0.5, { vol: 0.08, lo: 0.1, hi: 0.4, decay: 1.5 });
  write('power', b, 0.85);
}
{ // Power-up running out: three falling blips.
  const b = buf(0.42);
  [84, 79, 72].forEach((n, i) => tone(b, i * 0.11, 0.14, note(n), note(n), { wave: 'tri', vol: 0.45, decay: 2 }));
  write('powerEnd', b, 0.75);
}
{ // Shield breaking: a bubbly bwomp.
  const b = buf(0.42);
  tone(b, 0, 0.36, 900, 160, { wave: 'sine', vol: 0.7, decay: 1.4 });
  noise(b, 0, 0.2, { vol: 0.3, lo: 0.2, hi: 0.3, decay: 3 });
  write('shield', b, 0.85);
}
{ // Glide: a rising whoosh of wind.
  const b = buf(0.9);
  noise(b, 0, 0.9, { vol: 0.7, lo: 0.75, hi: 0.03, swell: true });
  tone(b, 0, 0.8, 180, 520, { wave: 'sine', vol: 0.12, decay: 0.6 });
  write('whoosh', b, 0.8);
}
{ // Start: a bright "go" chord.
  const b = buf(0.7);
  [84, 88, 91].forEach(n => tone(b, 0, 0.7, note(n), note(n), { wave: 'bell', vol: 0.35, decay: 1 }));
  write('go', b, 0.8);
}
{ // Game over: three gentle falling notes.
  const b = buf(0.9);
  [76, 72, 67].forEach((n, i) => tone(b, i * 0.16, 0.4, note(n), note(n), { wave: 'tri', vol: 0.45, decay: 1.2 }));
  write('over', b, 0.75);
}
{ // Bubble pop.
  const b = buf(0.12);
  tone(b, 0, 0.07, 520, 1500, { vol: 0.7, decay: 2.2 });
  noise(b, 0, 0.03, { vol: 0.25, lo: 0.1, hi: 0.3, decay: 4 });
  write('pop', b, 0.8);
}
{ // A block landing on the stack: a woody thunk.
  const b = buf(0.22);
  tone(b, 0, 0.2, 240, 150, { vol: 0.8, decay: 2.4 });
  noise(b, 0, 0.08, { vol: 0.35, lo: 0.5, decay: 4 });
  write('thunk', b, 0.85);
}
{ // A perfect fit: a clear ding.
  const b = buf(0.55);
  tone(b, 0, 0.55, note(91), note(91), { wave: 'bell', vol: 0.5, decay: 0.9 });
  tone(b, 0, 0.55, note(96), note(96), { wave: 'bell', vol: 0.3, decay: 1.1 });
  write('ding', b, 0.8);
}
{ // A soft bounce (sky jumper landing on a cloud).
  const b = buf(0.2);
  tone(b, 0, 0.18, 300, 640, { wave: 'sine', vol: 0.6, decay: 1.6 });
  write('boing', b, 0.75);
}

// ---------- the running beat ----------
// Percussion only (a frame drum's low "dum" and sharp "tak", with a soft shaker): no melodic instruments.
// Rhythm per bar of eight eighth-notes: dum tak . tak dum . tak . (a classic "maqsum" pattern), 112 beats a minute.
{
  const bpm = 112, eighth = 60 / bpm / 2, bars = 4;
  const len = bars * 8 * eighth;
  const b = buf(len);
  const dum = t => { tone(b, t, 0.3, 105, 52, { vol: 0.95, decay: 1.4 }); noise(b, t, 0.08, { vol: 0.25, lo: 0.7, decay: 3 }); };
  const tak = (t, v = 0.55) => { noise(b, t, 0.07, { vol: v, lo: 0.05, hi: 0.35, decay: 3.5 }); tone(b, t, 0.05, 1900, 1500, { vol: v * 0.25, decay: 3 }); };
  const shake = (t, v) => noise(b, t, 0.045, { vol: v, lo: 0, hi: 0.6, decay: 3 });
  const pattern = ['D', 'T', '.', 'T', 'D', '.', 'T', '.'];
  for (let bar = 0; bar < bars; bar++) {
    pattern.forEach((p, i) => {
      const t = (bar * 8 + i) * eighth;
      if (p === 'D') dum(t);
      if (p === 'T') tak(t);
      shake(t, i % 2 ? 0.08 : 0.12);
      shake(t + eighth / 2, 0.06);
    });
    if (bar === bars - 1) { tak(len - eighth * 0.5, 0.4); tak(len - eighth * 0.25, 0.35); } // a little fill into the loop
  }
  write('beat', b, 0.8);
}
