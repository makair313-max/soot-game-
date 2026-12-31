// The big moments: defeated, victory, nap, wake.
import { core } from '../lib.js';
import { STAND } from './01_ground.js';

// Lay hand-drawn rows over a finished core frame, or under it. Where the two meet, the part behind
// gets the dark line, just like the parts of the rig (line = false joins them without one).
function layer(c, rows, x, y, under = false, line = true) {
  const x0 = Math.min(c.x, x), y0 = Math.min(c.y, y), x1 = Math.max(c.x + c.rows[0].length, x + rows[0].length), y1 = Math.max(c.y + c.rows.length, y + rows.length);
  const get = (r, ox, oy) => (X, Y) => { const ch = r[Y - oy]?.[X - ox]; return ch && ch !== '.' ? ch : null; };
  const old = get(c.rows, c.x, c.y), own = get(rows, x, y), top = under ? old : own, low = under ? own : old, red = (ch) => 'SsLo'.includes(ch), out = [];
  for (let Y = y0; Y < y1; Y++) {
    let s = '';
    for (let X = x0; X < x1; X++) {
      const back = low(X, Y), touch = line && back && [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([i, j]) => top(X + i, Y + j)).find(Boolean);
      s += top(X, Y) || (touch ? (red(touch) || red(back) ? 'o' : 'K') : back) || '.';
    }
    out.push(s);
  }
  return { ...c, x: x0, y: y0, rows: out };
}
// Only his head with the scarf ring: everything else is tucked away behind it, for frames with a hand-drawn body.
function headOnly(head, ears, face) {
  const p = [head[0], head[1] - 23];
  return core({ head, ears, face, stand: 0, hip: [p[0], p[1] + 2], chest: [p[0], p[1] - 1], nfoot: [...p, 0], ffoot: [...p, 0], narm: p, farm: p, nelb: 0, felb: 0, tail: p });
}

