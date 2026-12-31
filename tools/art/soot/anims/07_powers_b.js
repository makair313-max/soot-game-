// Unique powers, part B: Ear Copter, Mirror Twin, Echo Pulse.
import { bakeAnim } from '../lib.js';
import { core, cropRows, W, H, OX, GY } from '../rig.js';
import { C, CHAR } from '../../../../src/art/palette.js';
import { GBuf } from '../../../../src/art/raster.js';
import { drawEar } from '../../../../src/art/soot/ears.js';
import { SootPlayer } from '../../../../src/art/soot/player.js';

const TAU = Math.PI * 2;
const turnTo = (a) => ((a % TAU) + TAU) % TAU; // angle wrapped to 0..2 pi

// ================================================================ Ear Copter (8)
// One full turn of the rotor per loop, 45 degrees a frame, each ear a blade. A blade rides high
// while it passes behind the head and low while it passes in front. The ears keep their length:
// when the rotor points at the viewer they cross over the head instead, which looks foreshortened.
// The two blades look the same, so half a turn (4 frames) repeats: [near ear, far ear, front blade,
// how far the ear roots slide to the hub in the middle, how far the hub lifts]
const NEAR = 3, FAR = 2;
const BLADES = [
  [[-0.95, -0.5], [0.95, 0.5], NEAR],            // square to us: both blades flat out
  [[-1.2, -0.25], [0.72, 0.3], NEAR],            // left blade comes forward (low), right one goes back (high)
  [[1.05, 0.1], [-0.75, -0.1], NEAR, 1.4, 0.6],  // pointing at us: they cross over his head
  [[-0.72, -0.3], [1.2, 0.25], FAR],             // right blade in front (low), left one at the back (high)
];

// The live ear springs are far too soft for a rotor (they would smear 45 degree steps into a slow
// flap), so here the same ears are drawn straight into the body pixels and the springs sit it out.
function rotorCore(pose, [near, far, frontBlade, slide = 0, lift = 0]) {
  const c = core(pose), g = new GBuf(W, H), FRONT = 3, BACK = 2;
  const ear = (which, grp) => {
    const [bx, by] = which === NEAR ? c.en : c.ef, [a, bend] = which === NEAR ? near : far;
    drawEar(g, bx + OX + (which === NEAR ? slide : -slide), by + GY - lift, a, bend, grp, grp); shave(g, grp);
  };
  ear(NEAR + FAR - frontBlade, BACK); ear(frontBlade, FRONT);
  g.stamp(c.rows, c.x + OX, c.y + GY, 4, 4);
  const out = Uint8Array.from(g.col), sides = [1, -1, W, -W], isEar = (i) => g.grp[i] === FRONT || g.grp[i] === BACK;
  for (let i = W; i < W * H - W; i++) if (isEar(i) && sides.some((d) => g.col[i + d] && g.grp[i + d] > g.grp[i])) out[i] = C.K; // line where something passes in front
  const covered = (x, y) => [0, ...sides].some((d) => g.col[(y + GY) * W + x + OX + d]); // Soot or his outline is here
  return { ...c, ...cropRows(out), en: null, ef: null, covered };
}
function shave(g, grp) { // one-pixel bumps off, one-pixel dents filled
  const own = (i) => (g.grp[i] === grp && g.col[i] ? 1 : 0);
  for (let pass = 0; pass < 2; pass++) for (let i = W + 1; i < W * H - W - 1; i++) {
    const n = own(i - 1) + own(i + 1) + own(i - W) + own(i + W);
    if (own(i) && n <= 1) { g.col[i] = 0; g.z[i] = -1e9; g.grp[i] = 0; }
    else if (!g.col[i] && n >= 3) { const j = own(i - 1) ? i - 1 : i + 1; g.col[i] = g.col[j]; g.z[i] = g.z[j]; g.grp[i] = grp; }
  }
}

const hover = [0, 0, -1, -1, -1, 0, 0, 0];     // gentle rise and fall
const sway = [0, 0.7, 1, 0.7, 0, -0.7, -1, -0.7]; // legs swing like a pendulum

