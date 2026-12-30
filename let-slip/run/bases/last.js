// The last base: Head Office, which the vacuum has eaten. All of it is inside
// the bag: up the hose, along Main Street, by way of the shop to the light, and
// back along the lower street. The map is the whole truth about its shape; how to
// read it is in ../map.js.
//
// It is not complete: who guards it is mixed anew every time (see ../mix.js).
// The numbers 1 to 8 are places for guards, the lasers from k to n hang there or
// don't.
export default {
  name: "Head Office",
  countdown: 45,
  mercy: 5, // seconds more after each bang: this one is meant to be left
  wakeAfterSwitch: "f",
  side: 1,
  blast: [420, 40],
  acts: true, // the residents act on each other
  cloth: true, // walls to be drawn as cloth
  dot: true, // the switch is the big dot
  // On the way out it blows up early: left of this column, below this row, a few steps
  // before he is at the ship. All of it falls into the long hose, where the race is
  // (../../race/), and the clock stands still from then on. door: where everybody else
  // comes flying out.
  leave: [10.4, 0],
  door: [13, 29.5],

  map: [
    "................................................................................................",
    "................................................................................................",
    "................................................................................................",
    "................................................................................................",
    "................................................................................................",
    "................................................................................................",
    ".............###################################################################################",
    ".............###################################################################################",
    ".............###################################################################################",
    ".............###################################################################################",
    ".............###################################################################################",
    ".............######                                                    k  l               ######",
    ".............######                                                                       ######",
    ".............######                                              s                        ######",
    ".............######                                             ===                       ######",
    ".............######                                                 ==                    ######",
    ".............######                                                                       ######",
    ".............######            b     A     1     2                 c         4     D      ######",
    ".............######      #############################      ##########################    ######",
    ".............######===   #############################  3   ##########################    ######",
    ".............######      #############################################################    ######",
    ".............######      #############################################################==  ######",
    ".............###      === ################################################                ######",
    ".............###t         ################################################                ######",
    ".............###==        # n   m                                        #                ######",
    ".............###   ===    #                                              #              ==######",
    ".............###          #            h                                 #                ######",
    ".............             <           ===                                <                ######",
    ".............         === <                                              <                ######",
    ".............             <                                              <                ######",
    "......S......             <    5    a                  7       6     B   <   R    f       ######",
    "##########################################      ################################################",
    "##########################################  8   ################################################",
    "################################################################################################",
    "################################################################################################",
    "################################################################################################",
    "################################################################################################",
  ],

  things: {
    S: { kind: "ship", reach: 34 },
    R: { kind: "switch", reach: 12 },
    a: { kind: "bed" }, b: { kind: "bed" }, c: { kind: "bed" }, f: { kind: "bed" },
    t: { kind: "find", what: "ball", say: "word.ball" },
    s: { kind: "find", what: "slipper", say: "word.slipper" },
    h: { kind: "find", what: "handheld", say: "word.computer" },
    D: { kind: "director", reach: 250 },
    // The prize from round two, twice: one for each street.
    A: { kind: "chair", left: 3, right: 16 },
    B: { kind: "chair", left: 21, right: 2 },
  },

  // Floors with grass: [first column, last column, row]. It carries him to the
  // door. The first two are always there, the others may be.
  grown: [[16, 24, 31], [27, 41, 31], [26, 30, 18], [60, 65, 18]],
  // Floors that are the keys of a piano.
  piano: [51, 65, 31],

  zones: [
    { from: [0, 0], to: [13, 36], color: "rock" },
    { from: [14, 0], to: [95, 9], color: "vacuum" },
    { from: [14, 18], to: [25, 36], color: "teal" },
    { from: [14, 10], to: [25, 17], color: "ice" },
    { from: [26, 10], to: [53, 21], color: "vacuum" },
    { from: [54, 10], to: [70, 21], color: "gold" },
    { from: [71, 10], to: [95, 20], color: "purple" },
    { from: [74, 21], to: [95, 36], color: "violet" },
    { from: [26, 22], to: [73, 36], color: "blue" },
  ],

  signs: [
    [3.4, 26.4, "HEAD OFFICE", 20, "ice"], [9.6, 23.2, "word.ban", 13, "robot"],
    [19.4, 26.4, "vacuum.hose", 13], [21, 15, "vacuum.winners", 13],
    [30, 12.6, "vacuum.street", 15, "gold"], [39.6, 12.3, "chair.loose", 13], [47.6, 12.3, "word.days", 12], [47.6, 14.2, "word.count", 24, "gold"],
    [56.5, 13, "vacuum.hole", 13], [62.4, 11.8, "chair.vote", 13], [72.8, 13.2, "dot.day40", 13, "robot"],
    [82.6, 11.5, "vacuum.shop", 15, "gold"], [87.5, 24, ["MIND YOUR HEAD"], 11],
    [81.4, 23.6, "dot.day90", 12, "robot"], [76.4, 25.4, "dot.day200", 12, "robot"],
    [69.5, 25.3, "vacuum.exit", 13], [58.5, 25.6, "vacuum.piano", 14], [48.6, 25.8, "vacuum.full", 13], [36, 25.4, "lawn.blade", 13], [29.3, 25.8, "vacuum.goodbye", 13],
  ],
  notices: [
    { at: [8, 26, 13, 31], say: "word.heard" },
    { at: [17, 26, 25, 31], say: "lawn.inside" },
    { at: [26, 11, 33, 18], say: "vacuum.people" },
    { at: [35, 11, 45, 18], say: "chair.follows" },
    { at: [61, 11, 68, 18], say: "chair.picture" },
    { at: [78, 24, 89, 31], say: "dot.bite" },
  ],
  arrows: [
    [75.1, 28.1, "left"], [64.4, 27.6, "left"], [54, 28, "left"], [45, 28, "left"], [30.8, 28.4, "left"], [18, 28.4, "left"], [11, 28, "left"],
  ],
  decor: [
    ["nozzle", 14, 26],
    ["house", 34.4, 17.5, 1], ["house", 44, 17.5, 2], ["lamp", 40.6, 17.5], ["lamp", 51.6, 17.5], ["house", 53, 17.5, 3], ["lamp", 62, 17.5],
    ["likeness", 66.4, 12.4], ["house", 70, 17.5, 4], ["lamp", 78.8, 17.5], ["shoes", 82.6, 15.3],
    ["faithful", 79.6, 30.5, 1], ["faithful", 80.7, 30.5, 1], ["faithful", 75.2, 30.5, -1], ["candles", 78.7, 30.5], ["candles", 75.6, 30.5],
    ["house", 71.6, 30.5, 2], ["lamp", 66.8, 30.5], ["house", 61.4, 30.5, 5], ["lamp", 50, 30.5], ["house", 47, 30.5, 1], ["lamp", 37.8, 30.5], ["house", 33.4, 30.5, 3],
  ],
};
