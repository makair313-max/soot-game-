// Unique power moves, part A: Burrow Drill, Volt Dash, Ember Kick.
import { spin, core, BASE } from '../lib.js';
import { W, H, OX, GY, cropRows } from '../rig.js';
import { GBuf } from '../../../../src/art/raster.js';
import { drawEar } from '../../../../src/art/soot/ears.js';
import { C } from '../../../../src/art/palette.js';
import { STAND } from './01_ground.js';

// ---------------------------------------------------------------- shared by all three
// Tapered, curved blade of colour (dirt spray, flame tongue, speed line): from p0 past p1 to p2,
// half-width w0 at the root and w1 at the tip, shaded across from the lit side to the dark side.
function blade(fx, p0, p1, p2, w0, w1, ramp, belly = 0) { // belly = extra half-width in the middle
  const N = 28, P = [], R = Math.max(w0, w1) + belly + 2;
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
    P.push([a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]]);
  }
  const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
  for (let y = Math.floor(Math.min(...ys) - R); y <= Math.max(...ys) + R; y++) for (let x = Math.floor(Math.min(...xs) - R); x <= Math.max(...xs) + R; x++) {
    let best = 1e9, bi = 0;
    for (let i = 0; i <= N; i++) { const d = (P[i][0] - x) ** 2 + (P[i][1] - y) ** 2; if (d < best) { best = d; bi = i; } }
    const t = bi / N, w = w0 + (w1 - w0) * t + belly * Math.sin(Math.PI * t), d = Math.sqrt(best);
    if (d > w) continue;
    const l = (-0.6 * (x - P[bi][0]) - 0.8 * (y - P[bi][1])) / Math.max(w, 0.8); // light from the top left
    fx.px(x, y, ramp[Math.max(0, Math.min(ramp.length - 1, Math.floor((0.5 - l * 0.5) * ramp.length)))]);
  }
}
// Clean sweep of air along an ellipse round (cx, cy), from angle a0 (a one-pixel tail) to a1 (the
// front end, T thick). Bright on the inside, darker on the outside.
function sweep(fx, cx, cy, rx, ry, a0, a1, T, ramp) {
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const t0 = Math.atan2((y - cy) / ry, (x - cx) / rx), t = [t0 - Math.PI * 2, t0, t0 + Math.PI * 2].map((a) => (a - a0) / (a1 - a0)).find((k) => k >= 0 && k <= 1);
    if (t === undefined) continue;
    const d = (1 - Math.hypot((x - cx) / rx, (y - cy) / ry)) * Math.hypot(Math.cos(t0) * rx, Math.sin(t0) * ry);
    const w = Math.max(1.05, T * Math.sin(Math.PI * t ** 1.5)); // fullest just behind the front end
    if (d >= 0.25 && d < w + 0.25) fx.px(x, y, ramp[Math.min(ramp.length - 1, Math.floor((1 - (d - 0.25) / w) * ramp.length))]);
  }
}
const layers = (draw) => (back, front) => { draw(back, front); return { back, front }; };

// Wide, low stance with the knees out: the wind-up before a move and the landing after it.
const SQUAT = {
  stand: 1, hip: [0, -7.4], chest: [0, -11], head: [0, 2], nfoot: [-6.5, -4, 0], ffoot: [6.5, -4, 0], nknee: [-4.4, -5], fknee: [4.4, -5],
  narm: [-13, -8], farm: [13, -8], nelb: [-10, -12], felb: [10, -12], tail: [-10, -5], ears: [-0.5, -0.2, 0.3, 0.2], face: 'determined',
};

// ================================================================ Burrow Drill
// Head-down diver, written standing up and then turned over so the middle of his head lands on
// (hx, hy). His paws hold the drill at its root, elbows out; his feet kick like a swimmer's.
const DIVER = {
  spread: 0.9, hip: [0, -7], chest: [0, -13], nfoot: [-6, 5, 1], ffoot: [7, 1, 0], nknee: 0, fknee: 3,
  narm: [-10.5, -31], farm: [10.5, -31], nelb: [-14.5, -20], felb: [14.5, -20], tail: [-7, -5.4], ears: [0.35, -0.2, -0.35, 0.2], face: 'effort',
};
const dive = (p, hx, hy) => spin({ ...DIVER, ...p }, 4, hx / 2, (hy - 23) / 2);

