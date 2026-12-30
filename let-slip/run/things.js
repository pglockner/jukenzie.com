// The residents of the base: how each one moves, where it hurts, and what
// happens when a dog comes down on it from above. One rule holds for all of
// them: from above, it's fine.
// Each kind: make(thing, map) adds its state, step(thing, world, dt) moves it.
// hurts(thing) lists the boxes that hurt: [left, top, right, bottom].
import { TILE } from "./map.js";
import { rayTo } from "./ray.js";

// Where things act on each other (base.acts): an angry vacuum.
export const ANGRY = { speed: 1.6, rest: 2.3, calm: 3.5 };
export const SEAT = 28; // how high one sits on the chair
const BOWLS = 170; // from this speed on the chair knocks things over
const TAKEN = 128; // how fast a robot goes on it

const BLOB = { r: 6, gravity: 640, lift: 330, spread: [70, 135, 200] };

export const KINDS = {
  // Rolls between two walls or edges, and stops at each end to look around.
  robot: {
    make(t) {
      Object.assign(t, { half: 15, tall: 54, dir: t.dir || 1, wait: 0, from: t.x - t.left * TILE, to: t.x + t.right * TILE });
    },
    step(t, world, dt) {
      if (t.broken) return;
      // It has found the dot, and stands in it until the beam comes.
      if (t.awe) { if (t.awe.phase === "fire") KINDS.robot.zap(t, world); return; }
      if (t.on) { t.x = t.on.x; t.dir = Math.sign(t.on.vx) || t.dir; return; } // it has the chair
      if (t.wait > 0) {
        t.wait -= dt;
        if (t.wait <= 0) t.dir = -t.dir;
        return;
      }
      t.x += t.dir * (t.speed || 75) * dt;
      if (t.dir > 0 ? t.x >= t.to : t.x <= t.from) {
        t.x = t.dir > 0 ? t.to : t.from;
        t.wait = 0.8;
      }
    },
    zap(t, world) {
      t.broken = true;
      world.emit("zap", t.x, t.y, t);
    },
    hurts: (t) => (t.broken ? [] : [[t.x - 13, t.y - t.tall, t.x + 13, t.y]]),
    stomp(t, world) {
      t.broken = true;
      if (t.on) t.on = t.on.taken = null;
      world.emit("break", t.x, t.y, t);
      return true;
    },
  },

  // Sits and simmers. Rattles its lid, then spits three times as far as it can.
  pot: {
    make(t) {
      Object.assign(t, { half: 15, tall: 36, quiet: 0, dir: -1, clock: t.at || 0, dx: 0 });
      t.top = t.y - t.tall;
    },
    step(t, world, dt) {
      if (t.decaf) return;
      if (t.quiet > 0) {
        t.quiet -= dt;
        if (t.quiet <= 0) { t.clock = 0; world.emit("lid", t.x, t.y); }
        return;
      }
      const before = t.clock;
      t.clock = ticks(t, world, dt, POT.rest);
      if (before < POT.rest && t.clock >= POT.rest) world.emit("rattle", t.x, t.y);
      if (before < POT.rest + POT.rattle) t.dir = world.dog.x < t.x ? -1 : 1;
      if (t.clock >= POT.rest + POT.rattle) {
        t.clock = 0;
        world.emit("spit", t.x, t.y - t.tall);
        for (const vx of BLOB.spread) {
          world.blobs.push({ x: t.x + t.dir * 14, y: t.y - 30, vx: t.dir * vx, vy: -BLOB.lift });
        }
      }
    },
    hurts: (t) => (t.decaf ? [] : [[t.x - 14, t.y - t.tall + 4, t.x + 14, t.y]]),
    stomp(t, world) {
      if (t.decaf) return false;
      t.quiet = 3.5;
      world.emit("shut", t.x, t.y, t);
      return true;
    },
  },

  // Comes for the dog. Slowly. At floor height. Cannot be hurt or reasoned with.
  vacuum: {
    make(t) {
      Object.assign(t, { half: 24, tall: 17, dir: t.dir || -1, wait: 0, dx: 0, from: t.x - t.left * TILE, to: t.x + t.right * TILE });
      t.top = t.y - t.tall;
    },
    step(t, world, dt) {
      const dog = world.dog;
      const was = t.x;
      const near = Math.abs(dog.y - t.y) < 150 && dog.x > t.from - 120 && dog.x < t.to + 120;
      const want = near && dog.ride !== t && Math.abs(dog.x - t.x) > 30 ? (dog.x < t.x ? -1 : 1) : t.dir;
      if (t.wait > 0) t.wait -= dt;
      else if (want !== t.dir) { t.dir = want; t.wait = 0.55; }
      else {
        t.x += t.dir * (near ? 72 : 40) * (t.angry && !(t.quiet > 0) ? ANGRY.speed : 1) * dt;
        if (t.x <= t.from || t.x >= t.to) {
          t.x = Math.min(t.to, Math.max(t.from, t.x));
          if (!near || dog.ride === t) { t.dir = -t.dir; t.wait = 0.55; }
        }
      }
      t.dx = t.x - was;
      if (t.angry) simmer(t, world, dt);
    },
    hurts: (t) => [[t.x - t.half, t.y - t.tall + 6, t.x + t.half, t.y]],
  },

  // Lays the ice, back and forth, and never looks where it is going. It hurts
  // nobody, and one can ride on it.
  resurfacer: {
    make(t) {
      Object.assign(t, { half: 40, tall: 38, dir: t.dir || -1, wait: 0, dx: 0, from: t.x - t.left * TILE, to: t.x + t.right * TILE });
      t.top = t.y - t.tall;
    },
    step(t, world, dt) {
      const was = t.x;
      if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0) t.dir = -t.dir; } else {
        t.x += t.dir * 62 * dt;
        if (t.dir > 0 ? t.x >= t.to : t.x <= t.from) { t.x = t.dir > 0 ? t.to : t.from; t.wait = 1.2; }
      }
      t.dx = t.x - was;
      const tile = `${Math.floor(t.x / TILE)},${Math.round(t.y / TILE)}`;
      if (world.iced?.has(tile) && !world.ice.has(tile)) { world.ice = new Set([...world.ice, tile]); world.emit("freeze", t.x, t.y); }
    },
    hurts: () => [],
  },

  // The office chair. It hurts nobody. Whoever runs into it sits on it, with all
  // his speed, and pushes off to the left or right: it rolls between two curbs
  // (from and to), faster and faster. A curb stops it, and throws him on. A jump
  // gets him off. Empty, it comes after him, slowly.
  chair: {
    make(t) {
      Object.assign(t, { half: 20, tall: SEAT, rolls: true, vx: 0, dx: 0, turn: 0, taken: null, from: t.x - t.left * TILE, to: t.x + t.right * TILE });
      t.top = t.y - SEAT;
    },
    step(t, world, dt) {
      const { dog, feel } = world, was = t.x, on = dog.ride === t, push = on ? world.input.x : 0;
      t.free = on ? 0.35 : dog.grounded ? Math.max(0, (t.free || 0) - dt) : t.free;
      if (!t.taken && !dog.ride && dog.grounded && !(t.free > 0) && Math.abs(dog.y - t.y) < 4 && Math.abs(dog.x - t.x) < 27) {
        Object.assign(dog, { y: t.top, ride: t, vy: 0 });
        t.vx = dog.vx;
        world.emit("sit", t.x, t.top, t);
      }
      if (t.taken) {
        if (!t.vx) t.vx = TAKEN * (dog.x < t.x ? -1 : 1);
      } else if (push) {
        t.vx += push * (t.vx * push < 0 ? feel.rollBrake : feel.rollPush) * dt;
        t.vx = Math.max(-feel.rollSpeed, Math.min(feel.rollSpeed, t.vx));
      } else {
        t.vx -= Math.sign(t.vx) * Math.min(Math.abs(t.vx), feel.rollDrag * (dog.ride === t ? 1 : 4) * dt);
        // It has missed him.
        const d = dog.x - t.x;
        if (dog.ride !== t && Math.abs(t.vx) < 40 && Math.abs(d) > 50 && Math.abs(d) < 460 && Math.abs(dog.y - t.y) < 100) t.vx = Math.sign(d) * 38;
      }
      t.x += t.vx * dt;
      if (t.x <= t.from || t.x >= t.to) {
        const fast = Math.abs(t.vx), s = Math.sign(t.vx);
        t.x = Math.max(t.from, Math.min(t.to, t.x));
        if (fast > 60) world.emit("curb", t.x + s * 20, t.y, fast);
        if (dog.ride === t && (fast > 150 || push === s)) toss(t, world, s, Math.max(fast, 150));
        t.vx = t.taken ? -t.vx : fast > 60 ? -t.vx * 0.3 : 0;
      }
      t.dx = t.x - was;
      t.turn += t.vx * dt / 34;
    },
    hurts: () => [],
  },

  // Points (a dot), aims (a line grows from the eye to the dot), then fires.
  // Always in the same rhythm. t.aimed goes from 0 to 1 while it aims.
  laser: {
    make(t, map) {
      const v = { down: [0, 1], up: [0, -1], left: [-1, 0], right: [1, 0] }[t.aim];
      t.v = v;
      // The eye sits on the edge of its tile, the beam starts there.
      t.x -= v[0] * (TILE / 2 - 8);
      t.y += -TILE / 2 - v[1] * (TILE / 2 - 8);
      Object.assign(t, { rest: 1.1, aimFor: 0.9, fire: 0.7, at: 0, aimed: 0, ...pick(t, ["rest", "aimFor", "fire", "at"]) });
      t.end = rayTo(map, t.x, t.y, v[0], v[1]);
      // It may hang in the open: then it is held from the wall behind it.
      t.mount = rayTo(map, t.x, t.y, -v[0], -v[1]);
      t.phase = "rest";
    },
    step(t, world) {
      const all = t.rest + t.aimFor + t.fire;
      const now = (world.t + t.at) % all;
      const phase = now < t.rest ? "rest" : now < t.rest + t.aimFor ? "aim" : "fire";
      t.aimed = phase === "rest" ? 0 : Math.min(1, (now - t.rest) / t.aimFor);
      if (phase !== t.phase) {
        t.phase = phase;
        world.emit(`laser-${phase}`, t.end.x, t.end.y, t);
        if (phase === "fire" && world.ice && t.v[1] > 0) melt(world, t.end.x, t.end.y);
      }
    },
    hurts(t) {
      if (t.phase !== "fire") return [];
      const w = 4;
      return [[Math.min(t.x, t.end.x) - (t.v[0] ? 0 : w), Math.min(t.y, t.end.y) - (t.v[1] ? 0 : w),
        Math.max(t.x, t.end.x) + (t.v[0] ? 0 : w), Math.max(t.y, t.end.y) + (t.v[1] ? 0 : w)]];
    },
  },
};

