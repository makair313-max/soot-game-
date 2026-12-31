// Acted feelings, part two: angry, determined, shocked, tired, relieved, laughing.
// Each one starts from STAND, gets into the feeling in a few quick frames, then loops from `loopFrom`.
import { core } from '../rig.js';
import { STAND } from './01_ground.js';

const S = STAND;
const emote = (name, title, loopFrom, frames, more = {}) => ({ name, title, group: 'emote', loop: true, loopFrom, ground: true, scarfover: 1, frames, ...more });
const behind = (draw) => (back, front) => { draw(back); return { back, front }; };
// An arm whose paw lies on his forehead or scarf, while the rest of it passes behind them:
// drawn once in front and once behind, and `where(x, y)` picks the pixels that belong in front.
// The scarf gets a dark line on either side of the paw.
function pawOver(pose, arm, where) {
  const a = core({ ...pose, order: { [arm]: 30 } }), b = core({ ...pose, order: { [arm]: 14 } }), rows = b.rows.map((r) => [...r]);
  const front = (i, j) => !!a.rows[j]?.[i] && a.rows[j][i] !== b.rows[j][i] && where(b.x + i, b.y + j);
  rows.forEach((r, j) => r.forEach((ch, i) => {
    if (front(i, j)) r[i] = a.rows[j][i];
    else if ('SLs'.includes(ch) && front(i - 1, j) !== front(i + 1, j)) r[i] = 'o';
  }));
  return { pose, core: { ...b, rows: rows.map((r) => r.join('')) } };
}
// A paw that tells the story: the near one gets a lit edge against his dark fur, the far one is
// painted as bright as the near one.
function litPaw(pose, arm = 'narm') {
  const c = core(pose), [px, py] = pose[arm], at = (i, j) => c.rows[j]?.[i];
  const lit = (ch, i, j) => (arm === 'farm' ? (ch === 'M' ? 'N' : ch) : ch === 'N' && (at(i, j - 1) !== 'N' || at(i - 1, j) === 'M') ? 'R' : ch);
  return { pose, core: { ...c, rows: c.rows.map((r, j) => [...r].map((ch, i) => (Math.hypot(c.x + i + 0.5 - px, c.y + j + 0.5 - py) < 3.2 ? lit(ch, i, j) : ch)).join('')) } };
}
// Little clouds, lit from the top left: breath from his mouth (in front), dust from his foot (behind).
const sigh = (art, x, y) => (back, front) => { front.stamp(art, x, y); return { back, front }; };
const dust = (art, x, y) => behind((b) => b.stamp(art, x, y));
const HUFF = ['.22..', '23332', '.3344'];
const PUFF = ['...22....', '.222233..', '222233334', '.23334444'], PUFF2 = ['.22......', '2233..2..', '.33..2334', '......34.'];

// ---- angry: leans in with both fists clenched and thumps the ground, the way real rabbits do ----
const MAD = { ...S, hip: [-1, -8], chest: [1.8, -13], head: [3, 1], nfoot: [-5, -4, 0], ffoot: [5, -4, 0], narm: [-13, -9], nelb: [-10.5, -12.2], farm: [14, -8], felb: [13, -12.5], tail: [-9.5, -4.6], ears: [-1.2, 0.1, -0.5, -0.5], face: 'angry' };
const LIFT = { ...MAD, hip: [-1.5, -8.4], chest: [1.4, -13.6], head: [3, 0], ffoot: [9, -5.4, 7], fknee: [7.5, -9.5], narm: [-14, -10], nelb: [-10.5, -12.4], farm: [17, -17], felb: [12.5, -12.8], ears: [-1, 0, -0.35, -0.5] };
const SLAM = { ...MAD, hip: [-0.5, -7.4], chest: [2, -12], head: [3, 2], ffoot: [6, -4, 0], narm: [-13, -8], nelb: [-10.5, -11.5], farm: [15, -7], felb: [13.5, -11.5], ears: [-1.4, 0.2, -0.7, -0.5] };
const angry = emote('angry', 'Angry', 2, [
  { ms: 120, vel: [0.9, 1.7], pose: { ...S, chest: [0, -14], head: [0, -1], narm: [-10, -10], farm: [10, -9], ears: [-0.6, 0, -0.1, -0.1], face: 'angry' } },
  { ms: 260, vel: [0.9, 1.7], ...litPaw(MAD, 'farm') },
  { ms: 110, ...litPaw(LIFT, 'farm') },
  { ms: 100, ...litPaw(SLAM, 'farm'), fx: dust(PUFF, 16, -5) },
  { ms: 90, ...litPaw(LIFT, 'farm'), fx: dust(PUFF2, 19, -6) },
  { ms: 100, ...litPaw(SLAM, 'farm'), fx: dust(PUFF, 16, -5) },
  { ms: 110, ...litPaw(MAD, 'farm'), fx: dust(PUFF2, 19, -6) },
  { ms: 480, ...litPaw({ ...MAD, head: [4, 1] }, 'farm') },
], { vel: [0.7, 1] });

