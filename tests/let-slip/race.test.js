// The race through the hose. What could quietly break: that everybody gets through,
// however badly it goes, that one sees in time what is in the way, and that it leads
// from the bang outside the last base to the cushion.
import { expect, test } from "bun:test";
import { drawRivals, xOf } from "../../let-slip/race/art.js";
import { slopeAt } from "../../let-slip/race/course.js";
import { FEEL } from "../../let-slip/race/feel.js";
import { newHome, stepHome } from "../../let-slip/race/home.js";
import { lineUp } from "../../let-slip/race/rivals.js";
import { createRace } from "../../let-slip/race/stage.js";
import { newWorld, step } from "../../let-slip/race/world.js";
import { HARD, HARDEST } from "../../let-slip/rounds/hard.js";
import { makeRound, MIX } from "../../let-slip/rounds/index.js";
import { EVERY, FEEL as PAWS } from "../../let-slip/run/feel.js";
import { drawChair } from "../../let-slip/run/scene.js";
import { createRun } from "../../let-slip/run/stage.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { createAway } from "../../let-slip/shared/away.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { inputOf } from "./keys.js";
import { noSound, paperPen } from "./pen.js";
import { racePlayer, through } from "./race.players.js";
import { dice } from "./random.js";
import { careful } from "./run.players.js";

const none = { x: 0, at: null, drag: 0, taps: 0, finger: false, jump: false, down: false };
const feelOf = (hard) => fresh(FEEL, HARD.race(hard));

test("whoever never jumps, and whoever only holds the key, gets through as well, though not without a nap", () => {
  let naps = 0;
  for (const hard of [1, HARDEST]) for (let seed = 1; seed <= 20; seed++) for (const jump of [false, true]) {
    const w = through(MIX.race(seed, hard), feelOf(hard), () => ({ x: 0, jump }), 120);
    expect([hard, seed, jump, w.phase]).toEqual([hard, seed, jump, "won"]);
    expect(w.place).toBeGreaterThan(0);
    naps += w.naps;
  }
  expect(naps).toBeGreaterThan(80); // the vacuum means it
});

test("somebody clumsy lands on the chair again more often than not, and gets through at the first or second try", () => {
  const all = Array.from({ length: 60 }, (_, n) => through(MIX.race(n + 1, 1), feelOf(1), racePlayer(3, dice(n))));
  const sum = (f) => all.reduce((a, w) => a + f(w), 0);
  expect(sum((w) => w.landed) / sum((w) => w.jumps)).toBeGreaterThan(0.55);
  expect(all.filter((w) => w.naps < 2).length).toBeGreaterThan(50);
});

test("whatever is in the way is in the picture for a second before he is there", () => {
  for (const [w, h] of [[1280, 800], [390, 844], [844, 390], [2560, 1300]]) {
    const pen = paperPen(w, h), course = MIX.race(5, HARDEST), stage = createRace({ pen, sound: noSound, feel: feelOf(HARDEST), alone: true, done() {}, course, texts: makeRound(5, 5, {}).texts.race });
    const seen = new Map(), late = [], play = racePlayer(1, dice(4));
    stage.start();
    for (let i = 0; stage.state === "play" && i < 120 / STEP; i++) {
      const { x, jump } = play(stage.world);
      stage.step({ ...none, x: -x, jump });
      if (i % 4 === 0) stage.draw(1, 4 * STEP);
      for (const t of course.things) {
        const edge = stage.cam.x - w / stage.cam.scale / 2; // it goes to the left
        if (!seen.has(t) && -(t.s + t.half) > edge) seen.set(t, stage.world.t);
        if (!t.done && stage.world.dog.s > t.s - t.half) { t.done = true; if (stage.world.t - seen.get(t) < 1 || !seen.has(t)) late.push([w, h, t.kind, Math.round(t.s), stage.world.t - seen.get(t)]); }
      }
    }
    expect(stage.state).toBe("won");
    expect(late).toEqual([]);
  }
});

