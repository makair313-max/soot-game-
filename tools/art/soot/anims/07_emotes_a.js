// Feelings, part one: happy, curious, scared, sad and crying, acted with the whole body.
import { STAND as S } from './01_ground.js';

const emote = (name, title, frames, more = {}) => ({ name, title, group: 'emote', loop: true, loopFrom: 2, ground: true, scarfover: 1, frames, ...more });
// His far fist takes the light too when he holds it up in front of his face or scarf.
const FIST = [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [1, 3]];
const lit = (pose) => ({ pose, touch: FIST.map(([i, j]) => [Math.round(pose.farm[0] - 2) + i, Math.round(pose.farm[1] - 2) + j, 'N']) });

// ---- happy: he cannot keep still, bouncing from one side to the other with his arms in the air ----
// d = the side he leans to: -1 back, 1 toward his front
const TOES = { nfoot: [-6.4, -7, 1], ffoot: [2.8, -7, 1], nknee: [-3.6, -8.8], fknee: [3.4, -8.8] };
const down = (d) => ({ ...S, face: 'happy', hip: [d * 0.5, -7], chest: [d, -11.4], head: [d, 2], nknee: [-3 + d * 0.5, -5.2], fknee: [3 + d * 0.5, -5.2], nthigh: 2.4, fthigh: 2.4,
  narm: [-12 + d, -13.4], nelb: [-9, -8.6], farm: [12 + d, -13.4], felb: [9, -8.6], tail: [-10.4, -4.6], ears: [-0.5, -0.3, 0.45, 0.4] });
const rise = (d) => ({ ...S, ...TOES, face: 'happy', hip: [0, -11], chest: [d * 0.5, -15.8], head: [d, -2],
  narm: [-13.5, -19 + d], nelb: [-10.5, -13], farm: [13.5, -19 - d], felb: [10.5, -13], tail: [-9.6, -8.4], ears: [-0.35, -0.3, 0.3, 0.3] });
const hop = (d) => ({ ...S, face: 'happy', hip: [d, -12.8], chest: [d * 1.5, -17.6], head: [d * 2, -3],
  ...(d < 0 ? { nfoot: [-6, -9, 1], nknee: [-4.4, -10.6], ffoot: [7.4, -7.4, 7], fknee: [3.2, -10] } : { nfoot: [-8, -9.4, 3], nknee: [-2.2, -9.6], ffoot: [2.4, -9, 1], fknee: [4.2, -10.6] }),
  narm: [-15 + d, -25 + d * 1.5], nelb: [-13 + d, -19.5 + d], npaw: 'open', farm: [14 + d, -24 - d * 2.5], felb: [11.4 + d, -18 - d], fpaw: 'open', tail: [-9 + d, -12.4], ears: [-0.12, 0.06, 0.12, 0.05] });
const happy = emote('happy', 'Happy', [
  { ms: 110, vel: [1, 0], pose: { ...down(0), face: 'bright', narm: [-10.4, -8.6], nelb: -1.4, farm: [10.2, -8], felb: 1.4 } },
  { ms: 70, vel: [1.8, -1.5], pose: rise(0) },
  { ms: 150, vel: [1.8, 0], ground: false, pose: hop(-1) },
  { ms: 100, vel: [1.8, 1], pose: down(-1) },
  { ms: 70, vel: [1.8, -1.5], pose: rise(1) },
  { ms: 150, vel: [1.8, 0], ground: false, pose: hop(1) },
  { ms: 100, vel: [1.8, 1], pose: down(1) },
  { ms: 70, vel: [1.8, -1.5], pose: rise(-1) },
]);