// ---------------------------------------------------------------- defeated (8)
const HIT = ['...1...', '...1...', '.11111.', '1112111', '.11111.', '...1...', '...1...'];
const STAR = ['..KKK..', 'KKKAKKK', 'KAAWAAK', 'KKAAaKK', '.KaKaK.', '.KKKKK.'];
const PUFF = ['..112...', '.111223.', '11122233', '.222333.'], PUFF2 = ['.12.....', '1223....', '.33..12.', '.....33.'], WISP = ['.12.', '1223', '.33.'];
const dust = (list) => (back, front) => { for (const [rows, x, y, flip] of list) back.stamp(rows, x, y, flip); return { back, front }; };
// Three little stars circling over his head; the far half of the ring passes behind him.
const dizzy = (x, y, deg) => (back, front) => {
  for (let k = 0; k < 3; k++) {
    const a = ((deg + k * 120) * Math.PI) / 180;
    (Math.sin(a) < 0 ? back : front).stamp(STAR, Math.round(x + Math.cos(a) * 11 - 3.5), Math.round(y + Math.sin(a) * 3 - 3));
  }
  return { back, front };
};
const OUT = { brow: 'worry', eye: 'shut', mouth: 'frown', own: 1 }, WOOZY = { brow: 'worry', eye: 'half', mouth: 'gasp' };
// Flat on his belly, chin on the ground, one arm stretched out, big feet trailing behind.
const FLAT = { view: 'front', neck: 0, spread: 0.3, stand: 0, hip: [-12, -5], chest: [0, -5], head: [7, 11], nfoot: [-23, -4, 4], ffoot: [-21, -5, 4], narm: [17, -3], farm: [18, -4], nelb: [5, -3], npaw: 'flat', fpaw: 'flat', tail: [-14, -9], order: { narm: 30 }, face: OUT };
// His scarf comes down after him and settles over his back, the end hanging down his side.
const DRAPE = [
  { x: -18, y: -18, rows: ['..........SSS.....', 'LS......LSSSSSS...', 'LSSs...LSSSSSSSS..', 'sSSSSLLSSSss.sSSS.', '.sSSSSSSSs....SSSS', '..ssSSSss.....sSSS', '...............SSS', '...............sSS', '................SS', '................sS'] },
  { x: -12, y: -13, rows: ['...LSSSSSS..', '..LSSSSSSSS.', '.LSSSsSSSSSS', '.SSSs...sSSS', 'LSSs......sS', 'SSSs........', 'sSs.........'] },
  { x: -10, y: -10, rows: ['...LSSSSS.', '..LSSSSSSS', '.LSSSssSSS', '.SSSs..sSS', 'LSSSs.....', 'SSSs......', 'sSSs......'] },
];
const lying = (n, pose) => ({ ground: true, core: { ...layer(core({ ...FLAT, ...pose }), DRAPE[n].rows, DRAPE[n].x, DRAPE[n].y), noscarf: 1 } });
// On his knees, seen from the front: belt, two legs of his shorts, cuffs, knees in the grass.
const KNEES = ['ZZZZZZZZZZ..', 'YYYYYYYYYYY.', 'YYYYYZYYYYYY', 'YYYYYKZYYYYY', 'XXXXXKKXXXXX', 'MMMMMKKDDDDD'];
const kneeling = { stand: 1, hip: [-1, -6.4], chest: [0, -10.4], head: [1, 3], nfoot: [-11, -4, 4], ffoot: [-7, -4, 4], nknee: [-4.6, -4], fknee: [0, -4], narm: [-9.4, -4.4], farm: [11.4, -3.4], nelb: 0, felb: [8.6, -9], tail: [-14, -7.6], ears: [-1.35, -0.8, 1.2, 0.9], face: OUT };
const defeated = {
  name: 'defeated', title: 'Defeated', loop: false, headJump: 9,
  frames: [
    { ms: 90, vel: [2, -1], ground: true, pose: { stand: 1, hip: [0.5, -8.6], chest: [-2.6, -14], head: [-4, -1], nfoot: [-4, -4, 0], ffoot: [8, -6.4, 7], nknee: 0, fknee: 1, narm: [-15.6, -24], farm: [15, -23], nelb: [-14, -16], felb: [9, -15], npaw: 'open', fpaw: 'open', tail: [-8.5, -5], ears: [0.5, 0.3, 0.9, 0.3], face: 'shocked' }, fx: (back, front) => { front.stamp(HIT, 13, -17); return { back, front }; } },
    { ms: 150, vel: [1.4, 0], ground: true, pose: { stand: 1, hip: [-2, -8], chest: [-4, -13], head: [-5, 0], nfoot: [-9, -4, 0], ffoot: [3.4, -4, 0], nknee: 0, fknee: 1, narm: [-19, -21], farm: [12, -13], nelb: [-14.6, -13], felb: 2, npaw: 'open', fpaw: 'open', tail: [-11, -5], ears: [0.1, 0.2, 0.5, 0.5], face: 'pain' } },
    { ms: 190, vel: [2.4, 0.2], ground: true, pose: { stand: 1, hip: [-0.6, -7.8], chest: [1.6, -12], head: [3, 1], nfoot: [-6.4, -4, 0], ffoot: [4.4, -4, 0], nknee: -0.4, fknee: 1.6, narm: [-7.6, -8.4], farm: [14, -5.6], nelb: -1, felb: [11, -11], tail: [-10.6, -4.6], ears: [-1.1, -0.6, 1, 0.8], face: WOOZY }, fx: dizzy(3, -38, 30) },
    { ms: 230, vel: [0, -1.6], ground: true, core: layer(core(kneeling), KNEES, -6, -7), fx: dizzy(1, -36, 90) },
    { ms: 80, vel: [1, 2], ground: true, pose: { ...FLAT, hip: [-6, -7.4], chest: [3, -9.4], head: [9, 6], turn: 1, nfoot: [-15, -4, 4], ffoot: [-13, -5, 4], nknee: [-8, -3], fknee: [-5, -3], narm: [0, -4], farm: [14, -4], tail: [-9.6, -9.4], order: null, ears: [-1.3, -0.8, 0.2, 0.9] } },
    { ms: 110, ...lying(0, { nfoot: [-22, -9, 4], ffoot: [-20, -8, 4], ears: [-0.6, 0.3, 0.8, 0.5], face: { ...OUT, eye: 'tight' } }), fx: dust([[PUFF, -28, -5], [PUFF, 20, -5, true]]) },
    { ms: 320, ...lying(1, { ears: [-1.2, -0.5, 1.5, 0.6], face: { brow: 'worry', eye: 'droop', mouth: 'frown' } }), fx: dust([[PUFF2, -36, -11], [WISP, 24, -7]]) },
    { ms: 1400, ...lying(2, { ears: [-1.75, -0.25, 1.95, 0.8] }) },
  ],
};

