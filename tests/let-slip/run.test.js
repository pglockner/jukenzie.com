// Only what could quietly break: the jump, its forgiveness, the countdown, and
// that the base can be won. Run from the repo's root: bun test
import { expect, test } from "bun:test";
import base from "../../let-slip/run/bases/first.js";
import { defaultFeel, EVERY } from "../../let-slip/run/feel.js";
import { createDogArt, SIZE } from "../../let-slip/shared/dogart.js";
import { TILE } from "../../let-slip/run/map.js";
import { createCamera, scaleFor } from "../../let-slip/run/camera.js";
import { inPicture, KINDS } from "../../let-slip/run/things.js";
import { backToSwitch, dogClock, newWorld, step, STEP } from "../../let-slip/run/world.js";
import { HARDEST } from "../../let-slip/rounds/hard.js";
import { MIX } from "../../let-slip/rounds/index.js";
import { fresh } from "../../let-slip/shared/feel.js";
import recording from "./first.run.json";
import { play } from "./keys.js";
import { dice } from "./random.js";
import { again } from "./run.players.js";

const feel = defaultFeel();
const still = { x: 0, jump: false, down: false };
const room = (map, things = {}, more = {}) =>
  newWorld({ name: "room", countdown: 5, map, things: { S: { kind: "ship" }, ...things }, ...more }, feel);
const HALL = [
  "              ",
  "              ",
  "              ",
  "              ",
  "              ",
  "              ",
  " S     ##     ",
  "########      ",
  "########      ",
  "##############",
];
// Steps with one input until something is so, and says how many it took.
function until(world, input, so, most = 1200) {
  for (let i = 0; i < most; i++) {
    if (so(world)) return i;
    step(world, typeof input === "function" ? input(world, i) : input);
  }
  throw new Error("never happened");
}
const settle = (world) => { for (let i = 0; i < 10; i++) step(world, still); return world; };

function heightOf(held) {
  const w = settle(room(HALL)), floor = w.dog.y;
  let top = floor;
  for (let i = 0; i < 400; i++) { step(w, { ...still, jump: i * STEP < held }); top = Math.min(top, w.dog.y); }
  expect(w.dog.grounded).toBe(true);
  return (floor - top) / TILE;
}

test("the longer jump is held, the higher it goes", () => {
  const tap = heightOf(0.03), short = heightOf(0.2), full = heightOf(2);
  expect(tap).toBeLessThan(short - 0.5);
  expect(short).toBeLessThan(full - 0.5);
  // The base is built for this: three tiles always work, a tap clears a step.
  expect(full).toBeGreaterThan(3.5);
  expect(tap).toBeGreaterThan(0.4);
});

test("holding jump through a landing does not jump again", () => {
  const w = settle(room(HALL));
  until(w, { ...still, jump: true }, (v) => !v.dog.grounded);
  until(w, { ...still, jump: true }, (v) => v.dog.grounded);
  for (let i = 0; i < 60; i++) { step(w, { ...still, jump: true }); expect(w.dog.grounded).toBe(true); }
});

function pressBeforeLanding(seconds) {
  const probe = settle(room(HALL));
  const tap = (w, i) => ({ ...still, jump: i < 3 });
  until(probe, tap, (v) => !v.dog.grounded);
  const lands = until(probe, still, (v) => v.dog.grounded);
  const w = settle(room(HALL));
  until(w, tap, (v) => !v.dog.grounded);
  const early = Math.round(seconds / STEP);
  for (let i = 0; i < lands + 6; i++) step(w, { ...still, jump: i >= lands - early });
  return !w.dog.grounded;
}
test("a jump pressed just before landing counts, one pressed long before does not", () => {
  expect(pressBeforeLanding(feel.early - 0.03)).toBe(true);
  expect(pressBeforeLanding(feel.early + 0.05)).toBe(false);
});

function pressAfterEdge(seconds) {
  const w = settle(room(["              ", "              ", "              ", " S            ", "######        ", "######        ", "######        ", "######        ", "##############"]));
  until(w, { ...still, x: 1 }, (v) => !v.dog.grounded);
  const left = Math.round(seconds / STEP);
  for (let i = 0; i < left; i++) step(w, { ...still, x: 1 });
  step(w, { x: 1, jump: true, down: false });
  return w.dog.vy < 0;
}
test("a jump pressed just after an edge counts, one pressed later does not", () => {
  expect(pressAfterEdge(feel.late - 0.03)).toBe(true);
  expect(pressAfterEdge(feel.late + 0.05)).toBe(false);
});

