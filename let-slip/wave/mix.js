// A meeting that is mixed anew: where they sit, how they come in, who raises a
// hand when, and how they come down. Everything still follows the wave's own
// rules: nobody leaves without a hand up first, and all of it is on the beat.
//   mixMeeting(random, hard): random from shared/dice.js, hard 0..3
import { SEATS } from "./meeting.js";

// Seats for twelve members, the first to be taken first. The ranks sway by 30
// to either side, and there is room for that.
const cols = [80, 136, 192, 248, 304, 360];
const RANKS = {
  rows: SEATS.member,
  arc: [0, 1].flatMap((row) => cols.map((x) => [x, 206 - row * 44 - Math.round(((x - 220) / 140) ** 2 * 44)])),
  wedge: [0, 1].flatMap((row) => cols.map((x) => [x, 150 - row * 44 + Math.round(Math.abs(x - 220) / 140 * 50)])),
  sides: [0, 1, 2].flatMap((row) => [66, 112, 328, 374].map((x) => [x, 210 - row * 46])),
  steps: [0, 1].flatMap((row) => cols.map((x, i) => [x, 210 - row * 44 - (i % 2) * 24])),
};
const CLERKS = { rows: SEATS.clerk, middle: [[172, 100], [268, 100], [126, 88], [314, 88]] };

// Ways in, two by two: from the left and from the right.
const WAYS = [["left", "right"], ["wheel", "wheelBack"], ["weave", "weaveBack"], ["drop", "dropBack"]];
const DIVES = ["swoop", "loop", "zig"];
const FROM = [0, 22, 44, 68, 92], LEFT = [null, 9, 9, 8, 7]; // when an item begins, at the latest and at the earliest
const EVERY = [[4, 3, 3, 2, 2], [4, 3, 3, 2, 2], [3, 3, 3, 2, 2], [3, 3, 2, 2, 2]];
const THROWS = [[0, 0, 0, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4], [0, 0, 4, 4, 4]]; // beats between two from the ranks
const PAIRS = [4, 3, 2, 2], AGAIN = [3, 2, 2, 2]; // from which item on: two hands at once, and once more from above
const MOST = [[2, 2, 2, 3, 3], [2, 2, 3, 3, 4], [2, 3, 3, 3, 4], [2, 3, 3, 4, 4]];

export function mixMeeting(random, hard = 0) {
  const ranks = random.one(Object.keys(RANKS)), swings = random.whole(2, 4), dives = random.shuffle(DIVES);
  const turn = random.maybe(0.5) ? 1 : 0;
  const meeting = FROM.map((from, i) => {
    const ways = random.one(WAYS), come = [], both = i === 0 || random.maybe(0.5);
    if (i === 0) come.push({ kind: "chair", many: 1, path: "above", at: 0, gap: 0 });
    if (both) come.push(...[0, 1].map((s) => ({ kind: "member", many: 6, path: ways[s], at: 1 + (i ? s * random.whole(0, 2) : 0), gap: 0.3 })));
    else come.push({ kind: "member", many: 6, path: ways[(i + turn) % 2], at: 1, gap: 0.3 });
    if (i === 0 || !both || random.maybe(0.4)) come.push({ kind: "clerk", many: random.whole(2, 4), path: "stairs", at: i ? 0 : 3, gap: 0.5 });
    const who = i === 0 ? ["member"] : random.shuffle(["member", "member", "clerk", ...(i >= swings ? ["chair"] : [])]);
    return { from, ...(i ? { left: LEFT[i] } : {}), every: EVERY[hard][i], who, most: MOST[hard][i], drops: i > 0, throws: THROWS[hard][i], pairs: i >= PAIRS[hard], again: i >= AGAIN[hard], dive: dives[i % 3], come: hard > 1 ? come.map((c) => (c.kind === "member" ? { ...c, drops: true } : c)) : come };
  });
  // From round three on a cart comes through as well, once or more often.
  if (hard) for (const i of random.shuffle([1, 2, 3, 4]).slice(0, hard)) meeting[i].cart = random.maybe(0.5) ? 1 : -1;
  return { meeting, seats: { ...SEATS, member: RANKS[ranks], clerk: ranks === "sides" || ranks === "wedge" ? CLERKS.middle : CLERKS.rows }, acts: true, ranks };
}
