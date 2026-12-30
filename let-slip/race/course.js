// The way down through the hose, as data: how the floor goes, and what is in the
// way. s is how far it is from the start; heights are over the floor.
//   mixCourse(random, hard): random from shared/dice.js, hard 0..3
//   { long, floor: [[s, y], ...], things, keys: [[from, to], ...], stops: [s, ...],
//     rivals: who starts nearest to him, and so on (see rivals.js) }
// Things: a bar is at the height of his head on the seat: the chair passes below,
// he has to jump. A lamp hangs above that: he has to stay down. A curb is for the
// chair, which hops over it.
export const BAR = { low: 58, high: 80 }, TALL = { low: 58, high: 118 }, LAMP = { low: 104, high: 170 };

const bar = (s, half = 15) => ({ kind: "bar", s, half, ...BAR });
const tall = (s) => ({ kind: "bar", s, half: 15, ...TALL });
const lamp = (s) => ({ kind: "lamp", s, half: 20, ...LAMP });
const curb = (s) => ({ kind: "curb", s, half: 8, low: 0, high: 9 });

// Pieces of the way: how long, how far down, and what is in it. The next one
// begins where there has been time to land.
const PIECES = {
  one: () => ({ long: 760, down: 130, things: [bar(420)] }),
  high: () => ({ long: 800, down: 120, things: [tall(440)] }),
  shelf: () => ({ long: 900, down: 150, things: [bar(470, 80)] }),
  stay: () => ({ long: 700, down: 160, things: [lamp(420)] }),
  hop: () => ({ long: 980, down: 170, things: [bar(420), lamp(760)] }),
  two: () => ({ long: 1200, down: 190, things: [bar(420), bar(900)] }),
  curbs: () => ({ long: 820, down: 60, things: [curb(300), curb(520)] }),
  ramp: () => ({ long: 900, down: 210, floor: [[330, 40], [440, 6], [450, 90], [640, 170]], things: [] }),
  piano: () => ({ long: 1000, down: 40, things: [bar(700)], keys: [180, 860] }),
};
// Each kind once by itself before two things come together, and on the first race
// always in this order.
const FIRST = ["one", "stay", "curbs", "high"], THEN = ["ramp", "hop", "piano", "shelf", "two", "one", "ramp", "high", "stay", "two"];

export function mixCourse(random, hard = 0) {
  const floor = [[-600, 0], [0, 0], [500, 30]], things = [], keys = [], stops = [40];
  let s = 500, y = 30;
  for (const name of [...(hard > 1 ? random.shuffle(FIRST) : FIRST), ...random.shuffle(THEN).slice(0, 8 + hard)]) {
    const piece = PIECES[name]();
    if (stops.length * 2600 < s + 2600 - 600) stops.push(s + 20);
    for (const [at, down] of piece.floor || []) floor.push([s + at, y + down]);
    for (const t of piece.things) things.push({ ...t, s: s + t.s });
    if (piece.keys) keys.push(piece.keys.map((k) => s + k));
    s += piece.long;
    y += piece.down;
    floor.push([s, y]);
  }
  floor.push([s + 700, y + 20], [s + 2200, y + 20]);
  return { long: s + 500, floor, things, keys, stops, rivals: random.shuffle(["director", "robot", "coffee"]) };
}

// How high the floor is there (down is more), and how steep.
export function floorAt({ floor }, s) {
  let i = 1;
  while (i < floor.length - 1 && floor[i][0] < s) i++;
  const [a, b] = [floor[i - 1], floor[i]], k = Math.max(0, Math.min(1, (s - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * (1 - Math.cos(k * Math.PI)) / 2;
}
export const slopeAt = (course, s) => (floorAt(course, s + 6) - floorAt(course, s - 6)) / 12;
