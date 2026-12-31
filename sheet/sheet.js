// The approval page: plays the baked sprite data through the same code the game will use.
import { SOOT } from '../src/sprites/soot.js';
import { SootPlayer } from '../src/art/soot/player.js';
import { W, H, OX, GY } from '../src/art/soot/compose.js';
import { earLine, EAR_LEN } from '../src/art/soot/ears.js';
import { C, COLORS, POWERS, paletteFor } from '../src/art/palette.js';
import { draw, PCOL, PW, PH } from '../src/art/soot/portrait.js';
import { Face, EMOTIONS, EMOTION_NAMES } from '../src/art/soot/emotions.js';

const $ = (id) => document.getElementById(id);
const MOVES = ['idle', 'walk', 'run', 'jump', 'doublejump', 'fall', 'land', 'crouch', 'wallslide', 'climb', 'swim', 'kick', 'hurt', 'defeated', 'victory', 'turn', 'lookup', 'nap'].filter((n) => SOOT[n]);
const POWER_ORDER = ['drill', 'volt', 'ember', 'copter', 'mirror', 'shrink', 'tinyidle', 'tinyrun', 'echo', 'ghost', 'star', 'prism'].filter((n) => SOOT[n]);
const ALL = [...MOVES, ...POWER_ORDER], MOODS = ['neutral', ...EMOTION_NAMES, 'asleep'];
const DARK = '#0E0B20', LIGHT = '#BFE8FF', GROUND = [['#3A2A6A', '#4C3A85'], ['#7CC35B', '#5A8F4E']];
const TICK = 1000 / 60;
const dpr = () => Math.max(1, window.devicePixelRatio || 1);
const px = (css) => Math.round(css * dpr()); // whole device pixels
const wide = (el) => Math.floor(el.getBoundingClientRect().width * dpr() + 0.02);
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- pictures
// Every canvas holds one pixel per sprite pixel. It is shown at a whole number of device pixels
// (s) per sprite pixel, on the device pixel grid, so the art is always sharp and even.
function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function newPic() { const c = newCanvas(1, 1), box = document.createElement('div'); box.className = 'pic'; box.append(c); c.box = box; return c; }
function size(cv, w, h, s) { // w, h: device pixels on screen
  const r = dpr(); cv.width = Math.ceil(w / s); cv.height = Math.ceil(h / s);
  cv.style.transform = `scale(${s / r})`; // a scale stays exact; a width in css pixels gets rounded
  cv.box.style.width = `${w / r}px`; cv.box.style.height = `${h / r}px`;
}
function snap(cv) { // nudge a picture onto the device pixel grid when the page layout lands in between
  const b = cv.box; b.style.left = b.style.top = '0px';
  const q = b.getBoundingClientRect(), r = dpr(), x = q.left * r, y = (q.top + scrollY) * r;
  b.style.left = `${(Math.round(x) - x) / r}px`; b.style.top = `${(Math.round(y) - y) / r}px`;
}

