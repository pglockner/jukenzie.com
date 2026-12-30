// Only what could quietly break: that nothing hurts unseen or without notice,
// that a hit costs what it should, and that the wave can be won.
import { expect, test } from "bun:test";
import { BED, FIELD } from "../../let-slip/wave/field.js";
import { FEEL, FEELS } from "../../let-slip/wave/feel.js";
import { createWave } from "../../let-slip/wave/stage.js";
import { viewOf } from "../../let-slip/shared/view.js";
import { CART, newWorld, step, tryAgain } from "../../let-slip/wave/world.js";
import { HARD, HARDEST } from "../../let-slip/rounds/hard.js";
import { MIX } from "../../let-slip/rounds/index.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { INK } from "../../let-slip/shared/colors.js";
import { noSound, paperPen } from "./pen.js";
import { dice } from "./random.js";
import { conePlayer, sweeper, wavePlayer } from "./wave.players.js";

const feel = fresh(FEEL), idle = { x: 0, to: null, bark: false, cone: false };
// Phones held both ways (the first is the smallest one), a tablet, laptops, a tower.
const VIEWS = [[320, 568], [568, 320], [390, 844], [844, 390], [768, 1024], [1280, 800], [1920, 1080], [400, 1200], [800, 700]];
const play = (world, input, so, most = 200) => {
  for (let i = 0; i < most / STEP && !so(world); i++) { world.events.length = 0; step(world, typeof input === "function" ? input(world) : input); }
  return world;
};

test("all of the field is in the picture, whatever its shape", () => {
  for (const [w, h] of VIEWS) {
    const v = viewOf(w, h), x = (at) => w / 2 + (at - v.x) * v.scale, y = (at) => h / 2 + (at - v.y) * v.scale;
    for (const [is, most] of [[x(0), w], [x(FIELD.w), w], [y(0), h], [y(FIELD.h), h]]) {
      expect(is).toBeGreaterThanOrEqual(-0.01);
      expect(is).toBeLessThanOrEqual(most + 0.01);
    }
  }
});

// In the first meeting, and in three mixed ones as hard as they get.
const mixed = (n) => ({ plan: MIX.wave(n + 1, HARDEST), feel: fresh(FEEL, HARD.wave(HARDEST)) });
for (const [name, waveOf] of [["the first meeting", () => ({ feel })], ["mixed meetings", mixed]])
test(`${name}: whatever hits was drawn in red, inside the picture, for most of a second before`, () => {
  const kinds = new Set();
  for (const [n, [w, h]] of [VIEWS[0], VIEWS[3], VIEWS[5]].entries()) {
    const pen = paperPen(w, h), wave = createWave({ pen, sound: noSound, ...waveOf(n), alone: true, done() {} });
    const move = n % 2 ? sweeper(dice(n)) : () => idle, seen = new Map();
    wave.start();
    wave.world.naps = 6;
    for (let i = 0; i < 50 * 60 && wave.state === "play"; i++) {
      const world = wave.world;
      for (let k = 0; k < 2; k++) {
        const { x, bark } = move(world);
        const was = world.nap;
        wave.step({ x, at: null, drag: 0, finger: false, jump: !!bark, down: false });
        if (was <= 0 && world.nap > 0) {
          const it = [...world.shots, ...world.aliens].filter((t) => Math.hypot(t.x - world.bed.x, t.y - BED.y) < 48);
          const longest = Math.max(...it.map((t) => seen.get(t) || 0));
          expect(longest / 60).toBeGreaterThan(0.7);
          kinds.add(it.some((t) => t.vy) ? "point" : "alien");
        }
      }
      if (wave.world.nap > 0) continue;
      wave.draw(1, 1 / 60);
      const v = viewOf(w, h);
      for (const t of [...world.shots, ...world.aliens.filter((a) => a.state === "dive")]) {
        const x = w / 2 + (t.x - v.x) * v.scale, y = h / 2 + (t.y - v.y) * v.scale, near = 22 * v.scale;
        const there = x > 0 && x < w && y > 0 && y < h && pen.lines.some((l) => l.ink === INK.laser && Math.abs(l.ax - x) < near && Math.abs(l.ay - y) < near);
        if (there) seen.set(t, (seen.get(t) || 0) + 1); else seen.delete(t);
      }
    }
  }
  expect([...kinds].sort()).toEqual(["alien", "point"]);
});

