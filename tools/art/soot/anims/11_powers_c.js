// Powers C: shrink (with tiny Soot), ghost phase, star hook and prism form.
import { core, shift } from '../lib.js';
import { STAND } from './01_ground.js';

// ================================================================ small Soots, drawn by hand
// Interior pixels only: compose.js adds the outline, the rim light and the scarf tail.
// A small Soot is an ear block, a head block and a body block, so his face never changes shape
// between frames. At tiny size a turned ear breaks up, so tiny ears are drawn pixel by pixel too.
const stampOn = (rows, stamps) => {
  const r = rows.map((s) => [...s]);
  for (const [st, x, y] of stamps) st.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.') r[y + j][x + i] = ch; }));
  return r.map((s) => s.join(''));
};
// Lays blocks [rows, x, y] over each other, first one at the bottom, and trims the result.
function build(blocks, more) {
  const dots = new Map();
  for (const [rows, x, y] of blocks) rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.') dots.set((y + j) * 1000 + x + i, [x + i, y + j, ch]); }));
  const all = [...dots.values()], xs = all.map((d) => d[0]), ys = all.map((d) => d[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const g = Array.from({ length: Math.max(...ys) - y0 + 1 }, () => Array(Math.max(...xs) - x0 + 1).fill('.'));
  for (const [x, y, ch] of all) g[y - y0][x - x0] = ch;
  return { x: x0, y: y0, rows: g.map((r) => r.join('')), ears: [0, 0, 0, 0], ...more };
}

// ---------------------------------------------------------------- tiny, seen from the front
const T_HEAD = [ // quiff, thick brows, room for the eyes, nose, crooked grin with one tooth
  '.......DDD.....',
  '...DDDDMMDDD...',
  '..DDMDDMDDDDD..',
  '.DDKKKMMKKKKDD.',
  '.DMMMMMMMMMMDD.',
  '.DMMMMMMMMMMDD.',
  'DDMMMMMMMMMMDDD',
  '.DDMMMPPMMMKDD.',
  '...DKKKKKKKD...',
  '....DDDWDDD....',
];
const T_CHIN_UP = [ // the same face one row higher: he looks up
  '.......DDD.....',
  '...DDDDMMDDD...',
  '..DKKKMDKKKKD..',
  '.DMMMMMMMMMMDD.',
  '.DMMMMMMMMMMDD.',
  '.DMMMMMMMMMMDD.',
  'DDMMMPPMMMMKDDD',
  '.DDKKKKKKKKDDD.',
  '...DMMMWMMMD...',
  '....DMMMMMD....',
];
const T_EYES = { // 3 x 3, near and far
  open: [['WWA', 'WKA', 'AAa'], ['WWA', 'WKA', 'AAa']],
  shut: [['...', '...', 'WWW'], ['...', '...', 'WWW']],
  tight: [['WW.', '.WW', 'WW.'], ['.WW', 'WW.', '.WW']],
};
const T_MOUTH = {
  grin: [],
  joy: [[['KKKKKKK', 'DKWWWKD'], 4, 8]],
  grit: [[['.KKKKK.', 'KWKWKWK'], 4, 8]],
};
// Ear blocks: the last row sits right on top of his hair. dx = first column relative to the head.
const T_EARS = {
  up: { dx: 0, rows: [
    '..DD........DD.',
    '..DPD......DPPD',
    '..DPPD.....DPPD',
    '...DPD....DPPD.',
    '...DPPD...DPD..',
    '....DPD...DPD..',
  ] },
  flop: { dx: 0, rows: [ // the far ear folds over
    '..DD............',
    '..DPD.....DDDD..',
    '..DPPD...DPPPPD.',
    '...DPD...DPDDPPD',
    '...DPPD..DPD.DD.',
    '....DPD...DPD...',
  ] },
  half: { dx: -3, rows: [ // lagging behind on the way up
    '.DDD.............DDD.',
    'DPPPD...........DPPPD',
    '.DPPPDD.......DDPPPD.',
    '..DDPPPD.....DPPPDD..',
    '....DPPD.....DPPD....',
    '......DD.....DD......',
  ] },
  splay: { dx: -4, rows: [ // thrown down and out by the landing
    '.DDD...............DDD.',
    'DPPPDDD.........DDDPPPD',
    '.DDPPPPDD.....DDPPPPDD.',
    '...DDPPPPD...DPPPPDD...',
    '.....DDDDD...DDDDD.....',
  ] },
  tip: { dx: -1, rows: [ // chin up, so both ears lean back
    '.DD.......DD....',
    'DPPD.....DPPD...',
    'DPPPD....DPPPD..',
    '.DPPPD....DPPPD.',
    '..DPPD.....DPPD.',
    '...DPPD....DPD..',
  ] },
};
const T_BODY = { // the middle column (8 of 17, 11 of 23) is x = 0
  stand: [
    '..LSSSSSSSSs.....',
    '..MMKDMMMDKDD....',
    '.NNKZZZZZZZKMM...',
    '.NNKYYYYYYYKMM...',
    'CCcKXXXKXXXK.....',
    'Ccc.MM...MM......',
    '.cqNNNN.NNNN.....',
  ],
  proud: [ // paws on his hips
    '..LSSSSSSSSs.....',
    '.MMKDMMMDDKDD....',
    'MM.KZZZZZZZK.MM..',
    '.NNKYYYYYYYKNN...',
    'CCcKXXXKXXXK.....',
    'Ccc.MM...MM......',
    '.cqNNNN.NNNN.....',
  ],
  low: [ // breathing out: shoulders down, arms a little wider
    '..LSSSSSSSSs.....',
    '.MMKZZZZZZZKMM...',
    '.NNKYYYYYYYKMM...',
    'CNNKXXXKXXXKMM...',
    'Ccc.MM...MM......',
    '.cqNNNN.NNNN.....',
  ],
  pop: [ // out he comes: paws thrown up beside his cheeks, toes dangling
    'NN.................NN..',
    'NNN...............NNN..',
    '.MMM.............MMM...',
    '..MMM...........MMM....',
    '...MMLSSSSSSSSsMMM.....',
    '......KDDMMMDDK........',
    '......KZZZZZZZK........',
    '...CC.YYYYYYYYY........',
    '..CCcKXXXK.KXXX........',
    '...ccMMM....MMM........',
    '.....NNN.....NNN.......',
  ],
  squash: [ // landing: paws out for balance, knees wide
    'NMMLSSSSSSSSsMMN.',
    'NN.KZZZZZZZZK.NN.',
    'CCKYYYYYYYYYYK...',
    'CcKXXXKKKKXXXK...',
    '.NNNNN...NNNNN...',
  ],
  hop: [
    '..LSSSSSSSSs.....',
    'NMMKDMMMDDKMMN...',
    'NN.KZZZZZZK.NN...',
    'CC.YYYYYYYY......',
    'CcKXXXKXXXK......',
    '...MM...MM.......',
    '...NNN..NNN......',
  ],
};
// foot = lowest pixel row (-2 = on the ground). up = how many body rows stand beside his head.
function tiny({ eye = 'open', mouth = 'grin', ears = 'up', body = 'stand', foot = -2, up = 0, lift = 0, ...more }) {
  const b = T_BODY[body], e = T_EARS[ears], [n, f] = T_EYES[eye], top = foot + 1 - b.length, L = -8, T = top + up - T_HEAD.length;
  const head = stampOn(lift ? T_CHIN_UP : T_HEAD, [[n, 3, 4 - lift], [f, 8, 4 - lift], ...T_MOUTH[mouth]]);
  return build([[e.rows, L + e.dx, T + 1 - e.rows.length], [b, -(b[0].length >> 1), top], [head, L, T]], {
    // the live ears stay hidden behind his head
    en: [L + 7, T + 8.4], ef: [L + 7, T + 8.4], knot: [L + 3, T + 10.4], headAt: [L + 7, T + 5], size: 0.5, ...more,
  });
}
const tinyidle = {
  name: 'tinyidle', title: 'Tiny Idle', power: 'shrink', loop: true, ground: true, scarfover: 1,
  frames: [
    { ms: 520, core: tiny({}) },
    { ms: 420, core: tiny({ body: 'low' }) },
    { ms: 340, core: tiny({ ears: 'flop' }) },
    { ms: 110, core: tiny({ eye: 'shut' }) },
  ],
};

// ---------------------------------------------------------------- tiny, galloping on all fours
const S_HEAD = [ // the muzzle leads
  '....DDDD.....',
  '..DDDMDDDD...',
  '.DDMDDMDDDDD.',
  '.DDKKKMMKKKD.',
  '.DMWWAMMWWAM.',
  'DDMWKAMMWKAM.',
  'DDMAAaMMAAaNP',
  '.DDMMMMMMNNNN',
  '..DDMKKKKKKN.',
  '...DDDWDDDD..',
];
const S_RING = ['LS...........', 'SSs..........', '.SSs.........', '..SSSsssss...']; // scarf behind his jaw
const S_EARS = { // [x, y] from the head, then the drawing
  mid: [-5, -5, [
    '....DDD......',
    'DDD.DPPD.....',
    'DPPD.DPPD....',
    '.DPPDDDPPD...',
    '..DPPPDDPPD..',
    '...DDPPDDPD..',
  ]],
  back: [-7, -4, [
    '....DDD......',
    'DDD..DPPD....',
    'DPPDD.DPPD...',
    '.DPPPDDDPPD..',
    '..DDPPPDDPDD.',
  ]],
  flat: [-8, -3, [
    '....DDDDD.....',
    'DDDDDPPPPDD...',
    'DPPPPDDDPPPD..',
    '.DDDPPPPDDPPD.',
    '....DDDDDDDD..',
  ]],
};
// Bodies, 26 wide, column 15 is x = 0. Shorts with belt and cuffs, cotton tail, near and far legs.
const HOP = [
  { head: [1, -15], ears: 'mid', vel: [2.6, 2.2], rows: [ // both hind feet land far ahead, back round
    '.........DDDDDD...........',
    '.......DDDDDDDDD..........',
    '......YYZDDDDDDD..........',
    '.....YYYYZDDDDDDD.........',
    '..CCKYYYYYZDDDMMM.........',
    '.CCcKYYYYYXMDDMMM.........',
    '.CccKZYYYXXMM.MM..........',
    '..cc..ZZZKMMMNN...........',
    '............NNNNNN........',
  ] },
  { head: [3, -16], ears: 'back', vel: [2.6, 2.2], rows: [ // and kick off
    '.........DDDDDDD..........',
    '.......YZDDDDDDDD.........',
    '.....YYYYZDDDDDDDD........',
    '..CCKYYYYYZDDDDDDMM.......',
    '.CCcKYYYYXXMD...MMMM......',
    '.Ccc.ZYYXXMM......MMNN....',
    '..cc..ZKMMM........NNN....',
    '........MMMM..............',
    '........NNNNN.............',
  ] },
  { head: [4, -16], ears: 'back', vel: [2.6, 2.4], foot: -5, rows: [ // stretched out long in the air
    '........YZDDDDDDD.........',
    '..CC..YYYYZDDDDDDDD.......',
    '.CCcKYYYYYZDDDDDDDDMM.....',
    '.CccYYYYYXDDDDD...MMMMM...',
    '..cXXYXX..DDD......DMMMM.....',
    '.MMMMM..............DDMMMM...',
    'NMMM..................DDMMNN.',
    'NNM.....................DNNNN',
  ] },
  { head: [3, -14], ears: 'flat', vel: [2.6, 2.6], ground: true, rows: [ // front paws catch him, rump high
    '...CC.YYYZDDDDD...........',
    '..CCcYYYYYZDDDDDDDD.......',
    '..CccYYYYYZDDDDDDDDDD.....',
    '...cKYYYYXDDDDDDDD........',
    '....XXXZXX.DDDDDDMM.......',
    '...MMMDD.....DDDDMMMM......',
    '..NMM.DD.........MMMMM.....',
    '..NN...............DMMMM...',
    '.....................DNNNN.',
  ] },
  { head: [2, -14], ears: 'flat', vel: [2.6, 2.6], ground: true, rows: [ // hind legs swing through under him
    '....CC.YYZDDDDDD..........',
    '...CCcYYYYZDDDDDDDD.......',
    '...CccYYYYYZDDDDDDDD......',
    '....cKYYYYYZDDDDD.........',
    '.....KYYYXXDDDDMMM........',
    '......ZXXMMD.DDDMMM.......',
    '........MMMM...DMMM.......',
    '.........NNN...DMMM.......',
    '..........NN....NNNN......',
  ] },
  { head: [1, -15], ears: 'mid', vel: [2.6, 2.4], foot: -4, rows: [ // folds up: all four paws gathered in the air
    '........DDDDDD............',
    '.......DDDDDDDDD..........',
    '......YYZDDDDDDD..........',
    '..CCKYYYYZDDDDDDD.........',
    '.CCcKYYYYYXDDMMMM.........',
    '.CccKYYYYXXMMMMM..........',
    '..cc..ZZXKMMMNN...........',
    '.........NNNKNNNN.........',
  ] },
];
const gallop = ({ head: [x, y], ears, rows, foot = -2 }) => {
  const [ex, ey, e] = S_EARS[ears];
  return build([[rows, -15, foot + 1 - rows.length], [e, x + ex, y + ey], [S_RING, x, y + 7], [S_HEAD, x, y]], {
    en: [x + 6, y + 8], ef: [x + 6, y + 8], knot: [x + 0.4, y + 5], headAt: [x + 6, y + 5], size: 0.5,
  });
};
const tinyrun = {
  name: 'tinyrun', title: 'Tiny Run', power: 'shrink', loop: true, ms: 56, speed: 90,
  frames: HOP.map((h) => ({ core: gallop(h), vel: h.vel, ground: !h.foot })),
};

// ---------------------------------------------------------------- middle size
const M_HEAD = [
  '.......DDD......',
  '.....DDMMDD.....',
  '..DDDDDMDDDDDD..',
  '.DDDMMDDDMDDDDD.',
  '.DDDDDDDDDDDDDD.',
  '.DMKKKKMKKKKMDD.',
  '.DMMMMMMMMMMMDD.',
  '.DMMMMMMMMMMMDD.',
  'DDMMMMMMMMMMMMDD',
  'DDMMMMMMMMMMMMDD',
  '.DDMMMMPPMMMMDD.',
  '..DDMMMMMMMMMD..',
  '....DDDDDDDDD...',
];
const M_FACE = {
  yelp: [[['WWWA', 'WAKA', 'WKKA', 'AAAa'], 3, 6], [['WWWA', 'WAKA', 'WKKA', 'AAAa'], 9, 6], [['KKKK', 'KttK'], 6, 11]],
  tight: [[['WW..', '..WW', 'WW..'], 3, 7], [['..WW', 'WW..', '..WW'], 9, 7], [['KKKKKKKKK', 'DKWKWKWKD'], 4, 11]],
};
const M_BODY = { // 27 wide, column 13 is x = 0
  pop: [ // paws and feet flung out
    'NN.......................NN',
    'NNN.....................NNN',
    '.MMM...................MMM.',
    '..MMMM.LSSSSSSSSSSs..MMMM..',
    '....MMMMsSSSSSSSSssMMMM....',
    '......MMKDDMMMDDDKMM.......',
    '........KDDDMDDDDK.........',
    '........KZZZZZZZZK.........',
    '...CCC..YYYYYYYYYY.........',
    '..CCCcc.YYYYKKYYYYY........',
    '..Ccccq.XXXX..XXXXX........',
    '...ccq.MMM.....MMM.........',
    '......MMM.......MMM........',
    '.....NNNN.......NNNNN......',
    '......NNN........NNN.......',
  ],
  hug: [ // squeezing himself once more
    '.......LSSSSSSSSSSs........',
    '......MMsSSSSSSSssMM.......',
    '.....MMMKDDDMDDDKMMM.......',
    '.....MMMMNNNKNNNMMMM.......',
    '.....KKMMNNNKNNNMMKK.......',
    '...CCC.KKZZZZZZKK..........',
    '..CCCcc.YYYYYYYYY..........',
    '..Ccccq.YYYYKYYYY..........',
    '...ccq..XXXXKXXXX..........',
    '......NNNNN..NNNNNN........',
  ],
};
function middle(face, body, ears, { up = 0, foot = -2 } = {}) {
  const b = M_BODY[body], top = foot + 1 - b.length, T = top + up - M_HEAD.length;
  return { ...build([[b, -13, top], [stampOn(M_HEAD, M_FACE[face]), -8, T]], { en: [-5, T + 2.6], ef: [4, T + 2.6], knot: [-6, T + 13.6], headAt: [0, T + 6.5], size: 0.8 }), ears };
}

// ---------------------------------------------------------------- shrink effects
// A streak of light along a path: path(t) = [x, y, ...anything], half(t) = half its width, t from 0 to 1.
// White in the middle, darker toward the edges. Returns pixels [x, y, colour, path point].
function streak(path, half) {
  const dots = new Map();
  for (const [col, d] of [['4', 0], ['3', 0.44], ['2', 0.82], ['1', 1.32]]) for (let k = 0; k <= 260; k++) {
    const t = k / 260, p = path(t), r = half(t) + 0.5 - d;
    if (r > 0.1) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) if (Math.hypot(i, j + d * 0.45) < r + 0.35) { const x = Math.round(p[0] + i), y = Math.round(p[1] + j); dots.set(x * 1000 + y, [x, y, col, p]); }
  }
  return [...dots.values()];
}
// A streak that climbs round him like a corkscrew, thin at its tail, thick at its head. Its near side
// passes in front of him, its far side behind. y0, y1 = heights, r0, r1 = radius, from, turns = where
// it starts and how often it goes round, ease = above 1 it stays low at first.
function corkscrew(back, front, { y0, y1, r0, r1, from, turns, w = 2.5, ease = 1 }) {
  const path = (t) => { const a = (from + turns * t) * Math.PI * 2, r = r0 + (r1 - r0) * t; return [Math.cos(a) * r, y0 + (y1 - y0) * t ** ease + Math.sin(a) * r * 0.24, Math.sin(a) > 0]; };
  for (const [x, y, col, p] of streak(path, (t) => (w * Math.min(t ** 0.8, (1.04 - t) * 5)) / 2)) if (y < -1) (p[2] ? front : back).px(x, y, col);
}
// Two ribbons that wrap him from both sides: one starts in front of his feet, the other behind them.
function twister(back, front, r0, r1, y1) {
  corkscrew(back, front, { y0: -1, y1, r0, r1, from: 0.02, turns: 0.63, ease: 2 });
  corkscrew(back, front, { y0: -1, y1, r0, r1, from: 0.74, turns: 0.36, ease: 1.1 });
}
// Round pop flash. POP is its right half, corner by corner; the left half mirrors it. k = size,
// y0 = middle, shades = colours from the outline inward, one per pixel, so every band is even.
const POP = [[0, -23], [4, -11], [13, -14.5], [10, -5], [22, 0], [10, 5], [13, 14.5], [4, 11], [0, 16]];
function burst(f, k, y0, shades) {
  const P = [...POP, ...POP.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y * k]);
  const R = Math.ceil(23 * k) + 2, w = 2 * R + 1;
  let m = Array.from({ length: w * w }, (_, i) => {
    const x = (i % w) - R, y = ((i / w) | 0) - R + 0.5; let c = false;
    for (let a = 0, b = P.length - 1; a < P.length; b = a++) { const [xi, yi] = P[a], [xj, yj] = P[b]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; }
    return c ? 1 : 0;
  });
  for (let d = 0; m.some(Boolean); d++) {
    const next = m.map((v, i) => (v && m[i - 1] && m[i + 1] && m[i - w] && m[i + w] ? 1 : 0));
    m.forEach((v, i) => { if (v && !next[i]) f.px((i % w) - R, ((i / w) | 0) - R + y0, shades[Math.min(d, shades.length - 1)]); });
    m = next;
  }
}
const PUFF = [ // poof cloud: light from the top left, two sizes
  ['....4444...', '..44222344.', '.4221222334', '42212222334', '42222233334', '.4333333344', '..44444444.'],
  ['..444...', '.42234..', '42223444', '43333334', '.444444.'],
];
const TW = { // twinkles and darts
  s: ['.4.', '414', '.4.'],
  m: ['..4..', '..2..', '42124', '..2..', '..4..'],
  ne: ['...4', '..33', '.12.', '11..'], nw: ['4...', '33..', '.21.', '..11'],
};
const tw = (f, k, ...at) => at.forEach(([x, y]) => f.stamp(TW[k], x - (TW[k][0].length >> 1), y - (TW[k].length >> 1)));
const light = (fn) => (b, t) => { fn(t, b); return { back: b, front: t }; };
const shrink = {
  name: 'shrink', title: 'Shrink', power: 'shrink', loop: false, headJump: 10,
  frames: [
    // a deep breath, up on his toes, while the light starts to spin round his feet
    { ms: 180, ground: true, scarfover: 1, pose: { ...STAND, hip: [0, -11], chest: [0, -16.6], head: [0, -4], nfoot: [-4.5, -7, 1], ffoot: [4, -7, 1], narm: [-17, -24], farm: [17, -24], nelb: [-11, -17], felb: [11, -17], npaw: 'open', fpaw: 'open',
      tail: [-9, -9], ears: [-0.2, 0, 0.15, 0.1], face: { brow: 'high', eye: 'open', mouth: 'gasp' } },
      fx: light((t, b) => { corkscrew(b, t, { y0: -3, y1: -13, r0: 13, r1: 19, from: 0.05, turns: 0.95, w: 2.2 }); tw(t, 's', [-20, -30], [21, -26]); }) },
    // squeezes himself with all his might
    { ms: 160, ground: true, scarfover: 1, pose: { hip: [0, -7.6], chest: [0, -12], head: [0, 1], nfoot: [-3.4, -4, 0], ffoot: [3.4, -4, 0], nknee: [-2.4, -6], fknee: [2.4, -6], narm: [-1.6, -11], farm: [3.6, -11], nelb: [-8, -9.6], felb: [8, -9.6], order: { farm: 11 },
      tail: [-8.6, -5], ears: [-1, -0.45, 0.9, 0.5], face: { brow: 'set', eye: 'tight', mouth: 'teeth' } },
      fx: light((t, b) => { twister(b, t, 21, 19, -37); tw(t, 'm', [-22, -38]); tw(t, 's', [16, -44], [24, -40]); }) },
    // pop: the first size down, all paws flung out
    { ms: 90, core: middle('yelp', 'pop', [-0.45, -0.1, 0.45, 0.1], { up: 3, foot: -8 }),
      fx: light((t, b) => { burst(b, 1.12, -20, ['4', '3', '3', '2', '2', '1']); t.stamp(PUFF[0], -29, -7); t.stamp(PUFF[0], 19, -7, true); }) },
    // and squeezes again
    { ms: 120, ground: true, core: middle('tight', 'hug', [-0.95, -0.4, 0.85, 0.5]),
      fx: light((t, b) => { twister(b, t, 18, 16, -29); tw(t, 'm', [17, -34]); tw(t, 's', [-19, -31]); }) },
    // pop: tiny
    { ms: 90, core: tiny({ ears: 'half', body: 'pop', mouth: 'joy', up: 4, foot: -9 }),
      fx: light((t, b) => { burst(b, 0.86, -17, ['4', '3', '2', '2', '1']); tw(t, 'ne', [17, -32]); tw(t, 'nw', [-18, -32]); t.stamp(PUFF[1], -25, -5); t.stamp(PUFF[1], 17, -5, true); }) },
    // lands, bounces once
    { ms: 80, ground: true, core: tiny({ eye: 'tight', mouth: 'grit', ears: 'splay', body: 'squash' }),
      fx: light((t) => { tw(t, 's', [0, -30], [-23, -16], [22, -16]); t.stamp(PUFF[1], -22, -5); t.stamp(PUFF[1], 14, -5, true); }) },
    { ms: 90, core: tiny({ ears: 'half', body: 'hop', foot: -5 }),
      fx: light((t) => { tw(t, 's', [13, -27], [-14, -23]); }) },
    // and stands there, proud, looking up at a very big world
    { ms: 700, ground: true, vel: [1.8, 0.8], core: tiny({ ears: 'tip', lift: 1, body: 'proud' }),
      fx: light((t) => { tw(t, 'm', [11, -25]); }) },
  ],
};