// Over the curb he goes on alone.
function toss(t, { dog, feel, emit }, s, fast) {
  Object.assign(dog, { vx: s * fast, vy: -feel.tossUp - fast * 0.2, grounded: false, jumping: false, flung: true, ride: null, late: 0, icy: false });
  emit("toss", t.x, t.y, fast);
}

// What a chair runs into: a robot falls over, a pot shuts up and is pushed
// along, a vacuum stops it. A robot that finds it empty sits down.
function rolling(t, world) {
  const { dog } = world, fast = Math.abs(t.vx), s = Math.sign(t.vx);
  for (const o of world.things) {
    if (o.broken || o.on || Math.abs(o.y - t.y) > 4) continue;
    const d = o.x - t.x, near = Math.abs(d) < t.half + o.half + 4, ahead = d * s > 0;
    if (o.kind === "robot" && !o.awe) {
      if (near && ahead && dog.ride === t && fast > BOWLS) {
        o.broken = true;
        t.vx *= 0.94;
        world.emit("bowl", o.x, o.y, o);
      } else if (Math.abs(d) < 12 && !t.taken && dog.ride !== t && fast < 90 && o.x > t.from && o.x < t.to) {
        o.on = t;
        o.y = t.y - SEAT + 6;
        t.taken = o;
        t.vx = 0;
        world.emit("sits", t.x, t.y, o);
      }
    } else if (o.kind === "pot" && !o.decaf && near && ahead && fast > BOWLS) {
      if (!(o.quiet > 0)) world.emit("shut", o.x, o.y, o);
      o.quiet = 3.5;
      o.x = Math.max(t.from, Math.min(t.to, t.x + s * (t.half + o.half + 3)));
    } else if (o.kind === "vacuum" && near && ahead && fast > 20) {
      if (fast > 60) world.emit("curb", t.x + s * 20, t.y, fast);
      o.dir = s;
      o.wait = 0.3;
      t.vx *= -0.5;
    }
  }
}

