// Every number of the flight and its mail game. The small game's field is 200
// wide and 200 high; speeds are per second. The panel (?tune, key ~) changes
// these live.
//   name: [value, lowest, highest, step, what it does]
export const FEEL = {
  trip:       [60, 15, 180, 5, "seconds from here to the base if nobody hurries"],
  hurry:      [6, 1, 15, 0.5, "how many times faster with the boosters held"],
  ballSpeed:  [150, 60, 400, 5, "how fast the ball starts"],
  ballFaster: [2.5, 0, 10, 0.5, "how much faster it gets with every letter"],
  ballMost:   [215, 80, 500, 5, "how fast it gets at most"],
  stickHalf:  [23, 8, 60, 1, "half the length of the stick"],
  stickSpeed: [330, 80, 900, 10, "how fast the arrow keys carry the stick"],
  stickEase:  [20, 3, 60, 1, "how quickly it gets going and stops (high = at once)"],
  spread:     [60, 20, 78, 1, "how far sideways the ends of the stick send the ball, in degrees"],
  aim:        [0.5, 0, 1, 0.05, "how much a bounce leans toward a letter that is nearly in its way"],
  comeBack:   [0.8, 0.1, 4, 0.1, "seconds until a missed ball has come back"],
  hold:       [0.7, 0, 3, 0.1, "seconds the ball lies on the stick before it is off again"],
};

// One feel so far: nobody has asked for another.
export const FEELS = {};
