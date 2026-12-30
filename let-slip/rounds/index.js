// A round: what guards each stage, its numbers and its texts. Round one is the
// one in the stages' own files, round two goes to Outpost 10, and round three to
// Head Office, where the walk is. After that these two take turns. Every later one is mixed from a seed, and the
// same seed always makes the same round; nothing in it comes from the clock.
//   makeRound(number, seed, past): past: what he did before (see main.js), for
//   the texts that look back
import { mixYard } from "../lawn/mix.js";
import last from "../run/bases/last.js";
import second from "../run/bases/second.js";
import { guard, guardLast } from "../run/mix.js";
import { mixCourse } from "../race/course.js";
import { dice } from "../shared/dice.js";
import { mixMeeting } from "../wave/mix.js";
import after from "./after.js";
import { HARD, hardOf } from "./hard.js";
import one from "./one.js";
import { allowed, SEEDS } from "./stock.js";
import three from "./three.js";
import two from "./two.js";

// Each stage has dice of its own, so that a change to one leaves the others be.
const diceFor = (seed, hard, stage) => dice((seed * 8 + hard) * 8 + stage);
export const MIX = {
  wave: (seed, hard) => mixMeeting(diceFor(seed, hard, 2), hard),
  run: (seed, hard) => ({ ...guard(second, diceFor(seed, hard, 3), hard), ...HARD.base(hard) }),
  last: (seed, hard) => ({ ...guardLast(last, diceFor(seed, hard, 4), hard), ...HARD.office(hard) }),
  lawn: (seed, hard) => mixYard(diceFor(seed, hard, 1), hard),
  race: (seed, hard) => mixCourse(diceFor(seed, hard, 5), hard),
};

export const LAST = 3; // the round that ends with the walk
export const baseOf = (number) => (number % 2 ? "last" : "run");

export function makeRound(number, seed, past) {
  if (number < 2) return { number: 1, seed: null, texts: one };
  const hard = hardOf(number), told = (number % 2 ? three : two)(number, past);
  return {
    number, seed, hard, texts: number > LAST ? after(told, number) : told, walk: number === LAST,
    feel: Object.fromEntries(Object.entries(HARD).map(([stage, numbers]) => [stage, numbers(hard)])),
    meeting: MIX.wave(seed, hard), yard: MIX.lawn(seed, hard), base: MIX[baseOf(number)](seed, hard), course: baseOf(number) === "last" ? MIX.race(seed, hard) : null,
  };
}

// The seed a round is played with: the one that was asked for, or the next one
// that the simulated players have won (see stock.js).
export function seedFor(number, asked) {
  const hard = hardOf(number);
  let seed = ((Math.floor(asked) - 1) % SEEDS + SEEDS) % SEEDS + 1;
  while (!allowed(seed, hard)) seed = seed % SEEDS + 1;
  return seed;
}
