// Soot's large cutscene close-up. Proportions are the in-game head times 6.4 (same head shape,
// eye spacing, ear length and colours). Every feature is a number, so emotions blend smoothly:
// draw(pose) turns one set of numbers into crisp palette pixels.
import { earLine } from './ears.js';

export const PW = 224, PH = 200, CX = 118, CY = 110; // head centre inside the picture

// Close-up palette: the in-game colours plus one or two in-between shades for eye, ear and scarf.
export const PCOL = [
  null, '#16151F', '#2A2838', '#474560', '#8C8AB0',            // 1-4 fur dark to rim
  '#6B2F4C', '#9A4A66', '#D9798F', '#F2A6AE',                  // 5-8 inner ear and nose
  '#8A4316', '#DB8420', '#FFC93C', '#FFE58A', '#FFF6DC',       // 9-13 eye
  '#5C1733', '#B92B4C', '#FF4D5E', '#FF9C94',                  // 14-17 scarf
  '#4A1630', '#6E2140', '#F28FA4',                             // 18-20 mouth
  '#4F9FD0', '#8FD8F5', '#E4F8FF',                             // 21-23 tears
];
const K = 1, D = 2, M = 3, R = 4, E5 = 5, E6 = 6, E7 = 7, E8 = 8, A1 = 9, A2 = 10, A3 = 11, A4 = 12, A5 = 13;
const SO = 14, SS = 15, SC = 16, SL = 17, MD = 18, MM = 19, TG = 20, T1 = 21, T2 = 22, T3 = 23;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

// One neutral face. Every emotion is a set of changes to these numbers.
export const NEUTRAL = {
  open: 1,        // upper lids: 0 shut, 1 relaxed open, 1.18 wide
  low: 0,         // lower lids pushed up: 0 none, 1 smiling eyes
  slant: 0,       // lid slant: + angry (inner corner down), - sad (outer corner down)
  pupil: 1, gx: 0, gy: 0, // pupil size, gaze in pixels
  brow: 0, browIn: 0,     // brow height (+ up) and inner end height (+ up = worried, - = angry)
  smile: 0.25, mouth: 0, mw: 1, // corner lift -1..1, how far open 0..1, width
  teeth: 0, wob: 0,       // front teeth showing, lip tremble
  nose: 0,        // nose twitch in pixels
  hx: 0, hy: 0, tilt: 0,  // head offset, tilt (whole-pixel shear, keeps shapes clean)
  na: -0.18, nb: -0.05, fa: 0.18, fb: 0.08, // ears, same meaning as in the game
  shoulders: 0,   // + raised
  tears: 0, well: 0, t: 0, // streaming tears, tears welling in the eyes, clock
  blush: 0, sweat: 0, puff: 0, // warm cheeks, sweat drop, sigh of breath 0..1
  paws: 0, pawY: 0, // paws raised to the chest or mouth 0..1
  wind: 0, sway: 0,       // scarf lift and scarf wave position
};
const BEAT = Math.PI * 2;

