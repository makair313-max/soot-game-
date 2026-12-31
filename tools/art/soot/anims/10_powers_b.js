// Unique powers, part B: Ear Copter, Mirror Twin, Echo Pulse.
import { STAND } from './01_ground.js';
import { bakeAnim } from '../lib.js';
import { core, cropRows, W, H, OX, GY } from '../rig.js';
import { C, CHAR } from '../../../../src/art/palette.js';
import { GBuf } from '../../../../src/art/raster.js';
import { drawEar } from '../../../../src/art/soot/ears.js';
import { SootPlayer } from '../../../../src/art/soot/player.js';

const TAU = Math.PI * 2;

// ================================================================ Ear Copter (8)
// His ears are two rotor blades on one hub at the crown of his head, half a turn apart, an eighth of
// a circle further every frame. Flat out they show their full length; pointing at us or away from us
// they are foreshortened. The near one passes in front of his hair, the far one behind his head.
// They rise from his head and bend over flat, so the blades clear his hair and the air ring fits under
// them. After half a turn the picture repeats: [angle, bend, visible length, root x, in front]
const BLADES = [
  [[0.74, 1.05, 12.6, 2.6], [-0.74, -1.05, 12.6, -2.6]],
  [[1, 0.95, 10, 2.2, 1], [-0.42, -0.62, 11.6, -2]],
  [[-0.55, -0.7, 7, 0.6, 1], [0.25, 0.3, 10, 2.2]],
  [[-1, -0.95, 10, -2.2, 1], [0.42, 0.62, 11.6, 2]],
];
const HUB = -8.6; // above the middle of his head

// The live ear springs are far too soft for a rotor, so these ears are drawn straight into the body pixels.
function rotorCore(pose, blades) {
  const c = core(pose), g = new GBuf(W, H), BACK = 2, BODY = 4, FRONT = 6, [mx, my] = c.headAt;
  for (const [angle, bend, len, rx, front] of blades) {
    const grp = front ? FRONT : BACK;
    drawEar(g, mx + rx + OX, my + HUB + GY, angle, bend, grp, grp, { len });
    smooth(g, grp);
  }
  g.stamp(c.rows, c.x + OX, c.y + GY, BODY, BODY);
  const out = Uint8Array.from(g.col), sides = [1, -1, W, -W];
  for (let i = W; i < W * H - W; i++) if (g.col[i] && sides.some((d) => g.col[i + d] && g.grp[i + d] > g.grp[i])) out[i] = C.K; // line where something passes in front
  return { ...c, ...cropRows(out), en: null, ef: null };
}
function smooth(g, grp) { // one-pixel bumps off, one-pixel dents filled
  const own = (i) => (g.grp[i] === grp && g.col[i] ? 1 : 0);
  for (let pass = 0; pass < 2; pass++) for (let i = W + 1; i < W * H - W - 1; i++) {
    const n = own(i - 1) + own(i + 1) + own(i - W) + own(i + W);
    if (own(i) && n <= 1) { g.col[i] = 0; g.z[i] = -1e9; g.grp[i] = 0; }
    else if (!g.col[i] && n >= 3) { const j = own(i - 1) ? i - 1 : i + 1; g.col[i] = g.col[j]; g.z[i] = g.z[j]; g.grp[i] = grp; }
  }
}

