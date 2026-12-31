// Star Hook, Prism Form and Look Up.
import { bob } from '../lib.js';

// Straight one-pixel line, walked along its long axis so the steps stay even. paint(k, n) gives the colour.
function trace(fx, x0, y0, x1, y1, paint) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let k = 0; k <= n; k++) fx.px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, paint(k, n));
}

// ---------------------------------------------------------------- star hook (8)
const HOOK = [26, -46]; // where the star catches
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
// The line of light: light and mid pixels in turn, with a darker side so it also shows on a bright
// sky. Counted from the star, so the pattern holds still.
const rope = (fx, from, paw) => {
  trace(fx, from[0] + 1, from[1], paw[0] + 1, paw[1], (k) => (k & 1 ? '4' : '5'));
  trace(fx, from[0], from[1], paw[0], paw[1], (k) => (k & 1 ? '3' : '2'));
};
// Hanging: the line leaves the star at angle `a` (degrees from straight down, + = he is to its left).
// Upper (far) paw on the end of the line, lower (near) paw right under it. Everything else is given
// from the upper paw: shoulders pulled up beside his cheek, body and legs below, so he really hangs.
function hang({ a, len, chest = [-5.4, 5.2], hip, nfoot, ffoot, knees = [null, null], order = {}, tail, ms, vel, ...face }) {
  const r = (a * Math.PI) / 180, top = [Math.round(HOOK[0] - Math.sin(r) * len), Math.round(HOOK[1] + Math.cos(r) * len)];
  const T = ([x, y, ...t]) => [top[0] + x, top[1] + y, ...t], H = ([x, y, ...t]) => T([chest[0] + hip[0] + x, chest[1] + hip[1] + y, ...t]);
  return {
    ms, vel,
    pose: {
      spread: 0.3, chest: T(chest), hip: H([0, 0]), head: [top[0] - 9, top[1] + 19],
      farm: top, narm: T([-0.6, 3]), nelb: 0.6, felb: 0.6, nfoot: H(nfoot), ffoot: H(ffoot), nknee: knees[0], fknee: knees[1],
      tail: H(tail), order: { narm: 20, farm: 19, ...order }, ...face,
    },
    fx: (back, front) => { rope(back, HOOK, top); star(back, HOOK); return { back, front }; },
  };
}
// The catch: the star lights up with a pale rim, four long beams and four short darts.
const LIT = outlined(STAR, '2');
function flash(fx, [x, y]) {
  fx.stamp(LIT, x - 6, y - 6);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k = 8; k <= 16; k++) fx.px(x + dx * k, y + dy * k, k < 12 ? '1' : k < 15 ? '3' : '4');
  for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let k = 7; k <= 10; k++) fx.px(x + dx * k, y + dy * k, k < 8 ? '1' : k < 10 ? '3' : '4');
}
const starHook = {
  name: 'star', title: 'Star Hook', power: 'star', loop: false, headJump: 6.5,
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
    { ms: 130, ground: true, vel: [1, 0], pose: { spread: 0.4, hip: [3.6, -9.6], chest: [6.2, -13], head: [3, -1], nfoot: [-2.8, -5, 1], ffoot: [9.2, -5, 1],
      farm: [12, -18], narm: [11.4, -15], nelb: 0, look: [0, -1], eye: 'up', mouth: 'smile', order: { narm: 20, farm: 19 }, ears: [-0.4, -0.1, 0, 0], tail: [-2.2, -9] },
      fx: (back, front) => { rope(back, HOOK, [12, -18]); flash(front, HOOK); return { back, front }; } },
    // taut: hauled off his feet, then the swing: legs back, under, kicked forward
    hang({ ms: 90, a: 26, len: 28, hip: [-2.6, 3.7], nfoot: [-4.8, 4.8, 2], ffoot: [-0.2, 5.8, 2], ears: [-0.7, -0.3, -0.5, -0.2], eye: 'wide', mouth: 'open', tail: [-5.6, 0.4], vel: [3.4, -1] }),
    hang({ ms: 100, a: 13, len: 26, hip: [-3, 3.2], nfoot: [-7.4, 2.8, 3], ffoot: [-3.6, 5.8, 2], ears: [-1, -0.3, -0.8, -0.3], eye: 'open', mouth: 'open', tail: [-5.6, -0.2], order: { tail: 8 }, vel: [4.2, 1.6] }),
    hang({ ms: 100, a: 0, len: 24, hip: [-0.8, 4.2], nfoot: [-3.6, 6, 2], ffoot: [3.2, 6, 1], ears: [-1.1, -0.3, -0.9, -0.3], eye: 'open', mouth: 'open', tail: [-5.4, 0.8], vel: [4, 1] }),
    hang({ ms: 420, a: -13, len: 23, hip: [1.6, 4], nfoot: [5.6, 4.6, 7], ffoot: [7.4, 0.6, 7], ears: [-0.8, -0.3, -0.5, -0.2], eye: 'happy', mouth: 'open', tail: [-4.4, 1], vel: [2, -2] }),
  ],
};

