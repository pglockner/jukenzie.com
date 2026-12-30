// What the race adds to the sounds of the base, which it uses as they are.
import { SOUNDS as BASE } from "../run/sounds.js";

export const SOUNDS = {
  ...BASE,
  // Back on the seat: the better he hits it, and the more often, the higher.
  lands(s, { good, row }) {
    const f = 392 * 2 ** (Math.min(row, 8) / 12 * 2);
    s.noise({ f: 480, q: 1.2, t: 0.09, gain: 0.16 });
    s.tone({ f, to: f * 1.02, t: 0.12, type: "triangle", gain: 0.15 });
    if (good) { s.tone({ f: f * 1.5, t: 0.3, type: "triangle", gain: 0.14, at: 0.08 }); s.tone({ f: f * 3, t: 0.2, gain: 0.04, at: 0.12 }); }
  },
  shove(s, by) { s.noise({ f: 420, q: 1, t: 0.09, gain: 0.2 * by }); s.tone({ f: 300, to: 420, t: 0.12, type: "square", gain: 0.05 * by, low: 1500 }); },
  hops(s) { s.tone({ f: 260, to: 620, t: 0.2, type: "triangle", gain: 0.2 }); s.noise({ f: 1200, q: 2, t: 0.05, gain: 0.12 }); },
  // The ground breaks from the door outward, and then it is a long way down.
  crack(s, long) { for (let i = 0; i < 8; i++) s.noise({ f: 340 + i * 60, q: 1.4, t: 0.07, gain: 0.04 + i * 0.014, at: 0.06 + i * 0.09 }); s.tone({ f: 720, to: 130, t: long - 0.5, type: "triangle", gain: 0.13, at: 0.45 }); },
  thud(s, near) { s.noise({ f: 220, q: 0.7, t: 0.12, gain: 0.3 * near }); s.tone({ f: 110, to: 50, t: 0.14, gain: 0.25 * near }); },
  slides(s) { s.noise({ f: 1100, q: 0.8, t: 1.1, gain: 0.12 }); s.tone({ f: 520, to: 260, t: 1, type: "triangle", gain: 0.05 }); },
  boosts(s) { s.noise({ f: 260, q: 0.5, t: 2.2, gain: 0.25, attack: 0.3 }); },
  gulp(s) { s.tone({ f: 420, to: 60, t: 0.4, type: "sawtooth", gain: 0.16, low: 900 }); s.tone({ f: 90, to: 200, t: 0.16, gain: 0.35, at: 0.42 }); s.tone({ f: 200, to: 90, t: 0.12, gain: 0.25, at: 0.95 }); },
  knock(s) { s.noise({ f: 900, q: 1, t: 0.1, gain: 0.25 }); s.tone({ f: 260, to: 120, t: 0.2, type: "triangle", gain: 0.22 }); },
};
