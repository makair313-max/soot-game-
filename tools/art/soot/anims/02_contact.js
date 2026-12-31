// Everything where he pushes against a surface: walk, land, crouch, wall slide, quick turn, look up,
// and the two bridges between standing like a boy and galloping like a rabbit.
import { bob } from '../lib.js';
import { STAND } from './01_ground.js';

// ---------------------------------------------------------------- dust
// Round puffs lit from the top left. Three sizes: a puff shrinks as it drifts away.
const PUFF = [
  ['.12.', '1223', '2334', '.44.'],
  ['..44.', '.4124', '41234', '.444.'],
  ['...44..', '.441124', '4112234', '4122344', '.44444.'],
];
// A skid throws up one low cloud that swells and then breaks apart.
const PLUME = [
  ['..444.....', '.41124.44.', '4112234124', '4222332234', '.44333334.'],
  ['.......444....', '..444.41124...', '.41124112234..', '4112223222344.', '41222332234124', '42223323332234', '.4333433343334'],
];
// list: [size, left, top] per puff
const dust = (list) => (back, front) => {
  for (const [s, x, y] of list) front.stamp(PUFF[s], x, y);
  return { back, front };
};
// k: which cloud, x: its left edge
const plume = (k, x) => (back, front) => { back.stamp(PLUME[k], x, -PLUME[k].length); return { back, front }; };

// ---------------------------------------------------------------- walk (8)
// Heel down, weight on it, legs passing, up on the toes; then the same with legs and arms swapped.
// The planted foot moves back exactly 5 whole pixels per frame.
const STEP = 5, WMS = 80, WALK = (STEP * 1000) / WMS;
const stride = [
  // y = how high he rides, plant = foot on the ground, swing = foot in the air
  { y: 0, plant: [7, -3, 7], swing: [-8, -7, 1], ears: 0 },
  { y: 1, plant: [2, -4, 0], swing: [-6.6, -7.6, 2], ears: 0.1 },
  { y: 0, plant: [-3, -4, 0], swing: [-1.4, -7, 1], ears: 0.02 },
  { y: -1, plant: [-8, -4, 0], swing: [5.6, -6.2, 0], ears: -0.1 },
];
// Where the knees are: always close under the hips, so the shorts hang like shorts. [near, far]
const KNEES = [[-1.4, 1.4], [-1.6, 1.6], [-2.4, 2.8], [-3, 3.2], [-3, 3.2], [-2.6, 2.8], [-1.6, 1.8], [-1.4, 1.4]];
// Fists swing against the legs: far back, down past the hip, up in front of the chest, and back again. [paw x, y, elbow x, y]
const NEAR = [[-12.4, -11.4, -8.6, -13], [-12, -11.6, -8, -12.8], [-10, -11.4, -7.4, -12.8], [-4, -10.6, -6.6, -11], [0.6, -11.6, -6, -10.2], [-0.6, -11.2, -6.2, -10.4], [-6.4, -11, -7, -11.6], [-10.8, -11.6, -7.8, -12.8]];
const FAR = [[12.4, -13.4, 8, -10.6], [12, -12.6, 8, -10.8], [10.4, -10.4, 7.6, -11.4], [8.6, -9.4, 7.4, -12], [7.2, -9, 7.6, -12.4], [7.6, -9, 7.6, -12.2], [9.4, -9.8, 7.6, -11.6], [11.4, -11.8, 8, -11]];
const walk = {
  name: 'walk', title: 'Walk', loop: true, ground: true, ms: WMS, vel: [0.9, 0], speed: WALK, scarfover: 1,
  frames: KNEES.map(([nk, fk], i) => {
    const q = stride[i % 4], y = q.y, hy = -9 + y * 0.8, n = NEAR[i], f = FAR[i];
    const [near, far] = i < 4 ? [q.plant, q.swing] : [q.swing, q.plant];
    return {
      pose: {
        ...STAND, stand: 1, spread: 0.7, hip: [0, hy], chest: [1, -13.6 + y], head: [1, y],
        nfoot: near, ffoot: [far[0] + 1.4, ...far.slice(1)], nknee: [nk, hy + 3], fknee: [fk, hy + 3],
        narm: [n[0], n[1] + y], farm: [f[0], f[1] + y], nelb: [n[2], n[3] + y], felb: [f[2], f[3] + y],
        tail: [-8.8, -6.2 + y], ears: [-0.3 - q.ears, -0.1 - q.ears, 0.14 + q.ears, 0.3 + q.ears],
      },
    };
  }),
};

