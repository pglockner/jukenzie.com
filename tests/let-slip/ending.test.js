// The last base, the walk, and what is kept. What could quietly break: that Head
// Office can be left by anybody, that the walk always gets home, that it happens
// once, and that nobody misses a walk any more after it.
import { expect, test } from "bun:test";
import { HARDEST } from "../../let-slip/rounds/hard.js";
import { baseOf, LAST, makeRound, MIX } from "../../let-slip/rounds/index.js";
import { SEEDS } from "../../let-slip/rounds/stock.js";
import { rowsOf } from "../../let-slip/rounds/text.js";
import { EVERY } from "../../let-slip/run/feel.js";
import { readMap, TILE } from "../../let-slip/run/map.js";
import { drawFlaps } from "../../let-slip/run/scene.js";
import * as run from "../../let-slip/run/world.js";
import { createRun } from "../../let-slip/run/stage.js";
import { createScore } from "../../let-slip/score.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { FEEL as WALK } from "../../let-slip/walk/feel.js";
import { drawSign } from "../../let-slip/walk/art.js";
import { createWalk } from "../../let-slip/walk/stage.js";
import { FOLK, ground, SIGNS } from "../../let-slip/walk/way.js";
import * as walk from "../../let-slip/walk/world.js";
import { inputOf } from "./keys.js";
import { noSound, paperPen } from "./pen.js";
import { dice } from "./random.js";
import { careful, clumsy } from "./run.players.js";

const feel = fresh(EVERY), still = { x: 0, jump: false, down: false };

test("in every mix of Head Office nobody waits where he wakes up or lands", () => {
  for (let hard = 0; hard <= HARDEST; hard++) for (let seed = 1; seed <= SEEDS; seed++) {
    const w = run.newWorld(MIX.last(seed, hard), feel);
    for (const bed of [w.ship, ...w.things.filter((t) => t.kind === "bed")]) for (const t of w.things) {
      if (Math.abs(t.y - bed.y) > 90 || !["robot", "vacuum", "pot", "laser"].includes(t.kind)) continue;
      const [from, to] = t.end ? [Math.min(t.x, t.end.x), Math.max(t.x, t.end.x)] : [t.from ?? t.x, t.to ?? t.x];
      if (Math.max(from - bed.x, bed.x - to) < 1.5 * TILE) throw new Error(`seed ${seed}, step ${hard}: ${t.kind} ${t.id} at bed ${bed.id}`);
    }
    for (const tile of w.grass) { const [c, r] = tile.split(",").map(Number); expect([w.map.solid(c, r), w.map.solid(c, r - 1)]).toEqual([true, false]); }
  }
}, 20000);

test("somebody very clumsy gets out of Head Office, too", () => {
  for (const [seed, hard] of [[3, 1], [7, 1], [11, HARDEST]]) expect([seed, clumsy(MIX.last(seed, hard), feel, 4, dice(seed), { tries: 10, most: 300 }).won]).toEqual([seed, true]);
}, 30000);

// ---- the chair and the grass ----

const hall = (row, things, more = {}) => run.newWorld({ name: "hall", countdown: 9, acts: true, map: ["#".repeat(30), " ".repeat(30), " ".repeat(30), " ".repeat(30), row.padEnd(30), "#".repeat(30)], things: { S: { kind: "ship" }, ...things }, ...more }, feel);
const until = (w, so, input = still, most = 12) => { const seen = []; for (let i = 0; i < most / STEP && !so(w); i++) { run.step(w, input); seen.push(...w.events.splice(0).map((e) => e.type)); } return seen; };

test("the chair gets faster than he can run, bowls a robot over, and throws him over the curb unhurt", () => {
  const w = hall("S  A          r", { A: { kind: "chair", left: 1, right: 18 }, r: { kind: "robot", left: 1, right: 1 } });
  let top = 0;
  const seen = until(w, (v) => { top = Math.max(top, Math.abs(v.dog.vx)); return v.dog.x > 24 * TILE; }, { ...still, x: 1 });
  expect(["sit", "bowl", "curb", "toss"].map((e) => seen.includes(e))).toEqual([true, true, true, true]);
  expect(seen).not.toContain("hit");
  expect(top).toBeGreaterThan(feel.runSpeed * 1.4);
});

test("a jump gets him off the chair, wherever it is", () => {
  const w = hall("S  A", { A: { kind: "chair", left: 1, right: 2 } });
  until(w, (v) => v.dog.ride, { ...still, x: 1 });
  until(w, (v) => v.dog.y < 5 * TILE - 60, { x: 0, jump: true, down: false });
  until(w, (v) => v.dog.grounded, { ...still, x: -1 });
  expect(w.dog.ride).toBe(null);
});

