// The lawn as data: who guards it, where, and in which rhythm. at: how far down
// (the bed falls 95 a second, which is 57 a beat). Rounds are in beats.
//   sweep   a sprinkler that swings its jet to and fro, always above itself:
//           whoever is past it is past it. from: where in its round it starts
//           (0: the jet lies to the right)
//   burst   a jet straight across, from the fence at x toward dir. On for the
//           first `on` beats of its round; its last beat gives notice
//   lie     a snake lying across the way
//   coil    a snake beside the way: rears up, then strikes
//   mower   goes along its route, over and over. The route is mown, so it shows
export const sweep = (x, at, far, from = 0, round = 8, swing = 1.42) => ({ kind: "sweep", x, at, far, from, round, swing });
export const burst = (at, from, { round = 4, on = 2, sides = [-1, 1], far = 214 } = {}) =>
  sides.map((s) => ({ kind: "burst", x: s < 0 ? 6 : 434, dir: -s, at, far, from, round, on }));
export const lie = (x, at, half) => ({ kind: "lie", x, at, half });
export const coil = (x, at) => ({ kind: "coil", x, at });
export const mower = (round, from, ...route) => ({ kind: "mower", round, from, route });

export const YARD = {
  long: 4600, // from here on nothing can hurt
  pad: 4840, // where the bed is going
  // Another try starts from the last of these.
  parts: [
    { name: "THE SPRINKLERS", at: 0 },
    { name: "SNAKES. AND A FEW HOSES.", at: 1550 },
    { name: "MOWERS. NOBODY IS DRIVING THEM.", at: 2420 },
    { name: "ALL OF IT AT ONCE", at: 3370 },
  ],
  things: [
    // One small one to look at, then three that hand the bed on to each other.
    sweep(220, 480, 120, 0),
    sweep(220, 860, 200, 4),
    sweep(120, 1200, 210, 2),
    sweep(320, 1480, 210, 4),

    lie(220, 1810, 168),
    coil(92, 2010),
    coil(348, 2160),
    lie(130, 2310, 100), coil(360, 2360),

    // One up and down, two that keep each other company, one from side to side.
    mower(12, 0, [220, 2980], [220, 2640]),
    mower(16, 0, [100, 3040], [100, 3320], [190, 3320], [190, 3040]),
    mower(16, 8, [340, 3320], [340, 3040], [250, 3040], [250, 3320]),

    coil(366, 3530),
    sweep(220, 3720, 200, 0),
    coil(70, 3810),
    mower(12, 0, [70, 3940], [370, 3940]),
    sweep(110, 4110, 190, 4), lie(330, 4090, 80),
    // The last three open one after the other, just as fast as the bed falls.
    ...burst(4290, 2), ...burst(4404, 0), ...burst(4518, -2),
  ],
  // Harmless, all of it. The names are looked up in the round.
  signs: [
    { x: 78, at: 440, text: "lawn.grass" },
    { x: 350, at: 660, text: "lawn.water" },
    { x: 84, at: 1010, text: "lawn.wakes" },
    { x: 362, at: 1055, text: "chair.wanted" },
    { x: 220, at: 1620, text: ["HOSES ONLY"] },
    { x: 96, at: 2510, text: "lawn.mow" },
    { x: 84, at: 3425, text: "chair.barks" },
    { x: 346, at: 3440, text: "lawn.door" },
    { x: 336, at: 4775, text: "chair.turns" },
  ],
  // To a tap, from a tap. They have nothing to do with the snakes.
  hoses: [{ x: 60, at: 1700 }, { x: 384, at: 1900 }, { x: 214, at: 2080 }, { x: 60, at: 3600 }],
};
