// Sounds that more than one stage makes.
export const chord = (s, notes, { gap = 0.09, t = 0.35, gain = 0.16, type = "triangle" } = {}) =>
  notes.forEach((f, i) => s.tone({ f, t, gain, type, at: i * gap }));

// A bark is mostly a downward chirp with some gravel on top.
export function bark(s, at = 0, high = 1) {
  s.tone({ f: 620 * high, to: 210 * high, t: 0.13, type: "sawtooth", gain: 0.2, at, low: 1500 });
  s.tone({ f: 310 * high, to: 120 * high, t: 0.15, type: "square", gain: 0.1, at, low: 900 });
  s.noise({ f: 1300, q: 0.8, t: 0.1, gain: 0.12, at });
}