test("a dog flap is as high as the opening it closes, and swings wherever in it he is", () => {
  const map = readMap(makeRound(3, 7, {}).base), closed = [];
  for (let c = 0; c < map.w; c++) for (let r = 0; r < map.h; r++) if (map.flap(c, r)) closed.push([c, r]);
  // How far down the flap in this column is drawn, and how far its lower edge is to the side.
  const drawn = (c, dog) => {
    const x = (c + 0.5) * TILE, low = { y: 0, x: 0 };
    const path = (pts) => { for (let i = 0; i < pts.length; i += 2) if (Math.abs(pts[i] - x) < 60 && pts[i + 1] >= low.y) Object.assign(low, { y: pts[i + 1], x: pts[i] - x }); };
    drawFlaps({ path: (pts, ink, width, light) => light === 1 && path(pts), line() {} }, { map }, { dog }, 0);
    return low;
  };
  for (const [c, r] of closed) {
    expect([c, r, drawn(c, { x: 0, y: 0 }).y > (r + 1) * TILE - 8]).toEqual([c, r, true]);
    expect([c, r, Math.abs(drawn(c, { x: (c + 0.5) * TILE, y: (r + 1) * TILE }).x) > 25]).toEqual([c, r, true]);
  }
});

test("grass carries him to the door, and never faster than he can run against it", () => {
  const lies = hall("     S", {}, { grass: [[0, 29, 5]] }), from = lies.dog.x;
  until(lies, () => false, still, 1);
  expect(lies.dog.x).toBeLessThan(from - 20);
  until(lies, () => false, { ...still, x: 1 }, 2);
  expect(lies.dog.x).toBeGreaterThan(from + 100);
});

// ---- the rounds, and their texts ----

test("round three is Head Office with the walk after it; from then on the bases take turns and there is no other walk", () => {
  expect([2, 3, 4, 5, 6, 7].map((n) => [baseOf(n), makeRound(n, 3, {}).walk])).toEqual([["run", false], ["last", true], ["run", false], ["last", false], ["run", false], ["last", false]]);
});

test("nothing before the walk gives it away, and nobody misses one after it", () => {
  const all = (what) => (typeof what === "string" ? [what] : what && typeof what === "object" ? Object.values(what).flatMap(all) : []);
  for (const number of [4, 5, 6, 9]) for (const text of all(makeRound(number, 3, {}).texts)) expect(/NO WALK|NOT A WALK|NOT WALK|WANTS A WALK|SAYS WALK|IS WALK\b/.test(text) && text).toBe(false);
  for (const number of [2, LAST]) for (const text of all(makeRound(number, 3, {}).texts)) expect(/IT IS A WALK|GOOD LAWN/.test(text) && text).toBe(false);
});

test("every text that the maps of the later rounds ask for is there", () => {
  for (const number of [3, 4, 5]) for (const past of [{}, { finds: ["slipper", "slipper"] }]) {
    const { texts, base, yard } = makeRound(number, 3, past), names = [...base.signs.map((s) => s[2]), ...base.notices.map((n) => n.say), ...Object.values(base.things).map((t) => t.say), ...yard.signs.map((s) => s.text)];
    for (const what of names) if (typeof what === "string") expect([number, what, rowsOf(texts, what).length > 0]).toEqual([number, what, true]);
  }
});

test("after the last bang there is no card: it goes on by itself, once", () => {
  const { base, texts } = makeRound(3, 3, {}), keys = careful(base, feel).path.flatMap(([steps, held]) => Array(steps).fill(inputOf(held)));
  let handed = 0;
  const pen = paperPen(1280, 800), stage = createRun({ pen, sound: noSound, base, feel, round: texts, number: 3, tail: true, done() { handed++; } });
  stage.start({});
  for (const k of keys) { stage.step(k); if (stage.state !== "play") break; }
  expect(stage.state).toBe("won");
  let words = 0;
  for (let i = 0; i < 30 * 8; i++) { stage.go(); stage.draw(1, 1 / 30); words += handed ? 0 : pen.words.length; }
  expect([handed, words]).toEqual([1, 0]);
});

// ---- the walk ----

function wander(press, most = 400) {
  const w = walk.newWorld(fresh(WALK)), seen = [];
  let clear = true;
  for (let i = 0; i < most / STEP && w.phase !== "sleeps"; i++) {
    walk.step(w, { x: 0, sniff: false, ...press(w, i) });
    seen.push(...w.events.splice(0).map((e) => e.type));
    // It never treads on him, and he never leaves the ground there is.
    if (w.phase === "walk" && w.lawn.x > w.dog.x - 60) clear = false;
    if (!Number.isFinite(ground(w.dog.x))) clear = false;
  }
  return { w, seen, clear };
}

