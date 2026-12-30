// The lawn: the rules, without a screen or a speaker. Nothing here is left to
// chance. What happened is in world.events.
//   input: { x: -1..1, to: where the bed should go, or null, bark: held?, cone: held? }
//   world.phase: "on", then "home" (past everything, on the way to the pad),
//   then "won"; or "lost"
import { STEP } from "../shared/clock.js";
import { BED, EDGE, FIELD } from "./field.js";
import { YARD } from "./yard.js";

export const NAP = 0.9; // seconds from a hit to being up again
const GRACE = 1.6; // seconds after that in which nothing can happen to the dog
const AGAIN = 2; // naps for another try
const EARLY = 0.2; // seconds a bark that comes too soon after the last one still counts
export const JET = 4, SNAKE = 5, MOWER = 15; // half as thick as they are drawn
const OUT = 0.14, HOLD = 0.2, BACK = 0.6; // a strike, in seconds
// Where things act on each other (yard.acts), in beats: how long a wet mower
// stands still, how long after that no water can stop it, and how long a hose
// needs to fill up again.
const STALL = 4, WARM = 5, FILL = 1.6;
const MOUNT = 40; // how near a snake on its way out has to come to a mower to take the seat
const DRIVES = 260; // how fast it drives away
export const ABOVE = 86; // how far above the pad the bed ends up

// open: is the gate? Until it is, the bed hovers in front of it, and one can
// try everything out.
export function newWorld(feel, { naps = 3, yard = YARD, open = true, part = 0 } = {}) {
  return {
    feel, yard, open, part, t: 0, beat: 0, phase: "on", naps, nap: 0, grace: 0, hits: 0,
    way: yard.parts[part].at, v: 0,
    bed: { x: FIELD.w / 2, px: FIELD.w / 2, v: 0 },
    cone: { up: false }, bark: null, wait: 0, wish: 0, barked: true,
    // What they do to each other is kept with them, so these are copies.
    jets: yard.things.filter((t) => t.kind === "sweep" || t.kind === "burst").map((t) => ({ ...t })),
    mowers: yard.things.filter((t) => t.kind === "mower").map((t) => ({ ...t, made: t })),
    snakes: yard.things.filter((t) => t.kind === "lie" || t.kind === "coil").map((t) => ({ ...t, from: t, state: "sleep", wait: 0, head: 0, aim: null })),
    events: [],
    emit(type, x, at, more) { this.events.push({ type, x, at, more }); },
  };
}

export function openGate(world) { world.open = true; }

// Another try, from the part it was. Whoever has left has left.
export function tryAgain(world) {
  const { feel, yard, part, hits } = world, again = newWorld(feel, { naps: AGAIN, yard, part });
  again.snakes = again.snakes.filter((s) => world.snakes.some((w) => w.from === s.from && w.state !== "leave"));
  again.mowers = again.mowers.filter((m) => world.mowers.some((w) => w.made === m.made && !w.out));
  return Object.assign(again, { hits, grace: GRACE });
}

// A jet ends at the fence at the latest.
export const reachOf = (j, a) => Math.min(j.far, Math.cos(a) ? ((Math.cos(a) > 0 ? FIELD.w - 6 : 6) - j.x) / Math.cos(a) : j.far);
const mod = (v, n) => ((v % n) + n) % n;
const ease = (rate) => 1 - Math.exp(-rate * STEP);

// Where a jet is at some beat: from (x, at) to (x2, at2), is it on, and does it
// give notice (0..1)?
export function jetAt(j, beat) {
  // Without water (something stands on the hose) until the beat j.dry.
  const dry = j.dry > beat ? j.dry - beat : 0, fills = Math.max(0, 1 - dry);
  if (j.kind === "sweep") {
    const a = Math.PI / 2 - j.swing * Math.cos(2 * Math.PI * (beat + j.from) / j.round);
    const far = reachOf(j, a);
    return { x: j.x, at: j.at, x2: j.x + Math.cos(a) * far, at2: j.at - Math.sin(a) * far, on: !dry, soon: dry ? fills : 0 };
  }
  const p = mod(beat + j.from, j.round), after = mod(beat + dry + j.from, j.round) < j.on;
  return { x: j.x, at: j.at, x2: j.x + j.dir * j.far, at2: j.at, on: !dry && p < j.on, soon: dry && after ? fills : Math.max(0, p - j.round + 1) };
}