// Both ears twisted round each other into a drill: a cone that points down from (cx, y0), r0 wide at
// his crown. Bands of pink inner ear and dark fur with a bright cutting edge; phase 0 to 1 turns it.
const BANDS = ['122', 'PPp', 'PPp', 'KKK', 'NMM', 'MMD', 'KKK'];
function twist(g, cx, y0, len, r0, phase) {
  const pitch = BANDS.length;
  for (let dy = 0; dy < len; dy++) {
    const hw = r0 * (1 - (dy / len) ** 1.25) + 0.7;
    for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) {
      const u = (x - cx) / hw, v = dy + 0.42 * (x - cx) - Math.sqrt(Math.max(0, 1 - u * u)) * 1.4 - phase * pitch;
      g.put(Math.round(x) + OX, y0 + dy + GY, 3, C[BANDS[Math.floor(v - Math.floor(v / pitch) * pitch)][u < -0.35 ? 0 : u < 0.35 ? 1 : 2]], 3);
    }
  }
}
// A frame with its ears baked in: `bit` = the finished drill, 'cross' = just winding round each other,
// null = under the soil. Cut off at a ground row. knot = the end of the scarf ring its tail hangs from,
// next = where the unseen ear springs head meanwhile.
function drillCore(pose, row, bit, knot, next = [Math.PI, 0, Math.PI, 0]) {
  const c = core({ ...BASE, ...pose }), g = new GBuf(W, H), idx = new Uint8Array(W * H);
  if (bit === 'cross') for (const [e, a, b, z] of [[c.ef, c.ears[2], c.ears[3], 1], [c.en, c.ears[0], c.ears[1], 2]]) drawEar(g, e[0] + OX, e[1] + GY, a, b, z, z);
  else if (bit) twist(g, ...bit);
  g.stamp(c.rows, c.x + OX, c.y + GY, 5, 5);
  for (let y = 0; y < GY + row; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    idx[i] = g.col[i];
    if (g.col[i] && g.grp[i] < 5) for (const j of [i - 1, i + 1, i - W, i + W]) if (g.col[j] && g.grp[j] > g.grp[i]) idx[i] = C.K;
  }
  return { ...c, ...cropRows(idx), knot, en: null, ef: null, ears: next };
}

// Dirt clods in three sizes, lit from the top left.
const CLOD = [['23', '45'], ['.23', '233', '345', '.45'], ['.223.', '22334', '33344', '.4455']];
const clods = (fx, list) => list.forEach(([x, y, k]) => fx.stamp(CLOD[k], x, y));
const SOIL = ['2', '3', '3', '4', '5'];
const spray = (fx, p0, p1, p2, w = 2.6) => blade(fx, p0, p1, p2, w, 0.5, SOIL);
// Wind whirling round the drill: down in front on his left, up again behind on his right.
const GUST_L = ['3........', '23.......', '.234.....', '..2234...', '....22333'], GUST_R = ['........3', '.......34', '.....334.', '...2334..', '22233....'];
const GUST_L2 = ['3.....', '234...', '.2234.', '...223'], GUST_R2 = ['.....3', '...334', '.2334.', '223...'];
const whirl = (fx) => { fx.stamp(GUST_L, -18, -20); fx.stamp(GUST_R, 10, -21); fx.stamp(GUST_L2, -13, -10); fx.stamp(GUST_R2, 8, -11); };
// Mounds: light on the left, dark on the right.
const RIDGE_L = ['....22....', '...2233...', '..222333..', '.22233334.', '2223333344', '.444445555'];
const RIDGE_R = ['....23....', '...2334...', '..233344..', '.23333444.', '3333344445', '4444455555'];
const MOUND = [
  '.....22........................34.....',
  '...22233.....................33444....',
  '..222333332.2222222222233.2333334444..',
  '.2223333333322222233333333333333444...',
  '222333443333333333333333443333334444..',
  '2333333333333443333333333333343344445.',
  '.4444554444444444455444444455555555...',
];
const TUFT_L = ['...223....', '.2223334..', '2233333444', '.444455555'];
const TUFT_R = ['....233...', '..2233344.', '2233333445', '444445555.'];