class Pic {
  constructor() { this.w = PW; this.h = PH; this.b = new Uint8Array(PW * PH); }
}
function closed(P, seg = 8) { // smooth closed curve through points
  const n = P.length, o = [];
  for (let i = 0; i < n; i++) {
    const a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], sharp = b[2] || 0, sharpC = c[2] || 0;
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = (q) => {
        const m1 = sharp ? c[q] - b[q] : (c[q] - a[q]) / 2, m2 = sharpC ? c[q] - b[q] : (d[q] - b[q]) / 2;
        return (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c[q] + (t3 - t2) * m2;
      };
      o.push([f(0), f(1)]);
    }
  }
  return o;
}
// Fill a polygon into a fresh mask, sampling pixel centres.
function mask(P) {
  const m = new Uint8Array(PW * PH);
  let y0 = PH, y1 = 0, x0 = PW, x1 = 0;
  for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); }
  for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(PH - 1, y1); y++) {
    const xs = [], yy = y + 0.5;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + ((yy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
    }
    xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) for (let x = Math.max(0, Math.ceil(xs[i] - 0.5)); x < Math.min(PW, xs[i + 1] - 0.5 + 1e-9); x++) m[y * PW + x] = 1;
  }
  m.y0 = Math.max(0, Math.floor(y0) - 1); m.y1 = Math.min(PH - 1, Math.ceil(y1) + 1);
  m.x0 = Math.max(0, Math.floor(x0) - 2); m.x1 = Math.min(PW - 1, Math.ceil(x1) + 2);
  return m;
}
// Anything past the picture edge counts as more of the same shape, so no light runs along the crop.
const on = (m, x, y) => m[clamp(y, 0, PH - 1) * PW + clamp(x, 0, PW - 1)];
// Paint a masked part: shade(x, y) gives the colour; rim adds top-left light; line draws the outline.
function paint(pic, m, shade, { line = K, rim = 0, rimCol = R, back = 0, backCol = M, skipLine = null } = {}) {
  for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) {
    const i = y * PW + x;
    if (!m[i]) {
      if (line && (on(m, x - 1, y) || on(m, x + 1, y) || on(m, x, y - 1) || on(m, x, y + 1)) && !(skipLine && skipLine(x, y))) pic.b[i] = line;
      continue;
    }
    let c = shade(x, y);
    if (rim) {
      const r = rim;
      const e1 = !on(m, x - r, y - r) || !on(m, x, y - r) || !on(m, x - r, y);
      const e2 = !on(m, x - r - 2, y - r - 2);
      if (e1) c = rimCol; else if (e2 && ((x + y) & 1)) c = rimCol;
      else if (back && (!on(m, x + back, y) || !on(m, x + back, y + back)) && c < rimCol) c = backCol;
    }
    pic.b[i] = c;
  }
}
// Light level to fur shade, with ordered dithering at the borders between shades.
function fur(l, x, y) {
  const s = Math.sin(x * 0.55 + y * 0.32) * Math.sin(y * 0.23 - x * 0.11) * 0.05; // faint clumps of fur
  l += dith(x, y) * 0.16 + s;
  return l < 0.2 ? K : l < 0.62 ? D : l < 1.06 ? M : R;
}

export function draw(pose) {
  const p = { ...NEUTRAL, ...pose }, pic = new Pic();
  const hx = CX + Math.round(p.hx), hy = CY + Math.round(p.hy);
  const S = (x, y) => [hx + x - Math.round((y * p.tilt) / 40), hy + y]; // tilt = whole-row shear
  body(pic, p);
  ear(pic, S(18.6, -24), p.fa, p.fb, 1);
  ear(pic, S(-18.6, -23), p.na, p.nb, 0);
  scarf(pic, p, hx);
  head(pic, p, S);
  if (p.paws > 0.02) paws(pic, p);
  return pic.b;
}

function body(pic, p) {
  const y = CY + 40 - p.shoulders, bx = CX - 1;
  const m = mask(closed([[bx - 20, y], [bx - 34, y + 9], [bx - 41, y + 28], [bx - 42, y + 58], [bx + 42, y + 58], [bx + 41, y + 28], [bx + 34, y + 9], [bx + 20, y]]));
  paint(pic, m, (x, Y) => {
    const u = (x - bx) / 42, v = (Y - y - 26) / 40, belly = ((x - bx - 3) / 23) ** 2 + ((Y - y - 40) / 34) ** 2;
    let l = 0.42 - u * 0.24 - v * 0.12;
    if (belly < 1) l += 0.34 * Math.min(1, (1 - belly) * 3);
    return fur(l, x, Y);
  }, { rim: 2, back: 2 });
  // arm lines, so the shoulders read as shoulders
  for (const s of [-1, 1]) for (let k = 0; k < 40; k++) {
    const Y = Math.round(y + 20 + k), x = Math.round(bx + s * (27 - Math.sin(k * 0.07) * 1.5));
    if (Y < PH) { pic.b[Y * PW + x] = K; if (s < 0 && k > 3) pic.b[Y * PW + x + 1] = K; }
  }
}

