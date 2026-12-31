// Jump, double jump, fall, climb and swim.
import { spin, core } from '../lib.js';

// ---------------------------------------------------------------- jump (4)
// The scarf streams back as well as down, clear of the round tail, and the near arm stays below it,
// so it reads as one ribbon. The dark touches close the gap between tail and back.
const jump = {
  name: 'jump', title: 'Jump', loop: false, scarfover: 1,
  frames: [
    // launch: one long line from the pushing toes to the raised paw, near knee already on its way
    { ms: 60, vel: [2.2, -2.4], pose: {
      spread: 0.6, hip: [0.6, -13.2], chest: [1.6, -17.6], head: [1, -6],
      nfoot: [2.6, -6.4, 1], nknee: 2, ffoot: [-2.6, -5.4, 2], fknee: 0.4,
      narm: [-3.4, -12], nelb: -1.6, farm: [9.8, -22.2], felb: -1,
      tail: [-5.5, -9.5], order: { tail: 13 }, ears: [-1.35, -0.4, -0.45, -0.5], eye: 'up', mouth: 'open', look: [0, -1],
    } },
    // rising: near knee snaps up, front paw stays high, far leg trails
    { ms: 80, vel: [2.2, -2], pose: {
      spread: 0.6, hip: [0.6, -12.8], chest: [1.6, -17], head: [1, -6],
      nfoot: [5.4, -8.2, 1], nknee: 4.4, ffoot: [-2.8, -6, 2], fknee: 1,
      narm: [-5.6, -12.6], nelb: -1.4, farm: [9.7, -21.6], felb: -1,
      tail: [-6.5, -8.5], order: { tail: 13 }, ears: [-1.45, -0.4, -0.55, -0.5], eye: 'up', mouth: 'open', look: [0, -1],
    }, touch: [[-4, -10, 'K'], [-3, -10, 'K'], [-4, -9, 'K'], [-3, -9, 'K']] },
    // still rising: both knees pulled up, near arm opening below the scarf
    { ms: 90, vel: [2.4, -0.6], pose: {
      spread: 0.6, hip: [0.6, -12.2], chest: [1.2, -15.8], head: [1, -6],
      nfoot: [2, -7.4, 1], nknee: 4, ffoot: [6.6, -9, 1], fknee: 3.6,
      narm: [-8, -12.4], nelb: 0, farm: [9.9, -20], felb: -0.6,
      tail: [-6.5, -8.5], order: { tail: 13 }, ears: [-1.15, -0.3, -0.35, -0.4], eye: 'open', mouth: 'open', look: [0, -1],
    }, touch: [[-4, -10, 'K'], [-4, -9, 'K']] },
    // hang: weightless, everything floats apart
    { ms: 120, vel: [2.2, 1.4], pose: {
      spread: 0.8, hip: [0.8, -11.8], chest: [1, -14.8], head: [1, -6],
      nfoot: [-1.8, -6.6, 1], nknee: 2, ffoot: [6.6, -7.6, 1], fknee: 1.6,
      narm: [-9.8, -11.8], nelb: 0.8, farm: [10.6, -19], felb: -0.6,
      tail: [-6.5, -7.5], order: { tail: 13 }, ears: [-0.6, 0.1, 0.25, 0.15], eye: 'open', mouth: 'open',
    } },
  ],
};

