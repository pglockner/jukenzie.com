// What the flight looks like: the bed from the side with Jukenzie in it, what
// goes by on the way, and the small game's field. Changes nothing in the rules.
import { INK } from "../shared/colors.js";
import { createDogArt, GLASS, headIn } from "../shared/dogart.js";
import { textWidth, write } from "../shared/font.js";
import { scatter } from "../shared/scatter.js";
import { dark, ring } from "../shared/words.js";
import { BALL, HEAD, LETTER, STICK_Y } from "./world.js";

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

// The bed, flying to the right. x, y: the middle of its bottom. The dog leans
// out over the front with its nose in the wind.
export function createBed() {
  const art = createDogArt();
  let lean = 0, burn = 0.5, head = 0;
  return {
    update(dt, { speed, steer, look }) {
      lean += (steer * 0.1 + (speed - 1) * 0.02 - lean) * ease(5, dt);
      burn += (Math.min(1, 0.32 + (speed - 1) * 0.15) - burn) * ease(6, dt);
      head += ((look ?? 0) - head) * ease(4, dt);
      // To the drawing this is a dog going at full tilt; the legs know better.
      art.update({ x: 0, y: 0, vx: 200 + Math.min(500, speed * 60), vy: 0, face: 1, grounded: true }, dt);
      const flap = Math.sin(art.age * 23) * (0.12 + speed * 0.03);
      art.name = "stand"; // the tail wags like that of a dog at rest
      art.ears = 1 + flap;
      art.stare = 0;
      art.look = -0.12 + head + flap * 0.12;
      art.tongue = [-0.75, 0.75 + flap * 2.6];
      art.pose = { sink: -2 + Math.sin(art.age * 2.1), pitch: -0.3, paws: [30, -17, 36, -18, -20, 0, -15, 0], tail: -0.5, head: 0.08 };
    },
    draw(pen, x, y, time, size = 1) {
      pen.at(x, y, { size, turn: lean }, () => {
        const back = [-60, -10, -66, -30, -56, -39, -46, -34, -40, -14];
        pen.path([-40, -16, -10, -14, 30, -17], INK.blue, 1.2, 0.5); // the far rim
        pen.patch(back);
        pen.path(back, INK.blue, 1.5, 1);
        pen.line(-55, -36, -51, -16, INK.blue, 1, 0.5);
        booster(pen, -40, 7, 0.55, burn, time + 3);
        art.draw(pen, 9, -6);
        const rim = [-62, -12, -46, -17, -22, -14, 2, -13, 26, -16, 44, -23, 56, -22, 60, -12, 54, 2, 40, 9, -44, 9, -58, 2];
        pen.patch(rim);
        pen.path(rim, INK.blue, 1.6, 1, true);
        for (const k of [-42, -22, -2, 18, 36]) pen.path([k, -13, k + 3, -3, k, 7], INK.blue, 1, 0.5);
        booster(pen, -30, 14, 1, burn, time);
        // Two paws over the edge.
        for (const k of [30, 24]) {
          const paw = [k - 3, -22, k + 3, -24, k + 7, -20, k + 6, -14, k, -14];
          pen.patch(paw);
          pen.path(paw, INK.dog, 1.2, 1, true);
        }
      });
    },
  };
}

function booster(pen, x, y, light, burn, time) {
  const pod = [x - 20, y - 6, x + 12, y - 7, x + 21, y, x + 12, y + 7, x - 20, y + 6];
  pen.patch(pod);
  pen.path(pod, INK.ice, 1.4, light, true);
  pen.path([x - 20, y - 5, x - 28, y - 9, x - 28, y + 9, x - 20, y + 5], INK.ice, 1.3, light);
  const f = 14 + burn * 46 + Math.sin(time * 31) * 4;
  pen.path([x - 28, y - 7, x - 28 - f, y, x - 28, y + 7], INK.pot, 1.6, light);
  pen.path([x - 28, y - 4, x - 28 - f * 0.55, y, x - 28, y + 4], INK.white, 1.3, light);
}

// What goes by, by when it is beside the bed (0..1 of the way), how high up,
// and how near. None of it is explained.
export const SIGHTS = [
  { at: 0.07, y: -0.62, near: 0.55, what: "mailbox" },
  { at: 0.2, y: 0.52, near: 0.8, what: "sign", text: "lawn.road" },
  { at: 0.32, y: -0.5, near: 0.3, what: "planet" },
  { at: 0.44, y: -0.75, near: 0.7, what: "cat" },
  { at: 0.56, y: 0.55, near: 0.8, what: "sign", text: ["LAST HYDRANT", "FOR 3 PARSECS"] },
  { at: 0.625, y: 0.5, near: 0.75, what: "hydrant" },
  { at: 0.76, y: -0.6, near: 0.6, what: "squirrel" },
  { at: 0.88, y: 0.5, near: 0.8, what: "sign", text: ["NO DOGS", "(YES, YOU)"] },
];

