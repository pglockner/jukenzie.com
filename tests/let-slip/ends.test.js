// Every way a stage can end, played to that end and then drawn until its card
// has been up for a while: a card that can't be drawn freezes the whole game.
import { expect, test } from "bun:test";
import { FEEL as FLIGHT } from "../../let-slip/flight/feel.js";
import { createFlight } from "../../let-slip/flight/stage.js";
import { FEEL as LANDING } from "../../let-slip/landing/feel.js";
import { createLanding } from "../../let-slip/landing/stage.js";
import { FEEL as LAWN } from "../../let-slip/lawn/feel.js";
import { createLawn } from "../../let-slip/lawn/stage.js";
import base from "../../let-slip/run/bases/first.js";
import { defaultFeel } from "../../let-slip/run/feel.js";
import { createRun } from "../../let-slip/run/stage.js";
import { STEP } from "../../let-slip/shared/clock.js";
import { fresh } from "../../let-slip/shared/feel.js";
import { FEEL as WAVE } from "../../let-slip/wave/feel.js";
import { createWave } from "../../let-slip/wave/stage.js";
import { makeRound } from "../../let-slip/rounds/index.js";
import { EVERY } from "../../let-slip/run/feel.js";
import recording from "./first.run.json";
import { inputOf } from "./keys.js";
import { careful } from "./run.players.js";
import { lawnPlayer } from "./lawn.players.js";
import { noSound, paperPen } from "./pen.js";
import { dice } from "./random.js";
import { wavePlayer } from "./wave.players.js";

// A player: what it presses, from the world and the number of the step. Coming
// from another stage, the wave and the lawn wait for a bark first.
const opens = (w) => ({ jump: w.t > 1.2 });
const plays = (player) => () => {
  const move = player(0, dice(1));
  return (w) => {
    if (!w.open) return opens(w);
    const { x, bark, cone } = move(w);
    return { x, jump: bark, down: cone };
  };
};
const nothing = () => (w) => (w.open ? {} : opens(w));
const keys = recording.flatMap(([steps, held]) => Array(steps).fill(inputOf(held)));

const flight = (kit) => createFlight({ ...kit, feel: fresh(FLIGHT) }), wave = (kit) => createWave({ ...kit, feel: fresh(WAVE) });
const lawn = (kit) => createLawn({ ...kit, feel: fresh(LAWN) }), landing = (kit) => createLanding({ ...kit, feel: fresh(LANDING) });
const run = (kit) => createRun({ ...kit, base, feel: defaultFeel() });

// What it is, how it ends, and who gets it there.
const ENDS = [
  ["the flight", flight, "end", () => () => ({ jump: true })],
  ["the wave", wave, "won", plays(wavePlayer)],
  ["the wave", wave, "lost", nothing],
  ["the lawn", lawn, "won", plays(lawnPlayer)],
  ["the lawn", lawn, "lost", nothing],
  ["the landing", landing, "won", () => (w) => ({ jump: w.angle > 1075 })],
  ["the run", run, "won", () => (w, i) => keys[i]],
  ["the run", run, "lost", () => (w, i) => (w.phase === "in" ? keys[i] : {})],
];

