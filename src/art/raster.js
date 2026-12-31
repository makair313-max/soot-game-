// Low-resolution rasteriser. Shapes are sampled once per pixel centre, so every edge is a crisp
// pixel. Depth and part number are kept per pixel; shadeParts() then draws dark lines wherever
// one body part passes in front of another.
import { C, CLASS, FUR, SCARF } from './palette.js';

const LX = -0.55, LY = -0.66, LZ = 0.51; // light from the top left, toward the viewer

export class GBuf {
  constructor(w, h) {
    this.w = w; this.h = h;
    this.z = new Float32Array(w * h).fill(-1e9);
    this.col = new Uint8Array(w * h);
    this.grp = new Uint8Array(w * h);
    this.joints = {};
  }
  put(x, y, z, col, grp) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (z < this.z[i]) return;
    this.z[i] = z; this.col[i] = col; this.grp[i] = grp;
  }
  // Shaded ball or egg. ramp = [shade, mid, light] palette indices.
  ellipse(cx, cy, rx, ry, rot, z, grp, ramp) {
    const R = Math.max(rx, ry) + 1, co = Math.cos(rot), si = Math.sin(rot);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
      const u = (dx * co + dy * si) / rx, v = (-dx * si + dy * co) / ry, q = u * u + v * v;
      if (q >= 1) continue;
      const h = Math.sqrt(1 - q), l = (u * co - v * si) * LX + (u * si + v * co) * LY + h * LZ;
      this.put(x, y, z + h, l > 0.72 ? ramp[2] : l > 0.05 ? ramp[1] : ramp[0], grp);
    }
  }
  // Tapered capsule, flat colour.
  limb(ax, ay, ra, bx, by, rb, z, col, grp) {
    const R = Math.max(ra, rb) + 1, vx = bx - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1e-6;
    for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++)
      for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
        const px = x + 0.5 - ax, py = y + 0.5 - ay;
        const t = Math.max(0, Math.min(1, (px * vx + py * vy) / L2)), r = ra + (rb - ra) * t;
        if ((px - vx * t) ** 2 + (py - vy * t) ** 2 < r * r) this.put(x, y, z, col, grp);
      }
  }
  // Stamp hand-drawn rows of palette characters ('.' = nothing).
  stamp(rows, x0, y0, z, grp) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++)
      if (rows[j][i] !== '.') this.put(x0 + i, y0 + j, z, C[rows[j][i]], grp);
  }
}

// Palette indices with part lines, but without rim light or outline (compose.js adds those).
export function shadeParts(g) {
  const { w, h } = g, out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    let c = g.col[i];
    if (!c) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const X = x + dx, Y = y + dy;
      if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const j = Y * w + X;
      if (!g.col[j] || g.grp[j] === g.grp[i] || g.z[j] <= g.z[i] + 0.4) continue;
      const front = CLASS[g.col[j]], mine = CLASS[g.col[i]];
      if (mine === SCARF && front !== SCARF) continue;      // scarf stays bright under the chin
      const J = g.joints[g.grp[j]];                          // limbs melt into the body at the joint
      if (J && mine === FUR && (x + 0.5 - J[0]) ** 2 + (y + 0.5 - J[1]) ** 2 < J[2] * J[2]) continue;
      c = front === SCARF || mine === SCARF ? C.o : C.K;
    }
    out[i] = c;
  }
  return out;
}

// Rotate character rows by whole 45 degree steps. Quarter turns are exact; the diagonals are
// sampled from an edge-smoothed 8x enlargement (RotSprite method) so curves stay clean.
export function rotRows(rows, steps) {
  steps = ((steps % 8) + 8) % 8;
  let r = rows;
  for (let k = 0; k < (steps >> 1); k++) {
    const h = r.length, w = r[0].length, o = [];
    for (let y = 0; y < w; y++) { let s = ''; for (let x = 0; x < h; x++) s += r[h - 1 - x][y]; o.push(s); }
    r = o;
  }
  if (!(steps & 1)) return r;
  let big = r.map((s) => [...s]);
  for (let k = 0; k < 3; k++) big = scale2x(big);
  const H = big.length, W = big[0].length, n = Math.ceil((r.length + r[0].length) * 0.7072) + 1, N = n + ((n ^ r.length) & 1);
  const c = Math.SQRT1_2, out = [];
  for (let y = 0; y < N; y++) {
    let s = '';
    for (let x = 0; x < N; x++) {
      const dx = (x + 0.5 - N / 2) * 8, dy = (y + 0.5 - N / 2) * 8;
      const sx = Math.floor(dx * c + dy * c + W / 2), sy = Math.floor(-dx * c + dy * c + H / 2);
      s += sx < 0 || sy < 0 || sx >= W || sy >= H ? '.' : big[sy][sx];
    }
    out.push(s);
  }
  return out;
}
function scale2x(a) {
  const h = a.length, w = a[0].length, g = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '.' : a[y][x]);
  const o = [];
  for (let y = 0; y < h; y++) {
    const r0 = [], r1 = [];
    for (let x = 0; x < w; x++) {
      const P = a[y][x], A = g(x, y - 1), B = g(x + 1, y), L = g(x - 1, y), D = g(x, y + 1);
      r0.push(L === A && L !== D && A !== B ? A : P, A === B && A !== L && B !== D ? B : P);
      r1.push(D === L && D !== B && L !== A ? L : P, B === D && B !== A && D !== L ? D : P);
    }
    o.push(r0, r1);
  }
  return o;
}