test("the vacuum is in the picture for a second before it has him", () => {
  for (const [w, h] of [[1280, 800], [390, 844]]) {
    // A chair that doesn't wait: there is no getting back to it.
    const pen = paperPen(w, h), feel = { ...feelOf(HARDEST), waits: -200, catches: 0, helps: 0 }, stage = createRace({ pen, sound: noSound, feel, alone: true, done() {}, course: MIX.race(5, HARDEST), texts: makeRound(5, 5, {}).texts.race });
    let since = null;
    stage.start();
    for (let i = 0; !stage.world.naps && i < 60 / STEP; i++) {
      stage.step({ ...none, jump: i === 60 });
      if (i % 4 === 0) stage.draw(1, 4 * STEP);
      if (-stage.world.vacuum.s > stage.cam.x + w / stage.cam.scale / 2) since = null; else since ??= stage.world.t;
    }
    expect([w, stage.world.naps, stage.world.t - since > 1]).toEqual([w, 1, true]);
  }
});

// A good player who leans forward all the way and jumps for fun, and what is in the
// picture meanwhile: a laptop and an upright phone show as much of the way.
function forFun(seed, hard, clumsy, fun = true) {
  const w = newWorld(MIX.race(seed, hard), feelOf(hard), fresh(PAWS)), play = racePlayer(clumsy, dice(seed)), near = [0, 0, 0], all = [0, 0, 0];
  for (let tap = 0; w.phase === "on" && w.t < 200;) {
    const input = play(w);
    if (fun) { tap -= STEP; if (tap < -1.5 && w.dog.on) tap = 0.15; if (tap > 0) input.jump = true; }
    step(w, { x: fun && w.dog.on ? 1 : 0, jump: input.jump });
    w.events.length = 0;
    if (w.nap > 0) continue;
    const third = Math.min(2, Math.floor(w.dog.s / w.course.long * 3)), mid = w.dog.s + 0.27 * 800 + w.dog.v / 9;
    all[third]++;
    if (w.rivals.some((r) => !r.gone && !r.inside && Math.abs(r.s - mid) < 390)) near[third]++;
  }
  return { w, near: near.map((n, i) => n / all[i]) };
}

test("the others stay with somebody fast, all the way down", () => {
  for (const hard of [1, HARDEST]) {
    const all = Array.from({ length: 20 }, (_, n) => forFun(n + 1, hard, 0.4).near);
    for (const third of [0, 1, 2]) expect([hard, third, all.reduce((a, near) => a + near[third], 0) / all.length > 0.9]).toEqual([hard, third, true]);
  }
});

test("who isn't in the picture catches up, or waits, much faster than anybody in it", () => {
  // How much nearer somebody alone with him comes in a second, on a way with nothing on it.
  const nearer = (from, to) => {
    const w = newWorld(MIX.race(3, 1), feelOf(1), fresh(PAWS)), [r] = w.rivals;
    w.course = { ...w.course, things: [], curbs: [] };
    for (let i = 0; i < 2 / STEP; i++) step(w, none);
    w.rivals.length = 1;
    Object.assign(r, { s: w.dog.s + from, v: w.dog.v, stops: 0, out: null, gone: false, shy: 9 });
    let t = 0;
    for (; t < 20 && Math.sign(from) * (r.s - w.dog.s - to) > 0; t += STEP) { w.vacuum.s = w.dog.s - 3000; step(w, none); }
    return Math.abs(from - to) / t;
  };
  const behind = [nearer(-700, -240), nearer(-200, -100)], ahead = [nearer(1500, 800), nearer(740, 590)];
  expect([behind[0] > 200, behind[1] > 80 && behind[1] < 130]).toEqual([true, true]);
  expect([ahead[0] > 150, ahead[1] < 80]).toEqual([true, true]);
});

// Which way up everybody is who is drawn, next to the floor.
function turns(w, calm = false) {
  const pen = paperPen(1280, 800), all = [], { at } = pen;
  pen.begin({ x: 0, y: 0, scale: 1 });
  let deep = 0;
  pen.at = (x, y, set, draw) => { if (!deep++) all.push(Math.abs((set.turn || 0) - Math.atan(slopeAt(w.course, -x)) * -1) > 0.01); at.call(pen, x, y, set, draw); deep--; };
  drawRivals(pen, w, 1, 0, calm, [-1e6, 1e6]);
  return all;
}