// ---------------------------------------------------------------- victory (10)
// Four-point sparkles in three sizes; each one twinkles in place.
const TWINKLE = [['.A.', 'AWA', '.a.'], ['..A..', '..A..', 'AAWAA', '..a..', '..a..'], ['...A...', '...A...', '..AWA..', 'AAWWWAa', '..AWa..', '...a...', '...a...']];
const twinkle = (list) => (back, front) => { for (const [x, y, n] of list) back.stamp(TWINKLE[n], x - n - 1, y - n - 1); return { back, front }; };
const V = { stand: 1, face: 'normal' };
// His raised fist, a little bigger than the rig's paw, so a punch into the air reads at once.
const FIST = ['.MMM.', 'MMMMM', 'MDDMM', 'MMMMM', '.MMM.'];
const punch = (pose) => ({ pose, core: layer(core(pose), FIST, Math.round(pose.farm[0] - 2.5), Math.round(pose.farm[1] - 2.5), false, false) });
// The cocky pose: chest out, fists on his hips, scarf flying.
const PROUD = { ...V, hip: [0, -8.6], chest: [0, -14.6], head: [0, -2], nfoot: [-5, -4, 0], ffoot: [5, -4, 0], narm: [-7, -8.4], nelb: [-14.4, -13], farm: [7, -8.4], felb: [14.4, -13], tail: [-9, -4.6] };
const victory = {
  name: 'victory', title: 'Victory', loop: true, loopFrom: 5, headJump: 12, reach: 22, scarfover: 1, vel: [1.8, 0.2],
  frames: [
    { ms: 130, ground: true, vel: [1.4, 0], pose: { ...V, hip: [0, -6.6], chest: [0, -10.4], head: [0, 3], nfoot: [-5.5, -4, 0], ffoot: [5.5, -4, 0], nknee: [-6.5, -7], fknee: [6.5, -7], nthigh: 2.6, fthigh: 2.6, narm: [-12, -8], farm: [12, -8], tail: [-9.5, -5], ears: [-0.9, -0.3, 0.7, 0.3], face: { brow: 'set', eye: 'firm', mouth: 'grin' } } },
    { ms: 60, ground: true, vel: [3, 0], scarfover: 0, ...punch({ ...V, hip: [-1, -14], chest: [0.6, -20], head: [1, -7], nfoot: [-6.5, -7, 1], ffoot: [1.5, -7, 1], narm: [-13, -14], nelb: [-9, -17], farm: [17, -29], felb: 3, tail: [-9, -11], ears: [-0.8, -0.3, 0.2, 0.2], face: 'yell' }) },
    { ms: 110, vel: [3, 2], scarfover: 0, ...punch({ ...V, hip: [-2, -20], chest: [0, -26], head: [-1, -13], nfoot: [-9, -11.6, 2], ffoot: [5.6, -16, 0], nknee: 0, fknee: [5, -21], fthigh: 2.6, narm: [-16, -21], nelb: [-10.4, -24], farm: [17, -42], felb: [11.4, -28], tail: [-10, -17], ears: [-0.7, -0.2, -0.3, 0], face: 'yell' }) },
    { ms: 190, vel: [2.4, 0.2], ...punch({ ...V, hip: [-1, -21], chest: [0, -27], head: [-1, -14], nfoot: [-8.6, -14, 3], ffoot: [7, -16.4, 7], nknee: [-4.4, -16.4], fknee: [6, -21], fthigh: 2.6, narm: [-16, -25], nelb: [-10, -25], farm: [16.6, -43], felb: [11.4, -29], tail: [-9.4, -20], ears: [-0.35, -0.1, 0, 0.2], face: 'happy' }), fx: twinkle([[25, -48, 2], [-19, -39, 1], [25, -27, 0]]) },
    { ms: 80, vel: [2.2, 0.8], ...punch({ ...V, hip: [0, -13], chest: [0, -19], head: [-1, -6], nfoot: [-5, -5.6, 0], ffoot: [5, -5.6, 0], farm: [16, -30], felb: [11.4, -20], narm: [-15, -13], nelb: [-10.6, -18], tail: [-9, -11], ears: [-0.1, 0.1, 0.2, -0.1], face: 'happy' }), fx: twinkle([[25, -48, 0], [-19, -39, 0], [25, -27, 1]]) },
    { ms: 100, ground: true, pose: { ...V, hip: [0, -6.4], chest: [0, -10], head: [0, 4], nfoot: [-6, -4, 0], ffoot: [6, -4, 0], nknee: [-7, -7], fknee: [7, -7], nthigh: 2.6, fthigh: 2.6, narm: [-13, -9], farm: [13, -9], tail: [-9.5, -5], ears: [-0.7, -0.5, 0.7, 0.5], face: 'normal' }, fx: dust([[PUFF, -20, -5], [PUFF, 13, -5, true]]) },
    { ms: 380, ground: true, pose: { ...PROUD, ears: [-0.3, -0.1, 0.3, 0.3] } },
    { ms: 140, ground: true, pose: { ...PROUD, ffoot: [5.6, -4, 7], ears: [-0.24, -0.06, 0.2, 0.2] } },
    { ms: 110, ground: true, pose: { ...PROUD, hip: [0, -7.4], chest: [0, -12], head: [0, 1], narm: [-7, -7.4], nelb: [-14, -11], farm: [12, -9], felb: [13, -13], ears: [-0.4, -0.1, 0.4, 0.4], face: 'happy' } },
    { ms: 240, ...punch({ ...PROUD, hip: [0, -12], chest: [-0.6, -18], head: [-2, -5], nfoot: [-6, -7.6, 1], ffoot: [4.6, -8, 1], narm: [-7, -12], nelb: [-14.4, -17], farm: [16, -33], felb: [11, -20], tail: [-9.4, -9], ears: [-0.3, -0.1, 0.1, 0.1], face: 'laughing' }), fx: twinkle([[23, -36, 1], [-17, -31, 0]]) },
  ],
};

