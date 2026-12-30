// Only what could quietly break: that nothing hurts unseen or without notice,
// that a hit costs what it should, and that the way down and the landing can be
// won, in any rhythm.
import { expect, test } from "bun:test";
import { BED, FIELD } from "../../let-slip/lawn/field.js";
import { FEEL } from "../../let-slip/lawn/feel.js";
import { createLawn } from "../../let-slip/lawn/stage.js";
import { headOf, jetAt, mowerAt, newWorld, step, tryAgain } from "../../let-slip/lawn/world.js";
import { YARD } from "../../let-slip/lawn/yard.js";
import { FEEL as LANDING } from "../../let-slip/landing/feel.js";
import { createLanding } from "../../let-slip/landing/stage.js";
import { HARD, HARDEST } from "../../let-slip/rounds/hard.js";
import { MIX } from "../../let-slip/rounds/index.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { INK } from "../../let-slip/shared/colors.js";
import { viewOf } from "../../let-slip/shared/view.js";
import { lawnPlayer, straight, sweeper } from "./lawn.players.js";
import { noSound, paperPen } from "./pen.js";
import { dice } from "./random.js";

const feel = fresh(FEEL), idle = { x: 0, to: null, bark: false, cone: false };
const keys = (more = {}) => ({ x: 0, at: null, drag: 0, taps: 0, finger: false, jump: false, down: false, ...more });
const play = (world, input, so, most = 120) => {
  for (let i = 0; i < most / STEP && !so(world); i++) { world.events.length = 0; step(world, typeof input === "function" ? input(world) : input); }
  return world;
};

// On the first lawn, and on three mixed ones as hard as they get.
const mixed = (n) => ({ yard: MIX.lawn(n + 1, HARDEST), feel: fresh(FEEL, HARD.lawn(HARDEST)) });
for (const [name, lawnOf] of [["the first lawn", () => ({ feel })], ["mixed lawns", mixed]])
test(`${name}: whatever hits was drawn, whole and inside the picture, for most of a second before`, () => {
  const kinds = new Set();
  for (const [n, [w, h]] of [[320, 568], [844, 390], [1280, 800]].entries()) {
    const pen = paperPen(w, h), lawn = createLawn({ pen, sound: noSound, ...lawnOf(n), alone: true, done() {} }), seen = new Map();
    const move = n % 2 ? sweeper(dice(n)) : straight();
    lawn.start();
    lawn.world.naps = 99;
    const v = viewOf(w, h), X = (x) => w / 2 + (x - v.x) * v.scale, Y = (at) => h / 2 + (BED.y + at - lawn.world.way - v.y) * v.scale;
    // Is there a line of such a color at this spot, and is the spot on the screen?
    const inked = (x, at, inks, far = 15) => {
      const px = X(x), py = Y(at), near = far * v.scale;
      return px > -1 && px < w + 1 && py > -1 && py < h + 1 && pen.lines.some((l) => inks.includes(l.ink) && Math.hypot(l.ax - px, l.ay - py) < near);
    };
    const along = (x1, a1, x2, a2, inks) => Array.from({ length: 9 }, (_, i) => i / 8).every((k) => inked(x1 + (x2 - x1) * k, a1 + (a2 - a1) * k, inks));
    const shows = {
      // Its source and all of it down to the top of the field: what lies behind the bed may stick out there.
      sprinkler(j) {
        const q = jetAt(j, lawn.world.beat), top = lawn.world.way - BED.y + 4, k = q.at2 < top ? Math.max(0, (q.at - top) / (q.at - q.at2)) : 1;
        return along(q.x, q.at, q.x + (q.x2 - q.x) * k, q.at + (q.at2 - q.at) * k, [INK.water, INK.white, INK.ice]);
      },
      mower(m) { const q = mowerAt(m, lawn.world.beat); return inked(q.x, q.at, [INK.laser], 26); },
      // Itself, and before it strikes also where to.
      snake(s) {
        if (s.kind === "lie") return along(s.x - s.half, s.at, s.x + s.half, s.at, [INK.purple]);
        const to = s.state === "rear" ? s.aim : headOf(s);
        return inked(s.x, s.at, [INK.purple, INK.gold]) && (s.state !== "rear" || !s.aim || along(s.x, s.at, to.x, to.at, [INK.laser, INK.purple, INK.gold]));
      },
    };
    for (let i = 0; i < 90 * 60 && lawn.state === "play"; i++) {
      const world = lawn.world;
      for (let k = 0; k < 2; k++) {
        const { x, bark } = move(world), was = world.nap;
        let hit = null;
        const { emit } = world;
        world.emit = function (type, ...rest) { if (type === "hit") hit = rest[2]; emit.call(this, type, ...rest); };
        lawn.step(keys({ x, jump: bark }));
        world.emit = emit;
        if (was <= 0 && hit) { expect((seen.get(hit.thing) || 0) / 60).toBeGreaterThan(0.7); kinds.add(hit.by); }
      }
      if (world.nap > 0) continue;
      lawn.draw(1, 1 / 60);
      for (const [by, list] of [["sprinkler", world.jets], ["mower", world.mowers], ["snake", world.snakes.filter((s) => s.state !== "leave")]]) {
        for (const t of list) seen.set(t, shows[by](t) ? (seen.get(t) || 0) + 1 : 0);
      }
    }
    expect(lawn.state).toBe("won");
  }
  expect([...kinds].sort()).toEqual(["mower", "snake", "sprinkler"]);
}, 20000);