test("a wall brushed on the way up does not cost the run its speed", () => {
  // Jump right in front of a step: the wall stops the dog, then ends.
  const w = settle(room(["              ", "              ", "              ", "              ", "              ", "        ######", " S      ######", "##############"]));
  until(w, { ...still, x: 1 }, (v) => v.dog.x > 6.9 * TILE);
  const speed = w.dog.vx;
  let stopped = false;
  until(w, { x: 1, jump: true, down: false }, (v) => { stopped ||= v.dog.vx === 0; return stopped && v.dog.x > 7.6 * TILE; });
  expect(w.dog.vx).toBeGreaterThan(speed * 0.95);
});

test("paws a hair short of a ledge land on it, unless down is held", () => {
  const map = ["        ", "        ", " S  ==  ", "##      ", "        ", "########"];
  const drop = (down) => {
    const w = settle(room(map));
    Object.assign(w.dog, { x: 5 * TILE, y: 2 * TILE + feel.stepUp - 3, vy: 5, grounded: false });
    until(w, { ...still, down }, (v) => v.dog.grounded);
    return w.dog.y;
  };
  expect(drop(false)).toBe(2 * TILE);
  expect(drop(true)).toBe(5 * TILE);
});

test("a dog flap opens one way only", () => {
  const map = ["         ", "    >    ", " S  >    ", "#########"];
  const out = settle(room(map));
  until(out, { ...still, x: 1 }, (v) => v.dog.x > 6 * TILE);
  for (let i = 0; i < 400; i++) step(out, { ...still, x: -1 });
  expect(out.dog.x).toBeGreaterThan(5 * TILE);
});

test("the countdown starts at the switch, runs in dog years, and ends", () => {
  const w = settle(room([" S R ", "#####"], { R: { kind: "switch" } }));
  for (let i = 0; i < 240; i++) step(w, still);
  expect(w.left).toBe(5);
  until(w, { ...still, x: 1 }, (v) => v.phase === "out");
  expect(dogClock(w.left)).toBe("0:35");
  // Off to the far corner: the ship would end it otherwise.
  const steps = until(w, { ...still, x: 1 }, (v) => v.phase === "lost");
  expect(steps * STEP).toBeCloseTo(5, 1);
  expect(dogClock(w.left)).toBe("0:00");
});

test("a nap costs time but never the countdown, and is short", () => {
  const w = settle(room([" S  u R b", "#########"], { R: { kind: "switch" }, b: { kind: "bed" }, u: { kind: "pot" } }, { wakeAfterSwitch: "b" }));
  w.dog.x = w.reactor.x;
  until(w, still, (v) => v.phase === "out");
  until(w, { ...still, x: -1 }, (v) => v.nap > 0);
  const left = w.left, steps = until(w, still, (v) => v.nap <= 0);
  expect(steps * STEP).toBeLessThan(1);
  expect(w.left).toBeCloseTo(left - steps * STEP, 3);
  expect(w.dog.x).toBe(w.bed.x);
});

test("a paw on the floor stays put while the dog passes over it, at any speed", () => {
  for (const speed of [40, 90, 130, 190, 265]) {
    const art = createDogArt(), dt = 1 / 120, dog = { x: 0, y: 0, vx: speed, vy: 0, face: 1, grounded: true };
    for (let i = 0; i < 60; i++) art.update(dog, dt);
    let down = 0, forward = 0;
    for (let i = 0; i < 240; i++) {
      const was = [...art.pose.paws];
      art.update(dog, dt);
      for (let p = 0; p < 8; p += 2) {
        const moved = (art.pose.paws[p] - was[p]) * SIZE;
        if (was[p + 1] === 0 && art.pose.paws[p + 1] === 0) { expect(moved).toBeCloseTo(-speed * dt, 3); down++; }
        else if (moved > 0) forward++;
      }
    }
    expect(down).toBeGreaterThan(100);
    expect(forward).toBeGreaterThan(100);
  }
});

// Every base there is, the second one with every guard it can have, and the smallest and the usual pictures: phones held
// both ways (the first is the smallest one), a tablet, a laptop.
const BASES = [base, ...[1, 2, 3, 4, 5, 6].map((seed) => MIX.run(seed, HARDEST))];
const VIEWS = [[320, 568], [568, 320], [390, 844], [844, 390], [768, 1024], [1280, 800]];
const WAYS = { standing: [0, 0], right: [1, 0], left: [-1, 0], falling: [0, 1], "falling right": [1, 1], "falling left": [-1, 1] };