// Rotor ring: with each blade a comet-shaped arc runs round a flat ellipse, thick and bright on
// the near side, deeper on the far side, thinning out along its tail. It lies behind him, so
// nothing ever cuts across the ears or the face.
function rotor(c, i, y, covered) {
  const rx = 22.5, ry = 6.6, inside = (px, py) => (px / rx) ** 2 + (py / ry) ** 2 < 1, dots = new Map();
  for (let py = -6; py <= 6; py++) for (let px = -22; px <= 22; px++) {
    if (!inside(px, py) || covered(px, y + py)) continue;
    const lag = (turnTo(i * (Math.PI / 4) - Math.atan2(-py / ry, px / rx)) % Math.PI) / 2; // 0 = head of the arc, 1 = end of its tail
    if (lag > 1) continue;
    const near = py > 0, edge = !inside(px + 1, py) || !inside(px - 1, py) || !inside(px, py + 1) || !inside(px, py - 1);
    const inner = !edge && (near ? lag < 0.8 && (!inside(px, py + 2) || !inside(px + 2 * Math.sign(px), py)) : lag < 0.4 && !inside(px, py - 2));
    if (edge || inner) dots.set(px + ',' + py, [px, py, near ? (inner ? '1' : '4') : inner ? '3' : lag < 0.5 ? '4' : '5']);
  }
  for (const [key, first] of dots) { // leave out crumbs that an ear has cut off from the arc
    const part = new Set([key]), todo = [first];
    while (todo.length) { const [x, yy] = todo.pop(); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const k = `${x + dx},${yy + dy}`; if (dots.has(k) && !part.has(k)) { part.add(k); todo.push(dots.get(k)); } } }
    if (part.size > 5) c.px(first[0], y + first[1], first[2]);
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
    const x = side * (3 + t * 1.7), y = 5 + t * 0.7;
    c.stamp(rows, Math.round(x - rows[0].length / 2), Math.round(y - rows.length / 2));
  }
}

const copter = {
  name: 'copter', title: 'Ear Copter', loop: true, ms: 50, vel: [0, 0.6], power: 'copter',
  frames: hover.map((dy, i) => {
    const s = sway[i], y = -2 + dy, pose = {
      head: [0, y], chest: [0.4 + s * 0.1, -9.2 + y], hip: [0.5 + s * 0.35, -5.6 + y],
      nfoot: [-3.4 + s * 1.3, 0.8 + y, 1], ffoot: [4 + s * 1.3, 0.6 + y, 1],
      nknee: 0.6, fknee: 0.6,
      narm: [-9.6, -14.2 + y + s * 0.6], farm: [10.2, -14 + y - s * 0.6], nelb: 1, felb: -1,
      tail: [-5.6 + s * 0.2, -4.2 + y],
      ears: [-1.2, -0.1, 1.2, 0.1], eye: 'happy', mouth: 'open',
    };
    const { covered, ...body } = rotorCore(pose, BLADES[i % 4]);
    return {
      pose, core: body,
      fx: (back, front) => { rotor(back, i, -28 + y, covered); downwash(back, i); return { back, front }; },
    };
  }),
};

