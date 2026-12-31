// Double jump, fall, swim, kick and hurt.
import { spin } from '../lib.js';
import { STAND } from './01_ground.js';

// Tapered crescent: a disc with a larger circle cut out of it, so both edges are clean curves that meet in a point.
// Radius r around (cx, cy), thickest (w) in the direction mid, half to either side of it (degrees, 0 = right).
// The outer edge is hottest, the inner edge darkest.
function crescent(fx, cx, cy, r, mid, half, w, tones) {
  const m = (mid * Math.PI) / 180, ux = Math.cos(m), uy = Math.sin(m), cosH = Math.cos((half * Math.PI) / 180);
  const cuts = [...tones].map((_, i) => {
    const t = (w * (i + 1)) / tones.length, c = (r * r - (r - t) ** 2) / (2 * (r * cosH - r + t));
    return (x, y) => Math.hypot(x - cx - ux * c, y - cy - uy * c) >= r - t - c;
  });
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const px = x + 0.5, py = y + 0.5;
    if (Math.hypot(px - cx, py - cy) > r || (px - cx) * ux + (py - cy) * uy < r * cosH) continue;
    const k = cuts.findIndex((f) => f(px, py));
    if (k >= 0) fx.px(x, y, tones[k]);
  }
}

// ---- double jump: a somersault out of the rising jump ----
// The tight ball: chin on his knees, one arm round his shins.
const BALL = {
  view: 'side', neck: 1, spread: 0.25, stand: 0, hipR: 4, chestR: 3.8, face: 'yell',
  hip: [-3, -14.5], chest: [-5.5, -22], arch: 3, head: [2, -7],
  nfoot: [2, -9.5, 0], ffoot: [5, -10.5, 0], nknee: [7, -17], fknee: [10, -18], nthigh: 3.8, fthigh: 3.2,
  narm: [8, -15], nelb: [0, -18.5], farm: [10, -14], felb: [8, -18], tail: [-8, -11],
};
const roll = (k, ears) => spin({ ...BALL, ears }, k, 0.5, -23);
// The ring of air he stamps on: it opens, sinks away under him and breaks up into two little puffs.
const CLOUD = ['..112.', '.11223', '112233', '.2334.'], WISP = ['.12', '223', '33.'];
const AIR = [
  (b) => { b.ring(0, -0.6, 10, '3', { ry: 2.6 }); b.ring(0, -0.6, 10, '1', { ry: 2.6, from: 0.25, to: Math.PI - 0.25 }); },
  (b) => { for (const f of [0, 1]) { b.stamp(CLOUD, f ? 13 : -18, 0, f); b.stamp(['.33333', '444...'], f ? 4 : -9, 5, !f); b.stamp(['444...', '..4444'], f ? 4 : -9, -1, f); } },
  (b) => { for (const f of [0, 1]) { b.stamp(WISP, f ? 18 : -21, 3, f); b.stamp(['.44', '44.'], f ? 8 : -11, 7, !f); } },
];
const air = (i) => (back) => { AIR[i](back); return { back }; };
// Three physics steps per frame are too few for ears and scarf to follow the roll by themselves. So the ear
// targets run ahead of the turn, and vel is the wind that swings the scarf round the outside of the ball.
const doublejump = {
  name: 'doublejump', title: 'Double Jump', loop: false, ms: 50, headJump: 16, scarfover: 1,
  frames: [
    // stamps on the air with both feet
    { vel: [5.7, 0.6], fx: air(0), pose: { stand: 1, hip: [0, -14], chest: [1, -19], head: [2, -6], nfoot: [-4.5, -7, 1], ffoot: [4, -7, 1], nknee: [-3, -11], fknee: [7, -11], nthigh: 2.6, fthigh: 2.6, narm: [-11, -16], farm: [13, -17], tail: [-9, -11], ears: [-0.6, -0.37, -0.18, -0.36], face: 'yell' } },
    { vel: [-10, 4.9], fx: air(1), pose: roll(2, [0.65, -1.36, 1.23, -1.02]) },
    { vel: [-10, -10], fx: air(2), pose: roll(4, [0.4, 0.57, 0.7, 0.46]) },
    { vel: [7.7, -9.9], pose: roll(6, [0.83, 1.89, 1.19, 1.48]) },
    // lets go of his shins and opens up, still leaning back
    { vel: [7.7, -5.6], pose: spin({ stand: 0, spread: 0.7, hipR: 3.6, chestR: 3.7, hip: [-0.5, -15.5], chest: [0, -21.5], arch: 0.6, head: [1, -8], nfoot: [-1, -7, 1], ffoot: [9, -11, 0], nknee: [2, -13], fknee: [8.5, -17], nthigh: 2.8, fthigh: 2.6, narm: [-13.5, -28], nelb: 1, farm: [15, -25], felb: 2, tail: [-7, -13], ears: [1.01, 1.12, 1.35, 1.59], face: { brow: 'up', eye: 'up', mouth: 'joy' } }, 7, 0.5, -23) },
    // arms and legs wide, as at the top of a jump
    { ms: 110, vel: [7, -10], pose: spin({ stand: 1, hip: [0.5, -18], chest: [0.5, -23], head: [1, -10], nfoot: [-4, -9, 0], ffoot: [7, -11, 7], nknee: 0.8, fknee: 1.6, narm: [-13, -26], nelb: 1.5, farm: [14.5, -27], felb: 2, tail: [-8.5, -16], ears: [-0.57, 0.06, -0.03, 0.38], face: 'normal' }, 8) },
  ],
};