// ---------------------------------------------------------------- land (3)
// Both feet slam down, knees out, arms out; he bounces up a little too far and settles.
const land = {
  name: 'land', title: 'Land', loop: false, ground: true, scarfover: 1, vel: [0, 0], headJump: 7,
  frames: [
    { ms: 80, vel: [2.6, 3], fx: dust([[1, -21, -4], [1, 16, -4]]),
      pose: { stand: 1, hip: [0, -6], chest: [0, -9], head: [0, 4], nfoot: [-6.4, -4, 0], ffoot: [5.6, -4, 0], nknee: [-7.6, -6], fknee: [7.6, -6], nthigh: 2.6, fthigh: 2.6,
        narm: [-15, -11], farm: [15, -11.4], nelb: -1, felb: 1, npaw: 'open', fpaw: 'open', tail: [-9.6, -4.6], ears: [-1.2, -0.7, 1.1, 0.7], face: 'effort' } },
    { ms: 70, vel: [1.6, 0.6], fx: dust([[0, -24, -5], [0, 20, -5]]),
      pose: { ...STAND, hip: [0, -8.6], chest: [0, -14], head: [0, -1], nfoot: [-5, -4, 0], ffoot: [4.8, -4, 0], narm: [-11.6, -11], farm: [11.4, -10], tail: [-9, -6.4], ears: [-0.05, 0.2, 0.05, 0], face: 'bright' } },
    { ms: 110, pose: STAND },
  ],
};

// ---------------------------------------------------------------- crouch (3)
// Down on his haunches: knees out, one paw on the ground in front, the other arm cocked back, ears folded away.
const low = {
  stand: 1, hip: [0, -6], chest: [0.6, -8.4], head: [1, 5], nfoot: [-6.4, -4, 0], ffoot: [5.6, -4, 0], nknee: [-7.6, -7], fknee: [8, -7], nthigh: 2.8, fthigh: 2.8,
  narm: [-15, -12], nelb: [-10, -10.6], farm: [13, -3], felb: [11.6, -8], fpaw: 'flat', tail: [-11, -6], ears: [-1.4, -0.15, -0.6, -0.8], face: 'determined',
};
const crouch = {
  name: 'crouch', title: 'Crouch', loop: false, ground: true, vel: [0, 0],
  frames: [
    { ms: 50, vel: [0.6, 1.4], pose: { ...low, hip: [0, -7], chest: [0.4, -11], head: [1, 2], nknee: [-7, -7.4], fknee: [7.4, -7.4], nthigh: 2.5, fthigh: 2.5, narm: [-12.6, -12], nelb: [-9.6, -11], farm: [12, -8], felb: [10, -10.6], fpaw: 'fist', tail: [-10, -6], ears: [-0.7, -0.2, -0.2, -0.4] } },
    { ms: 80, pose: { ...low, head: [1, 6], narm: [-15.4, -10.6], nelb: [-10, -9.4], ears: [-1.6, -0.25, -0.8, -0.9], face: { brow: 'set', eye: 'lid', mouth: 'firm' } } },
    { ms: 200, pose: low },
  ],
};

