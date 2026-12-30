// Which seeds may be played? Every mix is played here by careful and by clumsy
// players, before anybody else gets to see it. That takes far too long for the
// page, so the answer ships in let-slip/rounds/stock.js.
//   bun tests/let-slip/stock.js check FOLDER PART HARD FROM TO   checks these
//        seeds; several of them can run side by side. PART: see PARTS
//   bun tests/let-slip/stock.js write FOLDER                puts it all together
// To be done again whenever a mixer, a number or a rule has changed.
import { readdirSync, readFileSync } from "node:fs";
import { FEEL as LAWN } from "../../let-slip/lawn/feel.js";
import * as lawn from "../../let-slip/lawn/world.js";
import { HARD } from "../../let-slip/rounds/hard.js";
import { MIX } from "../../let-slip/rounds/index.js";
import { SEEDS } from "../../let-slip/rounds/stock.js";
import { EVERY } from "../../let-slip/run/feel.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { FEEL as WAVE } from "../../let-slip/wave/feel.js";
import * as wave from "../../let-slip/wave/world.js";
import { FEEL as RACE } from "../../let-slip/race/feel.js";
import { lawnPlayer } from "./lawn.players.js";
import { racePlayer, through as rolls } from "./race.players.js";
import { dice } from "./random.js";
import { careful, clumsy } from "./run.players.js";
import { conePlayer, wavePlayer } from "./wave.players.js";

const CLUMSY = 2, PLAYS = 8, NAPS = 3; // the clumsy ones of the wave and the lawn
const WINS = [4, 4, 3, 3]; // so many of them get through both with the naps they set out with
const RUNS = 3; // clumsy ones through the base

// Played to its end, however many naps that takes.
function through(rules, world, player, most) {
  while (world.phase === "on" && world.t < most) { rules.step(world, player(world)); world.events.length = 0; }
  return world;
}

// What is played at each step: the wave and the lawn always, and the base of the
// rounds that are as hard as this (see baseOf in let-slip/rounds/index.js).
export const PARTS = [["field", "run"], ["field", "last", "race"], ["field", "run"], ["field", "run", "last", "race"]];

export const check = (seed, hard, part) => ({ seed, hard, part, ...(part === "field" ? field(seed, hard) : part === "race" ? hose(seed, hard) : inside(part, seed, hard)) });

function field(seed, hard) {
  const why = [], numbers = { wave: fresh(WAVE, HARD.wave(hard)), lawn: fresh(LAWN, HARD.lawn(hard)) };
  const meeting = MIX.wave(seed, hard), yard = MIX.lawn(seed, hard);
  const meet = (level, n) => through(wave, wave.newWorld(numbers.wave, { ...meeting, naps: 99, draft: false }), wavePlayer(level, dice(seed * 1000 + n)), 200);
  const fall = (level, n, beat = 0) => through(lawn, Object.assign(lawn.newWorld(numbers.lawn, { yard, naps: 99 }), { beat }), lawnPlayer(level, dice(seed * 2000 + n)), 120);

  // There is a way without a scratch: on the lawn whatever the beat is, and
  // through the wave. The careful one gets a few tries, since it isn't perfect.
  const clean = (play) => [0, 1, 2, 3, 4, 5].some((n) => { const w = play(n ? 0.25 : 0, n); return !w.hits && w.phase !== "on"; });
  const coned = (_, n) => through(wave, wave.newWorld(numbers.wave, { ...meeting, naps: 99, draft: false }), conePlayer(dice(seed * 1000 + 50 + n), { clumsy: 0.5, ahead: 1.3, misses: 0 }), 200);
  if (!clean(meet) && !clean(coned)) why.push("wave: nobody got through without a scratch");
  for (const beat of [0, 4, 8, 12]) if (!clean((level, n) => fall(level, n, beat))) why.push(`lawn: nobody got down without a scratch from beat ${beat}`);

  // The clumsy one gets through both often enough.
  const hits = Array.from({ length: PLAYS }, (_, n) => [meet(CLUMSY, 10 + n).hits, fall(CLUMSY, 10 + n).hits]);
  const wins = hits.filter(([a, b]) => a + b <= NAPS).length;
  if (wins < WINS[hard]) why.push(`wave and lawn: only ${wins} of ${PLAYS} clumsy ones got through`);
  return { why, hits };
}