// The same for a round that was mixed: what is new in it has to be drawn, too.
const two = makeRound(2, 3, {}), mixed = { round: two.texts, number: 2 }, ice = fresh(EVERY);
const way = careful(two.base, ice).path.flatMap(([steps, held]) => Array(steps).fill(inputOf(held)));
const flight2 = (kit) => createFlight({ ...kit, ...mixed, feel: fresh(FLIGHT, two.feel.flight) }), wave2 = (kit) => createWave({ ...kit, ...mixed, plan: two.meeting, feel: fresh(WAVE, two.feel.wave) });
const lawn2 = (kit) => createLawn({ ...kit, ...mixed, yard: two.yard, feel: fresh(LAWN, two.feel.lawn) }), landing2 = (kit) => createLanding({ ...kit, ...mixed, yard: two.yard, feel: fresh(LANDING, two.feel.landing) });
const run2 = (kit) => createRun({ ...kit, ...mixed, base: two.base, feel: ice });
// The last base, on the way to the walk, and after it.
const inside = [3, 5].map((number) => {
  const r = makeRound(number, 3, {}), keys = careful(r.base, fresh(EVERY)).path.flatMap(([steps, held]) => Array(steps).fill(inputOf(held))), row = { row: 2, best: 9, won: () => true, lost: () => 2 };
  return { keys, make: (kit) => createRun({ ...kit, round: r.texts, number, base: r.base, feel: fresh(EVERY), score: row, shown: number > 3 }) };
});
const lawns = [lawn, lawn2], runs = [run, run2, ...inside.map((i) => i.make)];
for (const { keys, make } of inside) ENDS.push(["Head Office", make, "won", () => (w, i) => keys[i]], ["Head Office", make, "lost", () => (w, i) => (w.phase === "in" ? keys[i] : {})]);
ENDS.push(
  ["round two's flight", flight2, "end", () => () => ({ jump: true })],
  ["round two's wave", wave2, "won", plays(wavePlayer)],
  ["round two's wave", wave2, "lost", nothing],
  ["round two's lawn", lawn2, "won", plays(lawnPlayer)],
  ["round two's lawn", lawn2, "lost", nothing],
  ["round two's landing", landing2, "won", () => (w) => ({ jump: w.angle > 1075 })],
  ["round two's run", run2, "won", () => (w, i) => way[i]],
  ["round two's run", run2, "lost", () => (w, i) => (w.phase === "in" ? way[i] : {})],
);

for (const [what, make, end, player] of ENDS) test(`${what}, ${end}: the card is drawn, and the game goes on`, () => {
  for (const carry of [undefined, { naps: 3 }]) for (const [w, h, touch] of [[1280, 800, false], [390, 844, true]]) {
    const pen = paperPen(w, h), handed = [], stage = make({ pen, sound: noSound, alone: !carry, done: (more) => handed.push(more) }), press = player();
    stage.draw(1, 1 / 60);
    stage.start(carry);
    for (let i = 0; i < 200 / STEP && stage.state === "play"; i++) {
      stage.world.sees = null; // the recorded runs were made with all pots awake
      stage.step({ x: 0, at: null, drag: 0, taps: 0, finger: false, jump: false, down: false, ...press(stage.world, i) });
      if (i % 30 === 0) stage.draw(1, 1 / 30);
    }
    expect(stage.state).toBe(end);

    // The naps and the hints are at the sides, only a card is in the middle.
    stage.touch = touch;
    let most = 0;
    for (let i = 0; i < 6 * 30; i++) {
      stage.draw(1, 1 / 30);
      most = Math.max(most, pen.words.filter((l) => Math.abs((l.ax + l.bx) / 2 - w / 2) < w * 0.1).length);
    }
    // From the lawn the bed goes straight on to the landing, without a card.
    if (!(carry && lawns.includes(make) && end === "won")) expect(most).toBeGreaterThan(30);

    // On from here: to the next stage by itself, or with a press. After the run
    // that press begins a new round, with the takeoff.
    if (carry && end !== "lost" && !runs.includes(make)) { expect(handed.length).toBe(1); continue; }
    expect(handed.length).toBe(0);
    stage.go();
    if (carry && end === "won") { expect(handed.length).toBe(1); continue; }
    expect(stage.state).toBe("play");
    stage.draw(1, 1 / 30);
    // After the bang, beside the reactor and not back at the ship.
    if (runs.includes(make)) expect(Math.hypot(stage.world.dog.x - stage.world.reactor.x, stage.world.dog.y - stage.world.reactor.y) < 300).toBe(end === "lost");
  }
}, 20000);