// ---------------------------------------------------------------- wall slide (3)
// Hanging off the wall in front of him: one paw and both big soles braced on it, the other arm out for balance.
// The middle frame drops his weight a pixel, so the slide shudders; dust rubs loose at his lower heel.
const slide = {
  stand: 0, spread: 0.6, hipR: 2.7, hip: [-5.4, -8.4], chest: [-6.4, -14.8], head: [-7, -1], nfoot: [8.5, -3, 6], ffoot: [8.5, -11, 6], nknee: [1.4, -8], fknee: [1.4, -13], nthigh: 2.6, fthigh: 2.4,
  farm: [8.6, -29], felb: [5.6, -19.6], fpaw: 'open', narm: [-20, -12], nelb: [-14, -13.6], npaw: 'open', tail: [-12, -8], face: { brow: 'set', eye: 'open', mouth: 'teeth' },
};
const wallslide = {
  name: 'wallslide', title: 'Wall Slide', loop: true, vel: [0, 1.6], ms: 90, reach: 19.5,
  frames: [
    { pose: { ...slide, ears: [-0.4, 0.3, 0.1, 0.2] }, fx: dust([[1, 4, -1]]) },
    { pose: { ...bob(slide, 0, 1), farm: slide.farm, narm: [-20, -12.6], nelb: [-14, -13.6], ears: [-0.55, 0.35, 0.2, 0.2] }, fx: dust([[1, 1, -4], [0, 5, -1]]) },
    { pose: { ...slide, narm: [-19.6, -13.2], ears: [-0.45, 0.3, 0.15, 0.2] }, fx: dust([[0, -2, -6], [1, 3, -2]]) },
  ],
};

// ---------------------------------------------------------------- turn (3)
// He digs in his front heel and throws himself back against his own speed; the scarf still flies behind
// him, then whips under and past him, and he stands facing the viewer, ready to go the other way.
const skid = { stand: 1, npaw: 'open', fpaw: 'open', face: 'effort' };
const turn = {
  name: 'turn', title: 'Quick Turn', loop: false, ground: true,
  frames: [
    { ms: 60, vel: [8, -1], fx: plume(0, 20), pose: { ...skid, hip: [5, -8], chest: [1, -13], head: [0, 0], nfoot: [3, -4, 0], ffoot: [16, -3, 7], spread: 0.9, nknee: [2.4, -5], fknee: [10.4, -6.6], nthigh: 2.5,
      narm: [-13, -20], farm: [17, -18], tail: [-4.6, -6], ears: [0.4, 0.4, 0.8, 0.4] } },
    { ms: 80, vel: [-10, -14], fx: plume(1, 20), pose: { ...skid, hip: [3, -7.4], chest: [-1.6, -11.4], head: [-3, 2], nfoot: [1, -4, 0], ffoot: [14.6, -3, 7], spread: 0.4, nknee: [1.4, -4.6], fknee: [8, -6.4],
      narm: [-15.6, -10], farm: [15, -16], tail: [-6, -5], ears: [0.5, 0.5, 0.9, 0.5] } },
    { ms: 70, vel: [4, 2], fx: dust([[1, 24, -9], [0, 20, -4]]), pose: { ...STAND, hip: [-0.4, -7.6], chest: [-1, -12], head: [-1, 1], ears: [0.1, 0.2, 0.5, 0.4], face: 'bright' } },
  ],
};

// ---------------------------------------------------------------- look up (2)
// Head tipped back, one paw over his brow against the light; now and then he blinks.
const gaze = {
  ...STAND, hip: [0, -8.4], chest: [-1, -14], head: [-1, -1], farm: [5, -28], felb: [16.6, -17.4], fpaw: 'flat', order: { farm: 30 },
  ears: [-0.8, -0.3, -0.2, -0.3], face: { brow: 'up', eye: 'up', mouth: 'smirk' },
};
// A pale paw, so it shows on his hair, and no stray end of the scarf ring in the crook of his arm.
const PAW = [[6, -18, 'K'], ...[4, 5, 6, 7].flatMap((x) => [[x, -28, 'N'], [x, -27, 'N']])];
const lookup = {
  name: 'lookup', title: 'Look Up', loop: true, ground: true, scarfover: 1,
  frames: [
    { ms: 1800, pose: gaze, touch: PAW },
    { ms: 160, touch: PAW, pose: { ...gaze, ears: [-0.95, -0.35, -0.4, -0.35], face: { brow: 'mid', eye: 'lid', mouth: 'smirk' } } },
  ],
};