// ---------------------------------------------------------------- double jump (6)
// Tight tuck: knees at the chest, heels at his bottom, paws holding the shins. Rolled forward
// around the middle of the ball.
const TUCK = {
  spread: 0.4, belly: 0, hip: [-0.2, -12], chest: [0.4, -15], head: [0, -6],
  nfoot: [4.4, -9.4, 1], nknee: 3, ffoot: [5.2, -9.8, 1], fknee: 3,
  narm: [4.8, -12.6], nelb: -1.4, farm: [5.6, -13.2], felb: -1,
  tail: [-6.5, -10.5], order: { tail: 13 }, ears: [-0.7, -0.2, -0.3, -0.2], eye: 'open', mouth: 'open',
};
function roll(k, extra = {}) {
  const p = spin({ ...TUCK, ...extra }, k, 0.5, -19);
  return { ...p, tail: p.tail.map((v) => Math.floor(v) + 0.5) }; // half pixels keep the tail the same round ball
}
// Turned 4 x 5 eyes break up, so the face is redrawn on the way round: two clean round eyes lit
// from above and, on the diagonals, a compact nose and mouth. eyes = top left corners,
// snout = rows with their top left corner.
const ROUND = ['.AA.', 'AWKA', 'AKKA', '.aa.'];
function turnFace(pose, eyes, snout) {
  const { x, y, rows } = core(pose), out = [];
  const stamp = (art, X, Y) => art.forEach((r, j) => [...r].forEach((ch, i) => ch !== '.' && out.push([X + i, Y + j, ch])));
  rows.forEach((r, j) => [...r].forEach((ch, i) => {
    const eye = 'AaWK'.includes(ch) && eyes.some(([ex, ey]) => Math.hypot(x + i - ex - 1.5, y + j - ey - 1.5) < 3.2);
    if (eye || (snout && 'Pmt'.includes(ch))) out.push([x + i, y + j, 'D']);
  }));
  for (const e of eyes) stamp(ROUND, ...e);
  if (snout) stamp(...snout);
  return { pose, touch: out };
}
// The puff of air he kicks off from: a flat ring that opens and stays behind as he rises.
const PUFF = [
  (b) => {
    b.ring(2, -1.4, 7, '4', { ry: 2.4, from: Math.PI, to: Math.PI * 2 });
    b.ring(2, -1.4, 7, '2', { ry: 2.4, from: 0, to: Math.PI });
    b.ring(2, -1.4, 7, '1', { ry: 2.4, from: 0.6, to: Math.PI - 0.6 });
  },
  (b) => {
    b.ring(0.5, 3, 11, '4', { ry: 3, from: Math.PI * 1.08, to: Math.PI * 1.92 });
    b.ring(0.5, 3, 11, '3', { ry: 3, from: -0.08, to: Math.PI + 0.08 });
    b.ring(0.5, 3, 11, '1', { ry: 3, from: Math.PI * 0.2, to: Math.PI * 0.8 });
    b.spark(-14, 1, 2, '1', '3'); b.spark(15, 1, 2, '1', '3');
  },
  (b) => {
    b.ring(0.5, 7, 14, '3', { ry: 3.4, from: 0.3, to: Math.PI * 0.36 });
    b.ring(0.5, 7, 14, '3', { ry: 3.4, from: Math.PI * 0.64, to: Math.PI - 0.3 });
    b.spark(-17, 4, 1, '2', '4'); b.spark(18, 4, 1, '2', '4');
  },
];
const puff = (i) => (back) => { PUFF[i](back); return { back }; };
// The scarf and ears have only 3 physics steps per frame, so here vel is the wind that swings the
// scarf round the back of the roll, and the ear targets run ahead of the turn, so that at every
// step both ears trail a little behind his head, as they do when he runs, and settle upright.
const doublejump = {
  name: 'doublejump', title: 'Double Jump', loop: false, ms: 50, headJump: 9, scarfover: 1,
  frames: [
    // stamps on the air with both feet, then snaps into the ball
    { vel: [7.7, 2.6], fx: puff(0), pose: roll(0, {
      spread: 0.6, belly: 1, hip: [0.4, -12], chest: [0.8, -15.8],
      nfoot: [-1.8, -7, 1], nknee: 2, ffoot: [5, -8, 1], fknee: 3,
      narm: [-6.6, -13.6], nelb: -1, farm: [9, -14], tail: [-6.5, -8.5], order: { tail: 13 }, ears: [-0.6, -0.2, 0, -0.2],
    }) },
    { vel: [6, 8], ...turnFace(roll(2, { ears: [1.5, 0, 1.7, 0.2] }), [[5, -23], [5, -17]]), fx: puff(1) },
    { vel: [-3.8, -6], ...turnFace(roll(3, { ears: [-0.5, 1, 0.3, 0.5] }), [[4, -19], [0, -15]], [['tm.', 'mPP', '.P.'], 1, -18]), fx: puff(2) },
    { vel: [4.8, 10], ...turnFace(roll(5, { ears: [2.1, 1, 2.1, 0.9] }), [[-8, -19], [-4, -15]], [['.mt', 'PPm', '.P.'], -3, -19]) },
    { vel: [9.2, 10], ...turnFace(roll(6, { ears: [0.7, 0.9, 1.2, 0.6] }), [[-7, -24], [-7, -18]]) },
    { ms: 110, vel: [9.9, 5.8], pose: spin({
      spread: 0.8, hip: [0.4, -11.8], chest: [1, -14.8], head: [1, -6],
      nfoot: [-4.4, -8.4, 1], nknee: 1.4, ffoot: [6, -9, 7], fknee: 2,
      narm: [-9.6, -17.6], nelb: 0.6, farm: [10.8, -18.4], felb: -0.6,
      tail: [-6.5, -8.5], order: { tail: 13 }, ears: [-0.3, 0, 0.3, 0], eye: 'open', mouth: 'open',
    }, 8) },
  ],
};

