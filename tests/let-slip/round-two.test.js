// From round two on everything is mixed from a seed. What could quietly break:
// that a seed always makes the same round, that no mix is unfair, and that what
// the guards do to each other can be relied on.
import { expect, test } from "bun:test";
import { EDGE, FIELD } from "../../let-slip/lawn/field.js";
import { FEEL as LAWN } from "../../let-slip/lawn/feel.js";
import * as lawn from "../../let-slip/lawn/world.js";
import { YARD } from "../../let-slip/lawn/yard.js";
import { HARD, HARDEST } from "../../let-slip/rounds/hard.js";
import { makeRound, MIX, seedFor } from "../../let-slip/rounds/index.js";
import { rowsOf } from "../../let-slip/rounds/text.js";
import { allowed, MARK, SEEDS } from "../../let-slip/rounds/stock.js";
import { defaultFeel, EVERY } from "../../let-slip/run/feel.js";
import { createCamera, scaleFor } from "../../let-slip/run/camera.js";
import { TILE } from "../../let-slip/run/map.js";
import * as run from "../../let-slip/run/world.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { FEEL as WAVE } from "../../let-slip/wave/feel.js";
import { FIELD as SKY } from "../../let-slip/wave/field.js";
import * as wave from "../../let-slip/wave/world.js";
import { dice } from "./random.js";
import { clumsy } from "./run.players.js";
import { markOf } from "./stock.mark.js";
import { check, PARTS } from "./stock.js";
import { wavePlayer } from "./wave.players.js";

const STEPS = Array.from({ length: HARDEST + 1 }, (_, h) => h), seeds = (n) => Array.from({ length: n }, (_, i) => i + 1);
const every = (n, look) => { for (const hard of STEPS) for (const seed of seeds(n)) look(seed, hard); };

test("a seed always makes the same round, and another seed another one", () => {
  const made = new Set(), told = (r) => JSON.stringify([r.meeting, r.yard, r.base, r.feel]);
  for (const number of [2, 3, 9]) for (const seed of seeds(20)) {
    const one = told(makeRound(number, seed, {}));
    expect(told(makeRound(number, seed, {}))).toBe(one);
    made.add(one);
  }
  expect(made.size).toBe(60);
});

test("only checked seeds are played, and what was checked is what is mixed now", () => {
  for (const number of [2, 3, 4, 5, 12]) for (const asked of [1, SEEDS, SEEDS + 7, 0, -3, 1e6]) {
    const seed = seedFor(number, asked);
    expect(seed >= 1 && seed <= SEEDS && allowed(seed, Math.min(HARDEST, number - 2))).toBe(true);
  }
  // Fails after a change to a mixer or a number: check the seeds again, as it
  // says in tests/let-slip/stock.js.
  expect(markOf()).toBe(MARK);
}, 20000);

test("a few seeds, checked again as in the stock: the rules haven't changed, either", () => {
  for (const [seed, hard] of [[3, 0], [11, HARDEST]]) expect([seed, PARTS[hard].every((part) => !check(seed, hard, part).why.length)]).toEqual([seed, allowed(seed, hard)]);
}, 60000);

test("on every mixed lawn water gives notice, nothing reaches over the fence or up to the gate, and no guard sits in another", () => {
  every(60, (seed, hard) => {
    const { things, parts } = MIX.lawn(seed, hard), where = `seed ${seed}, step ${hard}`;
    for (const j of things.filter((t) => t.round && !t.route)) for (let beat = 0; beat < j.round; beat += 0.1) {
      const now = lawn.jetAt(j, beat);
      for (const x of [now.x, now.x2]) if (x <= 0 || x >= FIELD.w) throw new Error(`${where}: water over the fence`);
      if (now.on && !lawn.jetAt(j, beat - 0.1).on && lawn.jetAt(j, beat - 0.9).soon + lawn.jetAt(j, beat - 0.15).soon < 0.8) throw new Error(`${where}: water without notice`);
      if (Math.min(now.at, now.at2) < 60) throw new Error(`${where}: water at the gate`);
    }
    for (const t of things) for (const at of t.route ? t.route.map((p) => p[1]) : [t.at]) expect(at > 250 && at < YARD.long).toBe(true);
    // A bed always fits past a snake that lies there.
    for (const s of things.filter((t) => t.kind === "lie")) expect(Math.max(s.x - s.half, FIELD.w - s.x - s.half)).toBeGreaterThan(EDGE);
    expect(parts.length).toBe(4);
  });
}, 20000);