// ---------------------------------------------------------------- nap (4)
// Loafed like a rabbit: haunches tucked in, big foot peeking out, chin on his paws, the scarf folded
// under them as a pillow. Hand-drawn body, x -22 to 4, bottom row -2.
const LOAF = [
  '......YYYYZDDDDDDD.........',
  '....YYYYYYZDDDDDDDDDD......',
  '...YYYYYYYZDDDDDDDDDDDDD...',
  '..YYYYYYYYZDDDMMDDDDDDDDDDD',
  '..YYYYYYYYZDDDDMMDDDDDDDDDD',
  '.YYYYYYYYYZKKKKDDDDDDDDDDDD',
  '.YYYYYYYYYYYYXMKKDDDDDDDDDD',
  '.YYYYYYYYYYYYXMMMKDDDDDDDDD',
  '.YYYYYYYYYYYXXMMMKDDDDDDDDD',
  '.ZYYYYYYYYYYXMMMKKDDDDDDDDD',
  '..ZYYYYYYYXXKKKMMMNNKDDDDDD',
  '...ZZZZZZZKKMMMMMNNNNKDDDDD',
];
const BREATH = '....YYYYYYZDDDDDDDDD.......'; // one more row of back when he breathes in
const COTTON = ['..CC..', '.CCCc.', 'CCCCcc', 'CCcccq', '.cccq.', '..qq..'];
const WRAP = ['..SS', '.LSS', '.LSS', '.LSS', '..LS', '..SS']; // the scarf's turn round his neck
const PILLOW = [
  '................SSs..........',
  '...............LSSSSss.......',
  '...SSLSKNNNKNNNKLSSSSSSLSSSS.',
  '..sSSSSNNNNKNNNNsSSSoSSSSSSs.',
];
// Sleep bubbles: each one grows as it floats up, then pops. Two are always on their way.
const BUBBLE = [['.K.', 'KUK', '.K.'], ['.KKK.', 'KUUuK', 'KU.uK', 'KuuuK', '.KKK.'], ['..KKK..', '.KUUuK.', 'KUU..uK', 'KU...uK', 'Ku..uuK', '.KuuuK.', '..KKK..'], ['..U..', '.....', 'U...u', '.....', '..u..']];
const RISE = [[15, -23], [18, -27], [16, -31], [18, -34]];
const bubbles = (n) => (back, front) => {
  for (const k of [n, (n + 2) % 4]) front.stamp(BUBBLE[k], RISE[k][0] - (BUBBLE[k].length >> 1), RISE[k][1] - (BUBBLE[k].length >> 1));
  return { front };
};
function asleep(n, breathIn, ears, lift = 0) {
  const body = breathIn ? [LOAF[0], BREATH, ...LOAF.slice(1)] : LOAF;
  let c = layer(headOnly([8, 11 - lift], ears, 'asleep'), WRAP, -5, -9, true);
  c = layer(c, body, -22, -1 - body.length, true);
  c = layer(c, COTTON, -26, -8);
  if (lift) c = layer(c, ['D'], -2, -14, true, false); // no gap between his neck and his back when the head rises
  return { core: layer(c, PILLOW, -3, -5), fx: bubbles(n) };
}
const LOP = [-1.45, -0.4, 1.9, 0.9]; // one ear along his back, one hanging down to the grass
const nap = {
  name: 'nap', title: 'Nap', loop: true, ms: 420, ground: true, edge: false, vel: [0, -2],
  frames: [asleep(0, false, LOP), asleep(1, true, LOP), asleep(2, true, [-1.36, -0.5, 1.9, 0.9], 1), asleep(3, true, [-1.5, -0.4, 1.95, 0.9])],
};

