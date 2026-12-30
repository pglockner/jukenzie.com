// Stars going by, and the base from outside. Both belong to more than one stage.
import { INK } from "./colors.js";
import { write } from "./font.js";
import { scatter } from "./scatter.js";
import { ring } from "./words.js";

const wrap = (v, n) => ((v % n) + n) % n;

// In CSS pixels. gone: how far they have moved, in pixels of the nearest star;
// streak: how long a star is drawn. They move left (side) or down.
export function drawStars(pen, { gone, streak = 0, side = false, many = 150 }) {
  const w = pen.width + 200, h = pen.height + 200;
  const n = Math.round(many * Math.min(1, pen.width * pen.height / 700000 + 0.3));
  for (let i = 0; i < n; i++) {
    const near = 0.12 + scatter(i + 77) ** 2 * 0.88, far = gone * near, tail = streak * near;
    const x = wrap(scatter(i) * w - (side ? far : 0), w) - 100, y = wrap(scatter(i + 999) * h + (side ? 0 : far), h) - 100;
    const ink = i % 9 ? INK.ice : INK.gold;
    pen.line(x, y, side ? x + tail : x, side ? y : y - tail, ink, 0.5 + near * 0.9, 0.3 + near * 0.55);
  }
}

// The base: a rock with a few buildings on it, and a sign for one visitor.
// x, y is its middle; it is about 200 wide at size 1.
export function drawBase(pen, x, y, size, time) {
  pen.at(x, y, { size }, () => {
    const rock = [-92, -6, -70, -14, -20, -10, 34, -15, 88, -8, 98, 8, 74, 30, 40, 38, 18, 62, -8, 54, -30, 70, -54, 40, -86, 24];
    pen.patch(rock);
    pen.path(rock, INK.rock, 1.4, 1, true);
    pen.path([-70, 8, -44, 16, -30, 40], INK.rock, 1, 0.4);
    pen.path([10, 8, 30, 20, 26, 44], INK.rock, 1, 0.4);
    ring(pen, 58, 12, 7, INK.rock, 0.45, 1, 10);
    ring(pen, -8, 24, 5, INK.rock, 0.45, 1, 9);
    // The hall with the dome, a tower, and the reactor's chimney.
    const dome = [];
    for (let i = 0; i <= 12; i++) dome.push(-34 + Math.cos(Math.PI * (1 + i / 12)) * 24, -13 + Math.sin(Math.PI * (1 + i / 12)) * 24);
    pen.patch(dome);
    pen.path(dome, INK.blue, 1.4, 1);
    pen.path([-46, -13, -43, -30, -34, -37], INK.blue, 1, 0.5);
    pen.path([-22, -13, -25, -30, -34, -37], INK.blue, 1, 0.5);
    pen.path([2, -12, 5, -58, 19, -58, 22, -13], INK.violet, 1.4, 1);
    for (const k of [-50, -38, -26]) pen.line(8, k, 16, k, INK.gold, 1.6, 0.9);
    pen.path([-2, -58, 26, -58, 21, -66, 3, -66, -2, -58], INK.violet, 1.3, 1);
    pen.line(12, -66, 12, -80, INK.violet, 1.2, 0.9);
    pen.line(12, -80, 12, -80, INK.white, 2.6, 0.45 + 0.4 * Math.sin(time * 1.6));
    pen.path([40, -14, 43, -38, 55, -38, 58, -11], INK.purple, 1.3, 1);
    pen.line(41, -26, 57, -26, INK.purple, 1, 0.6);
    // The hydrant, and what is written next to it.
    pen.path([72, -10, 72, -20, 75, -25, 78, -20, 78, -9], INK.gold, 1.3, 1);
    pen.line(70, -20, 80, -20, INK.gold, 1.2, 1);
    pen.line(-78, -12, -78, -30, INK.white, 1.2, 0.9);
    const board = [-119, -51, -37, -51, -37, -29, -119, -29];
    pen.patch(board);
    pen.path(board, INK.white, 1.2, 1, true);
    write(pen, "NO DOGS", -78, -40, 11, INK.white, { width: 1 });
  });
}
