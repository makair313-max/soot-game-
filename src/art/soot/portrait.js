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
  brow: 0, browIn: 0,     // brow height (+ up) and slope (+ inner end up = worried, - inner end down = angry)
  quirk: 0,       // far brow up, near brow down, in pixels (a puzzled look)
  smile: 0.25, mouth: 0, mw: 1, // corner lift -1..1, how far open 0..1, width
  teeth: 0, wob: 0,       // front teeth showing, lip tremble
  nose: 0,        // nose twitch in pixels
  hx: 0, hy: 0, tilt: 0,  // head offset, tilt (whole-pixel shear, keeps shapes clean)
  na: -0.18, nb: -0.05, fa: 0.18, fb: 0.08, // ears, same meaning as in the game
  shoulders: 0,   // + raised
  tears: 0, dry: 0,       // how far down the cheeks the tears have run, how far their top end has let go (over 1 = last drop falls)
  well: 0, t: 0,  // tears welling in the eyes, clock
  blush: 0, sweat: 0, sweatY: 0, // warm cheeks, sweat drop size and how far it has slid
  puff: 0, bubble: 0, snore: 0, wake: 0, // sigh of breath 0..1, sleep bubble at the nose 0..1, frames asleep (letters z rise), frames since he woke
  paws: 0, pawY: 0, // paws raised to the chest or mouth 0..1
  wind: 0, sway: 0,       // scarf lift and scarf wave position
};