// ---------------------------------------------------------------- fall (4)
// Arms and ears are pushed up by the air and flutter; the legs pedal slowly in small circles.
const pedal = (a, cx) => [cx + Math.cos(a) * 1.2, -6 + Math.sin(a) * 1.7, 1];
const wave = (x, a) => [x + Math.cos(a) * 7.1 * Math.sign(x), -13.4 - Math.sin(a) * 7.1];
// Eyes look down, but nose and mouth stay put so the tongue does not run into the scarf.
const chin = [[-22, 'P'], [-21, 'm'], [-20, 't'], [-19, 'M']].flatMap(([y, c]) => [[1, y, c], [2, y, c]]);
const fall = {
  name: 'fall', title: 'Fall', loop: true, ms: 80, vel: [0, 4],
  frames: [0, 1, 2, 3].map((i) => {
    const a = (i * Math.PI) / 2 + 0.5, up = [0, 1, 0, -1][i], side = [1, 0, -1, 0][i];
    return { pose: {
      spread: 0.9, hip: [0.4, -10.2], chest: [0.8, -13.4], head: [1, -5],
      nfoot: pedal(a, -3.8), ffoot: pedal(a + Math.PI, 5), nknee: 1.6, fknee: 1.8,
      narm: wave(-3.6, 0.6 + up * 0.16), farm: wave(4.9, 0.72 - side * 0.18), nelb: 0.8, felb: -0.8,
      tail: [-6.5, -9.5], order: { tail: 13 }, ears: [-0.14 - up * 0.25, 0.1 - side * 0.3, 0.34 - up * 0.25, -0.1 - side * 0.3],
      eye: 'open', mouth: 'open', look: [0, 1],
    }, touch: chin };
  }),
};

// ---------------------------------------------------------------- climb (6)
// One hand and the opposite foot hold the vine while the others reach up. Whatever holds the vine
// travels down exactly 3 pixels per frame, the same as the leaves, so nothing slides (48 px/s).
const HAND = [[6.1, -20, -1.4], [6.1, -17, -1.6], [6.1, -14, -1], [3.6, -12.6, -1.6], [2.8, -13.8, -2], [4.6, -19, -2]]; // x, y, elbow: hold 3, let go, swing, reach
const FOOT = [[3.6, -9.9, 0, 3.4], [3.6, -6.9, 0, 2.6], [3.6, -3.9, 0, 1], [0, -3.9, 1, 0.4], [-3, -5.4, 2, 1], [0.4, -10, 1, 4]]; // x, y, turn, knee: hold 3, push off, swing up 2
const LEAF = ['....JJ.', '..JJGGJ', '.JGGHGJ', 'JGGHHJ.', 'JGHHJ..', '.JJJ...'];
function vine(back, i) {
  for (let y = -39; y <= 4; y++) {
    const t = (((y - i * 3) % 9) + 9) % 9; // the twist in the stalk scrolls down with his grip
    back.px(6, y, t === 0 ? 'J' : 'G'); back.px(7, y, t === 1 ? 'J' : 'H'); back.px(8, y, 'J');
  }
  for (const y of [-41, -23, -5]) if (y + i * 3 > -40 && y + i * 3 < 0) back.stamp(LEAF, 9, y + i * 3);
  return { scene: back };
}
const climb = {
  name: 'climb', title: 'Climb', loop: true, ms: 62, vel: [0, -0.8],
  frames: [0, 1, 2, 3, 4, 5].map((i) => {
    const j = (i + 3) % 6, y = [0, -1, 0][i % 3];
    return { fx: (back, front, scene) => vine(scene, i), pose: {
      spread: 0.08, belly: 0, hip: [-1.4, -11.3 + y], chest: [0.2, -15.6 + y], head: [-4, -4 + y],
      narm: HAND[i].slice(0, 2), farm: HAND[j].slice(0, 2), nelb: HAND[i][2], felb: HAND[j][2], nfoot: FOOT[j].slice(0, 3), ffoot: FOOT[i].slice(0, 3), nknee: FOOT[j][3], fknee: FOOT[i][3], order: { narm: 14, tail: 13 }, // arm above the body, under the scarf ring
      tail: [-6.5, -9.5 + y], ears: [-0.6 - y * 0.12, -0.25 + y * 0.2, -0.2 - y * 0.12, -0.25 + y * 0.2], eye: 'up', look: [0, -1],
    } };
  }),
};

