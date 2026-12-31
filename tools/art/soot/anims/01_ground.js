// Idle, walk and run.
import { bob } from '../lib.js';

// ---------------------------------------------------------------- idle (10)
const S = { tail: [-7.5, -4.5], order: { tail: 13 } }; // standing, with the tail whole and round
const up = bob(S, 0, -1), down = bob(S, 0, 1);
// Washing his face: the near arm comes up in front of the scarf and the paw wipes his cheek, with a
// dark edge all round, or it would melt into the face.
const dab = (x, y, ...rows) => rows.flatMap((r, j) => [...r].flatMap((ch, i) => (ch === '.' ? [] : [[x + i, y + j, ch]])));
const raise = dab(-10, -13, 'KRRK', 'RRMMK', 'RMMMK', '.MMMK');
const wipe = dab(-9, -16, '..KKK', '.KRRRK', 'KRRRMMK', 'RRMMMK', 'RMMKK', 'RMMK', 'MMMK', '.K', '.K');
const idle = {
  name: 'idle', title: 'Idle', loop: true, ground: true, scarfover: 1,
  frames: [
    { ms: 620, pose: S },
    { ms: 460, pose: { ...up, ears: [-0.2, -0.05, 0.2, 0.08] } },
    { ms: 420, pose: S },
    { ms: 90, pose: { ...S, eye: 'low', mouth: 'twitch' } },
    { ms: 110, pose: { ...S, eye: 'closed', mouth: 'calm' } },
    { ms: 240, pose: { ...S, mouth: 'twitch', ears: [-0.18, -0.05, 0.62, 0.5] } },
    { ms: 180, pose: { ...S, mouth: 'calm', ears: [-0.18, -0.05, 0.1, -0.2] } },
    { ms: 150, pose: { ...down, head: [-1, 1], eye: 'half', narm: [-9.4, -11.4], nelb: 0.6, order: { narm: 30, tail: 13 }, ears: [-0.6, -0.3, 0.1, 0.05] }, touch: raise },
    { ms: 150, pose: { ...down, head: [-1, 1], eye: 'happy', narm: [-9, -13.4], nelb: 1, order: { narm: 30, tail: 13 }, ears: [-0.85, -0.4, 0.05, 0.05] }, touch: wipe },
    { ms: 260, pose: { ...down, eye: 'happy', mouth: 'smile', narm: [-6.4, -7.6], nelb: -0.8, ears: [-0.3, -0.1, 0.14, 0.08] } },
  ],
};

// ---------------------------------------------------------------- run (10)
// Five phases per stride: strike, squash, push off, fly, reach. The second half swaps legs and arms.
const RUN = 128, MS = 50; // ground speed in px per second, frame time
const phase = [
  // y = body height change, plant = front leg, swing = back leg, a / b = paws
  { y: 0, plant: [4.4, -4, 0], swing: [-7.4, -7, 3], a: [-5.4, -8], b: [6, -9.6] },
  { y: 1, plant: [-2, -4, 0], swing: [-4.4, -6.4, 2], a: [-4.4, -6.6], b: [4.6, -7.4] },
  { y: 0, plant: [-7.4, -5, 1], swing: [3.4, -6, 0], a: [0.6, -6], b: [0, -6.6] },
  { y: -2, plant: [-7.6, -5.6, 2], swing: [6.2, -5.6, 7], a: [6, -8.6], b: [-4.4, -8.4] },
  { y: -1, plant: [-7.8, -6.6, 2], swing: [6.4, -5, 7], a: [6.6, -9.6], b: [-5.4, -9] },
];
const runFrames = [];
for (let half = 0; half < 2; half++) phase.forEach((q, i) => {
  const near = half ? q.swing : q.plant, far = half ? q.plant : q.swing;
  const arms = half ? [q.b, q.a] : [q.a, q.b], y = q.y, lift = (v) => [v[0], v[1] + y];
  const rump = -7.5 + Math.max(y, -1);
  runFrames.push({
    pose: {
      spread: 0.3, hip: [0, -7.6 + y], chest: [1.8, -9.8 + y], head: [3, y],
      nfoot: near, ffoot: far, nknee: null, fknee: null,
      narm: lift(arms[0]), farm: lift([arms[1][0] + 1, arms[1][1]]), nelb: -1.2, felb: -1.2,
      tail: [-6.5, rump], order: { tail: 13 }, // whole and round on his rump, over arm and thigh
      ears: [-1.2 - (i === 1 ? 0.12 : 0), -0.1, -0.5 - (i === 1 ? 0.12 : 0), -0.25], // well apart, so both show in the silhouette
    },
    touch: [[-5, Math.floor(rump) - 2, 'K']], // closes the gap between tail and back
    ground: i < 3,
  });
});
const run = { name: 'run', title: 'Run', loop: true, ms: MS, vel: [RUN / 60, 0], speed: RUN, frames: runFrames };

export default [idle, run];
