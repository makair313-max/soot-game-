// Unique power moves, part A: Burrow Drill, Volt Dash, Ember Kick.
import { spin, core, BASE } from '../lib.js';
import { W, H, OX, GY, cropRows } from '../rig.js';
import { GBuf } from '../../../../src/art/raster.js';
import { drawEar } from '../../../../src/art/soot/ears.js';
import { C } from '../../../../src/art/palette.js';

// ---------------------------------------------------------------- shared drawing tools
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
const layers = (draw) => (back, front) => { draw(back, front); return { back, front }; };

// ================================================================ Burrow Drill
// Head-down diver: straight body, toes pointed, arms tucked behind the head (his paws are drawn on the
// drill itself, see `paws`). Written upright, then
// turned over so the middle of his head lands on (hx, hy).
const DIVER = {
  spread: 0.9, hip: [0, -7.4], chest: [0, -11.6], nfoot: [-2.2, 0.4, 2], ffoot: [2.2, -0.4, 2], nknee: 0, fknee: 0,
  narm: [-4.4, -18], farm: [4.4, -18], order: { narm: 20, farm: 20 }, tail: [-5.6, -5.4], ears: [0.24, 0, -0.24, 0], eye: 'mad', mouth: 'grit',
};
const dive = (p, hx, hy) => spin({ ...DIVER, ...p }, 4, hx / 2, (hy - 18.5) / 2);

// A frame with its ears baked in (exactly together as the drill tip), cut off at a ground row.
// `next` is where the live ear springs should head meanwhile, so they are ready when he comes up.
function drillCore(pose, row, withEars, next) {
  const c = core({ ...BASE, ...pose }), g = new GBuf(W, H), idx = new Uint8Array(W * H);
  if (withEars) for (const [e, a, b, z] of [[c.ef, c.ears[2], c.ears[3], 1], [c.en, c.ears[0], c.ears[1], 2]]) drawEar(g, e[0] + OX, e[1] + GY, a, b, z, z);
  g.stamp(c.rows, c.x + OX, c.y + GY, 5, 5);
  for (let y = 0; y < GY + row; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    idx[i] = g.col[i];
    if (g.col[i] && g.grp[i] < 5) for (const j of [i - 1, i + 1, i - W, i + W]) if (g.col[j] && g.grp[j] > g.grp[i]) idx[i] = C.K;
  }
  return { ...cropRows(idx), headAt: c.headAt, knot: c.knot, ears: next };
}

// Only his legs and tail are above the soil: head, ears and scarf are under the mound. The buried
// scarf ring is painted out so its glow cannot leak, and the scarf tail is left out.
const stub = (pose, row) => {
  const c = drillCore(pose, row, false, [-0.85, -0.35, -0.4, -0.3]);
  return { ...c, rows: c.rows.map((r) => r.replace(/[SsLo]/g, 'K')), knot: [-16, -10], noscarf: 1 };
};

