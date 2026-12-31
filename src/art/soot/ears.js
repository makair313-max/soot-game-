// Soot's ears. Length, width and colours are constants, so an ear can only turn and bend.
// a = angle at the base (radians, 0 = straight up, + = toward his face), b = extra turn to the tip.
import { C } from '../palette.js';

export const EAR_LEN = 12.2;
const N = 22;

export function earLine(bx, by, a, b, len = EAR_LEN) {
  const pts = [[bx, by, 0]];
  let x = bx, y = by, ang = a;
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N;
    const da = (b * 2 * t) / N;
    ang += da;
    x += (Math.sin(ang) * len) / N; y -= (Math.cos(ang) * len) / N;
    pts.push([x, y, (i + 1) / N]);
  }
  return pts;
}

// Half-width along the ear: narrow root, full middle, rounded point.
function width(t, k) {
  const w = t < 0.5 ? 1.75 + (t / 0.5) * 0.85 : 2.6 * Math.sqrt(Math.max(0, 1 - ((t - 0.5) / 0.54) ** 2.4));
  return w * k;
}

export function drawEar(g, bx, by, a, b, z, grp, { len = EAR_LEN, k = 1 } = {}) {
  const P = earLine(bx, by, a, b, len);
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let py = Math.floor(y0 - 4); py <= y1 + 4; py++) for (let px = Math.floor(x0 - 4); px <= x1 + 4; px++) {
    let best = 1e9, bt = 0, sd = 0;
    for (let i = 0; i < N; i++) {
      const [ax, ay, t0] = P[i], [cx, cy] = P[i + 1];
      const vx = cx - ax, vy = cy - ay, wx = px + 0.5 - ax, wy = py + 0.5 - ay;
      const u = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy)));
      const dx = wx - vx * u, dy = wy - vy * u, d = dx * dx + dy * dy;
      if (d < best) { best = d; bt = t0 + u / N; sd = vx * dy - vy * dx > 0 ? 1 : -1; }
    }
    const d = Math.sqrt(best), w = width(bt, k);
    if (d >= w) continue;
    const s = sd * d;
    const inner = bt > 0.14 && bt < 0.84 && s > -0.75 * k && s < w - 1.05;
    g.put(px, py, z, inner ? (bt > 0.34 && s < 0.75 ? C.P : C.p) : C.D, grp);
  }
}
