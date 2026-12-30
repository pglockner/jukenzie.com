// How long does a clumsy player need to make it back to the ship?
//   bun tests/let-slip/clumsy.js [players] [clumsiness 0..3]
//   GRAVITY=MOON bun tests/let-slip/clumsy.js    the same with another feel
import first from "../../let-slip/run/bases/first.js";
import { defaultFeel } from "../../let-slip/run/feel.js";
import { dice } from "./random.js";
import { back } from "./run.players.js";

// With time to spare, how long does a first try take? That says for any
// countdown how many would make it at once.
const base = { ...first, countdown: 90 }, began = Date.now(), random = dice(1);
const PLAYERS = Number(process.argv[2] || 12), CLUMSY = Number(process.argv[3] || 1);
const needed = [], hits = {};
let naps = 0;
for (let p = 0; p < PLAYERS; p++) {
  const a = back(base, defaultFeel(process.env.GRAVITY), CLUMSY, random);
  needed.push(a.made ? base.countdown - a.left : Infinity);
  for (const h of a.hits) { hits[h] = (hits[h] || 0) + 1; naps++; }
}
const within = (s) => `${s} s ${Math.round(needed.filter((n) => n <= s).length / PLAYERS * 100)}%`;
console.log(`clumsiness ${CLUMSY}: at the first try within ${[20, 25, 30, 35, 40, 45, 60].map(within).join(", ")}; ` +
  `${(naps / PLAYERS).toFixed(1)} naps each, by ${JSON.stringify(hits)}; ${((Date.now() - began) / 1000).toFixed(0)} s of work`);
