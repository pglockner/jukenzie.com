// Every number that makes the feel of moving and jumping, in one place.
// Units: one tile is 40; speeds are per second. The panel (?tune, key ~)
// changes these live.
//   name: [value, lowest, highest, step, what it does]
import { fresh } from "../shared/feel.js";

export const FEEL = {
  runSpeed:    [265, 120, 480, 5, "top speed on the ground and in the air"],
  runAccel:    [1500, 200, 4000, 50, "how fast a run builds up"],
  turnAccel:   [2300, 200, 6000, 50, "how fast a run reverses"],
  stopDrag:    [1700, 100, 5000, 50, "how fast paws stop with no key held (low = slides)"],
  airAccel:    [1300, 0, 3000, 20, "steering in the air"],
  airDrag:     [90, 0, 1500, 10, "speed lost in the air with no key held"],
  jumpSpeed:   [550, 200, 900, 5, "takeoff speed"],
  runLift:     [0.12, 0, 0.6, 0.01, "extra takeoff from running speed"],
  gravityUp:   [950, 150, 2400, 10, "gravity while rising with jump held"],
  gravityCut:  [2900, 150, 5000, 50, "gravity while rising after jump is let go"],
  gravityDown: [1250, 150, 2400, 10, "gravity while falling"],
  hangSpeed:   [70, 0, 250, 5, "near the top, below this speed, the dog hangs"],
  hangGravity: [0.7, 0.1, 1, 0.05, "share of gravity while hanging (jump held)"],
  maxFall:     [560, 150, 1000, 10, "fastest fall"],
  early:       [0.14, 0, 0.4, 0.01, "seconds a jump pressed before landing still counts"],
  late:        [0.11, 0, 0.4, 0.01, "seconds a jump pressed after an edge still counts"],
  nudge:       [12, 0, 30, 1, "how far a bumped head slips around a corner"],
  stepUp:      [12, 0, 30, 1, "how far paws that just miss a ledge are helped up"],
  keepSpeed:   [0.14, 0, 0.5, 0.01, "seconds a wall brushed in the air may last without costing speed"],
  bounce:      [400, 100, 900, 10, "bounce off a robot's or a pot's head"],
};

// On ice. Only bases that have some use these.
export const ICE = {
  iceSpeed: [345, 120, 600, 5, "top speed on ice"],
  iceAccel: [560, 50, 4000, 10, "how fast a run builds up on ice"],
  iceTurn:  [820, 50, 6000, 10, "how fast a run reverses on ice (low = long skids)"],
  iceDrag:  [120, 0, 3000, 10, "how fast he stops on ice with no key held (0 = never)"],
};

// The chair and the grass. Only bases that have them use these.
export const CHAIR = {
  rollSpeed: [430, 150, 800, 5, "top speed of the chair"],
  rollPush:  [400, 50, 2000, 10, "how fast it gets there"],
  rollBrake: [760, 50, 3000, 10, "how fast it turns around"],
  rollDrag:  [34, 0, 1000, 2, "how fast it slows down by itself"],
  tossUp:    [330, 0, 700, 10, "how high the curb throws him"],
  carry:     [62, 0, 200, 2, "how fast the grass carries him to the door"],
};

// All of them, for any base.
export const EVERY = { ...FEEL, ...ICE, ...CHAIR };

// Whole feels to compare while playing (keys 1, 2, 3 with the panel open). All of them jump about
// four tiles high, so the base works with each; what differs is the time it takes.
// The table above is BRISK, and what the game starts with.
export const FEELS = {
  MOON: {
    runAccel: 1050, stopDrag: 1250, airAccel: 820, jumpSpeed: 455, gravityUp: 640, gravityCut: 2100,
    gravityDown: 800, hangGravity: 0.55, maxFall: 440,
  },
  BRISK: {},
  BALLOON: {
    runAccel: 850, stopDrag: 900, airAccel: 600, jumpSpeed: 385, gravityUp: 450, gravityCut: 1500,
    gravityDown: 500, hangGravity: 0.5, maxFall: 310,
  },
};

export const defaultFeel = (name = "BRISK") => fresh(FEEL, FEELS[name]);