// Buried up to the scarf: he pushes with both paws while his legs kick in the air. The head turns
// round unseen, so for the ear springs it is already on its way up.
const BURIED = {
  ...drillCore(dive({
    hip: [0, -4.4], nfoot: [-7, 7.6, 0], ffoot: [8, 5, 1], nknee: 0, fknee: 2, tail: [-6.4, -2.4], face: 'determined',
    narm: [-14.4, -16], farm: [14.4, -16], nelb: [-11, -10.4], felb: [11, -10.4], npaw: 'flat', fpaw: 'flat',
  }, 0, 2), -1, null, [-6, -7], [-0.85, -0.35, -0.6, -0.3]),
  headAt: [0, -26],
};

const drill = {
  name: 'drill', title: 'Burrow Drill', power: 'drill', loop: false, headJump: 17, reach: 25, scarfover: 1,
  frames: [
    // he ducks and winds his ears together
    { ms: 130, ground: true, pose: { ...SQUAT, narm: [-12.6, -13], nelb: [-9, -9.6], farm: [12.6, -12], felb: [9, -9.6], ears: [0.15, 0.35, -0.15, -0.35] } },
    // up he goes, arms thrown high like a diver
    { ms: 60, vel: [2, -3], scarfover: 0, pose: { stand: 1, hip: [0, -21], chest: [1.5, -27], head: [2, -14], nfoot: [-4.5, -11, 2], ffoot: [0.5, -9.5, 2], narm: [-12, -40], farm: [16, -40], nelb: -1.5, felb: 2, tail: [-9, -18], ears: [0.1, 0, 0.1, 0], face: 'yell' },
      fx: layers((back) => { back.stamp(TUFT_L, -15, -3); back.stamp(TUFT_R, 5, -3); clods(back, [[-20, -9, 0], [13, -11, 0]]); }) },
    // tips over forward, ears winding round each other
    { ms: 60, vel: [11, 3], core: drillCore(spin({ ...DIVER, nfoot: [-5, 3, 1], ffoot: [4.4, 0, 0], fknee: 2 }, 2, 0, -27), 30, 'cross', [-8, -20]),
      fx: layers((back) => { sweep(back, 0, -27, 27, 25, 1.35, 2.75, 2.4, ['1', '2', '3']); clods(back, [[-12, -5, 0], [12, -7, 0]]); }) },
    // head down: the ears are a drill
    { ms: 90, vel: [9, 7], edge: false, core: drillCore(dive({}, 0, -29), 30, [0, -23, 20, 7, 0], [-6, -37]),
      fx: layers(whirl) },
    // it bites into the soil, feet kicking the other way
    { ms: 90, vel: [4, 4], ground: true, core: drillCore(dive({ nfoot: [-7, 1, 0], ffoot: [6, 5, 1], nknee: -3, fknee: 0 }, 0, -17), -1, [0, -11, 20, 7, 0.45], [-6, -25]),
      fx: layers((back, front) => {
        spray(back, [-8, -4], [-14, -8], [-19, -17]); spray(back, [8, -4], [14, -8], [19, -18]);
        front.stamp(RIDGE_L, -16, -5); front.stamp(RIDGE_R, 6, -5);
        clods(front, [[-26, -21, 1], [-27, -9, 0], [23, -23, 0], [25, -12, 1]]);
      }) },
    // head and ears under the ground
    { ms: 150, ground: true, vel: [5, 13], core: BURIED,
      fx: layers((back, front) => {
        spray(back, [-13, -3], [-19, -12], [-27, -15]); spray(back, [13, -3], [18, -14], [27, -18]);
        front.stamp(MOUND, -18, -7);
        clods(front, [[-32, -23, 1], [-21, -26, 0], [24, -29, 2], [32, -12, 0]]);
      }) },
    // bursts out of the hole with a rising punch
    { ms: 130, vel: [9, -2], pose: { stand: 1, hip: [-0.6, -20], chest: [2, -26], head: [3, -13], nfoot: [-8, -9, 1], ffoot: [8, -14.6, 0], nknee: 0.6, fknee: [8, -20], fthigh: 2.6, narm: [-14, -23], nelb: [-9, -26.4], farm: [20.6, -43.6], felb: 0, tail: [-9.6, -17], ears: [-0.9, -0.3, -0.7, -0.3], face: 'yell' },
      fx: layers((back, front) => {
        sweep(back, 3, -25, 29, 27, 0.75, -0.95, 5, ['1', '1', '2', '3']);
        spray(back, [-10, -4], [-16, -11], [-26, -20], 3); spray(back, [9, -4], [12, -10], [20, -14], 3);
        front.stamp(['444444444', '555555555', '.5555555.'], -5, -2);
        front.stamp(RIDGE_L, -15, -5); front.stamp(RIDGE_R, 4, -5);
        clods(front, [[-24, -34, 2], [-18, -43, 0], [33, -7, 1], [-29, -11, 1], [-1, -7, 0]]);
      }) },
    // lands with his arms out: ta-da!
    { ms: 220, ground: true, vel: [1.4, -1.6], scarfover: 0, pose: { ...STAND, hip: [0, -7.6], chest: [0, -12], head: [0, 1], nfoot: [-5.6, -4, 0], ffoot: [5.6, -4, 0], narm: [-14, -13.4], farm: [14.6, -15], nelb: [-9, -11], felb: [9.6, -11.4], npaw: 'open', fpaw: 'open', ears: [-0.3, -0.1, 0.25, 0.3], face: 'normal' },
      fx: layers((back, front) => { front.stamp(TUFT_L, -26, -3); front.stamp(TUFT_R, 14, -3); clods(front, [[22, -14, 1], [28, -7, 0], [-30, -2, 0]]); }) },
  ],
};