function ear(pic, root, a, b, far) {
  const L = earLine(root[0], root[1], a, b, 78), left = [], right = [], n = L.length - 1;
  const w = (t) => (t < 0.5 ? 11 + Math.sin(t * Math.PI) * 6 : 17 * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.515) ** 2.4)));
  for (let i = 0; i <= n; i++) {
    const q = L[Math.max(0, i - 1)], r = L[Math.min(n, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], d = Math.hypot(dx, dy) || 1, W = w(L[i][2]);
    left.push([L[i][0] + (dy / d) * W, L[i][1] - (dx / d) * W]); right.unshift([L[i][0] - (dy / d) * W, L[i][1] + (dx / d) * W]);
  }
  const m = mask([...left, ...right]);
  const near = (x, y) => { // position along and across the ear
    let best = 1e9, t = 0, s = 0;
    for (let i = 0; i < n; i++) {
      const [ax, ay, t0] = L[i], [cx, cy] = L[i + 1], vx = cx - ax, vy = cy - ay, wx = x + 0.5 - ax, wy = y + 0.5 - ay;
      const u = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1), dx = wx - vx * u, dy = wy - vy * u, d = dx * dx + dy * dy;
      if (d < best) { best = d; t = t0 + u / n; s = (vx * dy - vy * dx > 0 ? 1 : -1) * Math.sqrt(d); }
    }
    return [t, s];
  };
  paint(pic, m, (x, y) => {
    const [t, s] = near(x, y), W = w(t), c = s - 1.5;
    const inW = Math.min(W - 5, 11) * Math.sqrt(clamp((t - 0.07) / 0.2, 0, 1)) * Math.sqrt(clamp((0.94 - t) / 0.26, 0, 1));
    if (Math.abs(c) < inW) {
      const q = c / inW; // hollow of the ear: shaded near the left lip and at the root, lit on the right wall
      const l = 0.62 + q * 0.3 - (1 - t) * 0.42 + (t > 0.5 ? 0.12 : 0) + dith(x, y) * 0.26 - (Math.abs(q) > 0.86 ? 0.4 : 0);
      return l < 0.22 ? E5 : l < 0.52 ? E6 : l < 0.92 ? E7 : E8;
    }
    return fur(0.45 - (s / W) * 0.18 - (far ? 0.06 : 0) - (Math.abs(c) < inW + 1.6 ? 0.3 : 0), x, y);
  }, { rim: 2, back: 2 });
}

