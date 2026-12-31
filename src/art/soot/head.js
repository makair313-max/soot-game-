// Soot's head and all his faces, drawn by hand as pixel rows (outline and rim light come later).
// The bare head never changes. A face is brows + eyes + nose + mouth (+ tears or sweat) stamped on
// the skin pixels, so any face works in any pose and can change while an animation plays.
//
// D hair and dark fur, M lit hair strands, d e f face skin (dark, light, muzzle).
import { rotRows } from '../raster.js';
import { C } from '../palette.js';

export const HEADS = {
  // three-quarter view: standing, jumping, almost everything
  front: { rows: [
    '.........DDDD......',
    '.......DDMMDD......',
    '.......DDMDDD.DD...',
    '...DDDDDDMMDDDDDD..',
    '..DDDMMDDDMDDMDDDD.',
    '.DDDeeDDDDDeeeeDDD.',
    '.DDeeeeeDDeeeeeeDD.',
    '.DDeeeeeeeeeeeeeDD.',
    '.DdeeeeeeeeeeeeedD.',
    '.DdeeeeeeeeeeeeedD.',
    'DDdeeeeeeeeeeeeedDD',
    'DDdeeeeeeeeeeeeedDD',
    '.DDdeefffffeeeddD..',
    '..DDdeffffffffdDD..',
    '...DDdfffffffddD...',
    '.....DDddffdDDD....',
  ], near: [3, 7], far: [11, 7], brow: [2, 5], browFar: [11, 5], nose: [8, 11], mouth: [6, 12], ears: [[-5.4, -3.6], [5, -3.6]] },
  // turned toward where he is going: on all fours and climbing. The muzzle leads, the far eye is half hidden.
  side: { rows: [
    '......DDD...........',
    '....DDDDDDDD........',
    '...DDDDMDDDDDD......',
    '..DDDDMMDDDMDDDD....',
    '.DDDDDMDDDMMDDDDDD..',
    '.DDDDDDDDDDDDDDDDDD.',
    '.DDDDeeeeeDDeeeeeDD.',
    '.DDDeeeeeeeeeeeeeeD.',
    '.DDdeeeeeeeeeeeeeeD.',
    'DDDdeeeeeeeeeeeeeee.',
    'DDDdeeeeeeeeeeeefffff',
    '.DDDdeeeeeeeffffffff',
    '..DDDdeeefffffffffff',
    '...DDDddeffffffffd..',
    '.....DDDDddfffddD...',
  ].map((r) => r.slice(0, 20).padEnd(20, '.')), near: [6, 6], far: [14, 6], farw: 4, brow: [5, 4], browFar: [14, 4], nose: [17, 10], mouth: [10, 11], ears: [[-5, -4], [1.4, -4.6]] },
};

// The whole head uses its own copies of the fur colours (d e f), so a face can be drawn on it live.
for (const h of Object.values(HEADS)) h.rows = h.rows.map((r) => r.replaceAll('D', 'd').replaceAll('M', 'e'));