// Helical bands wrapped round a cone that points down from (cx, y0). Turns as `phase` runs 0 to 1.
// The grooves are plain dark all the way across, so no specks of ear show through.
function helix(front, cx, y0, len, r0, phase, yMax = 99) {
  const pitch = 5, slope = 0.3, band = 3.6;
  for (let dy = 0; dy < len; dy++) {
    const hw = r0 * (1 - dy / len) + 0.4, y = y0 + dy;
    if (y > yMax) break;
    for (let x = Math.ceil(cx - hw); x <= cx + hw; x++) {
      const u = (x - cx) / hw, v = dy + slope * (x - cx) - Math.sqrt(Math.max(0, 1 - u * u)) * 1.2 + 1.2 - phase * pitch;
      const q = v - Math.floor(v / pitch) * pitch;
      if (dy < 2 && q >= band - 1) continue; // clean start under his crown
      if (q >= band && dy < len - 6) { if (dy > 1) front.px(x, y, '5'); continue; }
      front.px(x, y, q >= band - 1 && dy < len - 2 ? (u < -0.2 ? '4' : '5') : u < -0.6 ? '2' : u < 0 ? '1' : u < 0.45 ? '2' : u < 0.8 ? '3' : '4');
    }
  }
}
// Thin pale marks of spin either side of the bit, closing in toward its point.
const WHIRL = ['..4', '.23', '.2.', '11.', '1..', '11.', '.2.', '.23', '..4'], WHIRL_S = ['.3', '12', '1.', '12', '.3'];
const whirl = (fx) => { fx.stamp(WHIRL, -14, -21); fx.stamp(WHIRL, 10, -19, true); fx.stamp(WHIRL_S, -9, -10); fx.stamp(WHIRL_S, 6, -9, true); };
// His two paws, pressed together round the top of the drill.
const paws = (front, y) => { front.stamp(['.KKK.', 'KRMMK', 'KMMMK', '.KKK.'], -9, y); front.stamp(['.KKK.', 'KRMMK', 'KMMDK', '.KKK.'], 4, y); };
const HOLE = Array(6).fill('555555555555555555'); // dark soil behind the turning drill
// Dirt clods in three sizes, lit from the top left.
const CLOD = [['23', '45'], ['.23', '233', '345', '.45'], ['.223.', '22334', '33344', '.4455']];
const clods = (fx, list) => list.forEach(([x, y, k]) => fx.stamp(CLOD[k], x, y));
const SOIL = ['2', '3', '3', '4', '5'];
// Mounds: light on the left, dark on the right, a dug-out dip in the middle, roots below row 0.
const RIDGE_L = ['....22....', '...2233...', '..222333..', '.22233334.', '2223333344', '.444445555'];
const RIDGE_R = ['....23....', '...2334...', '..233344..', '.23333444.', '3333344445', '4444455555'];
const MOUND = [
  '.......23...................',
  '......2233..................',
  '.....2223..........3334.....',
  '...2222333332223333333444...',
  '..222233333333333333334444..',
  '.22223333333333333333344444.',
  '2222333334433333333443344445',
  '2333333333333333333333444445',
  '.44445544444444444444555555.',
];
const TUFT_L = ['...223....', '.2223334..', '2233333444', '.444455555'];
const TUFT_R = ['....233...', '..2233344.', '2233333445', '444445555.'];