function scarf(pic, p, hx) {
  const y = CY + 36 - p.shoulders * 0.5 + p.hy * 0.4, x0 = lerp(CX, hx, 0.5);
  // tail streaming out behind him
  const T = [];
  for (let i = 0; i <= 10; i++) { const u = i / 10; T.push([x0 - 30 - u * 62, y + 12 + u * (26 - p.wind * 30) + Math.sin(u * 5 - p.sway) * (2 + u * 6)]); }
  // cut on a slant, a little wider at the end, with a sewn hem
  const slant = (i) => Math.max(0, i - 7) * 1.7;
  const up = T.map(([x, Y], i) => [x - slant(i), Y - 7 - i * 0.22]), dn = T.map(([x, Y], i) => [x + slant(i) * 0.4, Y + 8 + i * 0.22]).reverse();
  const clothe = (l, x, Y) => { l += dith(x, Y) * 0.2; return l < 0.26 ? SS : l < 0.86 ? SC : SL; };
  const mt = mask([...up, ...dn]);
  paint(pic, mt, (x, Y) => {
    const u = clamp((x0 - 30 - x) / 62, 0, 1), i = Math.min(9, Math.floor(u * 10)), f = u * 10 - i, c = lerp(T[i][1], T[i + 1][1], f);
    const v = (Y - c) / 8, hem = x - (T[10][0] - 5.1 + (Y - T[10][1] + 9.2) * 0.37);
    if (hem > 4.4 && hem < 5.5) return SS;
    return clothe(0.6 - v * 0.42 + Math.sin(u * 13 - p.sway + v * 1.1) * 0.22, x, Y);
  }, { line: SO });
  // the wrap around his neck: two soft rolls of cloth
  const roll = (cx, cy, rx, ry, k) => {
    const P = [];
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; P.push([cx + Math.cos(a) * rx * (1 + 0.02 * Math.sin(a * 5 + k)), cy + Math.sin(a) * ry + Math.cos(a) * Math.cos(a) * -4]); }
    paint(pic, mask(P), (x, Y) => {
      const u = (x - cx) / rx, v = (Y - cy + 4 * u * u) / ry;
      const fold = Math.sin(u * 7 + v * 1.6 + k) * 0.17;
      return clothe(0.62 - v * 0.42 - u * 0.24 + fold, x, Y);
    }, { line: SO });
  };
  roll(x0 + 1, y + 15, 37, 10.5, 1.2);
  roll(x0, y + 5, 35, 10, 0);
  // knot: a small folded loop with a crease, tucked against the wrap
  const kx = x0 - 31, ky = y + 10;
  paint(pic, mask(closed([[kx - 6, ky - 7], [kx + 3, ky - 8.5], [kx + 8, ky - 3], [kx + 7.5, ky + 6], [kx + 2, ky + 9], [kx - 6, ky + 8], [kx - 9, ky + 1]])), (x, Y) => {
    const crease = Math.abs(x - kx - 1.5 + (Y - ky) * 0.35);
    return crease < 0.8 && Y > ky - 6 && Y < ky + 6 ? SO : clothe(0.78 - (Y - ky) * 0.05 - (x - kx > 1.5 - (Y - ky) * 0.35 ? 0.34 : 0), x, Y);
  }, { line: SO });
}

const HEADPTS = [[-14, -36], [14, -36], [31, -27.5], [41, -13], [45, 3], [45.5, 12], [53, 17, 1], [46.5, 19.5, 1], [51, 26.5, 1], [42, 27, 1], [46.5, 35, 1], [36, 32.8], [17, 36], [-15, 36.5], [-36, 33.4],
  [-47.5, 36, 1], [-43, 28, 1], [-52, 27.5, 1], [-47.5, 20, 1], [-54, 17.5, 1], [-46.5, 12], [-46, 3], [-42, -13], [-31, -28]];
export const EYE = { nx: -19.4, fx: 19, y: -2.5, w: 13, h: 16.5 };

