// Puts one finished Soot frame together: scarf tail, far ear, near ear, then the body pixels.
// Rim light (top left) and the dark outline are added last, on the combined silhouette, so
// moving ears and scarf always join the body cleanly.
import { C, CHAR, CLASS, FUR, EAR, SCARF, COTTON, FACE, CLOTH } from '../palette.js';
import { GBuf } from '../raster.js';
import { faceOn, faceAt } from './head.js';
import { drawEar, EAR_LEN } from './ears.js';
import { drawScarf } from './scarf.js';

export const W = 128, H = 112, OX = 64, GY = 84; // origin: ground centre between his feet

const N4 = [[0, 1], [1, 0], [-1, 0], [0, -1]];

// frame: { x, y, rows, en:[x,y], ef:[x,y], size, form }   ears: [nearAngle, nearBend, farAngle, farBend]
// scarf: chain points, or null.   opts: { glow: clock for the power shimmer or null,
// t: clock for special forms, clock: 60ths of a second for running tears and trembling lips, face: replaces the frame's face }
export function compose(frame, ears, scarf, opts = {}) {
  const g = new GBuf(W, H), size = frame.size || 1;
  if (scarf && !frame.noscarf) { drawScarf(g, scarf.map(([x, y]) => [x + OX, y + GY]), 1, 1, size < 1 ? 0.4 + size : 1.55); tidy(g, 1); }
  if (ears && frame.en) {
    const o = size < 1 ? { len: EAR_LEN * size, k: 0.42 + size * 0.58 } : {};
    drawEar(g, frame.ef[0] + OX, frame.ef[1] + GY, ears[2], ears[3], 2, 2, o); tidy(g, 2);
    drawEar(g, frame.en[0] + OX, frame.en[1] + GY, ears[0], ears[1], 3, 3, o); tidy(g, 3);
  }
  // scarfover: the scarf tail lies across his cotton tail instead of behind it
  if (frame.scarfover) {
    g.stamp(frame.rows.map((r) => r.replace(/[^Ccq]/g, '.')), frame.x + OX, frame.y + GY, 0.5, 1);
    g.stamp(frame.rows.map((r) => r.replace(/[Ccq]/g, '.')), frame.x + OX, frame.y + GY, 4, 4);
  } else g.stamp(frame.rows, frame.x + OX, frame.y + GY, 4, 4);
  if (frame.hd) faceOn(g, frame.hd, faceAt(opts.face || frame.face, opts.clock), OX, GY);
  let out = finish(g);
  if (frame.form && FORMS[frame.form]) out = FORMS[frame.form](out, g, opts.t || 0);
  if (opts.glow !== undefined && opts.glow !== null && frame.form !== 'ghost') addGlow(out, opts.glow);
  return out;
}

// Power glow: the lit side of the scarf's outline shines in the power colour, with bright
// stretches running along the cloth. The scarf keeps its exact size and shape.
function addGlow(out, clock) {
  const edge = [];
  for (let i = W; i < out.length; i++) if (out[i] === C.o && (!out[i - 1] || !out[i - W])) edge.push(i);
  for (const i of edge) out[i] = Math.sin((i % W) * 0.42 - ((i / W) | 0) * 0.3 + clock * 0.4) > -0.25 ? C.g : C.h;
  const lit = (v) => v === C.g || v === C.h, cloth = (v) => v === C.S || v === C.L || v === C.s;
  // no dark hole in an inner corner or a tight fold
  for (let i = W; i < out.length - W; i++) if (out[i] === C.o || out[i] === C.K) {
    const near = [out[i - 1], out[i - W], out[i + 1], out[i + W]];
    if (near.every((v) => lit(v) || cloth(v)) || (out[i] === C.o && lit(near[0]) && lit(near[1]) && near.some(cloth))) out[i] = C.h;
  }
}