// ---- curious: what is that? He bends closer with a paw on his chin, one ear up, one ear flopped,
// has a good look, blinks, and cocks his head the other way. d, y = how far his head leans in and down ----
const LOOK = { brow: 'one', eye: 'big', mouth: 'small' };
const lean = (d, y, ears, face = 'curious') => ({ ...S, stand: 1, face, hip: [0, -8.8], chest: [2.2 + d * 0.5, -13 + y], head: [4 + d, 1 + y], nfoot: [-7.4, -7, 1], ffoot: [4.5, -4, 0], nknee: [-3.8, -6.4], fknee: [2.9, -5.2],
  narm: [-6 + d * 0.3, -7.6], nelb: [-6.4 + d * 0.4, -11], npaw: 'back', farm: [8 + d, -14 + y], felb: [12.4 + d, -9.4 + y], order: { farm: 30 }, tail: [-11.4, -6.4], ears });
const curious = emote('curious', 'Curious', [
  { ms: 130, pose: { ...S, face: 'curious', head: [1, 0], chest: [0.6, -13], ears: [-0.2, -0.05, 0.3, 0.5] } },
  { ms: 90, pose: { ...lean(-2, -1, [-0.5, -0.8, 0.2, 0.1]), farm: [10.4, -10.4], felb: 1.8, nfoot: [-4.5, -4, 0], nknee: 0 } },
  { ms: 420, ...lit(lean(0, 0, [-0.75, -1.8, 0.2, 0.05])) },
  { ms: 120, ...lit(lean(1, 0, [-0.75, -1.8, 0.35, 0.2], { ...LOOK, sniff: 1 })) },
  { ms: 560, ...lit(lean(2, 1, [-0.85, -1.9, 0.1, 0])) },
  { ms: 110, ...lit(lean(0, 0, [-0.5, -0.8, 0.5, 0.8], { ...LOOK, brow: 'mid', eye: 'lid' })) },
  { ms: 480, ...lit(lean(-2, 0, [-0.15, 0.05, 0.7, 1.7])) },
  { ms: 110, ...lit(lean(-1, 0, [-0.4, -0.6, 0.5, 0.9], { ...LOOK, sniff: 1 })) },
], { vel: [0.8, 0] });

// ---- scared: a start, a step back, then he makes himself small, knees knocking, paws at his mouth ----
// d = the one-pixel shiver, knees = 0 together or 1 apart, y = how deep he ducks
const cower = (d, knees, y = 0) => ({ ...S, stand: 1, face: 'scared', hip: [-1.6, -8.4], chest: [-2.2 + d, -12 + y], head: [-3 + d, 2 + y], nfoot: [-7.4, -4, 0], ffoot: [4.5, -4, 0], nknee: [-3.7 - knees * 0.6, -6.2], fknee: [1.2 + knees * 0.6, -6.2],
  narm: [-6 + d, -11.8 + y], nelb: [-9 + d, -8.4 + y], farm: [2.6 + d, -11.8 + y], felb: [6 + d, -8.4 + y], order: { narm: 30, farm: 29 }, tail: [-11, -5.6], ears: [-1.62, -0.5, 1.4, 0.6] });
const scared = emote('scared', 'Scared', [
  { ms: 110, pose: { ...S, face: 'shocked', hip: [-0.5, -9.4], chest: [-0.6, -14.4], head: [-1, -1], nfoot: [-5.4, -4, 0], ffoot: [4.5, -4, 0], narm: [-13, -16], nelb: [-9.6, -11.4], npaw: 'open', farm: [12.6, -16], felb: [9.6, -11.4], fpaw: 'open', ears: [-0.15, 0.05, 0.1, -0.1], tail: [-9.4, -6.6] } },
  { ms: 80, ...lit({ ...cower(0, 1), ears: [-0.9, -0.3, 0.8, 0.4] }) },
  { ms: 60, ...lit(cower(0, 0)) },
  { ms: 60, ...lit(cower(1, 1)) },
  { ms: 60, ...lit(cower(0, 0)) },
  { ms: 60, ...lit(cower(1, 1)) },
  { ms: 60, ...lit(cower(0, 0, 1)) },
  { ms: 60, ...lit(cower(1, 1, 1)) },
]);