function head(pic, p, S) {
  const m = mask(closed(HEADPTS.map(([x, y, s]) => [...S(x, y), s])));
  const [ox, oy] = S(0, 0);
  const unshear = (x, y) => [x - ox + Math.round(((y - oy) * p.tilt) / 40), y - oy];
  paint(pic, m, (X, Y) => {
    const [x, y] = unshear(X, Y), u = x / 47, v = y / 38, n = Math.sqrt(Math.max(0, 1 - u * u * 0.9 - v * v * 0.9));
    let l = 0.18 + (-u * 0.5 - v * 0.38) * 0.62 + n * 0.3;
    const muz = ((x - 4) / 23) ** 2 + ((y - 23) / 13) ** 2;         // soft lighter muzzle
    if (muz < 1) l += 0.5 * Math.min(1, (1 - muz) * 2.2);
    const cheek = ((x + 36) / 13) ** 2 + ((y - 14) / 16) ** 2;       // near cheek catches the light
    if (cheek < 1) l += 0.22 * (1 - cheek);
    return fur(l, X, Y);
  }, { rim: 3, back: 2 });
  // forehead tuft
  const tuft = [[-7, -36], [-3, -43], [0, -38.5], [4, -45], [6, -38], [11, -41], [10, -35]].map(([x, y]) => S(x, y));
  const mt = mask(tuft);
  paint(pic, mt, (x, y) => (x - ox < 1 ? M : D), { rim: 1, skipLine: (x, y) => on(m, x, y) });
  if (p.blush > 0.05) for (const c of [-31, 33]) for (let y = -4; y <= 4; y++) for (let x = -7; x <= 7; x++) {
    const [X, Y] = S(c + x, 17 + y);
    if ((x / 7) ** 2 + (y / 4) ** 2 < p.blush && ((X + Y) & 1)) pic.b[Y * PW + X] = E6;
  }
  for (const s of [-1, 1]) eye(pic, p, S, s);
  for (const s of [-1, 1]) brow(pic, p, S, s);
  muzzle(pic, p, S);
  if (p.sweat > 0.05) drop(pic, ...S(39, -29 + p.sweat * 10), 4);
  if (p.puff > 0.04 && p.puff < 0.97) sigh(pic, ...S(58 + p.puff * 22, 27 - p.puff * 9), p.puff);
}