test("he fits on every shelf: none is so near the ceiling that he gets stuck there", () => {
  for (const b of BASES) {
    const { map } = newWorld(b, feel), low = [];
    for (let r = 2; r < map.h; r++) for (let c = 0; c < map.w; c++) {
      // Somewhere on each shelf there has to be room to stand up and step off.
      let room = !map.ledge(c, r);
      const from = c;
      for (; map.ledge(c, r); c++) room ||= !map.solid(c, r - 1) && !map.solid(c, r - 2);
      if (!room) low.push([from, r]);
    }
    expect([b.name, low]).toEqual([b.name, []]);
  }
});

test("no laser hits while its eye or the dog is off screen", () => {
  const unseen = new Set();
  for (const b of BASES) for (const t of newWorld(b, feel).things.filter((t) => t.kind === "laser")) {
    for (const [w, h] of VIEWS) for (const [way, [right, down]] of Object.entries(WAYS)) for (const part of [0.1, 0.5, 1]) {
      // The dog arrives in the beam at the moment it fires.
      const x = t.x + (t.end.x - t.x) * part, y = t.y + (t.end.y - t.y) * part + (t.v[0] ? 20 : 0);
      const cam = createCamera(x, y), dt = 1 / 60, dog = { vx: right * feel.runSpeed, vy: down * feel.maxFall, grounded: !down };
      cam.scale = scaleFor(w, h);
      for (let left = 1.5; left > 0; left -= dt) {
        Object.assign(dog, { x: x - dog.vx * left, y: y - dog.vy * Math.min(left, 0.4) });
        t.phase = left < t.aimFor ? "aim" : "rest";
        cam.move(cam.follow({ dog, things: [t] }, w, h, dt, false), w, h, dt, 6, Infinity);
      }
      const seen = (px, py) => Math.abs(px - cam.x) < w / cam.scale / 2 && Math.abs(py - cam.y) < h / cam.scale / 2;
      if (!seen(t.x, t.y) || !seen(x, y)) unseen.add(`${b.name}: ${t.id} at ${w}x${h}, ${way}`);
    }
  }
  expect([...unseen]).toEqual([]);
});

test("whatever can hurt inside the picture is drawn", () => {
  const w = settle(room(["              ", " S  r p v     ", "##############", "    l         ", "  s           ", "##############"], {
    r: { kind: "robot", left: 1, right: 1 }, p: { kind: "pot" }, v: { kind: "vacuum", left: 1, right: 1 },
    l: { kind: "laser", aim: "down" }, s: { kind: "laser", aim: "right" },
  }));
  const hurt = new Set();
  for (const t of w.things) {
    if (t.kind === "laser") t.phase = "fire";
    for (const [l, , r] of KINDS[t.kind]?.hurts(t) || []) {
      hurt.add(t.kind);
      // Pictures that hold only its left end, its middle, its right end.
      for (const x of [l, (l + r) / 2, r]) expect(inPicture(t, x - 1, x + 1)).toBe(true);
    }
  }
  // The resurfacer and the chair hurt nobody.
  expect([...hurt].sort()).toEqual(Object.keys(KINDS).filter((k) => k !== "resurfacer" && k !== "chair").sort());
});

test("the first base can be won with the keys that were written down", () => {
  // Fails after a change to the base, the residents or the feel: find a new
  // way with `bun tests/let-slip/solve.js`. If that finds none, it can't be won.
  const w = play(newWorld(base, feel), recording);
  expect(w.phase).toBe("won");
  expect(w.naps).toBe(0);
  expect(w.left).toBeGreaterThan(base.countdown / 3);
});

test("after the time ran out he presses the switch again within seconds, in every base, with keys alone", () => {
  for (const [name, b] of [["first", base], ...[1, 2, 3].flatMap((seed) => [["second", MIX.run(seed, HARDEST)], ["last", MIX.last(seed, HARDEST)]])]) for (const level of [1, 4]) {
    const w = newWorld(b, fresh(EVERY));
    Object.assign(w.dog, { x: w.reactor.x, y: w.reactor.y });
    until(w, still, (v) => v.phase === "lost", 99 / STEP);
    expect([name, again(backToSwitch(w), level, dice(level)) < 10]).toEqual([name, true]);
  }
});

test("whoever jumps over the switch of Outpost 10 can turn back and press it", () => {
  const w = newWorld(MIX.run(1, HARDEST), fresh(EVERY)), { x, y } = w.reactor;
  Object.assign(w.dog, { x: x + 2 * TILE, y });
  until(w, (v, i) => ({ x: -1, jump: i > 0, down: false }), (v) => v.dog.grounded && v.dog.x < x - 2 * TILE);
  expect([w.phase, w.dog.y > y]).toEqual(["in", true]);
  expect(again(w, 1, dice(1))).toBeLessThan(10);
});
