// The approval page: plays the baked sprite data through the same code the game will use.
import { SOOT } from '../src/sprites/soot.js';
import { SootPlayer } from '../src/art/soot/player.js';
import { W, H, OX, GY } from '../src/art/soot/compose.js';
import { C, COLORS, POWERS, paletteFor } from '../src/art/palette.js';
import { draw, PCOL, PW, PH } from '../src/art/soot/portrait.js';
import { Face, EMOTIONS, EMOTION_NAMES } from '../src/art/soot/emotions.js';

const $ = (id) => document.getElementById(id);
const MOVES = ['idle', 'walk', 'run', 'jump', 'doublejump', 'fall', 'land', 'crouch', 'wallslide', 'climb', 'swim', 'kick', 'hurt', 'defeated', 'victory', 'turn', 'lookup', 'nap'].filter((n) => SOOT[n]);
const POWER_ORDER = ['drill', 'volt', 'ember', 'copter', 'mirror', 'shrink', 'tinyidle', 'tinyrun', 'echo', 'ghost', 'star', 'prism'].filter((n) => SOOT[n]);
const DARK = '#0E0B20', LIGHT = '#BFE8FF', GROUND = [['#3A2A6A', '#4C3A85'], ['#7CC35B', '#5A8F4E']];
const dpr = () => Math.max(1, window.devicePixelRatio || 1);
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- drawing
const sprite = OffscreenOrCanvas(W, H), sctx = sprite.getContext('2d'), sdata = sctx.createImageData(W, H);
function OffscreenOrCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const layers = new WeakMap();
function layerCanvas(l, power) {
  if (layers.has(l)) return layers.get(l);
  const w = l.rows[0].length, h = l.rows.length, c = OffscreenOrCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), pal = paletteFor(power);
  l.rows.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] !== '.') { const o = (j * w + i) * 4, p = pal[C[r[i]]]; d.data[o] = p[0]; d.data[o + 1] = p[1]; d.data[o + 2] = p[2]; d.data[o + 3] = 255; } });
  x.putImageData(d, 0, 0); layers.set(l, c); return c;
}
function toSprite(px, power) {
  const pal = paletteFor(power), d = sdata.data;
  for (let i = 0; i < px.length; i++) { const v = px[i], o = i * 4; if (v) { const p = pal[v]; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; } else d[o + 3] = 0; }
  sctx.putImageData(sdata, 0, 0);
}
function fit(cv, cssH) { // whole device pixels, so every sprite pixel is the same size
  const w = Math.round(cv.clientWidth * dpr()), h = Math.round(cssH * dpr());
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cv.style.height = `${cssH}px`; }
}
// Draw the current sprite buffer + effects with the ground origin at (gx, gy) device px.
function stampAt(ctx, frame, power, gx, gy, s, flip) {
  ctx.imageSmoothingEnabled = false;
  ctx.save(); ctx.translate(gx, gy); if (flip) ctx.scale(-1, 1);
  if (frame.scene) { const l = frame.scene; ctx.drawImage(layerCanvas(l, power), l.x * s, l.y * s, l.rows[0].length * s, l.rows.length * s); }
  if (frame.back) { const l = frame.back; ctx.drawImage(layerCanvas(l, power), l.x * s, l.y * s, l.rows[0].length * s, l.rows.length * s); }
  if (!frame.hide) ctx.drawImage(sprite, -OX * s, -GY * s, W * s, H * s);
  if (frame.front) { const l = frame.front; ctx.drawImage(layerCanvas(l, power), l.x * s, l.y * s, l.rows[0].length * s, l.rows.length * s); }
  ctx.restore();
}
function backdrop(ctx, x, w, h, gy, light, s, scroll) {
  ctx.fillStyle = light ? LIGHT : DARK; ctx.fillRect(x, 0, w, h);
  if (gy === null) return;
  const [a, b] = GROUND[light ? 1 : 0];
  ctx.fillStyle = a; ctx.fillRect(x, gy, w, h - gy);
  ctx.save(); ctx.beginPath(); ctx.rect(x, gy, w, h - gy); ctx.clip(); ctx.fillStyle = b;
  const step = 16 * s, off = Math.round((((-scroll) % 16) + 16) % 16) * s;
  for (let X = x - step + off; X < x + w; X += step) ctx.fillRect(X, gy, 8 * s, 2 * s);
  ctx.restore();
}
// Space each animation needs, in sprite pixels.
function boxOf(a) {
  let x0 = -20, y0 = -38, x1 = 12, y1 = a.frames.some((f) => f.ground) ? 3 : 2;
  for (const f of a.frames) {
    const sz = f.size || 1;
    x0 = Math.min(x0, f.x - 2, f.knot[0] - 17 * sz); x1 = Math.max(x1, f.x + f.rows[0].length + 2);
    if (f.en) { y0 = Math.min(y0, f.en[1] - 14 * sz); x1 = Math.max(x1, f.ef[0] + 9 * sz); }
    y0 = Math.min(y0, f.y - 2); y1 = Math.max(y1, f.y + f.rows.length + 2);
    for (const l of [f.scene, f.back, f.front]) if (l) { x0 = Math.min(x0, l.x - 1); y0 = Math.min(y0, l.y - 1); x1 = Math.max(x1, l.x + l.rows[0].length + 1); y1 = Math.max(y1, l.y + l.rows.length + 1); }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
const boxes = {};
for (const n in SOOT) boxes[n] = boxOf(SOOT[n]);

// ---------------------------------------------------------------- flags
let flags = {};
try { flags = JSON.parse(localStorage.getItem('soot-sheet-flags') || '{}'); } catch { flags = {}; }
function flagUI() {
  const n = Object.keys(flags).length;
  $('notes').hidden = !n; $('count').textContent = n === 1 ? '1 flagged for changes' : `${n} flagged for changes`;
  document.querySelectorAll('.card').forEach((c) => { const on = !!flags[c.dataset.key]; c.classList.toggle('flagged', on); const b = c.querySelector('header button'); b.textContent = on ? 'Flagged' : 'Flag'; b.setAttribute('aria-pressed', on); });
  try { localStorage.setItem('soot-sheet-flags', JSON.stringify(flags)); } catch { /* private mode: flags last for this visit */ }
}
$('copy').onclick = async () => {
  const text = `Soot sprite sheet, please change: ${Object.values(flags).join(', ')}.`;
  try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { $('count').textContent = text; }
  setTimeout(() => { $('copy').textContent = 'Copy list for Claude'; }, 1600);
};
$('clear').onclick = () => { flags = {}; flagUI(); };

// ---------------------------------------------------------------- cards
const visible = new Set();
const seeCards = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? visible.add(e.target.card) : visible.delete(e.target.card))), { rootMargin: '80px' });
function shell(parent, key, title, sub, label) {
  const el = document.createElement('article'); el.className = 'card'; el.dataset.key = key;
  el.innerHTML = '<header><h3></h3><span></span><button type="button">Flag</button></header>';
  el.querySelector('h3').textContent = title; el.querySelector('span').textContent = sub;
  el.querySelector('button').onclick = () => { if (flags[key]) delete flags[key]; else flags[key] = label; flagUI(); };
  parent.append(el); return el;
}
class AnimCard {
  constructor(name, parent) {
    const a = SOOT[name], b = boxes[name];
    this.a = a; this.b = b; this.p = new SootPlayer(a); this.hold = 0; this.scroll = 0;
    const el = shell(parent, name, a.title, `${a.frames.length} frames`, a.title);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'panels'; btn.setAttribute('aria-label', `Inspect ${a.title}`);
    this.cv = [0, 1, 2].map((i) => { const c = document.createElement('canvas'); if (i === 2) c.className = 'one'; else { c.style.flexBasis = `${b.w * 4}px`; c.style.width = `${b.w * 4}px`; } btn.append(c); return c; });
    btn.onclick = () => { select(name); document.querySelector('.stage').scrollIntoView({ block: 'start', behavior: playing ? 'smooth' : 'auto' }); };
    el.append(btn); el.card = this; seeCards.observe(el);
  }
  step() { advance(this); }
  draw() {
    const { a, b, p } = this, f = p.frame, ground = a.frames.some((q) => q.ground), r = dpr();
    toSprite(p.pixels(), a.power);
    this.cv.forEach((cv, i) => {
      const css = i === 2 ? b.h + 4 : b.h * 4;
      fit(cv, css);
      const ctx = cv.getContext('2d'), s = Math.max(1, Math.round((i === 2 ? 1 : 4) * r));
      const base = Math.round((cv.height - b.h * s) / 2 - b.y * s);
      for (const n of i === 2 ? [0, 1] : [i]) {
        const w = i === 2 ? Math.round(cv.width / 2) : cv.width, x = i === 2 ? n * w : 0;
        backdrop(ctx, x, w, cv.height, ground ? base : null, n === 1, s, this.scroll);
        stampAt(ctx, f, a.power, x + Math.round(w / 2 - (b.x + b.w / 2) * s), base, s, false);
      }
    });
  }
}
// Shared clock for cards and stage: one-shot animations rest on their last frame, then replay.
function advance(o, rate = 1) {
  const p = o.p;
  if (p.done) { p.sim(); if (++o.hold > 48) { o.hold = 0; p.set(o.a, true); } } else { p.step(); if (o.a.speed) o.scroll += (o.a.speed / 60) * rate; }
}