// ---- determined: pulls his scarf tight, plants his feet and raises a fist ----
const GRAB = { ...S, hip: [0, -7.6], chest: [0, -12.2], head: [0, 1], narm: [-12, -14.5], nelb: [-10, -10], farm: [11.5, -14.5], felb: [11.5, -9.5], tail: [-10, -5], face: { brow: 'set', eye: 'lid', mouth: 'firm' } };
const HERO = { ...S, hip: [0, -8], chest: [0.5, -13.6], head: [1, -1], nfoot: [-6, -4, 0], ffoot: [6.5, -4, 0], narm: [-13, -9], nelb: [-10.5, -12.6], farm: [15, -21], felb: [13.5, -12.5], tail: [-10.5, -4.6], ears: [-0.2, 0, 0.12, -0.15], face: 'determined' };
// the scarf ends stretched tight between his neck and his fists
const PULL = ['oooooo', 'LSSSSL', 'SSSSSS', 'ssssss', 'oooooo'];
const taut = (back, front, scene) => { scene.stamp(PULL, 9, -19); scene.stamp(PULL, -15, -19); return { scene }; };
const determined = emote('determined', 'Determined', 4, [
  { ms: 120, pose: { ...S, head: [0, 1], chest: [0, -12.4], face: { brow: 'set', eye: 'lid', mouth: 'firm' } } },
  { ms: 130, pose: GRAB },
  { ms: 200, pose: { ...GRAB, hip: [0, -8], chest: [0, -13.4], head: [0, -1], narm: [-16, -17], nelb: [-12, -11.5], farm: [15.5, -17], felb: [13, -11.5], nfoot: HERO.nfoot, ffoot: HERO.ffoot, face: 'determined' }, fx: taut },
  { ms: 80, ...litPaw({ ...HERO, head: [1, -2], chest: [0.5, -14.4], farm: [16, -24], felb: [13.5, -14] }, 'farm') },
  { ms: 480, ...litPaw(HERO, 'farm') },
  { ms: 420, ...litPaw({ ...HERO, head: [1, -2], chest: [0.5, -14.4], farm: [15, -22], felb: [13.5, -13.5] }, 'farm') },
  { ms: 110, ...litPaw({ ...HERO, head: [1, 0], chest: [0.5, -13], farm: [14, -18], felb: [13.5, -11.5] }, 'farm') },
  { ms: 100, ...litPaw({ ...HERO, farm: [15, -22], felb: [13.5, -13] }, 'farm') },
], { vel: [1.4, 0.8] });

