/** The badiu plant. One number, from 0 to 1, grows the drawing from a seed to a plant with flowers. */
export const STAGE = {
  /** There is nothing here yet. */
  sprout: 0.36,
  /** A plant without a photo. */
  leaves: 0.54,
  /** The app looks for the name. */
  bud: 0.68,
  /** The plant is saved. Also the logo. */
  flowers: 1,
};

/** The moments when a part starts and stops to grow. */
type Period = { start: number; end: number };

export const STEMS: (Period & { d: string; width: number; length: number })[] = [
  { d: "M120 162C117 136 125 108 120 62", width: 5.4, length: 100.2, start: 0.1, end: 0.6 },
  { d: "M119.5 137C110 126 91 120 78 91", width: 4.2, length: 62.8, start: 0.34, end: 0.6 },
  { d: "M121.5 121C133 114 152 108 162 80", width: 4.2, length: 59.4, start: 0.4, end: 0.66 },
];

export const LEAVES: (Period & { x: number; y: number; angle: number; length: number; width: number })[] = [
  { x: 118, y: 159, angle: -66, length: 56, width: 32, start: 0.2, end: 0.44 },
  { x: 122, y: 157, angle: 62, length: 54, width: 31, start: 0.24, end: 0.48 },
  { x: 119, y: 146, angle: -30, length: 38, width: 23, start: 0.36, end: 0.56 },
  { x: 122, y: 141, angle: 40, length: 40, width: 24, start: 0.4, end: 0.6 },
  { x: 100, y: 122, angle: -84, length: 27, width: 17, start: 0.5, end: 0.68 },
  { x: 146, y: 109, angle: 84, length: 26, width: 16, start: 0.54, end: 0.72 },
  { x: 121.6, y: 104, angle: -42, length: 27, width: 16, start: 0.5, end: 0.68 },
  { x: 121.4, y: 97, angle: 40, length: 25, width: 15, start: 0.54, end: 0.72 },
];

/** `angle` is the angle of the bud. */
export const FLOWERS: (Period & { x: number; y: number; radius: number; angle: number })[] = [
  { x: 78, y: 90, radius: 21, angle: -24, start: 0.68, end: 0.92 },
  { x: 162, y: 79, radius: 22, angle: 26, start: 0.72, end: 0.95 },
  { x: 120, y: 60, radius: 30, angle: 0, start: 0.76, end: 1 },
];

export const PETALS = [144, -144, 72, -72, 0];

/** One half of a leaf. `side` is -1 for the left and 1 for the right. */
export function leafPath({ length: l, width: w }: { length: number; width: number }, side: 1 | -1) {
  const edge = side * w * 0.62;
  const middle = -side * w * 0.03;
  return `M0 0C${edge} ${-l * 0.16} ${edge} ${-l * 0.68} 0 ${-l}C${middle} ${-l * 0.6} ${middle} ${-l * 0.3} 0 0Z`;
}

export function petalPath(r: number) {
  return (
    `M0 ${-r * 0.1}C${-r * 0.5} ${-r * 0.25} ${-r * 0.68} ${-r * 0.98} ${-r * 0.2} ${-r}` +
    `C${-r * 0.1} ${-r} ${-r * 0.06} ${-r * 0.95} 0 ${-r * 0.93}C${r * 0.06} ${-r * 0.95} ${r * 0.1} ${-r} ${r * 0.2} ${-r}` +
    `C${r * 0.68} ${-r * 0.98} ${r * 0.5} ${-r * 0.25} 0 ${-r * 0.1}Z`
  );
}

// The functions below run on the UI thread, once for each frame.

/** How much of a period is complete at the moment t. */
function part(t: number, start: number, end: number) {
  "worklet";
  return Math.max(0, Math.min(1, (t - start) / (end - start)));
}

function easeOut(p: number) {
  "worklet";
  return 1 - (1 - p) ** 3;
}

/** Goes a little too far and comes back. */
function easeBack(p: number) {
  "worklet";
  return p <= 0 ? 0 : p >= 1 ? 1 : 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
}

/** Turn, scale, and move, as the matrix that the native drawing accepts. */
function place(x: number, y: number, degrees: number, scaleX: number, scaleY = scaleX) {
  "worklet";
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return [cos * scaleX, sin * scaleX, -sin * scaleY, cos * scaleY, x, y];
}

/** The complete plant moves in the wind, around the top of the pot. */
export function wind(sway: number) {
  "worklet";
  const [a, b, c, d] = place(0, 0, sway, 1);
  return [a, b, c, d, 120 - a * 120 - c * 165, 165 - b * 120 - d * 165];
}

export function stem(index: number, t: number) {
  "worklet";
  const { start, end, length } = STEMS[index];
  const linear = part(t, start, end);
  const grown = linear * (1.25 - 0.25 * linear);
  return { strokeDashoffset: length * (1 - grown), opacity: grown > 0.01 ? 1 : 0 };
}

export function leaf(index: number, t: number, sway: number) {
  "worklet";
  const { x, y, angle, start, end } = LEAVES[index];
  const grown = easeBack(part(t, start, end));
  return place(x, y, angle * (0.45 + 0.55 * grown) + sway * 1.6, Math.max(0, grown));
}

export function flower(index: number, t: number, sway: number) {
  "worklet";
  const { x, y, angle, start, end } = FLOWERS[index];
  const bud = easeOut(part(t, start - 0.1, start));
  return place(x, y, angle + sway * 2, bud * (0.5 + 0.5 * easeBack(part(t, start, end))));
}

/** `angle` is the angle of the petal in the open flower. */
export function petal(index: number, angle: number, t: number) {
  "worklet";
  const open = easeOut(part(t, FLOWERS[index].start, FLOWERS[index].end));
  return place(0, 0, angle * (0.13 + 0.87 * open), 0.55 + 0.45 * open, 1);
}

export function eye(index: number, t: number) {
  "worklet";
  return place(0, 0, 0, easeBack(part(t, FLOWERS[index].start + 0.08, FLOWERS[index].end)));
}

export function seed(t: number) {
  "worklet";
  const fall = part(t, 0, 0.09);
  return { matrix: place(120, 96 + 62 * fall * fall, 30 * (1 - fall), 1), opacity: t <= 0 || t >= 0.1 ? 0 : 1 };
}

/** The height of the soil. The seed pushes it up. */
export function soil(t: number) {
  "worklet";
  return 162 - 5 * easeOut(part(t, 0.08, 0.16));
}