// The coffee inside of it boils over, unless he sits on it.
// As long as nobody can see it, it goes no further than to where its lid would begin
// to rattle: the whole warning comes first. One that rattles already goes on with it,
// but then doesn't throw. world.sees: from whoever draws it.
function ticks(t, world, dt, rest) {
  const clock = t.clock + dt;
  if (!world.sees || world.sees(t)) return clock;
  if (t.clock < rest) return Math.min(clock, rest - dt);
  return clock < rest + POT.rattle ? clock : 0;
}

function simmer(t, world, dt) {
  if (world.dog.ride === t) { if (!(t.quiet > 0)) world.emit("shut", t.x, t.y, t); t.quiet = ANGRY.calm; t.clock = 0; return; }
  if (t.quiet > 0) { t.quiet -= dt; return; }
  const before = t.clock;
  t.clock = ticks(t, world, dt, ANGRY.rest);
  if (before < ANGRY.rest && t.clock >= ANGRY.rest) world.emit("rattle", t.x, t.y);
  if (t.clock < ANGRY.rest + POT.rattle) return;
  t.clock = 0;
  world.emit("spit", t.x, t.y - t.tall);
  const s = world.dog.x < t.x ? -1 : 1;
  for (const vx of BLOB.spread) world.blobs.push({ x: t.x - t.dir * 8, y: t.y - 34, vx: s * vx, vy: -BLOB.lift, by: "angry" });
}

