// How everybody gets into the hose: the base has blown up, the ground gives way, and
// all of them fall. No rule of the race is in here: at its end they are where the race
// begins, at the speed it begins with. Nothing can hurt, and nothing has to be pressed.
//   newFall(world, { dog: { s, y, v, vy }, bed: { s, y }, door: { s, y } }, calm)
//     where they are when it bursts, in the race's own places; world: from newWorld()
// stepFall() moves on the world's dog, chair, rivals and vacuum, and the fall's bed and
// lumps. What happened is left in world.events: "thuds" (somebody landed), "plays" (the piano, on
// its way past), and at the end "falls in".
import { STEP } from "../shared/clock.js";
import { scatter } from "../shared/scatter.js";
import { floorAt } from "./course.js";

export const DEEP = 760, WAY = 320; // how far down the hose is, and how far he flies along meanwhile
const PULL = 750, SLIDES = 430; // the cushion's speed once it is down
const LUMPS = 11, HOLE = [-500, 300];
// Seconds until the ground breaks so far from the door. In a short fall it has to hurry.
export const breaksAfter = (far, calm) => Math.max(0, far) / (calm ? 1900 : 650);

// The town was in there, too. It comes past him and falls on, to wherever it is moving
// next. from, v: seen from him, for all of them fall alike; turns: a second.
const TOWN = [
  { what: "house", kind: 1, at: 0.06, from: [-440, -140], v: [450, 30], turns: 1.1 },
  { what: "lamp", at: 0.22, from: [-430, 190], v: [430, -190], turns: 2.6 },
  { what: "piano", at: 0.36, from: [-470, 70], v: [500, -40], turns: 1.7 },
  { what: "faithful", at: 0.55, from: [-430, -10], v: [610, -110], turns: -1.4 },
  { what: "house", kind: 4, at: 0.7, from: [-460, 150], v: [590, -90], turns: -1.3 },
];
const TUNE = [0.55, 0.72, 0.89, 1.06, 1.23, 1.4]; // when a key of the piano is heard

export function newFall(world, from, calm) {
  const long = calm ? 1.25 : 2.2, { course } = world, start = world.dog;
  const fall = { t: 0, long, calm, hole: HOLE, lean: 0, bodies: [], lumps: [], town: [], played: 0, from: from.dog, down: start.y - from.dog.y, bed: { s: from.bed.s, y: from.bed.y, turn: 0, down: false } };
  // One body on its way: s and y, from one place at one time to another at another.
  const throws = (what, a, b, at, till, { tilt = 0, turns = 0, v0 = null, v1 = 120 } = {}) => fall.bodies.push({ what, a, b, at, till, tilt: calm ? 0 : tilt, turns: calm ? 0 : turns, v0: v0 ?? (b.s - a.s) / (till - at), v1 });
  throws(start, from.dog, { s: start.s, y: start.y }, 0, long, { v0: from.dog.v });
  const on = (s) => ({ s, y: floorAt(course, s) }), soon = long - 0.4;
  const breaks = (s) => breaksAfter(s - from.door.s, calm);
  throws(fall.bed, from.bed, on(400), breaks(from.bed.s - 50), soon, { tilt: 0.5, v1: SLIDES });
  // The others come out of the door, head over heels, and roll already when he comes down.
  const lands = (who, at, before, turns) => throws(who, { s: from.door.s - 20, y: from.door.y - at * 90 }, on(who.s - 120 * before), at, long - before, { turns });
  lands(world.chair, 0.05, 0.3, -1);
  world.rivals.forEach((r, i) => lands(r, 0.5 - i * 0.18, 0.1 + i * 0.07, [1, -2, 1][i]));
  throws(world.vacuum, { s: from.door.s - 60, y: from.door.y + 40 }, on(world.vacuum.s - 6), 0.2, long - 0.05, { turns: 1 });
  // Pieces of the ground, loose one after the other from the door outward. Each is gone as
  // soon as it is down: nothing to jump over.
  for (let i = 0; i < (calm ? 3 : LUMPS); i++) {
    const s = from.door.s + 10 + (i + 0.2 + scatter(i) * 0.6) * 470 / (calm ? 3 : LUMPS), lump = { s, y: 0, turn: 0, size: 13 + scatter(i + 40) * 17, seed: i, down: false };
    fall.lumps.push(lump);
    throws(lump, { s, y: from.bed.y + 14 + scatter(i + 7) * 60 }, on(s + 20 + scatter(i + 20) * 90), breaks(s), soon - 0.15 + scatter(i + 80) * 0.5, { tilt: 2 - scatter(i + 90) * 4 });
  }
  if (!calm) fall.town = TOWN.map((t) => ({ ...t, s: 0, y: 0, turn: 0, light: 0 }));
  Object.assign(start, { on: false, foot: false });
  place(world, fall);
  place(world, fall); // nobody has moved yet
  return fall;
}

