// What comes after the race, in the same picture: out of the hose, up to the cushion, on
// it, and away. The race is decided by then: nothing here can go wrong.
//   newHome(world), then stepHome(world, home) until home.lift is high enough
//   home.phase: "rolls" (or runs), "hops", "flies"; home.down: is he on the seat, or his feet?
// What happened is left in world.events: "hops on", "takes off", "peeks" (the vacuum
// has come out as well), "gulps" (and its own hose has swallowed it).
import { STEP } from "../shared/clock.js";
import { SEAT } from "../run/things.js";
import { floorAt } from "./course.js";

export const bedOf = (course) => course.long + 480; // where the cushion has come to rest
const BESIDE = 98, HOP = 0.45, PULL = 1250, BRAKES = 600;
const UP = 2.15; // not up before that: he would fly through the words of the card

export function newHome(world) {
  const { chair, course, dog } = world, bed = bedOf(course), stop = bed - BESIDE, v = Math.max(240, chair.v);
  // The others stop as well, to see him off: who is behind him this side of the cushion,
  // who was faster on the far side.
  const there = world.rivals.filter((r) => !r.gone).sort((a, b) => a.s - b.s);
  there.filter((r) => r.s <= dog.s).reverse().forEach((r, i) => { r.waits = stop - 78 - i * 72; });
  const faster = there.filter((r) => r.s > dog.s);
  faster.forEach((r, i) => { r.waits = bed + 112 + i * 72; });
  return { t: 0, since: 0, phase: "rolls", bed, far: faster.at(-1)?.waits ?? bed, down: false, y: floorAt(course, bed), lift: 0, stop, slows: v * v / 2 / Math.max(60, stop - chair.s), from: null, bulge: null };
}

export function stepHome(world, home) {
  const { course, dog, chair, vacuum, rivals } = world;
  home.down ||= dog.on || dog.foot;
  home.t += STEP;
  home.since += STEP;
  for (const o of [dog, chair]) { o.ps = o.s; o.py = o.y; }
  for (const o of [vacuum, ...rivals]) o.ps = o.s;

  // The chair comes to a stop beside the cushion, all by itself.
  const left = home.stop - chair.s;
  chair.v = left > 1 ? Math.sqrt(2 * home.slows * left) : 0;
  chair.s += chair.v * STEP;
  chair.turn += chair.v * STEP / 34;
  chair.vy += PULL * STEP;
  chair.y = Math.min(floorAt(course, chair.s), chair.y + chair.vy * STEP);
  if (chair.y === floorAt(course, chair.s)) { chair.vy = 0; chair.air = false; }

  if (home.phase === "rolls") rolls(world, home);
  else if (home.phase === "hops") {
    const k = Math.min(1, home.since / HOP), { s, y } = home.from;
    dog.s = s + (home.bed - s) * k;
    dog.y = y + (home.y - 14 - y) * k - 4 * 46 * k * (1 - k);
    dog.vy = (dog.y - dog.py) / STEP;
    // Who is early sits on it and waits.
    if (k === 1) Object.assign(dog, { foot: true, v: 0, vy: 0 });
    if (k === 1 && home.t >= UP) { home.phase = "flies"; home.since = 0; dog.foot = false; world.emit("takes off", home.bed, home.y); }
  } else {
    home.lift = Math.max(0, home.since - 0.35) ** 2 * 190;
    dog.y = home.y - 14 - home.lift;
  }

  for (const r of rivals) if (!r.gone) {
    const left = r.waits - r.s;
    // Who has rolled too far comes back.
    const to = Math.abs(left) < 2 ? 0 : Math.sign(left) * Math.min(left > 0 ? 360 : 240, Math.sqrt(2 * BRAKES * Math.abs(left)));
    r.v = to < r.v ? Math.max(to, r.v - BRAKES * 1.5 * STEP) : Math.min(to, r.v + BRAKES * STEP);
    r.s += r.v * STEP;
    if (r.high) r.high = Math.max(0, r.high - 420 * STEP); // still on the way out of the vacuum
    r.tilt = r.high ? r.tilt : 0;
    r.stops = 0;
    r.run = false;
    r.awed = !r.v && home.phase === "flies"; // a light that flies: a robot knows what to do
  }
  peeks(world, home);
}

function rolls(world, home) {
  const { course, dog, chair } = world, floor = floorAt(course, dog.s);
  if (dog.on) Object.assign(dog, { s: chair.s, y: chair.y - SEAT, v: chair.v, vy: chair.vy });
  else if (dog.foot) {
    dog.v += (270 - dog.v) * (1 - Math.exp(-5 * STEP));
    dog.s += dog.v * STEP;
    dog.y = floorAt(course, dog.s);
  } else {
    dog.vy += PULL * STEP;
    dog.s += (dog.v + (chair.s - dog.s) * 3) * STEP;
    dog.y += dog.vy * STEP;
    if (dog.vy > 0 && dog.y >= chair.y - SEAT && Math.abs(chair.s - dog.s) < 60) dog.on = true;
    else if (dog.y >= floor) Object.assign(dog, { y: floor, foot: true, vy: 0 });
  }
  if (!(dog.on && chair.v < 50 && home.stop - chair.s < 20 || dog.foot && dog.s > home.stop - 10)) return;
  // Also straight out of a jump that comes down this far along.
  Object.assign(home, { phase: "hops", down: true, since: 0, from: { s: dog.s, y: dog.y } });
  Object.assign(dog, { on: false, foot: false, v: 200 });
  world.emit("hops on", dog.s, dog.y);
}

// The vacuum looks out of the hose. That is its own hose, and it does what hoses do.
function peeks(world, home) {
  // Behind whoever waits there: it has no room for them now.
  const { course, vacuum } = world, out = Math.min(course.long + 165, ...world.rivals.filter((r) => !r.gone).map((r) => r.s - 88));
  if (home.bulge) { home.bulge.s -= 1000 * STEP; return; }
  if (home.phase !== "flies" || home.since < 0.5) {
    const v = Math.max(300, (out - vacuum.s) / Math.max(0.3, 2.3 - home.t));
    vacuum.s = Math.max(vacuum.s, Math.min(out, vacuum.s + v * STEP));
    if (vacuum.s >= Math.max(out, course.long + 60) && !home.peeked) { home.peeked = true; world.emit("peeks", vacuum.s, floorAt(course, vacuum.s)); }
    return;
  }
  vacuum.s -= Math.min(1100, (home.since - 0.5) * 1100) * STEP;
  if (vacuum.s < course.long - 30) { vacuum.gone = true; home.bulge = { s: course.long - 30 }; world.emit("gulps", course.long, floorAt(course, course.long)); }
}
