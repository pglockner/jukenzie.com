// The first base. The map is the whole truth about its shape: edit it here.
// What the signs in the map mean is in ../map.js; letters are explained below.
// A new shape needs a new recorded run: bun tests/let-slip/solve.js
export default {
  name: "Outpost 9",
  countdown: 45, // real seconds; announced in dog years
  wakeAfterSwitch: "c",

  map: [
    "........................................................................................",
    "........................................................................................",
    "..................######################################################################",
    "..................#     A                                                  #          ##",
    "..................#                                                        #          ##",
    "########..........#                                                 D    t #          ##",
    "##     #..........#                                          ###############          ##",
    "##     #..........                                             l   m   n              ##",
    "##     >..........            ##                   p     ==                           ##",
    "##     >....S.....          ####    1              #                                  ##",
    "##  ===##################################     ##################################     ###",
    "##     ##################################     ##################################     ###",
    "##     #########################                             ###################==   ###",
    "##   ==#########################                             ###################     ###",
    "##     ######################### s                 v         ###################     ###",
    "##     ###################################################   ###################  ===###",
    "##==   ###################################################   ###################     ###",
    "##z    ###                     j    i                                                 ##",
    "##     ###                                                                     ===    ##",
    "##   ==###                                                                            ##",
    "##     ###                       ===========                        ======            ##",
    "##     ###                                                        r                ===##",
    "##==   ###                                         ==            ###                  ##",
    "##     ### H       e  u    #           #g     #                  ###    q    b        ##",
    "##     ######     ##############################~~~~~~~~################################",
    "##   ==######     ######################################################################",
    "##    y###   ==                                                                    #####",
    "##     ###                                                                         #####",
    "##==   ###                                      k                                  #####",
    "##     ###      ==                       2                  o       a              #####",
    "##     ###                           =========                                     #####",
    "##   ==###           ===========                                                   #####",
    "##     ###   ==                                                                    #####",
    "##     ###                       ##                                                #####",
    "##==   ###              w        ##      3          d     ##  ##  ##      f        #####",
    "##x    ################################################~~~##~~##~~##~~~#####     #######",
    "##     #####################################################################     #######",
    "##   ==                                                                        ==#######",
    "##                                                                               #######",
    "##                                                        I   G                  #######",
    "##==                         R                                              ==   #######",
    "##         J               #####                                                 #######",
    "##                         #####            ========                             #######",
    "##   ==                === ##### ===                                           ==#######",
    "##                         #####                                     B                ##",
    "##      N       5          ##### c   4         V                    ##              h ##",
    "########################################################################################",
    "########################################################################################",
    "########################################################################################",
  ],

  things: {
    S: { kind: "ship", reach: 34 },
    R: { kind: "switch", reach: 16 },
    b: { kind: "bed" }, e: { kind: "bed" }, d: { kind: "bed" }, N: { kind: "bed" }, f: { kind: "bed" }, c: { kind: "bed" },

    // left and right: how many tiles it goes either way from its letter.
    1: { kind: "robot", left: 3, right: 4 },
    2: { kind: "robot", left: 3, right: 3, dir: -1 },
    3: { kind: "robot", left: 4, right: 4, speed: 95 },
    4: { kind: "robot", left: 2, right: 5, dir: -1 },
    5: { kind: "robot", left: 2, right: 3, speed: 70 },
    v: { kind: "vacuum", left: 5, right: 6 },
    w: { kind: "vacuum", left: 5, right: 7 },
    V: { kind: "vacuum", left: 3, right: 7 },

    p: { kind: "pot" }, q: { kind: "pot", at: 1.2 }, r: { kind: "pot" }, u: { kind: "pot", at: 0.6 }, B: { kind: "pot", at: 1.5 },
    D: { kind: "pot", decaf: true },

    // The first one stands alone and takes its time, so that one can watch it.
    A: { kind: "laser", aim: "down", rest: 1.8, aimFor: 1.3, fire: 1 },
    // Three in a row, each a beat after the last: they can be run in one go.
    l: { kind: "laser", aim: "down", at: 1.8 },
    m: { kind: "laser", aim: "down", at: 0.9 },
    n: { kind: "laser", aim: "down", at: 0 },
    g: { kind: "laser", aim: "right", at: 0 },
    i: { kind: "laser", aim: "down", at: 1.35 },
    j: { kind: "laser", aim: "down", at: 1.35 },
    k: { kind: "laser", aim: "down", at: 0 },
    o: { kind: "laser", aim: "down", at: 1.35 },
    a: { kind: "laser", aim: "down", at: 0 },
    G: { kind: "laser", aim: "down", at: 0.9 },
    I: { kind: "laser", aim: "down", at: 0 },
    J: { kind: "laser", aim: "down", rest: 1.4 },
    // The way back. Whoever sets off while one of these rests is past it in time.
    x: { kind: "laser", aim: "right", rest: 1.4, at: 0 },
    y: { kind: "laser", aim: "left", rest: 1.4, at: 1 },
    z: { kind: "laser", aim: "right", rest: 1.4, at: 2 },

    t: { kind: "find", what: "ball", say: "word.ball" },
    s: { kind: "find", what: "slipper", say: "word.slipper" },
    h: { kind: "find", what: "handheld", say: "word.computer" },
    H: { kind: "hydrant" },
  },

  // What a stretch of the base is, and so which color its walls are.
  zones: [
    { from: [0, 5], to: [6, 46], color: "ice" },
    { from: [0, 0], to: [18, 10], color: "rock" },
    { from: [18, 0], to: [87, 1], color: "rock" },
    { from: [18, 2], to: [87, 11], color: "blue" },
    { from: [31, 11], to: [61, 16], color: "violet" },
    { from: [57, 16], to: [87, 25], color: "teal" },
    { from: [7, 16], to: [56, 25], color: "purple" },
    { from: [7, 25], to: [87, 36], color: "indigo" },
    { from: [36, 36], to: [87, 47], color: "violet" },
    { from: [7, 36], to: [35, 47], color: "gold" },
  ],

  // [column, row, text, size, color]: the middle of the first row and its size.
  // The rows below it are written at 13; under 12 nobody can read it on a phone.
  // A name like "dot.day40" is looked up in the round that is being played.
  signs: [
    [4, 3.6, "DOG FLAP", 14], [9.3, 6.2, "OUT ONLY", 13],
    [24, 1.1, "OUTPOST 9", 20, "ice"], [15.4, 6.4, "NO DOGS", 15, "robot"],
    [21.3, 4, "word.days", 12], [21.3, 6, "word.count", 34, "gold"], [27.6, 3.9, "dot.day1", 15],
    [37, 4.2, "word.ban", 15], [43, 7, ["HOLE", "(APPROVED)"], 15],
    [50.6, 4.4, "vacuum.seats", 15, "pot"], [64.5, 3.7, "DECAF WARD", 14], [79, 4.4, "dot.chase", 13],
    [50.5, 11.85, "vacuum.month", 13], [37, 12.2, "vacuum.winners", 13],
    [60.5, 17.4, "chair.fits", 15], [70, 17.8, "vacuum.kitchen", 16, "pot"],
    [51.8, 18.6, ["BATH", "MANDATORY FOR DOGS"], 22, "water"],
    [40, 17.3, "dot.day40", 15], [26, 18, "chair.present", 15], [12.4, 19.6, "word.hydrant", 13, "gold"],
    [20, 27.4, "chair.candidate", 15], [28.5, 28, "vacuum.picnic", 13], [64, 28.6, "dot.day90", 15],
    [72.8, 38.5, "dot.day200", 15], [83, 42, ["NOTHING", "BACK HERE"], 13],
    [47.5, 39, "vacuum.full", 13], [24.3, 38.2, ["REACTOR", "SELF-SERVICE"], 15],
    [16, 40.5, ["NO RUNNING.", "ESPECIALLY NOW."], 15],
    [4, 41.4, "GOOD DOG", 14], [4, 32.5, "VERY GOOD DOG", 13], [4, 23.1, "vacuum.goodbye", 13], [4, 15.4, "COME AGAIN", 14],
  ],
  // What Jukenzie notices, once each, on the way to the reactor.
  //   at: [left, top, right, bottom] in tiles; riding: or on top of a vacuum
  notices: [
    { at: [20, 5, 23.5, 10], say: "word.heard" },
    { at: [33, 16, 44, 23], say: "dot.bite" },
    { at: [10, 20, 15.5, 25], say: "word.did" },
    { at: [17, 26, 24, 35], say: "chair.bed" },
    { at: [44, 37, 52, 46], riding: true, say: "vacuum.people" },
    { at: [32, 40, 37, 46], say: "word.button" },
  ],
  // [column, row, direction]: lit once the reactor is off.
  arrows: [
    [24.5, 41, "left"], [19, 42, "left"], [9.5, 43, "left"],
    [4, 44, "up"], [4, 38.6, "up"], [4, 30, "up"], [4, 21, "up"], [4, 12.6, "up"],
    [4, 7.4, "right"], [9.5, 7.6, "right"],
  ],
  // Things on the walls that do nothing: [what, column, row], the middle. A
  // portrait also says how full the bag was that month.
  decor: [
    ["window", 32.4, 5], ["window", 41.5, 4.6], ["window", 55, 5], ["window", 82.5, 5.4],
    ["portrait", 48, 12.8, 0], ["portrait", 50.5, 12.8, 1], ["portrait", 53, 12.8, 2],
    ["candles", 40, 19.5], ["candles", 64, 30.4],
    ["cups", 78, 19.5], ["cups", 62.5, 21], ["towel", 57, 20.6], ["screen", 30.5, 21.4], ["screen", 45, 21.2],
    ["sketch", 14, 28.6], ["pipes", 36, 27], ["pipes", 52, 27], ["bones", 78, 31],
    ["pipes", 54, 37.6], ["pipes", 41, 37.6], ["bones", 64.8, 41.4], ["cups", 75, 42.4],
  ],
};
