// Which seeds may be played: all from 1 to SEEDS but these, by how hard the
// round is. Each of them has been played by simulated players first; the lists
// are written by tests/let-slip/stock.js.
export const SEEDS = 100;
const REFUSED = [
  [6, 20, 74, 79, 86, 91, 99],
  [1, 9, 17, 22, 29, 48, 49, 71, 85, 89],
  [13, 24, 33, 43, 45, 49, 54, 58, 59, 65, 66, 69, 79, 82, 83, 88, 91, 94, 95, 98],
  [2, 6, 8, 11, 12, 13, 15, 17, 21, 24, 25, 26, 30, 33, 37, 38, 41, 45, 47, 48, 49, 51, 53, 55, 57, 58, 59, 60, 61, 62, 63, 68, 69, 72, 73, 76, 78, 79, 80, 84, 91, 96, 100],
];
export const MARK = "c9df6dca6253"; // of the mixes and the numbers that were checked

export const allowed = (seed, hard) => !REFUSED[hard].includes(seed);