test("no jet starts without a beat of notice, and none reaches over the fence", () => {
  for (const j of YARD.things.filter((t) => t.round && !t.route)) for (let beat = 0; beat < j.round; beat += 0.05) {
    const now = jetAt(j, beat);
    for (const x of [now.x, now.x2]) { expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(FIELD.w); }
    if (now.on && !jetAt(j, beat - 0.05).on) expect(jetAt(j, beat - 0.9).soon + jetAt(j, beat - 0.1).soon).toBeGreaterThan(0.9);
  }
});

// The stage itself, played with keys: hold them for so many seconds.
function staged(start, done = () => {}) {
  const lawn = createLawn({ pen: paperPen(1280, 800), sound: noSound, feel, alone: false, done });
  lawn.start(start);
  const hold = (seconds, more = {}) => {
    for (let i = 0; i < seconds / STEP && lawn.state === "play"; i++) { lawn.step(keys(more)); if (i % 4 === 0) lawn.draw(1, 1 / 30); }
  };
  return { lawn, hold };
}

test("coming from the wave, the gate stays shut until the player has barked", () => {
  const { lawn, hold } = staged({ naps: 3 });
  // The key still held from the wave, or from leaving a pause, is no bark.
  hold(3, { jump: true });
  hold(1);
  lawn.pause();
  lawn.resume();
  hold(1, { jump: true });
  for (const more of [{}, { x: 1 }, { down: true }, { x: -1 }]) hold(10, more);
  expect([lawn.world.open, lawn.world.way, lawn.world.beat, lawn.world.hits]).toEqual([false, 0, 0, 0]);
  hold(0.1, { jump: true });
  hold(1);
  expect(lawn.world.open).toBe(true);
  expect(lawn.world.way).toBeGreaterThan(50);
});

test("the cone's hint stays until the cone has been worn", () => {
  const { lawn, hold } = staged({ naps: 99 });
  hold(1.2);
  hold(0.1, { jump: true });
  hold(1, { x: 1 });
  hold(30);
  expect(lawn.hints).toEqual(["cone"]);
  hold(0.1, { down: true });
  expect(lawn.hints).toEqual([]);
});

test("a snake shows for a second that it will strike, and a bark in that time ends it", () => {
  const only = { ...YARD, things: [{ kind: "coil", x: 150, at: 400 }] };
  const w = play(newWorld(feel, { yard: only }), idle, (v) => v.snakes[0].state === "rear"), from = w.t;
  play(w, idle, (v) => v.snakes[0].state === "strike");
  expect(w.t - from).toBeGreaterThan(feel.snakeRears - 0.05);
  play(w, idle, (v) => v.nap > 0, 1);
  expect(w.hits).toBe(1);
  // The same again, but the player barks at the last moment but one.
  const v = play(newWorld(feel, { yard: only }), idle, (q) => q.snakes[0].state === "rear");
  play(v, idle, () => false, feel.snakeRears - 0.45);
  play(v, { ...idle, bark: true }, () => false, 0.1);
  play(v, idle, (q) => q.phase !== "on");
  expect([v.phase, v.hits]).toEqual(["home", 0]);
});

test("one press is one bark", () => {
  const w = newWorld(feel);
  let barks = 0;
  const count = (v) => { barks += v.events.filter((e) => e.type === "bark").length; return false; };
  play(w, idle, count, 0.1);
  play(w, { ...idle, bark: true }, count, 3);
  expect(barks).toBe(1);
});

