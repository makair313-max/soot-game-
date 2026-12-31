// Star Hook, Prism Form and Look Up.
import { bob, shift } from '../lib.js';

// Straight one-pixel line, walked along its long axis so the steps stay even. paint(k, n) gives the colour.
function trace(fx, x0, y0, x1, y1, paint) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let k = 0; k <= n; k++) fx.px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, paint(k, n));
}

// ---------------------------------------------------------------- star hook (8)
const HOOK = [23, -52]; // where the star catches
const STAR = outlined([
  '....2....',
  '....2....',
  '...213...',
  '222113333',
  '.2111234.',
  '..21123..',
  '..21234..',
  '.223.334.',
  '.2.....4.',
], '5');
// Wraps a small drawing in a one-pixel line.
function outlined(rows, ch) {
  const w = rows[0].length + 2, h = rows.length + 2, at = (x, y) => (rows[y - 1] || '')[x - 1] || '.';
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) =>
    (at(x, y) !== '.' ? at(x, y) : at(x + 1, y) !== '.' || at(x - 1, y) !== '.' || at(x, y + 1) !== '.' || at(x, y - 1) !== '.' ? ch : '.')).join(''));
}
const star = (fx, [x, y]) => fx.stamp(STAR, x - 5, y - 5);
// The line of light: a bright strand with slow glints (counted from the star, so they hold still)
// and a plain darker side. It stops just above the fist.
const rope = (fx, from, paw) => {
  const n = Math.hypot(paw[0] - from[0], paw[1] - from[1]), k = (n - 2) / n, x = from[0] + (paw[0] - 1 - from[0]) * k, y = from[1] + (paw[1] - from[1]) * k;
  trace(fx, from[0] + 1, from[1], x + 1, y, () => '4');
  trace(fx, from[0], from[1], x, y, (i) => (i % 6 < 3 ? '1' : '2'));
};
// Hanging: the line leaves the star at angle `a` (degrees from straight down, + = he is to its left).
// Upper (far) paw on the end of the line, lower (near) paw right under it. Everything else is given
// from the upper paw: shoulders pulled up beside his cheek, body and legs below, so he really hangs.
function hang({ a, len, head = [-9, 19], chest = [-5.4, 5.2], hip, nfoot, ffoot, knees = [null, null], order = {}, tail, ms, vel, ...face }) {
  const r = (a * Math.PI) / 180, top = [Math.round(HOOK[0] - Math.sin(r) * len), Math.round(HOOK[1] + Math.cos(r) * len)];
  const T = ([x, y, ...t]) => [top[0] + x, top[1] + y, ...t], H = ([x, y, ...t]) => T([chest[0] + hip[0] + x, chest[1] + hip[1] + y, ...t]);
  return {
    ms, vel,
    pose: {
      spread: 0.3, chest: T(chest), hip: H([0, 0]), head: [top[0] + head[0], top[1] + head[1]],
      farm: top, narm: T([-0.6, 3]), nelb: 0.6, felb: 0.6, nfoot: H(nfoot), ffoot: H(ffoot), nknee: knees[0], fknee: knees[1],
      tail: H(tail), order: { narm: 20, farm: 19, ...order }, ...face,
    },
    fx: (back, front) => { rope(back, HOOK, top); star(back, HOOK); return { back, front }; },
  };
}
// The catch: a bigger star, white hot, with three long beams (the line is the fourth) and four darts.
const LIT = outlined([
  '......1......',
  '......1......',
  '.....111.....',
  '.....111.....',
  '1111111111122',
  '.11111111122.',
  '..111111122..',
  '...1111112...',
  '...1111122...',
  '..111111222..',
  '..1111.2222..',
  '.111.....222.',
  '.1.........2.',
], '5');
const DART = [[8, 8, '1'], [9, 8, '1'], [9, 9, '1'], [10, 9, '1'], [10, 10, '2'], [11, 10, '3'], [11, 11, '3'], [12, 12, '4']]; // two pixels thick, so its edge is a clean line
function flash(fx, [x, y]) {
  fx.stamp(LIT, x - 7, y - 7);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) for (let k = 10; k <= 18; k++) fx.px(x + dx * k, y + dy * k, k < 14 ? '1' : k < 17 ? '3' : '4');
  DART.forEach(([dx, dy, c]) => { for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fx.px(x + dx * sx, y + dy * sy, c); });
}
const starHook = {
  name: 'star', title: 'Star Hook', power: 'star', loop: false, headJump: 11,
  frames: [
    // spots a glint above
    { ms: 280, ground: true, pose: { ...bob({}, 0, -1), look: [0, -1], eye: 'up', mouth: 'smile', farm: [8.6, -14], ears: [0, 0, 0.4, 0.2] },
      fx: (back, front) => { front.spark(HOOK[0], HOOK[1], 3, '1', '4'); front.px(HOOK[0], HOOK[1], '1'); return { back, front }; } },
    // winds up, star in his paw behind his shoulder, other paw taking aim, front foot stepping out
    { ms: 210, ground: true, vel: [0, -3], pose: { spread: 0.65, hip: [-1, -7.2], chest: [-3.4, -10.8], head: [-3, 0], nfoot: [-3.6, -4, 0], ffoot: [5.4, -5, 7],
      narm: [-11.6, -13.6], nelb: 1, order: { narm: 30 }, farm: [5.8, -15], look: [0, -1], eye: 'mad', mouth: 'grit', ears: [-0.42, -0.12, 0.02, 0], tail: [-7.4, -5.8] },
      fx: (back, front) => { star(front, [-17, -17]); return { back, front }; } },
    // throws
    { ms: 60, ground: true, vel: [2, 0], pose: { spread: 0.4, hip: [3, -9.6], chest: [6.2, -12.8], head: [3, -1], nfoot: [-2.8, -5, 1], ffoot: [8.4, -4, 0],
      narm: [11.6, -17.4], nelb: 0, farm: [8.6, -8], look: [0, -1], eye: 'mad', mouth: 'open', order: { narm: 20 }, ears: [-0.9, -0.3, -0.6, -0.3], tail: [-2.4, -9.4] },
      fx: (back, front) => { const s = [20, -32]; rope(back, s, [12, -18]); star(front, s); return { back, front }; } },
    // it catches: both paws on the line, up on his toes
    { ms: 130, ground: true, vel: [2, 1.2], pose: { spread: 0.4, hip: [3.6, -9.6], chest: [6.2, -13], head: [3, -1], nfoot: [-2.8, -5, 1], ffoot: [9.2, -5, 1],
      farm: [12, -18], narm: [11.4, -15], nelb: 0, look: [0, -1], eye: 'up', mouth: 'smile', order: { narm: 20, farm: 19 }, ears: [-0.4, -0.1, 0, 0], tail: [-2.2, -9] },
      fx: (back, front) => { rope(back, HOOK, [12, -18]); flash(front, HOOK); return { back, front }; } },
    // taut: hauled off his feet, then one line length all the way: legs streaming behind, down through
    // the bottom of the arc, up the other side with both feet kicked out in front
    hang({ ms: 80, a: 35, len: 27, hip: [-3, 3.4], nfoot: [-6.2, 4.8, 3], ffoot: [-1.8, 6.8, 2], ears: [-0.7, -0.3, -0.5, -0.2], eye: 'wide', mouth: 'open', tail: [-6.2, 2], order: { tail: 8 }, vel: [4, 3] }),
    hang({ ms: 80, a: 13, len: 25, hip: [-2, 3.8], nfoot: [-5.4, 5.2, 2], ffoot: [-0.8, 6.8, 2], ears: [-1.05, -0.3, -0.5, -0.4], eye: 'open', mouth: 'open', tail: [-5.8, 1], order: { tail: 8 }, vel: [4.2, 1.2] }),
    hang({ ms: 80, a: -10, len: 25, hip: [0.4, 4.4], nfoot: [-0.4, 7, 2], ffoot: [4.6, 6, 1], ears: [-1.2, -0.3, -0.65, -0.35], eye: 'open', mouth: 'open', tail: [-5.4, 1], order: { tail: 8 }, vel: [4, 0.4] }),
    hang({ ms: 420, a: -33, len: 25, head: [-10, 19], chest: [-6, 5.4], hip: [2.4, 3.4], nfoot: [6, 5, 7], ffoot: [7.6, -1.4, 7], ears: [-1.4, -0.1, -0.92, -0.25], eye: 'happy', mouth: 'open', tail: [-4.4, 2], order: { tail: 8 }, vel: [2, -2] }),
  ],
};

