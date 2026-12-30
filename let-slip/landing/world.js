// The landing: a dog turns three times before it lies down, and so does the
// bed. The rules, without a screen or a speaker.
//   input: { lie: held? }
//   world.phase: "turn", "sigh" (it didn't line up: three more), "down"
import { STEP } from "../shared/clock.js";

export const TURNS = 3, FULL = 360;

export function newWorld(feel) {
  return {
    feel, t: 0, phase: "turn", angle: 0, since: 0, misses: 0, off: null, lovely: false, was: true, events: [],
    // Which time around it is: 1, 2, 3.
    get turn() { return Math.min(TURNS, Math.floor(this.angle / FULL) + 1); },
    // What counts right now.
    get close() { return Math.min(90, this.feel.close + this.misses * this.feel.kinder); },
    emit(type, more) { this.events.push({ type, more }); },
  };
}

export function step(world, input) {
  const { feel } = world, pressed = input.lie && !world.was;
  world.was = !!input.lie;
  world.t += STEP;
  world.since += STEP;
  if (world.phase === "sigh") {
    if (world.since < feel.sigh) return;
    Object.assign(world, { phase: "turn", angle: 0, since: 0, off: null });
    world.emit("again");
    return;
  }
  if (world.phase !== "turn") return;
  const before = Math.floor(world.angle / FULL);
  world.angle += FULL / feel.turn * STEP;
  const after = Math.floor(world.angle / FULL);
  if (after > before) world.emit("round", after);
  const off = world.angle - TURNS * FULL;
  if (pressed) {
    // Nobody lies down after two.
    if (world.angle < (TURNS - 1) * FULL + 20) return world.emit("early", world.turn);
    return settle(world, off);
  }
  if (off > world.close) settle(world, off);
}

function settle(world, off) {
  world.off = off;
  world.since = 0;
  if (Math.abs(off) <= world.close) {
    world.phase = "down";
    world.lovely = Math.abs(off) <= world.feel.lovely;
    world.emit("down", world.lovely);
  } else {
    world.phase = "sigh";
    world.misses++;
    world.emit("sigh", off);
  }
}
