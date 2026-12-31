// Kick, hurt, defeated, victory and nap.
import { shift } from '../lib.js';

// Tapered crescent: a round disc with a second, larger circle cut out of it, so both edges are clean
// curves that meet in a point at each end. Radius r around (cx, cy), thickest (`w`) in the direction
// `mid`, running `half` to either side of it. Degrees: 0 = right, positive = clockwise (down).
// The outer edge is hottest, the inner (trailing) edge darkest.
function crescent(fx, cx, cy, r, mid, half, w, tones = '1123') {
  const m = (mid * Math.PI) / 180, ux = Math.cos(m), uy = Math.sin(m), cosH = Math.cos((half * Math.PI) / 180);
  const inner = (q) => { // circle through both tips and through the point w * q inside the outer edge
    const t = w * q, c = (r * r - (r - t) ** 2) / (2 * (r * cosH - r + t));
    return (x, y) => Math.hypot(x - cx - ux * c, y - cy - uy * c) >= r - t - c;
  };
  const cuts = [...tones].map((_, i) => inner((i + 1) / tones.length));
  for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
    const px = x + 0.5, py = y + 0.5;
    if (Math.hypot(px - cx, py - cy) > r || (px - cx) * ux + (py - cy) * uy < r * cosH) continue;
    const k = cuts.findIndex((f) => f(px, py));
    if (k >= 0) fx.px(x, y, tones[k]);
  }
  return fx;
}

// ---------------------------------------------------------------- kick (6)
// The far foot stays planted at x = 3.6, exactly where he stands, so nothing slides going in or out.
// The near (back) leg swings through: knee up below the scarf, foot cocked, full extension. The
// round tail stays whole in front of the near arm, and the ears are blown back well apart.
const K = { spread: 0.3, order: { nleg: 14, tail: 13 }, eye: 'mad', mouth: 'grit', ffoot: [3.6, -4, 0], fknee: 0.6, farm: [0, -8.4], felb: -1 };
const kick = {
  name: 'kick', title: 'Kick', loop: false, ground: true,
  frames: [
    { ms: 50, pose: { ...K, hip: [-0.6, -7.4], chest: [-2.6, -10], head: [-4, 1], nfoot: [5.6, -8.6, 1], nknee: 3.4, narm: [-8.6, -7], nelb: -1.5, tail: [-7.5, -4.5], ears: [-1.3, -0.3, -0.5, -0.4] } },
    { ms: 40, pose: { ...K, hip: [1.4, -7.6], chest: [-2, -10], head: [-4, 1], nfoot: [9, -8.4, 7], nknee: 1.4, narm: [-8.6, -7.4], nelb: 0, tail: [-5.5, -4.5], ears: [-1.5, -0.25, -0.45, -0.4] }, vel: [2, 0] },
    { ms: 90, pose: { ...K, hip: [4, -8.2], chest: [0, -10], head: [-4, 1], nfoot: [12.8, -9.4, 6], narm: [-7.2, -8.6], nelb: 0, tail: [-2.5, -5.5], ears: [-1.35, -0.25, -0.35, -0.35] }, vel: [2.4, 0],
      fx: (back, front) => ({ back: crescent(back, 5, -13.5, 14.9, 10, 57, 5.4), front }) },
    { ms: 70, pose: { ...K, hip: [4, -8], chest: [-0.2, -9.6], head: [-4, 2], nfoot: [12.6, -9.2, 6], narm: [-7.4, -7.8], nelb: 0, tail: [-2.5, -5.5], ears: [0.35, 0.4, 0.95, 0.4] }, vel: [2.4, 0],
      fx: (back, front) => ({ back: crescent(back, 5, -14.5, 16, -12, 42, 3, '123'), front }) },
    { ms: 60, pose: { ...K, hip: [0.4, -7.6], chest: [-1.6, -10.2], head: [-3, 1], nfoot: [6.2, -8.6, 1], nknee: 3, narm: [-7.4, -7], nelb: -1.4, tail: [-6.5, -4.5], ears: [0.3, 0.2, 0.5, 0.3] } },
    { ms: 70, pose: { ...K, order: { tail: 13 }, spread: 0.7, fknee: 0, hip: [0.4, -5.6], chest: [0.2, -8.4], head: [0, 1], nfoot: [-3.6, -4, 0], narm: [-5.2, -5.4], farm: [5.8, -5.8], felb: 0, ears: [-0.3, -0.1, 0, 0], tail: [-7.5, -4.5] } },
  ],
};

