// Springs for Soot's ears and a rope for his scarf. Runs at a fixed 60 steps per second, both in
// the game and when the sprite sheet is baked, so what gets approved is what gets played.
const STEP = 0.085; // ears snap to small angle steps (one pixel at the tip) so they never shimmer

class Spring {
  constructor(v, k, c) { this.x = v; this.v = 0; this.k = k; this.c = c; this.q = v; }
  step(target, push = 0) {
    this.v += (target - this.x) * this.k - this.v * this.c + push;
    this.x += this.v;
    if (Math.abs(this.x - this.q) > STEP * 0.62) this.q = Math.round(this.x / STEP) * STEP;
    return this.q;
  }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class SootPhysics {
  constructor() { this.t = 0; this.ready = false; }
  reset(ears, anchor) {
    this.na = new Spring(ears[0], 0.075, 0.34); this.nb = new Spring(ears[1], 0.06, 0.26);
    this.fa = new Spring(ears[2], 0.085, 0.36); this.fb = new Spring(ears[3], 0.068, 0.28);
    this.ax = anchor[0]; this.ay = anchor[1]; this.vx = 0; this.vy = 0;
    this.rope = [];
    for (let i = 0; i < 7; i++) this.rope.push({ x: anchor[0] - i * 2.6, y: anchor[1] + i * 0.6, px: anchor[0] - i * 2.6, py: anchor[1] + i * 0.6 });
    this.ready = true;
  }
  // A somersault leaves the ear angles a whole turn ahead. Forget full turns when a new animation
  // starts, or the ears would spin all the way back around his head.
  unwind(ears) {
    if (!this.ready) return;
    for (const [s, target] of [[this.na, ears[0]], [this.fa, ears[2]]]) {
      const turns = Math.round((s.x - target) / (2 * Math.PI)) * 2 * Math.PI;
      s.x -= turns; s.q -= turns;
    }
  }
  // ears: target [na, nb, fa, fb]; head: head position; knot: scarf knot position (both relative
  // to Soot); vel: Soot's speed through the air in pixels per step; dir: 1 facing right, -1 left
  // (everything here is worked out facing right, so vel.x is speed toward his face).
  step(ears, head, knot, vel, wind = 0, size = 1, floor = null) {
    if (!this.ready) this.reset(ears, knot);
    this.t++;
    if (this.hx === undefined) { this.hx = head[0]; this.hy = head[1]; }
    const mx = clamp(vel[0] + (head[0] - this.hx), -7, 7), my = clamp(vel[1] + (head[1] - this.hy), -7, 7);
    const ax = mx - this.vx, ay = my - this.vy;
    this.vx = mx; this.vy = my; this.hx = head[0]; this.hy = head[1];
    // a sudden move throws the ears the other way; falling lifts them, rising folds them
    const kick = clamp(-ax * 0.035 - ay * 0.012, -0.12, 0.12);
    const na = this.na.step(ears[0], kick), fa = this.fa.step(ears[2], kick * 0.85);
    const nb = this.nb.step(ears[1], kick * 1.1 - this.na.v * 0.12), fb = this.fb.step(ears[3], kick * 0.95 - this.fa.v * 0.12);
    // scarf rope
    const r = this.rope, breeze = Math.sin(this.t * 0.052) * 0.05 + Math.sin(this.t * 0.023 + 1) * 0.03;
    const airX = -vel[0] * 0.075 - 0.1 + breeze * 0.8 + wind, airY = -vel[1] * 0.06 + 0.05;
    r[0].x = r[0].px = knot[0]; r[0].y = r[0].py = knot[1];
    for (let i = 1; i < r.length; i++) {
      const p = r[i], dx = (p.x - p.px) * 0.86, dy = (p.y - p.py) * 0.86;
      p.px = p.x; p.py = p.y;
      const flap = Math.sin(this.t * (0.09 + Math.abs(vel[0]) * 0.055) - i * 0.95) * (0.07 + Math.abs(vel[0]) * 0.016 + Math.abs(vel[1]) * 0.012);
      p.x += dx + airX - flap * vel[1] * 0.12; p.y += dy + airY + flap;
      if (vel[1] < 1 && p.y < knot[1] - 1) p.y += 0.16; // once he stops falling, the cloth drops again
    }
    for (let k = 0; k < 6; k++) for (let i = 1; i < r.length; i++) {
      const a = r[i - 1], b = r[i];
      let dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1e-6, e = (d - 2.75 * size) / d;
      if (i === 1) { b.x -= dx * e; b.y -= dy * e; } else { a.x += dx * e * 0.5; a.y += dy * e * 0.5; b.x -= dx * e * 0.5; b.y -= dy * e * 0.5; }
      // stay soft: no hairpin folds
      if (i > 1) {
        const o = r[i - 2]; dx = b.x - o.x; dy = b.y - o.y;
        const D = Math.hypot(dx, dy) || 1e-6;
        if (D < 4.4 * size) { const f = ((4.4 * size - D) / D) * 0.5; b.x += dx * f; b.y += dy * f; }
      }
    }
    // and no curling up into a ball: every stretch of cloth keeps some length
    for (const [gap, min] of [[3, 5.8], [4, 7], [5, 8]]) for (let i = gap; i < r.length; i++) {
      const o = r[i - gap], b = r[i], dx = b.x - o.x, dy = b.y - o.y, D = Math.hypot(dx, dy) || 1e-6;
      if (D < min * size) { const f = ((min * size - D) / D) * 0.6; b.x += dx * f; b.y += dy * f; }
    }
    if (floor !== null) for (let i = 1; i < r.length; i++) if (r[i].y > floor) { r[i].y = floor; r[i].py = floor; r[i].px += (r[i].x - r[i].px) * 0.3; }
    r[0].x = knot[0]; r[0].y = knot[1];
    // at top speed the rope is pulled tight, so a ripple runs down the cloth to keep it alive
    const v = Math.hypot(vel[0], vel[1]) || 1, rush = clamp((v - 2) * 0.7, 0, 1.5), nx = -vel[1] / v, ny = vel[0] / v;
    return { ears: [na, nb, fa, fb], scarf: r.map((p, i) => { const q = Math.sin(this.t * 0.4 - i * 1.05) * rush * Math.min(1, i / 3); return [p.x + nx * q, p.y + ny * q]; }) };
  }
}
