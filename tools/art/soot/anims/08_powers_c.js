// Powers C: shrink (plus the tiny forms) and ghost phase.
import { core, shift } from '../lib.js';
import { compose, W, H, OX, GY } from '../../../../src/art/soot/compose.js';

// ================================================================ small Soots, drawn by hand
// Interior pixels only: compose.js adds the outline, the rim light and the scarf tail.
// A mini is an ear block, a head block and a body block, so the face never changes shape between
// frames. At this size a turned ear breaks up, so the ears are drawn pixel by pixel too.
const T_EYES = { // tiny eyes, 2 x 3, always stamped as a level pair (both alike, or [near, far])
  open: ['AW', 'AK', 'aa'],
  shut: ['DD', 'DD', 'RR'],
  wide: ['AA', 'WK', 'AA'],
  hurt: [['AD', 'DA', 'AD'], ['DA', 'AD', 'DA']],
};
const T_HEAD = [
  '..DDDDD..',
  '.MDDDDDD.',
  'MDDDDDDDD',
  'MDDDDDDDD',
  'MDDDDDDDD',
  '.MMDDDDD.',
];
// Ear blocks: the bottom row sits right on top of the head. dx = first column relative to the head.
const T_EARS = {
  up: { dx: 0, rows: [
    'DD.....DD',
    'DPD...DPD',
    'DPD...DPD',
    'DPD...DPD',
    '.DP...PD.',
  ] },
  flop: { dx: 0, rows: [ // far ear folds over
    'DD..........',
    'DPD...DDDD..',
    'DPD..DPPPPD.',
    'DPD..DPD.DPD',
    '.DP...PD..DD',
  ] },
  half: { dx: -2, rows: [ // lagging behind on the way up
    'DDD.......DDD',
    'DPPD.....DPPD',
    '.DPPD...DPPD.',
    '..DPD...DPD..',
  ] },
  splay: { dx: -4, rows: [ // thrown down and out by a landing
    '.DDD.........DDD.',
    'DPPPDD.....DDPPPD',
    '.DDDPPD...DPPDDD.',
  ] },
  tip: { dx: -1, rows: [ // chin up, so both ears lean back
    'DD.....DD.',
    'DPD...DPPD',
    'DPPD..DPPD',
    '.DPD..DPD.',
    '..DP...PD.',
  ] },
  back: { dx: -5, rows: [ // streaming behind while running
    '.....DDD......',
    '.....DPPD.....',
    'DDD...DPPD....',
    'DPPDD.DPPD....',
    '.DPPPDKDPPD...',
    '..DDPPDKDPD...',
  ] },
  flat: { dx: -5, rows: [ // pressed down by the landing
    '.....DDDD.....',
    '.....DPPPD....',
    'DDDD..DPPPD...',
    'DPPPDDKDPPPD..',
    '.DDPPPPDKDPD..',
  ] },
};
const stamp = (rows, stamps) => {
  const r = rows.map((s) => [...s]);
  for (const [st, x, y] of stamps) st.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.') r[y + j][x + i] = ch; }));
  return r.map((s) => s.join(''));
};

// body rows are 17 wide, column 8 is x = 0, and the last row is at y = foot (-2 = on the ground).
// up = how many body rows (raised paws) stand beside the head instead of below it.
function mini({ ears, head, body, size, knot, hx = 0, foot = -2, up = 0 }) {
  const g = Array.from({ length: 48 }, () => Array(48).fill('.'));
  const put = (rows, x, y) => rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.') g[y + 44 + j][x + 24 + i] = ch; }));
  const top = foot + 1 - body.length, L = hx - (head[0].length >> 1), T = top + up - head.length;
  put(ears.rows, L + ears.dx, T - ears.rows.length); put(body, -8, top); put(head, L, T);
  const ys = g.map((r, j) => (r.some((c) => c !== '.') ? j : -1)).filter((v) => v >= 0);
  const xs = g.flatMap((r) => r.map((c, i) => (c !== '.' ? i : -1)).filter((v) => v >= 0)), x0 = Math.min(...xs), x1 = Math.max(...xs);
  return {
    x: x0 - 24, y: ys[0] - 44, rows: g.slice(ys[0], ys[ys.length - 1] + 1).map((r) => r.slice(x0, x1 + 1).join('')),
    knot: [L + knot[0], T + knot[1]], headAt: [L + head[0].length / 2, T + head.length / 2], size,
    en: [L + 4.5, T + 7.4], ef: [L + 4.5, T + 7.4], ears: [0, 0, 0, 0], // the live ears stay hidden behind his head: these are drawn by hand
  };
}
const tinyHead = (eye, lift = 0) => {
  const e = T_EYES[eye], [n, f] = Array.isArray(e[0]) ? e : [e, e];
  return stamp(T_HEAD, [[n, 2, 2 - lift], [f, 6, 2 - lift], [lift ? ['P', 'm'] : ['P'], 4, 5 - lift]]);
};
const tiny = (eye, ears, body, { lift, ...o } = {}) => mini({ ears: T_EARS[ears], head: tinyHead(eye, lift), body, size: 0.5, knot: [1, 6.6], ...o });

