// Shoes, seen from the side, toes to the right. No two in a row are alike.
import { INK } from "./colors.js";

const SHOES = [
  // a boot
  { up: [-8, 0, -9, -20, 3, -20, 3, -10, 13, -7, 14, 0], more: [[-9, -15, 3, -15]] },
  // a sneaker
  { up: [-10, 0, -11, -10, -4, -9, 1, -11, 8, -5, 14, -4, 14, 0], more: [[-10, -2.5, 14, -2.5], [0, -10, 3, -7], [3, -8.5, 6, -5.5]] },
  // one for dancing
  { up: [-9, 0, -8, -9, -11, -12, -3, -8, 4, -3, 14, -3, 15, 0, 4, 0, -5, -5, -7, 0], more: [] },
  // a slipper
  { up: [-11, 0, -11, -3, -2, -3, 1, -10, 9, -9, 14, -4, 14, 0], more: [[-1, -5, 5, -4]] },
  // for the rain
  { up: [-8, 0, -8, -24, 4, -24, 3, -9, 12, -8, 15, -3, 15, 0], more: [[-8, -20, 4, -20], [-8, -3, 15, -3]] },
  // for the office
  { up: [-10, 0, -10, -9, -2, -8, 6, -6, 14, -4, 15, -1, -4, -1, -4, 1, -10, 1], more: [[-2, -8, 1, -4, 6, -6]] },
  // for the beach
  { up: [-11, 0, -11, -2, 13, -2, 13, 0], more: [[0, -2, 4, -8, 9, -2]] },
  // for the pool
  { up: [-8, 0, -7, -8, 1, -8, 10, -4, 25, -1, 25, 1, 0, 1], more: [[4, -5, 22, 0], [2, -3, 14, 0]] },
];
const COLORS = ["pot", "ice", "tongue", "vacuum", "gold", "teal", "helmet", "robot"];

//   x, y: the middle of its sole; kind: any whole number
export function drawShoe(pen, x, y, kind, ink = INK[COLORS[(kind * 5 + 3) % COLORS.length]], { size = 1, turn = 0, light = 1 } = {}) {
  const { up, more } = SHOES[kind % SHOES.length];
  pen.at(x, y, { size, turn }, () => {
    pen.patch(up);
    pen.path(up, ink, 1.3, light, true);
    for (const line of more) pen.path(line, ink, 1, light * 0.7);
  });
}