test("in every mixed meeting there is a seat for everybody, and nobody leaves the ranks without a hand up", () => {
  every(12, (seed, hard) => {
    const plan = MIX.wave(seed, hard), w = wave.newWorld(fresh(WAVE, HARD.wave(hard)), { ...plan, naps: 99, draft: false }), player = wavePlayer(2, dice(seed));
    for (const list of Object.values(plan.seats)) for (const [x, y] of list) expect(x > 40 && x < SKY.w - 40 && y > 20 && y < 260).toBe(true);
    const was = new Map();
    while (w.phase === "on" && w.t < 200) {
      wave.step(w, player(w));
      w.events.length = 0;
      for (const a of w.aliens) {
        if (["dive", "write", "swing"].includes(a.state) && !["dive", "write", "swing", "hand"].includes(was.get(a))) throw new Error(`seed ${seed}, step ${hard}: ${a.kind} left from ${was.get(a)}`);
        was.set(a, a.state);
      }
    }
    expect(w.phase).toBe("won");
  });
}, 30000);

const feel = fresh(EVERY), still = { x: 0, jump: false, down: false };

test("in every mixed base nobody waits where he wakes up, and ice never leads into a guard's bed", () => {
  every(SEEDS, (seed, hard) => {
    const w = run.newWorld(MIX.run(seed, hard), feel);
    for (const bed of [w.ship, ...w.things.filter((t) => t.kind === "bed")]) for (const t of w.things) {
      if (Math.abs(t.y - bed.y) > 90 || !["robot", "vacuum", "pot", "laser"].includes(t.kind)) continue;
      const [from, to] = t.end ? [Math.min(t.x, t.end.x), Math.max(t.x, t.end.x)] : [t.from ?? t.x, t.to ?? t.x];
      const far = Math.max(from - bed.x, bed.x - to);
      if (far < 1.5 * TILE) throw new Error(`seed ${seed}, step ${hard}: ${t.kind} ${t.id} at bed ${bed.id}`);
    }
    // Ice only where there is a floor to be iced.
    for (const tile of w.ice) { const [c, r] = tile.split(",").map(Number); expect([w.map.solid(c, r), w.map.solid(c, r - 1)]).toEqual([true, false]); }
  });
});

test("a laser that hits in a mixed base was in the picture before, long enough to stop", () => {
  let hits = 0;
  for (const [seed, hard] of [[1, HARDEST], [2, HARDEST], [5, 0]]) for (const [wide, high] of [[1280, 800], [390, 844]]) {
    let cam = null, n = 0;
    const base = { ...MIX.run(seed, hard), countdown: 90 }, seen = new Map();
    clumsy(base, feel, 2, dice(seed), { tries: 1, most: 90, each(w) {
      if (!cam) { cam = createCamera(w.dog.x, w.dog.y); cam.scale = scaleFor(wide, high); }
      if (n++ % 2 === 0) cam.move(w.nap > 0 && w.nap < 0.33 ? { x: w.bed.x, y: w.bed.y - 70 } : cam.follow(w, wide, high, STEP * 2, false), wide, high, STEP * 2, w.nap > 0 ? 9 : 6, w.map.w * TILE);
      const inside = (p) => Math.abs(p.x - cam.x) < wide / cam.scale / 2 && Math.abs(p.y - cam.y) < high / cam.scale / 2;
      for (const t of w.things) if (t.end) seen.set(t, inside(t) ? (seen.get(t) || 0) + STEP : 0);
      for (const e of w.events) if (e.type === "hit" && e.more.by === "laser") { hits++; expect([seed, e.more.thing.id, seen.get(e.more.thing) > 0.55]).toEqual([seed, e.more.thing.id, true]); }
    } });
  }
  expect(hits).toBeGreaterThan(5);
}, 60000);

// ---- what they do to each other ----

const hall = (row, things, more = {}) => run.newWorld({ name: "hall", countdown: 9, acts: true, map: ["#".repeat(20), " ".repeat(20), " ".repeat(20), " ".repeat(20), row.padEnd(20), "#".repeat(20)], things: { S: { kind: "ship" }, ...things }, ...more }, feel);
const until = (w, so, input = still, most = 20) => { const seen = []; for (let i = 0; i < most / STEP && !so(w, seen); i++) { run.step(w, input); seen.push(...w.events.splice(0)); } return seen.map((e) => e.type); };