test("after a nap everybody is there again, on their feet, whatever the vacuum was doing with them", () => {
  const w = newWorld(MIX.race(4, 1), feelOf(1), fresh(PAWS)), [first, second, third] = w.rivals, upright = [false, false, false];
  for (let i = 0; i < 1 / STEP; i++) step(w, none);
  first.s = w.vacuum.s;
  for (let i = 0; i < 1.5 / STEP; i++) step(w, none);
  second.s = w.vacuum.s;
  for (let i = 0; i < 0.3 / STEP; i++) step(w, none);
  Object.assign(third, { run: true, stops: 1 });
  expect([!!first.out, second.gone, turns(w), turns(w, true)]).toEqual([true, true, [true, false], [false, false]]);
  w.nap = STEP / 2;
  step(w, none);
  expect([w.nap, turns(w)]).toEqual([0, upright]);
  // As at the start, but for what they are like.
  const now = lineUp(w.course, w.dog.s), own = ["luck", "turns", "goal", "good", "own"];
  for (const who of [...w.rivals, ...now]) for (const key of own) delete who[key];
  expect(w.rivals).toEqual(now);
});

test("who was good comes in first more often, and every place can happen", () => {
  const places = (clumsy) => Array.from({ length: 60 }, (_, n) => forFun(n + 1, 1, clumsy, false).w.place), good = places(0), messy = places(3), first = (all) => all.filter((n) => n === 1).length;
  expect(first(good)).toBeGreaterThan(first(messy) + 5);
  expect([...new Set([...good, ...messy])].sort()).toEqual([1, 2, 3, 4]);
});

test("whoever the vacuum swallows comes out again, over his head and in front of him", () => {
  const w = newWorld(MIX.race(4, 1), feelOf(1), fresh(PAWS)), [r] = w.rivals, seen = [];
  for (let i = 0; i < 1 / STEP; i++) step(w, { x: 0, jump: false });
  r.s = w.vacuum.s;
  let most = 0;
  for (let i = 0; i < 3 / STEP; i++) {
    // Just before that he gets back onto a chair that is a bit further on.
    if (r.out && r.out.t + STEP >= 1.5) w.dog.s = w.chair.s += 30;
    step(w, { x: 0, jump: false });
    if (r.out || seen.at(-1) === "spits") most = Math.max(most, r.s - r.ps);
    for (const e of w.events) if (e.more === r) seen.push(e.type);
    w.events.length = 0;
  }
  // No leap in the last moment.
  expect(most).toBeLessThan(12);
  expect(seen.slice(0, 3)).toEqual(["swallows", "spits", "spat"]);
  expect([r.gone, r.high, r.s > w.dog.s]).toEqual([false, 0, true]);
});

test("nobody's head is between him and the seat, and a jump over the line isn't counted", () => {
  const w = newWorld(MIX.race(4, 1), feelOf(1), fresh(PAWS)), [r] = w.rivals;
  for (let i = 0; i < 0.5 / STEP; i++) step(w, { x: 0, jump: false });
  for (let i = 0; !w.landed && i < 3 / STEP; i++) { Object.assign(r, { s: w.dog.s + 4, v: w.dog.v, shy: 0 }); step(w, { x: 0, jump: i < 10 }); }
  expect([w.jumps, w.landed, w.events.some((e) => e.type === "hops")]).toEqual([1, 1, false]);
  w.dog.held = false;
  for (let i = 0; i < 20; i++) step(w, { x: 0, jump: true });
  expect([w.jumps, w.dog.on]).toEqual([2, false]);
  w.course = { ...w.course, long: w.dog.s };
  step(w, { x: 0, jump: true });
  expect([w.phase, w.jumps, w.landed]).toEqual(["won", 1, 1]);
});

