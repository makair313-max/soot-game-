// Minimal PNG writer + image helpers used by the art tools (no dependencies).
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

export class Img {
  constructor(w, h, bg = [0, 0, 0, 0]) {
    this.w = w | 0; this.h = h | 0;
    this.d = new Uint8Array(this.w * this.h * 4);
    if (bg[3]) this.rect(0, 0, w, h, bg);
  }
  rect(x, y, w, h, c) {
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++)
      for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) this.px(i, j, c);
  }
  px(x, y, c) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const o = (y * this.w + x) * 4, a = (c[3] ?? 255) / 255;
    if (a >= 1) { this.d[o] = c[0]; this.d[o + 1] = c[1]; this.d[o + 2] = c[2]; this.d[o + 3] = 255; return; }
    if (a <= 0) return;
    for (let k = 0; k < 3; k++) this.d[o + k] = Math.round(this.d[o + k] * (1 - a) + c[k] * a);
    this.d[o + 3] = Math.max(this.d[o + 3], c[3]);
  }
  // Draw an RGBA image {w,h,d} at integer scale.
  blit(src, x, y, s = 1) {
    for (let j = 0; j < src.h; j++) for (let i = 0; i < src.w; i++) {
      const o = (j * src.w + i) * 4;
      if (!src.d[o + 3]) continue;
      const c = [src.d[o], src.d[o + 1], src.d[o + 2], src.d[o + 3]];
      this.rect(x + i * s, y + j * s, s, s, c);
    }
  }
  save(path) {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    for (let y = 0; y < this.h; y++) {
      raw[y * (this.w * 4 + 1)] = 0;
      Buffer.from(this.d.buffer, y * this.w * 4, this.w * 4).copy(raw, y * (this.w * 4 + 1) + 1);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0); ihdr.writeUInt32BE(this.h, 4);
    ihdr[8] = 8; ihdr[9] = 6;
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
  }
}

export function hex(h) {
  h = h.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 255];
}

// 3x5 letters for labelling QA contact sheets.
const GLYPH = {
  '0': [7,5,5,5,7], '1': [2,6,2,2,7], '2': [7,1,7,4,7], '3': [7,1,7,1,7], '4': [5,5,7,1,1],
  '5': [7,4,7,1,7], '6': [7,4,7,5,7], '7': [7,1,1,1,1], '8': [7,5,7,5,7], '9': [7,5,7,1,7],
  a: [2,5,7,5,5], b: [6,5,6,5,6], c: [3,4,4,4,3], d: [6,5,5,5,6], e: [7,4,6,4,7], f: [7,4,6,4,4],
  g: [3,4,5,5,3], h: [5,5,7,5,5], i: [7,2,2,2,7], j: [1,1,1,5,2], k: [5,5,6,5,5], l: [4,4,4,4,7],
  m: [5,7,7,5,5], n: [6,5,5,5,5], o: [2,5,5,5,2], p: [6,5,6,4,4], q: [2,5,5,6,3], r: [6,5,6,5,5],
  s: [3,4,2,1,6], t: [7,2,2,2,2], u: [5,5,5,5,7], v: [5,5,5,5,2], w: [5,5,7,7,5], x: [5,5,2,5,5],
  y: [5,5,2,2,2], z: [7,1,2,4,7], '-': [0,0,7,0,0], '.': [0,0,0,0,2], ':': [0,2,0,2,0], '/': [1,1,2,4,4],
};
export function label(img, text, x, y, c = [255, 255, 255, 255], s = 2) {
  for (const ch of String(text).toLowerCase()) {
    const g = GLYPH[ch];
    if (g) for (let r = 0; r < 5; r++) for (let b = 0; b < 3; b++)
      if (g[r] & (4 >> b)) img.rect(x + b * s, y + r * s, s, s, c);
    x += 4 * s;
  }
}
