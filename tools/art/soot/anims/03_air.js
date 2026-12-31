// Jump and climb.
// ---- jump: a rabbit's kick-off with a boy's fist in the air ----
const LEAP = { stand: 1, narm: [-8, -16.5], tail: [-9.5, -14] };
const jump = {
  name: 'jump', title: 'Jump', loop: false, scarfover: 1, headJump: 14, // he shoots up out of the crouch
  frames: [
    { ms: 60, ground: true, vel: [0, 0], pose: { hip: [-1.5, -7], chest: [0, -11], head: [1, 2], nfoot: [-5.5, -4, 0], ffoot: [4, -4, 0], nknee: [-1, -7.5], fknee: [6, -7.5], nthigh: 2.6, fthigh: 2.6, narm: [-11, -9.5], farm: [10, -8], tail: [-9.5, -5], ears: [-0.8, -0.2, -0.4, -0.2], face: 'determined' } },
    { ms: 90, vel: [0, -4], pose: { ...LEAP, hip: [-1, -16], chest: [1.5, -22], head: [3, -9], nfoot: [-8, -8, 1], ffoot: [-2.5, -6.5, 1], nknee: 0.4, fknee: 0.4, narm: [-8, -16.5], farm: [17, -33], felb: 3, ears: [-1, -0.3, -0.6, -0.3], face: 'yell' } },
    { ms: 110, vel: [0, -2.6], pose: { ...LEAP, hip: [0, -19], chest: [1, -24], head: [2, -11], nfoot: [-2.5, -13, 1], ffoot: [8, -14, 0], nknee: [-0.5, -16], fknee: [7.5, -18.5], nthigh: 2.6, fthigh: 2.6, narm: [-11, -23], nelb: -2, farm: [17, -35], felb: 3, tail: [-9, -16], ears: [-0.7, -0.2, -0.2, 0], face: 'yell' } },
    { ms: 140, vel: [0, -0.8], pose: { ...LEAP, hip: [0.5, -18], chest: [0.5, -23], head: [1, -10], nfoot: [-4, -9, 0], ffoot: [7, -11, 7], nknee: 0.8, fknee: 1.6, narm: [-12, -27], nelb: 1.5, farm: [14.5, -27], felb: 2, tail: [-8.5, -16], ears: [-0.3, -0.1, 0.2, 0.3], face: 'normal' } },
  ],
};
// ---- climb: hand over hand, big feet pressed on the stem ----
// The vine slides down past him by STEP every frame, and so does every paw and sole that holds it.
const STEP = 4, VX = 11.5;
const LEAF = ['....JJ.', '..JJGGJ', '.JGGHGJ', 'JGGHHJ.', 'JGHHJ..', '.JJJ...'];
const vine = (n) => (back, front, scene) => {
  const k = n * STEP;
  for (let y = -52; y <= 4; y++) { const t = (((y - k) % 8) + 8) % 8; scene.px(10, y, t === 0 ? 'J' : 'G'); scene.px(11, y, t === 1 ? 'J' : 'H'); scene.px(12, y, 'J'); }
  for (let y = -60; y <= 0; y += 24) if (y + k > -52 && y + k < 0) scene.stamp(LEAF, 13, y + k);
  return { scene };
};
// one arm's cycle: takes hold high up, comes down with the vine for three frames, lets go and reaches again
const HOLD = [[VX, -34, 'grip'], [VX, -30, 'grip'], [VX, -26, 'grip'], [VX, -22, 'grip'], [8.6, -22, 'fist'], [9.6, -29, 'reach']];
const SOLE = [[6.6, -13, 7], [6.6, -9, 7], [6.6, -5, 7], [6.6, -1, 7], [3.4, -4.6, 0], [3.6, -11, 0]];
const RISE = [2, 0, -2, 2, 0, -2]; // he sags on the long reach and hauls himself up
const elbow = (paw, chin) => (paw[1] < chin - 5 ? [8.4, chin + 1] : [5.6, chin + 3]); // under his chin, never across his face
const climb = {
  name: 'climb', title: 'Climb', loop: true, ms: 90, vel: [0, -0.7], scarfover: 1, reach: 24,
  frames: RISE.map((r, i) => {
    const f = (i + 3) % 6, y = -16 + r, hang = r === 2, near = HOLD[i], far = HOLD[f];
    return {
      fx: vine(i),
      pose: {
        view: 'side', neck: 0.5, spread: 0.4, stand: 0, face: hang ? 'bright' : 'normal', hip: [-1.8, y + 4.4], chest: [-0.8, y - 1.4 + (hang ? 0.6 : 0)], head: [-4, y + 11],
        narm: near.slice(0, 2), npaw: near[2], nelb: elbow(near, y - 4), farm: far.slice(0, 2), fpaw: far[2], felb: elbow(far, y - 4),
        nfoot: SOLE[f], ffoot: SOLE[i], nknee: SOLE[f][1] < -7 ? 4 : 1.6, fknee: SOLE[i][1] < -7 ? 4 : 1.6, nthigh: 2.6, fthigh: 2.4, order: { narm: 30 },
        tail: [-8.6, y + 5], ears: [-0.6 - r * 0.06, -0.2, -0.3 - r * 0.05, -0.2],
      },
    };
  }),
};
export default [jump, climb];