// side: -1 near eye, 1 far eye. Mirrored exactly, so both eyes always match.
function eye(pic, p, S, side) {
  const cx = side < 0 ? EYE.nx : EYE.fx, h = EYE.h * (p.open > 1 ? 1 + (p.open - 1) * 0.55 : 1), cy = EYE.y - (h - EYE.h), w = EYE.w;
  const open = Math.min(1, p.open);
  const inner = (x) => (-side * (x - cx)) / w; // +1 at the inner corner (toward the nose)
  const lidT = (x) => { const u = inner(x), a = 1 - u * u * 0.32; return cy - h + (1 - open) * h * 1.72 + (1 - a) * h * 0.55 * (1 - (1 - open) * 2.2) + u * p.slant * h * 0.62 + (p.slant ? Math.abs(p.slant) * h * 0.26 : 0); };
  const lidB = (x) => { const u = (x - cx) / w; return cy + h - p.low * h * (1.02 - u * u * 0.62); };
  const put = (x, y, c) => { const [X, Y] = S(x, y); if (X >= 0 && Y >= 0 && X < PW && Y < PH) pic.b[Y * PW + X] = c; };
  const pr = 6.7 * p.pupil, ph = 10 * p.pupil, px = cx + p.gx + 0.5, py = cy + p.gy + 0.8;
  let gap = 0;
  for (let x = Math.ceil(cx - w); x <= cx + w; x++) gap = Math.max(gap, lidB(x) - lidT(x));
  const shut = p.open < 0.13 || gap < 3.4;
  for (let y = Math.floor(cy - h - 5); y <= cy + h + 5; y++) for (let x = Math.floor(cx - w - 4); x <= cx + w + 4; x++) {
    const u = (x + 0.5 - cx) / w, v = (y + 0.5 - cy) / h, q = Math.abs(u) ** 2.25 + Math.abs(v) ** 2.25, qo = Math.abs((x + 0.5 - cx) / (w + 2.4)) ** 2.25 + Math.abs((y + 0.5 - cy) / (h + 2.4)) ** 2.25;
    if (qo >= 1) continue;
    const top = lidT(x + 0.5), bot = lidB(x + 0.5), Y = y + 0.5;
    if (shut) { // closed: soft lid of lighter fur with one clean dark curve under it
      const mid = p.low > 0.5 ? cy + 3 - (1 - u * u) * h * 0.5 : cy + h * 0.3 + (1 - u * u) * h * 0.3;
      if (Math.abs(u) < 1.04 && Math.abs(Y - mid) < 1.75) put(x, y, K);
      else if (Math.abs(u) < 0.92 && Y - mid >= 1.75 && Y - mid < 2.9) put(x, y, R);
      else if (Y < mid && Y > mid - 8 * (1 - u * u) - 1 && q < 0.98) put(x, y, (mid - Y) / 9 + dith(x, y) * 0.9 < 0.5 ? M : D);
      continue;
    }
    if (q < 1 && Y >= top && Y <= bot) {
      if (Y - top < 1.6 + (p.slant ? 0.6 : 0) || bot - Y < (p.low > 0.1 ? 1.4 : 0)) { put(x, y, K); continue; }
      const e = ((x + 0.5 - px) / pr) ** 2 + ((Y - py) / ph) ** 2;
      if (e < 1) { put(x, y, K); continue; }
      const l = 0.68 + v * 0.3 + dith(x, y) * 0.3 - (Y - top < 5 ? 0.32 : 0) - (q > 0.8 ? 0.26 : 0);
      put(x, y, e < 1.35 && l < 0.8 ? A1 : l < 0.2 ? A1 : l < 0.5 ? A2 : l < 0.94 ? A3 : A4);
    } else if (q < 1 && Y < top) { // upper lid
      put(x, y, top - Y < 1.5 ? K : top - Y > 3 && dith(x, y) * 0.8 + (Y - cy + h) / h > 0.1 ? M : D);
    } else if (q < 1 && Y > bot) put(x, y, Y - bot < 1.4 ? K : Y - bot < 3.4 ? R : M); // raised cheek
    else if (Y < bot || p.low < 0.1) put(x, y, K); // rim of the eye
  }
  if (shut) { // outer lash
    const y0 = p.low > 0.5 ? cy + 4 : cy + h * 0.32;
    for (let k = 0; k < 4; k++) put(Math.round(cx + side * (w + k - 0.5)), Math.round(y0 + (p.low > 0.5 ? k * 0.7 : -k * 0.5)), K);
  } else {
    // glints: a big one top left, a small one bottom right, both held inside the visible eye
    const gl = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 0.6 && y + j > lidT(x + i) + 1 && y + j < lidB(x + i) - 1) put(Math.round(x + i), Math.round(y + j), A5); };
    gl(Math.round(px - 3.4 * Math.max(0.75, p.pupil)), Math.round(py - 5.2 * Math.max(0.75, p.pupil)), p.pupil > 0.8 ? 3 : 2);
    gl(Math.round(px + 3.2 * p.pupil), Math.round(py + 5.4 * p.pupil), 1);
    if (p.well > 0.05) for (let x = Math.ceil(cx - w + 2); x <= cx + w - 2; x++) { // tears pooling on the lower lid
      const b = Math.min(lidB(x), cy + h * Math.sqrt(Math.max(0, 1 - ((x - cx) / w) ** 2)) - 0.5), d = p.well * 6 * (1 - ((x - cx) / w) ** 2);
      for (let y = Math.round(b - d); y < b; y++) if (y > lidT(x) + 1) put(x, y, y - (b - d) < 1.2 ? T3 : ((x + y) & 1) ? T2 : T1);
    }
  }
  if (p.tears > 0.03) { // streams down the cheeks
    const x0 = cx + side * 5, y0 = shut ? cy + h * 0.6 + 2 : cy + h - 2;
    for (let y = Math.round(y0); y < 34; y++) {
      const c = x0 + side * Math.round((y - y0) * 0.16 + Math.sin(y * 0.32 + p.t * BEAT / 12) * 0.6), wd = 2 + (Math.sin(y * 0.42 - p.t * BEAT / 8) > 0.2 ? 1 : 0);
      if ((y - y0) / (34 - y0) > p.tears) break;
      for (let i = -wd; i <= wd; i++) put(Math.round(c + i), y, i === -wd ? T3 : Math.sin(y * 0.42 - p.t * BEAT / 8) > 0.75 ? T3 : Math.abs(i) === wd ? T1 : T2);
    }
  }
}