// ---------------------------------------------------------------- stage
const stage = { a: null, p: null, hold: 0, scroll: 0, run: playing, rate: 1, zoom: 4, flip: false, acc: 0, cv: [] };
stage.cv = [0, 1].map(() => { const c = document.createElement('canvas'); $('stagepair').append(c); return c; });
function select(name) {
  stage.a = SOOT[name]; stage.name = name; stage.p = new SootPlayer(stage.a); stage.hold = 0; stage.scroll = 0;
  $('sname').textContent = stage.a.title;
  // frame strip: run the animation once and photograph the middle of every frame
  const b = boxes[name], strip = $('strip'), p = new SootPlayer(stage.a), shots = [];
  strip.textContent = '';
  const total = Math.ceil(stage.a.frames.reduce((s, f) => s + f.ms, 0) / 16.67);
  if (stage.a.loop) for (let k = 0; k < total * 2; k++) p.step(); else for (let k = 0; k < 120; k++) p.sim();
  for (let k = 0; k <= total + 2; k++) { if (!shots[p.i]) shots[p.i] = null; if (p.left < p.frame.ms / 2 + 9 && !shots[p.i]) shots[p.i] = p.pixels(); p.step(); }
  stage.a.frames.forEach((f, i) => {
    const btn = document.createElement('button'), c = OffscreenOrCanvas(b.w * 2, b.h * 2), x = c.getContext('2d'); btn.type = 'button';
    if (shots[i]) { toSprite(shots[i], stage.a.power); stampAt(x, f, stage.a.power, -b.x * 2, -b.y * 2, 2, false); }
    const lab = document.createElement('b'); lab.textContent = i + 1; btn.append(c, lab); btn.setAttribute('aria-label', `Frame ${i + 1}`);
    btn.onclick = () => jump(i); strip.append(btn);
  });
  drawStage();
}
function jump(i) {
  const n = stage.a.frames.length; stage.run = false; playUI();
  stage.p.i = (i + n) % n; stage.p.left = stage.p.frame.ms; stage.p.done = false; stage.hold = 0;
  for (let k = 0; k < 14; k++) stage.p.sim();
  drawStage();
}
function drawStage() {
  const { a, p, cv, zoom, flip } = stage, b = boxes[stage.name], f = p.frame, r = dpr(), ground = a.frames.some((q) => q.ground);
  toSprite(p.pixels(), a.power);
  const css = Math.max(200, Math.min(300, Math.max(...Object.values(boxes).map((q) => Math.min(q.h, 62))) * 4)) * (zoom > 4 ? 1.35 : 1);
  cv.forEach((c, n) => {
    fit(c, css);
    const ctx = c.getContext('2d'), s = Math.round(zoom * r), base = Math.min(c.height - 4 * s, Math.round(Math.max((c.height - b.h * s) / 2 - b.y * s, 0))), s1 = Math.max(1, Math.round(r));
    backdrop(ctx, 0, c.width, c.height, ground ? base : null, n === 1, s, flip ? -stage.scroll : stage.scroll);
    const mid = c.width / 2 - 10 * r;
    stampAt(ctx, f, a.power, Math.round(mid + (flip ? 1 : -1) * (b.x + b.w / 2) * s), base, s, flip);
    stampAt(ctx, f, a.power, Math.round(c.width - 20 * r), base, s1, flip); // normal size beside it
  });
  document.querySelectorAll('#strip button').forEach((q, i) => (i === p.i ? q.setAttribute('aria-current', 'true') : q.removeAttribute('aria-current')));
}
function playUI() { $('play').textContent = stage.run ? 'Pause' : 'Play'; }
$('play').onclick = () => { stage.run = !stage.run; playUI(); };
$('prev').onclick = () => jump(stage.p.i - 1);
$('next').onclick = () => jump(stage.p.i + 1);
$('flip').onclick = () => { stage.flip = !stage.flip; $('flip').textContent = stage.flip ? 'Face right' : 'Face left'; drawStage(); };
function choices(host, list, get, set) {
  list.forEach(([label, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { set(v); mark(); }; b.v = v; host.append(b); });
  const mark = () => host.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.v === get())); mark(); return mark;
}
choices($('speeds'), [['Full speed', 1], ['Half', 0.5], ['Slow', 0.2]], () => stage.rate, (v) => { stage.rate = v; });
choices($('zooms'), [['4x', 4], ['6x', 6]], () => stage.zoom, (v) => { stage.zoom = v; drawStage(); });

