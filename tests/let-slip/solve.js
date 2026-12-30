// Finds a way through the first base with the real rules and writes the keys down.
//   bun tests/let-slip/solve.js
//   bun tests/let-slip/solve.js t b    only checks: by way of these things, then
//                                      to the reactor and out (writes nothing)
//   GRAVITY=BRISK bun tests/let-slip/solve.js b    the same with another feel
import base from "../../let-slip/run/bases/first.js";
import { defaultFeel } from "../../let-slip/run/feel.js";
import { careful } from "./run.players.js";

const way = careful(base, defaultFeel(process.env.GRAVITY), process.argv.slice(2), { pull: Number(process.env.PULL || 1.6) });
if (!way) throw new Error("no way found");
console.log(`in ${way.inward.toFixed(1)} s, out ${way.outward.toFixed(1)} s, left on the clock: ${way.left.toFixed(1)} of ${base.countdown} s`);
if (process.argv.length > 2) process.exit();

const recording = [];
for (const [steps, keys] of way.path) {
  const last = recording.at(-1);
  if (last && last[1] === keys) last[0] += steps; else recording.push([steps, keys]);
}
await Bun.write(new URL("first.run.json", import.meta.url), JSON.stringify(recording) + "\n");
