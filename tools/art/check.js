// Automatic sprite rules. Returns a list of plain-language problems for one baked animation.
import { W, H, OX, GY } from '../../src/art/soot/compose.js';
import { C, CHAR, CLASS, FX } from '../../src/art/palette.js';
import { BASE } from './soot/rig.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export function checkAnim(a, st, def) {
  const out = [], n = a.frames.length;
  a.frames.forEach((f, i) => {
    const id = `frame ${i + 1}`, fr = st.frames[i];
    if (!fr) { out.push(`${id}: never shown (too short?)`); return; }
    if (f.hide) return;
    for (const v of st.all[i]) { // every physics variation seen while this frame is up
      const px = v.px;
      // feet exactly on the ground, nothing below it
      let low = -999;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = px[y * W + x]; if (c && CLASS[c] !== FX && CHAR[c] !== 'o' && !'SsL'.includes(CHAR[c])) low = Math.max(low, y - GY); }
      if (f.ground && f.form !== 'ghost' && low !== -1) { out.push(`${id}: lowest pixel is row ${low}, a grounded frame must end on row -1 (${low > -1 ? 'sinks into' : 'floats above'} the ground)`); break; }
      // one connected figure, no stray pixels
      const seen = new Uint8Array(W * H), sizes = [];
      for (let s = 0; s < W * H; s++) {
        if (!px[s] || seen[s] || CLASS[px[s]] === FX) continue;
        let q = [s], c = 0; seen[s] = 1;
        while (q.length) {
          const p = q.pop(); c++;
          const x = p % W, y = (p / W) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx, Y = y + dy, j = Y * W + X;
            if (X >= 0 && Y >= 0 && X < W && Y < H && px[j] && !seen[j] && CLASS[px[j]] !== FX) { seen[j] = 1; q.push(j); }
          }
        }
        sizes.push(c);
      }
      if (sizes.length > 1 && f.form !== 'ghost') { out.push(`${id}: ${sizes.length} separate pieces (sizes ${sizes.sort((p, q) => q - p).join(', ')})`); break; }
      // touching the edge of the drawing buffer would clip him
      for (let x = 0; x < W; x++) if (px[x] || px[(H - 1) * W + x]) { out.push(`${id}: clipped at the top or bottom of the buffer`); break; }
    }
    // body proportions
    const p = def.frames[i].pose || (def.frames[i].core ? null : def.frames[i]);
    if (p) {
      const q = { ...BASE, ...p }, sp = q.spread;
      const tors = dist(q.hip, q.chest);
      if (tors < 1.6 || tors > 4.6) out.push(`${id}: torso length ${tors.toFixed(1)}, keep hip-to-chest between 1.6 and 4.6 (normal 3.1)`);
      const ux = (q.chest[0] - q.hip[0]) / (tors || 1), uy = (q.chest[1] - q.hip[1]) / (tors || 1), fx = -uy, fy = ux;
      const sh = { narm: [q.chest[0] - fx * 5 * sp, q.chest[1] - fy * 5 * sp], farm: [q.chest[0] + fx * 4.6 * sp, q.chest[1] + fy * 4.6 * sp] };
      for (const k of ['narm', 'farm']) { const d = dist(sh[k], q[k]); if (d > 7.6) out.push(`${id}: ${k} is ${d.toFixed(1)} long, arms may reach at most 7.6`); }
      for (const k of ['nfoot', 'ffoot']) { const d = dist(q.hip, q[k]); if (d > 9) out.push(`${id}: ${k} ankle is ${d.toFixed(1)} from the hip, legs may reach at most 9`); }
      const neck = dist([q.head[0], q.head[1] - 12], q.chest); // scarf ring sits on the chest
      if (!q.turn && neck > 4.4) out.push(`${id}: head is ${neck.toFixed(1)} away from the chest, neck looks broken (keep under 4.4)`);
      for (const k of ['head', 'look']) if (q[k].some((v) => v !== Math.round(v))) out.push(`${id}: ${k} must use whole pixels`);
    }
  });
  // no popping between neighbouring frames
  for (let i = 0; i < n; i++) {
    if (i === n - 1 && !a.loop) break;
    const f = a.frames[i], g = a.frames[(i + 1) % n];
    if (f.size !== g.size || f.hide || g.hide) continue;
    const d = dist(f.headAt, g.headAt), lim = def.headJump || 4.3;
    if (d > lim) out.push(`frames ${i + 1} to ${((i + 1) % n) + 1}: head jumps ${d.toFixed(1)} px (limit ${lim})`);
  }
  // planted feet must travel backwards at exactly the walking speed
  if (def.speed) for (const k of ['nfoot', 'ffoot']) for (let i = 0; i < n; i++) {
    const f = def.frames[i].pose || def.frames[i], g = def.frames[(i + 1) % n].pose || def.frames[(i + 1) % n];
    const flat = (q) => q[k] && q[k][1] === -4 && q[k][2] === 0;
    if (!flat(f) || !flat(g)) continue;
    const want = -(def.speed * a.frames[i].ms) / 1000, got = g[k][0] - f[k][0];
    if (Math.abs(want - got) > 0.76) out.push(`frames ${i + 1} to ${((i + 1) % n) + 1}: planted ${k} moves ${got.toFixed(1)} px but the ground moves ${want.toFixed(1)}, feet will slide`);
  }
  return out;
}
