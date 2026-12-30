// How much harder a round is than the first one. Everything about round one is
// in the stages' own files (feel.js, yard.js, meeting.js, bases/first.js) and
// stays as it is; from round two on the numbers here take the place of those.
// It gets harder by a step each round, up to round five, and then stays: even
// the clumsy simulated player still wins that one often enough.
export const HARDEST = 3;
export const hardOf = (round) => Math.max(0, Math.min(HARDEST, round - 2));

const at = (hard, ...steps) => steps[hard];

// The lawn and its beat speed up together, so that the bed falls as far in a
// beat as ever and what is timed to that still fits.
const pace = (hard) => at(hard, 1.12, 1.21, 1.28, 1.36);
const two = (v) => Math.round(v * 100) / 100;

export const HARD = {
  flight: (h) => ({ trip: at(h, 52, 50, 48, 46), ballSpeed: at(h, 162, 168, 174, 180), ballMost: at(h, 230, 236, 242, 248) }),
  wave: (h) => ({ hand: at(h, 0.75, 0.71, 0.67, 0.63), diveSpeed: at(h, 228, 242, 254, 268), shotSpeed: at(h, 174, 186, 196, 208), comeSpeed: at(h, 520, 540, 560, 580), coneTime: at(h, 0.9, 0.85, 0.8, 0.75), coneRest: at(h, 4.5, 4.75, 5, 5.5) }),
  landing: (h) => ({ turn: at(h, 1.65, 1.5, 1.4, 1.3) }),
  base: (h) => ({ countdown: at(h, 36, 33, 30, 28) }),
  race: (h) => ({ cruise: at(h, 340, 350, 370, 390), follows: at(h, 0.77, 0.78, 0.78, 0.79) }),
  // Head Office has the shorter way out. In round three nobody is to be rushed.
  office: (h) => ({ countdown: at(h, 33, 31, 26, 21) }),
  lawn: (h) => ({ fall: Math.round(95 * pace(h)), beat: two(0.6 / pace(h)), snakeRears: at(h, 0.9, 0.87, 0.84, 0.8) }),
};
