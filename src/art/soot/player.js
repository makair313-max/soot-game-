// Plays one baked Soot animation: keeps the clock, runs the ear and scarf physics at a fixed
// 60 steps per second, and returns finished pixels. Used by the sprite sheet and by the game.
import { compose } from './compose.js';
import { SootPhysics } from './physics.js';

export class SootPlayer {
  constructor(anim) { this.set(anim); }
  set(anim, keepPhysics = false) {
    this.anim = anim; this.i = 0; this.left = anim.frames[0].ms; this.t = 0; this.done = false;
    if (!keepPhysics || !this.phys) this.phys = new SootPhysics();
    this.phys.unwind(anim.frames[0].ears);
    this.sim();
  }
  get frame() { return this.anim.frames[this.i]; }
  sim() {
    const f = this.frame;
    this.pose = this.phys.step(f.ears, f.headAt, f.knot, f.vel || [0, 0], 0, f.size || 1, f.ground ? -2.6 : null);
  }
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
    return compose(this.frame, this.pose.ears, this.pose.scarf, { glow, t: this.t >> 2, ...opts });
  }
}
