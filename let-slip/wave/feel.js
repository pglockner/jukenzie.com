// Every number of the wave. The field is 440 wide and 560 high; speeds are per
// second. The panel (?tune, key ~) changes these live.
//   name: [value, lowest, highest, step, what it does]
export const FEEL = {
  bedSpeed:  [370, 100, 800, 10, "how fast the arrow keys carry the bed"],
  bedEase:   [15, 2, 50, 1, "how quickly it gets going and stops (low = slides)"],
  bedFollow: [24, 4, 60, 1, "how closely it follows the mouse or a finger"],
  barkEvery: [0.42, 0.08, 1.2, 0.01, "seconds between two barks, held"],
  barkMost:  [2, 1, 12, 1, "how many barks can be on their way at once"],
  barkSpeed: [500, 150, 1200, 10, "how fast a bark goes up"],
  barkWide:  [7, 3, 40, 1, "how wide a bark is when it leaves (half of it)"],
  barkGrow:  [9, 0, 100, 1, "how much wider it gets per second"],
  barkForce: [1, 0.5, 5, 0.5, "how much one bark counts"],
  barkGoes:  [1, 1, 8, 1, "how many aliens one bark can reach before it is used up"],
  coneTime:  [1, 0.2, 6, 0.05, "seconds the cone stays on, at most"],
  coneRest:  [4, 0.5, 20, 0.5, "seconds after it until it can be put on again"],
  shotSpeed: [165, 60, 400, 5, "how fast a bullet point falls"],
  comeSpeed: [500, 100, 800, 10, "how fast aliens come in"],
  diveSpeed: [215, 80, 500, 5, "how fast aliens dive"],
  hand:      [0.8, 0.2, 2, 0.05, "seconds an alien holds up a hand before it leaves the ranks"],
  beat:      [0.6, 0.3, 1.2, 0.02, "seconds from one beat to the next; everything they do is on it"],
};

// WOOF, the table above, is the voice. The others are there to compare it with
// (keys 1, 2, 3 with the panel open).
export const FEELS = {
  YAP:  { barkEvery: 0.2, barkMost: 5, barkSpeed: 780, barkWide: 3, barkGrow: 3, barkForce: 0.5, bedSpeed: 430, bedEase: 22 },
  WOOF: {},
  BOOF: { barkEvery: 0.9, barkMost: 2, barkSpeed: 390, barkWide: 11, barkGrow: 20, barkForce: 2, barkGoes: 2, bedSpeed: 320, bedEase: 9 },
};