// ---------------------------------------------------------------- hurt (3)
// Knocked off his feet: folded round the blow, thrown wide open, then flailing: one leg
// still up, the other dangling toe down, the near arm flung back.
const HURT = { spread: 0.7, mouth: 'open', nknee: 0, fknee: 0, order: { tail: 13 } };
const hurt = {
  name: 'hurt', title: 'Hurt', loop: false, scarfover: 1,
  frames: [
    { ms: 80, vel: [1, 3], pose: { ...HURT, spread: 0.4, belly: 0, eye: 'wide', hip: [-2.4, -8.6], chest: [-1.4, -11.8], head: [-3, -1], nfoot: [3.8, -3.8, 7], ffoot: [6.2, -8.6, 7], narm: [3.4, -10.8], farm: [6.8, -15], tail: [-7.5, -5.5], ears: [0.5, 0.3, 0.8, 0.4] } },
    { ms: 110, vel: [-0.8, 2], pose: { ...HURT, eye: 'hurt', hip: [-0.8, -10.6], chest: [-2, -13.4], head: [-4, -3], nfoot: [3, -4, 7], ffoot: [7.8, -9.6, 7], narm: [-11.8, -13.2], farm: [8.2, -16.4], tail: [-7.5, -7.5], ears: [0.9, 0.5, 1.15, 0.6] } },
    { ms: 140, vel: [-0.4, 2.4], pose: { ...HURT, eye: 'hurt', hip: [-0.8, -10.4], chest: [-2.2, -13.2], head: [-4, -2], nfoot: [7, -8.2, 7], ffoot: [0.6, -5.2, 1], fknee: 1, narm: [-11, -9.4], nelb: -1.4, farm: [7.4, -17.4], tail: [-5.5, -6.5], ears: [-0.7, -0.4, -0.1, -0.1] } },
  ],
};

// ---------------------------------------------------------------- defeated (8)
const STAR = ['..KKK..', 'KKKAKKK', 'KAAWAAK', 'KKAAaKK', '.KaKaK.', '.KKKKK.'], STARLET = ['.KKK.', 'KKAKK', 'KAWAK', 'KKaKK', '.KKK.'];
// Three little stars on a flat orbit around his head; the far half passes behind him.
function dizzy(back, front, x, y, deg, art = STAR, rx = 12, ry = 3) {
  for (let k = 0; k < 3; k++) {
    const a = ((deg + k * 120) * Math.PI) / 180, s = Math.sin(a);
    (s < 0 ? back : front).stamp(art, Math.round(x + Math.cos(a) * rx - art[0].length / 2), Math.round(y + s * ry - art.length / 2));
  }
}
const PUFF = ['..112...', '.111223.', '11122233', '.222333.'], PUFF2 = ['.12.....', '1223....', '.33..12.', '.....33.'];
const D = { spread: 1, nknee: 0, fknee: 0 };
const hop = { ...D, eye: 'wide', mouth: 'open', hip: [0, -6.4], chest: [0, -9.4], narm: [-10, -14.4], farm: [10, -14.4], nelb: 0.6, felb: -0.6, nfoot: [-4, -1.6, 1], ffoot: [3.4, -1.6, 1], tail: [-6.5, -4.5], order: { tail: 13 } };
// Sitting on his bottom: near paw propped on the ground, both feet out in front. The round tail
// rests on the ground, low enough to leave the scarf whole above it.
const sit = { ...D, spread: 0.7, hip: [-1.8, -4.5], chest: [-2, -7.2], head: [-2, 2], nfoot: [5.4, -3, 6], ffoot: [7, -4, 6], narm: [-6.4, -2.6], farm: [2, -6], tail: [-10.5, -3.5] };
const defeated = {
  name: 'defeated', title: 'Defeated', loop: false,
  frames: [
    { ms: 90, vel: [0.6, -2], pose: { ...shift(hop, 0, -3), narm: [-10.4, -17.4], farm: [10.2, -17.4], ears: [-0.35, 0.1, 0.35, -0.1] } },
    { ms: 180, vel: [0.8, 0], pose: { ...shift(hop, 0, -7), nfoot: [-5.6, -9, 1], ffoot: [4.6, -9, 1], ears: [-0.3, -0.2, 0.3, 0.2] } },
    { ms: 80, vel: [0.8, 3], pose: { ...shift(hop, 0, -3), eye: 'hurt', nfoot: [1.8, -4.2, 7], ffoot: [6.8, -7.4, 7], narm: [-10, -17.8], farm: [9.6, -17.8], ears: [-0.1, 0.05, 0.1, -0.05] } },
    { ms: 100, ground: true, pose: { ...sit, eye: 'hurt', mouth: 'open', spread: 1, hip: [-1.4, -4.5], chest: [-0.6, -7.8], head: [-1, 1], nfoot: [4.6, -4, 0], ffoot: [7, -4, 0], narm: [-11.6, -9], farm: [8.6, -12.4], tail: [-8.5, -4.5], ears: [-0.9, -0.5, 0.9, 0.5] },
      fx: (back, front) => { back.stamp(PUFF, -21, -5); back.stamp(PUFF, 14, -5, true); return { back, front }; } },
    { ms: 180, ground: true, pose: { ...sit, eye: 'half', mouth: 'twitch', chest: [-2.6, -7.2], head: [-3, 2], ears: [-1.6, -0.6, 1, 0.5] },
      fx: (back, front) => { back.stamp(PUFF2, -24, -7); back.stamp(PUFF2, 17, -7, true); dizzy(back, front, -3, -32, 95); return { back, front }; } },
    { ms: 200, ground: true, pose: { ...sit, eye: 'half', mouth: 'calm', chest: [-1.2, -7.2], head: [0, 2], ears: [-1.8, -0.7, 1.6, 0.5] },
      fx: (back, front) => { dizzy(back, front, 0, -32, 150); return { back, front }; } },
    { ms: 320, ground: true, pose: { ...sit, eye: 'sad', mouth: 'sad', ears: [-2, -0.6, 1.9, 0.6] },
      fx: (back, front) => { dizzy(back, front, -2, -31, 205, STARLET); front.stamp(['U', 'u'], -5, -14); return { back, front }; } },
    { ms: 1400, ground: true, pose: { ...sit, eye: 'closed', mouth: 'sad', chest: [-2, -6.8], head: [-2, 3], ears: [-2.1, -0.6, 2, 0.6] },
      fx: (back, front) => { front.stamp(['.u', 'Uu', 'uu'], -6, -13); return { back, front }; } },
  ],
};