// ================================================================ Mirror Twin (8)
const gather = { head: [0, 1], hip: [0.5, -5.2], chest: [0.5, -8], order: { narm: 13, farm: 13 }, tail: [-7.2, -4.2] };
const flung = { head: [0, -1], hip: [0.5, -6.4], chest: [0.5, -10.2], tail: [-6.4, -6], eye: 'wide', mouth: 'open' };
const rise = { head: [0, -1], chest: [0.5, -10], hip: [0.5, -6.2] };
// both paws (2 x 2 pixels each) catch the light of the gem above them
const lit = (nx, fx, y) => [nx, fx].flatMap((x) => [[x, y, 'C'], [x + 1, y, 'C'], [x, y + 1, 'R'], [x + 1, y + 1, 'R']]);
// Soot waves with his far paw and the twin with the opposite one, like a reflection.
const mirrorSoot = [
  { ms: 130, pose: { ...gather, narm: [0, -5], farm: [3, -5], nelb: -2, felb: 2, eye: 'open', look: [0, 1], mouth: 'calm', ears: [-0.35, -0.1, 0.35, 0.1] }, touch: lit(-1, 2, -6) },
  { ms: 220, pose: { ...gather, head: [0, 2], hip: [0.5, -4.7], chest: [0.5, -7.1], narm: [-2, -4], farm: [5, -4], nelb: -1.6, felb: 1.6, eye: 'closed', mouth: 'grit', ears: [-0.9, -0.3, 0.9, 0.3], tail: [-7.2, -4.5] }, touch: lit(-3, 4, -5) },
  { ms: 70, pose: { ...flung, head: [0, 0], chest: [0.5, -9.6], hip: [0.5, -6.1], narm: [-10.4, -12.6], farm: [11, -12.6], nelb: -0.9, felb: -0.6, ears: [-0.5, -0.4, 0.5, 0.4] } },
  { ms: 100, pose: { ...flung, narm: [-10.4, -14.6], farm: [11, -14.6], nelb: 0.8, felb: -0.8, ears: [-0.1, 0.1, 0.1, -0.1] } },
  { ms: 130, pose: { narm: [-9.8, -6.4], farm: [10.4, -6.4], nelb: -0.6, felb: 0.6, tail: [-6.8, -4.2], eye: 'open', look: [-1, 0], mouth: 'smile', ears: [-0.45, -0.2, 0.05, 0] } },
  { ms: 190, pose: { ...rise, farm: [9.8, -15.8], felb: -1.8, eye: 'happy', mouth: 'smile', ears: [-0.42, -0.16, 0.42, 0.16] } },
  { ms: 170, pose: { farm: [11.8, -12], felb: -1.2, eye: 'happy', mouth: 'smile', ears: [-0.24, -0.1, 0.12, 0.05] } },
  { ms: 320, pose: { farm: [10.2, -14.4], felb: -1.8, eye: 'open', mouth: 'smile', ears: [-0.18, -0.05, 0.3, 0.12] } },
];
const mirrorTwin = mirrorSoot.map((f, i) => {
  const p = f.pose, look = p.look && [-p.look[0], p.look[1]]; // they look at each other
  if (i < 5) return { ...f, pose: { ...p, ...(look && { look }), ...(i === 4 && { farm: [6.6, -5.6], felb: 0 }) } };
  return { ms: f.ms, pose: { ...p, farm: [5.6, -5.6], felb: 0, narm: [1 - p.farm[0], p.farm[1]], nelb: -p.felb, ears: [-p.ears[2], -p.ears[3], -p.ears[0], -p.ears[1]] } };
});

