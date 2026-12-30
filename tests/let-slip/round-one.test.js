// Round one stays as it is, whatever is done to the later ones: its data, its
// numbers, its texts, and what comes of the same keys. Whoever changes round one on
// purpose takes new marks: they are in the message of the test that fails.
import { createHash } from "node:crypto";
import { expect, test } from "bun:test";
import { FEEL as FLIGHT } from "../../let-slip/flight/feel.js";
import { WALL } from "../../let-slip/flight/mail.js";
import { newWorld as newFlight, step as fly } from "../../let-slip/flight/world.js";
import { FEEL as LANDING } from "../../let-slip/landing/feel.js";
import { FEEL as LAWN } from "../../let-slip/lawn/feel.js";
import { newWorld as newLawn, step as fall } from "../../let-slip/lawn/world.js";
import { YARD } from "../../let-slip/lawn/yard.js";
import one from "../../let-slip/rounds/one.js";
import base from "../../let-slip/run/bases/first.js";
import { defaultFeel, FEEL as RUN } from "../../let-slip/run/feel.js";
import { newWorld as newRun, step as run } from "../../let-slip/run/world.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { FEEL as WAVE } from "../../let-slip/wave/feel.js";
import { MEETING, SEATS } from "../../let-slip/wave/meeting.js";
import { newWorld as newWave, step as meet } from "../../let-slip/wave/world.js";
import recording from "./first.run.json";
import { flightPlayer } from "./flight.players.js";
import { inputOf } from "./keys.js";
import { lawnPlayer, sweeper } from "./lawn.players.js";
import { dice } from "./random.js";
import { wavePlayer } from "./wave.players.js";

const mark = (what) => createHash("sha1").update(typeof what === "string" ? what : JSON.stringify(what)).digest("hex").slice(0, 12);

test("round one's data, numbers and texts are as they were", () => {
  expect({
    lawn: mark([YARD, LAWN]), wave: mark([MEETING, SEATS, WAVE]), run: mark([base, RUN]), flight: mark([WALL, FLIGHT]), landing: mark(LANDING), texts: mark(one),
  }).toEqual({ lawn: "3322880ab9b6", wave: "5aa2c555e971", run: "f9ec6e3de320", flight: "b82daa23756e", landing: "ae6c0cc794f4", texts: "95a4102e7d34" });
});

// Plays to the end, or for a while, and marks where everything was on the way.
function trail(world, step, input, where, most = 90 * 120) {
  const seen = [];
  for (let i = 0; i < most && !["won", "lost", "there"].includes(world.phase); i++) {
    step(world, input(world, i));
    for (const e of world.events) seen.push(e.type);
    world.events.length = 0;
    if (i % 12 === 0) seen.push(...where(world).map((v) => Math.round(v * 100) / 100));
  }
  return mark([world.phase, ...seen]);
}

test("the same keys in round one come to the same as ever", () => {
  const keys = recording.flatMap(([steps, held]) => Array(steps).fill(inputOf(held)));
  const lawn = (move) => trail(newLawn(fresh(LAWN)), fall, move, (w) => [w.way, w.bed.x, w.naps, w.snakes.length, ...w.snakes.map((s) => s.wait)]);
  const wave = (move) => trail(newWave(fresh(WAVE)), meet, move, (w) => [w.bed.x, w.naps, w.item, ...w.aliens.flatMap((a) => [a.x, a.y]), ...w.shots.flatMap((s) => [s.x, s.y])]);
  const maze = (move) => trail(newRun(base, defaultFeel()), run, move, (w) => [w.dog.x, w.dog.y, w.left, ...w.things.map((t) => t.x), ...w.blobs.flatMap((b) => [b.x, b.y])]);
  expect({
    lawn: [lawn(lawnPlayer(1, dice(3))), lawn(sweeper(dice(5)))],
    wave: [wave(wavePlayer(1, dice(3))), wave(wavePlayer(3, dice(5)))],
    run: [maze((w, i) => keys[i] || inputOf("")), maze((w, i) => inputOf(["R", "RJ", "R", "LJ"][Math.floor(i / 50) % 4]))],
    flight: trail(newFlight(fresh(FLIGHT)), fly, flightPlayer(1, dice(3)), (w) => [w.way, w.letters.length, w.naps, ...w.balls.flatMap((b) => [b.x, b.y])]),
  }).toEqual({ lawn: ["0779cc95e8fa", "8c95924bacb9"], wave: ["2c2e6a9ddc97", "b7f541a1f683"], run: ["9069ae6ba714", "88c1900c6201"], flight: "596728221fb6" });
});