// ---------------------------------------------------------------- victory (10)
// Four-point sparkles in three sizes; each twinkles in place: small, big, small.
const TWINKLE = [['.A.', 'AWA', '.a.'], ['..A..', '..A..', 'AAWAA', '..a..', '..a..'], ['...A...', '...A...', '..AWA..', 'AAWWWAa', '..AWa..', '...a...', '...a...']];
const twinkle = (list) => (back, front) => { for (const [x, y, n] of list) back.stamp(TWINKLE[n], x - n - 1, y - n - 1); return { back, front }; };
const V = { spread: 1, order: { tail: 13 }, eye: 'happy', mouth: 'smile', nknee: 0, fknee: 0, nfoot: [-3.6, -4, 0], ffoot: [3.6, -4, 0] };
// Leaning back with his chest out, so the punching paw is clear of his head and as high as it can go.
// The other fist is on his hip, elbow out.
const cheer = { ...V, hip: [1.6, -7.4], chest: [-0.8, -11.2], head: [-4, 0], narm: [-3.8, -6.6], nelb: -5.4, farm: [7.6, -19.6], nfoot: [-4.4, -4, 0], ffoot: [4.4, -4, 0], tail: [-7.5, -3.5] };
const victory = {
  name: 'victory', title: 'Victory', loop: true, headJump: 5.2, scarfover: 1,
  frames: [
    { ms: 110, ground: true, vel: [0.4, 0], pose: { ...V, hip: [0, -5.2], chest: [0, -7.6], head: [0, 2], narm: [-5, -5], farm: [2, -7], nfoot: [-3.8, -4, 0], ffoot: [3.8, -4, 0], tail: [-8.5, -4.5], ears: [-0.9, -0.4, 0.9, 0.4] } },
    { ms: 50, ground: true, vel: [0.6, -2], pose: { ...V, hip: [0, -8], chest: [0, -11.6], head: [0, -3], narm: [-9.4, -17.4], nelb: -1, farm: [10, -15.6], nfoot: [-4, -5, 1], ffoot: [3.6, -5, 1], tail: [-6.5, -7.5], ears: [-0.5, -0.5, 0.5, 0.5] } },
    { scarfover: 0, ms: 110, vel: [0.6, -2], pose: { ...V, mouth: 'open', hip: [0, -13], chest: [0, -16.2], head: [0, -8], narm: [-9.8, -21.4], farm: [9.6, -21.4], nfoot: [-4.4, -8.6, 1], ffoot: [3.8, -8.6, 1], tail: [-6.5, -12.5], ears: [-0.2, 0, 0.2, 0] } },
    { scarfover: 0, ms: 160, vel: [0.8, 0], pose: { ...V, mouth: 'open', hip: [0, -14], chest: [0, -17.4], head: [0, -9], narm: [-9.8, -23], farm: [9.4, -23], nfoot: [-8, -12, 3], ffoot: [8, -12, 7], tail: [-7.5, -13.5], ears: [-0.45, -0.2, 0.45, 0.2] }, fx: twinkle([[-15, -34, 2], [15, -36, 1], [17, -18, 0]]) },
    { scarfover: 0, ms: 70, vel: [0.8, 3], pose: { ...V, hip: [0, -9.6], chest: [0, -13.2], head: [0, -4], narm: [-9.8, -19], farm: [9.4, -19], nfoot: [-5, -6.2, 1], ffoot: [4.6, -6.2, 1], tail: [-6.5, -8.5], ears: [-0.2, 0.05, 0.2, -0.05] }, fx: twinkle([[-15, -34, 1], [15, -36, 2], [17, -18, 1]]) },
    { ms: 80, ground: true, vel: [0.6, 0], pose: { ...V, hip: [0, -5.2], chest: [0, -8], head: [0, 1], narm: [-10.6, -9.4], farm: [10.4, -9.4], nfoot: cheer.nfoot, ffoot: cheer.ffoot, tail: [-8.5, -3.5], ears: [-0.7, -0.5, 0.7, 0.5] }, fx: twinkle([[15, -36, 0], [17, -18, 0]]) },
    { ms: 260, ground: true, vel: [0.4, 0], pose: { ...cheer, mouth: 'open', ears: [-0.12, 0, 0.3, 0.1] }, fx: twinkle([[14, -27, 2], [-18, -27, 0]]) },
    { ms: 90, vel: [0.4, -1], pose: { ...shift(cheer, 0, -3), nfoot: [-3.8, -6.6, 1], ffoot: [4.2, -6.6, 1], tail: [-7.5, -5.5], ears: [-0.3, -0.2, 0.4, 0.2] }, fx: twinkle([[14, -27, 1], [-18, -27, 2]]) },
    { ms: 120, ground: true, vel: [0.4, 0], pose: { ...cheer, hip: [1.2, -5.6], chest: [-1, -8.8], head: [-4, 2], narm: [-3.8, -4.6], farm: [7.6, -16.6], tail: [-7.5, -3.5], ears: [-0.6, -0.4, 0.7, 0.5] }, fx: twinkle([[14, -27, 0], [-18, -27, 1]]) },
    { ms: 90, vel: [0.4, -1], pose: { ...shift(cheer, 2, -2), nfoot: [-2.2, -5.6, 1], ffoot: [5, -5.8, 1], tail: [-5.5, -4.5], ears: [-0.2, 0, 0.2, 0] }, fx: twinkle([[-18, -27, 0]]) },
  ],
};

