// The bed from the front, Jukenzie in it, and the vet's cone.
import { INK } from "./colors.js";
import { createDogArt } from "./dogart.js";
import { drawShip } from "./ship.js";

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const BED_SIZE = 0.66; // next to the one on the base

// y: where the bed is unless told otherwise. gaze: where Jukenzie looks, -1
// (up) to 1 (down).
export function createBedArt({ y: home = 0, gaze = -1 } = {}) {
  const art = createDogArt();
  let lean = 0, bark = 0, face = 1, cone = 0;
  return {
    bark() { bark = 0.16; },
    update(dt, { v, up }) {
      lean += (v / 370 * 0.16 - lean) * ease(9, dt);
      if (Math.abs(v) > 60) face = Math.sign(v);
      bark = Math.max(0, bark - dt);
      cone += ((up ? 1 : 0) - cone) * ease(20, dt);
      art.update({ x: 0, y: 0, vx: 90 * face, vy: 0, face, grounded: true }, dt);
      art.name = "stand";
      art.stare = 0;
      art.look = 0.2 * gaze - bark * 2;
      art.pose = { sink: -3 - bark * 14, pitch: gaze < 0 ? -0.42 : -0.12, paws: [17, -8, 21, -9, -15, 0, -10, 0], tail: -0.9, head: gaze < 0 ? -0.18 : 0.22 };
    },
    draw(pen, x, time, { burn = 0.45, light = 1, y = home, size = BED_SIZE } = {}) {
      pen.faint(light, () => pen.at(x, y, { size, turn: lean }, () => {
        const ship = { ship: { x: 0, y: 0 } };
        drawShip(pen, ship, time, { burn });
        if (cone > 0.02) wear(pen, cone, false);
        art.draw(pen, 0, -8);
        if (cone > 0.02) wear(pen, cone, true);
        drawShip(pen, ship, time, { front: true });
      }));
    },
  };
}

// The vet's cone. It opens upward, and it is exactly as dignified as it looks.
function wear(pen, k, front) {
  const y = -26, high = 46 * k, r = 13 + 34 * k, oval = (from, to) => {
    const p = [];
    for (let i = 0; i <= 14; i++) { const t = (from + (to - from) * i / 14) * Math.PI; p.push(Math.cos(t) * r, y - high + Math.sin(t) * r * 0.24); }
    return p;
  };
  if (!front) return pen.path(oval(1, 2), INK.helmet, 1.6, 0.9);
  pen.path(oval(0, 1), INK.helmet, 2, 1);
  for (const s of [-1, 1]) pen.line(s * 12, y, s * r, y - high, INK.helmet, 2, 1);
  for (const s of [-0.5, 0, 0.5]) pen.line(s * 12, y + 3, s * r, y - high + r * 0.21, INK.helmet, 1, 0.35);
  pen.path([-12, y, -6, y + 4, 6, y + 4, 12, y], INK.helmet, 1.6, 1);
}