const mir = (rows) => rows.map((r) => [...r].reverse().join(''));
const same = (r) => [r, r], mirrored = (r) => [r, mir(r)];
// 5 wide, 6 tall, near and far on the same rows, so they are always level. W white, A a amber, K pupil or lid line.
export const EYES = {
  open:   same(['.....', '.WWW.', 'WWAAA', 'WAWKA', 'WAKKA', '.AAa.']),
  big:    same(['.WWW.', 'WWAAA', 'WAWKA', 'WAKKA', 'WAAAa', '.WWW.']),
  up:     same(['.WWW.', 'WAWKA', 'WAKKA', 'WAAAa', '.WWW.', '.....']),
  joy:    same(['.WWW.', 'WWAAA', 'WAWKA', 'WAKKA', '.....', '.....']),
  pin:    same(['.WWW.', 'WWWWW', 'WWAAW', 'WWAKW', 'WWWWW', '.WWW.']),
  shock:  same(['.WWW.', 'WWWWW', 'WAAAW', 'WAKAW', 'WAAAW', '.WWW.']),
  droop:  mirrored(['.....', '...WW', '.WWAA', 'WAWKK', 'WAAKK', '.AAA.']),
  mad:    [['.....', 'WW...', 'WWAA.', 'WAKKA', 'WAKKA', '.AAa.'], ['.....', '...WW', '.WAAA', 'WAKKA', 'WAKKA', '.AAa.']],
  firm:   same(['.....', '.....', 'WWAAA', 'WAWKA', 'WAKKA', '.AAa.']),
  heavy:  same(['.....', '.....', '.....', 'KKKKK', 'WAKKA', '.AAa.']),
  half:   same(['.....', '.....', 'KKKKK', 'WAWKA', 'WAKKA', '.AAa.']),
  shut:   same(['.....', '.....', '.....', 'W...W', '.WWW.', '.....']),
  arc:    same(['.....', '.....', '.WWW.', 'WW.WW', 'W...W', '.....']),
  tight:  mirrored(['.....', '.....', 'WW...', '..WWW', 'WW...', '.....']),
  lid:    same(['.....', '.....', '.....', '.....', '.WWW.', '.....']),
  weep:   mirrored(['.....', '.....', '...WW', '.WWW.', 'WW...', '.....']),
};
// 6 wide, 3 tall.
export const BROWS = {
  cocky:  [['......', 'KKKKK.', '.KKKKK'], ['.KKKK.', 'KKKKK.', '......']],
  up:     [['.KKKK.', 'KKKKKK', '......'], ['.KKKK.', 'KKKKKK', '......']],
  high:   [['.KKKK.', 'KK..KK', '......'], ['.KKKK.', 'KK..KK', '......']],
  one:    [['......', '.KKKKK', 'KKKK..'], ['.KKKK.', 'KK..KK', '......']],
  mid:    [['......', '.KKKK.', 'KKKKKK'], ['.KKKK.', 'KKKKKK', '......']],
  worry:  mirrored(['...KKK', '.KKKK.', 'KK....']),
  mad:    mirrored(['KK....', 'KKKK..', '..KKKK']),
  set:    mirrored(['......', 'KKKK..', '.KKKKK']),
  soft:   mirrored(['......', '..KKKK', 'KKK...']),
  low:    mirrored(['......', '...KKK', 'KKKKK.']),
};
export const NOSE = ['PPP', '.p.'];
// 9 wide, 4 tall. m mouth, t tongue, W teeth.
export const MOUTHS = {
  grin:   ['........K', 'K......KK', '.KKKKKKK.', '...WW....'],
  smirk:  ['.......K.', '......KK.', '.KKKKKK..', '.........'],
  smile:  ['.........', 'K.......K', '.KKKKKKK.', '.........'],
  joy:    ['.........', 'KKKKKKKKK', '.KWWWWmK.', '..KKKKK..'],
  laugh:  ['K.......K', 'KKWWWWWKK', '.KmmttmK.', '..KKKKK..'],
  laugh2: ['.........', 'KKKKKKKKK', '.KWWWWWK.', '..KmttK..'],
  small:  ['.........', '....KK...', '...KmmK..', '....KK...'],
  teeth:  ['.........', '.KKKKKKK.', 'KWKWKWKWK', '.KKKKKKK.'],
  teeth2: ['.........', '.KKKKKKK.', 'KKWKWKWKK', '.KKKKKKK.'],
  frown:  ['.........', '..KKKKK..', '.K.....K.', '.........'],
  frown2: ['.........', '..KK.KK..', '.K..K..K.', '.........'],
  wail:   ['.........', '..KKKKK..', '.KmmmmmK.', 'KKmtttmKK'],
  wail2:  ['.........', '..KKKKK..', '.KmtttmK.', '.KKKKKKK.'],
  snarl:  ['.........', 'KKKKKKKKK', 'KWWKWWKWK', '.KKKKKKK.'],
  firm:   ['.........', '........K', 'KKKKKKKK.', '.........'],
  gasp:   ['.........', '..KKKKK..', '..KmmmK..', '..KmttK..'],
  pant:   ['.........', '..KKKKK..', '..KmttK..', '...KttK..'],
  flat:   ['.........', '.........', '.KKKKKK..', '.........'],
  chew:   ['.........', '.........', '..KKKKK..', '.........'],
};
// Tears and sweat: [from the near or the far eye, x, y, rows]. U glint, u water.
export const EXTRAS = {
  tears:  [['near', 0, 5, ['.uU.', '.uUu', '.uuU', '.uUu']], ['far', 1, 5, ['.Uu.', 'uUu.', 'Uuu.', 'uU..']]],
  tears2: [['near', 0, 5, ['.Uu.', '.uuU', '.uUu', '.Uuu']], ['far', 1, 5, ['.uU.', 'Uuu.', 'uUu.', 'Uu..']]],
  drop:   [['near', 0, 6, ['U.', 'uu']]],
  drop2:  [['near', 0, 7, ['U.', 'uu']]],
  sweat:  [['near', -2, -2, ['.U', 'uu', 'uu']]],
  sweat2: [['near', -2, -1, ['.U', 'uu', 'uu']]],
  joy:    [['near', -1, 3, ['U', 'u']], ['far', 5, 3, ['U', 'u']]],
};
// Every face, with the way his ears go along with it: [near angle, near bend, far angle, far bend] added to
// the ears of whatever he is doing. alt = the second half of a small loop (a trembling lip, running tears).
export const FACES = {
  normal:     { brow: 'cocky', eye: 'open', mouth: 'grin' },
  bright:     { brow: 'up', eye: 'open', mouth: 'smirk' },
  sniff:      { brow: 'cocky', eye: 'open', mouth: 'grin', sniff: 1 },
  yell:       { brow: 'up', eye: 'open', mouth: 'joy' },
  effort:     { brow: 'set', eye: 'firm', mouth: 'teeth' },
  pain:       { brow: 'worry', eye: 'tight', mouth: 'teeth', own: 1 },   // own: a mood never replaces it
  asleep:     { brow: 'soft', eye: 'shut', mouth: 'flat', own: 1 },
  blink:      { brow: 'mid', eye: 'lid', mouth: 'grin' },
  happy:      { brow: 'up', eye: 'joy', mouth: 'joy', ears: [0.02, 0, 0, -0.1] },
  curious:    { brow: 'one', eye: 'big', mouth: 'small', ears: [-0.35, -1.75, 0, -0.35] },
  scared:     { brow: 'worry', eye: 'pin', mouth: 'teeth', extra: 'sweat', alt: { mouth: 'teeth2' }, rate: 5, ears: [-1.35, -0.5, 1.15, 0.45] },
  sad:        { brow: 'worry', eye: 'droop', mouth: 'frown', alt: { mouth: 'frown2' }, rate: 26, ears: [-1.5, -1.1, 1.2, 1.1] },
  crying:     { brow: 'worry', eye: 'weep', mouth: 'wail', extra: 'tears', alt: { mouth: 'wail2', extra: 'tears2' }, rate: 7, ears: [-1.6, -1.1, 1.35, 1.1] },
  angry:      { brow: 'mad', eye: 'mad', mouth: 'snarl', ears: [-1.05, 0.1, -1.2, -0.4] },
  determined: { brow: 'set', eye: 'firm', mouth: 'firm', ears: [-0.1, 0, -0.15, -0.35] },
  shocked:    { brow: 'high', eye: 'shock', mouth: 'gasp', ears: [0.05, 0.06, -0.05, -0.5] },
  tired:      { brow: 'low', eye: 'heavy', mouth: 'pant', extra: 'sweat', alt: { extra: 'sweat2' }, rate: 22, ears: [-1.35, -1.6, 1.05, 1.6] },
  relieved:   { brow: 'soft', eye: 'shut', mouth: 'smile', ears: [-0.65, -0.5, 0.4, 0.4] },
  laughing:   { brow: 'up', eye: 'arc', mouth: 'laugh', extra: 'joy', alt: { mouth: 'laugh2' }, rate: 7, ears: [-0.45, -0.2, 0.2, 0.2] },
};
export const EMOTIONS = ['happy', 'curious', 'scared', 'sad', 'crying', 'angry', 'determined', 'shocked', 'tired', 'relieved', 'laughing'];
// The parts of a face at one moment of its loop. t counts in 60ths of a second.
export function faceAt(face, t = 0) {
  const f = typeof face === 'string' ? FACES[face] : face;
  if (!f) throw new Error('unknown face ' + face);
  return f.alt && Math.floor(t / (f.rate || 8)) & 1 ? { ...f, ...f.alt } : f;
}