test("a vacuum swallows a pot and spits from then on, until somebody sits on it", () => {
  const w = hall("S         p  v", { p: { kind: "pot" }, v: { kind: "vacuum", left: 6, right: 3 } });
  const seen = until(w, (v) => v.things.every((t) => t.kind !== "pot"));
  expect(seen).toContain("swallow");
  const [vacuum] = w.rides;
  expect(vacuum.angry).toBe(true);
  // It rattles first, for most of a second, like the pot did.
  let rattled = null, spat = null;
  for (let i = 0; i < 6 / STEP && spat === null; i++) { run.step(w, still); for (const e of w.events.splice(0)) { if (e.type === "rattle") rattled = w.t; if (e.type === "spit") spat = w.t; } }
  expect(spat - rattled).toBeGreaterThan(0.7);
  // Sitting on it.
  Object.assign(w.dog, { x: vacuum.x, y: vacuum.top, grounded: true, ride: vacuum });
  w.blobs = [];
  expect(until(w, () => false, still, 8)).not.toContain("spit");
});

test("a robot that finds the dot stays in it, until the beam comes", () => {
  const w = hall("S      r", { r: { kind: "robot", left: 1, right: 6, dir: 1 }, l: { kind: "laser", aim: "down" } });
  // The laser hangs over its way.
  const map = [...w.base.map];
  map[1] = "          l         ";
  const v = run.newWorld({ ...w.base, map }, feel), seen = until(v, (u) => u.things.some((t) => t.broken));
  expect(seen.filter((e) => e === "awe" || e === "zap")).toEqual(["awe", "zap"]);
  const robot = v.things.find((t) => t.kind === "robot");
  expect(Math.abs(robot.x - 10.5 * TILE)).toBeLessThan(1);
});

test("on ice he slides on, what is hot melts it, and round one has none", () => {
  const glide = (ice) => {
    const w = hall("S", {}, ice ? { ice: [[0, 19, 5]] } : {});
    until(w, (v) => v.dog.x > 6 * TILE, { ...still, x: 1 });
    const from = w.dog.x;
    until(w, (v) => v.dog.vx === 0 || v.dog.x > 18 * TILE);
    return w.dog.x - from;
  };
  expect(glide(true)).toBeGreaterThan(glide(false) * 5);
  const w = hall("S        p", { p: { kind: "pot" } }, { ice: [[0, 19, 5]] });
  expect(until(w, (v) => v.ice.size < 20)).toContain("melt");
  expect(defaultFeel().iceSpeed).toBeUndefined();
});

test("on the lawn water stops a mower, and a snake that is barked at takes the seat", () => {
  const numbers = fresh(LAWN, HARD.lawn(0)), only = (things) => lawn.newWorld(numbers, { yard: { ...YARD, acts: true, things } });
  const go = (w, bark, so) => { const seen = []; for (let i = 0; i < 12 / STEP && !so(w); i++) { lawn.step(w, { x: 0, to: null, cone: true, bark: bark(w) }); seen.push(...w.events.splice(0).map((e) => e.type)); } return seen; };
  const mower = { kind: "mower", round: 12, from: 0, route: [[70, 190], [370, 190]] };
  const wet = only([mower, { kind: "burst", x: 30, at: 190, dir: 1, far: 380, round: 8, on: 4, from: 0 }]);
  expect(go(wet, () => false, (w) => lawn.stalled(w.mowers[0], w.beat))).toContain("stall");
  const at = lawn.mowerAt(wet.mowers[0], wet.beat).x;
  go(wet, () => false, (w) => w.beat > wet.mowers[0].until - 0.5);
  expect(lawn.mowerAt(wet.mowers[0], wet.beat).x).toBeCloseTo(at, 5);
  const driven = only([mower, { kind: "lie", x: 220, at: 160, half: 60 }]);
  expect(go(driven, (w) => w.t % 1 > 0.5, (w) => !w.mowers.length)).toContain("drive");
});

test("every text that round two's maps ask for is there", () => {
  const { texts, base, yard } = makeRound(2, 3, {}), names = [...base.signs.map((s) => s[2]), ...base.notices.map((n) => n.say), ...Object.values(base.things).map((t) => t.say), ...yard.signs.map((s) => s.text)];
  for (const what of names) if (typeof what === "string") expect([what, rowsOf(texts, what).length > 0]).toEqual([what, true]);
});