//        x = -8      0       8
const TB = {
  stand: [
    '.....LSSSSSs.....',
    '...ccMKMMMKM.....',
    '...ccMMM.MMM.....',
  ],
  tall: [
    '.....LSSSSSs.....',
    '.....MKDMMKM.....',
    '...ccMKMMMKM.....',
    '...ccMMM.MMM.....',
  ],
  pop: [ // jumping out: paws thrown up beside the cheeks, toes dangling
    '.MM...........MM.',
    '.MMM.........MMM.',
    '..MMMLSSSSSsMMM..',
    '...ccKMMMMMK.....',
    '...ccMM...MM.....',
  ],
  squash: [ // landing: paws out for balance, feet wide
    '..MM.LSSSSSs.MM..',
    '...MMKDMMMDKMM...',
    '..ccMMMM.MMMM....',
  ],
  hop: [
    '.MM..LSSSSSs..MM.',
    '..MMMKMMMMMKMMM..',
    '...ccMMMMMMM.....',
    '.....MM...MM.....',
  ],
};

const tinyidle = {
  name: 'tinyidle', title: 'Tiny Idle', power: 'shrink', loop: true, ground: true,
  frames: [
    { ms: 520, core: tiny('open', 'up', TB.stand) },
    { ms: 420, core: tiny('open', 'up', TB.tall) },
    { ms: 320, core: tiny('open', 'flop', TB.stand) },
    { ms: 110, core: tiny('shut', 'up', TB.stand) },
  ],
};
const RB = [
  [ // near leg strikes ahead, far leg pushes off behind
    '...cc.LSSSSSs....',
    '...ccMKDDDDMM....',
    '....DDD...MMM....',
    '...DD......MMM...',
  ],
  [ // squash over the near foot while the far leg swings through
    '...cc.LSSSSSs....',
    '...ccMKDDDKMM....',
    '....DD.MMMM......',
  ],
  [ // airborne: near leg trails, far leg reaches
    '...cc.LSSSSSs....',
    '...ccDDDDKMMM....',
    '..MMMM...DDDD....',
    '.MM.........DD...',
  ],
  [ // far leg strikes ahead
    '...cc.LSSSSSs....',
    '...ccDDDDDKMM....',
    '....MMM...DDD....',
    '...MM......DDD...',
  ],
  [
    '...cc.LSSSSSs....',
    '...ccDDKMMKDD....',
    '....MM.DDDD......',
  ],
  [
    '...cc.LSSSSSs....',
    '...ccMKDDDDMM....',
    '..DDDD...MMMM....',
    '.DD.........MM...',
  ],
];
const tinyrun = {
  name: 'tinyrun', title: 'Tiny Run', power: 'shrink', loop: true, ms: 56, vel: [1.5, 0], speed: 90,
  frames: RB.map((b, i) => ({ core: tiny('open', i % 3 === 1 ? 'flat' : 'back', b, { hx: 1, foot: i % 3 === 2 ? -3 : -2 }), ground: i % 3 < 2 })),
};