// ---------------------------------------------------------------- drawing
const sprite = newCanvas(W, H), sctx = sprite.getContext('2d'), sdata = sctx.createImageData(W, H);
const layers = new WeakMap();
function layerCanvas(l, power) {
  if (layers.has(l)) return layers.get(l);
  const w = l.rows[0].length, h = l.rows.length, c = newCanvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), pal = paletteFor(power);
  l.rows.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] !== '.') { const o = (j * w + i) * 4, p = pal[C[r[i]]]; d.data[o] = p[0]; d.data[o + 1] = p[1]; d.data[o + 2] = p[2]; d.data[o + 3] = 255; } });
  x.putImageData(d, 0, 0); layers.set(l, c); return c;
}
function toSprite(pix, power) {
  const pal = paletteFor(power), d = sdata.data;
  for (let i = 0; i < pix.length; i++) { const v = pix[i], o = i * 4; if (v) { const p = pal[v]; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; } else d[o + 3] = 0; }
  sctx.putImageData(sdata, 0, 0);
}
// Draw the current sprite buffer + effects with the ground origin at (gx, gy).
function stampAt(ctx, frame, power, gx, gy, flip) {
  const layer = (l) => { if (l) ctx.drawImage(layerCanvas(l, power), l.x, l.y); };
  ctx.save(); ctx.translate(gx, gy); if (flip) ctx.scale(-1, 1);
  layer(frame.scene); layer(frame.back);
  if (!frame.hide) ctx.drawImage(sprite, -OX, -GY);
  layer(frame.front);
  ctx.restore();
}
// One picture: background, ground and Soot, centred in its box and kept inside it.
function panel(ctx, x, y, w, h, light, name, frame, scroll = 0, flip = false) {
  const b = boxes[name], [a, c] = GROUND[light ? 1 : 0];
  const gy = b.ground ? y + h - (b.y + b.h) : y + ((h - b.h) >> 1) - b.y;
  const left = x + ((w - b.w) >> 1), gx = flip ? left + b.x + b.w : left - b.x;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = light ? LIGHT : DARK; ctx.fillRect(x, y, w, h);
  if (b.ground) {
    ctx.fillStyle = a; ctx.fillRect(x, gy, w, y + h - gy); ctx.fillStyle = c;
    const first = (((gx + Math.round(flip ? scroll : -scroll) - x) % 16) + 16) % 16;
    for (let X = x + first - 16; X < x + w; X += 16) ctx.fillRect(X, gy, 8, 2);
  }
  stampAt(ctx, frame, SOOT[name].power, gx, gy, flip);
  ctx.restore();
}
// Space each animation needs, in sprite pixels: he is played through once to see how far his
// ears and scarf really swing.
function boxOf(a) {
  const ground = a.frames.some((f) => f.ground), p = new SootPlayer(a);
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0;
  const grow = (l, t, r, b) => { if (l < x0) x0 = l; if (t < y0) y0 = t; if (r > x1) x1 = r; if (b > y1) y1 = b; };
  const ear = (root, a1, b1, k) => { const pts = earLine(root[0], root[1], a1, b1, EAR_LEN * k); for (const [i, m] of [[8, 3], [15, 3.4], [22, 1.6]]) { const [x, y] = pts[i]; grow(x - m, y - m, x + m, y + m); } };
  for (const f of a.frames) {
    if (!f.hide) grow(f.x - 1, f.y - 1, f.x + f.rows[0].length + 1, f.y + f.rows.length + 1);
    for (const l of [f.scene, f.back, f.front]) if (l) grow(l.x, l.y, l.x + l.rows[0].length, l.y + l.rows.length);
  }
  const once = a.frames.reduce((t, f) => t + f.ms, 0) / TICK, runs = a.loop ? 1 : 2;
  for (let r = 0; r < runs; r++) {
    if (r) p.set(a, true);
    for (let k = a.loop ? Math.max(once * 2, 90) : once + 24; k > 0; k--) {
      const f = p.frame, e = p.pose.ears, z = f.size || 1;
      if (!f.hide && !f.noscarf) for (let i = 2; i < 7; i++) { const [x, y] = p.pose.scarf[i]; grow(x - 2.4, y - 2.4, x + 2.4, y + 2.4); }
      if (!f.hide && f.en && k & 1) { ear(f.en, e[0], e[1], z); ear(f.ef, e[2], e[3], z); }
      p.step();
    }
  }
  x0 = Math.floor(x0); x1 = Math.ceil(x1); y0 = Math.floor(y0) - 2; y1 = ground ? Math.max(5, Math.ceil(y1) + 1) : Math.ceil(y1) + 2;
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, ground };
}
const boxes = {};
for (const n of ALL) boxes[n] = boxOf(SOOT[n]);

