// Print a palette-index buffer as characters, for reading exact pixels.
import { CHAR } from '../../src/art/palette.js';
export function ascii(idx, w, x, y, cw, ch) {
  const out = [];
  for (let j = y; j < y + ch; j++) { let r = ''; for (let i = x; i < x + cw; i++) r += CHAR[idx[j * w + i]]; out.push(r); }
  return out;
}