test("whatever one does on the walk, they get home, and never in no time or for ever", () => {
  const random = dice(5);
  let way = 0;
  const HANDS = { nothing: () => ({}), hurry: () => ({ x: 1 }), restless: (w, i) => { if (i % 50 === 0) way = Math.floor(random() * 4); return { x: way === 1 ? 1 : way === 2 ? -1 : 0, sniff: way === 3 }; } };
  for (const [name, press] of Object.entries(HANDS)) {
    const { w, seen, clear } = wander(press);
    expect([name, w.phase, clear]).toEqual([name, "sleeps", true]);
    expect(seen.filter((e) => ["comes", "walk", "looks", "fits", "lies", "sleeps"].includes(e))).toEqual(["comes", "walk", "looks", "fits", "lies", "sleeps"]);
    expect(w.t).toBeGreaterThan(50);
  }
  // Without a key it is a minute or so.
  expect(wander(() => ({})).w.t).toBeLessThan(125);
  // Somebody who only wants to go back, or to sniff, isn't dragged along.
  for (const press of [() => ({ x: -1 }), () => ({ sniff: true })]) expect(wander(press, 60).w.phase).toBe("walk");
});

test("the tune is in his steps: it stops with him, and goes back with him", () => {
  const { w } = wander((v) => ({ x: 1 }), 30), at = w.note;
  const go = (input, seconds) => { for (let i = 0; i < seconds / STEP; i++) { walk.step(w, input); w.events.length = 0; } return w.note; };
  const rest = go({ x: 0, sniff: true }, 1.5);
  expect(rest).toBeGreaterThanOrEqual(at);
  expect(go({ x: 0, sniff: true }, 3)).toBe(rest);
  expect(go({ x: -1, sniff: false }, 1.2)).toBeLessThan(rest);
});

test("the last sign says who made it, and nothing else is near it", () => {
  const last = SIGNS.at(-1);
  expect(last.rows.join(" ")).toBe("MADE BY PHIL AND CLAUDE, FOR JUKENZIE");
  for (const { x } of [...SIGNS.slice(0, -1), ...FOLK]) expect(last.x - x).toBeGreaterThan(550);
});

test("no two signs along the street touch, and nobody stands in front of one", () => {
  const pen = paperPen(2000, 1000), all = SIGNS.map((sign) => {
    pen.begin({ x: sign.x, y: 0, scale: 1 });
    drawSign(pen, sign);
    const xs = pen.lines.flatMap(({ ax, bx }) => [ax, bx]).map((x) => x - 1000 + sign.x);
    return { name: sign.rows[0], left: Math.min(...xs), right: Math.max(...xs) };
  }).concat(FOLK.map((f) => ({ name: f.what, left: f.from, right: f.to }))).sort((a, b) => a.left - b.left);
  for (let i = 1; i < all.length; i++) expect([all[i - 1].name, all[i].name, all[i].left - all[i - 1].right > 30]).toEqual([all[i - 1].name, all[i].name, true]);
});

test("the walk goes on to the next round only when its last line has been read, and only once", () => {
  let handed = 0;
  const stage = createWalk({ pen: paperPen(390, 844), sound: noSound, feel: fresh(WALK), alone: false, done() { handed++; } }), press = { x: 1, jump: false, down: false };
  stage.start({});
  for (let i = 0; i < 90 / STEP && stage.state === "play"; i++) { stage.step(press); if (i % 40 === 0) { stage.go(); stage.draw(1, 1 / 30); } }
  expect([stage.state, handed]).toEqual(["won", 0]);
  for (let i = 0; i < 6 / STEP; i++) stage.step(press);
  stage.go();
  expect(handed).toBe(0);
  for (let i = 0; i < 8 / STEP; i++) stage.step(press);
  stage.go(); stage.go();
  expect(handed).toBe(1);
});

// ---- what is kept ----

test("bases in a row: a KABOOM starts over, the best stays, and nothing has to be kept", () => {
  const kept = {}, store = () => ({ getItem: (k) => kept[k] ?? null, setItem(k, v) { kept[k] = v; } });
  const s = createScore(store);
  expect([s.won(), s.won(), s.won(), s.row, s.best]).toEqual([true, true, true, 3, 3]);
  expect([s.lost(), s.row, s.won(), s.best]).toEqual([3, 0, false, 3]);
  s.walk();
  const later = createScore(store);
  expect([later.row, later.best, later.walked]).toEqual([0, 3, true]);
  // A private window: the store can't even be asked for.
  const none = createScore(() => { throw new Error("no"); });
  none.won(); none.walk();
  expect([none.row, none.best, none.walked]).toEqual([1, 1, true]);
});