test("a hit costs one nap, and the moment after it never ends inside of something", () => {
  // A snake that goes all the way across, and a player who stops on top of it.
  const only = { ...YARD, things: [{ kind: "lie", x: 220, at: 300, half: 200 }] };
  const w = play(newWorld(feel, { yard: only, naps: 1 }), idle, (v) => v.nap > 0);
  play(w, { ...idle, cone: true }, (v) => v.nap <= 0);
  expect([w.phase, w.naps]).toEqual(["on", 0]);
  play(w, { ...idle, cone: true }, () => false, 2.5);
  expect([w.hits, w.grace > 0]).toEqual([1, true]);
  play(w, idle, (v) => v.phase !== "on");
  expect([w.phase, w.hits]).toEqual(["home", 1]);
});

test("without naps it goes on from the same part, and whoever has left is gone", () => {
  const w = newWorld(feel, { naps: 0, part: 1 });
  play(w, { ...idle, bark: false }, (v) => v.snakes.some((s) => s.at - v.way < 170 && s.at > v.way));
  play(w, { ...idle, bark: true }, () => false, 0.5);
  const left = w.snakes.filter((s) => s.state !== "leave").length;
  play(w, idle, (v) => v.phase === "lost");
  const again = tryAgain(w);
  expect([again.part, again.way]).toEqual([w.part, YARD.parts[w.part].at]);
  expect(again.snakes.length).toBe(left);
  expect(left).toBeLessThan(YARD.things.filter((t) => t.kind === "lie" || t.kind === "coil").length);
  expect(again.naps).toBeGreaterThan(0);
});

test("a careful player gets down without a scratch, whatever the beat is when a part begins", () => {
  for (let part = 0; part < YARD.parts.length; part++) for (let beat = 0; beat < 16; beat += 2) {
    const w = Object.assign(newWorld(feel, { part }), { beat }), end = YARD.parts[part + 1]?.at ?? YARD.long;
    play(w, lawnPlayer(0, dice(beat)), (v) => v.way >= end || v.hits);
    expect([part, beat, w.hits]).toEqual([part, beat, 0]);
  }
}, 20000);

test("a clumsy player gets down with three naps; without looking nobody does", () => {
  let won = 0;
  for (let seed = 0; seed < 20; seed++) if (play(newWorld(feel), lawnPlayer(2, dice(seed)), (v) => v.phase !== "on").phase === "home") won++;
  expect(won).toBeGreaterThan(17);
  expect(play(newWorld(feel), idle, (v) => v.phase !== "on").phase).toBe("lost");
}, 20000);

// ---- the landing ----

function landed(done = () => {}) {
  const numbers = fresh(LANDING), landing = createLanding({ pen: paperPen(390, 844), sound: noSound, feel: numbers, alone: false, done });
  landing.start({ naps: 2 });
  const until = (so, more = {}, most = 20) => { for (let i = 0; i < most / STEP && !so(landing.world); i++) { landing.step(keys(more)); if (i % 2) landing.draw(1, 1 / 60); } };
  const press = () => { until(() => false, { jump: true }, 0.05); until(() => false, {}, 0.05); };
  return { landing, until, press, numbers };
}

test("the bed lies down on the third turn only, near enough is enough, and it costs no nap", () => {
  const handed = [], { landing, until, press, numbers } = landed((more) => handed.push(more));
  // A key held from the lawn, and a press too soon, mean nothing.
  until((w) => w.angle > 300, { jump: true });
  until((w) => w.angle > 355);
  press();
  until((w) => w.angle > 600);
  press();
  expect(landing.world.phase).toBe("turn");
  // Too early on the third: a sigh, and three more.
  until((w) => w.angle > 1080 - numbers.close - 40);
  press();
  expect([landing.world.phase, landing.world.misses]).toEqual(["sigh", 1]);
  until((w) => w.phase === "turn");
  expect(landing.world.angle).toBeLessThan(5);
  // Not at all: the same.
  until((w) => w.phase === "sigh");
  expect(landing.world.misses).toBe(2);
  until((w) => w.phase === "turn");
  until((w) => w.angle > 1080 + 20);
  press();
  expect([landing.world.phase, landing.world.lovely]).toEqual(["down", false]);
  until(() => handed.length > 0);
  expect(handed).toEqual([{ naps: 2 }]);
});

test("what is left of the naps goes along from the lawn to the landing", () => {
  const handed = [], { lawn } = staged({ naps: 4 }, (more) => handed.push(more)), move = lawnPlayer(0, dice(1));
  for (let i = 0; i < 90 / STEP && !handed.length; i++) {
    const { x, bark, cone } = move(lawn.world);
    lawn.step(keys({ x, jump: lawn.world.open ? bark : lawn.world.t > 1.5, down: cone }));
    if (i % 4 === 0) lawn.draw(1, 1 / 30);
  }
  expect(handed).toEqual([{ naps: 4 - lawn.world.hits }]);
});