// Round three, from the switch to the bang; until: stops before that.
//   more: for createRun(); hops: he jumps on the last steps
function toTheBang(until = () => false, { hops = false, ...more } = {}) {
  const round = makeRound(3, 7, {}), feel = fresh(EVERY), pen = paperPen(1280, 800);
  const onward = () => createRace({ pen, sound: noSound, feel: feelOf(1), course: round.course, texts: round.texts.race, alone: false });
  const run = createRun({ pen, sound: noSound, base: round.base, feel, alone: false, done() {}, round: round.texts, number: 3, onward, ...more });
  const keys = careful(round.base, feel).path.flatMap(([n, held]) => Array(n).fill(inputOf(held)));
  run.start();
  run.draw(1, 1 / 60);
  for (let i = 0; !run.race && !until(run.world) && i < keys.length + 600; i++) run.step({ ...none, ...keys[i], ...(hops && run.world.phase === "out" && run.world.dog.x < 12 * 40 ? { x: -1, jump: true } : {}) });
  return { run, round, pen };
}

test("round three: it blows up with time left, he falls onto the chair, and rolls up to the cushion, with the naps from both", () => {
  const { run, round } = toTheBang();
  expect([run.race?.state, run.state, run.race.falling]).toEqual(["play", "play", true]);
  // A few steps before the cushion, outside.
  const off = run.world.dog.x - run.world.ship.x;
  expect([off > 100, run.world.dog.x < 13 * 40 - 40]).toEqual([true, true]);
  const left = run.world.left, before = run.world.t;
  expect(left).toBeGreaterThan(5);
  for (let i = 0; i < 40; i++) run.step({ ...none, x: 1, jump: i % 9 < 4 });
  // The ground comes loose from the door outward.
  const { lumps } = run.race.fall, loose = lumps.filter((l) => !l.inside).length;
  expect([loose > 0 && loose < lumps.length, lumps.findIndex((l) => l.inside)]).toEqual([true, loose]);
  for (let i = 0; i < 40; i++) run.step({ ...none, x: 1, jump: i % 9 < 4 });
  run.pause();
  const { t } = run.race.fall;
  run.step(none);
  expect([run.state, run.race.fall.t, run.race.falling]).toEqual(["pause", t, true]);
  run.resume();
  while (run.race.falling) run.step({ ...none, x: 1 });
  // From here on it is the race as it begins without a fall.
  const { dog, chair, vacuum, rivals, t: raced, naps } = run.race.world, begun = through(round.course, feelOf(1), () => ({ x: 0, jump: false }), 0);
  expect([dog, chair, vacuum, rivals, raced, naps]).toEqual([begun.dog, begun.chair, begun.vacuum, begun.rivals, 0, 0]);
  run.race.world.naps = 2;
  // Whoever presses everything all the time doesn't get past it.
  for (let i = 0; run.state === "play" && i < 120 / STEP; i++) { run.go(); run.step({ ...none, jump: i % 90 < 20 }); if (i % 6 === 0) run.draw(1, 1 / 20); }
  expect([run.state, run.race.home.phase]).toEqual(["won", "flies"]);
  expect(run.world.naps).toBeGreaterThan(1);
  expect([run.world.left === left, run.world.t > before + 20]).toEqual([true, true]);
  for (let i = 0; i < 100; i++) run.draw(1, 1 / 20);
});

test("it blows up in the middle of a jump, too", () => {
  const { run } = toTheBang(undefined, { hops: true });
  expect([run.race?.falling, run.world.dog.grounded, run.world.dog.x > 10 * 40]).toEqual([true, false, true]);
  while (run.race.falling) run.step({ ...none, x: -1, jump: true });
  expect([run.race.world.dog.on, run.race.world.jumps]).toEqual([true, 0]);
});

test("once he has taken off a pause or another tab changes nothing, on the card and on the way to the walk", () => {
  const { addEventListener: listen, document: page } = globalThis, on = {}, add = (type, f) => (on[type] ||= []).push(f), tell = (type) => on[type].forEach((f) => f());
  globalThis.addEventListener = add;
  globalThis.document = { hidden: false, addEventListener: add };
  try {
    for (const tail of [false, true]) {
      let over = 0;
      const { run, pen } = toTheBang(undefined, { tail, done: () => { over++; } }), clock = { running: true }, away = createAway({ stage: () => run, sound: noSound, clock });
      run.touch = true;
      while (run.race.falling) run.step(none);
      run.race.world.chair.s = run.race.world.dog.s = run.race.world.course.long;
      for (let i = 0; run.state !== "won" && i < 20 / STEP; i++) run.step(none);
      const { t } = run.race.home;
      run.pause();
      expect([tail, run.state, run.race.state]).toEqual([tail, "won", "won"]);
      tell("blur"); run.draw(1, 0); tell("focus");
      expect([tail, run.state, run.race.state, clock.running, away.still]).toEqual([tail, "won", "won", true, false]);
      for (let i = 0; i < 1 / STEP; i++) { run.step(none); if (i % 2) run.draw(1, 1 / 60); }
      pen.cornered = false;
      run.draw(1, 1 / 60);
      expect([run.race.home.t > t + 0.9, pen.cornered]).toEqual([true, false]);
      for (let i = 0; i < 4 * 60; i++) if (!over) run.draw(1, 1 / 60);
      expect([run.state, over]).toEqual(tail ? ["over", 1] : ["won", 0]);
    }
  } finally { globalThis.addEventListener = listen; globalThis.document = page; }
});

