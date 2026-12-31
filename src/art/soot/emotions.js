// Soot's cutscene emotions. Each one is a target face plus a small living movement (breathing,
// trembling, sobbing, bouncing). Face moves between them with springs: eyes lead, brows and mouth
// follow, ears swing in last, so a change of mood is always animated and never a cut.
import { NEUTRAL } from './portrait.js';

const s = Math.sin;
const pulse = (t, at, len) => (t >= at && t < at + len ? s(((t - at) / len) * Math.PI) : 0);
const hop = (t, n) => Math.abs(s((t / n) * Math.PI));

// face: numbers that differ from neutral.  live(t): extra movement on top, t in frames (12 per second),
// every one repeats after `loop` frames.  blink: frames at which he blinks.
export const EMOTIONS = {
  neutral: { loop: 48, blink: [30], face: {}, live: (t) => ({ hy: s((t / 24) * Math.PI) * 0.8, nose: t % 24 > 20 ? 1 : 0 }) },
  happy: {
    loop: 32, blink: [],
    face: { low: 0.36, open: 1.04, smile: 1, mouth: 0.4, mw: 1.15, brow: 0.8, blush: 1, na: -0.24, nb: 0.1, fa: 0.24, fb: -0.1, pupil: 1.12 },
    live: (t) => ({ hy: -hop(t, 16) * 2.4, na: -s((t / 16) * Math.PI) * 0.06, fa: s((t / 16) * Math.PI) * 0.06, shoulders: hop(t, 16) }),
  },
  curious: {
    loop: 48, blink: [22],
    face: { open: 1.1, pupil: 1.18, gx: 2.6, gy: -1.6, brow: 0.6, browIn: 0.35, smile: 0.1, mouth: 0, mw: 0.7, tilt: -3.2, hx: 3, na: -0.62, nb: -1.1, fa: 0.1, fb: 0.05 },
    live: (t) => ({ nose: [0, 1, 0, -1][(t >> 1) & 3] * (t % 24 < 10 ? 1 : 0), gx: t > 30 ? -4.6 : 0, hy: s((t / 24) * Math.PI) * 0.8, fa: pulse(t, 30, 6) * 0.16 }),
  },
  scared: {
    loop: 24, blink: [],
    face: { open: 1.2, pupil: 0.5, brow: 0.8, browIn: 1, smile: -0.7, mouth: 0, mw: 1.05, wob: 1, na: -1.28, nb: -0.55, fa: -1.02, fb: -0.75, shoulders: 7, hy: 4, sweat: 0.6, paws: 1, pawY: 6, slant: -0.12 },
    live: (t) => ({ hx: t & 1 ? 0.6 : -0.6, gx: t > 12 ? 1.8 : -1.8, sweat: (t % 24) / 40, pupil: s(t * 0.9) * 0.03 }),
  },
  sad: {
    loop: 48, blink: [26],
    face: { open: 0.8, slant: -0.42, pupil: 1.12, gx: -1.2, gy: 3, brow: -0.1, browIn: 1, smile: -0.9, mouth: 0, mw: 0.85, well: 0.55, na: -1.75, nb: -0.85, fa: 1.75, fb: 0.85, hy: 4, tilt: 1.4, shoulders: -3 },
    live: (t) => ({ hy: s((t / 24) * Math.PI) * 1, well: s((t / 24) * Math.PI) * 0.15, wob: t > 34 && t < 44 ? 0.7 : 0 }),
  },
  crying: {
    loop: 24, blink: [],
    face: { open: 0, low: 0, slant: -0.2, brow: 0.1, browIn: 1.15, smile: -0.8, mouth: 0.6, mw: 1.15, wob: 0.5, tears: 1, blush: 0.6, na: -1.95, nb: -0.85, fa: 1.95, fb: 0.85, hy: 3, shoulders: 3 },
    live: (t) => ({ hy: -hop(t, 6) * 1.6, shoulders: hop(t, 6) * 2.4, mouth: hop(t, 6) * 0.12 }),
  },
  angry: {
    loop: 24, blink: [],
    face: { open: 1, slant: 0.62, low: 0.14, pupil: 0.72, brow: -0.75, browIn: -1.1, smile: -0.5, teeth: 1, mw: 1.05, na: -0.95, nb: 0.35, fa: -0.55, fb: 0.4, hy: 2, shoulders: 4, hx: 2 },
    live: (t) => ({ hx: (t % 12 < 6 && t & 1 ? 0.8 : 0), shoulders: s((t / 12) * Math.PI) * 1.2, na: s((t / 6) * Math.PI) * 0.03, fa: s((t / 6) * Math.PI) * 0.03 }),
  },
  determined: {
    loop: 48, blink: [34],
    face: { open: 0.98, slant: 0.4, pupil: 0.95, gx: 1.6, brow: -0.5, browIn: -0.75, smile: 0.35, mouth: 0, mw: 0.95, na: -0.34, nb: 0.12, fa: 0.06, fb: 0.1, shoulders: 1, wind: 0.8, hx: 2 },
    live: (t) => ({ wind: s((t / 24) * Math.PI) * 0.12, hy: s((t / 24) * Math.PI) * 0.7, na: s((t / 12) * Math.PI) * 0.03, fa: s((t / 12) * Math.PI + 1) * 0.03 }),
  },
  shocked: {
    loop: 24, blink: [],
    face: { open: 1.32, pupil: 0.42, brow: 1.5, browIn: 0.2, smile: -0.1, mouth: 0.85, mw: 0.72, na: -0.04, nb: 0, fa: 0.04, fb: 0, hy: -4, shoulders: 6 },
    live: (t) => ({ hx: t < 8 && t & 1 ? 1 : 0, pupil: s(t * 0.8) * 0.03, na: t & 1 ? 0.012 : -0.012, fa: t & 1 ? -0.012 : 0.012 }),
  },
  tired: {
    loop: 60, blink: [],
    face: { open: 0.44, pupil: 0.98, gy: 3.4, brow: -0.35, browIn: 0.35, smile: -0.25, mouth: 0, mw: 0.85, na: -1.2, nb: -0.6, fa: 1.05, fb: 0.7, hy: 5, shoulders: -4 },
    live: (t) => ({ open: -pulse(t, 14, 22) * 0.36 + (t >= 36 && t < 40 ? 0.12 : 0), hy: pulse(t, 14, 24) * 4 - pulse(t, 37, 5) * 1.5, fa: pulse(t, 38, 6) * -0.12 }),
  },
  relieved: {
    loop: 48, blink: [],
    face: { open: 0, low: 0, smile: 0.8, mouth: 0, mw: 0.95, brow: 0.5, browIn: 0.6, na: -0.62, nb: -0.35, fa: 0.62, fb: 0.4, hy: 3, shoulders: -4, blush: 0.4 },
    live: (t) => ({ hy: s((t / 24) * Math.PI) * 1.6, shoulders: -s((t / 24) * Math.PI) * 2.4, mouth: pulse(t, 25, 18) * 0.24, puff: t >= 28 && t < 46 ? (t - 28) / 18 : 0 }),
  },
  laughing: {
    loop: 16, blink: [],
    face: { low: 1, open: 0, smile: 1, mouth: 0.95, mw: 1.18, teeth: 1, brow: 0.95, blush: 1, na: -0.5, nb: 0.15, fa: 0.44, fb: -0.1, hy: -2, well: 0 },
    live: (t) => ({ hy: -hop(t, 4) * 2.6, shoulders: hop(t, 4) * 3.2, mouth: -hop(t, 4) * 0.12, na: -hop(t, 4) * 0.1, fa: hop(t, 4) * 0.1, tilt: s((t / 8) * Math.PI) * 1.2 }),
  },
};
// Extra: asleep, for the nap in the opening scene.
EMOTIONS.asleep = {
  loop: 60, blink: [],
  face: { open: 0, low: 0, smile: 0.35, mouth: 0, mw: 0.75, brow: -0.1, na: -1.35, nb: -0.6, fa: 0.95, fb: 0.8, hy: 5, shoulders: -5, tilt: 2.2 },
  live: (t) => ({ hy: s((t / 30) * Math.PI) * 2, shoulders: -s((t / 30) * Math.PI) * 2.5, nose: t > 40 && t < 48 ? [0, 1, 0, -1][t & 3] : 0, na: pulse(t, 44, 6) * 0.18 }),
};
// The ones named in the design brief, in display order.
export const EMOTION_NAMES = ['happy', 'curious', 'scared', 'sad', 'crying', 'angry', 'determined', 'shocked', 'tired', 'relieved', 'laughing'];