// ---------------------------------------------------------------- flags
let flags = {};
try { flags = JSON.parse(localStorage.getItem('soot-sheet-flags') || '{}'); } catch { flags = {}; }
function flagUI() {
  const n = Object.keys(flags).length;
  $('notes').hidden = !n; $('count').textContent = `${n} flagged`;
  document.documentElement.style.setProperty('--foot', `${$('notes').offsetHeight}px`); // the frame buttons sit above the bar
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
const cards = {}, visible = new Set();
const seeCards = new IntersectionObserver((es) => es.forEach((e) => {
  const c = e.target.card;
  if (e.isIntersecting) { visible.add(c); c.cv.forEach(snap); if (c.shots) c.dirty = true; else c.draw(); } else visible.delete(c);
}), { rootMargin: '150px' });
function shell(parent, key, title, sub, label) {
  const el = document.createElement('article'); el.className = 'card'; el.dataset.key = key;
  el.innerHTML = '<header><h3></h3><span></span><button type="button">Flag</button></header>';
  el.querySelector('h3').textContent = title; el.querySelector('span').textContent = sub;
  el.querySelector('button').onclick = () => { if (flags[key]) delete flags[key]; else flags[key] = label; flagUI(); };
  parent.append(el); return el;
}
// Dark and light side by side when they fit, one above the other when they do not.
// w: device pixels to fill, need: sprite pixels. Gives the width of the dark one and the rows.
function twoUp(w, need, s) { const all = w / s; return need <= Math.floor(all / 2) ? [Math.round(all / 2), 1] : [Math.ceil(all), 2]; }

class AnimCard {
  constructor(name, parent) {
    const a = SOOT[name];
    this.name = name; this.a = a; this.p = new SootPlayer(a); this.hold = 0; this.loops = 0; this.scroll = 0; this.cv = [newPic(), newPic()];
    const el = shell(parent, name, a.title, `${a.frames.length} frames`, a.title), btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'panels'; btn.setAttribute('aria-label', `Inspect ${a.title}`); btn.append(...this.cv.map((c) => c.box));
    btn.onclick = () => { select(name); go($('stage')); };
    el.append(btn); el.card = this; this.el = el; this.host = btn; cards[name] = this;
  }
  fit(w, most = px(4), h = boxes[this.name].h) { // zoomed in on top, normal size below
    const b = boxes[this.name], s = Math.max(1, Math.min(most, Math.floor(w / b.w))), s1 = px(1);
    [this.half, this.rows] = twoUp(w, b.w, s); this.h = h;
    size(this.cv[0], w, (h * this.rows + this.rows - 1) * s, s); size(this.cv[1], w, h * s1, s1);
    this.half1 = Math.round((this.rows > 1 ? w / 2 : this.half * s) / s1);
  }
  step(tick) { advance(this); if (tick & 1) this.dirty = true; }
  draw() {
    const { cv: [big, small], name, half, half1, rows, scroll, h } = this, f = this.p.frame, x = big.getContext('2d'), y = small.getContext('2d');
    toSprite(this.p.pixels(), this.a.power); this.dirty = false;
    panel(x, 0, 0, half, h, false, name, f, scroll);
    if (rows > 1) panel(x, 0, h + 1, half, h, true, name, f, scroll); else panel(x, half, 0, big.width - half, h, true, name, f, scroll);
    panel(y, 0, 0, half1, h, false, name, f, scroll); panel(y, half1, 0, small.width - half1, h, true, name, f, scroll);
  }
}
// Shared clock for cards and stage. One-shot animations rest on their last frame, then replay.
// A loop with an intro starts over from the intro after four times round.
function advance(o) {
  const { p, a } = o;
  if (p.done) { p.sim(); if (++o.hold > 48) { o.hold = 0; o.p.set(a, true); } return; }
  const i = p.i, left = p.left;
  p.step();
  if (a.speed) o.scroll += a.speed / 60;
  if (a.loopFrom && p.i <= i && p.left > left && ++o.loops >= 4) { o.loops = 0; p.set(a, true); }
}

// ---------------------------------------------------------------- stage
const views = (host) => [0, 1].map(() => { const v = document.createElement('div'), c = newPic(); v.className = 'view'; v.append(c.box); host.append(v); c.view = v; return c; });
// Both backgrounds show the same part of a wide picture.
function together(list) { list.forEach((c, i) => c.view.addEventListener('scroll', () => { const o = list[1 - i].view; if (Math.abs(o.scrollLeft - c.view.scrollLeft) > 1) o.scrollLeft = c.view.scrollLeft; }, { passive: true })); }
// Give a pair of views the height h. A picture wider than its panel can be scrolled, and starts
// with `mid` in the middle. need, h, mid: sprite pixels.
function fitPair(host, list, hint, s, need, h, mid) {
  const [, rows] = twoUp(wide(host) - px(6), need, s);
  host.style.gridTemplateColumns = `repeat(${3 - rows}, minmax(0, 1fr))`;
  const w = Math.min(...list.map((c) => wide(c.view)));
  list.forEach((c) => size(c, Math.max(w, need * s), h * s, s));
  list.forEach((c) => { c.view.scrollLeft = (mid * s) / dpr() - c.view.clientWidth / 2; snap(c); });
  hint.hidden = need * s <= w;
}
const stage = { a: null, p: null, hold: 0, loops: 0, scroll: 0, run: playing, rate: 1, zoom: 4, flip: false, acc: 0, seen: true, shown: -1, btns: [], cv: views($('stagepair')), small: newPic() };
together(stage.cv); $('stagesmall').append(stage.small.box);
function select(name) {
  const a = SOOT[name];
  Object.assign(stage, { a, name, p: new SootPlayer(a), hold: 0, loops: 0, scroll: 0, acc: 0, run: playing });
  $('sname').textContent = a.title;
  fitStage(); strip(); playUI(); drawStage();
}
// Frame strip: play the animation and photograph the middle of every frame. Loops are played on,
// so the ears and scarf in the picture have settled into the movement.
function strip() {
  const { a, name } = stage, b = boxes[name], host = $('strip'), p = new SootPlayer(a), shots = [], n = a.frames.length;
  const ms = (from) => a.frames.slice(from).reduce((t, f) => t + f.ms, 0) / TICK;
  if (!a.loop) for (let k = 0; k < 120; k++) p.sim();
  let was = -1, left = 0;
  for (let k = ms(0) + (a.loop ? ms(a.loopFrom || 0) * 2 : 0); k > -2 && !p.done; k--) {
    if (p.i !== was || p.left > left) { was = p.i; shots[p.i] = shots[p.i] || null; p.taken = false; }
    left = p.left;
    if (!p.taken && p.left < p.frame.ms / 2 + 9) { p.taken = true; shots[p.i] = p.pixels(); }
    p.step();
  }
  const s = Math.max(px(1), Math.min(px(2), Math.floor(px(innerWidth < 700 ? 130 : 190) / b.h)));
  host.textContent = ''; host.scrollLeft = 0; stage.shown = -1;
  stage.btns = Array.from({ length: n }, (_, i) => {
    const btn = document.createElement('button'), c = newPic(), lab = document.createElement('b'); btn.type = 'button'; btn.cv = c;
    size(c, b.w * s, b.h * s, s);
    if (shots[i]) { toSprite(shots[i], a.power); stampAt(c.getContext('2d'), a.frames[i], a.power, -b.x, -b.y, false); }
    lab.textContent = i + 1; btn.append(c.box, lab); btn.setAttribute('aria-label', `Frame ${i + 1}`);
    btn.onclick = () => jump(i); host.append(btn); return btn;
  });
  stage.btns.forEach((q) => snap(q.cv));
}
function jump(i) {
  const f = stage.a.frames, n = f.length, p = stage.p; stage.run = false; playUI();
  p.i = (i + n) % n; p.left = p.frame.ms; p.done = false; stage.hold = 0;
  stage.scroll = f.slice(0, p.i).reduce((t, q) => t + q.ms, 0) * (stage.a.speed || 0) / 1000; // the ground moves with him
  for (let k = 0; k < 14; k++) p.sim();
  drawStage();
  const q = stage.btns[p.i], h = $('strip');
  h.scrollTo({ left: q.offsetLeft - h.offsetLeft - (h.clientWidth - q.offsetWidth) / 2, behavior: playing ? 'smooth' : 'auto' });
}
function fitStage() {
  const b = boxes[stage.name], host = $('stagepair'), full = wide(host);
  // On a narrow screen a wide move drops to the next size that fits: 4x always does, 6x if it
  // stays above 5x, otherwise the picture scrolls. The button says the real size.
  const most = Math.floor(full / b.w), s = stage.zoom > 4 && most < px(5) ? px(stage.zoom) : Math.max(1, Math.min(px(stage.zoom), most));
  fitPair(host, stage.cv, $('stagehint'), s, b.w, Math.max(Math.ceil(px(200) / s), b.h), stage.flip ? b.x + b.w : -b.x);
  zoomNames.forEach((q) => { q.textContent = q.v === stage.zoom && s < px(q.v) ? `${(s / dpr()).toFixed(1)}x` : `${q.v}x`; });
  size(stage.small, wide($('stagesmall')), b.h * px(1), px(1)); snap(stage.small);
}
function drawStage() {
  const { a, p, name, flip, small, scroll } = stage, f = p.frame, half = small.width >> 1, ctx = small.getContext('2d');
  toSprite(p.pixels(), a.power);
  stage.cv.forEach((c, n) => panel(c.getContext('2d'), 0, 0, c.width, c.height, n === 1, name, f, scroll, flip));
  for (const n of [0, 1]) panel(ctx, n * half, 0, n ? small.width - half : half, small.height, n === 1, name, f, scroll, flip);
  if (stage.shown !== p.i) { stage.btns[stage.shown]?.removeAttribute('aria-current'); stage.btns[p.i].setAttribute('aria-current', 'true'); stage.shown = p.i; }
}
new IntersectionObserver((es) => { stage.seen = es[es.length - 1].isIntersecting; }).observe($('stage'));
function playUI() { $('play').textContent = stage.run ? 'Pause' : 'Play'; }
// Short hops glide, long ones are instant.
function go(el) { el.scrollIntoView({ block: 'start', behavior: playing && Math.abs(el.getBoundingClientRect().top) < innerHeight * 2 ? 'smooth' : 'auto' }); }
const near = (d) => select(ALL[(ALL.indexOf(stage.name) + d + ALL.length) % ALL.length]);
$('prevmove').onclick = () => near(-1);
$('nextmove').onclick = () => near(1);
$('back').onclick = () => { const c = cards[stage.name]; go(c.el); c.host.focus({ preventScroll: true }); };
$('play').onclick = () => { stage.run = !stage.run; playUI(); };
$('prev').onclick = () => jump(stage.p.i - 1);
$('next').onclick = () => jump(stage.p.i + 1);
$('flip').onclick = () => { stage.flip = !stage.flip; $('flip').textContent = stage.flip ? 'Face right' : 'Face left'; fitStage(); drawStage(); };
function choices(host, list, get, set, before = null) {
  const btns = list.map(([label, v]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { set(v); mark(); }; b.v = v; host.insertBefore(b, before); return b; });
  const mark = () => btns.forEach((b) => b.setAttribute('aria-pressed', b.v === get())); mark(); return { mark, btns };
}
choices($('speeds'), [['Full speed', 1], ['Half', 0.5], ['Slow', 0.2]], () => stage.rate, (v) => { stage.rate = v; });
const zoomNames = choices($('zooms'), [['4x', 4], ['6x', 6]], () => stage.zoom, (v) => { stage.zoom = v; fitStage(); drawStage(); }, $('flip')).btns;

// ---------------------------------------------------------------- faces
const PAL = PCOL.map((c) => (c ? [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)] : null));
const pcv = newCanvas(PW, PH), pctx = pcv.getContext('2d'), pdata = pctx.createImageData(PW, PH);
function toFace(pix) { const d = pdata.data; for (let i = 0; i < pix.length; i++) { const p = PAL[pix[i]], o = i * 4; if (p) { d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = 255; } else d[o + 3] = 0; } pctx.putImageData(pdata, 0, 0); }
// The part of the picture he uses, and where the middle of his face is.
const FACE = { x: 20, right: 212, swing: 217, wide: 195, mid: 114, chin: 156 }, ROOMY = ['sad', 'crying', 'tired', 'relieved', 'asleep']; // drooping ears reach further right; swing: a little more while they fall; wide: least width shown
function paintFace(ctx, x, y, w, light, right = FACE.right) {
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, PH); ctx.clip();
  ctx.fillStyle = light ? LIGHT : DARK; ctx.fillRect(x, y, w, PH);
  ctx.drawImage(pcv, x + Math.max(-FACE.x, Math.min(w - right, (w >> 1) - FACE.mid)), y);
  ctx.restore();
}
const live = { face: new Face('neutral'), name: 'neutral', zoom: innerHeight < 500 ? 1 : 2, tour: false, k: 0, wake: 0, seen: false, pix: null, cv: views($('facepair')) };
together(live.cv);
const title = (n) => n[0].toUpperCase() + n.slice(1);
function feel(n) { live.name = n; live.face.set(n); live.wake = 36; } // wake: a paused face still plays the change, then rests
const moods = choices($('emos'), MOODS.map((n) => [title(n), n]), () => live.name, (n) => { feel(n); live.tour = false; tourUI(); showFace(); requestAnimationFrame(moodInView); }, $('tour'));
// In the one-row list, keep the chosen emotion in the middle.
function moodInView() { const h = $('emos'), b = h.querySelector('[aria-pressed=true]:not(#tour)'); if (b && h.scrollWidth > h.clientWidth) h.scrollTo({ left: h.scrollLeft + b.getBoundingClientRect().left - h.getBoundingClientRect().left - (h.clientWidth - b.offsetWidth) / 2, behavior: playing ? 'smooth' : 'auto' }); }
const tourUI = () => $('tour').setAttribute('aria-pressed', live.tour);
function showFace() { // on a small screen, bring the big face into view, down to the chin
  const q = live.cv[0].view.getBoundingClientRect(), chin = q.height * FACE.chin / PH, over = q.top + chin - innerHeight, bar = $('facestage').classList.contains('tall') ? 120 : 60;
  if (over <= 0 && q.top >= bar) return;
  const start = $('facestage').getBoundingClientRect().top - 60; // buttons right under the title bar
  scrollBy({ top: Math.max(start, over), behavior: playing ? 'smooth' : 'auto' });
}
function nextMood() { feel(MOODS[(MOODS.indexOf(live.name) + 1) % MOODS.length]); moods.mark(); moodInView(); live.k = 0; }
$('tour').onclick = () => { live.tour = !live.tour; if (live.tour) { nextMood(); showFace(); } tourUI(); };
const faceZooms = choices($('fzooms'), [['Normal size', 1], ['2x', 2], ['4x', 4]], () => live.zoom, (v) => { live.zoom = v; fitLive(); drawLive(); showFace(); }).btns;
function fitLive() {
  const span = FACE.wide, full = wide($('facepair')), most = Math.floor(full / span);
  const s = live.zoom > 2 ? px(live.zoom) : Math.max(1, Math.min(px(live.zoom), most));
  fitPair($('facepair'), live.cv, $('facehint'), s, span, PH, FACE.mid - FACE.x);
  const st = $('facestage'); st.classList.remove('tall');
  st.classList.toggle('tall', 60 + $('facepair').offsetTop - st.offsetTop + (FACE.chin * s) / dpr() > innerHeight);
  moodInView();
  faceZooms[1].textContent = Math.min(px(2), most) < px(2) ? `${(most / dpr()).toFixed(1)}x` : '2x';
}
function drawLive() { if (!live.pix) live.pix = draw(live.face.step()); toFace(live.pix); live.cv.forEach((c, i) => paintFace(c.getContext('2d'), 0, 0, c.width, i === 1, FACE.swing)); }
new IntersectionObserver((es) => { live.seen = es[es.length - 1].isIntersecting; }).observe($('facestage'));
function stepLive() {
  if (live.wake > 0) live.wake--;
  if (live.tour && ++live.k >= 32) nextMood();
  live.pix = draw(live.face.step()); live.dirty = true;
}
class FaceCard { // each expression loops exactly, so its frames are drawn once, in order, and kept
  constructor(name, i) {
    this.name = name; this.n = EMOTIONS[name].loop; this.f = 0; this.shots = []; this.face = new Face(name); this.beat = 1 + (i % 4); this.right = ROOMY.includes(name) ? FACE.right : 186;
    const el = shell($('facecards'), `face-${name}`, title(name), '', `${title(name)} close-up`), d = document.createElement('div'); d.className = 'panels';
    this.cv = [newPic()]; d.append(this.cv[0].box); el.append(d); el.card = this; this.el = el; this.host = d; cards[`face-${name}`] = this;
  }
  fit(w) { const s = px(1); [this.half, this.rows] = twoUp(w, this.right - FACE.x, s); size(this.cv[0], w, (PH * this.rows + 4 * (this.rows - 1)) * s, s); }
  step(tick) { if (tick % 5 === this.beat && !this.dirty) { this.f = (this.f + 1) % this.n; this.dirty = true; } }
  draw() {
    if (!this.shots[this.f]) { if (!this.ready) { this.face.settle(this.n * 2); this.ready = true; this.f = 0; } this.shots[this.f] = draw(this.face.step()); }
    const { half, rows, right } = this, c = this.cv[0], ctx = c.getContext('2d'); this.dirty = false;
    toFace(this.shots[this.f]); paintFace(ctx, 0, 0, half, false, right);
    if (rows > 1) paintFace(ctx, 0, PH + 4, half, true, right); else paintFace(ctx, half, 0, c.width - half, true, right);
  }
}

