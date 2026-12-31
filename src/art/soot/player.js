// Plays one baked Soot animation: keeps the clock, runs the ear and scarf physics at a fixed
// 60 steps per second, and returns finished pixels. Used by the sprite sheet and by the game.
import { compose } from './compose.js';
import { SootPhysics } from './physics.js';
import { FACES, faceAt, faceBetween, CHANGE } from './head.js';

export class SootPlayer {
  constructor(anim) { this.mood = null; this.set(anim); }
  set(anim, keepPhysics = false) {
    this.anim = anim; this.i = 0; this.left = anim.frames[0].ms; this.done = false;
    if (!keepPhysics) { this.t = 0; this.from = null; }
    if (!keepPhysics || !this.phys) this.phys = new SootPhysics();
    this.phys.unwind(anim.frames[0].ears);
    this.sim();
  }
  // How he feels (a name from FACES, or null). It can change at any moment, in any animation: his
  // brows, eyes, mouth and ears move over to the new feeling while the body carries on.
  feel(mood) {
    if (mood === (this.mood || null)) return;
    this.from = this.face(); this.mood = mood; this.changed = this.t;
  }
  face() {
    const base = this.frame.face || 'normal', own = (FACES[base] || base).own, f = this.mood && !own ? FACES[this.mood] : faceAt(base, this.t);
    if (this.from && this.t - this.changed < CHANGE) return faceBetween(this.from, faceAt(f, this.t), this.t - this.changed);
    return base === 'blink' && this.mood ? { ...faceAt(f, this.t), eye: 'lid' } : faceAt(f, this.t);
  }
  get frame() { return this.anim.frames[this.i]; }
  sim() {
    const f = this.frame, m = this.mood && !(FACES[f.face] || f.face || {}).own && f.hd && FACES[this.mood].ears;
    let e = f.ears;
    if (m) { // his ears follow the mood: fully when he stands, a little when he runs or jumps
      const k = f.ground ? 1 : 0.5;
      e = f.hd[3] === 'front' ? e.map((v, i) => v + m[i] * k) : [e[0] + m[0] * 0.3, e[1] + m[1] * 0.3, e[2] + m[0] * 0.12, e[3] + m[1] * 0.3];
      if (!f.hd[2]) { e[0] = Math.max(e[0], -1.85); e[2] = Math.min(e[2], 1.6); }
    }
    this.pose = this.phys.step(e, f.headAt, f.knot, f.vel || [0, 0], 0, f.size || 1, f.ground ? -2.6 : null);
  }
  // stand still for one step: ears, scarf and face go on, the frame does not change
  wait() { this.t++; this.sim(); }
  // one 1/60 second step
  step() {
    this.t++;
    this.left -= 1000 / 60;
    while (this.left <= 0) {
      if (this.i < this.anim.frames.length - 1) this.i++;
      else if (this.anim.loop) { this.i = this.anim.loopFrom || 0; this.phys.unwind(this.frame.ears); } // loopFrom: frames before it are an intro
      else { this.done = true; this.left = 1e9; break; }
      this.left += this.frame.ms;
    }
    this.sim();
  }
  pixels(opts = {}) {
    const glow = this.anim.power !== 'none' ? this.t >> 2 : null;
    return compose(this.frame, this.pose.ears, this.pose.scarf, { glow, t: this.t >> 2, clock: this.t, face: this.face(), ...opts });
  }
}