// Air ring: a flat ellipse under the ears, behind him. Two bright comets chase each other round it,
// one below each blade: white and two pixels thick at the blade, thin and deeper along the tail.
function airRing(c, turn, y) {
  const rx = 21, ry = 3.6;
  for (let x = -rx; x <= rx; x++) for (const near of [false, true]) {
    const a = Math.acos(x / rx), lag = ((((turn - (near ? a : -a)) / Math.PI) % 1) + 1) % 1; // 0 = at the blade, 1 = end of the tail
    const row = y + Math.round(Math.sin(a) * ry) * (near ? 1 : -1), step = lag < 0.3 ? 1 : lag < 0.5 ? 2 : lag < 0.7 ? 3 : 4;
    c.px(x, row, String(Math.min(4, near ? step : step + 1)));
    if (near && lag > 0.02 && lag < 0.46) c.px(x, row + 1, '3');
  }
}
const PUFFS = [ // born small, swell, thin out and break up; lit from the top left
  ['.11.', '1223', '.34.'],
  ['..11..', '.1222.', '122223', '.3223.', '..44..'],
  ['..11...', '.12221.', '1222223', '3222234', '.34444.'],
  ['.11...', '1221..', '.32221', '..3334'],
];
function downwash(c, i) {
  for (const [start, side] of [[0, 1], [4, -1]]) {
    const t = (i + start) % 8, rows = PUFFS[t * 0.7 | 0];
    if (t > 5) continue;
    const x = side * (3 + t * 1.7), y = 4 + t * 0.7;
    c.stamp(rows, Math.round(x - rows[0].length / 2), Math.round(y - rows.length / 2));
  }
}
const copter = {
  name: 'copter', title: 'Ear Copter', loop: true, ms: 50, vel: [0.8, 1.6], power: 'copter', scarfover: 1,
  frames: Array.from({ length: 8 }, (_, i) => {
    const y = -8 - [0, 0, 1, 1, 1, 1, 0, 0][i], s = Math.sin((i / 8) * TAU), turn = (i * Math.PI) / 4;
    const pose = {
      stand: 1, head: [0, y], chest: [0, y - 13.4], hip: [-0.2 - s * 0.6, y - 7.4], tail: [-8 - s * 0.6, y - 4],
      nfoot: [-4.2 - s * 1.6, y + 1.4 + s, 1], ffoot: [4 - s * 1.6, y + 1.2 - s, 1], nknee: 0.8, fknee: 0.8,
      narm: [-15, y - 10.4 + s], nelb: [-9.6, y - 13], farm: [14.6, y - 19.5 - s], felb: [11.5, y - 13], fpaw: 'open',
      face: 'happy',
    };
    return { pose, core: rotorCore(pose, BLADES[i % 4]), fx: (back, front) => { airRing(back, turn, y - 31); downwash(back, i); return { back, front }; } };
  }),
};

// ================================================================ Mirror Twin (8)
// He swings his arms wide (1), claps (2), and a tall mirror flashes open beside him (3, 4). His
// reflection copies every move, so when Soot takes a step, the twin steps out of the glass (5).
// They bump fists exactly on the mirror line (6), laugh (7), and stand side by side (8).
const LEFT = { narm: [-14.6, -9.4], nelb: [-9.6, -11] }; // near arm swung out low, clear of the scarf
const amazed = { brow: 'high', eye: 'big', mouth: 'joy' };
const mirrorPoses = [
  { ms: 130, vel: [0.8, 0.8], pose: { ...STAND, ...LEFT, head: [-1, -1], chest: [-1, -14], farm: [14, -20], felb: [10.8, -12.6], fpaw: 'open', ears: [-0.5, -0.2, -0.05, 0.2], face: 'bright' } },
  { ms: 170, vel: [0.8, 0.8], pose: { ...STAND, head: [2, 1], chest: [2, -12], hip: [0.6, -7.6], nthigh: 2.3, fthigh: 2.3, narm: [15.4, -11], nelb: [6, -10.6], npaw: 'flat', farm: [16, -14.4], felb: [12, -10.4], order: { narm: 14, farm: 13 }, ears: [-0.1, 0.1, 0.5, 0.5], face: { brow: 'set', eye: 'firm', mouth: 'smirk' } } },
  { ms: 70, vel: [1.6, 3], pose: { ...STAND, ...LEFT, head: [-1, 0], chest: [-1, -13], farm: [14.4, -21], felb: [11.4, -13], fpaw: 'open', ears: [-0.75, -0.3, -0.1, 0.1], face: amazed } },
  { ms: 130, vel: [0.8, 0.8], pose: { ...STAND, ...LEFT, farm: [14, -18.6], felb: [11, -12], fpaw: 'open', ears: [-0.45, -0.15, 0.1, 0.3], face: amazed } },
  { ms: 110, vel: [0.6, 0.6], pose: { ...STAND, narm: [-13.6, -10], nelb: [-8.4, -11.2], head: [2, 0], chest: [2, -13], hip: [0.6, -8.4], nfoot: [-3.8, -4, 0], ffoot: [10.4, -5.4, 7], fknee: [7, -7.8], farm: [14.4, -20], felb: [12.4, -13.6], tail: [-8, -6.4], ears: [-0.5, -0.2, 0, 0.2], face: 'bright' } },
  { ms: 170, vel: [0.6, 0.6], pose: { ...STAND, head: [2, 0], chest: [2, -13], hip: [1.4, -8], ffoot: [7.4, -4, 0], fknee: [6.6, -6.6], narm: [-9, -10], farm: [15.6, -14], felb: [11, -11], tail: [-8, -5.6], ears: [-0.3, -0.1, 0.35, 0.4], face: 'happy' } },
  { ms: 170, vel: [0.3, 0.3], pose: { ...STAND, head: [0, -1], chest: [0, -14], farm: [13.8, -19], felb: [11, -12.4], ears: [-0.4, -0.16, 0.3, 0.4], face: 'happy' } },
  { ms: 320, pose: { ...STAND, face: 'normal' } },
];

