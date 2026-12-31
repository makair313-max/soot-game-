// Soot's head, drawn by hand as pixel rows (interior only: the outline and rim are added later).
// D = mid fur, M = light fur, K = dark fur. 14 x 11 pixels, used unchanged in every frame.
export const HEAD = [
  '....DDDDDD....',
  '..MMMDDDDDDD..',
  '.MMMDDDDDDDDD.',
  '.MMDDDDDDDDDD.',
  'MMDDDDDDDDDDDD',
  'MMDDDDDDDDDDDD',
  'MMDDDDDDDDDDDD',
  'MMDDDDDDDDDDDD',
  'MMMDDDDMDDMDDD',
  '.MMMDDMMMMMDD.',
  '...MMDDMMDDD..',
];
export const HEAD_W = 14, HEAD_H = 11;

// Eyes are 4 x 5. Each entry is a pair [near, far] that always sits on the same row, so the
// eyes stay level and matching. Slanted lids are exact mirror images of each other.
const mir = (rows) => rows.map((r) => [...r].reverse().join(''));
const lids = (near) => [near, near.map((r, i) => (/W/.test(r) ? r : mir([r])[0]))];
export const EYES = {
  open:   lids(['.AA.', 'AWKA', 'AKKA', 'AKKA', '.aa.']),
  half:   lids(['.MM.', 'KKKK', 'AKKA', 'AKKA', '.aa.']),
  low:    lids(['....', '.MM.', 'KKKK', 'AKKA', '.aa.']),
  closed: lids(['....', '....', 'K..K', 'RRRR', '....']),
  happy:  lids(['....', '.AA.', 'A..A', 'A..A', '....']),
  wide:   lids(['AAAA', 'AWKA', 'AKKA', 'AAAA', '.aa.']),
  mad:    lids(['KK..', 'AAKK', 'AWKA', 'AKKA', '.aa.']),
  sad:    lids(['..KK', 'KKAA', 'AWKA', 'AKKA', '.aa.']),
  hurt:   lids(['A...', '.AA.', '...A', '.AA.', 'A...']),
  up:     lids(['.AA.', 'AWKA', 'AKKA', 'AAAA', '.aa.']),
};
// Eye position inside the head grid.
export const EYE_NEAR = [3, 3], EYE_FAR = [9, 3];
// Nose + mouth stamps, 4 wide, drawn from one pixel left of the nose.
export const NOSE = [7, 7];
export const MOUTHS = {
  calm:  ['.PP.', '..K.'],
  smile: ['.PP.', 'K..K', '.KK.'],
  open:  ['.PP.', '.mm.', '.tt.'],
  grit:  ['.PP.', '.WW.'],
  sad:   ['.PP.', '.KK.', 'K..K'],
  twitch: ['PP..', '..K.'],
};