// The twin is really Soot: same poses, same ears and scarf physics, same compositor. Only his
// palette characters are swapped for the five mirror shades.
const SILVER = { K: '5', D: '3', M: '2', R: '1', P: '4', p: '4', A: '1', a: '2', W: '1', S: '5', s: '5', L: '3', o: '5', C: '1', c: '2', q: '3', m: '5', t: '4' };
let twinPixels = null;
function twinFrame(i) {
  if (!twinPixels) {
    const a = bakeAnim({ name: 'twin', loop: false, ground: true, frames: mirrorTwin }), pl = new SootPlayer(a), seen = [];
    for (let k = 0; k < 240; k++) pl.sim();
    while (!pl.done) { (seen[pl.i] ||= []).push(pl.pixels()); pl.step(); }
    twinPixels = seen.map((s) => s[s.length >> 1]);
  }
  return twinPixels[i];
}
// He forms from the bright sliver outward: solid around the middle, the rest only an outline with
// a dithered filling, then complete.
const TWIN_X = -31;
function twin(c, i, half = false) {
  const px = twinFrame(i), map = mirrorTwin[i].pose.eye === 'happy' ? { ...SILVER, A: '5' } : SILVER;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const src = CHAR[px[y * W + x]], ch = map[src], X = x - OX, Y = y - GY;
    if (!ch) continue;
    const thin = half && Math.abs(X - 0.5) > 5 && !'KoAaWSsL'.includes(src);
    if (!thin) c.px(X + TWIN_X, Y, ch);
    else if (!((X + Y) & 1)) c.px(X + TWIN_X, Y, ch < '3' ? '3' : ch);
  }
}
const DIAMONDS = [
  ['.5.', '515', '.5.'],
  ['..5..', '.515.', '51125', '.535.', '..5..'],
  ['...5...', '..515..', '.51125.', '5112235', '.52335.', '..535..', '...5...'],
];
const diamond = (c, x, y, k) => { const r = DIAMONDS[k]; c.stamp(r, x - (r.length >> 1), y - (r.length >> 1)); };
// A mirror seen edge on: a tall bright sliver, pointed at both ends, with a short cross flare.
function sliver(c, x) {
  for (let y = -39; y <= -1; y++) {
    const d = Math.abs(y + 20);
    c.px(x, y, d > 16 ? '3' : '1');
    if (d <= 11) for (const k of [-1, 1]) c.px(x + k, y, d <= 5 ? '1' : d <= 8 ? '2' : '3');
    if (d <= 6) for (const k of [-2, 2]) c.px(x + k, y, d <= 1 ? '1' : '5');
  }
  for (let k = 3; k <= 7; k++) for (const q of [-k, k]) c.px(x + q, -20, k < 5 ? '1' : k < 7 ? '3' : '5');
}
const mirrorFx = [
  (b, f) => diamond(f, 1, -9, 1),
  (b, f) => diamond(f, 1, -8, 2),
  (b, f) => { sliver(b, TWIN_X); diamond(b, -39, -30, 0); diamond(b, -22, -33, 0); },
  (b, f) => { twin(b, 3, true); diamond(b, -45, -27, 1); diamond(b, -15, -33, 0); },
  (b, f) => { twin(b, 4); diamond(b, -45, -24, 1); diamond(b, -15, -32, 1); },
  (b, f) => { twin(b, 5); diamond(b, -46, -27, 1); diamond(b, -15, -33, 0); },
  (b, f) => { twin(b, 6); diamond(b, -15, -31, 1); diamond(b, -45, -33, 0); },
  (b, f) => { twin(b, 7); diamond(b, -45, -29, 0); },
];
const mirror = {
  name: 'mirror', title: 'Mirror Twin', loop: false, power: 'mirror', ground: true,
  frames: mirrorSoot.map((f, i) => ({ ...f, vel: i < 5 ? [0.3, 0.2] : [0.2, 0.3], fx: (back, front) => { mirrorFx[i](back, front); return { back, front }; } })),
};