// ---------------------------------------------------------------- prism form (10)
// Frames 1-3 play once: he gathers light, then bursts into colour. Frames 4-10 loop while the form
// holds: he flings a rainbow out of his paw, it sweeps round under him, he lands on it, hops off as
// it runs dry, and starts the next one.
// Shards: cut diamonds. h = glint, l = light side, d = dark side, o = shared dark line.
// Three sizes, big to small.
const SHARD = [
  ['..o..', '.oho.', '.ohdo', 'ohldo', 'ohldo', 'olldo', '.oldo', '.odo.', '..o..'],
  ['..o..', '.oho.', 'ohldo', 'olldo', '.odo.', '..o..'],
  ['.o.', 'oho', 'olo', 'odo', '.o.'],
];
const HUE = '1S4';
function shard(fx, x, y, size) {
  const rows = SHARD[size], [h, l, d] = HUE;
  const art = rows.map((r) => [...r].map((c) => ({ h, l, d }[c] || c)).join(''));
  fx.stamp(art, Math.round(x) - (rows[0].length >> 1), Math.round(y) - (rows.length >> 1));
}
// Where the shards are: [x, y, size]. They circle round him while he gathers and fly out with the
// burst. After that they pass over his head in an arch, left to right, three at a time and one place
// further each loop. The arch stays clear of his ears, his scarf and the paint.
const arch = (k) => [0, 1, 2].map((i) => {
  const t = i + k / 7, a = ((184 + t * 45) * Math.PI) / 180;
  return [Math.cos(a) * 30, -27 + Math.sin(a) * 34, t < 0.25 || t > 2.75 ? 2 : t < 0.55 || t > 2.45 ? 1 : 0];
});
const SHARDS = [
  [[-31, -15, 1], [-24, -37, 0], [1, -47, 1], [24, -35, 0]],
  [[-30, -25, 0], [-14, -45, 1], [14, -45, 0], [30, -25, 1]],
  [[-33, -31, 1], [-16, -52, 1], [16, -52, 1], [33, -31, 1]],
  ...[0, 1, 2, 3, 4, 5, 6].map(arch),
];
// Burst spike: a long kite, widest near its inner end, white hot in the middle with coloured edges.
function spike(fx, deg, cy, r0, r1, half, edge) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = Math.ceil(r1) + 2;
  for (let y = -R; y <= R && y + cy < 0; y++) for (let x = -R; x <= R; x++) {
    const u = x * c + y * s, v = Math.abs(-x * s + y * c), t = (u - r0) / (r1 - r0);
    if (t < 0 || t > 1) continue;
    const w = half * (t < 0.25 ? t / 0.25 : (1 - t) / 0.75) + 0.4;
    if (v < w) fx.px(x, y + cy, t > 0.7 ? edge[1] : v < w - 1 ? '1' : edge[0]);
  }
}
const EDGE = ['S5', '2A', '34', '45'];
// The painted rainbow: five one-pixel bands along a fixed path that leaves his raised paw, swings out
// and round, and runs level under his feet. FLOOR = the row his soles stand on. `from` and `to` say
// which part of the path holds paint (0 = at the paw, 1 = the far end).
const BANDS = ['S', 'A', '3', '4', '5'], FLOOR = -12;
function rainbow(fx, from, to, glint) {
  const y = FLOOR + 3, K = [[11, -29], [19, -31], [26, -28], [29, -21], [26, -13], [18, y], [8, y], [-4, y], [-18, y], [-32, y]], P = [];
  for (let i = 0; i < K.length - 1; i++) for (let k = 0; k < 12; k++) { // smooth curve through the points
    const [a, b, c, d] = [K[Math.max(0, i - 1)], K[i], K[i + 1], K[Math.min(K.length - 1, i + 2)]], t = k / 12;
    P.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t)));
  }
  const at = [0];
  for (let i = 1; i < P.length; i++) at.push(at[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = at[at.length - 1], s0 = from * L, s1 = to * L, dots = new Map(), has = (x, y) => dots.has(x + ',' + y);
  for (let py = -50; py < 0; py++) for (let px = -40; px <= 40; px++) {
    let best = 1e9, bi = 0;
    for (let i = 0; i < P.length; i++) { const d = (P[i][0] - px) ** 2 + (P[i][1] - py) ** 2; if (d < best) { best = d; bi = i; } }
    const s = at[bi], j = Math.min(P.length - 1, bi + 1), h = Math.max(0, j - 2), tx = P[j][0] - P[h][0], ty = P[j][1] - P[h][1], tl = Math.hypot(tx, ty) || 1;
    if (s < s0 || s > s1) continue;
    const e = Math.max(0, 2.5 - (s1 - s)), w = Math.min(2.5, 0.7 + (s - s0) * 0.16, Math.sqrt(6.3 - e * e)); // thin where it starts, round where it ends
    const side = ((px - P[bi][0]) * -ty + (py - P[bi][1]) * tx) / tl; // + = toward his feet
    if (Math.sqrt(best) > w + 0.01) continue;
    const band = Math.max(0, Math.min(4, Math.floor(2.5 - side))); // a colour never leaves its lane
    dots.set(px + ',' + py, [px, py, band === 1 && Math.abs(s / L - glint) < 0.03 ? '1' : BANDS[band], s - s0 > 6]);
  }
  const bump = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { // one or two pixels standing up from the edge
    if (has(x + dx, y + dy)) return false;
    let n = 1, open = 0;
    for (const k of [1, -1]) { let i = k; while (has(x + dy * i, y + dx * i) && !has(x + dy * i + dx, y + dx * i + dy)) { i += k; n++; } if (!has(x + dy * i, y + dx * i)) open++; }
    return n < 3 && open === 2;
  });
  const smooth = [...dots.values()].filter((d) => !d[3] || !bump(d));
  for (const [x, y, c] of smooth) fx.px(x, y, c);
}
const DROP = [['.44', '414', '44.'], ['33', '33']]; // round drops of paint
const drops = (fx, list) => list.forEach(([x, y, k]) => fx.stamp(DROP[k], x, y));
// what is painted in frames 4-10: [from, to, glint, drops flying off]
const PAINT = [
  [0, 0.26, 0.2, [[34, -18, 0], [33, -12, 1], [-14, -8, 1], [-25, -9, 0]]],
  [0, 0.52, 0.42, [[5, -10, 0], [0, -7, 1]]],
  [0, 0.8, 0.66, [[-20, -13, 0], [-26, -9, 1]]],
  [0.1, 1, 0.86, [[-38, -13, 0]]],
  [0.18, 1, 0.3, []],
  [0.34, 1, 0.55, [[27, -6, 1]]],
  [0.6, 1, 0.8, [[10, -7, 0], [17, -9, 1]]],
];
function prismFx(f) {
  return (back, front) => {
    if (f === 0) { front.spark(1, -8, 1, '1', '2'); }
    if (f === 1) { front.spark(1, -7, 2, '1', '2'); [180, 220, 270, 320, 360].forEach((d, k) => spike(back, d, -14, [29, 27, 30, 27, 29][k], 38, 1.2, EDGE[k & 3])); }
    if (f === 2) [0, 24, 156, 180, 212, 270, 328].forEach((d, k) => spike(back, d, -22, [24, 27, 27, 24, 21, 21, 21][k], [41, 41, 41, 41, 40, 43, 40][k], 2.2, EDGE[k & 3]));
    if (f > 2) { const [from, to, glint, d] = PAINT[f - 3]; rainbow(back, from, to, glint); drops(back, d); }
    for (const [x, y, size] of SHARDS[f]) shard(back, x, y, size);
    return { back, front };
  };
}
const gather = { spread: 1, nfoot: [-5, -4, 0], ffoot: [5, -4, 0], nelb: -2.4, felb: 2.4, order: { farm: 11 }, eye: 'closed', mouth: 'calm' };
const float = (y, p) => ({
  spread: 1, hip: [0.5, -6.2 + y], chest: [0.5, -9.6 + y], head: [0, y - 1], nfoot: [-2.6, -2.4 + y, 2], ffoot: [3, -3.4 + y, 1],
  nelb: 0.7, felb: -1.4, tail: [-7, -4.6 + y], ears: [-0.14, 0, 0.14, 0], eye: 'open', mouth: 'open', ...p, narm: [p.narm[0], p.narm[1] + y], farm: [p.farm[0], p.farm[1] + y],
});
const onIt = (p) => shift({ nfoot: [-4.4, -4, 0], ffoot: [4.4, -4, 0], tail: [-7.4, -4.4], eye: 'happy', mouth: 'smile', ...p }, 0, FLOOR);
const prismPose = [
  { ...gather, hip: [0.5, -5.6], chest: [0.5, -8.2], head: [0, 1], narm: [-1, -5.6], farm: [3, -5.6], tail: [-7.8, -4.8], eye: 'low', ears: [-0.6, -0.3, 0.6, 0.3] },
  { ...gather, hip: [0.5, -5.1], chest: [0.5, -7.6], head: [0, 2], narm: [-1, -4.8], farm: [3, -4.8], tail: [-8.2, -4.8], ears: [-0.9, -0.4, 0.9, 0.4] },
  float(-6, { narm: [-10.8, -13.4], nelb: 1.2, farm: [11.6, -13.4], eye: 'mad' }),
  // paw up, then swept down and out: the paint follows
  float(-14, { narm: [-11, -10], farm: [9.8, -15.4], look: [1, 0], ears: [-0.3, -0.1, 0.1, 0.02] }),
  float(-15, { narm: [-11, -11.4], farm: [12, -12.4], felb: 0, look: [1, 0], ears: [-0.24, 0, 0.06, 0] }),
  float(-16, { narm: [-11.4, -12.6], farm: [11.6, -8.6], felb: 1, look: [1, 1] }),
  onIt({ hip: [0.5, -5.1], chest: [0.5, -7.8], head: [0, 1], narm: [-9, -9.6], farm: [10, -8.6], ears: [-0.4, -0.2, 0.4, 0.2] }),
  onIt({ hip: [0.5, -5.9], chest: [0.5, -9], narm: [-7.4, -6.6], nelb: -2.4, farm: [8, -6.6], felb: 2.4, ears: [-0.18, -0.05, 0.18, 0.08] }),
  onIt({ hip: [0.5, -5.2], chest: [0.5, -7.9], head: [0, 1], narm: [-7.6, -6], nelb: -2.4, farm: [8, -6], felb: 2.4, eye: 'open', ears: [-0.4, -0.2, 0.3, 0.15] }),
  float(-16, { narm: [-11, -9.4], nelb: 0, farm: [11.4, -13.4], ears: [-0.4, -0.1, -0.1, 0], mouth: 'smile' }),
];
const PRISM_MS = [130, 200, 110, 110, 90, 90, 120, 180, 120, 100];
const prism = {
  name: 'prism', edge: 'o', title: 'Prism Form', power: 'prism', loop: true, loopFrom: 3, headJump: 9,
  frames: prismPose.map((pose, f) => ({
    ms: PRISM_MS[f], pose, ...(f < 2 ? { ground: true } : { form: 'prism' }), fx: prismFx(f),
    vel: f < 2 ? [2, 2] : f > 5 && f < 9 ? [2, 1.5] : [2, 4],
  })),
};

// ---------------------------------------------------------------- look up (2)
// Up on a stretched back, head tipped a pixel backward, both ears laid back by it.
const gaze = { ...bob({}, 0, -1), hip: [0.5, -6.4], chest: [0, -10.4], head: [-1, -1], narm: [-5.4, -6.4], farm: [5, -6.6], look: [0, -1], ears: [-0.8, -0.2, -0.42, -0.2] };
const lookup = {
  name: 'lookup', title: 'Look Up', loop: true, ground: true,
  frames: [
    { ms: 2200, pose: { ...gaze, eye: 'up' } },
    { ms: 220, pose: { ...gaze, eye: 'closed', ears: [-0.9, -0.28, -0.52, -0.28] } },
  ],
};

export default [starHook, prism, lookup];