// ---- shocked: starts back, arms flung out, ears bolt upright; frozen; blinks ----
const GASP = { ...S, hip: [-1.5, -8.6], chest: [-2.6, -14.2], head: [-4, -1], nfoot: [-8, -4, 0], ffoot: [5, -4, 0], narm: [-18, -23], nelb: [-14, -16], farm: [13, -22], felb: [9.5, -15], npaw: 'open', fpaw: 'open', tail: [-9, -6], ears: [-0.1, 0, 0.1, 0], face: 'shocked' };
const BLINK = { ...GASP, face: { brow: 'high', eye: 'lid', mouth: 'gasp' } };
// Three short strokes fly off his head at the moment of the fright.
const RAY = ['1...', '21..', '.21.', '..23'], RAY_UP = ['.1', '11', '11', '12', '2.'], SPENT = ['1..', '.2.', '..3'], SPENT_UP = ['1', '2', '2'];
const fright = (side, up, x, y, out) => behind((b) => { b.stamp(side, x - 15 - out, y - 12 - out); b.stamp(up, x - 1, y - 18 - out); b.stamp(side, x + 17 + out - side[0].length, y - 12 - out, true); });
const shocked = emote('shocked', 'Shocked', 3, [
  { ms: 80, pose: { ...S, hip: [0, -7.2], chest: [0, -11], head: [0, 2], narm: [-9, -9], farm: [9, -7], face: 'shocked', ears: [-0.9, -0.3, 0.7, 0.3] } },
  { ms: 90, ground: false, vel: [-1, -2], pose: { ...GASP, hip: [-1.5, -13], chest: [-3, -18.6], head: [-4, -6], nfoot: [-7, -7, 1], ffoot: [5, -9, 7], narm: [-17, -28], nelb: [-14, -20], farm: [12, -27], felb: [9, -20] }, fx: fright(RAY, RAY_UP, -4, -27, 4) },
  { ms: 80, pose: { ...GASP, hip: [-1.5, -7.6], chest: [-3, -12.8], head: [-4, 1], ffoot: [6, -3, 7], narm: [-18, -19], farm: [14, -18] }, fx: fright(SPENT, SPENT_UP, -4, -25, 7) },
  { ms: 700, pose: GASP },
  { ms: 90, pose: BLINK },
  { ms: 130, pose: GASP },
  { ms: 90, pose: BLINK },
  { ms: 380, pose: { ...GASP, narm: [-19, -22] } },
], { headJump: 9, vel: [0.3, -0.4] });

// ---- tired: bent over, paws on his knees, panting; wipes his brow ----
const BENT = { ...S, stand: 0, spread: 0.25, arch: 1.2, hipR: 3.4, hip: [-6, -10], chest: [2.4, -12.8], head: [6, 3], nfoot: [-5, -4, 0], ffoot: [4.5, -4, 0], nknee: [-1, -8], fknee: [7.5, -8], nthigh: 2.8, fthigh: 2.6, narm: [2, -8], nelb: [2, -10.5], farm: [10, -7.6], felb: [13.5, -11], tail: [-12, -8], ears: [-1.75, -1.1, 1.4, 1.4], face: 'tired' };
const PANT = { ...BENT, chestR: 4.4, chest: [3.2, -13.4], head: [6, 1], nelb: [2, -11.5], felb: [14, -12] };
const WIPE = { ...BENT, chestR: 4.2, hip: [-5, -9.4], chest: [1.8, -13], head: [3, 1], narm: [8, -25], nelb: [17.5, -15], ears: [-1.7, -1.1, 0.5, 0.9] };
const DROP = ['.U', 'uu', 'uu']; // sweat he flicks off his paw
const onBrow = (pose) => pawOver(pose, 'narm', (x, y) => y < -18);
const tired = emote('tired', 'Tired', 1, [
  { ms: 200, pose: { ...S, hip: [-1, -7.6], chest: [0.5, -12], head: [1, 1], narm: [-8.5, -8], farm: [9, -7], tail: [-12, -5], ears: [-1.1, -0.8, 0.9, 1], face: 'tired' } },
  { ms: 230, pose: BENT, fx: sigh(HUFF, 18, -15) },
  { ms: 230, pose: PANT },
  { ms: 230, pose: BENT, fx: sigh(HUFF, 18, -15) },
  { ms: 230, pose: PANT },
  { ms: 170, ...onBrow({ ...WIPE, face: { brow: 'low', eye: 'lid', mouth: 'pant', extra: 'sweat' } }) },
  { ms: 260, ...onBrow({ ...WIPE, narm: [15, -26], nelb: [19.5, -16] }), fx: (back, front) => { front.stamp(DROP, 20, -31); front.stamp(DROP, 23, -26); front.stamp(['U', 'u'], 25, -33); return { back, front }; } },
  { ms: 150, pose: { ...PANT, narm: [3, -9] } },
], { reach: 30, vel: [1.2, 1], headJump: 6 });

