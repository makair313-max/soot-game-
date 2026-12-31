// Pose -> body pixels. Every Soot frame goes through this one function, so his head, limb
// thickness and colours cannot drift between frames. Units are pixels; origin = ground centre,
// x grows toward his face, y grows down. A planted foot has its sole outline on row -1.
//
// He stands like a boy and runs like a rabbit: the same spine stands upright, arches and stretches,
// the thighs swell into haunches, and the arms can carry him.
//
// The result is a "core" frame: body, limbs, tail, scarf ring and bare head as rows of palette
// characters, plus where the ears, the face and the scarf tail go. Those three, the rim light and
// the outline are added live by src/art/soot/compose.js.
import { GBuf, shadeParts, rotRows } from '../../../src/art/raster.js';
import { C, CHAR } from '../../../src/art/palette.js';
import { HEADS } from '../../../src/art/soot/head.js';
import { W, H, OX, GY } from '../../../src/art/soot/compose.js';
export { W, H, OX, GY };

const G = { FARM: 3, FLEG: 4, TAIL: 5, BODY: 6, NLEG: 7, SCARF: 8, HEAD: 9, NARM: 11 };
export const HEAD_Y = -23;                // middle of the head drawing when he stands

export const BASE = {
  hip: [0, -8], chest: [0, -13],        // spine ends
  arch: 0,                                // how far the back bulges out between them (gallop)
  hipR: 3.1, chestR: 3.6,                 // body thickness at the hips and at the chest
  head: [0, 0],                           // whole-pixel offset from the standing position
  view: 'front',                          // 'front' three-quarter, 'side' on all fours and climbing
  turn: 0,                                // whole head turn in 45 degree steps (somersaults only)
  neck: 0,                                // scarf ring: 0 under the chin (standing) to 1 behind the jaw (all fours)
  nfoot: [-4.5, -4, 0], ffoot: [4.5, -4, 0], // ankle x, y, and foot turn in 45 degree steps
                                          // 0 flat, 1 toe down, 2 toe straight down, 7 toe up, 6 toe straight up, 4 trailing sole up
  nknee: 0, fknee: 0,                     // knee bulge toward his front in pixels, or [x, y] = exactly where the knee goes
  nthigh: 2, fthigh: 2,                   // thigh thickness: 2 standing, up to 4 for a gathered haunch
  narm: [-8.6, -8.6], farm: [8.6, -8.2],  // paw positions
  nelb: -1.4, felb: 1.4,                  // elbow bulge in pixels (+ = toward his front), or [x, y] = exactly there
  npaw: 'fist', fpaw: 'fist',             // see PAWS
  spread: 1,                              // 1 = three-quarter view shoulders (standing), 0.25 = side view (all fours)
  tail: [-8.4, -6],
  ears: [-0.24, -0.06, 0.2, 0.5],         // near angle, near bend, far angle, far bend (radians, + = forward)
  face: 'normal',                         // any face from head.js
  stand: null,                            // 1 = hand-drawn upright torso, 0 = curved spine, null = decide from the pose
  order: null,                            // depth overrides, e.g. { narm: -7 } puts the near arm behind the body
};

// Foot art: heel left, toe right. The diagonal is drawn separately; the rest are exact rotations.
const FLAT = { rows: ['.MMM....', 'MMMMMNN.', 'MMMMNNNN'], ax: 2, ay: 0 };
const DIAG = { rows: ['.MM....', 'MMMM...', 'MMMMM..', '.MMMNN.', '..MNNNN', '...NNNN', '....NN.'], ax: 1, ay: 1 };
function quarter({ rows, ax, ay }) { return { rows: rotRows(rows, 2), ax: rows.length - 1 - ay, ay: ax }; }
export const FEET = [];
{ let a = FLAT, b = DIAG; for (let i = 0; i < 4; i++) { FEET[i * 2] = a; FEET[i * 2 + 1] = b; a = quarter(a); b = quarter(b); } }
// Straight up or down the foot is wider at the toes, so it still reads as a big rabbit foot.
FEET[6] = { rows: ['.NN.', 'NNNN', 'NNNN', 'MNNM', '.MMM', '.MMM', '.MMM', '.MM.'], ax: 2, ay: 6 };
FEET[2] = { rows: ['MMM.', 'MMM.', 'MMM.', 'MMMM', 'MNNM', 'NNNN', '.NNN'], ax: 1, ay: 1 };

