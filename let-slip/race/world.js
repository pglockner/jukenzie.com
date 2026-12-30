// The race: the rules, without a screen or a speaker. The chair rolls by itself; he
// leans a little, and jumps. s is how far one has come, y goes down as in the base.
// What happened is left in world.events.
//   input: { x: -1..1 (1: faster), jump: held? }
//   world.phase: "on", "won"
import { STEP } from "../shared/clock.js";
import { SEAT } from "../run/things.js";
import { floorAt, slopeAt } from "./course.js";
import { gather, headUnder, lineUp, placeOf, stepRivals } from "./rivals.js";

export const NAP = 0.9;
const TALL = 40, SOLE = 3, HALF = 11; // what of him can be hit, as in the base
const OFF = 0.7; // seconds after a bump in which nothing else bumps him
const HEELS = 80; // so near the vacuum comes to somebody who rolls
const PULL = 1250; // gravity, for the chair

//   from: which of its stops he starts at
export function newWorld(course, feel, paws, from = course.stops[0]) {
  const world = {
    course, feel, paws, t: 0, phase: "on", naps: 0, nap: 0, bumps: 0, jumps: 0, landed: 0, footed: 0, row: 0, events: [],
    dog: {}, chair: {}, vacuum: {}, stop: from, passed: new Set(),
    emit(type, s, y, more) { this.events.push({ type, s, y, more }); },
  };
  seat(world, world.stop);
  world.rivals = lineUp(course, from);
  return world;
}

// Him on the chair, both at rest.
function seat(world, s) {
  const y = floorAt(world.course, s);
  world.chair = { s, y, v: 120, vy: 0, ps: s, py: y, turn: world.chair.turn || 0, air: false };
  world.dog = { s, y: y - SEAT, v: 120, vy: 0, ps: s, py: y - SEAT, on: true, foot: false, held: true, early: 0, late: 0, off: 0, face: 1 };
  // After every nap it is further behind, so that nobody gets stuck.
  const behind = world.feel.lag * (1 + world.naps * 0.5);
  world.vacuum = { s: s - behind, ps: s - behind, lag: behind };
}

export function step(world, input) {
  if (world.phase !== "on") return;
  if (world.nap > 0) {
    world.nap -= STEP;
    if (world.nap <= 0) { world.nap = 0; seat(world, world.stop); gather(world); world.emit("wake", world.dog.s, world.dog.y); }
    return;
  }
  world.t += STEP;
  const { dog, chair } = world;
  dog.ps = dog.s; dog.py = dog.y; chair.ps = chair.s; chair.py = chair.y;
  dog.off = Math.max(0, dog.off - STEP);
  rolls(world, input);
  jumps(world, input);
  if (!dog.on) { if (dog.foot) runs(world, input); else flies(world, input); }
  if (dog.on) Object.assign(dog, { s: chair.s, y: chair.y - SEAT, v: chair.v, vy: chair.vy });
  bumps(world);
  chased(world);
  stepRivals(world);
  for (const s of world.course.stops) if (s <= dog.s && s > world.stop) world.stop = s;
  // Over the line in the air: a jump that is never landed isn't counted.
  if (dog.s >= world.course.long && dog.from) world.jumps--;
  if (dog.s >= world.course.long) { world.phase = "won"; world.place = placeOf(world); world.emit("won", dog.s, dog.y); }
}

const ease = (rate) => 1 - Math.exp(-rate * STEP);

function rolls({ course, feel, dog, chair, emit, ...world }, input) {
  const slope = slopeAt(course, chair.s), gap = dog.s - chair.s;
  let pace = feel.cruise + slope * feel.steep + (dog.on ? input.x * feel.lean : 0), rate = feel.settle;
  // Empty, and he is on foot: it waits for him, or comes after him.
  if (dog.foot) { pace = Math.max(40, dog.v + (gap < 0 ? -feel.waits : feel.waits)); rate = 5; }
  chair.v += (pace - chair.v) * ease(rate);
  if (!dog.on && !dog.foot) chair.v += Math.max(-160, Math.min(160, gap)) * feel.keeps * STEP;
  chair.s += chair.v * STEP;
  chair.turn += chair.v * STEP / 34;
  // Over the floor, or for a moment above it.
  const floor = floorAt(course, chair.s);
  chair.vy += PULL * STEP;
  chair.y += chair.vy * STEP;
  if (chair.y >= floor - (chair.air ? 0 : 1.5)) {
    if (chair.air && chair.vy > 160) world.events.push({ type: "drops", s: chair.s, y: floor, more: chair.vy });
    chair.y = floor;
    chair.vy = slopeAt(course, chair.s) * chair.v;
    chair.air = false;
  } else if (!chair.air && floor - chair.y > 4) { chair.air = true; world.events.push({ type: "flies", s: chair.s, y: chair.y }); }
  for (const t of course.things) if (t.kind === "curb" && chair.ps < t.s && chair.s >= t.s && !chair.air) {
    chair.vy -= 250;
    chair.air = true;
    world.events.push({ type: "curb", s: t.s, y: chair.y, more: chair.v });
  }
}