// ================================================================ ghost phase (8)
// He floats up and down with his arms stretched out, and a slow wave runs from paw to paw. Below the
// shorts his legs thin out into two wisps of mist that swing behind him.
// One wisp: a tapered ribbon from his ankle [x, y] through a bend to its tip, light on the upper left.
function wisp(f, a, b, c, r0) {
  const P = [];
  for (let k = 0; k <= 36; k++) { const t = k / 36, u = 1 - t; P.push([u * u * a[0] + 2 * u * t * b[0] + t * t * c[0], u * u * a[1] + 2 * u * t * b[1] + t * t * c[1], r0 * (1 - t) ** 0.8 + 0.7]); }
  for (const [d, off, col] of [[0, 0, '4'], [0.8, 0.3, '3'], [1.5, 0.6, '2']]) for (const [x, y, r] of P) {
    const q = r - d; if (q <= 0.4) continue;
    const X = x - off, Y = y - off * 0.5;
    for (let j = Math.floor(Y - q); j <= Y + q; j++) for (let i = Math.floor(X - q); i <= X + q; i++) if ((i + 0.5 - X) ** 2 + (j + 0.5 - Y) ** 2 < q * q) f.px(i, j, col);
  }
}
const PUFFS = [['.33.', '3223', '3233', '4334', '.44.'], ['.3.', '324', '.4.']]; // loose bits of mist
const puff = (f, age, x, y) => age < 4 && f.stamp(PUFFS[age >> 1], Math.round(x - age * 1.5), Math.round(y + age * 0.5));
// His body without the feet: the mist takes over below the shorts.
const footless = (pose, y) => { const c = core(pose); return { ...c, rows: c.rows.slice(0, y + 5 - c.y) }; };
const ghost = {
  name: 'ghost', title: 'Ghost Phase', edge: false, form: 'ghost', power: 'ghost', loop: true, ms: 120, reach: 20,
  frames: Array.from({ length: 8 }, (_, i) => {
    const w = (i * Math.PI) / 4, sn = Math.sin(w), cs = Math.cos(w), y = Math.round(-15 - sn * 2.4), sway = Math.sin(w - 0.9) * 2.4;
    const near = [-6 - sway * 0.4, 3], far = [1 - sway * 0.4, 3.4];
    const pose = shift({
      head: [Math.round(cs * 0.8), 0], nfoot: [...near, 2], ffoot: [...far, 2], nknee: [-4, -3], fknee: [2.2, -3],
      narm: [-18, -22.6 - cs * 4.4], farm: [18, -22.6 + cs * 4.4], nelb: [-11.6, -16.4 - sn * 2.4], felb: [11.6, -16.4 + sn * 2.4], npaw: 'open', fpaw: 'open',
      ears: [-0.4 + sn * 0.2, -0.2, 0.4 + sn * 0.2, 0.3], face: i > 0 && i < 5 ? 'yell' : 'bright', tail: [-9, -6.4],
    }, 0, y);
    return {
      vel: [0.8, cs * 1.4], pose, core: footless(pose, y),
      fx: (back, front) => {
        const tipF = [far[0] - 7 - sway * 1.6, y + 9], tipN = [near[0] - 10 - sway * 2, y + 6];
        wisp(front, [2.2, y + 1], [far[0] + 1.6 - sway * 0.6, y + 6], tipF, 2.7);
        wisp(front, [-4.2, y + 1], [near[0] + 0.4 - sway * 0.6, y + 6], tipN, 2.8);
        puff(front, i, tipN[0] - 5, tipN[1] - 1); puff(front, (i + 4) % 8, tipF[0] - 4, tipF[1]);
        return { back, front };
      },
    };
  }),
};

