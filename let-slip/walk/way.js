// The way home, and who stands along it. All that is written or said on the walk
// is here. x: where each of them would like to stand, from the piece of street he
// starts on; whoever has no room there stands a little further on (see below).
//
// The signs are the cast. The last one has nothing near it.

import { textWidth } from "../shared/font.js";

// The small planet his house is on: a circle. The street comes up to it from the
// left; angles are 0 at the top, and grow to the right.
export const HOME = { x: 8330, y: 290, r: 440, joins: -0.62 };
const JOIN = { x: HOME.x + Math.sin(HOME.joins) * HOME.r, y: HOME.y - Math.cos(HOME.joins) * HOME.r };
const rise = Math.tan(-HOME.joins), from = JOIN.x + 2 * JOIN.y / rise; // where it begins to climb
export const placeAt = (angle) => [HOME.x + Math.sin(angle) * HOME.r, HOME.y - Math.cos(angle) * HOME.r];

// How high the ground is at x, and how it slopes (an angle).
export function ground(x) {
  if (x > JOIN.x) return HOME.y - Math.sqrt(Math.max(0, HOME.r ** 2 - (x - HOME.x) ** 2));
  if (x > from) return -((x - from) ** 2) * rise / (2 * (JOIN.x - from));
  return Math.sin(x / 260) * 9 * Math.min(1, Math.max(0, x - 200) / 400, (from - x) / 400);
}
export const slope = (x) => Math.atan2(ground(x + 6) - ground(x - 6), 12);
export const STREET_ENDS = JOIN.x;

// What is missing from the front yard, and where he stops to look at it.
export const GAP = [-0.46, -0.06], STOPS = placeAt(-0.515)[0], BEDDED = -0.26;

const BOARDS = [
  { x: 420, rows: ["A WALK", "WITH, IN ORDER OF SMELL:"] },
  { x: 830, rows: ["JUKENZIE", "HIMSELF"] },
  { x: 1640, rows: ["THE MEETING", "39 ALIENS, ONE CHAIR"] },
  { x: 2470, rows: ["THE SNAKES", "DID THEIR OWN STUNTS"] },
  { x: 3290, rows: ["THE ROBOTS", "FILING CABINETS ON LEAVE"] },
  { x: 3560, rows: ["THE RED DOT", "ASKED NOT TO BE NAMED"] },
  { x: 4100, rows: ["THE COFFEE", "DECAF. NOBODY WAS HURT."] },
  { x: 4960, rows: ["THE VACUUM", "NEVER LEFT ITS ROLE"] },
  { x: 5590, rows: ["THE HYDRANT", "A HYDRANT"] },
  { x: 6330, rows: ["THE DIRECTOR", "SOMEBODY IN SOCKS"] },
  { x: 6610, rows: ["THE BALL", "CAME BACK FOR THIS"] },
  { x: 6890, rows: ["THE LAWN", "THE LAWN"] },
  { x: 7520, rows: ["MADE BY", "PHIL AND CLAUDE,", "FOR JUKENZIE"], last: true },
];

// says: one line after the other, for as long as he is near; sniff: what he makes
// of it when he stops to sniff; takes: how much room to the left and right, where
// that is more than the words need.
const PEOPLE = [
  { x: 1220, what: "meeting", says: ["THE CHAIR CAME BY.", "SO THE MEETING IS OVER.", "WHAT DO WE DO NOW?"], sniff: "_THEY SMELL OF PENCILS. AND OF NO MORE MEETINGS." },
  { x: 2050, what: "snakes", takes: [135, 162], says: ["LOOK. IT'S WALKING.", "THEY GROW UP SO FAST.", "SSS. THAT MEANS BYE."], sniff: "_SNAKES. THEY ARE CRYING A LITTLE. HAPPY SNAKES." },
  { x: 2900, what: "robots", takes: [175, 184], says: ["WE LOOKED UP.", "THERE ARE MILLIONS OF DOTS.", "WE NEED MORE CANDLES."], sniff: "_CANDLES. THESE DOTS ARE TOO HIGH UP TO BITE." },
  { x: 3850, what: "coffee", says: ["NO HURRY.", "WE SWITCHED TO DECAF."], sniff: "_COFFEE. IT ASKED HOW HE WAS." },
  { x: 4535, what: "town", takes: [271, 333], says: ["WE HAVE A VIEW NOW.", "AND THE LAWN LEFT US A PARK.", "PLEASE WRITE."], sniff: "_SOMEBODY IN THE TOWN IS MAKING SOUP." },
  { x: 5330, what: "hydrant", says: ["PRICELESS ANTIQUE.", "GO AHEAD."], sniff: "_SOMEBODY HAS BEEN HERE BEFORE. IT WAS HIM." },
  { x: 6060, what: "director", says: ["SO THAT'S WHERE MY SHOES ARE.", "I ASKED THE LAWN FOR A WALK.", "IT SAID: ONLY IF HE COMES, TOO."], sniff: "_SOCKS. VERY GOOD SOCKS." },
];

// How big a board gets, by what is written on it. SAID: the size of spoken words.
export const SAID = 14, AISLE = 40;
export function boardOf({ rows, last }) {
  const sizes = rows.map((t, i) => (last ? 17 : i ? 13 : 12));
  return { sizes, half: Math.max(...rows.map((t, i) => textWidth(t, sizes[i]))) / 2 + 13, high: rows.length * 23 + 13 };
}

// All of them in the order one meets them: nobody stands in anybody's place, and
// between any two there is an aisle. A longer text moves the others along.
function lineUp(all) {
  let end = -Infinity;
  return all.sort((a, b) => a.x - b.x).map((one) => {
    const said = one.says && Math.max(...one.says.map((t) => textWidth(t, SAID))) / 2, [left, right] = one.takes || (one.says ? [said, said] : Array(2).fill(boardOf(one).half));
    const x = Math.round(Math.max(one.x, end + AISLE + Math.max(left, said || 0)));
    end = x + Math.max(right, said || 0);
    return { ...one, x, from: x - left, to: end };
  });
}
const ALL = lineUp([...BOARDS, ...PEOPLE]);
export const SIGNS = ALL.filter((one) => one.rows), FOLK = ALL.filter((one) => one.says);
const TOWN = FOLK.find((f) => f.what === "town").x;
export const PIANO = [TOWN - 140, TOWN + 140];

// His own, along the way.
export const HIS = {
  bed: "_THE BED WENT AHEAD.",
  walk: "_IT IS A WALK.",
  town: "_THE STREET PLAYS THE PIANO HERE.",
  lawn: "_THIS LAWN SMELLS LIKE HOME.",
  good: "_GOOD LAWN.",
  tomorrow: "_TOMORROW.",
};
export const WINDOW = "WHO WANTS TO GO FOR A WALK?";