const long = (route) => route.map((p, i) => { const q = route[(i + 1) % route.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); });
// The beat a mower goes by. One that has been stopped stands still until
// m.until, and is late by that much from then on.
const clockOf = ({ until, still }, beat) => (until === undefined ? beat : beat < until ? still : still + beat - until);
export const stalled = (m, beat) => !m.out && m.until > beat;
// Where along its route a mower is, and which way it goes. later: in beats.
export function mowerAt(m, beat) {
  // Somebody drives it: it has left its route.
  if (m.out) return { x: m.out.x, at: m.out.at, turn: m.out.dir > 0 ? 0 : Math.PI };
  const { route, round, from } = m, legs = long(route);
  beat = clockOf(m, beat);
  let s = mod((beat + from) / round, 1) * legs.reduce((a, b) => a + b, 0), i = 0;
  while (s > legs[i] && i < legs.length - 1) s -= legs[i++];
  const [x, at] = route[i], [x2, at2] = route[(i + 1) % route.length], k = s / legs[i];
  return { x: x + (x2 - x) * k, at: at + (at2 - at) * k, turn: Math.atan2(at2 - at, x2 - x) };
}

// How near a line comes to the bed; under 1 it touches. thick: half of it.
export function nearBed({ bed, way }, x1, at1, x2, at2, thick) {
  const w = BED.wide + thick, h = BED.high + thick;
  const ax = (x1 - bed.x) / w, ay = (at1 - way) / h, dx = (x2 - x1) / w, dy = (at2 - at1) / h;
  const k = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(ax + dx * k, ay + dy * k);
}

// Where the middle of a snake is that is on its way out.
export const leaving = (s) => s.x + (s.state === "leave" ? s.off * s.wait ** 2 * 420 : 0);
// The head of a snake that strikes.
export const headOf = (s) => ({ x: s.x + (s.aim ? s.aim.x - s.x : 0) * s.head, at: s.at + (s.aim ? s.aim.at - s.at : 0) * s.head });

export function step(world, input) {
  if (world.phase === "won" || world.phase === "lost") return;
  // During a nap everything stands still, so that one can see what it was.
  if (world.nap > 0) {
    world.nap -= STEP;
    if (world.nap <= 0) wake(world);
    return;
  }
  world.t += STEP;
  if (world.open) world.beat += STEP / world.feel.beat;
  if (world.phase === "home") return arrive(world);
  steer(world, input);
  fall(world, input);
  barking(world, input);
  for (const s of world.snakes) SNAKES[s.state](s, world);
  if (world.yard.acts) acting(world);
  world.snakes = world.snakes.filter((s) => s.wait < 1.6 || s.state !== "leave");
  while (world.yard.parts[world.part + 1]?.at <= world.way) world.emit("part", world.bed.x, world.way, world.yard.parts[++world.part]);
  if (world.way >= world.yard.long) {
    world.phase = "home";
    world.grace = 0;
    world.cone.up = false;
    world.emit("home", world.bed.x, world.way);
    return;
  }
  meet(world);
}

function steer({ feel, bed }, input) {
  const edge = (x) => Math.max(EDGE, Math.min(FIELD.w - EDGE, x));
  bed.px = bed.x;
  if (input.to !== null && input.to !== undefined) {
    const most = 1000 * STEP;
    bed.x += Math.max(-most, Math.min(most, (edge(input.to) - bed.x) * ease(feel.bedFollow)));
    bed.v = 0;
  } else {
    bed.v += (input.x * feel.bedSpeed - bed.v) * ease(feel.bedEase);
    bed.x = edge(bed.x + bed.v * STEP);
  }
}