// ================================================================ Volt Dash
// Lightning: hand-placed corners. White core, 2 px thick from the root, 1 px and cooler toward
// the tip; the thick part has a deep blue edge so it is just as crisp on light skies.
function bolt(fx, x0, y0, pts, fat = 0.6) {
  const line = [], cells = new Map(), key = (x, y) => x * 1000 + y;
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, ay] = pts[s], [bx, by] = pts[s + 1], n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
    for (let k = s ? 1 : 0; k <= n; k++) line.push([x0 + Math.round(ax + ((bx - ax) * k) / n), y0 + Math.round(ay + ((by - ay) * k) / n)]);
  }
  const N = line.length, set = (x, y, c, edge) => { if (!cells.has(key(x, y))) cells.set(key(x, y), [x, y, c, edge]); };
  line.forEach(([x, y], i) => set(x, y, i > N * 0.85 ? '4' : i > N * fat ? '2' : '1', i < N * 0.8));
  line.forEach(([x, y], i) => { if (i < N * fat) set(x + 1, y, i < N * 0.3 ? '1' : '2', true); });
  for (const [x, y, , edge] of cells.values()) if (edge) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!cells.has(key(x + dx, y + dy))) fx.px(x + dx, y + dy, dx > 0 || dy > 0 ? '5' : '4');
  for (const [x, y, c] of cells.values()) fx.px(x, y, c);
}
const mirrorX = (pts) => pts.map(([x, y]) => [-x, y]);
const RISE = [[0, 0], [4, -6], [0, -7], [4, -14]], RISE_BIG = [[0, 0], [4, -7], [0, -8], [4, -15], [1, -16], [4, -22]]; // climbing
const TRAIL = [[0, 0], [-7, -5], [-7, 1], [-15, -4], [-15, 1], [-22, -3]]; // streaming behind him
const TRAIL_B = [[0, 0], [-6, 4], [-6, -2], [-13, 3], [-13, -2], [-20, 1]];
// Sparks: a four-point star, a big charged burst for the fist and the braking foot.
const STAR = ['..4..', '.434.', '43134', '.434.', '..4..'];
const CHARGE = ['....4....', '...434...', '.4.424.4.', '..42124..', '432111234', '..42124..', '.4.424.4.', '...434...', '....4....'];
// Speed streak: pointed at both ends, thickest near him, white core, blue belly.
function streak(fx, x, y, len) {
  const row = (yy, from, to, c) => { for (let k = Math.round(from * len); k <= Math.round(to * len); k++) fx.px(x - k, yy, c); };
  row(y - 1, 0.08, 0.5, '4'); row(y, 0, 1, '4'); row(y, 0.03, 0.85, '3'); row(y, 0.03, 0.4, '1'); row(y, 0.4, 0.6, '2'); row(y + 1, 0.05, 0.75, '5');
}
const BOW = ['44....', '4324..', '.43144', '..4314', '..4314', '..4314', '.43144', '4324..', '44....']; // air pushed ahead of his paws