// ---------------------------------------------------------------- into and out of the gallop
const ALL4 = { view: 'side', neck: 1, spread: 0.25, stand: 0, hipR: 3.8, chestR: 3.7, face: 'normal' };
// Tips forward out of STAND, drops onto his front paws, and hops his hind legs through to where run frame 1 lands.
const runstart = {
  name: 'runstart', title: 'Run Start', loop: false, ground: true, ms: 45, headJump: 8,
  frames: [
    { vel: [0.8, 0], pose: { ...STAND, spread: 0.7, stand: 1, hip: [-1.6, -8.4], chest: [3, -12], head: [5, 2], nfoot: [-5.4, -4, 0], ffoot: [3.6, -4, 0], nknee: [-3.8, -5.6], fknee: [2, -5.6], narm: [-8, -14], farm: [14, -8], tail: [-9.4, -7], ears: [-0.7, -0.2, -0.4, -0.1], face: 'determined' } },
    { vel: [5, 0], pose: { ...ALL4, hip: [-5, -13], chest: [4, -11.4], arch: 1.6, head: [11, 5], nfoot: [-8, -7, 1], ffoot: [-3.6, -7, 1], nknee: 2, fknee: 2, nthigh: 3.4, fthigh: 3, narm: [9, -3], farm: [13, -3], npaw: 'flat', fpaw: 'flat', nelb: 0, felb: 0, tail: [-9.8, -15], ears: [-1.1, -0.12, -0.8, -0.12] } },
    { vel: [4, 1], pose: { ...ALL4, hipR: 3.4, hip: [-5, -12.4], chest: [3, -12.4], arch: 3.6, head: [11, 4], nfoot: [-2.6, -7.4, 1], ffoot: [2, -7, 0], nknee: [1, -11], fknee: [4.6, -10.6], nthigh: 3.4, fthigh: 3,
      narm: [10, -3], farm: [14, -3], npaw: 'flat', fpaw: 'flat', nelb: 0.4, felb: 0.4, tail: [-9.6, -13.2], ears: [-1, -0.12, -0.68, -0.12] } },
  ],
};
// Front paws dig in, his rump swings down and through onto his feet, and he pops back up.
const runstop = {
  name: 'runstop', title: 'Run Stop', loop: false, ground: true, ms: 60, headJump: 9.5, scarfover: 1,
  frames: [
    { vel: [2.4, 1.6], fx: plume(0, 18), pose: { ...ALL4, hipR: 3.3, hip: [-6, -14], chest: [3, -12.4], arch: 1.4, head: [11, 4], nfoot: [-7, -9, 1], ffoot: [-2.6, -9, 1], nknee: 2.4, fknee: 2.4, nthigh: 3.4, fthigh: 3, narm: [14, -3], farm: [17.6, -3], npaw: 'flat', fpaw: 'flat', nelb: 0, felb: 0, tail: [-11, -15.6], ears: [-0.4, 0.2, -0.1, 0.2], face: 'effort' } },
    { vel: [5, -2], fx: plume(1, 16), pose: { ...STAND, stand: 1, spread: 0.3, hip: [-3, -7], chest: [-1, -11], head: [2, 2], nfoot: [3, -4, 0], ffoot: [10, -3, 7], nknee: [2, -8.4], fknee: [3, -5.4], nthigh: 2.8, fthigh: 2.6, narm: [-12, -13], farm: [16, -15], fpaw: 'open', tail: [-10, -5], ears: [0.2, 0.3, 0.5, 0.3], face: 'effort' } },
    { vel: [0, 0], fx: dust([[1, 20, -8], [0, 17, -4]]), pose: { ...STAND, hip: [0, -8.6], chest: [0, -14], head: [0, -1], narm: [-10.4, -10], farm: [11, -10], ears: [0, 0.1, 0.3, 0.4], face: 'bright' } },
  ],
};

export default [walk, land, crouch, wallslide, turn, lookup, runstart, runstop];
