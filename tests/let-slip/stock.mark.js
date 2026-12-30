// A mark of everything that is mixed, and of the numbers it is played with. If
// it is no longer the one in let-slip/rounds/stock.js, the seeds have to be
// checked again (see stock.js). What a base only shows is left out: no rule and no
// player reads it, so a sign may be moved.
import { createHash } from "node:crypto";
import { FEEL as RACE } from "../../let-slip/race/feel.js";
import { HARD, HARDEST } from "../../let-slip/rounds/hard.js";
import { MIX } from "../../let-slip/rounds/index.js";
import { SEEDS } from "../../let-slip/rounds/stock.js";
import { CHAIR, ICE } from "../../let-slip/run/feel.js";

const played = ({ signs, notices, arrows, decor, ...rest }) => rest;

export function markOf() {
  const all = createHash("sha1").update(JSON.stringify([ICE, CHAIR, RACE]));
  for (let hard = 0; hard <= HARDEST; hard++) {
    for (const numbers of Object.values(HARD)) all.update(JSON.stringify(numbers(hard)));
    for (let seed = 1; seed <= SEEDS; seed++) for (const mix of Object.values(MIX)) { const made = mix(seed, hard); all.update(JSON.stringify(made.map ? played(made) : made)); }
  }
  return all.digest("hex").slice(0, 12);
}
