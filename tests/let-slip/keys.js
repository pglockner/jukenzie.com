// A recorded run is a list of [steps, keys]: L, R (left, right), J (jump), D (down).
import { step } from "../../let-slip/run/world.js";

export const inputOf = (keys) => ({
  x: (keys.includes("R") ? 1 : 0) - (keys.includes("L") ? 1 : 0),
  jump: keys.includes("J"),
  down: keys.includes("D"),
});

export function play(world, recording, each) {
  for (const [steps, keys] of recording) {
    const input = inputOf(keys);
    for (let i = 0; i < steps; i++) {
      step(world, input);
      each?.(world);
      world.events.length = 0;
    }
  }
  return world;
}