// ---------------------------------------------------------------- colours
const sw = (name, list) => { const d = document.createElement('div'); d.textContent = name; const s = document.createElement('span'); list.forEach((c) => { const i = document.createElement('i'); i.style.background = c; i.title = c; s.append(i); }); d.append(s); $('swatches').append(d); };
const col = (s) => [...s].map((ch) => COLORS[C[ch]]);
sw('Fur and rim light', col('KDMR')); sw('Inner ear', col('Pp')); sw('Eyes', col('AaW')); sw('Cotton tail', col('Ccq')); sw('Scarf', col('SsLo'));
for (const n in POWERS) if (n !== 'none') sw(SOOT[n] ? SOOT[n].title : title(n), [...POWERS[n].scarf, POWERS[n].glow]);

// ---------------------------------------------------------------- go
MOVES.forEach((n) => new AnimCard(n, $('movecards')));
POWER_ORDER.forEach((n) => new AnimCard(n, $('powercards')));
MOODS.forEach((n, i) => new FaceCard(n, i));
// Every picture gets its size up front, so the page never jumps and the links land where they should.
let laid = '';
const columns = (host) => getComputedStyle(host).gridTemplateColumns.split(' ').length;
function layout() {
  const key = `${document.documentElement.clientWidth} ${dpr()}`;
  if (key === laid) return;
  laid = key;
  const list = Object.values(cards), w = list.map((c) => { c.el.style.gridColumn = ''; return c; }).map((c) => wide(c.host));
  // With several cards in a row, every move is shown at the same size, one at which dark and light fit side by side.
  const inRow = MOVES.map((n) => cards[n]), widest = Math.max(...MOVES.map((n) => boxes[n].w));
  const same = columns($('movecards')) > 1 ? Math.min(px(4), Math.floor(wide(inRow[0].host) / (2 * widest))) : px(4);
  list.forEach((c, i) => c.fit(w[i], inRow.includes(c) ? same : undefined));
  // a power too wide for two pictures side by side gets the whole row
  const tall = list.filter((c) => c.rows > 1 && c.el.parentNode === $('powercards'));
  tall.forEach((c) => { c.el.style.gridColumn = '1 / -1'; });
  tall.forEach((c) => c.fit(wide(c.host)));
  // pictures next to each other get the same height
  const rows = new Map();
  for (const c of list) if (c.a && c.rows < 2) { const k = `${c.a.power === 'none'} ${c.el.offsetTop}`; rows.set(k, [...(rows.get(k) || []), c]); }
  for (const r of rows.values()) { const h = Math.max(...r.map((c) => c.h)); for (const c of r) if (c.h < h) c.fit(wide(c.host), r[0].a.power === 'none' ? same : undefined, h); }
  fitStage(); strip(); drawStage(); fitLive(); drawLive();
  for (const c of visible) { c.cv.forEach(snap); c.draw(); }
}
flagUI(); select('idle'); layout();
Object.values(cards).forEach((c) => seeCards.observe(c.el));
const relay = () => requestAnimationFrame(layout);
addEventListener('resize', relay); new ResizeObserver(relay).observe(document.querySelector('main'));
// Light up the link of the section on screen.
const seeParts = new IntersectionObserver((es) => es.forEach((e) => { const l = e.target.link; if (e.isIntersecting) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); }), { rootMargin: '-40% 0px -59% 0px' });
$('nav').querySelectorAll('a').forEach((l) => { const part = document.querySelector(l.hash); part.link = l; seeParts.observe(part); });
const allUI = () => { $('all').textContent = playing ? 'Pause all' : 'Play all'; $('all').classList.toggle('paused', !playing); };
$('all').onclick = () => { playing = !playing; stage.run = playing; allUI(); playUI(); };
allUI();
let last = performance.now(), acc = 0, tick = 0;
function loop(now) {
  acc += Math.min(100, now - last); last = now;
  let moved = false;
  while (acc >= TICK) {
    acc -= TICK; tick++;
    if (stage.run && stage.seen) { stage.acc += stage.rate; while (stage.acc >= 1) { stage.acc -= 1; advance(stage); moved = true; } }
    if (playing) for (const c of visible) c.step(tick);
    if (tick % 5 === 0 && live.seen && (playing || live.tour || live.wake > 0)) stepLive();
  }
  if (moved) drawStage();
  if (live.dirty) { drawLive(); live.dirty = false; }
  let made = 0; // drawing a new face frame is slow, so at most one is made each time round
  for (const c of visible) if (c.dirty && !(c.shots && !c.shots[c.f] && made++)) c.draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