const drill = {
  name: 'drill', title: 'Burrow Drill', power: 'drill', loop: false, headJump: 14, // he flips over in the air and dives
  frames: [
    { ms: 130, ground: true, pose: { spread: 0.8, hip: [-1, -5.2], chest: [0.6, -8], head: [1, 3], nfoot: [-4.8, -4, 0], ffoot: [4, -4, 0], narm: [-9, -9.6], farm: [9, -6.4], nelb: 0.8, felb: -0.8, tail: [-7.8, -4.4], eye: 'mad', look: [0, 1], ears: [-0.6, -0.3, -0.2, -0.2] } },
    { ms: 60, vel: [1, -4], pose: { spread: 0.6, hip: [0, -14], chest: [1.2, -18.2], head: [2, -9], nfoot: [-4.4, -8, 2], ffoot: [0.6, -7, 2], narm: [-7.4, -22.6], farm: [10.4, -21], nelb: 0.8, felb: -0.8, tail: [-5.6, -14.6], eye: 'mad', mouth: 'open', ears: [1.4, 0.2, 1.4, 0.2] },
      fx: layers((back) => { back.stamp(TUFT_L, -14, -3); back.stamp(TUFT_R, 4, -3); clods(back, [[-21, -8, 0], [11, -10, 0]]); }) },
    { ms: 60, vel: [1, 0], pose: spin({ ...DIVER, spread: 0.7, narm: [-6.6, -18.2], farm: [7, -18], nelb: 1, felb: -1, order: { narm: 30 }, nfoot: [-1.8, 0.4, 2], ffoot: [4.4, -4.4, 1], fknee: 2, eye: 'open', ears: [1.75, 0, 1.45, 0] }, 2, 1, -23),
      fx: layers((back, front) => { blade(back, [-21, -12], [-19, -3], [-6, -1.5], 0.5, 0.3, ['2', '3', '4'], 1.6); clods(back, [[-27, -8, 0], [-9, -9, 1], [0, -5, 0]]); }) },
    // legs kick like a swimmer's, so his feet show and nobody takes them for ears
    { ms: 90, vel: [-4, 4], core: drillCore(dive({ nfoot: [-4, 1.4, 0], ffoot: [5.6, -1.4, 0], nknee: 0, fknee: 2 }, 0, -26), 30, true, [-1.2, -0.4, -0.8, -0.4]),
      fx: layers((back, front) => {
        helix(front, -0.5, -22, 19, 7.5, 0);
        whirl(back);
        paws(front, -22);
      }) },
    { ms: 90, vel: [-5, 3], ground: true, core: drillCore(dive({ nfoot: [-3.4, 1, 1], ffoot: [5.4, -2.2, 0], nknee: 0, fknee: 2.4 }, 0, -14), -1, true, [-1.2, -0.4, -0.8, -0.4]),
      fx: layers((back, front) => {
        back.stamp(HOLE, -9, -5);
        helix(front, -0.5, -10, 20, 7.5, 0.2, 0);
        paws(front, -10);
        blade(back, [-9, -4], [-13, -7], [-16, -13], 2.4, 0.4, SOIL); blade(back, [8, -4], [13, -7], [16, -14], 2.4, 0.4, SOIL);
        front.stamp(RIDGE_L, -15, -5); front.stamp(RIDGE_R, 5, -5);
        clods(front, [[-21, -20, 1], [-25, -11, 0], [17, -22, 0], [22, -14, 1]]);
      }) },
    // (the hidden scarf already streams out behind him, ready for the leap)
    { ms: 150, ground: true, vel: [6, 2], core: stub(dive({ nfoot: [-3, 1.6, 0], ffoot: [5.4, 0, 1], nknee: 1, fknee: 2, tail: [-6.4, -6], order: { tail: 9 }, belly: 0 }, 0, 3), -1),
      fx: layers((back, front) => {
        blade(back, [-9, -3], [-13, -14], [-21, -17], 2.4, 0.6, SOIL); blade(back, [8, -3], [12, -16], [20, -20], 2.4, 0.6, SOIL);
        front.stamp(MOUND, -14, -8);
        clods(front, [[-27, -24, 1], [-17, -26, 0], [6, -29, 2], [25, -27, 1], [-23, -10, 0]]);
      }) },
    { ms: 120, vel: [3, -3], pose: { spread: 0.7, hip: [0, -17], chest: [0.4, -21.4], head: [0, -12], nfoot: [8, -15.4, 7], ffoot: [-2.6, -9.6, 2], narm: [-8.6, -20.6], farm: [10, -25], felb: 1, tail: [-5.4, -14.4], eye: 'mad', mouth: 'open', ears: [-0.85, -0.35, -0.4, -0.3] },
      fx: layers((back, front) => {
        blade(back, [-9, -4], [-11, -14], [-19, -22], 3, 0.6, SOIL); blade(back, [8, -4], [12, -12], [20, -18], 3, 0.6, SOIL);
        front.stamp(['444444444', '555555555', '.5555555.'], -5, -2);
        front.stamp(RIDGE_L, -15, -5); front.stamp(RIDGE_R, 4, -5);
        clods(front, [[-22, -30, 2], [-17, -39, 0], [19, -28, 2], [13, -34, 1], [-22, -16, 1], [22, -14, 0], [-1, -7, 0], [2, -10, 0]]);
      }) },
    { ms: 220, ground: true, vel: [1.6, 1], pose: { spread: 0.9, hip: [-0.4, -5.4], chest: [0.4, -8.2], head: [0, 2], nfoot: [-4.8, -4, 0], ffoot: [4.4, -4, 0], narm: [-4.4, -5.4], nelb: -2.2, farm: [9.4, -12.4], felb: 1.4, tail: [-7.6, -4.6], eye: 'happy', mouth: 'smile', ears: [-0.35, -0.2, 0.3, 0.2] },
      fx: layers((back, front) => {
        front.stamp(TUFT_L, -24, -3); front.stamp(TUFT_R, 10, -3);
        clods(front, [[17, -13, 1], [23, -7, 0], [-27, -2, 0]]);
      }) },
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
  line.forEach(([x, y], i) => set(x, y, i > N * 0.85 ? '3' : i > N * fat ? '2' : '1', i < N * 0.8));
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
// Solid speed streak: pointed at both ends, thickest near him, white core, dark belly.
function streak(fx, x, y, len) {
  const row = (yy, from, to, c) => { for (let k = Math.round(from * len); k <= Math.round(to * len); k++) fx.px(x - k, yy, c); };
  row(y - 1, 0.1, 0.5, '3'); row(y, 0, 1, '3'); row(y, 0.06, 0.4, '1'); row(y, 0.4, 0.62, '2'); row(y + 1, 0.07, 0.66, '4');
}
// Fist first, body flat, both legs trailing, low over the ground.
const DASH = {
  spread: 0.3, hip: [0.1, -8.7], chest: [4.6, -7.9], head: [4, 2], nfoot: [-8.4, -8.8, 4], ffoot: [-6.2, -4.8, 3], nknee: 0, fknee: 0,
  narm: [12.1, -8.2], farm: [-1.6, -5], nelb: 0, felb: 0, tail: [-5.6, -12.4], order: { tail: 21 }, eye: 'mad', mouth: 'grit', ears: [-1.4, -0.1, -0.7, -0.6],
};
const BOW = ['.3...', '.434.', '..314', '...13', '...13', '...13', '..314', '.434.', '.3...']; // air pushed ahead of the fist
const volt = {
  name: 'volt', title: 'Volt Dash', power: 'volt', loop: false,
  frames: [
    { ms: 110, ground: true, pose: { spread: 0.8, hip: [-0.6, -5.2], chest: [0.4, -7.8], head: [0, 3], nfoot: [-4.8, -4, 0], ffoot: [4, -4, 0], narm: [-8.6, -9.6], farm: [8.4, -9.4], nelb: 1.2, felb: -1.2, tail: [-7.2, -4.2], eye: 'mad', mouth: 'grit', ears: [-0.5, -0.2, 0.3, 0.2] },
      fx: layers((back, front) => {
        bolt(back, 12, -11, RISE); bolt(back, -14, -13, mirrorX(RISE)); front.stamp(STAR, 10, -5);
      }) },
    // charge: fist cocked back, crackling
    { ms: 150, ground: true, vel: [0.4, 0.4], pose: { spread: 0.6, hip: [-2.4, -5.4], chest: [-0.6, -8.4], head: [-1, 3], nfoot: [-7, -4, 0], ffoot: [3.4, -4, 0], narm: [-9.8, -11.6], farm: [6.6, -9], nelb: -1, tail: [-8, -4], eye: 'mad', mouth: 'grit', ears: [-0.9, -0.3, -0.5, -0.3] },
      fx: layers((back, front) => {
        bolt(back, -18, -15, mirrorX(RISE_BIG)); bolt(back, 11, -9, RISE_BIG);
        front.stamp(CHARGE, -16, -17); front.stamp(STAR, 9, -5); front.stamp(STAR, 14, -9);
      }) },
    { ms: 50, vel: [4, 2.6], ground: true, pose: { spread: 0.4, hip: [-1.8, -7.6], chest: [2.2, -9.2], head: [2, 1], nfoot: [-9, -5, 1], ffoot: [5, -6.4, 0], fknee: 2, narm: [8.6, -9], farm: [-1.4, -6], nelb: 0, tail: [-6.4, -9.4], eye: 'mad', mouth: 'grit', ears: [-1.2, -0.2, -0.85, -0.4] },
      fx: layers((back, front) => {
        bolt(back, -13, -20, TRAIL.slice(0, 4)); streak(back, -9, -15, 18); streak(back, -14, -2, 16);
        front.stamp(STAR, -13, -5);
      }) },
    { ms: 60, vel: [5, 4.5], pose: DASH, fx: layers((back, front) => {
        bolt(back, -17, -20, TRAIL); streak(back, -22, -11, 20); streak(back, -10, -2, 25); front.stamp(BOW, 12, -13);
      }) },
    { ms: 60, vel: [5, 2.6], pose: { ...DASH, nfoot: [-7.6, -8.6, 4], ffoot: [-6.8, -4.6, 4], ears: [-1.45, 0, -0.75, -0.6] }, fx: layers((back, front) => {
        bolt(back, -21, -21, TRAIL_B); streak(back, -13, -28, 20); streak(back, -24, -10, 18); streak(back, -11, -2, 27); front.stamp(BOW, 13, -13);
      }) },
    // sliding stop: weight thrown back on a braced leg, sparks under the sole
    { ms: 80, vel: [3, 0], ground: true, pose: { spread: 0.5, hip: [1.6, -5.2], chest: [-1, -8], head: [0, 3], nfoot: [-1.6, -4, 0], ffoot: [9.2, -4, 0], fknee: 0, narm: [-8.6, -10.4], farm: [6.6, -10.4], tail: [-5.6, -4.6], eye: 'mad', mouth: 'grit', ears: [-0.2, 0.5, 0.2, 0.5] },
      fx: layers((back, front) => {
        streak(back, -17, -9, 17); streak(back, -13, -2, 20);
        front.stamp(CHARGE, 13, -9); front.stamp(STAR, 22, -13);
      }) },
    { ms: 130, vel: [1, 0], ground: true, pose: { spread: 0.6, hip: [-1.6, -5.8], chest: [0.8, -8.4], head: [1, 3], nfoot: [-9, -5, 1], ffoot: [5.6, -4, 0], narm: [-8, -12.4], farm: [9.6, -9.8], tail: [-6.6, -6.4], eye: 'mad', mouth: 'smile', ears: [0.1, 0.3, 0.36, 0.25] },
      fx: layers((back, front) => { front.stamp(STAR, 13, -5); front.stamp(STAR, -17, -19); bolt(back, 13, -11, [[0, 0], [3, -5], [0, -5], [3, -10]]); }) },
    { ms: 260, ground: true, pose: { spread: 0.95, hip: [0, -5.8], chest: [0.2, -8.8], head: [0, 0], nfoot: [-5, -4, 0], ffoot: [4.8, -4, 0], narm: [-8, -5.4], farm: [10, -13.8], felb: 1, tail: [-7.4, -4.6], eye: 'mad', mouth: 'smile', ears: [-0.3, -0.1, 0.2, 0.1] },
      fx: layers((back, front) => { bolt(back, 12, -17, RISE); }) },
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
function fire(fx, rows, x, y, right = 99) { // nothing is drawn past column `right`
  const w = rows[0].length, x0 = Math.round(x - w / 2), y0 = y - rows.length + 1, on = (i, j) => rows[j] && rows[j][i] && rows[j][i] !== '.';
  for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= w && x0 + i <= right; i++) {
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
// The same pose seen while he spins past facing left: every pixel and anchor flipped.
function facingLeft(pose) {
  const c = core({ ...BASE, ...pose }), m = ([x, y]) => [-x, y], [na, nb, fa, fb] = c.ears;
  return { x: -(c.x + c.rows[0].length), y: c.y, rows: c.rows.map((r) => [...r].reverse().join('')), en: m(c.ef), ef: m(c.en), knot: [m(c.headAt)[0] - 4.4, c.knot[1]], headAt: m(c.headAt), ears: [-fa, -fb, -na, -nb] };
}
const ember = {
  name: 'ember', title: 'Ember Kick', power: 'ember', loop: false, headJump: 9.1, // a high jump into the spin
  frames: [
    // wind-up: the back foot catches fire (the hot air lifts his scarf), then coils
    { ms: 120, ground: true, vel: [1.4, 1.8], pose: { spread: 0.7, hip: [0.4, -6.4], chest: [1.2, -9.4], head: [1, 0], nfoot: [-7.8, -6.6, 2], ffoot: [2.4, -4, 0], narm: [-6, -12.6], farm: [9, -11], nelb: 0.6, felb: -0.8, tail: [-5.6, -9.4], eye: 'mad', mouth: 'calm', ears: [-0.4, -0.2, 0.1, 0] },
      fx: layers((back, front) => { fire(back, FIRE_S, -12, -2, -10); }) },
    { ms: 120, ground: true, vel: [1.6, 5], pose: { spread: 0.5, hip: [-0.4, -5.6], chest: [0.2, -8.4], head: [0, 2], nfoot: [-9, -6.4, 2], ffoot: [1.8, -4, 0], fknee: 1, narm: [5, -7.6], farm: [8, -8.4], nelb: -0.8, tail: [-6, -9], eye: 'mad', mouth: 'grit', ears: [-0.9, -0.3, -0.6, -0.3] },
      fx: layers((back, front) => { fire(back, FIRE_L, -13, -2); embers(front, [[-24, -16, 1], [-20, -21, 0]]); }) },
    // jump and spin: he whips round facing left, foot wrapped in a ball of fire
    { ms: 55, vel: [0, 6], core: facingLeft({ spread: 0.5, hip: [-0.4, -11.6], chest: [0.8, -15.2], head: [1, -6], nfoot: [8.2, -10.4, 0], ffoot: [-3.4, -6.4, 2], narm: [-6.4, -16], farm: [8, -16], tail: [-5, -12.6], eye: 'mad', mouth: 'grit', ears: [-1, -0.3, -0.7, -0.3] }),
      fx: layers((back, front) => {
        fireball(back, -13, -10, 5, 9, 3);
        embers(back, [[-28, -15, 0], [-6, -4, 1]]);
      }) },
    // the kick: airborne, leaning back, leg out, a thick crescent sweeping round from behind
    { ms: 90, vel: [4, 1], pose: { spread: 0.4, hip: [0.4, -16], chest: [-3, -18.8], head: [-4, -10], nfoot: [9.2, -17.6, 6], ffoot: [2.6, -10, 1], fknee: 3, nknee: 0, narm: [-10.4, -19.8], farm: [3.4, -19], tail: [-5.4, -14.4], eye: 'mad', mouth: 'open', ears: [-1.2, -0.3, -0.9, -0.3] },
      fx: layers((back, front) => {
        crescent(back, 0, -18, 21, 14, 2.9, -0.8, 12, { grow: 0.6, tongues: [[2.3, 9, 2.2], [1.6, 11, 2.8], [0.85, 12, 3.4], [0.1, 11, 3.2, 0.7, 0.75]] });
        embers(back, [[28, -8, 0], [24, -31, 1]]);
      }) },
    // follow-through: the fireball leaves his foot
    { ms: 70, vel: [3.4, 1.6], pose: { spread: 0.4, hip: [0, -14.6], chest: [-2.4, -18], head: [-3, -9], nfoot: [8, -18, 6], ffoot: [-2.4, -7.8, 1], nknee: 0, narm: [-10, -17.6], farm: [2, -15], tail: [-5.4, -13.4], eye: 'mad', mouth: 'open', ears: [-1.2, -0.3, -0.9, -0.3] },
      fx: layers((back, front) => {
        crescent(back, 0, -16, 19, 11, 2.5, 0.1, 6.5, { cool: 0.4, tongues: [[1.5, 9, 2], [0.8, 10, 2.4]] });
        fireball(front, 26, -20, 5.5, 8); embers(front, [[-20, -13, 0], [-25, -8, 1]]);
      }) },
    { ms: 70, vel: [3, 3], pose: { spread: 0.6, hip: [-0.6, -9.6], chest: [-0.6, -13], head: [-1, -4], nfoot: [-5.4, -5, 1], ffoot: [6, -6, 7], nknee: 1, fknee: 1, narm: [-9, -15.6], farm: [8.6, -16], tail: [-6.8, -10.4], eye: 'mad', mouth: 'grit', ears: [-0.5, -0.2, 0, 0] },
      fx: layers((back, front) => { fireball(front, 37, -18, 5.5, 9); embers(front, [[13, -9, 0], [21, -13, 1], [17, -20, 1]]); }) },
    { ms: 100, ground: true, vel: [2, 0], pose: { spread: 0.7, hip: [-0.8, -4.9], chest: [0.4, -7.4], head: [0, 4], nfoot: [-5, -4, 0], ffoot: [4.4, -4, 0], narm: [-8.4, -8.4], farm: [8, -7], tail: [-7.4, -4.4], eye: 'mad', mouth: 'grit', ears: [0.1, 0.2, 0.4, 0.3] },
      fx: layers((back, front) => { fireball(front, 48, -17, 5, 9); embers(front, [[30, -12, 0], [28, -21, 1], [18, -5, 1]]); }) },
    { ms: 240, ground: true, vel: [1, 0], pose: { spread: 0.9, hip: [0, -5.7], chest: [0.4, -8.6], head: [0, 1], nfoot: [-4.4, -4, 0], ffoot: [4, -4, 0], narm: [-6.4, -7], farm: [7, -9], tail: [-7.4, -4.6], eye: 'mad', mouth: 'smile', ears: [-0.3, -0.1, 0.2, 0.1] },
      fx: layers((back, front) => { fireball(front, 58, -17, 3.5, 7); embers(front, [[43, -12, 0], [40, -21, 1]]); }) },
  ],
};

export default [drill, volt, ember];
