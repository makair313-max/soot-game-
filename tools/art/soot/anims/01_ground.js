// Idle and run: the two animations everything else is measured against.
import { breathe } from '../lib.js';

// Standing: hands loose at his sides, weight on both feet, ready to go.
export const STAND = { narm: [-8.8, -10], farm: [8.6, -8.4], tail: [-9, -5.4], ears: [-0.24, -0.06, 0.2, 0.4] };
const S = STAND, up = breathe(S, -1), ear = (p, ears) => ({ ...p, ears });
// Scratching behind his ear: the near paw comes up, the head tilts into it, the ear flops over it.
const scratch = (paw, elbow, head, ears, face) => ({ ...S, head, narm: paw, nelb: elbow, npaw: 'open', ears, face, order: { narm: 14 } });
const idle = {
  name: 'idle', title: 'Idle', loop: true, ground: true, scarfover: 1,
  frames: [
    { ms: 620, pose: S },
    { ms: 520, pose: breathe(S, 1) },
    { ms: 110, pose: { ...S, face: 'blink' } },
    { ms: 120, pose: { ...S, face: 'sniff' } },
    { ms: 150, pose: ear({ ...S, face: 'normal' }, [-0.24, -0.06, 0.75, 0.7]) },
    { ms: 130, pose: ear({ ...S, face: 'sniff' }, [-0.24, -0.06, 0.05, 0.1]) },
    { ms: 160, pose: scratch([-10.5, -20], [-11.5, -14], [0, 0], [-0.5, -0.4, 0.3, 0.5], 'bright') },
    { ms: 95, pose: scratch([-8.5, -25], [-13, -18], [0, 1], [-0.75, -1.1, 0.35, 0.5], 'relieved') },
    { ms: 95, pose: scratch([-10, -23], [-13.5, -17], [0, 1], [-0.95, -1.1, 0.4, 0.5], 'relieved') },
    { ms: 150, pose: scratch([-10.5, -17], [-10.5, -13], [0, 0], [-0.4, -0.3, 0.2, 0.4], 'bright') },
  ],
};

// The gallop of a real rabbit. Both hind feet land ahead of the front ones with the back bent like a
// bow (1, 2), kick off together (3), he stretches out long in the air (4 to 6), catches himself on the
// front paws with his rump high (7, 8), and folds up again while the hind legs swing through (9, 10).
export const RUN = 150, MS = 42; // px per second; every planted foot slides back at exactly this speed
const G = RUN * MS / 1000;
const Q = { view: 'side', neck: 1, spread: 0.25, stand: 0, hipR: 3.8, chestR: 3.7, face: 'normal' };
const tailAt = ([hx, hy], [cx, cy], lift = 1.5) => { const d = Math.hypot(hx - cx, hy - cy) || 1; return [hx + ((hx - cx) / d) * 5, hy + ((hy - cy) / d) * 4 - lift]; };
const gait = (hip, chest, arch, head, legs, arms, ears, more = {}) => ({
  ...Q, hip, chest, arch, head, nfoot: legs[0], ffoot: legs[1], nknee: legs[2], fknee: legs[3], nthigh: legs[4], fthigh: legs[4] - 0.4,
  narm: arms[0], farm: arms[1], npaw: arms[2], fpaw: arms[2], nelb: arms[3], felb: arms[3], ears: [ears, -0.12, ears + 0.32, -0.12], tail: tailAt(hip, chest), ...more,
});
const LAND = 4.2, HAND = 9.4; // where the near hind foot and the near front paw touch down
const run = {
  name: 'run', title: 'Run', loop: true, ms: MS, speed: RUN,
  frames: [
    { ground: true, vel: [2.5, 1.6], pose: gait([-5, -10], [2, -12.4], 4.4, [11, 4], [[LAND, -4, 0], [LAND + 4.4, -4, 0], [1, -10.4], [4.6, -10], 3.8], [[-3, -4.6], [1, -4.8], 'back', 0.4], -0.95) },
    { ground: true, vel: [2.5, 0.6], pose: gait([-5, -9.6], [3, -13.4], 2.6, [12, 3], [[LAND - G, -4, 0], [LAND + 4.4 - G, -4, 0], [0.4, -8.4], [4, -8.2], 3.8], [[4.4, -5.6], [8, -6.6], 'fist', 1.4], -1.08) },
    { ground: true, vel: [2.5, -0.6], pose: gait([-5.6, -11.2], [4.8, -16], 0.6, [13, 1], [[LAND - 2 * G, -7, 1], [LAND + 4 - 2 * G, -7, 1], 1.2, 1.2, 3.4], [[14, -7.6], [17.6, -9.4], 'reach', 1.2], -1.3) },
    { vel: [2.5, -0.6], pose: gait([-6.8, -14], [5.6, -17.2], -0.2, [13, 0], [[-17, -10.4, 3], [-14.6, -12.6, 3], 0.6, 0.5, 2.8], [[19, -8.6], [22, -11], 'reach', 1], -1.45, { hipR: 3.4 }) },
    { vel: [2.5, 1.6], pose: gait([-7, -15.6], [6, -16.2], -0.3, [14, 1], [[-18.6, -14.6, 4], [-16.8, -17, 4], -0.4, -0.4, 2.8], [[20.6, -7], [23.4, -9.6], 'reach', 0.6], -1.5, { hipR: 3.4 }) },
    { vel: [2.5, 3.2], pose: gait([-6.2, -16], [5.8, -14], 0.4, [14, 3], [[-16, -14, 3], [-12.6, -14.2, 3], 0.8, 0.8, 3], [[16.4, -4.6], [20, -6.4], 'reach', -0.6], -1.3, { hipR: 3.5 }) },
    { ground: true, vel: [2.5, 4.4], pose: gait([-5, -16.2], [5, -12], 1.4, [13, 5], [[-11, -11.6, 2], [-6.8, -11.2, 1], 2.6, 2.6, 3.4], [[HAND, -3], [HAND + 4.4, -3], 'flat', 0], -1.1) },
    { ground: true, vel: [2.5, 4.4], pose: gait([-4.6, -15.4], [4, -11.2], 2.6, [13, 6], [[-6.4, -9, 1], [-1.6, -8.8, 0], 3.4, 3.4, 3.6], [[HAND - G, -3], [HAND + 4.4 - G, -3], 'flat', 0], -0.95) },
    { ground: true, vel: [2.5, 3], pose: gait([-5, -13.2], [3, -11.6], 4, [12, 5], [[-0.6, -7.6, 0], [4, -7.8, 7], 4, 4, 3.8], [[HAND - 2 * G, -4], [HAND + 4.4 - 2 * G, -3], 'flat', 0], -0.88) },
    { vel: [2.5, 2.2], pose: gait([-5.4, -11.6], [2, -12.6], 4.8, [11, 4], [[4.4, -5.6, 7], [8.4, -6, 7], [1.6, -11.6], [5.4, -11.4], 3.8], [[-5, -5.4], [-1.4, -5.8], 'back', 0.6], -0.88) },
  ],
};
export default [idle, run];