// ---------------------------------------------------------------- faces
const PAL = PCOL.map((c) => (c ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : null));
const pcv = OffscreenOrCanvas(PW, PH), pctx = pcv.getContext('2d'), pdata = pctx.createImageData(PW, PH);
function toFace(px) { const d = pdata.data; for (let i = 0; i < px.length; i++) { const p = PAL[px[i]], o = i * 4; if (p) { d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; } else d[o + 3] = 0; } pctx.putImageData(pdata, 0, 0); }
function paintFace(cv, css, zoom, light) {
  fit(cv, css);
  const ctx = cv.getContext('2d'), s = Math.max(1, Math.round(zoom * dpr())); ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = light ? LIGHT : DARK; ctx.fillRect(0, 0, cv.width, cv.height);
  // keep the face in view when zoomed past the panel: the eyes stay in the middle
  const x = Math.round(cv.width / 2 - 114 * s), y = PH * s <= cv.height ? cv.height - PH * s : Math.round(Math.min(0, Math.max(cv.height - PH * s, cv.height / 2 - 112 * s)));
  ctx.drawImage(pcv, x, y, PW * s, PH * s);
}
const live = { face: new Face('neutral'), name: 'neutral', zoom: 2, tour: false, k: 0, seen: false, px: null };
live.cv = [0, 1].map(() => { const c = document.createElement('canvas'); $('facepair').append(c); return c; });
const title = (n) => n[0].toUpperCase() + n.slice(1);
const markEmo = choices($('emos'), ['neutral', ...EMOTION_NAMES, 'asleep'].map((n) => [title(n), n]), () => live.name, (n) => { live.name = n; live.face.set(n); live.tour = false; tourUI(); });
const tourUI = () => $('tour').setAttribute('aria-pressed', live.tour);
$('tour').onclick = () => { live.tour = !live.tour; live.k = 0; tourUI(); };
choices($('fzooms'), [['Normal size', 1], ['2x', 2], ['4x', 4]], () => live.zoom, (v) => { live.zoom = v; drawLive(); });
function drawLive() { if (!live.px) live.px = draw(live.face.step()); toFace(live.px); const css = live.zoom === 1 ? 210 : 400; live.cv.forEach((c, i) => paintFace(c, css, live.zoom, i === 1)); }
new IntersectionObserver((es) => { live.seen = es[0].isIntersecting; }).observe($('facepair'));
function stepLive() {
  if (live.tour && ++live.k % 32 === 0) { const all = [...EMOTION_NAMES]; live.name = all[(all.indexOf(live.name) + 1) % all.length]; live.face.set(live.name); markEmo(); }
  live.px = draw(live.face.step());
}
class FaceCard { // each expression loops exactly, so its frames are drawn once and kept
  constructor(name) {
    this.name = name; this.n = EMOTIONS[name].loop; this.f = 0; this.shots = []; this.face = new Face(name);
    const el = shell($('faces'), `face-${name}`, title(name), '', `${title(name)} close-up`), d = document.createElement('div'); d.className = 'panels';
    this.cv = [0, 1].map(() => { const c = document.createElement('canvas'); d.append(c); return c; });
    el.append(d); el.card = this; seeCards.observe(el);
  }
  tick() { this.f = (this.f + 1) % this.n; }
  draw() {
    if (!this.shots[this.f]) { if (!this.ready) { this.face.settle(this.n * 2); this.ready = true; this.f = 0; } this.shots[this.f] = draw(this.face.step()); }
    toFace(this.shots[this.f]); this.cv.forEach((c, i) => paintFace(c, 200, 1, i === 1));
  }
}

