// Usage: node tools/art/dump.js <anim name> <frame number>   prints the exact pixels of a frame.
import { loadAnims, settle } from './preview.js';
import { bakeAnim } from './soot/lib.js';
import { W, H, OX, GY } from '../../src/art/soot/compose.js';
import { ascii } from './ascii.js';
const [name, n] = process.argv.slice(2);
const d = (await loadAnims({ strict: false })).find((q) => q.name === name);
const a = bakeAnim(d), px = settle(a).frames[n - 1].px;
let x0 = 99, x1 = 0, y0 = 99, y1 = 0;
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (px[y * W + x]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
console.log(`${name} frame ${n}: columns ${x0 - OX} to ${x1 - OX}, rows ${y0 - GY} to ${y1 - GY}`);
ascii(px, W, x0, y0, x1 - x0 + 1, y1 - y0 + 1).forEach((r, i) => console.log(String(y0 + i - GY).padStart(4), r));
