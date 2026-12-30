// What the landing sounds like, by the name of the event in the rules.
import { createTune } from "../shared/tune.js";
import { bark, chord } from "../shared/voices.js";

export const SOUNDS = {
  // One, two: the third is up to the player.
  round(s, n) { s.tone({ f: [0, 392, 494, 587][n] || 587, t: 0.35, type: "triangle", gain: 0.18 }); },
  early(s) { s.tone({ f: 300, to: 260, t: 0.12, type: "triangle", gain: 0.1 }); },
  sigh(s) { s.tone({ f: 420, to: 190, t: 0.9, type: "triangle", gain: 0.12, attack: 0.08 }); s.noise({ f: 900, q: 0.6, t: 0.9, gain: 0.09, attack: 0.15 }); },
  again(s) { s.tone({ f: 260, to: 390, t: 0.15, type: "triangle", gain: 0.1 }); },
  down(s, lovely) {
    s.noise({ f: 320, q: 0.6, t: 0.5, gain: 0.12, attack: 0.04 });
    s.tone({ f: 98, to: 82, t: 0.6, type: "sine", gain: 0.25 });
    chord(s, lovely ? [294, 370, 440, 587, 740, 880, 1175] : [294, 370, 440, 587], { gap: 0.1, t: 1.1, gain: 0.12 });
    if (lovely) bark(s, 1, 1.15);
  },
};

const LULLABY = [0, 7, 4, 0, 7, 4];
export const createMusic = (s) => createTune(s, { notes: LULLABY, pace: [200, 200], gain: 0.12 });
