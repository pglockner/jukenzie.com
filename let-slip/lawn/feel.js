// Every number of the way down the lawn. The field is 440 wide and 560 high;
// speeds are per second. The panel (?tune, key ~) changes these live. What is
// where, and in which rhythm, is in yard.js.
//   name: [value, lowest, highest, step, what it does]
export const FEEL = {
  bedSpeed:   [370, 100, 800, 10, "how fast the arrow keys carry the bed"],
  bedEase:    [15, 2, 50, 1, "how quickly it gets going and stops (low = slides)"],
  bedFollow:  [24, 4, 60, 1, "how closely it follows the mouse or a finger"],
  fall:       [95, 40, 250, 5, "how fast the bed comes down"],
  coneFall:   [12, 0, 95, 1, "how fast it still comes down with the cone open"],
  coneGrip:   [8, 1, 30, 1, "how quickly the cone takes hold and lets go"],
  beat:       [0.6, 0.3, 1.2, 0.02, "seconds from one beat to the next; sprinklers and mowers are on it"],
  barkFar:    [250, 60, 500, 10, "how far a bark can be heard"],
  barkSpeed:  [700, 150, 1500, 10, "how fast it gets there"],
  barkEvery:  [0.5, 0.1, 2, 0.05, "seconds until the next bark"],
  snakeSees:  [225, 60, 400, 5, "how near the bed can come before a snake rears up"],
  snakeRears: [1, 0.3, 3, 0.05, "seconds it holds that before it strikes"],
  snakeFar:   [170, 40, 400, 5, "how far it strikes"],
};

// One feel so far: nobody has asked for another.
export const FEELS = {};