// ================================================================ star hook (8)
const HOOK = [25, -63]; // where the star catches
// Wraps a small drawing in a one-pixel line.
function outlined(rows, ch) {
  const w = rows[0].length + 2, h = rows.length + 2, at = (x, y) => (rows[y - 1] || '')[x - 1] || '.';
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) =>
    (at(x, y) !== '.' ? at(x, y) : at(x + 1, y) !== '.' || at(x - 1, y) !== '.' || at(x, y + 1) !== '.' || at(x, y - 1) !== '.' ? ch : '.')).join(''));
}
const STAR = outlined([
  '....2....',
  '....2....',
  '...213...',
  '222113333',
  '.2111234.',
  '..21123..',
  '..21234..',
  '.223.334.',
  '.2.....4.',
], '5');
const starAt = (fx, [x, y]) => fx.stamp(STAR, x - 5, y - 5);
// Straight one-pixel line, walked along its long axis so the steps stay even. paint(k, n) gives the colour.
function trace(fx, x0, y0, x1, y1, paint) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let k = 0; k <= n; k++) fx.px(x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n, paint(k, n));
}
// The line of light: a bright strand with slow glints and a plain darker side.
const rope = (fx, from, to) => {
  trace(fx, from[0] + 1, from[1], to[0] + 1, to[1], () => '4');
  trace(fx, from[0], from[1], to[0], to[1], (i) => (i % 6 < 3 ? '1' : '2'));
};
// The catch: a bigger star, white hot, with three long beams (the line is the fourth) and four darts.
const LIT = outlined([
  '......1......',
  '......1......',
  '.....111.....',
  '.....111.....',
  '1111111111122',
  '.11111111122.',
  '..111111122..',
  '...1111112...',
  '...1111122...',
  '..111111222..',
  '..1111.2222..',
  '.111.....222.',
  '.1.........2.',
], '5');
const DART = [[8, 8, '1'], [9, 8, '1'], [9, 9, '1'], [10, 9, '1'], [10, 10, '2'], [11, 10, '3'], [11, 11, '3'], [12, 12, '4']];
function flash(fx, [x, y]) {
  fx.stamp(LIT, x - 7, y - 7);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, -1]]) for (let k = 10; k <= 18; k++) fx.px(x + dx * k, y + dy * k, k < 14 ? '1' : k < 17 ? '3' : '4');
  DART.forEach(([dx, dy, c]) => { for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) fx.px(x + dx * sx, y + dy * sy, c); });
}
// Hanging on the line at angle a (degrees from straight down, + = he is still left of the star).
// Everything is measured from the upper paw, so he really hangs from it. The far arm goes up outside
// the line and the near arm inside it, so both can be seen.
function hang({ a, len = 26, head = [-14, 7], hip, nfoot, ffoot, nknee, fknee, ms, vel, ears, tail }) {
  const r = (a * Math.PI) / 180, top = [Math.round(HOOK[0] - Math.sin(r) * len), Math.round(HOOK[1] + Math.cos(r) * len)];
  const T = ([x, y, ...t]) => [top[0] + x, top[1] + y, ...t];
  return {
    ms, vel,
    pose: {
      ...SIDE, face: 'yell', head: [top[0] + head[0], top[1] + head[1] + 23], chest: T([head[0] + 3, head[1] + 11.6]), hip: T(hip),
      farm: T([1.4, 0]), narm: T([-0.6, 6]), npaw: 'grip', fpaw: 'grip', nelb: T([-4, 16]), felb: T([4.6, 11]),
      nfoot: T(nfoot), ffoot: T(ffoot), nknee: T(nknee), fknee: T(fknee), nthigh: 2.6, fthigh: 2.4, order: { narm: 30 }, tail: T(tail), ears,
    },
    fx: (back) => { rope(back, HOOK, top); starAt(back, HOOK); return { back }; },
  };
}
const SIDE = { view: 'side', neck: 0.4, spread: 0.4, stand: 0 };
const AIM = { brow: 'up', eye: 'up', mouth: 'grin' };
const starHook = {
  name: 'star', title: 'Star Hook', power: 'star', loop: false, headJump: 15, reach: 24, scarfover: 1,
  frames: [
    // spots the glint up there and lets a star grow in his paw
    { ms: 260, ground: true, pose: { ...STAND, face: AIM, narm: [-14, -15], npaw: 'open', nelb: [-10.5, -10], ears: [-0.3, -0.06, 0.1, 0.1] },
      fx: (back, front) => { front.spark(HOOK[0], HOOK[1], 3, '1', '4'); front.spark(-15, -22, 2, '1', '3'); return { back, front }; } },
    // winds up: star behind his head, other paw taking aim, front foot lifted
    { ms: 200, ground: true, vel: [0.8, 0], pose: { hip: [-1.5, -8], chest: [-3, -12.6], head: [-3, 1], nfoot: [-5.5, -4, 0], ffoot: [6.5, -6, 7], nknee: [-4.5, -7], fknee: [5, -9.5],
      narm: [-17, -21], nelb: [-12, -13], farm: [15, -23], felb: [6, -14], fpaw: 'open', face: { ...AIM, brow: 'set' }, ears: [-0.5, -0.12, -0.1, 0], tail: [-10.5, -6] },
      fx: (back, front) => { starAt(front, [-19, -25]); return { back, front }; } },
    // throws with his whole body: the star whips over his head
    { ms: 60, ground: true, vel: [3, 0], pose: { ...SIDE, hip: [1, -9], chest: [5, -14], head: [4, -1], nfoot: [-7, -7, 1], ffoot: [10, -4, 0], nknee: [-1, -7], fknee: [9, -9], nthigh: 2.6, fthigh: 2.4,
      narm: [21, -30], nelb: [15, -14], order: { narm: 30 }, npaw: 'open', farm: [-10, -14], felb: [-3, -10.6], fpaw: 'open', face: 'yell', ears: [-1, -0.3, -0.7, -0.3], tail: [-5, -9.5] },
      fx: (back, front) => { const s = [25, -46]; whip(back); rope(back, s, [22, -32]); starAt(front, s); return { back, front }; } },
    // it catches: both paws on the line, up on his toes
    { ms: 130, ground: true, vel: [2, 1.2], pose: { ...SIDE, hip: [0, -11], chest: [2, -16.6], head: [2, -4], nfoot: [-5, -7, 1], ffoot: [4, -7, 1], nknee: [-2, -9], fknee: [5, -10.4], nthigh: 2.4, fthigh: 2.4,
      narm: [17, -29], npaw: 'grip', nelb: [12.4, -15.4], farm: [18.6, -34.2], fpaw: 'grip', felb: [21.6, -22], order: { narm: 30 }, face: 'normal', ears: [-0.4, -0.1, -0.1, 0], tail: [-6.4, -11] },
      fx: (back, front) => { rope(back, HOOK, [18, -35]); flash(front, HOOK); return { back, front }; } },
    // off his feet, down through the bottom of the arc and up the other side
    hang({ ms: 80, a: 38, hip: [-16, 23], nfoot: [-25, 28, 3], ffoot: [-20, 32, 2], nknee: [-18, 28], fknee: [-14, 29], tail: [-21, 22], ears: [-0.7, -0.3, -0.5, -0.2], vel: [4, 3] }),
    hang({ ms: 80, a: 8, hip: [-12, 24], nfoot: [-19, 28, 3], ffoot: [-10.6, 30, 1], nknee: [-12.6, 28.4], fknee: [-7, 27], tail: [-18, 24], ears: [-1.05, -0.3, -0.7, -0.3], vel: [4.2, 1.2] }),
    hang({ ms: 90, a: -22, hip: [-7, 24], nfoot: [3, 28, 7], ffoot: [6, 23, 7], nknee: [-1, 25], fknee: [1, 21.6], tail: [-13, 26], ears: [-1.2, -0.3, -0.8, -0.35], vel: [4, -0.4] }),
    // lets go at the top and flies on, arms wide, while glitter falls out of the star
    { ms: 400, vel: [2, -1], pose: shift({ ...SIDE, neck: 0.3, spread: 0.6, hip: [-3, -6], chest: [0, -13], head: [0, 0], nfoot: [-13, 0, 3], ffoot: [0, 4, 1], nknee: [-7, -1], fknee: [3, -1.4], nthigh: 2.6, fthigh: 2.4,
      narm: [-17, -23], npaw: 'open', nelb: [-11, -16], farm: [18, -28], fpaw: 'open', felb: [11, -16], face: 'yell', ears: [-0.8, -0.2, -0.4, -0.2], tail: [-9, -9] }, 35, -13),
      fx: (back, front) => { letGo(back); return { back, front }; } },
  ],
};
// The path of the thrown star: a tapered arc over his ears.
function whip(fx) {
  const P = [[-20, -26], [-20, -52], [6, -62], [24, -47]], at = (t, i) => { const u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; };
  streak((t) => [at(t, 0), at(t, 1)], (t) => 0.4 + t * 1.7).forEach(([x, y, col]) => fx.px(x, y, col));
}
// The line is gone, and glitter falls out of the star.
function letGo(fx) {
  starAt(fx, HOOK);
  fx.spark(HOOK[0] - 9, HOOK[1] + 4, 1, '1', '3'); fx.spark(HOOK[0] - 12, HOOK[1] + 12, 1, '2', '4'); fx.spark(HOOK[0] + 10, HOOK[1] - 2, 1, '1', '3');
}