// ---- fall: arms paddling for balance, feet feeling for the ground ----
const NERVY = { brow: 'worry', eye: 'open', mouth: 'joy' }; // brave grin, worried brows
const fall = {
  name: 'fall', title: 'Fall', loop: true, ms: 80, vel: [0.9, 4], scarfover: 1,
  frames: [0, 1, 2, 3].map((i) => {
    const s = [0, 1, 0, -1][i], c = [1, 0, -1, 0][i]; // one quarter of a circle per frame
    return { pose: {
      stand: 1, hip: [0, -16], chest: [0.5 + s * 0.7, -21], head: [s, -8], tail: [-9.4, -12.4], face: NERVY,
      narm: [-15.5 - c * 3, -21.6 + s * 3], nelb: [-10.5, -19.4], npaw: 'open', farm: [16 - c * 2.5, -23 - s * 3.6], felb: [11, -18], fpaw: 'open',
      nfoot: [-4.5 - c * 2, -5 + s * 1.6, 1], ffoot: [6 + c * 2, -6 - s * 1.6, c > 0 ? 7 : 0], nknee: 1.4, fknee: 2, nthigh: 2.4, fthigh: 2.4,
      ears: [-0.16 + s * 0.12, c * 0.3, 0.16 + s * 0.12, -c * 0.3],
    } };
  }),
};

// ---- swim: both hind feet kick together like a frog's, the front paws paddle in turn ----
const STROKE = [
  { ms: 120, hip: [-7, -17.2], chest: [4.4, -19], arch: 0, head: [12, -2], n: [-19.6, -11.8, 3], f: [-19.8, -17.6, 4], knees: [[-13, -15.8], [-13, -18.2]], thigh: 3, ear: 0 }, // gliding
  { ms: 90, hip: [-7, -16.6], chest: [4, -19], arch: 0.8, head: [12, -2], n: [-16, -10, 3], f: [-17.6, -14, 3], knees: [[-9, -12], [-10, -14]], thigh: 3.2, ear: 0.08 }, // draws his legs in
  { ms: 80, hip: [-6, -16.4], chest: [4, -19], arch: 1.8, head: [12, -3], n: [-10, -7.4, 3], f: [-13, -10, 3], knees: [[-2, -11.4], [-3, -13]], thigh: 3.7, ear: 0.16 },
  { ms: 110, hip: [-5.4, -16.6], chest: [4, -19.4], arch: 2.8, head: [12, -3], n: [-5.6, -6.6, 2], f: [-9, -8, 2], knees: [[2.4, -12], [2, -14]], thigh: 4, ear: 0.24 }, // folded up like a spring
  { ms: 50, hip: [-6.4, -17], chest: [4.6, -19.2], arch: 1, head: [13, -2], n: [-16, -9.6, 2], f: [-19.6, -14.6, 3], knees: [[-10, -12], [-11, -15]], thigh: 3.4, ear: 0.1 }, // KICK: the soles push the water back
  { ms: 60, hip: [-7, -17.4], chest: [5, -19], arch: -0.2, head: [14, -2], n: [-20, -10.6, 3], f: [-19.4, -21, 4], knees: [[-13, -16], [-13, -18.4]], thigh: 3, ear: -0.1 }, // shoots forward, legs wide
  { ms: 110, hip: [-7, -17.4], chest: [5, -19], arch: -0.2, head: [14, -2], n: [-20.6, -12.4, 3], f: [-20.6, -18.6, 4], knees: [[-13, -16], [-13, -18.4]], thigh: 3, ear: -0.1 }, // legs snap together
  { ms: 110, hip: [-7, -17.2], chest: [4.6, -19], arch: 0, head: [13, -2], n: [-20.4, -12.2, 3], f: [-20.4, -18, 4], knees: [[-13, -16], [-13, -18.2]], thigh: 3, ear: -0.04 },
];
const PADDLE = [ // one paw's circle: reaches out, pulls down and back under him, comes forward again below his chin
  [19.6, -10, 'reach', 13, -12], [17.6, -7.6, 'back', 12, -11], [12.6, -5.6, 'back', 9.6, -11], [6.6, -7, 'back', 7, -12],
  [4, -9, 'back', 5, -12], [6, -11, 'fist', 4, -13], [15, -10.6, 'fist', 9, -11], [20, -12.4, 'reach', 13, -13]];