// ---------------------------------------------------------------- swim (8)
// Breaststroke with a frog kick: glide, catch, pull, draw in, tuck, kick, whip, snap together.
// dx / dy = surge and rise of the body; a, b = near and far paw (x, y, elbow); h, c = hip and chest;
// n, f = near and far foot (x, y, turn, knee).
const swimKeys = [
  { ms: 130, dx: 1, dy: 0, h: [-1.8, -10.4], c: [2.4, -12], a: [8.8, -11.6, 0], b: [10, -13, 0], n: [-9.6, -7, 3, 0], f: [-10, -9.4, 4, 0], ear: 0 },
  { ms: 80, dx: 1, dy: 0, h: [-1.8, -10.4], c: [2.4, -12], a: [7.8, -9, 0.8], b: [9.2, -10.4, 0.8], n: [-9.4, -6.6, 3, 0], f: [-10, -9, 4, 0], ear: 0.1 },
  { ms: 80, dx: 0, dy: -1, h: [-1.8, -10.4], c: [2, -12], a: [5.8, -7.4, 1], b: [8.8, -9.2, 1], n: [-9, -6, 3, 0.4], f: [-10, -8.6, 4, 0.2], ear: 0.25 },
  { ms: 80, dx: 0, dy: -1, h: [-2, -10], c: [2, -12], a: [-1.8, -6.6, 1], b: [3, -5.8, 0], n: [-7.8, -5.6, 3, 1.8], f: [-9, -7.8, 3, 1.4], ear: 0.3 },
  { ms: 80, dx: 0, dy: 0, h: [-2, -10], c: [2, -12], a: [4.6, -7.6, -2.8], b: [7, -8.8, -2.4], n: [-4.8, -5.4, 3, 4.6], f: [-7, -7.2, 3, 3.6], ear: 0.2 },
  { ms: 70, dx: 0, dy: 0, h: [-1.8, -10.2], c: [2.2, -12], a: [7.2, -10, -1], b: [8.8, -11, -1], n: [-7.6, -4.6, 3, 2], f: [-9.6, -9, 4, 1.4], ear: 0 },
  { ms: 70, dx: 0, dy: 0, h: [-1.8, -10.4], c: [2.4, -12], a: [8.6, -11.2, 0], b: [10, -12.6, 0], n: [-9, -5.6, 3, 0.4], f: [-10, -9.4, 4, 0.2], ear: -0.15 },
  { ms: 80, dx: 1, dy: 0, h: [-1.8, -10.4], c: [2.4, -12], a: [8.8, -11.6, 0], b: [10, -13, 0], n: [-9.6, -6.6, 3, 0], f: [-10, -9.2, 4, 0], ear: -0.15 },
];
const BUBBLE = [['13', '34'], ['.33.', '31.4', '3..4', '.44.'], ['.333.', '31..4', '3...4', '3...4', '.444.']];
// Bubbles: size, frame they appear, frames they live, start, drift per frame.
const BUBBLES = [[1, 3, 6, 11, -18, -0.8, -3], [0, 4, 5, 15, -13, -0.8, -3], [1, 7, 3, -19, -4, -2, 0.4], [0, 6, 4, -15, 1, -1.8, 0]];
const swim = {
  name: 'swim', title: 'Swim', loop: true, vel: [1.2, 0],
  frames: swimKeys.map((q, i) => {
    const m = ([x, y]) => [x + q.dx, y + q.dy], foot = (v) => [...m(v), v[2]];
    return { ms: q.ms, fx: (back) => {
      for (const [s, at, life, x, y, vx, vy] of BUBBLES) { const t = (i - at + 8) % 8; if (t < life) back.stamp(BUBBLE[s], x + vx * t, y + vy * t); }
      return { back };
    }, pose: {
      spread: 0.3, hip: m(q.h), chest: m(q.c), head: [q.dx, -3 + q.dy],
      narm: m(q.a), nelb: q.a[2], farm: m(q.b), felb: q.b[2], nfoot: foot(q.n), ffoot: foot(q.f), nknee: q.n[3], fknee: q.f[3],
      tail: m([-6.5, -10.5]), order: { tail: 13 }, ears: [-1.25 + q.ear, -0.3, -0.6 + q.ear, -0.35], eye: 'open', mouth: i === 3 || i === 4 ? 'open' : 'smile',
    } };
  }),
};

export default [jump, doublejump, fall, climb, swim];