// ================================================================ Echo Pulse (8)
// Paws cupped beside his mouth, elbows out.
const call = { head: [1, 0], hip: [0.5, -5.8], chest: [1, -9], narm: [-3, -14], farm: [6, -14], nelb: 3.4, felb: -3.4, order: { narm: 30, farm: 29 }, tail: [-6.6, -5.4], mouth: 'open' };
// light paws, a dark line between near paw and cheek, and a gap inside the near elbow
const palms = (nx, fx, y) => [...[nx, fx].flatMap((x) => [[x, y, 'R'], [x + 1, y, 'R'], [x, y + 1, 'R'], [x + 1, y + 1, 'R']]), [nx - 1, y, 'K'], [nx - 1, y + 3, 'K']];
const echoPose = [
  { ms: 150, pose: { head: [-1, 0], hip: [0.8, -6], chest: [0.4, -9.4], narm: [-6, -6.2], farm: [5.6, -5.8], nelb: -0.6, eye: 'open', mouth: 'calm', ears: [-0.7, -0.3, -0.45, -0.2] } },
  { ms: 240, pose: { head: [-1, -2], hip: [0.5, -6.7], chest: [1.8, -11], narm: [-5.6, -7.6], farm: [6.6, -7.6], nelb: -1.2, felb: -0.8, tail: [-6.8, -5.4], eye: 'closed', mouth: 'calm', ears: [-1.3, -0.3, -0.75, -0.35] } },
  { ms: 80, vel: [1.4, 0.2], pose: { ...call, head: [2, 1], hip: [0.5, -5.4], chest: [1.8, -8.2], narm: [-2, -13], farm: [7, -13], eye: 'wide', ears: [0.7, 0.4, 1.35, 0.5] }, touch: palms(-3, 6, -14) },
  { ms: 80, vel: [1.4, 0.2], pose: { ...call, eye: 'wide', ears: [0.15, 0.25, 0.85, 0.35] }, touch: palms(-4, 5, -15) },
  { ms: 80, vel: [1.4, 0.2], pose: { ...call, eye: 'open', ears: [0.4, 0.25, 1.1, 0.35] }, touch: palms(-4, 5, -15) },
  { ms: 80, vel: [1.4, 0.2], pose: { ...call, eye: 'open', ears: [0, 0.2, 0.75, 0.35] }, touch: palms(-4, 5, -15) },
  { ms: 110, vel: [0.8, 0.3], pose: { narm: [-6.4, -7], farm: [6.8, -7], nelb: -0.6, felb: 0.6, eye: 'open', mouth: 'calm', ears: [0, 0.1, 0.95, 0.35] } },
  { ms: 340, pose: { head: [1, 0], chest: [0.9, -9], eye: 'open', look: [1, 0], mouth: 'smile', ears: [-0.2, -0.05, 0.95, 0.35] } },
];
// Sound rings around his head, 2 px wide: a bright leading edge and a softer trailing edge, both
// paler than the scarf. A ring keeps the same three arcs all its life and only grows, so the eye
// can follow it outward. The ears fill the top of a small ring, so it starts as a pair of brackets.
// The side arcs end above the scarf. dash = [on, off] pixels.
const SMALL = [[1, 13], [179, 13]], RING = [[14, 24], [90, 33], [166, 24]]; // arcs: middle and half length in degrees, 0 = ahead, 90 = above
function wave(c, arcs, radius, [lead, trail], dash = null) {
  const cx = 1.5, cy = -18.5, r = radius + 0.35, dots = new Map(), has = (x, y) => (dots.has(x + ',' + y) ? 1 : 0);
  for (let y = Math.floor(cy - r - 1); y <= -2; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy);
    if (d > r || d <= r - 2) continue;
    const a = (Math.atan2(-dy, dx) * 180) / Math.PI, off = ([m]) => Math.abs(((a - m + 540) % 360) - 180);
    const arc = arcs.find((q) => off(q) < q[1]);
    if (!arc) continue;
    if (dash) { // whole dashes only, counted outward from the middle of the arc
      const along = (off(arc) * Math.PI * radius) / 180, k = Math.round(along / (dash[0] + dash[1])), mid = k * (dash[0] + dash[1]);
      if (Math.abs(along - mid) > dash[0] / 2 || ((mid + dash[0] / 2) * 180) / Math.PI / radius > arc[1]) continue;
    }
    dots.set(x + ',' + y, [x, y, d > r - 1 ? lead : trail]);
  }
  for (const [x, y, ch] of dots.values()) if (has(x - 1, y) + has(x + 1, y) + has(x, y - 1) + has(x, y + 1) > 1) c.px(x, y, ch); // no loose pixels at the ends
}
const echoFx = [ // two pulses, one every second frame, each moving out about 6 px a frame
  null, null,
  (b) => { wave(b, SMALL, 16, ['1', '3']); },
  (b) => { wave(b, RING, 23, ['1', '3']); },
  (b) => { wave(b, RING, 29, ['2', '3']); wave(b, SMALL, 16, ['1', '3']); },
  (b) => { wave(b, RING, 34, ['3', '4'], [6, 4]); wave(b, RING, 23, ['1', '3']); },
  (b) => { wave(b, RING, 39, ['4', '5'], [4, 7]); wave(b, RING, 29, ['3', '4'], [5, 3]); },
  null,
];
const echo = {
  name: 'echo', title: 'Echo Pulse', loop: false, power: 'echo', ground: true, vel: [0.3, 0.4],
  frames: echoPose.map((f, i) => ({ ...f, fx: echoFx[i] ? (back, front) => { echoFx[i](back, front); return { back, front }; } : undefined })),
};

export default [copter, mirror, echo];