test("out of time a few steps before the bang is still out of time", () => {
  const { run } = toTheBang((w) => w.phase === "out" && w.dog.x < 13 * 40);
  run.world.left = STEP / 2;
  run.step({ ...none, x: -1 });
  expect([run.state, run.race]).toEqual(["lost", null]);
});

test("a nap after the fall starts in the race, and somebody clumsy still gets to the cushion", () => {
  const { run, round } = toTheBang(), play = racePlayer(3, dice(3));
  while (run.race.falling) run.step(none);
  // Off the chair, with the vacuum at his heels.
  Object.assign(run.race.world.dog, { on: false, foot: true });
  run.race.world.vacuum.s = run.race.world.dog.s - 20;
  run.race.world.chair.s += 200;
  run.step(none);
  while (run.race.world.nap > 0) run.step(none);
  expect([run.race.world.naps, run.race.falling, round.course.stops.includes(run.race.world.dog.s)]).toEqual([1, false, true]);
  for (let i = 0; run.state === "play" && i < 200 / STEP; i++) { const { jump } = play(run.race.world); run.step({ ...none, jump }); }
  expect(run.state).toBe("won");
});

test("whoever jumps over the line leaning forward gets the card too, once he has landed, and doesn't fly through it", () => {
  for (const [w, h] of [[402, 675], [844, 390], [1280, 800]]) for (const number of [3, 5]) for (const seed of [1, 2, 3, 5]) for (const before of [2, 20, 60]) {
    const pen = paperPen(w, h), r = makeRound(number, seed, {}), race = createRace({ pen, sound: noSound, feel: fresh(FEEL, r.feel?.race), course: r.course, texts: r.texts.race, alone: false, done() {} });
    let read = 0, through = 0;
    race.start({ late: true });
    while (race.state === "play") race.step({ ...none, x: -1, jump: race.world.dog.s > r.course.long - before });
    while (race.home.t < 3.3) {
      for (let i = 0; i < 6; i++) race.step(none);
      race.draw(1, 6 * STEP);
      const { words, view } = pen, { dog } = race.world, x = w / 2 + (xOf(dog.s) - view.x) * view.scale, y = h / 2 + (dog.y - 25 - view.y) * view.scale;
      if (words.length) read += 6 * STEP;
      if (words.some((l) => Math.min(l.ax, l.bx) < x + 12 && Math.max(l.ax, l.bx) > x - 12 && Math.min(l.ay, l.by) < y + 12 && Math.max(l.ay, l.by) > y - 12)) through++;
    }
    expect([w, number, seed, before, read > 2, through]).toEqual([w, number, seed, before, true, 0]);
  }
});

test("at the end nobody stops in front of the cushion, and the vacuum stays behind them all", () => {
  const course = MIX.race(3, 1);
  for (const from of [[-60, -200, -380], [30, -70, -900], [60, 140, 330], [250, 500, 850], [-300, 300, 700]]) {
    const world = newWorld(course, feelOf(1), fresh(PAWS)), at = course.long;
    Object.assign(world.dog, { s: at }); Object.assign(world.chair, { s: at, v: 400 });
    world.rivals.forEach((r, i) => Object.assign(r, { s: at + from[i], v: 420 }));
    world.vacuum.s = at - 1000;
    const home = newHome(world);
    for (let i = 0; i < 6 / STEP; i++) {
      stepHome(world, home);
      // By the time he is on it they are all past it, or will never be.
      if (home.phase === "flies") expect(world.rivals.every((r) => Math.abs(r.s - home.bed) > 90)).toBe(true);
    }
    // An upright phone shows 800 of the way: the end of the hose and all of them.
    expect([from, Math.max(...world.rivals.map((r) => r.s)) + 45 < course.long + 800]).toEqual([from, true]);
    expect([from, world.rivals.filter((r) => Math.abs(r.s - home.bed) < 100 || r.v || r.s < world.vacuum.s).length]).toEqual([from, 0]);
  }
});