// On all fours, seen from the side, like his gallop.
const FOURS = { view: 'side', neck: 1, spread: 0.25, stand: 0, hipR: 3.8, chestR: 3.7, nthigh: 3.4, fthigh: 3, face: 'effort' };
// Stretched out flat just above the ground, faster than he can run.
const DASH = {
  ...FOURS, hipR: 3.4, nthigh: 2.8, fthigh: 2.5, hip: [-7, -11.4], chest: [6, -12.4], arch: -0.2, head: [14, 4], nfoot: [-18.6, -9.6, 4], ffoot: [-16.8, -12, 4], nknee: -0.4, fknee: -0.4,
  narm: [20.6, -5], farm: [23.4, -7.6], npaw: 'reach', fpaw: 'reach', nelb: 0.6, felb: 0.6, tail: [-12, -13.4], ears: [-1.5, -0.12, -1.2, -0.12],
};
const volt = {
  name: 'volt', title: 'Volt Dash', power: 'volt', loop: false, headJump: 14, edge: false,
  frames: [
    // drops into a crouch, sparks at his fists
    { ms: 110, ground: true, pose: { ...SQUAT, farm: [13, -9], narm: [-13, -9] },
      fx: layers((back, front) => { bolt(back, 15, -13, RISE); bolt(back, -17, -14, mirrorX(RISE)); front.stamp(STAR, 14, -7); }) },
    // down on all fours, coiled and crackling
    { ms: 150, ground: true, vel: [0.6, 0.6], pose: { ...FOURS, hip: [-9, -11.6], chest: [0, -10.6], arch: 2.4, head: [8, 6], nfoot: [-9.4, -4, 0], ffoot: [-5, -4, 0], nknee: [-4, -9.4], fknee: [0, -9], nthigh: 3.8, narm: [7.6, -3], farm: [12, -3], npaw: 'flat', fpaw: 'flat', nelb: 0, felb: 0, tail: [-13.6, -13.4], ears: [-1.2, -0.12, -0.9, -0.12] },
      fx: layers((back, front) => {
        bolt(back, -20, -18, mirrorX(RISE_BIG)); bolt(back, 20, -20, RISE_BIG);
        front.stamp(CHARGE, -21, -9); front.stamp(STAR, 18, -5);
      }) },
    // kicks off with both hind feet
    { ms: 50, ground: true, vel: [4, 0], pose: { ...FOURS, hip: [-6.6, -11], chest: [4.8, -14], arch: 0.4, head: [12, 3], nfoot: [-14, -7, 1], ffoot: [-10, -7, 1], nknee: 1.2, fknee: 1.2, narm: [15, -6], farm: [18.6, -8], npaw: 'reach', fpaw: 'reach', nelb: 1.2, felb: 1, tail: [-11.6, -12], ears: [-1.35, -0.12, -1.05, -0.12] },
      fx: layers((back, front) => { bolt(back, -18, -19, TRAIL.slice(0, 4)); streak(back, -20, -12, 18); front.stamp(CHARGE, -23, -9); }) },
    // a streak of light
    { ms: 60, vel: [5, 1], pose: DASH,
      fx: layers((back, front) => { bolt(back, -20, -19, TRAIL); streak(back, -28, -10, 24); streak(back, -12, -3, 30); streak(back, -8, -30, 18); front.stamp(BOW, 26, -13); }) },
    { ms: 60, vel: [5, 1], pose: { ...DASH, nfoot: [-19, -11.6, 4], ffoot: [-16, -9.4, 4] },
      fx: layers((back, front) => { bolt(back, -25, -9, TRAIL_B); streak(back, -18, -20, 28); streak(back, -14, -3, 34); streak(back, -2, -33, 20); front.stamp(BOW, 27, -13); }) },
    // digs in all four paws and slides
    { ms: 80, ground: true, vel: [3, 0], pose: { ...FOURS, hip: [-10, -8], chest: [-0.4, -13], arch: 1.4, head: [8, 1], nfoot: [-9, -4, 0], ffoot: [-4, -4, 0], nknee: [-5.4, -9], fknee: [-1.6, -9], narm: [6.4, -3], farm: [16, -3], npaw: 'flat', fpaw: 'flat', nelb: 0, felb: 0, tail: [-15, -7.4], ears: [0.5, 0.5, 0.8, 0.5] },
      fx: layers((back, front) => { streak(back, -16, -14, 22); streak(back, -18, -3, 24); front.stamp(CHARGE, 18, -9); front.stamp(STAR, 28, -13); }) },
    // pops up again, still rocking
    { ms: 130, ground: true, vel: [1, 0], pose: { ...SQUAT, head: [2, 2], chest: [1.4, -11], narm: [-14.4, -11], nelb: [-9.6, -11], farm: [15, -12], felb: [10, -10], ears: [0.1, 0.2, 0.4, 0.3], face: 'normal' },
      fx: layers((back, front) => { front.stamp(STAR, 17, -5); front.stamp(STAR, 19, -22); }) },
    // one last spark off his fist
    { ms: 260, ground: true, pose: { ...STAND, farm: [15.4, -23], felb: [12, -13], face: 'bright' },
      fx: layers((back) => { bolt(back, 17, -27, RISE); }) },
  ],
};

