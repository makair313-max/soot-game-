// Walk, land, crouch, wall slide and the skid turn: everything where he pushes against a surface.

// ---------------------------------------------------------------- walk (8)
// Contact, down, passing, up. The second half swaps legs and arms. The planted foot moves back
// exactly 5 whole pixels per frame, which is 58 px per second at 86 ms: it strikes with the heel,
// rolls flat, and peels off heel first.
const WALK = 58;
const stride = [
  // y = body height change, hip = hip height, flop = how far the ears bounce apart,
  // plant = foot on the ground, swing = foot in the air, a / b = paws
  { y: 0, plant: [6.5, -3, 7], swing: [-8.8, -6.2, 1], a: [-4, -6], b: [5, -9], flop: 0, hip: -7.9 },
  { y: 1, plant: [1.5, -4, 0], swing: [-7, -7.4, 2], a: [-3.8, -5.8], b: [4.2, -8], flop: 0.1, hip: -7.8 },
  { y: 0, plant: [-3.5, -4, 0], swing: [2.4, -6, 0], a: [-3.4, -6], b: [-1.4, -6.4], flop: 0.04, hip: -8 },
  { y: -1, plant: [-8.4, -5, 1], swing: [5.6, -5.4, 7], a: [1.6, -7], b: [-4.4, -7], flop: -0.1, hip: -8.7 },
];
const walkFrames = [];
for (let half = 0; half < 2; half++) stride.forEach((q, i) => {
  const near = half ? q.swing : q.plant, far = half ? q.plant : q.swing;
  const arms = half ? [q.b, q.a] : [q.a, q.b], y = q.y, lift = [null, null, 1, 1.6][i]; // lift = knee of the leg swinging through
  walkFrames.push({
    pose: {
      spread: 0.6, hip: [-0.3, q.hip], chest: [0.8, -10.4 + y], head: [1, y],
      nfoot: near, ffoot: far, nknee: half ? lift : null, fknee: half ? null : lift,
      narm: [arms[0][0], arms[0][1] + y], farm: [arms[1][0] + (arms[1][0] < 0 ? 2 : 1.4), arms[1][1] + y], nelb: -1, felb: -1,
      tail: [-7.5, -6.5 + y], order: { tail: 13 }, // whole and round on his rump, over arm and thigh
      mouth: 'smile',
      ears: [-0.24 - q.flop, -0.08 - q.flop, 0.16 + q.flop, 0.02 + q.flop],
    },
    touch: [[-6, -9 + y, 'K']], // closes the gap between tail and back
  });
});
const walk = { name: 'walk', title: 'Walk', loop: true, ground: true, ms: 86, vel: [WALK / 60, 0], speed: WALK, frames: walkFrames };

// ---------------------------------------------------------------- land (3)
// Down onto all fours with the ears thrown down past his cheeks and the eyes squeezed shut, then
// the paws swing out to the sides as he rises. The air speed throws the scarf up behind him, clear
// of his tail and near arm.
const land = {
  name: 'land', title: 'Land', loop: false, ground: true, scarfover: 1, vel: [0, 0],
  frames: [
    { ms: 90, vel: [4.4, 2], pose: { hip: [0, -5.2], chest: [0.2, -7.1], head: [0, 6], nfoot: [-6, -4, 0], ffoot: [6, -4, 0], narm: [0, -2], farm: [3, -2], tail: [-9.5, -3.5], order: { tail: 13 }, eye: 'closed', mouth: 'grit', ears: [-1.7, -0.6, 1.65, 0.6] } },
    { ms: 80, vel: [2.4, 0.8], pose: { hip: [0.3, -5.6], chest: [0.4, -8], head: [0, 2], nfoot: [-4.6, -4, 0], ffoot: [4.6, -4, 0], narm: [-10.8, -6.4], farm: [9, -9.6], nelb: -1, felb: 0.6, tail: [-7.5, -3.5], order: { tail: 13 }, ears: [0, 0.1, 0, -0.1] } },
    { ms: 110, pose: { tail: [-7.5, -4.5], order: { tail: 13 } } },
  ],
};

// ---------------------------------------------------------------- crouch (3)
// Sink, blink at the lowest point, then hold: paws planted between the feet, looking up.
const low = {
  spread: 0.5, hip: [-3.4, -7.6], chest: [1, -6.8], head: [3, 7], nfoot: [-6.5, -4, 0], ffoot: [4.8, -4, 0], narm: [0.4, -2], farm: [3, -2],
  tail: [-10.5, -7.5], eye: 'up', look: [0, -1], ears: [-1.4, -0.2, -0.65, -0.4],
};
// His back is higher than his neck here and would hide the root of the scarf, so the first stretch,
// from the ring across the rump, is drawn on the body. The round tail sits above it.
const drape = (x, y, ...rows) => rows.flatMap((r, j) => [...r].map((ch, i) => [x + i, y + j, ch]));
const crouch = {
  name: 'crouch', title: 'Crouch', loop: false, ground: true, scarfover: 1, vel: [0, 0],
  frames: [
    // going down: the scarf lifts off the tail
    { ms: 60, vel: [1.6, 0.7], pose: { spread: 0.8, hip: [-1.4, -6], chest: [0.6, -8.4], head: [1, 4], nfoot: [-5, -4, 0], ffoot: [4.8, -4, 0], narm: [-2.4, -3.4], farm: [6.2, -4.2], tail: [-9.5, -3.5], ears: [-0.5, -0.2, -0.2, -0.2] } },
    { ms: 90, pose: { ...low, hip: [-3.2, -6.6], chest: [0.8, -6.2], head: [2, 8], tail: [-10.5, -6.5], eye: 'closed', look: [0, 0], ears: [-1.15, -0.2, -0.5, -0.45] },
      touch: drape(-8, -7, 'ooooo', 'LLooo', 'SSLLo', 'sSSSo', 'ooooo') },
    { ms: 200, pose: low, touch: drape(-8, -7, 'DDoooo', 'ooLLLo', 'LLSSSo', 'SSssso', 'oooooo') },
  ],
};

