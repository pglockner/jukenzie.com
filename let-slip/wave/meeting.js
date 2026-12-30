// The wave as data: who sits where, and the agenda. Times are in beats.
const COLS = [80, 136, 192, 248, 304, 360], row = (y, cols) => cols.map((c) => [COLS[c], y]);

// The seats of each kind, the first to be taken first (seen from the left).
export const SEATS = {
  member: [...row(196, [0, 1, 2, 3, 4, 5]), ...row(152, [0, 1, 2, 3, 4, 5])],
  clerk: row(106, [1, 4, 2, 3]),
  chair: [[220, 58]],
};

// Three kinds, told apart by shape and by how they move:
//   member  wide and round. Loops out of the ranks and swoops past the bed.
//   clerk   tall and thin, with a pencil. Comes halfway down in corners, stops,
//           writes, and hands out three bullet points.
//   chair   the chair. An office chair. Swings from side to side.
export const KINDS = {
  member: { half: 16, tall: 12, takes: 1 },
  clerk: { half: 11, tall: 18, takes: 2 },
  chair: { half: 17, tall: 20, takes: 8 },
};

// An item starts at its beat, or as soon as so few are left. Then its people
// come in: how many, on which path, how many beats after the start, and how far
// apart. They take the free seats of their kind; without one they stay home.
//   every: beats between two that raise a hand; who: they take turns; most: how
//   many are out at once; drops: members let go of a bullet point on the way
export const MEETING = [
  { from: 0, every: 4, who: ["member"], most: 1, come: [
    { kind: "chair", many: 1, path: "above", at: 0, gap: 0 },
    { kind: "member", many: 6, path: "left", at: 1, gap: 0.3 },
    { kind: "member", many: 6, path: "right", at: 1, gap: 0.3 },
    { kind: "clerk", many: 4, path: "stairs", at: 3, gap: 0.5 },
  ] },
  { from: 22, left: 9, every: 3, who: ["member"], most: 2, drops: true, come: [
    { kind: "member", many: 6, path: "left", at: 0, gap: 0.3 },
  ] },
  { from: 44, left: 9, every: 3, who: ["clerk", "member"], most: 2, drops: true, come: [
    { kind: "clerk", many: 4, path: "stairs", at: 0, gap: 0.5 },
    { kind: "member", many: 6, path: "right", at: 1, gap: 0.3 },
  ] },
  { from: 68, left: 8, every: 2, throws: 4, who: ["member", "member", "clerk"], most: 2, drops: true, come: [
    { kind: "member", many: 6, path: "left", at: 0, gap: 0.3 },
    { kind: "member", many: 6, path: "right", at: 1, gap: 0.3 },
  ] },
  { from: 92, left: 7, every: 2, throws: 4, who: ["chair", "member", "clerk", "member"], most: 3, drops: true, come: [
    { kind: "clerk", many: 2, path: "stairs", at: 0, gap: 0.5 },
    { kind: "member", many: 4, path: "right", at: 1, gap: 0.3 },
  ] },
];