// What the residents do to each other. A few rules, each to be seen (the chair's
// are above):
//   a vacuum swallows a pot, and is angry from then on;
//   a robot that finds a laser's dot stays in it;
//   what is hot melts ice (see melt).
export function acting(world) {
  for (const t of world.things) {
    if (!t.awake) continue;
    if (t.kind === "chair") rolling(t, world);
    if (t.kind === "vacuum" && !t.angry) {
      const pot = world.things.find((p) => p.kind === "pot" && !p.decaf && Math.abs(p.y - t.y) < 4 && Math.abs(p.x - t.x) < t.half);
      if (!pot) continue;
      Object.assign(t, { angry: true, clock: 0, quiet: 0, wait: 0.7 });
      world.things = world.things.filter((p) => p !== pot);
      world.emit("swallow", t.x, t.y, pot);
      return; // the list is another one now
    }
    if (t.kind === "robot" && !t.broken && !t.awe && !t.on) {
      const dot = world.things.find((l) => l.end && l.v[1] > 0 && Math.abs(l.end.y - t.y) < 4 && Math.abs(l.end.x - t.x) < 6);
      if (dot) { t.awe = dot; t.x = dot.end.x; world.emit("awe", t.x, t.y, t); }
    }
  }
}

// Hot coffee, or a beam, on an iced floor. A new set each time: copies of a
// world may share the old one.
export function melt(world, x, y) {
  const tile = `${Math.floor(x / TILE)},${Math.round(y / TILE)}`;
  if (!world.ice?.has(tile)) return;
  world.ice = new Set([...world.ice].filter((t) => t !== tile));
  world.emit("melt", x, y);
}

// Whether any of it is between these two sides of the picture. A beam counts
// with its whole length: what can hurt must never be left out of the drawing.
export function inPicture(t, left, right) {
  const far = t.end ? t.end.x : t.x;
  return Math.max(t.x, far) > left - 120 && Math.min(t.x, far) < right + 120;
}

// Whether anything that hurts, or is about to, is in this box: a beam counts
// with its eye and its whole length even while it rests. For words, which may
// never lie over one.
export function harmIn(world, [l, t, r, b]) {
  const hits = (x1, y1, x2, y2) => x1 < r && x2 > l && y1 < b && y2 > t;
  if (world.blobs.some((o) => hits(...blobBox(o)))) return true;
  for (const o of world.things) {
    if (o.end) { if (hits(Math.min(o.x, o.end.x) - 14, Math.min(o.y, o.end.y) - 14, Math.max(o.x, o.end.x) + 14, Math.max(o.y, o.end.y) + 14)) return true; }
    else if (KINDS[o.kind] && !o.broken && !o.decaf && hits(o.x - o.half - 8, o.y - o.tall - 10, o.x + o.half + 8, o.y)) return true;
  }
  for (let c = Math.floor(l / TILE); c <= r / TILE; c++) for (let n = Math.floor(t / TILE); n <= b / TILE; n++) if (world.map.bath(c, n)) return true;
  return false;
}

export const POT = { rest: 1.7, rattle: 0.8 };

function pick(from, names) {
  return Object.fromEntries(names.filter((n) => from[n] !== undefined).map((n) => [n, from[n]]));
}

export function stepBlobs(world, dt) {
  world.blobs = world.blobs.filter((b) => {
    b.vy += BLOB.gravity * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const c = Math.floor(b.x / TILE), r = Math.floor(b.y / TILE);
    if (!world.map.solid(c, r)) return true;
    world.emit("splat", b.x, b.y);
    if (world.ice) melt(world, b.x, r * TILE);
    return false;
  });
}

export const blobBox = (b) => [b.x - BLOB.r, b.y - BLOB.r, b.x + BLOB.r, b.y + BLOB.r];