// The vet's cone catches the wind there isn't.
function fall(world, input) {
  const { cone, feel, bed } = world, was = cone.up;
  cone.up = !!input.cone;
  if (cone.up !== was) world.emit(cone.up ? "cone" : "bare", bed.x, world.way);
  world.v += ((world.open ? (cone.up ? feel.coneFall : feel.fall) : 0) - world.v) * ease(feel.coneGrip);
  world.way += world.v * STEP;
}

// One bark for one press. Holding on is not barking.
function barking(world, input) {
  const { feel, bed } = world;
  world.wait = Math.max(0, world.wait - STEP);
  world.wish = input.bark && !world.barked ? EARLY : Math.max(0, world.wish - STEP);
  world.barked = !!input.bark;
  if (world.wish > 0 && world.wait <= 0) {
    world.wish = 0;
    world.wait = feel.barkEvery;
    world.bark = { x: bed.x, at: world.way, far: 0 };
    world.emit("bark", bed.x, world.way);
  }
  const { bark } = world;
  if (!bark) return;
  bark.far += feel.barkSpeed * STEP;
  for (const s of world.snakes) {
    // As far as it is to the nearest bit of the snake.
    const dx = Math.max(0, Math.abs(s.x - bark.x) - (s.half || 0));
    if (s.state === "leave" || Math.hypot(dx, s.at - bark.at) > bark.far) continue;
    world.emit("gone", s.x, s.at, { ...s });
    // Out by the nearest side; where there is more to run into, away from him.
    Object.assign(s, { state: "leave", wait: 0, off: s.x < (world.yard.acts ? bark.x : FIELD.w / 2) ? -1 : 1 });
  }
  if (bark.far > feel.barkFar) world.bark = null;
}

// What the lawn's guards do to each other. Three rules, each to be seen:
//   water stops a mower for a while;
//   a mower on a hose stops the water, for as long as it stands on it;
//   a snake on its way out that comes by a mower takes the seat, and drives off.
function acting(world) {
  const { beat, jets, mowers, snakes, bed } = world;
  // What is far off waits until it can be seen.
  const near = (at) => at > world.way - BED.y - 40 && at < world.way + FIELD.h - BED.y;
  for (const m of mowers) {
    if (m.out) { m.out.x += m.out.dir * DRIVES * STEP; continue; }
    const n = mowerAt(m, beat);
    if (!near(n.at)) continue;
    for (const j of jets) {
      if (!near(j.at)) continue;
      if (j.hose && onHose(j.hose, n)) {
        if (!(j.dry > beat)) world.emit("dry", n.x, n.at, { jet: j, mower: m });
        j.dry = beat + FILL;
      }
      if (m.until + WARM > beat) continue;
      const w = jetAt(j, beat);
      if (w.on && fromLine(n, w.x, w.at, w.x2, w.at2) < MOWER + JET) {
        m.still = clockOf(m, beat);
        m.until = beat + STALL;
        world.emit("stall", n.x, n.at, { jet: j, mower: m });
      }
    }
    // Never toward him: whoever takes the seat wants to get away.
    const s = snakes.find((q) => q.state === "leave" && !q.rides && Math.abs(q.at - n.at) < MOUNT && Math.abs(leaving(q) - n.x) < MOUNT + (q.half || 0));
    if (s) {
      s.rides = true;
      m.out = { x: n.x, at: n.at, dir: n.x < bed.x ? -1 : 1 };
      world.emit("drive", n.x, n.at, { snake: s, mower: m });
    }
  }
  world.snakes = snakes.filter((s) => !s.rides);
  world.mowers = mowers.filter((m) => !m.out || (m.out.x > -70 && m.out.x < FIELD.w + 70));
}

const fromLine = (p, x1, at1, x2, at2) => {
  const dx = x2 - x1, dy = at2 - at1, k = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.at - at1) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x1 + dx * k - p.x, at1 + dy * k - p.at);
};
const onHose = (hose, p) => hose.some(([x, at], i) => i && fromLine(p, ...hose[i - 1], x, at) < MOWER);

