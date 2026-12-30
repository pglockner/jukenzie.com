// A walking bass, written a few notes ahead of time.
//   notes: half tones above the lowest C, one per beat
//   pace: beats a minute, at ease and in a hurry
const C = 65.41;

export function createTune(s, { notes, pace: [ease, hurried], gain = 0.2, swing = 0 }) {
  let next = 0, i = 0;
  return {
    // Called often.
    tick(hurry) {
      if (!s.on) { next = 0; return; }
      const beat = 60 / (hurry ? hurried : ease);
      if (next < s.now) next = s.now + 0.05;
      while (next < s.now + 0.15) {
        const at = next - s.now, n = notes[i % notes.length];
        if (n !== null) {
          const f = C * 2 ** (n / 12);
          s.tone({ f, t: beat * 0.85, type: "triangle", gain, at });
          s.tone({ f: f * 2, t: beat * 0.35, type: "sine", gain: gain / 4, at });
        }
        if (i % 2) s.noise({ f: 7000, q: 1, t: 0.03, gain: gain * 0.11, at });
        if (hurry && i % 4 === 3) s.noise({ f: 1700, q: 1, t: 0.05, gain: gain * 0.17, at: at + beat / 2 });
        next += beat * (i % 2 ? 1 - swing : 1 + swing);
        i++;
      }
    },
    restart() { i = 0; next = 0; },
  };
}