// Paws, paler than his arms so they read on dark ground. Pixel [ax, ay] sits on the paw position.
export const PAWS = {
  fist:  { rows: ['.NN.', 'NNNN', 'NNNN', '.NM.'], ax: 1.5, ay: 1.5 },
  flat:  { rows: ['MNN.', 'NNNN'], ax: 1, ay: 0 },            // carrying his weight; ay = like an ankle
  reach: { rows: ['NNN.', 'NNNN', '.NNN'], ax: 1, ay: 1 },    // stretched forward
  open:  { rows: ['N.N.N', 'NNNNN', '.NNN.', '.NN..'], ax: 2, ay: 2 }, // spread fingers, up
  grip:  { rows: ['.NNN', 'NNNN', 'NKKN', 'NNNN'], ax: 2, ay: 2 },     // fingers round a stem
  back:  { rows: ['NNN', 'NNN', '.NN'], ax: 1, ay: 1 },
};

// Round cotton tail, lit from the top left.
const COTTON = ['..CC..', '.CCCc.', 'CCCCcc', 'CCcccq', '.cccq.', '..qq..'];
const Z = { fleg: -8, farm: -6, body: 0, nleg: 6, tail: 8, narm: 12, scarf: 16, head: 24 };
const FURR = [C.D, C.D, C.M], CLOTHR = [C.Z, C.Y, C.X];

export function core(p0) {
  const p = { ...BASE, ...p0 }, z = { ...Z, ...(p.order || {}) };
  const g = new GBuf(W, H);
  const X = (x) => x + OX, Y = (y) => y + GY;
  const [hx, hy] = p.hip, [cx, cy] = p.chest, sp = p.spread, side = sp < 0.7;
  g.stamp(COTTON, Math.round(X(p.tail[0]) - 3), Math.round(Y(p.tail[1]) - 3), z.tail, G.TAIL);
  const tx = cx - hx, ty = cy - hy, tl = Math.hypot(tx, ty) || 1, fx = -ty / tl, fy = tx / tl; // f = his front
  const hs = 2.5 * sp, ss = 4.2 * sp;
  leg(g, X(hx + fx * hs), Y(hy + fy * hs), p.ffoot, p.fknee, p.fthigh, z.fleg, G.FLEG, true, side);
  if (p.stand ?? (sp > 0.7 && Math.abs(tx) < Math.abs(ty) * 0.5 && ty < 0)) upright(g, p, X, Y, z.body);
  else torso(g, p, X, Y, fx, fy, z.body);
  leg(g, X(hx - fx * hs), Y(hy - fy * hs), p.nfoot, p.nknee, p.nthigh, z.nleg, G.NLEG, false, false);
  arm(g, X(cx + fx * ss), Y(cy + fy * ss), X(p.farm[0]), Y(p.farm[1]), p.felb, p.fpaw, z.farm, G.FARM, true);
  arm(g, X(cx - fx * ss), Y(cy - fy * ss), X(p.narm[0]), Y(p.narm[1]), p.nelb, p.npaw, z.narm, G.NARM, false);
  // head and scarf ring turn together around the middle of the head
  const hd = HEADS[p.view], mx = p.head[0], my = HEAD_Y + p.head[1], a = (p.turn * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a);
  const pt = (ox, oy) => [mx + ox * co - oy * si, my + ox * si + oy * co];
  const n = p.neck, L = (u, v) => u + (v - u) * n;
  const knot = pt(L(-5.6, -9.5), L(8, 0));
  g.tube([[-6, 7.4, -9.6, 0.4], [-3, 8.2, -8.6, 4.4], [0, 8.4, -5.6, 7.8], [3.6, 8.2, -1.6, 9.4], [6, 7.4, 1.6, 9]]
    .map(([a0, b0, a1, b1]) => { const q = pt(L(a0, a1), L(b0, b1)); return [X(q[0]), Y(q[1]), 1.9]; }), z.scarf, G.SCARF, [C.s, C.S, C.L], [0.3, 0.86]);
  const r = rotRows(hd.rows, p.turn), at = [Math.round(X(mx) - r[0].length / 2 + 0.001), Math.round(Y(my) - r.length / 2 + 0.001)];
  g.stamp(r, at[0], at[1], z.head, G.HEAD);
  const idx = shadeParts(g);
  return {
    ...cropRows(idx),
    en: pt(...hd.ears[0]), ef: pt(...hd.ears[1]), knot, headAt: pt(0, 0),
    hd: [at[0] - OX, at[1] - GY, ((p.turn % 8) + 8) % 8, p.view], face: p.face,
    ears: p.ears.map((v, i) => (i % 2 ? v : v + a)),
  };
}

