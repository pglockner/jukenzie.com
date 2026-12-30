// The walk: the rules, without a screen or a speaker. Nothing can hurt, nothing
// runs out, and whatever one does or doesn't do, they get there.
// step(world, input) moves everything on by STEP. What happened is left in
// world.events.
//   input: { x: -1..1, sniff: held? }
//   world.phase, in this order: "alone" (nothing happens), "comes" (the lawn),
//   "walk", "looks" (at the front yard), "fits" (the lawn lies down), "lies"
//   (he does), "sleeps", for good
import { STEP } from "../shared/clock.js";
import { BEDDED, GAP, placeAt, STOPS } from "./way.js";
export { STEP };

// Seconds that each phase lasts, where it isn't up to him.
export const LASTS = { alone: 5.5, comes: 6.2, looks: 4.2, fits: 8, lies: 3.4 };
export const PIECE = 118; // half of the piece of street he starts on
export const HEEL = 112; // how far behind him it walks
const BEDSIDE = placeAt(BEDDED)[0], EDGE = placeAt(GAP[0])[0];
const PAW = 37; // he plays the next note every so many units
const ORDER = ["alone", "comes", "walk", "looks", "fits", "lies", "sleeps"];

export function newWorld(feel) {
  const world = {
    feel, t: 0, phase: "alone", since: 0, far: 0, walked: 0, note: 0, idle: 0, sniff: 0, sniffed: 0,
    dog: { x: 0, px: 0, vx: 0, vy: 0, face: 1, grounded: true },
    // x: the part that stands upright; gone: how far its feet have gone; tail: its
    // other end, once that can be seen
    lawn: { x: -1100, px: -1100, gone: 0, leash: 0, turns: 0, down: 0, tail: null },
    events: [],
    emit(type, more) { world.events.push({ type, more }); },
  };
  return world;
}

const toward = (v, to, by) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

export function step(world, input) {
  const { dog, lawn, feel } = world;
  world.t += STEP;
  world.since += STEP;
  dog.px = dog.x;
  lawn.px = lawn.x;
  PHASES[world.phase](world, input);
  dog.x += dog.vx * STEP;
  if (Math.abs(dog.vx) > 6) dog.face = Math.sign(dog.vx);
  world.sniffed = toward(world.sniffed, world.sniff, STEP * 4);
  lawn.gone += Math.abs(lawn.x - lawn.px);

  // The tune is in his steps: it stops when he does, and goes back when he does.
  const was = Math.floor(world.walked / PAW);
  world.walked += dog.x - dog.px;
  const is = Math.floor(world.walked / PAW);
  if (is !== was && world.phase === "walk") world.emit("step", world.note += is > was ? 1 : -1);
  if (world.phase !== "sleeps" && LASTS[world.phase] && world.since >= LASTS[world.phase]) on(world);
}

function on(world) {
  world.phase = ORDER[ORDER.indexOf(world.phase) + 1];
  world.since = 0;
  world.emit(world.phase);
}

const PHASES = {
  // He may look around, but there isn't much street.
  alone({ dog, feel }, input) {
    const want = Math.abs(dog.x + input.x * 10) > PIECE - 30 ? 0 : input.x * feel.trot * 0.7;
    dog.vx = toward(dog.vx, want, feel.haste * 2 * STEP);
  },
  // It takes its time, and stops when he has seen it.
  comes(world) {
    const { dog, lawn, feel, since } = world, k = Math.min(1, since / 4.4);
    dog.vx = toward(dog.vx, 0, feel.haste * 2 * STEP);
    if (since > 1) dog.face = since < 5.4 ? -1 : 1;
    lawn.x = -1100 + (dog.x - HEEL + 1100) * (1 - (1 - k) ** 2);
    lawn.leash = Math.max(0, Math.min(1, (since - 4.7) / 0.9));
  },
  walk(world, input) {
    const { dog, lawn, feel } = world;
    world.sniff = input.sniff ? 1 : 0;
    world.idle = input.x || input.sniff ? 0 : world.idle + STEP;
    let want = world.sniff ? 0 : input.x > 0 ? feel.trot + (feel.hurry - feel.trot) * input.x : input.x < 0 ? input.x * feel.back : world.idle > feel.sets || dog.vx > feel.trot * 0.6 ? feel.trot : 0;
    world.far = Math.max(world.far, dog.x);
    if (want < 0 && dog.x < Math.max(world.far - feel.leash, 0)) want = 0;
    dog.vx = toward(dog.vx, want, feel.haste * STEP);
    // It goes where he goes, a step late, and never treads on him.
    lawn.x += (dog.x - HEEL - lawn.x) * (1 - Math.exp(-5 * STEP));
    if (dog.x >= STOPS) { world.sniff = 0; on(world); }
  },
  // A hole in the front yard, just its size. Nobody says anything.
  looks({ dog, lawn, feel }) {
    dog.vx = toward(dog.vx, 0, feel.haste * 2 * STEP);
    lawn.x += (dog.x - HEEL - lawn.x) * (1 - Math.exp(-5 * STEP));
  },
  // It lets go of the leash, steps over, turns three times, and lies down.
  fits(world) {
    const { dog, lawn, since } = world, over = Math.min(1, since / 1.8), start = STOPS - HEEL, was = Math.floor(lawn.turns);
    dog.vx = 0;
    dog.face = 1;
    lawn.leash = Math.max(0, 1 - since * 2);
    lawn.x = start + (BEDSIDE - start) * over * over * (3 - 2 * over);
    lawn.turns = Math.max(0, Math.min(3, (since - 1.8) / 1.35));
    if (Math.floor(lawn.turns) > was) world.emit("turn", Math.floor(lawn.turns));
    // As it turns, all of it comes in, until there is no more.
    const all = Math.max(0, Math.min(1, (since - 2) / 4));
    lawn.tail = STOPS - 1500 + (EDGE - STOPS + 1500) * all;
    lawn.gone += all > 0 && all < 1 ? 380 * STEP : 0;
    lawn.down = Math.max(0, Math.min(1, (since - 6.2) / 1.4));
  },
  lies(world) {
    const { dog, lawn, since, feel } = world;
    lawn.down = 1;
    const left = BEDSIDE - dog.x;
    dog.vx = since < 0.5 || left < 2 ? 0 : Math.min(feel.trot * 0.8, left * 4);
  },
  sleeps({ dog }) { dog.vx = 0; },
};