// ---------------------------------------------------------------- middle size (about 24 px tall)
const M_HEAD = [
  '...DDDDD...',
  '.MMDDDDDDD.',
  'MMDDDDDDDDD',
  'MDAAADDAAAD',
  'MDAWKDDAWKD',
  'MDAKKDDAKKD',
  'MDaaaDDaaaD',
  'MMMDDPPDDDD',
  '.MMDDmmDDD.',
];
const M_BODY = [ // startled: paws flung up and out, feet apart. The first two rows stand beside the chin.
  '.MM...................MM.',
  '.MMM.................MMM.',
  '..MMM....LSSSSSss...MMM..',
  '...MMMM.oLSSSSSssoMMMM...',
  '.....MMMMDDMMMDDMMMM.....',
  '........KDMMMMMDK........',
  '....ccc..DMMMMMD.........',
  '....cccc.DDMMMDD.........',
  '.....cc.MMMD.DDDD........',
  '........MMMM..MMMM.......',
];
function middle() {
  const n = M_HEAD.length - 2, T = -1 - n - M_BODY.length, g = Array.from({ length: n + M_BODY.length }, () => Array(25).fill('.'));
  M_HEAD.forEach((r, j) => [...r].forEach((c, i) => { g[j][7 + i] = c; }));
  M_BODY.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') g[n + j][i] = c; }));
  return {
    x: -12, y: T, rows: g.map((r) => r.join('')), en: [-1.8, T + 1.4], ef: [3, T + 1.3], knot: [-3, T + 9.4],
    headAt: [0.5, T + 4.5], ears: [-0.3, -0.1, 0.3, 0.1], size: 0.7,
  };
}

// ---------------------------------------------------------------- shrink effects
// Star burst standing on the ground. STAR is its right half, corner by corner from the top spike
// to the middle of the base; the left half mirrors it. k = size, y = base line, shades = colours
// from the outline inward, one entry per pixel of depth, so every band is a clean even line.
const STAR = [[0, -43], [5.5, -28], [17, -35], [13, -22], [29, -17], [14.5, -11], [21, 0], [0, 0]];
const POP = [[0, -23], [4, -11], [13, -14.5], [10, -5], [22, 0], [10, 5], [13, 14.5], [4, 11], [0, 16]]; // round version, for the air
function burst(f, k, y0, shades, shape = STAR) {
  const P = [...shape, ...shape.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y * k]);
  const R = Math.ceil(29 * k) + 2, T = Math.ceil(43 * k) + 2, w = 2 * R + 1;
  let m = Array.from({ length: w * (T + 24) }, (_, i) => {
    const x = (i % w) - R, y = ((i / w) | 0) - T + 0.5; let c = false;
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xi, yi] = P[a], [xj, yj] = P[b]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; }
    return c ? 1 : 0;
  });
  for (let d = 0; m.some(Boolean); d++) {
    const next = m.map((v, i) => (v && m[i - 1] && m[i + 1] && m[i - w] && m[i + w] ? 1 : 0));
    m.forEach((v, i) => { if (v && !next[i]) f.px((i % w) - R, ((i / w) | 0) - T + y0, shades[Math.min(d, shades.length - 1)]); });
    m = next;
  }
}
const PUFF = [ // poof cloud: light from the top left, two sizes
  ['....4444...', '..44222344.', '.4221222334', '42212222334', '42222233334', '.4333333344', '..44444444.'],
  ['..444...', '.42234..', '42223444', '43333334', '.444444.'],
];
const TW = { // twinkles and shards
  s: ['.4.', '414', '.4.'],
  m: ['..4..', '..2..', '42124', '..2..', '..4..'],
  l: ['...4...', '...3...', '..323..', '4321234', '..323..', '...3...', '...4...'],
  ne: ['...4', '..33', '.12.', '11..'], nw: ['4...', '33..', '.21.', '..11'], // two pixels thick
};
const tw = (f, k, ...at) => at.forEach(([x, y]) => f.stamp(TW[k], x - (TW[k][0].length >> 1), y - (TW[k].length >> 1)));
const front = (fn) => (b, t) => { fn(t, b); return { back: b, front: t }; };

