// Soot's scarf tail: a ribbon drawn along a chain of points. Width and colours never change.
import { C } from '../palette.js';

function smooth(P) { // Catmull-Rom through the chain points
  const out = [], n = P.length;
  for (let i = 0; i < n - 1; i++) {
    const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)];
    for (let k = 0; k < 4; k++) {
      const t = k / 4, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(P[n - 1]);
  return out;
}

export function drawScarf(g, chain, z, grp, half = 1.55) {
  const P = smooth(chain), N = P.length - 1;
  const [ex, ey] = P[N], [qx, qy] = P[N - 4], tx = ex - qx, ty = ey - qy;
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const [x, y] of P) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  for (let py = Math.floor(y0 - 3); py <= y1 + 3; py++) for (let px = Math.floor(x0 - 3); px <= x1 + 3; px++) {
    let best = 1e9, bt = 0, nx = 0, ny = 0;
    for (let i = 0; i < N; i++) {
      const [ax, ay] = P[i], [cx, cy] = P[i + 1], vx = cx - ax, vy = cy - ay, wx = px + 0.5 - ax, wy = py + 0.5 - ay;
      const u = Math.max(0, Math.min(1, (wx * vx + wy * vy) / (vx * vx + vy * vy || 1)));
      const dx = wx - vx * u, dy = wy - vy * u, d = dx * dx + dy * dy;
      if (d < best) { best = d; bt = (i + u) / N; nx = dx; ny = dy; }
    }
    if (bt > 0.9 && (px + 0.5 - ex) * tx + (py + 0.5 - ey) * ty > 0) continue; // cut straight across at the end, like the close-ups
    const d = Math.sqrt(best), w = half * (bt < 0.15 ? 0.75 + bt * 1.7 : 1 + Math.max(0, bt - 0.7) * 0.5);
    if (d >= w) continue;
    // folds: slow bands of light and shade along the cloth, lit from the top left
    const side = (-0.5 * nx - 0.85 * ny) / half, fold = Math.sin(bt * 9.5 + 0.6) * 0.3;
    const l = 0.5 + side * 0.55 + fold;
    g.put(px, py, z + bt * 0.3, l > 0.86 ? C.L : l < 0.24 ? C.s : C.S, grp);
  }
}