// ---------------------------------------------------------------- dust
// Round puffs lit from the top left, with their own soft outline so they read on any backdrop.
// Three sizes: a puff shrinks as it drifts away.
const PUFF = [
  ['.22.', '2334', '.44.'],
  ['..44.', '.4124', '41234', '.444.'],
  ['...44..', '.441124', '4112234', '4122344', '.44444.'],
];
// The skid throws up one low cloud that swells and then breaks apart.
const PLUME = [
  ['..444.....', '.41124.44.', '4112234124', '4222332234', '.44333334.'],
  ['.......444....', '..444.41124...', '.41124112234..', '4112223222344.', '41222332234124', '42223323332234', '.4333433343334'],
];
// list: [size, left, top] per puff
const dust = (list, behind = []) => (back, front) => {
  for (const [s, x, y] of behind) back.stamp(PUFF[s], x, y);
  for (const [s, x, y] of list) front.stamp(PUFF[s], x, y);
  return { back, front };
};

// ---------------------------------------------------------------- wall slide (3)
// The wall is at x = +9. Both paws and the near foot stay pressed on it; the free foot, the ears
// and the dust move. Dust is rubbed loose at the foot and at the paws and stays where it was on
// the wall, so next to him it runs upward about 8 pixels per frame and thins out.
const slide = {
  spread: 0.1, hip: [-1.4, -7.2], chest: [0.3, -11.2], head: [-4, 0], nfoot: [5.5, -2.4, 6], ffoot: [-4, -2.4, 1], nknee: null, fknee: null,
  narm: [7, -13.6], farm: [7, -9.6], nelb: -0.6, felb: 0, tail: [-6.5, -6.5], order: { tail: 13 }, eye: 'mad', mouth: 'grit',
};
const wallslide = {
  name: 'wallslide', title: 'Wall Slide', loop: true, vel: [0, 1.6], ms: 90,
  frames: [
    { pose: { ...slide, ears: [-0.6, 0.4, 0.08, 0.1] }, fx: dust([], [[1, 1, -3], [1, 4, -27], [0, 4, -35]]) },
    { pose: { ...slide, ffoot: [-4.6, -2.9, 1], ears: [-0.75, 0.4, 0.22, 0.1] }, fx: dust([], [[1, 4, -20], [0, 5, -35]]) },
    { pose: { ...slide, ffoot: [-4.3, -2, 1], ears: [-0.65, 0.4, 0.1, 0.1] }, fx: dust([], [[2, 2, -20], [1, 4, -28]]) },
  ],
};

// ---------------------------------------------------------------- turn (3)
// Front heel dug in, sit back into the skid, then face the viewer ready to be flipped. The strong
// backward air speed is only there to whip the scarf past him within these few frames; the first
// frame needs the most, or the scarf would hang under his feet.
const skid = { spread: 0.4, nfoot: [6.6, -3, 7], order: { tail: 13 }, mouth: 'grit', eye: 'mad' };
const plume = (k, x, more) => (back, front) => { back.stamp(PLUME[k], x, -PLUME[k].length); return dust(more)(back, front); };
const turn = {
  name: 'turn', title: 'Quick Turn', loop: false, ground: true,
  frames: [
    { ms: 70, vel: [-36, 8], pose: { ...skid, hip: [-1, -7.2], chest: [-4, -10.2], head: [-6, 0], ffoot: [1, -4, 0], narm: [-10.6, -8], farm: [4, -8.6], tail: [-7.5, -5.5], ears: [0.55, 0.5, 1.15, 0.5] },
      fx: plume(0, 8, []) },
    { ms: 80, vel: [-20, 3], pose: { ...skid, hip: [-1.6, -6], chest: [-4.2, -8.4], head: [-6, 2], ffoot: [1, -4, 0], fknee: null, narm: [-11, -5.8], farm: [2.8, -6.6], tail: [-7.5, -3.5], ears: [0.7, 0.6, 1.3, 0.6] },
      fx: plume(1, 8, [[0, 21, -11]]) },
    { ms: 70, vel: [-20, 5], pose: { spread: 0.8, hip: [-1, -6], chest: [-1.4, -9], head: [-2, 1], look: [-1, 0], nfoot: [-4.4, -4, 0], ffoot: [3.6, -4, 0], narm: [-6.6, -6.2], nelb: -1, farm: [6, -8.4], felb: 0.6, tail: [-8.5, -4.5], order: { tail: 13 }, ears: [0.2, 0.4, 0.5, 0.5] },
      fx: dust([[2, 11, -9], [1, 19, -11], [0, 14, -3]]) },
  ],
};

export default [walk, land, crouch, wallslide, turn];
