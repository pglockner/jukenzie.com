// Only what could quietly break: that the mail game costs nothing, is worth a
// nap, and can be won on the way.
import { expect, test } from "bun:test";
import { FEEL } from "../../let-slip/flight/feel.js";
import { newWorld, step } from "../../let-slip/flight/world.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { flightPlayer } from "./flight.players.js";
import { dice } from "./random.js";

const feel = fresh(FEEL), idle = { x: 0, to: null, hurry: false };
function fly(world, input) {
  let steps = 0;
  while (world.phase === "way" && steps < 200 / STEP) { step(world, typeof input === "function" ? input(world) : input); world.events.length = 0; steps++; }
  return steps * STEP;
}

test("whoever leaves the mail alone arrives all the same, with the same naps", () => {
  const w = newWorld(feel, { naps: 3 });
  expect(fly(w, idle)).toBeCloseTo(feel.trip, 0);
  expect(w.phase).toBe("there");
  expect(w.naps).toBe(3);
});

test("nobody has to wait: holding the boosters gets there in a quarter of the time", () => {
  expect(fly(newWorld(feel), { ...idle, hurry: true })).toBeLessThan(feel.trip / 4);
});

test("delivering all the mail is worth one nap, and then it isn't far", () => {
  const w = newWorld(feel, { naps: 3, wall: ["..m..."] }), play = flightPlayer(0, dice(1));
  for (let i = 0; i < 40 / STEP && !w.cleared; i++) step(w, play(w));
  const rest = fly(w, idle);
  expect(w.naps).toBe(4);
  expect(rest).toBeLessThan(6);
});

test("a clumsy player can deliver all of it on the way", () => {
  let done = 0;
  for (let seed = 0; seed < 40; seed++) {
    const w = newWorld(feel), play = flightPlayer(2, dice(seed));
    fly(w, play);
    if (w.cleared) done++;
  }
  expect(done).toBeGreaterThan(32);
});