// His silhouette inside the flash: exactly the middle-size Soot of the next frame.
function shadow(f, c, ears) {
  const px = compose(c, ears, null), at = (x, y) => px[y * W + x];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (at(x, y)) f.px(x - OX, y - GY, at(x - 1, y) && at(x + 1, y) && at(x, y - 1) && at(x, y + 1) ? '5' : '4');
}
const scrunch = { hip: [0.5, -5.2], chest: [0.5, -7], head: [0, 4], eye: 'hurt', mouth: 'grit', narm: [-2.4, -5.6], farm: [3.6, -5.6], nelb: -2.4, felb: 2.4, ears: [-1, -0.5, 1, 0.5], nfoot: [-4.6, -4, 0], ffoot: [4.6, -4, 0] };
const shrink = {
  name: 'shrink', title: 'Shrink', power: 'shrink', loop: false, headJump: 9,
  frames: [
    { ms: 180, ground: true, pose: { hip: [0.5, -6.2], chest: [0.5, -9.8], head: [0, -1], eye: 'wide', mouth: 'open', ears: [-0.1, 0, 0.1, 0.02], narm: [-10, -14.6], farm: [10.8, -14.6], nelb: -1.2, felb: 1.2 },
      fx: front((t) => { tw(t, 's', [-14, -27], [16, -24]); }) },
    { ms: 130, ground: true, pose: scrunch,
      fx: front((t) => { tw(t, 'm', [-16, -24], [17, -25]); tw(t, 's', [17, -8]); tw(t, 'l', [0, -34]); }) },
    { ms: 80, ground: true, hide: true, pose: scrunch,
      fx: front((t) => { burst(t, 1, 0, ['5', '4', '3', '3', '2', '2', '1']); shadow(t, middle(), [-0.65, -0.25, 0.65, 0.25]); t.stamp(PUFF[0], -28, -7); t.stamp(PUFF[0], 18, -7, true); }) },
    { ms: 110, ground: true, core: middle(),
      fx: front((t, b) => { burst(b, 0.96, 0, ['4', '3', '3', '2', '2', '1']); t.stamp(PUFF[0], -31, -7); t.stamp(PUFF[0], 21, -7, true); }) },
    { ms: 90, core: tiny('wide', 'half', TB.pop, { foot: -8, up: 2 }),
      fx: front((t, b) => { burst(b, 0.9, -15, ['4', '3', '2', '2', '1'], POP); tw(t, 'm', [0, -43], [-26, -17], [26, -17]); tw(t, 'ne', [16, -33]); tw(t, 'nw', [-16, -33]); t.stamp(PUFF[1], -32, -5); t.stamp(PUFF[1], 25, -5, true); }) },
    { ms: 80, ground: true, core: tiny('hurt', 'splay', TB.squash),
      fx: front((t) => { tw(t, 's', [0, -45], [-29, -18], [29, -18]); tw(t, 'ne', [19, -36]); tw(t, 'nw', [-19, -36]); }) },
    { ms: 90, core: tiny('open', 'half', TB.hop, { foot: -5 }),
      fx: front((t) => { tw(t, 's', [13, -30]); }) },
    { ms: 700, ground: true, core: tiny('wide', 'tip', TB.stand, { lift: 1 }),
      fx: front((t) => { tw(t, 'm', [11, -24]); }) },
  ],
};