// ---- sad: everything hangs, a long sigh, and one foot scuffs the ground ----
const droop = (y, foot, knee) => ({ ...S, face: 'sad', hip: [-0.4, -7.8], chest: [0.4, -11.6 + y], head: [1, 3 + y], ffoot: foot, fknee: knee, nknee: [-3.6, -5.4],
  narm: [-7.8, -5.8 + y], nelb: -0.8, npaw: 'back', farm: [9.2, -6.4 + y], felb: 1.2, tail: [-11.2, -4.8], ears: [-1.75, -1.1, 1.4, 1.4] });
const DUST = ['.23.', '2334', '3345'], DUST2 = ['.3.', '344'];
const puff = (rows, x) => (back) => { back.stamp(rows, x, -rows.length); return { back }; };
const sad = emote('sad', 'Sad', [
  { ms: 160, pose: { ...S, face: 'sad', chest: [0, -12.4], head: [0, 1], ears: [-0.7, -0.5, 0.6, 0.8] } },
  { ms: 200, pose: droop(-1, [4.5, -4, 0], 0) },
  { ms: 620, pose: droop(0, [4.5, -4, 0], 0) },
  { ms: 420, pose: droop(-1, [4.5, -4, 0], 0) },
  { ms: 180, pose: droop(0, [1.6, -7, 1], [3.2, -5.4]) },
  { ms: 110, pose: droop(0, [5.2, -7, 1], [3.2, -5.2]) },
  { ms: 260, pose: droop(0, [8, -4, 0], [3.2, -5.2]), fx: puff(DUST, 15) },
  { ms: 160, pose: droop(0, [5.2, -7, 1], [3.2, -5.2]), fx: puff(DUST2, 16) },
], { vel: [0.5, 0] });

// ---- crying: fists at his eyes, shoulders heaving, tears everywhere ----
// y = head and chest up or down, sh = shoulders and elbows, rub = how far the fists press in
const sob = (y, sh, rub, lift = 0) => ({ ...S, face: 'crying', hip: [0, -7.8], chest: [0, -12.2 + Math.max(-1, y)], head: [0, 1 + y],
  narm: [-9 + rub, -19.6 + y + lift], nelb: [-13, -10.4 + sh], farm: [9 - rub, -19.6 + y - lift], felb: [13, -10.4 + sh], order: { narm: 30, farm: 29 }, tail: [-9.4, -4.4], ears: [-1.8, -1.1, 1.5, 1.4] });
// tears fly off to both sides, tail first, fall and splash on the ground
const FLY = ['.uUu', '.uuu', 'uuu.', 'u...'], FALL = ['.u.', '.u.', 'Uuu', 'uuu'], SPLASH = ['..U..', 'u...u', '.uUu.'];
const ARC = [[15, -19, FLY], [18, -20, FLY], [21, -17, FALL], [22, -11, FALL], [22, -5, FALL], [21, -3, SPLASH]];
const flying = (n) => (back, front) => {
  for (const [k, left] of [[n, false], [n + 3, true]]) { const [x, y, rows] = ARC[k % 6]; front.stamp(rows, left ? -x - rows[0].length + 1 : x, y, left); }
  return { back, front };
};
const crying = emote('crying', 'Crying', [
  { ms: 160, pose: { ...S, face: 'sad', chest: [0, -12.2], head: [0, 1], narm: [-10.8, -14], nelb: [-9.6, -9.4], farm: [10.8, -14], felb: [9.6, -9.4], ears: [-1, -0.6, 0.9, 0.8] } },
  { ms: 110, ...lit({ ...sob(0, 0, 0), narm: [-10.4, -17], farm: [10.4, -17] }) },
  { ms: 90, ...lit(sob(0, -1, 0)), fx: flying(0) },
  { ms: 90, ...lit(sob(-1, -2, 0)), fx: flying(1) },
  { ms: 130, ...lit(sob(-2, -3, 0)), fx: flying(2) },
  { ms: 150, ...lit(sob(1, 1, 1)), fx: flying(3) },
  { ms: 110, ...lit(sob(1, 0, 1, 1)), fx: flying(4) },
  { ms: 110, ...lit(sob(1, 0, 1, -1)), fx: flying(5) },
]);

export default [happy, curious, scared, sad, crying];