// ---------------------------------------------------------------- nap (4)
// Loafed on the ground, chin on his scarf, one paw stretched out from under his cheek, rump and round
// tail behind. Both ears lie back but stay clear of his head and back, so the outline says bunny.
const Z = { spread: 0.5, eye: 'closed', mouth: 'calm', belly: 0, head: [3, 10], hip: [-4.6, -5.5], chest: [-0.4, -4.2], nfoot: [-6.4, -4, 0], ffoot: [-3.4, -4, 0], nknee: 2.4, narm: [1, -3], farm: [4, -3], tail: [-10.5, -5.5], order: { tail: 8 }, ears: [-1.36, -0.3, -0.52, -0.35] };
const paw = [[5, -3, 'K'], [5, -2, 'K']].concat([...'KKKKRRMMMMMM'].map((c, i) => [6 + (i % 4), -4 + (i >> 2), c]));
const breath = { hip: [-4.6, -6.5], chest: [-0.4, -4.7] };
const nap = {
  name: 'nap', title: 'Nap', loop: true, ms: 420, ground: true, vel: [0, -2.4], // a steady pull down keeps the scarf lying still
  frames: [
    { touch: paw, pose: Z },
    { touch: paw, pose: { ...Z, ...breath } },
    { touch: paw, pose: { ...Z, ...breath, ears: [-1.36, -0.3, -0.25, -0.35] } },
    { touch: paw, pose: { ...Z, ears: [-1.36, -0.3, -0.56, -0.4] } },
  ],
};

export default [kick, hurt, defeated, victory, nap];
