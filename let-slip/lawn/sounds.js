// What the lawn sounds like, by the name of the event in the rules. p is -1..1.
import { createTune } from "../shared/tune.js";
import { chord } from "../shared/voices.js";

export const SOUNDS = {
  // The same voice as in the wave.
  bark(s, p) {
    s.tone({ f: 620, to: 210, t: 0.11, type: "sawtooth", gain: 0.13, pan: p, low: 1500 });
    s.noise({ f: 1300, q: 0.8, t: 0.07, gain: 0.08, pan: p });
  },
  gate(s) { s.tone({ f: 190, to: 330, t: 0.7, type: "sawtooth", gain: 0.05, low: 900 }); chord(s, [392, 523], { gap: 0.18, t: 0.4, gain: 0.1 }); },
  cone(s) { s.tone({ f: 240, to: 480, t: 0.12, type: "triangle", gain: 0.13 }); s.noise({ f: 700, q: 0.7, t: 0.35, gain: 0.07 }); },
  bare(s) { s.tone({ f: 420, to: 230, t: 0.1, type: "triangle", gain: 0.09 }); },
  part(s) { chord(s, [784, 659], { gap: 0.16, t: 0.4, gain: 0.09 }); },
  // The two that go with the beat; the stage knows when.
  turns(s, p) { s.noise({ f: 5200, q: 2, t: 0.05, gain: 0.06, pan: p }); s.noise({ f: 5200, q: 2, t: 0.05, gain: 0.05, at: 0.08, pan: p }); },
  burst(s, p) { s.noise({ f: 2600, q: 0.6, t: 0.5, gain: 0.08, pan: p, attack: 0.03 }); },
  rear(s, p) { for (let i = 0; i < 7; i++) s.noise({ f: 6200, q: 3, t: 0.035, gain: 0.07, at: i * 0.055, pan: p }); s.tone({ f: 660, to: 880, t: 0.12, type: "triangle", gain: 0.1, pan: p }); },
  strike(s, p) { s.noise({ f: 3800, q: 0.8, t: 0.2, gain: 0.13, pan: p }); },
  gone(s, p) { s.noise({ f: 4200, q: 1, t: 0.4, gain: 0.07, pan: p }); s.tone({ f: 520, to: 300, t: 0.22, type: "triangle", gain: 0.12, pan: p }); },
  // A cough, a squeeze, and somebody else at the wheel.
  stall(s, p) { for (const at of [0, 0.16, 0.38]) { s.noise({ f: 340, q: 0.8, t: 0.1, gain: 0.13, at, pan: p }); s.tone({ f: 120, to: 62, t: 0.12, type: "sawtooth", gain: 0.08, at, pan: p, low: 600 }); } },
  dry(s, p) { s.tone({ f: 300, to: 620, t: 0.3, type: "sine", gain: 0.1, pan: p }); s.noise({ f: 1700, q: 0.8, t: 0.3, gain: 0.07, pan: p }); },
  drive(s, p) { s.tone({ f: 80, to: 210, t: 0.7, type: "sawtooth", gain: 0.12, pan: p, low: 900 }); s.tone({ f: 523, t: 0.09, type: "square", gain: 0.05, at: 0.12, pan: p }); s.tone({ f: 523, t: 0.16, type: "square", gain: 0.05, at: 0.26, pan: p }); },
  hit(s) { s.tone({ f: 640, to: 130, t: 0.42, type: "triangle", gain: 0.24 }); s.noise({ f: 1800, t: 0.25, gain: 0.14 }); },
  wake(s) { s.tone({ f: 260, to: 520, t: 0.18, type: "triangle", gain: 0.12 }); },
  home(s) { chord(s, [392, 494, 587, 784], { gap: 0.11, t: 0.5, gain: 0.12 }); },
  lost(s) { chord(s, [392, 330, 294, 262], { gap: 0.15, t: 0.4, gain: 0.13 }); },
};

// A Sunday afternoon, two notes to the beat of the sprinklers.
const SUNDAY = [0, null, 7, 4, 9, null, 7, 4, 5, null, 12, 9, 7, null, 11, 7, 0, null, 7, 4, 9, 12, 9, 4, 2, null, 9, 5, 7, 7, 11, null];
export const createMusic = (s) => createTune(s, { notes: SUNDAY, pace: [200, 200], gain: 0.13, swing: 0.16 });