// Holding his breath: one round cheek puffed out over the scarf.
const CHEEK = ['.NNNN.', 'NNRNNN', 'NNNNNN', 'DNNNND', '.DDDD.'];
const cheek = ([x, y]) => CHEEK.flatMap((r, j) => [...r].flatMap((ch, i) => (ch === '.' ? [] : [[x - 4 + i, y - 18 + j, ch]])));
const BUBBLE = [['13', '34'], ['.33.', '31.4', '3..4', '.44.']];
// Bubbles: size, frame they appear in, frames they live, start, drift per frame. Two come from his mouth, the others from the kick.
const BUBBLES = [[1, 5, 6, 26, -22, -0.2, -4.4], [0, 7, 6, 26, -21, 0.2, -4], [1, 6, 4, -33, -16, -2, -1.2], [0, 6, 4, -32, -24, -2, -1.4], [0, 7, 3, -32, -7, -2, -0.6]];
const water = (i) => (back) => {
  for (const [s, at, life, x, y, vx, vy] of BUBBLES) { const t = (i - at + 8) % 8; if (t < life) back.stamp(BUBBLE[s], x + vx * t, y + vy * t); }
  if (i === 5) back.ring(-22, -15, 11, '2', { ry: 9, from: Math.PI * 0.78, to: Math.PI * 1.22 }); // the push of the kick
  return { back };
};
const swim = {
  name: 'swim', title: 'Swim', loop: true, vel: [1.5, 1.2],
  frames: STROKE.map((q, i) => {
    const a = PADDLE[i], b = PADDLE[(i + 4) % 8];
    return { ms: q.ms, fx: water(i), touch: cheek(q.head), pose: {
      view: 'side', neck: 1, spread: 0.3, stand: 0, hipR: 3.7, chestR: 3.8, face: { brow: 'up', eye: 'open', mouth: i === 4 || i === 5 ? 'small' : 'chew' },
      hip: q.hip, chest: q.chest, arch: q.arch, head: q.head, nfoot: q.n, ffoot: q.f, nknee: q.knees[0], fknee: q.knees[1], nthigh: q.thigh, fthigh: q.thigh - 0.6,
      narm: a.slice(0, 2), npaw: a[2], nelb: a.slice(3), farm: [b[0] + 1, b[1]], fpaw: b[2], felb: b.slice(3),
      tail: [q.hip[0] - 5, q.hip[1] - 2.4], ears: [-1.4 + q.ear, -0.1 - q.ear, -1.05 + q.ear, -0.2 - q.ear],
    } };
  }),
};