function jumps(world, input) {
  const { dog, chair, paws } = world, pressed = input.jump && !dog.held;
  dog.held = input.jump;
  dog.early = pressed ? paws.early : Math.max(0, dog.early - STEP);
  dog.late = dog.on || dog.foot ? paws.late : Math.max(0, dog.late - STEP);
  if (!(dog.early > 0 && dog.late > 0)) return;
  dog.vy = (dog.on ? chair.vy : slopeAt(world.course, dog.s) * dog.v) - (paws.jumpSpeed + Math.abs(dog.v) * paws.runLift);
  dog.base = dog.vy;
  if (dog.on) world.jumps++;
  Object.assign(dog, { from: dog.on, on: false, foot: false, up: true, early: 0, late: 0 });
  world.emit("jump", dog.s, dog.y);
}

function flies(world, input) {
  const { dog, chair, feel, paws, course } = world, floor = floorAt(course, dog.s);
  // As in the base, but over a floor that falls away: what counts is how fast he
  // comes up or down next to the chair.
  const down = slopeAt(course, dog.s) * dog.v, up = dog.vy - down;
  let g = up < 0 ? paws.gravityUp : paws.gravityDown;
  if (up < 0 && dog.up && !input.jump) g = paws.gravityCut;
  else if (input.jump && Math.abs(up) < paws.hangSpeed) g *= paws.hangGravity;
  dog.vy = Math.min(dog.vy + g * STEP, down + paws.maxFall);
  if (up >= 0) dog.up = false;
  dog.v += input.x * feel.air * STEP;
  const gap = chair.s - dog.s, top = chair.y - SEAT;
  if (up > 0 && Math.abs(gap) < 110 && top - dog.y < 150) dog.s += gap * ease(feel.helps);
  dog.s += dog.v * STEP;
  dog.y += dog.vy * STEP;
  if (up > 0 && dog.y >= top && dog.py <= chair.py - SEAT + 6 && Math.abs(chair.s - dog.s) < feel.catches) return sits(world, Math.abs(chair.s - dog.s));
  // Off somebody's head he goes up again.
  const head = up > 0 && headUnder(world);
  if (head) {
    dog.vy = down - paws.bounce * 1.1;
    dog.up = true;
    head.v *= 0.7;
    head.shy = 2.6;
    world.emit("hops", dog.s, dog.y, head);
    return;
  }
  if (dog.y < floor) return;
  Object.assign(dog, { y: floor, foot: true, vy: 0 });
  world.row = 0;
  if (dog.from) world.footed++;
  dog.from = false;
  world.emit("foot", dog.s, floor);
}

function runs(world, input) {
  const { dog, chair, feel, course } = world;
  dog.v += (feel.foot + input.x * 40 - dog.v) * ease(5);
  dog.s += dog.v * STEP;
  dog.y = floorAt(course, dog.s);
  if (dog.off <= 0 && !chair.air && Math.abs(chair.s - dog.s) < 24) sits(world, 99);
}

// Back on the seat. off: how far from its middle
function sits(world, off) {
  const { dog, chair } = world;
  if (dog.from) { world.landed++; world.row++; }
  Object.assign(dog, { on: true, foot: false, from: false, y: chair.y - SEAT });
  world.emit(off < 40 ? "lands" : "sit", dog.s, dog.y, { good: off < 14, row: world.row });
}

function bumps(world) {
  const { dog, course } = world;
  if (dog.off > 0) return;
  for (const t of course.things) {
    if (t.kind === "curb" || world.passed.has(t) || Math.abs(t.s - dog.s) > t.half + HALF) continue;
    const floor = floorAt(course, t.s), high = floor - dog.y + SOLE, top = floor - dog.y + TALL;
    if (high > t.high || top < t.low) continue;
    world.passed.add(t);
    world.bumps++;
    world.row = 0;
    Object.assign(dog, { on: false, foot: false, from: false, up: false, off: OFF, v: dog.v * 0.45, vy: slopeAt(course, dog.s) * dog.v - 210 });
    world.emit("bump", dog.s, dog.y, t);
    return;
  }
}

// The vacuum rolls down as well, slower than a chair, but nothing stops it: who
// rolls keeps it away, and every bump lets it come nearer. At the heels of somebody
// who rolls it stays behind; on foot it gets him.
function chased(world) {
  const { dog, vacuum, feel, course } = world, gap = dog.s - vacuum.s;
  vacuum.ps = vacuum.s;
  const pace = (feel.cruise + slopeAt(course, vacuum.s) * feel.steep) * feel.follows;
  vacuum.s += Math.max(60, pace, dog.v + (gap - vacuum.lag) * 0.8) * STEP;
  if (!dog.foot) vacuum.s = Math.min(vacuum.s, Math.max(vacuum.ps, dog.s - HEELS));
  if (dog.foot && gap < 34) {
    world.nap = NAP;
    world.naps++;
    world.row = 0;
    world.passed.clear();
    world.emit("hit", dog.s, dog.y, { by: "vacuum" });
  }
}
