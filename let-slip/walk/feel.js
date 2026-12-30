// Every number of the walk. Units: as in the base; speeds are per second. The
// panel (?tune, key ~) changes these live.
//   name: [value, lowest, highest, step, what it does]
export const FEEL = {
  trot:  [105, 40, 300, 5, "how fast he goes by himself"],
  hurry: [178, 60, 400, 2, "how fast he goes with a key held"],
  back:  [100, 0, 300, 5, "how fast he goes back"],
  leash: [170, 0, 600, 10, "how far back the leash lets him"],
  haste: [420, 50, 2000, 10, "how fast he starts and stops"],
  sets:  [1.1, 0, 5, 0.1, "seconds with no key held until he trots on by himself"],
};
export const FEELS = {};