// ---------------------------------------------------------------- prism form (10)
// Shards: cut diamonds, one hue each. h = glint, l = light side, d = dark side, o = shared dark line.
// Three sizes: near, beside him, far.
const SHARD = [
  ['..o..', '.oho.', '.ohdo', 'ohldo', 'ohldo', 'olldo', '.oldo', '.odo.', '..o..'],
  ['..o..', '.oho.', 'ohldo', 'olldo', '.odo.', '..o..'],
  ['.o.', 'oho', 'olo', 'odo', '.o.'],
];
const HUES = ['1Ss', '1Aa', '12A', '134', '1u4', '15s'];
function shard(back, front, i, x, y, depth) {
  const rows = SHARD[depth > 0.6 ? 0 : depth > -0.45 ? 1 : 2], [h, l, d] = HUES[i];
  const art = rows.map((r) => [...r].map((c) => ({ h, l, d }[c] || c)).join(''));
  (depth > 0 ? front : back).stamp(art, Math.round(x) - (rows[0].length >> 1), Math.round(y) - (rows.length >> 1));
}
// Orbit angle in degrees at each frame. The shards whirl while he gathers and settle to an even
// drift once he floats; the ten steps add up to exactly one turn, so the loop closes on itself.
// The angles are chosen so a passing shard crosses the middle of his belly, never his legs or face.
const TURN = [0, 60, 120, 174, 213, 233, 253, 273, 293, 313];
const RAD = [24, 22, 22, 24, 25, 25, 25, 25, 25, 23];
const RISE = [4.6, 5, 7, 7.6, 7, 7, 7, 7, 7, 6]; // half height of the ellipse
const TILT = [0, 0, 0.06, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.05]; // right side up
const MID = [-11, -13, -18.4, -22, -22, -22, -22, -21, -20, -17]; // height of its centre
const LIFT = [0, 1, -3, -6, -8, -8, -8, -7, -6, -4];
const RAYS = ['S', 'A', '3', '4', '5', 's'];
// A thin ray in one hue, white hot at the root.
function ray(fx, deg, cy, r0, r1, hue) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  trace(fx, Math.round(c * r0), Math.round(cy + s * r0), Math.round(c * r1), Math.round(cy + s * r1), (k, n) => (k < n * 0.3 ? '1' : hue));
}
// Burst spike: a wedge that tapers to a point, white hot in the middle with coloured edges.
function spike(fx, deg, cy, r0, r1, half, edge) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = Math.ceil(r1) + 2;
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
    const u = x * c + y * s, v = Math.abs(-x * s + y * c);
    if (u < r0 || u > r1) continue;
    const w = half * (1 - (u - r0) / (r1 - r0)) + 0.35;
    if (v < w) fx.px(x, y + cy, u > r0 + (r1 - r0) * 0.72 ? edge[1] : v < w - 1 ? '1' : edge[0]);
  }
}
const EDGE = ['S5', '2A', '34', '45'];
function prismFx(f) {
  return (back, front) => {
    const cy = -10 + LIFT[f], R = RAD[f];
    if (f === 0) { front.spark(1, -8, 1, '1', '2'); }
    if (f === 1) { front.spark(1, -7, 2, '1', '2'); for (let k = 0; k < 6; k++) ray(back, 187.5 + k * 33, cy - 2, k & 1 ? 21 : 23, k & 1 ? 28 : 33, RAYS[k]); }
    if (f === 2) for (let k = 0; k < 12; k++) spike(back, k * 30 + 15, cy - 5, 4, [29, 38, 32, 32, 38, 29][k % 6], k % 3 === 1 ? 2.1 : 1.5, EDGE[k & 3]);
    if (f > 2) for (let k = 0; k < 12; k++) if (f < 9 || !(k & 1)) ray(back, k * 30 + f * 6, cy - 5, [25, 28, 28, 28, 28, 29, 31][f - 3], k & 1 ? 34 : 40, RAYS[k % 6]);
    for (let i = 0; i < 6; i++) {
      const a = ((TURN[f] + i * 60) * Math.PI) / 180;
      shard(back, front, i, Math.cos(a) * R, MID[f] + Math.sin(a) * RISE[f] - Math.cos(a) * R * TILT[f], Math.sin(a));
    }
    return { back, front };
  };
}
const gather = { spread: 1, nfoot: [-5, -4, 0], ffoot: [5, -4, 0], nelb: -2.4, felb: 2.4, order: { farm: 11 }, eye: 'closed', mouth: 'calm' };
const float = (y, k) => ({
  spread: 1, hip: [0.5, -6.2 + y], chest: [0.5, -9.6 + y], head: [0, y - 1], nfoot: [-2.6, Math.min(-7.2, -2.4 + y), 2], ffoot: [3, -3.4 + y, 1],
  narm: [-11.6, -11.4 + y + k], farm: [10.6, -14.4 + y + k], nelb: 1.4, felb: -1.4, tail: [-7, -4.6 + y], ears: [-0.14, 0, 0.14, 0], eye: 'open', mouth: 'smile',
});
const prism = {
  name: 'prism', edge: false, title: 'Prism Form', power: 'prism', loop: true, headJump: 6.5,
  frames: [
    { ms: 130, ground: true, pose: { ...gather, hip: [0.5, -5.6], chest: [0.5, -8.2], head: [0, 1], narm: [-1, -5.6], farm: [3, -5.6], tail: [-7.8, -4.8], eye: 'low', ears: [-0.6, -0.3, 0.6, 0.3] } },
    { ms: 200, ground: true, pose: { ...gather, hip: [0.5, -5.1], chest: [0.5, -7.6], head: [0, 2], narm: [-1, -4.8], farm: [3, -4.8], tail: [-8.2, -4.8], ears: [-0.9, -0.4, 0.9, 0.4] } },
    { ms: 110, form: 'prism', pose: { ...float(LIFT[2], 0), eye: 'mad', mouth: 'open' } },
    { ms: 100, form: 'prism', pose: float(LIFT[3], 0) },
    ...[4, 5, 6, 7, 8].map((f) => ({ ms: 120, form: 'prism', pose: float(LIFT[f], f === 5 || f === 6 ? 1 : 0) })),
    { ms: 110, form: 'prism', pose: float(LIFT[9], 1) },
  ].map((fr, f) => ({ ...fr, vel: f < 2 ? [2, 2] : [2, f < 5 ? 5 : 3], fx: prismFx(f) })),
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
