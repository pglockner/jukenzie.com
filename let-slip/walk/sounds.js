// The walk's sounds. The tune is a music box that his steps turn; the lawn hums
// the low notes. notes: half tones above a C, one for each step, null for none.
import { chord } from "../shared/voices.js";
import { scatter } from "../shared/scatter.js";

const _ = null;
const HIGH = [
  4, _, 7, _, 12, _, 11, 9, 7, _, 4, _, 2, _, _, _,
  5, _, 9, _, 12, _, 9, _, 7, _, _, 4, 7, _, _, _,
  4, _, 7, _, 12, _, 14, 12, 9, _, 7, _, 12, _, _, _,
  14, _, 12, 11, 9, _, 11, _, 12, _, _, 7, 4, _, _, _,
];
const LOW = [0, -5, 5, 0, 0, 5, -5, 0].flatMap((n) => [n, n + 7]); // one for every four steps
const at = (list, i) => list[((i % list.length) + list.length) % list.length];
const C = 523.25;

// One note, soft, with a little bell on top.
function box(s, n, gain, piano) {
  const f = C * 2 ** (n / 12);
  s.tone({ f, t: 0.9, type: "triangle", gain: gain * 0.8 });
  s.tone({ f: f * 2, t: 0.4, gain: gain * 0.35 });
  if (piano) s.tone({ f: f / 2 * 1.006, t: 0.8, type: "sawtooth", gain: gain * 0.3, low: 1600 }); else s.tone({ f: f * 4.02, t: 0.12, gain: gain * 0.12 });
}

export function playStep(s, i, { piano = false, gain = 0.13 } = {}) {
  s.noise({ f: 1900, q: 1.5, t: 0.03, gain: 0.05 }); // a paw
  if (at(HIGH, i) !== null) box(s, at(HIGH, i), gain, piano);
  if (((i % 4) + 4) % 4 === 0) {
    const n = at(LOW, Math.floor(i / 4)), f = C / 4 * 2 ** (n / 12);
    s.tone({ f, t: 0.75, type: "triangle", gain: gain * 1.2, attack: 0.04 });
    s.tone({ f: f * 1.005, t: 0.7, type: "sawtooth", gain: gain * 0.35, low: 380, attack: 0.08 }); // it hums
  } else if (((i % 4) + 4) % 4 === 2) s.tone({ f: C / 2 * 2 ** ((at(LOW, Math.floor(i / 4)) + 4) / 12), t: 0.35, type: "triangle", gain: gain * 0.4 });
}

// For going to sleep: the first part once more, by itself, and slower.
export function createLullaby(s) {
  let i = 0, wait = 0;
  return {
    tick(dt) { if (!s.on || i >= 32) return; wait -= dt; if (wait <= 0) { wait += 0.36 + i * 0.006; if (at(HIGH, i) !== null) box(s, at(HIGH, i), 0.075); if (i % 8 === 0) s.tone({ f: C / 4 * 2 ** (at(LOW, i / 4) / 12), t: 1.4, type: "triangle", gain: 0.1, attack: 0.1 }); i++; } },
    restart() { i = 0; wait = 0; },
  };
}

let n = 0;
export const SOUNDS = {
  // One of a great many shoes.
  shoe(s, gain, pan) { n++; s.noise({ f: 500 + scatter(n) * 1500, q: 2.2, t: 0.03, gain: gain * (0.5 + scatter(n + 50) * 0.5), pan }); },
  grass(s, gain) { s.noise({ f: 3600, q: 0.7, t: 0.28, gain, attack: 0.1 }); },
  leash(s) { s.tone({ f: 1300, to: 1700, t: 0.06, gain: 0.08 }); s.noise({ f: 3000, q: 5, t: 0.05, gain: 0.08 }); },
  walk(s) { chord(s, [262, 330, 392, 523], { gap: 0.14, t: 0.9, gain: 0.13 }); },
  sniff(s) { for (const i of [0, 1, 2]) s.noise({ f: 2300 + i * 200, q: 1.2, t: 0.09, gain: 0.07, at: i * 0.15, attack: 0.04 }); },
  turn(s, n) { chord(s, [[196, 247], [220, 262], [247, 294, 392]][n - 1] || [], { gap: 0.1, t: 0.6, gain: 0.09 }); SOUNDS.grass(s, 0.09); },
  lies(s) { s.noise({ f: 700, q: 0.5, t: 1.1, gain: 0.12, attack: 0.3 }); s.tone({ f: 196, to: 131, t: 1.2, type: "triangle", gain: 0.12, attack: 0.15 }); },
  lamp(s) { s.tone({ f: 1500, t: 0.03, type: "square", gain: 0.03 }); chord(s, [523, 659], { gap: 0.08, t: 0.6, gain: 0.05 }); },
};