class Pic {
  constructor() { this.w = PW; this.h = PH; this.b = new Uint8Array(PW * PH); }
}
function blank(x0, y0, x1, y1) { // empty mask with its working area
  const m = new Uint8Array(PW * PH);
  m.x0 = clamp(x0 - 2, 0, PW - 1); m.y0 = clamp(y0 - 2, 0, PH - 1); m.x1 = clamp(x1 + 2, 0, PW - 1); m.y1 = clamp(y1 + 2, 0, PH - 1);
  return m;
}
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
// Take off bumps up to `max` pixels long, so the widest point of a curve never ends in a stray nub.
function smooth(m, max = 3) {
  for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) {
    const i = y * PW + x;
    if (!m[i] || (m[i - 1] && m[i + 1] && m[i - PW] && m[i + PW])) continue;
    for (const [nx, ny] of SIDES) {
      const tx = ny ? 1 : 0, ty = nx ? 1 : 0;
      if (!m[i] || on(m, x + nx, y + ny) || on(m, x - tx, y - ty)) continue;
      let n = 1;
      while (n <= max && on(m, x + tx * n, y + ty * n) && !on(m, x + tx * n + nx, y + ty * n + ny)) n++;
      if (n <= max && !on(m, x + tx * n, y + ty * n)) for (let k = 0; k < n; k++) m[(y + ty * k) * PW + x + tx * k] = 0;
    }
  }
  return m;
}
// Shading patches of a few pixels take the colour around them, so soft shades never leave specks.
const seen = new Uint8Array(PW * PH), patch = new Int32Array(PW * PH), NEAR = [-PW - 1, -PW, -PW + 1, -1, 1, PW - 1, PW, PW + 1];
const KIND = PCOL.map((_, c) => (c >= K && c <= M ? 1 : c >= E5 && c <= E7 ? 2 : c >= A1 && c <= A4 ? 3 : c >= SO && c <= SC ? 4 : 0)); // shades of the same material
function tidy({ b }) {
  const specks = [];
  seen.fill(0);
  for (let i = PW + 1; i < PW * (PH - 1) - 1; i++) {
    const c = b[i];
    if (seen[i] || !KIND[c]) continue;
    let n = 1; patch[0] = i; seen[i] = 1;
    for (let k = 0; k < n; k++) for (let d = 0; d < 8; d++) { const j = patch[k] + NEAR[d]; if (b[j] === c && !seen[j]) { seen[j] = 1; patch[n++] = j; } }
    if (n < (c === K ? 9 : c >= A1 ? 5 : 16)) for (let k = 0; k < n; k++) { specks.push(patch[k]); seen[patch[k]] = 2; }
  }
  for (let pass = 0; pass < 2; pass++) for (const i of specks) if (seen[i] === 2) {
    const count = {}; let best = 0, most = 0;
    for (const d of NEAR) { const e = b[i + d]; if (KIND[e] === KIND[b[i]] && seen[i + d] !== 2 && (count[e] = (count[e] || 0) + 1) > most) { most = count[e]; best = e; } }
    if (best) { b[i] = best; seen[i] = 1; }
  }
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
function paint(pic, m, shade, { line = K, rim = 0, rimCol = R, back = 0, backCol = M, skipLine = null, odd = 0, soft = true } = {}) {
  for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) {
    const i = y * PW + x;
    if (!m[i]) {
      if (line && (on(m, x - 1, y) || on(m, x + 1, y) || on(m, x, y - 1) || on(m, x, y + 1)) && !(skipLine && skipLine(x, y))) pic.b[i] = line;
      continue;
    }
    let c = shade(x, y);
    if (rim) {
      const r = rim;
      const e1 = !on(m, x - r, y - r) || !on(m, x - r, y) || (!on(m, x, y - r) && !on(m, x - 1, y - r)); // not on edges that face right
      const e2 = soft && !on(m, x - r - 2, y - r - 2);
      if (e1) c = rimCol; else if (e2 && ((x + y + odd) & 1)) c = rimCol;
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
  ear(pic, S(18.6, -24), p.fa, p.fb, 1, hx, hy);
  ear(pic, S(-18.6, -23), p.na, p.nb, 0, hx, hy);
  scarf(pic, p, hx);
  head(pic, p, S);
  if (p.snore > 0) zzz(pic, p, S);
  if (p.paws > 0.02) paws(pic, p);
  plug(pic.b);
  crumbs(pic.b);
  return pic.b;
}

// A scrap of pink, red, amber or mouth colour left between two outlines takes the colour around it.
const SORT = PCOL.map((_, c) => (c >= E5 && c <= E8 ? 1 : c >= SO && c <= SL ? 2 : c >= MD && c <= TG ? 3 : c >= A1 && c <= A4 ? 4 : 0));
function crumbs(b) {
  seen.fill(0);
  for (let i = PW + 1; i < PW * (PH - 1) - 1; i++) {
    const kind = SORT[b[i]];
    if (!kind || seen[i]) continue;
    let n = 1, edge = false; patch[0] = i; seen[i] = 1;
    for (let k = 0; k < n; k++) for (const d of NEAR) {
      const j = patch[k] + d;
      if (j < 0 || j >= seen.length) edge = true; else if (!seen[j] && SORT[b[j]] === kind) { seen[j] = 1; patch[n++] = j; }
    }
    if (n < 5 && !edge) for (let k = 0; k < n; k++) for (const d of NEAR) { const c = b[patch[k] + d]; if (c && SORT[c] !== kind && c < T1) { b[patch[k]] = c; break; } }
  }
}

// A pinhole of background between an ear and the head is filled in, so no speck of sky shows through.
function plug(b) {
  for (let i = PW + 1; i < PW * (PH - 1); i++) {
    if (b[i] || !b[i - 1] || !b[i - PW]) continue;
    const hole = [i]; b[i] = K;
    for (let k = 0; k < hole.length && hole.length < 12; k++) for (const d of [1, -1, PW, -PW]) if (b[hole[k] + d] === 0) { b[hole[k] + d] = K; hole.push(hole[k] + d); }
    if (hole.length >= 12) for (const j of hole) b[j] = 0;
  }
}

const bodies = {}; // the body only moves up and down, so each height is drawn once
function body(pic, p) {
  const y = CY + 40 - Math.round(p.shoulders), bx = CX - 1;
  if (bodies[y]) { pic.b.set(bodies[y]); return; }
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
  bodies[y] = pic.b.slice();
}

const EAR_T = new Float32Array(PW * PH), EAR_S = new Float32Array(PW * PH), EAR_W = new Float32Array(PW * PH), EAR_IN = new Float32Array(PW * PH); // where each ear pixel lies along and across the ear
function ear(pic, root, a, b, far, hx, hy) {
  const L = earLine(root[0], root[1], a, b, 78), left = [], right = [], n = L.length - 1;
  const w = (t) => (t < 0.5 ? 11 + Math.sin(t * Math.PI) * 6 : 17 * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.515) ** 2.4)));
  for (let i = 0; i <= n; i++) {
    const q = L[Math.max(0, i - 1)], r = L[Math.min(n, i + 1)], dx = r[0] - q[0], dy = r[1] - q[1], d = Math.hypot(dx, dy) || 1, W = w(L[i][2]);
    left.push([L[i][0] + (dy / d) * W, L[i][1] - (dx / d) * W]); right.unshift([L[i][0] - (dy / d) * W, L[i][1] + (dx / d) * W]);
  }
  const m = smooth(mask([...left, ...right]), 5);
  const near = (x, y) => { // position along and across the ear: nearest joint first, then the two pieces that meet there
    const X = x + 0.5, Y = y + 0.5;
    let j = 0, best = 1e9, t = 0, s = 0;
    for (let i = 0; i <= n; i++) { const dx = X - L[i][0], dy = Y - L[i][1], d = dx * dx + dy * dy; if (d < best) { best = d; j = i; } }
    best = 1e9;
    for (let i = Math.max(0, j - 1); i <= Math.min(n - 1, j); i++) {
      const [ax, ay, t0] = L[i], [cx, cy] = L[i + 1], vx = cx - ax, vy = cy - ay, wx = X - ax, wy = Y - ay;
      const u = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1), dx = wx - vx * u, dy = wy - vy * u, d = dx * dx + dy * dy;
      if (d < best) { best = d; t = t0 + u / n; s = (vx * dy - vy * dx > 0 ? 1 : -1) * Math.sqrt(d); }
    }
    const k = y * PW + x; EAR_T[k] = t; EAR_S[k] = s; EAR_W[k] = w(t);
    return (EAR_IN[k] = Math.min(EAR_W[k] - 4, 11) * Math.max(0, 1 - Math.abs((t - 0.5) / 0.44) ** 2.6) ** 0.65);
  };
  const pink = blank(m.x0, m.y0, m.x1, m.y1); // the hollow of the ear
  for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) if (m[y * PW + x]) {
    const inW = near(x, y);
    if (Math.abs(EAR_S[y * PW + x] - 1.5) < inW && on(m, x - 5, y - 5) && on(m, x, y - 5) && on(m, x - 4, y)) pink[y * PW + x] = 1; // dark fur stays between it and the rim light
  }
  smooth(pink);
  paint(pic, m, (x, y) => {
    const k = y * PW + x, t = EAR_T[k], s = EAR_S[k], inW = EAR_IN[k], c = s - 1.5, gx = x - hx + 4, gy = y - hy; // the grain moves with the head
    if (pink[y * PW + x]) {
      const q = c / inW; // shaded near the left lip and at the root, lit on the right wall
      const l = 0.62 + q * 0.3 - (1 - t) * 0.42 + 0.12 * clamp((t - 0.25) / 0.5, 0, 1) + dith(gx, gy) * 0.26 - (Math.abs(q) > 0.86 ? 0.4 : 0);
      return l < 0.22 ? E5 : l < 0.52 ? E6 : E7;
    }
    if (on(pink, x - 1, y) || on(pink, x + 1, y) || on(pink, x, y - 1) || on(pink, x, y + 1)) return K;
    return fur(0.45 - (s / EAR_W[k]) * 0.18 - (far ? 0.06 : 0) - (Math.abs(c) < inW + 2.6 ? 0.12 : 0), gx, gy);
  }, { rim: 2, back: 2, odd: hx + hy });
}

