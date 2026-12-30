// One run through one base: the rules, without a screen or a speaker.
// step(world, input) moves everything on by STEP. What happened is left in
// world.events for whoever draws and plays sounds.
//   input: { x: -1..1, jump: held?, down: held? }
//   world.phase: "in" (to the reactor), "out" (back to the ship), "won", "lost"
import { readMap, TILE } from "./map.js";
import { DOG, newDog, stepDog } from "./dog.js";
import { acting, blobBox, KINDS, stepBlobs } from "./things.js";

export const STEP = 1 / 120;
export const NAP = 0.9; // seconds from a hit to being up again
export const DOG_YEARS = 7;

// In a base where things act on each other, everybody waits until he is near:
// what they do to each other is there to be seen.
const NEAR = { x: 620, y: 230 };

// What can hurt is a little smaller than what one sees.
export const SOFT = { half: 11, top: 40, bottom: 3 };

export function newWorld(base, feel) {
  const map = readMap(base);
  const world = {
    base, map, feel, t: 0, phase: "in", left: base.countdown,
    things: map.things, rides: [], blobs: [], events: [], soft: SOFT,
    spent: 0, naps: 0, found: [], nap: 0, hitBy: null,
    emit(type, x, y, more) { world.events.push({ type, x, y, more }); },
  };
  for (const t of world.things) KINDS[t.kind]?.make(t, map);
  // ice: [first column, last column, row] of iced floors. world.iced: where there
  // was some to begin with.
  if (base.ice) world.ice = world.iced = new Set(base.ice.flatMap(([from, to, row]) => Array.from({ length: to - from + 1 }, (_, i) => `${from + i},${row}`)));
  // The same for floors that grass has grown on.
  if (base.grass) world.grass = new Set(base.grass.flatMap(([from, to, row]) => Array.from({ length: to - from + 1 }, (_, i) => `${from + i},${row}`)));
  // What a dog can stand on: each has a top, and dx if it carries the dog along.
  world.rides = world.things.filter((t) => t.kind === "vacuum" || t.kind === "resurfacer" || t.kind === "chair" || t.decaf);
  world.ship = world.things.find((t) => t.kind === "ship");
  world.reactor = world.things.find((t) => t.kind === "switch");
  world.bed = world.ship;
  world.dog = newDog(world.ship.x, world.ship.y);
  return world;
}

// The same run again from just before the switch: what was found stays found.
export function backToSwitch(world) {
  // mercy: some bases take a little longer to blow up each time.
  const { base } = world, again = newWorld(base.mercy ? { ...base, countdown: base.countdown + base.mercy } : base, world.feel);
  Object.assign(again, { naps: world.naps + 1, found: world.found, spent: world.spent + world.t });
  again.bed = again.things.find((t) => t.id === world.base.wakeAfterSwitch);
  Object.assign(again.dog, newDog(again.bed.x, again.bed.y));
  return again;
}

export function step(world, input) {
  const { base, map, feel, dog } = world;
  if (world.phase === "won" || world.phase === "lost") return;

  if (world.phase === "out") {
    world.left -= STEP;
    if (world.left <= 0) {
      world.left = 0;
      world.phase = "lost";
      world.emit("lost", dog.x, dog.y);
      return;
    }
  }

  // During a nap everything but the countdown stands still, so that one can
  // see what it was: the beam that hit is still there.
  if (world.nap > 0) {
    world.spent += STEP;
    world.nap -= STEP;
    if (world.nap <= 0) wake(world);
    return;
  }

  world.t += STEP;
  world.input = input;
  for (const t of world.things) {
    if (world.base.acts && !t.end && !(t.awake ||= Math.abs(t.x - dog.x) < NEAR.x && Math.abs(t.y - dog.y) < NEAR.y)) continue;
    KINDS[t.kind]?.step(t, world, STEP);
  }
  if (world.base.acts) acting(world);
  stepBlobs(world, STEP);

  // The grass takes him along, always toward the door: it is behind the ship's side.
  if (world.grass) dog.carried = dog.grounded && !dog.ride && world.grass.has(`${Math.floor(dog.x / TILE)},${Math.round(dog.y / TILE)}`) ? (base.side || 1) * -feel.carry * STEP : 0;

  stepDog(dog, input, feel, map, world.rides, STEP, world.emit, world.ice);
  meet(world);
}