// ---- kick: down on his front paws, then both hind feet at once ----
// The blow: a crisp arc thrown forward off both soles, two streaks behind them, shards flying off; then only the last shards.
const burst = (b, late) => {
  if (!late) {
    crescent(b, 13.6, -16.5, 18, 0, 50, 4.4, '1123');
    b.stamp(['..4332', '433221'], 9, -27); b.stamp(['433221', '..4332'], 9, -7);
  }
  const d = late ? 4 : 0;
  b.stamp(late ? ['.122', '3...'] : ['112233', '33....'], 35 + d, -17); // straight ahead
  b.stamp(late ? ['.12', '3..'] : ['..12', '112.', '3...'], 32 + d, -27 - d / 2);
  b.stamp(late ? ['3..', '.12'] : ['3...', '112.', '..12'], 32 + d, -9 + d / 2);
};
const FIERCE = { brow: 'set', eye: 'firm', mouth: 'joy' };
const PROPPED = { stand: 0, hipR: 3.6, chestR: 3.7, order: { narm: 14 }, narm: [-13, -3], nelb: -1, npaw: 'flat', farm: [-3, -3], felb: 0, fpaw: 'flat' };
const kick = {
  name: 'kick', title: 'Kick', loop: false, ground: true, scarfover: 1, headJump: 8,
  frames: [
    // ducks and reaches for the ground behind him
    { ms: 50, pose: { stand: 1, hip: [-2, -7], chest: [-2.5, -11.5], head: [-3, 1], nknee: [-2, -7.5], fknee: [6, -8], nthigh: 2.6, fthigh: 2.6, narm: [-15.5, -6], nelb: [-11, -9], npaw: 'back', farm: [11, -14], felb: 2, tail: [-9.5, -4.6], order: { tail: 13 }, ears: [-0.8, -0.2, -0.4, -0.2], face: 'determined' } },
    // on both paws, knees at his chest: the spring is loaded
    { ms: 60, pose: { ...PROPPED, spread: 0.4, hip: [0, -10], chest: [-6, -13], head: [-9, -1], nfoot: [9, -9, 7], ffoot: [11, -13, 7], nknee: [6, -16], fknee: [8, -19], nthigh: 3.2, fthigh: 2.8, tail: [-1, -5], ears: [-1, -0.3, -0.6, -0.3], face: 'effort' } },
    // both barrels
    { ms: 120, vel: [2, 0], pose: { ...PROPPED, spread: 0.7, hip: [6, -14.5], chest: [-6, -13.5], head: [-10, -2], nfoot: [20, -10, 6], ffoot: [19.6, -20, 6], nthigh: 2.8, fthigh: 2.6, nknee: [13, -13], fknee: [13, -18], tail: [5, -9], ears: [-1.2, -0.2, -0.8, -0.2], face: FIERCE },
      fx: (back) => { burst(back, 0); return { back }; } },
    // pulls the feet back in
    { ms: 60, pose: { ...PROPPED, spread: 0.4, hip: [1.6, -10.4], chest: [-6, -12.5], head: [-9, -1], nfoot: [13, -6, 7], ffoot: [14.4, -11, 7], nthigh: 3, fthigh: 2.7, nknee: [8.6, -13], fknee: [10, -16.6], tail: [-0.4, -5.4], ears: [0, 0.2, 0.4, 0.3], face: FIERCE },
      fx: (back) => { burst(back, 1); return { back }; } },
    // lands on both feet and pushes himself up
    { ms: 70, vel: [1.4, 0.6], pose: { stand: 1, hip: [-0.5, -7], chest: [-2, -11.5], head: [-3, 1], nknee: [-2, -7.5], fknee: [6, -7.5], nthigh: 2.6, fthigh: 2.6, narm: [-11.6, -10], farm: [11, -12], felb: 2, tail: [-10, -4.6], ears: [0.2, 0.3, 0.6, 0.4], face: 'normal' } },
    { ms: 90, vel: [1, 0.4], pose: { ...STAND, face: 'normal' } },
  ],
};

// ---- hurt: knocked back by a blow from the front ----
const FLUNG = { stand: 1, nthigh: 2.6, fthigh: 2.6, face: 'pain' };
const hurt = {
  name: 'hurt', title: 'Hurt', loop: false, scarfover: 1,
  frames: [
    // the blow lands: hips go back, arm and legs stay behind
    { ms: 80, vel: [3, 2], pose: { ...FLUNG, hip: [-5, -13], chest: [-3.4, -17.4], head: [-2, -3], nfoot: [1, -4, 7], ffoot: [9, -8.4, 7], nknee: [-3, -8.6], fknee: [3.4, -13.4], narm: [-16.4, -17], npaw: 'back', nelb: [-10, -16], farm: [14, -23], tail: [-10.8, -10.8], ears: [0.6, 0.3, 1, 0.4] } },
    // thrown off his feet, everything wide open, ears whipped forward
    { ms: 110, vel: [1, 4], pose: { ...FLUNG, hip: [-1, -15], chest: [-4, -19.5], head: [-5, -6], nfoot: [6, -8, 7], ffoot: [11, -15, 7], nknee: [2.6, -13], fknee: [6.4, -18], narm: [-18, -16], npaw: 'open', nelb: [-11, -17], farm: [12, -31], fpaw: 'open', felb: 2, tail: [-8, -11.5], ears: [0.7, 0.3, 1.35, 0.5] } },
    // coming down again, one leg already reaching for the ground
    { ms: 140, vel: [1, 3], pose: { ...FLUNG, hip: [-2, -14], chest: [-4, -18.5], head: [-5, -5], nfoot: [-5, -5, 1], ffoot: [9, -9, 7], nknee: 0, fknee: 2, nthigh: 2.4, narm: [-19, -18], npaw: 'open', nelb: [-12, -16.4], farm: [12, -24], fpaw: 'open', felb: -1, tail: [-9.5, -11.5], ears: [0.3, 0.3, 0.7, 0.4] } },
  ],
};
export default [doublejump, fall, swim, kick, hurt];
