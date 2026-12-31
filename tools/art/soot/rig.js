// Pose -> body pixels. Every Soot frame goes through this one function, so his head, limb
// thickness and colours cannot drift between frames. Units are pixels; origin = ground centre,
// x grows toward his face, y grows down. A planted foot has its sole outline on row -1.
//
// The result is a "core" frame: body, limbs, tail, scarf ring and head, as rows of palette
// characters, plus the points where the ears and the scarf tail attach. Ears, scarf tail,
// rim light and outline are added live by src/art/soot/compose.js.
import { GBuf, shadeParts, rotRows } from '../../../src/art/raster.js';
import { C, CHAR } from '../../../src/art/palette.js';
import { HEAD, EYES, EYE_NEAR, EYE_FAR, NOSE, MOUTHS } from './head.js';

export const W = 96, H = 96, OX = 48, GY = 64;
const G = { FARM: 3, FLEG: 4, TAIL: 5, BODY: 6, NLEG: 7, SCARF: 8, HEAD: 9, NARM: 11 };

export const BASE = {
  hip: [0.5, -5.9], chest: [0.5, -9],   // torso ends
  head: [0, 0],                         // whole-pixel offset from the standing position
  turn: 0,                              // whole head turn in 45 degree steps (somersaults only)
  nfoot: [-3.6, -4, 0], ffoot: [3.6, -4, 0], // ankle x, y, and foot turn in 45 degree steps
                                        // 0 flat, 1 toe down, 2 toe straight down, 7 toe up, 6 toe straight up
  nknee: 0, fknee: 0,                   // knee bulge toward his front in pixels, null = automatic
  narm: [-5, -5.6], farm: [5.6, -5.6],  // paw positions
  nelb: 0, felb: 0,                     // elbow bulge in pixels (+ = toward his front)
  spread: 1,                            // 1 = three-quarter view shoulders (standing), 0.3 = side view (running)
  tail: [-7.4, -4.6],
  ears: [-0.18, -0.05, 0.18, 0.08],     // near angle, near bend, far angle, far bend (radians, + = forward)
  eye: 'open', look: [0, 0], mouth: 'calm',
  belly: 1,
  order: null,                          // depth overrides, e.g. { narm: -7 } puts the near arm behind the body
  nopaw: 0,
};

// Foot art: heel left, toe right. The diagonal is drawn separately; the rest are exact rotations.
const FLAT = { rows: ['MMM...', 'MMMMM.', 'MMMMMM'], ax: 1, ay: 0 };
const DIAG = { rows: ['.MM..', 'MMMM.', 'MMMMM', '.MMMM', '...MM'], ax: 1, ay: 1 };
function quarter({ rows, ax, ay }) { return { rows: rotRows(rows, 2), ax: rows.length - 1 - ay, ay: ax }; }
export const FEET = [];
{ let a = FLAT, b = DIAG; for (let i = 0; i < 4; i++) { FEET[i * 2] = a; FEET[i * 2 + 1] = b; a = quarter(a); b = quarter(b); } }
// Straight up or down the toe would end in a one-pixel spike, so those two keep a two-pixel toe.
FEET[2] = { ...FEET[2], rows: ['MMM', 'MMM', 'MMM', 'MMM', 'MM.', 'MM.'] };
FEET[6] = { ...FEET[6], rows: ['.MM', '.MM', 'MMM', 'MMM', 'MMM', 'MMM'] };

const Z = { fleg: -8, tail: -4, farm: -6, body: 0, nleg: 6, narm: 12, scarf: 16, head: 24 };

// Head with its face, as rows of palette characters.
export function headRows(p) {
  const r = HEAD.map((s) => [...s]), [lx, ly] = p.look;
  const put = (rows, x, y) => rows.forEach((s, j) => [...s].forEach((ch, i) => {
    if (ch !== '.' && r[y + j] && r[y + j][x + i] !== undefined && r[y + j][x + i] !== '.') r[y + j][x + i] = ch;
  }));
  const e = EYES[p.eye];
  if (!e) throw new Error('unknown eye ' + p.eye);
  if (!MOUTHS[p.mouth]) throw new Error('unknown mouth ' + p.mouth);
  put(e[0], EYE_NEAR[0] + lx, EYE_NEAR[1] + ly);
  put(e[1], EYE_FAR[0] + lx, EYE_FAR[1] + ly);
  put(MOUTHS[p.mouth], NOSE[0] - 1 + lx, NOSE[1] + ly);
  return r.map((s) => s.join(''));
}

