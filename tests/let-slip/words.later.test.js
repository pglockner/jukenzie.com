// The same as in words.test.js, for what comes from round three on.
import { expect, test } from "bun:test";
import { clear, fits, later, meeting, SIZES, WALKS } from "./words.js";

const DID = { snakes: 14, robots: 12, drives: 11, finds: ["slipper", "handheld", "slipper"] }, only = (list, ...names) => list.filter(([name]) => names.some((n) => name.includes(n)));
test("round three, with a past: every text over the picture fits into it, and all of them can be read", () => fits(later(3, 7, DID), SIZES.slice(2)), 60000);
test("Head Office, played alone: the same, and what the Director says is never cut off", () => fits(only(later(3, 3, {}), "run"), SIZES, ["I DID SAY WALK.", "I LENT OUT MY SHOES."]), 60000);
test("the rounds after the walk: the same", () => { for (const number of [4, 11]) fits(only(later(number, 3, DID), "flight", "run", "asleep"), SIZES.slice(2)); }, 60000);
test("the walk: the same", () => fits(WALKS, SIZES), 60000);
test("Head Office: what Jukenzie notices never lies over something that can hurt", () => clear(only(later(3, 4, {}), "run")[0]), 60000);
test("the walk, on wide and narrow screens: nothing written in it lies on anything else that is", () => expect([...meeting(WALKS, [[1710, 1037, false], [390, 844, true]])]).toEqual([]), 60000);
// The robot leans when it runs, and its sign with it: its two lines are left out.
test("the race: the same, and nothing written in it lies on anything else that is", () => { for (const number of [3, 5]) { const list = only(later(number, 7, {}), "race"); fits(list, SIZES); expect([...meeting(list, [[1710, 1037, false], [390, 844, true]])].filter(([pair]) => !pair.endsWith("DOGS | NO"))).toEqual([]); } }, 60000);