// ================================================================ prism form (10)
// Frames 1 to 3 play once: he gathers light in his paws, holds it, and bursts open. Frames 4 to 10
// loop: he hovers and both arms swing one big circle, and a rainbow follows them all the way round.
// Shards: cut diamonds. h = glint, l = light side, d = dark side, o = shared dark line. Big to small.
const SHARD = [
  ['..o..', '.oho.', '.ohdo', 'ohldo', 'ohldo', 'olldo', '.oldo', '.odo.', '..o..'],
  ['..o..', '.oho.', 'ohldo', 'olldo', '.odo.', '..o..'],
  ['.o.', 'oho', 'olo', 'odo', '.o.'],
];
const HUE = ['1S4', '1A4', '134', '145'];
function shard(fx, x, y, size, hue = 0) {
  const rows = SHARD[size], [h, l, d] = HUE[hue & 3];
  fx.stamp(rows.map((r) => [...r].map((c) => ({ h, l, d }[c] || c)).join('')), Math.round(x) - (rows[0].length >> 1), Math.round(y) - (rows.length >> 1));
}
// Burst spike: a long kite, widest near its inner end, white hot in the middle with coloured edges.
function spike(fx, deg, cy, r0, r1, half, edge) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), R = Math.ceil(r1) + 2;
  for (let y = -R; y <= R && y + cy < 0; y++) for (let x = -R; x <= R; x++) {
    const u = x * c + y * s, v = Math.abs(-x * s + y * c), t = (u - r0) / (r1 - r0);
    if (t < 0 || t > 1) continue;
    const w = half * (t < 0.25 ? t / 0.25 : (1 - t) / 0.75) + 0.4;
    if (v < w) fx.px(x, y + cy, t > 0.7 ? edge[1] : v < w - 1 ? '1' : edge[0]);
  }
}
const GLOW = ['..2..', '.212.', '21112', '.212.', '..2..']; // the light between his paws
const EDGE = ['S5', '2A', '34', '45'];
// The painted rainbow: six one-pixel lanes on a ring round him. head = angle of its front end in
// degrees (0 = right, counting clockwise), len = how far it trails behind the front end.
const BANDS = ['S', 'A', '2', '3', '4', '5'], RING = { x: 1, y: -33, rx: 29, ry: 27 };
function rainbow(fx, head, len) {
  const { x: cx, y: cy, rx, ry } = RING, D = 180 / Math.PI;
  for (let y = -ry - 5.5; y <= ry + 5; y++) for (let x = -rx - 5.5; x <= rx + 5; x++) { // pixel centres
    const q = Math.hypot(x / rx, y / ry); if (q < 0.7) continue;
    const a = Math.atan2(y / ry, x / rx) * D, back = (((a - head) % 360) + 360) % 360; // he paints against the clock
    const g = Math.hypot(x / (rx * rx), y / (ry * ry)), d = ((q - 1) * q) / g; // distance from the ring line
    const px = back * 0.48, tip = Math.min(1, px / 3), tail = Math.min(1, (len - back) / 110);
    if (back > len) continue;
    const half = 3 * Math.sqrt(1 - (1 - tip) ** 2) * Math.max(0, tail) ** 0.7;
    if (Math.abs(d) > half) continue;
    fx.px(x + cx - 0.5, y + cy - 0.5, BANDS[Math.max(0, Math.min(5, Math.floor(3 - d)))]);
  }
}
const TURN = 360 / 7;
const onRing = (deg, k = 1) => [RING.x + Math.cos((deg * Math.PI) / 180) * RING.rx * k, RING.y + Math.sin((deg * Math.PI) / 180) * RING.ry * k];
function prismFx(f) {
  return (back, front) => {
    if (f === 0) { [[-28, -20, 1], [-20, -42, 2], [22, -40, 1], [29, -16, 2]].forEach(([x, y, z], i) => shard(back, x, y, z, i)); }
    if (f === 1) {
      front.stamp(GLOW, -2, -13);
      [180, 215, 250, 290, 325, 360].forEach((d, k) => spike(back, d, -14, [24, 26, 30, 30, 26, 24][k], [33, 36, 40, 40, 36, 33][k], 1.4, EDGE[k & 3]));
      [[-21, -27, 2], [0, -48, 2], [21, -27, 2]].forEach(([x, y, z], i) => shard(back, x, y, z, i));
    }
    if (f === 2) {
      [-90, -45, -135, 0, 180, 40, 140].forEach((d, k) => spike(back, d, -29, 22, [56, 50, 50, 46, 46, 42, 42][k], 3.4, EDGE[k & 3]));
      [-68, -112, -22, -158, 20, 160].forEach((d, k) => spike(back, d, -29, 26, 40, 2, EDGE[(k + 2) & 3]));
    }
    if (f > 2) {
      const head = 42 - (f - 3) * TURN;
      rainbow(back, head, 215);
      [[-34, 0], [-66, 1], [-94, 2]].forEach(([d, z], i) => shard(back, ...onRing(head + d, 1.05), z, i));
    }
    return { back, front };
  };
}
const PAINT = [ // near paw, far paw, bob, sway: the two arms chase each other round the circle
  [[-12.5, -12], [15, -10], 0, 0],
  [[-14.5, -19], [19.5, -16], -1, 1],
  [[-16, -27], [19.5, -25], -1, 1],
  [[-16.6, -31], [17, -31], -2, 0],
  [[-18.5, -27], [16, -32], -2, -1],
  [[-19, -18], [17.5, -28], -1, -1],
  [[-15.5, -11], [18.5, -19], -1, 0],
];
const elbowOut = ([x, y], s) => (y < -30 ? [13 * s, -19] : y < -24 ? [12.6 * s, -17.6] : [10.4 * s, y < -14 ? -14 : -13.6]);
const hover = ([n, f, bob, sway], i) => shift({
  hip: [0, -8], chest: [sway * 0.6, -13], head: [sway, 0], nfoot: [-6 + sway, -1.4, 2], ffoot: [5.6, -3.4 + (i & 1) * 0.6, 1], nknee: [-3.6, -4], fknee: [7, -8], nthigh: 2.2, fthigh: 2.6,
  narm: n, farm: f, nelb: elbowOut(n, -1), felb: elbowOut(f, 1), npaw: 'open', fpaw: 'open',
  tail: [-9, -6], ears: [-0.3 - sway * 0.12, -0.1, 0.24 - sway * 0.12, 0.2], face: i > 0 && i < 6 ? 'yell' : 'bright',
}, 0, -13 + bob);
const prismPose = [
  // opens his arms and lets the light come to him
  { hip: [0, -7.4], chest: [0, -12], head: [0, 1], nfoot: [-6, -4, 0], ffoot: [6, -4, 0], nknee: [-7, -7.4], fknee: [7, -7.4], nthigh: 2.4, fthigh: 2.4, narm: [-15.6, -9], farm: [15.6, -9], nelb: [-10, -12.6], felb: [10, -12.6], npaw: 'open', fpaw: 'open',
    tail: [-10, -5], ears: [-0.5, -0.2, 0.4, 0.3], face: { brow: 'set', eye: 'firm', mouth: 'grin' } },
  // holds it tight
  { hip: [0, -7.2], chest: [0, -11.4], head: [0, 2], nfoot: [-5.4, -4, 0], ffoot: [5.4, -4, 0], nknee: [-5.4, -6.4], fknee: [5.4, -6.4], nthigh: 2.2, fthigh: 2.2, narm: [-1.6, -10.4], farm: [3.6, -10.4], nelb: [-8.2, -9], felb: [8.2, -9], order: { farm: 11 },
    tail: [-9, -5], ears: [-0.95, -0.4, 0.85, 0.5], face: { brow: 'set', eye: 'tight', mouth: 'firm' } },
  // and bursts open
  shift({ hip: [0, -8], chest: [0, -13.6], head: [0, -1], nfoot: [-10, -1, 1], ffoot: [10, -2, 0], nknee: [-7, -5], fknee: [7.6, -6], nthigh: 2.4, fthigh: 2.4, narm: [-17.6, -27], farm: [17.6, -27], nelb: [-11, -17], felb: [11, -17],
    npaw: 'open', fpaw: 'open', tail: [-10, -9], ears: [-0.5, 0, 0.45, 0.1], face: 'yell' }, 0, -10),
  ...PAINT.map(hover),
];
const PRISM_MS = [130, 220, 130, 100, 100, 100, 110, 110, 100, 100];
const prism = {
  name: 'prism', edge: 'o', title: 'Prism Form', power: 'prism', loop: true, loopFrom: 3, headJump: 14, reach: 22.5,
  frames: prismPose.map((pose, f) => ({ ms: PRISM_MS[f], pose, ...(f < 2 ? { ground: true } : { form: 'prism' }), fx: prismFx(f), vel: f < 3 ? [1, 1] : [1.6, [4, 1, -1, -2, 0, 3, 4][f - 3]] })),
};

export default [shrink, tinyidle, tinyrun, ghost, starHook, prism];