export function core(p0) {
  const p = { ...BASE, ...p0 }, z = { ...Z, ...(p.order || {}) };
  const g = new GBuf(W, H);
  const X = (x) => x + OX, Y = (y) => y + GY;
  const [hx, hy] = p.hip, [cx, cy] = p.chest;
  g.ellipse(X(p.tail[0]), Y(p.tail[1]), 2.6, 2.6, 0, z.tail, G.TAIL, [C.q, C.c, C.C]);
  const tx = cx - hx, ty = cy - hy, tl = Math.hypot(tx, ty) || 1, ux = tx / tl, uy = ty / tl; // hip to chest
  const fx = -uy, fy = ux, sp = p.spread;                                                     // his front
  const hs = 1.6 * (0.35 + 0.65 * sp);
  leg(g, X(hx + fx * hs), Y(hy + fy * hs + 0.6), p.ffoot, p.fknee, z.fleg, G.FLEG, sp < 0.7);
  torso(g, X(cx), Y(cy), X(hx), Y(hy), fx, fy, z.body, p.belly);
  leg(g, X(hx - fx * hs), Y(hy - fy * hs + 0.6), p.nfoot, p.nknee, z.nleg, G.NLEG);
  arm(g, X(cx + fx * 4.6 * sp), Y(cy + fy * 4.6 * sp), X(p.farm[0]), Y(p.farm[1]), p.felb, z.farm, G.FARM);
  arm(g, X(cx - fx * 5 * sp), Y(cy - fy * 5 * sp), X(p.narm[0]), Y(p.narm[1]), p.nelb, z.narm, G.NARM);
  // head and scarf ring turn together around the middle of the head
  const mx = X(p.head[0]), my = Y(-18.5 + p.head[1]), a = (p.turn * Math.PI) / 4, co = Math.cos(a), si = Math.sin(a);
  const place = (rows, ox, oy, zz, grp) => {
    const r = rotRows(rows, p.turn), px = mx + ox * co - oy * si, py = my + ox * si + oy * co;
    g.stamp(r, Math.round(px - r[0].length / 2 + 0.001), Math.round(py - r.length / 2 + 0.001), zz, grp);
  };
  place(['LLLSSSSSss', 'LSSSSSSsss'], 0, 6.5, z.scarf, G.SCARF);
  place(headRows(p), 0, 0, z.head, G.HEAD);
  const pt = (ox, oy) => [p.head[0] + ox * co - oy * si, -18.5 + p.head[1] + ox * si + oy * co];
  const idx = shadeParts(g);
  return {
    ...cropRows(idx),
    en: pt(-2.9, -3.7), ef: pt(2.9, -3.9), knot: pt(-4.4, 6.6), headAt: pt(0, 0),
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

function torso(g, cx, cy, hx, hy, fx, fy, z, belly) {
  g.limb(cx, cy, 3.4, hx, hy, 3.8, z, C.D, G.BODY);
  if (!belly) return;
  const bx = (cx + hx) / 2 + fx * 0.6, by = (cy + hy) / 2 + fy * 0.6 + 0.3, ax = hx - cx, ay = hy - cy, L = Math.hypot(ax, ay) || 1;
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = y * g.w + x;
    if (g.grp[i] !== G.BODY) continue;
    const dx = x + 0.5 - bx, dy = y + 0.5 - by, u = (dx * ax + dy * ay) / L, v = (dx * -ay + dy * ax) / L;
    if ((u * u) / 9.5 + (v * v) / 4.4 < 1) g.col[i] = C.M;
  }
}
// Constant-width pixel limb: a square brush dragged along the bones, so limbs never get lumpy.
function brush(g, pts, sizes, z, grp, col = C.D) {
  for (let s = 0; s < pts.length - 1; s++) {
    const size = sizes[s];
    const [ax, ay] = pts[s], [bx, by] = pts[s + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 2));
    for (let k = 0; k <= n; k++) {
      const x0 = Math.round(ax + ((bx - ax) * k) / n - size / 2), y0 = Math.round(ay + ((by - ay) * k) / n - size / 2);
      for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) g.put(x0 + i, y0 + j, z, col, grp);
    }
  }
}
function leg(g, hx, hy, foot, knee, z, grp, dim) {
  const ax = foot[0] + OX, ay = foot[1] + GY, vx = ax - hx, vy = ay - hy, d = Math.hypot(vx, vy) || 1;
  const kb = knee ?? Math.max(0, Math.min(2, (6.4 - d) * 0.45));
  brush(g, [[hx, hy], [(hx + ax) / 2 + (vy / d) * kb, (hy + ay) / 2 - (vx / d) * kb], [ax, ay]], [3, 2], z, grp);
  const f = FEET[((Math.round(foot[2]) % 8) + 8) % 8];
  const rows = dim ? f.rows.map((r) => r.replaceAll('M', 'D')) : f.rows; // far foot is darker
  g.stamp(rows, Math.round(ax - 0.5) - f.ax, Math.round(ay) - f.ay, z + 0.2, grp);
  g.joints[grp] = [hx, hy, 3.4];
}
function arm(g, sx, sy, px, py, bulge, z, grp) {
  const vx = px - sx, vy = py - sy, L = Math.hypot(vx, vy) || 1;
  brush(g, [[sx, sy], [(sx + px) / 2 + (vy / L) * bulge, (sy + py) / 2 - (vx / L) * bulge], [px, py]], [2, 2], z, grp, grp === G.NARM ? C.M : C.D);
  g.stamp(grp === G.NARM ? ['RM', 'MM'] : ['MM', 'MM'], Math.round(px - 1), Math.round(py - 1), z + 0.2, grp);
  g.joints[grp] = [sx, sy, 1.4];
}