// ================================================================ ghost phase
// Solid breath in, then six see-through frames in the air, then he lands solid again.
// Mist tail: his legs melt into one tapered ribbon that swings behind him. It starts inside the
// body and is only drawn from row `top` down, so it joins on without a seam. Even bands of colour,
// light along the upper left.
const MIST = [[0, 0, 0, '5'], [0.95, 0, 0, '4'], [1.7, -0.5, -0.5, '3'], [2.7, -0.9, -0.7, '2']];
const THIN = [[0, 0, 0, '5'], [0.8, 0, 0, '4'], [1.5, 0, -0.4, '3']];
function mist(f, [a, b, c], top, r0 = 4.7, bands = MIST) {
  const P = [];
  for (let k = 0; k <= 40; k++) { const t = k / 40, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], r0 * (1 - t) ** 0.85 + 0.8]); }
  for (const [d, dx, dy, col] of bands) for (const [x, y, r] of P) {
    const q = r - d; if (q <= 0.45) continue;
    const X = x + dx, Y = y + dy;
    for (let j = Math.max(top, Math.floor(Y - q)); j <= Math.min(-1, Y + q); j++) for (let i = Math.floor(X - q); i <= X + q; i++) if ((i + 0.5 - X) ** 2 + (j + 0.5 - Y) ** 2 < q * q) f.px(i, j, col);
  }
}
const WISPS = [ // loose puffs of mist, big to small
  ['.333.', '32234', '32334', '.444.'],
  ['23', '34'],
];
const wisps = (f, ...at) => at.forEach(([k, x, y]) => f.stamp(WISPS[k], x, y));
// The wall he slips through: a see-through strip of brickwork, only the joints are drawn. x = left
// edge, bend(y) lets it give way around him like a stretched skin, lit(y) = colour step (5 = far
// away from him), h = height in courses of 5 px: it grows out of the ground and sinks back into it.
const BRICKS = [
  '5555555555555',
  '5.......5...5',
  '5.......5...5',
  '5.......5...5',
  '5.......5...5',
  '5555555555555',
  '5...5.......5',
  '5...5.......5',
  '5...5.......5',
  '5...5.......5',
];
function wall(f, x, lit, { bend = () => 0, h = 9, from = -99 } = {}) {
  for (let y = Math.max(from, -1 - 5 * h); y < 0; y++) {
    const k = -1 - y, row = BRICKS[k % 10], top = k > 5 * (h - 1); // the last course is half gone
    [...row].forEach((c, i) => { if (c !== '.' && !(top && (h & 1 ? i < 8 : i > 4))) f.px(x + i + Math.round(bend(y)), y, lit(y)); });
  }
}
const hump = (y0, w, h) => (y) => h * Math.exp(-(((y - y0) / w) ** 2));
// Mist cloud on the ground: overlapping puffs [x, y, r] that share one edge, one body and one light.
function cloud(f, puffs, shades = ['4', '3', '2']) {
  shades.forEach((c, k) => puffs.forEach(([x, y, r]) => {
    const q = r - k * 1.05, X = x - k * 0.35, Y = y - k * 0.6;
    for (let j = Math.floor(Y - q); j <= Math.min(-1 - Math.min(k, 1), Y + q); j++) for (let i = Math.floor(X - q); i <= X + q; i++) if ((i + 0.5 - X) ** 2 + (j + 0.5 - Y) ** 2 < q * q) f.px(i, j, c);
  }));
}
// Pale mint fur. The ghost form in compose.js turns fur dark teal, which hides his pupils, so the
// body is handed over already in mint: light fill, white rim top left, teal kept for the line work.
function pale(pose) {
  const c = core(pose), at = (x, y) => (c.rows[y] && c.rows[y][x] ? c.rows[y][x] : '.');
  const root = (x, y) => [c.en, c.ef].some(([ex, ey]) => Math.abs(x + c.x + 0.5 - ex) < 2.4 && Math.abs(y + c.y - ey) < 3); // under an ear
  const rows = c.rows.map((r, y) => [...r].map((ch, x) => {
    if (ch === 'K') return at(x - 1, y) === '.' || at(x, y - 1) === '.' || at(x + 1, y) === '.' || at(x, y + 1) === '.' ? '2' : 'K';
    if ('LSs'.includes(ch)) return ch === 'L' ? 'S' : 's'; // the scarf ring a step darker, or it melts into his chin
    if (!'DMR'.includes(ch)) return ch;
    if ((at(x, y - 1) === '.' || at(x - 1, y) === '.') && !root(x, y)) return '1';
    return ch === 'D' && at(x + 1, y) !== '.' && at(x, y + 1) !== '.' ? '3' : '2';
  }).join(''));
  return { ...c, rows };
}
const G = (y, p) => shift({ spread: 1, nfoot: [-3, -0.6, 2], ffoot: [-1.4, -0.8, 2], nknee: 0, fknee: 0, ...p }, 0, y);
const near = (y0, a, b) => (y) => (Math.abs(y - y0) < a ? '3' : Math.abs(y - y0) < b ? '4' : '5');
const ghost = {
  name: 'ghost', title: 'Ghost Phase', edge: false, power: 'ghost', loop: true, ms: 130,
  frames: [
    { ms: 220, ground: true, pose: { hip: [0.5, -6.2], chest: [0.5, -9.9], head: [0, -1], eye: 'closed', narm: [-7, -6.6], farm: [7.6, -6.6], nelb: -1.4, felb: 1.4, ears: [-0.1, 0, 0.1, 0] },
      fx: front((t) => { t.stamp(['...34', '.334.', '33...'], 11, -19); t.stamp(['33...', '.334.', '...34'], 11, -14); }) },
    { ms: 110, form: 'ghost', pose: G(-3, { hip: [0.5, -5.9], chest: [0.5, -9.3], nfoot: [-3, -2.4, 1], ffoot: [3, -2.4, 1], eye: 'wide', mouth: 'smile', narm: [-10.6, -11.4], farm: [11.2, -11.4], nelb: 0, felb: 0, ears: [-0.4, -0.2, 0.4, 0.2] }),
      fx: front((t) => { cloud(t, [[-12.5, -2.2, 3], [12, -2, 2.8], [-7, -3.6, 4.4], [6.6, -3.4, 4.2], [0, -4.4, 5.6]]); wisps(t, [1, 16, -11], [1, -17, -26]); }) },
    { ms: 130, form: 'ghost', vel: [0.6, -0.6], pose: G(-6, { eye: 'mad', mouth: 'smile', narm: [-10.4, -13.6], farm: [11.2, -13], nelb: 0, felb: -1.4, ears: [-0.5, -0.3, 0.5, 0.3] }),
      fx: front((t, b) => { mist(t, [[0.6, -12], [-0.5, -1], [-13, -3.4]], -9); wall(b, 21, () => '5', { h: 5 }); }) },
    { ms: 200, form: 'ghost', vel: [0.8, 0], pose: G(-8, { eye: 'mad', mouth: 'open', narm: [-9.6, -14.6], farm: [10.3, -14.5], nelb: 0, felb: -1.4, ears: [-0.2, 0.3, 0.2, -0.3] }),
      fx: front((t, b) => { mist(t, [[0.6, -14], [0, -1], [-16, -4]], -11); wall(b, 11, near(-22, 6, 13), { bend: hump(-22, 7, 3) }); wisps(t, [1, -22, -7]); }) },
    { ms: 150, form: 'ghost', vel: [0.8, 0], pose: G(-9, { eye: 'half', mouth: 'smile', narm: [-9.6, -14.6], farm: [11.2, -12.4], nelb: 0, felb: -1.4, ears: [-0.7, -0.4, 0, -0.4] }),
      fx: front((t, b) => { mist(t, [[0.6, -15], [-1, -1], [-16, -8]], -12); wall(b, -3, near(-24, 10, 18)); wall(t, -3, () => '3', { from: -14 }); wisps(t, [0, -24, -5], [1, -29, -8]); }) },
    { ms: 150, form: 'ghost', vel: [0.8, 0], pose: G(-8, { eye: 'half', mouth: 'smile', narm: [-9.8, -14.2], farm: [11.6, -10.6], nelb: 0, felb: -0.6, ears: [-0.7, -0.4, 0, -0.4] }),
      fx: front((t, b) => { mist(t, [[0.6, -14], [-1, -2], [-17, -5]], -11); wall(b, -20, near(-22, 7, 13), { bend: hump(-22, 8, 5) }); wisps(t, [0, -25, -4], [1, -31, -7]); }) },
    { ms: 130, form: 'ghost', vel: [0.6, 0.6], pose: G(-4, { hip: [0.5, -5.7], nfoot: [-3.4, -1.4, 1], ffoot: [2, -1.4, 1], eye: 'half', mouth: 'smile', narm: [-9.8, -7.6], farm: [10.6, -7.6], nelb: -0.8, felb: 0.8, ears: [-0.3, 0, 0.3, 0] }),
      fx: front((t, b) => { wall(b, -33, () => '5', { h: 4 }); cloud(t, [[-9.4, -2.5, 3.4], [9.4, -2.5, 3.4], [-4.6, -3.6, 4.4], [4.4, -3.6, 4.4], [0, -4, 5]]); wisps(t, [1, -18, -8]); }) },
    { ms: 130, ground: true, pose: { hip: [0.5, -5.4], chest: [0.5, -8.2], head: [0, 0], eye: 'happy', mouth: 'smile', narm: [-7.4, -5.4], farm: [8, -5.4], ears: [-0.5, -0.3, 0.5, 0.3] },
      fx: front((t) => { t.stamp(PUFF[1], -20, -5); t.stamp(PUFF[1], 12, -5, true); }) },
  ].map((f) => (f.form ? { ...f, core: pale(f.pose) } : f)),
};

export default [shrink, tinyidle, tinyrun, ghost];