// The twin is really Soot: same poses, same ear and scarf physics, same compositor, flipped like in
// a mirror. Only his fur, face and shorts are swapped for shades of blue glass with a bright rim; he
// keeps the silver scarf. Two stripes of light lie across him and slide on from frame to frame.
const GLASS = { K: 'o', D: 's', M: 'h', N: '3', R: '1', d: 's', e: 'h', f: '3', P: '4', p: 'h', A: '3', a: 'h', W: '1', m: '5', t: '4', X: '2', Y: '3', Z: 'h', C: '1', c: '2', q: 's' };
const SHEEN = { s: '3', h: '2', 3: '1', 2: '1', S: '1' };
const TWIN_X = 35;
let twinPixels = null;
function twinFrame(i) {
  if (!twinPixels) {
    const pl = new SootPlayer(bakeAnim({ name: 'twin', loop: false, ground: true, frames: mirrorPoses })), seen = [];
    for (let k = 0; k < 240; k++) pl.sim();
    while (!pl.done) { (seen[pl.i] ||= []).push(pl.pixels()); pl.step(); }
    twinPixels = seen.map((q) => q[q.length >> 1]);
  }
  return twinPixels[i];
}
function twin(c, i, light, back = 0, clip = () => true) { // back = how far behind his place he still is
  const px = twinFrame(i);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const own = CHAR[px[y * W + x]];
    let ch = own === '.' ? null : GLASS[own] || own;
    const X = TWIN_X + back - (x - OX), Y = y - GY;
    if (!ch || !clip(X, Y)) continue;
    const band = X + Y - light;
    if (((band >= 0 && band < 5) || (band >= 7 && band < 9)) && !'WAaPK'.includes(own)) ch = SHEEN[ch] || ch;
    c.px(X, Y, ch);
  }
}
// The mirror: a tall pane of dark glass with cut corners and a bright rim.
const TOP = -50;
const inPane = (x, y, hw) => y >= TOP && y <= -1 && Math.abs(x) <= hw - Math.max(0, TOP + 5 - y, y + 6); // hw = half its width
function pane(c, x0, hw) {
  for (let y = TOP; y <= -1; y++) for (let x = -hw; x <= hw; x++) {
    if (!inPane(x, y, hw)) continue;
    const rim = !inPane(x - 1, y, hw) || !inPane(x + 1, y, hw) || !inPane(x, y - 1, hw) || !inPane(x, y + 1, hw);
    const bevel = !rim && (!inPane(x - 2, y, hw) || !inPane(x + 2, y, hw) || !inPane(x, y - 2, hw) || !inPane(x, y + 2, hw));
    const gleam = (x + y + 200) % 40;
    c.px(x0 + x, y, rim ? '1' : bevel ? '3' : gleam < 5 || (gleam > 6 && gleam < 9) ? '5' : 'o');
  }
}
const DIAMONDS = [['.3.', '313', '.3.'], ['..3..', '..1..', '31113', '..1..', '..3..']];
const twinkle = (c, x, y, k) => { const r = DIAMONDS[k]; c.stamp(r, x - (r.length >> 1), y - (r.length >> 1)); };
// A mirror seen edge on: a tall bright sliver, pointed at both ends, with a short cross flare.
function sliver(c, x) {
  for (let y = TOP; y <= -1; y++) {
    const d = Math.abs(y - TOP / 2);
    c.px(x, y, d > 20 ? '3' : '1');
    if (d <= 15) for (const k of [-1, 1]) c.px(x + k, y, d <= 7 ? '1' : d <= 11 ? '2' : '3');
    if (d <= 8) for (const k of [-2, 2]) c.px(x + k, y, d <= 2 ? '1' : '3');
  }
  for (let k = 3; k <= 8; k++) for (const q of [-k, k]) c.px(x + q, TOP / 2, k < 6 ? '1' : '3');
}
// A burst of light: a star with long and short points, white inside, for the clap and the fist bump.
function burst(c, x, y, r) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j), a = ((Math.atan2(j, i) / TAU) * 8 + 8) % 8, k = Math.round(a), off = Math.abs(a - k) * 2;
    const tip = k % 2 ? r * 0.72 : r, edge = tip - (tip - r * 0.4) * Math.sqrt(off);
    if (d <= edge) c.px(x + i, y + j, d > edge - 1.6 && d > 2 ? '3' : '1');
  }
}
// Splinters of the mirror, flying off when it has done its work.
const SHARDS = [['..1', '.13', '133', '33.'], ['1..', '113', '.33'], ['.1', '13', '3.'], ['11.', '.13', '..3']];
const shards = (c, list) => list.forEach(([x, y, k]) => c.stamp(SHARDS[k], x, y));
const mirrorFx = [
  null,
  (b) => { burst(b, 17, -12, 11); },
  (b) => { sliver(b, TWIN_X + 1); twinkle(b, TWIN_X - 11, -38, 0); twinkle(b, TWIN_X + 9, -42, 0); },
  (b) => { pane(b, TWIN_X + 1, 17); twin(b, 3, 8, 1, (x, y) => inPane(x - TWIN_X - 1, y, 15)); },
  (b) => { pane(b, TWIN_X + 9, 9); twin(b, 4, 14, 2); },
  (b) => { twin(b, 5, 20); burst(b, 17, -15, 8); shards(b, [[50, -48, 0], [57, -36, 1], [60, -24, 2], [40, -52, 2]]); },
  (b) => { twin(b, 6, 26); shards(b, [[61, -32, 2], [54, -51, 2]]); twinkle(b, 17, -36, 1); },
  (b) => { twin(b, 7, 32); twinkle(b, 54, -38, 1); },
];
const mirror = {
  name: 'mirror', title: 'Mirror Twin', loop: false, power: 'mirror', ground: true, scarfover: 1, edge: 'o',
  frames: mirrorPoses.map((f, i) => ({ ...f, fx: mirrorFx[i] && ((back, front) => { mirrorFx[i](back, front); return { back, front }; }) })),
};

