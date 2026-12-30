// The bed as it turns, in wires: seen from the front and a little from above.
// At 0 degrees it is the bed of every other stage.
import { INK } from "../shared/colors.js";
import { createDogArt, drawAsleep } from "../shared/dogart.js";
import { DEPTH, LENGTH, oblong, SLANT } from "../lawn/ground.js";

const RIM = 13, BACK = 13; // how high the side is, and how much higher at the back
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
export const ROOM = 0.66; // the dog in it, next to the one on the base

export function createTurningBed() {
  const dog = createDogArt();
  let squash = 0;
  return {
    thump() { squash = 1; },
    update(dt, { turning, look = 0 }) {
      squash *= 1 - ease(5, dt);
      // Around and around, in very small steps.
      dog.update({ x: 0, y: 0, vx: turning ? 95 : 0, vy: 0, face: 1, grounded: true }, dt);
      dog.look = look;
    },
    // angle: in radians. curled: 0..1, on its way to being a doughnut.
    draw(pen, x, y, angle, time, { burn = 0.5, curled = 0, sad = 0 } = {}) {
      const low = 1 - 0.25 * squash, foot = oblong(angle), n = foot.length;
      const rim = foot.map(([a, b], i) => {
        // The back is higher, wherever it is just now.
        const t = (i / n) * Math.PI * 2, back = Math.max(0, -Math.sin(t)) ** 0.7;
        return [a * (1.04 + squash * 0.06), b - (RIM + back * BACK) * low];
      });
      const wall = (i) => {
        const j = (i + 1) % n, q = [...foot[i].slice(0, 2), ...foot[j].slice(0, 2), ...rim[j], ...rim[i]];
        pen.patch(q);
        pen.line(...foot[i].slice(0, 2), ...foot[j].slice(0, 2), INK.blue, 1.4, 1);
        pen.line(...rim[i], ...rim[j], INK.blue, 1.7, 1);
        if (i % 3 === 0) pen.line(...foot[i].slice(0, 2), ...rim[i], INK.blue, 1, 0.5);
      };
      const pods = [-1, 1].map((s) => {
        const px = s * (LENGTH + 9), at = [px * Math.cos(angle), px * Math.sin(angle)];
        return { depth: at[1], draw() {
          pen.at(at[0], at[1] * SLANT - 4, {}, () => {
            const pod = [-6, -10, 6, -10, 7, 0, 4, 7, -4, 7, -7, 0];
            pen.patch(pod);
            pen.path(pod, INK.ice, 1.4, 1, true);
            if (burn > 0.02) { const f = (9 + Math.sin(time * 31 + s) * 3) * burn; pen.path([-4, 8, 0, 8 + f * 1.6, 4, 8], INK.pot, 1.5, 1); }
          });
        } };
      });
      pen.at(x, y, {}, () => {
        for (const p of pods) if (p.depth < 0) p.draw();
        // The far side, the dog, the near side.
        const far = [], near = [];
        for (let i = 0; i < n; i++) ((foot[i][2] + foot[(i + 1) % n][2]) < 0 ? far : near).push(i);
        far.forEach(wall);
        if (curled < 0.5) {
          dog.turn = Math.cos(angle);
          if (Math.abs(dog.turn) < 0.36) dog.turn = 0.36 * (Math.sign(dog.turn) || 1);
          pen.at(0, -4 + sad * 3, { size: ROOM * (1 - curled * 0.3) }, () => dog.draw(pen, 0, 0));
        } else pen.at(0, -3, { size: ROOM * (0.8 + curled * 0.2) }, () => drawAsleep(pen, 0, 0, time));
        near.forEach(wall);
        for (const p of pods) if (p.depth >= 0) p.draw();
      });
    },
  };
}

// The bed's outline on the ground: this has to lie on the one on the pad.
export function drawFootprint(pen, x, y, angle, near) {
  const p = oblong(angle, { more: 5 }), ink = near > 1 ? INK.white : near > 0 ? INK.gold : INK.helmet;
  pen.at(x, y, {}, () => {
    pen.path(p.flatMap(([a, b]) => [a, b]), ink, near > 0 ? 2.4 : 1.6, near > 0 ? 1 : 0.85, true);
    // Its front, so that one sees which way round it is.
    const c = Math.cos(angle), s = Math.sin(angle), at = (u, v) => [u * c - v * s, (u * s + v * c) * SLANT];
    pen.path([...at(-7, DEPTH + 6), ...at(0, DEPTH + 13), ...at(7, DEPTH + 6)], ink, 1.8, 1);
  });
}