test("at the end nobody stands behind a line of the cards, or half out of the picture", () => {
  const score = { row: 5, best: 5, won: () => true };
  for (const [w, h] of [[402, 650], [390, 844], [844, 390], [844, 330], [1280, 800]]) for (const from of [[-60, -150, -260], [60, 140, 260], [-300, 200, 600]]) for (const jumps of [false, true]) {
    const pen = paperPen(w, h), r = makeRound(5, 7, {}), run = createRun({ pen, sound: noSound, base: r.base, feel: fresh(EVERY), alone: false, done() {}, round: r.texts, number: 5, from: "hose", score, shown: true,
      onward: () => createRace({ pen, sound: noSound, feel: feelOf(1), course: r.course, texts: r.texts.race, alone: false }) });
    run.touch = h > w || h < 400;
    run.start();
    run.draw(1, 1 / 60);
    const { world } = run.race, { dog, chair, rivals } = world, at = world.course.long - 5, seen = [0, 0];
    dog.s = chair.s = at;
    chair.v = 420;
    if (jumps) Object.assign(dog, { on: false, v: 420, vy: -400 });
    rivals.forEach((r, i) => Object.assign(r, { s: at + from[i], v: 420 }));
    while (!(run.race.home?.t > 6.5)) {
      for (let i = 0; i < 6; i++) run.step(none);
      run.draw(1, 1 / 20);
      const { words, view } = pen, { t } = run.race.home || {}, last = t > 6;
      // While the first card is there, and once the second one stands still.
      if (!words.length || !(t > 0.5 && t < 3.1 || last)) continue;
      seen[+last]++;
      const box = (ls, f = (x, y) => [x, y]) => { const p = ls.flatMap((l) => [f(l.ax, l.ay), f(l.bx, l.by)]), x = p.map((q) => q[0]), y = p.map((q) => q[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; };
      const there = (draw) => box(pen.catchLines(draw), (x, y) => [w / 2 + (x - view.x) * view.scale, h / 2 + (y - view.y) * view.scale]);
      // He is somewhere else by the time the second card comes.
      if (!last) { const [x, y] = [w / 2 + (xOf(dog.s) - view.x) * view.scale, h / 2 + (dog.y - 25 - view.y) * view.scale]; expect([w, h, from, jumps, t, words.filter((q) => { const [a, b, c, d] = box([q]); return a < x + 12 && c > x - 12 && b < y + 12 && d > y - 12; }).length]).toEqual([w, h, from, jumps, t, 0]); }
      const all = rivals.map((r) => there(() => drawRivals(pen, { ...world, rivals: [r] }, 1, t, false, [-1e9, 1e9])));
      all.push(there(() => drawChair(pen, xOf(chair.s), chair.y - 29, 62, [1, 1, 1], 1)));
      for (const [l, top, r, low] of all) {
        expect([w, h, from, t, words.filter((q) => { const [a, b, c, d] = box([q]); return a < r + 3 && c > l - 3 && b < low && d > top - 3; }).length]).toEqual([w, h, from, t, 0]);
        if (last) expect([w, h, from, l > 0, r < w, low < h]).toEqual([w, h, from, true, true, true]);
        // Held upright the whole card is above them.
        if (last && h > w) expect(box(words)[3]).toBeLessThan(top);
      }
    }
    expect(Math.min(...seen)).toBeGreaterThan(0);
  }
}, 20000);

test("only the last base has the hose", () => expect([2, 3, 4, 5].map((n) => !!makeRound(n, 3, {}).course)).toEqual([false, true, false, true]));
