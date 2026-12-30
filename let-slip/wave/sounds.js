// What the wave sounds like, by the name of the event in the rules. pan is
// -1..1. (There is no sound in space.)
import { createTune } from "../shared/tune.js";
import { bark, chord } from "../shared/voices.js";

// How high Jukenzie barks, by what a bark is worth.
const voice = (force) => (force < 1 ? 1.5 : force > 1 ? 0.62 : 1);
export const SOUNDS = {
  bark(s, p, e, feel) {
    const high = voice(feel.barkForce) * (0.97 + (e.x % 7) * 0.01);
    s.tone({ f: 620 * high, to: 210 * high, t: 0.11, type: "sawtooth", gain: 0.11, pan: p, low: 1500 });
    s.noise({ f: 1300 * high, q: 0.8, t: 0.07, gain: 0.07, pan: p });
  },
  told(s, p) { s.tone({ f: 420, to: 560, t: 0.09, type: "square", gain: 0.05, pan: p, low: 1800 }); },
  leave(s, p) { for (let i = 0; i < 4; i++) s.tone({ f: 780 - i * 120, to: 260, t: 0.09, type: "square", gain: 0.05, at: i * 0.035, pan: p, low: 2400 }); s.noise({ f: 2400, t: 0.12, gain: 0.08, pan: p }); },
  hand(s, p) { s.tone({ f: 880, t: 0.07, type: "triangle", gain: 0.1, pan: p }); s.tone({ f: 1175, t: 0.1, type: "triangle", gain: 0.1, at: 0.09, pan: p }); },
  dive(s, p) { s.tone({ f: 720, to: 190, t: 0.9, type: "triangle", gain: 0.09, pan: p }); },
  point(s, p) { s.tone({ f: 1300, to: 900, t: 0.05, type: "square", gain: 0.05, pan: p, low: 3000 }); },
  cone(s) { s.tone({ f: 240, to: 480, t: 0.12, type: "triangle", gain: 0.14 }); s.noise({ f: 2800, q: 3, t: 0.06, gain: 0.08 }); },
  bare(s) { s.tone({ f: 420, to: 230, t: 0.1, type: "triangle", gain: 0.1 }); },
  notyet(s) { s.tone({ f: 150, to: 95, t: 0.12, type: "triangle", gain: 0.16 }); s.noise({ f: 500, t: 0.05, gain: 0.06 }); }, // a cone that isn't there
  ready(s) { s.tone({ f: 660, to: 990, t: 0.09, type: "triangle", gain: 0.07 }); },
  again(s, p) { s.tone({ f: 980, to: 240, t: 1, type: "triangle", gain: 0.08, pan: p }); },
  cart(s) { for (let i = 0; i < 5; i++) s.tone({ f: 1900 + (i % 2) * 260, t: 0.04, type: "triangle", gain: 0.1, at: i * 0.12 }); }, // one wheel squeaks
  lands(s, p) { s.tone({ f: 1250, to: 1100, t: 0.07, type: "triangle", gain: 0.1, pan: p }); },
  clank(s, p) { s.tone({ f: 540, to: 500, t: 0.14, type: "square", gain: 0.05, pan: p, low: 2200 }); s.noise({ f: 3200, q: 2, t: 0.09, gain: 0.07, pan: p }); },
  spill(s, p) { for (let i = 0; i < 4; i++) s.tone({ f: 1500 - i * 210, to: 700, t: 0.08, type: "triangle", gain: 0.09, at: i * 0.05, pan: p }); s.noise({ f: 2600, t: 0.2, gain: 0.08, pan: p }); },
  snack(s, p) { s.noise({ f: 1900, q: 2, t: 0.05, gain: 0.4, pan: p }); s.noise({ f: 1700, q: 2, t: 0.06, gain: 0.34, at: 0.14, pan: p }); }, // crunch
  bounce(s, p) { s.tone({ f: 980, to: 1480, t: 0.12, type: "triangle", gain: 0.16, pan: p }); },
  noted(s, p) { s.tone({ f: 520, to: 390, t: 0.1, type: "triangle", gain: 0.1, pan: p }); }, // a rubber stamp, softly
  item(s) { chord(s, [784, 659], { gap: 0.16, t: 0.4, gain: 0.1 }); }, // a gong, more or less
  nochair(s, p) { s.tone({ f: 300, to: 60, t: 0.9, type: "sawtooth", gain: 0.16, pan: p, low: 900 }); chord(s, [330, 311, 294, 277], { gap: 0.14, t: 0.25, gain: 0.1 }); },
  hit(s) { s.tone({ f: 640, to: 130, t: 0.42, type: "triangle", gain: 0.24 }); s.noise({ f: 1800, t: 0.25, gain: 0.14 }); },
  wake(s) { s.tone({ f: 260, to: 520, t: 0.18, type: "triangle", gain: 0.12 }); },
  won(s) { chord(s, [262, 330, 392, 523, 659, 784], { gap: 0.1, t: 0.6 }); bark(s, 0.75); bark(s, 0.95, 1.1); },
  lost(s) { chord(s, [392, 330, 294, 262], { gap: 0.15, t: 0.4, gain: 0.13 }); },
};

// A march for people who are sitting down. A hundred beats a minute, like the
// ranks; so it stays in step with them unless someone changes the beat.
const MARCH = [0, 7, 0, 7, 3, 7, 0, 7, 5, 12, 5, 12, 3, 10, 2, 7, 0, 7, 0, 7, 3, 8, 3, 8, 5, 5, 7, 7, 0, 7, 0, null];
export const createMusic = (s) => createTune(s, { notes: MARCH, pace: [200, 200], gain: 0.14 });