// ---------------------------------------------------------------- wake (4)
// Sitting up like a rabbit, both paws between his feet: from here he can simply stand.
const SIT = { stand: 1, hip: [0, -5.6], chest: [0, -10.6], head: [0, 3], nfoot: [-7, -4, 0], ffoot: [6.6, -4, 0], nknee: [-8, -8], fknee: [8, -8], nthigh: 2.8, fthigh: 2.8, narm: [-1.6, -3], farm: [2.2, -3], nelb: [-3, -7], felb: [3.4, -7], npaw: 'flat', fpaw: 'flat', tail: [-10.6, -5], ears: STAND.ears, face: 'bright' };
// waking up: chest and front legs once his head is off the pillow, and the scarf end he drags along
const LIFT = ['...DDDMMMMDDD................', '...DMMMDDMMMD...SSs..........', '..KMMMDDDDMMMK.LSSSSss.......', '..KNNNNKKNNNNKLSSSSSSSLSSSS..', '..KNNNNKKNNNNKsSSSoSSSSSSSs..'];
function lifting() { // head up, front paws pushing, still half asleep
  let c = layer(headOnly([7, 8], [-1, -0.6, 1.5, 0.9], { brow: 'soft', eye: 'heavy', mouth: 'flat' }), WRAP, -6, -11, true);
  c = layer(c, LOAF, -22, -1 - LOAF.length, true);
  c = layer(c, COTTON, -26, -8);
  return layer(c, LIFT, -3, -6);
}
const END = ['SSs..........', 'sSSs.........', '.sSSs........', '..SSSs.......', '..sSSSSSSSSS.', '...ssSSoSSSSs'];
// Pushing himself up on his front paws with a big yawn.
const PUSH = { spread: 0.3, stand: 0, arch: 1, hip: [-9, -6.4], hipR: 4.2, chest: [0, -9], head: [4, 5], nfoot: [-6.4, -4, 0], ffoot: [-1, -4, 0], nknee: [-4.6, -7.8], fknee: 0, nthigh: 3.4, fthigh: 3, narm: [4, -3], farm: [9, -3], nelb: 0, felb: 0, npaw: 'flat', fpaw: 'flat', tail: [-15, -5], ears: [-0.8, -0.5, 1.2, 0.8], face: { brow: 'high', eye: 'shut', mouth: 'gasp' } };
const KNUCKLES = [[-5, -20, 'R'], [-4, -20, 'R'], [-6, -19, 'R'], [-4, -18, 'M']]; // light on the fist, so it stands out from his cheek
const wake = {
  name: 'wake', title: 'Wake', loop: false, ground: true, vel: [0, -1],
  frames: [
    { ms: 380, core: lifting() },
    { ms: 280, core: layer(core(PUSH), END, 9, -7, true) },
    { ms: 320, pose: { ...SIT, head: [1, 4], narm: [-4, -17.6], nelb: [-9.4, -9.4], npaw: 'fist', order: { narm: 30 }, ears: [-0.7, -0.5, 0.8, 0.8], face: { brow: 'soft', eye: 'half', mouth: 'smirk' } }, touch: KNUCKLES },
    { ms: 260, pose: SIT },
  ],
};

export default [defeated, victory, nap, wake];