// ================================================================ Ember Kick
// Hand-drawn fires, rooted at the middle of the bottom row; a dark red edge is added around them.
const FIRE_S = [
  '...4.....',
  '...44..4.',
  '..434.44.',
  '.4334.34.',
  '.43334334',
  '443223334',
  '432212234',
  '.4321234.',
  '..43334..',
];
const FIRE_L = [
  '....4..........',
  '....44.........',
  '....434....4...',
  '.4..4334...4...',
  '.44.43334.44...',
  '.4344.3334344..',
  '..433433323344.',
  '..4333322233344',
  '.44332222223334',
  '443322111222334',
  '43332211112234.',
  '.4332211112234.',
  '..43322112234..',
  '...443333344...',
];
function fire(fx, rows, x, y) {
  const w = rows[0].length, x0 = Math.round(x - w / 2), y0 = y - rows.length + 1, on = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
  for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= w; i++) {
    if (on(i, j)) fx.px(x0 + i, y0 + j, rows[j][i]);
    else if (y0 + j < 0 && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) fx.px(x0 + i, y0 + j, '5');
  }
}
// One flame tongue: nested tapered blades, dark red outside to yellow at the root.
function flame(fx, p0, p1, p2, w, hot = 3) {
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  ['5', '4', '3', '2', '1'].slice(0, hot + 1).forEach((c, k) => {
    const q = 1 - k * 0.2, ww = w - k * 0.8;
    if (ww > 0.3) blade(fx, p0, mix(p0, p1, q), mix(p0, p2, q), ww, 0.35, [c]);
  });
}
// Thick crescent of fire swept round (cx, cy) from angle a0 (thin, cool tail) to a1 (hot head).
// T = thickness at the head; `cool` 0 = white hot core, higher = dying down; `tilt` leans the ring.
// `tongues` are flames torn off the outer rim that trail behind the sweep:
// [angle, length, half-width, how far it drags behind, how far it flares out].
function crescent(fx, cx, cy, rx, ry, a0, a1, T, { cool = 0, grow = 0.8, tilt = 0, tongues = [] } = {}) {
  const dir = Math.sign(a0 - a1), co = Math.cos(tilt), si = Math.sin(tilt), lo = Math.min(a0, a1), hi = Math.max(a0, a1);
  const at = (a, r) => { const u = Math.cos(a) * (rx + r), v = Math.sin(a) * (ry + r); return [cx + u * co - v * si, Math.min(-1.5, cy + u * si + v * co)]; };
  for (const [a, len, w, drag = 1, flare = 0.42] of tongues) {
    const k = (dir * drag * len * 2) / (rx + ry);
    flame(fx, at(a, -w), at(a + k * 0.6, 0.5), at(a + k, len * flare), w, cool > 0.3 ? 2 : 3);
  }
  for (let y = Math.floor(cy - rx - 1); y <= Math.min(-1, cy + rx + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const u = (x - cx) * co + (y - cy) * si, v = (y - cy) * co - (x - cx) * si;
    let a = Math.atan2(v / ry, u / rx);
    while (a < lo) a += Math.PI * 2;
    while (a - Math.PI * 2 >= lo) a -= Math.PI * 2;
    if (a > hi) continue;
    const t = (a - a0) / (a1 - a0), d = (1 - Math.hypot(u / rx, v / ry)) * Math.hypot(Math.cos(a) * rx, Math.sin(a) * ry); // depth in from the outer rim
    const th = Math.max(1.4, T * (1 - 0.55 * Math.abs(Math.sin(a)) * (1 - ry / rx)) * Math.min(1, t * 1.15) ** grow) * (t > 0.86 ? Math.sqrt(Math.max(0, (1 - t) / 0.14)) : 1);
    if (d < 0.2 || d > th) continue;
    const e = Math.min(d, (th - d) * 0.8) - cool * 2 - (t < 0.35 ? (0.35 - t) * 4 : 0); // pixels in from the nearest edge
    fx.px(x, y, e > 2.8 ? '1' : e > 1.6 ? '2' : e > 0.7 ? '3' : e > -0.2 ? '4' : '5');
  }
}
// Round fireball flying right, with flames streaming off its back (`drop` = how far they sag).
function fireball(fx, x, y, r, tail, drop = 0) {
  flame(fx, [x - r * 0.3, y - r * 0.6], [x - r - 2, y - r * 1.1 + drop * 0.2], [x - r - tail * 0.8, y - r * 0.9 + drop * 0.8], r * 0.55, 2);
  flame(fx, [x - r * 0.3, y + r * 0.6], [x - r - 2, y + r * 1.1 + drop * 0.2], [x - r - tail * 0.6, y + r * 1.2 + drop * 0.8], r * 0.55, 2);
  flame(fx, [x, y], [x - r - 2, y + 0.5 + drop * 0.2], [x - r - tail, y + drop], r * 0.8, 3);
  fx.disc(x, y, r, '4'); fx.disc(x + 0.4, y, r - 1, '3'); fx.disc(x + 1, y, r - 2.2, '2'); if (r > 3.4) fx.disc(x + 1, y - 1, r - 3.6, '1');
}
const EMBER = [['.3.', '324', '.4.'], ['23', '45']];
const embers = (fx, list) => list.forEach(([x, y, k]) => fx.stamp(EMBER[k], x, y));
const ember = {
  name: 'ember', title: 'Ember Kick', power: 'ember', loop: false, headJump: 13,
  frames: [
    // his back foot catches fire
    { ms: 120, ground: true, vel: [1.4, 1], pose: { hip: [1, -8], chest: [1.4, -13], head: [2, 0], nfoot: [-8.4, -7, 2], ffoot: [4, -4, 0], nknee: [-2, -5.4], narm: [-10, -13.4], farm: [13, -12], felb: [9, -9.6], tail: [-8.4, -8], ears: [-0.4, -0.2, 0.1, 0], face: 'determined' },
      fx: layers((back, front) => { fire(back, FIRE_S, -13, -2); }) },
    // winds up, the flames grow
    { ms: 120, ground: true, vel: [1.6, 2], pose: { ...SQUAT, hip: [0, -7], chest: [-1, -10.6], head: [-1, 3], nfoot: [-13, -7, 2], ffoot: [4.5, -4, 0], nknee: [-6, -5], fknee: [4.6, -5.4], narm: [-15, -13], nelb: [-10, -14], farm: [11, -13], felb: [9, -9], tail: [-8.6, -6.6], ears: [-0.9, -0.3, -0.6, -0.3], face: 'effort' },
      fx: layers((back, front) => { fire(back, FIRE_L, -17, -2); embers(front, [[-28, -17, 1], [-24, -23, 0]]); }) },
    // leaps into the spin, the burning leg whips round from behind
    { ms: 55, vel: [10, 1], pose: { stand: 1, hip: [0, -17], chest: [2, -22.4], head: [3, -9], nfoot: [-13, -16, 3], ffoot: [2, -9, 2], nknee: 0, narm: [-10, -28], farm: [16, -21], tail: [-7, -20], ears: [-1, -0.3, -0.7, -0.3], face: 'effort' },
      fx: layers((back, front) => { fireball(back, -18, -16, 5, 9, 3); embers(back, [[-32, -20, 0], [-8, -6, 1]]); }) },
    // the kick: airborne, leaning back, leg straight out, a thick crescent of fire swept round to it
    { ms: 110, vel: [9, 1], pose: { stand: 0, spread: 0.8, hip: [2, -17], chest: [-5, -21], head: [-6, -9], nfoot: [16.8, -18.4, 6], ffoot: [2, -7, 3], fknee: [9, -12], nknee: 0, narm: [-18, -15], farm: [10, -35], felb: [3, -24], hipR: 3.4, tail: [-3, -13], ears: [-1.2, -0.3, -0.9, -0.3], face: 'yell' },
      fx: layers((back, front) => {
        crescent(back, 0, -20, 28, 17, 2.75, -0.55, 14, { grow: 0.6, tongues: [[1.6, 11, 2.8], [1, 12, 3.4], [0.45, 11, 3.2]] });
        embers(back, [[35, -10, 0], [32, -38, 1]]);
      }) },
    // the fireball leaves his foot
    { ms: 80, vel: [5, 2], pose: { stand: 0, spread: 0.8, hip: [1, -16], chest: [-5, -20], head: [-6, -8], nfoot: [15.6, -19, 6], ffoot: [0, -7, 3], fknee: [7.6, -11], nknee: 0, narm: [-18, -13], farm: [10.4, -33], felb: [3, -23], hipR: 3.4, tail: [-4, -12], ears: [-1.2, -0.3, -0.9, -0.3], face: 'yell' },
      fx: layers((back, front) => {
        crescent(back, 0, -19, 27, 16, 1.5, 0.05, 7, { cool: 0.3, grow: 0.5, tongues: [[1.15, 9, 2], [0.7, 10, 2.4]] });
        fireball(front, 32, -21, 6, 8); embers(front, [[-14, -4, 0], [35, -7, 1]]);
      }) },
    // comes down, the leg folds in
    { ms: 70, vel: [6, 0.6], pose: { stand: 1, hip: [0, -16], chest: [-1.6, -21], head: [-2, -8], nfoot: [10, -11.6, 7], ffoot: [-1.6, -7, 1], nknee: [5, -16], fknee: [3, -11.6], nthigh: 2.4, narm: [-13.6, -24], farm: [12.6, -26], tail: [-9, -14], ears: [-0.5, -0.2, 0, 0], face: 'bright' },
      fx: layers((back, front) => { fireball(front, 41, -20, 5.5, 9); embers(front, [[17, -10, 0], [25, -15, 1], [21, -22, 1]]); }) },
    // lands low
    { ms: 100, ground: true, vel: [7, -2], pose: { ...SQUAT, narm: [-14.4, -11], nelb: [-9.6, -11], farm: [13, -12], felb: [9, -10], ears: [0.1, 0.2, 0.4, 0.3], face: 'normal' },
      fx: layers((back, front) => { fireball(front, 51, -19, 5, 9); embers(front, [[34, -13, 0], [32, -23, 1], [22, -6, 1]]); }) },
    // watches it go with a pumped fist
    { ms: 240, ground: true, vel: [1, 0], pose: { ...STAND, nfoot: [-5.5, -4, 0], ffoot: [5.5, -4, 0], narm: [-10.4, -10], farm: [15, -18], felb: [12, -10.4], face: 'bright' },
      fx: layers((back, front) => { fireball(front, 61, -18, 3.5, 7); embers(front, [[46, -13, 0], [43, -22, 1]]); }) },
  ],
};

export default [drill, volt, ember];