// Where each of them is: y as things fall, s from the speed it has to the one it is to have.
function place(world, fall) {
  const { course } = world, all = fall.long, y = fall.from.y + (fall.down - PULL * all * all / 2) / all * fall.t + PULL * fall.t ** 2 / 2;
  for (const t of fall.town) {
    const since = fall.t - t.at;
    Object.assign(t, { s: fall.from.s + WAY / all * fall.t + t.from[0] + t.v[0] * since, y: y + t.from[1] + t.v[1] * since, turn: t.turns * since, light: since < 0 ? 0 : Math.max(0, Math.min(1, (all + 0.2 - fall.t) * 4)) });
  }
  for (const b of fall.bodies) {
    const { what, a, b: z, till } = b, all = till - b.at, k = Math.max(0, Math.min(1, (fall.t - b.at) / all)), t = k * all;
    what.ps = what.s; what.py = what.y;
    what.inside = fall.t < b.at; // not out of the door yet, or still part of the ground
    if (k < 1) {
      const pull = fall.calm ? 0 : PULL, up = (z.y - a.y) / all - pull * all / 2;
      what.s = a.s + (z.s - a.s) * k * k * (3 - 2 * k) + all * (b.v0 * k * (1 - k) ** 2 - b.v1 * k * k * (1 - k));
      what.y = fall.calm ? a.y + (z.y - a.y) * k * k * (3 - 2 * k) * 0.4 + (z.y - a.y) * k * k * 0.6 : a.y + up * t + pull * t * t / 2;
      what.vy = (what.y - what.py) / STEP;
      what.v = (what.s - what.ps) / STEP;
      what.tilt = b.tilt * (1 - k) * Math.min(1, k * 5) + b.turns * Math.PI * 2 * k * k * (3 - 2 * k);
    } else {
      const since = fall.t - till, bed = what === fall.bed;
      what.s = z.s + b.v1 * since + (bed ? 160 * since * since : 0);
      what.y = what === world.dog ? z.y : floorAt(course, what.s);
      what.tilt = 0;
      if (!b.down) { b.down = what.down = true; world.emit("thuds", what.s, what.y, what); }
    }
    // The race knows a rival or the vacuum by where it is along the floor.
    what.high = floorAt(course, what.s) - what.y;
  }
}

export function stepFall(world, fall, input) {
  fall.t += STEP;
  const { dog, chair } = world, falling = fall.t < fall.long;
  if (!falling) {
    // Only the cushion is still on its way.
    fall.bodies = fall.bodies.filter((b) => b.what === fall.bed);
    if (!fall.over) { fall.over = true; world.emit("falls in", dog.s, dog.y); }
    return place(world, fall);
  }
  place(world, fall);
  while (fall.town.length && fall.t >= TUNE[fall.played]) world.emit("plays", dog.s, dog.y, fall.played++);
  // He may paddle. It comes to nothing: he lands on the chair.
  fall.lean += (input.x * 46 - fall.lean) * (1 - Math.exp(-5 * STEP));
  const left = Math.min(1, (fall.long - fall.t) * 3);
  dog.s += fall.lean * left * left * (3 - 2 * left);
  chair.air = chair.high > 1;
}
