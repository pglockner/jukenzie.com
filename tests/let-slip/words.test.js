// What is written in the game: every text fits into the picture and is big
// enough to be read on a phone, and nothing Jukenzie notices in the run lies
// over something that can hurt. `WORDS=1 bun test words` also lists them.
import { expect, test } from "bun:test";
import { clear, fits, later, meeting, PLAYED, SIZES } from "./words.js";

const runOf = (list) => list.find(([name]) => /run$/.test(name));
test("round one: every text over the picture fits into it, and all of them can be read", () => fits(PLAYED, SIZES), 60000);
test("the same on a low phone held sideways, with the browser's bars and the button for the whole screen", () => fits(PLAYED, [[740, 300, true, true]]), 60000);
test("round two, played alone: the same", () => fits(later(2, 3, {}), SIZES), 60000);
test("the first base: what Jukenzie notices in the run never lies over something that can hurt", () => clear(runOf(PLAYED)), 60000);
test("a mixed base: the same", () => clear(runOf(later(2, 4, {}))), 60000);
test("on a low phone held sideways nothing in the wave and on the lawn lies over the agenda, the map or the controls", () => {
  expect([...meeting(PLAYED.slice(1, 5), [[740, 300, true, true]], { over: true, room: 0 })].filter(([, m]) => m.flat === 2 && m.high > 1)).toEqual([]);
}, 60000);
test("on a phone held sideways the letters, what Jukenzie says and the rest never lie over each other", () => {
  const flights = [PLAYED, ...[2, 3, 5].map((n) => later(n, 3, {}))].map((list) => list[0]);
  expect([...meeting(flights, [[844, 390, true], [740, 300, true, true]], { over: true, room: 0 })].filter(([, m]) => m.flat === 2)).toEqual([]);
}, 60000);
