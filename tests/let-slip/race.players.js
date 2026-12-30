// How does the race go for players of several kinds?
//   bun tests/let-slip/race.players.js [players] [hard]
// A player sees a bar coming and jumps, too early or too late by some, holds the key
// as long as it seems right, and stays down for a lamp unless it forgets. It never
// leans. On foot it just runs.
import { FEEL } from "../../let-slip/race/feel.js";
import { HARD } from "../../let-slip/rounds/hard.js";
import { MIX } from "../../let-slip/rounds/index.js";
import { newWorld, step } from "../../let-slip/race/world.js";
import { FEEL as PAWS } from "../../let-slip/run/feel.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { dice } from "./random.js";

export function racePlayer(clumsy, random) {
  const about = (spread) => (random() + random() + random() + random() - 2) * 1.73 * spread;
  let next = null, at = 0, hold = 0;
  return (world) => {
    const { dog, course } = world;
    hold -= STEP;
    const t = course.things.find((o) => o.kind !== "curb" && o.s + o.half > dog.s - 10);
    if (t && t !== next) {
      next = t;
      // For a lamp: does it hop out of habit?
      at = t.kind === "lamp" ? (random() < 0.07 * clumsy ? 0.4 : -9) : 0.32 + about(0.11 * clumsy);
      if (random() < 0.03 * clumsy) at = -9;
    }
    const secs = t ? (t.s - t.half - dog.s) / Math.max(100, dog.v) : 9;
    if (dog.on && hold <= 0 && at > 0 && secs < at) { hold = Math.max(0.05, 0.16 + (t.high > 100 ? 0.12 : 0) + t.half * 2 / dog.v * 0.6 + about(0.07 * clumsy)); at = -9; }
    return { x: 0, jump: hold > 0 };
  };
}

export const through = (course, feel, player, most = 200) => {
  const world = newWorld(course, feel, fresh(PAWS));
  while (world.phase === "on" && world.t < most) { step(world, player(world)); world.events.length = 0; }
  return world;
};

if (import.meta.main) {
  const PLAYERS = Number(process.argv[2] || 100), hard = Number(process.argv[3] || 0), feel = fresh(FEEL, HARD.race(hard));
  for (const clumsy of [0, 1, 2, 3]) {
    const all = Array.from({ length: PLAYERS }, (_, p) => through(MIX.race(p + 1, hard), feel, racePlayer(clumsy, dice(p * 7 + clumsy))));
    const mean = (f) => all.reduce((a, w) => a + f(w), 0) / PLAYERS;
    console.log(`${clumsy}: ${mean((w) => w.t).toFixed(0)} s (slowest ${Math.max(...all.map((w) => w.t)).toFixed(0)}); ${mean((w) => w.jumps).toFixed(1)} jumps, back on the seat ${Math.round(mean((w) => w.landed) / mean((w) => w.jumps) * 100)}%; bumps ${mean((w) => w.bumps).toFixed(1)}; naps ${mean((w) => w.naps).toFixed(2)}; without a nap ${Math.round(mean((w) => !w.naps) * 100)}%; way ${mean((w) => w.course.long).toFixed(0)}; places ${[1, 2, 3, 4].map((n) => Math.round(mean((w) => w.place === n) * 100)).join("/")}%; swallowed ${mean((w) => w.rivals.filter((r) => r.gone).length).toFixed(1)}; not through ${all.filter((w) => w.phase !== "won").length}`);
  }
}