// Special forms recolour the finished sprite pixel for pixel, so his shape never changes.
const GHOST = { K: '5', D: '2', M: '3', N: '2', R: '1', d: '2', e: '3', f: '2', P: '3', p: '4', C: '1', c: '2', q: '3', X: '1', Y: '3', Z: '4' };
const RAIN = ['S', 'A', '2', '3', '4', '5'];
const FORMS = {
  // Ghost Phase: mint and see-through, legs fading into dotted mist
  ghost(out, g, t) {
    let bottom = 0;
    for (let i = 0; i < out.length; i++) if (g.grp[i] === 4) bottom = Math.max(bottom, Math.floor(i / W));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, ch = CHAR[out[i]];
      if (!out[i]) continue;
      if (GHOST[ch]) out[i] = C[GHOST[ch]];
      if (g.grp[i] === 1) out[i] = C[{ L: 'S', S: 's' }[ch] || CHAR[out[i]]]; // scarf tail as deep as the ring, or it melts into him
      if ('Ccq'.includes(ch)) continue; // the cotton tail stays whole
      const fade = y - (bottom - 6) + Math.round(Math.sin(x * 0.9 + t * 0.9));
      if (g.grp[i] !== 1 && fade > 0 && ((x + y) & 1 || fade > 5)) out[i] = 0;
    }
    return out;
  },
  // Prism Form: every colour runs through his rim light and scarf; the cotton tail stays white
  prism(out, g, t) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, ch = CHAR[out[i]];
      const band = RAIN[(((x + y - t) >> 3) % 6 + 6) % 6];
      if (ch === 'R') out[i] = C[band];
      else if (ch === 'S') out[i] = C[band];
    }
    return out;
  },
};

// Tidy a freshly drawn ribbon or ear: shave one-pixel bumps, fill one-pixel dents.
function tidy(g, grp) {
  const { w, h } = g, own = (i) => (g.grp[i] === grp && g.col[i] ? 1 : 0);
  for (let pass = 0; pass < 2; pass++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, n = own(i - 1) + own(i + 1) + own(i - w) + own(i + w);
    if (own(i) && n <= 1) { g.col[i] = 0; g.z[i] = -1e9; g.grp[i] = 0; }
    else if (!g.col[i] && n >= 3) { const j = own(i - 1) ? i - 1 : i + 1; g.col[i] = g.col[j]; g.z[i] = g.z[j]; g.grp[i] = grp; }
  }
}

export function finish(g) {
  const { w, h } = g, out = new Uint8Array(w * h);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : g.col[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, c = g.col[i];
    if (!c) {
      for (const [dx, dy] of N4) {
        const n = at(x + dx, y + dy);
        if (!n) continue;
        const k = CLASS[n];
        out[i] = k === SCARF ? C.o : k === COTTON ? C.q : C.K;
        if (k !== SCARF && k !== COTTON) break;
      }
      continue;
    }
    const k = CLASS[c];
    if (k === COTTON && g.grp[i] === 1 && N4.some(([dx, dy]) => CLASS[at(x + dx, y + dy)] === SCARF)) { out[i] = C.o; continue; } // scarf lying over the cotton tail
    if (g.grp[i] < 4) { // ears and scarf tail get a line where something passes in front
      let line = false;
      for (const [dx, dy] of N4) if (at(x + dx, y + dy) && g.grp[(y + dy) * w + x + dx] > g.grp[i]) line = true;
      if (line) { out[i] = k === SCARF ? C.o : C.K; continue; }
    }
    if (k === SCARF || k === FACE || k === EAR) { out[i] = c; continue; }
    const lit = !at(x, y - 1) || !at(x - 1, y), low = !at(x + 1, y) || !at(x, y + 1);
    if (k === FUR) out[i] = lit ? C.R : low && c !== C.N ? C.M : c;
    else if (k === COTTON) out[i] = lit ? C.C : c;
    else if (k === CLOTH) out[i] = c === C.X ? c : lit ? (c === C.Z ? C.Y : C.X) : low ? C.Z : c;
    else out[i] = c;
  }
  return out;
}