// How quickly each feature moves [pull, damping]: eyes snap, brows follow, ears swing.
const RATE = { open: [0.5, 0.9], low: [0.42, 0.85], slant: [0.42, 0.85], pupil: [0.34, 0.72], gx: [0.5, 1], gy: [0.5, 1], brow: [0.32, 0.7], browIn: [0.32, 0.72], na: [0.16, 0.4], nb: [0.12, 0.34], fa: [0.14, 0.38], fb: [0.11, 0.33], hx: [0.3, 0.8], hy: [0.26, 0.62], tilt: [0.24, 0.7], tears: [0.05, 0.5], well: [0.08, 0.6], blush: [0.1, 0.6], sweat: [0.45, 0.9], paws: [0.2, 0.7] };

export class Face {
  constructor(emotion = 'neutral') {
    this.v = {}; this.x = { ...NEUTRAL, ...EMOTIONS[emotion].face }; this.clock = 0; this.sway = 0; this.set(emotion);
  }
  set(emotion) { this.name = emotion; this.e = EMOTIONS[emotion]; this.t = 0; return this; }
  // One animation frame (12 per second). Returns a complete pose for portrait.draw().
  step() {
    const target = { ...NEUTRAL, ...this.e.face }, live = this.e.live(this.t % this.e.loop), out = {};
    for (const k in target) {
      if (k === 't' || k === 'sway') continue;
      const [pull, damp] = RATE[k] || [0.3, 0.75];
      this.v[k] = (this.v[k] || 0) + (target[k] - this.x[k]) * pull - (this.v[k] || 0) * damp;
      this.x[k] += this.v[k];
      out[k] = this.x[k] + (live[k] || 0);
    }
    const b = this.e.blink.map((q) => (this.t % this.e.loop) - q).find((q) => q >= 0 && q < 4);
    if (b !== undefined) out.open *= [0.45, 0, 0, 0.55][b];
    for (const k of ['wob', 'nose', 'puff', 'sweat', 'tears', 'well', 'mouth', 'open', 'low']) out[k] = Math.max(k === 'nose' ? -1 : 0, out[k]);
    this.sway += (Math.PI * 2 * Math.max(1, Math.round(this.e.loop / 48))) / this.e.loop; // whole waves per loop
    out.sway = this.sway; out.t = this.clock++; this.t++;
    return out;
  }
  settle(n = 60) { let p; for (let i = 0; i < n; i++) p = this.step(); this.t = 0; return p; }
}
