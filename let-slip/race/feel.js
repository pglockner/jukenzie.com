// Every number of the race. How he jumps is the base's own (run/feel.js), so that
// his paws know it already. Units as there: one tile is 40, speeds are per second.
//   name: [value, lowest, highest, step, what it does]
export const FEEL = {
  cruise:  [350, 150, 700, 10, "how fast the chair rolls where it is level"],
  steep:   [560, 0, 1500, 20, "how much faster downhill (per unit of slope)"],
  lean:    [80, 0, 250, 5, "how much faster or slower he makes it by leaning"],
  settle:  [1.4, 0.2, 6, 0.1, "how quickly the chair takes on a new speed"],
  keeps:   [3, 0, 12, 0.25, "how much the chair minds where he is while he is in the air"],
  catches: [34, 10, 90, 2, "how far off its middle one still lands on the seat"],
  helps:   [3.5, 0, 12, 0.25, "how much it helps, coming down near the seat"],
  air:     [240, 0, 1200, 20, "steering in the air"],
  foot:    [250, 100, 400, 5, "how fast he runs on foot"],
  waits:   [110, 0, 250, 5, "how much slower than him the empty chair rolls ahead of him"],
  follows: [0.78, 0.4, 1.2, 0.01, "how fast the vacuum rolls, next to a chair that nothing stops"],
  lag:     [440, 200, 1500, 20, "how far behind the vacuum is at the start, and at most"],
};