// The stage itself, played with keys: hold them for so many seconds.
function staged(start) {
  const wave = createWave({ pen: paperPen(1280, 800), sound: noSound, feel, alone: false, done() {} });
  wave.start(start);
  const hold = (seconds, keys = {}, each = () => {}) => {
    for (let i = 0; i < seconds / STEP && wave.state === "play"; i++) {
      wave.step({ x: 0, at: null, drag: 0, finger: false, jump: false, down: false, ...keys });
      if (i % 2) wave.draw(1, 1 / 60);
      each(wave.world);
    }
  };
  return { wave, hold };
}

test("coming from the flight, nothing can hurt until the player has barked", () => {
  const { wave, hold } = staged({ naps: 3 });
  // The key still held from the flight, or from leaving a pause, is no answer.
  hold(3, { jump: true });
  hold(1);
  wave.pause();
  wave.resume();
  hold(1, { jump: true });
  const calm = (w) => {
    expect(w.shots.length + w.hits).toBe(0);
    expect(w.aliens.every((a) => ["away", "arrive", "home", "rank"].includes(a.state))).toBe(true);
  };
  for (const keys of [{}, { x: 1 }, { down: true }, { x: -1 }, {}]) hold(12, keys, calm);
  expect(wave.world.open).toBe(false);
  hold(0.1, { jump: true });
  expect(wave.world.open).toBe(true);
  hold(12);
  expect(wave.world.aliens.length).toBeGreaterThan(10);
});

test("a hint stays until the thing has been done, however long that takes", () => {
  const { wave, hold } = staged({ naps: 99 });
  hold(2);
  hold(0.1, { jump: true });
  hold(1, { x: 1 });
  expect(wave.hints).toEqual(["cone"]);
  hold(60);
  expect(wave.hints).toEqual(["cone"]);
  hold(0.1, { down: true });
  expect(wave.hints).toEqual([]);
});

test("the first bullet point costs nothing, and the cone sends it back to its author", () => {
  const first = (w) => w.shots[0]?.draft;
  // Ignored, it lands on the bed, and that was that.
  const w = play(newWorld(feel), idle, first);
  let noted = 0;
  play(w, idle, (v) => { noted += v.events.filter((e) => e.type === "noted").length; return !v.shots.length; }, 8);
  expect([noted, w.hits, w.nap]).toEqual([1, 0, 0]);
  // The cone lasts for all of the fall, even when it's put on at once.
  const v = play(newWorld(feel), idle, first), { from } = v.shots[0];
  play(v, { ...idle, cone: true }, (q) => !q.shots.length, 8);
  expect(v.aliens.includes(from)).toBe(false);
});

test("nobody leaves the ranks without holding up a hand first", () => {
  const up = new Map(), w = newWorld(feel, { naps: 99 });
  let dives = 0;
  play(w, idle, (v) => {
    for (const e of v.events) {
      if (e.type === "hand") up.set(e.more, v.t);
      if (e.type === "dive") { dives++; expect(v.t - up.get(e.more)).toBeGreaterThan(feel.hand - 0.05); }
    }
    return v.t > 60;
  });
  expect(dives).toBeGreaterThan(15);
});

test("a hit costs one nap, then nothing can happen for a moment; without naps it is over", () => {
  const w = play(newWorld(feel, { naps: 1 }), idle, (v) => v.nap > 0);
  play(w, idle, (v) => v.nap <= 0);
  expect([w.phase, w.naps]).toEqual(["on", 0]);
  // Even right under a bullet point, just awake.
  w.shots = [{ x: w.bed.x, y: BED.top - 40, vx: 0, vy: 165 }];
  play(w, idle, () => false, 1.4);
  expect(w.hits).toBe(1);
  play(w, idle, (v) => v.phase !== "on");
  expect(w.phase).toBe("lost");
});

test("whoever has left the meeting is still gone at the next try", () => {
  const w = play(newWorld(feel, { naps: 0 }), sweeper(dice(3)), (v) => v.phase !== "on");
  expect(w.phase).toBe("lost");
  const again = tryAgain(w);
  expect(again.aliens.length).toBe(w.aliens.length);
  expect(again.item).toBe(w.item);
  expect(again.naps).toBeGreaterThan(0);
});

