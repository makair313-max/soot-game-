// Usage: node tools/art/preview.js <file in anims/> [anim name ...] [--scale 6] [--out path.png] [--cols n]
// Bakes the animations, runs the real ear/scarf physics until it settles, runs the quality
// checks, and writes a contact sheet (every frame on dark and on light, plus normal size).
import { readdirSync } from 'node:fs';
import { bakeAnim } from './soot/lib.js';
import { checkAnim } from './check.js';
import { SootPlayer } from '../../src/art/soot/player.js';
import { W, H, OX, GY } from '../../src/art/soot/compose.js';
import { C, paletteFor } from '../../src/art/palette.js';
import { Img, hex, label } from './png.js';

export async function loadAnims({ strict = true, only = null } = {}) {
  const dir = new URL('./soot/anims/', import.meta.url), all = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js')).sort()) {
    if (only && !only(f)) continue;
    try { for (const d of (await import(new URL(f, dir))).default) all.push({ ...d, file: f }); }
    catch (e) { if (strict) throw e; console.error(`(skipped ${f}: ${e.message})`); }
  }
  return all;
}
// Final pixels of every frame, with physics settled over a few loops.
export function settle(anim) {
  const pl = new SootPlayer(anim), n = anim.frames.length, out = new Array(n), seen = [];
  const total = anim.frames.reduce((a, f) => a + f.ms, 0), cyclic = anim.loop && !anim.loopFrom, warm = cyclic ? Math.ceil(Math.max(3000, total * 2) / 16.67) : 0;
  if (!cyclic) for (let k = 0; k < 240; k++) pl.sim();
  for (let k = 0; k < warm; k++) pl.step();
  const steps = Math.ceil(total / 16.67) + 2;
  for (let k = 0; k < steps; k++) { (seen[pl.i] ||= []).push({ ears: pl.pose.ears, scarf: pl.pose.scarf, px: pl.pixels(), t: pl.t }); pl.step(); }
  for (let i = 0; i < n; i++) out[i] = seen[i] ? seen[i][seen[i].length >> 1] : null;
  return { frames: out, all: seen };
}
export function paint(im, anim, i, px, x0, y0, s, box) { // box: {x,y,w,h} in pose space
  const pal = paletteFor(anim.power), f = anim.frames[i];
  const dot = (X, Y, c) => { if (c && X >= box.x && Y >= box.y && X < box.x + box.w && Y < box.y + box.h) im.rect(x0 + (X - box.x) * s, y0 + (Y - box.y) * s, s, s, [...pal[c], 255]); };
  const layer = (l) => l && l.rows.forEach((r, j) => [...r].forEach((ch, k) => ch !== '.' && dot(l.x + k, l.y + j, C[ch])));
  layer(f.scene); layer(f.back);
  if (!f.hide) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) dot(x - OX, y - GY, px[y * W + x]);
  layer(f.front);
}
export function boxOf(anim, st) {
  let x0 = 99, y0 = 99, x1 = -99, y1 = 4;
  st.frames.forEach((fr, i) => {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (fr.px[y * W + x]) { x0 = Math.min(x0, x - OX); x1 = Math.max(x1, x - OX); y0 = Math.min(y0, y - GY); y1 = Math.max(y1, y - GY); }
    for (const l of [anim.frames[i].scene, anim.frames[i].back, anim.frames[i].front]) if (l) { x0 = Math.min(x0, l.x); y0 = Math.min(y0, l.y); x1 = Math.max(x1, l.x + l.rows[0].length); y1 = Math.max(y1, l.y + l.rows.length); }
  });
  return { x: x0 - 1, y: y0 - 1, w: x1 - x0 + 3, h: y1 - y0 + 3 };
}

const main = process.argv[1] && process.argv[1].endsWith('preview.js');
if (main) {
  const args = process.argv.slice(2), opt = {}, names = [];
  for (let i = 0; i < args.length; i++) if (args[i].startsWith('--')) opt[args[i].slice(2)] = args[++i]; else names.push(args[i]);
  const s = +(opt.scale || 6), defs = (await loadAnims({ strict: false })).filter((d) => !names.length || names.includes(d.name) || names.includes(d.file.replace('.js', '')));
  if (!defs.length) { console.error('nothing matches', names); process.exit(1); }
  const blocks = [];
  let bad = 0;
  for (const d of defs) {
    const a = bakeAnim(d), st = settle(a), problems = checkAnim(a, st, d);
    console.log(`${a.name}: ${a.frames.length} frames${problems.length ? '' : '  ok'}`);
    for (const p of problems) { bad++; console.log('   ! ' + p); }
    blocks.push({ a, st, box: boxOf(a, st) });
  }
  const cols = +(opt.cols || 5), pad = 4, dark = hex(opt.dark || '#0E0B20'), light = hex('#BFE8FF');
  let Wd = 0, Ht = 0;
  for (const b of blocks) { b.cw = b.box.w * s + pad; b.ch = (b.box.h * s + pad) * 2 + 12; b.rows = Math.ceil(b.a.frames.length / cols); Wd = Math.max(Wd, Math.min(cols, b.a.frames.length) * b.cw + pad); Ht += b.rows * b.ch + b.box.h + 20; }
  const im = new Img(Math.max(Wd, 300), Ht, hex('#5A5A6A'));
  let y = 2;
  for (const b of blocks) {
    b.a.frames.forEach((f, i) => {
      const x = (i % cols) * b.cw + 2, yy = y + Math.floor(i / cols) * b.ch;
      label(im, `${b.a.name} ${i + 1}`, x + 1, yy, [255, 255, 255, 255], 2);
      for (const n of [0, 1]) {
        const Y = yy + 12 + n * (b.box.h * s + pad);
        im.rect(x, Y, b.box.w * s, b.box.h * s, n ? light : dark);
        const gr = (0 - b.box.y) * s; // ground line
        if (b.a.frames.some((q) => q.ground)) im.rect(x, Y + gr, b.box.w * s, b.box.h * s - gr, n ? hex('#7CC35B') : hex('#3A2A6A'));
        paint(im, b.a, i, b.st.frames[i].px, x, Y, s, b.box);
      }
    });
    y += b.rows * b.ch;
    b.a.frames.forEach((f, i) => { const x = 2 + i * (b.box.w + 1); im.rect(x, y, b.box.w, b.box.h, i & 1 ? light : dark); paint(im, b.a, i, b.st.frames[i].px, x, y, 1, b.box); });
    y += b.box.h + 20;
  }
  const path = opt.out || '/tmp/soot-preview.png';
  im.save(path);
  console.log(`${path}  ${im.w}x${im.h}  problems: ${bad}`);
}
