// Master palette for Soot. Every sprite pixel is a one-character index into this table.
// Fur, rim, inner ear, eye and scarf base colours are fixed by the design brief.
export const COLORS = [
  null,        //  0 .  transparent
  '#16151F',   //  1 K  fur, darkest + outline
  '#2A2838',   //  2 D  fur, mid
  '#474560',   //  3 M  fur, light
  '#8C8AB0',   //  4 R  rim light
  '#D9798F',   //  5 P  inner ear, nose
  '#9A4A66',   //  6 p  inner ear shade
  '#FFC93C',   //  7 A  eye amber
  '#DB8420',   //  8 a  eye amber shade
  '#FFF6DC',   //  9 W  eye glint, tooth
  '#FF4D5E',   // 10 S  scarf base     (power colour)
  '#B92B4C',   // 11 s  scarf shade    (power colour)
  '#FF9C94',   // 12 L  scarf light    (power colour)
  '#5C1733',   // 13 o  scarf outline  (power colour)
  '#CFCDE8',   // 14 C  cotton tail, lit
  '#8C8AB0',   // 15 c  cotton tail, mid
  '#474560',   // 16 q  cotton tail, shade + outline
  '#6E2140',   // 17 m  mouth interior
  '#F28FA4',   // 18 t  tongue
  '#8FD8F5',   // 19 u  tear
  '#E4F8FF',   // 20 U  tear glint
  '#FFFFFF',   // 21 1  effect: hottest   (effect colours are set per power)
  '#FFE9A8',   // 22 2  effect: light
  '#FFC93C',   // 23 3  effect: base
  '#D9722A',   // 24 4  effect: deep
  '#7A2F2A',   // 25 5  effect: darkest
  '#FFFFFF',   // 26 g  power glow around the scarf, bright
  '#BDBBD8',   // 27 h  power glow, dim
  '#8FCB5E',   // 28 G  leaf and vine, lit      (scenery he touches, never his own colours)
  '#4E9150',   // 29 H  leaf and vine, mid
  '#23503F',   // 30 J  leaf and vine, shade
  '#676489',   // 31 N  fur, paws and muzzle
  '#D6BE8E',   // 32 X  shorts, lit
  '#A5875A',   // 33 Y  shorts, worn khaki
  '#66503A',   // 34 Z  shorts, shade and seams
  '#2A2838',   // 35 d  face skin: same colours as D, M and N, but marks where a face may be drawn,
  '#474560',   // 36 e  so his expression can change while any animation plays
  '#676489',   // 37 f
];
export const CHAR = '.KDMRPpAaWSsLoCcqmtuU12345ghGHJNXYZdef';
export const C = Object.fromEntries([...CHAR].map((ch, i) => [ch, i]));

// What a pixel is made of, so outline and rim light can be added after ears and scarf move.
export const FUR = 1, EAR = 2, SCARF = 3, COTTON = 4, FACE = 5, FX = 6, CLOTH = 7;
export const CLASS = [...CHAR].map((ch) =>
  ch === '.' ? 0 : 'KDMRNdef'.includes(ch) ? FUR : 'Pp'.includes(ch) ? EAR : 'SsLo'.includes(ch) ? SCARF
    : 'Ccq'.includes(ch) ? COTTON : '12345ghGHJ'.includes(ch) ? FX : 'XYZ'.includes(ch) ? CLOTH : FACE);

// Scarf + effect colours for every power: [base, shade, light, outline, glow] and effect ramp 1-5.
export const POWERS = {
  none:   { scarf: ['#FF4D5E', '#B92B4C', '#FF9C94', '#5C1733'], glow: null, fx: ['#FFFFFF', '#E4E2F5', '#BDBBD8', '#8C8AB0', '#474560'] },
  drill:  { scarf: ['#7CC35B', '#4A8A45', '#C8EE8E', '#1F4430'], glow: '#A8E070', fx: ['#F6E9C8', '#D9B27A', '#A9743F', '#714828', '#3F2A22'] },
  volt:   { scarf: ['#21E6E0', '#148FB0', '#B4FFF6', '#0F3A5E'], glow: '#6FFFF4', fx: ['#FFFFFF', '#C8FFFA', '#4DF3EC', '#1E9FD0', '#2A3F9A'] },
  ember:  { scarf: ['#FF7A2A', '#C73E1D', '#FFC46A', '#5E1820'], glow: '#FFA23C', fx: ['#FFFBE0', '#FFE27A', '#FFA832', '#F0561E', '#9C2420'] },
  copter: { scarf: ['#5FA8F5', '#3568C0', '#BFE3FF', '#1C2F66'], glow: '#9CD0FF', fx: ['#FFFFFF', '#DDF1FF', '#A9D6F7', '#6FA6DC', '#40689F'] },
  mirror: { scarf: ['#C9D6EA', '#7F8FBE', '#FFFFFF', '#3A4270'], glow: '#E6EEFF', fx: ['#FFFFFF', '#E8F0FF', '#BBD0F0', '#F2C6DE', '#6D7FB3'] },
  shrink: { scarf: ['#FF8AC8', '#C04C96', '#FFD0EA', '#5A1E52'], glow: '#FFB0DC', fx: ['#FFFFFF', '#FFE3F3', '#FFA6D8', '#E062B0', '#8A347C'] },
  echo:   { scarf: ['#8A6BF0', '#5539B0', '#CBB8FF', '#281A5E'], glow: '#B39CFF', fx: ['#FFFFFF', '#E0D6FF', '#B79CFF', '#7E5BE6', '#43309A'] },
  ghost:  { scarf: ['#8FF0C4', '#4CB398', '#DEFFF0', '#1E5058'], glow: '#B8FFE0', fx: ['#F2FFF9', '#C4FBE2', '#8FF0C4', '#4FB8A0', '#2B6A74'] },
  star:   { scarf: ['#FFD95C', '#D08F2A', '#FFF6C0', '#5E3A1C'], glow: '#FFEFA0', fx: ['#FFFFFF', '#FFF6C0', '#FFDF6A', '#F2A83A', '#A8622A'] },
  prism:  { scarf: ['#FF6AA8', '#A63CC0', '#FFF0A8', '#3E2270'], glow: '#EFE0FF', fx: ['#FFFFFF', '#FFF0A8', '#8FF0C4', '#6FB8FF', '#C07CFF'] },
};

const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cache = {};
// Full RGB table for one power: [r,g,b] per palette index.
export function paletteFor(power = 'none') {
  if (cache[power]) return cache[power];
  const P = POWERS[power], t = COLORS.map((c) => (c ? rgb(c) : [0, 0, 0]));
  t[C.S] = rgb(P.scarf[0]); t[C.s] = rgb(P.scarf[1]); t[C.L] = rgb(P.scarf[2]); t[C.o] = rgb(P.scarf[3]);
  P.fx.forEach((c, i) => { t[C[String(i + 1)]] = rgb(c); });
  if (P.glow) { t[C.g] = rgb(P.glow); t[C.h] = t[C.g].map((v, i) => Math.round(v * 0.35 + t[C.s][i] * 0.65)); }
  return (cache[power] = t);
}
