// What everything in the base sounds like, by the name of the event in the
// rules. near is 0..1 (how close), pan is -1..1.
import { bark, chord } from "../shared/voices.js";
import { createTune } from "../shared/tune.js";

export const SOUNDS = {
  jump(s) { s.tone({ f: 210, to: 520, t: 0.17, type: "triangle", gain: 0.22 }); },
  land(s, n, p, speed) { s.noise({ f: 240, q: 0.7, t: 0.09, gain: 0.1 + speed / 2200 }); s.tone({ f: 120, to: 60, t: 0.1, gain: 0.1 + speed / 2600 }); },
  bump(s) { s.tone({ f: 1500, to: 1250, t: 0.12, gain: 0.09 }); s.tone({ f: 2270, t: 0.09, gain: 0.04 }); }, // helmet glass
  paw(s) { s.noise({ f: 1900, q: 1.5, t: 0.03, gain: 0.07 }); },
  break(s, n, p) { for (let i = 0; i < 7; i++) s.tone({ f: 900 - i * 95, to: 300, t: 0.1, type: "square", gain: 0.05, at: i * 0.035, pan: p, low: 2400 }); s.noise({ f: 2600, t: 0.2, gain: 0.12, pan: p }); },
  shut(s, n, p) { s.tone({ f: 1100, to: 700, t: 0.12, type: "triangle", gain: 0.2, pan: p }); s.noise({ f: 3200, q: 4, t: 0.06, gain: 0.12, pan: p }); },
  lid(s, n, p) { s.tone({ f: 700, to: 1000, t: 0.08, type: "triangle", gain: 0.1 * n, pan: p }); },
  rattle(s, n, p) { for (let i = 0; i < 9; i++) s.noise({ f: 3000 + (i % 2) * 900, q: 6, t: 0.03, gain: 0.1 * n, at: i * 0.085, pan: p }); },
  spit(s, n, p) { s.noise({ f: 700, q: 0.8, t: 0.3, gain: 0.22 * n, pan: p }); s.tone({ f: 180, to: 520, t: 0.18, type: "sawtooth", gain: 0.1 * n, pan: p, low: 1200 }); },
  splat(s, n, p) { s.noise({ f: 420, t: 0.12, gain: 0.22 * n, pan: p }); },
  "laser-aim"(s, n, p) { for (const i of [0, 1, 2]) s.tone({ f: 1250, t: 0.04, gain: 0.07 * n, at: i * 0.23, pan: p }); },
  "laser-fire"(s, n, p) { s.tone({ f: 95, to: 88, t: 0.9, type: "sawtooth", gain: 0.2 * n, pan: p, low: 1300, attack: 0.02 }); s.tone({ f: 1900, to: 240, t: 0.12, type: "square", gain: 0.05 * n, pan: p }); },
  swallow(s, n, p) { s.tone({ f: 420, to: 70, t: 0.35, type: "sawtooth", gain: 0.16 * n, pan: p, low: 900 }); s.tone({ f: 90, to: 160, t: 0.22, gain: 0.3 * n, at: 0.42, pan: p }); },
  awe(s, n, p) { for (const [i, f] of [523, 659, 784].entries()) s.tone({ f, t: 0.5, type: "triangle", gain: 0.06 * n, at: i * 0.12, pan: p }); },
  zap(s, n, p) { s.tone({ f: 1600, to: 200, t: 0.25, type: "square", gain: 0.07 * n, pan: p }); SOUNDS.break(s, n * 0.7, p); },
  melt(s, n, p) { s.noise({ f: 4200, q: 0.6, t: 0.35, gain: 0.07 * n, pan: p }); },
  bed(s) { chord(s, [392, 494, 587], { gap: 0.07, gain: 0.1 }); },
  find(s) { chord(s, [523, 659, 784, 1047], { gap: 0.08, gain: 0.13 }); bark(s, 0.42, 1.3); },
  hit(s) { s.tone({ f: 640, to: 130, t: 0.42, type: "triangle", gain: 0.24 }); s.noise({ f: 1800, t: 0.25, gain: 0.14 }); },
  wake(s) { s.tone({ f: 260, to: 520, t: 0.18, type: "triangle", gain: 0.12 }); },
  switch(s) { s.noise({ f: 180, t: 0.12, gain: 0.5, type: "lowpass" }); s.tone({ f: 70, to: 38, t: 1.6, type: "sawtooth", gain: 0.3, low: 500 }); chord(s, [262, 330, 392, 523], { gap: 0.11, t: 0.5 }); bark(s, 0.7); },
  // The chair: castors over the floor, then up it goes.
  sit(s, n, p) { s.noise({ f: 480, q: 1.2, t: 0.12, gain: 0.2, pan: p }); s.tone({ f: 190, to: 330, t: 0.16, type: "triangle", gain: 0.16, pan: p }); s.tone({ f: 1250, to: 1500, t: 0.07, gain: 0.05, at: 0.1, pan: p }); },
  castor(s, fast) { s.noise({ f: 1500 + fast * 1700, q: 5, t: 0.022, gain: 0.05 + fast * 0.09 }); },
  curb(s, n, p, speed) { s.noise({ f: 260, q: 0.8, t: 0.12, gain: 0.12 + speed / 1500, pan: p }); s.tone({ f: 150, to: 70, t: 0.14, type: "square", gain: 0.12 * n, low: 700, pan: p }); },
  toss(s, n, p, speed) { s.tone({ f: 330, to: 700 + speed * 1.8, t: 0.42, type: "triangle", gain: 0.2, attack: 0.03, pan: p }); },
  bowl(s, n, p) { for (const [i, f] of [820, 610, 930, 540, 720].entries()) s.tone({ f, to: f * 0.8, t: 0.09, type: "triangle", gain: 0.17, at: i * 0.045, pan: p }); s.noise({ f: 900, q: 1.5, t: 0.16, gain: 0.25, pan: p }); SOUNDS.break(s, n, p); },
  sits(s, n, p) { s.tone({ f: 440, to: 880, t: 0.2, type: "square", gain: 0.06 * n, low: 1800, pan: p }); s.noise({ f: 480, q: 1.2, t: 0.1, gain: 0.14 * n, pan: p }); },
  key(s, n, p, f) { s.tone({ f, t: 0.7, type: "triangle", gain: 0.17 * n, pan: p }); s.tone({ f: f * 2.01, t: 0.3, gain: 0.05 * n, pan: p }); s.tone({ f: f * 0.993, t: 0.6, type: "sawtooth", gain: 0.025 * n, low: 1500, pan: p }); },
  tick(s, left) { s.tone({ f: left <= 10 ? 990 : 660, t: 0.05, type: "square", gain: left <= 10 ? 0.07 : 0.04 }); },
  won(s) { chord(s, [262, 330, 392, 523, 659, 784], { gap: 0.1, t: 0.6 }); bark(s, 0.75); bark(s, 0.95, 1.1); s.noise({ f: 260, q: 0.5, t: 2.6, gain: 0.25, attack: 0.4 }); },
  boom(s) { s.noise({ f: 130, t: 2.4, gain: 0.8, type: "lowpass" }); s.tone({ f: 90, to: 24, t: 1.9, gain: 0.5 }); for (let i = 0; i < 9; i++) s.tone({ f: 1500 - i * 120, to: 300, t: 0.3, gain: 0.03, at: 0.15 + i * 0.12, type: "triangle" }); },
};

// The music is a walking bass. Nobody on the base has remarked on it.
const WALK = [0, 3, 5, 6, 7, 10, 7, 5, 5, 8, 10, 11, 12, 10, 8, 5, 0, 3, 5, 6, 7, 3, 5, 3, 7, 5, 3, 2, 0, -2, -5, -1];
export const createMusic = (s) => createTune(s, { notes: WALK, pace: [112, 184] });