test("the cone sends a bullet point back to whoever wrote it, until it is used up", () => {
  const w = newWorld(feel, { draft: false });
  play(w, idle, (v) => v.beat > 6);
  const author = w.aliens.find((a) => a.kind === "member" && a.state === "rank");
  w.shots = [{ x: w.bed.x, y: BED.top - 60, vx: 0, vy: 165 }];
  play(w, { ...idle, cone: true }, (v) => v.shots[0].back, 1);
  expect(w.shots[0].vy).toBeLessThan(0);
  Object.assign(w.shots[0], { x: author.x, y: author.y + 40, vx: 0 });
  play(w, { ...idle, cone: true }, (v) => !v.aliens.includes(author), 1);
  expect(w.aliens.includes(author)).toBe(false);
  play(w, { ...idle, cone: true, bark: true }, (v) => !v.cone.up, 3);
  expect(w.cone.up).toBe(false);
  play(w, { ...idle, cone: true }, (v) => v.cone.up, 6);
  expect(w.cone.up).toBe(false); // held on: it has to be let go of first
});

test("a short press costs as much of the cone as a long one, and a press too early is answered", () => {
  const w = play(newWorld(feel, { open: false }), { ...idle, cone: true }, (v) => v.t > 0.1);
  let up = 0, early = 0;
  // Pressed five times a second, as if to live in it.
  play(w, (v) => ({ ...idle, cone: v.t % 0.2 < 0.1 }), (v) => {
    if (v.cone.up) up++;
    early += v.events.filter((e) => e.type === "notyet").length;
    return v.t > 20;
  });
  expect(up * STEP).toBeLessThan(0.6);
  expect(early).toBeGreaterThan(50);
});

test("what lands on the snack cart all comes down again, and a diver takes a cookie instead", () => {
  const w = play(newWorld(feel, { draft: false }), idle, (v) => v.beat > 6), [from, diver] = w.aliens.filter((a) => a.kind === "member");
  w.cart = { x: 200, y: CART.y, way: 1, waits: 0, load: [], tips: null, rolled: 0 };
  w.shots = [0, 1, 2].map((i) => ({ x: 200 + i * 6, y: 200 - i * 30, vx: 0, vy: 165, back: false, from }));
  play(w, idle, (v) => v.cart.load.length === 3, 3);
  expect(w.shots.length).toBe(0);
  play(w, idle, (v) => !v.cart.load.length, 3);
  expect(w.shots.length).toBe(3);
  Object.assign(diver, { state: "dive", s: 0, path: { long: 999, at: () => [w.cart.x, w.cart.y] } });
  step(w, idle);
  expect(diver.state).toBe("home");
});

test("the wave costs somebody who plays by hand about a nap in round one, and later it can be lost", () => {
  const cost = (round) => {
    const hits = [];
    for (let seed = 1; seed <= 40; seed++) {
      const set = round > 1 ? { plan: MIX.wave(seed, HARDEST), feel: fresh(FEEL, HARD.wave(HARDEST)) } : { plan: {}, feel };
      hits.push(play(newWorld(set.feel, { ...set.plan, naps: 99, draft: round < 2 }), conePlayer(dice(seed)), (v) => v.phase !== "on").hits);
    }
    return { naps: hits.reduce((a, b) => a + b) / 40, nights: hits.filter((h) => h > 3).length / 40 };
  };
  const first = cost(1), last = cost(5);
  expect(first.naps).toBeGreaterThan(0.6);
  expect(first.naps).toBeLessThan(1.7);
  expect(first.nights).toBeLessThan(0.1);
  expect(last.nights).toBeGreaterThan(0.15);
  expect(last.nights).toBeLessThan(0.6);
});

test("a clumsy player wins the wave with three naps, in any voice", () => {
  for (const voice of Object.keys(FEELS)) {
    let won = 0;
    for (let seed = 0; seed < 20; seed++) {
      const w = newWorld(fresh(FEEL, FEELS[voice]), { naps: 3 });
      play(w, wavePlayer(2, dice(seed)), (v) => v.phase !== "on");
      if (w.phase === "won") won++;
    }
    expect(won).toBeGreaterThan(16);
  }
});
