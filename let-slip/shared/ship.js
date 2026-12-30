import { INK } from "./colors.js";
import { drawAsleep } from "./dogart.js";

// The ship: a dog bed with boosters. lift: how far it has flown.
export function drawShip(pen, world, time, { lift = 0, burn = 0, asleep = false, front = false } = {}) {
  const { x, y } = world.ship, top = y - lift - 6;
  pen.at(x, top, {}, () => {
    if (!front) {
      // High back rim, quilted, and the boosters.
      const back = [-52, -12, -56, -26, -48, -33, -30, -28, 0, -26, 30, -28, 48, -33, 56, -26, 52, -12];
      pen.path(back, INK.blue, 1.5, 1);
      for (const s of [-1, 1]) {
        const pod = [s * 50, -22, s * 66, -20, s * 70, -8, s * 66, 4, s * 54, 4, s * 50, -8];
        pen.patch(pod);
        pen.path(pod, INK.ice, 1.4, 1, true);
        pen.path([s * 54, 4, s * 51, 10, s * 69, 10, s * 66, 4], INK.ice, 1.3, 1);
        if (burn) {
          const f = 16 + Math.sin(time * 31 + s) * 6;
          pen.path([s * 53, 10, s * 60, 10 + f * burn, s * 67, 10], INK.pot, 1.6, 1);
          pen.path([s * 56, 10, s * 60, 10 + f * 0.55 * burn, s * 64, 10], INK.white, 1.3, 1);
        }
      }
      return;
    }
    if (asleep) drawAsleep(pen, 0, -9, time);
    const rim = [-52, -12, -40, -17, -20, -14, 0, -13, 20, -14, 40, -17, 52, -12, 54, 0, 44, 6, -44, 6, -54, 0];
    pen.patch(rim);
    pen.path(rim, INK.blue, 1.6, 1, true);
    for (const k of [-34, -17, 0, 17, 34]) pen.path([k, -13, k + 2, -4, k, 4], INK.blue, 1, 0.55);
  });
}