// The face while it changes from one to another. t = 60ths of a second since the change began:
// first the brows move, then the eyes blink (or widen, or sink), then the new eyes and mouth arrive.
export const CHANGE = 14;
const VIA = { shock: 'big', pin: 'big', heavy: 'half', shut: 'half' };
export function faceBetween(a, b, t) {
  if (t >= CHANGE) return b;
  if (t < 4) return { ...a, brow: b.brow, extra: null };
  if (t < 9) return { brow: b.brow, eye: VIA[b.eye] || 'lid', mouth: a.mouth };
  return { ...b, eye: VIA[b.eye] || b.eye, extra: null };
}

export function headRows(face = 'normal', view = 'front') {
  const h = HEADS[view], r = h.rows.map((s) => [...s]), f = faceAt(face);
  const put = (rows, [x, y], on = 'def') => rows.forEach((s, j) => [...s].forEach((ch, i) => { if (ch !== '.' && on.includes(r[y + j]?.[x + i] || '?')) r[y + j][x + i] = ch; }));
  const cut = (rows) => (h.farw ? rows.map((s) => s.slice(0, h.farw)) : rows); // the far side of a turned head
  const part = (table, name) => { if (!table[name]) throw new Error('unknown part of a face: ' + name); return table[name]; };
  put(part(EYES, f.eye)[0], h.near); put(cut(part(EYES, f.eye)[1]), h.far);
  put(part(BROWS, f.brow)[0], h.brow, 'def'); put(cut(part(BROWS, f.brow)[1]), h.browFar, 'def');
  put(NOSE, [h.nose[0], h.nose[1] - (f.sniff ? 1 : 0)]); put(part(MOUTHS, f.mouth), h.mouth);
  if (f.extra) for (const [eye, x, y, rows] of part(EXTRAS, f.extra)) if (eye === 'near' || !h.farw) put(rows, [h[eye][0] + x, h[eye][1] + y], 'defKW');
  return r.map((s) => s.join(''));
}

// Draw a face live on a finished frame. hd = [x, y, turn, view] of the head drawing. Only head
// pixels change, so an arm or a tail in front of his face stays in front.
const cache = new Map(), HEAD_INK = [C.d, C.e, C.f];
export function faceOn(g, [hx, hy, turn, view], face, ox, oy) {
  const f = faceAt(face), key = `${f.brow} ${f.eye} ${f.mouth} ${f.extra} ${f.sniff} ${turn} ${view}`;
  let rows = cache.get(key);
  if (!rows) cache.set(key, rows = rotRows(headRows({ ...f, alt: null }, view), turn));
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
    const k = (hy + j + oy) * g.w + hx + i + ox;
    if (rows[j][i] !== '.' && HEAD_INK.includes(g.col[k])) g.col[k] = C[rows[j][i]];
  }
}
