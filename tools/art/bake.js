// Usage: node tools/art/bake.js [anim name ...]   (names: bake only those, for quick tests)
// Turns every approved pose animation into plain pixel data: src/sprites/soot.js.
// The game and the sprite sheet read only that file, never the rig.
import { writeFileSync, mkdirSync } from 'node:fs';
import { loadAnims, settle } from './preview.js';
import { bakeAnim } from './soot/lib.js';
import { checkAnim } from './check.js';

const round = (v) => Math.round(v * 1000) / 1000;
const only = process.argv.slice(2);
const defs = (await loadAnims({ strict: !only.length })).filter((d) => !only.length || only.includes(d.name));
let problems = 0, count = 0;
const out = [];
for (const d of defs) {
  const a = bakeAnim(d);
  a.frames.forEach((f, i) => { for (const k of ['knot', 'headAt', 'ears']) if (!f[k] || !f.en !== !f.ef) throw new Error(`${a.name} frame ${i + 1}: core is missing ${k}`); });
  for (const p of checkAnim(a, settle(a), d)) { problems++; console.log(`${a.name}: ${p}`); }
  count += a.frames.length;
  const layer = (l) => `{ x: ${l.x}, y: ${l.y}, rows: [\n${l.rows.map((r) => `        '${r}',`).join('\n')}\n      ] }`;
  const frames = a.frames.map((f) => {
    const n = (v) => JSON.stringify(v.map(round));
    let s = `    { ms: ${f.ms}, x: ${f.x}, y: ${f.y}, ${f.en ? `en: ${n(f.en)}, ef: ${n(f.ef)}, ` : ''}knot: ${n(f.knot)}, headAt: ${n(f.headAt)}, ears: ${n(f.ears)},`;
    if (f.hd) s += ` hd: ${JSON.stringify(f.hd)}, face: ${JSON.stringify(f.face)},`;
    if (f.vel) s += ` vel: ${n(f.vel)},`;
    if (f.size) s += ` size: ${f.size},`;
    for (const k of ['form']) if (f[k]) s += ` ${k}: '${f[k]}',`;
    for (const k of ['ground', 'hide', 'noscarf', 'scarfover']) if (f[k]) s += ` ${k}: 1,`;
    s += `\n      rows: [\n${f.rows.map((r) => `        '${r}',`).join('\n')}\n      ],`;
    if (f.scene) s += `\n      scene: ${layer(f.scene)},`;
    if (f.back) s += `\n      back: ${layer(f.back)},`;
    if (f.front) s += `\n      front: ${layer(f.front)},`;
    return s + ' },';
  });
  out.push(`  ${a.name}: { name: '${a.name}', title: ${JSON.stringify(a.title)}, loop: ${a.loop},${a.loopFrom ? ` loopFrom: ${a.loopFrom},` : ''} power: '${a.power}', speed: ${a.speed}, frames: [\n${frames.join('\n')}\n  ] },`);
}
mkdirSync(new URL('../../src/sprites/', import.meta.url), { recursive: true });
writeFileSync(new URL('../../src/sprites/soot.js', import.meta.url), `// SOOT: every animation frame as pixel rows. One character = one pixel, see CHAR in
// src/art/palette.js ('.' is empty). Written by tools/art/bake.js from tools/art/soot/anims.
// rows  = body, head and scarf ring     back / front = effect layers behind and in front of him
// scene = something he holds (the game draws its own, the sheet shows this one)
// en/ef = near and far ear roots; without them the ears are already part of rows
// knot  = where the scarf tail starts
export const SOOT = {
${out.join('\n')}
};
`);
console.log(`${defs.length} animations, ${count} frames, ${problems} problems`);