// ================================================================ Echo Pulse (8)
// He draws the air in (1) and rises on his toes with a full chest (2), then whips round to the side
// and shouts through his cupped paws (3 to 6). The force of it blows his ears and scarf back. He
// comes down from it with his eyes shut (7) and stands there, proud of himself (8).
const shout = (dx, dy, ear, mouth) => ({
  ...STAND, view: 'side', neck: 0.12, stand: 1, hip: [-0.6, -8.6], chest: [2 + dx, -13 + dy * 0.6], head: [3 + dx, dy],
  spread: 0.74, order: { narm: 14, farm: 13 },
  narm: [12.8 + dx, -14.4 + dy], nelb: [7.4 + dx, -9.4 + dy], npaw: 'open', farm: [16.6 + dx, -17 + dy], felb: [13 + dx, -10.4 + dy], fpaw: 'open',
  nfoot: [-6.4, -4, 0], ffoot: [5.4, -4, 0], tail: [-9, -6], ears: [ear, -0.2, ear + 0.45, -0.2], face: { brow: 'set', eye: 'firm', mouth },
});
const echoPoses = [
  { ms: 130, vel: [1, 0.8], pose: { ...STAND, head: [-1, 0], chest: [-1, -13], narm: [-12, -10], nelb: [-8.4, -12], farm: [10.4, -8.4], felb: [9.4, -11.6], ears: [-0.1, 0, 0.35, 0.3], face: { brow: 'up', eye: 'open', mouth: 'small' } } },
  { ms: 260, vel: [1.4, 1.4], pose: { ...STAND, head: [-2, -4], chest: [0, -17], hip: [0.8, -11], nfoot: [-4.6, -7, 1], ffoot: [3.6, -7, 1], narm: [-12.8, -12.4], nelb: [-9.6, -15.6], farm: [10.6, -11], felb: [10.4, -15.4], tail: [-8.2, -7.6], ears: [-0.55, -0.3, -0.05, -0.1], face: { brow: 'set', eye: 'shut', mouth: 'small' } } },
  { ms: 60, vel: [2.6, 1.6], pose: shout(1, 1, -1.5, 'laugh') },
  { ms: 80, vel: [3, 1.6], pose: shout(0, 0, -1.5, 'laugh') },
  { ms: 80, vel: [3, 1.6], pose: shout(1, 0, -1.25, 'laugh') },
  { ms: 90, vel: [3, 1.6], pose: shout(0, 0, -1.4, 'laugh') },
  { ms: 120, vel: [1, 0.3], pose: { ...STAND, head: [1, 1], chest: [1, -12], hip: [0.4, -7.6], narm: [-11.4, -10.8], farm: [11.6, -8.6], felb: [9.8, -10.4], ears: [-0.7, -0.35, 0.3, 0.3], face: { brow: 'up', eye: 'arc', mouth: 'grin' } } },
  { ms: 330, pose: { ...STAND, face: 'normal' } },
];
// One sound wave: a crescent opening away from his mouth, a touch upward, thick in the middle and
// pointed at both ends, with a white front edge. It keeps its place on the circle and only grows.
const MOUTH = [13, -18], AIM = -0.13;
function wave(c, r, thick, open, [lead, mid, trail]) {
  for (let y = -r - 1; y <= r + 1; y++) for (let x = 0; x <= r + 1; x++) {
    const px = x + 0.5, py = y + 0.5, d = Math.hypot(px, py), a = Math.abs(Math.atan2(py, px) - AIM) / open, t = r + 0.3 - d;
    const w = thick * (1 - a * a);
    if (a <= 1 && t >= 0 && t < Math.max(1, w)) c.px(MOUTH[0] + x, MOUTH[1] + y, t < 1 ? lead : t < w - 1 ? mid : trail);
  }
}
// Air rushing into his mouth: three short strokes that point at it, bright toward him.
function gulp(c, x, y, r) {
  for (const [a, more] of [[-0.8, 0], [-0.25, 3], [0.3, 1]]) for (let k = 0; k < 7; k++) c.px(x + Math.cos(a) * (r + more + k), y + Math.sin(a) * (r + more + k), k < 2 ? '1' : k < 5 ? '2' : '4');
}
const FRESH = ['1', '2', '3'], SPENT = ['2', '3', '4'], LAST = ['3', '4', '4'];
const echoFx = [
  (b) => gulp(b, 2, -18, 17),
  (b) => gulp(b, 1, -22, 13),
  (b) => wave(b, 11, 3, 0.8, FRESH),
  (b) => wave(b, 20, 4, 0.74, FRESH),
  (b) => { wave(b, 29, 4, 0.68, FRESH); wave(b, 13, 3, 0.7, FRESH); },
  (b) => { wave(b, 38, 4, 0.6, SPENT); wave(b, 22, 4, 0.72, FRESH); },
  (b) => { wave(b, 47, 3, 0.5, LAST); wave(b, 31, 3, 0.64, SPENT); },
  null,
];
const echo = {
  name: 'echo', title: 'Echo Pulse', loop: false, power: 'echo', ground: true, scarfover: 1, headJump: 9, // he whips forward out of the deep breath
  frames: echoPoses.map((f, i) => ({ ...f, fx: echoFx[i] && ((back, front) => { echoFx[i](back, front); return { back, front }; }) })),
};

export default [copter, mirror, echo];