const SNAKES = {
  sleep(s, world) {
    s.wait = Math.max(0, s.wait - STEP);
    const ahead = s.at - world.way;
    if (s.kind !== "coil" || s.wait > 0 || world.grace > 0 || ahead < 20 || ahead > world.feel.snakeSees) return;
    s.state = "rear";
    s.wait = world.feel.snakeRears;
    world.emit("rear", s.x, s.at, s);
  },
  // It looks where the bed is going to be, and says so. Then it stops looking.
  rear(s, world) {
    s.wait -= STEP;
    if (s.wait > 0.35 || !s.aim) {
      const dx = world.bed.x - s.x, dy = world.way + world.v * (s.wait + OUT) - s.at, k = Math.min(1, world.feel.snakeFar / (Math.hypot(dx, dy) || 1));
      s.aim = { x: s.x + dx * k, at: s.at + dy * k };
    }
    if (s.wait > 0) return;
    s.state = "strike";
    s.wait = 0;
    world.emit("strike", s.x, s.at, s);
  },
  strike(s) {
    s.wait += STEP;
    s.head = Math.min(1, s.wait / OUT);
    if (s.wait > OUT + HOLD) { s.state = "back"; s.wait = BACK; }
  },
  back(s) {
    s.wait -= STEP;
    s.head = Math.max(0, s.wait / BACK);
    if (s.wait <= 0) Object.assign(s, { state: "sleep", wait: 0.8, aim: null });
  },
  leave(s) { s.wait += STEP; },
};

// Whatever touches the bed right now, or comes within `more` of it.
function touching(world, more = 0) {
  const near = (x1, at1, x2, at2, thick) => nearBed(world, x1, at1, x2, at2, thick + more) < 1;
  for (const j of world.jets) {
    const n = jetAt(j, world.beat);
    if (n.on && near(n.x, n.at, n.x2, n.at2, JET)) return { by: "sprinkler", thing: j };
  }
  for (const m of world.mowers) {
    const n = mowerAt(m, world.beat);
    if (near(n.x, n.at, n.x, n.at, MOWER)) return { by: "mower", thing: m };
  }
  for (const s of world.snakes) {
    if (s.state === "leave") continue;
    const half = s.half || 0, head = headOf(s);
    if (near(s.x - half, s.at, s.x + half, s.at, half ? SNAKE : 13) || (s.state === "strike" && near(s.x, s.at, head.x, head.at, SNAKE))) return { by: "snake", thing: s };
  }
  return null;
}

function meet(world) {
  if (world.grace > 0) {
    // It doesn't run out in the middle of something.
    if (world.grace > STEP || !touching(world, 8)) world.grace = Math.max(0, world.grace - STEP);
    return;
  }
  const it = touching(world);
  if (!it) return;
  world.nap = NAP;
  world.hits++;
  world.emit("hit", world.bed.x, world.way, it);
}

function wake(world) {
  world.nap = 0;
  if (world.naps <= 0) {
    world.phase = "lost";
    world.emit("lost", world.bed.x, world.way);
    return;
  }
  world.naps--;
  world.grace = GRACE;
  for (const s of world.snakes) if (s.state !== "leave") Object.assign(s, { state: "sleep", wait: 0, head: 0, aim: null });
  world.emit("wake", world.bed.x, world.way);
}

// Past everything: the bed finds the pad by itself.
function arrive(world) {
  const { bed, yard } = world, left = yard.pad - ABOVE - world.way;
  bed.px = bed.x;
  bed.x += (FIELD.w / 2 - bed.x) * ease(3);
  world.v += (Math.min(world.feel.fall, Math.max(6, left * 1.8)) - world.v) * ease(8);
  world.way += Math.min(left, world.v * STEP);
  if (left > 0.5) return;
  world.phase = "won";
  world.emit("won", bed.x, world.way);
}