// Trim an index buffer to its used area as character rows.
export function cropRows(idx, w = W, h = H, ox = OX, gy = GY) {
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (idx[y * w + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const rows = [];
  for (let y = y0; y <= y1; y++) { let s = ''; for (let x = x0; x <= x1; x++) s += CHAR[idx[y * w + x]]; rows.push(s); }
  return { x: x0 - ox, y: y0 - gy, rows };
}

// His body when he stands, drawn by hand: broad shoulders, pale chest fur, belt and shorts. The top
// hangs on the chest and the lower half on the hips; the waist fills the gap when he stretches.
const CHEST = ['DDDDMMMDDD', 'DDDMMMMMDD', 'DDDDMMMDDD', '.DDDDMDDD.'], WAIST = '.DDDDDDDD.';
const HIPS = ['.ZZZZZZZZ.', 'YYYYYYYYYY', 'YYYYYYYYYZ'];
function upright(g, p, X, Y, z) {
  const x0 = Math.round(X(p.chest[0]) - 5.01), y0 = Math.round(Y(p.chest[1]) - 1.51), hx = Math.round(X(p.hip[0]) - 5.01), hy = Math.round(Y(p.hip[1]) - 1.51);
  for (let y = y0 + 4; y < hy; y++) g.stamp([WAIST], Math.round(x0 + ((hx - x0) * (y - y0)) / (hy - y0)), y, z, G.BODY);
  g.stamp(CHEST, x0, y0, z, G.BODY);
  g.stamp(HIPS, hx, hy, z + 0.1, G.BODY);
}
// Chest to hips along a curved back, for running, climbing and leaping. The last part is his shorts.
function torso(g, p, X, Y, fx, fy, z) {
  const [hx, hy] = p.hip, [cx, cy] = p.chest, N = 14;
  const mx = (hx + cx) / 2 - fx * p.arch * 2, my = (hy + cy) / 2 - fy * p.arch * 2; // curve handle: bulges at his back
  const S = [];
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; S.push([X(u * u * cx + 2 * u * t * mx + t * t * hx), Y(u * u * cy + 2 * u * t * my + t * t * hy), p.chestR + (p.hipR - p.chestR) * t]); }
  const len = Math.max(4, Math.hypot(hx - cx, hy - cy) + p.arch * 1.2), belt = 1 - 3 / len;
  g.tube(S, z, G.BODY, (t, k, bx, by) => {
    if (t > belt) return t < belt + 1 / len ? C.Z : CLOTHR[k];
    return bx * fx + by * fy > 0.45 && t > 0.08 ? C.M : FURR[k];
  });
}
// Constant-width pixel limb: a square brush dragged along the bones, so limbs never get lumpy.
function brush(g, pts, size, z, grp, col) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, ay] = pts[s], [bx, by] = pts[s + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
    for (let k = 0; k <= n; k++) {
      const x0 = Math.round(ax + ((bx - ax) * k) / n - size / 2), y0 = Math.round(ay + ((by - ay) * k) / n - size / 2);
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) g.put(x0 + i, y0 + j, z, col, grp);
    }
  }
}
const joint = (ax, ay, bx, by, b) => {
  if (Array.isArray(b)) return [b[0] + OX, b[1] + GY];
  const vx = bx - ax, vy = by - ay, d = Math.hypot(vx, vy) || 1;
  return [(ax + bx) / 2 + (vy / d) * b, (ay + by) / 2 - (vx / d) * b];
};
const DIM = { N: 'M', M: 'D' };
const dimRows = (rows) => rows.map((r) => r.replace(/[NM]/g, (c) => DIM[c])); // the far paw and foot are darker
function leg(g, hx, hy, foot, knee, thigh, z, grp, far, dark) {
  const ax = foot[0] + OX, ay = foot[1] + GY, [kx, ky] = joint(hx, hy, ax, ay, knee);
  const f = FEET[((Math.round(foot[2]) % 8) + 8) % 8];
  g.stamp(far ? dimRows(f.rows) : f.rows, Math.round(ax - 0.5) - f.ax, Math.round(ay) - f.ay, z, grp);
  brush(g, [[hx, hy], [kx, ky], [ax, ay]], 3, z + 0.1, grp, far ? C.D : C.M);
  const cut = Math.min(1, 6 / Math.max(1, Math.hypot(kx - hx, ky - hy))); // they stay shorts, however far he stretches
  shorts(g, hx, hy, thigh, hx + (kx - hx) * cut, hy + (ky - hy) * cut, Math.min(thigh, 2.5), z + 0.2, grp, dark);
  g.joints[grp] = [hx, hy, thigh + 1.2];
}
// Leg of the shorts: hip to knee, cut off straight at the knee with a rolled-up, lighter cuff.
function shorts(g, ax, ay, ra, bx, by, rb, z, grp, far) {
  const vx = bx - ax, vy = by - ay, L = Math.hypot(vx, vy) || 1, R = Math.max(ra, rb) + 2, steep = vy > Math.abs(vx) * 1.2;
  for (let y = Math.floor(Math.min(ay, by) - R); y <= Math.max(ay, by) + R; y++) for (let x = Math.floor(Math.min(ax, bx) - R); x <= Math.max(ax, bx) + R; x++) {
    const px = x + 0.5 - ax, py = y + 0.5 - ay, u = (px * vx + py * vy) / L, v = Math.abs(px * vy - py * vx) / L;
    const t = Math.max(0, Math.min(1, u / L)), r = ra + (rb - ra) * t;
    const over = steep ? y - Math.round(by) - 1 : u - L - 0.5; // standing: a level hem
    if (over >= 0 || (steep ? Math.abs(px - vx * Math.max(0, Math.min(1, py / vy))) : u < 0 ? Math.hypot(u, v) : v) >= r || (steep && py < -1)) continue;
    const low = (px * vy - py * vx) / L < -r * 0.45;
    g.put(x, y, z, over >= -1 ? (far ? C.Y : C.X) : far || low ? C.Z : C.Y, grp);
  }
}
function arm(g, sx, sy, px, py, bulge, paw, z, grp, far) {
  const h = PAWS[paw];
  if (!h) throw new Error('unknown paw ' + paw);
  const [ex, ey] = joint(sx, sy, px, py, bulge);
  brush(g, [[sx, sy], [ex, ey], [px, py]], 3, z, grp, far ? C.D : C.M);
  g.stamp(far ? dimRows(h.rows) : h.rows, Math.round(px - h.ax - 0.5), Math.round(py - h.ay - 0.5), z + 0.2, grp);
  g.joints[grp] = [sx, sy, 1.8];
}
