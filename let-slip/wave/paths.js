// Ways through the field: a soft line through a few points, walked at an even pace.
import { FIELD } from "./field.js";

export function createPath(points, { corners = false } = {}) {
  const line = [];
  const p = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  for (let i = 0; i + 1 < points.length; i++) for (let j = 0; j < (corners ? 1 : 14); j++) {
    const t = j / 14, [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    line.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  line.push(points.at(-1));
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return {
    long: far.at(-1),
    at(s) {
      let i = 1;
      while (i < far.length - 1 && far[i] < s) i++;
      const k = Math.min(1, Math.max(0, (s - far[i - 1]) / (far[i] - far[i - 1] || 1)));
      return [0, 1].map((n) => line[i - 1][n] + (line[i][n] - line[i - 1][n]) * k);
    },
  };
}

// How they come in. All of it stays well above the bed.
const back = (way) => way.map(([x, y]) => [FIELD.w - x, y]);
const LEFT = [[-40, 60], [70, 120], [210, 250], [330, 330], [390, 250], [310, 180], [200, 260], [90, 330], [40, 240], [90, 160]];
export const ARRIVE = {
  left: LEFT,
  right: back(LEFT),
  stairs: [[220, -40], [220, 90], [100, 90], [100, 230], [340, 230], [340, 110], [220, 110]],
  above: [[220, -60], [120, 60], [320, 110], [160, 130], [220, 70]],
};
// More ways in, for later rounds.
const wheel = [[-40, 120], [110, 90], [290, 105], [365, 190], [290, 285], [165, 270], [130, 170], [230, 110]];
const weave = [[-40, 300], [50, 235], [125, 325], [205, 225], [290, 325], [370, 235], [330, 145], [220, 120]];
const drop = [[60, -40], [55, 120], [120, 260], [220, 315], [320, 260], [385, 120], [300, 95]];
Object.assign(ARRIVE, { wheel, wheelBack: back(wheel), weave, weaveBack: back(weave), drop, dropBack: back(drop) });

const inside = ([x, y]) => [Math.max(26, Math.min(FIELD.w - 26, x)), y];

// Out of the ranks in a loop, then in a wide S to where the bed is now.
export const swoop = (x, y, side, bedX) => createPath([
  [x, y], [x + side * 24, y - 26], [x + side * 50, y - 4], [x + side * 34, y + 60],
  [(x + bedX) / 2 - side * 60, 310], [bedX + side * 54, 410], [bedX - side * 6, 500], [bedX - side * 50, FIELD.h + 40],
].map(inside));

// The other ways down, all of them to where the bed is now: once around on the
// way, or from side to side.
const loop = (x, y, side, bedX) => {
  const mid = Math.max(90, Math.min(FIELD.w - 90, bedX + side * 60)), round = [0, 1, 2, 3, 4].map((i) => [mid + side * Math.cos(i * Math.PI / 2) * 46, 330 + Math.sin(i * Math.PI / 2) * 46]);
  return createPath([[x, y], [x + side * 24, y - 26], [x + side * 50, y + 6], ...round, [bedX + side * 20, 430], [bedX, 500], [bedX - side * 20, FIELD.h + 40]].map(inside));
};
const zig = (x, y, side, bedX) => createPath([
  [x, y], [x + side * 26, y - 20], [bedX + side * 120, 300], [bedX - side * 80, 390], [bedX + side * 8, 500], [bedX + side * 40, FIELD.h + 40],
].map(inside), { corners: true });
export const DIVES = { swoop, loop, zig };

// Once more, from above and through the ranks.
export const onceMore = (x, side, bedX) => createPath([
  [x, -40], [x, 70], [bedX - side * 80, 250], [bedX + side * 50, 390], [bedX, 500], [bedX - side * 20, FIELD.h + 40],
].map(inside));

// Down in corners.
export const stairs = (x, y, side) => createPath([
  [x, y], [x, y + 60], [x + side * 48, y + 60], [x + side * 48, y + 116], [x - side * 20, y + 116], [x - side * 20, y + 156],
].map(inside), { corners: true });
