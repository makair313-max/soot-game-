// Shared helpers for authoring Soot's animations.
import { BASE, core, cropRows, HEAD_Y } from './rig.js';
import { C, CHAR } from '../../../src/art/palette.js';

// Apply fn to every point of a pose. keys: which points.
const UP = ['chest', 'narm', 'farm', 'nelb', 'felb'], HIP = ['hip', 'tail'], LEGS = ['nfoot', 'ffoot', 'nknee', 'fknee'];
function map(p, fn, keys) { const o = { ...p }; for (const k of keys) if (Array.isArray(p[k])) o[k] = fn(p[k]); return o; }
// Turn a whole pose by k x 45 degrees around a point (somersaults). Head turns with it.
export function spin(pose, k, cx = 0, cy = -17) {
  const p = { ...BASE, ...pose }, a = (k * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a);
  const R = ([x, y, r]) => {
    const dx = x - cx, dy = y - cy, o = [cx + dx * co - dy * si, cy + dx * si + dy * co];
    if (r !== undefined) o.push(r + k);
    return o;
  };
  const h = R([p.head[0], p.head[1] + HEAD_Y]);
  return { ...map(p, R, [...UP, ...HIP, ...LEGS]), head: [Math.round(h[0]), Math.round(h[1] - HEAD_Y)], turn: (p.turn || 0) + k };
}
const mover = (dx, dy) => (v) => [v[0] + dx, v[1] + dy, ...v.slice(2)];
// Move everything (feet included).
export const shift = (pose, dx, dy) => map({ ...BASE, ...pose }, mover(dx, dy), [...UP, ...HIP, ...LEGS, 'head']);
// Move the whole body, planted feet stay put.
export const bob = (pose, dx, dy) => map({ ...BASE, ...pose }, mover(dx, dy), [...UP, ...HIP, 'head']);
// Breathing: chest, head and arms sink or rise, hips and legs stay.
export const breathe = (pose, dy) => map({ ...BASE, ...pose }, mover(0, dy), [...UP, 'head']);

// Effects layer: a small pixel canvas using effect colours '1' (hottest) to '5' (darkest),
// or any other palette character. Coordinates match the pose space (ground centre = 0,0).
export class Fx {
  constructor(w = 160, h = 128) { this.w = w; this.h = h; this.ox = w >> 1; this.gy = h - 32; this.b = new Uint8Array(w * h); }
  px(x, y, c) { x = Math.round(x) + this.ox; y = Math.round(y) + this.gy; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.b[y * this.w + x] = c === '.' ? 0 : C[c]; }
  line(x0, y0, x1, y1, c, size = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) this.rect(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, size, size, c); }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  disc(x, y, r, c, ry = r) { for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(r); i <= r; i++) if ((i * i) / (r * r) + (j * j) / (ry * ry) < 1) this.px(x + i, y + j, c); }
  // Ring with a chosen pixel width; from/to are angles in radians (0 = right, clockwise)
  ring(x, y, r, c, { ry = r, width = 1, from = 0, to = Math.PI * 2, dash = 0 } = {}) {
    const n = Math.ceil(Math.max(r, ry) * 7);
    for (let k = 0; k <= n; k++) { const a = from + ((to - from) * k) / n; if (dash && Math.floor(k / dash) & 1) continue; for (let q = 0; q < width; q++) this.px(x + Math.cos(a) * (r - q), y + Math.sin(a) * (ry - q * (ry / r)), c); }
  }
  stamp(rows, x, y, flip = false) { rows.forEach((s, j) => [...(flip ? [...s].reverse() : s)].forEach((ch, i) => { if (ch !== '.') this.px(x + i, y + j, ch); })); }
  // A few ready-made pixel pieces
  spark(x, y, s, c = '1', c2 = '3') { this.px(x, y, c); for (let k = 1; k <= s; k++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.px(x + dx * k, y + dy * k, k === s ? c2 : c); }
  // Dark edge around bright pixels, so pale effects also show up on a light sky. It is drawn on
  // the layer behind him, so it never covers any part of Soot.
  edge(into, c = '5', floor = this.h - 1) {
    const { w, h, b } = this, bright = (i) => b[i] && c !== CHAR[b[i]] && !(b[i] === C.K);
    for (let y = 1; y < floor; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!b[i] && !into.b[i] && (bright(i - 1) || bright(i + 1) || bright(i - w) || bright(i + w))) into.b[i] = C[c] | 64;
    }
  }
  settle() { for (let i = 0; i < this.b.length; i++) this.b[i] &= 63; }
  out() { return this.b.some(Boolean) ? cropRows(this.b, this.w, this.h, this.ox, this.gy) : null; }
}

// Bake one animation definition into final frame data.
export function bakeAnim(def) {
  const frames = def.frames.map((f, i) => {
    const pose = f.pose || f, base = f.core || core(pose), rows = base.rows.map((r) => [...r]);
    for (const [x, y, ch] of f.touch || []) { const r = rows[y - base.y]; if (r && r[x - base.x] !== undefined) r[x - base.x] = ch; else throw new Error(`${def.name} frame ${i}: touch-up ${x},${y} is outside the sprite`); }
    const out = { ...base, rows: rows.map((r) => r.join('')), ms: f.ms || def.ms || 100 };
    if (f.vel || def.vel) out.vel = f.vel || def.vel;
    if (f.form || def.form) out.form = f.form || def.form;
    if (f.ground ?? def.ground) out.ground = 1;
    if (f.scarfover ?? def.scarfover) out.scarfover = 1;
    // layers: scene = props he touches (a vine), back = effects behind him, front = effects before him
    const fx = f.fx ? f.fx(new Fx(), new Fx(), new Fx()) : null;
    const edge = f.edge ?? def.edge ?? '5';
    if (fx && edge) {
      const b = (fx.back ||= new Fx()), own = new Fx(), floor = def.ground || def.frames.some((q) => q.ground) ? b.gy : b.h - 1;
      own.b.set(b.b); own.edge(b, edge, floor); if (fx.front) fx.front.edge(b, edge, floor);
      b.settle();
    }
    if (fx) { const s = fx.scene && fx.scene.out(); if (s) out.scene = s; const b = fx.back && fx.back.out(), t = fx.front && fx.front.out(); if (b) out.back = b; if (t) out.front = t; }
    if (f.hide) out.hide = 1;
    return out;
  });
  return { name: def.name, title: def.title || def.name, group: def.group || 'move', loop: def.loop !== false, loopFrom: def.loopFrom || 0, power: def.power || 'none', speed: def.speed || 0, frames };
}
export { BASE, core };
