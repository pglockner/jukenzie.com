// What the flight sounds like, by the name of the event in the rules. The wind
// makes no sound. There is no wind.
import { createTune } from "../shared/tune.js";
import { bark, chord } from "../shared/voices.js";

const LETTERS = [523, 587, 659, 784, 880, 1047]; // up a scale with every letter
export const SOUNDS = {
  throw(s) { s.tone({ f: 300, to: 620, t: 0.12, type: "triangle", gain: 0.12 }); },
  stick(s) { s.tone({ f: 330, to: 250, t: 0.07, type: "triangle", gain: 0.2 }); s.noise({ f: 900, q: 2, t: 0.03, gain: 0.12 }); },
  wall(s) { s.tone({ f: 210, t: 0.04, type: "triangle", gain: 0.08 }); },
  letter(s, n) { s.tone({ f: LETTERS[n % 6] * (n % 12 > 5 ? 2 : 1), t: 0.13, type: "triangle", gain: 0.14 }); s.noise({ f: 3400, q: 0.8, t: 0.09, gain: 0.12 }); },
  gift(s) { chord(s, [659, 784, 1047], { gap: 0.05, t: 0.2, gain: 0.13 }); s.noise({ f: 2600, t: 0.22, gain: 0.1 }); },
  back(s) { s.tone({ f: 620, to: 330, t: 0.14, type: "triangle", gain: 0.1 }); },
  cleared(s) { chord(s, [392, 494, 587, 784, 988], { gap: 0.09, t: 0.5, gain: 0.14 }); bark(s, 0.55, 1.2); },
  start(s) { s.noise({ f: 200, q: 0.6, t: 1.6, gain: 0.3, attack: 0.3 }); bark(s, 0.1, 1.1); },
  there(s) { chord(s, [262, 247, 233], { gap: 0.2, t: 0.45, gain: 0.14 }); },
};

// On the way somewhere, and in no hurry at all.
export const createMusic = (s) => createTune(s, {
  notes: [0, 7, 9, 7, 4, 7, 9, 12, 5, 9, 12, 9, 7, 4, 2, -1, 0, 4, 7, 9, 10, 9, 7, 4, 5, 6, 7, 9, 7, 5, 4, 2],
  pace: [104, 152], gain: 0.15, swing: 0.24,
});