// ---- relieved: a long breath out, shoulders drop, a paw on his chest ----
const EASE = { ...S, head: [0, 1], chest: [0, -12.2], hip: [0, -7.4], narm: [-0.5, -10.5], nelb: [-9.5, -8.6], npaw: 'open', farm: [8.4, -6.8], tail: [-12, -4.6], ears: [-0.95, -0.6, 0.8, 0.6], face: 'relieved' };
const FULL = { ...EASE, head: [0, -1], chest: [0, -14.4], hip: [0, -8.2], narm: [-0.5, -12.5], nelb: [-10, -9.6], farm: [9, -9.4], ears: [-0.35, -0.2, 0.25, 0.4] };
const HALF = { ...EASE, head: [0, 0], chest: [0, -13.4], hip: [0, -8], narm: [-0.5, -11.5], nelb: [-9.8, -9.2] };
const BLOW = { brow: 'soft', eye: 'shut', mouth: 'small' };
const onHeart = (pose) => pawOver(pose, 'narm', (x, y) => Math.abs(x - pose.narm[0]) < 4 && y < pose.narm[1] + 1);
const relieved = emote('relieved', 'Relieved', 2, [
  { ms: 160, pose: { ...S, chest: [0, -14], head: [0, -1], narm: [-7, -13], nelb: [-11, -10], face: { brow: 'worry', eye: 'tight', mouth: 'firm' } } },
  { ms: 260, ...onHeart(FULL) },
  { ms: 220, ...onHeart({ ...HALF, face: BLOW }), fx: sigh(['.22.', '2333', '.34.'], 12, -19) },
  { ms: 300, ...onHeart({ ...EASE, face: BLOW }), fx: sigh(['..222..', '.223332', '2333334', '.33444.'], 14, -20) },
  { ms: 340, ...onHeart(EASE), fx: sigh(['.33....', '334..3.', '.4..334'], 18, -23) },
  { ms: 420, ...onHeart({ ...EASE, face: { brow: 'soft', eye: 'open', mouth: 'smile' } }) },
  { ms: 240, ...onHeart({ ...HALF, ears: [-0.6, -0.4, 0.5, 0.5] }) },
  { ms: 240, ...onHeart(FULL) },
], { vel: [0.6, 0.7] });

// ---- laughing: paw on his belly, rocking back, then folding up and slapping his knee ----
const HAHA = { ...S, hip: [0.5, -7.8], chest: [-1.5, -13.8], head: [-4, -1], nfoot: [-5, -4, 0], ffoot: [6.5, -3, 7], fknee: [6, -7.4], narm: [2, -12], nelb: [-10.5, -10], farm: [14, -18], felb: [9.5, -12], fpaw: 'open', tail: [-10.5, -4.5], ears: [-0.6, -0.3, 0.4, 0.4], face: 'laughing' };
const BOW = { ...S, stand: 1, hip: [-1, -7.6], chest: [1.4, -12.6], head: [2, 1], narm: [2.5, -11], nelb: [-8.5, -10.5], farm: [16, -19], felb: [12.5, -12], fpaw: 'open', tail: [-10, -5.5], ears: [-0.6, -0.3, 0.4, 0.4], face: 'laughing' };
const laughing = emote('laughing', 'Laughing', 2, [
  { ms: 130, ...litPaw({ ...S, hip: [0, -7.4], chest: [0.5, -12], head: [1, 2], narm: [1, -11], nelb: [-9.5, -9.6], face: { brow: 'up', eye: 'joy', mouth: 'smirk' } }) },
  { ms: 100, ...litPaw({ ...HAHA, head: [-2, -2], chest: [-0.5, -14.6] }) },
  { ms: 110, ...litPaw(HAHA) },
  { ms: 100, ...litPaw({ ...HAHA, head: [-4, 0], chest: [-1.5, -12.8], narm: [2, -11], nelb: [-10.5, -9], farm: [14, -16.5], ears: [-0.85, -0.5, 0.65, 0.6] }) },
  { ms: 110, ...litPaw(HAHA) },
  { ms: 120, ...litPaw(BOW) },
  { ms: 110, ...litPaw({ ...BOW, head: [2, 2], chest: [1.4, -11.6], hip: [-1, -7.2], narm: [2.5, -10.6], nelb: [-8.5, -10.4], farm: [11.5, -7.4], felb: [12, -11.5], fknee: [8, -7.4], fpaw: 'fist', ears: [-0.85, -0.5, 0.65, 0.6] }) },
  { ms: 110, ...litPaw({ ...BOW, head: [0, 0], farm: [15, -14] }) },
], { headJump: 7, vel: [0.9, 1.1] });

export default [angry, determined, shocked, tired, relieved, laughing];