function scarf(pic, p, hx) {
  const y = CY + 36 + Math.round(p.hy * 0.4 - p.shoulders * 0.5), x0 = CX + Math.round((hx - CX) / 2);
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
export const EYE = { nx: -19, fx: 19, y: -2.5, w: 13, h: 16.5 };

function head(pic, p, S) {
  const m = mask(closed(HEADPTS.map(([x, y, s]) => [...S(x, y), s])));
  const [ox, oy] = S(0, 0);
  const unshear = (x, y) => [x - ox + Math.round(((y - oy) * p.tilt) / 40), y - oy];
  paint(pic, m, (X, Y) => {
    const [x, y] = unshear(X, Y), u = x / 47, v = y / 38, n = Math.sqrt(Math.max(0, 1 - u * u * 0.9 - v * v * 0.9));
    let l = 0.18 + (-u * 0.5 - v * 0.38) * 0.62 + n * 0.3;
    const muz = ((x - 4) / 23) ** 2 + ((y - 23) / 13) ** 2;         // soft lighter muzzle
    if (muz < 1) l = lerp(l, 0.84 - Math.max(0, x - 8) * 0.006, Math.min(1, (1 - muz) * 2.4));
    const cheek = ((x + 36) / 13) ** 2 + ((y - 14) / 16) ** 2;       // near cheek catches the light
    if (cheek < 1) l += 0.22 * (1 - cheek);
    return fur(l, X - ox, y);
  }, { rim: 3, back: 2, odd: ox + oy });
  // forehead tuft
  const tuft = [[-7, -36], [-3, -43], [0, -38.5], [4, -45], [6, -38], [11, -41], [10, -35]].map(([x, y]) => S(x, y));
  const mt = mask(tuft);
  paint(pic, mt, (x, y) => (x - ox < 1 ? M : D), { rim: 1, soft: false, skipLine: (x, y) => on(m, x, y) });
  if (p.blush > 0.25) for (const c of [-31, 33]) for (let y = -4; y <= 4; y++) for (let x = -7; x <= 7; x++) {
    const [X, Y] = S(c + x, 17 + y);
    if ((x / 7) ** 2 + (y / 4) ** 2 < p.blush && ((X + Y + ox + oy) & 1)) pic.b[Y * PW + X] = E6;
  }
  for (const s of [-1, 1]) tears(pic, p, S, s);
  for (const s of [-1, 1]) eye(pic, p, S, s);
  tidy(pic);
  for (const s of [-1, 1]) brow(pic, p, S, s);
  muzzle(pic, p, S);
  if (p.bubble > 0.2) bubble(pic, ...S(9, 18), p.bubble);
  if (p.sweat > 0.05) drop(pic, ...S(36 + Math.round(p.sweatY * 5), -20 + Math.round(p.sweatY * 16)), p.sweat * 4.4);
  if (p.puff > 0.02 && p.puff < 1) sigh(pic, ...S(0, 0), p.puff);
}

// Row numbers of a drawn curve, column by column: a step of under four pixels at its peak is levelled.
function level(Y) {
  for (let i = 1; i < Y.length - 1; i++) {
    let n = 1;
    while (i + n < Y.length && Y[i + n] === Y[i]) n++;
    const a = Y[i - 1] - Y[i], b = Y[i + n] - Y[i];
    if (n < 4 && a * b > 0) for (let k = 0; k < n; k++) Y[i + k] += Math.sign(a);
  }
  return Y;
}

// side: -1 near eye, 1 far eye. Everything is on whole pixels and mirrored, so both eyes always match.
function eye(pic, p, S, side) {
  const cx = side < 0 ? EYE.nx : EYE.fx, w = EYE.w, wide = Math.max(0, p.open - 1), open = Math.min(1, p.open);
  const y0 = EYE.y - EYE.h - Math.round(wide * 3.2), y1 = EYE.y + EYE.h + Math.round(wide * 9.4); // wide eyes grow downward, the brows need the room above
  const cy = (y0 + y1) / 2, h = (y1 - y0) / 2;
  const half = (u) => (Math.abs(u) < 1 ? h * (1 - Math.abs(u) ** 2.25) ** (1 / 2.25) : 0); // half its height at a column
  const lidT = (u) => y0 + (1 - open) * h * 1.72 + u * u * 0.176 * h * (1 - (1 - open) * 2.2) + (Math.abs(p.slant) * 0.26 - side * u * p.slant * 0.62) * h;
  const nod = clamp((0.4 - open) / 0.26, 0, 1); // the last part of closing: 0 awake, 1 the lids meet
  const smiling = clamp((p.low - 0.3) / 0.4, 0, 1), arc = (u) => lerp(cy + h * (0.6 - 0.3 * u * u) - side * u * p.slant * h * 0.5, cy + 3 - (1 - u * u) * h * 0.5, smiling); // the closed lid
  const lidB = (u) => lerp(y1 - p.low * h * (1.02 - u * u * 0.5 * clamp((p.low - 0.15) * 6, -1, 1)), arc(u) + 1.5, nod); // a smile arches the lower lid, a scowl only flattens it
  const [ox, oy] = S(0, 0), put = (x, y, c) => { const X = ox + x, Y = oy + y; if (X >= 0 && Y >= 0 && X < PW && Y < PH) pic.b[Y * PW + X] = c; }; // a tilt moves the eye but never bends it
  // the visible part of the eye, without any corner too thin to hold colour
  const X0 = -w - 4, Y0 = Math.floor(y0) - 5, bw = 2 * w + 8, bh = Math.ceil(y1) + 6 - Y0, see = new Uint8Array(bw * bh), clear = new Uint8Array(bw * bh);
  const line = 1.6 + Math.min(1, Math.abs(p.slant) * 5) * 0.6, under = p.low > 0.1 ? 1.4 : nod;
  let area = 0;
  for (let i = 0; i < bw; i++) {
    const u = (X0 + i + 0.5) / w, tall = half(u), a = Math.max(cy - tall, lidT(u) + line), b = Math.min(cy + tall, lidB(u) - under);
    if (tall) for (let j = 0; j < bh; j++) if (Y0 + j + 0.5 > a && Y0 + j + 0.5 < b) see[j * bw + i] = 1;
  }
  for (let j = 1; j < bh - 1; j++) for (let i = 1; i < bw - 1; i++) {
    let n = 0;
    for (let k = 0; k < 9; k++) n += see[(j - 1 + ((k / 3) | 0)) * bw + i - 1 + (k % 3)];
    if (n === 9) { area++; for (let k = 0; k < 9; k++) clear[(j - 1 + ((k / 3) | 0)) * bw + i - 1 + (k % 3)] = 1; }
  }
  const shut = p.open < 0.13 || area < 22 + p.low * 164;
  const pr = Math.max(3, Math.round(6.7 * p.pupil * (1 - 0.4 * clamp((nod - 0.4) / 0.4, 0, 1)))), ph = Math.max(4, Math.round(10 * p.pupil)), px = cx + Math.round(p.gx), py = EYE.y + 1 + Math.round(p.gy);
  const fold = level(Array.from({ length: bw }, (_, i) => Math.round(arc((X0 + i + 0.5) / w))));
  for (let j = 0; j < bh; j++) for (let i = 0, v = (Y0 + j + 0.5 - cy) / h, qy = Math.abs(v) ** 2.25, qyo = Math.abs((v * h) / (h + 2.4)) ** 2.25; i < bw; i++) {
    const x = cx + X0 + i, y = Y0 + j, g = dith(X0 + i, y), u = (X0 + i + 0.5) / w, Y = y + 0.5;
    const q = Math.abs(u) ** 2.25 + qy, qo = Math.abs((u * w) / (w + 2.4)) ** 2.25 + qyo;
    if (qo >= 1) continue;
    if (shut) { // closed: soft lid of lighter fur with one clean dark curve under it
      const mid = fold[i], tall = 8 + (1 - nod) * 45; // just after closing the lid still shows its height
      if (y >= mid - 2 && y <= mid + 1) put(x, y, K);
      else if (Math.abs(u) < 0.92 && y === mid + 2) put(x, y, R);
      else if (Y < mid && Y > mid - tall * (1 - u * u) - 1 && q < 0.98) put(x, y, (mid - Y) / (tall + 1) + g * 0.9 < 0.5 ? M : D);
      continue;
    }
    const top = lidT(u), bot = lidB(u);
    if (Y < top - 1.5 && nod > 0) { // the lid melts into the brow as he nods off, and the line round it thins out
      if (top - Y > lerp(40, 9 - 8 * u * u, nod)) continue;
      if (q >= 1) { if (nod < 0.3 || (nod < 0.85 && Math.abs((u * w) / (w + 1.2)) ** 2.25 + Math.abs((Y - cy) / (h + 1.2)) ** 2.25 < 1)) put(x, y, nod < 0.6 ? K : D); continue; }
    }
    if (clear[j * bw + i]) {
      const dx = x + 0.5 - px, dy = Y - py;
      if ((dx / pr) ** 2 + (dy / ph) ** 2 < 1) { put(x, y, K); continue; }
      if ((dx / (pr + 1)) ** 2 + (dy / (ph + 1)) ** 2 < 1) { put(x, y, nod > 0.6 || (p.slant < 0 && Y - top < 4.5) ? K : dy < ph * 0.3 ? A1 : A2); continue; } // even ring round the pupil
      const l = 0.68 + v * 0.3 + g * 0.3 - (Y - top < 5 ? 0.32 : 0) - (q > 0.8 ? 0.26 : 0);
      put(x, y, l < 0.2 ? A1 : l < 0.5 ? A2 : l < 0.94 ? A3 : A4);
    } else if (q < 1 && Y < top) { // upper lid
      put(x, y, top - Y < 1.5 || top - cy + half(u) < (p.slant > 0 ? 6 : 3.5) ? K : top - Y > 3 && g * 0.8 + (Y - cy + h) / h > 0.1 ? M : D);
    } else if (nod > 0 && Y > bot) { // the lower lid comes up to meet it
      const d = Y - bot, line = lerp(2.4, 1.6, nod);
      if (d < line) put(x, y, K); else if (nod > 0.6 && d < line + 1 && q < 1) put(x, y, R);
    } else if (q < 1 && Y > bot) { // raised cheek: a thin smile line that follows the lid
      if (Y - bot < 1.4) put(x, y, K); else if (Y - bot < 2.4 && p.low > 0.25 && Math.abs(u) < 0.72) put(x, y, R);
    } else if (Y < bot || p.low < 0.1) put(x, y, K); // rim of the eye
  }
  if (shut) { // outer lash
    const e = arc(side * 1);
    for (let k = 0; k < 4; k++) put(side < 0 ? cx - w - k : cx + w - 1 + k, Math.round(e + lerp(-k * 0.5, k * 0.7, smiling)), K);
    return;
  }
  // glints, on the same rows in both eyes: a big one top left and a small one bottom right; a pinprick pupil keeps one small one inside
  const shine = (x, y, n) => {
    const top = Math.max(...[0, n].flatMap((i) => [lidT((x + i - cx) / w), lidT((cx - x - i) / w)])) + line, Y = Math.max(y, Math.ceil(top));
    if (Y - y > 3) return n > 3 && Y - y < 12 ? shine(x + 1, Y - 1, n - 2) : 0; // the lid covers it: a smaller one, then none
    if (Y + n > Math.min(lidB((x - cx) / w) - 1, cy + h - 2)) return n > 3 ? shine(x + 1, Y, n - 2) : 0;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (n < 4 || !((i === 0 || i === n - 1) && (j === 0 || j === n - 1))) put(x + i, Y + j, A5);
  };
  const py0 = Math.round(py - 0.5);
  if (p.pupil < 0.6) shine(px - 2, py0 - 2, 2);
  else if (p.pupil < 0.85) { shine(px - 4, py0 - 5, 4); shine(px + 1, py0 + 3, 2); }
  else { shine(px - 6, py0 - 8, 6); shine(px + 2, py0 + 4, 2); }
  if (p.well > 0.05) for (const way of [-1, 1]) for (let i = way < 0 ? w - 1 : w; i > 0 && i < 2 * w - 1; i += way) { // tears pooling on the lower lid, from the middle out to where they get thin
    const x = cx - w + i, u = (i + 0.5 - w) / w, b = Math.min(lidB(u), cy + half(u)), d = p.well * 7 * (1 - u * u), y0 = Math.max(Math.round(b - d), Math.ceil(lidT(u) + 1)), end = Math.round(b);
    if (d < 1.4 || end - y0 < 1) break;
    for (let y = y0; y <= end + 1; y++) { const c = pic.b[(oy + y) * PW + ox + x]; if (y < end || (c >= A1 && c <= A4)) put(x, y, y === y0 ? T3 : y > b - d * 0.45 ? T1 : T2); }
  }
}

// A stream down each cheek: thin at the lash, wider at the jaw, with one round bead sliding down it. Drops swell at the jaw and fall.
const DROP = [0, 0, 1, 1, 2, 2, 2, 1]; // half widths of a falling drop, row by row
function tears(pic, p, S, side) {
  if (p.tears < 0.2) return; // still behind the lash
  const cx = side < 0 ? EYE.nx : EYE.fx, y0 = 7, y1 = 34, a = Math.round(lerp(y0, y1, Math.min(1, p.dry))), b = Math.round(lerp(y0, y1, Math.min(1, p.tears)));
  const beat = (p.t + (side > 0 ? 4 : 0)) % 8, bead = Math.round(lerp(y0, y1, (beat + 0.5) / 8)), at = (y) => cx + side * Math.round(lerp(4, 12, ((y - y0) / (y1 - y0)) ** 0.8));
  const m = blank(...S(cx - 20, y0 - 6), ...S(cx + 20, y1 + 60)), row = (x, y, w) => { for (let i = -w; i <= w; i++) { const [X, Y] = S(x + i, y); if (Y < PH) m[Y * PW + X] = 1; } };
  for (let y = a; y < b; y++) row(at(y), y, y - a < 3 ? 0 : (y - y0 > 17 ? 2 : 1) + (y - a > 4 && Math.abs(y - bead) < 3 ? 1 : 0));
  const running = p.tears < 1 || p.dry > 0.02, fall = Math.round(Math.max(0, p.dry - 1) * 7), fell = running ? fall * fall : beat * beat * 1.2 + beat * 1.5;
  const bulb = (x, y, r) => { for (let j = Math.ceil(-r * 2); j <= r; j++) row(x, y + j, Math.floor(j < 0 ? r * (1 + j / (r * 2.1)) : Math.sqrt(r * r - Math.max(0, j - 0.4) ** 2))); };
  if (!fall) bulb(at(b), b + 1, running ? 3.4 : [2.3, 2.3, 2.3, 3, 3, 3, 3.4, 3.4][beat]);
  if (!running || fall) DROP.forEach((w, j) => row(at(y1), y1 - 2 + j + Math.round(fell), w));
  paint(pic, m, (x, y) => (!on(m, x - 1, y) && on(m, x + 1, y) ? T3 : !on(m, x + 1, y) || !on(m, x, y + 1) ? T1 : T2));
}

// Highest row a brow may start on, for each pixel from the inner end out: two pixels of dark fur stay free under the rim light.
const LIFT = (() => {
  const m = mask(closed(HEADPTS.map(([x, y, s]) => [CX + x, CY + y, s]))), out = [];
  for (let i = 0; i < 18; i++) {
    let top = -40;
    for (const s of [-1, 1]) for (let y = -40; y < 0; y++) {
      const x = CX + (s < 0 ? EYE.nx + 8 - i : EYE.fx - 9 + i);
      if (on(m, x, CY + y - 5) && on(m, x - 5, CY + y - 7)) { top = Math.max(top, y); break; }
    }
    out.push(top);
  }
  return out;
})();
function brow(pic, p, S, side) {
  const cx = side < 0 ? EYE.nx : EYE.fx, up = p.brow * 4 + (side > 0 ? p.quirk : -p.quirk * 0.5), bend = 2 + clamp(p.brow * 2.5, 0, 1) * 2.2; // a raised brow is rounder
  const put = (x, y, c) => { const [X, Y] = S(x, y); pic.b[Y * PW + X] = c; };
  const Y = [];
  for (let i = 0; i < 18; i++) { // inner end to outer end
    const d = 8.5 - i;
    Y.push(Math.max(LIFT[i], Math.round(-24.6 - up - p.browIn * d * 0.46 + bend * (1 - Math.cos((d / 9.5) * 1.5)))));
  }
  level(Y);
  const top = [], end = []; // two pixels thick, and the last three columns narrow to a point
  for (let i = 0; i < 17; i++) { top[i] = i < 14 ? Y[i] : clamp(Y[i], top[i - 1], top[i - 1] + 1); end[i] = i < 14 ? Y[i] + 1 : Math.max(top[i], Math.min(end[i - 1], top[i] + 1)); }
  const X = (i) => (side < 0 ? cx + 8 - i : cx - 9 + i);
  for (let i = 0; i < 17; i++) { put(X(i), top[i] - 1, K); if (i < 14) put(X(i), end[i] + 2, K); put(X(i), end[i] + 1, i > 0 && i < 14 ? M : K); }
  for (let i = 0; i < 17; i++) for (let y = top[i]; y <= end[i]; y++) put(X(i), y, R);
}

function muzzle(pic, p, tilted) {
  const slide = tilted(0, 19)[0], S = (x, y) => [slide + x, tilted(x, y)[1]]; // nose and mouth tilt as one piece
  const nx = 4 + p.nose, ny = 14;
  const put = (x, y, c) => { const [X, Y] = S(Math.round(x), Math.round(y)); if (X >= 0 && Y >= 0 && X < PW && Y < PH) pic.b[Y * PW + X] = c; };
  const beat = p.t & 2 ? 4 : 0, shake = (i) => (p.wob > 0.05 ? (Math.abs(((Math.abs(i) + beat) % 8) - 4) - 2) * p.wob : 0); // trembling lip: a clean zigzag, the same on both sides, that flips over
  const jaws = p.teeth > 0.5 && p.smile < 0.3 ? 0.5 : 0.06; // an angry mouth opens and shuts with its teeth together
  let lipTop = p.mouth > jaws ? 0 : ny + 10; // where the line under the nose ends
  // mouth first, nose on top
  const my = ny + 10, down = Math.max(0, -p.smile), up = Math.max(0, p.smile);
  if (p.mouth > jaws) { // open: never closer than three pixels to the chin
    const oy = my - Math.min(1, p.mouth * 3) * 3, W = Math.round(11 * p.mw * (0.74 + p.mouth * 0.12 + up * 0.14)), H = Math.min(9.4, 2.5 + p.mouth * 9), oval = Math.max(0, 1 - Math.abs(p.smile) * 2.5);
    const m = blank(...S(4 - W - 3, 8), ...S(4 + W + 3, 38)), lip = [];
    for (let i = -W; i <= W; i++) {
      const u = i / (W + 0.4), n = lerp(2.4, 4.5, down), r = (1 - (Math.max(3, Math.abs(i)) / (W + 0.4)) ** n) ** (1 / n), corner = (down * 6.5 - up * 4.2) * u * u;
      const t = Math.round(oy + corner + (1 - r) * oval * H * 0.5 - (1 - u * u) * down * 1.5 + shake(i) * 0.6);
      const b = Math.round(oy + corner * (1 - down * 0.85) + H * lerp(1, 0.5, oval) * r + oval * H * 0.5);
      lip[i + W] = t;
      for (let y = t; y < Math.max(t + 1, b); y++) { const [X, Y] = S(4 + i, y); m[Y * PW + X] = 1; }
    }
    const [tx, ty] = S(4, oy + H + (down ? 0 : 0.5));
    paint(pic, m, (x, y) => (((x - tx) / (W * 0.62)) ** 2 + ((y + 0.5 - ty) / Math.max(2.4, H * 0.45)) ** 2 < 1 ? TG : y < ty - H * 0.62 ? MD : MM));
    if (p.teeth > 0.3 && H > 6 && p.smile > 0.3) { // two front teeth on the lip line, never bent by the tilt
      const [X, Y] = S(4, lip[W]);
      for (let i = -4; i <= 4; i++) for (let y = 0; y < 5; y++) if (!(Math.abs(i) === 4 && y === 4)) pic.b[(Y + y) * PW + X + i] = i === 0 ? MD : y === 4 ? R : A5;
    }
  } else if (p.teeth > 0.3) { // gritted teeth: one closed shape with the corners pulled down
    const W = Math.round(10 * p.mw), m = blank(...S(4 - W - 3, 8), ...S(5 + W + 3, 38)), th = Math.round(6 * Math.min(1, p.teeth));
    const top = (i) => Math.round(my + 0.4 + 3.2 * ((i + 0.5) / W) ** 2), low = (i) => top(i) + th - (i > W - 2 ? 2 : i > W - 3 ? 1 : 0);
    for (let i = 0; i < W; i++) for (let y = top(i); y < low(i); y++) for (const x of [4 - i, 5 + i]) { const [X, Y] = S(x, y); m[Y * PW + X] = 1; }
    paint(pic, m, () => A5);
    for (let i = 0; i < W; i++) for (const x of [4 - i, 5 + i]) { put(x, low(i) - 1, R); if (i % 4 === 2) for (let y = top(i) + 1; y < low(i); y++) put(x, y, R); }
  } else { // closed: an even two-pixel line, the same on both sides
    const W = Math.round(11 * p.mw), calm = clamp(1 - p.wob, 0, 1), dip = 1.4 * clamp(0.5 + p.smile, 0, 1);
    for (let i = 0; i < W; i++) {
      const v = (i + 0.5) / W, y = my + 1 + Math.round(shake(i) + (v < 0.35 ? dip * (1 - ((v - 0.35) / 0.35) ** 2) : dip - (dip + (up - down) * 5) * ((v - 0.35) / 0.65) ** 2 * lerp(0.4, 1, calm)));
      if (!i) lipTop = y + 1;
      for (const x of [4 - i, 5 + i]) { put(x, y, K); if (i < W - 1) put(x, y + 1, K); }
    }
  }
  for (let y = ny + 4; y < lipTop; y++) { put(4, y, K); put(5, y, K); }
  const N = mask(closed([[nx - 7, ny - 3], [nx, ny - 4.6], [nx + 7.4, ny - 3], [nx + 5, ny + 2.4], [nx + 0.4, ny + 5], [nx - 4.6, ny + 2.4]].map(([x, y]) => S(x, y))));
  const [cx, cy] = S(nx, ny);
  paint(pic, N, (x, y) => (x - cx < -1 && y - cy < -1 && x - cx > -5 ? E8 : x - cx + (y - cy) * 1.4 > 4 ? E6 : E7));
}

// Fill round blobs [x, y, radius] as one shape: light body, shaded underneath, dark line around.
function blobs(pic, list, light, shade, edge, flat = 0) {
  const x0 = Math.floor(Math.min(...list.map((b) => b[0] - b[2]))), x1 = Math.ceil(Math.max(...list.map((b) => b[0] + b[2])));
  const y0 = Math.floor(Math.min(...list.map((b) => b[1] - b[2]))), y1 = Math.ceil(Math.max(...list.map((b) => b[1] + b[2])));
  const m = blank(x0, y0, x1, y1);
  for (let y = m.y0; y <= m.y1; y++) for (let x = m.x0; x <= m.x1; x++) if (list.some(([X, Y, r]) => (x + 0.5 - X) ** 2 + (y + 0.5 - Y) ** 2 < r * r)) m[y * PW + x] = 1;
  if (flat) for (let y = Math.round(flat); y < y1; y++) { // a cloud has one smooth base
    let a = m.x0, b = m.x1;
    while (a < b && !m[y * PW + a]) a++;
    while (b > a && !m[y * PW + b]) b--;
    for (let x = a; x <= b; x++) m[y * PW + x] = m[y * PW + a];
  }
  paint(pic, m, (x, y) => (y > lerp(y0, y1, 0.62) || !on(m, x + 1, y + 1) ? shade : light), { line: edge });
}

// A breath that leaves the mouth, grows as it drifts off, then parts into three little puffs that shrink away.
function sigh(pic, x, y, k) {
  const X = x + Math.round(lerp(17, 58, k)), Y = y + Math.round(lerp(26, 9, k)), r = lerp(2.8, 6, Math.min(1, k / 0.6)), apart = clamp((k - 0.6) / 0.34, 0, 1);
  const parts = [[0, 0, r, -1], [r * 1.35, r * 0.25, r * 0.72, -7], [-r * 1.3, r * 0.3, r * 0.7, -4]];
  if (!apart) return blobs(pic, [...parts, [r * 0.75, -r * 0.45, r * 0.7]].map(([dx, dy, q]) => [X + dx, Y + dy, q]), T3, T2, R, Y);
  for (const [dx, dy, q, up] of parts) if (q * (1 - apart) > 1.2) blobs(pic, [[X + Math.round(dx * (1 + apart * 0.7)), Y + Math.round(dy + up * apart), q * (1 - apart * 0.9)]], T3, T2, R);
}

// Three letters z drift up from a sleeper, growing as they rise. A child reads them before any word.
function zzz(pic, p, S) {
  for (const at of [0, 20, 40]) {
    const k = ((p.t + at) % 60) / 60, n = k < 0.3 ? 5 : k < 0.6 ? 7 : 9, thick = n > 5 ? 2 : 1;
    if (k < 0.04 || k > 0.94 || k * 60 > p.snore) continue; // one at a time as he drops off
    const [x, y] = S(0, -32), X = Math.round(x + 4 + k * 20 + Math.sin(k * 9) * 3), Y = Math.round(y - 20 - k * 48), m = blank(X, Y, X + n, Y + n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (j < thick || j >= n - thick || i + j === n - 1 || (thick > 1 && i + j === n)) m[(Y + j) * PW + X + i] = 1;
    paint(pic, m, () => (k > 0.86 || p.wake ? R : T3));
  }
}

// The bubble a sleeper blows: a clear ring with one glint.
function bubble(pic, x, y, k) {
  const r = Math.round(1.5 + k * 6), X = x + r - 1, Y = y + Math.round(r * 0.35); // whole pixels, so the ring is even at every size
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.round(Math.hypot(i, j)) === r) pic.b[(Y + j) * PW + X + i] = i + j < 0 ? T3 : T1;
  if (r > 4) for (const [i, j] of [[0, 1], [0, 0], [1, 0]]) pic.b[(Y - (r >> 1) + j) * PW + X - (r >> 1) + i] = T3;
}

// A round drop with a pointed top, outlined so it shows on any background. (x, y) is the middle of the round part.
function drop(pic, x, y, r) {
  if (r < 1.4) return;
  const m = blank(Math.floor(x - r), Math.floor(y - r * 2), Math.ceil(x + r), Math.ceil(y + r));
  for (let Y = m.y0; Y <= m.y1; Y++) {
    const j = Y + 0.5 - y, w = j < 0 ? r * Math.max(0, 1 + j / (r * 2)) : Math.sqrt(Math.max(0, r * r - j * j));
    for (let X = m.x0; X <= m.x1; X++) if (Math.abs(X - x) <= w && w > 0.35) m[Y * PW + X] = 1;
  }
  paint(pic, m, (X, Y) => (!on(m, X - 1, Y) ? T3 : !on(m, X + 1, Y) || !on(m, X, Y + 1) ? T1 : T2));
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
