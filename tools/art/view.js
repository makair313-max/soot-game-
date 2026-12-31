// Contact-sheet helpers: turn palette-index buffers into zoomed PNGs on dark and light.
import { COLORS } from '../../src/art/palette.js';
import { Img, hex, label } from './png.js';
const PAL = COLORS.map((c) => (c ? hex(c) : [0, 0, 0, 0]));
export const DARK = hex('#0E0B20'), LIGHT = hex('#BFE8FF');
export function toRGBA(idx, w, h, pal = PAL) {
  const d = new Uint8Array(w * h * 4);
  idx.forEach((v, i) => { if (v) d.set(pal[v], i * 4); });
  return { w, h, d };
}
export function crop(src, x, y, w, h) {
  const d = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const X = x + i, Y = y + j;
    if (X < 0 || Y < 0 || X >= src.w || Y >= src.h) continue;
    d.set(src.d.subarray((Y * src.w + X) * 4, (Y * src.w + X) * 4 + 4), (j * w + i) * 4);
  }
  return { w, h, d };
}
// frames: [{name, img}] -> grid, dark on top row, light below
export function sheet(frames, { cols = 6, scale = 8, ground = null, path }) {
  const fw = frames[0].img.w, fh = frames[0].img.h, rows = Math.ceil(frames.length / cols);
  const cw = fw * scale + 4, ch = (fh * scale + 4) * 2 + 14;
  const im = new Img(cols * cw, rows * ch, hex('#606070'));
  frames.forEach((f, k) => {
    const x = (k % cols) * cw + 2, y = Math.floor(k / cols) * ch + 2;
    label(im, f.name, x + 2, y, [255, 255, 255, 255], 2);
    for (const [n, bg] of [[0, DARK], [1, LIGHT]]) {
      const yy = y + 12 + n * (fh * scale + 4);
      im.rect(x, yy, fw * scale, fh * scale, bg);
      if (ground !== null) im.rect(x, yy + ground * scale, fw * scale, (fh - ground) * scale, n ? hex('#7CC35B') : hex('#3A2A6A'));
      im.blit(f.img, x, yy, scale);
    }
  });
  im.save(path);
}