// The race: somebody careful can get down without touching a thing. A clumsy one
// hardly ever needs more than two tries, and the clumsiest one gets through as well
// and mostly lands on the chair again.
function hose(seed, hard) {
  const why = [], course = MIX.race(seed, hard), numbers = fresh(RACE, HARD.race(hard));
  const play = (level, n) => rolls(course, numbers, racePlayer(level, dice(seed * 4000 + n)));
  if (!Array.from({ length: 12 }, (_, n) => play(n ? 0.4 : 0, n)).some((w) => w.phase === "won" && !w.bumps && w.landed === w.jumps)) why.push("race: nobody got down without a scratch");
  const plays = Array.from({ length: PLAYS }, (_, n) => play(3, 20 + n)), all = (f) => plays.reduce((a, w) => a + f(w), 0);
  if (Array.from({ length: PLAYS }, (_, n) => play(CLUMSY, 40 + n)).filter((w) => w.phase !== "won" || w.naps > 1).length > 1) why.push("race: clumsy ones needed more than two tries");
  if (plays.some((w) => w.phase !== "won" || w.naps > 4)) why.push("race: the clumsiest one hardly got through");
  if (all((w) => w.landed) < all((w) => w.jumps) / 2) why.push("race: a clumsy one mostly missed the chair");
  return { why, secs: plays.map((w) => Math.round(w.t)), naps: plays.map((w) => w.naps), back: [all((w) => w.landed), all((w) => w.jumps)] };
}

// A base: a careful way in and out, with some time to spare, and clumsy ones who
// all get in, and out in time after a try or two. The last one is there to be
// got out of: it has somebody clumsier still, who gets more tries.
function inside(which, seed, hard) {
  const why = [], base = MIX[which](seed, hard), numbers = fresh(EVERY), way = careful(base, numbers, [], { most: 60000 });
  if (!way) why.push("base: no way found"); else if (way.left < base.countdown / 3) why.push(`base: only ${way.left.toFixed(0)} s left`);
  const plays = way ? [...Array(RUNS).fill([1, 4]), ...(which === "last" ? [[3, 8]] : [])] : [];
  const runs = plays.map(([level, tries], n) => clumsy(base, numbers, level, dice(seed * 3000 + n), { tries, most: 200 }));
  if (runs.some((r) => !r.won)) why.push("base: a clumsy one never got out");
  return { why, way: way && [way.inward, way.outward], runs: runs.map((r) => ({ in: r.inward, all: r.seconds, tries: r.tries, naps: r.hitsIn.length + r.hits.length, told: r.told })) };
}

if (import.meta.main) {
  const [what, folder, part, ...rest] = process.argv.slice(2), [hard, from, to] = rest.map(Number);
  if (what === "check") {
    const lines = [];
    for (let seed = from; seed <= to; seed++) lines.push(JSON.stringify(check(seed, hard, part)));
    await Bun.write(`${folder}/${part}-${hard}-${String(from).padStart(3, "0")}.jsonl`, lines.join("\n") + "\n");
  } else {
    const all = readdirSync(folder).filter((f) => f.endsWith(".jsonl")).flatMap((f) => readFileSync(`${folder}/${f}`, "utf8").trim().split("\n").map((l) => JSON.parse(l)));
    PARTS.forEach((parts, h) => { for (const part of parts) for (let s = 1; s <= SEEDS; s++) if (all.filter((r) => r.part === part && r.hard === h && r.seed === s).length !== 1) throw new Error(`${part}, seed ${s} at step ${h}: not checked, or twice`); });
    const refused = PARTS.map((parts, h) => [...new Set(all.filter((r) => r.hard === h && parts.includes(r.part) && r.why.length).map((r) => r.seed))].sort((a, b) => a - b));
    const file = new URL("../../let-slip/rounds/stock.js", import.meta.url).pathname, { markOf } = await import("./stock.mark.js");
    const text = readFileSync(file, "utf8").replace(/const REFUSED = [^;]*;/, `const REFUSED = [\n${refused.map((r) => `  [${r.join(", ")}],`).join("\n")}\n];`).replace(/MARK = "[^"]*"/, `MARK = "${markOf()}"`);
    await Bun.write(file, text);
    console.log(refused.map((r, h) => `step ${h}: ${r.length} of ${SEEDS} refused`).join("\n"));
  }
}