function brow(pic, p, S, side) {
  const cx = side < 0 ? EYE.nx : EYE.fx, y = -24.5 - p.brow * 4;
  for (let k = 0; k <= 40; k++) {
    const u = k / 40, x = cx - side * lerp(9, -10, u), lift = lerp(p.browIn * 6.5, -Math.abs(p.browIn) * 0.8, u) + Math.sin(u * Math.PI) * 2.6;
    const th = 1.4 + Math.sin(Math.min(1, u * 1.25 + 0.1) * Math.PI * 0.85) * 2.3;
    for (let j = 0; j < th + 1.4; j++) {
      const [X, Y] = S(Math.round(x), Math.round(y - lift + j));
      pic.b[Y * PW + X] = j < 1.7 ? R : j < th ? M : K;
    }
  }
}

function muzzle(pic, p, S) {
  const nx = 4 + p.nose, ny = 14;
  const put = (x, y, c) => { const [X, Y] = S(Math.round(x), Math.round(y)); if (X >= 0 && Y >= 0 && X < PW && Y < PH) pic.b[Y * PW + X] = c; };
  // mouth first, nose on top
  const my = ny + 10.5, W = 11 * p.mw, wob = (x) => (p.wob ? Math.sin(x * 0.9 + p.t * BEAT / 8) * p.wob * 1.3 : 0);
  const lip = (u) => (Math.abs(u) < 0.5 ? Math.sin(Math.abs(u) * Math.PI * 2) * 2.4 * (0.5 + p.smile * 0.5) : 0) - p.smile * 5.2 * u * u + 1; // two soft curves under the nose
  if (p.mouth > 0.06) {
    const H = 3 + p.mouth * 10, top = [], bot = [], ww = W * (0.74 + p.mouth * 0.12 + Math.max(0, p.smile) * 0.14), corner = -p.smile * 4.2;
    const oy = my - Math.min(1, p.mouth * 3) * 2.6, round = Math.max(0, 1 - Math.abs(p.smile) * 3) * 2.4, wv = (x) => (p.wob ? Math.sin(x * 0.34 + p.t * BEAT / 8) * p.wob * 0.9 : 0);
    for (let k = 0; k <= 28; k++) {
      const u = k / 14 - 1, x = 4 + u * ww, r = Math.sqrt(Math.max(0, 1 - u * u));
      const t = oy + 0.5 + corner * u * u - r * round + (round < 1 && Math.abs(u) < 0.6 ? Math.sin((Math.abs(u) / 0.6) * Math.PI) * 1.3 : 0) + wv(x);
      top.push([x, t]); bot.unshift([x, oy + corner * u * u + Math.pow(r, p.smile > 0.3 ? 0.95 : 0.6) * H + 1]);
    }
    const mm = mask([...top, ...bot].map(([x, y]) => S(x, y)));
    const [tx, ty] = S(4, oy + H * 1.12 + (p.smile > 0.3 ? -1 : 0));
    paint(pic, mm, (x, y) => {
      const d = ((x - tx) / (ww * 0.72)) ** 2 + ((y - ty) / Math.max(2.6, H * 0.5)) ** 2;
      return d < 0.8 ? TG : d < 1.1 ? (((x + y) & 1) ? TG : MM) : y < ty - H * 0.78 ? MD : MM;
    });
    if (p.teeth > 0.3 && H > 7) for (let x = -4; x <= 4; x++) for (let y = 0; y < 5; y++) if (x !== 0 && !(Math.abs(x) === 4 && y === 4)) put(4 + x, oy + 1.8 + y, x === -4 || y === 4 ? R : A5);
  } else {
    for (let k = 0; k <= 60; k++) { const u = k / 30 - 1, x = 4 + u * W; for (let j = 0; j < 2; j++) put(x, my + lip(u) + wob(x) + j - (Math.abs(u) > 0.9 ? 1 - j : 0), K); }
    if (p.teeth > 0.3) { // gritted teeth
      for (let x = -8; x <= 8; x++) for (let y = 0; y < 5; y++) put(4 + x, my + 1 + y, y === 0 || y === 4 || Math.abs(x) === 8 ? K : x % 4 === 0 ? R : A5);
    }
  }
  for (let y = ny + 4; y < my + 1 - (p.mouth > 0.06 ? Math.min(1, p.mouth * 3) * 2.6 : 0); y++) { put(4 + p.nose * 0.5, y, K); put(5 + p.nose * 0.5, y, K); }
  const N = mask(closed([[nx - 7, ny - 3], [nx, ny - 4.6], [nx + 7.4, ny - 3], [nx + 5, ny + 2.4], [nx + 0.4, ny + 5], [nx - 4.6, ny + 2.4]].map(([x, y]) => S(x, y))));
  const [cx, cy] = S(nx, ny);
  paint(pic, N, (x, y) => (x - cx < -1 && y - cy < -1 && x - cx > -5 ? E8 : x - cx + (y - cy) * 1.4 > 4 ? E6 : E7));
}