// After a hit: up from the last bed, at once, with the world as it was.
function wake(world) {
  const { x, y } = world.bed;
  Object.assign(world.dog, newDog(x, y));
  world.nap = 0;
  // Nothing thrown at the last dream reaches this one.
  world.blobs = [];
  world.emit("wake", x, y);
}

// by: what it was. thing: which one it was.
function hit(world, by, thing) {
  world.nap = NAP;
  world.naps++;
  world.hitBy = by;
  world.emit("hit", world.dog.x, world.dog.y, { by, thing });
}

const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

function meet(world) {
  const { dog, map, soft: s } = world;
  const all = [dog.x - DOG.half, dog.y - DOG.tall, dog.x + DOG.half, dog.y];

  for (const t of world.things) {
    const kind = KINDS[t.kind];
    if (kind?.stomp && !t.broken && dog.vy > 0 && dog.py <= t.y - t.tall + 8
        && dog.y >= t.y - t.tall && Math.abs(dog.x - t.x) < t.half + DOG.half && kind.stomp(t, world)) {
      dog.y = t.y - t.tall;
      dog.vy = -world.feel.bounce;
      dog.jumping = true;
      dog.grounded = false;
      return;
    }
  }

  const soft = [dog.x - s.half, dog.y - s.top, dog.x + s.half, dog.y - s.bottom];
  for (const t of world.things) {
    if (dog.ride === t || !KINDS[t.kind]) continue;
    // On the way up from a stomp, or on the way over: feet above its head.
    if (t.kind !== "laser" && dog.y <= t.y - t.tall + 8) continue;
    if (KINDS[t.kind].hurts(t).some((box) => overlaps(box, soft))) return hit(world, t.kind, t);
  }
  const blob = world.blobs.find((b) => overlaps(blobBox(b), soft));
  if (blob) return hit(world, blob.by || "coffee", blob);
  if (map.bath(Math.floor(dog.x / TILE), Math.floor((dog.y - 6) / TILE))) return hit(world, "bath");

  const { leave } = world.base;
  if (leave && world.phase === "out" && dog.x < leave[0] * TILE && dog.y > leave[1] * TILE) {
    world.phase = "won";
    world.emit("leaves", dog.x, dog.y);
    return;
  }

  for (const t of world.things) {
    const reach = [t.x - (t.reach || 20), t.y - 40, t.x + (t.reach || 20), t.y];
    if (!overlaps(reach, all)) continue;
    if (t.kind === "director" && t.met !== world.phase && dog.grounded) {
      t.met = world.phase;
      world.emit("met", t.x, t.y, t);
    }
    if (t.kind === "bed" && world.bed !== t && dog.grounded) {
      world.bed = t;
      world.emit("bed", t.x, t.y);
    } else if (t.kind === "find" && !world.found.includes(t.id)) {
      world.found.push(t.id);
      world.emit("find", t.x, t.y, t);
    } else if (t.kind === "switch" && world.phase === "in") {
      world.phase = "out";
      world.left = world.base.countdown;
      // From here on a nap ends beside the reactor, or at a bed reached later.
      world.bed = world.things.find((b) => b.id === world.base.wakeAfterSwitch) || world.bed;
      world.emit("switch", t.x, t.y);
    } else if (t.kind === "ship" && world.phase === "out" && dog.grounded) {
      world.phase = "won";
      world.emit("won", t.x, t.y);
      return;
    }
  }
}

// The countdown as the base announces it: in dog years, so seven at a time.
export function dogClock(left) {
  const s = Math.ceil(left - 1e-9) * DOG_YEARS;
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