const LETTERS = 11.5;
// Written below something too small to be written on.
const label = (pen, y, text) => write(pen, text, 0, y, LETTERS + 2, INK.white, { width: 1.1 });
const SIGHT = {
  mailbox(pen) {
    pen.path([-18, 12, -18, -8, -14, -17, -6, -20, 16, -20, 22, -14, 22, 12], INK.helmet, 1.4, 1, true);
    pen.path([-18, -8, -6, -8, -6, 12], INK.helmet, 1.1, 0.8);
    pen.path([10, -20, 10, -34, 20, -34, 20, -28, 10, -28], INK.pot, 1.3, 1);
    pen.line(2, 12, 2, 30, INK.rock, 1.6, 1);
    label(pen, 42, "FULL");
  },
  sign(pen, s) {
    const w = Math.max(...s.text.map((t) => textWidth(t, LETTERS))) / 2 + 10;
    dark(pen, -w, -24, w * 2, 38); // the base can be behind it
    pen.path([-w, -24, w, -24, w, 14, -w, 14], INK.gold, 1.4, 0.95, true);
    s.text.forEach((t, i) => write(pen, t, 0, -14 + i * 18, LETTERS, INK.white, { width: 1.1 }));
    pen.line(-w * 0.5, 14, -w * 0.5, 44, INK.gold, 1.4, 0.7);
    pen.line(w * 0.5, 14, w * 0.5, 44, INK.gold, 1.4, 0.7);
  },
  planet(pen, s, time) {
    ring(pen, 0, 0, 58, INK.purple, 0.8, 1.4, 40);
    for (const [y, l] of [[-24, 0.4], [-4, 0.5], [20, 0.35]]) {
      const w = Math.sqrt(58 * 58 - y * y), pts = [];
      for (let i = 0; i <= 10; i++) pts.push(-w + i * w / 5, y + Math.sin(i * 1.3 + y) * 3);
      pen.path(pts, INK.purple, 1, l);
    }
    // Its ring is a frisbee. It has always been a frisbee.
    pen.at(0, 0, { turn: -0.32 }, () => {
      const oval = (rx, ry, from, to) => { const p = []; for (let i = 0; i <= 24; i++) { const a = from + (to - from) * i / 24; p.push(Math.cos(a) * rx, Math.sin(a) * ry); } return p; };
      pen.path(oval(104, 20, -0.35, Math.PI + 0.35), INK.tongue, 1.6, 0.9);
      pen.path(oval(90, 15, -0.2, Math.PI + 0.2), INK.tongue, 1, 0.6);
    });
  },
  // A cat, in a box, going the other way. Neither of them looks. Then one does.
  cat(pen, s, time) {
    pen.path([-12, -12, -14, -30, -8, -24, 2, -24, 8, -30, 6, -12], INK.gold, 1.4, 1);
    pen.path([-9, -19, -6, -18, -3, -19], INK.white, 1.2, 1);
    pen.path([14, -12, 20, -26, 15, -34 + Math.sin(time * 2) * 3], INK.gold, 1.4, 1);
    const box = [-26, -12, 26, -12, 22, 18, -22, 18];
    pen.patch(box);
    pen.path(box, INK.pot, 1.4, 1, true);
    pen.path([-26, -12, -36, -4], INK.pot, 1.2, 0.9);
    pen.path([26, -12, 36, -4], INK.pot, 1.2, 0.9);
    label(pen, 32, "NOT A SHIP");
  },
  hydrant(pen) {
    pen.path([-34, 24, -22, 12, 24, 12, 36, 26, 14, 42, -16, 40], INK.rock, 1.3, 0.9, true);
    pen.path([-10, 12, -10, -14, -7, -22, 0, -25, 7, -22, 10, -14, 10, 12], INK.gold, 1.5, 1);
    pen.line(-12, -14, 12, -14, INK.gold, 1.5, 1);
    ring(pen, 0, -4, 5, INK.gold, 1, 1.2, 8);
  },
  squirrel(pen, s, time) {
    ring(pen, 0, 26, 26, INK.rock, 0.9, 1.3, 20);
    ring(pen, 8, 20, 5, INK.rock, 0.5, 1, 9);
    pen.path([8, 1, 20, -6, 22, -22, 14, -30, 8, -24, 13, -16, 6, -6], INK.pot, 1.4, 1);
    pen.path([8, 0, -4, 0, -5, -10, 2, -16], INK.pot, 1.4, 1);
    ring(pen, -4, -17, 5.5, INK.pot, 1, 1.4, 9);
    pen.path([-6, -22, -5, -27, -2, -22], INK.pot, 1.2, 1);
    pen.path([-12, -8, -8, -11, -5, -8], INK.gold, 1.3, 1); // whatever that is, it's keeping it
    pen.line(-6, -18, -6, -18, INK.white, 1.8, 1);
  },
};
export const drawSight = (pen, s, x, y, size, time) => pen.at(x, y, { size, turn: s.what === "sign" ? 0 : Math.sin(time * 0.3 + s.at * 40) * 0.12 }, () => SIGHT[s.what](pen, s, time));