// A small pixel cloud of breath that drifts off, grows and breaks up.
function sigh(pic, x, y, k) {
  const r = 3.2 + k * 3.6, blobs = [[0, 0, r], [r * 1.25, -r * 0.3, r * 0.8], [-r * 1.05, r * 0.25, r * 0.66], [r * 0.35, -r * 0.75, r * 0.7]];
  const inside = (X, Y) => blobs.some(([dx, dy, q]) => (X + 0.5 - x - dx) ** 2 + (Y + 0.5 - y - dy) ** 2 < q * q);
  for (let Y = Math.floor(y - 14); Y < y + 14; Y++) for (let X = Math.floor(x - 18); X < x + 20; X++) {
    if (X < 0 || X >= PW || Y < 0 || Y >= PH || (k > 0.7 && (X + Y) & 1)) continue;
    if (inside(X, Y)) pic.b[Y * PW + X] = !inside(X + 2, Y + 2) ? T2 : T3;
    else if (inside(X + 1, Y) || inside(X - 1, Y) || inside(X, Y + 1) || inside(X, Y - 1)) pic.b[Y * PW + X] = R;
  }
}

function drop(pic, x, y, r) {
  for (let j = -r * 2; j <= r; j++) for (let i = -r; i <= r; i++) {
    const w = j < 0 ? r * (1 + j / (r * 2)) : Math.sqrt(Math.max(0, r * r - j * j));
    if (Math.abs(i) > w) continue;
    const X = x + i, Y = Math.round(y + j);
    if (X >= 0 && Y >= 0 && X < PW && Y < PH) pic.b[Y * PW + X] = i < -w + 1.5 ? T3 : i > w - 1.5 ? T1 : T2;
  }
}

function paws(pic, p) {
  for (const s of [-1, 1]) {
    const x = CX - 1 + s * lerp(30, 15, p.paws), y = lerp(PH + 18, CY + 62 - p.pawY, p.paws);
    // forearm
    const am = mask([[x + s * 15 - 9, PH + 2], [x - 10, y + 4], [x + 10, y + 4], [x + s * 15 + 11, PH + 2]]);
    paint(pic, am, (X, Y) => fur(0.5 - ((X - x) / 12) * 0.2, X, Y), { rim: 2, back: 1 });
    const pm = mask(closed([[x - 12, y + 3], [x - 11, y - 7], [x - 4, y - 12], [x + 5, y - 12], [x + 11.5, y - 6], [x + 12, y + 4], [x + 6, y + 11], [x - 6, y + 11]]));
    paint(pic, pm, (X, Y) => fur(0.86 - ((X - x) / 12) * 0.24 - ((Y - y) / 12) * 0.28, X, Y), { rim: 2, back: 1 });
    for (const t of [-4, 4]) for (let k = 0; k < 6; k++) pic.b[Math.round(y - 11 + k) * PW + Math.round(x + t)] = K; // toe lines
  }
}