// ---------------------------------------------------------------- colours
const sw = (name, list) => { const d = document.createElement('div'); d.textContent = name; const s = document.createElement('span'); list.forEach((c) => { const i = document.createElement('i'); i.style.background = c; i.title = c; s.append(i); }); d.append(s); $('swatches').append(d); };
const col = (s) => [...s].map((ch) => COLORS[C[ch]]);
sw('Fur and rim light', col('KDMR')); sw('Inner ear', col('Pp')); sw('Eyes', col('AaW')); sw('Cotton tail', col('Ccq')); sw('Scarf', col('SsLo'));
for (const n in POWERS) if (n !== 'none') sw(SOOT[n] ? SOOT[n].title : title(n), [...POWERS[n].scarf, POWERS[n].glow]);

// ---------------------------------------------------------------- go
MOVES.forEach((n) => new AnimCard(n, $('moves')));
POWER_ORDER.forEach((n) => new AnimCard(n, $('powers')));
EMOTION_NAMES.forEach((n) => new FaceCard(n));
flagUI(); select('idle'); playUI(); drawLive();
$('all').onclick = () => { playing = !playing; stage.run = playing; allUI(); playUI(); };
const allUI = () => { $('all').textContent = playing ? 'Pause everything' : 'Play everything'; $('all').setAttribute('aria-pressed', !playing); };
allUI();
let last = performance.now(), acc = 0, tick = 0, drawn = new Set();
function loop(now) {
  acc += Math.min(100, now - last); last = now;
  let steps = 0;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60; steps++; tick++;
    if (stage.run) { stage.acc += stage.rate; while (stage.acc >= 1) { stage.acc -= 1; advance(stage); } }
    if (playing) for (const c of visible) { if (c.step) c.step(); else if (tick % 5 === 0) c.tick(); }
    if (tick % 5 === 0 && live.seen && playing) { stepLive(); live.dirty = true; }
  }
  if (steps) {
    if (stage.run) drawStage();
    if (live.dirty) { drawLive(); live.dirty = false; }
    for (const c of visible) if (!drawn.has(c) || (playing && (c.step ? tick & 1 || steps > 1 : tick % 5 < steps))) { c.draw(); drawn.add(c); }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
addEventListener('resize', () => { drawn.clear(); drawStage(); drawLive(); });