// ---- the small game, in the units of its field ----

export function drawLetter(pen, l) {
  const w = LETTER.w / 2 - 1.5, h = LETTER.h / 2 - 1.5, { x, y } = l;
  if (l.kind === "g") {
    // Wrapping paper has never fooled anyone.
    ring(pen, x, y, h, INK.vacuum, 1, 1.2, 12);
    pen.path([x - 4.5, y - 4.5, x - 1.5, y, x - 4.5, y + 4.5], INK.white, 0.9, 0.9);
    pen.path([x + 4.5, y - 4.5, x + 1.5, y, x + 4.5, y + 4.5], INK.white, 0.9, 0.9);
    pen.path([x - w, y - h, x + w, y - h, x + w, y + h, x - w, y + h], INK.tongue, 1.2, 1, true);
    pen.path([x - 5, y - h - 2, x, y - h, x + 5, y - h - 2], INK.tongue, 1.2, 1);
    return;
  }
  const ink = [INK.ice, INK.teal, INK.violet, INK.helmet][Math.round((y - LETTER.top) / LETTER.h - 0.5) % 4];
  pen.path([x - w, y - h, x + w, y - h, x + w, y + h, x - w, y + h], ink, 1.2, 1, true);
  pen.path([x - w, y - h, x, y + 1.5, x + w, y - h], ink, 1, 0.75);
}

export function drawBall(pen, x, y, turn) {
  ring(pen, x, y, BALL, INK.vacuum, 1, 1.5, 12);
  const c = Math.cos(turn) * BALL * 0.75, s = Math.sin(turn) * BALL * 0.75;
  pen.line(x - c, y - s, x + c, y + s, INK.white, 1, 0.8);
}

// The stick, and who holds it. Straight through the helmet.
export function drawStick(pen, x, half, face) {
  pen.at(x, STICK_Y - 1, { size: HEAD / GLASS, turn: face.tilt }, () => headIn(pen, face));
  const bark = [];
  for (let i = 0; i <= 8; i++) bark.push(x - half + i * half / 4, STICK_Y + 0.5 + (scatter(i + 3) - 0.5) * 1.6);
  const under = [];
  for (let i = 8; i >= 0; i--) under.push(x - half + i * half / 4, STICK_Y + 4.5 + (scatter(i + 30) - 0.5) * 1.4);
  pen.patch([x - half, STICK_Y, x + half, STICK_Y, x + half, STICK_Y + 5, x - half, STICK_Y + 5]);
  pen.path([...bark, ...under], INK.pot, 1.3, 1, true);
  pen.path([x + half * 0.55, STICK_Y - 1, x + half * 0.68, STICK_Y - 6], INK.pot, 1.2, 1); // a twig
  // Teeth over it, so one sees who has it.
  for (const k of [-4, 4]) pen.path([x + k - 1.8, STICK_Y - 0.5, x + k, STICK_Y + 3, x + k + 1.8, STICK_Y - 0.5], INK.white, 1.1, 1);
}

// The edge of an airmail envelope.
export function drawFrame(pen, l, t, r, b) {
  pen.patch([l, t, r, t, r, b, l, b]);
  pen.path([l, t, r, t, r, b, l, b], INK.ice, 1.1, 0.6, true);
  const o = 5, step = 12;
  const mark = (x1, y1, x2, y2, i) => pen.line(x1, y1, x2, y2, i % 2 ? INK.helmet : INK.tongue, 1.5, 0.75);
  let i = 0;
  for (let x = l; x + 6 < r; x += step) { mark(x, t - 1.5, x + 4, t - o, i); mark(x, b + o, x + 4, b + 1.5, i++); }
  for (let y = t; y + 6 < b; y += step) { mark(l - o, y + 4, l - 1.5, y, i); mark(r + 1.5, y + 4, r + o, y, i++); }
}
